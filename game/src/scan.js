// Scanning: hold E near a body and the pulse sweeps out; when it closes,
// the body's secret is revealed. One scan per body.

import { TUNING } from './config.js';
import { nearestBody } from './world.js';

// A scan in progress: { body, progress 0..1, pulse 0..1 } or null.
export function createScanner() {
  return { active: null, pulses: [] };
}

export function stepScan(scanner, world, ship, dt, scanHeld) {
  const { body, gap } = nearestBody(world, ship.x, ship.y);
  const inRange = body && gap <= TUNING.scanRange && !body.scanned;
  if (scanHeld && inRange) {
    if (!scanner.active || scanner.active.body !== body) {
      scanner.active = { body, progress: 0, pulse: 0 };
    }
    scanner.active.progress += dt / TUNING.scanTime;
    scanner.active.pulse = (scanner.active.pulse + dt * 2.2) % 1;
    if (scanner.active.progress >= 1) {
      const done = scanner.active.body;
      done.scanned = true;
      scanner.active = null;
      scanner.pulses.push({ x: done.x, y: done.y, t: 0 });
      return { completed: done };
    }
  } else {
    scanner.active = null;
  }
  for (const p of scanner.pulses) p.t += dt;
  scanner.pulses = scanner.pulses.filter((p) => p.t < 1.2);
  return { completed: null, inRange, target: inRange ? body : null };
}
