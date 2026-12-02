// NEON VANGUARD - render.js
// All drawing. One visual system everywhere: deep navy panels with a 2px
// gold border, gold condensed headlines, white bold data, red only for
// danger, cyan only for the player and information. The same HUD and the
// same intel panel frame the menu, the fight, the boss and the end screen,
// so every screenshot reads as the same cabinet.

import { VIEW_W, VIEW_H, ARENA_X, ARENA_W, PANEL_X, PANEL_W, HUD_H, SHIP, WEAPONS, ENEMIES, ENEMY_ORDER, POWERUPS, WAVES, TOTAL_WAVES, SCORE } from './config.js';
import { drawShip, drawEnemy, drawBoss, drawPowerup } from './sprites.js';
import { makeRandom } from './random.js';

const NAVY = '#0a1128';
const NAVY2 = '#0d1734';
const GOLD = '#f5c542';
const WHITE = '#f4f7ff';
const DIM = '#8fa3c8';
const RED = '#ff4757';
const CYAN = '#37e6ff';
const GREEN = '#2ee66b';
const ARENA_R = ARENA_X + ARENA_W;

const starRng = makeRandom(7);
const STARS = Array.from({ length: 130 }, () => ({ x: starRng.range(ARENA_X, ARENA_R), y: starRng.range(0, VIEW_H), z: starRng.pick([0.3, 0.6, 1]), r: starRng.range(0.7, 1.9) }));

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = NAVY;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 14, y + 24);
    ctx.fillRect(x + 14, y + 31, w - 28, 1.5);
  }
}
function line(ctx, x, y, label, value, color = WHITE, labelColor = DIM) {
  ctx.font = 'bold 15px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = labelColor;
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right'; ctx.fillStyle = color;
  ctx.fillText(value, PANEL_X + PANEL_W - 14, y);
  ctx.textAlign = 'left';
}
function wrapText(ctx, text, x, y, w, lh) {
  const words = text.split(' ');
  let cur = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(cur + ' ' + word).width > w && cur) { ctx.fillText(cur, x, yy); yy += lh; cur = word; }
    else cur = cur ? cur + ' ' + word : word;
  }
  if (cur) ctx.fillText(cur, x, yy);
  return yy;
}

export function drawGame(ctx, g, hiScore) {
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawArena(ctx, g);
  if (g.mode === 'menu') { drawPanelColumn(ctx, g, hiScore); drawMenu(ctx, g); ctx.restore(); return; }
  drawEntities(ctx, g);
  drawPanelColumn(ctx, g, hiScore);
  drawHud(ctx, g, hiScore);
  if (g.bannerT > 0 && g.mode === 'play') drawWaveBanner(ctx, g);
  if (g.mode === 'waveclear') drawCenterNote(ctx, 'WAVE CLEAR', 'next wave inbound', GREEN);
  if (g.mode === 'over') drawGameOver(ctx, g);
  if (g.mode === 'win') drawVictory(ctx, g);
  ctx.restore();
}

function drawArena(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#04060f'); grad.addColorStop(0.6, '#071022'); grad.addColorStop(1, '#0a1430');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // starfield, scrolling with game time
  for (const s of STARS) {
    const y = (s.y + g.time * 26 * s.z) % VIEW_H;
    ctx.fillStyle = `rgba(180,210,255,${0.25 + s.z * 0.5})`;
    ctx.fillRect(s.x, y, s.r, s.r * 2.2);
  }
  // arena frame + lane grid
  ctx.strokeStyle = 'rgba(245,197,66,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(ARENA_X, HUD_H + 6, ARENA_W, VIEW_H - HUD_H - 12);
  ctx.strokeStyle = 'rgba(55,230,255,0.07)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const x = ARENA_X + (ARENA_W / 6) * i;
    ctx.beginPath(); ctx.moveTo(x, HUD_H + 6); ctx.lineTo(x, VIEW_H - 6); ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const y = HUD_H + 6 + ((VIEW_H - HUD_H - 12) / 5) * i;
    ctx.beginPath(); ctx.moveTo(ARENA_X, y); ctx.lineTo(ARENA_R, y); ctx.stroke();
  }
  // danger line at the floor
  ctx.fillStyle = 'rgba(255,71,87,0.16)';
  ctx.fillRect(ARENA_X, VIEW_H - 34, ARENA_W, 3);
}

