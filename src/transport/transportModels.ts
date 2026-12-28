import * as THREE from 'three';
import { TransportTextures } from './transportTextures';

export interface WheelSpinRef {
  obj: THREE.Object3D;
  radius: number;
}

export interface TrainSystemBundle {
  root: THREE.Group;
  consist: THREE.Group;
  locomotive: THREE.Group;
  coachA: THREE.Group;
  coachB: THREE.Group;
  environment: THREE.Group;
  trackOnly: THREE.Group;
  motionLines: THREE.Group;
  wheelAxles: WheelSpinRef[];
}

export interface CarSystemBundle {
  root: THREE.Group;
  carBlue: THREE.Group;
  carRed: THREE.Group;
  carBlueWheels: THREE.Group[];
  carRedWheels: THREE.Group[];
  carBlueGlow: THREE.Group;
  carRedGlow: THREE.Group;
  environment: THREE.Group;
}

export interface BoatSystemBundle {
  root: THREE.Group;
  boat: THREE.Group;
  environment: THREE.Group;
  waterPlane: THREE.Mesh;
  wake: THREE.Mesh;
  chevrons: THREE.Mesh[];
  waterRipple: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
}

// === Shared Exact Palette Materials (spec sheet exact hex codes!) ===
function makeMaterials(textures: TransportTextures) {
  return {
    trainCarBase: new THREE.MeshPhysicalMaterial({
      color: '#CBD5E1',
      roughness: 0.36,
      metalness: 0.22,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    }),
    darkBodyRoad: new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.68,
      metalness: 0.25,
    }),
    roadAsphalt: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.asphalt,
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.25,
    }),
    ballast: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.ballast,
      bumpMap: textures.ballastBump,
      bumpScale: 0.045,
      roughness: 0.94,
      metalness: 0.02,
    }),
    railsSteel: new THREE.MeshStandardMaterial({
      color: '#94A3B8',
      roughness: 0.25,
      metalness: 0.86,
    }),
    sleepersWood: new THREE.MeshStandardMaterial({
      color: '#5C3A21',
      roughness: 0.82,
      metalness: 0.02,
    }),
    locoRedPaint: new THREE.MeshPhysicalMaterial({
      color: '#a81c1c',
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.3,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.28,
    }),
    coachBluePaint: new THREE.MeshPhysicalMaterial({
      color: '#163ba3',
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.3,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.28,
    }),
    carRedPaint: new THREE.MeshPhysicalMaterial({
      color: '#a81c1c',
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.3,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.28,
    }),
    carBluePaint: new THREE.MeshPhysicalMaterial({
      color: '#163ba3',
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.3,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.28,
    }),
    coachRoofBoxGray: new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.64,
      metalness: 0.1,
    }),
    platformSlab: new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.82,
      metalness: 0.04,
    }),
    amberStripe: new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      roughness: 0.34,
      metalness: 0.12,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.coachWindowGrad,
      emissive: '#fef08a',
      emissiveMap: textures.coachWindowGrad,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.12,
    }),
    carGlass: new THREE.MeshPhysicalMaterial({
      color: '#030712',
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      reflectivity: 0.55,
      envMapIntensity: 0.35,
    }),
    darkTrimBlack: new THREE.MeshStandardMaterial({
      color: '#0a0f1a',
      roughness: 0.58,
      metalness: 0.14,
      envMapIntensity: 0.25,
    }),
    headlightGlow: new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fde047',
      emissiveIntensity: 1.8,
      roughness: 0.12,
    }),
    redSignalGlow: new THREE.MeshStandardMaterial({
      color: '#fecaca',
      emissive: '#dc2626',
      emissiveIntensity: 2.0,
      roughness: 0.12,
    }),
    tireRubber: new THREE.MeshStandardMaterial({
      color: '#090d16',
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.2,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.18,
      metalness: 0.92,
    }),
    riverWater: new THREE.MeshPhysicalMaterial({
      color: '#9ad0f5',
      map: textures.waterRipple,
      bumpMap: textures.waterBump,
      bumpScale: 0.04,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
    bankLight: new THREE.MeshStandardMaterial({
      color: '#24522f',
      roughness: 0.92,
      metalness: 0.0,
    }),
    bankDark: new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.88,
      metalness: 0.04,
    }),
    boatHullWood: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.woodPlanks,
      bumpMap: textures.woodBump,
      bumpScale: 0.035,
      roughness: 0.72,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }),
    boatTrimWood: new THREE.MeshStandardMaterial({
      color: '#5C3A21',
      roughness: 0.75,
      metalness: 0.03,
    }),
    boatDeckWood: new THREE.MeshStandardMaterial({
      color: '#B45309',
      map: textures.woodPlanks,
      roughness: 0.74,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    boatCabinWhite: new THREE.MeshPhysicalMaterial({
      color: '#F8FAFC',
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    }),
    rockMat: new THREE.MeshStandardMaterial({
      color: '#64748B',
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    }),
  };
}

