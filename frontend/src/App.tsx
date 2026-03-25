/**
 * Main App Component
 * 
 * Combines the 3D scene, dashboard, and control panel
 */

import { useStore } from './store/useStore';
import { Scene } from './components/Scene';
import { Dashboard } from './components/Dashboard';
import { ControlPanel } from './components/ControlPanel';
import { useWebSocket } from './hooks/useWebSocket';

const App: React.FC = () => {
  const { ui } = useStore();
  const { isConnected } = useWebSocket();
  
  return (
    <div className="relative w-full h-full">
      {/* 3D Scene */}
      <Scene />
      
      {/* Connection Status Banner */}
      {!isConnected && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg z-10">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
            <span className="font-semibold">Disconnected from server</span>
          </div>
        </div>
      )}
      
      {/* Dashboard */}
      {ui.showDashboard && (
        <div className="absolute top-4 left-4 w-72 z-10">
          <Dashboard />
        </div>
      )}
      
      {/* Control Panel */}
      {ui.showControlPanel && (
        <div className="absolute top-4 right-4 w-80 z-10">
          <ControlPanel />
        </div>
      )}
      
      {/* Title */}
      <div className="absolute bottom-4 left-4 text-white bg-black bg-opacity-50 px-4 py-2 rounded-lg backdrop-blur-sm">
        <h1 className="text-xl font-bold">Robot Simulation Platform</h1>
        <p className="text-sm text-gray-300">Wheel-Legged Robot • 60Hz Simulation</p>
      </div>
    </div>
  );
};

export default App;