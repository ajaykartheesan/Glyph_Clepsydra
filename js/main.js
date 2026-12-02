'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Main Controller & Loop (Phase 3)
   Manages menu navigation, level selection preview, settings controls,
   responsive Canvas sizing, and the requestAnimationFrame loop.
   ========================================================================== */

const SETTINGS_STORAGE_KEY = 'glyph_clepsydra_settings_v1';
const UNLOCKED_STORAGE_KEY = 'glyph_clepsydra_unlocked_v1';
const PROGRESS_STORAGE_KEY = 'glyph_clepsydra_progress_v1';

const DEFAULT_LEVEL_1 = {
  id: 1,
  name: 'Awakening',
  difficulty: 'Easy',
  environment: 'Ancient sandstone temple chamber',
  timer: '02:30',
  durationSeconds: 150,
  leftWater: 0.25,
  rightWater: 0.25,
  targetLeft: 0.50,
  targetRight: 0.50,
  tolerance: 0.03,
  siphonOpen: true,
  dripRate: 4.5,
  dropInterval: 0.42,
  siphonSpeed: 8.5,
  crystalPos: 0,
  beamMaxDeg: 15,
  gate: { x: 1045, openSpeed: 0.9 },
  wind: { enabled: false },
  objective: 'Activate the ancient gate by correctly managing the two-node clepsydra water network.',
  shortObjective: 'Match A 50% & B 50% • Balance Crystal',
  introMessage: 'Welcome to Awakening. Match Vessel A and Vessel B at 50% while keeping the crystal steady.'
};

const DEFAULT_LEVEL_2 = {
  id: 2,
  name: 'Desert Trial',
  difficulty: 'Medium',
  environment: 'Ancient sandstone temple exposed to desert winds',
  timer: '03:00',
  durationSeconds: 180,
  leftWater: 0.30,
  rightWater: 0.30,
  targetLeft: 0.65,
  targetRight: 0.45,
  tolerance: 0.03,
  siphonOpen: true,
  dripRate: 5.4,
  dropInterval: 0.36,
  siphonSpeed: 10.5,
  crystalPos: -0.18,
  beamMaxDeg: 15,
  gate: { x: 1045, openSpeed: 0.9 },
  wind: { enabled: true, particleCount: 56, baseStrength: 0.28, gustStrength: 0.85, gustPeriod: 11.0, warningLeadTime: 2.4, gustDuration: 3.2, directionPeriod: 16.0, crystalPushGain: 0.42, beamTorqueGain: 0.22 },
  objective: 'Manage the two-node clepsydra water network, maintain crystal balance and unlock the ancient gate.',
  shortObjective: 'Match A 65% & B 45% • Counter Desert Wind',
  introMessage: 'Welcome to Desert Trial. Manage water flow, close Siphon at 45%, and counteract strong gusts!'
};

const DEFAULT_LEVEL_3 = {
  id: 3,
  name: 'Forgotten Chamber',
  difficulty: 'Medium–Hard',
  environment: 'An underground ancient sandstone chamber',
  theme: 'underground',
  timer: '03:30',
  durationSeconds: 210,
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
  vesselC: { waterLevel: 0.65, targetLevel: 0.45 },
  crystalPos: 0.22,
  beamMaxDeg: 15,
  gate: { x: 1045, openSpeed: 0.9 },
  wind: { enabled: true, mode: 'subterranean', particleCount: 44, baseStrength: 0.24, gustStrength: 0.72, gustPeriod: 12.0, warningLeadTime: 2.3, gustDuration: 2.8, directionPeriod: 15.0, crystalPushGain: 0.38, beamTorqueGain: 0.20 },
  stageMultipliers: [0.72, 1.0, 1.24],
  stages: [
    { id: 1, name: 'Cistern Equalization', shortLabel: 'Equalize B & C (45%)', targetB: 0.45, targetC: 0.45 },
    { id: 2, name: 'Core Synchronization', shortLabel: 'Sync A & B (55%)', targetA: 0.55, targetB: 0.55 },
    { id: 3, name: 'Upper Seal Overcharge', shortLabel: 'Charge A to 75%', targetA: 0.75, targetB: 0.55, targetC: 0.45 }
  ],
  objective: 'Solve a multi-stage three-reservoir water puzzle while keeping the fragile crystal balanced.',
  shortObjective: 'Stage 1/3: Equalize B & C (45%)',
  introMessage: 'Welcome to the Forgotten Chamber. Balance Cistern C & Vessel B (T), then sync A & B (G/F) before charging Vessel A to 75%!'
};

// Full 5-Chamber catalog backed by standalone Level 1-5 modules
const DEFAULT_LEVEL_4 = {
  id: 4,
  name: 'Storm of Sands',
  difficulty: 'Hard',
  environment: 'Dangerous ancient sandstone temple exposed to desert storms',
  theme: 'storm',
  timer: '03:45',
  durationSeconds: 225,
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
  gate: { x: 1045, openSpeed: 0.9 },
  wind: { enabled: true, mode: 'storm', particleCount: 78, baseStrength: 0.38, gustStrength: 0.94, gustPeriod: 9.2, warningLeadTime: 2.0, gustDuration: 3.5, directionPeriod: 12.0, crystalPushGain: 0.48, beamTorqueGain: 0.26 },
  objective: 'Master storm winds, drain Vessel B via Siphon toward 45%, then charge Vessel A to 75%.',
  shortObjective: 'Match A 75% & B 45% • Survive Sandstorm',
  introMessage: 'Welcome to Storm of Sands! Fierce storm gusts shake the beam—route Vessel B excess with Siphon, seal at 45%, and charge Vessel A to 75%.'
};

const DEFAULT_LEVEL_5 = {
  id: 5,
  name: 'Final Obelisk',
  difficulty: 'Expert',
  environment: 'Ancient obelisk sanctum exposed to severe atmospheric forces',
  theme: 'obelisk',
  timer: '04:15',
  durationSeconds: 255,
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
  vesselC: { waterLevel: 0.70, targetLevel: 0.55 },
  crystalPos: 0.25,
  beamMaxDeg: 15,
  gate: { x: 1045, openSpeed: 0.9 },
  wind: { enabled: true, mode: 'obelisk', particleCount: 74, baseStrength: 0.36, gustStrength: 0.95, gustPeriod: 9.0, warningLeadTime: 2.0, gustDuration: 3.6, directionPeriod: 11.5, crystalPushGain: 0.48, beamTorqueGain: 0.26 },
  stageMultipliers: [0.68, 1.25, 1.15],
  stages: [
    { id: 'water_align', name: 'Water Alignment', shortLabel: 'Align C & Sync A/B (55%)', targetA: 0.55, targetB: 0.55, targetC: 0.55 },
    { id: 'crystal_trial', name: 'Crystal Stability Trial', shortLabel: 'Hold Crystal Steady (4.0s)', trialDuration: 4.0, targetC: 0.55 },
    { id: 'final_obelisk', name: 'Final Obelisk Activation', shortLabel: 'Sync A/B 60%, Seal & Charge A 80%', targetA: 0.80, targetB: 0.60, targetC: 0.55 }
  ],
  objective: 'Conquer all three Obelisk trials: align the three-reservoir network, endure the crystal wind trial, and unlock the Final Obelisk.',
  shortObjective: 'Stage 1/3: Align C & Sync A/B (55%)',
  introMessage: 'Final Obelisk! Stage 1: Equalize C into B (T at 55%), then Siphon & Drip A+B to 55%. Stage 2: Hold crystal steady 4.0s. Stage 3: Final sync 80%/60%!'
};

const CHAMBERS = [
  (typeof window !== 'undefined' && window.TempleLevels && window.TempleLevels.LEVEL_1) || DEFAULT_LEVEL_1,
  (typeof window !== 'undefined' && window.TempleLevels && window.TempleLevels.LEVEL_2) || DEFAULT_LEVEL_2,
  (typeof window !== 'undefined' && window.TempleLevels && window.TempleLevels.LEVEL_3) || DEFAULT_LEVEL_3,
  (typeof window !== 'undefined' && window.TempleLevels && window.TempleLevels.LEVEL_4) || DEFAULT_LEVEL_4,
  (typeof window !== 'undefined' && window.TempleLevels && window.TempleLevels.LEVEL_5) || DEFAULT_LEVEL_5
];

const DEFAULT_SETTINGS = {
  masterVolume: 0.8,
  musicEnabled: false,
  musicVolume: 0.6,
  sfxEnabled: true,
  sfxVolume: 0.75,
  particlesEnabled: true,
  reducedMotion: false
};

// Canvas elements & 2D contexts
const menuBgCanvas = document.getElementById('menuBgCanvas');
const menuCtx = menuBgCanvas ? menuBgCanvas.getContext('2d') : null;
const canvasStage = document.getElementById('canvas-stage');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;

// Screen registry
const screens = {
  menu: document.getElementById('screen-menu'),
  levels: document.getElementById('screen-levels'),
  howto: document.getElementById('screen-howto'),
  settings: document.getElementById('screen-settings'),
  gameplay: document.getElementById('screen-gameplay')
};

// HUD & Menu references
const hudElements = {
  chamberName: document.getElementById('hud-chamber-name'),
  menuSelectedChamber: document.getElementById('menu-selected-chamber'),
  level: document.getElementById('hud-level'),
  levelName: document.getElementById('hud-level-name'),
  objectiveText: document.getElementById('hud-objective-text'),
  progressPct: document.getElementById('hud-progress-pct'),
  progressTrack: document.getElementById('hud-progress-track'),
  progressFill: document.getElementById('hud-progress-fill'),
  score: document.getElementById('hud-score'),
  levelScoreHint: document.getElementById('hud-level-score-hint'),
  timerCard: document.getElementById('hud-card-timer'),
  timer: document.getElementById('hud-timer'),
  timerStatus: document.getElementById('hud-timer-status'),
  waterLeftFill: document.getElementById('hud-water-left-fill'),
  waterLeftValue: document.getElementById('hud-water-left-value'),
  waterLeftTrack: document.getElementById('hud-water-left-track'),
  waterLeftTarget: document.getElementById('hud-water-left-target'),
  waterLeftMarker: document.getElementById('hud-water-left-marker'),
  waterRightFill: document.getElementById('hud-water-right-fill'),
  waterRightValue: document.getElementById('hud-water-right-value'),
  waterRightTrack: document.getElementById('hud-water-right-track'),
  waterRightTarget: document.getElementById('hud-water-right-target'),
  waterRightMarker: document.getElementById('hud-water-right-marker'),
  waterGauges: document.getElementById('hud-water-gauges'),
  waterCGroup: document.getElementById('hud-water-c-group'),
  waterCFill: document.getElementById('hud-water-c-fill'),
  waterCValue: document.getElementById('hud-water-c-value'),
  waterCTrack: document.getElementById('hud-water-c-track'),
  waterCTarget: document.getElementById('hud-water-c-target'),
  waterCMarker: document.getElementById('hud-water-c-marker'),
  matchStatus: document.getElementById('hud-match-status'),
  stabilityCard: document.getElementById('hud-card-stability'),
  stabilityState: document.getElementById('hud-stability-state'),
  stabilityFill: document.getElementById('hud-stability-fill'),
  stabilityValue: document.getElementById('hud-stability-value'),
  stabilityTrack: document.getElementById('hud-stability-track'),
  beamAngle: document.getElementById('hud-beam-angle'),
  windCard: document.getElementById('hud-card-wind'),
  windBadge: document.getElementById('hud-wind-badge'),
  windDirection: document.getElementById('hud-wind-direction'),
  windStrength: document.getElementById('hud-wind-strength'),
  windTrack: document.getElementById('hud-wind-track'),
  windFill: document.getElementById('hud-wind-fill'),
  windSubstate: document.getElementById('hud-wind-substate')
};

// Settings DOM controls
const settingsDom = {
  masterSlider: document.getElementById('setting-master-volume'),
  masterValue: document.getElementById('value-master-volume'),
  musicToggle: document.getElementById('setting-music-toggle'),
  musicSlider: document.getElementById('setting-music-volume'),
  musicValue: document.getElementById('value-music-volume'),
  sfxToggle: document.getElementById('setting-sfx-toggle'),
  sfxSlider: document.getElementById('setting-sfx-volume'),
  sfxValue: document.getElementById('value-sfx-volume'),
  particlesToggle: document.getElementById('setting-particles-toggle'),
  reducedMotionToggle: document.getElementById('setting-reduced-motion-toggle'),
  testSfxBtn: document.getElementById('btn-test-sfx'),
  resetBtn: document.getElementById('btn-reset-settings')
};

