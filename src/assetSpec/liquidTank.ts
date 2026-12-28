import * as THREE from 'three';
import { TankTelemetry } from '../types/assetSpec';
import { AssetSpecTextures } from './assetSpecTextures';

const _m4 = new THREE.Matrix4();
const _v3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

interface GateValveRig {
  group: THREE.Group;
  wheel: THREE.Group;
  stem: THREE.Mesh;
  openAmt: number;
}

interface FlowParticle {
  t: number;
  speedMul: number;
  radialOffset: number;
  angle: number;
}

interface UnderwaterBubble {
  x: number;
  y: number;
  z: number;
  speed: number;
  radius: number;
  wobble: number;
}

interface SplashDrop {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface LiquidTankController {
  root: THREE.Group;
  setInletOpen: (open: boolean) => void;
  setOutletOpen: (open: boolean) => void;
  setInletRate: (rate: number) => void;
  setOutletRate: (rate: number) => void;
  setCapacityL: (cap: number) => void;
  setLiters: (l: number) => void;
  setSpeed: (s: number) => void;
  setPlaying: (playing: boolean) => void;
  reset: () => void;
  update: (dt: number, elapsed: number) => TankTelemetry;
  getTelemetry: () => TankTelemetry;
}

function buildGateValve(
  bodyColor: string,
  steelMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial,
): GateValveRig {
  const group = new THREE.Group();

  const valveMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.34,
    metalness: 0.35,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });

  // Main cylindrical cast valve chamber
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.36, 20), valveMat);
  body.rotation.z = Math.PI / 2;
  group.add(body);

  // Center valve bulb
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), valveMat);
  bulb.scale.set(0.85, 1.05, 0.92);
  group.add(bulb);

  // Twin bolted steel flange collars flanking valve
  for (const fx of [-0.18, 0.18]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.055, 18), steelMat);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = fx;
    group.add(flange);

    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.075, 6), brassMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(fx, Math.cos(a) * 0.168, Math.sin(a) * 0.168);
      group.add(bolt);
    }
  }

  // Raised bonnet neck + hex packing nut
  const bonnet = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 0.2, 14), valveMat);
  bonnet.position.y = 0.18;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 6), brassMat);
  nut.position.y = 0.285;
  group.add(bonnet, nut);

  // Threaded brass stem (rises slightly as valve opens!)
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 10), brassMat);
  stem.position.y = 0.36;
  group.add(stem);

  // Spoked handwheel
  const wheel = new THREE.Group();
  wheel.position.y = 0.44;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.026, 10, 26), valveMat);
  rim.rotation.x = Math.PI / 2;
  wheel.add(rim);

  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.21, 8), valveMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.position.set(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1);
    spoke.rotation.y = -a;
    wheel.add(spoke);
  }
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.045, 12), brassMat);
  wheel.add(wheelHub);

  group.add(wheel);
  return { group, wheel, stem, openAmt: 1 };
}

function addBoltedCollar(
  parent: THREE.Group,
  pos: THREE.Vector3,
  rotAxis: 'x' | 'y' | 'z',
  steelMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial,
  radius = 0.175,
) {
  const g = new THREE.Group();
  g.position.copy(pos);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.06, 20), steelMat);
  if (rotAxis === 'x') ring.rotation.z = Math.PI / 2;
  if (rotAxis === 'z') ring.rotation.x = Math.PI / 2;
  g.add(ring);

  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.082, 6), brassMat);
    if (rotAxis === 'x') {
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(0, Math.cos(a) * (radius - 0.032), Math.sin(a) * (radius - 0.032));
    } else if (rotAxis === 'y') {
      bolt.position.set(Math.cos(a) * (radius - 0.032), 0, Math.sin(a) * (radius - 0.032));
    } else {
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(a) * (radius - 0.032), Math.sin(a) * (radius - 0.032), 0);
    }
    g.add(bolt);
  }
  parent.add(g);
}

