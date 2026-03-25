/**
 * Control Panel Component
 * 
 * Provides controls for the simulation, including controller selection,
 * simulation reset, and force application
 */

import { useState } from 'react';
import { useStore } from '../store/useStore';
import { useWebSocket } from '../hooks/useWebSocket';

export const ControlPanel: React.FC = () => {
  const { ui, toggleDashboard, toggleControlPanel } = useStore();
  const { switchController, resetSimulation, applyForce, isConnected } = useWebSocket();
  
  const [forceValue, setForceValue] = useState(100);
  
  const handleControllerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const controller = e.target.value;
    switchController(controller);
  };
  
  const handleReset = () => {
    resetSimulation();
  };
  
  const handleApplyForce = () => {
    // Apply force to base link
    applyForce(-1, [0, 0, forceValue]);
  };
  
  const handleApplyRandomForce = () => {
    // Apply random force
    const fx = (Math.random() - 0.5) * 200;
    const fy = (Math.random() - 0.5) * 200;
    const fz = Math.random() * 100;
    applyForce(-1, [fx, fy, fz]);
  };
  
  return (
    <div className="bg-gray-900 bg-opacity-90 text-white p-4 rounded-lg backdrop-blur-sm border border-gray-700">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Control Panel</h2>
        <button
          onClick={toggleControlPanel}
          className="text-gray-400 hover:text-white transition-colors"
        >
          ✕
        </button>
      </div>
      
      {/* Controller Selection */}
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2 text-gray-300">
          Controller
        </label>
        <select
          value={ui.selectedController}
          onChange={handleControllerChange}
          disabled={!isConnected}
          className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {ui.availableControllers.map((controller) => (
            <option key={controller} value={controller}>
              {controller.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </option>
          ))}
        </select>
      </div>
      
      {/* Simulation Controls */}
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2 text-gray-300">
          Simulation
        </label>
        <div className="space-y-2">
          <button
            onClick={handleReset}
            disabled={!isConnected}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded transition-colors"
          >
            Reset Simulation
          </button>
        </div>
      </div>
      
      {/* Force Application */}
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2 text-gray-300">
          External Force
        </label>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <input
              type="range"
              min="0"
              max="500"
              value={forceValue}
              onChange={(e) => setForceValue(Number(e.target.value))}
              disabled={!isConnected}
              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="text-sm text-gray-400 w-12 text-right">
              {forceValue}N
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleApplyForce}
              disabled={!isConnected}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded transition-colors"
            >
              Apply Upward Force
            </button>
            <button
              onClick={handleApplyRandomForce}
              disabled={!isConnected}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded transition-colors"
            >
              Random Force
            </button>
          </div>
        </div>
      </div>
      
      {/* View Controls */}
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2 text-gray-300">
          View
        </label>
        <div className="space-y-2">
          <button
            onClick={toggleDashboard}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded transition-colors"
          >
            {ui.showDashboard ? 'Hide' : 'Show'} Dashboard
          </button>
        </div>
      </div>
      
      {/* Info */}
      <div className="text-xs text-gray-400 border-t border-gray-700 pt-3">
        <p className="mb-1">
          <strong>Note:</strong> Simulation runs at 60Hz (16.67ms).
        </p>
        <p>
          Ensure your backend server is running on ws://localhost:8000/ws
        </p>
      </div>
    </div>
  );
};