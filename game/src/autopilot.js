// The autopilot: a simple bot that plays the real game for the title-screen demo and the staged
// screenshot scenes. It steers away from bullets and bodies (less from bullets the halo can
// still catch), aims at the nearest enemy, fires, flings when the halo runs hot, and dashes out
// of trouble.
import { FIELD, PLAYER } from './config.js';
import { BULLET_KINDS } from './data/enemies.js';
import { haloRadius } from './player.js';

export function autopilotCommand(state, style = {}) {
  const p = state.player;
  const flingHeat = style.flingHeat ?? 0.7;
  const caution = style.caution ?? 1;
  const hr = haloRadius(state);
  const haloOpen = p.haloOff <= 0 && state.halo.length < p.build.haloCapacity;
  let fx = 0;
  let fy = 0;
  let danger = 0;
  for (const b of state.ebullets) {
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 240) continue;
    // Only bullets closing in matter.
    if (b.vx * dx + b.vy * dy <= 0) continue;
    const catchable = BULLET_KINDS[b.kind].catchable && haloOpen;
    const w = (catchable ? 0.15 : 1.4) * caution * (1 / Math.max(20, d - PLAYER.coreRadius)) ** 2 * 4000;
    // Sidestep: push perpendicular to the bullet's path, away from its line.
    const vl = Math.hypot(b.vx, b.vy) || 1;
    const px = -b.vy / vl;
    const py = b.vx / vl;
    const side = px * dx + py * dy >= 0 ? 1 : -1;
    fx += (px * side + dx / d * 0.4) * w;
    fy += (py * side + dy / d * 0.4) * w;
    if (!catchable && d < 70) danger += 1;
  }
  let nearest = null;
  let nd = Infinity;
  for (const e of state.enemies) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < nd) { nd = d; nearest = e; }
    const reach = e.r + (e.mode === 'dash' ? 220 : 130);
    if (d < reach) {
      const w = ((reach - d) / reach) * 3 * caution;
      fx += (dx / d) * w;
      fy += (dy / d) * w;
      if (d < e.r + 40) danger += 2;
    }
  }
  // Keep near the middle of the arena, and away from walls.
  const cx = FIELD.width / 2;
  const cy = (FIELD.height + FIELD.hudTop) / 2 + 40;
  fx += (cx - p.x) / 900;
  fy += (cy - p.y) / 600;
  for (const u of state.pickups) {
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d < 300) { fx += (u.x - p.x) / d * 0.6; fy += (u.y - p.y) / d * 0.6; }
  }
  const len = Math.hypot(fx, fy);
  const moveX = len > 0.08 ? fx / len : 0;
  const moveY = len > 0.08 ? fy / len : 0;
  let heat = 0;
  for (const h of state.halo) heat = Math.max(heat, h.heat);
  const target = nearest ?? { x: cx, y: FIELD.hudTop };
  const lead = nearest ? 0.12 : 0;
  return {
    moveX, moveY,
    aimX: target.x + (target.vx ?? 0) * lead, aimY: target.y + (target.vy ?? 0) * lead,
    fire: true,
    fling: state.halo.length > 0 && (heat > flingHeat || (state.halo.length >= p.build.haloCapacity && heat > flingHeat * 0.6)),
    dash: danger >= 2 && p.dashCd <= 0,
  };
}
