// HUD and screens: the resource bar, the discovery log, the banner, the
// minimap, and the title / end screens. All drawn on the same canvas so
// every screenshot shows the full game.

import { PALETTE, VIEW_W, VIEW_H, TUNING, STRINGS } from './config.js';
import { discoveriesFound, discoveriesTotal } from './discoveries.js';

function bar(ctx, x, y, w, h, frac, fill, labelText, valueText) {
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(labelText, x, y - 5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 5);
}

export function drawHud(ctx, ship, world, log, clock, state) {
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 64, VIEW_W, 1);
  ctx.font = '700 17px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('SS VELA', 18, 26);
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('THE VELA REACH', 18, 44);
  bar(ctx, 170, 34, 170, 12, ship.fuel / 100, PALETTE.cyan, 'FUEL', `${Math.ceil(ship.fuel)}`);
  bar(ctx, 360, 34, 130, 12, ship.hull / 100, ship.hull < 30 ? PALETTE.coral : '#7ee787', 'HULL', `${Math.ceil(ship.hull)}`);
  bar(ctx, 510, 34, 170, 12, ship.data / TUNING.dataGoal, PALETTE.amber, `DATA  ${ship.data}/${TUNING.dataGoal}`, `${discoveriesFound(world)}/${discoveriesTotal(world)} BODIES`);
  // Mission clock, right.
  const t = Math.max(0, Math.ceil(clock));
  const mm = String(Math.floor(t / 60)).padStart(1, '0');
  const ss = String(t % 60).padStart(2, '0');
  ctx.font = '700 22px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = t < 60 ? PALETTE.coral : PALETTE.text;
  ctx.fillText(`${mm}:${ss}`, VIEW_W - 18, 30);
  ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('MISSION CLOCK', VIEW_W - 18, 48);
  // Objective line under the bar.
  ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = ship.data >= TUNING.dataGoal ? PALETTE.amber : PALETTE.textDim;
  ctx.fillText(
    ship.data >= TUNING.dataGoal
      ? '▶ SURVEY COMPLETE — DOCK AT HAVEN RING TO FINISH THE RUN'
      : '▶ SURVEY THE SYSTEM — SCAN BODIES (HOLD E NEAR ONE) · GATHER 200 DATA',
    18, 86,
  );

  drawLog(ctx, log);
  drawMinimap(ctx, world, ship);
  if (log.banner) drawBanner(ctx, log.banner, log.bannerT);
  if (state === 'playing') {
    ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(223, 233, 255, 0.55)';
    ctx.fillText('WASD / ARROWS thrust · E hold to scan · M sound', 18, VIEW_H - 14);
  }
}

