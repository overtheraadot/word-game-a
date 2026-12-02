// Keyboard and pointer input. One-shot presses (start, submit, hint, pause) are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost or counted
// twice. Pointer taps are queued as logical 1280x720 coordinates for the main loop to hit-test.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_BACKSPACE = 8;
export const ACTION_HINT = 16;
export const ACTION_CLEAR = 32;

const CONFIRM = new Set(['Space']);
const SUBMIT = new Set(['Enter', 'NumpadEnter']);
const PAUSE = new Set(['KeyP']);
const BACKSPACE = new Set(['Backspace']);
const HINT = new Set(['KeyH']);
const CLEAR = new Set(['Escape', 'KeyC']);

export function createInput(target) {
  let actions = 0;
  let clicks = [];

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SUBMIT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SUBMIT;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (BACKSPACE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: clear the queue on blur.
  window.addEventListener('blur', () => {
    actions = 0;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    });
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The pointer taps since the last call, in logical coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
