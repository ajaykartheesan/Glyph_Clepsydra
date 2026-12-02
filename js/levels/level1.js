'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Level 1 Configuration: Awakening (Phase 14)
   Defines all water, siphon, gate, crystal, timer, wind, and player-guidance
   settings for Level 1 cleanly outside the core engine.
   ========================================================================== */

(function (global) {
  const LEVEL_1 = {
    id: 1,
    name: 'Awakening',
    difficulty: 'Easy',
    environment: 'Ancient sandstone temple chamber',
    timer: '02:30',
    durationSeconds: 150,

    // Clepsydra two-node water configuration (deterministic & beginner-friendly)
    leftWater: 0.25,
    rightWater: 0.25,
    targetLeft: 0.50,
    targetRight: 0.50,
    tolerance: 0.03,
    siphonOpen: true,
    dripRate: 4.5,
    dropInterval: 0.42,
    siphonSpeed: 8.5,

    // Crystal & tilting beam configuration
    crystalPos: 0,
    beamMaxDeg: 15,

    // Ancient gate configuration
    gate: {
      x: 1045,
      openSpeed: 0.9
    },

    // Wind is explicitly disabled for Level 1 (atmospheric visuals only)
    wind: {
      enabled: false
    },

    // Player guidance & introductory text
    objective: 'Activate the ancient gate by correctly managing the two-node clepsydra water network.',
    shortObjective: 'Match A 50% & B 50% • Balance Crystal',
    introMessage:
      'Welcome to Awakening. Fill Vessel A using the water dripper and transfer flow across the siphon to match both vessels at 50% while keeping the crystal balanced.',
    guidance: {
      dripAndSiphon: 'Click Start Drip (or press F) to drop water into Vessel A. Keep Siphon Open (G) so water flows smoothly into Vessel B.',
      matching: 'Fill both Vessel A and Vessel B to 50% (±3%) to unlock the Ancient Temple Gate.',
      crystal: 'Keep the glowing cyan crystal steady on the stone beam with Q / E (or mouse hold on beam ends). No desert wind blows here.'
    }
  };

  /**
   * Computes a helpful contextual hint for Level 1 when the player needs guidance.
   */
  function getLevel1ContextualHint(context) {
    if (!context) return '';
    const {
      idleSeconds = 0,
      hasUsedDrip = false,
      isSiphonOpen = true,
      leftRatio = 0.25,
      rightRatio = 0.25,
      matchStatus = 'too_low',
      stabilityLevel = 'stable',
      isGateUnlocked = false,
      isFailed = false
    } = context;

    if (isFailed) {
      return 'Hint: Click Restart Chamber to reset Vessel A, Vessel B, and the Crystal.';
    }

    if (isGateUnlocked) {
      return 'The Ancient Gate is opening — Level 1: Awakening complete!';
    }

    if (stabilityLevel !== 'stable') {
      return 'Hint: Crystal tilted! Hold Q (tilt left) or E (tilt right) gently to re-center it.';
    }

    if (matchStatus === 'too_high') {
      return 'Hint: Water level exceeded the 50% target — click Restart (↺) to reset water levels.';
    }

    if (!isSiphonOpen && leftRatio - rightRatio > 0.08) {
      return 'Hint: Siphon valve is closed! Click Siphon (or press G) so Vessel A equalizes into Vessel B.';
    }

    if (!hasUsedDrip && idleSeconds >= 7) {
      return 'Hint: Press F or click "💧 Start Drip" to begin filling Vessel A and Vessel B to 50%.';
    }

    return '';
  }

  global.TempleLevels = global.TempleLevels || {};
  global.TempleLevels.LEVEL_1 = LEVEL_1;
  global.TempleLevels.getLevel1ContextualHint = getLevel1ContextualHint;
})(window);
