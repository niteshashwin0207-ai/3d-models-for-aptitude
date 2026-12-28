import * as THREE from 'three';
import { MixtureTelemetry } from '../types/assetSpec';
import { AssetSpecTextures } from './assetSpecTextures';

const _m4 = new THREE.Matrix4();
const _v3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _spoutPos = new THREE.Vector3();
const _localPos = new THREE.Vector3();
const _colSolute = new THREE.Color('#6d28d9');
const _colMilk = new THREE.Color('#fffdf7');
const _colWater = new THREE.Color('#38bdf8');
const _mixColor = new THREE.Color();
const _surfColor = new THREE.Color();

function createFresnelGlassMaterial(colorHex = '#d9f2ff', power = 2.15, intensity = 0.78) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uPower: { value: power },
      uIntensity: { value: intensity },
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
}

interface PourDrop {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
}

interface RippleRing {
  mesh: THREE.Mesh;
  phase: number;
}

export interface MixtureContainersController {
  root: THREE.Group;
  setMilkTiltDeg: (deg: number) => void;
  setWaterTiltDeg: (deg: number) => void;
  setContainerCapacityMl: (ml: number) => void;
  setMixedMilkMl: (ml: number) => void;
  setMixedWaterMl: (ml: number) => void;
  setMilkSourceMl: (ml: number) => void;
  setWaterSourceMl: (ml: number) => void;
  setMilkSourceMaxMl: (ml: number) => void;
  setWaterSourceMaxMl: (ml: number) => void;
  setSpeed: (s: number) => void;
  reset: () => void;
  update: (dt: number, elapsed: number) => MixtureTelemetry;
  getTelemetry: () => MixtureTelemetry;
}

