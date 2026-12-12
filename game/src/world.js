// Run state and simulation for Lentera Bandengan: the lantern-bearer,
// oil that burns down as you walk, the key-and-door detour, tar traps that
// cost oil, firefly jars that buy it back, and the explored-map memory.

import { LEVELS, TUNING } from './config.js';
import { generateMaze, isFloor, bfsPath } from './maze.js';

export function createRun(seedBase) {
  return {
    phase: 'title',           // title | playing | levelDone | gameOver | victory
    seedBase,
    levelIndex: 0,
    maze: null,
    player: { x: 1.5, y: 1.5, faceX: 1, faceY: 0, moving: false, walkPhase: 0 },
    hasKey: false,
    oil: 0,
    oilMax: 1,
    elapsed: 0,               // seconds this level
    totalElapsed: 0,
    steps: 0,
    totalSteps: 0,
    score: 0,
    explored: new Set(),
    trail: [],
    particles: [],
    message: '',
    messageUntil: 0,
    flash: 0,                 // red vignette timer after a trap
    shake: 0,
    clickPath: null,
    levelResults: [],
    time: 0,                  // animation clock
    lastTile: '',
  };
}

export function startLevel(run, levelIndex) {
  const level = LEVELS[levelIndex];
  run.levelIndex = levelIndex;
  run.maze = generateMaze(level, run.seedBase + levelIndex * 7919);
  run.player.x = run.maze.start.x + 0.5;
  run.player.y = run.maze.start.y + 0.5;
  run.player.faceX = 1;
  run.player.faceY = 0;
  run.hasKey = false;
  run.oil = level.oil;
  run.oilMax = level.oil;
  run.elapsed = 0;
  run.steps = 0;
  run.explored = new Set();
  run.trail = [{ x: run.player.x, y: run.player.y }];
  run.particles = [];
  run.clickPath = null;
  run.flash = 0;
  run.shake = 0;
  run.lastTile = run.maze.start.x + ',' + run.maze.start.y;
  revealAround(run);
  say(run, 'Level ' + (levelIndex + 1) + ' — ' + level.name +
    ': cari kunci kuningan, buka pintu ukir, capai gapura hijau!');
  run.phase = 'playing';
}

export function say(run, text, seconds) {
  run.message = text;
  run.messageUntil = run.time + (seconds || 4.5);
}

function revealAround(run) {
  const maze = run.maze;
  const r = TUNING.revealRadius;
  const cx = Math.floor(run.player.x);
  const cy = Math.floor(run.player.y);
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      const dx = x + 0.5 - run.player.x;
      const dy = y + 0.5 - run.player.y;
      if (dx * dx + dy * dy <= r * r) run.explored.add(x + ',' + y);
    }
  }
}

function blockedAt(run, x, y) {
  const maze = run.maze;
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (!isFloor(maze, tx, ty)) return true;
  if (!maze.door.open && tx === maze.door.x && ty === maze.door.y) return true;
  return false;
}

function collides(run, x, y) {
  const r = TUNING.playerRadius;
  return blockedAt(run, x - r, y - r) || blockedAt(run, x + r, y - r) ||
    blockedAt(run, x - r, y + r) || blockedAt(run, x + r, y + r);
}

function burst(run, x, y, colour, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    run.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 0.6,
      life: 0.55 + Math.random() * 0.6,
      age: 0,
      colour,
      size: 0.05 + Math.random() * 0.07,
    });
  }
}

export function setClickTarget(run, tileX, tileY) {
  if (run.phase !== 'playing') return;
  const maze = run.maze;
  const from = { x: Math.floor(run.player.x), y: Math.floor(run.player.y) };
  const blocked = maze.door.open ? null : maze.door.x + ',' + maze.door.y;
  let path = bfsPath(maze, from, { x: tileX, y: tileY }, blocked);
  if (!path && !maze.door.open && tileX === maze.door.x && tileY === maze.door.y) {
    // Clicking the locked door walks up to it, so the hint can fire.
    path = bfsPath(maze, from, { x: tileX, y: tileY }, null);
    if (path) path = path.slice(0, -1);
  }
  if (path && path.length > 1) run.clickPath = path.slice(1);
}

function movePlayer(run, input, dt, events) {
  let dx = input.x;
  let dy = input.y;
  if (dx !== 0 || dy !== 0) {
    run.clickPath = null; // keyboard always wins over a click route
  } else if (run.clickPath && run.clickPath.length > 0) {
    const target = run.clickPath[0];
    const tx = target.x + 0.5 - run.player.x;
    const ty = target.y + 0.5 - run.player.y;
    if (Math.abs(tx) < 0.08 && Math.abs(ty) < 0.08) {
      run.clickPath.shift();
    } else {
      // Steer straight at the next tile centre; axis-separated collision
      // below slides along walls, so corners never trap the bearer.
      dx = tx;
      dy = ty;
    }
  }
  run.player.moving = dx !== 0 || dy !== 0;
  if (!run.player.moving) return;

  const len = Math.hypot(dx, dy) || 1;
  const speed = input.sprint ? TUNING.sprintSpeed : TUNING.playerSpeed;
  const vx = (dx / len) * speed;
  const vy = (dy / len) * speed;
  run.player.faceX = dx / len;
  run.player.faceY = dy / len;

  // Axis-separated movement gives wall sliding, so corridors feel forgiving.
  const nx = run.player.x + vx * dt;
  if (!collides(run, nx, run.player.y)) run.player.x = nx;
  const ny = run.player.y + vy * dt;
  if (!collides(run, run.player.x, ny)) run.player.y = ny;

  run.player.walkPhase += dt * (input.sprint ? 13 : 9);
  if (input.sprint) run.oil -= dt * 0.9; // sprinting burns extra oil

  const tileKey = Math.floor(run.player.x) + ',' + Math.floor(run.player.y);
  if (tileKey !== run.lastTile) {
    run.lastTile = tileKey;
    run.steps++;
    run.trail.push({ x: run.player.x, y: run.player.y });
    if (run.trail.length > 900) run.trail.shift();
    events.push('step');
  }
  revealAround(run);
}