function addShadowRecursive(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

// =========================================================================
// 1. TRAIN SYSTEM (Locomotive + Coach + Track + Platform + Signal)
// =========================================================================
export function buildTrainSystem(textures: TransportTextures): TrainSystemBundle {
  const m = makeMaterials(textures);
  const root = new THREE.Group();
  const consist = new THREE.Group();
  const wheelAxles: WheelSpinRef[] = [];

  // Rail track top sits at y = 0.34
  const RAIL_TOP_Y = 0.34;
  const TRACK_GAUGE = 0.96;

  // === Track & Ballast Strip (used in all views!) ===
  const trackOnly = new THREE.Group();
  const trackLen = 19.0;

  // Trapezoidal crushed stone ballast bed
  const balShape = new THREE.Shape();
  balShape.moveTo(-1.35, 0);
  balShape.lineTo(1.35, 0);
  balShape.lineTo(0.95, 0.2);
  balShape.lineTo(-0.95, 0.2);
  balShape.closePath();
  const balGeo = new THREE.ExtrudeGeometry(balShape, { depth: trackLen, bevelEnabled: false });
  balGeo.translate(0, 0, -trackLen / 2);
  const ballastMesh = new THREE.Mesh(balGeo, m.ballast);
  ballastMesh.receiveShadow = true;
  trackOnly.add(ballastMesh);

  // Instanced wood sleepers (#5C3A21)
  const sleeperCount = 40;
  const sleeperGeo = new THREE.BoxGeometry(1.56, 0.065, 0.16);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, m.sleepersWood, sleeperCount);
  sleepers.castShadow = true;
  sleepers.receiveShadow = true;
  const dm = new THREE.Matrix4();
  for (let i = 0; i < sleeperCount; i++) {
    const z = -trackLen / 2 + 0.35 + i * (trackLen / sleeperCount);
    dm.makeTranslation(0, 0.225, z);
    sleepers.setMatrixAt(i, dm);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  trackOnly.add(sleepers);

  // Twin steel rails (#94A3B8)
  for (const sx of [-TRACK_GAUGE / 2, TRACK_GAUGE / 2]) {
    const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, trackLen), m.railsSteel);
    railBase.position.set(sx, 0.27, 0);
    const railWeb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, trackLen), m.railsSteel);
    railWeb.position.set(sx, 0.3, 0);
    const railHead = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.035, trackLen), m.railsSteel);
    railHead.position.set(sx, 0.328, 0);
    trackOnly.add(railBase, railWeb, railHead);
  }
  root.add(trackOnly);

  // Helper: detailed flanged steel railway bogie with coil springs, axle caps & optional coupling rod
  const makeBogie = (zCenter: number, isLoco = false) => {
    const bogie = new THREE.Group();
    bogie.position.set(0, RAIL_TOP_Y, zCenter);

    const wRadius = isLoco ? 0.225 : 0.205;
    const fRadius = wRadius + 0.035;
    const axleZ = isLoco ? 0.44 : 0.38;

    // Narrow inner cross-beam frame tucked clear of wheels & springs
    const coreFrame = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_GAUGE - 0.3, 0.13, axleZ * 2 + 0.2),
      m.darkBodyRoad,
    );
    coreFrame.position.y = wRadius + 0.05;
    bogie.add(coreFrame);

    for (const wz of [-axleZ, axleZ]) {
      const wheelSet = new THREE.Group();
      wheelSet.position.set(0, wRadius, wz);
      wheelAxles.push({ obj: wheelSet, radius: wRadius });

      const axle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, TRACK_GAUGE + 0.26, 12),
        m.darkBodyRoad,
      );
      axle.rotation.z = Math.PI / 2;
      wheelSet.add(axle);

      for (const side of [-1, 1]) {
        const tread = new THREE.Mesh(
          new THREE.CylinderGeometry(wRadius, wRadius, 0.09, 24),
          m.railsSteel,
        );
        tread.rotation.z = Math.PI / 2;
        tread.position.set(side * (TRACK_GAUGE / 2), 0, 0);

        const flange = new THREE.Mesh(
          new THREE.CylinderGeometry(fRadius, fRadius, 0.022, 24),
          m.railsSteel,
        );
        flange.rotation.z = Math.PI / 2;
        flange.position.set(side * (TRACK_GAUGE / 2 - 0.048), 0, 0);

        // Recessed inner disk (narrower than tread so steel wheel face & rings stay fully visible)
        const innerDisk = new THREE.Mesh(
          new THREE.CylinderGeometry(wRadius * 0.7, wRadius * 0.7, 0.074, 20),
          m.darkBodyRoad,
        );
        innerDisk.rotation.z = Math.PI / 2;
        innerDisk.position.set(side * (TRACK_GAUGE / 2), 0, 0);

        const rimRing = new THREE.Mesh(
          new THREE.TorusGeometry(wRadius * 0.72, 0.019, 10, 24),
          m.chrome,
        );
        rimRing.rotation.y = Math.PI / 2;
        rimRing.position.set(side * (TRACK_GAUGE / 2 + 0.048), 0, 0);

        const innerRing = new THREE.Mesh(
          new THREE.TorusGeometry(wRadius * 0.42, 0.013, 8, 22),
          m.railsSteel,
        );
        innerRing.rotation.y = Math.PI / 2;
        innerRing.position.set(side * (TRACK_GAUGE / 2 + 0.048), 0, 0);

        // Subtle chrome lug markers on the spinning wheel disk so rotation reads crisply
        for (let b = 0; b < 4; b++) {
          const ang = (b / 4) * Math.PI * 2;
          const lug = new THREE.Mesh(
            new THREE.BoxGeometry(0.014, 0.024, 0.024),
            m.chrome,
          );
          lug.position.set(
            side * (TRACK_GAUGE / 2 + 0.044),
            Math.cos(ang) * wRadius * 0.56,
            Math.sin(ang) * wRadius * 0.56,
          );
          wheelSet.add(lug);
        }

        const hubBox = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.068, 0.115, 14),
          isLoco ? m.amberStripe : m.chrome,
        );
        hubBox.rotation.z = Math.PI / 2;
        hubBox.position.set(side * (TRACK_GAUGE / 2 + 0.018), wRadius, wz);

        wheelSet.add(tread, flange, innerDisk, rimRing, innerRing);
        bogie.add(hubBox);
      }

      bogie.add(wheelSet);
    }

    // Outer bogie sideframe beams (raised clear of wheel faces) & crisp open coil springs
    for (const side of [-1, 1]) {
      const sideX = side * (TRACK_GAUGE / 2 + 0.112);
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.075, axleZ * 2 + 0.34),
        m.darkBodyRoad,
      );
      beam.position.set(sideX, wRadius + 0.145, 0);
      bogie.add(beam);

      // Pair of open stacked chrome coil springs between wheels (bridged up to beam, clear of loco rod)
      for (const sz of [-0.095, 0.095]) {
        for (let c = 0; c < 4; c++) {
          const coil = new THREE.Mesh(
            new THREE.TorusGeometry(0.038, 0.011, 8, 16),
            m.chrome,
          );
          coil.rotation.x = Math.PI / 2;
          coil.position.set(sideX, wRadius - 0.01 + c * 0.036, sz);
          bogie.add(coil);
        }
      }

      if (isLoco) {
        const rod = new THREE.Mesh(
          new THREE.BoxGeometry(0.026, 0.038, axleZ * 2 + 0.06),
          m.chrome,
        );
        rod.position.set(sideX + side * 0.008, wRadius - 0.045, 0);
        bogie.add(rod);
      }
    }

    return bogie;
  };

  // === Red Diesel Locomotive (#DC2626) facing +Z ===
  const locomotive = new THREE.Group();
  locomotive.position.set(0, 0, 2.35);

  locomotive.add(makeBogie(-1.02, true), makeBogie(1.02, true));

  // Underframe & fuel tank sitting snugly above the large locomotive bogies
  const locoDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.15, 3.68), m.darkBodyRoad);
  locoDeck.position.set(0, 0.72, 0);
  locomotive.add(locoDeck);

  const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.86), m.darkTrimBlack);
  fuelTank.position.set(0, 0.52, 0);
  locomotive.add(fuelTank);

  // Full amber frame sill stripe wrapping all around locomotive skirt (#F59E0B)
  const locoStripe = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.075, 3.72), m.amberStripe);
  locoStripe.position.set(0, 0.76, 0);
  locomotive.add(locoStripe);

  // Cowcatcher pilot grille at front (+Z) with bottom curved amber edge
  const cowcatcher = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.28, 0.26), m.darkTrimBlack);
  cowcatcher.position.set(0, 0.5, 1.84);
  cowcatcher.rotation.x = 0.26;
  locomotive.add(cowcatcher);
  for (let i = -4; i <= 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.28, 0.055), m.railsSteel);
    slat.position.set(i * 0.135, 0.51, 1.94);
    slat.rotation.x = 0.26;
    locomotive.add(slat);
  }
  const pilotBottomBar = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.05, 0.08), m.amberStripe);
  pilotBottomBar.position.set(0, 0.37, 1.97);
  locomotive.add(pilotBottomBar);

  const frontBufferL = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.15, 16), m.trainCarBase);
  frontBufferL.rotation.x = Math.PI / 2;
  frontBufferL.position.set(-0.48, 0.67, 1.9);
  const frontBufferR = frontBufferL.clone();
  frontBufferR.position.x = 0.48;
  locomotive.add(frontBufferL, frontBufferR);

  // Main rounded red engine hood
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.56, 0);
  hoodShape.lineTo(0.56, 0);
  hoodShape.lineTo(0.56, 0.86);
  hoodShape.quadraticCurveTo(0.56, 1.08, 0.34, 1.12);
  hoodShape.lineTo(-0.34, 1.12);
  hoodShape.quadraticCurveTo(-0.56, 1.08, -0.56, 0.86);
  hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 2.1,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.05,
    bevelSegments: 3,
  });
  hoodGeo.translate(0, 0, -0.55);
  const hood = new THREE.Mesh(hoodGeo, m.locoRedPaint);
  hood.position.set(0, 0.79, 0.2);
  locomotive.add(hood);

  // Light slate rounded hood roof cap (#CBD5E1)
  const hoodRoof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.11, 2.02), m.trainCarBase);
  hoodRoof.position.set(0, 1.91, 0.7);
  locomotive.add(hoodRoof);

  // Sculpted curved-end roof equipment boxes (radiator & dynamic brake hatches!)
  const makeCurvedRoofBox = (w: number, h: number, l: number) => {
    const r = Math.min(w, l) * 0.28;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -l / 2);
    s.lineTo(w / 2 - r, -l / 2);
    s.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r);
    s.lineTo(w / 2, l / 2 - r);
    s.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2);
    s.lineTo(-w / 2 + r, l / 2);
    s.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r);
    s.lineTo(-w / 2, -l / 2 + r);
    s.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  const roofBoxFront = new THREE.Mesh(makeCurvedRoofBox(0.68, 0.14, 0.56), m.darkBodyRoad);
  roofBoxFront.position.set(0, 1.95, 1.15);
  const roofBoxRear = new THREE.Mesh(makeCurvedRoofBox(0.68, 0.16, 0.64), m.darkBodyRoad);
  roofBoxRear.position.set(0, 1.95, 0.25);
  const ventFan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 18), m.darkTrimBlack);
  ventFan.position.set(0, 2.13, 0.25);
  locomotive.add(roofBoxFront, roofBoxRear, ventFan);

  // Louver vents + amber stripes + CONTINUOUS BENT-END yellow handrails along hood sides
  for (const side of [-1, 1]) {
    for (let v = 0; v < 4; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.28), m.darkBodyRoad);
      vent.position.set(side * 0.59, 1.42, 0.15 + v * 0.38);
      locomotive.add(vent);
    }
    // Amber side waist stripe on red hood
    const sideAmber = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.085, 2.12), m.amberStripe);
    sideAmber.position.set(side * 0.605, 1.1, 0.7);
    locomotive.add(sideAmber);

    // Continuous bent yellow handrail with smooth 90-degree downward curved ends!
    const sideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.71, 0.79, -0.5),
      new THREE.Vector3(side * 0.71, 1.12, -0.44),
      new THREE.Vector3(side * 0.71, 1.17, -0.32),
      new THREE.Vector3(side * 0.71, 1.17, 1.56),
      new THREE.Vector3(side * 0.71, 1.12, 1.68),
      new THREE.Vector3(side * 0.71, 0.79, 1.74),
    ]);
    const bentSideRail = new THREE.Mesh(
      new THREE.TubeGeometry(sideCurve, 34, 0.022, 10, false),
      m.amberStripe,
    );
    locomotive.add(bentSideRail);
    for (const pz of [-0.06, 0.44, 0.94, 1.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.38, 8), m.amberStripe);
      post.position.set(side * 0.71, 0.98, pz);
      locomotive.add(post);
    }
  }

  // COMPLETE SEAMLESS CURVED U-SHAPED FRONT YELLOW HANDRAIL (curves smoothly into deck at BOTH ends!)
  const frontRailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.79, 1.84),
    new THREE.Vector3(-0.62, 1.04, 1.84),
    new THREE.Vector3(-0.54, 1.14, 1.84),
    new THREE.Vector3(-0.32, 1.15, 1.84),
    new THREE.Vector3(0.32, 1.15, 1.84),
    new THREE.Vector3(0.54, 1.14, 1.84),
    new THREE.Vector3(0.62, 1.04, 1.84),
    new THREE.Vector3(0.62, 0.79, 1.84),
  ]);
  const frontCurvedRail = new THREE.Mesh(
    new THREE.TubeGeometry(frontRailCurve, 36, 0.024, 10, false),
    m.amberStripe,
  );
  locomotive.add(frontCurvedRail);
  for (const sx of [-0.26, 0.26]) {
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), m.amberStripe);
    fPost.position.set(sx, 0.97, 1.84);
    locomotive.add(fPost);
  }

  // Taller Engineer Cab at rear of locomotive
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.24, 1.18), m.locoRedPaint);
  cab.position.set(0, 1.41, -1.08);
  locomotive.add(cab);

  const cabRoof = new THREE.Mesh(makeCurvedRoofBox(1.48, 0.12, 1.32), m.trainCarBase);
  cabRoof.position.set(0, 2.02, -1.08);
  locomotive.add(cabRoof);

  // Cab windows (front twin dark glass + side panes w/ gradient reflection)
  for (const sx of [-0.34, 0.34]) {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.05), m.carGlass);
    fw.position.set(sx, 1.7, -0.49);
    locomotive.add(fw);
  }
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.56), m.warmWindow);
    sw.position.set(side * 0.69, 1.66, -1.08);
    locomotive.add(sw);
    const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 1.18), m.amberStripe);
    cabStripe.position.set(side * 0.705, 1.1, -1.08);
    locomotive.add(cabStripe);
  }

  // Iconic large glowing round front headlight bezel on red nose!
  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 22), m.amberStripe);
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 1.48, 1.76);
  const hlGlass = new THREE.Mesh(new THREE.CircleGeometry(0.2, 22), m.headlightGlow);
  hlGlass.position.set(0, 1.48, 1.855);
  locomotive.add(hlHousing, hlGlass);

  // Crisp front marker lamps seated flush directly on the red nose face
  for (const sx of [-0.42, 0.42]) {
    const mlRing = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), m.darkTrimBlack);
    mlRing.position.set(sx, 0.92, 1.804);
    const ml = new THREE.Mesh(new THREE.CircleGeometry(0.056, 14), m.headlightGlow);
    ml.position.set(sx, 0.92, 1.808);
    locomotive.add(mlRing, ml);
  }

  // Exhaust stack & roof horn
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 12), m.darkTrimBlack);
  exhaust.position.set(0, 2.08, 1.15);
  const horn = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.28), m.amberStripe);
  horn.position.set(0, 2.18, -0.78);
  locomotive.add(exhaust, horn);

  addShadowRecursive(locomotive);
  consist.add(locomotive);

  // === Helper: Blue Passenger Coach (#2563EB) ===
  const makeCoach = (zPos: number) => {
    const coach = new THREE.Group();
    coach.position.set(0, 0, zPos);
    coach.add(makeBogie(-1.2), makeBogie(1.2));

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 3.8), m.darkBodyRoad);
    chassis.position.set(0, 0.68, 0);
    coach.add(chassis);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.18, 3.74), m.coachBluePaint);
    body.position.set(0, 1.32, 0);
    coach.add(body);

    // Light slate curved roof (#CBD5E1) extruded cleanly along Z length
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.76, 0);
    roofShape.quadraticCurveTo(0, 0.28, 0.76, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 3.78,
      bevelEnabled: false,
      curveSegments: 16,
    });
    roofGeo.translate(0, 0, -1.89);
    const roof = new THREE.Mesh(roofGeo, m.trainCarBase);
    roof.position.set(0, 1.9, 0);
    coach.add(roof);

    // Plain solid empty gray roof boxes resting cleanly along the arched coach roof
    for (const rz of [-1.12, 0, 1.12]) {
      const box = new THREE.Mesh(makeCurvedRoofBox(0.56, 0.125, 0.56), m.coachRoofBoxGray);
      box.position.set(0, 2.01, rz);
      coach.add(box);
    }

    // Amber waist stripe (#F59E0B)
    const waist = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.085, 3.76), m.amberStripe);
    waist.position.set(0, 1.05, 0);
    coach.add(waist);

    // Silver upper trim stripe
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.51, 0.04, 3.76), m.trainCarBase);
    trim.position.set(0, 1.84, 0);
    coach.add(trim);

    // Glowing warm amber passenger windows along both sides
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.5), m.trainCarBase);
        winFrame.position.set(side * 0.74, 1.48, i * 0.65);
        const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.42), m.warmWindow);
        winGlass.position.set(side * 0.745, 1.48, i * 0.65);
        coach.add(winFrame, winGlass);
      }
      // Subtle recessed end door strips
      for (const dz of [-1.66, 1.66]) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.96, 0.28), m.trainCarBase);
        door.position.set(side * 0.74, 1.24, dz);
        coach.add(door);
      }
    }

    // Gangway bellows at ends
    for (const ez of [-1.92, 1.92]) {
      const bellow = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.02, 0.14), m.darkBodyRoad);
      bellow.position.set(0, 1.28, ez);
      coach.add(bellow);
    }

    addShadowRecursive(coach);
    return coach;
  };

  const coachA = makeCoach(-1.62);
  const coachB = makeCoach(-5.68);
  consist.add(coachA, coachB);
  root.add(consist);

  // Subtle amber & steel speed-streak lines along the track (shown ONLY while moving in Motion Loop)
  const motionLines = new THREE.Group();
  motionLines.visible = false;
  const streakAmberMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const streakCoolMat = new THREE.MeshBasicMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const len = 1.8 + (i % 3) * 0.9;
    const streak = new THREE.Mesh(
      new THREE.PlaneGeometry(0.055, len),
      i % 3 === 0 ? streakAmberMat : streakCoolMat,
    );
    streak.rotation.x = -Math.PI / 2;
    streak.position.set(side * (0.98 + (i % 2) * 0.16), 0.37, -7.2 + i * 2.1);
    motionLines.add(streak);
  }
  root.add(motionLines);

  // === Full Station Environment (shown in Isometric view!) ===
  const environment = new THREE.Group();

  // Ground dark base apron
  const ground = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.16, 19.0), m.bankDark);
  ground.position.set(0.9, -0.08, 0);
  ground.receiveShadow = true;
  environment.add(ground);

  // Platform 1 concrete slab (#E2E8F0) along +X side of track
  const platSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.72, 11.2), m.platformSlab);
  platSlab.position.set(2.95, 0.36, -0.8);
  platSlab.castShadow = true;
  platSlab.receiveShadow = true;
  environment.add(platSlab);

  // Bright amber tactile safety edge stripe (#F59E0B)
  const safetyStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 11.18), m.amberStripe);
  safetyStripe.position.set(1.58, 0.73, -0.8);
  environment.add(safetyStripe);

  // Platform canopy shelter (3 steel posts + sloped metal roof)
  for (const pz of [-4.2, -1.0, 2.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 12), m.darkBodyRoad);
    post.position.set(3.85, 1.88, pz);
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 0.12), m.darkBodyRoad);
    arm.position.set(2.95, 2.98, pz);
    arm.rotation.z = -0.14;
    environment.add(post, arm);
  }
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 8.6), m.trainCarBase);
  canopyRoof.position.set(2.85, 3.12, -1.0);
  canopyRoof.rotation.z = -0.14;
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;
  environment.add(canopyRoof);

  // Hanging "Platform 1" Sign
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.44, 0.08),
    [
      m.darkBodyRoad,
      m.darkBodyRoad,
      m.darkBodyRoad,
      m.darkBodyRoad,
      new THREE.MeshBasicMaterial({ map: textures.platformSign }),
      new THREE.MeshBasicMaterial({ map: textures.platformSign }),
    ],
  );
  signBoard.position.set(2.2, 2.48, 0.6);
  signBoard.rotation.y = Math.PI / 2;
  environment.add(signBoard);
  for (const sz of [0.1, 1.1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 6), m.darkBodyRoad);
    rod.position.set(2.2, 2.86, sz);
    environment.add(rod);
  }

  // Wooden Slatted Platform Bench (#5C3A21)
  const bench = new THREE.Group();
  bench.position.set(3.25, 0.72, 1.8);
  for (const bz of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.07), m.darkBodyRoad);
    leg.position.set(0, 0.21, bz);
    bench.add(leg);
  }
  for (const sx of [-0.14, 0, 0.14]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 1.45), m.sleepersWood);
    slat.position.set(sx, 0.44, 0);
    bench.add(slat);
  }
  for (const by of [0.64, 0.8]) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 1.45), m.sleepersWood);
    back.position.set(0.22, by, 0);
    bench.add(back);
  }
  addShadowRecursive(bench);
  environment.add(bench);

  // Trackside Red Signal Light Pole on -X side
  const sigPole = new THREE.Group();
  sigPole.position.set(-1.72, 0, 4.15);
  const sigBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.36), m.platformSlab);
  sigBase.position.y = 0.11;
  const sigMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 12), m.darkBodyRoad);
  sigMast.position.y = 1.38;
  const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.74, 0.26), m.darkBodyRoad);
  sigBox.position.set(0, 2.35, 0.08);
  const sigRed = new THREE.Mesh(new THREE.CircleGeometry(0.125, 16), m.redSignalGlow);
  sigRed.position.set(0, 2.52, 0.215);
  const sigDim = new THREE.Mesh(
    new THREE.CircleGeometry(0.105, 16),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }),
  );
  sigDim.position.set(0, 2.18, 0.215);
  const sigHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.135, 0.16, 14, 1, true, 0, Math.PI),
    m.darkBodyRoad,
  );
  sigHood.rotation.z = Math.PI / 2;
  sigHood.rotation.x = Math.PI / 2;
  sigHood.position.set(0, 2.53, 0.26);
  sigPole.add(sigBase, sigMast, sigBox, sigRed, sigDim, sigHood);
  addShadowRecursive(sigPole);
  environment.add(sigPole);

  root.add(environment);

  return { root, consist, locomotive, coachA, coachB, environment, trackOnly, motionLines, wheelAxles };
}

