// Emberlight Expedition — travel events (DOM modal).
// About one leg in three, the flight is interrupted. Every event offers a
// choice, and at least one option is always affordable — never a softlock,
// never an unavoidable loss.

import { EVENTS, SYSTEMS, RELIC_SYSTEMS } from './config.js';
import { revealObservatory } from './state.js';
import { sfx } from './audio.js';

export function openEvent(root, state, eventIdx, api) {
  const def = EVENTS[eventIdx];
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'event-modal';
  modal.innerHTML = `
    <div class="modal event-modal" role="dialog" aria-label="Travel event">
      <div class="modal-art">⚠</div>
      <h2>${def.title}</h2>
      <p class="modal-sub">${def.text}</p>
      <div class="event-options" id="event-options"></div>
    </div>`;
  root.appendChild(modal);
  sfx.event();

  const box = modal.querySelector('#event-options');

  function affordable(opt) {
    // An event must never strand the ship: a fuel cost must leave at least
    // 1 fuel in hand unless the destination can refuel, and a day cost must
    // leave at least 1 day unless the destination is the Throne (a
    // Throne-bound final jump wins). Anything else is always pickable.
    if (opt.cost.fuel) {
      if (state.fuel - opt.cost.fuel < 0) return false;
      if (state.fuel - opt.cost.fuel < 1 && !['helios', 'ember'].includes(state.arrivalPending)) return false;
    }
    if (opt.cost.days) {
      if (state.daysLeft - opt.cost.days < 0) return false;
      if (state.daysLeft - opt.cost.days < 1 && state.arrivalPending !== 'throne') return false;
    }
    return true;
  }

  let anyAffordable = false;
  for (const opt of def.options) {
    const ok = affordable(opt);
    if (ok) anyAffordable = true;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn event-btn' + (ok ? '' : ' disabled');
    b.disabled = !ok;
    b.innerHTML = `<strong>${opt.label}</strong><span>${opt.detail}${ok ? '' : ' — cannot afford'}</span>`;
    b.addEventListener('click', () => choose(opt));
    box.appendChild(b);
  }
  if (!anyAffordable) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn event-btn';
    b.innerHTML = '<strong>Coast through the edge</strong><span>no cost — ride it out quiet</span>';
    b.addEventListener('click', () => choose({ id: 'coast', label: 'Coast through the edge', cost: {} }));
    box.appendChild(b);
  }

  function choose(opt) {
    sfx.click();
    if (opt.cost.fuel) state.fuel -= opt.cost.fuel;
    if (opt.cost.days) state.daysLeft -= opt.cost.days;
    let extra = '';
    if (opt.gain && opt.gain.data) {
      state.data += opt.gain.data;
      extra += ` +${opt.gain.data} DATA.`;
    }
    if (opt.revealObservatory) {
      if (revealObservatory(state)) {
        extra += ' The signal triangulates — a tenth system appears on the charts: the Lost Observatory!';
        api.onObservatoryRevealed();
      }
    }
    if (opt.hint) {
      const unknown = RELIC_SYSTEMS.filter((id) => !state.scanned[id]);
      if (unknown.length) {
        const pick = unknown[Math.floor(Math.random() * unknown.length)];
        state.scanned[pick] = true;
        extra += ` The knot spits out a survey echo: ${SYSTEMS[pick].name} holds a relic — motif ${SYSTEMS[pick].motif}.`;
      } else {
        extra += ' The knot shows you nothing new — every relic is already charted.';
      }
    }
    api.onEventResolved(def, opt, extra);
    modal.remove();
  }
}
