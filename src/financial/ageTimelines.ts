import * as THREE from 'three';
import {
  applyDefaultPropVisibility,
  buildCharacterRig,
} from '../scene/characterEngine';
import { ProceduralTextureSet } from '../scene/textures';
import { DEFAULT_CHARACTERS } from '../types/character';
import { AgeFocusMode, AgeTimelineTelemetry } from '../types/financial';
import { createTextBadge, FinancialTextureSet } from './financialTextures';

export interface AgeTimelinesController {
  root: THREE.Group;
  setYearsOffset: (years: number) => void;
  setFatherAge: (age: number) => void;
  setSonAge: (age: number) => void;
  setBaseAges: (father: number, son: number) => void;
  setFocusMode: (mode: AgeFocusMode) => void;
  setShowComparisonCubes: (show: boolean) => void;
  update: (dt: number) => void;
}

export function buildAgeTimelinesModule(
  textures: FinancialTextureSet,
  charTextures: ProceduralTextureSet,
  onTelemetry: (t: AgeTimelineTelemetry) => void,
): AgeTimelinesController {
  const root = new THREE.Group();

  // Sleek dark metallic floor stage
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.16, 2.35),
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      map: textures.brushedSteel,
      metalness: 0.72,
      roughness: 0.3,
    }),
  );
  stage.position.set(0.25, 0.08, 0);
  stage.receiveShadow = true;
  stage.castShadow = true;
  root.add(stage);

  const stageTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.28, 0.036, 2.42),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  stageTrim.position.set(0.25, 0.04, 0);
  root.add(stageTrim);

  // === Reuse exact Father & Son Character Rigs (read-only import!) ===
  const fatherCfg = {
    ...(DEFAULT_CHARACTERS.find((c) => c.id === 'father') ?? DEFAULT_CHARACTERS[0]),
    id: 'age-father',
    scale: 1.06,
    hasMustache: false, // Controlled smoothly below so Father can reverse-age or silver!
    handProp: 'none' as const,
  };
  const sonCfg = {
    ...(DEFAULT_CHARACTERS.find((c) => c.id === 'son') ?? DEFAULT_CHARACTERS[1]),
    id: 'age-son',
    scale: 0.78,
    handProp: 'none' as const,
  };

  const fatherRig = buildCharacterRig(fatherCfg, charTextures);
  applyDefaultPropVisibility(fatherRig, 'none');
  fatherRig.contactShadow.visible = false;
  fatherRig.selectionRing.visible = false;
  fatherRig.root.position.set(-2.55, 0.16, 0.15);
  fatherRig.root.rotation.y = 0.25;
  root.add(fatherRig.root);

  const sonRig = buildCharacterRig(sonCfg, charTextures);
  applyDefaultPropVisibility(sonRig, 'none');
  sonRig.contactShadow.visible = false;
  sonRig.selectionRing.visible = false;
  sonRig.root.position.set(-1.72, 0.16, 0.32);
  sonRig.root.rotation.y = 0.16;
  root.add(sonRig.root);

  // Helper: sleek 3D over-ear headphones shown cleanly during Teen stage (ages 13–21)!
  const buildTeenHeadphones = (accentHex: string) => {
    const g = new THREE.Group();
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: '#1e293b',
      roughness: 0.32,
      metalness: 0.55,
      clearcoat: 0.65,
    });
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      roughness: 0.25,
      metalness: 0.72,
      clearcoat: 0.85,
    });
    const accentMat = new THREE.MeshBasicMaterial({ color: accentHex });
    const cushionMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });

    // Overhead curved headband arch
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.365, 0.032, 12, 32, Math.PI),
      bandMat,
    );
    arch.position.set(0, 0.055, 0);
    g.add(arch);

    // Padded ear cups on left & right sides
    for (const s of [-1, 1]) {
      const cupGroup = new THREE.Group();
      cupGroup.position.set(s * 0.36, 0.045, 0);
      cupGroup.rotation.z = s * Math.PI * 0.5;

      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.105, 0.088, 22), cupMat);
      shell.position.y = 0.025;
      const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.032, 10, 22), cushionMat);
      cushion.rotation.x = Math.PI / 2;
      cushion.position.y = -0.015;
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 8, 22), accentMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.y = 0.072;
      cupGroup.add(shell, cushion, glowRing);
      g.add(cupGroup);
    }
    g.visible = false;
    return g;
  };

  // Helper: subtle tailored outfit/dress details (collar trim, button placket, pocket badge, belt & buckle)
  const addOutfitDetails = (
    rig: ReturnType<typeof buildCharacterRig>,
    collarHex: string,
    accentHex: string,
    beltHex: string,
  ) => {
    const collarMat = new THREE.MeshStandardMaterial({ color: collarHex, roughness: 0.55 });
    const btnMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 });
    const beltMat = new THREE.MeshStandardMaterial({ color: beltHex, roughness: 0.42, metalness: 0.15 });
    const buckleMat = new THREE.MeshPhysicalMaterial({
      color: '#eab308',
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.7,
    });

    // Neat sculpted shirt collar rim
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.026, 8, 24), collarMat);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.535, 0.02);
    rig.joints.spine.add(collar);

    // Front vertical shirt placket strip + 3 small crisp buttons
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.36, 0.022), collarMat);
    placket.position.set(0, 0.33, 0.228);
    rig.joints.spine.add(placket);
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), btnMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, 0.43 - i * 0.1, 0.242);
      rig.joints.spine.add(btn);
    }

    // Small chest pocket accent badge
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.018), accentMat);
    pocket.position.set(0.125, 0.34, 0.218);
    rig.joints.spine.add(pocket);

    // Tailored waist belt with metallic gold buckle
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.282, 0.286, 0.068, 24), beltMat);
    belt.position.set(0, 0.075, 0.0);
    belt.scale.set(1.06, 1, 0.88);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.062, 0.028), buckleMat);
    buckle.position.set(0, 0.075, 0.248);
    rig.joints.pelvis.add(belt, buckle);
  };

  addOutfitDetails(fatherRig, '#7f1d1d', '#fb7185', '#271c19');
  addOutfitDetails(sonRig, '#1e3a8a', '#38bdf8', '#1e293b');

  const fatherHeadphones = buildTeenHeadphones('#f472b6');
  const sonHeadphones = buildTeenHeadphones('#38bdf8');
  fatherRig.joints.head.add(fatherHeadphones);
  sonRig.joints.head.add(sonHeadphones);

  // Subtle adult mustache attached to Son's head (fades in smoothly as Son matures to adulthood!)
  const sonBaseHairColor = new THREE.Color(sonCfg.hairColor || '#2C2019');
  const silverHairColor = new THREE.Color('#cbd5e1');
  const sonMustacheMat = new THREE.MeshStandardMaterial({
    color: sonBaseHairColor.clone(),
    roughness: 0.72,
    transparent: true,
    opacity: 0,
  });
  const sonMustache = new THREE.Group();
  for (const sx of [-1, 1]) {
    const half = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.052, 6, 8),
      sonMustacheMat,
    );
    half.rotation.z = sx * (Math.PI / 2 - 0.18);
    half.position.set(sx * 0.044, 0, 0);
    sonMustache.add(half);
  }
  sonMustache.position.set(0, -0.078, 0.315);
  sonMustache.visible = false;
  sonRig.joints.head.add(sonMustache);

  // Controllable Father mustache (fades out below age 22 so Father can turn into a Kid/Teen!)
  const fatherBaseHairColor = new THREE.Color(fatherCfg.hairColor || '#2C2019');
  const fatherMustacheMat = new THREE.MeshStandardMaterial({
    color: fatherBaseHairColor.clone(),
    roughness: 0.68,
    metalness: 0.03,
    transparent: true,
    opacity: 1,
  });
  const fatherMustache = new THREE.Group();
  for (const s of [-1, 1]) {
    const lobe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.036, 0.068, 6, 10),
      fatherMustacheMat,
    );
    lobe.rotation.z = s * 1.18;
    lobe.position.set(s * 0.056, 0, 0);
    fatherMustache.add(lobe);
  }
  fatherMustache.position.set(0, -0.078, 0.315);
  fatherRig.joints.head.add(fatherMustache);

  // Clone hair/brow materials for both Father & Son so either can silver smoothly into Senior (55–85)!
  const cloneHairMats = (
    rig: ReturnType<typeof buildCharacterRig>,
    hex: string,
    skipMat: THREE.Material,
  ) => {
    const list: THREE.MeshStandardMaterial[] = [];
    const targetHex = hex.toLowerCase();
    rig.joints.head.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        if (obj.material === skipMat) return;
        const colHex = `#${obj.material.color.getHexString()}`.toLowerCase();
        if (colHex === targetHex) {
          const cloned = obj.material.clone();
          obj.material = cloned;
          list.push(cloned);
        }
      }
    });
    return list;
  };
  const fatherHairMats = cloneHairMats(fatherRig, fatherCfg.hairColor || '#2C2019', fatherMustacheMat);
  const sonHairMats = cloneHairMats(sonRig, sonCfg.hairColor || '#2C2019', sonMustacheMat);

  // Subtle glowing pink floor ring pulsing beneath Father whenever his age changes
  const fatherGrowthRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 32),
    new THREE.MeshBasicMaterial({
      color: '#f472b6',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  fatherGrowthRing.rotation.x = -Math.PI / 2;
  fatherGrowthRing.position.set(-2.55, 0.27, 0.15);
  root.add(fatherGrowthRing);

  // Subtle glowing blue floor ring pulsing beneath Son whenever he grows/ages
  const sonGrowthRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 32),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  sonGrowthRing.rotation.x = -Math.PI / 2;
  sonGrowthRing.position.set(-1.72, 0.172, 0.32);
  root.add(sonGrowthRing);

  let sonDisplayScale = 0.78;
  let fatherDisplayScale = 1.06;
  let sonGrowthPulse = 0;
  let fatherGrowthPulse = 0;

  // Sleek circular disc pedestal beneath Father & Son (matches reference picture)
  const pairDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.02, 0.1, 44),
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      map: textures.brushedSteel,
      metalness: 0.55,
      roughness: 0.3,
    }),
  );
  pairDisc.position.set(-2.14, 0.21, 0.22);
  pairDisc.receiveShadow = true;
  pairDisc.castShadow = true;
  root.add(pairDisc);
  // Stand Father & Son cleanly on top of the circular disc
  fatherRig.root.position.y = 0.26;
  sonRig.root.position.y = 0.26;
  fatherGrowthRing.position.y = 0.27;
  sonGrowthRing.position.y = 0.27;

  // === Timeline Board Backframe (Rounded Glowing Segmented Bars!) ===
  const boardX = 0.95;
  const barStartX = -0.58;
  const BAR_MAX_W = 3.85;
  const MAX_AGE = 85;
  const SEG_COUNT = 12;
  const SEG_GAP = 0.045;
  const SEG_W = (BAR_MAX_W - SEG_GAP * (SEG_COUNT - 1)) / SEG_COUNT;

  const trackMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.35,
    roughness: 0.4,
  });

  const fatherBarY = 1.68;
  const sonBarY = 0.98;

  const makeGlowingFrame = (y: number, borderHex: string) => {
    const g = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(BAR_MAX_W + 0.18, 0.38, 0.12), trackMat);
    back.position.set(barStartX + BAR_MAX_W / 2, y, -0.04);
    g.add(back);
    const borderMat = new THREE.MeshBasicMaterial({ color: borderHex });
    for (const sy of [-1, 1]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(BAR_MAX_W + 0.2, 0.036, 0.04), borderMat);
      hBar.position.set(barStartX + BAR_MAX_W / 2, y + sy * 0.195, 0.04);
      g.add(hBar);
    }
    for (const sx of [barStartX - 0.1, barStartX + BAR_MAX_W + 0.1]) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.41, 0.04), borderMat);
      vBar.position.set(sx, y, 0.04);
      g.add(vBar);
    }
    return g;
  };

  const fatherTrack = makeGlowingFrame(fatherBarY, '#f472b6');
  const sonTrack = makeGlowingFrame(sonBarY, '#38bdf8');
  root.add(fatherTrack, sonTrack);

  // Segmented glowing pill-block bars (Pink = Father, Bright Sky Blue = Son!)
  const fatherBarMat = new THREE.MeshPhysicalMaterial({
    color: '#f472b6',
    emissive: '#ec4899',
    emissiveIntensity: 0.38,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.92,
  });
  const sonBarMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.4,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.92,
  });

  const segGeo = new THREE.BoxGeometry(SEG_W, 0.24, 0.14);
  const fatherBar = new THREE.Group();
  const fatherSegs: THREE.Mesh[] = [];
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = new THREE.Mesh(segGeo, fatherBarMat);
    seg.position.set(barStartX + SEG_W * 0.5 + i * (SEG_W + SEG_GAP), fatherBarY, 0.04);
    seg.castShadow = true;
    fatherBar.add(seg);
    fatherSegs.push(seg);
  }
  root.add(fatherBar);

  const sonBar = new THREE.Group();
  const sonSegs: THREE.Mesh[] = [];
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = new THREE.Mesh(segGeo, sonBarMat);
    seg.position.set(barStartX + SEG_W * 0.5 + i * (SEG_W + SEG_GAP), sonBarY, 0.04);
    seg.castShadow = true;
    sonBar.add(seg);
    sonSegs.push(seg);
  }
  root.add(sonBar);

  // Labels on left + dynamic live age labels tracking tip of each bar
  const fatherTitle = createTextBadge(210, 74, 0.88, 0.31, 'Father', {
    bg: 'rgba(131, 24, 67, 0.94)',
    border: '#fb7185',
    textColor: '#fff1f2',
    fontSize: 42,
  });
  fatherTitle.mesh.position.set(-1.16, fatherBarY, 0.14);
  root.add(fatherTitle.mesh);

  const sonTitle = createTextBadge(210, 74, 0.88, 0.31, 'Son', {
    bg: 'rgba(30, 58, 138, 0.94)',
    border: '#60a5fa',
    textColor: '#eff6ff',
    fontSize: 42,
  });
  sonTitle.mesh.position.set(-1.16, sonBarY, 0.14);
  root.add(sonTitle.mesh);

  const fatherAgeBadge = createTextBadge(220, 76, 0.92, 0.32, '40 yrs', {
    bg: 'rgba(15, 23, 42, 0.94)',
    border: '#f43f5e',
    textColor: '#ffe4e6',
    fontSize: 42,
  });
  root.add(fatherAgeBadge.mesh);

  const sonAgeBadge = createTextBadge(220, 76, 0.92, 0.32, '10 yrs', {
    bg: 'rgba(15, 23, 42, 0.94)',
    border: '#3b82f6',
    textColor: '#dbeafe',
    fontSize: 42,
  });
  root.add(sonAgeBadge.mesh);

  // Ratio / Condition Readout Banner overhead
  const ratioBanner = createTextBadge(480, 92, 2.35, 0.44, 'Ratio  4.0 : 1', {
    bg: 'rgba(15, 23, 42, 0.95)',
    border: '#38bdf8',
    textColor: '#e0f2fe',
    fontSize: 40,
  });
  ratioBanner.mesh.position.set(boardX, 2.34, 0.08);
  root.add(ratioBanner.mesh);

  // === Timeline Meter Rail with Double-Headed Arrow Caps & Golden Sliding Knob ===
  const railY = 0.42;
  const railLen = BAR_MAX_W;
  const rail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, railLen, 14),
    new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
  );
  rail.rotation.z = Math.PI / 2;
  rail.position.set(barStartX + railLen / 2, railY, 0.08);
  root.add(rail);
  const arrowL = new THREE.Mesh(
    new THREE.ConeGeometry(0.068, 0.14, 14),
    new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
  );
  arrowL.rotation.z = Math.PI / 2;
  arrowL.position.set(barStartX - 0.04, railY, 0.08);
  const arrowR = new THREE.Mesh(
    new THREE.ConeGeometry(0.068, 0.14, 14),
    new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
  );
  arrowR.rotation.z = -Math.PI / 2;
  arrowR.position.set(barStartX + railLen + 0.04, railY, 0.08);
  root.add(arrowL, arrowR);

  const tickMarks: { years: number; label: string }[] = [
    { years: 0, label: 'Present' },
    { years: 10, label: '+10 yrs' },
    { years: 20, label: '+20 yrs' },
    { years: 30, label: '+30 yrs' },
  ];
  for (const tm of tickMarks) {
    const tx = barStartX + (tm.years / 30) * railLen;
    const tick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10),
      new THREE.MeshBasicMaterial({ color: '#cbd5e1' }),
    );
    tick.position.set(tx, railY, 0.08);
    root.add(tick);

    const tBadge = createTextBadge(180, 56, 0.68, 0.21, tm.label, {
      bg: 'rgba(15, 23, 42, 0.82)',
      border: '#64748b',
      textColor: '#e2e8f0',
      fontSize: 30,
    });
    tBadge.mesh.position.set(tx, railY - 0.17, 0.12);
    root.add(tBadge.mesh);
  }

  // Glowing golden timeline meter knob
  const meterKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 22, 18),
    new THREE.MeshPhysicalMaterial({
      color: '#fbbf24',
      emissive: '#d97706',
      emissiveIntensity: 0.55,
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.9,
    }),
  );
  meterKnob.position.set(barStartX, railY, 0.1);
  root.add(meterKnob);

  // Subtle vertical golden reference laser rising up from meter knob to both bars
  const knobLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 1.55, 0.025),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  knobLine.position.set(barStartX, railY + 0.78, 0.02);
  root.add(knobLine);

  // Optional 3D comparison cubes (pink Father cube & blue Son cube matching spec sheet!)
  const cubesGroup = new THREE.Group();
  cubesGroup.position.set(3.22, 0.16, 0.75);
  const fCube = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1, 0.45), fatherBarMat);
  const sCube = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1, 0.45), sonBarMat);
  fCube.position.set(-0.32, 0.3, 0);
  sCube.position.set(0.32, 0.15, 0);
  fCube.castShadow = true;
  sCube.castShadow = true;
  cubesGroup.add(fCube, sCube);
  cubesGroup.visible = false;
  root.add(cubesGroup);

  let fatherBase = 40;
  let sonBase = 10;
  let targetYears = 0;
  let displayYears = 0;
  let focusMode: AgeFocusMode = 'pair';
  let elapsed = 0;

  const getMatchedCondition = (fa: number, sa: number): string | null => {
    if (sa <= 0) return null;
    const r = fa / sa;
    if (Math.abs(r - 2) < 0.02) return 'Father = 2 × Son';
    if (Math.abs(r - 3) < 0.02) return 'Father = 3 × Son';
    if (Math.abs(r - 4) < 0.02) return 'Father = 4 × Son';
    return null;
  };

  let lastRenderedKey = '';
  let lastFatherAgeSeen = fatherBase;
  let lastSonAgeSeen = sonBase;
  let fatherPostureLean = 0.02;
  let sonPostureLean = 0.02;

  const getStageLabel = (age: number) => {
    if (age < 13) return 'Kid';
    if (age < 22) return 'Teen';
    if (age < 55) return 'Adult';
    return 'Senior';
  };

  const emitAndUpdateBars = (yrs: number, dt: number) => {
    const fAgeFloat = Math.max(1, fatherBase + yrs);
    const sAgeFloat = Math.max(1, sonBase + yrs);
    const fAge = Math.round(fAgeFloat);
    const sAge = Math.round(sAgeFloat);
    const fRatio = THREE.MathUtils.clamp(fAgeFloat / MAX_AGE, 0, 1);
    const sRatio = THREE.MathUtils.clamp(sAgeFloat / MAX_AGE, 0, 1);
    const fSegFloat = fRatio * SEG_COUNT;
    const sSegFloat = sRatio * SEG_COUNT;

    for (let i = 0; i < SEG_COUNT; i++) {
      const fPart = THREE.MathUtils.clamp(fSegFloat - i, 0, 1);
      fatherSegs[i].visible = fPart > 0.04;
      fatherSegs[i].scale.x = Math.max(0.05, fPart);
      const sPart = THREE.MathUtils.clamp(sSegFloat - i, 0, 1);
      sonSegs[i].visible = sPart > 0.04;
      sonSegs[i].scale.x = Math.max(0.05, sPart);
    }

    // Crisp rounded pill readout badges anchored cleanly at right end of each track (matches pic!)
    fatherAgeBadge.mesh.position.set(barStartX + BAR_MAX_W + 0.64, fatherBarY, 0.14);
    sonAgeBadge.mesh.position.set(barStartX + BAR_MAX_W + 0.64, sonBarY, 0.14);

    // Move timeline meter knob smoothly every frame
    const kU = THREE.MathUtils.clamp(yrs / 30, -0.15, 1.0);
    const kx = barStartX + kU * railLen;
    meterKnob.position.x = kx;
    knobLine.position.x = kx;

    // Update optional 3D comparison cubes smoothly
    const fh = THREE.MathUtils.clamp(fAgeFloat / 42, 0.25, 1.6);
    const sh = THREE.MathUtils.clamp(sAgeFloat / 42, 0.18, 1.4);
    fCube.scale.y = fh;
    fCube.position.y = fh / 2;
    sCube.scale.y = sh;
    sCube.position.y = sh / 2;

    // Shared Full Kid (4–12) -> Teen Headphones (13–21) -> Adult Mustache (22–54) -> Senior (55–85) lifecycle!
    const applyLifecycle = (
      ageF: number,
      rig: ReturnType<typeof buildCharacterRig>,
      displayScaleRef: number,
      headphones: THREE.Group,
      mustache: THREE.Group,
      mustacheMat: THREE.MeshStandardMaterial,
      hairMats: THREE.MeshStandardMaterial[],
      baseHair: THREE.Color,
      baseAdultScale: number,
    ) => {
      const grow = THREE.MathUtils.clamp((ageF - 4) / 22, 0, 1); // 0 at age 4, 1 at age 26
      const senior = THREE.MathUtils.clamp((ageF - 52) / 26, 0, 1); // 0 at age 52, 1 at age 78+
      const targetS = THREE.MathUtils.lerp(0.68, baseAdultScale, grow) - senior * 0.045;
      const nextScale = displayScaleRef + (targetS - displayScaleRef) * Math.min(1, dt * 6.5);
      rig.root.scale.setScalar(nextScale);

      // Head slims gracefully into adult proportions; shoulders broaden
      const headRatio = THREE.MathUtils.lerp(1.06, 0.88, grow);
      rig.joints.head.scale.setScalar(headRatio);
      rig.joints.spine.scale.set(
        THREE.MathUtils.lerp(0.92, 1.09, grow) - senior * 0.04,
        THREE.MathUtils.lerp(0.96, 1.05, grow) - senior * 0.03,
        THREE.MathUtils.lerp(0.94, 1.04, grow) + senior * 0.03,
      );

      // Sleek over-ear Teen headphones visible cleanly from age 13 to 21!
      const isTeen = ageF >= 12.5 && ageF < 21.5;
      headphones.visible = isTeen;

      // Mustache fades in smoothly starting at Adult (age 22+) right as headphones vanish!
      const mAlpha = THREE.MathUtils.clamp((ageF - 21.5) / 5.5, 0, 1);
      mustache.visible = mAlpha > 0.02;
      mustacheMat.opacity = mAlpha;
      mustacheMat.color.copy(baseHair).lerp(silverHairColor, senior * 0.92);
      for (const hm of hairMats) {
        hm.color.copy(baseHair).lerp(silverHairColor, senior * 0.92);
      }

      return { nextScale, lean: 0.015 + senior * 0.078 };
    };

    const fRes = applyLifecycle(
      fAgeFloat,
      fatherRig,
      fatherDisplayScale,
      fatherHeadphones,
      fatherMustache,
      fatherMustacheMat,
      fatherHairMats,
      fatherBaseHairColor,
      1.06,
    );
    fatherDisplayScale = fRes.nextScale;
    fatherPostureLean = fRes.lean;

    const sRes = applyLifecycle(
      sAgeFloat,
      sonRig,
      sonDisplayScale,
      sonHeadphones,
      sonMustache,
      sonMustacheMat,
      sonHairMats,
      sonBaseHairColor,
      1.02,
    );
    sonDisplayScale = sRes.nextScale;
    sonPostureLean = sRes.lean;

    // Pulse pink floor ring when Father ages up/down
    if (fAge !== lastFatherAgeSeen) {
      lastFatherAgeSeen = fAge;
      fatherGrowthPulse = 1.0;
    }
    if (fatherGrowthPulse > 0.01) {
      fatherGrowthPulse = Math.max(0, fatherGrowthPulse - dt * 1.4);
      const rs = 0.85 + (1 - fatherGrowthPulse) * 0.9;
      fatherGrowthRing.position.x = fatherRig.root.position.x;
      fatherGrowthRing.scale.set(rs, rs, 1);
      (fatherGrowthRing.material as THREE.MeshBasicMaterial).opacity = fatherGrowthPulse * 0.72;
    } else {
      (fatherGrowthRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Pulse growth ring when Son ages up/down
    if (sAge !== lastSonAgeSeen) {
      lastSonAgeSeen = sAge;
      sonGrowthPulse = 1.0;
    }
    if (sonGrowthPulse > 0.01) {
      sonGrowthPulse = Math.max(0, sonGrowthPulse - dt * 1.4);
      const rs = 0.85 + (1 - sonGrowthPulse) * 0.9;
      sonGrowthRing.position.x = sonRig.root.position.x;
      sonGrowthRing.scale.set(rs, rs, 1);
      (sonGrowthRing.material as THREE.MeshBasicMaterial).opacity = sonGrowthPulse * 0.72;
    } else {
      (sonGrowthRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Only redraw canvas text textures when discrete ages or mode change
    const key = `${fAge}-${sAge}-${focusMode}`;
    if (key !== lastRenderedKey) {
      lastRenderedKey = key;
      fatherAgeBadge.update(`${fAge} yrs`);
      sonAgeBadge.update(`${sAge} yrs`);
      fatherTitle.update(`Father (${getStageLabel(fAge)})`, {
        bg: 'rgba(131, 24, 67, 0.94)',
        border: '#fb7185',
        textColor: '#fff1f2',
        fontSize: 28,
      });
      sonTitle.update(`Son (${getStageLabel(sAge)})`, {
        bg: 'rgba(30, 58, 138, 0.94)',
        border: '#60a5fa',
        textColor: '#eff6ff',
        fontSize: 28,
      });

      const ratio = (fAge / sAge).toFixed(2);
      const matched = getMatchedCondition(fAge, sAge);
      ratioBanner.update(
        matched ? `★ ${matched}  (${fAge}:${sAge})` : `Ratio  ${ratio} : 1  (${fAge}:${sAge})`,
        {
          bg: matched ? 'rgba(6, 78, 59, 0.96)' : 'rgba(15, 23, 42, 0.95)',
          border: matched ? '#34d399' : '#38bdf8',
          textColor: matched ? '#d1fae5' : '#e0f2fe',
          fontSize: 36,
        },
      );

      // Apply focus mode visibility (Father & Son pair vs single focus!)
      const showF = focusMode === 'pair' || focusMode === 'father';
      const showS = focusMode === 'pair' || focusMode === 'son';
      fatherRig.root.visible = showF;
      fatherBar.visible = showF;
      fatherTrack.visible = showF;
      fatherTitle.mesh.visible = showF;
      fatherAgeBadge.mesh.visible = showF;
      sonRig.root.visible = showS;
      sonBar.visible = showS;
      sonTrack.visible = showS;
      sonTitle.mesh.visible = showS;
      sonAgeBadge.mesh.visible = showS;

      // Center single character when switched from pair
      fatherRig.root.position.x = focusMode === 'father' ? -2.1 : -2.55;
      sonRig.root.position.x = focusMode === 'son' ? -2.1 : -1.72;
    }
  };

  const emitTelemetry = () => {
    const fAge = Math.max(1, Math.round(fatherBase + targetYears));
    const sAge = Math.max(1, Math.round(sonBase + targetYears));
    onTelemetry({
      fatherBase,
      sonBase,
      yearsOffset: targetYears,
      fatherAge: fAge,
      sonAge: sAge,
      ratioText: `${(fAge / sAge).toFixed(2)} : 1`,
      matchedCondition: getMatchedCondition(fAge, sAge),
    });
  };

  emitAndUpdateBars(0, 0.016);
  emitTelemetry();

  return {
    root,
    setYearsOffset: (years) => {
      targetYears = THREE.MathUtils.clamp(years, -5, 30);
      emitTelemetry();
    },
    setFatherAge: (age) => {
      const clamped = Math.max(4, Math.min(85, age));
      fatherBase = clamped - targetYears;
      emitTelemetry();
    },
    setSonAge: (age) => {
      const clamped = Math.max(4, Math.min(85, age));
      sonBase = clamped - targetYears;
      emitTelemetry();
    },
    setBaseAges: (father, son) => {
      fatherBase = Math.max(4, Math.min(85, father));
      sonBase = Math.max(4, Math.min(85, son));
      emitAndUpdateBars(displayYears, 0.016);
      emitTelemetry();
    },
    setFocusMode: (mode) => {
      focusMode = mode;
      emitAndUpdateBars(displayYears, 0.016);
    },
    setShowComparisonCubes: (show) => {
      cubesGroup.visible = show;
    },
    update: (dt) => {
      elapsed += dt;
      displayYears += (targetYears - displayYears) * Math.min(1, dt * 8);
      emitAndUpdateBars(displayYears, dt);

      // Gentle alive breathing & head nods (both reflect senior posture lean smoothly!)
      const breath = Math.sin(elapsed * 2.0);
      fatherRig.joints.spine.rotation.x = fatherPostureLean + breath * 0.015;
      fatherRig.joints.head.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
      sonRig.joints.spine.rotation.x = sonPostureLean + Math.sin(elapsed * 2.4) * 0.018;
      sonRig.joints.head.rotation.y = Math.sin(elapsed * 0.9 + 1) * 0.12;
      sonRig.joints.shoulderR.rotation.z = 0.16 + Math.sin(elapsed * 1.4) * 0.04;
    },
  };
}
