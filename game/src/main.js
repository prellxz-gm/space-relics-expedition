// Emberlight Expedition — the controller: boot, input, travel, arrival,
// win/lose, and the animation loop. All rules live in state.js; all chrome
// in ui.js; all art in mapview.js / vista.js.

import { SYSTEMS, TUNING, BOARD_BEATS, OBSERVATORY_BEAT } from './config.js';
import {
  newRun, routeBetween, neighboursOf, legCost, canTravelTo, throneOpen,
  scanSystem, surveyOnArrival, decodeRelic, eventForLeg, finalScore,
  revealObservatory,
} from './state.js';
import { drawMap, systemAt } from './mapview.js';
import { drawVista } from './vista.js';
import { drawStars, drawNebula } from './art.js';
import { openDecode, decodeActive, decodeKey, closeDecode } from './decode.js';
import { openBoard } from './board.js';
import { openEvent } from './events.js';
import { openUpgrades } from './upgrades.js';
import { openCodex } from './codex.js';
import {
  renderHud, renderPanel, pushLog, resetLog, openHelp, showTitle, showEnd,
} from './ui.js';
import { sfx } from './audio.js';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const modalRoot = document.getElementById('modal-root');
const overlayRoot = document.getElementById('overlay-root');

let state = newRun(makeSeed());
let anim = null; // {from, to, start, dur}
let scanAnim = null; // {start, dur, systemId}
let modalOpen = null; // 'decode' | 'board' | 'event' | 'upgrades' | 'codex' | 'help' | null
let restartArmUntil = 0;
let restartHintTimer = 0;

function makeSeed() {
  return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
}

function log(msg) {
  pushLog(msg);
  state.log.push(msg);
}

function refresh() {
  renderHud(state);
  renderPanel(state, api);
}

// ------------------------------------------------------------------ views

function setView(v) {
  state.view = v;
  refresh();
}

function closeModal() {
  closeDecode();
  const root = modalRoot;
  root.innerHTML = '';
  modalOpen = null;
  refresh();
}

// ------------------------------------------------------------------ travel

function startTravel(dest) {
  const check = canTravelTo(state, dest);
  if (!check.ok) {
    log(check.why);
    refresh();
    return;
  }
  const c = check.cost;
  state.fuel -= c.cost;
  state.daysLeft -= 1;
  state.travelling = true;
  state.arrivalPending = dest;
  log(`Departing ${SYSTEMS[state.current].name} → ${SYSTEMS[dest].name} (−${c.cost} fuel, −1 day${c.slingSaving ? `, slingshot saved ${c.slingSaving}` : ''}).`);
  sfx.travel();
  setView('map');
  anim = { from: state.current, to: dest, start: performance.now(), dur: 1400 };
}

function finishTravel() {
  anim = null;
  state.travelling = false;
  const dest = state.arrivalPending;
  state.arrivalPending = null;
  const evIdx = eventForLeg(state);
  if (evIdx !== null) {
    state.arrivalPending = dest;
    modalOpen = 'event';
    openEvent(modalRoot, state, evIdx, {
      onObservatoryRevealed() {
        log('A tenth system appears on the charts: the Lost Observatory.');
      },
      onEventResolved(def, opt, extra) {
        log(`${def.title} — ${opt.label}.${extra}`);
        modalOpen = null;
        state.arrivalPending = null;
        arrive(dest);
      },
    });
    refresh();
    return;
  }
  arrive(dest);
}

function arrive(dest) {
  state.current = dest;
  state.selected = dest;
  state.visited[dest] = true;
  state.routeTaken.push(dest);
  state.legs += 1;
  sfx.arrive();

  // survival: fuel 0 mid-route survives only at a refuel system; days 0
  // survives only on a Throne-bound final jump (which wins instead).
  if (dest === 'throne' && throneOpen(state)) {
    log(`Arrived at the Silent Throne. The board is complete — the door opens.`);
    endGame('win');
    return;
  }
  if (state.fuel <= 0 && dest !== 'helios' && dest !== 'ember') {
    log(`Arrived at ${SYSTEMS[dest].name} on empty tanks.`);
    endGame('fuel');
    return;
  }
  if (state.daysLeft <= 0) {
    log(`The fourteenth day ends at ${SYSTEMS[dest].name}.`);
    endGame('days');
    return;
  }

  log(`Arrived at ${SYSTEMS[dest].name}.`);
  setView('vista');
  runArrivalSurvey(dest);
  if (dest === 'observatory' && !state.observatoryBeat) {
    state.observatoryBeat = true;
    state.data += TUNING.OBSERVATORY_DATA;
    state.beats.push(OBSERVATORY_BEAT);
    log(`Lost Observatory surveyed — +${TUNING.OBSERVATORY_DATA} DATA. ${OBSERVATORY_BEAT.title}`);
  }
  refresh();
}

