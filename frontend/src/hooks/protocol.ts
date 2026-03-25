/**
 * Binary protocol parser for robot simulation data
 * 
 * Protocol Format:
 * [Timestamp(uint32)][Count(uint32)][{ID(int32), Pos(3xfloat32), Quat(4xfloat32)}...]
 * 
 * Header: 8 bytes
 * - Timestamp: 4 bytes (uint32)
 * - Count: 4 bytes (uint32)
 * 
 * Per Link: 32 bytes
 * - ID: 4 bytes (int32)
 * - Pos: 12 bytes (3xfloat32) - Position (x, y, z)
 * - Quat: 16 bytes (4xfloat32) - Quaternion (x, y, z, w)
 */

import { LinkState, SimulationState } from '../types';

export class SimulationProtocol {
  static readonly HEADER_SIZE = 8; // 4 + 4 bytes
  static readonly LINK_SIZE = 32; // 4 + 12 + 16 bytes
  
  /**
   * Parse binary simulation data
   * Uses DataView for zero-copy parsing
   */
  static parseBinaryData(data: ArrayBuffer): SimulationState | null {
    try {
      const view = new DataView(data);
      
      // Check minimum size
      if (data.byteLength < this.HEADER_SIZE) {
        console.error('Invalid data size');
        return null;
      }
      
      // Parse header
      let offset = 0;
      const timestamp = view.getUint32(offset, false); // Big-endian
      offset += 4;
      const count = view.getUint32(offset, false);
      offset += 4;
      
      // Validate data size
      const expectedSize = this.HEADER_SIZE + this.LINK_SIZE * count;
      if (data.byteLength < expectedSize) {
        console.error(`Invalid data size: expected ${expectedSize}, got ${data.byteLength}`);
        return null;
      }
      
      // Parse links
      const links: LinkState[] = [];
      for (let i = 0; i < count; i++) {
        const id = view.getInt32(offset, false);
        offset += 4;
        
        const posX = view.getFloat32(offset, false);
        const posY = view.getFloat32(offset + 4, false);
        const posZ = view.getFloat32(offset + 8, false);
        offset += 12;
        
        const quatX = view.getFloat32(offset, false);
        const quatY = view.getFloat32(offset + 4, false);
        const quatZ = view.getFloat32(offset + 8, false);
        const quatW = view.getFloat32(offset + 12, false);
        offset += 16;
        
        links.push({
          id,
          pos: [posX, posY, posZ],
          quat: [quatX, quatY, quatZ, quatW],
        });
      }
      
      return {
        timestamp,
        count,
        links,
      };
    } catch (error) {
      console.error('Error parsing binary data:', error);
      return null;
    }
  }
  
  /**
   * Pack control command into binary format
   * 
   * Control Command Format:
   * [CommandType(uint8)][Count(uint16)][{ID(int32), Value(float32)}...]
   */
  static packControlCommand(
    commandType: number,
    commands: { id: number; value: number }[]
  ): ArrayBuffer {
    const count = commands.length;
    const bufferSize = 3 + count * 8; // 3 bytes header + 8 bytes per command
    const buffer = new ArrayBuffer(bufferSize);
    const view = new DataView(buffer);
    
    // Pack header
    view.setUint8(0, commandType);
    view.setUint16(1, count, false); // Big-endian
    
    // Pack commands
    let offset = 3;
    for (const cmd of commands) {
      view.setInt32(offset, cmd.id, false);
      view.setFloat32(offset + 4, cmd.value, false);
      offset += 8;
    }
    
    return buffer;
  }
}

/**
 * Control command types (matching backend)
 */
export enum ControlCommandType {
  SET_POSITION = 0x01,
  SET_VELOCITY = 0x02,
  SET_TORQUE = 0x03,
  RESET_SIMULATION = 0x04,
  APPLY_FORCE = 0x05,
  SWITCH_CONTROLLER = 0x06,
}

/**
 * Helper functions for common operations
 */
export const ProtocolUtils = {
  /**
   * Calculate robot height from link states
   */
  calculateRobotHeight(links: LinkState[]): number {
    if (links.length === 0) return 0;
    
    // Find base link (id = -1)
    const baseLink = links.find((link) => link.id === -1);
    if (baseLink) {
      return baseLink.pos[2]; // Z position
    }
    
    // Fallback: use the lowest Z position
    const minZ = Math.min(...links.map((link) => link.pos[2]));
    return minZ;
  },
  
  /**
   * Convert quaternion to Euler angles
   */
  quaternionToEuler(q: [number, number, number, number]): [number, number, number] {
    const [x, y, z, w] = q;
    
    // Roll (x-axis rotation)
    const sinr_cosp = 2 * (w * x + y * z);
    const cosr_cosp = 1 - 2 * (x * x + y * y);
    const roll = Math.atan2(sinr_cosp, cosr_cosp);
    
    // Pitch (y-axis rotation)
    const sinp = 2 * (w * y - z * x);
    let pitch;
    if (Math.abs(sinp) >= 1) {
      pitch = Math.copysign(Math.PI / 2, sinp); // Use 90 degrees if out of range
    } else {
      pitch = Math.asin(sinp);
    }
    
    // Yaw (z-axis rotation)
    const siny_cosp = 2 * (w * z + x * y);
    const cosy_cosp = 1 - 2 * (y * y + z * z);
    const yaw = Math.atan2(siny_cosp, cosy_cosp);
    
    return [roll, pitch, yaw];
  },
  
  /**
   * Create position control command
   */
  createPositionCommand(positions: number[]): ArrayBuffer {
    const commands = positions.map((value, id) => ({ id, value }));
    return SimulationProtocol.packControlCommand(ControlCommandType.SET_POSITION, commands);
  },
  
  /**
   * Create velocity control command
   */
  createVelocityCommand(velocities: number[]): ArrayBuffer {
    const commands = velocities.map((value, id) => ({ id, value }));
    return SimulationProtocol.packControlCommand(ControlCommandType.SET_VELOCITY, commands);
  },
  
  /**
   * Create torque control command
   */
  createTorqueCommand(torques: number[]): ArrayBuffer {
    const commands = torques.map((value, id) => ({ id, value }));
    return SimulationProtocol.packControlCommand(ControlCommandType.SET_TORQUE, commands);
  },
  
  /**
   * Create reset command
   */
  createResetCommand(): ArrayBuffer {
    return SimulationProtocol.packControlCommand(ControlCommandType.RESET_SIMULATION, []);
  },
  
  /**
   * Create force application command
   */
  createForceCommand(linkIndex: number, force: number): ArrayBuffer {
    return SimulationProtocol.packControlCommand(ControlCommandType.APPLY_FORCE, [
      { id: linkIndex, value: force },
    ]);
  },
};