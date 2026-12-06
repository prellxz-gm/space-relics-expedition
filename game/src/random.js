// Emberlight Expedition — seeded randomness. Small, deterministic, no dependencies.

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A shuffled copy of arr, driven by a seeded rng.
export function shuffled(arr, rng) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The decode sequence for one relic: seeded by run seed + system id, so no
// two systems ever flash the same order.
export function decodeSequence(seed, systemId, length) {
  const rng = mulberry32(hashString(seed + ':' + systemId));
  const seq = [];
  for (let i = 0; i < length; i++) seq.push(Math.floor(rng() * 6));
  return seq;
}

// The travel-event roll for leg n (0-based): ~1 in 3 legs fires an event.
export function legEvent(seed, legIndex) {
  const rng = mulberry32(hashString(seed + ':leg:' + legIndex));
  const roll = rng();
  if (roll >= 0.34) return null;
  return Math.floor(rng() * 3);
}