const exitModal = document.getElementById('exit-modal');
const exitStayBtn = document.getElementById('btn-exit-stay');
const pauseOverlay = document.getElementById('pause-overlay');
const pauseBtn = document.getElementById('btn-pause');
const resumeBtn = document.getElementById('btn-resume');
const guideToggleBtn = document.getElementById('btn-guide-toggle');
const dripToggleBtn = document.getElementById('btn-drip-toggle');
const siphonToggleBtn = document.getElementById('btn-siphon-toggle');
const auxValveToggleBtn = document.getElementById('btn-aux-valve-toggle');
const dripStatusPill = document.getElementById('hud-drip-pill');
const menuProgressLine = document.getElementById('menu-progress-line');
const levelCompleteOverlay = document.getElementById('level-complete-overlay');
const completeSummary = document.getElementById('complete-summary');
const completeTimeInfo = document.getElementById('complete-time-info');
const completeScoreObjective = document.getElementById('complete-score-objective');
const completeScoreBalance = document.getElementById('complete-score-balance');
const completeScoreTime = document.getElementById('complete-score-time');
const completeScoreTotal = document.getElementById('complete-score-total');
const nextChamberBtn = document.getElementById('btn-next-chamber');
const finalVictoryOverlay = document.getElementById('final-victory-overlay');
const victorySummary = document.getElementById('victory-summary');
const victoryTimeInfo = document.getElementById('victory-time-info');
const victoryLevelScore = document.getElementById('victory-level-score');
const victoryTotalScore = document.getElementById('victory-total-score');
const victoryReplayBtn = document.getElementById('btn-victory-replay5');
const crystalFailOverlay = document.getElementById('crystal-fail-overlay');
const failKicker = document.getElementById('fail-kicker');
const failTitle = document.getElementById('fail-title');
const failSummary = document.getElementById('fail-summary');
const failRestartBtn = document.getElementById('btn-fail-restart');
const eventToast = document.getElementById('event-toast');
const eventToastIcon = document.getElementById('event-toast-icon');
const eventToastText = document.getElementById('event-toast-text');
const liveHintPill = document.getElementById('live-hint-pill');
const liveHintText = document.getElementById('live-hint-text');
const windWarningToast = document.getElementById('wind-warning-toast');
const windWarningText = document.getElementById('wind-warning-text');
const objectivePanel = document.getElementById('objective-panel');
const guideKicker = document.getElementById('guide-kicker');
const guideTitle = document.getElementById('guide-title');
const guideIntro = document.getElementById('guide-intro');
const guideStepDrip = document.getElementById('guide-step-drip');
const guideStepMatch = document.getElementById('guide-step-match');
const guideStepCrystal = document.getElementById('guide-step-crystal');
const guideLiveHint = document.getElementById('guide-live-hint');

let gameController = null;
let audioGestureUnlocked = false;
let lastStabilityUiKey = '';
let lastWindUiKey = '';

/**
 * Unlocks saved background music playback once on the user's first click or keydown.
 */
function unlockAudioOnUserGesture() {
  if (audioGestureUnlocked) {
    return;
  }
  audioGestureUnlocked = true;
  if (window.TempleAudio && typeof window.TempleAudio.markUserInteraction === 'function') {
    window.TempleAudio.markUserInteraction();
    if (gameState.settings.musicEnabled) {
      window.TempleAudio.updateSettings(gameState.settings, true);
    }
  }
}

// Central application state
const gameState = {
  activeScreen: 'menu',
  subscreenReturnTarget: 'menu',
  isPaused: false,
  stateManager: null,
  collision: null,
  scoreManager: null,
  lastCollision: null,
  width: 0,
  height: 0,
  menuWidth: 0,
  menuHeight: 0,
  isRunning: false,
  lastTimestamp: 0,
  elapsedTime: 0,
  level: 1,
  levelName: 'Awakening',
  levelTheme: 'surface',
  objectiveText: 'Match A 50% & B 50% • Balance Crystal',
  levelProgress: 0,
  maxLevels: 5,
  unlockedLevels: [1],
  completedLevels: [],
  bestScores: {},
  bestTotalScore: 0,
  score: 0,
  levelDurationSeconds: 150,
  remainingSeconds: 150,
  timerText: '02:30',
  guideOpen: false,
  hasShownIntroForLevel: null,
  hasUsedDrip: false,
  idleDripSeconds: 0,
  lastContextualHint: '',
  vessels: {
    left: 0.25,
    right: 0.25
  },
  clepsydra: null,
  balance: null,
  wind: null,
  isFailed: false,
  failureReason: '',
  lastMatchStatus: '',
  lastStabilityLevel: 'stable',
  lastWindPhase: 'calm',
  activeNotification: null,
  notificationHistory: [],
  completionRevealTimer: -1,
  failRevealTimer: -1,
  pointerTilt: 0,
  dustMotes: [],
  victoryParticles: [],
  selectedObjectId: 'fragile-crystal',
  hoveredObjectId: null,
  inputAxes: { x: 0, y: 0, tilt: 0 },
  pulses: [],
  interactionBanner: 'Selected: Fragile Crystal — Press Q / E to inspect beam tilt & crystal stability',
  settings: { ...DEFAULT_SETTINGS }
};

/**
 * Resolves adaptive music track ('calm' | 'storm' | 'obelisk') from current screen/chamber.
 */
function updateMusicThemeForContext() {
  if (!window.TempleAudio || typeof window.TempleAudio.setMusicTheme !== 'function') {
    return;
  }
  let theme = 'calm';
  if (gameState.activeScreen === 'gameplay') {
    if (gameState.level === 4 || gameState.levelTheme === 'storm') {
      theme = 'storm';
    } else if (gameState.level === 5 || gameState.levelTheme === 'obelisk') {
      theme = 'obelisk';
    }
  }
  window.TempleAudio.setMusicTheme(theme);
}

/**
 * Spawns lightweight gold & cyan celebration ember particles capped cleanly for performance.
 */
function spawnVictoryBurst(originX, originY, count = 24) {
  if (!gameState.settings.particlesEnabled || gameState.settings.reducedMotion) {
    return;
  }
  const palette = ['#f5d682', '#38bdf8', '#6ee7b7', '#e0f7ff'];
  const maxTotal = 36;
  const available = Math.max(0, maxTotal - gameState.victoryParticles.length);
  const spawnCount = Math.min(count, available);
  for (let i = 0; i < spawnCount; i++) {
    const angle = (i / Math.max(1, spawnCount)) * Math.PI * 2 + (i % 3) * 0.2;
    const speed = 75 + ((i * 37) % 135);
    gameState.victoryParticles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 65,
      size: 2.5 + (i % 3) * 1.1,
      color: palette[i % palette.length],
      age: 0,
      life: 1.45 + (i % 4) * 0.25
    });
  }
}

/**
 * Loads saved user settings safely from localStorage.
 */
function loadSettings() {
  const base = { ...DEFAULT_SETTINGS };
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      base.reducedMotion = true;
    }
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return base;
    }
    const parsed = JSON.parse(raw);
    return { ...base, ...parsed };
  } catch (err) {
    return base;
  }
}

/**
 * Saves current settings safely to localStorage.
 */
function saveSettings() {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(gameState.settings));
  } catch (err) {
    // Ignore storage errors in private/restricted browsing modes
  }
}

/**
 * Updates a toggle button's visual ON/OFF state and ARIA attribute.
 */
function syncToggleButton(button, enabled) {
  if (!button) {
    return;
  }
  button.classList.toggle('is-on', enabled);
  button.setAttribute('aria-pressed', String(enabled));
  button.textContent = enabled ? 'ON' : 'OFF';
}

/**
 * Applies gameState.settings to all Settings UI controls and TempleAudio.
 */
function syncSettingsUI(allowStartMusic) {
  const s = gameState.settings;

  if (settingsDom.masterSlider && settingsDom.masterValue) {
    const pct = Math.round(s.masterVolume * 100);
    settingsDom.masterSlider.value = String(pct);
    settingsDom.masterValue.textContent = `${pct}%`;
  }

  if (settingsDom.musicSlider && settingsDom.musicValue) {
    const pct = Math.round(s.musicVolume * 100);
    settingsDom.musicSlider.value = String(pct);
    settingsDom.musicValue.textContent = `${pct}%`;
  }

  if (settingsDom.sfxSlider && settingsDom.sfxValue) {
    const pct = Math.round(s.sfxVolume * 100);
    settingsDom.sfxSlider.value = String(pct);
    settingsDom.sfxValue.textContent = `${pct}%`;
  }

  syncToggleButton(settingsDom.musicToggle, s.musicEnabled);
  syncToggleButton(settingsDom.sfxToggle, s.sfxEnabled);
  syncToggleButton(settingsDom.particlesToggle, s.particlesEnabled);
  syncToggleButton(settingsDom.reducedMotionToggle, Boolean(s.reducedMotion));

  if (document.body && document.body.classList) {
    document.body.classList.toggle('reduced-motion', Boolean(s.reducedMotion));
  }

  if (window.TempleAudio) {
    window.TempleAudio.updateSettings(s, Boolean(allowStartMusic));
    updateMusicThemeForContext();
  }
}

/**
 * Resizes both the menu background Canvas and the gameplay Canvas cleanly.
 */
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;

  // Size menu background canvas to full viewport cleanly without redundant reallocations
  if (menuBgCanvas && menuCtx) {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const targetW = Math.floor(vw * dpr);
    const targetH = Math.floor(vh * dpr);
    gameState.menuWidth = vw;
    gameState.menuHeight = vh;
    if (menuBgCanvas.width !== targetW || menuBgCanvas.height !== targetH) {
      menuBgCanvas.width = targetW;
      menuBgCanvas.height = targetH;
      menuCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // Size gameplay canvas to its central stage container without redundant reallocations
  if (canvas && ctx) {
    const stageW = canvasStage && canvasStage.clientWidth > 0 ? canvasStage.clientWidth : window.innerWidth;
    const stageH = canvasStage && canvasStage.clientHeight > 0 ? canvasStage.clientHeight : window.innerHeight;
    const targetW = Math.floor(Math.max(1, stageW) * dpr);
    const targetH = Math.floor(Math.max(1, stageH) * dpr);
    gameState.width = Math.max(1, stageW);
    gameState.height = Math.max(1, stageH);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
}

/**
 * Formats seconds as MM:SS for the gameplay HUD countdown.
 */
function formatTimerSeconds(totalSeconds) {
  const safeSec = Math.max(0, Math.ceil(Number(totalSeconds) || 0));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function loadProgress() {
  const cleanList = (arr) =>
    [...new Set((Array.isArray(arr) ? arr : []).map(Number).filter((n) => n >= 1 && n <= gameState.maxLevels))].sort(
      (a, b) => a - b
    );
  try {
    const rawProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (rawProgress) {
      const parsed = JSON.parse(rawProgress);
      const unlocked = cleanList(parsed && parsed.unlockedLevels);
      if (!unlocked.includes(1)) unlocked.unshift(1);
      const completed = cleanList(parsed && parsed.completedLevels);
      const bestScores = parsed && typeof parsed.bestScores === 'object' && parsed.bestScores ? parsed.bestScores : {};
      const bestTotalScore = Math.max(0, Number(parsed && parsed.bestTotalScore) || 0);
      return { unlockedLevels: unlocked, completedLevels: completed, bestScores, bestTotalScore };
    }
    const rawUnlocked = window.localStorage.getItem(UNLOCKED_STORAGE_KEY);
    if (rawUnlocked) {
      const unlocked = cleanList(JSON.parse(rawUnlocked));
      if (!unlocked.includes(1)) unlocked.unshift(1);
      return { unlockedLevels: unlocked, completedLevels: [], bestScores: {}, bestTotalScore: 0 };
    }
  } catch (err) {
    // Ignore restricted storage environments
  }
  return { unlockedLevels: [1], completedLevels: [], bestScores: {}, bestTotalScore: 0 };
}

function loadUnlockedLevels() {
  return loadProgress().unlockedLevels;
}

function saveProgress() {
  try {
    window.localStorage.setItem(UNLOCKED_STORAGE_KEY, JSON.stringify(gameState.unlockedLevels));
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        unlockedLevels: gameState.unlockedLevels,
        completedLevels: gameState.completedLevels,
        bestScores: gameState.bestScores,
        bestTotalScore: gameState.bestTotalScore
      })
    );
  } catch (err) {
    // Ignore restricted storage environments
  }
}

function isLevelUnlocked(levelNumber) {
  return gameState.unlockedLevels.includes(Number(levelNumber));
}

function isLevelCompleted(levelNumber) {
  return gameState.completedLevels.includes(Number(levelNumber));
}

function unlockChamber(levelNumber) {
  const num = Number(levelNumber);
  if (num < 1 || num > gameState.maxLevels) {
    return false;
  }
  const newlyUnlocked = !gameState.unlockedLevels.includes(num);
  if (newlyUnlocked) {
    gameState.unlockedLevels.push(num);
    gameState.unlockedLevels.sort((a, b) => a - b);
    saveProgress();
  }
  syncLevelSelectUI();
  return newlyUnlocked;
}

function markLevelCompleted(levelNumber, levelScore = 0) {
  const num = Number(levelNumber);
  if (num < 1 || num > gameState.maxLevels) {
    return;
  }
  if (!gameState.completedLevels.includes(num)) {
    gameState.completedLevels.push(num);
    gameState.completedLevels.sort((a, b) => a - b);
  }
  const prevBest = Number(gameState.bestScores[num]) || 0;
  if (levelScore > prevBest) {
    gameState.bestScores[num] = Math.round(levelScore);
  }
  saveProgress();
  syncLevelSelectUI();
}

function syncMenuProgressUI() {
  if (!menuProgressLine) {
    return;
  }
  const doneCount = gameState.completedLevels.length;
  const unlockedCount = gameState.unlockedLevels.length;
  const bestSuffix = gameState.bestTotalScore > 0 ? ` • Best Run: ${gameState.bestTotalScore} pts` : '';
  menuProgressLine.textContent = `Chambers Cleared: ${doneCount}/${gameState.maxLevels} • Unlocked: ${unlockedCount}/${gameState.maxLevels}${bestSuffix}`;
}

