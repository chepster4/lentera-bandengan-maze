# Lentera Bandengan

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/chepster4/lentera-bandengan-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/chepster4/lentera-bandengan-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A complete, original maze game for the make.fun **Make the best maze game**
bounty: a night-market labyrinth on the Jepara coast of Central Java. You
carry a lantern through five ever-larger mazes — fetch the brass key, open
the carved teak door, and reach the glowing green gapura gate before your
lantern oil burns out.

## How it plays

- **Maze you can see** — carved teak walls against dark stone corridors,
  your gold footprint trail behind you, night fog beyond the lantern light.
- **Way out worth finding** — the green gapura gate glows with a beacon of
  light and a `KELUAR · EXIT` sign, visible across the maze.
- **Map that fills as you go** — the sidebar minimap lights up every
  corridor you explore, with your trail, the key, the door and the exit
  star, plus an explored percentage.
- **Timed and counted run** — HUD shows level, elapsed time, steps, score
  and the lantern-oil gauge counting down.
- **Depth** — 5 levels (`Pasar Malam` → `Gapura Agung`) with bigger mazes,
  a key-and-door detour that changes your route, tar puddles that burn
  8 seconds of oil, firefly jars that buy 6 seconds back, and a sprint
  that trades oil for speed. Wrong turns cost oil, so they cost the run.
- **Controls** — WASD / arrow keys to walk, Shift to sprint, click any
  corridor to pathfind there, R to restart, M to mute. Synthesized
  WebAudio sounds, no assets, no network, no libraries.

## Layout

- `game/index.html` — the page (canvas + module entry)
- `game/src/config.js` — levels, palette, tuning
- `game/src/maze.js` — maze generation, key/door placement, BFS routes
- `game/src/world.js` — run simulation: movement, oil, pickups, traps
- `game/src/render.js` — all Canvas 2D drawing, minimap, HUD, overlays
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized sound kit
- `game/src/shots.js` — deterministic screenshot states (`?shot=cover` …)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

Serve `game/` with any static server and open `index.html` in desktop
Chrome. License: MIT.
