'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Main Controller & Loop (Phase 3)
   Manages menu navigation, level selection preview, settings controls,
   responsive Canvas sizing, and the requestAnimationFrame loop.
   ========================================================================== */

const SETTINGS_STORAGE_KEY = 'glyph_clepsydra_settings_v1';

// Chamber catalog for Level Select and HUD preview (no level progression logic yet)
const CHAMBERS = [
  { id: 1, name: 'Hall of First Flow', timer: '02:30', leftWater: 0.65, rightWater: 0.35 },
  { id: 2, name: 'Bridge of Equilibrium', timer: '03:00', leftWater: 0.50, rightWater: 0.50 },
  { id: 3, name: 'Shattered Prism Vault', timer: '03:15', leftWater: 0.80, rightWater: 0.20 },
  { id: 4, name: 'Gale of the Sunken Spire', timer: '03:45', leftWater: 0.40, rightWater: 0.70 },
  { id: 5, name: 'Heart of the Clepsydra', timer: '04:00', leftWater: 0.25, rightWater: 0.75 }
];

const DEFAULT_SETTINGS = {
  masterVolume: 0.8,
  musicEnabled: false,
  musicVolume: 0.6,
  sfxEnabled: true,
  sfxVolume: 0.75,
  particlesEnabled: true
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
  score: document.getElementById('hud-score'),
  timer: document.getElementById('hud-timer'),
  waterLeftFill: document.getElementById('hud-water-left-fill'),
  waterLeftValue: document.getElementById('hud-water-left-value'),
  waterRightFill: document.getElementById('hud-water-right-fill'),
  waterRightValue: document.getElementById('hud-water-right-value')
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
  testSfxBtn: document.getElementById('btn-test-sfx'),
  resetBtn: document.getElementById('btn-reset-settings')
};

const exitModal = document.getElementById('exit-modal');
const exitStayBtn = document.getElementById('btn-exit-stay');

// Central application state
const gameState = {
  activeScreen: 'menu',
  settingsReturnScreen: 'menu',
  width: 0,
  height: 0,
  menuWidth: 0,
  menuHeight: 0,
  isRunning: false,
  lastTimestamp: 0,
  elapsedTime: 0,
  level: 1,
  maxLevels: 5,
  score: 0,
  timerText: '02:30',
  vessels: {
    left: 0.65,
    right: 0.35
  },
  dustMotes: [],
  settings: { ...DEFAULT_SETTINGS }
};

/**
 * Loads saved user settings safely from localStorage.
 */
function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (err) {
    return { ...DEFAULT_SETTINGS };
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

  if (window.TempleAudio) {
    window.TempleAudio.updateSettings(s, Boolean(allowStartMusic));
  }
}

