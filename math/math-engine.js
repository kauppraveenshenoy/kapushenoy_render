/* ============================================================================
 * kapushenoy.com/math — Dual-Reality Physical + Mathematical Canvas Engine v3
 * Every single one of the 12 labs renders:
 *   - 4-Beat Invention Journey (Before -> Spark -> Thought Process -> Today)
 *   - Real-world animated engineering system (2-Story Building, Quadcopter,
 *     Car & Speedometer, Fuel Tank, Pendulum, Wing Panel, Cargo Crate,
 *     AC Generator, FFT Rotor, Car Shock Absorber, Search Drone, CNC QC Line)
 *   - Live linked mathematical geometry + color-coded scrubbable formula
 *   - 3-Step Guided Story auto-director + Interactive "Pause & Think" Socratic puzzle
 * ============================================================================ */

window.MathStudio = (function () {
  'use strict';

  const { CATEGORIES, LABS } = window.MathLabsData;
  const W = 880, H = 470;

  const ORIGIN_BEATS = [
    { key: 'before',  num: '01', short: 'Before it existed', heading: '01 · Life before this concept existed', col: 'var(--muted)' },
    { key: 'spark',   num: '02', short: 'The spark',         heading: '02 · What sparked mathematicians to think differently', col: 'var(--amber)' },
    { key: 'process', num: '03', short: 'Thought process',   heading: '03 · How they built the breakthrough idea', col: 'var(--cobalt)' },
    { key: 'today',   num: '04', short: 'Used today',        heading: '04 · How engineers use it in real life today', col: 'var(--teal)' }
  ];

  const state = {
    cat: 'all',
    labId: 'eigen', // Open immediately on the flagship 2-Story Building Eigenvalues studio!
    storyIdx: 1,    // Default to Story 2 (Mode 1 — Eigenvector v1)
    originBeat: 'before',
    originShowAll: false,
    thinkPicked: null,
    thinkHintOpen: false,
    params: {},
    highlight: null,
    dragHandle: null,
    handles: [],
    anim: {
      t: 0,
      morph: 1,
      morphing: false,
      shrinkH: false,
      refineN: false,
      buildTaylor: false,
      taylorTimer: 0,
      odeT: 0,
      lapT: 0,
      fourierT: 0,
      crateX: 0,
      pendA: { th: 1.28, w: 0 }, // exact pendulum
      pendB: { th: 1.28, w: 0 }, // Taylor chip pendulum
      gradTrail: [],
      samples: [],
      intFnIdx: 0
    },
    gradCache: { key: '', canvas: null },
    computed: {},
    reduceMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  };

  /* ---------- Accessible Palette (Day Mode & B4 Obsidian Night Mode) ---------- */
  function pal() {
    const dark = document.documentElement.dataset.theme === 'dark';
    return dark ? {
      dark: true, bg: '#181818', bgAlt: '#1F1F1F', grid: '#272727', gridBold: '#313131',
      axis: '#71717A', ink: '#F5F5F5', muted: '#A1A1AA', subtle: '#71717A',
      blue: '#60A5FA', teal: '#2DD4BF', amber: '#FBBF24', coral: '#FB7185',
      violet: '#A78BFA', emerald: '#34D399', chipBg: '#272727', chipBorder: '#313131'
    } : {
      dark: false, bg: '#FFFFFF', bgAlt: '#F4F4F5', grid: '#F0F0F2', gridBold: '#E4E4E7',
      axis: '#71717A', ink: '#0A0A0A', muted: '#52525B', subtle: '#71717A',
      blue: '#1D4ED8', teal: '#0D9488', amber: '#D97706', coral: '#E11D48',
      violet: '#7C3AED', emerald: '#059669', chipBg: '#F4F4F5', chipBorder: '#E4E4E7'
    };
  }

  function alphaFor(id) {
    if (!state.highlight) return 1;
    if (Array.isArray(id)) return id.includes(state.highlight) ? 1 : 0.24;
    return id === state.highlight ? 1 : 0.24;
  }
  function isHi(id) {
    if (!state.highlight) return false;
    return Array.isArray(id) ? id.includes(state.highlight) : id === state.highlight;
  }
  function getLab() { return LABS.find(l => l.id === state.labId) || LABS[0]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(v, d = 2) {
    const n = Number(v);
    if (!isFinite(n)) return '0';
    if (Math.abs(n) < 1e-9) return (0).toFixed(d);
    return n.toFixed(d);
  }
  function fmtParam(key, v) {
    const lab = getLab();
    const spec = (lab.params || []).find(p => p.key === key);
    if (!spec) return fmt(v, 2);
    if (spec.step >= 1) return String(Math.round(v));
    if (spec.step >= 0.1) return fmt(v, 1);
    return fmt(v, 2);
  }
  function hexA(hex, a) {
    const m = hex.replace('#', '');
    return `rgba(${parseInt(m.slice(0, 2), 16)},${parseInt(m.slice(2, 4), 16)},${parseInt(m.slice(4, 6), 16)},${a})`;
  }

  /* ---------- Drawing Primitives ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, text, color, P, align = 'left') {
    ctx.save();
    ctx.font = '600 12px "Geist Mono", ui-monospace, monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 16, ph = 24;
    const bx = align === 'center' ? x - pw / 2 : (align === 'right' ? x - pw : x);
    const by = y - ph / 2;
    ctx.fillStyle = P.dark ? 'rgba(24,24,24,0.92)' : 'rgba(255,255,255,0.94)';
    ctx.strokeStyle = color || P.chipBorder;
    ctx.lineWidth = 1.25;
    roundRect(ctx, bx, by, pw, ph, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = color || P.ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + pw / 2, y + 0.5);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw = 2.6, head = 10) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 2) return;
    const ux = dx / len, uy = dy / len, hs = Math.min(head, len * 0.45);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - ux * hs * 0.7, y2 - uy * hs * 0.7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hs - uy * hs * 0.52, y2 - uy * hs + ux * hs * 0.52);
    ctx.lineTo(x2 - ux * hs + uy * hs * 0.52, y2 - uy * hs - ux * hs * 0.52);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawHandle(ctx, id, x, y, color, label, P, r = 8, below = false) {
    state.handles.push({ id, x, y, r: r + 10 });
    const active = state.dragHandle === id;
    ctx.save();
    if (active) {
      ctx.fillStyle = color; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = P.bg; ctx.strokeStyle = color; ctx.lineWidth = active ? 3.5 : 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
    if (label) {
      ctx.font = '600 12px "Geist Mono", ui-monospace, monospace';
      const tw = ctx.measureText(label).width;
      const ly = below ? y + r + 14 : y - r - 12;
      ctx.fillStyle = P.dark ? 'rgba(24,24,24,0.90)' : 'rgba(255,255,255,0.92)';
      roundRect(ctx, x - tw / 2 - 5, ly - 8, tw + 10, 17, 5);
      ctx.fill();
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x, ly + 0.5);
    }
    ctx.restore();
  }

  function drawGrid(ctx, rect, xMin, xMax, yMin, yMax, P, step = 1) {
    const { x, y, w, h } = rect;
    const toX = (vx) => x + ((vx - xMin) / (xMax - xMin)) * w;
    const toY = (vy) => y + h - ((vy - yMin) / (yMax - yMin)) * h;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = P.grid; ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin / step) * step; gx <= xMax; gx += step) {
      const px = Math.round(toX(gx)) + 0.5;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke();
    }
    for (let gy = Math.ceil(yMin / step) * step; gy <= yMax; gy += step) {
      const py = Math.round(toY(gy)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
    }
    ctx.strokeStyle = P.axis; ctx.lineWidth = 1.25;
    if (yMin <= 0 && yMax >= 0) {
      const py0 = Math.round(toY(0)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, py0); ctx.lineTo(x + w, py0); ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
      const px0 = Math.round(toX(0)) + 0.5;
      ctx.beginPath(); ctx.moveTo(px0, y); ctx.lineTo(px0, y + h); ctx.stroke();
    }
    ctx.restore();
    return { toX, toY };
  }

  /* ---------- Math Helpers ---------- */
  function evalCarTrip(kind, t) {
    if (kind === 'sin') return { s: 10 + 7.5 * Math.sin(t * 1.15), v: 7.5 * 1.15 * Math.cos(t * 1.15) };
    if (kind === 'cubic') return { s: 2 + 2.5 * t + 0.32 * (t - 2) * (t - 2) * (t - 2) + 2.56, v: 2.5 + 0.96 * (t - 2) * (t - 2) };
    return { s: 1.25 * t * t, v: 2.5 * t }; // accelerating car: 0..20 m
  }

  const INT_FNS = [
    { name: 'Smooth fill pump (L/s)', f: (x) => 1.8 + 1.1 * Math.sin(x * 1.1), F: (x) => 1.8 * x - Math.cos(x * 1.1) },
    { name: 'Ramping pump (L/s)', f: (x) => 0.4 + 0.65 * x, F: (x) => 0.4 * x + 0.325 * x * x },
    { name: 'Fill then drain (L/s)', f: (x) => 2.2 * Math.cos(x * 0.95), F: (x) => (2.2 / 0.95) * Math.sin(x * 0.95) }
  ];

  function fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  function taylorDeriv(fn, k, a) {
    if (fn === 'exp') return Math.exp(a) * 0.45;
    if (fn === 'cos') {
      const m = k % 4;
      return (m === 0 ? Math.cos(a) : m === 1 ? -Math.sin(a) : m === 2 ? -Math.cos(a) : Math.sin(a));
    }
    const m = k % 4;
    return (m === 0 ? Math.sin(a) : m === 1 ? Math.cos(a) : m === 2 ? -Math.sin(a) : -Math.cos(a));
  }
  function evalTaylorPoly(fn, N, a, x) {
    let s = 0;
    for (let k = 0; k <= N; k++) s += (taylorDeriv(fn, k, a) / fact(k)) * Math.pow(x - a, k);
    return s;
  }

  function evalSurf(kind, x, y) {
    if (kind === 'bowl') return { z: 0.25 * (x * x + y * y) - 1.2, gx: 0.5 * x, gy: 0.5 * y };
    if (kind === 'saddle') return { z: 0.35 * (x * x - y * y), gx: 0.7 * x, gy: -0.7 * y };
    const e1 = Math.exp(-((x - 1.0) ** 2 + (y - 0.8) ** 2) * 0.9);
    const e2 = Math.exp(-((x + 1.0) ** 2 + (y + 0.7) ** 2) * 0.85);
    const e3 = Math.exp(-((x + 0.5) ** 2 + (y - 1.1) ** 2) * 1.2);
    return {
      z: 1.6 * e1 + 1.25 * e2 - 1.1 * e3,
      gx: 1.6 * e1 * (-1.8 * (x - 1.0)) + 1.25 * e2 * (-1.7 * (x + 1.0)) - 1.1 * e3 * (-2.4 * (x + 0.5)),
      gy: 1.6 * e1 * (-1.8 * (y - 0.8)) + 1.25 * e2 * (-1.7 * (y + 0.7)) - 1.1 * e3 * (-2.4 * (y - 1.1))
    };
  }

  function erf(x) {
    const s = x < 0 ? -1 : 1, ax = Math.abs(x), t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  }

  function evalOde(t, m, c, k) {
    const wn = Math.sqrt(k / m), zeta = c / (2 * Math.sqrt(m * k));
    let x = 0, v = 0;
    if (zeta < 0.999) {
      const wd = wn * Math.sqrt(1 - zeta * zeta), e = Math.exp(-zeta * wn * t);
      x = e * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
      v = -e * (wn / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t);
    } else if (zeta <= 1.001) {
      const e = Math.exp(-wn * t); x = e * (1 + wn * t); v = -wn * wn * t * e;
    } else {
      const r = wn * Math.sqrt(zeta * zeta - 1), r1 = -zeta * wn + r, r2 = -zeta * wn - r;
      const c1 = -r2 / (r1 - r2), c2 = r1 / (r1 - r2);
      x = c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
      v = c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t);
    }
    return { x, v, a: -(c * v + k * x) / m, wn, zeta };
  }

  let activeMap = {};

  /* ============================================================================
   * 12 DUAL-REALITY PHYSICAL + MATH SCENES
   * ============================================================================ */

  // 01. DERIVATIVE: LIVE HIGHWAY CAR + SPEEDOMETER <-> DISTANCE CURVE
  function drawDeriv(ctx, P) {
    const p = state.params;
    if (state.anim.shrinkH) {
      p.h += (0.02 - p.h) * 0.09;
      if (p.h <= 0.025) { p.h = 0.02; state.anim.shrinkH = false; }
      syncControlValues();
    }
    const rRoad = { x: 24, y: 18, w: W - 48, h: 132 };
    const rPlot = { x: 24, y: 166, w: W - 48, h: 286 };

    const t1 = p.x, t2 = clamp(p.x + p.h, 0.05, 4.4);
    const c1 = evalCarTrip(p.fn, t1), c2 = evalCarTrip(p.fn, t2);
    const ds = c2.s - c1.s, dt = Math.max(0.01, t2 - t1);
    const slope = dt <= 0.03 ? c1.v : ds / dt;
    const isTan = dt <= 0.07;

    // --- TOP: REAL HIGHWAY SCENE + SPEEDOMETER ---
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rRoad.x, rRoad.y, rRoad.w, rRoad.h, 12); ctx.fill();
    const roadX = rRoad.x + 26, roadW = rRoad.w - 220, roadY = rRoad.y + 84;
    // Asphalt track
    ctx.fillStyle = P.dark ? '#111111' : '#E4E4E7';
    roundRect(ctx, roadX, roadY - 14, roadW, 28, 6); ctx.fill();
    ctx.strokeStyle = P.amber; ctx.setLineDash([12, 10]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(roadX + 8, roadY); ctx.lineTo(roadX + roadW - 8, roadY); ctx.stroke(); ctx.setLineDash([]);

    const sToRoadX = (s) => roadX + 24 + (clamp(s, 0, 22) / 22) * (roadW - 48);
    // Mileposts
    ctx.font = '600 10px "Geist Mono", monospace'; ctx.fillStyle = P.subtle; ctx.textAlign = 'center';
    for (let m = 0; m <= 20; m += 5) {
      const mx = sToRoadX(m);
      ctx.fillRect(mx - 0.5, roadY + 14, 1, 6);
      ctx.fillText(`${m}m`, mx, roadY + 30);
    }

    // Timing Gate 2 (ghost car position at t+h)
    const carX1 = sToRoadX(c1.s), carX2 = sToRoadX(c2.s);
    if (!isTan) {
      ctx.strokeStyle = P.teal; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(carX2, roadY - 34); ctx.lineTo(carX2, roadY + 18); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = P.teal; ctx.fillText(`Gate 2 (t+Δt)`, carX2, roadY - 38);
    }

    // Real Sports Car at s(t)
    ctx.save();
    ctx.translate(carX1, roadY - 4);
    if (c1.v < -0.1) ctx.scale(-1, 1);
    ctx.fillStyle = P.blue;
    roundRect(ctx, -24, -14, 48, 16, 6); ctx.fill();
    ctx.fillStyle = P.teal;
    roundRect(ctx, -12, -23, 24, 11, 5); ctx.fill();
    ctx.fillStyle = P.dark ? '#F5F5F5' : '#0A0A0A';
    ctx.beginPath(); ctx.arc(-13, 3, 5.5, 0, Math.PI * 2); ctx.arc(13, 3, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Live velocity arrow off car nose
    if (Math.abs(c1.v) > 0.2) drawArrow(ctx, carX1, roadY - 36, carX1 + clamp(c1.v * 7, -65, 65), roadY - 36, P.amber, 3, 8);

    // Dashboard Speedometer Dial (Top Right)
    const gx = rRoad.x + rRoad.w - 92, gy = rRoad.y + 76, gr = 46;
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI * 0.82, Math.PI * 2.18); ctx.stroke();
    const ang = Math.PI * 1.5 + clamp(slope / 11, -1, 1) * 1.1;
    drawArrow(ctx, gx, gy, gx + Math.cos(ang) * (gr - 6), gy + Math.sin(ang) * (gr - 6), isTan ? P.emerald : P.amber, 2.8, 7);
    ctx.fillStyle = P.ink; ctx.font = '600 13px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${fmt(slope, 1)} m/s`, gx, gy + 24);
    ctx.fillStyle = P.subtle; ctx.font = '600 10px "Geist Mono", monospace';
    ctx.fillText(isTan ? 'INSTANT SPEED' : 'AVG GATE SPEED', gx, gy + 38);

    drawPill(ctx, rRoad.x + 12, rRoad.y + 20, `REAL HIGHWAY · Car at ${fmt(c1.s, 1)} m · True v = ${fmt(c1.v, 1)} m/s`, P.blue, P);

    // --- BOTTOM: DISTANCE vs TIME GRAPH ---
    const g = drawGrid(ctx, rPlot, 0, 4.5, -1, 22, P, 1);
    activeMap = { rPlot, xMin: 0, xMax: 4.5 };
    ctx.save(); ctx.beginPath(); ctx.rect(rPlot.x, rPlot.y, rPlot.w, rPlot.h); ctx.clip();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const vt = (i / 220) * 4.5;
      const vs = evalCarTrip(p.fn, vt).s;
      if (i === 0) ctx.moveTo(g.toX(vt), g.toY(vs)); else ctx.lineTo(g.toX(vt), g.toY(vs));
    }
    ctx.stroke();

    // Secant / Tangent line
    ctx.globalAlpha = alphaFor('slope'); ctx.strokeStyle = isTan ? P.emerald : P.amber;
    ctx.lineWidth = isHi('slope') ? 4 : 2.6;
    if (!isTan) ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(g.toX(t1 - 4), g.toY(c1.s - slope * 4));
    ctx.lineTo(g.toX(t1 + 4), g.toY(c1.s + slope * 4));
    ctx.stroke(); ctx.setLineDash([]);

    const px1 = g.toX(t1), py1 = g.toY(c1.s), px2 = g.toX(t2), py2 = g.toY(c2.s);
    if (!isTan) {
      ctx.globalAlpha = alphaFor('h'); ctx.strokeStyle = P.teal; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(px1, py1); ctx.lineTo(px2, py1); ctx.stroke();
      ctx.globalAlpha = alphaFor('dy'); ctx.strokeStyle = P.violet; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(px2, py1); ctx.lineTo(px2, py2); ctx.stroke();
      ctx.fillStyle = P.violet; ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(`Δs=${fmt(ds, 1)}m`, px2 + 8, (py1 + py2) / 2);
      ctx.fillStyle = P.teal; ctx.textAlign = 'center';
      ctx.fillText(`Δt=${fmt(dt, 2)}s`, (px1 + px2) / 2, py1 + 16);
    }
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rRoad.x, rRoad.y, rRoad.w, rRoad.h, 12); ctx.stroke();
    roundRect(ctx, rPlot.x, rPlot.y, rPlot.w, rPlot.h, 12); ctx.stroke();

    drawHandle(ctx, 'deriv_x', px1, py1, P.blue, `t=${fmt(t1, 1)}s`, P, 8, true);
    if (!isTan) drawHandle(ctx, 'deriv_xh', px2, py2, P.teal, `t+Δt`, P, 7);
    drawPill(ctx, rPlot.x + 12, rPlot.y + 20, 'DISTANCE GRAPH s(t) · Slope = Speed', P.ink, P);
    drawPill(ctx, rPlot.x + rPlot.w - 12, rPlot.y + 20, isTan ? 'TANGENT = EXACT SPEEDOMETER!' : 'Secant = average speed (shrink Δt!)', isTan ? P.emerald : P.amber, P, 'right');

    state.computed = { dy: fmt(ds, 2), slope: fmt(slope, 2) };
  }

  // 02. INTEGRAL: LIVE AIRCRAFT WING FUEL TANK <-> FLOW-RATE SLICES
  function drawIntegral(ctx, P) {
    const p = state.params;
    if (state.anim.refineN) {
      p.n = Math.min(70, Math.round(p.n + 2));
      if (p.n >= 70) state.anim.refineN = false;
      syncControlValues();
    }
    const fnObj = INT_FNS[state.anim.intFnIdx % INT_FNS.length];
    const rTank = { x: 24, y: 18, w: 252, h: H - 36 };
    const rPlot = { x: 294, y: 18, w: W - 318, h: 344 };
    const rErr = { x: 294, y: 378, w: W - 318, h: 74 };

    const a = Math.min(p.a, p.b), b = Math.max(p.a, p.b);
    const N = Math.max(2, Math.round(p.n));
    const dx = (b - a) / N;
    let approx = 0;

    // Right Flow-Rate Plot
    const g = drawGrid(ctx, rPlot, 0, 5.2, -2.5, 3.8, P, 1);
    const y0 = g.toY(0);
    activeMap = { rPlot, xMin: 0, xMax: 5.2, y0 };

    ctx.save(); ctx.beginPath(); ctx.rect(rPlot.x, rPlot.y, rPlot.w, rPlot.h); ctx.clip();
    for (let i = 0; i < N; i++) {
      const xl = a + i * dx, xr = xl + dx;
      const col = (v) => v >= 0 ? P.blue : P.coral;
      if (p.rule === 'trap') {
        const yl = fnObj.f(xl), yr = fnObj.f(xr);
        approx += 0.5 * (yl + yr) * dx;
        ctx.fillStyle = hexA(col(yl + yr), alphaFor(['sum', 'fx', 'dx']) * 0.30);
        ctx.strokeStyle = hexA(col(yl + yr), 0.72); ctx.lineWidth = N > 45 ? 0.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(g.toX(xl), y0); ctx.lineTo(g.toX(xl), g.toY(yl));
        ctx.lineTo(g.toX(xr), g.toY(yr)); ctx.lineTo(g.toX(xr), y0); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        const xs = p.rule === 'left' ? xl : (p.rule === 'right' ? xr : (xl + xr) * 0.5);
        const yv = fnObj.f(xs);
        approx += yv * dx;
        const px = g.toX(xl), pw = g.toX(xr) - px, py = g.toY(yv);
        ctx.fillStyle = hexA(col(yv), alphaFor(['sum', 'fx', 'dx']) * 0.30);
        ctx.strokeStyle = hexA(col(yv), 0.72); ctx.lineWidth = N > 45 ? 0.5 : 1.1;
        ctx.fillRect(px, Math.min(py, y0), pw, Math.abs(py - y0));
        ctx.strokeRect(px, Math.min(py, y0), pw, Math.abs(py - y0));
      }
    }
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const vx = (i / 200) * 5.2;
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(fnObj.f(vx))); else ctx.lineTo(g.toX(vx), g.toY(fnObj.f(vx)));
    }
    ctx.stroke();
    ctx.restore();

    const exact = fnObj.F(b) - fnObj.F(a);
    const errPct = Math.abs(exact) > 0.05 ? (Math.abs(approx - exact) / Math.abs(exact)) * 100 : Math.abs(approx - exact) * 100;

    // --- LEFT: PHYSICAL AIRCRAFT WING FUEL TANK ---
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rTank.x, rTank.y, rTank.w, rTank.h, 12); ctx.fill();
    const tx = rTank.x + 48, ty = rTank.y + 108, tw = 156, th = 236;
    // Overhead nozzle & animated fuel stream
    ctx.fillStyle = P.axis; roundRect(ctx, tx + tw / 2 - 12, rTank.y + 52, 24, 42, 4); ctx.fill();
    const flowEnd = fnObj.f(b);
    const streamCol = flowEnd >= 0 ? P.blue : P.coral;
    ctx.strokeStyle = streamCol; ctx.lineWidth = Math.max(2, Math.abs(flowEnd) * 3.2);
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -(state.anim.t * (flowEnd >= 0 ? 40 : -40));
    ctx.beginPath(); ctx.moveTo(tx + tw / 2, rTank.y + 94); ctx.lineTo(tx + tw / 2, ty + th - 10); ctx.stroke(); ctx.setLineDash([]);

    // Glass tank body
    ctx.fillStyle = P.bg; ctx.strokeStyle = P.axis; ctx.lineWidth = 2;
    roundRect(ctx, tx, ty, tw, th, 12); ctx.fill(); ctx.stroke();
    const fillFrac = clamp((exact + 2) / 14, 0.04, 0.96);
    const fh = fillFrac * (th - 12);
    ctx.save(); roundRect(ctx, tx + 3, ty + 3, tw - 6, th - 6, 10); ctx.clip();
    ctx.fillStyle = hexA(exact >= 0 ? P.blue : P.coral, 0.45);
    ctx.fillRect(tx, ty + th - fh, tw, fh);
    ctx.strokeStyle = exact >= 0 ? P.blue : P.coral; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= tw; x += 8) {
      const wy = ty + th - fh + Math.sin(x * 0.08 + state.anim.t * 4) * 3;
      if (x === 0) ctx.moveTo(tx + x, wy); else ctx.lineTo(tx + x, wy);
    }
    ctx.stroke();
    ctx.restore();

    // Tank ticks & digital gauge
    ctx.font = '600 10px "Geist Mono", monospace'; ctx.fillStyle = P.subtle; ctx.textAlign = 'right';
    for (let l = 0; l <= 12; l += 3) {
      const ly = ty + th - ((l + 2) / 14) * (th - 12);
      ctx.fillText(`${l}L`, tx - 8, ly + 3);
    }
    ctx.font = '600 15px "Geist Mono", monospace'; ctx.fillStyle = P.ink; ctx.textAlign = 'center';
    ctx.fillText(`NET FUEL: ${fmt(exact, 2)} L`, rTank.x + rTank.w / 2, rTank.y + 382);
    ctx.font = '600 11px "Geist Mono", monospace'; ctx.fillStyle = flowEnd >= 0 ? P.blue : P.coral;
    ctx.fillText(flowEnd >= 0 ? `FILLING (+${fmt(flowEnd, 1)} L/s)` : `DRAINING (${fmt(flowEnd, 1)} L/s)`, rTank.x + rTank.w / 2, rTank.y + 404);

    // Bottom Error Gauge
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rErr.x, rErr.y, rErr.w, rErr.h, 12); ctx.fill();
    const bx = rErr.x + 18, bw = rErr.w - 36;
    ctx.fillStyle = P.gridBold; roundRect(ctx, bx, rErr.y + 42, bw, 12, 6); ctx.fill();
    ctx.fillStyle = errPct < 1.5 ? P.emerald : P.amber;
    roundRect(ctx, bx, rErr.y + 42, bw * clamp(1 - errPct / 25, 0.06, 1), 12, 6); ctx.fill();
    ctx.font = '600 12px "Geist Mono", monospace'; ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`SLICE SUM: ${fmt(approx, 2)} L  vs  EXACT TANK: ${fmt(exact, 2)} L`, bx, rErr.y + 24);
    ctx.textAlign = 'right'; ctx.fillStyle = errPct < 1.5 ? P.emerald : P.amber;
    ctx.fillText(`ERROR: ${fmt(errPct, 2)}%`, bx + bw, rErr.y + 24);

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTank.x, rTank.y, rTank.w, rTank.h, 12); ctx.stroke();
    roundRect(ctx, rPlot.x, rPlot.y, rPlot.w, rPlot.h, 12); ctx.stroke();
    roundRect(ctx, rErr.x, rErr.y, rErr.w, rErr.h, 12); ctx.stroke();

    drawHandle(ctx, 'int_a', g.toX(a), y0, P.blue, `a=${fmt(a, 1)}s`, P, 8, true);
    drawHandle(ctx, 'int_b', g.toX(b), y0, P.teal, `b=${fmt(b, 1)}s`, P, 8, true);
    drawPill(ctx, rTank.x + 12, rTank.y + 20, 'WING FUEL TANK', P.blue, P);
    drawPill(ctx, rPlot.x + 12, rPlot.y + 20, `FLOW RATE · ${fnObj.name}`, P.ink, P);

    state.computed = { dx: fmt(dx, 3), approx: fmt(approx, 2), exact: fmt(exact, 2) };
  }

  // 03. TAYLOR SERIES: REAL NONLINEAR PENDULUM vs CHIP SHORTCUT PENDULUM
  function drawTaylor(ctx, P) {
    const p = state.params;
    const N = Math.round(p.n);
    if (state.anim.buildTaylor) {
      state.anim.taylorTimer++;
      if (state.anim.taylorTimer % 28 === 0) {
        p.n = p.n + 1;
        if (p.n >= 11) state.anim.buildTaylor = false;
        syncControlValues();
      }
    }
    // Step twin pendulums (exact sin vs Taylor polynomial of sin!)
    if (!state.reduceMotion) {
      const dt = 0.028;
      for (let s = 0; s < 2; s++) {
        const aA = -4.0 * Math.sin(state.anim.pendA.th);
        state.anim.pendA.w += aA * dt; state.anim.pendA.th += state.anim.pendA.w * dt;
        const approxSin = clamp(evalTaylorPoly('sin', Math.max(1, N), 0, state.anim.pendB.th), -2.5, 2.5);
        const aB = -4.0 * approxSin;
        state.anim.pendB.w += aB * dt; state.anim.pendB.th += state.anim.pendB.w * dt;
      }
    }

    const rPend = { x: 24, y: 18, w: 256, h: H - 36 };
    const rPlot = { x: 298, y: 18, w: W - 322, h: H - 36 };

    // Left: Twin Pendulum comparison
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rPend.x, rPend.y, rPend.w, rPend.h, 12); ctx.fill();
    const px0 = rPend.x + rPend.w / 2, py0 = rPend.y + 110, L = 148;
    ctx.fillStyle = P.axis; ctx.fillRect(px0 - 44, py0 - 8, 88, 8);
    // Exact pendulum (muted dashed)
    const ax = px0 + Math.sin(state.anim.pendA.th) * L, ay = py0 + Math.cos(state.anim.pendA.th) * L;
    ctx.strokeStyle = P.muted; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(ax, ay); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = P.muted; ctx.beginPath(); ctx.arc(ax, ay, 13, 0, Math.PI * 2); ctx.fill();
    // Chip Taylor pendulum (glowing teal)
    const bx = px0 + Math.sin(state.anim.pendB.th) * L, by = py0 + Math.cos(state.anim.pendB.th) * L;
    ctx.strokeStyle = P.teal; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = P.teal; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();

    const driftDeg = Math.abs(state.anim.pendA.th - state.anim.pendB.th) * 180 / Math.PI;
    ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = P.muted; ctx.fillText('Gray = True sin(θ) physics', px0, rPend.y + 344);
    ctx.fillStyle = P.teal;  ctx.fillText(`Teal = Chip P(N=${N})`, px0, rPend.y + 366);
    ctx.fillStyle = driftDeg > 8 ? P.coral : P.emerald;
    ctx.fillText(driftDeg > 8 ? `DRIFTING! (${fmt(driftDeg, 0)}° off)` : `IN SYNC (${fmt(driftDeg, 1)}° err)`, px0, rPend.y + 394);

    // Right: Function vs Polynomial Curve
    const g = drawGrid(ctx, rPlot, -4.4, 4.4, -2.0, 2.0, P, 1);
    activeMap = { rPlot, xMin: -4.4, xMax: 4.4 };
    ctx.save(); ctx.beginPath(); ctx.rect(rPlot.x, rPlot.y, rPlot.w, rPlot.h); ctx.clip();
    const evalExact = (x) => taylorDeriv(p.fn, 0, x);

    ctx.globalAlpha = alphaFor('err') * 0.22; ctx.fillStyle = P.coral;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const vx = -4.4 + (i / 200) * 8.8;
      const py = g.toY(clamp(evalExact(vx), -4, 4));
      if (i === 0) ctx.moveTo(g.toX(vx), py); else ctx.lineTo(g.toX(vx), py);
    }
    for (let i = 200; i >= 0; i--) {
      const vx = -4.4 + (i / 200) * 8.8;
      ctx.lineTo(g.toX(vx), g.toY(clamp(evalTaylorPoly(p.fn, N, p.a, vx), -4, 4)));
    }
    ctx.closePath(); ctx.fill();

    ctx.globalAlpha = 0.85; ctx.strokeStyle = P.muted; ctx.lineWidth = 2.4; ctx.setLineDash([7, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const vx = -4.4 + (i / 220) * 8.8;
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(clamp(evalExact(vx), -5, 5)));
      else ctx.lineTo(g.toX(vx), g.toY(clamp(evalExact(vx), -5, 5)));
    }
    ctx.stroke(); ctx.setLineDash([]);

    ctx.globalAlpha = alphaFor('poly'); ctx.strokeStyle = P.teal; ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const vx = -4.4 + (i / 220) * 8.8;
      const vy = clamp(evalTaylorPoly(p.fn, N, p.a, vx), -5, 5);
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(vy)); else ctx.lineTo(g.toX(vx), g.toY(vy));
    }
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rPend.x, rPend.y, rPend.w, rPend.h, 12); ctx.stroke();
    roundRect(ctx, rPlot.x, rPlot.y, rPlot.w, rPlot.h, 12); ctx.stroke();
    drawHandle(ctx, 'tay_a', g.toX(p.a), g.toY(evalExact(p.a)), P.amber, `anchor a=${fmt(p.a, 1)}`, P, 8);
    drawPill(ctx, rPend.x + 12, rPend.y + 20, 'WIDE-ANGLE PENDULUM', P.teal, P);
    drawPill(ctx, rPlot.x + 12, rPlot.y + 20, `Exact ${p.fn}(x) vs Degree ${N} Chip Polynomial`, P.ink, P);

    const err90 = Math.abs(evalExact(Math.PI / 2) - evalTaylorPoly(p.fn, N, p.a, Math.PI / 2));
    state.computed = { err: fmt(err90, 4) };
  }

  // 04. MATRIX & DETERMINANT: RIVETED AEROSPACE SKIN PANEL WITH STENCILED "F"
  function drawMatrix(ctx, P) {
    const p = state.params;
    if (state.anim.morphing) {
      state.anim.morph += 0.022;
      if (state.anim.morph >= 1) { state.anim.morph = 1; state.anim.morphing = false; }
    }
    const ease = 1 - Math.pow(1 - state.anim.morph, 3);
    const a = 1 + (p.a - 1) * ease, b = p.b * ease, c = p.c * ease, d = 1 + (p.d - 1) * ease;
    const det = a * d - b * c;

    const rect = { x: 24, y: 18, w: W - 48, h: H - 36 };
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2, sc = 82;
    const toS = (vx, vy) => [cx + vx * sc, cy - vy * sc];
    const mapT = (vx, vy) => [a * vx + b * vy, c * vx + d * vy];
    activeMap = { cx, cy, sc };

    ctx.save(); ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    // Static reference grid & dashed 1x1 original wing panel
    ctx.strokeStyle = P.grid; ctx.lineWidth = 1;
    for (let k = -8; k <= 8; k++) {
      const [x1, y1] = toS(k, -8), [x2, y2] = toS(k, 8);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const [x3, y3] = toS(-8, k), [x4, y4] = toS(8, k);
      ctx.beginPath(); ctx.moveTo(x3, y3); ctx.lineTo(x4, y4); ctx.stroke();
    }
    const u0 = toS(0, 0), u1 = toS(1, 0), u2 = toS(1, 1), u3 = toS(0, 1);
    ctx.strokeStyle = P.subtle; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(u0[0], u0[1]); ctx.lineTo(u1[0], u1[1]); ctx.lineTo(u2[0], u2[1]); ctx.lineTo(u3[0], u3[1]); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);

    // Transformed grid lines
    for (let k = -8; k <= 8; k++) {
      ctx.strokeStyle = k === 0 ? hexA(P.blue, 0.45) : hexA(P.blue, 0.14);
      ctx.lineWidth = k === 0 ? 1.4 : 1;
      const p1 = toS(...mapT(k, -10)), p2 = toS(...mapT(k, 10));
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      const p3 = toS(...mapT(-10, k)), p4 = toS(...mapT(10, k));
      ctx.beginPath(); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.stroke();
    }

    // Deformed Riveted Sheet-Metal Wing Panel
    const o = toS(0, 0), pi = toS(a, c), pj = toS(b, d), pij = toS(a + b, c + d);
    const detCol = Math.abs(det) < 0.05 ? P.amber : (det > 0 ? P.amber : P.coral);
    ctx.globalAlpha = alphaFor('det') * (isHi('det') ? 0.50 : 0.28);
    ctx.fillStyle = detCol;
    ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(pi[0], pi[1]); ctx.lineTo(pij[0], pij[1]); ctx.lineTo(pj[0], pj[1]); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = alphaFor('det'); ctx.strokeStyle = detCol; ctx.lineWidth = 2.2; ctx.stroke();

    // 4 Corner Rivets + Stenciled Asymmetric Letter "F" transformed cleanly by Matrix A!
    [[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88]].forEach(([rx, ry]) => {
      const [sx, sy] = toS(...mapT(rx, ry));
      ctx.fillStyle = detCol; ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
    });
    const drawSeg = (x1, y1, x2, y2) => {
      const pA = toS(...mapT(x1, y1)), pB = toS(...mapT(x2, y2));
      ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.stroke();
    };
    ctx.strokeStyle = P.ink; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    drawSeg(0.32, 0.22, 0.32, 0.78); // vertical spine of "F"
    drawSeg(0.32, 0.78, 0.70, 0.78); // top bar
    drawSeg(0.32, 0.52, 0.58, 0.52); // mid bar

    ctx.globalAlpha = alphaFor('ihat'); drawArrow(ctx, o[0], o[1], pi[0], pi[1], P.teal, isHi('ihat') ? 4.8 : 3.4, 12);
    ctx.globalAlpha = alphaFor('jhat'); drawArrow(ctx, o[0], o[1], pj[0], pj[1], P.coral, isHi('jhat') ? 4.8 : 3.4, 12);
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();

    drawHandle(ctx, 'mat_i', pi[0], pi[1], P.teal, `î (${fmt(p.a, 1)}, ${fmt(p.c, 1)})`, P, 8, p.c <= p.d);
    drawHandle(ctx, 'mat_j', pj[0], pj[1], P.coral, `ĵ (${fmt(p.b, 1)}, ${fmt(p.d, 1)})`, P, 8, p.d < p.c);

    // 2x2 Matrix bracket card top-left
    ctx.save();
    const mx = rect.x + 16, my = rect.y + 16;
    ctx.fillStyle = P.dark ? 'rgba(24,24,24,0.92)' : 'rgba(255,255,255,0.94)';
    ctx.strokeStyle = P.chipBorder; ctx.lineWidth = 1;
    roundRect(ctx, mx, my, 128, 66, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = P.subtle; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mx + 18, my + 14); ctx.lineTo(mx + 11, my + 14); ctx.lineTo(mx + 11, my + 52); ctx.lineTo(mx + 18, my + 52);
    ctx.moveTo(mx + 110, my + 14); ctx.lineTo(mx + 117, my + 14); ctx.lineTo(mx + 117, my + 52); ctx.lineTo(mx + 110, my + 52);
    ctx.stroke();
    ctx.font = '600 13px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = P.teal; ctx.fillText(fmt(p.a, 2), mx + 40, my + 27); ctx.fillText(fmt(p.c, 2), mx + 40, my + 49);
    ctx.fillStyle = P.coral; ctx.fillText(fmt(p.b, 2), mx + 90, my + 27); ctx.fillText(fmt(p.d, 2), mx + 90, my + 49);
    ctx.restore();

    const status = Math.abs(det) < 0.05 ? 'CRUSHED FLAT (det = 0 · Not invertible!)' :
      (det > 0 ? `Panel Area = ${fmt(det, 2)}× original (Valid)` : `MIRROR FLIPPED! Area = ${fmt(det, 2)}× (Inverted!)`);
    drawPill(ctx, rect.x + rect.w - 14, rect.y + 24, status, detCol, P, 'right');

    state.computed = { det: fmt(p.a * p.d - p.b * p.c, 2) };
  }

  // 05. EIGENVALUES & EIGENVECTORS: LIVE 2-STORY BUILDING EARTHQUAKE MODES <-> MATRIX K SPACE!
  function drawEigen(ctx, P) {
    const p = state.params;
    const k1 = p.k1, k2 = p.k2;
    // Exact 2-DOF Stiffness Matrix K = [[k1+k2, -k2], [-k2, k2]] (unit masses m1=m2=1)
    const A11 = k1 + k2, A12 = -k2, A21 = -k2, A22 = k2;
    const tr = A11 + A22, det = A11 * A22 - A12 * A21;
    const sq = Math.sqrt(Math.max(0, tr * tr - 4 * det));
    const lam1 = (tr - sq) / 2; // lower natural freq squared (in-phase)
    const lam2 = (tr + sq) / 2; // higher natural freq squared (anti-phase)
    const w1 = Math.sqrt(Math.max(0.1, lam1)), w2 = Math.sqrt(Math.max(0.1, lam2));
    const f1 = w1 / (2 * Math.PI), f2 = w2 / (2 * Math.PI);

    const makeVec = (lam) => {
      let vx = -A12, vy = A11 - lam;
      const len = Math.hypot(vx, vy) || 1;
      vx /= len; vy /= len;
      if (vy < 0) { vx = -vx; vy = -vy; }
      return [vx, vy];
    };
    const v1 = makeVec(lam1); // both positive -> IN PHASE!
    const v2 = makeVec(lam2); // opposite signs -> ANTI PHASE!

    // Determine initial shape u0 from mode or user drag
    let u = [p.ux, p.uy];
    if (p.mode === 'm1') u = [v1[0], v1[1]];
    else if (p.mode === 'm2') u = [v2[0], v2[1]];
    else if (p.mode === 'mix') u = [0.0, 1.0]; // push only top floor!
    const uLen = Math.hypot(u[0], u[1]) || 1;
    const ux = u[0] / uLen, uy = u[1] / uLen;

    // Modal projection (symmetric K -> orthogonal eigenvectors v1, v2!)
    const c1 = ux * v1[0] + uy * v1[1];
    const c2 = ux * v2[0] + uy * v2[1];
    const t = state.anim.t;
    const x1 = c1 * v1[0] * Math.cos(w1 * t) + c2 * v2[0] * Math.cos(w2 * t);
    const x2 = c1 * v1[1] * Math.cos(w1 * t) + c2 * v2[1] * Math.cos(w2 * t);

    const rBldg = { x: 24, y: 18, w: 400, h: H - 36 };
    const rMat  = { x: 442, y: 18, w: W - 466, h: H - 36 };

    // --- LEFT: ANIMATED 2-STORY BUILDING ---
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rBldg.x, rBldg.y, rBldg.w, rBldg.h, 12); ctx.fill();
    const bx = rBldg.x + rBldg.w / 2, groundY = rBldg.y + 372, storyH = 122, bW = 148, amp = 56;
    const dx1 = x1 * amp, dx2 = x2 * amp;
    const f1Y = groundY - storyH, f2Y = groundY - storyH * 2;

    // Ground slab + equilibrium centerline
    ctx.strokeStyle = P.gridBold; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx, groundY); ctx.lineTo(bx, f2Y - 40); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = P.axis; roundRect(ctx, bx - 125, groundY, 250, 14, 4); ctx.fill();

    // Curved flexing steel columns (story 1 & story 2)
    const drawFlexCol = (xBot, yBot, xTop, yTop, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(xBot, yBot);
      ctx.bezierCurveTo(xBot, yBot - 48, xTop, yTop + 48, xTop, yTop);
      ctx.stroke();
    };
    const cCol1 = p.mode === 'm1' ? P.teal : (p.mode === 'm2' ? P.amber : P.violet);
    drawFlexCol(bx - bW / 2 + 12, groundY, bx + dx1 - bW / 2 + 12, f1Y, P.teal);
    drawFlexCol(bx + bW / 2 - 12, groundY, bx + dx1 + bW / 2 - 12, f1Y, P.teal);
    drawFlexCol(bx + dx1 - bW / 2 + 12, f1Y, bx + dx2 - bW / 2 + 12, f2Y, P.amber);
    drawFlexCol(bx + dx1 + bW / 2 - 12, f1Y, bx + dx2 + bW / 2 - 12, f2Y, P.amber);

    // Concrete Floor Slabs (Floor 1 & Roof / Floor 2)
    const drawSlab = (cxS, cyS, lbl, val, col) => {
      ctx.fillStyle = P.dark ? '#272727' : '#FFFFFF';
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      roundRect(ctx, cxS - bW / 2, cyS - 14, bW, 28, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${lbl}  x=${fmt(val, 2)}`, cxS, cyS + 4);
    };
    drawSlab(bx + dx1, f1Y, 'FLOOR 1', x1, P.teal);
    drawSlab(bx + dx2, f2Y, 'FLOOR 2', x2, P.amber);

    // Live direction arrows beside slabs
    if (Math.abs(x1) > 0.08) drawArrow(ctx, bx, f1Y - 26, bx + dx1, f1Y - 26, P.teal, 2.6, 8);
    if (Math.abs(x2) > 0.08) drawArrow(ctx, bx, f2Y - 26, bx + dx2, f2Y - 26, P.amber, 2.6, 8);

    // Building mode badge at bottom
    const modeMsg = p.mode === 'm1' ? `MODE 1 (IN-PHASE) · λ₁=${fmt(lam1, 1)} · f₁=${fmt(f1, 2)} Hz` :
      (p.mode === 'm2' ? `MODE 2 (ANTI-PHASE) · λ₂=${fmt(lam2, 1)} · f₂=${fmt(f2, 2)} Hz` :
      (p.mode === 'mix' ? 'RANDOM PUSH = CHAOTIC MIX OF MODE 1 + MODE 2!' : `CUSTOM PUSH · ${Math.abs(c1 * c2) < 0.08 ? 'EIGENVECTOR LOCKED!' : 'MIXED WOBBLE'}`));
    drawPill(ctx, bx, rBldg.y + rBldg.h - 24, modeMsg, cCol1, P, 'center');
    drawPill(ctx, rBldg.x + 12, rBldg.y + 20, 'REAL 2-STORY STEEL FRAME', P.ink, P);

    // --- RIGHT: MATRIX K EIGENVECTOR SPACE (x1 vs x2) ---
    const cx = rMat.x + rMat.w / 2, cy = rMat.y + rMat.h / 2 + 12, sc = 96;
    const toS = (vx, vy) => [cx + vx * sc, cy - vy * sc];
    activeMap = { cx, cy, sc };
    drawGrid(ctx, rMat, -2.2, 2.2, -2.2, 2.2, P, 1);

    ctx.save(); ctx.beginPath(); ctx.rect(rMat.x, rMat.y, rMat.w, rMat.h); ctx.clip();
    // Dashed invariant eigenvector axes
    [[v1, P.teal, `Mode 1 v₁ (λ₁=${fmt(lam1, 1)})`], [v2, P.amber, `Mode 2 v₂ (λ₂=${fmt(lam2, 1)})`]].forEach(([v, col, lbl]) => {
      const a1 = toS(-v[0] * 4, -v[1] * 4), a2 = toS(v[0] * 4, v[1] * 4);
      ctx.globalAlpha = alphaFor('v') * 0.6; ctx.strokeStyle = col; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const lp = toS(v[0] * 1.38, v[1] * 1.38);
      drawPill(ctx, lp[0], lp[1], lbl, col, P, 'center');
    });

    // Current push vector u & scaled force vector K·u (proportional to stiffness, clearly visible for both Mode 1 & Mode 2)
    const fvx = A11 * ux + A12 * uy, fvy = A21 * ux + A22 * uy;
    const fMag = Math.hypot(fvx, fvy) || 1;
    const fVisLen = 0.55 + 1.15 * Math.min(1, fMag / Math.max(1, lam2));
    const [sux, suy] = toS(ux, uy), [skx, sky] = toS((fvx / fMag) * fVisLen, (fvy / fMag) * fVisLen);
    const cross = Math.abs(ux * fvy - uy * fvx) / (Math.hypot(fvx, fvy) || 1);
    const locked = cross < 0.06;

    drawArrow(ctx, cx, cy, skx, sky, locked ? P.emerald : P.coral, 3.8, 12);
    drawArrow(ctx, cx, cy, sux, suy, P.ink, 3.0, 10);
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rBldg.x, rBldg.y, rBldg.w, rBldg.h, 12); ctx.stroke();
    roundRect(ctx, rMat.x, rMat.y, rMat.w, rMat.h, 12); ctx.stroke();

    drawHandle(ctx, 'eig_u', sux, suy, P.ink, 'push u', P, 8, suy < cy);
    drawPill(ctx, rMat.x + 12, rMat.y + 20, locked ? 'K·u LOCKED ONTO u! (PURE MODE)' : 'K·u TWISTS OFF u (MIXED WOBBLE)', locked ? P.emerald : P.coral, P);

    state.computed = { f1: fmt(f1, 2), f2: fmt(f2, 2) };
  }

  // 06. DOT PRODUCT: CARGO CRATE ON RAIL TRACK PULLED BY ANGLED ROPE
  function drawDot(ctx, P) {
    const p = state.params;
    const rad = (p.deg * Math.PI) / 180;
    const fx = p.fMag * Math.cos(rad), fy = p.fMag * Math.sin(rad);
    const work = fx * 2.0; // track distance d = 2.0 m
    if (!state.reduceMotion) state.anim.crateX = (state.anim.crateX + fx * 0.85 + 600) % 600;

    const rTrack = { x: 24, y: 18, w: W - 48, h: 306 };
    const rWork  = { x: 24, y: 340, w: W - 48, h: 112 };

    ctx.fillStyle = P.bgAlt; roundRect(ctx, rTrack.x, rTrack.y, rTrack.w, rTrack.h, 12); ctx.fill();
    const trackY = rTrack.y + 236, crateX = rTrack.x + 390, crateY = trackY - 38;
    // Moving rail ties (scroll smoothly at crate velocity!)
    ctx.save(); roundRect(ctx, rTrack.x, rTrack.y, rTrack.w, rTrack.h, 12); ctx.clip();
    ctx.fillStyle = P.gridBold; ctx.fillRect(rTrack.x, trackY, rTrack.w, 12);
    ctx.fillStyle = P.axis;
    for (let tx = -40; tx < rTrack.w + 40; tx += 40) {
      const rx = rTrack.x + ((tx - state.anim.crateX % 40) + 40) % (rTrack.w + 40) - 20;
      ctx.fillRect(rx, trackY + 12, 10, 8);
    }

    // Track direction vector d (2.0 m)
    ctx.globalAlpha = alphaFor('b');
    drawArrow(ctx, crateX + 42, trackY - 8, crateX + 210, trackY - 8, P.teal, 3, 10);
    ctx.fillStyle = P.teal; ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText('Track direction d (2.0 m)', crateX + 106, trackY + 34);
    ctx.globalAlpha = 1;

    // Cargo Crate on Wheels
    ctx.fillStyle = P.dark ? '#272727' : '#FFFFFF'; ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4;
    roundRect(ctx, crateX - 42, crateY - 30, 84, 58, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(crateX - 36, crateY - 24); ctx.lineTo(crateX + 36, crateY + 22); ctx.moveTo(crateX + 36, crateY - 24); ctx.lineTo(crateX - 36, crateY + 22); ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.arc(crateX - 24, trackY - 6, 8, 0, Math.PI * 2); ctx.arc(crateX + 24, trackY - 6, 8, 0, Math.PI * 2); ctx.fill();

    // Force Vectors attached to crate hook
    const hx = crateX, hy = crateY, sc = 46;
    const tipX = hx + fx * sc, tipY = hy - fy * sc;
    activeMap = { hx, hy, sc };

    // Dashed perpendicular shadow drop
    ctx.strokeStyle = hexA(P.amber, 0.7); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(tipX, hy); ctx.stroke(); ctx.setLineDash([]);

    // Angle arc θ
    ctx.globalAlpha = alphaFor('theta'); ctx.strokeStyle = P.violet; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(hx, hy, 38, 0, -rad, true); ctx.stroke();

    // Wasted vertical force F_perp (coral)
    if (Math.abs(fy) > 0.1) drawArrow(ctx, hx, hy, hx, tipY, P.coral, 2.8, 9);
    // Useful forward shadow force F_parallel (amber/coral)
    const uCol = Math.abs(fx) < 0.08 ? P.amber : (fx > 0 ? P.amber : P.coral);
    ctx.globalAlpha = alphaFor('proj');
    if (Math.abs(fx) > 0.05) drawArrow(ctx, hx, hy, tipX, hy, uCol, 5.2, 12);
    // Total Rope Tension F (blue)
    ctx.globalAlpha = alphaFor('a');
    drawArrow(ctx, hx, hy, tipX, tipY, P.blue, 3.6, 12);
    ctx.restore();

    // Bottom Work & Force Split Panel
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rWork.x, rWork.y, rWork.w, rWork.h, 12); ctx.fill();
    const midX = rWork.x + rWork.w / 2, halfW = rWork.w * 0.42;
    ctx.fillStyle = P.gridBold; roundRect(ctx, midX - halfW, rWork.y + 62, halfW * 2, 16, 8); ctx.fill();
    const bw = clamp(work / 8, -1, 1) * halfW;
    ctx.fillStyle = uCol; roundRect(ctx, Math.min(midX, midX + bw), rWork.y + 62, Math.max(2, Math.abs(bw)), 16, 4); ctx.fill();

    ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = uCol;
    ctx.fillText(`USEFUL PULL F∥ = ${fmt(fx, 2)} N  (Moving crate!)     ·     WASTED SIDEWAYS PULL F⊥ = ${fmt(fy, 2)} N  (Grinding rails!)`, midX, rWork.y + 28);
    ctx.fillStyle = P.ink;
    ctx.fillText(`MECHANICAL WORK W = F · d = ${fmt(work, 2)} J   (${Math.abs(fx) < 0.08 ? 'CRATE STUCK — ZERO WORK!' : (fx > 0 ? 'ACCELERATING FORWARD' : 'BRAKING BACKWARD')})`, midX, rWork.y + 48);

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTrack.x, rTrack.y, rTrack.w, rTrack.h, 12); ctx.stroke();
    roundRect(ctx, rWork.x, rWork.y, rWork.w, rWork.h, 12); ctx.stroke();

    drawHandle(ctx, 'dot_f', tipX, tipY, P.blue, `Rope F (${fmt(p.fMag, 1)}N, ${Math.round(p.deg)}°)`, P, 8);
    drawPill(ctx, rTrack.x + 12, rTrack.y + 20, 'CARGO CRATE ON RAILS · Drag Rope F!', P.ink, P);

    state.computed = { dot: fmt(work, 2), fpar: `${fmt(fx, 2)} N` };
  }

  // 07. EULER'S FORMULA: SPINNING AC POWER GENERATOR + GLOWING LIGHT BULB
  function drawEuler(ctx, P) {
    const p = state.params;
    if (p.playing && state.dragHandle !== 'eul_pt' && !state.reduceMotion) {
      p.theta = (p.theta + 0.026) % (Math.PI * 2);
      syncControlValues();
    }
    const rGen = { x: 24, y: 18, w: 376, h: H - 36 };
    const rWave = { x: 418, y: 18, w: W - 442, h: H - 36 };
    const cx = rGen.x + rGen.w / 2, cy = rGen.y + rGen.h / 2 + 10, sc = 104;
    activeMap = { cx, cy, sc };

    drawGrid(ctx, rGen, -1.7, 1.7, -1.95, 1.95, P, 0.5);
    // Copper Stator Ring
    ctx.strokeStyle = hexA(P.amber, 0.35); ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(cx, cy, sc * 1.18, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hexA(P.blue, alphaFor('r') * 0.45); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, p.r * sc, 0, Math.PI * 2); ctx.stroke();

    const cosV = p.r * Math.cos(p.theta), sinV = p.r * Math.sin(p.theta);
    const px = cx + cosV * sc, py = cy - sinV * sc;

    // Rotating Bar Magnet Rotor (North Coral / South Blue)
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-p.theta);
    ctx.fillStyle = P.coral; roundRect(ctx, 0, -10, p.r * sc * 0.72, 20, 4); ctx.fill();
    ctx.fillStyle = P.blue;  roundRect(ctx, -p.r * sc * 0.72, -10, p.r * sc * 0.72, 20, 4); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11px "Geist Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', p.r * sc * 0.42, 0); ctx.fillText('S', -p.r * sc * 0.42, 0);
    ctx.restore();

    // Cosine & Sine projections
    ctx.globalAlpha = alphaFor('cos'); ctx.strokeStyle = P.teal; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy); ctx.stroke();
    ctx.globalAlpha = alphaFor('sin'); ctx.strokeStyle = P.amber; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.globalAlpha = 1;

    // Right AC Voltage Oscilloscope + Glowing Light Bulb
    drawGrid(ctx, rWave, 0, 6.28, -1.95, 1.95, P, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(rWave.x, rWave.y, rWave.w, rWave.h); ctx.clip();
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.8; ctx.globalAlpha = alphaFor('sin');
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const u = i / 220;
      const sx = rWave.x + 28 + u * (rWave.w - 44);
      const sy = cy - p.r * Math.sin(p.theta - u * Math.PI * 2.5) * sc;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(rWave.x + 28, py, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Connecting beam
    ctx.strokeStyle = hexA(P.amber, 0.55); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(rWave.x + 28, py); ctx.stroke(); ctx.setLineDash([]);

    // Live AC Bulb pulsing with |sin(theta)|!
    const bx = rWave.x + rWave.w - 52, by = rWave.y + 62;
    const glow = clamp(Math.abs(sinV) / 1.1, 0.05, 1);
    ctx.fillStyle = hexA(P.amber, glow * 0.45);
    ctx.beginPath(); ctx.arc(bx, by, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hexA(P.amber, 0.25 + glow * 0.75); ctx.strokeStyle = P.amber; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.axis; ctx.fillRect(bx - 7, by + 14, 14, 8);
    ctx.font = '600 10px "Geist Mono", monospace'; ctx.fillStyle = P.amber; ctx.textAlign = 'center';
    ctx.fillText(`${fmt(sinV, 2)} V`, bx, by + 35);

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rGen.x, rGen.y, rGen.w, rGen.h, 12); ctx.stroke();
    roundRect(ctx, rWave.x, rWave.y, rWave.w, rWave.h, 12); ctx.stroke();

    drawHandle(ctx, 'eul_pt', px, py, P.violet, 'rotor e^(iθ)', P, 8);
    drawPill(ctx, rGen.x + 12, rGen.y + 20, 'AC GENERATOR ROTOR', P.ink, P);
    drawPill(ctx, rWave.x + 12, rWave.y + 20, 'WALL-SOCKET AC SINE VOLTAGE', P.amber, P);
    if (Math.abs(p.theta - Math.PI) < 0.06) {
      drawPill(ctx, cx, rGen.y + rGen.h - 24, 'e^(iπ) + 1 = 0  (180° PHASE FLIP!)', P.emerald, P, 'center');
    }

    state.computed = { cosVal: fmt(cosV, 2), sinVal: fmt(sinV, 2) };
  }

  // 08. FOURIER SERIES: SPINNING EPICYCLES + WAVE + DIAGNOSTIC FFT ANALYZER
  function getFourierTerms(wave, K) {
    const out = [];
    for (let i = 0; i < K; i++) {
      let n = i + 1, amp = 0;
      if (wave === 'square') { n = 2 * i + 1; amp = 4 / (n * Math.PI); }
      else if (wave === 'saw') { n = i + 1; amp = (2 / (n * Math.PI)) * (i % 2 === 0 ? 1 : -1); }
      else if (wave === 'tri') { n = 2 * i + 1; amp = (8 / (Math.PI * Math.PI * n * n)) * (i % 2 === 0 ? 1 : -1); }
      else { n = i === 0 ? 1 : (i === 1 ? 3 : i + 2); amp = i === 0 ? 0.92 : (i === 1 ? 0.56 : 0.08 / i); }
      out.push({ n, amp });
    }
    return out;
  }

  function drawFourier(ctx, P) {
    const p = state.params;
    if (p.playing && !state.reduceMotion) state.anim.fourierT += 0.032 * p.speed;
    const K = Math.round(p.k), terms = getFourierTerms(p.wave, K);
    const rTop = { x: 24, y: 18, w: W - 48, h: 312 };
    const rBot = { x: 24, y: 346, w: W - 48, h: 106 };
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.fill();

    const cx = rTop.x + 168, cy = rTop.y + rTop.h / 2, sc = 84;
    let x = cx, y = cy;
    const cols = [P.blue, P.teal, P.violet, P.amber, P.coral, P.emerald];

    terms.forEach((tr, idx) => {
      const col = cols[idx % cols.length];
      const rad = Math.abs(tr.amp) * sc;
      const ang = tr.n * state.anim.fourierT + (tr.amp < 0 ? Math.PI : 0);
      ctx.strokeStyle = hexA(col, alphaFor(['amp', 'freq']) * 0.42); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
      const nx = x + rad * Math.cos(ang), ny = y - rad * Math.sin(ang);
      ctx.strokeStyle = hexA(col, alphaFor(['amp', 'freq']) * 0.92); ctx.lineWidth = idx === 0 ? 2.6 : 1.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      x = nx; y = ny;
    });

    const waveX0 = rTop.x + 356, waveW = rTop.w - 376;
    ctx.strokeStyle = hexA(P.amber, 0.55); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(waveX0, y); ctx.stroke(); ctx.setLineDash([]);

    ctx.save(); ctx.beginPath(); ctx.rect(waveX0 - 4, rTop.y, waveW + 8, rTop.h); ctx.clip();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(waveX0, cy); ctx.lineTo(waveX0 + waveW, cy); ctx.stroke();
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.6; ctx.globalAlpha = alphaFor('sum');
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const u = i / 260, tau = state.anim.fourierT - u * Math.PI * 3.2;
      let val = 0;
      for (let j = 0; j < terms.length; j++) val += terms[j].amp * Math.sin(terms[j].n * tau);
      const sx = waveX0 + u * waveW, sy = cy - val * sc;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(waveX0, y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Bottom Diagnostic FFT Spectrum Analyzer
    const bx0 = rBot.x + 28, bwTot = rBot.w - 56, baseY = rBot.y + 82, maxH = 44;
    ctx.font = '600 11px "Geist Mono", monospace'; ctx.fillStyle = P.subtle; ctx.textAlign = 'left';
    ctx.fillText(p.wave === 'dual' ? 'FFT DIAGNOSTIC SPECTRUM · Notice 1ω Shaft Imbalance + 3ω Bearing Fault Spike!' : 'LIVE FFT SPECTRUM · Pure sine ingredients building the wave above', bx0, rBot.y + 20);
    const barGap = bwTot / 15;
    terms.forEach((tr, idx) => {
      const col = cols[idx % cols.length];
      const bh = clamp(Math.abs(tr.amp) / 1.3, 0.04, 1) * maxH;
      const bx = bx0 + idx * barGap + 4;
      ctx.fillStyle = hexA(col, alphaFor('amp'));
      roundRect(ctx, bx, baseY - bh, Math.max(8, barGap - 10), bh, 4); ctx.fill();
      ctx.fillStyle = P.muted; ctx.textAlign = 'center';
      ctx.fillText(`${tr.n}ω`, bx + Math.max(4, (barGap - 10) / 2), baseY + 14);
    });

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTop.x, rTop.y, rTop.w, rTop.h, 12); ctx.stroke();
    roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.stroke();
    drawPill(ctx, rTop.x + 12, rTop.y + 20, `${K} harmonic circles`, P.teal, P);
  }

  // 09. LAPLACE s-PLANE: INTERACTIVE STABILITY MAP <-> LIVE FLYING QUADCOPTER DRONE!
  function drawLaplace(ctx, P) {
    const p = state.params;
    if (!state.reduceMotion) state.anim.lapT = (state.anim.lapT + 0.025) % 5.0;
    const tNow = state.anim.lapT;

    const rS = { x: 24, y: 18, w: 348, h: H - 36 };
    const rDrone = { x: 390, y: 18, w: W - 414, h: 214 };
    const rWave = { x: 390, y: 248, w: W - 414, h: 204 };

    const gs = drawGrid(ctx, rS, -2.2, 1.3, -11, 11, P, 1);
    const x0 = gs.toX(0);
    ctx.fillStyle = hexA(P.emerald, 0.08); ctx.fillRect(rS.x, rS.y, x0 - rS.x, rS.h);
    ctx.fillStyle = hexA(P.coral, 0.09); ctx.fillRect(x0, rS.y, rS.x + rS.w - x0, rS.h);
    ctx.strokeStyle = P.amber; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x0, rS.y); ctx.lineTo(x0, rS.y + rS.h); ctx.stroke(); ctx.setLineDash([]);
    activeMap = { rS, xMin: -2.2, xMax: 1.3, yMin: -11, yMax: 11 };

    const stCol = p.sigma < -0.05 ? P.emerald : (p.sigma > 0.05 ? P.coral : P.amber);
    const regime = p.sigma < -0.05 ? 'STABLE FLIGHT' : (p.sigma > 0.05 ? 'UNSTABLE CRASH!' : 'ENDLESS WOBBLE');

    // Half-plane text watermarks
    ctx.font = '600 11px "Geist Mono", monospace';
    ctx.fillStyle = P.emerald; ctx.textAlign = 'left'; ctx.fillText('SAFE (σ < 0)', rS.x + 14, rS.y + rS.h - 16);
    ctx.fillStyle = P.coral; ctx.textAlign = 'right'; ctx.fillText('CRASH (σ > 0)', rS.x + rS.w - 14, rS.y + rS.h - 16);

    const drawCross = (sx, sy, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 7, sy - 7); ctx.lineTo(sx + 7, sy + 7); ctx.moveTo(sx + 7, sy - 7); ctx.lineTo(sx - 7, sy + 7); ctx.stroke();
    };
    const px = gs.toX(p.sigma), pyTop = gs.toY(p.omega), pyBot = gs.toY(-p.omega);
    drawCross(px, pyTop, stCol);
    if (p.omega > 0.1) drawCross(px, pyBot, stCol);
    drawHandle(ctx, 'lap_pole', px, pyTop, stCol, `s=${fmt(p.sigma, 1)}+j${fmt(p.omega, 1)}`, P, 8);

    // --- TOP-RIGHT: LIVE FLYING QUADCOPTER DRONE ---
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rDrone.x, rDrone.y, rDrone.w, rDrone.h, 12); ctx.fill();
    const dcx = rDrone.x + rDrone.w / 2, dcy = rDrone.y + 116;
    const rawResp = Math.exp(p.sigma * tNow) * Math.cos(p.omega * tNow);
    const tiltDeg = clamp(rawResp * 24, -75, 75);
    const tiltRad = (tiltDeg * Math.PI) / 180;

    // Level horizon reference
    ctx.strokeStyle = P.gridBold; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(rDrone.x + 40, dcy); ctx.lineTo(rDrone.x + rDrone.w - 40, dcy); ctx.stroke(); ctx.setLineDash([]);

    // Draw tilting quadcopter
    ctx.save();
    ctx.translate(dcx, dcy + clamp(rawResp * 8, -26, 26));
    ctx.rotate(tiltRad);
    // Carbon arms
    ctx.strokeStyle = P.ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-88, 0); ctx.lineTo(88, 0); ctx.stroke();
    // Landing skids
    ctx.strokeStyle = P.subtle; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-36, 6); ctx.lineTo(-46, 26); ctx.moveTo(36, 6); ctx.lineTo(46, 26); ctx.stroke();
    // Center fuselage & glowing flight-controller LED
    ctx.fillStyle = P.dark ? '#272727' : '#FFFFFF'; ctx.strokeStyle = stCol; ctx.lineWidth = 2.4;
    roundRect(ctx, -34, -14, 68, 24, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = stCol; ctx.beginPath(); ctx.arc(0, -2, 5, 0, Math.PI * 2); ctx.fill();
    // Spinning props left & right
    const propW = 24 + Math.sin(state.anim.t * 32) * 14;
    [-86, 86].forEach(rx => {
      ctx.fillStyle = P.axis; ctx.fillRect(rx - 5, -14, 10, 14);
      ctx.strokeStyle = P.blue; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(rx - propW, -16); ctx.lineTo(rx + propW, -16); ctx.stroke();
    });
    ctx.restore();

    drawPill(ctx, rDrone.x + 12, rDrone.y + 20, `LIVE QUADCOPTER · Tilt = ${fmt(tiltDeg, 1)}°`, stCol, P);
    drawPill(ctx, rDrone.x + rDrone.w - 12, rDrone.y + 20, regime, stCol, P, 'right');

    // --- BOTTOM-RIGHT: PITCH ANGLE RESPONSE WAVE ---
    const gw = drawGrid(ctx, rWave, 0, 5.0, -3.0, 3.0, P, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(rWave.x, rWave.y, rWave.w, rWave.h); ctx.clip();
    ctx.strokeStyle = hexA(stCol, alphaFor('sigma') * 0.55); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
    [1, -1].forEach(sgn => {
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * 5;
        const v = clamp(sgn * Math.exp(p.sigma * t), -5, 5);
        if (i === 0) ctx.moveTo(gw.toX(t), gw.toY(v)); else ctx.lineTo(gw.toX(t), gw.toY(v));
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const t = (i / 260) * 5;
      const v = clamp(Math.exp(p.sigma * t) * Math.cos(p.omega * t), -5, 5);
      if (i === 0) ctx.moveTo(gw.toX(t), gw.toY(v)); else ctx.lineTo(gw.toX(t), gw.toY(v));
    }
    ctx.stroke();
    ctx.fillStyle = stCol; ctx.beginPath(); ctx.arc(gw.toX(tNow), gw.toY(clamp(rawResp, -3, 3)), 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rS.x, rS.y, rS.w, rS.h, 12); ctx.stroke();
    roundRect(ctx, rDrone.x, rDrone.y, rDrone.w, rDrone.h, 12); ctx.stroke();
    roundRect(ctx, rWave.x, rWave.y, rWave.w, rWave.h, 12); ctx.stroke();
    drawPill(ctx, rS.x + 12, rS.y + 20, 'LAPLACE s-PLANE (Drag ×)', P.ink, P);
    drawPill(ctx, rWave.x + 12, rWave.y + 20, 'Pitch recovery θ(t) after wind gust', P.amber, P);

    state.computed = { regime };
  }

  // 10. ODE: CAR CHASSIS, WHEEL & SHOCK ABSORBER OVER SPEED BUMP
  function drawOde(ctx, P) {
    const p = state.params;
    if (!state.reduceMotion) state.anim.odeT = (state.anim.odeT + 0.022) % 6.0;
    const tNow = state.anim.odeT, cur = evalOde(tNow, p.m, p.c, p.k);

    const rCar = { x: 24, y: 18, w: 356, h: H - 36 };
    const rResp = { x: 398, y: 18, w: W - 422, h: 214 };
    const rPhase = { x: 398, y: 248, w: W - 422, h: 204 };

    // Left: Vertical Quarter-Car Suspension Rig
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rCar.x, rCar.y, rCar.w, rCar.h, 12); ctx.fill();
    const cx = rCar.x + rCar.w / 2, wheelY = rCar.y + 306, restBodyY = rCar.y + 150;
    const bodyY = restBodyY - cur.x * 46;

    // Road & Tire
    ctx.fillStyle = P.axis; ctx.fillRect(rCar.x + 30, wheelY + 34, rCar.w - 60, 8);
    ctx.fillStyle = P.dark ? '#111111' : '#3F3F46';
    ctx.beginPath(); ctx.arc(cx, wheelY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.subtle; ctx.beginPath(); ctx.arc(cx, wheelY, 16, 0, Math.PI * 2); ctx.fill();

    // Vertical Coil Spring (left strut)
    ctx.globalAlpha = alphaFor('k'); ctx.strokeStyle = P.teal; ctx.lineWidth = 3;
    const sx = cx - 32;
    ctx.beginPath(); ctx.moveTo(sx, wheelY - 34);
    for (let i = 1; i <= 7; i++) {
      const sy = (wheelY - 40) + ((i - 0.5) / 7) * (bodyY + 26 - (wheelY - 40));
      ctx.lineTo(sx + (i % 2 === 0 ? -11 : 11), sy);
    }
    ctx.lineTo(sx, bodyY + 24); ctx.stroke();

    // Vertical Hydraulic Shock Absorber (right strut)
    ctx.globalAlpha = alphaFor('c'); ctx.strokeStyle = P.amber; ctx.lineWidth = 2.8;
    const dx = cx + 32, midY = (wheelY - 34 + bodyY + 24) / 2;
    ctx.beginPath();
    ctx.moveTo(dx, wheelY - 34); ctx.lineTo(dx, midY + 18);
    ctx.moveTo(dx - 11, midY + 18); ctx.lineTo(dx + 11, midY + 18);
    ctx.moveTo(dx - 11, midY + 18); ctx.lineTo(dx - 11, midY - 12);
    ctx.moveTo(dx + 11, midY + 18); ctx.lineTo(dx + 11, midY - 12);
    ctx.moveTo(dx - 7, midY + 2); ctx.lineTo(dx + 7, midY + 2);
    ctx.moveTo(dx, midY + 2); ctx.lineTo(dx, bodyY + 24);
    ctx.stroke();

    // Car Quarter-Chassis Body
    ctx.globalAlpha = alphaFor('m');
    ctx.fillStyle = P.blue;
    roundRect(ctx, cx - 78, bodyY - 22, 156, 46, 12); ctx.fill();
    ctx.fillStyle = P.teal; roundRect(ctx, cx - 44, bodyY - 46, 88, 28, 10); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`CHASSIS ${fmt(p.m, 1)} kg`, cx, bodyY + 6);
    ctx.globalAlpha = 1;

    // 3 Live Force Balance Bars at bottom of rig
    const fS = -p.k * cur.x, fD = -p.c * cur.v, fI = -p.m * cur.a;
    ctx.font = '600 11px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = P.teal;  ctx.fillText(`Spring −kx: ${fmt(fS, 1)}N`, rCar.x + 76, rCar.y + 392);
    ctx.fillStyle = P.amber; ctx.fillText(`Shock −cx′: ${fmt(fD, 1)}N`, cx + 10, rCar.y + 392);
    ctx.fillStyle = P.blue;  ctx.fillText(`Inertia: ${fmt(fI, 1)}N`, rCar.x + rCar.w - 64, rCar.y + 392);
    const reg = cur.zeta < 0.25 ? 'BOUNCY (BROKEN SHOCK!)' : (cur.zeta < 0.92 ? 'UNDERDAMPED (BOUNCES)' : (cur.zeta <= 1.08 ? 'OPTIMAL COMFORT (ζ ≈ 1)' : 'OVER-STIFF (SLUGGISH)'));
    drawPill(ctx, cx, rCar.y + 416, reg, cur.zeta >= 0.92 && cur.zeta <= 1.08 ? P.emerald : P.amber, P, 'center');

    // Right: Cabin Bounce Curve & Phase Portrait
    const gr = drawGrid(ctx, rResp, 0, 6, -1.25, 1.25, P, 1);
    ctx.strokeStyle = P.teal; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const t = (i / 220) * 6;
      if (i === 0) ctx.moveTo(gr.toX(t), gr.toY(evalOde(t, p.m, p.c, p.k).x));
      else ctx.lineTo(gr.toX(t), gr.toY(evalOde(t, p.m, p.c, p.k).x));
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(gr.toX(tNow), gr.toY(cur.x), 5.5, 0, Math.PI * 2); ctx.fill();

    const gp = drawGrid(ctx, rPhase, -1.35, 1.35, -4.5, 4.5, P, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(rPhase.x, rPhase.y, rPhase.w, rPhase.h); ctx.clip();
    ctx.strokeStyle = P.violet; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const s = evalOde((i / 240) * 6, p.m, p.c, p.k);
      if (i === 0) ctx.moveTo(gp.toX(s.x), gp.toY(s.v)); else ctx.lineTo(gp.toX(s.x), gp.toY(s.v));
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(gp.toX(cur.x), gp.toY(cur.v), 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rCar.x, rCar.y, rCar.w, rCar.h, 12); ctx.stroke();
    roundRect(ctx, rResp.x, rResp.y, rResp.w, rResp.h, 12); ctx.stroke();
    roundRect(ctx, rPhase.x, rPhase.y, rPhase.w, rPhase.h, 12); ctx.stroke();
    drawPill(ctx, rCar.x + 12, rCar.y + 20, 'CAR SUSPENSION RIG', P.ink, P);
    drawPill(ctx, rResp.x + 12, rResp.y + 20, 'Cabin bounce x(t) after speed bump', P.teal, P);
    drawPill(ctx, rPhase.x + 12, rPhase.y + 20, 'Phase spiral (Height x vs Velocity x′)', P.violet, P);

    state.computed = { zeta: fmt(cur.zeta, 2) };
  }

  // 11. GRADIENT: AUTONOMOUS SEARCH DRONE ON CONTOURS + EAST/NORTH SLICES
  function getGradBitmap(surf, dark, w, h) {
    const key = `${surf}_${dark}_${w}_${h}`;
    if (state.gradCache.key === key && state.gradCache.canvas) return state.gradCache.canvas;
    const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
    const octx = oc.getContext('2d'), img = octx.createImageData(w, h);
    for (let py = 0; py < h; py++) {
      const vy = 2.5 - (py / h) * 5.0;
      for (let px = 0; px < w; px++) {
        const vx = -2.5 + (px / w) * 5.0;
        const z = evalSurf(surf, vx, vy).z;
        const t = clamp((z + 1.4) / 3.1, 0, 1);
        const contour = Math.abs(((z * 4.2) % 1 + 1) % 1 - 0.5) > 0.45 ? 1 : 0;
        const i = (py * w + px) * 4;
        if (dark) { img.data[i] = 22 + t * 88 + contour * 26; img.data[i + 1] = 24 + t * 68 + contour * 24; img.data[i + 2] = 28 + (1 - t) * 44 + contour * 20; }
        else { img.data[i] = 238 - (1 - t) * 32 - contour * 22; img.data[i + 1] = 242 - Math.abs(t - 0.5) * 28 - contour * 22; img.data[i + 2] = 248 - t * 52 - contour * 18; }
        img.data[i + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    state.gradCache = { key, canvas: oc };
    return oc;
  }

  function drawGradient(ctx, P) {
    const p = state.params;
    if (p.rollDir !== 0 && !state.reduceMotion) {
      const s = evalSurf(p.surf, p.px, p.py);
      p.px = clamp(p.px + p.rollDir * s.gx * 0.035, -2.3, 2.3);
      p.py = clamp(p.py + p.rollDir * s.gy * 0.035, -2.3, 2.3);
      state.anim.gradTrail.push([p.px, p.py]);
      if (state.anim.gradTrail.length > 140) state.anim.gradTrail.shift();
      if (Math.hypot(s.gx, s.gy) < 0.03) p.rollDir = 0;
      syncControlValues();
    }

    const rMap = { x: 24, y: 18, w: 520, h: H - 36 };
    const rSx = { x: 562, y: 18, w: W - 586, h: 208 };
    const rSy = { x: 562, y: 244, w: W - 586, h: 208 };
    const toX = (vx) => rMap.x + ((vx + 2.5) / 5.0) * rMap.w;
    const toY = (vy) => rMap.y + ((2.5 - vy) / 5.0) * rMap.h;
    activeMap = { rMap };

    ctx.save(); roundRect(ctx, rMap.x, rMap.y, rMap.w, rMap.h, 12); ctx.clip();
    ctx.drawImage(getGradBitmap(p.surf, P.dark, 220, 180), rMap.x, rMap.y, rMap.w, rMap.h);

    // Beacon / Optimum Target markers
    if (p.surf === 'peaks') {
      [[1.0, 0.8, 'PEAK 1'], [-1.0, -0.7, 'PEAK 2']].forEach(([bx, by, lbl]) => {
        ctx.strokeStyle = P.emerald; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(toX(bx), toY(by), 9, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = P.emerald; ctx.font = '600 10px "Geist Mono", monospace'; ctx.textAlign = 'center';
        ctx.fillText(lbl, toX(bx), toY(by) - 13);
      });
    } else if (p.surf === 'bowl') {
      ctx.strokeStyle = P.emerald; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(toX(0), toY(0), 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = P.emerald; ctx.font = '600 10px "Geist Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('MIN ERROR (0,0)', toX(0), toY(0) - 14);
    }

    if (state.anim.gradTrail.length > 1) {
      ctx.strokeStyle = hexA(P.amber, 0.8); ctx.lineWidth = 2.2;
      ctx.beginPath();
      state.anim.gradTrail.forEach(([tx, ty], i) => { if (i === 0) ctx.moveTo(toX(tx), toY(ty)); else ctx.lineTo(toX(tx), toY(ty)); });
      ctx.stroke();
    }

    const cur = evalSurf(p.surf, p.px, p.py);
    const sx = toX(p.px), sy = toY(p.py), aSc = 48;
    ctx.globalAlpha = alphaFor('dx'); drawArrow(ctx, sx, sy, sx + cur.gx * aSc, sy, P.coral, 2.8, 9);
    ctx.globalAlpha = alphaFor('dy'); drawArrow(ctx, sx, sy, sx, sy - cur.gy * aSc, P.teal, 2.8, 9);
    ctx.globalAlpha = alphaFor('grad'); drawArrow(ctx, sx, sy, sx + cur.gx * aSc, sy - cur.gy * aSc, P.amber, 4.2, 12);
    ctx.restore();

    drawHandle(ctx, 'grad_pt', sx, sy, P.ink, 'drone', P, 8, true);

    const gxPlot = drawGrid(ctx, rSx, -2.5, 2.5, -1.6, 2.0, P, 1);
    ctx.strokeStyle = P.coral; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let i = 0; i <= 150; i++) { const vx = -2.5 + (i / 150) * 5; const vz = evalSurf(p.surf, vx, p.py).z; if (i === 0) ctx.moveTo(gxPlot.toX(vx), gxPlot.toY(vz)); else ctx.lineTo(gxPlot.toX(vx), gxPlot.toY(vz)); }
    ctx.stroke(); ctx.fillStyle = P.coral; ctx.beginPath(); ctx.arc(gxPlot.toX(p.px), gxPlot.toY(cur.z), 5, 0, Math.PI * 2); ctx.fill();

    const gyPlot = drawGrid(ctx, rSy, -2.5, 2.5, -1.6, 2.0, P, 1);
    ctx.strokeStyle = P.teal; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let i = 0; i <= 150; i++) { const vy = -2.5 + (i / 150) * 5; const vz = evalSurf(p.surf, p.px, vy).z; if (i === 0) ctx.moveTo(gyPlot.toX(vy), gyPlot.toY(vz)); else ctx.lineTo(gyPlot.toX(vy), gyPlot.toY(vz)); }
    ctx.stroke(); ctx.fillStyle = P.teal; ctx.beginPath(); ctx.arc(gyPlot.toX(p.py), gyPlot.toY(cur.z), 5, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rMap.x, rMap.y, rMap.w, rMap.h, 12); ctx.stroke();
    roundRect(ctx, rSx.x, rSx.y, rSx.w, rSx.h, 12); ctx.stroke();
    roundRect(ctx, rSy.x, rSy.y, rSy.w, rSy.h, 12); ctx.stroke();
    drawPill(ctx, rMap.x + 12, rMap.y + 20, 'SEARCH DRONE · Amber ∇f = steepest climb', P.amber, P);
    drawPill(ctx, rSx.x + 12, rSx.y + 20, `East slope ∂f/∂x = ${fmt(cur.gx, 2)}`, P.coral, P);
    drawPill(ctx, rSy.x + 12, rSy.y + 20, `North slope ∂f/∂y = ${fmt(cur.gy, 2)}`, P.teal, P);

    state.computed = { gx: fmt(cur.gx, 2), gy: fmt(cur.gy, 2), gmag: fmt(Math.hypot(cur.gx, cur.gy), 2) };
  }

  // 12. GAUSSIAN: CNC FACTORY BEARING LASER QC LINE <-> BELL CURVE & HISTOGRAM
  function drawGaussian(ctx, P) {
    const p = state.params;
    const x1 = Math.min(p.x1, p.x2), x2 = Math.max(p.x1, p.x2);
    const rQC = { x: 24, y: 18, w: W - 48, h: 108 };
    const rCurve = { x: 24, y: 142, w: W - 48, h: 310 };

    // Top: CNC Conveyor & Laser Quality Caliper
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rQC.x, rQC.y, rQC.w, rQC.h, 12); ctx.fill();
    const beltY = rQC.y + 76;
    ctx.fillStyle = P.gridBold; roundRect(ctx, rQC.x + 24, beltY, 440, 14, 7); ctx.fill();
    // Laser Scanner arch
    const scanX = rQC.x + 244;
    ctx.fillStyle = P.axis; ctx.fillRect(scanX - 18, rQC.y + 18, 36, 16);
    ctx.strokeStyle = P.coral; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(scanX, rQC.y + 34); ctx.lineTo(scanX, beltY); ctx.stroke(); ctx.setLineDash([]);
    // Animated rolling steel bearings on conveyor
    for (let k = 0; k < 5; k++) {
      const bx = rQC.x + 48 + ((k * 86 + state.anim.t * 44) % 390);
      const passed = (k % 5 !== 2);
      ctx.fillStyle = bx > scanX ? (passed ? P.emerald : P.coral) : P.subtle;
      ctx.beginPath(); ctx.arc(bx, beltY - 12, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.bg; ctx.beginPath(); ctx.arc(bx, beltY - 12, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Batch Stats on right side of QC strip
    let nPass = 0, nFail = 0;
    state.anim.samples.forEach(sv => { if (sv >= x1 && sv <= x2) nPass++; else nFail++; });
    const cdf = (x) => 0.5 * (1 + erf((x - p.mu) / (p.sigma * Math.SQRT2)));
    const yieldPct = (cdf(x2) - cdf(x1)) * 100;

    ctx.font = '600 13px "Geist Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = P.emerald; ctx.fillText(`PREDICTED PASS YIELD: ${fmt(yieldPct, 1)}%`, rQC.x + 492, rQC.y + 42);
    ctx.fillStyle = P.coral;   ctx.fillText(`PREDICTED SCRAP RATE: ${fmt(100 - yieldPct, 1)}%`, rQC.x + 492, rQC.y + 64);
    ctx.fillStyle = P.ink; ctx.font = '600 11px "Geist Mono", monospace';
    ctx.fillText(state.anim.samples.length ? `TESTED BATCH: ${nPass} PASS · ${nFail} SCRAP (${state.anim.samples.length} total)` : 'Click "Run +50 bearings" to test real factory batch!', rQC.x + 492, rQC.y + 88);
    drawPill(ctx, rQC.x + 12, rQC.y + 20, 'CNC LASER QUALITY GATE (Target = 10.00 mm)', P.ink, P);

    // Bottom: Bell Curve + Color-coded Pass/Scrap Histogram
    const g = drawGrid(ctx, rCurve, -4.2, 4.2, -0.08, 1.15, P, 1);
    const y0 = g.toY(0);
    activeMap = { rCurve, xMin: -4.2, xMax: 4.2, y0 };
    const pdf = (x) => (1 / (p.sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - p.mu) / p.sigma) ** 2);

    ctx.save(); ctx.beginPath(); ctx.rect(rCurve.x, rCurve.y, rCurve.w, rCurve.h); ctx.clip();
    // Coral Reject Tails
    const shadeRange = (lo, hi, col, a) => {
      ctx.fillStyle = hexA(col, a); ctx.beginPath(); ctx.moveTo(g.toX(lo), y0);
      for (let i = 0; i <= 80; i++) { const vx = lo + (i / 80) * (hi - lo); ctx.lineTo(g.toX(vx), g.toY(pdf(vx))); }
      ctx.lineTo(g.toX(hi), y0); ctx.closePath(); ctx.fill();
    };
    shadeRange(-4.2, x1, P.coral, 0.24);
    shadeRange(x2, 4.2, P.coral, 0.24);
    shadeRange(x1, x2, P.teal, alphaFor('prob') * 0.34);

    // Histogram of actual dropped bearings
    if (state.anim.samples.length) {
      const bins = 36, bw = 8.4 / bins, counts = new Array(bins).fill(0);
      state.anim.samples.forEach(sv => { const bi = Math.floor((sv + 4.2) / bw); if (bi >= 0 && bi < bins) counts[bi]++; });
      for (let i = 0; i < bins; i++) {
        const mid = -4.2 + (i + 0.5) * bw, dens = counts[i] / (state.anim.samples.length * bw);
        const bx = g.toX(-4.2 + i * bw), bpx = g.toX(-4.2 + (i + 1) * bw) - bx, by = g.toY(dens);
        ctx.fillStyle = hexA((mid >= x1 && mid <= x2) ? P.emerald : P.coral, 0.42);
        ctx.fillRect(bx, by, bpx - 1, y0 - by);
      }
    }

    ctx.globalAlpha = alphaFor('mu'); ctx.strokeStyle = P.blue; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(g.toX(p.mu), rCurve.y); ctx.lineTo(g.toX(p.mu), y0); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.strokeStyle = P.ink; ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) { const vx = -4.2 + (i / 240) * 8.4; if (i === 0) ctx.moveTo(g.toX(vx), g.toY(pdf(vx))); else ctx.lineTo(g.toX(vx), g.toY(pdf(vx))); }
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rQC.x, rQC.y, rQC.w, rQC.h, 12); ctx.stroke();
    roundRect(ctx, rCurve.x, rCurve.y, rCurve.w, rCurve.h, 12); ctx.stroke();

    drawHandle(ctx, 'gau_x1', g.toX(x1), y0, P.teal, `LSL ${fmt(x1, 1)}`, P, 8, true);
    drawHandle(ctx, 'gau_x2', g.toX(x2), y0, P.teal, `USL ${fmt(x2, 1)}`, P, 8, true);
    drawPill(ctx, rCurve.x + 12, rCurve.y + 20, 'Green = PASS bearings · Coral tails = SCRAP rejects', P.teal, P);

    state.computed = { prob: `${fmt(yieldPct, 1)}%` };
  }

  const DRAWERS = {
    deriv: drawDeriv, integral: drawIntegral, taylor: drawTaylor,
    matrix: drawMatrix, eigen: drawEigen, dot: drawDot,
    euler: drawEuler, fourier: drawFourier, laplace: drawLaplace,
    ode: drawOde, gradient: drawGradient, gaussian: drawGaussian
  };

  /* ---------- UI Rendering + 3-Step Guided Story Director ---------- */
  function renderCategories() {
    const el = document.getElementById('mathCatBar');
    if (!el) return;
    el.innerHTML = CATEGORIES.map(c =>
      `<button type="button" class="cat-pill caption-3 ${state.cat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>`
    ).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      state.cat = b.dataset.cat; renderCategories(); renderSidebar();
    }));
  }

  function renderSidebar() {
    const el = document.getElementById('mathLabList');
    if (!el) return;
    const items = LABS.filter(l => state.cat === 'all' || l.cat === state.cat);
    el.innerHTML = items.map(l => `
      <button type="button" class="lab-nav-btn ${l.id === state.labId ? 'active' : ''}" data-lab="${l.id}">
        <span class="lab-num caption-3">${l.num}</span>
        <span>
          <strong class="title-4">${l.title}</strong>
          <small class="caption-5">${l.realApp}</small>
        </span>
      </button>`).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => selectLab(b.dataset.lab)));
  }

  function renderStories() {
    const lab = getLab();
    const bar = document.getElementById('storyTabs');
    const txt = document.getElementById('storyNarration');
    if (!bar || !txt || !lab.stories) return;
    bar.innerHTML = lab.stories.map((st, idx) =>
      `<button type="button" class="story-btn button-sm ${state.storyIdx === idx ? 'active' : ''}" data-sidx="${idx}">${st.label}</button>`
    ).join('');
    bar.querySelectorAll('button').forEach(b => b.addEventListener('click', () => selectStory(parseInt(b.dataset.sidx, 10))));
    const cur = lab.stories[state.storyIdx] || lab.stories[0];
    txt.textContent = cur ? cur.text : '';
  }

  function selectStory(idx) {
    const lab = getLab();
    if (!lab.stories || !lab.stories[idx]) return;
    state.storyIdx = idx;
    const cfg = lab.stories[idx].set || {};
    Object.keys(cfg).forEach(k => {
      if (k === 'fnIdx') state.anim.intFnIdx = cfg[k];
      else state.params[k] = cfg[k];
    });
    if (lab.id === 'matrix') { state.anim.morph = 0; state.anim.morphing = true; }
    if (lab.id === 'ode') state.anim.odeT = 0;
    if (lab.id === 'laplace') state.anim.lapT = 0;
    if (lab.id === 'taylor') { state.anim.pendA = { th: 1.28, w: 0 }; state.anim.pendB = { th: 1.28, w: 0 }; }
    if (lab.id === 'gradient') state.anim.gradTrail = [];
    renderStories();
    renderControls();
    syncControlValues();
  }

  function setHighlight(hl, tip) {
    state.highlight = hl;
    document.querySelectorAll('.f-tok').forEach(el => {
      el.classList.toggle('is-hi', hl && el.dataset.hl === hl);
      el.classList.toggle('is-dim', hl && el.dataset.hl && el.dataset.hl !== hl);
    });
    const tipEl = document.getElementById('formulaTip');
    if (tipEl) tipEl.textContent = tip || 'Hover any colored symbol to highlight what it controls in the scene. Drag underlined numbers left or right to scrub live.';
  }

  function renderFormulaBar() {
    const lab = getLab();
    const box = document.getElementById('mathFormulaBar');
    if (!box) return;
    box.innerHTML = lab.formula.map(tok => {
      if (tok.k === 'op') return `<span class="f-op">${tok.t}</span>`;
      const tipAttr = (tok.tip || '').replace(/"/g, '&quot;');
      if (tok.k === 'sym') return `<span class="f-tok f-col-${tok.col}" tabindex="0" data-hl="${tok.hl}" data-tip="${tipAttr}">${tok.t}</span>`;
      if (tok.k === 'scrub') {
        const val = fmtParam(tok.key, state.params[tok.key]);
        return `<span class="f-tok f-scrub f-col-${tok.col}" tabindex="0" data-hl="${tok.hl}" data-key="${tok.key}" data-tip="${tipAttr}" data-val-key="${tok.key}">${tok.prefix}${val}${tok.suffix}</span>`;
      }
      return `<span class="f-tok f-col-${tok.col}" tabindex="0" data-hl="${tok.hl}" data-tip="${tipAttr}" data-computed="${tok.key}">0.00</span>`;
    }).join(' ');

    box.querySelectorAll('.f-tok').forEach(el => {
      el.addEventListener('mouseenter', () => setHighlight(el.dataset.hl, el.dataset.tip));
      el.addEventListener('mouseleave', () => setHighlight(null, null));
      el.addEventListener('focus', () => setHighlight(el.dataset.hl, el.dataset.tip));
      el.addEventListener('blur', () => setHighlight(null, null));
    });

    box.querySelectorAll('.f-scrub').forEach(el => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); el.setPointerCapture(e.pointerId);
        const key = el.dataset.key, spec = (lab.params || []).find(p => p.key === key);
        if (!spec) return;
        const startX = e.clientX, startVal = state.params[key], span = spec.max - spec.min;
        setHighlight(el.dataset.hl, el.dataset.tip);
        const onMove = (ev) => {
          const raw = clamp(startVal + ((ev.clientX - startX) / 180) * span, spec.min, spec.max);
          state.params[key] = Math.round(raw / spec.step) * spec.step;
          if (state.labId === 'euler' && key === 'theta') state.params.playing = false;
          syncControlValues();
        };
        const onUp = () => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp); };
        el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp);
      });
    });
    setHighlight(null, null);
  }

  function renderControls() {
    const lab = getLab();
    const box = document.getElementById('mathControls');
    if (!box) return;
    let html = '';
    if (lab.modes) {
      html += `<div class="ctrl-modes"><span class="caption-3" style="color:var(--subtle);text-transform:uppercase;">${lab.modes.label}</span><div class="ctrl-mode-row">` +
        lab.modes.items.map(it => `<button type="button" class="mode-chip caption-3 ${state.params[lab.modes.key] === it.v ? 'active' : ''}" data-mkey="${lab.modes.key}" data-mval="${it.v}">${it.l}</button>`).join('') +
        `</div></div>`;
    }
    html += `<div class="ctrl-sliders">` + (lab.params || []).map(sp => `
      <label class="slider-item">
        <span class="slider-top"><span class="body-5">${sp.label}</span><code class="caption-3 f-col-${sp.col}" data-val-key="${sp.key}">${fmtParam(sp.key, state.params[sp.key])}</code></span>
        <input type="range" min="${sp.min}" max="${sp.max}" step="${sp.step}" value="${state.params[sp.key]}" data-slider-key="${sp.key}">
      </label>`).join('') + `</div>`;
    if (lab.actions && lab.actions.length) {
      html += `<div class="ctrl-actions">` + lab.actions.map(a => `<button type="button" class="act-btn button-sm" data-act="${a.id}">${a.label}</button>`).join('') + `</div>`;
    }
    box.innerHTML = html;

    box.querySelectorAll('[data-slider-key]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.sliderKey;
        state.params[k] = parseFloat(inp.value);
        if (state.labId === 'euler' && k === 'theta') state.params.playing = false;
        if (state.labId === 'taylor' && k === 'n') { state.anim.pendA = { th: 1.28, w: 0 }; state.anim.pendB = { th: 1.28, w: 0 }; }
        syncControlValues();
      });
    });
    box.querySelectorAll('[data-mkey]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.params[btn.dataset.mkey] = btn.dataset.mval;
        if (state.labId === 'gradient') state.anim.gradTrail = [];
        renderControls();
      });
    });
    box.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => runAction(btn.dataset.act)));
  }

  function syncControlValues() {
    Object.keys(state.params).forEach(k => {
      const txt = fmtParam(k, state.params[k]);
      document.querySelectorAll(`[data-val-key="${k}"]`).forEach(el => { el.textContent = txt; });
      const sl = document.querySelector(`[data-slider-key="${k}"]`);
      if (sl && Math.abs(parseFloat(sl.value) - state.params[k]) > 1e-6) sl.value = state.params[k];
    });
  }

  function syncComputed() {
    Object.keys(state.computed).forEach(k => {
      const v = state.computed[k];
      document.querySelectorAll(`[data-computed="${k}"]`).forEach(el => { if (el.textContent !== v) el.textContent = v; });
    });
  }

  function runAction(id) {
    const lab = getLab(), p = state.params;
    if (id === 'reset') { selectLab(lab.id); return; }
    if (id === 'shrinkH') { state.anim.shrinkH = true; return; }
    if (id === 'cycleFn') { state.anim.intFnIdx = (state.anim.intFnIdx + 1) % INT_FNS.length; return; }
    if (id === 'refineN') { p.n = 2; state.anim.refineN = true; syncControlValues(); return; }
    if (id === 'buildTaylor') { p.n = 0; state.anim.buildTaylor = true; state.anim.taylorTimer = 0; state.anim.pendA = { th: 1.28, w: 0 }; state.anim.pendB = { th: 1.28, w: 0 }; syncControlValues(); return; }
    if (id === 'presetRot') { p.a = 0.71; p.b = -0.71; p.c = 0.71; p.d = 0.71; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'presetShear') { p.a = 1.0; p.b = 1.1; p.c = 0.0; p.d = 1.0; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'presetFlip') { p.a = -1.0; p.b = 0.2; p.c = 0.1; p.d = 1.0; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'presetZero') { p.a = 1.4; p.b = 0.7; p.c = 0.8; p.d = 0.4; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'morphMatrix') { state.anim.morph = 0; state.anim.morphing = true; return; }
    if (id === 'eigSoft') { p.k1 = 5; p.k2 = 18; p.mode = 'm1'; renderControls(); syncControlValues(); return; }
    if (id === 'eigStiff') { p.k1 = 22; p.k2 = 16; p.mode = 'm2'; renderControls(); syncControlValues(); return; }
    if (id === 'dotPerp') { p.deg = 90; syncControlValues(); return; }
    if (id === 'dotOpp') { p.deg = 180; syncControlValues(); return; }
    if (id === 'togglePlay') { p.playing = !p.playing; return; }
    if (id === 'eulerPi') { p.playing = false; p.r = 1.0; p.theta = Math.PI; syncControlValues(); return; }
    if (id === 'lapStable') { p.sigma = -0.8; p.omega = 4.2; state.anim.lapT = 0; syncControlValues(); return; }
    if (id === 'lapCrit') { p.sigma = -1.0; p.omega = 0.0; state.anim.lapT = 0; syncControlValues(); return; }
    if (id === 'lapMargin') { p.sigma = 0.0; p.omega = 5.0; state.anim.lapT = 0; syncControlValues(); return; }
    if (id === 'lapUnstable') { p.sigma = 0.45; p.omega = 5.0; state.anim.lapT = 0; syncControlValues(); return; }
    if (id === 'pluck') { state.anim.odeT = 0; return; }
    if (id === 'odeCrit') { p.c = parseFloat((2 * Math.sqrt(p.m * p.k)).toFixed(1)); state.anim.odeT = 0; syncControlValues(); return; }
    if (id === 'odeZero') { p.c = 0; state.anim.odeT = 0; syncControlValues(); return; }
    if (id === 'rollUp') { p.rollDir = 1; return; }
    if (id === 'rollDown') { p.rollDir = -1; return; }
    if (id === 'rollStop') { p.rollDir = 0; return; }
    if (id === 'dropSamples') {
      for (let i = 0; i < 50; i++) {
        const z = Math.sqrt(-2 * Math.log(Math.max(1e-6, Math.random()))) * Math.cos(2 * Math.PI * Math.random());
        state.anim.samples.push(p.mu + z * p.sigma);
      }
      if (state.anim.samples.length > 2000) state.anim.samples = state.anim.samples.slice(-2000);
      return;
    }
    if (id === 'clearSamples') { state.anim.samples = []; return; }
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- 4-Beat Invention Journey ("Before -> Spark -> Process -> Today") ---------- */
  function renderOrigin() {
    const lab = getLab();
    const tabsEl = document.getElementById('originTabs');
    const bodyEl = document.getElementById('originBody');
    const allBtn = document.getElementById('btnOriginAll');
    if (!tabsEl || !bodyEl || !lab.origin) return;

    if (allBtn) {
      allBtn.textContent = state.originShowAll ? 'Step by step' : 'Read all 4';
      allBtn.setAttribute('aria-pressed', state.originShowAll ? 'true' : 'false');
    }

    tabsEl.style.display = state.originShowAll ? 'none' : 'flex';
    tabsEl.innerHTML = ORIGIN_BEATS.map(b => `
      <button type="button" role="tab" aria-selected="${state.originBeat === b.key ? 'true' : 'false'}" class="origin-tab button-sm ${state.originBeat === b.key ? 'active' : ''}" data-obeat="${b.key}">
        <span class="caption-3 origin-tab-num">${b.num}</span>
        <span>${b.short}</span>
      </button>`).join('');
    tabsEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => selectOrigin(btn.dataset.obeat));
    });

    if (state.originShowAll) {
      bodyEl.innerHTML = `<div class="origin-all-grid">` + ORIGIN_BEATS.map(b => `
        <div class="origin-all-item">
          <span class="caption-3 origin-beat-kicker" style="color:${b.col};">${b.heading}</span>
          <p class="body-5">${escHtml(lab.origin[b.key] || '')}</p>
        </div>`).join('') + `</div>`;
      return;
    }

    const idx = Math.max(0, ORIGIN_BEATS.findIndex(b => b.key === state.originBeat));
    const beat = ORIGIN_BEATS[idx];
    const nextBeat = ORIGIN_BEATS[idx + 1];
    bodyEl.innerHTML = `
      <div class="origin-single">
        <div class="origin-single-top">
          <span class="caption-3 origin-beat-kicker" style="color:${beat.col};">${beat.heading}</span>
          <span class="caption-4" style="color:var(--subtle);">Beat ${idx + 1} of 4</span>
        </div>
        <p class="body-3 origin-text">${escHtml(lab.origin[beat.key] || '')}</p>
        <div class="origin-foot">
          ${idx > 0
            ? `<button type="button" class="origin-step-btn button-xsm" data-onav="${ORIGIN_BEATS[idx - 1].key}">&larr; ${ORIGIN_BEATS[idx - 1].short}</button>`
            : `<span class="caption-5" style="color:var(--subtle);">Step through how mathematicians discovered this idea</span>`}
          ${nextBeat
            ? `<button type="button" class="origin-next-btn button-xsm" data-onav="${nextBeat.key}">Next: ${nextBeat.short} &rarr;</button>`
            : `<button type="button" class="origin-next-btn button-xsm" data-oact="toThink">Test your intuition below &darr;</button>`}
        </div>
      </div>`;

    bodyEl.querySelectorAll('[data-onav]').forEach(btn => {
      btn.addEventListener('click', () => selectOrigin(btn.dataset.onav));
    });
    const toThinkBtn = bodyEl.querySelector('[data-oact="toThink"]');
    if (toThinkBtn) {
      toThinkBtn.addEventListener('click', () => {
        const el = document.getElementById('thinkCard');
        if (el) el.scrollIntoView({ behavior: state.reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    }
  }

  function selectOrigin(beatKey) {
    if (!ORIGIN_BEATS.some(b => b.key === beatKey)) return;
    state.originBeat = beatKey;
    state.originShowAll = false;
    renderOrigin();
  }

  function toggleOriginAll() {
    state.originShowAll = !state.originShowAll;
    renderOrigin();
  }

  /* ---------- Interactive "Pause & Think" Socratic Checkpoint ---------- */
  function renderThink() {
    const lab = getLab();
    const card = document.getElementById('thinkCard');
    const qEl = document.getElementById('thinkQuestion');
    const hintBtn = document.getElementById('btnThinkHint');
    const hintBox = document.getElementById('thinkHintBox');
    const hintTxt = document.getElementById('thinkHintText');
    const optsEl = document.getElementById('thinkOptions');
    const fbEl = document.getElementById('thinkFeedback');
    const deepEl = document.getElementById('thinkDeeper');
    if (!card || !qEl || !optsEl || !lab.think) return;

    const tk = lab.think;
    qEl.textContent = tk.question;

    if (hintBtn) {
      hintBtn.textContent = state.thinkHintOpen ? 'Hide hint' : 'Need a hint?';
      hintBtn.setAttribute('aria-expanded', state.thinkHintOpen ? 'true' : 'false');
    }
    if (hintBox && hintTxt) {
      hintBox.hidden = !state.thinkHintOpen;
      hintTxt.textContent = tk.hint;
    }

    const letters = ['A', 'B', 'C', 'D'];
    optsEl.innerHTML = tk.options.map((opt, idx) => {
      const picked = state.thinkPicked === idx;
      const cls = picked ? (opt.ok ? 'is-correct' : 'is-nudge') : '';
      const badge = picked ? (opt.ok ? '<span class="think-status caption-3">Spot on</span>' : '<span class="think-status caption-3">Test on canvas</span>') : '';
      return `
        <button type="button" class="think-opt ${cls}" data-tidx="${idx}" aria-pressed="${picked ? 'true' : 'false'}">
          <span class="think-letter caption-3">${letters[idx] || idx + 1}</span>
          <span class="think-opt-label body-5">${escHtml(opt.label)}</span>
          ${badge}
        </button>`;
    }).join('');

    optsEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => pickThink(parseInt(btn.dataset.tidx, 10)));
    });

    if (fbEl) {
      if (state.thinkPicked === null || !tk.options[state.thinkPicked]) {
        fbEl.hidden = true;
        fbEl.className = 'think-feedback';
        fbEl.innerHTML = '';
      } else {
        const chosen = tk.options[state.thinkPicked];
        fbEl.hidden = false;
        fbEl.className = `think-feedback ${chosen.ok ? 'is-correct' : 'is-nudge'}`;
        fbEl.innerHTML = `
          <span class="caption-3 think-fb-kicker">${chosen.ok ? 'Reasoning verified' : 'Pause and test your prediction'}</span>
          <p class="body-5">${escHtml(chosen.explain)}</p>`;
      }
    }

    if (deepEl) {
      const solved = state.thinkPicked !== null && tk.options[state.thinkPicked] && tk.options[state.thinkPicked].ok;
      deepEl.hidden = !solved;
      if (solved) {
        const cleanDeep = String(tk.deeper || '').replace(/^Think deeper:\s*/i, '');
        deepEl.innerHTML = `
          <span class="caption-3 think-deeper-kicker">Think even deeper</span>
          <p class="body-5">${escHtml(cleanDeep)}</p>`;
      } else {
        deepEl.innerHTML = '';
      }
    }
  }

  function pickThink(idx) {
    const lab = getLab();
    if (!lab.think || !lab.think.options[idx]) return;
    state.thinkPicked = idx;
    renderThink();
  }

  function toggleThinkHint() {
    state.thinkHintOpen = !state.thinkHintOpen;
    renderThink();
  }

  function renderViews() {
    const lab = getLab();
    const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    setT('labNumTag', `Module ${lab.num} of 12 · ${lab.realApp}`);
    setT('labTitle', lab.title);
    setT('labSubtitle', lab.subtitle);
    setT('labDragHint', lab.dragHint);
    setT('viewSays', lab.views.says);
    setT('viewSees', lab.views.sees);
    setT('viewBridge', lab.views.bridge);
    setT('viewChallenge', lab.challenge);
    renderOrigin();
    renderThink();
  }

  function selectLab(id) {
    const lab = LABS.find(l => l.id === id);
    if (!lab) return;
    state.labId = id;
    state.storyIdx = 0;
    state.originBeat = 'before';
    state.originShowAll = false;
    state.thinkPicked = null;
    state.thinkHintOpen = false;
    state.params = { ...lab.defaults };
    state.highlight = null; state.dragHandle = null;
    state.anim.morph = 1; state.anim.morphing = false;
    state.anim.shrinkH = false; state.anim.refineN = false; state.anim.buildTaylor = false;
    state.anim.odeT = 0; state.anim.lapT = 0; state.anim.gradTrail = []; state.anim.samples = [];
    state.anim.pendA = { th: 1.28, w: 0 }; state.anim.pendB = { th: 1.28, w: 0 };
    renderSidebar();
    renderViews();
    renderStories();
    renderFormulaBar();
    renderControls();
  }

  /* ---------- Canvas Direct Pointer Dragging ---------- */
  function bindCanvas(canvas) {
    const toLogical = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    canvas.addEventListener('pointerdown', (e) => {
      const [lx, ly] = toLogical(e);
      let best = null, bestD = 999;
      for (const h of state.handles) {
        const d = Math.hypot(lx - h.x, ly - h.y);
        if (d <= h.r && d < bestD) { best = h; bestD = d; }
      }
      if (best) { state.dragHandle = best.id; canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
    });

    canvas.addEventListener('pointermove', (e) => {
      const [lx, ly] = toLogical(e);
      if (!state.dragHandle) {
        canvas.style.cursor = state.handles.some(h => Math.hypot(lx - h.x, ly - h.y) <= h.r) ? 'grab' : 'default';
        return;
      }
      canvas.style.cursor = 'grabbing';
      const p = state.params, m = activeMap, dh = state.dragHandle;

      if (dh === 'deriv_x') p.x = clamp(m.xMin + ((lx - m.rPlot.x) / m.rPlot.w) * (m.xMax - m.xMin), 0.2, 3.6);
      else if (dh === 'deriv_xh') {
        const t2 = clamp(m.xMin + ((lx - m.rPlot.x) / m.rPlot.w) * (m.xMax - m.xMin), p.x + 0.02, 4.4);
        p.h = clamp(t2 - p.x, 0.02, 1.6);
      } else if (dh === 'int_a') p.a = clamp(m.xMin + ((lx - m.rPlot.x) / m.rPlot.w) * (m.xMax - m.xMin), 0.0, 4.6);
      else if (dh === 'int_b') p.b = clamp(m.xMin + ((lx - m.rPlot.x) / m.rPlot.w) * (m.xMax - m.xMin), 0.4, 5.0);
      else if (dh === 'tay_a') p.a = clamp(m.xMin + ((lx - m.rPlot.x) / m.rPlot.w) * (m.xMax - m.xMin), -2.0, 2.0);
      else if (dh === 'mat_i') { p.a = clamp((lx - m.cx) / m.sc, -2.2, 2.2); p.c = clamp((m.cy - ly) / m.sc, -2.2, 2.2); state.anim.morph = 1; state.anim.morphing = false; }
      else if (dh === 'mat_j') { p.b = clamp((lx - m.cx) / m.sc, -2.2, 2.2); p.d = clamp((m.cy - ly) / m.sc, -2.2, 2.2); state.anim.morph = 1; state.anim.morphing = false; }
      else if (dh === 'eig_u') { p.mode = 'custom'; p.ux = (lx - m.cx) / m.sc; p.uy = (m.cy - ly) / m.sc; renderControls(); }
      else if (dh === 'dot_f') {
        const dx = (lx - m.hx) / m.sc, dy = (m.hy - ly) / m.sc;
        p.fMag = clamp(Math.hypot(dx, dy), 0.5, 4.0);
        let deg = Math.atan2(Math.max(0, dy), dx) * 180 / Math.PI;
        p.deg = clamp(Math.round(deg), 0, 180);
      } else if (dh === 'eul_pt') {
        p.playing = false;
        let ang = Math.atan2(m.cy - ly, lx - m.cx); if (ang < 0) ang += Math.PI * 2;
        p.theta = ang; p.r = clamp(Math.hypot(lx - m.cx, m.cy - ly) / m.sc, 0.4, 1.4);
      } else if (dh === 'lap_pole') {
        p.sigma = clamp(m.xMin + ((lx - m.rS.x) / m.rS.w) * (m.xMax - m.xMin), -2.0, 1.0);
        p.omega = clamp(Math.abs(m.yMax - ((ly - m.rS.y) / m.rS.h) * (m.yMax - m.yMin)), 0, 10.0);
      } else if (dh === 'grad_pt') {
        p.rollDir = 0; state.anim.gradTrail = [];
        p.px = clamp(-2.5 + ((lx - m.rMap.x) / m.rMap.w) * 5.0, -2.2, 2.2);
        p.py = clamp(2.5 - ((ly - m.rMap.y) / m.rMap.h) * 5.0, -2.2, 2.2);
      } else if (dh === 'gau_x1') p.x1 = clamp(m.xMin + ((lx - m.rCurve.x) / m.rCurve.w) * (m.xMax - m.xMin), -3.5, 2.5);
      else if (dh === 'gau_x2') p.x2 = clamp(m.xMin + ((lx - m.rCurve.x) / m.rCurve.w) * (m.xMax - m.xMin), -2.5, 3.5);

      syncControlValues();
    });

    const endDrag = () => { state.dragHandle = null; canvas.style.cursor = 'default'; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  function init() {
    const canvas = document.getElementById('mathCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bindCanvas(canvas);
    document.getElementById('btnOriginAll')?.addEventListener('click', toggleOriginAll);
    document.getElementById('btnThinkHint')?.addEventListener('click', toggleThinkHint);
    renderCategories();
    selectLab('eigen');
    selectStory(1); // Launch directly on "Mode 1 (Eigenvector v1 — In Phase)" on the 2-story building!

    function frame() {
      if (!document.hidden) {
        if (!state.reduceMotion) state.anim.t += 0.032;
        const P = pal();
        state.handles = [];
        ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
        const fn = DRAWERS[state.labId];
        if (fn) fn(ctx, P);
        syncComputed();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  return { init, selectLab, selectStory, selectOrigin, toggleOriginAll, pickThink, toggleThinkHint, count: LABS.length };
})();
