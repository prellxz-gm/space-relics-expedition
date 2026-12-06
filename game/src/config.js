// Emberlight Expedition — world data: systems, routes, relics, upgrades, events.
// One clear job: every tunable number and every line of fiction lives here.

export const TUNING = {
  FUEL_START: 70,
  DAYS_START: 14,
  FUEL_PER_WRONG_GLYPH: 1,
  EMBER_CACHE: 25,
  SLINGSHOT_FACTOR: 0.6,
  SCAN_DATA: 3,
  SURVEY_DATA: 5,
  DECODE_DATA: 10,
  OBSERVATORY_DATA: 15,
  EVENT_DATA: 6,
  SCORE_FUEL: 15,
  SCORE_DAY: 40,
  SCORE_DATA: 3,
  SCORE_BASE: 500,
};

export const MOTIFS = {
  SPIRAL: { name: 'SPIRAL', glyph: '🌀', color: '#7fd4ff', blurb: 'a coil that never ends' },
  EYE: { name: 'EYE', glyph: '👁', color: '#ffd27f', blurb: 'a watchful eye, lid half shut' },
  SEED: { name: 'SEED', glyph: '🌱', color: '#9dff8a', blurb: 'a seed asleep in glass' },
};

// motif -> the two relic systems that share it (exactly 3 pairs, exactly 2 each)
export const MOTIF_PAIRS = {
  SPIRAL: ['varn', 'derelict'],
  EYE: ['keth', 'vault'],
  SEED: ['choir', 'ember'],
};

export const SYSTEMS = {
  helios: {
    id: 'helios', key: '1', name: 'Helios Gate', x: 150, y: 390,
    kind: 'gate', color: '#ffd27f', size: 26,
    tag: 'DOCK · REFUEL',
    desc: 'The last lit doorway of the old empire. Its docks still take ships, and its tanks still fill.',
    flavour: 'Dock crews wave you in. The gate hums like a held note.',
    art: 'gate',
  },
  varn: {
    id: 'varn', key: '2', name: 'Varn Hollow', x: 335, y: 205,
    kind: 'relic', color: '#b48cff', size: 22, motif: 'SPIRAL',
    tag: 'RELIC · SPIRAL',
    desc: 'A hollow world, its canyons carved in one long spiral, as if something enormous once stirred here.',
    flavour: 'Wind moves through the canyons in a slow, patient coil.',
    relic: { name: 'The Coil Fragment', text: 'A shard of dark glass, warm as a held hand. Inside it, a spiral turns — and turns — and never arrives.' },
    art: 'crater',
  },
  keth: {
    id: 'keth', key: '3', name: "Keth's Tear", x: 525, y: 335,
    kind: 'relic', color: '#7fd4ff', size: 22, motif: 'EYE',
    tag: 'RELIC · EYE',
    desc: 'A frozen ocean world. Beneath the ice, something the size of a city blinks, once a century.',
    flavour: 'The ice ticks as it contracts. Somewhere below, an eye opens — and closes.',
    relic: { name: 'The Watcher Fragment', text: 'A lens of black ice. When you lift it, you feel watched — not unkindly, the way a lighthouse watches.' },
    art: 'ice',
  },
  vault: {
    id: 'vault', key: '4', name: 'Buried Vault', x: 705, y: 175,
    kind: 'relic', color: '#ffd27f', size: 22, motif: 'EYE',
    tag: 'RELIC · EYE',
    desc: 'A vault sunk into a desert of gold dust, its door carved with a single open eye.',
    flavour: 'The dust here is fine as flour. Footprints fill themselves in behind you.',
    relic: { name: 'The Lid Fragment', text: 'A gold plate, eyelid-shaped, etched with a warning in a language that reads itself to you.' },
    art: 'desert',
  },
  maw: {
    id: 'maw', key: '5', name: 'Maw of Aurel', x: 865, y: 385,
    kind: 'maw', color: '#ff8a7f', size: 30,
    tag: 'BLACK HOLE · SLINGSHOT',
    desc: 'The black hole at the heart of the Reach. Its gravity is a road, if you know how to fall.',
    flavour: 'Light bends around it like water around a stone. Your instruments sing.',
    art: 'maw',
  },
  choir: {
    id: 'choir', key: '6', name: 'Signal Choir', x: 705, y: 545,
    kind: 'relic', color: '#9dff8a', size: 22, motif: 'SEED',
    tag: 'RELIC · SEED',
    desc: 'A jungle world that broadcasts. Every leaf, every spore, humming one shared note.',
    flavour: 'The hum resolves, for a second, into something almost like a lullaby.',
    relic: { name: 'The Humming Seed', text: 'A seed that hums in your palm. It has been singing for ten thousand years, waiting for someone to hear the words.' },
    art: 'jungle',
  },
  derelict: {
    id: 'derelict', key: '7', name: 'The Derelict', x: 480, y: 565,
    kind: 'relic', color: '#c9c9d4', size: 22, motif: 'SPIRAL',
    tag: 'RELIC · SPIRAL',
    desc: 'A dead station, turning slowly, its corridors spiralled like a shell. Its crew left in a hurry.',
    flavour: 'Emergency lights still pulse, patient as a heartbeat, in empty halls.',
    relic: { name: 'The Shell Fragment', text: 'A coil of hull-metal, grown not built. The station did not dock here — it hatched here.' },
    art: 'station',
  },
  ember: {
    id: 'ember', key: '8', name: 'Ember Reach', x: 285, y: 570,
    kind: 'relic', color: '#ff9a5c', size: 22, motif: 'SEED',
    tag: 'RELIC · SEED · FUEL CACHE',
    desc: 'A volcanic world, ember-lit. An old depot hides in the caldera — fuel, if you can find it.',
    flavour: 'Ash falls like slow snow. Below, in the caldera, old tanks still hold their warmth.',
    relic: { name: 'The Ember Seed', text: 'A seed of cooled lava, warm at its core. It pulses, once, like a heart remembering how.' },
    art: 'volcano',
  },
  throne: {
    id: 'throne', key: '9', name: 'The Silent Throne', x: 1055, y: 195,
    kind: 'throne', color: '#e8e8ff', size: 26,
    tag: 'SEALED · NEEDS 6 RELICS + 3 LINKS',
    desc: 'A white structure, silent, at the edge of the Reach. It waits for the six fragments and the three truths they make.',
    flavour: 'It does not speak. It does not need to. The door knows what it is waiting for.',
    art: 'throne',
  },
  observatory: {
    id: 'observatory', key: '0', name: 'Lost Observatory', x: 1055, y: 545,
    kind: 'hidden', color: '#8affd4', size: 20,
    tag: 'HIDDEN · SURVEY BONUS',
    desc: 'An observatory no chart remembers, its dome open to a sky full of answers.',
    flavour: 'The telescopes still track, though no one is left to look through them.',
    relic: null,
    art: 'observatory',
  },
};

