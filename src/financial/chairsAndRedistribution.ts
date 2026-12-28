import * as THREE from 'three';
import {
  applyDefaultPropVisibility,
  buildCharacterRig,
  CharacterRig,
} from '../scene/characterEngine';
import { ProceduralTextureSet } from '../scene/textures';
import { CharacterConfig, DEFAULT_CHARACTERS } from '../types/character';
import { RedistributionTelemetry } from '../types/financial';
import { createTextBadge, FinancialTextureSet } from './financialTextures';

// ============================================================
// MODULE 5: CHAIRS & SELECTION (ARRANGEMENT / COMBINATIONS)
// ============================================================

export interface ChairsController {
  root: THREE.Group;
  setSeatedCount: (count: number) => void;
  setSelectK: (k: number) => void;
  setHighlightGroups: (on: boolean) => void;
  rearrangeOrder: () => void;
  update: (dt: number) => void;
}

function createWoodenChair(textures: FinancialTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshPhysicalMaterial({
    color: '#c47221',
    map: textures.woodChair,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.56,
    clearcoatRoughness: 0.18,
  });
  const darkWoodMat = new THREE.MeshPhysicalMaterial({
    color: '#92400e',
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.44,
  });

  // Ergonomically matched wooden seat (local top y = 0.212, depth z: -0.27..+0.11)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.064, 0.38), woodMat);
  seat.position.set(0, 0.18, -0.08);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  // Subtle rounded front bullnose edge on seat cushion
  const bullnose = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.64, 12), woodMat);
  bullnose.rotation.z = Math.PI / 2;
  bullnose.position.set(0, 0.18, 0.11);
  g.add(bullnose);

  // Slightly reclined backrest framing torso neatly (front face z ≈ -0.24)
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.065), woodMat);
  back.position.set(0, 0.5, -0.255);
  back.rotation.x = -0.08;
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  // Rounded top backrest crest bar
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12), woodMat);
  crest.rotation.z = Math.PI / 2;
  crest.position.set(0, 0.785, -0.28);
  g.add(crest);

  // 4 Sturdy vertical wooden legs reaching cleanly to stage y = 0
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const legZ = sz < 0 ? -0.23 : 0.07;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.18, 0.062), darkWoodMat);
      leg.position.set(sx * 0.255, 0.09, legZ);
      leg.castShadow = true;
      g.add(leg);
    }
    // Horizontal side stretcher bar joining front & rear legs
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.04, 0.3), darkWoodMat);
    stretcher.position.set(sx * 0.255, 0.085, -0.08);
    g.add(stretcher);

    // Side backrest support posts
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.62, 0.06), darkWoodMat);
    post.position.set(sx * 0.285, 0.49, -0.25);
    post.rotation.x = -0.08;
    post.castShadow = true;
    g.add(post);
  }
  return g;
}

function buildChairKidConfig(
  id: string,
  shirt: string,
  pants: string,
  hair: string,
  scale = 1.04,
): CharacterConfig {
  const base = DEFAULT_CHARACTERS.find((c) => c.id === 'son') ?? DEFAULT_CHARACTERS[0];
  return {
    ...base,
    id,
    name: id,
    scale,
    outfit: 'hoodie',
    primaryColor: shirt,
    secondaryColor: shirt,
    pantsColor: pants,
    hairColor: hair,
    hasBackpack: false,
    hasHardHat: false,
    hasGlasses: false,
    hasHeadset: false,
    hasMustache: false,
    handProp: 'none',
    action: 'sit',
  };
}

