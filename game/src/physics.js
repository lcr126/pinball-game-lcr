// Ball physics: gravity, segment and circle collisions, the top arch, moving
// flippers, bumpers, targets, slingshots, the spinner, ramp rides and the
// plunger. Steps emit events the rules file scores; this file never scores.
import { BALL, FLIPPER, PLUNGER, TABLE } from './config.js';
import { WALLS, BUMPERS, TARGETS, LANES, SPINNER, RAMPS } from './table.js';

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
}

/** Closest point on segment AB to P, as {x, y, t}. */
function closestOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const len2 = abx * abx + aby * aby;
  let t = len2 === 0 ? 0 : ((px - ax) * abx + (py - ay) * aby) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + abx * t, y: ay + aby * t, t };
}

/** Push a ball out of a segment and reflect its velocity along the normal. */
function collideSegment(ball, wall, restitution, events) {
  const c = closestOnSegment(ball.x, ball.y, wall.x1, wall.y1, wall.x2, wall.y2);
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  let dist = Math.hypot(dx, dy);
  if (dist >= ball.r) return false;
  if (dist < 0.001) {
    // Dead centre on the segment: use the segment's normal.
    const ex = wall.x2 - wall.x1;
    const ey = wall.y2 - wall.y1;
    const len = Math.hypot(ex, ey) || 1;
    dx = -ey / len;
    dy = ex / len;
    dist = 1;
  } else {
    dx /= dist;
    dy /= dist;
  }
  ball.x = c.x + dx * ball.r;
  ball.y = c.y + dy * ball.r;
  const vn = ball.vx * dx + ball.vy * dy;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * dx;
    ball.vy -= (1 + restitution) * vn * dy;
    if (wall.kind === 'sling') {
      ball.vx += dx * 260;
      ball.vy += dy * 260;
      events.push({ type: 'sling', id: wall.id });
    } else if (vn < -120) {
      events.push({ type: 'wall' });
    }
    return true;
  }
  return false;
}

function collideCircle(ball, cx, cy, radius, restitution, kick, events, type, index) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const dist = Math.hypot(dx, dy);
  const min = ball.r + radius;
  if (dist >= min || dist < 0.001) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cx + nx * min;
  ball.y = cy + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    ball.vx += nx * kick;
    ball.vy += ny * kick;
    events.push({ type, index });
    return true;
  }
  return false;
}

/** A flipper is a capsule from its pivot at its current angle. */
export function flipperTip(flipper) {
  return {
    x: flipper.pivot.x + Math.cos(flipper.angle) * FLIPPER.length,
    y: flipper.pivot.y + Math.sin(flipper.angle) * FLIPPER.length,
  };
}

function collideFlipper(ball, flipper, events) {
  const tip = flipperTip(flipper);
  const c = closestOnSegment(ball.x, ball.y, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y);
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  let dist = Math.hypot(dx, dy);
  const min = ball.r + FLIPPER.radius;
  if (dist >= min) return false;
  if (dist < 0.001) {
    dx = 0;
    dy = -1;
    dist = 1;
  } else {
    dx /= dist;
    dy /= dist;
  }
  ball.x = c.x + dx * min;
  ball.y = c.y + dy * min;
  // The contact point's own velocity from the flipper's swing.
  const ox = c.x - flipper.pivot.x;
  const oy = c.y - flipper.pivot.y;
  const cvx = -flipper.omega * oy;
  const cvy = flipper.omega * ox;
  const rvx = ball.vx - cvx;
  const rvy = ball.vy - cvy;
  const vn = rvx * dx + rvy * dy;
  if (vn < 0) {
    const e = 0.25;
    ball.vx = rvx - (1 + e) * vn * dx + cvx;
    ball.vy = rvy - (1 + e) * vn * dy + cvy;
    // A rising flipper adds snap: extra lift near the tip.
    if (flipper.omega * (flipper.side === 'left' ? -1 : 1) < -4) {
      ball.vy -= 90 * c.t;
    }
    if (vn < -150) events.push({ type: 'flipper' });
    return true;
  }
  return false;
}

