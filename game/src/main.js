// EMBERFIST — main.js: boot the game, one job only.
// Wires the canvas, the input and the frame loop. No game logic here.

import { Game } from './game.js';
import { bindInput, endFrame } from './input.js';
import { unlockAudio } from './audio.js';
import { VIEW_W, VIEW_H } from './config.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

bindInput(canvas);
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

const game = new Game(canvas);

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  // Fixed 60 Hz steps: the fight is tuned in frames, so accumulate real time.
  frame.acc = (frame.acc || 0) + dt;
  let steps = 0;
  while (frame.acc >= 1000 / 60 && steps < 4) {
    game.update();
    frame.acc -= 1000 / 60;
    steps++;
  }
  if (steps === 4) frame.acc = 0;
  game.draw();
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose the live game for debugging and for the screenshot harness.
window.EMBERFIST = game;
