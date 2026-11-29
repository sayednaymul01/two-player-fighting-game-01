// fighter.js — one fighter: body, moves, and the state machine that runs them.
// Everything is numbers on the fighter: no sprites, no assets. The renderer
// reads the same fields to draw the pose, so what you see is what the
// simulation did. Frames run at 60 per second.

(function () {
  'use strict';

  var GROUND_Y = 620;   // the floor line, in canvas pixels
  var GRAVITY = 0.85;   // pixels per frame squared
  var WALK_ACCEL = 0.9;
  var MAX_WALK = 4.4;

  // Move table: each attack names its damage, reach, and frame counts.
  // startup = frames before the hit lands, active = frames it can hit,
  // recover = frames before the fighter can act again.
  var MOVES = {
    punch: { damage: 4, reach: 62, startup: 4, active: 3, recover: 8, push: 3.2, hitstop: 4, meter: 6, kind: 'punch' },
    kick: { damage: 7, reach: 82, startup: 8, active: 4, recover: 12, push: 5.0, hitstop: 6, meter: 8, kind: 'kick' },
    special: { damage: 9, reach: 999, startup: 12, active: 2, recover: 18, push: 6.0, hitstop: 7, meter: 0, kind: 'special', cost: 50 }
  };

  // Two fighters, distinct in silhouette, colour, speed and reach.
  // Kaze is quick and light; Goro is slow and heavy.
  var FIGHTER_DEFS = {
    kaze: {
      name: 'KAZE', title: 'the Swift Ronin',
      color: '#3fa9f5', dark: '#1c5fa8', trim: '#bfe6ff',
      width: 46, height: 118, speed: 4.4, jumpVel: -13.5,
      punchReach: 62, kickReach: 82
    },
    goro: {
      name: 'GORO', title: 'the Oni Brawler',
      color: '#ff5a3c', dark: '#a82c17', trim: '#ffd2a8',
      width: 62, height: 128, speed: 3.4, jumpVel: -12.2,
      punchReach: 66, kickReach: 86
    }
  };

  function Fighter(defKey, facingRight, startX) {
    var def = FIGHTER_DEFS[defKey];
    this.key = defKey;
    this.name = def.name;
    this.title = def.title;
    this.color = def.color;
    this.dark = def.dark;
    this.trim = def.trim;
    this.width = def.width;
    this.height = def.height;
    this.speed = def.speed;
    this.jumpVel = def.jumpVel;
    this.x = startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facingRight ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';      // idle | walk | jump | crouch | block | attack | hit | ko
    this.stateFrame = 0;      // frames spent in the current state
    this.attack = null;       // the move table row of the running attack
    this.attackHit = false;   // whether this swing has already landed
    this.blocking = false;
    this.onGround = true;
    this.walkCycle = 0;
    this.flash = 0;           // white flash frames after being hit
    this.projectiles = [];    // specials this fighter has thrown
  }

  Fighter.prototype.resetRound = function (startX, facingRight) {
    this.x = startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facingRight ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.attackHit = false;
    this.blocking = false;
    this.onGround = true;
    this.flash = 0;
    this.projectiles = [];
  };

  Fighter.prototype.isBusy = function () {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko';
  };

  Fighter.prototype.isDown = function () {
    return this.hp <= 0 || this.state === 'ko';
  };

  // Start an attack if the fighter is free and can afford it.
  Fighter.prototype.tryAttack = function (kind) {
    if (this.isBusy() || this.state === 'block') return false;
    var move = MOVES[kind];
    if (!move) return false;
    if (kind === 'special' && this.meter < move.cost) return false;
    if (kind === 'special') this.meter -= move.cost;
    this.attack = move;
    this.attackHit = false;
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  };

  // Take a hit: lose hp, gain a little meter, get knocked back.
  // Blocking turns it into a chip hit with no stun.
  Fighter.prototype.takeHit = function (move, fromX) {
    if (this.state === 'ko') return 0;
    var blocked = this.blocking && this.onGround;
    var dmg = blocked ? 1 : move.damage;
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = Math.min(100, this.meter + 3);
    var dir = this.x >= fromX ? 1 : -1;
    this.vx = dir * (blocked ? move.push * 0.4 : move.push);
    if (!blocked) {
      this.state = 'hit';
      this.stateFrame = 0;
      this.flash = 5;
      this.attack = null;
    }
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.vy = -6;
    }
    return dmg;
  };

  window.Fighter = Fighter;
  window.FighterDefs = FIGHTER_DEFS;
  window.FighterMoves = MOVES;
  window.FighterGroundY = GROUND_Y;
})();