export const SYSTEM_ORDER = ['helios', 'varn', 'keth', 'vault', 'maw', 'choir', 'derelict', 'ember', 'throne'];
export const RELIC_SYSTEMS = ['varn', 'keth', 'vault', 'choir', 'derelict', 'ember'];

// [from, to, baseFuel, slingshotEligible]
export const ROUTES = [
  ['helios', 'varn', 12, false],
  ['varn', 'keth', 11, false],
  ['keth', 'vault', 12, false],
  ['vault', 'maw', 12, true],
  ['maw', 'choir', 11, true],
  ['choir', 'derelict', 11, false],
  ['derelict', 'ember', 13, false],
  ['ember', 'throne', 13, false],
  ['helios', 'ember', 10, false],
  ['varn', 'vault', 14, false],
  ['keth', 'maw', 13, true],
  ['helios', 'derelict', 12, false],
  ['vault', 'throne', 15, false],
  ['choir', 'ember', 9, false],
  ['maw', 'observatory', 9, true],
  ['observatory', 'throne', 10, false],
];

export const UPGRADES = {
  engine: {
    id: 'engine', name: 'ENGINE', icon: '▲', max: 3,
    costs: [20, 30, 45],
    desc: 'Tuned burn: every leg costs 1 less fuel per level.',
    effect: (lvl) => `−${lvl} fuel / leg`,
  },
  tanks: {
    id: 'tanks', name: 'TANKS', icon: '▣', max: 2,
    costs: [25, 40],
    desc: 'Auxiliary tanks: +25 maximum fuel per level.',
    effect: (lvl) => `max fuel ${TUNING.FUEL_START + 25 * lvl}`,
  },
  scanner: {
    id: 'scanner', name: 'SCANNER', icon: '◉', max: 2,
    costs: [15, 25],
    desc: 'Deep-scan array: each decode reveals 1 glyph hint per level.',
    effect: (lvl) => `${lvl} glyph hint${lvl > 1 ? 's' : ''} / decode`,
  },
};

export const GLYPHS = [
  { id: 0, sym: '✦', name: 'Star', color: '#ffd27f' },
  { id: 1, sym: '◐', name: 'Moon', color: '#7fd4ff' },
  { id: 2, sym: '⬡', name: 'Hex', color: '#9dff8a' },
  { id: 3, sym: '✧', name: 'Spark', color: '#ff8a7f' },
  { id: 4, sym: '◈', name: 'Gem', color: '#b48cff' },
  { id: 5, sym: '◎', name: 'Ring', color: '#8affd4' },
];

