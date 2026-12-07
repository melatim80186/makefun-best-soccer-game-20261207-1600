// TIDEBREAK CUP — configuration and constants.
// One job: every number, colour, team and label the game uses, in one place.
// The game is an original 5-a-side soccer match at golden hour on a
// harbour-side pitch: the Tidebreak Gulls (teal, the player) against the
// Ember Foxes (orange, the computer).

export const CANVAS_W = 1280;
export const CANVAS_H = 480;

export const MATCH_SECONDS = 120;
export const GOAL_BANNER_SECONDS = 2.6;
export const PASS_GUARD_SECONDS = 0.45;
export const RESTART_FREEZE_SECONDS = 0.9;

// Vertical bands of the fixed 1280x480 canvas. The sky holds the harbour
// silhouettes, the stands hold the crowd dots, the pitch holds the game,
// and the two text lines at the bottom never share a y position.
export const SKY = { top: 0, bottom: 54 };
export const STANDS = { top: 56, bottom: 94 };
export const PITCH = { left: 36, right: 1244, top: 98, bottom: 438 };
export const BOARD_LINE_Y = 452;
export const HINT_LINE_Y = 471;

export const GOAL_MOUTH_HALF = 48;
export const GOAL_DEPTH = 16;
export const BALL_RADIUS = 7;
export const PLAYER_RADIUS = 13;

export const TEAMS = {
  gulls: {
    key: 'gulls',
    name: 'Tidebreak Gulls',
    short: 'GULLS',
    shirt: '#0f8f8a',
    shirtDark: '#0a6a66',
    shorts: '#083f3d',
    trim: '#ffe9a8',
    attackDir: 1,
  },
  foxes: {
    key: 'foxes',
    name: 'Ember Foxes',
    short: 'FOXES',
    shirt: '#e8722a',
    shirtDark: '#b34d12',
    shorts: '#5c2a08',
    trim: '#fff3e0',
    attackDir: -1,
  },
};

// Kickoff formations. The home forward starts on the centre spot with the
// ball; everyone else starts on their own half in a 1-2-1-1 shape.
export const FORMATIONS = {
  gulls: [
    { role: 'GK', num: 1, x: 78, y: 268 },
    { role: 'DF', num: 2, x: 300, y: 178 },
    { role: 'DF', num: 3, x: 300, y: 358 },
    { role: 'MF', num: 4, x: 520, y: 268 },
    { role: 'FW', num: 5, x: 640, y: 268 },
  ],
  foxes: [
    { role: 'GK', num: 1, x: 1202, y: 268 },
    { role: 'DF', num: 2, x: 980, y: 178 },
    { role: 'DF', num: 3, x: 980, y: 358 },
    { role: 'MF', num: 4, x: 840, y: 268 },
    { role: 'FW', num: 5, x: 830, y: 320 },
  ],
};

export const PALETTE = {
  skyTop: '#ffb347',
  skyMid: '#ff8c5a',
  skyLow: '#e86a6a',
  sun: '#fff3c4',
  harbour: '#5b3a4e',
  standBack: '#3d2b3f',
  standFront: '#2e2130',
  crowd: ['#ffd166', '#f4f1de', '#8ecae6', '#ef476f', '#06d6a0', '#f78c6b', '#e0aaff'],
  pitchLight: '#5da24a',
  pitchDark: '#548f43',
  pitchLine: 'rgba(255,255,255,0.85)',
  goalFrame: '#f8f9fa',
  goalNet: 'rgba(255,255,255,0.55)',
  ball: '#f8f9fa',
  ballPatch: '#212529',
  skin: ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'],
  board: 'rgba(16, 24, 40, 0.88)',
  clockChip: '#ffb703',
  banner: '#ffd60a',
};

export const SPEEDS = {
  walk: 150,
  sprint: 228,
  withBall: 132,
  ai: 148,
  aiSprint: 205,
  keeper: 175,
  pass: 430,
  shotBase: 540,
  shotBonus: 380,
  shotRiseBase: 150,
  shotRiseBonus: 230,
};

export const STAMINA = {
  max: 100,
  drainPerSecond: 30,
  refillPerSecond: 13,
  refillOffBallPerSecond: 24,
  sprintFloor: 12,
};

export const PHYSICS = {
  ballFriction: 1.35,
  ballAirDrag: 0.55,
  ballGravity: 900,
  ballBounce: 0.45,
  passLeadSeconds: 0.4,
  trapDistance: 17,
  trapMaxHeight: 16,
  crossbarHeight: 40,
  tackleDistance: 19,
  tackleCooldown: 0.9,
};

export const LABELS = {
  title: 'TIDEBREAK CUP',
  subtitle: '5 v 5  ·  2-MINUTE MATCHES  ·  PASS, PRESS, SHOOT, SPRINT',
  boardLine: '5 v 5  ·  10 PLAYERS  ·  2 TEAMS  ·  1 CUP  ·  PASS LEADS THE RUNNER — SPRINT COSTS STAMINA',
  hintLine: 'WASD / ARROWS move   ·   X pass (click a teammate)   ·   SPACE shoot, hold for power (click toward goal)   ·   SHIFT sprint   ·   P pause',
  menuLine: 'Press ENTER or click to kick off',
  goalLine: 'GOAL!',
};

export function pitchCentreY() {
  return (PITCH.top + PITCH.bottom) / 2;
}

export function pitchCentreX() {
  return (PITCH.left + PITCH.right) / 2;
}

// The mouth of the goal a team attacks: gulls attack the right-hand goal.
export function attackedGoalX(teamKey) {
  return TEAMS[teamKey].attackDir > 0 ? PITCH.right : PITCH.left;
}

export function defendedGoalX(teamKey) {
  return TEAMS[teamKey].attackDir > 0 ? PITCH.left : PITCH.right;
}

export function otherTeam(teamKey) {
  return teamKey === 'gulls' ? 'foxes' : 'gulls';
}

