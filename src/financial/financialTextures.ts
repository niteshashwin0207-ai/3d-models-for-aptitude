import * as THREE from 'three';

export interface FinancialTextureSet {
  rupeeFace: THREE.CanvasTexture;
  rupeeBump: THREE.CanvasTexture;
  woodCrate: THREE.CanvasTexture;
  woodCrateBump: THREE.CanvasTexture;
  woodChair: THREE.CanvasTexture;
  brushedSteel: THREE.CanvasTexture;
  goldRibbon: THREE.CanvasTexture;
  gearDial: THREE.CanvasTexture;
  conveyorBelt: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeRupeeTextures(anisotropy: number): {
  face: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const S = 512;
  const [fc, fctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);

  // Rich metallic gold radial gradient
  const grad = fctx.createRadialGradient(S * 0.42, S * 0.36, S * 0.05, S * 0.5, S * 0.5, S * 0.5);
  grad.addColorStop(0, '#ffe88a');
  grad.addColorStop(0.55, '#e8a825');
  grad.addColorStop(0.84, '#c07f12');
  grad.addColorStop(1, '#8c5308');
  fctx.fillStyle = grad;
  fctx.fillRect(0, 0, S, S);

  // Outer raised milled ring
  fctx.strokeStyle = '#ffdf75';
  fctx.lineWidth = 24;
  fctx.beginPath();
  fctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
  fctx.stroke();

  fctx.strokeStyle = '#8b5508';
  fctx.lineWidth = 8;
  fctx.beginPath();
  fctx.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2);
  fctx.stroke();

  // Inner subtle sheen ring
  fctx.strokeStyle = 'rgba(255,244,195,0.45)';
  fctx.lineWidth = 4;
  fctx.beginPath();
  fctx.arc(S / 2, S / 2, S * 0.37, 0, Math.PI * 2);
  fctx.stroke();

  // Radial beaded rim dots
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const x = S / 2 + Math.cos(a) * S * 0.44;
    const y = S / 2 + Math.sin(a) * S * 0.44;
    fctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,210,0.5)' : 'rgba(130,78,5,0.45)';
    fctx.beginPath();
    fctx.arc(x, y, 4.2, 0, Math.PI * 2);
    fctx.fill();
  }

  // Crisp embossed Rupee symbol (₹)
  fctx.save();
  fctx.translate(S / 2, S / 2 + 12);
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';
  fctx.font = 'bold 285px "Segoe UI", system-ui, sans-serif';
  // Drop shadow for carved depth
  fctx.fillStyle = '#6f3e04';
  fctx.fillText('₹', 6, 8);
  // Bright raised face
  fctx.fillStyle = '#fff0a8';
  fctx.fillText('₹', 0, 0);
  fctx.strokeStyle = '#9c620a';
  fctx.lineWidth = 5;
  fctx.strokeText('₹', 0, 0);
  fctx.restore();

  // Bump map matching raised rim & symbol
  bctx.fillStyle = '#5a5a5a';
  bctx.fillRect(0, 0, S, S);
  bctx.strokeStyle = '#e5e5e5';
  bctx.lineWidth = 26;
  bctx.beginPath();
  bctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
  bctx.stroke();

  bctx.fillStyle = '#ffffff';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.font = 'bold 285px "Segoe UI", system-ui, sans-serif';
  bctx.fillText('₹', S / 2, S / 2 + 12);

  const face = new THREE.CanvasTexture(fc);
  face.colorSpace = THREE.SRGBColorSpace;
  face.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(bc);
  bump.anisotropy = anisotropy;

  return { face, bump };
}