function runArrivalSurvey(dest) {
  const sys = SYSTEMS[dest];
  const gained = surveyOnArrival(state, dest);
  state.scanned[dest] = true;
  // arriving surveys the system — a full chart (all 9 scanned) reveals the
  // hidden tenth system, exactly as a remote scan does.
  maybeRevealObservatory();
  scanAnim = { start: performance.now(), dur: 1100, systemId: dest };
  sfx.scan();
  setTimeout(() => {
    if (state.current !== dest) return;
    if (sys.kind === 'relic') {
      log(`Survey: ${sys.name} — relic present, motif ${sys.motif}. (+${gained} DATA)`);
    } else if (sys.id === 'ember') {
      log(`Survey: ${sys.name} — relic present, motif ${sys.motif}; fuel cache detected. (+${gained} DATA)`);
    } else if (sys.id === 'helios') {
      log(`Survey: ${sys.name} — docks open, tanks full. (+${gained} DATA)`);
    } else if (sys.id === 'maw') {
      log(`Survey: ${sys.name} — slingshot lanes mapped. (+${gained} DATA)`);
    } else if (sys.id === 'throne') {
      log(`Survey: ${sys.name}.`);
    } else {
      log(`Survey: ${sys.name}. (+${gained} DATA)`);
    }
    refresh();
  }, 1150);
}

// ------------------------------------------------------------------ actions

const api = {
  onScan(id) {
    const r = scanSystem(state, id);
    const sys = SYSTEMS[id];
    if (r.already) {
      log(`${sys.name} is already scanned.`);
    } else {
      sfx.scan();
      if (r.relic) log(`Scan: ${sys.name} — RELIC PRESENT, motif ${r.motif}. (+${TUNING.SCAN_DATA} DATA)`);
      else log(`Scan: ${sys.name} — no relic. (+${TUNING.SCAN_DATA} DATA)`);
      if (state.current === id && state.view === 'vista') {
        scanAnim = { start: performance.now(), dur: 900, systemId: id };
      }
      maybeRevealObservatory();
    }
    refresh();
  },
  onTravel(dest) {
    startTravel(dest);
  },
  onInvestigate() {
    const sys = SYSTEMS[state.current];
    if (sys.kind !== 'relic' || state.relics[sys.id]) return;
    modalOpen = 'decode';
    openDecode(modalRoot, state, sys.id, {
      wrongGlyph() {
        state.fuel = Math.max(0, state.fuel - TUNING.FUEL_PER_WRONG_GLYPH);
        sfx.wrong();
        log(`Wrong glyph — −${TUNING.FUEL_PER_WRONG_GLYPH} fuel.`);
        refresh();
      },
      onDecoded(id) {
        decodeRelic(state, id);
        closeDecode();
        modalOpen = null;
        const s = SYSTEMS[id];
        log(`DECODED — ${s.relic.name} (${s.motif}). ${s.relic.text} (+${TUNING.DECODE_DATA} DATA)`);
        if (Object.keys(state.relics).length >= 6) {
          log('All six fragments decoded — link the three motif pairs on the mystery board (B).');
        }
        refresh();
      },
      onClose() {
        modalOpen = null;
        refresh();
      },
    });
  },
  onRefuel() {
    if (state.current !== 'helios') return;
    if (state.daysLeft < 2) {
      log('Not enough days left to spend one refuelling.');
      return;
    }
    state.fuel = state.maxFuel;
    state.daysLeft -= 1;
    state.heliosRefuels += 1;
    sfx.buy();
    log(`Refuelled at Helios Gate — tanks full (${state.maxFuel}), −1 day.`);
    refresh();
  },
  onCache() {
    if (state.current !== 'ember' || state.emberCacheTaken) return;
    state.emberCacheTaken = true;
    const before = state.fuel;
    state.fuel = Math.min(state.maxFuel, state.fuel + TUNING.EMBER_CACHE);
    sfx.buy();
    log(`Fuel cache claimed at Ember Reach — +${state.fuel - before} fuel (cache holds ${TUNING.EMBER_CACHE}).`);
    refresh();
  },
  onDock() {
    if (state.current !== 'helios') return;
    modalOpen = 'upgrades';
    openUpgrades(modalRoot, state, {
      onBought(def, level, cost) {
        log(`Upgrade bought: ${def.name} → level ${level} (−${cost} DATA). ${def.effect(level)}`);
        refresh();
      },
      onBuyFailed(why) {
        log(why);
      },
      onClose() {
        modalOpen = null;
        refresh();
      },
    });
  },
  onViewMap() { setView('map'); },
  onViewVista() { setView('vista'); },
  onToggleSling(on) {
    state.slingshot = on;
    log(`Slingshot assist ${on ? 'ON' : 'OFF'}.`);
    refresh();
  },
  onBoard() {
    modalOpen = 'board';
    openBoard(modalRoot, state, {
      onLinked(motif) {
        const beat = BOARD_BEATS[motif];
        state.beats.push(beat);
        log(`${beat.title} — ${beat.text}`);
        if (state.links.length >= 3) log('THE BOARD IS COMPLETE — the Silent Throne is open. Fly there.');
        refresh();
      },
      onWrongLink() { refresh(); },
      onClose() {
        modalOpen = null;
        refresh();
      },
    });
  },
  onCodex() {
    modalOpen = 'codex';
    openCodex(modalRoot, state, {
      onClose() {
        modalOpen = null;
        refresh();
      },
    });
  },
  onHelp() {
    modalOpen = 'help';
    openHelp(modalRoot, () => {
      modalOpen = null;
      refresh();
    });
  },
  onSound() {
    state.muted = !state.muted;
    sfx.setMuted(state.muted);
    log(state.muted ? 'Sound muted.' : 'Sound on.');
    refresh();
  },
};

