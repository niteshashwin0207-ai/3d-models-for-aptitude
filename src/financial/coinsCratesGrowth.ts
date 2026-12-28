import * as THREE from 'three';
import {
  CoinDetailResources,
  createCoinDetailResources,
  createDetailedGoldCoin,
} from '../assetSpec/secondaryAssets';
import { createTextBadge, FinancialTextureSet } from './financialTextures';

export interface GoldCoinsController {
  root: THREE.Group;
  setStackCounts: (counts: [number, number, number, number]) => void;
  setSpread: (spread: boolean) => void;
  setShowValue: (show: boolean) => void;
  update: (dt: number) => void;
}

function createRupeeCoinMesh(
  coinRes: CoinDetailResources,
  rupeeFaceMat: THREE.MeshPhysicalMaterial,
  radius: number,
  thickness: number,
  heroDetail = false,
): THREE.Group {
  return createDetailedGoldCoin(coinRes, radius, thickness, {
    heroDetail,
    customFaceMat: rupeeFaceMat,
  });
}

export function buildGoldCoinsModule(textures: FinancialTextureSet): GoldCoinsController {
  const root = new THREE.Group();
  // Reuse exact detailed milled-edge gold coin resources from Asset Spec!
  const coinRes = createCoinDetailResources();
  const rupeeFaceMat = new THREE.MeshPhysicalMaterial({
    color: '#ffcf54',
    map: textures.rupeeFace,
    bumpMap: textures.rupeeBump,
    bumpScale: 0.042,
    metalness: 0.92,
    roughness: 0.21,
    clearcoat: 0.62,
    clearcoatRoughness: 0.12,
  });

  // Sleek gunmetal circular pedestal with glowing cyan-blue rim ring
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    map: textures.brushedSteel,
    metalness: 0.72,
    roughness: 0.34,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.48, 0.22, 60), baseMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.36, 0.032, 12, 64),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.14;
  root.add(glowRing);

  const glowTop = new THREE.Mesh(
    new THREE.RingGeometry(2.02, 2.28, 64),
    new THREE.MeshBasicMaterial({
      color: '#0ea5e9',
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  glowTop.rotation.x = -Math.PI / 2;
  glowTop.position.y = 0.224;
  root.add(glowTop);

  // Foreground tilted hero ₹ coin (full hero milled reeding + inner bead ring & dots!)
  const heroCoin = createRupeeCoinMesh(coinRes, rupeeFaceMat, 0.76, 0.18, true);
  heroCoin.rotation.x = Math.PI / 2 - 0.12;
  heroCoin.rotation.z = -0.18;
  heroCoin.position.set(-0.22, 0.94, 0.92);
  root.add(heroCoin);

  // 4 coin stacks behind (variants: 1, 5, 10, 20 scaled nicely)
  const MAX_COINS = 20;
  const COIN_R = 0.44;
  const COIN_T = 0.092;
  const gatheredX = [-1.26, -0.42, 0.42, 1.26];
  const spreadX = [-1.62, -0.54, 0.54, 1.62];
  // Strictly straight horizontal line alignment for clean stack spacing
  const gatheredZ = [-0.28, -0.28, -0.28, -0.28];
  const spreadZ = [-0.28, -0.28, -0.28, -0.28];

  const stackGroups: THREE.Group[] = [];
  const stackCoins: THREE.Group[][] = [];
  const stackLabels: ReturnType<typeof createTextBadge>[] = [];
  let counts: [number, number, number, number] = [3, 6, 11, 16];
  let targetSpread = false;
  let spreadLerp = 0;
  let showValue = true;

  for (let s = 0; s < 4; s++) {
    const sg = new THREE.Group();
    sg.position.set(gatheredX[s], 0.22, gatheredZ[s]);
    const list: THREE.Group[] = [];
    for (let i = 0; i < MAX_COINS; i++) {
      const c = createRupeeCoinMesh(coinRes, rupeeFaceMat, COIN_R, COIN_T, false);
      c.position.y = COIN_T * 0.5 + i * (COIN_T + 0.004);
      c.rotation.y = 0;
      sg.add(c);
      list.push(c);
    }
    const label = createTextBadge(256, 84, 0.72, 0.24, `₹${counts[s]}`, {
      bg: 'rgba(15,23,42,0.92)',
      border: '#f59e0b',
      textColor: '#fde68a',
      fontSize: 42,
    });
    sg.add(label.mesh);
    stackGroups.push(sg);
    stackCoins.push(list);
    stackLabels.push(label);
    root.add(sg);
  }

  const totalBadge = createTextBadge(380, 96, 1.6, 0.4, '', {
    bg: 'rgba(15,23,42,0.95)',
    border: '#fbbf24',
    textColor: '#fef08a',
    fontSize: 42,
  });
  totalBadge.mesh.position.set(0, 2.48, -0.4);
  root.add(totalBadge.mesh);

  const syncStacks = () => {
    let total = 0;
    for (let s = 0; s < 4; s++) {
      const n = Math.max(0, Math.min(MAX_COINS, counts[s]));
      total += n;
      for (let i = 0; i < MAX_COINS; i++) {
        stackCoins[s][i].visible = i < n;
      }
      stackLabels[s].mesh.visible = showValue;
      stackLabels[s].mesh.position.y = Math.max(0.28, n * (COIN_T + 0.004) + 0.28);
      stackLabels[s].update(`₹${n}`);
    }
    totalBadge.mesh.visible = showValue;
    totalBadge.update(`Total: ₹${total}`);
  };
  syncStacks();

  let elapsed = 0;
  return {
    root,
    setStackCounts: (next) => {
      counts = [...next];
      syncStacks();
    },
    setSpread: (s) => {
      targetSpread = s;
    },
    setShowValue: (show) => {
      showValue = show;
      syncStacks();
    },
    update: (dt) => {
      elapsed += dt;
      // Subtle heroic coin glint sway
      heroCoin.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
      heroCoin.position.y = 0.96 + Math.sin(elapsed * 1.4) * 0.02;

      const tTarget = targetSpread ? 1 : 0;
      spreadLerp += (tTarget - spreadLerp) * Math.min(1, dt * 6);
      for (let s = 0; s < 4; s++) {
        stackGroups[s].position.x = THREE.MathUtils.lerp(gatheredX[s], spreadX[s], spreadLerp);
        stackGroups[s].position.z = THREE.MathUtils.lerp(gatheredZ[s], spreadZ[s], spreadLerp);
      }
    },
  };
}

// ============================================================
// MODULE 2: WOODEN CRATES & SORTING TRAYS
// ============================================================

export interface WoodenCratesController {
  root: THREE.Group;
  setGroupedInTrays: (grouped: boolean) => void;
  setShowLabels: (show: boolean) => void;
  update: (dt: number) => void;
}

function createWoodenCrate(
  size: number,
  textures: FinancialTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#d49a5d',
    map: textures.woodCrate,
    bumpMap: textures.woodCrateBump,
    bumpScale: 0.022,
    roughness: 0.72,
    metalness: 0.02,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#a86428',
    map: textures.woodCrate,
    roughness: 0.68,
    metalness: 0.03,
  });
  const nailMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    metalness: 0.82,
    roughness: 0.34,
  });

  const inner = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.88, size * 0.88, size * 0.88),
    coreMat,
  );
  inner.castShadow = true;
  inner.receiveShadow = true;
  g.add(inner);

  const railT = size * 0.1;
  const railD = size * 0.075;
  const half = size * 0.5 - railT * 0.5;

  // Perimeter frame beams on all 6 faces
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(railT, size, railT),
        frameMat,
      );
      post.position.set(sx * half, 0, sz * half);
      post.castShadow = true;
      g.add(post);
    }
    for (const sy of [-1, 1]) {
      const beamX = new THREE.Mesh(
        new THREE.BoxGeometry(size, railT, railT),
        frameMat,
      );
      beamX.position.set(0, sy * half, sx * half);
      beamX.castShadow = true;
      g.add(beamX);

      const beamZ = new THREE.Mesh(
        new THREE.BoxGeometry(railT, railT, size),
        frameMat,
      );
      beamZ.position.set(sx * half, sy * half, 0);
      beamZ.castShadow = true;
      g.add(beamZ);
    }
  }

  // Diagonal X cross-braces on the 4 vertical faces
  const diagLen = size * 0.94;
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;
    for (const sign of [-1, 1]) {
      const brace = new THREE.Mesh(
        new THREE.BoxGeometry(diagLen, size * 0.095, railD * 0.72),
        frameMat,
      );
      brace.position.set(0, 0, size * 0.455);
      brace.rotation.z = sign * (Math.PI / 4);
      brace.castShadow = true;
      face.add(brace);
    }
    // Corner steel nails/studs
    for (const cx of [-half, half]) {
      for (const cy of [-half, half]) {
        const nail = new THREE.Mesh(
          new THREE.CylinderGeometry(size * 0.022, size * 0.022, railD * 0.9, 8),
          nailMat,
        );
        nail.rotation.x = Math.PI / 2;
        nail.position.set(cx, cy, size * 0.48);
        face.add(nail);
      }
    }
    g.add(face);
  }

  return g;
}

