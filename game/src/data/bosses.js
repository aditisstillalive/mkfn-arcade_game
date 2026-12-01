// The three sector bosses. Each phase starts when health falls below `below` (a fraction) and
// runs its guns in turn; every gun is a bullet pattern from bullets.js. After the third boss the
// cycle repeats with more health and faster bullets.

export const BOSSES = [
  {
    id: 'loom', name: 'THE CINDER LOOM', hp: 480, radius: 54, color: '#ff7a1a', shape: 'loom', score: 12000,
    speed: 40,
    phases: [
      { below: 1.0, guns: [{ pattern: 'spiral', every: 0.07, arms: 4, turn: 0.17, speed: 170, bullet: 'orb' }] },
      { below: 0.66, guns: [
        { pattern: 'spiral', every: 0.06, arms: 5, turn: -0.13, speed: 190, bullet: 'orb' },
        { pattern: 'aimed', every: 1.4, count: 5, spread: 0.5, speed: 300, bullet: 'needle' },
      ] },
      { below: 0.33, guns: [
        { pattern: 'ring', every: 0.9, count: 22, speed: 200, bullet: 'shard' },
        { pattern: 'needle', every: 1.1, aim: 0.6, speed: 680, bullet: 'needle' },
      ], summon: { kind: 'mote', every: 3, count: 3 } },
    ],
  },
  {
    id: 'oculus', name: 'THE LIDLESS ENGINE', hp: 760, radius: 50, color: '#47e5ff', shape: 'engine', score: 20000,
    speed: 70,
    phases: [
      { below: 1.0, guns: [
        { pattern: 'burst', every: 0.8, count: 6, speed: 280, bullet: 'shard' },
        { pattern: 'ring', every: 2.2, count: 18, speed: 160, bullet: 'orb' },
      ] },
      { below: 0.6, guns: [
        { pattern: 'wall', every: 1.6, count: 16, speed: 180, bullet: 'orb' },
        { pattern: 'spiral', every: 0.1, arms: 4, turn: 0.19, speed: 150, bullet: 'orb' },
        { pattern: 'needle', every: 0.9, aim: 0.5, speed: 720, bullet: 'needle' },
      ], summon: { kind: 'skitter', every: 4, count: 2 } },
      { below: 0.3, guns: [
        { pattern: 'flower', every: 0.12, petals: 6, turn: 0.31, speed: 210, bullet: 'orb' },
        { pattern: 'aimed', every: 1.0, count: 7, spread: 0.7, speed: 330, bullet: 'needle' },
      ] },
    ],
  },
  {
    id: 'crown', name: 'THE HOLLOW CROWN', hp: 1100, radius: 58, color: '#ffd23f', shape: 'crown', score: 32000,
    speed: 55,
    phases: [
      { below: 1.0, guns: [
        { pattern: 'flower', every: 0.1, petals: 8, turn: 0.23, speed: 190, bullet: 'orb' },
      ], summon: { kind: 'leech', every: 5, count: 2 } },
      { below: 0.65, guns: [
        { pattern: 'spiral', every: 0.05, arms: 6, turn: 0.11, speed: 200, bullet: 'shard' },
        { pattern: 'needle', every: 0.8, aim: 0.4, speed: 760, bullet: 'needle' },
      ] },
      { below: 0.35, guns: [
        { pattern: 'ring', every: 0.6, count: 28, speed: 220, bullet: 'orb' },
        { pattern: 'wall', every: 1.3, count: 20, speed: 230, bullet: 'needle' },
      ], summon: { kind: 'warden', every: 6, count: 1 } },
    ],
  },
];
