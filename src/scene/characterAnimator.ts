import * as THREE from 'three';
import { WorkAction } from '../types/character';
import {
  CharacterRig,
  FOREARM_LEN,
  UPPER_ARM_LEN,
} from './characterEngine';

const damp = THREE.MathUtils.damp;

// Pre-allocated scratch math objects (zero GC in render loop!)
const _down = new THREE.Vector3(0, -1, 0);
const _invParentMat = new THREE.Matrix4();
const _targetLocal = new THREE.Vector3();
const _poleLocal = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _tDir = new THREE.Vector3();
const _bendPlane = new THREE.Vector3();
const _upperDir = new THREE.Vector3();
const _yAxis = new THREE.Vector3();
const _zAxis = new THREE.Vector3();
const _xAxis = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _goalQuat = new THREE.Quaternion();
const _worldPosA = new THREE.Vector3();
const _worldPosB = new THREE.Vector3();
const _worldPole = new THREE.Vector3();
const _spineInv = new THREE.Matrix4();
const _handInSpine = new THREE.Vector3();
const _eulerScratch = new THREE.Euler();
const _quatScratch = new THREE.Quaternion();
const _rootInv = new THREE.Matrix4();
const _propWorldPos = new THREE.Vector3();
const _propLocalPos = new THREE.Vector3();
const _propWorldQuat = new THREE.Quaternion();
const _rootWorldQuat = new THREE.Quaternion();

function setJoint(
  obj: THREE.Object3D,
  rx: number,
  ry: number,
  rz: number,
  dt: number,
  lambda = 10,
) {
  _eulerScratch.set(rx, ry, rz, 'XYZ');
  _quatScratch.setFromEuler(_eulerScratch);
  const alpha = dt <= 0 ? 1 : 1 - Math.exp(-lambda * dt);
  obj.quaternion.slerp(_quatScratch, alpha);
}

/**
 * Analytic 2-bone Inverse Kinematics solver for arm chains (shoulder -> elbow -> hand).
 * Uses quaternion basis alignment so arms bend naturally along a single elbow hinge
 * with zero gimbal lock and exact world-space grip locking.
 */
