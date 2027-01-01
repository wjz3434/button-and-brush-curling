// RINKSIDE LIVE — a six-end curling duel presented as a live broadcast.
// You throw blue, the CPU skip throws red, hammer last. Drag back to set
// line and weight, pick the turn with Q/E, then scrub to sweep the stone
// straighter than the cyan ghost path promised.
import {
  SHEET, PHYSICS, allStonesSettled, createStone, launchStone, mulberry32,
  simulateShot, speedToReach, stepStonePhysics, stoneSpeed,
} from './physics.js';
import { applyHogLineRule, removeOutOfPlayStones, scoreEnd } from './rules.js';
import {
  advanceAfterEnd, createMatch, isLastThrowOfEnd, projectedScore,
  recordEndScore, throwerForIndex,
} from './match.js';
import { chooseCpuShot } from './ai.js';
import { attachAimInput } from './input.js';
import { recordBrushMark, scrubIntensityFromPointer, updateSweepStamina } from './sweep.js';
import {
  aimPresetForTactic, classifyShotResult, endFeedback, matchFeedback,
  openingCallout, shotFeedback, tacticLabel,
} from './shots.js';
import {
  VIEW, burstIceChips, createCrowd, createIceTexture, createParticlePool,
  drawArena, drawBrooms, drawBrushTrail, drawGhostTrajectory, drawIceSheet,
  drawParticles, drawStone, updateParticles, worldToScreen,
} from './renderer.js';
import {
  TACTIC_CHIPS, drawBanner, drawBigShotLabel, drawBottomPanel,
  drawBroadcastScorebug, drawLineScore, drawLowerThird,
} from './broadcast-hud.js';
import { createArenaAudio } from './audio.js';

