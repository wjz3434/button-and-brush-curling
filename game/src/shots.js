// Shot language for the broadcast: tactic names, power references and the
// callouts the two skips shout before and after a delivery.
import { SHEET, speedToReach } from './physics.js';
import { distanceToButton, isStoneInHouse } from './rules.js';

export const TACTICS = ['draw', 'guard', 'freeze', 'takeout'];

export const POWER_REFERENCES = [
  { tactic: 'guard', label: 'GUARD', speed: Math.round(speedToReach(705)) },
  { tactic: 'draw', label: 'DRAW', speed: Math.round(speedToReach(SHEET.buttonX)) },
  { tactic: 'takeout', label: 'TAKEOUT', speed: 468 },
];

export function tacticLabel(tactic) {
  return {
    draw: 'TACTICAL DRAW',
    guard: 'GUARD WALL',
    freeze: 'FREEZE TO THE STONE',
    takeout: 'POWER TAKEOUT',
  }[tactic] || 'TACTICAL DRAW';
}

export function cpuCallout(tactic, context = {}) {
  if (context.lastStone) return 'Last stone. This decides the end!';
  return {
    draw: '占位！守住圆心！ Draw to the button!',
    guard: 'Guard 就位，封锁路线！ Seal the line!',
    freeze: '绕开障碍，精准落位！ Freeze onto it!',
    takeout: '直接击飞，别想留壶！ Take it out!',
  }[tactic] || '这一投，瞄准大本营！';
}

export function openingCallout() {
  return '六局鏖战，冰面见真章！ Six ends on the ice.';
}

export function classifyShotResult(stone, result, team) {
  if (!stone.active) return 'out';
  if (result.shotRockId === stone.id) return 'shot-rock';
  if (isStoneInHouse(stone)) return 'in-house';
  if (stone.x > SHEET.hogLineX && stone.x < SHEET.buttonX - SHEET.houseRadius) return 'guard';
  if (distanceToButton(stone) > SHEET.houseRadius + 60) return 'short';
  return team === 'you' ? 'placed' : 'placed';
}

export function shotFeedback(kind, team) {
  const yours = team === 'you';
  const lines = {
    'shot-rock': yours ? '漂亮！完美落位！ Shot rock is yours.' : 'CPU sits shot rock. Answer it!',
    'in-house': yours ? '弧线丝滑，进营了！ Counting for now.' : 'CPU is in the house.',
    guard: yours ? 'Guard 就位，封锁路线！' : 'CPU guard seals the line.',
    short: yours ? '偏了！可惜，短了一点。' : 'CPU comes up short. Chance!',
    out: yours ? '力度过大，滑出营区！' : 'CPU slides through. Wide open!',
    placed: yours ? '这壶，稳了！' : 'CPU stone settles in play.',
  };
  return lines[kind] || lines.placed;
}

export function endFeedback(result, endNumber) {
  if (!result.team) return `End ${endNumber} blanked — hammer stays put.`;
  const who = result.team === 'you' ? 'YOU' : 'CPU';
  return `END ${endNumber}: ${who} +${result.points}`;
}

export function matchFeedback(winner) {
  return winner === 'you'
    ? '六局落幕，你拿下冰面！ Champion of the rink!'
    : '惜败一局，下次再战！ The CPU skip takes it.';
}

export function aimPresetForTactic(tactic, spin) {
  // Angle compensates for the curl the stone will pick up as it slows.
  const curlCompensation = -spin * 0.028;
  switch (tactic) {
    case 'guard':
      return { angle: curlCompensation * 0.8, speed: speedToReach(705), spin };
    case 'freeze':
      return { angle: curlCompensation, speed: speedToReach(862), spin };
    case 'takeout':
      return { angle: -spin * 0.012, speed: 468, spin };
    case 'draw':
    default:
      return { angle: curlCompensation, speed: speedToReach(SHEET.buttonX), spin };
  }
}