function makeWoodTexture(
  baseHex: string,
  grainHex: string,
  planks: number,
  anisotropy: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, S, S);

  // Subtle flowing wood grain streaks
  for (let i = 0; i < 110; i++) {
    const y = (i / 110) * S;
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.08 + ((i * 37) % 100) / 700;
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    for (let x = 0; x <= S; x += 24) {
      const wave = Math.sin(x * 0.018 + i * 0.65) * 4.2;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();

    bctx.strokeStyle = '#707070';
    bctx.globalAlpha = 0.14;
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    for (let x = 0; x <= S; x += 24) {
      const wave = Math.sin(x * 0.018 + i * 0.65) * 4.2;
      if (x === 0) bctx.moveTo(x, y + wave);
      else bctx.lineTo(x, y + wave);
    }
    bctx.stroke();
  }
  ctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  if (planks > 1) {
    const h = S / planks;
    for (let p = 1; p < planks; p++) {
      ctx.fillStyle = 'rgba(55, 25, 5, 0.52)';
      ctx.fillRect(0, p * h - 3, S, 6);
      bctx.fillStyle = '#202020';
      bctx.fillRect(0, p * h - 3, S, 6);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

function makeBrushedSteel(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#5c6b80';
  ctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y++) {
    const v = 90 + ((y * 73) % 45);
    ctx.fillStyle = `rgba(${v + 20}, ${v + 30}, ${v + 48}, 0.25)`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeConveyorBeltTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = '#273345';
    ctx.fillRect(x, 0, 12, 256);
    ctx.fillStyle = '#111824';
    ctx.fillRect(x + 12, 0, 4, 256);
  }
  // Subtle directional amber/cyan center ticks
  for (let x = 16; x < 512; x += 64) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, 96);
    ctx.lineTo(x + 8, 128);
    ctx.lineTo(x - 10, 160);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeGoldRibbonTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#f5c542');
  g.addColorStop(0.5, '#d9981f');
  g.addColorStop(1, '#f3c13a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp brighter satin cross-ribbon
  ctx.fillStyle = '#fff0a8';
  ctx.fillRect(108, 0, 40, 256);
  ctx.fillRect(0, 108, 256, 40);
  // Subtle stitched metallic trim
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 3;
  ctx.strokeRect(108, -4, 40, 264);
  ctx.strokeRect(-4, 108, 264, 40);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeGearDialTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const bg = ctx.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S * 0.48);
  bg.addColorStop(0, '#0ea5e9');
  bg.addColorStop(0.55, '#075985');
  bg.addColorStop(1, '#0c2340');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Blueprint dial ticks
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? S * 0.36 : S * 0.39;
    ctx.beginPath();
    ctx.moveTo(S / 2 + Math.cos(a) * r0, S / 2 + Math.sin(a) * r0);
    ctx.lineTo(S / 2 + Math.cos(a) * S * 0.42, S / 2 + Math.sin(a) * S * 0.42);
    ctx.stroke();
  }

  // Stylized bright glowing gear ring silhouette
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.24, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeContactShadow(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export function createFinancialTextures(maxAnisotropy: number): FinancialTextureSet {
  const rupee = makeRupeeTextures(maxAnisotropy);
  const crate = makeWoodTexture('#c28a52', '#6b3e17', 4, maxAnisotropy);
  const chair = makeWoodTexture('#c47625', '#78350f', 1, maxAnisotropy);
  const brushedSteel = makeBrushedSteel(maxAnisotropy);
  const goldRibbon = makeGoldRibbonTexture(maxAnisotropy);
  const gearDial = makeGearDialTexture(maxAnisotropy);
  const conveyorBelt = makeConveyorBeltTexture(maxAnisotropy);
  const contactShadow = makeContactShadow();

  return {
    rupeeFace: rupee.face,
    rupeeBump: rupee.bump,
    woodCrate: crate.map,
    woodCrateBump: crate.bump,
    woodChair: chair.map,
    brushedSteel,
    goldRibbon,
    gearDial,
    conveyorBelt,
    contactShadow,
    dispose: () => {
      rupee.face.dispose();
      rupee.bump.dispose();
      crate.map.dispose();
      crate.bump.dispose();
      chair.map.dispose();
      brushedSteel.dispose();
      goldRibbon.dispose();
      gearDial.dispose();
      conveyorBelt.dispose();
      contactShadow.dispose();
    },
  };
}

/** Draw crisp rounded digital readout panel onto a CanvasTexture */
export function drawBadgeCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  opts?: {
    bg?: string;
    border?: string;
    textColor?: string;
    subText?: string;
    fontSize?: number;
  },
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = opts?.bg ?? 'rgba(15, 23, 42, 0.94)';
  const border = opts?.border ?? '#38bdf8';
  const textColor = opts?.textColor ?? '#ffffff';

  const r = Math.min(24, h * 0.28);
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, r);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  if (opts?.subText) {
    ctx.font = `700 ${opts.fontSize ?? Math.floor(h * 0.4)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(text, w / 2, h * 0.42);
    ctx.font = `600 ${Math.floor(h * 0.22)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(opts.subText, w / 2, h * 0.74);
  } else {
    ctx.font = `800 ${opts?.fontSize ?? Math.floor(h * 0.5)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(text, w / 2, h * 0.52);
  }
}

export function createTextBadge(
  w: number,
  h: number,
  worldW: number,
  worldH: number,
  text: string,
  opts?: {
    bg?: string;
    border?: string;
    textColor?: string;
    subText?: string;
    fontSize?: number;
  },
): {
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  update: (newText: string, newOpts?: typeof opts) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  drawBadgeCanvas(canvas, text, opts);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), mat);
  return {
    mesh,
    canvas,
    texture,
    update: (newText: string, newOpts?: typeof opts) => {
      drawBadgeCanvas(canvas, newText, newOpts ?? opts);
      texture.needsUpdate = true;
    },
  };
}
