// EMBERFIST — game.js: the match itself, one job only.
// Owns the state machine (title → intro → fight → round end → match end),
// hit resolution, hitstop, screen shake, particles, damage numbers, the CPU
// opponent and the ?shot= harness the screenshots use. Fighters and drawing
// live in fighter.js and render.js.

import { ATTACKS, FLOOR_Y, HEAT_MAX, ROUNDS_TO_WIN, ROUND_TIME_FRAMES, STAGE_LEFT, STAGE_RIGHT, VIEW_H, VIEW_W, FIGHTERS } from './config.js';
import { Fighter, STATE } from './fighter.js';
import * as input from './input.js';
import * as sfx from './audio.js';
import * as render from './render.js';

const PHASE = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight',
  ROUND_END: 'roundend', MATCH_END: 'matchend',
};

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function rand(seedObj) {
  // Tiny deterministic RNG for the CPU and the shot harness.
  seedObj.s = (seedObj.s * 1664525 + 1013904223) >>> 0;
  return seedObj.s / 4294967296;
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.p1 = new Fighter(FIGHTERS.bram, 420, 1);
    this.p2 = new Fighter(FIGHTERS.selka, 860, -1);
    this.phase = PHASE.TITLE;
    this.phaseFrame = 0;
    this.round = 1;
    this.timer = ROUND_TIME_FRAMES;
    this.hitstop = 0;
    this.shake = 0;
    this.particles = [];
    this.floaters = [];
    this.banner = null;
    this.bannerSub = null;
    this.bannerColor = '#ffd23e';
    this.vsCpu = false;
    this.seed = { s: 12345 };
    this.emberTimer = 0;
    this.frozen = false; // shot harness: render one frozen moment
    this.winner = null;
    this.loser = null;
    this.titleButtons = [];
    this.announced = new Set();
    this.applyShot();
  }

  // --- ?shot= harness: deterministic stills for the screenshots --------------
  applyShot() {
    const q = new URLSearchParams(window.location.search);
    const shot = q.get('shot');
    if (!shot) return;
    const seed = Number(q.get('seed') || 7);
    this.seed = { s: seed * 7919 + 13 };
    this.startMatch(false);
    if (shot === 'title') { this.phase = PHASE.TITLE; this.frozen = true; return; }
    if (shot === 'fight') {
      this.phase = PHASE.FIGHT;
      this.p1.hp = 62; this.p2.hp = 78;
      this.p1.heat = 64; this.p2.heat = 41;
      this.timer = 47 * 60;
      this.p1.x = 560; this.p2.x = 690;
      this.p1.y = FLOOR_Y; this.p2.y = FLOOR_Y;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.startAttack('swing'); this.p1.stateFrame = 13; // active frame
      this.p2.state = STATE.BLOCK; this.p2.blocking = true;
      this.p2.stateFrame = 4;
      this.spawnSparks(660, 480, '#ffd23e', 14);
      this.spawnSparks(660, 500, '#ff7a1a', 8);
      this.addFloater(660, 440, '8', '#ffd23e', 30);
      this.frozen = true;
      return;
    }
    if (shot === 'special') {
      this.phase = PHASE.FIGHT;
      this.p1.hp = 45; this.p2.hp = 52;
      this.p1.heat = 100; this.p2.heat = 88;
      this.timer = 31 * 60;
      this.p1.x = 520; this.p2.x = 700;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.startAttack('molten'); this.p1.stateFrame = 26; // active frame
      this.p2.state = STATE.HIT; this.p2.stateFrame = 2; this.p2.stunFrames = 30;
      this.p2.vx = 10;
      this.spawnSparks(690, 430, '#ff5a00', 22);
      this.spawnSparks(690, 470, '#ffd23e', 14);
      this.addFloater(690, 390, '22', '#ff5a00', 40);
      this.shake = 10;
      this.frozen = true;
      return;
    }
    if (shot === 'ko') {
      this.phase = PHASE.ROUND_END;
      this.p1.hp = 38; this.p2.hp = 0;
      this.p1.roundsWon = 1; this.p2.roundsWon = 0;
      this.timer = 12 * 60;
      this.p1.x = 560; this.p2.x = 760;
      this.p1.state = STATE.WIN; this.p1.stateFrame = 20;
      this.p2.state = STATE.KO; this.p2.stateFrame = 20;
      this.banner = 'K.O.!';
      this.bannerSub = 'BRAM takes Round 1';
      this.bannerColor = '#ff5040';
      this.spawnSparks(760, 560, '#c8ccd4', 10);
      this.frozen = true;
    }
  }

  startMatch(vsCpu) {
    this.vsCpu = vsCpu;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.timer = ROUND_TIME_FRAMES;
    this.particles = [];
    this.floaters = [];
    this.hitstop = 0;
    this.shake = 0;
    this.phase = PHASE.INTRO;
    this.phaseFrame = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'First to 2 rounds takes the forge';
    this.bannerColor = '#ffd23e';
    sfx.sfxBell();
  }

  endRound(winner, loser, reason) {
    winner.roundsWon++;
    winner.state = STATE.WIN;
    winner.stateFrame = 0;
    this.phase = PHASE.ROUND_END;
    this.phaseFrame = 0;
    this.banner = reason === 'timeout' ? 'TIME!' : 'K.O.!';
    this.bannerSub = `${winner.name} takes Round ${this.round}`;
    this.bannerColor = reason === 'timeout' ? '#ffd23e' : '#ff5040';
    sfx.sfxRoundWin();
  }

  endMatch() {
    this.winner = this.p1.roundsWon >= ROUNDS_TO_WIN ? this.p1 : this.p2;
    this.loser = this.winner === this.p1 ? this.p2 : this.p1;
    this.phase = PHASE.MATCH_END;
    this.phaseFrame = 0;
    this.banner = null;
  }

  // --- effects ----------------------------------------------------------------
  spawnSparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(this.seed) * Math.PI * 2;
      const sp = 2 + rand(this.seed) * 7;
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        life: 14 + rand(this.seed) * 10, maxLife: 24,
        color, size: 2,
      });
    }
  }

  spawnEmberAmbient() {
    // Drifting forge embers, always on.
    if (this.particles.filter((p) => p.kind === 'ember').length > 26) return;
    this.particles.push({
      kind: 'ember',
      x: STAGE_LEFT + rand(this.seed) * (STAGE_RIGHT - STAGE_LEFT),
      y: VIEW_H * 0.55 + rand(this.seed) * 60,
      vx: (rand(this.seed) - 0.5) * 0.4, vy: -0.4 - rand(this.seed) * 0.7,
      life: 200, maxLife: 200,
      color: rand(this.seed) > 0.5 ? '#ffb347' : '#ff7a1a',
      size: 1 + rand(this.seed) * 2.2,
    });
  }

  addFloater(x, y, text, color, size) {
    this.floaters.push({ x, y, text, color, size: size || 26, life: 40, maxLife: 40 });
  }

  // --- input mapping ------------------------------------------------------------
  readPlayer(map) {
    return {
      left: input.actionHeld(map, 'left'),
      right: input.actionHeld(map, 'right'),
      jump: input.actionPressed(map, 'jump'),
      block: input.actionHeld(map, 'block'),
      jab: input.actionPressed(map, 'jab'),
      swing: input.actionPressed(map, 'swing'),
      slam: input.actionPressed(map, 'slam'),
      special: input.actionPressed(map, 'special'),
      dash: input.actionPressed(map, 'dash'),
    };
  }

  // Simple CPU: walk into range, pick an attack, block when the foe winds up.
  cpuInput(me, foe) {
    const d = foe.x - me.x;
    const dist = Math.abs(d);
    const inp = { left: false, right: false, jump: false, block: false, jab: false, swing: false, slam: false, special: false, dash: false };
    if (me.busy) return inp;
    const foeAttacking = foe.state === STATE.ATTACK && foe.attackPhase() === 'startup';
    if (foeAttacking && dist < 200 && rand(this.seed) < 0.55) { inp.block = true; return inp; }
    if (me.heat >= HEAT_MAX && dist < 170 && rand(this.seed) < 0.5) { inp.special = true; return inp; }
    if (dist > 120) {
      if (d > 0) inp.right = true; else inp.left = true;
      if (rand(this.seed) < 0.02) inp.dash = true;
      if (rand(this.seed) < 0.01) inp.jump = true;
      return inp;
    }
    const r = rand(this.seed);
    if (r < 0.3) inp.jab = true;
    else if (r < 0.55) inp.swing = true;
    else if (r < 0.7) inp.slam = true;
    else if (r < 0.78) inp.block = true;
    else if (r < 0.84) inp.jump = true;
    return inp;
  }

  // --- hit resolution -------------------------------------------------------------
  resolveHits() {
    for (const [att, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (att.state !== STATE.ATTACK || att.attackPhase() !== 'active' || att.attackHasHit) continue;
      const box = att.attackBox();
      if (!box) continue;
      if (!rectsOverlap(box, def.bodyBox())) continue;
      att.attackHasHit = true;
      const d = att.attackDef();
      const result = def.takeHit(d, att);
      att.attackFlash = 5;
      att.heat = Math.min(HEAT_MAX, att.heat + d.heat);
      const hx = def.x - def.facing * (def.width / 2);
      const hy = def.y - def.height * 0.6;
      if (result === 'block') {
        this.spawnSparks(hx, hy, '#5ec8ff', 8);
        this.hitstop = 2;
      } else if (result === 'guardbreak') {
        this.spawnSparks(hx, hy, '#5ec8ff', 18);
        this.addFloater(def.x, def.y - def.height - 30, 'GUARD BREAK', '#5ec8ff', 26);
        this.hitstop = 8;
        this.shake = 8;
      } else if (result === 'ko') {
        this.spawnSparks(hx, hy, '#ffd23e', 26);
        this.addFloater(def.x, def.y - def.height - 30, String(Math.round(d.damage * att.def.damageMul)), '#ff5040', 40);
        this.hitstop = 12;
        this.shake = 14;
        sfx.sfxKO();
        this.endRound(att, def, 'ko');
        return;
      } else {
        this.spawnSparks(hx, hy, d.name === 'Molten Slam' ? '#ff5a00' : '#ffd23e', 12 + Math.round(d.damage));
        this.addFloater(def.x, def.y - def.height - 30, String(Math.round(d.damage * att.def.damageMul)), '#ffffff', 26);
        this.hitstop = d.hitstop;
        this.shake = Math.max(this.shake, 3 + Math.round(d.damage / 4));
      }
    }
  }

  // --- per-frame ------------------------------------------------------------------
  update() {
    if (this.frozen) return;
    this.phaseFrame++;
    this.emberTimer++;
    if (this.emberTimer % 6 === 0) this.spawnEmberAmbient();

    // Particles + floaters always tick.
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < VIEW_H + 20);
    for (const fl of this.floaters) { fl.y -= 1.2; fl.life--; }
    this.floaters = this.floaters.filter((fl) => fl.life > 0);
    if (this.shake > 0) this.shake *= 0.88;

    if (this.phase === PHASE.TITLE) {
      const mouse = input.mousePos();
      const clicked = input.consumeClick();
      // Idle demo fighters behind the title.
      this.p1.x = 420 + Math.sin(this.phaseFrame * 0.01) * 6;
      this.p2.x = 860 - Math.sin(this.phaseFrame * 0.01) * 6;
      if (clicked) {
        for (const b of this.titleButtons) {
          if (mouse.x >= VIEW_W / 2 - 310 && mouse.x <= VIEW_W / 2 + 310 && mouse.y >= b.y && mouse.y <= b.y + 56) {
            sfx.unlockAudio();
            this.startMatch(b.id === 'cpu');
            return;
          }
        }
      }
      if (input.keyPressed('Digit1')) { sfx.unlockAudio(); this.startMatch(false); }
      if (input.keyPressed('Digit2')) { sfx.unlockAudio(); this.startMatch(true); }
      if (input.keyPressed('KeyM')) sfx.toggleMute();
      return;
    }

    if (this.phase === PHASE.INTRO) {
      if (this.phaseFrame === 45) { this.banner = 'FIGHT!'; this.bannerSub = null; sfx.sfxBell(); }
      if (this.phaseFrame >= 75) {
        this.phase = PHASE.FIGHT;
        this.phaseFrame = 0;
        this.banner = null;
      }
      return;
    }

    if (this.phase === PHASE.FIGHT) {
      if (this.hitstop > 0) { this.hitstop--; return; }
      this.timer--;
      if (this.timer <= 0) {
        const winner = this.p1.hp >= this.p2.hp ? this.p1 : this.p2;
        const loser = winner === this.p1 ? this.p2 : this.p1;
        this.endRound(winner, loser, 'timeout');
        return;
      }
      // Push bodies apart so fighters never overlap.
      const minDist = (this.p1.width + this.p2.width) / 2 - 6;
      const gap = this.p2.x - this.p1.x;
      if (Math.abs(gap) < minDist) {
        const push = (minDist - Math.abs(gap)) / 2;
        const dir = gap >= 0 ? 1 : -1;
        this.p1.x -= push * dir;
        this.p2.x += push * dir;
        this.p1.x = Math.max(STAGE_LEFT + this.p1.width / 2, this.p1.x);
        this.p2.x = Math.min(STAGE_RIGHT - this.p2.width / 2, this.p2.x);
      }
      const in1 = this.readPlayer(input.P1_KEYS);
      const in2 = this.vsCpu ? this.cpuInput(this.p2, this.p1) : this.readPlayer(input.P2_KEYS);
      this.p1.update(in1, this.p2);
      this.p2.update(in2, this.p1);
      this.resolveHits();
      if (input.keyPressed('KeyM')) sfx.toggleMute();
      return;
    }

    if (this.phase === PHASE.ROUND_END) {
      // Let the KO / win pose breathe, then next round or match end.
      if (this.hitstop > 0) { this.hitstop--; return; }
      this.p1.update({ left: false, right: false, jump: false, block: false, jab: false, swing: false, slam: false, special: false, dash: false }, this.p2);
      this.p2.update({ left: false, right: false, jump: false, block: false, jab: false, swing: false, slam: false, special: false, dash: false }, this.p1);
      if (this.phaseFrame >= 150) {
        if (this.p1.roundsWon >= ROUNDS_TO_WIN || this.p2.roundsWon >= ROUNDS_TO_WIN) {
          this.endMatch();
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === PHASE.MATCH_END) {
      if (input.keyPressed('KeyR') || input.consumeClick()) {
        this.startMatch(this.vsCpu);
      }
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    const heatPulse = Math.max(this.p1.heat, this.p2.heat) / 100;
    render.drawStage(ctx, this.phaseFrame + (this.phase === PHASE.TITLE ? this.phaseFrame : 0), heatPulse);
    render.drawParticles(ctx, this.particles);
    render.drawFighter(ctx, this.p2, this.phaseFrame);
    render.drawFighter(ctx, this.p1, this.phaseFrame);
    render.drawFloaters(ctx, this.floaters);
    ctx.restore();

    if (this.phase === PHASE.TITLE) {
      this.titleButtons = render.drawTitle(ctx, this.phaseFrame, input.mousePos());
      return;
    }
    const roundLabel = `ROUND ${this.round} · BEST OF 3`;
    render.drawHUD(ctx, this.p1, this.p2, this.timer, roundLabel);
    if (this.banner && (this.phase === PHASE.INTRO || this.phase === PHASE.ROUND_END)) {
      render.drawBanner(ctx, this.banner, this.bannerSub, this.bannerColor);
    }
    if (this.phase === PHASE.MATCH_END && this.winner) {
      render.drawMatchEnd(ctx, this.winner, this.loser);
    }
  }
}
