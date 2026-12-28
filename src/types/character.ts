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

/** Exact outfit & accent colors from Image 1 & 2 palette */
export const ACCENT_SWATCHES = [
  '#D97706', // Orange Worker
  '#2563EB', // Blue Worker / Son Hoodie
  '#F59E0B', // Hard Hat / Wheelbarrow Amber
  '#7C2D36', // Father Burgundy Sweater
  '#60A5FA', // Student Sky Blue Hoodie
  '#7E5BB2', // Student Lavender Hoodie
  '#4D7C55', // Student Forest Green Hoodie
  '#334155', // Slate Waistcoat / Pants
  '#475569', // Work Trousers
  '#9C7D5C', // Khaki Chinos
  '#1E293B', // Deep Charcoal
  '#EA580C', // Safety Orange
  '#0891B2', // Teal
  '#F1F5F9', // Crisp Shirt White
];

export const HAIR_SWATCHES = [
  '#211A16',
  '#36261C',
  '#563A28',
  '#1B1D22',
  '#7A5230',
  '#B68952',
  '#6B7280',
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

/** The 8 exact characters from Image 1, positioned cleanly on the live modular construction lab city */
export const DEFAULT_CHARACTERS: CharacterConfig[] = [
  {
    id: 'worker-orange',
    name: 'Orange Worker',
    role: 'Mason & Builder',
    scale: 1.0,
    skinColor: '#EAB996',
    hairStyle: 'short-neat',
    hairColor: '#221A15',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: true,
    hardHatColor: '#F59E0B',
    outfit: 'worker',
    primaryColor: '#D97706',
    secondaryColor: '#CBD5E1',
    pantsColor: '#475569',
    shoeColor: '#3B2C22',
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
    skinColor: '#F4D1AE',
    hairStyle: 'short-neat',
    hairColor: '#231C18',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: true,
    hardHatColor: '#F59E0B',
    outfit: 'worker',
    primaryColor: '#2563EB',
    secondaryColor: '#CBD5E1',
    pantsColor: '#475569',
    shoeColor: '#332A24',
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
    skinColor: '#F3D2B2',
    hairStyle: 'side-part',
    hairColor: '#1E1814',
    hasMustache: false,
    hasGlasses: true,
    hasHeadset: true,
    hasHardHat: false,
    hardHatColor: '#F59E0B',
    outfit: 'interviewer',
    primaryColor: '#334155',
    secondaryColor: '#2563EB',
    pantsColor: '#334155',
    shoeColor: '#1E242E',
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
    skinColor: '#F0CBA6',
    hairStyle: 'swept',
    hairColor: '#2C2019',
    hasMustache: true,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#F59E0B',
    outfit: 'sweater',
    primaryColor: '#7C2D36',
    secondaryColor: '#DBEAFE',
    pantsColor: '#9C7D5C',
    shoeColor: '#4A3122',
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
    skinColor: '#F4D1AE',
    hairStyle: 'short-neat',
    hairColor: '#2B1F19',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#F59E0B',
    outfit: 'hoodie',
    primaryColor: '#2563EB',
    secondaryColor: '#1D4ED8',
    pantsColor: '#334155',
    shoeColor: '#1F2937',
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
    skinColor: '#F1CCB0',
    hairStyle: 'swept',
    hairColor: '#221C1A',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#F59E0B',
    outfit: 'hoodie',
    primaryColor: '#60A5FA',
    secondaryColor: '#F1F5F9',
    pantsColor: '#334155',
    shoeColor: '#2563EB',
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
    skinColor: '#F4D1AE',
    hairStyle: 'long',
    hairColor: '#1E1A18',
    hasMustache: false,
    hasGlasses: true,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#F59E0B',
    outfit: 'hoodie',
    primaryColor: '#7E5BB2',
    secondaryColor: '#A78BFA',
    pantsColor: '#2E3440',
    shoeColor: '#64748B',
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
    skinColor: '#EAB996',
    hairStyle: 'spiky',
    hairColor: '#231D18',
    hasMustache: false,
    hasGlasses: false,
    hasHeadset: false,
    hasHardHat: false,
    hardHatColor: '#F59E0B',
    outfit: 'hoodie',
    primaryColor: '#4D7C55',
    secondaryColor: '#3F6546',
    pantsColor: '#475569',
    shoeColor: '#2E2A28',
    hasToolBelt: false,
    hasBackpack: true,
    hasGloves: false,
    handProp: 'none',
    action: 'sit',
    homeX: 4.4,
    homeZ: 2.35,
    homeYaw: -1.15,
  },
];

export const CUSTOM_CHARACTER_TEMPLATE: CharacterConfig = {
  id: 'custom-new',
  name: 'New Worker',
  role: 'Custom Character',
  scale: 1.0,
  skinColor: '#F4D1AE',
  hairStyle: 'swept',
  hairColor: '#261E19',
  hasMustache: false,
  hasGlasses: false,
  hasHeadset: false,
  hasHardHat: true,
  hardHatColor: '#F59E0B',
  outfit: 'worker',
  primaryColor: '#EA580C',
  secondaryColor: '#CBD5E1',
  pantsColor: '#334155',
  shoeColor: '#332A24',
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
