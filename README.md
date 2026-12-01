[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aditisstillalive/mkfn-arcade_game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aditisstillalive/mkfn-arcade_game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# HALOCLAST

An original twin-stick arena arcade game for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

**The one rule:** enemy bullets that graze your halo are *caught* and orbit you. Every bullet you hold
raises your multiplier, but held bullets heat up and break loose. Fling them back (right click) before
they do: the more you carry, the bigger the payout and the closer you live to death.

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

Static files under `game/`, no build step, no network. `main.ts` hands the entry in (copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`).

## License

MIT, see [LICENSE](LICENSE).
