// All drawing for Lentera Bandengan (Canvas 2D, no assets): the teak-walled
// night-market maze, the lantern-bearer and her warm pool of light, the
// glowing green gapura exit, the minimap that fills as you explore, the
// HUD (time / steps / level / lantern oil) and the menu overlays.

import { LEVELS, PALETTE, TUNING, VIEW } from './config.js';
import { isFloor } from './maze.js';
import { exploredPercent, formatClock } from './world.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: VIEW.width, h: 78 },
  mazeArea: { x: 22, y: 92, w: 862, h: 686 },
  sidebar: { x: 902, y: 92, w: 356, h: 686 },
};

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill || PALETTE.panel;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour;
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function mazeGeometry(maze) {
  const area = LAYOUT.mazeArea;
  const tile = Math.min(area.w / maze.width, area.h / maze.height);
  return {
    tile,
    ox: area.x + (area.w - tile * maze.width) / 2,
    oy: area.y + (area.h - tile * maze.height) / 2,
  };
}

function drawNightSky(ctx, run) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#10173d');
  grad.addColorStop(0.55, PALETTE.night);
  grad.addColorStop(1, PALETTE.nightDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Deterministic stars.
  ctx.fillStyle = 'rgba(255,244,200,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % VIEW.width;
    const y = (i * 97.7) % 300;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(run.time * 1.4 + i));
    ctx.globalAlpha = twinkle * 0.75;
    ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
  }
  ctx.globalAlpha = 1;
}

function drawLanternIcon(ctx, x, y, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    halo.addColorStop(0, 'rgba(255,205,90,0.75)');
    halo.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.lineTo(7, -13);
  ctx.moveTo(0, -13);
  ctx.lineTo(0, -18);
  ctx.stroke();
  const body = ctx.createLinearGradient(0, -12, 0, 14);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.5, '#ffd94d');
  body.addColorStop(1, '#ff9d2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 1, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,80,20,0.85)';
  ctx.lineWidth = 1.6;
  for (const fx of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.ellipse(0, 1, Math.abs(fx) + 2.5, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-7, 13, 14, 3.4);
  ctx.restore();
}

function drawTopBar(ctx, run) {
  ctx.fillStyle = 'rgba(10,14,38,0.92)';
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.topBar.h);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, LAYOUT.topBar.h - 3, VIEW.width, 3);

  drawLanternIcon(ctx, 42, 40, 1.15, true);
  text(ctx, 'LENTERA BANDENGAN', 72, 30, 31, PALETTE.lantern, 'left', '900');
  text(ctx, 'labirin pasar malam pesisir Jepara', 74, 58, 15, PALETTE.muted, 'left', '600');

  const level = LEVELS[run.levelIndex];
  const stats = [
    ['LEVEL', (run.levelIndex + 1) + '/5 · ' + level.name, PALETTE.ink],
    ['WAKTU / TIME', formatClock(run.elapsed), PALETTE.ink],
    ['LANGKAH / STEPS', String(run.steps), PALETTE.ink],
    ['SKOR / SCORE', run.score.toLocaleString('id-ID'), PALETTE.gold],
  ];
  let x = 560;
  for (const [label, value, colour] of stats) {
    text(ctx, label, x, 24, 13, PALETTE.muted, 'left', '800');
    text(ctx, value, x, 54, label === 'LEVEL' ? 21 : 28, colour, 'left', '900');
    x += label === 'LEVEL' ? 252 : 168;
  }
}

