// The arena picture: a dark broadcast bowl around a bright top-down sheet.
// Ice is pre-rendered once (pebbled, scratched, rings frozen underneath);
// stones are granite with a polished band and a coloured handle.
import { SHEET, mulberry32 } from './physics.js';

export const VIEW = { width: 1280, height: 800, originX: 92, centreY: 408, scale: 1.08 };
export const TEAM_COLOURS = { you: '#2d8cff', cpu: '#ff4d58' };
export const GOLD = '#ffc857';
export const CYAN = '#2dd4ee';

export function worldToScreen(x, y) {
  return { x: VIEW.originX + x * VIEW.scale, y: VIEW.centreY + y * VIEW.scale };
}

export function screenToWorld(x, y) {
  return { x: (x - VIEW.originX) / VIEW.scale, y: (y - VIEW.centreY) / VIEW.scale };
}

export function sheetRect() {
  const topLeft = worldToScreen(SHEET.leftEdgeX, -SHEET.halfWidth);
  const bottomRight = worldToScreen(SHEET.rightEdgeX, SHEET.halfWidth);
  return {
    x: topLeft.x, y: topLeft.y,
    width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y,
  };
}

export function createCrowd(seed = 7) {
  const rng = mulberry32(seed * 7919 + 13);
  const people = [];
  const palette = ['#27405e', '#5e2a3a', '#8a6d34', '#33523f', '#5d718c', '#42355c', '#7d4f3d'];
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 150; i++) {
      people.push({
        x: 18 + rng() * 1244,
        y: 104 + row * 17 + rng() * 7,
        r: 3.4 + rng() * 2.4,
        colour: palette[Math.floor(rng() * palette.length)],
        alpha: 0.22 + rng() * 0.4,
      });
    }
  }
  return people;
}

