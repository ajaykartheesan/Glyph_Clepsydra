'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Main Entry Script (Phase 1 Foundation)
   Handles Canvas configuration, responsive resizing, initialization,
   and the core requestAnimationFrame game loop.
   ========================================================================== */

// Reference to the HTML5 Canvas element and its 2D drawing context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;

// Basic game state for tracking loop timing and viewport size
const gameState = {
  width: 0,
  height: 0,
  isRunning: false,
  lastTimestamp: 0
};

/**
 * Resizes the Canvas to match the current browser window dimensions.
 * Scales the internal drawing buffer by devicePixelRatio for sharp visuals.
 */
function resizeCanvas() {
  if (!canvas || !ctx) {
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Store logical CSS pixel dimensions for drawing calculations
  gameState.width = viewportWidth;
  gameState.height = viewportHeight;

  // Match the internal canvas buffer to physical screen pixels
  canvas.width = Math.floor(viewportWidth * dpr);
  canvas.height = Math.floor(viewportHeight * dpr);

  // Reset transform and scale so drawing uses CSS pixel coordinates
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/**
 * Updates game logic each frame.
 * Gameplay mechanics will be added in later phases.
 *
 * @param {number} deltaTime - Time elapsed since the previous frame (in seconds).
 */
function update(deltaTime) {
  // Placeholder: Future movement, timers, and puzzle logic will run here.
  void deltaTime;
}

/**
 * Renders the current frame onto the Canvas.
 * Currently displays a clean placeholder screen confirming the engine is running.
 */
function render() {
  if (!ctx) {
    return;
  }

  const { width, height } = gameState;

  // 1. Clear the entire canvas with the base background color
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, width, height);

  // 2. Draw a subtle frame inside the viewport to verify responsive bounds
  const padding = 24;
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 2;
  ctx.strokeRect(
    padding,
    padding,
    Math.max(0, width - padding * 2),
    Math.max(0, height - padding * 2)
  );

  // 3. Draw centered placeholder title and status text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e6c27a';
  ctx.font = 'bold 32px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText('GLYPH CLEPSYDRA (G1685)', width / 2, height / 2 - 20);

  ctx.fillStyle = '#9aa8c7';
  ctx.font = '16px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(
    `Phase 1: Project Foundation Ready (${width} x ${height})`,
    width / 2,
    height / 2 + 20
  );
}

/**
 * Core game loop driven by requestAnimationFrame.
 *
 * @param {number} timestamp - Current time in milliseconds provided by the browser.
 */
function gameLoop(timestamp) {
  if (!gameState.isRunning) {
    return;
  }

  // Calculate elapsed time in seconds since the last frame
  if (gameState.lastTimestamp === 0) {
    gameState.lastTimestamp = timestamp;
  }
  const deltaTime = (timestamp - gameState.lastTimestamp) / 1000;
  gameState.lastTimestamp = timestamp;

  // Run update and render stages
  update(deltaTime);
  render();

  // Schedule the next frame
  requestAnimationFrame(gameLoop);
}

/**
 * Initializes the game foundation: configures the canvas, attaches event
 * listeners, and starts the animation loop.
 */
function initGame() {
  if (!canvas || !ctx) {
    console.error('Initialization failed: 2D Canvas context is unavailable.');
    return;
  }

  // Set initial canvas size and keep it responsive on window resize
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Start the game loop
  gameState.isRunning = true;
  gameState.lastTimestamp = 0;
  requestAnimationFrame(gameLoop);

  console.log('GLYPH CLEPSYDRA (G1685) initialized.');
}

// Wait for the HTML document to finish loading before starting the game
window.addEventListener('DOMContentLoaded', initGame);
