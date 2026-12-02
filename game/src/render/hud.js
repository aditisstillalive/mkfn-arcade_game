// The heads-up display: score and multiplier top centre, ships top left, wave top right, the
// boss bar, the halo/heat gauge, chain meter, power-up timers and the wave banner.
import { FIELD, FONT, PALETTE, POWER, SCORING } from '../config.js';
import { POWERUPS } from '../data/powerups.js';
import { multiplier } from '../scoring.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

function text(ctx, s, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function shipIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.6, s * 0.65);
  ctx.lineTo(-s * 0.3, 0);
  ctx.lineTo(-s * 0.6, -s * 0.65);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, state, best) {
  const W = FIELD.width;
  const p = state.player;
  ctx.textBaseline = 'alphabetic';
  // Top band.
  const band = ctx.createLinearGradient(0, 0, 0, FIELD.hudTop);
  band.addColorStop(0, 'rgba(3,4,12,0.95)');
  band.addColorStop(1, 'rgba(3,4,12,0.55)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, FIELD.hudTop - 8);

  // Ships, top left corner.
  text(ctx, 'SHIPS', 30, 22, 13, PALETTE.muted);
  for (let i = 0; i < Math.min(p.lives, 6); i += 1) shipIcon(ctx, 40 + i * 26, 42, 11, '#f4fbff');
  text(ctx, `×${p.lives}`, 40 + Math.min(p.lives, 6) * 26 + 2, 50, 24, '#f4fbff');

  // Score, top centre, with the multiplier beside it.
  text(ctx, 'SCORE', W / 2, 17, 12, PALETTE.muted, 'center');
  text(ctx, fmt(state.score), W / 2, 50, 36, '#ffffff', 'center', 900);
  const mult = multiplier(state);
  ctx.font = `900 36px ${FONT}`;
  const sw = ctx.measureText(fmt(state.score)).width;
  text(ctx, `×${mult}`, W / 2 + sw / 2 + 16, 50, 30, mult > 1 ? PALETTE.gold : PALETTE.muted, 'left', 900);
  text(ctx, `HI ${fmt(Math.max(best, state.score))}`, W / 2 - sw / 2 - 16, 48, 15, PALETTE.muted, 'right');

  // Wave, top right corner.
  text(ctx, 'WAVE', W - 30, 17, 12, PALETTE.muted, 'right');
  text(ctx, String(state.wave.number).padStart(2, '0'), W - 30, 52, 38, PALETTE.rim, 'right', 900);
  const waveLeft = state.wave.queue.length + state.warps.length + state.enemies.length;
  text(ctx, `${waveLeft} HOSTILE${waveLeft === 1 ? "" : "S"}`, W - 92, 50, 14, PALETTE.muted, "right");

  drawBossBar(ctx, state);
  if (state.mode === 'draft') return;
  drawHaloGauge(ctx, state);
  drawCombo(ctx, state);
  drawPowers(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
}

function drawBossBar(ctx, state) {
  const boss = state.enemies.find((e) => e.boss);
  if (!boss) return;
  const w = 560;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.hudTop + 8;
  text(ctx, boss.boss.name, x, y + 4, 15, boss.def.color, 'left', 900);
  text(ctx, `PHASE ${boss.phase + 1}/${boss.boss.phases.length}`, x + w, y + 4, 15, boss.phase > 0 ? PALETTE.gold : '#ffffff', 'right', 900);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x, y + 10, w, 12);
  ctx.fillStyle = boss.def.color;
  ctx.fillRect(x, y + 10, (w * Math.max(0, boss.hp)) / boss.maxHp, 12);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y + 10, w, 12);
  for (const ph of boss.boss.phases.slice(1)) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + w * ph.below - 1, y + 6, 3, 20);
  }
}

