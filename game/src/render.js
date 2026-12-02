// LAST LIGHT HARBOUR - render.js
// All drawing. One cabinet system on every screen, borrowed from the
// harbour-office school: cream ledger cards with ink borders on a dark
// vignetted backdrop, the harbour mouth as a physical board, and -
// since v5 - real paintings under the fight.
//
// v8 - THE SEA OF STORMS. The fight was always aerial - a skiff that
// dodges like an aircraft cannot be a boat on water, and the fiction
// now says so: the sea rose into the sky, the harbour floats on a sea
// of storm-clouds, the lamp-skiff is a SKY-skiff and the great wrecks
// are sky-barges, vessels of this sky-sea. The board's face is cloud
// (indigo storm shadow, luminous tops), the wakes are vapour, mist
// drifts between the layers, and one painterly grade pass settles
// over the whole frame so paintings, sprites and paper read as one
// world. The paintings under the fight: the storm cloud-sea, the two
// great wrecks as portraits with the boss anchored to his own painted
// hull, and the lamplit quay behind the catalogue. One chunky display
// face for headlines
// (always ink-outlined), black data on cream, and a fixed colour
// language - teal for combo and system bonuses, yellow for scoring
// events, red for danger only, gold for bests and grades, amber for the
// lamps. Every sprite stands on a soft elliptical shadow, attacks are
// telegraphed with dotted lines, and the score's own arithmetic is
// printed live, the moment it happens.

import { VIEW_W, VIEW_H, ARENA_X, ARENA_W, PANEL_X, PANEL_W, HUD_H, SHIP, WEAPONS, WEAPON_ORDER, ENEMIES, ENEMY_ORDER, POWERUPS, BOSSES, WAVES, TOTAL_WAVES, TOTAL_ENEMIES, SCORE } from './config.js';
import { MEDALS, MEDAL_TIERS, gradeFor, GRADE_COLORS, medalSummary } from './medals.js';
import { drawSkiff, drawEnemy, drawBoss, drawPowerup, drawPaintedSkiff, drawPaintedEnemy } from './sprites.js';
import { makeRandom } from './random.js';
import { painting } from './assets.js';

const F = '"Noto Sans Display","Arial Black","Arial",sans-serif';
const INK = '#1d1508';
const CREAM = '#f8ecd4';
const CREAM_HI = '#fff8e8';
const LABEL = '#4a3f2c';
const TEAL = '#0d8a7d';
const TEAL_BRIGHT = '#2ad4c4';
const GOLD = '#f5c542';
const GOLD_DARK = '#9a7410';
const YELLOW = '#ffd23e';
const RED = '#d92323';
const RED_DARK = '#b31b1b';
const GREEN_DARK = '#157347';
const GREEN = '#2ee66b';
const CYAN = '#7fd4e8';
const ARENA_R = ARENA_X + ARENA_W;
// In-play actors are drawn larger than their collision radii (draw-only:
// the sim never sees these), so a live fight fills the board the way a
// crowded harbour mouth does. Catalogue and record frames keep scale 1.
const SHIP_SCALE = 1.75;
const ENEMY_SCALE = 1.75;
const BOSS_SCALE = 1.45;
const WEAPON_INK = { PULSE: '#c2571d', SPREAD: '#96700a', LANCE: '#b35c09' };
// The two great wrecks are portraits now, not vector hulls: each boss
// painting is drawn hull-anchored to the boss's own position, so the
// painted hull IS the boss. hullCX/hullCY: the hull's centre as a
// fraction of the portrait (measured on the paintings themselves);
// zoomW: the portrait's width on the board. The Admiral rode small
// through v7 and read dim beside the Barge for it; v8 raised her to
// presence, and v9 repaints her outright as a sky-galleon on cloud
// banks - the first portrait born in the Sea of Storms, her three
// painted lanterns carrying halos in the green she is known by.
// The deck guns stand at the sim's own volley origins (turretX in,
// 52 down): the muzzles on the painting are the muzzles the storm
// fires from, so a telegraph never lies about where a shot is born.
//
// v7 - THE WRECKS LIVE. A portrait that only slides is a photograph,
// so each painting is cut into horizontal bands (feathered canvases,
// cached) and the bands sail semi-independently: the sea barely
// stirs, the hull rides the swell, the superstructure lags behind
// the roll, the Admiral's sails lag furthest of all - a tall ship
// answering the water a beat late. On top of the bands ride the
// damage states the sim's own hull fraction dictates, in three acts
// (pristine / smoking / burning and listing), smoke or ghost-mist
// from the stack, fires on the deck, a hunting searchlight whose
// cone IS the volley telegraph, waterline foam and bow spray that
// answer the patrol's true velocity - and when a wreck dies, she
// does not vanish: she sinks, bow first, under her own foam.
const PAINTED_BOSS = {
  DREADNOUGHT: {
    img: 'barge', hullCX: 0.526, hullCY: 0.338, zoomW: 1200,
    rollAmp: 1.7, rollFreq: 0.9, bobAmp: 5, listMax: -4,
    // bands in draw order (sea first, sky last): each band's top edge
    // is covered by a later band; only its bottom edge feathers out.
    bands: [
      { y0: 0.68, y1: 1.00, feather: 0, rollK: 0.25, bobK: 0.3, lag: 0 },
      { y0: 0.44, y1: 0.80, feather: 0.09, rollK: 0.85, bobK: 1.15, lag: 0.15 },
      { y0: 0.12, y1: 0.56, feather: 0.09, rollK: 1.0, bobK: 0.9, lag: 0.35 },
      { y0: 0.00, y1: 0.20, feather: 0.07, rollK: 0.3, bobK: 0.25, lag: 0 },
    ],
    stack: [0.80, 0.15], lamp: [0.815, 0.17], lampRGB: '255,190,90', poolA: 0.13,
    fires: [[0.47, 0.31], [0.63, 0.28]], waterFY: 0.615,
    fadeTopH: 128, fadeTopA: 0.96, fadeBotH: 120,
    smokeRGB: '196,200,204', fireRGB: '255,140,50', actGlow: '255,120,45',
    actNames: ['UNDER WAY', 'BROADSIDE', 'BURNING LIST'],
  },
  VOIDMOTHER: {
    // v9: her portrait is a new painting made for the Sea of Storms -
    // a broadside sky-galleon riding cloud banks, no water, no dock
    // scenery to melt against the board. Taller than the old top-down
    // wreck, so she hangs a touch narrower; every fraction below was
    // probed off this painting (lanterns grounded, hull line walked).
    img: 'admiral', hullCX: 0.50, hullCY: 0.40, zoomW: 880,
    rollAmp: 2.4, rollFreq: 0.7, bobAmp: 4, listMax: 4.5,
    bands: [
      { y0: 0.66, y1: 1.00, feather: 0, rollK: 0.25, bobK: 0.3, lag: 0 },
      { y0: 0.40, y1: 0.78, feather: 0.10, rollK: 0.85, bobK: 1.15, lag: 0.15 },
      { y0: 0.20, y1: 0.58, feather: 0.10, rollK: 1.0, bobK: 1.0, lag: 0.3 },
      { y0: 0.00, y1: 0.46, feather: 0.10, rollK: 1.35, bobK: 0.8, lag: 0.6 },
    ],
    stack: [0.50, 0.69], lamp: [0.581, 0.464], lampRGB: '140,255,190', poolA: 0.22,
    // her three painted lanterns: the great lantern at her stern,
    // one on the stern gallery, one on the rail amidships - and the
    // rail light is the lamp she hunts by, so it carries the cone
    halos: [[0.893, 0.274], [0.842, 0.426], [0.581, 0.464]],
    fires: [[0.46, 0.575], [0.66, 0.47]], waterFY: 0.68,
    // her melts run a touch shallower than v8's: her sail tops cross
    // the rim as ghost cloth dissolving into the storm, never sliced
    fadeTopH: 110, fadeTopA: 0.72, fadeBotH: 90,
    smokeRGB: '168,226,205', fireRGB: '140,255,190', actGlow: '140,255,190',
    actNames: ['UNDER WAY', 'LANTERNS RAISED', 'COMING APART'],
  },
};
// The three acts of a wreck, read straight off the sim's hull
// fraction - the same thresholds the dossier's boss card prints.
function bossAct(frac) { return frac > 0.6 ? 1 : frac > 0.3 ? 2 : 3; }
const ACT_BANNER = {
  DREADNOUGHT: { 2: 'THE BARGE SHOWS HER BROADSIDE', 3: 'THE BARGE BURNS - AND LISTS' },
  VOIDMOTHER: { 2: 'THE ADMIRAL RAISES HER LANTERNS', 3: 'THE ADMIRAL COMES APART' },
};

