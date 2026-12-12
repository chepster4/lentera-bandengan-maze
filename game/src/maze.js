// Maze generation and route-finding for Lentera Bandengan.
// The maze is a tile grid: odd coordinates are rooms, even coordinates are
// walls or carved doorways. A recursive-backtracker carves a perfect maze,
// then a few extra walls are knocked through ("braiding") so wrong turns
// loop back instead of always dead-ending — but the brass key still forces
// one real detour, because the carved door blocks the only short route.

import { makeRng, shuffle } from './random.js';

export const TILE = { WALL: 0, FLOOR: 1 };

export function tileIndex(maze, x, y) {
  return y * maze.width + x;
}

export function isFloor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height &&
    maze.tiles[tileIndex(maze, x, y)] === TILE.FLOOR;
}

function carvePerfectMaze(rng, cols, rows, tiles, width) {
  const visited = new Uint8Array(cols * rows);
  const stack = [[0, rows - 1]];
  visited[(rows - 1) * cols] = 1;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny * cols + nx]) {
        options.push([nx, ny, dx, dy]);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [nx, ny, dx, dy] = options[Math.floor(rng() * options.length)];
    // Knock through the wall tile between the two rooms.
    tiles[(2 * cy + 1 + dy) * width + (2 * cx + 1 + dx)] = TILE.FLOOR;
    visited[ny * cols + nx] = 1;
    stack.push([nx, ny]);
  }
}

function braidLoops(rng, maze, braidChance) {
  // Open a few interior walls that separate two floors, making loops.
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (maze.tiles[tileIndex(maze, x, y)] !== TILE.WALL) continue;
      const horizontal = isFloor(maze, x - 1, y) && isFloor(maze, x + 1, y);
      const vertical = isFloor(maze, x, y - 1) && isFloor(maze, x, y + 1);
      if ((horizontal || vertical) && rng() < braidChance) {
        maze.tiles[tileIndex(maze, x, y)] = TILE.FLOOR;
      }
    }
  }
}

// Breadth-first distances over floor tiles; `blocked` is an optional
// "x,y" tile treated as a wall (the locked door).
export function bfsDistances(maze, from, blockedKey) {
  const dist = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = [from];
  dist[tileIndex(maze, from.x, from.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const { x, y } = queue[head];
    const d = dist[tileIndex(maze, x, y)];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!isFloor(maze, nx, ny)) continue;
      if (blockedKey === nx + ',' + ny) continue;
      const idx = tileIndex(maze, nx, ny);
      if (dist[idx] !== -1) continue;
      dist[idx] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// Shortest tile path from `from` to `to`, or null when unreachable.
// Used by click-to-walk mouse control.
export function bfsPath(maze, from, to, blockedKey) {
  const prev = new Map();
  const seen = new Set([from.x + ',' + from.y]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) {
      const path = [cur];
      let key = cur.x + ',' + cur.y;
      while (prev.has(key)) {
        const p = prev.get(key);
        path.push(p);
        key = p.x + ',' + p.y;
      }
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = nx + ',' + ny;
      if (!isFloor(maze, nx, ny) || seen.has(key) || key === blockedKey) continue;
      seen.add(key);
      prev.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function solutionPath(maze) {
  return bfsPath(maze, maze.start, maze.exit, null) || [];
}

function placeDoorAndKey(rng, maze) {
  const path = solutionPath(maze);
  // The door sits on the solution route, a little past halfway, on a
  // doorway tile (even coordinate) so it reads as a gate in a wall gap.
  let door = null;
  for (let i = Math.floor(path.length * 0.55); i < path.length - 2; i++) {
    const t = path[i];
    if (t.x % 2 === 0 || t.y % 2 === 0) { door = t; break; }
  }
  if (!door) door = path[Math.floor(path.length * 0.6)];
  maze.door = { x: door.x, y: door.y, open: false };

  // The key hides in a far room that stays reachable with the door shut:
  // the detour is the level's real puzzle, so pick a deep dead end.
  const dist = bfsDistances(maze, maze.start, door.x + ',' + door.y);
  const candidates = [];
  for (let y = 1; y < maze.height - 1; y += 2) {
    for (let x = 1; x < maze.width - 1; x += 2) {
      const d = dist[tileIndex(maze, x, y)];
      if (d < 8) continue;
      if ((x === maze.start.x && y === maze.start.y) ||
          (x === maze.exit.x && y === maze.exit.y)) continue;
      let exits = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (isFloor(maze, x + dx, y + dy)) exits++;
      }
      candidates.push({ x, y, d, deadEnd: exits === 1 });
    }
  }
  candidates.sort((a, b) => (b.deadEnd - a.deadEnd) || (b.d - a.d));
  const shortlist = candidates.slice(0, Math.max(1, Math.min(4, candidates.length)));
  const key = shortlist[Math.floor(rng() * shortlist.length)] || { x: 1, y: 1 };
  maze.key = { x: key.x, y: key.y, taken: false };
  maze.solutionLength = path.length;
}

function scatter(rng, maze, count, avoid) {
  const spots = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (!isFloor(maze, x, y)) continue;
      const key = x + ',' + y;
      if (avoid.has(key)) continue;
      if (Math.abs(x - maze.start.x) + Math.abs(y - maze.start.y) < 5) continue;
      spots.push({ x, y });
    }
  }
  shuffle(rng, spots);
  const chosen = [];
  for (const spot of spots) {
    if (chosen.length >= count) break;
    if (chosen.some((c) => Math.abs(c.x - spot.x) + Math.abs(c.y - spot.y) < 4)) continue;
    chosen.push(spot);
    avoid.add(spot.x + ',' + spot.y);
  }
  return chosen;
}

export function generateMaze(level, seed) {
  const rng = makeRng(seed);
  const width = level.cols * 2 + 1;
  const height = level.rows * 2 + 1;
  const tiles = new Uint8Array(width * height);
  for (let cy = 0; cy < level.rows; cy++) {
    for (let cx = 0; cx < level.cols; cx++) {
      tiles[(2 * cy + 1) * width + (2 * cx + 1)] = TILE.FLOOR;
    }
  }
  const maze = {
    width,
    height,
    tiles,
    start: { x: 1, y: height - 2 },
    exit: { x: width - 2, y: 1 },
    door: null,
    key: null,
    traps: [],
    fireflies: [],
    solutionLength: 0,
  };
  carvePerfectMaze(rng, level.cols, level.rows, tiles, width);
  braidLoops(rng, maze, level.braid);
  placeDoorAndKey(rng, maze);

  const avoid = new Set([
    maze.start.x + ',' + maze.start.y,
    maze.exit.x + ',' + maze.exit.y,
    maze.door.x + ',' + maze.door.y,
    maze.key.x + ',' + maze.key.y,
  ]);
  maze.traps = scatter(rng, maze, level.traps, avoid)
    .map((t) => ({ x: t.x, y: t.y, sprung: false }));
  maze.fireflies = scatter(rng, maze, level.fireflies, avoid)
    .map((t) => ({ x: t.x, y: t.y, taken: false }));
  return maze;
}
