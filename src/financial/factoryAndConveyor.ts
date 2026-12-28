import * as THREE from 'three';
import { FactoryTelemetry } from '../types/financial';
import { createTextBadge, FinancialTextureSet } from './financialTextures';

export interface FactoryController {
  root: THREE.Group;
  setRunning: (running: boolean) => void;
  setOutputRate: (rate: number) => void;
  setMachineCount: (count: 1 | 2) => void;
  resetCounter: () => void;
  update: (dt: number) => void;
}

function createGoldParcel(textures: FinancialTextureSet): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.34, 0.44),
    new THREE.MeshPhysicalMaterial({
      color: '#eab308',
      map: textures.goldRibbon,
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    }),
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Raised golden ribbon bands on top + embossed emblem seal
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: '#fef08a',
    roughness: 0.2,
    metalness: 0.72,
    clearcoat: 0.8,
  });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.085), ribbonMat);
  r1.position.y = 0.172;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.025, 0.46), ribbonMat);
  r2.position.y = 0.172;
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 16), ribbonMat);
  seal.position.y = 0.185;
  g.add(r1, r2, seal);

  return g;
}

function createGearMesh(outerR: number, teeth: number, thickness: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.78, outerR * 0.78, thickness, 24), mat);
  core.rotation.x = Math.PI / 2;
  g.add(core);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.3, outerR * 0.3, thickness * 1.35, 16), mat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(outerR * 0.26, outerR * 0.28, thickness * 0.96),
      mat,
    );
    tooth.position.set(Math.cos(a) * outerR * 0.86, Math.sin(a) * outerR * 0.86, 0);
    tooth.rotation.z = a;
    g.add(tooth);
  }
  return g;
}

