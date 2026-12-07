// TIDEBREAK CUP — main loop and screen control.
// One job: wire input, world, AI and rendering together, run the frame
// loop, and own the menu / play / pause / full-time screens. In ?scene=
// mode it renders one staged frame and stops, for screenshots.

import { CANVAS_H, CANVAS_W, GOAL_MOUTH_HALF, MATCH_SECONDS, PITCH, pitchCentreY } from './config.js';
import {
  attachInput,
  consumeClick,
  consumePress,
  createInput,
  endInputFrame,
  isSprinting,
  moveVector,
} from './input.js';
import { updateAI } from './ai.js';
import { drawGame } from './render.js';
import { ensureAudio, Sound } from './sound.js';
import { applyScene } from './shots.js';
import {
  activePlayer,
  ballOwner,
  createMatch,
  passBall,
  resetKickoff,
  shootBall,
  startMatch,
  stepMatch,
  teamPlayers,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
attachInput(input, canvas);
const state = createMatch();
window.__tidebreak = { state, input };

// The player always controls the Gull nearest the ball when the Gulls do
// not have it; when they do, the carrier is the controlled player.
function refreshActivePlayer() {
  const owner = ballOwner(state);
  if (owner && owner.team === 'gulls') {
    state.activeId = owner.id;
    return;
  }
  if (owner && owner.team === 'foxes') {
    let best = null;
    let bestDist = Infinity;
    for (const gull of teamPlayers(state, 'gulls')) {
      if (gull.role === 'GK') continue;
      const dist = Math.hypot(gull.x - state.ball.x, gull.y - state.ball.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = gull;
      }
    }
    if (best) state.activeId = best.id;
  }
}

function bestPassTarget(from) {
  const mates = teamPlayers(state, 'gulls').filter((p) => p.id !== from.id && p.role !== 'GK');
  if (mates.length === 0) return null;
  return mates
    .slice()
    .sort((a, b) => {
      const aScore = a.x * 1.6 - Math.hypot(a.x - from.x, a.y - from.y) * 0.8 + (a.role === 'FW' ? 60 : 0);
      const bScore = b.x * 1.6 - Math.hypot(b.x - from.x, b.y - from.y) * 0.8 + (b.role === 'FW' ? 60 : 0);
      return bScore - aScore;
    })[0];
}

function driveControlledPlayer(dt) {
  const player = activePlayer(state);
  if (!player) return;
  if (player.stumble > 0) {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
    return;
  }
  const move = moveVector(input);
  const wantsSprint = isSprinting(input) && player.stamina > 0;
  const hasBall = state.ball.owner === player.id;
  const speed = wantsSprint ? 228 : hasBall ? 132 : 150;
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  player.sprinting = wantsSprint && (move.x !== 0 || move.y !== 0);
  if (move.x !== 0 || move.y !== 0) {
    player.faceX = move.x;
    player.faceY = move.y;
  }
}

function tryPass() {
  const owner = ballOwner(state);
  if (!owner || owner.team !== 'gulls') return;
  const target = bestPassTarget(owner);
  if (target && passBall(state, owner, target)) {
    Sound.pass();
    state.activeId = target.id;
  }
}

function tryShoot(power) {
  const shooter = ballOwner(state);
  if (!shooter || shooter.team !== 'gulls') return;
  const goalX = PITCH.right;
  const goalY = pitchCentreY();
  const aimY = goalY + (shooter.y - goalY) * 0.25;
  const dx = goalX - shooter.x;
  const dy = aimY - shooter.y;
  const len = Math.hypot(dx, dy) || 1;
  if (shootBall(state, shooter, dx / len, dy / len, power)) Sound.kick(power);
}

function tryShootAtPoint(point) {
  const shooter = ballOwner(state);
  if (!shooter || shooter.team !== 'gulls') return;
  const dx = point.x - shooter.x;
  const dy = point.y - shooter.y;
  const len = Math.hypot(dx, dy) || 1;
  if (shootBall(state, shooter, dx / len, dy / len, 0.75)) Sound.kick(0.75);
}

function handlePlayClick(point) {
  const owner = ballOwner(state);
  if (!owner || owner.team !== 'gulls') return;
  for (const mate of teamPlayers(state, 'gulls')) {
    if (mate.id === owner.id) continue;
    if (Math.hypot(mate.x - point.x, mate.y - point.y) < 28) {
      if (passBall(state, owner, mate)) {
        Sound.pass();
        state.activeId = mate.id;
      }
      return;
    }
  }
  tryShootAtPoint(point);
}

function handleScreens(dt) {
  if (consumePress(input, 'KeyP') && state.screen === 'play') {
    state.paused = !state.paused;
    Sound.click();
  }
  if (state.screen === 'menu') {
    const clicked = consumeClick(input);
    if (consumePress(input, 'Enter') || clicked) {
      ensureAudio();
      Sound.whistle(1);
      startMatch(state);
    }
    return;
  }
  if (state.screen === 'fulltime') {
    const clicked = consumeClick(input);
    const inButton = clicked && clicked.x >= CANVAS_W / 2 - 110 && clicked.x <= CANVAS_W / 2 + 110
      && clicked.y >= 300 && clicked.y <= 348;
    if (consumePress(input, 'Enter') || inButton) {
      ensureAudio();
      Sound.whistle(1);
      startMatch(state);
    }
    return;
  }
  if (state.screen !== 'play' || state.paused) return;
  if (consumePress(input, 'KeyX')) tryPass();
  const clicked = consumeClick(input);
  if (clicked) handlePlayClick(clicked);
  if (input.shotCharging) {
    input.shotHeld += dt;
  } else if (input.shotHeld > 0) {
    const power = Math.min(1, input.shotHeld / 0.7);
    input.shotHeld = 0;
    tryShoot(power);
  }
}

let lastTime = 0;
let goalSoundPlayed = false;

function frame(timestamp) {
  const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastTime) / 1000 || 0.016));
  lastTime = timestamp;
  state.time += dt;
  handleScreens(dt);
  if (state.screen === 'play' && !state.paused) {
    refreshActivePlayer();
    driveControlledPlayer(dt);
    updateAI(state, dt);
    stepMatch(state, dt);
    if (state.goalBanner > 0 && !goalSoundPlayed) {
      goalSoundPlayed = true;
      Sound.cheer();
      Sound.horn();
    }
    if (state.goalBanner === 0) goalSoundPlayed = false;
  }
  drawGame(ctx, state);
  endInputFrame(input);
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const sceneName = params.get('scene');
if (sceneName) {
  if (applyScene(state, sceneName)) {
    drawGame(ctx, state);
    document.title = `Tidebreak Cup — scene ${sceneName}`;
    window.__sceneDone = true;
  } else {
    drawGame(ctx, state);
    window.__sceneDone = true;
  }
} else {
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

