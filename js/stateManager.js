'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Centralized Game-State Manager (Phase 12)
   Enforces valid state transitions across menus, active play, pause,
   level completion, game over, and settings while preventing duplicate or
   simultaneous win/lose triggers.
   ========================================================================== */

(function (global) {
  const GAME_STATES = Object.freeze({
    MAIN_MENU: 'MAIN_MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETED: 'LEVEL_COMPLETED',
    GAME_OVER: 'GAME_OVER',
    SETTINGS: 'SETTINGS',
    HOW_TO_PLAY: 'HOW_TO_PLAY'
  });

  const VALID_TRANSITIONS = Object.freeze({
    [GAME_STATES.MAIN_MENU]: new Set([
      GAME_STATES.PLAYING,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.SETTINGS,
      GAME_STATES.HOW_TO_PLAY
    ]),
    [GAME_STATES.LEVEL_SELECT]: new Set([
      GAME_STATES.MAIN_MENU,
      GAME_STATES.PLAYING,
      GAME_STATES.SETTINGS,
      GAME_STATES.HOW_TO_PLAY
    ]),
    [GAME_STATES.PLAYING]: new Set([
      GAME_STATES.PAUSED,
      GAME_STATES.LEVEL_COMPLETED,
      GAME_STATES.GAME_OVER,
      GAME_STATES.SETTINGS,
      GAME_STATES.HOW_TO_PLAY,
      GAME_STATES.MAIN_MENU,
      GAME_STATES.LEVEL_SELECT
    ]),
    [GAME_STATES.PAUSED]: new Set([
      GAME_STATES.PLAYING,
      GAME_STATES.MAIN_MENU,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.SETTINGS,
      GAME_STATES.HOW_TO_PLAY
    ]),
    [GAME_STATES.LEVEL_COMPLETED]: new Set([
      GAME_STATES.PLAYING,
      GAME_STATES.MAIN_MENU,
      GAME_STATES.LEVEL_SELECT
    ]),
    [GAME_STATES.GAME_OVER]: new Set([
      GAME_STATES.PLAYING,
      GAME_STATES.MAIN_MENU,
      GAME_STATES.LEVEL_SELECT
    ]),
    [GAME_STATES.SETTINGS]: new Set([
      GAME_STATES.MAIN_MENU,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.PAUSED,
      GAME_STATES.PLAYING
    ]),
    [GAME_STATES.HOW_TO_PLAY]: new Set([
      GAME_STATES.MAIN_MENU,
      GAME_STATES.LEVEL_SELECT,
      GAME_STATES.PAUSED,
      GAME_STATES.PLAYING
    ])
  });

  class GameStateManager {
    constructor(initialState = GAME_STATES.MAIN_MENU) {
      this.currentState = VALID_TRANSITIONS[initialState] ? initialState : GAME_STATES.MAIN_MENU;
      this.previousState = this.currentState;
      this.returnStateFromSubscreen = GAME_STATES.MAIN_MENU;
      this.outcome = 'none'; // 'none' | 'won' | 'lost'
      this.failureReason = '';
      this.listeners = [];
    }

    getState() {
      return this.currentState;
    }

    getPreviousState() {
      return this.previousState;
    }

    canTransition(nextState) {
      if (!VALID_TRANSITIONS[nextState]) {
        return false;
      }
      if (this.currentState === nextState) {
        return true;
      }
      const allowed = VALID_TRANSITIONS[this.currentState];
      return Boolean(allowed && allowed.has(nextState));
    }

    transitionTo(nextState, meta = {}) {
      if (!VALID_TRANSITIONS[nextState]) {
        return false;
      }
      if (this.currentState === nextState) {
        return true;
      }
      if (!this.canTransition(nextState)) {
        return false;
      }

      if (nextState === GAME_STATES.SETTINGS || nextState === GAME_STATES.HOW_TO_PLAY) {
        if (this.currentState !== GAME_STATES.SETTINGS && this.currentState !== GAME_STATES.HOW_TO_PLAY) {
          this.returnStateFromSubscreen = this.currentState;
        }
      }

      const prev = this.currentState;
      this.previousState = prev;
      this.currentState = nextState;

      for (let i = 0; i < this.listeners.length; i++) {
        this.listeners[i]({ from: prev, to: nextState, meta });
      }
      return true;
    }

    /**
     * Locks either 'won' or 'lost' for the current attempt.
     * Prevents simultaneous or repeated win/lose triggers.
     */
    lockOutcome(kind, reason = '') {
      if (this.outcome !== 'none') {
        return false;
      }
      if (kind !== 'won' && kind !== 'lost') {
        return false;
      }
      if (this.currentState !== GAME_STATES.PLAYING) {
        return false;
      }
      this.outcome = kind;
      this.failureReason = kind === 'lost' ? String(reason || 'crystal_fell') : '';
      return true;
    }

    resetOutcome() {
      this.outcome = 'none';
      this.failureReason = '';
    }

    getOutcome() {
      return this.outcome;
    }

    getFailureReason() {
      return this.failureReason;
    }

    isOutcomeLocked() {
      return this.outcome !== 'none';
    }

    isPlaying() {
      return this.currentState === GAME_STATES.PLAYING;
    }

    isPaused() {
      return this.currentState === GAME_STATES.PAUSED;
    }

    /**
     * True only when chamber gameplay simulation & timers should advance.
     */
    isSimulationActive() {
      return this.currentState === GAME_STATES.PLAYING;
    }

    subscribe(listener) {
      if (typeof listener === 'function') {
        this.listeners.push(listener);
      }
    }
  }

  global.GameStateManager = {
    GAME_STATES,
    VALID_TRANSITIONS,
    GameStateManager
  };
})(window);
