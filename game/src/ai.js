// TIDEBREAK CUP — team computer behaviour and tactics.
// One job: decide where every computer-controlled player runs, when the
// Foxes press, tackle, pass and shoot, and how the goalkeepers cover
// their goal mouth. It never draws anything and never owns the ball.

import {
  GOAL_MOUTH_HALF,
  PHYSICS,
  PITCH,
  SPEEDS,
  STAMINA,
  attackedGoalX,
  defendedGoalX,
  otherTeam,
  pitchCentreX,
  pitchCentreY,
} from './config.js';
import { ballOwner, passBall, shootBall, stealBall, teamPlayers } from './world.js';

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Steer a player toward a point, sprinting when the chase matters and the
// legs still have something in them.
function steer(player, targetX, targetY, dt, sprint) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
    return;
  }
  const wantSprint = sprint && player.stamina > STAMINA.sprintFloor;
  const speed = wantSprint ? SPEEDS.aiSprint : SPEEDS.ai;
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.faceX = dx / dist;
  player.faceY = dy / dist;
  player.sprinting = wantSprint;
}

function keeperSpot(state, keeper) {
  const goalX = defendedGoalX(keeper.team);
  const ball = state.ball;
  const mouthY = clamp(ball.y, pitchCentreY() - GOAL_MOUTH_HALF + 6, pitchCentreY() + GOAL_MOUTH_HALF - 6);
  const homeIn = keeper.team === 'gulls' ? 26 : -26;
  return { x: goalX + homeIn, y: mouthY };
}

// The keeper rushes out only when a loose ball is really heading for goal.
function keeperRush(state, keeper) {
  const ball = state.ball;
  if (ball.owner) return null;
  const goalX = defendedGoalX(keeper.team);
  const headingGoal = keeper.team === 'gulls' ? ball.vx < -160 : ball.vx > 160;
  if (!headingGoal) return null;
  if (Math.abs(ball.vx) < 160) return null;
  const distToGoal = Math.abs(ball.x - goalX);
  if (distToGoal > 320) return null;
  const travel = Math.abs(ball.x - goalX) / Math.max(1, Math.abs(ball.vx));
  return { x: ball.x + ball.vx * travel * 0.9, y: ball.y + ball.vy * travel * 0.9 };
}

// How far up the pitch a team has pushed, 0 at its own goal, 1 at the
// goal it attacks. Teammates run into the space ahead of the ball.
function attackProgress(state, teamKey) {
  const ball = state.ball;
  const dir = teamKey === 'gulls' ? 1 : -1;
  const span = PITCH.right - PITCH.left;
  const raw = dir > 0 ? (ball.x - PITCH.left) / span : (PITCH.right - ball.x) / span;
  return Math.max(0, Math.min(1, raw));
}

function teammateRuns(state, dt) {
  const owner = ballOwner(state);
  const progress = attackProgress(state, 'gulls');
  for (const player of teamPlayers(state, 'gulls')) {
    if (player.id === state.activeId) continue;
    if (owner && owner.id === player.id) continue;
    if (player.role === 'GK') {
      const spot = keeperSpot(state, player);
      steer(player, spot.x, spot.y, dt, false);
      continue;
    }
    const push = 90 + progress * 190;
    const dir = 1;
    let tx = player.homeX + push * dir;
    let ty = player.homeY;
    if (player.role === 'FW') {
      tx = player.homeX + push * 1.35;
      ty = player.homeY + (state.ball.y - pitchCentreY()) * 0.45;
    }
    if (player.role === 'MF') {
      tx = player.homeX + push * 0.8;
      ty = player.homeY + (state.ball.y - pitchCentreY()) * 0.3;
    }
    if (owner && owner.team === 'gulls') {
      tx = Math.max(PITCH.left + 60, Math.min(PITCH.right - 40, tx));
      ty = Math.max(PITCH.top + 24, Math.min(PITCH.bottom - 24, ty));
    }
    steer(player, tx, ty, dt, false);
  }
}

function foxesDefend(state, dt) {
  const owner = ballOwner(state);
  const carrier = owner && owner.team === 'gulls' ? owner : null;
  const foxes = teamPlayers(state, 'foxes');
  let presser = null;
  let pressDist = Infinity;
  for (const fox of foxes) {
    if (fox.role === 'GK') continue;
    if (!carrier) continue;
    const dist = distance(fox.x, fox.y, carrier.x, carrier.y);
    if (dist < pressDist) {
      pressDist = dist;
      presser = fox;
    }
  }
  for (const fox of foxes) {
    if (fox.role === 'GK') {
      const rush = keeperRush(state, fox);
      if (rush) {
        steer(fox, rush.x, rush.y, dt, true);
      } else {
        const spot = keeperSpot(state, fox);
        steer(fox, spot.x, spot.y, dt, false);
      }
      continue;
    }
    if (fox === presser && carrier) {
      const leadX = carrier.x + carrier.vx * 0.25;
      const leadY = carrier.y + carrier.vy * 0.25;
      steer(fox, leadX, leadY, dt, true);
      stealBall(state, fox);
      continue;
    }
    const goalX = defendedGoalX('foxes');
    const tx = fox.homeX + (state.ball.x - fox.homeX) * 0.25;
    const ty = fox.homeY + (state.ball.y - fox.homeY) * 0.35;
    const guardX = Math.max(goalX - 260, Math.min(goalX + 40, tx));
    steer(fox, guardX, ty, dt, false);
  }
}