function checkPickups(run, events) {
  const maze = run.maze;
  const px = Math.floor(run.player.x);
  const py = Math.floor(run.player.y);

  if (!maze.key.taken && px === maze.key.x && py === maze.key.y) {
    maze.key.taken = true;
    run.hasKey = true;
    run.score += TUNING.keyScore;
    burst(run, px + 0.5, py + 0.5, '#ffd94d', 26, 2.4);
    say(run, 'Kunci kuningan dapat! Sekarang buka pintu ukir merah.');
    events.push('key');
  }

  for (const jar of maze.fireflies) {
    if (!jar.taken && px === jar.x && py === jar.y) {
      jar.taken = true;
      run.oil = Math.min(run.oilMax, run.oil + TUNING.fireflyOilBonus);
      run.score += TUNING.fireflyScore;
      burst(run, px + 0.5, py + 0.5, '#7df9ff', 18, 1.8);
      say(run, 'Kunang-kunang! Minyak lentera +' + TUNING.fireflyOilBonus + ' detik.');
      events.push('firefly');
    }
  }

  for (const trap of maze.traps) {
    if (!trap.sprung && px === trap.x && py === trap.y) {
      trap.sprung = true;
      run.oil -= TUNING.trapOilPenalty;
      run.flash = 0.55;
      run.shake = 0.35;
      burst(run, px + 0.5, py + 0.5, '#b04dff', 22, 2.0);
      say(run, 'Genangan tar! Minyak terbakar −' + TUNING.trapOilPenalty + ' detik.');
      events.push('trap');
    }
  }

  // Standing next to the carved door: open it with the key, else hint.
  const door = maze.door;
  const nearDoor = Math.abs(px - door.x) + Math.abs(py - door.y) === 1;
  if (!door.open && nearDoor) {
    if (run.hasKey) {
      door.open = true;
      run.hasKey = false;
      run.score += TUNING.doorScore;
      burst(run, door.x + 0.5, door.y + 0.5, '#ffb340', 30, 2.6);
      say(run, 'Pintu ukir terbuka! Jalan ke gapura hijau bebas.');
      events.push('door');
    } else if (run.time > run.messageUntil - 3.4) {
      say(run, 'Pintu ukir terkunci — cari kunci kuningan dulu.', 2.2);
      events.push('locked');
    }
  }

  if (px === maze.exit.x && py === maze.exit.y) {
    finishLevel(run, events);
  }
}

function finishLevel(run, events) {
  const oilBonus = Math.max(0, Math.round(run.oil)) * TUNING.oilScorePerSecond;
  run.score += TUNING.exitScore + oilBonus;
  run.totalElapsed += run.elapsed;
  run.totalSteps += run.steps;
  run.levelResults.push({
    level: run.levelIndex + 1,
    name: LEVELS[run.levelIndex].name,
    time: run.elapsed,
    steps: run.steps,
    oilLeft: Math.max(0, run.oil),
  });
  burst(run, run.maze.exit.x + 0.5, run.maze.exit.y + 0.5, '#3dff9e', 60, 3.4);
  burst(run, run.maze.exit.x + 0.5, run.maze.exit.y + 0.5, '#ffd94d', 40, 2.4);
  events.push('exit');
  run.phase = run.levelIndex >= LEVELS.length - 1 ? 'victory' : 'levelDone';
}

export function updateRun(run, input, dt) {
  const events = [];
  run.time += dt;
  for (const p of run.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.2 * dt;
  }
  run.particles = run.particles.filter((p) => p.age < p.life);
  if (run.flash > 0) run.flash -= dt;
  if (run.shake > 0) run.shake -= dt;
  if (run.phase !== 'playing') return events;

  run.elapsed += dt;
  run.oil -= dt;
  movePlayer(run, input, dt, events);
  checkPickups(run, events);

  if (run.oil <= 0 && run.phase === 'playing') {
    run.oil = 0;
    run.phase = 'gameOver';
    events.push('dark');
  }
  return events;
}

export function exploredPercent(run) {
  if (!run.maze) return 0;
  let floors = 0;
  for (let i = 0; i < run.maze.tiles.length; i++) {
    if (run.maze.tiles[i] === 1) floors++;
  }
  let seen = 0;
  for (const key of run.explored) {
    const [x, y] = key.split(',').map(Number);
    if (isFloor(run.maze, x, y)) seen++;
  }
  return floors === 0 ? 0 : Math.round((seen / floors) * 100);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' +
    String(s % 60).padStart(2, '0');
}
