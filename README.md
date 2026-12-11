[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/lcr126/pinball-game-lcr/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/lcr126/pinball-game-lcr/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

# Comet Tail Pinball

An original pinball game for the [make.fun best pinball game bounty](https://make.fun/bounty/best-pinball-game-20261208-1600): a comet-ball streaks around a starfield table with Nova bumpers, STAR targets, two ramps, a Solar Spinner, rollover lanes, multiball and a score worth chasing.

## How to play

- **Z / ←** — left flipper
- **/ / →** — right flipper
- **Hold Space** — charge the plunger, release to launch
- **P** — pause, **R** — restart, **M** — mute
- Mouse or touch: tap the left or right half of the screen for the flippers; hold the plunger lane to charge.

## Scoring

| Shot | Points |
|---|---|
| Nova bumper | 100 |
| Slingshot | 50 |
| Star target | 250 |
| Comet Loop ramp | 500 |
| Meteor Ramp | 500 |
| Solar spinner | 25 |
| Orbit lane | 150 |
| Skill shot | 1,000 |
| STAR complete | 2,500 |
| Jackpot (multiball) | 2,500 |

Complete the five STAR targets to light METEOR, then hit a ramp to start the Meteor Shower multiball. Complete all three orbit lanes to raise the multiplier (up to ×5). Extra ball at 50,000. Three balls per game; the first 8 seconds after each launch the ball is saved from the drain.

## Running it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
```

No build step, no network requests, no external assets — every sound is synthesized in code.

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `buildDossier`.
- `game/` — the playable game as static files (`index.html` plus one clear job per source file under `game/src/`).
- `screenshots/` — 4 real renders of the game running in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
