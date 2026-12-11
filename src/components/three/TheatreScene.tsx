import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AUDITORIUM_CONFIG } from '../../theatre/layout';
import { useTheatreStore } from '../../store/useTheatreStore';
import { AuditoriumEnvironment } from './AuditoriumEnvironment';
import { CinemaScreen } from './CinemaScreen';
import { InstancedSeats } from './InstancedSeats';
import { CameraRig } from './CameraRig';

function TheatreLighting() {
  const houseLightsOn = useTheatreStore((s) => s.houseLightsOn);
  const cameraMode = useTheatreStore((s) => s.cameraMode);

  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyDirRef = useRef<THREE.DirectionalLight>(null);
  const rimDirRef = useRef<THREE.DirectionalLight>(null);
  const houseLight1Ref = useRef<THREE.PointLight>(null);
  const houseLight2Ref = useRef<THREE.PointLight>(null);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    const targetAmbient = houseLightsOn ? 0.28 : 0.04;
    const targetHemi = houseLightsOn
      ? 0.75 * (cameraMode === 'my-seat' ? 0.55 : 1.0) + 0.28
      : 0.09;
    const targetKeyDir = houseLightsOn ? 1.35 : 0.14;
    const targetRimDir = houseLightsOn ? 0.48 : 0.05;
    const targetHouseFactor = houseLightsOn ? (cameraMode === 'my-seat' ? 0.55 : 1.0) : 0;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        targetAmbient,
        3.5,
        delta
      );
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.damp(
        hemiRef.current.intensity,
        targetHemi,
        3.5,
        delta
      );
    }
    if (keyDirRef.current) {
      keyDirRef.current.intensity = THREE.MathUtils.damp(
        keyDirRef.current.intensity,
        targetKeyDir,
        3.5,
        delta
      );
    }
    if (rimDirRef.current) {
      rimDirRef.current.intensity = THREE.MathUtils.damp(
        rimDirRef.current.intensity,
        targetRimDir,
        3.5,
        delta
      );
    }
    if (houseLight1Ref.current) {
      houseLight1Ref.current.intensity = THREE.MathUtils.damp(
        houseLight1Ref.current.intensity,
        24 * targetHouseFactor,
        3.5,
        delta
      );
    }
    if (houseLight2Ref.current) {
      houseLight2Ref.current.intensity = THREE.MathUtils.damp(
        houseLight2Ref.current.intensity,
        22 * targetHouseFactor,
        3.5,
        delta
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.28} color="#94a3b8" />
      <hemisphereLight
        ref={hemiRef}
        args={['#cbd5e1', '#0f121a', 0.85]}
        position={[0, 14, 0]}
      />

      {/* Primary Architectural Key Light (angled for crisp riser & seat definition) */}
      <directionalLight
        ref={keyDirRef}
        position={[12, 20, 14]}
        intensity={1.35}
        color="#fff1db"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />

      {/* Cool Rim / Fill Light from opposite side for architectural bevel highlights */}
      <directionalLight ref={rimDirRef} position={[-14, 14, -6]} intensity={0.48} color="#60a5fa" />

      {/* Warm Recessed Auditorium Cove Lights */}
      <pointLight
        ref={houseLight1Ref}
        position={[0, 10.6, -1.5]}
        color="#fcd34d"
        intensity={24}
        distance={30}
        decay={1.6}
      />
      <pointLight
        ref={houseLight2Ref}
        position={[0, 10.8, 8.5]}
        color="#fde68a"
        intensity={22}
        distance={28}
        decay={1.6}
      />
    </>
  );
}

export function TheatreScene() {
  return (
    <div className="canvas-wrapper">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: AUDITORIUM_CONFIG.overviewCamera.position,
          fov: AUDITORIUM_CONFIG.overviewCamera.fov,
          near: 0.1,
          far: 120,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <color attach="background" args={['#06070c']} />
        <fog attach="fog" args={['#070910', 34, 78]} />

        <Suspense fallback={null}>
          <TheatreLighting />
          <AuditoriumEnvironment />
          <CinemaScreen />
          <InstancedSeats />
          <CameraRig />
        </Suspense>
      </Canvas>
    </div>
  );
}
