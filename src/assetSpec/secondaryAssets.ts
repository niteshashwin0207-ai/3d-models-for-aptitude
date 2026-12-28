import * as THREE from 'three';
import { JarTelemetry } from '../types/assetSpec';
import { AssetSpecTextures } from './assetSpecTextures';

// =========================================================================
// ID: AS-01 — BALANCE SCALE (Brass Pillar, Beam, Chains, Pans & Gold Coins)
// =========================================================================
export interface BalanceScaleController {
  root: THREE.Group;
  setWeights: (left: number, right: number) => void;
  update: (dt: number, elapsed: number) => void;
}

export function buildBalanceScale(textures: AssetSpecTextures): BalanceScaleController {
  const root = new THREE.Group();

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#daa443',
    roughness: 0.24,
    metalness: 0.9,
    clearcoat: 0.45,
  });
  const coinMat = new THREE.MeshPhysicalMaterial({
    color: '#d9a02e',
    roughness: 0.28,
    metalness: 0.88,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    map: textures.brushedMetal,
    roughness: 0.45,
    metalness: 0.68,
  });

  // Circular pedestal base + glowing cyan fulcrum halo
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.22, 42), gunmetalMat);
  basePlate.position.y = 0.11;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.028, 10, 56),
    new THREE.MeshBasicMaterial({ color: '#0891b2' }),
  );
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.04;
  root.add(glowRing);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.energyGlow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.01;
  root.add(halo);

  // Fluted sculpted brass pillar via LatheGeometry
  const pillarProf = [
    new THREE.Vector2(0, 0.22),
    new THREE.Vector2(0.46, 0.22),
    new THREE.Vector2(0.42, 0.34),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.14, 1.2),
    new THREE.Vector2(0.21, 1.48),
    new THREE.Vector2(0.12, 1.98),
    new THREE.Vector2(0.16, 2.18),
    new THREE.Vector2(0, 2.28),
  ];
  const pillar = new THREE.Mesh(new THREE.LatheGeometry(pillarProf, 28), brassMat);
  pillar.castShadow = true;
  root.add(pillar);

  // Finial ornament & fulcrum cross collar
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), brassMat);
  finial.position.y = 2.42;
  root.add(finial);

  // Front numbered coin strip tray (1–9 simple gold coins)
  const tray = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.54), gunmetalMat);
  tray.position.set(0, 0.04, 1.42);
  tray.receiveShadow = true;
  root.add(tray);
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.055, 22), coinMat);
    c.position.set(-1.4 + i * 0.35, 0.105, 1.42);
    c.castShadow = true;
    root.add(c);
  }

  // Pivoting brass balance beam
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 2.14, 0);
  root.add(beamPivot);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.11, 0.14), brassMat);
  beam.castShadow = true;
  beamPivot.add(beam);
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 8), brassMat);
  pointer.rotation.x = Math.PI;
  pointer.position.y = -0.18;
  beamPivot.add(pointer);

  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), brassMat);
    cap.position.x = side * 1.42;
    beamPivot.add(cap);
  }

  // Suspended twin golden pans (stay level as beam tilts!)
  const makePanAssembly = () => {
    const holder = new THREE.Group();
    // 3 thin brass suspension chains
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const chainTop = new THREE.Vector3(0, 0, 0);
      const chainBot = new THREE.Vector3(Math.cos(a) * 0.44, -1.06, Math.sin(a) * 0.44);
      const curve = new THREE.LineCurve3(chainTop, chainBot);
      const ch = new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.016, 6, false), brassMat);
      holder.add(ch);
    }
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.34, 0.12, 28),
      brassMat,
    );
    pan.position.y = -1.1;
    pan.castShadow = true;
    pan.receiveShadow = true;
    holder.add(pan);

    const coinsGroup = new THREE.Group();
    coinsGroup.position.y = -1.03;
    holder.add(coinsGroup);

    const syncCoins = (count: number) => {
      while (coinsGroup.children.length > 0) {
        const ch = coinsGroup.children[0] as THREE.Mesh;
        ch.geometry.dispose();
        coinsGroup.remove(ch);
      }
      for (let i = 0; i < count; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cg = new THREE.CylinderGeometry(0.115, 0.115, 0.045, 18);
        const cm = new THREE.Mesh(cg, coinMat);
        cm.position.set((col - 1) * 0.16, 0.025 + row * 0.048, (i % 2 === 0 ? 1 : -1) * 0.06);
        cm.castShadow = true;
        coinsGroup.add(cm);
      }
    };
    return { holder, syncCoins };
  };

  const leftPan = makePanAssembly();
  const rightPan = makePanAssembly();
  leftPan.holder.position.set(-1.38, 0, 0);
  rightPan.holder.position.set(1.38, 0, 0);
  beamPivot.add(leftPan.holder, rightPan.holder);

  let leftW = 3;
  let rightW = 2;
  let curAngle = 0;
  leftPan.syncCoins(leftW);
  rightPan.syncCoins(rightW);

  return {
    root,
    setWeights: (l, r) => {
      leftW = Math.max(0, Math.min(9, l));
      rightW = Math.max(0, Math.min(9, r));
      leftPan.syncCoins(leftW);
      rightPan.syncCoins(rightW);
    },
    update: (dt, elapsed) => {
      const diff = rightW - leftW;
      const targetAngle = THREE.MathUtils.clamp(-diff * 0.11, -0.32, 0.32) + Math.sin(elapsed * 2.1) * 0.015;
      curAngle = THREE.MathUtils.damp(curAngle, targetAngle, 4.5, dt);
      beamPivot.rotation.z = curAngle;
      // Keep hanging pans vertical under gravity
      leftPan.holder.rotation.z = -curAngle;
      rightPan.holder.rotation.z = -curAngle;
    },
  };
}

