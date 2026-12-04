// VELA DRIFT — entry point: game loop, states, camera and screenshot staging.
// A 2D star-system survey: thrust across the Vela Reach, scan worlds, log
// what you find, gather 200 data and dock home before the clock runs out.

import { VIEW_W, VIEW_H, TUNING, SHIP } from './config.js';
import { createWorld, bodyById } from './world.js';
import { createShip, stepFlight } from './flight.js';
import { createInput } from './input.js';
import { createScanner, stepScan } from './scan.js';
import { createLog, applyDiscovery, stepLog, dockedAtHome } from './discoveries.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawEnd } from './hud.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const world = createWorld(seed);
const ship = createShip();
const input = createInput(canvas);
const scanner = createScanner();
const log = createLog();
const audio = createAudio();
const status = document.getElementById('status');

let state = 'title'; // title | playing | win | lose
let clock = TUNING.missionSeconds;
let time = 0;
let cam = { x: 0, y: 0, zoom: 1 };
let lastScanTick = -1;

function cameraFor() {
  if (state === 'title' || shot === 'start') {
    // Wide system view for the title / cover: the whole Reach in one frame.
    const zoom = VIEW_W / 2500;
    const cx = 1500;
    const cy = 780;
    return { x: cx - VIEW_W / zoom / 2, y: cy - VIEW_H / zoom / 2, zoom };
  }
  const zoom = 1;
  const x = Math.max(0, Math.min(TUNING.worldW - VIEW_W, ship.x - VIEW_W / 2));
  const y = Math.max(0, Math.min(TUNING.worldH - VIEW_H, ship.y - VIEW_H / 2));
  return { x, y, zoom };
}

function setStatus(text) {
  if (status) status.textContent = text;
}

function startGame() {
  if (state !== 'title') return;
  state = 'playing';
  audio.start();
  audio.resume();
  setStatus('Surveying the Vela Reach. Gather 200 data, then dock at Haven Ring.');
}

function resetGame() {
  const fresh = createShip();
  Object.assign(ship, fresh);
  for (const b of world.bodies) { b.scanned = false; b.hidden = b.id === 'veil'; }
  log.entries.length = 0;
  log.banner = null;
  scanner.active = null;
  scanner.pulses.length = 0;
  clock = TUNING.missionSeconds;
  state = 'playing';
  setStatus('Surveying the Vela Reach.');
}

function endGame(result) {
  state = result === 'win' ? 'win' : 'lose';
  audio.setThrust(false);
  if (result === 'win') audio.dock();
  setStatus(result === 'win'
    ? `Survey complete. ${ship.data} data gathered.`
    : 'Mission failed.');
}

// ---- Screenshot staging: deterministic scenes for the four shots. ----
function stageShot(name) {
  if (name === 'start') {
    state = 'title';
    ship.x = 1100;
    ship.y = 1300;
    ship.angle = -0.6;
    return;
  }
  state = 'playing';
  if (name === 'flight') {
    // Mid-flight toward Aurelia, engines burning, a scan half done.
    const aurelia = bodyById(world, 'aurelia');
    ship.x = aurelia.x - 330;
    ship.y = aurelia.y - 260;
    ship.vx = 190;
    ship.vy = 130;
    ship.angle = Math.atan2(130, 190);
    ship.thrusting = true;
    ship.fuel = 61;
    ship.data = 90;
    scanner.active = { body: aurelia, progress: 0.55, pulse: 0.6 };
  } else if (name === 'discovery') {
    // A discovery just landed at Tidewater; the log already holds three finds.
    const tide = bodyById(world, 'tidewater');
    ship.x = tide.x - 190;
    ship.y = tide.y + 120;
    ship.vx = 40;
    ship.vy = -20;
    ship.angle = -2.4;
    ship.fuel = 74;
    ship.data = 120;
    clock = 301;
    for (const id of ['dune', 'glaciem']) {
      const b = bodyById(world, id);
      b.scanned = true;
      applyDiscovery(log, world, ship, b);
    }
    ship.data = 120; // keep the staged total after the applied finds
    tide.scanned = true;
    const entry = applyDiscovery(log, world, ship, tide);
    log.banner = entry;
    log.bannerT = 0.4;
    scanner.pulses.push({ x: tide.x, y: tide.y, t: 0.35 });
  } else if (name === 'summary') {
    // The run is won: docked at Haven Ring, full survey, summary on screen.
    // The ship rests well off-centre so the summary panel sits on clean space.
    const home = bodyById(world, 'haven');
    ship.x = home.x + 560;
    ship.y = home.y - 620;
    ship.angle = -2.2;
    ship.fuel = 38;
    ship.hull = 86;
    ship.data = 200;
    clock = 96;
    for (const b of world.bodies) {
      if (b.id === 'veil') continue;
      b.scanned = true;
      applyDiscovery(log, world, ship, b);
    }
    ship.data = 200;
    ship.fuel = 38;
    ship.hull = 86;
    log.banner = null;
    state = 'win';
  }
}

// Keep a staged shot frozen in its moment: the flight shot keeps its flame
// and scan pulse, the discovery shot keeps its banner and pulse, even as
// the simulation ticks underneath.
function holdShot() {
  if (shot === 'flight') {
    ship.thrusting = true;
    ship.angle = Math.atan2(130, 190);
    const aurelia = bodyById(world, 'aurelia');
    if (!scanner.active) scanner.active = { body: aurelia, progress: 0.55, pulse: 0.6 };
    scanner.active.pulse = (scanner.active.pulse + 0.016 * 2.2) % 1;
  } else if (shot === 'discovery') {
    const tide = bodyById(world, 'tidewater');
    if (log.banner) log.bannerT = 0.4;
    scanner.pulses = [{ x: tide.x, y: tide.y, t: 0.35 }];
  }
}

function step(dt) {
  time += dt;
  cam = cameraFor();
  if (state === 'playing') {
    clock -= dt;
    stepFlight(ship, input, dt);
    const res = stepScan(scanner, world, ship, dt, input.scanHeld());
    if (res.completed) {
      const entry = applyDiscovery(log, world, ship, res.completed);
      audio.discovery(entry.type === 'hazard');
      ship.fuel = Math.max(0, ship.fuel - TUNING.scanFuel);
      setStatus(`${entry.title} — ${entry.text}`);
    }
    if (scanner.active) {
      const tick = Math.floor(scanner.active.progress * 8);
      if (tick !== lastScanTick) { lastScanTick = tick; audio.scanTick(scanner.active.progress); }
    }
    stepLog(log, dt);
    audio.setThrust(ship.thrusting);
    if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 5) {
      endGame('lose');
      setStatus('Out of fuel, adrift in the Reach. Mission failed.');
    } else if (ship.hull <= 0) {
      endGame('lose');
    } else if (clock <= 0) {
      clock = 0;
      endGame('lose');
    } else if (dockedAtHome(world, ship)) {
      endGame('win');
    }
  } else {
    stepLog(log, dt);
    audio.setThrust(false);
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, world, ship, scanner, cam, time);
  drawHud(ctx, ship, world, log, clock, state);
  if (state === 'title') drawTitle(ctx, world, ship, scanner, cam, time);
  if (state === 'win' || state === 'lose') drawEnd(ctx, state, ship, world);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.wasPressed('Enter') || input.wasPressed('Pointer')) startGame();
  if (input.wasPressed('KeyM')) audio.toggleMute();
  if ((state === 'win' || state === 'lose') && input.wasPressed('KeyR')) resetGame();
  if (input.wasPressed('KeyP') && state === 'playing') audio.resume();
  step(dt);
  holdShot();
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
