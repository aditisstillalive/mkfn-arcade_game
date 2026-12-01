// Sprites, all drawn with canvas paths: the ship, the halo, every enemy shape, the three bosses,
// bullets (with cached glow textures), gems and power-up capsules. Bold strokes on dark fills
// keep each one readable at a glance and at thumbnail size.
import { PALETTE, PLAYER, FONT } from '../config.js';
import { BULLET_KINDS } from '../data/enemies.js';
import { POWERUPS } from '../data/powerups.js';

const glowCache = new Map();

/** A soft round glow texture of `color`, cached per colour and size. */
export function glow(color, radius) {
  const key = `${color}|${radius}`;
  let c = glowCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = radius * 2;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(radius, radius, 0, radius, radius, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(0.25, `${color}aa`);
    grad.addColorStop(1, `${color}00`);
    g.fillStyle = grad;
    g.fillRect(0, 0, radius * 2, radius * 2);
    glowCache.set(key, c);
  }
  return c;
}

function poly(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function regular(ctx, sides, r, rot = 0) {
  const pts = [];
  for (let i = 0; i < sides; i += 1) pts.push([Math.cos(rot + (i / sides) * Math.PI * 2) * r, Math.sin(rot + (i / sides) * Math.PI * 2) * r]);
  poly(ctx, pts);
}

function star(ctx, points, outer, inner, rot) {
  const pts = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = rot + (i / (points * 2)) * Math.PI * 2;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  poly(ctx, pts);
}

/** Outline-and-fill in one go: dark body, bright edge. */
function ink(ctx, color, width = 3, fill = 'rgba(8,10,24,0.85)') {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const SHAPES = {
  tri(ctx, r, c) { poly(ctx, [[r * 1.2, 0], [-r * 0.8, r * 0.9], [-r * 0.4, 0], [-r * 0.8, -r * 0.9]]); ink(ctx, c); },
  diamond(ctx, r, c) { poly(ctx, [[r * 1.3, 0], [0, r * 0.75], [-r * 1.1, 0], [0, -r * 0.75]]); ink(ctx, c); ctx.fillStyle = c; ctx.fillRect(-2, -2, 4, 4); },
  ring(ctx, r, c, t) {
    ctx.rotate(t * 2);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ink(ctx, c, 4);
    for (let i = 0; i < 4; i += 1) { ctx.rotate(Math.PI / 2); ctx.fillStyle = c; ctx.fillRect(r - 2, -4, 9, 8); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
  },
  arrow(ctx, r, c) { poly(ctx, [[r * 1.6, 0], [-r, r], [-r * 0.5, 0], [-r, -r]]); ink(ctx, c, 3.5); poly(ctx, [[r * 0.9, 0], [-r * 0.2, r * 0.4], [-r * 0.2, -r * 0.4]]); ctx.fillStyle = c; ctx.fill(); },
  hex(ctx, r, c, t) { regular(ctx, 6, r, t * 0.5); ink(ctx, c, 4); regular(ctx, 6, r * 0.5, -t); ink(ctx, c, 2.5); },
  shield(ctx, r, c, t, e) {
    regular(ctx, 4, r * 0.85, Math.PI / 4); ink(ctx, c, 3);
    ctx.beginPath(); ctx.arc(0, 0, r * 1.25, -e.def.shieldArc / 2, e.def.shieldArc / 2);
    ctx.strokeStyle = '#e4d6ff'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke();
  },
  star(ctx, r, c, t) { star(ctx, 5, r * 1.15, r * 0.5, t * 1.5); ink(ctx, c, 3.5); ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); },
  pod(ctx, r, c, t) {
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); ink(ctx, c, 3);
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.moveTo(-r, i * 5); ctx.quadraticCurveTo(-r * 1.8, i * 9 + Math.sin(t * 10 + i) * 6, -r * 2.3, i * 12); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(r * 0.5, 0, 3.5, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
  },
  eye(ctx, r, c, t, e, aim) {
    ctx.rotate(-e.angle);
    ctx.beginPath(); ctx.moveTo(-r * 1.5, 0); ctx.quadraticCurveTo(0, -r * 1.3, r * 1.5, 0); ctx.quadraticCurveTo(0, r * 1.3, -r * 1.5, 0); ink(ctx, c, 3);
    ctx.beginPath(); ctx.arc(Math.cos(aim) * 5, Math.sin(aim) * 5, r * 0.45, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.arc(Math.cos(aim) * 7, Math.sin(aim) * 7, r * 0.18, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  },
  pod2(ctx, r, c, t) {
    ctx.rotate(t * 0.4);
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.5 + Math.sin(t * 3 + i) * 2, 0, Math.PI * 2); ink(ctx, c, 3); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ink(ctx, c, 3, c);
  },
  loom(ctx, r, c, t) {
    ctx.rotate(t * 0.6);
    star(ctx, 12, r * 1.15, r * 0.88, 0); ink(ctx, c, 5);
    for (let i = 0; i < 6; i += 1) { ctx.rotate(Math.PI / 3); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(r * 0.3, 0); ctx.lineTo(r * 0.8, 0); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2); ink(ctx, '#fff3c4', 4, c);
  },
  engine(ctx, r, c, t, e, aim) {
    regular(ctx, 8, r * 1.1, t * 0.3); ink(ctx, c, 5);
    regular(ctx, 8, r * 0.8, -t * 0.5); ink(ctx, c, 2);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.6, r * 0.38, 0, 0, Math.PI * 2); ink(ctx, '#ffffff', 3, '#041018');
    ctx.beginPath(); ctx.arc(Math.cos(aim) * r * 0.25, Math.sin(aim) * r * 0.12, r * 0.22, 0, Math.PI * 2); ctx.fillStyle = '#ff2d3c'; ctx.fill();
  },
  crown(ctx, r, c, t) {
    ctx.rotate(t * 0.25);
    star(ctx, 8, r * 1.3, r * 0.75, 0); ink(ctx, c, 5);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ink(ctx, c, 3, '#000');
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3, 5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); }
  },
};

