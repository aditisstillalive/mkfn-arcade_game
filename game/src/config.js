// Every tuning number, colour and font in one place. The arena is a fixed 1280x800 logical field
// (16:10); the renderer scales it to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 800, margin: 26, hudTop: 64 };

/** The simulation's fixed step: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  coreRadius: 9,
  speed: 340,
  accel: 3200,
  friction: 14,
  lives: 3,
  maxLives: 5,
  respawnShield: 2.2,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 0.9,
  fireInterval: 0.105,
  shotSpeed: 980,
  shotDamage: 1,
  spreadAngle: 0.16,
};

/** The halo: the ring that catches enemy bullets. */
export const HALO = {
  radius: 58,
  capacity: 12,
  orbitSpeed: 3.1,
  heatBase: 0.10,
  heatPerBullet: 0.012,
  flingSpeed: 860,
  flingSpread: 0.5,
  flingDamage: 3,
  flingPierce: 2,
  grazeBand: 22,
  grazePoints: 5,
};

export const SCORING = {
  comboWindow: 1.6,
  comboPerTier: 6,
  maxComboTier: 10,
  pointBlankRange: 120,
  pointBlankBonus: 1.5,
  noHitWaveBonus: 2500,
  gemValue: 10,
  gemMagnet: 150,
  firstExtraLife: 100000,
  extraLifeGrowth: 2.5,
};

/** Enemy guns hold fire while this many enemy bullets are already in the air: dense, never soup. */
export const BULLET_BUDGET = 320;

export const POWER = { duration: 9, dropChance: 0.075, pickupRadius: 26 };

export const PALETTE = {
  void: '#05060d',
  floor: '#0b0f1f',
  lattice: 'rgba(80,120,255,0.10)',
  rim: '#3df2ff',
  rimDim: 'rgba(61,242,255,0.25)',
  player: '#f4fbff',
  playerTrim: '#3df2ff',
  halo: '#ffd23f',
  haloHot: '#ff7a1a',
  haloCrit: '#ff2d55',
  shot: '#7cf7ff',
  orb: '#ff3fd2',
  shard: '#ff9b2f',
  needle: '#ff2d3c',
  gem: '#8bff6a',
  text: '#f4f6ff',
  muted: '#8f99c2',
  gold: '#ffd23f',
  danger: '#ff2d55',
  good: '#6dff9a',
};

export const FONT = '"Segoe UI", "DejaVu Sans", "Helvetica Neue", Arial, sans-serif';
export const MONO = '"DejaVu Sans Mono", "Consolas", "Menlo", monospace';

/** Where the high-score table lives between visits (this browser only). */
export const SCORES_KEY = 'haloclast.scores.v2';
