import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AssetSpecId,
  AssetViewId,
  JarTelemetry,
  MixtureTelemetry,
  TankTelemetry,
} from '../types/assetSpec';
import { AssetSpecTextures, createAssetSpecTextures } from './assetSpecTextures';
import { buildLiquidTank, LiquidTankController } from './liquidTank';
import { buildMixtureContainers, MixtureContainersController } from './mixtureContainers';
import {
  BalanceScaleController,
  buildBalanceScale,
  buildCoinAsset,
  buildMechanicalClock,
  buildProbabilityJar,
  MechanicalClockController,
  ProbabilityJarController,
} from './secondaryAssets';

export interface AssetSpecCallbacks {
  onMixtureTelemetry?: (t: MixtureTelemetry) => void;
  onTankTelemetry?: (t: TankTelemetry) => void;
  onJarTelemetry?: (t: JarTelemetry) => void;
  onClockAngle?: (deg: number) => void;
}

export class AssetSpecScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private textures: AssetSpecTextures;

  private mixture: MixtureContainersController;
  private tank: LiquidTankController;
  private scale: BalanceScaleController;
  private clock: MechanicalClockController;
  private jar: ProbabilityJarController;
  private coin: { root: THREE.Group; update: (dt: number, elapsed: number) => void };

  private activeAsset: AssetSpecId = 'mixture';
  private activeView: AssetViewId = 'iso';

  private camGoalPos = new THREE.Vector3(0.4, 2.7, 7.6);
  private camGoalTarget = new THREE.Vector3(0, 1.15, 0);
  private transitioning = false;

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver;
  private isSoftwareGl = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private telemetryTimer = 0;
  private callbacks: AssetSpecCallbacks;

  constructor(container: HTMLElement, callbacks: AssetSpecCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software/i.test(rendererStr);

    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // CRITICAL for real horizontal world-space liquid inside tilting Milk & Water beakers!
    this.renderer.localClippingEnabled = true;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09101d');
    this.scene.fog = new THREE.FogExp2('#09101d', 0.018);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    this.camera.position.copy(this.camGoalPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 18;
    this.controls.target.copy(this.camGoalTarget);
    this.controls.addEventListener('start', () => {
      this.transitioning = false;
    });

    // Studio warm/cool 3-point rig for razor-clear glass edges, metallic brass & deep fluid glow
    const hemi = new THREE.HemisphereLight('#c7dfff', '#1a2232', 0.72);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff4e3', 2.25);
    key.position.set(6.5, 11, 8.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 30;
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#93c5fd', 0.92);
    fill.position.set(-8, 5, 4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.95);
    rim.position.set(-4, 6.5, -8.5);
    this.scene.add(rim);

    // Subtle dark laboratory stage floor
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 48),
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.88,
        metalness: 0.08,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.17;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.textures = createAssetSpecTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mixture = buildMixtureContainers(this.textures);
    this.tank = buildLiquidTank(this.textures);
    this.scale = buildBalanceScale(this.textures);
    this.clock = buildMechanicalClock(this.textures);
    this.jar = buildProbabilityJar(this.textures);
    this.coin = buildCoinAsset(this.textures);

    this.scene.add(
      this.mixture.root,
      this.tank.root,
      this.scale.root,
      this.clock.root,
      this.jar.root,
      this.coin.root,
    );

    this.setAssetAndView('mixture', 'iso', true);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  public setAssetAndView(asset: AssetSpecId, view: AssetViewId, instant = false) {
    this.activeAsset = asset;
    this.activeView = view;

    this.mixture.root.visible = asset === 'mixture';
    this.tank.root.visible = asset === 'liquid-tank';
    this.scale.root.visible = asset === 'scale';
    this.clock.root.visible = asset === 'clock';
    this.jar.root.visible = asset === 'jar';
    this.coin.root.visible = asset === 'coin';

    if (asset === 'mixture') {
      if (view === 'front') {
        this.camGoalTarget.set(0, 1.25, 0);
        this.camGoalPos.set(0, 1.45, 7.6);
      } else if (view === 'side') {
        this.camGoalTarget.set(0, 1.25, 0);
        this.camGoalPos.set(7.4, 1.65, 0.8);
      } else {
        this.camGoalTarget.set(0, 1.25, 0);
        this.camGoalPos.set(0.5, 2.75, 7.9);
      }
    } else if (asset === 'liquid-tank') {
      if (view === 'front') {
        this.camGoalTarget.set(0, 1.38, 0);
        this.camGoalPos.set(0, 1.52, 7.8);
      } else if (view === 'side') {
        this.camGoalTarget.set(0, 1.38, 0);
        this.camGoalPos.set(7.5, 1.65, 0.6);
      } else {
        this.camGoalTarget.set(0, 1.35, 0);
        this.camGoalPos.set(1.8, 2.95, 7.6);
      }
    } else if (asset === 'scale') {
      if (view === 'front') {
        this.camGoalTarget.set(0, 1.15, 0);
        this.camGoalPos.set(0, 1.35, 6.4);
      } else if (view === 'side') {
        this.camGoalTarget.set(0, 1.15, 0);
        this.camGoalPos.set(6.0, 1.45, 0.4);
      } else {
        this.camGoalTarget.set(0, 1.12, 0.15);
        this.camGoalPos.set(2.2, 2.35, 6.2);
      }
    } else if (asset === 'clock') {
      if (view === 'front') {
        this.camGoalTarget.set(0, 1.48, 0);
        this.camGoalPos.set(0, 1.52, 5.4);
      } else if (view === 'side') {
        this.camGoalTarget.set(0, 1.48, 0);
        this.camGoalPos.set(5.4, 1.58, 0.5);
      } else {
        this.camGoalTarget.set(0, 1.45, 0);
        this.camGoalPos.set(2.1, 2.1, 5.3);
      }
    } else if (asset === 'jar') {
      if (view === 'front') {
        this.camGoalTarget.set(0.1, 1.0, 0);
        this.camGoalPos.set(0.1, 1.1, 4.9);
      } else if (view === 'side') {
        this.camGoalTarget.set(0.1, 1.0, 0);
        this.camGoalPos.set(4.8, 1.15, 0.2);
      } else {
        this.camGoalTarget.set(0.12, 0.95, 0);
        this.camGoalPos.set(1.65, 1.85, 4.8);
      }
    } else {
      // Coin
      if (view === 'front') {
        this.camGoalTarget.set(0, 1.15, 0);
        this.camGoalPos.set(0, 1.2, 4.4);
      } else if (view === 'side') {
        this.camGoalTarget.set(0, 1.15, 0);
        this.camGoalPos.set(4.2, 1.22, 0);
      } else {
        this.camGoalTarget.set(0, 1.12, 0);
        this.camGoalPos.set(1.6, 1.75, 4.1);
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

  // Mixture Controls
  public setMilkTilt(deg: number) {
    this.mixture.setMilkTiltDeg(deg);
  }
  public setWaterTilt(deg: number) {
    this.mixture.setWaterTiltDeg(deg);
  }
  public setContainerCapacityMl(ml: number) {
    this.mixture.setContainerCapacityMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setMixedMilkMl(ml: number) {
    this.mixture.setMixedMilkMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setMixedWaterMl(ml: number) {
    this.mixture.setMixedWaterMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setMilkSourceMl(ml: number) {
    this.mixture.setMilkSourceMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setWaterSourceMl(ml: number) {
    this.mixture.setWaterSourceMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setMilkSourceMaxMl(ml: number) {
    this.mixture.setMilkSourceMaxMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setWaterSourceMaxMl(ml: number) {
    this.mixture.setWaterSourceMaxMl(ml);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public setMixtureSpeed(s: number) {
    this.mixture.setSpeed(s);
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }
  public resetMixture() {
    this.mixture.reset();
    this.callbacks.onMixtureTelemetry?.(this.mixture.getTelemetry());
  }

  // Liquid Tank Controls
  public setTankInletOpen(open: boolean) {
    this.tank.setInletOpen(open);
  }
  public setTankOutletOpen(open: boolean) {
    this.tank.setOutletOpen(open);
  }
  public setTankInletRate(rate: number) {
    this.tank.setInletRate(rate);
  }
  public setTankOutletRate(rate: number) {
    this.tank.setOutletRate(rate);
  }
  public setTankCapacityL(cap: number) {
    this.tank.setCapacityL(cap);
    this.callbacks.onTankTelemetry?.(this.tank.getTelemetry());
  }
  public setTankLiters(l: number) {
    this.tank.setLiters(l);
    this.callbacks.onTankTelemetry?.(this.tank.getTelemetry());
  }
  public setTankSpeed(s: number) {
    this.tank.setSpeed(s);
    this.callbacks.onTankTelemetry?.(this.tank.getTelemetry());
  }
  public setTankPlaying(playing: boolean) {
    this.tank.setPlaying(playing);
  }
  public resetTank() {
    this.tank.reset();
    this.callbacks.onTankTelemetry?.(this.tank.getTelemetry());
  }

  // Scale / Clock / Jar Controls
  public setScaleWeights(l: number, r: number) {
    this.scale.setWeights(l, r);
  }
  public setScaleSpeed(s: number) {
    this.scale.setSpeed(s);
  }
  public setClockSpeed(s: number) {
    this.clock.setSpeed(s);
  }
  public shuffleJar() {
    this.jar.shuffle();
  }
  public drawJarBall() {
    this.jar.drawBall();
  }
  public setJarCounts(red: number, blue: number) {
    this.jar.setCounts(red, blue);
  }
  public setJarSpeed(s: number) {
    this.jar.setSpeed(s);
  }
  public resetJar() {
    this.jar.reset();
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
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;
    this.telemetryTimer += dt;
    const emit = this.telemetryTimer > 0.08;
    if (emit) this.telemetryTimer = 0;

    if (this.activeAsset === 'mixture') {
      const t = this.mixture.update(dt, this.elapsed);
      if (emit) this.callbacks.onMixtureTelemetry?.(t);
    } else if (this.activeAsset === 'liquid-tank') {
      const t = this.tank.update(dt, this.elapsed);
      if (emit) this.callbacks.onTankTelemetry?.(t);
    } else if (this.activeAsset === 'scale') {
      this.scale.update(dt, this.elapsed);
    } else if (this.activeAsset === 'clock') {
      const deg = this.clock.update(dt);
      if (emit) this.callbacks.onClockAngle?.(deg);
    } else if (this.activeAsset === 'jar') {
      const t = this.jar.update(dt, this.elapsed);
      if (emit) this.callbacks.onJarTelemetry?.(t);
    } else {
      this.coin.update(dt, this.elapsed);
    }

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
