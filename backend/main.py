"""
FastAPI + WebSocket Server for Robot Simulation

This module provides the main server that handles WebSocket connections
and runs the simulation loop at 60Hz.
"""

import asyncio
import json
import logging
from pathlib import Path
from typing import Optional

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

from sim_engine import SimulationEngine, SimulationLoop
from controllers import get_controller, CONTROLLER_REGISTRY
from protocol import ControlCommandType, SimulationProtocol


# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Wheel-Legged Robot Simulation",
    description="Real-time robot simulation server with 60Hz locked frequency",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global simulation state
simulation_engine: Optional[SimulationEngine] = None
simulation_loop: Optional[SimulationLoop] = None
active_websocket: Optional[WebSocket] = None

# Configuration
DEFAULT_URDF_PATH = "models/default_robot.urdf"
TIME_STEP = 1.0 / 60.0  # 60Hz


@app.on_event("startup")
async def startup_event():
    """Initialize simulation on startup"""
    global simulation_engine, simulation_loop
    
    logger.info("Starting simulation server...")
    
    try:
        # Initialize simulation engine
        urdf_path = Path(__file__).parent / DEFAULT_URDF_PATH
        simulation_engine = SimulationEngine(str(urdf_path), TIME_STEP)
        
        # Initialize simulation loop
        simulation_loop = SimulationLoop(simulation_engine)
        simulation_loop.start()
        
        # Set default controller
        default_controller = get_controller('zero')
        simulation_engine.set_controller(default_controller)
        
        logger.info("Simulation initialized successfully")
        logger.info(f"Available controllers: {list(CONTROLLER_REGISTRY.keys())}")
        
    except Exception as e:
        logger.error(f"Failed to initialize simulation: {e}")
        raise


@app.on_event("shutdown")
async def shutdown_event():
    """Clean up on shutdown"""
    global simulation_engine, simulation_loop
    
    logger.info("Shutting down simulation server...")
    
    if simulation_loop is not None:
        simulation_loop.stop()
    
    if simulation_engine is not None:
        simulation_engine.close()
    
    logger.info("Simulation server shutdown complete")


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Wheel-Legged Robot Simulation Server",
        "status": "running",
        "frequency": "60Hz",
        "controllers": list(CONTROLLER_REGISTRY.keys())
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    if simulation_engine is None:
        return {"status": "error", "message": "Simulation not initialized"}
    
    performance = simulation_engine.get_performance_stats()
    
    return {
        "status": "healthy",
        "sim_time": performance['sim_time'],
        "frame_count": performance['frame_count'],
        "frequency": performance['actual_frequency'],
        "overload_count": performance['overload_count']
    }


