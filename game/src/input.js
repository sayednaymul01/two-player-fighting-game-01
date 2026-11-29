// Neon Ronin — Dojo Clash: keyboard and mouse input.
// Two players share one keyboard. The game reads `held` for movement and
// blocking and `pressed` (true for exactly one frame) for attacks and jumps,
// so a held key never fires a move twice.
'use strict';

// Key maps: [left, right, jump, block, punch, kick, special]
const KEYS_P1 = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH'];
const KEYS_P2 = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash'];

const Input = {
  held: Object.create(null),
  pressed: Object.create(null),
  clicks: [],
  _queue: [],
};

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash', 'Comma', 'Period'].includes(e.code)) e.preventDefault();
  if (!e.repeat) {
    Input.held[e.code] = true;
    Input._queue.push(e.code);
  }
});

window.addEventListener('keyup', (e) => {
  Input.held[e.code] = false;
});

window.addEventListener('blur', () => {
  Input.held = Object.create(null);
});

document.addEventListener('mousedown', (e) => {
  Input.clicks.push({ x: e.offsetX, y: e.offsetY });
});

/** Call once per frame, before the update: promote queued keys to pressed. */
Input.beginFrame = function () {
  Input.pressed = Object.create(null);
  for (const code of Input._queue) Input.pressed[code] = true;
  Input._queue.length = 0;
};

/** Call once per frame, after the update: clicks are one-frame events too. */
Input.endFrame = function () {
  Input.clicks.length = 0;
};

/** The seven actions of one player, as {left, right, jump, block, punch, kick, special}. */
Input.player = function (map) {
  const held = (i) => !!Input.held[map[i]];
  const hit = (i) => !!Input.pressed[map[i]];
  return {
    left: held(0), right: held(1), jump: hit(2),
    block: held(3), punch: hit(4), kick: hit(5), special: hit(6),
  };
};

/** True when the named code was pressed this frame. */
Input.wasPressed = function (code) {
  return !!Input.pressed[code];
};
