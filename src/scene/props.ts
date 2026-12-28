import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface SitePropsResult {
  group: THREE.Group;
  wheelbarrow: THREE.Group;
  wheelbarrowWheel: THREE.Object3D;
  wheelbarrowGripL: THREE.Object3D;
  wheelbarrowGripR: THREE.Object3D;
  wheelbarrowRestPos: THREE.Vector3;
  wallMortarBed: THREE.Mesh;
  turntablePedestal: THREE.Group;
  stations: {
    buildWall: { x: number; z: number; yaw: number };
    sandPile: { x: number; z: number; yaw: number };
    sitBlock: { x: number; z: number; yaw: number; sitSeatY: number };
    desk: { x: number; z: number; yaw: number };
    handoffA: { x: number; z: number; yaw: number };
    handoffB: { x: number; z: number; yaw: number };
  };
  dispose: () => void;
}

const stdMat = (color: number | string, roughness = 0.72, metalness = 0.04) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function buildBrickWallWithMortar(textures: ProceduralTextureSet): {
  group: THREE.Group;
  mortarBed: THREE.Mesh;
} {
  const g = new THREE.Group();
  // Concrete plinth base
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.14, 0.44),
    new THREE.MeshStandardMaterial({
      map: textures.concrete,
      roughnessMap: textures.concreteRough,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Recessed mortar core
  const mortar = new THREE.Mesh(
    new THREE.BoxGeometry(2.42, 0.94, 0.25),
    stdMat('#c8c3b8', 0.94, 0.0),
  );
  mortar.position.y = 0.61;
  mortar.castShadow = true;
  mortar.receiveShadow = true;
  g.add(mortar);

  // Instanced beveled terracotta bricks in running bond (high-craft look!)
  const brickW = 0.36;
  const brickH = 0.14;
  const brickD = 0.29;
  const rows = 7;
  const cols = 6;
  const brickGeo = new THREE.BoxGeometry(brickW, brickH, brickD);
  const brickMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.78,
    metalness: 0.02,
  });

  // Skip a couple top bricks on the right side so it looks actively under construction!
  const positions: { x: number; y: number; z: number; color: string }[] = [];
  const palette = ['#c65a2b', '#d97706', '#b85024', '#cf6728', '#d26b2a'];
  for (let r = 0; r < rows; r++) {
    const isTop = r === rows - 1;
    const isOffset = r % 2 === 1;
    for (let c = 0; c < cols; c++) {
      if (isTop && c >= 4) continue; // active construction notch!
      const x = -1.0 + c * 0.39 + (isOffset ? 0.17 : 0);
      if (x > 1.06) continue;
      const y = 0.22 + r * 0.156;
      const col = palette[(r * 7 + c * 3) % palette.length];
      positions.push({ x, y, z: 0, color: col });
    }
  }

  const inst = new THREE.InstancedMesh(brickGeo, brickMat, positions.length);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const mat4 = new THREE.Matrix4();
  const color = new THREE.Color();
  positions.forEach((p, i) => {
    mat4.makeTranslation(p.x, p.y, p.z);
    inst.setMatrixAt(i, mat4);
    color.set(p.color);
    inst.setColorAt(i, color);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  // Active mortar bed inside missing notch c=4 (wall-local x = +0.56, resting cleanly on row r=5 top y=1.07)
  const mortarMat = stdMat('#d1cbc0', 0.95, 0.0);
  const mortarBed = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.022, 0.27), mortarMat);
  mortarBed.position.set(0.56, 1.079, 0);
  mortarBed.receiveShadow = true;
  g.add(mortarBed);

  // Small fresh mortar supply dab waiting on adjacent open notch c=5 (wall-local x = +0.92)
  const mortarSupply = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mortarMat);
  mortarSupply.scale.set(1.05, 0.42, 0.95);
  mortarSupply.position.set(0.92, 1.088, 0);
  mortarSupply.castShadow = true;
  mortarSupply.receiveShadow = true;
  g.add(mortarSupply);

  return { group: g, mortarBed };
}

function buildBrickPallet(brickColors: string[], rows = 3): THREE.Group {
  const g = new THREE.Group();
  const woodMat = stdMat('#b48246', 0.82, 0.02);
  const darkWood = stdMat('#8d6030', 0.86, 0.02);

  // Slatted wooden pallet base
  for (const z of [-0.38, 0, 0.38]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.1), darkWood);
    runner.position.set(0, 0.05, z);
    runner.castShadow = true;
    runner.receiveShadow = true;
    g.add(runner);
  }
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.032, 0.16), woodMat);
    slat.position.set(0, 0.116, i * 0.21);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }

  // Stacked bricks neatly on pallet
  const bGeo = new THREE.BoxGeometry(0.32, 0.13, 0.17);
  const bMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.74, metalness: 0.03 });
  const list: { x: number; y: number; z: number; col: string }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        if (r === rows - 1 && ix === 1 && iz === 1) continue; // a couple bricks removed by workers
        list.push({
          x: ix * 0.34,
          y: 0.2 + r * 0.138,
          z: iz * 0.2,
          col: brickColors[(r + ix + iz + 6) % brickColors.length],
        });
      }
    }
  }
  const inst = new THREE.InstancedMesh(bGeo, bMat, list.length);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  list.forEach((p, idx) => {
    m.makeTranslation(p.x, p.y, p.z);
    inst.setMatrixAt(idx, m);
    c.set(p.col);
    inst.setColorAt(idx, c);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  return g;
}

function buildCementBags(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({
    map: textures.cementBag,
    roughness: 0.88,
    metalness: 0.0,
  });
  for (let i = 0; i < 3; i++) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.56), bagMat);
    bag.position.set((i % 2) * 0.04, 0.1 + i * 0.195, (i === 1 ? -0.02 : 0.02));
    bag.rotation.y = (i - 1) * 0.07;
    bag.castShadow = true;
    bag.receiveShadow = true;
    g.add(bag);

    // Pillowy crimped ends
    for (const s of [-1, 1]) {
      const end = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.52, 10), bagMat);
      end.rotation.x = Math.PI / 2;
      end.scale.set(0.65, 1.0, 1.0);
      end.position.set(s * 0.46 + (i % 2) * 0.04, 0.1 + i * 0.195, (i === 1 ? -0.02 : 0.02));
      end.rotation.y = (i - 1) * 0.07;
      g.add(end);
    }
  }
  return g;
}

