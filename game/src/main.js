// Neon Ronin — Dojo Clash: the loop and the match.
// Phases: title → intro (ROUND n, then FIGHT) → fight → roundEnd → next
// round or over. Hit-stop freezes the fight for a few frames on a clean
// hit, shake rattles the camera, and a KO plays out in slow motion before
// the round is awarded.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const G = {
  phase: 'title',
  mode: 'versus', // 'versus' or 'cpu'
  p1: makeFighter(FIGHTERS.kaze, 420, 1),
  p2: makeFighter(FIGHTERS.goro, 860, -1),
  round: 1,
  timer: CFG.roundTime,
  timerT: 0,
  projectiles: [],
  particles: [],
  hitStop: 0,
  slowmo: 0,
  shake: 0,
  banner: null,
  bannerT: 0,
  winner: null,
  ai: makeAI(),
  frame: 0,
  frozen: false, // a ?shot= staging freezes the frame for a screenshot
};

/** Fresh fighters, full health, round one. */
function newMatch() {
  G.p1 = makeFighter(FIGHTERS.kaze, 420, 1);
  G.p2 = makeFighter(FIGHTERS.goro, 860, -1);
  G.round = 1;
  G.projectiles = [];
  G.particles = [];
  G.winner = null;
  G.ai = makeAI();
  startRound();
}

/** The start of a round: reset positions and health, show the banner. */
function startRound() {
  G.p1.x = 420; G.p1.y = CFG.groundY; G.p1.health = CFG.maxHealth; G.p1.meter = 0;
  G.p1.state = 'idle'; G.p1.stateT = 0; G.p1.vx = 0; G.p1.vy = 0; G.p1.facing = 1;
  G.p2.x = 860; G.p2.y = CFG.groundY; G.p2.health = CFG.maxHealth; G.p2.meter = 0;
  G.p2.state = 'idle'; G.p2.stateT = 0; G.p2.vx = 0; G.p2.vy = 0; G.p2.facing = -1;
  G.timer = CFG.roundTime;
  G.timerT = 0;
  G.projectiles = [];
  G.phase = 'intro';
  G.banner = { big: 'ROUND ' + G.round, small: 'Kaze vs Goro — first to two rounds' };
  G.bannerT = 70;
  AudioFX.play('round');
}

/** Sparks at a hit: yellow for a clean hit, blue for a block. */
function spawnHit(x, y, blocked) {
  for (let i = 0; i < (blocked ? 6 : 12); i++) {
    G.particles.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7 - 1,
      life: 14 + Math.random() * 8,
      max: 22,
      size: 2 + Math.random() * 3,
      color: blocked ? '#7db8ff' : '#ffd75e',
    });
  }
  G.shake = blocked ? 3 : 7;
}

/** Award the round to `w` (or the healthier fighter on a timeout). */
function endRound(w) {
  if (G.phase !== 'fight') return;
  G.phase = 'roundEnd';
  const winner = w || (G.p1.health >= G.p2.health ? G.p1 : G.p2);
  const loser = winner === G.p1 ? G.p2 : G.p1;
  winner.rounds++;
  winner.state = 'win';
  winner.stateT = 0;
  if (loser.state !== 'ko') { loser.state = 'ko'; loser.stateT = 0; }
  G.banner = { big: winner.health <= 0 && loser.health <= 0 ? 'DOUBLE K.O.' : 'K.O.!', small: winner.def.name + ' takes round ' + G.round };
  G.bannerT = 110;
  G.slowmo = 40;
  AudioFX.play('ko');
  if (winner.rounds >= CFG.roundsToWin) {
    G.winner = winner;
    G.phase = 'over';
  }
}