export function buildChairsModule(
  textures: FinancialTextureSet,
  charTextures: ProceduralTextureSet,
): ChairsController {
  const root = new THREE.Group();

  // Sleek light-slate beveled stage plinth matching reference picture
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.16, 2.15),
    new THREE.MeshStandardMaterial({
      color: '#475569',
      map: textures.brushedSteel,
      metalness: 0.45,
      roughness: 0.34,
    }),
  );
  stage.position.y = 0.08;
  stage.receiveShadow = true;
  stage.castShadow = true;
  root.add(stage);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(6.68, 0.036, 2.22),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  trim.position.y = 0.04;
  root.add(trim);

  const chairXs = [-2.28, -1.14, 0.0, 1.14, 2.28];
  const chairs: THREE.Group[] = [];
  const spotRings: THREE.Mesh[] = [];
  const groupRings: THREE.Mesh[] = [];
  const groupColors = ['#10b981', '#10b981', '#06b6d4', '#a855f7', '#a855f7'];

  for (let i = 0; i < 5; i++) {
    const ch = createWoodenChair(textures);
    ch.position.set(chairXs[i], 0.16, 0.0);
    root.add(ch);
    chairs.push(ch);

    const spot = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 36),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(chairXs[i], 0.168, 0.04);
    spot.visible = false;
    root.add(spot);
    spotRings.push(spot);

    const gr = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.62, 36),
      new THREE.MeshBasicMaterial({
        color: groupColors[i],
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    gr.rotation.x = -Math.PI / 2;
    gr.position.set(chairXs[i], 0.166, 0.04);
    gr.visible = false;
    root.add(gr);
    groupRings.push(gr);
  }

  // 5 reusable stylized seated characters (green & purple first matching reference image!)
  const kidConfigs = [
    buildChairKidConfig('chair-kid-green', '#16a34a', '#1e293b', '#3b2416', 1.04),
    buildChairKidConfig('chair-kid-purple', '#7c3aed', '#64748b', '#4a2e1b', 1.04),
    buildChairKidConfig('chair-kid-blue', '#2563eb', '#334155', '#271a12', 1.04),
    buildChairKidConfig('chair-kid-red', '#e11d48', '#1e293b', '#3b2416', 1.04),
    buildChairKidConfig('chair-kid-teal', '#0891b2', '#334155', '#1b1411', 1.04),
  ];

  // Exact leg-contact math (from characterEngine.ts):
  //   hip.y = pelvis.y - 0.05, thigh = 0.23, shin = 0.22, soleBottom = -0.062
  //   At scale 1.04 & pelvis.y = 0.332 -> soleBottom = 0.000 (flush on stage y=0.16!)
  //   thighBottom = 0.198 -> rests cleanly on chair seat top y=0.212
  //   hipZ = -0.03 -> kneeZ = +0.209 -> shin back = +0.124 (clears seat front +0.11 cleanly!)
  const kids: { rig: CharacterRig; slot: number; targetX: number; currentX: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const rig = buildCharacterRig(kidConfigs[i], charTextures);
    applyDefaultPropVisibility(rig, 'none');
    rig.contactShadow.visible = false;
    rig.selectionRing.visible = false;
    rig.root.position.set(chairXs[i], 0.16, -0.03);
    rig.joints.pelvis.position.y = 0.332;
    rig.joints.hipL.rotation.set(-Math.PI / 2, 0, -0.04);
    rig.joints.kneeL.rotation.set(Math.PI / 2, 0, 0);
    rig.joints.ankleL.rotation.set(0, 0, 0);
    rig.joints.hipR.rotation.set(-Math.PI / 2, 0, 0.04);
    rig.joints.kneeR.rotation.set(Math.PI / 2, 0, 0);
    rig.joints.ankleR.rotation.set(0, 0, 0);
    // Arms bent cleanly forward so hands rest gently right above thighs/knees
    rig.joints.shoulderL.rotation.set(-0.42, 0.1, -0.14);
    rig.joints.elbowL.rotation.set(-0.62, 0, 0);
    rig.joints.shoulderR.rotation.set(-0.42, -0.1, 0.14);
    rig.joints.elbowR.rotation.set(-0.62, 0, 0);
    rig.root.visible = i < 2; // Default matches spec sheet (first 2 seated, 3 empty!)
    root.add(rig.root);
    kids.push({ rig, slot: i, targetX: chairXs[i], currentX: chairXs[i] });
  }

  let seatedCount = 2;
  let selectK = 2;
  let highlightGroups = false;
  let elapsed = 0;

  const syncVisuals = () => {
    for (let i = 0; i < 5; i++) {
      kids[i].rig.root.visible = i < seatedCount;
      spotRings[i].visible = i < selectK;
      groupRings[i].visible = highlightGroups;
    }
  };
  syncVisuals();

  return {
    root,
    setSeatedCount: (c) => {
      seatedCount = Math.max(0, Math.min(5, c));
      syncVisuals();
    },
    setSelectK: (k) => {
      selectK = Math.max(0, Math.min(5, k));
      syncVisuals();
    },
    setHighlightGroups: (on) => {
      highlightGroups = on;
      syncVisuals();
    },
    rearrangeOrder: () => {
      // Rotate slots cleanly among all seated kids
      const order = kids.map((k) => k.slot);
      const active = order.slice(0, Math.max(2, seatedCount));
      const shifted = [active[active.length - 1], ...active.slice(0, active.length - 1)];
      for (let i = 0; i < shifted.length; i++) {
        kids[i].slot = shifted[i];
        kids[i].targetX = chairXs[shifted[i]];
      }
    },
    update: (dt) => {
      elapsed += dt;
      for (let i = 0; i < kids.length; i++) {
        const k = kids[i];
        k.currentX += (k.targetX - k.currentX) * Math.min(1, dt * 6);
        k.rig.root.position.x = k.currentX;
        const hop = Math.abs(k.targetX - k.currentX) * 0.45;
        k.rig.root.position.y = 0.16 + hop;
        if (k.rig.root.visible) {
          const j = k.rig.joints;
          const b = Math.sin(elapsed * 2.0 + i * 1.1);
          j.spine.rotation.x = 0.04 + b * 0.018;
          j.head.rotation.y = Math.sin(elapsed * 0.7 + i * 1.5) * 0.14;
          j.head.rotation.z = Math.sin(elapsed * 0.55 + i) * 0.03;
          // Keep both calves crisp vertical (90 deg) with shoes planted flat on stage floor
          j.kneeL.rotation.x = Math.PI / 2;
          j.kneeR.rotation.x = Math.PI / 2;
          j.ankleL.rotation.x = 0;
          j.ankleR.rotation.x = 0;
        }
      }
    },
  };
}

