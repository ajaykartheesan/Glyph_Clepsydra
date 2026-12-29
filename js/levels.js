/* Level definitions for Glyph Clepsydra (5 distinct handcrafted chambers) */
window.GC = window.GC || {};

GC.LEVELS = [
  {
    id: 1,
    roman: "I",
    name: "Awakening",
    description: "Master two reservoirs (A & B) and balance the glowing crystal.",
    timeLimit: 120,
    reservoirCount: 2,
    hasAuxValve: false,
    dripRate: 14,          // % per second into A
    siphonRate: 12,        // % per second A <-> B
    auxRate: 0,
    drainRate: 0.4,        // subtle evaporation
    holdDuration: 2.2,     // seconds inside target to unseal
    tolerance: 7,          // +/- %
    wind: {
      base: 0,
      amp: 0.18,
      freq: 0.45,
      gustChance: 0.08,
      gustStrength: 0.25
    },
    stages: [
      {
        label: "Seal 1/1",
        initialLevels: [25, 15],
        targets: [60, 50]
      }
    ]
  },
  {
    id: 2,
    roman: "II",
    name: "Desert Trial",
    description: "Moving desert winds push the beam. Counter-tilt to keep the crystal safe.",
    timeLimit: 130,
    reservoirCount: 2,
    hasAuxValve: false,
    dripRate: 15,
    siphonRate: 13,
    auxRate: 0,
    drainRate: 0.8,
    holdDuration: 2.6,
    tolerance: 6,
    wind: {
      base: 0.12,
      amp: 0.48,
      freq: 0.72,
      gustChance: 0.16,
      gustStrength: 0.55
    },
    stages: [
      {
        label: "Seal 1/1",
        initialLevels: [18, 62],
        targets: [70, 42]
      }
    ]
  },
  {
    id: 3,
    roman: "III",
    name: "Forgotten Chamber",
    description: "Three reservoirs awake. Use auxiliary Valve C [T] to channel water into C.",
    timeLimit: 145,
    reservoirCount: 3,
    hasAuxValve: true,
    dripRate: 16,
    siphonRate: 13,
    auxRate: 12,
    drainRate: 0.9,
    holdDuration: 2.8,
    tolerance: 6,
    wind: {
      base: -0.1,
      amp: 0.52,
      freq: 0.85,
      gustChance: 0.18,
      gustStrength: 0.62
    },
    stages: [
      {
        label: "Seal 1/1",
        initialLevels: [30, 22, 12],
        targets: [65, 52, 48]
      }
    ]
  },
  {
    id: 4,
    roman: "IV",
    name: "Storm of Sands",
    description: "Fierce sandstorms buffet the beam while all three basins demand precision.",
    timeLimit: 155,
    reservoirCount: 3,
    hasAuxValve: true,
    dripRate: 17,
    siphonRate: 14,
    auxRate: 13,
    drainRate: 1.2,
    holdDuration: 3.0,
    tolerance: 5.5,
    wind: {
      base: 0.18,
      amp: 0.78,
      freq: 1.15,
      gustChance: 0.28,
      gustStrength: 0.88
    },
    stages: [
      {
        label: "Seal 1/1",
        initialLevels: [15, 70, 20],
        targets: [55, 45, 65]
      }
    ]
  },
  {
    id: 5,
    roman: "V",
    name: "Final Obelisk",
    description: "Two sequential seals unite every mechanic to awaken the Obelisk Gate.",
    timeLimit: 190,
    reservoirCount: 3,
    hasAuxValve: true,
    dripRate: 18,
    siphonRate: 15,
    auxRate: 14,
    drainRate: 1.35,
    holdDuration: 2.6,
    tolerance: 5.5,
    wind: {
      base: 0.0,
      amp: 0.82,
      freq: 1.28,
      gustChance: 0.3,
      gustStrength: 0.92
    },
    stages: [
      {
        label: "Phase 1/2",
        initialLevels: [20, 60, 15],
        targets: [62, 48, 42]
      },
      {
        label: "Phase 2/2",
        initialLevels: null, // keeps current water levels!
        targets: [44, 68, 60]
      }
    ]
  },
  {
    id: 6,
    roman: "VI",
    name: "Sanctum Apex",
    description: "Ultimate three-phase trial combining every hydraulic valve, tight tolerance, and relentless sandstorms.",
    timeLimit: 210,
    reservoirCount: 3,
    hasAuxValve: true,
    dripRate: 19,
    siphonRate: 16,
    auxRate: 15,
    drainRate: 1.55,
    holdDuration: 2.8,
    tolerance: 4.5,
    wind: {
      base: 0.14,
      amp: 0.92,
      freq: 1.42,
      gustChance: 0.36,
      gustStrength: 1.05
    },
    stages: [
      {
        label: "Phase 1/3",
        initialLevels: [18, 68, 22],
        targets: [58, 44, 62]
      },
      {
        label: "Phase 2/3",
        initialLevels: null,
        targets: [72, 54, 38]
      },
      {
        label: "Phase 3/3",
        initialLevels: null,
        targets: [46, 66, 64]
      }
    ]
  }
];