function solveArmIK(
  shoulder: THREE.Group,
  elbow: THREE.Group,
  targetWorld: THREE.Vector3,
  poleWorldDir: THREE.Vector3,
  L1 = UPPER_ARM_LEN,
  L2 = FOREARM_LEN,
  blend = 1.0,
) {
  const parent = shoulder.parent;
  if (!parent) return;

  parent.updateWorldMatrix(true, false);
  _invParentMat.copy(parent.matrixWorld).invert();

  // Convert target & pole direction into shoulder's parent (spine) local space
  _targetLocal.copy(targetWorld).applyMatrix4(_invParentMat);
  _poleLocal.copy(poleWorldDir).transformDirection(_invParentMat).normalize();

  _toTarget.subVectors(_targetLocal, shoulder.position);
  let dist = _toTarget.length();
  const maxReach = L1 + L2 - 0.006;
  const minReach = Math.abs(L1 - L2) + 0.05;
  dist = THREE.MathUtils.clamp(dist, minReach, maxReach);

  if (dist < 1e-4) {
    _tDir.copy(_down);
  } else {
    _tDir.copy(_toTarget).normalize();
  }

  // Law of cosines for exact shoulder & elbow flexion angles
  const cosShoulder = THREE.MathUtils.clamp(
    (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
    -1,
    1,
  );
  const shoulderAngle = Math.acos(cosShoulder);

  const cosElbow = THREE.MathUtils.clamp(
    (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2),
    -1,
    1,
  );
  const elbowBend = Math.PI - Math.acos(cosElbow); // 0 = straight, >0 = bent forward

  // Project pole direction orthogonal to target direction
  _bendPlane.copy(_poleLocal).addScaledVector(_tDir, -_poleLocal.dot(_tDir));
  if (_bendPlane.lengthSq() < 1e-5) {
    _bendPlane.set(1, 0, 0).addScaledVector(_tDir, -_tDir.x);
    if (_bendPlane.lengthSq() < 1e-5) _bendPlane.set(0, 0, 1);
  }
  _bendPlane.normalize();

  // Upper arm direction tilts from target toward pole vector
  _upperDir
    .copy(_tDir)
    .multiplyScalar(Math.cos(shoulderAngle))
    .addScaledVector(_bendPlane, Math.sin(shoulderAngle))
    .normalize();

  // Local -Y points down upperDir, so local +Y is -upperDir
  _yAxis.copy(_upperDir).negate();

  // Local +Z is the direction elbow bends toward (pointing back from upperDir toward tDir)
  _zAxis.copy(_tDir).addScaledVector(_upperDir, -_tDir.dot(_upperDir));
  if (_zAxis.lengthSq() < 1e-5) {
    _zAxis.copy(_bendPlane).negate();
  } else {
    _zAxis.normalize();
  }

  // Right-handed X axis
  _xAxis.crossVectors(_yAxis, _zAxis).normalize();
  _zAxis.crossVectors(_xAxis, _yAxis).normalize();

  _basis.makeBasis(_xAxis, _yAxis, _zAxis);
  _goalQuat.setFromRotationMatrix(_basis);

  if (blend >= 0.999) {
    shoulder.quaternion.copy(_goalQuat);
    elbow.rotation.set(-elbowBend, 0, 0);
  } else {
    shoulder.quaternion.slerp(_goalQuat, blend);
    elbow.rotation.x = THREE.MathUtils.lerp(elbow.rotation.x, -elbowBend, blend);
    elbow.rotation.y = THREE.MathUtils.lerp(elbow.rotation.y, 0, blend);
    elbow.rotation.z = THREE.MathUtils.lerp(elbow.rotation.z, 0, blend);
  }
}

/**
 * Helper to convert a spine-local target & pole direction directly into world space
 * and solve IK on left or right arm.
 */
function solveArmIKInSpineSpace(
  rig: CharacterRig,
  side: 'L' | 'R',
  targetInSpine: [number, number, number],
  poleInSpine: [number, number, number],
  blend = 1.0,
) {
  const spine = rig.joints.spine;
  spine.updateWorldMatrix(true, false);
  _worldPosA.set(targetInSpine[0], targetInSpine[1], targetInSpine[2]).applyMatrix4(spine.matrixWorld);
  _worldPole.set(poleInSpine[0], poleInSpine[1], poleInSpine[2]).transformDirection(spine.matrixWorld).normalize();
  if (side === 'L') {
    solveArmIK(rig.joints.shoulderL, rig.joints.elbowL, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, blend);
  } else {
    solveArmIK(rig.joints.shoulderR, rig.joints.elbowR, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, blend);
  }
}

/**
 * Safety net preventing FK arms/hands from ever clipping inside the torso,
 * tool belt pouches, or head sphere.
 */
function enforceArmBodyClearance(rig: CharacterRig, side: 'L' | 'R') {
  const j = rig.joints;
  const shoulder = side === 'L' ? j.shoulderL : j.shoulderR;
  const hand = side === 'L' ? j.handL : j.handR;
  const sSign = side === 'L' ? -1 : 1;

  j.spine.updateWorldMatrix(true, true);
  _spineInv.copy(j.spine.matrixWorld).invert();
  hand.getWorldPosition(_worldPosA);
  _handInSpine.copy(_worldPosA).applyMatrix4(_spineInv);

  const beltExtra = rig.config.hasToolBelt ? 0.055 : 0.0;
  // Check torso + tool belt ellipsoid clearance
  if (_handInSpine.y < 0.48 && _handInSpine.y > -0.18 && Math.abs(_handInSpine.z) < 0.24) {
    const minAbsX = 0.305 + beltExtra;
    if (Math.abs(_handInSpine.x) < minAbsX) {
      const pushOut = (minAbsX - Math.abs(_handInSpine.x)) * 2.1;
      _eulerScratch.set(0, 0, sSign * pushOut);
      _quatScratch.setFromEuler(_eulerScratch);
      shoulder.quaternion.premultiply(_quatScratch);
    }
  }

  // Check head sphere clearance (center at spine-local (0, 0.80, 0), radius 0.39)
  const hx = _handInSpine.x;
  const hy = _handInSpine.y - 0.8;
  const hz = _handInSpine.z;
  const hDist = Math.hypot(hx, hy, hz);
  if (hDist < 0.42) {
    const pushOut = (0.44 - hDist) * 2.0;
    _eulerScratch.set(0, 0, sSign * pushOut);
    _quatScratch.setFromEuler(_eulerScratch);
    shoulder.quaternion.premultiply(_quatScratch);
  }
}

/**
 * Syncs held material prop visibility to match the character's active work action.
 */
export function syncPropsForAction(rig: CharacterRig, action: WorkAction) {
  const { props, config } = rig;
  const isBrickWorker =
    config.outfit === 'worker' ||
    config.handProp === 'brick-orange' ||
    config.handProp === 'brick-blue';
  const prefersBlue =
    config.primaryColor.toUpperCase() === '#2563EB' || config.handProp === 'brick-blue';

  props.brickOrange.visible = false;
  props.brickBlue.visible = false;
  props.carryBrickGroup.visible = false;
  props.buildBrick.visible = false;
  props.trowel.visible = false;
  props.heldShovel.visible = false;
  props.tablet.visible = false;
  props.books.visible = false;
  props.notebook.visible = false;

  if (action === 'build') {
    props.trowel.visible = true;
    props.buildBrick.visible = true;
  } else if (action === 'shovel') {
    props.heldShovel.visible = true;
  } else if (action === 'carry' || action === 'lift') {
    props.carryBrickGroup.visible = true;
  } else if (action === 'handoff') {
    if (prefersBlue) props.brickBlue.visible = true;
    else props.brickOrange.visible = true;
  } else if (action === 'wheelbarrow') {
    // Both hands locked to wheelbarrow rubber handles via IK
  } else if (action === 'present') {
    if (config.handProp === 'tablet' || config.outfit === 'interviewer') {
      props.tablet.visible = true;
    } else if (config.handProp === 'notebook') {
      props.notebook.visible = true;
    } else if (config.handProp === 'books') {
      props.books.visible = true;
    }
  } else {
    if (config.handProp === 'books') props.books.visible = true;
    else if (config.handProp === 'notebook') props.notebook.visible = true;
    else if (config.handProp === 'tablet') props.tablet.visible = true;
    else if (config.handProp === 'brick-orange' && action !== 'sit') props.brickOrange.visible = true;
    else if (config.handProp === 'brick-blue' && action !== 'sit') props.brickBlue.visible = true;
    else if (config.handProp === 'trowel' && isBrickWorker && action === 'idle') props.trowel.visible = true;
  }
}

export interface ParticleEmitterCallbacks {
  emitSand?: (origin: THREE.Vector3, velocity: THREE.Vector3, count: number) => void;
  emitMortar?: (origin: THREE.Vector3, count: number) => void;
}

export interface AnimateOptions {
  dt: number;
  isTurntable: boolean;
  isSelected: boolean;
  wheelbarrow?: THREE.Group | null;
  wheelbarrowWheel?: THREE.Object3D | null;
  wheelbarrowGripL?: THREE.Object3D | null;
  wheelbarrowGripR?: THREE.Object3D | null;
  wallMortarBed?: THREE.Mesh | null;
  particles?: ParticleEmitterCallbacks;
  activeStation?: {
    x: number;
    z: number;
    yaw: number;
    sitSeatY?: number;
  };
}

export function updateCharacterAnimation(rig: CharacterRig, opts: AnimateOptions) {
  const { dt, isTurntable } = opts;
  const t = (rig.animTime += dt);
  const action = rig.config.action;
  const j = rig.joints;

  // Natural outward clearance for hips & leather tool pouches!
  // IMPORTANT: Left arm (x=-0.325) abducts outward with NEGATIVE Z.
  //            Right arm (x=+0.325) abducts outward with POSITIVE Z.
  const hipClear = rig.config.hasToolBelt ? 0.28 : 0.19;

  // Natural eye blinking
  const blinkCycle = (t + rig.config.id.length * 0.7) % 4.1;
  const blinkScaleY = blinkCycle > 3.92 && blinkCycle < 4.05 ? 0.12 : 1.0;
  j.eyeL.scale.y = damp(j.eyeL.scale.y, blinkScaleY, 24, dt);
  j.eyeR.scale.y = damp(j.eyeR.scale.y, blinkScaleY, 24, dt);

  // Floating idea lightbulb in 'think'
  const showBulb = action === 'think';
  rig.ideaBulb.visible = showBulb;
  if (showBulb) {
    rig.ideaBulb.position.y = 0.54 + Math.sin(t * 3.2) * 0.04;
    rig.ideaBulb.rotation.y = Math.sin(t * 1.4) * 0.28;
  }

  // First update root position & orientation cleanly so IK targets use current world matrices
  updateWorldLocomotion(rig, opts, t, dt, isTurntable);

  let pelvisY = rig.basePelvisY;
  let pelvisRx = 0;
  let pelvisRz = 0;
  let browTilt = 0;
  let browY = 0.112;
  const ikBlend = dt <= 0 ? 1 : 1 - Math.exp(-14 * dt);

  switch (action) {
    case 'idle': {
      const breath = Math.sin(t * 2.0);
      const sway = Math.sin(t * 0.85);
      pelvisY = rig.basePelvisY + breath * 0.012;
      setJoint(j.spine, 0.02 + breath * 0.016, sway * 0.04, sway * 0.014, dt, 8);
      setJoint(j.head, -0.02 + Math.sin(t * 1.1) * 0.035, Math.sin(t * 0.65) * 0.11, Math.sin(t * 0.75) * 0.025, dt, 8);

      setJoint(j.hipL, 0, 0, -0.03, dt, 8);
      setJoint(j.kneeL, 0.02, 0, 0, dt, 8);
      setJoint(j.ankleL, -0.02, 0, 0, dt, 8);
      setJoint(j.hipR, 0, 0, 0.03, dt, 8);
      setJoint(j.kneeR, 0.02, 0, 0, dt, 8);
      setJoint(j.ankleR, -0.02, 0, 0, dt, 8);

      rig.root.updateMatrixWorld(true);

      if (rig.config.outfit === 'worker') {
        // Confident crossed-arms hero pose solved strictly in front of chest (ZERO chest clipping!)
        solveArmIKInSpineSpace(rig, 'L', [0.13, 0.22 + breath * 0.01, 0.34], [-0.95, -0.25, 0.25], ikBlend);
        solveArmIKInSpineSpace(rig, 'R', [-0.13, 0.26 + breath * 0.01, 0.39], [0.95, -0.25, 0.25], ikBlend);
      } else if (rig.config.handProp === 'books' || rig.config.handProp === 'notebook') {
        // Cradling book/notebook clearly in front of chest, right arm relaxed outside hip
        solveArmIKInSpineSpace(rig, 'L', [-0.12, 0.21 + breath * 0.01, 0.34], [-0.9, -0.35, 0.1], ikBlend);
        setJoint(j.shoulderR, 0.03 - breath * 0.02, 0, hipClear, dt, 8);
        setJoint(j.elbowR, -0.18, 0, 0, dt, 8);
        enforceArmBodyClearance(rig, 'R');
      } else {
        // Natural standing relaxed arms strictly OUTSIDE hips/pouches (fixed Z signs!)
        setJoint(j.shoulderL, 0.02 + breath * 0.02, 0, -hipClear, dt, 8);
        setJoint(j.elbowL, -0.16, 0, 0, dt, 8);
        setJoint(j.shoulderR, 0.02 - breath * 0.02, 0, hipClear, dt, 8);
        setJoint(j.elbowR, -0.16, 0, 0, dt, 8);
        enforceArmBodyClearance(rig, 'L');
        enforceArmBodyClearance(rig, 'R');
      }

      // If holding a trowel while idle, keep it neatly gripped & level in the right hand
      if (rig.props.trowel.visible) {
        rig.root.updateMatrixWorld(true);
        j.handR.getWorldPosition(_propWorldPos);
        _rootInv.copy(rig.root.matrixWorld).invert();
        _propLocalPos.copy(_propWorldPos).applyMatrix4(_rootInv);
        rig.props.trowel.position.copy(_propLocalPos);
        rig.props.trowel.rotation.set(0.18, 0.0, 0.0, 'YXZ');
        rig.props.trowelMortar.visible = false;
      }
      break;
    }

    case 'walk': {
      const freq = 5.2;
      const p = t * freq;
      const swing = Math.sin(p);
      const bob = Math.abs(Math.cos(p));
      pelvisY = rig.basePelvisY + bob * 0.052 - 0.02;
      pelvisRz = Math.cos(p) * 0.032;
      setJoint(j.spine, 0.07, -swing * 0.11, -Math.cos(p) * 0.025, dt, 12);
      setJoint(j.head, -0.04, swing * 0.05, 0, dt, 10);

      // Stride legs with crisp knee bend
      setJoint(j.hipL, -swing * 0.54, 0, -0.02, dt, 14);
      setJoint(j.kneeL, Math.max(0, swing) * 0.62 + 0.05, 0, 0, dt, 14);
      setJoint(j.ankleL, -Math.max(0, swing) * 0.22, 0, 0, dt, 14);

      setJoint(j.hipR, swing * 0.54, 0, 0.02, dt, 14);
      setJoint(j.kneeR, Math.max(0, -swing) * 0.62 + 0.05, 0, 0, dt, 14);
      setJoint(j.ankleR, -Math.max(0, -swing) * 0.22, 0, 0, dt, 14);

      rig.root.updateMatrixWorld(true);

      // Arms swing naturally OUTSIDE hips & tool pouches (fixed outward Z signs!)
      if (rig.config.handProp === 'books' || rig.config.handProp === 'notebook') {
        solveArmIKInSpineSpace(rig, 'L', [-0.14, 0.21 + bob * 0.015, 0.34], [-0.9, -0.35, 0.05], ikBlend);
      } else {
        setJoint(j.shoulderL, swing * 0.52, 0, -hipClear - 0.04, dt, 12);
        setJoint(j.elbowL, -0.22 - Math.max(0, -swing) * 0.42, 0, 0, dt, 12);
        enforceArmBodyClearance(rig, 'L');
      }
      setJoint(j.shoulderR, -swing * 0.52, 0, hipClear + 0.04, dt, 12);
      setJoint(j.elbowR, -0.22 - Math.max(0, swing) * 0.42, 0, 0, dt, 12);
      enforceArmBodyClearance(rig, 'R');
      break;
    }

    case 'carry': {
      const freq = 4.6;
      const p = t * freq;
      const swing = Math.sin(p);
      const bob = Math.abs(Math.cos(p));
      pelvisY = rig.basePelvisY + bob * 0.04 - 0.03;
      setJoint(j.spine, 0.11, -swing * 0.06, Math.cos(p) * 0.025, dt, 10);
      setJoint(j.head, -0.07, swing * 0.04, 0, dt, 10);

      setJoint(j.hipL, -swing * 0.42, 0, -0.03, dt, 12);
      setJoint(j.kneeL, Math.max(0, swing) * 0.5 + 0.08, 0, 0, dt, 12);
      setJoint(j.ankleL, -Math.max(0, swing) * 0.18, 0, 0, dt, 12);

      setJoint(j.hipR, swing * 0.42, 0, 0.03, dt, 12);
      setJoint(j.kneeR, Math.max(0, -swing) * 0.5 + 0.08, 0, 0, dt, 12);
      setJoint(j.ankleR, -Math.max(0, -swing) * 0.18, 0, 0, dt, 12);

      // Brick stack moves slightly with gait, BOTH hands lock directly onto left & right brick faces!
      rig.props.carryBrickGroup.position.set(0, 0.21 + bob * 0.014, 0.41);
      rig.root.updateMatrixWorld(true);
      rig.props.carryGripL.getWorldPosition(_worldPosA);
      rig.props.carryGripR.getWorldPosition(_worldPosB);
      _worldPole.set(-0.9, -0.45, 0.05).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderL, j.elbowL, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, ikBlend);
      _worldPole.set(0.9, -0.45, 0.05).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderR, j.elbowR, _worldPosB, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, ikBlend);
      break;
    }

    case 'lift': {
      const cycle = (Math.sin(t * 2.1) + 1) * 0.5;
      const smooth = cycle * cycle * (3 - 2 * cycle);
      pelvisY = rig.basePelvisY - (1 - smooth) * 0.16;
      setJoint(j.spine, (1 - smooth) * 0.34 - smooth * 0.06, 0, 0, dt, 10);
      setJoint(j.head, -(1 - smooth) * 0.22 + smooth * 0.05, 0, 0, dt, 10);

      const kneeBend = (1 - smooth) * 0.65;
      setJoint(j.hipL, -kneeBend * 0.6, 0, -0.05, dt, 10);
      setJoint(j.kneeL, kneeBend, 0, 0, dt, 10);
      setJoint(j.ankleL, -kneeBend * 0.38, 0, 0, dt, 10);
      setJoint(j.hipR, -kneeBend * 0.6, 0, 0.05, dt, 10);
      setJoint(j.kneeR, kneeBend, 0, 0, dt, 10);
      setJoint(j.ankleR, -kneeBend * 0.38, 0, 0, dt, 10);

      // Brick rises from low squat up clearly in front of chest (never enters chin/face!)
      rig.props.carryBrickGroup.position.set(
        0,
        THREE.MathUtils.lerp(0.06, 0.42, smooth),
        THREE.MathUtils.lerp(0.42, 0.43, smooth),
      );
      rig.root.updateMatrixWorld(true);
      rig.props.carryGripL.getWorldPosition(_worldPosA);
      rig.props.carryGripR.getWorldPosition(_worldPosB);
      _worldPole.set(-0.9, -0.4, 0.0).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderL, j.elbowL, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, ikBlend);
      _worldPole.set(0.9, -0.4, 0.0).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderR, j.elbowR, _worldPosB, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, ikBlend);
      browTilt = 0.14 * (1 - smooth);
      break;
    }

    case 'wheelbarrow': {
      const freq = 5.0;
      const p = t * freq;
      const swing = Math.sin(p);
      const bob = Math.abs(Math.cos(p));
      pelvisY = rig.basePelvisY + bob * 0.03 - 0.02;
      setJoint(j.spine, 0.24, -swing * 0.03, 0, dt, 10);
      setJoint(j.head, -0.18, 0, 0, dt, 10);

      setJoint(j.hipL, -swing * 0.42, 0, -0.03, dt, 14);
      setJoint(j.kneeL, Math.max(0, swing) * 0.52 + 0.06, 0, 0, dt, 14);
      setJoint(j.ankleL, -Math.max(0, swing) * 0.18, 0, 0, dt, 14);

      setJoint(j.hipR, swing * 0.42, 0, 0.03, dt, 14);
      setJoint(j.kneeR, Math.max(0, -swing) * 0.52 + 0.06, 0, 0, dt, 14);
      setJoint(j.ankleR, -Math.max(0, -swing) * 0.18, 0, 0, dt, 14);

      // Lock BOTH hands directly onto the exact rubber handles of the wheelbarrow!
      rig.root.updateMatrixWorld(true);
      if (opts.wheelbarrowGripL && opts.wheelbarrowGripR) {
        opts.wheelbarrowGripL.getWorldPosition(_worldPosA);
        opts.wheelbarrowGripR.getWorldPosition(_worldPosB);
        _worldPole.set(-0.75, -0.65, -0.1).transformDirection(j.spine.matrixWorld).normalize();
        solveArmIK(j.shoulderL, j.elbowL, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, ikBlend);
        _worldPole.set(0.75, -0.65, -0.1).transformDirection(j.spine.matrixWorld).normalize();
        solveArmIK(j.shoulderR, j.elbowR, _worldPosB, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, ikBlend);
      } else {
        solveArmIKInSpineSpace(rig, 'L', [-0.26, 0.12, 0.42], [-0.8, -0.6, 0], ikBlend);
        solveArmIKInSpineSpace(rig, 'R', [0.26, 0.12, 0.42], [0.8, -0.6, 0], ikBlend);
      }
      break;
    }

    case 'build': {
      // === REALISTIC 6-PHASE STRAIGHT BRICKLAYING MASONRY ===
      // Worker stands centered behind missing notch c=4 (world x=-1.64, z=-1.68, facing wall +Z).
      // Both buildBrick (exact wall size 0.36x0.14x0.29) and trowel are root-mounted so they
      // stay 100% STRAIGHT, LEVEL, and SQUARE with wall courses at every frame — zero hand waving!
      const cycle = (t * 0.24) % 1.0;

      // Default world coordinates aligned exactly with brickWall notch geometry:
      // Row r=5 top surface: y = 1.07
      // Active notch c=4 center: world (-1.64, 1.156, -1.25)
      // Mortar supply mound c=5 center: world (-1.28, 1.088, -1.25)
      // Ready waiting brick on solid row r=6 (c=3): world (-2.03, 1.296, -1.25)
      let brickWX = -2.03;
      let brickWY = 1.296;
      let brickWZ = -1.25;
      let brickYaw = 0.0;

      let trowelTipWX = -1.28;
      let trowelTipWY = 1.11;
      let trowelTipWZ = -1.25;
      let trowelYaw = 0.0;
      let trowelPitch = 0.06;
      let trowelRoll = 0.0;

      let mortarOnTrowel = 0.0;
      let bedFill = 0.04;
      let spineLean = 0.22;
      let spineTwist = 0.0;
      let headYaw = 0.0;
      let headPitch = 0.06;
      let crouch = 0.02;

      if (cycle < 0.12) {
        // Phase 1: Dip flat steel trowel into fresh mortar mound (c=5)
        const u = smoothstep(cycle / 0.12);
        trowelTipWX = THREE.MathUtils.lerp(-1.32, -1.28, u);
        trowelTipWY = THREE.MathUtils.lerp(1.22, 1.105, u);
        trowelTipWZ = -1.25;
        trowelPitch = THREE.MathUtils.lerp(0.18, 0.06, u);
        trowelYaw = THREE.MathUtils.lerp(-0.45, -0.35, u);
        mortarOnTrowel = u;
        bedFill = 0.04;
        spineLean = THREE.MathUtils.lerp(0.18, 0.25, u);
        spineTwist = -0.06 * u;
        headYaw = -0.18;
      } else if (cycle < 0.30) {
        // Phase 2: Spread mortar strip flat & level across missing notch c=4
        const u = smoothstep((cycle - 0.12) / 0.18);
        trowelTipWX = THREE.MathUtils.lerp(-1.46, -1.80, u);
        trowelTipWY = 1.095 + Math.sin(u * Math.PI) * 0.012;
        trowelTipWZ = -1.25;
        trowelPitch = 0.04;
        trowelYaw = THREE.MathUtils.lerp(-0.55, -0.95, u);
        trowelRoll = Math.sin(u * Math.PI) * 0.1;
        mortarOnTrowel = THREE.MathUtils.lerp(1.0, 0.06, u);
        bedFill = THREE.MathUtils.lerp(0.05, 1.0, u);
        spineLean = 0.25;
        spineTwist = THREE.MathUtils.lerp(-0.06, 0.18, u);
        headYaw = THREE.MathUtils.lerp(-0.14, 0.14, u);

        if (opts.particles?.emitMortar && dt > 0) {
          rig.mortarEmitAccum += dt;
          if (rig.mortarEmitAccum > 0.09) {
            rig.mortarEmitAccum = 0;
            _worldPosB.set(trowelTipWX, 1.08, -1.25);
            opts.particles.emitMortar(_worldPosB, 2);
          }
        }
      } else if (cycle < 0.46) {
        // Phase 3: Lift ready brick straight & level off c=3 and move squarely over c=4 mortar bed
        const u = smoothstep((cycle - 0.30) / 0.16);
        const liftArc = Math.sin(u * Math.PI) * 0.075;
        brickWX = THREE.MathUtils.lerp(-2.03, -1.64, u);
        brickWY = THREE.MathUtils.lerp(1.296, 1.275, u) + liftArc;
        brickWZ = -1.25;

        // Pull flat trowel cleanly aside out of brick's path
        trowelTipWX = THREE.MathUtils.lerp(-1.80, -1.32, u);
        trowelTipWY = THREE.MathUtils.lerp(1.14, 1.24, u);
        trowelTipWZ = THREE.MathUtils.lerp(-1.25, -1.32, u);
        trowelYaw = THREE.MathUtils.lerp(-0.95, -0.45, u);
        trowelPitch = 0.05;
        mortarOnTrowel = 0.0;
        bedFill = 1.0;
        spineLean = 0.24;
        spineTwist = THREE.MathUtils.lerp(0.18, 0.0, u);
        headYaw = THREE.MathUtils.lerp(0.18, 0.0, u);
      } else if (cycle < 0.60) {
        // Phase 4: Lower straight, level brick cleanly down onto fresh mortar bed
        const u = smoothstep((cycle - 0.46) / 0.14);
        brickWX = -1.64;
        brickWY = THREE.MathUtils.lerp(1.275, 1.168, u);
        brickWZ = -1.25;

        trowelTipWX = -1.32;
        trowelTipWY = 1.24;
        trowelTipWZ = -1.32;
        trowelYaw = -0.45;
        trowelPitch = 0.05;
        bedFill = 1.0;
        spineLean = THREE.MathUtils.lerp(0.24, 0.27, u);
        crouch = u * 0.04;

        // Puff subtle mortar dust when brick touches bed
        if (opts.particles?.emitMortar && dt > 0 && u > 0.78 && u < 0.96) {
          rig.mortarEmitAccum += dt;
          if (rig.mortarEmitAccum > 0.1) {
            rig.mortarEmitAccum = 0;
            _worldPosB.set(-1.64, 1.09, -1.38);
            opts.particles.emitMortar(_worldPosB, 3);
          }
        }
      } else if (cycle < 0.78) {
        // Phase 5: Left hand steadies brick while right hand taps it flush with 2 crisp trowel taps!
        const u = (cycle - 0.60) / 0.18;
        const tapWave = Math.abs(Math.sin(u * Math.PI * 2));
        brickWX = -1.64;
        // Brick settles final 12mm cleanly flush with row r=6 (y = 1.156)
        brickWY = THREE.MathUtils.lerp(1.168, 1.156, smoothstep(u));
        brickWZ = -1.25;

        trowelTipWX = -1.62;
        trowelTipWY = 1.242 + tapWave * 0.07;
        trowelTipWZ = -1.25;
        trowelPitch = 0.02;
        trowelYaw = -0.7;
        bedFill = 1.0;
        spineLean = 0.25;
        crouch = 0.04;
        headPitch = 0.12;
      } else if (cycle < 0.92) {
        // Phase 6: Scrape excess mortar cleanly flush along the brick's rear joint seam
        const u = smoothstep((cycle - 0.78) / 0.14);
        brickWX = -1.64;
        brickWY = 1.156;
        brickWZ = -1.25;

        trowelTipWX = THREE.MathUtils.lerp(-1.80, -1.46, u);
        trowelTipWY = 1.10;
        trowelTipWZ = -1.40;
        trowelPitch = 0.08;
        trowelRoll = 0.3;
        trowelYaw = -1.05;
        bedFill = 1.0;
        spineLean = 0.25;
        spineTwist = THREE.MathUtils.lerp(0.14, -0.06, u);
        headYaw = THREE.MathUtils.lerp(0.12, -0.08, u);
        crouch = 0.03;

        if (opts.particles?.emitMortar && dt > 0) {
          rig.mortarEmitAccum += dt;
          if (rig.mortarEmitAccum > 0.09) {
            rig.mortarEmitAccum = 0;
            _worldPosB.set(trowelTipWX, 1.09, -1.41);
            opts.particles.emitMortar(_worldPosB, 2);
          }
        }
      } else {
        // Inspection beat: brick rests dead straight & flush in the wall, worker relaxes cleanly
        const u = smoothstep((cycle - 0.92) / 0.08);
        brickWX = -1.64;
        brickWY = 1.156;
        brickWZ = -1.25;

        trowelTipWX = THREE.MathUtils.lerp(-1.46, -1.32, u);
        trowelTipWY = THREE.MathUtils.lerp(1.10, 1.22, u);
        trowelTipWZ = THREE.MathUtils.lerp(-1.40, -1.25, u);
        trowelPitch = THREE.MathUtils.lerp(0.08, 0.18, u);
        trowelYaw = THREE.MathUtils.lerp(-1.05, -0.45, u);
        bedFill = 1.0;
        spineLean = THREE.MathUtils.lerp(0.25, 0.18, u);
        crouch = THREE.MathUtils.lerp(0.03, 0.0, u);
      }

      pelvisY = rig.basePelvisY - crouch;
      setJoint(j.spine, spineLean, spineTwist, 0, dt, 10);
      setJoint(j.head, headPitch - spineLean * 0.35, headYaw, 0, dt, 10);

      // Grounded mason stance (feet square behind wall plinth)
      setJoint(j.hipL, -crouch * 2.0 - 0.06, 0, -0.07, dt, 10);
      setJoint(j.kneeL, crouch * 3.2 + 0.11, 0, 0, dt, 10);
      setJoint(j.ankleL, -crouch * 1.2 - 0.05, 0, 0, dt, 10);
      setJoint(j.hipR, -crouch * 2.0 + 0.04, 0, 0.07, dt, 10);
      setJoint(j.kneeR, crouch * 3.2 + 0.09, 0, 0, dt, 10);
      setJoint(j.ankleR, -crouch * 1.2 - 0.13, 0, 0, dt, 10);

      // Sync wall mortar bed growth right behind the moving trowel blade!
      if (!isTurntable && opts.wallMortarBed) {
        opts.wallMortarBed.visible = bedFill > 0.03;
        opts.wallMortarBed.scale.x = Math.max(0.02, bedFill);
        // Right edge stays anchored near x=0.735 as blade sweeps right -> left
        opts.wallMortarBed.position.x = 0.56 + (1 - bedFill) * 0.175;
      }

      rig.root.updateMatrixWorld(true);
      _rootInv.copy(rig.root.matrixWorld).invert();
      rig.root.getWorldQuaternion(_rootWorldQuat);

      if (!isTurntable) {
        // Place level, straight brick in exact world coordinates (transformed to rig.root local space)
        _propWorldPos.set(brickWX, brickWY, brickWZ);
        _propLocalPos.copy(_propWorldPos).applyMatrix4(_rootInv);
        rig.props.buildBrick.position.copy(_propLocalPos);
        _eulerScratch.set(0, brickYaw, 0, 'YXZ');
        _propWorldQuat.setFromEuler(_eulerScratch);
        rig.props.buildBrick.quaternion.copy(_rootWorldQuat).invert().multiply(_propWorldQuat);

        // Place flat, level trowel using its tip as the exact contact anchor on mortar/brick!
        // Local trowel blade tip sits at (0, -0.026, 0.29) — rotate offset to find handle origin
        _eulerScratch.set(trowelPitch, trowelYaw, trowelRoll, 'YXZ');
        _propWorldQuat.setFromEuler(_eulerScratch);
        _worldPosA.set(0, -0.026, 0.29).applyQuaternion(_propWorldQuat);
        _propWorldPos.set(
          trowelTipWX - _worldPosA.x,
          trowelTipWY - _worldPosA.y,
          trowelTipWZ - _worldPosA.z,
        );
        _propLocalPos.copy(_propWorldPos).applyMatrix4(_rootInv);
        rig.props.trowel.position.copy(_propLocalPos);
        rig.props.trowel.quaternion.copy(_rootWorldQuat).invert().multiply(_propWorldQuat);
      } else {
        // Clean turntable preview: straight, level brick + level sweeping trowel right in front
        const ttSlide = Math.sin(t * 2.2) * 0.08;
        const ttTap = Math.max(0, Math.sin(t * 4.4)) * 0.05;
        rig.props.buildBrick.position.set(-0.14, 0.90, 0.36);
        rig.props.buildBrick.rotation.set(0, 0, 0);
        rig.props.trowel.position.set(0.22 + ttSlide, 0.92 + ttTap, 0.22);
        rig.props.trowel.rotation.set(0.05, -0.1, 0, 'YXZ');
        mortarOnTrowel = 0.5 + 0.5 * Math.sin(t * 1.4);
      }

      // Scale mortar dab cleanly on top of flat steel blade
      if (mortarOnTrowel < 0.05) {
        rig.props.trowelMortar.visible = false;
      } else {
        rig.props.trowelMortar.visible = true;
        rig.props.trowelMortar.scale.set(
          1.18 * mortarOnTrowel,
          0.36 * mortarOnTrowel,
          1.35 * mortarOnTrowel,
        );
      }

      // Lock BOTH hands mathematically onto the straight brick grip & wooden trowel handle!
      rig.root.updateMatrixWorld(true);
      rig.props.buildBrickGrip.getWorldPosition(_worldPosA);
      _worldPole.set(-0.88, -0.45, -0.15).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderL, j.elbowL, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, 1.0);

      rig.props.trowelGrip.getWorldPosition(_worldPosB);
      _worldPole.set(0.88, -0.45, -0.15).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderR, j.elbowR, _worldPosB, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, 1.0);

      browTilt = 0.08;
      break;
    }

    case 'shovel': {
      // === REALISTIC 4-PHASE TWO-HANDED SHOVEL PHYSICS ===
      // 0.00–0.26: Drive blade into sand mound slope
      // 0.26–0.50: Scoop forward & fill golden sand heap inside curved steel blade
      // 0.50–0.74: Lift loaded shovel cleanly off mound & pivot slightly
      // 0.74–1.00: Tilt blade sideways/forward & pour real falling sand particles!
      const cycle = (t * 0.46) % 1.0;

      let shX = -0.06;
      let shY = 0.86;
      let shZ = 0.24;
      let pitch = 0.55; // +X tilts tip DOWN
      let yaw = -0.14;
      let roll = 0.0;
      let sandFill = 0.01;
      let torsoLean = 0.22;
      let torsoTwist = -0.14;
      let crouch = 0.06;

      if (cycle < 0.26) {
        // Phase 1: Reach & drive tip smoothly into sand mound slope
        const u = smoothstep(cycle / 0.26);
        shX = THREE.MathUtils.lerp(-0.12, -0.08, u);
        shY = THREE.MathUtils.lerp(0.85, 0.73, u);
        shZ = THREE.MathUtils.lerp(0.15, 0.22, u);
        pitch = THREE.MathUtils.lerp(0.28, 0.52, u);
        yaw = THREE.MathUtils.lerp(0.76, 0.68, u);
        sandFill = 0.01;
        torsoLean = THREE.MathUtils.lerp(0.16, 0.34, u);
        torsoTwist = THREE.MathUtils.lerp(-0.22, -0.34, u);
        crouch = THREE.MathUtils.lerp(0.03, 0.14, u);
      } else if (cycle < 0.5) {
        // Phase 2: Scoop upward — curved blade fills with golden sand!
        const u = smoothstep((cycle - 0.26) / 0.24);
        shX = THREE.MathUtils.lerp(-0.08, -0.12, u);
        shY = THREE.MathUtils.lerp(0.73, 0.81, u);
        shZ = THREE.MathUtils.lerp(0.22, 0.19, u);
        pitch = THREE.MathUtils.lerp(0.52, 0.04, u);
        yaw = THREE.MathUtils.lerp(0.68, 0.78, u);
        sandFill = THREE.MathUtils.lerp(0.05, 1.0, u);
        torsoLean = THREE.MathUtils.lerp(0.34, 0.22, u);
        torsoTwist = THREE.MathUtils.lerp(-0.34, -0.26, u);
        crouch = THREE.MathUtils.lerp(0.14, 0.07, u);
      } else if (cycle < 0.74) {
        // Phase 3: Lift loaded shovel cleanly & pivot over pile
        const u = smoothstep((cycle - 0.5) / 0.24);
        shX = THREE.MathUtils.lerp(-0.12, -0.08, u);
        shY = THREE.MathUtils.lerp(0.81, 0.94, u);
        shZ = THREE.MathUtils.lerp(0.19, 0.2, u);
        pitch = THREE.MathUtils.lerp(0.04, -0.05, u);
        yaw = THREE.MathUtils.lerp(0.78, 0.88, u);
        sandFill = 1.0;
        torsoLean = THREE.MathUtils.lerp(0.22, 0.1, u);
        torsoTwist = THREE.MathUtils.lerp(-0.26, -0.36, u);
        crouch = THREE.MathUtils.lerp(0.07, 0.0, u);
      } else {
        // Phase 4: Roll/tilt shovel blade to pour real falling sand grains back onto pile!
        const u = smoothstep((cycle - 0.74) / 0.26);
        const pourCurve = Math.sin(u * Math.PI);
        shX = THREE.MathUtils.lerp(-0.08, -0.12, u);
        shY = THREE.MathUtils.lerp(0.94, 0.85, u);
        shZ = THREE.MathUtils.lerp(0.2, 0.15, u);
        pitch = THREE.MathUtils.lerp(-0.05, 0.28, u);
        yaw = THREE.MathUtils.lerp(0.88, 0.76, u);
        roll = pourCurve * 0.62;
        sandFill = THREE.MathUtils.lerp(1.0, 0.01, Math.min(1, u * 1.25));
        torsoLean = THREE.MathUtils.lerp(0.1, 0.16, u);
        torsoTwist = THREE.MathUtils.lerp(-0.36, -0.22, u);
        crouch = THREE.MathUtils.lerp(0.0, 0.03, u);

        // Emit falling golden sand grain stream from exact blade tip!
        if (opts.particles?.emitSand && dt > 0 && u < 0.78) {
          rig.sandEmitAccum += dt;
          if (rig.sandEmitAccum > 0.045) {
            rig.sandEmitAccum = 0;
            rig.root.updateMatrixWorld(true);
            rig.props.shovelBladeTip.getWorldPosition(_worldPosA);
            _worldPosB.set(
              Math.sin(rig.root.rotation.y + 0.75) * 0.55 + (Math.random() - 0.5) * 0.3,
              0.3 + Math.random() * 0.35,
              Math.cos(rig.root.rotation.y + 0.75) * 0.55 + (Math.random() - 0.5) * 0.3,
            );
            opts.particles.emitSand(_worldPosA, _worldPosB, 3);
          }
        }
      }

      // Position shovel in character root-local coordinates (completely outside torso!)
      rig.props.heldShovel.position.set(shX, shY, shZ);
      rig.props.heldShovel.rotation.set(pitch, yaw, roll, 'YXZ');

      // Scale golden sand heap inside curved steel scoop blade
      if (sandFill < 0.03) {
        rig.props.shovelSandHeap.visible = false;
      } else {
        rig.props.shovelSandHeap.visible = true;
        rig.props.shovelSandHeap.scale.set(0.95 * sandFill, 0.48 * sandFill, 1.15 * sandFill);
      }

      pelvisY = rig.basePelvisY - crouch;
      setJoint(j.spine, torsoLean, torsoTwist, 0, dt, 10);
      setJoint(j.head, -torsoLean * 0.55, yaw - torsoTwist * 0.55 - 0.25, 0, dt, 10);

      // Grounded athletic stance (feet wide & knees slightly flexed)
      setJoint(j.hipL, -crouch * 2.2 - 0.08, 0, -0.09, dt, 10);
      setJoint(j.kneeL, crouch * 3.6 + 0.16, 0, 0, dt, 10);
      setJoint(j.ankleL, -crouch * 1.4 - 0.08, 0, 0, dt, 10);

      setJoint(j.hipR, -crouch * 1.8 + 0.06, 0, 0.09, dt, 10);
      setJoint(j.kneeR, crouch * 3.1 + 0.1, 0, 0, dt, 10);
      setJoint(j.ankleR, -crouch * 1.3 - 0.16, 0, 0, dt, 10);

      // Lock BOTH hands mathematically onto the shovel's exact D-handle & mid-shaft collar!
      rig.root.updateMatrixWorld(true);
      rig.props.shovelGripRear.getWorldPosition(_worldPosA);
      rig.props.shovelGripFront.getWorldPosition(_worldPosB);
      _worldPole.set(-0.92, -0.35, -0.05).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderL, j.elbowL, _worldPosA, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, 1.0);
      _worldPole.set(0.92, -0.35, -0.05).transformDirection(j.spine.matrixWorld).normalize();
      solveArmIK(j.shoulderR, j.elbowR, _worldPosB, _worldPole, UPPER_ARM_LEN, FOREARM_LEN, 1.0);
      browTilt = 0.08;
      break;
    }

    case 'sit': {
      const seatTopY = opts.activeStation?.sitSeatY ?? 0.26;
      // Rest thigh underside flush on top of block regardless of character scale
      pelvisY = seatTopY / rig.config.scale + 0.142 + Math.sin(t * 1.9) * 0.005;
      setJoint(j.spine, 0.05 + Math.sin(t * 1.9) * 0.015, Math.sin(t * 0.6) * 0.06, 0, dt, 8);
      setJoint(j.head, 0.03, Math.sin(t * 0.65) * 0.13, Math.sin(t * 0.45) * 0.03, dt, 8);

      // Seated bent legs with feet planted flat in front of the concrete block
      const footTap = Math.max(0, Math.sin(t * 2.8)) * 0.055;
      setJoint(j.hipL, -1.34, 0, -0.06, dt, 10);
      setJoint(j.kneeL, 1.34, 0, 0, dt, 10);
      setJoint(j.ankleL, 0.0, 0, 0, dt, 10);
      setJoint(j.hipR, -1.34, 0, 0.06, dt, 10);
      setJoint(j.kneeR, 1.34, 0, 0, dt, 10);
      setJoint(j.ankleR, -footTap, 0, 0, dt, 10);

      rig.root.updateMatrixWorld(true);
      // Hands resting cleanly ABOVE thighs/knees via IK (zero thigh penetration!)
      solveArmIKInSpineSpace(rig, 'L', [-0.18, 0.11, 0.3], [-0.95, -0.2, 0], ikBlend);
      solveArmIKInSpineSpace(rig, 'R', [0.18, 0.11, 0.3], [0.95, -0.2, 0], ikBlend);
      break;
    }

    case 'think': {
      const sway = Math.sin(t * 1.1);
      pelvisY = rig.basePelvisY + Math.sin(t * 1.9) * 0.01;
      setJoint(j.spine, 0.03, sway * 0.05, -0.03, dt, 8);
      setJoint(j.head, -0.05 + Math.sin(t * 1.5) * 0.035, sway * 0.1, 0.12, dt, 8);

      setJoint(j.hipL, 0, 0, -0.04, dt, 8);
      setJoint(j.kneeL, 0.03, 0, 0, dt, 8);
      setJoint(j.ankleL, -0.03, 0, 0, dt, 8);
      setJoint(j.hipR, 0, 0, 0.04, dt, 8);
      setJoint(j.kneeR, 0.03, 0, 0, dt, 8);
      setJoint(j.ankleR, -0.03, 0, 0, dt, 8);

      rig.root.updateMatrixWorld(true);
      // Left hand cradling notebook/supporting waist cleanly in front
      solveArmIKInSpineSpace(rig, 'L', [-0.1, 0.19, 0.34], [-0.92, -0.35, 0], ikBlend);
      // Right hand resting gracefully just BELOW/OUTSIDE chin (never clips face or mustache!)
      solveArmIKInSpineSpace(
        rig,
        'R',
        [0.14, 0.56 + Math.sin(t * 2.2) * 0.012, 0.32],
        [0.88, -0.42, 0.2],
        ikBlend,
      );
      browY = 0.128;
      browTilt = -0.12;
      break;
    }

    case 'present': {
      const g = Math.sin(t * 2.5);
      const isSeatedAtDesk = !!rig.config.atDesk && !isTurntable;
      pelvisY = isSeatedAtDesk ? 0.45 : rig.basePelvisY + Math.sin(t * 2.0) * 0.01;
      setJoint(j.spine, 0.03, g * 0.07, 0, dt, 8);
      setJoint(j.head, Math.sin(t * 2.1) * 0.05, Math.sin(t * 1.0) * 0.13, g * 0.03, dt, 8);

      if (isSeatedAtDesk) {
        setJoint(j.hipL, -1.48, 0, -0.05, dt, 10);
        setJoint(j.kneeL, 1.48, 0, 0, dt, 10);
        setJoint(j.ankleL, 0, 0, 0, dt, 10);
        setJoint(j.hipR, -1.48, 0, 0.05, dt, 10);
        setJoint(j.kneeR, 1.48, 0, 0, dt, 10);
        setJoint(j.ankleR, 0, 0, 0, dt, 10);
      } else {
        setJoint(j.hipL, 0, 0, -0.04, dt, 8);
        setJoint(j.kneeL, 0.02, 0, 0, dt, 8);
        setJoint(j.ankleL, -0.02, 0, 0, dt, 8);
        setJoint(j.hipR, 0, 0, 0.04, dt, 8);
        setJoint(j.kneeR, 0.02, 0, 0, dt, 8);
        setJoint(j.ankleR, -0.02, 0, 0, dt, 8);
      }

      rig.root.updateMatrixWorld(true);
      // Left hand holds tablet cleanly in front, well above desk top
      solveArmIKInSpineSpace(rig, 'L', [-0.22, 0.34, 0.36], [-0.9, -0.4, 0.05], ikBlend);
      // Right hand gestures warmly outward in open air (never crosses chest or desk!)
      solveArmIKInSpineSpace(
        rig,
        'R',
        [0.44 + Math.cos(t * 2.1) * 0.05, 0.38 + g * 0.07, 0.28 + Math.sin(t * 2.4) * 0.05],
        [0.85, -0.5, -0.15],
        ikBlend,
      );
      browY = 0.12;
      break;
    }

    case 'wave': {
      // Friendly wave — RIGHT ARM RAISED HIGH & OUTWARD (+X), completely clear of head/glasses/hat!
      const isSeatedAtDesk = !!rig.config.atDesk && !isTurntable;
      pelvisY = isSeatedAtDesk ? 0.45 : rig.basePelvisY + Math.sin(t * 2.2) * 0.012;
      const wave = Math.sin(t * 6.2);
      setJoint(j.spine, 0.02, Math.sin(t * 1.4) * 0.04, -wave * 0.018, dt, 8);
      setJoint(j.head, -0.03, 0.04, -0.05 + wave * 0.03, dt, 8);

      if (isSeatedAtDesk) {
        setJoint(j.hipL, -1.48, 0, -0.05, dt, 10);
        setJoint(j.kneeL, 1.48, 0, 0, dt, 10);
        setJoint(j.hipR, -1.48, 0, 0.05, dt, 10);
        setJoint(j.kneeR, 1.48, 0, 0, dt, 10);
      } else {
        setJoint(j.hipL, 0, 0, -0.03, dt, 8);
        setJoint(j.kneeL, 0.02, 0, 0, dt, 8);
        setJoint(j.ankleL, -0.02, 0, 0, dt, 8);
        setJoint(j.hipR, 0, 0, 0.03, dt, 8);
        setJoint(j.kneeR, 0.02, 0, 0, dt, 8);
        setJoint(j.ankleR, -0.02, 0, 0, dt, 8);
      }

      // Left arm rests cleanly outside hip/pouches
      setJoint(j.shoulderL, 0.02, 0, -hipClear - 0.04, dt, 8);
      setJoint(j.elbowL, -0.18, 0, 0, dt, 8);
      enforceArmBodyClearance(rig, 'L');

      // Right arm waves smoothly in CLEAR SPACE outside ear/head/hard hat with natural elbow bend!
      rig.root.updateMatrixWorld(true);
      solveArmIKInSpineSpace(
        rig,
        'R',
        [0.54 + wave * 0.1, 0.66 + Math.abs(wave) * 0.03, 0.16],
        [0.92, -0.35, -0.15],
        ikBlend,
      );
      browY = 0.125;
      break;
    }

    case 'handoff': {
      // Cooperative brick handoff pose strictly in front of chest (Image 2 Characters card!)
      const p = (Math.sin(t * 2.5) + 1) * 0.5;
      pelvisY = rig.basePelvisY + Math.sin(t * 2.5) * 0.012;
      setJoint(j.spine, 0.06 * p, -0.1 + p * 0.2, 0, dt, 10);
      setJoint(j.head, -0.02, -0.05 + p * 0.1, 0, dt, 10);

      setJoint(j.hipL, -0.04, 0, -0.05, dt, 8);
      setJoint(j.kneeL, 0.07, 0, 0, dt, 8);
      setJoint(j.ankleL, -0.03, 0, 0, dt, 8);
      setJoint(j.hipR, 0.04, 0, 0.05, dt, 8);
      setJoint(j.kneeR, 0.07, 0, 0, dt, 8);
      setJoint(j.ankleR, -0.07, 0, 0, dt, 8);

      rig.root.updateMatrixWorld(true);
      const reachZ = 0.34 + p * 0.1;
      solveArmIKInSpineSpace(rig, 'L', [-0.22, 0.22, reachZ], [-0.9, -0.4, 0], ikBlend);
      solveArmIKInSpineSpace(rig, 'R', [0.16, 0.22, reachZ], [0.9, -0.4, 0], ikBlend);
      break;
    }
  }

  j.pelvis.position.y = damp(j.pelvis.position.y, pelvisY, 10, dt);
  j.pelvis.rotation.x = damp(j.pelvis.rotation.x, pelvisRx, 10, dt);
  j.pelvis.rotation.z = damp(j.pelvis.rotation.z, pelvisRz, 10, dt);

  j.eyebrowL.position.y = damp(j.eyebrowL.position.y, browY, 10, dt);
  j.eyebrowR.position.y = damp(j.eyebrowR.position.y, browY, 10, dt);
  j.eyebrowL.rotation.z = damp(j.eyebrowL.rotation.z, -browTilt, 10, dt);
  j.eyebrowR.rotation.z = damp(j.eyebrowR.rotation.z, browTilt, 10, dt);
}

