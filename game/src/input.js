// Input: keyboard, mouse and touch. Flippers are held buttons; the plunger
// charges while held and launches on release. Edge actions (confirm, pause,
// restart, mute) go out as callbacks so the main loop can answer them per
// screen.
import { KEYS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas, hooks) {
  const held = {
    leftFlipper: false,
    rightFlipper: false,
    launchHeld: false,
  };
  let actions = 0;

  function isKey(list, code) {
    return list.includes(code);
  }

  function pressLaunch() {
    held.launchHeld = true;
  }

  function releaseLaunch() {
    if (held.launchHeld) {
      held.launchHeld = false;
      if (hooks.onLaunchRelease) hooks.onLaunchRelease();
    }
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (isKey(KEYS.leftFlipper, code)) {
      held.leftFlipper = true;
      if (hooks.onFlipper) hooks.onFlipper();
      event.preventDefault();
    } else if (isKey(KEYS.rightFlipper, code)) {
      held.rightFlipper = true;
      if (hooks.onFlipper) hooks.onFlipper();
      event.preventDefault();
    } else if (isKey(KEYS.launch, code)) {
      pressLaunch();
      event.preventDefault();
    } else if (isKey(KEYS.pause, code)) {
      actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (isKey(KEYS.restart, code)) {
      actions |= ACTION_RESTART;
    } else if (isKey(KEYS.mute, code)) {
      actions |= ACTION_MUTE;
    } else if (isKey(KEYS.confirm, code) && code !== 'Space') {
      actions |= ACTION_CONFIRM;
    }
  }

  function onKeyUp(event) {
    const code = event.code;
    if (isKey(KEYS.leftFlipper, code)) held.leftFlipper = false;
    else if (isKey(KEYS.rightFlipper, code)) held.rightFlipper = false;
    else if (isKey(KEYS.launch, code)) releaseLaunch();
  }

  function pointerSide(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    // The plunger lane is the right 8% of the table, below the divider.
    if (x > 0.92 && y > 0.75) return 'plunger';
    return x < 0.5 ? 'left' : 'right';
  }

  function onPointerDown(event) {
    const side = pointerSide(event);
    if (side === 'plunger') {
      pressLaunch();
    } else if (side === 'left') {
      held.leftFlipper = true;
      if (hooks.onFlipper) hooks.onFlipper();
    } else {
      held.rightFlipper = true;
      if (hooks.onFlipper) hooks.onFlipper();
    }
    if (hooks.onPointerDown) hooks.onPointerDown();
    event.preventDefault();
  }

  function onPointerUp(event) {
    const side = pointerSide(event);
    if (side === 'plunger' || held.launchHeld) releaseLaunch();
    held.leftFlipper = false;
    held.rightFlipper = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  window.addEventListener('touchend', onPointerUp);

  return {
    held,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
