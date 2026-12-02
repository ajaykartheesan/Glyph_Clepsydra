'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Crystal & Tilting Beam System (Phase 9)
   Provides reusable data/state models for TiltingBeam, CrystalPayload, and
   BalanceSystem, keeping beam geometry, rotation limits, and stability
   calculations cleanly separated from Canvas rendering.
   Full balancing physics, desert wind, and erosion remain reserved for later phases.
   ========================================================================== */

(function (global) {
  /**
   * Clamps a numeric value between min and max bounds.
   */
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Represents the carved stone balance beam rotating around a central fulcrum.
   */
  class TiltingBeam {
    constructor(options = {}) {
      this.pivotX = options.pivotX ?? 580;
      this.pivotY = options.pivotY ?? 405;
      this.length = options.length ?? 260;
      this.thickness = options.thickness ?? 20;

      // Realistic rotation limits (default +/- 15 degrees in radians)
      this.maxAngle = Math.max(0.05, options.maxAngle ?? (15 * Math.PI) / 180);
      this.angle = clamp(options.initialAngle ?? 0, -this.maxAngle, this.maxAngle);
      this.targetAngle = this.angle;

      // Prepared properties for future torque / balancing physics
      this.angularVelocity = 0;
      this.inertia = options.inertia ?? 1.0;
      this.damping = options.damping ?? 0.92;
      this.smoothSpeed = options.smoothSpeed ?? 3.6;
    }

    /**
     * Sets an immediate clamped beam angle in radians.
     */
    setAngle(radians) {
      this.angle = clamp(Number(radians) || 0, -this.maxAngle, this.maxAngle);
      this.targetAngle = this.angle;
    }

    /**
     * Sets a smooth target angle clamped within visual rotation limits.
     */
    setTargetAngle(radians) {
      this.targetAngle = clamp(Number(radians) || 0, -this.maxAngle, this.maxAngle);
    }

    /**
     * Nudges the target angle smoothly by deltaRadians within rotation limits.
     */
    nudgeTargetAngle(deltaRadians) {
      this.setTargetAngle(this.targetAngle + deltaRadians);
    }

    /**
     * Returns current tilt angle in degrees rounded to 1 decimal place.
     */
    getAngleDegrees() {
      return Math.round(((this.angle * 180) / Math.PI) * 10) / 10;
    }

    /**
     * Returns normalized tilt ratio (0.0 = level, 1.0 = at tilt limit).
     */
    getTiltRatio() {
      return clamp(Math.abs(this.angle) / this.maxAngle, 0, 1);
    }

    /**
     * Converts beam-local coordinates (relative to pivot) into virtual stage world coordinates.
     */
    localToWorld(localX, localY) {
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      return {
        x: this.pivotX + localX * cos - localY * sin,
        y: this.pivotY + localX * sin + localY * cos
      };
    }

    /**
     * Smoothly interpolates beam angle toward targetAngle using elapsed seconds.
     */
    update(dt) {
      if (dt <= 0) return;
      const blend = Math.min(1, dt * this.smoothSpeed);
      this.angle += (this.targetAngle - this.angle) * blend;
      this.angle = clamp(this.angle, -this.maxAngle, this.maxAngle);
    }
  }

  /**
   * Represents the fragile glowing cyan crystal payload seated on the TiltingBeam.
   */
  class CrystalPayload {
    constructor(options = {}) {
      this.beam = options.beam;
      // Normalized position along usable beam span (-0.82 left .. 0 center .. +0.82 right)
      this.normalizedPos = clamp(options.normalizedPos ?? 0, -0.82, 0.82);

      // Prepared properties for future balancing & fragility physics
      this.mass = options.mass ?? 1.0;
      this.friction = options.friction ?? 0.85;
      this.warningRatio = options.warningRatio ?? 0.4;
      this.dangerRatio = options.dangerRatio ?? 0.72;

      this.floatPhase = 0;
      this.floatAmplitude = options.floatAmplitude ?? 3.2;
      this.stabilityScore = 1.0;
    }

    /**
     * Sets crystal position along the beam safely inside the stone end-caps.
     */
    setPositionAlongBeam(normalizedPos) {
      this.normalizedPos = clamp(Number(normalizedPos) || 0, -0.82, 0.82);
    }

    /**
     * Returns crystal base contact point in beam-local coordinates (seated on top surface).
     */
    getLocalAnchor() {
      const usableHalfSpan = this.beam.length * 0.42;
      return {
        x: this.normalizedPos * usableHalfSpan,
        y: -this.beam.thickness / 2
      };
    }

    /**
     * Returns crystal base contact point in virtual stage world coordinates.
     */
    getWorldAnchor() {
      const local = this.getLocalAnchor();
      return this.beam.localToWorld(local.x, local.y);
    }

    /**
     * Computes crystal stability status ('stable' | 'unstable' | 'danger') from beam tilt & offset.
     */
    getStabilityState() {
      const tiltRatio = this.beam.getTiltRatio();
      const offsetPenalty = Math.abs(this.normalizedPos) * 0.22 * tiltRatio;
      const risk = clamp(tiltRatio + offsetPenalty, 0, 1);

      if (risk >= this.dangerRatio) {
        return {
          level: 'danger',
          label: 'IN DANGER',
          risk,
          stabilityPercent: Math.round((1 - risk) * 100)
        };
      }

      if (risk >= this.warningRatio) {
        return {
          level: 'unstable',
          label: 'UNSTABLE',
          risk,
          stabilityPercent: Math.round((1 - risk) * 100)
        };
      }

      return {
        level: 'stable',
        label: 'STABLE',
        risk,
        stabilityPercent: Math.round((1 - risk) * 100)
      };
    }

    /**
     * Updates subtle floating crystal shimmer phase and stability metric.
     */
    update(dt) {
      if (dt <= 0) return;
      this.floatPhase += dt * 2.4;
      this.stabilityScore = 1 - this.getStabilityState().risk;
    }
  }

  /**
   * Coordinates the TiltingBeam and CrystalPayload as a unified chamber system.
   */
  class BalanceSystem {
    constructor(config = {}) {
      this.beam = new TiltingBeam({
        pivotX: config.pivotX ?? 580,
        pivotY: config.pivotY ?? 405,
        length: config.length ?? 260,
        thickness: config.thickness ?? 20,
        maxAngle: config.maxAngle ?? (15 * Math.PI) / 180,
        initialAngle: config.initialAngle ?? 0
      });

      this.crystal = new CrystalPayload({
        beam: this.beam,
        normalizedPos: config.crystalPos ?? 0
      });

      this.manualBias = 0; // Manual tilt preview offset (-maxAngle .. +maxAngle)
      this.idleTime = 0;
      this.idleAmplitude = config.idleAmplitude ?? 0.032; // Gentle ~1.8 deg ambient sway when neutral
      this.lastConfig = null;
    }

    /**
     * Configures beam and crystal properties for a specific temple chamber.
     */
    configureForChamber(chamber) {
      this.lastConfig = chamber ? { ...chamber } : {};
      const maxDeg = chamber && chamber.beamMaxDeg !== undefined ? chamber.beamMaxDeg : 15;
      this.beam.maxAngle = (maxDeg * Math.PI) / 180;

      const initAngle = chamber && chamber.beamInitialAngle !== undefined ? chamber.beamInitialAngle : 0;
      const crystalPos = chamber && chamber.crystalPos !== undefined ? chamber.crystalPos : 0;

      this.manualBias = clamp(initAngle, -this.beam.maxAngle, this.beam.maxAngle);
      this.idleTime = 0;
      this.beam.setAngle(this.manualBias);
      this.crystal.setPositionAlongBeam(crystalPos);
      this.crystal.floatPhase = 0;
    }

    /**
     * Resets the beam and crystal back to the chamber's initial configuration.
     */
    reset() {
      this.configureForChamber(this.lastConfig || {});
    }

    /**
     * Nudges the visual tilt preview left or right within the beam's limits.
     */
    nudgeTilt(deltaRadians) {
      this.manualBias = clamp(this.manualBias + deltaRadians, -this.beam.maxAngle, this.beam.maxAngle);
      this.beam.setTargetAngle(this.manualBias);
    }

    /**
     * Sets a direct manual tilt angle (clamped to beam rotation limits).
     */
    setTilt(radians) {
      this.manualBias = clamp(Number(radians) || 0, -this.beam.maxAngle, this.beam.maxAngle);
      this.beam.setTargetAngle(this.manualBias);
    }

    /**
     * Advances smooth beam rotation and crystal animation using elapsed time.
     */
    update(dt, isPaused, activeTiltInput = 0) {
      if (isPaused || dt <= 0) {
        return;
      }

      this.idleTime += dt;

      if (activeTiltInput !== 0) {
        // Apply continuous manual preview tilt while Q/E is held
        const rate = 0.42; // radians per second
        this.manualBias = clamp(
          this.manualBias + activeTiltInput * rate * dt,
          -this.beam.maxAngle,
          this.beam.maxAngle
        );
      }

      // Gentle ambient motion when centered; stays clamped inside [-maxAngle, +maxAngle]
      const idleWave = Math.sin(this.idleTime * 1.1) * this.idleAmplitude;
      const combinedTarget =
        Math.abs(this.manualBias) > 0.005 ? this.manualBias : idleWave;

      this.beam.setTargetAngle(combinedTarget);
      this.beam.update(dt);
      this.crystal.update(dt);
    }

    /**
     * Returns a lightweight read-only snapshot for rendering and hitboxes.
     */
    getSnapshot() {
      const anchorWorld = this.crystal.getWorldAnchor();
      const stability = this.crystal.getStabilityState();
      return {
        beam: this.beam,
        crystal: this.crystal,
        angle: this.beam.angle,
        angleDegrees: this.beam.getAngleDegrees(),
        tiltRatio: this.beam.getTiltRatio(),
        crystalWorld: anchorWorld,
        stability
      };
    }
  }

  global.CrystalBalanceSystem = {
    TiltingBeam,
    CrystalPayload,
    BalanceSystem
  };
})(window);
