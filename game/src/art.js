// Emberlight Expedition — canvas art: starfield, nebula, and one distinct
// drawn planet per system type. Everything is procedural; no images.

export function drawStars(ctx, w, h, seed, count) {
  let s = seed;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = rnd() * 1.4 + 0.4;
    const a = 0.25 + rnd() * 0.65;
    ctx.globalAlpha = a;
    ctx.fillStyle = rnd() > 0.85 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawNebula(ctx, w, h, t) {
  const blobs = [
    { x: 0.18, y: 0.22, r: 300, c: '88,60,180' },
    { x: 0.82, y: 0.75, r: 340, c: '40,80,160' },
    { x: 0.62, y: 0.12, r: 240, c: '160,60,90' },
    { x: 0.3, y: 0.85, r: 260, c: '30,110,120' },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r);
    g.addColorStop(0, `rgba(${b.c},0.20)`);
    g.addColorStop(1, `rgba(${b.c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  void t;
}

// Draw one planet of a given art type at (x, y) with radius r.
// `t` is a slow animation clock (seconds) for shimmer/rotation.
export function drawPlanet(ctx, art, x, y, r, color, t) {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, lighten(color, 0.55));
  g.addColorStop(0.55, color);
  g.addColorStop(1, darken(color, 0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // soft atmosphere rim
  ctx.strokeStyle = hexA(color, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.clip();
  if (art === 'crater') {
    for (const [cx, cy, cr] of [[-0.35, -0.2, 0.22], [0.3, 0.25, 0.16], [0.05, -0.45, 0.12], [-0.1, 0.4, 0.1], [0.45, -0.3, 0.09]]) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.beginPath();
      ctx.arc(cx * r - cr * r * 0.25, cy * r - cr * r * 0.25, cr * r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      const yy = (-0.7 + i * 0.35) * r;
      ctx.moveTo(-r, yy + Math.sin(t * 0.3 + i) * 3);
      ctx.bezierCurveTo(-r * 0.3, yy - r * 0.18, r * 0.3, yy + r * 0.18, r, yy);
      ctx.stroke();
    }
  } else if (art === 'jungle') {
    ctx.fillStyle = 'rgba(20,80,30,0.45)';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + t * 0.05;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.34, r * 0.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,180,0.25)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.3, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'desert') {
    ctx.strokeStyle = 'rgba(120,70,10,0.35)';
    ctx.lineWidth = Math.max(1.5, r * 0.045);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const yy = (-0.5 + i * 0.33) * r;
      ctx.moveTo(-r, yy);
      ctx.quadraticCurveTo(0, yy - r * 0.22, r, yy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.28)';
    ctx.beginPath();
    ctx.arc(r * 0.25, -r * 0.3, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'volcano') {
    ctx.fillStyle = 'rgba(255,90,20,0.75)';
    for (const [cx, cy] of [[-0.3, 0.1], [0.25, -0.35], [0.05, 0.45], [0.45, 0.2]]) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 2 + cx * 10);
      ctx.beginPath();
      ctx.arc(cx * r, cy * r, r * 0.09 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,140,60,0.5)';
    ctx.lineWidth = Math.max(1.5, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.15);
    ctx.quadraticCurveTo(0, r * 0.35, r * 0.55, r * 0.05);
    ctx.stroke();
  } else if (art === 'station') {
    ctx.fillStyle = 'rgba(200,200,215,0.5)';
    ctx.fillRect(-r * 0.7, -r * 0.12, r * 1.4, r * 0.24);
    ctx.fillStyle = 'rgba(120,120,150,0.6)';
    ctx.fillRect(-r * 0.15, -r * 0.55, r * 0.3, r * 1.1);
    ctx.fillStyle = 'rgba(255,200,90,0.85)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-r * 0.5 + i * r * 0.5, 0, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art === 'gate') {
    ctx.strokeStyle = 'rgba(255,210,127,0.9)';
    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,210,127,0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0e24';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'maw') {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,90,0.95)';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.15, r * 0.32, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,60,0.45)';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else if (art === 'throne') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(r * 0.5, r * 0.1);
    ctx.lineTo(r * 0.28, r * 0.55);
    ctx.lineTo(-r * 0.28, r * 0.55);
    ctx.lineTo(-r * 0.5, r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(180,140,255,0.9)';
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'observatory') {
    ctx.fillStyle = 'rgba(220,230,255,0.7)';
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.55, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-r * 0.55, -r * 0.1, r * 1.1, r * 0.5);
    ctx.strokeStyle = 'rgba(140,255,212,0.9)';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.1);
    ctx.lineTo(r * 0.45, -r * 0.75);
    ctx.stroke();
  }
  ctx.restore();

  // ringed giant treatment for the gate world: a thin ring around the disc
  if (art === 'gate') {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(255,210,127,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r * 0.38, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawShip(ctx, x, y, angle, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
    g.addColorStop(0, 'rgba(255,210,127,0.35)');
    g.addColorStop(1, 'rgba(255,210,127,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8ecff';
  ctx.strokeStyle = '#ffd27f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function lighten(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + Math.round((255 - ((n >> 16) & 255)) * f));
  const g = Math.min(255, ((n >> 8) & 255) + Math.round((255 - ((n >> 8) & 255)) * f));
  const b = Math.min(255, (n & 255) + Math.round((255 - (n & 255)) * f));
  return `rgb(${r},${g},${b})`;
}

function darken(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - f));
  const g = Math.round(((n >> 8) & 255) * (1 - f));
  const b = Math.round((n & 255) * (1 - f));
  return `rgb(${r},${g},${b})`;
}
