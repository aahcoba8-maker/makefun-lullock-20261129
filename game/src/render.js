// render.js — Lullock's whole picture, drawn on one canvas: the night sky, the
// stars, Luma the moon, the two rings of moon phases, the progress stars, and
// the quiet words. No images, no fonts from the network — every pixel is code.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  DIAL_CENTER_X,
  DIAL_CENTER_Y,
  OUTER_RING_RADIUS,
  INNER_RING_RADIUS,
  TILE_RADIUS,
  MOON_RADIUS,
  PHASE_COUNT,
  PHASE_NAMES,
  PALETTE,
} from './config.js';

// Where position i sits on the dial, before the dial's slow turn is added.
export function slotAngle(position) {
  return -Math.PI / 2 + (position / PHASE_COUNT) * Math.PI * 2;
}

function pointOnRing(radius, angle) {
  return {
    x: DIAL_CENTER_X + Math.cos(angle) * radius,
    y: DIAL_CENTER_Y + Math.sin(angle) * radius,
  };
}

// One moon phase, drawn as a lit disc with a dark disc sliding over it:
// the shadow creeps in from the left while waxing, from the right while waning.
export function drawMoonPhase(ctx, x, y, radius, phase, litColor, darkColor) {
  const fraction = phase <= 4 ? phase / 4 : (8 - phase) / 4;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = litColor;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  const offset = 2 * radius * fraction;
  ctx.beginPath();
  if (phase < 4) ctx.arc(x - offset, y, radius, 0, Math.PI * 2);
  else ctx.arc(x + offset, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = darkColor;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(232, 236, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawSky(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawStars(ctx, stars, timeSeconds, dimLevel) {
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(timeSeconds * star.speed + star.phase);
    const alpha = Math.max(0.08, twinkle * (1 - dimLevel * 0.5));
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232, 236, 255, ${alpha.toFixed(3)})`;
    ctx.fill();
  }
}

// Luma, the moon at the dial's heart: warm cream, a soft glow, and a calm
// closed-eye smile — the one face in the game, and it never hurries.
function drawMoon(ctx, timeSeconds, settled) {
  const glow = ctx.createRadialGradient(
    DIAL_CENTER_X, DIAL_CENTER_Y, MOON_RADIUS * 0.4,
    DIAL_CENTER_X, DIAL_CENTER_Y, MOON_RADIUS * 2.4,
  );
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(246, 232, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X, DIAL_CENTER_Y, MOON_RADIUS * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X, DIAL_CENTER_Y, MOON_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.moonFace;
  ctx.fill();

  // Craters, faint as freckles.
  ctx.fillStyle = 'rgba(190, 170, 130, 0.35)';
  for (const [dx, dy, r] of [[-20, -14, 7], [16, 10, 9], [-6, 22, 5], [24, -20, 4]]) {
    ctx.beginPath();
    ctx.arc(DIAL_CENTER_X + dx, DIAL_CENTER_Y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Closed eyes and a small smile, drawn a little brighter as moons settle.
  const faceAlpha = 0.5 + 0.5 * (settled / PHASE_COUNT);
  ctx.strokeStyle = `rgba(90, 70, 45, ${faceAlpha.toFixed(2)})`;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X - 20, DIAL_CENTER_Y - 4, 9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X + 20, DIAL_CENTER_Y - 4, 9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X, DIAL_CENTER_Y + 14, 12, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

// The outer ring: faint ghost outlines of the phase each position wants.
function drawGhostRing(ctx, rotation) {
  ctx.save();
  ctx.strokeStyle = PALETTE.ringGhost;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 7]);
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X, DIAL_CENTER_Y, OUTER_RING_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let position = 0; position < PHASE_COUNT; position++) {
    const angle = slotAngle(position) + rotation;
    const point = pointOnRing(OUTER_RING_RADIUS, angle);
    ctx.beginPath();
    ctx.arc(point.x, point.y, TILE_RADIUS - 8, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.ringGhost;
    ctx.stroke();
    ctx.fillStyle = PALETTE.textFaint;
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // The number sits at the bottom inside of its ghost circle, clear of the
    // title above the dial.
    ctx.fillText(String(position + 1), point.x, point.y + TILE_RADIUS - 12);
  }
  ctx.restore();
}

// The inner ring: the tiles the player turns and swaps. A tile mid-swap glides
// along the arc; a settled tile wears a soft gold ring; the selected tile glows.
function drawTileRing(ctx, puzzle, now) {
  const { tiles, settled, selected, holding } = puzzle.state;
  const progress = puzzle.swapProgress(now);
  ctx.save();
  ctx.strokeStyle = PALETTE.ringLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X, DIAL_CENTER_Y, INNER_RING_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  for (let position = 0; position < PHASE_COUNT; position++) {
    let angle = slotAngle(position) + puzzle.state.rotation;
    if (progress) {
      const step = (Math.PI * 2) / PHASE_COUNT;
      // The two swapping tiles glide toward each other along the arc: a moves
      // one slot toward b, b moves one slot toward a, whichever way round.
      const clockwise = progress.b === (progress.a + 1) % PHASE_COUNT;
      const direction = clockwise ? 1 : -1;
      if (position === progress.a) angle += direction * step * progress.progress;
      if (position === progress.b) angle -= direction * step * progress.progress;
    }
    const point = pointOnRing(INNER_RING_RADIUS, angle);
    const phase = tiles[position];
    const isSettled = settled[position];
    const isSelected = selected === position || holding === position;

    if (isSettled) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, TILE_RADIUS + 5, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.goldSoft;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, TILE_RADIUS + 9, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    drawMoonPhase(ctx, point.x, point.y, TILE_RADIUS - 4, phase, PALETTE.tileLit, PALETTE.tileDark);
  }
  ctx.restore();
}

function drawProgressStars(ctx, settledCount) {
  const y = 640;
  const spacing = 34;
  const startX = DIAL_CENTER_X - ((PHASE_COUNT - 1) * spacing) / 2;
  for (let i = 0; i < PHASE_COUNT; i++) {
    const x = startX + i * spacing;
    const lit = i < settledCount;
    ctx.beginPath();
    for (let point = 0; point < 5; point++) {
      const outer = point % 2 === 0 ? 9 : 4;
      const angle = -Math.PI / 2 + (point * Math.PI * 2) / 5;
      const px = x + Math.cos(angle) * outer;
      const py = y + Math.sin(angle) * outer;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = lit ? PALETTE.gold : 'rgba(232, 236, 255, 0.18)';
    ctx.fill();
  }
}

function drawCenteredText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawTitleScreen(ctx, timeSeconds) {
  const breathe = 0.75 + 0.25 * Math.sin(timeSeconds * 0.5);
  ctx.save();
  ctx.globalAlpha = breathe;
  drawCenteredText(ctx, 'L U L L O C K', DIAL_CENTER_X, 72, '44px Georgia, serif', PALETTE.text);
  ctx.restore();
  drawCenteredText(ctx, 'The Moon Dial', DIAL_CENTER_X, 110, 'italic 20px Georgia, serif', PALETTE.textDim);
  drawCenteredText(
    ctx, 'Turn the dial · settle Luma’s eight moons home', DIAL_CENTER_X, 668,
    '15px Georgia, serif', PALETTE.textDim,
  );
  drawCenteredText(
    ctx, 'Click a moon, then its neighbour, to swap them · any key to begin', DIAL_CENTER_X, 692,
    '13px Georgia, serif', PALETTE.textFaint,
  );
}

function drawPlayHints(ctx, settledCount) {
  const remaining = PHASE_COUNT - settledCount;
  const line = remaining === 0
    ? 'All eight moons are home.'
    : `${settledCount} moon${settledCount === 1 ? '' : 's'} settled · ${remaining} still wandering`;
  drawCenteredText(ctx, line, DIAL_CENTER_X, 668, '15px Georgia, serif', PALETTE.textDim);
  drawCenteredText(ctx, 'M — quiet the sound · R — begin again', DIAL_CENTER_X, 692, '13px Georgia, serif', PALETTE.textFaint);
}

function drawBreathCue(ctx, breath) {
  const { radius, label, cycle } = breath;
  const orbGradient = ctx.createRadialGradient(
    DIAL_CENTER_X, DIAL_CENTER_Y, radius * 0.2,
    DIAL_CENTER_X, DIAL_CENTER_Y, radius,
  );
  orbGradient.addColorStop(0, 'rgba(246, 232, 200, 0.85)');
  orbGradient.addColorStop(0.7, 'rgba(217, 185, 106, 0.35)');
  orbGradient.addColorStop(1, 'rgba(217, 185, 106, 0)');
  ctx.fillStyle = orbGradient;
  ctx.beginPath();
  ctx.arc(DIAL_CENTER_X, DIAL_CENTER_Y, radius, 0, Math.PI * 2);
  ctx.fill();
  // The word sits above the dial, clear of the tiles, where the eye lands first.
  drawCenteredText(ctx, label, DIAL_CENTER_X, 110, 'italic 30px Georgia, serif', PALETTE.text);
  drawCenteredText(
    ctx, `Breath ${cycle} of 3 — in for four, out for six`, DIAL_CENTER_X, 668,
    '15px Georgia, serif', PALETTE.textDim,
  );
}

function drawGoodnight(ctx) {
  drawCenteredText(ctx, 'Goodnight.', DIAL_CENTER_X, 110, 'italic 34px Georgia, serif', PALETTE.text);
  drawCenteredText(ctx, 'Luma is home. The night is yours.', DIAL_CENTER_X, 148, '17px Georgia, serif', PALETTE.textDim);
  drawCenteredText(ctx, 'Press R to begin again', DIAL_CENTER_X, 692, '13px Georgia, serif', PALETTE.textFaint);
}

// The whole frame, in order: sky, stars, rings, moon, progress, dimming veil,
// then the words (which stay readable even as the night deepens).
export function render(ctx, view) {
  const { stars, puzzle, phase, breath, timeSeconds } = view;
  const settledCount = puzzle.settledCount();
  const dimLevel = settledCount / PHASE_COUNT;

  drawSky(ctx, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawStars(ctx, stars, timeSeconds, dimLevel);
  drawGhostRing(ctx, puzzle.state.rotation);
  drawTileRing(ctx, puzzle, view.nowMs);
  drawMoon(ctx, timeSeconds, settledCount);
  drawProgressStars(ctx, settledCount);

  if (dimLevel > 0) {
    ctx.fillStyle = `rgba(3, 5, 16, ${(dimLevel * 0.42).toFixed(3)})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  if (phase === 'title') drawTitleScreen(ctx, timeSeconds);
  else if (phase === 'play') drawPlayHints(ctx, settledCount);
  else if (phase === 'breath') drawBreathCue(ctx, breath);
  else if (phase === 'goodnight') drawGoodnight(ctx);

  // The dial's own name, small and steady at the top, in every phase.
  if (phase !== 'title') {
    drawCenteredText(ctx, 'LULLOCK — The Moon Dial', DIAL_CENTER_X, 52, '20px Georgia, serif', PALETTE.textDim);
  }
}

