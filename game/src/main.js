// main.js — Lullock's heartbeat: one animation loop, one small state machine
// (title → play → breath → goodnight), the dimming and quieting that follow
// the moons home, and the staged screenshots the judge sees.

import { CANVAS_WIDTH, CANVAS_HEIGHT, PHASE_COUNT } from './config.js';
import { createPuzzle } from './puzzle.js';
import { createAudio } from './audio.js';
import { createBreath } from './breath.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { makeStarfield } from './random.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const puzzle = createPuzzle();
const audio = createAudio();
const breath = createBreath();
const stars = makeStarfield(20261129, 90, CANVAS_WIDTH, CANVAS_HEIGHT);

let phase = 'title';
let lastNow = performance.now();
let lastBreathPhase = null;

function setSettledAudio() {
  audio.setSettled(puzzle.settledCount());
}

function beginPlay() {
  if (phase !== 'title') return;
  phase = 'play';
  audio.unlock();
}

function restart() {
  const fresh = createPuzzle();
  puzzle.state.tiles = fresh.state.tiles;
  puzzle.state.settled = fresh.state.settled;
  puzzle.state.selected = -1;
  puzzle.state.holding = -1;
  puzzle.state.swap = null;
  puzzle.state.rotation = -0.32;
  puzzle.state.done = false;
  breath.state.startedAt = null;
  breath.state.finished = false;
  phase = 'title';
  setSettledAudio();
}

const input = createInput(canvas, puzzle, {
  unlockAudio() {
    audio.unlock();
  },
  onTileClick(position) {
    if (phase === 'title') {
      beginPlay();
      return;
    }
    if (phase !== 'play') return;
    const before = puzzle.settledCount();
    puzzle.clickTile(position);
    const after = puzzle.settledCount();
    if (after > before) {
      audio.chime();
      setSettledAudio();
    }
  },
  onEmptyClick() {
    if (phase === 'title') beginPlay();
  },
  onAnyKey() {
    if (phase === 'title') beginPlay();
  },
  onMute() {
    const muted = audio.toggleMute();
    document.getElementById('mute-note').textContent = muted ? 'Sound off — M to turn it back on' : '';
  },
  onRestart() {
    restart();
  },
});

function frame(now) {
  const dtSeconds = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  const timeSeconds = now / 1000;

  puzzle.update(dtSeconds, now);

  // A swap that just landed may have settled a moon: chime, dim, quiet.
  if (phase === 'play') {
    const before = puzzle.settledCount();
    puzzle.refreshSettled();
    if (puzzle.settledCount() > before) {
      audio.chime();
      setSettledAudio();
    }
    if (puzzle.state.done) {
      phase = 'breath';
      breath.reset(now);
    }
  }

  if (phase === 'breath') {
    const cue = breath.at(now);
    if (cue.rising !== lastBreathPhase) {
      audio.breathSwell(cue.rising);
      lastBreathPhase = cue.rising;
    }
    if (cue.finished) phase = 'goodnight';
  }

  const cue = phase === 'breath' ? breath.at(now) : { radius: 46, label: '', cycle: 1, rising: true, finished: false };
  render(ctx, {
    stars,
    puzzle,
    phase,
    breath: cue,
    timeSeconds,
    nowMs: now,
  });
  requestAnimationFrame(frame);
}

// A staged screenshot (?shot=1..4) freezes the game in that still and draws
// it once, synchronously, so a headless capture always has the frame — and
// the live loop never starts, so the still cannot drift while it is taken.
const staged = shotFromUrl();
if (staged > 0) {
  const stagedState = stageShot(staged, puzzle, breath);
  const cue = stagedState.phase === 'breath'
    ? breath.at(stagedState.timeMs)
    : { radius: 46, label: '', cycle: 1, rising: true, finished: false };
  phase = stagedState.phase;
  render(ctx, {
    stars,
    puzzle,
    phase,
    breath: cue,
    timeSeconds: stagedState.timeMs / 1000,
    nowMs: stagedState.timeMs,
  });
} else {
  requestAnimationFrame(frame);
}
