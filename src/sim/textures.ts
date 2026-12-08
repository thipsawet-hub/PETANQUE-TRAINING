import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createGravelTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base warm sandy-gravel tone matching the outdoor petanque court posters
  cCtx.fillStyle = '#ad8f6c';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(4219);

  // Subtle soft earth mottling
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 38;
    const warm = rand() > 0.5;
    cCtx.fillStyle = warm ? 'rgba(196, 166, 128, 0.14)' : 'rgba(130, 102, 74, 0.14)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine gravel pebbles
  for (let i = 0; i < 9500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 1 + rand() * 2.4;
    const ry = 0.8 + rand() * 1.9;
    const angle = rand() * Math.PI;
    const shade = rand();

    if (shade < 0.3) {
      cCtx.fillStyle = 'rgba(92, 72, 52, 0.55)';
      bCtx.fillStyle = 'rgba(40, 40, 40, 0.7)';
    } else if (shade < 0.72) {
      cCtx.fillStyle = 'rgba(155, 128, 96, 0.6)';
      bCtx.fillStyle = 'rgba(145, 145, 145, 0.6)';
    } else {
      cCtx.fillStyle = 'rgba(218, 195, 162, 0.65)';
      bCtx.fillStyle = 'rgba(220, 220, 220, 0.7)';
    }

    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate(angle);
    cCtx.beginPath();
    cCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(angle);
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.2, 8.2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 8.2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createWoodTexture(maxAnisotropy: number, dark = true): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = dark ? '#3e2c20' : '#6c4930';
  ctx.fillRect(0, 0, w, h);

  const rand = seededRandom(dark ? 1103 : 2207);
  for (let i = 0; i < 140; i++) {
    const y = rand() * h;
    const thickness = 1 + rand() * 3;
    ctx.fillStyle =
      rand() > 0.5
        ? dark
          ? 'rgba(28, 19, 13, 0.35)'
          : 'rgba(82, 54, 34, 0.32)'
        : dark
          ? 'rgba(84, 62, 46, 0.25)'
          : 'rgba(135, 96, 66, 0.25)';
    ctx.fillRect(0, y, w, thickness);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4f6d34';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(8891);
  for (let i = 0; i < 450; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 24;
    ctx.fillStyle =
      rand() > 0.45 ? 'rgba(94, 126, 56, 0.22)' : 'rgba(62, 82, 42, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soil/leaf litter flecks
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle =
      rand() > 0.65 ? 'rgba(122, 98, 66, 0.35)' : 'rgba(104, 140, 62, 0.35)';
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSteelBouleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#eef2f6');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed petanque boule striations / grooves
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.48)';
  ctx.lineWidth = 2;
  for (let y = 44; y <= 212; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 1.5;
  for (let x = 32; x <= 224; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAFrameSignTexture(
  label: string,
  isActive: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 256;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Safety yellow A-frame body
  ctx.fillStyle = isActive ? '#facc15' : '#eab308';
  ctx.fillRect(0, 0, w, h);

  // Subtle top bevel & handle cutout graphic
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.fillRect(0, 0, w, 18);

  // Handle slot
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 42, 28, 84, 16, 8);
  ctx.fill();

  // Active border indicator
  if (isActive) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  } else {
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }

  // Distance number label
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = label.length > 4 ? 76 : 96;
  ctx.font = `800 ${fontSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
  ctx.fillText(label, w / 2, h * 0.56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(15, 12, 8, 0.65)');
  grad.addColorStop(0.55, 'rgba(15, 12, 8, 0.25)');
  grad.addColorStop(1, 'rgba(15, 12, 8, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}
