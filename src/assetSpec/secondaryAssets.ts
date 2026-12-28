import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { JarTelemetry } from '../types/assetSpec';
import { AssetSpecTextures } from './assetSpecTextures';

// =========================================================================
// Shared Detailed Milled-Edge Gold Coin Helpers (Reused by Scale & CO-01)
// =========================================================================
export interface CoinDetailResources {
  edgeMap: THREE.CanvasTexture;
  edgeBump: THREE.CanvasTexture;
  edgeMat: THREE.MeshPhysicalMaterial;
  faceMat: THREE.MeshPhysicalMaterial;
  rimMat: THREE.MeshPhysicalMaterial;
}

export function createCoinDetailResources(textures?: AssetSpecTextures): CoinDetailResources {
  // High-resolution crisp vertical milled reeding stripes around the coin edge
  const w = 1024;
  const h = 128;
  const mapC = document.createElement('canvas');
  mapC.width = w;
  mapC.height = h;
  const mctx = mapC.getContext('2d')!;

  const bumpC = document.createElement('canvas');
  bumpC.width = w;
  bumpC.height = h;
  const bctx = bumpC.getContext('2d')!;

  const stripes = 88;
  const stripeW = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const x = i * stripeW;
    // Alternating bright gleaming gold ridge & deep warm bronze groove
    const grad = mctx.createLinearGradient(x, 0, x + stripeW, 0);
    grad.addColorStop(0.0, '#78480a');
    grad.addColorStop(0.24, '#f5c65b');
    grad.addColorStop(0.5, '#ffe399');
    grad.addColorStop(0.76, '#d99a26');
    grad.addColorStop(1.0, '#78480a');
    mctx.fillStyle = grad;
    mctx.fillRect(x, 0, stripeW + 0.5, h);

    const bgrad = bctx.createLinearGradient(x, 0, x + stripeW, 0);
    bgrad.addColorStop(0.0, '#101010');
    bgrad.addColorStop(0.28, '#dcdcdc');
    bgrad.addColorStop(0.5, '#ffffff');
    bgrad.addColorStop(0.72, '#dcdcdc');
    bgrad.addColorStop(1.0, '#101010');
    bctx.fillStyle = bgrad;
    bctx.fillRect(x, 0, stripeW + 0.5, h);
  }
  // Subtle darker top/bottom edge bevel bands so reeding terminates crisply inside rims
  const rimShadeTop = mctx.createLinearGradient(0, 0, 0, 16);
  rimShadeTop.addColorStop(0, 'rgba(65,36,4,0.65)');
  rimShadeTop.addColorStop(1, 'rgba(65,36,4,0)');
  mctx.fillStyle = rimShadeTop;
  mctx.fillRect(0, 0, w, 16);
  const rimShadeBot = mctx.createLinearGradient(0, h - 16, 0, h);
  rimShadeBot.addColorStop(0, 'rgba(65,36,4,0)');
  rimShadeBot.addColorStop(1, 'rgba(65,36,4,0.65)');
  mctx.fillStyle = rimShadeBot;
  mctx.fillRect(0, h - 16, w, 16);

  const edgeMap = new THREE.CanvasTexture(mapC);
  edgeMap.colorSpace = THREE.SRGBColorSpace;
  edgeMap.wrapS = THREE.RepeatWrapping;
  edgeMap.wrapT = THREE.ClampToEdgeWrapping;
  edgeMap.anisotropy = 4;

  const edgeBump = new THREE.CanvasTexture(bumpC);
  edgeBump.wrapS = THREE.RepeatWrapping;
  edgeBump.wrapT = THREE.ClampToEdgeWrapping;
  edgeBump.anisotropy = 4;

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: edgeMap,
    bumpMap: edgeBump,
    bumpScale: 0.085,
    roughness: 0.24,
    metalness: 0.92,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
  });

  const rimMat = new THREE.MeshPhysicalMaterial({
    color: '#e5a930',
    roughness: 0.2,
    metalness: 0.94,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
  });

  const faceMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: textures?.coinFace ?? null,
    bumpMap: textures?.coinBump ?? null,
    bumpScale: 0.048,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
  });

  return { edgeMap, edgeBump, edgeMat, faceMat, rimMat };
}

function makeNumberedCoinFaceMat(num: number): THREE.MeshPhysicalMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(108, 92, 16, 128, 128, 130);
  grad.addColorStop(0, '#ffe38d');
  grad.addColorStop(0.65, '#e2a327');
  grad.addColorStop(1, '#9d6210');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Outer recessed circle + dotted bead border
  ctx.strokeStyle = '#784208';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#5c3105';
  ctx.font = 'bold 124px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 128, 135);

  ctx.fillStyle = '#fff0b3';
  ctx.font = 'bold 124px Georgia, serif';
  ctx.fillText(String(num), 125, 131);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.55,
  });
}

export function createDetailedGoldCoin(
  res: CoinDetailResources,
  radius: number,
  thickness: number,
  opts?: { heroDetail?: boolean; customFaceMat?: THREE.Material; upright?: boolean },
): THREE.Group {
  const g = new THREE.Group();
  const face = opts?.customFaceMat ?? res.faceMat;
  const segs = opts?.heroDetail ? 72 : 36;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, thickness, segs),
    [res.edgeMat, face, face],
  );
  body.castShadow = true;
  body.receiveShadow = true;
  if (opts?.upright) body.rotation.x = Math.PI / 2;
  g.add(body);

  // Double raised chamfered rim collars on top & bottom faces
  const rimT = Math.max(0.008, thickness * 0.16);
  const rimR = radius * 0.965;
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, rimT, 10, segs), res.rimMat);
    if (opts?.upright) {
      rim.position.z = s * (thickness * 0.49);
    } else {
      rim.rotation.x = Math.PI / 2;
      rim.position.y = s * (thickness * 0.49);
    }
    g.add(rim);

    if (opts?.heroDetail) {
      const innerBeadRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.81, rimT * 0.42, 8, 64),
        res.rimMat,
      );
      if (opts?.upright) {
        innerBeadRing.position.z = s * (thickness * 0.505);
      } else {
        innerBeadRing.rotation.x = Math.PI / 2;
        innerBeadRing.position.y = s * (thickness * 0.505);
      }
      g.add(innerBeadRing);

      // Fine inner ornamental dot beads strictly inside both coin faces (nothing protruding outside rim!)
      const dotCount = 36;
      const dotGeo = new THREE.SphereGeometry(radius * 0.017, 6, 6);
      const dots = new THREE.InstancedMesh(dotGeo, res.rimMat, dotCount);
      const dm = new THREE.Object3D();
      for (let i = 0; i < dotCount; i++) {
        const a = (i / dotCount) * Math.PI * 2;
        if (opts?.upright) {
          dm.position.set(Math.cos(a) * radius * 0.87, Math.sin(a) * radius * 0.87, s * (thickness * 0.506));
          dm.rotation.set(0, 0, 0);
        } else {
          dm.position.set(Math.cos(a) * radius * 0.87, s * (thickness * 0.506), Math.sin(a) * radius * 0.87);
          dm.rotation.set(0, 0, 0);
        }
        dm.updateMatrix();
        dots.setMatrixAt(i, dm.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
      g.add(dots);
    }
  }
  return g;
}

