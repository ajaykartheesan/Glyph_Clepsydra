'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Two-Node Clepsydra Simulation Model (Phase 7)
   Manages WaterVessel volumes, WaterDripper timing, WaterDroplet motion,
   WaterSplash particles, and time-based SiphonConnection water transfers.
   Strictly separated from Canvas rendering.
   ========================================================================== */

(function (global) {
  /**
   * Clamps a numeric value between min and max bounds.
   */
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Represents a single carved sandstone water-clock vessel node.
   */
  class WaterVessel {
    constructor(options) {
      this.id = options.id;
      this.code = options.code; // 'A' or 'B'
      this.label = options.label || `Vessel ${this.code}`;
      this.variant = options.variant || 'chalice'; // 'chalice' (Vessel A) or 'monolith' (Vessel B)

      // Virtual stage anchor coordinates (center-bottom on temple floor)
      this.x = options.x;
      this.baseY = options.baseY;
      this.width = options.width || 96;
      this.height = options.height || 184;

      // Fluid state (continuous volume prevents rounding drift)
      this.capacity = Math.max(1, options.capacity || 100);
      this.waterLevel = clamp(options.waterLevel ?? 0.5, 0, 1);
      this.volume = this.waterLevel * this.capacity;
      this.targetLevel = options.targetLevel !== undefined ? clamp(options.targetLevel, 0, 1) : 0.5;
      this.portSide = options.portSide || 'right';
      this.portOffsetY = options.portOffsetY || -50;
      this.surfaceAgitation = 0;
    }

    /**
     * Updates normalized water fill ratio (0.0 to 1.0) and exact volume.
     */
    setWaterLevel(ratio) {
      this.waterLevel = clamp(Number(ratio) || 0, 0, 1);
      this.volume = this.waterLevel * this.capacity;
    }

    /**
     * Safely adds fluid without overflowing vessel capacity.
     *
     * @returns {number} Actual volume added.
     */
    addVolume(amount) {
      const safeAmount = Math.max(0, Number(amount) || 0);
      const room = Math.max(0, this.capacity - this.volume);
      const added = Math.min(safeAmount, room);
      this.volume = clamp(this.volume + added, 0, this.capacity);
      this.waterLevel = this.volume / this.capacity;
      return added;
    }

    /**
     * Safely removes fluid without dropping below zero.
     *
     * @returns {number} Actual volume removed.
     */
    removeVolume(amount) {
      const safeAmount = Math.max(0, Number(amount) || 0);
      const removed = Math.min(safeAmount, this.volume);
      this.volume = clamp(this.volume - removed, 0, this.capacity);
      this.waterLevel = this.volume / this.capacity;
      return removed;
    }

    /**
     * Returns current water level as an integer percentage (0..100).
     */
    getPercentage() {
      return Math.round(this.waterLevel * 100);
    }

    /**
     * Returns current fluid volume in vessel capacity units.
     */
    getVolumeUnits() {
      return Math.round(this.volume * 10) / 10;
    }

    /**
     * Computes the exact Y coordinate of the water meniscus in virtual stage space.
     */
    getSurfaceY() {
      const pedestalH = 26;
      const outerY = this.baseY - pedestalH - this.height;
      const winY = outerY + 18;
      const winH = this.height - 34;
      const usableH = winH - 8;
      return winY + winH - 4 - usableH * this.waterLevel;
    }

    /**
     * Computes the Y coordinate of the top rim of the vessel.
     */
    getTopRimY() {
      const pedestalH = 26;
      return this.baseY - pedestalH - this.height;
    }

    /**
     * Updates vessel values from a level configuration object.
     */
    configure(config) {
      if (!config) return;
      if (config.capacity !== undefined) {
        this.capacity = Math.max(1, config.capacity);
      }
      if (config.waterLevel !== undefined) {
        this.setWaterLevel(config.waterLevel);
      }
      if (config.targetLevel !== undefined) {
        this.targetLevel = clamp(config.targetLevel, 0, 1);
      }
      this.surfaceAgitation = 0;
    }

    /**
     * Computes the stage coordinates of the vessel's siphon port nozzle.
     */
    getPortPosition() {
      const dir = this.portSide === 'left' ? -1 : 1;
      return {
        x: this.x + dir * (this.width / 2 + 4),
        y: this.baseY + this.portOffsetY
      };
    }
  }

  /**
   * Represents an individual falling water droplet emitted by the spout.
   */
  class WaterDroplet {
    constructor(options) {
      this.x = options.x;
      this.y = options.y;
      this.vy = options.vy || 70;
      this.gravity = options.gravity || 520;
      this.radius = options.radius || 4.2;
      this.volume = Math.max(0, options.volume || 1.8);
      this.targetVessel = options.targetVessel;
      this.fading = false;
      this.alpha = 1;
    }

    /**
     * Advances droplet fall using elapsed seconds.
     *
     * @returns {'falling'|'impact'|'gone'} Current droplet lifecycle state.
     */
    update(dt) {
      if (this.fading) {
        this.alpha = Math.max(0, this.alpha - dt * 6);
        this.y += this.vy * dt * 0.4;
        return this.alpha <= 0 ? 'gone' : 'falling';
      }

      this.vy += this.gravity * dt;
      this.y += this.vy * dt;

      if (this.targetVessel) {
        if (global.CollisionSystem && global.CollisionSystem.checkDropletVesselCollision) {
          const hitTest = global.CollisionSystem.checkDropletVesselCollision(this, this.targetVessel);
          if (hitTest.hit) {
            this.y = hitTest.surfaceY;
            return 'impact';
          }
        } else if (this.y >= this.targetVessel.getSurfaceY()) {
          this.y = this.targetVessel.getSurfaceY();
          return 'impact';
        }
      }

      return 'falling';
    }
  }

  /**
   * Represents a surface splash burst when a droplet enters a vessel.
   */
  class WaterSplash {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.age = 0;
      this.duration = 0.42;
      this.particles = [
        { vx: -36, vy: -52, size: 2.3 },
        { vx: -16, vy: -70, size: 2.0 },
        { vx: 18, vy: -66, size: 2.1 },
        { vx: 38, vy: -48, size: 2.3 }
      ];
    }

    update(dt) {
      this.age += dt;
      return this.age < this.duration;
    }
  }

  /**
   * Controls continuous, time-based water dripping into a target vessel.
   */
  class WaterDripper {
    constructor(options) {
      this.x = options.x;
      this.y = options.y;
      this.targetVessel = options.targetVessel;
      this.dripRate = Math.max(0.1, options.dripRate || 4.5); // units per second
      this.dropInterval = Math.max(0.1, options.dropInterval || 0.4); // seconds per droplet
      this.isActive = Boolean(options.isActive);
      this.timer = 0;
      this.nozzleCharge = 0;
    }

    setActive(active) {
      this.isActive = Boolean(active);
      if (!this.isActive) {
        this.timer = 0;
        this.nozzleCharge = 0;
      }
    }

    toggle() {
      this.setActive(!this.isActive);
      return this.isActive;
    }

    configure(config) {
      if (!config) return;
      if (config.dripRate !== undefined) {
        this.dripRate = Math.max(0.1, config.dripRate);
      }
      if (config.dropInterval !== undefined) {
        this.dropInterval = Math.max(0.1, config.dropInterval);
      }
    }

    /**
     * Advances the dripper timer and returns newly spawned WaterDroplet instances.
     */
    update(dt) {
      if (!this.isActive) {
        this.nozzleCharge = 0;
        return [];
      }

      const spawned = [];
      this.timer += dt;

      while (this.timer >= this.dropInterval) {
        this.timer -= this.dropInterval;
        const dropVolume = this.dripRate * this.dropInterval;
        spawned.push(
          new WaterDroplet({
            x: this.x,
            y: this.y + 4,
            volume: dropVolume,
            targetVessel: this.targetVessel
          })
        );
      }

      this.nozzleCharge = clamp(this.timer / this.dropInterval, 0, 1);
      return spawned;
    }
  }

  /**
   * Represents the ancient siphon pipe linking two WaterVessel nodes and
   * handling conserved, time-based fluid transfer.
   */
  class SiphonConnection {
    constructor(options) {
      this.id = options.id || 'siphon-main';
      this.sourceVessel = options.sourceVessel;
      this.targetVessel = options.targetVessel;
      this.trenchY = options.trenchY || 536;
      this.isConnected = options.isConnected !== false;
      this.isOpen = options.isOpen !== false;
      this.flowSpeed = Math.max(0.5, options.flowSpeed || 8.0); // max units per second
      this.flowRate = 0; // normalized signed rate (-1..1) for visuals
      this.flowPhase = 0; // accumulated animation dash offset
    }

    configure(config) {
      if (!config) return;
      if (config.siphonSpeed !== undefined) {
        this.flowSpeed = Math.max(0.5, config.siphonSpeed);
      }
      if (config.siphonOpen !== undefined) {
        this.isOpen = Boolean(config.siphonOpen);
      }
    }

    setOpen(open) {
      this.isOpen = Boolean(open);
      if (!this.isOpen) {
        this.flowRate = 0;
      }
      return this.isOpen;
    }

    toggleOpen() {
      return this.setOpen(!this.isOpen);
    }

    /**
     * Transfers water from the fuller vessel to the emptier vessel based on elapsed time.
     * Strictly conserves total water and prevents overflow or negative values.
     *
     * @returns {number} Signed volume transferred (+: A->B, -: B->A, 0: none).
     */
    updateFlow(dt, allowFlow) {
      if (!allowFlow || !this.isConnected || !this.isOpen || dt <= 0) {
        this.flowRate = 0;
        return 0;
      }

      const a = this.sourceVessel;
      const b = this.targetVessel;
      const diff = a.volume - b.volume;
      const epsilon = 0.02;

      if (Math.abs(diff) <= epsilon) {
        this.flowRate = 0;
        return 0;
      }

      // Smooth proportional speed up to flowSpeed, capped at half the difference to avoid overshoot
      const headScale = Math.min(1, Math.abs(diff) / 22);
      const maxStep = this.flowSpeed * headScale * dt;
      const desired = Math.min(Math.abs(diff) * 0.5, maxStep);

      let actualSigned = 0;
      if (diff > 0) {
        const roomInB = Math.max(0, b.capacity - b.volume);
        const transferable = Math.min(desired, a.volume, roomInB);
        if (transferable > 0) {
          const removed = a.removeVolume(transferable);
          const added = b.addVolume(removed);
          // Safety refund if destination somehow rejected any fraction
          if (added < removed) {
            a.addVolume(removed - added);
          }
          actualSigned = added;
          if (added > 0) {
            b.surfaceAgitation = Math.min(1, b.surfaceAgitation + 0.08);
          }
        }
      } else {
        const roomInA = Math.max(0, a.capacity - a.volume);
        const transferable = Math.min(desired, b.volume, roomInA);
        if (transferable > 0) {
          const removed = b.removeVolume(transferable);
          const added = a.addVolume(removed);
          if (added < removed) {
            b.addVolume(removed - added);
          }
          actualSigned = -added;
          if (added > 0) {
            a.surfaceAgitation = Math.min(1, a.surfaceAgitation + 0.08);
          }
        }
      }

      const denom = Math.max(0.0001, this.flowSpeed * dt);
      this.flowRate = clamp(actualSigned / denom, -1, 1);
      this.flowPhase += this.flowRate * dt * 68;
      return actualSigned;
    }

    /**
     * Returns the articulated waypoint coordinates connecting Vessel A and Vessel B.
     */
    getPathPoints() {
      const start = this.sourceVessel.getPortPosition();
      const end = this.targetVessel.getPortPosition();
      const elbowOffset = 22;

      return [
        { x: start.x, y: start.y },
        { x: start.x + elbowOffset, y: start.y },
        { x: start.x + elbowOffset, y: this.trenchY },
        { x: end.x - elbowOffset, y: this.trenchY },
        { x: end.x - elbowOffset, y: end.y },
        { x: end.x, y: end.y }
      ];
    }
  }

  /**
   * Represents the Ancient Temple Gate mechanism unlocked by matching water levels.
   */
  class AncientGate {
    constructor(options = {}) {
      this.x = options.x || 1045;
      this.baseY = options.baseY || 515;
      this.openSpeed = options.openSpeed || 0.9; // full opening in ~1.1s
      this.reset();
    }

    configure(config) {
      if (!config) return;
      if (config.x !== undefined) {
        this.x = config.x;
      }
      if (config.openSpeed !== undefined) {
        this.openSpeed = Math.max(0.2, config.openSpeed);
      }
    }

    reset() {
      this.isUnlocked = false;
      this.isOpen = false;
      this.activationLocked = false;
      this.openProgress = 0; // 0 = closed, 1 = fully open
      this.unlockPulse = 0;
    }

    /**
     * Unlocks and begins opening the gate once; prevents repeated activation.
     *
     * @returns {boolean} True if newly unlocked on this call.
     */
    unlock() {
      if (this.activationLocked || this.isUnlocked) {
        return false;
      }
      this.isUnlocked = true;
      this.isOpen = true;
      this.activationLocked = true;
      this.unlockPulse = 1;
      return true;
    }

    update(dt) {
      if (dt <= 0) return;
      if (this.isOpen && this.openProgress < 1) {
        this.openProgress = Math.min(1, this.openProgress + dt * this.openSpeed);
      }
      if (this.unlockPulse > 0) {
        this.unlockPulse = Math.max(0, this.unlockPulse - dt * 1.15);
      }
    }
  }

  /**
   * Coordinates the two-node Clepsydra network (Vessel A, Vessel B, Dripper, Siphon, Gate).
   */
  class ClepsydraSystem {
    constructor(config = {}) {
      const floorY = config.floorY || 515;

      this.tolerance = config.tolerance ?? 0.03; // +/- 3% default matching tolerance

      this.vesselA = new WaterVessel({
        id: 'vessel-left',
        code: 'A',
        label: 'Vessel A',
        variant: 'chalice',
        x: config.vesselAX || 145,
        baseY: floorY,
        width: 94,
        height: 184,
        waterLevel: config.leftWater ?? 0.25,
        targetLevel: config.targetLeft ?? config.targetWater ?? 0.5,
        portSide: 'right',
        portOffsetY: -50
      });

      this.vesselB = new WaterVessel({
        id: 'vessel-right',
        code: 'B',
        label: 'Vessel B',
        variant: 'monolith',
        x: config.vesselBX || 845,
        baseY: floorY,
        width: 96,
        height: 184,
        waterLevel: config.rightWater ?? 0.25,
        targetLevel: config.targetRight ?? config.targetWater ?? 0.5,
        portSide: 'left',
        portOffsetY: -50
      });

      this.vesselC = new WaterVessel({
        id: 'reservoir-c',
        code: 'C',
        label: 'Cistern C',
        variant: 'chalice',
        x: config.vesselCX || 402,
        baseY: floorY,
        width: 68,
        height: 148,
        waterLevel: config.cWater ?? 0.65,
        targetLevel: config.targetC ?? 0.45,
        portSide: 'right',
        portOffsetY: -44
      });

      this.dripper = new WaterDripper({
        x: this.vesselA.x,
        y: config.spoutY || 262,
        targetVessel: this.vesselA,
        dripRate: config.dripRate || 4.5,
        dropInterval: config.dropInterval || 0.42,
        isActive: false
      });

      this.siphon = new SiphonConnection({
        id: 'siphon-ab',
        sourceVessel: this.vesselA,
        targetVessel: this.vesselB,
        trenchY: floorY + 21,
        flowSpeed: config.siphonSpeed || 8.0,
        isOpen: config.siphonOpen !== false
      });

      this.auxConduit = new SiphonConnection({
        id: 'conduit-cb',
        sourceVessel: this.vesselC,
        targetVessel: this.vesselB,
        trenchY: floorY + 34,
        flowSpeed: config.auxSpeed || 9.5,
        isOpen: false
      });

      this.gate = new AncientGate({
        x: config.gateX || 1045,
        baseY: floorY
      });

      this.hasThirdReservoir = false;
      this.auxSealed = false;
      this.stages = null;
      this.currentStageIndex = 0;
      this.crystalTrialElapsed = 0;
      this.droplets = [];
      this.splashes = [];
      this.isCompleted = false;
      this.lastChamberConfig = null;
    }

    /**
     * Compares Vessel A, Vessel B (and Reservoir C / stages if enabled) against targets.
     */
    evaluateMatch() {
      const tol = this.tolerance;
      const diffA = this.vesselA.waterLevel - this.vesselA.targetLevel;
      const diffB = this.vesselB.waterLevel - this.vesselB.targetLevel;

      const getVesselState = (diff) => {
        if (Math.abs(diff) <= tol) return 'matched';
        return diff < 0 ? 'too_low' : 'too_high';
      };

      const aState = getVesselState(diffA);
      const bState = getVesselState(diffB);
      let cState = 'matched';
      if (this.hasThirdReservoir) {
        const diffC = this.vesselC.waterLevel - this.vesselC.targetLevel;
        cState = getVesselState(diffC);
      }

      const allStagesDone = !this.stages || this.stages.every((s) => s.completed);
      const isMatched = aState === 'matched' && bState === 'matched' && cState === 'matched' && allStagesDone;

      if (this.gate.isUnlocked) {
        return {
          status: 'unlocked',
          message: 'Ancient gate unlocked!',
          aState: 'matched',
          bState: 'matched',
          cState: 'matched',
          isMatched: true
        };
      }

      if (isMatched) {
        return {
          status: 'matched',
          message: 'Levels matched!',
          aState,
          bState,
          cState,
          isMatched: true
        };
      }

      if (aState === 'too_high' || bState === 'too_high' || (this.hasThirdReservoir && cState === 'too_high' && !this.stages)) {
        return {
          status: 'too_high',
          message: 'Water level too high',
          aState,
          bState,
          cState,
          isMatched: false
        };
      }

      if (this.hasThirdReservoir && this.stages) {
        const curStage = this.stages[this.currentStageIndex] || this.stages[this.stages.length - 1];
        return {
          status: 'too_low',
          message: `Stage ${this.currentStageIndex + 1}/${this.stages.length}: ${curStage.shortLabel}`,
          aState,
          bState,
          cState,
          isMatched: false
        };
      }

      return {
        status: 'too_low',
        message: 'Water level too low',
        aState,
        bState,
        cState,
        isMatched: false
      };
    }

    /**
     * Starts or stops the water-drip mechanism.
     */
    setDripActive(active) {
      if (this.gate.isUnlocked && active) {
        return false;
      }
      this.dripper.setActive(active);
      if (!active) {
        for (let i = 0; i < this.droplets.length; i++) {
          this.droplets[i].fading = true;
        }
      }
      return this.dripper.isActive;
    }

    toggleDrip() {
      return this.setDripActive(!this.dripper.isActive);
    }

    setSiphonOpen(open) {
      if (this.gate.isUnlocked) {
        return this.siphon.isOpen;
      }
      if (this.hasThirdReservoir && !this.auxSealed && open) {
        return false;
      }
      return this.siphon.setOpen(open);
    }

    toggleSiphon() {
      if (this.gate.isUnlocked) {
        return this.siphon.isOpen;
      }
      if (this.hasThirdReservoir && !this.auxSealed && !this.siphon.isOpen) {
        return false;
      }
      return this.siphon.toggleOpen();
    }

    setAuxOpen(open) {
      if (!this.hasThirdReservoir || this.gate.isUnlocked || this.auxSealed) {
        return this.auxConduit.isOpen;
      }
      return this.auxConduit.setOpen(open);
    }

    toggleAuxValve() {
      if (!this.hasThirdReservoir || this.gate.isUnlocked || this.auxSealed) {
        return this.auxConduit.isOpen;
      }
      return this.auxConduit.toggleOpen();
    }

    /**
     * Applies per-level configuration and resets transient droplets, splashes, and gate state.
     */
    configureForChamber(chamber) {
      if (!chamber) return;
      this.lastChamberConfig = { ...chamber };
      this.tolerance = chamber.tolerance ?? 0.03;

      this.vesselA.configure({
        waterLevel: chamber.leftWater,
        targetLevel: chamber.targetLeft ?? chamber.targetWater ?? 0.5,
        capacity: chamber.capacity ?? 100
      });
      this.vesselB.configure({
        waterLevel: chamber.rightWater,
        targetLevel: chamber.targetRight ?? chamber.targetWater ?? 0.5,
        capacity: chamber.capacity ?? 100
      });

      this.hasThirdReservoir = Boolean(chamber.hasThirdReservoir && chamber.vesselC);
      this.auxSealed = false;
      this.currentStageIndex = 0;
      this.crystalTrialElapsed = 0;

      if (this.hasThirdReservoir) {
        this.vesselC.configure({
          waterLevel: chamber.vesselC.waterLevel ?? 0.65,
          targetLevel: chamber.vesselC.targetLevel ?? 0.45,
          capacity: chamber.capacity ?? 100
        });
        this.auxConduit.configure({
          siphonSpeed: chamber.auxSpeed ?? 9.5,
          siphonOpen: false
        });
        this.auxConduit.flowRate = 0;
        this.auxConduit.flowPhase = 0;
        this.stages = Array.isArray(chamber.stages)
          ? chamber.stages.map((s) => ({ ...s, completed: false }))
          : null;
      } else {
        this.auxConduit.setOpen(false);
        this.auxConduit.flowRate = 0;
        this.auxConduit.flowPhase = 0;
        this.stages = null;
      }

      this.dripper.configure({
        dripRate: chamber.dripRate,
        dropInterval: chamber.dropInterval
      });
      this.siphon.configure({
        siphonSpeed: chamber.siphonSpeed,
        siphonOpen: chamber.siphonOpen !== undefined ? chamber.siphonOpen : true
      });
      this.dripper.setActive(false);
      this.siphon.flowRate = 0;
      this.siphon.flowPhase = 0;
      this.gate.configure(chamber.gate || { openSpeed: chamber.gateOpenSpeed });
      this.gate.reset();
      this.isCompleted = false;
      this.droplets = [];
      this.splashes = [];
    }

    /**
     * Resets the current chamber back to its initial configured water levels and closed gate.
     */
    reset() {
      if (this.lastChamberConfig) {
        this.configureForChamber(this.lastChamberConfig);
      }
    }

    /**
     * Advances dripping, droplet physics, splashes, siphon flow, matching check, and gate opening.
     * Prevents any water level changes while paused.
     */
    update(dt, isPaused, stageContext = {}) {
      if (isPaused || dt <= 0) {
        return { splashed: false, waterChanged: false, unlockedNow: false, auxSealedNow: false, stageCompletedNow: null, match: this.evaluateMatch() };
      }

      this.vesselA.surfaceAgitation = Math.max(0, this.vesselA.surfaceAgitation - dt * 1.4);
      this.vesselB.surfaceAgitation = Math.max(0, this.vesselB.surfaceAgitation - dt * 1.4);
      if (this.hasThirdReservoir) {
        this.vesselC.surfaceAgitation = Math.max(0, this.vesselC.surfaceAgitation - dt * 1.4);
      }

      for (let i = this.splashes.length - 1; i >= 0; i--) {
        if (!this.splashes[i].update(dt)) {
          this.splashes.splice(i, 1);
        }
      }

      if (this.dripper.isActive && !this.gate.isUnlocked) {
        const newlySpawned = this.dripper.update(dt);
        for (let i = 0; i < newlySpawned.length; i++) {
          this.droplets.push(newlySpawned[i]);
        }
      }

      let splashed = false;
      let waterChanged = false;

      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const drop = this.droplets[i];
        const status = drop.update(dt);
        if (status === 'gone') {
          this.droplets.splice(i, 1);
        } else if (status === 'impact') {
          if (this.dripper.isActive && !this.gate.isUnlocked && drop.targetVessel) {
            const added = drop.targetVessel.addVolume(drop.volume);
            if (added > 0) {
              waterChanged = true;
            }
            drop.targetVessel.surfaceAgitation = 1;
            this.splashes.push(new WaterSplash(drop.x, drop.targetVessel.getSurfaceY()));
            splashed = true;
          }
          this.droplets.splice(i, 1);
        }
      }

      // Transfer water through siphon when siphon valve is open and chamber not yet completed
      const transferred = this.siphon.updateFlow(dt, this.siphon.isOpen && !this.gate.isUnlocked);
      if (transferred !== 0) {
        waterChanged = true;
      }

      // Transfer water through optional 3rd reservoir conduit (C <-> B) when active
      let stageCompletedNow = null;
      let auxSealedNow = false;
      if (this.hasThirdReservoir) {
        const auxTransferred = this.auxConduit.updateFlow(
          dt,
          this.auxConduit.isOpen && !this.auxSealed && !this.gate.isUnlocked
        );
        if (auxTransferred !== 0) {
          waterChanged = true;
        }

        if (this.stages && !this.gate.isUnlocked) {
          const tol = this.tolerance;
          const isCrystalStable = stageContext.isCrystalStable !== false;

          if (this.currentStageIndex === 0 && !this.stages[0].completed) {
            const s1 = this.stages[0];
            if (s1.type === 'water_align') {
              // Step 1a: Seal Cistern C once it equalizes with B
              if (
                !this.auxSealed &&
                Math.abs(this.vesselC.waterLevel - (s1.targetC ?? 0.55)) <= tol
              ) {
                this.auxSealed = true;
                this.auxConduit.setOpen(false);
                this.auxConduit.flowRate = 0;
                auxSealedNow = true;
              }
              // Step 1b: Complete Stage 1 once A & B also align at 55%
              if (
                this.auxSealed &&
                Math.abs(this.vesselA.waterLevel - (s1.targetA ?? 0.55)) <= tol &&
                Math.abs(this.vesselB.waterLevel - (s1.targetB ?? 0.55)) <= tol
              ) {
                s1.completed = true;
                this.setDripActive(false);
                this.siphon.flowRate = 0;
                this.currentStageIndex = 1;
                stageCompletedNow = { ...s1 };
              }
            } else if (
              Math.abs(this.vesselB.waterLevel - (s1.targetB ?? 0.45)) <= tol &&
              Math.abs(this.vesselC.waterLevel - (s1.targetC ?? 0.45)) <= tol
            ) {
              s1.completed = true;
              this.auxSealed = true;
              this.auxConduit.setOpen(false);
              this.auxConduit.flowRate = 0;
              this.currentStageIndex = 1;
              stageCompletedNow = { ...s1 };
            }
          } else if (this.currentStageIndex === 1 && !this.stages[1].completed) {
            const s2 = this.stages[1];
            if (s2.type === 'crystal_trial') {
              if (isCrystalStable) {
                this.crystalTrialElapsed += dt;
              }
              if (this.crystalTrialElapsed >= (s2.duration ?? 4.0)) {
                s2.completed = true;
                this.currentStageIndex = 2;
                stageCompletedNow = { ...s2 };
              }
            } else if (
              Math.abs(this.vesselA.waterLevel - (s2.targetA ?? 0.55)) <= tol &&
              Math.abs(this.vesselB.waterLevel - (s2.targetB ?? 0.55)) <= tol
            ) {
              s2.completed = true;
              this.currentStageIndex = 2;
              stageCompletedNow = { ...s2 };
            }
          } else if (this.currentStageIndex === 2 && !this.stages[2].completed) {
            const s3 = this.stages[2];
            const watersOk =
              Math.abs(this.vesselA.waterLevel - this.vesselA.targetLevel) <= tol &&
              Math.abs(this.vesselB.waterLevel - this.vesselB.targetLevel) <= tol &&
              Math.abs(this.vesselC.waterLevel - this.vesselC.targetLevel) <= tol;
            const stabilityOk = s3.requireCrystalStable ? isCrystalStable : true;
            if (watersOk && stabilityOk) {
              s3.completed = true;
              stageCompletedNow = { ...s3 };
            }
          }
        }
      }

      // Check water-level matching condition and trigger Ancient Gate once
      let unlockedNow = false;
      const preMatch = this.evaluateMatch();
      if (preMatch.isMatched && !this.gate.isUnlocked) {
        unlockedNow = this.gate.unlock();
        if (unlockedNow) {
          this.setDripActive(false);
          this.siphon.flowRate = 0;
          this.auxConduit.flowRate = 0;
          this.isCompleted = true;
        }
      }

      this.gate.update(dt);

      return {
        splashed,
        waterChanged,
        unlockedNow,
        auxSealedNow,
        stageCompletedNow,
        match: this.evaluateMatch()
      };
    }

    /**
     * Returns a read-only snapshot for the HUD and renderer.
     */
    getSnapshot() {
      const match = this.evaluateMatch();
      const s2 = this.stages && this.stages[1] ? this.stages[1] : null;
      return {
        vesselA: this.vesselA,
        vesselB: this.vesselB,
        vesselC: this.hasThirdReservoir ? this.vesselC : null,
        dripper: this.dripper,
        siphon: this.siphon,
        auxConduit: this.hasThirdReservoir ? this.auxConduit : null,
        gate: this.gate,
        droplets: this.droplets,
        splashes: this.splashes,
        hasThirdReservoir: this.hasThirdReservoir,
        auxSealed: this.auxSealed,
        stages: this.stages ? this.stages.map((s) => ({ ...s })) : null,
        currentStageIndex: this.currentStageIndex,
        crystalTrialElapsed: this.crystalTrialElapsed,
        crystalTrialDuration: s2 && s2.duration ? s2.duration : 0,
        isDripActive: this.dripper.isActive,
        isSiphonOpen: this.siphon.isOpen,
        isAuxOpen: this.hasThirdReservoir ? this.auxConduit.isOpen : false,
        isGateUnlocked: this.gate.isUnlocked,
        isCompleted: this.isCompleted,
        tolerance: this.tolerance,
        match,
        leftRatio: this.vesselA.waterLevel,
        rightRatio: this.vesselB.waterLevel,
        cRatio: this.hasThirdReservoir ? this.vesselC.waterLevel : 0,
        leftPercent: this.vesselA.getPercentage(),
        rightPercent: this.vesselB.getPercentage(),
        cPercent: this.hasThirdReservoir ? this.vesselC.getPercentage() : 0,
        targetLeftPercent: Math.round(this.vesselA.targetLevel * 100),
        targetRightPercent: Math.round(this.vesselB.targetLevel * 100),
        targetCPercent: this.hasThirdReservoir ? Math.round(this.vesselC.targetLevel * 100) : 0
      };
    }
  }

  global.ClepsydraNetwork = {
    WaterVessel,
    WaterDroplet,
    WaterSplash,
    WaterDripper,
    SiphonConnection,
    AncientGate,
    ClepsydraSystem
  };
})(window);