// decode length / flash speed by how many relics the player has already decoded
export function decodeTier(decodedCount) {
  if (decodedCount < 2) return { len: 4, interval: 650 };
  if (decodedCount < 4) return { len: 5, interval: 550 };
  return { len: 6, interval: 480 };
}

export const BOARD_BEATS = {
  SPIRAL: {
    title: 'THE FIRST BEAT — THE COIL',
    text: 'The Builders did not build the Reach. They grew it — one long spiral, turning inward, until the turning became a place.',
  },
  EYE: {
    title: 'THE SECOND BEAT — THE WATCHER',
    text: 'Something watched the Builders grow their world, and it kept watching after they were gone. It is still watching. It approves.',
  },
  SEED: {
    title: 'THE THIRD BEAT — THE SEED',
    text: 'The Builders locked their truth in the vault and hid the key inside a seed, then fed the seed to the black hole — so that only a traveller who had walked the whole Reach could ever open the Throne.',
  },
};

export const OBSERVATORY_BEAT = {
  title: 'THE LOST OBSERVATORY',
  text: 'The observatory log ends mid-sentence: "We watched the Builders leave. They did not die. They —" The rest is starlight.',
};

export const EVENTS = [
  {
    id: 'flare',
    title: 'SOLAR FLARE',
    text: 'A flare blooms off the star ahead — a wall of fire across your lane. Ride it out, or shelter and lose the day.',
    options: [
      { id: 'ride', label: 'Ride it out', detail: '−3 fuel', cost: { fuel: 3 } },
      { id: 'shelter', label: 'Shelter in shadow', detail: '−1 day', cost: { days: 1 } },
    ],
  },
  {
    id: 'derelict-signal',
    title: 'DERELICT SIGNAL',
    text: 'A faint beacon, repeating, from a dead hulk off-lane. It could be salvage. It could be a trap. It could be a map.',
    options: [
      { id: 'investigate', label: 'Investigate', detail: '−2 fuel · +6 DATA', cost: { fuel: 2 }, gain: { data: 6 }, revealObservatory: true },
      { id: 'ignore', label: 'Ignore it', detail: 'no cost', cost: {} },
    ],
  },
  {
    id: 'anomaly',
    title: 'GRAVITY ANOMALY',
    text: 'Space dimples ahead — a knot in gravity, humming. Probing it might shake a relic hint loose. It might just shake you.',
    options: [
      { id: 'probe', label: 'Probe the knot', detail: '−5 fuel · relic hint', cost: { fuel: 5 }, hint: true },
      { id: 'pass', label: 'Fly past', detail: 'no cost', cost: {} },
    ],
  },
];

export const HELP_TEXT = [
  ['GOAL', 'Decode all 6 relic fragments, link the 3 pairs that share a motif on the mystery board, then fly to the Silent Throne.'],
  ['FUEL & DAYS', 'Every leg costs fuel (shown before you fly) and 1 day. You start with 70 fuel and 14 days. Run out of fuel mid-route, or out of days, and the expedition ends.'],
  ['SCAN', 'Systems start UNSCANNED — nothing tells you where the relics are. SCAN a system (free) to learn if it holds a relic and which motif. Arriving somewhere surveys it too.'],
  ['DECODE', 'At a relic system, INVESTIGATE opens the glyph panel. Watch the flashing sequence, then repeat it — click, or press keys 1–6. Each wrong glyph costs 1 fuel. Later relics flash longer sequences, faster.'],
  ['THE BOARD', 'Every relic carries a motif: SPIRAL, EYE or SEED. Exactly two relics share each motif — link the pair that shares one. Three true links open the Throne.'],
  ['SLINGSHOT', 'Routes near the Maw of Aurel cost 40% less with slingshot assist on. The saving shows on the TRAVEL button before you fly.'],
  ['REFUEL', 'Helios Gate refuels to full for 1 extra day. Ember Reach hides a one-time +25 fuel cache.'],
  ['UPGRADES', 'Decodes, scans and surveys earn DATA. Spend it at the Helios dock: ENGINE (−1 fuel/leg), TANKS (+25 max fuel), SCANNER (glyph hints).'],
  ['EVENTS', 'About one leg in three, something interrupts the flight — a flare, a signal, an anomaly. Every event offers a choice; none of them can sink you on its own.'],
  ['HIDDEN', 'A tenth system is not on any chart. Scan everything — or answer a derelict signal — and it will find you.'],
  ['KEYS', '1–9 select systems · 0 Lost Observatory · Enter travel · M map / vista · B board · J codex · H help · R R restart · 1–6 glyphs while decoding · Esc close'],
];