export function createIceTexture(seed = 7) {
  const rect = sheetRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(rect.width);
  canvas.height = Math.ceil(rect.height);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(seed * 104729 + 5);
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#eef6ff');
  gradient.addColorStop(0.55, '#dceaf7');
  gradient.addColorStop(1, '#cfe2f2');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // House rings, frozen under the surface.
  const button = {
    x: (SHEET.buttonX - SHEET.leftEdgeX) * VIEW.scale,
    y: SHEET.halfWidth * VIEW.scale,
  };
  const rings = [
    [SHEET.houseRadius, '#2f72b8'],
    [SHEET.houseRadius * 0.66, '#f4f9ff'],
    [SHEET.houseRadius * 0.36, '#d94a4a'],
    [SHEET.houseRadius * 0.13, '#f4f9ff'],
  ];
  for (const [radius, colour] of rings) {
    ctx.beginPath();
    ctx.arc(button.x, button.y, radius * VIEW.scale, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.globalAlpha = 0.92;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Pebbled ice: thousands of tiny frozen bumps catching the light.
  for (let i = 0; i < 5200; i++) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,175,210,0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + rng() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Skate scratches and old slide lines.
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    const len = 30 + rng() * 180;
    const tilt = (rng() - 0.5) * 0.16;
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + rng() * 0.22})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + len * tilt);
    ctx.stroke();
  }
  // A milky frost sheen over the rings so they read as under the ice.
  const sheen = ctx.createRadialGradient(button.x, button.y, 10, button.x, button.y, 190);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export function drawArena(ctx, crowd, time) {
  const bg = ctx.createRadialGradient(640, 380, 120, 640, 420, 900);
  bg.addColorStop(0, '#16283f');
  bg.addColorStop(0.55, '#0b1830');
  bg.addColorStop(1, '#050b16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Tiered stands above the sheet.
  for (let tier = 0; tier < 3; tier++) {
    ctx.fillStyle = tier % 2 ? '#0e1e36' : '#12263f';
    ctx.fillRect(0, 92 + tier * 44, VIEW.width, 44);
  }
  for (const person of crowd) {
    ctx.globalAlpha = person.alpha;
    ctx.fillStyle = person.colour;
    ctx.beginPath();
    ctx.arc(person.x, person.y, person.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Stair aisles cutting the crowd.
  ctx.fillStyle = 'rgba(5,11,22,0.55)';
  for (const x of [210, 470, 760, 1040]) {
    ctx.beginPath();
    ctx.moveTo(x, 92); ctx.lineTo(x + 34, 92);
    ctx.lineTo(x + 58, 226); ctx.lineTo(x + 8, 226);
    ctx.closePath(); ctx.fill();
  }
  drawSpotlights(ctx, time);
  drawLedBoards(ctx);
}

export function drawSpotlights(ctx, time) {
  const sway = Math.sin(time * 0.0004) * 26;
  const cones = [
    { fromX: 90, toX: 330 + sway }, { fromX: 1190, toX: 950 - sway },
    { fromX: 420, toX: 600 + sway * 0.5 }, { fromX: 860, toX: 700 - sway * 0.5 },
  ];
  for (const cone of cones) {
    const grad = ctx.createLinearGradient(cone.fromX, 84, cone.toX, 430);
    grad.addColorStop(0, 'rgba(255,226,161,0.20)');
    grad.addColorStop(1, 'rgba(255,226,161,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cone.fromX - 12, 84);
    ctx.lineTo(cone.fromX + 12, 84);
    ctx.lineTo(cone.toX + 130, 470);
    ctx.lineTo(cone.toX - 130, 470);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawLedBoards(ctx) {
  const rect = sheetRect();
  ctx.fillStyle = '#0a1a30';
  ctx.fillRect(0, rect.y - 26, VIEW.width, 24);
  ctx.fillRect(0, rect.y + rect.height + 2, VIEW.width, 24);
  ctx.font = '800 15px "Segoe UI", "Noto Sans", sans-serif';
  ctx.textBaseline = 'middle';
  const words = ['RINKSIDE LIVE', 'CURLING ARENA', 'HAMMER LAST', 'SWEEP THE LINE'];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? GOLD : CYAN;
    ctx.fillText(words[i % words.length], 26 + i * 162, rect.y - 13);
    ctx.fillStyle = i % 2 ? CYAN : GOLD;
    ctx.fillText(words[(i + 2) % words.length], 26 + i * 162, rect.y + rect.height + 15);
  }
}

export function drawIceSheet(ctx, iceTexture) {
  const rect = sheetRect();
  ctx.save();
  ctx.shadowColor = 'rgba(45,140,255,0.45)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#dceaf7';
  roundRect(ctx, rect.x - 6, rect.y - 6, rect.width + 12, rect.height + 12, 16);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.clip();
  ctx.drawImage(iceTexture, rect.x, rect.y);
  drawSheetLines(ctx, rect);
  ctx.restore();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x - 6, rect.y - 6, rect.width + 12, rect.height + 12, 16);
  ctx.stroke();
}

export function drawSheetLines(ctx, rect) {
  const line = (worldX, colour, width, dash = []) => {
    const { x } = worldToScreen(worldX, 0);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x, rect.y);
    ctx.lineTo(x, rect.y + rect.height);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  line(SHEET.hogLineX, 'rgba(217,74,74,0.85)', 5);
  line(SHEET.backLineX, 'rgba(23,35,58,0.55)', 3);
  line(SHEET.teeLineX, 'rgba(23,35,58,0.28)', 2);
  // Centre line the length of the sheet.
  ctx.strokeStyle = 'rgba(23,35,58,0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rect.x, VIEW.centreY);
  ctx.lineTo(rect.x + rect.width, VIEW.centreY);
  ctx.stroke();
  // Hack footholds.
  const hack = worldToScreen(SHEET.hackX, 0);
  ctx.fillStyle = '#17233a';
  for (const dy of [-16, 16]) {
    roundRect(ctx, hack.x - 16, hack.y + dy - 6, 26, 12, 4);
    ctx.fill();
  }
  ctx.font = '800 14px "Segoe UI", "Noto Sans", sans-serif';
  ctx.fillStyle = 'rgba(23,35,58,0.62)';
  const hog = worldToScreen(SHEET.hogLineX, -SHEET.halfWidth + 14);
  ctx.fillText('HOG LINE', hog.x - 36, hog.y + 8);
  const back = worldToScreen(SHEET.backLineX, -SHEET.halfWidth + 14);
  ctx.fillText('BACK', back.x - 20, back.y + 8);
}

export function drawBrushTrail(ctx, trail, now) {
  for (const mark of trail) {
    const age = Math.max(0, now - mark.born);
    const fade = Math.max(0, 1 - age / 5200);
    if (fade <= 0) continue;
    const p = worldToScreen(mark.x, mark.y);
    const w = mark.width * VIEW.scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(mark.angle);
    ctx.globalAlpha = 0.20 * mark.strength * fade;
    ctx.fillStyle = '#aee6ff';
    ctx.beginPath();
    ctx.ellipse(12, 0, 20, w * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.38 * mark.strength * fade;
    ctx.strokeStyle = '#5fc9ee';
    ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(2, i * w * 0.26);
      ctx.lineTo(34, i * w * 0.34);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawGhostTrajectory(ctx, path, options = {}) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.strokeStyle = options.colour || CYAN;
  ctx.lineWidth = options.width || 4;
  ctx.setLineDash(options.dash || [13, 10]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  path.forEach((point, i) => {
    const p = worldToScreen(point.x, point.y);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const end = worldToScreen(path[path.length - 1].x, path[path.length - 1].y);
  if (options.ghostStone) {
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = options.colour || CYAN;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(end.x, end.y, SHEET.stoneRadius * VIEW.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(end.x, end.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = options.colour || CYAN;
    ctx.fill();
  }
  ctx.restore();
}

export function drawStone(ctx, stone, options = {}) {
  const p = worldToScreen(stone.x, stone.y);
  const r = SHEET.stoneRadius * VIEW.scale * 1.5; // drawn bold for broadcast legibility
  ctx.save();
  ctx.translate(p.x, p.y);
  // Contact shadow.
  ctx.fillStyle = 'rgba(23,35,58,0.35)';
  ctx.beginPath();
  ctx.ellipse(3, r * 0.52, r * 1.02, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Granite body.
  const granite = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
  granite.addColorStop(0, '#aeb9c6');
  granite.addColorStop(0.55, '#6e7a89');
  granite.addColorStop(1, '#39434f');
  ctx.fillStyle = granite;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // Speckles, fixed per stone so they rotate with it.
  const rng = mulberry32(stone.id * 2654435761 >>> 0);
  ctx.save();
  ctx.rotate(stone.angle || 0);
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.88;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(20,28,40,0.4)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 0.8 + rng() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Polished running band.
  ctx.strokeStyle = 'rgba(238,246,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(23,35,58,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.8, 0, Math.PI * 2);
  ctx.stroke();
  // Coloured handle: a cap disc and the grip bar across it.
  const colour = TEAM_COLOURS[stone.team];
  const cap = ctx.createRadialGradient(-r * 0.2, -r * 0.25, 2, 0, 0, r * 0.62);
  cap.addColorStop(0, '#ffffff');
  cap.addColorStop(0.25, colour);
  cap.addColorStop(1, shade(colour, -46));
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.60, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate((stone.angle || 0) + (stone.team === 'you' ? -0.5 : 0.5));
  ctx.fillStyle = shade(colour, -30);
  roundRect(ctx, -r * 0.52, -r * 0.16, r * 1.04, r * 0.32, r * 0.16);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, -r * 0.52, -r * 0.16, r * 1.04, r * 0.13, r * 0.07);
  ctx.fill();
  ctx.restore();
  if (options.scoring) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (options.shotRock) {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    const y = -r - 13;
    ctx.moveTo(0, y + 8);
    ctx.lineTo(-7, y - 4);
    ctx.lineTo(7, y - 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawBrooms(ctx, stone, intensity, time) {
  if (!stone || intensity < 0.08) return;
  const p = worldToScreen(stone.x, stone.y);
  const heading = Math.atan2(stone.vy, stone.vx);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(heading);
  const scrub = Math.sin(time * 0.045) * 9 * intensity;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(34, side * 15 + scrub * side);
    ctx.rotate(side * 0.5);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, side * 22);
    ctx.stroke();
    ctx.fillStyle = side < 0 ? CYAN : GOLD;
    roundRect(ctx, -16, -6, 34, 12, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4.4, 6);
      ctx.lineTo(i * 4.4 - 3, 13);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function createParticlePool(limit = 420) {
  return { particles: [], limit };
}

export function burstIceChips(pool, x, y, count, colour = '#eaf6ff') {
  const p = worldToScreen(x, y);
  for (let i = 0; i < count && pool.particles.length < pool.limit; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 150;
    pool.particles.push({
      x: p.x, y: p.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0.45 + Math.random() * 0.5, age: 0,
      size: 1.4 + Math.random() * 2.6, colour,
    });
  }
}

export function updateParticles(pool, dt) {
  for (const particle of pool.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.vx *= Math.max(0, 1 - 2.4 * dt);
  }
  pool.particles = pool.particles.filter((p) => p.age < p.life);
}

export function drawParticles(ctx, pool) {
  for (const particle of pool.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const clamp = (n) => Math.max(0, Math.min(255, n));
  const r = clamp((value >> 16) + amount);
  const g = clamp(((value >> 8) & 0xff) + amount);
  const b = clamp((value & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}
