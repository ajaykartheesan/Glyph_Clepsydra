'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Keyboard & Mouse Control System (Phase 4)
   Provides clean, reusable input handling:
   - Keyboard tracking (WASD, Arrows, Space, Enter, Escape, P) without repeats
     or stuck keys, plus browser-scroll prevention during gameplay.
   - Accurate Canvas mouse coordinate mapping after any window resize,
     hover hit-testing, and click interaction callbacks.
   ========================================================================== */

(function (global) {
  const SCROLL_PREVENT_CODES = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space'
  ]);

  const DIRECTION_BY_CODE = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down'
  };

  /**
   * Maps a KeyboardEvent reliably using both event.code and event.key.
   */
  function getActionFromEvent(event) {
    if (DIRECTION_BY_CODE[event.code]) {
      return DIRECTION_BY_CODE[event.code];
    }

    const key = (event.key || '').toLowerCase();
    if (key === 'arrowleft' || key === 'a') return 'left';
    if (key === 'arrowright' || key === 'd') return 'right';
    if (key === 'arrowup' || key === 'w') return 'up';
    if (key === 'arrowdown' || key === 's') return 'down';
    if (event.code === 'Space' || key === ' ' || key === 'spacebar') return 'space';
    if (event.code === 'Enter' || key === 'enter') return 'enter';
    if (event.code === 'Escape' || key === 'escape') return 'escape';
    if (event.code === 'KeyP' || key === 'p') return 'pause';
    if (event.code === 'KeyF' || key === 'f') return 'flow';
    if (event.code === 'KeyG' || key === 'g') return 'siphon';
    if (event.code === 'KeyT' || key === 't') return 'aux-valve';
    if (event.code === 'KeyQ' || key === 'q') return 'tilt-left';
    if (event.code === 'KeyE' || key === 'e') return 'tilt-right';
    return null;
  }

  /**
   * Initializes the control system and returns a controller API.
   *
   * @param {Object} config - Canvas, virtual stage dimensions, and callbacks.
   */
  function createController(config) {
    const {
      canvas,
      stageWidth,
      stageHeight,
      getObjects,
      findObjectAtStage,
      isGameplayScreen,
      isGameplayActive,
      onStepSelection,
      onActivateSelected,
      onEscape,
      onTogglePause,
      onToggleFlow,
      onToggleSiphon,
      onToggleAuxValve,
      onHoverChange,
      onCanvasClick,
      onAxesChange,
      onPointerTiltChange
    } = config;

    const pressedDirections = new Set();
    let pointerTilt = 0;
    let lastTouchTime = 0;
    const pointer = {
      inside: false,
      stageX: 0,
      stageY: 0,
      hoveredId: null
    };

    /**
     * Computes normalized { x, y } axes from currently held WASD/Arrow keys.
     */
    function recomputeAxes() {
      const x = (pressedDirections.has('right') ? 1 : 0) - (pressedDirections.has('left') ? 1 : 0);
      const y = (pressedDirections.has('down') ? 1 : 0) - (pressedDirections.has('up') ? 1 : 0);
      const tilt =
        (pressedDirections.has('tilt-right') ? 1 : 0) - (pressedDirections.has('tilt-left') ? 1 : 0);
      if (onAxesChange) {
        onAxesChange({ x, y, tilt });
      }
    }

    function setPointerTilt(val) {
      if (pointerTilt !== val) {
        pointerTilt = val;
        if (onPointerTiltChange) {
          onPointerTiltChange(pointerTilt);
        }
      }
    }

    /**
     * Clears all held keys and pointer hover state to prevent stuck inputs.
     */
    function resetInputs() {
      pressedDirections.clear();
      recomputeAxes();
      setPointerTilt(0);
      if (pointer.hoveredId !== null) {
        pointer.hoveredId = null;
        if (onHoverChange) onHoverChange(null);
      }
      if (canvas) {
        canvas.style.cursor = 'default';
      }
    }

    /**
     * Converts browser viewport client coordinates into 1200x640 virtual stage coordinates.
     * Works accurately after any window resize or layout shift.
     */
    function clientToStage(clientX, clientY) {
      if (!canvas) {
        return { x: 0, y: 0, inBounds: false };
      }

      const rect = canvas.getBoundingClientRect();
      if (global.CollisionSystem && global.CollisionSystem.clientToStageSafe) {
        return global.CollisionSystem.clientToStageSafe(clientX, clientY, rect, stageWidth, stageHeight);
      }

      if (rect.width <= 0 || rect.height <= 0) {
        return { x: 0, y: 0, inBounds: false };
      }

      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const scale = Math.min(rect.width / stageWidth, rect.height / stageHeight);
      const offsetX = (rect.width - stageWidth * scale) / 2;
      const offsetY = (rect.height - stageHeight * scale) / 2;

      const stageX = (localX - offsetX) / scale;
      const stageY = (localY - offsetY) / scale;
      const inBounds = stageX >= 0 && stageX <= stageWidth && stageY >= 0 && stageY <= stageHeight;

      return { x: stageX, y: stageY, inBounds };
    }

    /**
     * Finds the interactive chamber object under the given stage coordinates.
     * Rejects out-of-bounds stage points to prevent scaling false collisions.
     */
    function findObjectAt(stageX, stageY) {
      if (stageX < 0 || stageX > stageWidth || stageY < 0 || stageY > stageHeight) {
        return null;
      }
      if (findObjectAtStage) {
        return findObjectAtStage(stageX, stageY);
      }
      const objects = getObjects ? getObjects() : [];
      for (let i = 0; i < objects.length; i++) {
        const obj = objects[i];
        if (
          stageX >= obj.x &&
          stageX <= obj.x + obj.w &&
          stageY >= obj.y &&
          stageY <= obj.y + obj.h
        ) {
          return obj;
        }
      }
      return null;
    }

    /**
     * Handles keyboard press events safely across menus, settings, and gameplay.
     */
    function handleKeyDown(event) {
      const target = event.target;
      const isFormControl = target && target.closest && target.closest('input, select, textarea');
      const isButtonFocused = target && target.closest && target.closest('button');
      const action = getActionFromEvent(event);

      // Always allow Escape to handle pause/resume or back navigation (even over buttons)
      if (action === 'escape') {
        if (event.repeat) return;
        event.preventDefault();
        if (onEscape) onEscape();
        return;
      }

      // Do not intercept typing/sliders inside Settings or other inputs
      if (isFormControl) {
        return;
      }

      // Prevent browser page scrolling when gameplay navigation keys are pressed
      if (isGameplayScreen() && (SCROLL_PREVENT_CODES.has(event.code) || action === 'space')) {
        if (!(isButtonFocused && action === 'space')) {
          event.preventDefault();
        }
      }

      // Toggle pause with 'P' on the gameplay screen
      if (action === 'pause' && isGameplayScreen()) {
        if (event.repeat) return;
        event.preventDefault();
        if (onTogglePause) onTogglePause();
        return;
      }

      // Only run gameplay controls when actively in gameplay (not paused, not in menus)
      if (!isGameplayActive()) {
        return;
      }

      // Ignore OS key-repeat events to avoid repeated activations
      if (event.repeat) {
        return;
      }

      if (action === 'flow') {
        event.preventDefault();
        if (onToggleFlow) onToggleFlow();
        return;
      }

      if (action === 'siphon') {
        event.preventDefault();
        if (onToggleSiphon) onToggleSiphon();
        return;
      }

      if (action === 'aux-valve') {
        event.preventDefault();
        if (onToggleAuxValve) onToggleAuxValve();
        return;
      }

      if (
        action === 'left' ||
        action === 'right' ||
        action === 'up' ||
        action === 'down' ||
        action === 'tilt-left' ||
        action === 'tilt-right'
      ) {
        pressedDirections.add(action);
        recomputeAxes();

        if (action === 'left' && onStepSelection) {
          onStepSelection(-1);
        } else if (action === 'right' && onStepSelection) {
          onStepSelection(1);
        }
        return;
      }

      if (action === 'space' || action === 'enter') {
        // Let focused header buttons work normally if user tabbed to them
        if (isButtonFocused) {
          return;
        }
        event.preventDefault();
        if (onActivateSelected) {
          onActivateSelected();
        }
      }
    }

    /**
     * Clears released directional keys and updates axes.
     */
    function handleKeyUp(event) {
      const action = getActionFromEvent(event);
      if (action && pressedDirections.has(action)) {
        pressedDirections.delete(action);
        recomputeAxes();
      }
    }

    /**
     * Updates hover highlight when moving mouse over the gameplay Canvas.
     */
    function handleMouseMove(event) {
      if (!isGameplayActive()) {
        if (canvas && canvas.style.cursor !== 'default') {
          canvas.style.cursor = 'default';
        }
        return;
      }

      const pos = clientToStage(event.clientX, event.clientY);
      pointer.inside = true;
      pointer.stageX = pos.x;
      pointer.stageY = pos.y;

      const hit = findObjectAt(pos.x, pos.y);
      const nextHoveredId = hit ? hit.id : null;

      if (nextHoveredId !== pointer.hoveredId) {
        pointer.hoveredId = nextHoveredId;
        if (onHoverChange) {
          onHoverChange(nextHoveredId);
        }
      }

      if (canvas) {
        canvas.style.cursor = hit ? 'pointer' : 'default';
      }
    }

    /**
     * Clears hover state when mouse leaves the Canvas.
     */
    function handleMouseLeave() {
      pointer.inside = false;
      setPointerTilt(0);
      if (pointer.hoveredId !== null) {
        pointer.hoveredId = null;
        if (onHoverChange) {
          onHoverChange(null);
        }
      }
      if (canvas) {
        canvas.style.cursor = 'default';
      }
    }

    /**
     * Applies continuous beam tilt while holding pointer/touch on left/right beam halves.
     */
    function applyBeamTiltAtStagePos(pos) {
      const hit = findObjectAt(pos.x, pos.y);
      if (hit && hit.id === 'tilting-beam') {
        const offset = pos.x - hit.centerX;
        if (Math.abs(offset) > 16) {
          setPointerTilt(offset > 0 ? 1 : -1);
          return true;
        }
      }
      return false;
    }

    function handleCanvasMouseDown(event) {
      if (!isGameplayActive() || event.button !== 0 || Date.now() - lastTouchTime < 600) {
        return;
      }
      applyBeamTiltAtStagePos(clientToStage(event.clientX, event.clientY));
    }

    function handleMouseUp() {
      setPointerTilt(0);
    }

    function handleCanvasTouchStart(event) {
      if (!isGameplayActive() || !event.touches || event.touches.length === 0) {
        return;
      }
      lastTouchTime = Date.now();
      const touch = event.touches[0];
      applyBeamTiltAtStagePos(clientToStage(touch.clientX, touch.clientY));
    }

    function handleCanvasTouchEnd() {
      lastTouchTime = Date.now();
      setPointerTilt(0);
    }

    /**
     * Handles mouse clicks directly on the gameplay Canvas.
     */
    function handleCanvasClick(event) {
      if (!isGameplayActive()) {
        return;
      }

      // Focus canvas so keyboard controls work seamlessly after clicking inside
      if (canvas && typeof canvas.focus === 'function') {
        canvas.focus({ preventScroll: true });
      }

      const pos = clientToStage(event.clientX, event.clientY);
      const hit = findObjectAt(pos.x, pos.y);

      if (onCanvasClick) {
        onCanvasClick({
          stageX: pos.x,
          stageY: pos.y,
          object: hit
        });
      }
    }

    // Bind listeners
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', resetInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resetInputs();
      }
    });

    if (canvas) {
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseleave', handleMouseLeave);
      canvas.addEventListener('mousedown', handleCanvasMouseDown);
      canvas.addEventListener('touchstart', handleCanvasTouchStart, { passive: true });
      canvas.addEventListener('touchend', handleCanvasTouchEnd, { passive: true });
      canvas.addEventListener('touchcancel', handleCanvasTouchEnd, { passive: true });
      canvas.addEventListener('click', handleCanvasClick);
    }

    return {
      clientToStage,
      findObjectAt,
      resetInputs,
      getPointer: () => ({ ...pointer })
    };
  }

  global.TempleControls = {
    createController
  };
})(window);
