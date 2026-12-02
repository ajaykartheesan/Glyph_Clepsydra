'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Main Entry Script (Phase 2 Visual Foundation)
   Handles Canvas sizing inside the central gameplay stage, HUD data sync,
   initialization, and the requestAnimationFrame animation loop.
   ========================================================================== */

// Reference to the Canvas element, its 2D context, and its stage wrapper
const canvasStage = document.getElementById('canvas-stage');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;

// References to HUD elements for clean visual display
const hudElements = {
  level: document.getElementById('hud-level'),
  score: document.getElementById('hud-score'),
  timer: document.getElementById('hud-timer'),
  waterLeftFill: document.getElementById('hud-water-left-fill'),
  waterLeftValue: document.getElementById('hud-water-left-value'),
  waterRightFill: document.getElementById('hud-water-right-fill'),
  waterRightValue: document.getElementById('hud-water-right-value')
};

// Central game state (static placeholder values for Phase 2 visual preview)
const gameState = {
  width: 0,
  height: 0,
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
  dustMotes: []
};

/**
 * Resizes the Canvas to match the central gameplay stage dimensions.
 * Scales the internal buffer by devicePixelRatio for sharp visuals.
 */
function resizeCanvas() {
  if (!canvas || !ctx) {
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const stageWidth = canvasStage ? canvasStage.clientWidth : window.innerWidth;
  const stageHeight = canvasStage ? canvasStage.clientHeight : window.innerHeight;

  // Guard against zero-sized layout states during early load
  const logicalWidth = Math.max(1, stageWidth);
  const logicalHeight = Math.max(1, stageHeight);

  gameState.width = logicalWidth;
  gameState.height = logicalHeight;

  canvas.width = Math.floor(logicalWidth * dpr);
  canvas.height = Math.floor(logicalHeight * dpr);

  // Use logical CSS pixel coordinates for all 2D drawing calls
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/**
 * Synchronizes placeholder HUD values with the current gameState.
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
 * Updates visual animation timing each frame.
 * Actual water physics and level progression will be added in future phases.
 *
 * @param {number} deltaTime - Time elapsed since the previous frame (in seconds).
 */
function update(deltaTime) {
  // Clamp deltaTime to avoid large animation jumps after tab switching
  const safeDelta = Math.min(deltaTime, 0.05);
  gameState.elapsedTime += safeDelta;
}

/**
 * Renders the ancient temple environment and placeholder elements on Canvas.
 */
function render() {
  if (!ctx || !window.TempleRenderer) {
    return;
  }

  window.TempleRenderer.renderScene(ctx, gameState);
}

/**
 * Core game loop driven by requestAnimationFrame.
 *
 * @param {number} timestamp - High-resolution browser timestamp in milliseconds.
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
 * Initializes the Phase 2 visual foundation, HUD display, and animation loop.
 */
function initGame() {
  if (!canvas || !ctx) {
    console.error('Initialization failed: 2D Canvas context is unavailable.');
    return;
  }

  if (!window.TempleRenderer) {
    console.error('Initialization failed: TempleRenderer module is missing.');
    return;
  }

  // Generate subtle drifting atmospheric particles
  gameState.dustMotes = window.TempleRenderer.createDustMotes(28);

  // Sync HUD values and configure responsive Canvas sizing
  syncHudDisplay();
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Start the animation loop
  gameState.isRunning = true;
  gameState.lastTimestamp = 0;
  requestAnimationFrame(gameLoop);

  console.log('GLYPH CLEPSYDRA (G1685) Phase 2 visual foundation initialized.');
}

// Start initialization once the DOM is ready
window.addEventListener('DOMContentLoaded', initGame);
