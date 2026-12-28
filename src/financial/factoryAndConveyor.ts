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

  // Heavy beveled industrial baseplate (expanded slightly forward to hold both parallel rollers)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 3.85), steelDarkMat);
  slab.position.set(0, 0.1, 0.52);
  slab.receiveShadow = true;
  slab.castShadow = true;
  root.add(slab);

  const slabTrim = new THREE.Mesh(new THREE.BoxGeometry(6.88, 0.045, 3.93), steelMat);
  slabTrim.position.set(0, 0.04, 0.52);
  root.add(slabTrim);

  // Corner anchor bolts
  for (const bx of [-3.15, 3.15]) {
    for (const bz of [-1.15, 2.2]) {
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

  // === Roller Conveyor Belt Builder (reused identically for Main & Separate Sorting Rollers) ===
  const beltY = 0.66;
  const beltZ = 0.42;
  const belt2Z = 1.56;
  const belt2Len = 3.55;
  const belt2CenterX = 1.05;
  const beltFrameMat = steelDarkMat;
  const rollers: THREE.Mesh[] = [];

  const beltSurfaceMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.conveyorBelt,
    roughness: 0.68,
    metalness: 0.2,
  });

  const buildRollerConveyor = (
    centerX: number,
    zPos: number,
    length: number,
    accentMat: THREE.Material,
    legOffsets: number[],
    rollerCount: number,
  ) => {
    const surface = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.88), beltSurfaceMat);
    surface.position.set(centerX, beltY, zPos);
    surface.receiveShadow = true;
    surface.castShadow = true;
    root.add(surface);

    // Side rails + glowing guide strips
    for (const sz of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.08, 0.18, 0.08), steelMat);
      rail.position.set(centerX, beltY + 0.02, zPos + sz * 0.48);
      rail.castShadow = true;
      root.add(rail);

      const railGlow = new THREE.Mesh(new THREE.BoxGeometry(length, 0.025, 0.02), accentMat);
      railGlow.position.set(centerX, beltY + 0.06, zPos + sz * 0.525);
      root.add(railGlow);
    }

    // Steel conveyor support legs
    for (const lx of legOffsets) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.46, 12), beltFrameMat);
        leg.position.set(lx, 0.42, zPos + sz * 0.4);
        leg.castShadow = true;
        root.add(leg);
      }
    }

    // Visible spinning steel rollers beneath/along ends
    const startX = centerX - length / 2 + 0.1;
    const stepX = (length - 0.2) / Math.max(1, rollerCount - 1);
    for (let i = 0; i < rollerCount; i++) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.84, 14), chromeMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(startX + i * stepX, beltY - 0.04, zPos);
      root.add(r);
      rollers.push(r);
    }
  };

  // Main roller conveyor (unchanged spot & size)
  buildRollerConveyor(0.32, beltZ, 4.95, blueAccentMat, [-1.4, -0.1, 1.2, 2.4], 11);

  // Separate parallel roller conveyor (exact copied design receiving boxes from the robotic arm)
  buildRollerConveyor(belt2CenterX, belt2Z, belt2Len, orangeAccentMat, [-0.45, 0.55, 1.55, 2.55], 9);

  // === 3-SEGMENT ARTICULATED ROBOTIC ARM (Base -> Arm 1 -> Arm 2 -> Arm 3 + Gripper) ===
  const robotPedestal = new THREE.Group();
  const robotPedX = 0.62;
  const robotPedZ = -0.46;
  robotPedestal.position.set(robotPedX, 0.2, robotPedZ);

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

  // Segment 1 (Lower Boom Arm — sized to reach cleanly across both parallel rollers)
  const L1 = 1.32;
  const L2 = 1.18;
  const arm1Pivot = new THREE.Group();
  arm1Pivot.position.y = 0.26;
  const j1Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 20), steelDarkMat);
  j1Hub.rotation.x = Math.PI / 2;
  const arm1Body = new THREE.Mesh(new THREE.BoxGeometry(0.2, L1, 0.22), amberArmMat);
  arm1Body.position.y = L1 / 2;
  arm1Body.castShadow = true;
  const arm1Piston = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.96, 12), chromeMat);
  arm1Piston.position.set(0.13, 0.62, 0);
  arm1Pivot.add(j1Hub, arm1Body, arm1Piston);
  turret.add(arm1Pivot);

  // Segment 2 (Mid Elbow Arm)
  const arm2Pivot = new THREE.Group();
  arm2Pivot.position.y = L1;
  const j2Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.3, 20), steelDarkMat);
  j2Hub.rotation.x = Math.PI / 2;
  const j2Ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 24), blueAccentMat);
  j2Ring.position.z = 0.152;
  const arm2Body = new THREE.Mesh(new THREE.BoxGeometry(0.16, L2, 0.18), amberArmMat);
  arm2Body.position.y = L2 / 2;
  arm2Body.castShadow = true;
  const arm2Trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.86, 0.2), steelDarkMat);
  arm2Trim.position.y = L2 / 2;
  arm2Pivot.add(j2Hub, j2Ring, arm2Body, arm2Trim);
  arm1Pivot.add(arm2Pivot);

  // Segment 3 (Upper Forearm / Articulated Wrist)
  const arm3Pivot = new THREE.Group();
  arm3Pivot.position.y = L2;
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

  // Parallel Jaw Gripper Claws at end of Segment 3 (sized to clamp cleanly outside 0.46-wide parcels)
  const gripperBase = new THREE.Group();
  gripperBase.position.y = 0.48;
  const gBlock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.16), steelDarkMat);
  const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.13), chromeMat);
  jawL.position.set(-0.295, 0.12, 0);
  const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.13), chromeMat);
  jawR.position.set(0.295, 0.12, 0);
  gripperBase.add(gBlock, jawL, jawR);
  arm3Pivot.add(gripperBase);

  root.add(robotPedestal);

  // === Moving Golden Ribbon-Wrapped Square Parcels (Main Roller + Separate Sorting Roller) ===
  const PARCEL_COUNT = 5;
  const xStart = -1.92;
  const xEnd = 2.75;
  const baseParcelY = beltY + 0.23;
  const dropX = 0.72;
  const belt2EndX = belt2CenterX + belt2Len / 2 - 0.14;

  const parcels: { mesh: THREE.Group; u: number; idx: number; diverted: boolean }[] = [];
  for (let i = 0; i < PARCEL_COUNT; i++) {
    const p = createGoldParcel(textures);
    p.position.set(-1.7 + i * 0.96, baseParcelY, beltZ);
    root.add(p);
    parcels.push({ mesh: p, u: i / PARCEL_COUNT, idx: i, diverted: false });
  }

  // Dedicated pool of parcels traveling along the separate roller (pre-seeded so boxes are already rolling!)
  const belt2Parcels: { mesh: THREE.Group; x: number; active: boolean }[] = [];
  const initBelt2Xs = [1.34, 2.18];
  for (let i = 0; i < 4; i++) {
    const p = createGoldParcel(textures);
    const active = i < initBelt2Xs.length;
    p.visible = active;
    const x = active ? initBelt2Xs[i] : dropX;
    p.position.set(x, baseParcelY, belt2Z);
    root.add(p);
    belt2Parcels.push({ mesh: p, x, active });
  }

  // Carried parcel shown solidly locked inside the robotic arm's claws during transfer across rollers
  const carriedParcel = createGoldParcel(textures);
  carriedParcel.visible = false;
  root.add(carriedParcel);

  let running = true;
  let outputRate = 1.0;
  let machineCount: 1 | 2 = 1;
  let productCount = 12;
  let elapsed = 0;
  let boardDirty = true;

  // Transfer cycle state: robotic arm picks alternating boxes off belt1 and sets them onto belt2
  let transferActive = false;
  let transferPhase = 0;
  let pickStartX = 0.2;
  let spawnCounter = 0;
  let lastPickedRef: { mesh: THREE.Group; u: number; idx: number; diverted: boolean } | null = null;

  const armTarget = new THREE.Vector3(0.3, 1.48, 0.72);
  let jawPos = 0.305;

  // Exact elbow-up 2-link IK keeping parallel gripper jaws straight down & aligned with both rollers
  const applyArmIK = (tx: number, ty: number, tz: number, jawHalf: number) => {
    const shoulderWorldY = 0.7; // 0.2 pedestal + 0.24 turret + 0.26 arm1Pivot
    const gripperDrop = 0.6; // 0.48 arm3 length + 0.12 jaw center

    const dx = tx - robotPedX;
    const dz = tz - robotPedZ;
    const yaw = Math.atan2(dx, dz);
    const horiz = Math.hypot(dx, dz);
    const dy = ty + gripperDrop - shoulderWorldY;
    const dist = THREE.MathUtils.clamp(Math.hypot(horiz, dy), 0.35, L1 + L2 - 0.03);

    const alpha = Math.atan2(horiz, dy);
    const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    const cosB = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);

    const phi1 = alpha - Math.acos(cosA);
    const a2 = Math.PI - Math.acos(cosB);
    const a3 = Math.PI - (phi1 + a2);

    turret.rotation.y = yaw;
    arm1Pivot.rotation.x = phi1;
    arm2Pivot.rotation.x = a2;
    arm3Pivot.rotation.x = a3;
    gripperBase.rotation.y = yaw;
    jawL.position.x = -jawHalf;
    jawR.position.x = jawHalf;
  };
  applyArmIK(armTarget.x, armTarget.y, armTarget.z, jawPos);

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

        // Move golden ribbon parcels along main roller & trigger arm diversion onto the separate roller
        const beltSpeedX = 0.14 * (xEnd - xStart);
        for (const p of parcels) {
          p.u += effDt * 0.14;
          if (p.u >= 1) {
            p.u -= 1;
            if (!p.diverted) {
              productCount += machineCount;
              boardDirty = true;
              emitTelemetry();
            }
            p.diverted = false;
            p.idx = spawnCounter++;
          }
          p.mesh.position.x = THREE.MathUtils.lerp(xStart, xEnd, p.u);
          p.mesh.position.y = baseParcelY;
          p.mesh.position.z = beltZ;
          p.mesh.rotation.y = Math.sin(elapsed * 0.8 + p.u * 6) * 0.025;
          p.mesh.visible = !p.diverted && p.u > 0.08 && (machineCount === 1 || p.u < 0.92);

          // Start a clean cross-roller transfer when an alternating parcel enters the pickup zone
          if (!transferActive && !p.diverted && p.idx % 2 === 0 && p.u >= 0.42 && p.u <= 0.47) {
            transferActive = true;
            transferPhase = 0;
            pickStartX = p.mesh.position.x;
            lastPickedRef = p;
          }
        }

        // Advance boxes sitting on the separate parallel sorting roller
        for (const bp of belt2Parcels) {
          if (!bp.active) continue;
          bp.x += effDt * beltSpeedX;
          if (bp.x >= belt2EndX) {
            bp.active = false;
            bp.mesh.visible = false;
            productCount += machineCount;
            boardDirty = true;
            emitTelemetry();
          } else {
            bp.mesh.position.set(bp.x, baseParcelY, belt2Z);
            bp.mesh.rotation.y = Math.sin(elapsed * 0.7 + bp.x * 2) * 0.02;
          }
        }

        // Robotic arm transfer cycle: grab box off belt1 -> lift over rails -> place onto belt2 -> overhead return
        const hoverY = 1.5;
        const carryPeakY = 1.56;
        const openJaw = 0.305;
        const clampJaw = 0.2525;

        let desiredX = 0.22;
        let desiredY = hoverY;
        let desiredZ = 0.72;
        let desiredJaw = openJaw;

        if (transferActive) {
          transferPhase += effDt * 0.78;
          const t = Math.min(1, transferPhase);

          if (t < 0.22) {
            // Descend vertically over the approaching box on the main roller
            const k = THREE.MathUtils.smoothstep(t, 0, 0.22);
            const targetX = lastPickedRef ? lastPickedRef.mesh.position.x : pickStartX;
            desiredX = targetX;
            desiredY = THREE.MathUtils.lerp(hoverY, baseParcelY + 0.02, k);
            desiredZ = THREE.MathUtils.lerp(0.72, beltZ, k);
            desiredJaw = openJaw;
          } else if (t < 0.32) {
            // Clamp chrome jaws cleanly onto both sides of the golden box
            const k = (t - 0.22) / 0.1;
            const px = lastPickedRef ? lastPickedRef.mesh.position.x : pickStartX;
            desiredX = px;
            desiredY = baseParcelY + 0.02;
            desiredZ = beltZ;
            desiredJaw = THREE.MathUtils.lerp(openJaw, clampJaw, k);
            if (k >= 0.6 && lastPickedRef && !lastPickedRef.diverted) {
              lastPickedRef.diverted = true;
              lastPickedRef.mesh.visible = false;
              pickStartX = px;
              carriedParcel.visible = true;
              carriedParcel.position.set(px, baseParcelY, beltZ);
              carriedParcel.rotation.y = 0;
            }
          } else if (t < 0.72) {
            // Lift cleanly off belt1 along an elevated arc across to the separate roller (belt2)
            const k = THREE.MathUtils.smoothstep(t, 0.32, 0.72);
            const arc = Math.sin(k * Math.PI);
            desiredX = THREE.MathUtils.lerp(pickStartX, dropX, k);
            desiredY = baseParcelY + 0.02 + arc * (carryPeakY - baseParcelY);
            desiredZ = THREE.MathUtils.lerp(beltZ, belt2Z, k);
            desiredJaw = clampJaw;
            carriedParcel.visible = true;
            carriedParcel.position.set(desiredX, desiredY - 0.02, desiredZ);
            carriedParcel.rotation.y = 0;
          } else if (t < 0.84) {
            // Set box softly onto belt2, open jaws, and hand off to the separate roller queue
            const k = (t - 0.72) / 0.12;
            desiredX = dropX;
            desiredY = THREE.MathUtils.lerp(baseParcelY + 0.02, baseParcelY + 0.28, k);
            desiredZ = belt2Z;
            desiredJaw = THREE.MathUtils.lerp(clampJaw, openJaw, Math.min(1, k * 1.4));
            if (carriedParcel.visible && k >= 0.15) {
              carriedParcel.visible = false;
              const slot = belt2Parcels.find((bp) => !bp.active);
              if (slot) {
                slot.active = true;
                slot.x = dropX;
                slot.mesh.position.set(dropX, baseParcelY, belt2Z);
                slot.mesh.rotation.y = 0;
                slot.mesh.visible = true;
              }
            }
          } else {
            // Retract upward into the separate elevated return lane between both rollers
            const k = THREE.MathUtils.smoothstep(t, 0.84, 1.0);
            desiredX = THREE.MathUtils.lerp(dropX, 0.22, k);
            desiredY = THREE.MathUtils.lerp(baseParcelY + 0.28, hoverY, k);
            desiredZ = THREE.MathUtils.lerp(belt2Z, 0.72, k);
            desiredJaw = openJaw;
          }

          const tighten = t >= 0.22 && t < 0.75 ? 1 : 1 - Math.exp(-effDt * 18);
          armTarget.x = THREE.MathUtils.lerp(armTarget.x, desiredX, tighten);
          armTarget.y = THREE.MathUtils.lerp(armTarget.y, desiredY, tighten);
          armTarget.z = THREE.MathUtils.lerp(armTarget.z, desiredZ, tighten);
          jawPos = THREE.MathUtils.lerp(jawPos, desiredJaw, 1 - Math.exp(-effDt * 24));
          applyArmIK(armTarget.x, armTarget.y, armTarget.z, jawPos);

          if (transferPhase >= 1) {
            transferActive = false;
            lastPickedRef = null;
            carriedParcel.visible = false;
          }
        } else {
          // Idle hover safely above the divider lane between both rollers
          const blend = 1 - Math.exp(-effDt * 10);
          armTarget.x = THREE.MathUtils.lerp(armTarget.x, desiredX, blend);
          armTarget.y = THREE.MathUtils.lerp(armTarget.y, desiredY, blend);
          armTarget.z = THREE.MathUtils.lerp(armTarget.z, desiredZ, blend);
          jawPos = THREE.MathUtils.lerp(jawPos, openJaw, blend);
          applyArmIK(armTarget.x, armTarget.y, armTarget.z, jawPos);
        }
      }

      if (boardDirty) refreshBoard();
    },
  };
}
