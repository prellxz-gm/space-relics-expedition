// Emberlight Expedition — the galaxy map view (canvas).
// Draws routes, slingshot arcs, distinct planet art per node, the ship with
// label clearance, and the travel animation. Labels never sit under the ship:
// the ship parks offset from its node, and every label is drawn above it.

import { SYSTEMS, ROUTES } from './config.js';
import { drawPlanet, drawShip, drawStars, drawNebula } from './art.js';
import { legCost, neighboursOf } from './state.js';

const MAP = { x0: 60, y0: 70, x1: 940, y1: 700 };

export function systemAt(state, px, py) {
  let best = null;
  let bestD = 1e9;
  for (const id of Object.keys(SYSTEMS)) {
    if (id === 'observatory' && !state.observatoryRevealed) continue;
    const s = SYSTEMS[id];
    const d = Math.hypot(px - s.x, py - s.y);
    if (d < 44 && d < bestD) { best = id; bestD = d; }
  }
  return best;
}

function routePoint(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function drawMap(ctx, state, anim, t) {
  const W = 1280;
  const H = 720;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#070a1c';
  ctx.fillRect(0, 0, W, H);
  drawNebula(ctx, W, H, t);
  drawStars(ctx, W, H, 1234, 170);

  // route lines
  for (const [aId, bId, , sling] of ROUTES) {
    if (aId === 'observatory' || bId === 'observatory') {
      if (!state.observatoryRevealed) continue;
    }
    const a = SYSTEMS[aId];
    const b = SYSTEMS[bId];
    const isNeighbour = state.current === aId || state.current === bId;
    const isSelected = state.selected === aId || state.selected === bId;
    if (sling && state.slingshot) {
      // dashed gold arc, bowed away from the straight line
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const cx = mx + (-dy / len) * 46;
      const cy = my + (dx / len) * 46;
      ctx.strokeStyle = isSelected ? 'rgba(255,210,127,0.95)' : 'rgba(255,210,127,0.55)';
      ctx.lineWidth = isSelected ? 2.4 : 1.6;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // arc label sits at the arc's far side, clear of the route and the ship
      if (isSelected || anim) {
        ctx.fillStyle = 'rgba(255,210,127,0.9)';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SLINGSHOT ARC', cx, cy + 26);
      }
    } else {
      ctx.strokeStyle = isNeighbour ? 'rgba(150,170,255,0.55)' : 'rgba(120,140,220,0.28)';
      ctx.lineWidth = isNeighbour ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // nodes
  for (const id of Object.keys(SYSTEMS)) {
    if (id === 'observatory' && !state.observatoryRevealed) continue;
    const s = SYSTEMS[id];
    const isCurrent = state.current === id;
    const isSelected = state.selected === id;
    const scanned = !!state.scanned[id];
    const decoded = !!state.relics[id];

    if (isSelected) {
      ctx.strokeStyle = 'rgba(255,210,127,0.95)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawPlanet(ctx, s.art, s.x, s.y, s.size, s.color, t);

    // key-number badge, top-left of the node
    ctx.fillStyle = 'rgba(10,14,36,0.9)';
    ctx.strokeStyle = 'rgba(255,210,127,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(s.x - s.size - 4, s.y - s.size - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27f';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.key, s.x - s.size - 4, s.y - s.size - 4);

    // name label ABOVE the node; the ship parks to the lower-right, so the
    // label is never covered (playtest-C defect 7a).
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isCurrent ? '#ffd27f' : '#dfe6ff';
    ctx.fillText(s.name, s.x, s.y - s.size - 16);

    // status line below the name, inside the map (never on a card border)
    ctx.font = '600 10.5px system-ui, sans-serif';
    if (decoded) {
      ctx.fillStyle = '#9dff8a';
      ctx.fillText('✓ DECODED · ' + s.motif, s.x, s.y - s.size - 2);
    } else if (s.kind === 'relic') {
      if (scanned) {
        ctx.fillStyle = '#7fd4ff';
        ctx.fillText('RELIC · ' + s.motif, s.x, s.y - s.size - 2);
      } else {
        ctx.fillStyle = 'rgba(200,210,240,0.55)';
        ctx.fillText('UNSCANNED', s.x, s.y - s.size - 2);
      }
    } else if (s.kind === 'gate') {
      ctx.fillStyle = '#ffd27f';
      ctx.fillText('DOCK · REFUEL', s.x, s.y - s.size - 2);
    } else if (s.kind === 'maw') {
      ctx.fillStyle = '#ff8a7f';
      ctx.fillText('SLINGSHOT HUB', s.x, s.y - s.size - 2);
    } else if (s.kind === 'throne') {
      ctx.fillStyle = state.links.length >= 3 && Object.keys(state.relics).length >= 6 ? '#9dff8a' : 'rgba(230,230,255,0.75)';
      ctx.fillText(state.links.length >= 3 && Object.keys(state.relics).length >= 6 ? 'UNSEALED' : 'SEALED', s.x, s.y - s.size - 2);
    } else if (s.kind === 'hidden') {
      ctx.fillStyle = '#8affd4';
      ctx.fillText('SURVEY BONUS', s.x, s.y - s.size - 2);
    }
    if (id === 'ember' && !state.emberCacheTaken && (scanned || state.visited[id])) {
      ctx.fillStyle = '#ff9a5c';
      ctx.fillText('⛽ +25 CACHE', s.x, s.y + s.size + 16);
    }
  }

  // ship: parked offset lower-right of its node, clear of the name label
  // above and the status line — the YOU tag sits below the status line,
  // never on it.
  let shipX;
  let shipY;
  let shipAngle = -0.4;
  if (anim) {
    const a = SYSTEMS[anim.from];
    const b = SYSTEMS[anim.to];
    const p = routePoint(a, b, anim.progress);
    shipX = p.x;
    shipY = p.y;
    shipAngle = Math.atan2(b.y - a.y, b.x - a.x);
    // trail dots behind the ship along the route
    ctx.fillStyle = 'rgba(255,210,127,0.8)';
    for (let i = 1; i <= 5; i++) {
      const tp = routePoint(a, b, Math.max(0, anim.progress - i * 0.06));
      ctx.globalAlpha = 0.7 - i * 0.12;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    const cur = SYSTEMS[state.current];
    shipX = cur.x + 46;
    shipY = cur.y + 42;
  }
  drawShip(ctx, shipX, shipY, shipAngle, 1, true);
  // YOU tag sits above the ship, clear of the arc label (defect 7b: the arc
  // label is drawn at the arc's far side, the tag above the ship).
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0a0e24';
  const tagW = 34;
  ctx.fillStyle = 'rgba(255,210,127,0.95)';
  roundRect(ctx, shipX - tagW / 2, shipY - 34, tagW, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#0a0e24';
  ctx.fillText('YOU', shipX, shipY - 22);

  // neighbour hint
  const nb = neighboursOf(state.current, state);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(210,220,255,0.75)';
  ctx.fillText('From ' + SYSTEMS[state.current].name + ' you can reach: ' + nb.map((n) => SYSTEMS[n].name).join(' · '), MAP.x0, MAP.y1 - 8);
  void legCost;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
