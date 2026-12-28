export type HairStyle = 'swept' | 'spiky' | 'long' | 'short-neat' | 'side-part';
export type OutfitStyle = 'worker' | 'interviewer' | 'sweater' | 'hoodie';
export type HandProp =
  | 'none'
  | 'brick-orange'
  | 'brick-blue'
  | 'trowel'
  | 'shovel'
  | 'tablet'
  | 'books'
  | 'notebook';

export type WorkAction =
  | 'idle'
  | 'walk'
  | 'carry'
  | 'lift'
  | 'wheelbarrow'
  | 'build'
  | 'shovel'
  | 'sit'
  | 'think'
  | 'present'
  | 'wave'
  | 'handoff';

export type LightingMood = 'studio' | 'daylight' | 'dusk';
export type ViewMode = 'city' | 'focus' | 'turntable';
export type TurntableAngle = 'hero' | 'front' | 'side' | 'back';

export interface CharacterConfig {
  id: string;
  name: string;
  role: string;
  scale: number;
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  hasMustache: boolean;
  hasGlasses: boolean;
  hasHeadset: boolean;
  hasHardHat: boolean;
  hardHatColor: string;
  outfit: OutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  pantsColor: string;
  shoeColor: string;
  hasToolBelt: boolean;
  hasBackpack: boolean;
  hasGloves: boolean;
  handProp: HandProp;
  action: WorkAction;
  homeX: number;
  homeZ: number;
  homeYaw: number;
  isCustom?: boolean;
  /** Whether this character is seated at the interviewer desk when in 'present'/'wave'/'idle' */
  atDesk?: boolean;
  /** Default patrol radius for walking/carrying */
  patrolRadius?: number;
}

/** Exact skin tone swatches from Image 1 palette */
export const SKIN_PALETTE = [
  { label: 'Warm Fair', hex: '#F4D1AE' },
  { label: 'Peach Tan', hex: '#EAB996' },
  { label: 'Soft Cream', hex: '#F3D2B2' },
  { label: 'Golden Peach', hex: '#F0CBA6' },
  { label: 'Natural Sand', hex: '#F1CCB0' },
  { label: 'Light Olive', hex: '#DFB089' },
  { label: 'Caramel', hex: '#C68E64' },
  { label: 'Deep Espresso', hex: '#8D5B3E' },
];

/** Deep, rich outfit & accent colors (non-pale palette) */
export const ACCENT_SWATCHES = [
  '#B45309', // Deep Burnt Orange Worker
  '#1E3A8A', // Deep Navy-Royal Blue Worker
  '#2563EB', // Vivid Cobalt Blue (Boy / Son)
  '#0284C7', // Rich Sky / Water Blue (Walking Hoodie)
  '#C27803', // Deep Amber Hard Hat / Wheelbarrow
  '#A81C1C', // Train Locomotive Red (Father Sweater)
  '#6D28D9', // Rich Royal Purple Student Hoodie
  '#15803D', // Rich Forest-Emerald Green Student Hoodie
  '#475569', // Solid Slate Grey Interviewer Coat
  '#334155', // Charcoal Slate Trousers
  '#1E293B', // Deep Charcoal Work Trousers
  '#4A3828', // Deep Espresso Khaki Chinos
  '#C2410C', // Deep Safety Orange
  '#0E7490', // Deep Petrol Teal
];

export const HAIR_SWATCHES = [
  '#14100D',
  '#231811',
  '#3B2618',
  '#0F1115',
  '#54361C',
  '#7A542B',
  '#374151',
];

export const WORK_ACTIONS: { id: WorkAction; label: string; hint: string }[] = [
  { id: 'build', label: 'Build Wall', hint: 'Lay bricks with trowel' },
  { id: 'carry', label: 'Carry Brick', hint: 'Walk while carrying brick' },
  { id: 'lift', label: 'Lift Material', hint: 'Hoist bricks overhead' },
  { id: 'wheelbarrow', label: 'Wheelbarrow', hint: 'Push loaded wheelbarrow' },
  { id: 'shovel', label: 'Shovel Sand', hint: 'Scoop from sand pile' },
  { id: 'handoff', label: 'Brick Handoff', hint: 'Pass bricks with partner' },
  { id: 'sit', label: 'Sit & Rest', hint: 'Rest on concrete crate' },
  { id: 'think', label: 'Think', hint: 'Ponder with idea bulb' },
  { id: 'present', label: 'Present', hint: 'Explain & gesture warmly' },
  { id: 'wave', label: 'Wave', hint: 'Friendly greeting wave' },
  { id: 'walk', label: 'Walk', hint: 'Standard walk cycle' },
  { id: 'idle', label: 'Idle', hint: 'Standing relaxed pose' },
];

