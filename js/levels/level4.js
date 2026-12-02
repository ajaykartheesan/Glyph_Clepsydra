'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Level 4 Configuration: Storm of Sands (Phase 17)
   Hard difficulty chamber exposed to powerful desert storms requiring
   strategic siphon draining/balancing (B starts above target!) and
   continuous crystal stabilization against fierce gusts.
   ========================================================================== */

(function (global) {
  const LEVEL_4 = {
    id: 4,
    name: 'Storm of Sands',
    difficulty: 'Hard',
    environment: 'Sandstone temple exposed to powerful desert storms',
    theme: 'storm',
    timer: '03:45',
    durationSeconds: 225,

    // Challenging two-node puzzle: Vessel B starts ABOVE its 45% target (50% -> 45%)!
    hasThirdReservoir: false,
    leftWater: 0.15,
    rightWater: 0.50,
    targetLeft: 0.75,
    targetRight: 0.45,
    tolerance: 0.025,
    siphonOpen: false,
    dripRate: 6.0,
    dropInterval: 0.34,
    siphonSpeed: 11.5,

    crystalPos: -0.22,
    beamMaxDeg: 15,

    gate: {
      x: 1045,
      openSpeed: 0.9
    },

    // Powerful storm gusts & swift reversals (max accel ~0.45 < gravity restore 0.67)
    wind: {
      enabled: true,
      mode: 'storm',
      particleCount: 78,
      baseStrength: 0.38,
      gustStrength: 0.94,
      gustPeriod: 8.8,
      warningLeadTime: 2.0,
      gustDuration: 3.1,
      directionPeriod: 11.5,
      crystalPushGain: 0.48,
      beamTorqueGain: 0.25
    },

    objective: 'Drain Vessel B down to 45% via the siphon, fill Vessel A to 75%, and withstand fierce sandstorms.',
    shortObjective: 'Match A 75% & B 45% • Survive Storm',
    introMessage:
      'Welcome to Storm of Sands! Fierce sandstorms sweep the chamber and Vessel B starts at 50% (above its 45% target). Open Siphon (G) to route excess water toward Vessel A, close Siphon at 45%, and charge Vessel A to 75% while battling strong gusts!',
    guidance: {
      dripAndSiphon: 'Open Siphon (G) so Vessel B (50%) flows toward Vessel A. Close Siphon (G) once Vessel B drops to 45%!',
      matching: 'Keep Drip (F) active until Vessel A reaches 75% (±2.5%) while Vessel B remains at 45%.',
      crystal: 'Storm gusts hit hard and shift rapidly! Watch warnings and hold Q / E early to stabilize the crystal.'
    }
  };

  function getLevel4ContextualHint(context) {
    if (!context) return '';
    const {
      isSiphonOpen = false,
      rightRatio = 0.50,
      leftRatio = 0.15,
      hasUsedDrip = false,
      matchStatus = 'too_low',
      stabilityLevel = 'stable',
      windPhase = 'breeze',
      windDirection = 1,
      isGateUnlocked = false,
      isFailed = false
    } = context;

    if (isFailed) {
      return 'Hint: Click Restart Chamber to reset storm water levels and crystal balance.';
    }
    if (isGateUnlocked) {
      return 'Ancient Gate unlocking — Level 4: Storm of Sands conquered!';
    }
    if (stabilityLevel === 'critical') {
      const k = windDirection >= 0 ? 'Q' : 'E';
      return `Storm Alert! Hold ${k} strongly to recover the crystal from critical instability!`;
    }
    if (windPhase === 'warning' || windPhase === 'gust') {
      const k = windDirection >= 0 ? 'Q' : 'E';
      return `Hint: Heavy gust approaching! Pre-tilt with ${k} while keeping B at 45%.`;
    }
    if (matchStatus === 'too_high') {
      return 'Hint: Water level exceeded target — click Restart (↺) for a fresh run.';
    }
    if (!isSiphonOpen && rightRatio > 0.475) {
      return 'Hint: Vessel B starts at 50%! Open Siphon (G) so water drains from B toward A down to 45%.';
    }
    if (isSiphonOpen && rightRatio <= 0.455 && leftRatio < 0.72) {
      return 'Hint: Vessel B hit 45%! Close Siphon (G) now and drip Vessel A (F) up to 75%!';
    }
    if (!hasUsedDrip && rightRatio <= 0.46) {
      return 'Hint: Press F (Start Drip) to charge Vessel A to 75%!';
    }
    return '';
  }

  global.TempleLevels = global.TempleLevels || {};
  global.TempleLevels.LEVEL_4 = LEVEL_4;
  global.TempleLevels.getLevel4ContextualHint = getLevel4ContextualHint;
})(window);