// Feathered band canvases for one painting, built once and cached:
// each canvas is the portrait cropped to its band, its bottom edge
// dissolved over the feather zone so the bands composite seamlessly.
const bandCache = new Map();
function bossBands(pb) {
  let entry = bandCache.get(pb.img);
  if (entry) return entry;
  const iw = pb.img.naturalWidth, ih = pb.img.naturalHeight;
  const list = pb.bands.map((b) => {
    const cv = document.createElement('canvas');
    cv.width = iw;
    cv.height = Math.max(2, Math.round((b.y1 - b.y0) * ih));
    const c2 = cv.getContext('2d');
    c2.drawImage(pb.img, 0, -Math.round(b.y0 * ih));
    if (b.feather > 0) {
      // the fade is a full-canvas gradient (opaque until the feather
      // zone, dissolving at the bottom edge) - a partial-rect
      // destination-in fill eats the whole canvas in some browsers
      const fp = Math.min(cv.height, b.feather * ih);
      const gr = c2.createLinearGradient(0, 0, 0, cv.height);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(Math.max(0, (cv.height - fp) / cv.height), 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      c2.globalCompositeOperation = 'destination-in';
      c2.fillStyle = gr;
      c2.fillRect(0, 0, iw, cv.height);
      c2.globalCompositeOperation = 'source-over';
    }
    return { ...b, cv };
  });
  entry = { list, iw, ih };
  bandCache.set(pb.img, entry);
  return entry;
}

// A wreck's list (permanent roll bias) from her hull fraction: it
// steps in with Act III and deepens as she dies.
function bossList(pb, frac) {
  return frac < 0.3 ? pb.listMax * (0.35 + 0.65 * (0.3 - frac) / 0.3) : 0;
}
function bandRoll(pb, band, bt, list) {
  return (pb.rollAmp * Math.sin(bt * pb.rollFreq - band.lag) + list) * band.rollK * Math.PI / 180;
}
function bandBob(pb, band, bt) {
  return pb.bobAmp * Math.sin(bt * pb.rollFreq + 1.1 - band.lag * 0.7) * band.bobK;
}

// The live boss's display geometry: portrait placement plus the hull
// band's own roll and bob, so overlay painters (smoke, fire, foam,
// the hunting lamp) ride the same motion the bands sail with.
function bossDisp(g, pb) {
  const b = g.boss;
  const dw = pb.zoomW, dh = dw * pb.img.naturalHeight / pb.img.naturalWidth;
  const frac = Math.max(0, b.hp / b.maxHp);
  const list = bossList(pb, frac);
  const hull = pb.bands[1];
  return {
    dx: b.x - pb.hullCX * dw, dy: b.y - pb.hullCY * dh, dw, dh,
    ax: b.x, ay: b.y, bt: b.t, frac, act: bossAct(frac), list,
    roll: bandRoll(pb, hull, b.t, list), bob: bandBob(pb, hull, b.t),
    vel: b.y >= 148 ? 66 * Math.sin(b.t * 0.55) : 0,
  };
}

// A point on the painting (portrait fractions) carried through the
// hull band's roll and bob into board pixels.
function bossPoint(pb, disp, fx, fy) {
  const px = disp.dx + fx * disp.dw, py = disp.dy + fy * disp.dh;
  const c = Math.cos(disp.roll), s = Math.sin(disp.roll);
  return {
    x: disp.ax + (px - disp.ax) * c - (py - disp.ay) * s,
    y: disp.ay + (px - disp.ax) * s + (py - disp.ay) * c + disp.bob,
  };
}

// Draw the bands of a wreck at an anchor, each with its own roll and
// bob; extra carries the sinking finale's added roll, drop and fade.
function drawBossBands(ctx, pb, ax, ay, bt, frac, extra) {
  const { list: bandList, iw, ih } = bossBands(pb);
  const list = bossList(pb, frac) + (extra ? extra.list : 0);
  const dw = pb.zoomW, dh = dw * ih / iw;
  const dx = ax - pb.hullCX * dw, dy = ay - pb.hullCY * dh;
  for (const band of bandList) {
    const roll = bandRoll(pb, band, bt, list) + (extra ? extra.roll : 0);
    const bob = bandBob(pb, band, bt) + (extra ? extra.drop : 0);
    ctx.save();
    if (extra && extra.alpha < 1) ctx.globalAlpha = extra.alpha;
    ctx.translate(ax, ay + bob);
    ctx.rotate(roll);
    ctx.translate(-ax, -ay);
    ctx.drawImage(band.cv, dx, dy + band.y0 * dh, dw, (band.y1 - band.y0) * dh);
    ctx.restore();
  }
  // the act's light on the hull, in each wreck's own colour: the
  // Barge burns lamp-orange, the Admiral's acts rise in her own
  // lantern green - an orange wash fought her palette for two acts
  const act = bossAct(frac);
  if (act > 1) {
    const gr = ctx.createRadialGradient(ax, ay, 0, ax, ay, dw * 0.55);
    gr.addColorStop(0, 'rgba(' + pb.actGlow + ',' + (act === 2 ? '0.10' : '0.16') + ')');
    gr.addColorStop(1, 'rgba(' + pb.actGlow + ',0)');
    ctx.fillStyle = gr;
    ctx.fillRect(ax - dw * 0.55, ay - dw * 0.55, dw * 1.1, dw * 1.1);
  }
  return { dx, dy, dw, dh };
}

// Render-side wreck memory: the last boss seen (to open her sinking
// finale the moment the sim takes her) and the act-telegraph beat.
let lastBossSeen = null;
let sinkFx = null;
let lastAct = null;
let actBanner = null;
// The screenshot pipeline primes the two beats it stages frozen.
export function primeSink(kind, x, y, t0) {
  sinkFx = { kind, x, y, bt: 2.2, t0 };
  lastBossSeen = null;
}
export function primeActBanner(kind, act, t0) {
  actBanner = { kind, act, t0 };
  lastAct = { kind, act };
}

// The active boss's painting setup, or null when there is no boss or
// its portrait has not decoded (the vector hull draws instead).
function paintedBoss(g) {
  if (!g.boss) return null;
  const p = PAINTED_BOSS[g.boss.kind];
  if (!p) return null;
  const img = painting(p.img);
  return img ? { ...p, img } : null;
}

// Where one of the wreck's deck guns stands, in board pixels: the
// sim's volley origin itself, painted or vector alike.
function bossGunPoint(g, tx) {
  return { x: g.boss.x + tx, y: g.boss.y + 52 };
}

// Draw an image so it covers the rect, the crop centred on the focal
// point (fractions of the overflow): the painting's own composition
// decides what the crop keeps.
function drawCover(ctx, img, x, y, w, h, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  ctx.drawImage(img, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
}
const SOURCE_STYLE = [
  ['PULSE', 'FLARE GUN', '#c2571d'], ['SPREAD', 'SEARCHLIGHT', '#96700a'], ['LANCE', 'HARBOUR CANNON', '#b35c09'],
  ['BOSS', 'THE GREAT WRECKS', '#b31b1b'], ['GRAZE', 'CLOSE SHAVES', '#0d8a7d'], ['WAVE', 'WAVE BONUSES', '#7a5fd0'], ['PICKUP', 'SALVAGE', '#c97b4a'],
];
const BEAT_IT = {
  DRIFTER: 'NO GUN - BREAK IT FOR COMBO',
  WEAVER: 'RIDES THE WIND WIDE - HOLD CENTRE, LET IT COME',
  DIVER: 'LOCKS ON, THEN CHARGES - SIDESTEP AS IT LEANS',
  GUNNER: 'FIRES EVERY 1.6 S - SINK IT BETWEEN SHOTS',
  CARRIER: 'SPLITS INTO RAFTS - SAVE THE SEARCHLIGHT',
  JUGGERNAUT: 'TWIN AIMED GUSTS - CANNON IT, KEEP MOVING',
};
const WEAPON_TIP = {
  PULSE: 'ALWAYS LOADED - NEVER DAMP',
  SPREAD: 'THREE BEAMS SHRED A CROWD',
  LANCE: 'PIERCES A WHOLE COLUMN AT ONCE',
};

const rainRng = makeRandom(7);
const RAIN = Array.from({ length: 150 }, () => ({ x: rainRng.range(ARENA_X - 20, ARENA_R + 20), y: rainRng.range(0, VIEW_H), z: rainRng.pick([0.3, 0.6, 1]), len: rainRng.range(11, 22) }));
// Fixed lamp pools for the board face: warm amber light resting on wet
// water, baked at module load, so the sea reads as a lit harbour mouth
// at night, not empty water.
const lampRng = makeRandom(11);
const LAMP_POOLS = Array.from({ length: 7 }, () => ({
  x: lampRng.range(ARENA_X + 60, ARENA_R - 60), y: lampRng.range(110, VIEW_H - 90),
  r: lampRng.range(120, 250),
  a: lampRng.range(0.05, 0.1),
}));
const foamRng = makeRandom(23);
const FOAM = Array.from({ length: 90 }, () => ({ x: foamRng.range(ARENA_X + 8, ARENA_R - 8), y: foamRng.range(84, VIEW_H - 30), r: foamRng.range(1, 3.2) }));
// Drifting mist bands for the cloud-sea (v8): wide soft banks of
// storm vapour that slide slowly across the board on the frame's own
// clock, between the painted surface and the cast - the weather the
// whole world shares, so a portrait never sits in different air than
// the sprites flying over it.
const mistRng = makeRandom(41);
const MIST = Array.from({ length: 6 }, () => ({
  y: mistRng.range(120, VIEW_H - 80), rx: mistRng.range(170, 300), ry: mistRng.range(13, 24),
  a: mistRng.range(0.05, 0.10), speed: mistRng.range(4, 11), off: mistRng.range(0, 1200),
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function card(ctx, x, y, w, h, fill = CREAM, r = 10) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; rr(ctx, x, y, w, h, r); ctx.stroke();
}
function head(ctx, text, x, y, px, fill, align = 'center') {
  ctx.font = '900 ' + px + 'px ' + F;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowOffsetY = Math.max(2, px * 0.06); ctx.shadowBlur = 0;
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, px / 9);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
  ctx.restore();
  ctx.textAlign = 'left';
}
function txt(ctx, text, x, y, px, fill, weight = 700, align = 'left') {
  ctx.font = weight + ' ' + px + 'px ' + F;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}
function wrap(ctx, text, x, y, w, px, lh, fill, weight = 700, align = 'left') {
  ctx.font = weight + ' ' + px + 'px ' + F;
  const ax = align === 'center' ? x + w / 2 : x;
  const words = text.split(' ');
  let cur = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(cur + ' ' + word).width > w && cur) { txt(ctx, cur, ax, yy, px, fill, weight, align); yy += lh; cur = word; }
    else cur = cur ? cur + ' ' + word : word;
  }
  if (cur) txt(ctx, cur, ax, yy, px, fill, weight, align);
  return yy;
}
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

function backdrop(ctx, warm = '22,17,12') {
  ctx.fillStyle = 'rgb(' + warm + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const v = ctx.createRadialGradient(640, 370, 260, 640, 370, 920);
  v.addColorStop(0, 'rgba(255,196,110,0.07)');
  v.addColorStop(0.55, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// The catalogue stands on the lamplit quay itself: the painting fills
// the screen under a dusk wash that stays thin across the top third -
// the quay itself is the frame's header now - and deepens below,
// where the cream cards read as the harbour office's papers laid over
// its own window.
function menuBackdrop(ctx) {
  const q = painting('quay');
  if (!q) { backdrop(ctx); return; }
  drawCover(ctx, q, 0, 0, VIEW_W, VIEW_H, 0.5, 0.42);
  const wash = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  wash.addColorStop(0, 'rgba(14,10,7,0.26)');
  wash.addColorStop(0.34, 'rgba(14,10,7,0.34)');
  wash.addColorStop(1, 'rgba(14,10,7,0.58)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// The ledger is read by lamplight over dark water: the storm painting
// under a heavier wash, the documents lit on top of it.
function endBackdrop(ctx) {
  const w = painting('waves');
  if (!w) { backdrop(ctx, '24,14,10'); return; }
  drawCover(ctx, w, 0, 0, VIEW_W, VIEW_H, 0.5, 0.5);
  ctx.fillStyle = 'rgba(16,9,6,0.58)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// --------------------------------------------------- the unified grade
// v8: ONE painterly grade over the whole frame, applied last, so the
// paintings, the painted sprites, the vector cast and the cream
// documents all sit in the same light and the same air - the death of
// the pasted-photo read. Three strokes: a soft-light slate cast that
// pulls every hue toward the storm's own blue; a halation bloom, warm
// at the harbour's heart and cool at the edges; and a fixed-seed film
// grain tiled over everything, paintings and paper alike.
let grainPattern = null;
function gradePass(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgb(84,116,164)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
  const v = ctx.createRadialGradient(520, 390, 240, 520, 390, 920);
  v.addColorStop(0, 'rgba(255,190,110,0.055)');
  v.addColorStop(0.55, 'rgba(24,44,86,0.05)');
  v.addColorStop(1, 'rgba(5,9,22,0.22)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (!grainPattern) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const c2 = cv.getContext('2d');
    const gr = makeRandom(1234);
    for (let i = 0; i < 2400; i++) {
      const x = gr.range(0, 128), y = gr.range(0, 128);
      const a = gr.range(0.04, 0.16);
      c2.fillStyle = gr.next() < 0.5 ? 'rgba(255,246,230,' + a + ')' : 'rgba(4,6,12,' + a + ')';
      c2.fillRect(x, y, 1.3, 1.3);
    }
    grainPattern = ctx.createPattern(cv, 'repeat');
  }
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = grainPattern;
  const ox = -Math.floor((t * 11) % 128), oy = -Math.floor((t * 7) % 128);
  ctx.translate(ox, oy);
  ctx.fillRect(0, 0, VIEW_W + 128, VIEW_H + 128);
  ctx.restore();
}

export function drawGame(ctx, g, hiScore, history = []) {
  if (g.mode === 'menu') { lastBossSeen = null; sinkFx = null; menuBackdrop(ctx); drawCatalogue(ctx, g, hiScore); return; }
  if (g.mode === 'over' || g.mode === 'win') { lastBossSeen = null; sinkFx = null; endBackdrop(ctx); drawEndScreen(ctx, g, hiScore, history); gradePass(ctx, g.time); return; }
  // the act watch: when a wreck crosses into Act II or III the board
  // calls the beat out loud before her next volley cycle commits
  if (g.boss) {
    const a = bossAct(Math.max(0, g.boss.hp / g.boss.maxHp));
    if (lastAct && lastAct.kind === g.boss.kind && a > lastAct.act && !actBanner) {
      actBanner = { kind: g.boss.kind, act: a, t0: g.time };
    }
    lastAct = { kind: g.boss.kind, act: a };
  } else lastAct = null;
  backdrop(ctx);
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawBoard(ctx, g);
  drawEntities(ctx, g);
  drawPanelColumn(ctx, g);
  drawHud(ctx, g, hiScore);
  drawFeed(ctx, g);
  drawThreat(ctx, g);
  if (g.bannerT > 0 && g.mode === 'play') drawWaveBanner(ctx, g);
  if (g.mode === 'waveclear') drawCenterNote(ctx, g);
  drawActBanner(ctx, g);
  ctx.restore();
  gradePass(ctx, g.time);
}

// The act telegraph: a harbour-office card called across the mouth
// the moment a wreck shows her next act - guns quiet, the keeper
// reads what is coming, then it commits.
function drawActBanner(ctx, g) {
  if (!actBanner) return;
  const age = g.time - actBanner.t0;
  if (age < 0 || age > 2.3) { if (age > 2.3) actBanner = null; return; }
  const text = ACT_BANNER[actBanner.kind] && ACT_BANNER[actBanner.kind][actBanner.act];
  if (!text) { actBanner = null; return; }
  const cx = ARENA_X + ARENA_W / 2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, age / 0.15, (2.3 - age) / 0.5);
  card(ctx, ARENA_X + 156, 196, ARENA_W - 312, 56);
  txt(ctx, 'ACT ' + ['I', 'II', 'III'][actBanner.act - 1], cx, 218, 11, RED_DARK, 900, 'center');
  head(ctx, text, cx, 243, 23, INK);
  ctx.restore();
}

// Soften a boss portrait into the board's own water: its lower and
// side edges melt into the deep teal the board is painted with, so
// the portrait reads as the harbour itself, not a picture pasted on.
function fadePaintingEdges(ctx, dx, dy, dw, dh, botH = 120) {
  const base = '13,33,56';
  const bot = ctx.createLinearGradient(0, dy + dh - botH, 0, dy + dh);
  bot.addColorStop(0, 'rgba(' + base + ',0)');
  bot.addColorStop(1, 'rgba(' + base + ',0.94)');
  ctx.fillStyle = bot;
  ctx.fillRect(dx, dy + dh - botH, dw, botH);
  const left = ctx.createLinearGradient(dx, 0, dx + 80, 0);
  left.addColorStop(0, 'rgba(' + base + ',0.94)');
  left.addColorStop(1, 'rgba(' + base + ',0)');
  ctx.fillStyle = left;
  ctx.fillRect(dx, dy, 80, dh);
  const right = ctx.createLinearGradient(dx + dw - 80, 0, dx + dw, 0);
  right.addColorStop(0, 'rgba(' + base + ',0)');
  right.addColorStop(1, 'rgba(' + base + ',0.94)');
  ctx.fillStyle = right;
  ctx.fillRect(dx + dw - 80, dy, 80, dh);
}

// Melt a boss portrait's top into the board's rim: a wreck entering
// the mouth rides higher than the rim (and the Barge's painted quay
// always does), so the band just under the rim dissolves into deep
// water - the wreck comes out of the murk at the harbour mouth
// instead of ending in a sliced straight line.
function fadePaintingTop(ctx, dx, dw, h = 128, a = 0.96) {
  const top = ctx.createLinearGradient(0, 62, 0, 62 + h);
  top.addColorStop(0, 'rgba(19,42,70,' + a + ')');
  top.addColorStop(1, 'rgba(19,42,70,0)');
  ctx.fillStyle = top;
  ctx.fillRect(dx, 62, dw, h);
}

const SINK_SECONDS = 3.2;

// ---------------------------------------------------------------- board
function drawBoard(ctx, g) {
  // wreck memory: a boss under fire is remembered; the frame she
  // leaves the sim, her sinking finale opens on the same water
  if (g.boss) {
    lastBossSeen = { kind: g.boss.kind, x: g.boss.x, y: g.boss.y, bt: g.boss.t };
    sinkFx = null;
  } else if (lastBossSeen && !sinkFx && (g.mode === 'play' || g.mode === 'waveclear')) {
    sinkFx = { ...lastBossSeen, t0: g.time };
  }
  if (sinkFx && g.time - sinkFx.t0 >= SINK_SECONDS) { sinkFx = null; lastBossSeen = null; }
  // the harbour mouth as a physical board: soft shadow, wet teal face,
  // cream rim - a chart table of storm water under lamplight
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#0a1826';
  rr(ctx, ARENA_X - 6, 62, ARENA_W + 12, VIEW_H - 68, 14); ctx.fill();
  ctx.restore();
  // the board's face is storm-cloud now (v8): bright shoulder at the
  // rim where the cloud tops catch the lamps, deepening to indigo
  // storm shadow at the keel of the frame
  const grad = ctx.createLinearGradient(0, 62, 0, VIEW_H);
  grad.addColorStop(0, '#1b3a5c'); grad.addColorStop(0.6, '#132c47'); grad.addColorStop(1, '#0d2138');
  ctx.fillStyle = grad;
  rr(ctx, ARENA_X - 6, 62, ARENA_W + 12, VIEW_H - 68, 14); ctx.fill();
  ctx.save();
  rr(ctx, ARENA_X - 6, 62, ARENA_W + 12, VIEW_H - 68, 14); ctx.clip();
  // the painted sea: a boss portrait with its hull anchored on the
  // boss, or the open storm water. The plain gradient above stays as
  // the fallback until a painting decodes.
  const pb = paintedBoss(g);
  let painted = false;
  if (pb) {
    // the living wreck: her bands sail semi-independently over the
    // anchor, then the portrait melts into the board as it always did
    const disp = bossDisp(g, pb);
    drawBossBands(ctx, pb, disp.ax, disp.ay, disp.bt, disp.frac, null);
    fadePaintingEdges(ctx, disp.dx, disp.dy, disp.dw, disp.dh, pb.fadeBotH);
    fadePaintingTop(ctx, disp.dx, disp.dw, pb.fadeTopH, pb.fadeTopA);
    painted = true;
  } else {
    const wImg = painting('waves');
    if (wImg) {
      drawCover(ctx, wImg, ARENA_X - 6, 62, ARENA_W + 12, VIEW_H - 68, 0.5, 0.5);
      // the cloud-sea cast over the open surface: the painting is
      // graded as cloud at the asset, and the board settles one cool
      // breath over it so its light matches the indigo board face
      const cw = ctx.createLinearGradient(0, 62, 0, VIEW_H);
      cw.addColorStop(0, 'rgba(70,120,190,0.10)');
      cw.addColorStop(0.55, 'rgba(30,50,110,0.06)');
      cw.addColorStop(1, 'rgba(8,16,40,0.16)');
      ctx.fillStyle = cw;
      ctx.fillRect(ARENA_X - 6, 62, ARENA_W + 12, VIEW_H - 68);
      painted = true;
    }
    // the sinking finale: the wreck the sim just took, going down on
    // the open water - bow first, the roll growing, foam taking her
    if (sinkFx && !g.boss) {
      const spb = PAINTED_BOSS[sinkFx.kind];
      const simg = spb && painting(spb.img);
      if (simg) {
        const p = Math.max(0, Math.min(1, (g.time - sinkFx.t0) / SINK_SECONDS));
        const full = { ...spb, img: simg };
        const rect = drawBossBands(ctx, full, sinkFx.x, sinkFx.y, sinkFx.bt + p * 1.2, 0.12, {
          roll: (sinkFx.kind === 'DREADNOUGHT' ? -1 : 1) * p * 11 * Math.PI / 180,
          list: 0, drop: p * p * 170, alpha: 1 - Math.max(0, (p - 0.62) / 0.38) * 0.85,
        });
        const wl = sinkFx.y + (spb.waterFY - spb.hullCY) * rect.dh + p * p * 170;
        ctx.save();
        for (let i = 0; i < 9; i++) {
          const fx = sinkFx.x + (i / 8 - 0.5) * rect.dw * (0.55 + p * 0.3);
          const fr = (10 + i * 3.7) * (0.7 + p * 1.5);
          const gr = ctx.createRadialGradient(fx, wl, 0, fx, wl, fr);
          gr.addColorStop(0, 'rgba(208,228,250,' + (0.30 * (1 - p * 0.4)).toFixed(3) + ')');
          gr.addColorStop(1, 'rgba(208,228,250,0)');
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.ellipse(fx, wl, fr, fr * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        fadePaintingEdges(ctx, rect.dx, rect.dy, rect.dw, rect.dh, spb.fadeBotH);
      }
    }
  }
  // the mist: banks of storm vapour drifting across the cloud-sea on
  // the frame's own clock, over painting and plain board alike - one
  // weather for the whole mouth, wreck portraits included
  for (const m of MIST) {
    const span = ARENA_W + m.rx * 2;
    const mx = ARENA_X - m.rx + ((m.off + g.time * m.speed) % span);
    const mg = ctx.createRadialGradient(mx, m.y, 0, mx, m.y, m.rx);
    mg.addColorStop(0, 'rgba(196,220,245,' + m.a + ')');
    mg.addColorStop(1, 'rgba(196,220,245,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(mx, m.y, m.rx, m.ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  // lamp pools: warm light resting on the wet water under everything
  for (const n of LAMP_POOLS) {
    const ng = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    ng.addColorStop(0, 'rgba(255,176,46,' + n.a + ')');
    ng.addColorStop(1, 'rgba(255,176,46,0)');
    ctx.fillStyle = ng;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // the rain: slanted streaks driving down the board, faster near the eye
  ctx.strokeStyle = 'rgba(190,225,235,0.33)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  const drops = RAIN.map((d) => ({ x: d.x, y: 62 + ((d.y + g.time * 620 * d.z) % (VIEW_H - 62)), len: d.len }));
  ctx.beginPath();
  for (const d of drops) {
    ctx.moveTo(d.x + 6, d.y);
    ctx.lineTo(d.x, d.y + d.len);
  }
  ctx.stroke();
  // rain that falls through a lamp pool catches the light: the same
  // streaks struck again in warm white where a pool's glow holds them
  ctx.strokeStyle = 'rgba(255,224,160,0.6)'; ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (const d of drops) {
    for (const n of LAMP_POOLS) {
      if (Math.hypot(d.x - n.x, d.y - n.y) < n.r * 0.8) {
        ctx.moveTo(d.x + 6, d.y);
        ctx.lineTo(d.x, d.y + d.len);
        break;
      }
    }
  }
  ctx.stroke();
  // swell bands: long soft rollers crossing the mouth, foam on the
  // crests - only on the plain board; the paintings carry their own sea
  for (let j = 0; j < (painted ? 0 : 5); j++) {
    const y = 140 + j * 138;
    ctx.strokeStyle = 'rgba(6,22,28,0.4)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(ARENA_X, y); ctx.lineTo(ARENA_R, y); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,230,240,0.08)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ARENA_X, y - 6); ctx.lineTo(ARENA_R, y - 6); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,245,250,0.10)';
  for (const f of FOAM) {
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
  }
  // the quay edge along the bottom: the lamp-lit harbour wall the
  // keeper defends, drawn as one amber line
  ctx.fillStyle = 'rgba(255,176,46,0.32)';
  ctx.fillRect(ARENA_X, VIEW_H - 34, ARENA_W, 3);
  ctx.restore();
  ctx.strokeStyle = CREAM; ctx.lineWidth = 4;
  rr(ctx, ARENA_X - 6, 62, ARENA_W + 12, VIEW_H - 68, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(29,21,8,0.5)'; ctx.lineWidth = 1.5;
  rr(ctx, ARENA_X - 1, 67, ARENA_W + 2, VIEW_H - 78, 10); ctx.stroke();
}

function shadowOf(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(2,10,12,0.42)';
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.92, r * 0.98, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
}

function drawTelegraphs(ctx, g) {
  const s = g.ship;
  if (s.dead || g.mode !== 'play') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,64,64,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.setLineDash([1, 9]);
  const aim = (x, y) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(s.x, s.y); ctx.stroke(); };
  for (const e of g.enemies) {
    if ((e.type === 'GUNNER' || e.type === 'JUGGERNAUT') && e.fireT < 0.55 && e.y < s.y - 30) aim(e.x, e.y + e.radius * ENEMY_SCALE * 0.9);
    if (e.type === 'DIVER' && e.state === 'fight' && Math.abs(e.x - s.x) < 30 && e.y < s.y - 120) {
      ctx.beginPath(); ctx.moveTo(e.x, e.y + e.radius * ENEMY_SCALE * 0.9);
      ctx.lineTo(e.x + (s.x - e.x) * 1.4, e.y + 330); ctx.stroke();
    }
  }
  if (g.boss && g.boss.intentT !== undefined && g.boss.intentT < 0.6) {
    for (const tx of g.boss.turretX) {
      const gp = bossGunPoint(g, tx);
      aim(gp.x, gp.y + 12);
    }
  }
  ctx.restore();
}

// A pool of lamplight resting on the water under a live actor: it
// grounds the sprite in the painted sea, so no glyph floats.
function lightPool(ctx, x, y, r) {
  const rad = r * 2.3;
  const gr = ctx.createRadialGradient(x, y + r * 0.35, 0, x, y + r * 0.35, rad);
  gr.addColorStop(0, 'rgba(255,176,46,0.13)');
  gr.addColorStop(1, 'rgba(255,176,46,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(x - rad, y + r * 0.35 - rad, rad * 2, rad * 2);
}

// ------------------------------------------------------- the living wreck
// Everything that makes the portrait a vessel under way, painted over
// the bands and under the cast: the lamp pool her hull throws on the
// water, stretching and shattering with her roll; foam worrying her
// waterline and spray at her ends, both answering her true patrol
// velocity; the hunting lamp - a searchlight cone that sweeps the
// mouth in Act I and locks onto the skiff as a volley charges, so
// the telegraph is light itself; and the damage ladder made flesh -
// Act II smokes from her stack, Act III burns on her deck.
function drawBossLife(ctx, g) {
  const pb = paintedBoss(g);
  if (!pb) return;
  const b = g.boss;
  const disp = bossDisp(g, pb);
  const t = g.time;
  // her lamp pool on the water: an amber ellipse under the hull that
  // breathes wider and skews with the roll, never a static sticker
  const wl = bossPoint(pb, disp, 0.5, pb.waterFY);
  ctx.save();
  ctx.translate(wl.x, wl.y + 6);
  ctx.rotate(disp.roll * 0.6);
  const poolW = disp.dw * 0.34 * (1 + 0.16 * Math.sin(disp.bt * pb.rollFreq));
  const pg = ctx.createRadialGradient(0, 0, 0, 0, 0, poolW);
  pg.addColorStop(0, 'rgba(' + pb.lampRGB + ',' + pb.poolA + ')');
  pg.addColorStop(1, 'rgba(' + pb.lampRGB + ',0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.ellipse(0, 0, poolW, poolW * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // cloudline foam: a worried line of vapour along the hull where
  // it shoulders the cloud-sea aside, shimmer running down her
  // length, churn growing with her speed
  const speedK = Math.min(1, Math.abs(disp.vel) / 66);
  ctx.save();
  for (let i = 0; i <= 10; i++) {
    const fx = 0.16 + (i / 10) * 0.68;
    const fp = bossPoint(pb, disp, fx, pb.waterFY);
    const fr = (5 + 4 * Math.sin(t * 2.6 + i * 1.7)) * (0.75 + speedK * 0.55);
    const gr = ctx.createRadialGradient(fp.x, fp.y, 0, fp.x, fp.y, fr * 2.2);
    gr.addColorStop(0, 'rgba(210,230,250,' + (0.10 + speedK * 0.10).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(210,230,250,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(fp.x, fp.y, fr * 2.2, fr * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  }
  // bow and stern spray: white teeth thrown outward at her ends,
  // the leading end throwing hardest - she is making way, not parked
  for (const end of [0.155, 0.865]) {
    const ep = bossPoint(pb, disp, end, pb.waterFY - 0.015);
    const lead = (end < 0.5 && disp.vel < 0) || (end > 0.5 && disp.vel > 0);
    const n = lead ? 5 : 3;
    ctx.strokeStyle = 'rgba(214,234,252,' + (0.25 + speedK * 0.4).toFixed(3) + ')';
    ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const ph = t * 5 + i * 1.93 + (end < 0.5 ? 0 : 2.4);
      const len = (7 + 6 * Math.sin(ph)) * (0.5 + speedK);
      const dir = end < 0.5 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(ep.x, ep.y);
      ctx.lineTo(ep.x + dir * len, ep.y - len * 0.45 - (i % 3) * 2.5);
      ctx.stroke();
    }
  }
  ctx.restore();
  // the hunting lamp: her searchlight cone. Sweeping wide while she
  // cruises; the moment a volley charges (intent under 1.2 s) the
  // cone narrows, brightens and locks onto the skiff - the light
  // itself is the telegraph, before any dotted line is drawn.
  const lampPt = bossPoint(pb, disp, pb.lamp[0], pb.lamp[1]);
  const hunting = b.intentT !== undefined && b.intentT < 1.2 && b.intent === 'AIMED VOLLEY';
  let dirA;
  if (hunting && !g.ship.dead) dirA = Math.atan2(g.ship.y - lampPt.y, g.ship.x - lampPt.x);
  else dirA = Math.PI / 2 + Math.sin(disp.bt * 0.45) * 0.7;
  const coneLen = 370, half = hunting ? 0.10 : 0.17;
  const tipX = lampPt.x + Math.cos(dirA) * coneLen, tipY = lampPt.y + Math.sin(dirA) * coneLen;
  ctx.save();
  const cg = ctx.createLinearGradient(lampPt.x, lampPt.y, tipX, tipY);
  cg.addColorStop(0, 'rgba(' + pb.lampRGB + ',' + (hunting ? 0.30 : 0.17) + ')');
  cg.addColorStop(1, 'rgba(' + pb.lampRGB + ',0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(lampPt.x, lampPt.y);
  ctx.arc(lampPt.x, lampPt.y, coneLen, dirA - half, dirA + half);
  ctx.closePath(); ctx.fill();
  // where the beam lands, the water holds it: a struck pool at the tip
  const tg = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 54);
  tg.addColorStop(0, 'rgba(' + pb.lampRGB + ',' + (hunting ? 0.20 : 0.11) + ')');
  tg.addColorStop(1, 'rgba(' + pb.lampRGB + ',0)');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.ellipse(tipX, tipY, 54, 20, 0, 0, Math.PI * 2); ctx.fill();
  // the lamp itself, burning at its mast
  ctx.shadowColor = 'rgb(' + pb.lampRGB + ')'; ctx.shadowBlur = hunting ? 22 : 14;
  ctx.fillStyle = '#fff6da';
  ctx.beginPath(); ctx.arc(lampPt.x, lampPt.y, hunting ? 4.6 : 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the painted lanterns' halos (the Admiral's three): soft green
  // blooms riding the hull band's own roll, breathing on the boss
  // clock - her signature brightness, so she reads lit from within
  // her own painting instead of pasted over the board's light
  if (pb.halos) {
    ctx.save();
    for (let i = 0; i < pb.halos.length; i++) {
      const hp = bossPoint(pb, disp, pb.halos[i][0], pb.halos[i][1]);
      const hr = 30 + 5 * Math.sin(disp.bt * 2 + i * 2.1);
      const hg = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, hr);
      hg.addColorStop(0, 'rgba(' + pb.lampRGB + ',' + (0.20 + 0.06 * Math.sin(disp.bt * 2 + i * 2.1)).toFixed(3) + ')');
      hg.addColorStop(1, 'rgba(' + pb.lampRGB + ',0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(hp.x, hp.y, hr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // smoke (the Barge) or ghost-mist (the Admiral): Act II breathes
  // it, Act III pours it dark and doubled - deterministic puffs on a
  // fixed cycle, rising off the stack point as the hull rolls
  if (disp.act >= 2) {
    const sp = bossPoint(pb, disp, pb.stack[0], pb.stack[1]);
    const N = disp.act === 2 ? 7 : 11;
    const T = 3.6;
    ctx.save();
    for (let i = 0; i < N; i++) {
      const age = ((t + i * T / N) % T + T) % T;
      const k = age / T;
      const px = sp.x + Math.sin(age * 1.3 + i * 2.2) * 6 + age * 8;
      const py = sp.y - age * 40;
      const pr = 6 + age * 10;
      const a = (disp.act === 2 ? 0.26 : 0.36) * (1 - k);
      const gr = ctx.createRadialGradient(px, py, 0, px, py, pr);
      gr.addColorStop(0, 'rgba(' + pb.smokeRGB + ',' + a.toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(' + pb.smokeRGB + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // Act III fires: tongues of flame worrying the deck at her burn
  // points, flicker struck off the frame's own clock
  if (disp.act >= 3) {
    ctx.save();
    pb.fires.forEach(([fx, fy], fi) => {
      const fp = bossPoint(pb, disp, fx, fy);
      const fl = 0.75 + 0.25 * Math.sin(t * 11 + fi * 2.1);
      const gr = ctx.createRadialGradient(fp.x, fp.y, 0, fp.x, fp.y, 26 * fl);
      gr.addColorStop(0, 'rgba(' + pb.fireRGB + ',0.5)');
      gr.addColorStop(1, 'rgba(' + pb.fireRGB + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(fp.x, fp.y, 26 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,140,0.85)';
      for (let j = 0; j < 3; j++) {
        const h = (11 + 6 * Math.sin(t * 13 + fi * 3 + j * 1.7)) * fl;
        const bx = fp.x + (j - 1) * 6;
        ctx.beginPath();
        ctx.moveTo(bx - 3.4, fp.y + 3);
        ctx.lineTo(bx, fp.y - h);
        ctx.lineTo(bx + 3.4, fp.y + 3);
        ctx.closePath(); ctx.fill();
      }
    });
    ctx.restore();
  }
}

// The painted wreck's deck guns: brass-rimmed mounts standing at the
// sim's own volley origins on the hull, where the telegraphs aim
// from. As the intent timer runs down the lamp glow around them
// breathes - the same pulse the wreck card's INTENT line breathes
// with - and the instant a volley leaves, every muzzle flashes.
const VOLLEY_PERIOD = { DREADNOUGHT: 1.7, VOIDMOTHER: 2.3 };
function drawPaintedGuns(ctx, g) {
  const b = g.boss;
  const charging = b.intentT !== undefined && b.intentT < 0.6;
  const charge = charging ? 1 - b.intentT / 0.6 : 0;
  const breath = 0.7 + 0.3 * Math.sin(g.time * 10);
  const fired = b.volleyT > VOLLEY_PERIOD[b.kind] - 0.09;
  for (const tx of b.turretX) {
    const gp = bossGunPoint(g, tx);
    lightPool(ctx, gp.x, gp.y, 16);
    if (charge > 0) {
      const rad = 46;
      const gr = ctx.createRadialGradient(gp.x, gp.y, 0, gp.x, gp.y, rad);
      gr.addColorStop(0, 'rgba(255,176,46,' + (0.3 * charge * breath).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255,176,46,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(gp.x - rad, gp.y - rad, rad * 2, rad * 2);
    }
    // the turret itself TRACKS the skiff: mount, then a barrel swung
    // onto the keeper's bearing - and the frame a volley leaves, the
    // barrel kicks back against its mount in recoil
    const aim = Math.atan2(g.ship.y - gp.y, g.ship.x - gp.x);
    ctx.save();
    ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = charging ? 22 : 12;
    ctx.fillStyle = '#17100a';
    ctx.strokeStyle = '#ffcf7a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gp.x, gp.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.translate(gp.x, gp.y);
    ctx.rotate(aim - Math.PI / 2);
    if (fired) ctx.translate(0, -3.5);
    ctx.fillStyle = charging ? '#ffd23e' : '#ffb02e';
    ctx.fillRect(-2.5, 0, 5, 16);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(gp.x, gp.y, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (fired) {
      // the muzzle flash, frozen on the frame the volley is born -
      // at the swung barrel's own tip, teeth along its bearing
      const mx = gp.x + Math.cos(aim) * 19, my = gp.y + Math.sin(aim) * 19;
      ctx.save();
      ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(255,240,200,0.95)';
      ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (const da of [-0.5, -0.17, 0.17, 0.5]) {
        ctx.beginPath(); ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(aim + da) * 13, my + Math.sin(aim + da) * 13); ctx.stroke();
      }
      ctx.restore();
    }
  }
}

// A wake: cloud vapour trailing a hull that is making way through
// the Sea of Storms. Three banks astern, each fainter and wider,
// shimmering a little with the storm's own time - a moving thing on
// the cloud-sea must drag the cloud with it, or it reads as a sticker.
function wakeTrail(ctx, x, y, r, t, phase) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const wy = y - r * (1.1 + i * 0.62);
    const wr = r * (1.1 - i * 0.13) * (1 + 0.07 * Math.sin(t * 3 + phase + i * 1.3));
    const gr = ctx.createRadialGradient(x, wy, 0, x, wy, wr);
    gr.addColorStop(0, 'rgba(205,226,248,' + (0.13 - i * 0.035).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(205,226,248,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(x, wy, wr, wr * 0.46, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The radial burst, caught at full bloom: a glowing ring riding the
// burst's own bullets outward from the wreck. In live play the ring's
// radius is the burst's age at the storm's own bullet speed; on the
// cover the staged ring of shots sits exactly on it.
function drawBurstRing(ctx, g) {
  const b = g.boss;
  if (!b || b.radialT === undefined || b.radialT >= 4.19 || b.y < 140) return;
  if (b.kind !== 'VOIDMOTHER' && b.intent !== 'RADIAL BURST') return;
  const radius = 165 * (4.2 - b.radialT);
  if (radius <= 4 || radius > 430) return;
  const a = Math.max(0, 0.8 * (1 - radius / 430));
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,60,' + (a * 0.7).toFixed(3) + ')';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(b.x, b.y + 10, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,140,' + a.toFixed(3) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(b.x, b.y + 10, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawEntities(ctx, g) {
  for (const p of g.powerups) shadowOf(ctx, p.x, p.y, 13);
  for (const e of g.enemies) shadowOf(ctx, e.x, e.y, e.radius * ENEMY_SCALE);
  if (g.boss && !paintedBoss(g)) shadowOf(ctx, g.boss.x, g.boss.y, g.boss.radius * BOSS_SCALE);
  if (!g.ship.dead) shadowOf(ctx, g.ship.x, g.ship.y, SHIP.radius * SHIP_SCALE);
  for (const p of g.powerups) lightPool(ctx, p.x, p.y, 13);
  for (const e of g.enemies) lightPool(ctx, e.x, e.y, e.radius * ENEMY_SCALE);
  if (!g.ship.dead) lightPool(ctx, g.ship.x, g.ship.y, SHIP.radius * SHIP_SCALE);
  for (const e of g.enemies) {
    if (e.type !== 'JUGGERNAUT') wakeTrail(ctx, e.x, e.y, e.radius * ENEMY_SCALE, g.time, e.phase);
  }
  drawBossLife(ctx, g);
  drawBurstRing(ctx, g);
  drawTelegraphs(ctx, g);
  for (const p of g.powerups) drawPowerup(ctx, p, g.time);
  for (const e of g.enemies) {
    if (!drawPaintedEnemy(ctx, e, g.time, ENEMY_SCALE)) drawEnemy(ctx, e, g.time, ENEMY_SCALE);
  }
  if (g.boss) {
    const pb = paintedBoss(g);
    if (pb) drawPaintedGuns(ctx, g);
    else drawBoss(ctx, g.boss, g.time, BOSS_SCALE);
  }
  for (const b of g.eBullets) {
    ctx.save();
    ctx.shadowColor = '#ff5a2e'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff7847';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const b of g.pBullets) {
    ctx.save();
    ctx.shadowColor = b.color; ctx.shadowBlur = 10;
    ctx.fillStyle = b.color;
    const k = 1.55;
    ctx.fillRect(b.x - (b.r * k) / 2, b.y - b.r * 2.4 * k, b.r * k, b.r * 4 * k);
    ctx.restore();
  }
  const s = g.ship;
  if (!s.dead) {
    // the sky-skiff's wake: cloud churned up behind the stern - a
    // soft vapour tongue, not white water, since the sea is storm
    const base = SHIP.radius * SHIP_SCALE * 0.82;
    const flick = 15 + Math.sin(g.time * 40) * 6;
    ctx.fillStyle = 'rgba(208,230,250,0.5)';
    ctx.beginPath();
    ctx.moveTo(s.x - 13, s.y + base); ctx.lineTo(s.x, s.y + base + flick + 5); ctx.lineTo(s.x + 13, s.y + base);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(230,242,252,0.75)';
    ctx.beginPath();
    ctx.moveTo(s.x - 8, s.y + base); ctx.lineTo(s.x, s.y + base + flick); ctx.lineTo(s.x + 8, s.y + base);
    ctx.closePath(); ctx.fill();
    if (s.shieldT <= 0 || Math.floor(g.time * 10) % 2 === 0) {
      if (!drawPaintedSkiff(ctx, s.x, s.y, SHIP.radius, s.shield, s.tilt, SHIP_SCALE)) {
        drawSkiff(ctx, s.x, s.y, SHIP.radius, s.shield, s.tilt, SHIP_SCALE);
      }
    }
  }
  for (const p of g.parts) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (const f of g.floaters) {
    ctx.globalAlpha = 1 - f.t / 0.9;
    if (f.badge) {
      ctx.fillStyle = '#14100c';
      ctx.beginPath(); ctx.arc(f.x, f.y - 5, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.font = '900 15px ' + F; ctx.fillStyle = GOLD;
      ctx.fillText(f.text, f.x, f.y + 1);
    } else {
      ctx.font = (f.math ? '900 13.5px ' : '700 16px ') + F;
      ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(10,10,20,0.65)'; ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------------- HUD
function waveTotal(g) {
  return g.waveDef().groups.reduce((a, gr) => a + gr[1], 0) + (g.waveDef().boss ? 1 : 0);
}

function drawHud(ctx, g, hiScore) {
  // LIVES card, top-left over the board rim
  card(ctx, ARENA_X, 10, 196, 54);
  txt(ctx, 'LIVES', ARENA_X + 14, 45, 16, INK, 900);
  for (let i = 0; i < Math.max(0, Math.min(6, g.lives)); i++) {
    drawSkiff(ctx, ARENA_X + 78 + i * 19, 38, 8, false, 0);
  }
  if (g.lives > 6) txt(ctx, '+' + (g.lives - 6), ARENA_X + 78 + 6 * 19 + 2, 45, 14, INK, 900);
  // SCORE card, centre
  card(ctx, 302, 6, 300, 68, CREAM_HI);
  txt(ctx, 'S C O R E', 452, 24, 11, LABEL, 900, 'center');
  txt(ctx, String(g.score).padStart(7, '0'), 452, 52, 29, INK, 900, 'center');
  txt(ctx, 'BEST ' + fmt(Math.max(hiScore, g.score)), 452, 68, 11, GOLD_DARK, 900, 'center');
  // combo pill under the score card
  const comboTxt = g.combo >= SCORE.comboMax
    ? 'COMBO x' + g.combo + ' - MAX CHAIN'
    : 'COMBO x' + g.combo + (g.combo > 1 ? ' - NEXT x' + (g.combo + 1) + ' IN ' + (3 - (g.stats.kills % 3)) + ' KILLS' : ' - CHAIN KILLS TO RAISE IT');
  ctx.font = '900 14px ' + F;
  const pw = ctx.measureText(comboTxt).width + 30;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = TEAL; rr(ctx, 452 - pw / 2, 82, pw, 26, 13); ctx.fill();
  ctx.restore();
  txt(ctx, comboTxt, 452, 100, 14, '#ffffff', 900, 'center');
  // RANK BLEED: the combo is a rank the storm takes back - the sim's
  // own combo clock (2.5 s, fed by every break and shave) drawn as a
  // draining bar under the pill, teal while it is fed, red as it
  // bleeds out. Play safe and it empties: the rank is use-it-or-lose-it.
  if (g.combo > 1) {
    const f = Math.max(0, Math.min(1, g.comboTimer / SCORE.comboWindowSec));
    ctx.fillStyle = 'rgba(20,16,12,0.55)'; rr(ctx, 452 - pw / 2, 111, pw, 4.5, 2.25); ctx.fill();
    if (f > 0) {
      ctx.fillStyle = f < 0.3 ? RED : TEAL_BRIGHT;
      rr(ctx, 452 - pw / 2, 111, pw * f, 4.5, 2.25); ctx.fill();
    }
  }
  // WAVE card, top-right over the panel
  card(ctx, PANEL_X, 10, PANEL_W, 54);
  txt(ctx, 'WAVE ' + g.waveNumber() + ' / ' + TOTAL_WAVES, PANEL_X + 14, 34, 20, INK, 900);
  txt(ctx, g.waveDef().name, PANEL_X + PANEL_W - 14, 34, 13, TEAL, 900, 'right');
  const frac = Math.max(0, Math.min(1, 1 - g.enemiesLeft() / Math.max(1, waveTotal(g))));
  ctx.fillStyle = '#dccda6'; rr(ctx, PANEL_X + 14, 44, PANEL_W - 28, 7, 3.5); ctx.fill();
  ctx.fillStyle = TEAL; if (frac > 0) { rr(ctx, PANEL_X + 14, 44, (PANEL_W - 28) * frac, 7, 3.5); ctx.fill(); }
  // bottom-left chips on the board: credits + live weapon
  card(ctx, ARENA_X + 12, VIEW_H - 46, 118, 32, CREAM, 8);
  txt(ctx, 'CREDITS ' + g.credits, ARENA_X + 24, VIEW_H - 25, 14, INK, 900);
  card(ctx, ARENA_X + 140, VIEW_H - 46, 252, 32, CREAM, 8);
  txt(ctx, WEAPONS[g.weapon].name, ARENA_X + 152, VIEW_H - 25, 14, WEAPON_INK[g.weapon], 900);
  if (g.weaponT > 0) txt(ctx, Math.ceil(g.weaponT) + 's', ARENA_X + 380, VIEW_H - 25, 14, INK, 900, 'right');
  if (g.rapidT > 0) txt(ctx, 'LAMP OIL ' + Math.ceil(g.rapidT) + 's', ARENA_X + 404, VIEW_H - 25, 14, TEAL, 900);
}

function drawFeed(ctx, g) {
  const e = g.scoreFeed[g.scoreFeed.length - 1];
  if (!e) return;
  const age = g.time - e.born;
  if (age < 0 || age > 1.6) return;
  const cx = ARENA_X + ARENA_W / 2;
  ctx.save();
  ctx.globalAlpha = age > 1.2 ? Math.max(0, 1 - (age - 1.2) / 0.4) : 1;
  if (e.head) head(ctx, e.head, cx, 152, 30, e.color || YELLOW);
  if (e.math) {
    ctx.font = '900 22px ' + F; ctx.textAlign = 'center';
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.strokeText(e.math, cx, e.head ? 182 : 152);
    ctx.fillStyle = '#ffffff'; ctx.fillText(e.math, cx, e.head ? 182 : 152);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function nearestThreat(g) {
  if (g.mode !== 'play' || g.ship.dead) return null;
  const s = g.ship;
  let best = null;
  const consider = (name, what, eta) => { if (eta >= 0 && (!best || eta < best.eta)) best = { name, what, eta }; };
  if (g.boss) consider(g.boss.def.name, g.boss.intent || 'AIMED VOLLEY', g.boss.intentT !== undefined ? g.boss.intentT : 9);
  for (const e of g.enemies) {
    const d = Math.hypot(e.x - s.x, e.y - s.y);
    if ((e.type === 'GUNNER' || e.type === 'JUGGERNAUT') && e.y < s.y - 40) consider(e.def.name, 'FIRES', e.fireT);
    if (e.type === 'DIVER' && e.state === 'dive') consider('SMUGGLER SKIFF', 'CHARGING', 0.1);
    else if (e.type === 'DIVER' && e.state === 'fight' && Math.abs(e.x - s.x) < 30 && e.y < s.y - 120) consider('SMUGGLER SKIFF', 'LOCKS ON', 0.6);
    if (d < 300) consider(e.def.name, 'RUNS YOU DOWN', d / (e.def.speed + 130));
  }
  return best && best.eta <= 2.5 ? best : null;
}

function drawThreat(ctx, g) {
  const t = nearestThreat(g);
  if (!t) return;
  const label = t.eta < 0.25
    ? 'NEAREST: ' + t.name + ' - ' + t.what + ' NOW'
    : 'NEAREST: ' + t.name + ' - ' + t.what + ' IN ' + t.eta.toFixed(1) + ' S';
  ctx.font = '900 14px ' + F;
  const w = ctx.measureText(label).width + 26;
  ctx.save();
  if (t.eta < 0.5) ctx.globalAlpha = 0.82 + 0.18 * Math.sin(g.time * 18);
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = RED; rr(ctx, ARENA_R - 12 - w, VIEW_H - 46, w, 32, 8); ctx.fill();
  ctx.restore();
  txt(ctx, label, ARENA_R - 12 - w + 13, VIEW_H - 25, 14, '#ffffff', 900);
}

// ------------------------------------------------------------- panel column
function cardTitle(ctx, x, y, w, title, color = INK) {
  txt(ctx, title, x + 14, y + 25, 15, color, 900);
  ctx.fillStyle = TEAL; ctx.fillRect(x + 14, y + 31, w - 28, 3);
}
function row(ctx, x, w, y, label, value, valueColor = INK, labelColor = LABEL) {
  txt(ctx, label, x + 14, y, 14, labelColor, 700);
  txt(ctx, value, x + w - 14, y, 15, valueColor, 900, 'right');
}

function drawPanelColumn(ctx, g) {
  const x = PANEL_X, w = PANEL_W;
  // MISSION
  card(ctx, x, 76, w, 102);
  cardTitle(ctx, x, 76, w, 'MISSION');
  const endY = wrap(ctx, 'HOLD THE SKY-HARBOUR ALL NIGHT', x + 14, 76 + 56, w - 28, 15, 18, INK, 700);
  txt(ctx, 'GREAT WRECKS AT WAVE 5 AND WAVE 10', x + 14, endY + 20, 13, LABEL, 700);
  const ms = medalSummary(g.medals);
  txt(ctx, 'MEDALS ' + ms.total + ' OF ' + MEDALS.length + '  ·  B ' + ms.bronze + ' · S ' + ms.silver + ' · G ' + ms.gold, x + 14, endY + 40, 13, GOLD_DARK, 900);
  // MANIFEST
  const my = 188;
  card(ctx, x, my, w, 190);
  cardTitle(ctx, x, my, w, 'WAVE ' + g.waveNumber() + ' MANIFEST');
  let yy = my + 58;
  const tally = {};
  for (const [type, count] of g.waveDef().groups) tally[type] = (tally[type] || 0) + count;
  for (const [type, count] of Object.entries(tally)) {
    ctx.fillStyle = ENEMIES[type].color;
    rr(ctx, x + 14, yy - 10, 10, 10, 2); ctx.fill();
    txt(ctx, ENEMIES[type].name + ' x' + count, x + 32, yy, 14, LABEL, 700);
    txt(ctx, ENEMIES[type].points + ' PTS', x + w - 14, yy, 15, INK, 900, 'right');
    yy += 22;
  }
  if (g.waveDef().boss) {
    txt(ctx, 'WRECK', x + 14, yy, 14, RED_DARK, 900);
    txt(ctx, g.boss ? g.boss.def.name : '', x + w - 14, yy, 15, RED_DARK, 900, 'right');
    yy += 22;
  }
  row(ctx, x, w, yy + 4, 'FOES LEFT', String(g.enemiesLeft()));
  row(ctx, x, w, yy + 27, 'WAVE BONUS', (SCORE.waveClearPerWave * g.waveNumber()) + ' PTS', GREEN_DARK);
  // BOSS or WEAPONS
  const by = 388;
  if (g.boss) {
    card(ctx, x, by, w, 172);
    cardTitle(ctx, x, by, w, 'WRECK: ' + g.boss.def.name, RED_DARK);
    const frac = Math.max(0, g.boss.hp / g.boss.maxHp);
    const act = bossAct(frac);
    ctx.fillStyle = '#e0d0a8'; rr(ctx, x + 14, by + 42, w - 28, 14, 4); ctx.fill();
    ctx.fillStyle = RED; if (frac > 0) { rr(ctx, x + 14, by + 42, (w - 28) * frac, 14, 4); ctx.fill(); }
    txt(ctx, 'HULL ' + Math.max(0, g.boss.hp) + ' / ' + g.boss.maxHp, x + 14, by + 78, 15, INK, 900);
    txt(ctx, 'ACT ' + ['I', 'II', 'III'][act - 1] + ' · ' + PAINTED_BOSS[g.boss.kind].actNames[act - 1], x + w - 14, by + 78, 13, RED_DARK, 900, 'right');
    // as the volley charges, the INTENT line breathes on the same
    // pulse as the lamp glow around the painted deck guns
    ctx.save();
    if (g.boss.intentT !== undefined && g.boss.intentT < 0.6) {
      ctx.globalAlpha = 0.72 + 0.28 * Math.sin(g.time * 10);
    }
    txt(ctx, 'INTENT: ' + g.boss.intent + ' ' + (g.boss.intentT !== undefined ? g.boss.intentT.toFixed(1) + 's' : ''), x + 14, by + 102, 15, RED_DARK, 900);
    ctx.restore();
    // THE PARTS LEDGER: the wreck as a machine of named parts, each
    // with its live state - the guns track, charge and fire on the
    // sim's own timers, the lamp mast sweeps or hunts.
    const b = g.boss;
    const fired = b.volleyT > VOLLEY_PERIOD[b.kind] - 0.09;
    const gunState = fired ? 'FIRED' : (b.intentT !== undefined && b.intentT < 0.6 && b.intent === 'AIMED VOLLEY') ? 'CHARGING' : 'TRACKING';
    const gunNames = b.kind === 'DREADNOUGHT' ? ['BOW GUN', 'STERN GUN'] : ['BOW GUN', 'FORE GUN', 'AFT GUN', 'STERN GUN'];
    const parts = gunNames.map((n) => [n, gunState]);
    parts.push([b.kind === 'DREADNOUGHT' ? 'LAMP MAST' : 'LANTERN MAST', (b.intentT !== undefined && b.intentT < 1.2 && b.intent === 'AIMED VOLLEY') ? 'HUNTING' : 'SWEEPING']);
    if (b.kind === 'DREADNOUGHT') parts.push(['TOW CHAIN', 'DRAGGING']);
    const stateColor = { TRACKING: LABEL, CHARGING: RED, FIRED: GOLD_DARK, HUNTING: RED, SWEEPING: TEAL, DRAGGING: LABEL };
    parts.forEach(([name, state], i) => {
      const px = x + 14 + (i % 2) * 168, py = by + 124 + Math.floor(i / 2) * 16;
      txt(ctx, name, px, py, 11.5, INK, 900);
      const nw = ctx.measureText(name).width;
      txt(ctx, '· ' + state, px + nw + 5, py, 11.5, stateColor[state], 700);
    });
  } else {
    card(ctx, x, by, w, 172);
    cardTitle(ctx, x, by, w, 'WEAPON SYSTEMS');
    let wy = by + 58;
    for (const key of WEAPON_ORDER) {
      const wpn = WEAPONS[key];
      const active = g.weapon === key;
      if (active) { ctx.fillStyle = 'rgba(13,138,125,0.14)'; rr(ctx, x + 8, wy - 16, w - 16, 24, 5); ctx.fill(); }
      ctx.fillStyle = WEAPON_INK[key]; ctx.fillRect(x + 14, wy - 11, 4, 13);
      txt(ctx, wpn.name, x + 26, wy, 14, active ? INK : LABEL, active ? 900 : 700);
      txt(ctx, 'DMG ' + wpn.dmg + ' · ' + wpn.rate + '/s', x + w - 14, wy, 14, active ? INK : LABEL, 900, 'right');
      wy += 26;
    }
    if (g.weaponT > 0) {
      ctx.fillStyle = '#e0d0a8'; rr(ctx, x + 14, wy + 2, w - 28, 8, 4); ctx.fill();
      ctx.fillStyle = WEAPON_INK[g.weapon]; rr(ctx, x + 14, wy + 2, (w - 28) * (g.weaponT / 20), 8, 4); ctx.fill();
    }
    txt(ctx, 'SHAVE A STORM SHOT: +' + SCORE.grazePoints + ' PTS · COMBO TO x' + SCORE.comboMax, x + 14, by + 158, 12.5, LABEL, 700);
  }
  // RUN RECORD
  const ry = 570;
  card(ctx, x, ry, w, VIEW_H - ry - 6);
  cardTitle(ctx, x, ry, w, 'RUN RECORD');
  let ryy = ry + 58;
  row(ctx, x, w, ryy, 'BREAKS', String(g.stats.kills)); ryy += 24;
  row(ctx, x, w, ryy, 'ACCURACY', g.stats.shots ? Math.min(100, Math.round((g.stats.hits / g.stats.shots) * 100)) + '%' : '-'); ryy += 24;
  row(ctx, x, w, ryy, 'CLOSE SHAVES', String(g.stats.grazes), TEAL); ryy += 24;
  row(ctx, x, w, ryy, 'BEST COMBO', 'x' + g.bestCombo, GOLD_DARK); ryy += 24;
  row(ctx, x, w, ryy, 'WAVES WEATHERED', g.stats.wavesCleared + ' / ' + TOTAL_WAVES, GREEN_DARK); ryy += 24;
  row(ctx, x, w, ryy, 'MEDALS', ms.total + ' / ' + MEDALS.length, GOLD_DARK);
  // the house rule, printed where the record is kept: this harbour's
  // whole economy is the near miss - courage is the score engine
  ctx.strokeStyle = 'rgba(29,21,8,0.3)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 14, ry + 192); ctx.lineTo(x + w - 14, ry + 192); ctx.stroke();
  txt(ctx, 'THE HARBOUR PAYS FOR ALMOST', x + 14, ry + 212, 12.5, TEAL, 900);
  txt(ctx, '+' + SCORE.grazePoints + ' A SHAVE', x + w - 14, ry + 212, 12.5, GOLD_DARK, 900, 'right');
}

function drawWaveBanner(ctx, g) {
  const cx = ARENA_X + ARENA_W / 2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, g.bannerT);
  card(ctx, ARENA_X + 150, 262, ARENA_W - 300, 108);
  head(ctx, 'WAVE ' + g.waveNumber(), cx, 318, 42, INK);
  txt(ctx, g.waveDef().name, cx, 348, 19, TEAL, 900, 'center');
  ctx.restore();
}

function drawCenterNote(ctx, g) {
  const cx = ARENA_X + ARENA_W / 2;
  card(ctx, ARENA_X + 190, 296, ARENA_W - 380, 96);
  head(ctx, 'WAVE CLEAR', cx, 344, 36, GREEN_DARK);
  txt(ctx, 'NEXT WAVE ROLLING IN', cx, 370, 15, LABEL, 900, 'center');
}

// ------------------------------------------------- the CATALOGUE (menu)
function drawCatalogue(ctx, g, hiScore) {
  // the title strip stands over the painted quay: the frame's top
  // third is the harbour itself, lamplit and raining, with only the
  // game's name, its promise and the coin line laid over the paint.
  // Every document hangs below it, slimmer than it was.
  head(ctx, 'LAST LIGHT HARBOUR', 30, 62, 52, YELLOW, 'left');
  txt(ctx, 'THE SEA ROSE INTO THE SKY - SKY-SKIFFS SAIL THE STORM, AND LAMPS ARE HOW YOU SEE', 32, 90, 15, TEAL_BRIGHT, 900);
  card(ctx, 1032, 22, 218, 46, CREAM_HI);
  txt(ctx, 'BEST ' + fmt(Math.max(hiScore, g.score)), 1141, 52, 19, INK, 900, 'center');
  if (Math.floor(g.time * 1.6) % 2 === 0) head(ctx, 'PRESS ENTER OR TAP TO INSERT COIN', 640, 140, 19, GOLD);
  // THE IDENTITY: this harbour's whole economy is the near miss.
  // Distance is not safety - it is a wasted shot; the score rule and
  // the survival rule pull the same way, toward the storm's teeth.
  head(ctx, 'THE HARBOUR PAYS FOR ALMOST', 640, 202, 30, GOLD);
  txt(ctx, 'DISTANCE IS NOT SAFETY - IT IS A WASTED SHOT · EVERY CLOSE SHAVE BANKS +' + SCORE.grazePoints, 640, 228, 13, CREAM_HI, 900, 'center');
  txt(ctx, TOTAL_WAVES + ' NAMED WATCHES · ' + ENEMY_ORDER.length + ' FOE KINDS · ' + Object.keys(BOSSES).length + ' GREAT WRECKS · ' + WEAPON_ORDER.length + ' WEAPONS · ' + Object.keys(POWERUPS).length + ' SALVAGE KINDS · ' + MEDALS.length + ' MEDALS', 640, 252, 12.5, TEAL_BRIGHT, 900, 'center');
  // stat tiles: black slabs, gold numerals
  const tiles = [
    [TOTAL_WAVES, 'WAVES'], [TOTAL_ENEMIES, 'FOES AFLOAT'], [ENEMY_ORDER.length, 'FOE TYPES'],
    [WEAPON_ORDER.length, 'WEAPONS'], [Object.keys(POWERUPS).length, 'SALVAGE'],
    [Object.keys(BOSSES).length, 'GREAT WRECKS'], [MEDALS.length, 'MEDALS'],
  ];
  const tw = (VIEW_W - 56 - 6 * 8) / 7;
  tiles.forEach(([v, label], i) => {
    const x = 28 + i * (tw + 8);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#14100c'; rr(ctx, x, 274, tw, 48, 8); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; rr(ctx, x, 274, tw, 48, 8); ctx.stroke();
    txt(ctx, String(v), x + tw / 2, 307, 25, GOLD, 900, 'center');
    txt(ctx, label, x + tw / 2, 318, 10.5, CREAM, 700, 'center');
  });
  // campaign strip: the ten waves as chips
  const cw = (VIEW_W - 56 - 9 * 6) / 10;
  WAVES.forEach((wv, i) => {
    const x = 28 + i * (cw + 6);
    ctx.fillStyle = wv.boss ? '#4a2a14' : '#17333c';
    rr(ctx, x, 330, cw, 26, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(248,236,212,0.3)'; ctx.lineWidth = 1; rr(ctx, x, 330, cw, 26, 6); ctx.stroke();
    const chipName = (i + 1) + ' ' + wv.name;
    ctx.font = '700 10px ' + F;
    const chipPx = Math.min(10, 10 * (cw - 10) / Math.max(1, ctx.measureText(chipName).width));
    txt(ctx, chipName, x + cw / 2, 348, chipPx, wv.boss ? '#ffb27a' : CREAM, 700, 'center');
  });
  // foe cards - the cast in paint now, where a painting of them exists
  const ew = (VIEW_W - 56 - 5 * 10) / 6;
  ENEMY_ORDER.forEach((key, i) => {
    const e = ENEMIES[key];
    const x = 28 + i * (ew + 10), y = 362, h = 184;
    card(ctx, x, y, ew, h);
    const foe = { type: key, def: e, x: x + ew / 2, y: y + 48, hp: e.hp, radius: 29, t: 0, phase: 0 };
    if (!drawPaintedEnemy(ctx, foe, 0, 1)) drawEnemy(ctx, foe, 0);
    drawGlyph(ctx, key, x + ew - 44, y + 14);
    txt(ctx, e.name, x + ew / 2, y + 104, 16.5, INK, 900, 'center');
    txt(ctx, e.points + ' PTS', x + ew / 2, y + 123, 14, GOLD_DARK, 900, 'center');
    txt(ctx, e.desc.toUpperCase(), x + ew / 2, y + 139, 10.5, LABEL, 700, 'center');
    wrap(ctx, 'BEAT IT: ' + BEAT_IT[key], x + 10, y + 158, ew - 20, 11.5, 12.5, TEAL, 700, 'center');
  });
  // weapon + salvage cards
  const aw = (VIEW_W - 56 - 7 * 9) / 8, ay = 554, ah = 92;
  WEAPON_ORDER.forEach((key, i) => {
    const wpn = WEAPONS[key];
    const x = 28 + i * (aw + 9);
    card(ctx, x, ay, aw, ah);
    ctx.fillStyle = wpn.color; rr(ctx, x + 2, ay + 2, aw - 4, 7, 3); ctx.fill();
    txt(ctx, wpn.name, x + aw / 2, ay + 29, 13, INK, 900, 'center');
    txt(ctx, 'DMG ' + wpn.dmg + ' · ' + wpn.rate + '/s · PIERCE ' + wpn.pierce, x + aw / 2, ay + 47, 11, LABEL, 700, 'center');
    wrap(ctx, WEAPON_TIP[key], x + 8, ay + 65, aw - 16, 11, 12, TEAL, 700, 'center');
  });
  Object.keys(POWERUPS).forEach((key, i) => {
    const p = POWERUPS[key];
    const x = 28 + (3 + i) * (aw + 9);
    card(ctx, x, ay, aw, ah);
    drawPowerup(ctx, { kind: key, def: p, x: x + aw / 2, y: ay + 24, vy: 0, t: 0 }, 0);
    txt(ctx, p.name, x + aw / 2, ay + 50, 13, INK, 900, 'center');
    wrap(ctx, p.desc.toUpperCase(), x + 8, ay + 68, aw - 16, 11, 12, TEAL, 700, 'center');
  });
  // the service board
  const my = 654, mh = 122;
  card(ctx, 28, my, VIEW_W - 56, mh);
  txt(ctx, 'THE SERVICE BOARD - ' + MEDALS.length + ' MEDALS, EVERY ONE EARNED INSIDE A SINGLE NIGHT', 42, my + 24, 15, INK, 900);
  let lx = 830;
  for (const tier of ['bronze', 'silver', 'gold']) {
    ctx.fillStyle = MEDAL_TIERS[tier].color;
    ctx.beginPath(); ctx.arc(lx, my + 17, 6, 0, Math.PI * 2); ctx.fill();
    txt(ctx, MEDAL_TIERS[tier].name, lx + 11, my + 22, 12, LABEL, 900);
    lx += 108;
  }
  MEDALS.forEach((m, i) => {
    const col = Math.floor(i / 8), rowI = i % 8;
    const x = 42 + col * 402, y = my + 40 + rowI * 11.3;
    ctx.fillStyle = MEDAL_TIERS[m.tier].color;
    ctx.beginPath(); ctx.arc(x + 4, y - 3.5, 4.5, 0, Math.PI * 2); ctx.fill();
    txt(ctx, (i + 1) + ' ' + m.name, x + 16, y, 11, INK, 900);
    const nw = ctx.measureText((i + 1) + ' ' + m.name).width;
    txt(ctx, '- ' + m.desc, x + 22 + nw, y, 10.5, LABEL, 700);
  });
  // controls strip along the frame's foot
  txt(ctx, 'MOVE - ARROWS / WASD / MOUSE / DRAG      FIRE - SPACE / CLICK / TOUCH      P PAUSE · M SOUND', 640, 790, 13.5, CREAM, 700, 'center');
}

// dotted movement-pattern glyphs for the catalogue cards
function drawGlyph(ctx, key, x, y) {
  ctx.save();
  ctx.fillStyle = RED;
  const dot = (dx, dy, r = 2.2) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); };
  if (key === 'DRIFTER') for (let i = 0; i < 5; i++) dot(i * 7, Math.sin(i * 1.2) * 5 + 8);
  if (key === 'WEAVER') for (let i = 0; i < 5; i++) dot(i * 7, Math.sin(i * 1.6) * 8 + 8);
  if (key === 'DIVER') { for (let i = 0; i < 4; i++) dot(i * 6, i * 6); dot(24, 24, 3.2); }
  if (key === 'GUNNER') { for (let i = 0; i < 4; i++) dot(i * 8, 8); ctx.strokeStyle = RED; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + 30, y + 8, 5, 0, Math.PI * 2); ctx.stroke(); }
  if (key === 'CARRIER') { dot(0, 8); dot(9, 8); dot(18, 3); dot(18, 14); dot(27, 3); dot(27, 14); }
  if (key === 'JUGGERNAUT') for (let i = 0; i < 4; i++) dot(i * 9, 8, 3.4);
  ctx.restore();
}

// ------------------------------------------------------------- end screen
function drawEndScreen(ctx, g, hiScore, history) {
  const win = g.mode === 'win';
  const grade = gradeFor(g.score);
  const newBest = hiScore > 0 && g.score > hiScore;
  head(ctx, win ? 'THE LAMPS HELD' : 'GAME OVER', 40, 94, 58, win ? GREEN : '#ffe9a8', 'left');
  // grade medallion
  txt(ctx, 'GRADE', 1172, 26, 13, CREAM, 900, 'center');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(1172, 82, 45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1172, 82, 45, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(29,21,8,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1172, 82, 36, 0, Math.PI * 2); ctx.stroke();
  txt(ctx, grade, 1172, 100, 50, INK, 900, 'center');
  if (newBest) txt(ctx, 'NEW BEST!', 1172, 152, 16, CYAN, 900, 'center');
  // the story of the night's end
  const story = win
    ? 'ALL 10 WAVES WEATHERED - THE DROWNED ADMIRAL FALLS - EVERY LAMP STILL LIT'
    : (g.deathCause || 'SKIFF LOST') + ' · WAVE ' + g.waveNumber() + ' · ' + g.deathMargin + ' WRECKS FROM CLEAR';
  txt(ctx, story, 42, 134, 19, YELLOW, 900);
  // campaign progress strip
  WAVES.forEach((wv, i) => {
    const x = 62 + i * 129, y = 172;
    const cleared = win || i + 1 <= g.stats.wavesCleared;
    const diedHere = !win && i + 1 === g.waveNumber();
    ctx.fillStyle = cleared ? GOLD : diedHere ? RED : '#3a2c1e';
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(248,236,212,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    txt(ctx, String(i + 1), x, y + 4.5, 12, cleared || diedHere ? INK : '#8d7a5f', 900, 'center');
    if (i < 9) { ctx.strokeStyle = 'rgba(248,236,212,0.25)'; ctx.beginPath(); ctx.moveTo(x + 15, y); ctx.lineTo(x + 114, y); ctx.stroke(); }
    txt(ctx, wv.name, x, y + 30, 9.5, cleared ? CREAM : '#8d7a5f', 700, 'center');
  });
  drawSourcePanel(ctx, g);
  drawMomentPanel(ctx, g, win);
  drawBestPanel(ctx, g, hiScore, history, grade);
  // medals row
  const ms = medalSummary(g.medals);
  MEDALS.forEach((m, i) => {
    const x = 48 + i * 33, y = 640;
    const earned = g.medals.has(m.id);
    ctx.fillStyle = earned ? MEDAL_TIERS[m.tier].color : '#2e2118';
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = earned ? INK : 'rgba(248,236,212,0.25)'; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, String(i + 1), x, y + 4.5, 12, earned ? INK : '#7d6a52', 900, 'center');
  });
  head(ctx, 'MEDALS ' + ms.total + ' OF ' + MEDALS.length, 872, 636, 23, GOLD, 'left');
  txt(ctx, 'BRONZE ' + ms.bronze + ' · SILVER ' + ms.silver + ' · GOLD ' + ms.gold, 872, 662, 14, CREAM, 700);
  // buttons
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = YELLOW; rr(ctx, 300, 692, 400, 52, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; rr(ctx, 300, 692, 400, 52, 10); ctx.stroke();
  txt(ctx, 'PRESS ENTER - INSTANT RESTART', 500, 726, 18, INK, 900, 'center');
  card(ctx, 716, 692, 230, 52, CREAM, 10);
  txt(ctx, 'MENU [ESC]', 831, 726, 18, INK, 900, 'center');
}

function sourceDetail(g, key) {
  if (key === 'PULSE' || key === 'SPREAD' || key === 'LANCE') return (g.mstats.killsByWeapon[key] || 0) + ' BREAKS';
  if (key === 'BOSS') return g.mstats.bossHits + ' HULL HITS';
  if (key === 'GRAZE') return g.stats.grazes + ' CLOSE SHAVES';
  if (key === 'WAVE') return g.stats.wavesCleared + ' WAVES';
  return g.mstats.powerups + ' HAULED';
}

function drawSourcePanel(ctx, g) {
  const x = 36, y = 214, w = 472, h = 392;
  card(ctx, x, y, w, h);
  txt(ctx, 'THE HARBOUR LEDGER', x + 16, y + 32, 17, INK, 900);
  const acc = g.stats.shots ? Math.min(100, Math.round((g.stats.hits / g.stats.shots) * 100)) : 0;
  txt(ctx, g.stats.kills + ' BREAKS · BEST COMBO x' + g.bestCombo + ' · ' + g.stats.grazes + ' CLOSE SHAVES +' + fmt(g.scoreBy.GRAZE) + ' · ' + acc + '% ACCURACY', x + 16, y + 54, 12.5, TEAL, 900);
  // stacked bar of the ledger
  const total = Math.max(1, g.score);
  let bx = x + 16;
  ctx.fillStyle = '#e0d0a8'; rr(ctx, bx, y + 66, w - 32, 14, 4); ctx.fill();
  for (const [key, , color] of SOURCE_STYLE) {
    const seg = (g.scoreBy[key] / total) * (w - 32);
    if (seg > 0.5) { ctx.fillStyle = color; ctx.fillRect(bx, y + 66, seg, 14); bx += seg; }
  }
  let yy = y + 112;
  for (const [key, name, color] of SOURCE_STYLE) {
    // the near-miss economy is a first-class line of this ledger:
    // the CLOSE SHAVES row sits on its own lit band, named in full
    if (key === 'GRAZE') {
      ctx.fillStyle = 'rgba(13,138,125,0.16)'; rr(ctx, x + 10, yy - 16, w - 20, 24, 5); ctx.fill();
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.4; rr(ctx, x + 10, yy - 16, w - 20, 24, 5); ctx.stroke();
    }
    ctx.fillStyle = color; rr(ctx, x + 16, yy - 11, 10, 10, 2); ctx.fill();
    txt(ctx, key === 'GRAZE' ? 'CLOSE SHAVES - THE NEAR-MISS ECONOMY' : name, x + 34, yy, key === 'GRAZE' ? 12.5 : 14.5, INK, 900);
    if (key !== 'GRAZE') txt(ctx, sourceDetail(g, key), x + 218, yy, 12, LABEL, 700);
    txt(ctx, fmt(g.scoreBy[key]), x + w - 16, yy, 16, INK, 900, 'right');
    yy += 29;
  }
  ctx.strokeStyle = 'rgba(29,21,8,0.3)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 16, yy + 4); ctx.lineTo(x + w - 16, yy + 4); ctx.stroke();
  txt(ctx, 'FINAL SCORE', x + 16, yy + 38, 17, INK, 900);
  txt(ctx, fmt(g.score), x + w - 16, yy + 40, 29, RED_DARK, 900, 'right');
  const best = g.waveScores.reduce((a, ws) => (ws.pts > (a ? a.pts : -1) ? ws : a), null);
  if (best) txt(ctx, 'BEST WAVE ' + best.wave + ' · ' + fmt(best.pts) + ' BOOKED IN IT', x + 16, yy + 64, 12.5, TEAL, 900);
}

function drawMomentPanel(ctx, g, win) {
  const x = 524, y = 214, w = 336, h = 392;
  card(ctx, x, y, w, h);
  txt(ctx, 'THE LAST MOMENT - WAVE ' + g.waveNumber(), x + 16, y + 32, 15.5, INK, 900);
  const mx = x + 16, my = y + 46, mw = w - 32, mh = 176;
  ctx.fillStyle = '#132c47'; rr(ctx, mx, my, mw, mh, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(29,21,8,0.6)'; ctx.lineWidth = 2; rr(ctx, mx, my, mw, mh, 6); ctx.stroke();
  const lm = g.lastMoment;
  if (lm) {
    const sx = (px) => mx + ((px - ARENA_X) / ARENA_W) * mw;
    const sy = (py) => my + ((py - HUD_H) / (VIEW_H - HUD_H)) * mh;
    for (const b of lm.eBullets) {
      ctx.fillStyle = '#ff7847';
      ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // the burst the skiff went down in: a struck bloom of light and
    // sparks at her last position, so the inset replays the moment
    // as a scene - she did not fade, she was hit
    const bx = sx(lm.ship.x), by = sy(lm.ship.y);
    const bg = ctx.createRadialGradient(bx, by, 0, bx, by, 34);
    bg.addColorStop(0, 'rgba(255,214,140,0.55)');
    bg.addColorStop(0.4, 'rgba(255,140,60,0.28)');
    bg.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(bx, by, 34, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,224,160,0.9)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35;
      const r0 = 8, r1 = 15 + (i % 3) * 6;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0);
      ctx.lineTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 1.1;
      ctx.beginPath(); ctx.arc(bx + Math.cos(a) * (13 + (i % 2) * 7), by + Math.sin(a) * (13 + (i % 2) * 7), 1.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    for (const e of lm.enemies) {
      const def = ENEMIES[e.type];
      drawEnemy(ctx, { type: e.type, def, x: sx(e.x), y: sy(e.y), hp: def.hp, radius: def.radius * 0.38, t: 0, phase: 0 }, 0);
    }
    if (lm.boss) {
      ctx.fillStyle = BOSSES[lm.boss.kind].color;
      rr(ctx, sx(lm.boss.x) - 26, sy(lm.boss.y) - 12, 52, 24, 6); ctx.fill();
      txt(ctx, BOSSES[lm.boss.kind].name, sx(lm.boss.x), sy(lm.boss.y) + 26, 9, '#ffffff', 900, 'center');
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sx(lm.ship.x), sy(lm.ship.y), 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = RED;
    ctx.beginPath(); ctx.arc(sx(lm.ship.x), sy(lm.ship.y), 18, 0, Math.PI * 2); ctx.stroke();
    drawSkiff(ctx, sx(lm.ship.x), sy(lm.ship.y), 9, false, 0);
  }
  txt(ctx, win ? 'THE NIGHT, SKIFF BY SKIFF' : 'HOW THE SKIFF WENT DOWN', x + 16, y + 252, 15, INK, 900);
  let yy = y + 278;
  if (g.deaths.length === 0) {
    txt(ctx, 'NO SKIFFS LOST - THE LAMPS HELD', x + 16, yy, 13, LABEL, 700);
  }
  g.deaths.slice(-5).forEach((d, i) => {
    txt(ctx, (i + 1) + '. WAVE ' + d.wave + ' - ' + d.cause, x + 16, yy, 12.5, LABEL, 700);
    yy += 21;
  });
  const ms = medalSummary(g.medals);
  if (ms.total > 0) {
    const names = MEDALS.filter((m) => g.medals.has(m.id)).slice(0, 1).map((m) => m.name).join(' · ');
    wrap(ctx, 'MEDALS: ' + names + (ms.total > 1 ? ' +' + (ms.total - 1) + ' MORE' : ''), x + 16, y + h - 16, w - 32, 12, 15, GOLD_DARK, 900);
  }
}

function drawBestPanel(ctx, g, hiScore, history, grade) {
  const x = 876, y = 214, w = 368, h = 392;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#33200f'; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = CREAM; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 10); ctx.stroke();
  txt(ctx, 'BEST 10 NIGHTS', x + w / 2, y + 34, 17, GOLD, 900, 'center');
  const entries = [...history.map((hst) => ({ ...hst, current: false })), { score: g.score, wave: g.waveNumber(), grade, current: true }]
    .sort((a, b) => b.score - a.score).slice(0, 10);
  let yy = y + 68;
  entries.forEach((e, i) => {
    if (e.current) { ctx.fillStyle = 'rgba(245,197,66,0.2)'; rr(ctx, x + 10, yy - 19, w - 20, 27, 5); ctx.fill(); }
    txt(ctx, (i + 1) + '.', x + 18, yy, 14, '#c9b294', 700);
    txt(ctx, fmt(e.score), x + 52, yy, 17, e.current ? GOLD : CREAM, 900);
    txt(ctx, 'WAVE ' + e.wave, x + w - 62, yy, 12.5, '#c9b294', 700, 'right');
    txt(ctx, e.grade, x + w - 18, yy, 15, GRADE_COLORS[e.grade] || CREAM, 900, 'right');
    yy += 31;
  });
  if (entries.length < 3) txt(ctx, 'EVERY NIGHT YOU FINISH JOINS THIS TABLE', x + w / 2, y + h - 18, 11, '#c9b294', 700, 'center');
}