export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'swept', label: 'Swept' },
  { id: 'short-neat', label: 'Short Neat' },
  { id: 'side-part', label: 'Side Part' },
  { id: 'spiky', label: 'Wavy Spiky' },
  { id: 'long', label: 'Long' },
];

export const OUTFIT_STYLES: { id: OutfitStyle; label: string }[] = [
  { id: 'worker', label: 'Worker Vest' },
  { id: 'interviewer', label: 'Suit & Vest' },
  { id: 'sweater', label: 'Knit Sweater' },
  { id: 'hoodie', label: 'Hoodie' },
];

export const HAND_PROPS: { id: HandProp; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'brick-orange', label: 'Orange Brick' },
  { id: 'brick-blue', label: 'Blue Brick' },
  { id: 'trowel', label: 'Trowel' },
  { id: 'shovel', label: 'Shovel' },
  { id: 'tablet', label: 'P Tablet' },
  { id: 'books', label: 'Books' },
  { id: 'notebook', label: 'Notebook' },
];

/** The 8 exact characters from Image 1, rendered in deep, rich, non-pale tones */
export const DEFAULT_CHARACTERS: CharacterConfig[] = [
  {
    id: 'worker-orange',
    name: 'Orange Worker',
    role: 'Mason & Builder',
    scale: 1.0,
    skinColor: '#E0A880',
    hairStyle: 'short-neat',
    hairColor: '#14100D',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: true,
    hardHatColor: '#C27803',
    outfit: 'worker',
    primaryColor: '#B45309',
    secondaryColor: '#64748B',
    pantsColor: '#1E293B',
    shoeColor: '#231710',
    hasToolBelt: true,
    hasBackpack: false,
    hasGloves: true,
    handProp: 'trowel',
    action: 'build',
    homeX: -1.64,
    homeZ: -1.74,
    homeYaw: 0.0,
  },
  {
    id: 'worker-blue',
    name: 'Blue Worker',
    role: 'Site Specialist',
    scale: 1.0,
    skinColor: '#E8BC94',
    hairStyle: 'short-neat',
    hairColor: '#14100D',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: true,
    hardHatColor: '#C27803',
    outfit: 'worker',
    primaryColor: '#1E3A8A',
    secondaryColor: '#64748B',
    pantsColor: '#1E293B',
    shoeColor: '#1F1916',
    hasToolBelt: true,
    hasBackpack: false,
    hasGloves: true,
    handProp: 'brick-blue',
    action: 'carry',
    homeX: 2.1,
    homeZ: 0.65,
    homeYaw: -0.9,
  },
  {
    id: 'interviewer',
    name: 'Interviewer',
    role: 'Lab Presenter',
    scale: 1.0,
    skinColor: '#E6BA92',
    hairStyle: 'side-part',
    hairColor: '#0F1115',
    hasMustache: false,
    hasGlasses: true,
    hasHeadset: true,
    hasHardHat: false,
    hardHatColor: '#C27803',
    outfit: 'interviewer',
    primaryColor: '#475569',
    secondaryColor: '#1E3A8A',
    pantsColor: '#334155',
    shoeColor: '#111827',
    hasToolBelt: false,
    hasBackpack: false,
    hasGloves: false,
    handProp: 'tablet',
    action: 'present',
    homeX: -5.6,
    homeZ: 2.55,
    homeYaw: 0.52,
    atDesk: true,
  },
  {
    id: 'father',
    name: 'Father',
    role: 'Mentor & Guardian',
    scale: 1.08,
    skinColor: '#E2B38B',
    hairStyle: 'swept',
    hairColor: '#1A130F',
    hasMustache: true,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#C27803',
    outfit: 'sweater',
    primaryColor: '#A81C1C',
    secondaryColor: '#1E3A5F',
    pantsColor: '#4A3828',
    shoeColor: '#261810',
    hasToolBelt: false,
    hasBackpack: false,
    hasGloves: false,
    handProp: 'none',
    action: 'idle',
    homeX: -2.6,
    homeZ: 3.4,
    homeYaw: 0.25,
  },
  {
    id: 'son',
    name: 'Son',
    role: 'Young Learner',
    scale: 0.82,
    skinColor: '#E8BC94',
    hairStyle: 'short-neat',
    hairColor: '#1C1410',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#C27803',
    outfit: 'hoodie',
    primaryColor: '#2563EB',
    secondaryColor: '#1D4ED8',
    pantsColor: '#1E293B',
    shoeColor: '#111827',
    hasToolBelt: false,
    hasBackpack: true,
    hasGloves: false,
    handProp: 'none',
    action: 'wave',
    homeX: -1.65,
    homeZ: 3.6,
    homeYaw: 0.1,
  },
  {
    id: 'student-blue',
    name: 'Blue Hoodie',
    role: 'Student Reader',
    scale: 0.96,
    skinColor: '#E3B48D',
    hairStyle: 'swept',
    hairColor: '#141110',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#C27803',
    outfit: 'hoodie',
    primaryColor: '#0284C7',
    secondaryColor: '#0369A1',
    pantsColor: '#1E293B',
    shoeColor: '#172554',
    hasToolBelt: false,
    hasBackpack: true,
    hasGloves: false,
    handProp: 'books',
    action: 'walk',
    homeX: 0.6,
    homeZ: 4.1,
    homeYaw: -0.4,
    patrolRadius: 1.5,
  },
  {
    id: 'student-purple',
    name: 'Purple Hoodie',
    role: 'Student Analyst',
    scale: 0.94,
    skinColor: '#E8BC94',
    hairStyle: 'long',
    hairColor: '#141110',
    hasMustache: false,
    hasGlasses: true,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#C27803',
    outfit: 'hoodie',
    primaryColor: '#6D28D9',
    secondaryColor: '#5B21B6',
    pantsColor: '#111827',
    shoeColor: '#1E293B',
    hasToolBelt: false,
    hasBackpack: false,
    hasGloves: false,
    handProp: 'notebook',
    action: 'think',
    homeX: 2.8,
    homeZ: 3.7,
    homeYaw: -0.55,
  },
  {
    id: 'student-green',
    name: 'Green Hoodie',
    role: 'Student Observer',
    scale: 0.97,
    skinColor: '#E0A880',
    hairStyle: 'spiky',
    hairColor: '#16120F',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#C27803',
    outfit: 'hoodie',
    primaryColor: '#15803D',
    secondaryColor: '#166534',
    pantsColor: '#1E293B',
    shoeColor: '#18181B',
    hasToolBelt: false,
    hasBackpack: true,
    hasGloves: false,
    handProp: 'none',
    action: 'sit',
    homeX: 4.4 + Math.sin(-1.15) * 0.16,
    homeZ: 2.35 + Math.cos(-1.15) * 0.16,
    homeYaw: -1.15,
  },
];

export const CUSTOM_CHARACTER_TEMPLATE: CharacterConfig = {
  id: 'custom-new',
  name: 'New Worker',
  role: 'Custom Character',
  scale: 1.0,
  skinColor: '#E8BC94',
  hairStyle: 'swept',
  hairColor: '#191310',
  hasMustache: false,
  hasGlasses: false,
  hasHeadset: false,
  hasHardHat: true,
  hardHatColor: '#C27803',
  outfit: 'worker',
  primaryColor: '#C2410C',
  secondaryColor: '#64748B',
  pantsColor: '#1E293B',
  shoeColor: '#1F1916',
  hasToolBelt: true,
  hasBackpack: false,
  hasGloves: true,
  handProp: 'brick-orange',
  action: 'lift',
  homeX: 0.0,
  homeZ: 1.6,
  homeYaw: 0.0,
  isCustom: true,
};
