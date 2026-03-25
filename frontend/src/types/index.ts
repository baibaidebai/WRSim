/**
 * Type definitions for the robot simulation frontend
 */

// Binary protocol types
export interface LinkState {
  id: number;
  pos: [number, number, number];
  quat: [number, number, number, number];
}

export interface SimulationState {
  timestamp: number;
  count: number;
  links: LinkState[];
}

// Connection status
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

// WebSocket message types
export interface ServerMessage {
  type: 'status' | 'error' | 'controller';
  message?: string;
  frequency?: number;
  controllers?: string[];
  controller?: string;
  performance?: PerformanceStats;
}

export interface PerformanceStats {
  sim_time: number;
  frame_count: number;
  avg_step_duration: number;
  max_step_duration: number;
  overload_count: number;
  target_frequency: number;
  actual_frequency: number;
}

// Control command types
export type ControlCommandType =
  | 'reset'
  | 'controller'
  | 'apply_force'
  | 'status';

export interface ControlCommand {
  type: ControlCommandType;
  controller?: string;
  link_index?: number;
  force?: [number, number, number];
  position?: [number, number, number];
}

// Camera control types
export type CameraMode = 'free' | 'follow';

export interface CameraState {
  mode: CameraMode;
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
}

// UI state
export interface UIState {
  showDashboard: boolean;
  showControlPanel: boolean;
  fps: number;
  selectedController: string;
  availableControllers: string[];
}

// Robot info
export interface RobotInfo {
  name: string;
  numJoints: number;
  numLinks: number;
  jointNames: string[];
  linkNames: string[];
}

// Store state
export interface AppState {
  connection: {
    status: ConnectionStatus;
    url: string;
    error?: string;
  };
  simulation: {
    state: SimulationState | null;
    isRunning: boolean;
    performance: PerformanceStats | null;
  };
  robot: {
    info: RobotInfo | null;
    height: number;
  };
  camera: CameraState;
  ui: UIState;
}