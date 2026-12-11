// Synthesized sounds: every effect is an oscillator (or filtered noise) made
// in code, so the game loads no audio files at all.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.12, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume = 0.08, filterFreq = 1200) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  const sounds = {
    flipper() { tone(190, 0.06, 'square', 0.06, 120); },
    bumper() { tone(880, 0.12, 'sine', 0.14, 440); noise(0.05, 0.05, 3000); },
    sling() { tone(320, 0.08, 'square', 0.08, 180); },
    target() { tone(1320, 0.09, 'triangle', 0.12); },
    lane() { tone(660, 0.08, 'triangle', 0.1, 990); },
    spinner() { tone(520, 0.05, 'sine', 0.07, 780); },
    ramp() { tone(440, 0.1, 'triangle', 0.1, 660); tone(660, 0.12, 'triangle', 0.1, 880); },
    skill() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.12), i * 70)); },
    star() { [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.11), i * 60)); },
    orbit() { [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'sine', 0.1), i * 60)); },
    jackpot() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.12), i * 55)); },
    multiball() { [440, 554, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.08), i * 70)); },
    launch() { noise(0.25, 0.09, 900); tone(220, 0.2, 'sawtooth', 0.05, 660); },
    drain() { tone(392, 0.35, 'sawtooth', 0.09, 98); },
    save() { tone(660, 0.1, 'triangle', 0.11); setTimeout(() => tone(990, 0.14, 'triangle', 0.11), 90); },
  };

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    play(name) {
      if (sounds[name]) sounds[name]();
    },
  };
}
