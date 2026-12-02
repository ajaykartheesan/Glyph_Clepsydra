'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Two-Node Clepsydra Network Model (Phase 6)
   Defines reusable data structures for WaterVessel, SiphonConnection, and
   ClepsydraSystem, keeping network state cleanly separate from rendering.
   No water-flow physics or vessel-matching gameplay is executed here yet.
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

      // Fluid state (prepared for future water-flow physics)
      this.capacity = options.capacity || 100;
      this.waterLevel = clamp(options.waterLevel ?? 0.5, 0, 1);
      this.targetLevel = options.targetLevel !== undefined ? clamp(options.targetLevel, 0, 1) : 0.5;
      this.portSide = options.portSide || 'right';
      this.portOffsetY = options.portOffsetY || -52;
    }

    /**
     * Updates normalized water fill ratio (0.0 to 1.0).
     */
    setWaterLevel(ratio) {
      this.waterLevel = clamp(Number(ratio) || 0, 0, 1);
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
      return Math.round(this.waterLevel * this.capacity);
    }

    /**
     * Updates vessel values from a level configuration object.
     */
    configure(config) {
      if (!config) return;
      if (config.waterLevel !== undefined) {
        this.setWaterLevel(config.waterLevel);
      }
      if (config.targetLevel !== undefined) {
        this.targetLevel = clamp(config.targetLevel, 0, 1);
      }
      if (config.capacity !== undefined) {
        this.capacity = Math.max(1, config.capacity);
      }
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
   * Represents the ancient siphon pipe linking two WaterVessel nodes.
   */
  class SiphonConnection {
    constructor(options) {
      this.id = options.id || 'siphon-main';
      this.sourceVessel = options.sourceVessel;
      this.targetVessel = options.targetVessel;
      this.trenchY = options.trenchY || 536;
      this.isConnected = options.isConnected !== false;
      this.isOpen = options.isOpen !== false;
      // Placeholder for future flow rate (-1..1); kept at 0 in Phase 6
      this.flowRate = 0;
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
   * Coordinates the two-node Clepsydra network (Vessel A, Vessel B, and Siphon).
   */
  class ClepsydraSystem {
    constructor(config = {}) {
      const floorY = config.floorY || 515;

      this.vesselA = new WaterVessel({
        id: 'vessel-left',
        code: 'A',
        label: 'Vessel A',
        variant: 'chalice',
        x: config.vesselAX || 145,
        baseY: floorY,
        width: 94,
        height: 184,
        waterLevel: config.leftWater ?? 0.65,
        targetLevel: config.targetWater ?? 0.5,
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
        waterLevel: config.rightWater ?? 0.35,
        targetLevel: config.targetWater ?? 0.5,
        portSide: 'left',
        portOffsetY: -50
      });

      this.siphon = new SiphonConnection({
        id: 'siphon-ab',
        sourceVessel: this.vesselA,
        targetVessel: this.vesselB,
        trenchY: floorY + 21
      });
    }

    /**
     * Applies per-level configuration to both vessels and the siphon.
     */
    configureForChamber(chamber) {
      if (!chamber) return;
      this.vesselA.configure({
        waterLevel: chamber.leftWater,
        targetLevel: chamber.targetWater ?? 0.5
      });
      this.vesselB.configure({
        waterLevel: chamber.rightWater,
        targetLevel: chamber.targetWater ?? 0.5
      });
      this.siphon.flowRate = 0;
    }

    /**
     * Returns a lightweight read-only summary for the HUD and renderer.
     */
    getSnapshot() {
      return {
        vesselA: this.vesselA,
        vesselB: this.vesselB,
        siphon: this.siphon,
        leftRatio: this.vesselA.waterLevel,
        rightRatio: this.vesselB.waterLevel,
        leftPercent: this.vesselA.getPercentage(),
        rightPercent: this.vesselB.getPercentage()
      };
    }
  }

  global.ClepsydraNetwork = {
    WaterVessel,
    SiphonConnection,
    ClepsydraSystem
  };
})(window);
