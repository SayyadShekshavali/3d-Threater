import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { AUDITORIUM_CONFIG, SEAT_MAP } from '../../theatre/layout';
import { useTheatreStore, type CameraMode } from '../../store/useTheatreStore';

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const getThree = useThree((s) => s.get);
  const gl = useThree((s) => s.gl);

  const cameraMode = useTheatreStore((s) => s.cameraMode);
  const activeSeatId = useTheatreStore((s) => s.activeSeatId);
  const cameraResetTick = useTheatreStore((s) => s.cameraResetTick);

  const prevModeRef = useRef<CameraMode>('overview');
  const isTransitioningRef = useRef(false);

  const desiredPosRef = useRef(new THREE.Vector3(...AUDITORIUM_CONFIG.overviewCamera.position));
  const desiredTargetRef = useRef(new THREE.Vector3(...AUDITORIUM_CONFIG.overviewCamera.target));
  const currentLookRef = useRef(new THREE.Vector3(...AUDITORIUM_CONFIG.overviewCamera.target));
  const desiredFovRef = useRef<number>(AUDITORIUM_CONFIG.overviewCamera.fov);

  // Smooth seated head-look offsets (radians) when dragging in MY SEAT mode
  const lookYawTargetRef = useRef(0);
  const lookPitchTargetRef = useRef(0);
  const lookYawRef = useRef(0);
  const lookPitchRef = useRef(0);
  const isDraggingSeatedRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const scratchDir = useRef(new THREE.Vector3());
  const scratchRight = useRef(new THREE.Vector3());
  const scratchUp = useRef(new THREE.Vector3());
  const scratchRotatedLook = useRef(new THREE.Vector3());

  // Initialize exact bird's-eye target on mount
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.target.set(...AUDITORIUM_CONFIG.overviewCamera.target);
      controlsRef.current.update();
    }
  }, []);

  // Pointer-drag head-look listener active only while in MY SEAT mode
  useEffect(() => {
    if (cameraMode !== 'my-seat') return;

    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDraggingSeatedRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingSeatedRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      lookYawTargetRef.current = THREE.MathUtils.clamp(
        lookYawTargetRef.current - dx * 0.0045,
        -1.15,
        1.15
      );
      lookPitchTargetRef.current = THREE.MathUtils.clamp(
        lookPitchTargetRef.current + dy * 0.0035,
        -0.5,
        0.55
      );
    };

    const onPointerUp = () => {
      isDraggingSeatedRef.current = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      isDraggingSeatedRef.current = false;
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [cameraMode, gl]);

  // Trigger smooth cinematic transitions whenever mode, active seat, or reset changes
  useEffect(() => {
    const controls = controlsRef.current;
    const prevMode = prevModeRef.current;
    prevModeRef.current = cameraMode;

    // Reset head-look angles smoothly toward screen center whenever mode or seat changes
    lookYawTargetRef.current = 0;
    lookPitchTargetRef.current = 0;

    if (cameraMode === 'overview') {
      if (controls && prevMode === 'my-seat') {
        controls.target.copy(currentLookRef.current);
      }
      desiredPosRef.current.set(...AUDITORIUM_CONFIG.overviewCamera.position);
      desiredTargetRef.current.set(...AUDITORIUM_CONFIG.overviewCamera.target);
      desiredFovRef.current = AUDITORIUM_CONFIG.overviewCamera.fov;
      isTransitioningRef.current = true;
      return;
    }

    if (cameraMode === 'explore') {
      desiredFovRef.current = AUDITORIUM_CONFIG.exploreCamera.fov;

      if (prevMode === 'my-seat' && activeSeatId && SEAT_MAP[activeSeatId]) {
        const seat = SEAT_MAP[activeSeatId];
        if (controls) {
          controls.target.copy(currentLookRef.current);
        }
        desiredPosRef.current.set(
          THREE.MathUtils.clamp(seat.eyePosition[0] * 0.85, -9, 9),
          seat.eyePosition[1] + 2.2,
          Math.min(seat.eyePosition[2] + 3.4, 14.5)
        );
        desiredTargetRef.current.set(0, 4.2, -9.5);
      } else {
        desiredPosRef.current.set(...AUDITORIUM_CONFIG.exploreCamera.position);
        desiredTargetRef.current.set(...AUDITORIUM_CONFIG.exploreCamera.target);
      }

      isTransitioningRef.current = true;
      return;
    }

    if (cameraMode === 'my-seat' && activeSeatId && SEAT_MAP[activeSeatId]) {
      const seat = SEAT_MAP[activeSeatId];

      // Seed currentLookRef from OrbitControls target when entering from Overview/Explore
      if (prevMode !== 'my-seat' && controls) {
        currentLookRef.current.copy(controls.target);
      } else if (prevMode !== 'my-seat') {
        const cam = getThree().camera;
        cam.getWorldDirection(scratchDir.current);
        currentLookRef.current.copy(cam.position).addScaledVector(scratchDir.current, 14);
      }

      desiredPosRef.current.set(...seat.eyePosition);
      desiredTargetRef.current.set(...seat.lookTarget);
      desiredFovRef.current = AUDITORIUM_CONFIG.mySeatFov;
      isTransitioningRef.current = true;
    }
  }, [cameraMode, activeSeatId, cameraResetTick, getThree]);

  useFrame((state, rawDelta) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const delta = Math.min(rawDelta, 0.05);

    // Smoothly interpolate FOV across modes
    if (Math.abs(cam.fov - desiredFovRef.current) > 0.05) {
      cam.fov = THREE.MathUtils.damp(cam.fov, desiredFovRef.current, 4.8, delta);
      cam.updateProjectionMatrix();
    }

    if (cameraMode === 'my-seat') {
      const speed = 4.6;

      cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredPosRef.current.x, speed, delta);
      cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredPosRef.current.y, speed, delta);
      cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredPosRef.current.z, speed, delta);

      currentLookRef.current.x = THREE.MathUtils.damp(
        currentLookRef.current.x,
        desiredTargetRef.current.x,
        speed,
        delta
      );
      currentLookRef.current.y = THREE.MathUtils.damp(
        currentLookRef.current.y,
        desiredTargetRef.current.y,
        speed,
        delta
      );
      currentLookRef.current.z = THREE.MathUtils.damp(
        currentLookRef.current.z,
        desiredTargetRef.current.z,
        speed,
        delta
      );

      lookYawRef.current = THREE.MathUtils.damp(lookYawRef.current, lookYawTargetRef.current, 8, delta);
      lookPitchRef.current = THREE.MathUtils.damp(
        lookPitchRef.current,
        lookPitchTargetRef.current,
        8,
        delta
      );

      // Compute forward direction toward screen center and apply subtle seated head-look rotation
      scratchDir.current.subVectors(currentLookRef.current, cam.position).normalize();
      if (Math.abs(lookYawRef.current) > 0.0005 || Math.abs(lookPitchRef.current) > 0.0005) {
        scratchUp.current.set(0, 1, 0);
        scratchRight.current.crossVectors(scratchDir.current, scratchUp.current).normalize();
        scratchDir.current.applyAxisAngle(scratchUp.current, lookYawRef.current);
        scratchDir.current.applyAxisAngle(scratchRight.current, lookPitchRef.current);
      }

      scratchRotatedLook.current.copy(cam.position).addScaledVector(scratchDir.current, 12);
      cam.lookAt(scratchRotatedLook.current);
      return;
    }

    const controls = controlsRef.current;
    if (!controls) return;

    if (isTransitioningRef.current) {
      const speed = 4.2;

      cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredPosRef.current.x, speed, delta);
      cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredPosRef.current.y, speed, delta);
      cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredPosRef.current.z, speed, delta);

      controls.target.x = THREE.MathUtils.damp(
        controls.target.x,
        desiredTargetRef.current.x,
        speed,
        delta
      );
      controls.target.y = THREE.MathUtils.damp(
        controls.target.y,
        desiredTargetRef.current.y,
        speed,
        delta
      );
      controls.target.z = THREE.MathUtils.damp(
        controls.target.z,
        desiredTargetRef.current.z,
        speed,
        delta
      );

      controls.update();

      const posDist = cam.position.distanceTo(desiredPosRef.current);
      const tgtDist = controls.target.distanceTo(desiredTargetRef.current);

      if (posDist < 0.04 && tgtDist < 0.05) {
        cam.position.copy(desiredPosRef.current);
        controls.target.copy(desiredTargetRef.current);
        controls.update();
        isTransitioningRef.current = false;
      }
    }
  });

  const handleControlStart = () => {
    isTransitioningRef.current = false;
  };

  const isSeated = cameraMode === 'my-seat';
  const isOverview = cameraMode === 'overview';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isSeated}
      enableDamping
      dampingFactor={0.075}
      enableZoom={!isSeated}
      enablePan={!isSeated}
      rotateSpeed={0.72}
      zoomSpeed={0.9}
      panSpeed={0.8}
      minDistance={isOverview ? 10 : 1.5}
      maxDistance={isOverview ? 46 : 40}
      minPolarAngle={isOverview ? 0.2 : 0.1}
      maxPolarAngle={isOverview ? Math.PI * 0.46 : Math.PI * 0.85}
      onStart={handleControlStart}
    />
  );
}
