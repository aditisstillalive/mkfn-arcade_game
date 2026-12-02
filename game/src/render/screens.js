// Full-screen overlays: the title (over an attract-mode demo), pause, the upgrade draft cards,
// and the game-over screen with final score, run stats and the high-score table.
import { FIELD, FONT, MONO, PALETTE } from '../config.js';
import { UPGRADES } from '../data/upgrades.js';
import { drawUpgradeArt, drawSectorMap } from './cards.js';
import { ENEMY_KINDS } from '../data/enemies.js';
import { WAVES } from '../data/waves.js';
import { BOSSES } from '../data/bosses.js';

const W = FIELD.width;
const H = FIELD.height;
const fmt = (n) => Math.round(n).toLocaleString('en-US');

function text(ctx, s, x, y, size, color, align = 'center', weight = 800, font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(3,4,12,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function panel(ctx, x, y, w, h, edge) {
  ctx.fillStyle = 'rgba(8,10,28,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

/** The game's name in big chromed letters with a halo ring around the O. */
export function drawLogo(ctx, cx, cy, size, t) {
  const grad = ctx.createLinearGradient(0, cy - size, 0, cy);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#ffd23f');
  grad.addColorStop(1, '#ff4fd8');
  ctx.save();
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 24;
  text(ctx, 'HALOCLAST', cx, cy, size, grad, 'center', 900);
  ctx.restore();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 6]);
  ctx.lineDashOffset = -t * 40;
  ctx.beginPath();
  ctx.ellipse(cx, cy - size * 0.36, size * 3.1, size * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawTitle(ctx, scores, t) {
  veil(ctx, 0.62);
  drawLogo(ctx, W / 2, 230, 112, t);
  text(ctx, 'CATCH THEIR BULLETS IN YOUR HALO · HOLD THEM FOR MULTIPLIER · FLING THEM BACK', W / 2, 300, 20, PALETTE.rim);
  text(ctx, 'Hold too long and the halo bursts.', W / 2, 330, 18, PALETTE.muted, 'center', 600);
  const rows = [['WASD', 'move'], ['MOUSE', 'aim'], ['LEFT CLICK', 'fire'], ['RIGHT CLICK / E', 'fling halo'], ['SPACE / SHIFT', 'dash'], ['R', 'restart']];
  panel(ctx, 250, 370, 350, 250, PALETTE.rimDim);
  text(ctx, 'CONTROLS', 425, 400, 16, PALETTE.gold);
  rows.forEach(([k, v], i) => {
    text(ctx, k, 420, 434 + i * 30, 16, '#fff', 'right', 900);
    text(ctx, v, 436, 434 + i * 30, 16, PALETTE.muted, 'left', 600);
  });
  panel(ctx, 680, 370, 350, 250, PALETTE.rimDim);
  text(ctx, 'HIGH SCORES', 855, 400, 16, PALETTE.gold);
  scores.slice(0, 7).forEach((r, i) => {
    text(ctx, `${i + 1}. ${r.name}`, 710, 434 + i * 26, 16, '#fff', 'left', 800, MONO);
    text(ctx, fmt(r.score), 1000, 434 + i * 26, 16, PALETTE.rim, 'right', 800, MONO);
  });
  if (Math.floor(t * 2) % 2 === 0) text(ctx, 'CLICK OR PRESS ENTER TO START', W / 2, 680, 28, '#ffffff', 'center', 900);
  text(ctx, `${Object.keys(ENEMY_KINDS).length} ENEMY KINDS · 3 BOSSES · 15 WAVES, THEN ENDLESS`, W / 2, 730, 14, PALETTE.muted);
}

export function drawPaused(ctx) {
  veil(ctx, 0.6);
  text(ctx, 'PAUSED', W / 2, H / 2, 64, '#fff', 'center', 900);
  text(ctx, 'P / ESC to resume · R to restart', W / 2, H / 2 + 44, 20, PALETTE.muted);
}

/** Where the three draft cards sit, for drawing and for clicks. */
export function draftCardRects(count) {
  const w = 300;
  const h = 330;
  const gap = 40;
  const x0 = (W - (w * count + gap * (count - 1))) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: x0 + i * (w + gap), y: 212, w, h }));
}

