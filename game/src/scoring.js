// Scoring: the multiplier (1 + bullets held in the halo + combo tier), the kill combo, floating
// score popups, extra ships at 100,000 points and each 2.5x after, and the loot on the floor (gems and power-ups).
import { SCORING, POWER, PLAYER } from './config.js';
import { applyPowerup } from './player.js';
import { POWERUPS } from './data/powerups.js';
import { spark } from './particles.js';

const MAX_POPUPS = 22;

/** The multiplier paid on a kill right now: every held bullet is +1, every combo tier +1 (up to 10). */
export function multiplier(state) {
  return 1 + state.halo.length + Math.min(SCORING.maxComboTier, Math.floor(state.combo / SCORING.comboPerTier));
}

export function popup(state, x, y, text, color, life = 0.9, size = 18) {
  // Small popups give way when the screen is busy; big ones (bonuses, warnings) always show.
  if (state.popups.length >= MAX_POPUPS && size < 24) return;
  state.popups.push({ x: Math.max(110, Math.min(1170, x)), y: Math.max(90, y), text, color, life, max: life, size });
}

/** Add points; with a position, show them floating there. */
export function addScore(state, points, x, y, color = '#ffffff', prefix = '') {
  const value = Math.round(points);
  state.score += value;
  if (x !== null && x !== undefined) popup(state, x, y, `${prefix}+${value.toLocaleString('en-US')}`, color, 0.9, value >= 5000 ? 26 : value >= 1000 ? 21 : 16);
  while (state.score >= state.nextLifeAt) {
    state.nextLifeAt = Math.round(state.nextLifeAt * SCORING.extraLifeGrowth);
    state.player.lives = Math.min(PLAYER.maxLives, state.player.lives + 1);
    popup(state, state.player.x, state.player.y - 90, 'EXTRA SHIP!', '#6dff9a', 1.6, 26);
    state.events.push('life');
  }
}

export function registerKill(state) {
  state.combo += 1;
  state.comboT = SCORING.comboWindow;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (state.combo > 0 && state.combo % SCORING.comboPerTier === 0) {
    popup(state, state.player.x + 70, state.player.y - 30, `CHAIN ${state.combo}!`, '#ff4fd8', 1.1, 24);
    state.events.push('combo');
  }
}

export function updateScoring(state, dt) {
  if (state.comboT > 0) {
    state.comboT -= dt;
    if (state.comboT <= 0) state.combo = 0;
  }
  state.maxMult = Math.max(state.maxMult, multiplier(state));
  for (const p of state.popups) {
    p.life -= dt;
    p.y -= 34 * dt;
  }
  state.popups = state.popups.filter((p) => p.life > 0);
}

/** Gems drift, get pulled in near the ship, and pay out; power-ups wait to be picked up. */
export function updateLoot(state, dt) {
  const p = state.player;
  const keep = [];
  for (const g of state.gems) {
    g.life -= dt;
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    const d = Math.hypot(dx, dy) || 1;
    if (g.homing || d < SCORING.gemMagnet) {
      const pull = g.homing ? 1400 : 900;
      g.vx += (dx / d) * pull * dt;
      g.vy += (dy / d) * pull * dt;
    }
    g.vx *= 1 - Math.min(1, 3 * dt);
    g.vy *= 1 - Math.min(1, 3 * dt);
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (d < 20) {
      addScore(state, SCORING.gemValue * multiplier(state) * g.value, null, null);
      state.events.push('gem');
      continue;
    }
    if (g.life > 0) keep.push(g);
  }
  state.gems = keep;
  state.pickups = state.pickups.filter((u) => {
    u.life -= dt;
    u.t += dt;
    if (Math.hypot(p.x - u.x, p.y - u.y) < POWER.pickupRadius + 12) {
      applyPowerup(state, u.kind);
      popup(state, u.x, u.y - 26, `${POWERUPS[u.kind].label}!`, POWERUPS[u.kind].color, 1.2, 24);
      spark(state, u.x, u.y, POWERUPS[u.kind].color, 14);
      return false;
    }
    return u.life > 0;
  });
}
