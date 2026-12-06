// Emberlight Expedition — the glyph decode puzzle (DOM modal).
// Watch the flashing sequence, then repeat it (click, or keys 1–6).
// Length and speed escalate with each decoded relic; SCANNER upgrades reveal
// hint glyphs up front. A wrong glyph costs 1 fuel.

import { GLYPHS, SYSTEMS, decodeTier } from './config.js';
import { decodeSequence } from './random.js';
import { decodeTierFor } from './state.js';
import { sfx } from './audio.js';

let active = null;

export function decodeActive() {
  return active !== null;
}

export function decodeKey(i) {
  if (active) active.press(i);
}

export function openDecode(root, state, systemId, api) {
  closeDecode();
  const sys = SYSTEMS[systemId];
  const tier = decodeTierFor(state);
  const seq = decodeSequence(state.seed, systemId, tier.len);
  const hints = Math.min(state.upgrades.scanner, tier.len);

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'decode-modal';
  modal.innerHTML = `
    <div class="modal decode-modal" role="dialog" aria-label="Decode relic">
      <div class="modal-art">${sys.art === 'maw' ? '🕳️' : '◆'}</div>
      <h2>DECODE — ${sys.relic.name.toUpperCase()}</h2>
      <p class="modal-sub">${sys.name} · ${tier.len} glyphs · ${sys.motif} motif · SCANNER hints: ${hints}</p>
      <p class="decode-status" id="decode-status">Watch the sequence…</p>
      <div class="glyph-row" id="glyph-row"></div>
      <div class="decode-progress" id="decode-progress"></div>
      <p class="decode-hint">Repeat it with a click — or keys 1–6. Wrong glyph: −1 fuel.</p>
      <button class="btn ghost" id="decode-close">CLOSE</button>
    </div>`;
  root.appendChild(modal);

  const row = modal.querySelector('#glyph-row');
  const status = modal.querySelector('#decode-status');
  const progress = modal.querySelector('#decode-progress');
  const buttons = GLYPHS.map((g, i) => {
    const b = document.createElement('button');
    b.className = 'glyph';
    b.type = 'button';
    b.dataset.glyph = String(i);
    b.style.setProperty('--gc', g.color);
    b.innerHTML = `<span class="glyph-sym">${g.sym}</span><span class="glyph-name">${g.name} · ${i + 1}</span>`;
    b.addEventListener('click', () => ctrl.press(i));
    row.appendChild(b);
    return b;
  });

  // hint glyphs: pre-mark the first N of the sequence
  const hintSet = new Set(seq.slice(0, hints));
  buttons.forEach((b, i) => {
    if (hintSet.has(i)) b.classList.add('hint');
  });

  let phase = 'watch';
  let entry = [];
  let timers = [];
  let closed = false;

  function renderProgress() {
    progress.textContent = entry.map((g) => GLYPHS[g].sym).join(' ') || '—';
  }

  function flash(i, dur) {
    buttons[i].classList.add('flash');
    sfx.glyph(i);
    timers.push(setTimeout(() => buttons[i].classList.remove('flash'), dur));
  }

  function playSequence() {
    phase = 'watch';
    status.textContent = 'Watch the sequence…';
    entry = [];
    renderProgress();
    seq.forEach((g, idx) => {
      timers.push(setTimeout(() => {
        if (closed) return;
        flash(g, Math.min(500, tier.interval - 80));
        if (idx === seq.length - 1) {
          timers.push(setTimeout(() => {
            if (closed) return;
            phase = 'entry';
            status.textContent = 'Your turn — repeat the sequence.';
          }, tier.interval));
        }
      }, 700 + idx * tier.interval));
    });
  }

  const ctrl = {
    press(i) {
      if (closed || phase !== 'entry') return;
      flash(i, 260);
      entry.push(i);
      renderProgress();
      const pos = entry.length - 1;
      if (seq[pos] !== i) {
        // wrong glyph: −1 fuel, restart the watch from the top
        api.wrongGlyph();
        status.textContent = `Wrong glyph — −1 fuel. Watch again…`;
        entry = [];
        renderProgress();
        timers.push(setTimeout(() => { if (!closed) playSequence(); }, 900));
        return;
      }
      if (entry.length === seq.length) {
        phase = 'done';
        status.textContent = 'Decoded!';
        sfx.decode();
        timers.push(setTimeout(() => {
          if (closed) return;
          api.onDecoded(systemId);
        }, 450));
      }
    },
    close() {
      closed = true;
      timers.forEach(clearTimeout);
      modal.remove();
      active = null;
    },
  };

  modal.querySelector('#decode-close').addEventListener('click', () => {
    sfx.click();
    ctrl.close();
    api.onClose();
  });
  active = ctrl;
  renderProgress();
  playSequence();
  return ctrl;
}

export function closeDecode() {
  if (active) active.close();
}

export { decodeTier };
