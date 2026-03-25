/**
 * Dashboard Component
 * 
 * Displays real-time simulation statistics and connection status
 */

import { useStore } from '../store/useStore';
import { useWebSocket } from '../hooks/useWebSocket';

export const Dashboard: React.FC = () => {
  const { connection, simulation, robot, ui } = useStore();
  const { isConnected, connectionError } = useWebSocket();
  
  const getStatusColor = () => {
    switch (connection.status) {
      case 'connected':
        return 'text-green-500';
      case 'connecting':
        return 'text-yellow-500';
      case 'error':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };
  
  const getStatusText = () => {
    switch (connection.status) {
      case 'connected':
        return 'Connected';
      case 'connecting':
        return 'Connecting...';
      case 'error':
        return 'Error';
      default:
        return 'Disconnected';
    }
  };
  
  return (
    <div className="bg-gray-900 bg-opacity-90 text-white p-4 rounded-lg backdrop-blur-sm border border-gray-700">
      <h2 className="text-lg font-bold mb-3">Dashboard</h2>
      
      {/* Connection Status */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Connection:</span>
          <span className={`font-semibold ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>
        {connectionError && (
          <div className="text-red-400 text-sm mt-1">{connectionError}</div>
        )}
      </div>
      
      {/* FPS */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">FPS:</span>
          <span className="font-semibold text-blue-400">
            {ui.fps}
          </span>
        </div>
      </div>
      
      {/* Simulation Time */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Sim Time:</span>
          <span className="font-semibold">
            {simulation.performance?.sim_time.toFixed(2) || '0.00'}s
          </span>
        </div>
      </div>
      
      {/* Frame Count */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Frames:</span>
          <span className="font-semibold">
            {simulation.performance?.frame_count || 0}
          </span>
        </div>
      </div>
      
      {/* Robot Height */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Robot Height:</span>
          <span className="font-semibold text-green-400">
            {robot.height.toFixed(3)}m
          </span>
        </div>
      </div>
      
      {/* Frequency */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Frequency:</span>
          <span className="font-semibold text-purple-400">
            {simulation.performance?.actual_frequency.toFixed(1) || '0.0'}Hz
          </span>
        </div>
      </div>
      
      {/* Performance Metrics */}
      {simulation.performance && (
        <div className="border-t border-gray-700 pt-3 mt-3">
          <h3 className="text-sm font-semibold mb-2 text-gray-300">Performance</h3>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">Avg Step:</span>
              <span>{(simulation.performance.avg_step_duration * 1000).toFixed(2)}ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Max Step:</span>
              <span>{(simulation.performance.max_step_duration * 1000).toFixed(2)}ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Overloads:</span>
              <span className={simulation.performance.overload_count > 0 ? 'text-red-400' : 'text-green-400'}>
                {simulation.performance.overload_count}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};