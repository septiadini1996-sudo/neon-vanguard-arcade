// LAST LIGHT HARBOUR - sim.js
// The whole game state and its step: spawning from the storm manifest,
// foe behaviours, the two great wrecks, weapons, salvage, collisions, and
// the scoring system (breaks x combo, close-shave bonuses, wave bonuses).
// Rendering lives in render.js; this file never touches the canvas.

import { ARENA_X, ARENA_W, VIEW_H, HUD_H, SHIP, WEAPONS, ENEMIES, POWERUPS, POWERUP_DROP_CHANCE, BOSSES, WAVES, SCORE } from './config.js';
import { MEDALS } from './medals.js';

const ARENA_R = ARENA_X + ARENA_W;
const FLOOR = VIEW_H - 26;

export class Game {
  constructor(rng, sound) {
    this.rng = rng;
    this.sound = sound;
    this.mode = 'menu'; // menu | play | waveclear | over | win
    this.time = 0;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = SHIP.startLives;
    this.credits = 3;
    this.waveIdx = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.stats = { shots: 0, hits: 0, kills: 0, grazes: 0, wavesCleared: 0 };
    // v2 run record: every point the run scores is booked to exactly one
    // source, so score === sum(scoreBy) at all times; the game-over
    // screen prints this ledger. mstats is the medal board's evidence.
    this.scoreBy = { PULSE: 0, SPREAD: 0, LANCE: 0, BOSS: 0, GRAZE: 0, WAVE: 0, PICKUP: 0 };
    this.mstats = {
      killsByWeapon: { PULSE: 0, SPREAD: 0, LANCE: 0 },
      killsByType: {}, bossHits: 0, bossKills: {},
      hitlessWaves: 0, shieldAbsorbs: 0, powerups: 0, maxWave: 1, wins: 0,
    };
    this.medals = new Set();
    this.deaths = [];            // {wave, cause} for every life lost
    this.lastMoment = null;      // frozen snapshot taken at the final death / the win
    this.deathMargin = 0;        // hostiles still standing when the last life went
    this.scoreFeed = [];         // {head, math, born, color} big scoring callouts
    this.waveScores = [];        // {wave, pts} points banked inside each wave
    this.waveStartScore = 0;
    this.waveLifeLosses = 0;
    this.recorded = false;
    this.ship = { x: ARENA_X + ARENA_W / 2, y: FLOOR - 70, tilt: 0, shield: false, shieldT: 0, fireT: 0, dead: false, respawnT: 0 };
    this.weapon = 'PULSE';
    this.weaponT = 0;
    this.rapidT = 0;
    this.enemies = [];
    this.boss = null;
    this.pBullets = [];
    this.eBullets = [];
    this.parts = [];
    this.floaters = [];
    this.powerups = [];
    this.spawnQueue = [];
    this.waveT = 0;
    this.bannerT = 0;
    this.shake = 0;
    this.deathCause = '';
  }

  startRun() {
    this.reset();
    this.mode = 'play';
    this.startWave(0);
  }

  startWave(idx) {
    this.waveIdx = idx;
    this.waveStartScore = this.score;
    this.waveLifeLosses = 0;
    this.mstats.maxWave = Math.max(this.mstats.maxWave, idx + 1);
    const w = WAVES[idx];
    this.spawnQueue = [];
    for (const [type, count, delay] of w.groups) {
      for (let i = 0; i < count; i++) {
        this.spawnQueue.push({ type, at: delay + i * 0.55, slot: i, of: count });
      }
    }
    this.spawnQueue.sort((a, b) => a.at - b.at);
    this.waveT = 0;
    this.bannerT = 2.0;
    if (w.boss) {
      const def = BOSSES[w.boss];
      this.boss = {
        kind: w.boss, def, x: ARENA_X + ARENA_W / 2, y: -110, hp: def.hp, maxHp: def.hp,
        radius: def.radius, t: 0, volleyT: 2.2, radialT: 3.4, spawnT: 5, intent: 'BREAKING LOOSE',
        turretX: def.turrets === 2 ? [-52, 52] : [-72, -24, 24, 72],
      };
      this.sound.alarm();
    }
  }