function buildWheelbarrow(): {
  group: THREE.Group;
  wheel: THREE.Object3D;
  gripL: THREE.Object3D;
  gripR: THREE.Object3D;
} {
  const group = new THREE.Group();
  const yellowMat = stdMat('#f59e0b', 0.34, 0.22);
  const frameMat = stdMat('#27303f', 0.48, 0.58);
  const tireMat = stdMat('#1c2026', 0.86, 0.05);
  const rimMat = stdMat('#cbd5e1', 0.28, 0.82);
  const gripMat = stdMat('#1e293b', 0.82, 0.02);

  // Tapered hopper tray (open-top angled steel bucket matching Image 1!)
  const trayOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.3, 0.36, 4), yellowMat);
  trayOuter.rotation.y = Math.PI / 4;
  trayOuter.scale.set(1.05, 1.0, 1.38);
  trayOuter.position.set(0, 0.52, 0.22);
  trayOuter.castShadow = true;
  trayOuter.receiveShadow = true;
  group.add(trayOuter);

  // Load of terracotta & orange bricks resting inside tray
  const bMat = stdMat('#d97706', 0.78, 0.02);
  const bPositions = [
    [-0.12, 0.72, 0.14],
    [0.14, 0.72, 0.16],
    [0.0, 0.75, 0.32],
    [-0.04, 0.83, 0.22],
  ];
  for (const [bx, by, bz] of bPositions) {
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), bMat);
    brick.position.set(bx, by, bz);
    brick.rotation.y = Math.random() * 0.4 - 0.2;
    brick.castShadow = true;
    group.add(brick);
  }

  // Twin tubular frame rails + rear handles
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.26, 0.6, -0.56), // Handle grip
      new THREE.Vector3(s * 0.22, 0.42, -0.15),
      new THREE.Vector3(s * 0.14, 0.28, 0.58), // Front axle fork
    ]);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.026, 8, false), frameMat);
    rail.castShadow = true;
    group.add(rail);

    // Rubber handle grip
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 10), gripMat);
    grip.rotation.x = Math.PI / 2 - 0.32;
    grip.position.set(s * 0.26, 0.61, -0.58);
    group.add(grip);

    // Rear support leg
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), frameMat);
    leg.position.set(s * 0.21, 0.21, -0.16);
    leg.rotation.z = s * 0.16;
    leg.castShadow = true;
    group.add(leg);
  }

  // Crossbar between rear legs
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), frameMat);
  cross.rotation.z = Math.PI / 2;
  cross.position.set(0, 0.18, -0.16);
  group.add(cross);

  // Spinning front rubber tire & wheel
  const wheel = new THREE.Group();
  wheel.position.set(0, 0.24, 0.58);
  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.068, 12, 24), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 14), rimMat);
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.04), frameMat);
  wheel.add(spoke);
  group.add(wheel);

  // Exact rubber grip anchor points matching character armL (-X) and armR (+X)
  const gripL = new THREE.Object3D();
  gripL.position.set(-0.26, 0.62, -0.58);
  const gripR = new THREE.Object3D();
  gripR.position.set(0.26, 0.62, -0.58);
  group.add(gripL, gripR);

  return { group, wheel, gripL, gripR };
}

function buildMetalBucket(): THREE.Group {
  const g = new THREE.Group();
  const metal = stdMat('#94a3b8', 0.34, 0.82);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 8, 22), metal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  g.add(rim);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.42, 20), metal);
  body.position.y = 0.21;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Wet mortar inside bucket
  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.17, 0.04, 18), stdMat('#64748b', 0.9, 0.04));
  mortar.position.y = 0.34;
  g.add(mortar);

  // Wire bail handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.009, 6, 18, Math.PI), stdMat('#cbd5e1', 0.25, 0.9));
  handle.position.y = 0.41;
  handle.rotation.x = -0.35;
  g.add(handle);

  return g;
}

function buildTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const orange = stdMat('#ea580c', 0.38, 0.06);
  const white = stdMat('#f1f5f9', 0.32, 0.12);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.38), orange);
  base.position.y = 0.0275;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.155, 0.54, 18), orange);
  cone.position.y = 0.31;
  cone.castShadow = true;
  cone.receiveShadow = true;
  g.add(cone);

  // Reflective white collar band
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.14, 18), white);
  collar.position.y = 0.34;
  g.add(collar);

  return g;
}

function buildScaffolding(): THREE.Group {
  const g = new THREE.Group();
  const steel = stdMat('#8b97a8', 0.32, 0.8);
  const plank = stdMat('#c89252', 0.82, 0.02);

  const w = 1.9;
  const d = 0.95;
  const h = 2.65;

  // 4 vertical steel posts
  for (const sx of [-w / 2, w / 2]) {
    for (const sz of [-d / 2, d / 2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, h, 10), steel);
      post.position.set(sx, h / 2, sz);
      post.castShadow = true;
      post.receiveShadow = true;
      g.add(post);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), steel);
      foot.position.set(sx, 0.02, sz);
      g.add(foot);
    }
    // End rungs
    for (const ry of [0.85, 1.75, 2.55]) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, d, 8), steel);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(sx, ry, 0);
      g.add(rung);
    }
  }

  // Front & back horizontal ledger rails + diagonal X-braces
  for (const sz of [-d / 2, d / 2]) {
    for (const ry of [1.2, 2.58]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w, 8), steel);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, ry, sz);
      g.add(rail);
    }
    const diagLen = Math.hypot(w, 1.2);
    const diagAngle = Math.atan2(1.2, w);
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, diagLen, 6), steel);
    brace.rotation.z = Math.PI / 2 - diagAngle;
    brace.position.set(0, 0.72, sz);
    g.add(brace);
  }

  // Two weathered timber plank decks
  for (const py of [1.24, 2.1]) {
    for (const pz of [-0.26, 0, 0.26]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.055, 0.22), plank);
      board.position.set(0, py, pz);
      board.castShadow = true;
      board.receiveShadow = true;
      g.add(board);
    }
  }

  return g;
}

