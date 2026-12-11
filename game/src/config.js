// Table and tuning constants for Comet Tail Pinball. The table is a logical
// 620 by 800 portrait playfield; the renderer scales it to the canvas.
export const TABLE = {
  width: 620,
  height: 800,
  wallLeft: 30,
  wallRight: 590,
  // The top arch is a containment circle: above y = 210 the ball must stay
  // inside it, so a launch up the shooter lane curves over the top.
  archCenterX: 310,
  archCenterY: 200,
  archRadius: 280,
  archApplyBelowY: 210,
  drainY: 775,
};

export const BALL = {
  radius: 9,
  gravity: 1500,
  maxSpeed: 1500,
  wallRestitution: 0.35,
  bumperRestitution: 1.05,
  bumperKick: 380,
};

export const FLIPPER = {
  // Length 100 leaves the resting tips 47 px apart, a clear gap wider than
  // the 18 px ball: a slow ball falling dead-centre drains instead of
  // balancing on both tips at once, which the 105 length allowed.
  length: 100,
  radius: 11,
  leftPivot: { x: 200, y: 690 },
  rightPivot: { x: 420, y: 690 },
  // Angles in radians, canvas coords (y down): 0 points right, positive
  // rotates clockwise. Left flipper rests pointing down-right, flips up.
  leftRest: 0.52,
  leftActive: -0.56,
  rightRest: Math.PI - 0.52,
  rightActive: Math.PI + 0.56,
  flipSeconds: 0.055,
  returnSeconds: 0.14,
};

// The plunger lane on the right: divider, floor, ball rest spot.
export const PLUNGER = {
  dividerX: 560,
  dividerTopY: 150,
  // The divider seals the shooter lane all the way to the floor: a ball on
  // the table can never drift into the lane and be re-seated on the plunger
  // mid-play. Only a launch (up the lane) or a weak launch falling back
  // reaches the plunger.
  dividerBottomY: 750,
  laneLeft: 560,
  laneRight: 590,
  floorY: 755,
  restX: 575,
  restY: 746,
  minLaunchSpeed: 520,
  maxLaunchSpeed: 1650,
  chargeSeconds: 1.1,
};

export const SCORING = {
  bumper: 100,
  slingshot: 50,
  target: 250,
  starComplete: 2500,
  ramp: 500,
  jackpot: 2500,
  spinner: 25,
  rollover: 150,
  rolloverComplete: 1000,
  skillShot: 1000,
  extraBallAt: 50000,
};

export const GAME = {
  ballsPerGame: 3,
  ballSaveSeconds: 8,
  maxMultiplier: 5,
};

export const KEYS = {
  leftFlipper: ['KeyZ', 'ArrowLeft', 'KeyA'],
  rightFlipper: ['Slash', 'ArrowRight', 'KeyL'],
  launch: ['Space'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  mute: ['KeyM'],
  confirm: ['Space', 'Enter'],
};

export const BEST_KEY = 'comet-tail-pinball-best';
export const STEP = 1 / 240;
