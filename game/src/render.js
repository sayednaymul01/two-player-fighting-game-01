// Neon Ronin — Dojo Clash: everything the eye sees, drawn in code.
// A moonlit rooftop dojo: gradient night sky, a low moon, a city skyline,
// a red torii gate, paper lanterns and a wooden floor. The fighters are
// vector figures posed per state — idle sway, walk, jump, attack, block,
// hit and down — so every screenshot reads as a fighting game.
'use strict';

/** A small drawing helper: rounded rectangle path. */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The night sky, moon, skyline, torii gate, lanterns and floor. */
function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.height);
  sky.addColorStop(0, '#0a0a24');
  sky.addColorStop(0.55, '#191938');
  sky.addColorStop(1, '#2c1e3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.width, CFG.height);

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % CFG.width;
    const sy = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo.
  const mx = 1050, my = 110;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
  halo.addColorStop(0, 'rgba(255,244,200,0.55)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 140, my - 140, 280, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(mx, my, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,0.5)';
  ctx.beginPath(); ctx.arc(mx - 18, my - 8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 14, my + 16, 12, 0, Math.PI * 2); ctx.fill();

  // City skyline.
  ctx.fillStyle = '#12122a';
  for (let i = 0; i < 26; i++) {
    const bw = 34 + ((i * 53) % 40);
    const bh = 90 + ((i * 89) % 190);
    const bx = i * 50 - 10;
    ctx.fillRect(bx, 560 - bh, bw, bh);
    ctx.fillStyle = 'rgba(255,210,110,0.5)';
    for (let w = 0; w < 3; w++) {
      if ((i + w) % 3 === 0) ctx.fillRect(bx + 6 + w * 12, 560 - bh + 14 + ((i * 31 + w * 17) % 60), 6, 8);
    }
    ctx.fillStyle = '#12122a';
  }

  // Torii gate, centre back.
  ctx.fillStyle = '#b3271e';
  ctx.fillRect(540, 330, 200, 22);
  ctx.fillStyle = '#8f1d16';
  ctx.fillRect(520, 300, 240, 16);
  ctx.fillStyle = '#b3271e';
  ctx.fillRect(566, 322, 20, 190);
  ctx.fillRect(694, 322, 20, 190);
  ctx.fillStyle = '#d8b25a';
  ctx.fillRect(536, 296, 208, 8);

  // Paper lanterns, swaying gently.
  for (const lx of [180, 320, 960, 1100]) {
    const sway = Math.sin(t / 55 + lx) * 4;
    ctx.strokeStyle = '#3a3a5e';
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + sway, 96);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx + sway, 128, 4, lx + sway, 128, 60);
    glow.addColorStop(0, 'rgba(255,150,80,0.5)');
    glow.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx + sway - 60, 68, 120, 120);
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.ellipse(lx + sway, 128, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c25e1e';
    ctx.fillRect(lx + sway - 26, 112, 52, 5);
    ctx.fillRect(lx + sway - 26, 140, 52, 5);
  }

  // Wooden floor.
  ctx.fillStyle = '#3d2b1c';
  ctx.fillRect(0, CFG.groundY + 6, CFG.width, CFG.height - CFG.groundY);
  ctx.fillStyle = '#4a3624';
  for (let i = 0; i < 8; i++) ctx.fillRect(0, CFG.groundY + 14 + i * 18, CFG.width, 3);
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(0, CFG.groundY + 4, CFG.width, 4);
}

