import * as THREE from 'three';

export interface TransportTextures {
  woodPlanks: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  wakeFoam: THREE.CanvasTexture;
  ballast: THREE.CanvasTexture;
  ballastBump: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  platformSign: THREE.CanvasTexture;
  chevronArrow: THREE.CanvasTexture;
  coachWindowGrad: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function setupRepeat(tex: THREE.CanvasTexture, rx: number, ry: number, srgb = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTransportTextures(): TransportTextures {
  const all: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    all.push(t);
    return t;
  };

  // === Warm Horizontal Wooden Planks (Boat Hull #92400E) ===
  const [wc, wctx] = makeCanvas(512, 512);
  const [wbc, wbctx] = makeCanvas(512, 512);
  wctx.fillStyle = '#92400e';
  wctx.fillRect(0, 0, 512, 512);
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const shade = (i % 3) * 8 - 8;
    wctx.fillStyle = `rgb(${152 + shade}, ${72 + Math.floor(shade * 0.6)}, ${18 + Math.floor(shade * 0.3)})`;
    wctx.fillRect(0, y + 2, 512, ph - 4);

    // Subtle wood grain waves
    for (let g = 0; g < 18; g++) {
      const gy = y + 4 + (g / 18) * (ph - 8);
      wctx.strokeStyle = g % 2 === 0 ? 'rgba(69, 26, 3, 0.22)' : 'rgba(217, 119, 6, 0.16)';
      wctx.lineWidth = 1.5;
      wctx.beginPath();
      for (let x = 0; x <= 512; x += 24) {
        const wave = Math.sin(x * 0.025 + i * 1.7 + g) * 2.2;
        if (x === 0) wctx.moveTo(x, gy + wave);
        else wctx.lineTo(x, gy + wave);
      }
      wctx.stroke();

      wbctx.strokeStyle = g % 2 === 0 ? '#686868' : '#969696';
      wbctx.lineWidth = 1.2;
      wbctx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        const wave = Math.sin(x * 0.025 + i * 1.7 + g) * 2;
        if (x === 0) wbctx.moveTo(x, gy + wave);
        else wbctx.lineTo(x, gy + wave);
      }
      wbctx.stroke();
    }