@app.get("/controllers")
async def list_controllers():
    """List available controllers"""
    return {
        "controllers": list(CONTROLLER_REGISTRY.keys()),
        "current": simulation_engine.controller.__class__.__name__ if simulation_engine.controller else None
    }


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time simulation
    
    This endpoint handles:
    - Sending simulation state at 60Hz (binary protocol)
    - Receiving control commands
    - Managing connection lifecycle
    """
    global active_websocket
    
    await websocket.accept()
    active_websocket = websocket
    
    logger.info("WebSocket connection established")
    
    # Send initial status
    await websocket.send_json({
        "type": "status",
        "message": "Connected to simulation server",
        "frequency": 60,
        "controllers": list(CONTROLLER_REGISTRY.keys())
    })
    
    try:
        # Start simulation task
        simulation_task = asyncio.create_task(run_simulation_loop(websocket))
        
        # Wait for messages
        while True:
            data = await websocket.receive()
            
            if "bytes" in data:
                # Handle binary command
                await handle_binary_command(data["bytes"])
            elif "text" in data:
                # Handle text command (JSON)
                try:
                    command = json.loads(data["text"])
                    await handle_json_command(command, websocket)
                except json.JSONDecodeError as e:
                    logger.error(f"Invalid JSON command: {e}")
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid JSON command"
                    })
    
    except WebSocketDisconnect:
        logger.info("WebSocket connection closed")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await websocket.send_json({
            "type": "error",
            "message": str(e)
        })
    finally:
        active_websocket = None
        if not simulation_task.done():
            simulation_task.cancel()


async def run_simulation_loop(websocket: WebSocket):
    """
    Run simulation loop and send state updates
    
    Args:
        websocket: WebSocket connection
    """
    while True:
        try:
            # Check if simulation is still running
            if not simulation_loop.running:
                logger.warning("Simulation loop not running")
                break
            
            # Run one simulation step
            state_data = simulation_loop.run_step()
            
            if state_data is not None:
                # Send binary state data
                await websocket.send_bytes(state_data)
            
            # Small sleep to prevent overwhelming the network
            await asyncio.sleep(0.001)
            
        except Exception as e:
            logger.error(f"Simulation loop error: {e}")
            break


async def handle_binary_command(data: bytes):
    """
    Handle binary control command
    
    Args:
        data: Binary command data
    """
    try:
        command = SimulationProtocol.unpack_control_command(data)
        process_control_command(command)
    except Exception as e:
        logger.error(f"Failed to parse binary command: {e}")


async def handle_json_command(command: dict, websocket: WebSocket):
    """
    Handle JSON control command
    
    Args:
        command: Command dictionary
        websocket: WebSocket connection
    """
    command_type = command.get("type")
    
    if command_type == "reset":
        # Reset simulation
        simulation_engine.reset_simulation()
        await websocket.send_json({
            "type": "status",
            "message": "Simulation reset"
        })
    
    elif command_type == "controller":
        # Switch controller
        controller_name = command.get("controller")
        try:
            controller = get_controller(controller_name)
            simulation_engine.set_controller(controller)
            await websocket.send_json({
                "type": "status",
                "message": f"Controller switched to {controller_name}",
                "controller": controller_name
            })
        except ValueError as e:
            await websocket.send_json({
                "type": "error",
                "message": str(e)
            })
    
    elif command_type == "apply_force":
        # Apply external force
        link_index = command.get("link_index", -1)
        force = command.get("force", [0, 0, 0])
        position = command.get("position", None)
        
        simulation_engine.apply_external_force(link_index, force, position)
        await websocket.send_json({
            "type": "status",
            "message": "Force applied"
        })
    
    elif command_type == "status":
        # Get status
        performance = simulation_engine.get_performance_stats()
        controller_info = simulation_engine.controller.get_info() if simulation_engine.controller else None
        
        await websocket.send_json({
            "type": "status",
            "performance": performance,
            "controller": controller_info
        })
    
    else:
        await websocket.send_json({
            "type": "error",
            "message": f"Unknown command type: {command_type}"
        })


def process_control_command(command: dict):
    """
    Process control command
    
    Args:
        command: Command dictionary from binary protocol
    """
    cmd_type = command['type']
    commands = command['commands']
    
    if cmd_type == ControlCommandType.SET_POSITION:
        # Set joint positions
        positions = [0.0] * simulation_engine.num_joints
        for cmd in commands:
            joint_idx = cmd['id']
            value = cmd['value']
            if 0 <= joint_idx < len(positions):
                positions[joint_idx] = value
        
        if simulation_engine.controller:
            simulation_engine.controller.apply_position_control(positions)
    
    elif cmd_type == ControlCommandType.SET_VELOCITY:
        # Set joint velocities
        velocities = [0.0] * simulation_engine.num_joints
        for cmd in commands:
            joint_idx = cmd['id']
            value = cmd['value']
            if 0 <= joint_idx < len(velocities):
                velocities[joint_idx] = value
        
        if simulation_engine.controller:
            simulation_engine.controller.apply_velocity_control(velocities)
    
    elif cmd_type == ControlCommandType.SET_TORQUE:
        # Set joint torques
        torques = [0.0] * simulation_engine.num_joints
        for cmd in commands:
            joint_idx = cmd['id']
            value = cmd['value']
            if 0 <= joint_idx < len(torques):
                torques[joint_idx] = value
        
        if simulation_engine.controller:
            simulation_engine.controller.apply_torque_control(torques)
    
    elif cmd_type == ControlCommandType.RESET_SIMULATION:
        # Reset simulation
        simulation_engine.reset_simulation()
    
    elif cmd_type == ControlCommandType.APPLY_FORCE:
        # Apply external force
        if commands:
            link_idx = commands[0]['id']
            force = commands[0]['value']
            # force should be a 3-element array, but in binary protocol
            # we send it as a single float, so this is simplified
            simulation_engine.apply_external_force(link_idx, [0, 0, force])


def main():
    """Main entry point"""
    logger.info("Starting robot simulation server...")
    logger.info(f"Simulation frequency: {1/TIME_STEP:.1f} Hz")
    logger.info(f"Time step: {TIME_STEP:.6f} seconds")
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,  # Disable reload for production
        log_level="info"
    )


if __name__ == "__main__":
    main()