/**
 * Resizes both the menu background Canvas and the gameplay Canvas cleanly.
 */
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;

  // Size menu background canvas to full viewport
  if (menuBgCanvas && menuCtx) {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    gameState.menuWidth = vw;
    gameState.menuHeight = vh;
    menuBgCanvas.width = Math.floor(vw * dpr);
    menuBgCanvas.height = Math.floor(vh * dpr);
    menuCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Size gameplay canvas to its central stage container
  if (canvas && ctx) {
    const stageW = canvasStage && canvasStage.clientWidth > 0 ? canvasStage.clientWidth : window.innerWidth;
    const stageH = canvasStage && canvasStage.clientHeight > 0 ? canvasStage.clientHeight : window.innerHeight;
    gameState.width = Math.max(1, stageW);
    gameState.height = Math.max(1, stageH);
    canvas.width = Math.floor(gameState.width * dpr);
    canvas.height = Math.floor(gameState.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

/**
 * Selects a chamber for preview and updates HUD / Menu labels.
 */
function selectChamber(levelNumber) {
  const chamber = CHAMBERS.find((c) => c.id === levelNumber) || CHAMBERS[0];
  gameState.level = chamber.id;
  gameState.timerText = chamber.timer;
  gameState.vessels.left = chamber.leftWater;
  gameState.vessels.right = chamber.rightWater;

  // Update Level Select cards visual selection
  const cards = document.querySelectorAll('.level-card');
  cards.forEach((card) => {
    const cardLevel = Number(card.getAttribute('data-level'));
    card.classList.toggle('is-selected', cardLevel === chamber.id);
  });

  if (hudElements.menuSelectedChamber) {
    const padded = String(chamber.id).padStart(2, '0');
    hudElements.menuSelectedChamber.textContent = `${padded} — ${chamber.name}`;
  }

  if (hudElements.chamberName) {
    const padded = String(chamber.id).padStart(2, '0');
    hudElements.chamberName.textContent = `Chamber ${padded}: ${chamber.name}`;
  }

  syncHudDisplay();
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

  if (hudElements.score) {
    hudElements.score.textContent = String(gameState.score).padStart(4, '0');
  }

  if (hudElements.timer) {
    hudElements.timer.textContent = gameState.timerText;
  }

  const leftPct = Math.round(gameState.vessels.left * 100);
  const rightPct = Math.round(gameState.vessels.right * 100);

  if (hudElements.waterLeftFill && hudElements.waterLeftValue) {
    hudElements.waterLeftFill.style.width = `${leftPct}%`;
    hudElements.waterLeftValue.textContent = `${leftPct}%`;
  }

  if (hudElements.waterRightFill && hudElements.waterRightValue) {
    hudElements.waterRightFill.style.width = `${rightPct}%`;
    hudElements.waterRightValue.textContent = `${rightPct}%`;
  }
}

/**
 * Transitions smoothly between named UI screens.
 */
function showScreen(targetKey) {
  if (!screens[targetKey]) {
    return;
  }

  if (targetKey === 'settings' && gameState.activeScreen !== 'settings') {
    gameState.settingsReturnScreen = gameState.activeScreen;
  }

  gameState.activeScreen = targetKey;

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
  }
}

/**
 * Attaches click, input, and keyboard event listeners for navigation and settings.
 */
function bindEventListeners() {
  // Handle all navigation action buttons cleanly via delegation
  document.addEventListener('click', (event) => {
    const actionBtn = event.target.closest('[data-action]');
    if (!actionBtn) {
      return;
    }

    const action = actionBtn.getAttribute('data-action');
    switch (action) {
      case 'play':
        if (window.TempleAudio) window.TempleAudio.playChime('confirm');
        showScreen('gameplay');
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
        if (gameState.activeScreen === 'settings' && gameState.settingsReturnScreen === 'gameplay') {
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
      if (window.TempleAudio) window.TempleAudio.playChime('select');
      selectChamber(levelNum);
    });

    levelGrid.addEventListener('dblclick', (event) => {
      const card = event.target.closest('.level-card');
      if (!card) {
        return;
      }
      const levelNum = Number(card.getAttribute('data-level'));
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

  // Escape key returns cleanly from modal or subscreens
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }
    if (exitModal && !exitModal.hidden) {
      exitModal.hidden = true;
      return;
    }
    if (gameState.activeScreen !== 'menu') {
      if (window.TempleAudio) window.TempleAudio.playChime('back');
      showScreen('menu');
    }
  });
}

/**
 * Updates animation timing each frame.
 * Actual water physics and level progression remain reserved for later phases.
 */
function update(deltaTime) {
  const safeDelta = Math.min(deltaTime, 0.05);
  gameState.elapsedTime += safeDelta;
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
      particlesEnabled: gameState.settings.particlesEnabled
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
  gameState.dustMotes = window.TempleRenderer.createDustMotes(30);

  syncSettingsUI(false);
  selectChamber(1);
  bindEventListeners();
  resizeCanvas();

  window.addEventListener('resize', resizeCanvas);

  gameState.isRunning = true;
  gameState.lastTimestamp = 0;
  requestAnimationFrame(gameLoop);

  console.log('GLYPH CLEPSYDRA (G1685) Phase 3 main menu & navigation initialized.');
}

window.addEventListener('DOMContentLoaded', initGame);
