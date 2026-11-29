// main.js — the game itself: the loop, the state machine (title, intro,
// fight, round end, match end), hit-stop, shake, particles, and the
// deterministic screenshot staging used for the entry's screenshots.
// Runs at 60 frames a second with a fixed timestep.

(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  Input.bindCanvas(canvas);

  var W = 1280;
  var H = 720;

  // The whole match in one object, so the renderer only reads from here.
  var game = {
    mode: 'title',        // title | intro | fight | roundEnd | matchEnd
    modeFrame: 0,
    round: 1,
    p1: null,
    p2: null,
    cpu: null,            // CpuBrain, or null in 2P mode
    clock: null,
    projectiles: [],
    particles: [],
    hitstop: 0,
    shake: 0,
    banner: null,
    bannerFrame: 0,
    winner: null,
    time: 0               // global frame counter, drives idle animation
  };

  function newMatch(vsCpu) {
    game.p1 = new Fighter('kaze', true, 420);
    game.p2 = new Fighter('goro', false, 860);
    game.cpu = vsCpu ? new CpuBrain() : null;
    game.round = 1;
    game.projectiles = [];
    game.particles = [];
    game.hitstop = 0;
    game.shake = 0;
    game.banner = null;
    game.winner = null;
    startRound();
  }

  function startRound() {
    game.p1.resetRound(420, true);
    game.p2.resetRound(860, false);
    if (game.cpu) game.cpu.reset();
    game.clock = new Combat.RoundClock();
    game.projectiles = [];
    game.particles = [];
    game.mode = 'intro';
    game.modeFrame = 0;
    game.banner = { text: 'ROUND ' + game.round, sub: null, color: '#fff', scale: 1 };
    Sounds.bell();
  }

  function setBanner(text, sub, color, scale) {
    game.banner = { text: text, sub: sub || null, color: color || '#ffcf3d', scale: scale || 1 };
    game.bannerFrame = 0;
  }

  function clearBanner() {
    game.banner = null;
  }

  function addSparks(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var v = (0.5 + Math.random()) * (speed || 5);
      game.particles.push({
        kind: 'spark', x: x, y: y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
        life: 14 + Math.floor(Math.random() * 10), maxLife: 24,
        color: color, size: 2
      });
    }
  }

  function addDust(x, y, n) {
    for (var i = 0; i < n; i++) {
      game.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 8,
        vx: (Math.random() - 0.5) * 1.5, vy: -Math.random() * 1.2,
        life: 20 + Math.floor(Math.random() * 14), maxLife: 34,
        color: 'rgba(200,180,150,0.8)', size: 3 + Math.random() * 3
      });
    }
  }

  function updateParticles() {
    for (var i = game.particles.length - 1; i >= 0; i--) {
      var p = game.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life--;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
  }

  // Fire a special: Kaze throws a crescent slash, Goro a ground shockwave.
  function fireSpecial(f) {
    var kind = f.key === 'kaze' ? 'slash' : 'quake';
    var y = kind === 'quake' ? window.FighterGroundY - 6 : f.y - f.height * 0.55;
    var pr = new Combat.Projectile(f, f.x + f.facing * (f.width / 2 + 20), y, f.facing, kind);
    game.projectiles.push(pr);
    f.projectiles.push(pr);
    Sounds.special();
    addSparks(f.x + f.facing * 60, y, '#7ad7ff', 8, 4);
  }

  // Resolve one fighter's swing and its projectiles against the other.
  // Returns 'hit' | 'block' | 'ko' | null.
  function resolveCombat(att, def) {
    var move = Combat.testStrike(att, def);
    if (move) {
      var wasBlocking = def.blocking && def.onGround;
      var dmg = def.takeHit(move, att.x);
      att.meter = Math.min(100, att.meter + move.meter);
      var hx = def.x - def.facing * (def.width / 2);
      var hy = def.y - def.height * 0.6;
      if (wasBlocking) {
        addSparks(hx, hy, '#a0dcff', 6, 3);
        Sounds.block();
        game.hitstop = 2;
      } else {
        addSparks(hx, hy, '#ffd76a', 12, 6);
        Sounds.punch();
        game.hitstop = move.hitstop;
        game.shake = move.kind === 'kick' ? 7 : 4;
      }
      if (def.hp <= 0) return 'ko';
      return wasBlocking ? 'block' : 'hit';
    }
    return null;
  }

  function updateProjectiles() {
    for (var i = game.projectiles.length - 1; i >= 0; i--) {
      var pr = game.projectiles[i];
      pr.update();
      var target = pr.owner === game.p1 ? game.p2 : game.p1;
      var box = target.bodyBox();
      var hitY = pr.kind === 'quake' ? (pr.y > box.top - 10) : (pr.y > box.top && pr.y < box.bottom);
      if (!pr.hit && pr.x >= box.left - 4 && pr.x <= box.right + 4 && hitY) {
        pr.hit = true;
        var wasBlocking = target.blocking && target.onGround;
        var fakeMove = { damage: pr.damage, push: 6, hitstop: 7 };
        target.takeHit(fakeMove, pr.x - pr.dir * 10);
        pr.owner.meter = Math.min(100, pr.owner.meter + 6);
        addSparks(pr.x, pr.y - 20, '#ffd76a', 14, 7);
        Sounds.kick();
        game.hitstop = 6;
        game.shake = 8;
        if (target.hp <= 0) {
          endRound(pr.owner);
          return;
        }
      }
      if (pr.isGone()) {
        game.projectiles.splice(i, 1);
        var idx = pr.owner.projectiles.indexOf(pr);
        if (idx >= 0) pr.owner.projectiles.splice(idx, 1);
      }
    }
  }

  window.NeonRoninGame = game;
  // The state machine below lives in a second block; it reaches these
  // helpers through this one object.
  window.NeonRoninInternals = {
    newMatch: newMatch,
    startRound: startRound,
    setBanner: setBanner,
    clearBanner: clearBanner,
    addSparks: addSparks,
    addDust: addDust,
    updateParticles: updateParticles,
    fireSpecial: fireSpecial,
    resolveCombat: resolveCombat,
    updateProjectiles: updateProjectiles
  };
})();

