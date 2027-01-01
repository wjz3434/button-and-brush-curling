// Broadcast furniture: the scorebug across the top, a lower-third for the
// story of the moment, tactic chips, the weight meter and the line score.
import { CYAN, GOLD, TEAM_COLOURS, VIEW, roundRect } from './renderer.js';
import { POWER_REFERENCES, TACTICS, tacticLabel } from './shots.js';
import { endLabel, stonesRemaining } from './match.js';

export const TACTIC_CHIPS = TACTICS.map((tactic, i) => ({
  tactic, x: 28 + i * 158, y: 678, width: 146, height: 46,
}));

const FONT = '"Segoe UI", "Noto Sans", "Noto Sans CJK SC", sans-serif';

export function drawBroadcastScorebug(ctx, match, projected) {
  ctx.fillStyle = 'rgba(5,11,22,0.94)';
  ctx.fillRect(0, 0, VIEW.width, 92);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 90, VIEW.width, 2);
  // Station logo.
  ctx.fillStyle = '#13263f';
  roundRect(ctx, 18, 14, 238, 64, 10);
  ctx.fill();
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  roundRect(ctx, 18, 14, 238, 64, 10);
  ctx.stroke();
  ctx.fillStyle = '#eef6ff';
  ctx.font = `900 29px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('RINKSIDE', 34, 36);
  ctx.fillStyle = GOLD;
  ctx.fillText('LIVE', 178, 36);
  ctx.fillStyle = CYAN;
  ctx.font = `800 14px ${FONT}`;
  ctx.fillText('CURLING ARENA', 35, 63);
  // Score blocks.
  drawTeamBlock(ctx, 282, 'YOU', match.score.you, 'you', match.hammer === 'you');
  drawTeamBlock(ctx, 520, 'CPU', match.score.cpu, 'cpu', match.hammer === 'cpu');
  ctx.fillStyle = '#8fa8c8';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('—', 492, 47);
  // End and hammer.
  ctx.fillStyle = '#eef6ff';
  ctx.font = `900 27px ${FONT}`;
  ctx.fillText(endLabel(match), 748, 34);
  ctx.font = `800 16px ${FONT}`;
  ctx.fillStyle = GOLD;
  const hammerText = match.hammer === 'you' ? 'HAMMER: YOU' : 'HAMMER: CPU';
  ctx.fillText(hammerText, 750, 63);
  drawHammerIcon(ctx, 736, 63, TEAM_COLOURS[match.hammer]);
  // Stones still to come, as pips.
  drawStonePips(ctx, 946, 30, 'you', stonesRemaining(match, 'you'));
  drawStonePips(ctx, 946, 60, 'cpu', stonesRemaining(match, 'cpu'));
  // Live projection.
  ctx.fillStyle = '#13263f';
  roundRect(ctx, 1078, 14, 184, 64, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.7)';
  roundRect(ctx, 1078, 14, 184, 64, 10);
  ctx.stroke();
  ctx.fillStyle = '#8fa8c8';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText('PROJECTED', 1094, 30);
  ctx.fillStyle = '#eef6ff';
  ctx.font = `900 25px ${FONT}`;
  const projection = projected && projected.team
    ? `${projected.team === 'you' ? 'YOU' : 'CPU'} +${projected.points}`
    : 'BLANK';
  ctx.fillText(projection, 1094, 58);
}

export function drawTeamBlock(ctx, x, name, score, team, hasHammer) {
  ctx.fillStyle = hasHammer ? '#1d3a5f' : '#101f36';
  roundRect(ctx, x, 14, 196, 64, 10);
  ctx.fill();
  ctx.fillStyle = TEAM_COLOURS[team];
  ctx.fillRect(x, 14, 8, 64);
  ctx.font = `900 25px ${FONT}`;
  ctx.fillStyle = '#eef6ff';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, x + 24, 47);
  ctx.font = `900 46px ${FONT}`;
  ctx.fillStyle = hasHammer ? GOLD : '#eef6ff';
  const label = String(score);
  ctx.fillText(label, x + 196 - 24 - ctx.measureText(label).width, 48);
  if (hasHammer) {
    ctx.font = `800 12px ${FONT}`;
    ctx.fillStyle = GOLD;
    ctx.fillText('LAST STONE', x + 24, 70);
  }
}

export function drawHammerIcon(ctx, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = colour;
  roundRect(ctx, -3, -2, 20, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#eef6ff';
  roundRect(ctx, 12, -7, 9, 16, 3);
  ctx.fill();
  ctx.restore();
}

export function drawStonePips(ctx, x, y, team, remaining) {
  ctx.fillStyle = TEAM_COLOURS[team];
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(team === 'you' ? 'YOU' : 'CPU', x, y + 1);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + 52 + i * 22, y, 8, 0, Math.PI * 2);
    if (i < remaining) {
      ctx.fillStyle = TEAM_COLOURS[team];
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(x + 49 + i * 22, y - 3, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(143,168,200,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

export function drawLowerThird(ctx, headline, subline) {
  if (!headline) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(28, 522);
  ctx.lineTo(560, 522);
  ctx.lineTo(532, 584);
  ctx.lineTo(28, 584);
  ctx.closePath();
  ctx.fillStyle = 'rgba(9,19,33,0.93)';
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(28, 522, 8, 62);
  ctx.fillStyle = CYAN;
  ctx.fillRect(36, 580, 496, 4);
  ctx.fillStyle = '#eef6ff';
  ctx.font = `900 27px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(headline, 54, 544);
  if (subline) {
    ctx.font = `700 17px ${FONT}`;
    ctx.fillStyle = '#b9cfe8';
    ctx.fillText(subline, 54, 569);
  }
  ctx.restore();
}

