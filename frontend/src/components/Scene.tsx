/**
 * Scene Component
 * 
 * Main 3D scene with ground plane, lighting, and robot model
 */

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Sky, Environment } from '@react-three/drei';
import { RobotModel } from './RobotModel';
import { useStore } from '../store/useStore';

export const Scene: React.FC = () => {
  const { camera } = useStore();
  
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{
          position: camera.position,
          fov: 50,
          near: 0.1,
          far: 1000,
        }}
        shadows
        gl={{ antialias: true, alpha: true }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[10, 10, 5]}
          intensity={1}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <pointLight position={[-10, 10, -5]} intensity={0.5} />
        
        {/* Environment */}
        <Sky sunPosition={[100, 20, 100]} />
        <Environment preset="city" />
        
        {/* Ground */}
        <Grid
          args={[20, 20]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#6f6f6f"
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#9d4b4b"
          fadeDistance={30}
          fadeStrength={1}
          followCamera={false}
          infiniteGrid
        />
        
        {/* Ground plane for shadows */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.01]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <shadowMaterial opacity={0.3} />
        </mesh>
        
        {/* Robot Model */}
        <RobotModel />
        
        {/* Camera Controls */}
        <OrbitControls
          target={camera.target}
          enableDamping
          dampingFactor={0.05}
          minDistance={1}
          maxDistance={20}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  );
};