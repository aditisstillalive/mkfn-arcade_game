// Enemies and bosses: spawning, the ten movement behaviours, guns with telegraphs, shields,
// boss phases and summons, taking damage and dying (score, gems, drops, splits).
import { FIELD, PLAYER, POWER, SCORING, BULLET_BUDGET } from './config.js';
import { ENEMY_KINDS } from './data/enemies.js';
import { BOSSES } from './data/bosses.js';
import { POWERUPS } from './data/powerups.js';
import { emitPattern } from './bullets.js';
import { hurtPlayer, haloRadius } from './player.js';
import { addScore, registerKill, multiplier, popup } from './scoring.js';
import { burst, ring, spark } from './particles.js';

let nextId = 1;

export function spawnEnemy(state, kind, x, y, hpScale = 1) {
  const def = ENEMY_KINDS[kind];
  const hp = Math.ceil(def.hp * hpScale);
  const e = {
    id: nextId++, kind, def, x, y, vx: 0, vy: 0, r: def.radius, hp, maxHp: hp, t: state.rng.next() * 10,
    angle: 0, flash: 0, guns: def.gun ? [{ gun: def.gun, timer: def.gun.every * (0.6 + state.rng.next()), mem: {} }] : [],
    mode: 'move', modeT: 0, boss: null, target: { x, y }, stolen: 0, spawnT: def.spawnEvery ?? 0,
  };
  state.enemies.push(e);
  return e;
}

export function spawnBoss(state, index, loop) {
  const def = BOSSES[index];
  const hp = Math.round(def.hp * (1 + loop * 0.6));
  const e = spawnEnemy(state, 'mote', FIELD.width / 2, FIELD.hudTop + 150);
  Object.assign(e, {
    kind: 'boss', def: { ...def, label: def.name, ai: 'boss' }, r: def.radius, hp, maxHp: hp, boss: def, phase: 0,
    guns: def.phases[0].guns.map((gun) => ({ gun, timer: 1.5, mem: {} })), summonT: 0, intro: 1.5,
  });
  return e;
}

const toPlayer = (state, e) => Math.atan2(state.player.y - e.y, state.player.x - e.x);

function steer(e, angle, speed, dt, sharp = 4) {
  e.vx += (Math.cos(angle) * speed - e.vx) * Math.min(1, sharp * dt);
  e.vy += (Math.sin(angle) * speed - e.vy) * Math.min(1, sharp * dt);
}