export function drawBottomPanel(ctx, view) {
  ctx.fillStyle = 'rgba(7,15,28,0.96)';
  ctx.fillRect(0, 612, VIEW.width, 134);
  ctx.fillStyle = 'rgba(45,212,238,0.5)';
  ctx.fillRect(0, 612, VIEW.width, 2);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = `800 14px ${FONT}`;
  ctx.fillText('CALL THE SHOT', 28, 634);
  ctx.fillText('WEIGHT', 690, 634);
  ctx.fillText('SWEEP STAMINA', 1032, 634);
  drawTacticChips(ctx, view.tactic, view.phase);
  drawPowerMeter(ctx, view.aim.speed, view.phase);
  drawSweepMeter(ctx, view.stamina, view.sweepIntensity);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#b9cfe8';
  const hint = view.phase === 'aim'
    ? 'Drag back + release  •  Q/E turn  •  Shift fine aim  •  Esc cancel'
    : view.phase === 'sliding'
      ? 'Scrub mouse / hold Space to sweep — watch the line straighten'
      : 'Hammer throws last. Closest stone scores.';
  ctx.fillText(hint, 690, 730);
}

export function drawTacticChips(ctx, activeTactic, phase) {
  for (const chip of TACTIC_CHIPS) {
    const active = chip.tactic === activeTactic;
    ctx.fillStyle = active ? GOLD : '#13263f';
    roundRect(ctx, chip.x, chip.y, chip.width, chip.height, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffe2a1' : '#33567d';
    ctx.lineWidth = 2;
    roundRect(ctx, chip.x, chip.y, chip.width, chip.height, 9);
    ctx.stroke();
    ctx.fillStyle = active ? '#17233a' : '#eef6ff';
    ctx.font = `900 19px ${FONT}`;
    ctx.textBaseline = 'middle';
    const label = chip.tactic.toUpperCase();
    ctx.fillText(label, chip.x + (chip.width - ctx.measureText(label).width) / 2, chip.y + 24);
  }
  ctx.fillStyle = CYAN;
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(tacticLabel(activeTactic), 28, 660);
  if (phase !== 'aim') {
    ctx.fillStyle = 'rgba(7,15,28,0.35)';
    ctx.fillRect(20, 646, 648, 86);
  }
}

export function drawPowerMeter(ctx, speed, phase) {
  const x = 690;
  const y = 656;
  const width = 308;
  const height = 26;
  ctx.fillStyle = '#101f36';
  roundRect(ctx, x, y, width, height, 8);
  ctx.fill();
  const fraction = Math.max(0, Math.min(1, (speed - 80) / (540 - 80)));
  const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
  gradient.addColorStop(0, CYAN);
  gradient.addColorStop(0.62, GOLD);
  gradient.addColorStop(1, '#ff4d58');
  ctx.fillStyle = gradient;
  if (fraction > 0.01) {
    roundRect(ctx, x + 3, y + 3, (width - 6) * fraction, height - 6, 6);
    ctx.fill();
  }
  ctx.font = `800 12px ${FONT}`;
  POWER_REFERENCES.forEach((ref, i) => {
    const at = x + ((ref.speed - 80) / 460) * width;
    ctx.strokeStyle = '#eef6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(at, y - 4);
    ctx.lineTo(at, y + height + 4);
    ctx.stroke();
    ctx.fillStyle = '#b9cfe8';
    const labelY = y + height + (i === 1 ? 28 : 14);
    ctx.fillText(ref.label, at - ctx.measureText(ref.label).width / 2, labelY);
  });
  ctx.fillStyle = GOLD;
  ctx.font = `900 16px ${FONT}`;
  const speedLabel = `${Math.round(speed)} u/s`;
  ctx.fillText(speedLabel, x + width - ctx.measureText(speedLabel).width, y - 20);
}

export function drawSweepMeter(ctx, stamina, intensity) {
  const x = 1032;
  const y = 656;
  const width = 220;
  ctx.fillStyle = '#101f36';
  roundRect(ctx, x, y, width, 26, 8);
  ctx.fill();
  ctx.fillStyle = intensity > 0.1 ? CYAN : '#2f72b8';
  const filled = Math.max(0, Math.min(1, stamina / 100));
  if (filled > 0.01) {
    roundRect(ctx, x + 3, y + 3, (width - 6) * filled, 20, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#eef6ff';
  ctx.font = `900 16px ${FONT}`;
  ctx.fillText(`${Math.round(stamina)}`, x + width - 42, y + 14);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#b9cfe8';
  ctx.fillText(intensity > 0.1 ? 'SWEEPING!' : 'brush ready', x, y + 48);
}

export function drawLineScore(ctx, match, x = 872, y = 108) {
  const ends = Math.max(6, match.lineScore.length);
  const cell = 31;
  const width = 96 + ends * cell;
  ctx.fillStyle = 'rgba(7,15,28,0.90)';
  roundRect(ctx, x, y, width, 96, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, 96, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = '#8fa8c8';
  ctx.fillText('LINE SCORE', x + 14, y + 16);
  for (let i = 0; i < ends; i++) {
    ctx.fillText(String(i + 1), x + 102 + i * cell, y + 16);
  }
  const rows = [['YOU', 'you'], ['CPU', 'cpu']];
  rows.forEach(([name, team], row) => {
    const ry = y + 44 + row * 30;
    ctx.fillStyle = TEAM_COLOURS[team];
    ctx.font = `900 16px ${FONT}`;
    ctx.fillText(name, x + 14, ry);
    ctx.font = `800 17px ${FONT}`;
    for (let i = 0; i < ends; i++) {
      const entry = match.lineScore[i];
      ctx.fillStyle = entry ? '#eef6ff' : 'rgba(143,168,200,0.45)';
      ctx.fillText(entry ? String(entry[team]) : '·', x + 102 + i * cell, ry);
    }
  });
}

export function drawBigShotLabel(ctx, label, sublabel) {
  ctx.fillStyle = 'rgba(5,11,22,0.92)';
  ctx.fillRect(0, 612, VIEW.width, 134);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 612, VIEW.width, 4);
  ctx.textBaseline = 'middle';
  ctx.font = `900 58px ${FONT}`;
  const width = ctx.measureText(label).width;
  ctx.fillStyle = '#eef6ff';
  ctx.fillText(label, (VIEW.width - width) / 2, 664);
  if (sublabel) {
    ctx.font = `800 21px ${FONT}`;
    ctx.fillStyle = CYAN;
    const subWidth = ctx.measureText(sublabel).width;
    ctx.fillText(sublabel, (VIEW.width - subWidth) / 2, 714);
  }
}

export function drawBanner(ctx, headline, subline) {
  ctx.fillStyle = 'rgba(5,11,22,0.55)';
  ctx.fillRect(0, 92, VIEW.width, 520);
  ctx.fillStyle = 'rgba(9,19,33,0.96)';
  roundRect(ctx, 290, 268, 700, 190, 18);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 268, 700, 190, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eef6ff';
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText(headline, 640, 336);
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = CYAN;
  ctx.fillText(subline, 640, 402);
  ctx.textAlign = 'left';
}
