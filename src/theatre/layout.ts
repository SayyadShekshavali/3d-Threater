export type SeatTier = 'standard' | 'premier' | 'vip';

export interface SeatData {
  id: string;
  index: number;
  row: string;
  rowIndex: number;
  number: number;
  block: 'left' | 'center' | 'right';
  tier: SeatTier;
  tierLabel: string;
  price: number;
  occupied: boolean;
  position: [number, number, number];
  rotationY: number;
  eyePosition: [number, number, number];
  lookTarget: [number, number, number];
  distanceToScreen: number;
  viewingAngleDeg: number;
  comfortRating: string;
  seatScale: [number, number, number];
}

export interface RowRiserSpec {
  row: string;
  rowIndex: number;
  tier: SeatTier;
  y: number;
  stepHeight: number;
  zCenter: number;
  depth: number;
  width: number;
}

export const AUDITORIUM_CONFIG = {
  width: 23.6,
  halfWidth: 11.8,
  zMin: -14.2,
  zMax: 16.2,
  ceilingHeight: 12.0,
  screen: {
    z: -12.2,
    centerY: 5.5,
    width: 18.4,
    height: 8.2,
    curveRadius: 34.0,
    stageHeight: 0.72,
  },
  overviewCamera: {
    position: [19.5, 19.0, 21.5] as [number, number, number],
    target: [0, 2.2, -0.5] as [number, number, number],
    fov: 38,
  },
  exploreCamera: {
    position: [11.0, 7.2, 13.5] as [number, number, number],
    target: [0, 4.2, -9.0] as [number, number, number],
    fov: 50,
  },
  mySeatFov: 68,
} as const;

export const TIER_META: Record<
  SeatTier,
  {
    label: string;
    price: number;
    colorHex: string;
    accentHex: string;
    description: string;
  }
> = {
  standard: {
    label: 'Standard',
    price: 14,
    colorHex: '#33486e',
    accentHex: '#60a5fa',
    description: 'Front-to-mid stadium seating with steep sightlines',
  },
  premier: {
    label: 'Premier',
    price: 20,
    colorHex: '#84223b',
    accentHex: '#fb7185',
    description: 'Acoustic sweet-spot center rows with plush lumbar support',
  },
  vip: {
    label: 'VIP Royal',
    price: 28,
    colorHex: '#965d2c',
    accentHex: '#fbbf24',
    description: 'Elevated upper terrace with wide luxury leather recliners',
  },
};

interface RowBlueprint {
  row: string;
  tier: SeatTier;
  z: number;
  y: number;
  depth: number;
  stepHeight: number;
}

const ROW_BLUEPRINTS: RowBlueprint[] = [
  // Standard section (Rows A - D)
  { row: 'A', tier: 'standard', z: -5.4, y: 0.18, depth: 1.25, stepHeight: 0.18 },
  { row: 'B', tier: 'standard', z: -4.15, y: 0.5, depth: 1.25, stepHeight: 0.32 },
  { row: 'C', tier: 'standard', z: -2.9, y: 0.82, depth: 1.25, stepHeight: 0.32 },
  { row: 'D', tier: 'standard', z: -1.65, y: 1.14, depth: 1.25, stepHeight: 0.32 },
  // Cross-aisle walkway sits around z = -0.15 .. +1.05
  // Premier section (Rows E - H)
  { row: 'E', tier: 'premier', z: 1.75, y: 1.56, depth: 1.38, stepHeight: 0.42 },
  { row: 'F', tier: 'premier', z: 3.13, y: 1.98, depth: 1.38, stepHeight: 0.42 },
  { row: 'G', tier: 'premier', z: 4.51, y: 2.4, depth: 1.38, stepHeight: 0.42 },
  { row: 'H', tier: 'premier', z: 5.89, y: 2.82, depth: 1.38, stepHeight: 0.42 },
  // Upper VIP terrace walkway around z = 6.95 .. 7.85
  // VIP Royal Recliner section (Rows I - L)
  { row: 'I', tier: 'vip', z: 8.6, y: 3.45, depth: 1.6, stepHeight: 0.63 },
  { row: 'J', tier: 'vip', z: 10.2, y: 3.95, depth: 1.6, stepHeight: 0.5 },
  { row: 'K', tier: 'vip', z: 11.8, y: 4.45, depth: 1.6, stepHeight: 0.5 },
  { row: 'L', tier: 'vip', z: 13.4, y: 4.95, depth: 1.6, stepHeight: 0.5 },
];

// All seats start unreserved and available for selection
const OCCUPIED_SEATS = new Set<string>();

function computeComfortRating(tier: SeatTier, absAngleDeg: number, dist: number): string {
  if (tier === 'vip' && absAngleDeg < 18) return 'Royal Panorama';
  if (tier === 'premier' && absAngleDeg < 16) return 'Acoustic Sweet Spot';
  if (dist < 10.5) return 'Front Immersion';
  if (absAngleDeg >= 20) return 'Side Wing Angle';
  return 'Balanced Sightline';
}