function buildConcreteBuildingWIP(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const concMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    roughnessMap: textures.concreteRough,
    roughness: 0.88,
    metalness: 0.02,
  });
  const slabDark = stdMat('#828b99', 0.9, 0.02);
  const rebarMat = stdMat('#5b6472', 0.42, 0.76);
  const woodBeam = stdMat('#b87c42', 0.82, 0.02);

  // Thick foundation slab
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 3.6), slabDark);
  foundation.position.y = 0.12;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  g.add(foundation);

  // Upper slab beam frame
  const topY = 2.42;
  // Back solid wall with two window openings constructed cleanly from modular panels
  const backL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.18, 0.22), concMat);
  backL.position.set(-1.75, 1.33, -1.55);
  backL.castShadow = true;
  backL.receiveShadow = true;
  g.add(backL);

  const backMid = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.18, 0.22), concMat);
  backMid.position.set(0.0, 1.33, -1.55);
  backMid.castShadow = true;
  backMid.receiveShadow = true;
  g.add(backMid);

  const backR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.18, 0.22), concMat);
  backR.position.set(1.75, 1.33, -1.55);
  backR.castShadow = true;
  backR.receiveShadow = true;
  g.add(backR);

  // Back top lintel beam
  const backTop = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.42, 0.24), concMat);
  backTop.position.set(0, 2.24, -1.55);
  backTop.castShadow = true;
  g.add(backTop);

  // Back low sill under windows
  const backSill = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.65, 0.24), concMat);
  backSill.position.set(0, 0.56, -1.55);
  backSill.receiveShadow = true;
  g.add(backSill);

  // Left & Right side walls with wide doorway/window frames
  for (const sx of [-2.35, 2.35]) {
    const colF = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 0.28), concMat);
    colF.position.set(sx, 1.34, 1.55);
    colF.castShadow = true;
    g.add(colF);

    const sideBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.18, 1.35), concMat);
    sideBack.position.set(sx, 1.33, -0.88);
    sideBack.castShadow = true;
    sideBack.receiveShadow = true;
    g.add(sideBack);

    const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 3.38), concMat);
    sideTop.position.set(sx, 2.25, 0);
    sideTop.castShadow = true;
    g.add(sideTop);
  }

  // Front open-plan framing columns & top tie beam (shows interior depth!)
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(4.98, 0.36, 0.3), concMat);
  frontBeam.position.set(0, 2.26, 1.55);
  frontBeam.castShadow = true;
  g.add(frontBeam);

  // Central front doorway framing pier + recessed wood door panel inside!
  const midCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.16, 0.32), concMat);
  midCol.position.set(-0.65, 1.32, 1.55);
  midCol.castShadow = true;
  g.add(midCol);

  const innerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.58, 0.08), woodBeam);
  innerDoor.position.set(-1.35, 1.02, -1.4);
  g.add(innerDoor);

  // Partial upper deck slab casting cool architectural shadows
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.16, 3.4), slabDark);
  roofDeck.position.set(0, topY + 0.08, 0);
  roofDeck.castShadow = true;
  roofDeck.receiveShadow = true;
  g.add(roofDeck);

  // Vertical steel rebar bundles sticking out of every structural column corner (signature detail from Image 1!)
  const rebarCols: [number, number][] = [
    [-2.35, 1.55],
    [-0.65, 1.55],
    [2.35, 1.55],
    [-2.35, -1.55],
    [0.0, -1.55],
    [2.35, -1.55],
  ];
  const barGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.78, 6);
  const bars = new THREE.InstancedMesh(barGeo, rebarMat, rebarCols.length * 4);
  bars.castShadow = true;
  const mat4 = new THREE.Matrix4();
  let bi = 0;
  for (const [cx, cz] of rebarCols) {
    for (const ox of [-0.075, 0.075]) {
      for (const oz of [-0.075, 0.075]) {
        mat4.makeTranslation(cx + ox, topY + 0.52, cz + oz);
        bars.setMatrixAt(bi++, mat4);
      }
    }
  }
  bars.instanceMatrix.needsUpdate = true;
  bars.computeBoundingSphere();
  g.add(bars);

  return g;
}

function buildSandPile(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: textures.sand,
    bumpMap: textures.sandBump,
    bumpScale: 0.04,
    roughness: 0.96,
    metalness: 0.0,
  });
  const mound = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.74, 24, 6), mat);
  mound.scale.set(1.12, 0.85, 0.96);
  mound.position.y = 0.28;
  mound.castShadow = true;
  mound.receiveShadow = true;
  g.add(mound);

  // Soft skirt ring blending cleanly into ground
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.48, 0.09, 24), mat);
  skirt.scale.set(1.12, 1.0, 0.96);
  skirt.position.y = 0.045;
  skirt.receiveShadow = true;
  g.add(skirt);
  return g;
}

function buildCautionSign(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({
    map: textures.cautionSign,
    roughness: 0.42,
    metalness: 0.05,
  });
  const yellow = stdMat('#f59e0b', 0.4, 0.05);

  const front = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.04), [yellow, yellow, yellow, yellow, boardMat, yellow]);
  front.position.set(0, 0.37, 0.14);
  front.rotation.x = -0.22;
  front.castShadow = true;
  g.add(front);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.04), [yellow, yellow, yellow, yellow, yellow, boardMat]);
  back.position.set(0, 0.37, -0.14);
  back.rotation.x = 0.22;
  back.castShadow = true;
  g.add(back);

  return g;
}

