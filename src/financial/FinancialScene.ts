import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createProceduralTextures, ProceduralTextureSet } from '../scene/textures';
import {
  AgeFocusMode,
  AgeTimelineTelemetry,
  FactoryTelemetry,
  FinancialAssetId,
  FinancialViewId,
  RedistributionTelemetry,
} from '../types/financial';
import { AgeTimelinesController, buildAgeTimelinesModule } from './ageTimelines';
import {
  buildChairsModule,
  buildRedistributionModule,
  ChairsController,
  RedistributionController,
} from './chairsAndRedistribution';
import {
  buildGoldCoinsModule,
  buildGrowthLossModule,
  buildWoodenCratesModule,
  GoldCoinsController,
  GrowthEasingMode,
  GrowthLossController,
  WoodenCratesController,
} from './coinsCratesGrowth';
import { buildFactoryModule, FactoryController } from './factoryAndConveyor';
import { createFinancialTextures, FinancialTextureSet } from './financialTextures';

export interface FinancialSceneCallbacks {
  onFactoryTelemetry: (t: FactoryTelemetry) => void;
  onRedistributionTelemetry: (t: RedistributionTelemetry) => void;
  onAgeTelemetry: (t: AgeTimelineTelemetry) => void;
}

const CAMERA_PRESETS: Record<
  FinancialAssetId,
  Record<FinancialViewId, { pos: [number, number, number]; target: [number, number, number] }>
> = {
  coins: {
    iso: { pos: [3.2, 2.7, 5.2], target: [0, 0.95, 0] },
    front: { pos: [0, 1.45, 5.8], target: [0, 0.95, 0] },
    side: { pos: [5.6, 1.6, 0.2], target: [0, 0.95, 0] },
  },
  crates: {
    iso: { pos: [4.2, 3.25, 6.4], target: [0, 0.78, 0.45] },
    front: { pos: [0, 1.9, 7.2], target: [0, 0.75, 0.45] },
    side: { pos: [6.8, 1.95, 0.45], target: [0, 0.75, 0.45] },
  },
  growth: {
    iso: { pos: [3.2, 2.6, 7.6], target: [0, 1.25, 0] },
    front: { pos: [0, 1.5, 8.2], target: [0, 1.25, 0] },
    side: { pos: [7.8, 1.8, 0.4], target: [0, 1.2, 0] },
  },
  factory: {
    iso: { pos: [4.6, 3.8, 8.8], target: [0.2, 1.25, 0.45] },
    front: { pos: [0.2, 2.05, 9.6], target: [0.2, 1.25, 0.45] },
    side: { pos: [9.0, 2.35, 0.6], target: [0.2, 1.15, 0.45] },
  },
  chairs: {
    iso: { pos: [3.0, 2.35, 7.2], target: [0, 0.95, 0] },
    front: { pos: [0, 1.35, 7.6], target: [0, 0.95, 0] },
    side: { pos: [7.2, 1.5, 0.2], target: [0, 0.95, 0] },
  },
  redistribution: {
    iso: { pos: [2.8, 2.85, 8.1], target: [0.2, 1.25, 0] },
    front: { pos: [0.2, 1.6, 8.4], target: [0.2, 1.25, 0] },
    side: { pos: [8.0, 1.8, 0.2], target: [0.2, 1.2, 0] },
  },
  ages: {
    iso: { pos: [2.4, 2.25, 8.2], target: [0.05, 1.15, 0] },
    front: { pos: [0.05, 1.35, 8.6], target: [0.05, 1.15, 0] },
    side: { pos: [8.2, 1.6, 0.2], target: [0.05, 1.15, 0] },
  },
};

