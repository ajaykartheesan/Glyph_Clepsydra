/* UI Wiring, Input Handling & Entry Point for Glyph Clepsydra */
(function () {
  const saveData = GC.Storage.load();
  let currentLevelId = 1;

  const $ = (id) => document.getElementById(id);

  const screens = {
    menu: $("screen-menu"),
    levels: $("screen-levels"),
    how: $("screen-how"),
    settings: $("screen-settings"),
    pause: $("screen-pause"),
    win: $("screen-win"),
    lose: $("screen-lose")
  };

  const hud = $("hud");
  const touchControls = $("touch-controls");
  const ctrlAux = $("ctrl-aux");
  const ctrlDrip = $("ctrl-drip");
  const ctrlSiphon = $("ctrl-siphon");
  const ctrlTiltLeft = $("ctrl-tilt-left");
  const ctrlTiltRight = $("ctrl-tilt-right");

  function applySettingsToUI() {
    $("setting-volume").value = Math.round(saveData.settings.volume * 100);
    $("setting-music").checked = saveData.settings.music;
    $("setting-sfx").checked = saveData.settings.sfx;
    $("setting-reduced-motion").checked = saveData.settings.reducedMotion;
    document.body.classList.toggle("reduced-motion", saveData.settings.reducedMotion);
    GC.Audio.applySettings(saveData.settings);
    game.setReducedMotion(saveData.settings.reducedMotion);
  }

  function showOverlay(name) {
    Object.values(screens).forEach((el) => el.classList.add("hidden"));
    if (name && screens[name]) {
      screens[name].classList.remove("hidden");
      const firstBtn = screens[name].querySelector("button:not(:disabled)");
      if (firstBtn) firstBtn.focus({ preventScroll: true });
    }
    const inGame = !name;
    hud.classList.toggle("hidden", !inGame);
    touchControls.classList.toggle("hidden", !inGame);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function renderLevelGrid() {
    const grid = $("level-grid");
    grid.innerHTML = "";
    GC.LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const stars = saveData.bestStars[lvl.id] || 0;
      const best = saveData.bestScores[lvl.id] || 0;
      const btn = document.createElement("button");
      btn.className = "level-card navigable";
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="level-num">Chamber ${lvl.roman} ${unlocked ? "" : "· Locked"}</span>
        <strong class="level-name">${lvl.name}</strong>
        <span class="level-desc">${lvl.description}</span>
        <div class="level-meta">
          <span>${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span>
          <span>${best > 0 ? `Best: ${best}` : `${lvl.timeLimit}s`}</span>
        </div>
      `;
      btn.addEventListener("click", () => {
        GC.Audio.sfxClick();
        launchLevel(lvl.id);
      });
      grid.appendChild(btn);
    });
  }

  const game = new GC.Game($("game-canvas"), {
    onHUD: (s) => {
      if (!s.level) return;
      const stage = s.level.stages[s.stageIndex];
      $("hud-level-name").textContent = `${s.level.roman} · ${s.level.name}`;
      $("hud-stage-badge").textContent = s.level.stages.length > 1 ? stage.label : "";
      $("hud-timer").textContent = formatTime(s.timeLeft);
      $("hud-score").textContent = Math.round(s.score);
      $("hud-stability-val").textContent = `${s.stability}%`;
      $("hud-stability-fill").style.width = `${s.stability}%`;

      const mph = Math.round(Math.abs(s.wind) * 32);
      $("hud-wind-val").textContent = `${mph} mph`;
      const windBar = $("hud-wind-fill");
      const pct = Math.min(50, Math.abs(s.wind) * 44);
      windBar.style.width = `${pct}%`;
      windBar.style.left = s.wind >= 0 ? "50%" : `${50 - pct}%`;

      const lockPct = Math.round(s.lockProgress * 100);
      $("hud-lock-val").textContent = `${lockPct}%`;
      $("hud-lock-fill").style.width = `${lockPct}%`;

      const pillsEl = $("hud-water-pills");
      const labels = ["A", "B", "C"];
      pillsEl.innerHTML = s.levels
        .map((v, i) => {
          const ok = Math.abs(v - stage.targets[i]) <= s.level.tolerance;
          return `<span class="water-pill ${ok ? "in-target" : ""}">${labels[i]} ${Math.round(v)}%</span>`;
        })
        .join("");

      ctrlAux.classList.toggle("hidden", !s.level.hasAuxValve);
    },
    onControls: (s) => {
      ctrlDrip.classList.toggle("active", s.dripOn);
      ctrlSiphon.classList.toggle("active", s.siphonOn);
      ctrlAux.classList.toggle("active", s.auxOn);
    },
    onWin: ({ level, score, stars, timeLeft, stability }) => {
      GC.Storage.recordWin(saveData, level.id, score, stars, timeLeft, GC.LEVELS.length);
      $("win-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      $("win-score").textContent = score;
      $("win-time").textContent = formatTime(timeLeft);
      $("win-stability").textContent = `${stability}%`;
      $("btn-next-level").classList.toggle("hidden", level.id >= GC.LEVELS.length);
      $("win-subtitle").textContent =
        level.id >= GC.LEVELS.length
          ? "You restored the entire Glyph Clepsydra sanctum!"
          : `Chamber ${level.roman} (${level.name}) restored.`;
      showOverlay("win");
    },
    onLose: ({ title, reason }) => {
      $("lose-title").textContent = title;
      $("lose-reason").textContent = reason;
      showOverlay("lose");
    }
  });

  function launchLevel(levelId) {
    const levelObj = GC.LEVELS.find((l) => l.id === levelId) || GC.LEVELS[0];
    currentLevelId = levelObj.id;
    ctrlDrip.classList.remove("active");
    ctrlSiphon.classList.remove("active");
    ctrlAux.classList.remove("active");
    showOverlay(null);
    game.startLevel(levelObj);
  }

  // Menu & Modal Button Events
  $("btn-home").addEventListener("click", () => {
    GC.Audio.sfxClick();
    game.returnToMenu();
    showOverlay("menu");
  });
  $("btn-play").addEventListener("click", () => {
    GC.Audio.sfxClick();
    launchLevel(Math.min(saveData.unlockedLevel, GC.LEVELS.length));
  });
  $("btn-new-game").addEventListener("click", () => {
    GC.Audio.sfxClick();
    const fresh = GC.Storage.reset();
    Object.assign(saveData, fresh);
    applySettingsToUI();
    launchLevel(1);
  });
  $("btn-levels").addEventListener("click", () => {
    GC.Audio.sfxClick();
    renderLevelGrid();
    showOverlay("levels");
  });
  $("btn-levels-back").addEventListener("click", () => {
    GC.Audio.sfxClick();
    showOverlay("menu");
  });
  $("btn-how").addEventListener("click", () => {
    GC.Audio.sfxClick();
    showOverlay("how");
  });
  $("btn-how-back").addEventListener("click", () => {
    GC.Audio.sfxClick();
    showOverlay("menu");
  });
  $("btn-settings").addEventListener("click", () => {
    GC.Audio.sfxClick();
    showOverlay("settings");
  });
  $("btn-settings-back").addEventListener("click", () => {
    GC.Audio.sfxClick();
    showOverlay("menu");
  });

  // Settings controls
  $("setting-volume").addEventListener("input", (e) => {
    saveData.settings.volume = Number(e.target.value) / 100;
    GC.Storage.save(saveData);
    applySettingsToUI();
  });
  $("setting-music").addEventListener("change", (e) => {
    saveData.settings.music = e.target.checked;
    GC.Storage.save(saveData);
    applySettingsToUI();
  });
  $("setting-sfx").addEventListener("change", (e) => {
    saveData.settings.sfx = e.target.checked;
    GC.Storage.save(saveData);
    applySettingsToUI();
  });
  $("setting-reduced-motion").addEventListener("change", (e) => {
    saveData.settings.reducedMotion = e.target.checked;
    GC.Storage.save(saveData);
    applySettingsToUI();
  });
  $("btn-reset-progress").addEventListener("click", () => {
    const fresh = GC.Storage.reset();
    Object.assign(saveData, fresh);
    applySettingsToUI();
    renderLevelGrid();
    GC.Audio.sfxClick();
  });

  // HUD quick actions
  $("btn-hud-sound").addEventListener("click", () => {
    saveData.settings.music = !saveData.settings.music;
    saveData.settings.sfx = saveData.settings.music;
    GC.Storage.save(saveData);
    applySettingsToUI();
  });
  $("btn-hud-restart").addEventListener("click", () => {
    GC.Audio.sfxClick();
    launchLevel(currentLevelId);
  });
  $("btn-hud-pause").addEventListener("click", () => {
    GC.Audio.sfxClick();
    game.pause();
    showOverlay("pause");
  });

  // Pause/Win/Lose buttons
  $("btn-resume").addEventListener("click", () => {
    GC.Audio.sfxClick();
    showOverlay(null);
    game.resume();
  });
  $("btn-pause-restart").addEventListener("click", () => launchLevel(currentLevelId));
  $("btn-pause-levels").addEventListener("click", () => {
    game.returnToMenu();
    renderLevelGrid();
    showOverlay("levels");
  });
  $("btn-pause-menu").addEventListener("click", () => {
    game.returnToMenu();
    showOverlay("menu");
  });
  $("btn-next-level").addEventListener("click", () => launchLevel(currentLevelId + 1));
  $("btn-win-restart").addEventListener("click", () => launchLevel(currentLevelId));
  $("btn-win-levels").addEventListener("click", () => {
    game.returnToMenu();
    renderLevelGrid();
    showOverlay("levels");
  });
  $("btn-lose-restart").addEventListener("click", () => launchLevel(currentLevelId));
  $("btn-lose-levels").addEventListener("click", () => {
    game.returnToMenu();
    renderLevelGrid();
    showOverlay("levels");
  });
  $("btn-lose-menu").addEventListener("click", () => {
    game.returnToMenu();
    showOverlay("menu");
  });

  // Continuous pointer/touch hold for beam tilt buttons
  function bindHold(el, prop) {
    const start = (e) => {
      e.preventDefault();
      game.input[prop] = true;
      el.classList.add("active");
    };
    const end = () => {
      game.input[prop] = false;
      el.classList.remove("active");
    };
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointerleave", end);
    el.addEventListener("pointercancel", end);
  }
  bindHold(ctrlTiltLeft, "tiltLeft");
  bindHold(ctrlTiltRight, "tiltRight");

  ctrlDrip.addEventListener("click", () => game.toggleDrip());
  ctrlSiphon.addEventListener("click", () => game.toggleSiphon());
  ctrlAux.addEventListener("click", () => game.toggleAux());

  // Keyboard controls + menu navigation
  window.addEventListener("keydown", (e) => {
    const code = e.code;

    // Pause / Resume toggle
    if (code === "Escape" || code === "KeyP") {
      if (game.mode === "PLAYING") {
        e.preventDefault();
        game.pause();
        showOverlay("pause");
      } else if (game.mode === "PAUSED") {
        e.preventDefault();
        showOverlay(null);
        game.resume();
      }
      return;
    }

    if (game.mode === "PLAYING") {
      if (code === "KeyQ") {
        game.input.tiltLeft = true;
        ctrlTiltLeft.classList.add("active");
      } else if (code === "KeyE") {
        game.input.tiltRight = true;
        ctrlTiltRight.classList.add("active");
      } else if (code === "KeyF" && !e.repeat) {
        game.toggleDrip();
      } else if (code === "KeyG" && !e.repeat) {
        game.toggleSiphon();
      } else if (code === "KeyT" && !e.repeat) {
        game.toggleAux();
      }
      return;
    }

    // Menu keyboard navigation via WASD / Arrow keys
    if (["ArrowDown", "ArrowRight", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "KeyW", "KeyA"].includes(code)) {
      const visible = Object.values(screens).find((el) => !el.classList.contains("hidden"));
      if (!visible) return;
      const buttons = Array.from(visible.querySelectorAll("button:not(:disabled):not(.hidden)"));
      if (!buttons.length) return;
      e.preventDefault();
      const idx = buttons.indexOf(document.activeElement);
      const dir = ["ArrowDown", "ArrowRight", "KeyS", "KeyD"].includes(code) ? 1 : -1;
      const next = (idx + dir + buttons.length) % buttons.length;
      buttons[next].focus();
    } else if ((code === "Space" || code === "Enter") && document.activeElement && document.activeElement.tagName === "BUTTON") {
      e.preventDefault();
      document.activeElement.click();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "KeyQ") {
      game.input.tiltLeft = false;
      ctrlTiltLeft.classList.remove("active");
    } else if (e.code === "KeyE") {
      game.input.tiltRight = false;
      ctrlTiltRight.classList.remove("active");
    }
  });

  // Boot
  applySettingsToUI();
  showOverlay("menu");
  game.startLoop();
})();