function drawEntities(ctx, g) {
  for (const p of g.powerups) drawPowerup(ctx, p, g.time);
  for (const e of g.enemies) drawEnemy(ctx, e, g.time);
  if (g.boss) drawBoss(ctx, g.boss, g.time);
  // enemy bullets: hot magenta orbs
  for (const b of g.eBullets) {
    ctx.save();
    ctx.shadowColor = '#ff2e88'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff5da2';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x, b.y, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // player bullets
  for (const b of g.pBullets) {
    ctx.save();
    ctx.shadowColor = b.color; ctx.shadowBlur = 9;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x - b.r / 2, b.y - b.r * 2.4, b.r, b.r * 4);
    ctx.restore();
  }
  // ship + engine flame
  const s = g.ship;
  if (!s.dead) {
    const flick = 10 + Math.sin(g.time * 40) * 4;
    ctx.fillStyle = 'rgba(255,176,46,0.85)';
    ctx.beginPath();
    ctx.moveTo(s.x - 6, s.y + 14); ctx.lineTo(s.x, s.y + 14 + flick); ctx.lineTo(s.x + 6, s.y + 14);
    ctx.closePath(); ctx.fill();
    if (s.shieldT <= 0 || Math.floor(g.time * 10) % 2 === 0) drawShip(ctx, s.x, s.y, SHIP.radius, s.shield, s.tilt);
  }
  // particles + floaters
  for (const p of g.parts) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    ctx.globalAlpha = 1 - f.t / 0.9;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, g, hiScore) {
  // top bar: SCORE left-of-centre, WAVE centre, HI-SCORE right of arena
  ctx.fillStyle = NAVY2;
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = GOLD; ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 15px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = DIM; ctx.textAlign = 'left';
  ctx.fillText('SCORE', ARENA_X + 6, 24);
  ctx.fillText('HI-SCORE', ARENA_X + 250, 24);
  ctx.fillText('WAVE', ARENA_X + 470, 24);
  ctx.font = 'bold 30px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = WHITE;
  ctx.fillText(String(g.score).padStart(7, '0'), ARENA_X + 6, 54);
  ctx.fillStyle = GOLD;
  ctx.fillText(String(Math.max(hiScore, g.score)).padStart(7, '0'), ARENA_X + 250, 54);
  ctx.fillStyle = WHITE;
  ctx.fillText(g.waveNumber() + ' / ' + TOTAL_WAVES, ARENA_X + 470, 54);
  ctx.font = 'bold 17px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = CYAN; ctx.textAlign = 'right';
  ctx.fillText(g.waveDef().name, ARENA_R - 6, 38);
  ctx.textAlign = 'left';
  // lives + credits in the bottom-left corner of the arena
  const ly = VIEW_H - 18;
  ctx.font = 'bold 14px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('LIVES', ARENA_X + 6, ly - 14);
  for (let i = 0; i < Math.max(0, g.lives); i++) {
    ctx.fillStyle = CYAN;
    const x = ARENA_X + 16 + i * 24, y = ly;
    ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 6, y + 5); ctx.lineTo(x, y + 1); ctx.lineTo(x - 6, y + 5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = DIM;
  ctx.fillText('CREDITS ' + g.credits, ARENA_X + 190, ly);
  ctx.fillStyle = g.combo > 1 ? GOLD : DIM;
  ctx.fillText('COMBO x' + g.combo, ARENA_X + 300, ly);
  if (g.rapidT > 0) { ctx.fillStyle = CYAN; ctx.fillText('RAPID ' + Math.ceil(g.rapidT) + 's', ARENA_X + 420, ly); }
}

function drawPanelColumn(ctx, g, hiScore) {
  const x = PANEL_X;
  // MISSION panel
  panel(ctx, x, HUD_H + 6, PANEL_W, 118, 'MISSION');
  ctx.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = WHITE;
  const endY = wrapText(ctx, 'CLEAR ALL 10 WAVES AND SAVE THE GRID', x + 14, HUD_H + 66, PANEL_W - 28, 19);
  ctx.font = 'bold 14px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('BOSS AT WAVE 5 AND WAVE 10', x + 14, endY + 22);
  // WAVE MANIFEST panel
  const my = HUD_H + 134;
  panel(ctx, x, my, PANEL_W, 196, 'WAVE ' + g.waveNumber() + ' MANIFEST');
  let yy = my + 58;
  const tally = {};
  for (const [type, count] of g.waveDef().groups) tally[type] = (tally[type] || 0) + count;
  for (const [type, count] of Object.entries(tally)) {
    line(ctx, x + 14, yy, ENEMIES[type].name + ' x' + count, ENEMIES[type].points + ' PTS', ENEMIES[type].color);
    yy += 22;
  }
  if (g.waveDef().boss) {
    const bd = g.boss ? g.boss.def : null;
    line(ctx, x + 14, yy, 'BOSS', bd ? bd.name : '', RED);
    yy += 22;
  }
  line(ctx, x + 14, yy + 6, 'HOSTILES LEFT', String(g.enemiesLeft()), WHITE);
  line(ctx, x + 14, yy + 28, 'WAVE BONUS', (SCORE.waveClearPerWave * g.waveNumber()) + ' PTS', GREEN);
  // BOSS panel or WEAPON panel
  const by = my + 206;
  if (g.boss) {
    panel(ctx, x, by, PANEL_W, 168, 'BOSS: ' + g.boss.def.name);
    const frac = Math.max(0, g.boss.hp / g.boss.maxHp);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 14, by + 44, PANEL_W - 28, 16);
    ctx.fillStyle = RED;
    ctx.fillRect(x + 14, by + 44, (PANEL_W - 28) * frac, 16);
    ctx.font = 'bold 15px "Arial Narrow", Arial, sans-serif';
    ctx.fillStyle = WHITE;
    ctx.fillText('HULL ' + Math.max(0, g.boss.hp) + ' / ' + g.boss.maxHp, x + 14, by + 82);
    ctx.fillStyle = RED;
    ctx.fillText('INTENT: ' + g.boss.intent + ' ' + (g.boss.intentT !== undefined ? g.boss.intentT.toFixed(1) + 's' : ''), x + 14, by + 106);
    ctx.fillStyle = DIM;
    ctx.fillText(g.boss.def.desc, x + 14, by + 128);
  } else {
    panel(ctx, x, by, PANEL_W, 168, 'WEAPON SYSTEMS');
    let wy = by + 56;
    for (const key of ['PULSE', 'SPREAD', 'LANCE']) {
      const w = WEAPONS[key];
      const active = g.weapon === key;
      line(ctx, x + 14, wy, w.name, 'DMG ' + w.dmg + ' · ' + w.rate + '/s', active ? w.color : DIM, active ? WHITE : DIM);
      wy += 24;
    }
    if (g.weaponT > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 14, wy + 4, PANEL_W - 28, 8);
      ctx.fillStyle = WEAPONS[g.weapon].color;
      ctx.fillRect(x + 14, wy + 4, (PANEL_W - 28) * (g.weaponT / 20), 8);
    }
    ctx.font = 'bold 14px "Arial Narrow", Arial, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText('GRAZE A BULLET: +' + SCORE.grazePoints + ' PTS · COMBO TO x' + SCORE.comboMax, x + 14, by + 156);
  }
  // RUN panel
  const ry = by + 178;
  panel(ctx, x, ry, PANEL_W, VIEW_H - ry - 6, 'RUN RECORD');
  let ryy = ry + 56;
  line(ctx, x + 14, ryy, 'KILLS', String(g.stats.kills)); ryy += 23;
  line(ctx, x + 14, ryy, 'ACCURACY', g.stats.shots ? Math.min(100, Math.round((g.stats.hits / g.stats.shots) * 100)) + '%' : '—'); ryy += 23;
  line(ctx, x + 14, ryy, 'GRAZES', String(g.stats.grazes), CYAN); ryy += 23;
  line(ctx, x + 14, ryy, 'BEST COMBO', 'x' + g.bestCombo, GOLD); ryy += 23;
  line(ctx, x + 14, ryy, 'WAVES CLEARED', g.stats.wavesCleared + ' / ' + TOTAL_WAVES, GREEN);
}

