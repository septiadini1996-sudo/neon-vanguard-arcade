// NEON VANGUARD - shots.js
// Deterministic screenshot states. The page reads ?shot=<name>&seed=<n>
// and builds one frozen, real game state with the simulation itself - the
// same entities, the same HUD, the same panels a player would see - then
// renders it once. These are the maker's screenshots: cover, menu, boss,
// game over. Nothing here is drawn that the game cannot draw in play.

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
    // hostiles, one wreck still bursting, a power-up falling, HUD live.
    g.mode = 'play';
    g.waveIdx = 2;
    g.score = 12750; g.lives = 2; g.credits = 3;
    g.combo = 4; g.bestCombo = 6;
    g.stats = { shots: 412, hits: 301, kills: 23, grazes: 5, wavesCleared: 2 };
    g.ship.x = ARENA_X + 400; g.ship.y = 648; g.ship.tilt = 1;
    g.weapon = 'SPREAD'; g.weaponT = 14;
    placeEnemy(g, 'WEAVER', 210, 210); placeEnemy(g, 'WEAVER', 330, 168, 1); placeEnemy(g, 'WEAVER', 470, 226);
    placeEnemy(g, 'DRIFTER', 590, 150); placeEnemy(g, 'DRIFTER', 690, 205); placeEnemy(g, 'DRIFTER', 150, 300);
    placeEnemy(g, 'GUNNER', 640, 300, 1); placeEnemy(g, 'DRIFTER', 520, 330);
    bulletFan(g, 5, true, 720, 620, ARENA_X + 400);
    g.eBullets.push({ x: 618, y: 380, vx: -60, vy: 220, r: 4, grazed: false });
    g.eBullets.push({ x: 660, y: 430, vx: -40, vy: 230, r: 4, grazed: true });
    g.eBullets.push({ x: 372, y: 560, vx: 30, vy: 235, r: 4, grazed: false });
    g.burst(288, 268, '#c86bff', 16, 230);
    g.powerups.push({ kind: 'LANCE', def: POWERUPS.LANCE, x: 742, y: 452, vy: 95, t: 0 });
    g.floaters.push({ x: 330, y: 190, text: '+600', t: 0.2, color: '#ffd23e' });
    g.floaters.push({ x: 452, y: 596, text: 'GRAZE +25', t: 0.1, color: '#37e6ff' });
    g.spawnQueue = [{ type: 'GUNNER', at: 9, slot: 0, of: 2 }, { type: 'GUNNER', at: 9.6, slot: 1, of: 2 }];
    return g;
  }

  if (name === 'boss') {
    // Wave 5: DREADNOUGHT at half hull, turret volleys in the air, the
    // ship low and threading the gap with a shield up.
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
    b.y = 150; b.x = ARENA_X + 470; b.hp = 108; b.intent = 'RADIAL BURST'; b.intentT = 1.3;
    g.pBullets.push({ x: b.x - 40, y: 420, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    g.pBullets.push({ x: b.x - 40, y: 540, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    for (const [x, y, vx, vy] of [[300, 330, -70, 215], [352, 356, -30, 232], [700, 320, 60, 218], [756, 372, 96, 200], [520, 300, 6, 238], [596, 402, 44, 226]]) {
      g.eBullets.push({ x: ARENA_X + x - 24, y, vx, vy, r: 4, grazed: false });
    }
    placeEnemy(g, 'DRIFTER', 168, 420); placeEnemy(g, 'DRIFTER', 776, 448);
    g.burst(b.x + 120, 210, '#ff4757', 12, 200);
    g.floaters.push({ x: b.x - 90, y: 262, text: '+10', t: 0.15, color: '#ffd23e' });
    return g;
  }

  // 'end': the run is over on wave 7 - final score and the full record.
  g.mode = 'play';
  g.startWave(6);
  g.spawnQueue = [];
  g.bannerT = 0;
  g.score = 51840; g.lives = -1; g.credits = 3;
  g.stats = { shots: 1964, hits: 1422, kills: 96, grazes: 21, wavesCleared: 6 };
  g.bestCombo = 8; g.combo = 1;
  g.deathCause = 'SHOT DOWN BY JUGGERNAUT';
  g.ship.dead = true;
  g.mode = 'over';
  placeEnemy(g, 'JUGGERNAUT', 300, 240); placeEnemy(g, 'GUNNER', 620, 200); placeEnemy(g, 'DRIFTER', 500, 330);
  return g;
}
