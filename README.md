# Lullock — The Moon Dial

![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/aahcoba8-maker/makefun-lullock-20261129/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/aahcoba8-maker/makefun-lullock-20261129/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original, playable bedtime puzzle for desktop Chrome — no install,
no network. One session: a slow rotating puzzle. Turn the dial, settle Luma's
eight moon phases home, and the night gradually dims and quiets as you go.
When the last moon is home, the session closes on a short breathing cue:
breathe in for four, out for six, three slow breaths, then goodnight.

There is no score, no timer, no fail state and no fast action. The whole point
is a calm wind down for an adult who plays to switch off.

## How to play

Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Click a moon**, then click its neighbour, to swap them. A moon that lands
  on its matching ghost settles: a soft chime, a star lights, the night dims
  a step and the sound quiets a step.
- **Drag the dial** to turn it by hand. Resting the pointer on the dial holds
  it still while you place a moon.
- **Keyboard:** ←/→ move the cursor, Enter picks a moon up, ←/→ swaps it with
  its neighbour, Esc puts it down. **M** quiets the sound, **R** begins again.

## How it is built

- `game/src/config.js` — palette, geometry, timing, the fixed scramble.
- `game/src/random.js` — seeded generator for the night sky.
- `game/src/audio.js` — WebAudio synth: soft pad, settle chime, breath swell.
- `game/src/puzzle.js` — ring state, swaps, settling, the slow turn.
- `game/src/render.js` — the whole picture, drawn on one canvas.
- `game/src/breath.js` — the closing breathing cue (4s in / 6s out × 3).
- `game/src/input.js` — pointer and keyboard: turn the dial, settle a moon.
- `game/src/shots.js` — deterministic `?shot=1..4` staging for screenshots.
- `game/src/main.js` — the loop and the title → play → breath → goodnight flow.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.

Screenshots are real renders of the game's own code: the bright opening, a
mid-session settle, the dim end, and the breathing cue.

## License

MIT — see [LICENSE](LICENSE).