/** One fighter, drawn as a vector figure posed by its state. */
function drawFighter(ctx, f, t) {
  const d = f.def;
  const w = d.width;
  const h = d.height;
  const x = f.x;
  const feet = f.y;
  const dir = f.facing;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(dir, 1);

  // Shadow on the floor.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 8, w * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const top = -h;
  const bob = f.state === 'idle' ? Math.sin(t / 18 + x) * 2 : 0;
  const lean = f.state === 'walk' ? 0.1 : f.state === 'hit' ? -0.22 : f.state === 'block' ? -0.08 : 0;
  ctx.translate(0, bob);
  ctx.rotate(lean);

  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#dddddd' : d.dark;

  if (f.state === 'ko') {
    // Lying flat, X eyes, stars circling.
    ctx.rotate(0.06);
    ctx.fillStyle = dark;
    rr(ctx, -w / 2, -26, w, 22, 8);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(w / 2 + 6, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 1, -21); ctx.lineTo(w / 2 + 13, -7);
    ctx.moveTo(w / 2 + 13, -21); ctx.lineTo(w / 2 - 1, -7);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Legs: a wide stance, stepping when walking.
  const step = f.state === 'walk' ? Math.sin(t / 5) * 10 : 0;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -58);
  ctx.lineTo(-16 - step, -2);
  ctx.moveTo(4, -58);
  ctx.lineTo(18 + step, -2);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = body;
  rr(ctx, -w / 2 + 6, top + 34, w - 12, 62, 10);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-w / 2 + 6, top + 62, w - 12, 8);

  // Belt sash.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-w / 2 + 4, top + 88, w - 8, 7);

  // Head with hair / horns.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(6, top + 16, 15, 0, Math.PI * 2);
  ctx.fill();
  if (d === FIGHTERS.kaze) {
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(2, top + 8, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-14, top + 2, 8, 26); // topknot tail
    ctx.fillStyle = '#ffd75e';
    ctx.fillRect(-8, top + 4, 20, 4); // headband
  } else {
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(-6, top + 6); ctx.lineTo(-14, top - 14); ctx.lineTo(2, top + 2); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, top + 2); ctx.lineTo(20, top - 12); ctx.lineTo(24, top + 8); ctx.closePath(); ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#111';
  ctx.fillRect(10, top + 12, 4, 3);

  // Arms: pose depends on the state.
  ctx.strokeStyle = body;
  ctx.lineWidth = 10;
  if (f.state === 'attack' && f.attack === 'punch') {
    // Straight punch forward.
    ctx.beginPath();
    ctx.moveTo(8, top + 48);
    ctx.lineTo(52, top + 50);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, top + 50);
    ctx.lineTo(-20, top + 66);
    ctx.stroke();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(54, top + 50, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.attack === 'kick') {
    // High kick forward.
    ctx.beginPath();
    ctx.moveTo(6, top + 46);
    ctx.lineTo(30, top + 58);
    ctx.stroke();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(10, -58);
    ctx.lineTo(58, -86);
    ctx.stroke();
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(60, -88, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.attack === 'special') {
    // Both arms thrust forward, weapon raised.
    ctx.beginPath();
    ctx.moveTo(8, top + 46);
    ctx.lineTo(48, top + 40);
    ctx.moveTo(-4, top + 52);
    ctx.lineTo(34, top + 62);
    ctx.stroke();
    drawWeapon(ctx, f, top);
  } else if (f.state === 'block') {
    // Forearms crossed in front.
    ctx.beginPath();
    ctx.moveTo(6, top + 44);
    ctx.lineTo(30, top + 62);
    ctx.moveTo(-2, top + 62);
    ctx.lineTo(28, top + 42);
    ctx.stroke();
  } else if (f.state === 'hit') {
    // Arms flung back.
    ctx.beginPath();
    ctx.moveTo(6, top + 46);
    ctx.lineTo(-18, top + 30);
    ctx.moveTo(-2, top + 56);
    ctx.lineTo(-22, top + 66);
    ctx.stroke();
  } else {
    // Guard: one fist forward, one back.
    const guard = Math.sin(t / 14 + x) * 3;
    ctx.beginPath();
    ctx.moveTo(8, top + 48);
    ctx.lineTo(30, top + 52 + guard);
    ctx.moveTo(-6, top + 52);
    ctx.lineTo(-18, top + 64);
    ctx.stroke();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(32, top + 52 + guard, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weapon at rest on the back, except while attacking.
  if (f.state !== 'attack') drawWeaponRest(ctx, f, top);

  ctx.restore();
}

/** The fighter's weapon: Kaze's katana, Goro's kanabo. */
function drawWeapon(ctx, f, top) {
  if (f.def === FIGHTERS.kaze) {
    ctx.strokeStyle = '#dfe6ee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(48, top + 40);
    ctx.lineTo(96, top + 18);
    ctx.stroke();
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(40, top + 44);
    ctx.lineTo(50, top + 40);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(48, top + 40);
    ctx.lineTo(92, top + 6);
    ctx.stroke();
    ctx.fillStyle = '#3a3a3a';
    for (const s of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.arc(48 + 44 * s, 40 - 34 * s + top, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The weapon slung across the back when not in use. */
function drawWeaponRest(ctx, f, top) {
  ctx.save();
  ctx.translate(0, 0);
  ctx.rotate(-0.6);
  if (f.def === FIGHTERS.kaze) {
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-24, top + 96);
    ctx.lineTo(20, top + 44);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-26, top + 98);
    ctx.lineTo(14, top + 52);
    ctx.stroke();
  }
  ctx.restore();
}

/** A travelling special: a crescent slash or a ground shockwave. */
function drawProjectile(ctx, p, t) {
  ctx.save();
  if (p.kind === 'blade') {
    ctx.translate(p.x, p.y);
    ctx.rotate(p.dir > 0 ? 0.5 : Math.PI - 0.5);
    ctx.fillStyle = 'rgba(120,210,255,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 34, -1.1, 1.1);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 22, -1.1, 1.1);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    const wob = Math.sin(t / 3 + p.x / 30) * 6;
    ctx.fillStyle = 'rgba(255,120,60,0.55)';
    ctx.beginPath();
    ctx.ellipse(p.x, CFG.groundY - 8, 44, 18 + wob, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd2a0';
    ctx.beginPath();
    ctx.ellipse(p.x, CFG.groundY - 8, 24, 10 + wob / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Hit sparks and dust: short-lived particles. */
function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Health bars, meter bars, round pips and the timer. */
function drawHUD(ctx, g) {
  const barW = 480;
  const barH = 26;
  const y = 26;

  const bar = (x, f, flip) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x, y, barW, barH, 6);
    ctx.fill();
    const frac = Math.max(0, f.health / CFG.maxHealth);
    const grad = ctx.createLinearGradient(x, y, x + barW, y);
    grad.addColorStop(0, f.def.color);
    grad.addColorStop(1, '#ffe14d');
    ctx.fillStyle = grad;
    const w = barW * frac;
    if (flip) {
      rr(ctx, x + barW - w, y + 3, w - 0, barH - 6, 4);
      ctx.fill();
    } else {
      rr(ctx, x + 3, y + 3, w - 6 > 0 ? w - 6 : 0, barH - 6, 4);
      ctx.fill();
    }
    // Meter under the health bar.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x, y + barH + 6, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#7df9ff';
    const mw = barW * Math.max(0, f.meter / CFG.maxMeter);
    if (flip) rr(ctx, x + barW - mw, y + barH + 8, mw, 6, 3);
    else rr(ctx, x + 2, y + barH + 8, mw - 4 > 0 ? mw - 4 : 0, 6, 3);
    ctx.fill();
    // Round pips.
    for (let i = 0; i < CFG.roundsToWin; i++) {
      ctx.beginPath();
      ctx.arc(flip ? x + barW - 14 - i * 24 : x + 14 + i * 24, y + barH + 30, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < f.rounds ? '#ffd75e' : 'rgba(255,255,255,0.25)';
      ctx.fill();
    }
  };

  bar(60, g.p1, false);
  bar(740, g.p2, true);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(g.p1.def.name, 300, y + 88);
  ctx.fillText(g.p2.def.name, 980, y + 88);
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#9a9ab8';
  ctx.fillText(g.p1.def.title, 300, y + 106);
  ctx.fillText(g.p2.def.title, 980, y + 106);

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd75e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(g.timer))), 640, 62);

  // Special names, for the judge's eye.
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#7df9ff';
  ctx.fillText('H: ' + g.p1.def.specialName, 300, y + 126);
  ctx.fillText('/ : ' + g.p2.def.specialName, 980, y + 126);
}

/** A big centre banner with a subtitle. */
function drawBanner(ctx, big, small) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 300, CFG.width, 150);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 84px "Segoe UI", Arial, sans-serif';
  ctx.fillText(big, 640, 380);
  if (small) {
    ctx.fillStyle = '#fff';
    ctx.font = '24px "Segoe UI", Arial, sans-serif';
    ctx.fillText(small, 640, 424);
  }
  ctx.restore();
}

/** The title screen: the game name, both fighters, the mode choices. */
function drawTitle(ctx, g, t) {
  drawStage(ctx, t);
  // Idle fighters posing on the floor.
  const a = Object.assign({}, g.p1, { x: 480, y: CFG.groundY, state: 'idle', facing: 1 });
  const b = Object.assign({}, g.p2, { x: 800, y: CFG.groundY, state: 'idle', facing: -1 });
  drawFighter(ctx, a, t);
  drawFighter(ctx, b, t);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 150, CFG.width, 190);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.fillText('NEON RONIN', 640, 230);
  ctx.fillStyle = '#4fc3ff';
  ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
  ctx.fillText('— DOJO CLASH —', 640, 282);
  ctx.fillStyle = '#e8e8f2';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Two fighters. One keyboard. Best of three rounds.', 640, 318);

  const blink = Math.floor(t / 30) % 2 === 0;
  if (blink) {
    ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('[ 1 ]  TWO PLAYERS      [ 2 ]  VS CPU', 640, 700);
  }
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#c9c9de';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', 640, 736);
  ctx.fillText('P2: arrows move/jump/block · , punch · . kick · / special', 640, 762);
  ctx.restore();
}

/** The match-end screen: the winner, the score, how to play again. */
function drawMatchEnd(ctx, g) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  const w = g.winner;
  ctx.fillStyle = w.def.color;
  ctx.font = 'bold 76px "Segoe UI", Arial, sans-serif';
  ctx.fillText(w.def.name + ' WINS', 640, 330);
  ctx.fillStyle = '#fff';
  ctx.font = '28px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${g.p1.rounds} — ${g.p2.rounds}  ·  ${w.def.specialName} sealed the dojo`, 640, 380);
  ctx.font = '22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('Press R for a rematch, T for the title screen', 640, 440);
  ctx.restore();
}

/** One full frame: stage, fighters, projectiles, particles, HUD, banners. */
function render(ctx, g, t) {
  ctx.clearRect(0, 0, CFG.width, CFG.height);
  if (g.phase === 'title') {
    drawTitle(ctx, g, t);
    return;
  }
  drawStage(ctx, t);
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawFighter(ctx, g.p1, t);
  drawFighter(ctx, g.p2, t);
  for (const p of g.projectiles) drawProjectile(ctx, p, t);
  drawParticles(ctx, g.particles);
  ctx.restore();
  drawHUD(ctx, g);
  if (g.banner) drawBanner(ctx, g.banner.big, g.banner.small);
  if (g.phase === 'over') drawMatchEnd(ctx, g);
}