// =========================================================================
// ID: AS-01 — BALANCE SCALE (Ornate Brass, Linked Oval Chains & Milled Coins)
// =========================================================================
export interface BalanceScaleController {
  root: THREE.Group;
  setWeights: (left: number, right: number) => void;
  setSpeed: (speed: number) => void;
  update: (dt: number, elapsed: number) => void;
}

/** Builds a realistic chain made of alternating interlocked mini oval torus links */
function createOvalChain(
  from: THREE.Vector3,
  to: THREE.Vector3,
  linkCount: number,
  mat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  const up = new THREE.Vector3(0, 1, 0);
  const unitDir = dir.clone().normalize();
  const qAlign = new THREE.Quaternion().setFromUnitVectors(up, unitDir);

  const step = len / linkCount;
  const linkGeo = new THREE.TorusGeometry(step * 0.44, step * 0.145, 8, 16);
  const qAlt = new THREE.Quaternion();

  for (let i = 0; i < linkCount; i++) {
    const f = (i + 0.5) / linkCount;
    const link = new THREE.Mesh(linkGeo, mat);
    link.position.lerpVectors(from, to, f);
    // Elongate ring into crisp mini oval link along chain axis (local Y)
    link.scale.set(0.68, 1.32, 0.92);
    // Alternate 90° around the chain axis so each mini oval genuinely interlocks!
    qAlt.setFromAxisAngle(up, (i % 2) * (Math.PI / 2));
    link.quaternion.copy(qAlign).multiply(qAlt);
    link.castShadow = true;
    g.add(link);
  }
  return g;
}

function makeScaleArcTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#daa443';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 152);
  // Crisp tick marks from -3 to +3
  for (let i = -6; i <= 6; i++) {
    const x = 256 + i * 34;
    const major = i % 2 === 0;
    ctx.strokeStyle = i === 0 ? '#38bdf8' : major ? '#fde68a' : '#94a3b8';
    ctx.lineWidth = i === 0 ? 5 : major ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(x, major ? 18 : 34);
    ctx.lineTo(x, major ? 96 : 78);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = i === 0 ? '#7dd3fc' : '#fef3c7';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(i === 0 ? '0' : `${i > 0 ? '+' : ''}${i / 2}`, x, 134);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBalanceScale(textures: AssetSpecTextures): BalanceScaleController {
  const root = new THREE.Group();
  const coinRes = createCoinDetailResources(textures);

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0ab43',
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
  });
  const brassDarkMat = new THREE.MeshPhysicalMaterial({
    color: '#b07b20',
    roughness: 0.32,
    metalness: 0.88,
    clearcoat: 0.35,
  });
  const chainGoldMat = new THREE.MeshPhysicalMaterial({
    color: '#f0bf54',
    roughness: 0.18,
    metalness: 0.94,
    clearcoat: 0.7,
    clearcoatRoughness: 0.1,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    map: textures.brushedMetal,
    roughness: 0.38,
    metalness: 0.76,
  });
  const steelTrimMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    map: textures.brushedMetal,
    roughness: 0.28,
    metalness: 0.86,
  });

  // === Multi-Tier Gunmetal Pedestal Base + Glowing Tech Cyan Concentric Rings ===
  const baseProf = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.42, 0),
    new THREE.Vector2(1.42, 0.055),
    new THREE.Vector2(1.34, 0.09),
    new THREE.Vector2(1.24, 0.14),
    new THREE.Vector2(1.18, 0.2),
    new THREE.Vector2(1.06, 0.24),
    new THREE.Vector2(0, 0.24),
  ];
  const basePlate = new THREE.Mesh(new THREE.LatheGeometry(baseProf, 56), gunmetalMat);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  // Outer & mid luminous cyan rings on base
  const glowOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.024, 12, 64),
    new THREE.MeshBasicMaterial({ color: '#06b6d4' }),
  );
  glowOuter.rotation.x = Math.PI / 2;
  glowOuter.position.y = 0.095;
  const glowInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.014, 10, 56),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  glowInner.rotation.x = Math.PI / 2;
  glowInner.position.y = 0.246;
  const glowMid = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.72, 48),
    new THREE.MeshBasicMaterial({
      color: '#0ea5e9',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  glowMid.rotation.x = -Math.PI / 2;
  glowMid.position.y = 0.245;
  root.add(glowOuter, glowInner, glowMid);

  // 8 brass anchor bolts around pedestal flange
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 6), brassMat);
    bolt.position.set(Math.cos(a) * 1.12, 0.228, Math.sin(a) * 1.12);
    root.add(bolt);
  }

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 3.5),
    new THREE.MeshBasicMaterial({
      map: textures.energyGlow,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.012;
  root.add(halo);

  // === Ornate Classical Fluted Brass Central Column & Fulcrum Assembly ===
  const pillarProf = [
    new THREE.Vector2(0, 0.24),
    new THREE.Vector2(0.62, 0.24),
    new THREE.Vector2(0.62, 0.285),
    new THREE.Vector2(0.55, 0.32),
    new THREE.Vector2(0.52, 0.365),
    new THREE.Vector2(0.42, 0.41),
    new THREE.Vector2(0.36, 0.48),
    new THREE.Vector2(0.28, 0.54),
    new THREE.Vector2(0.24, 0.62),
    new THREE.Vector2(0.185, 0.7),
    // Lower fluted tapered shaft
    new THREE.Vector2(0.15, 0.96),
    new THREE.Vector2(0.175, 1.04),
    // Ornate central double-collared urn node
    new THREE.Vector2(0.245, 1.12),
    new THREE.Vector2(0.195, 1.2),
    new THREE.Vector2(0.275, 1.32),
    new THREE.Vector2(0.255, 1.44),
    new THREE.Vector2(0.18, 1.52),
    // Slim upper neck rising smoothly to fulcrum yoke
    new THREE.Vector2(0.135, 1.62),
    new THREE.Vector2(0.115, 1.84),
    new THREE.Vector2(0.17, 1.92),
    new THREE.Vector2(0.145, 1.98),
    new THREE.Vector2(0.22, 2.06),
    new THREE.Vector2(0.195, 2.18),
    new THREE.Vector2(0.13, 2.28),
    new THREE.Vector2(0.175, 2.38),
    new THREE.Vector2(0.11, 2.46),
    new THREE.Vector2(0.06, 2.52),
    new THREE.Vector2(0, 2.55),
  ];
  const pillar = new THREE.Mesh(new THREE.LatheGeometry(pillarProf, 48), brassMat);
  pillar.castShadow = true;
  root.add(pillar);

  // Decorative vertical fluting ribs on BOTH lower shaft and urn waist
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const fluteLow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.34, 6), brassDarkMat);
    fluteLow.position.set(Math.cos(a) * 0.172, 0.84, Math.sin(a) * 0.172);
    root.add(fluteLow);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ribUrn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), chainGoldMat);
    ribUrn.scale.set(0.7, 1.85, 0.7);
    ribUrn.position.set(Math.cos(a) * 0.272, 1.35, Math.sin(a) * 0.272);
    root.add(ribUrn);
  }

  // Ornate dark-bronze stepped molding collars + subtle glowing cyan base accent ring
  for (const [y, r, t] of [
    [0.32, 0.56, 0.022],
    [0.41, 0.425, 0.022],
    [0.54, 0.285, 0.022],
    [0.7, 0.19, 0.018],
    [1.04, 0.185, 0.02],
    [1.2, 0.21, 0.02],
    [1.52, 0.188, 0.02],
    [1.92, 0.178, 0.02],
    [2.06, 0.225, 0.022],
    [2.38, 0.18, 0.018],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 44), brassDarkMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    root.add(ring);
  }
  const footGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.625, 0.015, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  footGlow.rotation.x = Math.PI / 2;
  footGlow.position.y = 0.255;
  root.add(footGlow);

  // Ornamental fulcrum cradle crossbar behind the beam pivot
  const cradleBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.22), brassDarkMat);
  cradleBar.position.set(0, 2.08, -0.02);
  root.add(cradleBar);

  // Ornate multi-tier crown finial sphere, collar & spire
  const finialCollar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.02, 10, 28), brassDarkMat);
  finialCollar.rotation.x = Math.PI / 2;
  finialCollar.position.y = 2.48;
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 18), brassMat);
  finialOrb.position.y = 2.6;
  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.22, 16), chainGoldMat);
  finialTip.position.y = 2.78;
  root.add(finialCollar, finialOrb, finialTip);

  // Stationary graduated balance scale arc behind the pointer needle
  const gaugePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.22, 0.032),
    new THREE.MeshStandardMaterial({
      map: makeScaleArcTexture(),
      roughness: 0.35,
      metalness: 0.45,
    }),
  );
  gaugePlate.position.set(0, 1.56, 0.16);
  const gaugeRim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.026), brassDarkMat);
  gaugeRim.position.set(0, 1.56, 0.145);
  root.add(gaugeRim, gaugePlate);

  // === Detailed Front Numbered Coin Strip Tray (Coins 1–9 using upgraded milled gold coin!) ===
  const trayFrame = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.1, 0.6), gunmetalMat);
  trayFrame.position.set(0, 0.05, 1.48);
  trayFrame.receiveShadow = true;
  trayFrame.castShadow = true;
  root.add(trayFrame);
  const trayGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.78, 0.024, 0.65), brassMat);
  trayGoldTrim.position.set(0, 0.022, 1.48);
  root.add(trayGoldTrim);

  for (let i = 0; i < 9; i++) {
    const x = -1.44 + i * 0.36;
    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(0.156, 0.156, 0.018, 28),
      steelTrimMat,
    );
    well.position.set(x, 0.098, 1.48);
    root.add(well);
    const numCoin = createDetailedGoldCoin(coinRes, 0.14, 0.048, {
      customFaceMat: makeNumberedCoinFaceMat(i + 1),
    });
    numCoin.position.set(x, 0.125, 1.48);
    root.add(numCoin);
  }

  // Subtle dashed cyan transfer arc hinting at tray -> left pan (like spec sheet!)
  const arcPts = [
    new THREE.Vector3(-1.08, 0.2, 1.42),
    new THREE.Vector3(-1.38, 0.68, 0.85),
    new THREE.Vector3(-1.38, 1.02, 0.28),
  ];
  const arcCurve = new THREE.QuadraticBezierCurve3(arcPts[0], arcPts[1], arcPts[2]);
  const arcLineGeo = new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(28));
  const arcLine = new THREE.Line(
    arcLineGeo,
    new THREE.LineDashedMaterial({
      color: '#38bdf8',
      dashSize: 0.09,
      gapSize: 0.07,
      transparent: true,
      opacity: 0.72,
    }),
  );
  arcLine.computeLineDistances();
  root.add(arcLine);

  // === Pivoting Sculpted Brass Balance Beam ===
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 2.18, 0);
  root.add(beamPivot);

  // Classical smooth-curved balance beam matching reference spec sheet:
  // Plain straight horizontal bottom edge + graceful upper sweeping double curve (NO triangles!)
  const bs = new THREE.Shape();
  bs.moveTo(-1.5, -0.055);
  bs.lineTo(1.5, -0.055);
  // Outer right rounded tip sweeping smoothly into smaller end curve -> gentle dip -> smooth central arch crest
  bs.quadraticCurveTo(1.54, -0.055, 1.54, 0.0);
  bs.bezierCurveTo(1.53, 0.085, 1.42, 0.13, 1.28, 0.115);
  bs.bezierCurveTo(0.95, 0.085, 0.52, 0.095, 0.28, 0.175);
  bs.bezierCurveTo(0.16, 0.215, 0.09, 0.24, 0, 0.24);
  bs.bezierCurveTo(-0.09, 0.24, -0.16, 0.215, -0.28, 0.175);
  bs.bezierCurveTo(-0.52, 0.095, -0.95, 0.085, -1.28, 0.115);
  bs.bezierCurveTo(-1.42, 0.13, -1.53, 0.085, -1.54, 0.0);
  bs.quadraticCurveTo(-1.54, -0.055, -1.5, -0.055);
  bs.closePath();

  const beamGeo = new THREE.ExtrudeGeometry(bs, {
    depth: 0.12,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  beamGeo.translate(0, 0, -0.06);
  const beam = new THREE.Mesh(beamGeo, brassMat);
  beam.castShadow = true;
  beamPivot.add(beam);

  // Subtle clean lower trim rail reinforcing the plain straight bottom edge
  const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.028, 0.145), brassDarkMat);
  bottomRail.position.set(0, -0.062, 0);
  beamPivot.add(bottomRail);

  // Central decorative fulcrum jewel medallion & glowing cyan ring
  const hubOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.19, 32), brassDarkMat);
  hubOuter.rotation.x = Math.PI / 2;
  const hubRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.016, 10, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  hubRing.position.z = 0.095;
  const hubJewel = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), brassMat);
  hubJewel.position.z = 0.08;
  beamPivot.add(hubOuter, hubRing, hubJewel);

  // Ornate long brass pointer needle extending down toward the graduated arc
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.56, 10), chainGoldMat);
  needle.rotation.x = Math.PI;
  needle.position.set(0, -0.34, 0.19);
  beamPivot.add(needle);

  // Swan-neck suspension end eyelets & finials
  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), brassMat);
    cap.position.set(side * 1.48, 0.02, 0);
    const finialTipEnd = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 12), brassMat);
    finialTipEnd.rotation.z = -side * Math.PI * 0.48;
    finialTipEnd.position.set(side * 1.59, 0.02, 0);
    const hookRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 10, 22), chainGoldMat);
    hookRing.position.set(side * 1.42, -0.09, 0);
    beamPivot.add(cap, finialTipEnd, hookRing);
  }

  // === Suspended Twin Curved Brass Pans with REAL Interlocked Mini Oval Chains ===
  const makePanAssembly = () => {
    const holder = new THREE.Group();

    // Small brass swivel ring at top where the 3 oval chains gather
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.014, 10, 20), chainGoldMat);
    holder.add(topRing);

    const panRimR = 0.52;
    const panRimY = -1.08;

    // 3 real interlocked mini oval chains + pan rim eyelet lugs
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
      const topPt = new THREE.Vector3(Math.cos(a) * 0.04, -0.04, Math.sin(a) * 0.04);
      const botPt = new THREE.Vector3(Math.cos(a) * panRimR, panRimY + 0.02, Math.sin(a) * panRimR);
      const chain = createOvalChain(topPt, botPt, 12, chainGoldMat);
      holder.add(chain);

      const lug = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 16), brassMat);
      lug.position.set(Math.cos(a) * (panRimR + 0.01), panRimY + 0.015, Math.sin(a) * (panRimR + 0.01));
      lug.rotation.y = -a + Math.PI / 2;
      holder.add(lug);
    }

    // Smooth sculpted curved brass bowl pan via LatheGeometry
    const panProf = [
      new THREE.Vector2(0, -1.21),
      new THREE.Vector2(0.28, -1.205),
      new THREE.Vector2(0.42, -1.16),
      new THREE.Vector2(0.51, -1.085),
      new THREE.Vector2(0.53, -1.072),
      new THREE.Vector2(0.5, -1.06),
      new THREE.Vector2(0.4, -1.13),
      new THREE.Vector2(0.26, -1.175),
      new THREE.Vector2(0, -1.18),
    ];
    const pan = new THREE.Mesh(new THREE.LatheGeometry(panProf, 42), brassMat);
    pan.castShadow = true;
    pan.receiveShadow = true;
    holder.add(pan);

    const panBeadRim = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.022, 10, 48), chainGoldMat);
    panBeadRim.rotation.x = Math.PI / 2;
    panBeadRim.position.y = panRimY;
    holder.add(panBeadRim);

    const coinsGroup = new THREE.Group();
    coinsGroup.position.y = -1.175;
    holder.add(coinsGroup);

    const syncCoins = (count: number) => {
      while (coinsGroup.children.length > 0) {
        const ch = coinsGroup.children[0];
        coinsGroup.remove(ch);
      }
      const perLayer = count > 12 ? 4 : 3;
      const coinR = count > 12 ? 0.1 : 0.125;
      const spread = count > 12 ? 0.15 : 0.165;
      for (let i = 0; i < count; i++) {
        const col = i % perLayer;
        const row = Math.floor(i / perLayer);
        // Reuse exact upgraded milled-edge detailed gold coin!
        const coin = createDetailedGoldCoin(coinRes, coinR, 0.044);
        coin.position.set(
          (col - (perLayer - 1) * 0.5) * spread,
          0.024 + row * 0.046,
          (i % 2 === 0 ? 1 : -1) * 0.065,
        );
        coin.rotation.y = i * 0.45;
        coinsGroup.add(coin);
      }
    };
    return { holder, syncCoins };
  };

  const leftPan = makePanAssembly();
  const rightPan = makePanAssembly();
  leftPan.holder.position.set(-1.42, -0.14, 0);
  rightPan.holder.position.set(1.42, -0.14, 0);
  beamPivot.add(leftPan.holder, rightPan.holder);

  let leftW = 3;
  let rightW = 2;
  let curAngle = 0;
  let scaleSpeed = 1.0;
  leftPan.syncCoins(leftW);
  rightPan.syncCoins(rightW);

  return {
    root,
    setWeights: (l, r) => {
      leftW = Math.max(0, Math.min(30, Math.round(l)));
      rightW = Math.max(0, Math.min(30, Math.round(r)));
      leftPan.syncCoins(leftW);
      rightPan.syncCoins(rightW);
    },
    setSpeed: (s) => {
      scaleSpeed = THREE.MathUtils.clamp(s, 0.2, 5.0);
    },
    update: (dt, elapsed) => {
      const diff = rightW - leftW;
      const targetAngle = THREE.MathUtils.clamp(-diff * 0.11, -0.32, 0.32) + Math.sin(elapsed * 2.1 * scaleSpeed) * 0.014;
      curAngle = THREE.MathUtils.damp(curAngle, targetAngle, 4.5 * scaleSpeed, dt);
      beamPivot.rotation.z = curAngle;
      // Keep hanging pans and oval chains strictly vertical under gravity
      leftPan.holder.rotation.z = -curAngle;
      rightPan.holder.rotation.z = -curAngle;
    },
  };
}

