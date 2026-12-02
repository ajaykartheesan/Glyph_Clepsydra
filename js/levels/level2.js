'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Level 2 Configuration: Desert Trial (Phase 15)
   Defines all water, siphon, gate, crystal, timer, dynamic desert wind,
   and player-guidance settings for Level 2 separately from core engine code.
   ========================================================================== */

(function (global) {
  const LEVEL_2 = {
    id: 2,
    name: 'Desert Trial',
    difficulty: 'Medium',
    environment: 'Ancient sandstone temple exposed to desert winds',
    timer: '03:00',
    durationSeconds: 180,

    // Unequal targets + faster drip & siphon rates than Level 1
    leftWater: 0.30,
    rightWater: 0.30,
    targetLeft: 0.65,
    targetRight: 0.45,
    tolerance: 0.03,
    siphonOpen: true,
    dripRate: 5.4,
    dropInterval: 0.36,
    siphonSpeed: 10.5,

    // Harder starting crystal offset on the tilting beam
    crystalPos: -0.18,
    beamMaxDeg: 15,

    // Ancient gate configuration
    gate: {
      x: 1045,
      openSpeed: 0.9
    },

    // Active shifting desert wind with warning lead-time & periodic strong gusts
    wind: {
      enabled: true,
      particleCount: 56,
      baseStrength: 0.28,
      gustStrength: 0.85,
      gustPeriod: 11.0,
      warningLeadTime: 2.4,
      gustDuration: 3.2,
      directionPeriod: 16.0,
      crystalPushGain: 0.42,
      beamTorqueGain: 0.22
    },

    // Player guidance & introductory briefing
    objective: 'Manage the two-node clepsydra water network, maintain crystal balance and unlock the ancient gate.',
    shortObjective: 'Match A 65% & B 45% • Counter Desert Wind',
    introMessage:
      'Welcome to Desert Trial. Shifting desert winds sweep through this exposed chamber and push the crystal off-center. Fill both vessels with Start Drip (F), close Siphon (G) once Vessel B reaches 45%, and counter gusts with Q / E!',
    guidance: {
      dripAndSiphon: 'Start Drip (F) with Siphon Open (G) until Vessel B nears 45%, then close Siphon (G) so Vessel A climbs to 65%.',
      matching: 'Vessel A must reach 65% (±3%) while Vessel B holds at 45% (±3%) to unlock the Ancient Gate.',
      crystal: 'Desert winds change direction and unleash strong gusts! Watch the warning banner and counter-tilt smoothly with Q / E.'
    }
  };

  /**
   * Computes helpful contextual hints for Level 2 when players face wind or siphon timing issues.
   */
  function getLevel2ContextualHint(context) {
    if (!context) return '';
    const {
      idleSeconds = 0,
      hasUsedDrip = false,
      isSiphonOpen = true,
      leftRatio = 0.30,
      rightRatio = 0.30,
      targetRight = 0.45,
      matchStatus = 'too_low',
      stabilityLevel = 'stable',
      windPhase = 'breeze',
      windDirection = 1,
      isGateUnlocked = false,
      isFailed = false
    } = context;

    if (isFailed) {
      return 'Hint: Click Restart Chamber to reset water, wind, and crystal balance.';
    }
    if (isGateUnlocked) {
      return 'The Ancient Gate is opening — Level 2: Desert Trial complete!';
    }
    if (stabilityLevel === 'critical') {
      const counterKey = windDirection >= 0 ? 'Q' : 'E';
      return `Hint: Crystal danger! Hold ${counterKey} to tilt against the wind and recover balance!`;
    }
    if (windPhase === 'warning' || windPhase === 'gust') {
      const counterKey = windDirection >= 0 ? 'Q' : 'E';
      return `Hint: Strong gust! Counter-tilt with ${counterKey} while keeping Vessel B near 45%.`;
    }
    if (matchStatus === 'too_high') {
      return 'Hint: Water level exceeded target — click Restart (↺) for a fresh Level 2 attempt.';
    }
    if (isSiphonOpen && rightRatio >= targetRight - 0.025 && leftRatio < 0.60) {
      return 'Hint: Vessel B reached ~45%! Press G (or click Siphon) to close the valve and fill Vessel A to 65%.';
    }
    if (!hasUsedDrip && idleSeconds >= 7) {
      return 'Hint: Hold Q/E to level the crystal and press F to start dripping into Vessel A.';
    }
    return '';
  }

  global.TempleLevels = global.TempleLevels || {};
  global.TempleLevels.LEVEL_2 = LEVEL_2;
  global.TempleLevels.getLevel2ContextualHint = getLevel2ContextualHint;
})(window);
