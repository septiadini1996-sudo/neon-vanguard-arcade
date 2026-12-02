// NEON VANGUARD - config.js
// Every number the game runs on lives here: arena, ship, weapons, enemies,
// power-ups, bosses, the 10-wave campaign manifest and the scoring table.
// The dossier panels print these same values, so what the screenshots
// advertise is exactly what the code does.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const ARENA_X = 24;          // play field: left edge
export const ARENA_W = 856;         // play field width (panel starts at 896)
export const PANEL_X = 896;
export const PANEL_W = 360;
export const HUD_H = 64;            // top score bar height

export const SHIP = {
  radius: 15,
  hitRadius: 6,                     // small heart: grazes are survivable
  speed: 430,                       // px per second
  startLives: 3,
  respawnShieldSec: 2,
  grazeRadius: 30,                  // enemy bullet this close (no hit) = graze
};

export const WEAPONS = {
  PULSE:  { name: 'PULSE BLASTER', dmg: 1, rate: 7,  speed: 760, pellets: 1, spreadDeg: 0,  pierce: 0, color: '#37e6ff' },
  SPREAD: { name: 'TRI-SCATTER',   dmg: 1, rate: 6,  speed: 720, pellets: 3, spreadDeg: 13, pierce: 0, color: '#7dff6a' },
  LANCE:  { name: 'LANCE CANNON',  dmg: 3, rate: 3,  speed: 900, pellets: 1, spreadDeg: 0,  pierce: 9, color: '#ffb02e' },
};
export const WEAPON_ORDER = ['PULSE', 'SPREAD', 'LANCE'];

export const ENEMIES = {
  DRIFTER:   { name: 'DRIFTER',   hp: 1,  speed: 62,  radius: 17, points: 100, color: '#ff5da2', desc: 'sine drift, no gun' },
  WEAVER:    { name: 'WEAVER',    hp: 2,  speed: 84,  radius: 17, points: 150, color: '#c86bff', desc: 'wide weave, no gun' },
  DIVER:     { name: 'DIVER',     hp: 2,  speed: 70,  radius: 16, points: 200, color: '#ff7847', desc: 'locks on, then dives' },
  GUNNER:    { name: 'GUNNER',    hp: 3,  speed: 48,  radius: 19, points: 300, color: '#ffd23e', desc: 'aimed shots every 1.6s' },
  CARRIER:   { name: 'CARRIER',   hp: 4,  speed: 36,  radius: 24, points: 400, color: '#4effa6', desc: 'splits into 2 DRIFTERS' },
  JUGGERNAUT:{ name: 'JUGGERNAUT',hp: 10, speed: 26,  radius: 27, points: 800, color: '#ff4757', desc: 'armoured, twin aimed shots' },
};
export const ENEMY_ORDER = ['DRIFTER', 'WEAVER', 'DIVER', 'GUNNER', 'CARRIER', 'JUGGERNAUT'];

export const POWERUPS = {
  SPREAD: { name: 'TRI-SCATTER', glyph: 'S', color: '#7dff6a', seconds: 20, weight: 30, desc: '3-way gun, 20s' },
  LANCE:  { name: 'LANCE',       glyph: 'L', color: '#ffb02e', seconds: 20, weight: 22, desc: 'piercing dmg 3, 20s' },
  RAPID:  { name: 'RAPID',       glyph: 'R', color: '#37e6ff', seconds: 12, weight: 24, desc: 'fire rate x1.8, 12s' },
  SHIELD: { name: 'SHIELD',      glyph: 'O', color: '#6ab8ff', seconds: 0,  weight: 18, desc: 'absorbs one hit' },
  EXTRA:  { name: '1UP',         glyph: '+', color: '#ff5da2', seconds: 0,  weight: 6,  desc: 'one extra life' },
};
export const POWERUP_DROP_CHANCE = 0.18;

export const BOSSES = {
  DREADNOUGHT: { name: 'DREADNOUGHT', hp: 220, radius: 74, points: 5000, color: '#ff4757', turrets: 2, desc: 'twin turrets, aimed volleys' },
  VOIDMOTHER:  { name: 'VOID MOTHER', hp: 420, radius: 88, points: 10000, color: '#c86bff', turrets: 4, desc: 'radial bursts, spawns DRIFTERS' },
};

// The campaign: 10 waves. Each wave lists spawn groups [type, count, delaySec].
// Waves 5 and 10 are boss waves. Wave-clear bonus = 250 x wave number.
export const WAVES = [
  { n: 1,  name: 'FIRST CONTACT',  groups: [['DRIFTER', 6, 0], ['DRIFTER', 6, 5]] },
  { n: 2,  name: 'CROSSING LINES', groups: [['DRIFTER', 8, 0], ['WEAVER', 4, 4]] },
  { n: 3,  name: 'THE WEAVE',      groups: [['WEAVER', 6, 0], ['DRIFTER', 6, 3], ['GUNNER', 2, 7]] },
  { n: 4,  name: 'DIVE BOMBERS',   groups: [['DIVER', 5, 0], ['WEAVER', 5, 4], ['GUNNER', 3, 8]] },
  { n: 5,  name: 'DREADNOUGHT',    boss: 'DREADNOUGHT', groups: [['DRIFTER', 4, 6], ['GUNNER', 2, 14]] },
  { n: 6,  name: 'SPLIT DECISION', groups: [['CARRIER', 3, 0], ['WEAVER', 6, 4], ['DIVER', 4, 9]] },
  { n: 7,  name: 'IRON RAIN',      groups: [['JUGGERNAUT', 2, 0], ['GUNNER', 4, 3], ['DRIFTER', 8, 8]] },
  { n: 8,  name: 'THE GAUNTLET',   groups: [['DIVER', 6, 0], ['CARRIER', 3, 5], ['GUNNER', 4, 10], ['WEAVER', 6, 14]] },
  { n: 9,  name: 'LAST LANTERN',   groups: [['JUGGERNAUT', 3, 0], ['DIVER', 6, 5], ['CARRIER', 3, 11], ['GUNNER', 4, 16]] },
  { n: 10, name: 'VOID MOTHER',    boss: 'VOIDMOTHER', groups: [['WEAVER', 5, 8], ['GUNNER', 3, 18], ['DIVER', 4, 28]] },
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
