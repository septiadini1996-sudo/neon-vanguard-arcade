// NEON VANGUARD - sprites.js
// Every sprite is a neon vector path drawn on the canvas: the player's
// arrowhead interceptor, the six enemy hulls and the two boss dreadnoughts.
// Bold silhouettes with one glowing core each, readable at a glance and at
// contact-sheet size. No image files anywhere.

function poly(ctx, pts, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

export function drawShip(ctx, x, y, r, shielded, tilt, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.18);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.shadowColor = '#37e6ff'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#0b2a3d';
  ctx.strokeStyle = '#37e6ff'; ctx.lineWidth = 2.5;
  poly(ctx, [[0, -r - 6], [r * 0.42, r * 0.2], [r, r * 0.85], [r * 0.34, r * 0.62], [0, r * 0.4], [-r * 0.34, r * 0.62], [-r, r * 0.85], [-r * 0.42, r * 0.2]]);
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#aef4ff';
  poly(ctx, [[0, -r * 0.55], [r * 0.2, r * 0.25], [0, r * 0.1], [-r * 0.2, r * 0.25]]);
  ctx.fill();
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath(); ctx.arc(0, r * 0.05, 3.4, 0, Math.PI * 2); ctx.fill();
  if (shielded) {
    ctx.strokeStyle = 'rgba(106,184,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.stroke();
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
  ctx.fillStyle = 'rgba(8,10,26,0.92)';
  switch (e.type) {
    case 'DRIFTER':
      poly(ctx, [[0, r], [r * 0.8, -r * 0.3], [0, -r * 0.75], [-r * 0.8, -r * 0.3]]); break;
    case 'WEAVER':
      poly(ctx, [[0, r], [r, 0], [r * 0.4, -r * 0.5], [0, -r], [-r * 0.4, -r * 0.5], [-r, 0]]); break;
    case 'DIVER':
      poly(ctx, [[0, r + 4], [r * 0.55, -r * 0.2], [r * 0.95, -r * 0.85], [0, -r * 0.45], [-r * 0.95, -r * 0.85], [-r * 0.55, -r * 0.2]]); break;
    case 'GUNNER':
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      poly(ctx, [[-r, -r * 0.6], [-r * 0.4, -r * 0.2], [-r * 0.4, r * 0.5], [-r, r * 0.8]]);
      poly(ctx, [[r, -r * 0.6], [r * 0.4, -r * 0.2], [r * 0.4, r * 0.5], [r, r * 0.8]]); break;
    case 'CARRIER':
      poly(ctx, [[0, r * 0.7], [r * 0.95, r * 0.25], [r * 0.7, -r * 0.7], [0, -r], [-r * 0.7, -r * 0.7], [-r * 0.95, r * 0.25]]); break;
    case 'JUGGERNAUT':
      poly(ctx, [[0, r], [r * 0.7, r * 0.55], [r, -r * 0.25], [r * 0.5, -r], [-r * 0.5, -r], [-r, -r * 0.25], [-r * 0.7, r * 0.55]]); break;
  }
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // glowing core: the one bright feature on every hull
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(0, 0, Math.max(3, r * 0.22), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
  // damage: hull flashes a crack line as hp falls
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
  ctx.fillStyle = 'rgba(10,8,24,0.96)';
  ctx.strokeStyle = c; ctx.lineWidth = 3;
  // wide dreadnought hull with swept wings
  poly(ctx, [[0, r * 0.95], [r * 0.45, r * 0.45], [r * 1.25, r * 0.6], [r * 1.05, -r * 0.35], [r * 0.45, -r * 0.8], [0, -r * 0.55], [-r * 0.45, -r * 0.8], [-r * 1.05, -r * 0.35], [-r * 1.25, r * 0.6], [-r * 0.45, r * 0.45]]);
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
  poly(ctx, [[0, r * 0.6], [r * 0.3, r * 0.2], [0, -r * 0.3], [-r * 0.3, r * 0.2]], false);
  ctx.stroke();
  // core eye, pulses as the boss charges its volley
  const pulse = 1 + Math.sin(t * 6) * 0.15;
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.07, 0, Math.PI * 2); ctx.fill();
  // turrets
  for (const tx of b.turretX) {
    ctx.fillStyle = '#1a1030';
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, r * 0.55, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c;
    ctx.fillRect(tx - 2, r * 0.55, 4, 14);
  }
  ctx.restore();
}

export function drawPowerup(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(t * 4 + p.x) * 2);
  ctx.shadowColor = p.def.color; ctx.shadowBlur = 12;
  ctx.strokeStyle = p.def.color; ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(8,12,26,0.95)';
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = p.def.color;
  ctx.font = 'bold 15px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.def.glyph, 0, 1);
  ctx.restore();
}