const canvas = document.getElementById('rink-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotKind = params.get('shot');
const rng = mulberry32(seed * 31337 + 17);
const crowd = createCrowd(seed);
const iceTexture = createIceTexture(seed);
const particles = createParticlePool();
const audio = createArenaAudio();

const view = {
  match: createMatch(rng),
  phase: 'aim',
  aim: aimPresetForTactic('draw', 1),
  tactic: 'draw',
  plannedPath: [],
  actualPath: [],
  brushTrail: [],
  sweepIntensity: 0,
  stamina: 100,
  callout: { head: 'RINKSIDE LIVE', sub: openingCallout() },
  banner: null,
  bigLabel: null,
  scoringIds: [],
  frozen: false,
  difficulty: 'pro',
  shake: 0,
};

let ghostCacheKey = '';
let aiThrowAt = 0;
let bannerUntil = 0;
let pendingCpuShot = null;
let slidingStoneId = null;
let sweepHeld = false;
let scrubIntensity = 0;
let lastBrushAt = 0;
let lastClackAt = 0;
let accumulator = 0;
let lastFrame = performance.now();

function currentThrower() {
  return throwerForIndex(view.match);
}

function refreshGhostPath() {
  const team = view.phase === 'ai-aim' ? 'cpu' : 'you';
  const key = [team, view.aim.angle.toFixed(4), Math.round(view.aim.speed),
    view.aim.spin, view.match.stones.filter((s) => s.active).length,
    view.match.throwIndex].join(':');
  if (key === ghostCacheKey) return;
  ghostCacheKey = key;
  view.plannedPath = simulateShot(
    view.match.stones, team, view.aim.angle, view.aim.speed, view.aim.spin,
  ).path;
}

function setCallout(head, sub) {
  view.callout = { head, sub };
  document.getElementById('live-region').textContent = `${head}. ${sub || ''}`;
}

function startTurn(now) {
  view.actualPath = [];
  view.sweepIntensity = 0;
  scrubIntensity = 0;
  if (currentThrower() === 'cpu') {
    pendingCpuShot = chooseCpuShot(view.match, view.difficulty, rng, {
      lastStone: isLastThrowOfEnd(view.match),
    });
    view.tactic = pendingCpuShot.tactic;
    view.aim = {
      angle: pendingCpuShot.angle, speed: pendingCpuShot.speed, spin: pendingCpuShot.spin,
    };
    view.phase = 'ai-aim';
    aiThrowAt = now + 1250;
    setCallout(tacticLabel(pendingCpuShot.tactic), pendingCpuShot.callout);
  } else {
    view.phase = 'aim';
    view.tactic = 'draw';
    view.aim = aimPresetForTactic('draw', view.aim.spin || 1);
    setCallout(
      isLastThrowOfEnd(view.match) ? 'HAMMER STONE — YOUR CALL' : 'YOUR THROW',
      'Drag back, pick a turn, release. Sweep it home.',
    );
  }
  ghostCacheKey = '';
  refreshGhostPath();
}

function throwCurrentStone(team, shot) {
  const stone = createStone(team, view.match.nextStoneId++);
  view.plannedPath = simulateShot(
    view.match.stones, team, shot.angle, shot.speed, shot.spin,
  ).path;
  launchStone(stone, shot.angle, shot.speed, shot.spin);
  view.match.stones.push(stone);
  view.match.throwIndex += 1;
  slidingStoneId = stone.id;
  view.actualPath = [{ x: stone.x, y: stone.y }];
  view.phase = 'sliding';
  view.sweepIntensity = 0;
  scrubIntensity = 0;
  audio.unlock();
}

function settleThrow(now) {
  const match = view.match;
  const stone = match.stones.find((s) => s.id === slidingStoneId);
  const hogged = stone ? applyHogLineRule(match.stones, stone.id) : false;
  removeOutOfPlayStones(match.stones);
  audio.playStoneSlide(0);
  slidingStoneId = null;
  if (match.throwIndex >= match.stonesPerEnd * 2) {
    const result = recordEndScore(match);
    view.scoringIds = result.scoringIds;
    view.phase = 'end-banner';
    bannerUntil = now + 3400;
    view.banner = {
      head: endFeedback(result, match.extraEnd ? 'EXTRA' : match.end),
      sub: result.team
        ? `Hammer to ${match.hammer === 'you' ? 'YOU' : 'CPU'} next end`
        : 'Blank end — hammer does not move',
    };
    setCallout(view.banner.head, view.banner.sub);
    if (result.points > 0) audio.playScoreChime(result.points);
    return;
  }
  if (stone) {
    const kind = hogged ? 'short' : classifyShotResult(stone, scoreEnd(match.stones), stone.team);
    setCallout(
      hogged ? 'HOG LINE VIOLATION' : tacticLabel(view.tactic),
      hogged ? 'Stone never crossed the hog line — removed.' : shotFeedback(kind, stone.team),
    );
  }
  startTurn(now);
}

function finishEndBanner(now) {
  view.banner = null;
  view.scoringIds = [];
  const outcome = advanceAfterEnd(view.match);
  view.brushTrail = [];
  view.stamina = 100;
  if (outcome === 'match-over') {
    view.phase = 'match-banner';
    view.banner = {
      head: view.match.winner === 'you' ? 'YOU WIN THE RINK' : 'CPU TAKES THE RINK',
      sub: `${matchFeedback(view.match.winner)}  Final ${view.match.score.you}–${view.match.score.cpu}`,
    };
    setCallout(view.banner.head, view.banner.sub);
    return;
  }
  setCallout(
    outcome === 'extra-end' ? 'TIED — EXTRA END' : `END ${view.match.end}`,
    `Hammer: ${view.match.hammer === 'you' ? 'YOU' : 'CPU'}. ${openingCallout()}`,
  );
  startTurn(now);
}

function update(now, dt) {
  if (view.frozen) return;
  if (view.phase === 'ai-aim' && now >= aiThrowAt && pendingCpuShot) {
    const shot = pendingCpuShot;
    pendingCpuShot = null;
    throwCurrentStone('cpu', shot);
  }
  if (view.phase === 'end-banner' && now >= bannerUntil) finishEndBanner(now);
  if (view.phase !== 'sliding') {
    audio.playStoneSlide(0);
    return;
  }
  const stone = view.match.stones.find((s) => s.id === slidingStoneId);
  let intensity = 0;
  if (stone && stone.active) {
    if (stone.team === 'you') {
      intensity = view.stamina > 0 ? Math.max(sweepHeld ? 0.88 : 0, scrubIntensity) : 0;
      view.stamina = updateSweepStamina(view.stamina, intensity, dt);
    } else if (view.tactic === 'draw' || view.tactic === 'freeze') {
      intensity = stoneSpeed(stone) < 230 && stone.x > 380 ? 0.8 : 0;
    }
  }
  view.sweepIntensity = intensity;
  scrubIntensity = Math.max(0, scrubIntensity - dt * 1.7);
  accumulator += dt;
  const step = 1 / PHYSICS.stepHz;
  const events = [];
  while (accumulator >= step) {
    stepStonePhysics(view.match.stones, step, {
      events,
      sweepTeam: stone ? stone.team : null,
      sweepIntensity: intensity,
    });
    accumulator -= step;
  }
  for (const event of events) {
    if (event.type === 'collision' && event.impact > 24) {
      burstIceChips(particles, event.x, event.y, Math.min(26, 6 + event.impact / 14));
      view.shake = Math.min(6, event.impact / 60);
      if (now - lastClackAt > 90) {
        audio.playCollisionClack(event.impact);
        lastClackAt = now;
      }
    }
  }
  if (stone && stone.active) {
    const last = view.actualPath[view.actualPath.length - 1];
    if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 7) {
      view.actualPath.push({ x: stone.x, y: stone.y });
    }
    if (intensity > 0.1 && now - lastBrushAt > 55) {
      recordBrushMark(view.brushTrail, stone, intensity, now);
      audio.playSweepBrush(intensity);
      lastBrushAt = now;
    }
    audio.playStoneSlide(stoneSpeed(stone));
  }
  if (allStonesSettled(view.match.stones)) settleThrow(now);
}

