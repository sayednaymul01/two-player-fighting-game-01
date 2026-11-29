// input.js — keyboard and mouse state for both fighters.
// One shared keyboard: P1 plays on the left hand (A/D/W/S + F/G/H),
// P2 plays on the right hand (arrows + comma/period/slash).
// Keys are tracked by their `code` so layouts do not matter.

(function () {
  'use strict';

  var held = Object.create(null);   // code -> true while the key is down
  var pressed = Object.create(null); // code -> true only on the frame it went down
  var clicks = [];                   // {x, y} in canvas pixels, consumed by the game

  function norm(code) {
    return code;
  }

  window.addEventListener('keydown', function (e) {
    var code = norm(e.code);
    if (!held[code]) pressed[code] = true;
    held[code] = true;
    // Keep the page from scrolling on arrows / space while fighting.
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' ||
        code === 'ArrowRight' || code === 'Space') {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', function (e) {
    held[e.code] = false;
  });

  window.addEventListener('blur', function () {
    held = Object.create(null);
    pressed = Object.create(null);
  });

  var canvas = null;

  function bindCanvas(c) {
    canvas = c;
    c.addEventListener('mousedown', function (e) {
      var rect = c.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (c.width / rect.width);
      var y = (e.clientY - rect.top) * (c.height / rect.height);
      clicks.push({ x: x, y: y });
    });
  }

  // Per-player key maps. `left`/`right` move, `jump`, `block`,
  // `punch`, `kick`, `special` are the attack buttons.
  var P1_KEYS = {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH'
  };

  var P2_KEYS = {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    punch: 'Comma', kick: 'Period', special: 'Slash'
  };

  // Read the current state of one player's keys into a small object.
  // `tap` is true only on the frame the button first went down.
  function readPlayer(keys) {
    var left = !!held[keys.left];
    var right = !!held[keys.right];
    return {
      move: (right ? 1 : 0) - (left ? 1 : 0),
      jump: !!pressed[keys.jump],
      jumpHeld: !!held[keys.jump],
      block: !!held[keys.block],
      punch: !!pressed[keys.punch],
      kick: !!pressed[keys.kick],
      special: !!pressed[keys.special]
    };
  }

  function endFrame() {
    pressed = Object.create(null);
    clicks.length = 0;
  }

  function anyKey() {
    for (var k in pressed) return true;
    return false;
  }

  function tap(code) {
    return !!pressed[code];
  }

  function heldKey(code) {
    return !!held[code];
  }

  window.Input = {
    bindCanvas: bindCanvas,
    readPlayer: readPlayer,
    endFrame: endFrame,
    anyKey: anyKey,
    tap: tap,
    heldKey: heldKey,
    clicks: clicks,
    P1_KEYS: P1_KEYS,
    P2_KEYS: P2_KEYS
  };
})();