function syncLevelSelectUI() {
  const cards = document.querySelectorAll('.level-card');
  cards.forEach((card) => {
    const cardLevel = Number(card.getAttribute('data-level'));
    const unlocked = isLevelUnlocked(cardLevel);
    const completed = isLevelCompleted(cardLevel);
    card.classList.toggle('is-selected', cardLevel === gameState.level);
    card.classList.toggle('is-locked', !unlocked);
    card.classList.toggle('is-completed', completed);
    card.setAttribute('aria-disabled', String(!unlocked));
    const badge = card.querySelector ? card.querySelector('.level-badge') : null;
    if (badge) {
      badge.textContent = completed ? 'COMPLETED ✓' : unlocked ? (cardLevel === 1 ? 'UNLOCKED' : 'READY') : 'LOCKED';
    }
  });
  syncMenuProgressUI();
}

function setGuideVisible(visible) {
  gameState.guideOpen = Boolean(visible);
  if (objectivePanel) {
    objectivePanel.hidden = !gameState.guideOpen;
  }
  if (guideToggleBtn) {
    guideToggleBtn.setAttribute('aria-expanded', String(gameState.guideOpen));
    guideToggleBtn.classList.toggle('nav-chip-active', gameState.guideOpen);
  }
}

function syncGuideContent(chamber) {
  const diff = (chamber.difficulty || 'Easy').toUpperCase();
  const padded = String(chamber.id).padStart(2, '0');
  if (guideKicker) {
    guideKicker.textContent = `LEVEL ${padded} • DIFFICULTY: ${diff}`;
  }
  if (guideTitle) {
    guideTitle.textContent = chamber.name;
  }
  if (guideIntro) {
    guideIntro.textContent =
      chamber.introMessage ||
      chamber.objective ||
      'Match both clepsydra water vessels at their target levels while keeping the fragile crystal balanced.';
  }
  if (chamber.guidance) {
    if (guideStepDrip) guideStepDrip.textContent = chamber.guidance.dripAndSiphon;
    if (guideStepMatch) guideStepMatch.textContent = chamber.guidance.matching;
    if (guideStepCrystal) guideStepCrystal.textContent = chamber.guidance.crystal;
  }
  if (guideLiveHint) {
    guideLiveHint.textContent = gameState.lastContextualHint || 'Tip: Press F to Start Drip, G for Siphon, and Q / E to balance the crystal.';
  }
}

function syncContextualHintUI(hintMessage = '') {
  gameState.lastContextualHint = hintMessage || '';
  if (liveHintPill && liveHintText) {
    const shouldShow =
      Boolean(gameState.lastContextualHint) &&
      gameState.activeScreen === 'gameplay' &&
      !gameState.isPaused;
    liveHintPill.hidden = !shouldShow;
    if (shouldShow) {
      liveHintText.textContent = gameState.lastContextualHint;
    }
  }
  if (guideLiveHint && gameState.lastContextualHint) {
    guideLiveHint.textContent = gameState.lastContextualHint;
  }
}

/**
 * Reusable level loader/resetter that applies chamber water, gate, wind, crystal, and timer settings.
 */
function loadLevel(levelNumber, options = {}) {
  const chamber = CHAMBERS.find((c) => c.id === levelNumber) || CHAMBERS[0];
  gameState.level = chamber.id;
  gameState.levelName = chamber.name;
  gameState.levelTheme = chamber.theme || 'surface';
  const tLeftPct = Math.round((chamber.targetLeft ?? 0.5) * 100);
  const tRightPct = Math.round((chamber.targetRight ?? 0.5) * 100);
  gameState.objectiveText = chamber.shortObjective || `Match A ${tLeftPct}% & B ${tRightPct}% • Balance Crystal`;
  gameState.levelProgress = 0;
  gameState.levelDurationSeconds = Math.max(10, chamber.durationSeconds || 150);
  gameState.remainingSeconds = gameState.levelDurationSeconds;
  gameState.timerText = formatTimerSeconds(gameState.remainingSeconds);
  gameState.vessels.left = chamber.leftWater;
  gameState.vessels.right = chamber.rightWater;

  if (gameState.clepsydra) {
    gameState.clepsydra.configureForChamber(chamber);
  }

  if (gameState.balance) {
    gameState.balance.configureForChamber(chamber);
  }

  if (gameState.wind) {
    gameState.wind.configure(chamber.wind || { enabled: false });
  }

  if (gameState.collision) {
    gameState.collision.reset();
  }

  if (gameState.scoreManager) {
    if (options.resetScore) {
      gameState.scoreManager.resetTotal();
    } else {
      gameState.scoreManager.resetAttempt();
    }
    gameState.score = gameState.scoreManager.totalScore;
  } else if (options.resetScore) {
    gameState.score = 0;
  }

  if (gameState.stateManager) {
    gameState.stateManager.resetOutcome();
    if (options.enterPlaying) {
      gameState.stateManager.transitionTo(window.GameStateManager.GAME_STATES.PLAYING);
    }
  }

  // Update Level Select cards visual selection & lock state
  syncLevelSelectUI();

  if (hudElements.menuSelectedChamber) {
    const padded = String(chamber.id).padStart(2, '0');
    hudElements.menuSelectedChamber.textContent = `${padded} — ${chamber.name}`;
  }

  if (hudElements.chamberName) {
    const padded = String(chamber.id).padStart(2, '0');
    hudElements.chamberName.textContent = `Chamber ${padded}: ${chamber.name}`;
  }

  gameState.pulses = [];
  gameState.victoryParticles = [];
  gameState.isFailed = false;
  gameState.failureReason = '';
  gameState.lastCollision = null;
  gameState.lastMatchStatus = '';
  gameState.lastStabilityLevel = 'stable';
  lastStabilityUiKey = '';
  lastWindUiKey = '';
  gameState.lastWindPhase = gameState.wind ? gameState.wind.phase : 'calm';
  gameState.hasUsedDrip = false;
  gameState.idleDripSeconds = 0;
  syncContextualHintUI('');
  syncGuideContent(chamber);
  clearGameplayNotification();
  gameState.completionRevealTimer = -1;
  gameState.failRevealTimer = -1;
  gameState.pointerTilt = 0;

  if (options.resetIntro) {
    gameState.hasShownIntroForLevel = null;
  }

  showLevelCompleteModal(false);
  showFinalVictoryModal(false);
  showCrystalFailModal(false);

  if (options.unpause !== false) {
    setPaused(false);
  }

  syncHudDisplay();
  syncDripUI();
  syncSiphonUI();
  syncAuxValveUI();
  syncStabilityUI();
  syncWindUI();
  updateMusicThemeForContext();

  if (gameState.wind && chamber.stageMultipliers && chamber.stageMultipliers.length > 0) {
    gameState.wind.setStageMultiplier(chamber.stageMultipliers[0]);
  }

  if (options.banner) {
    gameState.interactionBanner = options.banner;
  }

  return chamber;
}

/**
 * Selects a chamber for preview and updates HUD / Menu labels.
 */
function selectChamber(levelNumber) {
  loadLevel(levelNumber, { unpause: false });
}

/**
 * Computes player progress (0..100%) through the active chamber from actual game state.
 */
function computeLevelProgress() {
  if (!gameState.clepsydra) {
    return 0;
  }
  const snap = gameState.clepsydra.getSnapshot();
  if (snap.isCompleted && snap.gate && snap.gate.openProgress >= 0.99) {
    return 100;
  }

  if (snap.hasThirdReservoir && snap.stages && snap.stages.length > 0) {
    const tol = snap.tolerance || 0.03;
    const totalStages = snap.stages.length;
    const doneStages = snap.stages.filter((s) => s.completed).length;
    const gateOpen = snap.gate ? snap.gate.openProgress : 0;
    if (doneStages >= totalStages) {
      return Math.min(100, Math.round((0.85 + gateOpen * 0.15) * 100));
    }

    let partial = 0;
    const activeStage = snap.stages[snap.currentStageIndex];
    if (activeStage && activeStage.id === 'crystal_trial') {
      const dur = Math.max(0.1, snap.crystalTrialDuration || activeStage.trialDuration || 4.0);
      partial = Math.max(0, Math.min(1, (snap.crystalTrialElapsed || 0) / dur));
    } else if (snap.currentStageIndex === 0) {
      const targetC = activeStage.targetC ?? 0.45;
      const diffC = Math.abs(snap.cRatio - targetC);
      const cPart = Math.max(0, Math.min(1, 1 - Math.max(0, diffC - tol) / 0.2));
      if (activeStage.targetA != null) {
        const diffA = Math.abs(snap.leftRatio - activeStage.targetA);
        const aPart = Math.max(0, Math.min(1, 1 - Math.max(0, diffA - tol) / 0.45));
        partial = cPart * 0.5 + aPart * 0.5;
      } else {
        partial = cPart;
      }
    } else if (snap.currentStageIndex === 1) {
      const targetA = activeStage.targetA ?? 0.55;
      const diffA = Math.abs(snap.leftRatio - targetA);
      partial = Math.max(0, Math.min(1, 1 - Math.max(0, diffA - tol) / 0.4));
    } else {
      const diffA = Math.abs(snap.leftRatio - snap.vesselA.targetLevel);
      partial = Math.max(0, Math.min(1, 1 - Math.max(0, diffA - tol) / 0.2));
    }
    return Math.max(0, Math.min(99, Math.round(((doneStages + partial * 0.9) / totalStages) * 85)));
  }

  const diffA = Math.abs(snap.leftRatio - snap.vesselA.targetLevel);
  const diffB = Math.abs(snap.rightRatio - snap.vesselB.targetLevel);
  const tol = snap.tolerance || 0.03;

  const scoreFor = (diff, initialGap) => {
    if (diff <= tol) return 1;
    const effectiveSpan = Math.max(0.05, initialGap - tol);
    return Math.max(0, 1 - (diff - tol) / effectiveSpan);
  };

  const cfg = gameState.clepsydra.lastChamberConfig || {};
  const initGapA = Math.abs((cfg.leftWater ?? 0.25) - snap.vesselA.targetLevel);
  const initGapB = Math.abs((cfg.rightWater ?? 0.25) - snap.vesselB.targetLevel);

  const ratioA = scoreFor(diffA, initGapA);
  const ratioB = scoreFor(diffB, initGapB);
  const gateOpen = snap.gate ? snap.gate.openProgress : 0;

  return Math.max(0, Math.min(100, Math.round((ratioA * 0.4 + ratioB * 0.4 + gateOpen * 0.2) * 100)));
}

/**
 * Displays a smooth animated gameplay notification banner on top of the canvas stage.
 */
function showGameplayNotification(message, tone = 'info', icon = '◈', duration = 2.6) {
  if (!message) return;

  gameState.activeNotification = {
    message,
    tone,
    icon,
    remaining: duration
  };
  gameState.notificationHistory.push({ message, tone, level: gameState.level });
  if (gameState.notificationHistory.length > 24) {
    gameState.notificationHistory.shift();
  }

  syncNotificationUI();
}

function clearGameplayNotification() {
  gameState.activeNotification = null;
  syncNotificationUI();
}

function syncNotificationUI() {
  if (!eventToast || !eventToastText) {
    return;
  }
  const active = gameState.activeNotification;
  const visible = Boolean(active && gameState.activeScreen === 'gameplay' && !gameState.isPaused);
  eventToast.hidden = !visible;
  eventToast.classList.remove('is-low', 'is-high', 'is-success', 'is-warning', 'is-danger');

  if (visible) {
    eventToastText.textContent = active.message;
    if (eventToastIcon) {
      eventToastIcon.textContent = active.icon || '◈';
    }
    if (active.tone && active.tone !== 'info') {
      eventToast.classList.add(`is-${active.tone}`);
    }
  }
}

/**
 * Synchronizes HUD display elements with current gameState values.
 */
