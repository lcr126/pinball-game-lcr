// Scoring rules and game state: points, the STAR targets, the rollover lanes,
// the multiplier, Meteor multiball, the skill shot, ball save and extra ball.
// Physics emits events; this file turns them into points and messages.
import { SCORING, GAME } from './config.js';
import { TARGETS, LANES } from './table.js';

export function createRules() {
  return {
    score: 0,
    best: 0,
    ballsLeft: GAME.ballsPerGame,
    multiplier: 1,
    meteorLit: false,
    multiball: false,
    extraBallGiven: false,
    skillLane: 0,
    skillArmed: false,
    ballSaveUntil: 0,
    ballSaveUsed: false,
    rampHits: 0,
    targetHits: 0,
    message: '',
    messageUntil: 0,
  };
}

function say(rules, text, now, seconds = 2.2) {
  rules.message = text;
  rules.messageUntil = now + seconds;
}

function addPoints(rules, base, now) {
  const points = base * rules.multiplier;
  rules.score += points;
  return points;
}

/** The lit skill-shot lane cycles while a ball sits in the plunger. */
export function cycleSkillLane(rules, now) {
  const lane = Math.floor(now * 2) % LANES.length;
  if (lane !== rules.skillLane) rules.skillLane = lane;
}

/**
 * Score one physics event. Returns the sound to play, or null. `spawnBall`
 * is called when multiball starts; `endBall` when a ball is lost for good.
 */
export function applyEvent(rules, event, now, spawnBall, endBall) {
  switch (event.type) {
    case 'bumper': {
      addPoints(rules, SCORING.bumper, now);
      return 'bumper';
    }
    case 'sling': {
      addPoints(rules, SCORING.slingshot, now);
      return 'sling';
    }
    case 'target': {
      const target = TARGETS[event.index];
      if (!target.lit) {
        target.lit = true;
        target.flash = 1;
        rules.targetHits += 1;
        addPoints(rules, SCORING.target, now);
        if (TARGETS.every((t) => t.lit)) {
          addPoints(rules, SCORING.starComplete, now);
          rules.multiplier = Math.min(GAME.maxMultiplier, rules.multiplier + 1);
          rules.meteorLit = true;
          for (const t of TARGETS) t.lit = false;
          say(rules, 'STAR COMPLETE! Multiplier up — METEOR lit: hit a ramp!', now, 3);
          return 'star';
        }
        return 'target';
      }
      return 'target';
    }
    case 'lane': {
      const lane = LANES[event.index];
      if (event.firstDescent && rules.skillArmed && event.index === rules.skillLane) {
        addPoints(rules, SCORING.skillShot, now);
        say(rules, 'SKILL SHOT! +1,000', now, 3);
        rules.skillArmed = false;
        return 'skill';
      }
      if (!lane.lit) {
        lane.lit = true;
        addPoints(rules, SCORING.rollover, now);
        if (LANES.every((l) => l.lit)) {
          addPoints(rules, SCORING.rolloverComplete, now);
          rules.multiplier = Math.min(GAME.maxMultiplier, rules.multiplier + 1);
          for (const l of LANES) l.lit = false;
          say(rules, 'ORBIT COMPLETE! Multiplier up!', now, 3);
          return 'orbit';
        }
        return 'lane';
      }
      return null;
    }
    case 'spinner': {
      addPoints(rules, SCORING.spinner, now);
      return 'spinner';
    }
    case 'ramp': {
      rules.rampHits += 1;
      if (rules.multiball) {
        addPoints(rules, SCORING.jackpot, now);
        say(rules, 'JACKPOT! +2,500', now, 3);
        return 'jackpot';
      }
      addPoints(rules, SCORING.ramp, now);
      if (rules.meteorLit) {
        rules.meteorLit = false;
        rules.multiball = true;
        say(rules, 'METEOR SHOWER! Multiball!', now, 3);
        spawnBall();
        return 'multiball';
      }
      return 'ramp';
    }
    case 'drain': {
      const ball = event.ball;
      if (ball.state === 'drained') return null;
      ball.state = 'drained';
      if (now < rules.ballSaveUntil && !rules.ballSaveUsed) {
        rules.ballSaveUsed = true;
        ball.state = 'plunger';
        ball.x = 575;
        ball.y = 746;
        ball.vx = 0;
        ball.vy = 0;
        ball.trail = [];
        say(rules, 'BALL SAVED!', now, 2.5);
        return 'save';
      }
      endBall();
      return 'drain';
    }
    default:
      return null;
  }
}

/** End-of-ball bonus, tallied when a ball is lost for good. */
export function ballBonus(rules) {
  return (rules.rampHits * SCORING.ramp + rules.targetHits * SCORING.target) * rules.multiplier;
}

/** Reset the per-ball lights and counters for a new ball. */
export function resetBall(rules) {
  rules.rampHits = 0;
  rules.targetHits = 0;
  rules.multiball = false;
  rules.ballSaveUsed = false;
  for (const t of TARGETS) t.lit = false;
  for (const l of LANES) l.lit = false;
}

/** Extra ball check after any score change. */
export function checkExtraBall(rules, now) {
  if (!rules.extraBallGiven && rules.score >= SCORING.extraBallAt) {
    rules.extraBallGiven = true;
    rules.ballsLeft += 1;
    say(rules, 'EXTRA BALL!', now, 3);
    return true;
  }
  return false;
}
