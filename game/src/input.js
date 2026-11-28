// input.js — Lullock's only two verbs: turn the dial, and settle a moon.
// Pointer: click a tile to select it, click its neighbour to swap; drag the
// dial to turn it by hand; resting the pointer on the dial holds it still.
// Keyboard: arrows move the cursor, Enter picks a moon up, arrows swap it,
// Escape puts it down. M quiets the sound, R begins again.

import {
  DIAL_CENTER_X,
  DIAL_CENTER_Y,
  INNER_RING_RADIUS,
  TILE_RADIUS,
  PHASE_COUNT,
} from './config.js';
import { slotAngle } from './render.js';

export function createInput(canvas, puzzle, hooks) {
  const state = {
    pointerDown: null,
    dragged: false,
    pointerOverDial: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  // Which tile slot sits under a point, in dial-local coordinates (the dial's
  // own slow turn is subtracted first). Null when the point is not on a tile.
  function tileAt(point) {
    const dx = point.x - DIAL_CENTER_X;
    const dy = point.y - DIAL_CENTER_Y;
    const distance = Math.hypot(dx, dy);
    if (Math.abs(distance - INNER_RING_RADIUS) > TILE_RADIUS + 14) return null;
    let angle = Math.atan2(dy, dx) - puzzle.state.rotation;
    const step = (Math.PI * 2) / PHASE_COUNT;
    const raw = (angle + Math.PI / 2) / step;
    const position = Math.round(raw);
    const wrapped = ((position % PHASE_COUNT) + PHASE_COUNT) % PHASE_COUNT;
    const slot = slotAngle(wrapped) + puzzle.state.rotation;
    const slotPoint = {
      x: DIAL_CENTER_X + Math.cos(slot) * INNER_RING_RADIUS,
      y: DIAL_CENTER_Y + Math.sin(slot) * INNER_RING_RADIUS,
    };
    if (Math.hypot(point.x - slotPoint.x, point.y - slotPoint.y) > TILE_RADIUS + 10) return null;
    return wrapped;
  }

  function onPointerDown(event) {
    hooks.unlockAudio();
    const point = canvasPoint(event);
    state.pointerDown = { ...point, angle: Math.atan2(point.y - DIAL_CENTER_Y, point.x - DIAL_CENTER_X) };
    state.dragged = false;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    const point = canvasPoint(event);
    const distance = Math.hypot(point.x - DIAL_CENTER_X, point.y - DIAL_CENTER_Y);
    state.pointerOverDial = distance < INNER_RING_RADIUS + TILE_RADIUS + 30;
    puzzle.state.hoverHolding = state.pointerOverDial;
    if (!state.pointerDown) return;
    const angle = Math.atan2(point.y - DIAL_CENTER_Y, point.x - DIAL_CENTER_X);
    let delta = angle - state.pointerDown.angle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    if (Math.abs(delta) > 0.02) state.dragged = true;
    // Turning by hand: the dial follows the pointer, and its own slow turn
    // pauses while a hand is on it.
    puzzle.state.rotation += delta * 0.9;
    state.pointerDown.angle = angle;
  }

  function onPointerUp(event) {
    const point = canvasPoint(event);
    const wasDrag = state.dragged;
    state.pointerDown = null;
    state.dragged = false;
    if (wasDrag) return;
    const position = tileAt(point);
    if (position === null) {
      hooks.onEmptyClick();
      return;
    }
    hooks.onTileClick(position);
  }

  function onKeyDown(event) {
    if (event.key === 'm' || event.key === 'M') {
      hooks.onMute();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      hooks.onRestart();
      return;
    }
    hooks.unlockAudio();
    if (event.key === 'ArrowLeft') {
      puzzle.moveCursor(-1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      puzzle.moveCursor(1);
      event.preventDefault();
    } else if (event.key === 'Enter' || event.key === ' ') {
      puzzle.toggleHold();
      event.preventDefault();
    } else if (event.key === 'Escape') {
      puzzle.state.selected = -1;
      puzzle.state.holding = -1;
    } else {
      hooks.onAnyKey();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', () => {
    state.pointerOverDial = false;
    puzzle.state.hoverHolding = false;
  });
  window.addEventListener('keydown', onKeyDown);

  return { state, tileAt };
}
