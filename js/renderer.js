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
      id: 'drip-spout',
      name: 'Drip Spout',
      hint: 'Click or press Space / F to start or stop water dripping',
      x: 96,
      y: 196,
      w: 98,
      h: 82,
      centerX: 145,
      centerY: 238
    },
    {
      id: 'vessel-left',
      name: 'Vessel A',
      hint: 'Click or press Space / F to start or stop dripping into Vessel A',
      x: 84,
      y: 288,
      w: 122,
      h: 232,
      centerX: 145,
      centerY: 400
    },
    {
      id: 'obelisk',
      name: 'Obelisk',
      hint: 'Click or press Space to resonate carved glyphs',
      x: 262,
      y: 180,
      w: 106,
      h: 340,
      centerX: 315,
      centerY: 345
    },
    {
      id: 'tilting-beam',
      name: 'Tilting Beam',
      hint: 'Press Q / E or click beam ends to preview tilt rotation & limits',
      x: 436,
      y: 365,
      w: 288,
      h: 155,
      centerX: 580,
      centerY: 405
    },
    {
      id: 'fragile-crystal',
      name: 'Fragile Crystal',
      hint: 'Seated on Tilting Beam • Press Q / E to inspect crystal stability',
      x: 525,
      y: 266,
      w: 110,
      h: 132,
      centerX: 580,
      centerY: 342
    },
    {
      id: 'vessel-right',
      name: 'Vessel B',
      hint: 'Click or press Space to inspect Clepsydra Vessel B',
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
      hint: 'Match Vessel A & B target levels to unlock the Ancient Gate',
      x: 956,
      y: 248,
      w: 178,
      h: 272,
      centerX: 1045,
      centerY: 382
    },
    {
      id: 'siphon-valve',
      name: 'Siphon Valve',
      hint: 'Click or press Space / G to open or close the Siphon connection',
      x: 410,
      y: 522,
      w: 170,
      h: 60,
      centerX: 495,
      centerY: 548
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
   * Traces an ellipse path cleanly with a save/scale/arc/restore fallback when ctx.ellipse is unavailable.
   */
  function traceEllipse(ctx, cx, cy, rx, ry) {
    const safeRx = Math.max(0.01, rx);
    const safeRy = Math.max(0.01, ry);
    if (typeof ctx.ellipse === 'function') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, safeRx, safeRy, 0, 0, Math.PI * 2);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, safeRy / safeRx);
    ctx.beginPath();
    ctx.arc(0, 0, safeRx, 0, Math.PI * 2);
    ctx.restore();
  }

  /**
   * Draws the full-bleed ancient sandstone temple chamber background (Layer 1).
   */
  function drawTempleBackdrop(ctx, width, height, time, theme = 'surface') {
    const isUnderground = theme === 'underground';
    const isObelisk = theme === 'obelisk';
    const isStorm = theme === 'storm';

    // Base vertical temple shadow gradient tailored by chamber environment
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (isUnderground) {
      bgGrad.addColorStop(0, '#16110e');
      bgGrad.addColorStop(0.5, '#120d0a');
      bgGrad.addColorStop(1, '#080605');
    } else if (isObelisk) {
      bgGrad.addColorStop(0, '#192230');
      bgGrad.addColorStop(0.42, '#291c14');
      bgGrad.addColorStop(1, '#0d0907');
    } else if (isStorm) {
      bgGrad.addColorStop(0, '#3a2414');
      bgGrad.addColorStop(0.5, '#25170e');
      bgGrad.addColorStop(1, '#120b06');
    } else {
      bgGrad.addColorStop(0, '#2e2015');
      bgGrad.addColorStop(0.5, '#1e140d');
      bgGrad.addColorStop(1, '#110b07');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle weathered sandstone masonry blocks across the back wall
    ctx.save();
    const blockW = 96;
    const blockH = 48;
    for (let row = 0; row * blockH < height; row++) {
      const y = row * blockH;
      const offset = (row % 2) * (blockW / 2);

      for (let col = -1; col * blockW < width + blockW; col++) {
        const x = col * blockW + offset;
        // Occasional subtly weathered stone block variation
        const hash = Math.abs(Math.sin(row * 12.9898 + col * 78.233)) % 1;
        if (hash > 0.72) {
          ctx.fillStyle = 'rgba(201, 158, 103, 0.035)';
          ctx.fillRect(x + 1, y + 1, blockW - 2, blockH - 2);
        } else if (hash < 0.18) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
          ctx.fillRect(x + 1, y + 1, blockW - 2, blockH - 2);
        }
      }

      ctx.strokeStyle = 'rgba(201, 158, 103, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      for (let col = -1; col * blockW < width + blockW; col++) {
        const x = col * blockW + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + blockH);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Environment lighting: surface sunlight, underground glow, storm lightning-haze, or Final Obelisk aurora
    if (isUnderground) {
      drawSubterraneanVaultGlow(ctx, width, height, time);
    } else if (isObelisk) {
      drawFinalObeliskBackdropGlow(ctx, width, height, time);
    } else if (isStorm) {
      drawSunlightRays(ctx, width, height, time);
      ctx.save();
      const stormFlicker = 0.05 + 0.03 * Math.sin(time * 2.7) * Math.cos(time * 1.3);
      const stormLight = ctx.createRadialGradient(width * 0.25, height * 0.2, 16, width * 0.35, height * 0.35, Math.max(width, height) * 0.65);
      stormLight.addColorStop(0, `rgba(245, 190, 100, ${stormFlicker})`);
      stormLight.addColorStop(1, 'rgba(20, 10, 4, 0)');
      ctx.fillStyle = stormLight;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    } else {
      drawSunlightRays(ctx, width, height, time);
    }

    // Outer vignette to frame the chamber depth
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.22,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(8, 5, 3, 0.62)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  /**
   * Draws gentle animated desert sunlight shafts across the temple chamber.
   */
  function drawSunlightRays(ctx, width, height, time) {
    ctx.save();
    const rays = [
      { topX: 0.16, topW: 0.14, botX: 0.34, botW: 0.24, phase: 0, baseAlpha: 0.065 },
      { topX: 0.54, topW: 0.11, botX: 0.68, botW: 0.2, phase: 1.9, baseAlpha: 0.048 }
    ];

    for (let i = 0; i < rays.length; i++) {
      const r = rays[i];
      const pulse = r.baseAlpha + Math.sin(time * 0.65 + r.phase) * 0.014;
      const sway = Math.sin(time * 0.35 + r.phase) * width * 0.012;
      const grad = ctx.createLinearGradient(width * r.topX, 0, width * (r.botX + 0.1), height * 0.9);
      grad.addColorStop(0, `rgba(245, 214, 130, ${pulse})`);
      grad.addColorStop(0.65, `rgba(232, 200, 151, ${pulse * 0.4})`);
      grad.addColorStop(1, 'rgba(245, 214, 130, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(width * r.topX + sway, 0);
      ctx.lineTo(width * (r.topX + r.topW) + sway, 0);
      ctx.lineTo(width * (r.botX + r.botW) + sway * 1.4, height);
      ctx.lineTo(width * r.botX + sway * 1.4, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws cool subterranean arcane shafts for underground Level 3 (Forgotten Chamber).
   */
  function drawSubterraneanVaultGlow(ctx, width, height, time) {
    ctx.save();
    const glow = ctx.createRadialGradient(width * 0.42, height * 0.35, 30, width * 0.42, height * 0.45, Math.max(width, height) * 0.55);
    const pulse = 0.09 + Math.sin(time * 1.1) * 0.02;
    glow.addColorStop(0, `rgba(56, 189, 248, ${pulse})`);
    glow.addColorStop(0.55, 'rgba(212, 166, 74, 0.04)');
    glow.addColorStop(1, 'rgba(8, 12, 18, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  /**
   * Draws dramatic cyan and gilded gold radiant sanctum lighting for Level 5 (Final Obelisk).
   */
  function drawFinalObeliskBackdropGlow(ctx, width, height, time) {
    ctx.save();
    const cx = width * 0.52;
    const cy = height * 0.38;
    const halo = ctx.createRadialGradient(cx, cy, 24, cx, cy, Math.max(width, height) * 0.58);
    halo.addColorStop(0, `rgba(140, 228, 255, ${0.18 + Math.sin(time * 1.8) * 0.03})`);
    halo.addColorStop(0.4, 'rgba(245, 214, 130, 0.09)');
    halo.addColorStop(1, 'rgba(8, 12, 18, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  /**
   * Draws elaborate gilded sanctuary filigree, concentric obelisk stage halo rings,
   * and glowing rune conduits for Level 5 (Final Obelisk).
   */
  function drawFinalObeliskDetails(ctx, stages, gateUnlocked, time, particlesAllowed = true) {
    ctx.save();
    const cx = 580;
    const cy = 265;
    const completedCount = stages ? stages.filter((s) => s.completed).length : 0;
    const pillarAlpha = gateUnlocked ? 0.24 : 0.06 + completedCount * 0.05;

    // Ascending celestial energy pillar rising smoothly behind Final Obelisk rings
    const beamGrad = ctx.createLinearGradient(cx, cy - 170, cx, FLOOR_Y - 12);
    beamGrad.addColorStop(0, 'rgba(140, 228, 255, 0)');
    beamGrad.addColorStop(0.45, gateUnlocked ? `rgba(110, 231, 183, ${pillarAlpha})` : `rgba(140, 228, 255, ${pillarAlpha})`);
    beamGrad.addColorStop(1, 'rgba(245, 214, 130, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(cx - 44, cy - 170, 88, FLOOR_Y - cy + 158);

    // Three concentric golden & cyan arcane rings reflecting Stages 1..3 progress
    for (let ring = 0; ring < 3; ring++) {
      const radius = 58 + ring * 26;
      const active = ring < completedCount || gateUnlocked;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * (ring % 2 === 0 ? 0.32 : -0.24) + ring * 0.8);
      ctx.strokeStyle = active
        ? `rgba(140, 228, 255, ${0.52 + 0.18 * Math.sin(time * 3 + ring)})`
        : 'rgba(212, 166, 74, 0.24)';
      ctx.lineWidth = active ? 2.4 : 1.4;
      ctx.setLineDash(active ? [22, 10] : [10, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Golden sanctum keystone crest above beam
    ctx.strokeStyle = gateUnlocked ? '#6ee7b7' : PALETTE.goldBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 118);
    ctx.lineTo(cx + 18, cy - 92);
    ctx.lineTo(cx, cy - 66);
    ctx.lineTo(cx - 18, cy - 92);
    ctx.closePath();
    ctx.stroke();

    // Ascending celestial energy wisps in the Final Obelisk sanctum
    if (particlesAllowed) {
      for (let w = 0; w < 6; w++) {
        const progress = ((time * 0.28 + w * 0.17) % 1 + 1) % 1;
        const wx = cx + Math.sin(time * 1.4 + w * 1.2) * (54 + w * 10);
        const wy = cy + 90 - progress * 210;
        const wAlpha = Math.sin(progress * Math.PI) * (gateUnlocked ? 0.85 : 0.45);
        ctx.fillStyle = w % 2 === 0 ? `rgba(140, 228, 255, ${wAlpha})` : `rgba(245, 214, 130, ${wAlpha})`;
        ctx.beginPath();
        ctx.arc(wx, wy, 2.2 + (w % 2) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /**
   * Draws underground ceiling stone relief, ancient forgotten gears, wall carvings,
   * glowing cavern glyphs, and Auxiliary Cistern Conduit C <-> B.
   */
  function drawUndergroundForgottenDetails(ctx, auxConduit, auxSealed, time) {
    ctx.save();

    // 1. Carved underground stalactite ceiling teeth along upper lintel
    ctx.fillStyle = '#251a12';
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 90; x < STAGE_WIDTH - 90; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x - 16, 62);
      ctx.lineTo(x, 88);
      ctx.lineTo(x + 16, 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Forgotten bronze clockwork gear mechanism etched on rear wall behind Cistern C
    const gearX = 402;
    const gearY = 236;
    const spin = time * (auxConduit && auxConduit.isOpen ? 0.9 : 0.12);
    ctx.save();
    ctx.translate(gearX, gearY);
    ctx.rotate(spin);
    ctx.strokeStyle = auxSealed ? 'rgba(52, 211, 153, 0.45)' : 'rgba(212, 166, 74, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    for (let t = 0; t < 8; t++) {
      const a = (t * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a) * 41, Math.sin(a) * 41);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing cyan subterranean circuit glyphs connecting gear to Cistern C
    const pulse = 0.4 + Math.sin(time * 2.3) * 0.2;
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gearX, gearY + 38);
    ctx.lineTo(gearX, 318);
    ctx.stroke();

    // 3. Auxiliary Bronze Conduit connecting Cistern C (x=402) <-> Vessel B (x=845)
    if (auxConduit) {
      const pts = auxConduit.getPathPoints();
      const flowRate = auxConduit.flowRate || 0;
      const isFlowing = auxConduit.isOpen && !auxSealed && Math.abs(flowRate) > 0.01;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#5c4123';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = auxSealed
        ? 'rgba(52, 211, 153, 0.65)'
        : auxConduit.isOpen
          ? 'rgba(56, 189, 248, 0.85)'
          : 'rgba(212, 166, 74, 0.35)';
      ctx.lineWidth = isFlowing ? 3.5 : 2;
      ctx.stroke();

      if (isFlowing) {
        ctx.strokeStyle = '#e0f7ff';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 18]);
        ctx.lineDashOffset = -auxConduit.flowPhase;
        ctx.stroke();
        ctx.setLineDash([]);
        drawFlowBeadsAlongPath(ctx, pts, time, flowRate, 3);
      }
    }

    ctx.restore();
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
   * Draws distant background recessed sandstone alcoves, lattice vents, and wall glyphs
   * behind the playable middle-ground for depth without competing with gameplay silhouettes.
   */
  function drawBackgroundAlcoves(ctx, time) {
    ctx.save();
    const alcoves = [
      { x: 130, w: 170 },
      { x: 430, w: 170 },
      { x: 750, w: 170 }
    ];

    for (let i = 0; i < alcoves.length; i++) {
      const a = alcoves[i];
      const topY = 112;
      const botY = FLOOR_Y;
      const archR = a.w / 2;

      // Recessed chamber shadow & warm desert aperture at top
      ctx.beginPath();
      ctx.moveTo(a.x, botY);
      ctx.lineTo(a.x, topY + archR);
      ctx.arc(a.x + archR, topY + archR, archR, Math.PI, 0, false);
      ctx.lineTo(a.x + a.w, botY);
      ctx.closePath();

      const nicheGrad = ctx.createLinearGradient(0, topY, 0, botY);
      nicheGrad.addColorStop(0, 'rgba(139, 98, 61, 0.22)');
      nicheGrad.addColorStop(0.28, 'rgba(38, 25, 16, 0.52)');
      nicheGrad.addColorStop(1, 'rgba(15, 10, 6, 0.65)');
      ctx.fillStyle = nicheGrad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(212, 166, 74, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Sunlit lattice vent slats in the upper arch
      ctx.strokeStyle = 'rgba(232, 200, 151, 0.14)';
      ctx.lineWidth = 2;
      for (let sx = a.x + 34; sx <= a.x + a.w - 34; sx += 26) {
        ctx.beginPath();
        ctx.moveTo(sx, topY + 26);
        ctx.lineTo(sx, topY + 76);
        ctx.stroke();
      }
    }

    // Subtle distant glowing cyan wall cartouche glyphs on back piers
    const pierXs = [362, 668, 972];
    for (let p = 0; p < pierXs.length; p++) {
      const gx = pierXs[p];
      const pulse = 0.22 + 0.16 * Math.sin(time * 1.6 + p * 1.4);
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.lineWidth = 1.4;
      traceRoundedRect(ctx, gx - 14, 150, 28, 72, 14);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx, 174, 6, 0, Math.PI * 2);
      ctx.moveTo(gx - 7, 192);
      ctx.lineTo(gx + 7, 192);
      ctx.moveTo(gx, 198);
      ctx.lineTo(gx, 212);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws directional glowing water beads smoothly along a multi-segment pipe path.
   */
  function drawFlowBeadsAlongPath(ctx, points, time, flowRate, beadCount = 5) {
    if (!points || points.length < 2) {
      return;
    }
    const segLens = [];
    let totalLen = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const dx = points[i + 1].x - points[i].x;
      const dy = points[i + 1].y - points[i].y;
      const len = Math.hypot(dx, dy);
      segLens.push(len);
      totalLen += len;
    }
    if (totalLen <= 1) {
      return;
    }
    const dirSign = flowRate >= 0 ? 1 : -1;
    const baseTravel = ((time * 145 * dirSign) % totalLen + totalLen) % totalLen;
    ctx.fillStyle = '#e0f7ff';
    for (let b = 0; b < beadCount; b++) {
      let dist = (baseTravel + (b * totalLen) / beadCount) % totalLen;
      for (let s = 0; s < segLens.length; s++) {
        if (dist <= segLens[s]) {
          const t = segLens[s] > 0 ? dist / segLens[s] : 0;
          const bx = points[s].x + (points[s + 1].x - points[s].x) * t;
          const by = points[s].y + (points[s + 1].y - points[s].y) * t;
          ctx.beginPath();
          ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        dist -= segLens[s];
      }
    }
  }

  /**
   * Draws the ancient bronze-and-sandstone siphon pipe connecting Vessel A and Vessel B,
   * plus the temple's floor aqueduct link toward the Ancient Gate.
   */
  function drawSiphonConduits(ctx, siphon, isDripActive, time) {
    ctx.save();
    const isOpen = siphon ? siphon.isOpen : true;
    const flowRate = siphon ? siphon.flowRate : 0;
    const isFlowing = isOpen && Math.abs(flowRate) > 0.01;
    const conduitGlow = !isOpen
      ? 0.14
      : isFlowing
        ? 0.72 + Math.sin(time * 4.5) * 0.18
        : isDripActive
          ? 0.48 + Math.sin(time * 2.0) * 0.12
          : 0.34;

    // 1. Stone floor trench housing the Vessel A <-> Vessel B siphon pipe
    const trenchLeft = 175;
    const trenchRight = 815;
    const trenchY = siphon ? siphon.trenchY : FLOOR_Y + 21;

    ctx.fillStyle = '#140e09';
    ctx.fillRect(trenchLeft, trenchY - 6, trenchRight - trenchLeft, 12);
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.36)';
    ctx.lineWidth = 1;
    ctx.strokeRect(trenchLeft, trenchY - 6, trenchRight - trenchLeft, 12);

    // Subtle secondary floor glyph channel continuing from Vessel B toward Ancient Gate
    ctx.fillStyle = `rgba(56, 189, 248, ${conduitGlow * 0.48})`;
    ctx.fillRect(855, trenchY - 2, 190, 4);

    // 2. Articulated Siphon Pipe between Vessel A and Vessel B
    const points = siphon
      ? siphon.getPathPoints()
      : [
          { x: 196, y: FLOOR_Y - 50 },
          { x: 218, y: FLOOR_Y - 50 },
          { x: 218, y: trenchY },
          { x: 772, y: trenchY },
          { x: 772, y: FLOOR_Y - 50 },
          { x: 794, y: FLOOR_Y - 50 }
        ];

    // Outer sandstone/bronze pipe casing
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#6f4e28';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // Antique gold pipe highlight rim
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 8.5;
    ctx.stroke();

    // Dark recessed sight-glass core
    ctx.strokeStyle = '#092230';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Subtle glowing cyan fluid-network pulse along the siphon pipe
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${conduitGlow})`;
    ctx.shadowColor = PALETTE.blueCore;
    ctx.shadowBlur = isFlowing ? 14 : 7;
    ctx.lineWidth = isFlowing ? 4 : 2.6;
    ctx.stroke();

    // Animated directional cyan water dashes + beads when siphon is actively transferring
    if (isFlowing) {
      ctx.strokeStyle = 'rgba(224, 247, 255, 0.92)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([14, 24]);
      ctx.lineDashOffset = -(siphon ? siphon.flowPhase : 0);
      ctx.stroke();
      ctx.setLineDash([]);
      drawFlowBeadsAlongPath(ctx, points, time, flowRate, 5);
    }
    ctx.restore();

    // 3. Connection port flange collars at Vessel A and Vessel B
    const startPt = points[0];
    const endPt = points[points.length - 1];
    const flanges = [startPt, endPt];
    for (let f = 0; f < flanges.length; f++) {
      const pt = flanges[f];
      ctx.fillStyle = PALETTE.goldBright;
      traceRoundedRect(ctx, pt.x - 5, pt.y - 10, 10, 20, 3);
      ctx.fill();
      ctx.strokeStyle = PALETTE.goldDark;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glowing cyan connection jewel
      ctx.fillStyle = PALETTE.blueBright;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Bronze collar brackets along the horizontal siphon span
    const collarXs = [275, 425, 595, 735];
    for (let c = 0; c < collarXs.length; c++) {
      const cx = collarXs[c];
      ctx.fillStyle = PALETTE.goldMid;
      ctx.fillRect(cx - 4, trenchY - 7, 8, 14);
      ctx.strokeStyle = PALETTE.sandAbyss;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 4, trenchY - 7, 8, 14);
    }

    // 5. Network connection badge along the lower floor plinth
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let netText = isOpen ? 'SIPHON: OPEN (A ⟷ B)' : 'SIPHON: CLOSED';
    if (isFlowing) {
      netText = flowRate > 0 ? 'SIPHON: FLOWING A → B' : 'SIPHON: FLOWING B → A';
    }
    const netW = ctx.measureText(netText).width + 24;
    traceRoundedRect(ctx, 495 - netW / 2, STAGE_HEIGHT - 44, netW, 22, 11);
    ctx.fillStyle = isOpen ? 'rgba(18, 12, 8, 0.88)' : 'rgba(42, 22, 14, 0.9)';
    ctx.fill();
    ctx.strokeStyle = !isOpen
      ? 'rgba(212, 166, 74, 0.55)'
      : isFlowing
        ? 'rgba(140, 228, 255, 0.72)'
        : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = !isOpen ? PALETTE.goldBright : isFlowing ? '#e0f7ff' : PALETTE.blueBright;
    ctx.fillText(netText, 495, STAGE_HEIGHT - 32.5);

    ctx.restore();
  }

  /**
   * Draws middle-ground temple pillars, carved frieze, reserved station pads, and stone floor.
   */
  function drawChamberArchitecture(ctx, siphon, isDripActive, time) {
    // 1. Background recessed arches and wall glyphs
    drawBackgroundAlcoves(ctx, time);

    // 2. Upper carved temple lintel
    const lintelGrad = ctx.createLinearGradient(0, 18, 0, 66);
    lintelGrad.addColorStop(0, '#4d3421');
    lintelGrad.addColorStop(1, '#2b1d13');
    ctx.fillStyle = lintelGrad;
    ctx.fillRect(28, 18, STAGE_WIDTH - 56, 44);
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 18, STAGE_WIDTH - 56, 44);

    // Repeating geometric frieze carvings on lintel
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.28)';
    for (let x = 68; x < STAGE_WIDTH - 80; x += 48) {
      ctx.strokeRect(x, 29, 24, 22);
      ctx.beginPath();
      ctx.moveTo(x + 12, 32);
      ctx.lineTo(x + 19, 40);
      ctx.lineTo(x + 12, 48);
      ctx.lineTo(x + 5, 40);
      ctx.closePath();
      ctx.stroke();
    }

    // 3. Left and right flanking fluted sandstone columns with capitals and flickering braziers
    const pillarPositions = [22, STAGE_WIDTH - 70];
    for (let i = 0; i < pillarPositions.length; i++) {
      const px = pillarPositions[i];
      const pGrad = ctx.createLinearGradient(px, 0, px + 48, 0);
      pGrad.addColorStop(0, '#2a1c12');
      pGrad.addColorStop(0.48, '#66472e');
      pGrad.addColorStop(1, '#24180f');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px, 62, 48, FLOOR_Y - 62);
      ctx.strokeStyle = 'rgba(212, 166, 74, 0.28)';
      ctx.strokeRect(px, 62, 48, FLOOR_Y - 62);

      // Column capital & base blocks
      ctx.fillStyle = PALETTE.sandWarm;
      ctx.fillRect(px - 5, 62, 58, 14);
      ctx.fillRect(px - 5, FLOOR_Y - 16, 58, 16);
      ctx.strokeStyle = 'rgba(212, 166, 74, 0.4)';
      ctx.strokeRect(px - 5, 62, 58, 14);

      // Vertical fluting lines
      ctx.strokeStyle = 'rgba(18, 12, 8, 0.45)';
      ctx.beginPath();
      ctx.moveTo(px + 16, 78);
      ctx.lineTo(px + 16, FLOOR_Y - 18);
      ctx.moveTo(px + 32, 78);
      ctx.lineTo(px + 32, FLOOR_Y - 18);
      ctx.stroke();

      // Flickering arcane blue & antique gold brazier sconce
      const sconceY = 175;
      const flicker = Math.sin(time * 3.2 + i * 1.7) * 0.8;
      const glow = ctx.createRadialGradient(px + 24, sconceY, 2, px + 24, sconceY, 48);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      glow.addColorStop(0.55, 'rgba(212, 166, 74, 0.12)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px + 24, sconceY, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.goldMid;
      ctx.fillRect(px + 11, sconceY + 6, 26, 7);
      ctx.fillStyle = PALETTE.blueBright;
      ctx.beginPath();
      ctx.arc(px + 24, sconceY, 5.2 + flicker, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Clearly defined playable sandstone floor platform
    const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, STAGE_HEIGHT);
    floorGrad.addColorStop(0, '#5e422b');
    floorGrad.addColorStop(0.22, '#3d2a1b');
    floorGrad.addColorStop(1, '#17100a');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(20, FLOOR_Y, STAGE_WIDTH - 40, STAGE_HEIGHT - FLOOR_Y - 10);

    // Top gold floor edge trim defining the playable horizontal plane
    ctx.fillStyle = PALETTE.goldMid;
    ctx.fillRect(20, FLOOR_Y, STAGE_WIDTH - 40, 3);

    // Subtle carved floor tile perspective seams
    ctx.strokeStyle = 'rgba(20, 14, 9, 0.6)';
    ctx.lineWidth = 1.5;
    for (let x = 100; x < STAGE_WIDTH - 60; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y + 3);
      ctx.lineTo(x - 24, STAGE_HEIGHT - 10);
      ctx.stroke();
    }

    // 5. Reserved stone foundation pads marking each puzzle mechanism zone
    const stations = [145, 315, 580, 845, 1045];
    ctx.fillStyle = 'rgba(212, 166, 74, 0.25)';
    for (let s = 0; s < stations.length; s++) {
      ctx.fillRect(stations[s] - 46, FLOOR_Y + 4, 92, 4);
    }

    // 6. Siphon conduits and glowing floor aqueduct channel
    drawSiphonConduits(ctx, siphon, isDripActive, time);
  }

  /**
   * Draws subtle foreground depth framing and low desert floor haze without obstructing gameplay.
   */
  function drawForegroundDepthTrim(ctx, time) {
    ctx.save();
    // Subtle desert sand-mist shimmer along the lowest floor edge
    const mistAlpha = 0.055 + Math.sin(time * 0.9) * 0.015;
    const mistGrad = ctx.createLinearGradient(0, STAGE_HEIGHT - 44, 0, STAGE_HEIGHT);
    mistGrad.addColorStop(0, 'rgba(232, 200, 151, 0)');
    mistGrad.addColorStop(1, `rgba(232, 200, 151, ${mistAlpha})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(24, STAGE_HEIGHT - 44, STAGE_WIDTH - 48, 44);

    // Foreground shadow framing along extreme left/right/bottom chamber borders
    ctx.fillStyle = 'rgba(12, 8, 5, 0.55)';
    ctx.fillRect(0, 0, 18, STAGE_HEIGHT);
    ctx.fillRect(STAGE_WIDTH - 18, 0, 18, STAGE_HEIGHT);
    ctx.fillRect(0, STAGE_HEIGHT - 10, STAGE_WIDTH, 10);
    ctx.restore();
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
   * 1. Draws a visually distinct carved sandstone Clepsydra Water Vessel (Vessel A or Vessel B)
   * with visible stone interior, measurement markings, target line, and glowing cyan water.
   */
  function drawWaterVessel(ctx, vessel, time, tolerance, options = {}) {
    const reducedMotion = Boolean(options.reducedMotion);
    const particlesAllowed = options.particlesAllowed !== false;
    ctx.save();
    const centerX = vessel.x;
    const baseY = vessel.baseY;
    const outerW = vessel.width;
    const outerH = vessel.height;
    const pedestalH = 26;
    const outerX = centerX - outerW / 2;
    const outerY = baseY - pedestalH - outerH;
    const isVariantA = vessel.variant !== 'monolith';
    const fillRatio = vessel.waterLevel;
    const targetLevel = vessel.targetLevel !== undefined ? vessel.targetLevel : 0.5;
    const tol = tolerance !== undefined ? tolerance : 0.03;
    const diff = fillRatio - targetLevel;
    const matchState = Math.abs(diff) <= tol ? 'matched' : diff < 0 ? 'low' : 'high';
    const percent = Math.round(fillRatio * 100);
    const targetPercent = Math.round(targetLevel * 100);

    // 1. Soft glowing cyan aura behind the vessel
    const aura = ctx.createRadialGradient(centerX, outerY + outerH * 0.6, 12, centerX, outerY + outerH * 0.6, 100);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(centerX, outerY + outerH * 0.6, 100, 0, Math.PI * 2);
    ctx.fill();

    // 2. Stepped sandstone pedestal base (distinct silhouettes for Vessel A vs Vessel B)
    ctx.fillStyle = PALETTE.sandDark;
    ctx.fillRect(centerX - (isVariantA ? 52 : 58), baseY - 12, isVariantA ? 104 : 116, 12);
    ctx.fillStyle = PALETTE.sandMid;
    ctx.fillRect(centerX - 48, baseY - pedestalH, 96, 14);
    ctx.fillStyle = PALETTE.goldMid;
    ctx.fillRect(centerX - 54, baseY - pedestalH - 4, 108, 5);

    // 3. Carved outer sandstone container body
    const stoneGrad = ctx.createLinearGradient(outerX, outerY, outerX + outerW, outerY + outerH);
    stoneGrad.addColorStop(0, isVariantA ? '#b88a55' : '#a27444');
    stoneGrad.addColorStop(0.5, isVariantA ? '#885f39' : '#734e2c');
    stoneGrad.addColorStop(1, '#4c321d');
    ctx.fillStyle = stoneGrad;

    if (isVariantA) {
      // Vessel A: Carved Chalice Sandstone Container with side buttress handles
      traceRoundedRect(ctx, outerX, outerY, outerW, outerH, 14);
      ctx.fill();
      ctx.strokeStyle = PALETTE.goldMid;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Side carved stone handles/buttresses
      ctx.fillStyle = PALETTE.sandWarm;
      ctx.fillRect(outerX - 7, outerY + 34, 7, 56);
      ctx.fillRect(outerX + outerW, outerY + 34, 7, 56);
      ctx.strokeStyle = PALETTE.goldDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(outerX - 7, outerY + 34, 7, 56);
      ctx.strokeRect(outerX + outerW, outerY + 34, 7, 56);
    } else {
      // Vessel B: Tapered Sandstone Monolith Urn with horizontal bronze bands
      ctx.beginPath();
      ctx.moveTo(outerX + 8, outerY);
      ctx.lineTo(outerX + outerW - 8, outerY);
      ctx.lineTo(outerX + outerW, outerY + outerH);
      ctx.lineTo(outerX, outerY + outerH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.goldMid;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Decorative horizontal bronze-gold reinforcement bands
      ctx.fillStyle = PALETTE.goldDark;
      ctx.fillRect(outerX + 2, outerY + 48, outerW - 4, 6);
      ctx.fillRect(outerX + 1, outerY + 124, outerW - 2, 6);
    }

    // 4. Recessed cutaway interior chamber showing inside stone wall & glowing water
    const winX = outerX + 14;
    const winY = outerY + 18;
    const winW = outerW - 28;
    const winH = outerH - 34;

    traceRoundedRect(ctx, winX, winY, winW, winH, isVariantA ? 14 : 6);
    ctx.fillStyle = '#0c1821';
    ctx.fill();

    ctx.save();
    traceRoundedRect(ctx, winX + 2, winY + 2, winW - 4, winH - 4, isVariantA ? 12 : 4);
    ctx.clip();

    // Subtle carved stone ribs inside the dry upper cavity
    ctx.strokeStyle = 'rgba(201, 158, 103, 0.14)';
    ctx.lineWidth = 1;
    for (let ry = winY + 22; ry < winY + winH; ry += 22) {
      ctx.beginPath();
      ctx.moveTo(winX, ry);
      ctx.lineTo(winX + winW, ry);
      ctx.stroke();
    }

    // Water fill calculation
    const usableH = winH - 8;
    const waterH = usableH * fillRatio;
    const waterTopY = winY + winH - 4 - waterH;
    const wavePhaseOffset = isVariantA ? 0.4 : 2.5;
    const rawWaveAmp = 2.6 + (vessel.surfaceAgitation || 0) * 2.4;
    const waveAmp = reducedMotion ? rawWaveAmp * 0.25 : rawWaveAmp;
    const waveFreq = isVariantA ? 2.5 : 2.1;

    // Glowing cyan/blue water body with dual-harmonic wave motion
    const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, winY + winH);
    waterGrad.addColorStop(0, matchState === 'matched' ? '#b7f7e0' : '#9be7ff');
    waterGrad.addColorStop(0.18, '#38bdf8');
    waterGrad.addColorStop(0.7, '#0284c7');
    waterGrad.addColorStop(1, '#07486b');
    ctx.fillStyle = waterGrad;

    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX, waterTopY);
    for (let dx = 0; dx <= winW; dx += 5) {
      const wave =
        Math.sin(time * waveFreq + dx * 0.1 + wavePhaseOffset) * waveAmp +
        Math.cos(time * 3.8 - dx * 0.14 + wavePhaseOffset) * (waveAmp * 0.32);
      ctx.lineTo(winX + dx, waterTopY + wave);
    }
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.fill();

    // Bright distinguishable surface meniscus highlight
    ctx.strokeStyle = matchState === 'matched' ? '#d1fae5' : '#e0f7ff';
    ctx.lineWidth = matchState === 'matched' ? 2.6 : 2.2;
    ctx.shadowColor = matchState === 'matched' ? '#34d399' : PALETTE.blueCore;
    ctx.shadowBlur = matchState === 'matched' ? 12 : 8;
    ctx.beginPath();
    for (let dx = 0; dx <= winW; dx += 5) {
      const wave =
        Math.sin(time * waveFreq + dx * 0.1 + wavePhaseOffset) * waveAmp +
        Math.cos(time * 3.8 - dx * 0.14 + wavePhaseOffset) * (waveAmp * 0.32);
      if (dx === 0) ctx.moveTo(winX + dx, waterTopY + wave);
      else ctx.lineTo(winX + dx, waterTopY + wave);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Harmonic match shimmer sparkles across target zone when vessel water matches
    if (matchState === 'matched' && particlesAllowed) {
      ctx.fillStyle = 'rgba(209, 250, 229, 0.85)';
      for (let sp = 0; sp < 3; sp++) {
        const sx = winX + 12 + ((sp * 19 + time * 16) % Math.max(20, winW - 24));
        const sy = waterTopY + 3 + Math.sin(time * 4 + sp * 2) * 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle rising idle bubbles inside the glowing fluid (respects particle/motion settings)
    if (particlesAllowed) {
      ctx.fillStyle = 'rgba(224, 247, 255, 0.65)';
      for (let b = 0; b < 4; b++) {
        const progress = (time * (0.24 + b * 0.06) + b * 0.25 + wavePhaseOffset * 0.1) % 1;
        const by = winY + winH - 10 - progress * Math.max(10, waterH - 14);
        const bx = centerX - 16 + b * 11 + Math.sin(time * 2.8 + b) * 2.5;
        if (by > waterTopY + 7) {
          ctx.beginPath();
          ctx.arc(bx, by, 1.8 + (b % 2) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Target tolerance band and dashed equilibrium reference line across the window
    const targetY = winY + winH - 4 - usableH * targetLevel;
    const bandHalfH = usableH * tol;
    ctx.fillStyle = matchState === 'matched' ? 'rgba(52, 211, 153, 0.24)' : 'rgba(245, 214, 130, 0.14)';
    ctx.fillRect(winX + 2, targetY - bandHalfH, winW - 4, bandHalfH * 2);

    ctx.strokeStyle = matchState === 'matched' ? '#6ee7b7' : 'rgba(245, 214, 130, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(winX + 4, targetY);
    ctx.lineTo(winX + winW - 4, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();

    // Window frame & glass sheen
    traceRoundedRect(ctx, winX, winY, winW, winH, isVariantA ? 14 : 6);
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(winX + 7, winY + 14);
    ctx.lineTo(winX + 7, winY + winH - 14);
    ctx.stroke();

    // 5. Graduated measurement markings (25%, 50%, 75%) etched onto stone bezel
    const tickSideX = isVariantA ? winX + winW + 2 : winX - 10;
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.5;
    for (let q = 1; q <= 3; q++) {
      const ty = winY + winH - 4 - usableH * (q * 0.25);
      const tickLen = q === 2 ? 9 : 6;
      ctx.beginPath();
      ctx.moveTo(tickSideX, ty);
      ctx.lineTo(tickSideX + tickLen, ty);
      ctx.stroke();
    }

    // 6. Carved crown cap & Vessel A / B medallion badge
    ctx.fillStyle = PALETTE.goldMid;
    traceRoundedRect(ctx, outerX - 6, outerY - 8, outerW + 12, 12, 4);
    ctx.fill();

    // Vessel Letter Medallion (A or B)
    ctx.fillStyle = PALETTE.sandAbyss;
    ctx.beginPath();
    ctx.arc(centerX, outerY - 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 12px "Palatino Linotype", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(vessel.code || 'A', centerX, outerY - 1.5);

    // Clear percentage readout inside upper cavity or just above surface (color-coded by match state)
    const badgeY = Math.max(winY + 14, Math.min(winY + winH - 16, waterTopY - 13));
    ctx.fillStyle = 'rgba(11, 24, 34, 0.88)';
    traceRoundedRect(ctx, centerX - 24, badgeY - 9, 48, 18, 6);
    ctx.fill();
    ctx.strokeStyle =
      matchState === 'matched'
        ? '#34d399'
        : matchState === 'high'
          ? '#f87171'
          : 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = matchState === 'matched' ? '#6ee7b7' : matchState === 'high' ? '#fca5a5' : '#e0f7ff';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText(`${percent}%`, centerX, badgeY + 0.5);

    // Target indicator tag on top rim corner
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = '600 10px "Segoe UI", sans-serif';
    ctx.fillText(`T:${targetPercent}%`, centerX, outerY - 19);

    // Bottom plaque label
    drawElementLabel(ctx, centerX, baseY + 34, `${(vessel.label || 'VESSEL').toUpperCase()} • ${percent}%`);
    ctx.restore();
  }

  /**
   * 2. Draws the Tilting Balance Beam on a carved fulcrum pedestal.
   */
  /**
   * Draws the faceted glowing cyan crystal cluster (shared by seated & falling states).
   */
  function drawCrystalCluster(ctx, offsetX, offsetY, isWarning, isDanger, time, isShattered, options = {}) {
    const reducedMotion = Boolean(options.reducedMotion);
    const particlesAllowed = options.particlesAllowed !== false;
    ctx.save();
    ctx.translate(offsetX, offsetY);

    const dangerPulse = reducedMotion ? 0.38 : 0.32 + 0.2 * Math.sin(time * 9);
    const auraColor = isDanger
      ? `rgba(248, 113, 113, ${dangerPulse})`
      : isWarning
        ? 'rgba(252, 211, 77, 0.32)'
        : 'rgba(56, 189, 248, 0.34)';
    const aura = ctx.createRadialGradient(0, -4, 4, 0, -4, 68);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -4, 68, 0, Math.PI * 2);
    ctx.fill();

    // Flanking secondary shards
    ctx.fillStyle = isShattered ? 'rgba(248, 113, 113, 0.65)' : 'rgba(14, 165, 233, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-20, 20);
    ctx.lineTo(-26, -6);
    ctx.lineTo(-14, -20);
    ctx.lineTo(-8, 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isShattered ? 'rgba(252, 165, 165, 0.65)' : 'rgba(56, 189, 248, 0.78)';
    ctx.beginPath();
    ctx.moveTo(8, 18);
    ctx.lineTo(14, -18);
    ctx.lineTo(26, -4);
    ctx.lineTo(18, 22);
    ctx.closePath();
    ctx.fill();

    // Subtle crystal micro-rotation & glowing specular light sweep
    const subtleRot = isShattered || reducedMotion ? 0 : Math.sin(time * 1.45) * 0.042;
    ctx.rotate(subtleRot);

    // Main faceted spire
    const crysGrad = ctx.createLinearGradient(-16, -46, 16, 36);
    crysGrad.addColorStop(0, isShattered ? '#fee2e2' : '#e0f7ff');
    crysGrad.addColorStop(0.45, isShattered ? '#f87171' : '#38bdf8');
    crysGrad.addColorStop(1, isShattered ? '#7f1d1d' : '#0369a1');
    ctx.fillStyle = crysGrad;
    ctx.shadowColor = isDanger ? '#f87171' : PALETTE.blueCore;
    ctx.shadowBlur = isDanger ? 18 : 16;
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(18, -14);
    ctx.lineTo(13, 26);
    ctx.lineTo(0, 36);
    ctx.lineTo(-13, 26);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Crisp outer prismatic rim so crystal stays clearly visible against storm haze
    ctx.strokeStyle = isDanger
      ? 'rgba(254, 202, 202, 0.85)'
      : isWarning
        ? 'rgba(253, 230, 138, 0.8)'
        : 'rgba(224, 247, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Animated diagonal facet reflection sheen across the crystal prism
    if (!isShattered) {
      const sheenShift = reducedMotion ? 0 : Math.sin(time * 2.1) * 10;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(-6 + sheenShift * 0.3, -34);
      ctx.lineTo(4 + sheenShift * 0.3, -24);
      ctx.lineTo(-2 + sheenShift * 0.3, 18);
      ctx.lineTo(-10 + sheenShift * 0.3, 10);
      ctx.closePath();
      ctx.fill();
    }

    // Bright facet ridges & fragility fractures
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(0, 36);
    ctx.moveTo(-18, -14);
    ctx.lineTo(18, -14);
    ctx.stroke();

    ctx.strokeStyle = isDanger ? 'rgba(254, 202, 202, 0.92)' : 'rgba(7, 45, 68, 0.78)';
    ctx.lineWidth = isShattered ? 2.1 : 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(2, 3);
    ctx.lineTo(-5, 14);
    ctx.moveTo(3, -18);
    ctx.lineTo(11, -6);
    ctx.stroke();

    if (!isShattered && particlesAllowed) {
      for (let s = 0; s < 3; s++) {
        const ang = time * 1.6 + s * ((Math.PI * 2) / 3);
        const sx = Math.cos(ang) * 32;
        const sy = Math.sin(ang) * 11 - 6;
        ctx.fillStyle = isDanger ? '#fca5a5' : PALETTE.blueBright;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx + 3.5, sy);
        ctx.lineTo(sx, sy + 4);
        ctx.lineTo(sx - 3.5, sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /**
   * 2. Draws the Tilting Stone Balance Beam, Central Fulcrum, Tilt-Limit Arc,
   * and the Fragile Crystal Payload seated directly along the beam.
   */
  function drawBalanceAssembly(ctx, balanceSnapshot, time, options = {}) {
    const reducedMotion = Boolean(options.reducedMotion);
    const particlesAllowed = options.particlesAllowed !== false;
    ctx.save();

    const beam = balanceSnapshot
      ? balanceSnapshot.beam
      : { pivotX: 580, pivotY: 405, length: 260, thickness: 20, angle: 0, maxAngle: (15 * Math.PI) / 180 };
    const crystal = balanceSnapshot
      ? balanceSnapshot.crystal
      : { normalizedPos: 0, floatPhase: time * 2.4, floatAmplitude: 3.2, getLocalAnchor: () => ({ x: 0, y: -10 }) };
    const stability = balanceSnapshot
      ? balanceSnapshot.stability
      : { level: 'stable', label: 'STABLE', risk: 0, stabilityPercent: 100 };
    const angleDeg = balanceSnapshot ? balanceSnapshot.angleDegrees : 0;
    const tiltRatio = balanceSnapshot ? balanceSnapshot.tiltRatio : 0;

    const pivotX = beam.pivotX;
    const pivotY = beam.pivotY;
    const beamLen = beam.length;
    const beamH = beam.thickness;
    const isWarning = stability.level === 'warning' || stability.level === 'unstable';
    const isDanger = stability.level === 'critical' || stability.level === 'danger';

    // 1. Subtle curved tilt-limit gauge arc behind the pivot
    const arcRadius = beamLen * 0.48;
    ctx.save();
    ctx.strokeStyle = isDanger
      ? 'rgba(248, 113, 113, 0.45)'
      : isWarning
        ? 'rgba(252, 211, 77, 0.35)'
        : 'rgba(212, 166, 74, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    // Right limit arc & left limit arc
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, arcRadius, -beam.maxAngle, beam.maxAngle);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, arcRadius, Math.PI - beam.maxAngle, Math.PI + beam.maxAngle);
    ctx.stroke();
    ctx.setLineDash([]);

    // Red/amber limit stop ticks at maxAngle ends
    const limitAngles = [-beam.maxAngle, beam.maxAngle, Math.PI - beam.maxAngle, Math.PI + beam.maxAngle];
    ctx.strokeStyle = isDanger ? '#f87171' : 'rgba(245, 214, 130, 0.65)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < limitAngles.length; i++) {
      const a = limitAngles[i];
      ctx.beginPath();
      ctx.moveTo(pivotX + Math.cos(a) * (arcRadius - 7), pivotY + Math.sin(a) * (arcRadius - 7));
      ctx.lineTo(pivotX + Math.cos(a) * (arcRadius + 7), pivotY + Math.sin(a) * (arcRadius + 7));
      ctx.stroke();
    }
    ctx.restore();

    // 2. Stepped sandstone & bronze fulcrum pedestal
    ctx.fillStyle = PALETTE.sandDark;
    ctx.fillRect(pivotX - 54, FLOOR_Y - 12, 108, 12);
    ctx.fillStyle = PALETTE.sandMid;
    ctx.beginPath();
    ctx.moveTo(pivotX - 42, FLOOR_Y - 12);
    ctx.lineTo(pivotX + 42, FLOOR_Y - 12);
    ctx.lineTo(pivotX + 14, pivotY);
    ctx.lineTo(pivotX - 14, pivotY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Carved vertical bronze brace inside fulcrum
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pivotX, FLOOR_Y - 14);
    ctx.lineTo(pivotX, pivotY + 12);
    ctx.stroke();

    // 3. Rotating Stone Balance Beam + Attached Crystal Payload
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(beam.angle);

    // Main sandstone beam plank
    const beamGrad = ctx.createLinearGradient(-beamLen / 2, -beamH / 2, beamLen / 2, beamH / 2);
    beamGrad.addColorStop(0, '#785231');
    beamGrad.addColorStop(0.5, '#c99e67');
    beamGrad.addColorStop(1, '#785231');
    traceRoundedRect(ctx, -beamLen / 2, -beamH / 2, beamLen, beamH, 6);
    ctx.fillStyle = beamGrad;
    ctx.fill();
    ctx.strokeStyle = isDanger ? '#f87171' : isWarning ? '#fcd34d' : PALETTE.goldMid;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Stone balance graduations along top beam surface
    ctx.strokeStyle = 'rgba(20, 14, 9, 0.45)';
    ctx.lineWidth = 1.4;
    for (let tx = -beamLen * 0.36; tx <= beamLen * 0.36; tx += beamLen * 0.12) {
      ctx.beginPath();
      ctx.moveTo(tx, -beamH / 2 + 1);
      ctx.lineTo(tx, -beamH / 2 + 6);
      ctx.stroke();
    }

    // Glowing cyan/warning balance conduit inlay
    const conduitColor = isDanger ? '#f87171' : isWarning ? '#fcd34d' : PALETTE.blueCore;
    ctx.fillStyle = conduitColor;
    ctx.shadowColor = conduitColor;
    ctx.shadowBlur = isDanger ? 14 : 8;
    ctx.fillRect(-beamLen / 2 + 24, -2, beamLen - 48, 4);
    ctx.shadowBlur = 0;

    // Antique gold counterweight end-caps
    ctx.fillStyle = PALETTE.goldBright;
    traceRoundedRect(ctx, -beamLen / 2 - 4, -beamH / 2 - 4, 14, beamH + 8, 4);
    ctx.fill();
    traceRoundedRect(ctx, beamLen / 2 - 10, -beamH / 2 - 4, 14, beamH + 8, 4);
    ctx.fill();

    // 4. Crystal Payload seated directly on top of the beam (unless fallen off)
    if (!crystal.hasFallen) {
      const anchor = crystal.getLocalAnchor();
      const floatAmp = reducedMotion ? crystal.floatAmplitude * 0.25 : crystal.floatAmplitude;
      const floatOffset = Math.sin(crystal.floatPhase) * floatAmp;
      const vibAmp = reducedMotion ? 0 : isDanger ? 2.5 : isWarning ? 1.1 : 0;
      const jitterX = vibAmp > 0 ? Math.sin(time * 48) * vibAmp : 0;
      const jitterY = vibAmp > 0 ? Math.cos(time * 39) * vibAmp * 0.6 : 0;

      ctx.save();
      ctx.translate(anchor.x, anchor.y);

      // Soft glowing reflection pool projected onto beam cradle directly beneath crystal
      const poolColor = isDanger ? 'rgba(248, 113, 113, 0.32)' : isWarning ? 'rgba(252, 211, 77, 0.28)' : 'rgba(56, 189, 248, 0.34)';
      ctx.fillStyle = poolColor;
      traceEllipse(ctx, 0, -10, 24, 5);
      ctx.fill();

      // Antique-gold & sandstone contact cradle (firmly touching beam surface)
      ctx.fillStyle = PALETTE.sandDark;
      ctx.fillRect(-24, -8, 48, 8);
      ctx.fillStyle = PALETTE.goldMid;
      ctx.fillRect(-26, -11, 52, 4);
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, -11);
      ctx.lineTo(-26, -24);
      ctx.moveTo(20, -11);
      ctx.lineTo(26, -24);
      ctx.stroke();

      drawCrystalCluster(ctx, jitterX, -44 + floatOffset + jitterY, isWarning, isDanger, time, false, {
        reducedMotion,
        particlesAllowed
      });
      ctx.restore(); // end crystal anchor
    }
    ctx.restore(); // end rotated beam

    // If fallen off beam edge, render crystal free-falling / shattered in world space
    if (crystal.hasFallen) {
      ctx.save();
      ctx.translate(crystal.fallX, crystal.fallY);
      ctx.rotate(crystal.fallAngle);
      drawCrystalCluster(ctx, 0, -24, false, true, time, Boolean(crystal.hitFloor), {
        reducedMotion,
        particlesAllowed
      });
      ctx.restore();
    }

    // 5. Center pivot ring & glowing arcane fulcrum jewel (drawn above beam seam)
    ctx.fillStyle = PALETTE.goldMid;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isDanger ? '#fca5a5' : isWarning ? '#fde68a' : PALETTE.blueBright;
    ctx.shadowColor = isDanger ? '#f87171' : PALETTE.blueCore;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 6. Unrotated Tilt Angle & Crystal Stability Readout Pill
    const sign = angleDeg > 0 ? '+' : '';
    const statusText = `TILT: ${sign}${angleDeg.toFixed(1)}° • ${stability.label}`;
    ctx.font = '700 11px "Segoe UI", sans-serif';
    const pillW = ctx.measureText(statusText).width + 24;
    const pillX = pivotX - pillW / 2;
    const pillY = FLOOR_Y - 46;

    traceRoundedRect(ctx, pillX, pillY, pillW, 22, 11);
    ctx.fillStyle = isDanger
      ? 'rgba(127, 29, 29, 0.9)'
      : isWarning
        ? 'rgba(120, 53, 15, 0.88)'
        : 'rgba(15, 23, 34, 0.88)';
    ctx.fill();
    ctx.strokeStyle = isDanger
      ? '#f87171'
      : isWarning
        ? '#fcd34d'
        : tiltRatio > 0.1
          ? '#38bdf8'
          : '#34d399';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = isDanger ? '#fecaca' : isWarning ? '#fef3c7' : '#6ee7b7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, pivotX, pillY + 11.5);

    drawElementLabel(ctx, pivotX, FLOOR_Y + 34, 'TILTING BEAM & CRYSTAL');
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
   * 5. Draws the Ancient Temple Gate with sliding sandstone doors and unlocked portal glow.
   */
  function drawAncientGate(ctx, centerX, gate, time) {
    ctx.save();
    const gateW = 152;
    const gateH = 248;
    const leftX = centerX - gateW / 2;
    const topY = FLOOR_Y - gateH;
    const openProgress = gate ? gate.openProgress : 0;
    const isUnlocked = gate ? gate.isUnlocked : false;
    const unlockPulse = gate ? gate.unlockPulse : 0;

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
    ctx.strokeStyle = isUnlocked ? '#6ee7b7' : PALETTE.goldMid;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Stepped top crown lintel
    ctx.fillStyle = PALETTE.sandWarm;
    ctx.fillRect(leftX - 10, topY - 14, gateW + 20, 18);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(leftX - 10, topY - 14, gateW + 20, 18);

    // Glowing keystone rune above portal
    ctx.fillStyle = isUnlocked ? '#6ee7b7' : 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.arc(centerX, topY + 18, 5, 0, Math.PI * 2);
    ctx.fill();

    // Inner portal opening (clipped for sliding doors + portal vortex)
    const innerW = gateW - 44;
    const innerH = gateH - 52;
    const innerX = centerX - innerW / 2;
    const innerY = topY + 38;

    ctx.save();
    traceRoundedRect(ctx, innerX, innerY, innerW, innerH, 48);
    ctx.clip();

    // Radiant cyan & antique-gold sanctuary portal behind the doors
    const portalGrad = ctx.createRadialGradient(
      centerX,
      innerY + innerH * 0.52,
      6,
      centerX,
      innerY + innerH * 0.52,
      innerH * 0.62
    );
    if (openProgress > 0.02) {
      portalGrad.addColorStop(0, '#e0f7ff');
      portalGrad.addColorStop(0.35, '#38bdf8');
      portalGrad.addColorStop(0.75, '#0b4f6c');
      portalGrad.addColorStop(1, '#100c08');
    } else {
      portalGrad.addColorStop(0, '#18110c');
      portalGrad.addColorStop(1, '#120c08');
    }
    ctx.fillStyle = portalGrad;
    ctx.fillRect(innerX, innerY, innerW, innerH);

    // Animated swirling sanctuary light rings + radial portal rays visible once doors begin opening
    if (openProgress > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(224, 247, 255, ${0.42 * openProgress})`;
      ctx.lineWidth = 2;
      for (let ray = 0; ray < 4; ray++) {
        const ang = (ray / 4) * Math.PI * 2 + time * 0.65;
        ctx.beginPath();
        ctx.moveTo(centerX, innerY + innerH * 0.52);
        ctx.lineTo(
          centerX + Math.cos(ang) * innerW * 0.55 * openProgress,
          innerY + innerH * 0.52 + Math.sin(ang) * innerH * 0.42 * openProgress
        );
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = `rgba(224, 247, 255, ${0.55 * openProgress})`;
      ctx.lineWidth = 1.6;
      for (let r = 0; r < 3; r++) {
        const rad = 14 + ((time * 24 + r * 18) % 52);
        ctx.beginPath();
        ctx.arc(centerX, innerY + innerH * 0.52, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Left and right sliding stone door panels
    const slideOffset = openProgress * (innerW / 2 + 2);
    const halfW = innerW / 2;
    const sealY = innerY + innerH * 0.48;
    const pulse = 0.65 + 0.35 * Math.sin(time * 2);

    // Left door leaf
    ctx.fillStyle = '#241810';
    ctx.fillRect(innerX - slideOffset, innerY, halfW, innerH);
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(innerX - slideOffset, innerY, halfW, innerH);

    // Right door leaf
    ctx.fillRect(centerX + slideOffset, innerY, halfW, innerH);
    ctx.strokeRect(centerX + slideOffset, innerY, halfW, innerH);

    // Etched mechanical rune bars glowing along door leaves
    const runeColor = isUnlocked ? '#6ee7b7' : `rgba(56, 189, 248, ${0.45 * pulse})`;
    ctx.fillStyle = runeColor;
    for (let rk = 0; rk < 3; rk++) {
      const ry = innerY + 34 + rk * 42;
      ctx.fillRect(innerX - slideOffset + 12, ry, Math.max(4, halfW - 24), 3);
      ctx.fillRect(centerX + slideOffset + 12, ry, Math.max(4, halfW - 24), 3);
    }

    // Split glowing glyph seal attached to the two door leaves
    ctx.strokeStyle = isUnlocked ? '#6ee7b7' : `rgba(140, 228, 255, ${0.75 * pulse})`;
    ctx.lineWidth = 2.2;
    // Left half of seal
    ctx.beginPath();
    ctx.arc(centerX - slideOffset, sealY, 22, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    // Right half of seal
    ctx.beginPath();
    ctx.arc(centerX + slideOffset, sealY, 22, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.restore();

    // Mechanical bronze locking latches on side jambs retracting smoothly when gate opens
    const latchShift = openProgress * 16;
    ctx.fillStyle = isUnlocked ? '#6ee7b7' : PALETTE.goldBright;
    ctx.fillRect(leftX + 4 - latchShift, innerY + innerH * 0.38, 16, 10);
    ctx.fillRect(leftX + gateW - 20 + latchShift, innerY + innerH * 0.38, 16, 10);

    // Outer portal arch border
    traceRoundedRect(ctx, innerX, innerY, innerW, innerH, 48);
    ctx.strokeStyle = isUnlocked ? '#6ee7b7' : PALETTE.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Expanding unlock shockwave ring
    if (unlockPulse > 0) {
      ctx.strokeStyle = `rgba(110, 231, 183, ${unlockPulse})`;
      ctx.lineWidth = 3 * unlockPulse;
      ctx.beginPath();
      ctx.arc(centerX, innerY + innerH * 0.48, 36 + (1 - unlockPulse) * 85, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sanctuary threshold portal glow spilled across temple floor as gate opens
    if (openProgress > 0.05) {
      const floorGlow = ctx.createRadialGradient(centerX, FLOOR_Y - 2, 4, centerX, FLOOR_Y - 2, 86);
      floorGlow.addColorStop(0, `rgba(140, 228, 255, ${0.42 * openProgress})`);
      floorGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = floorGlow;
      traceEllipse(ctx, centerX, FLOOR_Y - 2, 82, 14);
      ctx.fill();
    }

    drawElementLabel(ctx, centerX, FLOOR_Y + 34, isUnlocked ? 'GATE UNLOCKED' : 'ANCIENT GATE');
    ctx.restore();
  }

  /**
   * Renders the atmospheric sandstone temple sanctuary behind menu screens,
   * featuring rotating antique-gold glyph rings, columns, and ambient motes.
   */
  function renderMenuBackdrop(ctx, options) {
    const { width, height, elapsedTime, dustMotes, particlesEnabled, reducedMotion } = options;
    const animTime = reducedMotion ? elapsedTime * 0.2 : elapsedTime;

    // 1. Reuse the sandstone chamber backdrop
    drawTempleBackdrop(ctx, width, height, animTime);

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
    ctx.rotate(animTime * 0.06);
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
    ctx.rotate(-animTime * 0.14);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 0.76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Floating dust motes and arcane sparks (respects Settings & Reduced Motion toggle)
    if (particlesEnabled !== false && !reducedMotion) {
      drawDustMotes(ctx, dustMotes, width, height, animTime);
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
   * Draws the overhead sandstone & bronze drip spout above Vessel A with active/inactive state.
   */
  function drawDripSpout(ctx, dripper, time) {
    if (!dripper) {
      return;
    }

    ctx.save();
    const x = dripper.x;
    const nozzleY = dripper.y;
    const isActive = dripper.isActive;

    // Horizontal stone aqueduct arm extending from left pillar
    ctx.fillStyle = PALETTE.sandMid;
    ctx.fillRect(68, nozzleY - 46, x - 56, 20);
    ctx.strokeStyle = PALETTE.goldMid;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(68, nozzleY - 46, x - 56, 20);

    // Downward bronze nozzle housing
    ctx.fillStyle = PALETTE.goldDark;
    ctx.beginPath();
    ctx.moveTo(x - 16, nozzleY - 26);
    ctx.lineTo(x + 16, nozzleY - 26);
    ctx.lineTo(x + 8, nozzleY);
    ctx.lineTo(x - 8, nozzleY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Active / Inactive valve jewel on spout housing
    const jewelY = nozzleY - 14;
    if (isActive) {
      const pulse = 0.75 + 0.25 * Math.sin(time * 5);
      const glow = ctx.createRadialGradient(x, jewelY, 2, x, jewelY, 22);
      glow.addColorStop(0, `rgba(56, 189, 248, ${0.55 * pulse})`);
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, jewelY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.blueBright;
    } else {
      ctx.fillStyle = '#6b4e35';
    }
    ctx.beginPath();
    ctx.arc(x, jewelY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Pending pendant droplet forming at nozzle tip while active
    if (isActive && dripper.nozzleCharge > 0.15) {
      const r = 1.8 + dripper.nozzleCharge * 2.8;
      ctx.fillStyle = PALETTE.blueBright;
      ctx.shadowColor = PALETTE.blueCore;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, nozzleY + r, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Compact Active / Stopped badge beside spout
    const badgeText = isActive ? 'DRIP: ACTIVE' : 'DRIP: STOPPED';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    const bw = ctx.measureText(badgeText).width + 18;
    const bx = x + 22;
    const by = nozzleY - 26;
    traceRoundedRect(ctx, bx, by, bw, 20, 10);
    ctx.fillStyle = isActive ? 'rgba(11, 79, 108, 0.88)' : 'rgba(28, 19, 13, 0.88)';
    ctx.fill();
    ctx.strokeStyle = isActive ? PALETTE.blueCore : 'rgba(212, 166, 74, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isActive ? '#e0f7ff' : PALETTE.sandHighlight;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw / 2, by + 10.5);

    ctx.restore();
  }

  /**
   * Draws individual falling glowing cyan water droplets.
   */
  function drawDroplets(ctx, droplets) {
    if (!droplets || droplets.length === 0) {
      return;
    }

    ctx.save();
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      ctx.globalAlpha = d.alpha;

      // Faint trailing wake above falling droplet
      ctx.strokeStyle = 'rgba(155, 231, 255, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.radius * 2.1);
      ctx.lineTo(d.x, d.y - d.radius * 4.2);
      ctx.stroke();

      ctx.shadowColor = PALETTE.blueCore;
      ctx.shadowBlur = 8;
      ctx.fillStyle = PALETTE.blueBright;

      // Teardrop silhouette
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.radius * 1.8);
      ctx.quadraticCurveTo(d.x + d.radius * 1.15, d.y, d.x, d.y + d.radius);
      ctx.quadraticCurveTo(d.x - d.radius * 1.15, d.y, d.x, d.y - d.radius * 1.8);
      ctx.closePath();
      ctx.fill();

      // Specular glint highlight inside droplet
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(d.x - d.radius * 0.25, d.y - d.radius * 0.2, Math.max(1, d.radius * 0.32), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws surface splash ripples and micro-droplets on droplet impact.
   */
  function drawSplashes(ctx, splashes) {
    if (!splashes || splashes.length === 0) {
      return;
    }

    ctx.save();
    for (let i = 0; i < splashes.length; i++) {
      const s = splashes[i];
      const progress = s.age / s.duration;
      const alpha = Math.max(0, 1 - progress);

      // Expanding dual surface ripple ellipses
      ctx.strokeStyle = `rgba(224, 247, 255, ${alpha * 0.9})`;
      ctx.lineWidth = 1.8;
      traceEllipse(ctx, s.x, s.y, 6 + progress * 22, 2 + progress * 4);
      ctx.stroke();

      ctx.strokeStyle = `rgba(155, 231, 255, ${alpha * 0.55})`;
      ctx.lineWidth = 1.2;
      traceEllipse(ctx, s.x, s.y, 3 + progress * 30, 1.5 + progress * 5.2);
      ctx.stroke();

      // Arcing splash micro-drops
      ctx.fillStyle = `rgba(155, 231, 255, ${alpha})`;
      for (let p = 0; p < s.particles.length; p++) {
        const part = s.particles[p];
        const px = s.x + part.vx * s.age;
        const py = s.y + part.vy * s.age + 180 * s.age * s.age;
        ctx.beginPath();
        ctx.arc(px, py, part.size * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Draws subtle wind-carved erosion streaks and sand drifts on exposed temple masonry.
   */
  function drawTempleErosion(ctx, windSnap) {
    if (!windSnap || !windSnap.enabled || windSnap.erosionLevel <= 0.005) {
      return;
    }

    ctx.save();
    const wear = windSnap.erosionLevel;

    // Subtle horizontal sand-scour marks on upper lintel & flanking columns
    ctx.strokeStyle = `rgba(232, 200, 151, ${0.06 + wear * 0.14})`;
    ctx.lineWidth = 1.2;
    const scourPoints = [
      { x: 34, y: 88, len: 24 },
      { x: 38, y: 245, len: 20 },
      { x: 1134, y: 110, len: 24 },
      { x: 1136, y: 270, len: 22 },
      { x: 190, y: 54, len: 46 },
      { x: 760, y: 50, len: 52 }
    ];
    for (let i = 0; i < scourPoints.length; i++) {
      const sp = scourPoints[i];
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x + sp.len * (0.4 + wear * 0.6), sp.y);
      ctx.stroke();
    }

    // Gentle wind-blown sand drifts at the inner bases of flanking pillars (non-interactive corners)
    const driftH = 4 + wear * 10;
    const driftW = 24 + wear * 28;
    ctx.fillStyle = `rgba(201, 158, 103, ${0.18 + wear * 0.24})`;

    // Left pillar base drift
    ctx.beginPath();
    ctx.moveTo(70, FLOOR_Y);
    ctx.quadraticCurveTo(70 + driftW * 0.45, FLOOR_Y - driftH, 70 + driftW, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Right pillar base drift
    ctx.beginPath();
    ctx.moveTo(STAGE_WIDTH - 70, FLOOR_Y);
    ctx.quadraticCurveTo(STAGE_WIDTH - 70 - driftW * 0.45, FLOOR_Y - driftH, STAGE_WIDTH - 70 - driftW, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws animated desert sand particles and gust bursts moving across the chamber.
   */
  function drawSandParticles(ctx, windSnap, options = {}) {
    if (!windSnap || !windSnap.enabled || !windSnap.particles) {
      return;
    }

    const reducedMotion = Boolean(options.reducedMotion);
    const particlesAllowed = options.particlesAllowed !== false && !reducedMotion;

    ctx.save();
    const { particles, strength, direction, phase, mode } = windSnap;
    const isSubterranean = mode === 'subterranean';
    const isStorm = mode === 'storm';
    const isGust = phase === 'gust';

    // Subtle haze sweep during active gusts (cool mist underground, thick ochre veil during storm gusts)
    if (isGust && strength > 0.35) {
      ctx.fillStyle = isSubterranean
        ? `rgba(56, 189, 248, ${(strength - 0.35) * 0.06})`
        : isStorm
          ? `rgba(217, 150, 62, ${(strength - 0.35) * 0.13})`
          : `rgba(212, 166, 74, ${(strength - 0.35) * 0.09})`;
      ctx.fillRect(20, 62, STAGE_WIDTH - 40, FLOOR_Y - 62);
    }

    const dir = Math.abs(direction) > 0.05 ? Math.sign(direction) : 1;

    // Sweeping wind streamlines during warning / gust bursts (kept subtle even under Reduced Motion for readability)
    if ((isGust || phase === 'warning') && strength > 0.25) {
      const waveAlpha = isGust ? (isStorm ? 0.28 : 0.22) + strength * 0.14 : 0.11;
      ctx.strokeStyle = isSubterranean
        ? `rgba(140, 228, 255, ${waveAlpha})`
        : `rgba(245, 214, 130, ${waveAlpha})`;
      ctx.lineWidth = isGust ? 1.8 : 1.1;
      const offsetShift = reducedMotion
        ? 0
        : ((windSnap.particles[0] ? windSnap.particles[0].x : 0) % 240) * dir;
      const bandCount = isStorm ? 4 : 3;
      const ySlope = isStorm && isGust ? dir * 10 : 0;
      for (let w = 0; w < bandCount; w++) {
        const yBase = 135 + w * 98;
        const startX = 70 + w * 110 + offsetShift * 0.25;
        ctx.beginPath();
        ctx.moveTo(startX, yBase);
        ctx.quadraticCurveTo(startX + dir * 95, yBase - 14 + ySlope * 0.4, startX + dir * 190, yBase + 6 + ySlope);
        ctx.stroke();
      }
    }

    if (particlesAllowed) {
      const streakLen = isGust ? (isStorm ? 22 + strength * 34 : 15 + strength * 30) : 3 + strength * 9;
      ctx.lineCap = 'round';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const alpha = Math.min(0.85, p.alpha * (0.55 + strength * 0.85));
        if (isSubterranean) {
          ctx.strokeStyle = isGust
            ? `rgba(155, 231, 255, ${alpha * 0.9})`
            : `rgba(201, 158, 103, ${alpha * 0.7})`;
        } else {
          ctx.strokeStyle = isGust
            ? `rgba(245, 214, 130, ${alpha})`
            : `rgba(232, 200, 151, ${alpha * 0.8})`;
        }
        ctx.lineWidth = p.size * (isGust ? 0.95 : 0.75);

        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(
          p.x - dir * streakLen * p.speedFactor,
          p.y - strength * (isStorm ? 4.2 : 2)
        );
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Draws celebratory gold & cyan ember sparks bursting from the unlocked gate / Final Obelisk.
   */
  function drawVictoryParticles(ctx, particles) {
    if (!particles || particles.length === 0) {
      return;
    }
    ctx.save();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const lifeRatio = Math.max(0, 1 - p.age / Math.max(0.1, p.life));
      ctx.globalAlpha = lifeRatio * 0.92;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * lifeRatio), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Updates the Fragile Crystal's interactive hitbox to match its rotated world anchor on the beam.
   */
  function syncCrystalHitbox(balanceSnapshot) {
    if (!balanceSnapshot || !balanceSnapshot.crystalWorld) return;
    const crystalObj = INTERACTIVE_OBJECTS.find((o) => o.id === 'fragile-crystal');
    if (!crystalObj) return;
    const cx = balanceSnapshot.crystalWorld.x;
    const cy = balanceSnapshot.crystalWorld.y - 44;
    crystalObj.x = cx - 44;
    crystalObj.y = cy - 58;
    crystalObj.w = 88;
    crystalObj.h = 110;
    crystalObj.centerX = cx;
    crystalObj.centerY = cy;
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
      clepsydra,
      balance,
      wind,
      settings,
      selectedObjectId,
      hoveredObjectId,
      inputAxes,
      pulses,
      interactionBanner
    } = state;

    // Resolve Vessel A, Vessel B, Dripper, Siphon, Gate, Droplets, Splashes, BalanceSystem, and Wind
    const network = clepsydra ? clepsydra.getSnapshot() : null;
    const balanceSnap = balance ? balance.getSnapshot() : null;
    const windSnap = wind ? wind.getSnapshot() : null;
    if (balanceSnap) {
      syncCrystalHitbox(balanceSnap);
    }

    const vesselA = network
      ? network.vesselA
      : { x: 145, baseY: FLOOR_Y, width: 94, height: 184, code: 'A', label: 'Vessel A', variant: 'chalice', waterLevel: vessels.left, targetLevel: 0.5 };
    const vesselB = network
      ? network.vesselB
      : { x: 845, baseY: FLOOR_Y, width: 96, height: 184, code: 'B', label: 'Vessel B', variant: 'monolith', waterLevel: vessels.right, targetLevel: 0.5 };
    const siphon = network ? network.siphon : null;
    const dripper = network ? network.dripper : null;
    const gate = network ? network.gate : null;
    const tolerance = network ? network.tolerance : 0.03;
    const droplets = network ? network.droplets : [];
    const splashes = network ? network.splashes : [];
    const isDripActive = network ? network.isDripActive : false;

    const theme =
      state.levelTheme ||
      (state.level === 3 ? 'underground' : state.level === 4 ? 'storm' : state.level === 5 ? 'obelisk' : 'surface');
    const isUnderground = theme === 'underground';
    const isObelisk = theme === 'obelisk';
    const reducedMotion = Boolean(settings && settings.reducedMotion);
    const particlesAllowed = (!settings || settings.particlesEnabled !== false) && !reducedMotion;
    const animTime = reducedMotion ? elapsedTime * 0.2 : elapsedTime;

    // 1. Draw full-bleed sandstone / themed backdrop and floating dust motes
    drawTempleBackdrop(ctx, width, height, animTime, theme);
    if (particlesAllowed) {
      drawDustMotes(ctx, dustMotes, width, height, animTime);
    }

    // 2. Fit the 1200x640 virtual temple stage cleanly inside the canvas
    const scale = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT);
    const offsetX = (width - STAGE_WIDTH * scale) / 2;
    const offsetY = (height - STAGE_HEIGHT * scale) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 3. Draw temple architecture, stone floor, siphon connection, and themed chamber accents
    drawChamberArchitecture(ctx, siphon, isDripActive, animTime);
    if (isUnderground || (network && network.hasThirdReservoir)) {
      drawUndergroundForgottenDetails(
        ctx,
        network ? network.auxConduit : null,
        Boolean(network && network.auxSealed),
        animTime
      );
    }
    if (isObelisk) {
      drawFinalObeliskDetails(
        ctx,
        network ? network.stages : null,
        Boolean(gate && gate.isUnlocked),
        animTime,
        particlesAllowed
      );
    }
    drawTempleErosion(ctx, windSnap);

    // 4. Draw Vessel A, Obelisk, optional Cistern C, Tilting Beam + Crystal, Vessel B, and Ancient Gate
    const visualOpts = { reducedMotion, particlesAllowed };
    drawWaterVessel(ctx, vesselA, animTime, tolerance, visualOpts);
    drawDripSpout(ctx, dripper, animTime);
    drawDroplets(ctx, droplets);
    drawSplashes(ctx, splashes);

    drawObelisk(ctx, 315, animTime);
    if (network && network.hasThirdReservoir && network.vesselC) {
      drawWaterVessel(ctx, network.vesselC, animTime, tolerance, visualOpts);
    }
    drawBalanceAssembly(ctx, balanceSnap, animTime, visualOpts);
    drawWaterVessel(ctx, vesselB, animTime, tolerance, visualOpts);
    drawAncientGate(ctx, 1045, gate, animTime);

    // 5. Draw desert wind / cavern draft & victory celebration particles across the chamber
    if (windSnap && windSnap.enabled) {
      drawSandParticles(ctx, windSnap, visualOpts);
    }
    if (particlesAllowed && state.victoryParticles && state.victoryParticles.length > 0) {
      drawVictoryParticles(ctx, state.victoryParticles);
    }

    // 6. Draw interactive hover/focus brackets, pulses, and interaction prompt
    const activeObjects =
      network && network.hasThirdReservoir
        ? [
            ...INTERACTIVE_OBJECTS,
            {
              id: 'reservoir-c',
              name: 'Cistern C',
              hint: 'Click or press T to open Auxiliary Conduit (C ↔ B)',
              x: 364,
              y: 332,
              w: 76,
              h: 190,
              centerX: 402,
              centerY: 425
            }
          ]
        : INTERACTIVE_OBJECTS;
    for (let i = 0; i < activeObjects.length; i++) {
      const obj = activeObjects[i];
      const isSelected = obj.id === selectedObjectId;
      const isHovered = obj.id === hoveredObjectId;
      if (isSelected || isHovered) {
        drawObjectHighlight(ctx, obj, isSelected, isHovered, inputAxes, animTime);
      }
    }

    drawPulseEffects(ctx, pulses);
    drawInteractionBanner(ctx, interactionBanner);

    // 6. Foreground framing & subtle floor sand haze
    drawForegroundDepthTrim(ctx, animTime);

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
