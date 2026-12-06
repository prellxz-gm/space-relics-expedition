// Emberlight Expedition — the Helios dock upgrade shop (DOM modal).
// DATA buys three tracks: ENGINE (−1 fuel/leg), TANKS (+25 max fuel),
// SCANNER (glyph hints while decoding). Costs rise per level.

import { UPGRADES } from './config.js';
import { buyUpgrade } from './state.js';
import { sfx } from './audio.js';

export function openUpgrades(root, state, api) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'upgrades-modal';
  modal.innerHTML = `
    <div class="modal upgrades-modal" role="dialog" aria-label="Helios dock upgrades">
      <h2>HELIOS DOCK — UPGRADES</h2>
      <p class="modal-sub">Spend DATA earned from decodes, scans and surveys. <span id="upg-data"></span></p>
      <div class="upg-list" id="upg-list"></div>
      <button class="btn ghost" id="upg-close">CLOSE</button>
    </div>`;
  root.appendChild(modal);

  const list = modal.querySelector('#upg-list');
  const dataLine = modal.querySelector('#upg-data');

  function render() {
    dataLine.textContent = `You hold ${state.data} DATA.`;
    list.innerHTML = '';
    for (const def of Object.values(UPGRADES)) {
      const lvl = state.upgrades[def.id];
      const maxed = lvl >= def.max;
      const cost = maxed ? null : def.costs[lvl];
      const afford = !maxed && state.data >= cost;
      const row = document.createElement('div');
      row.className = 'upg-row';
      row.innerHTML = `
        <div class="upg-icon">${def.icon}</div>
        <div class="upg-body">
          <strong>${def.name} ${'●'.repeat(lvl)}${'○'.repeat(def.max - lvl)}</strong>
          <span>${def.desc}</span>
          <span class="upg-effect">${maxed ? 'MAXED — ' + def.effect(lvl) : 'Now: ' + def.effect(lvl) + ' → next: ' + def.effect(lvl + 1)}</span>
        </div>`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn' + (afford ? '' : ' disabled');
      b.disabled = !afford;
      b.textContent = maxed ? 'MAXED' : `BUY · ${cost} DATA`;
      b.addEventListener('click', () => {
        const r = buyUpgrade(state, def.id);
        if (r.ok) {
          sfx.buy();
          api.onBought(def, r.level, r.cost);
          render();
        } else {
          api.onBuyFailed(r.why);
        }
      });
      row.appendChild(b);
      list.appendChild(row);
    }
  }

  modal.querySelector('#upg-close').addEventListener('click', () => {
    sfx.click();
    modal.remove();
    api.onClose();
  });
  render();
}
