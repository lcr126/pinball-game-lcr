// The table's geometry and features: walls, bumpers, star targets, slingshots,
// rollover lanes, spinner and the two ramps. Everything here is data the physics
// and the renderer share; nothing here moves except the flippers and spinner.
import { TABLE, PLUNGER } from './config.js';

// A wall is a segment the ball bounces off. `kick` adds an outward impulse
// (slingshots); `kind` names the feature for scoring and sound.
export const WALLS = [
  // Side walls.
  { x1: TABLE.wallLeft, y1: 200, x2: TABLE.wallLeft, y2: 780, kind: 'wall' },
  { x1: TABLE.wallRight, y1: 200, x2: TABLE.wallRight, y2: 780, kind: 'wall' },
  // Shooter-lane divider and floor.
  { x1: PLUNGER.dividerX, y1: PLUNGER.dividerTopY, x2: PLUNGER.dividerX, y2: PLUNGER.dividerBottomY, kind: 'wall' },
  { x1: PLUNGER.laneLeft, y1: PLUNGER.floorY, x2: PLUNGER.laneRight, y2: PLUNGER.floorY, kind: 'wall' },
  // Rollover-lane dividers hanging from the top.
  { x1: 220, y1: 55, x2: 220, y2: 112, kind: 'lane' },
  { x1: 270, y1: 55, x2: 270, y2: 112, kind: 'lane' },
  { x1: 320, y1: 55, x2: 320, y2: 112, kind: 'lane' },
  { x1: 370, y1: 55, x2: 370, y2: 112, kind: 'lane' },
  // Slingshot faces (the kick face is the long upper edge).
  { x1: 95, y1: 535, x2: 185, y2: 585, kind: 'sling', id: 'left' },
  { x1: 185, y1: 585, x2: 95, y2: 645, kind: 'sling', id: 'left' },
  { x1: 95, y1: 535, x2: 95, y2: 645, kind: 'sling', id: 'left' },
  { x1: 525, y1: 535, x2: 435, y2: 585, kind: 'sling', id: 'right' },
  { x1: 435, y1: 585, x2: 525, y2: 645, kind: 'sling', id: 'right' },
  { x1: 525, y1: 535, x2: 525, y2: 645, kind: 'sling', id: 'right' },
  // Inlane guides: funnel a falling ball onto the flippers instead of letting
  // it slip through the gap between the slingshot and the flipper pivot. Each
  // guide is collinear with its flipper's top edge at rest, so a ball rolls
  // smoothly from the guide onto the flipper with nowhere to wedge.
  { x1: 95, y1: 617, x2: 206, y2: 681, kind: 'wall' },
  { x1: 525, y1: 617, x2: 414, y2: 681, kind: 'wall' },
];

// Pop bumpers: circles that kick the ball away and light up.
export const BUMPERS = [
  { x: 185, y: 230, r: 30, name: 'Nova 1', flash: 0 },
  { x: 310, y: 185, r: 30, name: 'Nova 2', flash: 0 },
  { x: 435, y: 230, r: 30, name: 'Nova 3', flash: 0 },
];

// Star targets: five stand-ups spelling S T A R (plus a bonus fifth star).
// A hit lights one; all five lit completes STAR.
export const TARGETS = [
  { x: 170, y: 330, w: 24, h: 32, letter: 'S', lit: false, flash: 0 },
  { x: 220, y: 330, w: 24, h: 32, letter: 'T', lit: false, flash: 0 },
  { x: 270, y: 330, w: 24, h: 32, letter: 'A', lit: false, flash: 0 },
  { x: 320, y: 330, w: 24, h: 32, letter: 'R', lit: false, flash: 0 },
  { x: 370, y: 330, w: 24, h: 32, letter: '★', lit: false, flash: 0 },
];

// Rollover lanes at the top: the ball lights one by falling through it.
export const LANES = [
  { x1: 220, x2: 270, y: 95, lit: false },
  { x1: 270, x2: 320, y: 95, lit: false },
  { x1: 320, x2: 370, y: 95, lit: false },
];

// The Solar Spinner: a free-spinning bar the ball whips through.
export const SPINNER = { x: 510, y: 380, length: 36, angle: 0, spin: 0 };

// Ramps: an entrance zone the ball must enter fast, then a ride along a
// raised rail to the release point. While riding, the ball is invulnerable.
export const RAMPS = [
  {
    id: 'loop',
    name: 'Comet Loop',
    entrance: { x: 120, y: 165, r: 28 },
    minSpeed: 380,
    path: [
      [120, 165], [70, 110], [150, 35], [310, 12], [470, 35], [550, 110], [520, 200],
    ],
    release: { x: 515, y: 210, vx: 120, vy: 300 },
    rideSpeed: 900,
  },
  {
    id: 'meteor',
    name: 'Meteor Ramp',
    entrance: { x: 495, y: 300, r: 28 },
    minSpeed: 380,
    path: [
      [495, 300], [540, 420], [520, 560], [430, 650],
    ],
    release: { x: 380, y: 650, vx: -280, vy: 100 },
    rideSpeed: 850,
  },
];

// The starfield behind the table, seeded so it never changes.
export function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random.range(0, TABLE.width),
      y: random.range(0, TABLE.height),
      r: random.range(0.6, 1.8),
      twinkle: random.range(0, Math.PI * 2),
    });
  }
  return stars;
}