// =========================================================================
// 2. CAR & ROAD SYSTEM (Blue Car A + Red Car B + Road + Guardrails + Banks)
// =========================================================================
function buildSedan(
  paintMat: THREE.MeshPhysicalMaterial,
  m: ReturnType<typeof makeMaterials>,
): { car: THREE.Group; wheels: THREE.Group[] } {
  const car = new THREE.Group();
  const wheels: THREE.Group[] = [];

  // Extruded sleek sedan side profile (facing +Z: draw X=Z_length, Y=height, rotate Y=-PI/2)
  const prof = new THREE.Shape();
  prof.moveTo(-1.82, 0.24);
  prof.lineTo(1.78, 0.24);
  // Front bumper nose & rounded hood
  prof.quadraticCurveTo(1.94, 0.28, 1.94, 0.48);
  prof.quadraticCurveTo(1.92, 0.68, 1.72, 0.72);
  prof.lineTo(0.95, 0.78);
  // Sweeping windshield -> cabin roof -> fastback rear
  prof.lineTo(0.32, 1.24);
  prof.lineTo(-0.72, 1.24);
  prof.lineTo(-1.32, 0.8);
  prof.lineTo(-1.8, 0.76);
  prof.quadraticCurveTo(-1.95, 0.7, -1.94, 0.42);
  prof.quadraticCurveTo(-1.92, 0.26, -1.82, 0.24);
  prof.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(prof, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  bodyGeo.translate(0, 0, -0.66);
  bodyGeo.rotateY(-Math.PI / 2); // profile +X now points along +Z matching headlights & grille!
  const body = new THREE.Mesh(bodyGeo, paintMat);
  car.add(body);

  // Helper: rounded-corner flat glass shape matching sleek car A/C pillars
  const makeRoundedGlass = (w: number, h: number, r: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return new THREE.ShapeGeometry(s, 10);
  };

  // Jet-black curved-corner front windshield tucked neatly inside A-pillars
  const fGlass = new THREE.Mesh(makeRoundedGlass(1.22, 0.62, 0.08), m.carGlass);
  fGlass.position.set(0, 1.045, 0.692);
  fGlass.rotation.x = -0.94;
  car.add(fGlass);

  // Jet-black curved-corner rear window tucked neatly inside C-pillars
  const rGlass = new THREE.Mesh(makeRoundedGlass(1.2, 0.58, 0.08), m.carGlass);
  rGlass.position.set(0, 1.045, -1.068);
  rGlass.rotation.x = Math.PI + 0.9;
  car.add(rGlass);

  // FLUSH CURVED SIDE GREENHOUSE WINDOWS matching the exact sweeping arched roofline!
  const buildSideGreenhouse = (side: -1 | 1) => {
    const frontPane = new THREE.Shape();
    frontPane.moveTo(-0.08, 0.84);
    frontPane.lineTo(0.76, 0.84);
    frontPane.quadraticCurveTo(0.8, 0.84, 0.74, 0.9);
    frontPane.lineTo(0.32, 1.18);
    frontPane.quadraticCurveTo(0.28, 1.2, 0.2, 1.2);
    frontPane.lineTo(-0.08, 1.2);
    frontPane.closePath();

    const rearPane = new THREE.Shape();
    rearPane.moveTo(-0.18, 0.84);
    rearPane.lineTo(-0.18, 1.2);
    rearPane.lineTo(-0.62, 1.2);
    rearPane.quadraticCurveTo(-0.7, 1.2, -0.76, 1.16);
    rearPane.lineTo(-1.14, 0.9);
    rearPane.quadraticCurveTo(-1.18, 0.84, -1.08, 0.84);
    rearPane.closePath();

    const fgGeo = new THREE.ShapeGeometry(frontPane, 10);
    const rgGeo = new THREE.ShapeGeometry(rearPane, 10);
    if (side > 0) {
      fgGeo.rotateY(Math.PI / 2);
      rgGeo.rotateY(Math.PI / 2);
      fgGeo.scale(1, 1, -1); // +X profile -> +Z side face
      rgGeo.scale(1, 1, -1);
      // Correct outward winding for +X side!
      fgGeo.computeVertexNormals();
      rgGeo.computeVertexNormals();
    } else {
      fgGeo.rotateY(-Math.PI / 2);
      rgGeo.rotateY(-Math.PI / 2);
      fgGeo.scale(1, 1, 1);
      rgGeo.scale(1, 1, 1);
    }

    const matSide = m.carGlass.clone();
    matSide.side = THREE.DoubleSide;
    const fMesh = new THREE.Mesh(fgGeo, matSide);
    const rMesh = new THREE.Mesh(rgGeo, matSide);
    fMesh.position.x = side * 0.748;
    rMesh.position.x = side * 0.748;
    car.add(fMesh, rMesh);

    // Side wing mirrors (painted + dark glass backing)
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.12), paintMat);
    mirror.position.set(side * 0.82, 0.84, 0.56);
    car.add(mirror);

    // Subtle silver door handles
    for (const hz of [0.05, -0.68]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.032, 0.16), m.chrome);
      handle.position.set(side * 0.753, 0.68, hz);
      car.add(handle);
    }

    // Deep dark rocker skirt shadow band
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.075, 1.82), m.darkTrimBlack);
    skirt.position.set(side * 0.742, 0.275, -0.02);
    car.add(skirt);
  };
  buildSideGreenhouse(-1);
  buildSideGreenhouse(1);

  // Jet-black front grille + chrome bar + license plate
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.08), m.darkTrimBlack);
  grille.position.set(0, 0.52, 1.96);
  const grilleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.028, 0.095), m.chrome);
  grilleTrim.position.set(0, 0.56, 1.965);
  const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 0.08), m.darkTrimBlack);
  lowerIntake.position.set(0, 0.34, 1.95);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), m.trainCarBase);
  plate.position.set(0, 0.4, 1.99);
  car.add(grille, grilleTrim, lowerIntake, plate);

  // Glowing crisp headlights framed inside dark smoked-black housings
  for (const sx of [-0.52, 0.52]) {
    const hlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.165, 0.075), m.darkTrimBlack);
    hlBezel.position.set(sx, 0.58, 1.945);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.082), m.headlightGlow);
    hl.position.set(sx, 0.58, 1.95);
    const fogBezel = new THREE.Mesh(new THREE.CircleGeometry(0.068, 14), m.darkTrimBlack);
    fogBezel.position.set(sx, 0.34, 1.992);
    const fog = new THREE.Mesh(new THREE.CircleGeometry(0.046, 12), m.amberStripe);
    fog.position.set(sx, 0.34, 1.996);
    car.add(hlBezel, hl, fogBezel, fog);
  }

  // Rear dark trim bar + wrap-around amber/crimson tail bar (#F59E0B / #DC2626)
  const rearBezel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.15, 0.075), m.darkTrimBlack);
  rearBezel.position.set(0, 0.62, -1.945);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.082), m.amberStripe);
  tailBar.position.set(0, 0.62, -1.952);
  for (const sx of [-0.48, 0.48]) {
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.095, 0.09),
      new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#dc2626', emissiveIntensity: 0.95 }),
    );
    tl.position.set(sx, 0.62, -1.958);
    car.add(tl);
  }
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), m.trainCarBase);
  rearPlate.position.set(0, 0.42, -1.98);
  car.add(rearBezel, tailBar, rearPlate);

  // Subtle roof strip light matching spec sheet sedans
  const roofPod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.068, 0.18), m.trainCarBase);
  roofPod.position.set(0, 1.32, -0.1);
  car.add(roofPod);

  // 4 HIGH-DETAIL Sculpted Wheels (rounded shoulder rubber tire + inner brake rotor + 5-twin-spoke alloy rim!)
  const wheelPos: [number, number][] = [
    [-0.73, 1.15],
    [0.73, 1.15],
    [-0.73, -1.16],
    [0.73, -1.16],
  ];
  for (const [wx, wz] of wheelPos) {
    const side = wx < 0 ? -1 : 1;
    const wg = new THREE.Group();
    wg.position.set(wx, 0.34, wz);

    // Core deep-black rubber tire drum
    const tireCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.335, 0.335, 0.24, 28),
      m.tireRubber,
    );
    tireCore.rotation.z = Math.PI / 2;

    // Rounded rubber shoulder torus rings on outer & inner sidewalls
    for (const ts of [-0.085, 0.085]) {
      const shoulder = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.06, 12, 28),
        m.tireRubber,
      );
      shoulder.rotation.y = Math.PI / 2;
      shoulder.position.x = ts;
      wg.add(shoulder);
    }

    // Recessed dark brake rotor disc visible behind spokes
    const brakeDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.22, 20),
      m.darkBodyRoad,
    );
    brakeDisc.rotation.z = Math.PI / 2;

    // Outer metallic rim barrel lip
    const rimBarrel = new THREE.Mesh(
      new THREE.TorusGeometry(0.215, 0.022, 10, 26),
      m.chrome,
    );
    rimBarrel.rotation.y = Math.PI / 2;
    rimBarrel.position.x = side * 0.118;

    // Dark recessed lug ring & center metallic hub cap
    const lugRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.258, 14),
      m.darkTrimBlack,
    );
    lugRing.rotation.z = Math.PI / 2;
    const centerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.275, 14),
      m.chrome,
    );
    centerCap.rotation.z = Math.PI / 2;

    wg.add(tireCore, brakeDisc, rimBarrel, lugRing, centerCap);

    // 5 crisp sculpted twin-spokes
    for (let sp = 0; sp < 5; sp++) {
      const a = (sp / 5) * Math.PI * 2;
      for (const offset of [-0.07, 0.07]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.185, 0.028), m.chrome);
        spoke.position.set(
          side * 0.115,
          Math.cos(a + offset) * 0.125,
          Math.sin(a + offset) * 0.125,
        );
        spoke.rotation.x = a + offset;
        wg.add(spoke);
      }
    }
    car.add(wg);
    wheels.push(wg);
  }

  addShadowRecursive(car);
  return { car, wheels };
}