export function buildFactoryModule(
  textures: FinancialTextureSet,
  onTelemetry: (t: FactoryTelemetry) => void,
): FactoryController {
  const root = new THREE.Group();

  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: '#253142',
    metalness: 0.76,
    roughness: 0.38,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    map: textures.brushedSteel,
    metalness: 0.82,
    roughness: 0.3,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.6,
  });
  const amberArmMat = new THREE.MeshPhysicalMaterial({
    color: '#e6a520',
    metalness: 0.38,
    roughness: 0.28,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
  });
  const blueAccentMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const orangeAccentMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });

  // Heavy beveled industrial baseplate
  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 2.7), steelDarkMat);
  slab.position.y = 0.1;
  slab.receiveShadow = true;
  slab.castShadow = true;
  root.add(slab);

  const slabTrim = new THREE.Mesh(new THREE.BoxGeometry(6.88, 0.045, 2.78), steelMat);
  slabTrim.position.y = 0.04;
  root.add(slabTrim);

  // Corner anchor bolts
  for (const bx of [-3.15, 3.15]) {
    for (const bz of [-1.1, 1.1]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6), chromeMat);
      bolt.position.set(bx, 0.215, bz);
      root.add(bolt);
    }
  }

  // Build detailed Industrial Machine Housing helper
  const gears: { mesh: THREE.Object3D; dir: number }[] = [];
  const beacons: THREE.Mesh[] = [];

  const createMachineHousing = (xPos: number) => {
    const m = new THREE.Group();
    m.position.set(xPos, 0.2, -0.18);

    // Lower heavy plinth
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 1.56), steelDarkMat);
    foot.position.y = 0.12;
    foot.castShadow = true;
    foot.receiveShadow = true;
    m.add(foot);

    // Main beveled body block
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.52, 1.42), steelMat);
    body.position.y = 0.98;
    body.castShadow = true;
    body.receiveShadow = true;
    m.add(body);

    // Top steel cap & chamfer roof trim
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 1.5), steelDarkMat);
    cap.position.y = 1.8;
    cap.castShadow = true;
    m.add(cap);

    // Accent strip along roof
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.05), orangeAccentMat);
    strip.position.set(0, 1.72, 0.725);
    m.add(strip);

    // Recessed circular glowing blue Gear Window on front face
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.058, 12, 36), chromeMat);
    bezel.position.set(0, 1.08, 0.72);
    m.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 36),
      new THREE.MeshBasicMaterial({ map: textures.gearDial }),
    );
    screen.position.set(0, 1.08, 0.715);
    m.add(screen);

    // Real 3D spinning steel gears mounted inside the dial bezel
    const bigGear = createGearMesh(0.21, 10, 0.04, chromeMat);
    bigGear.position.set(-0.08, 1.08, 0.735);
    const smallGear = createGearMesh(0.13, 8, 0.04, amberArmMat);
    smallGear.position.set(0.18, 0.95, 0.745);
    m.add(bigGear, smallGear);
    gears.push({ mesh: bigGear, dir: 1 }, { mesh: smallGear, dir: -1.4 });

    // Side cooling louver vents
    for (let i = 0; i < 4; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.82), steelDarkMat);
      vent.position.set(-0.8, 0.65 + i * 0.19, 0);
      m.add(vent);
    }

    // Tunnel pass-through arch trim
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 0.82), steelDarkMat);
    arch.position.set(0.8, 0.56, 0.42);
    m.add(arch);

    // Exhaust stack + status beacon lamp on top
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.55, 16), steelDarkMat);
    stack.position.set(-0.48, 2.15, -0.35);
    m.add(stack);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.095, 0.18, 16),
      new THREE.MeshBasicMaterial({ color: '#10b981' }),
    );
    beacon.position.set(0.54, 1.98, 0.36);
    m.add(beacon);
    beacons.push(beacon);

    // Front orange/steel base trim panels
    const panelL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), amberArmMat);
    panelL.position.set(-0.48, 0.44, 0.72);
    const panelR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), amberArmMat);
    panelR.position.set(0.48, 0.44, 0.72);
    m.add(panelL, panelR);

    return m;
  };

  const machine1 = createMachineHousing(-1.92);
  root.add(machine1);

  // Optional 2nd Machine Station (toggled via Add / Remove Machine)
  const machine2 = createMachineHousing(2.22);
  machine2.visible = false;
  root.add(machine2);

  // === Crisp Overhead Digital Output Board ===
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.68, 0.1), steelDarkMat);
  boardFrame.position.set(-0.1, 2.86, -0.82);
  const boardRim = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.74, 0.06), chromeMat);
  boardRim.position.set(-0.1, 2.86, -0.84);
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.7, 12), steelMat);
  postL.position.set(-0.88, 1.5, -0.82);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.7, 12), steelMat);
  postR.position.set(0.68, 1.5, -0.82);
  root.add(boardFrame, boardRim, postL, postR);

  const digitalBoard = createTextBadge(512, 168, 1.84, 0.56, 'OUTPUT: 000', {
    bg: 'rgba(2, 18, 38, 0.98)',
    border: '#38bdf8',
    textColor: '#7dd3fc',
    subText: 'RUNNING · RATE 1.0×',
    fontSize: 58,
  });
  digitalBoard.mesh.position.set(-0.1, 2.86, -0.76);
  root.add(digitalBoard.mesh);

  // === Roller Conveyor Belt ===
  const beltLen = 4.95;
  const beltY = 0.66;
  const beltZ = 0.42;

  const beltFrameMat = steelDarkMat;
  const beltSurface = new THREE.Mesh(
    new THREE.BoxGeometry(beltLen, 0.12, 0.88),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.conveyorBelt,
      roughness: 0.68,
      metalness: 0.2,
    }),
  );
  beltSurface.position.set(0.32, beltY, beltZ);
  beltSurface.receiveShadow = true;
  beltSurface.castShadow = true;
  root.add(beltSurface);

  // Side rails + glowing cyan guide strips
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(beltLen + 0.08, 0.18, 0.08), steelMat);
    rail.position.set(0.32, beltY + 0.02, beltZ + sz * 0.48);
    rail.castShadow = true;
    root.add(rail);

    const railGlow = new THREE.Mesh(new THREE.BoxGeometry(beltLen, 0.025, 0.02), blueAccentMat);
    railGlow.position.set(0.32, beltY + 0.06, beltZ + sz * 0.525);
    root.add(railGlow);
  }

  // Steel conveyor support legs
  for (const lx of [-1.4, -0.1, 1.2, 2.4]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.46, 12), beltFrameMat);
      leg.position.set(lx, 0.42, beltZ + sz * 0.4);
      leg.castShadow = true;
      root.add(leg);
    }
  }

  // Visible spinning steel rollers beneath/along ends
  const rollers: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.84, 14), chromeMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(-2.05 + i * 0.47, beltY - 0.04, beltZ);
    root.add(r);
    rollers.push(r);
  }

  // === 3-SEGMENT ARTICULATED ROBOTIC ARM (Base -> Arm 1 -> Arm 2 -> Arm 3 + Gripper) ===
  const robotPedestal = new THREE.Group();
  robotPedestal.position.set(0.62, 0.2, -0.35);

  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.24, 28), steelDarkMat);
  pedBase.position.y = 0.12;
  pedBase.castShadow = true;
  const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 10, 32), blueAccentMat);
  pedRing.rotation.x = Math.PI / 2;
  pedRing.position.y = 0.18;
  robotPedestal.add(pedBase, pedRing);

  // Rotating turret base
  const turret = new THREE.Group();
  turret.position.y = 0.24;
  const turretDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.26, 24), steelMat);
  turretDrum.position.y = 0.13;
  turretDrum.castShadow = true;
  turret.add(turretDrum);
  robotPedestal.add(turret);

  // Segment 1 (Lower Boom Arm)
  const arm1Pivot = new THREE.Group();
  arm1Pivot.position.y = 0.26;
  const j1Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 20), steelDarkMat);
  j1Hub.rotation.x = Math.PI / 2;
  const arm1Body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.92, 0.22), amberArmMat);
  arm1Body.position.y = 0.46;
  arm1Body.castShadow = true;
  const arm1Piston = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.68, 12), chromeMat);
  arm1Piston.position.set(0.13, 0.42, 0);
  arm1Pivot.add(j1Hub, arm1Body, arm1Piston);
  turret.add(arm1Pivot);

  // Segment 2 (Mid Elbow Arm)
  const arm2Pivot = new THREE.Group();
  arm2Pivot.position.y = 0.92;
  const j2Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.3, 20), steelDarkMat);
  j2Hub.rotation.x = Math.PI / 2;
  const j2Ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 24), blueAccentMat);
  j2Ring.position.z = 0.152;
  const arm2Body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.18), amberArmMat);
  arm2Body.position.y = 0.39;
  arm2Body.castShadow = true;
  const arm2Trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.2), steelDarkMat);
  arm2Trim.position.y = 0.39;
  arm2Pivot.add(j2Hub, j2Ring, arm2Body, arm2Trim);
  arm1Pivot.add(arm2Pivot);

  // Segment 3 (Upper Forearm / Articulated Wrist)
  const arm3Pivot = new THREE.Group();
  arm3Pivot.position.y = 0.78;
  const j3Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 18), steelDarkMat);
  j3Hub.rotation.x = Math.PI / 2;
  const arm3Body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.48, 16), chromeMat);
  arm3Body.position.y = 0.24;
  arm3Body.castShadow = true;
  const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 8, 20), orangeAccentMat);
  wristRing.rotation.x = Math.PI / 2;
  wristRing.position.y = 0.44;
  arm3Pivot.add(j3Hub, arm3Body, wristRing);
  arm2Pivot.add(arm3Pivot);

  // Parallel Jaw Gripper Claws at end of Segment 3
  const gripperBase = new THREE.Group();
  gripperBase.position.y = 0.48;
  const gBlock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.16), steelDarkMat);
  const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.11), chromeMat);
  jawL.position.set(-0.11, 0.12, 0);
  const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.11), chromeMat);
  jawR.position.set(0.11, 0.12, 0);
  gripperBase.add(gBlock, jawL, jawR);
  arm3Pivot.add(gripperBase);

  root.add(robotPedestal);

  // === Moving Golden Ribbon-Wrapped Square Parcels ===
  const PARCEL_COUNT = 5;
  const parcels: { mesh: THREE.Group; u: number }[] = [];
  for (let i = 0; i < PARCEL_COUNT; i++) {
    const p = createGoldParcel(textures);
    p.position.set(-1.7 + i * 0.96, beltY + 0.23, beltZ);
    root.add(p);
    parcels.push({ mesh: p, u: i / PARCEL_COUNT });
  }

  let running = true;
  let outputRate = 1.0;
  let machineCount: 1 | 2 = 1;
  let productCount = 12;
  let elapsed = 0;
  let boardDirty = true;

  const emitTelemetry = () => {
    onTelemetry({ running, outputRate, productCount, machineCount });
  };

  const refreshBoard = () => {
    const padded = String(productCount).padStart(3, '0');
    digitalBoard.update(`OUTPUT: ${padded}`, {
      bg: 'rgba(2, 18, 38, 0.98)',
      border: running ? '#38bdf8' : '#f59e0b',
      textColor: running ? '#7dd3fc' : '#fde68a',
      subText: `${running ? 'RUNNING' : 'PAUSED'} · RATE ${outputRate.toFixed(1)}×`,
      fontSize: 58,
    });
    boardDirty = false;
  };
  refreshBoard();

  return {
    root,
    setRunning: (r) => {
      running = r;
      boardDirty = true;
      for (const b of beacons) {
        (b.material as THREE.MeshBasicMaterial).color.set(r ? '#10b981' : '#f59e0b');
      }
      emitTelemetry();
    },
    setOutputRate: (rate) => {
      outputRate = rate;
      boardDirty = true;
      emitTelemetry();
    },
    setMachineCount: (count) => {
      machineCount = count;
      machine2.visible = count === 2;
      boardDirty = true;
      emitTelemetry();
    },
    resetCounter: () => {
      productCount = 0;
      boardDirty = true;
      emitTelemetry();
    },
    update: (dt) => {
      if (running) {
        const effDt = dt * outputRate;
        elapsed += effDt;

        // Scroll conveyor belt texture & rotate steel rollers
        textures.conveyorBelt.offset.x -= effDt * 0.42;
        for (const r of rollers) r.rotation.y -= effDt * 3.8;

        // Spin machine internal gears
        for (const g of gears) g.mesh.rotation.z += effDt * 1.45 * g.dir;

        // Move golden ribbon parcels smoothly along conveyor
        const xStart = -1.92;
        const xEnd = 2.75;
        for (const p of parcels) {
          p.u += effDt * 0.14;
          if (p.u >= 1) {
            p.u -= 1;
            productCount += machineCount;
            boardDirty = true;
            emitTelemetry();
          }
          p.mesh.position.x = THREE.MathUtils.lerp(xStart, xEnd, p.u);
          p.mesh.position.y = beltY + 0.23;
          p.mesh.rotation.y = Math.sin(elapsed * 0.8 + p.u * 6) * 0.03;
          // Hide cleanly right as parcel emerges inside machine mouth
          p.mesh.visible = p.u > 0.08 && (machineCount === 1 || p.u < 0.92);
        }

        // Smooth 3-segment robotic arm pick/place cycle reaching forward over conveyor
        const c = Math.sin(elapsed * 1.65);
        const c2 = Math.cos(elapsed * 1.65);
        turret.rotation.y = -0.35 + c * 0.55;
        arm1Pivot.rotation.x = 0.28 + Math.max(0, c2) * 0.22;
        arm2Pivot.rotation.x = 1.15 - Math.max(0, c2) * 0.3;
        arm3Pivot.rotation.x = 0.72 + c2 * 0.28;
        const jawOpen = 0.095 + Math.abs(Math.sin(elapsed * 1.65)) * 0.06;
        jawL.position.x = -jawOpen;
        jawR.position.x = jawOpen;
      }

      if (boardDirty) refreshBoard();
    },
  };
}
