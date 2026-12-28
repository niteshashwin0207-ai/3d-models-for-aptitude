import * as THREE from 'three';

export interface AssetSpecTextures {
  tankScale: THREE.CanvasTexture;
  beakerScale: THREE.CanvasTexture;
  smallBeakerScale: THREE.CanvasTexture;
  swirlSurface: THREE.CanvasTexture;
  waterCaustics: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  walnutWood: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  marbleStone: THREE.CanvasTexture;
  coinFace: THREE.CanvasTexture;
  coinBump: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  energyGlow: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createAssetSpecTextures(maxAnisotropy = 4): AssetSpecTextures {
  const all: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture, srgb = true) => {
    t.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    all.push(t);
    return t;
  };

  // === Liquid Tank Front Graduation Markings (20L - 100L) ===
  const [tkc, tkctx] = makeCanvas(512, 512);
  tkctx.clearRect(0, 0, 512, 512);
  tkctx.strokeStyle = 'rgba(240, 249, 255, 0.92)';
  tkctx.fillStyle = 'rgba(240, 249, 255, 0.96)';
  tkctx.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
  tkctx.textAlign = 'left';
  tkctx.textBaseline = 'middle';
  tkctx.lineCap = 'round';
  // Fine sub-ticks from 10 to 100L
  for (let l = 10; l <= 100; l += 5) {
    const y = 472 - (l / 100) * 412;
    const isMajor = l % 20 === 0;
    tkctx.lineWidth = isMajor ? 5 : 2.5;
    tkctx.beginPath();
    tkctx.moveTo(195, y);
    tkctx.lineTo(isMajor ? 268 : 236, y);
    tkctx.stroke();
    if (isMajor) {
      tkctx.fillText(`${l} L`, 284, y);
    }
  }
  // Subtle vertical spine line
  tkctx.lineWidth = 2;
  tkctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  tkctx.beginPath();
  tkctx.moveTo(195, 56);
  tkctx.lineTo(195, 474);
  tkctx.stroke();
  const tankScale = track(new THREE.CanvasTexture(tkc));

  // === Central Mixture Beaker Graduations (200 - 1000 ml) ===
  const [bkc, bkctx] = makeCanvas(512, 512);
  bkctx.clearRect(0, 0, 512, 512);
  bkctx.strokeStyle = 'rgba(248, 250, 252, 0.95)';
  bkctx.fillStyle = 'rgba(248, 250, 252, 0.98)';
  bkctx.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
  bkctx.textAlign = 'left';
  bkctx.textBaseline = 'middle';
  bkctx.lineCap = 'round';
  for (let ml = 100; ml <= 1000; ml += 50) {
    const y = 468 - (ml / 1000) * 392;
    const isMajor = ml % 200 === 0;
    bkctx.lineWidth = isMajor ? 5 : 2.5;
    bkctx.beginPath();
    bkctx.moveTo(185, y);
    bkctx.lineTo(isMajor ? 256 : 226, y);
    bkctx.stroke();
    if (isMajor) {
      bkctx.fillText(ml === 1000 ? '1000 ml' : `${ml}`, 272, y);
    }
  }
  bkctx.lineWidth = 2.5;
  bkctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  bkctx.beginPath();
  bkctx.moveTo(185, 72);
  bkctx.lineTo(185, 468);
  bkctx.stroke();
  const beakerScale = track(new THREE.CanvasTexture(bkc));

  // === Small Pouring Beaker Marks ===
  const [sbc, sbctx] = makeCanvas(256, 256);
  sbctx.clearRect(0, 0, 256, 256);
  sbctx.strokeStyle = 'rgba(241, 245, 249, 0.78)';
  sbctx.lineCap = 'round';
  for (let i = 1; i <= 5; i++) {
    const y = 232 - i * 36;
    sbctx.lineWidth = i % 2 === 0 ? 4 : 2;
    sbctx.beginPath();
    sbctx.moveTo(106, y);
    sbctx.lineTo(i % 2 === 0 ? 154 : 136, y);
    sbctx.stroke();
  }
  const smallBeakerScale = track(new THREE.CanvasTexture(sbc));

  // === Liquid Swirl Vortex Surface (used on top of central mixture beaker) ===
  const [swc, swctx] = makeCanvas(512, 512);
  swctx.clearRect(0, 0, 512, 512);
  const bg = swctx.createRadialGradient(256, 256, 12, 256, 256, 248);
  bg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  bg.addColorStop(0.55, 'rgba(230, 230, 255, 0.72)');
  bg.addColorStop(0.88, 'rgba(210, 220, 255, 0.55)');
  bg.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
  swctx.fillStyle = bg;
  swctx.beginPath();
  swctx.arc(256, 256, 248, 0, Math.PI * 2);
  swctx.fill();