function buildInterviewerDesk(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.walnutWood,
    roughness: 0.52,
    metalness: 0.04,
  });
  const darkMetal = stdMat('#1e293b', 0.38, 0.6);
  const leather = stdMat('#4a2f22', 0.62, 0.05);

  // Subtle rounded studio platform beneath desk & chair
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.06, 36), stdMat('#283344', 0.7, 0.18));
  pad.position.set(0, 0.03, 0.22);
  pad.receiveShadow = true;
  g.add(pad);

  // Executive Walnut Desk (placed slightly in front of chair)
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.92), woodMat);
  deskTop.position.set(0, 0.78, 0.72);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  g.add(deskTop);

  // Front modesty panel
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 0.06), stdMat('#69452c', 0.62, 0.03));
  panel.position.set(0, 0.43, 1.06);
  panel.castShadow = true;
  g.add(panel);

  // Side legs
  for (const sx of [-0.9, 0.9]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.82), darkMetal);
    leg.position.set(sx, 0.39, 0.72);
    leg.castShadow = true;
    g.add(leg);
  }

  // Dark ceramic Coffee Mug with Amber "P" Logo on desk!
  const mug = new THREE.Group();
  mug.position.set(-0.56, 0.9, 0.66);
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.15, 18), stdMat('#18202c', 0.28, 0.12));
  mugBody.castShadow = true;
  mug.add(mugBody);
  const mugLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.095, 0.095),
    new THREE.MeshBasicMaterial({ map: textures.patternifyBadge, transparent: true }),
  );
  mugLogo.position.set(0, 0.0, 0.076);
  mug.add(mugLogo);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 14, Math.PI), stdMat('#18202c', 0.28, 0.12));
  mugHandle.rotation.z = Math.PI / 2;
  mugHandle.position.set(-0.075, 0, 0);
  mug.add(mugHandle);
  g.add(mug);

  // Desk stand tablet angled toward presenter
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.36), stdMat('#1e293b', 0.32, 0.38));
  laptopBase.position.set(0.18, 0.835, 0.68);
  g.add(laptopBase);
  const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.025), stdMat('#1e293b', 0.32, 0.38));
  laptopLid.position.set(0.18, 0.99, 0.84);
  laptopLid.rotation.x = -0.25;
  g.add(laptopLid);
  const lidLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.18),
    new THREE.MeshBasicMaterial({ map: textures.patternifyBadge, transparent: true }),
  );
  lidLogo.position.set(0.18, 0.99, 0.855);
  lidLogo.rotation.x = -0.25;
  g.add(lidLogo);

  // Tufted Dark Leather Swivel Executive Chair behind desk
  const chair = new THREE.Group();
  chair.position.set(0, 0.06, -0.05);
  const basePole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.36, 12), darkMetal);
  basePole.position.y = 0.18;
  chair.add(basePole);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.36), darkMetal);
    arm.position.set(Math.sin(a) * 0.18, 0.05, Math.cos(a) * 0.18);
    arm.rotation.y = a;
    chair.add(arm);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.62), leather);
  seat.position.y = 0.38;
  seat.castShadow = true;
  chair.add(seat);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 0.14), leather);
  backrest.position.set(0, 0.84, -0.28);
  backrest.rotation.x = -0.08;
  backrest.castShadow = true;
  chair.add(backrest);
  const headCushion = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.15), stdMat('#5b3b2a', 0.58, 0.05));
  headCushion.position.set(0, 1.24, -0.3);
  chair.add(headCushion);
  for (const sx of [-0.36, 0.36]) {
    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.42), leather);
    armRest.position.set(sx, 0.6, -0.02);
    chair.add(armRest);
  }
  g.add(chair);

  return g;
}

function buildSitBlock(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const block = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.26, 0.5),
    new THREE.MeshStandardMaterial({
      map: textures.concrete,
      roughnessMap: textures.concreteRough,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  block.position.y = 0.13;
  block.castShadow = true;
  block.receiveShadow = true;
  g.add(block);
  return g;
}

function buildTurntablePedestal(): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.62, 0.16, 48), stdMat('#2b3648', 0.42, 0.28));
  disc.position.y = 0.08;
  disc.receiveShadow = true;
  g.add(disc);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.02, 10, 64), stdMat('#f59e0b', 0.32, 0.65));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.155;
  g.add(ring);

  g.visible = false;
  return g;
}

