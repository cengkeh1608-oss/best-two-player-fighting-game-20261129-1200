// EMBERFIST — fighter.js: one fighter's body, state machine and combat.
// One job: how a smith moves, attacks, blocks, takes hits and builds heat.
// It knows nothing about rounds, HUD or drawing — the match (game.js) drives it
// and render.js draws it.

import { ATTACKS, FLOOR_Y, GRAVITY, GUARD_BREAK_STUN, GUARD_CHIP_DAMAGE, GUARD_DRAIN_PER_BLOCK, GUARD_MAX, HEAT_MAX, HITSTUN_PER_DAMAGE, STAGE_LEFT, STAGE_RIGHT, WALK_SPEED, DASH_SPEED, DASH_FRAMES, DASH_COOLDOWN, JUMP_VEL } from './config.js';
import * as sfx from './audio.js';

export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', ATTACK: 'attack',
  BLOCK: 'block', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = FLOOR_Y; // feet on the floor
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = 100;
    this.heat = 0;
    this.guard = GUARD_MAX;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.attack = null; // key into ATTACKS while attacking
    this.attackHasHit = false;
    this.roundsWon = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.blocking = false;
    this.walkBob = 0;
    this.attackFlash = 0; // frames of white flash after landing a hit
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get onGround() { return this.y >= FLOOR_Y; }
  get busy() { return this.state === STATE.ATTACK || this.state === STATE.HIT || this.state === STATE.KO; }

  reset(x, facing) {
    this.x = x; this.y = FLOOR_Y; this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.hp = 100; this.heat = 0; this.guard = GUARD_MAX;
    this.state = STATE.IDLE; this.stateFrame = 0;
    this.attack = null; this.attackHasHit = false;
    this.dashTimer = 0; this.dashCooldown = 0; this.blocking = false;
  }

  // --- attacks -------------------------------------------------------------
  tryAttack(key) {
    if (this.busy || !this.onGround) return false;
    if (key === 'molten') {
      if (this.heat < HEAT_MAX) return false;
      this.heat = 0;
      this.startAttack('molten');
      sfx.sfxMolten();
      return true;
    }
    this.startAttack(key);
    sfx.sfxSwing();
    return true;
  }

  startAttack(key) {
    this.attack = key;
    this.attackHasHit = false;
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    this.vx = 0;
  }

  attackDef() { return this.attack ? ATTACKS[this.attack] : null; }

  attackPhase() {
    // 'startup' | 'active' | 'recovery' | null
    const d = this.attackDef();
    if (!d) return null;
    const mul = this.def.startupMul;
    const startup = Math.round(d.startup * mul);
    if (this.stateFrame < startup) return 'startup';
    if (this.stateFrame < startup + d.active) return 'active';
    return 'recovery';
  }

  attackEndsAt() {
    const d = this.attackDef();
    if (!d) return 0;
    return Math.round(d.startup * this.def.startupMul) + d.active + d.recovery;
  }

  // Hitbox of the current attack while it is active, in world coordinates.
  attackBox() {
    if (this.attackPhase() !== 'active') return null;
    const d = this.attackDef();
    const front = this.x + (this.facing * this.width) / 2;
    const x0 = this.facing === 1 ? front : front - d.reach;
    return { x: x0, y: this.y - d.height - 20, w: d.reach, h: d.height };
  }

  bodyBox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  // --- taking a hit ----------------------------------------------------------
  takeHit(attackDef, attacker) {
    if (this.state === STATE.KO) return 'none';
    const blocked = this.blocking && this.onGround && this.facing !== attacker.facing
      && attackDef.name !== 'Molten Slam';
    if (blocked) {
      this.hp = Math.max(1, this.hp - GUARD_CHIP_DAMAGE);
      this.guard -= GUARD_DRAIN_PER_BLOCK;
      this.heat = Math.min(HEAT_MAX, this.heat + 4);
      sfx.sfxBlock();
      if (this.guard <= 0) {
        this.guard = 0;
        this.state = STATE.HIT;
        this.stateFrame = 0;
        this.attack = null;
        this.stunFrames = GUARD_BREAK_STUN;
        sfx.sfxGuardBreak();
        return 'guardbreak';
      }
      return 'block';
    }
    const dmg = Math.round(attackDef.damage * attacker.def.damageMul);
    this.hp = Math.max(0, this.hp - dmg);
    this.heat = Math.min(HEAT_MAX, this.heat + 6);
    this.vx = attacker.facing * attackDef.knock;
    this.state = this.hp <= 0 ? STATE.KO : STATE.HIT;
    this.stateFrame = 0;
    this.attack = null;
    this.stunFrames = Math.round(dmg * HITSTUN_PER_DAMAGE);
    if (this.hp <= 0) { this.y = FLOOR_Y; this.vy = 0; }
    sfx.sfxHit(Math.min(1, dmg / 22));
    return this.hp <= 0 ? 'ko' : 'hit';
  }

  // --- per-frame update ------------------------------------------------------
  // input: {left, right, jump, block, jab, swing, slam, special, dash} booleans
  // (edges for jab/swing/slam/special/jump/dash, held for left/right/block)
  update(input, foe) {
    this.stateFrame++;
    if (this.attackFlash > 0) this.attackFlash--;
    if (this.dashCooldown > 0) this.dashCooldown--;

    // Face the foe, always.
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === STATE.KO || this.state === STATE.WIN) {
      this.vx *= 0.8;
      this.x += this.vx;
      this.clampStage();
      return;
    }

    if (this.state === STATE.HIT) {
      this.x += this.vx;
      this.vx *= 0.86;
      if (this.stateFrame >= (this.stunFrames || 10)) {
        this.state = STATE.IDLE; this.stateFrame = 0;
      }
      this.clampStage();
      this.applyGravity();
      return;
    }

    if (this.state === STATE.ATTACK) {
      if (this.stateFrame >= this.attackEndsAt()) {
        this.state = STATE.IDLE; this.stateFrame = 0; this.attack = null;
      }
      this.clampStage();
      return;
    }

    // Free to act.
    this.blocking = !!input.block && this.onGround;
    if (this.blocking) {
      this.state = STATE.BLOCK;
      this.vx = 0;
      // Guard slowly recovers while blocking safely.
      this.guard = Math.min(GUARD_MAX, this.guard + 0.15);
    } else if (!this.onGround) {
      this.state = STATE.JUMP;
    } else if (input.left || input.right) {
      this.state = STATE.WALK;
      this.walkBob++;
    } else {
      this.state = STATE.IDLE;
    }

    // Attacks (edge-triggered).
    if (input.special) { if (this.tryAttack('molten')) return; }
    if (input.slam) { if (this.tryAttack('slam')) return; }
    if (input.swing) { if (this.tryAttack('swing')) return; }
    if (input.jab) { if (this.tryAttack('jab')) return; }

    // Dash (edge-triggered, short burst, cooldown).
    if (input.dash && this.dashCooldown <= 0 && this.onGround) {
      this.dashTimer = DASH_FRAMES;
      this.dashCooldown = DASH_COOLDOWN;
      sfx.sfxDash();
    }

    // Horizontal movement.
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    // Never walk away from the foe while blocking is handled above; walking
    // backwards still moves, it just reads as retreating.
    if (this.dashTimer > 0) {
      this.dashTimer--;
      this.vx = this.facing * DASH_SPEED;
    } else if (!this.blocking) {
      this.vx = move * WALK_SPEED * this.def.speedMul;
    } else {
      this.vx = 0;
    }
    this.x += this.vx;

    // Jump (edge-triggered, ground only).
    if (input.jump && this.onGround && !this.blocking) {
      this.vy = JUMP_VEL;
      this.y += this.vy;
      sfx.sfxJump();
    }
    this.applyGravity();
    this.clampStage();
  }

  applyGravity() {
    if (this.y < FLOOR_Y || this.vy < 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; }
    }
  }

  clampStage() {
    const half = this.width / 2;
    this.x = Math.max(STAGE_LEFT + half, Math.min(STAGE_RIGHT - half, this.x));
  }
}
