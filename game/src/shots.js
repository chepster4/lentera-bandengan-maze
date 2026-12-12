// Deterministic screenshot states (?shot=cover|key|gapura|menang).
// Each one builds a real mid-run moment from the game's own simulation —
// a walked trail, a minimap filled by exploring, oil partly burned — then
// freezes the animation clock so the render is reproducible.

import { TUNING } from './config.js';
import { bfsDistances, bfsPath, isFloor } from './maze.js';
import { say, startLevel } from './world.js';

function revealDisc(run, cx, cy, radius) {
  const maze = run.maze;
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= radius * radius) run.explored.add(x + ',' + y);
    }
  }
}

// Walk the bearer along a tile path, leaving the gold trail and filling
// the minimap exactly as real play would.
function walkAlong(run, path) {
  run.trail = [];
  for (const tile of path) {
    run.trail.push({ x: tile.x + 0.5, y: tile.y + 0.5 });
    revealDisc(run, tile.x + 0.5, tile.y + 0.5, TUNING.revealRadius);
  }
  const last = path[path.length - 1];
  run.player.x = last.x + 0.5;
  run.player.y = last.y + 0.5;
  run.player.moving = true;
  run.player.walkPhase = 2.2;
  const prev = path[path.length - 2] || last;
  run.player.faceX = Math.sign(last.x - prev.x) || 1;
  run.player.faceY = Math.sign(last.y - prev.y);
}

// Also reveal a share of the maze by walking distance from the start, so
// the minimap looks like a real explored region with branches, not a line.
function revealByDistance(run, share) {
  const maze = run.maze;
  const dist = bfsDistances(maze, maze.start, null);
  let max = 0;
  for (const d of dist) if (d > max) max = d;
  const limit = max * share;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const d = dist[y * maze.width + x];
      if (d >= 0 && d <= limit) run.explored.add(x + ',' + y);
    }
  }
  const rim = [];
  for (const key of run.explored) {
    const [x, y] = key.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < maze.width && ny < maze.height &&
          !isFloor(maze, nx, ny)) rim.push(nx + ',' + ny);
    }
  }
  for (const key of rim) run.explored.add(key);
}

function sparkle(run, cx, cy, colour, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.4;
    run.particles.push({
      x: cx + Math.cos(angle) * (0.5 + (i % 3) * 0.35),
      y: cy + Math.sin(angle) * (0.5 + (i % 3) * 0.35),
      vx: 0, vy: 0, life: 10, age: i * 0.05, colour,
      size: 0.07 + (i % 3) * 0.02,
    });
  }
}

function coverShot(run) {
  startLevel(run, 2); // Dermaga Tua — a big readable maze
  const maze = run.maze;
  const toKey = bfsPath(maze, maze.start, maze.key,
    maze.door.x + ',' + maze.door.y);
  const walked = toKey.slice(0, Math.floor(toKey.length * 0.62));
  walkAlong(run, walked);
  revealByDistance(run, 0.52);
  run.elapsed = 84;
  run.steps = 137;
  run.oil = 82;
  run.score = 1450;
  run.time = 2.35;
  say(run, 'Kunci kuningan berkilau di ujung gang — pintu merah menunggu.', 999);
}

function keyDoorShot(run) {
  startLevel(run, 3); // Kebun Kelapa, key in hand, at the carved door
  const maze = run.maze;
  maze.key.taken = true;
  run.hasKey = true;
  const toDoor = bfsPath(maze, maze.start, maze.door, null);
  walkAlong(run, toDoor.slice(0, -1));
  revealByDistance(run, 0.66);
  run.elapsed = 132;
  run.steps = 214;
  run.oil = 71;
  run.score = 2680;
  run.time = 4.1;
  sparkle(run, maze.door.x + 0.5, maze.door.y + 0.5, '#ffd94d', 14);
  say(run, 'Kunci kuningan di tangan — pintu ukir merah di depan!', 999);
}

function gapuraShot(run) {
  startLevel(run, 1); // Gang Ukir, door open, gapura in sight
  const maze = run.maze;
  maze.key.taken = true;
  maze.door.open = true;
  const route = bfsPath(maze, maze.start, maze.exit, null);
  walkAlong(run, route.slice(0, -10));
  revealByDistance(run, 0.88);
  run.elapsed = 96;
  run.steps = 168;
  run.oil = 38;
  run.score = 3120;
  run.time = 5.6;
  sparkle(run, maze.exit.x + 0.5, maze.exit.y + 0.5, '#3dff9e', 18);
  sparkle(run, maze.exit.x + 0.5, maze.exit.y + 0.5, '#ffd94d', 10);
  say(run, 'Gapura hijau di depan mata — minyak tinggal sedikit!', 999);
}

function victoryShot(run) {
  startLevel(run, 4); // Gapura Agung behind the victory panel
  const maze = run.maze;
  maze.key.taken = true;
  maze.door.open = true;
  const route = bfsPath(maze, maze.start, maze.exit, null);
  walkAlong(run, route);
  revealByDistance(run, 1);
  run.elapsed = 151;
  run.steps = 286;
  run.oil = 44;
  run.score = 9840;
  run.totalElapsed = 612;
  run.totalSteps = 1047;
  run.time = 7.2;
  run.levelResults = [
    { level: 1, name: 'Pasar Malam', time: 78, steps: 121, oilLeft: 41 },
    { level: 2, name: 'Gang Ukir', time: 96, steps: 168, oilLeft: 38 },
    { level: 3, name: 'Dermaga Tua', time: 118, steps: 204, oilLeft: 52 },
    { level: 4, name: 'Kebun Kelapa', time: 169, steps: 268, oilLeft: 29 },
    { level: 5, name: 'Gapura Agung', time: 151, steps: 286, oilLeft: 44 },
  ];
  sparkle(run, maze.exit.x + 0.5, maze.exit.y + 0.5, '#3dff9e', 22);
  run.phase = 'victory';
}

export function applyShot(run, name) {
  if (name === 'cover') coverShot(run);
  else if (name === 'key') keyDoorShot(run);
  else if (name === 'gapura') gapuraShot(run);
  else if (name === 'menang') victoryShot(run);
  else return false;
  return true;
}
