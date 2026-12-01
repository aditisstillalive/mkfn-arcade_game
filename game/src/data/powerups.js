// Floor pickups dropped by kills. Timed ones last POWER.duration seconds; `instant` ones act once.
// `weight` is the drop odds against the others.

export const POWERUPS = {
  spread: { label: 'SPREAD', glyph: 'S', color: '#7cf7ff', weight: 5, info: 'three-way fire' },
  rapid: { label: 'RAPID', glyph: 'R', color: '#ffe14d', weight: 5, info: 'double fire rate' },
  aegis: { label: 'AEGIS', glyph: 'A', color: '#6dff9a', weight: 3, info: 'absorbs one hit' },
  chrono: { label: 'CHRONO', glyph: 'C', color: '#b48cff', weight: 3, info: 'enemy bullets at half speed' },
  magnet: { label: 'MAGNET', glyph: 'M', color: '#ffd23f', weight: 4, info: 'halo +50% radius' },
  nova: { label: 'NOVA', glyph: 'N', color: '#ff4fd8', weight: 2, instant: true, info: 'every enemy bullet becomes a gem' },
  life: { label: '1UP', glyph: '+', color: '#ffffff', weight: 0.5, instant: true, info: 'one more ship' },
};