function syncHudDisplay() {
  if (hudElements.level) {
    const lvl = String(gameState.level).padStart(2, '0');
    const max = String(gameState.maxLevels).padStart(2, '0');
    hudElements.level.textContent = `${lvl} / ${max}`;
  }

  if (hudElements.levelName) {
    hudElements.levelName.textContent = gameState.levelName;
  }

  if (hudElements.objectiveText) {
    const cSnap = gameState.clepsydra ? gameState.clepsydra.getSnapshot() : null;
    if (cSnap && cSnap.hasThirdReservoir && cSnap.stages) {
      const activeStage = cSnap.stages[cSnap.currentStageIndex] || cSnap.stages[cSnap.stages.length - 1];
      if (cSnap.isGateUnlocked) {
        hudElements.objectiveText.textContent = 'All 3 Stages Done — Gate Unlocked!';
      } else if (activeStage.id === 'crystal_trial') {
        const remTrial = Math.max(0, (cSnap.crystalTrialDuration || 4.0) - (cSnap.crystalTrialElapsed || 0));
        hudElements.objectiveText.textContent = `Stage 2/3: Hold Crystal Steady (${remTrial.toFixed(1)}s)`;
      } else {
        hudElements.objectiveText.textContent = `Stage ${cSnap.currentStageIndex + 1}/${cSnap.stages.length}: ${activeStage.shortLabel}`;
      }
    } else {
      hudElements.objectiveText.textContent = gameState.objectiveText;
    }
  }

  gameState.levelProgress = computeLevelProgress();
  if (hudElements.progressPct) {
    hudElements.progressPct.textContent = `${gameState.levelProgress}%`;
    hudElements.progressPct.classList.toggle('is-matched', gameState.levelProgress >= 100);
  }
  if (hudElements.progressFill) {
    hudElements.progressFill.style.width = `${gameState.levelProgress}%`;
  }
  if (hudElements.progressTrack) {
    hudElements.progressTrack.setAttribute('aria-valuenow', String(gameState.levelProgress));
  }

  if (hudElements.score) {
    hudElements.score.textContent = String(gameState.score).padStart(4, '0');
  }

  if (hudElements.levelScoreHint) {
    const lvlScore = gameState.scoreManager ? gameState.scoreManager.currentLevelScore : 0;
    hudElements.levelScoreHint.textContent = `Chamber: +${lvlScore} pts`;
  }

  if (hudElements.timer) {
    hudElements.timer.textContent = gameState.timerText;
  }

  const lowTime = gameState.remainingSeconds <= 30 && gameState.remainingSeconds > 0 && !gameState.isFailed;
  if (hudElements.timerCard) {
    hudElements.timerCard.classList.toggle('is-low-time', lowTime);
  }
  if (hudElements.timerStatus) {
    hudElements.timerStatus.textContent = gameState.isPaused
      ? 'Timer Paused'
      : lowTime
        ? 'Hurry — Low Sands!'
        : 'Chamber Sands';
  }

  const snapshot = gameState.clepsydra ? gameState.clepsydra.getSnapshot() : null;
  const leftPct = snapshot ? snapshot.leftPercent : Math.round(gameState.vessels.left * 100);
  const rightPct = snapshot ? snapshot.rightPercent : Math.round(gameState.vessels.right * 100);
  const targetLeftPct = snapshot ? snapshot.targetLeftPercent : 50;
  const targetRightPct = snapshot ? snapshot.targetRightPercent : 50;

  if (hudElements.waterLeftFill && hudElements.waterLeftValue) {
    hudElements.waterLeftFill.style.width = `${leftPct}%`;
    hudElements.waterLeftValue.textContent = `${leftPct}%`;
    if (hudElements.waterLeftTrack) {
      hudElements.waterLeftTrack.setAttribute('aria-valuenow', String(leftPct));
    }
    if (hudElements.waterLeftTarget) {
      hudElements.waterLeftTarget.textContent = `(Target ${targetLeftPct}%)`;
    }
    if (hudElements.waterLeftMarker) {
      hudElements.waterLeftMarker.style.left = `${targetLeftPct}%`;
    }
  }

  if (hudElements.waterRightFill && hudElements.waterRightValue) {
    hudElements.waterRightFill.style.width = `${rightPct}%`;
    hudElements.waterRightValue.textContent = `${rightPct}%`;
    if (hudElements.waterRightTrack) {
      hudElements.waterRightTrack.setAttribute('aria-valuenow', String(rightPct));
    }
    if (hudElements.waterRightTarget) {
      hudElements.waterRightTarget.textContent = `(Target ${targetRightPct}%)`;
    }
    if (hudElements.waterRightMarker) {
      hudElements.waterRightMarker.style.left = `${targetRightPct}%`;
    }
  }

  if (hudElements.waterGauges) {
    hudElements.waterGauges.classList.toggle('has-three', Boolean(snapshot && snapshot.hasThirdReservoir));
  }

  if (hudElements.waterCGroup) {
    const hasThird = Boolean(snapshot && snapshot.hasThirdReservoir);
    hudElements.waterCGroup.hidden = !hasThird;
    if (hasThird) {
      const cPct = snapshot.cPercent;
      const tCPct = snapshot.targetCPercent;
      if (hudElements.waterCFill && hudElements.waterCValue) {
        hudElements.waterCFill.style.width = `${cPct}%`;
        hudElements.waterCValue.textContent = `${cPct}%`;
      }
      if (hudElements.waterCTrack) {
        hudElements.waterCTrack.setAttribute('aria-valuenow', String(cPct));
      }
      if (hudElements.waterCTarget) {
        hudElements.waterCTarget.textContent = `(T ${tCPct}%)`;
      }
      if (hudElements.waterCMarker) {
        hudElements.waterCMarker.style.left = `${tCPct}%`;
      }
    }
  }

  if (hudElements.matchStatus && snapshot && snapshot.match) {
    const match = snapshot.match;
    hudElements.matchStatus.textContent = match.message;
    hudElements.matchStatus.classList.remove('is-low', 'is-high', 'is-matched');
    if (match.status === 'matched' || match.status === 'unlocked') {
      hudElements.matchStatus.classList.add('is-matched');
    } else if (match.status === 'too_high') {
      hudElements.matchStatus.classList.add('is-high');
    } else {
      hudElements.matchStatus.classList.add('is-low');
    }
  }
}

/**
 * Updates header Drip button and status pill to reflect active/stopped state.
 */
function syncDripUI() {
  const active = Boolean(gameState.clepsydra && gameState.clepsydra.dripper.isActive);

  if (dripToggleBtn) {
    dripToggleBtn.textContent = active ? '⏹ Stop Drip' : '💧 Start Drip';
    dripToggleBtn.setAttribute('aria-pressed', String(active));
    dripToggleBtn.classList.toggle('nav-chip-active', active);
  }

  if (dripStatusPill) {
    dripStatusPill.classList.toggle('is-active', active);
    dripStatusPill.innerHTML = `<span class="pulse-dot" aria-hidden="true"></span>${active ? 'Drip: Active' : 'Drip: Stopped'}`;
  }
}

/**
 * Updates header Siphon Valve button to reflect open/closed state.
 */
function syncSiphonUI() {
  const open = Boolean(gameState.clepsydra && gameState.clepsydra.siphon.isOpen);

  if (siphonToggleBtn) {
    siphonToggleBtn.textContent = open ? '🔀 Siphon: Open' : '🔒 Siphon: Closed';
    siphonToggleBtn.setAttribute('aria-pressed', String(open));
    siphonToggleBtn.classList.toggle('nav-chip-active', open);
  }
}

/**
 * Updates header Auxiliary Cistern Valve C button for Level 3 multi-reservoir chambers.
 */
function syncAuxValveUI() {
  if (!auxValveToggleBtn) return;
  const hasThird = Boolean(gameState.clepsydra && gameState.clepsydra.hasThirdReservoir);
  auxValveToggleBtn.hidden = !hasThird;
  if (!hasThird) return;

  const isOpen = Boolean(gameState.clepsydra.auxConduit && gameState.clepsydra.auxConduit.isOpen);
  const isSealed = Boolean(gameState.clepsydra.auxSealed);
  auxValveToggleBtn.textContent = isSealed
    ? '🔒 Valve C: Sealed'
    : isOpen
      ? '⚗ Valve C: Open'
      : '⚗ Valve C: Closed';
  auxValveToggleBtn.setAttribute('aria-pressed', String(isOpen && !isSealed));
  auxValveToggleBtn.classList.toggle('nav-chip-active', isOpen && !isSealed);
}

/**
 * Updates HUD Crystal Stability meter and beam angle readout in real time.
 */
function syncStabilityUI() {
  if (!gameState.balance) {
    return;
  }

  const snap = gameState.balance.getSnapshot();
  const stability = snap.stability;
  const pct = stability.stabilityPercent;
  const nextKey = `${snap.angleDegrees.toFixed(1)}|${pct}|${stability.level}|${snap.hasFallen}`;
  if (nextKey === lastStabilityUiKey) {
    return;
  }
  lastStabilityUiKey = nextKey;

  if (hudElements.beamAngle) {
    const sign = snap.angleDegrees > 0 ? '+' : '';
    hudElements.beamAngle.textContent = `Tilt: ${sign}${snap.angleDegrees.toFixed(1)}°`;
  }

  if (hudElements.stabilityValue) {
    hudElements.stabilityValue.textContent = `${pct}%`;
  }

  if (hudElements.stabilityTrack) {
    hudElements.stabilityTrack.setAttribute('aria-valuenow', String(pct));
  }

  if (hudElements.stabilityFill) {
    hudElements.stabilityFill.style.width = `${pct}%`;
    hudElements.stabilityFill.classList.remove('is-stable', 'is-warning', 'is-critical');
    hudElements.stabilityFill.classList.add(`is-${stability.level}`);
  }

  if (hudElements.stabilityState) {
    hudElements.stabilityState.textContent = snap.hasFallen ? 'SHATTERED' : stability.label;
    hudElements.stabilityState.classList.remove('is-matched', 'is-low', 'is-high');
    if (stability.level === 'stable') {
      hudElements.stabilityState.classList.add('is-matched');
    } else if (stability.level === 'warning') {
      hudElements.stabilityState.classList.add('is-low');
    } else {
      hudElements.stabilityState.classList.add('is-high');
    }
  }

  if (hudElements.stabilityCard) {
    hudElements.stabilityCard.classList.toggle('is-warning', stability.level === 'warning' && !snap.hasFallen);
    hudElements.stabilityCard.classList.toggle('is-critical', stability.level === 'critical' || snap.hasFallen);
  }
}

/**
 * Updates HUD Desert Wind indicator, gust status badge, and warning toast.
 */
function syncWindUI() {
  const snap = gameState.wind
    ? gameState.wind.getSnapshot()
    : {
        enabled: false,
        phase: 'calm',
        directionLabel: 'Calm Air',
        strengthPercent: 0,
        warningMessage: ''
      };

  const pct = snap.strengthPercent || 0;
  const isLocked = Boolean(gameState.clepsydra && gameState.clepsydra.gate.isUnlocked);
  const nextWindKey = `${gameState.level}|${snap.enabled}|${snap.directionLabel}|${pct}|${snap.phase}|${snap.warningMessage}|${gameState.activeScreen}|${gameState.isPaused}|${gameState.isFailed}|${isLocked}`;
  if (nextWindKey === lastWindUiKey) {
    return;
  }
  lastWindUiKey = nextWindKey;

  if (hudElements.windDirection) {
    hudElements.windDirection.textContent = snap.directionLabel;
  }

  if (hudElements.windStrength) {
    hudElements.windStrength.textContent = `${pct}%`;
  }

  if (hudElements.windTrack) {
    hudElements.windTrack.setAttribute('aria-valuenow', String(pct));
  }

  if (hudElements.windFill) {
    hudElements.windFill.style.width = `${pct}%`;
    hudElements.windFill.classList.toggle('is-warning', snap.phase === 'warning');
    hudElements.windFill.classList.toggle('is-gust', snap.phase === 'gust');
  }

  if (hudElements.windCard) {
    hudElements.windCard.classList.toggle('is-inactive', !snap.enabled);
    hudElements.windCard.classList.toggle('is-warning', snap.phase === 'warning');
    hudElements.windCard.classList.toggle('is-gust', snap.phase === 'gust');
  }

  if (hudElements.windSubstate) {
    hudElements.windSubstate.textContent = !snap.enabled
      ? `Inactive in Chamber ${String(gameState.level).padStart(2, '0')}`
      : snap.phase === 'gust'
        ? 'Active Strong Gust!'
        : snap.phase === 'warning'
          ? 'Strong Gust Approaching'
          : 'Active Desert Breeze';
  }

  if (hudElements.windBadge) {
    hudElements.windBadge.classList.remove('is-matched', 'is-low', 'is-high');
    if (!snap.enabled || snap.phase === 'calm') {
      hudElements.windBadge.textContent = 'CALM';
      hudElements.windBadge.classList.add('is-matched');
    } else if (snap.phase === 'breeze') {
      hudElements.windBadge.textContent = 'BREEZE';
      hudElements.windBadge.classList.add('is-matched');
    } else if (snap.phase === 'warning') {
      hudElements.windBadge.textContent = 'GUST SOON';
      hudElements.windBadge.classList.add('is-low');
    } else {
      hudElements.windBadge.textContent = 'STRONG GUST';
      hudElements.windBadge.classList.add('is-high');
    }
  }

  if (windWarningToast && windWarningText) {
    const isLocked = Boolean(gameState.clepsydra && gameState.clepsydra.gate.isUnlocked);
    const shouldWarn =
      gameState.activeScreen === 'gameplay' &&
      snap.enabled &&
      !gameState.isPaused &&
      !gameState.isFailed &&
      !isLocked &&
      (snap.phase === 'warning' || snap.phase === 'gust') &&
      Boolean(snap.warningMessage);

    windWarningToast.hidden = !shouldWarn;
    windWarningToast.classList.toggle('is-gust', snap.phase === 'gust');
    if (shouldWarn) {
      windWarningText.textContent = snap.warningMessage;
    }
  }
}

/**
 * Shows or hides the Game Over failure overlay (Crystal Shattered or Time Expired).
 */
function showCrystalFailModal(visible) {
  if (!crystalFailOverlay) {
    return;
  }

  if (visible) {
    const isTimeout = gameState.failureReason === 'time_expired';
    if (failKicker) {
      failKicker.textContent = isTimeout ? 'SANDS DEPLETED' : 'BALANCE LOST';
    }
    if (failTitle) {
      failTitle.textContent = isTimeout ? 'TIME EXPIRED!' : 'CRYSTAL SHATTERED!';
    }
    if (failSummary) {
      failSummary.textContent = isTimeout
        ? 'The clepsydra hourglass ran dry before the Ancient Gate unlocked. Restart the chamber to try again.'
        : 'The fragile crystal slid off the tilting beam. Restart the chamber and counter-balance with Q / E.';
    }
    if (gameState.stateManager) {
      gameState.stateManager.transitionTo(window.GameStateManager.GAME_STATES.GAME_OVER);
    }
  }

  crystalFailOverlay.hidden = !visible;
  if (visible && failRestartBtn) {
    failRestartBtn.focus({ preventScroll: true });
  }
}

/**
 * Shows or hides the Grand Victory modal upon completing Level 5 (Final Obelisk).
 */
