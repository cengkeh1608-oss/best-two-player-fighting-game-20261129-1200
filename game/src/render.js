// EMBERFIST — render.js: everything the eye sees, one job only.
// Draws the forge stage, the two smiths (vector-drawn, distinct silhouettes),
// particles, HUD and banners. It never changes game state.

import { VIEW_W, VIEW_H, FLOOR_Y, STAGE } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// --- stage -----------------------------------------------------------------
export function drawStage(ctx, t, heatPulse) {
  // Back wall: dark forge gradient, furnace glow on the right.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1a0f0a');
  g.addColorStop(0.62, '#2b150c');
  g.addColorStop(1, '#160b06');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Furnace glow (right).
  const glow = ctx.createRadialGradient(STAGE.furnaceX, STAGE.furnaceY, 10, STAGE.furnaceX, STAGE.furnaceY, 260);
  const pulse = 0.55 + 0.25 * Math.sin(t * 0.05) + heatPulse * 0.2;
  glow.addColorStop(0, `rgba(255,140,30,${0.55 * pulse})`);
  glow.addColorStop(1, 'rgba(255,140,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(STAGE.furnaceX - 280, STAGE.furnaceY - 280, 560, 560);

  // Furnace mouth.
  ctx.fillStyle = '#3a1c0e';
  rr(ctx, STAGE.furnaceX - 70, STAGE.furnaceY - 60, 140, 130, 12); ctx.fill();
  ctx.fillStyle = '#ff9a2e';
  rr(ctx, STAGE.furnaceX - 52, STAGE.furnaceY - 42, 104, 92, 10); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  rr(ctx, STAGE.furnaceX - 40, STAGE.furnaceY - 28, 80, 64, 8); ctx.fill();
  // Furnace bars.
  ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 6;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(STAGE.furnaceX - 52, STAGE.furnaceY + i * 26);
    ctx.lineTo(STAGE.furnaceX + 52, STAGE.furnaceY + i * 26); ctx.stroke();
  }

  // Bellows (left): wooden boards with accordion folds, pumping slowly.
  const b = Math.sin(t * 0.04) * 5;
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(STAGE.bellowsX - 52, STAGE.bellowsY - 58, 104, 14); // top board
  ctx.fillRect(STAGE.bellowsX - 52, STAGE.bellowsY + 6 + b, 104, 14); // bottom board
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(STAGE.bellowsX - 52, STAGE.bellowsY - 44);
  for (let i = 0; i < 4; i++) {
    const yy = STAGE.bellowsY - 44 + ((i + 1) * (50 + b)) / 4;
    ctx.lineTo(STAGE.bellowsX + (i % 2 === 0 ? 40 : -40), yy - 12);
    ctx.lineTo(STAGE.bellowsX - 52, yy);
  }
  ctx.stroke();
  // Bellows nozzle pointing at the furnace.
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.moveTo(STAGE.bellowsX + 52, STAGE.bellowsY - 20);
  ctx.lineTo(STAGE.bellowsX + 92, STAGE.bellowsY - 8);
  ctx.lineTo(STAGE.bellowsX + 92, STAGE.bellowsY + 4);
  ctx.lineTo(STAGE.bellowsX + 52, STAGE.bellowsY - 6);
  ctx.closePath(); ctx.fill();

  // Hanging lanterns (warm pools of light in the empty middle band).
  for (const lx of [470, 830]) {
    const lg = ctx.createRadialGradient(lx, 190, 6, lx, 190, 150);
    lg.addColorStop(0, 'rgba(255,180,70,0.35)');
    lg.addColorStop(1, 'rgba(255,180,70,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 150, 40, 300, 300);
    ctx.fillStyle = '#2a1a10';
    rr(ctx, lx - 16, 160, 32, 56, 6); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    rr(ctx, lx - 10, 168, 20, 40, 4); ctx.fill();
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(lx - 18, 152, 36, 8);
    ctx.fillRect(lx - 18, 216, 36, 8);
  }

  // Anvil, centre-back, behind the fighters.
  ctx.fillStyle = '#23272e';
  ctx.beginPath();
  ctx.moveTo(STAGE.anvilX - 58, STAGE.anvilY - 52);
  ctx.lineTo(STAGE.anvilX + 58, STAGE.anvilY - 52);
  ctx.lineTo(STAGE.anvilX + 34, STAGE.anvilY - 34);
  ctx.lineTo(STAGE.anvilX + 22, STAGE.anvilY - 8);
  ctx.lineTo(STAGE.anvilX + 26, STAGE.anvilY);
  ctx.lineTo(STAGE.anvilX - 26, STAGE.anvilY);
  ctx.lineTo(STAGE.anvilX - 22, STAGE.anvilY - 8);
  ctx.lineTo(STAGE.anvilX - 34, STAGE.anvilY - 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d434d';
  ctx.fillRect(STAGE.anvilX - 58, STAGE.anvilY - 58, 116, 8);

  // Hanging chains + tools on the back wall.
  ctx.strokeStyle = '#453322'; ctx.lineWidth = 3;
  for (const cx of [330, 470, 830, 950]) {
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, 120); ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.beginPath(); ctx.arc(cx, 132, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Floor: stone slabs with a warm centre.
  const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  fg.addColorStop(0, '#4a3423');
  fg.addColorStop(1, '#241608');
  ctx.fillStyle = fg;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = i * 160 + ((i % 2) * 80);
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y); ctx.lineTo(x - 20, VIEW_H); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, FLOOR_Y + 34); ctx.lineTo(VIEW_W, FLOOR_Y + 34); ctx.stroke();
  // Hot glow strip where the forge light hits the floor.
  const hg = ctx.createRadialGradient(640, FLOOR_Y + 10, 10, 640, FLOOR_Y + 10, 420);
  hg.addColorStop(0, 'rgba(255,120,20,0.20)');
  hg.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(200, FLOOR_Y, 880, VIEW_H - FLOOR_Y);
}

// --- fighters ---------------------------------------------------------------
function drawHammer(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.fillStyle = color;
  rr(ctx, len - 8, -16, 34, 32, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, len - 8, -16, 34, 10, 6); ctx.fill();
  ctx.restore();
}

function drawBlade(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -5); ctx.lineTo(len, -2); ctx.lineTo(len + 14, 0); ctx.lineTo(len, 2); ctx.lineTo(0, 5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#123a3f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, 0); ctx.stroke();
  ctx.restore();
}

export function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.state === 'walk' ? Math.sin(f.walkBob * 0.5) * 3 : Math.sin(t * 0.06) * 1.5;
  const lean = f.state === 'hit' ? -dir * 0.18 : f.state === 'attack' ? dir * 0.08 : 0;
  const flash = f.attackFlash > 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(lean);

  if (f.state === 'ko') {
    // Lying flat on the floor; the weapon lies dropped beside the body.
    ctx.rotate(dir * Math.PI / 2 * 0.92);
    ctx.translate(0, -d.height * 0.28);
    drawBody(ctx, f, t, 0, true);
    ctx.restore();
    ctx.save();
    ctx.translate(f.x + dir * (d.width * 0.9), FLOOR_Y - 10);
    ctx.rotate(dir * 0.12);
    if (d.id === 'bram') drawHammer(ctx, 0, 0, 0, d.hammerLen * 0.7, '#8a8f99');
    else drawBlade(ctx, 0, 0, 0, d.hammerLen * 0.7, '#5a8a86');
    ctx.restore();
    return;
  }

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, d.width * 0.62, 9, 0, 0, Math.PI * 2); ctx.fill();

  drawBody(ctx, f, t, bob, false);
  ctx.restore();

  // Block shimmer: a visible guard arc in front.
  if (f.state === 'block') {
    ctx.save();
    ctx.translate(f.x + dir * (d.width / 2 + 12), f.y - d.height * 0.55);
    ctx.strokeStyle = 'rgba(120,220,255,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 44, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,220,255,0.3)';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(0, 0, 44, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
    ctx.restore();
  }

  // Hit flash overlay is drawn by drawBody via `flash`.
  if (flash) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(f.x, f.y - d.height / 2, d.width * 0.7, d.height * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawBody(ctx, f, t, bob, lying) {
  const d = f.def;
  const dir = f.facing;
  const w = d.width, h = d.height;
  const legH = h * 0.3, torsoH = h * 0.42, headR = h * 0.11;

  // Legs (apron-covered, boots).
  ctx.fillStyle = '#2b1a10';
  const step = f.state === 'walk' ? Math.sin(f.walkBob * 0.5) * 8 : 0;
  ctx.fillRect(-w * 0.32 - 4 + step, -legH + bob * 0.3, w * 0.26, legH);
  ctx.fillRect(w * 0.06 - 4 - step, -legH + bob * 0.3, w * 0.26, legH);
  ctx.fillStyle = '#17100a';
  ctx.fillRect(-w * 0.36 - 4 + step, -10, w * 0.32, 10);
  ctx.fillRect(w * 0.04 - 4 - step, -10, w * 0.32, 10);

  // Torso + apron.
  ctx.fillStyle = d.apron;
  rr(ctx, -w * 0.42, -legH - torsoH, w * 0.84, torsoH + 6, 10); ctx.fill();
  ctx.fillStyle = d.color;
  rr(ctx, -w * 0.42, -legH - torsoH, w * 0.84, 16, 8); ctx.fill(); // chest band
  // Apron straps.
  ctx.strokeStyle = d.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-w * 0.25, -legH - torsoH); ctx.lineTo(-w * 0.18, -legH - torsoH + 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.25, -legH - torsoH); ctx.lineTo(w * 0.18, -legH - torsoH + 26); ctx.stroke();

  // Head: skin, bandana in fighter colour, eyes.
  const hy = -legH - torsoH - headR + 4 + bob * 0.3;
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(0, hy, headR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.color;
  ctx.beginPath(); ctx.arc(0, hy - 2, headR, Math.PI, Math.PI * 2); ctx.fill(); // bandana cap
  ctx.fillRect(-headR, hy - headR - 2, headR * 2, 7);
  // Bandana tails flutter behind.
  ctx.fillStyle = d.dark;
  ctx.beginPath(); ctx.moveTo(-dir * headR * 0.7, hy - 6);
  ctx.lineTo(-dir * (headR + 16 + Math.sin(t * 0.15) * 4), hy + 2);
  ctx.lineTo(-dir * headR * 0.7, hy + 4); ctx.closePath(); ctx.fill();
  // Eyes: determined, looking at the foe.
  ctx.fillStyle = '#1a0f08';
  ctx.beginPath(); ctx.arc(dir * headR * 0.35, hy - 1, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(dir * headR * 0.75, hy - 1, 2.4, 0, Math.PI * 2); ctx.fill();

  // Arms + weapon. Angle depends on state/attack phase. Lying fighters hold
  // nothing: their weapon is drawn dropped on the floor by drawFighter.
  const shoulderY = -legH - torsoH + 26;
  const handX = dir * (w * 0.42);
  let weaponAngle = -0.5 * dir;
  let weaponLen = d.hammerLen;
  if (!lying) {
    if (f.state === 'attack') {
      const phase = f.attackPhase();
      const dAtt = f.attackDef();
      if (phase === 'startup') weaponAngle = dir * (f.attack === 'slam' || f.attack === 'molten' ? -2.2 : -1.2);
      else if (phase === 'active') weaponAngle = dir * ((f.attack === 'slam' || f.attack === 'molten') ? 0.15 : 0.6);
      else weaponAngle = dir * 0.4;
      if (f.attack === 'molten') weaponLen = d.hammerLen + 26;
      void dAtt;
    } else if (f.state === 'block') {
      weaponAngle = dir * -1.5;
    } else if (f.state === 'win') {
      weaponAngle = dir * -2.4;
    }
  }
  // Rear arm.
  ctx.strokeStyle = d.skin; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-dir * w * 0.2, shoulderY + 6);
  ctx.lineTo(handX * 0.7, shoulderY + 22); ctx.stroke();
  // Weapon (hammer for Bram, tongs-blade for Selka) in the front hand.
  const wx = dir * (w * 0.42);
  const wy = shoulderY + 18 + bob * 0.3;
  if (!lying) {
    if (d.id === 'bram') drawHammer(ctx, wx, wy, weaponAngle, weaponLen, '#c8ccd4');
    else drawBlade(ctx, wx, wy, weaponAngle, weaponLen, '#9fe8e0');
  }
  // Front arm to the weapon grip.
  ctx.strokeStyle = d.skin; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(dir * w * 0.28, shoulderY + 4);
  ctx.lineTo(wx, wy); ctx.stroke();

  // Heat glow: when heat is full, the weapon smoulders.
  if (f.heat >= 100 && f.state !== 'ko') {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.3);
    ctx.fillStyle = '#ff5a00';
    ctx.beginPath(); ctx.arc(wx + dir * weaponLen * 0.5, wy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// --- particles, damage numbers ----------------------------------------------
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke();
    } else if (p.kind === 'ember') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'smoke') {
      ctx.fillStyle = 'rgba(120,110,100,0.5)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  for (const fl of floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
    ctx.font = `900 ${fl.size}px Arial, sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = '#1a0f08';
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
    ctx.restore();
  }
}

// --- HUD ----------------------------------------------------------------------
export function drawHUD(ctx, p1, p2, timerFrames, roundLabel) {
  const barW = 480, barH = 26, y = 26;
  // P1 (left) health.
  drawHealthBar(ctx, 40, y, barW, barH, p1.hp, p1.def.color, false);
  // P2 (right) health.
  drawHealthBar(ctx, VIEW_W - 40 - barW, y, barW, barH, p2.hp, p2.def.color, true);
  // Names + round pips.
  ctx.textAlign = 'left';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.name, 40, y + barH + 26);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, VIEW_W - 40, y + barH + 26);
  drawPips(ctx, 40, y + barH + 44, p1.roundsWon, p1.def.color);
  drawPips(ctx, VIEW_W - 40, y + barH + 44, p2.roundsWon, p2.def.color, true);
  // Timer.
  const secs = Math.max(0, Math.ceil(timerFrames / 60));
  ctx.textAlign = 'center';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.fillStyle = secs <= 10 ? '#ff5040' : '#ffd23e';
  ctx.lineWidth = 6; ctx.strokeStyle = '#1a0f08';
  ctx.strokeText(String(secs), VIEW_W / 2, y + 36);
  ctx.fillText(String(secs), VIEW_W / 2, y + 36);
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText(roundLabel, VIEW_W / 2, y + 58);
  // Heat bars under the health bars.
  drawHeatBar(ctx, 40, y + barH + 62, barW, 10, p1.heat, p1.def.color, false);
  drawHeatBar(ctx, VIEW_W - 40 - barW, y + barH + 62, barW, 10, p2.heat, p2.def.color, true);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffb347';
  ctx.fillText('HEAT — full = MOLTEN SLAM (J / M)', 40, y + barH + 88);
  ctx.textAlign = 'right';
  ctx.fillText('GUARD breaks when the blue bar empties', VIEW_W - 40, y + barH + 88);
  // Guard bars (thin, blue) just under heat.
  drawGuardBar(ctx, 40, y + barH + 94, barW, 6, p1.guard, false);
  drawGuardBar(ctx, VIEW_W - 40 - barW, y + barH + 94, barW, 6, p2.guard, true);
}

function drawHealthBar(ctx, x, y, w, h, hp, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  rr(ctx, x, y, w, h, 4); ctx.fill();
  const fillW = Math.max(0, (w * hp) / 100);
  const fx = flip ? x + w - fillW : x;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  rr(ctx, fx, y, fillW, h, 4); ctx.fill();
  // Tick marks every 25.
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w * i) / 4, y); ctx.lineTo(x + (w * i) / 4, y + h); ctx.stroke();
  }
}

function drawPips(ctx, x, y, won, color, right) {
  for (let i = 0; i < 2; i++) {
    const px = right ? x - i * 26 : x + i * 26;
    ctx.beginPath(); ctx.arc(px - (right ? 10 : -10) + (right ? 0 : 0), y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawHeatBar(ctx, x, y, w, h, heat, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  const fillW = (w * heat) / 100;
  const fx = flip ? x + w - fillW : x;
  ctx.fillStyle = heat >= 100 ? '#ff5a00' : color;
  if (fillW > 0) { rr(ctx, fx, y, fillW, h, 3); ctx.fill(); }
}

function drawGuardBar(ctx, x, y, w, h, guard, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  const fillW = (w * guard) / 100;
  const fx = flip ? x + w - fillW : x;
  ctx.fillStyle = '#5ec8ff';
  if (fillW > 0) { rr(ctx, fx, y, fillW, h, 3); ctx.fill(); }
}

// --- banners ------------------------------------------------------------------
export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 92px Arial, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.fillStyle = color || '#ffd23e';
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 10);
  if (sub) {
    ctx.font = '700 26px Arial, sans-serif';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(sub, VIEW_W / 2, VIEW_H / 2 + 40);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 40);
  }
  ctx.restore();
}

export function drawTitle(ctx, t, mouse) {
  // Title screen: big name, the two smiths facing off, menu buttons.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 110px Arial, sans-serif';
  ctx.lineWidth = 14; ctx.strokeStyle = '#1a0f08';
  ctx.strokeText('EMBERFIST', VIEW_W / 2, 190);
  const tg = ctx.createLinearGradient(0, 110, 0, 200);
  tg.addColorStop(0, '#ffd23e'); tg.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = tg;
  ctx.fillText('EMBERFIST', VIEW_W / 2, 190);
  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillStyle = '#ffe9c8';
  ctx.fillText('Two rival smiths settle the forge — best of 3 rounds, 60 seconds a round', VIEW_W / 2, 232);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('BRAM the Anvil-Breaker  vs  SELKA the Quick-Tong', VIEW_W / 2, 266);

  // Buttons.
  const buttons = [
    { id: 'pvp', label: 'FIGHT 2 PLAYERS  (keyboard vs keyboard)', y: 330 },
    { id: 'cpu', label: 'FIGHT THE CPU  (you are BRAM, P2 is CPU)', y: 410 },
  ];
  for (const b of buttons) {
    const w = 620, h = 56, x = VIEW_W / 2 - w / 2;
    const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= b.y && mouse.y <= b.y + h;
    ctx.fillStyle = hover ? '#ff7a1a' : '#7a3c10';
    rr(ctx, x, b.y, w, h, 10); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
    rr(ctx, x, b.y, w, h, 10); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText(b.label, VIEW_W / 2, b.y + 36);
  }
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillStyle = '#d8c8b0';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G swing · H slam · J Molten Slam · Shift dash', VIEW_W / 2, 500);
  ctx.fillText('P2 — Arrows move/jump/block · , . / jab/swing/slam · M Molten Slam · Right Shift dash', VIEW_W / 2, 528);
  ctx.fillText('Jab beats slam startup · Swing beats jab reach · Block beats swing · Slam breaks guard · Heat wins rounds', VIEW_W / 2, 566);
  ctx.fillStyle = '#8a7a66';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('M mute · R restart after a match · click a button or press 1 / 2 to start', VIEW_W / 2, 620);
  return buttons;
}

export function drawMatchEnd(ctx, winner, loser) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 84px Arial, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(`${winner.name} WINS`, VIEW_W / 2, 300);
  ctx.fillStyle = winner.def.color;
  ctx.fillText(`${winner.name} WINS`, VIEW_W / 2, 300);
  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${winner.name} ${winner.def.title} — ${winner.roundsWon} rounds to ${loser.roundsWon}. The forge is theirs.`, VIEW_W / 2, 350);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Press R or click to fight again', VIEW_W / 2, 410);
}
