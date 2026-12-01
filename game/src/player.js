// The player's ship and its halo: movement, dash, the main gun, catching bullets in the halo,
// the heat that makes held bullets dangerous, flinging them back, and taking a hit.
import { FIELD, PLAYER, HALO, POWER } from './config.js';
import { BULLET_KINDS } from './data/enemies.js';
import { multiplier, addScore, popup } from './scoring.js';
import { burst, ring } from './particles.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function haloRadius(state) {
  const p = state.player;
  return p.build.haloRadius * (p.power.magnet > 0 ? 1.5 : 1);
}

export function updatePlayer(state, cmd, dt) {
  const p = state.player;
  const b = p.build;
  for (const key in p.power) if (p.power[key] > 0) p.power[key] -= dt;
  p.inv = Math.max(0, p.inv - dt);
  p.haloOff = Math.max(0, p.haloOff - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.fireCd -= dt;

  // Movement: snappy acceleration toward the held direction, strong friction when released.
  let mx = cmd.moveX;
  let my = cmd.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  if (cmd.dash && p.dashCd <= 0) {
    const dx = len > 0 ? mx : Math.cos(p.aim);
    const dy = len > 0 ? my : Math.sin(p.aim);
    p.vx = dx * PLAYER.dashSpeed;
    p.vy = dy * PLAYER.dashSpeed;
    p.dashT = PLAYER.dashTime;
    p.dashCd = b.dashCooldown;
    state.events.push('dash');
    ring(state, p.x, p.y, '#7cf7ff', 40, 0.25);
  }
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.trail.push({ x: p.x, y: p.y, t: 0.25 });
  } else {
    p.vx += (mx * PLAYER.speed - p.vx) * Math.min(1, PLAYER.friction * dt);
    p.vy += (my * PLAYER.speed - p.vy) * Math.min(1, PLAYER.friction * dt);
  }
  p.x = clamp(p.x + p.vx * dt, FIELD.margin + 14, FIELD.width - FIELD.margin - 14);
  p.y = clamp(p.y + p.vy * dt, FIELD.hudTop + 14, FIELD.height - FIELD.margin - 14);
  for (const t of p.trail) t.t -= dt;
  while (p.trail.length && p.trail[0].t <= 0) p.trail.shift();
  p.aim = Math.atan2(cmd.aimY - p.y, cmd.aimX - p.x);

  if (cmd.fire && p.fireCd <= 0) fireMainGun(state);
  if (cmd.fling && state.halo.length > 0) flingHalo(state);
}

function fireMainGun(state) {
  const p = state.player;
  const b = p.build;
  const rate = b.fireRate * (p.power.rapid > 0 ? 2 : 1);
  p.fireCd = PLAYER.fireInterval / rate;
  const angles = p.power.spread > 0 ? [-PLAYER.spreadAngle, 0, PLAYER.spreadAngle] : [0];
  const nx = -Math.sin(p.aim);
  const ny = Math.cos(p.aim);
  for (let barrel = 0; barrel < b.barrels; barrel += 1) {
    const offset = (barrel - (b.barrels - 1) / 2) * 12;
    for (const da of angles) {
      const a = p.aim + da;
      state.pshots.push({
        x: p.x + Math.cos(p.aim) * 16 + nx * offset, y: p.y + Math.sin(p.aim) * 16 + ny * offset,
        vx: Math.cos(a) * PLAYER.shotSpeed, vy: Math.sin(a) * PLAYER.shotSpeed,
        dmg: b.shotDamage, pierce: 0, fling: false, lockMult: 0, bounces: 0, life: 1.2, r: 5,
      });
      state.stats.fired += 1;
    }
  }
  state.events.push('shoot');
}

/** Throw every held bullet toward the aim as a piercing fan that pays the multiplier held now. */
export function flingHalo(state) {
  const p = state.player;
  const count = state.halo.length;
  const locked = multiplier(state);
  const spread = Math.min(1.1, HALO.flingSpread + count * 0.015);
  state.halo.forEach((h, index) => {
    const t = count === 1 ? 0 : index / (count - 1) - 0.5;
    const a = p.aim + t * spread;
    const r = haloRadius(state);
    state.pshots.push({
      x: p.x + Math.cos(h.a) * r, y: p.y + Math.sin(h.a) * r,
      vx: Math.cos(a) * HALO.flingSpeed * (0.92 + (index % 3) * 0.05), vy: Math.sin(a) * HALO.flingSpeed * (0.92 + (index % 3) * 0.05),
      dmg: HALO.flingDamage, pierce: HALO.flingPierce, fling: true, lockMult: locked, bounces: p.build.flingBounces,
      life: 1.6, r: 8, color: h.color,
    });
  });
  state.stats.flung += count;
  popup(state, p.x, p.y - 70, `FLING ${count}  x${locked}`, '#ffd23f', 1.2, 26);
  state.halo.length = 0;
  state.events.push('fling');
  state.shake = Math.max(state.shake, 6);
  ring(state, p.x, p.y, '#ffd23f', haloRadius(state) + 30, 0.35);
}