function maybeRevealObservatory() {
  if (state.observatoryRevealed) return;
  const allScanned = Object.keys(SYSTEMS).every((id) => id === 'observatory' || state.scanned[id]);
  if (allScanned) {
    revealObservatory(state);
    log('Every system scanned — the charts resolve: a tenth system, the Lost Observatory, was hiding in the survey noise.');
    refresh();
  }
}

// ------------------------------------------------------------------ end

function endGame(kind) {
  state.over = true;
  state.won = kind === 'win';
  state.endReason = kind;
  if (kind === 'win') {
    state.score = finalScore(state);
    sfx.win();
    log(`EXPEDITION COMPLETE — ${TUNING.DAYS_START - state.daysLeft} days, ${state.fuel} fuel left, score ${state.score}.`);
  } else {
    sfx.lose();
    log(kind === 'fuel' ? 'EXPEDITION ENDED — out of fuel.' : 'EXPEDITION ENDED — out of days.');
  }
  refresh();
  showEnd(overlayRoot, state, kind, {
    onRestart() { restartRun(); },
  });
}

function restartRun() {
  closeDecode();
  modalRoot.innerHTML = '';
  overlayRoot.innerHTML = '';
  modalOpen = null;
  anim = null;
  scanAnim = null;
  state = newRun(makeSeed());
  resetLog();
  log('Expedition launched. Chart the Aurel Reach — scan, decode, link, open the Throne.');
  showTitle(overlayRoot, {
    onBegin() { beginRun(); },
    onHelp() { api.onHelp(); },
  });
  refresh();
}

function beginRun() {
  setView('vista');
  log('Expedition launched. Chart the Aurel Reach — scan, decode, link, open the Throne.');
  runArrivalSurvey('helios');
  refresh();
}

// ------------------------------------------------------------------ input