// =========================================================================
// ID: AS-02 — MECHANICAL CLOCK (Walnut Arch, Stone Base, Gears & Angle Wedge)
// =========================================================================
export interface MechanicalClockController {
  root: THREE.Group;
  setSpeed: (s: number) => void;
  update: (dt: number) => number;
}

function makeGearMesh(outerR: number, teeth: number, thickness: number, mat: THREE.Material) {
  const s = new THREE.Shape();
  const innerR = outerR * 0.78;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.32) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.82) / teeth) * Math.PI * 2;
    if (i === 0) s.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    s.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    s.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    s.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, outerR * 0.32, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness * 0.5);
  return new THREE.Mesh(geo, mat);
}

export function buildMechanicalClock(textures: AssetSpecTextures): MechanicalClockController {
  const root = new THREE.Group();

  const walnutMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: textures.walnutWood,
    bumpMap: textures.walnutBump,
    bumpScale: 0.03,
    roughness: 0.42,
    clearcoat: 0.55,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.marbleStone,
    roughness: 0.52,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#daa443',
    roughness: 0.24,
    metalness: 0.9,
    clearcoat: 0.4,
  });
  const handMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.35,
    metalness: 0.72,
  });

  // Creamy veined marble base (#EBE3D9)
  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.32, 1.38), stoneMat);
  stoneBase.position.y = 0.16;
  stoneBase.castShadow = true;
  stoneBase.receiveShadow = true;
  const stoneStep = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.18), stoneMat);
  stoneStep.position.y = 0.38;
  root.add(stoneBase, stoneStep);

  // Arch-top walnut wood casing (#4B2E1E)
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.12, 0);
  archShape.lineTo(1.12, 0);
  archShape.lineTo(1.12, 1.48);
  archShape.absarc(0, 1.48, 1.12, 0, Math.PI, false);
  archShape.closePath();
  const casingGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.74,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  casingGeo.translate(0, 0, -0.37);
  const casing = new THREE.Mesh(casingGeo, walnutMat);
  casing.position.y = 0.42;
  casing.castShadow = true;
  casing.receiveShadow = true;
  root.add(casing);

  // Brass circular bezel + Roman numeral clock dial
  const dialCenterY = 1.65;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.075, 16, 48), brassMat);
  bezel.position.set(0, dialCenterY, 0.44);
  root.add(bezel);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 48),
    new THREE.MeshStandardMaterial({ map: textures.clockDial, roughness: 0.65 }),
  );
  dialFace.position.set(0, dialCenterY, 0.428);
  root.add(dialFace);

  // Exposed interlocking spinning brass gears near bottom-left of dial
  const gearA = makeGearMesh(0.24, 12, 0.04, brassMat);
  gearA.position.set(-0.22, dialCenterY - 0.36, 0.448);
  const gearB = makeGearMesh(0.16, 9, 0.04, brassMat);
  gearB.position.set(0.12, dialCenterY - 0.44, 0.452);
  root.add(gearA, gearB);

  // Dynamic glowing amber angle wedge (#F59E0B) between hands!
  const wedgeMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  let wedgeMesh: THREE.Mesh | null = null;

  const hourPivot = new THREE.Group();
  hourPivot.position.set(0, dialCenterY, 0.478);
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.48, 0.024), handMat);
  hourHand.position.y = 0.21;
  hourPivot.add(hourHand);

  const minPivot = new THREE.Group();
  minPivot.position.set(0, dialCenterY, 0.492);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.7, 0.02), handMat);
  minHand.position.y = 0.32;
  minPivot.add(minHand);

  const pinCap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), brassMat);
  pinCap.position.set(0, dialCenterY, 0.5);
  root.add(hourPivot, minPivot, pinCap);

  let minutesElapsed = 10 * 60 + 18; // Start near iconic 10:18 wedge angle!
  let speed = 1.0;

  const updateWedge = () => {
    const minAngle = ((minutesElapsed % 60) / 60) * Math.PI * 2;
    const hrAngle = (((minutesElapsed / 60) % 12) / 12) * Math.PI * 2;
    minPivot.rotation.z = -minAngle;
    hourPivot.rotation.z = -hrAngle;

    let diff = Math.abs(minAngle - hrAngle) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const startA = Math.PI / 2 - hrAngle;
    const endA = Math.PI / 2 - minAngle;
    let delta = endA - startA;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;

    if (wedgeMesh) {
      wedgeMesh.geometry.dispose();
      root.remove(wedgeMesh);
    }
    const ws = new THREE.Shape();
    ws.moveTo(0, 0);
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const a = startA + (i / steps) * delta;
      ws.lineTo(Math.cos(a) * 0.64, Math.sin(a) * 0.64);
    }
    ws.closePath();
    wedgeMesh = new THREE.Mesh(new THREE.ShapeGeometry(ws), wedgeMat);
    wedgeMesh.position.set(0, dialCenterY, 0.46);
    root.add(wedgeMesh);

    return Math.round(THREE.MathUtils.radToDeg(diff));
  };

  updateWedge();

  return {
    root,
    setSpeed: (s) => {
      speed = s;
    },
    update: (dt) => {
      minutesElapsed += dt * 1.8 * speed;
      gearA.rotation.z -= dt * 0.85 * speed;
      gearB.rotation.z += dt * 1.13 * speed;
      return updateWedge();
    },
  };
}