function drawWaveBanner(ctx, g) {
  const cx = ARENA_X + ARENA_W / 2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, g.bannerT);
  ctx.fillStyle = 'rgba(10,17,40,0.82)';
  ctx.fillRect(ARENA_X + 90, 268, ARENA_W - 180, 104);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  ctx.strokeRect(ARENA_X + 91, 269, ARENA_W - 182, 102);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 44px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('WAVE ' + g.waveNumber(), cx, 318);
  ctx.fillStyle = WHITE;
  ctx.font = 'bold 20px "Arial Narrow", Arial, sans-serif';
  ctx.fillText(g.waveDef().name, cx, 348);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawCenterNote(ctx, big, small, color) {
  const cx = ARENA_X + ARENA_W / 2;
  ctx.fillStyle = 'rgba(10,17,40,0.8)';
  ctx.fillRect(ARENA_X + 140, 300, ARENA_W - 280, 92);
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.strokeRect(ARENA_X + 141, 301, ARENA_W - 282, 90);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 38px "Arial Narrow", Arial, sans-serif';
  ctx.fillText(big, cx, 344);
  ctx.fillStyle = WHITE;
  ctx.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
  ctx.fillText(small, cx, 370);
  ctx.textAlign = 'left';
}

function statsBlock(ctx, g, cx, y) {
  const rows = [
    ['FINAL SCORE', String(g.score).padStart(7, '0'), GOLD],
    ['WAVE REACHED', g.waveNumber() + ' / ' + TOTAL_WAVES, WHITE],
    ['KILLS', String(g.stats.kills), WHITE],
    ['ACCURACY', (g.stats.shots ? Math.min(100, Math.round((g.stats.hits / g.stats.shots) * 100)) : 0) + '%', WHITE],
    ['BEST COMBO', 'x' + g.bestCombo, GOLD],
    ['GRAZES', String(g.stats.grazes), CYAN],
    ['WAVES CLEARED', String(g.stats.wavesCleared), GREEN],
  ];
  ctx.font = 'bold 19px "Arial Narrow", Arial, sans-serif';
  for (const [label, value, color] of rows) {
    ctx.textAlign = 'right'; ctx.fillStyle = DIM;
    ctx.fillText(label, cx - 16, y);
    ctx.textAlign = 'left'; ctx.fillStyle = color;
    ctx.fillText(value, cx + 16, y);
    y += 30;
  }
  ctx.textAlign = 'left';
  return y;
}

