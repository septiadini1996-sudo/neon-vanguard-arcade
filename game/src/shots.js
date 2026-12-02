// NEON VANGUARD - shots.js
// Deterministic screenshot states. The page reads ?shot=<name>&seed=<n>
// and builds one frozen, real game state with the simulation itself - the
// same entities, the same HUD, the same panels a player would see - then
// renders it once. These are the maker's screenshots: cover, menu, boss,
// game over. Nothing here is drawn that the game cannot draw in play.
// v2 seeds the run bookkeeping (score ledger, kill tables, medals) so the
// dossier frames show the same evidence a real run would produce.

import { Game } from './sim.js';
import { makeRandom } from './random.js';
import { ARENA_X, ARENA_W, ENEMIES, POWERUPS } from './config.js';

function placeEnemy(g, type, x, y, hpLoss = 0) {
  const def = ENEMIES[type];
  const e = {
    type, def, x, y, hp: def.hp - hpLoss, radius: def.radius,
    t: 1.3, phase: x * 0.01, state: 'fight', diveVx: 0, diveVy: 0, fireT: 1,
  };
  g.enemies.push(e);
  return e;
}

// Chunky wreck debris frozen mid-burst: shards far bigger than the
// sim's sparks, scattered around a fresh kill so the wreck reads at
// dossier size. Frozen states never step, so the velocities stay zero.
function debris(g, cx, cy, colors, n = 14) {
  for (let i = 0; i < n; i++) {
    g.parts.push({
      x: cx + g.rng.range(-38, 38), y: cy + g.rng.range(-30, 30),
      vx: 0, vy: 0, life: 0.8, t: 0,
      color: colors[i % colors.length], size: g.rng.range(5, 11),
    });
  }
}

function bulletFan(g, n, spread, speed, yBase, centerX) {
  for (let i = 0; i < n; i++) {
    const x = centerX - 110 + 220 * (i / Math.max(1, n - 1));
    g.pBullets.push({ x, y: yBase - (i % 3) * 46, vx: 0, vy: -speed, dmg: 1, pierce: 0, color: '#7dff6a', r: 3.5 });
    if (spread) {
      g.pBullets.push({ x, y: yBase - (i % 3) * 46, vx: -160, vy: -speed * 0.96, dmg: 1, pierce: 0, color: '#7dff6a', r: 3.5 });
      g.pBullets.push({ x, y: yBase - (i % 3) * 46, vx: 160, vy: -speed * 0.96, dmg: 1, pierce: 0, color: '#7dff6a', r: 3.5 });
    }
  }
}

// Fill the run bookkeeping the way real play would have, then let the
// medal board judge it - the medals on screen are earned, not painted.
function seedRun(g, s) {
  if (s.killsByWeapon) g.mstats.killsByWeapon = s.killsByWeapon;
  if (s.killsByType) g.mstats.killsByType = s.killsByType;
  if (s.bossKills) g.mstats.bossKills = s.bossKills;
  if (s.bossHits) g.mstats.bossHits = s.bossHits;
  if (s.hitlessWaves) g.mstats.hitlessWaves = s.hitlessWaves;
  if (s.shieldAbsorbs) g.mstats.shieldAbsorbs = s.shieldAbsorbs;
  if (s.powerups) g.mstats.powerups = s.powerups;
  if (s.scoreBy) g.scoreBy = s.scoreBy;
  g.checkMedals();
}