function render(now) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scaleX = canvas.width / VIEW.width;
  ctx.setTransform(scaleX, 0, 0, scaleX, 0, 0);
  if (view.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
    view.shake *= 0.86;
  }
  void dpr;
  drawArena(ctx, crowd, view.frozen ? 1400 : now);
  drawIceSheet(ctx, iceTexture);
  drawBrushTrail(ctx, view.brushTrail, view.frozen ? 1400 : now);
  const projected = projectedScore(view.match);
  if (view.phase === 'aim' || view.phase === 'ai-aim') {
    refreshGhostPath();
    drawGhostTrajectory(ctx, view.plannedPath, { ghostStone: true });
    drawAimStone();
  }
  if (view.phase === 'sliding') {
    drawGhostTrajectory(ctx, view.plannedPath, { width: 3.4 });
    drawGhostTrajectory(ctx, view.actualPath, {
      colour: '#ffc857', dash: [], width: 4.6,
    });
  }
  const stones = view.match.stones.filter((s) => s.active)
    .sort((a, b) => a.y - b.y);
  for (const stone of stones) {
    drawStone(ctx, stone, {
      scoring: view.scoringIds.includes(stone.id),
      shotRock: projected.shotRockId === stone.id && view.phase !== 'end-banner',
    });
  }
  const sliding = view.match.stones.find((s) => s.id === slidingStoneId);
  if (view.phase === 'sliding' && sliding && sliding.active) {
    drawBrooms(ctx, sliding, view.sweepIntensity, view.frozen ? 900 : now);
  }
  drawParticles(ctx, particles);
  drawBroadcastScorebug(ctx, view.match, projected);
  drawLineScore(ctx, view.match);
  if (!view.banner) drawLowerThird(ctx, view.callout.head, view.callout.sub);
  if (view.bigLabel) drawBigShotLabel(ctx, view.bigLabel.head, view.bigLabel.sub);
  else drawBottomPanel(ctx, view);
  if (view.banner) drawBanner(ctx, view.banner.head, view.banner.sub);
}

