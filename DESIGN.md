# HALOCLAST: design notes

## What the judge sees (RULES: "The dossier", "The judge")
A contact sheet (cover fitted inside 768x480 on top, three small cells beneath) and a short source outline
(file paths, sizes, first declarations). Criteria in order, first difference decides:

1. Complete arcade game in the shots: score at the top, lives in a corner, wave number, game over with final score.
2. Fun and depth: one rule learned in ten seconds, readable escalation, scoring that pays for risk.
3. Feel and polish: instant restart, same-frame controls, a clear reason for every death.
4. Look and originality: bold readable sprites, high contrast, a signature look, nothing copied.
5. Structure: source split into files with one job each, named for what they do.

## The game
Twin-stick arena shooter on a 1280x800 field (16:10, the cover cell's own shape, so nothing is letterboxed).

**The one rule (original mechanic, "the halo"):** enemy bullets that pass through your halo ring without
touching your core are caught and orbit you. Each caught bullet adds +1 to the multiplier. Held bullets heat
up (white, amber, red) and, if held too long, break loose as hostile shots again. Right click flings the
whole halo toward the cursor as a piercing volley: kills by flung bullets pay x(bullets flung). Carrying
more is the risk; the payout is the reward.

Other scoring that pays for risk: graze points for near misses, a combo chain (kills inside 1.6 s),
point-blank kill bonus, no-hit wave bonus.

## Depth pillars (each gets one screenshot)
- **Cover (shot 1): the most intense moment.** Late wave, 15+ enemies of 4+ kinds, a dense bullet field, a
  full gold halo of caught bullets around the ship, a fling volley in flight, explosions, +score popups,
  COMBO and xMULT callouts, a power-up capsule on the floor, the full HUD (score top centre, lives top
  left, wave top right, halo/heat gauge, power-up timers). No empty background: hex-lattice floor, nebula,
  arena rim lights.
- **Shot 2: boss wave.** A named boss with a health bar and phase pips, its signature bullet pattern, new
  enemy kinds introduced that wave, wave banner.
- **Shot 3: upgrades.** The between-sector upgrade draft (3 cards, with ranks and stats) over the live arena,
  plus the build so far listed: proves a run-building layer.
- **Shot 4: game over.** FINAL SCORE large, the high-score table with the new entry highlighted, run stats
  (waves, kills, max multiplier, bullets caught, best combo, accuracy) and "R to restart".

## Content (data-driven, game/src/data/)
- enemies.js: 10 kinds, each a row (hp, speed, shape, colour, behaviour, weapon, score).
- bosses.js: 3 bosses with phases of bullet patterns.
- waves.js: 15 authored waves, then a generator that keeps escalating.
- powerups.js: 6 floor pickups. upgrades.js: 10 draft upgrades with ranks.

## Screenshots
Staged by `?shot=` URLs that start the real game at a wave and play it forward with a seeded autopilot,
then freeze: real renders of the game's own code (tools/shoot.mjs saves 1280x800 JPEGs under 256 KiB).
