/**
 * Robot Model Component
 * 
 * Renders the wheel-legged robot using actual STL mesh files
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { useStore } from '../store/useStore';

interface RobotModelProps {
  scale?: number;
}

export const RobotModel: React.FC<RobotModelProps> = ({ scale = 1 }) => {
  // Load all STL meshes using useLoader
  const baseGeometry = useLoader(STLLoader, '/meshes/base_link.STL');
  const lf0Geometry = useLoader(STLLoader, '/meshes/lf0_Link.STL');
  const lf1Geometry = useLoader(STLLoader, '/meshes/lf1_Link.STL');
  const lWheelGeometry = useLoader(STLLoader, '/meshes/l_wheel_Link.STL');
  const rf0Geometry = useLoader(STLLoader, '/meshes/rf0_Link.STL');
  const rf1Geometry = useLoader(STLLoader, '/meshes/rf1_Link.STL');
  const rWheelGeometry = useLoader(STLLoader, '/meshes/r_wheel_Link.STL');
  
  return (
    <group scale={scale}>
      <RobotPart id={-1} geometry={baseGeometry} />
      <RobotPart id={0} geometry={lf0Geometry} />
      <RobotPart id={1} geometry={lf1Geometry} />
      <RobotPart id={2} geometry={lWheelGeometry} />
      <RobotPart id={3} geometry={rf0Geometry} />
      <RobotPart id={4} geometry={rf1Geometry} />
      <RobotPart id={5} geometry={rWheelGeometry} />
    </group>
  );
};

interface RobotPartProps {
  id: number;
  geometry?: THREE.BufferGeometry;
}

const RobotPart: React.FC<RobotPartProps> = ({
  id,
  geometry,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const collisionRef = useRef<THREE.Mesh>(null);
  const axesRef = useRef<THREE.Group>(null);
  const { simulation } = useStore();
  
  // Define collision geometry for wheels (cylinders)
  const wheelCollisionGeometry = id === 2 || id === 5 
    ? new THREE.CylinderGeometry(0.0675, 0.0675, 0.025, 32)
    : null;
  
  // Coordinate transformation from PyBullet (Z-up) to Three.js (Y-up)
  const transformCoordinates = (pos: number[], quat: number[]) => {
    // Transform position: PyBullet (x, y, z) -> Three.js (x, z, -y)
    const newPos = [pos[0], pos[2], -pos[1]];
    
    // Transform quaternion: apply -90 degrees around X-axis
    const pybulletQuat = new THREE.Quaternion(quat[0], quat[1], quat[2], quat[3]);
    const pybulletMatrix = new THREE.Matrix4().makeRotationFromQuaternion(pybulletQuat);
    
    // Create rotation matrix for coordinate transformation: -90 degrees around X-axis
    const transformMatrix = new THREE.Matrix4();
    const euler = new THREE.Euler(-Math.PI / 2, 0, 0, 'XYZ');
    transformMatrix.makeRotationFromEuler(euler);
    
    // Apply transformation: transformed_matrix = transform_matrix * original_matrix
    const transformedMatrix = transformMatrix.multiply(pybulletMatrix);
    
    // Convert back to quaternion
    const transformedQuat = new THREE.Quaternion();
    transformedQuat.setFromRotationMatrix(transformedMatrix);
    
    // Debug output for all links (less frequent)
    if (Math.random() < 0.005) {
      console.log(`Link ${id} debug:`);
      console.log('  Original pos:', pos);
      console.log('  Transformed pos:', newPos);
      console.log('  Original quat:', quat);
      console.log('  Transformed quat:', [transformedQuat.x, transformedQuat.y, transformedQuat.z, transformedQuat.w]);
    }
    
    return {
      position: newPos,
      quaternion: transformedQuat
    };
  };
  
  // Update position and rotation from simulation data
  useFrame(() => {
    if (meshRef.current && simulation.state && axesRef.current) {
      const link = simulation.state.links.find((l) => l.id === id);
      
      if (link) {
        // Apply coordinate transformation
        const transformed = transformCoordinates(link.pos, link.quat);
        
        // Apply position correction for base_link (torso)
        // Move torso in its local coordinate system
        // Offset: 0.06 in X direction, -0.08 in Z direction
        if (id === -1) {
          const localOffset = new THREE.Vector3(0.06, 0, -0.08);
          localOffset.applyQuaternion(transformed.quaternion);
          transformed.position[0] += localOffset.x;
          transformed.position[1] += localOffset.y;
          transformed.position[2] += localOffset.z;
        }

        // Apply position correction for thighs (lf0_Link and rf0_Link)
        // Move thighs in their local coordinate system
        // Offset: -0.05 in X direction
        if (id === 0 || id === 3) {
          const localOffset = new THREE.Vector3(-0.05, 0, 0);
          localOffset.applyQuaternion(transformed.quaternion);
          transformed.position[0] += localOffset.x;
          transformed.position[1] += localOffset.y;
          transformed.position[2] += localOffset.z;
        }

        // Apply position correction for shanks (lf1_Link and rf1_Link)
        // Move shanks in their local coordinate system
        // Based on URDF: l_wheel_Joint origin is at y=0.25 in shank coordinates
        // Note: Left leg coordinate system is reversed compared to right leg
        if (id === 1) {
          // Left shank: -0.15 in Y direction (reversed coordinate system)
          const localOffset = new THREE.Vector3(0, -0.15, 0);
          localOffset.applyQuaternion(transformed.quaternion);
          transformed.position[0] += localOffset.x;
          transformed.position[1] += localOffset.y;
          transformed.position[2] += localOffset.z;
        } else if (id === 4) {
          // Right shank: +0.15 in Y direction
          const localOffset = new THREE.Vector3(0, 0.15, 0);
          localOffset.applyQuaternion(transformed.quaternion);
          transformed.position[0] += localOffset.x;
          transformed.position[1] += localOffset.y;
          transformed.position[2] += localOffset.z;
        }
        
        // Update position
        meshRef.current.position.set(
          transformed.position[0],
          transformed.position[1],
          transformed.position[2]
        );
        
        // Update rotation from transformed quaternion
        meshRef.current.setRotationFromQuaternion(transformed.quaternion);
        
        // Update collision mesh position and rotation
        if (collisionRef.current) {
          collisionRef.current.position.copy(meshRef.current.position);
          collisionRef.current.quaternion.copy(meshRef.current.quaternion);
          
          // Add offset for wheel collision (0.03 in Z direction in URDF)
          if (id === 2 || id === 5) {
            const offset = new THREE.Vector3(0, 0, 0.03);
            offset.applyQuaternion(meshRef.current.quaternion);
            collisionRef.current.position.add(offset);
          }
        }
        
        // Update axes helper position and rotation
        axesRef.current.position.copy(meshRef.current.position);
        axesRef.current.quaternion.copy(meshRef.current.quaternion);
      }
    }
  });
  
  return (
    <group>
      <mesh 
        ref={meshRef} 
        geometry={geometry} 
        castShadow 
        receiveShadow
      >
        <meshStandardMaterial
          color="#797979"
          metalness={0.3}
          roughness={0.7}
        />
      </mesh>
      
      {/* Collision visualization */}
      {(id === 2 || id === 5) && wheelCollisionGeometry && (
        <mesh 
          ref={collisionRef}
          geometry={wheelCollisionGeometry}
          receiveShadow
        >
          <meshStandardMaterial
            color="#ff0000"
            transparent
            opacity={0.3}
            wireframe={false}
          />
        </mesh>
      )}
      
      {/* Coordinate axes helper */}
      <group ref={axesRef}>
        <axesHelper args={[0.15]} />
      </group>
    </group>
  );
};