// Match flow: six ends, four stones each per end, hammer throws last and
// passes to the team that did not score. A tie goes to a two-stone extra end.
import { otherTeam, scoreEnd, updateHammerOwner } from './rules.js';

export function createMatch(rng = Math.random) {
  return {
    end: 1,
    totalEnds: 6,
    extraEnd: false,
    stonesPerEnd: 4,
    score: { you: 0, cpu: 0 },
    lineScore: [],
    hammer: rng() < 0.5 ? 'you' : 'cpu',
    throwIndex: 0,
    stones: [],
    nextStoneId: 1,
    winner: null,
    lastEndResult: null,
  };
}

export function throwerForIndex(match, index = match.throwIndex) {
  const first = otherTeam(match.hammer);
  return index % 2 === 0 ? first : match.hammer;
}

export function throwsInEnd(match) {
  return match.stonesPerEnd * 2;
}

export function stonesRemaining(match, team) {
  let left = 0;
  for (let i = match.throwIndex; i < throwsInEnd(match); i++) {
    if (throwerForIndex(match, i) === team) left++;
  }
  return left;
}

export function isLastThrowOfEnd(match) {
  return match.throwIndex === throwsInEnd(match) - 1;
}

export function projectedScore(match) {
  return scoreEnd(match.stones);
}

export function recordEndScore(match) {
  const result = scoreEnd(match.stones);
  if (result.team) match.score[result.team] += result.points;
  match.lineScore.push({
    you: result.team === 'you' ? result.points : 0,
    cpu: result.team === 'cpu' ? result.points : 0,
  });
  match.lastEndResult = result;
  match.hammer = updateHammerOwner(match.hammer, result);
  return result;
}

export function advanceAfterEnd(match) {
  const regulationDone = !match.extraEnd && match.end >= match.totalEnds;
  const extraDone = match.extraEnd;
  if ((regulationDone || extraDone) && match.score.you !== match.score.cpu) {
    match.winner = match.score.you > match.score.cpu ? 'you' : 'cpu';
    return 'match-over';
  }
  if (regulationDone || extraDone) {
    match.extraEnd = true;
    match.stonesPerEnd = 2;
  } else {
    match.end += 1;
  }
  match.stones = [];
  match.throwIndex = 0;
  return match.extraEnd ? 'extra-end' : 'next-end';
}

export function endLabel(match) {
  return match.extraEnd ? 'EXTRA END' : `END ${match.end} / ${match.totalEnds}`;
}
