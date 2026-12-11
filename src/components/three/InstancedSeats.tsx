import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALL_SEATS, SEAT_MAP, TIER_META } from '../../theatre/layout';
import { useTheatreStore } from '../../store/useTheatreStore';

function buildPartGeometry(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  merged.computeVertexNormals();
  return merged;
}

function createQuiltedUpholsteryBumpMap(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, size, size);

    const step = 32;
    for (let y = -step; y <= size + step; y += step) {
      for (let x = -step; x <= size + step; x += step) {
        const grad = ctx.createRadialGradient(
          x + step * 0.5,
          y + step * 0.5,
          2,
          x + step * 0.5,
          y + step * 0.5,
          step * 0.55
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.7, '#d4d4d4');
        grad.addColorStop(1, '#686868');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x + step * 0.5, y);
        ctx.lineTo(x + step, y + step * 0.5);
        ctx.lineTo(x + step * 0.5, y + step);
        ctx.lineTo(x, y + step * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crisp recessed quilted seam lines
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 1.6;
    for (let i = -size; i < size * 2; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - size, size);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function createSeatGeometries() {
  // 1. Pedestal & Under-seat Frame
  const foot = new THREE.BoxGeometry(0.36, 0.04, 0.38);
  foot.translate(0, 0.02, 0.03);
  const stem = new THREE.CylinderGeometry(0.06, 0.08, 0.34, 12);
  stem.translate(0, 0.2, 0.03);
  const cradle = new THREE.BoxGeometry(0.56, 0.05, 0.48);
  cradle.translate(0, 0.37, 0.01);
  const pedestalGeo = buildPartGeometry([foot, stem, cradle]);

  // 2. Plush Contoured Seat Cushion
  const cushionBase = new THREE.BoxGeometry(0.62, 0.13, 0.56);
  cushionBase.rotateX(0.07);
  cushionBase.translate(0, 0.46, -0.02);
  const frontLip = new THREE.CylinderGeometry(0.065, 0.065, 0.62, 12);
  frontLip.rotateZ(Math.PI / 2);
  frontLip.translate(0, 0.44, -0.28);
  const cushionGeo = buildPartGeometry([cushionBase, frontLip]);

  // 3. Ergonomic Backrest + Headrest Bolster (tilted back toward +Z)
  const backMain = new THREE.BoxGeometry(0.6, 0.64, 0.13);
  backMain.rotateX(-0.2);
  backMain.translate(0, 0.81, 0.24);
  const headrest = new THREE.BoxGeometry(0.46, 0.2, 0.14);
  headrest.rotateX(-0.14);
  headrest.translate(0, 1.15, 0.3);
  const backrestGeo = buildPartGeometry([backMain, headrest]);

  // 4. Tailored Premium Seat Covers (draped headrest antimacassar + stitched side bolsters + seat cover)
  const headCoverFront = new THREE.BoxGeometry(0.42, 0.23, 0.03);
  headCoverFront.rotateX(-0.14);
  headCoverFront.translate(0, 1.14, 0.215);

  const headCoverTop = new THREE.BoxGeometry(0.42, 0.04, 0.165);
  headCoverTop.rotateX(-0.14);
  headCoverTop.translate(0, 1.255, 0.295);

  const headCoverBack = new THREE.BoxGeometry(0.42, 0.22, 0.028);
  headCoverBack.rotateX(-0.14);
  headCoverBack.translate(0, 1.14, 0.375);

  const bolsterLeft = new THREE.BoxGeometry(0.075, 0.56, 0.155);
  bolsterLeft.rotateX(-0.2);
  bolsterLeft.translate(-0.28, 0.8, 0.225);

  const bolsterRight = new THREE.BoxGeometry(0.075, 0.56, 0.155);
  bolsterRight.rotateX(-0.2);
  bolsterRight.translate(0.28, 0.8, 0.225);

  const cushionTopCover = new THREE.BoxGeometry(0.5, 0.032, 0.48);
  cushionTopCover.rotateX(0.07);
  cushionTopCover.translate(0, 0.525, -0.02);

  const coverGeo = buildPartGeometry([
    headCoverFront,
    headCoverTop,
    headCoverBack,
    bolsterLeft,
    bolsterRight,
    cushionTopCover,
  ]);

  // 5. Left & Right Armrests + Cupholder Caps
  const armLeft = new THREE.BoxGeometry(0.09, 0.08, 0.52);
  armLeft.translate(-0.34, 0.65, 0.02);
  const armPostL = new THREE.BoxGeometry(0.06, 0.24, 0.12);
  armPostL.translate(-0.34, 0.5, 0.14);

  const armRight = new THREE.BoxGeometry(0.09, 0.08, 0.52);
  armRight.translate(0.34, 0.65, 0.02);
  const armPostR = new THREE.BoxGeometry(0.06, 0.24, 0.12);
  armPostR.translate(0.34, 0.5, 0.14);

  const cupL = new THREE.CylinderGeometry(0.038, 0.034, 0.03, 12);
  cupL.translate(-0.34, 0.695, -0.18);
  const cupR = new THREE.CylinderGeometry(0.038, 0.034, 0.03, 12);
  cupR.translate(0.34, 0.695, -0.18);

  const armrestGeo = buildPartGeometry([armLeft, armPostL, armRight, armPostR, cupL, cupR]);

  // 6. Top Headrest Accent Piping + Under-seat Status Strip
  const topPiping = new THREE.BoxGeometry(0.45, 0.035, 0.045);
  topPiping.translate(0, 1.275, 0.3);
  const frontIndicator = new THREE.BoxGeometry(0.42, 0.028, 0.025);
  frontIndicator.translate(0, 0.36, -0.26);
  const trimGeo = buildPartGeometry([topPiping, frontIndicator]);

  return { pedestalGeo, cushionGeo, backrestGeo, coverGeo, armrestGeo, trimGeo };
}

export function InstancedSeats() {
  const pedestalRef = useRef<THREE.InstancedMesh>(null);
  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backrestRef = useRef<THREE.InstancedMesh>(null);
  const coverRef = useRef<THREE.InstancedMesh>(null);
  const armrestRef = useRef<THREE.InstancedMesh>(null);
  const trimRef = useRef<THREE.InstancedMesh>(null);

  const selectedSeatIds = useTheatreStore((s) => s.selectedSeatIds);
  const activeSeatId = useTheatreStore((s) => s.activeSeatId);
  const hoveredSeatId = useTheatreStore((s) => s.hoveredSeatId);
  const cameraMode = useTheatreStore((s) => s.cameraMode);
  const setHoveredSeat = useTheatreStore((s) => s.setHoveredSeat);
  const toggleSeat = useTheatreStore((s) => s.toggleSeat);

  const { pedestalGeo, cushionGeo, backrestGeo, coverGeo, armrestGeo, trimGeo } = useMemo(
    () => createSeatGeometries(),
    []
  );
  const quiltedBumpMap = useMemo(() => createQuiltedUpholsteryBumpMap(), []);

  useEffect(() => {
    return () => {
      pedestalGeo.dispose();
      cushionGeo.dispose();
      backrestGeo.dispose();
      coverGeo.dispose();
      armrestGeo.dispose();
      trimGeo.dispose();
      quiltedBumpMap.dispose();
    };
  }, [pedestalGeo, cushionGeo, backrestGeo, coverGeo, armrestGeo, trimGeo, quiltedBumpMap]);

  // Populate static 3D transforms for all 176 seats once from shared coordinate system
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const meshes = [
      pedestalRef.current,
      cushionRef.current,
      backrestRef.current,
      coverRef.current,
      armrestRef.current,
      trimRef.current,
    ];

    ALL_SEATS.forEach((seat, idx) => {
      dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
      dummy.rotation.set(0, seat.rotationY, 0);
      dummy.scale.set(seat.seatScale[0], seat.seatScale[1], seat.seatScale[2]);
      dummy.updateMatrix();

      for (const m of meshes) {
        if (m) m.setMatrixAt(idx, dummy.matrix);
      }
    });

    for (const m of meshes) {
      if (m) {
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
      }
    }
  }, []);

  // Update per-instance colors cleanly whenever selection or hover changes
  useEffect(() => {
    const cushionMesh = cushionRef.current;
    const backrestMesh = backrestRef.current;
    const coverMesh = coverRef.current;
    const armrestMesh = armrestRef.current;
    const trimMesh = trimRef.current;
    const pedestalMesh = pedestalRef.current;
    if (!cushionMesh || !backrestMesh || !coverMesh || !armrestMesh || !trimMesh || !pedestalMesh) {
      return;
    }

    const selectedSet = new Set(selectedSeatIds);
    const colFabric = new THREE.Color();
    const colCover = new THREE.Color();
    const colArm = new THREE.Color();
    const colTrim = new THREE.Color();
    const colPedestal = new THREE.Color('#252830');

    ALL_SEATS.forEach((seat, idx) => {
      const isSelected = selectedSet.has(seat.id);
      const isHovered = hoveredSeatId === seat.id;

      if (seat.occupied) {
        colFabric.set('#181b24');
        colCover.set('#222633');
        colArm.set('#14171f');
        colTrim.set('#2a2f3d');
      } else if (isSelected) {
        colFabric.set('#0f9f74');
        colCover.set('#34d399');
        colArm.set('#0f766e');
        colTrim.set(isHovered ? '#ccfbf1' : '#6ee7b7');
      } else if (isHovered) {
        colFabric.set('#c48324');
        colCover.set('#f7dca1');
        colArm.set('#8c5616');
        colTrim.set('#fde68a');
      } else {
        const tierMeta = TIER_META[seat.tier];
        colFabric.set(tierMeta.colorHex);
        // Tailored contrasting luxury seat covers per tier
        if (seat.tier === 'vip') {
          colCover.set('#e5c896'); // Champagne silk-leather tailored cover
          colArm.set('#462e18');
        } else if (seat.tier === 'premier') {
          colCover.set('#b8445e'); // Satin rose-burgundy cover
          colArm.set('#241a21');
        } else {
          colCover.set('#4c689c'); // Tailored slate-blue woven cover
          colArm.set('#1b1f2a');
        }
        colTrim.set(tierMeta.accentHex);
      }

      cushionMesh.setColorAt(idx, colFabric);
      backrestMesh.setColorAt(idx, colFabric);
      coverMesh.setColorAt(idx, colCover);
      armrestMesh.setColorAt(idx, colArm);
      trimMesh.setColorAt(idx, colTrim);
      pedestalMesh.setColorAt(idx, seat.tier === 'vip' ? colArm : colPedestal);
    });

    if (cushionMesh.instanceColor) cushionMesh.instanceColor.needsUpdate = true;
    if (backrestMesh.instanceColor) backrestMesh.instanceColor.needsUpdate = true;
    if (coverMesh.instanceColor) coverMesh.instanceColor.needsUpdate = true;
    if (armrestMesh.instanceColor) armrestMesh.instanceColor.needsUpdate = true;
    if (trimMesh.instanceColor) trimMesh.instanceColor.needsUpdate = true;
    if (pedestalMesh.instanceColor) pedestalMesh.instanceColor.needsUpdate = true;
  }, [selectedSeatIds, hoveredSeatId]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const seat = ALL_SEATS[e.instanceId];
    if (!seat) return;
    if (hoveredSeatId !== seat.id) {
      setHoveredSeat(seat.id);
    }
    document.body.style.cursor = seat.occupied ? 'not-allowed' : 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredSeat(null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 5) return;
    if (e.instanceId === undefined) return;
    const seat = ALL_SEATS[e.instanceId];
    if (!seat || seat.occupied) return;
    toggleSeat(seat.id);
  };

  const beaconGroupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (beaconGroupRef.current) {
      beaconGroupRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 2.8) * 0.06;
    }
  });

  const hoveredSeat = hoveredSeatId ? SEAT_MAP[hoveredSeatId] : null;

  return (
    <group>
      {/* Seat Pedestals */}
      <instancedMesh
        ref={pedestalRef}
        args={[pedestalGeo, undefined, ALL_SEATS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#ffffff" roughness={0.36} metalness={0.72} />
      </instancedMesh>

      {/* Quilted Seat Cushions (Interactive) */}
      <instancedMesh
        ref={cushionRef}
        args={[cushionGeo, undefined, ALL_SEATS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.74}
          metalness={0.08}
          bumpMap={quiltedBumpMap}
          bumpScale={0.015}
        />
      </instancedMesh>

      {/* Quilted Seat Backrests (Interactive) */}
      <instancedMesh
        ref={backrestRef}
        args={[backrestGeo, undefined, ALL_SEATS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.72}
          metalness={0.08}
          bumpMap={quiltedBumpMap}
          bumpScale={0.015}
        />
      </instancedMesh>

      {/* Tailored Premium Fitted Seat Covers & Bolsters (Interactive) */}
      <instancedMesh
        ref={coverRef}
        args={[coverGeo, undefined, ALL_SEATS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.48}
          metalness={0.1}
          sheen={0.65}
          sheenRoughness={0.45}
          bumpMap={quiltedBumpMap}
          bumpScale={0.008}
        />
      </instancedMesh>

      {/* Armrests & Cupholders (Interactive) */}
      <instancedMesh
        ref={armrestRef}
        args={[armrestGeo, undefined, ALL_SEATS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial color="#ffffff" roughness={0.42} metalness={0.34} />
      </instancedMesh>

      {/* Status Piping & Under-Seat Indicator Strips */}
      <instancedMesh
        ref={trimRef}
        args={[trimGeo, undefined, ALL_SEATS.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>

      {/* Floating 3D Architectural Selection Beacons above selected seats */}
      <group ref={beaconGroupRef}>
        {selectedSeatIds.map((id) => {
          const seat = SEAT_MAP[id];
          if (!seat) return null;
          if (cameraMode === 'my-seat' && activeSeatId === id) return null;

          return (
            <group
              key={id}
              position={[seat.position[0], seat.position[1] + 1.62, seat.position[2] + 0.1]}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.24, 0.025, 10, 28]} />
                <meshStandardMaterial
                  color="#99f6e4"
                  emissive="#14b8a6"
                  emissiveIntensity={1.8}
                  toneMapped={false}
                />
              </mesh>
              <Suspense fallback={null}>
                <Text
                  position={[0, 0.28, 0]}
                  fontSize={0.26}
                  fontWeight={700}
                  color="#ccfbf1"
                  anchorX="center"
                  anchorY="middle"
                  outlineWidth={0.02}
                  outlineColor="#06120e"
                >
                  {seat.id}
                </Text>
              </Suspense>
            </group>
          );
        })}
      </group>

      {/* Subtle 3D Hover Halo above hovered available seat */}
      {hoveredSeat && !hoveredSeat.occupied && !selectedSeatIds.includes(hoveredSeat.id) && (
        <group
          position={[
            hoveredSeat.position[0],
            hoveredSeat.position[1] + 1.56,
            hoveredSeat.position[2] + 0.1,
          ]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.02, 8, 24]} />
            <meshStandardMaterial
              color="#f7dca1"
              emissive="#d9a03b"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
