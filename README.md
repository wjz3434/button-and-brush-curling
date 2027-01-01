# Button & Brush — Curling Duel

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/wjz3434/button-and-brush-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/wjz3434/button-and-brush-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original top-down curling game, built for make.fun's **"Make the best curling game"** bounty.
One static file, no library, no assets, no network request: all art is drawn on canvas and all
sound is synthesized with WebAudio.

![Cover](screenshots/1-start.jpg)

## The game

You (red) play a 6-end match against the house skip (yellow), 4 stones each per end.
The hammer throws last and passes to the team that did not score; a blank end keeps the hammer.

- **Throw:** drag back from your stone and release (slingshot), or fine-aim with ←/→, trim power
  with ↑/↓ and press Enter.
- **Curl:** slider or A/D sets the spin; the dotted line previews the curling path and the ghost
  stone shows where it should stop.
- **Sweep:** hold Space (or the Sweep button) while your stone slides — the brush trail appears,
  friction drops and the line straightens.
- **Physics:** friction, speed-dependent curl (stones curl more as they slow), elastic stone
  collisions, takeouts, out-of-play removal, shot-rock marker.
- **Scoring:** after each end, the team with the closest stone to the button scores one point per
  stone closer than the opponent's best. End, hammer and score are always on screen; the match
  ends with a result banner and **New match** restarts.

The AI skip draws to the button and calls the takeout when your stone is counting.

## Run it

Open `game/index.html` in a desktop browser (offline, keyboard + mouse), or:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Staged scenes used for the screenshots: `game/index.html?shot=start|aim|play|end&seed=1`
(also `?demo`). Screenshots are real renders of this code, listed in `shots.json`.

## Entry layout

- `main.ts` — hand-in program (Node 22): copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored library. Locally:
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- `vendor/makefun-game.ts` — copied from the make.fun kit unchanged.
- `game/index.html` — the whole game.
- `screenshots/` — 4 real renders (first by name is the cover).
- `LICENSE` — MIT.

All idea, art, sounds and names are original; no commercial game is copied.
