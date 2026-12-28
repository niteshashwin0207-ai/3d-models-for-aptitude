import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CharacterConfig,
  LightingMood,
  TurntableAngle,
  ViewMode,
  WorkAction,
} from '../types/character';
import { syncPropsForAction, updateCharacterAnimation } from './characterAnimator';
import { buildCharacterRig, CharacterRig } from './characterEngine';
import { buildSiteProps, SitePropsResult } from './props';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { WorkParticleSystem } from './workParticles';

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface SceneCallbacks {
  onSelectCharacter: (id: string) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

// Pre-allocated scratch vectors for zero-GC animation loop
const _targetPos = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _mouse = new THREE.Vector2();

const MOOD_PRESETS: Record<
  LightingMood,
  {
    bg: string;
    fogDensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    keyColor: string;
    keyIntensity: number;
    rimColor: string;
    rimIntensity: number;
    exposure: number;
    groundTint: string;
  }
> = {
  studio: {
    bg: '#1c2638',
    fogDensity: 0.022,
    hemiSky: '#a8c2e8',
    hemiGround: '#242b38',
    hemiIntensity: 0.72,
    keyColor: '#fff0d8',
    keyIntensity: 2.1,
    rimColor: '#60a5fa',
    rimIntensity: 0.75,
    exposure: 0.94,
    groundTint: '#1f293b',
  },
  daylight: {
    bg: '#b8cee3',
    fogDensity: 0.017,
    hemiSky: '#d4e6fa',
    hemiGround: '#665f55',
    hemiIntensity: 0.92,
    keyColor: '#fff3d6',
    keyIntensity: 2.15,
    rimColor: '#93c5fd',
    rimIntensity: 0.45,
    exposure: 0.9,
    groundTint: '#7f8ea0',
  },
  dusk: {
    bg: '#101826',
    fogDensity: 0.025,
    hemiSky: '#5872a3',
    hemiGround: '#1e1613',
    hemiIntensity: 0.56,
    keyColor: '#ffcf8f',
    keyIntensity: 2.2,
    rimColor: '#3b82f6',
    rimIntensity: 1.0,
    exposure: 0.96,
    groundTint: '#121a28',
  },
};

export class CharacterLabScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private site: SitePropsResult;
  private particles: WorkParticleSystem;
  private rigs = new Map<string, CharacterRig>();
  private raycaster = new THREE.Raycaster();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private lastHoverCheck = 0;

  // Lighting refs
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  // Interaction state
  private selectedId = 'worker-orange';
  private viewMode: ViewMode = 'city';
  private turntableAngle: TurntableAngle = 'hero';
  private playing = true;
  private speed = 1.0;
  private cameraTransitionActive = true;
  private pointerDownPos = { x: 0, y: 0 };
  private autoRotateTurntable = false;

  // Bound event listeners for clean removal
  private handleResize: () => void;
  private handlePointerDown: (e: PointerEvent) => void;
  private handlePointerUp: (e: PointerEvent) => void;
  private handlePointerMove: (e: PointerEvent) => void;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;

  constructor(
    container: HTMLElement,
    initialCharacters: CharacterConfig[],
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // WebGL Renderer with software-WebGL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(MOOD_PRESETS.studio.bg);
    this.fog = new THREE.FogExp2(MOOD_PRESETS.studio.bg, MOOD_PRESETS.studio.fogDensity);
    this.scene.fog = this.fog;

    // Studio IBL reflections via RoomEnvironment (tempered so dark fabrics stay rich)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 140);
    this.camera.position.set(0.6, 6.2, 13.8);

    // OrbitControls with damping (disabled on software WebGL for snappy stability)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 28;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.target.set(-0.2, 1.05, 0.4);
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    // Three-point warm/cool studio lighting rig
    this.hemiLight = new THREE.HemisphereLight('#c7d9f5', '#3b4252', 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff0d8', 2.35);
    this.keyLight.position.set(9.5, 14.5, 10.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 42;
    const d = 12;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.95);
    this.rimLight.position.set(-10, 7.5, -9);
    this.scene.add(this.rimLight);

    // Procedural Textures & Composite Construction Props
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.site = buildSiteProps(this.textures);
    this.scene.add(this.site.group);
    this.scene.add(this.site.turntablePedestal);

    // Live gravity-driven sand & mortar dust particle pool
    this.particles = new WorkParticleSystem();
    this.scene.add(this.particles.mesh);

    // Raycaster strictly targeting character proxy layer 1
    this.raycaster.layers.set(1);

    // Build initial characters
    this.syncCharacters(initialCharacters);
    this.setSelectedCharacter(this.selectedId, false);
    this.setLightingMood('studio');
    this.setCameraPreset('city');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.handleResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this.handlePointerDown = (e: PointerEvent) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    };

    this.handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return; // ignore drags
      const rect = this.renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(_mouse, this.camera);
      const proxies: THREE.Object3D[] = [];
      this.rigs.forEach((rig) => {
        if (rig.root.visible) proxies.push(rig.hitProxy);
      });
      const hits = this.raycaster.intersectObjects(proxies, false);
      if (hits.length > 0) {
        const cid = hits[0].object.userData.characterId as string;
        if (cid) {
          this.callbacks.onSelectCharacter(cid);
        }
      }
    };

    this.handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - this.lastHoverCheck < 55) return;
      this.lastHoverCheck = now;
      const rect = this.renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(_mouse, this.camera);
      const proxies: THREE.Object3D[] = [];
      this.rigs.forEach((rig) => {
        if (rig.root.visible) proxies.push(rig.hitProxy);
      });
      const hits = this.raycaster.intersectObjects(proxies, false);
      this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    this.handleContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost();
    };
    this.handleContextRestored = () => {
      this.callbacks.onContextRestored();
    };

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.lastTime = performance.now();
    this.tick();
  }

  public syncCharacters(configs: CharacterConfig[]) {
    const incomingIds = new Set(configs.map((c) => c.id));

    // Remove deleted custom characters
    this.rigs.forEach((rig, id) => {
      if (!incomingIds.has(id)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.rigs.delete(id);
      }
    });

    // Add or update existing rigs
    for (const cfg of configs) {
      const existing = this.rigs.get(cfg.id);
      if (!existing) {
        const rig = buildCharacterRig(cfg, this.textures);
        rig.root.position.set(cfg.homeX, 0, cfg.homeZ);
        rig.root.rotation.y = cfg.homeYaw;
        syncPropsForAction(rig, cfg.action);
        this.scene.add(rig.root);
        this.rigs.set(cfg.id, rig);
      } else {
        const needsRebuild =
          existing.config.outfit !== cfg.outfit ||
          existing.config.skinColor !== cfg.skinColor ||
          existing.config.hairStyle !== cfg.hairStyle ||
          existing.config.hairColor !== cfg.hairColor ||
          existing.config.hasHardHat !== cfg.hasHardHat ||
          existing.config.hardHatColor !== cfg.hardHatColor ||
          existing.config.hasGlasses !== cfg.hasGlasses ||
          existing.config.hasHeadset !== cfg.hasHeadset ||
          existing.config.hasMustache !== cfg.hasMustache ||
          existing.config.hasToolBelt !== cfg.hasToolBelt ||
          existing.config.hasBackpack !== cfg.hasBackpack ||
          existing.config.hasGloves !== cfg.hasGloves ||
          existing.config.primaryColor !== cfg.primaryColor ||
          existing.config.secondaryColor !== cfg.secondaryColor ||
          existing.config.pantsColor !== cfg.pantsColor ||
          existing.config.shoeColor !== cfg.shoeColor ||
          existing.config.scale !== cfg.scale;

        if (needsRebuild) {
          const prevPos = existing.root.position.clone();
          const prevRotY = existing.root.rotation.y;
          const prevTime = existing.animTime;
          this.scene.remove(existing.root);
          existing.dispose();

          const rebuilt = buildCharacterRig(cfg, this.textures);
          rebuilt.root.position.copy(prevPos);
          rebuilt.root.rotation.y = prevRotY;
          rebuilt.animTime = prevTime;
          syncPropsForAction(rebuilt, cfg.action);
          this.scene.add(rebuilt.root);
          this.rigs.set(cfg.id, rebuilt);
        } else {
          existing.config = { ...cfg };
          syncPropsForAction(existing, cfg.action);
        }
      }
    }

    this.applyVisibilityMode();
    this.updateSelectionRings();
  }

  public setSelectedCharacter(id: string, focusCamera = true) {
    this.selectedId = id;
    this.updateSelectionRings();
    this.applyVisibilityMode();
    if (focusCamera) {
      if (this.viewMode === 'turntable') {
        this.setTurntableAngle(this.turntableAngle);
      } else if (this.viewMode === 'focus') {
        this.cameraTransitionActive = true;
      }
    }
  }

  public setCharacterAction(id: string, action: WorkAction) {
    const rig = this.rigs.get(id);
    if (!rig) return;
    rig.config.action = action;
    syncPropsForAction(rig, action);
  }

  public setViewMode(mode: ViewMode) {
    this.viewMode = mode;
    this.applyVisibilityMode();
    this.setCameraPreset(mode);
  }

  public setTurntableAngle(angle: TurntableAngle) {
    this.turntableAngle = angle;
    this.autoRotateTurntable = false;
    if (this.viewMode === 'turntable') {
      this.cameraTransitionActive = true;
      const rig = this.rigs.get(this.selectedId);
      if (rig) {
        if (angle === 'front') rig.root.rotation.y = 0;
        else if (angle === 'side') rig.root.rotation.y = Math.PI / 2;
        else if (angle === 'back') rig.root.rotation.y = Math.PI;
        else rig.root.rotation.y = 0.42;
      }
      _camGoalTarget.set(0, 1.15, 0);
      _camGoalPos.set(0, 1.55, 4.1);
    }
  }

  public setAutoRotateTurntable(enabled: boolean) {
    this.autoRotateTurntable = enabled;
  }

  public setLightingMood(mood: LightingMood) {
    const p = MOOD_PRESETS[mood];
    this.scene.background = new THREE.Color(p.bg);
    this.fog.color.set(p.bg);
    this.fog.density = p.fogDensity;
    this.hemiLight.color.set(p.hemiSky);
    this.hemiLight.groundColor.set(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.keyLight.color.set(p.keyColor);
    this.keyLight.intensity = p.keyIntensity;
    this.rimLight.color.set(p.rimColor);
    this.rimLight.intensity = p.rimIntensity;
    this.renderer.toneMappingExposure = p.exposure;
    const hg = this.site.group.getObjectByName('horizon-ground');
    if (hg instanceof THREE.Mesh && hg.material instanceof THREE.MeshStandardMaterial) {
      hg.material.color.set(p.groundTint);
    }
  }

  public setPlaying(playing: boolean) {
    this.playing = playing;
  }

  public setSpeed(speed: number) {
    this.speed = speed;
  }

  public setCameraPreset(mode: ViewMode) {
    this.cameraTransitionActive = true;
    if (mode === 'city') {
      _camGoalTarget.set(-0.2, 1.0, 0.45);
      _camGoalPos.set(0.7, 5.9, 13.4);
    } else if (mode === 'turntable') {
      this.setTurntableAngle(this.turntableAngle);
    } else {
      const rig = this.rigs.get(this.selectedId);
      if (rig) {
        _targetPos.copy(rig.root.position);
        _camGoalTarget.set(_targetPos.x, 1.05 * rig.config.scale, _targetPos.z);
        const yaw = rig.root.rotation.y;
        _camGoalPos.set(
          _targetPos.x + Math.sin(yaw + 0.45) * 3.8,
          2.15,
          _targetPos.z + Math.cos(yaw + 0.45) * 3.8,
        );
      }
    }
  }

  private applyVisibilityMode() {
    const isTT = this.viewMode === 'turntable';
    this.site.group.visible = !isTT;
    this.site.turntablePedestal.visible = isTT;

    if (isTT) {
      this.scene.add(this.site.wheelbarrow);
      const selRig = this.rigs.get(this.selectedId);
      this.site.wheelbarrow.visible = selRig?.config.action === 'wheelbarrow';
    } else {
      this.site.group.add(this.site.wheelbarrow);
      this.site.wheelbarrow.visible = true;
    }

    this.rigs.forEach((rig, id) => {
      rig.root.visible = !isTT || id === this.selectedId;
    });
  }

  private updateSelectionRings() {
    this.rigs.forEach((rig, id) => {
      rig.selectionRing.visible = this.viewMode !== 'turntable' && id === this.selectedId;
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const animDt = this.playing ? rawDt * this.speed : 0;

    // Track if anyone is pushing the wheelbarrow or actively building the brick wall
    let wheelbarrowDriverId: string | null = null;
    let anyoneBuilding = false;
    this.rigs.forEach((rig, id) => {
      if (rig.root.visible && rig.config.action === 'wheelbarrow') {
        wheelbarrowDriverId = id;
      }
      if (rig.root.visible && rig.config.action === 'build') {
        anyoneBuilding = true;
      }
    });

    if (!wheelbarrowDriverId && this.viewMode !== 'turntable') {
      this.site.wheelbarrow.position.lerp(this.site.wheelbarrowRestPos, 1 - Math.exp(-5 * rawDt));
      this.site.wheelbarrow.rotation.y = THREE.MathUtils.damp(this.site.wheelbarrow.rotation.y, -0.65, 5, rawDt);
    }

    if (!anyoneBuilding && this.viewMode !== 'turntable') {
      this.site.wallMortarBed.visible = true;
      this.site.wallMortarBed.scale.x = 1;
      this.site.wallMortarBed.position.x = 0.56;
    }

    // Track handoff pairing for cooperative brick passing (Image 2 Characters card!)
    let handoffCount = 0;

    this.rigs.forEach((rig, id) => {
      if (!rig.root.visible && this.viewMode === 'turntable') return;

      let activeStation: { x: number; z: number; yaw: number; sitSeatY?: number } | undefined;

      if (rig.config.action === 'build') {
        activeStation = this.site.stations.buildWall;
      } else if (rig.config.action === 'shovel') {
        activeStation = this.site.stations.sandPile;
      } else if (rig.config.action === 'sit') {
        activeStation = this.site.stations.sitBlock;
      } else if (rig.config.action === 'handoff') {
        activeStation = handoffCount === 0 ? this.site.stations.handoffA : this.site.stations.handoffB;
        handoffCount++;
      } else if (rig.config.atDesk && (rig.config.action === 'present' || rig.config.action === 'wave' || rig.config.action === 'idle')) {
        activeStation = this.site.stations.desk;
      }

      updateCharacterAnimation(rig, {
        dt: animDt,
        isTurntable: this.viewMode === 'turntable',
        isSelected: id === this.selectedId,
        wheelbarrow: id === wheelbarrowDriverId ? this.site.wheelbarrow : null,
        wheelbarrowWheel: id === wheelbarrowDriverId ? this.site.wheelbarrowWheel : null,
        wheelbarrowGripL: id === wheelbarrowDriverId ? this.site.wheelbarrowGripL : null,
        wheelbarrowGripR: id === wheelbarrowDriverId ? this.site.wheelbarrowGripR : null,
        wallMortarBed: rig.config.action === 'build' ? this.site.wallMortarBed : null,
        particles: {
          emitSand: (origin, vel, count) => this.particles.emitSand(origin, vel, count),
          emitMortar: (origin, count) => this.particles.emitMortar(origin, count),
        },
        activeStation,
      });

      if (this.viewMode === 'turntable' && id === this.selectedId && this.autoRotateTurntable) {
        rig.root.rotation.y += rawDt * 0.72;
      }
    });

    if (animDt > 0) {
      this.particles.update(animDt);
    }

    // Smooth camera glide in Focus mode following selected moving character
    if (this.viewMode === 'focus' && this.cameraTransitionActive) {
      const sel = this.rigs.get(this.selectedId);
      if (sel) {
        _targetPos.copy(sel.root.position);
        _camGoalTarget.set(_targetPos.x, 1.05 * sel.config.scale, _targetPos.z);
        const yaw = sel.root.rotation.y;
        _camGoalPos.set(
          _targetPos.x + Math.sin(yaw + 0.45) * 3.85,
          2.15,
          _targetPos.z + Math.cos(yaw + 0.45) * 3.85,
        );
      }
    }

    if (this.cameraTransitionActive) {
      const alpha = 1 - Math.exp(-5.5 * rawDt);
      this.camera.position.lerp(_camGoalPos, alpha);
      this.controls.target.lerp(_camGoalTarget, alpha);
      if (
        this.camera.position.distanceToSquared(_camGoalPos) < 0.002 &&
        this.controls.target.distanceToSquared(_camGoalTarget) < 0.002 &&
        this.viewMode !== 'focus'
      ) {
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.rigs.forEach((rig) => rig.dispose());
    this.rigs.clear();
    this.particles.dispose();
    this.site.dispose();
    this.textures.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
