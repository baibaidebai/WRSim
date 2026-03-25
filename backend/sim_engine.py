"""
PyBullet Simulation Engine with 60Hz Locked Frequency

This module provides a high-performance simulation engine optimized for
low-power servers. The simulation frequency is strictly locked at 60Hz
to ensure consistent timing and prevent server overload.
"""

import pybullet as p
import pybullet_data
import time
import numpy as np
from typing import Dict, List, Optional, Callable
from pathlib import Path
import os

from protocol import RobotState, SimulationProtocol


class SimulationEngine:
    """PyBullet simulation engine with 60Hz locking"""
    
    def __init__(self, urdf_path: str, time_step: float = 1.0/60.0):
        """
        Initialize the simulation engine
        
        Args:
            urdf_path: Path to the URDF file
            time_step: Simulation time step (default: 1/60 seconds for 60Hz)
        """
        self.urdf_path = urdf_path
        self.time_step = time_step
        self.target_frequency = 1.0 / time_step  # 60 Hz
        
        # Simulation state
        self.physics_client = None
        self.robot_id = None
        self.link_indices = {}
        self.joint_indices = {}
        self.num_joints = 0
        self.num_links = 0
        
        # Timing
        self.sim_time = 0.0
        self.frame_count = 0
        self.last_step_time = 0.0
        
        # Controller
        self.controller = None
        self.control_frequency = self.target_frequency
        
        # Control limits
        self.max_torque = 30.0  # Nm
        self.max_velocity = 100.0  # rad/s
        
        # Performance monitoring
        self.step_durations = []
        self.max_step_duration = 0.0
        self.overload_count = 0
        
        # Initialize
        self._init_simulation()
    
    def _init_simulation(self):
        """Initialize PyBullet simulation"""
        # Connect to PyBullet in DIRECT mode (no GUI, optimized for performance)
        self.physics_client = p.connect(p.DIRECT)
        
        # Set up search path for common assets
        p.setAdditionalSearchPath(pybullet_data.getDataPath())
        
        # Configure simulation for low-power performance
        self._configure_simulation()
        
        # Load robot
        self._load_robot()
        
        # Create ground plane
        self.ground_id = p.loadURDF("plane.urdf")
        
        # Set gravity
        p.setGravity(0, 0, -9.81)
        
        print(f"Simulation initialized: {self.num_joints} joints, {self.num_links} links")
        print(f"Target frequency: {self.target_frequency:.1f} Hz")
    
    def _configure_simulation(self):
        """Configure simulation parameters for low-power servers"""
        # Set simulation time step
        p.setTimeStep(self.time_step)
        
        # Enable collision filtering for performance
        p.setPhysicsEngineParameter(
            numSolverIterations=5,  # Reduced from default 10
            numSubSteps=1,  # No sub-stepping for performance
            solverResidualThreshold=1e-4,
            contactBreakingThreshold=0.0001
        )
        
        # Disable some expensive features
        p.setInternalSimFlags(0)  # Disable additional internal checks
        
        # Simplified friction model for performance
        p.changeDynamics(
            -1, -1,
            lateralFriction=0.8,
            spinningFriction=0.001,
            rollingFriction=0.001,
            restitution=0.0
        )
    
    def _load_robot(self):
        """Load robot from URDF file"""
        if not os.path.exists(self.urdf_path):
            raise FileNotFoundError(f"URDF file not found: {self.urdf_path}")
        
        # Load robot with base position
        start_pos = [0, 0, 0.5]  # Start slightly above ground
        start_orn = p.getQuaternionFromEuler([0, 0, 0])
        
        self.robot_id = p.loadURDF(
            self.urdf_path,
            start_pos,
            start_orn,
            flags=p.URDF_USE_SELF_COLLISION  # Enable self-collision
        )
        
        # Get joint and link information
        self.num_joints = p.getNumJoints(self.robot_id)
        
        # Map joint names to indices
        for i in range(self.num_joints):
            joint_info = p.getJointInfo(self.robot_id, i)
            joint_name = joint_info[1].decode('utf-8')
            self.joint_indices[joint_name] = i
            
            # Also get link name (same index)
            link_name = joint_info[12].decode('utf-8')
            self.link_indices[link_name] = i
        
        # Include base link
        self.link_indices['base_link'] = -1
        self.num_links = len(self.link_indices)
        
        print(f"Loaded robot from: {self.urdf_path}")
        print(f"Joint names: {list(self.joint_indices.keys())}")
    
    def set_controller(self, controller):
        """
        Set the active controller
        
        Args:
            controller: Controller instance with update() method
        """
        self.controller = controller
        if controller is not None:
            controller.set_robot_id(self.robot_id)
            controller.set_joint_indices(self.joint_indices)
            print(f"Controller set: {controller.__class__.__name__}")
    
    def reset_simulation(self):
        """Reset the simulation to initial state"""
        # Reset robot position (higher up to give time to stabilize)
        start_pos = [0, 0, 0.8]
        start_orn = p.getQuaternionFromEuler([0, 0, 0])
        p.resetBasePositionAndOrientation(self.robot_id, start_pos, start_orn)
        
        # Set joint limits and enable motors
        for joint_idx in range(self.num_joints):
            # Enable motors with zero velocity control to stabilize joints
            p.setJointMotorControl2(
                self.robot_id,
                joint_idx,
                p.POSITION_CONTROL,
                targetPosition=0.0,
                force=self.max_torque,
                maxVelocity=self.max_velocity
            )
            
            # Reset joint states
            p.resetJointState(self.robot_id, joint_idx, 0.0, 0.0)
        
        # Reset simulation time
        self.sim_time = 0.0
        self.frame_count = 0
        
        # Reset controller
        if self.controller is not None:
            self.controller.reset()
        
        print("Simulation reset")
    
    def get_robot_state(self) -> bytes:
        """
        Get current robot state packed in binary format
        
        Returns:
            Binary data with robot state
        """
        # Prepare arrays for fast packing
        link_ids = []
        positions = []
        orientations = []
        
        # Get base link state
        base_pos, base_orn = p.getBasePositionAndOrientation(self.robot_id)
        link_ids.append(-1)  # Base link ID
        positions.append(base_pos)
        orientations.append(base_orn)
        
        # Get all link states
        for link_idx in range(self.num_joints):
            link_state = p.getLinkState(self.robot_id, link_idx)
            link_pos = link_state[0]
            link_orn = link_state[1]
            
            link_ids.append(link_idx)
            positions.append(link_pos)
            orientations.append(link_orn)
        
        # Convert to numpy arrays for fast packing
        link_ids_arr = np.array(link_ids, dtype=np.int32)
        positions_arr = np.array(positions, dtype=np.float32)
        orientations_arr = np.array(orientations, dtype=np.float32)
        
        # Create robot state and pack
        robot_state = RobotState(timestamp=int(self.sim_time * 1000))
        return robot_state.to_binary_fast(link_ids_arr, positions_arr, orientations_arr)
    
    def get_joint_states(self) -> Dict:
        """
        Get current joint states
        
        Returns:
            Dictionary with joint positions, velocities, and torques
        """
        joint_states = {
            'positions': [],
            'velocities': [],
            'torques': [],
            'indices': []
        }
        
        for joint_idx in range(self.num_joints):
            joint_state = p.getJointState(self.robot_id, joint_idx)
            joint_states['positions'].append(joint_state[0])
            joint_states['velocities'].append(joint_state[1])
            joint_states['torques'].append(joint_state[3])
            joint_states['indices'].append(joint_idx)
        
        return joint_states
    
    def apply_external_force(self, link_index: int, force: List[float], 
                            position: Optional[List[float]] = None):
        """
        Apply external force to a link
        
        Args:
            link_index: Link index (-1 for base link)
            force: Force vector [fx, fy, fz]
            position: Position to apply force (default: center of mass)
        """
        if position is None:
            # Apply to center of mass
            if link_index == -1:
                pos, _ = p.getBasePositionAndOrientation(self.robot_id)
            else:
                link_state = p.getLinkState(self.robot_id, link_index)
                pos = link_state[0]
        else:
            pos = position
        
        p.applyExternalForce(
            self.robot_id,
            link_index,
            force,
            pos,
            p.WORLD_FRAME
        )
    
    def step(self) -> Optional[bytes]:
        """
        Perform one simulation step (60Hz locked)
        
        Returns:
            Binary robot state data, or None if step failed
        """
        start_time = time.time()
        
        try:
            # Update controller
            if self.controller is not None:
                joint_states = self.get_joint_states()
                self.controller.update(joint_states, self.time_step)
            
            # Step simulation
            p.stepSimulation()
            
            # Update simulation time
            self.sim_time += self.time_step
            self.frame_count += 1
            
            # Get robot state
            state_data = self.get_robot_state()
            
            # Monitor performance
            step_duration = time.time() - start_time
            self.step_durations.append(step_duration)
            
            # Keep only last 100 samples for performance monitoring
            if len(self.step_durations) > 100:
                self.step_durations.pop(0)
            
            # Check for overload
            if step_duration > self.time_step:
                self.overload_count += 1
                if step_duration > self.max_step_duration:
                    self.max_step_duration = step_duration
            
            return state_data
            
        except Exception as e:
            print(f"Simulation step error: {e}")
            return None
    
    def get_performance_stats(self) -> Dict:
        """
        Get performance statistics
        
        Returns:
            Dictionary with performance metrics
        """
        avg_duration = np.mean(self.step_durations) if self.step_durations else 0.0
        
        return {
            'sim_time': self.sim_time,
            'frame_count': self.frame_count,
            'avg_step_duration': avg_duration,
            'max_step_duration': self.max_step_duration,
            'overload_count': self.overload_count,
            'target_frequency': self.target_frequency,
            'actual_frequency': 1.0 / avg_duration if avg_duration > 0 else 0.0
        }
    
    def close(self):
        """Close the simulation"""
        if self.physics_client is not None:
            p.disconnect()
            self.physics_client = None
            print("Simulation closed")