function buildTheatreData(): {
  seats: SeatData[];
  seatMap: Record<string, SeatData>;
  risers: RowRiserSpec[];
} {
  const seats: SeatData[] = [];
  const seatMap: Record<string, SeatData> = {};
  const risers: RowRiserSpec[] = [];

  let seatIndex = 0;
  const screenZ = AUDITORIUM_CONFIG.screen.z;
  const screenCenterY = AUDITORIUM_CONFIG.screen.centerY;

  ROW_BLUEPRINTS.forEach((bp, rowIndex) => {
    risers.push({
      row: bp.row,
      rowIndex,
      tier: bp.tier,
      y: bp.y,
      stepHeight: bp.stepHeight,
      zCenter: bp.z,
      depth: bp.depth,
      width: AUDITORIUM_CONFIG.width - 0.6,
    });

    const isVip = bp.tier === 'vip';
    const xPositions: { x: number; num: number; block: 'left' | 'center' | 'right' }[] = [];

    if (isVip) {
      // Left wing: 2 wide recliners
      xPositions.push({ x: -8.75, num: 1, block: 'left' });
      xPositions.push({ x: -7.55, num: 2, block: 'left' });
      // Center block: 8 wide recliners (pitch 1.14m -> -3.99 to +3.99)
      for (let i = 0; i < 8; i++) {
        const x = -3.99 + i * 1.14;
        xPositions.push({ x, num: 3 + i, block: 'center' });
      }
      // Right wing: 2 wide recliners
      xPositions.push({ x: 7.55, num: 11, block: 'right' });
      xPositions.push({ x: 8.75, num: 12, block: 'right' });
    } else {
      // Left wing: 3 seats (pitch 0.94m)
      xPositions.push({ x: -9.0, num: 1, block: 'left' });
      xPositions.push({ x: -8.06, num: 2, block: 'left' });
      xPositions.push({ x: -7.12, num: 3, block: 'left' });
      // Center block: 10 seats (pitch 0.94m -> -4.23 to +4.23)
      for (let i = 0; i < 10; i++) {
        const x = -4.23 + i * 0.94;
        xPositions.push({ x, num: 4 + i, block: 'center' });
      }
      // Right wing: 3 seats
      xPositions.push({ x: 7.12, num: 14, block: 'right' });
      xPositions.push({ x: 8.06, num: 15, block: 'right' });
      xPositions.push({ x: 9.0, num: 16, block: 'right' });
    }

    const meta = TIER_META[bp.tier];
    const seatScale: [number, number, number] = isVip
      ? [1.14, 1.12, 1.18]
      : bp.tier === 'premier'
        ? [1.0, 1.04, 1.04]
        : [0.95, 0.98, 0.96];

    for (const slot of xPositions) {
      const id = `${bp.row}${slot.num}`;
      const x = Number(slot.x.toFixed(3));
      const y = bp.y;
      const z = bp.z;

      // Subtle ergonomic inward turn toward the screen center (50% toe-in keeps architectural row alignment crisp)
      const fullYaw = Math.atan2(x, z - screenZ);
      const rotationY = fullYaw * 0.45;

      // Realistic seated eye position: ~1.16m above riser floor (1.24m in tall VIP recliner)
      const eyeHeightOffset = isVip ? 1.24 : 1.16;
      const eyePosition: [number, number, number] = [x, y + eyeHeightOffset, z - 0.04];

      // Distance and horizontal viewing angle to screen center
      const dx = -x;
      const dy = screenCenterY - eyePosition[1];
      const dz = screenZ - eyePosition[2];
      const distanceToScreen = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const viewingAngleDeg = Math.round(Math.abs((Math.atan2(x, z - screenZ) * 180) / Math.PI));

      // Aim point on screen: center of screen, subtly weighted so the entire curved screen & row ahead frame naturally
      const lookTarget: [number, number, number] = [0, screenCenterY - 0.15, screenZ];

      const seat: SeatData = {
        id,
        index: seatIndex,
        row: bp.row,
        rowIndex,
        number: slot.num,
        block: slot.block,
        tier: bp.tier,
        tierLabel: meta.label,
        price: meta.price,
        occupied: OCCUPIED_SEATS.has(id),
        position: [x, y, z],
        rotationY,
        eyePosition,
        lookTarget,
        distanceToScreen: Number(distanceToScreen.toFixed(1)),
        viewingAngleDeg,
        comfortRating: computeComfortRating(bp.tier, viewingAngleDeg, distanceToScreen),
        seatScale,
      };

      seats.push(seat);
      seatMap[id] = seat;
      seatIndex++;
    }
  });

  return { seats, seatMap, risers };
}

export const THEATRE_DATA = buildTheatreData();
export const ALL_SEATS = THEATRE_DATA.seats;
export const SEAT_MAP = THEATRE_DATA.seatMap;
export const ROW_RISERS = THEATRE_DATA.risers;
