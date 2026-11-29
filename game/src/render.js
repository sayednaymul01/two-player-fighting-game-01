// render.js — everything the eye sees: the night rooftop stage, the two
// fighters drawn as vector figures, the HUD, particles and banners.
// All art is code; no image or font file is loaded.

(function () {
  'use strict';

  var W = 1280;
  var H = 720;
  var GROUND_Y = window.FighterGroundY;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // ---- the stage -------------------------------------------------------

  function drawStage(ctx, t, shakeX, shakeY) {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Night sky.
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0d0d24');
    sky.addColorStop(0.55, '#241a4a');
    sky.addColorStop(0.78, '#7a3350');
    sky.addColorStop(1, '#c65a3c');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (var i = 0; i < 70; i++) {
      var sx = (i * 173) % W;
      var sy = (i * 97) % 260;
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.02 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Moon with a soft halo.
    var mx = 1050, my = 110;
    var halo = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
    halo.addColorStop(0, 'rgba(255,244,200,0.55)');
    halo.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(mx, my, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(210,190,140,0.5)';
    ctx.beginPath();
    ctx.arc(mx - 14, my - 8, 9, 0, Math.PI * 2);
    ctx.arc(mx + 12, my + 14, 6, 0, Math.PI * 2);
    ctx.fill();

    // Distant city skyline, two layers.
    drawSkyline(ctx, 0.35, '#1a1436', 300);
    drawSkyline(ctx, 0.55, '#120e26', 380);

    // Torii gate, left side, silhouetted.
    ctx.fillStyle = '#160f2e';
    ctx.fillRect(96, 300, 16, 320);
    ctx.fillRect(216, 300, 16, 320);
    ctx.fillRect(70, 292, 188, 16);
    ctx.fillRect(88, 330, 152, 10);
    ctx.fillStyle = '#2a1e52';
    ctx.fillRect(70, 284, 188, 8);

    // Paper lanterns hanging from the gate, swaying gently.
    drawLantern(ctx, 150, 352, t, '#ff7a5c');
    drawLantern(ctx, 190, 360, t + 1.4, '#ffb35c');

    // Rooftop floor: wooden planks with a warm rim light.
    var floor = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    floor.addColorStop(0, '#3a2418');
    floor.addColorStop(1, '#1c110a');
    ctx.fillStyle = floor;
    ctx.fillRect(-20, GROUND_Y, W + 40, H - GROUND_Y + 20);
    ctx.strokeStyle = 'rgba(255,180,120,0.16)';
    ctx.lineWidth = 2;
    for (var px = 0; px < W; px += 86) {
      ctx.beginPath();
      ctx.moveTo(px, GROUND_Y);
      ctx.lineTo(px - 26, H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,200,140,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(W, GROUND_Y);
    ctx.stroke();

    ctx.restore();
  }

  function drawSkyline(ctx, seed, color, base) {
    ctx.fillStyle = color;
    var x = 0;
    var i = 0;
    while (x < W) {
      var bw = 46 + ((i * 37 + seed * 100) % 60);
      var bh = 90 + ((i * 53 + seed * 200) % 190);
      ctx.fillRect(x, base - bh, bw, bh + 400);
      // A few lit windows.
      ctx.fillStyle = 'rgba(255,214,130,0.5)';
      for (var wy = base - bh + 14; wy < base - 20; wy += 26) {
        for (var wx = x + 8; wx < x + bw - 10; wx += 18) {
          if ((wx * 7 + wy * 13) % 5 === 0) ctx.fillRect(wx, wy, 5, 7);
        }
      }
      ctx.fillStyle = color;
      x += bw + 14;
      i++;
    }
  }

  function drawLantern(ctx, x, y, t, color) {
    var sway = Math.sin(t * 0.03) * 4;
    ctx.strokeStyle = '#0c0820';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x + sway, y);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 14, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x + sway - 2, y - 2, 4, 30);
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(x + sway - 6, y - 6, 12, 4);
    ctx.fillRect(x + sway - 6, y + 30, 12, 4);
  }

  // ---- HUD -------------------------------------------------------------

  function drawBar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(x, y, w, h);
    var fw = Math.max(0, w * clamp(frac, 0, 1));
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }

  function drawHud(ctx, game) {
    var p1 = game.p1, p2 = game.p2;
    ctx.save();
    ctx.textBaseline = 'middle';

    // Names. Measure each name while the bold font is still set, so the
    // subtitle lands beside it instead of on top of it.
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    var name1W = ctx.measureText(p1.name).width;
    var name2W = ctx.measureText(p2.name).width;
    ctx.fillStyle = p1.color;
    ctx.textAlign = 'left';
    ctx.fillText(p1.name, 44, 34);
    ctx.fillStyle = '#9a9ac0';
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillText(p1.title, 44 + name1W + 12, 35);
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = p2.color;
    ctx.textAlign = 'right';
    ctx.fillText(p2.name, W - 44, 34);
    ctx.fillStyle = '#9a9ac0';
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillText(p2.title, W - 44 - name2W - 12, 35);

    // Health bars.
    drawBar(ctx, 44, 52, 480, 22, p1.hp / 100, p1.hp > 30 ? '#ffcf3d' : '#ff4d3d', false);
    drawBar(ctx, W - 44 - 480, 52, 480, 22, p2.hp / 100, p2.hp > 30 ? '#ffcf3d' : '#ff4d3d', true);

    // Round pips.
    for (var i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(56 + i * 26, 92, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < p1.roundsWon ? '#ffcf3d' : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W - 56 - i * 26, 92, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < p2.roundsWon ? '#ffcf3d' : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.stroke();
    }

    // Timer in the middle.
    ctx.fillStyle = '#0e0e20';
    ctx.beginPath();
    ctx.arc(W / 2, 62, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(game.clock.secondsLeft), W / 2, 64);

    // Meter bars, bottom corners.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9a9ac0';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText('METER — H for Gale Slash', 44, H - 56);
    drawBar(ctx, 44, H - 44, 260, 12, p1.meter / 100, '#7ad7ff', false);
    ctx.textAlign = 'right';
    ctx.fillText('METER — / for Quake Slam', W - 44, H - 56);
    drawBar(ctx, W - 44 - 260, H - 44, 260, 12, p2.meter / 100, '#ff9a5c', true);
    if (p1.meter >= 50) {
      ctx.fillStyle = '#7ad7ff';
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('READY!', 312, H - 33);
    }
    if (p2.meter >= 50) {
      ctx.fillStyle = '#ff9a5c';
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('READY!', W - 312, H - 33);
    }

    ctx.restore();
  }

  window.RenderStage = { drawStage: drawStage, drawHud: drawHud, W: W, H: H, clamp: clamp, lerp: lerp };
})();

(function () {
  'use strict';

  var GROUND_Y = window.FighterGroundY;

  // Compute the fighter's joints for the current frame. Everything the
  // renderer draws comes from these points, so the pose always matches
  // the simulation: an attack extends the limb that the hit test used.
  function poseFor(f, t) {
    var h = f.height;
    var bob = Math.sin(t * 0.09 + (f.key === 'kaze' ? 0 : 2)) * 2;
    var legLen = h * 0.42;
    var torsoLen = h * 0.36;
    var headR = h * 0.085;
    var crouch = (f.state === 'block') ? 0.86 : 1;
    var hipY = f.y - legLen * crouch + (f.state === 'idle' || f.state === 'walk' ? bob : 0);
    var hipX = f.x;
    var lean = 0; // radians the torso leans toward the facing direction
    var armFront = { reach: 0, lift: 0 }; // how far the front fist reaches out
    var armBack = { reach: 0, lift: 0 };
    var legFront = { reach: 0, lift: 0 };
    var legBack = { reach: 0, lift: 0 };

    if (f.state === 'walk') {
      var sw = Math.sin(f.walkCycle * 0.55);
      legFront.lift = Math.max(0, sw) * 14;
      legBack.lift = Math.max(0, -sw) * 14;
      legFront.reach = sw * 10;
      legBack.reach = -sw * 10;
      armFront.lift = -sw * 6;
      armBack.lift = sw * 6;
      lean = 0.06;
    } else if (f.state === 'jump') {
      legFront.lift = 22;
      legBack.lift = 14;
      legFront.reach = 14;
      legBack.reach = -8;
      armFront.lift = -14;
      armBack.lift = -10;
    } else if (f.state === 'block') {
      armFront.reach = 26;
      armFront.lift = -6;
      armBack.reach = 22;
      armBack.lift = 4;
      lean = -0.08;
    } else if (f.state === 'attack' && f.attack) {
      var mv = f.attack;
      var prog = f.stateFrame / (mv.startup + mv.active + mv.recover);
      var ext = prog < 0.3 ? prog / 0.3 : (prog < 0.6 ? 1 : 1 - (prog - 0.6) / 0.4);
      if (mv.kind === 'punch') {
        armFront.reach = 52 * ext;
        armFront.lift = -4;
        lean = 0.16 * ext;
      } else if (mv.kind === 'kick') {
        legFront.reach = 62 * ext;
        legFront.lift = 26 * ext;
        lean = 0.2 * ext;
        armBack.reach = -18 * ext;
      } else {
        armFront.reach = 44 * ext;
        armFront.lift = -22 * ext;
        armBack.reach = 30 * ext;
        armBack.lift = -18 * ext;
        lean = 0.12 * ext;
      }
    } else if (f.state === 'hit') {
      lean = -0.22;
      armFront.lift = -16;
      armBack.lift = -12;
      legFront.reach = -10;
    } else if (f.state === 'ko') {
      return {
        down: true, hipX: hipX, hipY: hipY, lean: 0,
        armFront: armFront, armBack: armBack, legFront: legFront, legBack: legBack,
        headR: headR, torsoLen: torsoLen
      };
    } else {
      // Idle guard: fists up, gentle bob.
      armFront.reach = 16;
      armFront.lift = -8;
      armBack.reach = 10;
      armBack.lift = -2;
    }

    var shoulderX = hipX + Math.sin(lean) * torsoLen * 0.9;
    var shoulderY = hipY - Math.cos(lean) * torsoLen;
    return {
      down: false, hipX: hipX, hipY: hipY, shoulderX: shoulderX, shoulderY: shoulderY,
      headX: shoulderX + Math.sin(lean) * headR * 1.6,
      headY: shoulderY - headR * 1.7,
      headR: headR, lean: lean, crouch: crouch,
      armFront: armFront, armBack: armBack, legFront: legFront, legBack: legBack
    };
  }

  function limb(ctx, x1, y1, x2, y2, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawFighter(ctx, f, t) {
    var p = poseFor(f, t);
    var dir = f.facing;
    ctx.save();

    if (f.flash > 0) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(f.flash * 2.4);
    }

    if (p.down) {
      // Lying flat on the floor, head away from the foe.
      var ly = GROUND_Y - 14;
      ctx.translate(f.x, ly);
      ctx.rotate(dir * 0.06);
      ctx.fillStyle = f.dark;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.width * 0.95, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(-dir * (f.width * 0.85), -8, 13, 0, Math.PI * 2);
      ctx.fill();
      // X eyes on a knocked-out fighter.
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      var ex = -dir * (f.width * 0.85);
      ctx.beginPath();
      ctx.moveTo(ex - 4, -14); ctx.lineTo(ex + 4, -6);
      ctx.moveTo(ex + 4, -14); ctx.lineTo(ex - 4, -6);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var hipX = p.hipX, hipY = p.hipY;
    var shX = p.shoulderX, shY = p.shoulderY;

    // Back leg, then back arm, so the front limbs overlap them.
    var kneeBackY = hipY + 22;
    limb(ctx, hipX, hipY,
      hipX - dir * 8 + p.legBack.reach * dir * 0.4, kneeBackY,
      11, f.dark);
    limb(ctx, hipX - dir * 8 + p.legBack.reach * dir * 0.4, kneeBackY,
      hipX - dir * 14 + p.legBack.reach * dir, f.y - p.legBack.lift,
      10, f.dark);

    var elbowBackX = shX - dir * 6 + p.armBack.reach * dir * 0.4;
    var elbowBackY = shY + 16;
    limb(ctx, shX, shY, elbowBackX, elbowBackY, 9, f.dark);
    limb(ctx, elbowBackX, elbowBackY,
      shX + p.armBack.reach * dir, shY + 22 + p.armBack.lift,
      8, f.dark);

    // Torso: a tapered gi, darker at the belt.
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.moveTo(shX - 13, shY + 4);
    ctx.lineTo(shX + 13, shY + 4);
    ctx.lineTo(hipX + 15, hipY);
    ctx.lineTo(hipX - 15, hipY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = f.dark;
    ctx.fillRect(Math.min(shX, hipX) - 14, hipY - 12, 30, 8);

    // Front leg.
    var kneeFrontY = hipY + 22;
    limb(ctx, hipX, hipY,
      hipX + dir * 8 + p.legFront.reach * dir * 0.4, kneeFrontY,
      11, f.color);
    limb(ctx, hipX + dir * 8 + p.legFront.reach * dir * 0.4, kneeFrontY,
      hipX + dir * 16 + p.legFront.reach * dir, f.y - p.legFront.lift,
      10, f.color);

    // Head.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(p.headX, p.headY, p.headR, 0, Math.PI * 2);
    ctx.fill();
    if (f.key === 'kaze') {
      // Headband with trailing tails.
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(p.headX - p.headR, p.headY - p.headR * 0.45, p.headR * 2, 5);
      var tailWave = Math.sin(t * 0.12) * 4;
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.headX - dir * p.headR, p.headY - 2);
      ctx.quadraticCurveTo(p.headX - dir * (p.headR + 16), p.headY + 4 + tailWave,
        p.headX - dir * (p.headR + 30), p.headY + 10 + tailWave);
      ctx.stroke();
      // Topknot.
      ctx.fillStyle = '#1c1c26';
      ctx.beginPath();
      ctx.arc(p.headX, p.headY - p.headR * 0.9, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Oni horns.
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(p.headX - p.headR * 0.5, p.headY - p.headR * 0.7);
      ctx.lineTo(p.headX - p.headR * 1.1, p.headY - p.headR * 1.9);
      ctx.lineTo(p.headX - p.headR * 0.1, p.headY - p.headR * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.headX + p.headR * 0.5, p.headY - p.headR * 0.7);
      ctx.lineTo(p.headX + p.headR * 1.1, p.headY - p.headR * 1.9);
      ctx.lineTo(p.headX + p.headR * 0.1, p.headY - p.headR * 0.9);
      ctx.closePath();
      ctx.fill();
      // Wild hair.
      ctx.fillStyle = '#2a1408';
      ctx.beginPath();
      ctx.arc(p.headX, p.headY - p.headR * 0.55, p.headR * 0.95, Math.PI, 0);
      ctx.fill();
    }
    // Eye, looking toward the foe.
    ctx.fillStyle = '#14141f';
    ctx.beginPath();
    ctx.arc(p.headX + dir * p.headR * 0.35, p.headY - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Front arm, with the weapon in hand.
    var elbowFrontX = shX + dir * 6 + p.armFront.reach * dir * 0.4;
    var elbowFrontY = shY + 16;
    var handX = shX + p.armFront.reach * dir;
    var handY = shY + 22 + p.armFront.lift;
    limb(ctx, shX, shY, elbowFrontX, elbowFrontY, 9, f.color);
    limb(ctx, elbowFrontX, elbowFrontY, handX, handY, 8, f.color);
    // Fist.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(handX, handY, 7, 0, Math.PI * 2);
    ctx.fill();

    // Weapon.
    if (f.key === 'kaze') {
      // Katana: a bright blade from the fist, angled with the arm.
      var ang = Math.atan2(handY - elbowFrontY, handX - elbowFrontX);
      var bx = handX + Math.cos(ang) * 46;
      var by = handY + Math.sin(ang) * 46;
      ctx.strokeStyle = '#dfe9ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = '#8fa8d8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(bx, by);
      ctx.stroke();
    } else {
      // Kanabo club: a thick studded bat carried over the shoulder.
      var cx = handX + dir * 34;
      var cy = handY - 26;
      ctx.strokeStyle = '#5a3a1e';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.fillStyle = '#c8c8d8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.arc(cx - dir * 10, cy + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blocking guard: a faint shield arc in front.
    if (f.state === 'block') {
      ctx.strokeStyle = 'rgba(160,220,255,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x + dir * (f.width / 2 + 8), f.y - f.height * 0.5, 34, -1.1, 1.1);
      ctx.stroke();
    }

    ctx.restore();
  }

  window.RenderFighters = { drawFighter: drawFighter, poseFor: poseFor };
})();

(function () {
  'use strict';

  var W = 1280;
  var H = 720;

  // Projectiles: Kaze's crescent slash, Goro's ground shockwave.
  function drawProjectile(ctx, pr, t) {
    ctx.save();
    if (pr.kind === 'slash') {
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.dir * 0.4 + Math.sin(t * 0.2) * 0.1);
      var grad = ctx.createLinearGradient(-34, 0, 34, 0);
      grad.addColorStop(0, 'rgba(122,215,255,0)');
      grad.addColorStop(0.5, 'rgba(122,215,255,0.95)');
      grad.addColorStop(1, 'rgba(255,255,255,0.9)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-34, -14);
      ctx.quadraticCurveTo(0, -30, 34, -6);
      ctx.quadraticCurveTo(0, -6, -34, 14);
      ctx.closePath();
      ctx.fill();
    } else {
      // Quake: a rolling ring of dust and rock along the floor.
      ctx.translate(pr.x, pr.y);
      ctx.fillStyle = 'rgba(255,150,80,0.85)';
      ctx.beginPath();
      ctx.arc(0, -8, 16 + Math.sin(t * 0.3) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,210,140,0.9)';
      ctx.beginPath();
      ctx.arc(0, -8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,70,30,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Big center text: ROUND 1, FIGHT!, K.O.!, TIME UP, and the winner.
  function drawBanner(ctx, text, sub, color, scale) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(W / 2, 300);
    ctx.scale(scale, scale);
    ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#14141f';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color || '#ffcf3d';
    ctx.fillText(text, 0, 0);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff';
      ctx.strokeText(sub, 0, 66);
      ctx.fillText(sub, 0, 66);
    }
    ctx.restore();
  }

  function drawTitle(ctx, t) {
    window.RenderStage.drawStage(ctx, t, 0, 0);
    // Two fighters idling on the stage, facing each other. They stand at
    // the far edges so the mode buttons and hint lines never cover them.
    var demo1 = { key: 'kaze', x: 185, y: window.FighterGroundY, facing: 1, state: 'idle', stateFrame: 0, hp: 100, meter: 60, roundsWon: 0, width: 46, height: 118, color: '#3fa9f5', dark: '#1c5fa8', trim: '#bfe6ff', walkCycle: 0, flash: 0, attack: null, blocking: false, onGround: true };
    var demo2 = { key: 'goro', x: 1095, y: window.FighterGroundY, facing: -1, state: 'idle', stateFrame: 0, hp: 100, meter: 40, roundsWon: 0, width: 62, height: 128, color: '#ff5a3c', dark: '#a82c17', trim: '#ffd2a8', walkCycle: 0, flash: 0, attack: null, blocking: false, onGround: true };
    window.RenderFighters.drawFighter(ctx, demo1, t);
    window.RenderFighters.drawFighter(ctx, demo2, t);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffcf3d';
    ctx.fillText('NEON RONIN', W / 2, 150);
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('— DOJO CLASH —', W / 2, 208);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#c9c9e8';
    ctx.fillText('KAZE, the Swift Ronin  ·  GORO, the Oni Brawler', W / 2, 252);
    ctx.restore();

    // Mode buttons.
    var pulse = 0.75 + 0.25 * Math.sin(t * 0.08);
    drawButton(ctx, W / 2 - 300, 480, 270, 64, '2P VERSUS', '#3fa9f5', pulse);
    drawButton(ctx, W / 2 + 30, 480, 270, 64, 'VS CPU', '#ff5a3c', pulse);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9a9ac0';
    ctx.fillText('Click a mode, or press 1 for 2P, 2 for CPU  ·  M mutes sound', W / 2, 580);
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', W / 2, 612);
    ctx.fillText('P2: Arrows move · , punch · . kick · / special', W / 2, 640);
    ctx.restore();
  }

  function drawButton(ctx, x, y, w, h, label, color, pulse) {
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#101018';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }

  // The master draw: stage, fighters, projectiles, particles, HUD, banners.
  function drawGame(ctx, game, t) {
    var shakeX = 0, shakeY = 0;
    if (game.shake > 0) {
      shakeX = (Math.random() - 0.5) * game.shake;
      shakeY = (Math.random() - 0.5) * game.shake;
    }
    window.RenderStage.drawStage(ctx, t, shakeX, shakeY);
    ctx.save();
    ctx.translate(shakeX, shakeY);
    for (var i = 0; i < game.projectiles.length; i++) {
      drawProjectile(ctx, game.projectiles[i], t);
    }
    // Draw the farther fighter first so the near one overlaps.
    var first = game.p1.x < game.p2.x ? game.p2 : game.p1;
    var second = first === game.p1 ? game.p2 : game.p1;
    window.RenderFighters.drawFighter(ctx, first, t);
    window.RenderFighters.drawFighter(ctx, second, t);
    drawParticles(ctx, game.particles);
    ctx.restore();
    window.RenderStage.drawHud(ctx, game);
    if (game.banner) {
      drawBanner(ctx, game.banner.text, game.banner.sub, game.banner.color, game.banner.scale || 1);
    }
  }

  window.Render = {
    drawStage: window.RenderStage.drawStage,
    drawHud: window.RenderStage.drawHud,
    drawFighter: window.RenderFighters.drawFighter,
    drawProjectile: drawProjectile,
    drawParticles: drawParticles,
    drawBanner: drawBanner,
    drawTitle: drawTitle,
    drawButton: drawButton,
    drawGame: drawGame,
    W: W,
    H: H
  };
})();
