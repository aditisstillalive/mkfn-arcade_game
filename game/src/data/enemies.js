// The enemy roster: one row per kind. Movement comes from `ai` (enemies.js), shooting from `gun`
// (a pattern in bullets.js), looks from `shape` and `color` (render/sprites.js). Bullet kinds:
// orb and shard can be caught by the halo; needle cannot and must be dodged.

export const ENEMY_KINDS = {
  mote: {
    label: 'MOTE', tip: 'swarms you', hp: 1, radius: 11, speed: 120, score: 50, color: '#5dff8f', shape: 'tri',
    ai: 'chase', intro: 1,
  },
  skitter: {
    label: 'SKITTER', tip: 'zigzags in fast', hp: 2, radius: 12, speed: 250, score: 90, color: '#ffe14d', shape: 'diamond',
    ai: 'zigzag', intro: 2,
  },
  pulsar: {
    label: 'PULSAR', tip: 'rings of catchable orbs', hp: 5, radius: 17, speed: 70, score: 180, color: '#ff4fd8', shape: 'ring',
    ai: 'orbit', range: 300, gun: { pattern: 'ring', every: 2.4, count: 10, speed: 170, bullet: 'orb' }, intro: 1,
  },
  lancer: {
    label: 'LANCER', tip: 'telegraphs, then charges', hp: 4, radius: 15, speed: 90, score: 220, color: '#ff8a3d', shape: 'arrow',
    ai: 'charge', chargeSpeed: 720, windup: 0.75, intro: 3,
  },
  splitter: {
    label: 'SPLITTER', tip: 'bursts into motes', hp: 9, radius: 24, speed: 60, score: 260, color: '#47e5ff', shape: 'hex',
    ai: 'drift', splitInto: 'mote', splitCount: 4,
    gun: { pattern: 'aimed', every: 2.0, count: 3, spread: 0.32, speed: 210, bullet: 'shard' }, intro: 4,
  },
  warden: {
    label: 'WARDEN', tip: 'shield blocks shots, not flings', hp: 12, radius: 20, speed: 75, score: 340, color: '#b48cff', shape: 'shield',
    ai: 'face', shieldArc: 1.6,
    gun: { pattern: 'burst', every: 1.7, count: 4, speed: 260, bullet: 'shard' }, intro: 6,
  },
  spiraler: {
    label: 'SPIRALER', tip: 'spins a bullet spiral', hp: 14, radius: 21, speed: 35, score: 400, color: '#ff5d73', shape: 'star',
    ai: 'anchor', gun: { pattern: 'spiral', every: 0.09, arms: 3, turn: 0.21, speed: 165, bullet: 'orb' }, intro: 7,
  },
  leech: {
    label: 'LEECH', tip: 'eats your held bullets', hp: 3, radius: 13, speed: 210, score: 300, color: '#c7ff3d', shape: 'pod',
    ai: 'leech', intro: 8,
  },
  sniper: {
    label: 'SNIPER', tip: 'red needles: uncatchable', hp: 6, radius: 15, speed: 80, score: 360, color: '#ff2d3c', shape: 'eye',
    ai: 'keepAway', range: 420, gun: { pattern: 'needle', every: 2.3, aim: 0.9, speed: 620, bullet: 'needle' }, intro: 9,
  },
  brood: {
    label: 'BROOD', tip: 'hatches motes', hp: 22, radius: 28, speed: 40, score: 650, color: '#3dffc8', shape: 'pod2',
    ai: 'drift', spawns: 'mote', spawnEvery: 2.6,
    gun: { pattern: 'ring', every: 3.2, count: 14, speed: 140, bullet: 'orb' }, intro: 11,
  },
};

/** Bullet looks and rules: radius, colour, whether the halo can catch it. */
export const BULLET_KINDS = {
  orb: { radius: 7, color: '#ff3fd2', catchable: true },
  shard: { radius: 6, color: '#ff9b2f', catchable: true },
  needle: { radius: 5, color: '#ff2d3c', catchable: false },
};
