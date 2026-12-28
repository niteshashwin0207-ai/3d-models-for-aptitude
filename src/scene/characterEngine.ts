import * as THREE from 'three';
import { CharacterConfig, HandProp } from '../types/character';
import { ProceduralTextureSet } from './textures';

export const UPPER_ARM_LEN = 0.22;
export const FOREARM_LEN = 0.22;
export const TORSO_HALF_WIDTH = 0.27;
export const HEAD_RADIUS = 0.36;

export interface CharacterJoints {
  pelvis: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  eyebrowL: THREE.Object3D;
  eyebrowR: THREE.Object3D;
  eyeL: THREE.Object3D;
  eyeR: THREE.Object3D;
  shoulderL: THREE.Group;
  elbowL: THREE.Group;
  handL: THREE.Object3D;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  handR: THREE.Object3D;
  hipL: THREE.Group;
  kneeL: THREE.Group;
  ankleL: THREE.Group;
  hipR: THREE.Group;
  kneeR: THREE.Group;
  ankleR: THREE.Group;
}

export interface CharacterRig {
  config: CharacterConfig;
  root: THREE.Group;
  joints: CharacterJoints;
  hitProxy: THREE.Mesh;
  contactShadow: THREE.Mesh;
  ideaBulb: THREE.Group;
  /** Hand-attached & two-handed tool props so animator can lock BOTH hands via IK */
  props: {
    brickOrange: THREE.Group;
    brickBlue: THREE.Group;
    carryBrickGroup: THREE.Group;
    carryGripL: THREE.Object3D;
    carryGripR: THREE.Object3D;
    buildBrick: THREE.Group;
    buildBrickGrip: THREE.Object3D;
    trowel: THREE.Group;
    trowelGrip: THREE.Object3D;
    trowelMortar: THREE.Mesh;
    trowelBladeTip: THREE.Object3D;
    heldShovel: THREE.Group;
    shovelGripRear: THREE.Object3D;
    shovelGripFront: THREE.Object3D;
    shovelSandHeap: THREE.Mesh;
    shovelBladeTip: THREE.Object3D;
    tablet: THREE.Group;
    books: THREE.Group;
    notebook: THREE.Group;
  };
  /** Base Y offset for pelvis when standing */
  basePelvisY: number;
  /** World animation state */
  animTime: number;
  patrolPhase: number;
  /** Tracks sand emission burst cooldown */
  sandEmitAccum: number;
  /** Tracks mortar dust puff cooldown */
  mortarEmitAccum: number;
  /** Active material tint for selection ring */
  selectionRing: THREE.Mesh;
  dispose: () => void;
}

const makeMat = (
  color: string | number,
  roughness = 0.65,
  metalness = 0.0,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });

function makeBrickMesh(color: string, w = 0.24, h = 0.1, d = 0.12): THREE.Group {
  const g = new THREE.Group();
  const mat = makeMat(color, 0.78, 0.02);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  // Subtle recessed top frog holes (authentic modular construction brick)
  const grooveMat = makeMat(color, 0.88, 0.0);
  grooveMat.color.multiplyScalar(0.76);
  for (const ox of [-w * 0.22, w * 0.22]) {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 10), grooveMat);
    hole.position.set(ox, h / 2 + 0.002, 0);
    g.add(hole);
  }
  return g;
}

function createHardHat(color: string): THREE.Group {
  const hat = new THREE.Group();
  const mat = makeMat(color, 0.26, 0.06);
  // Slightly wider dome
  const domeGeo = new THREE.SphereGeometry(0.355, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const dome = new THREE.Mesh(domeGeo, mat);
  dome.scale.set(1.02, 0.92, 1.08);
  dome.position.y = 0.08;
  dome.castShadow = true;
  dome.receiveShadow = true;
  hat.add(dome);

  // Lower band rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.026, 10, 28), mat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.03, 1.09, 0.6);
  rim.position.set(0, 0.075, 0.01);
  rim.castShadow = true;
  hat.add(rim);

  // Front visor brim
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.028, 20, 1, false, -1.05, 2.1), mat);
  brim.scale.set(1.05, 1.0, 0.62);
  brim.position.set(0, 0.068, 0.25);
  brim.rotation.x = 0.14;
  brim.castShadow = true;
  hat.add(brim);

  // Raised center structural ridge (signature detail from Image 1)
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.48), mat);
  ridge.position.set(0, 0.31, -0.02);
  ridge.rotation.x = -0.05;
  ridge.castShadow = true;
  hat.add(ridge);

  const ridgeFront = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mat);
  ridgeFront.position.set(0, 0.305, 0.21);
  hat.add(ridgeFront);

  const ridgeBack = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mat);
  ridgeBack.position.set(0, 0.295, -0.25);
  hat.add(ridgeBack);

  return hat;
}

