export type AssetSpecId = 'mixture' | 'liquid-tank' | 'scale' | 'clock' | 'jar' | 'coin';

export type AssetViewId = 'front' | 'side' | 'iso';

export interface AssetSpecMeta {
  id: AssetSpecId;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const ASSET_SPEC_LIST: AssetSpecMeta[] = [
  {
    id: 'mixture',
    code: 'AS-04',
    title: 'Mixture Containers',
    shortTitle: 'Mixture',
    subtitle: 'Milk & Water · Tilt Pour Physics · Swirl',
  },
  {
    id: 'liquid-tank',
    code: 'AS-03',
    title: 'Liquid Tank',
    shortTitle: 'Liquid Tank',
    subtitle: 'Pipes & Cistern · Inlet A · Outlet B',
  },
  {
    id: 'scale',
    code: 'AS-01',
    title: 'Balance Scale',
    shortTitle: 'Scale',
    subtitle: 'Brass Fulcrum · Chains · Gold Coins',
  },
  {
    id: 'clock',
    code: 'AS-02',
    title: 'Mechanical Clock',
    shortTitle: 'Clock',
    subtitle: 'Walnut Casing · Gears · Angle Wedge',
  },
  {
    id: 'jar',
    code: 'AS-05',
    title: 'Probability Jar',
    shortTitle: 'Prob. Jar',
    subtitle: 'Glass Jar · 5 Red · 3 Blue',
  },
  {
    id: 'coin',
    code: 'CO-01',
    title: 'Coin Asset',
    shortTitle: 'Coin',
    subtitle: 'Reusable Gold Token · Number 1',
  },
];

export const ASSET_VIEW_OPTIONS: { id: AssetViewId; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'iso', label: 'Isometric' },
];

export const ASSET_GLOBAL_PALETTE: { name: string; hex: string }[] = [
  { name: 'Brass (Scale / Rim)', hex: '#DAA443' },
  { name: 'Coin Gold', hex: '#D9A02E' },
  { name: 'Walnut Casing', hex: '#4B2E1E' },
  { name: 'Stone Base', hex: '#EBE3D9' },
  { name: 'Gunmetal Base', hex: '#1E293B' },
  { name: 'Copper Accent', hex: '#B45309' },
  { name: 'Amber Wedge', hex: '#F59E0B' },
  { name: 'Glass Light', hex: '#CBEAFE' },
  { name: 'Water Light', hex: '#7EA5E0' },
  { name: 'Inlet Green', hex: '#059669' },
  { name: 'Outlet Red', hex: '#DC2626' },
  { name: 'Cyan Accent', hex: '#0891B2' },
];

export interface MixtureTelemetry {
  milkTiltDeg: number;
  waterTiltDeg: number;
  milkSourceMl: number;
  waterSourceMl: number;
  milkSourceMaxMl: number;
  waterSourceMaxMl: number;
  containerCapacityMl: number;
  mixedMilkMl: number;
  mixedWaterMl: number;
  soluteMl: number;
  mixTotalMl: number;
  milkPct: number;
  waterPct: number;
  solutePct: number;
  isMilkPouring: boolean;
  isWaterPouring: boolean;
  speed: number;
}

export interface TankTelemetry {
  liters: number;
  capacityL: number;
  inletOpen: boolean;
  outletOpen: boolean;
  inletRate: number;
  outletRate: number;
  netRate: number;
  speed: number;
}

export interface JarTelemetry {
  redCount: number;
  blueCount: number;
  drawnCount: number;
  lastDrawn: 'red' | 'blue' | null;
  speed: number;
}
