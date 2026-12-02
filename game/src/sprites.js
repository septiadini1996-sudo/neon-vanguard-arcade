// LAST LIGHT HARBOUR - sprites.js
// The cast, drawn two ways from the same silhouettes: vector paths on
// the canvas - the keeper's little lamp-skiff, the storm's six kinds
// of trouble and the two great wrecks - and, since v6, the painted
// craft (assets.js) that were generated in the harbour paintings' own
// medium and keyed to alpha, so a foe can stand in the painted sea as
// paint instead of ink. Bold shapes with one lit lamp each, readable
// at a glance and at contact-sheet size, whichever way they are drawn.

import { sprite } from './assets.js';

function poly(ctx, pts, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

export function drawSkiff(ctx, x, y, r, shielded, tilt, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.18);
  if (scale !== 1) ctx.scale(scale, scale);
  // the hull: a little wooden boat seen from above, bow to the storm
  ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#2e1f12';
  ctx.strokeStyle = '#ffcf7a'; ctx.lineWidth = 2.5;
  poly(ctx, [[0, -r - 6], [r * 0.52, -r * 0.25], [r * 0.78, r * 0.55], [r * 0.62, r * 0.88], [-r * 0.62, r * 0.88], [-r * 0.78, r * 0.55], [-r * 0.52, -r * 0.25]]);
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // plank seams along the hull
  ctx.strokeStyle = 'rgba(255,207,122,0.4)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.28); ctx.lineTo(r * 0.55, r * 0.28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.6); ctx.lineTo(r * 0.62, r * 0.6); ctx.stroke();
  // the harbour lamp on its mast: the brightest thing on the water
  ctx.strokeStyle = '#ffcf7a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.lineTo(0, -r * 0.28); ctx.stroke();
  ctx.save();
  ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(0, -r * 0.38, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.arc(0, -r * 0.38, r * 0.13, 0, Math.PI * 2); ctx.fill();
  // stern lantern
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath(); ctx.arc(0, r * 0.72, 3, 0, Math.PI * 2); ctx.fill();
  if (shielded) {
    // the tow chain, slung round the hull in dashed steel links
    ctx.strokeStyle = 'rgba(184,196,201,0.9)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawEnemy(ctx, e, t, scale = 1) {
  const { x, y } = e; const r = e.radius; const c = e.def.color;
  ctx.save();
  ctx.translate(x, y);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.shadowColor = c; ctx.shadowBlur = 12;
  ctx.strokeStyle = c; ctx.lineWidth = 2.4;
  ctx.fillStyle = 'rgba(10,16,20,0.92)';
  switch (e.type) {
    case 'DRIFTER': {
      // a storm-torn raft of planks, still carrying one lit lamp
      ctx.fillStyle = 'rgba(46,32,18,0.95)';
      poly(ctx, [[-r * 0.9, -r * 0.55], [r * 0.75, -r * 0.7], [r * 0.95, r * 0.3], [r * 0.45, r * 0.68], [-r * 0.6, r * 0.6], [-r * 0.95, r * 0.05]]);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(224,164,88,0.55)'; ctx.lineWidth = 1.3;
      for (const fy of [-0.25, 0.08, 0.4]) {
        ctx.beginPath(); ctx.moveTo(-r * 0.8, r * fy); ctx.lineTo(r * 0.8, r * fy); ctx.stroke();
      }
      ctx.strokeStyle = c;
      break;
    }
    case 'WEAVER': {
      // a storm petrel: swept wings riding the wind, head down-sea
      const flap = Math.sin(t * 5 + e.phase) * 0.1;
      ctx.fillStyle = 'rgba(24,32,38,0.94)';
      ctx.save(); ctx.rotate(-flap);
      poly(ctx, [[0, -r * 0.1], [-r * 1.05, -r * 0.75], [-r * 0.72, r * 0.28], [-r * 0.2, r * 0.12]]);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.rotate(flap);
      poly(ctx, [[0, -r * 0.1], [r * 1.05, -r * 0.75], [r * 0.72, r * 0.28], [r * 0.2, r * 0.12]]);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      poly(ctx, [[0, r], [r * 0.3, r * 0.2], [r * 0.18, -r * 0.55], [0, -r * 0.8], [-r * 0.18, -r * 0.55], [-r * 0.3, r * 0.2]]);
      ctx.fill(); ctx.stroke();
      break;
    }
    case 'DIVER':
      // a smuggler skiff: narrow, fast, bow down-sea and charging
      poly(ctx, [[0, r + 4], [r * 0.5, -r * 0.1], [r * 0.62, -r * 0.8], [0, -r * 0.5], [-r * 0.62, -r * 0.8], [-r * 0.5, -r * 0.1]]);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,107,74,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * 0.7); ctx.lineTo(0, -r * 0.4); ctx.stroke();
      ctx.strokeStyle = c;
      break;
    case 'GUNNER':
      // a rogue dinghy: round hull, side barrels, one flare pistol
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      poly(ctx, [[-r, -r * 0.6], [-r * 0.4, -r * 0.2], [-r * 0.4, r * 0.5], [-r, r * 0.8]]);
      poly(ctx, [[r, -r * 0.6], [r * 0.4, -r * 0.2], [r * 0.4, r * 0.5], [r, r * 0.8]]);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = c;
      ctx.fillRect(-2.4, r * 0.45, 4.8, r * 0.55);
      break;
    case 'CARRIER': {
      // a drifting mine: steel ball, eight horn spikes, a red heart
      ctx.fillStyle = 'rgba(28,34,40,0.96)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
        ctx.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98);
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'JUGGERNAUT': {
      // a waterspout: a swirling funnel, wide at the cloud, narrow at the sea
      const grad = ctx.createLinearGradient(0, -r, 0, r);
      grad.addColorStop(0, 'rgba(159,216,255,0.5)');
      grad.addColorStop(1, 'rgba(159,216,255,0.12)');
      ctx.fillStyle = grad;
      poly(ctx, [[-r, -r * 0.85], [r, -r * 0.85], [r * 0.34, r * 0.9], [0, r], [-r * 0.34, r * 0.9]]);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,244,255,0.65)'; ctx.lineWidth = 1.8;
      for (const fy of [-0.5, -0.08, 0.34]) {
        ctx.beginPath();
        ctx.ellipse(0, r * fy, r * (0.82 - (fy + 0.5) * 0.42), r * 0.13, 0, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
      ctx.strokeStyle = c;
      break;
    }
  }
  ctx.shadowBlur = 0;
  // the one lit lamp on every foe: the bright feature the eye tracks
  if (e.type === 'CARRIER') {
    const blink = 0.55 + 0.45 * Math.sin(t * 4 + e.phase);
    ctx.fillStyle = '#ff4757';
    ctx.globalAlpha = blink;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(3.4, r * 0.2), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(3, r * 0.22), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
  // damage: the hull flashes a crack line as hp falls
  if (e.hp < e.def.hp) {
    const frac = e.hp / e.def.hp;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.3);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.lineTo(r * (0.5 - frac * 0.4), -r * 0.15);
    ctx.stroke();
    // hp pips under the hull
    for (let i = 0; i < e.def.hp; i++) {
      ctx.fillStyle = i < e.hp ? c : 'rgba(255,255,255,0.18)';
      ctx.fillRect(-((e.def.hp - 1) * 5) / 2 + i * 5 - 1.5, r + 5, 3, 3);
    }
  }
  ctx.restore();
}

export function drawBoss(ctx, b, t, scale = 1) {
  const r = b.radius; const c = b.def.color;
  ctx.save();
  ctx.translate(b.x, b.y);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.shadowColor = c; ctx.shadowBlur = 22;
  ctx.lineWidth = 3;
  if (b.kind === 'DREADNOUGHT') {
    // THE RUNAWAY BARGE: a huge dark cargo hull breaking loose down-sea,
    // container stacks on deck, its mooring chain snapped and trailing.
    ctx.fillStyle = 'rgba(26,16,8,0.97)';
    ctx.strokeStyle = c;
    poly(ctx, [[0, r * 0.98], [r * 0.62, r * 0.62], [r * 1.25, r * 0.5], [r * 1.25, -r * 0.5], [r * 0.8, -r * 0.78], [-r * 0.8, -r * 0.78], [-r * 1.25, -r * 0.5], [-r * 1.25, r * 0.5], [-r * 0.62, r * 0.62]]);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    // container stacks: rust, ochre and tarpaulin green slabs
    const boxes = [['#8a4a22', -0.88, -0.52], ['#a8762a', -0.3, -0.52], ['#5d6e46', 0.28, -0.52], ['#7a3b1e', 0.84, -0.52], ['#6e5636', -0.58, -0.06], ['#93502a', 0.05, -0.06], ['#54683f', 0.66, -0.06]];
    for (const [fill, bx, by] of boxes) {
      ctx.fillStyle = fill;
      ctx.fillRect(bx * r - r * 0.24, by * r - r * 0.17, r * 0.48, r * 0.34);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(bx * r - r * 0.24, by * r - r * 0.17, r * 0.48, r * 0.34);
    }
    // the snapped chain, trailing off the bow in dashed steel
    ctx.strokeStyle = 'rgba(184,196,201,0.8)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.9); ctx.quadraticCurveTo(-r * 0.5, r * 1.25, -r * 0.15, r * 1.45); ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // THE DROWNED ADMIRAL: a wreck flagship crowned by its own waterspout -
    // broken masts, a tattered sail, and the spout climbing off the deck.
    const grad = ctx.createLinearGradient(0, -r * 1.9, 0, 0);
    grad.addColorStop(0, 'rgba(159,216,255,0.42)');
    grad.addColorStop(1, 'rgba(159,216,255,0.05)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = c; ctx.lineWidth = 2.4;
    poly(ctx, [[-r * 0.95, -r * 1.85], [r * 0.95, -r * 1.85], [r * 0.3, -r * 0.15], [-r * 0.3, -r * 0.15]]);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,244,255,0.55)'; ctx.lineWidth = 1.8;
    for (const fy of [-1.55, -1.15, -0.75, -0.4]) {
      ctx.beginPath();
      ctx.ellipse(0, r * fy, r * (0.88 + fy * 0.22), r * 0.11, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(16,20,26,0.97)';
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    poly(ctx, [[0, r * 0.98], [r * 0.55, r * 0.5], [r * 1.2, r * 0.42], [r * 1.02, -r * 0.4], [r * 0.4, -r * 0.72], [0, -r * 0.5], [-r * 0.4, -r * 0.72], [-r * 1.02, -r * 0.4], [-r * 1.2, r * 0.42], [-r * 0.55, r * 0.5]]);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    // snapped masts and one tattered sail still standing
    ctx.strokeStyle = '#caa06a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.2); ctx.lineTo(-r * 0.58, -r * 0.95); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.38, -r * 0.2); ctx.lineTo(r * 0.3, -r * 0.8); ctx.stroke();
    ctx.fillStyle = 'rgba(232,220,190,0.75)';
    poly(ctx, [[r * 0.3, -r * 0.8], [r * 0.62, -r * 0.3], [r * 0.32, -r * 0.28]]);
    ctx.fill();
  }
  // the admiral's eye / the barge's bridge lamp: pulses as it charges
  const pulse = 1 + Math.sin(t * 6) * 0.15;
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.16 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.06, 0, Math.PI * 2); ctx.fill();
  // deck guns - standing at the sim's own volley origins (turretX in,
  // 52 down, in board pixels), so the muzzles the player sees are the
  // muzzles the storm actually fires from
  for (const tx of b.turretX) {
    const gx = tx / scale, gy = 52 / scale;
    ctx.fillStyle = '#17100a';
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gx, gy, 11 / scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c;
    ctx.fillRect(gx - 2 / scale, gy, 4 / scale, 14 / scale);
  }
  ctx.restore();
}

// ------------------------------------------------------ the painted cast
// Each craft was painted on black and keyed to a feathered alpha matte
// (tools/prep-sprites.py), so it draws straight onto the painted sea
// and sits in it. Sizes derive from the entity's own radius, a little
// larger than the collision circle - the same overdraw the vector cast
// uses. The storm petrel keeps its vector wings: no painting of it
// exists, and a still picture cannot flap.
const PAINTED_FOES = {
  DRIFTER: { img: 'raft', axis: 'w', size: 1.5, spin: 0 },
  DIVER: { img: 'smuggler', axis: 'h', size: 1.55, spin: 0 },
  GUNNER: { img: 'dinghy', axis: 'h', size: 1.5, spin: 0 },
  CARRIER: { img: 'mine', axis: 'w', size: 1.05, spin: 0.12 },
  JUGGERNAUT: { img: 'spout', axis: 'w', size: 1.45, spin: 0.3 },
};

// Draws the foe as its painting; returns false when this kind has no
// painting (or it has not decoded), so the caller falls back to ink.
export function drawPaintedEnemy(ctx, e, t, scale = 1) {
  const p = PAINTED_FOES[e.type];
  if (!p) return false;
  const img = sprite(p.img);
  if (!img) return false;
  const base = e.radius * 2 * scale * p.size;
  const w = p.axis === 'w' ? base : base * img.naturalWidth / img.naturalHeight;
  const h = p.axis === 'w' ? base * img.naturalHeight / img.naturalWidth : base;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (p.spin) ctx.rotate(e.phase + t * p.spin);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  // damage pips under the hull, the vector cast's own bookkeeping
  if (e.hp < e.def.hp) {
    for (let i = 0; i < e.def.hp; i++) {
      ctx.fillStyle = i < e.hp ? e.def.color : 'rgba(255,255,255,0.18)';
      ctx.fillRect(e.x - ((e.def.hp - 1) * 5) / 2 + i * 5 - 1.5, e.y + h / 2 + 5, 3, 3);
    }
  }
  return true;
}

// The keeper's skiff as its painting: the lantern is already lit in
// the paint, the tow chain (shield) is still drawn as steel links.
export function drawPaintedSkiff(ctx, x, y, r, shielded, tilt, scale = 1) {
  const img = sprite('skiff');
  if (!img) return false;
  const h = (r * 2 + 16) * scale * 1.3;
  const w = h * img.naturalWidth / img.naturalHeight;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.18);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  if (shielded) {
    ctx.strokeStyle = 'rgba(184,196,201,0.9)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(0, 0, h * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  return true;
}

export function drawPowerup(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(t * 4 + p.x) * 2);
  // a floating salvage crate: lashed planks, the prize letter branded on it
  ctx.shadowColor = p.def.color; ctx.shadowBlur = 12;
  ctx.strokeStyle = p.def.color; ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(24,18,10,0.95)';
  ctx.beginPath(); ctx.roundRect(-13, -13, 26, 26, 4); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-13, -4.5); ctx.lineTo(13, -4.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-13, 4.5); ctx.lineTo(13, 4.5); ctx.stroke();
  ctx.fillStyle = p.def.color;
  ctx.font = 'bold 15px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.def.glyph, 0, 1);
  ctx.restore();
}
