'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Web Audio Feedback Helper (Phase 3)
   Provides lightweight synthesized UI chimes and optional ambient temple
   soundscape so Settings controls work without external audio files.
   ========================================================================== */

(function (global) {
  let audioCtx = null;
  let ambientNodes = null;

  let currentSettings = {
    masterVolume: 0.8,
    musicEnabled: false,
    musicVolume: 0.6,
    sfxEnabled: true,
    sfxVolume: 0.75
  };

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

  /**
   * Computes final ambient music gain based on settings.
   */
  function getMusicGainValue() {
    if (!currentSettings.musicEnabled) {
      return 0;
    }
    return currentSettings.masterVolume * currentSettings.musicVolume * 0.06;
  }

  /**
   * Starts or updates the soft temple ambient drone.
   */
  function syncAmbientMusic() {
    const targetGain = getMusicGainValue();

    if (targetGain <= 0.0005) {
      if (ambientNodes && audioCtx) {
        ambientNodes.gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.12);
      }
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
      oscA.frequency.value = 110; // A2 warm temple drone
      oscB.frequency.value = 164.81; // E3 fifth harmony

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();
      ambientNodes = { oscA, oscB, gain };
    }

    ambientNodes.gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.25);
  }

  /**
   * Updates audio settings and applies volume changes immediately.
   */
  function updateSettings(nextSettings, allowStartMusic) {
    currentSettings = { ...currentSettings, ...nextSettings };
    if (allowStartMusic || ambientNodes) {
      syncAmbientMusic();
    }
  }

  /**
   * Plays a subtle sandstone/crystal UI chime when SFX is enabled.
   *
   * @param {'click'|'confirm'|'back'|'select'} kind - Chime tone preset.
   */
  function playChime(kind) {
    if (!currentSettings.sfxEnabled) {
      return;
    }

    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    if (sfxLevel <= 0.01) {
      return;
    }

    const ctx = ensureContext();
    if (!ctx) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const presets = {
        click: { startFreq: 520, endFreq: 660, duration: 0.09 },
        droplet: { startFreq: 720, endFreq: 1040, duration: 0.055 },
        select: { startFreq: 587.33, endFreq: 783.99, duration: 0.12 },
        confirm: { startFreq: 440, endFreq: 880, duration: 0.18 },
        back: { startFreq: 480, endFreq: 330, duration: 0.11 },
        warning: { startFreq: 620, endFreq: 460, duration: 0.16 },
        shatter: { startFreq: 540, endFreq: 140, duration: 0.34 }
      };

      const tone = presets[kind] || presets.click;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(tone.endFreq, now + tone.duration);

      const peak = Math.min(0.14, sfxLevel * 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + tone.duration + 0.02);
    } catch (err) {
      // Ignore audio scheduling errors in restricted environments
    }
  }

  /**
   * Plays a synthesized desert wind gust whoosh using filtered Web Audio noise.
   */
  function playWindGust(strength = 0.75) {
    if (!currentSettings.sfxEnabled) {
      return;
    }

    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    if (sfxLevel <= 0.01) {
      return;
    }

    const ctx = ensureContext();
    if (!ctx || typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
      return;
    }

    try {
      const duration = 1.05;
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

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
    } catch (err) {
      // Ignore audio errors cleanly
    }
  }

  /**
   * Plays a celebratory ascending victory fanfare upon completing the Final Obelisk.
   */
  function playVictoryFanfare() {
    if (!currentSettings.sfxEnabled) {
      return;
    }
    const sfxLevel = currentSettings.masterVolume * currentSettings.sfxVolume;
    if (sfxLevel <= 0.01) {
      return;
    }
    const ctx = ensureContext();
    if (!ctx) {
      return;
    }

    try {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      const baseTime = ctx.currentTime;
      const peak = Math.min(0.14, sfxLevel * 0.14);

      for (let i = 0; i < notes.length; i++) {
        const start = baseTime + i * 0.11;
        const dur = i === notes.length - 1 ? 0.55 : 0.24;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(notes[i], start);

        gain.gain.setValueAtTime(0.0005, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.03);
      }
    } catch (err) {
      // Ignore restricted audio errors
    }
  }

  global.TempleAudio = {
    updateSettings,
    playChime,
    playWindGust,
    playVictoryFanfare
  };
})(window);
