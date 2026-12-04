// Canvas rendering: the starfield, the star, each world's distinct surface,
// the ship with its thrust flame, scan pulses and map labels. All art is
// drawn, nothing is loaded. Positions are world coordinates; `cam` maps them
// to the screen ({x, y} = top-left world point in view, zoom = screen/world).

import { PALETTE, VIEW_W, VIEW_H, TUNING } from './config.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ring(ctx, x, y, r, width, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function label(ctx, x, y, text, color) {
  ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = color || PALETTE.text;
  ctx.fillText(text, x, y);
}

export function drawBackground(ctx, world, cam, time) {
  ctx.fillStyle = PALETTE.spaceDeep;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const z = cam.zoom;
  // Nebula clouds, fixed in world space.
  for (const n of world.nebulae) {
    const sx = (n.x - cam.x) * z;
    const sy = (n.y - cam.y) * z;
    const sr = n.r * z;
    if (sx < -sr || sx > VIEW_W + sr || sy < -sr || sy > VIEW_H + sr) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, n.hue + Math.round(n.alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, n.hue + '00');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  // Parallax star layers.
  for (const layer of world.layers) {
    for (const s of layer.stars) {
      let wx = (s.x - cam.x * layer.parallax) % TUNING.worldW;
      let wy = (s.y - cam.y * layer.parallax) % TUNING.worldH;
      if (wx < 0) wx += TUNING.worldW;
      if (wy < 0) wy += TUNING.worldH;
      const px = wx * z;
      const py = wy * z;
      if (px > VIEW_W || py > VIEW_H) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.tw);
      ctx.globalAlpha = tw;
      circle(ctx, px, py, s.r * z + 0.4, s.warm ? '#ffd9a0' : PALETTE.star);
    }
    ctx.globalAlpha = 1;
  }
  // The star Solara: a burning disc with a halo.
  const star = world.star;
  const sx = (star.x - cam.x) * z;
  const sy = (star.y - cam.y) * z;
  const sr = star.r * z;
  const halo = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 2.4);
  halo.addColorStop(0, 'rgba(255, 196, 90, 0.55)');
  halo.addColorStop(0.5, 'rgba(255, 140, 60, 0.18)');
  halo.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - sr * 2.4, sy - sr * 2.4, sr * 4.8, sr * 4.8);
  const core = ctx.createRadialGradient(sx - 18 * z, sy - 18 * z, 10 * z, sx, sy, sr);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.6, '#ffc45a');
  core.addColorStop(1, '#ff7a2e');
  circle(ctx, sx, sy, sr, core);
  ring(ctx, sx, sy, sr + 26 * z, 1.5, 'rgba(255, 180, 84, 0.35)');
  label(ctx, sx, sy + sr + 22, 'SOLARA', '#ffb454');
}

function bodyLabel(ctx, sx, sy, r, b) {
  label(ctx, sx, sy - r - 12, b.name, b.scanned ? PALETTE.amber : PALETTE.text);
  if (b.scanned) label(ctx, sx, sy - r - 28, '✓ SURVEYED', PALETTE.amber);
  else if (b.kind === 'anomaly') label(ctx, sx, sy - r - 28, 'UNCHARTED', PALETTE.textDim);
}

