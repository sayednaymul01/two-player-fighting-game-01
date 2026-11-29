// Neon Ronin — Dojo Clash: the CPU opponent.
// A simple brain with a reaction delay: walk into range, strike when close,
// block sometimes when the foe winds up, jump over a projectile now and then,
// and spend a full meter on a special. It thinks in the same seven actions
// a human player has, so the fight stays fair.
'use strict';

function makeAI() {
  return { thinkT: 0, plan: 'idle', planT: 0 };
}

/** The CPU's input for this frame, in the same shape as Input.player. */
function aiInput(ai, me, foe, projectiles) {
  const out = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'attack') return out;

  ai.thinkT++;
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const incoming = projectiles.some((p) => p.owner !== me && Math.sign(p.x - me.x) === -p.dir && Math.abs(p.x - me.x) < 260);

  // Re-pick a plan every few frames: the delay is the CPU's reaction time.
  if (ai.thinkT % 9 === 0) {
    if (incoming && Math.random() < 0.5) ai.plan = 'jump';
    else if (foe.state === 'attack' && gap < 180 && Math.random() < 0.35) ai.plan = 'block';
    else if (me.meter >= CFG.specialCost && gap > 240 && Math.random() < 0.4) ai.plan = 'special';
    else if (gap > 110) ai.plan = 'approach';
    else if (Math.random() < 0.55) ai.plan = 'kick';
    else ai.plan = 'punch';
    ai.planT = 0;
  }
  ai.planT++;

  if (ai.plan === 'approach') out[toward] = true;
  else if (ai.plan === 'block') out.block = true;
  else if (ai.plan === 'jump' && ai.planT === 1) out.jump = true;
  else if (ai.plan === 'punch' && ai.planT === 1) out.punch = true;
  else if (ai.plan === 'kick' && ai.planT === 1) out.kick = true;
  else if (ai.plan === 'special' && ai.planT === 1) out.special = true;
  return out;
}