function createOpenTray(color: string, w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  });
  const wallT = 0.065;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, d), mat);
  floor.position.y = wallT / 2;
  floor.receiveShadow = true;
  floor.castShadow = true;
  g.add(floor);

  for (const sz of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), mat);
    side.position.set(0, h / 2, sz * (d / 2 - wallT / 2));
    side.castShadow = true;
    g.add(side);
  }
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d - wallT * 2), mat);
    side.position.set(sx * (w / 2 - wallT / 2), h / 2, 0);
    side.castShadow = true;
    g.add(side);
  }
  return g;
}

export function buildWoodenCratesModule(textures: FinancialTextureSet): WoodenCratesController {
  const root = new THREE.Group();

  // Brushed circular metallic pedestal positioned cleanly behind the sorting trays (front edge z = +1.07)
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.85, 2.02, 0.24, 56),
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      map: textures.brushedSteel,
      metalness: 0.8,
      roughness: 0.28,
    }),
  );
  plinth.position.set(0.0, 0.12, -0.95);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  const rimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.93, 0.028, 10, 64),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.set(0.0, 0.14, -0.95);
  root.add(rimGlow);

  // 3 Wooden Crates resting flush on pedestal top (y = 0.24) with zero overlap
  const bigCrate = createWoodenCrate(1.38, textures);
  bigCrate.position.set(-0.68, 0.24 + 0.69, -1.05);
  bigCrate.rotation.y = 0.26;
  root.add(bigCrate);

  const medCrate = createWoodenCrate(0.92, textures);
  const smallCrate = createWoodenCrate(0.68, textures);
  root.add(medCrate, smallCrate);

  // 3 Colored sorting trays resting flush on the floor (y = 0.0), cleanly separated from the pedestal!
  // Pedestal front edge z = +1.07; tray back edge z = 2.06 - 0.43 = +1.63 (0.56-unit open floor gap)
  const trays = [
    { mesh: createOpenTray('#f59e0b', 1.12, 0.28, 0.86), x: -1.42, z: 2.06, name: 'A' },
    { mesh: createOpenTray('#2563eb', 1.12, 0.28, 0.86), x: 0.0, z: 2.06, name: 'B' },
    { mesh: createOpenTray('#10b981', 1.12, 0.28, 0.86), x: 1.42, z: 2.06, name: 'C' },
  ];
  for (const t of trays) {
    t.mesh.position.set(t.x, 0.0, t.z);
    root.add(t.mesh);
  }

  // Labels aligned with separated pedestal & trays
  const labels = [
    { badge: createTextBadge(220, 76, 0.72, 0.24, 'Crate L', { border: '#d97706', textColor: '#fef3c7' }), pos: new THREE.Vector3(-0.68, 1.9, -1.05) },
    { badge: createTextBadge(220, 76, 0.68, 0.22, 'Tray A', { border: '#f59e0b', textColor: '#fef3c7' }), pos: new THREE.Vector3(-1.42, 0.56, 2.06) },
    { badge: createTextBadge(220, 76, 0.68, 0.22, 'Tray B', { border: '#3b82f6', textColor: '#dbeafe' }), pos: new THREE.Vector3(0.0, 0.56, 2.06) },
    { badge: createTextBadge(220, 76, 0.68, 0.22, 'Tray C', { border: '#10b981', textColor: '#d1fae5' }), pos: new THREE.Vector3(1.42, 0.56, 2.06) },
  ];
  for (const l of labels) {
    l.badge.mesh.position.copy(l.pos);
    l.badge.mesh.visible = true;
    root.add(l.badge.mesh);
  }

  const TRAY_FLOOR_TOP = 0.065;
  const MED_START = new THREE.Vector3(0.86, 0.24 + 0.46, -0.98);
  const MED_END = new THREE.Vector3(0.0, TRAY_FLOOR_TOP + (0.92 * 0.68) * 0.5, 2.06);
  const SMALL_START = new THREE.Vector3(0.12, 0.24 + 0.34, -0.1);
  const SMALL_END = new THREE.Vector3(1.42, TRAY_FLOOR_TOP + (0.68 * 0.78) * 0.5, 2.06);

  let grouped = false;
  let progress = 0;

  // Parabolic lift clearing pedestal edge & tray rims + damped landing bounce physics
  const evalCrateMotion = (t: number, arcPeak: number) => {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    // Horizontal smoothstep
    const horiz = c * c * (3 - 2 * c);
    // High parabolic vault peaking mid-flight so crate clears tray rims cleanly
    const vault = Math.sin(c * Math.PI) * arcPeak;
    // Subtle damped landing bounce strictly above floor near t=1 (when dropping into tray) or t=0 (pedestal)
    let bounce = 0;
    if (c > 0.84 && c < 1.0) {
      const b = (c - 0.84) / 0.16;
      bounce = Math.abs(Math.sin(b * Math.PI * 2)) * 0.06 * (1 - b);
    } else if (c > 0.0 && c < 0.16) {
      const b = 1 - c / 0.16;
      bounce = Math.abs(Math.sin(b * Math.PI * 2)) * 0.05 * (1 - b);
    }
    return { horiz, verticalLift: vault + bounce, tilt: Math.sin(c * Math.PI * 2) * 0.14 };
  };

  return {
    root,
    setGroupedInTrays: (g) => {
      grouped = g;
    },
    setShowLabels: (show) => {
      for (const l of labels) l.badge.mesh.visible = show;
    },
    update: (dt) => {
      const target = grouped ? 1 : 0;
      const step = dt * 1.15;
      if (progress < target) progress = Math.min(target, progress + step);
      else if (progress > target) progress = Math.max(target, progress - step);

      const mMotion = evalCrateMotion(progress, 1.18);
      medCrate.position.set(
        THREE.MathUtils.lerp(MED_START.x, MED_END.x, mMotion.horiz),
        THREE.MathUtils.lerp(MED_START.y, MED_END.y, mMotion.horiz) + mMotion.verticalLift,
        THREE.MathUtils.lerp(MED_START.z, MED_END.z, mMotion.horiz),
      );
      medCrate.rotation.y = THREE.MathUtils.lerp(-0.24, 0.0, mMotion.horiz);
      medCrate.rotation.x = mMotion.tilt;
      medCrate.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.68, mMotion.horiz));

      // Slightly staggered timing so crates move independently with clear physics separation
      const smallProg = THREE.MathUtils.clamp((progress - 0.12) / 0.88, 0, 1);
      const sMotion = evalCrateMotion(smallProg, 1.05);
      smallCrate.position.set(
        THREE.MathUtils.lerp(SMALL_START.x, SMALL_END.x, sMotion.horiz),
        THREE.MathUtils.lerp(SMALL_START.y, SMALL_END.y, sMotion.horiz) + sMotion.verticalLift,
        THREE.MathUtils.lerp(SMALL_START.z, SMALL_END.z, sMotion.horiz),
      );
      smallCrate.rotation.y = THREE.MathUtils.lerp(0.42, 0.0, sMotion.horiz);
      smallCrate.rotation.z = -sMotion.tilt * 0.8;
      smallCrate.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.78, sMotion.horiz));
    },
  };
}

