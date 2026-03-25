/**
 * Robot Model Component
 * 
 * Renders the wheel-legged robot using procedural geometry
 * (since we don't have actual mesh files in the frontend)
 */

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store/useStore';

interface RobotModelProps {
  scale?: number;
}

export const RobotModel: React.FC<RobotModelProps> = ({ scale = 1 }) => {
  const { simulation } = useStore();
  const groupRef = useRef<THREE.Group>(null);
  
  // Create robot parts (procedural geometry)
  const robotParts = useMemo(() => {
    const parts: {
      id: number;
      type: 'base' | 'leg' | 'wheel';
      position: [number, number, number];
      rotation: [number, number, number];
      scale: [number, number, number];
      color: string;
    }[] = [];
    
    // Base link (main body)
    parts.push({
      id: -1,
      type: 'base',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [0.2, 0.15, 0.1],
      color: '#5c7cfa',
    });
    
    // Left front leg
    parts.push({
      id: 0,
      type: 'leg',
      position: [0.05, 0.17, 0.13],
      rotation: [-Math.PI / 2, 0, 0],
      scale: [0.15, 0.02, 0.02],
      color: '#868e96',
    });
    
    parts.push({
      id: 1,
      type: 'leg',
      position: [0.2, 0.17, 0.13],
      rotation: [0, 0, 0],
      scale: [0.15, 0.02, 0.02],
      color: '#868e96',
    });
    
    // Left wheel
    parts.push({
      id: 2,
      type: 'wheel',
      position: [0.2, 0.17, 0.13],
      rotation: [Math.PI / 2, 0, 0],
      scale: [0.08, 0.02, 0.08],
      color: '#343a40',
    });
    
    // Right front leg
    parts.push({
      id: 3,
      type: 'leg',
      position: [0.05, -0.17, 0.13],
      rotation: [-Math.PI / 2, 0, 0],
      scale: [0.15, 0.02, 0.02],
      color: '#868e96',
    });
    
    parts.push({
      id: 4,
      type: 'leg',
      position: [0.2, -0.17, 0.13],
      rotation: [0, 0, 0],
      scale: [0.15, 0.02, 0.02],
      color: '#868e96',
    });
    
    // Right wheel
    parts.push({
      id: 5,
      type: 'wheel',
      position: [0.2, -0.17, 0.13],
      rotation: [Math.PI / 2, 0, 0],
      scale: [0.08, 0.02, 0.08],
      color: '#343a40',
    });
    
    return parts;
  }, []);
  
  // Update robot positions from simulation data
  useFrame(() => {
    if (groupRef.current && simulation.state) {
      const { links } = simulation.state;
      
      // Update each part based on simulation data
      links.forEach((link) => {
        const partIndex = robotParts.findIndex((p) => p.id === link.id);
        if (partIndex !== -1) {
          const part = robotParts[partIndex];
          const mesh = groupRef.current?.children[partIndex] as THREE.Mesh;
          
          if (mesh) {
            // Update position
            mesh.position.set(link.pos[0], link.pos[1], link.pos[2]);
            
            // Update rotation from quaternion
            const quat = new THREE.Quaternion(
              link.quat[0],
              link.quat[1],
              link.quat[2],
              link.quat[3]
            );
            mesh.setRotationFromQuaternion(quat);
          }
        }
      });
    }
  });
  
  return (
    <group ref={groupRef} scale={scale}>
      {robotParts.map((part) => (
        <RobotPart key={part.id} {...part} />
      ))}
    </group>
  );
};

interface RobotPartProps {
  id: number;
  type: 'base' | 'leg' | 'wheel';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
}

const RobotPart: React.FC<RobotPartProps> = ({
  type,
  position,
  rotation,
  scale,
  color,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Set initial position and rotation
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.position.set(position[0], position[1], position[2]);
      meshRef.current.rotation.set(rotation[0], rotation[1], rotation[2]);
    }
  });
  
  // Choose geometry based on part type
  const geometry = useMemo(() => {
    switch (type) {
      case 'base':
        return <boxGeometry args={scale} />;
      case 'leg':
        return <cylinderGeometry args={[scale[0], scale[0], scale[2], 8]} />;
      case 'wheel':
        return <cylinderGeometry args={[scale[0], scale[0], scale[1], 16]} />;
      default:
        return <boxGeometry args={scale} />;
    }
  }, [type, scale]);
  
  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      {geometry}
      <meshStandardMaterial
        color={color}
        metalness={0.3}
        roughness={0.7}
      />
    </mesh>
  );
};