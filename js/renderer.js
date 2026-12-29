/* Cinematic Canvas 2D Renderer for Glyph Clepsydra */
window.GC = window.GC || {};

GC.Renderer = function (canvas) {
  this.canvas = canvas;
  this.ctx = canvas.getContext("2d");
  this.width = 1280;
  this.height = 720;
  this.dpr = 1;
};

GC.Renderer.prototype.resize = function () {
  this.dpr = Math.min(window.devicePixelRatio || 1, 2);
  this.width = window.innerWidth;
  this.height = window.innerHeight;
  this.canvas.width = Math.floor(this.width * this.dpr);
  this.canvas.height = Math.floor(this.height * this.dpr);
  this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
};

GC.Renderer.prototype.getLayout = function (reservoirCount) {
  const w = this.width;
  const h = this.height;
  const topSafe = Math.max(76, h * 0.13);
  const bottomSafe = Math.max(90, h * 0.14);
  const usableH = h - topSafe - bottomSafe;

  // Ancient Obelisk Gate in upper center
  const gateW = Math.min(180, Math.max(115, w * 0.16));
  const gateH = Math.min(155, usableH * 0.34);
  const gateX = w * 0.5;
  const gateY = topSafe + gateH * 0.56;

  // Tilting balance beam in lower-middle
  const beamLen = Math.min(360, Math.max(210, w * 0.34));
  const beamX = w * 0.5;
  const beamY = h - bottomSafe - Math.max(46, usableH * 0.15);

  // Reservoirs
  const tankW = Math.min(104, Math.max(66, w * (reservoirCount === 3 ? 0.095 : 0.11)));
  const tankH = Math.min(205, Math.max(130, usableH * 0.44));
  const tankTop = topSafe + Math.max(42, usableH * 0.14);

  const tanks = [];
  if (reservoirCount === 2) {
    const spread = Math.min(w * 0.30, 310);
    tanks.push({ label: "A", x: w * 0.5 - spread, y: tankTop, w: tankW, h: tankH });
    tanks.push({ label: "B", x: w * 0.5 + spread, y: tankTop, w: tankW, h: tankH });
  } else {
    const spread = Math.min(w * 0.34, 360);
    tanks.push({ label: "A", x: w * 0.5 - spread, y: tankTop, w: tankW, h: tankH });
    tanks.push({ label: "B", x: w * 0.5, y: tankTop + 18, w: tankW, h: tankH });
    tanks.push({ label: "C", x: w * 0.5 + spread, y: tankTop, w: tankW, h: tankH });
  }

  return { w, h, gateX, gateY, gateW, gateH, beamX, beamY, beamLen, tanks };
};

