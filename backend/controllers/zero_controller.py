"""
Zero Controller - Free Fall Test

This controller applies zero torque to all joints, allowing the robot
to fall freely under gravity. Useful for testing the simulation and
verifying that the robot falls naturally.
"""

from typing import Dict, List
from .base import BaseController


class ZeroController(BaseController):
    """
    Zero torque controller for free-fall testing
    
    This controller applies zero torque to all joints, allowing the robot
    to fall freely under gravity. This is useful for:
    - Testing the simulation physics
    - Verifying that the robot falls naturally
    - Checking collision detection
    - Establishing baseline performance
    """
    
    def __init__(self):
        """
        Initialize zero controller
        """
        super().__init__(control_mode='torque')
        self.name = 'Zero Controller'
    
    def update(self, joint_states: Dict, dt: float):
        """
        Update controller (applies zero torque)
        
        Args:
            joint_states: Dictionary with joint states
            dt: Time step (1/60 seconds)
        """
        if not self.enabled or self.robot_id is None:
            return
        
        # Apply zero torque to all joints
        num_joints = len(joint_states['indices'])
        zero_torques = [0.0] * num_joints
        
        self.apply_torque_control(zero_torques)
    
    def reset(self):
        """Reset controller state"""
        # Zero controller has no state to reset
        pass
    
    def get_info(self) -> Dict:
        """
        Get controller information
        
        Returns:
            Dictionary with controller information
        """
        info = super().get_info()
        info['description'] = 'Applies zero torque for free-fall testing'
        info['use_cases'] = [
            'Physics testing',
            'Collision verification',
            'Baseline performance',
            'Gravity compensation testing'
        ]
        return info