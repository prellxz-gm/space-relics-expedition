// Emberlight Expedition — the run state. Pure data + rules, no DOM, no canvas.
// main.js owns the screen; everything else reads and mutates this one object.

import { SYSTEMS, ROUTES, TUNING, MOTIF_PAIRS, UPGRADES, decodeTier } from './config.js';
import { legEvent } from './random.js';

export function newRun(seed) {
  return {
    seed,
    view: 'title', // title | vista | map
    current: 'helios',
    selected: 'helios',
    fuel: TUNING.FUEL_START,
    maxFuel: TUNING.FUEL_START,
    daysLeft: TUNING.DAYS_START,
    data: 0,
    relics: {}, // systemId -> true when decoded
    relicOrder: [], // systemIds in decode order (drives decode escalation)
    links: [], // motif names linked
    scanned: {}, // systemId -> true
    surveyed: {}, // systemId -> true (arrival survey done)
    visited: { helios: true },
    upgrades: { engine: 0, tanks: 0, scanner: 0 },
    emberCacheTaken: false,
    heliosRefuels: 0,
    observatoryRevealed: false,
    observatoryBeat: false,
    routeTaken: ['helios'],
    legs: 0,
    slingshot: true,
    muted: false,
    over: false,
    won: false,
    endReason: '',
    log: [],
    beats: [], // {title, text} in discovery order, for the codex
    score: 0,
    travelling: false,
    arrivalPending: null, // systemId we are flying to, for the event roll
  };
}

export function routeBetween(a, b) {
  for (const [x, y, cost, sling] of ROUTES) {
    if ((x === a && y === b) || (x === b && y === a)) return { from: x, to: y, base: cost, sling };
  }
  return null;
}

export function neighboursOf(id, state) {
  const out = [];
  for (const [x, y] of ROUTES) {
    if (x === id) out.push(y);
    else if (y === id) out.push(x);
  }
  if (!state.observatoryRevealed) return out.filter((n) => n !== 'observatory');
  return out;
}

export function legCost(state, from, to) {
  const r = routeBetween(from, to);
  if (!r) return null;
  let cost = r.base;
  let slingSaving = 0;
  if (state.slingshot && r.sling) {
    const discounted = Math.max(3, Math.round(r.base * TUNING.SLINGSHOT_FACTOR));
    slingSaving = r.base - discounted;
    cost = discounted;
  }
  cost = Math.max(1, cost - state.upgrades.engine);
  return { cost, base: r.base, slingSaving, sling: r.sling && state.slingshot };
}

export function maxFuelOf(state) {
  return TUNING.FUEL_START + 25 * state.upgrades.tanks;
}

export function decodedCount(state) {
  return state.relicOrder.length;
}

export function linksCount(state) {
  return state.links.length;
}

export function throneOpen(state) {
  return decodedCount(state) >= 6 && linksCount(state) >= 3;
}

export function canTravelTo(state, to) {
  if (state.over || state.travelling) return { ok: false, why: 'not now' };
  if (to === state.current) return { ok: false, why: 'You are already here.' };
  const r = routeBetween(state.current, to);
  if (!r) return { ok: false, why: 'No direct route — travel via a neighbouring system.' };
  if (to === 'observatory' && !state.observatoryRevealed) return { ok: false, why: 'That system is not on any chart.' };
  if (to === 'throne' && !throneOpen(state)) {
    return { ok: false, why: `The Throne is sealed — decode ${6 - decodedCount(state)} more relic${6 - decodedCount(state) === 1 ? '' : 's'} and complete ${3 - linksCount(state)} more link${3 - linksCount(state) === 1 ? '' : 's'}.` };
  }
  const c = legCost(state, state.current, to);
  if (state.fuel < c.cost) return { ok: false, why: `Not enough fuel — this leg needs ${c.cost}, you have ${state.fuel}.` };
  if (state.daysLeft < 1) return { ok: false, why: 'No days left.' };
  return { ok: true, cost: c };
}

export function scanSystem(state, id) {
  if (state.scanned[id]) return { already: true };
  state.scanned[id] = true;
  state.data += TUNING.SCAN_DATA;
  const sys = SYSTEMS[id];
  return { already: false, relic: sys.kind === 'relic', motif: sys.motif || null };
}

export function surveyOnArrival(state, id) {
  if (state.surveyed[id]) return 0;
  state.surveyed[id] = true;
  state.data += TUNING.SURVEY_DATA;
  return TUNING.SURVEY_DATA;
}

export function decodeRelic(state, id) {
  state.relics[id] = true;
  state.relicOrder.push(id);
  state.data += TUNING.DECODE_DATA;
}

export function linkMotif(state, motif) {
  if (state.links.includes(motif)) return false;
  state.links.push(motif);
  return true;
}

export function buyUpgrade(state, id) {
  const def = UPGRADES[id];
  const lvl = state.upgrades[id];
  if (lvl >= def.max) return { ok: false, why: 'Already at maximum.' };
  const cost = def.costs[lvl];
  if (state.data < cost) return { ok: false, why: `Needs ${cost} DATA — you have ${state.data}.` };
  state.data -= cost;
  state.upgrades[id] = lvl + 1;
  if (id === 'tanks') state.maxFuel = maxFuelOf(state);
  return { ok: true, cost, level: lvl + 1 };
}

export function revealObservatory(state) {
  if (state.observatoryRevealed) return false;
  state.observatoryRevealed = true;
  return true;
}

export function eventForLeg(state) {
  const idx = legEvent(state.seed, state.legs);
  return idx === null ? null : idx;
}

export function decodeTierFor(state) {
  return decodeTier(decodedCount(state));
}

export function motifOfRelic(systemId) {
  return SYSTEMS[systemId].motif;
}

export function relicsSharing(motif) {
  return MOTIF_PAIRS[motif] || [];
}

export function finalScore(state) {
  return TUNING.SCORE_BASE
    + state.fuel * TUNING.SCORE_FUEL
    + state.daysLeft * TUNING.SCORE_DAY
    + state.data * TUNING.SCORE_DATA;
}