  swctx.save();
  swctx.translate(256, 256);
  for (let arm = 0; arm < 5; arm++) {
    swctx.save();
    swctx.rotate((arm / 5) * Math.PI * 2);
    swctx.strokeStyle = arm % 2 === 0 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(186, 230, 253, 0.55)';
    swctx.lineWidth = 14 - (arm % 2) * 5;
    swctx.lineCap = 'round';
    swctx.beginPath();
    for (let t = 0; t < 48; t++) {
      const a = t * 0.085;
      const r = 18 + t * 4.4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (t === 0) swctx.moveTo(px, py);
      else swctx.lineTo(px, py);
    }
    swctx.stroke();
    swctx.restore();
  }
  swctx.restore();
  const swirlSurface = track(new THREE.CanvasTexture(swc));

  // === Underwater Glowing Caustics (Tank Floor) ===
  const [cc, cctx] = makeCanvas(512, 512);
  cctx.fillStyle = '#0369a1';
  cctx.fillRect(0, 0, 512, 512);
  const cg = cctx.createRadialGradient(256, 256, 15, 256, 256, 250);
  cg.addColorStop(0, '#7dd3fc');
  cg.addColorStop(0.55, '#0284c7');
  cg.addColorStop(1, '#082f49');
  cctx.fillStyle = cg;
  cctx.fillRect(0, 0, 512, 512);
  cctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
  for (let i = 0; i < 28; i++) {
    const cx = 64 + ((i * 89) % 384);
    const cy = 64 + ((i * 61) % 384);
    const r = 24 + (i % 5) * 16;
    cctx.lineWidth = 3 + (i % 3);
    cctx.beginPath();
    cctx.ellipse(cx, cy, r, r * 0.68, (i * 0.7) % Math.PI, 0, Math.PI * 2);
    cctx.stroke();
  }
  const waterCaustics = track(new THREE.CanvasTexture(cc));

  // === Mechanical Clock Dial (XII, III, VI, IX) ===
  const [dc, dctx] = makeCanvas(512, 512);
  const dg = dctx.createRadialGradient(256, 240, 20, 256, 256, 252);
  dg.addColorStop(0, '#fffcf5');
  dg.addColorStop(0.75, '#f5eee1');
  dg.addColorStop(1, '#dfd2bd');
  dctx.fillStyle = dg;
  dctx.beginPath();
  dctx.arc(256, 256, 252, 0, Math.PI * 2);
  dctx.fill();

  // Outer double chapter ring
  dctx.strokeStyle = '#3b2416';
  dctx.lineWidth = 6;
  dctx.beginPath();
  dctx.arc(256, 256, 232, 0, Math.PI * 2);
  dctx.stroke();
  dctx.lineWidth = 2.5;
  dctx.beginPath();
  dctx.arc(256, 256, 214, 0, Math.PI * 2);
  dctx.stroke();