// =========================================================================
// ID: AS-05 — PROBABILITY JAR (Clean Simple Transparent Glass + 5 Red / 3 Blue)
// =========================================================================
export interface ProbabilityJarController {
  root: THREE.Group;
  shuffle: () => void;
  drawBall: () => void;
  reset: () => void;
  update: (dt: number, elapsed: number) => JarTelemetry;
}

export function buildProbabilityJar(textures: AssetSpecTextures): ProbabilityJarController {
  const root = new THREE.Group();

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#253247',
    map: textures.brushedMetal,
    roughness: 0.34,
    metalness: 0.78,
  });
  const redMat = new THREE.MeshPhysicalMaterial({
    color: '#ef2e2e',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.14,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const blueMat = new THREE.MeshPhysicalMaterial({
    color: '#2563eb',
    emissive: '#1e3a8a',
    emissiveIntensity: 0.16,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  // Sleek circular blue-rimmed glowing pedestal (matches reference pic)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.18, 0.2, 52), gunmetalMat);
  ped.position.y = 0.1;
  ped.castShadow = true;
  ped.receiveShadow = true;
  root.add(ped);

  const pedRimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.032, 12, 60),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  pedRimGlow.rotation.x = Math.PI / 2;
  pedRimGlow.position.y = 0.15;
  root.add(pedRimGlow);

  const pedTopRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 1.03, 52),
    new THREE.MeshBasicMaterial({
      color: '#60a5fa',
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    }),
  );
  pedTopRing.rotation.x = -Math.PI / 2;
  pedTopRing.position.y = 0.205;
  root.add(pedTopRing);

  // Ultra-clear rounded crystal glass jar profile (open wide neck with thick rolled lip like pic)
  const jarProf = [
    new THREE.Vector2(0, 0.2),
    new THREE.Vector2(0.72, 0.2),
    new THREE.Vector2(0.92, 0.34),
    new THREE.Vector2(0.98, 0.62),
    new THREE.Vector2(0.98, 1.08),
    new THREE.Vector2(0.88, 1.38),
    new THREE.Vector2(0.66, 1.54),
    new THREE.Vector2(0.66, 1.66),
    new THREE.Vector2(0.76, 1.72),
    new THREE.Vector2(0.76, 1.82),
    new THREE.Vector2(0.64, 1.86),
    new THREE.Vector2(0.58, 1.78),
    new THREE.Vector2(0.58, 1.56),
  ];
  const jarGeo = new THREE.LatheGeometry(jarProf, 56);
  const jarGlass = new THREE.Mesh(
    jarGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#e6f5ff',
      transparent: true,
      opacity: 0.11,
      roughness: 0.02,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.52,
      reflectivity: 1.0,
      envMapIntensity: 1.5,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
  jarGlass.renderOrder = 5;
  root.add(jarGlass);

  // Additive Fresnel edge-glow shader so jar edges sparkle bright & crystal-clear around the balls
  const jarFresnel = new THREE.Mesh(
    jarGeo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#cceeff') },
        uPower: { value: 1.9 },
        uIntensity: { value: 0.92 },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uPower;
        uniform float uIntensity;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          float fres = pow(1.0 - max(0.0, dot(normalize(vNormalW), normalize(vViewDir))), uPower);
          gl_FragColor = vec4(uColor, fres * uIntensity);
        }
      `,
    }),
  );
  jarFresnel.renderOrder = 6;
  root.add(jarFresnel);

  // Thick glossy rolled blue-tinted glass mouth collar & bottom refraction ring
  const collarMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.56,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.078, 16, 56), collarMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.y = 1.76;
  neckCollar.renderOrder = 6;
  const neckHighlight = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.018, 10, 56),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  neckHighlight.rotation.x = Math.PI / 2;
  neckHighlight.position.y = 1.82;
  neckHighlight.renderOrder = 7;

  const baseRefract = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.032, 10, 52),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  baseRefract.rotation.x = Math.PI / 2;
  baseRefract.position.y = 0.255;
  baseRefract.renderOrder = 6;
  root.add(neckCollar, neckHighlight, baseRefract);

  // Bright vertical studio softbox specular reflection streaks on jar shoulders
  const streakBright = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streakSoft = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (const [ang, w, h, y, mat] of [
    [-0.68, 0.09, 0.86, 0.92, streakBright],
    [-0.46, 0.2, 0.8, 0.92, streakSoft],
    [0.72, 0.08, 0.78, 0.9, streakBright],
  ] as const) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    strip.position.set(Math.sin(ang) * 0.995, y, Math.cos(ang) * 0.995);
    strip.rotation.y = ang;
    strip.renderOrder = 7;
    root.add(strip);
  }

  // Two glossy rounded cream dice seated cleanly in front of the jar (matches reference pic!)
  const makeDieFaceTex = (pips: number) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(180,165,140,0.4)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    const coords: Record<number, [number, number][]> = {
      1: [[128, 128]],
      2: [[70, 70], [186, 186]],
      3: [[70, 70], [128, 128], [186, 186]],
      4: [[70, 70], [186, 70], [70, 186], [186, 186]],
      5: [[70, 70], [186, 70], [128, 128], [70, 186], [186, 186]],
      6: [[70, 62], [186, 62], [70, 128], [186, 128], [70, 194], [186, 194]],
    };
    ctx.fillStyle = '#1e293b';
    for (const [px, py] of coords[pips] ?? []) {
      ctx.beginPath();
      ctx.arc(px, py, 21, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const dieGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  const dieMats = (faces: number[]) =>
    faces.map(
      (n) =>
        new THREE.MeshPhysicalMaterial({
          map: makeDieFaceTex(n),
          roughness: 0.22,
          clearcoat: 0.72,
          clearcoatRoughness: 0.14,
        }),
    );
  const die1 = new THREE.Mesh(dieGeo, dieMats([3, 4, 2, 5, 6, 1]));
  die1.position.set(0.32, 0.21, 1.06);
  die1.rotation.y = 0.28;
  die1.castShadow = true;
  die1.receiveShadow = true;

  const die2 = new THREE.Mesh(dieGeo, dieMats([2, 5, 1, 6, 3, 4]));
  die2.position.set(0.84, 0.21, 0.94);
  die2.rotation.y = -0.36;
  die2.castShadow = true;
  die2.receiveShadow = true;
  root.add(die1, die2);

  // 5 Red + 3 Blue glossy marble balls packed visibly inside the crystal-clear jar
  interface BallItem {
    mesh: THREE.Mesh;
    color: 'red' | 'blue';
    basePos: THREE.Vector3;
    drawn: boolean;
  }
  const slotPositions = [
    new THREE.Vector3(-0.36, 0.49, 0.28),
    new THREE.Vector3(0.16, 0.47, 0.34),
    new THREE.Vector3(0.46, 0.49, -0.06),
    new THREE.Vector3(-0.24, 0.47, -0.34),
    new THREE.Vector3(0.2, 0.47, -0.36),
    new THREE.Vector3(-0.3, 0.91, 0.12),
    new THREE.Vector3(0.24, 0.92, 0.12),
    new THREE.Vector3(-0.02, 0.98, -0.22),
  ];
  const ballGeo = new THREE.SphereGeometry(0.265, 28, 22);
  const balls: BallItem[] = slotPositions.map((pos, idx) => {
    const color: 'red' | 'blue' = idx < 5 ? 'red' : 'blue';
    const mesh = new THREE.Mesh(ballGeo, color === 'red' ? redMat : blueMat);
    mesh.position.copy(pos);
    mesh.castShadow = true;
    mesh.renderOrder = 2;
    root.add(mesh);
    return { mesh, color, basePos: pos.clone(), drawn: false };
  });

  let lastDrawn: 'red' | 'blue' | null = null;
  let shuffleTimer = 0;

  const shuffle = () => {
    const availableSlots = [...slotPositions];
    for (let i = availableSlots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableSlots[i], availableSlots[j]] = [availableSlots[j], availableSlots[i]];
    }
    balls.forEach((b, idx) => {
      b.drawn = false;
      b.basePos.copy(availableSlots[idx]);
    });
    lastDrawn = null;
    shuffleTimer = 0.55;
  };

  const drawBall = () => {
    const inside = balls.filter((b) => !b.drawn);
    if (inside.length === 0) return;
    const pick = inside[Math.floor(Math.random() * inside.length)];
    pick.drawn = true;
    lastDrawn = pick.color;
  };

  const reset = () => {
    balls.forEach((b, idx) => {
      b.drawn = false;
      b.basePos.copy(slotPositions[idx]);
    });
    lastDrawn = null;
  };

  const update = (dt: number, elapsed: number): JarTelemetry => {
    if (shuffleTimer > 0) shuffleTimer = Math.max(0, shuffleTimer - dt);
    const bounce = shuffleTimer > 0 ? Math.sin(shuffleTimer * 24) * 0.14 : 0;

    let redCount = 0;
    let blueCount = 0;
    for (const b of balls) {
      if (b.drawn) {
        const targetX = 1.65;
        const targetY = 0.28 + Math.sin(elapsed * 2.5) * 0.04;
        b.mesh.position.x = THREE.MathUtils.damp(b.mesh.position.x, targetX, 6, dt);
        b.mesh.position.y = THREE.MathUtils.damp(b.mesh.position.y, targetY, 6, dt);
        b.mesh.position.z = THREE.MathUtils.damp(b.mesh.position.z, 0.25, 6, dt);
      } else {
        if (b.color === 'red') redCount++;
        else blueCount++;
        b.mesh.position.x = THREE.MathUtils.damp(b.mesh.position.x, b.basePos.x, 8, dt);
        b.mesh.position.y = THREE.MathUtils.damp(b.mesh.position.y, b.basePos.y + Math.abs(bounce), 8, dt);
        b.mesh.position.z = THREE.MathUtils.damp(b.mesh.position.z, b.basePos.z, 8, dt);
      }
    }
    return { redCount, blueCount, lastDrawn };
  };

  return { root, shuffle, drawBall, reset, update };
}

// =========================================================================
// ID: CO-01 — COIN ASSET (Clean Sculpted Gold Coin "1" on Dark Pedestal)
// =========================================================================
export function buildCoinAsset(textures: AssetSpecTextures): {
  root: THREE.Group;
  update: (dt: number, elapsed: number) => void;
} {
  const root = new THREE.Group();

  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.24, 0.24, 42),
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      map: textures.brushedMetal,
      roughness: 0.44,
      metalness: 0.72,
    }),
  );
  ped.position.y = 0.12;
  ped.receiveShadow = true;
  root.add(ped);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.14, 0.022, 8, 48),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.04;
  root.add(rimRing);

  const coinGroup = new THREE.Group();
  coinGroup.position.y = 1.22;
  root.add(coinGroup);

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: '#d9a02e',
    roughness: 0.28,
    metalness: 0.92,
    clearcoat: 0.4,
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: textures.coinFace,
    bumpMap: textures.coinBump,
    bumpScale: 0.04,
    roughness: 0.26,
    metalness: 0.88,
    clearcoat: 0.45,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 48), [
    edgeMat,
    faceMat,
    faceMat,
  ]);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  coinGroup.add(body);

  // Subtle rim collar bevel rings
  for (const sz of [-0.105, 0.105]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.032, 10, 48), edgeMat);
    rim.position.z = sz;
    coinGroup.add(rim);
  }

  return {
    root,
    update: (dt, elapsed) => {
      coinGroup.rotation.y += dt * 0.65;
      coinGroup.position.y = 1.22 + Math.sin(elapsed * 2.2) * 0.06;
    },
  };
}
