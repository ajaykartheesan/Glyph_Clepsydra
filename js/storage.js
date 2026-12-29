/* LocalStorage persistence for Glyph Clepsydra */
window.GC = window.GC || {};

GC.Storage = (function () {
  const KEY = "glyph_clepsydra_save_v1";

  const DEFAULT_DATA = {
    unlockedLevel: 1,
    bestScores: {},   // { levelId: score }
    bestStars: {},    // { levelId: 1..3 }
    bestTimes: {},    // { levelId: timeRemaining }
    settings: {
      volume: 0.7,
      music: true,
      sfx: true,
      reducedMotion: false
    }
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
        bestScores: parsed.bestScores || {},
        bestStars: parsed.bestStars || {},
        bestTimes: parsed.bestTimes || {},
        settings: Object.assign({}, DEFAULT_DATA.settings, parsed.settings || {})
      };
    } catch (_err) {
      return structuredClone(DEFAULT_DATA);
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (_err) {
      // Ignore quota / privacy mode errors
    }
  }

  function reset() {
    const fresh = structuredClone(DEFAULT_DATA);
    save(fresh);
    return fresh;
  }

  function recordWin(data, levelId, score, stars, timeLeft, totalLevels) {
    data.bestScores[levelId] = Math.max(data.bestScores[levelId] || 0, Math.round(score));
    data.bestStars[levelId] = Math.max(data.bestStars[levelId] || 0, stars);
    data.bestTimes[levelId] = Math.max(data.bestTimes[levelId] || 0, Math.round(timeLeft));
    if (levelId >= data.unlockedLevel && levelId < totalLevels) {
      data.unlockedLevel = levelId + 1;
    }
    save(data);
    return data;
  }

  return { load, save, reset, recordWin };
})();