export function buildLiquidTank(textures: AssetSpecTextures): LiquidTankController {
  const root = new THREE.Group();

  // Tank physical dimensions
  const TANK_R_OUTER = 1.28;
  const TANK_R_INNER = 1.21;
  const TANK_BASE_Y = 0.36;
  const TANK_MAX_H = 2.48;
  const WATER_BASE_Y = TANK_BASE_Y + 0.06;
  const WATER_MAX_H = TANK_MAX_H - 0.24;

  // Shared high-craft PBR materials
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    map: textures.brushedMetal,
    roughness: 0.44,
    metalness: 0.72,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#dce6f2',
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
  });
  const darkPipeMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.38,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#daa443',
    roughness: 0.26,
    metalness: 0.9,
  });
  const gasketMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.82,
    metalness: 0.1,
  });

  // === Heavy Base Plate + Glowing Cyan Pedestal Ring ===
  const floorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.14, 4.0),
    new THREE.MeshStandardMaterial({
      color: '#161e2e',
      map: textures.brushedMetal,
      roughness: 0.56,
      metalness: 0.52,
    }),
  );
  floorPlate.position.y = -0.07;
  floorPlate.receiveShadow = true;
  root.add(floorPlate);

  const pedOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.62, 0.26, 48),
    gunmetalMat,
  );
  pedOuter.position.y = 0.13;
  pedOuter.castShadow = true;
  pedOuter.receiveShadow = true;
  root.add(pedOuter);

  const pedCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.44, 0.1, 48),
    darkPipeMat,
  );
  pedCap.position.y = 0.31;
  pedCap.receiveShadow = true;
  root.add(pedCap);

  // Glowing cyan energy ring & soft halo under tank
  const glowHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 4.1),
    new THREE.MeshBasicMaterial({
      map: textures.energyGlow,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glowHalo.rotation.x = -Math.PI / 2;
  glowHalo.position.y = 0.012;
  root.add(glowHalo);

  const cyanRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.53, 0.028, 12, 64),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  cyanRing.rotation.x = Math.PI / 2;
  cyanRing.position.y = 0.04;
  root.add(cyanRing);

  // 12 instanced stainless pedestal flange bolts
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.05, 6);
  const pedBolts = new THREE.InstancedMesh(boltGeo, brassMat, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    _v3.set(Math.cos(a) * 1.41, 0.32, Math.sin(a) * 1.41);
    _quat.identity();
    _scale.set(1, 1, 1);
    _m4.compose(_v3, _quat, _scale);
    pedBolts.setMatrixAt(i, _m4);
  }
  pedBolts.instanceMatrix.needsUpdate = true;
  root.add(pedBolts);

  // Rubber O-ring gasket seat
  const gasket = new THREE.Mesh(
    new THREE.TorusGeometry(TANK_R_OUTER - 0.035, 0.032, 10, 56),
    gasketMat,
  );
  gasket.rotation.x = Math.PI / 2;
  gasket.position.y = TANK_BASE_Y;
  root.add(gasket);

  // Underwater glowing caustic floor inside tank
  const causticDisc = new THREE.Mesh(
    new THREE.CircleGeometry(TANK_R_INNER - 0.01, 48),
    new THREE.MeshBasicMaterial({
      map: textures.waterCaustics,
      transparent: true,
      opacity: 0.92,
    }),
  );
  causticDisc.rotation.x = -Math.PI / 2;
  causticDisc.position.y = WATER_BASE_Y + 0.004;
  root.add(causticDisc);

  // === Animated Tank Water Volume (Crystal-Clear Glassy Sky Blue) ===
  const waterBodyMat = new THREE.MeshPhysicalMaterial({
    color: '#0ea5e9',
    emissive: '#0284c7',
    emissiveIntensity: 0.36,
    transparent: true,
    opacity: 0.58,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.333,
    reflectivity: 0.95,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const waterBody = new THREE.Mesh(
    new THREE.CylinderGeometry(TANK_R_INNER - 0.015, TANK_R_INNER - 0.015, 1, 48, 1, false),
    waterBodyMat,
  );
  waterBody.renderOrder = 2;
  root.add(waterBody);

  // Subdivided wavy top water surface mesh
  const waveGeo = new THREE.CircleGeometry(TANK_R_INNER - 0.016, 48, 0, Math.PI * 2);
  // Add concentric radial rings manually using Plane->radial mapping via Ring segments? Use Lathe or polar grid!
  waveGeo.dispose();
  const radialSegs = 14;
  const thetaSegs = 48;
  const wPositions: number[] = [];
  const wIndices: number[] = [];
  const wBaseR: number[] = [];
  const wBaseX: number[] = [];
  const wBaseZ: number[] = [];
  for (let r = 0; r <= radialSegs; r++) {
    const rr = (r / radialSegs) * (TANK_R_INNER - 0.018);
    for (let t = 0; t <= thetaSegs; t++) {
      const ang = (t / thetaSegs) * Math.PI * 2;
      const px = Math.cos(ang) * rr;
      const pz = Math.sin(ang) * rr;
      wPositions.push(px, 0, pz);
      wBaseR.push(rr);
      wBaseX.push(px);
      wBaseZ.push(pz);
    }
  }
  const stride = thetaSegs + 1;
  for (let r = 0; r < radialSegs; r++) {
    for (let t = 0; t < thetaSegs; t++) {
      const a = r * stride + t;
      const b = (r + 1) * stride + t;
      const c = (r + 1) * stride + (t + 1);
      const d = r * stride + (t + 1);
      wIndices.push(a, d, b, b, d, c);
    }
  }
  const waterSurfaceGeo = new THREE.BufferGeometry();
  waterSurfaceGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPositions, 3));
  waterSurfaceGeo.setIndex(wIndices);
  waterSurfaceGeo.computeVertexNormals();
  const waterSurface = new THREE.Mesh(
    waterSurfaceGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.68,
      roughness: 0.03,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  waterSurface.renderOrder = 3;
  root.add(waterSurface);

  // Crisp glowing bright meniscus rim ring clinging to the acrylic wall
  const meniscus = new THREE.Mesh(
    new THREE.TorusGeometry(TANK_R_INNER - 0.025, 0.024, 10, 64),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  meniscus.rotation.x = Math.PI / 2;
  meniscus.renderOrder = 4;
  root.add(meniscus);

  // === Detailed Inlet A (Left, Green Gate Valve, +20 L/hr) ===
  const inletGroup = new THREE.Group();
  const inletCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.65, 0.0, 0),
    new THREE.Vector3(-2.65, 0.78, 0),
    new THREE.Vector3(-2.58, 1.02, 0),
    new THREE.Vector3(-2.34, 1.1, 0),
    new THREE.Vector3(-1.14, 1.1, 0),
  ]);
  const inletPipeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(inletCurve, 40, 0.115, 20, false),
    steelMat,
  );
  inletPipeMesh.castShadow = true;
  inletPipeMesh.receiveShadow = true;
  inletGroup.add(inletPipeMesh);

  // Square floor anchor flange (4 hex corner bolts)
  const inFloorFlange = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.56), darkPipeMat);
  inFloorFlange.position.set(-2.65, 0.038, 0);
  inletGroup.add(inFloorFlange);
  for (const bx of [-0.2, 0.2]) {
    for (const bz of [-0.2, 0.2]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.095, 6), brassMat);
      bolt.position.set(-2.65 + bx, 0.05, bz);
      inletGroup.add(bolt);
    }
  }
  addBoltedCollar(inletGroup, new THREE.Vector3(-2.65, 0.58, 0), 'y', steelMat, brassMat, 0.175);
  addBoltedCollar(inletGroup, new THREE.Vector3(-1.32, 1.1, 0), 'x', steelMat, brassMat, 0.22);

  // Tank bulkhead gland ring + rubber seal
  const inGland = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24), gasketMat);
  inGland.rotation.z = Math.PI / 2;
  inGland.position.set(-1.26, 1.1, 0);
  inletGroup.add(inGland);

  // Straight horizontal brushed-steel extension projecting neatly inside tank from Inlet A
  const inNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.42, 22), steelMat);
  inNozzle.rotation.z = Math.PI / 2;
  inNozzle.position.set(-0.98, 1.1, 0);
  inNozzle.castShadow = true;
  const inNozzleRim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.016, 10, 24), steelMat);
  inNozzleRim.rotation.y = Math.PI / 2;
  inNozzleRim.position.set(-0.77, 1.1, 0);
  inletGroup.add(inNozzle, inNozzleRim);

  // Green Gate Valve Assembly
  const inletValve = buildGateValve('#059669', steelMat, brassMat);
  inletValve.group.position.set(-1.95, 1.1, 0);
  inletGroup.add(inletValve.group);

  // Glowing emerald flow collar indicator
  const inFlowGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.132, 0.016, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#10b981' }),
  );
  inFlowGlow.rotation.y = Math.PI / 2;
  inFlowGlow.position.set(-1.54, 1.1, 0);
  inletGroup.add(inFlowGlow);
  root.add(inletGroup);

  // === Detailed Outlet B (Right, Red Gate Valve, -10 L/hr) ===
  const outletGroup = new THREE.Group();
  const outletCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.16, 0.72, 0),
    new THREE.Vector3(2.38, 0.72, 0),
    new THREE.Vector3(2.6, 0.65, 0),
    new THREE.Vector3(2.67, 0.44, 0),
    new THREE.Vector3(2.67, 0.0, 0),
  ]);
  const outletPipeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(outletCurve, 40, 0.115, 20, false),
    steelMat,
  );
  outletPipeMesh.castShadow = true;
  outletPipeMesh.receiveShadow = true;
  outletGroup.add(outletPipeMesh);

  const outFloorFlange = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.56), darkPipeMat);
  outFloorFlange.position.set(2.67, 0.038, 0);
  outletGroup.add(outFloorFlange);
  for (const bx of [-0.2, 0.2]) {
    for (const bz of [-0.2, 0.2]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.095, 6), brassMat);
      bolt.position.set(2.67 + bx, 0.05, bz);
      outletGroup.add(bolt);
    }
  }
  addBoltedCollar(outletGroup, new THREE.Vector3(1.32, 0.72, 0), 'x', steelMat, brassMat, 0.22);
  addBoltedCollar(outletGroup, new THREE.Vector3(2.67, 0.34, 0), 'y', steelMat, brassMat, 0.175);

  const outGland = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24), gasketMat);
  outGland.rotation.z = Math.PI / 2;
  outGland.position.set(1.26, 0.72, 0);
  outletGroup.add(outGland);

  // Red Gate Valve Assembly
  const outletValve = buildGateValve('#dc2626', steelMat, brassMat);
  outletValve.group.position.set(1.94, 0.72, 0);
  outletGroup.add(outletValve.group);

  // Glowing crimson/cyan flow collar indicator
  const outFlowGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.132, 0.016, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#ef4444' }),
  );
  outFlowGlow.rotation.y = Math.PI / 2;
  outFlowGlow.position.set(1.54, 0.72, 0);
  outletGroup.add(outFlowGlow);
  root.add(outletGroup);

  // === Crystal-Clear Double-Wall Acrylic Tank Cylinder (rendered AFTER water!) ===
  const glassProfile = [
    new THREE.Vector2(TANK_R_INNER, TANK_BASE_Y + 0.01),
    new THREE.Vector2(TANK_R_INNER, TANK_BASE_Y + TANK_MAX_H - 0.04),
    new THREE.Vector2(TANK_R_OUTER + 0.055, TANK_BASE_Y + TANK_MAX_H + 0.025),
    new THREE.Vector2(TANK_R_OUTER + 0.075, TANK_BASE_Y + TANK_MAX_H + 0.06),
    new THREE.Vector2(TANK_R_OUTER + 0.02, TANK_BASE_Y + TANK_MAX_H + 0.08),
    new THREE.Vector2(TANK_R_OUTER, TANK_BASE_Y + TANK_MAX_H - 0.02),
    new THREE.Vector2(TANK_R_OUTER, TANK_BASE_Y + 0.01),
  ];
  const tankGlassGeo = new THREE.LatheGeometry(glassProfile, 64);
  const tankGlass = new THREE.Mesh(
    tankGlassGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#e6f5ff',
      transparent: true,
      opacity: 0.12,
      roughness: 0.03,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.5,
      reflectivity: 1.0,
      envMapIntensity: 1.4,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
  tankGlass.renderOrder = 5;
  root.add(tankGlass);

  // Luminous Fresnel acrylic edge silhouette shell (keeps center crystal clear, edges gleaming!)
  const tankFresnelMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#cceeff') },
      uPower: { value: 2.3 },
      uIntensity: { value: 0.72 },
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
  });
  const tankFresnel = new THREE.Mesh(tankGlassGeo, tankFresnelMat);
  tankFresnel.renderOrder = 6;
  root.add(tankFresnel);

  // Shiny rolled glass top lip ring catching studio lights
  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(TANK_R_OUTER + 0.032, 0.022, 12, 64),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.y = TANK_BASE_Y + TANK_MAX_H + 0.05;
  lipRing.renderOrder = 6;
  root.add(lipRing);

  // Crisp bright vertical studio softbox specular reflection bands
  const sheenMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sheenWideMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const [ang, w, mat] of [
    [-0.68, 0.1, sheenMat],
    [-0.5, 0.22, sheenWideMat],
    [0.74, 0.09, sheenMat],
  ] as const) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, TANK_MAX_H - 0.12), mat);
    strip.position.set(
      Math.sin(ang) * (TANK_R_OUTER + 0.008),
      TANK_BASE_Y + TANK_MAX_H * 0.5,
      Math.cos(ang) * (TANK_R_OUTER + 0.008),
    );
    strip.rotation.y = ang;
    strip.renderOrder = 6;
    root.add(strip);
  }

  // Dynamic etched white graduation markings wrapped neatly across the front face
  const tankScaleCanvas = document.createElement('canvas');
  tankScaleCanvas.width = 512;
  tankScaleCanvas.height = 512;
  const tankScaleTex = new THREE.CanvasTexture(tankScaleCanvas);
  tankScaleTex.colorSpace = THREE.SRGBColorSpace;
  const redrawTankScale = (capL: number) => {
    const ctx = tankScaleCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.92)';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineCap = 'round';
    for (let step = 1; step <= 10; step++) {
      const frac = step / 10;
      const y = 472 - frac * 412;
      const major = step % 2 === 0;
      ctx.lineWidth = major ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(190, y);
      ctx.lineTo(major ? 256 : 228, y);
      ctx.stroke();
      if (major) {
        const val = Math.round(capL * frac);
        ctx.fillText(`${val} L`, 272, y);
      }
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.beginPath();
    ctx.moveTo(190, 56);
    ctx.lineTo(190, 472);
    ctx.stroke();
    tankScaleTex.needsUpdate = true;
  };

  const labelGeo = new THREE.CylinderGeometry(
    TANK_R_OUTER + 0.012,
    TANK_R_OUTER + 0.012,
    WATER_MAX_H + 0.22,
    36,
    1,
    true,
    -0.55,
    1.1,
  );
  const labelMesh = new THREE.Mesh(
    labelGeo,
    new THREE.MeshBasicMaterial({
      map: tankScaleTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  labelMesh.position.y = WATER_BASE_Y + WATER_MAX_H * 0.5 + 0.02;
  labelMesh.renderOrder = 7;
  root.add(labelMesh);

  // === Inlet A Dynamic Parabolic Cascading Water Stream ===
  const jetMat = new THREE.MeshPhysicalMaterial({
    color: '#7dd3fc',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.48,
    transparent: true,
    opacity: 0.85,
    roughness: 0.06,
    clearcoat: 1.0,
    depthWrite: false,
  });
  let inletJetMesh: THREE.Mesh | null = null;

  // Expanding splash ring inside tank directly under Inlet A plunge zone
  const splashRing = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.16, 28),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.renderOrder = 4;
  root.add(splashRing);

  // === Flowing Pipe Particles (Inlet A & Outlet B) ===
  const flowSphereGeo = new THREE.SphereGeometry(0.036, 8, 6);
  const inFlowMat = new THREE.MeshBasicMaterial({ color: '#6ee7b7' });
  const outFlowMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc' });
  const INLET_PARTICLES = 24;
  const OUTLET_PARTICLES = 24;
  const inletParticlesMesh = new THREE.InstancedMesh(flowSphereGeo, inFlowMat, INLET_PARTICLES);
  const outletParticlesMesh = new THREE.InstancedMesh(flowSphereGeo, outFlowMat, OUTLET_PARTICLES);
  inletParticlesMesh.frustumCulled = false;
  outletParticlesMesh.frustumCulled = false;
  inletParticlesMesh.renderOrder = 6;
  outletParticlesMesh.renderOrder = 6;
  root.add(inletParticlesMesh, outletParticlesMesh);

  const inParticles: FlowParticle[] = Array.from({ length: INLET_PARTICLES }, (_, i) => ({
    t: i / INLET_PARTICLES,
    speedMul: 0.88 + (i % 4) * 0.08,
    radialOffset: (i % 3) * 0.02,
    angle: (i * 1.7) % (Math.PI * 2),
  }));
  const outParticles: FlowParticle[] = Array.from({ length: OUTLET_PARTICLES }, (_, i) => ({
    t: i / OUTLET_PARTICLES,
    speedMul: 0.88 + (i % 4) * 0.08,
    radialOffset: (i % 3) * 0.02,
    angle: (i * 2.1) % (Math.PI * 2),
  }));

  // === 42 Rising Underwater Bubbles ===
  const BUBBLE_COUNT = 42;
  const bubbleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.032, 8, 6),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    BUBBLE_COUNT,
  );
  bubbleMesh.frustumCulled = false;
  bubbleMesh.renderOrder = 3;
  root.add(bubbleMesh);

  const bubbles: UnderwaterBubble[] = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
    x: -0.58 + (Math.sin(i * 3.1) * 0.45),
    y: (i / BUBBLE_COUNT) * 1.4,
    z: Math.cos(i * 2.3) * 0.45,
    speed: 0.42 + (i % 5) * 0.14,
    radius: 0.45 + (i % 4) * 0.3,
    wobble: i * 1.37,
  }));

  // === 26 Splash Crown Droplets at Inlet A Plunge Point ===
  const DROP_COUNT = 26;
  const splashMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.032, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#bae6fd' }),
    DROP_COUNT,
  );
  splashMesh.frustumCulled = false;
  splashMesh.renderOrder = 4;
  root.add(splashMesh);

  const splashDrops: SplashDrop[] = Array.from({ length: DROP_COUNT }, () => ({
    pos: new THREE.Vector3(-0.62, 1.5, 0),
    vel: new THREE.Vector3(),
    life: 1,
    maxLife: 0.45,
  }));

  // === Simulation State ===
  let capacityL = 100;
  let liters = 54;
  let inletOpen = true;
  let outletOpen = true;
  let inletRate = 20; // L/hr
  let outletRate = 10; // L/hr
  let speedMul = 1.0;
  let playing = true;
  let jetUpdateTick = 0;
  redrawTankScale(capacityL);

  const getTelemetry = (): TankTelemetry => {
    const activeIn = inletOpen ? inletRate : 0;
    const activeOut = outletOpen && liters > 0.2 ? outletRate : 0;
    return {
      liters,
      capacityL,
      inletOpen,
      outletOpen,
      inletRate,
      outletRate,
      netRate: activeIn - activeOut,
      speed: speedMul,
    };
  };

  const rebuildInletJet = (waterTopY: number, active: boolean, rateFrac: number) => {
    if (inletJetMesh) {
      inletJetMesh.geometry.dispose();
      root.remove(inletJetMesh);
      inletJetMesh = null;
    }
    if (!active) return;

    // Straight extension tip sits at (-0.77, 1.10, 0) — water shoots straight out & curves cleanly downward to hit live surface
    const p0 = new THREE.Vector3(-0.77, 1.09, 0);
    const speedX = 0.42 + rateFrac * 0.34;
    const targetY = Math.min(p0.y - 0.05, Math.max(WATER_BASE_Y + 0.02, waterTopY));
    const fallH = Math.max(0.05, p0.y - targetY);
    const grav = 4.6;
    const flightT = Math.sqrt((2 * fallH) / grav);

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      const t = f * flightT;
      pts.push(new THREE.Vector3(p0.x + speedX * t, p0.y - 0.5 * grav * t * t, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const radius = 0.048 + rateFrac * 0.026;
    inletJetMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 12, false), jetMat);
    inletJetMesh.renderOrder = 3;
    root.add(inletJetMesh);
  };

  const update = (dt: number, elapsed: number): TankTelemetry => {
    const sdt = dt * speedMul;
    const activeIn = playing && inletOpen ? inletRate : 0;
    const activeOut = playing && outletOpen && liters > 0.15 ? outletRate : 0;

    // 1 L/hr maps smoothly to readable lab speed (0.28 L/sec per 10 L/hr) scaled by user speed!
    const simScale = 0.28;
    liters = THREE.MathUtils.clamp(liters + ((activeIn - activeOut) / 10) * simScale * sdt, 0, capacityL);

    const fillFrac = THREE.MathUtils.clamp(liters / Math.max(1, capacityL), 0, 1);
    const waterH = Math.max(0.04, fillFrac * WATER_MAX_H);
    const waterTopY = WATER_BASE_Y + waterH;

    // Update water cylinder volume
    waterBody.visible = liters > 0.1;
    waterBody.scale.set(1, waterH, 1);
    waterBody.position.y = WATER_BASE_Y + waterH * 0.5;

    // Update wavy 3D top surface vertices
    waterSurface.visible = liters > 0.1;
    waterSurface.position.y = waterTopY;
    const posAttr = waterSurfaceGeo.getAttribute('position') as THREE.BufferAttribute;
    const inImpactX = -0.62 + Math.min(1, inletRate / 40) * 0.28;
    const rippleAmp = activeIn > 0 ? 0.032 : 0.011;
    for (let i = 0; i < posAttr.count; i++) {
      const px = wBaseX[i];
      const pz = wBaseZ[i];
      const rr = wBaseR[i];
      const distIn = Math.hypot(px - inImpactX, pz);
      const radialWave = Math.sin(distIn * 14 - elapsed * 7.5) * rippleAmp * Math.exp(-distIn * 1.1);
      const ambientWave = Math.sin(px * 2.4 + elapsed * 2.6) * Math.cos(pz * 2.4 - elapsed * 2.1) * 0.012;
      const wallDamp = Math.max(0.15, 1 - Math.pow(rr / (TANK_R_INNER - 0.01), 4));
      posAttr.setY(i, (radialWave + ambientWave) * wallDamp);
    }
    posAttr.needsUpdate = true;
    waterSurfaceGeo.computeVertexNormals();

    meniscus.visible = liters > 0.1;
    meniscus.position.y = waterTopY + 0.008;

    // Smoothly spin Green Inlet A & Red Outlet B handwheels
    const targetInOpen = inletOpen ? 1 : 0;
    const targetOutOpen = outletOpen ? 1 : 0;
    inletValve.openAmt = THREE.MathUtils.damp(inletValve.openAmt, targetInOpen, 6, dt);
    outletValve.openAmt = THREE.MathUtils.damp(outletValve.openAmt, targetOutOpen, 6, dt);
    inletValve.wheel.rotation.y = inletValve.openAmt * Math.PI * 2.2;
    inletValve.stem.position.y = 0.31 + inletValve.openAmt * 0.085;
    outletValve.wheel.rotation.y = outletValve.openAmt * Math.PI * 2.2;
    outletValve.stem.position.y = 0.31 + outletValve.openAmt * 0.085;

    (inFlowGlow.material as THREE.MeshBasicMaterial).color.set(inletOpen ? '#10b981' : '#334155');
    (outFlowGlow.material as THREE.MeshBasicMaterial).color.set(outletOpen && liters > 0.2 ? '#ef4444' : '#334155');

    const inImpactDist = (() => {
      const fallH = Math.max(0.05, 1.09 - Math.max(WATER_BASE_Y + 0.02, waterTopY));
      const rateFrac = Math.min(1, inletRate / 40);
      return -0.77 + (0.42 + rateFrac * 0.34) * Math.sqrt((2 * fallH) / 4.6);
    })();
    // Rebuild Inlet A pouring stream seamlessly whenever water surface is below green tap level (1.09)
    const showInJet = activeIn > 0 && waterTopY < 1.08;
    void jetUpdateTick;
    rebuildInletJet(waterTopY, showInJet, Math.min(1, inletRate / 40));

    // Concentric expanding splash ripple ring
    if (activeIn > 0 && liters > 0.5) {
      splashRing.visible = true;
      const ph = (elapsed * 1.65) % 1;
      const s = 0.7 + ph * 2.6;
      splashRing.scale.set(s, s, 1);
      splashRing.position.set(showInJet ? inImpactDist : inImpactX, waterTopY + 0.025, 0);
      (splashRing.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.85;
    } else {
      splashRing.visible = false;
    }

    // Animate flowing particles along Inlet A & Outlet B pipes
    for (let i = 0; i < INLET_PARTICLES; i++) {
      const p = inParticles[i];
      if (activeIn > 0) {
        p.t = (p.t + sdt * (0.45 + Math.min(1.8, inletRate / 40) * 0.9) * p.speedMul) % 1;
        inletCurve.getPointAt(p.t, _v3);
        _v3.y += Math.sin(p.angle + elapsed * 6) * p.radialOffset;
        _v3.z += Math.cos(p.angle + elapsed * 6) * p.radialOffset;
        _scale.setScalar(1);
      } else {
        _v3.set(0, -10, 0);
        _scale.setScalar(0.001);
      }
      _quat.identity();
      _m4.compose(_v3, _quat, _scale);
      inletParticlesMesh.setMatrixAt(i, _m4);
    }
    inletParticlesMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < OUTLET_PARTICLES; i++) {
      const p = outParticles[i];
      if (activeOut > 0) {
        p.t = (p.t + sdt * (0.45 + Math.min(1.8, outletRate / 40) * 0.9) * p.speedMul) % 1;
        outletCurve.getPointAt(p.t, _v3);
        _v3.y += Math.sin(p.angle + elapsed * 6) * p.radialOffset;
        _v3.z += Math.cos(p.angle + elapsed * 6) * p.radialOffset;
        _scale.setScalar(1);
      } else {
        _v3.set(0, -10, 0);
        _scale.setScalar(0.001);
      }
      _quat.identity();
      _m4.compose(_v3, _quat, _scale);
      outletParticlesMesh.setMatrixAt(i, _m4);
    }
    outletParticlesMesh.instanceMatrix.needsUpdate = true;

    // Rising underwater bubbles swirling up to the live water surface
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = bubbles[i];
      if (liters < 1.5) {
        _scale.setScalar(0.001);
        _v3.set(0, -10, 0);
      } else {
        if (playing) {
          b.y += b.speed * dt * (activeIn > 0 ? 1.45 : 0.65);
        }
        if (b.y > waterH - 0.08) {
          b.y = 0.04;
          const rad = 0.15 + Math.random() * 0.72;
          const ang = Math.random() * Math.PI * 2;
          b.x = activeIn > 0 ? inImpactX * 0.5 + Math.cos(ang) * rad * 0.65 : Math.cos(ang) * rad;
          b.z = Math.sin(ang) * rad * 0.75;
        }
        _v3.set(
          b.x + Math.sin(elapsed * 2.5 + b.wobble) * 0.045,
          WATER_BASE_Y + b.y,
          b.z + Math.cos(elapsed * 2.1 + b.wobble) * 0.045,
        );
        _scale.setScalar(b.radius);
      }
      _quat.identity();
      _m4.compose(_v3, _quat, _scale);
      bubbleMesh.setMatrixAt(i, _m4);
    }
    bubbleMesh.instanceMatrix.needsUpdate = true;

    // Splash crown droplets at Inlet A plunge point
    for (let i = 0; i < DROP_COUNT; i++) {
      const d = splashDrops[i];
      if (activeIn > 0 && playing) {
        d.life += dt;
        if (d.life >= d.maxLife) {
          d.life = 0;
          d.maxLife = 0.34 + Math.random() * 0.24;
          d.pos.set(inImpactX + (Math.random() - 0.5) * 0.12, waterTopY + 0.02, (Math.random() - 0.5) * 0.12);
          const ang = Math.random() * Math.PI * 2;
          const hSpd = 0.38 + Math.random() * 0.58;
          d.vel.set(Math.cos(ang) * hSpd, 0.75 + Math.random() * 0.85, Math.sin(ang) * hSpd);
        } else {
          d.vel.y -= 4.8 * dt;
          d.pos.addScaledVector(d.vel, dt);
        }
        const s = Math.max(0.01, 1 - d.life / d.maxLife) * 0.95;
        _scale.setScalar(s);
        _v3.copy(d.pos);
      } else {
        _scale.setScalar(0.001);
        _v3.set(0, -10, 0);
      }
      _quat.identity();
      _m4.compose(_v3, _quat, _scale);
      splashMesh.setMatrixAt(i, _m4);
    }
    splashMesh.instanceMatrix.needsUpdate = true;

    // Gentle caustic rotation glow pulse
    causticDisc.rotation.z = elapsed * 0.08;
    glowHalo.rotation.z = -elapsed * 0.12;

    return getTelemetry();
  };

  // Run one initial frame so Tank renders filled at 54 L instantly!
  update(0, 0);

  return {
    root,
    setInletOpen: (open) => {
      inletOpen = open;
    },
    setOutletOpen: (open) => {
      outletOpen = open;
    },
    setInletRate: (rate) => {
      inletRate = THREE.MathUtils.clamp(rate, 0, 2000);
    },
    setOutletRate: (rate) => {
      outletRate = THREE.MathUtils.clamp(rate, 0, 2000);
    },
    setCapacityL: (cap) => {
      capacityL = THREE.MathUtils.clamp(Math.round(cap || 100), 10, 10000);
      liters = THREE.MathUtils.clamp(liters, 0, capacityL);
      redrawTankScale(capacityL);
    },
    setLiters: (l) => {
      liters = THREE.MathUtils.clamp(l, 0, capacityL);
    },
    setSpeed: (s) => {
      speedMul = THREE.MathUtils.clamp(s, 0.2, 5.0);
    },
    setPlaying: (p) => {
      playing = p;
    },
    reset: () => {
      capacityL = 100;
      liters = 54;
      inletOpen = true;
      outletOpen = true;
      inletRate = 20;
      outletRate = 10;
      speedMul = 1.0;
      playing = true;
      redrawTankScale(capacityL);
    },
    update,
    getTelemetry,
  };
}
