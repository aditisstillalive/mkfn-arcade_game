// The world: one state object and the fixed-step update that runs every subsystem in order.
// Rendering only reads this state; input arrives as a plain command object each step.
import { FIELD, PLAYER, HALO, SCORING } from './config.js';
import { createRng } from './rng.js';
import { baseBuild } from './data/upgrades.js';
import { updatePlayer, updateHalo } from './player.js';
import { updateEnemies } from './enemies.js';
import { updateEnemyBullets, updatePlayerShots } from './bullets.js';
import { updateDirector, startWave } from './director.js';
import { updateScoring, updateLoot } from './scoring.js';
import { updateParticles } from './particles.js';

/** A command with every control released: what the world sees when nobody is steering. */
export const IDLE_COMMAND = { moveX: 0, moveY: 0, aimX: FIELD.width / 2, aimY: 0, fire: false, fling: false, dash: false };

export function createWorld(seed) {
  const state = {};
  function reset(startWave_ = 1) {
    const rng = createRng(seed);
    Object.assign(state, {
      seed, rng, time: 0, mode: 'play', overT: 0,
      player: {
        x: FIELD.width / 2, y: FIELD.height / 2 + 60, vx: 0, vy: 0, aim: -Math.PI / 2,
        lives: PLAYER.lives, inv: PLAYER.respawnShield, dashT: 0, dashCd: 0, fireCd: 0,
        haloOff: 0, power: {}, build: baseBuild(PLAYER, HALO), deathCause: '', trail: [],
      },
      halo: [], haloSpin: 0,
      enemies: [], warps: [], ebullets: [], pshots: [], gems: [], pickups: [],
      particles: [], popups: [], rings: [], telegraphs: [],
      score: 0, combo: 0, comboT: 0, bestCombo: 0, maxMult: 1, nextLifeAt: SCORING.firstExtraLife,
      stats: { kills: 0, caught: 0, flung: 0, fired: 0, hits: 0, grazes: 0, bursts: 0, bossKills: 0, pickups: 0, waves: 0, waveScores: [], scoreAtWave: 0 },
      wave: null, draft: null, banner: null,
      shake: 0, hitstop: 0, flash: 0, events: [],
    });
    startWave(state, startWave_);
  }

  /** Advance one fixed step with `command` (see IDLE_COMMAND). */
  function step(dt, command) {
    state.events.length = 0;
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 30);
    state.flash = Math.max(0, state.flash - dt * 2.5);
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }
    if (state.mode === 'over') {
      state.overT += dt;
      updateParticles(state, dt);
      return;
    }
    if (state.mode === 'draft') {
      updateParticles(state, dt);
      updateScoring(state, dt);
      return;
    }
    updateDirector(state, dt);
    updatePlayer(state, command, dt);
    updateEnemies(state, dt);
    updatePlayerShots(state, dt);
    updateEnemyBullets(state, dt);
    updateHalo(state, dt);
    updateLoot(state, dt);
    updateScoring(state, dt);
    updateParticles(state, dt);
  }

  reset();
  return { state, reset, step };
}
