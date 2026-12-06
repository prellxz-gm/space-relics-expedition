// Emberlight Expedition — HUD, side panel, log, help, title and end screens.
// All DOM chrome lives here; main.js owns the rules and the canvas loop.

import { SYSTEMS, HELP_TEXT, BOARD_BEATS, OBSERVATORY_BEAT, TUNING } from './config.js';
import { neighboursOf, legCost, canTravelTo, throneOpen, finalScore } from './state.js';
import { sfx } from './audio.js';

let logLines = [];

export function resetLog() {
  logLines = [];
  const el = document.getElementById('log');
  if (el) el.innerHTML = '';
}

export function pushLog(msg) {
  logLines.push(msg);
  if (logLines.length > 40) logLines.shift();
  const el = document.getElementById('log');
  if (!el) return;
  el.innerHTML = logLines.slice(-5).map((l) => `<div>${escapeHtml(l)}</div>`).join('');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function renderHud(state) {
  const set = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  set('hud-fuel-num', `${state.fuel} / ${state.maxFuel}`);
  const bar = document.getElementById('hud-fuel-bar');
  if (bar) bar.style.width = Math.max(0, Math.min(100, (state.fuel / state.maxFuel) * 100)) + '%';
  set('hud-days', `${state.daysLeft}`);
  set('hud-relics', `${Object.keys(state.relics).length}/6`);
  set('hud-links', `${state.links.length}/3`);
  set('hud-data', `${state.data}`);
  set('hud-now', SYSTEMS[state.current].name);
  set('hud-eng', `ENG ${state.upgrades.engine}/3`);
  set('hud-tnk', `TNK ${state.upgrades.tanks}/2`);
  set('hud-scn', `SCN ${state.upgrades.scanner}/2`);
  const snd = document.getElementById('btn-sound');
  if (snd) snd.textContent = state.muted ? 'MUTED' : 'SOUND';
  const viewBtn = document.getElementById('btn-view');
  if (viewBtn) viewBtn.textContent = state.view === 'map' ? 'VISTA (M)' : 'MAP (M)';
  const daysEl = document.getElementById('hud-days-wrap');
  if (daysEl) daysEl.classList.toggle('urgent', state.daysLeft <= 3);
  const fuelEl = document.getElementById('hud-fuel-wrap');
  if (fuelEl) fuelEl.classList.toggle('urgent', state.fuel <= 12);
}

// The right-hand panel: vista actions in vista view, travel in map view.
export function renderPanel(state, api) {
  const panel = document.getElementById('panel');
  if (!panel) return;
  panel.innerHTML = '';
  if (state.view === 'vista') {
    renderVistaPanel(panel, state, api);
  } else {
    renderMapPanel(panel, state, api);
  }
}

function sectionTitle(panel, text) {
  const h = document.createElement('h2');
  h.className = 'panel-title';
  h.textContent = text;
  panel.appendChild(h);
}

function para(panel, text, cls) {
  const p = document.createElement('p');
  p.className = cls || 'panel-text';
  p.textContent = text;
  panel.appendChild(p);
}

function btn(panel, label, cls, onClick, disabled, title) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + (cls || '');
  if (disabled) b.classList.add('disabled');
  b.disabled = !!disabled;
  b.textContent = label;
  if (title) b.title = title;
  b.addEventListener('click', onClick);
  panel.appendChild(b);
  return b;
}

function renderVistaPanel(panel, state, api) {
  const sys = SYSTEMS[state.current];
  sectionTitle(panel, sys.name.toUpperCase());
  para(panel, sys.desc);
  para(panel, sys.flavour, 'panel-flavour');
  const scanned = !!state.scanned[sys.id];
  if (sys.kind === 'relic') {
    if (state.relics[sys.id]) {
      para(panel, `✓ DECODED — ${sys.relic.name} · motif ${sys.motif}`, 'panel-good');
      para(panel, sys.relic.text, 'panel-flavour');
    } else if (scanned) {
      para(panel, `Relic present — motif ${sys.motif}.`, 'panel-info');
      btn(panel, 'INVESTIGATE · DECODE', 'primary', () => api.onInvestigate());
    } else {
      para(panel, 'Unscanned. Something may be buried here.', 'panel-dim');
      btn(panel, 'SCAN THIS SYSTEM', '', () => api.onScan(sys.id));
    }
  }
  if (sys.id === 'helios') {
    btn(panel, 'DOCK — UPGRADES', '', () => api.onDock());
    btn(panel, 'REFUEL TO FULL · +1 DAY', '', () => api.onRefuel());
  }
  if (sys.id === 'ember' && !state.emberCacheTaken) {
    btn(panel, 'CLAIM FUEL CACHE · +25', 'primary', () => api.onCache());
  }
  if (sys.id === 'observatory' && !state.observatoryBeat) {
    para(panel, 'The dome is open. The log ends mid-sentence — but the star charts are yours.', 'panel-info');
  }
  btn(panel, 'VIEW GALAXY MAP (M)', '', () => api.onViewMap());
}