/** Advance one flipper toward its target angle; returns its angular velocity. */
function stepFlipper(flipper, active, dt) {
  const target = active ? flipper.activeAngle : flipper.restAngle;
  const range = Math.abs(flipper.activeAngle - flipper.restAngle);
  const speed = range / (active ? FLIPPER.flipSeconds : FLIPPER.returnSeconds);
  const prev = flipper.angle;
  const diff = target - flipper.angle;
  const step = speed * dt;
  flipper.angle += Math.max(-step, Math.min(step, diff));
  flipper.omega = (flipper.angle - prev) / dt;
}

export function createFlippers() {
  return {
    left: {
      side: 'left',
      pivot: FLIPPER.leftPivot,
      restAngle: FLIPPER.leftRest,
      activeAngle: FLIPPER.leftActive,
      angle: FLIPPER.leftRest,
      omega: 0,
    },
    right: {
      side: 'right',
      pivot: FLIPPER.rightPivot,
      restAngle: FLIPPER.rightRest,
      activeAngle: FLIPPER.rightActive,
      angle: FLIPPER.rightRest,
      omega: 0,
    },
  };
}

export function createBall() {
  return {
    x: PLUNGER.restX,
    y: PLUNGER.restY,
    vx: 0,
    vy: 0,
    r: BALL.radius,
    state: 'plunger',
    power: 0,
    riding: null,
    trail: [],
    firstDescent: false,
    cooldowns: {},
  };
}

function pointOnPath(path, distance) {
  let remaining = distance;
  for (let i = 0; i < path.length - 1; i += 1) {
    const [x1, y1] = path[i];
    const [x2, y2] = path[i + 1];
    const seg = Math.hypot(x2 - x1, y2 - y1);
    if (remaining <= seg) {
      const t = seg === 0 ? 0 : remaining / seg;
      return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
    }
    remaining -= seg;
  }
  const last = path[path.length - 1];
  return { x: last[0], y: last[1] };
}

function pathLength(path) {
  let total = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    total += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
  }
  return total;
}

