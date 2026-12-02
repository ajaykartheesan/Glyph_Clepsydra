'use strict';

/* ==========================================================================
   GLYPH CLEPSYDRA (G1685) - Canvas Temple Renderer (Phase 2)
   Draws the ancient sandstone temple chamber, ambient lighting effects,
   and placeholder illustrations for all five core game elements.
   No actual water physics or gameplay logic is implemented here.
   ========================================================================== */

(function (global) {
  // Logical reference dimensions for scaling gameplay elements uniformly
  const STAGE_WIDTH = 1200;
  const STAGE_HEIGHT = 640;
  const FLOOR_Y = 515;

  // Interactive chamber element hitboxes in virtual stage coordinates (1200x640)
  const INTERACTIVE_OBJECTS = [
    {
      id: 'vessel-left',
      name: 'Vessel I',
      hint: 'Click or press Space to inspect primary clepsydra vessel',
      x: 84,
      y: 288,
      w: 122,
      h: 232,
      centerX: 145,
      centerY: 400
    },
    {
      id: 'tilting-beam',
      name: 'Tilting Beam',
      hint: 'A/D or Arrows: Focus • W/S: Poise • Space/Click: Pulse',
      x: 242,
      y: 350,
      w: 186,
      h: 170,
      centerX: 335,
      centerY: 413
    },
    {
      id: 'obelisk',
      name: 'Obelisk',
      hint: 'Click or press Space to resonate carved glyphs',
      x: 462,
      y: 180,
      w: 106,
      h: 340,
      centerX: 515,
      centerY: 345
    },
    {
      id: 'fragile-crystal',
      name: 'Fragile Crystal',
      hint: 'W/S/Arrows: Poise crystal alignment • Space/Click: Pulse',
      x: 622,
      y: 300,
      w: 116,
      h: 220,
      centerX: 680,
      centerY: 392
    },
    {
      id: 'vessel-right',
      name: 'Vessel II',
      hint: 'Click or press Space to inspect secondary clepsydra vessel',
      x: 784,
      y: 288,
      w: 122,
      h: 232,
      centerX: 845,
      centerY: 400
    },
    {
      id: 'ancient-gate',
      name: 'Ancient Gate',
      hint: 'Click or press Space to pulse the portal glyph seal',
      x: 956,
      y: 248,
      w: 178,
      h: 272,
      centerX: 1045,
      centerY: 382
    }
  ];

  // Shared color palette (Sandstone Brown, Antique Gold, Glowing Blue)
  const PALETTE = {
    sandAbyss: '#120c08',
    sandDeep: '#20160f',
    sandDark: '#362518',
    sandMid: '#593e28',
    sandWarm: '#8b623d',
    sandLight: '#c99e67',
    sandHighlight: '#e8c897',
    goldDark: '#7d591f',
    goldMid: '#d4a64a',
    goldBright: '#f5d682',
    blueDeep: '#09435c',
    blueCore: '#38bdf8',
    blueBright: '#9be7ff',
    blueSoft: 'rgba(56, 189, 248, 0.25)'
  };

  /**
   * Creates an array of drifting atmospheric dust motes for subtle motion.
   *
   * @param {number} count - Number of particles to generate.
   * @returns {Array<Object>} List of normalized particle objects.
   */
  function createDustMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        radius: 1 + Math.random() * 2.2,
        speedY: 0.008 + Math.random() * 0.016,
        driftPhase: Math.random() * Math.PI * 2,
        isBlue: i % 4 === 0,
        alpha: 0.25 + Math.random() * 0.45
      });
    }
    return motes;
  }

  /**
   * Draws a rounded rectangle path cleanly.
   */
  function traceRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Draws the full-bleed ancient sandstone temple chamber background.
   */
  function drawTempleBackdrop(ctx, width, height, time) {
    // Base vertical sandstone shadow gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#2a1d13');
    bgGrad.addColorStop(0.55, '#1d140d');
    bgGrad.addColorStop(1, '#120c08');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle masonry sandstone block grid across the chamber wall
    ctx.save();
    ctx.strokeStyle = 'rgba(201, 158, 103, 0.05)';
    ctx.lineWidth = 1;
    const blockW = 96;
    const blockH = 48;
    for (let row = 0; row * blockH < height; row++) {
      const y = row * blockH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      const offset = (row % 2) * (blockW / 2);
      for (let col = -1; col * blockW < width + blockW; col++) {
        const x = col * blockW + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + blockH);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Diagonal warm temple skylight / torchlight shafts
    ctx.save();
    const beamPulse = 0.06 + Math.sin(time * 0.7) * 0.015;
    const shaftGrad = ctx.createLinearGradient(width * 0.2, 0, width * 0.55, height * 0.85);
    shaftGrad.addColorStop(0, `rgba(245, 214, 130, ${beamPulse})`);
    shaftGrad.addColorStop(1, 'rgba(245, 214, 130, 0)');
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(width * 0.14, 0);
    ctx.lineTo(width * 0.34, 0);
    ctx.lineTo(width * 0.62, height);
    ctx.lineTo(width * 0.32, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Outer vignette to keep focus on the center chamber
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.22,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(8, 5, 3, 0.58)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  /**
   * Draws drifting dust motes and arcane sparks across the canvas.
   */
  function drawDustMotes(ctx, motes, width, height, time) {
    ctx.save();
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const yPos = ((m.y - time * m.speedY) % 1 + 1) % 1;
      const xPos = m.x + Math.sin(time * 0.6 + m.driftPhase) * 0.012;
      const px = xPos * width;
      const py = yPos * height;
      const flicker = 0.65 + 0.35 * Math.sin(time * 2.2 + m.driftPhase);

      ctx.globalAlpha = m.alpha * flicker;
      ctx.fillStyle = m.isBlue ? PALETTE.blueBright : PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(px, py, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws decorative temple pillars, carved frieze, and the stone floor inside the virtual stage.
   */
  function drawChamberArchitecture(ctx, time) {
    // Upper carved temple lintel
    const lintelGrad = ctx.createLinearGradient(0, 20, 0, 66);
    lintelGrad.addColorStop(0, '#46301f');
    lintelGrad.addColorStop(1, '#2b1d13');
    ctx.fillStyle = lintelGrad;
    ctx.fillRect(36, 20, STAGE_WIDTH - 72, 42);
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 20, STAGE_WIDTH - 72, 42);

    // Repeating geometric frieze carvings on lintel
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.25)';
    for (let x = 68; x < STAGE_WIDTH - 80; x += 48) {
      ctx.strokeRect(x, 30, 24, 22);
      ctx.beginPath();
      ctx.moveTo(x + 12, 33);
      ctx.lineTo(x + 19, 41);
      ctx.lineTo(x + 12, 49);
      ctx.lineTo(x + 5, 41);
      ctx.closePath();
      ctx.stroke();
    }

    // Left and right flanking sandstone columns
    const pillarPositions = [26, STAGE_WIDTH - 70];
    for (let i = 0; i < pillarPositions.length; i++) {
      const px = pillarPositions[i];
      const pGrad = ctx.createLinearGradient(px, 0, px + 44, 0);
      pGrad.addColorStop(0, '#2b1e14');
      pGrad.addColorStop(0.5, '#5b402a');
      pGrad.addColorStop(1, '#261a11');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px, 62, 44, FLOOR_Y - 62);
      ctx.strokeStyle = 'rgba(212, 166, 74, 0.24)';
      ctx.strokeRect(px, 62, 44, FLOOR_Y - 62);

      // Glowing blue brazier sconce on each column
      const sconceY = 175;
      const glow = ctx.createRadialGradient(px + 22, sconceY, 2, px + 22, sconceY, 44);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px + 22, sconceY, 44, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.goldMid;
      ctx.fillRect(px + 10, sconceY + 6, 24, 7);
      ctx.fillStyle = PALETTE.blueBright;
      ctx.beginPath();
      ctx.arc(px + 22, sconceY, 5 + Math.sin(time * 3 + i) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Temple sandstone floor platform
    const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, STAGE_HEIGHT);
    floorGrad.addColorStop(0, '#5a3f29');
    floorGrad.addColorStop(0.18, '#3c291b');
    floorGrad.addColorStop(1, '#1a120b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(20, FLOOR_Y, STAGE_WIDTH - 40, STAGE_HEIGHT - FLOOR_Y - 12);

    // Top gold floor edge trim
    ctx.fillStyle = PALETTE.goldMid;
    ctx.fillRect(20, FLOOR_Y, STAGE_WIDTH - 40, 3);

    // Carved floor tile seams
    ctx.strokeStyle = 'rgba(20, 14, 9, 0.6)';
    ctx.lineWidth = 1.5;
    for (let x = 100; x < STAGE_WIDTH - 60; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y + 3);
      ctx.lineTo(x - 24, STAGE_HEIGHT - 12);
      ctx.stroke();
    }

    // Glowing blue inlaid aqueduct channel running along the floor
    const channelAlpha = 0.45 + Math.sin(time * 1.8) * 0.15;
    ctx.fillStyle = `rgba(56, 189, 248, ${channelAlpha})`;
    ctx.fillRect(130, FLOOR_Y + 20, STAGE_WIDTH - 260, 4);
    ctx.shadowColor = PALETTE.blueCore;
    ctx.shadowBlur = 10;
    ctx.fillRect(130, FLOOR_Y + 21, STAGE_WIDTH - 260, 2);
    ctx.shadowBlur = 0;
  }

  /**
   * Draws a clean sandstone label plaque below each element on the floor.
   */
  function drawElementLabel(ctx, centerX, y, labelText) {
    ctx.save();
    ctx.font = '600 12px "Segoe UI", sans-serif';
    const textWidth = ctx.measureText(labelText).width;
    const boxW = textWidth + 22;
    const boxH = 24;
    const x = centerX - boxW / 2;

    traceRoundedRect(ctx, x, y, boxW, boxH, 12);
    ctx.fillStyle = 'rgba(20, 14, 9, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.48)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = PALETTE.sandHighlight;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, centerX, y + boxH / 2 + 0.5);
    ctx.restore();
  }

  /**
   * 1. Draws a Clepsydra Water Vessel with glowing animated liquid placeholder.
   */
  function drawWaterVessel(ctx, centerX, fillRatio, label, time) {
    ctx.save();
    const vesselW = 86;
    const vesselH = 180;
    const pedestalH = 26;
    const vesselX = centerX - vesselW / 2;
    const vesselY = FLOOR_Y - pedestalH - vesselH;

    // Soft glowing blue aura behind the vessel
    const aura = ctx.createRadialGradient(centerX, vesselY + vesselH * 0.6, 10, centerX, vesselY + vesselH * 0.6, 95);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(centerX, vesselY + vesselH * 0.6, 95, 0, Math.PI * 2);
    ctx.fill();

    // Sandstone pedestal base
    ctx.fillStyle = PALETTE.sandMid;
    ctx.fillRect(centerX - 54, FLOOR_Y - pedestalH, 108, pedestalH);
    ctx.fillStyle = PALETTE.goldMid;
    ctx.fillRect(centerX - 58, FLOOR_Y - pedestalH - 5, 116, 6);

    // Vessel glass/alabaster body
    traceRoundedRect(ctx, vesselX, vesselY, vesselW, vesselH, 12);
    ctx.fillStyle = 'rgba(13, 28, 38, 0.72)';
    ctx.fill();

    // Clip interior for animated water fill
    ctx.save();
    traceRoundedRect(ctx, vesselX + 3, vesselY + 3, vesselW - 6, vesselH - 6, 9);
    ctx.clip();

    const waterHeight = (vesselH - 10) * fillRatio;
    const waterTopY = vesselY + vesselH - 5 - waterHeight;

    // Glowing water gradient
    const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, vesselY + vesselH);
    waterGrad.addColorStop(0, '#7dd3fc');
    waterGrad.addColorStop(0.2, '#38bdf8');
    waterGrad.addColorStop(1, '#075985');
    ctx.fillStyle = waterGrad;

    // Gentle decorative surface wave
    ctx.beginPath();
    ctx.moveTo(vesselX, vesselY + vesselH);
    ctx.lineTo(vesselX, waterTopY);
    for (let dx = 0; dx <= vesselW; dx += 6) {
      const wave = Math.sin(time * 2.6 + dx * 0.09 + centerX * 0.02) * 3;
      ctx.lineTo(vesselX + dx, waterTopY + wave);
    }
    ctx.lineTo(vesselX + vesselW, vesselY + vesselH);
    ctx.closePath();
    ctx.fill();

    // Bright surface meniscus line
    ctx.strokeStyle = '#e0f7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let dx = 0; dx <= vesselW; dx += 6) {
      const wave = Math.sin(time * 2.6 + dx * 0.09 + centerX * 0.02) * 3;
      if (dx === 0) ctx.moveTo(vesselX + dx, waterTopY + wave);
      else ctx.lineTo(vesselX + dx, waterTopY + wave);
    }
    ctx.stroke();

    // Decorative rising bubbles inside water
    ctx.fillStyle = 'rgba(224, 247, 255, 0.65)';
    for (let b = 0; b < 4; b++) {
      const progress = ((time * (0.28 + b * 0.07) + b * 0.25) % 1);
      const by = vesselY + vesselH - 12 - progress * Math.max(12, waterHeight - 14);
      const bx = centerX - 20 + b * 13 + Math.sin(time * 3 + b) * 3;
      if (by > waterTopY + 6) {
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + (b % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Outer bronze & gold frame + graduation ticks
    traceRoundedRect(ctx, vesselX, vesselY, vesselW, vesselH, 12);
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top gold collar cap
    ctx.fillStyle = PALETTE.goldMid;
    traceRoundedRect(ctx, vesselX - 6, vesselY - 8, vesselW + 12, 12, 4);
    ctx.fill();

    // Glass reflection highlight + measurement ticks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(vesselX + 12, vesselY + 18);
    ctx.lineTo(vesselX + 12, vesselY + vesselH - 18);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 214, 130, 0.55)';
    ctx.lineWidth = 1.5;
    for (let t = 1; t <= 4; t++) {
      const ty = vesselY + (vesselH / 5) * t;
      ctx.beginPath();
      ctx.moveTo(vesselX + vesselW - 14, ty);
      ctx.lineTo(vesselX + vesselW - 4, ty);
      ctx.stroke();
    }

    drawElementLabel(ctx, centerX, FLOOR_Y + 34, label);
    ctx.restore();
  }

  /**
   * 2. Draws the Tilting Balance Beam on a carved fulcrum pedestal.
   */
  function drawTiltingBeam(ctx, centerX, time) {
    ctx.save();
    const pivotY = FLOOR_Y - 102;

    // Fulcrum triangular sandstone base
    ctx.fillStyle = PALETTE.sandMid;
    ctx.beginPath();
    ctx.moveTo(centerX - 42, FLOOR_Y);
    ctx.lineTo(centerX + 42, FLOOR_Y);
    ctx.lineTo(centerX + 12, pivotY);
    ctx.lineTo(centerX - 12, pivotY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating beam assembly (purely visual gentle oscillation)
    const tiltAngle = Math.sin(time * 0.95) * 0.11;
    ctx.save();
    ctx.translate(centerX, pivotY);
    ctx.rotate(tiltAngle);

    // Main sandstone/bronze beam plank
    const beamLen = 172;
    const beamH = 18;
    const beamGrad = ctx.createLinearGradient(-beamLen / 2, -beamH / 2, beamLen / 2, beamH / 2);
    beamGrad.addColorStop(0, '#8b623d');
    beamGrad.addColorStop(0.5, '#c99e67');
    beamGrad.addColorStop(1, '#8b623d');
    traceRoundedRect(ctx, -beamLen / 2, -beamH / 2, beamLen, beamH, 6);
    ctx.fillStyle = beamGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing blue balance conduit inlay
    ctx.fillStyle = PALETTE.blueCore;
    ctx.shadowColor = PALETTE.blueCore;
    ctx.shadowBlur = 8;
    ctx.fillRect(-beamLen / 2 + 20, -2, beamLen - 40, 4);
    ctx.shadowBlur = 0;

    // Gold counterweight end-caps
    ctx.fillStyle = PALETTE.goldBright;
    traceRoundedRect(ctx, -beamLen / 2 - 4, -14, 14, 28, 4);
    ctx.fill();
    traceRoundedRect(ctx, beamLen / 2 - 10, -14, 14, 28, 4);
    ctx.fill();
    ctx.restore();

    // Center pivot ring & glowing arcane jewel
    ctx.fillStyle = PALETTE.goldMid;
    ctx.beginPath();
    ctx.arc(centerX, pivotY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.blueBright;
    ctx.shadowColor = PALETTE.blueCore;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(centerX, pivotY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    drawElementLabel(ctx, centerX, FLOOR_Y + 34, 'TILTING BEAM');
    ctx.restore();
  }

  /**
   * 3. Draws the Ancient Sandstone Obelisk with glowing carved glyphs.
   */
  function drawObelisk(ctx, centerX, time) {
    ctx.save();
    const baseY = FLOOR_Y - 24;
    const shaftH = 260;
    const capH = 44;
    const topY = baseY - shaftH;

    // Stepped sandstone plinth
    ctx.fillStyle = PALETTE.sandDark;
    ctx.fillRect(centerX - 48, FLOOR_Y - 12, 96, 12);
    ctx.fillStyle = PALETTE.sandMid;
    ctx.fillRect(centerX - 38, FLOOR_Y - 24, 76, 12);
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(centerX - 38, FLOOR_Y - 24, 76, 12);

    // Tapered obelisk stone shaft
    const shaftGrad = ctx.createLinearGradient(centerX - 32, topY, centerX + 32, baseY);
    shaftGrad.addColorStop(0, '#b58852');
    shaftGrad.addColorStop(0.5, '#8a6038');
    shaftGrad.addColorStop(1, '#503620');
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(centerX - 30, baseY);
    ctx.lineTo(centerX - 18, topY);
    ctx.lineTo(centerX + 18, topY);
    ctx.lineTo(centerX + 30, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Antique gold pyramidion apex
    const capGrad = ctx.createLinearGradient(centerX - 18, topY - capH, centerX + 18, topY);
    capGrad.addColorStop(0, PALETTE.goldBright);
    capGrad.addColorStop(1, PALETTE.goldDark);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(centerX, topY - capH);
    ctx.lineTo(centerX + 18, topY);
    ctx.lineTo(centerX - 18, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical glowing blue glyphs pulsing sequentially
    for (let g = 0; g < 5; g++) {
      const gy = topY + 34 + g * 44;
      const pulse = 0.45 + 0.55 * Math.sin(time * 2.2 - g * 0.7);
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${pulse})`;
      ctx.shadowColor = PALETTE.blueCore;
      ctx.shadowBlur = 10 * pulse;
      ctx.lineWidth = 2;

      ctx.beginPath();
      if (g % 2 === 0) {
        // Diamond & eye glyph
        ctx.moveTo(centerX, gy - 9);
        ctx.lineTo(centerX + 9, gy);
        ctx.lineTo(centerX, gy + 9);
        ctx.lineTo(centerX - 9, gy);
        ctx.closePath();
      } else {
        // Clepsydra chevron glyph
        ctx.moveTo(centerX - 8, gy - 8);
        ctx.lineTo(centerX + 8, gy - 8);
        ctx.lineTo(centerX - 8, gy + 8);
        ctx.lineTo(centerX + 8, gy + 8);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawElementLabel(ctx, centerX, FLOOR_Y + 34, 'OBELISK');
    ctx.restore();
  }

  /**
   * 4. Draws the Levitating Fragile Crystal above a stone altar.
   */
  function drawFragileCrystal(ctx, centerX, time) {
    ctx.save();
    const altarH = 54;
    const hoverY = FLOOR_Y - altarH - 72 + Math.sin(time * 2.1) * 6;

    // Sandstone altar pedestal
    ctx.fillStyle = PALETTE.sandMid;
    ctx.fillRect(centerX - 38, FLOOR_Y - 22, 76, 22);
    ctx.fillStyle = PALETTE.sandWarm;
    ctx.fillRect(centerX - 28, FLOOR_Y - altarH, 56, 32);
    ctx.fillStyle = PALETTE.goldMid;
    ctx.fillRect(centerX - 32, FLOOR_Y - altarH, 64, 5);

    // Upward arcane glow cone from altar
    const beamGrad = ctx.createRadialGradient(centerX, hoverY, 6, centerX, hoverY, 82);
    beamGrad.addColorStop(0, 'rgba(140, 228, 255, 0.36)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.arc(centerX, hoverY, 82, 0, Math.PI * 2);
    ctx.fill();

    // Central faceted fragile crystal
    ctx.save();
    ctx.translate(centerX, hoverY);

    // Left secondary crystal shard
    ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
    ctx.beginPath();
    ctx.moveTo(-26, 20);
    ctx.lineTo(-34, -12);
    ctx.lineTo(-18, -28);
    ctx.lineTo(-10, 18);
    ctx.closePath();
    ctx.fill();

    // Right secondary crystal shard
    ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.beginPath();
    ctx.moveTo(12, 18);
    ctx.lineTo(20, -24);
    ctx.lineTo(34, -6);
    ctx.lineTo(24, 22);
    ctx.closePath();
    ctx.fill();

    // Main central crystal spire
    const crysGrad = ctx.createLinearGradient(-20, -56, 20, 46);
    crysGrad.addColorStop(0, '#e0f7ff');
    crysGrad.addColorStop(0.45, '#38bdf8');
    crysGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = crysGrad;
    ctx.shadowColor = PALETTE.blueCore;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(22, -16);
    ctx.lineTo(16, 36);
    ctx.lineTo(0, 50);
    ctx.lineTo(-16, 36);
    ctx.lineTo(-22, -16);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Bright facet ridge & hairline fracture lines (signifying fragility)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(0, 50);
    ctx.moveTo(-22, -16);
    ctx.lineTo(22, -16);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(7, 45, 68, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(2, 2);
    ctx.lineTo(-6, 16);
    ctx.moveTo(4, -22);
    ctx.lineTo(14, -8);
    ctx.stroke();

    // Orbiting miniature crystal splinters
    for (let s = 0; s < 3; s++) {
      const ang = time * 1.4 + s * ((Math.PI * 2) / 3);
      const sx = Math.cos(ang) * 40;
      const sy = Math.sin(ang) * 14 - 8;
      ctx.fillStyle = PALETTE.blueBright;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx, sy + 5);
      ctx.lineTo(sx - 4, sy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawElementLabel(ctx, centerX, FLOOR_Y + 34, 'FRAGILE CRYSTAL');
    ctx.restore();
  }

  /**
   * 5. Draws the Ancient Temple Gate with a glowing glyph seal.
   */
  function drawAncientGate(ctx, centerX, time) {
    ctx.save();
    const gateW = 152;
    const gateH = 248;
    const leftX = centerX - gateW / 2;
    const topY = FLOOR_Y - gateH;

    // Outer stepped stone threshold
    ctx.fillStyle = PALETTE.sandDark;
    ctx.fillRect(leftX - 16, FLOOR_Y - 14, gateW + 32, 14);

    // Main sandstone gate arch frame
    const frameGrad = ctx.createLinearGradient(leftX, topY, leftX + gateW, FLOOR_Y);
    frameGrad.addColorStop(0, '#9a6e45');
    frameGrad.addColorStop(0.5, '#6b492c');
    frameGrad.addColorStop(1, '#3b2819');
    ctx.fillStyle = frameGrad;
    traceRoundedRect(ctx, leftX, topY, gateW, gateH - 14, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Stepped top crown lintel
    ctx.fillStyle = PALETTE.sandWarm;
    ctx.fillRect(leftX - 10, topY - 14, gateW + 20, 18);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(leftX - 10, topY - 14, gateW + 20, 18);

    // Recessed inner portal doors
    const innerW = gateW - 44;
    const innerH = gateH - 52;
    const innerX = centerX - innerW / 2;
    const innerY = topY + 38;
    traceRoundedRect(ctx, innerX, innerY, innerW, innerH, 48);
    ctx.fillStyle = '#18110c';
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Center stone door seam
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.35)';
    ctx.beginPath();
    ctx.moveTo(centerX, innerY + 12);
    ctx.lineTo(centerX, innerY + innerH);
    ctx.stroke();

    // Pulsing arcane blue seal ring on the closed gate
    const sealY = innerY + innerH * 0.48;
    const pulse = 0.65 + 0.35 * Math.sin(time * 2);
    const sealGlow = ctx.createRadialGradient(centerX, sealY, 4, centerX, sealY, 46);
    sealGlow.addColorStop(0, `rgba(56, 189, 248, ${0.42 * pulse})`);
    sealGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sealGlow;
    ctx.beginPath();
    ctx.arc(centerX, sealY, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(140, 228, 255, ${0.75 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(centerX, sealY, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Inner rune triangle inside seal
    ctx.beginPath();
    ctx.moveTo(centerX, sealY - 14);
    ctx.lineTo(centerX + 13, sealY + 10);
    ctx.lineTo(centerX - 13, sealY + 10);
    ctx.closePath();
    ctx.stroke();

    drawElementLabel(ctx, centerX, FLOOR_Y + 34, 'ANCIENT GATE');
    ctx.restore();
  }

  /**
   * Renders the atmospheric sandstone temple sanctuary behind menu screens,
   * featuring rotating antique-gold glyph rings, columns, and ambient motes.
   */
  function renderMenuBackdrop(ctx, options) {
    const { width, height, elapsedTime, dustMotes, particlesEnabled } = options;

    // 1. Reuse the sandstone chamber backdrop
    drawTempleBackdrop(ctx, width, height, elapsedTime);

    // 2. Draw distant temple arch silhouettes on left and right
    const pillarW = Math.max(36, Math.min(72, width * 0.06));
    const marginX = Math.max(16, width * 0.06);
    const pillars = [marginX, width - marginX - pillarW];

    ctx.save();
    for (let i = 0; i < pillars.length; i++) {
      const px = pillars[i];
      const pGrad = ctx.createLinearGradient(px, 0, px + pillarW, 0);
      pGrad.addColorStop(0, 'rgba(32, 22, 15, 0.85)');
      pGrad.addColorStop(0.5, 'rgba(72, 50, 32, 0.72)');
      pGrad.addColorStop(1, 'rgba(24, 16, 11, 0.88)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px, 0, pillarW, height);
      ctx.strokeStyle = 'rgba(212, 166, 74, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, 0, pillarW, height);

      // Glowing blue brazier light on each background pillar
      const sconceY = height * 0.34;
      const glow = ctx.createRadialGradient(px + pillarW / 2, sconceY, 2, px + pillarW / 2, sconceY, 64);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.3)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px + pillarW / 2, sconceY, 64, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Draw rotating concentric clepsydra rune rings in the center background
    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) * 0.36;

    ctx.translate(cx, cy);
    ctx.rotate(elapsedTime * 0.06);
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting carved glyph ticks around outer ring
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI * 2) / 12;
      const gx = Math.cos(angle) * baseRadius;
      const gy = Math.sin(angle) * baseRadius;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(212, 166, 74, 0.28)';
      ctx.beginPath();
      ctx.arc(gx, gy, i % 3 === 0 ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Counter-rotating inner arcane blue rune ring
    ctx.rotate(-elapsedTime * 0.14);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 0.76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Floating dust motes and arcane sparks (respects Settings toggle)
    if (particlesEnabled !== false) {
      drawDustMotes(ctx, dustMotes, width, height, elapsedTime);
    }
  }

  /**
   * Draws selection/hover corner brackets and directional poise indicator around an interactive object.
   */
  function drawObjectHighlight(ctx, obj, isSelected, isHovered, inputAxes, time) {
    if (!obj || (!isSelected && !isHovered)) {
      return;
    }

    ctx.save();
    const pad = isSelected ? 6 + Math.sin(time * 3.5) * 1.5 : 4;
    const x = obj.x - pad;
    const y = obj.y - pad;
    const w = obj.w + pad * 2;
    const h = obj.h + pad * 2;
    const corner = 16;

    // Subtle interior tint when hovered or selected
    ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.06)' : 'rgba(245, 214, 130, 0.05)';
    traceRoundedRect(ctx, x, y, w, h, 10);
    ctx.fill();

    // Glowing corner brackets
    ctx.strokeStyle = isSelected ? PALETTE.blueBright : PALETTE.goldBright;
    ctx.lineWidth = isSelected ? 2.5 : 2;
    ctx.shadowColor = isSelected ? PALETTE.blueCore : PALETTE.goldMid;
    ctx.shadowBlur = isSelected ? 12 : 6;

    ctx.beginPath();
    // Top-left
    ctx.moveTo(x, y + corner);
    ctx.lineTo(x, y);
    ctx.lineTo(x + corner, y);
    // Top-right
    ctx.moveTo(x + w - corner, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + corner);
    // Bottom-right
    ctx.moveTo(x + w, y + h - corner);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - corner, y + h);
    // Bottom-left
    ctx.moveTo(x + corner, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + h - corner);
    ctx.stroke();

    // Floating directional poise reticle if user is pressing WASD / Arrow keys
    if (isSelected && inputAxes && (inputAxes.x !== 0 || inputAxes.y !== 0)) {
      const rx = obj.centerX + inputAxes.x * 16;
      const ry = obj.centerY + inputAxes.y * 16;
      ctx.strokeStyle = PALETTE.blueBright;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rx, ry, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 6, ry);
      ctx.lineTo(rx + 6, ry);
      ctx.moveTo(rx, ry - 6);
      ctx.lineTo(rx, ry + 6);
      ctx.stroke();
    }

    // Small focus diamond above selected element
    if (isSelected) {
      const markerY = y - 12 + Math.sin(time * 4) * 2;
      ctx.fillStyle = PALETTE.blueBright;
      ctx.beginPath();
      ctx.moveTo(obj.centerX, markerY - 6);
      ctx.lineTo(obj.centerX + 6, markerY);
      ctx.lineTo(obj.centerX, markerY + 6);
      ctx.lineTo(obj.centerX - 6, markerY);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Draws expanding arcane click/activation pulse rings.
   */
  function drawPulseEffects(ctx, pulses) {
    if (!pulses || pulses.length === 0) {
      return;
    }

    ctx.save();
    for (let i = 0; i < pulses.length; i++) {
      const p = pulses[i];
      const progress = p.age / p.duration;
      const alpha = Math.max(0, 1 - progress);
      const radius = 14 + progress * p.maxRadius;

      ctx.strokeStyle = `rgba(140, 228, 255, ${alpha * 0.85})`;
      ctx.lineWidth = 2.5 * (1 - progress * 0.5);
      ctx.shadowColor = PALETTE.blueCore;
      ctx.shadowBlur = 12 * alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws a clean top-center interaction prompt pill inside the temple chamber.
   */
  function drawInteractionBanner(ctx, text) {
    if (!text) {
      return;
    }

    ctx.save();
    ctx.font = '600 13px "Segoe UI", sans-serif';
    const textW = ctx.measureText(text).width;
    const boxW = Math.min(STAGE_WIDTH - 120, textW + 44);
    const boxH = 30;
    const x = (STAGE_WIDTH - boxW) / 2;
    const y = 76;

    traceRoundedRect(ctx, x, y, boxW, boxH, 15);
    ctx.fillStyle = 'rgba(20, 14, 9, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.blueBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, STAGE_WIDTH / 2, y + boxH / 2 + 0.5);
    ctx.restore();
  }

  /**
   * Main scene render entry point called every animation frame.
   */
  function renderScene(ctx, state) {
    const {
      width,
      height,
      elapsedTime,
      dustMotes,
      vessels,
      settings,
      selectedObjectId,
      hoveredObjectId,
      inputAxes,
      pulses,
      interactionBanner
    } = state;

    // 1. Draw full-bleed sandstone backdrop and floating dust motes
    drawTempleBackdrop(ctx, width, height, elapsedTime);
    if (!settings || settings.particlesEnabled !== false) {
      drawDustMotes(ctx, dustMotes, width, height, elapsedTime);
    }

    // 2. Fit the 1200x640 virtual temple stage cleanly inside the canvas
    const scale = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT);
    const offsetX = (width - STAGE_WIDTH * scale) / 2;
    const offsetY = (height - STAGE_HEIGHT * scale) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 3. Draw temple architecture & floor
    drawChamberArchitecture(ctx, elapsedTime);

    // 4. Draw all five placeholder puzzle elements across the temple chamber
    drawWaterVessel(ctx, 145, vessels.left, `VESSEL I (${Math.round(vessels.left * 100)}%)`, elapsedTime);
    drawTiltingBeam(ctx, 335, elapsedTime);
    drawObelisk(ctx, 515, elapsedTime);
    drawFragileCrystal(ctx, 680, elapsedTime);
    drawWaterVessel(ctx, 845, vessels.right, `VESSEL II (${Math.round(vessels.right * 100)}%)`, elapsedTime);
    drawAncientGate(ctx, 1045, elapsedTime);

    // 5. Draw interactive hover/focus brackets, pulses, and interaction prompt
    for (let i = 0; i < INTERACTIVE_OBJECTS.length; i++) {
      const obj = INTERACTIVE_OBJECTS[i];
      const isSelected = obj.id === selectedObjectId;
      const isHovered = obj.id === hoveredObjectId;
      if (isSelected || isHovered) {
        drawObjectHighlight(ctx, obj, isSelected, isHovered, inputAxes, elapsedTime);
      }
    }

    drawPulseEffects(ctx, pulses);
    drawInteractionBanner(ctx, interactionBanner);

    ctx.restore();
  }

  // Expose renderer utilities globally for controls.js and main.js
  global.TempleRenderer = {
    STAGE_WIDTH,
    STAGE_HEIGHT,
    INTERACTIVE_OBJECTS,
    createDustMotes,
    renderMenuBackdrop,
    renderScene
  };
})(window);