function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(4,6,15,0.78)';
  ctx.fillRect(ARENA_X, HUD_H + 6, ARENA_W, VIEW_H - HUD_H - 12);
  const cx = ARENA_X + ARENA_W / 2;
  panel(ctx, cx - 250, 168, 500, 470, '');
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.font = 'bold 58px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('GAME OVER', cx, 248);
  ctx.fillStyle = DIM;
  ctx.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
  ctx.fillText(g.deathCause || 'SHIP LOST', cx, 276);
  const y = statsBlock(ctx, g, cx, 330);
  ctx.fillStyle = WHITE;
  ctx.font = 'bold 17px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', cx, y + 26);
  ctx.fillStyle = DIM;
  ctx.font = 'bold 14px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('CREDITS ' + g.credits + ' · ONE COIN, ONE RUN', cx, y + 52);
  ctx.textAlign = 'left';
}

function drawVictory(ctx, g) {
  ctx.fillStyle = 'rgba(4,6,15,0.78)';
  ctx.fillRect(ARENA_X, HUD_H + 6, ARENA_W, VIEW_H - HUD_H - 12);
  const cx = ARENA_X + ARENA_W / 2;
  panel(ctx, cx - 250, 168, 500, 470, '');
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN;
  ctx.font = 'bold 54px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('GRID SAVED', cx, 248);
  ctx.fillStyle = WHITE;
  ctx.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('ALL 10 WAVES CLEARED — THE VOID MOTHER FALLS', cx, 276);
  const y = statsBlock(ctx, g, cx, 330);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 19px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('PRESS ENTER TO DEFEND AGAIN', cx, y + 26);
  ctx.textAlign = 'left';
}

