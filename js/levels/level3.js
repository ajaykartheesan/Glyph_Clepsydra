'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Level 3 Configuration: Forgotten Chamber (Phase 16)
   An underground ancient sandstone chamber extending the clepsydra network
   with a third water reservoir (Cistern C), multi-stage transfer puzzle,
   forgotten mechanisms, and escalating subterranean drafts.
   ========================================================================== */

(function (global) {
  const LEVEL_3 = {
    id: 3,
    name: 'Forgotten Chamber',
    difficulty: 'Medium–Hard',
    environment: 'An underground ancient sandstone chamber',
    theme: 'underground',
    timer: '03:30',
    durationSeconds: 210,

    // Multi-reservoir water configuration
    hasThirdReservoir: true,
    leftWater: 0.15,
    rightWater: 0.25,
    targetLeft: 0.75,
    targetRight: 0.55,
    tolerance: 0.03,
    siphonOpen: false,
    dripRate: 5.8,
    dropInterval: 0.35,
    siphonSpeed: 10.5,
    auxSpeed: 11.0,
    vesselC: {
      waterLevel: 0.65,
      targetLevel: 0.45
    },

    // Crystal challenge (+0.22 off-center right)
    crystalPos: 0.22,
    beamMaxDeg: 15,

    gate: {
      x: 1045,
      openSpeed: 0.9
    },

    // Subterranean drafts escalate smoothly across puzzle stages
    wind: {
      enabled: true,
      mode: 'subterranean',
      particleCount: 44,
      baseStrength: 0.24,
      gustStrength: 0.72,
      gustPeriod: 12.0,
      warningLeadTime: 2.3,
      gustDuration: 2.8,
      directionPeriod: 15.0,
      crystalPushGain: 0.38,
      beamTorqueGain: 0.20
    },
    stageMultipliers: [0.72, 1.0, 1.24],

    // 3-Stage Water Transfer Progression
    stages: [
      {
        id: 1,
        name: 'Cistern Equalization',
        shortLabel: 'Equalize B & C (45%)',
        hint: 'Stage 1: Open Aux Valve C (press T or click Cistern C) to equalize Vessel B & Cistern C at 45%.',
        targetB: 0.45,
        targetC: 0.45
      },
      {
        id: 2,
        name: 'Core Synchronization',
        shortLabel: 'Sync A & B (55%)',
        hint: 'Stage 2: Open Main Siphon (G) and Start Drip (F) to bring Vessel A and Vessel B to 55%.',
        targetA: 0.55,
        targetB: 0.55
      },
      {
        id: 3,
        name: 'Upper Seal Overcharge',
        shortLabel: 'Charge A to 75%',
        hint: 'Stage 3: Close Siphon (G) to lock Vessel B at 55%, then drip Vessel A up to 75%!',
        targetA: 0.75,
        targetB: 0.55,
        targetC: 0.45
      }
    ],

    objective: 'Solve a multi-stage three-reservoir water puzzle while keeping the fragile crystal balanced.',
    shortObjective: 'Stage 1/3: Equalize B & C (45%)',
    introMessage:
      'Welcome to the Forgotten Chamber deep beneath the sands. First balance the forgotten Cistern C with Vessel B (T), then sync Vessel A & B (G/F) before charging Vessel A to 75% — all while countering subterranean drafts!',
    guidance: {
      dripAndSiphon: 'Stage 1: Open Aux Valve C (T) until B & C reach 45%. Stage 2: Open Siphon (G) + Drip (F) until A & B reach 55%.',
      matching: 'Stage 3: Close Siphon (G) to hold B at 55%, and fill Vessel A to 75% (±3%) while C stays at 45%.',
      crystal: 'Crystal starts off-center (+0.22) and subterranean cavern gusts intensify with each stage. Balance with Q / E!'
    }
  };

  /**
   * Computes stage-specific guidance hints for Level 3.
   */
  function getLevel3ContextualHint(context) {
    if (!context) return '';
    const {
      currentStageIndex = 0,
      isAuxOpen = false,
      isSiphonOpen = false,
      hasUsedDrip = false,
      rightRatio = 0.25,
      matchStatus = 'too_low',
      stabilityLevel = 'stable',
      windDirection = 1,
      isGateUnlocked = false,
      isFailed = false
    } = context;

    if (isFailed) {
      return 'Hint: Click Restart Chamber to reset all three reservoirs, stages, and the crystal.';
    }
    if (isGateUnlocked) {
      return 'All 3 stages complete — Forgotten Gate opening!';
    }
    if (stabilityLevel === 'critical') {
      const key = windDirection >= 0 ? 'Q' : 'E';
      return `Hint: Crystal danger! Hold ${key} to counter cavern draft and stabilize!`;
    }
    if (matchStatus === 'too_high') {
      return 'Hint: Water exceeded final target — click Restart (↺) to reset all 3 stages cleanly.';
    }

    if (currentStageIndex === 0) {
      return isAuxOpen
        ? 'Stage 1: Cistern C flowing into Vessel B toward 45% equilibrium...'
        : 'Stage 1 Hint: Press T (or click Cistern C / ⚗ Valve C) to equalize Vessel B & Cistern C to 45%.';
    }
    if (currentStageIndex === 1) {
      if (!isSiphonOpen) {
        return 'Stage 2 Hint: Press G to open Main Siphon (A ↔ B), then Drip (F) toward 55%.';
      }
      if (!hasUsedDrip) {
        return 'Stage 2 Hint: Press F (Start Drip) with Siphon Open to bring Vessel A & B to 55%.';
      }
      return 'Stage 2: Filling Vessel A & Vessel B smoothly toward 55%...';
    }
    if (isSiphonOpen && rightRatio >= 0.54) {
      return 'Stage 3 Hint: Press G to close Siphon so Vessel B holds 55%, then drip Vessel A to 75%!';
    }
    return 'Stage 3: Drip Vessel A up to 75% while keeping B at 55% and C sealed at 45%.';
  }

  global.TempleLevels = global.TempleLevels || {};
  global.TempleLevels.LEVEL_3 = LEVEL_3;
  global.TempleLevels.getLevel3ContextualHint = getLevel3ContextualHint;
})(window);
