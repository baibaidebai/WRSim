/**
 * WebSocket Hook for real-time simulation communication
 * 
 * This hook manages WebSocket connections and handles:
 * - Connection lifecycle
 * - Binary data reception
 * - JSON message handling
 * - Automatic reconnection
 * - Performance monitoring
 */

import { useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { SimulationProtocol, ProtocolUtils } from './protocol';
import { ServerMessage, ControlCommand } from '../types';

interface UseWebSocketOptions {
  autoConnect?: boolean;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

export const useWebSocket = (options: UseWebSocketOptions = {}) => {
  const {
    autoConnect = true,
    reconnectInterval = 3000,
    maxReconnectAttempts = 5,
  } = options;
  
  const {
    connection,
    simulation,
    robot,
    ui,
    setConnectionStatus,
    setConnectionError,
    connect: storeConnect,
    disconnect: storeDisconnect,
    updateSimulationState,
    setSimulationRunning,
    updatePerformance,
    updateRobotHeight,
    setAvailableControllers,
    setSelectedController,
    setFPS,
  } = useStore();
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const fpsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  /**
   * Connect to WebSocket server
   */
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }
    
    storeConnect();
    
    try {
      const ws = new WebSocket(connection.url);
      wsRef.current = ws;
      
      ws.binaryType = 'arraybuffer'; // Important for binary data
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        setConnectionStatus('connected');
        setConnectionError(undefined);
        reconnectAttemptsRef.current = 0;
        setSimulationRunning(true);
        
        // Start FPS monitoring
        startFPSMonitoring();
      };
      
      ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          // Handle binary simulation data
          handleBinaryData(event.data);
        } else {
          // Handle JSON messages
          handleJsonMessage(event.data);
        }
      };
      
      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionError('WebSocket connection error');
      };
      
      ws.onclose = () => {
        console.log('WebSocket closed');
        setConnectionStatus('disconnected');
        setSimulationRunning(false);
        stopFPSMonitoring();
        
        // Attempt reconnection
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current++;
          console.log(`Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts})...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectInterval);
        } else {
          console.error('Max reconnection attempts reached');
          setConnectionError('Failed to reconnect after maximum attempts');
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      setConnectionError('Failed to create WebSocket connection');
      setConnectionStatus('error');
    }
  }, [
    connection.url,
    storeConnect,
    setConnectionStatus,
    setConnectionError,
    setSimulationRunning,
    maxReconnectAttempts,
    reconnectInterval,
  ]);
  
  /**
   * Disconnect from WebSocket server
   */
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    stopFPSMonitoring();
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    storeDisconnect();
  }, [storeDisconnect]);
  
  /**
   * Handle binary simulation data
   */
  const handleBinaryData = useCallback((data: ArrayBuffer) => {
    const state = SimulationProtocol.parseBinaryData(data);
    if (state) {
      updateSimulationState(state);
      
      // Update robot height
      const height = ProtocolUtils.calculateRobotHeight(state.links);
      updateRobotHeight(height);
      
      // Update frame count for FPS calculation
      frameCountRef.current++;
    }
  }, [updateSimulationState, updateRobotHeight]);
  
  /**
   * Handle JSON messages
   */
  const handleJsonMessage = useCallback((data: string) => {
    try {
      const message: ServerMessage = JSON.parse(data);
      
      switch (message.type) {
        case 'status':
          console.log('Status:', message.message);
          
          // Update connection status to connected
          setConnectionStatus('connected');
          
          // Update available controllers
          if (message.controllers) {
            setAvailableControllers(message.controllers);
          }
          
          // Update selected controller
          if (message.controller) {
            setSelectedController(message.controller);
          }
          
          // Update performance stats
          if (message.performance) {
            updatePerformance(message.performance);
          }
          break;
          
        case 'error':
          console.error('Server error:', message.message);
          setConnectionError(message.message || 'Unknown server error');
          break;
          
        case 'controller':
          console.log('Controller updated:', message.controller);
          setSelectedController(message.controller || 'zero');
          break;
          
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Failed to parse JSON message:', error);
    }
  }, [setAvailableControllers, setSelectedController, updatePerformance, setConnectionError]);
  
  /**
   * Send JSON command
   */
  const sendCommand = useCallback((command: ControlCommand) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(command));
    } else {
      console.warn('WebSocket not connected, cannot send command');
    }
  }, []);
  
  /**
   * Send binary command
   */
  const sendBinaryCommand = useCallback((data: ArrayBuffer) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(data);
    } else {
      console.warn('WebSocket not connected, cannot send binary command');
    }
  }, []);
  
  /**
   * Reset simulation
   */
  const resetSimulation = useCallback(() => {
    sendCommand({ type: 'reset' });
  }, [sendCommand]);
  
  /**
   * Switch controller
   */
  const switchController = useCallback((controllerName: string) => {
    sendCommand({ type: 'controller', controller: controllerName });
  }, [sendCommand]);
  
  /**
   * Apply external force
   */
  const applyForce = useCallback((linkIndex: number, force: [number, number, number]) => {
    sendCommand({ type: 'apply_force', link_index: linkIndex, force });
  }, [sendCommand]);
  
  /**
   * Start FPS monitoring
   */
  const startFPSMonitoring = useCallback(() => {
    lastFrameTimeRef.current = performance.now();
    frameCountRef.current = 0;
    
    fpsTimeoutRef.current = setInterval(() => {
      const currentTime = performance.now();
      const elapsed = (currentTime - lastFrameTimeRef.current) / 1000; // Convert to seconds
      
      if (elapsed > 0) {
        const fps = frameCountRef.current / elapsed;
        setFPS(Math.round(fps));
      }
      
      // Reset counters
      lastFrameTimeRef.current = currentTime;
      frameCountRef.current = 0;
    }, 1000); // Update every second
  }, [setFPS]);
  
  /**
   * Stop FPS monitoring
   */
  const stopFPSMonitoring = useCallback(() => {
    if (fpsTimeoutRef.current) {
      clearInterval(fpsTimeoutRef.current);
      fpsTimeoutRef.current = null;
    }
  }, []);
  
  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    
    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);
  
  return {
    connect,
    disconnect,
    sendCommand,
    sendBinaryCommand,
    resetSimulation,
    switchController,
    applyForce,
    isConnected: wsRef.current?.readyState === WebSocket.OPEN || connection.status === 'connected',
    isConnecting: connection.status === 'connecting',
    connectionError: connection.error,
  };
};