// breath.js — the closing cue: a soft orb that grows while you breathe in and
// shrinks while you breathe out, three slow breaths, then goodnight. The orb's
// radius is pure arithmetic from the clock, so a staged screenshot can freeze
// it mid-inhale and it still reads.

import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_CYCLES } from './config.js';

const CYCLE_SECONDS = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
const MIN_RADIUS = 46;
const MAX_RADIUS = 132;

export function createBreath() {
  const state = {
    startedAt: null,
    finished: false,
    lastPhase: null,
  };

  function reset(nowMs) {
    state.startedAt = nowMs;
    state.finished = false;
    state.lastPhase = null;
  }

  // The cue at a given clock time: orb radius, the word on screen, which
  // breath of three, and whether the swell should be rising or falling.
  function at(nowMs) {
    if (state.startedAt === null) {
      return { radius: MIN_RADIUS, label: 'Breathe in…', cycle: 1, rising: true, finished: false };
    }
    const elapsed = (nowMs - state.startedAt) / 1000;
    const total = CYCLE_SECONDS * BREATH_CYCLES;
    if (elapsed >= total) {
      state.finished = true;
      return { radius: MIN_RADIUS, label: '', cycle: BREATH_CYCLES, rising: false, finished: true };
    }
    const cycle = Math.floor(elapsed / CYCLE_SECONDS) + 1;
    const inCycle = elapsed % CYCLE_SECONDS;
    const rising = inCycle < BREATH_IN_SECONDS;
    const progress = rising
      ? inCycle / BREATH_IN_SECONDS
      : (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
    // Ease the swell so the orb never jumps: slow at both ends of each breath.
    const eased = progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    const radius = rising
      ? MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * eased
      : MAX_RADIUS - (MAX_RADIUS - MIN_RADIUS) * eased;
    return {
      radius,
      label: rising ? 'Breathe in…' : 'Breathe out…',
      cycle,
      rising,
      finished: false,
    };
  }

  return { state, reset, at };
}
