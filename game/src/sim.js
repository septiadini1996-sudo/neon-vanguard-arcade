// NEON VANGUARD - sim.js
// The whole game state and its step: spawning from the campaign manifest,
// enemy behaviours, the two bosses, weapons, power-ups, collisions, and
// the scoring system (kills x combo, graze bonuses, wave-clear bonuses).
// Rendering lives in render.js; this file never touches the canvas.

import { ARENA_X, ARENA_W, VIEW_H, HUD_H, SHIP, WEAPONS, ENEMIES, POWERUPS, POWERUP_DROP_CHANCE, BOSSES, WAVES, SCORE } from './config.js';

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
        radius: def.radius, t: 0, volleyT: 2.2, radialT: 3.4, spawnT: 5, intent: 'ENTERING THE GRID',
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
    return pts;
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

  killEnemy(e, idx) {
    this.enemies.splice(idx, 1);
    this.stats.kills++;
    this.comboTimer = SCORE.comboWindowSec;
    this.addScore(e.def.points, e.x, e.y, '+{p}');
    this.combo = Math.min(SCORE.comboMax, this.combo + (this.stats.kills % 3 === 0 ? 1 : 0));
    this.bestCombo = Math.max(this.bestCombo, this.combo);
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
      this.floaters.push({ x: s.x, y: s.y - 30, text: 'SHIELD SPENT', t: 0, color: '#6ab8ff' });
      this.sound.hurt();
      return;
    }
    this.burst(s.x, s.y, '#37e6ff', 30, 300);
    this.sound.bigBoom();
    this.deathCause = cause;
    this.lives--;
    this.combo = 1;
    this.shake = 9;
    if (this.lives < 0) {
      s.dead = true;
      this.mode = 'over';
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
      this.pBullets.push({ x: s.x, y: s.y - 20, vx: Math.sin(off) * w.speed, vy: -Math.cos(off) * w.speed, dmg: w.dmg, pierce: w.pierce, color: w.color, r: this.weapon === 'LANCE' ? 5 : 3.5 });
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
            this.eBullets.push({ x: e.x, y: e.y + e.radius, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 4, grazed: false });
          }
        }
      }
      if (e.y > FLOOR + 40) { this.enemies.splice(i, 1); continue; }
      if (!s.dead && Math.hypot(e.x - s.x, e.y - s.y) < e.radius + SHIP.hitRadius + 6) {
        this.killEnemy(e, i);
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
        b.intent = b.volleyT === next ? 'AIMED VOLLEY' : (b.radialT === next ? 'RADIAL BURST' : 'CALLING DRIFTERS');
        b.intentT = Math.max(0, next);
        if (b.volleyT <= 0 && !s.dead) {
          b.volleyT = b.kind === 'DREADNOUGHT' ? 1.7 : 2.3;
          for (const tx of b.turretX) {
            const a = Math.atan2(s.y - (b.y + 40), s.x - (b.x + tx));
            this.eBullets.push({ x: b.x + tx, y: b.y + 52, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, r: 4, grazed: false });
          }
        }
        if (b.kind === 'VOIDMOTHER' && b.radialT <= 0) {
          b.radialT = 4.2;
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2 + b.t;
            this.eBullets.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165 + 60, r: 4, grazed: false });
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
        b.hp -= pb.dmg; this.stats.hits++; consumed = pb.pierce <= 0; if (!consumed) pb.pierce--;
        this.score += SCORE.bossHitPoints;
        this.burst(pb.x, pb.y, '#ffffff', 2, 120);
        if (b.hp <= 0) {
          this.addScore(b.def.points, b.x, b.y, 'BOSS DOWN +{p}');
          this.burst(b.x, b.y, b.def.color, 60, 340);
          this.sound.bigBoom(); this.shake = 12;
          this.boss = null;
        }
      }
      if (!consumed) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(pb.x - e.x, pb.y - e.y) < e.radius + pb.r) {
            e.hp -= pb.dmg; this.stats.hits++;
            consumed = pb.pierce <= 0; if (!consumed) pb.pierce--;
            if (e.hp <= 0) this.killEnemy(e, j);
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
          this.hurtShip('SHOT DOWN BY ' + (b ? b.def.name : 'HOSTILE FIRE'));
          continue;
        }
        if (!eb.grazed && dist < SHIP.grazeRadius) {
          eb.grazed = true;
          this.stats.grazes++;
          this.score += SCORE.grazePoints;
          this.floaters.push({ x: s.x + 16, y: s.y - 14, text: 'GRAZE +' + SCORE.grazePoints, t: 0, color: '#37e6ff' });
          this.sound.graze();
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
      this.stats.wavesCleared++;
      this.floaters.push({ x: ARENA_X + ARENA_W / 2, y: 300, text: 'WAVE ' + this.waveNumber() + ' CLEAR  +' + bonus, t: 0, color: '#2ee66b' });
      this.sound.clear();
      if (this.waveIdx >= WAVES.length - 1) { this.mode = 'win'; }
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
    if (p.kind === 'SPREAD') { this.weapon = 'SPREAD'; this.weaponT = POWERUPS.SPREAD.seconds; }
    if (p.kind === 'LANCE') { this.weapon = 'LANCE'; this.weaponT = POWERUPS.LANCE.seconds; }
    if (p.kind === 'RAPID') { this.rapidT = POWERUPS.RAPID.seconds; }
    if (p.kind === 'SHIELD') { s.shield = true; }
    if (p.kind === 'EXTRA') { this.lives = Math.min(6, this.lives + 1); }
    this.floaters.push({ x: s.x, y: s.y - 34, text: p.def.name, t: 0, color: p.def.color });
  }
}
