'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Score & Performance Manager (Phase 13)
   Computes chamber objective points, crystal balancing performance bonuses,
   and remaining-time bonuses strictly separated from Canvas rendering.
   Guards against duplicate point awards for the same action/event.
   ========================================================================== */

(function (global) {
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  class ScoreManager {
    constructor(options = {}) {
      this.totalScore = Math.max(0, Number(options.initialScore) || 0);
      this.objectiveReward = options.objectiveReward ?? 100;
      this.maxBalanceBonus = options.maxBalanceBonus ?? 150;
      this.timeBonusPerSecond = options.timeBonusPerSecond ?? 2;
      this.resetAttempt();
    }

    /**
     * Resets per-attempt stability tracking and duplicate-award guards
     * while preserving cumulative campaign/session score unless resetTotal is called.
     */
    resetAttempt() {
      this.awardedKeys = new Set();
      this.stabilityIntegral = 0;
      this.trackedSeconds = 0;
      this.minStabilityPct = 100;
      this.currentLevelScore = 0;
      this.lastBreakdown = {
        objectivePoints: 0,
        balanceBonus: 0,
        timeBonus: 0,
        levelTotal: 0,
        totalScore: this.totalScore,
        avgStabilityPct: 100
      };
      this.completionFinalized = false;
    }

    resetTotal() {
      this.totalScore = 0;
      this.resetAttempt();
    }

    /**
     * Records live crystal stability during active gameplay for balance bonus calculation.
     */
    recordStabilitySample(dt, stabilityPercent, hasFallen = false) {
      if (dt <= 0 || this.completionFinalized) return;
      const pct = hasFallen ? 0 : clamp(Number(stabilityPercent) || 0, 0, 100);
      this.stabilityIntegral += pct * dt;
      this.trackedSeconds += dt;
      if (pct < this.minStabilityPct) {
        this.minStabilityPct = pct;
      }
    }

    getAverageStabilityPercent() {
      if (this.trackedSeconds <= 0) {
        return 100;
      }
      return Math.round(clamp(this.stabilityIntegral / this.trackedSeconds, 0, 100));
    }

    /**
     * Awards points once per unique action key in the current attempt.
     * Prevents awarding points repeatedly for the same action.
     */
    awardOnce(actionKey, points) {
      if (!actionKey || this.awardedKeys.has(actionKey)) {
        return 0;
      }
      const safePoints = Math.max(0, Math.round(Number(points) || 0));
      this.awardedKeys.add(actionKey);
      this.totalScore += safePoints;
      this.currentLevelScore += safePoints;
      this.lastBreakdown.totalScore = this.totalScore;
      this.lastBreakdown.levelTotal = this.currentLevelScore;
      return safePoints;
    }

    /**
     * Awards objective completion base points when the Ancient Gate unlocks.
     */
    awardObjectiveUnlock() {
      const gained = this.awardOnce('gate_unlocked', this.objectiveReward);
      if (gained > 0) {
        this.lastBreakdown.objectivePoints += gained;
      }
      return gained;
    }

    /**
     * Finalizes the level score upon completion based on objective completion,
     * crystal balancing performance, and remaining time. Guards against repeat calls.
     */
    finalizeLevelCompletion({ remainingSeconds = 0, hasFallen = false } = {}) {
      if (this.completionFinalized) {
        return { ...this.lastBreakdown, alreadyFinalized: true };
      }
      this.completionFinalized = true;

      // Ensure objective unlock reward is counted once even if finalized directly
      this.awardObjectiveUnlock();

      const avgStabilityPct = hasFallen ? 0 : this.getAverageStabilityPercent();
      const balanceBonus = hasFallen
        ? 0
        : Math.round((avgStabilityPct / 100) * this.maxBalanceBonus);
      const timeBonus = Math.max(0, Math.round(Math.max(0, Number(remainingSeconds) || 0) * this.timeBonusPerSecond));

      const addedBonus = this.awardOnce('completion_bonuses', balanceBonus + timeBonus);

      this.lastBreakdown = {
        objectivePoints: this.lastBreakdown.objectivePoints,
        balanceBonus: addedBonus > 0 ? balanceBonus : this.lastBreakdown.balanceBonus,
        timeBonus: addedBonus > 0 ? timeBonus : this.lastBreakdown.timeBonus,
        levelTotal: this.currentLevelScore,
        totalScore: this.totalScore,
        avgStabilityPct,
        alreadyFinalized: false
      };

      return { ...this.lastBreakdown };
    }

    getSnapshot() {
      return {
        totalScore: this.totalScore,
        currentLevelScore: this.currentLevelScore,
        avgStabilityPct: this.getAverageStabilityPercent(),
        minStabilityPct: Math.round(this.minStabilityPct),
        completionFinalized: this.completionFinalized,
        breakdown: { ...this.lastBreakdown }
      };
    }
  }

  global.ScoreSystem = {
    ScoreManager
  };
})(window);
