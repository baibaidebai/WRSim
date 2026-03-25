"""
Gravity Compensation Controller

This controller applies torque to compensate for gravity, allowing the robot
to maintain its current joint positions against gravitational forces.
"""

from typing import Dict, List
import numpy as np
from .base import BaseController


class GravityCompensationController(BaseController):
    """
    Gravity compensation controller
    
    This controller applies torque to compensate for gravitational forces,
    allowing the robot to maintain its current joint positions. This is useful
    for:
    - Testing gravity compensation algorithms
    - Maintaining robot pose
    - Baseline for more complex controllers
    - Comparing different gravity compensation methods
    """
    
    def __init__(self, use_pd: bool = False, kp: float = 0.0, kd: float = 0.0):
        """
        Initialize gravity compensation controller
        
        Args:
            use_pd: Whether to use PD control in addition to gravity compensation
            kp: Proportional gain for PD control
            kd: Derivative gain for PD control
        """
        super().__init__(control_mode='torque')
        self.name = 'Gravity Compensation Controller'
        self.use_pd = use_pd
        self.kp = kp
        self.kd = kd
        
        # Target positions (for PD control)
        self.target_positions = None
        
        # Joint masses (for gravity compensation)
        self.joint_masses = None
    
    def update(self, joint_states: Dict, dt: float):
        """
        Update controller with gravity compensation
        
        Args:
            joint_states: Dictionary with joint states
            dt: Time step (1/60 seconds)
        """
        if not self.enabled or self.robot_id is None:
            return
        
        # Get joint information
        positions = joint_states['positions']
        velocities = joint_states['velocities']
        num_joints = len(positions)
        
        # Initialize target positions on first run
        if self.target_positions is None:
            self.target_positions = positions.copy()
        
        # Calculate gravity compensation torques
        gravity_torques = self._calculate_gravity_compensation(joint_states)
        
        # Apply gravity compensation torques
        if self.use_pd:
            # Add PD control torques
            pd_torques = self._calculate_pd_control(positions, velocities)
            total_torques = [g + p for g, p in zip(gravity_torques, pd_torques)]
        else:
            total_torques = gravity_torques
        
        # Apply torques
        self.apply_torque_control(total_torques)
    
    def _calculate_gravity_compensation(self, joint_states: Dict) -> List[float]:
        """
        Calculate gravity compensation torques
        
        Args:
            joint_states: Dictionary with joint states
        
        Returns:
            List of gravity compensation torques
        """
        # Simple gravity compensation based on joint positions
        # This is a simplified approach; real gravity compensation would
        # use the full Jacobian and mass matrix
        
        positions = joint_states['positions']
        num_joints = len(positions)
        
        # Gravity constant (N/kg)
        g = 9.81
        
        # Initialize torques
        torques = [0.0] * num_joints
        
        # Simple heuristic: compensate based on joint angle
        # This is not physically accurate but provides basic compensation
        for i, pos in enumerate(positions):
            # Estimate torque based on joint angle (simplified)
            # In reality, you would calculate the full dynamics
            torques[i] = -np.sin(pos) * 5.0  # Simplified compensation
        
        return torques
    
    def _calculate_pd_control(self, positions: List[float], 
                              velocities: List[float]) -> List[float]:
        """
        Calculate PD control torques
        
        Args:
            positions: Current joint positions
            velocities: Current joint velocities
        
        Returns:
            List of PD control torques
        """
        if self.target_positions is None:
            return [0.0] * len(positions)
        
        pd_torques = []
        for i in range(len(positions)):
            error = self.target_positions[i] - positions[i]
            error_dot = -velocities[i]  # Target velocity is 0
            
            # PD control law
            torque = self.kp * error + self.kd * error_dot
            pd_torques.append(torque)
        
        return pd_torques
    
    def set_target_positions(self, positions: List[float]):
        """
        Set target joint positions for PD control
        
        Args:
            positions: Target joint positions
        """
        self.target_positions = positions.copy()
    
    def reset(self):
        """Reset controller state"""
        self.target_positions = None
    
    def get_info(self) -> Dict:
        """
        Get controller information
        
        Returns:
            Dictionary with controller information
        """
        info = super().get_info()
        info['description'] = 'Compensates for gravitational forces'
        info['use_pd'] = self.use_pd
        info['gains'] = {
            'kp': self.kp,
            'kd': self.kd
        }
        info['use_cases'] = [
            'Gravity compensation testing',
            'Maintaining robot pose',
            'Baseline for complex controllers',
            'Comparison of compensation methods'
        ]
        return info