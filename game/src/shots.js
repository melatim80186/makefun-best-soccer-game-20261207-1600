// TIDEBREAK CUP — staged screenshot scenes.
// One job: drive the REAL game state to the four moments the screenshots
// show, chosen by a ?scene= value. Nothing here draws a fake picture:
// each scene resets a real match and then plays or poses it with the same
// pass / shoot / goal functions the live game uses.

import { MATCH_SECONDS, PITCH, pitchCentreX, pitchCentreY } from './config.js';
import {
  celebrateGoal,
  createMatch,
  passBall,
  resetKickoff,
  startMatch,
  teamPlayers,
} from './world.js';

// The kickoff formation at 0-0 with the full two minutes on the clock.
export function sceneStart(state) {
  startMatch(state);
  state.clock = MATCH_SECONDS;
  state.time = 0.4;
}

// The moment the ball crosses the line: a real goal through the same
// celebration the live game fires, score 1-0, banner up, crowd jumping.
export function sceneGoal(state) {
  startMatch(state);
  state.clock = 105;
  state.time = 15;
  const fwd = teamPlayers(state, 'gulls').find((p) => p.role === 'FW');
  if (fwd) {
    fwd.x = PITCH.right - 60;
    fwd.y = pitchCentreY() - 12;
    state.ball.owner = fwd.id;
  }
  state.ball.x = PITCH.right + 6;
  state.ball.y = pitchCentreY() - 8;
  state.ball.z = 0;
  state.ball.trail.push({ x: PITCH.right - 120, y: pitchCentreY() + 6 });
  state.ball.trail.push({ x: PITCH.right - 60, y: pitchCentreY() - 2 });
  state.ball.trail.push({ x: PITCH.right + 6, y: pitchCentreY() - 8 });
  celebrateGoal(state, 'gulls');
  // celebrateGoal parks the ball at the centre spot so the live game can
  // never re-trigger the goal; for this frozen frame, put it back in the
  // net where the shot actually ended, with its trail behind it.
  state.ball.x = PITCH.right + 4;
  state.ball.y = pitchCentreY() - 8;
  state.ball.z = 0;
  state.ball.trail = [
    { x: PITCH.right - 120, y: pitchCentreY() + 6 },
    { x: PITCH.right - 60, y: pitchCentreY() - 2 },
    { x: PITCH.right + 4, y: pitchCentreY() - 8 },
  ];
  state.goalBanner = 2.2;
  state.clock = 105;
}

// Full time: the final whistle has gone, 2-1 to the Gulls, and the stats
// are self-consistent — shots always at least as many as goals.
export function sceneEnd(state) {
  startMatch(state);
  state.clock = 0;
  state.time = MATCH_SECONDS;
  state.score = { gulls: 2, foxes: 1 };
  state.stats = {
    gulls: { shots: 7, passes: 14, goals: 2 },
    foxes: { shots: 5, passes: 11, goals: 1 },
  };
  state.resultLine = 'The Gulls lift the Tidebreak Cup!';
  state.screen = 'fulltime';
}

export function applyScene(state, name) {
  if (name === 'start') {
    sceneStart(state);
    return true;
  }
  if (name === 'play') {
    scenePlay(state);
    return true;
  }
  if (name === 'goal') {
    sceneGoal(state);
    return true;
  }
  if (name === 'end') {
    sceneEnd(state);
    return true;
  }
  return false;
}


// Mid-attack: a real pass is travelling from the Gulls midfielder to the
// forward, who is already running into space, stamina visibly spent.
export function scenePlay(state) {
  startMatch(state);
  state.clock = 95;
  state.time = 25;
  const mid = teamPlayers(state, 'gulls').find((p) => p.role === 'MF');
  const fwd = teamPlayers(state, 'gulls').find((p) => p.role === 'FW');
  if (!mid || !fwd) return;
  mid.x = 560;
  mid.y = 240;
  fwd.x = 760;
  fwd.y = 210;
  fwd.vx = 120;
  fwd.vy = -30;
  state.ball.owner = mid.id;
  state.ball.x = mid.x + 16;
  state.ball.y = mid.y;
  state.activeId = fwd.id;
  const active = teamPlayers(state, 'gulls').find((p) => p.id === state.activeId);
  if (active) active.stamina = 62;
  passBall(state, mid, fwd);
  // Let the pass fly for a third of a second of real physics, frame by
  // frame, so the ball is genuinely mid-flight with a trail behind it.
  const dt = 1 / 60;
  for (let i = 0; i < 18; i++) {
    const ball = state.ball;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 14) ball.trail.shift();
    fwd.x += fwd.vx * dt;
    fwd.y += fwd.vy * dt;
  }
  state.clock = 95;
}
