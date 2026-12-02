'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Desert Wind & Erosion System (Phase 11)
   Provides a deterministic, elapsed-time-based desert wind simulation with
   smooth direction/strength transitions, gust warnings, lightweight sand
   particle bursts, and subtle temple erosion state.
   ========================================================================== */

(function (global) {
  const STAGE_WIDTH = 1200;
  const STAGE_HEIGHT = 640;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Deterministic pseudo-random helper in [0, 1) for repeatable particle layouts.
   */
  function seededUnit(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  /**
   * Simulates dynamic desert wind, sand gusts, and subtle temple erosion.
   */
  class DesertWind {
    constructor(config = {}) {
      this.particleCount = config.particleCount || 42;
      this.particles = [];
      this.configure(config);
    }

    /**
     * Configures wind behavior for a chamber (e.g., disabled for Level 1, active for Level 2).
     */
    configure(config = {}) {
      this.particleCount = Math.max(12, config.particleCount || 42);
      this.config = {
        enabled: Boolean(config.enabled),
        mode: ['subterranean', 'storm', 'obelisk', 'surface'].includes(config.mode) ? config.mode : 'surface',
        baseStrength: clamp(config.baseStrength ?? 0.28, 0, 1),
        gustStrength: clamp(config.gustStrength ?? 0.85, 0, 1),
        gustPeriod: Math.max(4, config.gustPeriod ?? 11.0),
        warningLeadTime: Math.max(0.8, config.warningLeadTime ?? 2.4),
        gustDuration: Math.max(1.0, config.gustDuration ?? 3.2),
        directionPeriod: Math.max(6.0, config.directionPeriod ?? 16.0),
        crystalPushGain: config.crystalPushGain ?? 0.42,
        beamTorqueGain: config.beamTorqueGain ?? 0.22
      };
      this.stageMultiplier = 1;
      this.reset();
    }

    setStageMultiplier(mult) {
      this.stageMultiplier = clamp(Number(mult) || 1, 0.4, 1.8);
    }

    /**
     * Resets elapsed simulation state, wind force, erosion level, and sand particles.
     */
    reset() {
      this.elapsedTime = 0;
      this.stageMultiplier = 1;
      this.direction = this.config.enabled ? 1 : 0;
      this.strength = this.config.enabled ? this.config.baseStrength : 0;
      this.phase = this.config.enabled ? 'breeze' : 'calm';
      this.erosionLevel = 0;
      this.warningMessage = '';
      this.initParticles();
    }

    /**
     * Initializes a fixed-size pool of sand particles without per-frame allocations.
     */
    initParticles() {
      this.particles = [];
      for (let i = 0; i < this.particleCount; i++) {
        this.particles.push({
          x: seededUnit(i + 1) * STAGE_WIDTH,
          y: 78 + seededUnit(i + 101) * (STAGE_HEIGHT - 125),
          speedFactor: 0.75 + seededUnit(i + 201) * 0.6,
          size: 1.4 + seededUnit(i + 301) * 2.1,
          phase: seededUnit(i + 401) * Math.PI * 2,
          alpha: 0.28 + seededUnit(i + 501) * 0.45
        });
      }
    }

    /**
     * Returns signed normalized wind force (-1 Westward .. 0 Calm .. +1 Eastward).
     */
    getSignedForce() {
      if (!this.config.enabled) return 0;
      return clamp(this.direction * this.strength * this.stageMultiplier, -1, 1);
    }

    /**
     * Returns physics forces to apply to the CrystalPayload and TiltingBeam.
     */
    getPhysicsForces() {
      if (!this.config.enabled) {
        return { crystalAccel: 0, beamTorque: 0, windIntensity: 0 };
      }
      const signed = this.getSignedForce();
      return {
        crystalAccel: signed * this.config.crystalPushGain,
        beamTorque: signed * this.config.beamTorqueGain,
        windIntensity: this.strength
      };
    }

    /**
     * Advances wind direction, gust schedule, erosion wear, and sand particles by dt seconds.
     */
    update(dt, isPaused) {
      if (isPaused || dt <= 0) {
        return this.getSnapshot();
      }

      if (!this.config.enabled) {
        this.strength = 0;
        this.direction = 0;
        this.phase = 'calm';
        this.warningMessage = '';
        return this.getSnapshot();
      }

      this.elapsedTime += dt;

      // 1. Smoothly oscillating wind direction (+1 Eastward / -1 Westward)
      const dirWave = Math.cos((this.elapsedTime / this.config.directionPeriod) * Math.PI * 2);
      const targetDirection = Math.tanh(2.2 * dirWave);
      this.direction += (targetDirection - this.direction) * Math.min(1, dt * 2.5);

      // 2. Deterministic gust cycle: breeze -> warning -> strong gust -> smooth decay
      const period = this.config.gustPeriod;
      const gustDur = Math.min(period * 0.5, this.config.gustDuration);
      const warnDur = Math.min(period - gustDur - 0.5, this.config.warningLeadTime);
      const gustStart = period - gustDur;
      const warnStart = gustStart - warnDur;
      const cycleTime = this.elapsedTime % period;

      const ambientRipple = Math.sin(this.elapsedTime * 1.35) * 0.06;
      let targetStrength = clamp(this.config.baseStrength + ambientRipple, 0.08, 1);

      if (cycleTime >= gustStart) {
        this.phase = 'gust';
        const gustProgress = (cycleTime - gustStart) / gustDur; // 0..1
        const bell = Math.sin(gustProgress * Math.PI); // Smooth 0 -> 1 -> 0 envelope
        targetStrength =
          this.config.baseStrength +
          (this.config.gustStrength - this.config.baseStrength) * bell;
        const dirText = this.direction >= 0 ? 'Eastward' : 'Westward';
        this.warningMessage = `Strong ${dirText} Gust Active! Counter-balance with Q / E`;
      } else if (cycleTime >= warnStart) {
        this.phase = 'warning';
        const ramp = (cycleTime - warnStart) / Math.max(0.1, warnDur);
        targetStrength = this.config.baseStrength + ramp * 0.14;
        const dirText = targetDirection >= 0 ? 'Eastward' : 'Westward';
        this.warningMessage = `Warning: Strong ${dirText} Desert Gust Approaching!`;
      } else {
        this.phase = 'breeze';
        this.warningMessage = '';
      }

      // Smooth intensity transitions (never instantaneous jumps)
      this.strength += (targetStrength - this.strength) * Math.min(1, dt * 3.4);
      this.strength = clamp(this.strength, 0, 1);

      // 3. Accumulate subtle temple sandstone erosion wear over time
      this.erosionLevel = clamp(this.erosionLevel + this.strength * dt * 0.035, 0, 1);

      // 4. Advance sand particles across the chamber
      const baseSpeed = 135 + this.strength * 540;
      const vx = this.direction * baseSpeed;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += vx * p.speedFactor * dt;
        p.y += Math.sin(this.elapsedTime * 2.2 + p.phase) * (12 + this.strength * 24) * dt;

        // Wrap particles seamlessly across stage boundaries
        if (p.x > STAGE_WIDTH + 30) {
          p.x = -30;
        } else if (p.x < -30) {
          p.x = STAGE_WIDTH + 30;
        }

        if (p.y < 72) p.y = STAGE_HEIGHT - 55;
        if (p.y > STAGE_HEIGHT - 45) p.y = 76;
      }

      return this.getSnapshot();
    }

    /**
     * Returns a lightweight read-only snapshot for HUD and rendering.
     */
    getSnapshot() {
      const pct = this.config.enabled ? Math.round(this.strength * 100) : 0;
      const dirLabel = !this.config.enabled
        ? 'CALM'
        : Math.abs(this.direction) < 0.12
          ? 'SHIFTING'
          : this.direction > 0
            ? 'EASTWARD'
            : 'WESTWARD';

      return {
        enabled: this.config.enabled,
        mode: this.config.mode,
        direction: this.direction,
        strength: this.strength,
        strengthPercent: pct,
        directionLabel: dirLabel,
        phase: this.phase,
        warningMessage: this.warningMessage,
        erosionLevel: this.erosionLevel,
        particles: this.particles
      };
    }
  }

  global.DesertWindSystem = {
    DesertWind
  };
})(window);
