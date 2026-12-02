[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aditisstillalive/mkfn-arcade_game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aditisstillalive/mkfn-arcade_game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# HALOCLAST

An original twin-stick arena arcade game for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

**The one rule:** enemy bullets that graze your halo are *caught* and orbit you. Every bullet you hold
raises your multiplier, but held bullets heat up and break loose. Fling them back (right click) before
they do: the more you carry, the bigger the payout and the closer you live to death.

![HALOCLAST: wave 9, an 18-bullet counter-volley flung from the halo](screenshots/1-cover.jpg)

## What's in it

- **10 enemy kinds** (Mote, Skitter, Pulsar, Lancer, Splitter, Warden, Spiraler, Leech, Sniper, Brood), each
  with its own movement and gun; every new kind is announced the wave it arrives.
- **3 bosses** with three phases each (The Cinder Loom, The Lidless Engine, The Hollow Crown).
- **15 authored waves** in three sectors, then endless generated escalation.
- **Scoring that pays for risk:** multiplier = bullets held + chain tier; flung bullets pay the multiplier
  locked at the moment you fling; grazes, point-blank kills and no-hit waves pay extra.
- **7 power-ups** and a **10-card upgrade draft** with ranks, so each run is built differently.
- Fair deaths: telegraphed charges and sniper sight lines, a hit-stop with the cause named on screen and
  on the game-over screen; post-hit mercy clear; R restarts instantly.
- Synthesized sound (WebAudio, no files), local high-score table, run stats and a score-per-wave chart.

## Play

    node serve.ts          # then open http://localhost:8080

| Input | Action |
| --- | --- |
| WASD / arrows | move |
| mouse | aim |
| left mouse (hold) | fire |
| right mouse / E | fling the halo |
| Space / Shift | dash (brief invulnerability) |
| P / Esc | pause |
| R | instant restart |

Screenshots are real renders: `?shot=cover|boss|draft|over&seed=N` replays a seeded autopilot run of the
game and freezes on the scene; `node tools/shoot.mjs` takes all four (needs Playwright).

Static files under `game/`, no build step, no network. `main.ts` hands the entry in (copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`).

## License

MIT, see [LICENSE](LICENSE).