export function drawEnemy(ctx, e, t, player) {
  const shape = e.boss ? e.boss.shape : e.def.shape;
  const color = e.flash > 0.5 ? '#ffffff' : e.def.color;
  const aim = Math.atan2(player.y - e.y, player.x - e.x);
  const g = glow(e.def.color, Math.round(e.r * 2.4));
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.55;
  ctx.drawImage(g, e.x - g.width / 2, e.y - g.height / 2);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.lineJoin = 'round';
  SHAPES[shape](ctx, e.r, color, e.t, e, aim - e.angle);
  ctx.restore();
  if (!e.boss && e.maxHp > 4 && e.hp < e.maxHp) {
    const w = e.r * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(e.x - w / 2, e.y + e.r + 8, w, 4);
    ctx.fillStyle = e.def.color;
    ctx.fillRect(e.x - w / 2, e.y + e.r + 8, (w * e.hp) / e.maxHp, 4);
  }
}

/** One enemy kind drawn as a still icon (the draft's incoming-wave preview). */
export function drawEnemyIcon(ctx, def, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  SHAPES[def.shape](ctx, Math.min(def.radius, 17), def.color, t, { def, angle: 0 }, Math.PI / 2);
  ctx.restore();
}

/** The ship: a white dart with cyan trim, pointing at the cursor; it blinks while invulnerable. */
export function drawPlayer(ctx, p, t) {
  for (const tr of p.trail) {
    ctx.globalAlpha = tr.t * 2;
    ctx.drawImage(glow('#3df2ff', 18), tr.x - 18, tr.y - 18);
  }
  ctx.globalAlpha = 1;
  if (p.inv > 0 && Math.floor(t * 16) % 2 === 0) ctx.globalAlpha = 0.35;
  const g = glow('#3df2ff', 46);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(g, p.x - 46, p.y - 46);
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.aim);
  ctx.lineJoin = 'round';
  poly(ctx, [[22, 0], [-12, 14], [-6, 0], [-12, -14]]);
  ctx.fillStyle = PALETTE.player;
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerTrim;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(-16, -4, 6, 8);
  ctx.restore();
  // The core: the only part of the ship that can be hit.
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.coreRadius - 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ff2d55';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (p.power.aegis > 0) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#6dff9a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

