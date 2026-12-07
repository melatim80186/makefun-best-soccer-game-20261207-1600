// TIDEBREAK CUP — world state, ball and player physics.
// One job: the match itself. It owns the players, the ball, the clock,
// goals, restarts and the stats, and nothing about drawing or sound.

import {
  BALL_RADIUS,
  FORMATIONS,
  GOAL_BANNER_SECONDS,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  MATCH_SECONDS,
  PASS_GUARD_SECONDS,
  PHYSICS,
  PITCH,
  PLAYER_RADIUS,
  RESTART_FREEZE_SECONDS,
  SPEEDS,
  STAMINA,
  TEAMS,
  attackedGoalX,
  otherTeam,
  pitchCentreX,
  pitchCentreY,
} from './config.js';

function buildPlayers() {
  const players = [];
  for (const teamKey of ['gulls', 'foxes']) {
    FORMATIONS[teamKey].forEach((slot, index) => {
      players.push({
        id: `${teamKey}-${index}`,
        team: teamKey,
        role: slot.role,
        num: slot.num,
        x: slot.x,
        y: slot.y,
        homeX: slot.x,
        homeY: slot.y,
        vx: 0,
        vy: 0,
        faceX: TEAMS[teamKey].attackDir,
        faceY: 0,
        stamina: STAMINA.max,
        tackleCooldown: 0,
        trapCooldown: 0,
        stumble: 0,
        targetX: slot.x,
        targetY: slot.y,
        sprinting: false,
      });
    });
  }
  return players;
}

export function createMatch() {
  const state = {
    screen: 'menu',
    paused: false,
    time: 0,
    clock: MATCH_SECONDS,
    score: { gulls: 0, foxes: 0 },
    stats: {
      gulls: { shots: 0, passes: 0, goals: 0 },
      foxes: { shots: 0, passes: 0, goals: 0 },
    },
    players: buildPlayers(),
    ball: {
      x: pitchCentreX(),
      y: pitchCentreY(),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      owner: null,
      trail: [],
      lastTouch: null,
    },
    activeId: 'gulls-4',
    passGuard: { playerId: null, until: 0 },
    goalBanner: 0,
    goalText: '',
    goalScorer: null,
    confetti: [],
    crowdJump: 0,
    restartTimer: 0,
    restartNote: '',
    kickoffTeam: 'gulls',
    resultLine: '',
  };
  resetKickoff(state, 'gulls');
  return state;
}

export function teamPlayers(state, teamKey) {
  return state.players.filter((p) => p.team === teamKey);
}

export function playerById(state, id) {
  return state.players.find((p) => p.id === id) || null;
}

export function ballOwner(state) {
  return state.ball.owner ? playerById(state, state.ball.owner) : null;
}

export function activePlayer(state) {
  return playerById(state, state.activeId) || teamPlayers(state, 'gulls')[4];
}

// Put everyone back in formation and give the named team the kickoff.
export function resetKickoff(state, teamKey) {
  state.kickoffTeam = teamKey;
  for (const player of state.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.faceX = TEAMS[player.team].attackDir;
    player.faceY = 0;
    player.stumble = 0;
    player.tackleCooldown = 0;
    player.targetX = player.homeX;
    player.targetY = player.homeY;
  }
  const taker = teamPlayers(state, teamKey).find((p) => p.role === 'FW');
  // Kickoff grace: the pressing team cannot tackle for the first moment,
  // so the taker actually gets to play the ball instead of losing it
  // before the player has touched a key.
  for (const player of state.players) {
    if (player.team !== teamKey) player.tackleCooldown = 2.0;
  }
  state.ball.x = pitchCentreX();
  state.ball.y = pitchCentreY();
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = taker ? taker.id : null;
  state.ball.lastTouch = state.ball.owner;
  state.ball.trail = [];
  state.passGuard = { playerId: null, until: 0 };
  state.goalBanner = 0;
  state.goalText = '';
  state.restartTimer = 0;
  state.restartNote = '';
  state.activeId = teamKey === 'gulls' && taker ? taker.id : 'gulls-4';
}

export function startMatch(state) {
  state.screen = 'play';
  state.paused = false;
  state.clock = MATCH_SECONDS;
  state.score = { gulls: 0, foxes: 0 };
  state.stats = {
    gulls: { shots: 0, passes: 0, goals: 0 },
    foxes: { shots: 0, passes: 0, goals: 0 },
  };
  state.resultLine = '';
  state.confetti = [];
  state.crowdJump = 0;
  resetKickoff(state, 'gulls');
}