/** The next authored wave's roster as sprite icons with counts; new kinds are flagged NEW. */
function drawIncoming(ctx, state, t, drawIcon) {
  const next = WAVES[state.wave.number];
  const x0 = 160;
  const y = 742;
  text(ctx, `INCOMING · WAVE ${state.wave.number + 1}`, x0, y - 26, 15, PALETTE.danger, 'left', 900);
  if (!next) { text(ctx, 'ENDLESS ESCALATION', x0, y + 8, 18, '#fff', 'left', 900); return; }
  if (next.boss !== undefined) {
    text(ctx, `BOSS: ${BOSSES[next.boss].name}`, x0 + 260, y - 26, 15, PALETTE.gold, 'left', 900);
  }
  const counts = new Map();
  for (const g of next.groups) counts.set(g.kind, (counts.get(g.kind) ?? 0) + g.count);
  let x = x0 + 18;
  for (const [kind, n] of counts) {
    const def = ENEMY_KINDS[kind];
    drawIcon(ctx, def, x, y, t);
    text(ctx, `×${n}`, x + 26, y + 7, 18, '#fff', 'left', 900);
    text(ctx, def.label, x - 14, y + 34, 11, def.color, 'left', 800);
    if (def.intro === state.wave.number + 1) text(ctx, 'NEW', x + 26, y - 14, 12, PALETTE.gold, 'left', 900);
    x += 150;
  }
}