/** Movement by behaviour name: each one a few lines of steering. */
const BEHAVIOURS = {
  chase(state, e, dt) { steer(e, toPlayer(state, e), e.def.speed, dt, 2.5); },
  zigzag(state, e, dt) { steer(e, toPlayer(state, e) + Math.sin(e.t * 6) * 1.1, e.def.speed, dt, 5); },
  orbit(state, e, dt) {
    const p = state.player;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    const a = toPlayer(state, e) + (d > e.def.range ? 0.5 : Math.PI / 2 + (d < e.def.range - 60 ? 0.6 : 0));
    steer(e, a, e.def.speed * 1.6, dt, 2);
  },
  charge(state, e, dt) {
    e.modeT -= dt;
    if (e.mode === 'move') {
      steer(e, toPlayer(state, e), e.def.speed, dt, 3);
      if (e.modeT <= 0 && Math.hypot(state.player.x - e.x, state.player.y - e.y) < 460) {
        e.mode = 'windup'; e.modeT = e.def.windup; e.lock = toPlayer(state, e);
      }
    } else if (e.mode === 'windup') {
      e.vx *= 0.85; e.vy *= 0.85;
      state.telegraphs.push({ x: e.x, y: e.y, a: e.lock, len: 520, color: e.def.color, k: 1 - e.modeT / e.def.windup });
      if (e.modeT <= 0) { e.mode = 'dash'; e.modeT = 0.55; e.vx = Math.cos(e.lock) * e.def.chargeSpeed; e.vy = Math.sin(e.lock) * e.def.chargeSpeed; state.events.push('charge'); }
    } else if (e.mode === 'dash') {
      if (e.modeT <= 0) { e.mode = 'move'; e.modeT = 1.6; }
    }
  },
  drift(state, e, dt) { steer(e, toPlayer(state, e) + Math.sin(e.t * 0.7) * 1.2, e.def.speed, dt, 1.5); },
  face(state, e, dt) {
    steer(e, toPlayer(state, e), e.def.speed, dt, 2);
    let d = toPlayer(state, e) - e.angle;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    e.angle += Math.max(-1.1 * dt, Math.min(1.1 * dt, d));
  },
  anchor(state, e, dt) {
    if (e.mode === 'move') {
      e.target = { x: state.rng.range(200, FIELD.width - 200), y: state.rng.range(FIELD.hudTop + 120, FIELD.height - 160) };
      e.mode = 'go';
    }
    steer(e, Math.atan2(e.target.y - e.y, e.target.x - e.x), Math.min(e.def.speed * 3, Math.hypot(e.target.x - e.x, e.target.y - e.y)), dt, 2);
  },
  leech(state, e, dt) {
    const p = state.player;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (e.stolen >= 4) { steer(e, toPlayer(state, e) + Math.PI, e.def.speed, dt, 3); return; }
    steer(e, toPlayer(state, e) + (d < haloRadius(state) + 20 ? Math.PI / 2 : 0), e.def.speed, dt, 3);
    e.modeT -= dt;
    if (d < haloRadius(state) + 18 && state.halo.length > 0 && e.modeT <= 0) {
      state.halo.pop();
      e.stolen += 1;
      e.modeT = 0.3;
      e.hp += 1;
      spark(state, e.x, e.y, '#c7ff3d', 6);
      popup(state, e.x, e.y - 24, 'STOLEN', '#c7ff3d', 0.7, 16);
      state.events.push('steal');
    }
  },
  keepAway(state, e, dt) {
    const d = Math.hypot(state.player.x - e.x, state.player.y - e.y);
    const a = toPlayer(state, e) + (d < e.def.range ? Math.PI * 0.8 : 0.3);
    steer(e, a, e.def.speed, dt, 2);
  },
  boss(state, e, dt) {
    if (e.intro > 0) { e.intro -= dt; return; }
    const tx = FIELD.width / 2 + Math.sin(e.t * 0.45) * 380;
    const ty = FIELD.hudTop + 170 + Math.sin(e.t * 0.9) * 90;
    steer(e, Math.atan2(ty - e.y, tx - e.x), Math.min(e.def.speed * 2, Math.hypot(tx - e.x, ty - e.y)), dt, 1.5);
    const frac = e.hp / e.maxHp;
    const phases = e.boss.phases;
    if (e.phase + 1 < phases.length && frac < phases[e.phase + 1].below) {
      e.phase += 1;
      e.guns = phases[e.phase].guns.map((gun) => ({ gun, timer: 0.8, mem: {} }));
      state.ebullets.length = 0;
      ring(state, e.x, e.y, e.def.color, 520, 0.6);
      popup(state, e.x, e.y + e.r + 30, `PHASE ${e.phase + 1}`, e.def.color, 1.4, 30);
      state.events.push('phase');
      state.shake = 12;
    }
    const summon = phases[e.phase].summon;
    if (summon) {
      e.summonT += dt;
      if (e.summonT > summon.every) {
        e.summonT = 0;
        for (let i = 0; i < summon.count; i += 1) {
          const a = state.rng.next() * Math.PI * 2;
          state.warps.push({ kind: summon.kind, x: e.x + Math.cos(a) * 110, y: e.y + Math.sin(a) * 110, t: 0.6, hpScale: 1 });
        }
      }
    }
  },
};

export function updateEnemies(state, dt) {
  const p = state.player;
  const scale = state.wave ? state.wave.scale.bulletSpeed : 1;
  state.telegraphs.length = 0;
  for (const e of state.enemies) {
    e.t += dt;
    e.flash = Math.max(0, e.flash - dt * 6);
    BEHAVIOURS[e.def.ai](state, e, dt);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < FIELD.margin + e.r) { e.x = FIELD.margin + e.r; e.vx = Math.abs(e.vx); }
    if (e.x > FIELD.width - FIELD.margin - e.r) { e.x = FIELD.width - FIELD.margin - e.r; e.vx = -Math.abs(e.vx); }
    if (e.y < FIELD.hudTop + e.r) { e.y = FIELD.hudTop + e.r; e.vy = Math.abs(e.vy); }
    if (e.y > FIELD.height - FIELD.margin - e.r) { e.y = FIELD.height - FIELD.margin - e.r; e.vy = -Math.abs(e.vy); }
    if (e.def.ai !== 'face') e.angle = Math.atan2(e.vy, e.vx);
    if (e.boss && e.intro > 0) continue;
    for (const g of e.guns) {
      g.timer -= dt;
      const aim = toPlayer(state, e);
      if (g.gun.aim && g.timer < g.gun.aim) {
        state.telegraphs.push({ x: e.x, y: e.y, a: aim, len: 900, color: '#ff2d3c', k: 1 - g.timer / g.gun.aim, thin: true });
      }
      if (g.timer <= 0) {
        g.timer += g.gun.every;
        if (state.ebullets.length > BULLET_BUDGET * (e.boss ? 1.4 : 1)) continue;
        emitPattern(state, g.gun, e.x, e.y, aim, g.mem, scale, e.def.label.toLowerCase(), e.boss ? e.r * 0.9 : 0);
      }
    }
    if (e.def.spawns) {
      e.spawnT -= dt;
      if (e.spawnT <= 0) {
        e.spawnT = e.def.spawnEvery;
        state.warps.push({ kind: e.def.spawns, x: e.x + state.rng.range(-50, 50), y: e.y + state.rng.range(-50, 50), t: 0.5, hpScale: 1 });
      }
    }
    if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + PLAYER.coreRadius) {
      hurtPlayer(state, `${e.def.label.toLowerCase()} ${e.mode === 'dash' ? 'charge' : 'collision'}`);
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
}