export function passBall(state, from, target) {
  if (!from || !target || from.id === target.id) return false;
  const ball = state.ball;
  const leadX = target.x + target.vx * PHYSICS.passLeadSeconds;
  const leadY = target.y + target.vy * PHYSICS.passLeadSeconds;
  const dx = leadX - ball.x;
  const dy = leadY - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / dist) * SPEEDS.pass;
  ball.vy = (dy / dist) * SPEEDS.pass;
  ball.vz = 0;
  ball.z = 0;
  ball.lastTouch = from.id;
  state.stats[from.team].passes += 1;
  state.passGuard = { playerId: from.id, until: state.time + PASS_GUARD_SECONDS };
  return true;
}

export function shootBall(state, shooter, dirX, dirY, power) {
  if (!shooter) return false;
  const ball = state.ball;
  const len = Math.hypot(dirX, dirY) || 1;
  const clamped = Math.max(0, Math.min(1, power));
  const speed = SPEEDS.shotBase + SPEEDS.shotBonus * clamped;
  ball.owner = null;
  ball.vx = (dirX / len) * speed;
  ball.vy = (dirY / len) * speed;
  ball.vz = SPEEDS.shotRiseBase + SPEEDS.shotRiseBonus * clamped;
  ball.lastTouch = shooter.id;
  state.stats[shooter.team].shots += 1;
  state.passGuard = { playerId: shooter.id, until: state.time + PASS_GUARD_SECONDS };
  return true;
}

// A defender close enough to the carrier, off cooldown, wins the ball.
export function stealBall(state, tackler) {
  const owner = ballOwner(state);
  if (!owner || owner.team === tackler.team) return false;
  if (tackler.tackleCooldown > 0) return false;
  const dist = Math.hypot(owner.x - tackler.x, owner.y - tackler.y);
  if (dist > PHYSICS.tackleDistance) return false;
  tackler.tackleCooldown = PHYSICS.tackleCooldown;
  owner.stumble = 0.45;
  state.ball.owner = tackler.id;
  state.ball.lastTouch = tackler.id;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.z = 0;
  return true;
}

function spawnConfetti(state, x, y) {
  const colours = ['#ffd60a', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff9f1c'];
  for (let i = 0; i < 90; i++) {
    state.confetti.push({
      x: x + (Math.random() - 0.5) * 60,
      y: y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 260,
      vy: -Math.random() * 260 - 40,
      colour: colours[i % colours.length],
      life: 1.6 + Math.random() * 0.9,
      size: 3 + Math.random() * 4,
    });
  }
}

export function celebrateGoal(state, scoringTeam) {
  const scorer = ballOwner(state);
  state.score[scoringTeam] += 1;
  state.stats[scoringTeam].goals += 1;
  state.goalScorer = scorer ? scorer.id : null;
  state.goalText = scoringTeam === 'gulls' ? 'GOAL! The Gulls strike!' : 'GOAL! The Foxes strike!';
  state.goalBanner = GOAL_BANNER_SECONDS;
  state.crowdJump = 1;
  const goalX = attackedGoalX(scoringTeam);
  spawnConfetti(state, goalX, pitchCentreY());
  // Take the ball out of the goal mouth at once: left sitting past the
  // line it would trip the goal check again on the very next frame.
  state.ball.owner = null;
  state.ball.x = pitchCentreX();
  state.ball.y = pitchCentreY();
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.trail = [];
}

// A ball that leaves the pitch never soft-locks: the other team takes it
// from the touchline and play resumes after a short freeze.
function restartFromTouchline(state) {
  const ball = state.ball;
  const conceding = ball.lastTouch ? playerById(state, ball.lastTouch) : null;
  const restartTeam = conceding ? otherTeam(conceding.team) : 'gulls';
  const spotX = Math.max(PITCH.left + 40, Math.min(PITCH.right - 40, ball.x));
  const spotY = Math.max(PITCH.top + 30, Math.min(PITCH.bottom - 30, ball.y));
  const taker = teamPlayers(state, restartTeam)
    .slice()
    .sort((a, b) => Math.hypot(a.x - spotX, a.y - spotY) - Math.hypot(b.x - spotX, b.y - spotY))[0];
  ball.x = spotX;
  ball.y = spotY;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.owner = taker ? taker.id : null;
  ball.lastTouch = ball.owner;
  ball.trail = [];
  state.restartTimer = RESTART_FREEZE_SECONDS;
  state.restartNote = restartTeam === 'gulls' ? 'Gulls throw-in' : 'Foxes throw-in';
  if (restartTeam === 'gulls' && taker) state.activeId = taker.id;
}

function checkGoalAndBounds(state) {
  const ball = state.ball;
  if (ball.owner) return;
  if (state.goalBanner > 0) return;
  const midY = pitchCentreY();
  const inMouth = Math.abs(ball.y - midY) <= GOAL_MOUTH_HALF && ball.z < PHYSICS.crossbarHeight;
  if (ball.x < PITCH.left - GOAL_DEPTH && inMouth) {
    celebrateGoal(state, 'foxes');
    return;
  }
  if (ball.x > PITCH.right + GOAL_DEPTH && inMouth) {
    celebrateGoal(state, 'gulls');
    return;
  }
  const out =
    ball.y < PITCH.top - 4 ||
    ball.y > PITCH.bottom + 4 ||
    ball.x < PITCH.left - GOAL_DEPTH - 2 ||
    ball.x > PITCH.right + GOAL_DEPTH + 2;
  if (out) restartFromTouchline(state);
}

function trapCheck(state) {
  const ball = state.ball;
  if (ball.owner) return;
  if (ball.z > PHYSICS.trapMaxHeight) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 620) return;
  let best = null;
  let bestDist = PHYSICS.trapDistance;
  for (const player of state.players) {
    if (player.trapCooldown > 0) continue;
    if (state.passGuard.playerId === player.id && state.time < state.passGuard.until) continue;
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  if (!best) return;
  ball.owner = best.id;
  ball.lastTouch = best.id;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  if (best.team === 'gulls') state.activeId = best.id;
}

function updateBall(state, dt) {
  const ball = state.ball;
  const owner = ballOwner(state);
  if (owner) {
    const ox = owner.x + owner.faceX * (PLAYER_RADIUS + 4);
    const oy = owner.y + owner.faceY * (PLAYER_RADIUS + 4);
    ball.x = ox;
    ball.y = oy;
    ball.z = 0;
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 14) ball.trail.shift();
    return;
  }
  ball.vz -= PHYSICS.ballGravity * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = -ball.vz * PHYSICS.ballBounce;
    if (Math.abs(ball.vz) < 40) ball.vz = 0;
  }
  const drag = ball.z > 0 ? PHYSICS.ballAirDrag : PHYSICS.ballFriction;
  const damp = Math.max(0, 1 - drag * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 8 && ball.z === 0) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
  trapCheck(state);
  checkGoalAndBounds(state);
}

