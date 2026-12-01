// The wave director: turns a wave's script into timed warp-ins at the arena's edges, brings in
// bosses, declares a wave clear (bonus, bullets cashed in as gems), and opens the upgrade draft.
import { FIELD, SCORING } from './config.js';
import { waveFor, waveScale, sectorName } from './data/waves.js';
import { UPGRADES } from './data/upgrades.js';
import { BOSSES } from './data/bosses.js';
import { ENEMY_KINDS } from './data/enemies.js';
import { spawnEnemy, spawnBoss } from './enemies.js';
import { addScore, popup } from './scoring.js';
import { ring } from './particles.js';

const W = FIELD.width;
const H = FIELD.height;
const M = FIELD.margin + 40;

/** Where a member of a group enters, by the group's `from`. */
function entryPoint(state, from, index, count) {
  const r = state.rng;
  switch (from) {
    case 'top': return { x: r.range(M, W - M), y: FIELD.hudTop + 40 };
    case 'sides': return { x: index % 2 ? W - M : M, y: r.range(FIELD.hudTop + 60, H - M) };
    case 'corners': {
      const c = index % 4;
      return { x: c % 2 ? W - M - 20 : M + 20, y: c < 2 ? FIELD.hudTop + 60 : H - M - 20 };
    }
    case 'ring': {
      const a = (index / count) * Math.PI * 2;
      return { x: W / 2 + Math.cos(a) * 520, y: (H + FIELD.hudTop) / 2 + Math.sin(a) * 300 };
    }
    default: {
      const side = r.int(0, 3);
      if (side === 0) return { x: r.range(M, W - M), y: FIELD.hudTop + 40 };
      if (side === 1) return { x: r.range(M, W - M), y: H - M };
      if (side === 2) return { x: M, y: r.range(FIELD.hudTop + 60, H - M) };
      return { x: W - M, y: r.range(FIELD.hudTop + 60, H - M) };
    }
  }
}

export function startWave(state, number) {
  const def = waveFor(number, state.rng);
  const queue = [];
  for (const g of def.groups) {
    for (let i = 0; i < g.count; i += 1) queue.push({ kind: g.kind, at: g.at + i * g.every, from: g.from, index: i, count: g.count });
  }
  queue.sort((a, b) => a.at - b.at);
  state.wave = { number, def, t: 0, queue, scale: waveScale(number), hit: false, clearT: -1, boss: def.boss ?? null };
  const bossName = def.boss !== undefined ? BOSSES[def.boss].name : null;
  const fresh = def.groups.map((g) => ENEMY_KINDS[g.kind]).find((k) => k.intro === number);
  const sub = bossName ?? (fresh ? `NEW THREAT: ${fresh.label} · ${fresh.tip}` : sectorName(number));
  state.banner = { title: bossName ? `WAVE ${number} · WARNING` : `WAVE ${number}`, sub, t: 2.6, boss: !!bossName, fresh: !!fresh };
  state.events.push(bossName ? 'warning' : 'wave');
  if (def.boss !== undefined) spawnBoss(state, def.boss, Math.floor((number - 1) / 15));
}

export function updateDirector(state, dt) {
  const w = state.wave;
  w.t += dt;
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  while (w.queue.length && w.queue[0].at <= w.t) {
    const q = w.queue.shift();
    const pt = entryPoint(state, q.from, q.index, q.count);
    // Never warp in on top of the ship.
    const p = state.player;
    if (Math.hypot(pt.x - p.x, pt.y - p.y) < 170) { pt.x = W - pt.x; pt.y = H + FIELD.hudTop - pt.y; }
    state.warps.push({ kind: q.kind, x: pt.x, y: pt.y, t: 0.8, hpScale: w.scale.hp });
  }
  for (const warp of state.warps) {
    warp.t -= dt;
    if (warp.t <= 0) {
      spawnEnemy(state, warp.kind, warp.x, warp.y, warp.hpScale);
      ring(state, warp.x, warp.y, '#ffffff', 40, 0.2);
    }
  }
  state.warps = state.warps.filter((wp) => wp.t > 0);

  const clear = w.queue.length === 0 && state.warps.length === 0 && state.enemies.length === 0;
  if (clear && w.clearT < 0) {
    w.clearT = 2.2;
    state.stats.waves = Math.max(state.stats.waves, w.number);
    state.stats.waveScores.push(state.score - (state.stats.scoreAtWave ?? 0));
    state.stats.scoreAtWave = state.score;
    for (const b of state.ebullets) state.gems.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 6, value: 1, homing: true });
    state.ebullets.length = 0;
    for (const g of state.gems) g.homing = true;
    const p = state.player;
    popup(state, W / 2, H / 2 - 40, `WAVE ${w.number} CLEAR`, '#6dff9a', 2, 40);
    if (!w.hit) {
      addScore(state, SCORING.noHitWaveBonus * w.number, null, null);
      popup(state, W / 2, H / 2 + 10, `NO-HIT BONUS +${(SCORING.noHitWaveBonus * w.number).toLocaleString('en-US')}`, '#ffd23f', 2, 26);
    }
    state.events.push('clear');
    ring(state, p.x, p.y, '#6dff9a', 700, 0.8);
  }
  if (w.clearT >= 0) {
    w.clearT -= dt;
    if (w.clearT < 0) {
      if (w.def.draft) openDraft(state);
      else startWave(state, w.number + 1);
    }
  }
}

/** Offer three upgrades the build has not maxed. */
export function openDraft(state) {
  const ranks = state.player.build.ranks;
  const pool = Object.keys(UPGRADES).filter((id) => (ranks[id] ?? 0) < UPGRADES[id].max);
  const cards = [];
  while (cards.length < 3 && pool.length) cards.push(pool.splice(state.rng.int(0, pool.length - 1), 1)[0]);
  state.draft = { cards, t: 0 };
  state.mode = 'draft';
  state.events.push('draft');
}

/** Take card `index` from the open draft and start the next wave. */
export function chooseUpgrade(state, index) {
  if (!state.draft || index < 0 || index >= state.draft.cards.length) return;
  const id = state.draft.cards[index];
  const up = UPGRADES[id];
  const build = state.player.build;
  build.ranks[id] = (build.ranks[id] ?? 0) + 1;
  up.apply(build, state.player);
  state.draft = null;
  state.mode = 'play';
  state.events.push('pick');
  popup(state, state.player.x, state.player.y - 60, `${up.name} ${'I'.repeat(build.ranks[id])}`, '#7cf7ff', 1.5, 24);
  startWave(state, state.wave.number + 1);
}