  // Minute & hour ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r1 = major ? 202 : 210;
    const r2 = 226;
    dctx.strokeStyle = '#291a10';
    dctx.lineWidth = major ? 5 : 2;
    dctx.beginPath();
    dctx.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    dctx.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2);
    dctx.stroke();
  }
  const numerals: [string, number][] = [
    ['XII', 0],
    ['I', 1],
    ['II', 2],
    ['III', 3],
    ['IV', 4],
    ['V', 5],
    ['VI', 6],
    ['VII', 7],
    ['VIII', 8],
    ['IX', 9],
    ['X', 10],
    ['XI', 11],
  ];
  dctx.fillStyle = '#1e1b18';
  dctx.textAlign = 'center';
  dctx.textBaseline = 'middle';
  for (const [label, idx] of numerals) {
    const a = (idx / 12) * Math.PI * 2 - Math.PI / 2;
    const isCard = idx % 3 === 0;
    dctx.font = isCard ? 'bold 42px Georgia, serif' : 'bold 26px Georgia, serif';
    const r = isCard ? 166 : 172;
    dctx.fillText(label, 256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
  }
  const clockDial = track(new THREE.CanvasTexture(dc));

  // === Rich Walnut Wood (#4B2E1E) + Bump ===
  const [wc, wctx] = makeCanvas(256, 256);
  const [wbc, wbctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#4b2e1e';
  wctx.fillRect(0, 0, 256, 256);
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    wctx.strokeStyle = i % 2 === 0 ? 'rgba(38, 21, 12, 0.55)' : 'rgba(112, 68, 41, 0.35)';
    wctx.lineWidth = 2 + (i % 4);
    wctx.beginPath();
    wctx.moveTo(0, y);
    wctx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    wctx.stroke();

    wbctx.strokeStyle = i % 2 === 0 ? '#5c5c5c' : '#a3a3a3';
    wbctx.lineWidth = 2;
    wbctx.beginPath();
    wbctx.moveTo(0, y);
    wbctx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    wbctx.stroke();
  }
  const walnutWood = track(new THREE.CanvasTexture(wc));
  const walnutBump = track(new THREE.CanvasTexture(wbc), false);

  // === Creamy Veined Marble Stone (#EBE3D9) ===
  const [mc, mctx] = makeCanvas(256, 256);
  mctx.fillStyle = '#ebe3d9';
  mctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) {
    mctx.strokeStyle = i % 2 === 0 ? 'rgba(168, 162, 158, 0.32)' : 'rgba(214, 211, 209, 0.45)';
    mctx.lineWidth = 2 + (i % 3);
    mctx.beginPath();
    const sy = (i * 23) % 256;
    mctx.moveTo(0, sy);
    mctx.bezierCurveTo(90, sy + 28, 170, sy - 22, 256, sy + 10);
    mctx.stroke();
  }
  const marbleStone = track(new THREE.CanvasTexture(mc));

  // === Gold Coin Face ("1") + Relief Bump ===
  const [cf, cfctx] = makeCanvas(512, 512);
  const [cb, cbctx] = makeCanvas(512, 512);
  const fg = cfctx.createRadialGradient(220, 200, 20, 256, 256, 250);
  fg.addColorStop(0, '#fcd34d');
  fg.addColorStop(0.6, '#d9a02e');
  fg.addColorStop(1, '#92400e');
  cfctx.fillStyle = fg;
  cfctx.fillRect(0, 0, 512, 512);

  cbctx.fillStyle = '#707070';
  cbctx.fillRect(0, 0, 512, 512);

  // Recessed inner circle
  cfctx.strokeStyle = '#78350f';
  cfctx.lineWidth = 14;
  cfctx.beginPath();
  cfctx.arc(256, 256, 200, 0, Math.PI * 2);
  cfctx.stroke();
  cfctx.strokeStyle = '#fef08a';
  cfctx.lineWidth = 5;
  cfctx.beginPath();
  cfctx.arc(256, 256, 212, 0, Math.PI * 2);
  cfctx.stroke();

  cbctx.strokeStyle = '#e0e0e0';
  cbctx.lineWidth = 18;
  cbctx.beginPath();
  cbctx.arc(256, 256, 210, 0, Math.PI * 2);
  cbctx.stroke();

  // Bold embossed "1"
  cfctx.fillStyle = '#fef08a';
  cfctx.font = 'bold 260px Georgia, serif';
  cfctx.textAlign = 'center';
  cfctx.textBaseline = 'middle';
  cfctx.fillText('1', 256, 276);
  cfctx.fillStyle = '#92400e';
  cfctx.fillText('1', 250, 270);

  cbctx.fillStyle = '#f8f8f8';
  cbctx.font = 'bold 260px Georgia, serif';
  cbctx.textAlign = 'center';
  cbctx.textBaseline = 'middle';
  cbctx.fillText('1', 253, 273);

  const coinFace = track(new THREE.CanvasTexture(cf));
  const coinBump = track(new THREE.CanvasTexture(cb), false);

  // === Brushed Gunmetal Lab Surface ===
  const [bm, bmctx] = makeCanvas(256, 256);
  bmctx.fillStyle = '#334155';
  bmctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = (y * 17) % 19;
    bmctx.fillStyle = shade > 9 ? 'rgba(203, 213, 225, 0.06)' : 'rgba(15, 23, 42, 0.1)';
    bmctx.fillRect(0, y, 256, 1);
  }
  const brushedMetal = track(new THREE.CanvasTexture(bm));
  brushedMetal.wrapS = THREE.RepeatWrapping;
  brushedMetal.wrapT = THREE.RepeatWrapping;

  // === Cyan Pedestal Energy Halo ===
  const [ec, ectx] = makeCanvas(256, 256);
  const eg = ectx.createRadialGradient(128, 128, 18, 128, 128, 124);
  eg.addColorStop(0, 'rgba(125, 211, 252, 0.85)');
  eg.addColorStop(0.5, 'rgba(14, 165, 233, 0.42)');
  eg.addColorStop(0.78, 'rgba(8, 145, 178, 0.18)');
  eg.addColorStop(1, 'rgba(8, 145, 178, 0)');
  ectx.fillStyle = eg;
  ectx.fillRect(0, 0, 256, 256);
  const energyGlow = track(new THREE.CanvasTexture(ec));

  // === Soft Radial Contact Shadow ===
  const [shc, shctx] = makeCanvas(128, 128);
  const sg = shctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  sg.addColorStop(0.55, 'rgba(2, 6, 23, 0.28)');
  sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
  shctx.fillStyle = sg;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(shc));

  return {
    tankScale,
    beakerScale,
    smallBeakerScale,
    swirlSurface,
    waterCaustics,
    clockDial,
    walnutWood,
    walnutBump,
    marbleStone,
    coinFace,
    coinBump,
    brushedMetal,
    energyGlow,
    contactShadow,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
