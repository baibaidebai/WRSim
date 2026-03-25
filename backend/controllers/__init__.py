"""
Controllers Package

This package contains controller implementations for the wheel-legged robot.
All controllers inherit from the BaseController abstract base class.

Available Controllers:
- ZeroController: Simple free-fall controller
- GravityCompensationController: Gravity compensation controller
"""

from .base import BaseController
from .zero_controller import ZeroController
from .gravity_compensation import GravityCompensationController

__all__ = [
    'BaseController',
    'ZeroController',
    'GravityCompensationController'
]

# Controller registry for dynamic loading
CONTROLLER_REGISTRY = {
    'zero': ZeroController,
    'gravity_compensation': GravityCompensationController,
}


def get_controller(controller_type: str, **kwargs):
    """
    Get a controller instance by type
    
    Args:
        controller_type: Controller type name
        **kwargs: Additional arguments for controller initialization
    
    Returns:
        Controller instance
    
    Raises:
        ValueError: If controller type is not found
    """
    if controller_type not in CONTROLLER_REGISTRY:
        raise ValueError(
            f"Unknown controller type: {controller_type}. "
            f"Available types: {list(CONTROLLER_REGISTRY.keys())}"
        )
    
    controller_class = CONTROLLER_REGISTRY[controller_type]
    return controller_class(**kwargs)


def register_controller(name: str, controller_class: type):
    """
    Register a new controller type
    
    Args:
        name: Controller type name
        controller_class: Controller class (must inherit from BaseController)
    """
    if not issubclass(controller_class, BaseController):
        raise ValueError(f"Controller class must inherit from BaseController")
    
    CONTROLLER_REGISTRY[name] = controller_class
    print(f"Registered controller: {name} -> {controller_class.__name__}")