/** Try to catch an enemy bullet in the halo; true when it was caught. */
export function catchBullet(state, bullet) {
  const p = state.player;
  if (p.haloOff > 0 || state.halo.length >= p.build.haloCapacity) return false;
  state.halo.push({ a: Math.atan2(bullet.y - p.y, bullet.x - p.x), heat: 0, color: BULLET_KINDS[bullet.kind].color });
  state.stats.caught += 1;
  addScore(state, 10, null, null);
  state.events.push('catch');
  return true;
}

/** Spin the held bullets, heat them, and burst the halo when any one overheats. */
export function updateHalo(state, dt) {
  const p = state.player;
  const b = p.build;
  state.haloSpin += HALO.orbitSpeed * dt;
  const count = state.halo.length;
  const rate = (HALO.heatBase + HALO.heatPerBullet * count) * b.heatScale;
  let burstNow = false;
  for (const h of state.halo) {
    h.heat += rate * dt;
    // Held bullets spread evenly around the ring, easing toward their slot.
    if (h.heat >= 1) burstNow = true;
  }
  state.halo.forEach((h, index) => {
    const slot = state.haloSpin + (index / Math.max(1, count)) * Math.PI * 2;
    let d = slot - h.a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    h.a += d * Math.min(1, 10 * dt);
  });
  if (burstNow) burstHalo(state);
}

/** Overheat: every held bullet flies outward as a hostile shard and the halo goes dark for a while. */
function burstHalo(state) {
  const p = state.player;
  const r = haloRadius(state);
  for (const h of state.halo) {
    state.ebullets.push({ x: p.x + Math.cos(h.a) * (r + 6), y: p.y + Math.sin(h.a) * (r + 6), vx: Math.cos(h.a) * 260, vy: Math.sin(h.a) * 260, kind: 'shard', r: 6, grazed: true, source: 'your own overheated halo', bounces: 1 });
  }
  state.stats.bursts += 1;
  state.halo.length = 0;
  p.haloOff = 2.2;
  state.combo = 0;
  popup(state, p.x, p.y - 64, 'HALO BURST!', '#ff2d55', 1.4, 30);
  state.events.push('burst');
  state.shake = Math.max(state.shake, 10);
  ring(state, p.x, p.y, '#ff2d55', r + 50, 0.4);
}

/** The player is struck by `cause` (a short phrase for the death report). */
export function hurtPlayer(state, cause) {
  const p = state.player;
  if (p.inv > 0 || p.dashT > 0 || state.mode !== 'play') return;
  if (p.power.aegis > 0) {
    p.power.aegis = 0;
    p.inv = 1;
    popup(state, p.x, p.y - 50, 'AEGIS BROKEN', '#6dff9a', 1, 24);
    ring(state, p.x, p.y, '#6dff9a', 90, 0.35);
    state.events.push('shield');
    return;
  }
  p.lives -= 1;
  p.deathCause = cause;
  state.stats.hits += 1;
  if (state.wave) state.wave.hit = true;
  state.halo.length = 0;
  state.combo = 0;
  p.inv = PLAYER.respawnShield;
  state.hitstop = 0.38;
  state.flash = 1;
  state.shake = 18;
  state.events.push('hit');
  burst(state, p.x, p.y, '#ffffff', 40, 420);
  burst(state, p.x, p.y, '#3df2ff', 30, 300);
  ring(state, p.x, p.y, '#ff2d55', 230, 0.5);
  // Mercy: bullets right on top of the ship are cleared so a hit never chains into a second.
  state.ebullets = state.ebullets.filter((bl) => Math.hypot(bl.x - p.x, bl.y - p.y) > 220);
  popup(state, p.x, p.y - 40, `HIT: ${cause.toUpperCase()}`, '#ff2d55', 1.6, 22);
  if (p.lives <= 0) {
    state.mode = 'over';
    state.hitstop = 0.7;
    state.events.push('over');
  }
}

/** Collect a floor pickup. */
export function applyPowerup(state, kind) {
  const p = state.player;
  state.stats.pickups += 1;
  state.events.push('power');
  if (kind === 'life') {
    p.lives = Math.min(PLAYER.maxLives, p.lives + 1);
  } else if (kind === 'nova') {
    for (const bl of state.ebullets) state.gems.push({ x: bl.x, y: bl.y, vx: 0, vy: 0, life: 8, value: 1 });
    state.ebullets.length = 0;
    ring(state, p.x, p.y, '#ff4fd8', 900, 0.7);
  } else {
    p.power[kind] = POWER.duration;
  }
}
