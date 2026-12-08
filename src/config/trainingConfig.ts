export interface DistanceMarkerConfig {
  id: string;
  meters: number;
  label: string;
  isStandard: boolean;
}

export type CameraPresetId =
  | 'over-shoulder'
  | 'third-person'
  | 'high-angle'
  | 'target-zoom'
  | 'side-profile';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  getPosition: (distanceMeters: number, stanceX: number) => [number, number, number];
  getTarget: (distanceMeters: number, stanceX: number) => [number, number, number];
}

export const COURT_CONFIG = {
  unit: 'm' as const,
  width: 4.0, // Standard petanque lane width in meters (-2.0 to +2.0)
  halfWidth: 2.0,
  minZ: -3.2, // Far wooden border behind targets
  maxZ: 11.9, // Near wooden border behind 10m baseline
  targetOriginZ: 0.0, // Reference z = 0 for target center
  borderHeight: 0.16,
  borderThickness: 0.18,
  gravelY: 0.0,
  bouleRadius: 0.058, // Visual + collision radius in meters for crisp 10m legibility
  bouleMass: 0.7, // 700g standard steel boule
  jackRadius: 0.036, // Wooden cochonnet (แก่น)
  jackMass: 0.015, // 15g wooden jack
  athleteShoulderOffset: 0.18, // Right hand X offset from athlete center
  athleteStandBehindLine: 0.36, // Feet stand slightly behind throwing line
  releaseHeight: 1.06, // Chest/shoulder release height in meters
} as const;

export const PHYSICS_CONFIG = {
  gravity: 9.81,
  airDrag: 0.018,
  groundRestitutionY: 0.22, // Gravel dampened bounce
  groundFrictionSlide: 0.55,
  groundFrictionRoll: 0.34,
  steelRestitution: 0.78, // Steel-on-steel impact
  jackRestitution: 0.82, // Steel-on-wood impact
  stopSpeedThreshold: 0.06,
  maxSimTime: 6.5,
  timeStep: 1 / 120,
  minPower: 20,
  maxPower: 100,
  minAngleDeg: 15,
  maxAngleDeg: 55,
  minYawDeg: -16,
  maxYawDeg: 16,
  minSpeed: 4.2,
  speedSpan: 7.8, // speed = 4.2 + (power/100)*7.8 => 5.76..12.0 m/s
} as const;

export function powerToSpeed(powerPercent: number): number {
  const clamped = Math.max(PHYSICS_CONFIG.minPower, Math.min(PHYSICS_CONFIG.maxPower, powerPercent));
  return PHYSICS_CONFIG.minSpeed + (clamped / 100) * PHYSICS_CONFIG.speedSpan;
}

export const STANDARD_DISTANCES: DistanceMarkerConfig[] = [
  { id: 'dist-10', meters: 10, label: '10m', isStandard: true },
  { id: 'dist-9', meters: 9, label: '9m', isStandard: true },
  { id: 'dist-8', meters: 8, label: '8m', isStandard: true },
  { id: 'dist-7', meters: 7, label: '7m', isStandard: true },
  { id: 'dist-6', meters: 6, label: '6m', isStandard: true },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'over-shoulder',
    label: 'หลังไหล่ (มาตรฐาน)',
    getPosition: (d, sx) => [sx * 0.45, 2.15, d + 2.55],
    getTarget: (_d, sx) => [sx * 0.2, 0.38, 0.5],
  },
  {
    id: 'third-person',
    label: 'บุคคลที่สาม',
    getPosition: (d, sx) => [sx * 0.5 + 1.45, 2.45, d + 3.1],
    getTarget: (d, sx) => [sx * 0.25, 0.55, d * 0.35],
  },
  {
    id: 'high-angle',
    label: 'มุมสูง',
    getPosition: (d, _sx) => [0, 6.2, d * 0.65 + 4.8],
    getTarget: (d, _sx) => [0, 0.1, d * 0.28],
  },
  {
    id: 'target-zoom',
    label: 'ซูมโซนเป้า',
    getPosition: (_d, _sx) => [0.95, 1.55, 2.35],
    getTarget: (_d, _sx) => [0, 0.08, -0.15],
  },
  {
    id: 'side-profile',
    label: 'ด้านข้างวิถีลูก',
    getPosition: (d, _sx) => [4.6, 2.0, d * 0.5],
    getTarget: (d, _sx) => [0, 0.65, d * 0.48],
  },
];

export const INSTRUCTOR_STORAGE_KEY = 'petanque_academy_instructor_config_v1';