// One painter per world kind — each planet reads as a place of its own.
function drawBody(ctx, b, cam, time) {
  const z = cam.zoom;
  const sx = (b.x - cam.x) * z;
  const sy = (b.y - cam.y) * z;
  const r = b.r * z;
  if (sx < -r - 200 || sx > VIEW_W + r + 200 || sy < -r - 200 || sy > VIEW_H + r + 200) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(z, z);
  const rr = b.r; // local radius in world units after the scale
  const clip = () => { ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.clip(); };

  if (b.kind === 'station') {
    ring(ctx, 0, 0, rr, 7, '#8fa3c8');
    ring(ctx, 0, 0, rr - 14, 3, '#5b7196');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.05;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * (rr - 4), Math.sin(a) * (rr - 4));
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#5b7196';
      ctx.stroke();
    }
    circle(ctx, 0, 0, 12, '#2a3f6e');
    circle(ctx, 0, 0, 5, PALETTE.cyan);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.15;
      circle(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 2.5, (i % 2 ? PALETTE.amber : PALETTE.cyan));
    }
  } else if (b.kind === 'lava') {
    const g = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, rr * 0.1, 0, 0, rr);
    g.addColorStop(0, '#5a1f0e');
    g.addColorStop(1, '#1c0a06');
    circle(ctx, 0, 0, rr, g);
    ctx.save(); clip();
    ctx.strokeStyle = '#ff7a2e';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const y = -rr + (i + 0.5) * (2 * rr / 5);
      ctx.beginPath();
      ctx.moveTo(-rr, y);
      ctx.bezierCurveTo(-rr * 0.3, y + Math.sin(time + i) * 8, rr * 0.3, y - Math.sin(time + i * 2) * 8, rr, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 122, 46, 0.25)';
    ctx.beginPath(); ctx.arc(rr * 0.3, rr * 0.4, rr * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ring(ctx, 0, 0, rr, 2, '#ff7a2e');
  } else if (b.kind === 'ocean') {
    const g = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, rr * 0.1, 0, 0, rr);
    g.addColorStop(0, '#2f7fb8');
    g.addColorStop(0.7, '#144a75');
    g.addColorStop(1, '#0a2c4a');
    circle(ctx, 0, 0, rr, g);
    ctx.save(); clip();
    ctx.strokeStyle = 'rgba(110, 231, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-rr * 0.2 + i * 6, -rr * 0.5 + i * rr * 0.35, rr * (0.35 + i * 0.12), Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(110, 231, 255, 0.35)';
    ctx.beginPath(); ctx.arc(rr * 0.35, -rr * 0.3, rr * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-rr * 0.4, rr * 0.35, rr * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ring(ctx, 0, 0, rr, 2, '#6ee7ff');
  } else if (b.kind === 'desert') {
    const g = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, rr * 0.1, 0, 0, rr);
    g.addColorStop(0, '#d9a05b');
    g.addColorStop(1, '#7a4a1e');
    circle(ctx, 0, 0, rr, g);
    ctx.save(); clip();
    ctx.strokeStyle = 'rgba(122, 74, 30, 0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const y = -rr * 0.6 + i * rr * 0.4;
      ctx.beginPath();
      ctx.moveTo(-rr, y);
      ctx.quadraticCurveTo(0, y + 14, rr, y - 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 244, 200, 0.35)';
    ctx.beginPath(); ctx.arc(-rr * 0.35, -rr * 0.4, rr * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ring(ctx, 0, 0, rr, 2, '#ffb454');
  } else if (b.kind === 'gas') {
    const g = ctx.createLinearGradient(0, -rr, 0, rr);
    g.addColorStop(0, '#e8c88a');
    g.addColorStop(0.25, '#b98a4a');
    g.addColorStop(0.45, '#f2ddb0');
    g.addColorStop(0.65, '#a06a34');
    g.addColorStop(0.85, '#e0b878');
    g.addColorStop(1, '#8a5a28');
    circle(ctx, 0, 0, rr, g);
    ctx.save(); clip();
    ctx.fillStyle = 'rgba(255, 90, 60, 0.55)';
    ctx.beginPath(); ctx.ellipse(rr * 0.3, rr * 0.25, rr * 0.22, rr * 0.11, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, rr * 1.75, rr * 0.32, 0, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(232, 200, 138, 0.75)';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, rr * 1.45, rr * 0.24, 0, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(242, 221, 176, 0.6)';
    ctx.stroke();
    ctx.restore();
    ring(ctx, 0, 0, rr, 2, '#e8c88a');
  } else if (b.kind === 'ice') {
    const g = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, rr * 0.1, 0, 0, rr);
    g.addColorStop(0, '#cfe8f5');
    g.addColorStop(0.6, '#7fb2d4');
    g.addColorStop(1, '#3a6a8c');
    circle(ctx, 0, 0, rr, g);
    ctx.save(); clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath(); ctx.ellipse(0, -rr * 0.82, rr * 0.7, rr * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(58, 106, 140, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-rr * 0.8, -rr * 0.2 + i * rr * 0.3);
      ctx.lineTo(rr * 0.8, -rr * 0.1 + i * rr * 0.3);
      ctx.stroke();
    }
    ctx.restore();
    ring(ctx, 0, 0, rr, 2, '#cfe8f5');
  } else if (b.kind === 'wreck') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#5b7196';
    ctx.fillRect(-34, -9, 68, 18);
    ctx.fillStyle = '#2a3f6e';
    ctx.fillRect(10, -14, 22, 28);
    ctx.fillStyle = '#8fa3c8';
    ctx.beginPath(); ctx.moveTo(-34, -9); ctx.lineTo(-46, 0); ctx.lineTo(-34, 9); ctx.closePath(); ctx.fill();
    const blink = 0.5 + 0.5 * Math.sin(time * 4);
    circle(ctx, 20, -14, 4, `rgba(255, 107, 94, ${blink.toFixed(2)})`);
    ctx.strokeStyle = '#3a4a6a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(-2, 9); ctx.stroke();
  } else if (b.kind === 'anomaly') {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rr);
    g.addColorStop(0, 'rgba(190, 120, 255, 0.9)');
    g.addColorStop(0.55, 'rgba(120, 60, 200, 0.55)');
    g.addColorStop(1, 'rgba(80, 30, 140, 0)');
    circle(ctx, 0, 0, rr, g);
    ctx.strokeStyle = 'rgba(220, 180, 255, 0.8)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, rr * (0.3 + i * 0.22), time * (0.6 + i * 0.2), time * (0.6 + i * 0.2) + Math.PI * 1.4);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    circle(ctx, 0, 0, 6, '#e8d0ff');
  }
  ctx.restore();
  bodyLabel(ctx, sx, sy, r, b);
}

