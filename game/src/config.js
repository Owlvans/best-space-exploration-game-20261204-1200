// VELA DRIFT — configuration: palette, tuning, world layout, discovery table.
// One palette across the whole game: deep indigo space, cyan instruments,
// warm amber for discoveries, coral for danger.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PALETTE = {
  space: '#0a0e24',
  spaceDeep: '#05070f',
  nebulaA: '#1c2a6b',
  nebulaB: '#3b1d5e',
  nebulaC: '#0e3a4d',
  star: '#e8f4ff',
  cyan: '#6ee7ff',
  cyanDim: '#2fa8c4',
  amber: '#ffb454',
  amberDeep: '#e08a1e',
  coral: '#ff6b5e',
  hull: '#c8d6e8',
  panel: 'rgba(10, 16, 38, 0.82)',
  panelEdge: '#2a3f6e',
  text: '#dfe9ff',
  textDim: '#8fa3c8',
};

export const TUNING = {
  thrustAccel: 300,      // px/s^2 while a thruster key is held
  maxSpeed: 340,         // px/s
  drag: 0.25,            // per-second velocity damping (drift, not a full stop)
  turnRate: 0,           // ship faces velocity; no separate turning
  thrustFuel: 4.5,       // fuel per second of thrust
  scanFuel: 2,           // fuel spent per completed scan
  scanRange: 260,        // px from a body to scan it
  scanTime: 1.4,         // seconds of holding scan
  missionSeconds: 420,   // mission clock (7:00)
  startFuel: 100,
  startHull: 100,
  dataGoal: 200,         // data needed before the run home counts
  hazardHull: 14,        // hull lost to a hazard discovery
  worldW: 3600,
  worldH: 2400,
};

// Every body in the Vela Reach system: where it sits, how it looks, what it hides.
// `kind` picks the painter in render.js; `find` is what a scan reveals.
export const BODIES = [
  {
    id: 'haven', name: 'HAVEN RING', kind: 'station', x: 1800, y: 2050, r: 46,
    tag: 'HOME STATION', blurb: 'Your berth. Return here with 200 data to finish the run.',
    find: { type: 'home', title: 'HAVEN RING', text: 'Home station. Dock here once your survey is complete.', data: 0, fuel: 0, hull: 0 },
  },
  {
    id: 'ember', name: 'EMBER', kind: 'lava', x: 640, y: 520, r: 62,
    tag: 'LAVA WORLD', blurb: 'A young world still cooling. Magma vents glow through the crust.',
    find: { type: 'hazard', title: 'MAGMA VENT FIELD', text: 'A vent blows superheated rock across your hull. Hull -14.', data: 0, fuel: 0, hull: -14 },
  },
  {
    id: 'tidewater', name: 'TIDEWATER', kind: 'ocean', x: 2960, y: 560, r: 80,
    tag: 'OCEAN WORLD', blurb: 'One endless sea under a thin sky. Something moves beneath the waves.',
    find: { type: 'life', title: 'LIFE SIGNS DETECTED', text: 'Bioluminescent swarms pulse in the deep water. A first contact, of a kind. Data +40.', data: 40, fuel: 0, hull: 0 },
  },
  {
    id: 'dune', name: 'DUNE', kind: 'desert', x: 880, y: 1920, r: 70,
    tag: 'DESERT WORLD', blurb: 'Wind-carved dunes hide a signal that is older than the colony.',
    find: { type: 'artifact', title: 'SUNKEN RELAY', text: 'A pre-colony relay, buried in sand, still answering. Its star charts are intact. Data +50.', data: 50, fuel: 0, hull: 0 },
  },
  {
    id: 'aurelia', name: 'AURELIA', kind: 'gas', x: 2760, y: 1820, r: 112,
    tag: 'RINGED GIANT', blurb: 'A banded giant with a ring of ice. Its upper clouds hide fuel.',
    find: { type: 'fuel', title: 'HELIUM-3 SCOOP', text: 'You skim the cloud tops and fill the tanks from the giant itself. Fuel +45.', data: 0, fuel: 45, hull: 0 },
  },
  {
    id: 'glaciem', name: 'GLACIEM', kind: 'ice', x: 1800, y: 330, r: 58,
    tag: 'ICE WORLD', blurb: 'A frozen world with a bright cap and a dark secret under the ice.',
    find: { type: 'sample', title: 'ICE CORE SAMPLE', text: 'The core holds trapped gases and old organic traces. Data +30, Fuel +10.', data: 30, fuel: 10, hull: 0 },
  },
  {
    id: 'kestrel', name: 'KESTREL WRECK', kind: 'wreck', x: 3160, y: 1300, r: 40,
    tag: 'DERELICT', blurb: 'The survey ship Kestrel, silent for eleven years. Her beacon still ticks.',
    find: { type: 'artifact', title: 'KESTREL BLACK BOX', text: 'The recorder survived. It names a place no chart lists: the Veil. Data +60. New route opened.', data: 60, fuel: 0, hull: 0 },
  },
  {
    id: 'veil', name: 'THE VEIL', kind: 'anomaly', x: 560, y: 1280, r: 52,
    tag: 'ANOMALY', blurb: 'A fold in the dark that was not on any chart until the Kestrel named it.',
    find: { type: 'signal', title: 'THE VEIL ANSWERS', text: 'A signal folds back on itself and resolves into a star map of places beyond the Reach. Data +80.', data: 80, fuel: 0, hull: 0 },
  },
];

export const SHIP = {
  name: 'SS VELA',
  startX: 1800,
  startY: 1880,
  radius: 14,
};

export const STRINGS = {
  title: 'VELA DRIFT',
  subtitle: 'A STAR-SYSTEM SURVEY · THE VELA REACH',
  startHint: 'WASD / ARROWS — thrust   ·   E (hold) — scan   ·   M — sound   ·   ENTER — begin',
  goal: 'Survey the system. Gather 200 DATA, then dock at HAVEN RING before the clock runs out.',
};
