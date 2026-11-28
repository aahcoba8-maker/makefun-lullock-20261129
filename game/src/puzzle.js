// puzzle.js — Lullock's one puzzle: eight moon phases around a dial that turns
// slowly. The player settles each moon onto its matching ghost by swapping
// neighbouring tiles. No score, no timer, no fail state — a moon that is home
// stays home, and a moon that wanders off simply dims its star again.

import { PHASE_COUNT, START_PERMUTATION, SWAP_ANIMATION_MS } from './config.js';

export function createPuzzle(permutation) {
  const start = permutation ? permutation.slice() : START_PERMUTATION.slice();
  const state = {
    // tiles[position] = phase sitting there. Ghost at position i wants phase i.
    tiles: start,
    settled: start.map((phase, position) => phase === position),
    selected: -1,
    holding: -1,
    swap: null,
    rotation: -0.32,
    rotationVelocity: (Math.PI * 2) / 120,
    hoverHolding: false,
    done: false,
  };

  function settledCount() {
    return state.settled.reduce((sum, value) => sum + (value ? 1 : 0), 0);
  }

  function refreshSettled() {
    let changed = false;
    for (let position = 0; position < PHASE_COUNT; position++) {
      const home = state.tiles[position] === position;
      if (home !== state.settled[position]) {
        state.settled[position] = home;
        changed = true;
      }
    }
    if (settledCount() === PHASE_COUNT) state.done = true;
    return changed;
  }

  function areNeighbours(a, b) {
    return (a + 1) % PHASE_COUNT === b || (b + 1) % PHASE_COUNT === a;
  }

  // Begin a swap between two neighbouring positions. Returns false when the
  // pair cannot swap (a swap is already gliding, or the pair is not adjacent).
  function swapPositions(a, b) {
    if (state.swap) return false;
    if (!areNeighbours(a, b)) return false;
    state.swap = { a, b, startedAt: performance.now(), duration: SWAP_ANIMATION_MS };
    return true;
  }

  function updateSwap(now) {
    if (!state.swap) return false;
    const elapsed = now - state.swap.startedAt;
    if (elapsed < state.swap.duration) return false;
    const { a, b } = state.swap;
    const held = state.tiles[a];
    state.tiles[a] = state.tiles[b];
    state.tiles[b] = held;
    state.swap = null;
    state.selected = -1;
    state.holding = -1;
    refreshSettled();
    return true;
  }

  // How far along the current swap is (0..1), and which way each tile travels.
  function swapProgress(now) {
    if (!state.swap) return null;
    const elapsed = Math.min(1, (now - state.swap.startedAt) / state.swap.duration);
    const eased = elapsed < 0.5
      ? 2 * elapsed * elapsed
      : 1 - Math.pow(-2 * elapsed + 2, 2) / 2;
    return { ...state.swap, progress: eased };
  }

  // Click logic: first click selects a tile, a second click on a neighbour
  // swaps them; clicking the same tile again lets it go.
  function clickTile(position) {
    if (state.done || state.swap) return 'busy';
    if (state.selected === -1) {
      state.selected = position;
      return 'selected';
    }
    if (state.selected === position) {
      state.selected = -1;
      return 'deselected';
    }
    if (areNeighbours(state.selected, position)) {
      const from = state.selected;
      swapPositions(from, position);
      return 'swapping';
    }
    state.selected = position;
    return 'selected';
  }

  // Keyboard flow: arrows move the cursor; Enter picks a tile up or puts it
  // down; while holding, an arrow swaps the held tile with that neighbour.
  function moveCursor(direction) {
    if (state.done || state.swap) return;
    if (state.holding !== -1) {
      const target = (state.holding + direction + PHASE_COUNT) % PHASE_COUNT;
      swapPositions(state.holding, target);
      return;
    }
    const base = state.selected === -1 ? 0 : state.selected;
    state.selected = (base + direction + PHASE_COUNT) % PHASE_COUNT;
  }

  function toggleHold() {
    if (state.done || state.swap) return;
    if (state.holding !== -1) {
      state.holding = -1;
      return;
    }
    if (state.selected !== -1) state.holding = state.selected;
  }

  function update(dtSeconds, now) {
    updateSwap(now);
    // The dial turns on its own, gently — and holds still while the player
    // is looking closely at it, so a tile is never a moving target.
    const target = state.hoverHolding ? 0 : (Math.PI * 2) / 120;
    state.rotationVelocity += (target - state.rotationVelocity) * Math.min(1, dtSeconds * 1.5);
    state.rotation += state.rotationVelocity * dtSeconds;
  }

  return {
    state,
    settledCount,
    refreshSettled,
    areNeighbours,
    swapPositions,
    swapProgress,
    clickTile,
    moveCursor,
    toggleHold,
    update,
  };
}

// An exact solver, for local verification only: it walks each moon home one
// adjacent swap at a time and reports the move list. The start scramble
// solves in exactly ten swaps — its inversion count.
export function solveGreedy(permutation) {
  const tiles = permutation.slice();
  const moves = [];
  for (let position = 0; position < PHASE_COUNT; position++) {
    while (tiles[position] !== position) {
      const at = tiles.indexOf(position);
      const from = at - 1;
      const held = tiles[from];
      tiles[from] = tiles[at];
      tiles[at] = held;
      moves.push([from, at]);
    }
  }
  const solved = tiles.every((phase, position) => phase === position);
  return { solved, moves };
}
