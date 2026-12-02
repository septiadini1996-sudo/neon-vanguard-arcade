// LAST LIGHT HARBOUR - main.js
// Boot and the frame loop: wires input, sound, simulation and rendering,
// runs the cabinet states (catalogue, play, pause, game over, victory),
// and serves the deterministic screenshot states when the page is opened
// with ?shot=<name> (see shots.js). Live play starts at once - the
// paintings (assets.js) settle in as they decode - while a screenshot
// waits for them, so the maker's frames are exact.

import { Game } from './sim.js';
import { drawGame } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { makeRandom } from './random.js';
import { buildShot } from './shots.js';
import { paintingsReady } from './assets.js';
import { gradeFor } from './medals.js';
import { VIEW_W, VIEW_H } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let hiScore = 0;
let history = [];

if (shotName) {
  // Screenshot mode: build the frozen state, draw it once, flag ready.
  // The paintings settle first, so a shot never catches the board
  // half-painted - two runs of a shot are byte-identical.
  await paintingsReady();
  const g = buildShot(shotName, Number(params.get('seed') || 1), sound);
  drawGame(ctx, g, 42500, g.pastRuns || []);
  document.title = 'shot-ready';
} else {
  const input = new Input(canvas);
  let g = new Game(makeRandom((Date.now() % 2147483647) || 1), sound);
  let paused = false;
  let last = performance.now();

  function frame(now) {
    let dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (input.takePress('enter', ' ', 'mouse', 'touch')) {
      sound.unlock();
      if (g.mode === 'menu' || g.mode === 'over' || g.mode === 'win') {
        hiScore = Math.max(hiScore, g.score);
        g = new Game(makeRandom((Date.now() % 2147483647) || 1), sound);
        g.startRun();
      }
    }
    if (input.takePress('escape') && (g.mode === 'over' || g.mode === 'win')) {
      hiScore = Math.max(hiScore, g.score);
      g = new Game(makeRandom((Date.now() % 2147483647) || 1), sound);
    }
    if (input.takePress('p')) paused = !paused;
    if (input.takePress('m')) { sound.muted = !sound.muted; }
    if (!paused) g.update(dt, input);
    else dt = 0;
    if ((g.mode === 'over' || g.mode === 'win') && !g.recorded) {
      g.recorded = true;
      history.push({ score: g.score, wave: g.waveNumber(), grade: gradeFor(g.score) });
      history.sort((a, b) => b.score - a.score);
      history = history.slice(0, 10);
    }
    drawGame(ctx, g, hiScore, history);
    if (paused) {
      ctx.fillStyle = 'rgba(4,6,15,0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#f5c542';
      ctx.font = 'bold 44px "Arial Narrow", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
      ctx.textAlign = 'left';
    }
    input.clearPresses();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
