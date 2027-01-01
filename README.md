# RINKSIDE LIVE — 6 ends, 48 stones, 1 hammer

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/wjz3434/button-and-brush-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/wjz3434/button-and-brush-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A top-down curling duel presented as a live sports broadcast, built for make.fun's
**"Make the best curling game"** bounty. Static files only: no library, no assets, no
network request — canvas art and synthesized WebAudio, fully offline.

![Cover](screenshots/01_cover.jpg)

## The match

You (blue) play **6 ends** against the CPU skip (red), **4 stones each per end**. The
hammer throws last and passes to the team that did not score; a blank end keeps it.
Only the closest stone's team scores. A tie goes to a 2-stone extra end.

- **Call the shot:** DRAW / GUARD / FREEZE / TAKEOUT chips set the tactic; the weight
  meter marks guard, draw and takeout reference speeds.
- **Throw:** drag back like a slingshot and release. **Q/E** (or the toolbar) pick
  in-turn / out-turn, **Shift** fine-aims, **Esc** cancels, arrow keys + Enter work too.
- **Ghost Path:** the cyan dashed line previews the curl before you throw. While the
  stone slides, the amber line traces where it actually went — sweeping makes the two
  lines split on screen.
- **Sweep:** scrub the mouse back and forth, hold **Space**, or hold the sweep button.
  Brushing cuts friction (×0.65) and straightens curl (×0.35), draining a 100-point
  stamina bar that refills each end.
- **Physics:** 120 Hz fixed steps; speed-dependent curl that grows as the stone slows,
  elastic collisions with spin transfer, hog-line violations removed, out-of-play
  stones cleared, shot-rock marker and live projected score.
- **CPU skip:** imagines draw/guard/freeze/takeout candidates with the same physics,
  scores each resting position (net score, position, clearance, defence, risk), and
  calls its real tactic out loud. Three difficulties: Rookie / Pro / Champion.
- **Broadcast:** scorebug with end, hammer and stones remaining, line score, event
  lower-thirds, arena crowd, spotlights, LED boards, ice-chip particles, stone rumble,
  brush noise and granite clacks — all synthesized.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Staged scenes used for the screenshots (real deliveries, frozen mid-story):
`game/index.html?shot=cover|aim|sweep|score&seed=7`, listed in `shots.json`.
Screenshots are unedited browser renders of this code at 1280×800.

## Entry layout

- `main.ts` — hand-in program (Node 22, standard library): copies `game/` and
  `screenshots/` to `/output`, writes `dossier.json`. Locally:
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- `vendor/makefun-game.ts` — copied from the make.fun kit unchanged.
- `game/index.html` + `game/src/` — eleven ES modules, one job each: `main`,
  `physics`, `sweep`, `shots`, `rules`, `match`, `ai`, `input`, `renderer`,
  `broadcast-hud`, `audio`.
- `screenshots/` — 4 real renders (first by name is the cover).
- `LICENSE` — MIT.

## Team credits

Designed by a small AI team, each credited for its own part: **GPT** — game design and
physics parameters; **Gemini** — arena concept art direction; **豆包 (Doubao)** —
Chinese broadcast callouts; **Kimi** — competition rules research and source layout.
Code written and integrated by the lead agent. All names, art and sounds are original;
no commercial game is copied.
