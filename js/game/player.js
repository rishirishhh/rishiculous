/**
 * Player controller: acceleration-based running, variable-height jumps,
 * coyote time and jump buffering for forgiving controls.
 */
import { approach } from './physics.js';

export const PLAYER = {
  w: 10,
  h: 14,
  runSpeed: 120,
  boostSpeed: 285,
  accelGround: 1600,
  accelAir: 1100,
  decelGround: 1900,
  decelAir: 520,
  overspeedDecel: 380,
  jumpVelocity: 400,
  jumpCut: 150,
  gravityUp: 1500,
  gravityDown: 1900,
  maxFall: 480,
  coyote: 0.1,
  jumpBuffer: 0.12,
  stompBounce: 320,
  stompBounceHeld: 440,
};

export class Player {
  constructor() {
    this.w = PLAYER.w;
    this.h = PLAYER.h;
    this.reset(0, 0);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.groundTile = 0;
    this.groundEnt = null;
    this.facing = 1;
    this.coyoteTimer = 0;
    this.bufferTimer = 0;
    this.boost = 0;
    this.dead = false;
    this.deadTimer = 0;
    this.invuln = 0;
    this.animTime = 0;
    this.blinkTimer = 2;
    this.landSquash = 0;
  }

  /** Horizontal + vertical intent. Returns true if a jump started this step. */
  control(input, dt) {
    const dir = (input.down.right ? 1 : 0) - (input.down.left ? 1 : 0);
    const max = this.boost > 0 ? PLAYER.boostSpeed : PLAYER.runSpeed;
    const grounded = this.onGround || this.groundEnt;

    if (dir !== 0) {
      this.facing = dir;
      if (Math.abs(this.vx) > max && Math.sign(this.vx) === dir) {
        this.vx = approach(this.vx, dir * max, PLAYER.overspeedDecel * dt);
      } else {
        this.vx = approach(this.vx, dir * max, (grounded ? PLAYER.accelGround : PLAYER.accelAir) * dt);
      }
    } else {
      this.vx = approach(this.vx, 0, (grounded ? PLAYER.decelGround : PLAYER.decelAir) * dt);
    }

    this.coyoteTimer = grounded ? PLAYER.coyote : this.coyoteTimer - dt;
    this.bufferTimer = input.pressed.jump ? PLAYER.jumpBuffer : this.bufferTimer - dt;

    let jumped = false;
    if (this.bufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -PLAYER.jumpVelocity;
      this.coyoteTimer = 0;
      this.bufferTimer = 0;
      this.onGround = false;
      this.groundEnt = null;
      jumped = true;
    }
    if (!input.down.jump && this.vy < -PLAYER.jumpCut) this.vy = -PLAYER.jumpCut;

    const g = this.vy < 0 ? PLAYER.gravityUp : PLAYER.gravityDown;
    this.vy = Math.min(this.vy + g * dt, PLAYER.maxFall);

    if (this.boost > 0) this.boost -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    return jumped;
  }

  stomp(holdingJump) {
    this.vy = -(holdingJump ? PLAYER.stompBounceHeld : PLAYER.stompBounce);
    this.onGround = false;
    this.groundEnt = null;
  }

  /** Pick the sprite frame for rendering. */
  frame(sprites, dt) {
    this.animTime += dt;
    this.blinkTimer -= dt;
    if (this.blinkTimer < -0.12) this.blinkTimer = 2 + Math.random() * 2.5;
    if (!this.onGround && !this.groundEnt) return sprites.jump;
    if (Math.abs(this.vx) > 12) {
      const rate = Math.abs(this.vx) > 200 ? 18 : 11;
      return sprites.run[Math.floor(this.animTime * rate) % sprites.run.length];
    }
    return this.blinkTimer < 0 ? sprites.blink : sprites.idle;
  }
}