function createBuildingFacadeTexture(
  wallHex: string,
  windowDarkHex: string,
  windowLitHex: string,
  cols: number,
  rows: number,
  seed: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);

  const cellW = 256 / cols;
  const cellH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, r * cellH, 256, 3);
    for (let col = 0; col < cols; col++) {
      const hash = Math.sin(seed * 91.7 + r * 37.3 + col * 19.1) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const px = col * cellW + cellW * 0.16;
      const py = r * cellH + cellH * 0.2;
      const pw = cellW * 0.68;
      const ph = cellH * 0.58;

      // Recessed window frame shadow
      ctx.fillStyle = 'rgba(15,23,42,0.45)';
      ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);

      // Glass pane (mix of reflective cool panes & warm interior glow)
      ctx.fillStyle = frac > 0.68 ? windowLitHex : windowDarkHex;
      ctx.fillRect(px, py, pw, ph);

      // Subtle diagonal glass sky reflection streak
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(px + 2, py + 2, pw * 0.35, ph * 0.45);

      // Thin center window mullion bar
      ctx.fillStyle = 'rgba(30,41,59,0.55)';
      ctx.fillRect(px + pw / 2 - 1, py, 2, ph);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCorrugatedMetalTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(x + 4, 0, 3, 256);
  }
  // Subtle horizontal structural girts
  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(0, y, 256, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createHelipadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(82, 68, 22, 120);
  ctx.fillRect(152, 68, 22, 120);
  ctx.fillRect(82, 117, 92, 22);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(
  text: string,
  bgHex: string,
  fgHex: string,
  accentHex?: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  if (accentHex) {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 118);
  }
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDetailedBuilding(
  w: number,
  h: number,
  d: number,
  palette: { wall: string; trim: string; glassDark: string; glassLit: string; awning: string },
  style: 'tower' | 'apartment' | 'office',
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  const cols = Math.max(3, Math.round(w * 1.1));
  const rows = Math.max(3, Math.round(h * 0.95));
  const facadeTex = createBuildingFacadeTexture(
    palette.wall,
    palette.glassDark,
    palette.glassLit,
    cols,
    rows,
    seed,
  );
  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: style === 'tower' ? 0.35 : 0.72,
    metalness: style === 'tower' ? 0.38 : 0.08,
  });
  const trimMat = stdMat(palette.trim, 0.62, 0.14);
  const glassLobbyMat = new THREE.MeshStandardMaterial({
    color: '#1e3a5f',
    emissive: '#3b82f6',
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.45,
  });
  const warmDoorMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const hvacMat = stdMat('#64748b', 0.56, 0.42);
  const darkMetal = stdMat('#1e293b', 0.52, 0.55);

  // Ground-floor podium plinth
  const baseH = 0.72;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, baseH, d + 0.28), trimMat);
  plinth.position.y = baseH / 2;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main building body with detailed window facade
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2 + baseH;
  body.receiveShadow = true;
  g.add(body);

  // Corner structural pilasters
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + baseH, 0.24), trimMat);
      pilaster.position.set(sx * (w / 2 + 0.03), (h + baseH) / 2, sz * (d / 2 + 0.03));
      g.add(pilaster);
    }
  }

  // Horizontal cornice / balcony ledge bands every few floors
  const bandStep = Math.max(1.8, h / Math.max(2, Math.round(h / 2.2)));
  for (let by = baseH + bandStep; by < h + baseH - 0.5; by += bandStep) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.14, d + 0.22), trimMat);
    ledge.position.y = by;
    g.add(ledge);
  }

  // Front entrance lobby doors + protruding awning canopy (facing +Z toward plaza!)
  const lobbyW = Math.min(w * 0.46, 1.9);
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(lobbyW, 0.62, 0.1), glassLobbyMat);
  lobbyGlass.position.set(0, 0.34, d / 2 + 0.14);
  const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(lobbyW * 0.42, 0.5, 0.12), warmDoorMat);
  doorGlow.position.set(0, 0.28, d / 2 + 0.15);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(lobbyW + 0.45, 0.1, 0.62),
    stdMat(palette.awning, 0.55, 0.2),
  );
  awning.position.set(0, 0.72, d / 2 + 0.38);
  g.add(lobbyGlass, doorGlow, awning);

  // Small balcony railings on apartment variants
  if (style === 'apartment') {
    const railMat = stdMat('#334155', 0.42, 0.6);
    for (let r = 1; r <= 3; r++) {
      const fy = baseH + (h / 4) * r;
      for (const sx of [-1, 1]) {
        const bx = sx * w * 0.24;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 0.08, 0.38), trimMat);
        slab.position.set(bx, fy - 0.04, d / 2 + 0.18);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 0.22, 0.04), railMat);
        rail.position.set(bx, fy + 0.1, d / 2 + 0.34);
        g.add(slab, rail);
      }
    }
  }

  // Rooftop perimeter parapet walls
  const roofY = h + baseH;
  const parH = 0.28;
  for (const sz of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, parH, 0.16), trimMat);
    wall.position.set(0, roofY + parH / 2, sz * (d / 2));
    g.add(wall);
  }
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, parH, d + 0.18), trimMat);
    wall.position.set(sx * (w / 2), roofY + parH / 2, 0);
    g.add(wall);
  }

  // Stepped setback crown for high-rise towers
  let topDeckY = roofY;
  if (style === 'tower') {
    const crownH = 1.65;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, crownH, d * 0.66), wallMat);
    crown.position.y = roofY + crownH / 2;
    const crownCap = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.18, d * 0.72),
      trimMat,
    );
    crownCap.position.y = roofY + crownH;
    g.add(crown, crownCap);
    topDeckY = roofY + crownH + 0.09;

    // Twin antenna spires with red aviation beacon
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.075, 2.2, 8), darkMetal);
    spire.position.set(0, topDeckY + 1.1, 0);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ef4444' }),
    );
    beacon.position.set(0, topDeckY + 2.24, 0);
    g.add(spire, beacon);
  } else {
    // Penthouse access box + dual HVAC cooling units
    const ph = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.75, d * 0.34), trimMat);
    ph.position.set(-w * 0.18, topDeckY + 0.375, -d * 0.14);
    const phDoor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.04), darkMetal);
    phDoor.position.set(-w * 0.18, topDeckY + 0.25, -d * 0.14 + d * 0.17 + 0.01);
    g.add(ph, phDoor);

    for (let u = 0; u < 2; u++) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.56), hvacMat);
      hvac.position.set(w * 0.2, topDeckY + 0.22, (u - 0.5) * 0.78);
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), darkMetal);
      fan.position.set(w * 0.2, topDeckY + 0.45, (u - 0.5) * 0.78);
      g.add(hvac, fan);
    }

    if (style === 'apartment') {
      // Rooftop cylindrical water tank on steel legs
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.55, 14),
        stdMat('#94a3b8', 0.42, 0.48),
      );
      tank.position.set(w * 0.22, topDeckY + 0.65, -d * 0.24);
      const tankCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.22, 14),
        stdMat('#475569', 0.5, 0.5),
      );
      tankCap.position.set(w * 0.22, topDeckY + 1.02, -d * 0.24);
      const tankLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.4, 8), darkMetal);
      tankLeg.position.set(w * 0.22, topDeckY + 0.2, -d * 0.24);
      g.add(tank, tankCap, tankLeg);
    }
  }

  return g;
}

