'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Collision & Interaction Detection (Phase 12)
   Pure geometry and collision calculations in 1200x640 virtual stage space.
   Completely separated from Canvas rendering and CSS/DPR viewport scaling.
   ========================================================================== */

(function (global) {
  const STAGE_WIDTH = 1200;
  const STAGE_HEIGHT = 640;
  const DEFAULT_FLOOR_Y = 515;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Tests whether a 2D point lies inside an axis-aligned rectangle.
   */
  function pointInRect(px, py, rect) {
    if (!rect) return false;
    return (
      px >= rect.x &&
      px <= rect.x + rect.w &&
      py >= rect.y &&
      py <= rect.y + rect.h
    );
  }

  /**
   * Tests overlap between a circle (cx, cy, radius) and an axis-aligned rectangle.
   */
  function circleIntersectsRect(cx, cy, radius, rect) {
    if (!rect) return false;
    const nearestX = clamp(cx, rect.x, rect.x + rect.w);
    const nearestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy <= radius * radius;
  }

  /**
   * Tests overlap between a circle (crystal payload) and the oriented TiltingBeam box.
   */
  function circleIntersectsRotatedBeam(cx, cy, radius, beam) {
    if (!beam) {
      return { colliding: false, localX: 0, localY: 0 };
    }

    const dx = cx - beam.pivotX;
    const dy = cy - beam.pivotY;
    const cos = Math.cos(-beam.angle);
    const sin = Math.sin(-beam.angle);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;

    const halfW = beam.length / 2;
    const halfH = beam.thickness / 2;
    const nearestX = clamp(localX, -halfW, halfW);
    const nearestY = clamp(localY, -halfH, halfH);
    const distX = localX - nearestX;
    const distY = localY - nearestY;

    return {
      colliding: distX * distX + distY * distY <= radius * radius,
      localX,
      localY
    };
  }

  /**
   * Detects geometric droplet-to-vessel surface collision in virtual stage space.
   */
  function checkDropletVesselCollision(droplet, vessel) {
    if (!droplet || !vessel) {
      return { hit: false, withinX: false, surfaceY: 0 };
    }

    const halfMouth = vessel.width * 0.5;
    const withinX = droplet.x >= vessel.x - halfMouth && droplet.x <= vessel.x + halfMouth;
    const surfaceY = vessel.getSurfaceY();
    const dropBottom = droplet.y + (droplet.radius || 4);
    const hit = withinX && dropBottom >= surfaceY;

    return {
      hit,
      withinX,
      surfaceY
    };
  }

  /**
   * Safely converts viewport client coordinates into clamped/validated virtual stage coordinates.
   * Rejects points outside the uniform-fitted Canvas viewport to avoid scaling false collisions.
   */
  function clientToStageSafe(clientX, clientY, rect, stageWidth = STAGE_WIDTH, stageHeight = STAGE_HEIGHT) {
    if (!rect || rect.width <= 0 || rect.height <= 0 || stageWidth <= 0 || stageHeight <= 0) {
      return { x: -1, y: -1, inBounds: false, scale: 1 };
    }

    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const scale = Math.min(rect.width / stageWidth, rect.height / stageHeight);
    if (!Number.isFinite(scale) || scale <= 0) {
      return { x: -1, y: -1, inBounds: false, scale: 1 };
    }

    const offsetX = (rect.width - stageWidth * scale) / 2;
    const offsetY = (rect.height - stageHeight * scale) / 2;
    const stageX = (localX - offsetX) / scale;
    const stageY = (localY - offsetY) / scale;
    const inBounds = stageX >= 0 && stageX <= stageWidth && stageY >= 0 && stageY <= stageHeight;

    return { x: stageX, y: stageY, inBounds, scale };
  }

  /**
   * Centralized virtual-stage collision detector for crystal, beam, vessels, droplets, and gate.
   */
  class CollisionDetector {
    constructor(options = {}) {
      this.stageWidth = options.stageWidth ?? STAGE_WIDTH;
      this.stageHeight = options.stageHeight ?? STAGE_HEIGHT;
      this.floorY = options.floorY ?? DEFAULT_FLOOR_Y;
      this.crystalRadius = options.crystalRadius ?? 22;
      this.wasCrystalOnBeam = true;
    }

    reset() {
      this.wasCrystalOnBeam = true;
    }

    /**
     * Computes the crystal's current center and circular/box bounds in virtual stage coords.
     */
    getCrystalCollider(crystal, beam) {
      if (!crystal || !beam) return null;

      let center;
      if (crystal.hasFallen) {
        center = { x: crystal.fallX, y: crystal.fallY - 10 };
      } else {
        const local = crystal.getLocalAnchor();
        center = beam.localToWorld(local.x, local.y - 28);
      }

      const r = this.crystalRadius;
      return {
        cx: center.x,
        cy: center.y,
        radius: r,
        x: center.x - r,
        y: center.y - r,
        w: r * 2,
        h: r * 2
      };
    }

    /**
     * Detects whether the fragile crystal is currently seated on / touching the beam,
     * or has slid past the edge and left the beam.
     */
    checkCrystalBeamContact(crystal, beam) {
      if (!crystal || !beam) {
        return {
          isTouchingBeam: false,
          justLeftBeam: false,
          hasLeftBeam: true,
          contactSide: 'none',
          overlap: false
        };
      }

      const collider = this.getCrystalCollider(crystal, beam);
      const beamTest = circleIntersectsRotatedBeam(collider.cx, collider.cy, collider.radius + 10, beam);
      const withinEdge = Math.abs(crystal.normalizedPos) < crystal.edgeLimit;
      const seatedOnBeam = !crystal.hasFallen && withinEdge && beamTest.colliding;
      const justLeftBeam = this.wasCrystalOnBeam && !seatedOnBeam;
      this.wasCrystalOnBeam = seatedOnBeam;

      const contactSide =
        crystal.normalizedPos < -0.1 ? 'left' : crystal.normalizedPos > 0.1 ? 'right' : 'center';

      return {
        isTouchingBeam: seatedOnBeam,
        justLeftBeam,
        hasLeftBeam: !seatedOnBeam,
        contactSide,
        overlap: beamTest.colliding,
        collider
      };
    }

    /**
     * Detects geometric droplet-to-vessel surface collision in virtual stage space.
     */
    checkDropletVesselCollision(droplet, vessel) {
      return checkDropletVesselCollision(droplet, vessel);
    }

    /**
     * Evaluates Ancient Gate bounding rect, unlock state, and passability threshold.
     */
    checkGateInteraction(gate, interactiveObjects = []) {
      const gateObj = interactiveObjects.find((obj) => obj.id === 'ancient-gate') || {
        id: 'ancient-gate',
        x: 956,
        y: 248,
        w: 178,
        h: 272,
        centerX: 1045,
        centerY: 382
      };

      const isUnlocked = Boolean(gate && gate.isUnlocked);
      const isOpen = Boolean(gate && gate.isOpen);
      const openProgress = gate ? gate.openProgress : 0;

      return {
        rect: { x: gateObj.x, y: gateObj.y, w: gateObj.w, h: gateObj.h },
        isUnlocked,
        isOpen,
        openProgress,
        isPassable: isUnlocked && openProgress >= 0.85,
        status: isUnlocked ? (openProgress >= 0.85 ? 'open' : 'opening') : 'locked'
      };
    }

    /**
     * Detects crystal collisions against beam, temple floor, and surrounding objects.
     */
    evaluateFrame({ balance, clepsydra, interactiveObjects = [] }) {
      const objects = interactiveObjects;
      const result = {
        crystalOnBeam: true,
        justLeftBeam: false,
        crystalHitFloor: false,
        crystalCollider: null,
        nearbyObjects: [],
        gate: this.checkGateInteraction(clepsydra ? clepsydra.gate : null, objects)
      };

      if (balance && balance.crystal && balance.beam) {
        const beamStatus = this.checkCrystalBeamContact(balance.crystal, balance.beam);
        result.crystalOnBeam = beamStatus.isTouchingBeam;
        result.justLeftBeam = beamStatus.justLeftBeam;
        result.crystalCollider = beamStatus.collider;
        result.crystalHitFloor = Boolean(
          balance.crystal.hasFallen &&
          (balance.crystal.hitFloor || balance.crystal.fallY >= this.floorY - 12)
        );

        if (beamStatus.collider) {
          for (let i = 0; i < objects.length; i++) {
            const obj = objects[i];
            if (obj.id === 'fragile-crystal' || obj.id === 'tilting-beam') continue;
            if (
              circleIntersectsRect(
                beamStatus.collider.cx,
                beamStatus.collider.cy,
                beamStatus.collider.radius,
                obj
              )
            ) {
              result.nearbyObjects.push(obj.id);
            }
          }
        }
      }

      return result;
    }

    /**
     * Finds the interactive object at virtual stage coords while accounting for
     * live crystal/beam transform and rejecting out-of-stage coords.
     */
    findInteractiveObjectAt(stageX, stageY, interactiveObjects = [], balance = null) {
      if (
        !Number.isFinite(stageX) ||
        !Number.isFinite(stageY) ||
        stageX < 0 ||
        stageX > this.stageWidth ||
        stageY < 0 ||
        stageY > this.stageHeight
      ) {
        return null;
      }

      // Check live crystal position first if mounted/falling
      if (balance && balance.crystal && balance.beam) {
        const crystalCollider = this.getCrystalCollider(balance.crystal, balance.beam);
        if (crystalCollider) {
          const dx = stageX - crystalCollider.cx;
          const dy = stageY - crystalCollider.cy;
          if (dx * dx + dy * dy <= (crystalCollider.radius + 14) * (crystalCollider.radius + 14)) {
            const crystalObj = interactiveObjects.find((o) => o.id === 'fragile-crystal');
            if (crystalObj) return crystalObj;
          }
        }

        // Check rotated TiltingBeam geometry cleanly
        const beamHit = circleIntersectsRotatedBeam(stageX, stageY, 12, balance.beam);
        if (beamHit.colliding) {
          const beamObj = interactiveObjects.find((o) => o.id === 'tilting-beam');
          if (beamObj) return beamObj;
        }
      }

      for (let i = 0; i < interactiveObjects.length; i++) {
        const obj = interactiveObjects[i];
        if (pointInRect(stageX, stageY, obj)) {
          return obj;
        }
      }

      return null;
    }
  }

  global.CollisionSystem = {
    STAGE_WIDTH,
    STAGE_HEIGHT,
    DEFAULT_FLOOR_Y,
    pointInRect,
    circleIntersectsRect,
    circleIntersectsRotatedBeam,
    checkDropletVesselCollision,
    clientToStageSafe,
    CollisionDetector
  };
})(window);
