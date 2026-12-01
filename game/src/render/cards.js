// Upgrade card art: a small drawn vignette of what each upgrade does (ship, halo, shots), and the
// sector map strip that shows how far the run has come and where the bosses wait.
import { PALETTE, FONT } from '../config.js';
import { WAVES } from '../data/waves.js';

function dart(ctx, x, y, s, angle = -Math.PI / 2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.6, s * 0.65);
  ctx.lineTo(-s * 0.3, 0);
  ctx.lineTo(-s * 0.6, -s * 0.65);
  ctx.closePath();
  ctx.fillStyle = '#f4fbff';
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerTrim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function orbit(ctx, x, y, r, n, color, t, dot = 4) {
  for (let i = 0; i < n; i += 1) {
    const a = t + (i / n) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, dot, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function ring(ctx, x, y, r, color, dash = [8, 5]) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function streak(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** One vignette per upgrade id, drawn around (x, y) inside a 60 px radius. */
const ART = {
  wideHalo(ctx, x, y, c, t) {
    ring(ctx, x, y, 26, 'rgba(255,255,255,0.25)');
    ring(ctx, x, y, 44, c);
    for (let i = 0; i < 4; i += 1) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      streak(ctx, x + Math.cos(a) * 30, y + Math.sin(a) * 30, x + Math.cos(a) * 40, y + Math.sin(a) * 40, c, 3);
    }
    dart(ctx, x, y, 13);
  },
  deepHalo(ctx, x, y, c, t) {
    ring(ctx, x, y, 38, 'rgba(255,210,63,0.5)');
    orbit(ctx, x, y, 38, 14, c, t);
    dart(ctx, x, y, 13);
  },
  coolCore(ctx, x, y, c, t) {
    ring(ctx, x, y, 38, 'rgba(124,247,255,0.5)');
    orbit(ctx, x, y, 38, 8, '#7cf7ff', t);
    for (let i = 0; i < 3; i += 1) {
      const a = i * Math.PI / 3;
      streak(ctx, x - Math.cos(a) * 18, y - Math.sin(a) * 18, x + Math.cos(a) * 18, y + Math.sin(a) * 18, c, 3);
    }
  },
  twinBarrel(ctx, x, y, c) {
    dart(ctx, x, y + 26, 14);
    for (const dx of [-7, 7]) for (let k = 0; k < 3; k += 1) streak(ctx, x + dx, y + 2 - k * 18, x + dx, y - 8 - k * 18, c, 3.5);
  },
  hotRounds(ctx, x, y, c) {
    dart(ctx, x, y + 26, 14);
    for (let k = 0; k < 3; k += 1) streak(ctx, x, y + 2 - k * 20, x, y - 12 - k * 20, '#ff9b2f', 7 - k);
  },
  quickTrigger(ctx, x, y, c) {
    dart(ctx, x, y + 26, 14);
    for (let k = 0; k < 6; k += 1) streak(ctx, x, y + 6 - k * 10, x, y + 1 - k * 10, c, 3);
  },
  burnDash(ctx, x, y, c) {
    for (let k = 0; k < 5; k += 1) {
      ctx.globalAlpha = 0.2 + k * 0.15;
      dart(ctx, x - 40 + k * 14, y + 14 - k * 4, 12, -0.3);
    }
    ctx.globalAlpha = 1;
    streak(ctx, x - 44, y + 26, x + 10, y + 10, '#ff7a1a', 4);
  },
  ricochet(ctx, x, y, c) {
    streak(ctx, x + 36, y - 44, x + 36, y + 44, 'rgba(255,255,255,0.4)', 3);
    ctx.strokeStyle = c;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x - 40, y + 30);
    ctx.lineTo(x + 34, y - 4);
    ctx.lineTo(x - 30, y - 34);
    ctx.stroke();
    ctx.setLineDash([]);
    orbit(ctx, x - 30, y - 34, 0, 1, c, 0, 6);
  },
  grazeEngine(ctx, x, y, c) {
    dart(ctx, x - 8, y + 8, 13);
    streak(ctx, x + 40, y - 40, x + 4, y + 30, 'rgba(255,63,210,0.6)', 2);
    orbit(ctx, x + 10, y + 16, 0, 1, '#ff3fd2', 0, 6);
    for (let i = 0; i < 5; i += 1) streak(ctx, x + 6, y + 6, x + 6 + Math.cos(i * 1.2) * 14, y + 6 + Math.sin(i * 1.2) * 14, '#ffffff', 2);
  },
  secondWind(ctx, x, y, c) {
    dart(ctx, x - 18, y + 6, 15);
    dart(ctx, x + 18, y + 6, 15);
    ctx.font = `900 28px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = c;
    ctx.fillText('+1', x, y - 22);
  },
};

export function drawUpgradeArt(ctx, id, x, y, color, t) {
  ctx.save();
  ctx.lineJoin = 'round';
  (ART[id] ?? ART.wideHalo)(ctx, x, y, color, t);
  ctx.restore();
}

/** The sector map: one node per authored wave, bosses as big diamonds, the current wave lit. */
export function drawSectorMap(ctx, current, x, y, w) {
  const n = WAVES.length;
  const step = w / (n - 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.rim;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + step * Math.min(n - 1, current - 1), y);
  ctx.stroke();
  for (let i = 0; i < n; i += 1) {
    const cx = x + i * step;
    const boss = WAVES[i].boss !== undefined;
    const done = i + 1 <= current;
    const r = boss ? 11 : 6;
    ctx.beginPath();
    if (boss) {
      ctx.moveTo(cx, y - r);
      ctx.lineTo(cx + r, y);
      ctx.lineTo(cx, y + r);
      ctx.lineTo(cx - r, y);
      ctx.closePath();
    } else {
      ctx.arc(cx, y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = done ? (boss ? PALETTE.gold : PALETTE.rim) : '#0a0d22';
    ctx.fill();
    ctx.strokeStyle = boss ? PALETTE.gold : PALETTE.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i + 1 === current + 1) {
      ctx.beginPath();
      ctx.arc(cx, y, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
  }
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR I', x, y + 26);
  ctx.textAlign = 'center';
  ctx.fillText('SECTOR II', x + step * 7, y + 26);
  ctx.textAlign = 'right';
  ctx.fillText(current >= n ? 'ENDLESS' : 'SECTOR III', x + w, y + 26);
}
