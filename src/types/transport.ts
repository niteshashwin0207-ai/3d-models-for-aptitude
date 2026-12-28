export type AppSection = 'character-lab' | 'transport-pack' | 'asset-spec' | 'financial-lab';

export type TransportSystemId = 'train' | 'car' | 'boat';

export type TrainViewId = 'front' | 'side' | 'coach' | 'iso' | 'motion';
export type CarViewId = 'front' | 'side' | 'red-car' | 'iso' | 'motion';
export type BoatViewId = 'front' | 'side' | 'rear' | 'iso' | 'motion';

export type TransportViewId = TrainViewId | CarViewId | BoatViewId;
export type MotionDirection = 'auto' | 'forward' | 'reverse';

export interface TransportViewOption {
  id: TransportViewId;
  label: string;
}

export interface TransportSystemMeta {
  id: TransportSystemId;
  title: string;
  subtitle: string;
  views: TransportViewOption[];
  defaultView: TransportViewId;
}

export const TRANSPORT_SYSTEMS: TransportSystemMeta[] = [
  {
    id: 'train',
    title: 'Train System',
    subtitle: 'Locomotive · Coach · Track · Platform',
    defaultView: 'iso',
    views: [
      { id: 'front', label: 'Front View' },
      { id: 'side', label: 'Side View' },
      { id: 'coach', label: 'Coach View' },
      { id: 'iso', label: 'Isometric' },
      { id: 'motion', label: 'Motion Loop' },
    ],
  },
  {
    id: 'car',
    title: 'Car & Road System',
    subtitle: 'Two vehicles · Road · Lane Marking',
    defaultView: 'iso',
    views: [
      { id: 'front', label: 'Front View' },
      { id: 'side', label: 'Side View' },
      { id: 'red-car', label: 'Red Car View' },
      { id: 'iso', label: 'Isometric Pair' },
      { id: 'motion', label: 'Motion Loop' },
    ],
  },
  {
    id: 'boat',
    title: 'Boat & River System',
    subtitle: 'Boat · Flowing Water · River Banks',
    defaultView: 'iso',
    views: [
      { id: 'front', label: 'Front View' },
      { id: 'side', label: 'Side View' },
      { id: 'rear', label: 'Rear View' },
      { id: 'iso', label: 'Isometric Scene' },
      { id: 'motion', label: 'Motion Loop' },
    ],
  },
];

export interface SpecColorSwatch {
  name: string;
  hex: string;
  system: TransportSystemId | 'shared';
}

/** Exact color palette from the Transportation & Environment Asset Specification Sheet */
export const TRANSPORT_COLOR_PALETTE: SpecColorSwatch[] = [
  { name: 'Train / Car base', hex: '#CBD5E1', system: 'shared' },
  { name: 'Dark body / Road', hex: '#334155', system: 'shared' },
  { name: 'Ballast (stones)', hex: '#64748B', system: 'train' },
  { name: 'Rails (steel)', hex: '#94A3B8', system: 'train' },
  { name: 'Sleepers (wood)', hex: '#5C3A21', system: 'train' },
  { name: 'Pole / Locomotive / Car B', hex: '#DC2626', system: 'train' },
  { name: 'Platform', hex: '#E2E8F0', system: 'train' },
  { name: 'Amber stripe / Tail bar', hex: '#F59E0B', system: 'shared' },
  { name: 'Coach / Car A', hex: '#2563EB', system: 'car' },
  { name: 'River water', hex: '#0284C7', system: 'boat' },
  { name: 'Flow chevrons', hex: '#8AE6FD', system: 'boat' },
  { name: 'River bank (light)', hex: '#4D7C5B', system: 'boat' },
  { name: 'River bank (dark)', hex: '#1E293B', system: 'boat' },
  { name: 'Boat hull (wood)', hex: '#92400E', system: 'boat' },
  { name: 'Boat cabin', hex: '#F8FAFC', system: 'boat' },
];

export interface MaterialLookSpec {
  id: 'metal' | 'painted' | 'wood' | 'water';
  label: string;
  usage: string;
  gradient: string;
}

export const TRANSPORT_MATERIALS: MaterialLookSpec[] = [
  {
    id: 'metal',
    label: 'Metal',
    usage: 'Train, Rails',
    gradient: 'radial-gradient(circle at 32% 28%, #f8fafc 0%, #94a3b8 42%, #334155 100%)',
  },
  {
    id: 'painted',
    label: 'Painted',
    usage: 'Cars, Coach',
    gradient: 'radial-gradient(circle at 32% 26%, #93c5fd 0%, #2563eb 48%, #1e3a8a 100%)',
  },
  {
    id: 'wood',
    label: 'Wood',
    usage: 'Sleepers, Boat',
    gradient: 'radial-gradient(circle at 34% 28%, #d97706 0%, #92400e 52%, #451a03 100%)',
  },
  {
    id: 'water',
    label: 'Water',
    usage: 'River',
    gradient: 'radial-gradient(circle at 34% 26%, #e0f2fe 0%, #38bdf8 40%, #0369a1 100%)',
  },
];
