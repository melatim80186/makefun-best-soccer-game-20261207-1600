// TIDEBREAK CUP — scene painting and the heads-up display.
// One job: draw everything. Sky and harbour, crowd stands, striped pitch,
// goals with nets, numbered-kit players, the ball with its trail, the
// scoreboard, the banners and the menu / full-time screens. No logic.

import {
  BALL_RADIUS,
  BOARD_LINE_Y,
  CANVAS_H,
  CANVAS_W,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  HINT_LINE_Y,
  LABELS,
  PALETTE,
  PITCH,
  PLAYER_RADIUS,
  SKY,
  STANDS,
  TEAMS,
  pitchCentreX,
  pitchCentreY,
} from './config.js';
import { activePlayer, ballOwner } from './world.js';

// A tiny deterministic hash so the crowd dots never flicker between frames.
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, SKY.top, 0, SKY.bottom);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SKY.top, CANVAS_W, SKY.bottom - SKY.top);
  const sunX = 1080;
  const sunY = 26;
  const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 30);
  glow.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
  glow.addColorStop(1, 'rgba(255, 243, 196, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 30, sunY - 30, 60, 60);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.harbour;
  drawCranes(ctx);
  drawContainers(ctx);
  drawSailboat(ctx, time);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.95)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TIDEBREAK CUP  ·  HARBOUR LIGHTS  ·  GOLDEN HOUR', 18, 20);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 243, 196, 0.8)';
  ctx.fillText(LABELS.subtitle, 18, 38);
}

