import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createTrackTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Gravel ballast bed
  ctx.fillStyle = '#8d8376';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ballast pebbles
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.5 + Math.random() * 3.5;
    const shade = 95 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade - 10})`;
    ctx.fillRect(x, y, r, r * 0.8);
  }

  // Three track beds with subtle shading
  const laneCenters = [102, 256, 410];
  laneCenters.forEach((cx) => {
    const grad = ctx.createLinearGradient(cx - 72, 0, cx + 72, 0);
    grad.addColorStop(0, 'rgba(60, 52, 44, 0.45)');
    grad.addColorStop(0.5, 'rgba(130, 118, 102, 0.15)');
    grad.addColorStop(1, 'rgba(60, 52, 44, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 72, 0, 144, 512);

    // Wooden sleepers
    for (let y = 16; y < 512; y += 64) {
      ctx.fillStyle = '#4e392a';
      ctx.fillRect(cx - 56, y, 112, 18);
      ctx.fillStyle = '#6c503b';
      ctx.fillRect(cx - 54, y + 2, 108, 6);
      // Rail clips
      ctx.fillStyle = '#333b45';
      ctx.fillRect(cx - 38, y - 2, 10, 22);
      ctx.fillRect(cx + 28, y - 2, 10, 22);
    }
  });

  // Subtle divider lines between lanes
  [179, 333].forEach((x) => {
    ctx.fillStyle = 'rgba(240, 232, 212, 0.18)';
    ctx.fillRect(x - 2, 0, 4, 512);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrainSideTexture(bodyHex, stripeHex) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle metallic roof/bottom bevels
  const topGrad = ctx.createLinearGradient(0, 0, 0, 48);
  topGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
  topGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 48);

  const botGrad = ctx.createLinearGradient(0, 195, 0, 256);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 195, 512, 61);

  // Bold livery stripe
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 162, 512, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 156, 512, 4);

  // Side windows & doors
  const doorPositions = [110, 345];
  doorPositions.forEach((dx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(dx - 4, 42, 62, 186);
    ctx.fillStyle = bodyHex;
    ctx.fillRect(dx, 46, 54, 180);
    ctx.fillStyle = '#0f2744';
    ctx.fillRect(dx + 6, 62, 18, 86);
    ctx.fillRect(dx + 30, 62, 18, 86);
    // Window gleam
    ctx.fillStyle = 'rgba(180,228,255,0.32)';
    ctx.fillRect(dx + 9, 66, 6, 70);
    ctx.fillRect(dx + 33, 66, 6, 70);
  });

  const windowPositions = [22, 186, 262, 422];
  windowPositions.forEach((wx) => {
    ctx.fillStyle = '#10243d';
    roundRect(ctx, wx, 58, 66, 78, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Diagonal glass reflection
    ctx.fillStyle = 'rgba(185,232,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(wx + 12, 128);
    ctx.lineTo(wx + 32, 64);
    ctx.lineTo(wx + 46, 64);
    ctx.lineTo(wx + 24, 128);
    ctx.closePath();
    ctx.fill();
  });

  // Subtle side graffiti sticker decal for subway character
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(190, 198, 130, 22);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrainFrontTexture(bodyHex, stripeHex, isExpress = false) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 256, 256);

  // LED destination header
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, 42, 18, 172, 28, 6);
  ctx.fill();
  ctx.fillStyle = isExpress ? '#fde047' : '#7dd3fc';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isExpress ? 'EXPRESS' : 'METRO LINE', 128, 33);

  // Windshield
  ctx.fillStyle = '#0c1f36';
  roundRect(ctx, 26, 56, 204, 92, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(170, 224, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(42, 140);
  ctx.lineTo(84, 62);
  ctx.lineTo(116, 62);
  ctx.lineTo(74, 140);
  ctx.closePath();
  ctx.fill();

  // Stripe chevron
  ctx.fillStyle = stripeHex;
  ctx.beginPath();
  ctx.moveTo(0, 162);
  ctx.lineTo(128, 194);
  ctx.lineTo(256, 162);
  ctx.lineTo(256, 196);
  ctx.lineTo(128, 226);
  ctx.lineTo(0, 196);
  ctx.closePath();
  ctx.fill();

  // Headlights
  [48, 208].forEach((hx) => {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(hx, 214, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isExpress ? '#fff59d' : '#fef08a';
    ctx.beginPath();
    ctx.arc(hx, 214, 12, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bumper grill
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 84, 224, 88, 20, 4);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardTexture(primary = '#ff6b1a', secondary = '#ffffff') {
  const c = makeCanvas(256, 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = primary;
  for (let x = -96; x < 352; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x + 28, 96);
    ctx.lineTo(x + 76, 0);
    ctx.lineTo(x + 48, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallMuralTexture(baseColor) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle brick lines
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Painted arcade mural shapes
  const colors = ['#ff6b4a', '#14b8a6', '#facc15', '#38bdf8'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[i];
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(70 + i * 120, 128 + (i % 2 === 0 ? -16 : 18), 46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(0, 232, 512, 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingTexture(facadeHex, night = false) {
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = facadeHex;
  ctx.fillRect(0, 0, 256, 512);

  // Roof ledge
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 0, 256, 18);

  const rows = 8;
  const cols = 4;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = 20 + col * 58;
      const wy = 34 + r * 56;
      if (night) {
        ctx.fillStyle = Math.random() > 0.38 ? '#fef08a' : '#10243d';
      } else {
        ctx.fillStyle = Math.random() > 0.25 ? '#9ed7ff' : '#d8f1ff';
      }
      roundRect(ctx, wx, wy, 36, 38, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMysteryBoxTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(1, '#f97316');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyGradientTexture(top, mid, bottom) {
  const c = makeCanvas(16, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRampTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 256, 256);
  // Bright chevrons showing ride-up direction
  for (let y = 24; y < 256; y += 56) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(46, y + 26);
    ctx.lineTo(128, y);
    ctx.lineTo(210, y + 26);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