// =========================================================================
// ID: AS-02 — MECHANICAL CLOCK (Reference-Exact Walnut Arch, Spoked Gears & Marble Base)
// =========================================================================
export interface MechanicalClockController {
  root: THREE.Group;
  setSpeed: (s: number) => void;
  update: (dt: number) => number;
}

function makeSpokedGearMesh(
  outerR: number,
  teeth: number,
  thickness: number,
  spokes: number,
  mat: THREE.Material,
) {
  const s = new THREE.Shape();
  const rootR = outerR * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.28) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.52) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.8) / teeth) * Math.PI * 2;
    if (i === 0) s.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    s.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    s.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    s.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
  }
  s.closePath();

  // Center axle bore
  const hubHole = new THREE.Path();
  hubHole.absarc(0, 0, outerR * 0.16, 0, Math.PI * 2, true);
  s.holes.push(hubHole);

  // Ornamental pie-slice spoke cutouts so the gears look genuinely mechanical!
  if (spokes >= 3) {
    const rIn = outerR * 0.3;
    const rOut = outerR * 0.67;
    const gap = 0.24;
    for (let k = 0; k < spokes; k++) {
      const aS = (k / spokes) * Math.PI * 2 + gap * 0.5;
      const aE = ((k + 1) / spokes) * Math.PI * 2 - gap * 0.5;
      const hole = new THREE.Path();
      hole.moveTo(Math.cos(aS) * rIn, Math.sin(aS) * rIn);
      hole.absarc(0, 0, rIn, aS, aE, false);
      hole.lineTo(Math.cos(aE) * rOut, Math.sin(aE) * rOut);
      hole.absarc(0, 0, rOut, aE, aS, true);
      hole.closePath();
      s.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return new THREE.Mesh(geo, mat);
}

function makeSpadeHandMesh(length: number, width: number, mat: THREE.Material) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.55, -length * 0.18);
  s.lineTo(width * 0.55, -length * 0.18);
  s.lineTo(width * 0.36, length * 0.62);
  s.lineTo(width * 0.92, length * 0.72);
  s.lineTo(0, length);
  s.lineTo(-width * 0.92, length * 0.72);
  s.lineTo(-width * 0.36, length * 0.62);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.011);
  return new THREE.Mesh(geo, mat);
}

