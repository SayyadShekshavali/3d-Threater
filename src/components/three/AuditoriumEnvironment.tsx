import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { AUDITORIUM_CONFIG, ROW_RISERS } from '../../theatre/layout';
import { useTheatreStore } from '../../store/useTheatreStore';

const AISLE_LEFT_X = -5.68;
const AISLE_RIGHT_X = 5.68;
const AISLE_WIDTH = 1.56;

function createLuxuryCarpetTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#b4b4ba';
    ctx.fillRect(0, 0, size, size);

    // Subtle woven herringbone & Art-Deco gold-bronze geometric pattern
    let seed = 17;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const shade = Math.floor(155 + rand() * 35);
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 4})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }

    // Art-Deco diamond lattice inlay
    ctx.strokeStyle = 'rgba(235, 206, 148, 0.28)';
    ctx.lineWidth = 1.5;
    const step = 32;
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

    // Fine diamond center medallions
    ctx.fillStyle = 'rgba(245, 215, 155, 0.22)';
    for (let y = 16; y < size; y += step) {
      for (let x = 16; x < size; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 4);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createMarbleAisleTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep Nero Marquina obsidian stone base
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#181a21');
    grad.addColorStop(0.5, '#12141a');
    grad.addColorStop(1, '#1a1b22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle stone tile seam grid
    ctx.strokeStyle = 'rgba(229, 190, 115, 0.14)';
    ctx.lineWidth = 1.5;
    for (let p = 0; p <= size; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // Organic silver & champagne-gold marble veins
    let seed = 91;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let v = 0; v < 18; v++) {
      let x = rand() * size;
      let y = rand() * size;
      const isGold = v % 3 === 0;
      ctx.strokeStyle = isGold ? 'rgba(229, 190, 115, 0.22)' : 'rgba(226, 232, 240, 0.12)';
      ctx.lineWidth = rand() * 1.6 + 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        x += (rand() - 0.35) * 48;
        y += (rand() - 0.35) * 48;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

interface WallSlatSetProps {
  length: number;
  height: number;
  count: number;
  houseLightsOn: boolean;
}

function AcousticWallPanel({ length, height, count, houseLightsOn }: WallSlatSetProps) {
  const slatPositions = useMemo(() => {
    const arr: number[] = [];
    const step = length / count;
    for (let i = 0; i < count; i++) {
      arr.push(-length / 2 + step * (i + 0.5));
    }
    return arr;
  }, [length, count]);

  const sconcePositions = useMemo(() => [-9, -3, 3, 9], []);

  return (
    <group>
      {/* Matte Acoustic Backdrop Wall */}
      <mesh position={[0, height / 2, -0.08]} receiveShadow>
        <boxGeometry args={[length, height, 0.18]} />
        <meshStandardMaterial color="#11131b" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Architectural Wainscoting Base */}
      <mesh position={[0, 0.65, 0.04]} receiveShadow>
        <boxGeometry args={[length, 1.3, 0.08]} />
        <meshStandardMaterial color="#1c1817" roughness={0.78} metalness={0.12} />
      </mesh>

      {/* Vertical Walnut Acoustic Timber Slats */}
      {slatPositions.map((x, idx) => (
        <mesh key={idx} position={[x, height / 2 + 0.4, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.14, height - 1.4, 0.09]} />
          <meshStandardMaterial color="#3b261b" roughness={0.68} metalness={0.08} />
        </mesh>
      ))}

      {/* Warm Vertical Architectural Wall Sconces */}
      {sconcePositions.map((x, idx) => (
        <group key={idx} position={[x, 4.6, 0.12]}>
          <mesh>
            <boxGeometry args={[0.07, 3.2, 0.04]} />
            <meshStandardMaterial
              color="#fde68a"
              emissive="#f59e0b"
              emissiveIntensity={houseLightsOn ? 1.5 : 0.06}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function AuditoriumEnvironment() {
  const houseLightsOn = useTheatreStore((s) => s.houseLightsOn);

  const leftWallRef = useRef<THREE.Group>(null);
  const rightWallRef = useRef<THREE.Group>(null);
  const rearWallRef = useRef<THREE.Group>(null);
  const ceilingRef = useRef<THREE.Group>(null);

  const carpetTexture = useMemo(() => createLuxuryCarpetTexture(), []);
  const marbleTexture = useMemo(() => createMarbleAisleTexture(), []);

  useEffect(() => {
    return () => {
      carpetTexture.dispose();
      marbleTexture.dispose();
    };
  }, [carpetTexture, marbleTexture]);

  // Dynamic architectural cutaway: hides whichever outer shell wall/ceiling sits between the camera and the seats
  useFrame(({ camera }) => {
    if (leftWallRef.current) {
      leftWallRef.current.visible = camera.position.x > -AUDITORIUM_CONFIG.halfWidth + 0.5;
    }
    if (rightWallRef.current) {
      rightWallRef.current.visible = camera.position.x < AUDITORIUM_CONFIG.halfWidth - 0.5;
    }
    if (rearWallRef.current) {
      rearWallRef.current.visible = camera.position.z < AUDITORIUM_CONFIG.zMax - 0.5;
    }
    if (ceilingRef.current) {
      ceilingRef.current.visible = camera.position.y < AUDITORIUM_CONFIG.ceilingHeight - 0.4;
    }
  });

  const wallLength = AUDITORIUM_CONFIG.zMax - AUDITORIUM_CONFIG.zMin;
  const wallCenterZ = (AUDITORIUM_CONFIG.zMax + AUDITORIUM_CONFIG.zMin) / 2;

  return (
    <group>
      {/* Main Structural Base Floor */}
      <mesh
        position={[0, -0.05, (AUDITORIUM_CONFIG.zMin + AUDITORIUM_CONFIG.zMax) / 2]}
        receiveShadow
      >
        <boxGeometry args={[AUDITORIUM_CONFIG.width, 0.1, wallLength]} />
        <meshStandardMaterial color="#0b0c12" roughness={0.9} metalness={0.08} />
      </mesh>

      {/* Luxury Polished Marble & Brass-Trimmed Front Pit Promenade (Stage to Row A) */}
      <group position={[0, 0.025, -8.5]}>
        <mesh receiveShadow>
          <boxGeometry args={[AUDITORIUM_CONFIG.width - 0.4, 0.05, 6.2]} />
          <meshPhysicalMaterial
            map={marbleTexture}
            color="#d8d4cc"
            roughness={0.24}
            metalness={0.14}
            clearcoat={0.62}
            clearcoatRoughness={0.22}
          />
        </mesh>
        {/* Center inlaid luxury carpet runner in front pit */}
        <mesh position={[0, 0.028, 0.3]} receiveShadow>
          <boxGeometry args={[12.8, 0.012, 4.4]} />
          <meshStandardMaterial
            map={carpetTexture}
            bumpMap={carpetTexture}
            bumpScale={0.012}
            color="#221e28"
            roughness={0.86}
          />
        </mesh>
        {/* Brushed Champagne-Brass Inlay Frame around pit rug */}
        <mesh position={[0, 0.032, -1.91]}>
          <boxGeometry args={[12.9, 0.015, 0.06]} />
          <meshStandardMaterial color="#d4a656" roughness={0.26} metalness={0.88} />
        </mesh>
        <mesh position={[0, 0.032, 2.51]}>
          <boxGeometry args={[12.9, 0.015, 0.06]} />
          <meshStandardMaterial color="#d4a656" roughness={0.26} metalness={0.88} />
        </mesh>
      </group>

      {/* Tiered Stadium Risers (Rows A - L) with Woven Art-Deco Carpet & Marble Aisles */}
      {ROW_RISERS.map((riser) => {
        const deckColor =
          riser.tier === 'vip'
            ? '#322424'
            : riser.tier === 'premier'
              ? '#2a1d26'
              : '#1e2434';

        const ledColor =
          riser.tier === 'vip'
            ? '#f7dca1'
            : riser.tier === 'premier'
              ? '#fb7185'
              : '#93c5fd';

        return (
          <group key={riser.row}>
            {/* Solid Riser Block with Woven Luxury Carpet */}
            <mesh position={[0, riser.y / 2, riser.zCenter]} receiveShadow castShadow>
              <boxGeometry args={[riser.width, riser.y, riser.depth]} />
              <meshStandardMaterial
                map={carpetTexture}
                bumpMap={carpetTexture}
                bumpScale={0.014}
                color={deckColor}
                roughness={0.86}
                metalness={0.06}
              />
            </mesh>

            {/* Brushed Champagne Brass Step Nosing Strip */}
            <mesh position={[0, riser.y + 0.004, riser.zCenter - riser.depth / 2 + 0.03]}>
              <boxGeometry args={[riser.width, 0.016, 0.055]} />
              <meshStandardMaterial color="#caa054" roughness={0.28} metalness={0.86} />
            </mesh>

            {/* Subtle Recessed Step Accent LED */}
            <mesh position={[0, riser.y - 0.022, riser.zCenter - riser.depth / 2 + 0.018]}>
              <boxGeometry args={[riser.width, 0.024, 0.032]} />
              <meshStandardMaterial
                color={ledColor}
                emissive={ledColor}
                emissiveIntensity={houseLightsOn ? 0.42 : 0.08}
              />
            </mesh>

            {/* Left & Right Polished Nero Marquina Marble Aisle Runners */}
            {[AISLE_LEFT_X, AISLE_RIGHT_X].map((aisleX, idx) => (
              <group key={idx} position={[aisleX, riser.y + 0.014, riser.zCenter]}>
                <mesh receiveShadow>
                  <boxGeometry args={[AISLE_WIDTH, 0.026, riser.depth + 0.04]} />
                  <meshPhysicalMaterial
                    map={marbleTexture}
                    color="#e4dfd4"
                    roughness={0.22}
                    metalness={0.14}
                    clearcoat={0.68}
                    clearcoatRoughness={0.2}
                  />
                </mesh>
                {/* Brushed Brass Aisle Borders */}
                <mesh position={[-AISLE_WIDTH / 2 + 0.015, 0.014, 0]}>
                  <boxGeometry args={[0.025, 0.016, riser.depth + 0.02]} />
                  <meshStandardMaterial color="#d4a656" roughness={0.28} metalness={0.88} />
                </mesh>
                <mesh position={[AISLE_WIDTH / 2 - 0.015, 0.014, 0]}>
                  <boxGeometry args={[0.025, 0.016, riser.depth + 0.02]} />
                  <meshStandardMaterial color="#d4a656" roughness={0.28} metalness={0.88} />
                </mesh>
                {/* Glowing Warm Champagne Aisle Guide Strips */}
                <mesh position={[-AISLE_WIDTH / 2 + 0.055, 0.015, 0]}>
                  <boxGeometry args={[0.032, 0.014, riser.depth]} />
                  <meshStandardMaterial
                    color="#f7dca1"
                    emissive="#e5be73"
                    emissiveIntensity={houseLightsOn ? 1.15 : 0.36}
                    toneMapped={false}
                  />
                </mesh>
                <mesh position={[AISLE_WIDTH / 2 - 0.055, 0.015, 0]}>
                  <boxGeometry args={[0.032, 0.014, riser.depth]} />
                  <meshStandardMaterial
                    color="#f7dca1"
                    emissive="#e5be73"
                    emissiveIntensity={houseLightsOn ? 1.15 : 0.36}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}

            {/* Crisp Architectural Row Letter Markers along Left & Right Aisles */}
            <Suspense fallback={null}>
              {[AISLE_LEFT_X, AISLE_RIGHT_X].map((aisleX, idx) => (
                <Text
                  key={idx}
                  position={[aisleX, riser.y + 0.034, riser.zCenter + 0.05]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={0.44}
                  fontWeight={700}
                  color="#f7dca1"
                  anchorX="center"
                  anchorY="middle"
                >
                  {riser.row}
                </Text>
              ))}
            </Suspense>
          </group>
        );
      })}

      {/* Cross-Aisle Horizontal Marble Promenade between Standard (D) & Premier (E) */}
      <group position={[0, 1.32, 0.05]}>
        <mesh position={[0, -0.66, 0]} receiveShadow>
          <boxGeometry args={[AUDITORIUM_CONFIG.width - 0.6, 1.32, 2.05]} />
          <meshPhysicalMaterial
            map={marbleTexture}
            color="#ded8cb"
            roughness={0.24}
            metalness={0.14}
            clearcoat={0.62}
            clearcoatRoughness={0.22}
          />
        </mesh>
        {/* Brass Promenade Edging */}
        <mesh position={[0, 0.008, -1.0]}>
          <boxGeometry args={[AUDITORIUM_CONFIG.width - 0.6, 0.02, 0.05]} />
          <meshStandardMaterial color="#d4a656" roughness={0.28} metalness={0.88} />
        </mesh>
        {/* Cross-aisle subtle architectural glass barrier */}
        {[-4.35, 4.35].map((xCenter, i) => (
          <group key={i} position={[xCenter, 0.42, -0.88]}>
            <mesh>
              <boxGeometry args={[1.0, 0.62, 0.04]} />
              <meshPhysicalMaterial
                color="#cbd5e1"
                transparent
                opacity={0.22}
                roughness={0.12}
                metalness={0.1}
              />
            </mesh>
          </group>
        ))}
        {/* Center-front Premier Glass & Brass Divider */}
        <group position={[0, 0.44, 0.94]}>
          <mesh>
            <boxGeometry args={[9.4, 0.68, 0.04]} />
            <meshPhysicalMaterial
              color="#e2e8f0"
              transparent
              opacity={0.18}
              roughness={0.1}
              metalness={0.15}
            />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[9.45, 0.055, 0.075]} />
            <meshStandardMaterial color="#d4a656" roughness={0.28} metalness={0.88} />
          </mesh>
        </group>
      </group>

      {/* Upper VIP Terrace Marble Promenade & Brass Parapet between Premier (H) & VIP (I) */}
      <group position={[0, 3.12, 7.22]}>
        <mesh position={[0, -1.56, 0]} receiveShadow>
          <boxGeometry args={[AUDITORIUM_CONFIG.width - 0.6, 3.12, 1.35]} />
          <meshPhysicalMaterial
            map={marbleTexture}
            color="#e5dccb"
            roughness={0.22}
            metalness={0.15}
            clearcoat={0.65}
            clearcoatRoughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.008, -0.65]}>
          <boxGeometry args={[AUDITORIUM_CONFIG.width - 0.6, 0.02, 0.05]} />
          <meshStandardMaterial color="#d4a656" roughness={0.26} metalness={0.9} />
        </mesh>
        {/* Center VIP Parapet Glass + Champagne Brass Rail */}
        <group position={[0, 0.56, 0.55]}>
          <mesh>
            <boxGeometry args={[9.5, 0.72, 0.045]} />
            <meshPhysicalMaterial
              color="#fde68a"
              transparent
              opacity={0.16}
              roughness={0.1}
              metalness={0.15}
            />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <boxGeometry args={[9.56, 0.06, 0.08]} />
            <meshStandardMaterial color="#d4a656" roughness={0.28} metalness={0.88} />
          </mesh>
        </group>
        {/* Left & Right Wing VIP Parapets */}
        {[-8.15, 8.15].map((wingX, idx) => (
          <group key={idx} position={[wingX, 0.56, 0.55]}>
            <mesh>
              <boxGeometry args={[3.1, 0.72, 0.045]} />
              <meshPhysicalMaterial
                color="#fde68a"
                transparent
                opacity={0.16}
                roughness={0.1}
              />
            </mesh>
            <mesh position={[0, 0.38, 0]}>
              <boxGeometry args={[3.15, 0.06, 0.08]} />
              <meshStandardMaterial color="#d4a656" roughness={0.28} metalness={0.88} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Rear Terrace Floor behind Row L */}
      <mesh position={[0, 2.48, 15.1]} receiveShadow>
        <boxGeometry args={[AUDITORIUM_CONFIG.width - 0.6, 4.96, 1.9]} />
        <meshStandardMaterial
          map={carpetTexture}
          bumpMap={carpetTexture}
          bumpScale={0.012}
          color="#261c1d"
          roughness={0.85}
        />
      </mesh>

      {/* Front Screen Backdrop Wall */}
      <mesh position={[0, AUDITORIUM_CONFIG.ceilingHeight / 2, AUDITORIUM_CONFIG.zMin]} receiveShadow>
        <boxGeometry args={[AUDITORIUM_CONFIG.width, AUDITORIUM_CONFIG.ceilingHeight, 0.3]} />
        <meshStandardMaterial color="#090a0f" roughness={0.95} />
      </mesh>

      {/* Left Acoustic Wall (Cutaway-aware) */}
      <group
        ref={leftWallRef}
        position={[-AUDITORIUM_CONFIG.halfWidth, 0, wallCenterZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <AcousticWallPanel
          length={wallLength}
          height={AUDITORIUM_CONFIG.ceilingHeight}
          count={42}
          houseLightsOn={houseLightsOn}
        />
      </group>

      {/* Right Acoustic Wall (Cutaway-aware) */}
      <group
        ref={rightWallRef}
        position={[AUDITORIUM_CONFIG.halfWidth, 0, wallCenterZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <AcousticWallPanel
          length={wallLength}
          height={AUDITORIUM_CONFIG.ceilingHeight}
          count={42}
          houseLightsOn={houseLightsOn}
        />
      </group>

      {/* Rear Wall + Dolby Projection Booth Window (Cutaway-aware) */}
      <group
        ref={rearWallRef}
        position={[0, 0, AUDITORIUM_CONFIG.zMax]}
        rotation={[0, Math.PI, 0]}
      >
        <mesh position={[0, AUDITORIUM_CONFIG.ceilingHeight / 2, -0.1]} receiveShadow>
          <boxGeometry args={[AUDITORIUM_CONFIG.width, AUDITORIUM_CONFIG.ceilingHeight, 0.25]} />
          <meshStandardMaterial color="#101219" roughness={0.9} />
        </mesh>
        {/* Projection Booth Window */}
        <mesh position={[0, 8.2, 0.08]}>
          <boxGeometry args={[4.4, 1.5, 0.08]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.45}
            roughness={0.15}
            metalness={0.4}
          />
        </mesh>
        <mesh position={[0, 8.2, 0.06]}>
          <boxGeometry args={[4.7, 1.75, 0.05]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
        </mesh>
        {/* Rear Entrance Portals */}
        {[-7.2, 7.2].map((doorX, idx) => (
          <group key={idx} position={[doorX, 6.1, 0.05]}>
            <mesh>
              <boxGeometry args={[2.2, 2.5, 0.08]} />
              <meshStandardMaterial color="#0b0d13" roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.45, 0.04]}>
              <boxGeometry args={[1.1, 0.28, 0.04]} />
              <meshStandardMaterial
                color="#34d399"
                emissive="#10b981"
                emissiveIntensity={0.9}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Coffered Acoustic Ceiling & Warm Cove Lights (visible when camera enters inside) */}
      <group ref={ceilingRef} position={[0, AUDITORIUM_CONFIG.ceilingHeight, wallCenterZ]}>
        <mesh receiveShadow>
          <boxGeometry args={[AUDITORIUM_CONFIG.width, 0.25, wallLength]} />
          <meshStandardMaterial color="#090b10" roughness={0.95} />
        </mesh>
        {[-10, -5, 0, 5, 10].map((beamZ, idx) => (
          <group key={idx} position={[0, -0.35, beamZ]}>
            <mesh>
              <boxGeometry args={[AUDITORIUM_CONFIG.width - 1.2, 0.45, 0.55]} />
              <meshStandardMaterial color="#181a24" roughness={0.8} metalness={0.12} />
            </mesh>
            <mesh position={[0, -0.24, 0]}>
              <boxGeometry args={[AUDITORIUM_CONFIG.width - 3.6, 0.04, 0.14]} />
              <meshStandardMaterial
                color="#fde68a"
                emissive="#f59e0b"
                emissiveIntensity={houseLightsOn ? 1.1 : 0.02}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