function createGlasses(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = makeMat('#181C24', 0.32, 0.2);
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#d8e8ff',
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.16,
  });

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 10, 24), frameMat);
    rim.position.set(side * 0.112, 0.0, 0.0);
    g.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 20), lensMat);
    lens.position.set(side * 0.112, 0.0, -0.004);
    g.add(lens);

    // Side temple arm
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.016, 0.3), frameMat);
    temple.position.set(side * 0.205, 0.012, -0.14);
    temple.rotation.y = side * -0.12;
    g.add(temple);
  }

  // Nose bridge
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.065, 8), frameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.012, 0.005);
  g.add(bridge);

  return g;
}

function createHeadset(): THREE.Group {
  const g = new THREE.Group();
  const matteBlack = makeMat('#1d222b', 0.42, 0.18);
  const padMat = makeMat('#2b313d', 0.72, 0.04);
  const silver = makeMat('#94a3b8', 0.28, 0.8);

  // Curved over-ear headband
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.025, 10, 28, Math.PI), matteBlack);
  band.position.set(0, 0.04, 0.0);
  g.add(band);

  // Earcups
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.075, 20), matteBlack);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.36, -0.01, -0.01);
    cup.castShadow = true;
    g.add(cup);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 8, 18), padMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.325, -0.01, -0.01);
    g.add(ring);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.015, 14), silver);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(side * 0.402, -0.01, -0.01);
    g.add(cap);
  }

  // Boom microphone curving from left earcup toward mouth
  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -0.05, 0.03),
    new THREE.Vector3(-0.32, -0.14, 0.2),
    new THREE.Vector3(-0.18, -0.17, 0.31),
  ]);
  const boom = new THREE.Mesh(new THREE.TubeGeometry(micCurve, 14, 0.011, 8, false), matteBlack);
  g.add(boom);

  const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), padMat);
  micTip.position.set(-0.17, -0.17, 0.32);
  micTip.scale.set(1.2, 0.85, 0.85);
  g.add(micTip);

  return g;
}

function createHair(style: CharacterConfig['hairStyle'], color: string, underHat: boolean): THREE.Group {
  const g = new THREE.Group();
  const mat = makeMat(color, 0.62, 0.04);

  // Base skull hair cap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
    mat,
  );
  cap.scale.set(1.02, 0.98, 1.04);
  cap.position.set(0, 0.035, -0.025);
  cap.castShadow = true;
  g.add(cap);

  // Back nape volume (gives realistic turnaround silhouette from behind!)
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat);
  back.scale.set(1.05, 0.95, 0.65);
  back.position.set(0, -0.07, -0.16);
  back.castShadow = true;
  g.add(back);

  // Sideburns
  for (const s of [-1, 1]) {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.08), mat);
    sb.position.set(s * 0.305, 0.02, 0.04);
    g.add(sb);
  }

  if (underHat) {
    // Neat front fringe peeking under hard hat brim
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), mat);
      tuft.scale.set(1.1, 0.55, 0.7);
      tuft.position.set(i * 0.12, 0.135, 0.23 - Math.abs(i) * 0.03);
      g.add(tuft);
    }
    return g;
  }

  if (style === 'swept') {
    const wave1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mat);
    wave1.scale.set(1.2, 0.78, 0.95);
    wave1.position.set(-0.08, 0.27, 0.12);
    wave1.rotation.z = 0.25;
    wave1.castShadow = true;
    g.add(wave1);

    const wave2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), mat);
    wave2.scale.set(1.0, 0.72, 0.9);
    wave2.position.set(0.14, 0.24, 0.11);
    wave2.rotation.z = -0.35;
    g.add(wave2);

    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), mat);
    crest.scale.set(1.3, 0.65, 1.0);
    crest.position.set(0, 0.31, -0.02);
    g.add(crest);
  } else if (style === 'side-part') {
    // Sleek glossy parted hair matching Interviewer in Image 1
    mat.roughness = 0.38;
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat);
    main.scale.set(1.22, 0.58, 1.02);
    main.position.set(0.05, 0.26, 0.05);
    main.rotation.z = -0.18;
    main.castShadow = true;
    g.add(main);

    const side = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat);
    side.scale.set(1.05, 0.56, 1.0);
    side.position.set(-0.18, 0.21, 0.06);
    g.add(side);
  } else if (style === 'spiky') {
    // Fluffy textured waves matching Green Hoodie Student in Image 1
    const offsets: [number, number, number, number][] = [
      [0, 0.31, 0.08, 0.13],
      [-0.14, 0.27, 0.11, 0.12],
      [0.14, 0.27, 0.11, 0.12],
      [-0.19, 0.22, -0.05, 0.12],
      [0.19, 0.22, -0.05, 0.12],
      [0, 0.32, -0.1, 0.13],
    ];
    for (const [x, y, z, r] of offsets) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
      tuft.scale.set(1.1, 0.85, 1.15);
      tuft.position.set(x, y, z);
      tuft.castShadow = true;
      g.add(tuft);
    }
  } else if (style === 'long') {
    // Flowing long hair matching Purple Hoodie Student in Image 1
    const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mat);
    bangL.scale.set(1.15, 0.72, 0.8);
    bangL.position.set(-0.13, 0.23, 0.17);
    bangL.rotation.z = 0.45;
    g.add(bangL);

    const bangR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat);
    bangR.scale.set(1.15, 0.72, 0.8);
    bangR.position.set(0.13, 0.23, 0.17);
    bangR.rotation.z = -0.4;
    g.add(bangR);

    // Back long hair curtain
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.24), mat);
    curtain.position.set(0, -0.16, -0.22);
    curtain.castShadow = true;
    g.add(curtain);

    const bottomRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.6, 14), mat);
    bottomRoll.rotation.z = Math.PI / 2;
    bottomRoll.position.set(0, -0.43, -0.22);
    bottomRoll.castShadow = true;
    g.add(bottomRoll);

    // Side locks framing face
    for (const s of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 8, 12), mat);
      lock.position.set(s * 0.295, -0.12, -0.04);
      lock.castShadow = true;
      g.add(lock);
    }
  } else {
    // short-neat
    const front = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat);
    front.scale.set(1.18, 0.62, 0.85);
    front.position.set(0.0, 0.245, 0.12);
    front.castShadow = true;
    g.add(front);
  }

  return g;
}