function armRestart() {
  const now = Date.now();
  const hint = document.getElementById('restart-hint');
  if (now < restartArmUntil) {
    clearTimeout(restartHintTimer);
    if (hint) hint.textContent = '';
    restartArmUntil = 0;
    restartRun();
    return;
  }
  restartArmUntil = now + 3000;
  if (hint) hint.textContent = 'Press R again to restart';
  clearTimeout(restartHintTimer);
  // the hint clears when its window expires (playtest-C defect 7e)
  const token = restartArmUntil;
  restartHintTimer = setTimeout(() => {
    if (restartArmUntil === token) {
      restartArmUntil = 0;
      if (hint) hint.textContent = '';
    }
  }, 3000);
}

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (state.over) return;
  if (decodeActive()) {
    if (k >= '1' && k <= '6') decodeKey(parseInt(k, 10) - 1);
    if (k === 'escape') closeModal();
    return;
  }
  if (modalOpen) {
    if (k === 'escape') closeModal();
    return;
  }
  if (state.view === 'title') {
    if (k === 'enter') {
      const b = document.getElementById('title-begin');
      if (b) b.click();
    }
    if (k === 'h') api.onHelp();
    return;
  }
  if (k >= '1' && k <= '9') {
    const id = Object.values(SYSTEMS).find((s) => s.key === k)?.id;
    if (id && (id !== 'observatory' || state.observatoryRevealed)) {
      state.selected = id;
      sfx.click();
      if (state.view !== 'map') setView('map');
      else refresh();
    }
    return;
  }
  if (k === '0' && state.observatoryRevealed) {
    state.selected = 'observatory';
    sfx.click();
    if (state.view !== 'map') setView('map');
    else refresh();
    return;
  }
  switch (k) {
    case 'enter':
      if (state.view === 'map' && state.selected !== state.current) startTravel(state.selected);
      break;
    case 'm':
      setView(state.view === 'map' ? 'vista' : 'map');
      sfx.click();
      break;
    case 'b':
      api.onBoard();
      break;
    case 'j':
      api.onCodex();
      break;
    case 'h':
      api.onHelp();
      break;
    case 'r':
      armRestart();
      break;
    case 'escape':
      if (state.view === 'map') setView('vista');
      break;
    default:
      break;
  }
});

cv.addEventListener('click', (e) => {
  if (state.over || modalOpen || state.view !== 'map' || state.travelling) return;
  const rect = cv.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (1280 / rect.width);
  const py = (e.clientY - rect.top) * (720 / rect.height);
  const id = systemAt(state, px, py);
  if (id) {
    state.selected = id;
    sfx.click();
    refresh();
  }
});

document.getElementById('btn-view').addEventListener('click', () => {
  if (state.over || modalOpen) return;
  setView(state.view === 'map' ? 'vista' : 'map');
  sfx.click();
});
document.getElementById('btn-board').addEventListener('click', () => { if (!state.over && !modalOpen) api.onBoard(); });
document.getElementById('btn-codex').addEventListener('click', () => { if (!state.over && !modalOpen) api.onCodex(); });
document.getElementById('btn-help').addEventListener('click', () => { if (!modalOpen) api.onHelp(); });
document.getElementById('btn-sound').addEventListener('click', () => api.onSound());

// ------------------------------------------------------------------ loop

function frame(now) {
  const t = now / 1000;
  if (state.view === 'title') {
    ctx.fillStyle = '#070a1c';
    ctx.fillRect(0, 0, 1280, 720);
    drawNebula(ctx, 1280, 720, t);
    drawStars(ctx, 1280, 720, 999, 220);
  } else if (state.view === 'map') {
    drawMap(ctx, state, anim, t);
  } else {
    let scanP = null;
    if (scanAnim) {
      scanP = Math.min(1, (now - scanAnim.start) / scanAnim.dur);
      if (scanP >= 1) scanAnim = null;
    }
    drawVista(ctx, state, t, scanP);
  }
  if (anim && now - anim.start >= anim.dur) {
    anim.progress = 1;
    finishTravel();
  } else if (anim) {
    anim.progress = Math.min(1, (now - anim.start) / anim.dur);
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ boot

showTitle(overlayRoot, {
  onBegin() { beginRun(); },
  onHelp() { api.onHelp(); },
});
renderHud(state);
renderPanel(state, api);
pushLog('Emberlight Expedition — chart the Aurel Reach.');
requestAnimationFrame(frame);
