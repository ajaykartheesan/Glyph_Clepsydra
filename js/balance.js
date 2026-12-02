'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Crystal Balancing Physics System (Phase 10)
   Implements real, playable beam & crystal physics (gravity, torque,
   angular acceleration, damping, static/kinetic friction, momentum,
   edge-fall detection, and 3-tier stability states) separated from rendering.
   Desert wind and erosion remain reserved for future phases.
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

      // Rotational physics parameters
      this.angularVelocity = 0;
      this.inertia = Math.max(0.2, options.inertia ?? 1.0);
      this.dampingRate = Math.max(0.1, options.dampingRate ?? 3.2);
      this.restoringStiffness = options.restoringStiffness ?? 0.38;
      this.controlTorqueGain = options.controlTorqueGain ?? 1.55;
      this.gravityTorqueGain = options.gravityTorqueGain ?? 0.72;
      this.smoothSpeed = options.smoothSpeed ?? 3.6;
    }

    /**
     * Sets an immediate clamped beam angle and clears angular velocity.
     */
    setAngle(radians) {
      this.angle = clamp(Number(radians) || 0, -this.maxAngle, this.maxAngle);
      this.targetAngle = this.angle;
      this.angularVelocity = 0;
    }

    /**
     * Sets a smooth target angle clamped within rotation limits.
     */
    setTargetAngle(radians) {
      this.targetAngle = clamp(Number(radians) || 0, -this.maxAngle, this.maxAngle);
    }

    /**
     * Nudges angular velocity directly for responsive click/tap impulses.
     */
    applyImpulse(deltaOmega) {
      this.angularVelocity = clamp(this.angularVelocity + deltaOmega, -1.6, 1.6);
    }

    /**
     * Steps rotational dynamics using torque, inertia, exponential damping, and angle limits.
     */
    stepPhysics(dt, totalTorque) {
      if (dt <= 0) return;

      const angularAccel = totalTorque / this.inertia;
      this.angularVelocity += angularAccel * dt;
      this.angularVelocity *= Math.exp(-this.dampingRate * dt);
      this.angle += this.angularVelocity * dt;

      if (this.angle >= this.maxAngle) {
        this.angle = this.maxAngle;
        if (this.angularVelocity > 0) this.angularVelocity = 0;
      } else if (this.angle <= -this.maxAngle) {
        this.angle = -this.maxAngle;
        if (this.angularVelocity < 0) this.angularVelocity = 0;
      }

      this.targetAngle = this.angle;
    }

    /**
     * Smoothly interpolates beam angle toward targetAngle (helper for preset alignment).
     */
    update(dt) {
      if (dt <= 0) return;
      const blend = Math.min(1, dt * this.smoothSpeed);
      this.angle += (this.targetAngle - this.angle) * blend;
      this.angle = clamp(this.angle, -this.maxAngle, this.maxAngle);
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
  }

  /**
   * Represents the fragile glowing cyan crystal payload seated on the TiltingBeam.
   */
  class CrystalPayload {
    constructor(options = {}) {
      this.beam = options.beam;
      this.edgeLimit = options.edgeLimit ?? 0.96;
      this.normalizedPos = clamp(options.normalizedPos ?? 0, -0.85, 0.85);
      this.velocity = 0; // Normalized units per second along beam

      // Physical & stability properties
      this.mass = options.mass ?? 1.0;
      this.friction = options.friction ?? 0.85;
      this.gravitySlideGain = options.gravitySlideGain ?? 2.6;
      this.warningRisk = options.warningRisk ?? 0.38;
      this.criticalRisk = options.criticalRisk ?? 0.7;

      // Subtle hover shimmer & vibration state
      this.floatPhase = 0;
      this.floatAmplitude = options.floatAmplitude ?? 2.8;
      this.stabilityScore = 1.0;
      this.externalWindIntensity = 0;

      // Free-fall failure trajectory state
      this.hasFallen = false;
      this.hitFloor = false;
      this.fallX = 0;
      this.fallY = 0;
      this.fallVx = 0;
      this.fallVy = 0;
      this.fallAngle = 0;
      this.fallSpin = 0;
    }

    /**
     * Resets crystal position, momentum, and fall flags.
     */
    reset(normalizedPos = 0) {
      this.normalizedPos = clamp(Number(normalizedPos) || 0, -0.85, 0.85);
      this.velocity = 0;
      this.floatPhase = 0;
      this.hasFallen = false;
      this.hitFloor = false;
      this.fallX = 0;
      this.fallY = 0;
      this.fallVx = 0;
      this.fallVy = 0;
      this.fallAngle = 0;
      this.fallSpin = 0;
      this.externalWindIntensity = 0;
      this.stabilityScore = 1 - this.getStabilityState().risk;
    }

    /**
     * Sets crystal position along the beam safely inside the stone end-caps.
     */
    setPositionAlongBeam(normalizedPos) {
      this.normalizedPos = clamp(Number(normalizedPos) || 0, -0.85, 0.85);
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
      if (this.hasFallen) {
        return { x: this.fallX, y: this.fallY };
      }
      const local = this.getLocalAnchor();
      return this.beam.localToWorld(local.x, local.y);
    }

    /**
     * Steps crystal sliding physics along the beam (gravity, friction, momentum, edge fall).
     *
     * @returns {'on_beam'|'just_fell'|'fallen'} Lifecycle status.
     */
    stepPhysics(dt, floorY = 515, windAccel = 0) {
      if (dt <= 0) return this.hasFallen ? 'fallen' : 'on_beam';

      if (this.hasFallen) {
        if (!this.hitFloor) {
          this.fallVy += 680 * dt;
          this.fallX += this.fallVx * dt;
          this.fallY += this.fallVy * dt;
          this.fallAngle += this.fallSpin * dt;

          if (this.fallY >= floorY - 12) {
            this.fallY = floorY - 12;
            this.fallVy = 0;
            this.fallVx = 0;
            this.hitFloor = true;
          }
        }
        return 'fallen';
      }

      const slopeAccel =
        this.gravitySlideGain * Math.sin(this.beam.angle) +
        (Number(windAccel) || 0) * Math.cos(this.beam.angle);
      const staticThreshold = 0.24 * this.friction; // Holds steady up to ~4.5 degrees or gentle breeze

      if (Math.abs(this.velocity) < 0.015 && Math.abs(slopeAccel) <= staticThreshold) {
        this.velocity = 0;
      } else {
        const kineticFriction = 0.16 * this.friction;
        this.velocity += slopeAccel * dt;

        if (Math.abs(this.velocity) > 0) {
          const sign = Math.sign(this.velocity);
          const frictionDrop = kineticFriction * dt;
          this.velocity =
            Math.abs(this.velocity) <= frictionDrop ? 0 : this.velocity - sign * frictionDrop;
        }

        // Gentle linear drag prevents runaway instant teleporting
        this.velocity *= Math.exp(-0.55 * dt);
        this.normalizedPos += this.velocity * dt;
      }

      // Check if crystal slid past the edge of the beam
      if (Math.abs(this.normalizedPos) >= this.edgeLimit) {
        const edgeSign = Math.sign(this.normalizedPos);
        this.normalizedPos = edgeSign * this.edgeLimit;
        const exitAnchor = this.beam.localToWorld(
          this.normalizedPos * (this.beam.length * 0.42),
          -this.beam.thickness / 2
        );
        const speedPx = this.velocity * (this.beam.length * 0.42);
        this.hasFallen = true;
        this.fallX = exitAnchor.x;
        this.fallY = exitAnchor.y;
        this.fallVx = speedPx * Math.cos(this.beam.angle) + edgeSign * 36;
        this.fallVy = speedPx * Math.sin(this.beam.angle) - 25;
        this.fallAngle = this.beam.angle;
        this.fallSpin = edgeSign * 3.8;
        return 'just_fell';
      }

      return 'on_beam';
    }

    /**
     * Computes continuous crystal stability ('stable' | 'warning' | 'critical').
     */
    getStabilityState() {
      if (this.hasFallen) {
        return {
          level: 'critical',
          label: 'CRITICAL',
          risk: 1,
          stabilityPercent: 0
        };
      }

      const edgeRisk = clamp(Math.abs(this.normalizedPos) / this.edgeLimit, 0, 1);
      const tiltRisk = clamp(this.beam.getTiltRatio(), 0, 1);
      const speedRisk = clamp(Math.abs(this.velocity) / 0.85, 0, 1);
      const windRisk = clamp(this.externalWindIntensity, 0, 1) * 0.18;
      const risk = clamp(edgeRisk * 0.55 + tiltRisk * 0.35 + speedRisk * 0.25 + windRisk, 0, 1);
      const stabilityPercent = Math.round((1 - risk) * 100);

      if (risk > this.criticalRisk) {
        return {
          level: 'critical',
          label: 'CRITICAL',
          risk,
          stabilityPercent
        };
      }

      if (risk > this.warningRisk) {
        return {
          level: 'warning',
          label: 'WARNING',
          risk,
          stabilityPercent
        };
      }

      return {
        level: 'stable',
        label: 'STABLE',
        risk,
        stabilityPercent
      };
    }

    /**
     * Updates subtle floating crystal shimmer phase and cached stability score.
     */
    update(dt) {
      if (dt <= 0) return;
      this.floatPhase += dt * 2.4;
      this.stabilityScore = 1 - this.getStabilityState().risk;
    }
  }

  /**
   * Coordinates TiltingBeam and CrystalPayload balancing physics.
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

      this.floorY = config.floorY ?? 515;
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

      this.beam.setAngle(initAngle);
      this.crystal.reset(crystalPos);
    }

    /**
     * Resets the beam angle, angular velocity, and crystal state to chamber defaults.
     */
    reset() {
      this.configureForChamber(this.lastConfig || {});
    }

    /**
     * Applies a responsive rotational impulse (e.g. clicking left/right beam ends).
     */
    nudgeTilt(directionOrDelta) {
      const impulse = Math.sign(directionOrDelta) * 0.42;
      this.beam.applyImpulse(impulse);
    }

    /**
     * Sets a direct beam angle (utility for testing or level scripts).
     */
    setTilt(radians) {
      this.beam.setAngle(radians);
    }

    /**
     * Steps beam & crystal physics using elapsed delta time.
     * Freezes completely when paused; holds crystal safe once chamber gate is unlocked.
     */
    update(dt, isPaused, activeTiltInput = 0, isChamberLocked = false, windForces = null) {
      if (isPaused || dt <= 0) {
        return {
          justFell: false,
          hasFallen: this.crystal.hasFallen,
          stability: this.crystal.getStabilityState()
        };
      }

      if (isChamberLocked) {
        this.crystal.externalWindIntensity = 0;
        this.crystal.update(dt);
        return {
          justFell: false,
          hasFallen: this.crystal.hasFallen,
          stability: this.crystal.getStabilityState()
        };
      }

      const windBeamTorque = windForces ? Number(windForces.beamTorque) || 0 : 0;
      const windCrystalAccel = windForces ? Number(windForces.crystalAccel) || 0 : 0;
      this.crystal.externalWindIntensity = windForces ? clamp(Number(windForces.windIntensity) || 0, 0, 1) : 0;

      // Compute torques: crystal weight + player control + stone restoring spring + desert wind
      const crystalTorque = this.crystal.hasFallen
        ? 0
        : this.crystal.mass *
          this.crystal.normalizedPos *
          this.beam.gravityTorqueGain *
          Math.cos(this.beam.angle);
      const controlTorque = (Number(activeTiltInput) || 0) * this.beam.controlTorqueGain;
      const restoringTorque = -this.beam.angle * this.beam.restoringStiffness;

      this.beam.stepPhysics(dt, crystalTorque + controlTorque + restoringTorque + windBeamTorque);
      const fallStatus = this.crystal.stepPhysics(dt, this.floorY, windCrystalAccel);
      this.crystal.update(dt);

      return {
        justFell: fallStatus === 'just_fell',
        hasFallen: this.crystal.hasFallen,
        stability: this.crystal.getStabilityState()
      };
    }

    /**
     * Returns a lightweight read-only snapshot for HUD, controls, and rendering.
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
        hasFallen: this.crystal.hasFallen,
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