function drawCranes(ctx) {
  ctx.fillStyle = PALETTE.harbour;
  const cranes = [
    { x: 210, h: 34 },
    { x: 330, h: 40 },
    { x: 880, h: 36 },
  ];
  for (const crane of cranes) {
    ctx.fillRect(crane.x, SKY.bottom - crane.h, 6, crane.h);
    ctx.fillRect(crane.x - 4, SKY.bottom - crane.h, 46, 4);
    ctx.beginPath();
    ctx.moveTo(crane.x + 42, SKY.bottom - crane.h);
    ctx.lineTo(crane.x + 30, SKY.bottom - crane.h + 12);
    ctx.lineTo(crane.x + 34, SKY.bottom - crane.h + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(crane.x + 38, SKY.bottom - crane.h + 12, 3, 7);
  }
}

function drawContainers(ctx) {
  const stacks = [
    { x: 480, colours: ['#c96f4a', '#7d9b76', '#b08968'] },
    { x: 560, colours: ['#6a8caf', '#c96f4a'] },
    { x: 700, colours: ['#7d9b76', '#6a8caf', '#b08968'] },
  ];
  for (const stack of stacks) {
    stack.colours.forEach((colour, i) => {
      ctx.fillStyle = colour;
      ctx.fillRect(stack.x, SKY.bottom - 8 - i * 9, 34, 8);
    });
  }
}

function drawSailboat(ctx, time) {
  const bx = 980 + Math.sin(time * 0.12) * 8;
  const by = SKY.bottom - 4;
  ctx.fillStyle = PALETTE.harbour;
  ctx.beginPath();
  ctx.moveTo(bx - 14, by);
  ctx.lineTo(bx + 14, by);
  ctx.lineTo(bx + 8, by + 5);
  ctx.lineTo(bx - 8, by + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 249, 250, 0.9)';
  ctx.beginPath();
  ctx.moveTo(bx, by - 2);
  ctx.lineTo(bx, by - 20);
  ctx.lineTo(bx + 11, by - 2);
  ctx.closePath();
  ctx.fill();
}

function drawStands(ctx, state) {
  ctx.fillStyle = PALETTE.standBack;
  ctx.fillRect(0, STANDS.top, CANVAS_W, STANDS.bottom - STANDS.top);
  ctx.fillStyle = PALETTE.standFront;
  ctx.fillRect(0, STANDS.bottom - 8, CANVAS_W, 8);
  const rows = 3;
  const cols = 96;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const x = 10 + c * 13.2 + (r % 2) * 6;
      const baseY = STANDS.top + 8 + r * 11;
      const jump = state.crowdJump > 0 ? Math.abs(Math.sin(state.time * 9 + i * 0.7)) * -6 * state.crowdJump : 0;
      ctx.fillStyle = PALETTE.crowd[i % PALETTE.crowd.length];
      ctx.globalAlpha = 0.55 + hash01(i) * 0.45;
      ctx.beginPath();
      ctx.arc(x, baseY + jump, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx) {
  const stripeW = (PITCH.right - PITCH.left) / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchLight : PALETTE.pitchDark;
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = PALETTE.pitchLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(pitchCentreX(), PITCH.top);
  ctx.lineTo(pitchCentreX(), PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitchCentreX(), pitchCentreY(), 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.pitchLine;
  ctx.beginPath();
  ctx.arc(pitchCentreX(), pitchCentreY(), 3, 0, Math.PI * 2);
  ctx.fill();
  const boxW = 130;
  const boxH = 190;
  const midY = pitchCentreY();
  ctx.strokeRect(PITCH.left, midY - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.right - boxW, midY - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.left, midY - 62, 52, 124);
  ctx.strokeRect(PITCH.right - 52, midY - 62, 52, 124);
  ctx.beginPath();
  ctx.arc(PITCH.left + 88, midY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.right - 88, midY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.left, midY - 110, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.left, midY + 110, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.right, midY - 110, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.right, midY + 110, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoals(ctx) {
  const midY = pitchCentreY();
  const top = midY - GOAL_MOUTH_HALF;
  const bottom = midY + GOAL_MOUTH_HALF;
  ctx.strokeStyle = PALETTE.goalFrame;
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(PITCH.left - GOAL_DEPTH, top, GOAL_DEPTH, bottom - top);
  ctx.fillRect(PITCH.right, top, GOAL_DEPTH, bottom - top);
  ctx.strokeStyle = PALETTE.goalNet;
  ctx.lineWidth = 1;
  for (let y = top + 8; y < bottom; y += 12) {
    ctx.beginPath();
    ctx.moveTo(PITCH.left - GOAL_DEPTH, y);
    ctx.lineTo(PITCH.left, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(PITCH.right, y);
    ctx.lineTo(PITCH.right + GOAL_DEPTH, y);
    ctx.stroke();
  }
  for (let x = PITCH.left - GOAL_DEPTH + 5; x < PITCH.left; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  for (let x = PITCH.right + 5; x < PITCH.right + GOAL_DEPTH; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.goalFrame;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(PITCH.left - GOAL_DEPTH, top);
  ctx.lineTo(PITCH.left - GOAL_DEPTH, bottom);
  ctx.moveTo(PITCH.right + GOAL_DEPTH, top);
  ctx.lineTo(PITCH.right + GOAL_DEPTH, bottom);
  ctx.stroke();
}

function drawPlayers(ctx, state) {
  const active = activePlayer(state);
  const sorted = state.players.slice().sort((a, b) => a.y - b.y);
  for (const player of sorted) {
    const team = TEAMS[player.team];
    const skin = PALETTE.skin[player.num % PALETTE.skin.length];
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + PLAYER_RADIUS + 2, PLAYER_RADIUS, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (active && player.id === active.id) {
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 16);
      ctx.lineTo(player.x - 6, player.y - PLAYER_RADIUS - 26);
      ctx.lineTo(player.x + 6, player.y - PLAYER_RADIUS - 26);
      ctx.closePath();
      ctx.fill();
      const barW = 34;
      const barX = player.x - barW / 2;
      const barY = player.y + PLAYER_RADIUS + 9;
      ctx.fillStyle = 'rgba(16,24,40,0.75)';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, 6);
      ctx.fillStyle = player.stamina > 30 ? '#06d6a0' : '#ef476f';
      ctx.fillRect(barX, barY, barW * (player.stamina / 100), 4);
    }
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.shirtDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.num), player.x, player.y + 5);
    if (player.role === 'GK') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 8px system-ui, sans-serif';
      ctx.fillText('GK', player.x, player.y + PLAYER_RADIUS + 16);
    }
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < ball.trail.length; i++) {
    const point = ball.trail[i];
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  const shadowScale = Math.max(0.35, 1 - ball.z / 160);
  const shadowR = BALL_RADIUS * shadowScale;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, shadowR + 2, shadowR * 0.45 + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  const grow = 1 + ball.z / 220;
  const r = BALL_RADIUS * grow;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z * 0.45, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z * 0.45, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z * 0.45, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
}

function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, piece.life));
    ctx.fillStyle = piece.colour;
    ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.6);
  }
  ctx.globalAlpha = 1;
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  const cx = CANVAS_W / 2;
  const w = 420;
  const h = 34;
  const x = cx - w / 2;
  const y = 6;
  ctx.fillStyle = PALETTE.board;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 17);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.gulls.shirt;
  ctx.fillText('GULLS', x + 58, y + h / 2 + 1);
  ctx.fillStyle = TEAMS.foxes.shirt;
  ctx.fillText('FOXES', x + w - 58, y + h / 2 + 1);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${state.score.gulls}  –  ${state.score.foxes}`, cx, y + h / 2 + 1);
  ctx.fillStyle = PALETTE.clockChip;
  ctx.beginPath();
  ctx.roundRect(cx - 128, y + 6, 52, h - 12, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(cx + 76, y + 6, 52, h - 12, 6);
  ctx.fill();
  ctx.fillStyle = '#212529';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(formatClock(state.clock), cx - 102, y + h / 2 + 1);
  ctx.fillText('2:00', cx + 102, y + h / 2 + 1);
}

function drawBottomLines(ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(248,249,250,0.92)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(LABELS.boardLine, CANVAS_W / 2, BOARD_LINE_Y);
  ctx.fillStyle = 'rgba(248,249,250,0.65)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(LABELS.hintLine, CANVAS_W / 2, HINT_LINE_Y);
}

function drawGoalBanner(ctx, state) {
  ctx.fillStyle = 'rgba(16,24,40,0.45)';
  ctx.fillRect(0, 150, CANVAS_W, 110);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GOAL!', CANVAS_W / 2, 195);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(state.goalText, CANVAS_W / 2, 238);
}

function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(16,24,40,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(LABELS.title, CANVAS_W / 2, 150);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(LABELS.subtitle, CANVAS_W / 2, 192);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(248,249,250,0.9)';
  ctx.fillText('You are the Tidebreak Gulls in teal. Beat the Ember Foxes in orange.', CANVAS_W / 2, 232);
  ctx.fillText('Shape the move: pass ahead of the runner, time the through-ball, sprint on stamina.', CANVAS_W / 2, 258);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(LABELS.hintLine, CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText(LABELS.menuLine, CANVAS_W / 2, 352);
  ctx.globalAlpha = 1;
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(16,24,40,0.68)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 140);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`GULLS ${state.score.gulls} – ${state.score.foxes} FOXES`, CANVAS_W / 2, 196);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(state.resultLine, CANVAS_W / 2, 234);
  const home = state.stats.gulls;
  const away = state.stats.foxes;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(248,249,250,0.9)';
  ctx.fillText(
    `Shots ${home.shots} – ${away.shots}   ·   Passes ${home.passes} – ${away.passes}   ·   Goals ${home.goals + away.goals}`,
    CANVAS_W / 2,
    268,
  );
  ctx.fillStyle = '#06d6a0';
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - 110, 300, 220, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#083f3d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('▶  PLAY AGAIN', CANVAS_W / 2, 325);
  ctx.fillStyle = 'rgba(248,249,250,0.75)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click PLAY AGAIN for a fresh 2:00 match', CANVAS_W / 2, 372);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16,24,40,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', CANVAS_W / 2, 220);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press P to resume', CANVAS_W / 2, 262);
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawSky(ctx, state.time);
  drawStands(ctx, state);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  drawBottomLines(ctx);
  if (state.restartTimer > 0 && state.restartNote) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(248,249,250,0.9)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.restartNote, CANVAS_W / 2, 120);
  }
  if (state.goalBanner > 0) drawGoalBanner(ctx, state);
  if (state.screen === 'menu') drawMenu(ctx, state);
  if (state.screen === 'fulltime') drawFullTime(ctx, state);
  if (state.paused && state.screen === 'play') drawPaused(ctx);
}

