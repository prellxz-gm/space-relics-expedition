// Emberlight Expedition — the mystery board (DOM modal).
// Six relic cards, each printed with its motif. Link the two that share a
// motif; three true links open the Throne. LINKED labels sit INSIDE the card.

import { SYSTEMS, RELIC_SYSTEMS, MOTIFS, BOARD_BEATS } from './config.js';
import { linkMotif, motifOfRelic } from './state.js';
import { sfx } from './audio.js';

export function openBoard(root, state, api) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'board-modal';
  modal.innerHTML = `
    <div class="modal board-modal" role="dialog" aria-label="Mystery board">
      <h2>MYSTERY BOARD</h2>
      <p class="modal-sub">Link the two fragments that share a motif. ${state.links.length}/3 links complete.</p>
      <p class="board-rule">RULE — each motif (SPIRAL · EYE · SEED) belongs to exactly two relics. Link the pair that shares one.</p>
      <div class="board-grid" id="board-grid"></div>
      <p class="board-message" id="board-message">${state.links.length >= 3 ? 'The board is complete. The Throne is open.' : 'Click two relic cards to try a link.'}</p>
      <div class="board-beats" id="board-beats"></div>
      <button class="btn ghost" id="board-close">CLOSE</button>
    </div>`;
  root.appendChild(modal);

  const grid = modal.querySelector('#board-grid');
  const msg = modal.querySelector('#board-message');
  const beatsBox = modal.querySelector('#board-beats');
  let picked = [];

  function renderBeats() {
    beatsBox.innerHTML = '';
    for (const motif of state.links) {
      const b = BOARD_BEATS[motif];
      const d = document.createElement('div');
      d.className = 'beat';
      d.innerHTML = `<strong>${b.title}</strong><span>${b.text}</span>`;
      beatsBox.appendChild(d);
    }
  }

  function renderCards() {
    grid.innerHTML = '';
    picked = [];
    for (const id of RELIC_SYSTEMS) {
      const sys = SYSTEMS[id];
      const decoded = !!state.relics[id];
      const motif = sys.motif;
      const linked = decoded && state.links.includes(motif);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'relic-card' + (decoded ? ' decoded' : ' locked') + (linked ? ' linked' : '');
      card.dataset.system = id;
      card.innerHTML = decoded
        ? `<span class="relic-motif" style="--mc:${MOTIFS[motif].color}">${MOTIFS[motif].glyph} ${motif}</span>
           <span class="relic-name">${sys.relic.name}</span>
           <span class="relic-from">${sys.name}</span>
           ${linked ? '<span class="linked-tag">LINKED ✓</span>' : ''}`
        : `<span class="relic-motif dim">? MOTIF HIDDEN</span>
           <span class="relic-name">Undiscovered fragment</span>
           <span class="relic-from">${state.scanned[id] ? sys.name + ' — relic here' : 'Somewhere in the Reach…'}</span>`;
      card.addEventListener('click', () => onPick(card, id, decoded));
      grid.appendChild(card);
    }
    renderBeats();
  }

  function onPick(card, id, decoded) {
    if (!decoded) {
      msg.textContent = 'That fragment is not decoded yet — find its relic and decode it first.';
      return;
    }
    if (state.links.includes(SYSTEMS[id].motif)) {
      msg.textContent = 'That motif is already linked.';
      return;
    }
    if (picked.includes(id)) {
      picked = picked.filter((p) => p !== id);
      card.classList.remove('picked');
      return;
    }
    picked.push(id);
    card.classList.add('picked');
    sfx.click();
    if (picked.length === 2) {
      const [a, b] = picked;
      const ma = motifOfRelic(a);
      const mb = motifOfRelic(b);
      if (ma === mb) {
        linkMotif(state, ma);
        sfx.link();
        const beat = BOARD_BEATS[ma];
        msg.textContent = `LINKED — ${ma}: ${SYSTEMS[a].relic.name} + ${SYSTEMS[b].relic.name}. ${beat.title}`;
        api.onLinked(ma);
        if (state.links.length >= 3) {
          msg.textContent = 'THE BOARD IS COMPLETE — the Silent Throne is open. Fly there.';
        }
      } else {
        msg.textContent = `No link — ${SYSTEMS[a].relic.name} is ${ma}, ${SYSTEMS[b].relic.name} is ${mb}. Link relics that share a motif.`;
        api.onWrongLink();
      }
      renderCards();
    }
  }

  modal.querySelector('#board-close').addEventListener('click', () => {
    sfx.click();
    modal.remove();
    api.onClose();
  });
  renderCards();
}