(function () {
  'use strict';

  var GROUND_Y = window.FighterGroundY;
  var GRAVITY = 0.85;
  var WALK_ACCEL = 0.9;

  // One frame of the fighter. `input` is the object Input.readPlayer returns,
  // `foe` is the other fighter (only used to face them). Returns a short list
  // of events the game loop turns into sound and particles.
  window.Fighter.prototype.update = function (input, foe, events) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;

    // Face the foe while free to move.
    if (!this.isBusy() && foe) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    if (this.state === 'ko') {
      // A knocked-out fighter slides, then lies still on the floor.
      this.vx *= 0.92;
      this.x += this.vx;
      if (!this.onGround) {
        this.vy += GRAVITY;
        this.y += this.vy;
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          this.vy = 0;
          this.onGround = true;
        }
      }
      return;
    }

    if (this.state === 'hit') {
      // Hit stun lasts 12 frames, then the fighter is free again.
      this.x += this.vx;
      this.vx *= 0.86;
      if (this.stateFrame >= 12) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyGravity();
      return;
    }

    if (this.state === 'attack') {
      var move = this.attack;
      var total = move.startup + move.active + move.recover;
      if (this.stateFrame >= total) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.attack = null;
      }
      this.applyGravity();
      return;
    }

    // Free states: idle, walk, jump, crouch, block.
    this.blocking = false;
    var moveDir = 0;
    if (input) {
      moveDir = input.move;
      // Blocking only works standing on the ground, holding away from the foe.
      if (input.block && this.onGround) {
        this.blocking = true;
        this.state = 'block';
        this.vx = 0;
      } else if (input.jump && this.onGround) {
        this.vy = this.jumpVel;
        this.onGround = false;
        this.state = 'jump';
        if (events) events.push('jump');
      } else if (!this.onGround) {
        this.state = 'jump';
      } else if (moveDir !== 0) {
        this.state = 'walk';
        this.walkCycle += 1;
      } else {
        this.state = 'idle';
      }

      if (!this.blocking) {
        if (input.punch && this.tryAttack('punch') && events) events.push('punch');
        else if (input.kick && this.tryAttack('kick') && events) events.push('kick');
        else if (input.special && this.tryAttack('special') && events) events.push('special');
      }
    }

    // Walk toward the input direction, facing the foe.
    if (this.state === 'walk') {
      this.vx += moveDir * WALK_ACCEL;
      var max = this.speed;
      if (this.vx > max) this.vx = max;
      if (this.vx < -max) this.vx = -max;
    } else if (this.onGround) {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }

    // Air control: a little steering while jumping.
    if (!this.onGround && moveDir !== 0) {
      this.vx += moveDir * 0.35;
      if (this.vx > this.speed) this.vx = this.speed;
      if (this.vx < -this.speed) this.vx = -this.speed;
    }

    this.x += this.vx;
    this.applyGravity();
  };

  window.Fighter.prototype.applyGravity = function () {
    if (this.onGround) return;
    this.vy += GRAVITY;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') {
        this.state = 'idle';
        this.stateFrame = 0;
      }
    }
  };

  // The front edge of the fighter's fist or foot while attacking,
  // used by combat to test reach. Returns null when not striking.
  window.Fighter.prototype.strikeEdge = function () {
    if (this.state !== 'attack' || !this.attack) return null;
    var move = this.attack;
    if (this.stateFrame < move.startup || this.stateFrame >= move.startup + move.active) {
      return null;
    }
    var reach = move.kind === 'kick'
      ? (this.key === 'kaze' ? 82 : 86)
      : (this.key === 'kaze' ? 62 : 66);
    return {
      x: this.x + this.facing * (this.width / 2 + reach),
      kind: move.kind,
      move: move
    };
  };

  // The fighter's body box, for projectile hits and push-apart.
  window.Fighter.prototype.bodyBox = function () {
    var crouch = this.state === 'block' ? 0.82 : 1;
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height * crouch,
      bottom: this.y
    };
  };
})();
