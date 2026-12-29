/* Procedural Web Audio Engine for Glyph Clepsydra */
window.GC = window.GC || {};

GC.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicInterval = null;
  let isPlayingMusic = false;
  let settings = { volume: 0.7, music: true, sfx: true };

  // Ancient D-minor pentatonic / Phrygian temple scale (Hz)
  const SCALE = [146.83, 155.56, 220.0, 233.08, 293.66, 311.13, 349.23, 440.0];
  let noteStep = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      applySettings(settings);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  function applySettings(next) {
    settings = Object.assign({}, settings, next);
    if (!masterGain) return;
    masterGain.gain.setTargetAtTime(settings.volume, ctx.currentTime, 0.05);
    musicGain.gain.setTargetAtTime(settings.music ? 0.28 : 0.0, ctx.currentTime, 0.08);
    sfxGain.gain.setTargetAtTime(settings.sfx ? 0.75 : 0.0, ctx.currentTime, 0.05);
  }

  function playTone(freq, duration, type, volume, targetGain, slideTo) {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.04, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(targetGain || sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function startMusic() {
    if (isPlayingMusic) return;
    if (!ensureContext()) return;
    isPlayingMusic = true;
    const playStep = () => {
      if (!settings.music || !ctx || ctx.state !== "running") return;
      const pattern = [0, 2, 4, 3, 5, 4, 2, 1];
      const idx = pattern[noteStep % pattern.length];
      const freq = SCALE[idx];
      // Soft ambient drone note
      if (noteStep % 4 === 0) {
        playTone(freq * 0.5, 3.2, "triangle", 0.09, musicGain);
      }
      // Sparse temple bell chime
      playTone(freq * 2, 1.8, "sine", 0.06, musicGain);
      noteStep++;
    };
    playStep();
    musicInterval = setInterval(playStep, 1800);
  }

  function stopMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
    isPlayingMusic = false;
  }

  function sfxClick() {
    playTone(520, 0.08, "triangle", 0.14, sfxGain, 320);
  }

  function sfxValve(on) {
    if (on) {
      playTone(280, 0.14, "triangle", 0.18, sfxGain, 440);
    } else {
      playTone(380, 0.12, "triangle", 0.15, sfxGain, 210);
    }
  }

  function sfxDrip() {
    playTone(880 + Math.random() * 240, 0.09, "sine", 0.08, sfxGain, 480);
  }

  function sfxWindGust() {
    if (!ensureContext() || !settings.sfx) return;
    const now = ctx.currentTime;
    const bufSize = ctx.sampleRate * 0.6;
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.3);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.6);
    filter.Q.value = 1.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    noise.start(now);
  }

  function sfxStageClear() {
    [440, 554.37, 659.25].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.35, "sine", 0.16, sfxGain), i * 110);
    });
  }

  function sfxWin() {
    [293.66, 369.99, 440, 587.33, 739.99].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.55, "triangle", 0.18, sfxGain), i * 120);
    });
  }

  function sfxLose() {
    [320, 260, 195, 140].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.36, "sawtooth", 0.1, sfxGain, f * 0.85), i * 110);
    });
  }

  return {
    ensureContext,
    applySettings,
    startMusic,
    stopMusic,
    sfxClick,
    sfxValve,
    sfxDrip,
    sfxWindGust,
    sfxStageClear,
    sfxWin,
    sfxLose
  };
})();