function buildPouringBeaker(
  spoutSide: 1 | -1,
  glassMat: THREE.MeshPhysicalMaterial,
  scaleTex: THREE.CanvasTexture,
  liquidMat: THREE.MeshPhysicalMaterial,
  surfaceMat: THREE.MeshPhysicalMaterial,
  clipPlane: THREE.Plane,
) {
  const pivot = new THREE.Group();

  const R_OUT = 0.44;
  const R_IN = 0.402;
  const H = 1.02;
  const Y_BOT = -0.5;

  // Double-wall thick laboratory glass beaker profile via LatheGeometry
  const prof = [
    new THREE.Vector2(0, Y_BOT),
    new THREE.Vector2(R_OUT - 0.04, Y_BOT),
    new THREE.Vector2(R_OUT, Y_BOT + 0.04),
    new THREE.Vector2(R_OUT, Y_BOT + H - 0.06),
    new THREE.Vector2(R_OUT + 0.045, Y_BOT + H - 0.01),
    new THREE.Vector2(R_OUT + 0.032, Y_BOT + H + 0.018),
    new THREE.Vector2(R_IN + 0.008, Y_BOT + H - 0.006),
    new THREE.Vector2(R_IN, Y_BOT + H - 0.05),
    new THREE.Vector2(R_IN, Y_BOT + 0.075),
    new THREE.Vector2(0, Y_BOT + 0.065),
  ];
  const glassGeo = new THREE.LatheGeometry(prof, 44);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 5;
  pivot.add(glass);

  const glassFresnel = new THREE.Mesh(glassGeo, createFresnelGlassMaterial('#e0f4ff', 2.0, 0.78));
  glassFresnel.renderOrder = 6;
  pivot.add(glassFresnel);

  // Gleaming rolled top rim highlight
  const lipHighlight = new THREE.Mesh(
    new THREE.TorusGeometry(R_OUT + 0.022, 0.014, 10, 44),
    new THREE.MeshBasicMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  lipHighlight.rotation.x = Math.PI / 2;
  lipHighlight.position.y = Y_BOT + H + 0.005;
  lipHighlight.renderOrder = 6;
  pivot.add(lipHighlight);

  // Sculpted transparent glass pouring spout extension projecting seamlessly from the beaker rim
  const spoutShape = new THREE.Shape();
  spoutShape.moveTo(-0.02, -0.045);
  spoutShape.quadraticCurveTo(0.14, -0.02, 0.31, 0.035);
  spoutShape.quadraticCurveTo(0.355, 0.052, 0.34, 0.088);
  spoutShape.quadraticCurveTo(0.16, 0.052, -0.02, 0.048);
  spoutShape.closePath();
  const spoutGeo = new THREE.ExtrudeGeometry(spoutShape, {
    depth: 0.21,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  spoutGeo.translate(0, 0, -0.105);
  const spoutMesh = new THREE.Mesh(spoutGeo, glassMat);
  spoutMesh.position.set(spoutSide * (R_OUT - 0.045), Y_BOT + H - 0.045, 0);
  if (spoutSide < 0) spoutMesh.rotation.y = Math.PI;
  spoutMesh.renderOrder = 5;
  pivot.add(spoutMesh);

  // Subtle glossy Fresnel glass highlight along the extended spout beak
  const spoutFresnel = new THREE.Mesh(
    spoutGeo,
    createFresnelGlassMaterial('#e8f8ff', 1.85, 0.85),
  );
  spoutFresnel.position.copy(spoutMesh.position);
  spoutFresnel.rotation.copy(spoutMesh.rotation);
  spoutFresnel.renderOrder = 6;
  pivot.add(spoutFresnel);

  // Crisp glowing curved glass lip accent arc across the front edge of the spout tip
  const lipTipRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI),
    new THREE.MeshBasicMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
  );
  lipTipRim.rotation.x = Math.PI / 2;
  lipTipRim.rotation.z = spoutSide > 0 ? -Math.PI / 2 : Math.PI / 2;
  lipTipRim.position.set(spoutSide * (R_OUT + 0.27), Y_BOT + H + 0.022, 0);
  lipTipRim.renderOrder = 6;
  pivot.add(lipTipRim);

  // Exact extended spout tip marker (both milk & water streams originate right off the extended glass lip!)
  const spoutMarker = new THREE.Object3D();
  spoutMarker.position.set(spoutSide * (R_OUT + 0.295), Y_BOT + H + 0.028, 0);
  pivot.add(spoutMarker);

  // Subtle etched graduation ticks on front side
  const markGeo = new THREE.CylinderGeometry(
    R_OUT + 0.008,
    R_OUT + 0.008,
    H * 0.72,
    24,
    1,
    true,
    -0.42,
    0.84,
  );
  const marks = new THREE.Mesh(
    markGeo,
    new THREE.MeshBasicMaterial({
      map: scaleTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  marks.position.y = Y_BOT + H * 0.44;
  marks.renderOrder = 6;
  pivot.add(marks);

  // Internal liquid cylinder clipped horizontally in WORLD SPACE so liquid stays 100% level while tilting!
  liquidMat.clippingPlanes = [clipPlane];
  liquidMat.clipShadows = true;
  liquidMat.side = THREE.DoubleSide;
  const liquidBody = new THREE.Mesh(
    new THREE.CylinderGeometry(R_IN - 0.01, R_IN - 0.01, H - 0.06, 36, 1, false),
    liquidMat,
  );
  liquidBody.position.y = Y_BOT + 0.075 + (H - 0.06) * 0.5;
  liquidBody.renderOrder = 2;
  pivot.add(liquidBody);

  // World-horizontal elliptical cap mesh matching clipped waterline inside tilting beaker
  const liquidCap = new THREE.Mesh(new THREE.CircleGeometry(R_IN - 0.012, 36), surfaceMat);
  liquidCap.rotation.x = -Math.PI / 2;
  liquidCap.renderOrder = 3;
  // Note: liquidCap is positioned & oriented in WORLD space in update() so it stays dead-flat!

  return { pivot, spoutMarker, liquidCap, R_IN, Y_BOT, H };
}

/** Sculpted 3-legged very-dark-gray tripod stand seated on brushed steel base pad (exact spec silhouette!) */
function buildTripodStand(
  side: -1 | 1,
  darkGrayMat: THREE.MeshStandardMaterial,
  steelPadMat: THREE.MeshPhysicalMaterial,
  brassMat: THREE.MeshStandardMaterial,
  rubberMat: THREE.MeshStandardMaterial,
) {
  const stand = new THREE.Group();
  const beakerX = side * 1.62;
  const clampY = 2.08;

  // Brushed steel circular base pad seated flush on the dark lab baseplate (y = 0..0.085)
  const steelPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.62, 0.085, 42),
    steelPadMat,
  );
  steelPad.position.set(beakerX, 0.0425, 0);
  steelPad.castShadow = true;
  steelPad.receiveShadow = true;
  stand.add(steelPad);

  const innerDarkSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.51, 0.54, 0.032, 42),
    darkGrayMat,
  );
  innerDarkSeat.position.set(beakerX, 0.088, 0);
  stand.add(innerDarkSeat);

  // 3 angled very-dark-gray conical tripod legs meeting at upper collar hub (y = 1.18)
  const hubY = 1.18;
  const legAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  for (const ang of legAngles) {
    const a = ang + Math.PI / 6;
    const pBot = new THREE.Vector3(beakerX + Math.cos(a) * 0.42, 0.095, Math.sin(a) * 0.42);
    const pTop = new THREE.Vector3(beakerX + Math.cos(a) * 0.135, hubY, Math.sin(a) * 0.135);
    const dir = new THREE.Vector3().subVectors(pTop, pBot);
    const len = dir.length();

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.082, len, 14),
      darkGrayMat,
    );
    leg.position.copy(pBot).add(pTop).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    leg.castShadow = true;
    leg.receiveShadow = true;
    stand.add(leg);

    // Small brushed steel ankle collar cup where each leg meets the circular steel pad
    const footCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.105, 0.055, 14),
      steelPadMat,
    );
    footCup.position.set(pBot.x, 0.105, pBot.z);
    stand.add(footCup);
  }

  // Mid-height dark-gray reinforcing tie brace ring
  const braceRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.032, 10, 28), darkGrayMat);
  braceRing.rotation.x = Math.PI / 2;
  braceRing.position.set(beakerX, 0.56, 0);
  stand.add(braceRing);

  // Upper tripod collar hub + central vertical steel support shaft
  const hubCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.215, 0.14, 24), darkGrayMat);
  hubCollar.position.set(beakerX, hubY + 0.02, 0);
  stand.add(hubCollar);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.28, 20), steelPadMat);
  shaft.position.set(beakerX, hubY + 0.22, 0);
  shaft.castShadow = true;
  stand.add(shaft);

  // Heavy stepped dark-gray circular gimbal disc saddle under the yoke cradle
  const saddleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.31, 0.09, 32), darkGrayMat);
  saddleBase.position.set(beakerX, 1.48, 0);
  saddleBase.castShadow = true;
  const saddleRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.018, 8, 36), steelPadMat);
  saddleRim.rotation.x = Math.PI / 2;
  saddleRim.position.set(beakerX, 1.52, 0);
  stand.add(saddleBase, saddleRim);

  // Twin curved dark-gray yoke arms rising up to exact pivot hinge pins at (beakerX, clampY, ±0.48)
  for (const sz of [-1, 1]) {
    const yokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(beakerX, 1.5, sz * 0.2),
      new THREE.Vector3(beakerX, 1.62, sz * 0.44),
      new THREE.Vector3(beakerX, clampY - 0.02, sz * 0.49),
    ]);
    const yokeArm = new THREE.Mesh(
      new THREE.TubeGeometry(yokeCurve, 14, 0.036, 10, false),
      darkGrayMat,
    );
    yokeArm.castShadow = true;
    stand.add(yokeArm);

    const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.085, 14), brassMat);
    hingePin.rotation.x = Math.PI / 2;
    hingePin.position.set(beakerX, clampY, sz * 0.49);
    stand.add(hingePin);
  }

  // Dark-gray & steel gripping ring attached INSIDE beaker pivot so it tilts seamlessly with the beaker!
  const clampCollar = new THREE.Group();
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.462, 0.03, 10, 44), darkGrayMat);
  collarRing.rotation.x = Math.PI / 2;
  const steelTrim = new THREE.Mesh(new THREE.TorusGeometry(0.478, 0.012, 8, 44), steelPadMat);
  steelTrim.rotation.x = Math.PI / 2;
  const rubberPad = new THREE.Mesh(new THREE.TorusGeometry(0.442, 0.018, 8, 44), rubberMat);
  rubberPad.rotation.x = Math.PI / 2;
  clampCollar.add(collarRing, steelTrim, rubberPad);

  return { stand, clampCollar, beakerX, clampY };
}

