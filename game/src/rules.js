// Curling rules: only the team owning the closest stone scores, one point
// per stone inside the house that beats the opponent's best.
import { SHEET, isStoneFullyOut } from './physics.js';

export function otherTeam(team) {
  return team === 'you' ? 'cpu' : 'you';
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.buttonX, stone.y - SHEET.buttonY);
}

export function isStoneInHouse(stone) {
  return stone.active && distanceToButton(stone) <= SHEET.houseRadius + SHEET.stoneRadius;
}

export function scoreEnd(stones) {
  const counting = stones
    .filter(isStoneInHouse)
    .map((stone) => ({ stone, dist: distanceToButton(stone) }))
    .sort((a, b) => a.dist - b.dist);
  if (counting.length === 0) {
    return { team: null, points: 0, scoringIds: [], shotRockId: null };
  }
  const best = counting[0];
  const rivalBest = counting.find((entry) => entry.stone.team !== best.stone.team);
  const limit = rivalBest ? rivalBest.dist : Infinity;
  const scoring = counting.filter(
    (entry) => entry.stone.team === best.stone.team && entry.dist < limit,
  );
  return {
    team: best.stone.team,
    points: scoring.length,
    scoringIds: scoring.map((entry) => entry.stone.id),
    shotRockId: best.stone.id,
    shotRockDist: best.dist,
  };
}

export function updateHammerOwner(currentHammer, endResult) {
  if (!endResult.team || endResult.points === 0) return currentHammer; // blank end
  return otherTeam(endResult.team); // the team that did not score throws last
}

export function applyHogLineRule(stones, deliveredId) {
  const stone = stones.find((s) => s.id === deliveredId);
  if (!stone || !stone.active) return false;
  const shortOfHog = stone.x - SHEET.stoneRadius <= SHEET.hogLineX;
  if (shortOfHog && !stone.touchedStone && !stone.crossedHog) {
    stone.active = false;
    stone.vx = 0;
    stone.vy = 0;
    return true;
  }
  return false;
}

export function removeOutOfPlayStones(stones) {
  let removed = 0;
  for (const stone of stones) {
    if (stone.active && isStoneFullyOut(stone)) {
      stone.active = false;
      stone.vx = 0;
      stone.vy = 0;
      removed++;
    }
  }
  return removed;
}

export function isGuardStone(stone) {
  return stone.active
    && stone.x > SHEET.hogLineX
    && stone.x < SHEET.buttonX - SHEET.houseRadius
    && Math.abs(stone.y) < 78;
}