function drawAimStone() {
  const team = view.phase === 'ai-aim' ? 'cpu' : 'you';
  const preview = createStone(team, 4242);
  preview.angle = view.aim.spin * 0.5;
  drawStone(ctx, preview);
  const from = worldToScreen(preview.x, preview.y);
  const to = worldToScreen(
    preview.x + Math.cos(view.aim.angle) * 74,
    preview.y + Math.sin(view.aim.angle) * 74,
  );
  ctx.strokeStyle = team === 'you' ? '#2d8cff' : '#ff4d58';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.arc(to.x, to.y, 7, 0, Math.PI * 2);
  ctx.fill();
  // Turn indicator beside the hack.
  ctx.font = '900 19px "Segoe UI", "Noto Sans", sans-serif';
  ctx.fillStyle = '#17233a';
  const turn = view.aim.spin > 0 ? 'OUT-TURN ↷' : 'IN-TURN ↶';
  ctx.fillText(turn, from.x - 8, from.y + 52);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(now, dt);
  updateParticles(particles, view.frozen ? 0 : dt);
  render(now);
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---- staged scenes for screenshots: real deliveries, frozen mid-story ----
function stagedDeliver(team, targetX, targetY, extraSpeed = 0, spin = 1) {
  const angle = Math.atan2(targetY, targetX) - spin * 0.028;
  const speed = speedToReach(Math.hypot(targetX, targetY)) + extraSpeed;
  const sim = simulateShot(view.match.stones, team, angle, speed, spin, {
    id: view.match.nextStoneId++,
  });
  view.match.stones = sim.stones;
  applyHogLineRule(view.match.stones, sim.thrown.id);
  view.match.throwIndex += 1;
  return sim.thrown;
}

function stagedSliding(team, angle, speed, spin, freezeAtX, sweepFromX) {
  const planned = simulateShot(view.match.stones, team, angle, speed, spin);
  view.plannedPath = planned.path;
  const stone = createStone(team, view.match.nextStoneId++);
  launchStone(stone, angle, speed, spin);
  view.match.stones.push(stone);
  view.match.throwIndex += 1;
  slidingStoneId = stone.id;
  view.actualPath = [{ x: stone.x, y: stone.y }];
  const step = 1 / PHYSICS.stepHz;
  let ticks = 0;
  while (stone.active && stone.x < freezeAtX && ticks < PHYSICS.stepHz * 12) {
    const sweeping = sweepFromX !== null && stone.x > sweepFromX;
    stepStonePhysics(view.match.stones, step, {
      sweepTeam: team, sweepIntensity: sweeping ? 0.95 : 0,
    });
    ticks++;
    if (ticks % 5 === 0) {
      view.actualPath.push({ x: stone.x, y: stone.y });
      if (sweeping) recordBrushMark(view.brushTrail, stone, 0.95, 1400);
    }
  }
  view.actualPath.push({ x: stone.x, y: stone.y });
  view.phase = 'sliding';
  view.sweepIntensity = sweepFromX !== null ? 0.95 : 0;
  return stone;
}

function buildStagedScene(kind) {
  const match = view.match;
  match.end = 4;
  match.score = { you: 3, cpu: 2 };
  match.lineScore = [{ you: 1, cpu: 0 }, { you: 0, cpu: 2 }, { you: 2, cpu: 0 }];
  match.hammer = 'you';
  view.stamina = 68;
  view.frozen = true;
  if (kind === 'cover') {
    stagedDeliver('cpu', 700, 46, 0, 1);            // CPU guard
    stagedDeliver('you', 888, 34, 0, 1);            // you draw in
    stagedDeliver('cpu', 918, -26, 0, -1);          // CPU answers
    stagedDeliver('you', 858, 62, 0, 1);            // you sit top house
    stagedDeliver('cpu', 738, -54, 0, -1);          // CPU second guard
    view.tactic = 'draw';
    view.aim = { angle: -0.055, speed: 370, spin: 1 };
    stagedSliding('you', -0.055, 370, 1, 512, 300);
    setCallout('LIVE — END 4, HAMMER: YOU', '六局鏖战，冰面见真章！ Sweep it past the guard!');
  } else if (kind === 'aim') {
    stagedDeliver('cpu', 700, 52, 0, 1);
    stagedDeliver('you', 880, -38, 0, -1);
    stagedDeliver('cpu', 904, 10, 0, 1);
    stagedDeliver('you', 744, -58, 0, -1);
    stagedDeliver('cpu', 866, 46, 0, 1);
    stagedDeliver('you', 936, -22, 0, -1);
    stagedDeliver('cpu', 712, -2, 0, -1);
    view.phase = 'aim';
    view.tactic = 'draw';
    view.aim = { angle: -0.052, speed: 366, spin: 1 };
    ghostCacheKey = '';
    refreshGhostPath();
    setCallout('TACTICAL DRAW — LAST STONE', 'OUT-TURN around the guard, settle on the button.');
    view.bigLabel = { head: 'TACTICAL AIM', sub: 'GHOST PATH SHOWS THE CURL BEFORE YOU THROW' };
  } else if (kind === 'sweep') {
    stagedDeliver('cpu', 706, 58, 0, 1);
    stagedDeliver('you', 888, 34, 0, 1);
    stagedDeliver('cpu', 912, -54, 0, -1);
    stagedDeliver('you', 846, 68, 0, 1);
    view.tactic = 'draw';
    view.aim = { angle: -0.055, speed: 374, spin: 1 };
    stagedSliding('you', -0.055, 374, 1, 838, 180);
    setCallout('CYAN = PLAN  •  AMBER = ACTUAL', '擦冰！把壶推得更远！ Sweeping straightens the line.');
    view.bigLabel = { head: 'SWEEP THE LINE', sub: 'BRUSHING BENDS THE STONE OFF ITS PLANNED PATH' };
  } else if (kind === 'score') {
    stagedDeliver('cpu', 922, -34, 0, -1);
    stagedDeliver('you', 894, 12, 0, 1);
    stagedDeliver('cpu', 708, 16, 0, 1);
    stagedDeliver('you', 878, -40, 0, -1);
    stagedDeliver('cpu', 946, 30, 0, 1);
    stagedDeliver('you', 914, 38, 0, 1);
    stagedDeliver('cpu', 700, -44, 0, -1);
    stagedDeliver('you', 902, -6, 0, 1);
    const result = recordEndScore(match);
    view.scoringIds = result.scoringIds;
    view.phase = 'end-banner';
    setCallout(`END 4 SCORE: ${result.team === 'you' ? 'YOU' : 'CPU'} +${result.points}`,
      `漂亮！完美落位！ Hammer passes to ${match.hammer === 'you' ? 'YOU' : 'CPU'}.`);
    view.bigLabel = {
      head: `END SCORE +${result.points}`,
      sub: `GOLD STONES COUNT — HAMMER TO ${match.hammer === 'you' ? 'YOU' : 'CPU'} IN END 5`,
    };
  }
}

// ---- controls ----
const spinIn = document.getElementById('spin-in');
const spinOut = document.getElementById('spin-out');
function syncSpinButtons() {
  spinIn.classList.toggle('on', view.aim.spin < 0);
  spinOut.classList.toggle('on', view.aim.spin > 0);
}
function chooseSpin(spin) {
  if (view.phase !== 'aim') return;
  view.aim.spin = spin;
  const preset = aimPresetForTactic(view.tactic, spin);
  view.aim.angle = preset.angle;
  ghostCacheKey = '';
  syncSpinButtons();
}
spinIn.addEventListener('click', () => chooseSpin(-1));
spinOut.addEventListener('click', () => chooseSpin(1));
document.getElementById('difficulty').addEventListener('change', (event) => {
  view.difficulty = event.target.value;
});
document.getElementById('new-match').addEventListener('click', () => {
  view.match = createMatch(rng);
  view.brushTrail = [];
  view.stamina = 100;
  view.banner = null;
  view.scoringIds = [];
  view.frozen = false;
  view.bigLabel = null;
  setCallout('RINKSIDE LIVE', openingCallout());
  startTurn(performance.now());
});
const soundButton = document.getElementById('sound-btn');
soundButton.addEventListener('click', () => {
  const on = audio.setEnabled(!audio.isEnabled());
  soundButton.textContent = on ? 'SOUND ON' : 'SOUND OFF';
  soundButton.classList.toggle('on', on);
  if (on) audio.unlock();
});
const sweepButton = document.getElementById('sweep-btn');
sweepButton.addEventListener('pointerdown', () => { sweepHeld = true; audio.unlock(); });
window.addEventListener('pointerup', () => { sweepHeld = false; });

attachAimInput(canvas, {
  isAiming: () => view.phase === 'aim' && !view.frozen,
  isSliding: () => view.phase === 'sliding' && !view.frozen,
  onPointerDown(point) {
    audio.unlock();
    if (view.phase !== 'aim' || view.frozen) return;
    for (const chip of TACTIC_CHIPS) {
      if (point.x >= chip.x && point.x <= chip.x + chip.width
        && point.y >= chip.y && point.y <= chip.y + chip.height) {
        view.tactic = chip.tactic;
        view.aim = aimPresetForTactic(chip.tactic, view.aim.spin);
        ghostCacheKey = '';
        setCallout(tacticLabel(chip.tactic), 'Drag back to trim line and weight, release to throw.');
      }
    }
  },
  onAimDrag(thrown) {
    view.aim.angle = thrown.angle;
    view.aim.speed = thrown.speed;
    ghostCacheKey = '';
  },
  onAimRelease(thrown) {
    if (view.phase !== 'aim' || thrown.length < 16) return;
    view.aim.angle = thrown.angle;
    view.aim.speed = thrown.speed;
    throwCurrentStone('you', view.aim);
  },
  onAimCancel() {
    view.aim = aimPresetForTactic(view.tactic, view.aim.spin);
    ghostCacheKey = '';
  },
  onSweepScrub(previous, current, reversalBoost) {
    scrubIntensity = Math.max(
      scrubIntensity,
      scrubIntensityFromPointer(previous, current, reversalBoost),
    );
  },
  onKey(key, down) {
    if (key === ' ') sweepHeld = down;
    if (!down || view.frozen) return;
    if (key === 'q' || key === 'Q') chooseSpin(-1);
    if (key === 'e' || key === 'E') chooseSpin(1);
    if (view.phase !== 'aim') return;
    const fine = 0.35;
    if (key === 'ArrowLeft') view.aim.angle -= 0.006 * fine * 3;
    if (key === 'ArrowRight') view.aim.angle += 0.006 * fine * 3;
    if (key === 'ArrowUp') view.aim.speed = Math.min(540, view.aim.speed + 6);
    if (key === 'ArrowDown') view.aim.speed = Math.max(80, view.aim.speed - 6);
    if (key === 'Escape') {
      view.aim = aimPresetForTactic(view.tactic, view.aim.spin);
    }
    if (key === 'Enter') throwCurrentStone('you', view.aim);
    ghostCacheKey = '';
  },
});

if (shotKind && ['cover', 'aim', 'sweep', 'score'].includes(shotKind)) {
  buildStagedScene(shotKind);
} else {
  startTurn(performance.now());
}
syncSpinButtons();
requestAnimationFrame(frame);
void SHEET;