/** One frame of the match, by phase. */
function update() {
  G.frame++;
  if (G.frozen) return;
  if (G.bannerT > 0) {
    G.bannerT--;
    if (G.bannerT === 0) G.banner = null;
  }
  if (G.shake > 0) G.shake *= 0.82;
  if (G.shake < 0.4) G.shake = 0;

  // Particles always drift and fade.
  for (const p of G.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;
    p.life--;
  }
  G.particles = G.particles.filter((p) => p.life > 0);

  if (G.phase === 'title') {
    if (Input.wasPressed('Digit1')) { G.mode = 'versus'; AudioFX.ensure(); newMatch(); }
    else if (Input.wasPressed('Digit2')) { G.mode = 'cpu'; AudioFX.ensure(); newMatch(); }
    else {
      for (const c of Input.clicks) {
        if (c.y > 678 && c.y < 722) {
          G.mode = c.x < 640 ? 'versus' : 'cpu';
          AudioFX.ensure();
          newMatch();
          break;
        }
      }
    }
    return;
  }

  if (G.phase === 'over') {
    if (Input.wasPressed('KeyR')) newMatch();
    else if (Input.wasPressed('KeyT')) { G.phase = 'title'; G.winner = null; }
    return;
  }

  if (G.phase === 'intro') {
    if (G.bannerT === 30) {
      G.banner = { big: 'FIGHT!', small: '' };
      AudioFX.play('bell');
    }
    if (G.bannerT === 0) G.phase = 'fight';
    return;
  }

  if (G.phase === 'roundEnd') {
    if (G.slowmo > 0) G.slowmo--;
    if (G.bannerT === 0) {
      if (G.winner) G.phase = 'over';
      else { G.round++; startRound(); }
    }
    return;
  }

  // --- fight phase ---
  if (G.hitStop > 0) { G.hitStop--; return; }

  // The round clock ticks once a second.
  G.timerT++;
  if (G.timerT >= 60) {
    G.timerT = 0;
    G.timer--;
    if (G.timer <= 0) { endRound(null); return; }
  }

  const in1 = Input.player(KEYS_P1);
  const in2 = G.mode === 'cpu' ? aiInput(G.ai, G.p2, G.p1, G.projectiles) : Input.player(KEYS_P2);

  // Specials spawn their projectile when the active frames begin.
  const before1 = G.p1.attack;
  const before2 = G.p2.attack;
  fighterUpdate(G.p1, in1, G.p2);
  fighterUpdate(G.p2, in2, G.p1);
  if (G.p1.attack === 'special' && before1 !== 'special' && fighterAttackLive(G.p1)) combatLaunchSpecial(G.p1, G.projectiles);
  if (G.p2.attack === 'special' && before2 !== 'special' && fighterAttackLive(G.p2)) combatLaunchSpecial(G.p2, G.projectiles);

  let stop = combatMelee(G.p1, G.p2, spawnHit);
  stop = Math.max(stop, combatMelee(G.p2, G.p1, spawnHit));
  const proj = combatProjectiles(G.projectiles, [G.p1, G.p2], spawnHit);
  G.projectiles = proj.projectiles;
  stop = Math.max(stop, proj.stop);
  if (stop > 0) G.hitStop = stop;

  combatSeparate(G.p1, G.p2);

  if (G.p1.health <= 0 || G.p2.health <= 0) {
    endRound(G.p1.health <= 0 ? G.p2 : G.p1);
  }
}

/** Deterministic staged states for screenshots (?shot=title|fight|special|ko). */
function applyShot(shot) {
  if (!shot) return;
  G.frozen = true;
  if (shot === 'title') { G.phase = 'title'; return; }
  newMatch();
  G.phase = 'fight';
  G.banner = null;
  G.bannerT = 0;
  if (shot === 'fight') {
    G.p1.x = 560; G.p2.x = 690;
    G.p1.state = 'attack'; G.p1.attack = 'kick'; G.p1.attackT = 9; G.p1.facing = 1;
    G.p2.state = 'block'; G.p2.blocking = true; G.p2.facing = -1;
    G.timer = 47;
    G.p1.health = 82; G.p2.health = 74;
    G.p1.meter = 40; G.p2.meter = 55;
  } else if (shot === 'special') {
    G.p1.x = 500; G.p2.x = 780;
    G.p2.state = 'attack'; G.p2.attack = 'special'; G.p2.attackT = 13; G.p2.facing = -1;
    G.projectiles = [makeProjectile(G.p2, 'wave', 700, CFG.groundY - 26, -1)];
    G.timer = 33;
    G.p1.health = 66; G.p2.health = 58;
    G.p1.meter = 20; G.p2.meter = 10;
  } else if (shot === 'ko') {
    G.p1.x = 600; G.p2.x = 760;
    G.p2.state = 'ko'; G.p2.stateT = 5; G.p2.health = 0;
    G.p1.state = 'win'; G.p1.rounds = 1;
    G.timer = 21;
    G.p1.health = 45; G.p1.meter = 30;
    G.banner = { big: 'K.O.!', small: 'Kaze takes round 1' };
    G.bannerT = 9999;
  }
}

function loop() {
  Input.beginFrame();
  if (Input.wasPressed('KeyM')) AudioFX.toggleMute();
  update();
  Input.endFrame();
  render(ctx, G, G.frame);
  requestAnimationFrame(loop);
}

// Boot: a ?shot= parameter freezes one staged moment for a screenshot.
const params = new URLSearchParams(window.location.search);
applyShot(params.get('shot'));
requestAnimationFrame(loop);