function foxesChaseLooseBall(state, dt) {
  const foxes = teamPlayers(state, 'foxes');
  let chaser = null;
  let chaseDist = Infinity;
  for (const fox of foxes) {
    if (fox.role === 'GK') continue;
    const dist = distance(fox.x, fox.y, state.ball.x, state.ball.y);
    if (dist < chaseDist) {
      chaseDist = dist;
      chaser = fox;
    }
  }
  for (const fox of foxes) {
    if (fox.role === 'GK') {
      const spot = keeperSpot(state, fox);
      steer(fox, spot.x, spot.y, dt, false);
      continue;
    }
    if (fox === chaser) {
      steer(fox, state.ball.x, state.ball.y, dt, true);
    } else {
      steer(fox, fox.homeX, fox.homeY, dt, false);
    }
  }
}

// The Foxes with the ball: dribble up the pitch, pass when pressed, shoot
// when the goal is in range. One decision per carrier, on a short timer.
let foxDecisionTimer = 0;
let foxDecision = 'dribble';

function foxesAttack(state, dt) {
  const carrier = ballOwner(state);
  if (!carrier || carrier.team !== 'foxes') return;
  foxDecisionTimer -= dt;
  const goalX = attackedGoalX('foxes');
  const distToGoal = Math.abs(carrier.x - goalX);
  const goalY = pitchCentreY();
  const angleOk = Math.abs(carrier.y - goalY) < 150;
  const nearestGull = teamPlayers(state, 'gulls')
    .filter((p) => p.role !== 'GK')
    .reduce((best, p) => Math.min(best, distance(p.x, p.y, carrier.x, carrier.y)), Infinity);
  if (foxDecisionTimer <= 0) {
    foxDecisionTimer = 0.45;
    if (distToGoal < 300 && angleOk) {
      foxDecision = 'shoot';
    } else if (nearestGull < 55) {
      foxDecision = 'pass';
    } else {
      foxDecision = 'dribble';
    }
  }
  if (foxDecision === 'shoot') {
    const aimY = goalY + (carrier.y - goalY) * 0.25;
    const dx = goalX - carrier.x;
    const dy = aimY - carrier.y;
    const len = Math.hypot(dx, dy) || 1;
    const power = distToGoal < 180 ? 0.85 : 0.6;
    shootBall(state, carrier, dx / len, dy / len, power);
    foxDecision = 'dribble';
    foxDecisionTimer = 0.8;
    return;
  }
  if (foxDecision === 'pass') {
    const mates = teamPlayers(state, 'foxes').filter((p) => p.id !== carrier.id && p.role !== 'GK');
    const best = mates
      .slice()
      .sort((a, b) => {
        const aScore = (goalX < pitchCentreX() ? -a.x : a.x) - distance(a.x, a.y, carrier.x, carrier.y) * 0.4;
        const bScore = (goalX < pitchCentreX() ? -b.x : b.x) - distance(b.x, b.y, carrier.x, carrier.y) * 0.4;
        return bScore - aScore;
      })[0];
    if (best) passBall(state, carrier, best);
    foxDecision = 'dribble';
    foxDecisionTimer = 0.8;
    return;
  }
  const tx = goalX + (carrier.role === 'FW' ? 0 : -40);
  const ty = goalY + (carrier.y - goalY) * 0.4;
  steer(carrier, tx, ty, dt, carrier.stamina > 30);
  for (const fox of teamPlayers(state, 'foxes')) {
    if (fox.id === carrier.id || fox.role === 'GK') {
      if (fox.role === 'GK') {
        const spot = keeperSpot(state, fox);
        steer(fox, spot.x, spot.y, dt, false);
      }
      continue;
    }
    const progress = attackProgress(state, 'foxes');
    const push = 70 + progress * 170;
    steer(fox, fox.homeX - push, fox.homeY + (state.ball.y - pitchCentreY()) * 0.3, dt, false);
  }
}

export function updateAI(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  if (state.goalBanner > 0 || state.restartTimer > 0) return;
  const owner = ballOwner(state);
  if (!owner) {
    foxesChaseLooseBall(state, dt);
    teammateRuns(state, dt);
    const gullKeeper = teamPlayers(state, 'gulls').find((p) => p.role === 'GK');
    if (gullKeeper) {
      const spot = keeperSpot(state, gullKeeper);
      steer(gullKeeper, spot.x, spot.y, dt, false);
    }
    return;
  }
  if (owner.team === 'gulls') {
    teammateRuns(state, dt);
    foxesDefend(state, dt);
  } else {
    foxesAttack(state, dt);
    const gullKeeper = teamPlayers(state, 'gulls').find((p) => p.role === 'GK');
    if (gullKeeper) {
      const rush = keeperRush(state, gullKeeper);
      if (rush) {
        steer(gullKeeper, rush.x, rush.y, dt, true);
      } else {
        const spot = keeperSpot(state, gullKeeper);
        steer(gullKeeper, spot.x, spot.y, dt, false);
      }
    }
    for (const gull of teamPlayers(state, 'gulls')) {
      if (gull.id === state.activeId || gull.role === 'GK') continue;
      const tx = gull.homeX + (state.ball.x - gull.homeX) * 0.2;
      const ty = gull.homeY + (state.ball.y - gull.homeY) * 0.3;
      steer(gull, tx, ty, dt, false);
    }
  }
}

