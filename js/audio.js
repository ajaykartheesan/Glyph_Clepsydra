'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Procedural Web Audio Music & SFX Engine (Phase 18)
   Original synthesized temple music tracks (calm, storm, obelisk) and
   rate-limited procedural sound effects requiring zero external audio assets.
   ========================================================================== */

(function (global) {
  let audioCtx = null;
  let ambientNodes = null;
  let motifTimer = null;
  let motifStep = 0;
  let hasUserInteracted = false;
  let isPausedState = false;
  let isHiddenState = false;
  let activeMusicTheme = 'calm';
  let cachedNoiseBuffer = null;
  let cachedNoiseRate = 0;

  const lastSfxTimes = Object.create(null);
  const sfxPlayCounts = Object.create(null);

  const THEME_CONFIGS = {
    calm: {
      name: 'Sanctuary Calm',
      freqA: 110.0, // A2 warm drone
      freqB: 164.81, // E3 fifth
      filterFreq: 340,
      gainScale: 0.06,
      intervalMs: 1800,
      notes: [293.66, 329.63, 392.0, 440.0, 523.25, 392.0]
    },
    storm: {
      name: 'Sandstorm Tension',
      freqA: 98.0, // G2 deeper storm base
      freqB: 146.83, // D3 fifth
      filterFreq: 480,
      gainScale: 0.068,
      intervalMs: 1150,
      notes: [220.0, 233.08, 293.66, 329.63, 233.08, 196.0]
    },
    obelisk: {
      name: 'Final Obelisk Sanctum',
      freqA: 130.81, // C3 bright sanctum core
      freqB: 196.0, // G3 fifth
      filterFreq: 640,
      gainScale: 0.072,
      intervalMs: 1350,
      notes: [523.25, 587.33, 659.25, 783.99, 987.77, 783.99]
    }
  };

  const SFX_COOLDOWNS_MS = {
    click: 45,
    select: 45,
    back: 45,
    confirm: 60,
    droplet: 85,
    siphon: 780,
    match: 900,
    gate_unlock: 1200,
    crystal_balance: 950,
    warning: 1100,
    shatter: 800,
    wind: 1200,
    level_complete: 1200,
    victory: 1500
  };

  const UI_SFX_KINDS = new Set(['click', 'select', 'back', 'confirm']);

  let currentSettings = {
    masterVolume: 0.8,
    musicEnabled: false,
    musicVolume: 0.6,
    sfxEnabled: true,
    sfxVolume: 0.75
  };

  function getClockMs() {
    return Date.now();
  }

  /**
   * Guards against duplicate overlapping plays and blocks world SFX during pause.
   */
  function canTriggerSfx(kind) {
    if (!currentSettings.sfxEnabled) {
      return false;
    }
    if (isPausedState && !UI_SFX_KINDS.has(kind)) {
      return false;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    if (sfxLevel <= 0.01) {
      return false;
    }
    const minGap = SFX_COOLDOWNS_MS[kind] ?? 80;
    const nowMs = getClockMs();
    const prevMs = lastSfxTimes[kind] ?? -Infinity;
    if (nowMs - prevMs < minGap) {
      return false;
    }
    lastSfxTimes[kind] = nowMs;
    return true;
  }

  function recordSfxPlay(kind) {
    sfxPlayCounts[kind] = (sfxPlayCounts[kind] || 0) + 1;
  }

  /**
   * Marks explicit user gesture so background music can begin when enabled.
   */
  function markUserInteraction() {
    hasUserInteracted = true;
  }

  /**
   * Lazily creates and resumes the Web Audio context after a user gesture.
   */
  function ensureContext() {
    try {
      const AudioContextClass = global.AudioContext || global.webkitAudioContext;
      if (!AudioContextClass) {
        return null;
      }
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function setTargetAudioParam(param, value, now, timeConst) {
    if (!param) return;
    if (typeof param.setTargetAtTime === 'function') {
      param.setTargetAtTime(value, now, timeConst);
    } else if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(value, now);
    } else {
      param.value = value;
    }
  }

  /**
   * Computes final ambient music gain based on settings and pause state.
   */
  function getMusicGainValue() {
    if (!currentSettings.musicEnabled || isPausedState || isHiddenState) {
      return 0;
    }
    const preset = THEME_CONFIGS[activeMusicTheme] || THEME_CONFIGS.calm;
    return currentSettings.masterVolume * currentSettings.musicVolume * preset.gainScale;
  }

  function stopMotifScheduler() {
    if (motifTimer) {
      clearInterval(motifTimer);
      motifTimer = null;
    }
  }

  function playMotifPluck() {
    const targetGain = getMusicGainValue();
    if (targetGain <= 0.0005 || !audioCtx || !ambientNodes) {
      return;
    }
    const preset = THEME_CONFIGS[activeMusicTheme] || THEME_CONFIGS.calm;
    const freq = preset.notes[motifStep % preset.notes.length];
    motifStep += 1;

    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      osc.type = activeMusicTheme === 'obelisk' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const peak = Math.min(0.055, targetGain * 0.72);
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(peak, now + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

      osc.connect(noteGain);
      noteGain.connect(ambientNodes.filter);
      osc.start(now);
      osc.stop(now + 0.9);
    } catch (err) {
      // Ignore scheduling errors in constrained contexts
    }
  }

  function syncMotifScheduler() {
    const shouldRun = getMusicGainValue() > 0.0005 && hasUserInteracted && !isPausedState;
    stopMotifScheduler();
    if (!shouldRun) {
      return;
    }
    const preset = THEME_CONFIGS[activeMusicTheme] || THEME_CONFIGS.calm;
    motifTimer = setInterval(playMotifPluck, preset.intervalMs);
    if (motifTimer && typeof motifTimer.unref === 'function') {
      motifTimer.unref();
    }
  }

  /**
   * Starts or updates the layered procedural temple background music track.
   */
  function syncAmbientMusic() {
    const targetGain = getMusicGainValue();
    const preset = THEME_CONFIGS[activeMusicTheme] || THEME_CONFIGS.calm;

    if (targetGain <= 0.0005 || !hasUserInteracted) {
      if (ambientNodes && audioCtx) {
        setTargetAudioParam(ambientNodes.gain.gain, 0, audioCtx.currentTime, 0.14);
      }
      stopMotifScheduler();
      return;
    }

    const ctx = ensureContext();
    if (!ctx) {
      return;
    }

    if (!ambientNodes) {
      const gain = ctx.createGain();
      gain.gain.value = 0;

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.value = preset.freqA;
      oscB.frequency.value = preset.freqB;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = preset.filterFreq;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();
      ambientNodes = { oscA, oscB, filter, gain };
    } else {
      const now = ctx.currentTime;
      setTargetAudioParam(ambientNodes.oscA.frequency, preset.freqA, now, 0.35);
      setTargetAudioParam(ambientNodes.oscB.frequency, preset.freqB, now, 0.35);
      setTargetAudioParam(ambientNodes.filter.frequency, preset.filterFreq, now, 0.35);
    }

    setTargetAudioParam(ambientNodes.gain.gain, targetGain, ctx.currentTime, 0.25);
    syncMotifScheduler();
  }

  /**
   * Switches adaptive music atmosphere ('calm', 'storm', or 'obelisk').
   */
  function setMusicTheme(theme) {
    const nextTheme = THEME_CONFIGS[theme] ? theme : 'calm';
    if (nextTheme === activeMusicTheme) {
      return activeMusicTheme;
    }
    activeMusicTheme = nextTheme;
    motifStep = 0;
    if (ambientNodes || (currentSettings.musicEnabled && hasUserInteracted)) {
      syncAmbientMusic();
    }
    return activeMusicTheme;
  }

  /**
   * Freezes/mutes gameplay audio and pauses ambient music while game is paused.
   */
  function setPaused(paused) {
    const next = Boolean(paused);
    if (isPausedState === next) {
      return isPausedState;
    }
    isPausedState = next;
    syncAmbientMusic();
    return isPausedState;
  }

  /**
   * Freezes/restores ambient music cleanly when the browser tab loses or regains visibility.
   */
  function setHidden(hidden) {
    const next = Boolean(hidden);
    if (isHiddenState === next) {
      return isHiddenState;
    }
    isHiddenState = next;
    syncAmbientMusic();
    return isHiddenState;
  }

  /**
   * Updates audio settings and applies volume changes immediately.
   */
  function updateSettings(nextSettings, allowStartMusic) {
    if (allowStartMusic) {
      hasUserInteracted = true;
    }
    currentSettings = { ...currentSettings, ...nextSettings };
    if (allowStartMusic || ambientNodes) {
      syncAmbientMusic();
    }
  }

  /**
   * Schedules a single envelope-shaped oscillator helper for synthesized chimes.
   */
  function scheduleTone(ctx, startTime, startFreq, endFreq, duration, peak, waveType = 'sine') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0005, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.025);
  }

  /**
   * Plays a rate-limited temple/crystal sound effect when SFX is enabled.
   *
   * @param {'click'|'select'|'confirm'|'back'|'droplet'|'match'|'warning'|'shatter'} kind
   */
  function playChime(kind) {
    hasUserInteracted = true;
    const key = kind || 'click';
    if (!canTriggerSfx(key)) {
      return false;
    }

    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }

    try {
      const now = ctx.currentTime;
      const peak = Math.min(0.14, sfxLevel * 0.14);

      if (key === 'match') {
        scheduleTone(ctx, now, 523.25, 523.25, 0.24, peak * 0.9, 'sine');
        scheduleTone(ctx, now + 0.06, 783.99, 783.99, 0.28, peak * 0.85, 'triangle');
        recordSfxPlay('match');
        return true;
      }

      if (key === 'shatter') {
        scheduleTone(ctx, now, 580, 130, 0.34, peak, 'sawtooth');
        scheduleTone(ctx, now + 0.04, 860, 210, 0.26, peak * 0.7, 'triangle');
        recordSfxPlay('shatter');
        return true;
      }

      const presets = {
        click: { startFreq: 520, endFreq: 660, duration: 0.09, wave: 'sine' },
        droplet: { startFreq: 720, endFreq: 1080, duration: 0.06, wave: 'sine' },
        select: { startFreq: 587.33, endFreq: 783.99, duration: 0.12, wave: 'sine' },
        confirm: { startFreq: 440, endFreq: 880, duration: 0.18, wave: 'sine' },
        back: { startFreq: 480, endFreq: 330, duration: 0.11, wave: 'sine' },
        warning: { startFreq: 620, endFreq: 440, duration: 0.18, wave: 'triangle' }
      };

      const tone = presets[key] || presets.click;
      scheduleTone(ctx, now, tone.startFreq, tone.endFreq, tone.duration, peak, tone.wave);
      recordSfxPlay(key);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Plays subtle bubbling water flow feedback while the siphon transfers water.
   */
  function playSiphonFlow(flowIntensity = 0.5) {
    if (!canTriggerSfx('siphon')) {
      return false;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }
    try {
      const now = ctx.currentTime;
      const peak = Math.min(0.08, sfxLevel * (0.04 + Math.min(1, Math.abs(flowIntensity)) * 0.04));
      scheduleTone(ctx, now, 310, 460, 0.12, peak, 'sine');
      scheduleTone(ctx, now + 0.09, 430, 350, 0.11, peak * 0.8, 'sine');
      recordSfxPlay('siphon');
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Plays a deep sandstone rumble + rising seal-open chord when the Ancient Gate unlocks.
   */
  function playGateUnlock() {
    hasUserInteracted = true;
    if (!canTriggerSfx('gate_unlock')) {
      return false;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }
    try {
      const now = ctx.currentTime;
      const peak = Math.min(0.14, sfxLevel * 0.14);
      scheduleTone(ctx, now, 118, 68, 0.42, peak * 0.9, 'triangle');
      scheduleTone(ctx, now + 0.05, 329.63, 440, 0.28, peak * 0.75, 'sine');
      scheduleTone(ctx, now + 0.16, 659.25, 659.25, 0.36, peak * 0.8, 'triangle');
      recordSfxPlay('gate_unlock');
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Plays a delicate crystalline ping when stabilizing or recovering beam balance.
   */
  function playCrystalBalance() {
    hasUserInteracted = true;
    if (!canTriggerSfx('crystal_balance')) {
      return false;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }
    try {
      const now = ctx.currentTime;
      const peak = Math.min(0.085, sfxLevel * 0.085);
      scheduleTone(ctx, now, 880, 1174.66, 0.14, peak, 'sine');
      recordSfxPlay('crystal_balance');
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Plays a synthesized desert wind gust whoosh using filtered Web Audio noise.
   */
  function playWindGust(strength = 0.75) {
    if (!canTriggerSfx('wind')) {
      return false;
    }

    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx || typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
      return false;
    }

    try {
      const duration = 1.05;
      const sampleRate = ctx.sampleRate || 44100;
      if (!cachedNoiseBuffer || cachedNoiseRate !== sampleRate) {
        const frameCount = Math.max(1, Math.floor(sampleRate * duration));
        cachedNoiseBuffer = ctx.createBuffer(1, frameCount, sampleRate);
        const data = cachedNoiseBuffer.getChannelData(0);
        for (let i = 0; i < frameCount; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        cachedNoiseRate = sampleRate;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = cachedNoiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.8;
      const now = ctx.currentTime;
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(560, now + 0.35);
      filter.frequency.exponentialRampToValueAtTime(210, now + duration);

      const gain = ctx.createGain();
      const peak = Math.min(0.11, sfxLevel * (0.05 + Math.min(1, Math.max(0, strength)) * 0.06));
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration + 0.02);
      recordSfxPlay('wind');
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Plays an uplifting sandstone bell progression for standard level completions (Levels 1-4).
   */
  function playLevelComplete() {
    hasUserInteracted = true;
    if (!canTriggerSfx('level_complete')) {
      return false;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }
    try {
      const notes = [440.0, 554.37, 659.25, 880.0];
      const baseTime = ctx.currentTime;
      const peak = Math.min(0.13, sfxLevel * 0.13);
      for (let i = 0; i < notes.length; i++) {
        scheduleTone(
          ctx,
          baseTime + i * 0.1,
          notes[i],
          notes[i],
          i === notes.length - 1 ? 0.38 : 0.2,
          peak,
          i === notes.length - 1 ? 'triangle' : 'sine'
        );
      }
      recordSfxPlay('level_complete');
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Plays a celebratory multi-voice ascending victory fanfare upon completing the Final Obelisk.
   */
  function playVictoryFanfare() {
    hasUserInteracted = true;
    if (!canTriggerSfx('victory')) {
      return false;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }

    try {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      const baseTime = ctx.currentTime;
      const peak = Math.min(0.14, sfxLevel * 0.14);

      for (let i = 0; i < notes.length; i++) {
        const start = baseTime + i * 0.11;
        const dur = i === notes.length - 1 ? 0.58 : 0.24;
        scheduleTone(ctx, start, notes[i], notes[i], dur, peak, i === notes.length - 1 ? 'triangle' : 'sine');
      }
      scheduleTone(ctx, baseTime + 0.44, 523.25, 523.25, 0.55, peak * 0.65, 'sine');
      recordSfxPlay('victory');
      return true;
    } catch (err) {
      return false;
    }
  }

  function getStateSnapshot() {
    return {
      theme: activeMusicTheme,
      themeName: (THEME_CONFIGS[activeMusicTheme] && THEME_CONFIGS[activeMusicTheme].name) || 'Sanctuary Calm',
      isPaused: isPausedState,
      isHidden: isHiddenState,
      hasUserInteracted,
      musicGain: getMusicGainValue(),
      settings: { ...currentSettings },
      sfxCounts: { ...sfxPlayCounts }
    };
  }

  global.TempleAudio = {
    THEME_CONFIGS,
    markUserInteraction,
    updateSettings,
    setMusicTheme,
    setPaused,
    setHidden,
    playChime,
    playSiphonFlow,
    playGateUnlock,
    playCrystalBalance,
    playWindGust,
    playLevelComplete,
    playVictoryFanfare,
    getStateSnapshot
  };
})(window);