export function buildCarRoadSystem(textures: TransportTextures): CarSystemBundle {
  const m = makeMaterials(textures);
  const root = new THREE.Group();

  const blueBuilt = buildSedan(m.carBluePaint, m);
  const carBlue = blueBuilt.car;
  carBlue.position.set(-1.32, 0, 1.15);
  root.add(carBlue);

  const redBuilt = buildSedan(m.carRedPaint, m);
  const carRed = redBuilt.car;
  carRed.position.set(1.32, 0, -1.05);
  carRed.rotation.y = Math.PI; // Red oncoming car faces -Z
  root.add(carRed);

  // === Full Road & Guardrail Environment ===
  const environment = new THREE.Group();
  const roadLen = 15.0;
  const road = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, roadLen), m.roadAsphalt);
  road.position.y = -0.09;
  road.receiveShadow = true;
  environment.add(road);

  // Solid edge shoulder lines (#E2E8F0)
  for (const sx of [-2.52, 2.52]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.14, roadLen), m.platformSlab);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(sx, 0.006, 0);
    edge.receiveShadow = true;
    environment.add(edge);
  }

  // Dashed amber center lane markings (#F59E0B)
  for (let i = -5; i <= 5; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.85), m.amberStripe);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.008, i * 1.35);
    environment.add(dash);
  }

  // Soft headlight & taillight glow pools on the dark road surface
  const hlPoolMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    map: textures.lightPool,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const tlPoolMat = new THREE.MeshBasicMaterial({
    color: '#ef4444',
    map: textures.lightPool,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const makeCarGlow = (x: number, dir: 1 | -1) => {
    const glowGroup = new THREE.Group();
    glowGroup.position.set(x, 0, 0);
    const headPool = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.7), hlPoolMat);
    headPool.rotation.x = -Math.PI / 2;
    headPool.position.set(0, 0.011, dir * 2.55);
    const tailPool = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), tlPoolMat);
    tailPool.rotation.x = -Math.PI / 2;
    tailPool.position.set(0, 0.011, -dir * 1.95);
    glowGroup.add(headPool, tailPool);
    return glowGroup;
  };
  const carBlueGlow = makeCarGlow(-1.32, 1);
  carBlueGlow.position.z = 1.15;
  const carRedGlow = makeCarGlow(1.32, -1);
  carRedGlow.position.z = -1.05;
  environment.add(carBlueGlow, carRedGlow);

  // Metallic W-beam guardrails + posts + mossy grassy embankments
  for (const side of [-1, 1]) {
    const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, roadLen), m.railsSteel);
    railBeam.position.set(side * 2.86, 0.56, 0);
    railBeam.castShadow = true;
    environment.add(railBeam);

    for (let z = -6.4; z <= 6.5; z += 1.6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.12), m.trainCarBase);
      post.position.set(side * 2.94, 0.3, z);
      post.castShadow = true;
      environment.add(post);
    }

    // Layered grassy bank (#4D7C5B) atop dark slate edge (#1E293B)
    const bankBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, roadLen), m.bankDark);
    bankBase.position.set(side * 4.1, -0.25, 0);
    const grassSlope = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.36, roadLen), m.bankLight);
    grassSlope.position.set(side * 4.15, 0.04, 0);
    grassSlope.rotation.z = side * 0.16;
    grassSlope.receiveShadow = true;
    environment.add(bankBase, grassSlope);

    // Sculpted mossy rocks along road banks
    for (let k = 0; k < 4; k++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + (k % 2) * 0.18, 0), m.rockMat);
      rock.position.set(side * (3.75 + (k % 2) * 0.55), 0.22, -4.4 + k * 2.9);
      rock.scale.set(1.2, 0.72, 1.0);
      rock.rotation.set(k, k * 1.3, 0.4);
      rock.castShadow = true;
      rock.receiveShadow = true;
      environment.add(rock);
    }
  }

  root.add(environment);

  return {
    root,
    carBlue,
    carRed,
    carBlueWheels: blueBuilt.wheels,
    carRedWheels: redBuilt.wheels,
    carBlueGlow,
    carRedGlow,
    environment,
  };
}

