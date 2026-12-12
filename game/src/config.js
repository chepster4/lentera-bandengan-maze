// Lentera Bandengan — level table, palette and tuning constants.
// A night-market maze on the Jepara coast: carry a lantern through five
// ever-larger labyrinths, fetch the brass key, open the carved door and
// reach the glowing gapura gate before the lantern oil runs out.

export const VIEW = { width: 1280, height: 800 };

export const LEVELS = [
  { name: 'Pasar Malam',   cols: 13, rows: 9,  oil: 95,  traps: 2,  fireflies: 5,  braid: 0.10 },
  { name: 'Gang Ukir',     cols: 15, rows: 11, oil: 115, traps: 4,  fireflies: 6,  braid: 0.08 },
  { name: 'Dermaga Tua',   cols: 17, rows: 12, oil: 135, traps: 6,  fireflies: 7,  braid: 0.07 },
  { name: 'Kebun Kelapa',  cols: 19, rows: 13, oil: 155, traps: 8,  fireflies: 8,  braid: 0.06 },
  { name: 'Gapura Agung',  cols: 21, rows: 14, oil: 180, traps: 11, fireflies: 10, braid: 0.05 },
];

export const PALETTE = {
  night: '#0b1026',
  nightDeep: '#070b1c',
  panel: '#141b3d',
  panelEdge: '#2b376e',
  floorA: '#232c5e',
  floorB: '#1e2756',
  floorSeen: '#31408a',
  wallTop: '#d18a45',
  wallFace: '#9a5a28',
  wallDark: '#6e3f1c',
  wallCarve: '#e09a52',
  gold: '#ffd94d',
  amber: '#ffb340',
  lantern: '#ffe9a8',
  exit: '#3dff9e',
  exitDeep: '#0e9e5c',
  door: '#e0453a',
  trap: '#b04dff',
  firefly: '#7df9ff',
  ink: '#f4f1e4',
  muted: '#a8b2dd',
  danger: '#ff5a5a',
};

export const TUNING = {
  playerSpeed: 4.6,        // tiles per second
  sprintSpeed: 7.0,
  playerRadius: 0.30,      // in tiles
  lanternRadius: 4.6,      // tiles of warm light around the player
  revealRadius: 3.1,       // tiles written into the minimap
  trapOilPenalty: 8,       // seconds of oil a tar puddle burns away
  fireflyOilBonus: 6,      // seconds of oil per firefly jar
  fireflyScore: 150,
  keyScore: 300,
  doorScore: 200,
  exitScore: 1000,
  oilScorePerSecond: 10,
};
