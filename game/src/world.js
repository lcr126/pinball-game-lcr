// The world: one game state and the step that advances it. Physics moves the
// balls and emits events; the rules score them; this file owns the ball count,
// the bonus tally, multiball spawning and the game-over transition.
import { STEP, PLUNGER, GAME } from './config.js';
import { createRandom } from './random.js';
import { makeStars, TARGETS, LANES, BUMPERS, SPINNER } from './table.js';
import { createFlippers, createBall, stepPhysics, launchBall } from './physics.js';
import { createRules, applyEvent, ballBonus, resetBall, checkExtraBall, cycleSkillLane } from './rules.js';

export function createWorld(random) {
  const state = {
    balls: [createBall()],
    flippers: createFlippers(),
    rules: createRules(),
    stars: makeStars(random),
    muted: false,
    time: 0,
    gameOver: false,
  };
  return state;
}

function resetFeatures() {
  for (const target of TARGETS) {
    target.lit = false;
    target.flash = 0;
  }
  for (const lane of LANES) lane.lit = false;
  for (const bumper of BUMPERS) bumper.flash = 0;
  SPINNER.angle = 0;
  SPINNER.spin = 0;
}

export function resetWorld(state) {
  state.balls = [createBall()];
  state.flippers = createFlippers();
  state.rules = createRules();
  state.time = 0;
  state.gameOver = false;
  resetFeatures();
}

/** Launch one extra ball into play (Meteor multiball). */
export function spawnBall(state) {
  const ball = createBall();
  ball.state = 'play';
  ball.x = PLUNGER.restX;
  ball.y = PLUNGER.restY - 40;
  ball.vx = -120;
  ball.vy = -1350;
  ball.firstDescent = true;
  state.balls.push(ball);
}

function endBall(state, now) {
  const alive = state.balls.some((ball) => ball.state !== 'drained');
  if (alive) return;
  const bonus = ballBonus(state.rules);
  if (bonus > 0) {
    state.rules.score += bonus;
    state.rules.message = `BONUS +${bonus.toLocaleString('en-US')}`;
    state.rules.messageUntil = now + 2.5;
  }
  state.rules.ballsLeft -= 1;
  state.balls = state.balls.filter((ball) => ball.state !== 'drained');
  if (state.rules.ballsLeft > 0) {
    resetBall(state.rules);
    state.balls = [createBall()];
    state.rules.skillArmed = false;
  } else {
    state.gameOver = true;
  }
}

/** Release the plunger ball; arms the skill shot and the ball save. */
export function releasePlunger(state, now) {
  const ball = state.balls.find((b) => b.state === 'plunger');
  if (!ball) return false;
  state.rules.ballSaveUntil = launchBall(ball, now, GAME.ballSaveSeconds);
  state.rules.skillArmed = true;
  return true;
}

/**
 * Advance the world one fixed step. `input` holds the held buttons; `audio`
 * may be null (shot staging runs silent). Returns true when the game ended.
 */
export function stepWorld(state, input, audio) {
  const now = state.time;
  state.time += STEP;
  const rules = state.rules;
  const plungerBall = state.balls.find((b) => b.state === 'plunger');
  if (plungerBall) cycleSkillLane(rules, now);
  const events = stepPhysics(state, input, STEP, now);
  for (const event of events) {
    const sound = applyEvent(
      rules,
      event,
      now,
      () => spawnBall(state),
      () => endBall(state, now),
    );
    if (sound && audio) audio.play(sound);
    if (event.type === 'flipper' && audio) audio.play('flipper');
  }
  if (checkExtraBall(rules, now) && audio) audio.play('star');
  return state.gameOver;
}

/** A plain-data snapshot of everything that changes during play. */
export function snapshotWorld(state) {
  return structuredClone({
    balls: state.balls,
    flippers: state.flippers,
    rules: state.rules,
    targets: TARGETS,
    lanes: LANES,
    bumpers: BUMPERS,
    spinner: SPINNER,
    time: state.time,
    gameOver: state.gameOver,
  });
}

export function restoreWorld(state, snap) {
  const copy = structuredClone(snap);
  state.balls = copy.balls;
  state.flippers = copy.flippers;
  state.rules = copy.rules;
  state.time = copy.time;
  state.gameOver = copy.gameOver;
  copy.targets.forEach((t, i) => Object.assign(TARGETS[i], t));
  copy.lanes.forEach((l, i) => Object.assign(LANES[i], l));
  copy.bumpers.forEach((b, i) => Object.assign(BUMPERS[i], b));
  Object.assign(SPINNER, copy.spinner);
}