function renderMapPanel(panel, state, api) {
  const sys = SYSTEMS[state.selected];
  const scanned = !!state.scanned[sys.id];
  sectionTitle(panel, sys.name.toUpperCase());
  para(panel, sys.desc);
  if (sys.kind === 'relic') {
    if (state.relics[sys.id]) {
      para(panel, `✓ DECODED — ${sys.relic.name} · motif ${sys.motif}`, 'panel-good');
    } else if (scanned) {
      para(panel, `Relic present — motif ${sys.motif}. Fly here and INVESTIGATE.`, 'panel-info');
    } else {
      para(panel, 'UNSCANNED — relic presence unknown.', 'panel-dim');
    }
  }
  if (sys.id === 'ember' && !state.emberCacheTaken) {
    para(panel, (scanned || state.visited.ember) ? 'Fuel cache here: +25 once per visit.' : 'Old charts mention a depot here.', 'panel-info');
  }
  if (sys.id === 'throne') {
    para(panel, throneOpen(state) ? 'UNSEALED — the board is complete. Fly here to end the expedition.' : `SEALED — decode ${6 - Object.keys(state.relics).length} more relic(s), complete ${3 - state.links.length} more link(s).`, throneOpen(state) ? 'panel-good' : 'panel-dim');
  }
  if (sys.id !== state.current) {
    btn(panel, scanned ? 'SCAN (ALREADY SCANNED)' : 'SCAN THIS SYSTEM · FREE', '', () => api.onScan(sys.id), scanned);
  }

  // routes from the selected system
  const nb = neighboursOf(sys.id, state);
  if (nb.length) {
    para(panel, 'Routes from here:', 'panel-label');
    for (const n of nb) {
      const c = legCost(state, sys.id, n);
      const row = document.createElement('div');
      row.className = 'route-row';
      row.textContent = `→ ${SYSTEMS[n].name} · ${c.cost} fuel${c.slingSaving ? ` (slingshot saves ${c.slingSaving})` : ''}`;
      panel.appendChild(row);
    }
  }

  // travel from CURRENT system to SELECTED
  if (state.selected !== state.current) {
    const check = canTravelTo(state, state.selected);
    const c = check.ok ? check.cost : legCost(state, state.current, state.selected);
    let label = 'TRAVEL';
    if (c) {
      label = `TRAVEL · ${c.cost} FUEL · 1 DAY`;
      if (c.slingSaving) label += ` · SLINGSHOT −${c.slingSaving}`;
    }
    // Sealed Throne (and any refusal) renders DISABLED-dimmed, never
    // enabled-gold, and says why (playtest-C defect 7f).
    const b = btn(panel, label, 'primary travel-btn', () => api.onTravel(state.selected), !check.ok);
    if (!check.ok) {
      para(panel, check.why, 'panel-warn');
      b.classList.add('refused');
    }
  }

  // slingshot toggle
  const slingRow = document.createElement('label');
  slingRow.className = 'sling-row';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = state.slingshot;
  cb.id = 'slingshot-toggle';
  cb.addEventListener('change', () => api.onToggleSling(cb.checked));
  slingRow.appendChild(cb);
  slingRow.appendChild(document.createTextNode(' Slingshot assist — routes near the Maw cost 40% less'));
  panel.appendChild(slingRow);

  btn(panel, 'BACK TO VISTA (M)', '', () => api.onViewVista());
}

export function openHelp(root, onClose) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'help-modal';
  let rows = '';
  for (const [k, v] of HELP_TEXT) rows += `<div class="help-row"><strong>${k}</strong><span>${v}</span></div>`;
  modal.innerHTML = `
    <div class="modal help-modal" role="dialog" aria-label="How to play">
      <h2>HOW TO PLAY</h2>
      <p class="modal-sub">Emberlight Expedition — chart the Aurel Reach, decode six relics, open the Throne.</p>
      ${rows}
      <button class="btn ghost" id="help-close">CLOSE</button>
    </div>`;
  root.appendChild(modal);
  modal.querySelector('#help-close').addEventListener('click', () => {
    sfx.click();
    modal.remove();
    onClose();
  });
}