function showFinalVictoryModal(visible, breakdown = null) {
  if (!finalVictoryOverlay) {
    return;
  }

  finalVictoryOverlay.hidden = !visible;
  if (!visible) {
    return;
  }

  if (gameState.stateManager) {
    gameState.stateManager.transitionTo(window.GameStateManager.GAME_STATES.LEVEL_COMPLETED);
  }

  const snap = gameState.clepsydra ? gameState.clepsydra.getSnapshot() : null;
  if (victorySummary && snap) {
    const cSuffix = snap.hasThirdReservoir ? ` • Cistern C: ${snap.cPercent}% (Target ${snap.targetCPercent}%)` : '';
    victorySummary.textContent =
      `You have mastered all five chambers of the ancient temple! Vessel A: ${snap.leftPercent}% (${snap.targetLeftPercent}%) • Vessel B: ${snap.rightPercent}% (${snap.targetRightPercent}%)${cSuffix}.`;
  }

  if (victoryTimeInfo) {
    const elapsedSec = Math.max(0, Math.round(gameState.levelDurationSeconds - gameState.remainingSeconds));
    victoryTimeInfo.textContent =
      `Final Obelisk Time: ${formatTimerSeconds(elapsedSec)} • Remaining: ${formatTimerSeconds(gameState.remainingSeconds)}`;
  }

  if (victoryLevelScore && breakdown) {
    victoryLevelScore.textContent = `+${breakdown.levelTotal} pts`;
  }
  if (victoryTotalScore) {
    const totalPts = breakdown ? breakdown.totalScore : gameState.score;
    victoryTotalScore.textContent = `${totalPts} pts`;
  }

  for (let i = 1; i <= gameState.maxLevels; i++) {
    const chip = document.getElementById(`victory-lvl-${i}`);
    if (chip) {
      const done = isLevelCompleted(i) || i === 5;
      chip.classList.toggle('is-incomplete', !done);
    }
  }

  if (window.TempleAudio && typeof window.TempleAudio.playVictoryFanfare === 'function') {
    window.TempleAudio.playVictoryFanfare();
  }
  spawnVictoryBurst(580, 310, 32);

  if (victoryReplayBtn) {
    victoryReplayBtn.focus({ preventScroll: true });
  }
}

/**
 * Shows or hides the Level Completed overlay after the Ancient Gate unlocks.
 */
function showLevelCompleteModal(visible) {
  if (!levelCompleteOverlay) {
    return;
  }

  if (visible && gameState.stateManager) {
    gameState.stateManager.transitionTo(window.GameStateManager.GAME_STATES.LEVEL_COMPLETED);
  }

  if (visible && gameState.clepsydra) {
    let breakdown = {
      objectivePoints: 100,
      balanceBonus: 0,
      timeBonus: 0,
      levelTotal: 100,
      totalScore: gameState.score
    };

    if (gameState.scoreManager) {
      breakdown = gameState.scoreManager.finalizeLevelCompletion({
        remainingSeconds: gameState.remainingSeconds,
        hasFallen: gameState.isFailed
      });
      gameState.score = breakdown.totalScore;
      syncHudDisplay();
    }

    gameState.bestTotalScore = Math.max(gameState.bestTotalScore, breakdown.totalScore);
    markLevelCompleted(gameState.level, breakdown.levelTotal);

    if (gameState.level >= gameState.maxLevels && finalVictoryOverlay) {
      levelCompleteOverlay.hidden = true;
      showGameplayNotification('All 5 chambers mastered — Final Obelisk Awakened!', 'success', '☀', 4.0);
      showFinalVictoryModal(true, breakdown);
      return;
    }

    levelCompleteOverlay.hidden = false;

    if (completeScoreObjective) {
      completeScoreObjective.textContent = `+${breakdown.objectivePoints}`;
    }
    if (completeScoreBalance) {
      completeScoreBalance.textContent = `+${breakdown.balanceBonus}`;
    }
    if (completeScoreTime) {
      completeScoreTime.textContent = `+${breakdown.timeBonus}`;
    }
    if (completeScoreTotal) {
      completeScoreTotal.textContent = `+${breakdown.levelTotal} (Total ${breakdown.totalScore})`;
    }

    showGameplayNotification('Level completed!', 'success', '✦', 3.5);
    spawnVictoryBurst(1045, 360, 18);
    if (window.TempleAudio && typeof window.TempleAudio.playLevelComplete === 'function') {
      window.TempleAudio.playLevelComplete();
    }

    const snap = gameState.clepsydra.getSnapshot();
    if (completeSummary) {
      completeSummary.textContent =
        `Levels matched! Vessel A: ${snap.leftPercent}% (Target ${snap.targetLeftPercent}%) • Vessel B: ${snap.rightPercent}% (Target ${snap.targetRightPercent}%).`;
    }
    if (completeTimeInfo) {
      const elapsedSec = Math.max(0, Math.round(gameState.levelDurationSeconds - gameState.remainingSeconds));
      completeTimeInfo.textContent =
        `Time Taken: ${formatTimerSeconds(elapsedSec)} • Time Remaining: ${formatTimerSeconds(gameState.remainingSeconds)}`;
    }
    if (nextChamberBtn) {
      const btnText = nextChamberBtn.querySelector('.btn-text');
      const nextLabel = gameState.level < gameState.maxLevels ? 'NEXT LEVEL' : 'PLAY CHAMBER 01';
      if (btnText) btnText.textContent = nextLabel;
      nextChamberBtn.focus({ preventScroll: true });
    }
  } else {
    levelCompleteOverlay.hidden = true;
  }
}

/**
 * Triggers the level-completed outcome once and prevents simultaneous game-over triggers.
 */
function triggerLevelWin() {
  if (gameState.isFailed) {
    return false;
  }
  if (gameState.stateManager && !gameState.stateManager.lockOutcome('won')) {
    return false;
  }

  // Unlock next chamber upon completion (1 -> 2 -> 3 -> 4 -> 5)
  if (gameState.level < gameState.maxLevels) {
    unlockChamber(gameState.level + 1);
  }

  if (gameState.scoreManager) {
    gameState.scoreManager.awardObjectiveUnlock();
    gameState.score = gameState.scoreManager.totalScore;
  } else {
    gameState.score += 100;
  }

  if (gameState.clepsydra) {
    gameState.clepsydra.setDripActive(false);
  }
  syncHudDisplay();
  syncDripUI();
  syncSiphonUI();
  syncAuxValveUI();
  syncWindUI();
  gameState.interactionBanner = 'Levels matched! Ancient gate unlocked!';
  showGameplayNotification('Gate unlocked! Ancient temple seal opening', 'success', '⛩', 2.4);
  gameState.pulses.push({
    x: 1045,
    y: 382,
    age: 0,
    duration: 0.9,
    maxRadius: 110
  });
  spawnVictoryBurst(1045, 390, 24);
  gameState.completionRevealTimer = 1.15;
  if (window.TempleAudio) {
    if (typeof window.TempleAudio.playGateUnlock === 'function') {
      window.TempleAudio.playGateUnlock();
    } else {
      window.TempleAudio.playChime('confirm');
    }
  }
  return true;
}

/**
 * Triggers the game-over outcome once and prevents simultaneous win triggers.
 */
function triggerGameOver(reason = 'crystal_fell') {
  if (gameState.stateManager && !gameState.stateManager.lockOutcome('lost', reason)) {
    return false;
  }
  if (gameState.isFailed) {
    return false;
  }

  gameState.isFailed = true;
  gameState.failureReason = reason;
  gameState.completionRevealTimer = -1;

  if (gameState.clepsydra) {
    gameState.clepsydra.setDripActive(false);
    gameState.clepsydra.setSiphonOpen(false);
    if (gameState.clepsydra.hasThirdReservoir && typeof gameState.clepsydra.setAuxOpen === 'function') {
      gameState.clepsydra.setAuxOpen(false);
    }
    syncDripUI();
    syncSiphonUI();
    syncAuxValveUI();
  }
  syncStabilityUI();
  syncWindUI();
  updateMusicThemeForContext();

  if (reason === 'time_expired') {
    gameState.interactionBanner = 'Time Expired! Sanctuary sands ran out — Restart chamber to try again';
    gameState.failRevealTimer = -1;
    showCrystalFailModal(true);
  } else {
    gameState.interactionBanner = 'Balance Lost! Crystal shattered — Restart chamber to try again';
    gameState.failRevealTimer = 0.65;
  }

  if (window.TempleAudio) {
    window.TempleAudio.playChime('shatter');
  }
  return true;
}

/**
 * Starts or stops the water-drip mechanism cleanly.
 */
function toggleWaterDrip() {
  if (!gameState.clepsydra || gameState.clepsydra.gate.isUnlocked || gameState.isFailed) {
    return;
  }

  gameState.hasUsedDrip = true;
  gameState.idleDripSeconds = 0;
  if (gameState.guideOpen) {
    setGuideVisible(false);
  }
  syncContextualHintUI('');

  const isNowActive = gameState.clepsydra.toggleDrip();
  syncDripUI();

  gameState.interactionBanner = isNowActive
    ? 'Drip Mechanism Active — Water droplets entering Vessel A'
    : 'Drip Mechanism Stopped — Water levels held steady';

  if (window.TempleAudio) {
    window.TempleAudio.playChime(isNowActive ? 'confirm' : 'back');
  }
}

/**
 * Opens or closes the Siphon Valve connecting Vessel A and Vessel B.
 */
function toggleSiphonValve() {
  if (!gameState.clepsydra || gameState.clepsydra.gate.isUnlocked || gameState.isFailed) {
    return;
  }

  if (gameState.guideOpen) {
    setGuideVisible(false);
  }

  if (
    gameState.clepsydra.hasThirdReservoir &&
    !gameState.clepsydra.auxSealed
  ) {
    gameState.interactionBanner = 'Open Valve C (T or click Cistern C) to equalize & seal C before opening Main Siphon';
    showGameplayNotification('Equalize & seal Cistern C (Valve C: T) before opening Main Siphon', 'warning', '⚗', 2.4);
    if (window.TempleAudio) window.TempleAudio.playChime('back');
    return;
  }

  const isNowOpen = gameState.clepsydra.toggleSiphon();
  syncSiphonUI();

  gameState.interactionBanner = isNowOpen
    ? 'Siphon Valve Open — Vessel A & Vessel B equalize automatically'
    : 'Siphon Valve Closed — Vessels isolated for independent filling';

  if (window.TempleAudio) {
    window.TempleAudio.playChime('select');
  }
}

/**
 * Opens or closes the Auxiliary Cistern Valve connecting Cistern C and Vessel B.
 */
function toggleAuxValve() {
  if (!gameState.clepsydra || !gameState.clepsydra.hasThirdReservoir || gameState.clepsydra.gate.isUnlocked || gameState.isFailed) {
    return;
  }
  if (gameState.clepsydra.auxSealed) {
    const cTargetPct = Math.round(((gameState.clepsydra.vesselC && gameState.clepsydra.vesselC.targetLevel) || 0.45) * 100);
    gameState.interactionBanner = `Cistern C sealed at ${cTargetPct}% — Proceed to Vessel A & B`;
    if (window.TempleAudio) window.TempleAudio.playChime('select');
    return;
  }

  if (gameState.guideOpen) {
    setGuideVisible(false);
  }

  const isNowOpen = gameState.clepsydra.toggleAuxValve();
  syncAuxValveUI();

  gameState.interactionBanner = isNowOpen
    ? 'Auxiliary Valve C Open — Cistern C equalizing into Vessel B'
    : 'Auxiliary Valve C Closed — Cistern flow paused';

  if (window.TempleAudio) {
    window.TempleAudio.playChime('select');
  }
}

/**
 * Advances to the next chamber (or wraps back to Chamber 01 after Chamber 05).
 */
function goToNextChamber() {
  const nextLevel = gameState.level < gameState.maxLevels ? gameState.level + 1 : 1;
  loadLevel(nextLevel, { enterPlaying: true });
  maybeShowLevelIntro(nextLevel);
  if (canvas) {
    canvas.focus({ preventScroll: true });
  }
  if (window.TempleAudio) {
    window.TempleAudio.playChime('confirm');
  }
}

function maybeShowLevelIntro(levelNumber) {
  if (
    levelNumber >= 1 &&
    levelNumber <= gameState.maxLevels &&
    gameState.hasShownIntroForLevel !== levelNumber &&
    !gameState.isPaused &&
    (!gameState.stateManager || !gameState.stateManager.isOutcomeLocked())
  ) {
    gameState.hasShownIntroForLevel = levelNumber;
    setGuideVisible(true);
  }
}

/**
 * Starts a fresh full 5-chamber run from Chamber 01, resetting campaign score.
 */
function replayEntireGame() {
  loadLevel(1, {
    enterPlaying: true,
    resetScore: true,
    resetIntro: true,
    banner: 'New Expedition Started — Awakening (Chamber 01)'
  });
  showScreen('gameplay');
  if (window.TempleAudio) {
    window.TempleAudio.playChime('confirm');
  }
}

/**
 * Resets the current chamber's water levels, droplets, gate, wind, crystal, and timer.
 */
function restartChamber() {
  loadLevel(gameState.level, {
    enterPlaying: gameState.activeScreen === 'gameplay',
    banner: 'Chamber Restarted — Match Vessel A & B to unlock the Ancient Gate'
  });

  if (window.TempleAudio) {
    window.TempleAudio.playChime('back');
  }
}

