import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AUDITORIUM_CONFIG } from '../../theatre/layout';

function createCurvedScreenGeometry(
  width: number,
  height: number,
  radius: number,
  segmentsX = 48
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segmentsX, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const curveZ = radius - Math.sqrt(Math.max(0, radius * radius - x * x));
    pos.setZ(i, curveZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createMonochromeMoviePosterTexture(): THREE.CanvasTexture {
  const width = 1920;
  const height = 856;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // 1. Deep Black & White Noir Gradient Backdrop
  const bg = ctx.createRadialGradient(width * 0.5, height * 0.44, 40, width * 0.5, height * 0.48, width * 0.62);
  bg.addColorStop(0, '#2a2d34');
  bg.addColorStop(0.35, '#121318');
  bg.addColorStop(0.75, '#07080b');
  bg.addColorStop(1, '#020203');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle Monochrome Starfield / Dust Particles
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 240; i++) {
    const x = rand() * width;
    const y = rand() * height * 0.72;
    const r = rand() * 1.4 + 0.3;
    const alpha = rand() * 0.45 + 0.08;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Dramatic Architectural Light Beams (White/Silver Volumetric Shafts)
  ctx.save();
  ctx.translate(width * 0.5, height * 0.41);
  for (let i = -5; i <= 5; i++) {
    const angle = i * 0.12;
    ctx.save();
    ctx.rotate(angle);
    const beamGrad = ctx.createLinearGradient(0, -340, 0, 340);
    beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
    beamGrad.addColorStop(0.5, 'rgba(255,255,255,0.055)');
    beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(-38, -360, 76, 720);
    ctx.restore();
  }
  ctx.restore();

  // 4. High-Contrast White Crescent Eclipse / Glass Prism Ring
  const cx = width * 0.5;
  const cy = height * 0.41;
  const outerGlow = ctx.createRadialGradient(cx, cy, 70, cx, cy, 240);
  outerGlow.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
  outerGlow.addColorStop(0.45, 'rgba(226, 232, 240, 0.14)');
  outerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  // Luminous silver-white ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 134, 0, Math.PI * 2);
  ctx.stroke();

  // Inner black eclipse disc
  ctx.fillStyle = '#050608';
  ctx.beginPath();
  ctx.arc(cx, cy + 5, 130, 0, Math.PI * 2);
  ctx.fill();

  // Crisp horizontal anamorphic silver flare across horizon
  const flareGrad = ctx.createLinearGradient(width * 0.15, cy + 88, width * 0.85, cy + 88);
  flareGrad.addColorStop(0, 'rgba(255,255,255,0)');
  flareGrad.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  flareGrad.addColorStop(0.5, 'rgba(255,255,255,0.95)');
  flareGrad.addColorStop(0.65, 'rgba(255,255,255,0.22)');
  flareGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = flareGrad;
  ctx.fillRect(width * 0.12, cy + 86, width * 0.76, 3);

  // 5. Stark Silhouette Monoliths & Horizon Reflection
  const horizonY = height * 0.62;
  ctx.fillStyle = '#040507';
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Subtle mirror water reflection band
  const reflGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  reflGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
  reflGrad.addColorStop(0.3, 'rgba(255,255,255,0.03)');
  reflGrad.addColorStop(1, 'rgba(0,0,0,0.92)');
  ctx.fillStyle = reflGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Architectural glass towers silhouette on left & right framing the title
  const towers = [
    { x: 240, w: 68, h: 210 },
    { x: 326, w: 46, h: 150 },
    { x: 400, w: 82, h: 265 },
    { x: 1438, w: 82, h: 265 },
    { x: 1546, w: 48, h: 160 },
    { x: 1612, w: 68, h: 215 },
  ];
  for (const t of towers) {
    ctx.fillStyle = '#07080c';
    ctx.fillRect(t.x, horizonY - t.h, t.w, t.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(t.x, horizonY - t.h, t.w, t.h);
  }

  // 6. Clean Poster Framing Border & 2.39:1 Matte Bars
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 36, width - 96, height - 72);

  // 7. English Movie Poster Typography
  ctx.textAlign = 'center';

  // Top studio eyebrow
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '600 18px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillText('A   L U M I È R E   P I C T U R E S   P R E S E N T A T I O N', cx, 92);

  // Cast billing
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.font = '500 20px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillText('CLARA VANCE     ·     JULIAN MERCER     ·     ELENA ROSTOVA', cx, 134);

  // Main Poster Title
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.45)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 84px "Space Grotesk", "Inter", Arial, sans-serif';
  ctx.fillText('H O R I Z O N   O F   G L A S S', cx, height * 0.565);
  ctx.restore();

  // Tagline
  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  ctx.font = '500 22px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillText('B E Y O N D   T H E   E D G E   O F   L I G H T', cx, height * 0.655);

  // Divider rule
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(cx - 210, height * 0.705, 420, 1.5);

  // Director & IMAX Format Credits
  ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
  ctx.font = '500 16px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillText('DIRECTED BY ARTHUR PENDELTON   ·   ORIGINAL SCORE BY H. VANDERBILT', cx, height * 0.765);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Space Grotesk", "Inter", Arial, sans-serif';
  ctx.fillText('NOW SHOWING   ·   EXPERIENCE IT IN IMAX LASER', cx, height * 0.835);

  // Rating / Format Pill Box
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 42, height * 0.865, 84, 28);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('PG-13', cx, height * 0.885);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function CinemaScreen() {
  const { screen } = AUDITORIUM_CONFIG;
  const bounceLightRef = useRef<THREE.PointLight>(null);

  const screenGeo = useMemo(
    () => createCurvedScreenGeometry(screen.width, screen.height, screen.curveRadius, 56),
    [screen.width, screen.height, screen.curveRadius]
  );

  const frameGeo = useMemo(
    () =>
      createCurvedScreenGeometry(
        screen.width + 0.9,
        screen.height + 0.8,
        screen.curveRadius + 0.12,
        56
      ),
    [screen.width, screen.height, screen.curveRadius]
  );

  const posterTexture = useMemo(() => createMonochromeMoviePosterTexture(), []);

  useEffect(() => {
    return () => {
      screenGeo.dispose();
      frameGeo.dispose();
      posterTexture.dispose();
    };
  }, [screenGeo, frameGeo, posterTexture]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (bounceLightRef.current) {
      // Subtle cinema projector luminance shimmer onto front rows
      bounceLightRef.current.intensity = 15 + Math.sin(t * 1.1) * 1.2;
    }
  });

  return (
    <group>
      {/* Curved Acoustic Velvet Screen Frame */}
      <mesh
        geometry={frameGeo}
        position={[0, screen.centerY, screen.z - 0.1]}
        receiveShadow
      >
        <meshStandardMaterial color="#090a0f" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Active Curved Cinema Screen displaying Black & White English Movie Poster */}
      <mesh geometry={screenGeo} position={[0, screen.centerY, screen.z]}>
        <meshStandardMaterial
          map={posterTexture}
          emissiveMap={posterTexture}
          emissive="#ffffff"
          emissiveIntensity={0.92}
          roughness={0.65}
          metalness={0.05}
        />
      </mesh>

      {/* Stage Apron & Curved Front Lip */}
      <mesh
        position={[0, screen.stageHeight / 2, screen.z + 1.15]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[screen.width + 3.8, screen.stageHeight, 2.8]} />
        <meshStandardMaterial color="#12141c" roughness={0.85} metalness={0.1} />
      </mesh>

      {/* Stage Edge Warm Amber LED Strip */}
      <mesh position={[0, screen.stageHeight + 0.01, screen.z + 2.53]}>
        <boxGeometry args={[screen.width + 3.4, 0.035, 0.045]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle neutral silver-white screen bounce lights illuminating the stage & seating */}
      <pointLight
        ref={bounceLightRef}
        position={[0, screen.centerY - 0.4, screen.z + 3.8]}
        color="#e2e8f0"
        intensity={15}
        distance={28}
        decay={1.6}
      />
      <pointLight
        position={[-5.5, screen.centerY - 0.8, screen.z + 3.2]}
        color="#cbd5e1"
        intensity={6}
        distance={20}
        decay={1.8}
      />
      <pointLight
        position={[5.5, screen.centerY - 0.8, screen.z + 3.2]}
        color="#cbd5e1"
        intensity={6}
        distance={20}
        decay={1.8}
      />
    </group>
  );
}
