'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Level 5 Configuration: Final Obelisk (Phase 17)
   Expert culmination uniting all 3 water reservoirs, Crystal Trial survival,
   shifting winds, gusts, gilded obelisk lighting, and the Final Victory.
   ========================================================================== */

(function (global) {
  const LEVEL_5 = {
    id: 5,
    name: 'Final Obelisk',
    difficulty: 'Expert',
    environment: 'Grand gilded obelisk sanctuary bathed in arcane cyan energy',
    theme: 'obelisk',
    timer: '04:15',
    durationSeconds: 255,

    // Multi-stage ultimate puzzle preserving 10% / 40% / dripRate 6.0 baseline
    hasThirdReservoir: true,
    leftWater: 0.10,
    rightWater: 0.40,
    targetLeft: 0.80,
    targetRight: 0.60,
    tolerance: 0.03,
    siphonOpen: false,
    dripRate: 6.0,
    dropInterval: 0.34,
    siphonSpeed: 11.5,
    auxSpeed: 11.5,
    vesselC: {
      waterLevel: 0.70,
      targetLevel: 0.55
    },

    crystalPos: 0.25,
    beamMaxDeg: 15,

    gate: {
      x: 1045,
      openSpeed: 0.9
    },

    wind: {
      enabled: true,
      mode: 'obelisk',
      particleCount: 64,
      baseStrength: 0.30,
      gustStrength: 0.88,
      gustPeriod: 10.0,
      warningLeadTime: 2.2,
      gustDuration: 3.0,
      directionPeriod: 13.5,
      crystalPushGain: 0.44,
      beamTorqueGain: 0.23
    },
    stageMultipliers: [0.68, 1.25, 1.15],

    stages: [
      {
        id: 1,
        type: 'water_align',
        name: 'Water Alignment',
        shortLabel: 'Align C(55%) & A/B(55%)',
        hint: 'Stage 1 (Water Alignment): Open Valve C (T) to align Cistern C & B at 55%, then open Siphon (G) & Drip (F) to bring A & B to 55%.',
        targetA: 0.55,
        targetB: 0.55,
        targetC: 0.55
      },
      {
        id: 2,
        type: 'crystal_trial',
        name: 'Crystal Trial',
        shortLabel: 'Hold Crystal Steady (4s)',
        hint: 'Stage 2 (Crystal Trial): Counter wind gusts with Q / E and hold Crystal stable for 4 seconds to awaken Obelisk Ring II!',
        duration: 4.0
      },
      {
        id: 3,
        type: 'final_obelisk',
        name: 'Final Obelisk',
        shortLabel: 'Match A 80% / B 60% / C 55%',
        hint: 'Stage 3 (Final Obelisk): Sync A & B to 60%, close Siphon (G), and charge Vessel A to 80% while balanced!',
        targetA: 0.80,
        targetB: 0.60,
        targetC: 0.55,
        requireCrystalStable: true
      }
    ],

    objective: 'Complete all three sequential Obelisk stages uniting three reservoirs, wind mastery, and crystal stability.',
    shortObjective: 'Stage 1/3: Water Alignment',
    introMessage:
      'Welcome to the Final Obelisk! Master all three sanctuary stages: (1) Water Alignment across Cistern C, Vessel A, and Vessel B; (2) hold Crystal stability during the Wind Trial; (3) charge the Final Obelisk to 80% / 60% / 55% and claim ultimate victory!',
    guidance: {
      dripAndSiphon: 'Stage 1: Press T (Valve C) until C seals at 55%, then press G (Siphon) + F (Drip) to bring A & B to 55%.',
      matching: 'Stage 3: With Siphon open, drip to 60%, close Siphon (G) to lock B at 60%, then fill Vessel A to 80% (±3%).',
      crystal: 'Stage 2 tests pure balance under surging gusts for 4s — stay steady with Q / E through all three stages!'
    }
  };

  function getLevel5ContextualHint(context) {
    if (!context) return '';
    const {
      currentStageIndex = 0,
      auxSealed = false,
      isAuxOpen = false,
      isSiphonOpen = false,
      hasUsedDrip = false,
      rightRatio = 0.40,
      crystalTrialElapsed = 0,
      crystalTrialDuration = 4.0,
      stabilityLevel = 'stable',
      windDirection = 1,
      isGateUnlocked = false,
      isFailed = false
    } = context;

    if (isFailed) {
      return 'Hint: Click Restart Chamber to reset the Final Obelisk stages cleanly.';
    }
    if (isGateUnlocked) {
      return 'All Obelisk Seals Awakened — Final Gate Opening!';
    }
    if (stabilityLevel === 'critical') {
      const k = windDirection >= 0 ? 'Q' : 'E';
      return `Critical Danger! Hold ${k} firmly to stabilize the crystal!`;
    }

    if (currentStageIndex === 0) {
      if (!auxSealed) {
        return isAuxOpen
          ? 'Stage 1: Cistern C equalizing into Vessel B toward 55%...'
          : 'Stage 1: Press T (or click Cistern C) to align B & C at 55% first.';
      }
      if (!isSiphonOpen) {
        return 'Stage 1: Cistern C sealed at 55%! Open Main Siphon (G) & Drip (F) toward 55%.';
      }
      if (!hasUsedDrip) {
        return 'Stage 1: Press F (Start Drip) to bring Vessel A & Vessel B up to 55%.';
      }
      return 'Stage 1: Charging A & B toward 55% Water Alignment...';
    }

    if (currentStageIndex === 1) {
      const rem = Math.max(0, crystalTrialDuration - crystalTrialElapsed).toFixed(1);
      return `Stage 2 (Crystal Trial): Hold crystal balanced with Q / E (${rem}s remaining)!`;
    }

    if (isSiphonOpen && rightRatio >= 0.59) {
      return 'Stage 3: Close Siphon (G) now to hold Vessel B at 60%, then drip Vessel A to 80%!';
    }
    return 'Stage 3 (Final Obelisk): Raise A & B to 60%, close Siphon (G), and charge Vessel A to 80%!';
  }

  global.TempleLevels = global.TempleLevels || {};
  global.TempleLevels.LEVEL_5 = LEVEL_5;
  global.TempleLevels.getLevel5ContextualHint = getLevel5ContextualHint;
})(window);
