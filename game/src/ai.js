// ai.js — a simple CPU brain for the second fighter in VS CPU mode.
// It walks into range, blocks sometimes, punishes whiffs, and throws a
// special when its meter is full. Deliberately beatable: it reacts, it
// does not read the player's inputs.

(function () {
  'use strict';

  function CpuBrain() {
    this.thinkFrame = 0;
    this.plan = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
    this.reaction = 0; // frames until the next decision
    this.aggression = 0.55;
  }

  // Decide a fresh plan every few frames, from the distance and the foe.
  CpuBrain.prototype.decide = function (me, foe) {
    this.thinkFrame++;
    if (this.thinkFrame < this.reaction) return this.plan;
    this.thinkFrame = 0;
    this.reaction = 6 + Math.floor(Math.random() * 8);

    var plan = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
    var dist = Math.abs(foe.x - me.x);
    var dir = foe.x > me.x ? 1 : -1;

    // Foe is mid-swing and close: sometimes block, sometimes back off.
    if (foe.state === 'attack' && dist < 110 && Math.random() < 0.45) {
      plan.block = true;
      plan.move = -dir;
      this.plan = plan;
      return plan;
    }

    // Meter full and a clear line: throw the special.
    if (me.meter >= 50 && dist > 150 && Math.random() < 0.5) {
      plan.special = true;
      this.plan = plan;
      return plan;
    }

    // Out of reach: walk in. Sometimes jump over a projectile.
    if (dist > 95) {
      plan.move = dir;
      if (foe.projectiles.length > 0 && Math.random() < 0.5) plan.jump = true;
    } else {
      // In range: punch more often than kick, kick when the foe blocks.
      var roll = Math.random();
      if (foe.blocking && roll < 0.4) {
        plan.kick = true;
      } else if (roll < this.aggression) {
        plan.punch = true;
      } else if (roll < this.aggression + 0.25) {
        plan.kick = true;
      } else {
        plan.move = -dir; // step back, breathe
      }
    }

    this.plan = plan;
    return plan;
  };

  // The game loop calls this every frame; it returns an input-shaped object.
  CpuBrain.prototype.input = function (me, foe) {
    var plan = this.decide(me, foe);
    return {
      move: plan.move,
      jump: plan.jump,
      jumpHeld: false,
      block: plan.block,
      punch: plan.punch,
      kick: plan.kick,
      special: plan.special
    };
  };

  CpuBrain.prototype.reset = function () {
    this.thinkFrame = 0;
    this.reaction = 0;
    this.plan = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
  };

  window.CpuBrain = CpuBrain;
})();
