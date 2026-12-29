/* Atmospheric & Gameplay Particle System for Glyph Clepsydra */
window.GC = window.GC || {};

GC.Particles = function () {
  this.items = [];
  this.ambient = [];
};

GC.Particles.prototype.initAmbient = function (w, h) {
  this.ambient = [];
  const count = Math.min(55, Math.max(24, Math.floor((w * h) / 22000)));
  for (let i = 0; i < count; i++) {
    this.ambient.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.2,
      vx: -6 + Math.random() * 12,
      vy: -8 - Math.random() * 14,
      alpha: 0.18 + Math.random() * 0.42,
      gold: Math.random() > 0.35
    });
  }
};

GC.Particles.prototype.spawn = function (opts) {
  this.items.push({
    x: opts.x,
    y: opts.y,
    vx: opts.vx || 0,
    vy: opts.vy || 0,
    r: opts.r || 2.5,
    life: opts.life || 0.7,
    maxLife: opts.life || 0.7,
    color: opts.color || "#29e3d5",
    gravity: opts.gravity || 0
  });
};

GC.Particles.prototype.spawnSplash = function (x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * Math.random();
    const s = 25 + Math.random() * 75;
    this.spawn({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 15,
      r: 1.5 + Math.random() * 2.2,
      life: 0.38 + Math.random() * 0.25,
      color: Math.random() > 0.2 ? "#29e3d5" : "#c8fffb",
      gravity: 210
    });
  }
};

GC.Particles.prototype.spawnBurst = function (x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const s = 50 + Math.random() * 150;
    this.spawn({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      r: 2 + Math.random() * 3,
      life: 0.65 + Math.random() * 0.4,
      color: color || "#f4d87c",
      gravity: 40
    });
  }
};

GC.Particles.prototype.update = function (dt, w, h, wind, reducedMotion) {
  const windPush = reducedMotion ? 0 : wind * 140;
  for (const p of this.ambient) {
    p.x += (p.vx + windPush * 0.45) * dt;
    p.y += p.vy * dt;
    if (p.x < -10) p.x = w + 10;
    if (p.x > w + 10) p.x = -10;
    if (p.y < -10) p.y = h + 10;
    if (p.y > h + 10) p.y = -10;
  }

  for (let i = this.items.length - 1; i >= 0; i--) {
    const p = this.items[i];
    p.life -= dt;
    if (p.life <= 0) {
      this.items.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
};

GC.Particles.prototype.render = function (ctx, w, h, wind, reducedMotion) {
  // Ambient temple dust motes
  for (const p of this.ambient) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.gold ? "#f4d87c" : "#29e3d5";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wind sand streaks
  if (!reducedMotion && Math.abs(wind) > 0.22) {
    const count = Math.min(20, Math.floor(Math.abs(wind) * 22));
    ctx.strokeStyle = "rgba(218, 178, 122, 0.28)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const sx = ((Date.now() * 0.45 * Math.sign(wind) + i * 197) % (w + 160) + (w + 160)) % (w + 160) - 80;
      const sy = (i * 89) % h;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + wind * 65, sy + 6);
    }
    ctx.stroke();
  }

  // Gameplay particles
  for (const p of this.items) {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * t), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};
