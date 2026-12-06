// Emberlight Expedition — the arrival vista (canvas).
// On arrival the main view becomes a scene: one big planet, the ship in
// orbit, drifting particles, and a scan sweep when a survey is running.

import { SYSTEMS } from './config.js';
import { drawPlanet, drawShip, drawStars, drawNebula } from './art.js';

export function drawVista(ctx, state, t, scanProgress) {
  const W = 1280;
  const H = 720;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#070a1c';
  ctx.fillRect(0, 0, W, H);
  drawNebula(ctx, W, H, t);
  drawStars(ctx, W, H, 777, 200);

  const sys = SYSTEMS[state.current];
  const px = 430;
  const py = 350;
  const pr = sys.kind === 'maw' ? 150 : 165;

  // distant companion world for depth (kept left of the side panel)
  if (sys.kind !== 'maw') {
    drawPlanet(ctx, 'crater', 860, 140, 34, '#8a8fa8', t);
    ctx.fillStyle = 'rgba(220,225,255,0.7)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMPANION MOON', 860, 140 - 44);
  }

  // planet glow behind the disc
  const glow = ctx.createRadialGradient(px, py, pr * 0.4, px, py, pr * 1.9);
  glow.addColorStop(0, hexA(sys.color, 0.22));
  glow.addColorStop(1, hexA(sys.color, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawPlanet(ctx, sys.art, px, py, pr, sys.color, t);

  // orbit ring + ship in orbit
  ctx.strokeStyle = 'rgba(200,215,255,0.25)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.ellipse(px, py, pr + 52, pr * 0.42, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const orbitA = t * 0.25 - 0.6;
  const sx = px + Math.cos(orbitA) * (pr + 52);
  const sy = py + Math.sin(orbitA) * (pr * 0.42) * 1 - Math.sin(0.25) * 0;
  const sy2 = py + Math.sin(orbitA) * (pr * 0.42);
  void sy;
  drawShip(ctx, sx, sy2, orbitA + Math.PI / 2 + 0.5, 1.1, true);
  // tag on a dark pill so it stays legible over the bright planet
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const tag = 'YOU · IN ORBIT';
  const tw = ctx.measureText(tag).width + 14;
  ctx.fillStyle = 'rgba(10,14,36,0.88)';
  ctx.beginPath();
  ctx.roundRect(sx - tw / 2, sy2 - 40, tw, 17, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd27f';
  ctx.fillText(tag, sx, sy2 - 27);

  // drifting dust particles
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const px2 = ((i * 137.5 + t * (6 + (i % 5))) % 1280 + 1280) % 1280;
    const py2 = (i * 89.3) % 720;
    ctx.globalAlpha = 0.15 + ((i % 4) * 0.1);
    ctx.beginPath();
    ctx.arc(px2, py2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // scan sweep: an expanding radar ring + crosshair while surveying
  if (scanProgress !== null && scanProgress < 1) {
    const r = 30 + scanProgress * 260;
    ctx.strokeStyle = `rgba(127,212,255,${0.9 - scanProgress * 0.6})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(127,212,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(px - r - 12, py);
    ctx.lineTo(px - r + 12, py);
    ctx.moveTo(px + r - 12, py);
    ctx.lineTo(px + r + 12, py);
    ctx.moveTo(px, py - r - 12);
    ctx.lineTo(px, py - r + 12);
    ctx.moveTo(px, py + r - 12);
    ctx.lineTo(px, py + r + 12);
    ctx.stroke();
    ctx.fillStyle = '#7fd4ff';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCANNING…', px, py + pr + 44);
  }

  // vista caption: place name + tag, bottom-centre — the log owns the
  // bottom-left corner, so the caption never sits under it.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(sys.name.toUpperCase(), 600, 640);
  ctx.fillStyle = sys.color;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(sys.tag, 600, 664);
  if (sys.kind === 'relic' && state.scanned[sys.id]) {
    ctx.fillStyle = '#7fd4ff';
    ctx.fillText('RELIC PRESENT · MOTIF ' + sys.motif, 600, 686);
  } else if (sys.kind === 'relic' && !state.scanned[sys.id]) {
    ctx.fillStyle = 'rgba(200,210,240,0.7)';
    ctx.fillText('UNSCANNED — PRESS SCAN TO SURVEY', 600, 686);
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
