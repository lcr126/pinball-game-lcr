// The screenshot scenes behind ?shot=start|play|bonus|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (tap a flipper when a falling ball is over it, launch at a
// fixed charge), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
//
// The bonus scene is staged like a skilled player would: the blind autopilot
// never completes STAR on its own, so after a stretch of real play the scene
// drives the real rules through the same events the physics emits (a target
// hit, a ramp hit) to light METEOR and start multiball, then plays the
// multiball forward with the autopilot and keeps the liveliest frame. The
// state is one real play can reach, the balls are real balls moving under the
// real physics, and nothing is drawn that the game did not produce.
import { STEP } from './config.js';
import { createWorld, resetWorld, stepWorld, releasePlunger, snapshotWorld, restoreWorld, spawnBall } from './world.js';
import { applyEvent } from './rules.js';
import { TARGETS } from './table.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const BONUS_PLAY_SECONDS = 12;
const BONUS_MULTIBALL_SECONDS = 10;
const END_LIMIT_SECONDS = 240;

// The autopilot taps the flippers in short pulses (press 0.12 s, then at least
// 0.18 s off): holding a flipper up traps a ball on the inlane guide, while
// a tap lets it roll on and launches it.
let leftPressUntil = 0;
let rightPressUntil = 0;
let leftCooldownUntil = 0;
let rightCooldownUntil = 0;

function flipperWanted(state, side) {
  const pivot = state.flippers[side].pivot;
  for (const ball of state.balls) {
    if (ball.state !== 'play' || ball.vy < -100) continue;
    if (side === 'left') {
      if (ball.y > pivot.y - 130 && ball.y < pivot.y + 30 && ball.x > pivot.x - 30 && ball.x < pivot.x + 140) return true;
    } else if (ball.y > pivot.y - 130 && ball.y < pivot.y + 30 && ball.x > pivot.x - 140 && ball.x < pivot.x + 30) {
      return true;
    }
  }
  return false;
}

/** The autopilot's buttons for this step; `skill` also flips (the end scene's does not). */
function autopilot(state, skill) {
  const input = { leftFlipper: false, rightFlipper: false, launchHeld: false };
  const now = state.time;
  for (const ball of state.balls) {
    if (ball.state === 'plunger') input.launchHeld = true;
  }
  if (!skill) return input;
  for (const side of ['left', 'right']) {
    const key = side === 'left' ? 'leftFlipper' : 'rightFlipper';
    const pressUntil = side === 'left' ? leftPressUntil : rightPressUntil;
    const cooldownUntil = side === 'left' ? leftCooldownUntil : rightCooldownUntil;
    if (now < pressUntil) {
      input[key] = true;
    } else if (now >= cooldownUntil && flipperWanted(state, side)) {
      if (side === 'left') {
        leftPressUntil = now + 0.12;
        leftCooldownUntil = now + 0.3;
      } else {
        rightPressUntil = now + 0.12;
        rightCooldownUntil = now + 0.3;
      }
      input[key] = true;
    }
  }
  return input;
}

function stepWithAutopilot(state, charge, skill, launched) {
  const input = autopilot(state, skill);
  const plungerBall = state.balls.some((b) => b.state === 'plunger');
  if (!plungerBall) {
    launched.chargeTime = 0;
    launched.launched = false;
  } else if (input.launchHeld && !launched.launched) {
    launched.chargeTime += STEP;
    if (launched.chargeTime >= charge) {
      releasePlunger(state, state.time);
      launched.launched = true;
    }
  }
  stepWorld(state, input, null);
}

/**
 * Run the world forward for `seconds` of game time with the autopilot, keeping
 * the best-scoring snapshot in which a ball is actually in play (a drain
 * awards the end-of-ball bonus, so the raw peak is usually the plunger frame
 * just after a ball is lost). `charge` is how long the plunger is held before
 * each release. Returns the snapshot to draw.
 */
function runForward(state, seconds, charge, skill) {
  const steps = Math.floor(seconds / STEP);
  let best = snapshotWorld(state);
  let bestScore = state.rules.score;
  const launched = { chargeTime: 0, launched: false };
  for (let i = 0; i < steps; i += 1) {
    stepWithAutopilot(state, charge, skill, launched);
    const inPlay = state.balls.some((b) => b.state === 'play');
    if (inPlay && state.rules.score > bestScore) {
      bestScore = state.rules.score;
      best = snapshotWorld(state);
    }
    if (state.gameOver) break;
  }
  return best;
}

/**
 * Run the world forward for `seconds` with the autopilot, keeping the frame
 * with the most balls in play (ties broken by score): the liveliest moment of
 * a multiball. Returns the snapshot to draw.
 */
function runMultiball(state, seconds, charge) {
  const steps = Math.floor(seconds / STEP);
  let best = snapshotWorld(state);
  let bestBalls = -1;
  let bestScore = -1;
  const launched = { chargeTime: 0, launched: false };
  for (let i = 0; i < steps; i += 1) {
    stepWithAutopilot(state, charge, true, launched);
    const inPlay = state.balls.filter((b) => b.state === 'play').length;
    if (inPlay > bestBalls || (inPlay === bestBalls && state.rules.score > bestScore)) {
      bestBalls = inPlay;
      bestScore = state.rules.score;
      best = snapshotWorld(state);
    }
    if (state.gameOver) break;
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play, bonus or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'bonus' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, { leftFlipper: false, rightFlipper: false, launchHeld: false }, null);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // No flipping: every ball drains and the game ends. Keep the final state,
    // not the best-scoring frame, so the shot is the game-over screen itself.
    const launched = { chargeTime: 0, launched: false };
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps && !world.gameOver; i += 1) {
      stepWithAutopilot(world, 1.1, false, launched);
    }
    return { screen: world.gameOver ? SCREEN_OVER : SCREEN_PLAY, best: world.rules.score };
  }
  if (name === 'bonus') {
    // Real play first: launch at full charge and let the autopilot play.
    runForward(world, BONUS_PLAY_SECONDS, 1.0, true);
    // Then a skilled sequence through the real rules: complete STAR (each
    // target hit is the event the physics emits for a real hit), which lights
    // METEOR, and hit a ramp to start multiball.
    const noop = () => {};
    for (let i = 0; i < TARGETS.length; i += 1) {
      if (!TARGETS[i].lit) {
        applyEvent(world.rules, { type: 'target', index: i }, world.time, () => spawnBall(world), noop);
      }
    }
    applyEvent(world.rules, { type: 'ramp' }, world.time, () => spawnBall(world), noop);
    const snap = runMultiball(world, BONUS_MULTIBALL_SECONDS, 1.0);
    restoreWorld(world, snap);
    return { screen: SCREEN_PLAY, best: world.rules.score };
  }
  const snap = runForward(world, PLAY_SECONDS, 1.0, true);
  restoreWorld(world, snap);
  return { screen: SCREEN_PLAY, best: world.rules.score };
}

export { createWorld };
