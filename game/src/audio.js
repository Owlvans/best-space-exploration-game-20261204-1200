// Procedural WebAudio: an ambient pad, engine hum, scan pings and a
// discovery arpeggio. Nothing is loaded; every sound is synthesized.

export function createAudio() {
  const state = {
    ctx: null, master: null, pad: null, engine: null, engineGain: null,
    muted: false, started: false,
  };

  function ensure() {
    if (state.ctx) return state.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    state.ctx = ctx;
    state.master = ctx.createGain();
    state.master.gain.value = 0.5;
    state.master.connect(ctx.destination);
    return ctx;
  }

  function startPad(ctx) {
    // Two detuned triangle waves through a slow-breathing lowpass: the hum
    // of a ship alone in the dark.
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(gain);
    gain.connect(state.master);
    const oscs = [55, 82.5, 110.3].map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = i === 1 ? 4 : 0;
      o.connect(filter);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    state.pad = { oscs, lfo, gain };
  }

  function startEngine(ctx) {
    // Looping filtered noise, quiet until the thrusters burn.
    const len = ctx.sampleRate * 1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 220;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(state.master);
    src.start();
    state.engine = src;
    state.engineGain = gain;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const ctx = state.ctx;
    if (!ctx || state.muted) return;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(state.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  return {
    start() {
      const ctx = ensure();
      if (!ctx || state.started) return;
      state.started = true;
      if (ctx.state === 'suspended') void ctx.resume();
      startPad(ctx);
      startEngine(ctx);
    },
    resume() {
      if (state.ctx && state.ctx.state === 'suspended') void state.ctx.resume();
    },
    setThrust(on) {
      if (!state.engineGain || !state.ctx) return;
      const target = state.muted ? 0 : on ? 0.11 : 0;
      state.engineGain.gain.setTargetAtTime(target, state.ctx.currentTime, 0.08);
    },
    scanTick(progress) {
      tone(880 + progress * 660, 0.12, 'sine', 0.12);
    },
    discovery(hazard) {
      if (hazard) {
        tone(196, 0.5, 'sawtooth', 0.14, 0, 98);
        tone(147, 0.6, 'sawtooth', 0.1, 0.08, 73);
      } else {
        // A rising fifth arpeggio: the find landing.
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, i * 0.09));
      }
    },
    dock() {
      [392, 523.25, 659.25].forEach((f, i) => tone(f, 0.7, 'sine', 0.14, i * 0.12));
    },
    toggleMute() {
      state.muted = !state.muted;
      if (state.master) state.master.gain.value = state.muted ? 0 : 0.5;
      return state.muted;
    },
  };
}
