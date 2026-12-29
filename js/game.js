/* Core Game Engine for Glyph Clepsydra */
window.GC = window.GC || {};

GC.Game = function (canvas, callbacks) {
  this.canvas = canvas;
  this.callbacks = callbacks || {};
  this.renderer = new GC.Renderer(canvas);
  this.particles = new GC.Particles();

  this.mode = "MENU"; // MENU, PLAYING, PAUSED, WON, LOST
  this.rafId = null;
  this.lastTime = 0;

  this.input = {
    tiltLeft: false,
    tiltRight: false
  };

  this.state = {
    level: null,
    stageIndex: 0,
    elapsed: 0,
    timeLeft: 120,
    score: 0,
    levels: [25, 15],
    dripOn: false,
    siphonOn: false,
    auxOn: false,
    beamAngle: 0,
    beamVel: 0,
    crystalPos: 0, // -1 .. +1 along beam
    crystalVel: 0,
    stability: 100,
    wind: 0,
    gustVal: 0,
    gustTimer: 0,
    holdTimer: 0,
    lockProgress: 0,
    shake: 0,
    dripSoundTimer: 0,
    reducedMotion: false
  };

  this.handleResize();
  window.addEventListener("resize", () => this.handleResize());
};

GC.Game.prototype.handleResize = function () {
  this.renderer.resize();
  this.particles.initAmbient(this.renderer.width, this.renderer.height);
};

GC.Game.prototype.setReducedMotion = function (val) {
  this.state.reducedMotion = Boolean(val);
};

GC.Game.prototype.startLevel = function (levelObj) {
  this.state.level = levelObj;
  this.state.stageIndex = 0;
  this.state.elapsed = 0;
  this.state.timeLeft = levelObj.timeLimit;
  this.state.score = 0;
  this.state.levels = levelObj.stages[0].initialLevels.slice();
  this.state.dripOn = false;
  this.state.siphonOn = false;
  this.state.auxOn = false;
  this.state.beamAngle = 0;
  this.state.beamVel = 0;
  this.state.crystalPos = 0;
  this.state.crystalVel = 0;
  this.state.stability = 100;
  this.state.wind = 0;
  this.state.gustVal = 0;
  this.state.gustTimer = 0;
  this.state.holdTimer = 0;
  this.state.lockProgress = 0;
  this.state.shake = 0;
  this.input.tiltLeft = false;
  this.input.tiltRight = false;
  this.mode = "PLAYING";

  GC.Audio.ensureContext();
  GC.Audio.startMusic();
  this.emitHUD();
};

GC.Game.prototype.pause = function () {
  if (this.mode === "PLAYING") {
    this.mode = "PAUSED";
    this.input.tiltLeft = false;
    this.input.tiltRight = false;
  }
};

GC.Game.prototype.resume = function () {
  if (this.mode === "PAUSED") {
    this.mode = "PLAYING";
    this.lastTime = performance.now();
  }
};

GC.Game.prototype.returnToMenu = function () {
  this.mode = "MENU";
  this.state.level = null;
  this.state.wind = 0;
  this.state.lockProgress = 0;
  this.input.tiltLeft = false;
  this.input.tiltRight = false;
};

GC.Game.prototype.toggleDrip = function () {
  if (this.mode !== "PLAYING") return;
  this.state.dripOn = !this.state.dripOn;
  GC.Audio.sfxValve(this.state.dripOn);
  this.emitControls();
};

GC.Game.prototype.toggleSiphon = function () {
  if (this.mode !== "PLAYING") return;
  this.state.siphonOn = !this.state.siphonOn;
  GC.Audio.sfxValve(this.state.siphonOn);
  this.emitControls();
};

GC.Game.prototype.toggleAux = function () {
  if (this.mode !== "PLAYING" || !this.state.level || !this.state.level.hasAuxValve) return;
  this.state.auxOn = !this.state.auxOn;
  GC.Audio.sfxValve(this.state.auxOn);
  this.emitControls();
};