function updatePlayerBodies(state, dt) {
  for (const player of state.players) {
    if (player.stumble > 0) {
      player.stumble -= dt;
      player.vx = 0;
      player.vy = 0;
    }
    if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
    if (player.trapCooldown > 0) player.trapCooldown -= dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(PITCH.left - 14, Math.min(PITCH.right + 14, player.x));
    player.y = Math.max(PITCH.top - 10, Math.min(PITCH.bottom + 10, player.y));
    const moving = Math.hypot(player.vx, player.vy) > 10;
    if (moving) {
      const len = Math.hypot(player.vx, player.vy);
      player.faceX = player.vx / len;
      player.faceY = player.vy / len;
    }
    if (player.sprinting && moving) {
      player.stamina = Math.max(0, player.stamina - STAMINA.drainPerSecond * dt);
    } else {
      const hasBall = state.ball.owner === player.id;
      const refill = hasBall ? STAMINA.refillPerSecond : STAMINA.refillOffBallPerSecond;
      player.stamina = Math.min(STAMINA.max, player.stamina + refill * dt);
    }
  }
}

function updateClock(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  if (state.goalBanner > 0 || state.restartTimer > 0) return;
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.screen = 'fulltime';
    const home = state.score.gulls;
    const away = state.score.foxes;
    state.resultLine =
      home > away
        ? 'The Gulls lift the Tidebreak Cup!'
        : home < away
          ? 'The Foxes take the cup this time.'
          : 'Honours even — a draw on the harbour.';
  }
}

function updateTimers(state, dt) {
  if (state.goalBanner > 0) {
    state.goalBanner -= dt;
    if (state.goalBanner <= 0) {
      state.goalBanner = 0;
      const conceding = state.score.gulls + state.score.foxes > 0
        ? (state.goalText.includes('Gulls') ? 'foxes' : 'gulls')
        : 'gulls';
      resetKickoff(state, conceding);
    }
  }
  if (state.restartTimer > 0) state.restartTimer -= dt;
  if (state.crowdJump > 0) state.crowdJump = Math.max(0, state.crowdJump - dt * 0.35);
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 520 * dt;
    piece.life -= dt;
  }
  state.confetti = state.confetti.filter((piece) => piece.life > 0 && piece.y < PITCH.bottom + 60);
}

// One fixed step of the match. The caller (main.js) runs the AI first so
// every computer player already has a velocity when this integrates.
export function stepMatch(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  updateTimers(state, dt);
  if (state.goalBanner > 0 || state.restartTimer > 0) {
    updateBall(state, dt);
    return;
  }
  updatePlayerBodies(state, dt);
  updateBall(state, dt);
  updateClock(state, dt);
}

