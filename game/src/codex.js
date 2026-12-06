// Emberlight Expedition — the codex / journal (DOM modal).
// Every story beat and every decoded relic, re-readable for the whole run.

import { SYSTEMS, RELIC_SYSTEMS } from './config.js';
import { sfx } from './audio.js';

export function openCodex(root, state, api) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'codex-modal';
  modal.innerHTML = `
    <div class="modal codex-modal" role="dialog" aria-label="Codex">
      <h2>CODEX — WHAT THE REACH TOLD YOU</h2>
      <p class="modal-sub">Every beat and every relic, kept for the run. Nothing here is lost.</p>
      <div class="codex-section"><h3>STORY BEATS</h3><div id="codex-beats"></div></div>
      <div class="codex-section"><h3>DECODED RELICS</h3><div id="codex-relics"></div></div>
      <button class="btn ghost" id="codex-close">CLOSE</button>
    </div>`;
  root.appendChild(modal);

  const beats = modal.querySelector('#codex-beats');
  if (!state.beats.length) {
    beats.innerHTML = '<p class="codex-empty">No beats yet — link relics on the mystery board to uncover the story.</p>';
  } else {
    for (const b of state.beats) {
      const d = document.createElement('div');
      d.className = 'beat';
      d.innerHTML = `<strong>${b.title}</strong><span>${b.text}</span>`;
      beats.appendChild(d);
    }
  }

  const relics = modal.querySelector('#codex-relics');
  const decoded = RELIC_SYSTEMS.filter((id) => state.relics[id]);
  if (!decoded.length) {
    relics.innerHTML = '<p class="codex-empty">No relics decoded yet.</p>';
  } else {
    for (const id of decoded) {
      const sys = SYSTEMS[id];
      const d = document.createElement('div');
      d.className = 'beat';
      d.innerHTML = `<strong>${sys.relic.name} — ${sys.name} · ${sys.motif}</strong><span>${sys.relic.text}</span>`;
      relics.appendChild(d);
    }
  }

  modal.querySelector('#codex-close').addEventListener('click', () => {
    sfx.click();
    modal.remove();
    api.onClose();
  });
}
