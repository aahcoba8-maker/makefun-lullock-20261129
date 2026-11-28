// random.js — a tiny seeded generator (mulberry32) so the night sky is the same
// every time a screenshot is staged, and a fresh sky is still possible in real play.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// A fixed sky for staged screenshots: same stars, same shimmer, every render.
export function makeStarfield(seed, count, width, height) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand() * width,
      y: rand() * height,
      radius: 0.6 + rand() * 1.5,
      phase: rand() * Math.PI * 2,
      speed: 0.25 + rand() * 0.5,
    });
  }
  return stars;
}