function drawHaloGauge(ctx, state) {
  const p = state.player;
  const x = 30;
  const y = FIELD.height - 58;
  const cap = p.build.haloCapacity;
  const held = state.halo.length;
  let heat = 0;
  for (const h of state.halo) heat = Math.max(heat, h.heat);
  ctx.fillStyle = 'rgba(3,4,12,0.7)';
  ctx.fillRect(x - 8, y - 22, 270, 56);
  text(ctx, p.haloOff > 0 ? 'HALO DOWN' : 'HALO', x, y - 4, 14, p.haloOff > 0 ? PALETTE.danger : PALETTE.gold, 'left', 900);
  text(ctx, `${held}/${cap}`, x + 254, y - 4, 18, '#fff', 'right', 900);
  const cell = 210 / cap;
  for (let i = 0; i < cap; i += 1) {
    ctx.fillStyle = i < held ? PALETTE.gold : 'rgba(255,255,255,0.14)';
    ctx.fillRect(x + i * cell, y + 4, cell - 2, 9);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y + 18, 210, 6);
  ctx.fillStyle = heat < 0.5 ? PALETTE.gold : heat < 0.8 ? PALETTE.haloHot : PALETTE.haloCrit;
  ctx.fillRect(x, y + 18, 210 * Math.min(1, heat), 6);
  text(ctx, 'HEAT', x + 216, y + 25, 11, heat > 0.8 ? PALETTE.danger : PALETTE.muted);
  if (heat > 0.8 && Math.floor(state.time * 8) % 2 === 0) text(ctx, 'FLING NOW!', x + 120, y - 30, 20, PALETTE.danger, 'center', 900);
}

function drawCombo(ctx, state) {
  if (state.combo < 2) return;
  const x = FIELD.width / 2;
  const y = FIELD.height - 46;
  ctx.fillStyle = 'rgba(3,4,12,0.7)';
  ctx.fillRect(x - 104, y - 26, 208, 46);
  text(ctx, `${state.combo} CHAIN`, x, y, 22, '#ff4fd8', 'center', 900);
  ctx.fillStyle = 'rgba(255,79,216,0.25)';
  ctx.fillRect(x - 90, y + 8, 180, 5);
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(x - 90, y + 8, 180 * (state.comboT / SCORING.comboWindow), 5);
}

function drawPowers(ctx, state) {
  const p = state.player;
  let x = FIELD.width - 34;
  const y = FIELD.height - 44;
  const dashReady = p.dashCd <= 0;
  ctx.fillStyle = 'rgba(3,4,12,0.7)';
  ctx.fillRect(x - 100, y - 4, 112, 30);
  text(ctx, dashReady ? 'DASH READY' : 'DASH', x, y + 16, 13, dashReady ? PALETTE.rim : PALETTE.muted, 'right', 900);
  x -= 110;
  for (const key of Object.keys(p.power)) {
    const left = p.power[key];
    if (left <= 0) continue;
    const def = POWERUPS[key];
    ctx.fillStyle = 'rgba(3,4,12,0.75)';
    ctx.fillRect(x - 84, y - 10, 88, 34);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 84, y - 10, 88, 34);
    text(ctx, def.label, x - 40, y + 7, 13, def.color, 'center', 900);
    ctx.fillStyle = def.color;
    ctx.fillRect(x - 80, y + 14, 80 * (left / POWER.duration), 5);
    x -= 96;
  }
}

function drawBanner(ctx, banner) {
  const a = Math.min(1, banner.t * 2, (2.6 - banner.t) * 4);
  ctx.globalAlpha = Math.max(0, a);
  const y = FIELD.height * 0.36;
  ctx.fillStyle = banner.boss ? 'rgba(80,0,20,0.55)' : 'rgba(0,10,40,0.5)';
  ctx.fillRect(0, y - 58, FIELD.width, 96);
  text(ctx, banner.title, FIELD.width / 2, y, 54, banner.boss ? PALETTE.danger : '#ffffff', 'center', 900);
  text(ctx, banner.sub, FIELD.width / 2, y + 30, 20, banner.boss || banner.fresh ? PALETTE.gold : PALETTE.rim, 'center', 800);
  ctx.globalAlpha = 1;
}
