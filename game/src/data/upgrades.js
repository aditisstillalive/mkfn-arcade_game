// The upgrade draft: after some waves the player picks one of three cards. Each upgrade has up to
// `max` ranks; `apply` changes the player's build (read by player.js every step).

export const UPGRADES = {
  wideHalo: { name: 'WIDE HALO', icon: 'O', max: 3, text: 'Halo radius +14', apply: (b) => { b.haloRadius += 14; } },
  deepHalo: { name: 'DEEP HALO', icon: '#', max: 3, text: 'Halo holds +6 bullets', apply: (b) => { b.haloCapacity += 6; } },
  coolCore: { name: 'COOL CORE', icon: '*', max: 3, text: 'Held bullets heat 22% slower', apply: (b) => { b.heatScale *= 0.78; } },
  twinBarrel: { name: 'TWIN BARREL', icon: '=', max: 2, text: '+1 parallel shot', apply: (b) => { b.barrels += 1; } },
  hotRounds: { name: 'HOT ROUNDS', icon: '!', max: 3, text: 'Shots deal +1 damage', apply: (b) => { b.shotDamage += 1; } },
  quickTrigger: { name: 'QUICK TRIGGER', icon: '>', max: 3, text: 'Fire rate +18%', apply: (b) => { b.fireRate *= 1.18; } },
  burnDash: { name: 'BURN DASH', icon: '~', max: 2, text: 'Dash cools 30% faster and burns', apply: (b) => { b.dashCooldown *= 0.7; b.dashBurn += 4; } },
  ricochet: { name: 'RICOCHET FLING', icon: '%', max: 2, text: 'Flung bullets bounce +2 walls', apply: (b) => { b.flingBounces += 2; } },
  grazeEngine: { name: 'GRAZE ENGINE', icon: '^', max: 3, text: 'Graze pays x2 and cools halo', apply: (b) => { b.grazeScale *= 2; } },
  secondWind: { name: 'SECOND WIND', icon: '+', max: 2, text: '+1 ship now', apply: (b, player) => { player.lives += 1; } },
};

/** A fresh build: what the player has before any upgrade. */
export function baseBuild(player, halo) {
  return {
    haloRadius: halo.radius,
    haloCapacity: halo.capacity,
    heatScale: 1,
    barrels: 1,
    shotDamage: player.shotDamage,
    fireRate: 1,
    dashCooldown: player.dashCooldown,
    dashBurn: 0,
    flingBounces: 0,
    grazeScale: 1,
    ranks: {},
  };
}
