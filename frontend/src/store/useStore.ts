/**
 * Zustand store for managing application state
 */

import { create } from 'zustand';
import { AppState, ConnectionStatus, CameraMode } from '../types';

interface StoreActions {
  // Connection actions
  setConnectionStatus: (status: ConnectionStatus) => void;
  setConnectionError: (error: string) => void;
  connect: () => void;
  disconnect: () => void;
  
  // Simulation actions
  updateSimulationState: (state: AppState['simulation']['state']) => void;
  setSimulationRunning: (running: boolean) => void;
  updatePerformance: (performance: AppState['simulation']['performance']) => void;
  
  // Robot actions
  updateRobotHeight: (height: number) => void;
  setRobotInfo: (info: AppState['robot']['info']) => void;
  
  // Camera actions
  setCameraMode: (mode: CameraMode) => void;
  setCameraPosition: (position: [number, number, number]) => void;
  setCameraTarget: (target: [number, number, number]) => void;
  setCameraZoom: (zoom: number) => void;
  
  // UI actions
  toggleDashboard: () => void;
  toggleControlPanel: () => void;
  setFPS: (fps: number) => void;
  setSelectedController: (controller: string) => void;
  setAvailableControllers: (controllers: string[]) => void;
  
  // Reset
  reset: () => void;
}

const initialState: AppState = {
  connection: {
    status: 'disconnected',
    url: 'ws://localhost:8000/ws',
  },
  simulation: {
    state: null,
    isRunning: false,
    performance: null,
  },
  robot: {
    info: null,
    height: 0,
  },
  camera: {
    mode: 'free',
    position: [2, 2, 2],
    target: [0, 0, 0],
    zoom: 1,
  },
  ui: {
    showDashboard: true,
    showControlPanel: true,
    fps: 0,
    selectedController: 'zero',
    availableControllers: ['zero', 'gravity_compensation'],
  },
};

export const useStore = create<AppState & StoreActions>((set) => ({
  ...initialState,
  
  // Connection actions
  setConnectionStatus: (status) =>
    set((state) => ({
      connection: { ...state.connection, status },
    })),
  
  setConnectionError: (error) =>
    set((state) => ({
      connection: { ...state.connection, error, status: 'error' },
    })),
  
  connect: () =>
    set((state) => ({
      connection: { ...state.connection, status: 'connecting' },
    })),
  
  disconnect: () =>
    set((state) => ({
      connection: { ...state.connection, status: 'disconnected', error: undefined },
      simulation: { ...state.simulation, isRunning: false },
    })),
  
  // Simulation actions
  updateSimulationState: (state) =>
    set((prev) => ({
      simulation: { ...prev.simulation, state },
    })),
  
  setSimulationRunning: (running) =>
    set((state) => ({
      simulation: { ...state.simulation, isRunning: running },
    })),
  
  updatePerformance: (performance) =>
    set((state) => ({
      simulation: { ...state.simulation, performance },
    })),
  
  // Robot actions
  updateRobotHeight: (height) =>
    set((state) => ({
      robot: { ...state.robot, height },
    })),
  
  setRobotInfo: (info) =>
    set((state) => ({
      robot: { ...state.robot, info },
    })),
  
  // Camera actions
  setCameraMode: (mode) =>
    set((state) => ({
      camera: { ...state.camera, mode },
    })),
  
  setCameraPosition: (position) =>
    set((state) => ({
      camera: { ...state.camera, position },
    })),
  
  setCameraTarget: (target) =>
    set((state) => ({
      camera: { ...state.camera, target },
    })),
  
  setCameraZoom: (zoom) =>
    set((state) => ({
      camera: { ...state.camera, zoom },
    })),
  
  // UI actions
  toggleDashboard: () =>
    set((state) => ({
      ui: { ...state.ui, showDashboard: !state.ui.showDashboard },
    })),
  
  toggleControlPanel: () =>
    set((state) => ({
      ui: { ...state.ui, showControlPanel: !state.ui.showControlPanel },
    })),
  
  setFPS: (fps) =>
    set((state) => ({
      ui: { ...state.ui, fps },
    })),
  
  setSelectedController: (controller) =>
    set((state) => ({
      ui: { ...state.ui, selectedController: controller },
    })),
  
  setAvailableControllers: (controllers) =>
    set((state) => ({
      ui: { ...state.ui, availableControllers: controllers },
    })),
  
  // Reset
  reset: () => set(initialState),
}));