const heatColor = (h) => (h < 0.5 ? PALETTE.halo : h < 0.8 ? PALETTE.haloHot : PALETTE.haloCrit);

/** The halo ring with its capacity ticks and every held bullet in orbit, coloured by heat. */
export function drawHalo(ctx, state, radius, t, mult) {
  const p = state.player;
  const cap = p.build.haloCapacity;
  const off = p.haloOff > 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = off ? 'rgba(255,45,85,0.35)' : 'rgba(255,210,63,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash(off ? [4, 10] : [14, 6]);
  ctx.lineDashOffset = -t * 30;
  ctx.stroke();
  ctx.setLineDash([]);
  // Capacity ticks: filled for each held bullet.
  for (let i = 0; i < cap; i += 1) {
    const a = -Math.PI / 2 + (i / cap) * Math.PI * 2;
    ctx.strokeStyle = i < state.halo.length ? PALETTE.halo : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius + 6), Math.sin(a) * (radius + 6));
    ctx.lineTo(Math.cos(a) * (radius + 12), Math.sin(a) * (radius + 12));
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const h of state.halo) {
    const x = Math.cos(h.a) * radius;
    const y = Math.sin(h.a) * radius;
    const c = heatColor(h.heat);
    const g = glow(c, 18);
    ctx.drawImage(g, x - 18, y - 18);
    ctx.beginPath();
    ctx.arc(x, y, 5.5 + (h.heat > 0.8 ? Math.sin(t * 40) * 1.5 : 0), 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (mult > 1) {
    // The multiplier rides under the ring: what you hold is what you are paid.
    ctx.font = `900 ${mult >= 10 ? 22 : 18}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(`×${mult}`, 0, radius + 32);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`×${mult}`, 0, radius + 32);
  }
  ctx.restore();
}

export function drawEnemyBullet(ctx, b) {
  const def = BULLET_KINDS[b.kind];
  if (b.kind === 'needle') {
    const a = Math.atan2(b.vy, b.vx);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(a);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow(def.color, 20), -20, -20);
    ctx.globalCompositeOperation = 'source-over';
    poly(ctx, [[14, 0], [-14, 4], [-10, 0], [-14, -4]]);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    return;
  }
  const g = glow(def.color, b.r * 3);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(g, b.x - g.width / 2, b.y - g.height / 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fillStyle = def.color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

export function drawPlayerShot(ctx, s) {
  const a = Math.atan2(s.vy, s.vx);
  if (s.fling) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow('#ffd23f', 22), s.x - 22, s.y - 22);
    ctx.strokeStyle = 'rgba(255,210,63,0.6)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - Math.cos(a) * 40, s.y - Math.sin(a) * 40);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    return;
  }
  ctx.strokeStyle = PALETTE.shot;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(s.x - Math.cos(a) * 18, s.y - Math.sin(a) * 18);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

export function drawGem(ctx, g, t) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(t * 3 + g.x);
  ctx.fillStyle = PALETTE.gem;
  ctx.fillRect(-3.5, -3.5, 7, 7);
  ctx.restore();
}

export function drawPickup(ctx, u) {
  const def = POWERUPS[u.kind];
  if (u.life < 3 && Math.floor(u.t * 8) % 2) return;
  const bob = Math.sin(u.t * 4) * 3;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(glow(def.color, 40), u.x - 40, u.y - 40 + bob);
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.translate(u.x, u.y + bob);
  regular(ctx, 6, 20, u.t);
  ink(ctx, def.color, 3.5, 'rgba(10,10,30,0.92)');
  ctx.fillStyle = def.color;
  ctx.font = `900 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.glyph, 0, 1);
  ctx.font = `800 11px ${FONT}`;
  ctx.fillText(def.label, 0, 32);
  ctx.restore();
}

/** Warp-in marker: a shrinking bracket ring that says something arrives here. */
export function drawWarp(ctx, w, color) {
  const k = Math.max(0, w.t);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.9;
  const r = 14 + k * 40;
  for (let i = 0; i < 4; i += 1) {
    const a = i * (Math.PI / 2) + k * 3;
    ctx.beginPath();
    ctx.arc(w.x, w.y, r, a, a + 0.8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