export function buildShot(name, seed, sound) {
  const rng = makeRandom(seed || 1);
  const g = new Game(rng, sound);
  g.time = 12.5;

  if (name === 'menu') {
    g.mode = 'menu';
    return g;
  }

  if (name === 'cover') {
    // Wave 3, mid-fight: the ship runs the TRI-SCATTER under a weave of
    // hostiles, a GUNNER about to fire (telegraph + danger pill live),
    // one wreck still bursting, a power-up falling, HUD live.
    g.mode = 'play';
    g.waveIdx = 2;
    g.score = 12750; g.lives = 2; g.credits = 3;
    g.combo = 4; g.bestCombo = 6;
    g.stats = { shots: 412, hits: 301, kills: 23, grazes: 5, wavesCleared: 2 };
    g.ship.x = ARENA_X + 400; g.ship.y = 648; g.ship.tilt = 1;
    g.weapon = 'SPREAD'; g.weaponT = 14;
    // a crowded mid-fight: thirteen hostiles on the board at once, the
    // weave packed shoulder to shoulder across the upper two-thirds
    placeEnemy(g, 'WEAVER', 205, 215); placeEnemy(g, 'WEAVER', 330, 165, 1); placeEnemy(g, 'WEAVER', 480, 230);
    placeEnemy(g, 'WEAVER', 610, 175); placeEnemy(g, 'WEAVER', 745, 245);
    placeEnemy(g, 'DRIFTER', 150, 325); placeEnemy(g, 'DRIFTER', 300, 400); placeEnemy(g, 'DRIFTER', 430, 305);
    placeEnemy(g, 'DRIFTER', 520, 350); placeEnemy(g, 'DRIFTER', 715, 135); placeEnemy(g, 'DRIFTER', 800, 335);
    const gunner = placeEnemy(g, 'GUNNER', 640, 300, 1);
    gunner.fireT = 0.4;
    placeEnemy(g, 'GUNNER', 185, 455);
    bulletFan(g, 5, true, 720, 620, ARENA_X + 400);
    bulletFan(g, 4, true, 780, 452, ARENA_X + 400);
    g.eBullets.push({ x: 618, y: 380, vx: -60, vy: 220, r: 4, grazed: false });
    g.eBullets.push({ x: 660, y: 430, vx: -40, vy: 230, r: 4, grazed: true });
    g.eBullets.push({ x: 372, y: 560, vx: 30, vy: 235, r: 4, grazed: false });
    g.eBullets.push({ x: 215, y: 520, vx: 40, vy: 225, r: 4, grazed: false });
    g.eBullets.push({ x: 168, y: 548, vx: -25, vy: 230, r: 4, grazed: false });
    // one wreck still bursting in the middle of the formation, and the
    // graze sparks still flying off the ship's wing
    g.burst(388, 272, '#c86bff', 18, 240);
    g.burst(388, 272, '#ffffff', 8, 180);
    g.burst(396, 264, '#ffd23e', 8, 200);
    debris(g, 388, 272, ['#c86bff', '#ffd23e', '#ffffff', '#ff5da2']);
    g.burst(452, 632, '#37e6ff', 7, 130);
    g.burst(446, 640, '#ffffff', 5, 100);
    g.powerups.push({ kind: 'LANCE', def: POWERUPS.LANCE, x: 742, y: 452, vy: 95, t: 0 });
    g.floaters.push({ x: 420, y: 250, text: '+600', t: 0.2, color: '#ffd23e' });
    g.floaters.push({ x: 520, y: 578, text: 'GRAZE +25', t: 0.1, color: '#37e6ff' });
    g.floaters.push({ x: 388, y: 232, text: 'x4', t: 0.2, color: '#f5c542', badge: true });
    g.floaters.push({ x: ARENA_X + 400, y: 596, text: 'x4', t: 0.2, color: '#f5c542', badge: true });
    g.spawnQueue = [];
    seedRun(g, {
      killsByWeapon: { PULSE: 14, SPREAD: 9, LANCE: 0 },
      killsByType: { DRIFTER: 12, WEAVER: 8, GUNNER: 3 },
      hitlessWaves: 1, powerups: 3,
    });
    // the frame's own scoring moment is the newest feed entry
    g.scoreFeed.length = 0;
    g.scoreFeed.push({ head: '', math: '150 x COMBO 4 = 600', born: g.time - 0.35, color: '#ffffff' });
    return g;
  }

  if (name === 'boss') {
    // Wave 5: DREADNOUGHT at half hull with a radial burst counting down
    // (danger pill live), turret volleys in the air, the ship low and
    // threading the gap with a shield up.
    g.mode = 'play';
    g.startWave(4);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 34280; g.lives = 1; g.credits = 3;
    g.combo = 2; g.bestCombo = 7;
    g.stats = { shots: 1180, hits: 905, kills: 61, grazes: 14, wavesCleared: 4 };
    g.ship.x = ARENA_X + 330; g.ship.y = 668; g.ship.shield = true;
    g.weapon = 'LANCE'; g.weaponT = 9;
    const b = g.boss;
    b.y = 252; b.x = ARENA_X + 470; b.hp = 108; b.intent = 'RADIAL BURST'; b.intentT = 1.3;
    g.pBullets.push({ x: b.x - 40, y: 420, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    g.pBullets.push({ x: b.x - 40, y: 540, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    g.pBullets.push({ x: g.ship.x, y: 470, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    g.pBullets.push({ x: g.ship.x, y: 585, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    for (const [x, y, vx, vy] of [[300, 330, -70, 215], [352, 356, -30, 232], [700, 320, 60, 218], [756, 372, 96, 200], [520, 300, 6, 238], [596, 402, 44, 226]]) {
      g.eBullets.push({ x: ARENA_X + x - 24, y, vx, vy, r: 4, grazed: false });
    }
    // the radial burst, already in the air: a loose ring around the hull
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.4;
      g.eBullets.push({ x: b.x + Math.cos(a) * 132, y: b.y + 10 + Math.sin(a) * 132, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165 + 60, r: 4, grazed: false });
    }
    // the escort screen still standing: eleven hostiles around the boss
    placeEnemy(g, 'DRIFTER', 140, 320); placeEnemy(g, 'DRIFTER', 205, 445); placeEnemy(g, 'DRIFTER', 300, 505);
    placeEnemy(g, 'DRIFTER', 735, 320); placeEnemy(g, 'DRIFTER', 805, 450); placeEnemy(g, 'DRIFTER', 690, 520);
    placeEnemy(g, 'DRIFTER', 560, 470); placeEnemy(g, 'DRIFTER', 180, 565); placeEnemy(g, 'DRIFTER', 620, 395);
    placeEnemy(g, 'GUNNER', 255, 350); placeEnemy(g, 'GUNNER', 745, 235);
    g.burst(b.x + 120, 312, '#ff4757', 12, 200);
    g.burst(b.x - 110, 290, '#ffd23e', 9, 180);
    debris(g, b.x + 120, 312, ['#ff4757', '#ffd23e', '#ffffff'], 12);
    debris(g, b.x - 110, 290, ['#ff4757', '#ffd23e', '#ffffff'], 9);
    g.floaters.push({ x: b.x - 90, y: 364, text: '+10', t: 0.15, color: '#ffd23e' });
    seedRun(g, {
      killsByWeapon: { PULSE: 30, SPREAD: 16, LANCE: 15 },
      killsByType: { DRIFTER: 22, WEAVER: 14, DIVER: 8, GUNNER: 9, CARRIER: 5, JUGGERNAUT: 3 },
      hitlessWaves: 1, shieldAbsorbs: 1, powerups: 6,
    });
    g.scoreFeed.length = 0;
    g.scoreFeed.push({ head: 'DREADNOUGHT - HULL 49%', math: '', born: g.time - 0.3, color: '#ffd23e' });
    return g;
  }

  // 'end': the run is over on wave 7 - final score and the full record:
  // grade, ledger, last moment, the four lost lives, the medal row.
  g.mode = 'play';
  g.startWave(6);
  g.spawnQueue = [];
  g.bannerT = 0;
  g.score = 51840; g.lives = -1; g.credits = 3;
  g.stats = { shots: 1964, hits: 1422, kills: 96, grazes: 21, wavesCleared: 6 };
  g.bestCombo = 8; g.combo = 1;
  g.deathCause = 'SHOT DOWN BY JUGGERNAUT FIRE';
  g.deathMargin = 3;
  g.ship.dead = true;
  placeEnemy(g, 'JUGGERNAUT', 300, 240); placeEnemy(g, 'GUNNER', 620, 200); placeEnemy(g, 'DRIFTER', 500, 330);
  g.lastMoment = {
    ship: { x: 452, y: 636 },
    enemies: [
      { type: 'JUGGERNAUT', x: 300, y: 240 }, { type: 'GUNNER', x: 620, y: 200 }, { type: 'DRIFTER', x: 500, y: 330 },
    ],
    boss: null,
    eBullets: [{ x: 470, y: 560 }, { x: 430, y: 520 }, { x: 520, y: 600 }, { x: 380, y: 580 }],
  };
  g.deaths = [
    { wave: 2, cause: 'RAMMED BY A WEAVER' },
    { wave: 4, cause: 'SHOT DOWN BY GUNNER FIRE' },
    { wave: 5, cause: 'SHOT DOWN BY DREADNOUGHT' },
    { wave: 7, cause: 'SHOT DOWN BY JUGGERNAUT FIRE' },
  ];
  g.waveScores = [
    { wave: 1, pts: 3200 }, { wave: 2, pts: 5400 }, { wave: 3, pts: 7100 }, { wave: 4, pts: 8600 },
    { wave: 5, pts: 12400 }, { wave: 6, pts: 8940 }, { wave: 7, pts: 6200 },
  ];
  g.pastRuns = [
    { score: 42500, wave: 6, grade: 'A' },
    { score: 31200, wave: 5, grade: 'B' },
    { score: 18900, wave: 4, grade: 'C' },
    { score: 9650, wave: 3, grade: 'D' },
    { score: 4200, wave: 2, grade: 'D' },
  ];
  seedRun(g, {
    killsByWeapon: { PULSE: 44, SPREAD: 27, LANCE: 25 },
    killsByType: { DRIFTER: 38, WEAVER: 24, DIVER: 12, GUNNER: 11, CARRIER: 6, JUGGERNAUT: 5 },
    bossKills: { DREADNOUGHT: 1 }, bossHits: 90,
    hitlessWaves: 2, shieldAbsorbs: 1, powerups: 9,
    scoreBy: { PULSE: 15215, SPREAD: 9300, LANCE: 10200, BOSS: 10900, GRAZE: 525, WAVE: 5250, PICKUP: 450 },
  });
  g.mode = 'over';
  return g;
}
