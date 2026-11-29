// combat.js — what happens when fists meet: strike tests, projectiles,
// the push-apart that keeps fighters from standing inside each other,
// and the round clock. Pure numbers in, events out.

(function () {
  'use strict';

  var ARENA_LEFT = 70;
  var ARENA_RIGHT = 1210;
  var ROUND_TIME = 60; // seconds

  // A special-move projectile: a glowing slash (Kaze) or a ground shockwave (Goro).
  function Projectile(owner, x, y, dir, kind) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.kind = kind; // 'slash' or 'quake'
    this.vx = dir * (kind === 'quake' ? 7.5 : 9);
    this.life = 90;   // frames before it fizzles
    this.damage = kind === 'quake' ? 11 : 9;
    this.hit = false;
  }

  Projectile.prototype.update = function () {
    this.x += this.vx;
    this.life--;
  };

  Projectile.prototype.isGone = function () {
    return this.life <= 0 || this.x < 20 || this.x > 1260 || this.hit;
  };

  // Test one fighter's strike against the other. Returns the move that
  // landed, or null. The strike edge must pass the foe's body box.
  function testStrike(att, def) {
    var edge = att.strikeEdge();
    if (!edge || att.attackHit) return null;
    var box = def.bodyBox();
    var tip = edge.x;
    var inRange = att.facing === 1
      ? (tip >= box.left - 6 && att.x + att.width / 2 <= box.right + 10)
      : (tip <= box.right + 6 && att.x - att.width / 2 >= box.left - 10);
    if (!inRange) return null;
    // The strike must also overlap vertically: no hitting a jumper's feet
    // from the ground unless the foe is low, and no hitting high while crouched.
    var attTop = att.y - att.height;
    var vertical = edge.kind === 'kick' ? (attTop < box.bottom - 20) : true;
    if (!vertical) return null;
    att.attackHit = true;
    return edge.move;
  }

  // Keep two fighters from overlapping: push the lighter one, or both.
  function separate(a, b) {
    var minGap = (a.width + b.width) / 2 - 4;
    var dx = b.x - a.x;
    var overlap = minGap - Math.abs(dx);
    if (overlap <= 0) return;
    var push = overlap / 2;
    if (dx >= 0) {
      a.x -= push;
      b.x += push;
    } else {
      a.x += push;
      b.x -= push;
    }
  }

  function clampArena(f) {
    if (f.x < ARENA_LEFT + f.width / 2) {
      f.x = ARENA_LEFT + f.width / 2;
      if (f.vx < 0) f.vx = 0;
    }
    if (f.x > ARENA_RIGHT - f.width / 2) {
      f.x = ARENA_RIGHT - f.width / 2;
      if (f.vx > 0) f.vx = 0;
    }
  }

  // The round clock: counts down once per second, fires 'timeup' at zero.
  function RoundClock() {
    this.framesLeft = ROUND_TIME * 60;
    this.secondsLeft = ROUND_TIME;
  }

  RoundClock.prototype.tick = function () {
    if (this.framesLeft <= 0) return false;
    this.framesLeft--;
    this.secondsLeft = Math.ceil(this.framesLeft / 60);
    return this.framesLeft > 0;
  };

  RoundClock.prototype.reset = function () {
    this.framesLeft = ROUND_TIME * 60;
    this.secondsLeft = ROUND_TIME;
  };

  window.Combat = {
    Projectile: Projectile,
    testStrike: testStrike,
    separate: separate,
    clampArena: clampArena,
    RoundClock: RoundClock,
    ROUND_TIME: ROUND_TIME,
    ARENA_LEFT: ARENA_LEFT,
    ARENA_RIGHT: ARENA_RIGHT
  };
})();