function drawLog(ctx, log) {
  const x = VIEW_W - 288;
  const y = 96;
  const w = 270;
  const h = 216;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '700 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`${log.entries.length} FOUND`, x + w - 62, y + 20);
  if (log.entries.length === 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Nothing found yet.', x + 12, y + 48);
    ctx.fillText('Fly to a labelled world', x + 12, y + 68);
    ctx.fillText('and hold E to scan it.', x + 12, y + 88);
    return;
  }
  let cy = y + 46;
  ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
  for (const e of log.entries.slice(0, 5)) {
    const dot = e.type === 'hazard' ? PALETTE.coral : PALETTE.amber;
    ctx.fillStyle = dot;
    ctx.beginPath(); ctx.arc(x + 18, cy - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(e.title, x + 30, cy);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    const gain = [e.data ? `+${e.data} DATA` : '', e.fuel ? `+${e.fuel} FUEL` : '', e.hull ? `${e.hull} HULL` : ''].filter(Boolean).join('  ');
    ctx.fillText(`${e.body} — ${gain || 'logged'}`, x + 30, cy + 15);
    ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
    cy += 36;
  }
}

function drawMinimap(ctx, world, ship) {
  const x = 18;
  const y = VIEW_H - 118;
  const w = 190;
  const h = 100;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '700 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('SYSTEM MAP', x + 8, y + 14);
  const kx = w / TUNING.worldW;
  const ky = h / TUNING.worldH;
  const starX = x + world.star.x * kx;
  const starY = y + world.star.y * ky;
  ctx.fillStyle = '#ffb454';
  ctx.beginPath(); ctx.arc(starX, starY, 4, 0, Math.PI * 2); ctx.fill();
  for (const b of world.bodies) {
    if (b.hidden) continue;
    ctx.fillStyle = b.scanned ? PALETTE.amber : '#8fa3c8';
    ctx.beginPath(); ctx.arc(x + b.x * kx, y + b.y * ky, b.id === 'haven' ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath(); ctx.arc(x + ship.x * kx, y + ship.y * ky, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.6)';
  ctx.beginPath(); ctx.arc(x + ship.x * kx, y + ship.y * ky, 7, 0, Math.PI * 2); ctx.stroke();
}

function drawBanner(ctx, entry, t) {
  const fade = t < 0.25 ? t / 0.25 : t > 3.8 ? Math.max(0, (4.5 - t) / 0.7) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  const w = 560;
  const h = 104;
  const x = (VIEW_W - w) / 2;
  const y = 110;
  ctx.fillStyle = 'rgba(10, 16, 38, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = entry.type === 'hazard' ? PALETTE.coral : PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.textAlign = 'center';
  ctx.font = '700 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = entry.type === 'hazard' ? PALETTE.coral : PALETTE.amber;
  ctx.fillText('✦ DISCOVERY ✦', VIEW_W / 2, y + 26);
  ctx.font = '700 22px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(entry.title, VIEW_W / 2, y + 56);
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.textDim;
  wrap(ctx, entry.text, VIEW_W / 2, y + 80, w - 48, 18);
  ctx.restore();
}

export function drawTitle(ctx, world, ship, scanner, cam, time) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '700 64px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(STRINGS.title, VIEW_W / 2, 240);
  ctx.font = '600 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(STRINGS.subtitle, VIEW_W / 2, 272);
  ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.textDim;
  wrap(ctx, STRINGS.goal, VIEW_W / 2, 320, 640, 22);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.font = '700 18px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', VIEW_W / 2, 470);
  ctx.globalAlpha = 1;
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(STRINGS.startHint, VIEW_W / 2, 510);
}

export function drawEnd(ctx, result, ship, world) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A solid panel behind the summary so the world behind never fights the text.
  ctx.fillStyle = 'rgba(10, 16, 38, 0.92)';
  ctx.fillRect(VIEW_W / 2 - 350, 178, 700, 368);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(VIEW_W / 2 - 349.5, 178.5, 700, 368);
  ctx.textAlign = 'center';
  const win = result === 'win';
  ctx.font = '700 52px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = win ? PALETTE.amber : PALETTE.coral;
  ctx.fillText(win ? 'SURVEY COMPLETE' : 'MISSION FAILED', VIEW_W / 2, 220);
  ctx.font = '16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.text;
  const lines = win
    ? ['The SS Vela docks at Haven Ring with a full survey in hand.',
       'The Reach keeps its secrets no longer — and the Veil has more to tell.']
    : ['The Vela Reach is unforgiving. The survey ends here —',
       'but the charts you made survive for the next crew.'];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 268 + i * 26));
  // Run summary: the numbers a pilot keeps.
  const rows = [
    ['DATA GATHERED', `${ship.data} / ${TUNING.dataGoal}`],
    ['WORLDS SURVEYED', `${discoveriesFound(world)} / ${discoveriesTotal(world)}`],
    ['FUEL REMAINING', `${Math.ceil(ship.fuel)}`],
    ['HULL REMAINING', `${Math.ceil(ship.hull)}`],
  ];
  ctx.font = '600 15px ui-monospace, Menlo, Consolas, monospace';
  rows.forEach((r, i) => {
    const y = 360 + i * 30;
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(r[0], VIEW_W / 2 - 20, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(r[1], VIEW_W / 2 + 20, y);
  });
  ctx.font = '700 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_W / 2, 510);
}

function wrap(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, cy);
      line = w;
      cy += lh;
    } else line = test;
  }
  ctx.fillText(line, cx, cy);
}