// =========================================================================
// 3. BOAT & RIVER SYSTEM (Sharp-Bow Wooden Boat + Cabin + Water + Chevrons)
// =========================================================================
function buildSharpBoatHull(m: ReturnType<typeof makeMaterials>): THREE.Group {
  const hullGroup = new THREE.Group();

  // Mathematical lofted hull with a RAZOR-SHARP vertical pointed bow tip at +Z!
  const uSteps = 22;
  const vSteps = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const evalHullPoint = (u: number, v: number, side: number): [number, number, number] => {
    // u = 0 (stern transom at z = -1.85), u = 1 (sharp pointed bow stem at z = +2.05)
    // v = 0 (keel centerline), v = 1 (upper gunwale sheer edge)
    const halfBeamAtSheer =
      u < 0.35
        ? 0.68 + Math.sin((u / 0.35) * (Math.PI / 2)) * 0.24
        : 0.92 * Math.pow(Math.max(0, 1 - (u - 0.35) / 0.65), 0.76);

    const zKeel = THREE.MathUtils.lerp(-1.82, 1.72, u);
    const zSheer = THREE.MathUtils.lerp(-1.88, 2.18, u);
    const z = THREE.MathUtils.lerp(zKeel, zSheer, Math.pow(v, 0.85));

    // Gentle upward bow sheer lift matching fishing boat silhouette
    const ySheer = 0.72 + Math.pow(u, 2.1) * 0.22;
    const yKeel = -0.18 + Math.pow(u, 2.4) * 0.08;
    const y = THREE.MathUtils.lerp(yKeel, ySheer, v);

    // Flared topsides curve cleanly into sharp keel chine & sharp bow tip (0.0!)
    const flare = Math.pow(v, 0.52);
    const x = side * halfBeamAtSheer * flare;
    return [x, y, z];
  };

  // Build both port (-1) and starboard (+1) outer hull surfaces with outward normals
  for (const side of [-1, 1]) {
    const baseOffset = positions.length / 3;
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      for (let iv = 0; iv <= vSteps; iv++) {
        const v = iv / vSteps;
        const [x, y, z] = evalHullPoint(u, v, side);
        positions.push(x, y, z);
        uvs.push(u * 2.0, v);
      }
    }
    for (let iu = 0; iu < uSteps; iu++) {
      for (let iv = 0; iv < vSteps; iv++) {
        const a = baseOffset + iu * (vSteps + 1) + iv;
        const b = baseOffset + (iu + 1) * (vSteps + 1) + iv;
        const c = baseOffset + (iu + 1) * (vSteps + 1) + (iv + 1);
        const d = baseOffset + iu * (vSteps + 1) + (iv + 1);
        if (side > 0) {
          indices.push(a, c, b, a, d, c);
        } else {
          indices.push(a, b, c, a, c, d);
        }
      }
    }
  }

  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hullGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  hullGeo.setIndex(indices);
  hullGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(hullGeo, m.boatHullWood);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  hullGroup.add(hullMesh);

  // Flat wooden stern transom sealing u = 0 completely into the hull shell
  const transomShape = new THREE.Shape();
  for (let iv = 0; iv <= vSteps; iv++) {
    const [x, y] = evalHullPoint(0, iv / vSteps, 1);
    if (iv === 0) transomShape.moveTo(x * 1.01, y);
    else transomShape.lineTo(x * 1.01, y);
  }
  for (let iv = vSteps; iv >= 0; iv--) {
    const [x, y] = evalHullPoint(0, iv / vSteps, -1);
    transomShape.lineTo(x * 1.01, y);
  }
  transomShape.closePath();
  const transomGeo = new THREE.ExtrudeGeometry(transomShape, { depth: 0.16, bevelEnabled: false });
  const transom = new THREE.Mesh(transomGeo, m.boatHullWood);
  transom.position.z = -1.91;
  hullGroup.add(transom);

  // Planked wooden top deck computed from the EXACT hull cross-section at y = 0.62
  // Inset slightly inside the hull skin so the deck never pokes through OR leaves a water gap!
  const deckY = 0.62;
  const evalDeckPoint = (u: number, side: number): [number, number] => {
    const ySheer = 0.72 + Math.pow(u, 2.1) * 0.22;
    const yKeel = -0.18 + Math.pow(u, 2.4) * 0.08;
    const vDeck = THREE.MathUtils.clamp((deckY - yKeel) / Math.max(0.01, ySheer - yKeel), 0.12, 0.99);
    const [x, , z] = evalHullPoint(u, vDeck, side);
    const insetX = u < 0.96 ? 0.965 : 0.85;
    const insetZ = u > 0.85 ? z - (u - 0.85) * 0.12 : z;
    return [x * insetX, insetZ];
  };
  const deckShape = new THREE.Shape();
  for (let iu = 0; iu <= uSteps; iu++) {
    const [x, z] = evalDeckPoint(iu / uSteps, 1);
    if (iu === 0) deckShape.moveTo(x, -z);
    else deckShape.lineTo(x, -z);
  }
  for (let iu = uSteps; iu >= 0; iu--) {
    const [x, z] = evalDeckPoint(iu / uSteps, -1);
    deckShape.lineTo(x, -z);
  }
  deckShape.closePath();
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.05, bevelEnabled: false });
  deckGeo.rotateX(-Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, m.boatDeckWood);
  deck.position.y = deckY - 0.04;
  deck.receiveShadow = true;
  hullGroup.add(deck);

  // Inner sheer lining tucked strictly beneath the foredeck so bow interior is completely opaque & watertight
  const bowLiner = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.58, 12),
    m.boatHullWood,
  );
  bowLiner.scale.set(0.55, 0.85, 0.35);
  bowLiner.rotation.x = Math.PI / 2;
  bowLiner.position.set(0, 0.52, 1.66);
  hullGroup.add(bowLiner);

  // Crisp thick gunwale cap rail seated FLUSH on both curved sheer edges (no gap to hull!)
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let iu = 0; iu <= uSteps; iu++) {
      const [x, y, z] = evalHullPoint(iu / uSteps, 1.0, side);
      pts.push(new THREE.Vector3(x * 0.995, y + 0.005, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.06, 8, false), m.boatTrimWood);
    hullGroup.add(rail);

    // Lower rubbing strake molding hugging the sheer line tightly
    const strakePts: THREE.Vector3[] = [];
    for (let iu = 0; iu <= uSteps; iu++) {
      const [x, y, z] = evalHullPoint(iu / uSteps, 0.84, side);
      strakePts.push(new THREE.Vector3(x * 1.008, y, z));
    }
    const strakeCurve = new THREE.CatmullRomCurve3(strakePts);
    const strake = new THREE.Mesh(
      new THREE.TubeGeometry(strakeCurve, 24, 0.028, 6, false),
      m.boatTrimWood,
    );
    hullGroup.add(strake);
  }

  // Solid wooden bow stem vertical cap bar sealing the razor-sharp bow tip seam!
  const bowStem = new THREE.Mesh(new THREE.BoxGeometry(0.088, 1.15, 0.11), m.boatTrimWood);
  bowStem.position.set(0, 0.42, 1.95);
  bowStem.rotation.x = 0.42;
  hullGroup.add(bowStem);

  // Raised wooden cargo hatch box on foredeck
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.64), m.boatDeckWood);
  hatch.position.set(0, 0.74, 0.85);
  const hatchLid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.7), m.boatTrimWood);
  hatchLid.position.set(0, 0.87, 0.85);
  hullGroup.add(hatch, hatchLid);

  // Small rudder blade beneath stern transom
  const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.34), m.boatTrimWood);
  rudder.position.set(0, -0.02, -1.96);
  hullGroup.add(rudder);

  return hullGroup;
}

