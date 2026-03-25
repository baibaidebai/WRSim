"""
Base Controller Abstract Class

All robot controllers must inherit from this base class and implement
the required methods.
"""

from abc import ABC, abstractmethod
from typing import Dict, List, Optional
import pybullet as p


class BaseController(ABC):
    """
    Abstract base class for robot controllers
    
    All controllers must implement:
    - update(): Main control loop called at 60Hz
    - reset(): Reset controller state
    
    Controllers can optionally implement:
    - set_control_mode(): Change control mode (position/velocity/torque)
    """
    
    def __init__(self, control_mode: str = 'torque'):
        """
        Initialize base controller
        
        Args:
            control_mode: Control mode ('position', 'velocity', or 'torque')
        """
        self.control_mode = control_mode
        self.robot_id = None
        self.joint_indices = {}
        self.num_joints = 0
        self.enabled = True
        
        # Control limits
        self.max_torque = 30.0  # Nm
        self.max_velocity = 100.0  # rad/s
        
        # Controller state
        self.initialized = False
    
    def set_robot_id(self, robot_id: int):
        """
        Set the robot ID
        
        Args:
            robot_id: PyBullet robot ID
        """
        self.robot_id = robot_id
        self.num_joints = len(self.joint_indices)
        self.initialized = True
    
    def set_joint_indices(self, joint_indices: Dict[str, int]):
        """
        Set joint name to index mapping
        
        Args:
            joint_indices: Dictionary mapping joint names to indices
        """
        self.joint_indices = joint_indices
        self.num_joints = len(joint_indices)
    
    def set_control_mode(self, mode: str):
        """
        Set control mode
        
        Args:
            mode: Control mode ('position', 'velocity', or 'torque')
        """
        if mode not in ['position', 'velocity', 'torque']:
            raise ValueError(f"Invalid control mode: {mode}")
        self.control_mode = mode
    
    def enable(self):
        """Enable the controller"""
        self.enabled = True
    
    def disable(self):
        """Disable the controller"""
        self.enabled = False
    
    @abstractmethod
    def update(self, joint_states: Dict, dt: float):
        """
        Update controller (called at 60Hz)
        
        Args:
            joint_states: Dictionary with 'positions', 'velocities', 'torques', 'indices'
            dt: Time step (1/60 seconds)
        """
        pass
    
    @abstractmethod
    def reset(self):
        """Reset controller state"""
        pass
    
    def apply_position_control(self, positions: List[float], 
                              forces: Optional[List[float]] = None):
        """
        Apply position control to all joints
        
        Args:
            positions: Target positions for each joint
            forces: Optional maximum forces for each joint
        """
        if not self.enabled or self.robot_id is None:
            return
        
        if forces is None:
            forces = [self.max_torque] * len(positions)
        
        for idx, joint_idx in enumerate(self.joint_indices.values()):
            if idx < len(positions):
                p.setJointMotorControl2(
                    self.robot_id,
                    joint_idx,
                    p.POSITION_CONTROL,
                    targetPosition=positions[idx],
                    force=forces[idx],
                    maxVelocity=self.max_velocity
                )
    
    def apply_velocity_control(self, velocities: List[float],
                               forces: Optional[List[float]] = None):
        """
        Apply velocity control to all joints
        
        Args:
            velocities: Target velocities for each joint
            forces: Optional maximum forces for each joint
        """
        if not self.enabled or self.robot_id is None:
            return
        
        if forces is None:
            forces = [self.max_torque] * len(velocities)
        
        for idx, joint_idx in enumerate(self.joint_indices.values()):
            if idx < len(velocities):
                p.setJointMotorControl2(
                    self.robot_id,
                    joint_idx,
                    p.VELOCITY_CONTROL,
                    targetVelocity=velocities[idx],
                    force=forces[idx]
                )
    
    def apply_torque_control(self, torques: List[float]):
        """
        Apply torque control to all joints
        
        Args:
            torques: Torques for each joint
        """
        if not self.enabled or self.robot_id is None:
            return
        
        # Clamp torques to maximum
        torques = [
            max(-self.max_torque, min(self.max_torque, t))
            for t in torques
        ]
        
        for idx, joint_idx in enumerate(self.joint_indices.values()):
            if idx < len(torques):
                p.setJointMotorControl2(
                    self.robot_id,
                    joint_idx,
                    p.TORQUE_CONTROL,
                    force=torques[idx]
                )
    
    def get_info(self) -> Dict:
        """
        Get controller information
        
        Returns:
            Dictionary with controller information
        """
        return {
            'name': self.__class__.__name__,
            'control_mode': self.control_mode,
            'enabled': self.enabled,
            'num_joints': self.num_joints,
            'initialized': self.initialized
        }