// ============================================================
// MODULE 6: REDISTRIBUTION / AVERAGES (VALUE TOWERS)
// ============================================================

export interface RedistributionController {
  root: THREE.Group;
  setValueAt: (index: number, delta: number) => void;
  setHighlightMode: (mode: 'none' | 'above-below') => void;
  animateRedistribution: () => void;
  resetDefaults: () => void;
  update: (dt: number) => void;
}

interface FlyingBlock {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  progress: number;
  duration: number;
  fromIdx: number;
  toIdx: number;
}

export function buildRedistributionModule(
  textures: FinancialTextureSet,
  onTelemetry: (t: RedistributionTelemetry) => void,
): RedistributionController {
  const root = new THREE.Group();

  // Sleek metallic rounded plinth with glowing indigo/cyan LED base strip
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.18, 1.92),
    new THREE.MeshStandardMaterial({
      color: '#334155',
      map: textures.brushedSteel,
      metalness: 0.78,
      roughness: 0.28,
    }),
  );
  plinth.position.set(-0.2, 0.09, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(6.46, 0.035, 1.98),
    new THREE.MeshBasicMaterial({ color: '#6366f1' }),
  );
  ledStrip.position.set(-0.2, 0.04, 0);
  root.add(ledStrip);

  const TOWER_COUNT = 5;
  const MAX_UNITS = 26;
  const UNIT_H = 0.105; // crisp segmented brick/cube feel!
  const TOWER_W = 0.82;
  const TOWER_D = 0.78;
  const BASE_Y = 0.18;
  const towerXs = [-2.55, -1.35, -0.15, 1.05, 2.25];

  const defaultValues = [20, 18, 16, 12, 14];
  let values = [...defaultValues];
  let highlightMode: 'none' | 'above-below' = 'none';

  // Discrete chamfered cube block geometry so every unit looks tactile & solid!
  const blockGeo = new THREE.BoxGeometry(TOWER_W, UNIT_H - 0.012, TOWER_D);
  const blockMatsDefault = [
    new THREE.MeshPhysicalMaterial({ color: '#4f46e5', emissive: '#312e81', emissiveIntensity: 0.16, roughness: 0.2, metalness: 0.1, clearcoat: 0.88, clearcoatRoughness: 0.1 }),
    new THREE.MeshPhysicalMaterial({ color: '#5b4cf0', emissive: '#3730a3', emissiveIntensity: 0.16, roughness: 0.2, metalness: 0.1, clearcoat: 0.88, clearcoatRoughness: 0.1 }),
  ];
  const aboveMat = new THREE.MeshPhysicalMaterial({ color: '#a855f7', emissive: '#6b21a8', emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.1, clearcoat: 0.9 });
  const belowMat = new THREE.MeshPhysicalMaterial({ color: '#38bdf8', emissive: '#0369a1', emissiveIntensity: 0.26, roughness: 0.18, metalness: 0.1, clearcoat: 0.9 });
  const equalMat = new THREE.MeshPhysicalMaterial({ color: '#10b981', emissive: '#047857', emissiveIntensity: 0.22, roughness: 0.2, metalness: 0.1, clearcoat: 0.88 });

  const towerBlocks: THREE.Mesh[][] = [];
  const towerLabels: ReturnType<typeof createTextBadge>[] = [];

  for (let i = 0; i < TOWER_COUNT; i++) {
    const blocks: THREE.Mesh[] = [];
    for (let u = 0; u < MAX_UNITS; u++) {
      const m = new THREE.Mesh(blockGeo, blockMatsDefault[u % 2]);
      m.position.set(towerXs[i], BASE_Y + UNIT_H * 0.5 + u * UNIT_H, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      root.add(m);
      blocks.push(m);
    }
    towerBlocks.push(blocks);

    const lbl = createTextBadge(160, 82, 0.62, 0.3, String(values[i]), {
      bg: 'rgba(15, 23, 42, 0.86)',
      border: '#a5b4fc',
      textColor: '#ffffff',
      fontSize: 48,
    });
    lbl.mesh.position.set(towerXs[i], BASE_Y + 0.8, TOWER_D * 0.5 + 0.06);
    root.add(lbl.mesh);
    towerLabels.push(lbl);
  }

  // Luminous Emerald Mean Line Laser Beam + End Glow Caps
  const meanLineMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
  const meanLine = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.045, 0.06), meanLineMat);
  meanLine.position.set(-0.15, BASE_Y + 16 * UNIT_H, TOWER_D * 0.5 + 0.12);
  root.add(meanLine);

  const meanGlow = new THREE.Mesh(
    new THREE.BoxGeometry(6.18, 0.12, 0.02),
    new THREE.MeshBasicMaterial({
      color: '#34d399',
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  meanGlow.position.copy(meanLine.position);
  root.add(meanGlow);

  // Floating crisp "Mean = 16" Digital Readout Sign on right
  const meanSign = createTextBadge(300, 118, 1.18, 0.46, 'Mean = 16', {
    bg: 'rgba(6, 78, 59, 0.96)',
    border: '#34d399',
    textColor: '#d1fae5',
    fontSize: 46,
  });
  meanSign.mesh.position.set(3.48, BASE_Y + 16 * UNIT_H, TOWER_D * 0.5 + 0.14);
  root.add(meanSign.mesh);

  const getMean = () => values.reduce((a, b) => a + b, 0) / TOWER_COUNT;

  const flying: FlyingBlock[] = [];
  let redistQueue: { fromIdx: number; toIdx: number }[] = [];
  let spawnCooldown = 0;

  const emit = () => {
    onTelemetry({
      values: [...values],
      mean: Number(getMean().toFixed(1)),
      isAnimating: flying.length > 0 || redistQueue.length > 0,
      highlightMode,
    });
  };

  const syncTowers = () => {
    const mean = getMean();
    const meanY = BASE_Y + mean * UNIT_H;
    meanLine.position.y = meanY;
    meanGlow.position.y = meanY;
    meanSign.mesh.position.y = meanY;
    meanSign.update(`Mean = ${Number.isInteger(mean) ? mean : mean.toFixed(1)}`);

    for (let i = 0; i < TOWER_COUNT; i++) {
      const v = values[i];
      for (let u = 0; u < MAX_UNITS; u++) {
        const blk = towerBlocks[i][u];
        blk.visible = u < v;
        if (highlightMode === 'above-below') {
          if (v > mean + 0.01) blk.material = u >= Math.floor(mean) ? aboveMat : blockMatsDefault[u % 2];
          else if (v < mean - 0.01) blk.material = belowMat;
          else blk.material = equalMat;
        } else {
          blk.material = blockMatsDefault[u % 2];
        }
      }
      towerLabels[i].mesh.position.y = Math.max(BASE_Y + 0.25, BASE_Y + v * UNIT_H * 0.55);
      towerLabels[i].update(String(v), {
        bg: 'rgba(15, 23, 42, 0.88)',
        border:
          highlightMode === 'above-below'
            ? v > mean + 0.01
              ? '#c084fc'
              : v < mean - 0.01
              ? '#38bdf8'
              : '#34d399'
            : '#a5b4fc',
        textColor: '#ffffff',
        fontSize: 48,
      });
    }
    emit();
  };
  syncTowers();

  const clearFlying = () => {
    for (const f of flying) root.remove(f.mesh);
    flying.length = 0;
    redistQueue.length = 0;
  };

  return {
    root,
    setValueAt: (index, delta) => {
      clearFlying();
      values[index] = Math.max(2, Math.min(MAX_UNITS - 2, values[index] + delta));
      syncTowers();
    },
    setHighlightMode: (mode) => {
      highlightMode = mode;
      syncTowers();
    },
    animateRedistribution: () => {
      clearFlying();
      const target = Math.round(getMean());
      const working = [...values];
      // Build exact unit-by-unit transfer queue from tallest -> shortest
      let safety = 80;
      while (safety-- > 0) {
        let maxIdx = -1;
        let minIdx = -1;
        let maxV = -Infinity;
        let minV = Infinity;
        for (let i = 0; i < TOWER_COUNT; i++) {
          if (working[i] > maxV) { maxV = working[i]; maxIdx = i; }
          if (working[i] < minV) { minV = working[i]; minIdx = i; }
        }
        if (maxV - minV <= 1 && maxV <= target + 1) break;
        if (maxV <= target) break;
        working[maxIdx]--;
        working[minIdx]++;
        redistQueue.push({ fromIdx: maxIdx, toIdx: minIdx });
      }
      spawnCooldown = 0;
      emit();
    },
    resetDefaults: () => {
      clearFlying();
      values = [...defaultValues];
      syncTowers();
    },
    update: (dt) => {
      if (redistQueue.length > 0) {
        spawnCooldown -= dt;
        if (spawnCooldown <= 0) {
          const job = redistQueue.shift()!;
          const fromH = values[job.fromIdx];
          values[job.fromIdx] = Math.max(0, fromH - 1);
          const toH = values[job.toIdx];

          const mesh = new THREE.Mesh(blockGeo, aboveMat);
          const fromPos = new THREE.Vector3(
            towerXs[job.fromIdx],
            BASE_Y + (fromH - 0.5) * UNIT_H,
            0,
          );
          const toPos = new THREE.Vector3(
            towerXs[job.toIdx],
            BASE_Y + (toH + 0.5) * UNIT_H,
            0,
          );
          mesh.position.copy(fromPos);
          mesh.castShadow = true;
          root.add(mesh);

          flying.push({
            mesh,
            from: fromPos,
            to: toPos,
            progress: 0,
            duration: 0.56,
            fromIdx: job.fromIdx,
            toIdx: job.toIdx,
          });
          syncTowers();
          spawnCooldown = 0.24;
        }
      }

      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.progress += dt / f.duration;
        const p = Math.min(1, f.progress);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        f.mesh.position.lerpVectors(f.from, f.to, e);
        f.mesh.position.y += Math.sin(p * Math.PI) * 1.15;
        f.mesh.rotation.z = Math.sin(p * Math.PI) * 0.25;
        if (p >= 1) {
          root.remove(f.mesh);
          flying.splice(i, 1);
          values[f.toIdx] = Math.min(MAX_UNITS, values[f.toIdx] + 1);
          syncTowers();
        }
      }
    },
  };
}
