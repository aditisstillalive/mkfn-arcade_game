// The renderer: scales the 1280x800 field to the window (letterboxed), shakes the camera, and
// paints the layers in order: floor, telegraphs, loot, enemies, shots, halo, ship, enemy bullets
// on top (the nearest threat is always visible), effects, popups, HUD, then the overlay screen.
import { FIELD, FONT } from '../config.js';
import { ENEMY_KINDS } from '../data/enemies.js';
import { haloRadius } from '../player.js';
import { multiplier } from '../scoring.js';
import { paintBackdrop } from './backdrop.js';
import { drawEnemy, drawPlayer, drawHalo, drawEnemyBullet, drawPlayerShot, drawGem, drawPickup, drawWarp, glow } from './sprites.js';
import { drawHud } from './hud.js';
import { drawTitle, drawPaused, drawDraft, drawGameOver } from './screens.js';
import { drawEnemyIcon } from './sprites.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const floor = paintBackdrop();
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  /** Window pixel to field coordinates (for the mouse). */
  function toField(clientX, clientY) {
    const dpr = canvas.width / window.innerWidth;
    return { x: (clientX * dpr - ox) / scale, y: (clientY * dpr - oy) / scale };
  }

  function drawWorld(state, t, calm) {
    ctx.drawImage(floor, 0, 0);
    const p = state.player;
    // Telegraphs: charge lanes and sniper sight lines, brightening as the shot nears.
    for (const tg of state.telegraphs) {
      ctx.strokeStyle = tg.color;
      ctx.globalAlpha = 0.25 + tg.k * 0.6;
      ctx.lineWidth = tg.thin ? 1.5 + tg.k * 2 : 4 + tg.k * 10;
      ctx.setLineDash(tg.thin ? [10, 8] : []);
      ctx.beginPath();
      ctx.moveTo(tg.x, tg.y);
      ctx.lineTo(tg.x + Math.cos(tg.a) * tg.len, tg.y + Math.sin(tg.a) * tg.len);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    for (const w of state.warps) drawWarp(ctx, w, ENEMY_KINDS[w.kind].color);
    for (const g of state.gems) drawGem(ctx, g, t);
    for (const u of state.pickups) drawPickup(ctx, u);
    for (const e of state.enemies) drawEnemy(ctx, e, t, p);
    for (const s of state.pshots) drawPlayerShot(ctx, s);
    if (state.mode !== 'over' || state.hitstop > 0) {
      drawHalo(ctx, state, haloRadius(state), t, multiplier(state));
      drawPlayer(ctx, p, t);
    }
    for (const b of state.ebullets) drawEnemyBullet(ctx, b);
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.min(1, pt.life / 0.4);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    for (const r of state.rings) {
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 + (1 - k) * 5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * (0.2 + 0.8 * k), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'center';
    for (const pop of calm ? [] : state.popups) {
      ctx.globalAlpha = Math.min(1, pop.life / 0.3);
      ctx.font = `900 ${pop.size}px ${FONT}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,60,90,${state.flash * 0.35})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  /** Paint one frame. `view`: { screen, scores, over, best, t }. */
  function draw(state, view) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    ctx.setTransform(scale, 0, 0, scale, ox + sx * scale, oy + sy * scale);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, FIELD.width, FIELD.height);
    ctx.clip();
    drawWorld(state, view.t, view.screen === 'over');
    if (view.screen !== 'title') drawHud(ctx, state, view.best);
    if (view.screen === 'title') drawTitle(ctx, view.scores, view.t);
    else if (view.screen === 'paused') drawPaused(ctx);
    else if (state.mode === 'draft') drawDraft(ctx, state, view.t, drawEnemyIcon);
    else if (view.screen === 'over' && view.over) drawGameOver(ctx, state, view.over, view.t);
    ctx.restore();
  }

  return { draw, toField, glow };
}