export function buildMixtureContainers(textures: AssetSpecTextures): MixtureContainersController {
  const root = new THREE.Group();

  // Shared high-craft PBR laboratory materials
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#1b222e',
    map: textures.brushedMetal,
    roughness: 0.44,
    metalness: 0.68,
  });
  const darkHolderMat = new THREE.MeshStandardMaterial({
    color: '#252e3c',
    roughness: 0.42,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: '#dce6f2',
    roughness: 0.18,
    metalness: 0.94,
    clearcoat: 0.6,
    clearcoatRoughness: 0.14,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#daa443',
    roughness: 0.25,
    metalness: 0.9,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#0c111b',
    roughness: 0.85,
    metalness: 0.08,
  });
  // Ultra-clear bright studio glass (minimal center tint, razor-bright Fresnel rim & reflections!)
  const labGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#eef8ff',
    transparent: true,
    opacity: 0.12,
    roughness: 0.03,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.52,
    reflectivity: 1.0,
    envMapIntensity: 1.45,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // === Sleek Very-Dark-Gray Chamfered Baseplate with Brushed Steel Trim & Corner Bolts ===
  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 2.75), baseMat);
  slab.position.y = -0.08;
  slab.receiveShadow = true;
  slab.castShadow = true;
  root.add(slab);
  const slabTrim = new THREE.Mesh(
    new THREE.BoxGeometry(6.28, 0.04, 2.83),
    chromeMat,
  );
  slabTrim.position.y = -0.15;
  root.add(slabTrim);
  for (const bx of [-2.88, 2.88]) {
    for (const bz of [-1.14, 1.14]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.035, 6), chromeMat);
      bolt.position.set(bx, 0.014, bz);
      root.add(bolt);
    }
  }

  // Matching Circular Brushed Steel Base Pad + Dark Gray Seat Ring under Central Big Beaker
  const centerSteelPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.02, 0.085, 48),
    chromeMat,
  );
  centerSteelPad.position.y = 0.0425;
  centerSteelPad.castShadow = true;
  centerSteelPad.receiveShadow = true;
  const centerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.89, 0.91, 0.035, 48),
    darkHolderMat,
  );
  centerPad.position.y = 0.088;
  centerPad.receiveShadow = true;
  root.add(centerSteelPad, centerPad);

  // === Central 1000 ml Graduated Glass Beaker ===
  const C_R_OUT = 0.84;
  const C_R_IN = 0.78;
  const C_H = 1.62;
  const C_BASE_Y = 0.105;
  const C_LIQ_FLOOR = C_BASE_Y + 0.08;
  const C_LIQ_MAX_H = C_H - 0.18;

  const centerGlassProf = [
    new THREE.Vector2(0, C_BASE_Y),
    new THREE.Vector2(C_R_OUT - 0.06, C_BASE_Y),
    new THREE.Vector2(C_R_OUT, C_BASE_Y + 0.06),
    new THREE.Vector2(C_R_OUT, C_BASE_Y + C_H - 0.08),
    new THREE.Vector2(C_R_OUT + 0.065, C_BASE_Y + C_H - 0.015),
    new THREE.Vector2(C_R_OUT + 0.048, C_BASE_Y + C_H + 0.022),
    new THREE.Vector2(C_R_IN + 0.01, C_BASE_Y + C_H - 0.012),
    new THREE.Vector2(C_R_IN, C_BASE_Y + C_H - 0.07),
    new THREE.Vector2(C_R_IN, C_LIQ_FLOOR),
    new THREE.Vector2(0, C_LIQ_FLOOR - 0.01),
  ];
  const centerGlassGeo = new THREE.LatheGeometry(centerGlassProf, 56);
  const centerGlass = new THREE.Mesh(centerGlassGeo, labGlassMat);
  centerGlass.renderOrder = 5;
  root.add(centerGlass);

  // Luminous Fresnel edge shell making central big tub gleam ultra-glassy & bright!
  const centerFresnel = new THREE.Mesh(centerGlassGeo, createFresnelGlassMaterial('#e8f7ff', 1.9, 0.92));
  centerFresnel.renderOrder = 6;
  root.add(centerFresnel);

  // Gleaming rolled top rim & bottom glass thickness ring
  const centerLip = new THREE.Mesh(
    new THREE.TorusGeometry(C_R_OUT + 0.036, 0.024, 12, 60),
    new THREE.MeshBasicMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  );
  centerLip.rotation.x = Math.PI / 2;
  centerLip.position.y = C_BASE_Y + C_H + 0.012;
  centerLip.renderOrder = 6;
  root.add(centerLip);

  const centerBaseRefract = new THREE.Mesh(
    new THREE.TorusGeometry(C_R_OUT - 0.03, 0.028, 10, 56),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  centerBaseRefract.rotation.x = Math.PI / 2;
  centerBaseRefract.position.y = C_BASE_Y + 0.055;
  centerBaseRefract.renderOrder = 6;
  root.add(centerBaseRefract);

  // Crisp bright vertical studio softbox specular reflection strips
  const sheenMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sheenWideMat = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const [ang, w, mat] of [
    [-0.68, 0.085, sheenMat],
    [-0.48, 0.18, sheenWideMat],
    [0.72, 0.075, sheenMat],
  ] as const) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, C_H - 0.14), mat);
    strip.position.set(
      Math.sin(ang) * (C_R_OUT + 0.008),
      C_BASE_Y + C_H * 0.5,
      Math.cos(ang) * (C_R_OUT + 0.008),
    );
    strip.rotation.y = ang;
    strip.renderOrder = 6;
    root.add(strip);
  }

  // Etched 200-1000 ml scale markings wrapped neatly on the front arc
  const cLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(
      C_R_OUT + 0.012,
      C_R_OUT + 0.012,
      C_LIQ_MAX_H + 0.1,
      36,
      1,
      true,
      -0.62,
      1.24,
    ),
    new THREE.MeshBasicMaterial({
      map: (() => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.userData.canvas = c;
        return tex;
      })(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  cLabel.position.y = C_LIQ_FLOOR + C_LIQ_MAX_H * 0.5;
  cLabel.renderOrder = 7;
  root.add(cLabel);

  // Central Mixed Liquid Volume (Color blends smoothly from purple solute + milk + water!)
  const mixBodyMat = new THREE.MeshPhysicalMaterial({
    color: '#6d28d9',
    emissive: '#4c1d95',
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.84,
    roughness: 0.1,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    depthWrite: false,
  });
  const mixBody = new THREE.Mesh(
    new THREE.CylinderGeometry(C_R_IN - 0.014, C_R_IN - 0.014, 1, 48),
    mixBodyMat,
  );
  mixBody.renderOrder = 2;
  root.add(mixBody);

  // Rotating procedural swirl vortex top disc inside central beaker
  const mixSurfaceMat = new THREE.MeshPhysicalMaterial({
    color: '#a78bfa',
    map: textures.swirlSurface,
    emissive: '#5b21b6',
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.9,
    roughness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const mixSurface = new THREE.Mesh(new THREE.CircleGeometry(C_R_IN - 0.015, 48), mixSurfaceMat);
  mixSurface.rotation.x = -Math.PI / 2;
  mixSurface.renderOrder = 3;
  root.add(mixSurface);

  // Bright meniscus rim ring inside central beaker
  const mixMeniscus = new THREE.Mesh(
    new THREE.TorusGeometry(C_R_IN - 0.022, 0.018, 10, 56),
    new THREE.MeshBasicMaterial({
      color: '#e9d5ff',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  mixMeniscus.rotation.x = Math.PI / 2;
  mixMeniscus.renderOrder = 4;
  root.add(mixMeniscus);

  // Subtle violet bounce glow under central beaker
  const soluteGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({
      map: textures.energyGlow,
      color: '#a855f7',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  soluteGlow.rotation.x = -Math.PI / 2;
  soluteGlow.position.y = 0.108;
  root.add(soluteGlow);

  // === Twin Retort Stands + Clamped Tilting Pour Beakers ===
  const milkClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.15);
  const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.15);

  const milkStand = buildTripodStand(-1, darkHolderMat, chromeMat, brassMat, rubberMat);
  const waterStand = buildTripodStand(1, darkHolderMat, chromeMat, brassMat, rubberMat);
  root.add(milkStand.stand, waterStand.stand);

  // Milk material (100% SOLID, dense, glossy creamy white!)
  const milkMat = new THREE.MeshPhysicalMaterial({
    color: '#fffdf7',
    emissive: '#e9e1cf',
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: false,
    opacity: 1.0,
  });
  const milkSurfMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    emissive: '#f2ead8',
    emissiveIntensity: 0.16,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: false,
    opacity: 1.0,
    side: THREE.DoubleSide,
  });

  // Water material (ultra-transparent jewel-like glassy sky-blue!)
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#0ea5e9',
    emissive: '#0284c7',
    emissiveIntensity: 0.34,
    roughness: 0.03,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.333,
    reflectivity: 1.0,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0.54,
  });
  const waterSurfMat = new THREE.MeshPhysicalMaterial({
    color: '#7dd3fc',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.32,
    roughness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  });

  const milkBeaker = buildPouringBeaker(1, labGlassMat, textures.smallBeakerScale, milkMat, milkSurfMat, milkClipPlane);
  milkBeaker.pivot.position.set(milkStand.beakerX, milkStand.clampY, 0);
  milkBeaker.pivot.add(milkStand.clampCollar);
  root.add(milkBeaker.pivot, milkBeaker.liquidCap);

  const waterBeaker = buildPouringBeaker(-1, labGlassMat, textures.smallBeakerScale, waterMat, waterSurfMat, waterClipPlane);
  waterBeaker.pivot.position.set(waterStand.beakerX, waterStand.clampY, 0);
  waterBeaker.pivot.add(waterStand.clampCollar);
  root.add(waterBeaker.pivot, waterBeaker.liquidCap);

  // === Dynamic Parabolic Pour Streams (Milk = 100% solid creamy ribbon, Water = glassy transparent blue arc) ===
  const milkStreamMat = new THREE.MeshPhysicalMaterial({
    color: '#fffdf7',
    emissive: '#ede5d2',
    emissiveIntensity: 0.22,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: false,
    opacity: 1.0,
  });
  const waterStreamMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.45,
    roughness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    ior: 1.333,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  let milkStreamMesh: THREE.Mesh | null = null;
  let waterStreamMesh: THREE.Mesh | null = null;

  // Concentric surface ripple rings for Milk (slower, creamy) & Water (faster, bright cyan)
  const makeRipples = (color: string, count: number): RippleRing[] =>
    Array.from({ length: count }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.08, 0.125, 28),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      m.renderOrder = 4;
      root.add(m);
      return { mesh: m, phase: i / count };
    });
  const milkRipples = makeRipples('#fffaf0', 2);
  const waterRipples = makeRipples('#bae6fd', 3);

  // === Falling Splash Droplets (Viscous Milk Beads + Fast Water Spray) ===
  const MILK_DROPS = 26;
  const WATER_DROPS = 34;
  const BUBBLE_COUNT = 28;
  const dropGeo = new THREE.SphereGeometry(0.028, 8, 6);

  const milkDropsMesh = new THREE.InstancedMesh(dropGeo, milkStreamMat, MILK_DROPS);
  const waterDropsMesh = new THREE.InstancedMesh(dropGeo, waterStreamMat, WATER_DROPS);
  const mixBubblesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.022, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.65, depthWrite: false }),
    BUBBLE_COUNT,
  );
  milkDropsMesh.frustumCulled = false;
  waterDropsMesh.frustumCulled = false;
  mixBubblesMesh.frustumCulled = false;
  milkDropsMesh.renderOrder = 4;
  waterDropsMesh.renderOrder = 4;
  mixBubblesMesh.renderOrder = 3;
  root.add(milkDropsMesh, waterDropsMesh, mixBubblesMesh);

  const makeDropPool = (n: number): PourDrop[] =>
    Array.from({ length: n }, () => ({
      pos: new THREE.Vector3(0, -10, 0),
      vel: new THREE.Vector3(),
      life: 1,
      maxLife: 0.4,
      size: 1,
    }));
  const milkDrops = makeDropPool(MILK_DROPS);
  const waterDrops = makeDropPool(WATER_DROPS);
  const mixBubbles = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
    angle: (i * 2.3) % (Math.PI * 2),
    r: 0.08 + (i % 7) * 0.09,
    y: (i / BUBBLE_COUNT) * 0.5,
    speed: 0.22 + (i % 5) * 0.07,
    size: 0.45 + (i % 4) * 0.25,
  }));

  // Grab dynamic graduation canvas mesh inside central beaker so ticks match editable capacity!
  let scaleCanvasTex: THREE.CanvasTexture | null = null;
  root.traverse((obj) => {
    if (
      !scaleCanvasTex &&
      obj instanceof THREE.Mesh &&
      obj.material instanceof THREE.MeshBasicMaterial &&
      obj.material.map instanceof THREE.CanvasTexture &&
      obj.material.map.userData?.canvas instanceof HTMLCanvasElement
    ) {
      scaleCanvasTex = obj.material.map;
    }
  });
  const redrawBeakerScale = (capMl: number) => {
    if (!scaleCanvasTex) return;
    const c = scaleCanvasTex.userData.canvas as HTMLCanvasElement;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.95)';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.98)';
    ctx.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineCap = 'round';
    for (let step = 1; step <= 10; step++) {
      const frac = step / 10;
      const y = 468 - frac * 392;
      const isMajor = step % 2 === 0;
      ctx.lineWidth = isMajor ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(185, y);
      ctx.lineTo(isMajor ? 256 : 226, y);
      ctx.stroke();
      if (isMajor) {
        const val = Math.round(capMl * frac);
        ctx.fillText(step === 10 ? `${val} ml` : `${val}`, 272, y);
      }
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.beginPath();
    ctx.moveTo(185, 72);
    ctx.lineTo(185, 468);
    ctx.stroke();
    scaleCanvasTex.needsUpdate = true;
  };

  // === Physical Volume & Tilt State ===
  let milkTiltTargetDeg = 0;
  let waterTiltTargetDeg = 0;
  let milkTiltCurDeg = 0;
  let waterTiltCurDeg = 0;

  let containerCapacityMl = 1000;
  let milkSourceMaxMl = 600;
  let waterSourceMaxMl = 600;
  let milkSourceMl = 600;
  let waterSourceMl = 600;
  let soluteMl = 260;
  let mixedMilkMl = 0;
  let mixedWaterMl = 0;
  let isMilkPouring = false;
  let isWaterPouring = false;
  let milkImpactX = -0.32;
  let waterImpactX = 0.32;
  let streamTick = 0;
  let swirlAngle = 0;
  let speedMul = 1.0;
  redrawBeakerScale(containerCapacityMl);

  const getTelemetry = (): MixtureTelemetry => {
    const mixTotalMl = soluteMl + mixedMilkMl + mixedWaterMl;
    const milkPct = mixTotalMl > 0 ? Math.round((mixedMilkMl / mixTotalMl) * 100) : 0;
    const waterPct = mixTotalMl > 0 ? Math.round((mixedWaterMl / mixTotalMl) * 100) : 0;
    const solutePct = mixTotalMl > 0 ? Math.max(0, 100 - milkPct - waterPct) : 0;
    return {
      milkTiltDeg: Math.round(milkTiltCurDeg),
      waterTiltDeg: Math.round(waterTiltCurDeg),
      milkSourceMl: Math.round(milkSourceMl),
      waterSourceMl: Math.round(waterSourceMl),
      milkSourceMaxMl: Math.round(milkSourceMaxMl),
      waterSourceMaxMl: Math.round(waterSourceMaxMl),
      containerCapacityMl: Math.round(containerCapacityMl),
      mixedMilkMl: Math.round(mixedMilkMl),
      mixedWaterMl: Math.round(mixedWaterMl),
      soluteMl: Math.round(soluteMl),
      mixTotalMl: Math.round(mixTotalMl),
      milkPct,
      waterPct,
      solutePct,
      isMilkPouring,
      isWaterPouring,
      speed: speedMul,
    };
  };

  /** Computes true parabolic stream arc from tilted beaker spout lip to central liquid surface */
  const rebuildStream = (
    oldMesh: THREE.Mesh | null,
    active: boolean,
    spoutWorld: THREE.Vector3,
    targetY: number,
    horizVel: number,
    gravity: number,
    baseRadius: number,
    mat: THREE.MeshPhysicalMaterial,
    wobblePhase: number,
    isMilk: boolean,
  ): { mesh: THREE.Mesh | null; impactX: number } => {
    if (oldMesh) {
      oldMesh.geometry.dispose();
      root.remove(oldMesh);
    }
    if (!active) return { mesh: null, impactX: isMilk ? -0.32 : 0.32 };

    const fallH = Math.max(0.1, spoutWorld.y - targetY);
    const totalT = Math.sqrt((2 * fallH) / gravity);
    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const t = f * totalT;
      // Milk holds a slightly thicker steady ribbon; water shimmers subtly faster
      const flutter = Math.sin(wobblePhase * (isMilk ? 7 : 15) + f * 6) * (isMilk ? 0.008 : 0.015) * f;
      pts.push(
        new THREE.Vector3(
          spoutWorld.x + horizVel * t + flutter,
          spoutWorld.y - 0.5 * gravity * t * t,
          spoutWorld.z + Math.cos(wobblePhase * 8 + f * 5) * 0.006 * f,
        ),
      );
    }

    // Clamp impact X safely inside central beaker inner wall
    const finalPt = pts[pts.length - 1];
    finalPt.x = THREE.MathUtils.clamp(finalPt.x, -C_R_IN + 0.14, C_R_IN - 0.14);

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 20, baseRadius, 10, false);

    // Taper radius gently as fluid accelerates under gravity (conservation of mass!)
    const pos = tubeGeo.attributes.position as THREE.BufferAttribute;
    const center = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const ringIdx = Math.floor(i / 11);
      const frac = ringIdx / 20;
      curve.getPointAt(frac, center);
      const taper = isMilk
        ? 1.0 - frac * 0.24 + Math.sin(wobblePhase * 6 + frac * 10) * 0.05
        : 1.0 - frac * 0.36 + Math.sin(wobblePhase * 14 + frac * 14) * 0.08;
      pos.setXYZ(
        i,
        center.x + (pos.getX(i) - center.x) * taper,
        center.y + (pos.getY(i) - center.y) * taper,
        center.z + (pos.getZ(i) - center.z) * taper,
      );
    }
    pos.needsUpdate = true;
    tubeGeo.computeVertexNormals();

    const mesh = new THREE.Mesh(tubeGeo, mat);
    mesh.renderOrder = 4;
    root.add(mesh);
    return { mesh, impactX: finalPt.x };
  };

  /** Updates horizontal world-space clipping plane & cap disc inside a tilting beaker */
  const updateTiltedLiquid = (
    beaker: ReturnType<typeof buildPouringBeaker>,
    tiltRad: number,
    clipPlane: THREE.Plane,
    sourceMl: number,
    sourceMaxMl: number,
  ) => {
    const fillFrac = THREE.MathUtils.clamp(sourceMl / Math.max(1, sourceMaxMl), 0, 1);
    const levelLocalY = beaker.Y_BOT + 0.09 + fillFrac * 0.68;
    // Transform center point of current horizontal water surface into world space
    _localPos.set(0, levelLocalY, 0);
    beaker.pivot.localToWorld(_localPos);
    const worldSurfaceY = _localPos.y;

    // Clipping plane keeps liquid BELOW worldSurfaceY strictly horizontal in world space!
    clipPlane.normal.set(0, -1, 0);
    clipPlane.constant = worldSurfaceY;

    // Position & stretch the cap ellipse cleanly inside the beaker cross-section at worldSurfaceY
    if (fillFrac < 0.015) {
      beaker.liquidCap.visible = false;
    } else {
      beaker.liquidCap.visible = true;
      beaker.liquidCap.position.copy(_localPos);
      // Horizontal stretch compensates for beaker tilt angle so ellipse kisses both glass walls!
      const cosT = Math.max(0.45, Math.cos(tiltRad));
      beaker.liquidCap.scale.set(Math.min(1.18, 1 / cosT), 1, 1);
    }
  };

  const update = (dt: number, elapsed: number): MixtureTelemetry => {
    const sdt = dt * speedMul;
    // Smooth springy tilt motion toward target slider degrees
    milkTiltCurDeg = THREE.MathUtils.damp(milkTiltCurDeg, milkTiltTargetDeg, 6.2 * speedMul, dt);
    waterTiltCurDeg = THREE.MathUtils.damp(waterTiltCurDeg, waterTiltTargetDeg, 6.2 * speedMul, dt);

    // Left Milk beaker tilts CLOCKWISE (-Z) toward center; Right Water beaker tilts COUNTER-CLOCKWISE (+Z)
    const milkRad = THREE.MathUtils.degToRad(milkTiltCurDeg);
    const waterRad = THREE.MathUtils.degToRad(waterTiltCurDeg);
    milkBeaker.pivot.rotation.z = -milkRad;
    waterBeaker.pivot.rotation.z = waterRad;
    milkBeaker.pivot.updateMatrixWorld(true);
    waterBeaker.pivot.updateMatrixWorld(true);

    // Threshold depends realistically on remaining liquid inside each beaker!
    const milkThresholdDeg = 18 + (1 - milkSourceMl / Math.max(1, milkSourceMaxMl)) * 28;
    const waterThresholdDeg = 16 + (1 - waterSourceMl / Math.max(1, waterSourceMaxMl)) * 28;
    const canFillCentral = soluteMl + mixedMilkMl + mixedWaterMl < containerCapacityMl;

    const milkPourRaw = Math.max(0, (milkTiltCurDeg - milkThresholdDeg) / 28);
    const waterPourRaw = Math.max(0, (waterTiltCurDeg - waterThresholdDeg) / 28);

    isMilkPouring = milkPourRaw > 0.04 && milkSourceMl > 2 && canFillCentral;
    isWaterPouring = waterPourRaw > 0.04 && waterSourceMl > 2 && canFillCentral;

    // Real viscosity difference: thick creamy milk flows slower than free-flowing water!
    if (isMilkPouring) {
      const flowMl = Math.min(milkSourceMl, containerCapacityMl - (soluteMl + mixedMilkMl + mixedWaterMl), (28 + milkPourRaw * 38) * sdt);
      milkSourceMl -= flowMl;
      mixedMilkMl += flowMl;
    }
    if (isWaterPouring) {
      const flowMl = Math.min(waterSourceMl, containerCapacityMl - (soluteMl + mixedMilkMl + mixedWaterMl), (40 + waterPourRaw * 54) * sdt);
      waterSourceMl -= flowMl;
      mixedWaterMl += flowMl;
    }

    // Update horizontal world-space clipping planes & surface caps inside both tilted beakers
    updateTiltedLiquid(milkBeaker, milkRad, milkClipPlane, milkSourceMl, milkSourceMaxMl);
    updateTiltedLiquid(waterBeaker, waterRad, waterClipPlane, waterSourceMl, waterSourceMaxMl);

    // Central graduated beaker live height & dynamic color blend!
    const mixTotal = soluteMl + mixedMilkMl + mixedWaterMl;
    const mixEmpty = mixTotal <= 0.5;
    const mixFill = THREE.MathUtils.clamp(mixTotal / Math.max(1, containerCapacityMl), 0.001, 1);
    const mixH = mixFill * C_LIQ_MAX_H;
    const mixTopY = C_LIQ_FLOOR + mixH;

    mixBody.visible = !mixEmpty;
    mixSurface.visible = !mixEmpty;
    mixMeniscus.visible = !mixEmpty;
    soluteGlow.visible = !mixEmpty;

    mixBody.scale.set(1, mixH, 1);
    mixBody.position.y = C_LIQ_FLOOR + mixH * 0.5;
    mixSurface.position.y = mixTopY;
    mixMeniscus.position.y = mixTopY + 0.008;

    const denom = Math.max(1, mixTotal);
    const wSol = soluteMl / denom;
    const wMilk = mixedMilkMl / denom;
    const wWater = mixedWaterMl / denom;

    _mixColor.setRGB(
      _colSolute.r * wSol + _colMilk.r * wMilk + _colWater.r * wWater,
      _colSolute.g * wSol + _colMilk.g * wMilk + _colWater.g * wWater,
      _colSolute.b * wSol + _colMilk.b * wMilk + _colWater.b * wWater,
    );
    _surfColor.copy(_mixColor).lerp(_colMilk, 0.25);

    mixBodyMat.color.copy(_mixColor);
    mixBodyMat.emissive.copy(_mixColor).multiplyScalar(0.32);
    mixBodyMat.opacity = THREE.MathUtils.clamp(0.76 + wMilk * 0.2 - wWater * 0.08, 0.68, 0.96);
    mixSurfaceMat.color.copy(_surfColor);
    mixSurfaceMat.emissive.copy(_mixColor).multiplyScalar(0.24);
    (mixMeniscus.material as THREE.MeshBasicMaterial).color.copy(_surfColor).lerp(new THREE.Color('#ffffff'), 0.4);
    (soluteGlow.material as THREE.MeshBasicMaterial).color.copy(_mixColor);

    // Dynamic swirl spin speed increases while pouring!
    const swirlRate = 0.28 + (isMilkPouring ? 0.75 : 0) + (isWaterPouring ? 1.15 : 0);
    swirlAngle += swirlRate * dt;
    mixSurface.rotation.z = swirlAngle;

    // Rebuild dynamic parabolic streams every 2nd frame for silky smooth live arcs & zero stutter
    const shouldRebuild = streamTick++ % 2 === 0 || !isMilkPouring || !isWaterPouring;
    if (shouldRebuild) {
      milkBeaker.spoutMarker.getWorldPosition(_spoutPos);
      const milkRes = rebuildStream(
        milkStreamMesh,
        isMilkPouring,
        _spoutPos,
        mixTopY,
        0.58 + milkPourRaw * 0.36, // Slower viscous creamy droop arc
        3.4,
        0.044 + Math.min(0.032, milkPourRaw * 0.032),
        milkStreamMat,
        elapsed,
        true,
      );
      milkStreamMesh = milkRes.mesh;
      milkImpactX = milkRes.impactX;

      waterBeaker.spoutMarker.getWorldPosition(_spoutPos);
      const waterRes = rebuildStream(
        waterStreamMesh,
        isWaterPouring,
        _spoutPos,
        mixTopY,
        -(0.82 + waterPourRaw * 0.56), // Faster sparkling parabolic jet!
        4.4,
        0.032 + Math.min(0.024, waterPourRaw * 0.024),
        waterStreamMat,
        elapsed + 1.4,
        false,
      );
      waterStreamMesh = waterRes.mesh;
      waterImpactX = waterRes.impactX;
    }

    // Update concentric surface ripple rings at exact impact points
    const updateRipples = (rings: RippleRing[], active: boolean, impactX: number, speed: number, maxS: number) => {
      for (const r of rings) {
        if (!active) {
          r.mesh.visible = false;
        } else {
          r.mesh.visible = true;
          r.phase = (r.phase + dt * speed) % 1;
          const sc = 0.65 + r.phase * maxS;
          r.mesh.scale.set(sc, sc, 1);
          r.mesh.position.set(impactX, mixTopY + 0.018, 0);
          (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - r.phase) * 0.82;
        }
      }
    };
    updateRipples(milkRipples, isMilkPouring, milkImpactX, 0.95, 2.2);
    updateRipples(waterRipples, isWaterPouring, waterImpactX, 1.85, 2.9);

    // Update falling splash droplets (Milk = larger slower rounded beads; Water = crisp energetic spray!)
    const updateDrops = (
      pool: PourDrop[],
      inst: THREE.InstancedMesh,
      active: boolean,
      impactX: number,
      isMilk: boolean,
    ) => {
      for (let i = 0; i < pool.length; i++) {
        const d = pool[i];
        if (active) {
          d.life += dt;
          if (d.life >= d.maxLife) {
            d.life = 0;
            d.maxLife = isMilk ? 0.34 + Math.random() * 0.22 : 0.28 + Math.random() * 0.24;
            d.size = isMilk ? 0.82 + Math.random() * 0.45 : 0.55 + Math.random() * 0.45;
            const ang = Math.random() * Math.PI * 2;
            const spd = isMilk ? 0.18 + Math.random() * 0.28 : 0.34 + Math.random() * 0.56;
            d.pos.set(impactX + (Math.random() - 0.5) * 0.08, mixTopY + 0.02, (Math.random() - 0.5) * 0.08);
            d.vel.set(Math.cos(ang) * spd, isMilk ? 0.4 + Math.random() * 0.45 : 0.72 + Math.random() * 0.85, Math.sin(ang) * spd);
          } else {
            d.vel.y -= (isMilk ? 3.8 : 4.9) * dt;
            d.pos.addScaledVector(d.vel, dt);
          }
          const sc = Math.max(0.01, (1 - d.life / d.maxLife)) * d.size;
          _scale.setScalar(sc);
          _v3.copy(d.pos);
        } else {
          _scale.setScalar(0.001);
          _v3.set(0, -10, 0);
        }
        _quat.identity();
        _m4.compose(_v3, _quat, _scale);
        inst.setMatrixAt(i, _m4);
      }
      inst.instanceMatrix.needsUpdate = true;
    };
    updateDrops(milkDrops, milkDropsMesh, isMilkPouring, milkImpactX, true);
    updateDrops(waterDrops, waterDropsMesh, isWaterPouring, waterImpactX, false);

    // Rising tiny air bubbles inside central beaker
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = mixBubbles[i];
      b.y += b.speed * dt * (isMilkPouring || isWaterPouring ? 1.8 : 0.55);
      if (b.y > mixH - 0.05) {
        b.y = 0.03;
      }
      const ang = b.angle + swirlAngle * 0.75;
      _v3.set(Math.cos(ang) * b.r, C_LIQ_FLOOR + b.y, Math.sin(ang) * b.r);
      _scale.setScalar(isMilkPouring || isWaterPouring ? b.size : b.size * 0.65);
      _quat.identity();
      _m4.compose(_v3, _quat, _scale);
      mixBubblesMesh.setMatrixAt(i, _m4);
    }
    mixBubblesMesh.instanceMatrix.needsUpdate = true;

    return getTelemetry();
  };

  // Seed one initial layout frame so clipping planes & caps align perfectly on mount
  update(0, 0);

  return {
    root,
    setMilkTiltDeg: (deg) => {
      milkTiltTargetDeg = THREE.MathUtils.clamp(deg, 0, 66);
    },
    setWaterTiltDeg: (deg) => {
      waterTiltTargetDeg = THREE.MathUtils.clamp(deg, 0, 66);
    },
    setContainerCapacityMl: (ml) => {
      containerCapacityMl = THREE.MathUtils.clamp(Math.round(ml || 1000), 100, 5000);
      // Scale contents down cleanly only if current total exceeds the newly lowered capacity
      const total = soluteMl + mixedMilkMl + mixedWaterMl;
      if (total > containerCapacityMl) {
        const ratio = containerCapacityMl / total;
        soluteMl *= ratio;
        mixedMilkMl *= ratio;
        mixedWaterMl *= ratio;
      }
      redrawBeakerScale(containerCapacityMl);
    },
    setMixedMilkMl: (ml) => {
      soluteMl = 0;
      const maxMilk = Math.max(0, containerCapacityMl - mixedWaterMl);
      mixedMilkMl = THREE.MathUtils.clamp(ml, 0, maxMilk);
    },
    setMixedWaterMl: (ml) => {
      soluteMl = 0;
      const maxWater = Math.max(0, containerCapacityMl - mixedMilkMl);
      mixedWaterMl = THREE.MathUtils.clamp(ml, 0, maxWater);
    },
    setMilkSourceMl: (ml) => {
      milkSourceMl = THREE.MathUtils.clamp(ml, 0, milkSourceMaxMl);
    },
    setWaterSourceMl: (ml) => {
      waterSourceMl = THREE.MathUtils.clamp(ml, 0, waterSourceMaxMl);
    },
    setMilkSourceMaxMl: (ml) => {
      milkSourceMaxMl = THREE.MathUtils.clamp(Math.round(ml || 600), 50, 5000);
      milkSourceMl = THREE.MathUtils.clamp(milkSourceMl, 0, milkSourceMaxMl);
    },
    setWaterSourceMaxMl: (ml) => {
      waterSourceMaxMl = THREE.MathUtils.clamp(Math.round(ml || 600), 50, 5000);
      waterSourceMl = THREE.MathUtils.clamp(waterSourceMl, 0, waterSourceMaxMl);
    },
    setSpeed: (s) => {
      speedMul = THREE.MathUtils.clamp(s, 0.2, 5.0);
    },
    reset: () => {
      milkTiltTargetDeg = 0;
      waterTiltTargetDeg = 0;
      containerCapacityMl = 1000;
      milkSourceMaxMl = 600;
      waterSourceMaxMl = 600;
      soluteMl = 260;
      milkSourceMl = 600;
      waterSourceMl = 600;
      mixedMilkMl = 0;
      mixedWaterMl = 0;
      speedMul = 1.0;
      redrawBeakerScale(containerCapacityMl);
    },
    update,
    getTelemetry,
  };
}
