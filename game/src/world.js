// The world: the star, the bodies, the starfield and nebula. Builds once per
// seed; the game only reads the result, never mutates the layout.

import { BODIES, TUNING } from './config.js';
import { makeRng, range } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);

  // Three parallax star layers, each star a point with a size and a twinkle phase.
  const layers = [0.25, 0.5, 0.85].map((parallax, i) => {
    const stars = [];
    const count = 260 - i * 60;
    for (let n = 0; n < count; n++) {
      stars.push({
        x: rng() * TUNING.worldW,
        y: rng() * TUNING.worldH,
        r: range(rng, 0.5, 1.6 + i * 0.5),
        tw: range(rng, 0, Math.PI * 2),
        warm: rng() < 0.22,
      });
    }
    return { parallax, stars };
  });

  // Soft nebula clouds, placed far from the star so the centre stays readable.
  const nebulae = [];
  for (let n = 0; n < 9; n++) {
    nebulae.push({
      x: range(rng, 150, TUNING.worldW - 150),
      y: range(rng, 150, TUNING.worldH - 150),
      r: range(rng, 260, 520),
      hue: ['#1c2a6b', '#3b1d5e', '#0e3a4d'][n % 3],
      alpha: range(rng, 0.10, 0.20),
    });
  }

  // The star itself, fixed at the system centre.
  const star = { x: TUNING.worldW / 2, y: TUNING.worldH / 2, r: 150, name: 'SOLARA' };

  // Bodies are plain data plus a live scan state the game updates.
  const bodies = BODIES.map((b) => ({
    ...b,
    scanned: false,
    hidden: b.id === 'veil', // the Veil is uncharted until the Kestrel names it
  }));

  return { seed, star, bodies, layers, nebulae };
}

export function bodyById(world, id) {
  return world.bodies.find((b) => b.id === id);
}

export function visibleBodies(world) {
  return world.bodies.filter((b) => !b.hidden);
}

// Distance from a point to the nearest scannable body, and that body.
export function nearestBody(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of visibleBodies(world)) {
    const d = Math.hypot(b.x - x, b.y - y) - b.r;
    if (d < bestD) { bestD = d; best = b; }
  }
  return { body: best, gap: bestD };
}
