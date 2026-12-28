export type FinancialAssetId =
  | 'coins'
  | 'crates'
  | 'growth'
  | 'factory'
  | 'chairs'
  | 'redistribution'
  | 'ages';

export type FinancialViewId = 'front' | 'side' | 'iso';

export interface FinancialAssetMeta {
  id: FinancialAssetId;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const FINANCIAL_ASSET_LIST: FinancialAssetMeta[] = [
  {
    id: 'coins',
    number: '01',
    title: 'Gold Coins & Stacks',
    shortTitle: 'Coins',
    subtitle: 'Rupee ₹ emblem · Stack variants (1, 5, 10, 20)',
  },
  {
    id: 'crates',
    number: '02',
    title: 'Wooden Crates & Packages',
    shortTitle: 'Crates',
    subtitle: 'Cross-brace crates · Color sorting trays',
  },
  {
    id: 'growth',
    number: '03',
    title: 'Growth / Profit & Loss',
    shortTitle: 'Growth / Loss',
    subtitle: 'Animated profit & decline bars · % change',
  },
  {
    id: 'factory',
    number: '04',
    title: 'Factory & Conveyor System',
    shortTitle: 'Factory',
    subtitle: '3-segment robotic arm · Digital board · Belt',
  },
  {
    id: 'chairs',
    number: '05',
    title: 'Chairs & Selection',
    shortTitle: 'Chairs',
    subtitle: 'Arrangements · Combinations · Seat & highlight',
  },
  {
    id: 'redistribution',
    number: '06',
    title: 'Redistribution / Averages',
    shortTitle: 'Averages',
    subtitle: 'Stacked block towers · Live Mean line · Arc transfer',
  },
  {
    id: 'ages',
    number: '07',
    title: 'Age Timelines (Ratio / Ages)',
    shortTitle: 'Age Timeline',
    subtitle: 'Father & Son · Timeline meter · Ratio check',
  },
];

export const FINANCIAL_VIEW_OPTIONS: { id: FinancialViewId; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'iso', label: 'Isometric' },
];

export interface FinancialSwatch {
  name: string;
  hex: string;
  group: string;
}

export const FINANCIAL_COLOR_PALETTE: FinancialSwatch[] = [
  { name: 'Base Light', hex: '#E6EAE6', group: 'Base' },
  { name: 'Slate Mist', hex: '#CBD5E1', group: 'Base' },
  { name: 'Warm Ivory', hex: '#E8E4DA', group: 'Base' },
  { name: 'Gunmetal Base', hex: '#334155', group: 'Base' },
  { name: 'Gold Coin / Parcel', hex: '#D9A02E', group: 'Value' },
  { name: 'Growth Emerald', hex: '#10B981', group: 'Growth' },
  { name: 'Growth Teal', hex: '#059669', group: 'Growth' },
  { name: 'Growth Forest', hex: '#15803D', group: 'Growth' },
  { name: 'Growth Deep Teal', hex: '#0D9488', group: 'Growth' },
  { name: 'Loss Coral Red', hex: '#EF4444', group: 'Loss' },
  { name: 'Loss Crimson', hex: '#DC2626', group: 'Loss' },
  { name: 'Industrial Steel', hex: '#475569', group: 'Metal' },
  { name: 'Brushed Iron', hex: '#64748B', group: 'Metal' },
  { name: 'Actor Blue', hex: '#2563EB', group: 'Actors' },
  { name: 'Chair Dark Oak', hex: '#92400E', group: 'Chairs' },
  { name: 'Chair Amber', hex: '#D97706', group: 'Chairs' },
  { name: 'Value Tower Indigo', hex: '#4F46E5', group: 'Towers' },
  { name: 'Father Age Bar', hex: '#BE185D', group: 'Ages' },
];

export interface FactoryTelemetry {
  running: boolean;
  outputRate: number;
  productCount: number;
  machineCount: 1 | 2;
}

export interface RedistributionTelemetry {
  values: number[];
  mean: number;
  isAnimating: boolean;
  highlightMode: 'none' | 'above-below';
}

export interface AgeTimelineTelemetry {
  fatherBase: number;
  sonBase: number;
  yearsOffset: number;
  fatherAge: number;
  sonAge: number;
  ratioText: string;
  matchedCondition: string | null;
}

export type AgeFocusMode = 'pair' | 'father' | 'son';
