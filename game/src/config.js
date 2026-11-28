// config.js — Lullock's one quiet place for numbers: palette, geometry, timing.
// Every other module reads these; nothing here talks to the network or the DOM.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The dial sits slightly below centre so the title and the progress stars breathe.
export const DIAL_CENTER_X = 640;
export const DIAL_CENTER_Y = 362;
export const OUTER_RING_RADIUS = 208;
export const INNER_RING_RADIUS = 148;
export const TILE_RADIUS = 34;
export const MOON_RADIUS = 62;

// Eight moon phases, in order, starting at the top and going clockwise.
export const PHASE_COUNT = 8;
export const PHASE_NAMES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
];

// The dial turns once every two minutes: slow enough to watch, slow enough to click.
export const DIAL_TURN_SECONDS = 120;
// A swap glides along the arc for just under a second: unhurried, never snappy.
export const SWAP_ANIMATION_MS = 700;
// The scene dims in eight steps, one per settled moon; the sound quiets with it.
export const DIM_PER_SETTLED = 0.055;
export const VOLUME_START = 0.5;
export const VOLUME_END = 0.15;

// The closing breathing cue: four seconds in, six seconds out, three breaths.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_CYCLES = 3;

// Palette: one deep-indigo night, warm cream moon, muted gold accents.
export const PALETTE = {
  skyTop: '#232c52',
  skyBottom: '#0d1330',
  star: '#e8ecff',
  moonFace: '#f6e8c8',
  moonGlow: 'rgba(246, 232, 200, 0.28)',
  ringGhost: 'rgba(232, 236, 255, 0.16)',
  ringLine: 'rgba(232, 236, 255, 0.22)',
  tileDark: '#2a3358',
  tileLit: '#f2e3ba',
  gold: '#d9b96a',
  goldSoft: 'rgba(217, 185, 106, 0.55)',
  text: '#e9e4d4',
  textDim: 'rgba(233, 228, 212, 0.62)',
  textFaint: 'rgba(233, 228, 212, 0.38)',
};

// The fixed scramble every session starts from: ten adjacent swaps from solved,
// so a calm player settles Luma in about ten gentle moves.
export const START_PERMUTATION = [3, 0, 5, 1, 7, 2, 6, 4];