function stepBall(ball, flippers, dt, events, now) {
  if (ball.state === 'riding') {
    const ride = ball.riding;
    ride.distance += ride.speed * dt;
    const pos = pointOnPath(ride.ramp.path, ride.distance);
    ball.x = pos.x;
    ball.y = pos.y;
    ball.vx = 0;
    ball.vy = 0;
    if (ride.distance >= ride.length) {
      ball.state = 'play';
      ball.vx = ride.ramp.release.vx;
      ball.vy = ride.ramp.release.vy;
      ball.riding = null;
    }
    return;
  }
  if (ball.state === 'plunger') return;

  ball.vy += BALL.gravity * dt;
  clampSpeed(ball);
  const prevX = ball.x;
  const prevY = ball.y;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // The top arch: a containment circle above y = 210.
  if (ball.y < TABLE.archApplyBelowY) {
    const dx = ball.x - TABLE.archCenterX;
    const dy = ball.y - TABLE.archCenterY;
    const dist = Math.hypot(dx, dy);
    const max = TABLE.archRadius - ball.r;
    if (dist > max && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = TABLE.archCenterX + nx * max;
      ball.y = TABLE.archCenterY + ny * max;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn > 0) {
        ball.vx -= (1 + BALL.wallRestitution) * vn * nx;
        ball.vy -= (1 + BALL.wallRestitution) * vn * ny;
      }
    }
  }

  for (const wall of WALLS) collideSegment(ball, wall, BALL.wallRestitution, events);
  for (let i = 0; i < BUMPERS.length; i += 1) {
    const b = BUMPERS[i];
    if (now - (ball.cooldowns[`bumper${i}`] || 0) > 0.08) {
      if (collideCircle(ball, b.x, b.y, b.r, BALL.bumperRestitution, BALL.bumperKick, events, 'bumper', i)) {
        ball.cooldowns[`bumper${i}`] = now;
        b.flash = 1;
      }
    }
  }
  for (let i = 0; i < TARGETS.length; i += 1) {
    const t = TARGETS[i];
    const cx = Math.max(t.x - t.w / 2, Math.min(ball.x, t.x + t.w / 2));
    const cy = Math.max(t.y - t.h / 2, Math.min(ball.y, t.y + t.h / 2));
    const dx = ball.x - cx;
    const dy = ball.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < ball.r && now - (ball.cooldowns[`target${i}`] || 0) > 0.15) {
      const nx = dist < 0.001 ? 0 : dx / dist;
      const ny = dist < 0.001 ? -1 : dy / dist;
      ball.x = cx + nx * ball.r;
      ball.y = cy + ny * ball.r;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= 1.5 * vn * nx;
        ball.vy -= 1.5 * vn * ny;
      }
      ball.cooldowns[`target${i}`] = now;
      events.push({ type: 'target', index: i });
    }
  }
  collideFlipper(ball, flippers.left, events);
  collideFlipper(ball, flippers.right, events);

  // The spinner: the ball passes through it and whips it around.
  {
    const sx = SPINNER.x;
    const sy = SPINNER.y;
    const half = SPINNER.length / 2;
    const dx = ball.x - sx;
    const dy = ball.y - sy;
    if (Math.abs(dx) < ball.r + 4 && Math.abs(dy) < half + ball.r) {
      const crossed = (prevX < sx && ball.x >= sx) || (prevX > sx && ball.x <= sx);
      if (crossed && now - (ball.cooldowns.spinner || 0) > 0.12) {
        ball.cooldowns.spinner = now;
        SPINNER.spin += Math.min(28, Math.abs(ball.vx) / 40 + 6);
        events.push({ type: 'spinner' });
      }
    }
  }
  SPINNER.angle += SPINNER.spin * dt;
  SPINNER.spin *= Math.exp(-1.6 * dt);

  // Rollover lanes: crossing y = 95 downward inside a lane lights it.
  if (prevY < 95 && ball.y >= 95) {
    for (let i = 0; i < LANES.length; i += 1) {
      if (ball.x >= LANES[i].x1 && ball.x <= LANES[i].x2) {
        events.push({ type: 'lane', index: i, firstDescent: ball.firstDescent });
        ball.firstDescent = false;
        break;
      }
    }
  }
  // The ball turned around below the lanes and fell back without crossing one:
  // the skill-shot window is over once it drops past y = 200 moving down.
  if (ball.firstDescent && ball.vy > 0 && ball.y > 200) ball.firstDescent = false;

  // A ball that falls back into the shooter lane comes to rest on the plunger.
  if (
    ball.state === 'play' &&
    ball.x > PLUNGER.laneLeft &&
    ball.y > PLUNGER.floorY - 30 &&
    Math.abs(ball.vy) < 80
  ) {
    ball.state = 'plunger';
    ball.x = PLUNGER.restX;
    ball.y = PLUNGER.restY;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail = [];
    ball.firstDescent = false;
  }

  // Ramp entrances: only a fast ball moving up rides the rail.
  for (const ramp of RAMPS) {
    const dx = ball.x - ramp.entrance.x;
    const dy = ball.y - ramp.entrance.y;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (dx * dx + dy * dy < ramp.entrance.r * ramp.entrance.r && speed > ramp.minSpeed && ball.vy < -50) {
      ball.state = 'riding';
      ball.riding = {
        ramp,
        distance: 0,
        length: pathLength(ramp.path),
        speed: ramp.rideSpeed,
      };
      events.push({ type: 'ramp', id: ramp.id });
      break;
    }
  }

  // Trail for the comet tail (newest first).
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.pop();

  if (ball.y > TABLE.drainY) events.push({ type: 'drain', ball });
}

/** Step every ball and both flippers one fixed step; returns this step's events. */
export function stepPhysics(state, input, dt, now) {
  const events = [];
  stepFlipper(state.flippers.left, input.leftFlipper, dt);
  stepFlipper(state.flippers.right, input.rightFlipper, dt);
  for (const ball of state.balls) {
    if (ball.state === 'plunger' && input.launchHeld) {
      ball.power = Math.min(1, ball.power + dt / PLUNGER.chargeSeconds);
    }
    stepBall(ball, state.flippers, dt, events, now);
  }
  for (const b of BUMPERS) b.flash = Math.max(0, b.flash - dt * 4);
  for (const t of TARGETS) t.flash = Math.max(0, t.flash - dt * 4);
  return events;
}

/** Release a plunger ball with its charged power. */
export function launchBall(ball, now, ballSaveSeconds) {
  const speed = PLUNGER.minLaunchSpeed + (PLUNGER.maxLaunchSpeed - PLUNGER.minLaunchSpeed) * ball.power;
  ball.vy = -speed;
  ball.vx = 0;
  ball.state = 'play';
  ball.power = 0;
  ball.firstDescent = true;
  return now + ballSaveSeconds;
}