function drawFloorAndWalls(ctx, run, geo) {
  const maze = run.maze;
  const { tile, ox, oy } = geo;
  // Stone court beneath the whole maze.
  panel(ctx, ox - 12, oy - 12, tile * maze.width + 24, tile * maze.height + 24, '#0d1330');

  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const px = ox + x * tile;
      const py = oy + y * tile;
      if (isFloor(maze, x, y)) {
        const seen = run.explored.has(x + ',' + y);
        ctx.fillStyle = seen
          ? ((x + y) % 2 === 0 ? PALETTE.floorSeen : '#232e63')
          : ((x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB);
        ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
        if (seen && (x * 7 + y * 13) % 11 === 0) {
          ctx.fillStyle = 'rgba(255,217,77,0.16)';
          ctx.beginPath();
          ctx.arc(px + tile / 2, py + tile / 2, tile * 0.09, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  // Trail of dotted gold footprints — where you have already walked.
  ctx.fillStyle = 'rgba(255,217,77,0.85)';
  for (let i = 0; i < run.trail.length; i += 2) {
    const p = run.trail[i];
    ctx.beginPath();
    ctx.arc(ox + p.x * tile, oy + p.y * tile, Math.max(2.2, tile * 0.10), 0, Math.PI * 2);
    ctx.fill();
  }
  // Carved teak walls: warm blocks that read instantly against the floor.
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (isFloor(maze, x, y)) continue;
      const px = ox + x * tile;
      const py = oy + y * tile;
      const shade = ((x * 31 + y * 17) % 5) / 5;
      ctx.fillStyle = PALETTE.wallDark;
      ctx.fillRect(px, py + tile * 0.16, tile + 0.5, tile * 0.84 + 0.5);
      const face = ctx.createLinearGradient(px, py, px, py + tile);
      face.addColorStop(0, shade > 0.6 ? '#d18a45' : PALETTE.wallTop);
      face.addColorStop(1, PALETTE.wallFace);
      ctx.fillStyle = face;
      roundRect(ctx, px + 0.7, py + 0.7, tile - 1.4, tile * 0.86, Math.min(5, tile * 0.18));
      ctx.fill();
      // Jepara carving: a small spiral notch on some blocks.
      if ((x * 13 + y * 29) % 7 === 0 && tile > 15) {
        ctx.strokeStyle = 'rgba(110,63,28,0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px + tile / 2, py + tile * 0.44, tile * 0.17, 0.4, Math.PI * 1.75);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + tile / 2, py + tile * 0.44, tile * 0.08, Math.PI, Math.PI * 2.6);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,230,180,0.35)';
      ctx.fillRect(px + 1.5, py + 1.5, tile - 3, 2);
    }
  }
}

function drawGapuraExit(ctx, run, geo) {
  const maze = run.maze;
  const { tile, ox, oy } = geo;
  const cx = ox + (maze.exit.x + 0.5) * tile;
  const cy = oy + (maze.exit.y + 0.5) * tile;
  const pulse = 0.5 + 0.5 * Math.sin(run.time * 3.2);
  const s = tile * 1.95;

  // Beacon of light so the way out is findable from anywhere.
  const beam = ctx.createLinearGradient(cx, cy - s * 2.6, cx, cy);
  beam.addColorStop(0, 'rgba(61,255,158,0)');
  beam.addColorStop(1, 'rgba(61,255,158,' + (0.20 + pulse * 0.14) + ')');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.34, cy);
  ctx.lineTo(cx - s * 0.10, cy - s * 2.6);
  ctx.lineTo(cx + s * 0.10, cy - s * 2.6);
  ctx.lineTo(cx + s * 0.34, cy);
  ctx.closePath();
  ctx.fill();

  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.7);
  halo.addColorStop(0, 'rgba(61,255,158,' + (0.42 + pulse * 0.2) + ')');
  halo.addColorStop(1, 'rgba(61,255,158,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing ring on the exit tile.
  ctx.strokeStyle = 'rgba(61,255,158,' + (0.55 + pulse * 0.45) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, tile * (0.52 + pulse * 0.14), 0, Math.PI * 2);
  ctx.stroke();

  // Split gate (gapura): two stepped pillars and a tiered roof.
  ctx.save();
  ctx.translate(cx, cy + s * 0.52);
  for (const side of [-1, 1]) {
    const px = side * s * 0.30;
    for (let tier = 0; tier < 4; tier++) {
      const w = s * (0.30 - tier * 0.045);
      const h = s * 0.26;
      const ty = -tier * h;
      ctx.fillStyle = tier % 2 === 0 ? PALETTE.exitDeep : '#0b7a47';
      roundRect(ctx, px - w / 2, ty - h, w, h + 1, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,255,220,0.5)';
      ctx.fillRect(px - w / 2 + 2, ty - h + 2, w - 4, 2.4);
    }
  }
  // Glowing doorway between the pillars.
  const doorGrad = ctx.createLinearGradient(0, -s * 1.05, 0, 0);
  doorGrad.addColorStop(0, '#d8ffe9');
  doorGrad.addColorStop(1, PALETTE.exit);
  ctx.fillStyle = doorGrad;
  roundRect(ctx, -s * 0.17, -s * 1.02, s * 0.34, s * 1.02, s * 0.15);
  ctx.fill();
  // Tiered roof slabs.
  for (let tier = 0; tier < 3; tier++) {
    const w = s * (1.06 - tier * 0.24);
    const y = -s * (1.04 + tier * 0.17);
    ctx.fillStyle = tier === 1 ? PALETTE.gold : PALETTE.exitDeep;
    ctx.beginPath();
    ctx.moveTo(-w / 2, y);
    ctx.lineTo(-w / 2 + s * 0.10, y - s * 0.15);
    ctx.lineTo(w / 2 - s * 0.10, y - s * 0.15);
    ctx.lineTo(w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, -s * 1.62, s * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Label pill — the exit must read at a glance, even shrunk.
  const label = 'KELUAR · EXIT ▸';
  ctx.font = '900 17px ' + FONT;
  const w = ctx.measureText(label).width + 26;
  const lx = Math.max(LAYOUT.mazeArea.x + 6, cx - w - s * 0.72);
  const ly = Math.max(oy + 6, cy - s * 1.18);
  ctx.save();
  ctx.shadowColor = 'rgba(61,255,158,0.8)';
  ctx.shadowBlur = 12 + pulse * 8;
  roundRect(ctx, lx, ly, w, 30, 15);
  ctx.fillStyle = '#06351f';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, lx, ly, w, 30, 15);
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, label, lx + w / 2, ly + 16, 17, PALETTE.exit, 'center', '900');
}

function drawKey(ctx, run, geo) {
  const maze = run.maze;
  if (maze.key.taken) return;
  const { tile, ox, oy } = geo;
  const bob = Math.sin(run.time * 3.6) * tile * 0.07;
  const cx = ox + (maze.key.x + 0.5) * tile;
  const cy = oy + (maze.key.y + 0.5) * tile + bob;
  const halo = ctx.createRadialGradient(cx, cy, 1, cx, cy, tile * 1.15);
  halo.addColorStop(0, 'rgba(255,217,77,0.55)');
  halo.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.6);
  ctx.strokeStyle = PALETTE.gold;
  ctx.fillStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(3, tile * 0.14);
  ctx.beginPath();
  ctx.arc(-tile * 0.24, 0, tile * 0.21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-tile * 0.05, 0);
  ctx.lineTo(tile * 0.42, 0);
  ctx.stroke();
  ctx.fillRect(tile * 0.24, 0, tile * 0.11, tile * 0.24);
  ctx.fillRect(tile * 0.40, 0, tile * 0.11, tile * 0.32);
  ctx.restore();
  if (tile > 17) {
    text(ctx, 'KUNCI', cx, cy - tile * 0.78, 13, PALETTE.gold, 'center', '900');
  }
}