function buildDetailedHospital(seed: number): THREE.Group {
  const g = new THREE.Group();
  const mainWallTex = createBuildingFacadeTexture('#e2e8f0', '#38bdf8', '#e0f2fe', 6, 4, seed);
  const wingWallTex = createBuildingFacadeTexture('#cbd5e1', '#0284c7', '#bae6fd', 4, 3, seed + 17);

  const mainMat = new THREE.MeshStandardMaterial({ map: mainWallTex, roughness: 0.48, metalness: 0.1 });
  const wingMat = new THREE.MeshStandardMaterial({ map: wingWallTex, roughness: 0.52, metalness: 0.08 });
  const whiteConcrete = stdMat('#f1f5f9', 0.65, 0.05);
  const slateTrim = stdMat('#475569', 0.55, 0.2);
  const medRedMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#ef4444',
    emissiveIntensity: 0.35,
    roughness: 0.28,
  });
  const glassBay = new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    emissive: '#38bdf8',
    emissiveIntensity: 0.25,
    roughness: 0.16,
    metalness: 0.45,
  });

  // Base campus apron
  const pad = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 4.4), stdMat('#334155', 0.85, 0.04));
  pad.position.y = 0.09;
  pad.receiveShadow = true;
  g.add(pad);

  // Main central hospital block
  const mainH = 5.4;
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, mainH, 3.0), mainMat);
  mainBody.position.y = mainH / 2 + 0.18;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Twin side wings
  const wingH = 3.85;
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.75, wingH, 2.55), wingMat);
    wing.position.set(sx * 2.85, wingH / 2 + 0.18, -0.15);
    wing.receiveShadow = true;
    const wingCap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 2.68), whiteConcrete);
    wingCap.position.set(sx * 2.85, wingH + 0.28, -0.15);
    g.add(wing, wingCap);
  }

  // Crisp red architectural stripe & white parapet around main roof
  const roofY = mainH + 0.18;
  const redBand = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.28, 3.12), medRedMat);
  redBand.position.y = roofY - 0.1;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(4.38, 0.2, 3.18), whiteConcrete);
  roofCap.position.y = roofY + 0.14;
  g.add(redBand, roofCap);

  // Bold 3D Red Cross Medical Emblem mounted on front center facade + HOSPITAL banner
  const crossZ = 1.6;
  const emblemBacking = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.32, 0.12), whiteConcrete);
  emblemBacking.position.set(0, 3.9, crossZ - 0.04);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.96, 0.16), medRedMat);
  crossV.position.set(0, 3.9, crossZ + 0.02);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.32, 0.16), medRedMat);
  crossH.position.set(0, 3.9, crossZ + 0.02);
  g.add(emblemBacking, crossV, crossH);

  const signTex = createSignTexture('HOSPITAL', '#0f172a', '#f8fafc', '#dc2626');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.56, 0.14),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  sign.position.set(0, roofY + 0.52, 1.48);
  g.add(sign);

  // Covered Ambulance Emergency Canopy Entrance + columns + glowing glass lobby
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 1.4), whiteConcrete);
  canopy.position.set(0, 1.42, 2.15);
  const canopyStripe = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.1, 0.08), medRedMat);
  canopyStripe.position.set(0, 1.42, 2.86);
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 0.12), glassBay);
  lobby.position.set(0, 0.78, 1.52);
  g.add(canopy, canopyStripe, lobby);
  for (const sx of [-1.2, 1.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.3, 12), slateTrim);
    col.position.set(sx, 0.78, 2.68);
    g.add(col);
  }

  // Rooftop Helipad deck ('H') + yellow warning lights + elevator penthouse
  const heliTex = createHelipadTexture();
  const heliPad = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.14, 2.2),
    [slateTrim, slateTrim, new THREE.MeshBasicMaterial({ map: heliTex }), slateTrim, slateTrim, slateTrim],
  );
  heliPad.position.set(-0.55, roofY + 0.3, -0.1);
  g.add(heliPad);

  const cornerLightMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  for (const sx of [-1.0, 1.0]) {
    for (const sz of [-1.0, 1.0]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), cornerLightMat);
      lamp.position.set(-0.55 + sx, roofY + 0.4, -0.1 + sz);
      g.add(lamp);
    }
  }

  const hvacCore = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 1.2), slateTrim);
  hvacCore.position.set(1.25, roofY + 0.56, -0.2);
  g.add(hvacCore);

  return g;
}

function buildDetailedFactory(): THREE.Group {
  const g = new THREE.Group();
  const corrTex = createCorrugatedMetalTexture('#475569');
  const hallMat = new THREE.MeshStandardMaterial({
    map: corrTex,
    roughness: 0.58,
    metalness: 0.46,
  });
  const darkSteel = stdMat('#1e293b', 0.48, 0.62);
  const lightConcrete = stdMat('#94a3b8', 0.78, 0.1);
  const skylightMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.35,
  });
  const hazardYellow = stdMat('#eab308', 0.42, 0.2);
  const redBandMat = stdMat('#dc2626', 0.45, 0.15);
  const whiteBandMat = stdMat('#f1f5f9', 0.5, 0.1);

  // Concrete industrial yard pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.2, 5.0), stdMat('#2d3748', 0.88, 0.06));
  pad.position.y = 0.1;
  pad.receiveShadow = true;
  g.add(pad);

  // Main wide factory hall
  const hallW = 5.4;
  const hallH = 3.1;
  const hallD = 3.4;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), hallMat);
  hall.position.set(-0.9, hallH / 2 + 0.2, -0.2);
  hall.receiveShadow = true;
  g.add(hall);

  // Sawtooth skylight roof ridges
  for (let i = 0; i < 3; i++) {
    const rx = -2.6 + i * 1.7;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.75, hallD + 0.08), darkSteel);
    ridge.position.set(rx, hallH + 0.45, -0.2);
    ridge.rotation.z = 0.28;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, hallD - 0.2), skylightMat);
    glass.position.set(rx + 0.74, hallH + 0.5, -0.2);
    g.add(ridge, glass);
  }

  // Front fascia sign band
  const facSignTex = createSignTexture('FACTORY', '#0f172a', '#fbbf24', '#f59e0b');
  const facSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.54, 0.12),
    new THREE.MeshBasicMaterial({ map: facSignTex }),
  );
  facSign.position.set(-0.9, hallH - 0.22, hallD / 2 - 0.16);
  g.add(facSign);

  // Twin recessed loading-bay roll-up shutter doors + canopy + yellow bollards
  for (const dx of [-2.1, 0.1]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 0.16), darkSteel);
    frame.position.set(dx, 0.98, hallD / 2 - 0.16);
    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 1.38, 0.08),
      stdMat('#64748b', 0.48, 0.52),
    );
    shutter.position.set(dx, 0.9, hallD / 2 - 0.1);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.56), hazardYellow);
    awning.position.set(dx, 1.82, hallD / 2 + 0.06);
    g.add(frame, shutter, awning);

    for (const bx of [-0.72, 0.72]) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8),
        hazardYellow,
      );
      bollard.position.set(dx + bx, 0.4, hallD / 2 + 0.34);
      g.add(bollard);
    }
  }

  // Twin tall striped industrial smokestacks with subtle drifting smoke puff clusters
  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.92,
    transparent: true,
    opacity: 0.55,
  });
  for (const sx of [-2.75, -1.55]) {
    const stackH = 5.9;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 1.2, 16), lightConcrete);
    base.position.set(sx, 0.8, -1.35);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, stackH, 16), lightConcrete);
    stack.position.set(sx, stackH / 2 + 1.2, -1.35);
    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.365, 0.55, 16), redBandMat);
    band1.position.set(sx, stackH - 0.15 + 1.0, -1.35);
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.385, 0.5, 16), whiteBandMat);
    band2.position.set(sx, stackH - 0.65 + 1.0, -1.35);
    const band3 = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.4, 0.5, 16), redBandMat);
    band3.position.set(sx, stackH - 1.15 + 1.0, -1.35);
    g.add(base, stack, band1, band2, band3);

    // Soft stacked smoke puffs above rim
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + k * 0.14, 10, 8), smokeMat);
      puff.position.set(sx + k * 0.36, stackH + 1.55 + k * 0.42, -1.35 - k * 0.18);
      g.add(puff);
    }
  }

  // Three cylindrical metal storage silos + overhead pipe bridge on the right flank
  for (let i = 0; i < 3; i++) {
    const sx = 2.65 + (i % 2) * 0.82;
    const sz = i < 2 ? -0.85 : 0.45;
    const silo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 3.3, 18),
      stdMat('#94a3b8', 0.34, 0.68),
    );
    silo.position.set(sx, 1.85, sz);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      stdMat('#64748b', 0.36, 0.65),
    );
    dome.position.set(sx, 3.5, sz);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 8, 22), hazardYellow);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(sx, 2.75, sz);
    g.add(silo, dome, collar);
  }
  const pipeBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 2.1, 12),
    stdMat('#cbd5e1', 0.28, 0.78),
  );
  pipeBridge.rotation.z = Math.PI / 2;
  pipeBridge.position.set(1.95, 2.85, -0.85);
  g.add(pipeBridge);

  return g;
}

