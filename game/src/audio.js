// Arena sound, synthesized with WebAudio: the rumble of a sliding stone,
// brush noise while sweeping, granite clacks and a short score chime.

export function createArenaAudio() {
  let ctx = null;
  let master = null;
  let slideGain = null;
  let enabled = true;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.5 : 0;
    master.connect(ctx.destination);
    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx, 2);
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    slideGain = ctx.createGain();
    slideGain.gain.value = 0;
    noise.connect(filter).connect(slideGain).connect(master);
    noise.start();
    return true;
  }

  function makeNoiseBuffer(audioCtx, seconds) {
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * seconds, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  function playStoneSlide(speed) {
    if (!ctx || !slideGain) return;
    const level = Math.max(0, Math.min(0.32, speed / 1400));
    slideGain.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
  }

  function playSweepBrush(intensity) {
    if (!ensureContext() || intensity < 0.15) return;
    const source = ctx.createBufferSource();
    source.buffer = makeNoiseBuffer(ctx, 0.16);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.10 * intensity, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  function playCollisionClack(impact) {
    if (!ensureContext()) return;
    const strength = Math.max(0.05, Math.min(0.6, impact / 420));
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.09);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(strength, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
  }

  function playScoreChime(points) {
    if (!ensureContext()) return;
    const notes = points > 1 ? [523, 659, 784] : [523, 659];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * 0.13;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.22, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
      osc.connect(gain).connect(master);
      osc.start(at);
      osc.stop(at + 0.55);
    });
  }

  function setEnabled(value) {
    enabled = value;
    if (master) master.gain.value = enabled ? 0.5 : 0;
    return enabled;
  }

  return {
    unlock: ensureContext,
    playStoneSlide,
    playSweepBrush,
    playCollisionClack,
    playScoreChime,
    setEnabled,
    isEnabled: () => enabled,
  };
}