GC.Game.prototype.startLoop = function () {
  if (this.rafId) return;
  this.lastTime = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.update(dt);
    this.renderer.render(this.state, this.particles);
    this.rafId = requestAnimationFrame(tick);
  };
  this.rafId = requestAnimationFrame(tick);
};

GC.Game.prototype.update = function (dt) {
  const s = this.state;
  s.elapsed += dt;

  // Ambient particles always drift smoothly even on menu
  this.particles.update(dt, this.renderer.width, this.renderer.height, s.wind, s.reducedMotion);

  if (this.mode !== "PLAYING" || !s.level) return;

  const level = s.level;
  const stage = level.stages[s.stageIndex];
  const layout = this.renderer.getLayout(level.reservoirCount);

  // Timer
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  if (s.timeLeft <= 0) {
    this.triggerLose("Time Expired", "The desert sands buried the clepsydra before the gate unsealed.");
    return;
  }

  // Wind & gusts
  const wCfg = level.wind;
  const waveWind = wCfg.base + Math.sin(s.elapsed * wCfg.freq) * wCfg.amp;
  if (s.gustTimer > 0) {
    s.gustTimer -= dt;
    if (s.gustTimer <= 0) s.gustVal = 0;
  } else if (Math.random() < wCfg.gustChance * dt) {
    s.gustVal = (Math.random() > 0.5 ? 1 : -1) * wCfg.gustStrength;
    s.gustTimer = 1.6 + Math.random() * 1.4;
    GC.Audio.sfxWindGust();
  }
  const targetWind = Math.max(-1.2, Math.min(1.2, waveWind + s.gustVal));
  s.wind += (targetWind - s.wind) * Math.min(1, dt * 2.8);

  // Beam physics
  const tiltTorque = (this.input.tiltRight ? 1 : 0) - (this.input.tiltLeft ? 1 : 0);
  const maxAngle = 0.42;
  s.beamVel += (tiltTorque * 1.85 + s.wind * 0.24 - s.beamAngle * 1.1) * dt;
  s.beamVel *= Math.pow(0.18, dt);
  s.beamAngle = Math.max(-maxAngle, Math.min(maxAngle, s.beamAngle + s.beamVel * dt));

  // Crystal sliding physics
  const gravityAccel = Math.sin(s.beamAngle) * 1.45;
  const windAccel = s.wind * 0.34;
  s.crystalVel += (gravityAccel + windAccel) * dt;
  s.crystalVel *= Math.pow(0.32, dt);
  s.crystalPos += s.crystalVel * dt;

  // Crystal stability calculation
  const dist = Math.abs(s.crystalPos);
  s.stability = Math.max(0, Math.min(100, Math.round((1 - dist) * 100)));
  s.shake = dist > 0.65 ? (dist - 0.65) * 1.8 : Math.abs(s.wind) > 0.8 ? 0.16 : 0;

  if (dist >= 1.0) {
    this.particles.spawnBurst(layout.beamX + s.crystalPos * layout.beamLen * 0.4, layout.beamY - 24, 24, "#ff6b5a");
    this.triggerLose("Crystal Shattered", "The fragile crystal slipped off the tilting beam.");
    return;
  }

  // Hydraulic simulation
  if (s.dripOn) {
    s.levels[0] = Math.min(100, s.levels[0] + level.dripRate * dt);
    if (s.levels[0] > stage.targets[0] + level.tolerance) {
      this.triggerLose("Reservoir Overflowed", "The dripping water crossed Basin A's target limit.");
      return;
    }
    s.dripSoundTimer -= dt;
    if (s.dripSoundTimer <= 0) {
      s.dripSoundTimer = 0.28;
      GC.Audio.sfxDrip();
      const tankA = layout.tanks[0];
      const wy = tankA.y + tankA.h * (1 - s.levels[0] / 100);
      this.particles.spawnSplash(tankA.x, wy, 3);
    }
  }

  if (s.siphonOn && s.levels.length >= 2) {
    const diff = s.levels[0] - s.levels[1];
    const flow = Math.sign(diff) * Math.min(Math.abs(diff) * 0.5, level.siphonRate * dt);
    // Gentle forced transfer if close so player can push water from A to B
    const activeFlow = Math.abs(diff) > 0.5 ? flow : 0;
    s.levels[0] = Math.max(0, Math.min(100, s.levels[0] - activeFlow));
    s.levels[1] = Math.max(0, Math.min(100, s.levels[1] + activeFlow));
  }

  if (s.auxOn && s.levels.length === 3) {
    const diffBC = s.levels[1] - s.levels[2];
    const flowBC = Math.sign(diffBC) * Math.min(Math.abs(diffBC) * 0.5, level.auxRate * dt);
    s.levels[1] = Math.max(0, Math.min(100, s.levels[1] - flowBC));
    s.levels[2] = Math.max(0, Math.min(100, s.levels[2] + flowBC));
  }

  // Subtle evaporation drain
  for (let i = 0; i < s.levels.length; i++) {
    s.levels[i] = Math.max(0, s.levels[i] - level.drainRate * dt);
  }

  // Objective check & live score updates
  let allInTarget = true;
  let accuracySum = 0;
  for (let i = 0; i < s.levels.length; i++) {
    const err = Math.abs(s.levels[i] - stage.targets[i]);
    if (err > level.tolerance) {
      allInTarget = false;
    }
    accuracySum += Math.max(0, 1 - err / 25);
  }
  const avgAccuracy = accuracySum / s.levels.length;
  s.score += (avgAccuracy * 8 + (s.stability / 100) * 4) * dt;

  if (allInTarget && s.stability >= 35) {
    s.holdTimer += dt;
    s.score += dt * 45;
  } else {
    s.holdTimer = Math.max(0, s.holdTimer - dt * 0.65);
  }

  s.lockProgress = Math.min(1, s.holdTimer / level.holdDuration);

  if (s.lockProgress >= 1) {
    if (s.stageIndex + 1 < level.stages.length) {
      // Next phase in multi-stage Final Obelisk
      s.stageIndex++;
      s.holdTimer = 0;
      s.lockProgress = 0;
      s.score += 350;
      const nextStage = level.stages[s.stageIndex];
      if (nextStage.initialLevels) {
        s.levels = nextStage.initialLevels.slice();
      }
      GC.Audio.sfxStageClear();
      this.particles.spawnBurst(layout.gateX, layout.gateY, 28, "#29e3d5");
    } else {
      this.triggerWin();
      return;
    }
  }

  this.emitHUD();
};