class SimulationLoop:
    """Manages the simulation loop with strict 60Hz timing"""
    
    def __init__(self, engine: SimulationEngine):
        """
        Initialize simulation loop
        
        Args:
            engine: SimulationEngine instance
        """
        self.engine = engine
        self.running = False
        self.target_period = 1.0 / 60.0  # 16.67ms for 60Hz
    
    def start(self):
        """Start the simulation loop"""
        self.running = True
        print("Simulation loop started")
    
    def stop(self):
        """Stop the simulation loop"""
        self.running = False
        print("Simulation loop stopped")
    
    def run_step(self) -> Optional[bytes]:
        """
        Run a single simulation step with timing control
        
        Returns:
            Binary robot state data
        """
        if not self.running:
            return None
        
        # Perform simulation step
        state_data = self.engine.step()
        
        # Calculate remaining time to maintain 60Hz
        step_duration = time.time() - self.engine.last_step_time
        remaining_time = self.target_period - step_duration
        
        if remaining_time > 0:
            time.sleep(remaining_time)
        
        self.engine.last_step_time = time.time()
        
        return state_data
    
    def get_status(self) -> Dict:
        """
        Get simulation loop status
        
        Returns:
            Dictionary with status information
        """
        return {
            'running': self.running,
            'sim_time': self.engine.sim_time,
            'frame_count': self.engine.frame_count,
            'performance': self.engine.get_performance_stats()
        }