function drawDoor(ctx, run, geo) {
  const maze = run.maze;
  const { tile, ox, oy } = geo;
  const px = ox + maze.door.x * tile;
  const py = oy + maze.door.y * tile;
  if (maze.door.open) {
    ctx.fillStyle = 'rgba(255,179,64,0.20)';
    ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = 'rgba(255,179,64,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.setLineDash([]);
    return;
  }
  const pulse = 0.5 + 0.5 * Math.sin(run.time * 2.6);
  ctx.save();
  ctx.shadowColor = 'rgba(224,69,58,' + (0.5 + pulse * 0.4) + ')';
  ctx.shadowBlur = 10;
  roundRect(ctx, px + 1, py - tile * 0.16, tile - 2, tile * 1.16, 5);
  ctx.fillStyle = '#8e241d';
  ctx.fill();
  ctx.restore();
  // Vertical carved bars.
  ctx.fillStyle = PALETTE.door;
  for (let i = 0; i < 4; i++) {
    const bx = px + tile * (0.12 + i * 0.24);
    roundRect(ctx, bx, py - tile * 0.10, tile * 0.13, tile * 1.04, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#5e150f';
  ctx.fillRect(px + 1, py + tile * 0.30, tile - 2, tile * 0.13);
  ctx.fillRect(px + 1, py + tile * 0.68, tile - 2, tile * 0.13);
  // Brass padlock.
  const cx = px + tile / 2;
  const cy = py + tile / 2;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(2.4, tile * 0.09);
  ctx.beginPath();
  ctx.arc(cx, cy - tile * 0.10, tile * 0.15, Math.PI, 0);
  ctx.stroke();
  roundRect(ctx, cx - tile * 0.20, cy - tile * 0.10, tile * 0.40, tile * 0.34, 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.fillStyle = '#6e4a00';
  ctx.beginPath();
  ctx.arc(cx, cy + tile * 0.05, tile * 0.055, 0, Math.PI * 2);
  ctx.fill();
  if (tile > 17) {
    text(ctx, 'PINTU TERKUNCI', cx, py - tile * 0.52, 12.5, '#ff9a8a', 'center', '900');
  }
}

function drawTrapsAndFireflies(ctx, run, geo) {
  const maze = run.maze;
  const { tile, ox, oy } = geo;
  for (const trap of maze.traps) {
    const cx = ox + (trap.x + 0.5) * tile;
    const cy = oy + (trap.y + 0.5) * tile;
    ctx.fillStyle = trap.sprung ? 'rgba(90,40,130,0.55)' : 'rgba(140,50,220,0.72)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, tile * 0.42, tile * 0.30, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,170,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const bx = cx + Math.sin(run.time * 2.4 + trap.x * 3 + i * 2.1) * tile * 0.2;
      const by = cy + Math.cos(run.time * 3 + trap.y + i * 1.7) * tile * 0.12;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.8, tile * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
    if (!trap.sprung && tile > 16) {
      text(ctx, '!', cx, cy - tile * 0.52, 16, PALETTE.trap, 'center', '900');
    }
  }
  for (const jar of maze.fireflies) {
    if (jar.taken) continue;
    const cx = ox + (jar.x + 0.5) * tile;
    const cy = oy + (jar.y + 0.5) * tile;
    const halo = ctx.createRadialGradient(cx, cy, 1, cx, cy, tile * 0.85);
    halo.addColorStop(0, 'rgba(125,249,255,0.5)');
    halo.addColorStop(1, 'rgba(125,249,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, tile * 0.85, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const angle = run.time * (1.6 + i * 0.35) + i * 1.7 + jar.x;
      const fx = cx + Math.cos(angle) * tile * 0.20;
      const fy = cy + Math.sin(angle * 1.3) * tile * 0.20;
      ctx.fillStyle = PALETTE.firefly;
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(2, tile * 0.075), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(200,250,255,0.8)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, cx - tile * 0.20, cy - tile * 0.26, tile * 0.40, tile * 0.52, tile * 0.12);
    ctx.stroke();
  }
}

function drawPlayer(ctx, run, geo) {
  const { tile, ox, oy } = geo;
  const px = ox + run.player.x * tile;
  const py = oy + run.player.y * tile;
  const bob = run.player.moving ? Math.abs(Math.sin(run.player.walkPhase)) * tile * 0.08 : 0;
  const flicker = 0.92 + 0.08 * Math.sin(run.time * 11) * Math.sin(run.time * 5.3);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(px, py + tile * 0.40, tile * 0.30, tile * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(px, py - bob);
  const s = tile / 30;
  ctx.scale(s, s);
  const facing = run.player.faceX < -0.2 ? -1 : 1;
  ctx.scale(facing, 1);
  // Teal cloak.
  const cloak = ctx.createLinearGradient(0, -16, 0, 16);
  cloak.addColorStop(0, '#1fb6a6');
  cloak.addColorStop(1, '#0d6e73');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.quadraticCurveTo(13, -6, 12, 14);
  ctx.quadraticCurveTo(0, 18, -12, 14);
  ctx.quadraticCurveTo(-13, -6, 0, -15);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(-11, 9, 22, 3.4);
  // Head and woven hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -15, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b3a';
  ctx.beginPath();
  ctx.arc(2.8, -15.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(0, -21, 14, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9822e';
  ctx.beginPath();
  ctx.ellipse(0, -23.5, 7.5, 4, 0, Math.PI, 0);
  ctx.fill();
  // Arm reaching toward the lantern.
  ctx.strokeStyle = '#0d6e73';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(7, -4);
  ctx.lineTo(17, 2);
  ctx.stroke();
  ctx.restore();

  drawLanternIcon(ctx, px + run.player.faceX * tile * 0.52,
    py + tile * 0.05 - bob, (tile / 34) * flicker, true);
}

function drawLightAndFog(ctx, run, geo) {
  const { tile, ox, oy } = geo;
  const px = ox + run.player.x * tile;
  const py = oy + run.player.y * tile;
  const radius = TUNING.lanternRadius * tile *
    (0.72 + 0.28 * Math.max(0, run.oil / run.oilMax));

  ctx.save();
  ctx.beginPath();
  ctx.rect(LAYOUT.mazeArea.x - 6, LAYOUT.mazeArea.y - 6,
    LAYOUT.mazeArea.w + 12, LAYOUT.mazeArea.h + 12);
  ctx.clip();
  // Warm pool of lantern light.
  ctx.globalCompositeOperation = 'lighter';
  const warm = ctx.createRadialGradient(px, py, 4, px, py, radius);
  warm.addColorStop(0, 'rgba(255,190,80,0.34)');
  warm.addColorStop(0.55, 'rgba(255,160,60,0.14)');
  warm.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
  ctx.globalCompositeOperation = 'source-over';
  // Night fog beyond the lantern — dim, never hiding the maze outright.
  const fog = ctx.createRadialGradient(px, py, radius * 0.55, px, py, radius * 2.05);
  fog.addColorStop(0, 'rgba(4,6,22,0)');
  fog.addColorStop(1, 'rgba(4,6,22,0.52)');
  ctx.fillStyle = fog;
  ctx.fillRect(LAYOUT.mazeArea.x - 6, LAYOUT.mazeArea.y - 6,
    LAYOUT.mazeArea.w + 12, LAYOUT.mazeArea.h + 12);
  ctx.restore();
}

function drawParticles(ctx, run, geo) {
  const { tile, ox, oy } = geo;
  for (const p of run.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(ox + p.x * tile, oy + p.y * tile, Math.max(1.6, p.size * tile), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMinimap(ctx, run) {
  const side = LAYOUT.sidebar;
  const x = side.x;
  const y = side.y;
  const w = side.w;
  panel(ctx, x, y, w, 330);
  text(ctx, 'PETA · MAP', x + 20, y + 28, 20, PALETTE.lantern, 'left', '900');
  text(ctx, 'terisi saat menjelajah', x + 20, y + 54, 14.5, PALETTE.muted, 'left', '600');
  const pct = exploredPercent(run);
  text(ctx, pct + '%', x + w - 20, y + 34, 30, PALETTE.firefly, 'right', '900');
  text(ctx, 'terjelajah', x + w - 20, y + 60, 13, PALETTE.muted, 'right', '600');

  const maze = run.maze;
  const mapX = x + 18;
  const mapY = y + 76;
  const mapW = w - 36;
  const mapH = 236;
  roundRect(ctx, mapX - 6, mapY - 6, mapW + 12, mapH + 12, 10);
  ctx.fillStyle = '#0a0f2c';
  ctx.fill();
  const cell = Math.min(mapW / maze.width, mapH / maze.height);
  const ox = mapX + (mapW - cell * maze.width) / 2;
  const oy = mapY + (mapH - cell * maze.height) / 2;
  for (let ty = 0; ty < maze.height; ty++) {
    for (let tx = 0; tx < maze.width; tx++) {
      if (!run.explored.has(tx + ',' + ty)) continue;
      ctx.fillStyle = isFloor(maze, tx, ty) ? '#3d4fa8' : '#7a4a20';
      ctx.fillRect(ox + tx * cell, oy + ty * cell, cell + 0.4, cell + 0.4);
    }
  }
  // Trail on the map.
  ctx.fillStyle = 'rgba(255,217,77,0.8)';
  for (let i = 0; i < run.trail.length; i += 3) {
    const p = run.trail[i];
    ctx.fillRect(ox + p.x * cell - 1.4, oy + p.y * cell - 1.4, 2.8, 2.8);
  }
  const marker = (tx, ty, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(ox + (tx + 0.5) * cell, oy + (ty + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (!maze.key.taken && run.explored.has(maze.key.x + ',' + maze.key.y)) {
    marker(maze.key.x, maze.key.y, PALETTE.gold, 5);
  }
  if (!maze.door.open && run.explored.has(maze.door.x + ',' + maze.door.y)) {
    marker(maze.door.x, maze.door.y, PALETTE.door, 5);
  }
  // The exit star always shows — the way out is worth finding.
  const ex = ox + (maze.exit.x + 0.5) * cell;
  const ey = oy + (maze.exit.y + 0.5) * cell;
  ctx.save();
  ctx.shadowColor = PALETTE.exit;
  ctx.shadowBlur = 10;
  ctx.fillStyle = PALETTE.exit;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 9 : 4;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const vx = ex + Math.cos(a) * r;
    const vy = ey + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Player dot with a white ring.
  const px = ox + run.player.x * cell;
  const py = oy + run.player.y * cell;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, 8.5 + Math.sin(run.time * 4) * 1.4, 0, Math.PI * 2);
  ctx.stroke();
}

function drawOilAndKey(ctx, run) {
  const side = LAYOUT.sidebar;
  const x = side.x;
  const y = side.y + 344;
  const w = side.w;
  panel(ctx, x, y, w, 112);
  drawLanternIcon(ctx, x + 36, y + 40, 0.95, true);
  text(ctx, 'MINYAK LENTERA · OIL', x + 66, y + 26, 15, PALETTE.muted, 'left', '800');
  const low = run.oil < 20;
  const oilColour = low
    ? (Math.sin(run.time * 8) > 0 ? PALETTE.danger : '#ffb0a0')
    : PALETTE.amber;
  text(ctx, Math.ceil(Math.max(0, run.oil)) + ' dtk', x + w - 20, y + 44, 30, oilColour, 'right', '900');
  // Oil gauge.
  const gx = x + 20;
  const gy = y + 66;
  const gw = w - 40;
  roundRect(ctx, gx, gy, gw, 20, 10);
  ctx.fillStyle = '#0a0f2c';
  ctx.fill();
  const frac = Math.max(0, Math.min(1, run.oil / run.oilMax));
  if (frac > 0) {
    const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
    grad.addColorStop(0, low ? '#ff5a5a' : '#ff9d2e');
    grad.addColorStop(1, low ? '#ffb340' : PALETTE.gold);
    roundRect(ctx, gx + 2, gy + 2, (gw - 4) * frac, 16, 8);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  roundRect(ctx, gx, gy, gw, 20, 10);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const keyLine = run.hasKey
    ? 'Kunci kuningan di tangan — buka pintu merah!'
    : (run.maze.door.open ? 'Pintu terbuka — lari ke gapura hijau!' :
      'Belum ada kunci — cari yang berkilau emas.');
  text(ctx, keyLine, x + 20, y + 98, 15.5,
    run.hasKey ? PALETTE.gold : PALETTE.muted, 'left', '700');
}

function drawLegend(ctx, run) {
  const side = LAYOUT.sidebar;
  const x = side.x;
  const y = side.y + 470;
  const w = side.w;
  panel(ctx, x, y, w, 150);
  text(ctx, 'PETUNJUK', x + 20, y + 24, 17, PALETTE.lantern, 'left', '900');
  const rows = [
    [PALETTE.exit, 'Gapura hijau = jalan keluar'],
    [PALETTE.gold, 'Kunci kuningan membuka pintu'],
    [PALETTE.door, 'Pintu ukir merah terkunci'],
    [PALETTE.firefly, 'Kunang-kunang: minyak +6 dtk'],
    [PALETTE.trap, 'Genangan tar: minyak −8 dtk'],
  ];
  rows.forEach(([colour, label], i) => {
    const ry = y + 52 + i * 23;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x + 30, ry, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, x + 48, ry, 15.5, PALETTE.ink, 'left', '600');
  });
}

export function drawButtons(ctx, run, buttons, hoverId) {
  for (const button of buttons) {
    const hover = button.id === hoverId;
    ctx.save();
    if (button.primary) {
      ctx.shadowColor = 'rgba(255,179,64,0.65)';
      ctx.shadowBlur = hover ? 20 : 12;
    }
    roundRect(ctx, button.x, button.y, button.w, button.h, 13);
    ctx.fillStyle = button.primary
      ? (hover ? '#ffc65c' : PALETTE.amber)
      : (hover ? '#26336e' : '#1a2350');
    ctx.fill();
    ctx.restore();
    roundRect(ctx, button.x, button.y, button.w, button.h, 13);
    ctx.strokeStyle = button.primary ? '#ffe1a0' : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1,
      button.fontSize || 18, button.primary ? '#3a2400' : PALETTE.ink, 'center', '900');
  }
}

function sidebarButtons(run, muted) {
  const side = LAYOUT.sidebar;
  const y = side.y + side.h - 52;
  return [
    { id: 'restart', label: '↻ Ulangi', x: side.x, y, w: 112, h: 52, fontSize: 17 },
    { id: 'mute', label: muted ? 'Suara: Mati' : 'Suara: Nyala', x: side.x + 122, y, w: 122, h: 52, fontSize: 16 },
    { id: 'menu', label: 'Menu', x: side.x + 254, y, w: 102, h: 52, fontSize: 17 },
  ];
}

function drawMessage(ctx, run) {
  if (!run.message || run.time > run.messageUntil) return;
  ctx.font = '800 20px ' + FONT;
  const w = Math.min(820, ctx.measureText(run.message).width + 44);
  const x = LAYOUT.mazeArea.x + (LAYOUT.mazeArea.w - w) / 2;
  const y = LAYOUT.mazeArea.y + LAYOUT.mazeArea.h - 58;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  roundRect(ctx, x, y, w, 44, 22);
  ctx.fillStyle = 'rgba(10,14,40,0.92)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, 44, 22);
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, run.message, x + w / 2, y + 23, 20, PALETTE.lantern, 'center', '800');
}

function drawControlsHint(ctx) {
  text(ctx, 'WASD / panah: jalan · Shift: lari (minyak boros) · Klik koridor: jalan otomatis',
    LAYOUT.mazeArea.x + 4, VIEW.height - 14, 14.5, 'rgba(168,178,221,0.85)', 'left', '600');
}

function overlayPanel(ctx, w, h) {
  ctx.fillStyle = 'rgba(4,6,20,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 'rgba(18,24,58,0.97)');
  return { x, y, w, h };
}

function drawTitle(ctx, run) {
  const p = overlayPanel(ctx, 760, 560);
  drawLanternIcon(ctx, p.x + p.w / 2, p.y + 74, 1.9, true);
  text(ctx, 'LENTERA BANDENGAN', p.x + p.w / 2, p.y + 148, 46, PALETTE.lantern, 'center', '900');
  text(ctx, 'Labirin pasar malam pesisir Jepara — 5 level, satu lentera.',
    p.x + p.w / 2, p.y + 188, 19, PALETTE.muted, 'center', '600');
  const lines = [
    'Cari kunci kuningan, buka pintu ukir merah, capai gapura hijau.',
    'Minyak lentera terus terbakar — kunang-kunang menambahnya,',
    'genangan tar membakarnya. Peta di kanan terisi saat kamu menjelajah.',
    'WASD / tombol panah untuk jalan, Shift untuk lari, klik untuk jalan otomatis.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, p.x + p.w / 2, p.y + 238 + i * 32, 19, PALETTE.ink, 'center', '600');
  });
  LEVELS.forEach((level, i) => {
    const lx = p.x + 96 + i * 118;
    roundRect(ctx, lx, p.y + 384, 104, 58, 12);
    ctx.fillStyle = '#1a2350';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Lv ' + (i + 1), lx + 52, p.y + 404, 17, PALETTE.gold, 'center', '900');
    text(ctx, level.name, lx + 52, p.y + 428, 13.5, PALETTE.muted, 'center', '700');
  });
  return [{
    id: 'start', label: 'MULAI BERMAIN', primary: true, fontSize: 24,
    x: p.x + p.w / 2 - 170, y: p.y + 466, w: 340, h: 62,
  }];
}

function starRow(ctx, cx, cy, filled) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 64;
    ctx.fillStyle = i < filled ? PALETTE.gold : '#39406e';
    ctx.save();
    ctx.translate(x, cy);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 26 : 11;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawLevelDone(ctx, run) {
  const result = run.levelResults[run.levelResults.length - 1];
  const p = overlayPanel(ctx, 640, 460);
  text(ctx, 'GAPURA TERCAPAI!', p.x + p.w / 2, p.y + 62, 40, PALETTE.exit, 'center', '900');
  text(ctx, 'Level ' + result.level + ' · ' + result.name + ' selesai',
    p.x + p.w / 2, p.y + 104, 20, PALETTE.muted, 'center', '700');
  const stars = result.oilLeft > 45 ? 3 : result.oilLeft > 18 ? 2 : 1;
  starRow(ctx, p.x + p.w / 2, p.y + 162, stars);
  const rows = [
    ['Waktu', formatClock(result.time)],
    ['Langkah', String(result.steps)],
    ['Minyak tersisa', Math.ceil(result.oilLeft) + ' dtk'],
    ['Skor total', run.score.toLocaleString('id-ID')],
  ];
  rows.forEach(([label, value], i) => {
    const ry = p.y + 222 + i * 38;
    text(ctx, label, p.x + 150, ry, 20, PALETTE.muted, 'left', '700');
    text(ctx, value, p.x + p.w - 150, ry, 22, PALETTE.ink, 'right', '900');
  });
  return [{
    id: 'next', label: 'LEVEL BERIKUTNYA ▸', primary: true, fontSize: 22,
    x: p.x + p.w / 2 - 180, y: p.y + 382, w: 360, h: 58,
  }];
}

function drawGameOver(ctx, run) {
  const p = overlayPanel(ctx, 640, 420);
  drawLanternIcon(ctx, p.x + p.w / 2, p.y + 70, 1.5, false);
  text(ctx, 'LENTERA PADAM…', p.x + p.w / 2, p.y + 140, 40, PALETTE.danger, 'center', '900');
  text(ctx, 'Minyak habis di ' + LEVELS[run.levelIndex].name +
    ' setelah ' + formatClock(run.elapsed) + ' dan ' + run.steps + ' langkah.',
    p.x + p.w / 2, p.y + 188, 19, PALETTE.muted, 'center', '600');
  text(ctx, 'Skor: ' + run.score.toLocaleString('id-ID'),
    p.x + p.w / 2, p.y + 232, 24, PALETTE.gold, 'center', '900');
  text(ctx, 'Tips: ambil kunang-kunang, hindari tar, jangan lari terus.',
    p.x + p.w / 2, p.y + 276, 17, PALETTE.ink, 'center', '600');
  return [
    { id: 'retry', label: 'COBA LAGI', primary: true, fontSize: 22,
      x: p.x + p.w / 2 - 300, y: p.y + 320, w: 290, h: 58 },
    { id: 'menu', label: 'MENU', fontSize: 22,
      x: p.x + p.w / 2 + 10, y: p.y + 320, w: 290, h: 58 },
  ];
}

function drawVictory(ctx, run) {
  const p = overlayPanel(ctx, 720, 520);
  text(ctx, 'SEMUA GAPURA TERBUKA!', p.x + p.w / 2, p.y + 60, 38, PALETTE.exit, 'center', '900');
  text(ctx, 'Lentera Bandengan menyala sampai fajar. Kamu menang!',
    p.x + p.w / 2, p.y + 102, 19, PALETTE.muted, 'center', '700');
  starRow(ctx, p.x + p.w / 2, p.y + 152, 3);
  run.levelResults.forEach((result, i) => {
    const ry = p.y + 202 + i * 34;
    text(ctx, 'Lv ' + result.level + ' · ' + result.name, p.x + 120, ry, 18, PALETTE.ink, 'left', '700');
    text(ctx, formatClock(result.time) + ' · ' + result.steps + ' langkah',
      p.x + p.w - 120, ry, 18, PALETTE.muted, 'right', '700');
  });
  text(ctx, 'Total ' + formatClock(run.totalElapsed) + ' · ' + run.totalSteps +
    ' langkah · Skor ' + run.score.toLocaleString('id-ID'),
    p.x + p.w / 2, p.y + 392, 23, PALETTE.gold, 'center', '900');
  return [{
    id: 'again', label: 'MAIN LAGI', primary: true, fontSize: 22,
    x: p.x + p.w / 2 - 160, y: p.y + 432, w: 320, h: 58,
  }];
}

// Draws one frame and returns the clickable buttons for this frame.
export function drawScene(ctx, run, ui) {
  drawNightSky(ctx, run);
  drawTopBar(ctx, run);
  const geo = mazeGeometry(run.maze);

  ctx.save();
  if (run.shake > 0) {
    const mag = run.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawFloorAndWalls(ctx, run, geo);
  drawTrapsAndFireflies(ctx, run, geo);
  drawPlayer(ctx, run, geo);
  drawLightAndFog(ctx, run, geo);
  drawDoor(ctx, run, geo);
  drawKey(ctx, run, geo);
  drawGapuraExit(ctx, run, geo);
  drawParticles(ctx, run, geo);
  ctx.restore();

  if (run.flash > 0) {
    ctx.fillStyle = 'rgba(176,77,255,' + Math.min(0.30, run.flash * 0.5) + ')';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawMinimap(ctx, run);
  drawOilAndKey(ctx, run);
  drawLegend(ctx, run);
  drawMessage(ctx, run);
  drawControlsHint(ctx);

  let buttons = sidebarButtons(run, ui.muted);
  if (run.phase === 'title') buttons = drawTitle(ctx, run);
  else if (run.phase === 'levelDone') buttons = drawLevelDone(ctx, run);
  else if (run.phase === 'gameOver') buttons = drawGameOver(ctx, run);
  else if (run.phase === 'victory') buttons = drawVictory(ctx, run);
  drawButtons(ctx, run, buttons, ui.hoverId);
  return buttons;
}
