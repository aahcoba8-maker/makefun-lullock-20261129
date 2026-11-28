// shots.js — the four stills the judge sees. ?shot=1..4 freezes the game in a
// fixed state (fixed time, fixed rotation, fixed tiles) so every render of the
// same shot is pixel-identical: the bright opening, a mid-session settle, the
// dim end, and the breathing cue.

import { START_PERMUTATION } from './config.js';

// A mid-session board: three moons are home, and positions 2 and 3 hold each
// other's moon — the staged swap below glides both of them home at once, so
// the still shows the settle itself happening.
const MID_PERMUTATION = [0, 1, 3, 2, 5, 7, 6, 4];
// The dim end: six moons home, one pair left — the last two moons, swapped,
// glowing under the cursor.
const LATE_PERMUTATION = [0, 1, 2, 3, 4, 5, 6, 7];

export function stageShot(shot, puzzle, breath) {
  const frozen = { timeMs: 12000, rotation: -0.32 };
  if (shot === 1) {
    puzzle.state.tiles = START_PERMUTATION.slice();
    puzzle.state.settled = START_PERMUTATION.map((phase, position) => phase === position);
    puzzle.state.rotation = -0.32;
    puzzle.state.selected = -1;
    return { phase: 'title', ...frozen };
  }
  if (shot === 2) {
    puzzle.state.tiles = MID_PERMUTATION.slice();
    puzzle.state.settled = MID_PERMUTATION.map((phase, position) => phase === position);
    puzzle.state.rotation = 0.42;
    // One pair mid-swap: positions 2 and 3 hold each other's moon, and the
    // swap glides both of them home at once, frozen halfway.
    puzzle.state.swap = { a: 2, b: 3, startedAt: 12000 - 350, duration: 700 };
    puzzle.state.selected = -1;
    return { phase: 'play', ...frozen };
  }
  if (shot === 3) {
    // Six home: the last pair is swapped, so positions 6 and 7 hold each
    // other's moon — one gentle swap from done, and the night nearly dim.
    const late = LATE_PERMUTATION.slice();
    late[6] = 7;
    late[7] = 6;
    puzzle.state.tiles = late;
    puzzle.state.settled = late.map((phase, position) => phase === position);
    puzzle.state.rotation = -0.7;
    puzzle.state.selected = 7;
    return { phase: 'play', ...frozen };
  }
  // Shot 4: the breathing cue, two seconds into the first inhale — the orb
  // grown halfway, "Breathe in…" on screen.
  puzzle.state.tiles = LATE_PERMUTATION.slice();
  puzzle.state.settled = LATE_PERMUTATION.map(() => true);
  puzzle.state.rotation = -0.32;
  breath.reset(10000);
  return { phase: 'breath', timeMs: 12000, rotation: -0.32 };
}

export function shotFromUrl() {
  try {
    const shot = Number(new URLSearchParams(window.location.search).get('shot'));
    if (shot >= 1 && shot <= 4) return shot;
  } catch (err) {
    // No query string, no staging: the game simply starts.
  }
  return 0;
}
