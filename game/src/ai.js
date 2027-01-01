// The CPU skip: it imagines draw, guard, freeze and takeout deliveries with
// the same physics the player faces, scores each resting position, and plays
// the best one with a difficulty-sized wobble in angle and weight.
import { SHEET, simulateShot, speedToReach } from './physics.js';
import { applyHogLineRule, distanceToButton, isGuardStone, isStoneInHouse, otherTeam, scoreEnd } from './rules.js';
import { cpuCallout } from './shots.js';

export const DIFFICULTY = {
  rookie: { candidates: 42, angleErrorDeg: 1.5, speedErrorPct: 5 },
  pro: { candidates: 132, angleErrorDeg: 0.6, speedErrorPct: 2 },
  champion: { candidates: 300, angleErrorDeg: 0.15, speedErrorPct: 0.6 },
};

export function evaluateStonePosition(stones, team, before) {
  const rival = otherTeam(team);
  const result = scoreEnd(stones);
  const netScore = result.team === team ? result.points
    : result.team === rival ? -result.points : 0;
  let position = 0;
  let defence = 0;
  let penalty = 0;
  for (const stone of stones) {
    if (!stone.active) continue;
    const dist = distanceToButton(stone);
    const value = Math.exp(-dist / 95);
    if (stone.team === team) {
      position += value;
      if (isGuardStone(stone)) defence += 0.55 * (1 - Math.abs(stone.y) / 90);
      if (dist > SHEET.houseRadius + 190) penalty += 0.35;
    } else {
      position -= value;
    }
  }
  const rivalBefore = before.filter((s) => s.active && s.team === rival).length;
  const rivalAfter = stones.filter((s) => s.active && s.team === rival).length;
  const clearance = Math.max(0, rivalBefore - rivalAfter);
  const risk = stones.some((s) => s.active && s.team === team && isStoneInHouse(s)) ? 0 : 0.4;
  return { netScore, position, clearance, defence, risk, penalty };
}

export function weightedShotScore(parts, lastStone) {
  const weights = lastStone
    ? { net: 80, position: 8, clearance: 5, defence: 2, risk: 3, penalty: 2 }
    : { net: 40, position: 20, clearance: 15, defence: 10, risk: 10, penalty: 5 };
  return weights.net * parts.netScore
    + weights.position * parts.position
    + weights.clearance * parts.clearance
    + weights.defence * parts.defence
    - weights.risk * parts.risk
    - weights.penalty * parts.penalty;
}

export function generateShotCandidates(match, team, budget) {
  const rival = otherTeam(team);
  const stones = match.stones.filter((s) => s.active);
  const rivalStones = stones.filter((s) => s.team === rival)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const ownStones = stones.filter((s) => s.team === team)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const targets = [];
  const addTarget = (tactic, x, y, extraSpeed = 0) => targets.push({ tactic, x, y, extraSpeed });
  addTarget('draw', SHEET.buttonX, 0);
  addTarget('draw', SHEET.buttonX - 26, 24);
  addTarget('draw', SHEET.buttonX - 26, -24);
  addTarget('draw', SHEET.buttonX + 34, 18);
  addTarget('draw', SHEET.buttonX + 34, -18);
  const guardY = rivalStones.length && isStoneInHouse(rivalStones[0])
    ? Math.max(-52, Math.min(52, rivalStones[0].y)) : 0;
  addTarget('guard', 700, guardY);
  addTarget('guard', 742, guardY * 0.6 + 18);
  addTarget('guard', 742, guardY * 0.6 - 18);
  if (rivalStones.length && isStoneInHouse(rivalStones[0])) {
    addTarget('takeout', rivalStones[0].x, rivalStones[0].y, 128);
    addTarget('takeout', rivalStones[0].x, rivalStones[0].y, 168);
    addTarget('freeze', rivalStones[0].x - 24, rivalStones[0].y);
  }
  if (ownStones.length && isStoneInHouse(ownStones[0])) {
    addTarget('freeze', ownStones[0].x - 24, ownStones[0].y);
    addTarget('guard', 712, ownStones[0].y);
  }
  const candidates = [];
  const angleSteps = [-0.016, -0.008, 0, 0.008, 0.016];
  const speedSteps = [-0.035, -0.016, 0, 0.016, 0.035];
  outer:
  for (const target of targets) {
    for (const spin of [1, -1]) {
      const baseAngle = Math.atan2(target.y, target.x) - spin * 0.028;
      const baseSpeed = speedToReach(Math.hypot(target.x, target.y)) + target.extraSpeed;
      for (const da of angleSteps) {
        for (const ds of speedSteps) {
          candidates.push({
            tactic: target.tactic,
            angle: baseAngle + da,
            speed: baseSpeed * (1 + ds),
            spin,
          });
          if (candidates.length >= budget * 3) break outer;
        }
      }
    }
  }
  // Spread the budget across every tactic instead of exhausting the first.
  const stride = Math.max(1, Math.floor(candidates.length / budget));
  const spread = [];
  for (let i = 0; i < candidates.length && spread.length < budget; i += stride) {
    spread.push(candidates[i]);
  }
  return spread;
}

export function chooseCpuShot(match, difficulty = 'pro', rng = Math.random, options = {}) {
  const team = options.team || 'cpu';
  const level = DIFFICULTY[difficulty] || DIFFICULTY.pro;
  const before = match.stones.filter((s) => s.active);
  const candidates = generateShotCandidates(match, team, level.candidates);
  let best = null;
  for (const candidate of candidates) {
    const sim = simulateShot(before, team, candidate.angle, candidate.speed, candidate.spin);
    applyHogLineRule(sim.stones, sim.thrown.id);
    const parts = evaluateStonePosition(sim.stones, team, before);
    let score = weightedShotScore(parts, options.lastStone);
    if (!sim.thrown.active) score -= 26;
    if (candidate.tactic === 'guard' && before.length < 2) score += 4;
    if (candidate.tactic === 'takeout' && options.lastStone) score += 3;
    if (!best || score > best.score) best = { ...candidate, score, parts };
  }
  if (!best) {
    best = { tactic: 'draw', angle: -0.038, speed: speedToReach(SHEET.buttonX), spin: 1, score: 0 };
  }
  const wobble = () => (rng() + rng() + rng() - 1.5) / 1.5;
  const angle = best.angle + wobble() * level.angleErrorDeg * Math.PI / 180;
  const speed = best.speed * (1 + wobble() * level.speedErrorPct / 100);
  return {
    tactic: best.tactic,
    angle,
    speed: Math.max(80, Math.min(540, speed)),
    spin: best.spin,
    callout: cpuCallout(best.tactic, { lastStone: options.lastStone }),
    evaluated: candidates.length,
  };
}
