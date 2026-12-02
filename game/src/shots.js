// Staged screenshot scenes behind ?shot=cover|boss|draft|over. Each plays the real game from wave
// 1 with the autopilot (seeded, so it replays exactly), scores every frame of the stretch it is
// after, then replays the run to the best frame and freezes there. Nothing is drawn that the
// game itself did not produce.
import { STEP } from './config.js';
import { autopilotCommand } from './autopilot.js';
import { chooseUpgrade } from './director.js';
import { recordScore } from './highscores.js';

const PREFER = ['deepHalo', 'wideHalo', 'twinBarrel', 'coolCore', 'quickTrigger', 'hotRounds', 'secondWind', 'ricochet', 'grazeEngine', 'burnDash'];

/** How busy and readable a frame is: many kinds on screen, a full halo, loot and callouts. */
function intensity(s) {
  const p = s.player;
  if (s.mode !== 'play' || s.banner || p.inv > 0) return -1;
  const kinds = new Set(s.enemies.map((e) => e.kind)).size;
  const flung = s.pshots.filter((x) => x.fling).length;
  const offCentre = Math.hypot(p.x - 640, p.y - 440) > 330 ? 120 : 0;
  // Callouts on top of the ship would hide the star of the shot.
  const covered = s.popups.filter((u) => Math.abs(u.x - p.x) < 120 && Math.abs(u.y - p.y) < 70).length * 40;
  return kinds * 30 + Math.min(s.enemies.length, 30) * 12 + Math.min(s.ebullets.length, 240) * 0.5 + s.halo.length * 8
    + Math.min(flung, 20) * 2 + s.popups.length * 3 + s.pickups.length * 15 + (s.combo >= 6 ? 30 : 0) - offCentre - covered;
}

/** The cover wants a fling a beat old: a golden fan clear of the halo, already striking enemies. */
function counterVolley(s) {
  const p = s.player;
  const fan = s.pshots.filter((x) => x.fling);
  if (fan.length < 7) return -400;
  let out = 0;
  let striking = 0;
  for (const f of fan) {
    const d = Math.hypot(f.x - p.x, f.y - p.y);
    if (d > 90 && d < 380) out += 1;
    if (s.enemies.some((e) => Math.hypot(e.x - f.x, e.y - f.y) < e.r + 40)) striking += 1;
  }
  return out * 14 + Math.min(striking, 4) * 60 + (s.ebullets.length >= 60 ? 80 : -150);
}

/** How each scene drives the bot, which waves it rates, and how it rates a frame. */
const SCENES = {
  cover: {
    style: { flingHeat: 0.92, caution: 1.1 }, maxSteps: 60 * 420, untilWave: 13,
    rate: (s) => (s.wave.number < 8 ? -1 : intensity(s) + counterVolley(s)),
  },
  boss: {
    style: { flingHeat: 0.85, caution: 1.2 }, maxSteps: 60 * 420, untilWave: 11,
    rate: (s) => {
      const boss = s.enemies.find((e) => e.boss);
      if (!boss || boss.intro > 0 || s.wave.number !== 10 || boss.phase !== 1 || s.player.inv > 0) return -1;
      const frac = boss.hp / boss.maxHp;
      // The boss up and centre, its eye clear of its own spiral.
      if (s.ebullets.length < 90 || s.popups.some((u) => u.text.startsWith('PHASE'))) return 0;
      const placed = Math.abs(boss.x - 640) < 200 && boss.y > 190 && boss.y < 380 ? 700 : 0;
      const crowd = s.ebullets.filter((b) => Math.hypot(b.x - boss.x, b.y - boss.y) < boss.r + 10).length * 80;
      return placed - crowd + Math.min(s.ebullets.length, 300) * 2 + (boss.phase >= 1 ? 80 : 0) + (frac > 0.38 && frac < 0.62 ? 400 : 0) + s.halo.length * 8 + s.enemies.length * 6 + s.popups.length * 3;
    },
  },
  draft: {
    style: { flingHeat: 0.75, caution: 1.2 }, maxSteps: 60 * 600, stopAtDraft: 12,
    rate: () => -1,
  },
  over: {
    style: { flingHeat: 0.97, caution: 0.6 }, maxSteps: 60 * 1200, stopAtOver: true,
    rate: () => -1,
  },
};

function pickCard(state) {
  const cards = state.draft.cards;
  let best = 0;
  cards.forEach((id, i) => { if (PREFER.indexOf(id) < PREFER.indexOf(cards[best])) best = i; });
  return best;
}

/** Run the scene's bot for up to `limit` steps; returns the best-rated step, or stops early. */
function play(world, scene, limit) {
  const state = world.state;
  let bestStep = -1;
  let bestRate = -1;
  for (let i = 0; i < limit; i += 1) {
    if (state.mode === 'draft') {
      if (scene.stopAtDraft && state.wave.number >= scene.stopAtDraft) return { stop: i };
      chooseUpgrade(state, pickCard(state));
    }
    if (state.mode === 'over') {
      if (scene.stopAtOver && state.hitstop <= 0) return { stop: i };
    }
    if (scene.untilWave && state.wave.number >= scene.untilWave) break;
    world.step(STEP, autopilotCommand(state, scene.style));
    const r = scene.rate(state);
    if (r > bestRate) { bestRate = r; bestStep = i + 1; }
  }
  return { best: bestStep };
}

/** Stage scene `name` in `world`; returns the view to draw (screen, game-over table, best). */
export function stageShot(name, world, scores) {
  const scene = SCENES[name] ?? SCENES.cover;
  world.reset();
  const first = play(world, scene, scene.maxSteps);
  if (first.best !== undefined && first.best > 0) {
    world.reset();
    play(world, scene, first.best);
  }
  const state = world.state;
  state.shake = 0;
  if (state.mode === 'over') {
    const over = recordScore(scores, { name: 'YOU', score: state.score, wave: state.wave.number }, false);
    return { screen: 'over', over, best: over.table[0].score };
  }
  return { screen: 'play', over: null, best: scores[0].score };
}
