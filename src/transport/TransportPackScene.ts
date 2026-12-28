import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MotionDirection, TransportSystemId, TransportViewId } from '../types/transport';
import {
  BoatSystemBundle,
  buildBoatRiverSystem,
  buildCarRoadSystem,
  buildTrainSystem,
  CarSystemBundle,
  TrainSystemBundle,
} from './transportModels';
import { createTransportTextures, TransportTextures } from './transportTextures';

export class TransportPackScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private textures: TransportTextures;

  private train: TrainSystemBundle;
  private car: CarSystemBundle;
  private boat: BoatSystemBundle;
  private studioFloor: THREE.Mesh;
  private keyLight: THREE.DirectionalLight;

  private system: TransportSystemId = 'train';
  private view: TransportViewId = 'iso';

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver;
  private isSoftwareGl = false;

  // Motion Loop state
  private isPlaying = true;
  private motionSpeed = 1.0;
  private motionDir: MotionDirection = 'auto';
  private motionPhase = 0;
  private lastFrameTime = performance.now();
  private prevTrainZ = 0;
  private prevBlueZ = 1.15;
  private prevRedZ = -1.05;
  private boatTravelZ = 0;
  private blueTravelZ = 1.15;
  private redTravelZ = -1.05;
  private trainTravelZ = 0;

  private camGoalPos = new THREE.Vector3(6.8, 4.2, 8.6);
  private camGoalTarget = new THREE.Vector3(0.4, 1.1, 0.6);
  private transitioning = false;

  constructor(container: HTMLElement) {
    this.container = container;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.isSoftwareGl ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1424');
    this.scene.fog = new THREE.FogExp2('#0c1424', 0.014);

    // Rich studio HDR environment for realistic chrome, glass, paint clearcoat & water reflections
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
    this.camera.position.copy(this.camGoalPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 30.0;
    this.controls.target.copy(this.camGoalTarget);
    this.controls.addEventListener('start', () => {
      this.transitioning = false;
    });

    // Studio 3-point warm/cool lighting matching the crisp spec sheet renders & soft shadows
    const hemi = new THREE.HemisphereLight('#bfd9ff', '#1e293b', 0.75);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff5e4', 2.45);
    key.position.set(8.5, 13.5, 9.5);
    key.castShadow = true;
    key.shadow.mapSize.set(this.isSoftwareGl ? 1024 : 2048, this.isSoftwareGl ? 1024 : 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 38;
    key.shadow.camera.left = -12;
    key.shadow.camera.right = 12;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -12;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    this.keyLight = key;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#93c5fd', 0.78);
    fill.position.set(-9, 6, 4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.85);
    rim.position.set(-6, 7, -10);
    this.scene.add(rim);

    // Subtle dark slate studio floor plane for isolated Front/Side/Rear/Coach inspection views
    this.studioFloor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.9,
        metalness: 0.06,
      }),
    );
    this.studioFloor.rotation.x = -Math.PI / 2;
    this.studioFloor.position.y = -0.015;
    this.studioFloor.receiveShadow = true;
    this.scene.add(this.studioFloor);

    // Build all 3 high-craft static asset systems once
    this.textures = createTransportTextures();
    this.train = buildTrainSystem(this.textures);
    this.car = buildCarRoadSystem(this.textures);
    this.boat = buildBoatRiverSystem(this.textures);

    this.scene.add(this.train.root, this.car.root, this.boat.root);

    this.setSystemAndView('train', 'iso', true);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  public setSystemAndView(system: TransportSystemId, view: TransportViewId, instant = false) {
    this.system = system;
    this.view = view;

    this.train.root.visible = system === 'train';
    this.car.root.visible = system === 'car';
    this.boat.root.visible = system === 'boat';

    // Tone down overhead sheen when viewing the car section without killing crisp shadows
    this.scene.environmentIntensity = system === 'car' ? 0.36 : 0.72;
    this.keyLight.intensity = system === 'car' ? 1.85 : 2.45;

    const isIsoOrMotion = view === 'iso' || view === 'motion';

    // Always hide moving-only effects when switching into a static view
    if (view !== 'motion') {
      this.resetStaticPositions();
    } else {
      this.isPlaying = true;
    }

    if (system === 'train') {
      this.train.environment.visible = isIsoOrMotion;
      this.train.trackOnly.visible = true;
      this.studioFloor.visible = !isIsoOrMotion;
      this.train.motionLines.visible = view === 'motion' && this.isPlaying;

      if (view === 'front') {
        this.train.locomotive.visible = true;
        this.train.coachA.visible = false;
        this.train.coachB.visible = false;
        this.camGoalTarget.set(0, 1.15, 2.35);
        this.camGoalPos.set(0, 1.48, 7.65);
      } else if (view === 'side') {
        this.train.locomotive.visible = true;
        this.train.coachA.visible = false;
        this.train.coachB.visible = false;
        this.camGoalTarget.set(0, 1.15, 2.35);
        this.camGoalPos.set(6.9, 1.45, 2.35);
      } else if (view === 'coach') {
        this.train.locomotive.visible = false;
        this.train.coachA.visible = true;
        this.train.coachB.visible = false;
        this.camGoalTarget.set(0, 1.18, -1.62);
        this.camGoalPos.set(6.9, 1.45, -1.62);
      } else if (view === 'motion') {
        this.train.locomotive.visible = true;
        this.train.coachA.visible = true;
        this.train.coachB.visible = true;
        this.camGoalTarget.set(0.2, 1.15, 0.3);
        this.camGoalPos.set(-8.2, 4.9, 10.6);
      } else {
        // Isometric Component (Full Locomotive + 2 Coaches + Track + Platform 1 + Signal!)
        this.train.locomotive.visible = true;
        this.train.coachA.visible = true;
        this.train.coachB.visible = true;
        this.camGoalTarget.set(0.35, 1.15, 0.2);
        this.camGoalPos.set(-6.9, 4.5, 9.6);
      }
    } else if (system === 'car') {
      this.car.environment.visible = isIsoOrMotion;
      this.studioFloor.visible = !isIsoOrMotion;

      if (view === 'front') {
        this.car.carBlue.visible = true;
        this.car.carRed.visible = false;
        this.car.carBlue.position.set(0, 0, 0);
        this.car.carBlue.rotation.y = 0;
        this.camGoalTarget.set(0, 0.72, 0);
        this.camGoalPos.set(0, 1.05, 5.15);
      } else if (view === 'side') {
        this.car.carBlue.visible = true;
        this.car.carRed.visible = false;
        this.car.carBlue.position.set(0, 0, 0);
        this.car.carBlue.rotation.y = 0;
        this.camGoalTarget.set(0, 0.7, 0);
        this.camGoalPos.set(6.2, 1.1, 0);
      } else if (view === 'red-car') {
        this.car.carBlue.visible = false;
        this.car.carRed.visible = true;
        this.car.carRed.position.set(0, 0, 0);
        this.car.carRed.rotation.y = Math.PI / 2;
        this.camGoalTarget.set(0, 0.7, 0);
        this.camGoalPos.set(0, 1.1, 6.2);
      } else if (view === 'motion') {
        this.car.carBlue.visible = true;
        this.car.carRed.visible = true;
        this.car.carBlue.rotation.y = 0;
        this.car.carRed.rotation.y = Math.PI;
        this.camGoalTarget.set(0, 0.65, 0.1);
        this.camGoalPos.set(-7.6, 4.6, 8.8);
      } else {
        // Isometric Pair (Blue Car A + Red Car B on dark road w/ guardrails & banks)
        this.car.carBlue.visible = true;
        this.car.carRed.visible = true;
        this.car.carBlue.position.set(-1.32, 0, 1.15);
        this.car.carBlue.rotation.y = 0;
        this.car.carRed.position.set(1.32, 0, -1.05);
        this.car.carRed.rotation.y = Math.PI;
        this.camGoalTarget.set(0, 0.65, 0.15);
        this.camGoalPos.set(-6.5, 4.1, 7.6);
      }
    } else {
      // Boat & River System
      this.boat.environment.visible = isIsoOrMotion;
      this.boat.waterPlane.visible = true;
      this.studioFloor.visible = false;

      if (view === 'front') {
        // Dead-on Front View highlighting the RAZOR-SHARP corner bow tip!
        this.camGoalTarget.set(0, 0.78, 0.25);
        this.camGoalPos.set(0, 1.18, 6.2);
      } else if (view === 'side') {
        this.camGoalTarget.set(0, 0.78, 0);
        this.camGoalPos.set(6.9, 1.12, 0);
      } else if (view === 'rear') {
        this.camGoalTarget.set(0, 0.78, -0.35);
        this.camGoalPos.set(0, 1.18, -6.2);
      } else if (view === 'motion') {
        this.camGoalTarget.set(0, 0.68, 0.1);
        this.camGoalPos.set(7.8, 4.8, 8.8);
      } else {
        // Isometric Scene (Boat + Boulders + Grassy Banks; waves/lines hidden when still!)
        this.camGoalTarget.set(0, 0.68, 0.1);
        this.camGoalPos.set(6.8, 4.2, 7.6);
      }
    }

    if (instant) {
      this.camera.position.copy(this.camGoalPos);
      this.controls.target.copy(this.camGoalTarget);
      this.controls.update();
      this.transitioning = false;
    } else {
      this.transitioning = true;
    }
  }

  public setMotionPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (this.system === 'boat' && !playing) {
      this.boat.wake.visible = false;
      this.boat.chevrons.forEach((c) => {
        c.visible = false;
      });
    }
    if (this.system === 'train') {
      this.train.motionLines.visible = this.view === 'motion' && playing;
    }
  }

  public setMotionSpeed(speed: number) {
    this.motionSpeed = Math.max(0.25, Math.min(2.5, speed));
  }

  public setMotionDirection(dir: MotionDirection) {
    this.motionDir = dir;
  }

  private resetStaticPositions() {
    this.train.consist.position.set(0, 0, 0);
    this.train.motionLines.visible = false;
    this.prevTrainZ = 0;
    this.trainTravelZ = 0;

    this.car.carBlue.position.set(-1.32, 0, 1.15);
    this.car.carRed.position.set(1.32, 0, -1.05);
    this.car.carBlueGlow.position.z = 1.15;
    this.car.carRedGlow.position.z = -1.05;
    this.prevBlueZ = 1.15;
    this.prevRedZ = -1.05;
    this.blueTravelZ = 1.15;
    this.redTravelZ = -1.05;

    this.boat.boat.position.set(0, 0, 0);
    this.boat.boat.rotation.set(0, 0, 0);
    this.boat.wake.visible = false;
    this.boat.chevrons.forEach((c) => {
      c.visible = false;
    });
    this.boatTravelZ = 0;
  }

  public getState() {
    return {
      system: this.system,
      view: this.view,
      isPlaying: this.isPlaying,
      speed: this.motionSpeed,
      direction: this.motionDir,
    };
  }

  private updateMotion(dt: number) {
    const isMoving = this.view === 'motion' && this.isPlaying;

    if (!isMoving) {
      // Strictly hide boat white wake waves & bottom cyan flow lines whenever staying still
      this.boat.wake.visible = false;
      this.boat.chevrons.forEach((c) => {
        c.visible = false;
      });
      this.train.motionLines.visible = false;
      return;
    }

    const spd = this.motionSpeed;
    this.motionPhase += dt * spd;

    if (this.system === 'train') {
      let targetZ = this.trainTravelZ;
      let vel = 0;
      if (this.motionDir === 'auto') {
        targetZ = 1.65 + Math.sin(this.motionPhase * 0.72) * 3.15;
        vel = Math.cos(this.motionPhase * 0.72) * 3.15 * 0.72 * spd;
      } else {
        const dirSign = this.motionDir === 'forward' ? 1 : -1;
        vel = dirSign * 3.1 * spd;
        targetZ += vel * dt;
        if (targetZ > 5.0) targetZ = -1.8;
        if (targetZ < -1.8) targetZ = 5.0;
      }
      const dz = Math.abs(targetZ - this.prevTrainZ) > 3.0 ? vel * dt : targetZ - this.prevTrainZ;
      this.trainTravelZ = targetZ;
      this.prevTrainZ = targetZ;

      this.train.consist.position.z = targetZ;
      this.train.consist.position.y = Math.sin(this.motionPhase * 18) * 0.004;

      // Exact physical wheel rotation synced to forward & reverse travel
      for (const axle of this.train.wheelAxles) {
        axle.obj.rotation.x += dz / axle.radius;
      }

      // Scrolling track speed streaks
      this.train.motionLines.visible = true;
      const streakDir = vel >= 0 ? -1 : 1;
      for (const child of this.train.motionLines.children) {
        child.position.z += streakDir * (5.2 * spd) * dt;
        if (child.position.z < -8.2) child.position.z = 8.2;
        if (child.position.z > 8.2) child.position.z = -8.2;
      }
    } else if (this.system === 'car') {
      let blueZ = this.blueTravelZ;
      let redZ = this.redTravelZ;
      let blueVel = 0;
      let redVel = 0;

      if (this.motionDir === 'auto') {
        blueZ = Math.sin(this.motionPhase * 0.92) * 4.4;
        redZ = -Math.sin(this.motionPhase * 0.92) * 4.4;
        blueVel = Math.cos(this.motionPhase * 0.92) * 4.4 * 0.92 * spd;
        redVel = -blueVel;
      } else {
        const dirSign = this.motionDir === 'forward' ? 1 : -1;
        blueVel = dirSign * 3.8 * spd;
        redVel = -dirSign * 3.8 * spd;
        blueZ += blueVel * dt;
        redZ += redVel * dt;
        if (blueZ > 5.2) blueZ = -5.2;
        if (blueZ < -5.2) blueZ = 5.2;
        if (redZ > 5.2) redZ = -5.2;
        if (redZ < -5.2) redZ = 5.2;
      }

      const dBlue = Math.abs(blueZ - this.prevBlueZ) > 3.0 ? blueVel * dt : blueZ - this.prevBlueZ;
      const dRed = Math.abs(redZ - this.prevRedZ) > 3.0 ? redVel * dt : redZ - this.prevRedZ;
      this.blueTravelZ = blueZ;
      this.redTravelZ = redZ;
      this.prevBlueZ = blueZ;
      this.prevRedZ = redZ;

      this.car.carBlue.position.set(-1.32, 0, blueZ);
      this.car.carRed.position.set(1.32, 0, redZ);
      this.car.carBlueGlow.position.z = blueZ;
      this.car.carRedGlow.position.z = redZ;

      // Spin 5-spoke wheels in exact sync with forward & backward travel
      for (const wg of this.car.carBlueWheels) {
        wg.rotation.x += dBlue / 0.34;
      }
      for (const wg of this.car.carRedWheels) {
        wg.rotation.x += -dRed / 0.34;
      }
    } else if (this.system === 'boat') {
      let boatZ = this.boatTravelZ;
      let vel = 0;

      if (this.motionDir === 'auto') {
        boatZ = Math.sin(this.motionPhase * 0.72) * 3.5;
        vel = Math.cos(this.motionPhase * 0.72) * 3.5 * 0.72 * spd;
      } else {
        const dirSign = this.motionDir === 'forward' ? 1 : -1;
        vel = dirSign * 2.5 * spd;
        boatZ += vel * dt;
        if (boatZ > 4.4) boatZ = -4.4;
        if (boatZ < -4.4) boatZ = 4.4;
      }
      this.boatTravelZ = boatZ;
      const flowDir = vel >= 0 ? 1 : -1;

      // Move whole unchanged boat group with gentle wave bob & roll
      this.boat.boat.position.set(0, Math.sin(this.motionPhase * 2.9) * 0.032, boatZ);
      this.boat.boat.rotation.x = Math.sin(this.motionPhase * 2.2) * 0.022 - flowDir * 0.014;
      this.boat.boat.rotation.z = Math.cos(this.motionPhase * 2.4) * 0.025;

      // Show white wave wake foam ONLY while moving, aligned right to leading end!
      this.boat.wake.visible = true;
      this.boat.wake.position.z = boatZ - flowDir * 0.15;
      this.boat.wake.scale.y = flowDir >= 0 ? -1 : 1;
      const pulse = 1 + Math.sin(this.motionPhase * 5.2) * 0.045;
      this.boat.wake.scale.x = pulse;
      const wakeMat = this.boat.wake.material as THREE.MeshBasicMaterial;
      wakeMat.opacity = 0.72 + Math.min(0.24, Math.abs(vel) * 0.08);

      // Show & scroll cyan bottom flow lines ONLY while moving!
      const scrollSpeed = 2.8 * spd;
      for (const chev of this.boat.chevrons) {
        chev.visible = true;
        chev.rotation.z = flowDir >= 0 ? -Math.PI / 2 : Math.PI / 2;
        chev.position.z += flowDir * scrollSpeed * dt;
        if (chev.position.z > 6.6) chev.position.z = -6.6;
        if (chev.position.z < -6.6) chev.position.z = 6.6;
      }

      // Scroll river ripple UV smoothly while moving
      this.boat.waterRipple.offset.y -= flowDir * 0.28 * spd * dt;
      this.boat.waterBump.offset.y -= flowDir * 0.28 * spd * dt;
    }
  }

  private handleResize() {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    this.updateMotion(dt);

    if (this.transitioning) {
      const alpha = 0.12;
      this.camera.position.lerp(this.camGoalPos, alpha);
      this.controls.target.lerp(this.camGoalTarget, alpha);
      if (
        this.camera.position.distanceToSquared(this.camGoalPos) < 0.002 &&
        this.controls.target.distanceToSquared(this.camGoalTarget) < 0.002
      ) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.transitioning = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