export function drawDraft(ctx, state, t, drawIcon) {
  veil(ctx, 0.55);
  drawSectorMap(ctx, state.wave.number, 240, 84, W - 480);
  text(ctx, `WAVE ${state.wave.number} CLEAR · CHOOSE AN UPGRADE`, W / 2, 154, 40, '#fff', 'center', 900);
  text(ctx, 'press 1 · 2 · 3 or click a card', W / 2, 188, 18, PALETTE.muted, 'center', 600);
  const ranks = state.player.build.ranks;
  const rects = draftCardRects(state.draft.cards.length);
  state.draft.cards.forEach((id, i) => {
    const up = UPGRADES[id];
    const r = rects[i];
    const lift = 0;
    const hue = ['#7cf7ff', '#ffd23f', '#ff4fd8'][i];
    panel(ctx, r.x, r.y + lift, r.w, r.h, hue);
    ctx.fillStyle = hue;
    ctx.fillRect(r.x, r.y + lift, r.w, 6);
    text(ctx, `[${i + 1}]`, r.x + 18, r.y + lift + 38, 20, hue, 'left', 900);
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + lift + 110, 62, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = hue;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawUpgradeArt(ctx, id, r.x + r.w / 2, r.y + lift + 110, hue, t);
    text(ctx, up.name, r.x + r.w / 2, r.y + lift + 205, 26, '#fff', 'center', 900);
    text(ctx, up.text, r.x + r.w / 2, r.y + lift + 240, 16, PALETTE.muted, 'center', 600);
    const have = ranks[id] ?? 0;
    for (let k = 0; k < up.max; k += 1) {
      ctx.fillStyle = k < have ? hue : k === have ? '#fff' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(r.x + r.w / 2 - (up.max * 34) / 2 + k * 34, r.y + lift + 270, 28, 10);
    }
    text(ctx, `RANK ${have + 1} / ${up.max}`, r.x + r.w / 2, r.y + lift + 308, 15, hue, 'center', 900);
  });
  const owned = Object.keys(ranks);
  panel(ctx, 140, 562, W - 280, 220, PALETTE.rimDim);
  text(ctx, 'YOUR BUILD', 160, 590, 15, PALETTE.gold, 'left');
  if (owned.length === 0) text(ctx, 'no upgrades yet', 160, 622, 16, PALETTE.muted, 'left', 600);
  owned.forEach((id, i) => {
    // Each owned upgrade as a small copy of its card art, its rank in roman numerals beneath.
    const cx = 200 + i * 128;
    ctx.save();
    ctx.translate(cx, 628);
    ctx.scale(0.42, 0.42);
    drawUpgradeArt(ctx, id, 0, 0, PALETTE.rim, t);
    ctx.restore();
    text(ctx, `${UPGRADES[id].name} ${'I'.repeat(ranks[id])}`, cx, 668, 11, '#fff', 'center', 800);
  });
  const b = state.player.build;
  text(ctx, `halo size ${b.haloRadius} · holds ${b.haloCapacity} bullets · ${b.barrels} barrel${b.barrels > 1 ? 's' : ''} · shot damage ${b.shotDamage}`, W - 160, 590, 14, PALETTE.muted, 'right', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(160, 680, W - 320, 1);
  drawIncoming(ctx, state, t, drawIcon);
}

/** Bars of the points each cleared wave earned; boss waves in gold. */
function drawWaveChart(ctx, perWave, x, y, w, h) {
  text(ctx, 'SCORE PER WAVE', x, y, 13, PALETTE.gold, 'left', 900);
  if (!perWave.length) return;
  const top = Math.max(...perWave);
  const bw = Math.min(26, w / perWave.length);
  perWave.forEach((v, i) => {
    const bh = Math.max(2, ((h - 30) * v) / top);
    ctx.fillStyle = (i + 1) % 5 === 0 ? PALETTE.gold : PALETTE.rim;
    ctx.fillRect(x + i * bw, y + h - bh, bw - 3, bh);
  });
  text(ctx, `best wave ${fmt(top)}`, x + w, y, 12, PALETTE.muted, 'right', 700);
}

/** Game over: the final score large, why the run ended, run stats, and the high-score table. */
export function drawGameOver(ctx, state, over, t) {
  veil(ctx, 0.72);
  const s = state.stats;
  ctx.save();
  ctx.shadowColor = '#ff2d55';
  ctx.shadowBlur = 30;
  text(ctx, 'GAME OVER', W / 2, 150, 92, '#ff2d55', 'center', 900);
  ctx.restore();
  text(ctx, 'FINAL SCORE', W / 2, 205, 20, PALETTE.muted, 'center', 800);
  text(ctx, fmt(state.score), W / 2, 285, 84, '#ffd23f', 'center', 900);
  text(ctx, `Last hit: ${state.player.deathCause} · wave ${state.wave.number}`, W / 2, 325, 19, '#fff', 'center', 600);

  panel(ctx, 150, 360, 450, 330, PALETTE.rimDim);
  text(ctx, 'RUN STATS', 180, 394, 17, PALETTE.gold, 'left');
  const accuracy = s.fired ? Math.round((100 * (s.shotHits ?? 0)) / s.fired) : 0;
  const rows = [
    ['Waves cleared', s.waves], ['Enemies killed', s.kills], ['Bosses destroyed', s.bossKills],
    ['Max multiplier', `×${state.maxMult}`], ['Best chain', state.bestCombo], ['Bullets caught', s.caught],
    ['Bullets flung back', s.flung], ['Grazes', s.grazes], ['Halo bursts', s.bursts], ['Accuracy', `${accuracy}%`],
  ];
  rows.forEach(([k, v], i) => {
    const x = i < 5 ? 180 : 395;
    const y = 426 + (i % 5) * 25;
    text(ctx, k, x, y, 14, PALETTE.muted, 'left', 600);
    text(ctx, typeof v === 'number' ? fmt(v) : String(v), x + 195, y, 15, '#fff', 'right', 900, MONO);
  });
  drawWaveChart(ctx, s.waveScores, 180, 560, 390, 110);

  panel(ctx, 680, 360, 450, 330, PALETTE.rimDim);
  text(ctx, 'HIGH SCORES', 710, 394, 17, PALETTE.gold, 'left');
  over.table.forEach((r, i) => {
    const mine = i === over.place;
    if (mine) {
      ctx.fillStyle = 'rgba(255,210,63,0.18)';
      ctx.fillRect(694, 408 + i * 30, 422, 27);
    }
    const c = mine ? PALETTE.gold : '#fff';
    text(ctx, `${i + 1}.`, 730, 428 + i * 30, 18, c, 'right', 900, MONO);
    text(ctx, r.name, 744, 428 + i * 30, 18, c, 'left', 900, MONO);
    text(ctx, `W${r.wave}`, 900, 428 + i * 30, 15, PALETTE.muted, 'right', 700, MONO);
    text(ctx, fmt(r.score), 1100, 428 + i * 30, 18, mine ? PALETTE.gold : PALETTE.rim, 'right', 900, MONO);
  });
  if (over.place >= 0) text(ctx, `NEW HIGH SCORE · RANK ${over.place + 1}`, 905, 668, 15, PALETTE.gold, 'center', 900);
  if (Math.floor(t * 2) % 2 === 0) text(ctx, 'PRESS R, SPACE OR CLICK TO PLAY AGAIN', W / 2, 740, 26, '#fff', 'center', 900);
}
