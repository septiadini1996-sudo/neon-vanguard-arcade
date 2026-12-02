// LAST LIGHT HARBOUR - config.js
// Every number the game runs on lives here: the harbour mouth, the skiff,
// its weapons, the storm's cast, the salvage, the two great wrecks, the
// 10-wave storm manifest and the scoring table. These are the v3-proven
// numbers, unchanged - v4 changes the world, never the balance. The
// dossier panels print these same values, so what the screenshots
// advertise is exactly what the code does.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const ARENA_X = 24;          // the harbour mouth: left edge
export const ARENA_W = 856;         // harbour mouth width (panel starts at 896)
export const PANEL_X = 896;
export const PANEL_W = 360;
export const HUD_H = 64;            // top score bar height

export const SHIP = {
  radius: 15,
  hitRadius: 6,                     // small heart: close shaves are survivable
  speed: 430,                       // px per second
  startLives: 3,
  respawnShieldSec: 2,
  grazeRadius: 30,                  // storm shot this close (no hit) = a close shave
};

export const WEAPONS = {
  PULSE:  { name: 'FLARE GUN',      dmg: 1, rate: 7,  speed: 760, pellets: 1, spreadDeg: 0,  pierce: 0, color: '#ff8a3c' },
  SPREAD: { name: 'SEARCHLIGHT',    dmg: 1, rate: 6,  speed: 720, pellets: 3, spreadDeg: 13, pierce: 0, color: '#ffe98a' },
  LANCE:  { name: 'HARBOUR CANNON', dmg: 3, rate: 3,  speed: 900, pellets: 1, spreadDeg: 0,  pierce: 9, color: '#ffb02e' },
};
export const WEAPON_ORDER = ['PULSE', 'SPREAD', 'LANCE'];

export const ENEMIES = {
  DRIFTER:   { name: 'DRIFT RAFT',    hp: 1,  speed: 62,  radius: 17, points: 100, color: '#e0a458', desc: 'bobbing debris, no gun' },
  WEAVER:    { name: 'STORM PETREL',  hp: 2,  speed: 84,  radius: 17, points: 150, color: '#cfd8dc', desc: 'weaves wide on the wind' },
  DIVER:     { name: 'SMUGGLER SKIFF', hp: 2, speed: 70,  radius: 16, points: 200, color: '#ff6b4a', desc: 'locks on, then charges' },
  GUNNER:    { name: 'ROGUE DINGHY',  hp: 3,  speed: 48,  radius: 19, points: 300, color: '#ffd23e', desc: 'aimed flare shots every 1.6s' },
  CARRIER:   { name: 'DRIFTING MINE', hp: 4,  speed: 36,  radius: 24, points: 400, color: '#9fb4bd', desc: 'splits into 2 DRIFT RAFTS' },
  JUGGERNAUT:{ name: 'WATERSPOUT',    hp: 10, speed: 26,  radius: 27, points: 800, color: '#8fd0ff', desc: 'armoured spout, twin gusts' },
};
export const ENEMY_ORDER = ['DRIFTER', 'WEAVER', 'DIVER', 'GUNNER', 'CARRIER', 'JUGGERNAUT'];

export const POWERUPS = {
  SPREAD: { name: 'SPARE LENS', glyph: 'L', color: '#ffe98a', seconds: 20, weight: 30, desc: '3-beam searchlight, 20s' },
  LANCE:  { name: 'DRY POWDER', glyph: 'P', color: '#ff8a5c', seconds: 20, weight: 22, desc: 'harbour cannon, 20s' },
  RAPID:  { name: 'LAMP OIL',   glyph: 'O', color: '#ffc93e', seconds: 12, weight: 24, desc: 'fire rate x1.8, 12s' },
  SHIELD: { name: 'TOW CHAIN',  glyph: 'C', color: '#b8c4c9', seconds: 0,  weight: 18, desc: 'absorbs one hit' },
  EXTRA:  { name: 'FOG BELL',   glyph: 'B', color: '#c97b4a', seconds: 0,  weight: 6,  desc: 'one extra skiff' },
};
export const POWERUP_DROP_CHANCE = 0.18;

export const BOSSES = {
  DREADNOUGHT: { name: 'THE RUNAWAY BARGE',  hp: 220, radius: 74, points: 5000,  color: '#d97b36', turrets: 2, desc: 'twin deck guns, aimed volleys' },
  VOIDMOTHER:  { name: 'THE DROWNED ADMIRAL', hp: 420, radius: 88, points: 10000, color: '#86c5da', turrets: 4, desc: 'radial bursts, sheds DRIFT RAFTS' },
};

// The storm: 10 waves. Each wave lists spawn groups [type, count, delaySec].
// Waves 5 and 10 are the great wrecks. Wave-clear bonus = 250 x wave number.
export const WAVES = [
  { n: 1,  name: 'FIRST SQUALL',     groups: [['DRIFTER', 6, 0], ['DRIFTER', 6, 5]] },
  { n: 2,  name: 'CROSSING SWELLS',  groups: [['DRIFTER', 8, 0], ['WEAVER', 4, 4]] },
  { n: 3,  name: 'THE PETRELS',      groups: [['WEAVER', 6, 0], ['DRIFTER', 6, 3], ['GUNNER', 2, 7]] },
  { n: 4,  name: 'SKIFF RUNNERS',    groups: [['DIVER', 5, 0], ['WEAVER', 5, 4], ['GUNNER', 3, 8]] },
  { n: 5,  name: 'THE RUNAWAY BARGE', boss: 'DREADNOUGHT', groups: [['DRIFTER', 4, 6], ['GUNNER', 2, 14]] },
  { n: 6,  name: 'BREAK-UP',         groups: [['CARRIER', 3, 0], ['WEAVER', 6, 4], ['DIVER', 4, 9]] },
  { n: 7,  name: 'IRON RAIN',        groups: [['JUGGERNAUT', 2, 0], ['GUNNER', 4, 3], ['DRIFTER', 8, 8]] },
  { n: 8,  name: 'THE NARROWS',      groups: [['DIVER', 6, 0], ['CARRIER', 3, 5], ['GUNNER', 4, 10], ['WEAVER', 6, 14]] },
  { n: 9,  name: 'LAST LAMP',        groups: [['JUGGERNAUT', 3, 0], ['DIVER', 6, 5], ['CARRIER', 3, 11], ['GUNNER', 4, 16]] },
  { n: 10, name: 'THE DROWNED ADMIRAL', boss: 'VOIDMOTHER', groups: [['WEAVER', 5, 8], ['GUNNER', 3, 18], ['DIVER', 4, 28]] },
];

export const SCORE = {
  waveClearPerWave: 250,
  grazePoints: 25,
  comboWindowSec: 2.5,
  comboMax: 8,
  bossHitPoints: 10,
};

export const TOTAL_WAVES = WAVES.length;
export const TOTAL_ENEMIES = WAVES.reduce((s, w) => s + w.groups.reduce((a, g) => a + g[1], 0), 0)
  + WAVES.reduce((s, w) => s + (w.groups.filter(g => g[0] === 'CARRIER').reduce((a, g) => a + g[1], 0) * 2), 0);
