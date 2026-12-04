// Ship flight: thrust, drift and the fuel it burns. The ship has inertia —
// letting go of the keys does not stop it — so every route is a decision.

import { SHIP, TUNING } from './config.js';

export function createShip() {
  return {
    x: SHIP.startX,
    y: SHIP.startY,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose points at the system, up the map
    thrusting: false,
    thrustDir: 0,        // -1 / 0 / 1, which side the flame shows on
    fuel: TUNING.startFuel,
    hull: TUNING.startHull,
    data: 0,
    alive: true,
  };
}

export function stepFlight(ship, input, dt) {
  const t = input.thrust();
  let ax = 0;
  let ay = 0;
  if (t.up) ay -= 1;
  if (t.down) ay += 1;
  if (t.left) ax -= 1;
  if (t.right) ax += 1;
  const mag = Math.hypot(ax, ay);
  ship.thrusting = mag > 0 && ship.fuel > 0;
  if (ship.thrusting) {
    ax /= mag;
    ay /= mag;
    ship.vx += ax * TUNING.thrustAccel * dt;
    ship.vy += ay * TUNING.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.thrustDir = ax !== 0 ? Math.sign(ax) : 0;
    ship.fuel = Math.max(0, ship.fuel - TUNING.thrustFuel * dt);
  }
  // Drift: velocity decays slowly, so the ship keeps gliding.
  const damp = Math.exp(-TUNING.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > TUNING.maxSpeed) {
    ship.vx = (ship.vx / speed) * TUNING.maxSpeed;
    ship.vy = (ship.vy / speed) * TUNING.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls: the Reach ends, the ship bounces back inside.
  const m = 30;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.x > TUNING.worldW - m) { ship.x = TUNING.worldW - m; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.y > TUNING.worldH - m) { ship.y = TUNING.worldH - m; ship.vy = -Math.abs(ship.vy) * 0.6; }
  return ship;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