// ============================================================
// MODULE 3: GROWTH / PROFIT & LOSS BARS
// ============================================================

export type GrowthEasingMode = 'bounce' | 'smooth' | 'step' | 'instant';

export interface GrowthLossController {
  root: THREE.Group;
  triggerGrowthAnim: () => void;
  triggerDeclineAnim: () => void;
  triggerBarAnim: (side: 'growth' | 'decline', idx: number) => void;
  setBarConfig: (side: 'growth' | 'decline', idx: number, value: number, pct?: number) => void;
  setMaxScale: (maxVal: number) => void;
  setSpeed: (speed: number) => void;
  setEasing: (mode: GrowthEasingMode) => void;
  setCompareMode: (compare: boolean) => void;
  setShowPercent: (show: boolean) => void;
  resetDefaults: () => void;
  update: (dt: number) => void;
}

function makeCurvedGlowArrow(
  points: THREE.Vector3[],
  color: string,
  tipDir: THREE.Vector3,
): { group: THREE.Group; setProgress: (p: number) => void } {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeMat = new THREE.MeshBasicMaterial({ color });
  const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.068, 12, false);
  const totalTubeIdx = tubeGeo.index ? tubeGeo.index.count : 0;
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  g.add(tube);

  const glowGeo = new THREE.TubeGeometry(curve, 36, 0.13, 10, false);
  const totalGlowIdx = glowGeo.index ? glowGeo.index.count : 0;
  const glow = new THREE.Mesh(
    glowGeo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  g.add(glow);

  const tip = points[points.length - 1];
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 16), tubeMat);
  cone.position.copy(tip);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tipDir.clone().normalize());
  g.add(cone);

  const setProgress = (p: number) => {
    const clamped = THREE.MathUtils.clamp(p, 0, 1);
    const drawCount = Math.floor((totalTubeIdx * clamped) / 3) * 3;
    tubeGeo.setDrawRange(0, drawCount);
    glowGeo.setDrawRange(0, Math.floor((totalGlowIdx * clamped) / 3) * 3);
    const tipScale = THREE.MathUtils.clamp((clamped - 0.82) / 0.18, 0, 1);
    cone.visible = tipScale > 0.02;
    cone.scale.setScalar(tipScale);
  };
  setProgress(1);

  return { group: g, setProgress };
}