function createMustache(color: string): THREE.Group {
  const g = new THREE.Group();
  const mat = makeMat(color, 0.68, 0.03);
  for (const s of [-1, 1]) {
    const lobe = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.068, 6, 10), mat);
    lobe.rotation.z = s * 1.18;
    lobe.position.set(s * 0.056, 0.0, 0.0);
    g.add(lobe);
  }
  return g;
}

function createIdeaLightbulb(): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.45,
    roughness: 0.15,
    metalness: 0.05,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), glass);
  bulb.position.y = 0.08;
  g.add(bulb);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.06, 12), glass);
  neck.position.y = -0.02;
  g.add(neck);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.055, 12), makeMat('#94a3b8', 0.3, 0.85));
  base.position.y = -0.075;
  g.add(base);

  // Subtle amber rays
  const rayMat = makeMat('#fde047', 0.3, 0, { emissive: '#f59e0b', emissiveIntensity: 1.1 });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const ray = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.055, 4, 6), rayMat);
    ray.position.set(Math.cos(angle) * 0.19, 0.08 + Math.sin(angle) * 0.19, 0);
    ray.rotation.z = angle - Math.PI / 2;
    g.add(ray);
  }

  g.visible = false;
  return g;
}

export function buildCharacterRig(
  config: CharacterConfig,
  textures: ProceduralTextureSet,
): CharacterRig {
  const root = new THREE.Group();
  root.scale.setScalar(config.scale);
  root.name = `character-${config.id}`;

  const skinMat = makeMat(config.skinColor, 0.56, 0.02, { envMapIntensity: 0.42 });
  const primaryMat = makeMat(config.primaryColor, 0.78, 0.02, { envMapIntensity: 0.3 });
  const secondaryMat = makeMat(
    config.secondaryColor,
    0.68,
    config.outfit === 'worker' ? 0.18 : 0.03,
    { envMapIntensity: 0.3 },
  );
  const pantsMat = makeMat(config.pantsColor, 0.84, 0.02, { envMapIntensity: 0.25 });
  const shoeMat = makeMat(config.shoeColor, 0.56, 0.06, { envMapIntensity: 0.35 });
  const soleMat = makeMat('#334155', 0.82, 0.02, { envMapIntensity: 0.25 });
  const gloveMat = makeMat('#1e293b', 0.78, 0.04, { envMapIntensity: 0.25 });
  const handMat = config.hasGloves ? gloveMat : skinMat;
  const whiteShirtMat = makeMat('#94a3b8', 0.74, 0.02, { envMapIntensity: 0.28 });

  // Soft radial contact shadow flush on ground
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // Subtle selection ring on ground
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.54, 36),
    new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.022;
  selectionRing.visible = false;
  root.add(selectionRing);

  // === PELVIS ===
  const basePelvisY = 0.56;
  const pelvis = new THREE.Group();
  pelvis.position.y = basePelvisY;
  root.add(pelvis);

  const hipBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.225, 0.17, 16), pantsMat);
  hipBlock.scale.set(1.06, 1.0, 0.8);
  hipBlock.castShadow = true;
  hipBlock.receiveShadow = true;
  pelvis.add(hipBlock);

  // === SPINE / TORSO ===
  const spine = new THREE.Group();
  spine.position.y = 0.08;
  pelvis.add(spine);

  const torsoMat = primaryMat;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.235, 0.44, 18), torsoMat);
  torso.scale.set(1.08, 1.0, 0.82);
  torso.position.y = 0.22;
  torso.castShadow = true;
  torso.receiveShadow = true;
  spine.add(torso);

  // Rounded shoulder cap
  const chestRound = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 12), torsoMat);
  chestRound.scale.set(1.08, 0.55, 0.82);
  chestRound.position.y = 0.42;
  chestRound.castShadow = true;
  spine.add(chestRound);

  // Outfit-specific details
  if (config.outfit === 'worker') {
    // High-vis vertical reflective stripes (front & back!) matching Image 1 Orange & Blue workers
    const vestStripeMat = makeMat('#94a3b8', 0.38, 0.28, { envMapIntensity: 0.38 });
    const vestPipingMat = makeMat('#1e293b', 0.72, 0.08, { envMapIntensity: 0.28 });
    for (const s of [-1, 1]) {
      const fStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.03), vestStripeMat);
      fStripe.position.set(s * 0.125, 0.23, 0.19);
      spine.add(fStripe);

      const bStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.03), vestStripeMat);
      bStripe.position.set(s * 0.125, 0.23, -0.19);
      spine.add(bStripe);

      // Shoulder strap connecting front to back
      const over = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.05, 0.39), vestStripeMat);
      over.position.set(s * 0.125, 0.47, 0);
      spine.add(over);
    }
    // Horizontal waist reflective band
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.254, 0.252, 0.05, 18), vestStripeMat);
    band.scale.set(1.08, 1.0, 0.83);
    band.position.y = 0.16;
    spine.add(band);

    // Shirt collar & placket
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.035), vestPipingMat);
    placket.position.set(0, 0.32, 0.195);
    spine.add(placket);
    for (const s of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.07), primaryMat);
      collar.position.set(s * 0.075, 0.465, 0.11);
      collar.rotation.z = s * -0.25;
      collar.rotation.y = s * 0.25;
      spine.add(collar);
    }
  } else if (config.outfit === 'interviewer') {
    // Crisp white dress shirt peeking at V-neck & collar
    const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), whiteShirtMat);
    shirtV.rotation.x = Math.PI;
    shirtV.rotation.y = Math.PI / 4;
    shirtV.position.set(0, 0.38, 0.175);
    spine.add(shirtV);

    // Royal blue tie
    const tieMat = makeMat(config.secondaryColor, 0.48, 0.08);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.04), tieMat);
    knot.position.set(0, 0.425, 0.21);
    spine.add(knot);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.025), tieMat);
    blade.position.set(0, 0.31, 0.21);
    spine.add(blade);

    // Buttons on waistcoat
    const btnMat = makeMat('#0f172a', 0.3, 0.4);
    for (const by of [0.16, 0.09]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), btnMat);
      btn.position.set(0, by, 0.205);
      spine.add(btn);
    }

    // Patternify "P" chest emblem on waistcoat
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, 0.08),
      new THREE.MeshBasicMaterial({ map: textures.patternifyBadge, transparent: true }),
    );
    badge.position.set(0.115, 0.29, 0.205);
    spine.add(badge);
  } else if (config.outfit === 'sweater') {
    // Burgundy knit sweater over light blue collared shirt (Father!)
    const collarMat = makeMat(config.secondaryColor, 0.62, 0.02);
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 18), collarMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 0.465, 0.02);
    spine.add(collarRing);

    // Ribbed sweater hem
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.236, 0.055, 18), primaryMat);
    hem.scale.set(1.09, 1.0, 0.83);
    hem.position.y = 0.03;
    spine.add(hem);
  } else {
    // Hoodie: hood draped on back + drawstrings + kangaroo pocket
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.072, 10, 18), primaryMat);
    hood.rotation.x = Math.PI * 0.42;
    hood.scale.set(1.15, 1.15, 0.72);
    hood.position.set(0, 0.45, -0.055);
    hood.castShadow = true;
    spine.add(hood);

    const innerHood = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.06, 16), secondaryMat);
    innerHood.position.set(0, 0.46, 0.05);
    spine.add(innerHood);

    // Kangaroo front pocket
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.045), secondaryMat);
    pocket.position.set(0, 0.135, 0.185);
    spine.add(pocket);

    // Hoodie drawstrings
    const stringMat = makeMat('#64748b', 0.8, 0.0, { envMapIntensity: 0.25 });
    for (const s of [-1, 1]) {
      const ds = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), stringMat);
      ds.position.set(s * 0.058, 0.34, 0.206);
      spine.add(ds);
    }
  }

  // Optional leather tool belt with brass buckle & side pouches
  if (config.hasToolBelt) {
    const leather = makeMat('#6e4021', 0.68, 0.05);
    const buckleMat = makeMat('#d4a02e', 0.25, 0.85);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.258, 0.258, 0.075, 18), leather);
    belt.scale.set(1.09, 1.0, 0.86);
    belt.position.y = 0.03;
    belt.castShadow = true;
    spine.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.078, 0.038), buckleMat);
    buckle.position.set(0, 0.03, 0.22);
    spine.add(buckle);

    for (const s of [-1, 1]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.145, 0.125), leather);
      pouch.position.set(s * 0.278, -0.025, 0.04);
      pouch.rotation.z = s * -0.06;
      pouch.castShadow = true;
      spine.add(pouch);

      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.05, 0.132), makeMat('#834c26', 0.62, 0.05));
      flap.position.set(s * 0.279, 0.036, 0.04);
      spine.add(flap);
    }
  }

  // Optional student backpack
  if (config.hasBackpack) {
    const packMat = makeMat('#141c2b', 0.78, 0.05, { envMapIntensity: 0.25 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.38, 0.16), packMat);
    pack.position.set(0, 0.23, -0.25);
    pack.castShadow = true;
    pack.receiveShadow = true;
    spine.add(pack);

    const topRound = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 12), packMat);
    topRound.rotation.z = Math.PI / 2;
    topRound.position.set(0, 0.41, -0.25);
    spine.add(topRound);

    const frontZip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.05), makeMat('#1e293b', 0.74, 0.06, { envMapIntensity: 0.25 }));
    frontZip.position.set(0, 0.15, -0.34);
    spine.add(frontZip);

    // Shoulder straps visible from front!
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.035), packMat);
      strap.position.set(s * 0.145, 0.28, 0.192);
      spine.add(strap);
      const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.045, 0.38), packMat);
      strapTop.position.set(s * 0.145, 0.455, 0);
      spine.add(strapTop);
    }
  }

  // === NECK & HEAD ===
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.098, 0.12, 14), skinMat);
  neck.position.y = 0.5;
  spine.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.8;
  spine.add(head);

  // Sculpted vinyl-toy rounded head (slightly plump cheeks)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.325, 28, 22), skinMat);
  cranium.scale.set(1.06, 0.99, 1.0);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  // Subtle rosy cheeks
  const cheekMat = makeMat('#e99686', 0.68, 0, { transparent: true, opacity: 0.28 });
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), cheekMat);
    cheek.scale.set(1.2, 0.68, 0.35);
    cheek.position.set(s * 0.185, -0.055, 0.275);
    head.add(cheek);
  }

  // Ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), skinMat);
    ear.scale.set(0.62, 1.05, 0.82);
    ear.position.set(s * 0.335, -0.015, -0.02);
    ear.castShadow = true;
    head.add(ear);
  }

  // Glossy dark eyes with crisp white catchlight dot (signature Pixar/vinyl charm!)
  const eyeMat = makeMat('#11131a', 0.08, 0.15);
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const makeEye = (x: number) => {
    const eg = new THREE.Group();
    eg.position.set(x, 0.02, 0.295);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), eyeMat);
    pupil.scale.set(0.86, 1.15, 0.55);
    eg.add(pupil);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), shineMat);
    shine.position.set(0.014, 0.02, 0.022);
    eg.add(shine);
    return eg;
  };
  const eyeL = makeEye(-0.11);
  const eyeR = makeEye(0.11);
  head.add(eyeL, eyeR);

  // Curved eyebrows
  const browMat = makeMat(config.hairColor, 0.72, 0.02);
  const makeBrow = (x: number) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0.112, 0.29);
    const arc = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.068, 6, 8), browMat);
    arc.rotation.z = Math.PI / 2;
    bg.add(arc);
    return bg;
  };
  const eyebrowL = makeBrow(-0.11);
  const eyebrowR = makeBrow(0.11);
  head.add(eyebrowL, eyebrowR);

  // Cute rounded nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
  nose.scale.set(1.05, 0.85, 1.0);
  nose.position.set(0, -0.028, 0.325);
  head.add(nose);

  // Warm curved smile
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, -0.102, 0.292),
    new THREE.Vector3(0, -0.132, 0.312),
    new THREE.Vector3(0.078, -0.102, 0.292),
  ]);
  const smile = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 12, 0.012, 6, false),
    makeMat('#3c2019', 0.6, 0.0),
  );
  head.add(smile);

  // Optional mustache (Father!)
  if (config.hasMustache) {
    const mustache = createMustache(config.hairColor);
    mustache.position.set(0, -0.078, 0.315);
    head.add(mustache);
  }

  // Hair sculpted per character
  const hair = createHair(config.hairStyle, config.hairColor, config.hasHardHat);
  head.add(hair);

  // Optional hard hat
  if (config.hasHardHat) {
    const hardHat = createHardHat(config.hardHatColor);
    hardHat.position.set(0, 0.095, 0);
    head.add(hardHat);
  }

  // Optional glasses
  if (config.hasGlasses) {
    const glasses = createGlasses();
    glasses.position.set(0, 0.022, 0.325);
    head.add(glasses);
  }

  // Optional headset (Interviewer!)
  if (config.hasHeadset) {
    const headset = createHeadset();
    headset.position.set(0, 0.025, 0);
    head.add(headset);
  }

  // Floating idea lightbulb (toggled during 'think' work action)
  const ideaBulb = createIdeaLightbulb();
  ideaBulb.position.set(0.32, 0.52, 0.08);
  head.add(ideaBulb);

  // === ARMS (Left & Right) with Anatomically Cleared Shoulder Sockets ===
  const armSleeveMat = config.outfit === 'interviewer' ? whiteShirtMat : primaryMat;

  const buildArm = (side: -1 | 1) => {
    // Positioned cleanly outside torso width so upper arms never clip torso or tool pouches
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.325, 0.39, 0);
    spine.add(shoulder);

    // Sculpted deltoid cap bridging shoulder smoothly to torso
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), armSleeveMat);
    deltoid.scale.set(1.06, 0.96, 0.96);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.14, 8, 12), armSleeveMat);
    upperArm.position.y = -UPPER_ARM_LEN * 0.5;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -UPPER_ARM_LEN;
    shoulder.add(elbow);

    // Soft elbow joint sphere so bent elbows never show a gap
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 12, 10),
      config.outfit === 'worker' ? skinMat : armSleeveMat,
    );
    elbow.add(elbowJoint);

    // Rolled sleeve cuff for workers
    if (config.outfit === 'worker') {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.019, 8, 14), armSleeveMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.012;
      elbow.add(cuff);
    }

    const forearmMat = config.outfit === 'worker' ? skinMat : armSleeveMat;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.14, 8, 12), forearmMat);
    forearm.position.y = -FOREARM_LEN * 0.48;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.y = -FOREARM_LEN;
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), handMat);
    palm.scale.set(0.95, 1.08, 0.88);
    palm.castShadow = true;
    hand.add(palm);

    // Subtle sculpted thumb pointing forward/inward so grips look natural
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.042, 6, 8), handMat);
    thumb.position.set(side * -0.045, 0.01, 0.045);
    thumb.rotation.x = 0.55;
    thumb.rotation.z = side * 0.4;
    hand.add(thumb);

    return { shoulder, elbow, hand };
  };

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // === HAND & CARRIED PROPS ===
  const isBlueWorker =
    config.id === 'worker-blue' || config.handProp === 'brick-blue';
  const brickOrange = makeBrickMesh('#b45309', 0.28, 0.13, 0.15);
  brickOrange.position.set(0, -0.01, 0.11);
  brickOrange.visible = false;
  armR.hand.add(brickOrange);

  const brickBlue = makeBrickMesh('#1e3a8a', 0.28, 0.13, 0.15);
  brickBlue.position.set(0, -0.01, 0.11);
  brickBlue.visible = false;
  armR.hand.add(brickBlue);

  // Chest-cradled carry brick group attached to spine with exact IK grip points
  const carryBrickGroup = new THREE.Group();
  carryBrickGroup.position.set(0, 0.2, 0.4);
  const cb1 = makeBrickMesh(isBlueWorker ? '#1e3a8a' : '#b45309', 0.34, 0.145, 0.19);
  const cb2 = makeBrickMesh(isBlueWorker ? '#1d4ed8' : '#c2410c', 0.34, 0.145, 0.19);
  cb2.position.y = 0.148;
  carryBrickGroup.add(cb1, cb2);
  const carryGripL = new THREE.Object3D();
  carryGripL.position.set(-0.205, 0.06, 0.0);
  const carryGripR = new THREE.Object3D();
  carryGripR.position.set(0.205, 0.06, 0.0);
  carryBrickGroup.add(carryGripL, carryGripR);
  carryBrickGroup.visible = false;
  spine.add(carryBrickGroup);

  // === ROOT-MOUNTED LEVEL BUILD BRICK (EXACT wall-brick dimensions 0.36 × 0.14 × 0.29) ===
  // Mounted to rig.root so the brick always stays 100% straight, level, and square with wall courses!
  const buildBrick = makeBrickMesh(
    isBlueWorker ? '#1e3a8a' : '#b45309',
    0.36,
    0.14,
    0.29,
  );
  const buildBrickGrip = new THREE.Object3D();
  buildBrickGrip.position.set(-0.15, 0.025, -0.145);
  buildBrick.add(buildBrickGrip);
  buildBrick.visible = false;
  root.add(buildBrick);

  // === ROOT-MOUNTED LEVEL MASONRY TROWEL (stays flat & razor-level over mortar bed!) ===
  const trowel = new THREE.Group();
  const tHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.125, 10), makeMat('#8b5e3c', 0.65));
  tHandle.rotation.x = Math.PI / 2;
  tHandle.position.set(0, 0, -0.015);
  trowel.add(tHandle);
  const tFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.022, 10), makeMat('#cbd5e1', 0.28, 0.85));
  tFerrule.rotation.x = Math.PI / 2;
  tFerrule.position.set(0, 0, 0.048);
  trowel.add(tFerrule);
  const tNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.068, 8), makeMat('#94a3b8', 0.3, 0.85));
  tNeck.position.set(0, -0.014, 0.082);
  tNeck.rotation.x = 0.92;
  trowel.add(tNeck);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(-0.072, 0.032);
  bladeShape.lineTo(0, 0.215);
  bladeShape.lineTo(0.072, 0.032);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.008, bevelEnabled: false });
  const tBlade = new THREE.Mesh(bladeGeo, makeMat('#cbd5e1', 0.22, 0.88));
  tBlade.rotation.x = Math.PI / 2;
  tBlade.position.set(0, -0.028, 0.1);
  tBlade.castShadow = true;
  trowel.add(tBlade);
  // Dynamic mortar dab resting cleanly on top of the flat steel trowel blade
  const trowelMortar = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 8), makeMat('#d1cbc0', 0.95, 0.0));
  trowelMortar.scale.set(1.18, 0.36, 1.35);
  trowelMortar.position.set(0, -0.015, 0.185);
  trowel.add(trowelMortar);
  const trowelGrip = new THREE.Object3D();
  trowelGrip.position.set(0, 0, -0.02);
  const trowelBladeTip = new THREE.Object3D();
  trowelBladeTip.position.set(0, -0.026, 0.29);
  trowel.add(trowelGrip, trowelBladeTip);
  trowel.visible = false;
  root.add(trowel);

  // === REALISTIC TWO-HANDED CONSTRUCTION SHOVEL RIG (mounted to root for exact IK control) ===
  const heldShovel = new THREE.Group();
  const shaftMat = makeMat('#9c6b3b', 0.68, 0.02);
  const steelMat = makeMat('#64748b', 0.32, 0.82);
  const darkGripMat = makeMat('#1f2937', 0.78, 0.08);
  const dAccentMat = makeMat('#d97706', 0.45, 0.1);

  // D-Grip handle at local origin (z = -0.02)
  const dSideL = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.12, 8), dAccentMat);
  dSideL.rotation.x = Math.PI / 2;
  dSideL.position.set(-0.048, 0, -0.06);
  const dSideR = dSideL.clone();
  dSideR.position.x = 0.048;
  const dBar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.12, 10), darkGripMat);
  dBar.rotation.z = Math.PI / 2;
  dBar.position.set(0, 0, -0.115);
  const dStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.06, 10), dAccentMat);
  dStem.rotation.x = Math.PI / 2;
  dStem.position.set(0, 0, 0.0);
  heldShovel.add(dSideL, dSideR, dBar, dStem);

  // Tapered hardwood shaft along +Z (0.0 -> 0.86)
  const sShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.86, 12), shaftMat);
  sShaft.rotation.x = Math.PI / 2;
  sShaft.position.set(0, 0, 0.45);
  sShaft.castShadow = true;
  heldShovel.add(sShaft);

  // Mid-shaft rubber grip sleeve for right hand (calibrated to exact IK arm span)
  const sMidGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.16, 12), darkGripMat);
  sMidGrip.rotation.x = Math.PI / 2;
  sMidGrip.position.set(0, 0, 0.32);
  heldShovel.add(sMidGrip);

  // Metal neck collar / ferrule
  const sCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.029, 0.16, 12), steelMat);
  sCollar.rotation.x = Math.PI / 2;
  sCollar.position.set(0, 0, 0.9);
  sCollar.castShadow = true;
  heldShovel.add(sCollar);

  // Sculpted concave forged steel scoop blade with raised side walls
  const scoopGroup = new THREE.Group();
  scoopGroup.position.set(0, -0.02, 0.96);
  scoopGroup.rotation.x = -0.18;

  const scoopShape = new THREE.Shape();
  scoopShape.moveTo(-0.12, 0);
  scoopShape.lineTo(0.12, 0);
  scoopShape.lineTo(0.105, 0.25);
  scoopShape.quadraticCurveTo(0, 0.34, -0.105, 0.25);
  scoopShape.closePath();
  const scoopGeo = new THREE.ExtrudeGeometry(scoopShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const sBlade = new THREE.Mesh(scoopGeo, steelMat);
  sBlade.rotation.x = Math.PI / 2;
  sBlade.castShadow = true;
  sBlade.receiveShadow = true;
  scoopGroup.add(sBlade);

  // Raised lip flanges on left/right sides of shovel scoop so it holds sand
  for (const side of [-1, 1]) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.042, 0.21), steelMat);
    lip.position.set(side * 0.112, 0.018, 0.11);
    lip.rotation.z = side * -0.25;
    scoopGroup.add(lip);
  }
  const backLip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.044, 0.018), steelMat);
  backLip.position.set(0, 0.019, 0.005);
  scoopGroup.add(backLip);

  // Dynamic golden sand heap nestled cleanly inside the shovel scoop
  const shovelSandHeap = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 12),
    new THREE.MeshStandardMaterial({
      map: textures.sand,
      bumpMap: textures.sandBump,
      bumpScale: 0.02,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  shovelSandHeap.scale.set(0.95, 0.48, 1.15);
  shovelSandHeap.position.set(0, 0.032, 0.14);
  shovelSandHeap.castShadow = true;
  scoopGroup.add(shovelSandHeap);

  const shovelBladeTip = new THREE.Object3D();
  shovelBladeTip.position.set(0, 0.03, 0.29);
  scoopGroup.add(shovelBladeTip);

  heldShovel.add(scoopGroup);

  // Exact IK handle anchor points for Left Hand (D-grip) and Right Hand (Mid-shaft collar)
  const shovelGripRear = new THREE.Object3D();
  shovelGripRear.position.set(0, 0, -0.115);
  const shovelGripFront = new THREE.Object3D();
  shovelGripFront.position.set(0, 0, 0.32);
  heldShovel.add(shovelGripRear, shovelGripFront);

  heldShovel.visible = false;
  root.add(heldShovel);

  // Interviewer Tablet with Amber "P" Logo
  const tablet = new THREE.Group();
  const tabBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.026), makeMat('#1e293b', 0.35, 0.25));
  tablet.add(tabBody);
  const tabScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.26),
    new THREE.MeshBasicMaterial({ map: textures.patternifyLogo }),
  );
  tabScreen.position.z = 0.014;
  tablet.add(tabScreen);
  const tabBack = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.14),
    new THREE.MeshBasicMaterial({ map: textures.patternifyBadge, transparent: true }),
  );
  tabBack.rotation.y = Math.PI;
  tabBack.position.z = -0.014;
  tablet.add(tabBack);
  tablet.position.set(0, 0.02, 0.08);
  tablet.rotation.x = -0.32;
  tablet.visible = false;
  armL.hand.add(tablet);

  // Student Books Stack (Blue Hoodie Student)
  const books = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.055), makeMat('#14532d', 0.76, 0.02, { envMapIntensity: 0.28 }));
  b1.position.set(0, 0, 0);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.048), makeMat('#785334', 0.8, 0.02, { envMapIntensity: 0.28 }));
  b2.position.set(0.01, -0.01, 0.055);
  books.add(b1, b2);
  books.position.set(0.06, 0.04, 0.09);
  books.rotation.z = 0.16;
  books.visible = false;
  armL.hand.add(books);

  // Blue Notebook (Purple Hoodie Student)
  const notebook = new THREE.Group();
  const nb = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.27, 0.036), makeMat('#1e3a8a', 0.7, 0.04, { envMapIntensity: 0.3 }));
  notebook.add(nb);
  const nbPages = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.255, 0.024), makeMat('#cbd5e1', 0.88, 0.0, { envMapIntensity: 0.2 }));
  nbPages.position.x = 0.012;
  notebook.add(nbPages);
  notebook.position.set(0.05, 0.04, 0.09);
  notebook.rotation.z = -0.12;
  notebook.visible = false;
  armL.hand.add(notebook);

  // === LEGS (Left & Right) ===
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, -0.05, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.15, 8, 12), pantsMat);
    thigh.position.y = -0.11;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.23;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.15, 8, 12), pantsMat);
    shin.position.y = -0.11;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.y = -0.22;
    knee.add(ankle);

    // Sculpted rounded boot/sneaker sitting flush on y = 0 at rest
    const footBody = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.095, 0.24), shoeMat);
    footBody.position.set(0, -0.01, 0.055);
    footBody.castShadow = true;
    footBody.receiveShadow = true;
    ankle.add(footBody);

    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), shoeMat);
    toe.scale.set(1.0, 0.62, 1.0);
    toe.position.set(0, -0.012, 0.165);
    ankle.add(toe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.164, 0.024, 0.265), soleMat);
    sole.position.set(0, -0.05, 0.062);
    ankle.add(sole);

    return { hip, knee, ankle };
  };

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Invisible raycast proxy cylinder on Layer 1 for crisp, fast click selection
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.85, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.92;
  hitProxy.layers.set(1);
  hitProxy.userData.characterId = config.id;
  root.add(hitProxy);

  const rig: CharacterRig = {
    config: { ...config },
    root,
    joints: {
      pelvis,
      spine,
      head,
      eyebrowL,
      eyebrowR,
      eyeL,
      eyeR,
      shoulderL: armL.shoulder,
      elbowL: armL.elbow,
      handL: armL.hand,
      shoulderR: armR.shoulder,
      elbowR: armR.elbow,
      handR: armR.hand,
      hipL: legL.hip,
      kneeL: legL.knee,
      ankleL: legL.ankle,
      hipR: legR.hip,
      kneeR: legR.knee,
      ankleR: legR.ankle,
    },
    hitProxy,
    contactShadow,
    ideaBulb,
    props: {
      brickOrange,
      brickBlue,
      carryBrickGroup,
      carryGripL,
      carryGripR,
      buildBrick,
      buildBrickGrip,
      trowel,
      trowelGrip,
      trowelMortar,
      trowelBladeTip,
      heldShovel,
      shovelGripRear,
      shovelGripFront,
      shovelSandHeap,
      shovelBladeTip,
      tablet,
      books,
      notebook,
    },
    basePelvisY,
    animTime: Math.random() * 6,
    patrolPhase: Math.random() * Math.PI * 2,
    sandEmitAccum: 0,
    mortarEmitAccum: 0,
    selectionRing,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    },
  };

  applyDefaultPropVisibility(rig, config.handProp);
  return rig;
}

export function applyDefaultPropVisibility(rig: CharacterRig, prop: HandProp) {
  rig.props.brickOrange.visible = prop === 'brick-orange';
  rig.props.brickBlue.visible = prop === 'brick-blue';
  rig.props.trowel.visible = prop === 'trowel';
  rig.props.heldShovel.visible = prop === 'shovel';
  rig.props.tablet.visible = prop === 'tablet';
  rig.props.books.visible = prop === 'books';
  rig.props.notebook.visible = prop === 'notebook';
  rig.props.carryBrickGroup.visible = false;
  rig.props.buildBrick.visible = false;
}