function makeLifebuoy(m: ReturnType<typeof makeMaterials>): THREE.Group {
  const buoy = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 12, 22), m.amberStripe);
  buoy.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.08, 0.125), m.boatCabinWhite);
    band.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0);
    band.rotation.z = a;
    buoy.add(band);
  }
  return buoy;
}

export function buildBoatRiverSystem(textures: TransportTextures): BoatSystemBundle {
  const m = makeMaterials(textures);
  const root = new THREE.Group();

  // === Wooden Boat w/ Sharp Bow Tip ===
  const boat = new THREE.Group();
  boat.add(buildSharpBoatHull(m));

  // White Wheelhouse Cabin (#F8FAFC)
  const cabin = new THREE.Group();
  cabin.position.set(0, 0.62, -0.35);

  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.92, 1.32), m.boatCabinWhite);
  cabinBody.position.y = 0.46;
  cabin.add(cabinBody);

  // Overhanging crisp white flat cabin roof with trim molding strictly below top face (zero z-fighting!)
  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.055, 1.58), m.boatTrimWood);
  roofRim.position.y = 0.935;
  cabin.add(roofRim);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.54), m.boatCabinWhite);
  cabinRoof.position.y = 1.0;
  cabin.add(cabinRoof);

  // Recessed dark bridge windows (front twin, side panes, rear pane)
  for (const sx of [-0.28, 0.28]) {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.06), m.carGlass);
    fw.position.set(sx, 0.66, 0.66);
    cabin.add(fw);
  }
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.72), m.carGlass);
    sw.position.set(side * 0.57, 0.66, 0.08);
    cabin.add(sw);
    // Warm wooden cabin side door frame
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.28), m.boatTrimWood);
    door.position.set(side * 0.575, 0.32, -0.44);
    cabin.add(door);
  }
  const rw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.06), m.carGlass);
  rw.position.set(0, 0.66, -0.66);
  cabin.add(rw);

  // Warm wood roof mast + crossbar + amber beacon light
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.76, 8), m.boatDeckWood);
  mast.position.set(0, 1.36, 0.14);
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.04), m.boatDeckWood);
  crossBar.position.set(0, 1.56, 0.14);
  const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), m.headlightGlow);
  mastLight.position.set(0, 1.76, 0.14);
  cabin.add(mast, crossBar, mastLight);

  boat.add(cabin);

  // Iconic orange/white lifebuoys mounted on starboard hull side AND rear transom!
  const buoySide = makeLifebuoy(m);
  buoySide.position.set(0.84, 0.5, -0.95);
  buoySide.rotation.y = Math.PI / 2;
  const buoyPort = makeLifebuoy(m);
  buoyPort.position.set(-0.84, 0.5, -0.95);
  buoyPort.rotation.y = -Math.PI / 2;
  const buoyRear = makeLifebuoy(m);
  buoyRear.position.set(0, 0.48, -1.97);
  boat.add(buoySide, buoyPort, buoyRear);

  addShadowRecursive(boat);
  root.add(boat);

  // === Full River Water Surface (shown in all views; subtle framing!) ===
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 16.0), m.riverWater);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.0;
  waterPlane.receiveShadow = true;
  root.add(waterPlane);

  // === River Environment (Wake Foam + Cyan Chevrons + Grassy Banks + Boulders) ===
  const environment = new THREE.Group();

  // White wave wake foam (hidden when staying still; shown & animated ONLY while moving!)
  const wake = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 5.4),
    new THREE.MeshBasicMaterial({
      map: textures.wakeFoam,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.scale.y = -1; // Align V-bow splash right onto the leading +Z sharp bow tip
  wake.position.set(0, 0.022, -0.15);
  wake.visible = false;
  environment.add(wake);

  // Bright cyan flow chevron arrows ("bottom lines" — hidden when still; scroll ONLY while moving!)
  const chevMat = new THREE.MeshBasicMaterial({
    map: textures.chevronArrow,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const chevrons: THREE.Mesh[] = [];
  for (const [cx, cz] of [
    [-1.48, -5.2],
    [1.42, -1.6],
    [-1.48, 2.0],
    [1.42, 5.4],
  ]) {
    const chev = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.72), chevMat);
    chev.rotation.x = -Math.PI / 2;
    chev.rotation.z = -Math.PI / 2; // Arrow points cleanly along +Z current
    chev.position.set(cx, 0.03, cz);
    chev.visible = false;
    environment.add(chev);
    chevrons.push(chev);
  }

  // Layered grassy river banks (#4D7C5B) atop dark slate base (#1E293B) & boulders (#64748B)
  for (const side of [-1, 1]) {
    const bankCliff = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 16.0), m.bankDark);
    bankCliff.position.set(side * 4.5, -0.05, 0);
    const bankTop = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.36, 16.0), m.bankLight);
    bankTop.position.set(side * 4.4, 0.44, 0);
    bankTop.rotation.z = side * -0.1;
    bankTop.receiveShadow = true;
    environment.add(bankCliff, bankTop);

    // Sculpted riverbank boulders
    for (let k = 0; k < 5; k++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (k % 3) * 0.16, 0), m.rockMat);
      rock.position.set(side * (2.9 + (k % 2) * 0.65), 0.34, -5.2 + k * 2.6);
      rock.scale.set(1.25, 0.72, 1.1);
      rock.rotation.set(k * 0.7, k * 1.1, 0.2);
      rock.castShadow = true;
      rock.receiveShadow = true;
      environment.add(rock);
    }

    // Crisp grass blade clusters along water edge
    for (let g = 0; g < 6; g++) {
      const tuft = new THREE.Group();
      tuft.position.set(side * (2.7 + (g % 2) * 0.5), 0.54, -4.4 + g * 1.85);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 5), m.bankLight);
        blade.position.set((b - 1) * 0.08, 0.2, (b % 2) * 0.06);
        blade.rotation.z = (b - 1) * 0.28;
        blade.castShadow = true;
        tuft.add(blade);
      }
      environment.add(tuft);
    }
  }

  root.add(environment);

  return {
    root,
    boat,
    environment,
    waterPlane,
    wake,
    chevrons,
    waterRipple: textures.waterRipple,
    waterBump: textures.waterBump,
  };
}