  waveDef() { return WAVES[this.waveIdx]; }
  waveNumber() { return this.waveIdx + 1; }
  enemiesLeft() { return this.enemies.length + this.spawnQueue.length + (this.boss ? 1 : 0); }

  addScore(base, x, y, label) {
    const pts = base * this.combo;
    this.score += pts;
    if (label) this.floaters.push({ x, y, text: label.replace('{p}', pts), t: 0, color: '#ffd23e' });
    // the live score-math line: the kill's own arithmetic, shown big
    if (base >= 100) this.feed('', base + ' x COMBO ' + this.combo + ' = ' + pts.toLocaleString('en-US'), '#ffffff');
    return pts;
  }

  feed(head, math, color) {
    const last = this.scoreFeed[this.scoreFeed.length - 1];
    if (last && this.time - last.born < 0.45 && !head) { last.math = math; last.born = this.time; return; }
    this.scoreFeed.push({ head, math, born: this.time, color });
    if (this.scoreFeed.length > 3) this.scoreFeed.shift();
  }

  medalSnapshot() {
    const tiers = { bronze: 0, silver: 0, gold: 0 };
    for (const m of MEDALS) if (this.medals.has(m.id)) tiers[m.tier]++;
    return {
      score: this.score, kills: this.stats.kills, grazes: this.stats.grazes,
      bestCombo: this.bestCombo, wavesCleared: this.stats.wavesCleared,
      shots: this.stats.shots,
      accuracy: this.stats.shots ? Math.min(100, Math.round((this.stats.hits / this.stats.shots) * 100)) : 0,
      killsByWeapon: this.mstats.killsByWeapon, killsByType: this.mstats.killsByType,
      hitlessWaves: this.mstats.hitlessWaves, bossKills: this.mstats.bossKills,
      shieldAbsorbs: this.mstats.shieldAbsorbs, maxWave: this.mstats.maxWave, wins: this.mstats.wins,
      tiers,
    };
  }

  checkMedals() {
    // two passes: a medal earned in the first pass can complete FULL HOUSE
    for (let pass = 0; pass < 2; pass++) {
      const snap = this.medalSnapshot();
      for (const m of MEDALS) {
        if (!this.medals.has(m.id) && m.test(snap)) {
          this.medals.add(m.id);
          this.feed('MEDAL EARNED — ' + m.name, '', '#f5c542');
        }
      }
    }
  }

