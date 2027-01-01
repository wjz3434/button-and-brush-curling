// Stone physics on a logical sheet: the hack sits at x=0, the button (house
// centre) 900 units away, so a 360 u/s draw against 72 u/s^2 of friction
// stops on the button. Fixed 120 Hz steps keep every replay identical.
import { applySweepFriction } from './sweep.js';

export const SHEET = {
  hackX: 0, buttonX: 900, buttonY: 0,
  hogLineX: 620, teeLineX: 900, backLineX: 1020,
  leftEdgeX: -70, rightEdgeX: 1060, halfWidth: 160,
  houseRadius: 90, stoneRadius: 11,
};

export const PHYSICS = {
  stepHz: 120, friction: 72, curlRate: 0.12, curlExponent: 1.6,
  restitution: 0.90, stopSpeed: 3, minThrowSpeed: 80, maxThrowSpeed: 540,
};

export function createStone(team, id, x = SHEET.hackX, y = 0) {
  return {
    id, team, x, y, vx: 0, vy: 0, spin: 1, angle: 0, spinRate: 0,
    launchSpeed: 0, active: true, delivered: false, touchedStone: false,
    crossedHog: false, settled: true,
  };
}

export function launchStone(stone, angle, speed, spin) {
  const clamped = Math.max(PHYSICS.minThrowSpeed, Math.min(PHYSICS.maxThrowSpeed, speed));
  stone.vx = Math.cos(angle) * clamped;
  stone.vy = Math.sin(angle) * clamped;
  stone.spin = spin < 0 ? -1 : 1;
  stone.launchSpeed = clamped;
  stone.delivered = true;
  stone.settled = false;
  stone.spinRate = stone.spin * 0.55;
  return stone;
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function applyStoneCurl(stone, dt, curlFactor = 1) {
  const speed = stoneSpeed(stone);
  if (speed <= 0 || stone.launchSpeed <= 0) return stone;
  const fade = Math.max(0, 1 - speed / stone.launchSpeed);
  const omega = stone.spin * PHYSICS.curlRate * Math.pow(fade, PHYSICS.curlExponent) * curlFactor;
  const cos = Math.cos(omega * dt);
  const sin = Math.sin(omega * dt);
  const vx = stone.vx * cos - stone.vy * sin;
  const vy = stone.vx * sin + stone.vy * cos;
  stone.vx = vx;
  stone.vy = vy;
  return stone;
}

export function stepStonePhysics(stones, dt, options = {}) {
  const events = options.events || [];
  const sweepIntensity = options.sweepIntensity || 0;
  const sweepTeam = options.sweepTeam || null;
  for (const stone of stones) {
    if (!stone.active) continue;
    let speed = stoneSpeed(stone);
    if (speed <= PHYSICS.stopSpeed) {
      stone.vx = 0; stone.vy = 0; stone.settled = true;
      continue;
    }
    stone.settled = false;
    const sweeping = sweepTeam === stone.team && sweepIntensity > 0.02;
    const sweep = sweeping
      ? applySweepFriction(sweepIntensity, speed)
      : { frictionFactor: 1, curlFactor: 1 };
    applyStoneCurl(stone, dt, sweep.curlFactor);
    speed = stoneSpeed(stone);
    const slowed = Math.max(0, speed - PHYSICS.friction * sweep.frictionFactor * dt);
    if (slowed <= PHYSICS.stopSpeed) {
      stone.x += stone.vx * dt;
      stone.y += stone.vy * dt;
      stone.vx = 0; stone.vy = 0; stone.settled = true;
    } else {
      const keep = slowed / speed;
      stone.vx *= keep;
      stone.vy *= keep;
      stone.x += stone.vx * dt;
      stone.y += stone.vy * dt;
    }
    stone.angle += stone.spinRate * dt;
    stone.spinRate *= Math.max(0, 1 - 0.25 * dt);
    if (stone.x - SHEET.stoneRadius > SHEET.hogLineX) stone.crossedHog = true;
    if (isStoneFullyOut(stone)) {
      stone.active = false;
      stone.vx = 0; stone.vy = 0; stone.settled = true;
      events.push({ type: 'out', stoneId: stone.id, team: stone.team, x: stone.x, y: stone.y });
    }
  }
  resolveStoneCollisions(stones, events);
  return events;
}

export function resolveStoneCollisions(stones, events = []) {
  const diameter = SHEET.stoneRadius * 2;
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < stones.length; i++) {
      const a = stones[i];
      if (!a.active) continue;
      for (let j = i + 1; j < stones.length; j++) {
        const b = stones[j];
        if (!b.active) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        if (distSq >= diameter * diameter || distSq === 0) continue;
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (diameter - dist) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (closing <= 0) continue;
        const impulse = ((1 + PHYSICS.restitution) / 2) * closing;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        // Tangential rub passes some rotation across the contact.
        const rub = ((a.vx - b.vx) * -ny + (a.vy - b.vy) * nx) * 0.012;
        a.spinRate -= rub;
        b.spinRate += rub + a.spin * 0.08;
        if (stoneSpeed(b) > PHYSICS.stopSpeed && b.launchSpeed === 0) {
          b.launchSpeed = Math.max(120, stoneSpeed(b));
          b.spin = a.spin;
        }
        a.touchedStone = true;
        b.touchedStone = true;
        a.settled = stoneSpeed(a) <= PHYSICS.stopSpeed;
        b.settled = stoneSpeed(b) <= PHYSICS.stopSpeed;
        if (pass === 0) {
          events.push({
            type: 'collision', impact: closing,
            x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
            stoneId: a.id, otherId: b.id,
          });
        }
      }
    }
  }
  return events;
}

export function isStoneFullyOut(stone) {
  const r = SHEET.stoneRadius;
  return stone.x - r > SHEET.backLineX
    || stone.x + r < SHEET.leftEdgeX
    || Math.abs(stone.y) - r > SHEET.halfWidth;
}

export function allStonesSettled(stones) {
  return stones.every((s) => !s.active || stoneSpeed(s) <= PHYSICS.stopSpeed);
}

export function cloneStones(stones) {
  return stones.filter((s) => s.active).map((s) => ({ ...s, vx: 0, vy: 0, settled: true }));
}

export function simulateShot(stones, team, angle, speed, spin, options = {}) {
  const field = cloneStones(stones);
  const thrown = createStone(team, options.id ?? 999);
  launchStone(thrown, angle, speed, spin);
  field.push(thrown);
  const dt = 1 / PHYSICS.stepHz;
  const path = [{ x: thrown.x, y: thrown.y }];
  const events = [];
  const maxSteps = PHYSICS.stepHz * 16;
  for (let step = 0; step < maxSteps; step++) {
    const sweep = options.sweepAt && options.sweepAt(thrown, step * dt)
      ? (options.sweepIntensity ?? 0.9) : 0;
    stepStonePhysics(field, dt, { events, sweepTeam: team, sweepIntensity: sweep });
    if (step % 4 === 0 && thrown.active) path.push({ x: thrown.x, y: thrown.y });
    if (allStonesSettled(field)) break;
  }
  if (thrown.active) path.push({ x: thrown.x, y: thrown.y });
  return { stones: field, thrown, path, events };
}

export function predictGhostPath(stones, team, angle, speed, spin) {
  return simulateShot(stones, team, angle, speed, spin).path;
}

export function speedToReach(distance) {
  return Math.sqrt(2 * PHYSICS.friction * Math.max(0, distance));
}

export function mulberry32(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
