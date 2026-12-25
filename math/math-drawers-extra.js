/* ============================================================================
 * kapushenoy.com/math — Living Math Studio v5 Extra Dual-Reality Drawers
 * Modules 13 through 24:
 *   13. cross       — Aircraft Engine Torque Wrench & 3D r x F Parallelogram
 *   14. complex     — Phased-Array Radar Beam Steering & Argand Multiplication
 *   15. bayes       — 100-Aircraft Fault Fleet & Proportional Bayes Rectangle
 *   16. markov      — CubeSat Power State Machine & Equilibrium Convergence
 *   17. svd         — 16x16 Exact Jacobi SVD Satellite Image & Spectrum
 *   18. conv        — Quadcopter IMU Signal & Live Sliding Kernel Convolution
 *   19. vectorfield — Wind-Tunnel Streamlines, Paddlewheel Probe, Div & Curl
 *   20. bode        — Acoustic dB SPL Meter & Interactive Log/Lin Bode Plot
 *   21. resonance   — Suspension Bridge Shaker, Acoustic Beats & FRF Curve
 *   22. bezier      — De Casteljau Airfoil CAD Lofting & Bernstein Basis
 *   23. linprog     — Cargo Airline Bay Packing & 2D Feasible Corner Polygon
 *   24. montecarlo  — Rocket Drone-Ship Dispersion & Live Pi Convergence
 *
 * Exports: window.MathExtraDrawers = { DRAWERS, handleDrag, runAction, resetAnim }
 * Aesthetic: 880x470 logical space, Day Mode & B4 Obsidian Night via P palette,
 *            Geist Mono telemetry pills, 12px rounded panels, direct-drag handles.
 * ============================================================================ */

