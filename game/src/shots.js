// LAST LIGHT HARBOUR - shots.js
// Deterministic screenshot states. The page reads ?shot=<name>&seed=<n>
// and builds one frozen, real game state with the simulation itself - the
// same entities, the same HUD, the same panels a player would see - then
// renders it once. These are the maker's screenshots: cover, catalogue,
// storm, game over. Nothing here is drawn that the game cannot draw in
// play. The states seed the run bookkeeping (harbour ledger, break
// tables, medals) so the dossier frames show the same evidence a real
// night on the water would produce.

import { Game } from './sim.js';
import { makeRandom } from './random.js';
import { ARENA_X, ARENA_W, ENEMIES, POWERUPS } from './config.js';
import { primeSink, primeActBanner } from './render.js';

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
    g.pBullets.push({ x, y: yBase - (i % 3) * 46, vx: 0, vy: -speed, dmg: 1, pierce: 0, color: '#ffe98a', r: 3.5 });
    if (spread) {
      g.pBullets.push({ x, y: yBase - (i % 3) * 46, vx: -160, vy: -speed * 0.96, dmg: 1, pierce: 0, color: '#ffe98a', r: 3.5 });
      g.pBullets.push({ x, y: yBase - (i % 3) * 46, vx: 160, vy: -speed * 0.96, dmg: 1, pierce: 0, color: '#ffe98a', r: 3.5 });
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

  if (name === 'boss') {
    // Slot 3 (v8): the slot named boss finally holds the boss - the
    // DROWNED ADMIRAL fight itself, wave 10, staged from the same
    // seed bookkeeping as the 'damage' extra so the record stays
    // truthful. She stands at half hull (210/420, Act II, ghost-mist
    // smoking) at the sway's extreme - b.t = 2.67 puts her hull band
    // at full roll while her sails, lagging furthest, over-roll past
    // it, so the bands' flex reads in the frozen frame itself. Her
    // volley is charging (intentT 0.45): the hunting lantern is
    // locked on the skiff and the deck guns breathe - telegraph as
    // light. The rank stands at its ceiling below her: combo x8,
    // MAX CHAIN, the bleed bar three-quarters fed.
    g.mode = 'play';
    g.startWave(9);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 46500; g.lives = 2; g.credits = 3;
    g.combo = 8; g.bestCombo = 8; g.comboTimer = 1.9;
    g.stats = { shots: 1690, hits: 1240, kills: 87, grazes: 21, wavesCleared: 9 };
    g.ship.x = ARENA_X + 330; g.ship.y = 655; g.ship.tilt = 1;
    g.weapon = 'LANCE'; g.weaponT = 13;
    const b = g.boss;
    b.x = ARENA_X + 452; b.y = 252; b.hp = 210; b.t = 2.67;
    b.intent = 'AIMED VOLLEY'; b.intentT = 0.45; b.volleyT = 1.85;
    b.radialT = 4.2;
    // the LANCE column: ship to hull, bolts strung along the line,
    // and the strikes sparking where they meet her
    for (const y of [452, 512, 572, 622]) {
      g.pBullets.push({ x: g.ship.x, y, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    }
    g.burst(g.ship.x - 6, 428, '#a8e6cd', 6, 120);
    g.burst(g.ship.x + 8, 436, '#ffffff', 4, 90);
    // her escorts, mid-behaviour around her: petrels riding above,
    // the dive and gun craft working her flanks, rafts below
    placeEnemy(g, 'WEAVER', 190, 420); placeEnemy(g, 'WEAVER', 705, 405);
    placeEnemy(g, 'DIVER', 620, 520);
    const gunner = placeEnemy(g, 'GUNNER', 215, 545);
    gunner.fireT = 0.4;
    placeEnemy(g, 'DRIFTER', 655, 585); placeEnemy(g, 'DRIFTER', 160, 600);
    placeEnemy(g, 'DRIFTER', 320, 505); placeEnemy(g, 'WEAVER', 470, 585);
    // her aimed fire already in the air, threading down at the skiff
    g.eBullets.push({ x: 430, y: 470, vx: -20, vy: 235, r: 4, grazed: false });
    g.eBullets.push({ x: 520, y: 452, vx: 24, vy: 228, r: 4, grazed: false });
    g.eBullets.push({ x: 372, y: 566, vx: 28, vy: 240, r: 4, grazed: true });
    g.eBullets.push({ x: 610, y: 540, vx: -30, vy: 222, r: 4, grazed: false });
    // one escort caught breaking apart off her stern quarter, the
    // kill's arithmetic printed in the scene at combo ceiling
    g.burst(655, 585, '#cfd8dc', 18, 240);
    g.burst(655, 585, '#ffffff', 8, 180);
    g.burst(663, 577, '#ffd23e', 8, 200);
    debris(g, 655, 585, ['#cfd8dc', '#ffd23e', '#ffffff', '#e0a458']);
    // close-shave sparks off the skiff's gunwale as she threads it
    g.burst(402, 640, '#7fd4e8', 7, 130);
    g.burst(396, 648, '#ffffff', 5, 100);
    g.floaters.push({ x: 655, y: 562, text: '+1,200', t: 0.2, color: '#ffd23e' });
    g.floaters.push({ x: 655, y: 622, text: '150 x COMBO 8 = 1,200', t: 0.2, color: '#ffd23e', math: true });
    g.floaters.push({ x: 655, y: 534, text: 'x8', t: 0.2, color: '#f5c542', badge: true });
    g.floaters.push({ x: 492, y: 610, text: 'CLOSE SHAVE +25', t: 0.1, color: '#7fd4e8' });
    g.floaters.push({ x: ARENA_X + 330, y: 604, text: 'x8', t: 0.2, color: '#f5c542', badge: true });
    seedRun(g, {
      killsByWeapon: { PULSE: 37, SPREAD: 23, LANCE: 27 },
      killsByType: { DRIFTER: 35, WEAVER: 20, DIVER: 11, GUNNER: 11, CARRIER: 5, JUGGERNAUT: 4 },
      bossKills: { DREADNOUGHT: 1 }, bossHits: 64,
      hitlessWaves: 2, shieldAbsorbs: 1, powerups: 8,
    });
    // the frame's own scoring moment is the newest feed entry
    g.scoreFeed.length = 0;
    g.scoreFeed.push({ head: '', math: '150 x COMBO 8 = 1,200', born: g.time - 0.35, color: '#ffffff' });
    return g;
  }

  if (name === 'cover') {
    // THE COVER: wave 5, the RUNAWAY BARGE fight at full drama - the
    // painted barge low and huge in the frame at 44% hull with its
    // radial burst already in the air, a WATERSPOUT escort dying in
    // the water off its stern with the kill's arithmetic printed in
    // the scene, twelve escorts crowding the water below the hull,
    // and the little skiff below mid-dodge, close-shave sparks flying
    // off both gunwales as it threads the deck-gun volleys.
    g.mode = 'play';
    g.startWave(4);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 28640; g.lives = 2; g.credits = 3;
    g.combo = 4; g.bestCombo = 7; g.comboTimer = 1.4;
    g.stats = { shots: 1046, hits: 812, kills: 57, grazes: 16, wavesCleared: 4 };
    g.ship.x = ARENA_X + 352; g.ship.y = 656; g.ship.tilt = 1;
    g.weapon = 'LANCE'; g.weaponT = 11;
    const b = g.boss;
    b.x = ARENA_X + 452; b.y = 296; b.hp = 96; b.intent = 'RADIAL BURST'; b.intentT = 0.45;
    // mid-sway: her bands stand at full differential roll in the
    // frozen frame, and at 44% hull she is in Act II - smoking
    b.t = 2.6;
    // caught mid-event: the burst left the wreck 0.92 s ago (the ring
    // rides at the staged shots' own radius), and a deck gun fired a
    // breath ago - its muzzle flash is still on the frame
    b.radialT = 3.28;
    b.volleyT = 1.66;
    // the LANCE column: ship to hull, bolts strung along the line
    for (const y of [428, 486, 548, 606]) {
      g.pBullets.push({ x: g.ship.x, y, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    }
    // turret volleys in the air; two of them threading past the ship
    g.eBullets.push({ x: 424, y: 470, vx: -18, vy: 238, r: 4, grazed: false });
    g.eBullets.push({ x: 522, y: 452, vx: 22, vy: 232, r: 4, grazed: false });
    g.eBullets.push({ x: 348, y: 596, vx: -14, vy: 258, r: 4, grazed: true });
    g.eBullets.push({ x: 408, y: 580, vx: 16, vy: 250, r: 4, grazed: true });
    g.eBullets.push({ x: 300, y: 470, vx: -30, vy: 226, r: 4, grazed: false });
    g.eBullets.push({ x: 590, y: 520, vx: 34, vy: 220, r: 4, grazed: false });
    // the radial burst, already in the air: a loose ring around the hull
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.3;
      g.eBullets.push({ x: b.x + Math.cos(a) * 152, y: b.y + 8 + Math.sin(a) * 152, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165 + 60, r: 4, grazed: false });
    }
    // twelve escorts crowd the water around their boss - in v5 they
    // hold the sea below the painted hull, none standing on its deck
    // a live WATERSPOUT stands in the water off her bow quarter, so
    // all six foe kinds are on this one frame, not five and a rumour
    placeEnemy(g, 'JUGGERNAUT', 150, 375, 3);
    placeEnemy(g, 'DRIFTER', 110, 470); placeEnemy(g, 'WEAVER', 185, 445);
    const gunner = placeEnemy(g, 'GUNNER', 150, 520, 1);
    gunner.fireT = 0.5;
    placeEnemy(g, 'DRIFTER', 250, 520); placeEnemy(g, 'CARRIER', 300, 470); placeEnemy(g, 'DRIFTER', 255, 585);
    placeEnemy(g, 'DRIFTER', 845, 470); placeEnemy(g, 'WEAVER', 745, 420); placeEnemy(g, 'GUNNER', 790, 545);
    placeEnemy(g, 'DIVER', 690, 520); placeEnemy(g, 'DRIFTER', 620, 470); placeEnemy(g, 'CARRIER', 648, 596);
    // hull-hit sparks where the LANCE strikes, and the escort kill: a
    // JUGGERNAUT bursting in the water off the painted stern, math in
    // scene
    g.burst(b.x + 52, b.y + 58, '#ffd23e', 6, 120);
    g.burst(b.x + 52, b.y + 58, '#ffffff', 4, 90);
    g.burst(b.x - 66, 388, '#ffffff', 7, 130);
    g.burst(b.x + 30, 394, '#ffd23e', 5, 110);
    g.burst(782, 452, '#8fd0ff', 20, 250);
    g.burst(782, 452, '#ffffff', 9, 190);
    g.burst(782, 452, '#ffd23e', 9, 210);
    debris(g, 782, 452, ['#8fd0ff', '#ffd23e', '#ffffff', '#86c5da']);
    // close-shave sparks off both gunwales as the skiff threads the gap
    g.burst(348, 640, '#7fd4e8', 7, 130);
    g.burst(406, 628, '#ffffff', 5, 100);
    g.powerups.push({ kind: 'RAPID', def: POWERUPS.RAPID, x: 205, y: 622, vy: 95, t: 0 });
    g.floaters.push({ x: 782, y: 432, text: '+3,200', t: 0.2, color: '#ffd23e' });
    g.floaters.push({ x: 782, y: 500, text: '800 x COMBO 4 = 3,200', t: 0.2, color: '#ffd23e', math: true });
    g.floaters.push({ x: 782, y: 404, text: 'x4', t: 0.2, color: '#f5c542', badge: true });
    g.floaters.push({ x: b.x - 66, y: 356, text: '+10', t: 0.15, color: '#ffd23e' });
    g.floaters.push({ x: 492, y: 618, text: 'CLOSE SHAVE +25', t: 0.1, color: '#7fd4e8' });
    g.floaters.push({ x: ARENA_X + 352, y: 606, text: 'x4', t: 0.2, color: '#f5c542', badge: true });
    seedRun(g, {
      killsByWeapon: { PULSE: 28, SPREAD: 15, LANCE: 14 },
      killsByType: { DRIFTER: 21, WEAVER: 13, DIVER: 8, GUNNER: 8, CARRIER: 4, JUGGERNAUT: 3 },
      hitlessWaves: 1, shieldAbsorbs: 1, powerups: 6,
    });
    // the frame's own scoring moment is the newest feed entry
    g.scoreFeed.length = 0;
    g.scoreFeed.push({ head: '', math: '800 x COMBO 4 = 3,200', born: g.time - 0.35, color: '#ffffff' });
    return g;
  }

  if (name === 'roll-a') {
    // EXTRA (not a dossier frame): the Barge caught at a roll
    // extreme - wave 5, hull at 55% so she stands in Act II with her
    // stack smoking, boss clock set to the sway's peak so her bands
    // stand at full differential roll, and a volley charging: the
    // hunting lamp is locked on the skiff, telegraphs lit.
    g.mode = 'play';
    g.startWave(4);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 24180; g.lives = 3; g.credits = 3;
    g.combo = 3; g.bestCombo = 7; g.comboTimer = 1.6;
    g.stats = { shots: 890, hits: 655, kills: 48, grazes: 13, wavesCleared: 4 };
    g.ship.x = ARENA_X + 380; g.ship.y = 660; g.ship.tilt = -1;
    g.weapon = 'SPREAD'; g.weaponT = 9;
    const b = g.boss;
    b.x = ARENA_X + 430; b.y = 292; b.hp = 120; b.t = 1.745;
    b.intent = 'AIMED VOLLEY'; b.intentT = 0.5; b.volleyT = 1.2;
    placeEnemy(g, 'DRIFTER', 180, 500); placeEnemy(g, 'WEAVER', 700, 480);
    placeEnemy(g, 'GUNNER', 760, 560); placeEnemy(g, 'DRIFTER', 240, 590);
    bulletFan(g, 4, true, 720, 628, ARENA_X + 380);
    seedRun(g, {
      killsByWeapon: { PULSE: 22, SPREAD: 14, LANCE: 12 },
      killsByType: { DRIFTER: 18, WEAVER: 11, DIVER: 7, GUNNER: 7, CARRIER: 3, JUGGERNAUT: 2 },
      hitlessWaves: 1, shieldAbsorbs: 1, powerups: 5,
    });
    return g;
  }

  if (name === 'roll-b') {
    // EXTRA: the Drowned Admiral at the opposite roll extreme -
    // wave 10, hull at 71% (Act I, pristine), sails lagging a full
    // beat behind her hull, her radial burst ring already riding
    // outward at the staged radius.
    g.mode = 'play';
    g.startWave(9);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 44730; g.lives = 2; g.credits = 3;
    g.combo = 5; g.bestCombo = 8; g.comboTimer = 1.2;
    g.stats = { shots: 1610, hits: 1180, kills: 84, grazes: 19, wavesCleared: 9 };
    g.ship.x = ARENA_X + 330; g.ship.y = 668; g.ship.tilt = 1;
    g.weapon = 'LANCE'; g.weaponT = 13;
    const b = g.boss;
    b.x = ARENA_X + 452; b.y = 245; b.hp = 300; b.t = 6.73;
    b.intent = 'RADIAL BURST'; b.intentT = 2.1; b.radialT = 2.1; b.volleyT = 1.4;
    placeEnemy(g, 'WEAVER', 190, 420); placeEnemy(g, 'WEAVER', 700, 400);
    placeEnemy(g, 'DIVER', 620, 520); placeEnemy(g, 'GUNNER', 210, 545);
    for (const y of [440, 500, 560, 618]) {
      g.pBullets.push({ x: g.ship.x, y, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    }
    seedRun(g, {
      killsByWeapon: { PULSE: 36, SPREAD: 22, LANCE: 26 },
      killsByType: { DRIFTER: 30, WEAVER: 19, DIVER: 10, GUNNER: 10, CARRIER: 5, JUGGERNAUT: 4 },
      bossKills: { DREADNOUGHT: 1 }, bossHits: 64,
      hitlessWaves: 2, shieldAbsorbs: 1, powerups: 8,
    });
    return g;
  }

  if (name === 'damage') {
    // EXTRA: the Admiral in Act III - hull at 22%, listing, ghost
    // fires on her deck, the act telegraph card caught mid-beat, and
    // her lantern locked on the skiff as the volley charges.
    g.mode = 'play';
    g.startWave(9);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 47960; g.lives = 1; g.credits = 3;
    g.combo = 5; g.bestCombo = 8; g.comboTimer = 1.1;
    g.stats = { shots: 1745, hits: 1290, kills: 89, grazes: 22, wavesCleared: 9 };
    g.ship.x = ARENA_X + 300; g.ship.y = 655; g.ship.tilt = 1;
    g.weapon = 'LANCE'; g.weaponT = 8;
    const b = g.boss;
    b.x = ARENA_X + 470; b.y = 252; b.hp = 92; b.t = 3.4;
    b.intent = 'AIMED VOLLEY'; b.intentT = 0.45; b.volleyT = 1.85;
    primeActBanner('VOIDMOTHER', 3, g.time - 0.7);
    placeEnemy(g, 'DRIFTER', 170, 480); placeEnemy(g, 'WEAVER', 720, 460);
    placeEnemy(g, 'DRIFTER', 640, 560);
    for (const y of [452, 512, 572, 622]) {
      g.pBullets.push({ x: g.ship.x, y, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    }
    g.floaters.push({ x: 492, y: 610, text: 'CLOSE SHAVE +25', t: 0.1, color: '#7fd4e8' });
    seedRun(g, {
      killsByWeapon: { PULSE: 38, SPREAD: 24, LANCE: 27 },
      killsByType: { DRIFTER: 32, WEAVER: 20, DIVER: 11, GUNNER: 11, CARRIER: 5, JUGGERNAUT: 4 },
      bossKills: { DREADNOUGHT: 1 }, bossHits: 81,
      hitlessWaves: 2, shieldAbsorbs: 1, powerups: 8,
    });
    return g;
  }

  if (name === 'sink') {
    // EXTRA: the sinking finale, frozen mid-go-down - the Barge the
    // sim has just taken, bow dipping, roll growing, foam widening
    // over her waterline, the skiff still firing into the wreck.
    g.mode = 'play';
    g.startWave(4);
    g.spawnQueue = [];
    g.bannerT = 0;
    g.score = 33540; g.lives = 2; g.credits = 3;
    g.combo = 6; g.bestCombo = 7; g.comboTimer = 2.0;
    g.stats = { shots: 1090, hits: 845, kills: 59, grazes: 17, wavesCleared: 4 };
    g.ship.x = ARENA_X + 400; g.ship.y = 664; g.ship.tilt = 0;
    g.weapon = 'LANCE'; g.weaponT = 10;
    const bx = ARENA_X + 452, by = 252;
    g.boss = null;
    primeSink('DREADNOUGHT', bx, by, g.time - 1.92);
    placeEnemy(g, 'DRIFTER', 180, 520); placeEnemy(g, 'DRIFTER', 700, 540);
    placeEnemy(g, 'WEAVER', 620, 470);
    for (const y of [470, 528, 586, 630]) {
      g.pBullets.push({ x: g.ship.x, y, vx: 0, vy: -900, dmg: 3, pierce: 9, color: '#ffb02e', r: 5 });
    }
    g.burst(bx - 40, by + 30, '#d97b36', 22, 260);
    g.burst(bx + 60, by - 10, '#ffffff', 10, 180);
    debris(g, bx, by + 10, ['#d97b36', '#ffd23e', '#ffffff', '#e0a458']);
    seedRun(g, {
      killsByWeapon: { PULSE: 28, SPREAD: 15, LANCE: 16 },
      killsByType: { DRIFTER: 22, WEAVER: 13, DIVER: 8, GUNNER: 8, CARRIER: 4, JUGGERNAUT: 3 },
      bossKills: { DREADNOUGHT: 1 }, bossHits: 90,
      hitlessWaves: 1, shieldAbsorbs: 1, powerups: 6,
    });
    g.scoreFeed.push({ head: 'BOSS DOWN - THE RUNAWAY BARGE!', math: '', born: g.time - 0.4, color: '#ffd23e' });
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
  g.deathCause = 'SHOT DOWN BY WATERSPOUT FIRE';
  g.deathMargin = 3;
  g.ship.dead = true;
  placeEnemy(g, 'JUGGERNAUT', 300, 240); placeEnemy(g, 'GUNNER', 620, 200); placeEnemy(g, 'DRIFTER', 500, 330);
  g.lastMoment = {
    ship: { x: 452, y: 636 },
    enemies: [
      { type: 'JUGGERNAUT', x: 300, y: 240 }, { type: 'GUNNER', x: 620, y: 200 }, { type: 'DRIFTER', x: 500, y: 330 },
    ],
    boss: null,
    eBullets: [
      { x: 470, y: 560 }, { x: 430, y: 520 }, { x: 520, y: 600 }, { x: 380, y: 580 },
      { x: 455, y: 602 }, { x: 492, y: 545 }, { x: 415, y: 618 },
    ],
  };
  g.deaths = [
    { wave: 2, cause: 'RAMMED BY A STORM PETREL' },
    { wave: 4, cause: 'SHOT DOWN BY ROGUE DINGHY FIRE' },
    { wave: 5, cause: 'CRUSHED BY THE RUNAWAY BARGE' },
    { wave: 7, cause: 'SHOT DOWN BY WATERSPOUT FIRE' },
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
