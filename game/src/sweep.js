// Sweeping: brushing warms the ice ahead of the stone, so friction falls and
// the curl straightens. Both effects fade as the stone slows down.

export function applySweepFriction(intensity, stoneSpeed) {
  const grip = sweepGripFactor(intensity, stoneSpeed);
  return {
    frictionFactor: 1 - 0.35 * grip, // full sweep: friction x0.65
    curlFactor: 1 - 0.65 * grip,     // full sweep: curl x0.35
    grip,
  };
}

export function sweepGripFactor(intensity, stoneSpeed) {
  const clamped = Math.max(0, Math.min(1, intensity || 0));
  const speedFactor = Math.max(0.3, Math.min(1, stoneSpeed / 230));
  return clamped * speedFactor;
}

export function updateSweepStamina(stamina, intensity, dt) {
  const drain = 25 * Math.max(0, Math.min(1, intensity || 0)) * dt;
  return Math.max(0, stamina - drain);
}

export function scrubIntensityFromPointer(previous, current, reversalBoost) {
  if (!previous) return 0;
  const dx = current.x - previous.x;
  const dy = current.y - previous.y;
  const travel = Math.hypot(dx, dy);
  const scrub = Math.min(1, travel / 46);
  return Math.min(1, scrub + (reversalBoost || 0));
}

export function recordBrushMark(trail, stone, intensity, now) {
  trail.push({
    x: stone.x, y: stone.y,
    angle: Math.atan2(stone.vy, stone.vx),
    width: 13 + 15 * intensity,
    strength: 0.25 + 0.75 * intensity,
    born: now,
  });
  if (trail.length > 260) trail.splice(0, trail.length - 260);
  return trail;
}