(function () {
  'use strict';

  var game = window.NeonRoninGame;
  var ctx = document.getElementById('game').getContext('2d');
  var inner = window.NeonRoninInternals;
  var newMatch = inner.newMatch;
  var startRound = inner.startRound;
  var setBanner = inner.setBanner;
  var clearBanner = inner.clearBanner;
  var addSparks = inner.addSparks;
  var addDust = inner.addDust;
  var updateParticles = inner.updateParticles;
  var fireSpecial = inner.fireSpecial;
  var resolveCombat = inner.resolveCombat;
  var updateProjectiles = inner.updateProjectiles;

  // A round ends: award the point, or replay on a double KO.
  function endRound(winner) {
    if (game.mode !== 'fight') return;
    game.mode = 'roundEnd';
    game.modeFrame = 0;
    if (winner) {
      winner.roundsWon++;
      game.winner = winner;
      setBanner('K.O.!', winner.name + ' takes the round', '#ffcf3d', 1.15);
      Sounds.ko();
      game.shake = 12;
      addDust(winner.x, window.FighterGroundY, 10);
    } else {
      // Time up: the fighter with more health takes it.
      var w = game.p1.hp === game.p2.hp ? null : (game.p1.hp > game.p2.hp ? game.p1 : game.p2);
      if (w) {
        w.roundsWon++;
        game.winner = w;
        setBanner('TIME UP', w.name + ' takes the round', '#fff', 1);
      } else {
        setBanner('DRAW', 'no one takes the round', '#fff', 1);
        game.winner = null;
      }
      Sounds.bell();
    }
  }

  function endMatch(winner) {
    game.mode = 'matchEnd';
    game.modeFrame = 0;
    game.winner = winner;
    setBanner(winner.name + ' WINS!', winner.title + ' — press R for a rematch', winner.color, 1);
    Sounds.bell();
  }

  function stepFight() {
    // Hit-stop freezes the fighters but not the particles.
    if (game.hitstop > 0) {
      game.hitstop--;
      updateParticles();
      return;
    }
    if (game.shake > 0) game.shake *= 0.88;
    if (game.shake < 0.4) game.shake = 0;

    var in1 = Input.readPlayer(Input.P1_KEYS);
    var in2 = game.cpu ? game.cpu.input(game.p2, game.p1) : Input.readPlayer(Input.P2_KEYS);

    var events1 = [];
    var events2 = [];
    game.p1.update(in1, game.p2, events1);
    game.p2.update(in2, game.p1, events2);

    // Attack sounds and specials.
    var allEvents = events1.concat(events2);
    for (var e = 0; e < allEvents.length; e++) {
      if (allEvents[e] === 'jump') Sounds.jump();
    }
    if (game.p1.state === 'attack' && game.p1.attack && game.p1.attack.kind === 'special' &&
        game.p1.stateFrame === game.p1.attack.startup && !game.p1.attackHit) {
      fireSpecial(game.p1);
    }
    if (game.p2.state === 'attack' && game.p2.attack && game.p2.attack.kind === 'special' &&
        game.p2.stateFrame === game.p2.attack.startup && !game.p2.attackHit) {
      fireSpecial(game.p2);
    }

    // Strikes.
    var r1 = resolveCombat(game.p1, game.p2);
    var r2 = resolveCombat(game.p2, game.p1);
    if (r1 === 'ko' || r2 === 'ko') {
      var winner = game.p1.hp <= 0 && game.p2.hp <= 0 ? null :
        (game.p1.hp <= 0 ? game.p2 : game.p1);
      if (game.p1.hp <= 0 && game.p2.hp <= 0) {
        // Double KO: nobody scores, the round is replayed.
        game.mode = 'roundEnd';
        game.modeFrame = 0;
        game.winner = null;
        setBanner('DOUBLE K.O.!', 'the round is replayed', '#ff5a3c', 1.1);
        Sounds.ko();
      } else {
        endRound(winner);
        return;
      }
    }

    updateProjectiles();
    Combat.separate(game.p1, game.p2);
    Combat.clampArena(game.p1);
    Combat.clampArena(game.p2);
    updateParticles();

    // The clock runs only while both fighters stand.
    if (!game.clock.tick()) {
      endRound(null);
    }
  }

  function update() {
    game.time++;
    game.modeFrame++;
    if (game.banner) game.bannerFrame++;

    if (game.mode === 'title') {
      // Click a mode button, or press 1 / 2.
      var clicks = Input.clicks;
      for (var i = 0; i < clicks.length; i++) {
        var c = clicks[i];
        if (c.y >= 480 && c.y <= 544) {
          if (c.x >= 340 && c.x <= 610) { Sounds.click(); newMatch(false); return; }
          if (c.x >= 670 && c.x <= 940) { Sounds.click(); newMatch(true); return; }
        }
      }
      if (Input.tap('Digit1')) { Sounds.click(); newMatch(false); return; }
      if (Input.tap('Digit2')) { Sounds.click(); newMatch(true); return; }
      if (Input.tap('KeyM')) AudioToggle.toggleMute();
      return;
    }

    if (game.mode === 'intro') {
      if (game.modeFrame === 50) {
        setBanner('FIGHT!', null, '#ff5a3c', 1.2);
        Sounds.round();
      }
      if (game.modeFrame >= 90) {
        clearBanner();
        game.mode = 'fight';
        game.modeFrame = 0;
      }
      return;
    }

    if (game.mode === 'fight') {
      stepFight();
      return;
    }

    if (game.mode === 'roundEnd') {
      updateParticles();
      if (game.shake > 0) game.shake *= 0.88;
      // Let the loser finish falling, then move on.
      if (game.modeFrame > 110) {
        clearBanner();
        if (game.p1.roundsWon >= 2 || game.p2.roundsWon >= 2) {
          endMatch(game.p1.roundsWon >= 2 ? game.p1 : game.p2);
        } else if (game.winner === null && game.p1.hp <= 0 && game.p2.hp <= 0) {
          startRound(); // double KO replay
        } else if (game.winner === null) {
          startRound(); // draw replay
        } else {
          game.round++;
          startRound();
        }
      }
      return;
    }

    if (game.mode === 'matchEnd') {
      updateParticles();
      if (Input.tap('KeyR')) { newMatch(!!game.cpu); return; }
      if (Input.tap('KeyT')) { game.mode = 'title'; game.modeFrame = 0; clearBanner(); return; }
      var clicks2 = Input.clicks;
      if (clicks2.length > 0) { newMatch(!!game.cpu); return; }
      return;
    }
  }

  function draw() {
    if (game.mode === 'title') {
      Render.drawTitle(ctx, game.time);
    } else {
      Render.drawGame(ctx, game, game.time);
    }
  }

  function frame() {
    update();
    draw();
    Input.endFrame();
    requestAnimationFrame(frame);
  }

  // ---- deterministic screenshot staging ---------------------------------
  // ?shot=title|fight|special|ko renders one fixed frame of the game for
  // the entry's screenshots. Real renders of the game's own code, with the
  // clock stopped so the shot is the same every time.
  function stageShot(shot) {
    newMatch(false);
    if (shot === 'title') {
      game.mode = 'title';
      game.time = 420;
      Render.drawTitle(ctx, game.time);
      return true;
    }
    if (shot === 'fight') {
      game.mode = 'fight';
      game.modeFrame = 40;
      game.time = 1200;
      clearBanner();
      game.p1.x = 520; game.p2.x = 760;
      game.p1.hp = 78; game.p2.hp = 64;
      game.p1.meter = 62; game.p2.meter = 30;
      game.p1.state = 'attack';
      game.p1.attack = window.FighterMoves.kick;
      game.p1.stateFrame = 9;
      game.p1.attackHit = false;
      game.p2.state = 'block';
      game.p2.blocking = true;
      game.clock.framesLeft = 47 * 60;
      game.clock.secondsLeft = 47;
      addSparks(700, 480, '#ffd76a', 10, 5);
      Render.drawGame(ctx, game, game.time);
      return true;
    }
    if (shot === 'special') {
      game.mode = 'fight';
      game.modeFrame = 60;
      game.time = 1500;
      clearBanner();
      game.p1.x = 420; game.p2.x = 840;
      game.p1.hp = 90; game.p2.hp = 55;
      game.p1.meter = 12; game.p2.meter = 70;
      game.p2.state = 'attack';
      game.p2.attack = window.FighterMoves.special;
      game.p2.stateFrame = 13;
      game.clock.framesLeft = 33 * 60;
      game.clock.secondsLeft = 33;
      fireSpecial(game.p2);
      game.projectiles[0].x = 660;
      Render.drawGame(ctx, game, game.time);
      return true;
    }
    if (shot === 'ko') {
      game.mode = 'roundEnd';
      game.modeFrame = 30;
      game.time = 1800;
      game.p1.x = 560; game.p2.x = 820;
      game.p1.hp = 61; game.p2.hp = 0;
      game.p1.roundsWon = 1;
      game.p2.state = 'ko';
      game.p2.stateFrame = 20;
      game.p2.y = window.FighterGroundY;
      game.clock.framesLeft = 21 * 60;
      game.clock.secondsLeft = 21;
      setBanner('K.O.!', 'KAZE takes the round', '#ffcf3d', 1.15);
      addSparks(820, 520, '#ffd76a', 16, 6);
      Render.drawGame(ctx, game, game.time);
      return true;
    }
    return false;
  }

  // Boot.
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) {
    if (!stageShot(shot)) {
      document.title = 'Neon Ronin — unknown shot: ' + shot;
    }
  } else {
    requestAnimationFrame(frame);
  }
})();
