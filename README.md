# TIDEBREAK CUP

[![Competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/melatim80186/makefun-best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/melatim80186/makefun-best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**5 v 5 · 2-minute matches · passing, pressing, shooting, stamina · 2 teams, 10 players, 1 cup.**

An original 5-a-side soccer game played at golden hour on a harbour-side
pitch. You are the **Tidebreak Gulls** in teal; the **Ember Foxes** in
orange are run by the computer. Shape the move: passes lead the receiver,
a well-timed through-ball beats the press, and sprinting drains a stamina
bar that refills faster off the ball.

## Play it

Serve `game/` with any static server and open `game/index.html` in a
desktop browser — no build step, no network, no files outside `game/`.

```sh
cd game && python3 -m http.server 8080
```

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the ringed player |
| X | Pass (or click a teammate to pass to them) |
| SPACE (hold, release) | Shoot — hold longer for more power (or click toward the goal) |
| SHIFT | Sprint — drains stamina, refills faster off the ball |
| P | Pause / resume |
| ENTER / click | Kick off, play again |

## The match

- 2:00 on the clock, counting down. Scoreboard top-centre shows both
  team names, the score and the clock.
- Goals trigger a GOAL! banner, confetti, a jumping crowd and a cheer,
  then a kickoff to the team that conceded.
- The ball has real physics: passes travel with a lead on the runner,
  shots rise (the ball grows and its shadow shrinks while airborne),
  friction slows the ball, and a ball out of bounds restarts play from
  the touchline — nothing soft-locks.
- Computer teammates make runs off the ball. Computer opponents press,
  tackle, pass and shoot. The goalkeeper covers the goal mouth and rushes
  a loose ball heading for goal.
- At 00:00 the FULL TIME screen shows the final score, the result line
  and match stats, with a Play Again button that fully resets the match.

## Structure

One file per clear job, all plain canvas 2D, all art drawn in code, all
sounds synthesised with Web Audio (kick, whistle, cheer, goal horn — no
audio files):

- `game/src/config.js` — constants, teams, formations, palette
- `game/src/input.js` — keyboard and mouse input
- `game/src/world.js` — match state, ball and player physics
- `game/src/ai.js` — team computer behaviour and tactics
- `game/src/render.js` — scene painting and the heads-up display
- `game/src/sound.js` — sound synthesis
- `game/src/shots.js` — staged screenshot scenes from real game state
- `game/src/main.js` — main loop and screen control
- `main.ts` — the hand-in program (Node standard library only)

## Screenshots

Four real renders of the game's own code (`?scene=start|play|goal|end`):
kickoff at 0-0, mid-attack with a pass travelling, the GOAL! moment at
1-0, and the FULL TIME screen. The first file by name is the cover.

## License

MIT — see [LICENSE](LICENSE).