function updateWorldLocomotion(
  rig: CharacterRig,
  opts: AnimateOptions,
  _t: number,
  dt: number,
  isTurntable: boolean,
) {
  const action = rig.config.action;

  if (isTurntable) {
    rig.root.position.x = damp(rig.root.position.x, 0, 10, dt);
    rig.root.position.z = damp(rig.root.position.z, 0, 10, dt);
    rig.root.position.y = damp(rig.root.position.y, 0.16, 10, dt);
    if (opts.wheelbarrow && action === 'wheelbarrow') {
      opts.wheelbarrow.visible = true;
      const forwardX = Math.sin(rig.root.rotation.y);
      const forwardZ = Math.cos(rig.root.rotation.y);
      opts.wheelbarrow.position.set(
        rig.root.position.x + forwardX * 0.90,
        0.16,
        rig.root.position.z + forwardZ * 0.90,
      );
      opts.wheelbarrow.rotation.y = rig.root.rotation.y;
      if (opts.wheelbarrowWheel) opts.wheelbarrowWheel.rotation.x += dt * 4.5;
    }
    return;
  }

  rig.root.position.y = damp(rig.root.position.y, 0, 10, dt);

  if (action === 'wheelbarrow') {
    rig.patrolPhase += dt * 0.42;
    const cx = 0.0;
    const cz = 1.65;
    const rx = 2.85;
    const rz = 0.95;
    const tx = cx + Math.cos(rig.patrolPhase) * rx;
    const tz = cz + Math.sin(rig.patrolPhase) * rz;
    const dx = -Math.sin(rig.patrolPhase) * rx;
    const dz = Math.cos(rig.patrolPhase) * rz;
    const targetYaw = Math.atan2(dx, dz);

    rig.root.position.x = damp(rig.root.position.x, tx, 8, dt);
    rig.root.position.z = damp(rig.root.position.z, tz, 8, dt);
    rig.root.rotation.y = dampAngle(rig.root.rotation.y, targetYaw, 8, dt);

    if (opts.wheelbarrow) {
      opts.wheelbarrow.visible = true;
      const fx = Math.sin(rig.root.rotation.y);
      const fz = Math.cos(rig.root.rotation.y);
      opts.wheelbarrow.position.set(
        rig.root.position.x + fx * 0.90 * rig.config.scale,
        0,
        rig.root.position.z + fz * 0.90 * rig.config.scale,
      );
      opts.wheelbarrow.rotation.y = rig.root.rotation.y;
      if (opts.wheelbarrowWheel) {
        opts.wheelbarrowWheel.rotation.x += dt * 4.6;
      }
    }
  } else if (action === 'walk' && (rig.config.patrolRadius ?? 0) > 0) {
    rig.patrolPhase += dt * 0.46;
    const r = rig.config.patrolRadius!;
    const tx = rig.config.homeX + Math.sin(rig.patrolPhase) * r;
    const tz = rig.config.homeZ + Math.cos(rig.patrolPhase * 2) * (r * 0.22);
    const vx = Math.cos(rig.patrolPhase) * r;
    const vz = -Math.sin(rig.patrolPhase * 2) * (r * 0.44);
    const yaw = Math.atan2(vx, vz);
    rig.root.position.x = damp(rig.root.position.x, tx, 6, dt);
    rig.root.position.z = damp(rig.root.position.z, tz, 6, dt);
    rig.root.rotation.y = dampAngle(rig.root.rotation.y, yaw, 6, dt);
  } else if (action === 'carry' && rig.config.id === 'worker-blue') {
    rig.patrolPhase += dt * 0.45;
    const u = (Math.sin(rig.patrolPhase) + 1) * 0.5;
    const tx = THREE.MathUtils.lerp(2.75, 0.35, u);
    const tz = THREE.MathUtils.lerp(0.65, -1.05, u);
    const movingForward = Math.cos(rig.patrolPhase) >= 0;
    const yaw = movingForward
      ? Math.atan2(0.35 - 2.75, -1.05 - 0.65)
      : Math.atan2(2.75 - 0.35, 0.65 - -1.05);
    rig.root.position.x = damp(rig.root.position.x, tx, 6, dt);
    rig.root.position.z = damp(rig.root.position.z, tz, 6, dt);
    rig.root.rotation.y = dampAngle(rig.root.rotation.y, yaw, 6, dt);
  } else {
    const sx = opts.activeStation?.x ?? rig.config.homeX;
    const sz = opts.activeStation?.z ?? rig.config.homeZ;
    const syaw = opts.activeStation?.yaw ?? rig.config.homeYaw;
    rig.root.position.x = damp(rig.root.position.x, sx, 8, dt);
    rig.root.position.z = damp(rig.root.position.z, sz, 8, dt);
    rig.root.rotation.y = dampAngle(rig.root.rotation.y, syaw, 8, dt);
  }
}

function smoothstep(x: number): number {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
