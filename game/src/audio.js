// Sound: every effect synthesized with WebAudio oscillators and noise, no audio files. The
// context starts on the first key or click (browsers require a gesture); M mutes.

const VOICES = {
  shoot: { type: 'square', f: 880, f2: 660, d: 0.04, v: 0.025 },
  eshoot: { type: 'triangle', f: 320, f2: 260, d: 0.05, v: 0.02 },
  needle: { type: 'sawtooth', f: 1400, f2: 500, d: 0.12, v: 0.05 },
  catch: { type: 'sine', f: 980, f2: 1320, d: 0.06, v: 0.05 },
  graze: { type: 'sine', f: 2200, f2: 2600, d: 0.03, v: 0.02 },
  fling: { type: 'sawtooth', f: 220, f2: 1200, d: 0.22, v: 0.09 },
  burst: { type: 'sawtooth', f: 600, f2: 60, d: 0.4, v: 0.12, noise: 0.3 },
  pop: { type: 'square', f: 300, f2: 90, d: 0.08, v: 0.05, noise: 0.1 },
  boom: { type: 'square', f: 160, f2: 40, d: 0.25, v: 0.09, noise: 0.25 },
  bossdie: { type: 'sawtooth', f: 120, f2: 20, d: 1.2, v: 0.16, noise: 0.6 },
  hit: { type: 'sawtooth', f: 400, f2: 30, d: 0.6, v: 0.16, noise: 0.5 },
  dash: { type: 'sine', f: 300, f2: 900, d: 0.1, v: 0.05 },
  gem: { type: 'sine', f: 1500, f2: 1800, d: 0.03, v: 0.015 },
  power: { type: 'square', f: 520, f2: 1560, d: 0.25, v: 0.07 },
  life: { type: 'square', f: 660, f2: 1980, d: 0.4, v: 0.08 },
  combo: { type: 'triangle', f: 700, f2: 1400, d: 0.12, v: 0.06 },
  wave: { type: 'triangle', f: 330, f2: 660, d: 0.35, v: 0.08 },
  warning: { type: 'sawtooth', f: 180, f2: 140, d: 0.9, v: 0.1 },
  clear: { type: 'triangle', f: 523, f2: 1046, d: 0.5, v: 0.08 },
  phase: { type: 'sawtooth', f: 90, f2: 300, d: 0.5, v: 0.1 },
  draft: { type: 'sine', f: 440, f2: 880, d: 0.3, v: 0.06 },
  pick: { type: 'square', f: 880, f2: 1320, d: 0.15, v: 0.06 },
  over: { type: 'sawtooth', f: 300, f2: 40, d: 1.4, v: 0.14 },
  steal: { type: 'triangle', f: 900, f2: 300, d: 0.1, v: 0.05 },
  deflect: { type: 'square', f: 1800, f2: 1700, d: 0.02, v: 0.02 },
  charge: { type: 'sawtooth', f: 200, f2: 500, d: 0.2, v: 0.05 },
  shield: { type: 'sine', f: 600, f2: 200, d: 0.3, v: 0.08 },
};

export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;
  const lastPlayed = {};

  function unlock() {
    if (ctx) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);

  function play(name) {
    const v = VOICES[name];
    if (!ctx || muted || !v) return;
    const now = ctx.currentTime;
    if (lastPlayed[name] && now - lastPlayed[name] < 0.03) return;
    lastPlayed[name] = now;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(v.v, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + v.d);
    gain.connect(ctx.destination);
    const osc = ctx.createOscillator();
    osc.type = v.type;
    osc.frequency.setValueAtTime(v.f, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, v.f2), now + v.d);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + v.d);
    if (v.noise) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(v.v * v.noise * 3, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + v.d);
      src.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + v.d);
    }
  }

  return {
    playEvents(events) { for (const e of events) play(e); },
    toggleMute() { muted = !muted; return muted; },
  };
}
