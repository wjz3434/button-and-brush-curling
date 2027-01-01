// Keyboard and mouse: drag back like a slingshot to set line and weight,
// Q/E pick the turn, scrubbing the mouse (or holding Space) sweeps the ice.

export function dragVectorToThrow(start, current, fineAim) {
  const dx = start.x - current.x;
  const dy = start.y - current.y;
  const length = Math.hypot(dx, dy);
  const sensitivity = fineAim ? 0.55 : 1.18;
  return {
    angle: Math.atan2(dy, dx),
    speed: Math.max(80, Math.min(540, 80 + length * sensitivity)),
    length,
  };
}

export function attachAimInput(canvas, handlers) {
  let dragStart = null;
  let lastPointer = null;
  let lastDirection = 0;
  const keys = new Set();

  function toCanvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 800,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvasPoint(event);
    handlers.onPointerDown(point);
    if (handlers.isAiming()) {
      dragStart = point;
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvasPoint(event);
    if (dragStart && handlers.isAiming()) {
      const fine = event.shiftKey || keys.has('Shift');
      handlers.onAimDrag(dragVectorToThrow(dragStart, point, fine), dragStart, point);
    } else if (handlers.isSliding()) {
      if (lastPointer) {
        const dx = point.x - lastPointer.x;
        const direction = Math.sign(dx);
        const reversal = direction !== 0 && lastDirection !== 0 && direction !== lastDirection;
        if (direction !== 0) lastDirection = direction;
        handlers.onSweepScrub(lastPointer, point, reversal ? 0.35 : 0);
      }
    }
    lastPointer = point;
  });

  function finishDrag(event) {
    if (!dragStart) return;
    const point = toCanvasPoint(event);
    const fine = event.shiftKey || keys.has('Shift');
    const thrown = dragVectorToThrow(dragStart, point, fine);
    dragStart = null;
    handlers.onAimRelease(thrown);
  }
  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', () => {
    dragStart = null;
    handlers.onAimCancel();
  });

  window.addEventListener('keydown', (event) => {
    keys.add(event.key);
    if (event.key === ' ') event.preventDefault();
    handlers.onKey(event.key, true);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    handlers.onKey(event.key, false);
  });

  return { isKeyDown: (key) => keys.has(key) };
}
