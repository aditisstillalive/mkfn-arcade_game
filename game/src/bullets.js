// Bullets: the enemy bullet patterns (ring, aimed, burst, spiral, flower, needle, wall), enemy
// bullets meeting the ship (core hit, halo catch, graze) and the player's shots meeting enemies.
import { FIELD, HALO, PLAYER } from './config.js';
import { BULLET_KINDS } from './data/enemies.js';
import { catchBullet, haloRadius, hurtPlayer } from './player.js';
import { damageEnemy } from './enemies.js';
import { addScore } from './scoring.js';
import { spark } from './particles.js';

function shoot(state, x, y, angle, speed, kind, source, muzzle = 0) {
  // Big bodies fire from their rim, so the bullets never pile up over the shooter.
  x += Math.cos(angle) * muzzle;
  y += Math.sin(angle) * muzzle;
  const def = BULLET_KINDS[kind];
  state.ebullets.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, kind, r: def.radius, grazed: false, source, bounces: 0 });
}

/**
 * Fire one volley of `gun` from (x, y). `aim` is the angle to the player, `mem` the gun's own
 * memory (its spin), `scale` the wave's bullet-speed scale, `source` the shooter's name.
 */
export function emitPattern(state, gun, x, y, aim, mem, scale, source, muzzle = 0) {
  const speed = gun.speed * scale;
  const kind = gun.bullet;
  switch (gun.pattern) {
    case 'ring': {
      const off = state.rng.next() * Math.PI * 2;
      for (let i = 0; i < gun.count; i += 1) shoot(state, x, y, off + (i / gun.count) * Math.PI * 2, speed, kind, source, muzzle);
      break;
    }
    case 'aimed':
      for (let i = 0; i < gun.count; i += 1) shoot(state, x, y, aim + (gun.count === 1 ? 0 : (i / (gun.count - 1) - 0.5) * gun.spread * 2), speed, kind, source, muzzle);
      break;
    case 'burst':
      for (let i = 0; i < gun.count; i += 1) shoot(state, x, y, aim, speed * (1 + i * 0.16), kind, source, muzzle);
      break;
    case 'spiral':
      mem.spin = (mem.spin ?? 0) + gun.turn;
      for (let i = 0; i < gun.arms; i += 1) shoot(state, x, y, mem.spin + (i / gun.arms) * Math.PI * 2, speed, kind, source, muzzle);
      break;
    case 'flower':
      mem.spin = (mem.spin ?? 0) + gun.turn;
      for (let i = 0; i < gun.petals; i += 1) {
        shoot(state, x, y, mem.spin + (i / gun.petals) * Math.PI * 2, speed, kind, source, muzzle);
        shoot(state, x, y, -mem.spin + (i / gun.petals) * Math.PI * 2, speed * 0.8, kind, source, muzzle);
      }
      break;
    case 'needle':
      shoot(state, x, y, aim, speed, kind, source, muzzle);
      break;
    case 'wall': {
      const nx = -Math.sin(aim);
      const ny = Math.cos(aim);
      for (let i = 0; i < gun.count; i += 1) {
        const o = (i - (gun.count - 1) / 2) * 34;
        shoot(state, x + nx * o, y + ny * o, aim, speed, kind, source, muzzle);
      }
      break;
    }
    default:
      break;
  }
  state.events.push(kind === 'needle' ? 'needle' : 'eshoot');
}

/** Enemy bullets fly, leave the arena, and meet the ship: the core is a hit, the halo a catch. */
export function updateEnemyBullets(state, dt) {
  const p = state.player;
  const slow = p.power.chrono > 0 ? 0.5 : 1;
  const hr = haloRadius(state);
  const keep = [];
  for (const b of state.ebullets) {
    b.x += b.vx * dt * slow;
    b.y += b.vy * dt * slow;
    if (b.x < FIELD.margin || b.x > FIELD.width - FIELD.margin) {
      if (b.bounces > 0) { b.bounces -= 1; b.vx = -b.vx; } else continue;
    }
    if (b.y < FIELD.hudTop - 10 || b.y > FIELD.height - FIELD.margin) {
      if (b.bounces > 0) { b.bounces -= 1; b.vy = -b.vy; } else continue;
    }
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < PLAYER.coreRadius + b.r * 0.7) {
      hurtPlayer(state, `${b.kind} from ${b.source}`);
      continue;
    }
    const def = BULLET_KINDS[b.kind];
    if (def.catchable && d < hr && d > hr - 26 && catchBullet(state, b)) continue;
    if (!b.grazed && d < PLAYER.coreRadius + b.r + HALO.grazeBand) {
      b.grazed = true;
      state.stats.grazes += 1;
      addScore(state, HALO.grazePoints * p.build.grazeScale, b.x, b.y);
      if (p.build.grazeScale > 1) for (const h of state.halo) h.heat = Math.max(0, h.heat - 0.08);
      state.events.push('graze');
      spark(state, b.x, b.y, '#ffffff', 4);
    }
    keep.push(b);
  }
  state.ebullets = state.mercy ? keep.filter((bl) => Math.hypot(bl.x - p.x, bl.y - p.y) > 220) : keep;
  state.mercy = false;
}

/** The player's shots and flung bullets fly, bounce (flung ones with Ricochet) and strike enemies. */
export function updatePlayerShots(state, dt) {
  const keep = [];
  for (const s of state.pshots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    let alive = s.life > 0;
    if (s.x < FIELD.margin || s.x > FIELD.width - FIELD.margin) {
      if (s.bounces > 0) { s.bounces -= 1; s.vx = -s.vx; } else alive = false;
    }
    if (s.y < FIELD.hudTop - 20 || s.y > FIELD.height - FIELD.margin) {
      if (s.bounces > 0) { s.bounces -= 1; s.vy = -s.vy; } else alive = false;
    }
    if (!alive) continue;
    for (const e of state.enemies) {
      if (e.hp <= 0 || (s.hitIds && s.hitIds.includes(e.id))) continue;
      if (Math.hypot(e.x - s.x, e.y - s.y) > e.r + s.r) continue;
      const absorbed = damageEnemy(state, e, s);
      if (absorbed || s.pierce <= 0) { alive = false; break; }
      s.pierce -= 1;
      (s.hitIds ??= []).push(e.id);
    }
    if (alive) keep.push(s);
  }
  state.pshots = keep;
}
