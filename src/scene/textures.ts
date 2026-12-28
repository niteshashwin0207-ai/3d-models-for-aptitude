import * as THREE from 'three';

export interface ProceduralTextureSet {
  contactShadow: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteRough: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  plaza: THREE.CanvasTexture;
  walnutWood: THREE.CanvasTexture;
  patternifyLogo: THREE.CanvasTexture;
  patternifyBadge: THREE.CanvasTexture;
  cautionSign: THREE.CanvasTexture;
  cementBag: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  const created: THREE.Texture[] = [];

  const reg = (canvas: HTMLCanvasElement, isColor: boolean, repeat?: [number, number]) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = aniso;
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
    }
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 1. Soft radial contact shadow
  const [csC, cs] = makeCanvas(128, 128);
  const grad = cs.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 12, 22, 0.58)');
  grad.addColorStop(0.55, 'rgba(8, 12, 22, 0.24)');
  grad.addColorStop(1, 'rgba(8, 12, 22, 0.0)');
  cs.fillStyle = grad;
  cs.fillRect(0, 0, 128, 128);
  const contactShadow = reg(csC, true);

  // 2. Running-bond terracotta brick diffuse + bump
  const [brC, br] = makeCanvas(256, 256);
  const [brBC, brB] = makeCanvas(256, 256);
  const randBrick = seededNoise(13);
  br.fillStyle = '#c8c3b8';
  br.fillRect(0, 0, 256, 256);
  brB.fillStyle = '#303030';
  brB.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const rowH = 256 / rows;
  const colW = 256 / cols;
  const mortar = 4;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW / 2;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + mortar / 2;
      const y = r * rowH + mortar / 2;
      const w = colW - mortar;
      const h = rowH - mortar;
      const v = randBrick();
      const red = Math.floor(194 + (v - 0.5) * 32);
      const green = Math.floor(96 + (v - 0.5) * 26);
      const blue = Math.floor(42 + (v - 0.5) * 18);
      br.fillStyle = `rgb(${red},${green},${blue})`;
      br.fillRect(x, y, w, h);

      // Subtle bevel edge
      br.fillStyle = 'rgba(255,220,180,0.12)';
      br.fillRect(x, y, w, 2);
      br.fillStyle = 'rgba(40,12,0,0.16)';
      br.fillRect(x, y + h - 2, w, 2);

      const bv = Math.floor(195 + (v - 0.5) * 40);
      brB.fillStyle = `rgb(${bv},${bv},${bv})`;
      brB.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  const brickWall = reg(brC, true, [2, 1.5]);
  const brickBump = reg(brBC, false, [2, 1.5]);

  // 3. Cast concrete diffuse + roughness
  const [coC, co] = makeCanvas(256, 256);
  const [coRC, coR] = makeCanvas(256, 256);
  const randConc = seededNoise(42);
  co.fillStyle = '#aeb4bd';
  co.fillRect(0, 0, 256, 256);
  coR.fillStyle = '#d4d4d4';
  coR.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4200; i++) {
    const x = randConc() * 256;
    const y = randConc() * 256;
    const s = 1 + randConc() * 4;
    const shade = 152 + Math.floor(randConc() * 42);
    co.fillStyle = `rgba(${shade},${shade + 2},${shade + 6},0.16)`;
    co.fillRect(x, y, s, s);
    const rs = 175 + Math.floor(randConc() * 65);
    coR.fillStyle = `rgba(${rs},${rs},${rs},0.22)`;
    coR.fillRect(x, y, s, s);
  }
  // subtle formwork seams
  co.strokeStyle = 'rgba(70, 78, 90, 0.2)';
  co.lineWidth = 2;
  co.strokeRect(1, 1, 254, 127);
  co.strokeRect(1, 128, 254, 127);
  const concrete = reg(coC, true, [2, 2]);
  const concreteRough = reg(coRC, false, [2, 2]);

  // 4. Granular warm construction sand
  const [saC, sa] = makeCanvas(256, 256);
  const [saBC, saB] = makeCanvas(256, 256);
  const randSand = seededNoise(88);
  sa.fillStyle = '#d9b583';
  sa.fillRect(0, 0, 256, 256);
  saB.fillStyle = '#808080';
  saB.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const x = randSand() * 256;
    const y = randSand() * 256;
    const sz = 1 + randSand() * 2.2;
    const d = (randSand() - 0.5) * 44;
    sa.fillStyle = `rgb(${217 + d},${181 + d * 0.9},${131 + d * 0.7})`;
    sa.fillRect(x, y, sz, sz);
    const bv = Math.floor(128 + d * 2.2);
    saB.fillStyle = `rgb(${bv},${bv},${bv})`;
    saB.fillRect(x, y, sz, sz);
  }
  const sand = reg(saC, true, [2, 2]);
  const sandBump = reg(saBC, false, [2, 2]);

  // 5. Modular plaza stone tile grid
  const [plC, pl] = makeCanvas(512, 512);
  const randPlaza = seededNoise(7);
  pl.fillStyle = '#334155';
  pl.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let gx = 0; gx < 512; gx += step) {
    for (let gy = 0; gy < 512; gy += step) {
      const tint = (randPlaza() - 0.5) * 14;
      const r = Math.floor(64 + tint);
      const g = Math.floor(76 + tint);
      const b = Math.floor(94 + tint);
      pl.fillStyle = `rgb(${r},${g},${b})`;
      pl.fillRect(gx + 2, gy + 2, step - 4, step - 4);
      pl.fillStyle = 'rgba(255,255,255,0.04)';
      pl.fillRect(gx + 2, gy + 2, step - 4, 2);
    }
  }
  const plaza = reg(plC, true, [7, 7]);

  // 6. Warm walnut desk wood grain
  const [woC, wo] = makeCanvas(256, 256);
  const randWood = seededNoise(19);
  wo.fillStyle = '#8b5e3c';
  wo.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.08) * 12 + (randWood() - 0.5) * 14;
    wo.fillStyle = `rgba(${110 + wave},${70 + wave * 0.6},${42 + wave * 0.4},0.45)`;
    wo.fillRect(0, y, 256, 2);
  }
  const walnutWood = reg(woC, true, [1, 1]);

  // 7. Patternify amber "P" emblem for tablet screen & mug
  const [lgC, lg] = makeCanvas(256, 256);
  lg.fillStyle = '#18202c';
  lg.fillRect(0, 0, 256, 256);
  lg.strokeStyle = '#f59e0b';
  lg.lineWidth = 10;
  lg.strokeRect(20, 20, 216, 216);
  lg.fillStyle = '#f59e0b';
  lg.font = 'bold 148px sans-serif';
  lg.textAlign = 'center';
  lg.textBaseline = 'middle';
  lg.fillText('P', 128, 134);
  const patternifyLogo = reg(lgC, true);

  // 8. Small waistcoat "P" badge
  const [bgC, bg] = makeCanvas(128, 128);
  bg.clearRect(0, 0, 128, 128);
  bg.fillStyle = '#f59e0b';
  bg.font = 'bold 92px sans-serif';
  bg.textAlign = 'center';
  bg.textBaseline = 'middle';
  bg.fillText('P', 64, 68);
  const patternifyBadge = reg(bgC, true);

  // 9. Yellow Caution A-Frame Sign
  const [caC, ca] = makeCanvas(256, 256);
  ca.fillStyle = '#f59e0b';
  ca.fillRect(0, 0, 256, 256);
  ca.strokeStyle = '#1e293b';
  ca.lineWidth = 10;
  ca.strokeRect(12, 12, 232, 232);
  ca.beginPath();
  ca.moveTo(128, 52);
  ca.lineTo(196, 172);
  ca.lineTo(60, 172);
  ca.closePath();
  ca.fillStyle = '#fef3c7';
  ca.fill();
  ca.strokeStyle = '#1e293b';
  ca.lineWidth = 10;
  ca.stroke();
  ca.fillStyle = '#1e293b';
  ca.font = 'bold 80px sans-serif';
  ca.textAlign = 'center';
  ca.fillText('!', 128, 158);
  ca.font = 'bold 30px sans-serif';
  ca.fillText('WORK ZONE', 128, 214);
  const cautionSign = reg(caC, true);

  // 10. Woven cement bag
  const [cmC, cm] = makeCanvas(256, 128);
  cm.fillStyle = '#9aa3b0';
  cm.fillRect(0, 0, 256, 128);
  cm.fillStyle = '#3b4f6e';
  cm.fillRect(0, 44, 256, 16);
  cm.fillRect(0, 70, 256, 6);
  cm.fillStyle = 'rgba(255,255,255,0.16)';
  for (let y = 0; y < 128; y += 6) {
    cm.fillRect(0, y, 256, 1);
  }
  const cementBag = reg(cmC, true);

  return {
    contactShadow,
    brickWall,
    brickBump,
    concrete,
    concreteRough,
    sand,
    sandBump,
    plaza,
    walnutWood,
    patternifyLogo,
    patternifyBadge,
    cautionSign,
    cementBag,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