function buildCitySurround(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();

  // Wide extended horizon ground plane (zero rectangular box cutoffs!)
  const horizonGround = new THREE.Mesh(
    new THREE.CircleGeometry(72, 64),
    stdMat('#2b3545', 0.92, 0.04),
  );
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.y = -0.02;
  horizonGround.receiveShadow = true;
  horizonGround.name = 'horizon-ground';
  g.add(horizonGround);

  // Clean modular city plaza pad (where all characters and construction props live)
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8, 11.4, 0.18, 48),
    new THREE.MeshStandardMaterial({
      map: textures.plaza,
      roughness: 0.78,
      metalness: 0.06,
    }),
  );
  plaza.position.y = -0.09;
  plaza.receiveShadow = true;
  g.add(plaza);

  // Subtle architectural curb rim around plaza
  const curb = new THREE.Mesh(new THREE.TorusGeometry(10.85, 0.08, 10, 72), stdMat('#475569', 0.65, 0.18));
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.01;
  g.add(curb);

  // Asphalt perimeter roadway ring separating the construction site from surrounding city blocks
  const roadRing = new THREE.Mesh(
    new THREE.RingGeometry(11.4, 15.2, 64),
    stdMat('#1f2733', 0.9, 0.03),
  );
  roadRing.rotation.x = -Math.PI / 2;
  roadRing.position.y = 0.005;
  roadRing.receiveShadow = true;
  g.add(roadRing);

  const dashMat = stdMat('#f59e0b', 0.6, 0.05);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.9), dashMat);
    dash.position.set(Math.cos(a) * 13.3, 0.012, Math.sin(a) * 13.3);
    dash.rotation.y = -a;
    g.add(dash);
  }

  // Detailed exterior city ring: Office Towers, Apartments, Hospitals & Factories facing inward
  const palettes = [
    { wall: '#cbd5e1', trim: '#64748b', glassDark: '#1e3a5f', glassLit: '#fde68a', awning: '#0f766e' },
    { wall: '#94a3b8', trim: '#334155', glassDark: '#0f172a', glassLit: '#bae6fd', awning: '#1d4ed8' },
    { wall: '#b8765c', trim: '#57534e', glassDark: '#1e293b', glassLit: '#fef3c7', awning: '#7c2d12' },
    { wall: '#64748b', trim: '#1e293b', glassDark: '#0c4a6e', glassLit: '#e0f2fe', awning: '#b45309' },
    { wall: '#d6cfc4', trim: '#78716c', glassDark: '#273449', glassLit: '#fef08a', awning: '#15803d' },
  ];

  type DistrictItem = {
    kind: 'tower' | 'apartment' | 'office' | 'hospital' | 'factory';
    angle: number;
    dist: number;
    w?: number;
    h?: number;
    d?: number;
    paletteIdx?: number;
  };

  const layout: DistrictItem[] = [
    // Prominent back-half skyline clearly visible in default City camera
    { kind: 'hospital', angle: -2.08, dist: 20.4 },
    { kind: 'tower', angle: -1.52, dist: 22.8, w: 4.2, h: 10.2, d: 3.8, paletteIdx: 1 },
    { kind: 'factory', angle: -0.92, dist: 21.6 },
    { kind: 'office', angle: -2.55, dist: 21.2, w: 4.4, h: 6.4, d: 3.4, paletteIdx: 0 },
    { kind: 'apartment', angle: -0.35, dist: 20.8, w: 4.0, h: 5.8, d: 3.2, paletteIdx: 2 },
    { kind: 'tower', angle: -2.92, dist: 24.4, w: 3.9, h: 9.0, d: 3.6, paletteIdx: 3 },
    { kind: 'office', angle: 0.16, dist: 21.4, w: 4.2, h: 6.8, d: 3.4, paletteIdx: 4 },

    // Side & rear 360° city blocks (seen when orbiting left, right, or behind)
    { kind: 'hospital', angle: 0.82, dist: 22.0 },
    { kind: 'apartment', angle: 1.48, dist: 22.4, w: 4.2, h: 5.6, d: 3.2, paletteIdx: 2 },
    { kind: 'factory', angle: 2.15, dist: 22.6 },
    { kind: 'tower', angle: 2.75, dist: 23.2, w: 4.0, h: 8.6, d: 3.6, paletteIdx: 1 },
    { kind: 'office', angle: 3.12, dist: 21.0, w: 4.0, h: 6.2, d: 3.4, paletteIdx: 0 },

    // Outer secondary high-rise depth ring
    { kind: 'tower', angle: -1.82, dist: 27.6, w: 4.4, h: 12.2, d: 4.0, paletteIdx: 3 },
    { kind: 'tower', angle: -1.2, dist: 28.2, w: 4.2, h: 11.4, d: 3.8, paletteIdx: 0 },
    { kind: 'apartment', angle: -0.62, dist: 27.2, w: 4.5, h: 7.4, d: 3.6, paletteIdx: 4 },
    { kind: 'office', angle: -2.35, dist: 27.8, w: 4.4, h: 8.2, d: 3.8, paletteIdx: 1 },
    { kind: 'apartment', angle: 0.48, dist: 27.5, w: 4.2, h: 7.0, d: 3.4, paletteIdx: 2 },
    { kind: 'tower', angle: 1.85, dist: 28.0, w: 4.4, h: 10.6, d: 3.8, paletteIdx: 3 },
  ];

  layout.forEach((item, idx) => {
    const x = Math.cos(item.angle) * item.dist;
    const z = Math.sin(item.angle) * item.dist;
    let obj: THREE.Group;
    if (item.kind === 'hospital') {
      obj = buildDetailedHospital(idx + 3);
    } else if (item.kind === 'factory') {
      obj = buildDetailedFactory();
    } else {
      const pal = palettes[(item.paletteIdx ?? idx) % palettes.length];
      obj = buildDetailedBuilding(
        item.w ?? 4.0,
        item.h ?? 6.8,
        item.d ?? 3.4,
        pal,
        item.kind,
        idx + 11,
      );
    }
    obj.position.set(x, -0.02, z);
    // Orient front entrance, red cross, and loading doors inward toward the construction plaza
    obj.rotation.y = Math.atan2(-x, -z);
    g.add(obj);
  });

  return g;
}