export function showTitle(root, api) {
  const el = document.createElement('div');
  el.className = 'title-screen';
  el.id = 'title-screen';
  el.innerHTML = `
    <div class="title-inner">
      <p class="title-kicker">MAKE.FUN · BEST SPACE EXPLORATION GAME</p>
      <h1>EMBERLIGHT<br>EXPEDITION</h1>
      <p class="title-tag">Six relics. Three truths. One sealed Throne — on 70 fuel and 14 days.</p>
      <p class="title-brief">Scan nine systems. Decode the fragments. Link the pairs that share a motif. Spend DATA at the Helios dock, mind the flares — and find the system no chart remembers.</p>
      <div class="title-btns">
        <button class="btn primary big" id="title-begin">BEGIN EXPEDITION</button>
        <button class="btn big" id="title-help">HOW TO PLAY</button>
      </div>
      <p class="title-foot">Mouse + keyboard · 1–9 select · Enter travel · M map · B board · J codex · H help</p>
    </div>`;
  root.appendChild(el);
  el.querySelector('#title-begin').addEventListener('click', () => {
    sfx.click();
    el.remove();
    api.onBegin();
  });
  el.querySelector('#title-help').addEventListener('click', () => {
    sfx.click();
    api.onHelp();
  });
}

export function showEnd(root, state, kind, api) {
  const el = document.createElement('div');
  el.className = 'end-screen';
  el.id = 'end-screen';
  const routeNames = state.routeTaken.map((id) => SYSTEMS[id].name).join(' → ');
  const beats = state.beats.map((b) => `<div class="beat"><strong>${b.title}</strong><span>${b.text}</span></div>`).join('');
  if (kind === 'win') {
    state.score = finalScore(state);
    el.innerHTML = `
      <div class="end-inner win">
        <p class="title-kicker">THE SILENT THRONE OPENS</p>
        <h1>THE REACH REMEMBERS YOU</h1>
        <p class="end-story">Six fragments. Three truths. The door that waited ten thousand years swings open — and the Reach, at last, tells you its name.</p>
        <div class="journey">
          <h3>YOUR JOURNEY</h3>
          <p class="journey-route">${routeNames}</p>
          <div class="journey-stats">
            <div><strong>${TUNING.DAYS_START - state.daysLeft}</strong><span>days used of ${TUNING.DAYS_START}</span></div>
            <div><strong>${state.fuel}</strong><span>fuel left</span></div>
            <div><strong>${Object.keys(state.relics).length}/6</strong><span>relics decoded</span></div>
            <div><strong>${state.links.length}/3</strong><span>board links</span></div>
            <div><strong>${state.data}</strong><span>DATA held</span></div>
            <div><strong>${state.legs}</strong><span>legs flown</span></div>
          </div>
        </div>
        ${beats ? `<div class="end-beats"><h3>THE TRUTHS YOU FOUND</h3>${beats}</div>` : ''}
        <p class="end-score">EXPEDITION SCORE — <strong>${state.score}</strong></p>
        <div class="title-btns"><button class="btn primary big" id="end-again">FLY AGAIN</button></div>
      </div>`;
  } else {
    el.innerHTML = `
      <div class="end-inner lose">
        <p class="title-kicker">EXPEDITION ENDED</p>
        <h1>${kind === 'fuel' ? 'ADRIFT IN THE DARK' : 'OUT OF DAYS'}</h1>
        <p class="end-story">${kind === 'fuel'
          ? 'The tanks run dry between the stars. The Reach keeps its silence — this time.'
          : 'Fourteen days pass, and the Throne is still sealed. The Reach waits for a faster ship.'}</p>
        <div class="journey">
          <h3>HOW FAR YOU GOT</h3>
          <p class="journey-route">${routeNames}</p>
          <div class="journey-stats">
            <div><strong>${Object.keys(state.relics).length}/6</strong><span>relics decoded</span></div>
            <div><strong>${state.links.length}/3</strong><span>board links</span></div>
            <div><strong>${state.legs}</strong><span>legs flown</span></div>
          </div>
        </div>
        <div class="title-btns"><button class="btn primary big" id="end-again">TRY AGAIN</button></div>
      </div>`;
  }
  root.appendChild(el);
  el.querySelector('#end-again').addEventListener('click', () => {
    sfx.click();
    el.remove();
    api.onRestart();
  });
}