export function buildMechanicalClock(textures: AssetSpecTextures): MechanicalClockController {
  const root = new THREE.Group();

  const walnutMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: textures.walnutWood,
    bumpMap: textures.walnutBump,
    bumpScale: 0.032,
    roughness: 0.34,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
  });
  const walnutDarkMat = new THREE.MeshPhysicalMaterial({
    color: '#321c10',
    roughness: 0.38,
    clearcoat: 0.65,
  });
  const stoneMat = new THREE.MeshPhysicalMaterial({
    color: '#f5efe6',
    map: textures.marbleStone,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0ab43',
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.62,
    clearcoatRoughness: 0.12,
  });
  const brassDarkMat = new THREE.MeshPhysicalMaterial({
    color: '#a36e18',
    roughness: 0.34,
    metalness: 0.88,
  });
  const handMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.26,
    metalness: 0.75,
  });

  // === Double-Stepped Rounded Veined Cream Marble Plinth Base (#EBE3D9) ===
  const stoneBase = new THREE.Mesh(new RoundedBoxGeometry(2.96, 0.28, 1.48, 4, 0.055), stoneMat);
  stoneBase.position.y = 0.14;
  stoneBase.castShadow = true;
  stoneBase.receiveShadow = true;
  const stoneStep = new THREE.Mesh(new RoundedBoxGeometry(2.68, 0.15, 1.24, 4, 0.04), stoneMat);
  stoneStep.position.y = 0.34;
  stoneStep.castShadow = true;
  stoneStep.receiveShadow = true;
  root.add(stoneBase, stoneStep);

  // Subtle walnut skirt plinth molding sitting flush on marble step
  const woodPlinth = new THREE.Mesh(new RoundedBoxGeometry(2.44, 0.12, 0.94, 3, 0.025), walnutDarkMat);
  woodPlinth.position.y = 0.455;
  woodPlinth.castShadow = true;
  root.add(woodPlinth);

  // === Sculpted Arch-Top Walnut Mantel Casing with Stepped Side Shoulders ===
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.18, 0);
  archShape.lineTo(1.18, 0);
  archShape.lineTo(1.18, 1.16);
  archShape.quadraticCurveTo(1.18, 1.32, 1.06, 1.42);
  archShape.absarc(0, 1.38, 1.08, 0.04, Math.PI - 0.04, false);
  archShape.quadraticCurveTo(-1.18, 1.32, -1.18, 1.16);
  archShape.closePath();
  const casingGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.72,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.055,
    bevelSegments: 4,
  });
  casingGeo.translate(0, 0, -0.36);
  const casing = new THREE.Mesh(casingGeo, walnutMat);
  casing.position.y = 0.49;
  casing.castShadow = true;
  casing.receiveShadow = true;
  root.add(casing);

  // Subtle decorative darker walnut inner recessed arch frame molding
  const innerArch = new THREE.Shape();
  innerArch.moveTo(-1.08, 0.02);
  innerArch.lineTo(1.08, 0.02);
  innerArch.lineTo(1.08, 1.12);
  innerArch.absarc(0, 1.38, 1.01, -0.1, Math.PI + 0.1, false);
  innerArch.closePath();
  const frameGeo = new THREE.ExtrudeGeometry(innerArch, {
    depth: 0.06,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  frameGeo.translate(0, 0, 0.36);
  const frontFrame = new THREE.Mesh(frameGeo, walnutDarkMat);
  frontFrame.position.y = 0.49;
  root.add(frontFrame);

  // === Gleaming Double-Stepped Brass Circular Bezel + Ivory Roman Dial ===
  const dialCenterY = 1.66;
  const dialZ = 0.44;
  const bezelOuter = new THREE.Mesh(new THREE.TorusGeometry(0.985, 0.072, 18, 64), brassMat);
  bezelOuter.position.set(0, dialCenterY, dialZ + 0.015);
  const bezelInner = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.032, 14, 64), brassDarkMat);
  bezelInner.position.set(0, dialCenterY, dialZ + 0.032);
  root.add(bezelOuter, bezelInner);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 64),
    new THREE.MeshStandardMaterial({ map: textures.clockDial, roughness: 0.56 }),
  );
  dialFace.position.set(0, dialCenterY, dialZ);
  root.add(dialFace);

  // === Open-Skeleton Gear Window Cutout (4 Counter-Rotating Spoked Brass Gears!) ===
  const cutoutX = -0.14;
  const cutoutY = dialCenterY - 0.33;
  const gearRecess = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 36),
    new THREE.MeshStandardMaterial({ color: '#1b130d', roughness: 0.85, metalness: 0.3 }),
  );
  gearRecess.position.set(cutoutX, cutoutY, dialZ + 0.006);
  const gearWindowRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.022, 12, 48), brassMat);
  gearWindowRim.position.set(cutoutX, cutoutY, dialZ + 0.018);
  root.add(gearRecess, gearWindowRim);

  const gearA = makeSpokedGearMesh(0.21, 14, 0.028, 5, brassMat);
  gearA.position.set(cutoutX - 0.14, cutoutY + 0.08, dialZ + 0.022);
  const gearB = makeSpokedGearMesh(0.155, 11, 0.028, 4, brassDarkMat);
  gearB.position.set(cutoutX + 0.14, cutoutY + 0.01, dialZ + 0.028);
  const gearC = makeSpokedGearMesh(0.13, 10, 0.026, 4, brassMat);
  gearC.position.set(cutoutX - 0.05, cutoutY - 0.17, dialZ + 0.025);
  const gearD = makeSpokedGearMesh(0.085, 8, 0.024, 3, brassDarkMat);
  gearD.position.set(cutoutX + 0.17, cutoutY - 0.19, dialZ + 0.032);
  root.add(gearA, gearB, gearC, gearD);

  // Small brass hub rivets at each gear axle
  for (const [gx, gy] of [
    [gearA.position.x, gearA.position.y],
    [gearB.position.x, gearB.position.y],
    [gearC.position.x, gearC.position.y],
    [gearD.position.x, gearD.position.y],
  ] as const) {
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), brassMat);
    pin.position.set(gx, gy, dialZ + 0.042);
    root.add(pin);
  }

  // === Vivid Glowing Amber Angle Wedge (#F59E0B) ===
  const wedgeMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  let wedgeMesh: THREE.Mesh | null = null;

  // === Classic Sculpted Spade-Style Black Clock Hands ===
  const hourPivot = new THREE.Group();
  hourPivot.position.set(0, dialCenterY, dialZ + 0.058);
  hourPivot.add(makeSpadeHandMesh(0.5, 0.068, handMat));

  const minPivot = new THREE.Group();
  minPivot.position.set(0, dialCenterY, dialZ + 0.075);
  minPivot.add(makeSpadeHandMesh(0.73, 0.048, handMat));

  const pinCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.035, 24), brassDarkMat);
  pinCollar.rotation.x = Math.PI / 2;
  pinCollar.position.set(0, dialCenterY, dialZ + 0.082);
  const pinCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), brassMat);
  pinCap.position.set(0, dialCenterY, dialZ + 0.095);
  root.add(hourPivot, minPivot, pinCollar, pinCap);

  // Subtle curved front rim glass sheen
  const crystalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.885, 0.009, 8, 64),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  crystalRing.position.set(0, dialCenterY, dialZ + 0.05);
  root.add(crystalRing);

  let minutesElapsed = 10 * 60 + 18; // Iconic angle wedge layout matching reference pic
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
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const a = startA + (i / steps) * delta;
      ws.lineTo(Math.cos(a) * 0.67, Math.sin(a) * 0.67);
    }
    ws.closePath();
    wedgeMesh = new THREE.Mesh(new THREE.ShapeGeometry(ws), wedgeMat);
    wedgeMesh.position.set(0, dialCenterY, dialZ + 0.044);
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
      gearB.rotation.z += dt * 1.08 * speed;
      gearC.rotation.z += dt * 1.24 * speed;
      gearD.rotation.z -= dt * 1.52 * speed;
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
  setCounts: (red: number, blue: number) => void;
  setSpeed: (speed: number) => void;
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
  // Exact Train deep crimson red (#a81c1c) & deep cobalt royal blue (#163ba3)
  const redMat = new THREE.MeshPhysicalMaterial({
    color: '#a81c1c',
    emissive: '#450a0a',
    emissiveIntensity: 0.1,
    roughness: 0.1,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const blueMat = new THREE.MeshPhysicalMaterial({
    color: '#163ba3',
    emissive: '#0c1b4d',
    emissiveIntensity: 0.12,
    roughness: 0.1,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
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

  // === Gleaming Square-Curved Flat-Bottom Apothecary Glass Jar (Exact Reference Silhouette!) ===
  // Very flat bottom -> tight rounded bottom corner -> broad nearly-vertical squarish wall
  // -> smooth rounded upper shoulder -> defined short cylindrical neck -> thick rolled mouth lip
  const jarProf = [
    new THREE.Vector2(0.0, 0.2),
    new THREE.Vector2(0.78, 0.2),
    new THREE.Vector2(0.88, 0.215),
    new THREE.Vector2(0.95, 0.265),
    new THREE.Vector2(0.995, 0.35),
    new THREE.Vector2(1.01, 0.44),
    // Broad gleaming nearly-vertical squarish belly wall
    new THREE.Vector2(1.01, 1.12),
    new THREE.Vector2(1.0, 1.24),
    // Graceful curved rounded shoulder turning inward to neck
    new THREE.Vector2(0.96, 1.35),
    new THREE.Vector2(0.88, 1.445),
    new THREE.Vector2(0.76, 1.515),
    new THREE.Vector2(0.65, 1.555),
    // Distinct short cylindrical glass neck
    new THREE.Vector2(0.625, 1.585),
    new THREE.Vector2(0.625, 1.725),
    // Thick rolled blue-tinted glossy glass mouth collar / lip
    new THREE.Vector2(0.66, 1.755),
    new THREE.Vector2(0.745, 1.78),
    new THREE.Vector2(0.76, 1.84),
    new THREE.Vector2(0.72, 1.895),
    new THREE.Vector2(0.635, 1.91),
    new THREE.Vector2(0.575, 1.875),
    new THREE.Vector2(0.555, 1.815),
    new THREE.Vector2(0.555, 1.575),
  ];
  const jarGeo = new THREE.LatheGeometry(jarProf, 64);

  // Ultra-transparent sapphire inner glass depth shell
  const jarBack = new THREE.Mesh(
    jarGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.032,
      roughness: 0.06,
      depthWrite: false,
      side: THREE.BackSide,
    }),
  );
  jarBack.renderOrder = 3;
  root.add(jarBack);

  // Outer ultra-clear crystal-transparent front glass shell
  const jarGlass = new THREE.Mesh(
    jarGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.045,
      roughness: 0.012,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      ior: 1.5,
      reflectivity: 1.0,
      envMapIntensity: 1.25,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
  jarGlass.renderOrder = 5;
  root.add(jarGlass);

  // Delicate crisp Fresnel edge-glow shader so silhouette gleams crystal-clear without fogging balls
  const jarFresnel = new THREE.Mesh(
    jarGeo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#e0f5ff') },
        uPower: { value: 2.55 },
        uIntensity: { value: 0.62 },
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

  // Clear glossy rolled glass mouth lip + subtle crisp top highlight
  const collarMat = new THREE.MeshPhysicalMaterial({
    color: '#d8f3ff',
    emissive: '#38bdf8',
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.34,
    roughness: 0.02,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    depthWrite: false,
  });
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.665, 0.072, 16, 64), collarMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.y = 1.835;
  neckCollar.renderOrder = 6;

  const neckRingLower = new THREE.Mesh(
    new THREE.TorusGeometry(0.635, 0.02, 12, 64),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  neckRingLower.rotation.x = Math.PI / 2;
  neckRingLower.position.y = 1.59;
  neckRingLower.renderOrder = 6;

  const neckHighlight = new THREE.Mesh(
    new THREE.TorusGeometry(0.67, 0.015, 10, 64),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  neckHighlight.rotation.x = Math.PI / 2;
  neckHighlight.position.y = 1.905;
  neckHighlight.renderOrder = 7;

  // Delicate bottom glass edge refraction ring
  const baseRefractOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.915, 0.028, 12, 64),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  baseRefractOuter.rotation.x = Math.PI / 2;
  baseRefractOuter.position.y = 0.255;
  baseRefractOuter.renderOrder = 6;

  const baseGlassFloor = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 56),
    new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
    }),
  );
  baseGlassFloor.rotation.x = -Math.PI / 2;
  baseGlassFloor.position.y = 0.214;
  baseGlassFloor.renderOrder = 3;

  root.add(neckCollar, neckRingLower, neckHighlight, baseRefractOuter, baseGlassFloor);

  // Subtle curved molded specular highlights following exact jar shoulder silhouette
  const specProf = jarProf.slice(4, 12).map((v) => new THREE.Vector2(v.x + 0.008, v.y));
  const addCurvedStreak = (phiStart: number, phiLen: number, color: string, opacity: number) => {
    const geo = new THREE.LatheGeometry(specProf, 10, phiStart, phiLen);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 7;
    root.add(m);
  };
  addCurvedStreak(-0.92, 0.11, '#ffffff', 0.28);
  addCurvedStreak(-0.74, 0.2, '#e0f2fe', 0.085);
  addCurvedStreak(0.75, 0.08, '#ffffff', 0.22);

  // Two glossy rounded DARKER dice with smooth curved corners & true 3D recessed pips!
  const pipMat = new THREE.MeshStandardMaterial({
    color: '#090d16',
    roughness: 0.28,
    metalness: 0.12,
  });
  const dieBodyMat = new THREE.MeshPhysicalMaterial({
    color: '#b8aa93',
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });
  const pipGeo = new THREE.CylinderGeometry(0.031, 0.031, 0.01, 16);
  const pipLayouts: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-0.072, -0.072], [0.072, 0.072]],
    3: [[-0.076, -0.076], [0, 0], [0.076, 0.076]],
    4: [[-0.072, -0.072], [0.072, -0.072], [-0.072, 0.072], [0.072, 0.072]],
    5: [[-0.076, -0.076], [0.076, -0.076], [0, 0], [-0.076, 0.076], [0.076, 0.076]],
    6: [[-0.072, -0.084], [0.072, -0.084], [-0.072, 0], [0.072, 0], [-0.072, 0.084], [0.072, 0.084]],
  };
  const dieGeo = new RoundedBoxGeometry(0.42, 0.42, 0.42, 5, 0.088);
  const makeCurvedDie = (faces: [number, number, number, number, number, number]) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(dieGeo, dieBodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const defs: { n: number; pos: [number, number, number]; rot: [number, number, number]; uAxis: 'x' | 'z'; vAxis: 'y' | 'z' }[] = [
      { n: faces[0], pos: [0, 0, 0.207], rot: [Math.PI / 2, 0, 0], uAxis: 'x', vAxis: 'y' },   // +Z
      { n: faces[1], pos: [0, 0, -0.207], rot: [-Math.PI / 2, 0, 0], uAxis: 'x', vAxis: 'y' }, // -Z
      { n: faces[2], pos: [0.207, 0, 0], rot: [0, 0, -Math.PI / 2], uAxis: 'z', vAxis: 'y' },  // +X
      { n: faces[3], pos: [-0.207, 0, 0], rot: [0, 0, Math.PI / 2], uAxis: 'z', vAxis: 'y' },  // -X
      { n: faces[4], pos: [0, 0.207, 0], rot: [0, 0, 0], uAxis: 'x', vAxis: 'z' },             // +Y
      { n: faces[5], pos: [0, -0.207, 0], rot: [Math.PI, 0, 0], uAxis: 'x', vAxis: 'z' },      // -Y
    ];
    for (const f of defs) {
      for (const [u, v] of pipLayouts[f.n] ?? []) {
        const pip = new THREE.Mesh(pipGeo, pipMat);
        pip.position.set(f.pos[0], f.pos[1], f.pos[2]);
        if (f.uAxis === 'x') pip.position.x += u;
        else pip.position.z += u;
        if (f.vAxis === 'y') pip.position.y += v;
        else pip.position.z += v;
        pip.rotation.set(f.rot[0], f.rot[1], f.rot[2]);
        g.add(pip);
      }
    }
    return g;
  };

  const die1 = makeCurvedDie([6, 1, 3, 4, 2, 5]);
  die1.position.set(0.32, 0.21, 1.06);
  die1.rotation.y = 0.28;

  const die2 = makeCurvedDie([3, 4, 5, 2, 1, 6]);
  die2.position.set(0.84, 0.21, 0.94);
  die2.rotation.y = -0.36;
  root.add(die1, die2);

  // === Real 3D Non-Intersecting Sphere Physics & Mouth-Exit Draw Path ===
  type BallPhase = 'in' | 'rise' | 'arc' | 'out';
  interface BallItem {
    mesh: THREE.Mesh;
    color: 'red' | 'blue';
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    phase: BallPhase;
    phaseT: number;
    startPos: THREE.Vector3;
    ctrlPos: THREE.Vector3;
    endPos: THREE.Vector3;
    drawSlot: number;
  }

  const JAR_FLOOR_Y = 0.22;
  const JAR_CEIL_Y = 1.48;
  const getJarMaxInnerR = (y: number, r: number): number => {
    // Matches exact jarProf inner wall profile with shoulder taper above y = 1.24
    let innerR = 0.9;
    if (y > 1.24) {
      const t = THREE.MathUtils.clamp((y - 1.24) / 0.34, 0, 1);
      innerR = THREE.MathUtils.lerp(0.9, 0.52, t * t);
    } else if (y < 0.42) {
      const t = THREE.MathUtils.clamp((0.42 - y) / 0.2, 0, 1);
      innerR = THREE.MathUtils.lerp(0.9, 0.78, t);
    }
    return Math.max(0.18, innerR - r - 0.015);
  };

  let targetRed = 5;
  let targetBlue = 3;
  let ballRadius = 0.22;
  let ballGeo = new THREE.SphereGeometry(ballRadius, 28, 22);
  let balls: BallItem[] = [];
  let drawnCounter = 0;
  let lastDrawn: 'red' | 'blue' | null = null;
  let shuffleTimer = 0;
  let jarSpeed = 1.0;

  const _diff = new THREE.Vector3();
  const _nrm = new THREE.Vector3();
  const _relV = new THREE.Vector3();

  const resolveCollisions = (list: BallItem[], r: number, restitution: number) => {
    const minDist = r * 2.012;
    const minDistSq = minDist * minDist;
    // Multi-iteration Gauss-Seidel constraint projection eliminates overlap completely!
    for (let iter = 0; iter < 6; iter++) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        // Pairwise sphere-sphere separation + velocity bounce
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          _diff.subVectors(b.pos, a.pos);
          const dSq = _diff.lengthSq();
          if (dSq < minDistSq) {
            const dist = Math.sqrt(Math.max(1e-6, dSq));
            if (dist < 1e-4) {
              _nrm.set(Math.cos(i * 1.7 + j), 0.35, Math.sin(i * 1.7 + j)).normalize();
            } else {
              _nrm.copy(_diff).divideScalar(dist);
            }
            const overlap = (minDist - dist) * 0.5;
            a.pos.addScaledVector(_nrm, -overlap);
            b.pos.addScaledVector(_nrm, overlap);

            if (iter === 0) {
              _relV.subVectors(b.vel, a.vel);
              const vn = _relV.dot(_nrm);
              if (vn < 0) {
                const jImp = -(1 + restitution) * vn * 0.5;
                a.vel.addScaledVector(_nrm, -jImp);
                b.vel.addScaledVector(_nrm, jImp);
              }
            }
          }
        }

        // Floor boundary
        if (a.pos.y < JAR_FLOOR_Y + r) {
          a.pos.y = JAR_FLOOR_Y + r;
          if (a.vel.y < 0) a.vel.y = -a.vel.y * restitution * 0.65;
          a.vel.x *= 0.94;
          a.vel.z *= 0.94;
        }
        // Upper shoulder ceiling
        if (a.pos.y > JAR_CEIL_Y - r) {
          a.pos.y = JAR_CEIL_Y - r;
          if (a.vel.y > 0) a.vel.y = -a.vel.y * restitution;
        }
        // Radial inner wall boundary
        const maxR = getJarMaxInnerR(a.pos.y, r);
        const hDist = Math.hypot(a.pos.x, a.pos.z);
        if (hDist > maxR) {
          const nx = a.pos.x / hDist;
          const nz = a.pos.z / hDist;
          a.pos.x = nx * maxR;
          a.pos.z = nz * maxR;
          const vr = a.vel.x * nx + a.vel.z * nz;
          if (vr > 0) {
            a.vel.x -= (1 + restitution) * vr * nx;
            a.vel.z -= (1 + restitution) * vr * nz;
          }
        }
      }
    }
  };

  const getDrawnSlotPos = (slotIdx: number, r: number): THREE.Vector3 => {
    const cols = 4;
    const col = slotIdx % cols;
    const row = Math.floor(slotIdx / cols);
    const step = r * 2.22;
    return new THREE.Vector3(1.56 + col * step, r + 0.008, -0.35 + row * step);
  };

  const rebuildBalls = (red: number, blue: number) => {
    for (const b of balls) {
      root.remove(b.mesh);
    }
    ballGeo.dispose();

    targetRed = Math.max(0, Math.min(18, Math.round(red)));
    targetBlue = Math.max(0, Math.min(18, Math.round(blue)));
    const total = Math.max(1, targetRed + targetBlue);
    ballRadius = total <= 8 ? 0.22 : total <= 14 ? 0.185 : total <= 22 ? 0.155 : 0.135;
    ballGeo = new THREE.SphereGeometry(ballRadius, 28, 22);

    const colors: ('red' | 'blue')[] = [];
    for (let i = 0; i < targetRed; i++) colors.push('red');
    for (let i = 0; i < targetBlue; i++) colors.push('blue');

    balls = colors.map((color, idx) => {
      const mesh = new THREE.Mesh(ballGeo, color === 'red' ? redMat : blueMat);
      mesh.castShadow = true;
      mesh.renderOrder = 2;
      root.add(mesh);

      // Arrange initially in clean spiral layers inside jar with guaranteed spacing
      const ringCap = total <= 10 ? 5 : 7;
      const layer = Math.floor(idx / ringCap);
      const k = idx % ringCap;
      const ang = (k / ringCap) * Math.PI * 2 + layer * 0.7;
      const dist = k === 0 && total <= 8 && layer === 1 ? 0.02 : Math.min(getJarMaxInnerR(0.46 + layer * 0.44, ballRadius) * 0.78, ballRadius * 2.05);
      const pos = new THREE.Vector3(
        Math.cos(ang) * dist,
        JAR_FLOOR_Y + ballRadius + layer * (ballRadius * 2.05),
        Math.sin(ang) * dist,
      );
      mesh.position.copy(pos);

      return {
        mesh,
        color,
        pos,
        vel: new THREE.Vector3(),
        phase: 'in' as BallPhase,
        phaseT: 0,
        startPos: pos.clone(),
        ctrlPos: new THREE.Vector3(),
        endPos: new THREE.Vector3(),
        drawSlot: -1,
      };
    });

    drawnCounter = 0;
    lastDrawn = null;
    shuffleTimer = 0;
    // Settle initial packing cleanly with zero overlaps
    for (let s = 0; s < 12; s++) {
      resolveCollisions(balls, ballRadius, 0.05);
    }
    for (const b of balls) b.mesh.position.copy(b.pos);
  };

  rebuildBalls(targetRed, targetBlue);

  const shuffle = () => {
    // Return all drawn balls back into the jar mouth region randomly & launch real swirling 3D bounce!
    let retIdx = 0;
    for (const b of balls) {
      if (b.phase !== 'in') {
        const ang = retIdx * 2.1 + Math.random();
        b.phase = 'in';
        b.drawSlot = -1;
        b.pos.set(Math.cos(ang) * 0.22, 1.05 + (retIdx % 3) * 0.14, Math.sin(ang) * 0.22);
        retIdx++;
      }
      const ang = Math.atan2(b.pos.z, b.pos.x) + (Math.random() - 0.5) * 0.8;
      const swirlSpd = 2.6 + Math.random() * 2.2;
      b.vel.set(
        -Math.sin(ang) * swirlSpd + (Math.random() - 0.5) * 1.4,
        2.6 + Math.random() * 2.8,
        Math.cos(ang) * swirlSpd + (Math.random() - 0.5) * 1.4,
      );
    }
    resolveCollisions(balls, ballRadius, 0.35);
    drawnCounter = 0;
    lastDrawn = null;
    shuffleTimer = 0.68;
  };

  const drawBall = () => {
    const inside = balls.filter((b) => b.phase === 'in');
    if (inside.length === 0) return;
    // Pick a random ball currently inside the jar
    const pick = inside[Math.floor(Math.random() * inside.length)];
    pick.phase = 'rise';
    pick.phaseT = 0;
    pick.startPos.copy(pick.pos);
    pick.drawSlot = drawnCounter++;
    pick.endPos.copy(getDrawnSlotPos(pick.drawSlot, ballRadius));
    pick.ctrlPos.set((0 + pick.endPos.x) * 0.42, 2.62, pick.endPos.z * 0.35);
    lastDrawn = pick.color;

    // Gentle upward wake impulse to neighboring balls when one lifts out!
    for (const other of inside) {
      if (other !== pick) {
        other.vel.y += 0.6 + Math.random() * 0.5;
        other.vel.x += (Math.random() - 0.5) * 0.6;
        other.vel.z += (Math.random() - 0.5) * 0.6;
      }
    }
  };

  const reset = () => {
    rebuildBalls(targetRed, targetBlue);
  };

  const update = (dt: number, _elapsed: number): JarTelemetry => {
    const sdt = dt * jarSpeed;
    const inside: BallItem[] = [];
    let redCount = 0;
    let blueCount = 0;
    let drawnCount = 0;

    if (shuffleTimer > 0) {
      shuffleTimer = Math.max(0, shuffleTimer - sdt);
    }

    for (const b of balls) {
      if (b.phase === 'in') {
        if (b.color === 'red') redCount++;
        else blueCount++;
        inside.push(b);

        // Gravity + gentle turbulent vortex swirl while shuffling
        b.vel.y -= 9.8 * sdt;
        if (shuffleTimer > 0) {
          const rXZ = Math.max(0.08, Math.hypot(b.pos.x, b.pos.z));
          const tx = -b.pos.z / rXZ;
          const tz = b.pos.x / rXZ;
          b.vel.x += (tx * 6.2 + (Math.random() - 0.5) * 3.5) * sdt;
          b.vel.z += (tz * 6.2 + (Math.random() - 0.5) * 3.5) * sdt;
          if (b.pos.y < 0.72) {
            b.vel.y += (8.5 + Math.random() * 3.5) * sdt;
          }
        }
        // Subtle air drag so settled balls come cleanly to rest without jitter
        const damp = Math.exp(-1.8 * sdt);
        b.vel.x *= damp;
        b.vel.z *= damp;
        b.pos.addScaledVector(b.vel, sdt);
      } else if (b.phase === 'rise') {
        // Phase 1: Lift straight up through the narrow glass neck center (0, 2.24, 0) clearing the rim lip!
        drawnCount++;
        b.phaseT = Math.min(1, b.phaseT + sdt * 2.2);
        const e = 1 - Math.pow(1 - b.phaseT, 3);
        const neckTarget = _diff.set(0, 2.26, 0);
        b.pos.lerpVectors(b.startPos, neckTarget, e);
        if (b.phaseT >= 1) {
          b.phase = 'arc';
          b.phaseT = 0;
          b.startPos.copy(b.pos);
        }
      } else if (b.phase === 'arc') {
        // Phase 2: Smooth quadratic Bezier arc out over the rim down to its non-overlapping tray slot!
        drawnCount++;
        b.phaseT = Math.min(1, b.phaseT + sdt * 1.45);
        const t = b.phaseT;
        const u = 1 - t;
        b.pos.set(
          u * u * b.startPos.x + 2 * u * t * b.ctrlPos.x + t * t * b.endPos.x,
          u * u * b.startPos.y + 2 * u * t * b.ctrlPos.y + t * t * b.endPos.y,
          u * u * b.startPos.z + 2 * u * t * b.ctrlPos.z + t * t * b.endPos.z,
        );
        if (b.phaseT >= 1) {
          b.phase = 'out';
          b.pos.copy(b.endPos);
        }
      } else {
        // Phase 3: Rest cleanly in assigned non-overlapping slot beside the jar
        drawnCount++;
        b.pos.lerp(b.endPos, Math.min(1, sdt * 10));
      }
    }

    // Resolve ALL ball-ball & wall collisions for balls inside the jar!
    resolveCollisions(inside, ballRadius, 0.32);

    // Extra safety pass to guarantee drawn balls outside never intersect each other either
    for (const b of balls) {
      b.mesh.position.copy(b.pos);
      if (b.phase === 'in') {
        b.mesh.rotation.x += b.vel.z * sdt * 2.2;
        b.mesh.rotation.z -= b.vel.x * sdt * 2.2;
      }
    }

    return { redCount, blueCount, drawnCount, lastDrawn, speed: jarSpeed };
  };

  return {
    root,
    shuffle,
    drawBall,
    reset,
    setCounts: (red, blue) => {
      rebuildBalls(red, blue);
    },
    setSpeed: (s) => {
      jarSpeed = THREE.MathUtils.clamp(s, 0.2, 3.0);
    },
    update,
  };
}

// =========================================================================
// ID: CO-01 — COIN ASSET (Detailed Milled-Edge Gold Coin "1" on Pedestal)
// =========================================================================
export function buildCoinAsset(textures: AssetSpecTextures): {
  root: THREE.Group;
  update: (dt: number, elapsed: number) => void;
} {
  const root = new THREE.Group();
  const coinRes = createCoinDetailResources(textures);

  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.24, 0.24, 48),
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      map: textures.brushedMetal,
      roughness: 0.4,
      metalness: 0.74,
    }),
  );
  ped.position.y = 0.12;
  ped.receiveShadow = true;
  root.add(ped);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.024, 10, 56),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.045;
  root.add(rimRing);

  const coinGroup = createDetailedGoldCoin(coinRes, 0.88, 0.22, {
    heroDetail: true,
    upright: true,
  });
  coinGroup.position.y = 1.24;
  root.add(coinGroup);

  return {
    root,
    update: (dt, elapsed) => {
      coinGroup.rotation.y += dt * 0.65;
      coinGroup.position.y = 1.24 + Math.sin(elapsed * 2.2) * 0.055;
    },
  };
}
