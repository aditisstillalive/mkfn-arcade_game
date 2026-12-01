// Particles and shockwave rings: pure decoration, capped so a boss death never stalls a frame.

const MAX_PARTICLES = 1400;

export function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count && state.particles.length < MAX_PARTICLES; i += 1) {
    const a = state.rng.next() * Math.PI * 2;
    const s = speed * (0.25 + state.rng.next() * 0.75);
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + state.rng.next() * 0.5, max: 0.85, color, size: 2 + state.rng.next() * 3 });
  }
}

export function spark(state, x, y, color, count) {
  burst(state, x, y, color, count, 180);
}

export function ring(state, x, y, color, radius, life) {
  state.rings.push({ x, y, color, radius, life, max: life });
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - Math.min(1, 2.6 * dt);
    p.vy *= 1 - Math.min(1, 2.6 * dt);
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.rings) r.life -= dt;
  state.rings = state.rings.filter((r) => r.life > 0);
}
