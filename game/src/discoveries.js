// Discoveries: what a scan finds, the log it fills, and what each find
// changes — fuel, hull, data, and the route the Kestrel opens.

import { TUNING, SHIP } from './config.js';
import { bodyById } from './world.js';

export function createLog() {
  return { entries: [], banner: null, bannerT: 0 };
}

// Apply a completed scan to the ship and the log. Returns the log entry.
export function applyDiscovery(log, world, ship, body) {
  const f = body.find;
  ship.data = Math.min(999, ship.data + (f.data || 0));
  ship.fuel = Math.max(0, Math.min(100, ship.fuel + (f.fuel || 0)));
  ship.hull = Math.max(0, Math.min(100, ship.hull + (f.hull || 0)));
  const entry = {
    title: f.title,
    body: body.name,
    text: f.text,
    type: f.type,
    data: f.data || 0,
    fuel: f.fuel || 0,
    hull: f.hull || 0,
    t: 0,
  };
  log.entries.unshift(entry);
  log.entries = log.entries.slice(0, 8);
  log.banner = entry;
  log.bannerT = 0;
  // The Kestrel's black box names the Veil: the anomaly appears on the chart.
  if (body.id === 'kestrel') {
    const veil = bodyById(world, 'veil');
    if (veil) veil.hidden = false;
  }
  return entry;
}

export function stepLog(log, dt) {
  if (log.banner) {
    log.bannerT += dt;
    if (log.bannerT > 4.5) log.banner = null;
  }
  for (const e of log.entries) e.t += dt;
}

// Docking: at Haven Ring with enough data, the run is complete.
export function dockedAtHome(world, ship) {
  const home = bodyById(world, 'haven');
  if (!home) return false;
  return Math.hypot(home.x - ship.x, home.y - ship.y) - home.r < 90
    && ship.data >= TUNING.dataGoal;
}

export function discoveriesFound(world) {
  return world.bodies.filter((b) => b.scanned).length;
}

export function discoveriesTotal(world) {
  return world.bodies.length;
}