window.MathExtraDrawers = (function () {
  'use strict';

  const FONT_MONO = '"Geist Mono", ui-monospace, monospace';

  function isLive(state) {
    return Boolean(state && (!state.reduceMotion || state.userPlayOverride) && !state.paused);
  }

  function speedOf(api) {
    if (api && typeof api.getSpeed === 'function') {
      const s = Number(api.getSpeed());
      return Number.isFinite(s) && s > 0 ? s : 1;
    }
    return (api && api.state && Number.isFinite(api.state.speed)) ? api.state.speed : 1;
  }

  function safeFX(api) {
    return (api && api.stageFX) ? api.stageFX : {
      drawFlowDots() {},
      drawHoverPulse() {},
      triggerBurst() {}
    };
  }

  function panelFrame(ctx, rect, P, roundRect, fillBgAlt) {
    if (fillBgAlt) {
      ctx.fillStyle = P.bgAlt;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
      ctx.fill();
    }
    ctx.strokeStyle = P.gridBold;
    ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.stroke();
  }

  /* ==========================================================================
   * 13. CROSS PRODUCT: AIRCRAFT ENGINE TORQUE WRENCH <-> 3D PARALLELOGRAM
   * ========================================================================== */
  function drawCross(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawHandle, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;
    const rLen = clamp(Number(p.rLen) || 0.6, 0.2, 1.0);
    const fMag = clamp(Number(p.fMag) || 60, 10, 100);
    const deg = clamp(Number(p.deg) || 0, 0, 180);
    const rad = (deg * Math.PI) / 180;

    const sinT = Math.sin(rad);
    const cosT = Math.cos(rad);
    const fPerp = fMag * sinT;
    const fPar = fMag * cosT;
    const tau = rLen * fMag * sinT; // N·m (0 .. 100)
    const tauNorm = clamp(tau / 100, 0, 1);

    if (typeof state.anim.crossBoltAng !== 'number' || !Number.isFinite(state.anim.crossBoltAng)) {
      state.anim.crossBoltAng = 0;
    }
    if (isLive(state)) {
      state.anim.crossBoltAng += (tau / 100) * 0.055 * speedOf(api);
    }

    const rWrench = { x: 24, y: 18, w: 432, h: H - 36 };
    const r3D     = { x: 474, y: 18, w: W - 498, h: 318 };
    const rGauge  = { x: 474, y: 352, w: W - 498, h: 100 };

    // --- LEFT PANEL: AIRCRAFT ENGINE HEX BOLT + TORQUE WRENCH ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rWrench.x, rWrench.y, rWrench.w, rWrench.h, 12);
    ctx.fill();
    roundRect(ctx, rWrench.x, rWrench.y, rWrench.w, rWrench.h, 12);
    ctx.clip();

    const bx = rWrench.x + 104;
    const by = rWrench.y + 246;
    const rPx = 54 + rLen * 150;
    const gx = bx + rPx;
    const gy = by;
    const fPx = 26 + (fMag / 100) * 86;
    const fxEnd = gx + cosT * fPx;
    const fyEnd = gy - sinT * fPx;

    setMap({ gx, gy, minFpx: 26, maxFpx: 112 });

    // Engine flange concentric ring & mounting rivets
    ctx.strokeStyle = P.gridBold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexA(P.subtle, 0.25);
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(bx, by, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.fillStyle = P.gridBold;
      ctx.beginPath();
      ctx.arc(bx + Math.cos(a) * 62, by + Math.sin(a) * 62, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Torque intensity glow around hex bolt
    const tauCol = tau < 5 ? P.coral : (sinT > 0.96 ? P.emerald : P.amber);
    if (tauNorm > 0.03) {
      const pulse = 0.88 + 0.12 * Math.sin(state.anim.t * 4);
      ctx.fillStyle = hexA(tauCol, (0.10 + tauNorm * 0.24) * pulse);
      ctx.beginPath();
      ctx.arc(bx, by, 30 + tauNorm * 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Torque wrench metallic beam & handle
    ctx.save();
    ctx.fillStyle = P.dark ? '#2A2A2E' : '#E4E4E7';
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1.6;
    // Wrench shank
    roundRect(ctx, bx + 12, by - 9, rPx - 8, 18, 5);
    ctx.fill();
    ctx.stroke();
    // Knurled handle grip near force point
    ctx.fillStyle = P.dark ? '#38383E' : '#D4D4D8';
    roundRect(ctx, gx - 28, by - 12, 34, 24, 6);
    ctx.fill();
    ctx.stroke();
    // Box-end wrench ring around bolt
    ctx.fillStyle = P.dark ? '#2A2A2E' : '#E4E4E7';
    ctx.beginPath();
    ctx.arc(bx, by, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Rotating machined hex bolt head
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-state.anim.crossBoltAng);
    ctx.fillStyle = P.dark ? '#181818' : '#FFFFFF';
    ctx.strokeStyle = tauNorm > 0.45 ? tauCol : P.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hx = Math.cos(a) * 18;
      const hy = Math.sin(a) * 18;
      if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tauCol;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Bolt index notch so rotation is crisp and unmistakable
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.restore();

    // Curved CCW torque rotation indicator around bolt
    if (tau > 0.6) {
      const arcR = 40;
      const arcPts = [];
      for (let i = 0; i <= 16; i++) {
        const a = -0.35 - (i / 16) * 1.9;
        arcPts.push({ x: bx + Math.cos(a) * arcR, y: by + Math.sin(a) * arcR });
      }
      ctx.strokeStyle = hexA(tauCol, alphaFor('tau') * 0.85);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      arcPts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
      ctx.stroke();
      const last = arcPts[arcPts.length - 1];
      const prev = arcPts[arcPts.length - 2];
      drawArrow(ctx, prev.x, prev.y, last.x, last.y, tauCol, 2.2, 8);
      fx.drawFlowDots(ctx, arcPts, tauCol, state.anim.t, clamp(0.6 + tauNorm * 1.8, 0.6, 2.4), 3);
    }

    // Lever arm vector r (teal) & dimension bracket
    ctx.globalAlpha = alphaFor(['r', 'rLen']);
    drawArrow(ctx, bx, by, gx, gy, P.teal, isHi(['r', 'rLen']) ? 4.4 : 3.2, 11);
    ctx.strokeStyle = hexA(P.teal, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx, by + 34); ctx.lineTo(bx, by + 44);
    ctx.moveTo(gx, by + 34); ctx.lineTo(gx, by + 44);
    ctx.moveTo(bx, by + 39); ctx.lineTo(gx, by + 39);
    ctx.stroke();
    ctx.fillStyle = P.teal;
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`lever r = ${fmt(rLen, 2)} m`, (bx + gx) * 0.5, by + 56);
    ctx.globalAlpha = 1;

    // Dashed extension line along wrench for angle θ
    ctx.strokeStyle = hexA(P.subtle, 0.55);
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 54, gy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Angle arc θ at grip
    if (deg > 2) {
      ctx.globalAlpha = alphaFor(['theta', 'deg']);
      ctx.strokeStyle = P.violet;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(gx, gy, 30, 0, -rad, true);
      ctx.stroke();
      const midA = -rad * 0.5;
      ctx.fillStyle = P.violet;
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(deg)}°`, gx + Math.cos(midA) * 44, gy + Math.sin(midA) * 44 + 3);
      ctx.globalAlpha = 1;
    }

    // Perpendicular useful twist component F⊥ & parallel wasted pull F∥
    if (Math.abs(fPerp) > 0.5) {
      ctx.strokeStyle = hexA(P.emerald, 0.55);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fxEnd, fyEnd);
      ctx.lineTo(gx, fyEnd);
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrow(ctx, gx, gy, gx, fyEnd, P.emerald, 2.8, 8);
    }
    if (Math.abs(fPar) > 0.5) {
      drawArrow(ctx, gx, gy, fxEnd, gy, hexA(P.coral, 0.72), 2.2, 7);
    }

    // Total pull force F (blue) + flow dots
    ctx.globalAlpha = alphaFor(['f', 'fMag']);
    drawArrow(ctx, gx, gy, fxEnd, fyEnd, P.blue, isHi(['f', 'fMag']) ? 4.6 : 3.4, 11);
    fx.drawFlowDots(ctx, [{ x: gx, y: gy }, { x: fxEnd, y: fyEnd }], P.blue, state.anim.t, 1.1, 4);
    ctx.globalAlpha = 1;

    // Bottom split force readout inside wrench panel
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = P.emerald;
    ctx.fillText(`TWIST F⊥ = ${fmt(fPerp, 1)} N (useful)`, rWrench.x + 126, rWrench.y + rWrench.h - 24);
    ctx.fillStyle = P.coral;
    ctx.fillText(`INLINE F∥ = ${fmt(Math.abs(fPar), 1)} N (wasted)`, rWrench.x + rWrench.w - 118, rWrench.y + rWrench.h - 24);
    ctx.restore();

    if (isHi(['f', 'fMag'])) fx.drawHoverPulse(ctx, fxEnd, fyEnd, P.blue, state.anim.t);
    if (isHi(['r', 'rLen'])) fx.drawHoverPulse(ctx, (bx + gx) * 0.5, gy, P.teal, state.anim.t);

    panelFrame(ctx, rWrench, P, roundRect, false);
    drawHandle(ctx, 'cross_f', fxEnd, fyEnd, P.blue, `F=${Math.round(fMag)}N`, P, 8);
    drawPill(ctx, rWrench.x + 12, rWrench.y + 20, 'ENGINE TORQUE WRENCH · Drag F!', P.ink, P);

    // --- TOP-RIGHT PANEL: 3D PROJECTED PARALLELOGRAM + VERTICAL τ = r × F ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, r3D.x, r3D.y, r3D.w, r3D.h, 12);
    ctx.fill();
    roundRect(ctx, r3D.x, r3D.y, r3D.w, r3D.h, 12);
    ctx.clip();

    const ox = r3D.x + 178;
    const oy = r3D.y + 236;
    // Right-handed oblique projection: +x right-down, +y right-up-back => x × y = +z straight UP!
    const proj = (x3, y3, z3) => [
      ox + x3 * 108 + y3 * 58,
      oy + x3 * 28 - y3 * 46 - z3 * 136
    ];

    // Subtle horizontal xy reference plane grid
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    for (let k = -1.2; k <= 1.21; k += 0.4) {
      const a1 = proj(k, -1.0, 0), a2 = proj(k, 1.2, 0);
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
      const b1 = proj(-1.2, k, 0), b2 = proj(1.2, k, 0);
      ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }
    // Plane axes
    const axX = proj(1.3, 0, 0), axY = proj(0, 1.25, 0), axZ = proj(0, 0, 1.15);
    ctx.strokeStyle = hexA(P.axis, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ox, oy); ctx.lineTo(axX[0], axX[1]);
    ctx.moveTo(ox, oy); ctx.lineTo(axY[0], axY[1]);
    ctx.moveTo(ox, oy); ctx.lineTo(axZ[0], axZ[1]);
    ctx.stroke();

    // Scaled 3D vectors r, F, and τ = r × F
    const r3x = rLen;
    const fScale = fMag / 100;
    const f3x = fScale * cosT;
    const f3y = fScale * sinT;
    const z3 = tauNorm;

    const p0  = proj(0, 0, 0);
    const pR  = proj(r3x, 0, 0);
    const pF  = proj(f3x, f3y, 0);
    const pRF = proj(r3x + f3x, f3y, 0);
    const pT  = proj(0, 0, z3);

    // Parallelogram area = |r||F|sin(θ)
    ctx.globalAlpha = alphaFor(['tau', 'theta', 'deg']) * 0.28;
    ctx.fillStyle = tauCol;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]); ctx.lineTo(pR[0], pR[1]);
    ctx.lineTo(pRF[0], pRF[1]); ctx.lineTo(pF[0], pF[1]);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = alphaFor(['tau', 'theta', 'deg']) * 0.9;
    ctx.strokeStyle = tauCol;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Right-angle perpendicular symbol at origin between xy plane and +z torque axis
    if (z3 > 0.08) {
      const sq1 = proj(0.14, 0, 0), sq2 = proj(0.14, 0, 0.14), sq3 = proj(0, 0, 0.14);
      ctx.strokeStyle = hexA(P.subtle, 0.75);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sq1[0], sq1[1]); ctx.lineTo(sq2[0], sq2[1]); ctx.lineTo(sq3[0], sq3[1]);
      ctx.stroke();
    }

    // 3D r and F vectors
    drawArrow(ctx, p0[0], p0[1], pR[0], pR[1], P.teal, 3.0, 9);
    drawArrow(ctx, p0[0], p0[1], pF[0], pF[1], P.blue, 3.0, 9);

    // Vertical 3D Torque Axis Vector τ = r × F popping upward!
    if (z3 > 0.015) {
      ctx.globalAlpha = alphaFor('tau');
      drawArrow(ctx, p0[0], p0[1], pT[0], pT[1], tauCol, isHi('tau') ? 5.2 : 4.2, 12);
      fx.drawFlowDots(ctx, [{ x: p0[0], y: p0[1] }, { x: pT[0], y: pT[1] }], tauCol, state.anim.t, 1.1, 4);
      ctx.globalAlpha = 1;
    }

    // 3D labels
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.teal; ctx.textAlign = 'left';
    ctx.fillText('r', pR[0] + 6, pR[1] + 4);
    ctx.fillStyle = P.blue;
    ctx.fillText('F', pF[0] + 6, pF[1] - 4);
    ctx.fillStyle = tauCol; ctx.textAlign = 'center';
    ctx.fillText(z3 > 0.04 ? `τ = r × F (${fmt(tau, 1)} N·m)` : 'τ = 0 (collinear!)', pT[0], Math.max(r3D.y + 44, pT[1] - 12));

    ctx.fillStyle = P.subtle; ctx.font = `600 10px ${FONT_MONO}`; ctx.textAlign = 'right';
    ctx.fillText('Parallelogram Area = |r||F|sin(θ)', r3D.x + r3D.w - 14, r3D.y + r3D.h - 12);
    ctx.restore();

    if (isHi('tau')) fx.drawHoverPulse(ctx, pT[0], pT[1], tauCol, state.anim.t);

    panelFrame(ctx, r3D, P, roundRect, false);
    drawPill(ctx, r3D.x + 12, r3D.y + 20, '3D CROSS PRODUCT · Right-Hand Rule (+z)', tauCol, P);

    // --- BOTTOM-RIGHT: LIVE TORQUE GAUGE ---
    panelFrame(ctx, rGauge, P, roundRect, true);
    const gx0 = rGauge.x + 16, gw = rGauge.w - 32;
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`TORQUE τ = ${fmt(tau, 1)} N·m`, gx0, rGauge.y + 26);
    ctx.fillStyle = tauCol; ctx.textAlign = 'right';
    ctx.fillText(`Efficiency sin(${Math.round(deg)}°) = ${Math.round(sinT * 100)}%`, gx0 + gw, rGauge.y + 26);

    ctx.fillStyle = P.gridBold;
    roundRect(ctx, gx0, rGauge.y + 42, gw, 16, 8);
    ctx.fill();
    ctx.fillStyle = tauCol;
    roundRect(ctx, gx0, rGauge.y + 42, Math.max(4, gw * tauNorm), 16, 8);
    ctx.fill();

    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.subtle; ctx.textAlign = 'left';
    ctx.fillText('0 N·m (no twist)', gx0, rGauge.y + 78);
    ctx.textAlign = 'right';
    ctx.fillText('100 N·m (max)', gx0 + gw, rGauge.y + 78);

    state.computed = { tau: fmt(tau, 1) };
  }

  /* ==========================================================================
   * 14. COMPLEX MULTIPLICATION: PHASED-ARRAY RADAR <-> ARGAND PLANE
   * ========================================================================== */
  function drawComplex(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawHandle, drawGrid, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;

    const r1 = clamp(Number(p.r1) || 1.2, 0.5, 2.0);
    const a1 = ((Number(p.a1) || 0) % 360 + 360) % 360;
    const r2 = clamp(Number(p.r2) || 1.3, 0.5, 2.0);
    const a2 = ((Number(p.a2) || 0) % 360 + 360) % 360;

    const rProd = r1 * r2;
    const aProd = ((a1 + a2) % 360 + 360) % 360;
    const rad1 = (a1 * Math.PI) / 180;
    const rad2 = (a2 * Math.PI) / 180;
    const radP = (aProd * Math.PI) / 180;

    const rRadar  = { x: 24, y: 18, w: 392, h: H - 36 };
    const rArgand = { x: 434, y: 18, w: W - 458, h: H - 36 };

    // --- LEFT PANEL: LIVE PHASED-ARRAY RADAR BEAM STEERING ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rRadar.x, rRadar.y, rRadar.w, rRadar.h, 12);
    ctx.fill();
    roundRect(ctx, rRadar.x, rRadar.y, rRadar.w, rRadar.h, 12);
    ctx.clip();

    const rcx = rRadar.x + rRadar.w * 0.5;
    const rcy = rRadar.y + 228;
    const maxR = 148;

    // Polar radar range rings & crosshairs
    ctx.strokeStyle = P.gridBold;
    ctx.lineWidth = 1;
    [0.33, 0.66, 1.0].forEach(frac => {
      ctx.beginPath();
      ctx.arc(rcx, rcy, maxR * frac, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(rcx - maxR - 8, rcy); ctx.lineTo(rcx + maxR + 8, rcy);
    ctx.moveTo(rcx, rcy - maxR - 8); ctx.lineTo(rcx, rcy + maxR + 8);
    ctx.stroke();

    // Compass angle labels
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.subtle;
    ctx.textAlign = 'center';
    ctx.fillText('90°', rcx, rcy - maxR - 12);
    ctx.fillText('270°', rcx, rcy + maxR + 18);
    ctx.textAlign = 'left'; ctx.fillText('0°', rcx + maxR + 10, rcy + 3);
    ctx.textAlign = 'right'; ctx.fillText('180°', rcx - maxR - 10, rcy + 3);

    // Subtle input signal ray at a1 (blue dashed)
    const inLen = clamp((r1 / 4) * maxR * 1.4, 34, maxR);
    ctx.strokeStyle = hexA(P.blue, 0.5);
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(rcx + Math.cos(rad1) * inLen, rcy - Math.sin(rad1) * inLen);
    ctx.stroke();
    ctx.setLineDash([]);

    // Steered main radar beam cone along aProd = a1 + a2
    const beamReach = clamp(52 + (rProd / 4.0) * (maxR - 46), 44, maxR + 6);
    const coneHalf = 0.24;
    ctx.fillStyle = hexA(P.amber, alphaFor(['prod', 'aProd', 'rProd']) * 0.16);
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.arc(rcx, rcy, beamReach, -radP - coneHalf, -radP + coneHalf);
    ctx.closePath();
    ctx.fill();

    // Animated steered propagating wavefront arcs radiating along aProd!
    const waveCount = 5;
    for (let i = 0; i < waveCount; i++) {
      const phase = ((state.anim.t * 0.55 + i / waveCount) % 1 + 1) % 1;
      const wr = 24 + phase * (beamReach - 18);
      const fade = (1 - phase) * 0.85;
      ctx.strokeStyle = hexA(P.amber, fade);
      ctx.lineWidth = 2.4 * (1 - phase * 0.45);
      ctx.beginPath();
      ctx.arc(rcx, rcy, wr, -radP - coneHalf * 0.92, -radP + coneHalf * 0.92);
      ctx.stroke();
    }

    // Main steered beam vector + flow dots
    const bxEnd = rcx + Math.cos(radP) * beamReach;
    const byEnd = rcy - Math.sin(radP) * beamReach;
    drawArrow(ctx, rcx, rcy, bxEnd, byEnd, P.amber, 3.0, 10);
    fx.drawFlowDots(ctx, [{ x: rcx, y: rcy }, { x: bxEnd, y: byEnd }], P.amber, state.anim.t, 1.35, 5);

    // Central phased-array emitter bar perpendicular to steered beam
    ctx.save();
    ctx.translate(rcx, rcy);
    ctx.rotate(-radP + Math.PI / 2);
    ctx.fillStyle = P.dark ? '#272727' : '#FFFFFF';
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.8;
    roundRect(ctx, -26, -6, 52, 12, 4);
    ctx.fill();
    ctx.stroke();
    for (let e = -2; e <= 2; e++) {
      const ph = 0.5 + 0.5 * Math.sin(state.anim.t * 5 - e * 0.8);
      ctx.fillStyle = hexA(P.teal, 0.4 + 0.6 * ph);
      ctx.beginPath();
      ctx.arc(e * 10, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Bottom readout inside radar scope
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = P.amber;
    ctx.fillText(`STEERED BEAM: gain ${fmt(rProd, 2)}× · azimuth ${Math.round(aProd)}°`, rcx, rRadar.y + rRadar.h - 22);
    ctx.restore();

    panelFrame(ctx, rRadar, P, roundRect, false);
    drawPill(ctx, rRadar.x + 12, rRadar.y + 20, 'PHASED-ARRAY RADAR DISH', P.ink, P);

    // --- RIGHT PANEL: ARGAND COMPLEX PLANE ---
    const g = drawGrid(ctx, rArgand, -4.2, 4.2, -4.2, 4.2, P, 1);
    const cx = g.toX(0);
    const cy = g.toY(0);
    const scX = g.toX(1) - cx;
    const scY = cy - g.toY(1);
    const sc = Math.min(scX, scY);
    const toS = (re, im) => [cx + re * sc, cy - im * sc];

    setMap({ cx, cy, sc });

    ctx.save();
    roundRect(ctx, rArgand.x, rArgand.y, rArgand.w, rArgand.h, 12);
    ctx.clip();

    // Unit circle |z| = 1 reference
    ctx.strokeStyle = hexA(P.subtle, 0.5);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Faint product magnitude circle |z1·z2|
    ctx.strokeStyle = hexA(P.amber, 0.22);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, rProd * sc, 0, Math.PI * 2);
    ctx.stroke();

    // Axis labels
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.subtle;
    ctx.textAlign = 'right';
    ctx.fillText('Re', rArgand.x + rArgand.w - 10, cy - 6);
    ctx.textAlign = 'left';
    ctx.fillText('Im (i)', cx + 8, rArgand.y + 42);

    // Angle addition arcs!
    // θ1 arc (blue)
    ctx.globalAlpha = alphaFor(['z1', 'a1']);
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, -rad1, true);
    ctx.stroke();

    // θ2 arc (teal)
    ctx.globalAlpha = alphaFor(['z2', 'a2']);
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, -rad2, true);
    ctx.stroke();

    // Added angle sweep from a1 -> a1 + a2 (amber) showing exact rotation by +θ2!
    ctx.globalAlpha = alphaFor(['prod', 'aProd']);
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, -rad1, -(rad1 + rad2), true);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const p1 = toS(r1 * Math.cos(rad1), r1 * Math.sin(rad1));
    const p2 = toS(r2 * Math.cos(rad2), r2 * Math.sin(rad2));
    const pP = toS(rProd * Math.cos(radP), rProd * Math.sin(radP));

    // Product vector z1 * z2 (amber) + flow dots
    ctx.globalAlpha = alphaFor(['prod', 'rProd', 'aProd']);
    drawArrow(ctx, cx, cy, pP[0], pP[1], P.amber, isHi(['prod', 'rProd', 'aProd']) ? 5.0 : 3.8, 12);
    fx.drawFlowDots(ctx, [{ x: cx, y: cy }, { x: pP[0], y: pP[1] }], P.amber, state.anim.t, 1.0, 5);

    // Input vectors z1 (blue) & z2 (teal)
    ctx.globalAlpha = alphaFor(['z1', 'r1', 'a1']);
    drawArrow(ctx, cx, cy, p1[0], p1[1], P.blue, isHi(['z1', 'r1', 'a1']) ? 4.4 : 3.2, 10);
    ctx.globalAlpha = alphaFor(['z2', 'r2', 'a2']);
    drawArrow(ctx, cx, cy, p2[0], p2[1], P.teal, isHi(['z2', 'r2', 'a2']) ? 4.4 : 3.2, 10);
    ctx.globalAlpha = 1;

    // Product tip marker & label
    ctx.fillStyle = P.amber;
    ctx.beginPath();
    ctx.arc(pP[0], pP[1], 5.5, 0, Math.PI * 2);
    ctx.fill();
    drawPill(ctx, clamp(pP[0], rArgand.x + 64, rArgand.x + rArgand.w - 64), clamp(pP[1] - 18, rArgand.y + 46, rArgand.y + rArgand.h - 46), `z₁·z₂ (${fmt(rProd, 2)}∠${Math.round(aProd)}°)`, P.amber, P, 'center');
    ctx.restore();

    if (isHi(['z1', 'r1', 'a1'])) fx.drawHoverPulse(ctx, p1[0], p1[1], P.blue, state.anim.t);
    if (isHi(['z2', 'r2', 'a2'])) fx.drawHoverPulse(ctx, p2[0], p2[1], P.teal, state.anim.t);
    if (isHi(['prod', 'rProd', 'aProd'])) fx.drawHoverPulse(ctx, pP[0], pP[1], P.amber, state.anim.t);

    panelFrame(ctx, rArgand, P, roundRect, false);
    drawHandle(ctx, 'cplx_z1', p1[0], p1[1], P.blue, `z₁ (${fmt(r1, 1)}∠${Math.round(a1)}°)`, P, 8);
    drawHandle(ctx, 'cplx_z2', p2[0], p2[1], P.teal, `z₂ (${fmt(r2, 1)}∠${Math.round(a2)}°)`, P, 8, true);
    drawPill(ctx, rArgand.x + 12, rArgand.y + 20, 'ARGAND COMPLEX PLANE · Drag z₁ or z₂', P.ink, P);
    drawPill(ctx, rArgand.x + rArgand.w * 0.5, rArgand.y + rArgand.h - 22, `Lengths × (${fmt(r1, 1)}×${fmt(r2, 1)}=${fmt(rProd, 2)}) · Angles + (${Math.round(a1)}°+${Math.round(a2)}°=${Math.round(aProd)}°)`, P.amber, P, 'center');

    state.computed = { rProd: fmt(rProd, 2), aProd: String(Math.round(aProd)) };
  }

  /* ==========================================================================
   * 15. BAYES' THEOREM: 100-AIRCRAFT FAULT FLEET & PROPORTIONAL RECTANGLE
   * ========================================================================== */
  function drawMiniPlane(ctx, x, y, col, ringCol, pulse) {
    ctx.save();
    ctx.translate(x, y);
    if (ringCol) {
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5 + pulse * 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = col;
    ctx.beginPath();
    // Crisp top-down swept-wing aircraft silhouette
    ctx.moveTo(0, -7.5);
    ctx.lineTo(1.7, -2.5);
    ctx.lineTo(8.0, 1.4);
    ctx.lineTo(8.0, 3.0);
    ctx.lineTo(1.7, 1.3);
    ctx.lineTo(1.3, 5.4);
    ctx.lineTo(3.8, 6.8);
    ctx.lineTo(3.8, 7.8);
    ctx.lineTo(0, 6.7);
    ctx.lineTo(-3.8, 7.8);
    ctx.lineTo(-3.8, 6.8);
    ctx.lineTo(-1.3, 5.4);
    ctx.lineTo(-1.7, 1.3);
    ctx.lineTo(-8.0, 3.0);
    ctx.lineTo(-8.0, 1.4);
    ctx.lineTo(-1.7, -2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBayes(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill } = api;
    const p = state.params;

    const prev = clamp(Number(p.prev) || 5, 1, 40);
    const sens = clamp(Number(p.sens) || 95, 60, 99);
    const fpr  = clamp(Number(p.fpr)  || 10, 1, 30);

    const pF = prev / 100;
    const pSens = sens / 100;
    const pFpr = fpr / 100;

    // Exact analytical expected counts per 100 aircraft & exact Bayes posterior
    const truePos = prev * pSens;
    const falseNeg = prev * (1 - pSens);
    const falsePos = (100 - prev) * pFpr;
    const trueNeg = (100 - prev) * (1 - pFpr);
    const totalAlarms = Math.max(1e-9, truePos + falsePos);
    const post = (truePos / totalAlarms) * 100;

    // Integer allocation strictly summing to 100 aircraft icons
    const nFault = Math.round(prev);
    const nTP = Math.min(nFault, Math.max(truePos >= 0.5 ? 1 : 0, Math.round(truePos)));
    const nFN = Math.max(0, nFault - nTP);
    const nHealthy = 100 - nFault;
    const nFP = Math.min(nHealthy, Math.round(falsePos));
    const nTN = Math.max(0, nHealthy - nFP);

    const rFleet = { x: 24, y: 18, w: W - 48, h: 256 };
    const rBayes = { x: 24, y: 290, w: W - 48, h: 162 };

    // --- TOP PANEL: 10x10 ANIMATED AIRCRAFT FLEET ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rFleet.x, rFleet.y, rFleet.w, rFleet.h, 12);
    ctx.fill();
    roundRect(ctx, rFleet.x, rFleet.y, rFleet.w, rFleet.h, 12);
    ctx.clip();

    const gridX = rFleet.x + 30;
    const gridY = rFleet.y + 44;
    const cellW = 50;
    const cellH = 20.5;
    const pulse = 0.5 + 0.5 * Math.sin(state.anim.t * 4.5);

    // Subtle diagnostic radar sweep bar moving left-to-right across fleet
    const sweepU = ((state.anim.t * 0.24) % 1 + 1) % 1;
    const sweepX = gridX - 10 + sweepU * (cellW * 10 + 16);
    ctx.fillStyle = hexA(P.blue, P.dark ? 0.12 : 0.08);
    ctx.fillRect(sweepX - 12, gridY - 8, 24, cellH * 10 + 4);
    ctx.strokeStyle = hexA(P.blue, 0.45);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sweepX, gridY - 8);
    ctx.lineTo(sweepX, gridY + cellH * 10 - 4);
    ctx.stroke();

    for (let idx = 0; idx < 100; idx++) {
      const colIdx = idx % 10;
      const rowIdx = Math.floor(idx / 10);
      const px = gridX + colIdx * cellW + 18;
      const py = gridY + rowIdx * cellH + 6;

      let color, ring = null, hlGroup;
      if (idx < nTP) {
        color = P.coral;
        ring = hexA(P.coral, 0.35 + pulse * 0.45);
        hlGroup = ['tp', 'sens', 'prev', 'post'];
      } else if (idx < nTP + nFN) {
        color = P.violet;
        hlGroup = ['prev', 'sens'];
      } else if (idx < nTP + nFN + nFP) {
        color = P.amber;
        ring = hexA(P.amber, 0.28 + pulse * 0.38);
        hlGroup = ['fp', 'fpr', 'post'];
      } else {
        color = P.dark ? '#38383E' : '#D4D4D8';
        hlGroup = 'tn';
      }
      ctx.globalAlpha = alphaFor(hlGroup);
      drawMiniPlane(ctx, px, py, color, ring, pulse);
    }
    ctx.globalAlpha = 1;

    // Right-side Live Fleet Tally Legend inside Top Panel
    const lx = rFleet.x + 548;
    const lw = rFleet.w - 564;
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = P.gridBold;
    ctx.lineWidth = 1;
    roundRect(ctx, lx, rFleet.y + 42, lw, 198, 10);
    ctx.fill();
    ctx.stroke();

    const rows = [
      { col: P.coral,  label: 'REAL FAULT + ALARM', val: `${fmt(truePos, 1)}`, sub: 'True Positive (TP)' },
      { col: P.amber,  label: 'HEALTHY + FALSE ALARM', val: `${fmt(falsePos, 1)}`, sub: 'False Positive (FP)' },
      { col: P.violet, label: 'REAL FAULT (MISSED)', val: `${fmt(falseNeg, 1)}`, sub: 'False Negative (FN)' },
      { col: P.subtle, label: 'HEALTHY + QUIET', val: `${fmt(trueNeg, 1)}`, sub: 'True Negative (TN)' }
    ];
    rows.forEach((rw, i) => {
      const ry = rFleet.y + 66 + i * 44;
      ctx.fillStyle = rw.col;
      ctx.beginPath();
      ctx.arc(lx + 16, ry + 6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillStyle = P.ink; ctx.textAlign = 'left';
      ctx.fillText(rw.label, lx + 28, ry + 3);
      ctx.fillStyle = P.subtle;
      ctx.fillText(rw.sub, lx + 28, ry + 17);
      ctx.font = `700 14px ${FONT_MONO}`;
      ctx.fillStyle = rw.col; ctx.textAlign = 'right';
      ctx.fillText(rw.val, lx + lw - 14, ry + 11);
    });
    ctx.restore();

    panelFrame(ctx, rFleet, P, roundRect, false);
    drawPill(ctx, rFleet.x + 12, rFleet.y + 20, `100-AIRCRAFT FLEET INSPECTION · Base Fault Rate = ${Math.round(prev)}%`, P.ink, P);
    drawPill(ctx, rFleet.x + rFleet.w - 12, rFleet.y + 20, `Total Alarms = ${fmt(truePos + falsePos, 1)} / 100`, P.amber, P, 'right');

    // --- BOTTOM PANEL: PROPORTIONAL BAYES PROBABILITY RECTANGLE + POSTERIOR BAR ---
    panelFrame(ctx, rBayes, P, roundRect, true);

    // Left Half: Proportional Unit-Square Area Proof
    const bx0 = rBayes.x + 20;
    const by0 = rBayes.y + 42;
    const bw = 376;
    const bh = 96;
    const faultW = clamp(pF * bw, 10, bw - 20);
    const healthyW = bw - faultW;
    const tpH = pSens * bh;
    const fpH = pFpr * bh;

    ctx.save();
    roundRect(ctx, bx0, by0, bw, bh, 8);
    ctx.clip();
    // Faulty column (left): TP on top (coral), FN on bottom (violet)
    ctx.fillStyle = hexA(P.coral, alphaFor(['tp', 'post']) * 0.85);
    ctx.fillRect(bx0, by0, faultW, tpH);
    ctx.fillStyle = hexA(P.violet, alphaFor('prev') * 0.55);
    ctx.fillRect(bx0, by0 + tpH, faultW, bh - tpH);
    // Healthy column (right): FP on top (amber), TN on bottom (subtle)
    ctx.fillStyle = hexA(P.amber, alphaFor(['fp', 'fpr', 'post']) * 0.85);
    ctx.fillRect(bx0 + faultW, by0, healthyW, fpH);
    ctx.fillStyle = P.dark ? '#252528' : '#E4E4E7';
    ctx.fillRect(bx0 + faultW, by0 + fpH, healthyW, bh - fpH);
    // Crisp dividing lines
    ctx.strokeStyle = P.bg;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx0 + faultW, by0); ctx.lineTo(bx0 + faultW, by0 + bh);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1.2;
    roundRect(ctx, bx0, by0, bw, bh, 8);
    ctx.stroke();

    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.subtle; ctx.textAlign = 'left';
    ctx.fillText(`Faulty (${Math.round(prev)}%)`, bx0, by0 + bh + 14);
    ctx.textAlign = 'right';
    ctx.fillText(`Healthy (${Math.round(100 - prev)}%)`, bx0 + bw, by0 + bh + 14);
    if (healthyW > 90 && fpH >= 14) {
      ctx.fillStyle = P.dark ? '#181818' : '#0A0A0A';
      ctx.textAlign = 'center';
      ctx.fillText(`FP = ${fmt(falsePos, 1)}`, bx0 + faultW + healthyW * 0.5, by0 + Math.min(fpH * 0.5 + 3, 13));
    }

    // Right Half: "ONLY ALARMS" Posterior Proof Bar P(Fault | Alarm) = TP / (TP + FP)
    const rx0 = rBayes.x + 424;
    const rw = rBayes.w - 444;
    const postCol = post >= 75 ? P.emerald : (post >= 50 ? P.blue : P.amber);

    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText('ALARMS ONLY · TP vs FP', rx0, rBayes.y + 42);
    ctx.fillStyle = postCol; ctx.textAlign = 'right';
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(`P(Fault|Alarm) = ${fmt(post, 1)}%`, rx0 + rw, rBayes.y + 42);

    const barY = rBayes.y + 56, barH = 34;
    const tpFrac = clamp(post / 100, 0.02, 0.98);
    ctx.save();
    roundRect(ctx, rx0, barY, rw, barH, 8);
    ctx.clip();
    ctx.fillStyle = P.coral;
    ctx.fillRect(rx0, barY, rw * tpFrac, barH);
    ctx.fillStyle = P.amber;
    ctx.fillRect(rx0 + rw * tpFrac, barY, rw * (1 - tpFrac), barH);
    ctx.restore();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rx0, barY, rw, barH, 8); ctx.stroke();

    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillStyle = '#FFFFFF';
    if (rw * tpFrac > 66) {
      ctx.textAlign = 'center';
      ctx.fillText(`TP ${fmt(post, 0)}%`, rx0 + rw * tpFrac * 0.5, barY + 21);
    }
    if (rw * (1 - tpFrac) > 74) {
      ctx.fillStyle = '#181818';
      ctx.textAlign = 'center';
      ctx.fillText(`FP ${fmt(100 - post, 0)}%`, rx0 + rw * tpFrac + rw * (1 - tpFrac) * 0.5, barY + 21);
    }

    const verdict = post < 50
      ? `BASE-RATE PARADOX: ${fmt(100 - post, 0)}% of alarms are FALSE!`
      : (post >= 80 ? 'HIGH-CONFIDENCE SENSOR: Alarm usually means real crack!' : 'MODERATE CONFIDENCE: Verify with secondary test');
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = postCol; ctx.textAlign = 'left';
    ctx.fillText(verdict, rx0, rBayes.y + 114);
    ctx.fillStyle = P.subtle;
    ctx.fillText(`Formula: ${fmt(truePos, 1)} / (${fmt(truePos, 1)} + ${fmt(falsePos, 1)}) = ${fmt(post, 1)}%`, rx0, rBayes.y + 136);

    drawPill(ctx, rBayes.x + 12, rBayes.y + 20, 'BAYES AREA PROOF · Why rare events create false alarms', postCol, P);

    state.computed = { post: fmt(post, 1), truePos: fmt(truePos, 1), falsePos: fmt(falsePos, 1) };
  }

  /* ==========================================================================
   * 16. MARKOV CHAINS: CUBESAT POWER STATE MACHINE & EQUILIBRIUM CONVERGENCE
   * ========================================================================== */
  function computeMarkovChain(pDown, pRec, steps) {
    const d = Math.max(0.05, Math.min(0.60, Number(pDown) || 0.25));
    const r = Math.max(0.10, Math.min(0.80, Number(pRec) || 0.50));
    const p01 = d;
    const p00 = 1 - p01;
    // Match exact 3-state transition law used in curiosity mission evaluator
    const raw10 = r;
    const raw12 = d * 0.5;
    const raw11 = Math.max(0, 1 - raw10 - raw12);
    const sum1 = raw10 + raw11 + raw12 || 1;
    const p10 = raw10 / sum1;
    const p11 = raw11 / sum1;
    const p12 = raw12 / sum1;
    const p21 = r;
    const p22 = 1 - p21;

    // Exact stationary distribution via detailed balance
    const w0 = 1;
    const w1 = p01 / Math.max(1e-6, p10);
    const w2 = w1 * (p12 / Math.max(1e-6, p21));
    const wSum = w0 + w1 + w2;
    const eq = [w0 / wSum, w1 / wSum, w2 / wSum];

    // Simulate trajectory from [1, 0, 0] for k = 0..30
    const hist = [[1, 0, 0]];
    let cur = [1, 0, 0];
    for (let k = 1; k <= 30; k++) {
      const n0 = cur[0] * p00 + cur[1] * p10;
      const n1 = cur[0] * p01 + cur[1] * p11 + cur[2] * p21;
      const n2 = cur[1] * p12 + cur[2] * p22;
      const tot = n0 + n1 + n2 || 1;
      const next = [n0 / tot, n1 / tot, n2 / tot];
      hist.push(next);
      cur = next;
    }
    const kClamped = Math.max(0, Math.min(30, Number(steps) || 0));
    const kLo = Math.floor(kClamped);
    const kHi = Math.min(30, kLo + 1);
    const frac = kClamped - kLo;
    const vNow = [
      hist[kLo][0] + (hist[kHi][0] - hist[kLo][0]) * frac,
      hist[kLo][1] + (hist[kHi][1] - hist[kLo][1]) * frac,
      hist[kLo][2] + (hist[kHi][2] - hist[kLo][2]) * frac
    ];
    return { p00, p01, p10, p11, p12, p21, p22, eq, hist, vNow };
  }

  function quadCurvePoints(x0, y0, cx, cy, x1, y1, segs) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const iu = 1 - u;
      pts.push({
        x: iu * iu * x0 + 2 * iu * u * cx + u * u * x1,
        y: iu * iu * y0 + 2 * iu * u * cy + u * u * y1
      });
    }
    return pts;
  }

  function drawMarkov(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawGrid, syncControlValues } = api;
    const fx = safeFX(api);
    const p = state.params;

    if (typeof state.anim.markovT !== 'number' || !Number.isFinite(state.anim.markovT)) {
      state.anim.markovT = 0;
    }
    if (p.playing && isLive(state)) {
      state.anim.markovT += 0.025 * speedOf(api);
      if (state.anim.markovT >= 0.72) {
        state.anim.markovT = 0;
        const curSteps = Math.round(Number(p.steps) || 0);
        if (curSteps < 30) {
          p.steps = curSteps + 1;
          if (syncControlValues) syncControlValues();
        }
      }
    }

    const pDown = clamp(Number(p.pDown) || 0.25, 0.05, 0.60);
    const pRec  = clamp(Number(p.pRec)  || 0.50, 0.10, 0.80);
    const steps = clamp(Math.round(Number(p.steps) || 0), 0, 30);
    const mc = computeMarkovChain(pDown, pRec, steps);

    const rGraph = { x: 24, y: 18, w: 468, h: H - 36 };
    const rBars  = { x: 510, y: 18, w: W - 534, h: 222 };
    const rTraj  = { x: 510, y: 256, w: W - 534, h: 196 };

    // --- LEFT PANEL: 3-NODE CUBESAT POWER STATE MACHINE ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rGraph.x, rGraph.y, rGraph.w, rGraph.h, 12);
    ctx.fill();
    roundRect(ctx, rGraph.x, rGraph.y, rGraph.w, rGraph.h, 12);
    ctx.clip();

    // Subtle Earth horizon arc at bottom for orbital context
    ctx.strokeStyle = hexA(P.blue, 0.18);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rGraph.x + rGraph.w * 0.5, rGraph.y + rGraph.h + 260, 330, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();

    const nodes = [
      { id: 'nom',  name: 'NOMINAL',   sub: 'Full Solar', x: rGraph.x + 234, y: rGraph.y + 114, col: P.emerald, prob: mc.vNow[0], eq: mc.eq[0] },
      { id: 'low',  name: 'LOW-POWER', sub: 'Eclipse',    x: rGraph.x + 114, y: rGraph.y + 314, col: P.amber,   prob: mc.vNow[1], eq: mc.eq[1] },
      { id: 'safe', name: 'SAFE MODE', sub: 'Survival',   x: rGraph.x + 354, y: rGraph.y + 314, col: P.coral,   prob: mc.vNow[2], eq: mc.eq[2] }
    ];
    const nodeR = 46;

    // Curved transition arrows with flowing probability packets!
    function drawCurvedEdge(from, to, bend, probVal, col, labelStr, hlKey) {
      const dx = to.x - from.x, dy = to.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const nx = -uy, ny = ux;
      const sx = from.x + ux * (nodeR + 4) + nx * (bend > 0 ? 12 : -12);
      const sy = from.y + uy * (nodeR + 4) + ny * (bend > 0 ? 12 : -12);
      const ex = to.x - ux * (nodeR + 6) + nx * (bend > 0 ? 12 : -12);
      const ey = to.y - uy * (nodeR + 6) + ny * (bend > 0 ? 12 : -12);
      const mx = (sx + ex) * 0.5 + nx * bend;
      const my = (sy + ey) * 0.5 + ny * bend;

      const pts = quadCurvePoints(sx, sy, mx, my, ex, ey, 20);
      ctx.save();
      ctx.globalAlpha = alphaFor(hlKey);
      ctx.strokeStyle = hexA(col, 0.72);
      ctx.lineWidth = 1.8 + probVal * 2.8;
      ctx.beginPath();
      pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
      ctx.stroke();

      const last = pts[pts.length - 1], prev = pts[pts.length - 3];
      drawArrow(ctx, prev.x, prev.y, last.x, last.y, col, 2.2, 8);
      fx.drawFlowDots(ctx, pts, col, state.anim.t, clamp(0.6 + probVal * 1.9, 0.6, 2.4), Math.max(2, Math.round(probVal * 7)));

      const mid = pts[10];
      ctx.font = `600 11px ${FONT_MONO}`;
      const tw = ctx.measureText(labelStr).width;
      ctx.fillStyle = P.dark ? 'rgba(24,24,24,0.92)' : 'rgba(255,255,255,0.94)';
      roundRect(ctx, mid.x - tw * 0.5 - 6, mid.y - 9, tw + 12, 18, 5);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelStr, mid.x, mid.y + 0.5);
      ctx.restore();
    }

    drawCurvedEdge(nodes[0], nodes[1], -34, mc.p01, P.amber,   `${Math.round(mc.p01 * 100)}%`, 'pDown');
    drawCurvedEdge(nodes[1], nodes[0], -34, mc.p10, P.emerald, `${Math.round(mc.p10 * 100)}%`, 'pRec');
    drawCurvedEdge(nodes[1], nodes[2], -30, mc.p12, P.coral,   `${Math.round(mc.p12 * 100)}%`, 'pDown');
    drawCurvedEdge(nodes[2], nodes[1], -30, mc.p21, P.teal,    `${Math.round(mc.p21 * 100)}%`, 'pRec');

    // Subtle self-loop indicator arcs showing stay probability
    [
      { n: nodes[0], ang: -Math.PI * 0.5, lbl: `stay ${Math.round(mc.p00 * 100)}%`, offX: 0, offY: -62 },
      { n: nodes[1], ang: Math.PI * 0.85, lbl: `stay ${Math.round(mc.p11 * 100)}%`, offX: -54, offY: 46 },
      { n: nodes[2], ang: Math.PI * 0.15, lbl: `stay ${Math.round(mc.p22 * 100)}%`, offX: 54, offY: 46 }
    ].forEach(sl => {
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillStyle = P.subtle;
      ctx.textAlign = 'center';
      ctx.fillText(sl.lbl, sl.n.x + sl.offX, sl.n.y + sl.offY);
    });

    // Draw the 3 CubeSat Power Nodes
    nodes.forEach(nd => {
      const haloR = nodeR + 4 + nd.prob * 14;
      ctx.fillStyle = hexA(nd.col, 0.12 + nd.prob * 0.14);
      ctx.beginPath();
      ctx.arc(nd.x, nd.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = P.bg;
      ctx.strokeStyle = nd.col;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(nd.x, nd.y, nodeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = nd.col;
      ctx.font = `700 15px ${FONT_MONO}`;
      ctx.fillText(`${fmt(nd.prob * 100, 1)}%`, nd.x, nd.y - 2);
      ctx.fillStyle = P.ink;
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(nd.name, nd.x, nd.y + 15);
      ctx.fillStyle = P.subtle;
      ctx.font = `500 9.5px ${FONT_MONO}`;
      ctx.fillText(nd.sub, nd.x, nd.y + 27);
    });
    ctx.restore();

    if (isHi(['pNom', 'nom'])) fx.drawHoverPulse(ctx, nodes[0].x, nodes[0].y, P.emerald, state.anim.t);
    if (isHi(['pSafe', 'safe'])) fx.drawHoverPulse(ctx, nodes[2].x, nodes[2].y, P.coral, state.anim.t);

    panelFrame(ctx, rGraph, P, roundRect, false);
    drawPill(ctx, rGraph.x + 12, rGraph.y + 20, 'CUBESAT ORBITAL POWER CHAIN', P.ink, P);
    drawPill(ctx, rGraph.x + rGraph.w * 0.5, rGraph.y + rGraph.h - 22, `Orbit Step k = ${steps} · Equilibrium π* = [${Math.round(mc.eq[0]*100)}%, ${Math.round(mc.eq[1]*100)}%, ${Math.round(mc.eq[2]*100)}%]`, P.blue, P, 'center');

    // --- TOP-RIGHT PANEL: LIVE STATE PROBABILITY BARS vs EQUILIBRIUM LINES ---
    panelFrame(ctx, rBars, P, roundRect, true);
    const barBaseY = rBars.y + 178;
    const barMaxH = 114;
    const barSpecs = [
      { lbl: 'Nominal',   col: P.emerald, val: mc.vNow[0], eq: mc.eq[0] },
      { lbl: 'Low-Power', col: P.amber,   val: mc.vNow[1], eq: mc.eq[1] },
      { lbl: 'Safe Mode', col: P.coral,   val: mc.vNow[2], eq: mc.eq[2] }
    ];
    const colW = (rBars.w - 48) / 3;
    barSpecs.forEach((b, i) => {
      const bx = rBars.x + 28 + i * colW;
      const bw = colW - 22;
      const bh = clamp(b.val, 0, 1) * barMaxH;
      const eqY = barBaseY - clamp(b.eq, 0, 1) * barMaxH;

      // Track
      ctx.fillStyle = P.dark ? '#272727' : '#E4E4E7';
      roundRect(ctx, bx, barBaseY - barMaxH, bw, barMaxH, 6);
      ctx.fill();

      // Current fill
      ctx.fillStyle = hexA(b.col, 0.86);
      roundRect(ctx, bx, barBaseY - Math.max(3, bh), bw, Math.max(3, bh), 6);
      ctx.fill();

      // Dashed equilibrium target line π*
      ctx.strokeStyle = P.ink;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx - 5, eqY);
      ctx.lineTo(bx + bw + 5, eqY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillStyle = b.col; ctx.textAlign = 'center';
      ctx.fillText(`${fmt(b.val * 100, 1)}%`, bx + bw * 0.5, barBaseY - bh - 8);
      ctx.fillStyle = P.ink; ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(b.lbl, bx + bw * 0.5, barBaseY + 15);
      ctx.fillStyle = P.subtle; ctx.font = `500 9.5px ${FONT_MONO}`;
      ctx.fillText(`eq ${fmt(b.eq * 100, 0)}%`, bx + bw * 0.5, barBaseY + 29);
    });
    drawPill(ctx, rBars.x + 12, rBars.y + 20, 'PROBABILITY vs DASHED EQUILIBRIUM', P.ink, P);

    // --- BOTTOM-RIGHT PANEL: CONVERGENCE TRAJECTORY OVER 30 ORBITS ---
    const gt = drawGrid(ctx, rTraj, 0, 30, 0, 1.05, P, 5);
    ctx.save();
    roundRect(ctx, rTraj.x, rTraj.y, rTraj.w, rTraj.h, 12);
    ctx.clip();
    const cols = [P.emerald, P.amber, P.coral];
    for (let stIdx = 0; stIdx < 3; stIdx++) {
      // Equilibrium asymptote
      ctx.strokeStyle = hexA(cols[stIdx], 0.35);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gt.toX(0), gt.toY(mc.eq[stIdx]));
      ctx.lineTo(gt.toX(30), gt.toY(mc.eq[stIdx]));
      ctx.stroke();
      ctx.setLineDash([]);

      // Trajectory curve
      ctx.strokeStyle = cols[stIdx];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let k = 0; k <= 30; k++) {
        const sx = gt.toX(k), sy = gt.toY(mc.hist[k][stIdx]);
        if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    // Current orbit cursor
    const cxStep = gt.toX(steps);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(cxStep, rTraj.y + 28); ctx.lineTo(cxStep, rTraj.y + rTraj.h - 8); ctx.stroke();
    ctx.setLineDash([]);
    for (let stIdx = 0; stIdx < 3; stIdx++) {
      ctx.fillStyle = cols[stIdx];
      ctx.beginPath();
      ctx.arc(cxStep, gt.toY(mc.vNow[stIdx]), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    panelFrame(ctx, rTraj, P, roundRect, false);
    drawPill(ctx, rTraj.x + 12, rTraj.y + 20, 'CONVERGENCE CURVES (Orbits 0 → 30)', P.teal, P);

    state.computed = {
      pNom: fmt(mc.vNow[0] * 100, 1),
      pSafe: fmt(mc.vNow[2] * 100, 1)
    };
  }

  /* ==========================================================================
   * 17. SVD: EXACT 16x16 JACOBI SVD SATELLITE IMAGE COMPRESSION & SPECTRUM
   * ========================================================================== */
  const svdCache = { key: '', data: null };

  function buildTargetMatrix16(kind, noisePct) {
    const N = 16;
    const A = new Array(N);
    // Deterministic seeded PRNG so noise is stable across frames
    let seed = 1337 + Math.round(noisePct) * 97 + (kind === 'orbit' ? 19 : (kind === 'grid' ? 43 : 7));
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 4294967296) * 2 - 1;
    };

    for (let r = 0; r < N; r++) {
      A[r] = new Float64Array(N);
      const y = (r + 0.5) / N; // 0..1
      for (let c = 0; c < N; c++) {
        const x = (c + 0.5) / N; // 0..1
        let val = 0.05;
        if (kind === 'airfoil') {
          // Crisp cambered airfoil radar profile + soft aerodynamic flow halo
          const xc = (x - 0.12) / 0.78;
          if (xc >= 0 && xc <= 1) {
            const yt = 0.28 * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1015 * xc * xc * xc * xc) * 3.4;
            const yc = 0.54 - 0.10 * Math.sin(Math.PI * xc);
            const dy = Math.abs(y - yc);
            if (dy <= yt) val = 0.96 - 0.25 * (dy / Math.max(0.01, yt));
            else val = 0.08 + 0.22 * Math.exp(-Math.pow((dy - yt) / 0.12, 2));
          } else {
            val = 0.07 + 0.10 * Math.exp(-Math.pow(y - 0.52, 2) / 0.04);
          }
        } else if (kind === 'orbit') {
          // Ringed planet: bright central planet sphere + tilted elliptical Saturn ring!
          const dx = x - 0.5, dy = y - 0.5;
          const dist = Math.hypot(dx, dy);
          // Rotated ring coordinates (-28 deg)
          const ca = Math.cos(-0.48), sa = Math.sin(-0.48);
          const rx = dx * ca - dy * sa;
          const ry = dx * sa + dy * ca;
          const ringD = Math.hypot(rx / 0.44, ry / 0.13);
          const inRing = Math.exp(-Math.pow((ringD - 1.0) / 0.18, 2));
          const planet = dist < 0.24 ? (0.95 - 0.35 * (dist / 0.24) + 0.15 * (0.5 - dx - dy)) : 0;
          val = Math.max(0.05, Math.min(1.0, Math.max(planet, inRing * 0.88)));
        } else {
          // High-contrast airport runway crosshairs & parallel taxiway grid
          const run1 = Math.abs(y - 0.32) < 0.075 || Math.abs(y - 0.72) < 0.075;
          const run2 = Math.abs(x - 0.30) < 0.075 || Math.abs(x - 0.70) < 0.075;
          const diag = Math.abs((x - y)) < 0.055 && x > 0.22 && x < 0.78;
          val = (run1 && run2) ? 1.0 : ((run1 || run2) ? 0.82 : (diag ? 0.68 : 0.06));
        }
        const nAmp = (noisePct / 100) * 0.85;
        A[r][c] = Math.max(0, Math.min(1.15, val + rand() * nAmp));
      }
    }
    return A;
  }

  function computeExactSVD16(A) {
    const N = 16;
    // Form symmetric Gram matrix G = A^T A (16x16)
    const G = new Array(N);
    const V = new Array(N);
    for (let i = 0; i < N; i++) {
      G[i] = new Float64Array(N);
      V[i] = new Float64Array(N);
      V[i][i] = 1.0;
    }
    for (let i = 0; i < N; i++) {
      for (let j = i; j < N; j++) {
        let s = 0;
        for (let r = 0; r < N; r++) s += A[r][i] * A[r][j];
        G[i][j] = s;
        G[j][i] = s;
      }
    }

    // Classical cyclic Jacobi eigensolver on symmetric 16x16 G (6 sweeps => machine accuracy!)
    for (let sweep = 0; sweep < 6; sweep++) {
      for (let p = 0; p < N - 1; p++) {
        for (let q = p + 1; q < N; q++) {
          const gpq = G[p][q];
          if (Math.abs(gpq) < 1e-11) continue;
          const tau = (G[q][q] - G[p][p]) / (2 * gpq);
          const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
          const c = 1 / Math.sqrt(1 + t * t);
          const s = t * c;

          const gpp = G[p][p], gqq = G[q][q];
          G[p][p] = gpp - t * gpq;
          G[q][q] = gqq + t * gpq;
          G[p][q] = 0;
          G[q][p] = 0;

          for (let r = 0; r < N; r++) {
            if (r !== p && r !== q) {
              const grp = G[r][p], grq = G[r][q];
              G[r][p] = c * grp - s * grq;
              G[p][r] = G[r][p];
              G[r][q] = s * grp + c * grq;
              G[q][r] = G[r][q];
            }
            const vrp = V[r][p], vrq = V[r][q];
            V[r][p] = c * vrp - s * vrq;
            V[r][q] = s * vrp + c * vrq;
          }
        }
      }
    }

    // Sort eigenpairs descending by eigenvalue
    const order = [];
    for (let i = 0; i < N; i++) order.push({ idx: i, lam: Math.max(0, G[i][i]) });
    order.sort((a, b) => b.lam - a.lam);

    const sigma = new Float64Array(N);
    const U = new Array(N);
    const Vs = new Array(N);
    let totalEnergy = 0;

    for (let k = 0; k < N; k++) {
      const col = order[k].idx;
      const sig = Math.sqrt(order[k].lam);
      sigma[k] = sig;
      totalEnergy += sig * sig;

      const vk = new Float64Array(N);
      for (let r = 0; r < N; r++) vk[r] = V[r][col];
      Vs[k] = vk;

      const uk = new Float64Array(N);
      if (sig > 1e-8) {
        for (let r = 0; r < N; r++) {
          let sum = 0;
          for (let c = 0; c < N; c++) sum += A[r][c] * vk[c];
          uk[r] = sum / sig;
        }
      }
      U[k] = uk;
    }

    return { A, sigma, U, V: Vs, totalEnergy: Math.max(1e-9, totalEnergy) };
  }

  function getCachedSVD(img, noise) {
    const key = `${img}_${Math.round(noise)}`;
    if (svdCache.key === key && svdCache.data) return svdCache.data;
    const A = buildTargetMatrix16(img, noise);
    const data = computeExactSVD16(A);
    svdCache.key = key;
    svdCache.data = data;
    return data;
  }

  function heatColor(v, dark) {
    const u = Math.max(0, Math.min(1, v));
    // Clean perceptual deep-slate -> cobalt -> teal -> amber/cream heatmap
    let r, g, b;
    if (u < 0.35) {
      const f = u / 0.35;
      r = dark ? 24 + f * 12 : 244 - f * 185;
      g = dark ? 26 + f * 58 : 244 - f * 140;
      b = dark ? 34 + f * 150 : 246 - f * 35;
    } else if (u < 0.72) {
      const f = (u - 0.35) / 0.37;
      r = dark ? 36 + f * 12 : 59 - f * 36;
      g = dark ? 84 + f * 128 : 104 + f * 66;
      b = dark ? 184 + f * 12 : 211 - f * 52;
    } else {
      const f = (u - 0.72) / 0.28;
      r = dark ? 48 + f * 203 : 23 + f * 206;
      g = dark ? 212 + f * 24 : 170 + f * 14;
      b = dark ? 196 - f * 124 : 159 - f * 142;
    }
    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }

  function drawSVD(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, syncControlValues } = api;
    const p = state.params;

    if (state.anim.svdSweep && isLive(state)) {
      state.anim.svdTimer = (state.anim.svdTimer || 0) + speedOf(api);
      if (state.anim.svdTimer >= 24) {
        state.anim.svdTimer = 0;
        p.rank = Math.min(8, Math.round(Number(p.rank) || 1) + 1);
        if (p.rank >= 8) state.anim.svdSweep = false;
        if (syncControlValues) syncControlValues();
      }
    }

    const img = p.img || 'airfoil';
    const rank = clamp(Math.round(Number(p.rank) || 2), 1, 8);
    const noise = clamp(Number(p.noise) || 0, 0, 40);
    const svd = getCachedSVD(img, noise);

    // Reconstruct exact rank-k matrix A_k & individual k-th outer-product layer
    const N = 16;
    const recon = new Array(N);
    const layerK = new Array(N);
    let keptEnergy = 0;
    for (let k = 0; k < rank; k++) keptEnergy += svd.sigma[k] * svd.sigma[k];
    const energyPct = clamp((keptEnergy / svd.totalEnergy) * 100, 0, 100);
    // Bandwidth savings on 16x16 frame: k*(16+16) vs 16*16 = 256 (0% at rank 8, 87.5% at rank 1)
    const savedPct = clamp((1 - (rank * 32) / 256) * 100, 0, 99);

    for (let r = 0; r < N; r++) {
      recon[r] = new Float64Array(N);
      layerK[r] = new Float64Array(N);
      for (let c = 0; c < N; c++) {
        let sum = 0;
        for (let k = 0; k < rank; k++) sum += svd.sigma[k] * svd.U[k][r] * svd.V[k][c];
        recon[r][c] = sum;
        layerK[r][c] = svd.sigma[rank - 1] * svd.U[rank - 1][r] * svd.V[rank - 1][c];
      }
    }

    const rImg  = { x: 24, y: 18, w: 454, h: H - 36 };
    const rSpec = { x: 496, y: 18, w: W - 520, h: 310 };
    const rSave = { x: 496, y: 344, w: W - 520, h: 108 };

    // --- LEFT PANEL: 16x16 RANK-k SATELLITE RECONSTRUCTION + ORIGINAL THUMBNAIL ---
    panelFrame(ctx, rImg, P, roundRect, true);

    const mapX = rImg.x + 20;
    const mapY = rImg.y + 52;
    const cell = 17.5;
    const mapSize = cell * N; // 280px

    ctx.save();
    roundRect(ctx, mapX, mapY, mapSize, mapSize, 8);
    ctx.clip();
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        ctx.fillStyle = heatColor(recon[r][c], P.dark);
        ctx.fillRect(mapX + c * cell, mapY + r * cell, cell + 0.4, cell + 0.4);
      }
    }
    ctx.restore();
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1.4;
    roundRect(ctx, mapX, mapY, mapSize, mapSize, 8);
    ctx.stroke();

    // Right sub-column inside Left Panel: Original 16x16 thumbnail + Rank-k single layer
    const tx = mapX + mapSize + 18;
    const thumbCell = 7.25;
    const thumbSize = thumbCell * N; // 116px

    // Original Target Thumbnail
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.muted; ctx.textAlign = 'left';
    ctx.fillText('ORIGINAL (16×16)', tx, mapY + 8);
    const ty1 = mapY + 14;
    ctx.save();
    roundRect(ctx, tx, ty1, thumbSize, thumbSize, 6);
    ctx.clip();
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        ctx.fillStyle = heatColor(svd.A[r][c], P.dark);
        ctx.fillRect(tx + c * thumbCell, ty1 + r * thumbCell, thumbCell + 0.4, thumbCell + 0.4);
      }
    }
    ctx.restore();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, tx, ty1, thumbSize, thumbSize, 6); ctx.stroke();

    // Single Rank-k Outer-Product Layer σ_k u_k v_k^T
    const ty2 = ty1 + thumbSize + 28;
    ctx.fillStyle = P.teal;
    ctx.fillText(`LAYER ${rank} (σ${rank}·u${rank}v${rank}ᵀ)`, tx, ty2 - 6);
    let maxAbsL = 1e-4;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) maxAbsL = Math.max(maxAbsL, Math.abs(layerK[r][c]));
    ctx.save();
    roundRect(ctx, tx, ty2, thumbSize, thumbSize, 6);
    ctx.clip();
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const norm = 0.5 + 0.5 * (layerK[r][c] / maxAbsL);
        ctx.fillStyle = heatColor(norm, P.dark);
        ctx.fillRect(tx + c * thumbCell, ty2 + r * thumbCell, thumbCell + 0.4, thumbCell + 0.4);
      }
    }
    ctx.restore();
    ctx.strokeStyle = P.teal; ctx.lineWidth = 1.2;
    roundRect(ctx, tx, ty2, thumbSize, thumbSize, 6); ctx.stroke();

    // Bottom info strip in Left Panel
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`RANK k = ${rank} LAYERS · σ_${rank} = ${fmt(svd.sigma[rank - 1], 2)}`, mapX, rImg.y + rImg.h - 54);
    ctx.fillStyle = noise > 0 && rank <= 3 ? P.emerald : P.subtle;
    ctx.fillText(
      noise > 0 && rank <= 3
        ? `DENOISING ACTIVE: Low-rank SVD strips ${Math.round(noise)}% sensor static!`
        : `Stored ${rank * 32} values instead of 256 pixels (${fmt(savedPct, 0)}% smaller)`,
      mapX, rImg.y + rImg.h - 32
    );
    drawPill(ctx, rImg.x + 12, rImg.y + 20, `SATELLITE RECONSTRUCTION (Rank ${rank})`, P.teal, P);

    // --- TOP-RIGHT PANEL: SINGULAR VALUE SPECTRUM σ₁..σ₈ + CUMULATIVE ENERGY ---
    panelFrame(ctx, rSpec, P, roundRect, true);
    const sx0 = rSpec.x + 28, sw = rSpec.w - 52;
    const baseY = rSpec.y + 258, maxBarH = 176;
    const sigMax = Math.max(0.1, svd.sigma[0]);
    const stepW = sw / 8;

    // Horizontal reference gridlines
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    [0.25, 0.5, 0.75, 1.0].forEach(f => {
      const gy = baseY - f * maxBarH;
      ctx.beginPath(); ctx.moveTo(sx0 - 4, gy); ctx.lineTo(sx0 + sw + 4, gy); ctx.stroke();
    });

    // Draw σ₁..σ₈ bars
    const cumPts = [];
    let cumE = 0;
    for (let i = 0; i < 8; i++) {
      const kept = i < rank;
      const sig = svd.sigma[i];
      cumE += sig * sig;
      const cumFrac = clamp(cumE / svd.totalEnergy, 0, 1);
      const bh = clamp((sig / sigMax) * maxBarH, 4, maxBarH);
      const bx = sx0 + i * stepW + 5;
      const bw = stepW - 10;

      ctx.fillStyle = kept ? hexA(i === rank - 1 ? P.teal : P.blue, alphaFor(['rank', 'energy']) * 0.90) : hexA(P.subtle, 0.28);
      roundRect(ctx, bx, baseY - bh, bw, bh, 5);
      ctx.fill();
      if (kept) {
        ctx.strokeStyle = i === rank - 1 ? P.teal : P.blue;
        ctx.lineWidth = 1.2;
        roundRect(ctx, bx, baseY - bh, bw, bh, 5);
        ctx.stroke();
      }

      cumPts.push({ x: bx + bw * 0.5, y: baseY - cumFrac * maxBarH });

      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillStyle = kept ? P.ink : P.subtle;
      ctx.textAlign = 'center';
      ctx.fillText(`σ${i + 1}`, bx + bw * 0.5, baseY + 15);
      ctx.fillStyle = kept ? P.teal : P.subtle;
      ctx.font = `500 9.5px ${FONT_MONO}`;
      ctx.fillText(fmt(sig, 1), bx + bw * 0.5, baseY - bh - 7);
    }

    // Cumulative energy curve overlay (amber)
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    cumPts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
    ctx.stroke();
    cumPts.forEach((pt, i) => {
      ctx.fillStyle = i < rank ? P.amber : P.subtle;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, i === rank - 1 ? 5 : 3, 0, Math.PI * 2); ctx.fill();
    });

    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.amber; ctx.textAlign = 'right';
    ctx.fillText('Amber line = cumulative energy %', sx0 + sw, rSpec.y + rSpec.h - 14);
    drawPill(ctx, rSpec.x + 12, rSpec.y + 20, 'SINGULAR VALUE SPECTRUM σ₁..σ₈', P.blue, P);

    // --- BOTTOM-RIGHT PANEL: ENERGY & COMPRESSION METERS ---
    panelFrame(ctx, rSave, P, roundRect, true);
    const mx0 = rSave.x + 16, mw = rSave.w - 32;
    const eCol = energyPct >= 90 ? P.emerald : P.amber;

    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText('IMAGE ENERGY KEPT', mx0, rSave.y + 24);
    ctx.fillStyle = eCol; ctx.textAlign = 'right';
    ctx.fillText(`${fmt(energyPct, 1)}%`, mx0 + mw, rSave.y + 24);
    ctx.fillStyle = P.gridBold; roundRect(ctx, mx0, rSave.y + 32, mw, 11, 5); ctx.fill();
    ctx.fillStyle = eCol; roundRect(ctx, mx0, rSave.y + 32, Math.max(4, mw * (energyPct / 100)), 11, 5); ctx.fill();

    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText('BANDWIDTH SAVED', mx0, rSave.y + 68);
    ctx.fillStyle = P.blue; ctx.textAlign = 'right';
    ctx.fillText(`${fmt(savedPct, 1)}%`, mx0 + mw, rSave.y + 68);
    ctx.fillStyle = P.gridBold; roundRect(ctx, mx0, rSave.y + 76, mw, 11, 5); ctx.fill();
    ctx.fillStyle = P.blue; roundRect(ctx, mx0, rSave.y + 76, Math.max(4, mw * (savedPct / 100)), 11, 5); ctx.fill();

    state.computed = { energy: fmt(energyPct, 1), saved: fmt(savedPct, 1) };
  }

  /* ==========================================================================
   * 18. CONVOLUTION (f * g): QUADCOPTER IMU SMOOTHING & SLIDING KERNEL
   * ========================================================================== */
  const convCache = { key: '', xs: null, raw: null, out: null };

  function evalImuRaw(tau) {
    const clean = 0.95 * Math.exp(-0.42 * (tau + 0.6) * (tau + 0.6)) + 0.52 * Math.tanh(1.4 * (tau - 0.55)) + 0.25;
    const vib = 0.28 * Math.sin(13.5 * tau) + 0.18 * Math.cos(22.0 * tau + 0.6)
      + 0.92 * Math.exp(-Math.pow((tau - 0.85) / 0.11, 2))
      - 0.78 * Math.exp(-Math.pow((tau + 1.35) / 0.10, 2));
    return clean + vib;
  }

  function evalKernel(kern, u, w) {
    const ww = Math.max(0.20, w);
    if (kern === 'box') {
      return Math.abs(u) <= ww * 0.5 ? 1 / ww : 0;
    }
    if (kern === 'exp') {
      const tc = ww * 0.52;
      return u >= 0 ? (1 / tc) * Math.exp(-u / tc) : 0;
    }
    const sig = ww * 0.40;
    return (1 / (sig * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * (u / sig) * (u / sig));
  }

  function evalConvAt(kern, t, w) {
    const span = Math.max(1.8, w * 3.0);
    const steps = 96;
    const lo = t - span, hi = t + span;
    const du = (hi - lo) / steps;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      const tau = lo + (i + 0.5) * du;
      sum += evalImuRaw(tau) * evalKernel(kern, t - tau, w) * du;
    }
    return sum;
  }

  function getCachedConvCurve(kern, w) {
    const key = `${kern}_${w.toFixed(2)}`;
    if (convCache.key === key && convCache.out) return convCache;
    const M = 180;
    const xs = new Float64Array(M + 1);
    const raw = new Float64Array(M + 1);
    const out = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) {
      const x = -3.2 + (i / M) * 6.4;
      xs[i] = x;
      raw[i] = evalImuRaw(x);
      out[i] = evalConvAt(kern, x, w);
    }
    convCache.key = key;
    convCache.xs = xs;
    convCache.raw = raw;
    convCache.out = out;
    return convCache;
  }

  function drawConv(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawHandle, drawGrid, syncControlValues, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;

    if (p.playing && state.dragHandle !== 'conv_t' && isLive(state)) {
      p.shift = Number(p.shift) + 0.018 * speedOf(api);
      if (p.shift > 3.0) p.shift = -3.0;
      if (syncControlValues) syncControlValues();
    }

    const kern = p.kern || 'gauss';
    const shift = clamp(Number(p.shift) || 0, -3.0, 3.0);
    const width = clamp(Number(p.width) || 0.65, 0.25, 1.60);
    const curve = getCachedConvCurve(kern, width);
    const convVal = evalConvAt(kern, shift, width);

    const rImu  = { x: 24, y: 18, w: W - 48, h: 174 };
    const rConv = { x: 24, y: 208, w: W - 48, h: 244 };

    // --- TOP PANEL: QUADCOPTER IMU SIGNAL vs SMOOTHED FLIGHT TRACE ---
    const gTop = drawGrid(ctx, rImu, -3.2, 3.2, -1.2, 2.5, P, 1);

    ctx.save();
    roundRect(ctx, rImu.x, rImu.y, rImu.w, rImu.h, 12);
    ctx.clip();

    // Raw noisy IMU trace (subtle coral)
    ctx.strokeStyle = hexA(P.coral, alphaFor('f') * 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < curve.xs.length; i++) {
      const sx = gTop.toX(curve.xs[i]), sy = gTop.toY(curve.raw[i]);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Preview of full smoothed curve (faint emerald dashed)
    ctx.strokeStyle = hexA(P.emerald, 0.30);
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < curve.xs.length; i++) {
      const sx = gTop.toX(curve.xs[i]), sy = gTop.toY(curve.out[i]);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Active traced convolution output (f * g)(t) up to current cursor shift
    ctx.globalAlpha = alphaFor(['conv', 'convVal']);
    ctx.strokeStyle = P.emerald;
    ctx.lineWidth = 3.0;
    const tracedPts = [];
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < curve.xs.length; i++) {
      if (curve.xs[i] > shift) break;
      const sx = gTop.toX(curve.xs[i]), sy = gTop.toY(curve.out[i]);
      if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
      if (i % 6 === 0) tracedPts.push({ x: sx, y: sy });
    }
    const txOut = gTop.toX(shift), tyOut = gTop.toY(convVal);
    if (started) ctx.lineTo(txOut, tyOut);
    ctx.stroke();
    if (tracedPts.length >= 2) fx.drawFlowDots(ctx, tracedPts, P.emerald, state.anim.t, 0.9, 5);
    ctx.globalAlpha = 1;

    // Vertical time link & output dot
    ctx.strokeStyle = hexA(P.amber, 0.55);
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(txOut, rImu.y + 30); ctx.lineTo(txOut, rImu.y + rImu.h); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = P.emerald;
    ctx.beginPath(); ctx.arc(txOut, tyOut, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (isHi(['conv', 'convVal'])) fx.drawHoverPulse(ctx, txOut, tyOut, P.emerald, state.anim.t);

    panelFrame(ctx, rImu, P, roundRect, false);
    drawPill(ctx, rImu.x + 12, rImu.y + 20, 'DRONE IMU · Raw Coral Spikes vs Clean Emerald Output (f * g)(t)', P.emerald, P);
    drawPill(ctx, rImu.x + rImu.w - 12, rImu.y + 20, `(f*g)(${fmt(shift, 2)}) = ${fmt(convVal, 2)}`, P.emerald, P, 'right');

    // --- BOTTOM PANEL: SLIDING KERNEL g(t - τ) + SHADED OVERLAP PRODUCT ---
    const gBot = drawGrid(ctx, rConv, -3.2, 3.2, -1.2, 2.6, P, 1);
    const y0 = gBot.toY(0);
    setMap({ rConv, xMin: -3.0, xMax: 3.0 });

    ctx.save();
    roundRect(ctx, rConv.x, rConv.y, rConv.w, rConv.h, 12);
    ctx.clip();

    // Scale kernel visually so it reads crisply on the plot even when narrow
    const kPeak = Math.max(0.5, evalKernel(kern, kern === 'exp' ? 0.001 : 0, width));
    const kVisScale = Math.min(1.0, 1.9 / kPeak);

    // Shaded overlap product f(τ)·g(t - τ)
    const M = 220;
    for (let i = 0; i < M; i++) {
      const t1 = -3.2 + (i / M) * 6.4;
      const t2 = -3.2 + ((i + 1) / M) * 6.4;
      const tm = (t1 + t2) * 0.5;
      const kv = evalKernel(kern, shift - tm, width);
      if (kv < 0.01) continue;
      const prod = evalImuRaw(tm) * kv * kVisScale;
      const px1 = gBot.toX(t1), px2 = gBot.toX(t2), py = gBot.toY(clamp(prod, -1.2, 2.5));
      ctx.fillStyle = hexA(prod >= 0 ? P.teal : P.coral, alphaFor(['conv', 'width', 'shift']) * 0.36);
      ctx.fillRect(px1, Math.min(py, y0), Math.max(1, px2 - px1 + 0.5), Math.abs(py - y0));
    }

    // Raw signal f(τ) in cobalt blue
    ctx.globalAlpha = alphaFor('f');
    ctx.strokeStyle = hexA(P.blue, 0.85);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i < curve.xs.length; i++) {
      const sx = gBot.toX(curve.xs[i]), sy = gBot.toY(curve.raw[i]);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Sliding flipped filter kernel g(t - τ) in amber!
    ctx.globalAlpha = alphaFor(['g', 'width', 'shift']);
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = hexA(P.amber, 0.14);
    ctx.beginPath();
    ctx.moveTo(gBot.toX(-3.2), y0);
    for (let i = 0; i <= M; i++) {
      const tau = -3.2 + (i / M) * 6.4;
      const kv = evalKernel(kern, shift - tau, width) * kVisScale;
      ctx.lineTo(gBot.toX(tau), gBot.toY(kv));
    }
    ctx.lineTo(gBot.toX(3.2), y0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Vertical sweep marker at τ = t
    const cxShift = gBot.toX(shift);
    ctx.strokeStyle = hexA(P.amber, 0.75);
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cxShift, rConv.y); ctx.lineTo(cxShift, y0); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Connector flow dots streaming upward from overlap region to output point
    fx.drawFlowDots(ctx, [{ x: cxShift, y: rConv.y + 10 }, { x: txOut, y: rImu.y + rImu.h - 6 }], P.teal, state.anim.t, 1.4, 3);

    panelFrame(ctx, rConv, P, roundRect, false);
    drawHandle(ctx, 'conv_t', cxShift, y0, P.amber, `t=${fmt(shift, 2)}`, P, 8, true);
    const kNames = { box: 'Moving Avg Box', gauss: 'Gaussian Bell', exp: 'Causal RC Decay' };
    drawPill(ctx, rConv.x + 12, rConv.y + 20, `SLIDING KERNEL g(t−τ) · ${kNames[kern] || kern} (w=${fmt(width, 2)})`, P.amber, P);
    drawPill(ctx, rConv.x + rConv.w - 12, rConv.y + 20, 'Teal area = weighted average ∫f(τ)g(t−τ)dτ', P.teal, P, 'right');

    state.computed = { convVal: fmt(convVal, 2) };
  }

  /* ==========================================================================
   * 19. VECTOR FIELD: DIVERGENCE & CURL WIND-TUNNEL + PADDLEWHEEL PROBE
   * ========================================================================== */
  function evalVF(x, y, src, swirl) {
    // Exact linear Helmholtz field: div(F) = src everywhere, curl(F) = swirl everywhere!
    return {
      u: 0.5 * src * x - 0.5 * swirl * y,
      v: 0.5 * src * y + 0.5 * swirl * x
    };
  }

  function spawnVFParticle() {
    return {
      x: (Math.random() * 2 - 1) * 2.25,
      y: (Math.random() * 2 - 1) * 1.70,
      age: Math.random() * 120,
      maxAge: 90 + Math.random() * 90,
      px: 0,
      py: 0,
      hasPrev: false
    };
  }

  function drawVectorField(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawHandle, drawGrid, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;

    const src   = clamp(Number(p.src)   || 0, -2.0, 2.0);
    const swirl = clamp(Number(p.swirl) || 0, -2.0, 2.0);
    const px    = clamp(Number(p.px)    || 0, -1.8, 1.8);
    const py    = clamp(Number(p.py)    || 0, -1.4, 1.4);

    if (!Array.isArray(state.anim.vfParticles) || state.anim.vfParticles.length < 85) {
      state.anim.vfParticles = [];
      for (let i = 0; i < 85; i++) state.anim.vfParticles.push(spawnVFParticle());
    }
    if (typeof state.anim.vfWheelAng !== 'number' || !Number.isFinite(state.anim.vfWheelAng)) {
      state.anim.vfWheelAng = 0;
    }

    const spd = speedOf(api);
    if (isLive(state)) {
      state.anim.vfWheelAng += swirl * 0.052 * spd;
      const dt = 0.022 * spd;
      const pts = state.anim.vfParticles;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        pt.px = pt.x;
        pt.py = pt.y;
        pt.hasPrev = true;
        // RK2 advection
        const k1 = evalVF(pt.x, pt.y, src, swirl);
        const k2 = evalVF(pt.x + 0.5 * dt * k1.u, pt.y + 0.5 * dt * k1.v, src, swirl);
        pt.x += dt * k2.u;
        pt.y += dt * k2.v;
        pt.age += spd;
        const r2 = pt.x * pt.x + pt.y * pt.y;
        const outOfBounds = Math.abs(pt.x) > 2.35 || Math.abs(pt.y) > 1.80 || pt.age > pt.maxAge || (src < -0.15 && r2 < 0.025);
        if (outOfBounds) {
          if (src > 0.25 && Math.random() < 0.45) {
            const ang = Math.random() * Math.PI * 2;
            const rr = 0.08 + Math.random() * 0.35;
            pt.x = Math.cos(ang) * rr;
            pt.y = Math.sin(ang) * rr;
          } else {
            pt.x = (Math.random() * 2 - 1) * 2.25;
            pt.y = (Math.random() * 2 - 1) * 1.70;
          }
          pt.age = 0;
          pt.hasPrev = false;
        }
      }
    }

    const rField  = { x: 24, y: 18, w: 564, h: H - 36 };
    const rMeters = { x: 606, y: 18, w: W - 630, h: H - 36 };

    // --- LEFT PANEL: AERODYNAMIC WIND TUNNEL STREAMLINES & PADDLEWHEEL PROBE ---
    const g = drawGrid(ctx, rField, -2.3, 2.3, -1.75, 1.75, P, 0.5);
    setMap({ rField, xMin: -2.3, xMax: 2.3, yMin: -1.75, yMax: 1.75 });

    ctx.save();
    roundRect(ctx, rField.x, rField.y, rField.w, rField.h, 12);
    ctx.clip();

    // Central emitter / vortex core rings at (0, 0)
    const ox = g.toX(0), oy = g.toY(0);
    if (Math.abs(src) > 0.08) {
      const sCol = src > 0 ? P.teal : P.coral;
      for (let k = 0; k < 3; k++) {
        const rawPh = ((state.anim.t * 0.45 + k / 3) % 1 + 1) % 1;
        const ph = src > 0 ? rawPh : (1 - rawPh);
        ctx.strokeStyle = hexA(sCol, (1 - Math.abs(ph - 0.5) * 1.8) * 0.35);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ox, oy, 10 + ph * 64, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Crisp vector field lattice (13 x 9)
    for (let gx = -2.0; gx <= 2.01; gx += 0.4) {
      for (let gy = -1.4; gy <= 1.41; gy += 0.35) {
        const f = evalVF(gx, gy, src, swirl);
        const mag = Math.hypot(f.u, f.v);
        if (mag < 0.03) continue;
        const visLen = clamp(mag * 13, 5, 22);
        const sx = g.toX(gx), sy = g.toY(gy);
        const ex = sx + (f.u / mag) * visLen;
        const ey = sy - (f.v / mag) * visLen;
        const vCol = Math.abs(swirl) > Math.abs(src) ? P.violet : (src >= 0 ? P.teal : P.coral);
        drawArrow(ctx, sx, sy, ex, ey, hexA(vCol, clamp(0.22 + mag * 0.16, 0.22, 0.58)), 1.35, 5);
      }
    }

    // Streaming aerodynamic tracer particles with wakes
    const pCol = Math.abs(swirl) > Math.abs(src) ? P.violet : (src >= 0 ? P.blue : P.coral);
    const pts = state.anim.vfParticles;
    ctx.lineCap = 'round';
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const lifeU = clamp(pt.age / pt.maxAge, 0, 1);
      const a = Math.sin(lifeU * Math.PI) * 0.85;
      if (a < 0.04) continue;
      const sx = g.toX(pt.x), sy = g.toY(pt.y);
      if (pt.hasPrev) {
        const lx = g.toX(pt.px), ly = g.toY(pt.py);
        const dx = sx - lx, dy = sy - ly;
        if (Math.hypot(dx, dy) < 28) {
          ctx.strokeStyle = hexA(pCol, a * 0.72);
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(sx - dx * 3.5, sy - dy * 3.5);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
      }
      ctx.fillStyle = hexA(pCol, a);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Micro-Paddlewheel Probe at (px, py)!
    const prx = g.toX(px), pry = g.toY(py);
    const localF = evalVF(px, py, src, swirl);
    const localMag = Math.hypot(localF.u, localF.v);

    // Divergence breathing halo ring around probe
    const divCol = Math.abs(src) < 0.05 ? P.subtle : (src > 0 ? P.teal : P.coral);
    const divPulsePhase = ((state.anim.t * 0.7) % 1 + 1) % 1;
    const divRingR = Math.abs(src) < 0.05
      ? 24
      : (src > 0 ? 18 + divPulsePhase * (10 + Math.abs(src) * 10) : 18 + (1 - divPulsePhase) * (10 + Math.abs(src) * 10));
    ctx.globalAlpha = alphaFor(['div', 'src', 'divVal']);
    ctx.strokeStyle = hexA(divCol, Math.abs(src) < 0.05 ? 0.45 : 0.75 * (1 - Math.abs(divPulsePhase - 0.5)));
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(prx, pry, divRingR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Local velocity vector arrow at probe (amber)
    if (localMag > 0.04) {
      const aLen = clamp(localMag * 34, 16, 78);
      const ax = prx + (localF.u / localMag) * aLen;
      const ay = pry - (localF.v / localMag) * aLen;
      drawArrow(ctx, prx, pry, ax, ay, P.amber, 3.2, 10);
      fx.drawFlowDots(ctx, [{ x: prx, y: pry }, { x: ax, y: ay }], P.amber, state.anim.t, 1.2, 3);
    }

    // 4-Blade Rotating Micro-Paddlewheel (spins strictly at speed proportional to Curl!)
    ctx.save();
    ctx.translate(prx, pry);
    ctx.rotate(-state.anim.vfWheelAng);
    const wheelCol = Math.abs(swirl) < 0.05 ? P.muted : P.violet;
    ctx.globalAlpha = alphaFor(['curl', 'swirl', 'curlVal']);
    ctx.strokeStyle = wheelCol;
    ctx.fillStyle = wheelCol;
    ctx.lineWidth = 2.6;
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const bx2 = Math.cos(a) * 18, by2 = Math.sin(a) * 18;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx2, by2); ctx.stroke();
      // Tiny paddle cup at tip
      ctx.save();
      ctx.translate(bx2, by2);
      ctx.rotate(a);
      roundRect(ctx, -3, -5, 6, 10, 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    if (isHi(['div', 'src', 'divVal'])) fx.drawHoverPulse(ctx, prx, pry, divCol, state.anim.t);
    if (isHi(['curl', 'swirl', 'curlVal'])) fx.drawHoverPulse(ctx, prx, pry, P.violet, state.anim.t);

    panelFrame(ctx, rField, P, roundRect, false);
    drawHandle(ctx, 'vf_probe', prx, pry, P.ink, 'probe', P, 7, true);
    drawPill(ctx, rField.x + 12, rField.y + 20, 'AIRFLOW WIND TUNNEL · Drag micro-paddlewheel!', P.ink, P);

    // --- RIGHT PANEL: DIVERGENCE, CURL & LOCAL VELOCITY GAUGES ---
    panelFrame(ctx, rMeters, P, roundRect, true);

    function drawBiGauge(topY, title, val, maxAbs, posCol, negCol, posLbl, negLbl, zeroLbl) {
      const gx0 = rMeters.x + 16, gw = rMeters.w - 32;
      const midX = gx0 + gw * 0.5;
      const col = Math.abs(val) < 0.05 ? P.emerald : (val > 0 ? posCol : negCol);

      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillStyle = P.ink; ctx.textAlign = 'left';
      ctx.fillText(title, gx0, topY);
      ctx.fillStyle = col; ctx.textAlign = 'right';
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.fillText(val >= 0 ? `+${fmt(val, 2)}` : fmt(val, 2), gx0 + gw, topY);

      ctx.fillStyle = P.gridBold;
      roundRect(ctx, gx0, topY + 12, gw, 14, 7);
      ctx.fill();
      const fillW = clamp(val / maxAbs, -1, 1) * (gw * 0.5);
      ctx.fillStyle = col;
      if (Math.abs(fillW) > 1) {
        roundRect(ctx, Math.min(midX, midX + fillW), topY + 12, Math.abs(fillW), 14, 4);
        ctx.fill();
      }
      // Zero tick
      ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(midX, topY + 9); ctx.lineTo(midX, topY + 29); ctx.stroke();

      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillStyle = col; ctx.textAlign = 'center';
      const status = Math.abs(val) < 0.05 ? zeroLbl : (val > 0 ? posLbl : negLbl);
      ctx.fillText(status, midX, topY + 44);
    }

    drawBiGauge(rMeters.y + 56, 'DIVERGENCE (∇·F)', src, 2.0, P.teal, P.coral, 'SOURCE (Expanding out)', 'SINK (Sucking inward)', 'INCOMPRESSIBLE (div = 0)');
    drawBiGauge(rMeters.y + 150, 'CURL (∇×F)', swirl, 2.0, P.violet, P.amber, 'CCW VORTEX SPIN', 'CW VORTEX SPIN', 'IRROTATIONAL (No spin!)');

    // Bottom Local Velocity Compass Card
    const cardY = rMeters.y + 236;
    const cardH = rMeters.h - 252;
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = P.gridBold;
    ctx.lineWidth = 1;
    roundRect(ctx, rMeters.x + 14, cardY, rMeters.w - 28, cardH, 10);
    ctx.fill();
    ctx.stroke();

    const ccx = rMeters.x + rMeters.w * 0.5;
    const ccy = cardY + 72;
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(ccx, ccy, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ccx - 42, ccy); ctx.lineTo(ccx + 42, ccy);
    ctx.moveTo(ccx, ccy - 42); ctx.lineTo(ccx, ccy + 42);
    ctx.stroke();
    if (localMag > 0.02) {
      const cl = clamp(localMag * 18, 8, 35);
      drawArrow(ctx, ccx, ccy, ccx + (localF.u / localMag) * cl, ccy - (localF.v / localMag) * cl, P.amber, 2.8, 8);
    }
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'center';
    ctx.fillText(`LOCAL VELOCITY F(${fmt(px, 1)}, ${fmt(py, 1)})`, ccx, cardY + 20);
    ctx.fillStyle = P.amber;
    ctx.fillText(`(${fmt(localF.u, 2)}, ${fmt(localF.v, 2)}) · |F|=${fmt(localMag, 2)}`, ccx, cardY + cardH - 16);

    drawPill(ctx, rMeters.x + 12, rMeters.y + 20, 'PROBE TELEMETRY', P.blue, P);

    state.computed = { divVal: fmt(src, 2), curlVal: fmt(swirl, 2) };
  }

  /* ==========================================================================
   * 20. BODE & DECIBELS: JET ENGINE ACOUSTIC METER & LOG/LIN BODE PLOT
   * ========================================================================== */
  function drawBode(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawHandle, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;

    const freq   = clamp(Number(p.freq)   || 500, 10, 5000);
    const cutoff = clamp(Number(p.cutoff) || 250, 50, 1500);
    const scale  = p.scale === 'lin' ? 'lin' : 'log';

    const u = freq / cutoff;
    const ampRatio = 1 / Math.sqrt(1 + u * u);
    const powerRatio = 1 / (1 + u * u); // Linear power ratio P_out / P_in
    const gainDb = 20 * Math.log10(Math.max(1e-6, ampRatio)); // -10*log10(1+u^2)

    const rSound = { x: 24, y: 18, w: W - 48, h: 150 };
    const rBode  = { x: 24, y: 184, w: W - 48, h: 268 };

    // --- TOP PANEL: JET ENGINE ACOUSTIC WAVE + LINEAR vs dB METER ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rSound.x, rSound.y, rSound.w, rSound.h, 12);
    ctx.fill();
    roundRect(ctx, rSound.x, rSound.y, rSound.w, rSound.h, 12);
    ctx.clip();

    // Left: Stylized jet turbine nozzle + Input vs Filtered Output sound wave
    const engX = rSound.x + 28, engY = rSound.y + 92;
    ctx.fillStyle = P.dark ? '#272727' : '#E4E4E7';
    ctx.strokeStyle = P.axis; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(engX, engY - 24); ctx.lineTo(engX + 42, engY - 18);
    ctx.lineTo(engX + 52, engY - 11); ctx.lineTo(engX + 52, engY + 11);
    ctx.lineTo(engX + 42, engY + 18); ctx.lineTo(engX, engY + 24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Spinning intake fan hub
    ctx.strokeStyle = P.blue; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const fa = state.anim.t * 4 + (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(engX + 8, engY);
      ctx.lineTo(engX + 8 + Math.cos(fa) * 6, engY + Math.sin(fa) * 16);
      ctx.stroke();
    }

    // Input acoustic wave (blue, full amplitude) -> RC Filter Box -> Filtered Output wave (teal, scaled by ampRatio)
    const wInX = engX + 64, wInW = 148;
    const filtX = wInX + wInW + 12, filtW = 66;
    const wOutX = filtX + filtW + 12, wOutW = 156;
    const visFreq = 1.2 + Math.log10(freq / 10) * 2.4;

    ctx.strokeStyle = hexA(P.blue, 0.85);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 70; i++) {
      const uu = i / 70;
      const sx = wInX + uu * wInW;
      const sy = engY - Math.sin(uu * Math.PI * 2 * visFreq - state.anim.t * 5) * 24;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Low-pass filter module
    ctx.fillStyle = P.bg; ctx.strokeStyle = P.emerald; ctx.lineWidth = 1.8;
    roundRect(ctx, filtX, engY - 24, filtW, 48, 8); ctx.fill(); ctx.stroke();
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.fillStyle = P.emerald; ctx.textAlign = 'center';
    ctx.fillText('LPF', filtX + filtW * 0.5, engY - 5);
    ctx.fillStyle = P.ink;
    ctx.fillText(`${Math.round(cutoff)}Hz`, filtX + filtW * 0.5, engY + 11);

    // Output attenuated acoustic wave (teal)
    const outAmpPx = Math.max(1.5, ampRatio * 24);
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 70; i++) {
      const uu = i / 70;
      const sx = wOutX + uu * wOutW;
      const sy = engY - Math.sin(uu * Math.PI * 2 * visFreq - state.anim.t * 5) * outAmpPx;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Right side of Top Panel: Glowing dB SPL vs Linear Power Ratio comparison
    const mx0 = rSound.x + 506, mw = rSound.w - 524;
    const dbNorm = clamp((gainDb + 40) / 40, 0.02, 1);
    const dbCol = gainDb > -3.5 ? P.emerald : (gainDb > -15 ? P.amber : P.coral);

    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText('DECIBEL SCALE (Log)', mx0, rSound.y + 52);
    ctx.fillStyle = dbCol; ctx.textAlign = 'right';
    ctx.fillText(`${fmt(gainDb, 1)} dB`, mx0 + mw, rSound.y + 52);
    ctx.fillStyle = P.gridBold; roundRect(ctx, mx0, rSound.y + 60, mw, 13, 6); ctx.fill();
    ctx.fillStyle = dbCol; roundRect(ctx, mx0, rSound.y + 60, Math.max(4, mw * dbNorm), 13, 6); ctx.fill();

    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText('LINEAR AMPLITUDE |H(f)|', mx0, rSound.y + 98);
    ctx.fillStyle = P.violet; ctx.textAlign = 'right';
    const ratioStr = ampRatio >= 0.01 ? `${fmt(ampRatio, 2)}× (${fmt(powerRatio * 100, 1)}% pwr)` : `${fmt(ampRatio, 3)}×`;
    ctx.fillText(ratioStr, mx0 + mw, rSound.y + 98);
    ctx.fillStyle = P.gridBold; roundRect(ctx, mx0, rSound.y + 106, mw, 13, 6); ctx.fill();
    ctx.fillStyle = P.violet; roundRect(ctx, mx0, rSound.y + 106, Math.max(2, mw * clamp(ampRatio, 0, 1)), 13, 6); ctx.fill();

    ctx.font = `500 10px ${FONT_MONO}`;
    ctx.fillStyle = P.subtle; ctx.textAlign = 'left';
    ctx.fillText(ampRatio < 0.12 ? 'Crushed near 0 linearly — crisp in dB!' : `10× freq = −20 dB (0.10× amp · 1% power)`, mx0, rSound.y + 136);
    ctx.restore();

    panelFrame(ctx, rSound, P, roundRect, false);
    drawPill(ctx, rSound.x + 12, rSound.y + 20, `ACOUSTIC LOW-PASS FILTER · f = ${Math.round(freq)} Hz`, P.blue, P);

    // --- BOTTOM PANEL: INTERACTIVE BODE MAGNITUDE PLOT (LOG vs LIN) ---
    const padL = 54, padR = 24, padT = 38, padB = 34;
    const px0 = rBode.x + padL, pw = rBode.w - padL - padR;
    const py0 = rBode.y + padT, ph = rBode.h - padT - padB;
    const fMin = 10, fMax = 5000;
    const logMin = Math.log10(fMin), logMax = Math.log10(fMax);
    const dbMin = -42, dbMax = 4;

    const toX = (f) => {
      const fc = clamp(f, fMin, fMax);
      const frac = scale === 'log'
        ? (Math.log10(fc) - logMin) / (logMax - logMin)
        : (fc - fMin) / (fMax - fMin);
      return px0 + frac * pw;
    };
    const toY = (db) => py0 + ((dbMax - clamp(db, dbMin, dbMax)) / (dbMax - dbMin)) * ph;

    setMap({ px0, pw, scale, fMin, fMax, logMin, logMax });

    ctx.save();
    roundRect(ctx, rBode.x, rBode.y, rBode.w, rBode.h, 12);
    ctx.clip();

    // Horizontal dB gridlines (0, -3, -10, -20, -30, -40)
    [0, -10, -20, -30, -40].forEach(db => {
      const sy = Math.round(toY(db)) + 0.5;
      ctx.strokeStyle = db === 0 ? P.axis : P.grid;
      ctx.lineWidth = db === 0 ? 1.25 : 1;
      ctx.beginPath(); ctx.moveTo(px0, sy); ctx.lineTo(px0 + pw, sy); ctx.stroke();
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillStyle = P.subtle; ctx.textAlign = 'right';
      ctx.fillText(`${db}dB`, px0 - 8, sy + 3);
    });

    // Vertical frequency gridlines (Log decades vs Linear kHz)
    const ticks = scale === 'log'
      ? [10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000]
      : [10, 1000, 2000, 3000, 4000, 5000];
    const majorTicks = scale === 'log' ? [10, 100, 1000, 5000] : [10, 1000, 2000, 3000, 4000, 5000];
    ticks.forEach(ft => {
      const sx = Math.round(toX(ft)) + 0.5;
      const isMaj = majorTicks.includes(ft);
      ctx.strokeStyle = isMaj ? P.gridBold : P.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx, py0); ctx.lineTo(sx, py0 + ph); ctx.stroke();
      if (isMaj) {
        ctx.font = `600 10px ${FONT_MONO}`;
        ctx.fillStyle = P.subtle; ctx.textAlign = 'center';
        ctx.fillText(ft >= 1000 ? `${ft / 1000}kHz` : `${ft}Hz`, sx, py0 + ph + 16);
      }
    });

    // Asymptotic Bode Straight-Line Guide (0 dB flat -> -20 dB/decade slope!)
    const cutX = toX(cutoff);
    const yZero = toY(0);
    const yCut3 = toY(-3.01);
    const fEnd = Math.min(fMax, cutoff * 100);
    const dbAsymEnd = -20 * Math.log10(Math.max(1, fEnd / cutoff));
    ctx.strokeStyle = hexA(P.amber, 0.65);
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toX(fMin), yZero);
    ctx.lineTo(cutX, yZero);
    if (scale === 'log') {
      ctx.lineTo(toX(fEnd), toY(dbAsymEnd));
    } else {
      for (let i = 1; i <= 40; i++) {
        const ff = cutoff + (i / 40) * (fMax - cutoff);
        ctx.lineTo(toX(ff), toY(-20 * Math.log10(ff / cutoff)));
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Exact Bode Magnitude Curve (cobalt blue) + flow dots
    ctx.globalAlpha = alphaFor(['gainDb', 'freq', 'cutoff']);
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 2.8;
    const bodePts = [];
    ctx.beginPath();
    const Npts = 200;
    for (let i = 0; i <= Npts; i++) {
      const frac = i / Npts;
      const ff = scale === 'log' ? Math.pow(10, logMin + frac * (logMax - logMin)) : fMin + frac * (fMax - fMin);
      const uu = ff / cutoff;
      const db = -10 * Math.log10(1 + uu * uu);
      const sx = toX(ff), sy = toY(db);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      if (i % 7 === 0) bodePts.push({ x: sx, y: sy });
    }
    ctx.stroke();
    fx.drawFlowDots(ctx, bodePts, P.teal, state.anim.t, 0.85, 6);
    ctx.globalAlpha = 1;

    // -3 dB Cutoff marker crosshair
    ctx.strokeStyle = hexA(P.emerald, 0.75);
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cutX, py0); ctx.lineTo(cutX, py0 + ph);
    ctx.moveTo(px0, yCut3); ctx.lineTo(cutX, yCut3);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.emerald;
    ctx.beginPath(); ctx.arc(cutX, yCut3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.fillStyle = P.emerald; ctx.textAlign = 'left';
    ctx.fillText(`−3 dB cutoff (${Math.round(cutoff)} Hz)`, Math.min(cutX + 8, px0 + pw - 140), yCut3 - 8);

    if (scale === 'log') {
      const decX = toX(Math.min(fMax, cutoff * 4));
      const decY = toY(-20 * Math.log10(Math.min(fMax, cutoff * 4) / cutoff));
      ctx.fillStyle = P.amber; ctx.textAlign = 'left';
      ctx.fillText('−20 dB / decade', Math.min(decX + 8, px0 + pw - 108), clamp(decY - 10, py0 + 26, py0 + ph - 16));
    } else {
      ctx.fillStyle = P.coral; ctx.textAlign = 'right';
      ctx.fillText('Notice low frequencies crushed on linear axis!', px0 + pw - 8, py0 + 22);
    }
    ctx.restore();

    const curX = toX(freq), curY = toY(gainDb);
    if (isHi(['gain', 'gainDb', 'freq', 'ratio', 'ratioX'])) fx.drawHoverPulse(ctx, curX, curY, P.amber, state.anim.t);
    if (isHi('cutoff')) fx.drawHoverPulse(ctx, cutX, yCut3, P.emerald, state.anim.t);

    panelFrame(ctx, rBode, P, roundRect, false);
    drawHandle(ctx, 'bode_f', curX, curY, P.amber, `${Math.round(freq)}Hz (${fmt(gainDb, 1)}dB)`, P, 8, curY < py0 + 36);
    drawPill(ctx, rBode.x + 12, rBode.y + 20, scale === 'log' ? 'BODE MAGNITUDE PLOT (Log Frequency · Straight −20 dB/dec!)' : 'LINEAR FREQUENCY PLOT (Low band crushed!)', scale === 'log' ? P.blue : P.coral, P);

    state.computed = {
      gainDb: fmt(gainDb, 1),
      ratioX: ampRatio >= 0.01 ? fmt(ampRatio, 2) : fmt(ampRatio, 3)
    };
  }

  /* ==========================================================================
   * 21. RESONANCE & BEATS: SUSPENSION BRIDGE SHAKER + TIME WAVE + FRF CURVE
   * ========================================================================== */
  function evalForcedWave(t, w, wn, zeta) {
    const r = w / Math.max(0.1, wn);
    const den = Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2);
    const Xss = 1 / Math.sqrt(Math.max(1e-6, den));
    const phi = Math.atan2(2 * zeta * r, 1 - r * r);
    const xss = Xss * Math.sin(w * t - phi);
    const x0 = -Xss * Math.sin(phi);
    const v0 = Xss * w * Math.cos(phi);
    const wd = wn * Math.sqrt(Math.max(1e-4, 1 - zeta * zeta));
    const A = -x0;
    const B = (-v0 + zeta * wn * A) / wd;
    const xh = Math.exp(-zeta * wn * t) * (A * Math.cos(wd * t) + B * Math.sin(wd * t));
    return xss + xh;
  }

  function drawResonance(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawHandle, drawGrid, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;

    const wDrive = clamp(Number(p.wDrive) || 1.65, 0.4, 4.0);
    const wn     = clamp(Number(p.wn)     || 2.0,  1.2, 3.2);
    const zeta   = clamp(Number(p.zeta)   || 0.10, 0.02, 0.60);

    if (typeof state.anim.resT !== 'number' || !Number.isFinite(state.anim.resT)) {
      state.anim.resT = 0;
    }
    if (isLive(state)) {
      state.anim.resT = (state.anim.resT + 0.055 * speedOf(api)) % 24.0;
    }

    const r = wDrive / wn;
    const ampGain = 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
    const xNow = evalForcedWave(state.anim.resT, wDrive, wn, zeta);

    const isDanger = ampGain >= 3.2;
    const isBeats = !isDanger && Math.abs(r - 1) > 0.03 && Math.abs(r - 1) <= 0.22 && zeta <= 0.05;
    const stCol = isDanger ? P.coral : (isBeats ? P.amber : P.emerald);

    const rBridge = { x: 24, y: 18, w: W - 48, h: 196 };
    const rTime   = { x: 24, y: 230, w: 422, h: 222 };
    const rFrf    = { x: 464, y: 230, w: W - 488, h: 222 };

    // --- TOP PANEL: ANIMATED SUSPENSION BRIDGE DECK & ECCENTRIC SHAKER ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rBridge.x, rBridge.y, rBridge.w, rBridge.h, 12);
    ctx.fill();
    roundRect(ctx, rBridge.x, rBridge.y, rBridge.w, rBridge.h, 12);
    ctx.clip();

    const leftX = rBridge.x + 88;
    const rightX = rBridge.x + rBridge.w - 88;
    const midX = (leftX + rightX) * 0.5;
    const deckBaseY = rBridge.y + 132;
    const towerTopY = rBridge.y + 44;
    const deckDisp = clamp(xNow * 6.8, -42, 42);

    // Resonance danger halo behind flexing midspan
    if (isDanger) {
      const dPulse = 0.55 + 0.45 * Math.sin(state.anim.t * 8);
      ctx.fillStyle = hexA(P.coral, 0.14 * dPulse);
      ctx.beginPath();
      ctx.ellipse(midX, deckBaseY - deckDisp, 190, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Waterline beneath bridge
    ctx.strokeStyle = hexA(P.blue, 0.25);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rBridge.x + 20, rBridge.y + 180);
    ctx.lineTo(rBridge.x + rBridge.w - 20, rBridge.y + 180);
    ctx.stroke();

    // Two Steel Suspension Towers
    ctx.fillStyle = P.dark ? '#313136' : '#D4D4D8';
    ctx.strokeStyle = P.axis; ctx.lineWidth = 1.6;
    [leftX, rightX].forEach(tx => {
      roundRect(ctx, tx - 9, towerTopY, 18, 136, 3);
      ctx.fill(); ctx.stroke();
    });

    // Main Parabolic Suspension Cables & Vertical Suspender Ropes
    const cableSagY = towerTopY + 72 - deckDisp * 0.45;
    ctx.strokeStyle = P.muted; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rBridge.x + 14, deckBaseY);
    ctx.lineTo(leftX, towerTopY + 4);
    ctx.quadraticCurveTo(midX, cableSagY + 34, rightX, towerTopY + 4);
    ctx.lineTo(rBridge.x + rBridge.w - 14, deckBaseY);
    ctx.stroke();

    // Vertical suspender cables connecting main cable to flexing deck
    ctx.strokeStyle = hexA(P.subtle, 0.55); ctx.lineWidth = 1.1;
    for (let i = 1; i <= 11; i++) {
      const uu = i / 12;
      const sx = leftX + uu * (rightX - leftX);
      // Quadratic bezier cable height
      const iu = 1 - uu;
      const cyCab = iu * iu * (towerTopY + 4) + 2 * iu * uu * (cableSagY + 34) + uu * uu * (towerTopY + 4);
      const dyDeck = deckBaseY - deckDisp * Math.sin(Math.PI * uu);
      ctx.beginPath(); ctx.moveTo(sx, cyCab); ctx.lineTo(sx, dyDeck); ctx.stroke();
    }

    // Flexing Steel Bridge Deck (mode shape sin(pi*u))
    ctx.strokeStyle = stCol;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rBridge.x + 14, deckBaseY);
    ctx.lineTo(leftX, deckBaseY);
    for (let i = 0; i <= 48; i++) {
      const uu = i / 48;
      const sx = leftX + uu * (rightX - leftX);
      const sy = deckBaseY - deckDisp * Math.sin(Math.PI * uu);
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(rBridge.x + rBridge.w - 14, deckBaseY);
    ctx.stroke();

    // Rotating Eccentric Shaker Motor mounted at Midspan (spins at driving ω!)
    const shY = deckBaseY - deckDisp;
    ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(midX, shY, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const eccAng = wDrive * state.anim.resT;
    const ex = midX + Math.cos(eccAng) * 11;
    const ey = shY - Math.sin(eccAng) * 11;
    ctx.strokeStyle = P.blue; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(midX, shY); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = P.amber;
    ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();

    // External rhythmic driving force arrow F(t) = sin(ωt)
    const fVis = Math.sin(eccAng) * 28;
    if (Math.abs(fVis) > 3) {
      drawArrow(ctx, midX + 34, shY, midX + 34, shY - fVis, P.blue, 2.6, 7);
    }
    ctx.restore();

    panelFrame(ctx, rBridge, P, roundRect, false);
    const regimeTxt = isDanger
      ? `RESONANCE DANGER! (${fmt(ampGain, 1)}× amplification!)`
      : (isBeats ? 'ACOUSTIC / MECHANICAL BEATS (Slow pulsing!)' : `CONTROLLED SWAY (${fmt(ampGain, 2)}× gain)`);
    drawPill(ctx, rBridge.x + 12, rBridge.y + 20, 'SUSPENSION BRIDGE · Eccentric Shaker at ω', P.ink, P);
    drawPill(ctx, rBridge.x + rBridge.w - 12, rBridge.y + 20, regimeTxt, stCol, P, 'right');

    // --- BOTTOM-LEFT PANEL: TIME-DOMAIN WAVEFORM (LIVE BEATS / RESONANCE) ---
    const yLim = Math.max(3.2, Math.min(11, ampGain * 1.45));
    const gTime = drawGrid(ctx, rTime, 0, 24, -yLim, yLim, P, 4);

    ctx.save();
    roundRect(ctx, rTime.x, rTime.y, rTime.w, rTime.h, 12);
    ctx.clip();

    ctx.strokeStyle = stCol;
    ctx.lineWidth = 2.2;
    const tPts = [];
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const tt = (i / 260) * 24;
      const val = clamp(evalForcedWave(tt, wDrive, wn, zeta), -yLim * 1.2, yLim * 1.2);
      const sx = gTime.toX(tt), sy = gTime.toY(val);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      if (i % 9 === 0) tPts.push({ x: sx, y: sy });
    }
    ctx.stroke();
    fx.drawFlowDots(ctx, tPts, stCol, state.anim.t, 0.75, 5);

    const curTx = gTime.toX(state.anim.resT);
    const curTy = gTime.toY(clamp(xNow, -yLim, yLim));
    ctx.fillStyle = P.amber;
    ctx.beginPath(); ctx.arc(curTx, curTy, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    panelFrame(ctx, rTime, P, roundRect, false);
    drawPill(ctx, rTime.x + 12, rTime.y + 20, 'DECK SWAY x(t) · Watch beats or resonance grow', stCol, P);

    // --- BOTTOM-RIGHT PANEL: FREQUENCY RESPONSE FUNCTION (FRF) MAGNIFICATION ---
    const gFrf = drawGrid(ctx, rFrf, 0.4, 4.0, 0, 10.5, P, 1);
    setMap({ rFrf, xMin: 0.4, xMax: 4.0 });

    ctx.save();
    roundRect(ctx, rFrf.x, rFrf.y, rFrf.w, rFrf.h, 12);
    ctx.clip();

    // Dashed vertical natural frequency wall ω = ω_n
    const wnX = gFrf.toX(wn);
    ctx.strokeStyle = hexA(P.coral, 0.65);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(wnX, rFrf.y + 34); ctx.lineTo(wnX, rFrf.y + rFrf.h - 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.coral; ctx.textAlign = 'center';
    ctx.fillText(`ω_n=${fmt(wn, 1)}`, wnX, rFrf.y + rFrf.h - 12);

    // Ghost undamped reference peak (ζ = 0.05) so damping benefit is crystal clear
    ctx.strokeStyle = hexA(P.subtle, 0.35);
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const ww = 0.4 + (i / 180) * 3.6;
      const rr = ww / wn;
      const gg = 1 / Math.sqrt(Math.pow(1 - rr * rr, 2) + Math.pow(2 * 0.05 * rr, 2));
      const sx = gFrf.toX(ww), sy = gFrf.toY(clamp(gg, 0, 10.4));
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Active FRF Curve
    ctx.globalAlpha = alphaFor(['gain', 'ampGain', 'wDrive', 'zeta', 'wn', 'ratio']);
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const ww = 0.4 + (i / 200) * 3.6;
      const rr = ww / wn;
      const gg = 1 / Math.sqrt(Math.pow(1 - rr * rr, 2) + Math.pow(2 * zeta * rr, 2));
      const sx = gFrf.toX(ww), sy = gFrf.toY(clamp(gg, 0, 10.4));
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    const curFx = gFrf.toX(wDrive);
    const curFy = gFrf.toY(clamp(ampGain, 0, 10.0));
    if (isHi(['gain', 'ampGain', 'wDrive', 'ratio', 'ratioR'])) fx.drawHoverPulse(ctx, curFx, curFy, stCol, state.anim.t);
    if (isHi('wn')) fx.drawHoverPulse(ctx, wnX, gFrf.toY(clamp(1 / (2 * zeta), 0, 10.0)), P.coral, state.anim.t);

    panelFrame(ctx, rFrf, P, roundRect, false);
    drawHandle(ctx, 'res_w', curFx, curFy, stCol, `ω=${fmt(wDrive, 2)} (${fmt(ampGain, 1)}×)`, P, 8, curFy < rFrf.y + 56);
    drawPill(ctx, rFrf.x + 12, rFrf.y + 20, 'FRF MAGNIFICATION |H(ω)| · Drag ω', P.blue, P);

    state.computed = { ampGain: fmt(ampGain, 2), ratioR: fmt(r, 2) };
  }

  /* ==========================================================================
   * 22. BEZIER CURVES: DE CASTELJAU AIRFOIL CAD & BERNSTEIN POLYNOMIALS
   * ========================================================================== */
  function lerpPt(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function evalCubicBezier(P0, P1, P2, P3, t) {
    const it = 1 - t;
    const bx = it * it * it * P0.x + 3 * it * it * t * P1.x + 3 * it * t * t * P2.x + t * t * t * P3.x;
    const by = it * it * it * P0.y + 3 * it * it * t * P1.y + 3 * it * t * t * P2.y + t * t * t * P3.y;
    const dx = 3 * it * it * (P1.x - P0.x) + 6 * it * t * (P2.x - P1.x) + 3 * t * t * (P3.x - P2.x);
    const dy = 3 * it * it * (P1.y - P0.y) + 6 * it * t * (P2.y - P1.y) + 3 * t * t * (P3.y - P2.y);
    const ddx = 6 * it * (P2.x - 2 * P1.x + P0.x) + 6 * t * (P3.x - 2 * P2.x + P1.x);
    const ddy = 6 * it * (P2.y - 2 * P1.y + P0.y) + 6 * t * (P3.y - 2 * P2.y + P1.y);
    const speed = Math.hypot(dx, dy);
    const curv = Math.abs(dx * ddy - dy * ddx) / Math.max(1e-5, speed * speed * speed);
    return { bx, by, dx, dy, speed, curv };
  }

  function drawBezier(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawHandle, drawGrid, syncControlValues, setMap } = api;
    const fx = safeFX(api);
    const p = state.params;

    if (p.playing && state.dragHandle !== 'bez_c1' && state.dragHandle !== 'bez_c2' && isLive(state)) {
      p.t = (Number(p.t) + 0.0055 * speedOf(api)) % 1.0;
      if (syncControlValues) syncControlValues();
    }

    const t   = clamp(Number(p.t)   || 0, 0, 1);
    const c1y = clamp(Number(p.c1y) || 0.85, 0.1, 1.0);
    const c2y = clamp(Number(p.c2y) || 0.55, 0.0, 0.9);

    const P0 = { x: 0.00, y: 0.16 };
    const P1 = { x: 0.25, y: c1y  };
    const P2 = { x: 0.72, y: c2y  };
    const P3 = { x: 1.00, y: 0.16 };

    const Q0 = lerpPt(P0, P1, t), Q1 = lerpPt(P1, P2, t), Q2 = lerpPt(P2, P3, t);
    const R0 = lerpPt(Q0, Q1, t), R1 = lerpPt(Q1, Q2, t);
    const B  = evalCubicBezier(P0, P1, P2, P3, t);

    const rCad  = { x: 24, y: 18, w: 540, h: H - 36 };
    const rBern = { x: 582, y: 18, w: W - 606, h: H - 36 };

    // --- LEFT PANEL: DE CASTELJAU AIRFOIL CAD & CNC CUTTER ---
    const g = drawGrid(ctx, rCad, -0.08, 1.08, -0.06, 1.12, P, 0.2);
    const toS = (pt) => [g.toX(pt.x), g.toY(pt.y)];
    setMap({ rCad, yMin: -0.06, yMax: 1.12 });

    ctx.save();
    roundRect(ctx, rCad.x, rCad.y, rCad.w, rCad.h, 12);
    ctx.clip();

    // Subtle shaded airfoil interior between curve & chord line P0-P3
    ctx.fillStyle = hexA(P.blue, P.dark ? 0.11 : 0.08);
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const uu = i / 90;
      const ev = evalCubicBezier(P0, P1, P2, P3, uu);
      const sx = g.toX(ev.bx), sy = g.toY(ev.by);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.lineTo(g.toX(P3.x), g.toY(P3.y));
    ctx.lineTo(g.toX(P0.x), g.toY(P0.y));
    ctx.closePath();
    ctx.fill();

    // Vertical CAD lofting guide rails for c1y and c2y
    ctx.strokeStyle = hexA(P.subtle, 0.30);
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    [P1.x, P2.x].forEach(rx => {
      ctx.beginPath(); ctx.moveTo(g.toX(rx), g.toY(0)); ctx.lineTo(g.toX(rx), g.toY(1.02)); ctx.stroke();
    });
    ctx.setLineDash([]);

    // Control polygon P0 -> P1 -> P2 -> P3
    const s0 = toS(P0), s1 = toS(P1), s2 = toS(P2), s3 = toS(P3);
    ctx.strokeStyle = hexA(P.axis, 0.55);
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]);
    ctx.lineTo(s2[0], s2[1]); ctx.lineTo(s3[0], s3[1]);
    ctx.stroke();
    ctx.setLineDash([]);

    // De Casteljau Level 1 (teal) & Level 2 tangent construction (violet)
    const sq0 = toS(Q0), sq1 = toS(Q1), sq2 = toS(Q2);
    const sr0 = toS(R0), sr1 = toS(R1);
    ctx.strokeStyle = hexA(P.teal, alphaFor(['t', 'c1y', 'c2y']) * 0.72);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sq0[0], sq0[1]); ctx.lineTo(sq1[0], sq1[1]); ctx.lineTo(sq2[0], sq2[1]);
    ctx.stroke();
    [sq0, sq1, sq2].forEach(pt => {
      ctx.fillStyle = P.teal; ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.8, 0, Math.PI * 2); ctx.fill();
    });

    ctx.strokeStyle = hexA(P.violet, alphaFor(['t', 'curv']) * 0.90);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sr0[0], sr0[1]); ctx.lineTo(sr1[0], sr1[1]);
    ctx.stroke();
    [sr0, sr1].forEach(pt => {
      ctx.fillStyle = P.violet; ctx.beginPath(); ctx.arc(pt[0], pt[1], 4.2, 0, Math.PI * 2); ctx.fill();
    });

    // Full smooth cubic Bezier curve
    ctx.strokeStyle = hexA(P.ink, 0.45);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const ev = evalCubicBezier(P0, P1, P2, P3, i / 120);
      const sx = g.toX(ev.bx), sy = g.toY(ev.by);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Traced CNC path (0 -> t) in glowing cobalt + flow dots
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 3.6;
    const bezPts = [];
    ctx.beginPath();
    const stepsN = Math.max(4, Math.round(t * 100));
    for (let i = 0; i <= stepsN; i++) {
      const uu = (i / stepsN) * t;
      const ev = evalCubicBezier(P0, P1, P2, P3, uu);
      const sx = g.toX(ev.bx), sy = g.toY(ev.by);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      if (i % 5 === 0) bezPts.push({ x: sx, y: sy });
    }
    ctx.stroke();
    if (bezPts.length >= 2) fx.drawFlowDots(ctx, bezPts, P.teal, state.anim.t, 0.95, 5);

    // Fixed endpoints P0 (Leading Edge) and P3 (Trailing Edge)
    [s0, s3].forEach((pt, idx) => {
      ctx.fillStyle = P.ink;
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.font = `600 10.5px ${FONT_MONO}`;
      ctx.fillStyle = P.muted; ctx.textAlign = idx === 0 ? 'left' : 'right';
      ctx.fillText(idx === 0 ? 'P₀ (LE)' : 'P₃ (TE)', pt[0] + (idx === 0 ? 6 : -6), pt[1] + 18);
    });

    // Live CNC Cutter / Airfoil Tracer at B(t) + Tangent Velocity Vector B'(t)
    const sb = [g.toX(B.bx), g.toY(B.by)];
    const tanSc = 68;
    const tMag = Math.max(1e-4, B.speed);
    const txEnd = sb[0] + (B.dx / tMag) * tanSc;
    const tyEnd = sb[1] - (B.dy / tMag) * tanSc;
    drawArrow(ctx, sb[0], sb[1], txEnd, tyEnd, P.amber, 2.8, 9);

    // CNC spindle reticle around B(t)
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sb[0], sb[1], 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = P.amber;
    ctx.beginPath(); ctx.arc(sb[0], sb[1], 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (isHi(['t', 'curve', 'bx', 'by', 'curv'])) fx.drawHoverPulse(ctx, sb[0], sb[1], P.amber, state.anim.t);
    if (isHi(['c1', 'c1y'])) fx.drawHoverPulse(ctx, s1[0], s1[1], P.teal, state.anim.t);
    if (isHi(['c2', 'c2y'])) fx.drawHoverPulse(ctx, s2[0], s2[1], P.coral, state.anim.t);

    panelFrame(ctx, rCad, P, roundRect, false);
    drawHandle(ctx, 'bez_c1', s1[0], s1[1], P.teal, `C₁ (y=${fmt(c1y, 2)})`, P, 8);
    drawHandle(ctx, 'bez_c2', s2[0], s2[1], P.coral, `C₂ (y=${fmt(c2y, 2)})`, P, 8);
    drawPill(ctx, rCad.x + 12, rCad.y + 20, 'AIRFOIL CAD BÉZIER · Drag C₁ or C₂!', P.blue, P);
    drawPill(ctx, rCad.x + rCad.w - 12, rCad.y + 20, `B(${fmt(t, 2)}) = (${fmt(B.bx, 2)}, ${fmt(B.by, 2)})`, P.amber, P, 'right');

    // --- RIGHT PANEL: BERNSTEIN BASIS POLYNOMIAL WEIGHTS B₀(t)..B₃(t) ---
    panelFrame(ctx, rBern, P, roundRect, true);
    const rPlotB = { x: rBern.x + 14, y: rBern.y + 44, w: rBern.w - 28, h: 196 };
    const gb = drawGrid(ctx, rPlotB, 0, 1, 0, 1.05, P, 0.25);

    const bFns = [
      { lbl: 'B₀ (P₀)', col: P.muted, fn: (u) => Math.pow(1 - u, 3) },
      { lbl: 'B₁ (C₁)', col: P.teal,  fn: (u) => 3 * Math.pow(1 - u, 2) * u },
      { lbl: 'B₂ (C₂)', col: P.coral, fn: (u) => 3 * (1 - u) * u * u },
      { lbl: 'B₃ (P₃)', col: P.blue,  fn: (u) => u * u * u }
    ];

    ctx.save();
    roundRect(ctx, rPlotB.x, rPlotB.y, rPlotB.w, rPlotB.h, 8);
    ctx.clip();
    bFns.forEach(bf => {
      ctx.strokeStyle = bf.col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const uu = i / 80;
        const sx = gb.toX(uu), sy = gb.toY(bf.fn(uu));
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    });
    const curBtX = gb.toX(t);
    ctx.strokeStyle = P.amber;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(curBtX, rPlotB.y); ctx.lineTo(curBtX, rPlotB.y + rPlotB.h); ctx.stroke();
    ctx.setLineDash([]);
    bFns.forEach(bf => {
      ctx.fillStyle = bf.col;
      ctx.beginPath(); ctx.arc(curBtX, gb.toY(bf.fn(t)), 4.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rPlotB.x, rPlotB.y, rPlotB.w, rPlotB.h, 8); ctx.stroke();

    // Live Bernstein Weight Blend Bars (sum = 100%)
    const barTop = rPlotB.y + rPlotB.h + 24;
    const bw = rBern.w - 36;
    bFns.forEach((bf, i) => {
      const wVal = bf.fn(t);
      const yRow = barTop + i * 32;
      ctx.font = `600 10.5px ${FONT_MONO}`;
      ctx.fillStyle = bf.col; ctx.textAlign = 'left';
      ctx.fillText(bf.lbl, rBern.x + 18, yRow);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(wVal * 100)}%`, rBern.x + 18 + bw, yRow);

      ctx.fillStyle = P.gridBold;
      roundRect(ctx, rBern.x + 18, yRow + 6, bw, 9, 4);
      ctx.fill();
      ctx.fillStyle = bf.col;
      roundRect(ctx, rBern.x + 18, yRow + 6, Math.max(3, bw * wVal), 9, 4);
      ctx.fill();
    });

    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'center';
    ctx.fillText(`Curvature κ = ${fmt(B.curv, 2)} · ΣBᵢ = 100%`, rBern.x + rBern.w * 0.5, rBern.y + rBern.h - 18);
    drawPill(ctx, rBern.x + 12, rBern.y + 20, 'BERNSTEIN BLEND WEIGHTS', P.violet, P);

    state.computed = { bx: fmt(B.bx, 2), by: fmt(B.by, 2), curv: fmt(B.curv, 2) };
  }

  /* ==========================================================================
   * 23. LINEAR PROGRAMMING: CARGO BAY PACKING & 2D FEASIBLE CORNER POLYGON
   * ========================================================================== */
  function solveCargoLP(maxW, maxV, px, py) {
    // Constraints: 3x + 2y <= maxW, 2x + 4y <= maxV, x >= 0, y >= 0
    const eps = 1e-6;
    const feasible = (x, y) => x >= -eps && y >= -eps && (3 * x + 2 * y <= maxW + eps) && (2 * x + 4 * y <= maxV + eps);
    const candidates = [
      { x: 0, y: 0 },
      { x: maxW / 3, y: 0 },
      { x: maxV / 2, y: 0 },
      { x: 0, y: maxW / 2 },
      { x: 0, y: maxV / 4 },
      { x: (2 * maxW - maxV) / 4, y: (3 * maxV - 2 * maxW) / 8 }
    ];
    // Deduplicate feasible vertices
    const verts = [];
    candidates.forEach(pt => {
      const cx = Math.abs(pt.x) < eps ? 0 : pt.x;
      const cy = Math.abs(pt.y) < eps ? 0 : pt.y;
      if (!feasible(cx, cy)) return;
      if (!verts.some(v => Math.hypot(v.x - cx, v.y - cy) < 1e-3)) {
        verts.push({ x: cx, y: cy });
      }
    });
    // Sort CCW around polygon centroid
    let mx = 0, my = 0;
    verts.forEach(v => { mx += v.x; my += v.y; });
    mx /= Math.max(1, verts.length);
    my /= Math.max(1, verts.length);
    verts.sort((a, b) => Math.atan2(a.y - my, a.x - mx) - Math.atan2(b.y - my, b.x - mx));

    let best = verts[0] || { x: 0, y: 0 };
    let bestZ = -1;
    verts.forEach(v => {
      const z = px * v.x + py * v.y;
      if (z > bestZ) { bestZ = z; best = v; }
    });
    return { verts, optX: best.x, optY: best.y, maxProfit: Math.max(0, bestZ) };
  }

  function drawLinProg(ctx, P, api) {
    const { W, H, state, alphaFor, isHi, clamp, fmt, hexA, roundRect, drawPill, drawArrow, drawGrid } = api;
    const fx = safeFX(api);
    const p = state.params;

    const maxW = clamp(Number(p.maxW) || 44, 20, 60);
    const maxV = clamp(Number(p.maxV) || 40, 20, 60);
    const px   = clamp(Number(p.px)   || 5.0, 1, 10);
    const py   = clamp(Number(p.py)   || 4.0, 1, 10);

    const lp = solveCargoLP(maxW, maxV, px, py);
    const usedW = 3 * lp.optX + 2 * lp.optY;
    const usedV = 2 * lp.optX + 4 * lp.optY;

    const rBay  = { x: 24, y: 18, w: 388, h: H - 36 };
    const rPoly = { x: 430, y: 18, w: W - 454, h: H - 36 };

    // --- LEFT PANEL: LIVE CARGO AIRCRAFT BAY PACKING ---
    panelFrame(ctx, rBay, P, roundRect, true);

    // Freighter cargo fuselage outline
    const fx0 = rBay.x + 22, fy0 = rBay.y + 52, fw = rBay.w - 44, fh = 196;
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 2;
    roundRect(ctx, fx0, fy0, fw, fh, 18);
    ctx.fill();
    ctx.stroke();

    // Draw packed cargo items inside fuselage bay
    const nX = Math.round(lp.optX);
    const nY = Math.round(lp.optY);
    const bayPad = 14;
    const innerX = fx0 + bayPad, innerY = fy0 + 28, innerW = fw - bayPad * 2;
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = P.subtle; ctx.textAlign = 'left';
    ctx.fillText(`CARGO HOLD · ${fmt(lp.optX, 1)} Pallets (x) + ${fmt(lp.optY, 1)} Containers (y)`, innerX, fy0 + 18);

    // Top rows: Heavy Pallets x (teal, compact 3t / 2m³)
    const pBoxW = 28, pBoxH = 22, pGap = 6;
    const colsP = Math.max(1, Math.floor(innerW / (pBoxW + pGap)));
    for (let i = 0; i < Math.min(nX, 24); i++) {
      const c = i % colsP, r = Math.floor(i / colsP);
      const bx = innerX + c * (pBoxW + pGap);
      const by = innerY + r * (pBoxH + 6);
      ctx.fillStyle = hexA(P.teal, 0.85);
      roundRect(ctx, bx, by, pBoxW, pBoxH, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `700 9px ${FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText('x', bx + pBoxW * 0.5, by + 14);
    }

    // Lower rows: Bulky Containers y (amber, wider 2t / 4m³)
    const cBoxW = 42, cBoxH = 26, cGap = 6;
    const colsC = Math.max(1, Math.floor(innerW / (cBoxW + cGap)));
    const yStart = innerY + 86;
    for (let i = 0; i < Math.min(nY, 18); i++) {
      const c = i % colsC, r = Math.floor(i / colsC);
      const bx = innerX + c * (cBoxW + cGap);
      const by = yStart + r * (cBoxH + 6);
      if (by + cBoxH > fy0 + fh - 6) break;
      ctx.fillStyle = hexA(P.amber, 0.88);
      roundRect(ctx, bx, by, cBoxW, cBoxH, 5);
      ctx.fill();
      ctx.fillStyle = '#181818'; ctx.font = `700 9.5px ${FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText('y', bx + cBoxW * 0.5, by + 16);
    }

    // Weight & Volume Constraint Fill Bars
    const gx0 = rBay.x + 22, gw = rBay.w - 44;
    const wFrac = clamp(usedW / maxW, 0, 1);
    const vFrac = clamp(usedV / maxV, 0, 1);
    const wBind = wFrac > 0.99;
    const vBind = vFrac > 0.99;

    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`WEIGHT: 3x + 2y = ${fmt(usedW, 1)} / ${Math.round(maxW)} t`, gx0, rBay.y + 276);
    ctx.fillStyle = wBind ? P.teal : P.muted; ctx.textAlign = 'right';
    ctx.fillText(wBind ? 'AT LIMIT!' : `${Math.round(wFrac * 100)}%`, gx0 + gw, rBay.y + 276);
    ctx.fillStyle = P.gridBold; roundRect(ctx, gx0, rBay.y + 284, gw, 12, 6); ctx.fill();
    ctx.fillStyle = P.teal; roundRect(ctx, gx0, rBay.y + 284, Math.max(4, gw * wFrac), 12, 6); ctx.fill();

    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`VOLUME: 2x + 4y = ${fmt(usedV, 1)} / ${Math.round(maxV)} m³`, gx0, rBay.y + 324);
    ctx.fillStyle = vBind ? P.blue : P.muted; ctx.textAlign = 'right';
    ctx.fillText(vBind ? 'AT LIMIT!' : `${Math.round(vFrac * 100)}%`, gx0 + gw, rBay.y + 324);
    ctx.fillStyle = P.gridBold; roundRect(ctx, gx0, rBay.y + 332, gw, 12, 6); ctx.fill();
    ctx.fillStyle = P.blue; roundRect(ctx, gx0, rBay.y + 332, Math.max(4, gw * vFrac), 12, 6); ctx.fill();

    // Bottom Max Profit summary pill
    drawPill(ctx, rBay.x + rBay.w * 0.5, rBay.y + rBay.h - 32, `MAX PROFIT = $${fmt(lp.maxProfit, 1)}k  @  (${fmt(lp.optX, 1)}, ${fmt(lp.optY, 1)})`, P.emerald, P, 'center');
    drawPill(ctx, rBay.x + 12, rBay.y + 20, 'CARGO AIRLINE BAY PACKING', P.ink, P);

    // --- RIGHT PANEL: 2D FEASIBLE REGION POLYGON & SLIDING ISO-PROFIT LINE ---
    const g = drawGrid(ctx, rPoly, -1.5, 23, -1.5, 20, P, 4);

    ctx.save();
    roundRect(ctx, rPoly.x, rPoly.y, rPoly.w, rPoly.h, 12);
    ctx.clip();

    // Shaded Feasible Polygon
    if (lp.verts.length >= 3) {
      ctx.fillStyle = hexA(P.emerald, alphaFor(['opt', 'profit', 'optX', 'optY', 'maxProfit']) * 0.20);
      ctx.beginPath();
      lp.verts.forEach((v, i) => {
        const sx = g.toX(v.x), sy = g.toY(v.y);
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.emerald;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Weight constraint line: 3x + 2y = maxW (teal fence)
    ctx.globalAlpha = alphaFor(['w', 'maxW']);
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(g.toX(0), g.toY(maxW / 2));
    ctx.lineTo(g.toX(maxW / 3), g.toY(0));
    ctx.stroke();

    // Volume constraint line: 2x + 4y = maxV (blue fence)
    ctx.globalAlpha = alphaFor(['v', 'maxV']);
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(g.toX(0), g.toY(maxV / 4));
    ctx.lineTo(g.toX(maxV / 2), g.toY(0));
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Animated sliding iso-profit lines px*x + py*y = Z sweeping up to optimal corner!
    const sweep = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(state.anim.t * 1.1 - Math.PI * 0.5));
    [0.35, 0.65, sweep].forEach((frac, idx) => {
      const z = lp.maxProfit * frac;
      if (z <= 0.1) return;
      ctx.strokeStyle = hexA(P.amber, idx === 2 ? 0.85 : 0.28);
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = idx === 2 ? 2.0 : 1.2;
      ctx.beginPath();
      ctx.moveTo(g.toX(0), g.toY(z / py));
      ctx.lineTo(g.toX(z / px), g.toY(0));
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Solid winning optimal iso-profit line tangent at optimal corner
    if (lp.maxProfit > 0.1) {
      ctx.strokeStyle = P.amber;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(g.toX(0), g.toY(lp.maxProfit / py));
      ctx.lineTo(g.toX(lp.maxProfit / px), g.toY(0));
      ctx.stroke();
    }

    // Profit gradient direction arrow (px, py) from origin
    const gMag = Math.hypot(px, py) || 1;
    const gx0p = g.toX(0), gy0p = g.toY(0);
    const gx1p = g.toX((px / gMag) * 4.2), gy1p = g.toY((py / gMag) * 4.2);
    drawArrow(ctx, gx0p, gy0p, gx1p, gy1p, P.amber, 2.4, 8);

    // Draw all feasible corner vertices
    lp.verts.forEach(v => {
      const vx = g.toX(v.x), vy = g.toY(v.y);
      ctx.fillStyle = P.bg;
      ctx.strokeStyle = P.emerald;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(vx, vy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // Highlight optimal corner vertex!
    const optSx = g.toX(lp.optX), optSy = g.toY(lp.optY);
    fx.drawHoverPulse(ctx, optSx, optSy, P.emerald, state.anim.t);
    ctx.fillStyle = P.emerald;
    ctx.beginPath(); ctx.arc(optSx, optSy, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.bg;
    ctx.beginPath(); ctx.arc(optSx, optSy, 3, 0, Math.PI * 2); ctx.fill();

    // Axis & line labels
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.fillStyle = P.teal; ctx.textAlign = 'right';
    ctx.fillText('Pallets x →', rPoly.x + rPoly.w - 10, g.toY(0) + 16);
    ctx.fillStyle = P.amber; ctx.textAlign = 'left';
    ctx.fillText('↑ Containers y', g.toX(0) + 6, rPoly.y + 44);
    ctx.restore();

    panelFrame(ctx, rPoly, P, roundRect, false);
    drawPill(ctx, rPoly.x + 12, rPoly.y + 20, 'FEASIBLE POLYGON · Optimum locks onto corner!', P.emerald, P);
    drawPill(ctx, clamp(optSx + 14, rPoly.x + 68, rPoly.x + rPoly.w - 68), clamp(optSy - 20, rPoly.y + 48, rPoly.y + rPoly.h - 28), `(${fmt(lp.optX, 1)}, ${fmt(lp.optY, 1)}) = $${fmt(lp.maxProfit, 1)}k`, P.emerald, P, 'center');

    state.computed = {
      optX: fmt(lp.optX, 1),
      optY: fmt(lp.optY, 1),
      maxProfit: fmt(lp.maxProfit, 1)
    };
  }

  /* ==========================================================================
   * 24. MONTE CARLO: ROCKET LANDING DISPERSION PAD & LIVE PI CONVERGENCE
   * ========================================================================== */
  function addMonteCarloDrops(anim, count) {
    if (!Array.isArray(anim.mcDrops)) anim.mcDrops = [];
    if (!Array.isArray(anim.mcHist)) anim.mcHist = [];
    if (typeof anim.mcUnitHits !== 'number' || !Number.isFinite(anim.mcUnitHits)) anim.mcUnitHits = 0;

    const cap = 2500;
    for (let i = 0; i < count; i++) {
      if (anim.mcDrops.length >= cap) break;
      // Uniform (ux, uy) in [-1, 1]^2 for exact Monte Carlo circle-in-square Pi estimation
      const ux = Math.random() * 2 - 1;
      const uy = Math.random() * 2 - 1;
      // Paired Box-Muller Gaussian (gx, gy) for realistic 2D rocket dispersion scatter
      const u1 = Math.max(1e-6, Math.random());
      const u2 = Math.random();
      const mag = Math.sqrt(-2 * Math.log(u1));
      const gx = mag * Math.cos(2 * Math.PI * u2);
      const gy = mag * Math.sin(2 * Math.PI * u2);

      const inUnit = (ux * ux + uy * uy) <= 1.0;
      if (inUnit) anim.mcUnitHits += 1;

      anim.mcDrops.push({ ux, uy, gx, gy, inUnit });
      const n = anim.mcDrops.length;
      if (n <= 60 || n % 4 === 0) {
        anim.mcHist.push({ n, pi: (4 * anim.mcUnitHits) / n });
      }
    }
  }

  function drawMonteCarlo(ctx, P, api) {
    const { W, H, state, isHi, clamp, fmt, hexA, roundRect, drawPill, drawGrid } = api;
    const fx = safeFX(api);
    const p = state.params;

    const spread = clamp(Number(p.spread) || 0.65, 0.25, 1.10);
    const padR   = clamp(Number(p.padR)   || 0.85, 0.40, 1.00);

    if (!Array.isArray(state.anim.mcDrops)) state.anim.mcDrops = [];
    if (!Array.isArray(state.anim.mcHist)) state.anim.mcHist = [];
    if (typeof state.anim.mcUnitHits !== 'number') state.anim.mcUnitHits = 0;

    if (p.playing && isLive(state) && state.anim.mcDrops.length < 2500) {
      state.anim.mcAccum = (state.anim.mcAccum || 0) + 2.4 * speedOf(api);
      const toAdd = Math.floor(state.anim.mcAccum);
      if (toAdd > 0) {
        state.anim.mcAccum -= toAdd;
        addMonteCarloDrops(state.anim, toAdd);
      }
    }

    const drops = state.anim.mcDrops;
    const nDrops = drops.length;
    const uniformPiMode = Math.abs(spread - 1.0) < 0.02 && Math.abs(padR - 1.0) < 0.02;
    const sigScale = 0.85;
    let padHits = 0;
    for (let i = 0; i < nDrops; i++) {
      const d = drops[i];
      if (uniformPiMode) {
        if (d.inUnit) padHits += 1;
      } else {
        const rx = d.gx * spread * sigScale;
        const ry = d.gy * spread * sigScale;
        if (rx * rx + ry * ry <= padR * padR) padHits += 1;
      }
    }
    const piEst = nDrops > 0 ? (4 * state.anim.mcUnitHits) / nDrops : 0;
    const hitPct = nDrops > 0 ? (padHits / nDrops) * 100 : 0;

    const rPad  = { x: 24, y: 18, w: 396, h: H - 36 };
    const rConv = { x: 438, y: 18, w: W - 462, h: H - 36 };

    // --- LEFT PANEL: SPACEX-STYLE DRONE-SHIP LANDING PAD & DISPERSION ZONE ---
    ctx.save();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rPad.x, rPad.y, rPad.w, rPad.h, 12);
    ctx.fill();
    roundRect(ctx, rPad.x, rPad.y, rPad.w, rPad.h, 12);
    ctx.clip();

    const cx = rPad.x + rPad.w * 0.5;
    const cy = rPad.y + 224;
    const sqR = 148; // half-width of [-1, 1] square zone

    // Square dispersion zone [-1, 1] x [-1, 1]
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1.6;
    ctx.fillRect(cx - sqR, cy - sqR, sqR * 2, sqR * 2);
    ctx.strokeRect(cx - sqR, cy - sqR, sqR * 2, sqR * 2);

    // Subtle inscribed unit circle guide for Pi geometry (r = 1.0)
    ctx.strokeStyle = hexA(P.blue, 0.25);
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, sqR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Active Circular Drone-Ship Landing Pad (radius = padR)
    const padPx = padR * sqR;
    ctx.fillStyle = hexA(P.emerald, P.dark ? 0.10 : 0.08);
    ctx.strokeStyle = P.emerald;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, padPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner SpaceX-style 'X' target crosshair on pad
    ctx.strokeStyle = hexA(P.emerald, 0.35);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 16); ctx.lineTo(cx + 16, cy + 16);
    ctx.moveTo(cx + 16, cy - 16); ctx.lineTo(cx - 16, cy + 16);
    ctx.stroke();

    // Dashed 1-sigma guidance dispersion ring (spread) when in Gaussian rocket dispersion mode
    if (!uniformPiMode) {
      const sigPx = clamp(spread * sigScale * sqR, 14, sqR * 1.15);
      ctx.strokeStyle = hexA(P.amber, 0.55);
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, sigPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Streaming landing dots (emerald = safe on pad, coral = ocean splashdown)
    for (let i = 0; i < nDrops; i++) {
      const d = drops[i];
      const rx = uniformPiMode ? d.ux : d.gx * spread * sigScale;
      const ry = uniformPiMode ? d.uy : d.gy * spread * sigScale;
      const inside = uniformPiMode ? d.inUnit : (rx * rx + ry * ry) <= padR * padR;
      const sx = cx + clamp(rx, -1.12, 1.12) * sqR;
      const sy = cy - clamp(ry, -1.12, 1.12) * sqR;
      ctx.fillStyle = inside ? hexA(P.emerald, 0.82) : hexA(P.coral, 0.78);
      ctx.fillRect(sx - 1.8, sy - 1.8, 3.6, 3.6);
    }

    // Pulse newest drop
    if (nDrops > 0) {
      const last = drops[nDrops - 1];
      const lrx = uniformPiMode ? last.ux : last.gx * spread * sigScale;
      const lry = uniformPiMode ? last.uy : last.gy * spread * sigScale;
      const lsx = cx + clamp(lrx, -1.12, 1.12) * sqR;
      const lsy = cy - clamp(lry, -1.12, 1.12) * sqR;
      const lIn = uniformPiMode ? last.inUnit : (lrx * lrx + lry * lry) <= padR * padR;
      ctx.strokeStyle = lIn ? P.emerald : P.coral;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(lsx, lsy, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Running hit ring telemetry at bottom
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = hitPct >= 80 ? P.emerald : P.amber;
    ctx.fillText(
      uniformPiMode
        ? `UNIFORM π DARTS: ${padHits}/${nDrops} (${fmt(hitPct, 1)}% ≈ π/4)`
        : `SAFE LANDINGS: ${padHits}/${nDrops} (${fmt(hitPct, 1)}%) · Pad R=${fmt(padR, 2)}`,
      cx, rPad.y + rPad.h - 20
    );
    ctx.restore();

    if (isHi(['hit', 'hitPct', 'pad', 'padR'])) fx.drawHoverPulse(ctx, cx, cy, P.emerald, state.anim.t);

    panelFrame(ctx, rPad, P, roundRect, false);
    drawPill(ctx, rPad.x + 12, rPad.y + 20, uniformPiMode ? 'INSCRIBED CIRCLE π DARTBOARD · Green = Hit' : 'DRONE-SHIP LANDING PAD · Green = Hit', P.emerald, P);

    // --- RIGHT PANEL: LIVE PI CONVERGENCE GRAPH (vs N DROPS) ---
    const maxN = Math.max(200, nDrops);
    const gc = drawGrid(ctx, rConv, 0, maxN, 2.4, 3.9, P, Math.max(50, Math.round(maxN / 5)));

    ctx.save();
    roundRect(ctx, rConv.x, rConv.y, rConv.w, rConv.h, 12);
    ctx.clip();

    // True π = 3.14159 dashed reference line
    const piY = gc.toY(Math.PI);
    ctx.strokeStyle = P.emerald;
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rConv.x + 12, piY);
    ctx.lineTo(rConv.x + rConv.w - 12, piY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.fillStyle = P.emerald; ctx.textAlign = 'right';
    ctx.fillText('True π = 3.14159', rConv.x + rConv.w - 14, piY - 8);

    // ±0.05 precision band around π
    ctx.fillStyle = hexA(P.emerald, 0.08);
    ctx.fillRect(rConv.x, gc.toY(Math.PI + 0.05), rConv.w, gc.toY(Math.PI - 0.05) - gc.toY(Math.PI + 0.05));

    // Running π convergence curve
    const hist = state.anim.mcHist;
    if (hist.length >= 2) {
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const sx = gc.toX(hist[i].n);
        const sy = gc.toY(clamp(hist[i].pi, 2.4, 3.9));
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      const tail = hist[hist.length - 1];
      const tx = gc.toX(tail.n), ty = gc.toY(clamp(tail.pi, 2.4, 3.9));
      ctx.fillStyle = P.amber;
      ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); ctx.fill();
      if (isHi(['pi', 'piEst'])) fx.drawHoverPulse(ctx, tx, ty, P.amber, state.anim.t);
    }

    // Bottom readout inside convergence panel
    const errPi = nDrops > 0 ? Math.abs(piEst - Math.PI) : 0;
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`N = ${nDrops} drops · π ≈ ${nDrops > 0 ? fmt(piEst, 4) : '—'}`, rConv.x + 16, rConv.y + rConv.h - 20);
    ctx.fillStyle = errPi < 0.05 && nDrops >= 100 ? P.emerald : P.amber;
    ctx.textAlign = 'right';
    ctx.fillText(nDrops > 0 ? `Error: ±${fmt(errPi, 4)} (shrinks ~1/√N)` : 'Streaming drops...', rConv.x + rConv.w - 16, rConv.y + rConv.h - 20);
    ctx.restore();

    panelFrame(ctx, rConv, P, roundRect, false);
    drawPill(ctx, rConv.x + 12, rConv.y + 20, 'MONTE CARLO π CONVERGENCE (4 × Hits / N)', P.blue, P);

    state.computed = {
      piEst: nDrops > 0 ? fmt(piEst, 4) : '0.0000',
      hitPct: fmt(hitPct, 1),
      nDrops: String(nDrops)
    };
  }

  /* ==========================================================================
   * DIRECT-DRAG CANVAS HANDLE HANDLERS
   * ========================================================================== */
  function handleDrag(dh, lx, ly, p, m, api) {
    if (!dh || !p || !m) return false;
    const clamp = api && typeof api.clamp === 'function'
      ? api.clamp
      : (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    if (dh === 'cross_f') {
      const dx = lx - m.gx;
      const dy = m.gy - ly;
      const dist = Math.hypot(dx, dy);
      const frac = clamp((dist - m.minFpx) / Math.max(1, m.maxFpx - m.minFpx), 0, 1);
      p.fMag = clamp(Math.round((10 + frac * 90) / 5) * 5, 10, 100);
      const deg = (Math.atan2(Math.max(0, dy), dx) * 180) / Math.PI;
      p.deg = clamp(Math.round(deg), 0, 180);
      return true;
    }

    if (dh === 'cplx_z1' || dh === 'cplx_z2') {
      const dx = (lx - m.cx) / Math.max(1, m.sc);
      const dy = (m.cy - ly) / Math.max(1, m.sc);
      const r = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.5, 2.0);
      let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (ang < 0) ang += 360;
      const a = clamp(Math.round(ang / 5) * 5, 0, 360);
      if (dh === 'cplx_z1') { p.r1 = r; p.a1 = a; }
      else { p.r2 = r; p.a2 = a; }
      return true;
    }

    if (dh === 'conv_t') {
      p.playing = false;
      const frac = clamp((lx - m.rConv.x) / Math.max(1, m.rConv.w), 0, 1);
      const val = m.xMin + frac * (m.xMax - m.xMin);
      p.shift = clamp(Math.round(val * 20) / 20, -3.0, 3.0);
      return true;
    }

    if (dh === 'vf_probe') {
      const fx = m.xMin + ((lx - m.rField.x) / Math.max(1, m.rField.w)) * (m.xMax - m.xMin);
      const fy = m.yMax - ((ly - m.rField.y) / Math.max(1, m.rField.h)) * (m.yMax - m.yMin);
      p.px = clamp(Math.round(fx * 10) / 10, -1.8, 1.8);
      p.py = clamp(Math.round(fy * 10) / 10, -1.4, 1.4);
      return true;
    }

    if (dh === 'bode_f') {
      const frac = clamp((lx - m.px0) / Math.max(1, m.pw), 0, 1);
      const rawF = m.scale === 'log'
        ? Math.pow(10, m.logMin + frac * (m.logMax - m.logMin))
        : m.fMin + frac * (m.fMax - m.fMin);
      p.freq = clamp(Math.round(rawF / 10) * 10, 10, 5000);
      return true;
    }

    if (dh === 'res_w') {
      const frac = clamp((lx - m.rFrf.x) / Math.max(1, m.rFrf.w), 0, 1);
      const val = m.xMin + frac * (m.xMax - m.xMin);
      p.wDrive = clamp(Math.round(val * 20) / 20, 0.4, 4.0);
      return true;
    }

    if (dh === 'bez_c1' || dh === 'bez_c2') {
      const fracY = 1 - (ly - m.rCad.y) / Math.max(1, m.rCad.h);
      const valY = m.yMin + fracY * (m.yMax - m.yMin);
      if (dh === 'bez_c1') p.c1y = clamp(Math.round(valY * 20) / 20, 0.1, 1.0);
      else p.c2y = clamp(Math.round(valY * 20) / 20, 0.0, 0.9);
      return true;
    }

    return false;
  }

  /* ==========================================================================
   * CUSTOM ACTION HANDLERS (ALL 25 NEW ACTION IDS)
   * ========================================================================== */
  function runAction(id, p, api) {
    if (!id || !p || !api) return false;
    const clamp = api.clamp || ((v, lo, hi) => Math.max(lo, Math.min(hi, v)));
    const anim = api.state ? api.state.anim : {};
    const sync = () => { if (typeof api.syncControlValues === 'function') api.syncControlValues(); };

    switch (id) {
      case 'crossPerp':     p.deg = 90; sync(); return true;
      case 'crossZero':     p.deg = 0; sync(); return true;
      case 'complexNinety': p.r2 = 1.0; p.a2 = 90; sync(); return true;
      case 'complexFlip':   p.r2 = 1.0; p.a2 = 180; sync(); return true;
      case 'bayesRare':     p.prev = 2; p.sens = 95; p.fpr = 10; sync(); return true;
      case 'bayesSharp':    p.fpr = 1; sync(); return true;
      case 'stepMarkov':    p.playing = false; p.steps = Math.min(30, Math.round((Number(p.steps) || 0) + 1)); sync(); return true;
      case 'steadyMarkov':  p.playing = false; p.steps = 30; sync(); return true;
      case 'svdSweep':      p.rank = 1; anim.svdSweep = true; anim.svdTimer = 0; sync(); return true;
      case 'convSharp':     p.width = 0.25; sync(); return true;
      case 'convSmooth':    p.width = 1.40; sync(); return true;
      case 'vfPureDiv':     p.src = 1.6; p.swirl = 0.0; sync(); return true;
      case 'vfPureCurl':    p.src = 0.0; p.swirl = 1.8; sync(); return true;
      case 'vfSink':        p.src = -1.6; p.swirl = 0.0; sync(); return true;
      case 'bodeCut':       p.freq = clamp(Math.round(Number(p.cutoff) || 250), 10, 5000); sync(); return true;
      case 'bodeDecade':    p.freq = clamp(Math.round((Number(p.cutoff) || 250) * 10), 10, 5000); sync(); return true;
      case 'resBeats':      p.wDrive = clamp(parseFloat(((Number(p.wn) || 2.0) * 0.88).toFixed(2)), 0.4, 4.0); p.zeta = 0.02; anim.resT = 0; sync(); return true;
      case 'resPeak':       p.wDrive = clamp(parseFloat((Number(p.wn) || 2.0).toFixed(2)), 0.4, 4.0); p.zeta = 0.06; anim.resT = 0; sync(); return true;
      case 'resDamp':       p.zeta = 0.45; anim.resT = 0; sync(); return true;
      case 'bezAirfoil':    p.c1y = 0.90; p.c2y = 0.45; sync(); return true;
      case 'bezScurve':     p.c1y = 0.95; p.c2y = 0.05; sync(); return true;
      case 'lpWeightTight': p.maxW = 24; p.maxV = 54; sync(); return true;
      case 'lpHighY':       p.px = 2.0; p.py = 9.0; sync(); return true;
      case 'dropDarts':     addMonteCarloDrops(anim, 200); return true;
      case 'clearDarts':    anim.mcDrops = []; anim.mcHist = []; anim.mcUnitHits = 0; anim.mcAccum = 0; return true;
      default:              return false;
    }
  }

  /* ==========================================================================
   * ANIMATION STATE RESETTER
   * ========================================================================== */
  function resetAnim(anim) {
    if (!anim || typeof anim !== 'object') return;
    anim.crossBoltAng = 0;
    anim.markovT = 0;
    anim.svdSweep = false;
    anim.svdTimer = 0;
    anim.convT = 0;
    anim.vfParticles = [];
    anim.vfWheelAng = 0;
    anim.resT = 0;
    anim.mcDrops = [];
    anim.mcHist = [];
    anim.mcUnitHits = 0;
    anim.mcAccum = 0;
  }

  const DRAWERS = {
    cross:       drawCross,
    complex:     drawComplex,
    bayes:       drawBayes,
    markov:      drawMarkov,
    svd:         drawSVD,
    conv:        drawConv,
    vectorfield: drawVectorField,
    bode:        drawBode,
    resonance:   drawResonance,
    bezier:      drawBezier,
    linprog:     drawLinProg,
    montecarlo:  drawMonteCarlo
  };

  return {
    DRAWERS,
    handleDrag,
    runAction,
    resetAnim
  };
})();