GC.Renderer.prototype.render = function (state, particles) {
  const ctx = this.ctx;
  const w = this.width;
  const h = this.height;
  const t = state.elapsed;
  const level = state.level;
  const layout = this.getLayout(level ? level.reservoirCount : 2);

  ctx.save();

  // Subtle screen shake during high instability or strong storm
  if (!state.reducedMotion && state.shake > 0.01) {
    const mag = state.shake * 7;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  this.drawBackground(ctx, w, h, t);
  this.drawGate(ctx, layout, state.lockProgress, t);

  if (level) {
    this.drawPipesAndFlow(ctx, layout, state, t);
    this.drawReservoirs(ctx, layout, state, t);
    this.drawBalanceBeam(ctx, layout, state, t);
  }

  // Wind sandstorm veil
  if (Math.abs(state.wind) > 0.35) {
    const alpha = Math.min(0.24, (Math.abs(state.wind) - 0.35) * 0.28);
    ctx.fillStyle = `rgba(194, 148, 86, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  particles.render(ctx, w, h, state.wind, state.reducedMotion);
  ctx.restore();
};

GC.Renderer.prototype.drawBackground = function (ctx, w, h, t) {
  // Deep temple sky / cavern gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b1322");
  bg.addColorStop(0.55, "#152236");
  bg.addColorStop(1, "#2a1d12");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle glowing moon / celestial halo behind gate
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.28, 20, w * 0.5, h * 0.28, Math.min(w, h) * 0.48);
  halo.addColorStop(0, "rgba(41, 227, 213, 0.16)");
  halo.addColorStop(0.5, "rgba(212, 175, 55, 0.06)");
  halo.addColorStop(1, "rgba(11, 17, 29, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Distant sandstone pillars
  const pillarCount = 6;
  ctx.fillStyle = "rgba(92, 61, 34, 0.36)";
  for (let i = 0; i < pillarCount; i++) {
    const px = (w / (pillarCount - 1)) * i;
    const pw = 46;
    ctx.fillRect(px - pw * 0.5, 0, pw, h);
    ctx.fillStyle = "rgba(212, 175, 55, 0.12)";
    ctx.fillRect(px - pw * 0.5, 0, 3, h);
    ctx.fillStyle = "rgba(92, 61, 34, 0.36)";
  }

  // Carved sandstone floor
  const floorY = h - Math.max(70, h * 0.11);
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, "#6d4827");
  floorGrad.addColorStop(1, "#2b1b0f");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  ctx.strokeStyle = "rgba(244, 216, 124, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();

  // Gentle glowing hieroglyph pulse line
  const pulse = 0.25 + 0.15 * Math.sin(t * 2);
  ctx.strokeStyle = `rgba(41, 227, 213, ${pulse.toFixed(2)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.15, floorY + 12);
  ctx.lineTo(w * 0.85, floorY + 12);
  ctx.stroke();
};

GC.Renderer.prototype.drawGate = function (ctx, layout, lockProgress, t) {
  const { gateX, gateY, gateW, gateH } = layout;
  const openAmt = Math.min(1, Math.max(0, lockProgress));
  const x = gateX - gateW * 0.5;
  const y = gateY - gateH * 0.5;

  // Inner cyan sanctuary portal glow
  const portalGrad = ctx.createRadialGradient(gateX, gateY, 8, gateX, gateY, gateW * 0.65);
  portalGrad.addColorStop(0, `rgba(41, 227, 213, ${(0.18 + openAmt * 0.72).toFixed(2)})`);
  portalGrad.addColorStop(1, "rgba(11, 20, 34, 0.92)");
  ctx.fillStyle = portalGrad;
  ctx.fillRect(x + 8, y + 8, gateW - 16, gateH - 16);

  // Sliding sandstone doors
  const doorW = (gateW - 16) * 0.5;
  const slide = openAmt * (doorW * 0.88);
  ctx.fillStyle = "#5a3c22";
  ctx.fillRect(x + 8 - slide, y + 8, doorW, gateH - 16);
  ctx.fillRect(gateX + slide, y + 8, doorW, gateH - 16);

  // Gold arch frame
  ctx.strokeStyle = openAmt > 0.85 ? "#29e3d5" : "#d4af37";
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, gateW, gateH);

  // Rotating seal glyph
  ctx.save();
  ctx.translate(gateX, gateY);
  ctx.rotate(t * (0.4 + openAmt * 1.4));
  ctx.strokeStyle = openAmt > 0.05 ? "#29e3d5" : "rgba(244, 216, 124, 0.6)";
  ctx.lineWidth = 2;
  const r = Math.min(gateW, gateH) * 0.22;
  ctx.strokeRect(-r, -r, r * 2, r * 2);
  ctx.restore();
};

GC.Renderer.prototype.drawPipesAndFlow = function (ctx, layout, state, t) {
  const tanks = layout.tanks;
  if (tanks.length < 2) return;

  // Drip spout into Tank A
  const tankA = tanks[0];
  ctx.strokeStyle = "#a37b47";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(tankA.x, tankA.y - 44);
  ctx.lineTo(tankA.x, tankA.y - 10);
  ctx.stroke();

  if (state.dripOn) {
    ctx.strokeStyle = "#29e3d5";
    ctx.lineWidth = 4 + Math.sin(t * 24) * 1;
    ctx.beginPath();
    ctx.moveTo(tankA.x, tankA.y - 10);
    const waterY = tankA.y + tankA.h * (1 - state.levels[0] / 100);
    ctx.lineTo(tankA.x, waterY);
    ctx.stroke();
  }

  // Main siphon pipe A <-> B
  const tankB = tanks[1];
  const pipeY = Math.min(tankA.y + tankA.h - 24, tankB.y + tankB.h - 24);
  this.drawPipe(ctx, tankA.x + tankA.w * 0.5, pipeY, tankB.x - tankB.w * 0.5, pipeY, state.siphonOn, t);

  // Auxiliary Valve C pipe B <-> C
  if (tanks.length === 3) {
    const tankC = tanks[2];
    const auxY = Math.min(tankB.y + tankB.h - 24, tankC.y + tankC.h - 24);
    this.drawPipe(ctx, tankB.x + tankB.w * 0.5, auxY, tankC.x - tankC.w * 0.5, auxY, state.auxOn, t);
  }
};

GC.Renderer.prototype.drawPipe = function (ctx, x1, y1, x2, y2, active, t) {
  ctx.save();
  ctx.strokeStyle = "#6e4e2d";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = active ? "#29e3d5" : "rgba(41, 227, 213, 0.2)";
  ctx.lineWidth = active ? 5 : 3;
  if (active) {
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -t * 70;
  }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Valve knob in center
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  ctx.fillStyle = active ? "#29e3d5" : "#d4af37";
  ctx.beginPath();
  ctx.arc(mx, my, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b111d";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
};

GC.Renderer.prototype.drawReservoirs = function (ctx, layout, state, t) {
  const level = state.level;
  const stage = level.stages[state.stageIndex];
  const tol = level.tolerance;

  layout.tanks.forEach((tank, i) => {
    const val = Math.max(0, Math.min(100, state.levels[i] || 0));
    const target = stage.targets[i];
    const inTarget = Math.abs(val - target) <= tol;
    const x = tank.x - tank.w * 0.5;
    const y = tank.y;

    // Tank glass background
    ctx.fillStyle = "rgba(8, 16, 28, 0.82)";
    ctx.fillRect(x, y, tank.w, tank.h);

    // Water fill with animated wave crest
    const waterH = (val / 100) * tank.h;
    const waterTop = y + tank.h - waterH;
    const waterGrad = ctx.createLinearGradient(0, waterTop, 0, y + tank.h);
    waterGrad.addColorStop(0, inTarget ? "#6efffa" : "#29e3d5");
    waterGrad.addColorStop(1, "#0b5e6b");
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(x, y + tank.h);
    ctx.lineTo(x, waterTop);
    for (let sx = 0; sx <= tank.w; sx += 8) {
      const wave = Math.sin(t * 4.5 + sx * 0.1 + i * 1.4) * (state.reducedMotion ? 0 : 2.5);
      ctx.lineTo(x + sx, waterTop + wave);
    }
    ctx.lineTo(x + tank.w, y + tank.h);
    ctx.closePath();
    ctx.fill();

    // Subtle rising shimmer bubbles inside water
    if (!state.reducedMotion && waterH > 20) {
      ctx.fillStyle = "rgba(210, 255, 252, 0.35)";
      for (let b = 0; b < 3; b++) {
        const bx = x + tank.w * (0.22 + ((b * 0.28 + Math.sin(t * 1.1 + b + i) * 0.06)));
        const cycle = (t * (0.35 + b * 0.12) + b * 0.37 + i * 0.2) % 1;
        const by = y + tank.h - cycle * Math.max(8, waterH - 8);
        ctx.beginPath();
        ctx.arc(bx, by, 1.5 + (b % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Target tolerance band
    const bandTop = y + tank.h * (1 - Math.min(100, target + tol) / 100);
    const bandBot = y + tank.h * (1 - Math.max(0, target - tol) / 100);
    ctx.fillStyle = inTarget ? "rgba(41, 227, 213, 0.24)" : "rgba(244, 216, 124, 0.16)";
    ctx.fillRect(x, bandTop, tank.w, bandBot - bandTop);

    ctx.strokeStyle = inTarget ? "#6efffa" : "#f4d87c";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    const targetY = y + tank.h * (1 - target / 100);
    ctx.beginPath();
    ctx.moveTo(x - 4, targetY);
    ctx.lineTo(x + tank.w + 4, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ornate sandstone/gold frame
    ctx.strokeStyle = inTarget ? "#6efffa" : "#d4af37";
    ctx.lineWidth = inTarget ? 3.5 : 2.5;
    ctx.strokeRect(x, y, tank.w, tank.h);

    // Label & percentage
    ctx.fillStyle = "#f4d87c";
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`BASIN ${tank.label}`, tank.x, y - 10);

    ctx.fillStyle = inTarget ? "#6efffa" : "#f4ead6";
    ctx.font = "bold 13px ui-monospace, monospace";
    ctx.fillText(`${Math.round(val)}% / ${target}%`, tank.x, y + tank.h + 18);
  });
};

GC.Renderer.prototype.drawBalanceBeam = function (ctx, layout, state, t) {
  const { beamX, beamY, beamLen } = layout;

  // Fulcrum pedestal
  ctx.fillStyle = "#8e643b";
  ctx.beginPath();
  ctx.moveTo(beamX, beamY);
  ctx.lineTo(beamX - 24, beamY + 42);
  ctx.lineTo(beamX + 24, beamY + 42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tilting beam
  ctx.save();
  ctx.translate(beamX, beamY);
  ctx.rotate(state.beamAngle);

  // Beam body
  const beamGrad = ctx.createLinearGradient(-beamLen * 0.5, -8, -beamLen * 0.5, 8);
  beamGrad.addColorStop(0, "#d4af37");
  beamGrad.addColorStop(1, "#6b4721");
  ctx.fillStyle = beamGrad;
  ctx.fillRect(-beamLen * 0.5, -7, beamLen, 14);
  ctx.strokeStyle = "#f4d87c";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-beamLen * 0.5, -7, beamLen, 14);

  // Safe zone center markings
  ctx.strokeStyle = "rgba(41, 227, 213, 0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -7);
  ctx.lineTo(-24, 7);
  ctx.moveTo(24, -7);
  ctx.lineTo(24, 7);
  ctx.stroke();

  // Fragile glowing cyan crystal on the beam
  const cx = state.crystalPos * (beamLen * 0.44);
  const danger = state.stability < 40;
  const hoverBob = state.reducedMotion ? 0 : Math.sin(t * 3.8) * 2.2;
  ctx.save();
  ctx.translate(cx, -24 + hoverBob);
  ctx.shadowColor = danger ? "#ff5b47" : "#29e3d5";
  ctx.shadowBlur = danger ? 26 + Math.sin(t * 14) * 6 : 20 + Math.sin(t * 5) * 6;
  ctx.fillStyle = danger ? "#ff8270" : "#6efffa";
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(13, 0);
  ctx.lineTo(0, 18);
  ctx.lineTo(-13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
};