function drawMenu(ctx, g) {
  // translucent shade over the arena, title + campaign board + roster
  ctx.fillStyle = 'rgba(4,6,15,0.55)';
  ctx.fillRect(ARENA_X, HUD_H + 6, ARENA_W, VIEW_H - HUD_H - 12);
  const cx = ARENA_X + ARENA_W / 2;
  ctx.textAlign = 'center';
  ctx.shadowColor = CYAN; ctx.shadowBlur = 26;
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 76px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('NEON VANGUARD', cx, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 21px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('10 WAVES · 6 HOSTILE TYPES · 2 BOSSES · ONE SHIP', cx, 202);
  // campaign board
  panel(ctx, ARENA_X + 26, 226, 500, 322, 'CAMPAIGN — THE GRID DEFENCE');
  let y = 226 + 54;
  ctx.font = 'bold 16.5px "Arial Narrow", Arial, sans-serif';
  for (const w of WAVES) {
    ctx.textAlign = 'left'; ctx.fillStyle = DIM;
    ctx.fillText('WAVE ' + w.n, ARENA_X + 42, y);
    ctx.fillStyle = w.boss ? RED : WHITE;
    ctx.fillText(w.name, ARENA_X + 130, y);
    ctx.textAlign = 'right'; ctx.fillStyle = DIM;
    const count = w.groups.reduce((a, gr) => a + gr[1], 0);
    ctx.fillText(w.boss ? 'BOSS + ' + count : count + ' HOSTILES', ARENA_X + 26 + 500 - 14, y);
    y += 28.5;
  }
  ctx.textAlign = 'left';
  // roster panel
  panel(ctx, ARENA_X + 542, 226, 288, 322, 'HOSTILE INTEL');
  let ry = 226 + 54;
  for (const key of ENEMY_ORDER) {
    const e = ENEMIES[key];
    ctx.font = 'bold 15.5px "Arial Narrow", Arial, sans-serif';
    ctx.fillStyle = e.color;
    ctx.fillText(e.name, ARENA_X + 556, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = WHITE;
    ctx.fillText(e.points + '', ARENA_X + 542 + 288 - 14, ry);
    ctx.textAlign = 'left';
    ctx.font = '13.5px "Arial Narrow", Arial, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(e.desc, ARENA_X + 556, ry + 15);
    ry += 40;
  }
  ctx.font = 'bold 13.5px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('DREADNOUGHT 5000 PTS', ARENA_X + 556, ry + 2);
  ctx.fillText('VOID MOTHER 10000 PTS', ARENA_X + 556, ry + 20);
  // controls + start strip
  panel(ctx, ARENA_X + 26, 558, 804, 118, 'CONTROLS');
  ctx.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = WHITE;
  ctx.fillText('MOVE: ARROWS / WASD / MOUSE / DRAG        FIRE: SPACE / CLICK / TOUCH', ARENA_X + 42, 558 + 58);
  ctx.fillStyle = DIM;
  ctx.fillText('P PAUSE · M SOUND · POWER-UPS DROP FROM WRECKS: SCATTER, LANCE, RAPID, SHIELD, 1UP', ARENA_X + 42, 558 + 84);
  ctx.fillStyle = GREEN;
  ctx.font = 'bold 22px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  if (Math.floor(g.time * 1.6) % 2 === 0) ctx.fillText('PRESS ENTER OR TAP TO INSERT COIN', cx, 558 + 108);
  ctx.textAlign = 'left';
  // HUD strip is part of the menu too: score bar + lives corner
  drawHud(ctx, g, 0);
}
