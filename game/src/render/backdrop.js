// The arena floor, painted once to an offscreen canvas: a deep-space gradient, seeded nebula
// clouds, a hex lattice, a vignette and the neon rim with corner brackets.
import { FIELD, PALETTE } from '../config.js';
import { createRng } from '../rng.js';

export function paintBackdrop() {
  const c = document.createElement('canvas');
  c.width = FIELD.width;
  c.height = FIELD.height;
  const g = c.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;
  const rng = createRng(7);

  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070a1c');
  sky.addColorStop(1, '#0d0616');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  // Nebula: overlapping soft blobs in two cold and one warm hue.
  g.globalCompositeOperation = 'lighter';
  const hues = ['rgba(40,70,255,', 'rgba(150,40,255,', 'rgba(255,40,140,', 'rgba(0,200,255,'];
  for (let i = 0; i < 26; i += 1) {
    const x = rng.range(-100, W + 100);
    const y = rng.range(-100, H + 100);
    const r = rng.range(120, 380);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const hue = hues[i % hues.length];
    grad.addColorStop(0, `${hue}0.10)`);
    grad.addColorStop(1, `${hue}0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Stars.
  for (let i = 0; i < 260; i += 1) {
    g.fillStyle = `rgba(255,255,255,${rng.range(0.15, 0.7).toFixed(2)})`;
    const s = rng.next() < 0.1 ? 2 : 1;
    g.fillRect(rng.range(0, W), rng.range(0, H), s, s);
  }
  g.globalCompositeOperation = 'source-over';

  // Hex lattice.
  const size = 34;
  const hw = Math.sqrt(3) * size;
  g.strokeStyle = PALETTE.lattice;
  g.lineWidth = 1;
  for (let row = -1; row * size * 1.5 < H + size; row += 1) {
    for (let col = -1; col * hw < W + hw; col += 1) {
      const cx = col * hw + (row % 2 ? hw / 2 : 0);
      const cy = row * size * 1.5;
      g.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        const px = cx + Math.cos(a) * size;
        const py = cy + Math.sin(a) * size;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }
  }

  // Vignette.
  const vig = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);

  // Rim: the arena edge, with glowing corner brackets.
  const m = FIELD.margin;
  const top = FIELD.hudTop - 8;
  g.strokeStyle = PALETTE.rimDim;
  g.lineWidth = 2;
  g.strokeRect(m, top, W - m * 2, H - top - m);
  g.strokeStyle = PALETTE.rim;
  g.lineWidth = 4;
  g.shadowColor = PALETTE.rim;
  g.shadowBlur = 14;
  const arm = 60;
  const corners = [[m, top, 1, 1], [W - m, top, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]];
  for (const [x, y, sx, sy] of corners) {
    g.beginPath();
    g.moveTo(x + sx * arm, y);
    g.lineTo(x, y);
    g.lineTo(x, y + sy * arm);
    g.stroke();
  }
  g.shadowBlur = 0;
  return c;
}