const EXTRA_CISTERN_C_OBJECT = {
  id: 'reservoir-c',
  name: 'Cistern C',
  hint: 'Click or press T to open Auxiliary Conduit (C ↔ B)',
  x: 364,
  y: 332,
  w: 76,
  h: 190,
  centerX: 402,
  centerY: 425
};

function getActiveInteractiveObjects() {
  const base = window.TempleRenderer ? window.TempleRenderer.INTERACTIVE_OBJECTS : [];
  if (gameState.clepsydra && gameState.clepsydra.hasThirdReservoir) {
    return [...base, EXTRA_CISTERN_C_OBJECT];
  }
  return base;
}

/**
 * Looks up an interactive chamber element by its ID.
 */
function getObjectById(objectId) {
  const list = getActiveInteractiveObjects();
  return list.find((item) => item.id === objectId) || null;
}

/**
 * Updates the interaction prompt banner on the Canvas.
 */
function updateInteractionBanner(obj, actionVerb) {
  if (!obj) {
    return;
  }
  gameState.interactionBanner = `${actionVerb}: ${obj.name} — ${obj.hint}`;
}

/**
 * Moves keyboard selection left (-1) or right (+1) across chamber elements.
 */
function stepObjectSelection(direction) {
  const list = getActiveInteractiveObjects();
  if (list.length === 0) {
    return;
  }

  const currentIdx = list.findIndex((item) => item.id === gameState.selectedObjectId);
  const startIdx = currentIdx === -1 ? 0 : currentIdx;
  const nextIdx = (startIdx + direction + list.length) % list.length;
  const nextObj = list[nextIdx];

  gameState.selectedObjectId = nextObj.id;
  updateInteractionBanner(nextObj, 'Selected');
  if (window.TempleAudio) {
    window.TempleAudio.playChime('select');
  }
}

/**
 * Triggers visual activation feedback on an interactive chamber element.
 */
function activateChamberObject(objectId, pulseX, pulseY) {
  const obj = getObjectById(objectId) || getObjectById(gameState.selectedObjectId);
  if (!obj) {
    return;
  }

  gameState.selectedObjectId = obj.id;
  gameState.pulses.push({
    x: typeof pulseX === 'number' ? pulseX : obj.centerX,
    y: typeof pulseY === 'number' ? pulseY : obj.centerY,
    age: 0,
    duration: 0.65,
    maxRadius: 72
  });

  if (obj.id === 'drip-spout' || obj.id === 'vessel-left') {
    toggleWaterDrip();
    return;
  }

  if (obj.id === 'siphon-valve') {
    toggleSiphonValve();
    return;
  }

  if (obj.id === 'reservoir-c') {
    toggleAuxValve();
    return;
  }

  if (obj.id === 'tilting-beam' && gameState.balance) {
    const clickX = typeof pulseX === 'number' ? pulseX : obj.centerX;
    const offset = clickX - gameState.balance.beam.pivotX;
    if (Math.abs(offset) > 18) {
      gameState.balance.nudgeTilt(offset > 0 ? 0.07 : -0.07);
    } else {
      gameState.balance.setTilt(0);
    }
    const bSnap = gameState.balance.getSnapshot();
    gameState.interactionBanner = `Tilting Beam: ${bSnap.angleDegrees.toFixed(1)}° • Crystal ${bSnap.stability.label}`;
    if (window.TempleAudio) window.TempleAudio.playChime('select');
    return;
  }

  if (obj.id === 'ancient-gate' && gameState.clepsydra) {
    const objects = window.TempleRenderer ? window.TempleRenderer.INTERACTIVE_OBJECTS : [];
    const gateInfo = gameState.collision
      ? gameState.collision.checkGateInteraction(gameState.clepsydra.gate, objects)
      : {
          isUnlocked: gameState.clepsydra.gate.isUnlocked,
          isPassable: gameState.clepsydra.gate.isUnlocked && gameState.clepsydra.gate.openProgress >= 0.85
        };

    if (gateInfo.isUnlocked) {
      gameState.interactionBanner = gateInfo.isPassable
        ? 'Ancient Gate Open — Chamber equilibrium complete!'
        : 'Ancient Gate Unlocking — Passage seals opening...';
      if (window.TempleAudio) window.TempleAudio.playChime('confirm');
    } else {
      gameState.interactionBanner = 'Ancient Gate Locked — Match Vessel A & B target water levels first';
      if (window.TempleAudio) window.TempleAudio.playChime('select');
    }
    return;
  }

  updateInteractionBanner(obj, 'Activated');
  if (window.TempleAudio) {
    window.TempleAudio.playChime('confirm');
  }
}

/**
 * Pauses or resumes the gameplay stage cleanly and resets held keys.
 */
function setPaused(paused) {
  const nextPaused = Boolean(paused);
  if (
    nextPaused &&
    gameState.stateManager &&
    (gameState.stateManager.getState() === window.GameStateManager.GAME_STATES.LEVEL_COMPLETED ||
      gameState.stateManager.getState() === window.GameStateManager.GAME_STATES.GAME_OVER)
  ) {
    return;
  }

  gameState.isPaused = nextPaused;

  if (gameState.stateManager && gameState.activeScreen === 'gameplay') {
    const STATES = window.GameStateManager.GAME_STATES;
    if (gameState.isPaused) {
      gameState.stateManager.transitionTo(STATES.PAUSED);
    } else if (gameState.stateManager.getState() === STATES.PAUSED) {
      gameState.stateManager.transitionTo(STATES.PLAYING);
    }
  }

  if (pauseOverlay) {
    pauseOverlay.hidden = !gameState.isPaused;
  }

  if (pauseBtn) {
    pauseBtn.textContent = gameState.isPaused ? '▶ Resume' : '⏸ Pause';
    pauseBtn.setAttribute('aria-label', gameState.isPaused ? 'Resume Game' : 'Pause Game');
  }

  if (gameController) {
    gameController.resetInputs();
  }

  if (window.TempleAudio && typeof window.TempleAudio.setPaused === 'function') {
    window.TempleAudio.setPaused(gameState.isPaused);
  }

  syncHudDisplay();
  syncWindUI();
  syncNotificationUI();
  syncContextualHintUI(gameState.lastContextualHint);

  if (gameState.isPaused && resumeBtn) {
    resumeBtn.focus({ preventScroll: true });
  } else if (!gameState.isPaused && gameState.activeScreen === 'gameplay' && canvas) {
    canvas.focus({ preventScroll: true });
  }
}

/**
 * Transitions smoothly between named UI screens and updates GameStateManager.
 */
function showScreen(targetKey) {
  if (!screens[targetKey]) {
    return;
  }

  // Remember return screen when entering Settings or How to Play from Gameplay/Pause
  if (
    (targetKey === 'settings' || targetKey === 'howto') &&
    gameState.activeScreen !== 'settings' &&
    gameState.activeScreen !== 'howto'
  ) {
    gameState.subscreenReturnTarget = gameState.activeScreen;
  }

  if (targetKey !== 'gameplay' && gameController) {
    gameController.resetInputs();
  }

  if (targetKey === 'menu') {
    if (gameState.clepsydra) {
      gameState.clepsydra.setDripActive(false);
      syncDripUI();
    }
    if (windWarningToast) {
      windWarningToast.hidden = true;
    }
    gameState.isFailed = false;
    gameState.failureReason = '';
    gameState.completionRevealTimer = -1;
    gameState.failRevealTimer = -1;
    gameState.pointerTilt = 0;
    if (gameState.stateManager) {
      gameState.stateManager.resetOutcome();
    }
    showLevelCompleteModal(false);
    showFinalVictoryModal(false);
    showCrystalFailModal(false);
    setPaused(false);
  }

  gameState.activeScreen = targetKey;

  if (gameState.stateManager) {
    const STATES = window.GameStateManager.GAME_STATES;
    if (targetKey === 'menu') {
      gameState.stateManager.transitionTo(STATES.MAIN_MENU);
    } else if (targetKey === 'levels') {
      gameState.stateManager.transitionTo(STATES.LEVEL_SELECT);
    } else if (targetKey === 'howto') {
      gameState.stateManager.transitionTo(STATES.HOW_TO_PLAY);
    } else if (targetKey === 'settings') {
      gameState.stateManager.transitionTo(STATES.SETTINGS);
    } else if (targetKey === 'gameplay') {
      if (gameState.isPaused) {
        gameState.stateManager.transitionTo(STATES.PAUSED);
      } else if (
        (levelCompleteOverlay && !levelCompleteOverlay.hidden) ||
        (finalVictoryOverlay && !finalVictoryOverlay.hidden)
      ) {
        gameState.stateManager.transitionTo(STATES.LEVEL_COMPLETED);
      } else if (crystalFailOverlay && !crystalFailOverlay.hidden) {
        gameState.stateManager.transitionTo(STATES.GAME_OVER);
      } else {
        gameState.stateManager.transitionTo(STATES.PLAYING);
      }
    }
  }

  Object.keys(screens).forEach((key) => {
    const el = screens[key];
    if (!el) {
      return;
    }
    const isActive = key === targetKey;
    el.classList.toggle('screen-active', isActive);
    el.setAttribute('aria-hidden', String(!isActive));
  });

  if (targetKey === 'gameplay') {
    syncHudDisplay();
    resizeCanvas();
    maybeShowLevelIntro(gameState.level);
    if (!gameState.isPaused && canvas) {
      canvas.focus({ preventScroll: true });
    }
  } else {
    setGuideVisible(false);
    syncContextualHintUI(gameState.lastContextualHint);
  }

  updateMusicThemeForContext();
}

function isOutcomeOverlayOpen() {
  return Boolean(
    (levelCompleteOverlay && !levelCompleteOverlay.hidden) ||
      (finalVictoryOverlay && !finalVictoryOverlay.hidden) ||
      (crystalFailOverlay && !crystalFailOverlay.hidden)
  );
}

/**
 * Handles Escape key behavior depending on active screen and pause/modal state.
 */
function handleEscapeAction() {
  if (exitModal && !exitModal.hidden) {
    if (window.TempleAudio) window.TempleAudio.playChime('back');
    exitModal.hidden = true;
    return;
  }

  if (gameState.activeScreen === 'gameplay') {
    if (isOutcomeOverlayOpen()) {
      return;
    }
    if (window.TempleAudio) window.TempleAudio.playChime(gameState.isPaused ? 'confirm' : 'back');
    setPaused(!gameState.isPaused);
    return;
  }

  if (gameState.activeScreen === 'settings' || gameState.activeScreen === 'howto') {
    if (window.TempleAudio) window.TempleAudio.playChime('back');
    showScreen(gameState.subscreenReturnTarget || 'menu');
    return;
  }

  if (gameState.activeScreen !== 'menu') {
    if (window.TempleAudio) window.TempleAudio.playChime('back');
    showScreen('menu');
  }
}

/**
 * Attaches click, input, and keyboard event listeners for navigation and settings.
 */