GC.Game.prototype.triggerWin = function () {
  const s = this.state;
  const layout = this.renderer.getLayout(s.level.reservoirCount);
  this.mode = "WON";
  this.input.tiltLeft = false;
  this.input.tiltRight = false;

  const finalScore = Math.round(s.score + s.timeLeft * 12 + s.stability * 8);
  const timeRatio = s.timeLeft / s.level.timeLimit;
  const stars = timeRatio >= 0.45 && s.stability >= 65 ? 3 : timeRatio >= 0.2 ? 2 : 1;

  GC.Audio.sfxWin();
  this.particles.spawnBurst(layout.gateX, layout.gateY, 42, "#f4d87c");

  if (this.callbacks.onWin) {
    this.callbacks.onWin({
      level: s.level,
      score: finalScore,
      stars,
      timeLeft: s.timeLeft,
      stability: s.stability
    });
  }
};

GC.Game.prototype.triggerLose = function (title, reason) {
  this.mode = "LOST";
  this.input.tiltLeft = false;
  this.input.tiltRight = false;
  GC.Audio.sfxLose();
  if (this.callbacks.onLose) {
    this.callbacks.onLose({ title, reason });
  }
};

GC.Game.prototype.emitHUD = function () {
  if (this.callbacks.onHUD) {
    this.callbacks.onHUD(this.state);
  }
};

GC.Game.prototype.emitControls = function () {
  if (this.callbacks.onControls) {
    this.callbacks.onControls(this.state);
  }
};
