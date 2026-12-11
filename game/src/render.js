// Canvas rendering: the starfield table, neon rails, bumpers, targets, ramps,
// flippers, the comet ball with its trail, side panels, HUD and the screens.
// The table is logical 620 by 800; it is scaled to the canvas and centred,
// with score and rules panels filling the space on either side.
import { TABLE, PLUNGER, FLIPPER } from './config.js';
import { WALLS, BUMPERS, TARGETS, LANES, SPINNER, RAMPS } from './table.js';
import { flipperTip } from './physics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#e8ecff';
const DIM = '#8b93c9';
const CYAN = '#37e6ff';
const YELLOW = '#ffd23d';
const MAGENTA = '#ff5df2';
const ORANGE = '#ff9a3d';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(angle) * rad;
    const py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCapsule(ctx, x1, y1, x2, y2, radius, fill, glow) {
  ctx.save();
  ctx.strokeStyle = fill;
  ctx.lineWidth = radius * 2;
  ctx.lineCap = 'round';
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function layout() {
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / TABLE.width, ch / TABLE.height);
    const ox = (cw - TABLE.width * scale) / 2;
    const oy = (ch - TABLE.height * scale) / 2;
    return { scale, ox, oy };
  }

  function drawBackground(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#070818');
    grad.addColorStop(1, '#0a0d24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawStars(stars, time) {
    ctx.save();
    for (const star of stars) {
      const alpha = 0.35 + 0.3 * Math.sin(time * 1.5 + star.twinkle);
      ctx.globalAlpha = Math.max(0.1, alpha);
      ctx.fillStyle = '#cdd6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSidePanels(rules, best, muted, screen) {
    const { scale, ox } = layout();
    const tableLeft = ox;
    const tableRight = ox + TABLE.width * scale;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    // Left panel: title and score.
    if (tableLeft > 150) {
      const x = 28;
      let y = 36;
      ctx.fillStyle = MAGENTA;
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.fillText('COMET', x, y);
      ctx.fillStyle = CYAN;
      ctx.fillText('TAIL', x, y + 48);
      ctx.fillStyle = INK;
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText('PINBALL', x, y + 100);
      y += 168;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText('SCORE', x, y);
      ctx.fillStyle = INK;
      ctx.font = '900 40px system-ui, sans-serif';
      ctx.fillText(String(rules.score).padStart(6, '0'), x, y + 22);
      y += 92;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText('BEST', x, y);
      ctx.fillStyle = INK;
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(String(Math.max(best, rules.score)).padStart(6, '0'), x, y + 22);
      y += 70;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText('BALLS', x, y + 6);
      for (let i = 0; i < Math.max(0, rules.ballsLeft); i += 1) {
        ctx.fillStyle = YELLOW;
        ctx.beginPath();
        ctx.arc(x + 74 + i * 30, y + 16, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      y += 56;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText('MULTIPLIER', x, y + 6);
      ctx.fillStyle = rules.multiplier > 1 ? MAGENTA : INK;
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText(`×${rules.multiplier}`, x + 130, y);
      y += 64;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText('STAR', x, y + 8);
      TARGETS.forEach((t, i) => {
        ctx.fillStyle = t.lit ? YELLOW : '#2a2f66';
        ctx.font = '900 24px system-ui, sans-serif';
        ctx.fillText(t.letter, x + 62 + i * 28, y);
      });
      y += 52;
      ctx.fillStyle = rules.meteorLit ? MAGENTA : DIM;
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText(rules.meteorLit ? '★ METEOR LIT — hit a ramp!' : '○ METEOR: complete STAR', x, y);
      y += 44;
      ctx.fillStyle = DIM;
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText(muted ? 'Sound: off (M)' : 'Sound: on (M)', x, y);
    }
    // Right panel: how to play and the scoring table.
    if (canvas.width - tableRight > 150) {
      const x = tableRight + 28;
      let y = 36;
      ctx.fillStyle = INK;
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText('HOW TO PLAY', x, y);
      y += 38;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      const lines = [
        'Z / ←  left flipper',
        '/  / →  right flipper',
        'Hold SPACE  charge launch',
        'P  pause    R  restart',
        'Click halves = flippers',
      ];
      for (const line of lines) {
        ctx.fillText(line, x, y);
        y += 26;
      }
      y += 18;
      ctx.fillStyle = INK;
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText('SCORING', x, y);
      y += 38;
      ctx.fillStyle = DIM;
      ctx.font = '600 15px system-ui, sans-serif';
      const scores = [
        ['Nova bumper', '100'],
        ['Slingshot', '50'],
        ['Star target', '250'],
        ['Comet Loop ramp', '500'],
        ['Meteor Ramp', '500'],
        ['Solar spinner', '25'],
        ['Orbit lane', '150'],
        ['Skill shot', '1,000'],
        ['STAR complete', '2,500'],
        ['Jackpot', '2,500'],
      ];
      for (const [name, value] of scores) {
        ctx.fillText(name, x, y);
        ctx.textAlign = 'right';
        ctx.fillText(value, x + 250, y);
        ctx.textAlign = 'left';
        y += 26;
      }
      y += 14;
      ctx.fillStyle = CYAN;
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText('Complete STAR to light METEOR,', x, y);
      ctx.fillText('then hit a ramp for multiball.', x, y + 20);
      ctx.fillText('Extra ball at 50,000.', x, y + 40);
    }
    ctx.restore();
  }

  function drawTable(state, time, screen) {
    const { scale, ox, oy } = layout();
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Playfield.
    const grad = ctx.createLinearGradient(0, 0, 0, TABLE.height);
    grad.addColorStop(0, '#161b45');
    grad.addColorStop(0.55, '#10142f');
    grad.addColorStop(1, '#0c0f28');
    ctx.fillStyle = grad;
    roundRect(ctx, 8, 8, TABLE.width - 16, TABLE.height - 16, 40);
    ctx.fill();
    ctx.strokeStyle = '#2a2f66';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Starfield inside the table.
    drawStars(state.stars, time);

    // The top arch rail.
    ctx.save();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 5;
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(TABLE.archCenterX, TABLE.archCenterY, TABLE.archRadius, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Walls and lane dividers.
    ctx.save();
    ctx.strokeStyle = '#3d4480';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const wall of WALLS) {
      if (wall.kind === 'sling') continue;
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.stroke();
    }
    ctx.restore();

    // Slingshots.
    for (const side of ['left', 'right']) {
      const s = side === 'left'
        ? [[95, 535], [185, 585], [95, 645]]
        : [[525, 535], [435, 585], [525, 645]];
      ctx.save();
      ctx.fillStyle = '#232a5e';
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 3;
      ctx.shadowColor = ORANGE;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(s[0][0], s[0][1]);
      ctx.lineTo(s[1][0], s[1][1]);
      ctx.lineTo(s[2][0], s[2][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Rollover lane lights.
    for (let i = 0; i < LANES.length; i += 1) {
      const lane = LANES[i];
      const cx = (lane.x1 + lane.x2) / 2;
      const lit = lane.lit || (state.rules.skillArmed && state.rules.skillLane === i);
      ctx.save();
      ctx.fillStyle = lit ? YELLOW : '#2a2f66';
      ctx.shadowColor = lit ? YELLOW : 'transparent';
      ctx.shadowBlur = lit ? 12 : 0;
      ctx.beginPath();
      ctx.arc(cx, 78, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Ramps: elevated rails.
    for (const ramp of RAMPS) {
      ctx.save();
      ctx.strokeStyle = MAGENTA;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.55;
      ctx.shadowColor = MAGENTA;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ramp.path.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffd7fb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ramp.path.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      // Entrance marker.
      ctx.fillStyle = MAGENTA;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ramp.name.toUpperCase(), ramp.entrance.x, ramp.entrance.y - 34);
      ctx.restore();
    }

    // Bumpers.
    for (const bumper of BUMPERS) {
      ctx.save();
      const glow = bumper.flash > 0;
      ctx.fillStyle = glow ? '#fff3c4' : '#3a1f0e';
      ctx.strokeStyle = glow ? '#ffffff' : ORANGE;
      ctx.lineWidth = 5;
      ctx.shadowColor = ORANGE;
      ctx.shadowBlur = glow ? 26 : 12;
      ctx.beginPath();
      ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = glow ? '#ff9a3d' : '#ffd23d';
      ctx.beginPath();
      ctx.arc(bumper.x, bumper.y, bumper.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Star targets.
    for (const target of TARGETS) {
      ctx.save();
      const lit = target.lit || target.flash > 0;
      ctx.fillStyle = lit ? YELLOW : '#3d2a7a';
      ctx.strokeStyle = lit ? '#ffffff' : '#b388ff';
      ctx.lineWidth = 2;
      ctx.shadowColor = lit ? YELLOW : 'transparent';
      ctx.shadowBlur = lit ? 16 : 0;
      roundRect(ctx, target.x - target.w / 2, target.y - target.h / 2, target.w, target.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lit ? '#241a00' : '#d9c8ff';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(target.letter, target.x, target.y + 1);
      ctx.restore();
    }

    // Spinner.
    ctx.save();
    ctx.translate(SPINNER.x, SPINNER.y);
    ctx.rotate(SPINNER.angle);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -SPINNER.length / 2);
    ctx.lineTo(0, SPINNER.length / 2);
    ctx.stroke();
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Plunger gauge.
    const plungerBall = state.balls.find((b) => b.state === 'plunger');
    ctx.save();
    ctx.fillStyle = '#1c2150';
    roundRect(ctx, PLUNGER.laneLeft - 14, 620, 12, 130, 6);
    ctx.fill();
    if (plungerBall && plungerBall.power > 0) {
      const h = 130 * plungerBall.power;
      ctx.fillStyle = plungerBall.power > 0.85 ? '#ff5d5d' : YELLOW;
      roundRect(ctx, PLUNGER.laneLeft - 14, 620 + 130 - h, 12, h, 6);
      ctx.fill();
    }
    ctx.fillStyle = DIM;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAUNCH', PLUNGER.laneLeft + 15, 612);
    ctx.restore();

    // Flippers.
    for (const side of ['left', 'right']) {
      const flipper = state.flippers[side];
      const tip = flipperTip(flipper);
      drawCapsule(ctx, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y, FLIPPER.radius, YELLOW, YELLOW);
      ctx.save();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(flipper.pivot.x, flipper.pivot.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Balls with comet trails.
    for (const ball of state.balls) {
      if (ball.state === 'drained') continue;
      ctx.save();
      for (let i = ball.trail.length - 1; i >= 0; i -= 1) {
        const point = ball.trail[i];
        const alpha = (1 - i / ball.trail.length) * 0.35;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = CYAN;
        ctx.beginPath();
        ctx.arc(point.x, point.y, ball.r * (1 - i / ball.trail.length) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = CYAN;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bff6ff';
      ctx.beginPath();
      ctx.arc(ball.x - 2, ball.y - 2, ball.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Message flash (only during play: the overlays have their own text).
    if (screen === SCREEN_PLAY && state.rules.message && time < state.rules.messageUntil) {
      ctx.save();
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = MAGENTA;
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(state.rules.message, TABLE.width / 2, 470);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawOverlay(title, lines, hint, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    ctx.shadowColor = MAGENTA;
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText(title, cx, cy - 120);
    ctx.shadowBlur = 0;
    ctx.fillStyle = INK;
    ctx.font = '600 22px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, cx, cy - 52 + i * 34));
    const pulse = 0.65 + 0.35 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = YELLOW;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(hint, cx, cy + 84);
    ctx.restore();
  }

  return {
    draw(state, screen, best, time) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBackground(time);
      drawSidePanels(state.rules, best, state.muted, screen);
      drawTable(state, time, screen);
      if (screen === SCREEN_TITLE) {
        drawOverlay('COMET TAIL', ['A pinball game among the stars.', 'Flippers, Nova bumpers, STAR targets,', 'two ramps, multiball and a score to chase.'], 'Press SPACE or click to launch', time);
      } else if (screen === SCREEN_PAUSED) {
        drawOverlay('PAUSED', ['Take a breath. The comet waits.'], 'Press P to keep playing', time);
      } else if (screen === SCREEN_OVER) {
        drawOverlay('GAME OVER', [`Final score: ${state.rules.score.toLocaleString('en-US')}`, `Best: ${Math.max(best, state.rules.score).toLocaleString('en-US')}`], 'Press SPACE to play again', time);
      }
    },
  };
}