export function drawShip(ctx, ship, cam, time) {
  const z = cam.zoom;
  const sx = (ship.x - cam.x) * z;
  const sy = (ship.y - cam.y) * z;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(z, z);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 26 + Math.sin(time * 40) * 7 + Math.random() * 5;
    const fg = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    fg.addColorStop(1, 'rgba(255, 107, 94, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -7);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-12, 7);
    ctx.closePath();
    ctx.fill();
  }
  // The SS Vela: a swept dart with a cyan canopy and twin fins.
  ctx.fillStyle = '#c8d6e8';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a3f6e';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.ellipse(4, 0, 7, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  label(ctx, sx, sy + 34, 'SS VELA', PALETTE.cyan);
}

export function drawScan(ctx, scanner, ship, cam) {
  if (!scanner) return;
  const z = cam.zoom;
  const toScreen = (x, y) => [(x - cam.x) * z, (y - cam.y) * z];
  for (const p of scanner.pulses) {
    const [sx, sy] = toScreen(p.x, p.y);
    const r = (30 + p.t * 320) * z;
    ctx.globalAlpha = Math.max(0, 0.7 * (1 - p.t / 1.2));
    ring(ctx, sx, sy, r, 3, PALETTE.amber);
    ctx.globalAlpha = 1;
  }
  const a = scanner.active;
  if (!a) return;
  const [tx, ty] = toScreen(a.body.x, a.body.y);
  const [sx, sy] = toScreen(ship.x, ship.y);
  const px = sx + (tx - sx) * a.pulse;
  const py = sy + (ty - sy) * a.pulse;
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.7)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ring(ctx, px, py, (14 + a.pulse * 10) * z, 2, PALETTE.cyan);
  ring(ctx, tx, ty, (a.body.r + 10) * z, 2, PALETTE.cyan);
  ctx.beginPath();
  ctx.arc(tx, ty, (a.body.r + 18) * z, -Math.PI / 2, -Math.PI / 2 + a.progress * Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.amber;
  ctx.stroke();
  label(ctx, tx, ty - (a.body.r + 18) * z - 12, `SCANNING ${Math.round(a.progress * 100)}%`, PALETTE.amber);
}

export function drawWorld(ctx, world, ship, scanner, cam, time) {
  drawBackground(ctx, world, cam, time);
  for (const b of world.bodies) {
    if (b.hidden) continue;
    drawBody(ctx, b, cam, time);
  }
  drawScan(ctx, scanner, ship, cam);
  drawShip(ctx, ship, cam, time);
}