function bindEventListeners() {
  // Support first-interaction music unlock via keyboard as well as pointer clicks
  window.addEventListener('keydown', unlockAudioOnUserGesture);

  // Handle all navigation action buttons cleanly via delegation
  document.addEventListener('click', (event) => {
    unlockAudioOnUserGesture();

    const actionBtn = event.target.closest('[data-action]');
    if (!actionBtn) {
      return;
    }

    const action = actionBtn.getAttribute('data-action');
    switch (action) {
      case 'play':
        if (window.TempleAudio) window.TempleAudio.playChime('confirm');
        setPaused(false);
        showScreen('gameplay');
        break;
      case 'toggle-pause':
        if (gameState.activeScreen === 'gameplay' && !isOutcomeOverlayOpen()) {
          if (window.TempleAudio) window.TempleAudio.playChime(gameState.isPaused ? 'confirm' : 'back');
          setPaused(!gameState.isPaused);
        }
        break;
      case 'resume-game':
        if (window.TempleAudio) window.TempleAudio.playChime('confirm');
        setPaused(false);
        break;
      case 'toggle-guide':
        if (gameState.activeScreen === 'gameplay' && !gameState.isPaused) {
          if (window.TempleAudio) window.TempleAudio.playChime('click');
          setGuideVisible(!gameState.guideOpen);
        }
        break;
      case 'dismiss-guide':
        if (window.TempleAudio) window.TempleAudio.playChime('confirm');
        setGuideVisible(false);
        break;
      case 'toggle-drip':
        if (gameState.activeScreen === 'gameplay' && !gameState.isPaused) {
          toggleWaterDrip();
        }
        break;
      case 'toggle-siphon':
        if (gameState.activeScreen === 'gameplay' && !gameState.isPaused) {
          toggleSiphonValve();
        }
        break;
      case 'toggle-aux-valve':
        if (gameState.activeScreen === 'gameplay' && !gameState.isPaused) {
          toggleAuxValve();
        }
        break;
      case 'next-chamber':
        if (gameState.activeScreen === 'gameplay') {
          goToNextChamber();
        }
        break;
      case 'restart-chamber':
        if (gameState.activeScreen === 'gameplay') {
          restartChamber();
        }
        break;
      case 'replay-game':
        replayEntireGame();
        break;
      case 'level-select':
        if (window.TempleAudio) window.TempleAudio.playChime('click');
        showScreen('levels');
        break;
      case 'how-to-play':
        if (window.TempleAudio) window.TempleAudio.playChime('click');
        showScreen('howto');
        break;
      case 'settings':
        if (window.TempleAudio) window.TempleAudio.playChime('click');
        showScreen('settings');
        break;
      case 'back-menu':
        if (window.TempleAudio) window.TempleAudio.playChime('back');
        if (
          (gameState.activeScreen === 'settings' || gameState.activeScreen === 'howto') &&
          gameState.subscreenReturnTarget === 'gameplay' &&
          !actionBtn.closest('.pause-actions')
        ) {
          showScreen('gameplay');
        } else {
          showScreen('menu');
        }
        break;
      case 'exit':
        if (window.TempleAudio) window.TempleAudio.playChime('click');
        if (exitModal) {
          exitModal.hidden = false;
        }
        break;
      default:
        break;
    }
  });

  // Level Select cards
  const levelGrid = document.getElementById('level-grid');
  if (levelGrid) {
    levelGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.level-card');
      if (!card) {
        return;
      }
      const levelNum = Number(card.getAttribute('data-level'));
      if (!isLevelUnlocked(levelNum)) {
        if (window.TempleAudio) window.TempleAudio.playChime('back');
        return;
      }
      if (window.TempleAudio) window.TempleAudio.playChime('select');
      selectChamber(levelNum);
    });

    levelGrid.addEventListener('dblclick', (event) => {
      const card = event.target.closest('.level-card');
      if (!card) {
        return;
      }
      const levelNum = Number(card.getAttribute('data-level'));
      if (!isLevelUnlocked(levelNum)) {
        if (window.TempleAudio) window.TempleAudio.playChime('back');
        return;
      }
      selectChamber(levelNum);
      if (window.TempleAudio) window.TempleAudio.playChime('confirm');
      showScreen('gameplay');
    });
  }

  // Settings sliders
  if (settingsDom.masterSlider) {
    settingsDom.masterSlider.addEventListener('input', (e) => {
      gameState.settings.masterVolume = Number(e.target.value) / 100;
      syncSettingsUI(false);
      saveSettings();
    });
  }

  if (settingsDom.musicSlider) {
    settingsDom.musicSlider.addEventListener('input', (e) => {
      gameState.settings.musicVolume = Number(e.target.value) / 100;
      syncSettingsUI(false);
      saveSettings();
    });
  }

  if (settingsDom.sfxSlider) {
    settingsDom.sfxSlider.addEventListener('input', (e) => {
      gameState.settings.sfxVolume = Number(e.target.value) / 100;
      syncSettingsUI(false);
      saveSettings();
    });
  }

  // Settings toggles
  if (settingsDom.musicToggle) {
    settingsDom.musicToggle.addEventListener('click', () => {
      gameState.settings.musicEnabled = !gameState.settings.musicEnabled;
      syncSettingsUI(true);
      saveSettings();
      if (window.TempleAudio) window.TempleAudio.playChime('select');
    });
  }

  if (settingsDom.sfxToggle) {
    settingsDom.sfxToggle.addEventListener('click', () => {
      gameState.settings.sfxEnabled = !gameState.settings.sfxEnabled;
      syncSettingsUI(false);
      saveSettings();
      if (gameState.settings.sfxEnabled && window.TempleAudio) {
        window.TempleAudio.playChime('select');
      }
    });
  }

  if (settingsDom.particlesToggle) {
    settingsDom.particlesToggle.addEventListener('click', () => {
      gameState.settings.particlesEnabled = !gameState.settings.particlesEnabled;
      syncSettingsUI(false);
      saveSettings();
      if (window.TempleAudio) window.TempleAudio.playChime('select');
    });
  }

  if (settingsDom.reducedMotionToggle) {
    settingsDom.reducedMotionToggle.addEventListener('click', () => {
      gameState.settings.reducedMotion = !gameState.settings.reducedMotion;
      syncSettingsUI(false);
      saveSettings();
      if (window.TempleAudio) window.TempleAudio.playChime('select');
    });
  }

  if (settingsDom.testSfxBtn) {
    settingsDom.testSfxBtn.addEventListener('click', () => {
      if (window.TempleAudio) window.TempleAudio.playChime('confirm');
    });
  }

  if (settingsDom.resetBtn) {
    settingsDom.resetBtn.addEventListener('click', () => {
      gameState.settings = { ...DEFAULT_SETTINGS };
      syncSettingsUI(true);
      saveSettings();
      if (window.TempleAudio) window.TempleAudio.playChime('back');
    });
  }

  // Exit modal dismiss
  if (exitStayBtn && exitModal) {
    exitStayBtn.addEventListener('click', () => {
      if (window.TempleAudio) window.TempleAudio.playChime('back');
      exitModal.hidden = true;
    });
  }
}

/**
 * Updates animation timing and visual pulse rings each frame.
 * Actual water, wind, and balancing physics remain reserved for future phases.
 */
