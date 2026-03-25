"""
Binary Protocol for Robot Simulation Data Transmission

Protocol Format:
[Timestamp(uint32)][Count(uint32)][{ID(int32), Pos(3xfloat32), Quat(4xfloat32)}...]

Header: 8 bytes
- Timestamp: 4 bytes (uint32)
- Count: 4 bytes (uint32) - Number of links

Per Link: 32 bytes
- ID: 4 bytes (int32)
- Pos: 12 bytes (3xfloat32) - Position (x, y, z)
- Quat: 16 bytes (4xfloat32) - Quaternion (x, y, z, w)

Total size: 8 + 32 * count bytes
"""

import struct
from typing import List, Tuple, Dict
import numpy as np


class SimulationProtocol:
    """Binary protocol for packing/unpacking simulation data"""
    
    HEADER_FORMAT = '!II'  # Timestamp (uint32), Count (uint32)
    HEADER_SIZE = 8  # 4 + 4 bytes
    
    LINK_FORMAT = '!i3f4f'  # ID (int32), Pos (3xfloat32), Quat (4xfloat32)
    LINK_SIZE = 32  # 4 + 12 + 16 bytes
    
    @staticmethod
    def calculate_buffer_size(link_count: int) -> int:
        """Calculate the total buffer size for a given number of links"""
        return SimulationProtocol.HEADER_SIZE + SimulationProtocol.LINK_SIZE * link_count
    
    @staticmethod
    def pack_link_data(timestamp: int, link_states: List[Dict]) -> bytes:
        """
        Pack simulation data into binary format
        
        Args:
            timestamp: Simulation timestamp (uint32)
            link_states: List of link state dictionaries
                Each dict should have:
                - 'id': int32 - Link ID
                - 'pos': List[float] - Position [x, y, z]
                - 'quat': List[float] - Quaternion [x, y, z, w]
        
        Returns:
            Packed binary data
        """
        count = len(link_states)
        
        # Pack header
        header = struct.pack(SimulationProtocol.HEADER_FORMAT, timestamp, count)
        
        # Pack link data
        link_data = b''
        for link in link_states:
            link_id = link['id']
            pos = link['pos']
            quat = link['quat']
            
            # Pack single link
            link_binary = struct.pack(
                SimulationProtocol.LINK_FORMAT,
                link_id,
                pos[0], pos[1], pos[2],
                quat[0], quat[1], quat[2], quat[3]
            )
            link_data += link_binary
        
        return header + link_data
    
    @staticmethod
    def pack_link_data_fast(timestamp: int, link_ids: np.ndarray, 
                            positions: np.ndarray, orientations: np.ndarray) -> bytes:
        """
        Fast packing using numpy arrays (optimized for performance)
        
        Args:
            timestamp: Simulation timestamp (uint32)
            link_ids: Array of link IDs (int32)
            positions: Array of positions (N x 3, float32)
            orientations: Array of quaternions (N x 4, float32)
        
        Returns:
            Packed binary data
        """
        count = len(link_ids)
        
        # Pack header
        header = struct.pack(SimulationProtocol.HEADER_FORMAT, timestamp, count)
        
        # Pack link data using numpy for speed
        # Create a structured array for efficient packing
        dtype = np.dtype([
            ('id', 'i4'),
            ('pos', '3f4'),
            ('quat', '4f4')
        ])
        
        # Create structured array
        link_array = np.zeros(count, dtype=dtype)
        link_array['id'] = link_ids.astype(np.int32)
        link_array['pos'] = positions.astype(np.float32)
        link_array['quat'] = orientations.astype(np.float32)
        
        # Convert to bytes
        link_data = link_array.tobytes()
        
        return header + link_data
    
    @staticmethod
    def unpack_control_command(data: bytes) -> Dict:
        """
        Unpack control command from binary format
        
        Control Command Format:
        [CommandType(uint8)][Count(uint16)][{ID(int32), Value(float32)}...]
        
        Types:
        0x01: Set joint positions
        0x02: Set joint velocities
        0x03: Set joint torques
        0x04: Reset simulation
        0x05: Apply external force
        
        Args:
            data: Binary control command data
        
        Returns:
            Dictionary with command type and parameters
        """
        if len(data) < 3:
            raise ValueError("Invalid control command data")
        
        # Unpack header
        cmd_type, count = struct.unpack('!BH', data[:3])
        
        result = {
            'type': cmd_type,
            'count': count,
            'commands': []
        }
        
        if count > 0:
            # Unpack command data
            cmd_format = '!if'  # ID (int32), Value (float32)
            cmd_size = 8  # 4 + 4 bytes
            
            for i in range(count):
                offset = 3 + i * cmd_size
                if offset + cmd_size > len(data):
                    break
                
                cmd_id, cmd_value = struct.unpack(cmd_format, data[offset:offset + cmd_size])
                result['commands'].append({
                    'id': cmd_id,
                    'value': cmd_value
                })
        
        return result
    
    @staticmethod
    def pack_control_command(cmd_type: int, commands: List[Tuple[int, float]]) -> bytes:
        """
        Pack control command into binary format
        
        Args:
            cmd_type: Command type (uint8)
            commands: List of (ID, Value) tuples
        
        Returns:
            Packed binary data
        """
        count = len(commands)
        
        # Pack header
        header = struct.pack('!BH', cmd_type, count)
        
        # Pack commands
        cmd_data = b''
        for cmd_id, cmd_value in commands:
            cmd_data += struct.pack('!if', cmd_id, cmd_value)
        
        return header + cmd_data


# Constants for control commands
class ControlCommandType:
    SET_POSITION = 0x01
    SET_VELOCITY = 0x02
    SET_TORQUE = 0x03
    RESET_SIMULATION = 0x04
    APPLY_FORCE = 0x05
    SWITCH_CONTROLLER = 0x06


class LinkState:
    """Helper class for managing link state data"""
    
    def __init__(self, link_id: int, pos: List[float], quat: List[float]):
        self.id = link_id
        self.pos = pos
        self.quat = quat
    
    def to_dict(self) -> Dict:
        """Convert to dictionary"""
        return {
            'id': self.id,
            'pos': self.pos,
            'quat': self.quat
        }


class RobotState:
    """Container for complete robot state"""
    
    def __init__(self, timestamp: int):
        self.timestamp = timestamp
        self.links: List[LinkState] = []
    
    def add_link(self, link_id: int, pos: List[float], quat: List[float]):
        """Add a link state"""
        self.links.append(LinkState(link_id, pos, quat))
    
    def to_binary(self) -> bytes:
        """Convert to binary format"""
        link_data = [link.to_dict() for link in self.links]
        return SimulationProtocol.pack_link_data(self.timestamp, link_data)
    
    def to_binary_fast(self, link_ids: np.ndarray, 
                       positions: np.ndarray, orientations: np.ndarray) -> bytes:
        """Fast conversion using numpy arrays"""
        return SimulationProtocol.pack_link_data_fast(
            self.timestamp, link_ids, positions, orientations
        )