/** Apply a shot to an enemy. Returns true when the shot is absorbed (a Warden's shield). */
export function damageEnemy(state, e, shot) {
  if (e.kind === 'warden' && !shot.fling) {
    let d = Math.atan2(shot.y - e.y, shot.x - e.x) - e.angle;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < e.def.shieldArc / 2) {
      spark(state, shot.x, shot.y, '#b48cff', 3);
      state.events.push('deflect');
      return true;
    }
  }
  e.hp -= shot.dmg;
  e.flash = 1;
  if (!shot.fling) state.stats.shotHits = (state.stats.shotHits ?? 0) + 1;
  spark(state, shot.x, shot.y, shot.fling ? '#ffd23f' : '#ffffff', 2);
  if (e.hp <= 0) killEnemy(state, e, shot);
  return false;
}

function killEnemy(state, e, shot) {
  const p = state.player;
  registerKill(state);
  const mult = shot.fling ? Math.max(shot.lockMult, multiplier(state)) : multiplier(state);
  const close = Math.hypot(p.x - e.x, p.y - e.y) < SCORING.pointBlankRange;
  const base = e.boss ? e.boss.score : e.def.score;
  const points = Math.round(base * mult * (close ? SCORING.pointBlankBonus : 1));
  addScore(state, points, e.x, e.y - e.r - 8, shot.fling ? '#ffd23f' : '#ffffff', close ? 'POINT BLANK ' : '');
  state.stats.kills += 1;
  state.events.push(e.boss ? 'bossdie' : e.r > 20 ? 'boom' : 'pop');
  burst(state, e.x, e.y, e.def.color, e.boss ? 160 : 14 + e.r, e.boss ? 520 : 260);
  burst(state, e.x, e.y, '#ffffff', e.boss ? 40 : 6, 200);
  ring(state, e.x, e.y, e.def.color, e.r * (e.boss ? 9 : 3.2), e.boss ? 0.9 : 0.3);
  state.shake = Math.max(state.shake, e.boss ? 26 : e.r > 20 ? 6 : 2);
  const gems = e.boss ? 40 : 1 + Math.floor(e.def.score / 120);
  for (let i = 0; i < gems; i += 1) {
    const a = state.rng.next() * Math.PI * 2;
    const s = state.rng.range(60, e.boss ? 380 : 160);
    state.gems.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 9, value: 1 });
  }
  if (e.boss) {
    state.stats.bossKills += 1;
    state.ebullets.length = 0;
    state.flash = 0.8;
    popup(state, e.x, e.y, `${e.boss.name} DESTROYED`, '#ffd23f', 2.4, 34);
  } else if (state.rng.chance(POWER.dropChance + (e.r > 20 ? 0.12 : 0))) {
    dropPowerup(state, e.x, e.y);
  }
  if (e.def.splitInto) {
    for (let i = 0; i < e.def.splitCount; i += 1) {
      const a = (i / e.def.splitCount) * Math.PI * 2;
      const child = spawnEnemy(state, e.def.splitInto, e.x + Math.cos(a) * 18, e.y + Math.sin(a) * 18);
      child.vx = Math.cos(a) * 240;
      child.vy = Math.sin(a) * 240;
    }
  }
}

export function dropPowerup(state, x, y) {
  const kinds = Object.keys(POWERUPS);
  let total = 0;
  for (const k of kinds) total += POWERUPS[k].weight;
  let roll = state.rng.next() * total;
  for (const k of kinds) {
    roll -= POWERUPS[k].weight;
    if (roll <= 0) {
      state.pickups.push({ x, y, kind: k, life: 12, t: 0 });
      return;
    }
  }
}