function updateVictoryParticles(dt) {
  for (let i = gameState.victoryParticles.length - 1; i >= 0; i--) {
    const p = gameState.victoryParticles[i];
    p.age += dt;
    if (p.age >= p.life) {
      gameState.victoryParticles.splice(i, 1);
    } else {
      p.vy += 120 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
}

function update(deltaTime) {
  const safeDelta = Math.min(deltaTime, 0.05);

  if (!gameState.isPaused && (!gameState.settings || !gameState.settings.reducedMotion)) {
    updateVictoryParticles(safeDelta);
  }

  // Freeze all gameplay simulation, physics, water, wind, particles, and timers unless actively PLAYING
  if (
    gameState.activeScreen === 'gameplay' &&
    (gameState.isPaused || (gameState.stateManager && !gameState.stateManager.isSimulationActive()))
  ) {
    return;
  }

  gameState.elapsedTime += safeDelta;

  // Age active event notification banner
  if (gameState.activeNotification && gameState.activeScreen === 'gameplay' && !gameState.isPaused) {
    gameState.activeNotification.remaining -= safeDelta;
    if (gameState.activeNotification.remaining <= 0) {
      clearGameplayNotification();
    }
  }

  // Age and clean up active click/activation pulse rings
  for (let i = gameState.pulses.length - 1; i >= 0; i--) {
    gameState.pulses[i].age += safeDelta;
    if (gameState.pulses[i].age >= gameState.pulses[i].duration) {
      gameState.pulses.splice(i, 1);
    }
  }

  const isOutcomeLocked = gameState.stateManager ? gameState.stateManager.isOutcomeLocked() : false;
  const gateUnlocked = Boolean(gameState.clepsydra && gameState.clepsydra.gate.isUnlocked);

  // Advance chamber countdown timer only while active in chamber before win/lose
  if (
    gameState.activeScreen === 'gameplay' &&
    !gameState.isPaused &&
    !gameState.isFailed &&
    !gateUnlocked &&
    !isOutcomeLocked
  ) {
    const prevShownSec = Math.ceil(gameState.remainingSeconds);
    gameState.remainingSeconds = Math.max(0, gameState.remainingSeconds - safeDelta);
    const nextShownSec = Math.ceil(gameState.remainingSeconds);
    if (nextShownSec !== prevShownSec) {
      gameState.timerText = formatTimerSeconds(nextShownSec);
      syncHudDisplay();
    }
    if (gameState.remainingSeconds <= 0) {
      triggerGameOver('time_expired');
    }
  }

  // Advance water-drip, siphon, matching check, and gate opening only during active gameplay
  if (gameState.activeScreen === 'gameplay' && gameState.clepsydra && !gameState.isFailed) {
    const prevTrialTenths = Math.floor((gameState.clepsydra.crystalTrialElapsed || 0) * 10);
    const balSnapPrev = gameState.balance ? gameState.balance.getSnapshot() : null;
    const isCrystalStable = balSnapPrev
      ? !balSnapPrev.hasFallen && balSnapPrev.stability.level !== 'critical'
      : true;
    const simResult = gameState.clepsydra.update(safeDelta, gameState.isPaused, {
      isCrystalStable
    });
    const nextTrialTenths = Math.floor((gameState.clepsydra.crystalTrialElapsed || 0) * 10);
    const matchStatus = simResult.match ? simResult.match.status : '';
    const matchChanged = matchStatus !== gameState.lastMatchStatus;

    if (
      simResult.waterChanged ||
      matchChanged ||
      simResult.unlockedNow ||
      simResult.auxSealedNow ||
      nextTrialTenths !== prevTrialTenths
    ) {
      const snap = gameState.clepsydra.getSnapshot();
      gameState.vessels.left = snap.leftRatio;
      gameState.vessels.right = snap.rightRatio;
      syncHudDisplay();
    }
    if (simResult.splashed && window.TempleAudio) {
      window.TempleAudio.playChime('droplet');
    }
    if (
      window.TempleAudio &&
      typeof window.TempleAudio.playSiphonFlow === 'function' &&
      gameState.clepsydra.siphon.isOpen &&
      !gateUnlocked &&
      Math.abs(gameState.clepsydra.siphon.flowRate) > 0.08
    ) {
      window.TempleAudio.playSiphonFlow(Math.abs(gameState.clepsydra.siphon.flowRate) / 12);
    }

    if (simResult.auxSealedNow) {
      const cTargetPct = Math.round(
        ((gameState.clepsydra.vesselC && gameState.clepsydra.vesselC.targetLevel) || 0.55) * 100
      );
      syncDripUI();
      syncAuxValveUI();
      syncSiphonUI();
      syncHudDisplay();
      showGameplayNotification(
        `Cistern C sealed at ${cTargetPct}% — Open Siphon (G) & Drip (F)!`,
        'success',
        '⚗',
        2.6
      );
      if (window.TempleAudio) {
        window.TempleAudio.playChime('confirm');
      }
    }

    if (matchStatus && matchChanged && !simResult.unlockedNow && !gateUnlocked) {
      if (matchStatus === 'too_low') {
        showGameplayNotification('Water level too low', 'low', '💧', 2.2);
      } else if (matchStatus === 'too_high') {
        showGameplayNotification('Water level too high', 'high', '⚠', 2.5);
      } else if (matchStatus === 'matched') {
        showGameplayNotification('Water levels matched!', 'success', '✦', 2.2);
        if (window.TempleAudio) {
          window.TempleAudio.playChime('match');
        }
      }
    } else if (
      simResult.unlockedNow &&
      gameState.lastMatchStatus !== 'matched' &&
      gameState.lastMatchStatus !== 'unlocked' &&
      window.TempleAudio
    ) {
      window.TempleAudio.playChime('match');
    }
    gameState.lastMatchStatus = matchStatus;

    if (simResult.stageCompletedNow) {
      const doneStage = simResult.stageCompletedNow;
      const curChamber = CHAMBERS.find((c) => c.id === gameState.level);
      if (
        gameState.wind &&
        curChamber &&
        curChamber.stageMultipliers &&
        gameState.clepsydra
      ) {
        const mult = curChamber.stageMultipliers[gameState.clepsydra.currentStageIndex] ?? 1;
        gameState.wind.setStageMultiplier(mult);
      }
      syncDripUI();
      syncAuxValveUI();
      syncSiphonUI();
      syncHudDisplay();
      showGameplayNotification(
        `Stage ${doneStage.id} Complete: ${doneStage.name}!`,
        'success',
        '✦',
        2.5
      );
      if (window.TempleAudio) {
        window.TempleAudio.playChime('confirm');
      }
    }

    if (simResult.unlockedNow) {
      gameState.notificationHistory.push({
        message: 'Water levels matched!',
        tone: 'success',
        level: gameState.level
      });
      triggerLevelWin();
    }
  }

  // Advance desert wind, crystal & tilting beam physics during active gameplay
  if (gameState.activeScreen === 'gameplay' && gameState.balance) {
    const keyTilt = gameState.inputAxes ? gameState.inputAxes.tilt || 0 : 0;
    const combinedTilt = Math.max(-1, Math.min(1, keyTilt + gameState.pointerTilt));
    const isLocked = Boolean(gameState.clepsydra && gameState.clepsydra.gate.isUnlocked);

    let windForces = null;
    if (gameState.wind) {
      const windFrozen = gameState.isPaused || gameState.isFailed || isLocked;
      const windSnap = gameState.wind.update(safeDelta, windFrozen);
      windForces = gameState.wind.getPhysicsForces();
      if (!windFrozen) {
        if (
          windSnap.enabled &&
          windSnap.phase === 'warning' &&
          gameState.lastWindPhase !== 'warning'
        ) {
          gameState.notificationHistory.push({
            message: 'Strong wind approaching',
            tone: 'warning',
            level: gameState.level
          });
          if (window.TempleAudio) {
            window.TempleAudio.playChime('warning');
          }
        } else if (
          windSnap.enabled &&
          windSnap.phase === 'gust' &&
          gameState.lastWindPhase !== 'gust' &&
          window.TempleAudio &&
          typeof window.TempleAudio.playWindGust === 'function'
        ) {
          window.TempleAudio.playWindGust(windSnap.strength);
        }
        gameState.lastWindPhase = windSnap.phase;
      }
      syncWindUI();
    }

    const balResult = gameState.balance.update(safeDelta, gameState.isPaused, combinedTilt, isLocked, windForces);

    if (gameState.collision) {
      const objects = window.TempleRenderer ? window.TempleRenderer.INTERACTIVE_OBJECTS : [];
      gameState.lastCollision = gameState.collision.evaluateFrame({
        balance: gameState.balance,
        clepsydra: gameState.clepsydra,
        interactiveObjects: objects
      });
    }

    if (!gameState.isPaused) {
      if (gameState.scoreManager && !isLocked && !gameState.isFailed) {
        gameState.scoreManager.recordStabilitySample(
          safeDelta,
          balResult.stability.stabilityPercent,
          balResult.hasFallen
        );
      }
      syncStabilityUI();

      // Notify & trigger rate-limited stability/recovery SFX cleanly
      if (!balResult.hasFallen) {
        const sLevel = balResult.stability.level;
        if (sLevel === 'warning' && gameState.lastStabilityLevel === 'stable') {
          showGameplayNotification('Crystal stability warning!', 'warning', '◇', 2.4);
          if (window.TempleAudio) {
            window.TempleAudio.playChime('warning');
          }
        } else if (sLevel === 'critical' && gameState.lastStabilityLevel !== 'critical') {
          showGameplayNotification('Crystal stability warning — critical danger!', 'danger', '⚠', 2.6);
          if (window.TempleAudio) {
            window.TempleAudio.playChime('warning');
          }
        } else if (
          sLevel === 'stable' &&
          (gameState.lastStabilityLevel === 'warning' || gameState.lastStabilityLevel === 'critical')
        ) {
          if (window.TempleAudio && typeof window.TempleAudio.playCrystalBalance === 'function') {
            window.TempleAudio.playCrystalBalance();
          }
        } else if (!isLocked && combinedTilt !== 0 && window.TempleAudio && typeof window.TempleAudio.playCrystalBalance === 'function') {
          const balSnapNow = gameState.balance.getSnapshot();
          if (
            Math.abs(balSnapNow.angleDegrees) > 2.0 &&
            Math.sign(combinedTilt) !== Math.sign(balSnapNow.angleDegrees)
          ) {
            window.TempleAudio.playCrystalBalance();
          }
        }
      }
      gameState.lastStabilityLevel = balResult.stability.level;

      // Handle Crystal-Fall Failure State (blocked automatically if level already won)
      if (balResult.justFell && !gameState.isFailed) {
        triggerGameOver('crystal_fell');
      }

      // Contextual guidance hints for Level 1 & Level 2
      if (window.TempleLevels && !gateUnlocked) {
        if (!gameState.hasUsedDrip && !gameState.isFailed) {
          gameState.idleDripSeconds += safeDelta;
        }
        const cSnap = gameState.clepsydra ? gameState.clepsydra.getSnapshot() : null;
        const wSnap = gameState.wind ? gameState.wind.getSnapshot() : null;
        let nextHint = '';
        if (gameState.level === 1 && window.TempleLevels.getLevel1ContextualHint) {
          nextHint = window.TempleLevels.getLevel1ContextualHint({
            idleSeconds: gameState.idleDripSeconds,
            hasUsedDrip: gameState.hasUsedDrip,
            isSiphonOpen: cSnap ? cSnap.isSiphonOpen : true,
            leftRatio: cSnap ? cSnap.leftRatio : 0.25,
            rightRatio: cSnap ? cSnap.rightRatio : 0.25,
            matchStatus: cSnap && cSnap.match ? cSnap.match.status : 'too_low',
            stabilityLevel: balResult.stability.level,
            isGateUnlocked: gateUnlocked,
            isFailed: gameState.isFailed
          });
        } else if (gameState.level === 2 && window.TempleLevels.getLevel2ContextualHint) {
          nextHint = window.TempleLevels.getLevel2ContextualHint({
            idleSeconds: gameState.idleDripSeconds,
            hasUsedDrip: gameState.hasUsedDrip,
            isSiphonOpen: cSnap ? cSnap.isSiphonOpen : true,
            leftRatio: cSnap ? cSnap.leftRatio : 0.30,
            rightRatio: cSnap ? cSnap.rightRatio : 0.30,
            targetRight: cSnap && cSnap.vesselB ? cSnap.vesselB.targetLevel : 0.45,
            matchStatus: cSnap && cSnap.match ? cSnap.match.status : 'too_low',
            stabilityLevel: balResult.stability.level,
            windPhase: wSnap ? wSnap.phase : 'breeze',
            windDirection: wSnap ? wSnap.direction : 1,
            isGateUnlocked: gateUnlocked,
            isFailed: gameState.isFailed
          });
        } else if (gameState.level === 3 && window.TempleLevels.getLevel3ContextualHint) {
          nextHint = window.TempleLevels.getLevel3ContextualHint({
            currentStageIndex: cSnap ? cSnap.currentStageIndex : 0,
            isAuxOpen: cSnap ? cSnap.isAuxOpen : false,
            isSiphonOpen: cSnap ? cSnap.isSiphonOpen : false,
            hasUsedDrip: gameState.hasUsedDrip,
            rightRatio: cSnap ? cSnap.rightRatio : 0.25,
            matchStatus: cSnap && cSnap.match ? cSnap.match.status : 'too_low',
            stabilityLevel: balResult.stability.level,
            windDirection: wSnap ? wSnap.direction : 1,
            isGateUnlocked: gateUnlocked,
            isFailed: gameState.isFailed
          });
        } else if (gameState.level === 4 && window.TempleLevels.getLevel4ContextualHint) {
          nextHint = window.TempleLevels.getLevel4ContextualHint({
            idleSeconds: gameState.idleDripSeconds,
            hasUsedDrip: gameState.hasUsedDrip,
            isSiphonOpen: cSnap ? cSnap.isSiphonOpen : false,
            leftRatio: cSnap ? cSnap.leftRatio : 0.15,
            rightRatio: cSnap ? cSnap.rightRatio : 0.50,
            targetRight: cSnap && cSnap.vesselB ? cSnap.vesselB.targetLevel : 0.45,
            matchStatus: cSnap && cSnap.match ? cSnap.match.status : 'too_low',
            stabilityLevel: balResult.stability.level,
            windPhase: wSnap ? wSnap.phase : 'breeze',
            windDirection: wSnap ? wSnap.direction : 1,
            isGateUnlocked: gateUnlocked,
            isFailed: gameState.isFailed
          });
        } else if (gameState.level === 5 && window.TempleLevels.getLevel5ContextualHint) {
          nextHint = window.TempleLevels.getLevel5ContextualHint({
            currentStageIndex: cSnap ? cSnap.currentStageIndex : 0,
            auxSealed: cSnap ? cSnap.auxSealed : false,
            isAuxOpen: cSnap ? cSnap.isAuxOpen : false,
            isSiphonOpen: cSnap ? cSnap.isSiphonOpen : false,
            leftRatio: cSnap ? cSnap.leftRatio : 0.10,
            rightRatio: cSnap ? cSnap.rightRatio : 0.40,
            matchStatus: cSnap && cSnap.match ? cSnap.match.status : 'too_low',
            crystalTrialElapsed: cSnap ? cSnap.crystalTrialElapsed : 0,
            crystalTrialDuration: cSnap ? cSnap.crystalTrialDuration : 4.0,
            stabilityLevel: balResult.stability.level,
            windPhase: wSnap ? wSnap.phase : 'breeze',
            windDirection: wSnap ? wSnap.direction : 1,
            isGateUnlocked: gateUnlocked,
            isFailed: gameState.isFailed
          });
        }
        if (nextHint !== gameState.lastContextualHint) {
          syncContextualHintUI(nextHint);
        }
      }
    }
  }

  if (gameState.completionRevealTimer > 0) {
    gameState.completionRevealTimer -= safeDelta;
    if (gameState.completionRevealTimer <= 0) {
      gameState.completionRevealTimer = -1;
      showLevelCompleteModal(true);
    }
  }

  if (gameState.failRevealTimer > 0 && !gameState.isPaused) {
    gameState.failRevealTimer -= safeDelta;
    if (gameState.failRevealTimer <= 0) {
      gameState.failRevealTimer = -1;
      showCrystalFailModal(true);
    }
  }
}

/**
 * Renders either the menu temple backdrop or the gameplay Canvas stage.
 */
function render() {
  if (!window.TempleRenderer) {
    return;
  }

  if (gameState.activeScreen === 'gameplay') {
    if (ctx) {
      window.TempleRenderer.renderScene(ctx, gameState);
    }
  } else if (menuCtx) {
    window.TempleRenderer.renderMenuBackdrop(menuCtx, {
      width: gameState.menuWidth,
      height: gameState.menuHeight,
      elapsedTime: gameState.elapsedTime,
      dustMotes: gameState.dustMotes,
      particlesEnabled: gameState.settings.particlesEnabled,
      reducedMotion: gameState.settings.reducedMotion
    });
  }
}

/**
 * Core animation loop driven by requestAnimationFrame.
 */
function gameLoop(timestamp) {
  if (!gameState.isRunning) {
    return;
  }

  if (gameState.lastTimestamp === 0) {
    gameState.lastTimestamp = timestamp;
  }
  const deltaTime = (timestamp - gameState.lastTimestamp) / 1000;
  gameState.lastTimestamp = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

/**
 * Initializes the Phase 3 Menu, Navigation, Settings, and Canvas engine.
 */
function initGame() {
  if (!canvas || !ctx) {
    console.error('Initialization failed: Gameplay 2D Canvas context is unavailable.');
    return;
  }

  if (!window.TempleRenderer) {
    console.error('Initialization failed: TempleRenderer module is missing.');
    return;
  }

  gameState.settings = loadSettings();
  const savedProgress = loadProgress();
  gameState.unlockedLevels = savedProgress.unlockedLevels;
  gameState.completedLevels = savedProgress.completedLevels;
  gameState.bestScores = savedProgress.bestScores;
  gameState.bestTotalScore = savedProgress.bestTotalScore;
  gameState.dustMotes = window.TempleRenderer.createDustMotes(30);

  if (window.ClepsydraNetwork) {
    gameState.clepsydra = new window.ClepsydraNetwork.ClepsydraSystem({
      vesselAX: 145,
      vesselBX: 845,
      floorY: 515
    });
  }

  if (window.CrystalBalanceSystem) {
    gameState.balance = new window.CrystalBalanceSystem.BalanceSystem({
      pivotX: 580,
      pivotY: 405,
      length: 260,
      thickness: 20
    });
  }

  if (window.DesertWindSystem) {
    gameState.wind = new window.DesertWindSystem.DesertWind({ enabled: false });
  }

  if (window.CollisionSystem) {
    gameState.collision = new window.CollisionSystem.CollisionDetector({
      stageWidth: window.TempleRenderer.STAGE_WIDTH,
      stageHeight: window.TempleRenderer.STAGE_HEIGHT,
      floorY: 515
    });
  }

  if (window.GameStateManager) {
    gameState.stateManager = new window.GameStateManager.GameStateManager(
      window.GameStateManager.GAME_STATES.MAIN_MENU
    );
  }

  if (window.ScoreSystem) {
    gameState.scoreManager = new window.ScoreSystem.ScoreManager({ initialScore: 0 });
  }

  syncSettingsUI(false);
  loadLevel(1, { unpause: false });
  syncDripUI();
  bindEventListeners();

  // Initialize keyboard & mouse control system
  if (window.TempleControls) {
    gameController = window.TempleControls.createController({
      canvas,
      stageWidth: window.TempleRenderer.STAGE_WIDTH,
      stageHeight: window.TempleRenderer.STAGE_HEIGHT,
      getObjects: getActiveInteractiveObjects,
      findObjectAtStage: (stageX, stageY) => {
        const objects = getActiveInteractiveObjects();
        if (gameState.collision) {
          return gameState.collision.findInteractiveObjectAt(stageX, stageY, objects, gameState.balance);
        }
        return objects.find(
          (o) => stageX >= o.x && stageX <= o.x + o.w && stageY >= o.y && stageY <= o.y + o.h
        ) || null;
      },
      isGameplayScreen: () => gameState.activeScreen === 'gameplay',
      isGameplayActive: () =>
        gameState.activeScreen === 'gameplay' &&
        !gameState.isPaused &&
        (!gameState.stateManager || gameState.stateManager.isSimulationActive()),
      onStepSelection: stepObjectSelection,
      onActivateSelected: () => activateChamberObject(gameState.selectedObjectId),
      onEscape: handleEscapeAction,
      onTogglePause: () => {
        if (!isOutcomeOverlayOpen()) {
          if (window.TempleAudio) window.TempleAudio.playChime(gameState.isPaused ? 'confirm' : 'back');
          setPaused(!gameState.isPaused);
        }
      },
      onToggleFlow: toggleWaterDrip,
      onToggleSiphon: toggleSiphonValve,
      onToggleAuxValve: toggleAuxValve,
      onHoverChange: (hoveredId) => {
        gameState.hoveredObjectId = hoveredId;
        const targetObj = hoveredId ? getObjectById(hoveredId) : getObjectById(gameState.selectedObjectId);
        updateInteractionBanner(targetObj, hoveredId ? 'Hover' : 'Selected');
      },
      onCanvasClick: ({ stageX, stageY, object }) => {
        if (object) {
          activateChamberObject(object.id, stageX, stageY);
        } else {
          gameState.pulses.push({
            x: stageX,
            y: stageY,
            age: 0,
            duration: 0.45,
            maxRadius: 36
          });
          if (window.TempleAudio) window.TempleAudio.playChime('click');
        }
      },
      onAxesChange: (axes) => {
        gameState.inputAxes = axes;
      },
      onPointerTiltChange: (tiltVal) => {
        gameState.pointerTilt = tiltVal;
      }
    });
  }

  resizeCanvas();

  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('visibilitychange', () => {
    if (window.TempleAudio && typeof window.TempleAudio.setHidden === 'function') {
      window.TempleAudio.setHidden(Boolean(document.hidden));
    }
  });

  gameState.isRunning = true;
  gameState.lastTimestamp = 0;
  requestAnimationFrame(gameLoop);

  console.log('GLYPH CLEPSYDRA (G1685) Phase 19 (Phase 18 Audio/Anim Ready) — QA Stabilized & Responsive initialized.');
}

window.addEventListener('DOMContentLoaded', initGame);
