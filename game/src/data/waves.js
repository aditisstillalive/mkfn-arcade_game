// The wave script. Waves 1-15 are authored (three sectors of five, each ending on a boss); after
// that `generateWave` keeps escalating from the same roster. A group is `count` of one kind,
// entering from `from` (edges, top, sides, corners, ring) starting `at` seconds in, `every`
// seconds apart. `draft: true` opens the upgrade draft after the wave is cleared.

export const SECTORS = ['OUTER RIM', 'GLASS TIDE', 'CROWN DEEP'];

export const WAVES = [
  { groups: [{ kind: 'mote', count: 10, at: 0.5, every: 0.5, from: 'edges' }, { kind: 'pulsar', count: 2, at: 4, every: 2, from: 'sides' }] },
  { groups: [{ kind: 'mote', count: 12, at: 0.5, every: 0.35, from: 'ring' }, { kind: 'skitter', count: 5, at: 3, every: 0.8, from: 'top' }, { kind: 'pulsar', count: 3, at: 5, every: 1.5, from: 'corners' }], draft: true },
  { groups: [{ kind: 'lancer', count: 4, at: 0.5, every: 1.2, from: 'sides' }, { kind: 'pulsar', count: 4, at: 2, every: 1.2, from: 'edges' }, { kind: 'skitter', count: 8, at: 5, every: 0.4, from: 'edges' }] },
  { groups: [{ kind: 'splitter', count: 3, at: 0.5, every: 2, from: 'top' }, { kind: 'mote', count: 16, at: 2, every: 0.25, from: 'ring' }, { kind: 'lancer', count: 4, at: 6, every: 1, from: 'corners' }, { kind: 'pulsar', count: 3, at: 7, every: 1, from: 'sides' }], draft: true },
  { boss: 0, groups: [{ kind: 'mote', count: 8, at: 6, every: 1.5, from: 'edges' }], draft: true },
  { groups: [{ kind: 'warden', count: 3, at: 0.5, every: 1.5, from: 'sides' }, { kind: 'skitter', count: 10, at: 2, every: 0.3, from: 'ring' }, { kind: 'pulsar', count: 5, at: 4, every: 0.8, from: 'edges' }] },
  { groups: [{ kind: 'spiraler', count: 2, at: 0.5, every: 3, from: 'corners' }, { kind: 'mote', count: 20, at: 1, every: 0.2, from: 'edges' }, { kind: 'lancer', count: 5, at: 5, every: 0.8, from: 'sides' }, { kind: 'warden', count: 2, at: 8, every: 1, from: 'top' }], draft: true },
  { groups: [{ kind: 'leech', count: 6, at: 0.5, every: 0.7, from: 'ring' }, { kind: 'pulsar', count: 6, at: 1.5, every: 0.6, from: 'edges' }, { kind: 'splitter', count: 3, at: 5, every: 1.2, from: 'corners' }, { kind: 'skitter', count: 10, at: 8, every: 0.3, from: 'edges' }] },
  { groups: [{ kind: 'sniper', count: 3, at: 0.5, every: 1.5, from: 'corners' }, { kind: 'warden', count: 3, at: 2, every: 1.5, from: 'sides' }, { kind: 'spiraler', count: 2, at: 5, every: 2, from: 'top' }, { kind: 'mote', count: 24, at: 3, every: 0.2, from: 'ring' }], draft: true },
  { boss: 1, groups: [{ kind: 'pulsar', count: 4, at: 4, every: 3, from: 'corners' }], draft: true },
  { groups: [{ kind: 'brood', count: 2, at: 0.5, every: 2, from: 'sides' }, { kind: 'sniper', count: 3, at: 3, every: 1, from: 'corners' }, { kind: 'lancer', count: 6, at: 5, every: 0.6, from: 'edges' }, { kind: 'leech', count: 6, at: 7, every: 0.5, from: 'ring' }] },
  { groups: [{ kind: 'spiraler', count: 3, at: 0.5, every: 1.5, from: 'corners' }, { kind: 'warden', count: 4, at: 2, every: 1, from: 'edges' }, { kind: 'skitter', count: 16, at: 4, every: 0.2, from: 'ring' }, { kind: 'pulsar', count: 6, at: 7, every: 0.5, from: 'sides' }], draft: true },
  { groups: [{ kind: 'brood', count: 3, at: 0.5, every: 1.5, from: 'top' }, { kind: 'sniper', count: 4, at: 2, every: 0.8, from: 'corners' }, { kind: 'splitter', count: 4, at: 4, every: 1, from: 'sides' }, { kind: 'leech', count: 8, at: 7, every: 0.4, from: 'edges' }] },
  { groups: [{ kind: 'warden', count: 5, at: 0.5, every: 0.8, from: 'ring' }, { kind: 'spiraler', count: 3, at: 2, every: 1, from: 'edges' }, { kind: 'lancer', count: 8, at: 4, every: 0.4, from: 'corners' }, { kind: 'mote', count: 30, at: 5, every: 0.12, from: 'ring' }], draft: true },
  { boss: 2, groups: [{ kind: 'sniper', count: 2, at: 6, every: 4, from: 'corners' }], draft: true },
];

const LATE_KINDS = ['mote', 'skitter', 'pulsar', 'lancer', 'splitter', 'warden', 'spiraler', 'leech', 'sniper', 'brood'];
const ENTRIES = ['edges', 'top', 'sides', 'corners', 'ring'];

/** Wave `number` (1-based) for any number: the authored script first, then generated escalation. */
export function waveFor(number, rng) {
  if (number <= WAVES.length) return WAVES[number - 1];
  const loop = number - WAVES.length;
  if (number % 5 === 0) return { boss: (number / 5 - 1) % 3, groups: [{ kind: rng.pick(LATE_KINDS), count: 4 + loop, at: 4, every: 1.5, from: 'corners' }], draft: true };
  const groups = [];
  const size = 4 + Math.min(4, Math.floor(loop / 2));
  for (let index = 0; index < size; index += 1) {
    const kind = rng.pick(LATE_KINDS);
    const heavy = kind === 'brood' || kind === 'spiraler' || kind === 'warden';
    groups.push({ kind, count: heavy ? 2 + Math.floor(loop / 3) : 6 + loop, at: 0.5 + index * 2.2, every: heavy ? 1.2 : 0.3, from: rng.pick(ENTRIES) });
  }
  return { groups, draft: number % 2 === 0 };
}

/** Health and bullet-speed scale for a wave number: flat through the script, then rising. */
export function waveScale(number) {
  const over = Math.max(0, number - WAVES.length);
  return { hp: 1 + over * 0.12 + (number > 5 ? 0.1 : 0) + (number > 10 ? 0.15 : 0), bulletSpeed: 1 + Math.min(0.6, over * 0.04) };
}

export function sectorName(number) {
  const index = Math.floor((number - 1) / 5);
  const name = SECTORS[index % SECTORS.length];
  return index < SECTORS.length ? `SECTOR ${['I', 'II', 'III'][index]} · ${name}` : `DEEP LOOP ${index - 2} · ${name}`;
}