    // Crisp recessed caulk seam between planks
    wctx.fillStyle = '#451a03';
    wctx.fillRect(0, y, 512, 3);
    wbctx.fillStyle = '#252525';
    wbctx.fillRect(0, y, 512, 3);
  }
  const woodPlanks = track(setupRepeat(new THREE.CanvasTexture(wc), 2, 1, true));
  const woodBump = track(setupRepeat(new THREE.CanvasTexture(wbc), 2, 1, false));

  // === Rippled River Water (deep dark ocean blue) ===
  const [rc, rctx] = makeCanvas(512, 512);
  const [rbc, rbctx] = makeCanvas(512, 512);
  rctx.fillStyle = '#013463';
  rctx.fillRect(0, 0, 512, 512);
  rbctx.fillStyle = '#808080';
  rbctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 90; i++) {
    const x = (i * 71) % 512;
    const y = (i * 43) % 512;
    const len = 48 + (i % 5) * 22;
    const grad = rctx.createLinearGradient(x, y, x + len, y);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.5, i % 3 === 0 ? 'rgba(96, 200, 245, 0.24)' : 'rgba(14, 116, 194, 0.28)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    rctx.fillStyle = grad;
    rctx.fillRect(x, y, len, 6 + (i % 4) * 2);

    rbctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#5c5c5c';
    rbctx.beginPath();
    rbctx.ellipse(x + len * 0.5, y + 4, len * 0.45, 5, 0, 0, Math.PI * 2);
    rbctx.fill();
  }
  const waterRipple = track(setupRepeat(new THREE.CanvasTexture(rc), 2, 3, true));
  const waterBump = track(setupRepeat(new THREE.CanvasTexture(rbc), 2, 3, false));

  // === Soft White Wake Foam around Boat ===
  const [fc, fctx] = makeCanvas(512, 512);
  fctx.clearRect(0, 0, 512, 512);
  // Bow V-splash + trailing side foam ribbons
  fctx.save();
  fctx.translate(256, 400);
  for (let pass = 0; pass < 3; pass++) {
    fctx.strokeStyle = pass === 0 ? 'rgba(224,242,254,0.88)' : 'rgba(138,230,253,0.45)';
    fctx.lineWidth = pass === 0 ? 18 : 34;
    fctx.lineCap = 'round';
    fctx.beginPath();
    fctx.moveTo(0, -340);
    fctx.quadraticCurveTo(-78 - pass * 16, -210, -142 - pass * 22, 60);
    fctx.stroke();

    fctx.beginPath();
    fctx.moveTo(0, -340);
    fctx.quadraticCurveTo(78 + pass * 16, -210, 142 + pass * 22, 60);
    fctx.stroke();
  }
  // Stern turbulent wake trail
  const sternGrad = fctx.createLinearGradient(0, -120, 0, 100);
  sternGrad.addColorStop(0, 'rgba(240, 249, 255, 0.72)');
  sternGrad.addColorStop(1, 'rgba(138, 230, 253, 0.0)');
  fctx.fillStyle = sternGrad;
  fctx.beginPath();
  fctx.moveTo(-64, -130);
  fctx.lineTo(64, -130);
  fctx.lineTo(118, 95);
  fctx.lineTo(-118, 95);
  fctx.closePath();
  fctx.fill();
  fctx.restore();
  const wakeFoam = track(new THREE.CanvasTexture(fc));
  wakeFoam.colorSpace = THREE.SRGBColorSpace;

  // === Crushed Stone Ballast (#64748B) ===
  const [bc, bctx] = makeCanvas(256, 256);
  const [bbc, bbctx] = makeCanvas(256, 256);
  bctx.fillStyle = '#475569';
  bctx.fillRect(0, 0, 256, 256);
  bbctx.fillStyle = '#404040';
  bbctx.fillRect(0, 0, 256, 256);
  const stoneShades = ['#64748b', '#7c8b9e', '#526074', '#8694a8', '#5c6b7e'];
  for (let i = 0; i < 420; i++) {
    const sx = (i * 53) % 256;
    const sy = (i * 97) % 256;
    const r = 3 + (i % 5);
    bctx.fillStyle = stoneShades[i % stoneShades.length];
    bctx.fillRect(sx, sy, r + 1, r);
    bbctx.fillStyle = i % 2 === 0 ? '#b0b0b0' : '#707070';
    bbctx.fillRect(sx, sy, r + 1, r);
  }
  const ballast = track(setupRepeat(new THREE.CanvasTexture(bc), 4, 1, true));
  const ballastBump = track(setupRepeat(new THREE.CanvasTexture(bbc), 4, 1, false));

  // === Rich Dark Asphalt (darker charcoal, clearly lighter than jet-black car windows) ===
  const [ac, actx] = makeCanvas(256, 256);
  actx.fillStyle = '#1d2430';
  actx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = (i * 67) % 256;
    const y = (i * 89) % 256;
    actx.fillStyle = i % 2 === 0 ? 'rgba(100,116,139,0.12)' : 'rgba(2,6,23,0.28)';
    actx.fillRect(x, y, 2, 2);
  }
  const asphalt = track(setupRepeat(new THREE.CanvasTexture(ac), 3, 2, true));

  // === Platform 1 Railway Sign ===
  const [sc, sctx] = makeCanvas(512, 128);
  sctx.fillStyle = '#f8fafc';
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#1e293b';
  sctx.lineWidth = 10;
  sctx.strokeRect(8, 8, 496, 112);
  sctx.fillStyle = '#0f172a';
  sctx.font = 'bold 68px "Plus Jakarta Sans", system-ui, sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('Platform 1', 256, 66);
  const platformSign = track(new THREE.CanvasTexture(sc));
  platformSign.colorSpace = THREE.SRGBColorSpace;

  // === Bright Cyan Flow Chevron (#8AE6FD) ===
  const [cc, cctx] = makeCanvas(256, 128);
  cctx.clearRect(0, 0, 256, 128);
  for (let k = 0; k < 3; k++) {
    const ox = 28 + k * 72;
    cctx.strokeStyle = k === 2 ? '#e0f2fe' : '#8ae6fd';
    cctx.lineWidth = 18;
    cctx.lineCap = 'round';
    cctx.lineJoin = 'round';
    cctx.beginPath();
    cctx.moveTo(ox, 20);
    cctx.lineTo(ox + 42, 64);
    cctx.lineTo(ox, 108);
    cctx.stroke();
  }
  const chevronArrow = track(new THREE.CanvasTexture(cc));
  chevronArrow.colorSpace = THREE.SRGBColorSpace;

  // === Train Coach Window Gradient (dark sky-black top -> warm white/yellow bottom) ===
  const [wc2, wctx2] = makeCanvas(128, 128);
  const wGrad = wctx2.createLinearGradient(0, 0, 0, 128);
  wGrad.addColorStop(0.0, '#090f1d');
  wGrad.addColorStop(0.32, '#1e293b');
  wGrad.addColorStop(0.56, '#94a3b8');
  wGrad.addColorStop(0.74, '#fef9c3');
  wGrad.addColorStop(1.0, '#f59e0b');
  wctx2.fillStyle = wGrad;
  wctx2.fillRect(0, 0, 128, 128);
  // Subtle crisp inner glass reflection highlight
  wctx2.fillStyle = 'rgba(255,255,255,0.22)';
  wctx2.fillRect(10, 8, 22, 112);
  const coachWindowGrad = track(new THREE.CanvasTexture(wc2));
  coachWindowGrad.colorSpace = THREE.SRGBColorSpace;

  // === Grounded Soft Contact Shadow ===
  const [shc, shctx] = makeCanvas(128, 128);
  const sg = shctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sg.addColorStop(0, 'rgba(2, 6, 23, 0.7)');
  sg.addColorStop(0.55, 'rgba(2, 6, 23, 0.3)');
  sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
  shctx.fillStyle = sg;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(shc));

  // === Soft Headlight / Taillight Road Glow Pool ===
  const [lpc, lpctx] = makeCanvas(128, 128);
  const lpg = lpctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  lpg.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
  lpg.addColorStop(0.45, 'rgba(255, 255, 255, 0.18)');
  lpg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  lpctx.fillStyle = lpg;
  lpctx.fillRect(0, 0, 128, 128);
  const lightPool = track(new THREE.CanvasTexture(lpc));

  return {
    woodPlanks,
    woodBump,
    waterRipple,
    waterBump,
    wakeFoam,
    ballast,
    ballastBump,
    asphalt,
    platformSign,
    chevronArrow,
    coachWindowGrad,
    contactShadow,
    lightPool,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
