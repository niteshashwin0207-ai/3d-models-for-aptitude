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

function buildCitySurround(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();

  // Wide extended horizon ground plane (zero rectangular box cutoffs!)
  const horizonGround = new THREE.Mesh(
    new THREE.CircleGeometry(72, 64),
    stdMat('#1f293b', 0.92, 0.04),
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

  // Soft distant low-poly architectural city silhouette blocks fading into horizon fog
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const blockMat = stdMat('#273449', 0.85, 0.08);
  const cityRing = 26;
  const count = 34;
  const inst = new THREE.InstancedMesh(blockGeo, blockMat, count);
  inst.receiveShadow = true;
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const shades = ['#243044', '#29374d', '#1f2b3d', '#2e3e56'];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.14;
    const dist = cityRing + (i % 3) * 4.2 + Math.sin(i * 3.1) * 2.5;
    const w = 2.8 + (i % 4) * 1.1;
    const h = 2.2 + ((i * 7) % 5) * 1.9;
    const d = 2.8 + ((i + 1) % 3) * 1.1;
    m.compose(
      new THREE.Vector3(Math.cos(angle) * dist, h / 2 - 0.02, Math.sin(angle) * dist),
      new THREE.Quaternion(),
      new THREE.Vector3(w, h, d),
    );
    inst.setMatrixAt(i, m);
    c.set(shades[i % shades.length]);
    inst.setColorAt(i, c);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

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
