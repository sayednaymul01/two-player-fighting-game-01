// Neon Ronin — Dojo Clash: what happens when fists meet.
// Melee strikes test the gap between the fighters during the attack's
// active frames; specials spawn a travelling projectile (Kaze's Gale Slash)
// or a ground shockwave (Goro's Quake Slam). Bodies never overlap: a soft
// push keeps the fighters apart.
'use strict';

function makeProjectile(owner, kind, x, y, dir) {
  return {
    owner,
    kind, // 'blade' flies straight; 'wave' hugs the ground
    x,
    y,
    dir,
    vx: kind === 'blade' ? 9 : 7,
    damage: MOVES.special.damage,
    push: MOVES.special.push,
    dead: false,
  };
}

/** Launch the fighter's special the moment its active frames begin. */
function combatLaunchSpecial(f, projectiles) {
  const y = f.def.specialKind === 'blade' ? f.y - 96 : CFG.groundY - 26;
  const x = f.x + f.facing * (f.def.width / 2 + 14);
  projectiles.push(makeProjectile(f, f.def.specialKind, x, y, f.facing));
  AudioFX.play('special');
}

/** Test one live melee strike against the foe; returns the hit-stop frames. */
function combatMelee(attacker, foe, onHit) {
  if (!fighterAttackLive(attacker)) return 0;
  const move = MOVES[attacker.attack];
  if (attacker.attack === 'special') return 0;
  const gap = Math.abs(foe.x - attacker.x) - (attacker.def.width + foe.def.width) / 2;
  const reach = Math.sign(foe.x - attacker.x) === attacker.facing;
  const vertical = Math.abs(foe.y - attacker.y) < 120;
  if (!reach || !vertical || gap > move.range) return 0;
  attacker.attackHit = true;
  attacker.meter = Math.min(CFG.maxMeter, attacker.meter + move.meter);
  const blocked = foe.blocking && foe.onGround;
  fighterTakeHit(foe, move, attacker.x);
  AudioFX.play(blocked ? 'block' : (attacker.attack === 'kick' ? 'kick' : 'punch'));
  if (onHit) onHit(foe.x, foe.y - 90, blocked);
  return move.stop;
}

/** Move projectiles, test them against the foe, drop the spent ones. */
function combatProjectiles(projectiles, fighters, onHit) {
  let stop = 0;
  for (const p of projectiles) {
    p.x += p.vx * p.dir;
    if (p.x < CFG.floorLeft - 40 || p.x > CFG.floorRight + 40) { p.dead = true; continue; }
    for (const f of fighters) {
      if (f === p.owner || f.state === 'ko') continue;
      const dx = Math.abs(f.x - p.x);
      const dy = Math.abs((f.y - f.def.height / 2) - p.y);
      if (dx < f.def.width / 2 + 22 && dy < f.def.height / 2 + 30) {
        p.dead = true;
        const blocked = f.blocking && f.onGround;
        fighterTakeHit(f, MOVES.special, p.owner.x);
        AudioFX.play(blocked ? 'block' : 'hit');
        if (onHit) onHit(f.x, f.y - 90, blocked);
        stop = Math.max(stop, MOVES.special.stop);
      }
    }
  }
  return { projectiles: projectiles.filter((p) => !p.dead), stop };
}

/** Keep the two bodies from overlapping, unless one of them is down. */
function combatSeparate(a, b) {
  if (a.state === 'ko' || b.state === 'ko') return;
  const min = (a.def.width + b.def.width) / 2 - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= min) return;
  const push = (min - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x -= push * dir;
  b.x += push * dir;
}