export class FinancialScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private textures: FinancialTextureSet;
  private charTextures: ProceduralTextureSet;
  private resizeObserver: ResizeObserver;
  private rafId = 0;
  private lastTime = 0;
  private activeAsset: FinancialAssetId = 'factory';
  private isSoftwareGl = false;

  private coinsCtrl: GoldCoinsController;
  private cratesCtrl: WoodenCratesController;
  private growthCtrl: GrowthLossController;
  private factoryCtrl: FactoryController;
  private chairsCtrl: ChairsController;
  private redistCtrl: RedistributionController;
  private ageCtrl: AgeTimelinesController;
  private assetRoots: Record<FinancialAssetId, THREE.Group>;

  // Smooth camera glide state
  private camGoalPos = new THREE.Vector3(4.2, 3.6, 7.8);
  private camGoalTarget = new THREE.Vector3(0.1, 1.35, -0.1);
  private gliding = false;

  constructor(container: HTMLElement, callbacks: FinancialSceneCallbacks) {
    this.container = container;
    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 700;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1426');
    this.scene.fog = new THREE.Fog('#0c1426', 18, 40);

    // Rich Studio IBL Environment for crisp gold, steel & glossy bar reflections
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    // 3-Point Warm / Cool Studio Lighting Rig
    const hemi = new THREE.HemisphereLight('#dbeafe', '#1e293b', 0.72);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff6e5', 2.0);
    key.position.set(6.5, 9.5, 7.5);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 28;
      key.shadow.camera.left = -7;
      key.shadow.camera.right = 7;
      key.shadow.camera.top = 7;
      key.shadow.camera.bottom = -7;
      key.shadow.bias = -0.0004;
    }
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#60a5fa', 0.95);
    rim.position.set(-7, 5, -6);
    this.scene.add(rim);

    // Subtle dark studio ground plane with clean circular horizon fade
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 64),
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.72,
        metalness: 0.2,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(20, 24, '#1e3a5f', '#152238');
    grid.position.y = 0.002;
    this.scene.add(grid);

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 16;
    this.controls.addEventListener('start', () => {
      this.gliding = false;
    });

    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createFinancialTextures(aniso);
    this.charTextures = createProceduralTextures(aniso);

    // Build all 7 isolated reusable financial & math asset modules
    this.coinsCtrl = buildGoldCoinsModule(this.textures);
    this.cratesCtrl = buildWoodenCratesModule(this.textures);
    this.growthCtrl = buildGrowthLossModule(this.textures);
    this.factoryCtrl = buildFactoryModule(this.textures, callbacks.onFactoryTelemetry);
    this.chairsCtrl = buildChairsModule(this.textures, this.charTextures);
    this.redistCtrl = buildRedistributionModule(this.textures, callbacks.onRedistributionTelemetry);
    this.ageCtrl = buildAgeTimelinesModule(this.textures, this.charTextures, callbacks.onAgeTelemetry);

    this.assetRoots = {
      coins: this.coinsCtrl.root,
      crates: this.cratesCtrl.root,
      growth: this.growthCtrl.root,
      factory: this.factoryCtrl.root,
      chairs: this.chairsCtrl.root,
      redistribution: this.redistCtrl.root,
      ages: this.ageCtrl.root,
    };

    for (const root of Object.values(this.assetRoots)) {
      this.scene.add(root);
    }

    this.setAssetAndView('factory', 'iso', true);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.tick(this.lastTime);
  }

  private handleResize(): void {
    const w = this.container.clientWidth || 1000;
    const h = this.container.clientHeight || 700;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  setAssetAndView(asset: FinancialAssetId, view: FinancialViewId, instant = false): void {
    this.activeAsset = asset;
    for (const [id, root] of Object.entries(this.assetRoots)) {
      root.visible = id === asset;
    }
    const preset = CAMERA_PRESETS[asset][view];
    this.camGoalPos.set(...preset.pos);
    this.camGoalTarget.set(...preset.target);
    if (instant) {
      this.camera.position.copy(this.camGoalPos);
      this.controls.target.copy(this.camGoalTarget);
      this.controls.update();
      this.gliding = false;
    } else {
      this.gliding = true;
    }
  }

  // Coins API
  setCoinCounts(counts: [number, number, number, number]) { this.coinsCtrl.setStackCounts(counts); }
  setCoinSpread(spread: boolean) { this.coinsCtrl.setSpread(spread); }
  setCoinShowValue(show: boolean) { this.coinsCtrl.setShowValue(show); }

  // Crates API
  setCratesGrouped(grouped: boolean) { this.cratesCtrl.setGroupedInTrays(grouped); }
  setCratesShowLabels(show: boolean) { this.cratesCtrl.setShowLabels(show); }

  // Growth / Loss API
  triggerGrowthAnim() { this.growthCtrl.triggerGrowthAnim(); }
  triggerDeclineAnim() { this.growthCtrl.triggerDeclineAnim(); }
  triggerGrowthBarAnim(side: 'growth' | 'decline', idx: number) { this.growthCtrl.triggerBarAnim(side, idx); }
  setGrowthBarConfig(side: 'growth' | 'decline', idx: number, val: number, pct?: number) {
    this.growthCtrl.setBarConfig(side, idx, val, pct);
  }
  setGrowthMaxScale(maxVal: number) { this.growthCtrl.setMaxScale(maxVal); }
  setGrowthSpeed(speed: number) { this.growthCtrl.setSpeed(speed); }
  setGrowthEasing(mode: GrowthEasingMode) { this.growthCtrl.setEasing(mode); }
  resetGrowthDefaults() { this.growthCtrl.resetDefaults(); }
  setGrowthCompareMode(compare: boolean) { this.growthCtrl.setCompareMode(compare); }
  setGrowthShowPercent(show: boolean) { this.growthCtrl.setShowPercent(show); }

  // Factory API
  setFactoryRunning(running: boolean) { this.factoryCtrl.setRunning(running); }
  setFactoryRate(rate: number) { this.factoryCtrl.setOutputRate(rate); }
  setFactoryMachines(count: 1 | 2) { this.factoryCtrl.setMachineCount(count); }
  resetFactoryCounter() { this.factoryCtrl.resetCounter(); }

  // Chairs API
  setChairsSeatedCount(count: number) { this.chairsCtrl.setSeatedCount(count); }
  setChairsSelectK(k: number) { this.chairsCtrl.setSelectK(k); }
  setChairsHighlightGroups(on: boolean) { this.chairsCtrl.setHighlightGroups(on); }
  rearrangeChairs() { this.chairsCtrl.rearrangeOrder(); }

  // Redistribution API
  adjustTowerValue(index: number, delta: number) { this.redistCtrl.setValueAt(index, delta); }
  setRedistHighlight(mode: 'none' | 'above-below') { this.redistCtrl.setHighlightMode(mode); }
  animateRedistribution() { this.redistCtrl.animateRedistribution(); }
  resetRedistribution() { this.redistCtrl.resetDefaults(); }

  // Age Timelines API
  setAgeYearsOffset(years: number) { this.ageCtrl.setYearsOffset(years); }
  setFatherAge(age: number) { this.ageCtrl.setFatherAge(age); }
  setSonAge(age: number) { this.ageCtrl.setSonAge(age); }
  setAgeBases(father: number, son: number) { this.ageCtrl.setBaseAges(father, son); }
  setAgeFocusMode(mode: AgeFocusMode) { this.ageCtrl.setFocusMode(mode); }
  setAgeShowCubes(show: boolean) { this.ageCtrl.setShowComparisonCubes(show); }

  private tick = (now: number) => {
    this.rafId = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.gliding) {
      const k = Math.min(1, dt * 6);
      this.camera.position.lerp(this.camGoalPos, k);
      this.controls.target.lerp(this.camGoalTarget, k);
      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.02 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.02
      ) {
        this.gliding = false;
      }
    }
    this.controls.update();

    switch (this.activeAsset) {
      case 'coins': this.coinsCtrl.update(dt); break;
      case 'crates': this.cratesCtrl.update(dt); break;
      case 'growth': this.growthCtrl.update(dt); break;
      case 'factory': this.factoryCtrl.update(dt); break;
      case 'chairs': this.chairsCtrl.update(dt); break;
      case 'redistribution': this.redistCtrl.update(dt); break;
      case 'ages': this.ageCtrl.update(dt); break;
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (!m) continue;
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) std.map.dispose();
          m.dispose();
        }
      }
    });
    this.textures.dispose();
    this.charTextures.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