  captureMoment() {
    this.lastMoment = {
      ship: { x: this.ship.x, y: this.ship.y },
      enemies: this.enemies.map((e) => ({ type: e.type, x: e.x, y: e.y })),
      boss: this.boss ? { kind: this.boss.kind, x: this.boss.x, y: this.boss.y } : null,
      eBullets: this.eBullets.map((b) => ({ x: b.x, y: b.y })),
    };
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const s = this.rng.range(speed * 0.25, speed);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: this.rng.range(0.3, 0.8), t: 0, color, size: this.rng.range(2, 5) });
    }
  }

  spawnEnemy(type, slot, of) {
    const def = ENEMIES[type];
    const margin = 60;
    const x = of <= 1 ? ARENA_X + ARENA_W / 2 : ARENA_X + margin + (ARENA_W - margin * 2) * (slot / (of - 1)) + this.rng.range(-14, 14);
    this.enemies.push({
      type, def, x, y: HUD_H - 30, hp: def.hp, radius: def.radius,
      t: this.rng.range(0, 6), phase: this.rng.range(0, Math.PI * 2),
      state: 'enter', diveVx: 0, diveVy: 0, fireT: this.rng.range(0.8, 1.6),
    });
  }

  dropRoll(x, y) {
    if (!this.rng.chance(POWERUP_DROP_CHANCE)) return;
    const bag = [];
    for (const [k, p] of Object.entries(POWERUPS)) for (let i = 0; i < p.weight; i++) bag.push(k);
    const kind = this.rng.pick(bag);
    this.powerups.push({ kind, def: POWERUPS[kind], x, y, vy: 95, t: 0 });
  }

  killEnemy(e, idx, wkey) {
    this.enemies.splice(idx, 1);
    this.stats.kills++;
    const wk = wkey || this.weapon;
    this.mstats.killsByWeapon[wk] = (this.mstats.killsByWeapon[wk] || 0) + 1;
    this.mstats.killsByType[e.type] = (this.mstats.killsByType[e.type] || 0) + 1;
    this.comboTimer = SCORE.comboWindowSec;
    this.scoreBy[wk] += this.addScore(e.def.points, e.x, e.y, '+{p}');
    // the kill's own arithmetic, printed in the scene under the popup:
    // a heavy kill shows its multiplication where it happened
    if (e.def.points >= 300) {
      this.floaters.push({ x: e.x, y: e.y + 27, text: e.def.points + ' x COMBO ' + this.combo + ' = ' + (e.def.points * this.combo).toLocaleString('en-US'), t: 0, color: '#ffd23e', math: true });
    }
    if (e.type === 'CARRIER') this.feed('MINE BROKE UP!', '', '#4effa6');
    const before = this.combo;
    this.combo = Math.min(SCORE.comboMax, this.combo + (this.stats.kills % 3 === 0 ? 1 : 0));
    if (this.combo > before) {
      this.floaters.push({ x: this.ship.x, y: this.ship.y - 52, text: 'x' + this.combo, t: 0, color: '#f5c542', badge: true });
      if (this.combo >= SCORE.comboMax) this.feed('COMBO x' + SCORE.comboMax + ' — MAX!', '', '#ffd23e');
    }
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.checkMedals();
    this.burst(e.x, e.y, e.def.color, e.type === 'JUGGERNAUT' ? 26 : 14, 240);
    this.sound.boom();
    if (e.type === 'CARRIER') {
      for (const dx of [-26, 26]) {
        const d = ENEMIES.DRIFTER;
        this.enemies.push({ type: 'DRIFTER', def: d, x: e.x + dx, y: e.y, hp: d.hp, radius: d.radius, t: 0, phase: this.rng.range(0, 6), state: 'fight', diveVx: 0, diveVy: 0, fireT: 1 });
      }
    }
    this.dropRoll(e.x, e.y);
    this.shake = Math.min(6, this.shake + 2);
  }

  hurtShip(cause) {
    const s = this.ship;
    if (s.shieldT > 0 || s.dead) return;
    if (s.shield) {
      s.shield = false;
      s.shieldT = 1.2;
      this.mstats.shieldAbsorbs++;
      this.floaters.push({ x: s.x, y: s.y - 30, text: 'CHAIN SPENT', t: 0, color: '#b8c4c9' });
      this.sound.hurt();
      this.checkMedals();
      return;
    }
    this.burst(s.x, s.y, '#37e6ff', 30, 300);
    this.sound.bigBoom();
    this.deathCause = cause;
    this.deaths.push({ wave: this.waveNumber(), cause });
    this.waveLifeLosses++;
    this.lives--;
    this.combo = 1;
    this.shake = 9;
    if (this.lives < 0) {
      s.dead = true;
      this.deathMargin = this.enemiesLeft();
      this.captureMoment();
      this.mode = 'over';
      this.checkMedals();
      this.sound.over();
    } else {
      s.dead = true;
      s.respawnT = 1.1;
    }
  }

  fireWeapons(dt) {
    const s = this.ship;
    s.fireT -= dt;
    const w = WEAPONS[this.weapon];
    const rate = w.rate * (this.rapidT > 0 ? 1.8 : 1);
    if (s.fireT > 0) return;
    s.fireT = 1 / rate;
    for (let i = 0; i < w.pellets; i++) {
      const off = w.pellets === 1 ? 0 : (i - (w.pellets - 1) / 2) * (w.spreadDeg * Math.PI / 180);
      this.pBullets.push({ x: s.x, y: s.y - 20, vx: Math.sin(off) * w.speed, vy: -Math.cos(off) * w.speed, dmg: w.dmg, pierce: w.pierce, color: w.color, r: this.weapon === 'LANCE' ? 5 : 3.5, wkey: this.weapon });
      this.stats.shots++;
    }
    if (this.weapon === 'LANCE') this.sound.lance(); else this.sound.shoot();
  }

  update(dt, input) {
    this.time += dt;
    // particles and floaters always animate
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const f of this.floaters) { f.t += dt; f.y -= 34 * dt; }
    this.floaters = this.floaters.filter((f) => f.t < 0.9);
    this.shake = Math.max(0, this.shake - dt * 14);
    if (this.mode !== 'play' && this.mode !== 'waveclear') return;

    const s = this.ship;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 1; }
    if (this.weaponT > 0) { this.weaponT -= dt; if (this.weaponT <= 0) this.weapon = 'PULSE'; }
    if (this.rapidT > 0) this.rapidT -= dt;
    if (s.shieldT > 0) s.shieldT -= dt;

    // --- ship movement: keys, then mouse steer, then touch drag
    if (!s.dead) {
      let mx = 0, my = 0;
      if (input.down('arrowleft', 'a')) mx -= 1;
      if (input.down('arrowright', 'd')) mx += 1;
      if (input.down('arrowup', 'w')) my -= 1;
      if (input.down('arrowdown', 's')) my += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        s.x += (mx / len) * SHIP.speed * dt;
        s.y += (my / len) * SHIP.speed * dt;
        s.tilt = mx;
      } else if (input.touch.down) {
        s.x += (input.touch.x - s.x) * Math.min(1, dt * 14);
        s.y += (input.touch.y - 46 - s.y) * Math.min(1, dt * 14);
        s.tilt = 0;
      } else if (input.mouse.active && performance.now() / 1000 - input.mouse.lastMove < 2.5) {
        const dx = input.mouse.x - s.x, dy = input.mouse.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) { const step = Math.min(d, SHIP.speed * 1.25 * dt); s.x += (dx / d) * step; s.y += (dy / d) * step; s.tilt = Math.sign(dx); }
      } else s.tilt = 0;
      s.x = Math.max(ARENA_X + 20, Math.min(ARENA_R - 20, s.x));
      s.y = Math.max(HUD_H + 30, Math.min(FLOOR, s.y));
      if (input.down(' ', 'z') || input.mouse.down || input.touch.down) this.fireWeapons(dt);
    } else if (this.mode === 'play') {
      s.respawnT -= dt;
      if (s.respawnT <= 0 && this.lives >= 0) {
        s.dead = false; s.x = ARENA_X + ARENA_W / 2; s.y = FLOOR - 70; s.shieldT = SHIP.respawnShieldSec;
      }
    }

    // --- spawning
    this.waveT += dt;
    while (this.spawnQueue.length && this.spawnQueue[0].at <= this.waveT) {
      const q = this.spawnQueue.shift();
      this.spawnEnemy(q.type, q.slot, q.of);
    }

    // --- enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.t += dt;
      const d = e.def;
      if (e.state === 'enter') {
        e.y += 120 * dt;
        if (e.y > HUD_H + 60 + (e.phase % 2) * 40) e.state = 'fight';
      } else if (e.type === 'DIVER' && e.state === 'fight' && Math.abs(e.x - s.x) < 30 && e.y < s.y - 160) {
        e.state = 'dive'; e.diveVx = (s.x - e.x) * 1.4; e.diveVy = 330;
      } else if (e.state === 'dive') {
        e.x += e.diveVx * dt; e.y += e.diveVy * dt;
      } else {
        e.y += d.speed * dt;
        if (e.type === 'DRIFTER') e.x += Math.sin(e.t * 1.7 + e.phase) * 34 * dt;
        if (e.type === 'WEAVER') e.x += Math.sin(e.t * 2.6 + e.phase) * 120 * dt;
        if (e.type === 'CARRIER' || e.type === 'JUGGERNAUT') e.x += Math.sin(e.t * 0.8 + e.phase) * 22 * dt;
      }
      e.x = Math.max(ARENA_X + e.radius, Math.min(ARENA_R - e.radius, e.x));
      if (e.type === 'GUNNER' || e.type === 'JUGGERNAUT') {
        e.fireT -= dt;
        if (e.fireT <= 0 && e.y > HUD_H + 10 && e.y < s.y - 60 && !s.dead) {
          e.fireT = e.type === 'GUNNER' ? 1.6 : 2.1;
          const shots = e.type === 'GUNNER' ? [0] : [-0.16, 0.16];
          for (const off of shots) {
            const a = Math.atan2(s.y - e.y, s.x - e.x) + off;
            this.eBullets.push({ x: e.x, y: e.y + e.radius, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 4, grazed: false, src: e.def.name + ' FIRE' });
          }
        }
      }
      if (e.y > FLOOR + 40) { this.enemies.splice(i, 1); continue; }
      if (!s.dead && Math.hypot(e.x - s.x, e.y - s.y) < e.radius + SHIP.hitRadius + 6) {
        this.killEnemy(e, i, this.weapon);
        this.hurtShip('RAMMED BY A ' + e.def.name);
        continue;
      }
    }

    // --- boss
    const b = this.boss;
    if (b) {
      b.t += dt;
      if (b.y < 148) b.y += 90 * dt;
      else {
        b.x += Math.sin(b.t * 0.55) * 66 * dt;
        b.x = Math.max(ARENA_X + 130, Math.min(ARENA_R - 130, b.x));
        b.volleyT -= dt; b.radialT -= dt; b.spawnT -= dt;
        const next = Math.min(b.volleyT, b.kind === 'VOIDMOTHER' ? b.radialT : 99, b.kind === 'VOIDMOTHER' ? b.spawnT : 99);
        b.intent = b.volleyT === next ? 'AIMED VOLLEY' : (b.radialT === next ? 'RADIAL BURST' : 'SHEDDING DEBRIS');
        b.intentT = Math.max(0, next);
        if (b.volleyT <= 0 && !s.dead) {
          b.volleyT = b.kind === 'DREADNOUGHT' ? 1.7 : 2.3;
          for (const tx of b.turretX) {
            const a = Math.atan2(s.y - (b.y + 40), s.x - (b.x + tx));
            this.eBullets.push({ x: b.x + tx, y: b.y + 52, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, r: 4, grazed: false, src: b.def.name });
          }
        }
        if (b.kind === 'VOIDMOTHER' && b.radialT <= 0) {
          b.radialT = 4.2;
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2 + b.t;
            this.eBullets.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165 + 60, r: 4, grazed: false, src: b.def.name });
          }
        }
        if (b.kind === 'VOIDMOTHER' && b.spawnT <= 0) {
          b.spawnT = 5;
          if (this.enemies.length < 4) this.spawnEnemy('DRIFTER', this.enemies.length, 4);
        }
      }
    }

    // --- player bullets
    for (let i = this.pBullets.length - 1; i >= 0; i--) {
      const pb = this.pBullets[i];
      pb.x += pb.vx * dt; pb.y += pb.vy * dt;
      if (pb.y < HUD_H - 12 || pb.x < ARENA_X - 12 || pb.x > ARENA_R + 12) { this.pBullets.splice(i, 1); continue; }
      let consumed = false;
      if (b && Math.hypot(pb.x - b.x, pb.y - b.y) < b.radius + pb.r + 8) {
        b.hp -= pb.dmg; this.stats.hits++; this.mstats.bossHits++; consumed = pb.pierce <= 0; if (!consumed) pb.pierce--;
        this.score += SCORE.bossHitPoints;
        this.scoreBy.BOSS += SCORE.bossHitPoints;
        this.burst(pb.x, pb.y, '#ffffff', 2, 120);
        if (b.hp <= 0) {
          this.mstats.bossKills[b.kind] = (this.mstats.bossKills[b.kind] || 0) + 1;
          this.scoreBy.BOSS += this.addScore(b.def.points, b.x, b.y, 'BOSS DOWN +{p}');
          this.feed('BOSS DOWN — ' + b.def.name + '!', '', '#ffd23e');
          this.burst(b.x, b.y, b.def.color, 60, 340);
          this.sound.bigBoom(); this.shake = 12;
          this.boss = null;
          this.checkMedals();
        }
      }
      if (!consumed) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(pb.x - e.x, pb.y - e.y) < e.radius + pb.r) {
            e.hp -= pb.dmg; this.stats.hits++;
            consumed = pb.pierce <= 0; if (!consumed) pb.pierce--;
            if (e.hp <= 0) this.killEnemy(e, j, pb.wkey);
            else this.burst(pb.x, pb.y, '#ffffff', 2, 110);
            break;
          }
        }
      }
      if (consumed) this.pBullets.splice(i, 1);
    }

    // --- enemy bullets: hits and grazes
    for (let i = this.eBullets.length - 1; i >= 0; i--) {
      const eb = this.eBullets[i];
      eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (eb.y > VIEW_H + 14 || eb.y < HUD_H - 14 || eb.x < ARENA_X - 14 || eb.x > ARENA_R + 14) { this.eBullets.splice(i, 1); continue; }
      if (!s.dead) {
        const dist = Math.hypot(eb.x - s.x, eb.y - s.y);
        if (dist < eb.r + SHIP.hitRadius) {
          this.eBullets.splice(i, 1);
          this.hurtShip('SHOT DOWN BY ' + (eb.src || 'HOSTILE FIRE'));
          continue;
        }
        if (!eb.grazed && dist < SHIP.grazeRadius) {
          eb.grazed = true;
          this.stats.grazes++;
          this.score += SCORE.grazePoints;
          this.scoreBy.GRAZE += SCORE.grazePoints;
          this.floaters.push({ x: s.x + 16, y: s.y - 14, text: 'CLOSE SHAVE +' + SCORE.grazePoints, t: 0, color: '#7fd4e8' });
          this.sound.graze();
          this.checkMedals();
        }
      }
    }

    // --- power-ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.t += dt; p.y += p.vy * dt;
      if (p.y > VIEW_H + 16) { this.powerups.splice(i, 1); continue; }
      if (!s.dead && Math.hypot(p.x - s.x, p.y - s.y) < 30) {
        this.powerups.splice(i, 1);
        this.applyPowerup(p);
      }
    }

    // --- wave clear?
    if (!this.boss && this.enemies.length === 0 && this.spawnQueue.length === 0 && this.mode === 'play') {
      const bonus = SCORE.waveClearPerWave * this.waveNumber();
      this.score += bonus;
      this.scoreBy.WAVE += bonus;
      this.stats.wavesCleared++;
      if (this.waveLifeLosses === 0) this.mstats.hitlessWaves++;
      this.waveScores.push({ wave: this.waveNumber(), pts: this.score - this.waveStartScore });
      this.feed('WAVE ' + this.waveNumber() + ' CLEAR!', SCORE.waveClearPerWave + ' x WAVE ' + this.waveNumber() + ' = ' + bonus.toLocaleString('en-US'), '#2ee66b');
      this.sound.clear();
      this.checkMedals();
      if (this.waveIdx >= WAVES.length - 1) {
        this.mode = 'win';
        this.mstats.wins = 1;
        this.captureMoment();
        this.checkMedals();
      }
      else { this.mode = 'waveclear'; this.bannerT = 1.6; }
    }
    if (this.mode === 'waveclear') {
      this.bannerT -= dt;
      if (this.bannerT <= 0) { this.mode = 'play'; this.startWave(this.waveIdx + 1); }
    }
  }

  applyPowerup(p) {
    const s = this.ship;
    this.sound.pickup();
    this.score += 50;
    this.scoreBy.PICKUP += 50;
    this.mstats.powerups++;
    if (p.kind === 'SPREAD') { this.weapon = 'SPREAD'; this.weaponT = POWERUPS.SPREAD.seconds; }
    if (p.kind === 'LANCE') { this.weapon = 'LANCE'; this.weaponT = POWERUPS.LANCE.seconds; }
    if (p.kind === 'RAPID') { this.rapidT = POWERUPS.RAPID.seconds; }
    if (p.kind === 'SHIELD') { s.shield = true; }
    if (p.kind === 'EXTRA') { this.lives = Math.min(6, this.lives + 1); }
    this.floaters.push({ x: s.x, y: s.y - 34, text: p.def.name, t: 0, color: p.def.color });
    this.checkMedals();
  }
}