export function buildGrowthLossModule(textures: FinancialTextureSet): GrowthLossController {
  const root = new THREE.Group();

  // Dual sleek dark beveled glass platforms with luminous borders
  const makePlatform = (x: number, accentHex: string) => {
    const plat = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.16, 1.38),
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        map: textures.brushedSteel,
        metalness: 0.72,
        roughness: 0.32,
      }),
    );
    deck.position.y = 0.08;
    deck.receiveShadow = true;
    deck.castShadow = true;
    plat.add(deck);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.94, 0.045, 1.46),
      new THREE.MeshBasicMaterial({ color: accentHex }),
    );
    frame.position.y = 0.045;
    plat.add(frame);

    plat.position.x = x;
    return plat;
  };

  root.add(makePlatform(-1.62, '#0ea5e9'));
  root.add(makePlatform(1.62, '#3b82f6'));

  // Growth bars (4 emerald/teal steps)
  const gColors = ['#10b981', '#059669', '#15803d', '#0d9488'];
  const gTargets = [0.72, 1.18, 1.66, 2.24];
  const gPcts = ['+12%', '+28%', '+46%', '+68%'];

  // Decline bars (4 crimson/red steps)
  const dColors = ['#ef4444', '#dc2626', '#ef4444', '#b91c1c'];
  const dTargets = [1.96, 1.5, 1.04, 0.58];
  const dPcts = ['0%', '-23%', '-47%', '-70%'];

  const gPctVals = [12, 28, 46, 68];
  const dPctVals = [0, -23, -47, -70];
  const growthBars: THREE.Mesh[] = [];
  const declineBars: THREE.Mesh[] = [];
  const growthCaps: THREE.Mesh[] = [];
  const declineCaps: THREE.Mesh[] = [];
  const growthBadges: ReturnType<typeof createTextBadge>[] = [];
  const declineBadges: ReturnType<typeof createTextBadge>[] = [];
  const capGeo = new THREE.BoxGeometry(0.51, 0.055, 0.51);
  const lastGPct = [-999, -999, -999, -999];
  const lastDPct = [-999, -999, -999, -999];

  for (let i = 0; i < 4; i++) {
    const xG = -2.62 + i * 0.66;
    const gMat = new THREE.MeshPhysicalMaterial({
      color: gColors[i],
      emissive: gColors[i],
      emissiveIntensity: 0.16,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    });
    const gb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1, 0.48), gMat);
    gb.position.set(xG, 0.16 + gTargets[i] / 2, 0);
    gb.scale.y = gTargets[i];
    gb.castShadow = true;
    gb.receiveShadow = true;
    growthBars.push(gb);
    root.add(gb);

    const gCap = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: '#6ee7b7' }));
    gCap.position.set(xG, 0.16 + gTargets[i], 0);
    growthCaps.push(gCap);
    root.add(gCap);

    const gBadge = createTextBadge(180, 68, 0.58, 0.22, gPcts[i], {
      bg: 'rgba(6, 78, 59, 0.94)',
      border: '#34d399',
      textColor: '#d1fae5',
      fontSize: 34,
    });
    gBadge.mesh.position.set(xG, 0.16 + gTargets[i] + 0.24, 0.3);
    growthBadges.push(gBadge);
    root.add(gBadge.mesh);

    const xD = 0.62 + i * 0.66;
    const dMat = new THREE.MeshPhysicalMaterial({
      color: dColors[i],
      emissive: dColors[i],
      emissiveIntensity: 0.16,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    });
    const db = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1, 0.48), dMat);
    db.position.set(xD, 0.16 + dTargets[i] / 2, 0);
    db.scale.y = dTargets[i];
    db.castShadow = true;
    db.receiveShadow = true;
    declineBars.push(db);
    root.add(db);

    const dCap = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: '#fca5a5' }));
    dCap.position.set(xD, 0.16 + dTargets[i], 0);
    declineCaps.push(dCap);
    root.add(dCap);

    const dBadge = createTextBadge(180, 68, 0.58, 0.22, dPcts[i], {
      bg: 'rgba(127, 29, 29, 0.94)',
      border: '#f87171',
      textColor: '#fee2e2',
      fontSize: 34,
    });
    dBadge.mesh.position.set(xD, 0.16 + dTargets[i] + 0.24, 0.3);
    declineBadges.push(dBadge);
    root.add(dBadge.mesh);
  }

  // Luminous progressive-drawing curved upward & downward arrows
  // Pulled cleanly FORWARD in Z (z = 0.56 > bar front face 0.24) so traces NEVER clip or overlap bars!
  const upArrow = makeCurvedGlowArrow(
    [
      new THREE.Vector3(-2.62, 1.48, 0.58),
      new THREE.Vector3(-1.75, 1.98, 0.58),
      new THREE.Vector3(-0.78, 2.86, 0.58),
    ],
    '#34d399',
    new THREE.Vector3(0.75, 0.85, 0),
  );
  root.add(upArrow.group);

  const downArrow = makeCurvedGlowArrow(
    [
      new THREE.Vector3(0.68, 2.68, 0.58),
      new THREE.Vector3(1.65, 2.28, 0.58),
      new THREE.Vector3(2.58, 1.48, 0.58),
    ],
    '#f87171',
    new THREE.Vector3(0.75, -0.82, 0),
  );
  root.add(downArrow.group);

  const defaultGValues = [72, 118, 166, 224];
  const defaultDValues = [196, 150, 104, 58];
  const defaultGPcts = [12, 28, 46, 68];
  const defaultDPcts = [0, -23, -47, -70];
  let gValues = [...defaultGValues];
  let dValues = [...defaultDValues];
  let maxScale = 240;
  let animSpeed = 1.0;
  let easingMode: GrowthEasingMode = 'bounce';

  let gBarProg = [1, 1, 1, 1];
  let dBarProg = [1, 1, 1, 1];
  let growthArrowProg = 1;
  let declineArrowProg = 1;
  let compareMode = false;
  let showPercent = true;
  let elapsed = 0;

  // Individual selectable easing curves
  const evalEase = (t: number) => {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    if (easingMode === 'instant') return 1;
    if (easingMode === 'step') return Math.ceil(c * 5) / 5;
    if (easingMode === 'smooth') return 1 - Math.pow(1 - c, 3);
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
  };

  return {
    root,
    triggerGrowthAnim: () => {
      gBarProg = [-0.0, -0.18, -0.36, -0.54];
      growthArrowProg = 0;
    },
    triggerDeclineAnim: () => {
      dBarProg = [-0.0, -0.18, -0.36, -0.54];
      declineArrowProg = 0;
    },
    triggerBarAnim: (side, idx) => {
      const i = Math.max(0, Math.min(3, idx));
      if (side === 'growth') gBarProg[i] = 0;
      else dBarProg[i] = 0;
    },
    setBarConfig: (side, idx, value, pct) => {
      const i = Math.max(0, Math.min(3, idx));
      const clampedVal = Math.max(5, value);
      if (side === 'growth') {
        gValues[i] = clampedVal;
        if (pct !== undefined) gPctVals[i] = pct;
        gBarProg[i] = 0.05;
        lastGPct[i] = -999;
      } else {
        dValues[i] = clampedVal;
        if (pct !== undefined) dPctVals[i] = pct;
        dBarProg[i] = 0.05;
        lastDPct[i] = -999;
      }
    },
    setMaxScale: (maxVal) => {
      maxScale = Math.max(50, Math.min(10000, maxVal || 240));
    },
    setSpeed: (s) => {
      animSpeed = THREE.MathUtils.clamp(s, 0.2, 4.0);
    },
    setEasing: (mode) => {
      easingMode = mode;
    },
    setCompareMode: (c) => {
      compareMode = c;
    },
    setShowPercent: (show) => {
      showPercent = show;
      for (const b of growthBadges) b.mesh.visible = show;
      for (const b of declineBadges) b.mesh.visible = show;
    },
    resetDefaults: () => {
      gValues = [...defaultGValues];
      dValues = [...defaultDValues];
      for (let i = 0; i < 4; i++) {
        gPctVals[i] = defaultGPcts[i];
        dPctVals[i] = defaultDPcts[i];
        lastGPct[i] = -999;
        lastDPct[i] = -999;
      }
      maxScale = 240;
      animSpeed = 1.0;
      easingMode = 'bounce';
      gBarProg = [0, -0.15, -0.3, -0.45];
      dBarProg = [0, -0.15, -0.3, -0.45];
      growthArrowProg = 0;
      declineArrowProg = 0;
    },
    update: (dt) => {
      elapsed += dt;
      const step = dt * 1.1 * animSpeed;
      if (growthArrowProg < 1) growthArrowProg = Math.min(1, growthArrowProg + dt * 0.72 * animSpeed);
      if (declineArrowProg < 1) declineArrowProg = Math.min(1, declineArrowProg + dt * 0.72 * animSpeed);

      for (let i = 0; i < 4; i++) {
        if (gBarProg[i] < 1) gBarProg[i] = Math.min(1, gBarProg[i] + step);
        const gLocal = THREE.MathUtils.clamp(gBarProg[i], 0.04, 1);
        const gEase = gBarProg[i] < 1 ? Math.max(0.04, evalEase(gLocal)) : 1;
        const gNorm = compareMode
          ? [0.5, 0.5, 0.84, 0.84][i]
          : THREE.MathUtils.clamp(gValues[i] / maxScale, 0.06, 1.08);
        const gh = gNorm * 2.4 * gEase;
        growthBars[i].scale.y = gh;
        growthBars[i].position.y = 0.16 + gh / 2;
        growthCaps[i].position.y = 0.16 + gh;
        growthBadges[i].mesh.position.set(growthBars[i].position.x, 0.16 + gh + 0.24, 0.34);
        growthBadges[i].mesh.visible = showPercent;
        const gVal = Math.round(gPctVals[i] * THREE.MathUtils.clamp(gLocal, 0, 1));
        if (gVal !== lastGPct[i]) {
          lastGPct[i] = gVal;
          growthBadges[i].update(gVal >= 0 ? `+${gVal}%` : `${gVal}%`);
        }

        if (dBarProg[i] < 1) dBarProg[i] = Math.min(1, dBarProg[i] + step);
        const dLocal = THREE.MathUtils.clamp(dBarProg[i], 0.04, 1);
        const dEase = dBarProg[i] < 1 ? Math.max(0.04, evalEase(dLocal)) : 1;
        const dNorm = compareMode
          ? [0.84, 0.84, 0.42, 0.42][i]
          : THREE.MathUtils.clamp(dValues[i] / maxScale, 0.06, 1.08);
        const dh = dNorm * 2.4 * dEase;
        declineBars[i].scale.y = dh;
        declineBars[i].position.y = 0.16 + dh / 2;
        declineCaps[i].position.y = 0.16 + dh;
        declineBadges[i].mesh.position.set(declineBars[i].position.x, 0.16 + dh + 0.24, 0.34);
        declineBadges[i].mesh.visible = showPercent;
        const dVal = Math.round(dPctVals[i] * THREE.MathUtils.clamp(dLocal, 0, 1));
        if (dVal !== lastDPct[i]) {
          lastDPct[i] = dVal;
          declineBadges[i].update(dVal === 0 ? '0%' : `${dVal > 0 ? '+' : ''}${dVal}%`);
        }
      }

      // Progressive drawing arrow animation synced to wave progress
      upArrow.setProgress(THREE.MathUtils.clamp((growthArrowProg - 0.12) / 0.82, 0, 1));
      downArrow.setProgress(THREE.MathUtils.clamp((declineArrowProg - 0.12) / 0.82, 0, 1));

      // Gentle alive arrow float once drawn
      upArrow.group.position.y = Math.sin(elapsed * 2.2) * 0.045;
      downArrow.group.position.y = Math.cos(elapsed * 2.2) * 0.045;
    },
  };
}
