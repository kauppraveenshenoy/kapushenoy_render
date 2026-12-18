/* ============================================================================
 * kapushenoy.com/math — Living Math Engine (12 Two-Way Interactive Canvas Labs)
 *  - High-DPI responsive Canvas 2D (880x470 logical coordinate frame)
 *  - Two-way direct pointer dragging on canvas handles + inline formula scrubbing
 *  - Hover/focus symbol highlighting linking formula terms <-> geometry
 *  - Offscreen cached contour heatmap for 60 FPS gradient topography
 *  - Seamless Day Mode (#FFFFFF) & B4 Obsidian Night Mode (#181818) adaptation
 * ============================================================================ */

window.MathStudio = (function () {
  'use strict';

  const { CATEGORIES, LABS } = window.MathLabsData;
  const W = 880, H = 470;

  const state = {
    cat: 'all',
    labId: 'matrix', // Start on the iconic 3Blue1Brown Matrix Determinant & Grid demo!
    params: {},
    highlight: null,
    dragHandle: null,
    handles: [],      // populated each frame: [{ id, x, y, r }]
    anim: {
      t: 0,
      morph: 1,       // matrix morph 0..1
      morphing: false,
      shrinkH: false,
      refineN: false,
      buildTaylor: false,
      taylorTimer: 0,
      odeT: 0,
      odeTrail: [],
      fourierWave: [],
      eulerWave: [],
      gradTrail: [],
      samples: [],
      intFnIdx: 0
    },
    gradCache: { key: '', canvas: null },
    computed: {},
    reduceMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  };

  /* ---------- Accessible Theme-Aware Palette (Day & B4 Obsidian Night) ---------- */
  function pal() {
    const dark = document.documentElement.dataset.theme === 'dark';
    return dark ? {
      dark: true,
      bg: '#181818',
      bgAlt: '#1F1F1F',
      grid: '#272727',
      gridBold: '#313131',
      axis: '#71717A',
      ink: '#F5F5F5',
      muted: '#A1A1AA',
      subtle: '#71717A',
      blue: '#60A5FA',
      teal: '#2DD4BF',
      amber: '#FBBF24',
      coral: '#FB7185',
      violet: '#A78BFA',
      emerald: '#34D399',
      chipBg: '#272727',
      chipBorder: '#313131'
    } : {
      dark: false,
      bg: '#FFFFFF',
      bgAlt: '#F4F4F5',
      grid: '#F0F0F2',
      gridBold: '#E4E4E7',
      axis: '#71717A',
      ink: '#0A0A0A',
      muted: '#52525B',
      subtle: '#71717A',
      blue: '#1D4ED8',
      teal: '#0D9488',
      amber: '#D97706',
      coral: '#E11D48',
      violet: '#7C3AED',
      emerald: '#059669',
      chipBg: '#F4F4F5',
      chipBorder: '#E4E4E7'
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
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color || P.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + pw / 2, y + 0.5);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw = 2.6, head = 10) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const ux = dx / len, uy = dy / len;
    const hs = Math.min(head, len * 0.45);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hs * 0.7, y2 - uy * hs * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hs - uy * hs * 0.52, y2 - uy * hs + ux * hs * 0.52);
    ctx.lineTo(x2 - ux * hs + uy * hs * 0.52, y2 - uy * hs - ux * hs * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHandle(ctx, id, x, y, color, label, P, r = 8, below = false) {
    state.handles.push({ id, x, y, r: r + 10 });
    const active = state.dragHandle === id;
    ctx.save();
    if (active) {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 3.5 : 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
    if (label) {
      ctx.font = '600 12px "Geist Mono", ui-monospace, monospace';
      const tw = ctx.measureText(label).width;
      const ly = below ? y + r + 14 : y - r - 12;
      ctx.fillStyle = P.dark ? 'rgba(24,24,24,0.88)' : 'rgba(255,255,255,0.92)';
      roundRect(ctx, x - tw / 2 - 5, ly - 8, tw + 10, 17, 5);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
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
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin / step) * step; gx <= xMax; gx += step) {
      const px = Math.round(toX(gx)) + 0.5;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke();
    }
    for (let gy = Math.ceil(yMin / step) * step; gy <= yMax; gy += step) {
      const py = Math.round(toY(gy)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
    }
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1.25;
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

  function hexA(hex, a) {
    const m = hex.replace('#', '');
    const r = parseInt(m.slice(0, 2), 16);
    const g = parseInt(m.slice(2, 4), 16);
    const b = parseInt(m.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  /* ---------- Math Helpers ---------- */
  function evalDerivFn(kind, x) {
    if (kind === 'sin') return { f: Math.sin(x * 1.3) * 1.6, df: 1.3 * 1.6 * Math.cos(x * 1.3) };
    if (kind === 'cubic') return { f: 0.25 * x * x * x - x, df: 0.75 * x * x - 1 };
    return { f: 0.45 * x * x - 0.6, df: 0.9 * x };
  }

  const INT_FNS = [
    { name: 'sin(x) + 1.2', f: (x) => Math.sin(x) + 1.2, F: (x) => -Math.cos(x) + 1.2 * x },
    { name: '0.35x² + 0.5', f: (x) => 0.35 * x * x + 0.5, F: (x) => (0.35 / 3) * x * x * x + 0.5 * x },
    { name: 'cos(1.1x) (signed)', f: (x) => Math.cos(1.1 * x) * 1.4, F: (x) => (1.4 / 1.1) * Math.sin(1.1 * x) }
  ];

  function fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  function taylorDeriv(fn, k, a) {
    if (fn === 'exp') return Math.exp(a) * 0.45;
    if (fn === 'cos') {
      const m = k % 4;
      if (m === 0) return Math.cos(a) * 1.4;
      if (m === 1) return -Math.sin(a) * 1.4;
      if (m === 2) return -Math.cos(a) * 1.4;
      return Math.sin(a) * 1.4;
    }
    const m = k % 4;
    if (m === 0) return Math.sin(a) * 1.4;
    if (m === 1) return Math.cos(a) * 1.4;
    if (m === 2) return -Math.sin(a) * 1.4;
    return -Math.cos(a) * 1.4;
  }

  function evalSurf(kind, x, y) {
    if (kind === 'bowl') {
      const z = 0.25 * (x * x + y * y) - 1.2;
      return { z, gx: 0.5 * x, gy: 0.5 * y };
    }
    if (kind === 'saddle') {
      const z = 0.35 * (x * x - y * y);
      return { z, gx: 0.7 * x, gy: -0.7 * y };
    }
    // Twin peaks + valley
    const e1 = Math.exp(-((x - 1.0) ** 2 + (y - 0.8) ** 2) * 0.9);
    const e2 = Math.exp(-((x + 1.0) ** 2 + (y + 0.7) ** 2) * 0.85);
    const e3 = Math.exp(-((x + 0.5) ** 2 + (y - 1.1) ** 2) * 1.2);
    const z = 1.6 * e1 + 1.25 * e2 - 1.1 * e3;
    const gx = 1.6 * e1 * (-1.8 * (x - 1.0)) + 1.25 * e2 * (-1.7 * (x + 1.0)) - 1.1 * e3 * (-2.4 * (x + 0.5));
    const gy = 1.6 * e1 * (-1.8 * (y - 0.8)) + 1.25 * e2 * (-1.7 * (y + 0.7)) - 1.1 * e3 * (-2.4 * (y - 1.1));
    return { z, gx, gy };
  }

  function erf(x) {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  }

  /* ============================================================================
   * 12 BESPOKE VISUALIZATIONS
   * ============================================================================ */

  let activeMap = {}; // screen <-> world projection for current drag handles

  // 01. DERIVATIVE
  function drawDeriv(ctx, P) {
    const p = state.params;
    if (state.anim.shrinkH) {
      p.h += (0.02 - p.h) * 0.08;
      if (Math.abs(p.h) < 0.025) { p.h = 0.02; state.anim.shrinkH = false; }
      syncControlValues();
    }
    const rTop = { x: 24, y: 20, w: W - 48, h: 278 };
    const rBot = { x: 24, y: 318, w: W - 48, h: 132 };
    const top = drawGrid(ctx, rTop, -3.5, 3.5, -2.4, 3.2, P, 1);
    const bot = drawGrid(ctx, rBot, -3.5, 3.5, -2.8, 2.8, P, 1);
    activeMap = { rTop, xMin: -3.5, xMax: 3.5 };

    // Top curve f(x)
    ctx.save();
    ctx.beginPath(); ctx.rect(rTop.x, rTop.y, rTop.w, rTop.h); ctx.clip();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const vx = -3.5 + (i / 240) * 7;
      const vy = evalDerivFn(p.fn, vx).f;
      if (i === 0) ctx.moveTo(top.toX(vx), top.toY(vy));
      else ctx.lineTo(top.toX(vx), top.toY(vy));
    }
    ctx.stroke();

    const hSafe = Math.abs(p.h) < 0.01 ? (p.h >= 0 ? 0.01 : -0.01) : p.h;
    const x1 = p.x, x2 = clamp(p.x + hSafe, -3.4, 3.4);
    const y1 = evalDerivFn(p.fn, x1).f;
    const y2 = evalDerivFn(p.fn, x2).f;
    const exactSlope = evalDerivFn(p.fn, x1).df;
    const dy = y2 - y1, dx = x2 - x1;
    const slope = Math.abs(dx) < 0.025 ? exactSlope : dy / dx;
    const isTan = Math.abs(dx) <= 0.08;

    // Secant / Tangent line
    ctx.globalAlpha = alphaFor('slope');
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = isHi('slope') ? 4 : 2.5;
    if (!isTan) ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(top.toX(x1 - 5), top.toY(y1 - slope * 5));
    ctx.lineTo(top.toX(x1 + 5), top.toY(y1 + slope * 5));
    ctx.stroke();
    ctx.setLineDash([]);

    // Run h & Rise dy triangle
    const px1 = top.toX(x1), py1 = top.toY(y1);
    const px2 = top.toX(x2), py2 = top.toY(y2);
    if (Math.abs(px2 - px1) > 4) {
      ctx.globalAlpha = alphaFor('h');
      ctx.strokeStyle = P.teal; ctx.lineWidth = isHi('h') ? 4.5 : 3;
      ctx.beginPath(); ctx.moveTo(px1, py1); ctx.lineTo(px2, py1); ctx.stroke();
      ctx.fillStyle = P.teal; ctx.font = '600 12px "Geist Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`h = ${fmt(dx, 2)}`, (px1 + px2) / 2, py1 + 18);

      ctx.globalAlpha = alphaFor('dy');
      ctx.strokeStyle = P.violet; ctx.lineWidth = isHi('dy') ? 4.5 : 3;
      ctx.beginPath(); ctx.moveTo(px2, py1); ctx.lineTo(px2, py2); ctx.stroke();
      ctx.fillStyle = P.violet; ctx.textAlign = dx >= 0 ? 'left' : 'right';
      ctx.fillText(`Δy = ${fmt(dy, 2)}`, px2 + (dx >= 0 ? 8 : -8), (py1 + py2) / 2 + 4);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Borders
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTop.x, rTop.y, rTop.w, rTop.h, 12); ctx.stroke();
    roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.stroke();

    // Handles
    drawHandle(ctx, 'deriv_x', px1, py1, P.blue, 'x', P, 8);
    if (!isTan) drawHandle(ctx, 'deriv_xh', px2, py2, P.teal, 'x+h', P, 7);

    // Lower synchronized derivative curve f'(x)
    ctx.save();
    ctx.beginPath(); ctx.rect(rBot.x, rBot.y, rBot.w, rBot.h); ctx.clip();
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.2; ctx.globalAlpha = alphaFor('slope');
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const vx = -3.5 + (i / 200) * 7;
      const vy = evalDerivFn(p.fn, vx).df;
      if (i === 0) ctx.moveTo(bot.toX(vx), bot.toY(vy));
      else ctx.lineTo(bot.toX(vx), bot.toY(vy));
    }
    ctx.stroke();
    // Exact derivative dot & live secant dot
    ctx.fillStyle = P.emerald;
    ctx.beginPath(); ctx.arc(bot.toX(x1), bot.toY(exactSlope), 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.amber;
    ctx.beginPath(); ctx.arc(bot.toX(x1), bot.toY(slope), 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawPill(ctx, rTop.x + 12, rTop.y + 20, 'Curve f(x)', P.ink, P);
    drawPill(ctx, rBot.x + 12, rBot.y + 20, `Derivative f′(x)  ·  exact = ${fmt(exactSlope, 2)}`, P.emerald, P);
    drawPill(ctx, rTop.x + rTop.w - 12, rTop.y + 20, isTan ? 'TANGENT LOCKED' : `Secant slope = ${fmt(slope, 2)}`, isTan ? P.emerald : P.amber, P, 'right');

    // Mini speedometer gauge top-right
    const gx = rTop.x + rTop.w - 64, gy = rTop.y + 92, gr = 42;
    ctx.save();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke();
    const ang = Math.PI * 1.5 + Math.atan(slope * 0.7) * 0.8;
    drawArrow(ctx, gx, gy, gx + Math.cos(ang) * (gr - 6), gy + Math.sin(ang) * (gr - 6), P.amber, 2.5, 7);
    ctx.fillStyle = P.muted; ctx.font = '600 10px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('RATE', gx, gy + 18);
    ctx.fillStyle = P.amber; ctx.fillText(fmt(slope, 2), gx, gy + 31);
    ctx.restore();

    state.computed = { dy: fmt(dy, 2), slope: fmt(slope, 2) };
  }

  // 02. INTEGRAL
  function drawIntegral(ctx, P) {
    const p = state.params;
    if (state.anim.refineN) {
      p.n = Math.min(80, Math.round(p.n + 2));
      if (p.n >= 80) state.anim.refineN = false;
      syncControlValues();
    }
    const fnObj = INT_FNS[state.anim.intFnIdx % INT_FNS.length];
    const rTop = { x: 24, y: 20, w: W - 48, h: 326 };
    const rBot = { x: 24, y: 364, w: W - 48, h: 86 };
    const g = drawGrid(ctx, rTop, -3.5, 3.5, -1.8, 3.0, P, 1);
    activeMap = { rTop, xMin: -3.5, xMax: 3.5, y0: g.toY(0) };

    const a = Math.min(p.a, p.b), b = Math.max(p.a, p.b);
    const N = Math.max(2, Math.round(p.n));
    const dx = (b - a) / N;
    let approx = 0;

    ctx.save();
    ctx.beginPath(); ctx.rect(rTop.x, rTop.y, rTop.w, rTop.h); ctx.clip();
    const yZero = g.toY(0);
    for (let i = 0; i < N; i++) {
      const xl = a + i * dx, xr = xl + dx;
      const col = (v) => v >= 0 ? P.blue : P.coral;
      if (p.rule === 'trap') {
        const yl = fnObj.f(xl), yr = fnObj.f(xr);
        approx += 0.5 * (yl + yr) * dx;
        ctx.fillStyle = hexA(col(yl + yr), alphaFor(['sum', 'fx', 'dx']) * 0.28);
        ctx.strokeStyle = hexA(col(yl + yr), alphaFor(['sum', 'fx', 'dx']) * 0.72);
        ctx.lineWidth = N > 50 ? 0.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(g.toX(xl), yZero); ctx.lineTo(g.toX(xl), g.toY(yl));
        ctx.lineTo(g.toX(xr), g.toY(yr)); ctx.lineTo(g.toX(xr), yZero);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        const xs = p.rule === 'left' ? xl : (p.rule === 'right' ? xr : (xl + xr) * 0.5);
        const yv = fnObj.f(xs);
        approx += yv * dx;
        const px = g.toX(xl), pw = g.toX(xr) - px, py = g.toY(yv);
        ctx.fillStyle = hexA(col(yv), alphaFor(['sum', 'fx', 'dx']) * 0.30);
        ctx.strokeStyle = hexA(col(yv), alphaFor(['sum', 'fx', 'dx']) * 0.75);
        ctx.lineWidth = N > 50 ? 0.5 : 1.15;
        ctx.fillRect(px, Math.min(py, yZero), pw, Math.abs(py - yZero));
        ctx.strokeRect(px, Math.min(py, yZero), pw, Math.abs(py - yZero));
      }
    }
    // Highlight sample slice #2 width bracket when dx hovered or N <= 18
    if (N <= 18 && b - a > 0.4) {
      const si = Math.min(1, N - 1);
      const sx1 = g.toX(a + si * dx), sx2 = g.toX(a + (si + 1) * dx);
      ctx.globalAlpha = alphaFor('dx');
      ctx.strokeStyle = P.teal; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx1, yZero + 12); ctx.lineTo(sx2, yZero + 12); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Curve
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const vx = -3.5 + (i / 240) * 7;
      const vy = fnObj.f(vx);
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(vy)); else ctx.lineTo(g.toX(vx), g.toY(vy));
    }
    ctx.stroke();

    // Bound lines
    ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
    ctx.strokeStyle = P.blue; ctx.beginPath(); ctx.moveTo(g.toX(a), rTop.y); ctx.lineTo(g.toX(a), rTop.y + rTop.h); ctx.stroke();
    ctx.strokeStyle = P.teal; ctx.beginPath(); ctx.moveTo(g.toX(b), rTop.y); ctx.lineTo(g.toX(b), rTop.y + rTop.h); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTop.x, rTop.y, rTop.w, rTop.h, 12); ctx.stroke();
    ctx.fillStyle = P.bgAlt;
    roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.fill(); ctx.stroke();

    drawHandle(ctx, 'int_a', g.toX(a), yZero, P.blue, `a=${fmt(a, 1)}`, P, 8);
    drawHandle(ctx, 'int_b', g.toX(b), yZero, P.teal, `b=${fmt(b, 1)}`, P, 8);

    const exact = fnObj.F(b) - fnObj.F(a);
    const errPct = Math.abs(exact) > 0.02 ? (Math.abs(approx - exact) / Math.abs(exact)) * 100 : Math.abs(approx - exact) * 100;

    // Lower comparison gauge
    const barX = rBot.x + 24, barW = rBot.w - 48, barY = rBot.y + 48;
    ctx.fillStyle = P.gridBold; roundRect(ctx, barX, barY, barW, 14, 7); ctx.fill();
    const frac = clamp(1 - errPct / 30, 0.05, 1);
    ctx.fillStyle = errPct < 1.5 ? P.emerald : P.amber;
    roundRect(ctx, barX, barY, barW * frac, 14, 7); ctx.fill();
    ctx.font = '600 12px "Geist Mono", monospace'; ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`ACCUMULATED SUM: ${fmt(approx, 3)}   vs   EXACT INTEGRAL: ${fmt(exact, 3)}`, barX, rBot.y + 28);
    ctx.textAlign = 'right'; ctx.fillStyle = errPct < 1.5 ? P.emerald : P.amber;
    ctx.fillText(`ERROR: ${fmt(errPct, 2)}%`, barX + barW, rBot.y + 28);

    drawPill(ctx, rTop.x + 12, rTop.y + 20, `f(x) = ${fnObj.name}`, P.ink, P);
    drawPill(ctx, rTop.x + rTop.w - 12, rTop.y + 20, `N = ${N} slices · Δx = ${fmt(dx, 3)}`, P.violet, P, 'right');

    state.computed = { dx: fmt(dx, 3), approx: fmt(approx, 2), exact: fmt(exact, 2) };
  }

  // 03. TAYLOR SERIES
  function drawTaylor(ctx, P) {
    const p = state.params;
    if (state.anim.buildTaylor) {
      state.anim.taylorTimer++;
      if (state.anim.taylorTimer % 28 === 0) {
        p.n = p.n + 1;
        if (p.n >= 11) state.anim.buildTaylor = false;
        syncControlValues();
      }
    }
    const rect = { x: 24, y: 20, w: W - 48, h: H - 40 };
    const g = drawGrid(ctx, rect, -5.2, 5.2, -2.6, 2.6, P, 1);
    activeMap = { rect, xMin: -5.2, xMax: 5.2 };
    const N = Math.round(p.n);
    const evalPoly = (x) => {
      let s = 0;
      for (let k = 0; k <= N; k++) s += (taylorDeriv(p.fn, k, p.a) / fact(k)) * Math.pow(x - p.a, k);
      return s;
    };
    const evalExact = (x) => taylorDeriv(p.fn, 0, x);

    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();

    // Error ribbon
    ctx.globalAlpha = alphaFor('err') * 0.22;
    ctx.fillStyle = P.coral;
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const vx = -5.2 + (i / 220) * 10.4;
      const py = g.toY(clamp(evalExact(vx), -5, 5));
      if (i === 0) ctx.moveTo(g.toX(vx), py); else ctx.lineTo(g.toX(vx), py);
    }
    for (let i = 220; i >= 0; i--) {
      const vx = -5.2 + (i / 220) * 10.4;
      const py = g.toY(clamp(evalPoly(vx), -5, 5));
      ctx.lineTo(g.toX(vx), py);
    }
    ctx.closePath(); ctx.fill();

    // Exact curve
    ctx.globalAlpha = 0.85; ctx.strokeStyle = P.muted; ctx.lineWidth = 2.4; ctx.setLineDash([7, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const vx = -5.2 + (i / 260) * 10.4;
      const vy = clamp(evalExact(vx), -6, 6);
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(vy)); else ctx.lineTo(g.toX(vx), g.toY(vy));
    }
    ctx.stroke(); ctx.setLineDash([]);

    // Taylor polynomial curve
    ctx.globalAlpha = alphaFor('poly'); ctx.strokeStyle = P.teal; ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const vx = -5.2 + (i / 260) * 10.4;
      const vy = clamp(evalPoly(vx), -6, 6);
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(vy)); else ctx.lineTo(g.toX(vx), g.toY(vy));
    }
    ctx.stroke();

    // Error vertical indicator at x = 2
    const ex2 = evalExact(2), px2v = evalPoly(2);
    ctx.globalAlpha = alphaFor('err'); ctx.strokeStyle = P.coral; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(g.toX(2), g.toY(clamp(ex2, -4, 4))); ctx.lineTo(g.toX(2), g.toY(clamp(px2v, -4, 4))); ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();

    drawHandle(ctx, 'tay_a', g.toX(p.a), g.toY(evalExact(p.a)), P.amber, `center a=${fmt(p.a, 1)}`, P, 8);
    drawPill(ctx, rect.x + 12, rect.y + 20, `Dashed: exact ${p.fn}(x)  ·  Teal: degree ${N} polynomial`, P.teal, P);
    state.computed = { err: fmt(Math.abs(ex2 - px2v), 4) };
  }

  // 04. MATRIX & DETERMINANT (3Blue1Brown Flagship!)
  function drawMatrix(ctx, P) {
    const p = state.params;
    if (state.anim.morphing) {
      state.anim.morph += 0.022;
      if (state.anim.morph >= 1) { state.anim.morph = 1; state.anim.morphing = false; }
    }
    const u = state.anim.morph;
    const ease = 1 - Math.pow(1 - u, 3);
    const a = 1 + (p.a - 1) * ease, b = p.b * ease;
    const c = p.c * ease, d = 1 + (p.d - 1) * ease;
    const det = a * d - b * c;

    const rect = { x: 24, y: 20, w: W - 48, h: H - 40 };
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2, sc = 78;
    const toS = (vx, vy) => [cx + vx * sc, cy - vy * sc];
    const mapT = (vx, vy) => [a * vx + b * vy, c * vx + d * vy];
    activeMap = { cx, cy, sc };

    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();

    // Faint original grid
    ctx.strokeStyle = P.grid; ctx.lineWidth = 1;
    for (let k = -8; k <= 8; k++) {
      const [x1, y1] = toS(k, -8), [x2, y2] = toS(k, 8);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const [x3, y3] = toS(-8, k), [x4, y4] = toS(8, k);
      ctx.beginPath(); ctx.moveTo(x3, y3); ctx.lineTo(x4, y4); ctx.stroke();
    }

    // Transformed grid lines
    for (let k = -8; k <= 8; k++) {
      ctx.strokeStyle = k === 0 ? hexA(P.blue, 0.55) : hexA(P.blue, 0.18);
      ctx.lineWidth = k === 0 ? 1.5 : 1;
      const p1 = toS(...mapT(k, -10)), p2 = toS(...mapT(k, 10));
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      const p3 = toS(...mapT(-10, k)), p4 = toS(...mapT(10, k));
      ctx.beginPath(); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.stroke();
    }

    // Glowing transformed unit square parallelogram (det area!)
    const o = toS(0, 0), pi = toS(a, c), pj = toS(b, d), pij = toS(a + b, c + d);
    const detCol = Math.abs(det) < 0.05 ? P.amber : (det > 0 ? P.amber : P.coral);
    ctx.globalAlpha = alphaFor('det') * (isHi('det') ? 0.52 : 0.28);
    ctx.fillStyle = detCol;
    ctx.beginPath();
    ctx.moveTo(o[0], o[1]); ctx.lineTo(pi[0], pi[1]); ctx.lineTo(pij[0], pij[1]); ctx.lineTo(pj[0], pj[1]);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = alphaFor('det');
    ctx.strokeStyle = detCol; ctx.lineWidth = 2; ctx.stroke();

    // Area label inside parallelogram
    const mid = toS((a + b) * 0.5, (c + d) * 0.5);
    ctx.font = '600 13px "Geist Mono", monospace';
    ctx.fillStyle = detCol; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`area = ${fmt(det, 2)}`, mid[0], mid[1]);

    // Basis vectors î and ĵ
    ctx.globalAlpha = alphaFor('ihat');
    drawArrow(ctx, o[0], o[1], pi[0], pi[1], P.teal, isHi('ihat') ? 4.8 : 3.4, 12);
    ctx.globalAlpha = alphaFor('jhat');
    drawArrow(ctx, o[0], o[1], pj[0], pj[1], P.coral, isHi('jhat') ? 4.8 : 3.4, 12);
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();

    // Interactive handles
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

    const status = Math.abs(det) < 0.05 ? 'SINGULAR · COLLAPSED (det = 0)' : (det > 0 ? 'Orientation preserved (+)' : 'Orientation flipped inside out (−)');
    drawPill(ctx, rect.x + rect.w - 14, rect.y + 24, status, detCol, P, 'right');

    state.computed = { det: fmt(p.a * p.d - p.b * p.c, 2) };
  }

  // 05. EIGENVECTORS
  function drawEigen(ctx, P) {
    const p = state.params;
    const rect = { x: 24, y: 20, w: W - 48, h: H - 40 };
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2, sc = 78;
    const toS = (vx, vy) => [cx + vx * sc, cy - vy * sc];
    activeMap = { cx, cy, sc };

    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    drawGrid(ctx, rect, -(rect.w / 2) / sc, (rect.w / 2) / sc, -(rect.h / 2) / sc, (rect.h / 2) / sc, P, 1);

    // 20 faint unit-circle probe vectors
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const tx = p.a * ux + p.b * uy, ty = p.c * ux + p.d * uy;
      const [x1, y1] = toS(ux, uy), [x2, y2] = toS(tx, ty);
      ctx.strokeStyle = hexA(P.blue, 0.20); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.fillStyle = hexA(P.blue, 0.35);
      ctx.beginPath(); ctx.arc(x2, y2, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Solve eigenvalues analytically
    const tr = p.a + p.d;
    const det = p.a * p.d - p.b * p.c;
    const disc = tr * tr - 4 * det;
    const eigs = [];
    if (disc >= -1e-4) {
      const sq = Math.sqrt(Math.max(0, disc));
      const ls = sq < 1e-3 ? [tr / 2] : [(tr + sq) / 2, (tr - sq) / 2];
      ls.forEach((lam, idx) => {
        let vx = p.b, vy = lam - p.a;
        if (Math.hypot(vx, vy) < 1e-4) { vx = lam - p.d; vy = p.c; }
        if (Math.hypot(vx, vy) < 1e-4) { vx = idx === 0 ? 1 : 0; vy = idx === 0 ? 0 : 1; }
        const len = Math.hypot(vx, vy);
        eigs.push({ lam, vx: vx / len, vy: vy / len, col: idx === 0 ? P.teal : P.amber });
      });
    }

    // Draw invariant eigenspan lines + λv arrows
    eigs.forEach((e, idx) => {
      const [lx1, ly1] = toS(-e.vx * 8, -e.vy * 8), [lx2, ly2] = toS(e.vx * 8, e.vy * 8);
      ctx.globalAlpha = alphaFor('v') * 0.55;
      ctx.strokeStyle = e.col; ctx.lineWidth = isHi('v') ? 2.6 : 1.6; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(lx1, ly1); ctx.lineTo(lx2, ly2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = alphaFor('lam');
      const [ax, ay] = toS(e.vx * e.lam, e.vy * e.lam);
      drawArrow(ctx, cx, cy, ax, ay, e.col, 3.0, 10);
      drawPill(ctx, ax + 12, ay, `λ${idx + 1} = ${fmt(e.lam, 2)}`, e.col, P);
    });

    // Draggable user probe vector u and its image A·u
    ctx.globalAlpha = 1;
    const ul = Math.max(0.01, Math.hypot(p.ux, p.uy));
    const ux = p.ux / ul, uy = p.uy / ul;
    const tx = p.a * ux + p.b * uy, ty = p.c * ux + p.d * uy;
    const cross = Math.abs(ux * ty - uy * tx);
    const tl = Math.hypot(tx, ty);
    const locked = eigs.length > 0 && tl > 0.05 && (cross / tl) < 0.07;

    const [sux, suy] = toS(ux, uy), [stx, sty] = toS(tx, ty);
    drawArrow(ctx, cx, cy, stx, sty, locked ? P.emerald : P.violet, 3.6, 12);
    drawArrow(ctx, cx, cy, sux, suy, P.ink, 3.0, 10);
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();

    drawHandle(ctx, 'eig_u', sux, suy, P.ink, 'drag u', P, 8);
    drawPill(ctx, rect.x + 14, rect.y + 24,
      eigs.length === 0 ? 'Complex eigenvalues · pure rotation (no fixed real axis)' :
      (locked ? 'EIGENVECTOR LOCKED · A·u = λ·u' : 'Align u onto a dashed line to lock A·u!'),
      locked ? P.emerald : (eigs.length === 0 ? P.coral : P.muted), P);

    state.computed = { lams: eigs.length ? eigs.map(e => fmt(e.lam, 2)).join(', ') : 'complex' };
  }

  // 06. DOT PRODUCT
  function drawDot(ctx, P) {
    const p = state.params;
    const rTop = { x: 24, y: 20, w: W - 48, h: 332 };
    const rBot = { x: 24, y: 368, w: W - 48, h: 82 };
    const cx = rTop.x + rTop.w / 2, cy = rTop.y + rTop.h / 2 + 24, sc = 64;
    const toS = (vx, vy) => [cx + vx * sc, cy - vy * sc];
    activeMap = { cx, cy, sc };

    ctx.save();
    ctx.beginPath(); ctx.rect(rTop.x, rTop.y, rTop.w, rTop.h); ctx.clip();
    drawGrid(ctx, rTop, -(rTop.w / 2) / sc, (rTop.w / 2) / sc, -(rTop.h / 2 - 24) / sc, (rTop.h / 2 + 24) / sc, P, 1);

    const dot = p.ax * p.bx + p.ay * p.by;
    const la = Math.hypot(p.ax, p.ay), lb = Math.max(0.01, Math.hypot(p.bx, p.by));
    const projScalar = dot / (lb * lb);
    const prx = p.bx * projScalar, pry = p.by * projScalar;
    const thetaDeg = la > 0.01 ? Math.acos(clamp(dot / (la * lb), -1, 1)) * 180 / Math.PI : 0;

    // Guide line along b
    const bux = p.bx / lb, buy = p.by / lb;
    ctx.strokeStyle = hexA(P.teal, 0.28); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.4;
    const [bl1, bl2] = [toS(-bux * 8, -buy * 8), toS(bux * 8, buy * 8)];
    ctx.beginPath(); ctx.moveTo(bl1[0], bl1[1]); ctx.lineTo(bl2[0], bl2[1]); ctx.stroke();

    // Perpendicular light ray
    const pa = toS(p.ax, p.ay), pb = toS(p.bx, p.by), pp = toS(prx, pry);
    ctx.strokeStyle = hexA(P.amber, alphaFor('proj') * 0.75);
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
    ctx.setLineDash([]);

    // Shadow projection segment
    const sCol = Math.abs(dot) < 0.08 ? P.amber : (dot > 0 ? P.amber : P.coral);
    ctx.globalAlpha = alphaFor('proj');
    ctx.strokeStyle = sCol; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(pp[0], pp[1]); ctx.stroke();

    // Angle arc
    ctx.globalAlpha = alphaFor('theta');
    const aa = Math.atan2(-p.ay, p.ax), ab = Math.atan2(-p.by, p.bx);
    let diff = aa - ab;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ctx.strokeStyle = P.violet; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(cx, cy, 34, ab, ab + diff, diff < 0); ctx.stroke();

    // Vectors
    ctx.globalAlpha = alphaFor('a'); drawArrow(ctx, cx, cy, pa[0], pa[1], P.blue, 3.4, 12);
    ctx.globalAlpha = alphaFor('b'); drawArrow(ctx, cx, cy, pb[0], pb[1], P.teal, 3.4, 12);
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTop.x, rTop.y, rTop.w, rTop.h, 12); ctx.stroke();
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.fill(); ctx.stroke();

    drawHandle(ctx, 'dot_a', pa[0], pa[1], P.blue, `a (${fmt(p.ax, 1)}, ${fmt(p.ay, 1)})`, P, 8);
    drawHandle(ctx, 'dot_b', pb[0], pb[1], P.teal, `b (${fmt(p.bx, 1)}, ${fmt(p.by, 1)})`, P, 8);

    // Signed Work = F · d bar
    const midX = rBot.x + rBot.w / 2, by = rBot.y + 48, halfW = rBot.w * 0.42;
    ctx.fillStyle = P.gridBold; roundRect(ctx, midX - halfW, by, halfW * 2, 14, 7); ctx.fill();
    const bw = clamp(dot / 12, -1, 1) * halfW;
    ctx.fillStyle = sCol; roundRect(ctx, Math.min(midX, midX + bw), by, Math.max(2, Math.abs(bw)), 14, 4); ctx.fill();
    ctx.font = '600 12px "Geist Mono", monospace'; ctx.fillStyle = P.ink; ctx.textAlign = 'center';
    ctx.fillText(`WORK = F · d = |a||b|cos(${fmt(thetaDeg, 0)}°) = ${fmt(dot, 2)}   ·   ${Math.abs(dot) < 0.08 ? 'PERPENDICULAR (ZERO WORK)' : (dot > 0 ? 'HELPING (+)' : 'OPPOSING (−)')}`, midX, rBot.y + 28);

    state.computed = { dot: fmt(dot, 2), theta: `${fmt(thetaDeg, 0)}°`, alg: fmt(dot, 2) };
  }

  // 07. EULER'S FORMULA
  function drawEuler(ctx, P) {
    const p = state.params;
    if (p.playing && state.dragHandle !== 'eul_pt' && !state.reduceMotion) {
      p.theta = (p.theta + 0.025) % (Math.PI * 2);
      syncControlValues();
    }
    const rLeft = { x: 24, y: 20, w: 380, h: H - 40 };
    const rRight = { x: 424, y: 20, w: W - 448, h: H - 40 };
    const cx = rLeft.x + rLeft.w / 2, cy = rLeft.y + rLeft.h / 2, sc = 112;
    activeMap = { cx, cy, sc };

    // Left complex plane
    drawGrid(ctx, rLeft, -1.65, 1.65, -1.9, 1.9, P, 0.5);
    const rr = p.r * sc;
    ctx.strokeStyle = hexA(P.blue, alphaFor('r') * 0.45); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();

    // Mark -1 (Euler identity)
    ctx.fillStyle = P.subtle; ctx.beginPath(); ctx.arc(cx - sc, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 11px "Geist Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('−1', cx - sc, cy + 18);

    const cosV = p.r * Math.cos(p.theta), sinV = p.r * Math.sin(p.theta);
    const px = cx + cosV * sc, py = cy - sinV * sc;

    // Cosine & Sine shadows
    ctx.globalAlpha = alphaFor('cos'); ctx.strokeStyle = P.teal; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy); ctx.stroke();
    ctx.globalAlpha = alphaFor('sin'); ctx.strokeStyle = P.amber; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.globalAlpha = alphaFor('theta'); ctx.strokeStyle = P.violet; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, 32, 0, -p.theta, true); ctx.stroke();
    ctx.globalAlpha = alphaFor('r'); drawArrow(ctx, cx, cy, px, py, P.blue, 3.4, 11);
    ctx.globalAlpha = 1;

    // Right live unrolled sine wave
    drawGrid(ctx, rRight, 0, 6.28, -1.9, 1.9, P, 1);
    ctx.save();
    ctx.beginPath(); ctx.rect(rRight.x, rRight.y, rRight.w, rRight.h); ctx.clip();
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.8; ctx.globalAlpha = alphaFor('sin');
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const u = i / 220;
      const sx = rRight.x + 28 + u * (rRight.w - 40);
      const sy = cy - p.r * Math.sin(p.theta - u * Math.PI * 2.5) * sc;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(rRight.x + 28, py, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Horizontal connecting beam across panels
    ctx.strokeStyle = hexA(P.amber, 0.55); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(rRight.x + 28, py); ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rLeft.x, rLeft.y, rLeft.w, rLeft.h, 12); ctx.stroke();
    roundRect(ctx, rRight.x, rRight.y, rRight.w, rRight.h, 12); ctx.stroke();

    drawHandle(ctx, 'eul_pt', px, py, P.violet, 'e^(iθ)', P, 8);
    drawPill(ctx, rLeft.x + 12, rLeft.y + 20, 'Complex plane (Real, Imag)', P.ink, P);
    drawPill(ctx, rRight.x + 12, rRight.y + 20, 'Unrolled sine wave · r·sin(θ)', P.amber, P);
    if (Math.abs(p.theta - Math.PI) < 0.05 && Math.abs(p.r - 1) < 0.06) {
      drawPill(ctx, cx, rLeft.y + rLeft.h - 24, 'e^(iπ) + 1 = 0', P.emerald, P, 'center');
    }

    state.computed = { cosVal: fmt(cosV, 2), sinVal: fmt(sinV, 2) };
  }

  // 08. FOURIER EPICYCLES
  function getFourierTerms(wave, K) {
    const out = [];
    for (let i = 0; i < K; i++) {
      let n = i + 1, amp = 0;
      if (wave === 'square') { n = 2 * i + 1; amp = 4 / (n * Math.PI); }
      else if (wave === 'saw') { n = i + 1; amp = (2 / (n * Math.PI)) * (i % 2 === 0 ? 1 : -1); }
      else if (wave === 'tri') { n = 2 * i + 1; amp = (8 / (Math.PI * Math.PI * n * n)) * (i % 2 === 0 ? 1 : -1); }
      else { n = i === 0 ? 1 : (i === 1 ? 3 : i + 2); amp = i === 0 ? 0.95 : (i === 1 ? 0.48 : 0.14 / i); }
      out.push({ n, amp });
    }
    return out;
  }

  function drawFourier(ctx, P) {
    const p = state.params;
    if (p.playing && !state.reduceMotion) state.anim.t += 0.032 * p.speed;
    const K = Math.round(p.k);
    const terms = getFourierTerms(p.wave, K);

    const rTop = { x: 24, y: 20, w: W - 48, h: 312 };
    const rBot = { x: 24, y: 348, w: W - 48, h: 102 };
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.fill();

    const cx = rTop.x + 168, cy = rTop.y + rTop.h / 2, sc = 86;
    let x = cx, y = cy;
    const cols = [P.blue, P.teal, P.violet, P.amber, P.coral, P.emerald];

    terms.forEach((tr, idx) => {
      const col = cols[idx % cols.length];
      const rad = Math.abs(tr.amp) * sc;
      const ang = tr.n * state.anim.t + (tr.amp < 0 ? Math.PI : 0);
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

    // Draw wave smoothly by directly evaluating at (t - dt)
    ctx.save();
    ctx.beginPath(); ctx.rect(waveX0 - 4, rTop.y, waveW + 8, rTop.h); ctx.clip();
    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(waveX0, cy); ctx.lineTo(waveX0 + waveW, cy); ctx.stroke();

    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.6; ctx.globalAlpha = alphaFor('sum');
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const u = i / 260;
      const tau = state.anim.t - u * Math.PI * 3.2;
      let val = 0;
      for (let j = 0; j < terms.length; j++) val += terms[j].amp * Math.sin(terms[j].n * tau);
      const sx = waveX0 + u * waveW, sy = cy - val * sc;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(waveX0, y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Bottom FFT Spectrum Bars
    const bx0 = rBot.x + 28, bwTot = rBot.w - 56, baseY = rBot.y + 78, maxH = 44;
    ctx.font = '600 11px "Geist Mono", monospace'; ctx.fillStyle = P.subtle; ctx.textAlign = 'left';
    ctx.fillText('LIVE FFT HARMONIC SPECTRUM (AMPLITUDE Aₙ VS HARMONIC n)', bx0, rBot.y + 20);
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
    drawPill(ctx, rTop.x + 12, rTop.y + 20, `${K} spinning epicycles`, P.teal, P);
  }

  // 09. LAPLACE S-PLANE
  function drawLaplace(ctx, P) {
    const p = state.params;
    const rS = { x: 24, y: 20, w: 344, h: H - 40 };
    const rWave = { x: 386, y: 20, w: W - 410, h: 208 };
    const rSpiral = { x: 386, y: 244, w: W - 410, h: 206 };

    // Shaded Left/Right half planes
    const gs = drawGrid(ctx, rS, -2.4, 1.8, -11, 11, P, 1);
    const x0 = gs.toX(0);
    ctx.fillStyle = hexA(P.emerald, 0.07); ctx.fillRect(rS.x, rS.y, x0 - rS.x, rS.h);
    ctx.fillStyle = hexA(P.coral, 0.08); ctx.fillRect(x0, rS.y, rS.x + rS.w - x0, rS.h);
    ctx.strokeStyle = P.amber; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x0, rS.y); ctx.lineTo(x0, rS.y + rS.h); ctx.stroke(); ctx.setLineDash([]);
    activeMap = { rS, xMin: -2.4, xMax: 1.8, yMin: -11, yMax: 11 };

    const stCol = p.sigma < -0.05 ? P.emerald : (p.sigma > 0.05 ? P.coral : P.amber);
    const regime = p.sigma < -0.05 ? 'STABLE DECAY' : (p.sigma > 0.05 ? 'UNSTABLE BLOWUP' : 'MARGINAL (jω)');

    // Poles (sigma, +-omega)
    const drawCross = (sx, sy, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 7, sy - 7); ctx.lineTo(sx + 7, sy + 7); ctx.moveTo(sx + 7, sy - 7); ctx.lineTo(sx - 7, sy + 7); ctx.stroke();
    };
    const px = gs.toX(p.sigma), pyTop = gs.toY(p.omega), pyBot = gs.toY(-p.omega);
    drawCross(px, pyTop, stCol);
    if (p.omega > 0.1) drawCross(px, pyBot, stCol);
    drawHandle(ctx, 'lap_pole', px, pyTop, stCol, `s=${fmt(p.sigma, 1)}+j${fmt(p.omega, 1)}`, P, 8);

    // Time domain response
    const gw = drawGrid(ctx, rWave, 0, 5.0, -3.0, 3.0, P, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(rWave.x, rWave.y, rWave.w, rWave.h); ctx.clip();
    ctx.strokeStyle = hexA(stCol, alphaFor('sigma') * 0.55); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
    [1, -1].forEach(sgn => {
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = (i / 200) * 5;
        const v = clamp(sgn * Math.exp(p.sigma * t), -6, 6);
        if (i === 0) ctx.moveTo(gw.toX(t), gw.toY(v)); else ctx.lineTo(gw.toX(t), gw.toY(v));
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 280; i++) {
      const t = (i / 280) * 5;
      const v = clamp(Math.exp(p.sigma * t) * Math.cos(p.omega * t), -6, 6);
      if (i === 0) ctx.moveTo(gw.toX(t), gw.toY(v)); else ctx.lineTo(gw.toX(t), gw.toY(v));
    }
    ctx.stroke();
    ctx.restore();

    // Complex spiral trajectory e^(s*t)
    const scx = rSpiral.x + rSpiral.w / 2, scy = rSpiral.y + rSpiral.h / 2, ssc = 66;
    drawGrid(ctx, rSpiral, -3.5, 3.5, -1.5, 1.5, P, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(rSpiral.x, rSpiral.y, rSpiral.w, rSpiral.h); ctx.clip();
    ctx.strokeStyle = stCol; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 320; i++) {
      const t = (i / 320) * 6;
      const rad = Math.min(8, Math.exp(p.sigma * t));
      const sx = scx + rad * Math.cos(p.omega * t) * ssc;
      const sy = scy - rad * Math.sin(p.omega * t) * ssc;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rS.x, rS.y, rS.w, rS.h, 12); ctx.stroke();
    roundRect(ctx, rWave.x, rWave.y, rWave.w, rWave.h, 12); ctx.stroke();
    roundRect(ctx, rSpiral.x, rSpiral.y, rSpiral.w, rSpiral.h, 12); ctx.stroke();
    drawPill(ctx, rS.x + 12, rS.y + 20, 's-plane (σ vs jω)', P.ink, P);
    drawPill(ctx, rWave.x + 12, rWave.y + 20, 'Time response y(t) = e^(σt) cos(ωt)', P.amber, P);
    drawPill(ctx, rSpiral.x + 12, rSpiral.y + 20, 'Complex spiral e^(st)', stCol, P);

    state.computed = { regime };
  }

  // 10. ODE SPRING-DAMPER
  function evalOde(t, m, c, k) {
    const wn = Math.sqrt(k / m);
    const zeta = c / (2 * Math.sqrt(m * k));
    let x = 0, v = 0;
    if (zeta < 0.999) {
      const wd = wn * Math.sqrt(1 - zeta * zeta);
      const e = Math.exp(-zeta * wn * t);
      const coef = zeta / Math.sqrt(1 - zeta * zeta);
      x = e * (Math.cos(wd * t) + coef * Math.sin(wd * t));
      v = -e * (wn / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t);
    } else if (zeta <= 1.001) {
      const e = Math.exp(-wn * t);
      x = e * (1 + wn * t);
      v = -wn * wn * t * e;
    } else {
      const r = wn * Math.sqrt(zeta * zeta - 1);
      const r1 = -zeta * wn + r, r2 = -zeta * wn - r;
      const c1 = -r2 / (r1 - r2), c2 = r1 / (r1 - r2);
      x = c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
      v = c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t);
    }
    const a = -(c * v + k * x) / m;
    return { x, v, a, wn, zeta };
  }

  function drawOde(ctx, P) {
    const p = state.params;
    if (!state.reduceMotion) state.anim.odeT = (state.anim.odeT + 0.022) % 8.0;
    const tNow = state.anim.odeT;
    const cur = evalOde(tNow, p.m, p.c, p.k);

    const rMech = { x: 24, y: 20, w: 344, h: H - 40 };
    const rResp = { x: 386, y: 20, w: W - 410, h: 208 };
    const rPhase = { x: 386, y: 244, w: W - 410, h: 206 };

    // Mechanical rig
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rMech.x, rMech.y, rMech.w, rMech.h, 12); ctx.fill();
    const wallX = rMech.x + 36, eqX = rMech.x + 195, massY = rMech.y + 195;
    const mx = eqX + cur.x * 76;
    const mw = 48 + p.m * 8;

    // Wall
    ctx.fillStyle = P.axis; ctx.fillRect(wallX - 10, massY - 56, 10, 112);
    // Equilibrium tick
    ctx.strokeStyle = P.gridBold; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(eqX, massY - 76); ctx.lineTo(eqX, massY + 76); ctx.stroke(); ctx.setLineDash([]);

    // Helical spring
    ctx.globalAlpha = alphaFor('k'); ctx.strokeStyle = P.teal; ctx.lineWidth = 2.6;
    const sxEnd = mx - mw / 2;
    ctx.beginPath(); ctx.moveTo(wallX, massY - 18);
    const coils = 8;
    for (let i = 1; i <= coils; i++) {
      const fx = wallX + 12 + ((i - 0.5) / coils) * Math.max(20, sxEnd - wallX - 24);
      ctx.lineTo(fx, massY - 18 + (i % 2 === 0 ? -10 : 10));
    }
    ctx.lineTo(sxEnd, massY - 18); ctx.stroke();

    // Dashpot damper
    ctx.globalAlpha = alphaFor('c'); ctx.strokeStyle = P.amber; ctx.lineWidth = 2.4;
    const midD = (wallX + sxEnd) * 0.5;
    ctx.beginPath();
    ctx.moveTo(wallX, massY + 18); ctx.lineTo(midD - 8, massY + 18);
    ctx.moveTo(midD - 8, massY + 8); ctx.lineTo(midD + 16, massY + 8);
    ctx.moveTo(midD - 8, massY + 28); ctx.lineTo(midD + 16, massY + 28);
    ctx.moveTo(midD - 8, massY + 8); ctx.lineTo(midD - 8, massY + 28);
    ctx.moveTo(midD + 4, massY + 12); ctx.lineTo(midD + 4, massY + 24);
    ctx.moveTo(midD + 4, massY + 18); ctx.lineTo(sxEnd, massY + 18);
    ctx.stroke();

    // Mass block
    ctx.globalAlpha = alphaFor('m');
    ctx.fillStyle = P.blue; roundRect(ctx, mx - mw / 2, massY - 34, mw, 68, 10); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 13px "Geist Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${fmt(p.m, 1)}kg`, mx, massY + 5);

    // 3 live horizontal force arrows below block
    const fSpring = -p.k * cur.x, fDamp = -p.c * cur.v, fInert = -p.m * cur.a;
    const fSc = 4.2;
    const drawForceBar = (yy, f, col, lbl) => {
      const fx = clamp(f * fSc, -110, 110);
      drawArrow(ctx, eqX, yy, eqX + fx, yy, col, 3.2, 8);
      ctx.font = '600 11px "Geist Mono", monospace'; ctx.fillStyle = col; ctx.textAlign = 'left';
      ctx.fillText(`${lbl}: ${fmt(f, 1)} N`, rMech.x + 18, yy + 4);
    };
    ctx.globalAlpha = 1;
    drawForceBar(massY + 108, fSpring, P.teal, '−kx');
    drawForceBar(massY + 134, fDamp, P.amber, '−cx′');
    drawForceBar(massY + 160, fInert, P.blue, '−mx″');

    // Time response curve
    const gr = drawGrid(ctx, rResp, 0, 8, -1.25, 1.25, P, 1);
    ctx.strokeStyle = P.teal; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const t = (i / 240) * 8;
      const v = evalOde(t, p.m, p.c, p.k).x;
      if (i === 0) ctx.moveTo(gr.toX(t), gr.toY(v)); else ctx.lineTo(gr.toX(t), gr.toY(v));
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(gr.toX(tNow), gr.toY(cur.x), 5.5, 0, Math.PI * 2); ctx.fill();

    // Phase portrait (x vs x')
    const gp = drawGrid(ctx, rPhase, -1.35, 1.35, -4.5, 4.5, P, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(rPhase.x, rPhase.y, rPhase.w, rPhase.h); ctx.clip();
    ctx.strokeStyle = P.violet; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const t = (i / 260) * 8;
      const s = evalOde(t, p.m, p.c, p.k);
      if (i === 0) ctx.moveTo(gp.toX(s.x), gp.toY(s.v)); else ctx.lineTo(gp.toX(s.x), gp.toY(s.v));
    }
    ctx.stroke();
    ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(gp.toX(cur.x), gp.toY(cur.v), 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rMech.x, rMech.y, rMech.w, rMech.h, 12); ctx.stroke();
    roundRect(ctx, rResp.x, rResp.y, rResp.w, rResp.h, 12); ctx.stroke();
    roundRect(ctx, rPhase.x, rPhase.y, rPhase.w, rPhase.h, 12); ctx.stroke();
    const reg = cur.zeta < 0.02 ? 'Undamped' : (cur.zeta < 0.99 ? 'Underdamped' : (cur.zeta <= 1.02 ? 'Critically damped' : 'Overdamped'));
    drawPill(ctx, rMech.x + 12, rMech.y + 20, `${reg} · ωₙ = ${fmt(cur.wn, 2)} rad/s`, P.amber, P);
    drawPill(ctx, rResp.x + 12, rResp.y + 20, 'Displacement x(t)', P.teal, P);
    drawPill(ctx, rPhase.x + 12, rPhase.y + 20, 'Phase portrait (x vs velocity x′)', P.violet, P);

    state.computed = { zeta: fmt(cur.zeta, 2) };
  }

  // 11. GRADIENT & CONTOURS
  function getGradBitmap(surf, dark, w, h) {
    const key = `${surf}_${dark}_${w}_${h}`;
    if (state.gradCache.key === key && state.gradCache.canvas) return state.gradCache.canvas;
    const oc = document.createElement('canvas');
    oc.width = w; oc.height = h;
    const octx = oc.getContext('2d');
    const img = octx.createImageData(w, h);
    for (let py = 0; py < h; py++) {
      const vy = 2.5 - (py / h) * 5.0;
      for (let px = 0; px < w; px++) {
        const vx = -2.5 + (px / w) * 5.0;
        const z = evalSurf(surf, vx, vy).z;
        const t = clamp((z + 1.4) / 3.1, 0, 1);
        const contour = Math.abs(((z * 4.2) % 1 + 1) % 1 - 0.5) > 0.45 ? 1 : 0;
        let r, g, b;
        if (dark) {
          r = 22 + t * 88 + contour * 26;
          g = 24 + t * 68 + contour * 24;
          b = 28 + (1 - t) * 44 + contour * 20;
        } else {
          r = 238 - (1 - t) * 32 - contour * 22;
          g = 242 - Math.abs(t - 0.5) * 28 - contour * 22;
          b = 248 - t * 52 - contour * 18;
        }
        const i = (py * w + px) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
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

    const rMap = { x: 24, y: 20, w: 520, h: H - 40 };
    const rSx = { x: 562, y: 20, w: W - 586, h: 208 };
    const rSy = { x: 562, y: 244, w: W - 586, h: 206 };
    const toX = (vx) => rMap.x + ((vx + 2.5) / 5.0) * rMap.w;
    const toY = (vy) => rMap.y + ((2.5 - vy) / 5.0) * rMap.h;
    activeMap = { rMap };

    ctx.save();
    roundRect(ctx, rMap.x, rMap.y, rMap.w, rMap.h, 12); ctx.clip();
    const bmp = getGradBitmap(p.surf, P.dark, 220, 180);
    ctx.drawImage(bmp, rMap.x, rMap.y, rMap.w, rMap.h);

    // Trail
    if (state.anim.gradTrail.length > 1) {
      ctx.strokeStyle = hexA(P.amber, 0.75); ctx.lineWidth = 2;
      ctx.beginPath();
      state.anim.gradTrail.forEach(([tx, ty], i) => {
        if (i === 0) ctx.moveTo(toX(tx), toY(ty)); else ctx.lineTo(toX(tx), toY(ty));
      });
      ctx.stroke();
    }

    const cur = evalSurf(p.surf, p.px, p.py);
    const sx = toX(p.px), sy = toY(p.py), aSc = 48;
    ctx.globalAlpha = alphaFor('dx'); drawArrow(ctx, sx, sy, sx + cur.gx * aSc, sy, P.coral, 2.8, 9);
    ctx.globalAlpha = alphaFor('dy'); drawArrow(ctx, sx, sy, sx, sy - cur.gy * aSc, P.teal, 2.8, 9);
    ctx.globalAlpha = alphaFor('grad'); drawArrow(ctx, sx, sy, sx + cur.gx * aSc, sy - cur.gy * aSc, P.amber, 4.0, 12);
    ctx.restore();

    drawHandle(ctx, 'grad_pt', sx, sy, P.ink, 'drag (x,y)', P, 8);

    // X cross-section slice
    const gxPlot = drawGrid(ctx, rSx, -2.5, 2.5, -1.6, 2.0, P, 1);
    ctx.strokeStyle = P.coral; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const vx = -2.5 + (i / 160) * 5;
      const vz = evalSurf(p.surf, vx, p.py).z;
      if (i === 0) ctx.moveTo(gxPlot.toX(vx), gxPlot.toY(vz)); else ctx.lineTo(gxPlot.toX(vx), gxPlot.toY(vz));
    }
    ctx.stroke();
    ctx.fillStyle = P.coral; ctx.beginPath(); ctx.arc(gxPlot.toX(p.px), gxPlot.toY(cur.z), 5, 0, Math.PI * 2); ctx.fill();

    // Y cross-section slice
    const gyPlot = drawGrid(ctx, rSy, -2.5, 2.5, -1.6, 2.0, P, 1);
    ctx.strokeStyle = P.teal; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const vy = -2.5 + (i / 160) * 5;
      const vz = evalSurf(p.surf, p.px, vy).z;
      if (i === 0) ctx.moveTo(gyPlot.toX(vy), gyPlot.toY(vz)); else ctx.lineTo(gyPlot.toX(vy), gyPlot.toY(vz));
    }
    ctx.stroke();
    ctx.fillStyle = P.teal; ctx.beginPath(); ctx.arc(gyPlot.toX(p.py), gyPlot.toY(cur.z), 5, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rMap.x, rMap.y, rMap.w, rMap.h, 12); ctx.stroke();
    roundRect(ctx, rSx.x, rSx.y, rSx.w, rSx.h, 12); ctx.stroke();
    roundRect(ctx, rSy.x, rSy.y, rSy.w, rSy.h, 12); ctx.stroke();
    drawPill(ctx, rMap.x + 12, rMap.y + 20, 'Contour map · ∇f points steepest uphill', P.amber, P);
    drawPill(ctx, rSx.x + 12, rSx.y + 20, `X slice · ∂f/∂x = ${fmt(cur.gx, 2)}`, P.coral, P);
    drawPill(ctx, rSy.x + 12, rSy.y + 20, `Y slice · ∂f/∂y = ${fmt(cur.gy, 2)}`, P.teal, P);

    state.computed = { gx: fmt(cur.gx, 2), gy: fmt(cur.gy, 2), gmag: fmt(Math.hypot(cur.gx, cur.gy), 2) };
  }

  // 12. GAUSSIAN PROBABILITY
  function drawGaussian(ctx, P) {
    const p = state.params;
    const rTop = { x: 24, y: 20, w: W - 48, h: 332 };
    const rBot = { x: 24, y: 368, w: W - 48, h: 82 };
    const g = drawGrid(ctx, rTop, -4.5, 4.5, -0.08, 1.05, P, 1);
    const y0 = g.toY(0);
    activeMap = { rTop, xMin: -4.5, xMax: 4.5, y0 };

    const pdf = (x) => (1 / (p.sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - p.mu) / p.sigma) ** 2);
    const x1 = Math.min(p.x1, p.x2), x2 = Math.max(p.x1, p.x2);

    ctx.save(); ctx.beginPath(); ctx.rect(rTop.x, rTop.y, rTop.w, rTop.h); ctx.clip();

    // Empirical histogram if samples dropped
    if (state.anim.samples.length) {
      const bins = 36, bw = 9 / bins;
      const counts = new Array(bins).fill(0);
      state.anim.samples.forEach(sv => {
        const bi = Math.floor((sv + 4.5) / bw);
        if (bi >= 0 && bi < bins) counts[bi]++;
      });
      ctx.fillStyle = hexA(P.violet, 0.25); ctx.strokeStyle = hexA(P.violet, 0.48); ctx.lineWidth = 1;
      for (let i = 0; i < bins; i++) {
        const dens = counts[i] / (state.anim.samples.length * bw);
        const bx = g.toX(-4.5 + i * bw), bpx = g.toX(-4.5 + (i + 1) * bw) - bx, by = g.toY(dens);
        ctx.fillRect(bx, by, bpx, y0 - by);
      }
    }

    // Shaded probability area [x1, x2]
    ctx.fillStyle = hexA(P.teal, alphaFor('prob') * 0.34);
    ctx.beginPath();
    ctx.moveTo(g.toX(x1), y0);
    for (let i = 0; i <= 140; i++) {
      const vx = x1 + (i / 140) * (x2 - x1);
      ctx.lineTo(g.toX(vx), g.toY(pdf(vx)));
    }
    ctx.lineTo(g.toX(x2), y0); ctx.closePath(); ctx.fill();

    // Mean line μ & ±σ ticks
    ctx.globalAlpha = alphaFor('mu'); ctx.strokeStyle = P.blue; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(g.toX(p.mu), rTop.y); ctx.lineTo(g.toX(p.mu), y0); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = alphaFor('sigma'); ctx.strokeStyle = P.amber; ctx.lineWidth = 2.6;
    const pySig = g.toY(pdf(p.mu + p.sigma));
    ctx.beginPath(); ctx.moveTo(g.toX(p.mu), pySig); ctx.lineTo(g.toX(p.mu + p.sigma), pySig); ctx.stroke();

    // Bell curve
    ctx.globalAlpha = 1; ctx.strokeStyle = P.ink; ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const vx = -4.5 + (i / 260) * 9;
      if (i === 0) ctx.moveTo(g.toX(vx), g.toY(pdf(vx))); else ctx.lineTo(g.toX(vx), g.toY(pdf(vx)));
    }
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = P.gridBold; ctx.lineWidth = 1;
    roundRect(ctx, rTop.x, rTop.y, rTop.w, rTop.h, 12); ctx.stroke();
    ctx.fillStyle = P.bgAlt; roundRect(ctx, rBot.x, rBot.y, rBot.w, rBot.h, 12); ctx.fill(); ctx.stroke();

    drawHandle(ctx, 'gau_x1', g.toX(x1), y0, P.teal, `x₁=${fmt(x1, 1)}`, P, 8);
    drawHandle(ctx, 'gau_x2', g.toX(x2), y0, P.teal, `x₂=${fmt(x2, 1)}`, P, 8);

    const cdf = (x) => 0.5 * (1 + erf((x - p.mu) / (p.sigma * Math.SQRT2)));
    const prob = (cdf(x2) - cdf(x1)) * 100;
    const z1 = (x1 - p.mu) / p.sigma, z2 = (x2 - p.mu) / p.sigma;

    const barX = rBot.x + 24, barW = rBot.w - 48, barY = rBot.y + 48;
    ctx.fillStyle = P.gridBold; roundRect(ctx, barX, barY, barW, 14, 7); ctx.fill();
    ctx.fillStyle = P.teal; roundRect(ctx, barX, barY, barW * (prob / 100), 14, 7); ctx.fill();
    ctx.font = '600 12px "Geist Mono", monospace'; ctx.fillStyle = P.ink; ctx.textAlign = 'left';
    ctx.fillText(`TOTAL AREA = 1.000   ·   P(${fmt(x1, 1)} ≤ X ≤ ${fmt(x2, 1)}) = ${fmt(prob, 1)}%   ·   z ∈ [${fmt(z1, 2)}, ${fmt(z2, 2)}]`, barX, rBot.y + 28);
    ctx.textAlign = 'right'; ctx.fillStyle = P.violet;
    ctx.fillText(`Samples: ${state.anim.samples.length}`, barX + barW, rBot.y + 28);

    drawPill(ctx, rTop.x + 12, rTop.y + 20, `Normal N(μ=${fmt(p.mu, 1)}, σ=${fmt(p.sigma, 2)})`, P.blue, P);
    state.computed = { prob: `${fmt(prob, 1)}%` };
  }

  const DRAWERS = {
    deriv: drawDeriv, integral: drawIntegral, taylor: drawTaylor,
    matrix: drawMatrix, eigen: drawEigen, dot: drawDot,
    euler: drawEuler, fourier: drawFourier, laplace: drawLaplace,
    ode: drawOde, gradient: drawGradient, gaussian: drawGaussian
  };

  /* ---------- UI Rendering (In-Place Formula Updates + Scrubbing + Hover) ---------- */
  function renderCategories() {
    const el = document.getElementById('mathCatBar');
    if (!el) return;
    el.innerHTML = CATEGORIES.map(c =>
      `<button type="button" class="cat-pill caption-3 ${state.cat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>`
    ).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      state.cat = b.dataset.cat;
      renderCategories();
      renderSidebar();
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
          <small class="caption-5">${l.subtitle}</small>
        </span>
      </button>`).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => selectLab(b.dataset.lab)));
  }

  function setHighlight(hl, tip) {
    state.highlight = hl;
    document.querySelectorAll('.f-tok').forEach(el => {
      el.classList.toggle('is-hi', hl && el.dataset.hl === hl);
      el.classList.toggle('is-dim', hl && el.dataset.hl && el.dataset.hl !== hl);
    });
    const tipEl = document.getElementById('formulaTip');
    if (tipEl) {
      tipEl.textContent = tip || 'Hover or tap any colored symbol to highlight what it controls. Drag underlined numbers left or right to scrub live.';
    }
  }

  function renderFormulaBar() {
    const lab = getLab();
    const box = document.getElementById('mathFormulaBar');
    if (!box) return;
    box.innerHTML = lab.formula.map(tok => {
      if (tok.k === 'op') return `<span class="f-op">${tok.t}</span>`;
      const tipAttr = tok.tip ? tok.tip.replace(/"/g, '&quot;') : '';
      if (tok.k === 'sym') {
        return `<span class="f-tok f-col-${tok.col}" tabindex="0" data-hl="${tok.hl}" data-tip="${tipAttr}">${tok.t}</span>`;
      }
      if (tok.k === 'scrub') {
        const val = fmtParam(tok.key, state.params[tok.key]);
        return `<span class="f-tok f-scrub f-col-${tok.col}" tabindex="0" data-hl="${tok.hl}" data-key="${tok.key}" data-tip="${tipAttr}" data-val-key="${tok.key}">${tok.prefix}${val}${tok.suffix}</span>`;
      }
      return `<span class="f-tok f-col-${tok.col}" tabindex="0" data-hl="${tok.hl}" data-tip="${tipAttr}" data-computed="${tok.key}">0.00</span>`;
    }).join(' ');

    // Hover & focus highlighting
    box.querySelectorAll('.f-tok').forEach(el => {
      el.addEventListener('mouseenter', () => setHighlight(el.dataset.hl, el.dataset.tip));
      el.addEventListener('mouseleave', () => setHighlight(null, null));
      el.addEventListener('focus', () => setHighlight(el.dataset.hl, el.dataset.tip));
      el.addEventListener('blur', () => setHighlight(null, null));
    });

    // Inline horizontal drag-to-scrub on numeric formula tokens!
    box.querySelectorAll('.f-scrub').forEach(el => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        const key = el.dataset.key;
        const spec = (lab.params || []).find(p => p.key === key);
        if (!spec) return;
        const startX = e.clientX;
        const startVal = state.params[key];
        const span = spec.max - spec.min;
        setHighlight(el.dataset.hl, el.dataset.tip);
        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const raw = clamp(startVal + (dx / 180) * span, spec.min, spec.max);
          state.params[key] = Math.round(raw / spec.step) * spec.step;
          if (state.labId === 'euler' && key === 'theta') state.params.playing = false;
          syncControlValues();
        };
        const onUp = () => {
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          el.removeEventListener('pointercancel', onUp);
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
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
      document.querySelectorAll(`[data-computed="${k}"]`).forEach(el => {
        if (el.textContent !== v) el.textContent = v;
      });
    });
  }

  function runAction(id) {
    const lab = getLab();
    const p = state.params;
    if (id === 'reset') { selectLab(lab.id); return; }
    if (id === 'shrinkH') { state.anim.shrinkH = true; return; }
    if (id === 'cycleFn') { state.anim.intFnIdx = (state.anim.intFnIdx + 1) % INT_FNS.length; return; }
    if (id === 'refineN') { p.n = 2; state.anim.refineN = true; syncControlValues(); return; }
    if (id === 'buildTaylor') { p.n = 0; state.anim.buildTaylor = true; state.anim.taylorTimer = 0; syncControlValues(); return; }
    if (id === 'presetRot') { p.a = 0.71; p.b = -0.71; p.c = 0.71; p.d = 0.71; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'presetShear') { p.a = 1.0; p.b = 1.2; p.c = 0.0; p.d = 1.0; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'presetFlip') { p.a = -1.0; p.b = 0.3; p.c = 0.2; p.d = 1.0; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'presetZero') { p.a = 1.4; p.b = 0.7; p.c = 0.8; p.d = 0.4; state.anim.morph = 0; state.anim.morphing = true; syncControlValues(); return; }
    if (id === 'morphMatrix') { state.anim.morph = 0; state.anim.morphing = true; return; }
    if (id === 'eigSym') { p.a = 2.0; p.b = 0.7; p.c = 0.7; p.d = 1.0; syncControlValues(); return; }
    if (id === 'eigShear') { p.a = 1.5; p.b = 1.0; p.c = 0.0; p.d = 1.5; syncControlValues(); return; }
    if (id === 'eigRot') { p.a = 0.6; p.b = -0.8; p.c = 0.8; p.d = 0.6; syncControlValues(); return; }
    if (id === 'dotPerp') { p.ax = -0.2; p.ay = 2.4; p.bx = 2.4; p.by = 0.2; syncControlValues(); return; }
    if (id === 'dotOpp') { p.ax = -2.0; p.ay = -0.2; p.bx = 2.0; p.by = 0.2; syncControlValues(); return; }
    if (id === 'togglePlay') { p.playing = !p.playing; return; }
    if (id === 'eulerPi') { p.playing = false; p.r = 1.0; p.theta = Math.PI; syncControlValues(); return; }
    if (id === 'lapStable') { p.sigma = -0.7; p.omega = 5.0; syncControlValues(); return; }
    if (id === 'lapCrit') { p.sigma = -0.9; p.omega = 0.0; syncControlValues(); return; }
    if (id === 'lapMargin') { p.sigma = 0.0; p.omega = 5.0; syncControlValues(); return; }
    if (id === 'lapUnstable') { p.sigma = 0.55; p.omega = 5.0; syncControlValues(); return; }
    if (id === 'pluck') { state.anim.odeT = 0; return; }
    if (id === 'odeCrit') { p.c = parseFloat((2 * Math.sqrt(p.m * p.k)).toFixed(1)); state.anim.odeT = 0; syncControlValues(); return; }
    if (id === 'odeZero') { p.c = 0; state.anim.odeT = 0; syncControlValues(); return; }
    if (id === 'rollUp') { p.rollDir = 1; return; }
    if (id === 'rollDown') { p.rollDir = -1; return; }
    if (id === 'rollStop') { p.rollDir = 0; return; }
    if (id === 'dropSamples') {
      for (let i = 0; i < 50; i++) {
        const u1 = Math.max(1e-6, Math.random()), u2 = Math.random();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        state.anim.samples.push(p.mu + z * p.sigma);
      }
      if (state.anim.samples.length > 2000) state.anim.samples = state.anim.samples.slice(-2000);
      return;
    }
    if (id === 'clearSamples') { state.anim.samples = []; return; }
  }

  function renderViews() {
    const lab = getLab();
    const tEl = document.getElementById('labTitle');
    const sEl = document.getElementById('labSubtitle');
    const nEl = document.getElementById('labNumTag');
    const hEl = document.getElementById('labDragHint');
    if (nEl) nEl.textContent = `Module ${lab.num} of 12`;
    if (tEl) tEl.textContent = lab.title;
    if (sEl) sEl.textContent = lab.subtitle;
    if (hEl) hEl.textContent = lab.dragHint;

    const vSays = document.getElementById('viewSays');
    const vSees = document.getElementById('viewSees');
    const vBridge = document.getElementById('viewBridge');
    const vChal = document.getElementById('viewChallenge');
    if (vSays) vSays.textContent = lab.views.says;
    if (vSees) vSees.textContent = lab.views.sees;
    if (vBridge) vBridge.textContent = lab.views.bridge;
    if (vChal) vChal.textContent = lab.challenge;
  }

  function selectLab(id) {
    const lab = LABS.find(l => l.id === id);
    if (!lab) return;
    state.labId = id;
    state.params = { ...lab.defaults };
    state.highlight = null;
    state.dragHandle = null;
    state.anim.morph = 1; state.anim.morphing = false;
    state.anim.shrinkH = false; state.anim.refineN = false; state.anim.buildTaylor = false;
    state.anim.odeT = 0; state.anim.gradTrail = []; state.anim.samples = [];
    renderSidebar();
    renderViews();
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
      if (best) {
        state.dragHandle = best.id;
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const [lx, ly] = toLogical(e);
      if (!state.dragHandle) {
        const over = state.handles.some(h => Math.hypot(lx - h.x, ly - h.y) <= h.r);
        canvas.style.cursor = over ? 'grab' : 'default';
        return;
      }
      canvas.style.cursor = 'grabbing';
      const p = state.params, m = activeMap;
      const dh = state.dragHandle;

      if (dh === 'deriv_x') p.x = clamp(m.xMin + ((lx - m.rTop.x) / m.rTop.w) * (m.xMax - m.xMin), -2.4, 2.4);
      else if (dh === 'deriv_xh') {
        const x2 = clamp(m.xMin + ((lx - m.rTop.x) / m.rTop.w) * (m.xMax - m.xMin), -3.2, 3.2);
        p.h = clamp(x2 - p.x, -1.8, 1.8);
      } else if (dh === 'int_a') p.a = clamp(m.xMin + ((lx - m.rTop.x) / m.rTop.w) * (m.xMax - m.xMin), -3.0, 2.8);
      else if (dh === 'int_b') p.b = clamp(m.xMin + ((lx - m.rTop.x) / m.rTop.w) * (m.xMax - m.xMin), -2.8, 3.0);
      else if (dh === 'tay_a') p.a = clamp(m.xMin + ((lx - m.rect.x) / m.rect.w) * (m.xMax - m.xMin), -2.0, 2.0);
      else if (dh === 'mat_i') { p.a = clamp((lx - m.cx) / m.sc, -2.4, 2.4); p.c = clamp((m.cy - ly) / m.sc, -2.4, 2.4); state.anim.morph = 1; state.anim.morphing = false; }
      else if (dh === 'mat_j') { p.b = clamp((lx - m.cx) / m.sc, -2.4, 2.4); p.d = clamp((m.cy - ly) / m.sc, -2.4, 2.4); state.anim.morph = 1; state.anim.morphing = false; }
      else if (dh === 'eig_u') { p.ux = (lx - m.cx) / m.sc; p.uy = (m.cy - ly) / m.sc; }
      else if (dh === 'dot_a') { p.ax = clamp((lx - m.cx) / m.sc, -3.0, 3.0); p.ay = clamp((m.cy - ly) / m.sc, -3.0, 3.0); }
      else if (dh === 'dot_b') { p.bx = clamp((lx - m.cx) / m.sc, -3.0, 3.0); p.by = clamp((m.cy - ly) / m.sc, -3.0, 3.0); }
      else if (dh === 'eul_pt') {
        p.playing = false;
        let ang = Math.atan2(m.cy - ly, lx - m.cx);
        if (ang < 0) ang += Math.PI * 2;
        p.theta = ang;
        p.r = clamp(Math.hypot(lx - m.cx, m.cy - ly) / m.sc, 0.4, 1.4);
      } else if (dh === 'lap_pole') {
        p.sigma = clamp(m.xMin + ((lx - m.rS.x) / m.rS.w) * (m.xMax - m.xMin), -2.0, 1.4);
        p.omega = clamp(Math.abs(m.yMax - ((ly - m.rS.y) / m.rS.h) * (m.yMax - m.yMin)), 0, 10.0);
      } else if (dh === 'grad_pt') {
        p.rollDir = 0; state.anim.gradTrail = [];
        p.px = clamp(-2.5 + ((lx - m.rMap.x) / m.rMap.w) * 5.0, -2.2, 2.2);
        p.py = clamp(2.5 - ((ly - m.rMap.y) / m.rMap.h) * 5.0, -2.2, 2.2);
      } else if (dh === 'gau_x1') p.x1 = clamp(m.xMin + ((lx - m.rTop.x) / m.rTop.w) * (m.xMax - m.xMin), -3.8, 3.6);
      else if (dh === 'gau_x2') p.x2 = clamp(m.xMin + ((lx - m.rTop.x) / m.rTop.w) * (m.xMax - m.xMin), -3.6, 3.8);

      syncControlValues();
    });

    const endDrag = () => { state.dragHandle = null; canvas.style.cursor = 'default'; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  /* ---------- Main Loop ---------- */
  function init() {
    const canvas = document.getElementById('mathCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bindCanvas(canvas);
    renderCategories();
    selectLab('matrix');

    function frame() {
      if (!document.hidden) {
        const P = pal();
        state.handles = [];
        ctx.fillStyle = P.bg;
        ctx.fillRect(0, 0, W, H);
        const fn = DRAWERS[state.labId];
        if (fn) fn(ctx, P);
        syncComputed();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  return { init, selectLab, count: LABS.length };
})();