export function buildSiteProps(textures: ProceduralTextureSet): SitePropsResult {
  const group = new THREE.Group();

  // Modular ground & distant city horizon
  group.add(buildCitySurround(textures));

  // Centerpiece Concrete WIP Building (back right-center)
  const building = buildConcreteBuildingWIP(textures);
  building.position.set(1.6, 0, -4.6);
  group.add(building);

  // Terracotta Running-Bond Brick Wall (active build station for Orange Worker!)
  const brickWallData = buildBrickWallWithMortar(textures);
  brickWallData.group.position.set(-2.2, 0, -1.25);
  group.add(brickWallData.group);

  // Scaffolding Tower directly beside the brick wall & concrete building
  const scaffold = buildScaffolding();
  scaffold.position.set(-4.35, 0, -2.0);
  scaffold.rotation.y = 0.25;
  group.add(scaffold);

  // Orange Brick Pallet
  const orangePallet = buildBrickPallet(['#c65a2b', '#d97706', '#b85024'], 3);
  orangePallet.position.set(-0.35, 0, -1.35);
  group.add(orangePallet);

  // Blue Brick Pallet (matching Image 2 Construction card!)
  const bluePallet = buildBrickPallet(['#2563eb', '#1d4ed8', '#3b82f6'], 3);
  bluePallet.position.set(2.9, 0, -0.8);
  bluePallet.rotation.y = -0.35;
  group.add(bluePallet);

  // Cement Bags Stack
  const cement = buildCementBags(textures);
  cement.position.set(-4.5, 0, -0.35);
  cement.rotation.y = 0.42;
  group.add(cement);

  // Sand Pile (active shovel station!)
  const sand = buildSandPile(textures);
  sand.position.set(4.55, 0, -1.15);
  group.add(sand);

  // Galvanized Metal Mortar Bucket beside brick wall
  const bucket = buildMetalBucket();
  bucket.position.set(-1.1, 0, -0.6);
  group.add(bucket);

  // Yellow Caution A-Frame Sign (from Image 2 construction card)
  const caution = buildCautionSign(textures);
  caution.position.set(4.35, 0, 0.65);
  caution.rotation.y = -0.5;
  group.add(caution);

  // Traffic Cones framing work zone
  const conePositions: [number, number][] = [
    [-3.65, 0.45],
    [1.15, -0.15],
    [5.2, 0.55],
  ];
  for (const [cx, cz] of conePositions) {
    const cone = buildTrafficCone();
    cone.position.set(cx, 0, cz);
    group.add(cone);
  }

  // Sitting Concrete Block / Crate (for 'sit' resting action!)
  const sitBlock = buildSitBlock(textures);
  sitBlock.position.set(4.4, 0, 2.35);
  sitBlock.rotation.y = -1.15;
  group.add(sitBlock);

  // Interviewer Studio Desk & Executive Chair (left foreground studio corner)
  const desk = buildInterviewerDesk(textures);
  desk.position.set(-5.6, 0, 2.55);
  desk.rotation.y = 0.52;
  group.add(desk);

  // Dynamic Yellow Wheelbarrow
  const wb = buildWheelbarrow();
  const wheelbarrowRestPos = new THREE.Vector3(0.45, 0, -0.3);
  wb.group.position.copy(wheelbarrowRestPos);
  wb.group.rotation.y = -0.65;
  group.add(wb.group);

  // Isolated Turntable Pedestal (shown only in Turntable inspection mode)
  const turntablePedestal = buildTurntablePedestal();

  return {
    group,
    wheelbarrow: wb.group,
    wheelbarrowWheel: wb.wheel,
    wheelbarrowGripL: wb.gripL,
    wheelbarrowGripR: wb.gripR,
    wheelbarrowRestPos,
    wallMortarBed: brickWallData.mortarBed,
    turntablePedestal,
    stations: {
      buildWall: { x: -1.64, z: -1.74, yaw: 0.0 },
      sandPile: { x: 3.68, z: 0.02, yaw: Math.atan2(4.55 - 3.68, -1.15 - 0.02) - 0.76 },
      sitBlock: {
        x: 4.4 + Math.sin(-1.15) * 0.16,
        z: 2.35 + Math.cos(-1.15) * 0.16,
        yaw: -1.15,
        sitSeatY: 0.26,
      },
      desk: { x: -5.6, z: 2.55, yaw: 0.52 },
      handoffA: { x: -0.58, z: 1.85, yaw: Math.PI / 2 },
      handoffB: { x: 0.58, z: 1.85, yaw: -Math.PI / 2 },
    },
    dispose: () => {
      [group, turntablePedestal].forEach((root) => {
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material?.dispose();
          }
        });
      });
    },
  };
}
