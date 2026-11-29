// Neon Ronin — Dojo Clash: a fighter is a small state machine.
// States: idle, walk, jump, attack, block, hit, ko, win. An attack runs on
// its own clock (startup, then the frames it can hit, then recovery), so a
// whiffed kick leaves you open and a blocked hit still chips you.
'use strict';

/** A fresh fighter: `def` is one of FIGHTERS, `x` the starting spot, `facing` 1 or -1. */
function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: CFG.groundY,
    vx: 0,
    vy: 0,
    facing,
    state: 'idle',
    stateT: 0,
    attack: null,
    attackT: 0,
    attackHit: false,
    blocking: false,
    health: CFG.maxHealth,
    meter: 0,
    rounds: 0,
    onGround: true,
    flash: 0,
  };
}

/** Start an attack; returns false when the fighter cannot act right now. */
function fighterAttack(f, kind) {
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko') return false;
  if (kind === 'special' && f.meter < CFG.specialCost) return false;
  if (kind === 'special') f.meter -= CFG.specialCost;
  f.attack = kind;
  f.attackT = 0;
  f.attackHit = false;
  f.state = 'attack';
  f.stateT = 0;
  return true;
}

/** The attack's clock: startup, active frames, recovery, then back to idle. */
function fighterAttackTick(f) {
  const move = MOVES[f.attack];
  f.attackT++;
  const total = move.startup + move.active + move.recover;
  if (f.attackT >= total) {
    f.attack = null;
    f.state = 'idle';
    f.stateT = 0;
  }
}

/** True while the attack is in its active frames and has not landed yet. */
function fighterAttackLive(f) {
  if (f.state !== 'attack' || f.attackHit) return false;
  const move = MOVES[f.attack];
  return f.attackT > move.startup && f.attackT <= move.startup + move.active;
}

/** Apply a hit: blocking chips 1 damage, an open hit deals full damage. */
function fighterTakeHit(f, move, fromX) {
  if (f.state === 'ko') return 0;
  const blocked = f.blocking && f.onGround && Math.sign(fromX - f.x) === f.facing;
  const dmg = blocked ? 1 : move.damage;
  f.health = Math.max(0, f.health - dmg);
  f.meter = Math.min(CFG.maxMeter, f.meter + move.meter * 0.5);
  if (f.health <= 0) {
    f.state = 'ko';
    f.stateT = 0;
    f.vx = Math.sign(f.x - fromX) * 4;
    return dmg;
  }
  if (!blocked) {
    f.state = 'hit';
    f.stateT = 0;
    f.vx = Math.sign(f.x - fromX) * move.push * 0.35;
  }
  return dmg;
}

/** One frame of a fighter: read its input, move, jump, fall, act. */
function fighterUpdate(f, input, foe) {
  f.stateT++;
  if (f.flash > 0) f.flash--;

  // Face the foe while free to act.
  if (f.state !== 'ko' && f.state !== 'attack') f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === 'attack') {
    fighterAttackTick(f);
  } else if (f.state === 'hit') {
    if (f.stateT > 12) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'ko' || f.state === 'win') {
    // Down or celebrating: no input.
  } else {
    f.blocking = input.block && f.onGround;
    if (f.blocking) {
      f.state = 'block';
      f.vx = 0;
    } else if (input.jump && f.onGround) {
      f.vy = -f.def.jump;
      f.onGround = false;
      f.state = 'jump';
      AudioFX.play('jump');
    } else if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      f.vx = dir * f.def.speed;
      f.state = f.onGround ? 'walk' : 'jump';
    } else {
      f.vx = 0;
      f.state = f.onGround ? 'idle' : 'jump';
    }
    if (input.punch) fighterAttack(f, 'punch');
    else if (input.kick) fighterAttack(f, 'kick');
    else if (input.special) fighterAttack(f, 'special');
  }

  // Physics: gravity, floor, arena walls.
  f.vy += CFG.gravity;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= CFG.groundY) {
    f.y = CFG.groundY;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
  } else {
    f.onGround = false;
  }
  const half = f.def.width / 2;
  if (f.x < CFG.floorLeft + half) f.x = CFG.floorLeft + half;
  if (f.x > CFG.floorRight - half) f.x = CFG.floorRight - half;

  // Slow meter trickle so a passive round still reaches a special.
  if (f.state !== 'ko') f.meter = Math.min(CFG.maxMeter, f.meter + 0.03);
}
