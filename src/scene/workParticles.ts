import * as THREE from 'three';

interface Grain {
  active: boolean;
  life: number;
  maxLife: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  kind: 'sand' | 'mortar';
}

const MAX_GRAINS = 120;
const GRAVITY = -9.8;

/**
 * Lightweight zero-GC InstancedMesh particle pool for realistic falling sand grains
 * when shoveling and fine mortar dust flecks when troweling the brick wall.
 */
export class WorkParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private grains: Grain[] = [];
  private cursor = 0;
  private mat4 = new THREE.Matrix4();
  private pos = new THREE.Vector3();
  private quat = new THREE.Quaternion();
  private scl = new THREE.Vector3();
  private color = new THREE.Color();

  constructor() {
    const geo = new THREE.DodecahedronGeometry(0.032, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.94,
      metalness: 0.0,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_GRAINS);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_GRAINS; i++) {
      this.grains.push({
        active: false,
        life: 0,
        maxLife: 1,
        px: 0,
        py: -10,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0,
        kind: 'sand',
      });
      this.mat4.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, this.mat4);
      this.color.set('#d9b583');
      this.mesh.setColorAt(i, this.color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitSand(origin: THREE.Vector3, baseVel: THREE.Vector3, count = 3) {
    const shades = ['#d9b583', '#e2c290', '#caa067', '#d4ad75'];
    for (let i = 0; i < count; i++) {
      const g = this.grains[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_GRAINS;
      g.active = true;
      g.kind = 'sand';
      g.life = 0;
      g.maxLife = 0.72 + Math.random() * 0.35;
      g.px = origin.x + (Math.random() - 0.5) * 0.14;
      g.py = origin.y + (Math.random() - 0.5) * 0.06;
      g.pz = origin.z + (Math.random() - 0.5) * 0.14;
      g.vx = baseVel.x + (Math.random() - 0.5) * 0.55;
      g.vy = baseVel.y + (Math.random() - 0.3) * 0.45;
      g.vz = baseVel.z + (Math.random() - 0.5) * 0.55;
      g.scale = 0.65 + Math.random() * 0.75;
      this.color.set(shades[i % shades.length]);
      this.mesh.setColorAt(this.cursor === 0 ? MAX_GRAINS - 1 : this.cursor - 1, this.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitMortar(origin: THREE.Vector3, count = 3) {
    const shades = ['#d5d1c8', '#c4bfb5', '#dfdbd2'];
    for (let i = 0; i < count; i++) {
      const g = this.grains[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_GRAINS;
      g.active = true;
      g.kind = 'mortar';
      g.life = 0;
      g.maxLife = 0.48 + Math.random() * 0.25;
      g.px = origin.x + (Math.random() - 0.5) * 0.12;
      g.py = origin.y + Math.random() * 0.04;
      g.pz = origin.z + (Math.random() - 0.5) * 0.1;
      g.vx = (Math.random() - 0.5) * 0.35;
      g.vy = 0.25 + Math.random() * 0.35;
      g.vz = (Math.random() - 0.5) * 0.35;
      g.scale = 0.45 + Math.random() * 0.45;
      this.color.set(shades[i % shades.length]);
      this.mesh.setColorAt(this.cursor === 0 ? MAX_GRAINS - 1 : this.cursor - 1, this.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number) {
    let anyDirty = false;
    for (let i = 0; i < MAX_GRAINS; i++) {
      const g = this.grains[i];
      if (!g.active) continue;
      anyDirty = true;
      g.life += dt;
      if (g.life >= g.maxLife) {
        g.active = false;
        this.mat4.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, this.mat4);
        continue;
      }

      const grav = g.kind === 'sand' ? GRAVITY : GRAVITY * 0.32;
      g.vy += grav * dt;
      g.px += g.vx * dt;
      g.py += g.vy * dt;
      g.pz += g.vz * dt;

      // Ground stop with gentle scatter friction
      if (g.py < 0.025) {
        g.py = 0.025;
        g.vy = Math.abs(g.vy) * 0.18;
        g.vx *= 0.6;
        g.vz *= 0.6;
      }

      const fade = 1 - Math.max(0, (g.life - g.maxLife * 0.65) / (g.maxLife * 0.35));
      const s = g.scale * fade;
      this.pos.set(g.px, g.py, g.pz);
      this.scl.setScalar(s);
      this.mat4.compose(this.pos, this.quat, this.scl);
      this.mesh.setMatrixAt(i, this.mat4);
    }
    if (anyDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
