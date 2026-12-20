/* ============================================================================
 * kapushenoy.com/fem — ANSYS Diagnostics Library & Live 2D vs 3D Mesh Dissector
 * Exports window.FEMMeshTheory:
 *   1. compute2DMeshQuality(mesh)
 *   2. compute3DMeshQuality(mesh)
 *   3. renderElementTheoryCard(containerEl, info)
 *   4. renderConvergenceChart(canvasEl, points, opts)
 *   5. renderPathStressChart(canvasEl, samples, opts)
 *   6. renderQualityHistogram(canvasEl, qualityStats)
 *   7. renderSolverConsole(containerEl, logLines, summary)
 *   8. initMeshCompare(hostElOrId)
 *
 * Design System: Geist + Geist Mono, flat B4 surfaces, full perimeter borders,
 * Day Mode & Obsidian Night Mode (#000000/#181818/#1F1F1F/#272727/#313131).
 * ============================================================================ */

(function (global) {
  'use strict';

  /* ---------- Theme, Palette & Formatting Utilities ---------- */
  const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, sans-serif";
  const FONT_MONO = "'Geist Mono', ui-monospace, monospace";
  const SQRT3 = Math.sqrt(3);
  const SQRT2 = Math.sqrt(2);
  const GP = 1 / SQRT3;

  const HEX_SIGNS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
  ];
  const HEX_GAUSS = [
    [-GP, -GP, -GP], [GP, -GP, -GP], [GP, GP, -GP], [-GP, GP, -GP],
    [-GP, -GP,  GP], [GP, -GP,  GP], [GP, GP,  GP], [-GP, GP,  GP]
  ];
  const HEX_EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  const HEX_FACES = [
    [0, 3, 2, 1], [4, 5, 6, 7],
    [0, 1, 5, 4], [3, 7, 6, 2],
    [0, 4, 7, 3], [1, 2, 6, 5]
  ];
  const TET_EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  const TET_FACES = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]];
  const TET_EVEN = [
    [0, 1, 2, 5], [0, 2, 3, 7], [0, 5, 7, 4], [2, 5, 7, 6], [0, 2, 5, 7]
  ];
  const TET_ODD = [
    [1, 2, 3, 6], [1, 3, 0, 4], [1, 6, 4, 5], [3, 6, 4, 7], [1, 3, 6, 4]
  ];

  function isDark() {
    try {
      return !!(global.document && global.document.documentElement &&
        global.document.documentElement.dataset &&
        global.document.documentElement.dataset.theme === 'dark');
    } catch (_) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function getPalette() {
    if (isDark()) {
      return {
        dark: true,
        bg: '#181818',
        bgWell: '#000000',
        surface: '#181818',
        elevated: '#1F1F1F',
        interactive: '#272727',
        border: '#272727',
        borderStrong: '#313131',
        grid: 'rgba(255, 255, 255, 0.07)',
        axis: '#52525B',
        ink: '#F5F5F5',
        muted: '#A1A1AA',
        subtle: '#71717A',
        cobalt: '#60A5FA',
        cobaltSoft: 'rgba(96, 165, 250, 0.14)',
        teal: '#2DD4BF',
        tealSoft: 'rgba(45, 212, 191, 0.14)',
        emerald: '#34D399',
        emeraldSoft: 'rgba(52, 211, 153, 0.14)',
        amber: '#FBBF24',
        amberSoft: 'rgba(251, 191, 36, 0.15)',
        coral: '#FB7185',
        coralSoft: 'rgba(251, 113, 133, 0.15)',
        orange: '#FB923C',
        wire: 'rgba(245, 245, 245, 0.50)',
        wireDim: 'rgba(161, 161, 170, 0.28)',
        ghost: 'rgba(161, 161, 170, 0.30)',
        clampFill: '#272727',
        clampStroke: '#71717A',
        inactiveElem: '#272727',
        pillTextOnSolid: '#000000'
      };
    }
    return {
      dark: false,
      bg: '#FFFFFF',
      bgWell: '#FAFAFA',
      surface: '#FFFFFF',
      elevated: '#F4F4F5',
      interactive: '#F4F4F5',
      border: '#E4E4E7',
      borderStrong: '#D4D4D8',
      grid: 'rgba(10, 10, 10, 0.065)',
      axis: '#A1A1AA',
      ink: '#0A0A0A',
      muted: '#52525B',
      subtle: '#71717A',
      cobalt: '#1D4ED8',
      cobaltSoft: 'rgba(29, 78, 216, 0.10)',
      teal: '#0D9488',
      tealSoft: 'rgba(13, 148, 136, 0.10)',
      emerald: '#059669',
      emeraldSoft: 'rgba(5, 150, 105, 0.11)',
      amber: '#D97706',
      amberSoft: 'rgba(217, 119, 6, 0.12)',
      coral: '#E11D48',
      coralSoft: 'rgba(225, 29, 72, 0.11)',
      orange: '#EA580C',
      wire: 'rgba(10, 10, 10, 0.62)',
      wireDim: 'rgba(82, 82, 91, 0.30)',
      ghost: 'rgba(82, 82, 91, 0.28)',
      clampFill: '#E4E4E7',
      clampStroke: '#52525B',
      inactiveElem: '#E4E4E7',
      pillTextOnSolid: '#FFFFFF'
    };
  }

  function escHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val, digits) {
    if (typeof val === 'string') return val;
    if (val === null || val === undefined || !isFinite(val)) return '—';
    const d = digits === undefined ? 2 : digits;
    return Number(val).toFixed(d);
  }

  function fmtSci(val) {
    if (val === null || val === undefined || !isFinite(val)) return '—';
    const abs = Math.abs(val);
    if (abs === 0) return '0.00e+0';
    if (abs >= 0.01 && abs < 10000) return abs < 1 ? val.toFixed(3) : val.toFixed(2);
    return val.toExponential(2);
  }

  function fmtEnergy(joules) {
    if (joules === null || joules === undefined || !isFinite(joules)) return '—';
    const abs = Math.abs(joules);
    if (abs === 0) return '0.000 J';
    if (abs < 1e-3) return (joules * 1e6).toFixed(2) + ' uJ';
    if (abs < 1) return (joules * 1e3).toFixed(3) + ' mJ';
    return joules.toFixed(3) + ' J';
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function niceCeiling(maxVal) {
    if (!isFinite(maxVal) || maxVal <= 0) return 10;
    const exp = Math.floor(Math.log10(maxVal));
    const pow = Math.pow(10, exp);
    const frac = maxVal / pow;
    let nice;
    if (frac <= 1.2) nice = 1.2;
    else if (frac <= 1.5) nice = 1.5;
    else if (frac <= 2.0) nice = 2.0;
    else if (frac <= 2.5) nice = 2.5;
    else if (frac <= 3.0) nice = 3.0;
    else if (frac <= 4.0) nice = 4.0;
    else if (frac <= 5.0) nice = 5.0;
    else if (frac <= 6.0) nice = 6.0;
    else if (frac <= 8.0) nice = 8.0;
    else nice = 10.0;
    return nice * pow;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function topRoundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  /* Scientific flat colormap (Deep Blue -> Teal -> Emerald -> Amber -> Crimson) */
  function stressColorRGB(t, dark) {
    const c = clamp(t, 0, 1);
    const stops = dark
      ? [
          [37, 99, 235],
          [6, 182, 212],
          [16, 185, 129],
          [245, 158, 11],
          [239, 68, 68]
        ]
      : [
          [29, 78, 216],
          [8, 145, 178],
          [5, 150, 105],
          [217, 119, 6],
          [220, 38, 38]
        ];
    const scaled = c * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const a = stops[idx];
    const b = stops[idx + 1];
    return [
      Math.round(lerp(a[0], b[0], frac)),
      Math.round(lerp(a[1], b[1], frac)),
      Math.round(lerp(a[2], b[2], frac))
    ];
  }

  function rgbStr(rgb, shade, alpha) {
    const s = shade === undefined ? 1 : shade;
    const r = clamp(Math.round(rgb[0] * s), 0, 255);
    const g = clamp(Math.round(rgb[1] * s), 0, 255);
    const b = clamp(Math.round(rgb[2] * s), 0, 255);
    if (alpha !== undefined && alpha < 1) {
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- Shared Stylesheet Injection (Base Defaults) ---------- */
  let stylesInjected = false;
  function ensureBaseStyles() {
    if (stylesInjected) return;
    if (!global.document || !global.document.head) return;
    if (global.document.getElementById('fem-mesh-theory-styles')) {
      stylesInjected = true;
      return;
    }
    const style = global.document.createElement('style');
    style.id = 'fem-mesh-theory-styles';
    style.textContent = [
      '.mt-card,.solver-console,.mc-shell{font-family:var(--font-sans,' + FONT_SANS + ');color:var(--ink,#0A0A0A);box-sizing:border-box;max-width:100%;}',
      '.mt-card *,.solver-console *,.mc-shell *{box-sizing:border-box;}',
      '.mt-card{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;}',
      '.mt-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.mt-head-left{display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.mt-eyebrow{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--cobalt,#1D4ED8);}',
      '.mt-title{font-size:16px;line-height:24px;font-weight:600;color:var(--ink,#0A0A0A);margin:0;text-wrap:balance;}',
      '.mt-badges{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.mt-badge{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;padding:2px 8px;border-radius:6px;border:1px solid var(--border,rgba(0,0,0,0.09));background:var(--surface-elevated,#F4F4F5);color:var(--ink,#0A0A0A);white-space:nowrap;}',
      '.mt-badge.cobalt{background:var(--cobalt,#1D4ED8);border-color:var(--cobalt,#1D4ED8);color:var(--surface,#FFFFFF);}',
      '.mt-badge.teal{background:var(--teal,#0D9488);border-color:var(--teal,#0D9488);color:var(--surface,#FFFFFF);}',
      '.mt-badge.emerald{background:var(--emerald,#059669);border-color:var(--emerald,#059669);color:var(--surface,#FFFFFF);}',
      '.mt-badge.amber{background:var(--amber,#D97706);border-color:var(--amber,#D97706);color:var(--surface,#FFFFFF);}',
      '.mt-badge.coral{background:var(--coral,#E11D48);border-color:var(--coral,#E11D48);color:var(--surface,#FFFFFF);}',
      '.mt-empty-msg{margin:0;font-size:14px;line-height:20px;color:var(--muted,#52525B);text-wrap:pretty;}',
      '.mt-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}',
      '.mt-box{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.mt-box-title{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:var(--subtle,#71717A);margin:0;}',
      '.mt-kv{display:flex;flex-direction:column;gap:4px;font-size:12px;line-height:16px;}',
      '.mt-kv-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;min-width:0;}',
      '.mt-kv-k{color:var(--muted,#52525B);font-weight:500;flex-shrink:0;}',
      '.mt-kv-v{font-family:var(--font-mono,' + FONT_MONO + ');font-weight:600;color:var(--ink,#0A0A0A);text-align:right;overflow-wrap:anywhere;}',
      '.mt-eq{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;padding:8px;border-radius:6px;background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));color:var(--ink,#0A0A0A);overflow-wrap:anywhere;}',
      '.mt-lines{display:flex;flex-direction:column;gap:4px;font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;color:var(--ink,#0A0A0A);}',
      '.mt-line-item{overflow-wrap:anywhere;}',
      '.mt-stress-foot{display:flex;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid var(--border,rgba(0,0,0,0.085));margin-top:auto;}',
      '.mt-stress-kpi{display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.mt-stress-kpi span{font-size:12px;line-height:16px;color:var(--muted,#52525B);}',
      '.mt-stress-kpi strong{font-family:var(--font-mono,' + FONT_MONO + ');font-size:14px;line-height:20px;font-weight:600;color:var(--ink,#0A0A0A);}',
      '.mt-insight{background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:12px;font-size:14px;line-height:20px;color:var(--ink,#0A0A0A);text-wrap:pretty;}',
      '.mt-insight strong{font-weight:600;color:var(--cobalt,#1D4ED8);margin-right:4px;}',

      '.solver-console{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;}',
      '.sc-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.sc-title{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--muted,#52525B);}',
      '.sc-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;}',
      '.sc-kpi{background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:8px 12px;display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.sc-kpi-label{font-size:12px;line-height:16px;color:var(--muted,#52525B);font-weight:500;}',
      '.sc-kpi-val{font-family:var(--font-mono,' + FONT_MONO + ');font-size:14px;line-height:20px;font-weight:600;color:var(--ink,#0A0A0A);overflow-wrap:anywhere;}',
      '.sc-lines{background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:12px;max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;}',
      '.sc-line{display:flex;align-items:baseline;gap:8px;color:var(--ink,#0A0A0A);overflow-wrap:anywhere;}',
      '.sc-ts{color:var(--muted,#52525B);flex-shrink:0;}',
      '.sc-stage{font-weight:600;color:var(--cobalt,#1D4ED8);flex-shrink:0;}',
      '.sc-msg{color:var(--ink,#0A0A0A);min-width:0;overflow-wrap:anywhere;}',
      '.sc-line.is-ok .sc-stage{color:var(--emerald,#059669);}',
      '.sc-line.is-warn .sc-stage{color:var(--amber,#D97706);}',
      '.sc-line.is-err .sc-stage{color:var(--coral,#E11D48);}',

      '.mc-shell{display:flex;flex-direction:column;gap:16px;}',
      '.mc-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;}',
      '.mc-head-copy{display:flex;flex-direction:column;gap:4px;max-width:680px;}',
      '.mc-h2{font-size:24px;line-height:32px;font-weight:600;color:var(--ink,#0A0A0A);margin:0;letter-spacing:-0.015em;text-wrap:balance;}',
      '.mc-sub{font-size:14px;line-height:20px;color:var(--muted,#52525B);margin:0;text-wrap:pretty;}',
      '.mc-controls{display:flex;flex-direction:column;gap:12px;background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:12px;padding:12px;}',
      '.mc-ctrl-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;width:100%;flex:1 0 100%;}',
      '.mc-group{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;}',
      '.mc-label{font-size:12px;line-height:16px;font-weight:600;color:var(--muted,#52525B);white-space:nowrap;}',
      '.mc-val-mono{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;color:var(--ink,#0A0A0A);white-space:nowrap;}',
      '.mc-seg{display:inline-flex;background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:2px;gap:2px;flex-wrap:wrap;}',
      '.mc-seg-btn{font-family:var(--font-sans,' + FONT_SANS + ');font-size:12px;line-height:16px;font-weight:600;padding:4px 10px;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--muted,#52525B);cursor:pointer;transition:background-color 300ms cubic-bezier(0.22,1,0.36,1),color 300ms cubic-bezier(0.22,1,0.36,1),transform 200ms cubic-bezier(0.22,1,0.36,1);}',
      '.mc-seg-btn:hover{color:var(--ink,#0A0A0A);background:var(--surface-elevated,#F4F4F5);}',
      '.mc-seg-btn:active{transform:scale(0.98);}',
      '.mc-seg-btn:focus-visible,.mc-pill:focus-visible,.mc-range:focus-visible{outline:2px solid var(--cobalt,#1D4ED8);outline-offset:2px;}',
      '.mc-seg-btn.active{background:var(--cobalt,#1D4ED8);color:var(--surface,#FFFFFF);border-color:var(--cobalt,#1D4ED8);}',
      '.mc-range-wrap{display:flex;align-items:center;gap:8px;flex:1 1 200px;min-width:170px;}',
      '.mc-range{flex:1 1 auto;min-width:96px;accent-color:var(--cobalt,#1D4ED8);cursor:pointer;}',
      '.mc-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%;flex:1 0 100%;}',
      '.mc-pill{font-family:var(--font-sans,' + FONT_SANS + ');font-size:12px;line-height:16px;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface,#FFFFFF);color:var(--muted,#52525B);cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background-color 300ms cubic-bezier(0.22,1,0.36,1),color 300ms cubic-bezier(0.22,1,0.36,1),border-color 300ms cubic-bezier(0.22,1,0.36,1),transform 200ms cubic-bezier(0.22,1,0.36,1);}',
      '.mc-pill:hover{border-color:var(--cobalt,#1D4ED8);color:var(--ink,#0A0A0A);}',
      '.mc-pill:active{transform:scale(0.98);}',
      '.mc-pill.active{background:var(--cobalt,#1D4ED8);border-color:var(--cobalt,#1D4ED8);color:var(--surface,#FFFFFF);}',
      '.mc-pill-dot{width:6px;height:6px;border-radius:999px;background:currentColor;opacity:0.75;}',
      '.mc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:stretch;}',
      '.mc-pane{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.mc-pane-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.mc-pane-title{font-size:14px;line-height:20px;font-weight:600;color:var(--ink,#0A0A0A);margin:0;}',
      '.mc-pane-sub{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;color:var(--muted,#52525B);}',
      '.mc-canvas{width:100%;aspect-ratio:560/310;display:block;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface-elevated,#F4F4F5);touch-action:none;}',
      '.mc-canvas.is-3d{cursor:grab;}',
      '.mc-canvas.is-3d.is-dragging{cursor:grabbing;}',
      '.mc-pane-foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;color:var(--muted,#52525B);}',
      '.mc-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;}',
      '.mc-stat{background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;min-width:0;}',
      '.mc-stat-label{font-size:12px;line-height:16px;font-weight:600;color:var(--muted,#52525B);}',
      '.mc-stat-vals{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;color:var(--ink,#0A0A0A);display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere;}',
      '.mc-stat-2d{color:var(--cobalt,#1D4ED8);}',
      '.mc-stat-3d{color:var(--teal,#0D9488);}',
      '.mc-verdict{background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;}',
      '.mc-verdict.is-2d-ok{border-color:var(--emerald,#059669);}',
      '.mc-verdict.is-3d-warn{border-color:var(--amber,#D97706);}',
      '.mc-verdict.is-3d-req{border-color:var(--coral,#E11D48);}',
      '.mc-verdict-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;width:100%;}',
      '.mc-verdict-title{font-size:16px;line-height:24px;font-weight:600;color:var(--ink,#0A0A0A);margin:0;}',
      '.mc-verdict-body{font-size:14px;line-height:20px;color:var(--muted,#52525B);margin:0;text-wrap:pretty;}',
      'html[data-theme="dark"] .mt-card,html[data-theme="dark"] .solver-console,html[data-theme="dark"] .mc-pane{background:#181818;border-color:#272727;}',
      'html[data-theme="dark"] .mt-box,html[data-theme="dark"] .mt-insight,html[data-theme="dark"] .sc-kpi,html[data-theme="dark"] .sc-lines,html[data-theme="dark"] .mc-controls,html[data-theme="dark"] .mc-stat,html[data-theme="dark"] .mc-verdict{background:#1F1F1F;border-color:#272727;}',
      'html[data-theme="dark"] .mt-eq,html[data-theme="dark"] .mc-seg,html[data-theme="dark"] .mc-pill{background:#181818;border-color:#272727;}',
      'html[data-theme="dark"] .mc-canvas{background:#000000;border-color:#272727;}',
      'html[data-theme="dark"] .mc-seg-btn.active,html[data-theme="dark"] .mc-pill.active{background:#60A5FA;border-color:#60A5FA;color:#000000;}',
      '@media (max-width:960px){.mt-grid{grid-template-columns:1fr;}.mc-grid{grid-template-columns:1fr;}.mc-strip{grid-template-columns:repeat(2,minmax(0,1fr));}.sc-kpis{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '@media (max-width:520px){.mc-canvas{aspect-ratio:4/3;}.mc-strip{grid-template-columns:1fr;}.mt-card,.solver-console,.mc-pane{padding:12px;}.mc-h2{font-size:20px;line-height:28px;}}'
    ].join('\n');
    const head = global.document.head;
    if (head.firstChild) head.insertBefore(style, head.firstChild);
    else head.appendChild(style);
    stylesInjected = true;
  }

  /* ---------- High-DPI Canvas Management & Theme Auto-Redraw ---------- */
  const registeredCharts = [];

  function registerChartCanvas(canvasEl, drawFn) {
    if (!canvasEl) return;
    canvasEl.__mtRedraw = drawFn;
    if (registeredCharts.indexOf(canvasEl) === -1) {
      registeredCharts.push(canvasEl);
      if (typeof global.ResizeObserver === 'function') {
        try {
          const ro = new global.ResizeObserver(function () {
            if (!canvasEl.isConnected) return;
            const rect = canvasEl.getBoundingClientRect();
            if (rect.width < 40 || rect.height < 40) return;
            const key = Math.round(rect.width) + 'x' + Math.round(rect.height);
            if (canvasEl.__mtLastRectKey === key) return;
            canvasEl.__mtLastRectKey = key;
            if (typeof canvasEl.__mtRedraw === 'function') canvasEl.__mtRedraw();
          });
          ro.observe(canvasEl);
          canvasEl.__mtRO = ro;
        } catch (_) {
          // Safe fallback if ResizeObserver unavailable
        }
      }
    }
  }

  function setupHiDPICanvas(canvasEl, fallbackW, fallbackH) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function') return null;
    if (!canvasEl.__mtBaseW) {
      canvasEl.__mtBaseW = parseInt(canvasEl.getAttribute && canvasEl.getAttribute('width'), 10) || fallbackW || 520;
      canvasEl.__mtBaseH = parseInt(canvasEl.getAttribute && canvasEl.getAttribute('height'), 10) || fallbackH || 220;
    }
    const baseW = canvasEl.__mtBaseW;
    const baseH = canvasEl.__mtBaseH;
    let cssW = baseW;
    let cssH = baseH;
    if (typeof canvasEl.getBoundingClientRect === 'function') {
      const rect = canvasEl.getBoundingClientRect();
      if (rect && rect.width > 40) {
        cssW = Math.round(rect.width);
        cssH = rect.height > 40 ? Math.round(rect.height) : Math.max(180, Math.round(cssW * (baseH / baseW)));
      }
    }
    const dpr = clamp(global.devicePixelRatio || 1, 1, 2.5);
    const targetW = Math.max(1, Math.round(cssW * dpr));
    const targetH = Math.max(1, Math.round(cssH * dpr));
    if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
      canvasEl.width = targetW;
      canvasEl.height = targetH;
    }
    canvasEl.__mtLastRectKey = Math.round(cssW) + 'x' + Math.round(cssH);
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: cssW, h: cssH, dpr: dpr };
  }

  function redrawAllCharts() {
    for (let i = registeredCharts.length - 1; i >= 0; i--) {
      const c = registeredCharts[i];
      if (!c || (c.isConnected === false)) {
        registeredCharts.splice(i, 1);
        continue;
      }
      if (typeof c.__mtRedraw === 'function') {
        try { c.__mtRedraw(); } catch (_) {}
      }
    }
  }

  if (global.addEventListener) {
    global.addEventListener('ks-theme-change', redrawAllCharts);
  }

  /* ============================================================================
   * 1. compute2DMeshQuality(mesh)
   * ============================================================================ */
  function compute2DMeshQuality(mesh) {
    const nodes = (mesh && Array.isArray(mesh.nodes)) ? mesh.nodes : [];
    const rawElems = mesh
      ? (Array.isArray(mesh.elements) ? mesh.elements : (Array.isArray(mesh.tris) ? mesh.tris : []))
      : [];
    const nodeCount = nodes.length;
    const dofCount = nodeCount * 2;
    const bins = [0, 0, 0, 0, 0];

    if (!nodeCount || !rawElems.length) {
      return {
        perElem: [],
        minAR: 0, avgAR: 0, maxAR: 0,
        avgSkew: 0, maxSkew: 0,
        avgQuality: 0, minQuality: 0,
        elemCount: 0, nodeCount: nodeCount, dofCount: dofCount,
        bins: bins,
        verdict: 'Poor'
      };
    }

    const perElem = [];
    let minAR = Infinity, maxAR = 0, sumAR = 0;
    let sumSkew = 0, maxSkew = 0;
    let sumQuality = 0, minQuality = Infinity;

    for (let idx = 0; idx < rawElems.length; idx++) {
      const raw = rawElems[idx];
      const nIdx = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.nodes) ? raw.nodes : []);
      if (nIdx.length < 3) continue;
      const p0 = nodes[nIdx[0]];
      const p1 = nodes[nIdx[1]];
      const p2 = nodes[nIdx[2]];
      if (!p0 || !p1 || !p2) continue;

      let area, aspectRatio, minAngleDeg, skewness, quality;

      if (nIdx.length === 3) {
        const ax = p1.x - p0.x, ay = p1.y - p0.y;
        const bx = p2.x - p1.x, by = p2.y - p1.y;
        const cx = p0.x - p2.x, cy = p0.y - p2.y;
        const a = Math.hypot(ax, ay);
        const b = Math.hypot(bx, by);
        const c = Math.hypot(cx, cy);
        area = 0.5 * Math.abs((p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y));
        const s = 0.5 * (a + b + c);
        const sumSq = a * a + b * b + c * c;

        if (area < 1e-12 || a < 1e-12 || b < 1e-12 || c < 1e-12) {
          aspectRatio = 99;
          minAngleDeg = 0;
          skewness = 1;
          quality = 0;
        } else {
          const inR = area / s;
          const circumR = (a * b * c) / (4 * area);
          aspectRatio = Math.max(1.0, Math.min(99, circumR / (2 * inR)));

          const cos0 = clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1);
          const cos1 = clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1);
          const ang0 = Math.acos(cos0) * (180 / Math.PI);
          const ang1 = Math.acos(cos1) * (180 / Math.PI);
          const ang2 = Math.max(0, 180 - ang0 - ang1);
          minAngleDeg = Math.min(ang0, ang1, ang2);
          const maxAngleDeg = Math.max(ang0, ang1, ang2);

          skewness = clamp(Math.max((maxAngleDeg - 60) / 120, (60 - minAngleDeg) / 60), 0, 1);
          quality = clamp((4 * SQRT3 * area) / sumSq, 0, 1);
        }
      } else {
        // Fallback support for 4-node quads
        const p3 = nodes[nIdx[3]];
        if (!p3) continue;
        const pts = [p0, p1, p2, p3];
        area = 0.5 * Math.abs(
          (p0.x * p1.y - p1.x * p0.y) + (p1.x * p2.y - p2.x * p1.y) +
          (p2.x * p3.y - p3.x * p2.y) + (p3.x * p0.y - p0.x * p3.y)
        );
        const edges = [
          Math.hypot(p1.x - p0.x, p1.y - p0.y),
          Math.hypot(p2.x - p1.x, p2.y - p1.y),
          Math.hypot(p3.x - p2.x, p3.y - p2.y),
          Math.hypot(p0.x - p3.x, p0.y - p3.y)
        ];
        const eMin = Math.min.apply(null, edges);
        const eMax = Math.max.apply(null, edges);
        aspectRatio = eMin > 1e-12 ? clamp(eMax / eMin, 1, 99) : 99;
        let minAng = 180, maxAng = 0;
        for (let k = 0; k < 4; k++) {
          const prev = pts[(k + 3) % 4], cur = pts[k], next = pts[(k + 1) % 4];
          const v1x = prev.x - cur.x, v1y = prev.y - cur.y;
          const v2x = next.x - cur.x, v2y = next.y - cur.y;
          const den = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
          const ang = den > 1e-12 ? Math.acos(clamp((v1x * v2x + v1y * v2y) / den, -1, 1)) * (180 / Math.PI) : 0;
          if (ang < minAng) minAng = ang;
          if (ang > maxAng) maxAng = ang;
        }
        minAngleDeg = minAng;
        skewness = clamp(Math.max((maxAng - 90) / 90, (90 - minAng) / 90), 0, 1);
        const sumSq = edges[0] * edges[0] + edges[1] * edges[1] + edges[2] * edges[2] + edges[3] * edges[3];
        quality = sumSq > 1e-12 ? clamp((4 * area) / sumSq, 0, 1) : 0;
      }

      const bIdx = Math.min(4, Math.max(0, Math.floor(quality * 5)));
      bins[bIdx]++;

      perElem.push({
        id: idx,
        area: area,
        aspectRatio: aspectRatio,
        minAngleDeg: minAngleDeg,
        skewness: skewness,
        quality: quality
      });

      if (aspectRatio < minAR) minAR = aspectRatio;
      if (aspectRatio > maxAR) maxAR = aspectRatio;
      sumAR += aspectRatio;
      sumSkew += skewness;
      if (skewness > maxSkew) maxSkew = skewness;
      sumQuality += quality;
      if (quality < minQuality) minQuality = quality;
    }

    const elemCount = perElem.length;
    if (!elemCount) {
      return {
        perElem: [],
        minAR: 0, avgAR: 0, maxAR: 0,
        avgSkew: 0, maxSkew: 0,
        avgQuality: 0, minQuality: 0,
        elemCount: 0, nodeCount: nodeCount, dofCount: dofCount,
        bins: bins,
        verdict: 'Poor'
      };
    }

    const avgAR = sumAR / elemCount;
    const avgSkew = sumSkew / elemCount;
    const avgQuality = sumQuality / elemCount;
    const verdict = (avgQuality >= 0.70 && minQuality >= 0.35 && maxSkew <= 0.65)
      ? 'Good'
      : ((avgQuality >= 0.45 && minQuality >= 0.15) ? 'Acceptable' : 'Poor');

    return {
      perElem: perElem,
      minAR: minAR,
      avgAR: avgAR,
      maxAR: maxAR,
      avgSkew: avgSkew,
      maxSkew: maxSkew,
      avgQuality: avgQuality,
      minQuality: minQuality,
      elemCount: elemCount,
      nodeCount: nodeCount,
      dofCount: dofCount,
      bins: bins,
      verdict: verdict
    };
  }

  /* ============================================================================
   * 2. compute3DMeshQuality(mesh)
   * ============================================================================ */
  function vecSub(a, b) { return [a.x - b.x, a.y - b.y, a.z - b.z]; }
  function vecDist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
  function vecCross(u, v) {
    return [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0]
    ];
  }
  function vecDot(u, v) { return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; }
  function vecLen(u) { return Math.hypot(u[0], u[1], u[2]); }

  function hexDetJAt(pts, xi, eta, zeta) {
    let j00 = 0, j01 = 0, j02 = 0;
    let j10 = 0, j11 = 0, j12 = 0;
    let j20 = 0, j21 = 0, j22 = 0;
    for (let k = 0; k < 8; k++) {
      const s = HEX_SIGNS[k];
      const dxi = 0.125 * s[0] * (1 + s[1] * eta) * (1 + s[2] * zeta);
      const deta = 0.125 * s[1] * (1 + s[0] * xi) * (1 + s[2] * zeta);
      const dzeta = 0.125 * s[2] * (1 + s[0] * xi) * (1 + s[1] * eta);
      const p = pts[k];
      j00 += dxi * p.x;   j01 += dxi * p.y;   j02 += dxi * p.z;
      j10 += deta * p.x;  j11 += deta * p.y;  j12 += deta * p.z;
      j20 += dzeta * p.x; j21 += dzeta * p.y; j22 += dzeta * p.z;
    }
    return j00 * (j11 * j22 - j12 * j21) -
           j01 * (j10 * j22 - j12 * j20) +
           j02 * (j10 * j21 - j11 * j20);
  }

  function compute3DMeshQuality(mesh) {
    const nodes = (mesh && Array.isArray(mesh.nodes)) ? mesh.nodes : [];
    const rawElems = mesh
      ? (Array.isArray(mesh.elements) ? mesh.elements : (Array.isArray(mesh.hexes) ? mesh.hexes : []))
      : [];
    const nodeCount = nodes.length;
    const dofCount = nodeCount * 3;
    const bins = [0, 0, 0, 0, 0];

    if (!nodeCount || !rawElems.length) {
      return {
        perElem: [],
        minAR: 0, avgAR: 0, maxAR: 0,
        avgSkew: 0, maxSkew: 0,
        avgQuality: 0, minQuality: 0,
        elemCount: 0, nodeCount: nodeCount, dofCount: dofCount,
        elemTypeSummary: 'None',
        bins: bins,
        verdict: 'Poor'
      };
    }

    const perElem = [];
    let minAR = Infinity, maxAR = 0, sumAR = 0;
    let sumSkew = 0, maxSkew = 0;
    let sumQuality = 0, minQuality = Infinity;
    let hexCount = 0, tetCount = 0;
    let anyInvalidJ = false;

    for (let idx = 0; idx < rawElems.length; idx++) {
      const raw = rawElems[idx];
      const nIdx = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.nodes) ? raw.nodes : []);
      if (nIdx.length !== 8 && nIdx.length !== 4) continue;
      const rawType = (!Array.isArray(raw) && raw && raw.type) ? String(raw.type).toUpperCase() : '';
      const type = rawType === 'HEX8' || rawType === 'TET4' ? rawType : (nIdx.length === 8 ? 'HEX8' : 'TET4');

      const pts = [];
      let validNodes = true;
      for (let k = 0; k < nIdx.length; k++) {
        const pt = nodes[nIdx[k]];
        if (!pt) { validNodes = false; break; }
        pts.push(pt);
      }
      if (!validNodes) continue;

      let volume = 0, aspectRatio = 99, skewness = 1, quality = 0, minDetJPositive = false;

      if (type === 'HEX8' && pts.length === 8) {
        hexCount++;
        let sumAbsDet = 0, minAbsDet = Infinity, maxAbsDet = 0;
        let firstSign = 0, sameSign = true;
        for (let g = 0; g < 8; g++) {
          const gp = HEX_GAUSS[g];
          const dj = hexDetJAt(pts, gp[0], gp[1], gp[2]);
          const adj = Math.abs(dj);
          sumAbsDet += adj;
          if (adj < minAbsDet) minAbsDet = adj;
          if (adj > maxAbsDet) maxAbsDet = adj;
          if (adj > 1e-12) {
            const sgn = dj > 0 ? 1 : -1;
            if (firstSign === 0) firstSign = sgn;
            else if (sgn !== firstSign) sameSign = false;
          } else {
            sameSign = false;
          }
        }
        volume = sumAbsDet;
        minDetJPositive = sameSign && minAbsDet > 1e-12;

        // Principal spans along natural xi, eta, zeta directions
        const lx = 0.25 * (vecDist(pts[1], pts[0]) + vecDist(pts[2], pts[3]) + vecDist(pts[5], pts[4]) + vecDist(pts[6], pts[7]));
        const ly = 0.25 * (vecDist(pts[3], pts[0]) + vecDist(pts[2], pts[1]) + vecDist(pts[7], pts[4]) + vecDist(pts[6], pts[5]));
        const lz = 0.25 * (vecDist(pts[4], pts[0]) + vecDist(pts[5], pts[1]) + vecDist(pts[6], pts[2]) + vecDist(pts[7], pts[3]));
        const minL = Math.min(lx, ly, lz);
        const maxL = Math.max(lx, ly, lz);
        aspectRatio = minL > 1e-12 ? clamp(maxL / minL, 1, 99) : 99;

        // Center natural basis vectors for orthogonality check
        const eXi = [
          0.25 * ((pts[1].x - pts[0].x) + (pts[2].x - pts[3].x) + (pts[5].x - pts[4].x) + (pts[6].x - pts[7].x)),
          0.25 * ((pts[1].y - pts[0].y) + (pts[2].y - pts[3].y) + (pts[5].y - pts[4].y) + (pts[6].y - pts[7].y)),
          0.25 * ((pts[1].z - pts[0].z) + (pts[2].z - pts[3].z) + (pts[5].z - pts[4].z) + (pts[6].z - pts[7].z))
        ];
        const eEta = [
          0.25 * ((pts[3].x - pts[0].x) + (pts[2].x - pts[1].x) + (pts[7].x - pts[4].x) + (pts[6].x - pts[5].x)),
          0.25 * ((pts[3].y - pts[0].y) + (pts[2].y - pts[1].y) + (pts[7].y - pts[4].y) + (pts[6].y - pts[5].y)),
          0.25 * ((pts[3].z - pts[0].z) + (pts[2].z - pts[1].z) + (pts[7].z - pts[4].z) + (pts[6].z - pts[5].z))
        ];
        const eZeta = [
          0.25 * ((pts[4].x - pts[0].x) + (pts[5].x - pts[1].x) + (pts[6].x - pts[2].x) + (pts[7].x - pts[3].x)),
          0.25 * ((pts[4].y - pts[0].y) + (pts[5].y - pts[1].y) + (pts[6].y - pts[2].y) + (pts[7].y - pts[3].y)),
          0.25 * ((pts[4].z - pts[0].z) + (pts[5].z - pts[1].z) + (pts[6].z - pts[2].z) + (pts[7].z - pts[3].z))
        ];
        const nXi = vecLen(eXi), nEta = vecLen(eEta), nZeta = vecLen(eZeta);
        const c1 = (nXi > 1e-12 && nEta > 1e-12) ? Math.abs(vecDot(eXi, eEta) / (nXi * nEta)) : 1;
        const c2 = (nEta > 1e-12 && nZeta > 1e-12) ? Math.abs(vecDot(eEta, eZeta) / (nEta * nZeta)) : 1;
        const c3 = (nZeta > 1e-12 && nXi > 1e-12) ? Math.abs(vecDot(eZeta, eXi) / (nZeta * nXi)) : 1;
        const maxCos = clamp(Math.max(c1, c2, c3), 0, 1);
        const jRatio = maxAbsDet > 1e-12 ? clamp(minAbsDet / maxAbsDet, 0, 1) : 0;

        let sumSqEdges = 0;
        for (let e = 0; e < 12; e++) {
          const d = vecDist(pts[HEX_EDGES[e][0]], pts[HEX_EDGES[e][1]]);
          sumSqEdges += d * d;
        }
        const rms3 = Math.pow(sumSqEdges / 12, 1.5);
        skewness = minDetJPositive ? clamp(Math.max(maxCos, 1 - jRatio), 0, 1) : 1;
        quality = (minDetJPositive && rms3 > 1e-12)
          ? clamp((volume / rms3) * (1 - 0.5 * maxCos), 0, 1)
          : 0;
      } else {
        // TET4
        tetCount++;
        const e01 = vecSub(pts[1], pts[0]);
        const e02 = vecSub(pts[2], pts[0]);
        const e03 = vecSub(pts[3], pts[0]);
        const detJ = vecDot(e01, vecCross(e02, e03));
        volume = Math.abs(detJ) / 6;
        minDetJPositive = Math.abs(detJ) > 1e-12;

        let sumSqEdges = 0, maxEdge = 0;
        for (let e = 0; e < 6; e++) {
          const d = vecDist(pts[TET_EDGES[e][0]], pts[TET_EDGES[e][1]]);
          sumSqEdges += d * d;
          if (d > maxEdge) maxEdge = d;
        }
        // Total surface area of 4 triangular faces
        const f0 = 0.5 * vecLen(vecCross(e01, e02));
        const f1 = 0.5 * vecLen(vecCross(e01, e03));
        const f2 = 0.5 * vecLen(vecCross(e02, e03));
        const e12 = vecSub(pts[2], pts[1]);
        const e13 = vecSub(pts[3], pts[1]);
        const f3 = 0.5 * vecLen(vecCross(e12, e13));
        const surfArea = f0 + f1 + f2 + f3;

        if (!minDetJPositive || surfArea < 1e-12 || sumSqEdges < 1e-12) {
          aspectRatio = 99;
          skewness = 1;
          quality = 0;
        } else {
          const inR = (3 * volume) / surfArea;
          aspectRatio = clamp(maxEdge / (2 * Math.sqrt(6) * inR), 1, 99);
          const rms3 = Math.pow(sumSqEdges / 6, 1.5);
          quality = clamp((6 * SQRT2 * volume) / rms3, 0, 1);
          skewness = clamp(1 - quality, 0, 1);
        }
      }

      if (!minDetJPositive) anyInvalidJ = true;
      const bIdx = Math.min(4, Math.max(0, Math.floor(quality * 5)));
      bins[bIdx]++;

      perElem.push({
        id: idx,
        type: type,
        volume: volume,
        aspectRatio: aspectRatio,
        skewness: skewness,
        quality: quality,
        minDetJPositive: minDetJPositive
      });

      if (aspectRatio < minAR) minAR = aspectRatio;
      if (aspectRatio > maxAR) maxAR = aspectRatio;
      sumAR += aspectRatio;
      sumSkew += skewness;
      if (skewness > maxSkew) maxSkew = skewness;
      sumQuality += quality;
      if (quality < minQuality) minQuality = quality;
    }

    const elemCount = perElem.length;
    if (!elemCount) {
      return {
        perElem: [],
        minAR: 0, avgAR: 0, maxAR: 0,
        avgSkew: 0, maxSkew: 0,
        avgQuality: 0, minQuality: 0,
        elemCount: 0, nodeCount: nodeCount, dofCount: dofCount,
        elemTypeSummary: 'None',
        bins: bins,
        verdict: 'Poor'
      };
    }

    const avgAR = sumAR / elemCount;
    const avgSkew = sumSkew / elemCount;
    const avgQuality = sumQuality / elemCount;
    let elemTypeSummary = '';
    if (hexCount && tetCount) elemTypeSummary = hexCount + ' HEX8 · ' + tetCount + ' TET4';
    else if (hexCount) elemTypeSummary = hexCount + ' HEX8';
    else elemTypeSummary = tetCount + ' TET4';

    const verdict = (!anyInvalidJ && avgQuality >= 0.65 && minQuality >= 0.30)
      ? 'Good'
      : ((!anyInvalidJ && avgQuality >= 0.40 && minQuality >= 0.12) ? 'Acceptable' : 'Poor');

    return {
      perElem: perElem,
      minAR: minAR,
      avgAR: avgAR,
      maxAR: maxAR,
      avgSkew: avgSkew,
      maxSkew: maxSkew,
      avgQuality: avgQuality,
      minQuality: minQuality,
      elemCount: elemCount,
      nodeCount: nodeCount,
      dofCount: dofCount,
      elemTypeSummary: elemTypeSummary,
      bins: bins,
      verdict: verdict
    };
  }

  /* ============================================================================
   * 3. renderElementTheoryCard(containerEl, info)
   * ============================================================================ */
  function renderElementTheoryCard(containerEl, info) {
    if (!containerEl) return;
    ensureBaseStyles();

    if (!info) {
      containerEl.innerHTML =
        '<div class="mt-card mt-empty-card">' +
          '<div class="mt-head">' +
            '<div class="mt-head-left">' +
              '<span class="mt-eyebrow">Inside This Element · Live Mesh Theory Lens</span>' +
              '<h4 class="mt-title">Select any element to dissect its finite element equations</h4>' +
            '</div>' +
            '<div class="mt-badges"><span class="mt-badge cobalt">Interactive Lens</span></div>' +
          '</div>' +
          '<p class="mt-empty-msg">Hover or click any element in the live viewport above to inspect its exact nodes, DOFs, shape functions, Gauss points, and stress equations in real time.</p>' +
        '</div>';
      return;
    }

    const dim = info.dim === '3D' ? '3D' : '2D';
    const elemId = info.elemId !== undefined && info.elemId !== null ? info.elemId : '—';
    const elemType = info.elemType || (dim === '3D' ? 'HEX8 Brick' : 'CST Triangle (T3)');
    const analysisLabel = info.analysisLabel || (dim === '3D' ? '3D Solid Elasticity' : '2D Plane Stress');
    const nodeIds = Array.isArray(info.nodeIds) ? info.nodeIds : [];
    const dofPerNode = info.dofPerNode || (dim === '3D' ? 3 : 2);
    const dofLabels = info.dofLabels || (dim === '3D' ? 'u_x, u_y, u_z' : 'u_x, u_y');
    const totalElemDofs = nodeIds.length * dofPerNode;
    const gaussCount = info.gaussCount !== undefined ? info.gaussCount : (dim === '3D' && elemType.indexOf('HEX') !== -1 ? 8 : 1);
    const areaOrVolLabel = info.areaOrVolLabel || (dim === '3D' ? 'Volume' : 'Area');
    const areaOrVolVal = typeof info.areaOrVolVal === 'number'
      ? info.areaOrVolVal.toFixed(2) + (dim === '3D' ? ' mm³' : ' mm²')
      : (info.areaOrVolVal || '—');
    const arStr = fmtNum(info.aspectRatio, 2);
    const skewStr = fmtNum(info.skewness, 2);
    const vmVal = typeof info.vmStressMPa === 'number' ? info.vmStressMPa.toFixed(2) + ' MPa' : (info.vmStressMPa || '—');
    const fosNum = typeof info.fos === 'number' ? info.fos : parseFloat(info.fos);
    const fosStr = isFinite(fosNum) ? (fosNum > 99 ? '> 99×' : fosNum.toFixed(2) + '×') : (info.fos || '—');
    const fosTone = !isFinite(fosNum) ? 'cobalt' : (fosNum >= 2.0 ? 'emerald' : (fosNum >= 1.0 ? 'amber' : 'coral'));

    const nodeListStr = nodeIds.length
      ? '[' + nodeIds.map(function (id) {
          const s = String(id);
          return s.charAt(0) === 'N' ? s : ('N' + s);
        }).join(', ') + ']'
      : '—';

    const shapeFormula = info.shapeFormula || (
      dim === '3D'
        ? (nodeIds.length === 8
            ? 'N_i(ξ,η,ζ) = (1/8)(1 + ξ_iξ)(1 + η_iη)(1 + ζ_iζ)  [trilinear 3D]'
            : 'N_i(L_1..L_4) = L_i  [linear tetrahedral volume coordinates]')
        : 'u(x,y) = N₁u₁ + N₂u₂ + N₃u₃  [linear CST, constant strain]'
    );

    const strainLines = Array.isArray(info.strainLines) && info.strainLines.length
      ? info.strainLines
      : (dim === '3D' ? ['ε_x, ε_y, ε_z, γ_xy, γ_yz, γ_zx (solve to populate)'] : ['ε_x, ε_y, γ_xy (solve to populate)']);
    const stressLines = Array.isArray(info.stressLines) && info.stressLines.length
      ? info.stressLines
      : (dim === '3D' ? ['σ_x, σ_y, σ_z, τ_xy, τ_yz, τ_zx (solve to populate)'] : ['σ_x, σ_y, τ_xy (solve to populate)']);

    const whyInsight = info.whyInsight || (
      dim === '3D'
        ? 'Each 3D solid node carries 3 translations (u_x, u_y, u_z) so the element resolves full 6 component triaxial stress and through thickness deformation.'
        : 'Each 2D surface node carries 2 in plane translations (u_x, u_y), evaluating constant strain across the triangle while assuming thickness behavior analytically.'
    );

    const gaussDesc = gaussCount === 8 ? '8 pts (2×2×2 internal)' : (gaussCount + (gaussCount === 1 ? ' pt (centroid)' : ' pts'));

    containerEl.innerHTML =
      '<div class="mt-card">' +
        '<div class="mt-head">' +
          '<div class="mt-head-left">' +
            '<span class="mt-eyebrow">Inside This Element · Live Mesh Theory Lens</span>' +
            '<h4 class="mt-title">Element #' + escHtml(elemId) + ' · ' + escHtml(elemType) + '</h4>' +
          '</div>' +
          '<div class="mt-badges">' +
            '<span class="mt-badge ' + (dim === '3D' ? 'teal' : 'cobalt') + '">' + escHtml(dim) + '</span>' +
            '<span class="mt-badge">' + escHtml(analysisLabel) + '</span>' +
            '<span class="mt-badge ' + fosTone + '">σ_vm ' + escHtml(vmVal) + ' · FoS ' + escHtml(fosStr) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="mt-grid">' +
          '<div class="mt-box">' +
            '<h5 class="mt-box-title">Topology &amp; Kinematics</h5>' +
            '<div class="mt-kv">' +
              '<div class="mt-kv-row"><span class="mt-kv-k">Nodes</span><span class="mt-kv-v">' + escHtml(nodeListStr) + '</span></div>' +
              '<div class="mt-kv-row"><span class="mt-kv-k">Element DOFs</span><span class="mt-kv-v">' + escHtml(totalElemDofs + ' (' + dofLabels + ')') + '</span></div>' +
              '<div class="mt-kv-row"><span class="mt-kv-k">Gauss Points</span><span class="mt-kv-v">' + escHtml(gaussDesc) + '</span></div>' +
              '<div class="mt-kv-row"><span class="mt-kv-k">' + escHtml(areaOrVolLabel) + '</span><span class="mt-kv-v">' + escHtml(areaOrVolVal) + '</span></div>' +
              '<div class="mt-kv-row"><span class="mt-kv-k">Quality</span><span class="mt-kv-v">AR ' + escHtml(arStr) + ' · Skew ' + escHtml(skewStr) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="mt-box">' +
            '<h5 class="mt-box-title">Shape Function &amp; Strain {ε} = [B]{u}</h5>' +
            '<div class="mt-eq">' + escHtml(shapeFormula) + '</div>' +
            '<div class="mt-lines">' +
              strainLines.map(function (ln) { return '<div class="mt-line-item">' + escHtml(ln) + '</div>'; }).join('') +
            '</div>' +
          '</div>' +
          '<div class="mt-box">' +
            '<h5 class="mt-box-title">Constitutive Stress {σ} = [D]{ε}</h5>' +
            '<div class="mt-lines">' +
              stressLines.map(function (ln) { return '<div class="mt-line-item">' + escHtml(ln) + '</div>'; }).join('') +
            '</div>' +
            '<div class="mt-stress-foot">' +
              '<div class="mt-stress-kpi"><span>Von Mises σ_vm</span><strong>' + escHtml(vmVal) + '</strong></div>' +
              '<div class="mt-stress-kpi"><span>Safety Factor</span><strong>' + escHtml(fosStr) + '</strong></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mt-insight"><strong>Mesh Theory Insight:</strong>' + escHtml(whyInsight) + '</div>' +
      '</div>';
  }

  /* ============================================================================
   * 4. renderConvergenceChart(canvasEl, points, opts)
   * ============================================================================ */
  function renderConvergenceChart(canvasEl, points, opts) {
    if (!canvasEl) return;
    const draw = function () {
      const setup = setupHiDPICanvas(canvasEl, 540, 220);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();

      // Flat B4 background + full perimeter border
      ctx.fillStyle = P.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

      const title = (opts && opts.title) || 'h Refinement Mesh Convergence';

      if (!Array.isArray(points) || points.length === 0) {
        ctx.fillStyle = P.ink;
        ctx.font = '600 12px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(title, 16, 12);

        // Subtle inner dashed placeholder frame
        ctx.save();
        ctx.strokeStyle = P.borderStrong;
        ctx.setLineDash([4, 4]);
        roundRectPath(ctx, 16, 38, w - 32, h - 54, 8);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = P.muted;
        ctx.font = '500 12px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const msg = 'Click Run Mesh Convergence Study to sweep Coarse -> Medium -> Fine meshes';
        ctx.fillText(msg, w * 0.5, 38 + (h - 54) * 0.5, w - 56);
        return;
      }

      const validPts = points.filter(function (p) { return p && isFinite(p.elems) && isFinite(p.vmMax); });
      if (!validPts.length) return;

      // Top header + convergence status pill
      ctx.fillStyle = P.ink;
      ctx.font = '600 12px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 16, 20);

      if (validPts.length >= 2) {
        const prev = validPts[validPts.length - 2].vmMax;
        const curr = validPts[validPts.length - 1].vmMax;
        const deltaPct = Math.abs(prev) > 1e-9 ? (Math.abs(curr - prev) / Math.abs(prev)) * 100 : 0;
        const converged = deltaPct < 2.0;
        const pillLabel = converged
          ? 'CONVERGED (< 2% delta)'
          : ('CONVERGING (delta ' + deltaPct.toFixed(1) + '%)');

        ctx.font = '600 11px ' + FONT_MONO;
        const tw = ctx.measureText(pillLabel).width;
        const pw = tw + 16;
        const ph = 20;
        const px = w - 14 - pw;
        const py = 10;

        roundRectPath(ctx, px, py, pw, ph, 6);
        ctx.fillStyle = converged ? P.emeraldSoft : P.amberSoft;
        ctx.fill();
        ctx.strokeStyle = converged ? P.emerald : P.amber;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = converged ? P.emerald : P.amber;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillLabel, px + pw * 0.5, py + ph * 0.5 + 0.5);
      }

      const padL = 56, padR = 24, padT = 42, padB = 46;
      const plotW = Math.max(80, w - padL - padR);
      const plotH = Math.max(60, h - padT - padB);

      const vmVals = validPts.map(function (p) { return p.vmMax; });
      const vmMinRaw = Math.min.apply(null, vmVals);
      const vmMaxRaw = Math.max.apply(null, vmVals);
      const yMin = vmMaxRaw > 0 ? Math.max(0, Math.floor((vmMinRaw * 0.78) / 5) * 5) : 0;
      const yMax = Math.max(yMin + 1, niceCeiling(vmMaxRaw * 1.14));

      const elemVals = validPts.map(function (p) { return p.elems; });
      const eMin = Math.min.apply(null, elemVals);
      const eMax = Math.max.apply(null, elemVals);
      const eSpan = eMax - eMin;

      function xOf(pt, idx) {
        if (validPts.length === 1) return padL + plotW * 0.5;
        if (eSpan < 1e-6) return padL + (idx / (validPts.length - 1)) * plotW;
        return padL + 14 + ((pt.elems - eMin) / eSpan) * (plotW - 28);
      }
      function yOf(vm) {
        return padT + plotH - clamp((vm - yMin) / (yMax - yMin), 0, 1) * plotH;
      }

      // Horizontal gridlines & Y ticks
      const yTicks = 4;
      ctx.font = '500 10px ' + FONT_MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= yTicks; i++) {
        const frac = i / yTicks;
        const val = yMin + frac * (yMax - yMin);
        const yy = padT + plotH - frac * plotH;

        ctx.strokeStyle = i === 0 ? P.axis : P.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, yy);
        ctx.lineTo(padL + plotW, yy);
        ctx.stroke();

        ctx.fillStyle = P.muted;
        ctx.fillText(val >= 100 ? val.toFixed(0) : val.toFixed(1), padL - 7, yy);
      }

      // Y-axis left line & rotated label
      ctx.strokeStyle = P.axis;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.stroke();

      ctx.save();
      ctx.translate(14, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = P.muted;
      ctx.font = '600 10px ' + FONT_SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Peak σ_vm (MPa)', 0, 0);
      ctx.restore();

      // Subtle dashed horizontal asymptote at finest mesh
      const lastPt = validPts[validPts.length - 1];
      const yLast = yOf(lastPt.vmMax);
      ctx.save();
      ctx.strokeStyle = P.emerald;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, yLast);
      ctx.lineTo(padL + plotW, yLast);
      ctx.stroke();
      ctx.restore();

      // Compute screen points
      const screenPts = validPts.map(function (pt, idx) {
        return { x: xOf(pt, idx), y: yOf(pt.vmMax), pt: pt };
      });

      // Primary cobalt stress curve
      ctx.strokeStyle = P.cobalt;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < screenPts.length; i++) {
        if (i === 0) ctx.moveTo(screenPts[i].x, screenPts[i].y);
        else ctx.lineTo(screenPts[i].x, screenPts[i].y);
      }
      ctx.stroke();

      // Markers, value callouts & X-axis labels
      for (let i = 0; i < screenPts.length; i++) {
        const sp = screenPts[i];
        const pt = sp.pt;

        // Vertical drop tick
        ctx.strokeStyle = P.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y + 5);
        ctx.lineTo(sp.x, padT + plotH);
        ctx.stroke();

        // Point marker
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = P.bg;
        ctx.fill();
        ctx.strokeStyle = P.cobalt;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Value label above/below marker cleanly avoiding top clip
        const valText = pt.vmMax.toFixed(1) + ' MPa';
        const labelY = sp.y - 11 < padT + 6 ? sp.y + 15 : sp.y - 11;
        ctx.fillStyle = P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = i === 0 ? 'left' : (i === screenPts.length - 1 ? 'right' : 'center');
        ctx.textBaseline = 'middle';
        const labelX = i === 0 ? Math.max(padL + 2, sp.x - 6) : (i === screenPts.length - 1 ? Math.min(padL + plotW - 2, sp.x + 6) : sp.x);
        ctx.fillText(valText, labelX, labelY);

        // X tick: element count & label
        ctx.fillStyle = P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(pt.elems), sp.x, padT + plotH + 6);

        if (pt.label) {
          ctx.fillStyle = P.muted;
          ctx.font = '500 10px ' + FONT_SANS;
          ctx.fillText(String(pt.label), sp.x, padT + plotH + 19);
        }
      }

      // Bottom axis caption with DOF sweep
      const firstDof = validPts[0].dofs;
      const lastDof = lastPt.dofs;
      const xCaption = (isFinite(firstDof) && isFinite(lastDof))
        ? ('Elements (' + firstDof + ' -> ' + lastDof + ' DOFs)')
        : 'Element Count';
      ctx.fillStyle = P.subtle;
      ctx.font = '500 10px ' + FONT_SANS;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(xCaption, w - 14, h - 4);
    };

    registerChartCanvas(canvasEl, draw);
    draw();
  }

  /* ============================================================================
   * 5. renderPathStressChart(canvasEl, samples, opts)
   * ============================================================================ */
  function renderPathStressChart(canvasEl, samples, opts) {
    if (!canvasEl) return;
    const draw = function () {
      const setup = setupHiDPICanvas(canvasEl, 880, 225);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();

      ctx.fillStyle = P.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

      const title = (opts && opts.title) || 'Section Path Linearization (A to B)';
      const valid = Array.isArray(samples)
        ? samples.filter(function (pt) { return pt && isFinite(pt.s) && isFinite(pt.vm); })
        : [];

      if (valid.length < 2) {
        ctx.fillStyle = P.ink;
        ctx.font = '600 12px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(title, 16, 12);

        ctx.save();
        ctx.strokeStyle = P.borderStrong;
        ctx.setLineDash([4, 4]);
        roundRectPath(ctx, 16, 38, w - 32, h - 54, 8);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = P.muted;
        ctx.font = '500 12px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const emptyMsg = (opts && opts.emptyText) || 'Toggle Path A -> B in the viewport toolbar or solve the model to plot stress and displacement along the section cut.';
        ctx.fillText(emptyMsg, w * 0.5, 38 + (h - 54) * 0.5, w - 56);
        return;
      }

      // Header + compact dual-axis legend
      ctx.fillStyle = P.ink;
      ctx.font = '600 12px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 16, 19);

      const hasDisp = valid.some(function (pt) { return isFinite(pt.disp); });
      ctx.font = '500 11px ' + FONT_MONO;
      ctx.textAlign = 'right';
      const legRight = w - 16;
      if (hasDisp) {
        const dispLbl = '|u| (mm)';
        const dispW = ctx.measureText(dispLbl).width;
        ctx.fillStyle = P.teal;
        ctx.fillText(dispLbl, legRight, 19);
        ctx.save();
        ctx.strokeStyle = P.teal;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(legRight - dispW - 22, 19);
        ctx.lineTo(legRight - dispW - 6, 19);
        ctx.stroke();
        ctx.restore();

        const vmRight = legRight - dispW - 34;
        const vmLbl = 'σ_vm (MPa)';
        const vmW = ctx.measureText(vmLbl).width;
        ctx.fillStyle = P.cobalt;
        ctx.fillText(vmLbl, vmRight, 19);
        ctx.strokeStyle = P.cobalt;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(vmRight - vmW - 22, 19);
        ctx.lineTo(vmRight - vmW - 6, 19);
        ctx.stroke();
      } else {
        ctx.fillStyle = P.cobalt;
        ctx.fillText('σ_vm (MPa)', legRight, 19);
      }

      const padL = 58, padR = hasDisp ? 58 : 22, padT = 38, padB = 42;
      const plotW = Math.max(80, w - padL - padR);
      const plotH = Math.max(60, h - padT - padB);

      const sMin = valid[0].s;
      const sMax = Math.max(sMin + 1e-6, valid[valid.length - 1].s);
      let maxVm = 0, peakIdx = 0, maxDisp = 0;
      for (let i = 0; i < valid.length; i++) {
        if (valid[i].vm > maxVm) { maxVm = valid[i].vm; peakIdx = i; }
        if (isFinite(valid[i].disp) && valid[i].disp > maxDisp) maxDisp = valid[i].disp;
      }
      const vmCeil = niceCeiling(Math.max(1e-3, maxVm * 1.12));
      const dispCeil = niceCeiling(Math.max(1e-6, maxDisp * 1.15));

      function xOf(s) { return padL + ((s - sMin) / (sMax - sMin)) * plotW; }
      function yVm(vm) { return padT + plotH - clamp(vm / vmCeil, 0, 1) * plotH; }
      function yDisp(d) { return padT + plotH - clamp((d || 0) / dispCeil, 0, 1) * plotH; }

      // Gridlines & left/right Y ticks
      const ticks = 4;
      ctx.font = '500 10px ' + FONT_MONO;
      for (let i = 0; i <= ticks; i++) {
        const frac = i / ticks;
        const yy = padT + plotH - frac * plotH;

        ctx.strokeStyle = i === 0 ? P.axis : P.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, yy);
        ctx.lineTo(padL + plotW, yy);
        ctx.stroke();

        // Left Y (Stress)
        const vVal = frac * vmCeil;
        ctx.fillStyle = P.cobalt;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(vVal >= 100 ? vVal.toFixed(0) : vVal.toFixed(1), padL - 7, yy);

        // Right Y (Disp)
        if (hasDisp) {
          const dVal = frac * dispCeil;
          ctx.fillStyle = P.teal;
          ctx.textAlign = 'left';
          ctx.fillText(dVal < 0.01 && dVal > 0 ? dVal.toExponential(1) : dVal.toFixed(dVal >= 1 ? 2 : 3), padL + plotW + 7, yy);
        }
      }

      // Vertical axis strokes
      ctx.strokeStyle = P.axis;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      if (hasDisp) {
        ctx.moveTo(padL + plotW, padT);
        ctx.lineTo(padL + plotW, padT + plotH);
      }
      ctx.stroke();

      // X ticks & A/B endpoint markers
      const xTicks = 4;
      ctx.font = '500 10px ' + FONT_MONO;
      ctx.fillStyle = P.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i <= xTicks; i++) {
        const frac = i / xTicks;
        const sVal = sMin + frac * (sMax - sMin);
        const xx = padL + frac * plotW;
        ctx.fillText(sVal.toFixed(1), xx, padT + plotH + 6);
      }
      ctx.fillStyle = P.ink;
      ctx.font = '600 10px ' + FONT_SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Path Distance s (mm)  [A -> B]', padL + plotW * 0.5, h - 5);

      // Flat single-alpha area under stress curve (no gradient)
      ctx.beginPath();
      ctx.moveTo(xOf(valid[0].s), padT + plotH);
      for (let i = 0; i < valid.length; i++) {
        ctx.lineTo(xOf(valid[i].s), yVm(valid[i].vm));
      }
      ctx.lineTo(xOf(valid[valid.length - 1].s), padT + plotH);
      ctx.closePath();
      ctx.fillStyle = P.cobaltSoft;
      ctx.fill();

      // Von Mises curve (solid cobalt)
      ctx.strokeStyle = P.cobalt;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < valid.length; i++) {
        const xx = xOf(valid[i].s), yy = yVm(valid[i].vm);
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();

      // Displacement curve (dashed teal)
      if (hasDisp) {
        ctx.save();
        ctx.strokeStyle = P.teal;
        ctx.lineWidth = 1.9;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        for (let i = 0; i < valid.length; i++) {
          const xx = xOf(valid[i].s), yy = yDisp(valid[i].disp);
          if (i === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Peak stress marker + label
      const peak = valid[peakIdx];
      const pkX = xOf(peak.s), pkY = yVm(peak.vm);
      ctx.beginPath();
      ctx.arc(pkX, pkY, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = P.bg;
      ctx.fill();
      ctx.strokeStyle = P.coral;
      ctx.lineWidth = 2;
      ctx.stroke();

      const pkLabel = 'Peak ' + peak.vm.toFixed(1) + ' MPa @ ' + peak.s.toFixed(1) + ' mm';
      ctx.font = '600 10px ' + FONT_MONO;
      const pkW = ctx.measureText(pkLabel).width;
      let tx = pkX + 8;
      let align = 'left';
      if (tx + pkW > padL + plotW - 4) { tx = pkX - 8; align = 'right'; }
      const ty = pkY - 10 < padT + 8 ? pkY + 14 : pkY - 10;
      ctx.fillStyle = P.ink;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(pkLabel, tx, ty);

      // Rotated Y-axis titles
      ctx.save();
      ctx.translate(14, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = P.cobalt;
      ctx.font = '600 10px ' + FONT_SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('σ_vm (MPa)', 0, 0);
      ctx.restore();

      if (hasDisp) {
        ctx.save();
        ctx.translate(w - 13, padT + plotH * 0.5);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = P.teal;
        ctx.font = '600 10px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Disp |u| (mm)', 0, 0);
        ctx.restore();
      }
    };

    registerChartCanvas(canvasEl, draw);
    draw();
  }

  /* ============================================================================
   * 6. renderQualityHistogram(canvasEl, qualityStats)
   * ============================================================================ */
  function renderQualityHistogram(canvasEl, qualityStats) {
    if (!canvasEl) return;
    const draw = function () {
      const setup = setupHiDPICanvas(canvasEl, 420, 220);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();

      ctx.fillStyle = P.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

      if (!qualityStats || !qualityStats.elemCount || !Array.isArray(qualityStats.bins)) {
        ctx.fillStyle = P.ink;
        ctx.font = '600 12px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('ANSYS Element Quality Histogram', 16, 12);

        ctx.save();
        ctx.strokeStyle = P.borderStrong;
        ctx.setLineDash([4, 4]);
        roundRectPath(ctx, 16, 38, w - 32, h - 54, 8);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = P.muted;
        ctx.font = '500 12px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Generate a mesh to inspect ANSYS element quality distribution', w * 0.5, 38 + (h - 54) * 0.5, w - 52);
        return;
      }

      const bins = qualityStats.bins;
      const maxBin = Math.max(1, Math.max.apply(null, bins));
      const verdict = qualityStats.verdict || 'Good';
      const headMeta = qualityStats.elemTypeSummary || (qualityStats.elemCount + ' elems');

      // Title
      ctx.fillStyle = P.ink;
      ctx.font = '600 12px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Element Quality · ' + headMeta, 14, 20);

      // Verdict pill
      const vColor = verdict === 'Good' ? P.emerald : (verdict === 'Acceptable' ? P.amber : P.coral);
      const vSoft = verdict === 'Good' ? P.emeraldSoft : (verdict === 'Acceptable' ? P.amberSoft : P.coralSoft);
      const vTxt = 'MESH: ' + verdict.toUpperCase();
      ctx.font = '600 10px ' + FONT_MONO;
      const vW = ctx.measureText(vTxt).width + 14;
      roundRectPath(ctx, w - 14 - vW, 10, vW, 20, 6);
      ctx.fillStyle = vSoft;
      ctx.fill();
      ctx.strokeStyle = vColor;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = vColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vTxt, w - 14 - vW * 0.5, 20.5);

      const padL = 20, padR = 20, padT = 44, padB = 58;
      const plotW = Math.max(100, w - padL - padR);
      const plotH = Math.max(54, h - padT - padB);
      const baseY = padT + plotH;

      // Subtle baseline & mid gridline
      ctx.strokeStyle = P.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT + plotH * 0.5);
      ctx.lineTo(padL + plotW, padT + plotH * 0.5);
      ctx.stroke();

      ctx.strokeStyle = P.axis;
      ctx.beginPath();
      ctx.moveTo(padL, baseY);
      ctx.lineTo(padL + plotW, baseY);
      ctx.stroke();

      const barColors = [P.coral, P.orange, P.amber, P.teal, P.emerald];
      const rangeLabels = ['0.0–0.2', '0.2–0.4', '0.4–0.6', '0.6–0.8', '0.8–1.0'];
      const tierLabels = ['Poor', 'Low', 'Fair', 'Good', 'Ideal'];

      const slotW = plotW / 5;
      const barW = Math.max(18, Math.min(54, slotW * 0.62));

      for (let i = 0; i < 5; i++) {
        const count = bins[i] || 0;
        const cx = padL + slotW * (i + 0.5);
        const bx = cx - barW * 0.5;
        const bh = count > 0 ? Math.max(5, (count / maxBin) * (plotH - 12)) : 0;
        const by = baseY - bh;

        if (bh > 0) {
          topRoundRectPath(ctx, bx, by, barW, bh, 4);
          ctx.fillStyle = barColors[i];
          ctx.fill();

          ctx.fillStyle = P.ink;
          ctx.font = '600 10px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(count), cx, by - 4);
        } else {
          ctx.fillStyle = P.subtle;
          ctx.font = '500 10px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText('0', cx, baseY - 3);
        }

        ctx.fillStyle = P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(rangeLabels[i], cx, baseY + 6);

        ctx.fillStyle = P.muted;
        ctx.font = '500 10px ' + FONT_SANS;
        ctx.fillText(tierLabels[i], cx, baseY + 19);
      }

      // Summary KPI footer bar inside canvas
      const footY = h - 22;
      ctx.fillStyle = P.elevated;
      roundRectPath(ctx, 12, footY - 4, w - 24, 20, 6);
      ctx.fill();
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const minAR = fmtNum(qualityStats.minAR, 2);
      const avgAR = fmtNum(qualityStats.avgAR, 2);
      const maxAR = fmtNum(qualityStats.maxAR, 2);
      const avgSkew = fmtNum(qualityStats.avgSkew, 2);
      const avgQ = fmtNum(qualityStats.avgQuality, 2);

      const summaryTxt = 'AR ' + minAR + '/' + avgAR + '/' + maxAR + '  ·  Skew ' + avgSkew + '  ·  Avg Q ' + avgQ;
      ctx.fillStyle = P.ink;
      ctx.font = '500 10px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(summaryTxt, w * 0.5, footY + 6, w - 36);
    };

    registerChartCanvas(canvasEl, draw);
    draw();
  }

  /* ============================================================================
   * 7. renderSolverConsole(containerEl, logLines, summary)
   * ============================================================================ */
  function renderSolverConsole(containerEl, logLines, summary) {
    if (!containerEl) return;
    ensureBaseStyles();

    const s = summary || {};
    const dofs = s.dofs !== undefined ? s.dofs : (s.dofCount !== undefined ? s.dofCount : s.ndof);
    const solveMs = s.solveTimeMs !== undefined ? s.solveTimeMs : (s.timeMs !== undefined ? s.timeMs : s.solveMs);
    const residual = s.eqResidualN !== undefined ? s.eqResidualN : (s.residualN !== undefined ? s.residualN : s.residual);
    const energy = s.strainEnergyJ !== undefined ? s.strainEnergyJ : (s.strainEnergy !== undefined ? s.strainEnergy : s.energyJ);
    const singular = !!s.singular;

    const lines = Array.isArray(logLines) ? logLines : [];
    const hasSolved = lines.length > 0 || isFinite(dofs);
    const statusLabel = singular ? 'SINGULAR' : (hasSolved ? 'CONVERGED' : 'STANDBY');
    const statusCls = singular ? 'coral' : (hasSolved ? 'emerald' : 'cobalt');

    const dofTxt = isFinite(dofs) ? String(dofs) : '—';
    const msTxt = isFinite(solveMs) ? (solveMs < 1 ? solveMs.toFixed(2) : solveMs.toFixed(1)) + ' ms' : '—';
    const resTxt = isFinite(residual) ? (fmtSci(residual) + ' N') : '—';
    const energyTxt = isFinite(energy) ? fmtEnergy(energy) : '—';

    let logHtml = '';
    if (!lines.length) {
      logHtml = '<div class="sc-line"><span class="sc-ts">[00:00.00]</span><span class="sc-stage">STANDBY</span><span class="sc-msg">Run Solve to view step by step Geometry, [D], [K] assembly, BCs, Factorization, Reactions, and Strain Energy output.</span></div>';
    } else {
      logHtml = lines.map(function (entry, idx) {
        if (typeof entry === 'string') {
          const m = entry.match(/^(\[[^\]]+\])\s*(.*)$/);
          const ts = m ? m[1] : ('[' + String(idx + 1).padStart(2, '0') + ']');
          const body = m ? m[2] : entry;
          const lower = body.toLowerCase();
          const cls = lower.indexOf('error') !== -1 || lower.indexOf('singular') !== -1
            ? 'is-err'
            : (lower.indexOf('warn') !== -1 ? 'is-warn' : (lower.indexOf('pass') !== -1 || lower.indexOf('converg') !== -1 || lower.indexOf('ok') !== -1 ? 'is-ok' : ''));
          const sepIdx = body.indexOf(':');
          if (sepIdx > 0 && sepIdx < 24) {
            return '<div class="sc-line ' + cls + '"><span class="sc-ts">' + escHtml(ts) + '</span><span class="sc-stage">' + escHtml(body.slice(0, sepIdx)) + '</span><span class="sc-msg">' + escHtml(body.slice(sepIdx + 1).trim()) + '</span></div>';
          }
          return '<div class="sc-line ' + cls + '"><span class="sc-ts">' + escHtml(ts) + '</span><span class="sc-msg">' + escHtml(body) + '</span></div>';
        }
        const ts = entry.time || entry.t || ('[' + String(idx + 1).padStart(2, '0') + ']');
        const stage = entry.stage || entry.tag || 'SOLVER';
        const msg = entry.msg || entry.text || '';
        const lv = String(entry.status || entry.level || '').toLowerCase();
        const cls = lv === 'err' || lv === 'error' ? 'is-err' : (lv === 'warn' ? 'is-warn' : (lv === 'ok' || lv === 'pass' ? 'is-ok' : ''));
        return '<div class="sc-line ' + cls + '"><span class="sc-ts">' + escHtml(ts) + '</span><span class="sc-stage">' + escHtml(stage) + '</span><span class="sc-msg">' + escHtml(msg) + '</span></div>';
      }).join('');
    }

    containerEl.innerHTML =
      '<div class="solver-console">' +
        '<div class="sc-head">' +
          '<span class="sc-title">ANSYS Mechanical Solver Output Console</span>' +
          '<span class="mt-badge ' + statusCls + '">' + escHtml(statusLabel) + '</span>' +
        '</div>' +
        '<div class="sc-kpis">' +
          '<div class="sc-kpi"><span class="sc-kpi-label">Total DOFs</span><strong class="sc-kpi-val">' + escHtml(dofTxt) + '</strong></div>' +
          '<div class="sc-kpi"><span class="sc-kpi-label">Solve Time</span><strong class="sc-kpi-val">' + escHtml(msTxt) + '</strong></div>' +
          '<div class="sc-kpi"><span class="sc-kpi-label">Equilibrium ||ΣF+ΣR||</span><strong class="sc-kpi-val">' + escHtml(resTxt) + '</strong></div>' +
          '<div class="sc-kpi"><span class="sc-kpi-label">Strain Energy U</span><strong class="sc-kpi-val">' + escHtml(energyTxt) + '</strong></div>' +
        '</div>' +
        '<div class="sc-lines" role="log" aria-live="polite">' + logHtml + '</div>' +
      '</div>';
  }

  /* ============================================================================
   * 8. initMeshCompare(hostElOrId)
   * Interactive Side-by-Side "2D Surface Mesh vs. 3D Solid Mesh Live Dissector"
   * ============================================================================ */
  function initMeshCompare(hostElOrId) {
    if (!global.document) return null;
    const hostEl = typeof hostElOrId === 'string'
      ? global.document.getElementById(hostElOrId)
      : hostElOrId;
    if (!hostEl) return null;

    ensureBaseStyles();

    // Cleanup prior instance if re-initialized on same host
    if (hostEl.__mcCleanup) {
      try { hostEl.__mcCleanup(); } catch (_) {}
      hostEl.__mcCleanup = null;
    }

    // Geometry constants (Cantilever plate in mm)
    const L_MM = 120;
    const H_MM = 40;

    const state = {
      thicknessMm: 12,
      density: 'medium',     // 'coarse' | 'medium' | 'fine'
      elemType3D: 'hex8',    // 'hex8' | 'tet4'
      loadCase: 'bending',   // 'bending' | 'twist'
      explodePct: 0,         // 0..42
      showNodeIds: false,
      showDofArrows: false,
      showGaussPts: false,
      showDeflected: true,
      yaw: -0.58,
      pitch: 0.36,
      phase: 0,
      dragging: false,
      dragLastX: 0,
      dragLastY: 0,
      hover2DElem: -1
    };

    // Build clean declarative markup
    hostEl.innerHTML =
      '<div class="mc-shell">' +
        '<div class="mc-head">' +
          '<div class="mc-head-copy">' +
            '<span class="mt-eyebrow">Live Mesh Dissector · 2D Surface vs 3D Solid</span>' +
            '<h2 class="mc-h2">See what changes between a 2D surface mesh and a 3D solid mesh</h2>' +
            '<p class="mc-sub">Both viewports discretize the exact same 120 mm cantilever plate. Slide thickness, switch load cases, explode elements, and inspect DOFs and Gauss points side by side.</p>' +
          '</div>' +
        '</div>' +

        '<div class="mc-controls">' +
          '<div class="mc-ctrl-row">' +
            '<div class="mc-range-wrap">' +
              '<label class="mc-label" for="mcThickRange">Thickness t</label>' +
              '<input id="mcThickRange" class="mc-range" type="range" min="4" max="55" step="1" value="12">' +
              '<span id="mcThickVal" class="mc-val-mono">12 mm (t/L = 0.10)</span>' +
            '</div>' +
            '<div class="mc-range-wrap">' +
              '<label class="mc-label" for="mcExplodeRange">Explode Elements</label>' +
              '<input id="mcExplodeRange" class="mc-range" type="range" min="0" max="42" step="1" value="0">' +
              '<span id="mcExplodeVal" class="mc-val-mono">0%</span>' +
            '</div>' +
          '</div>' +

          '<div class="mc-ctrl-row">' +
            '<div class="mc-group">' +
              '<span class="mc-label">Density</span>' +
              '<div class="mc-seg" role="group" aria-label="Mesh density">' +
                '<button type="button" class="mc-seg-btn" data-mc-density="coarse">Coarse</button>' +
                '<button type="button" class="mc-seg-btn active" data-mc-density="medium">Medium</button>' +
                '<button type="button" class="mc-seg-btn" data-mc-density="fine">Fine</button>' +
              '</div>' +
            '</div>' +
            '<div class="mc-group">' +
              '<span class="mc-label">3D Element</span>' +
              '<div class="mc-seg" role="group" aria-label="3D element type">' +
                '<button type="button" class="mc-seg-btn active" data-mc-elem3d="hex8">HEX8 Bricks</button>' +
                '<button type="button" class="mc-seg-btn" data-mc-elem3d="tet4">TET4 Tets</button>' +
              '</div>' +
            '</div>' +
            '<div class="mc-group">' +
              '<span class="mc-label">Load Case</span>' +
              '<div class="mc-seg" role="group" aria-label="Load case">' +
                '<button type="button" class="mc-seg-btn active" data-mc-load="bending">In Plane Tip Bending</button>' +
                '<button type="button" class="mc-seg-btn" data-mc-load="twist">3D Out of Plane Twist</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="mc-pills">' +
            '<button type="button" class="mc-pill" data-mc-toggle="showNodeIds" aria-pressed="false"><span class="mc-pill-dot"></span>Show Node IDs</button>' +
            '<button type="button" class="mc-pill" data-mc-toggle="showDofArrows" aria-pressed="false"><span class="mc-pill-dot"></span>Show DOF Arrows (u_x,u_y vs u_x,u_y,u_z)</button>' +
            '<button type="button" class="mc-pill" data-mc-toggle="showGaussPts" aria-pressed="false"><span class="mc-pill-dot"></span>Show Gauss Points (1 vs 8)</button>' +
            '<button type="button" class="mc-pill active" data-mc-toggle="showDeflected" aria-pressed="true"><span class="mc-pill-dot"></span>Show Deflected Shape</button>' +
          '</div>' +
        '</div>' +

        '<div class="mc-grid">' +
          '<div class="mc-pane">' +
            '<div class="mc-pane-head">' +
              '<h3 class="mc-pane-title">2D Surface Mesh · Plane Stress CST Triangles</h3>' +
              '<span id="mc2DMeta" class="mc-pane-sub">2 DOFs/node · σ_z = 0 assumed</span>' +
            '</div>' +
            '<canvas id="mcCanvas2D" class="mc-canvas" width="560" height="310" aria-label="2D Surface Mesh Live Canvas"></canvas>' +
            '<div class="mc-pane-foot">' +
              '<span id="mc2DFootL">Thickness t entered as scalar multiplier</span>' +
              '<span id="mc2DFootR">Hover triangle to inspect</span>' +
            '</div>' +
          '</div>' +
          '<div class="mc-pane">' +
            '<div class="mc-pane-head">' +
              '<h3 class="mc-pane-title">3D Solid Volumetric Mesh · Through Thickness Layers</h3>' +
              '<span id="mc3DMeta" class="mc-pane-sub">3 DOFs/node · drag to orbit</span>' +
            '</div>' +
            '<canvas id="mcCanvas3D" class="mc-canvas is-3d" width="560" height="310" aria-label="3D Solid Volumetric Mesh Interactive Canvas"></canvas>' +
            '<div class="mc-pane-foot">' +
              '<span id="mc3DFootL">Real Z layer elements · full 6 stress tensor</span>' +
              '<span id="mc3DFootR">Drag to orbit · double click resets</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="mc-strip">' +
          '<div class="mc-stat"><span class="mc-stat-label">Node Count</span><div id="mcStatNodes" class="mc-stat-vals"></div></div>' +
          '<div class="mc-stat"><span class="mc-stat-label">Element Count</span><div id="mcStatElems" class="mc-stat-vals"></div></div>' +
          '<div class="mc-stat"><span class="mc-stat-label">Total DOFs</span><div id="mcStatDofs" class="mc-stat-vals"></div></div>' +
          '<div class="mc-stat"><span class="mc-stat-label">Stress Components</span><div id="mcStatStress" class="mc-stat-vals"></div></div>' +
          '<div class="mc-stat"><span class="mc-stat-label">Relative Solve Speed</span><div id="mcStatSpeed" class="mc-stat-vals"></div></div>' +
        '</div>' +

        '<div id="mcVerdict" class="mc-verdict is-2d-ok">' +
          '<div class="mc-verdict-top">' +
            '<h4 id="mcVerdictTitle" class="mc-verdict-title"></h4>' +
            '<span id="mcVerdictBadge" class="mt-badge emerald"></span>' +
          '</div>' +
          '<p id="mcVerdictBody" class="mc-verdict-body"></p>' +
        '</div>' +
      '</div>';

    const c2d = hostEl.querySelector('#mcCanvas2D');
    const c3d = hostEl.querySelector('#mcCanvas3D');
    const thickRange = hostEl.querySelector('#mcThickRange');
    const thickVal = hostEl.querySelector('#mcThickVal');
    const explodeRange = hostEl.querySelector('#mcExplodeRange');
    const explodeVal = hostEl.querySelector('#mcExplodeVal');
    const statNodes = hostEl.querySelector('#mcStatNodes');
    const statElems = hostEl.querySelector('#mcStatElems');
    const statDofs = hostEl.querySelector('#mcStatDofs');
    const statStress = hostEl.querySelector('#mcStatStress');
    const statSpeed = hostEl.querySelector('#mcStatSpeed');
    const verdictEl = hostEl.querySelector('#mcVerdict');
    const verdictTitle = hostEl.querySelector('#mcVerdictTitle');
    const verdictBody = hostEl.querySelector('#mcVerdictBody');
    const verdictBadge = hostEl.querySelector('#mcVerdictBadge');
    const meta2d = hostEl.querySelector('#mc2DMeta');
    const meta3d = hostEl.querySelector('#mc3DMeta');
    const foot2dR = hostEl.querySelector('#mc2DFootR');

    /* --- Mesh Generator for Synchronized 2D Surface & 3D Solid Meshes --- */
    let mesh2D = null;
    let mesh3D = null;

    function getGridDims() {
      const t = state.thicknessMm;
      if (state.density === 'coarse') {
        return { nx: 4, ny: 2, nz: t >= 28 ? 2 : 1 };
      }
      if (state.density === 'fine') {
        return { nx: 8, ny: 4, nz: t >= 26 ? 3 : 2 };
      }
      return { nx: 6, ny: 3, nz: t >= 30 ? 3 : 2 };
    }

    function rebuildMeshes() {
      const dims = getGridDims();
      const nx = dims.nx, ny = dims.ny, nz = dims.nz;
      const t = state.thicknessMm;

      // 1. Build 2D Surface CST Mesh (X in [0, L], Y in [-H/2, H/2])
      const nodes2 = [];
      for (let iy = 0; iy <= ny; iy++) {
        const y = -H_MM * 0.5 + (iy / ny) * H_MM;
        for (let ix = 0; ix <= nx; ix++) {
          const x = (ix / nx) * L_MM;
          nodes2.push({ id: nodes2.length, x: x, y: y, ix: ix, iy: iy });
        }
      }
      const idx2 = function (ix, iy) { return iy * (nx + 1) + ix; };
      const tris2 = [];
      for (let iy = 0; iy < ny; iy++) {
        for (let ix = 0; ix < nx; ix++) {
          const n0 = idx2(ix, iy);
          const n1 = idx2(ix + 1, iy);
          const n2 = idx2(ix + 1, iy + 1);
          const n3 = idx2(ix, iy + 1);
          if (((ix + iy) & 1) === 0) {
            tris2.push([n0, n1, n2]);
            tris2.push([n0, n2, n3]);
          } else {
            tris2.push([n0, n1, n3]);
            tris2.push([n1, n2, n3]);
          }
        }
      }
      mesh2D = { nx: nx, ny: ny, nodes: nodes2, tris: tris2 };

      // 2. Build 3D Solid Volumetric Mesh (X in [0, L], Y in [-H/2, H/2], Z in [-t/2, t/2])
      const nodes3 = [];
      for (let iz = 0; iz <= nz; iz++) {
        const z = -t * 0.5 + (iz / nz) * t;
        for (let iy = 0; iy <= ny; iy++) {
          const y = -H_MM * 0.5 + (iy / ny) * H_MM;
          for (let ix = 0; ix <= nx; ix++) {
            const x = (ix / nx) * L_MM;
            nodes3.push({ id: nodes3.length, x: x, y: y, z: z, ix: ix, iy: iy, iz: iz });
          }
        }
      }
      const idx3 = function (ix, iy, iz) { return (iz * (ny + 1) + iy) * (nx + 1) + ix; };
      const elems3 = [];
      for (let iz = 0; iz < nz; iz++) {
        for (let iy = 0; iy < ny; iy++) {
          for (let ix = 0; ix < nx; ix++) {
            const hex = [
              idx3(ix, iy, iz),
              idx3(ix + 1, iy, iz),
              idx3(ix + 1, iy + 1, iz),
              idx3(ix, iy + 1, iz),
              idx3(ix, iy, iz + 1),
              idx3(ix + 1, iy, iz + 1),
              idx3(ix + 1, iy + 1, iz + 1),
              idx3(ix, iy + 1, iz + 1)
            ];
            if (state.elemType3D === 'tet4') {
              const pat = ((ix + iy + iz) & 1) === 0 ? TET_EVEN : TET_ODD;
              for (let p = 0; p < 5; p++) {
                const tn = pat[p].map(function (k) { return hex[k]; });
                let cx = 0, cy = 0, cz = 0;
                for (let k = 0; k < 4; k++) { cx += nodes3[tn[k]].x; cy += nodes3[tn[k]].y; cz += nodes3[tn[k]].z; }
                elems3.push({ type: 'TET4', nodes: tn, cx: cx * 0.25, cy: cy * 0.25, cz: cz * 0.25 });
              }
            } else {
              let cx = 0, cy = 0, cz = 0;
              for (let k = 0; k < 8; k++) { cx += nodes3[hex[k]].x; cy += nodes3[hex[k]].y; cz += nodes3[hex[k]].z; }
              elems3.push({ type: 'HEX8', nodes: hex, cx: cx * 0.125, cy: cy * 0.125, cz: cz * 0.125 });
            }
          }
        }
      }
      mesh3D = { nx: nx, ny: ny, nz: nz, nodes: nodes3, elements: elems3 };
      updateComparisonStrip();
    }

    function updateComparisonStrip() {
      const n2 = mesh2D.nodes.length;
      const e2 = mesh2D.tris.length;
      const d2 = n2 * 2;
      const n3 = mesh3D.nodes.length;
      const e3 = mesh3D.elements.length;
      const d3 = n3 * 3;
      const dofRatio = d3 / Math.max(1, d2);
      const speedMult = Math.max(1.2, Math.pow(dofRatio, 2.35));
      const tOverL = state.thicknessMm / L_MM;
      const typeLbl = state.elemType3D === 'tet4' ? 'TET4' : 'HEX8';

      if (thickVal) thickVal.textContent = state.thicknessMm + ' mm (t/L = ' + tOverL.toFixed(2) + ')';
      if (explodeVal) explodeVal.textContent = state.explodePct + '%';
      if (meta2d) meta2d.textContent = e2 + ' CST · ' + d2 + ' DOFs · σ_z = 0';
      if (meta3d) meta3d.textContent = e3 + ' ' + typeLbl + ' (' + mesh3D.nz + ' Z layers) · ' + d3 + ' DOFs';

      if (statNodes) {
        statNodes.innerHTML =
          '<span class="mc-stat-2d">2D: ' + n2 + ' nodes</span>' +
          '<span class="mc-stat-3d">3D: ' + n3 + ' (' + (n3 / n2).toFixed(1) + '×)</span>';
      }
      if (statElems) {
        statElems.innerHTML =
          '<span class="mc-stat-2d">2D: ' + e2 + ' CST</span>' +
          '<span class="mc-stat-3d">3D: ' + e3 + ' ' + typeLbl + '</span>';
      }
      if (statDofs) {
        statDofs.innerHTML =
          '<span class="mc-stat-2d">2D: ' + d2 + ' (2/node)</span>' +
          '<span class="mc-stat-3d">3D: ' + d3 + ' (3/node)</span>';
      }
      if (statStress) {
        statStress.innerHTML =
          '<span class="mc-stat-2d">2D: 3 (σx, σy, τxy)</span>' +
          '<span class="mc-stat-3d">3D: 6 (+σz, τyz, τxz)</span>';
      }
      if (statSpeed) {
        statSpeed.innerHTML =
          '<span class="mc-stat-2d">2D: 1.0× baseline</span>' +
          '<span class="mc-stat-3d">2D ~' + (speedMult >= 100 ? Math.round(speedMult) : speedMult.toFixed(1)) + '× faster</span>';
      }

      if (verdictEl && verdictTitle && verdictBody && verdictBadge) {
        verdictEl.classList.remove('is-2d-ok', 'is-3d-warn', 'is-3d-req');
        verdictBadge.classList.remove('emerald', 'amber', 'coral');

        if (state.loadCase === 'twist') {
          verdictEl.classList.add('is-3d-req');
          verdictBadge.classList.add('coral');
          verdictBadge.textContent = '3D SOLID REQUIRED';
          verdictTitle.textContent = '3D Solid Mesh Required · Out of Plane Twist';
          verdictBody.textContent = 'Torsion twists cross sections around X and induces out of plane warping u_z plus transverse shear stresses τ_xz and τ_yz. A 2D Plane Stress mesh only has in plane DOFs (u_x, u_y) and sees zero twist; you must use a 3D Solid Mesh.';
        } else if (tOverL > 0.15) {
          verdictEl.classList.add('is-3d-warn');
          verdictBadge.classList.add('amber');
          verdictBadge.textContent = '3D SOLID RECOMMENDED';
          verdictTitle.textContent = '3D Solid Mesh Recommended · Thick Section (t/L = ' + tOverL.toFixed(2) + ' > 0.15)';
          verdictBody.textContent = 'At thickness t = ' + state.thicknessMm + ' mm (t/L > 0.15), through thickness Poisson constraint near the fixed root builds significant σ_z triaxiality and 3D shear gradients. Switch to a 3D solid mesh to capture true 6 component stress.';
        } else {
          verdictEl.classList.add('is-2d-ok');
          verdictBadge.classList.add('emerald');
          verdictBadge.textContent = '2D SURFACE ACCURATE';
          verdictTitle.textContent = '2D Surface Mesh Accurate · Thin Plate Regime (t/L = ' + tOverL.toFixed(2) + ' <= 0.15)';
          verdictBody.textContent = 'Because thickness t = ' + state.thicknessMm + ' mm is thin relative to span L = 120 mm and loading stays strictly in plane, σ_z remains near zero. The 2D Plane Stress mesh matches 3D bending stress closely while solving ~' + (speedMult >= 100 ? Math.round(speedMult) : speedMult.toFixed(1)) + '× faster.';
        }
      }
    }

    /* --- Physical Deformation & Normalized Stress Evaluators --- */
    function getLoadFactor() {
      if (!state.showDeflected) return 0;
      if (prefersReducedMotion()) return 1;
      return 0.72 + 0.28 * Math.sin(state.phase);
    }

    function deform2D(x, y, amp) {
      if (state.loadCase === 'twist' || amp === 0) return { x: x, y: y };
      const xi = clamp(x / L_MM, 0, 1);
      // Euler-Bernoulli cantilever deflection + slight section rotation
      const tipV = 16.5 * amp;
      const v = -tipV * 0.5 * (3 * xi * xi - xi * xi * xi);
      const slope = -tipV * 1.5 * (2 * xi - xi * xi) / L_MM;
      const ux = -y * slope * 0.65;
      return { x: x + ux, y: y + v };
    }

    function stress2DNorm(cx, cy) {
      if (state.loadCase === 'twist') return 0;
      const xi = clamp(cx / L_MM, 0, 1);
      const yNorm = clamp(cy / (H_MM * 0.5), -1, 1);
      const sigX = (1 - xi) * Math.abs(yNorm);
      const tauXY = 0.28 * (1 - yNorm * yNorm);
      return clamp(Math.sqrt(sigX * sigX + 3 * tauXY * tauXY), 0, 1);
    }

    function deform3D(x, y, z, amp) {
      if (amp === 0) return { x: x, y: y, z: z };
      const xi = clamp(x / L_MM, 0, 1);
      const tHalf = Math.max(1, state.thicknessMm * 0.5);
      const hHalf = H_MM * 0.5;
      if (state.loadCase === 'twist') {
        const phi = 0.56 * amp * xi;
        const c = Math.cos(phi), s = Math.sin(phi);
        const ry = y * c - z * s;
        const rz = y * s + z * c;
        // Saint-Venant rectangular cross-section warping
        const warp = 3.2 * amp * (y / hHalf) * (z / tHalf) * xi;
        return { x: x + warp, y: ry, z: rz };
      }
      // 3D Bending + anticlastic Poisson Z curvature
      const tipV = 16.5 * amp;
      const v = -tipV * 0.5 * (3 * xi * xi - xi * xi * xi);
      const slope = -tipV * 1.5 * (2 * xi - xi * xi) / L_MM;
      const ux = -y * slope * 0.65;
      // Poisson transverse contraction/expansion in Z (top tension narrows, bottom compression bulges)
      const nuEffect = 0.22 * amp * (1 - xi) * (y / hHalf) * (z / tHalf) * (state.thicknessMm / 24);
      const uz = -nuEffect * 4.5;
      return { x: x + ux, y: y + v, z: z + uz };
    }

    function stress3DNorm(cx, cy, cz) {
      const xi = clamp(cx / L_MM, 0, 1);
      const yN = clamp(cy / (H_MM * 0.5), -1, 1);
      const zN = clamp(cz / Math.max(1, state.thicknessMm * 0.5), -1, 1);
      if (state.loadCase === 'twist') {
        // Rectangular Saint-Venant torsion shear peaks at midpoint of wider face, vanishes at corners
        const broadY = H_MM >= state.thicknessMm;
        const sFaceA = Math.abs(zN) * (1 - 0.55 * yN * yN);
        const sFaceB = Math.abs(yN) * (1 - 0.55 * zN * zN);
        const shear = broadY ? Math.max(sFaceA, 0.78 * sFaceB) : Math.max(sFaceB, 0.78 * sFaceA);
        const rootBoost = 0.85 + 0.15 * (1 - xi);
        return clamp(shear * rootBoost, 0.06, 1);
      }
      // 3D Bending with root triaxiality across thickness
      const sigX = (1 - xi) * Math.abs(yN);
      const tauXY = 0.28 * (1 - yN * yN);
      const triaxialBoost = (state.thicknessMm / L_MM > 0.15) ? (0.14 * (1 - xi) * (1 - zN * zN)) : 0;
      return clamp(Math.sqrt(sigX * sigX + 3 * tauXY * tauXY) + triaxialBoost, 0, 1);
    }

    /* --- Left Canvas: 2D Surface Mesh Renderer --- */
    let last2DTrisScreen = [];

    function draw2DCanvas() {
      const setup = setupHiDPICanvas(c2d, 560, 310);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();
      const amp = getLoadFactor();
      const exFrac = state.explodePct / 100;

      ctx.fillStyle = P.bgWell;
      ctx.fillRect(0, 0, w, h);

      // Subtle engineering drafting grid
      ctx.strokeStyle = P.grid;
      ctx.lineWidth = 1;
      const step = 28;
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // World -> Screen mapping (leaves clean room for root clamp, tip load, and deflection)
      const marginL = 54, marginR = 54, marginT = 44, marginB = 54;
      const scale = Math.min((w - marginL - marginR) / (L_MM * 1.18), (h - marginT - marginB) / (H_MM * 1.95));
      const ox = marginL + ((w - marginL - marginR) - L_MM * scale) * 0.44;
      const oy = marginT + (h - marginT - marginB) * 0.44;

      function toScr(wx, wy) {
        return [ox + wx * scale, oy - wy * scale];
      }

      // Undeformed dashed outline when deflected
      if (state.showDeflected && state.loadCase === 'bending') {
        const p0 = toScr(0, -H_MM * 0.5), p1 = toScr(L_MM, H_MM * 0.5);
        ctx.save();
        ctx.strokeStyle = P.ghost;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(p0[0], p1[1], p1[0] - p0[0], p0[1] - p1[1]);
        ctx.restore();
      }

      // Clamped wall hatching at x = 0
      const wallTop = toScr(0, H_MM * 0.72);
      const wallBot = toScr(0, -H_MM * 0.72);
      ctx.fillStyle = P.clampFill;
      ctx.fillRect(wallTop[0] - 12, wallTop[1], 12, wallBot[1] - wallTop[1]);
      ctx.strokeStyle = P.clampStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wallTop[0], wallTop[1]);
      ctx.lineTo(wallBot[0], wallBot[1]);
      ctx.stroke();
      ctx.lineWidth = 1;
      for (let hy = wallTop[1] + 5; hy < wallBot[1]; hy += 8) {
        ctx.beginPath();
        ctx.moveTo(wallTop[0], hy);
        ctx.lineTo(wallTop[0] - 10, hy + 6);
        ctx.stroke();
      }

      // Compute deformed nodal positions
      const defNodes = mesh2D.nodes.map(function (n) {
        return deform2D(n.x, n.y, amp);
      });

      const partCx = L_MM * 0.5, partCy = 0;
      last2DTrisScreen = [];

      // Draw each 2D CST triangle
      for (let ei = 0; ei < mesh2D.tris.length; ei++) {
        const tri = mesh2D.tris[ei];
        const a = defNodes[tri[0]], b = defNodes[tri[1]], c = defNodes[tri[2]];
        const rA = mesh2D.nodes[tri[0]], rB = mesh2D.nodes[tri[1]], rC = mesh2D.nodes[tri[2]];
        const cx = (a.x + b.x + c.x) / 3;
        const cy = (a.y + b.y + c.y) / 3;
        const rCx = (rA.x + rB.x + rC.x) / 3;
        const rCy = (rA.y + rB.y + rC.y) / 3;

        // Explode shift from plate center + slight local shrink to expose triangle gaps
        const exDx = (cx - partCx) * exFrac * 0.85;
        const exDy = (cy - partCy) * exFrac * 0.85;
        const shrink = 1 - exFrac * 0.26;

        const pts = [a, b, c].map(function (p) {
          const px = cx + (p.x - cx) * shrink + exDx;
          const py = cy + (p.y - cy) * shrink + exDy;
          return toScr(px, py);
        });

        // Subtle dashed shared-node connector threads when exploded
        if (exFrac > 0.04) {
          ctx.save();
          ctx.strokeStyle = P.wireDim;
          ctx.setLineDash([2, 3]);
          ctx.lineWidth = 0.8;
          for (let k = 0; k < 3; k++) {
            const orig = toScr([a, b, c][k].x, [a, b, c][k].y);
            ctx.beginPath();
            ctx.moveTo(orig[0], orig[1]);
            ctx.lineTo(pts[k][0], pts[k][1]);
            ctx.stroke();
          }
          ctx.restore();
        }

        const sNorm = stress2DNorm(rCx, rCy);
        const hovered = ei === state.hover2DElem;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.closePath();

        if (state.loadCase === 'twist') {
          ctx.fillStyle = P.inactiveElem;
        } else {
          const rgb = stressColorRGB(sNorm, P.dark);
          ctx.fillStyle = rgbStr(rgb, 1, hovered ? 0.96 : 0.82);
        }
        ctx.fill();

        ctx.strokeStyle = hovered ? P.ink : P.wire;
        ctx.lineWidth = hovered ? 2.2 : 1.05;
        ctx.stroke();

        const gScr = [
          (pts[0][0] + pts[1][0] + pts[2][0]) / 3,
          (pts[0][1] + pts[1][1] + pts[2][1]) / 3
        ];

        // 1 Centroid Gauss point per CST triangle
        if (state.showGaussPts) {
          ctx.save();
          ctx.fillStyle = P.amber;
          ctx.strokeStyle = P.dark ? '#000000' : '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(gScr[0], gScr[1], 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        last2DTrisScreen.push({ ei: ei, pts: pts, nodes: tri, gScr: gScr });
      }

      // Tip force arrow (In-Plane Bending) OR Out-of-Plane Twist blind-spot notice
      if (state.loadCase === 'bending') {
        const tipTop = deform2D(L_MM, H_MM * 0.5, amp);
        const sTip = toScr(tipTop.x, tipTop.y);
        const ax = sTip[0] + 4;
        const ay1 = sTip[1] - 32;
        const ay2 = sTip[1] - 3;
        ctx.strokeStyle = P.coral;
        ctx.fillStyle = P.coral;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ax, ay1);
        ctx.lineTo(ax, ay2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax, ay2 + 2);
        ctx.lineTo(ax - 5, ay2 - 7);
        ctx.lineTo(ax + 5, ay2 - 7);
        ctx.closePath();
        ctx.fill();

        ctx.font = '600 11px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('F_y', ax, ay1 - 3);
      } else {
        // Explicit clear warning box on 2D canvas for twist
        const bw = Math.min(w - 28, 340);
        const bh = 44;
        const bx = (w - bw) * 0.5;
        const by = h - bh - 12;
        roundRectPath(ctx, bx, by, bw, bh, 8);
        ctx.fillStyle = P.dark ? '#1F1F1F' : '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = P.coral;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = P.coral;
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2D Plane Stress has NO u_z DOF', w * 0.5, by + 15);
        ctx.fillStyle = P.muted;
        ctx.font = '500 10px ' + FONT_MONO;
        ctx.fillText('Out of plane twist T_x produces zero 2D response', w * 0.5, by + 31);
      }

      // Node IDs & 2D DOF Arrows (u_x, u_y)
      if (state.showNodeIds || state.showDofArrows) {
        const occupied = {};
        for (let ni = 0; ni < mesh2D.nodes.length; ni++) {
          const dn = defNodes[ni];
          const rn = mesh2D.nodes[ni];
          const p = toScr(dn.x, dn.y);
          if (state.showNodeIds) {
            ctx.beginPath();
            ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
            ctx.fillStyle = P.cobalt;
            ctx.fill();
            ctx.strokeStyle = P.bgWell;
            ctx.lineWidth = 1;
            ctx.stroke();

            const cellKey = Math.floor(p[0] / 28) + ',' + Math.floor(p[1] / 16);
            if (!occupied[cellKey]) {
              occupied[cellKey] = true;
              ctx.fillStyle = P.ink;
              ctx.font = '600 9px ' + FONT_MONO;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'bottom';
              ctx.fillText('N' + ni, p[0] + 4, p[1] - 3);
            }
          }

          if (state.showDofArrows) {
            const isSampleNode = (rn.ix === mesh2D.nx && rn.iy === mesh2D.ny) ||
              (rn.ix === Math.floor(mesh2D.nx * 0.5) && rn.iy === mesh2D.ny) ||
              (rn.ix === mesh2D.nx && rn.iy === 0);
            if (isSampleNode) {
              draw2DDofArrow(ctx, p[0], p[1], P);
            }
          }
        }
      }

      // Top-left crisp badge: Assumed uniform thickness scalar
      const pillTxt = 'Flat 2D Surface · scalar t = ' + state.thicknessMm + ' mm';
      ctx.font = '600 10px ' + FONT_MONO;
      const pw = ctx.measureText(pillTxt).width + 16;
      roundRectPath(ctx, 10, 10, pw, 22, 6);
      ctx.fillStyle = P.surface;
      ctx.fill();
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = P.cobalt;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillTxt, 18, 21.5);

      // Legend badge for Gauss / DOFs in top right
      if (state.showGaussPts || state.showDofArrows) {
        const tag = state.showGaussPts ? '1 Gauss pt / CST' : '2 DOFs: u_x, u_y';
        const tw = ctx.measureText(tag).width + 14;
        roundRectPath(ctx, w - tw - 10, 10, tw, 22, 6);
        ctx.fillStyle = P.surface;
        ctx.fill();
        ctx.strokeStyle = state.showGaussPts ? P.amber : P.cobalt;
        ctx.stroke();
        ctx.fillStyle = state.showGaussPts ? P.amber : P.cobalt;
        ctx.textAlign = 'center';
        ctx.fillText(tag, w - tw * 0.5 - 10, 21.5);
      }
    }

    function draw2DDofArrow(ctx, x, y, P) {
      const len = 18;
      // u_x (coral, right)
      ctx.strokeStyle = P.coral;
      ctx.fillStyle = P.coral;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + len + 2, y); ctx.lineTo(x + len - 4, y - 3); ctx.lineTo(x + len - 4, y + 3); ctx.closePath(); ctx.fill();
      // u_y (emerald, up)
      ctx.strokeStyle = P.emerald;
      ctx.fillStyle = P.emerald;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - len); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - len - 2); ctx.lineTo(x - 3, y - len + 4); ctx.lineTo(x + 3, y - len + 4); ctx.closePath(); ctx.fill();
      ctx.font = '600 9px ' + FONT_MONO;
      ctx.fillStyle = P.coral; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('u_x', x + len + 4, y);
      ctx.fillStyle = P.emerald; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('u_y', x, y - len - 4);
    }

    /* --- Right Canvas: 3D Solid Volumetric Mesh Renderer (Drag-to-Orbit) --- */
    function project3D(x, y, z, cx, cy, scale, cyaw, syaw, cpitch, spitch) {
      const rx = x - L_MM * 0.5;
      const ry = y;
      const rz = z;
      // Rotate around Y (yaw)
      const x1 = rx * cyaw + rz * syaw;
      const z1 = -rx * syaw + rz * cyaw;
      // Rotate around X (pitch)
      const y2 = ry * cpitch - z1 * spitch;
      const z2 = ry * spitch + z1 * cpitch;
      // Mild perspective for solid depth clarity
      const camDist = 420;
      const persp = camDist / (camDist - z2);
      return {
        sx: cx + x1 * scale * persp,
        sy: cy - y2 * scale * persp,
        depth: z2,
        persp: persp
      };
    }

    function draw3DCanvas() {
      const setup = setupHiDPICanvas(c3d, 560, 310);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();
      const amp = getLoadFactor();
      const exFrac = state.explodePct / 100;

      ctx.fillStyle = P.bgWell;
      ctx.fillRect(0, 0, w, h);

      // Subtle drafting grid
      ctx.strokeStyle = P.grid;
      ctx.lineWidth = 1;
      for (let gx = 28; gx < w; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 28; gy < h; gy += 28) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      const cyaw = Math.cos(state.yaw), syaw = Math.sin(state.yaw);
      const cpitch = Math.cos(state.pitch), spitch = Math.sin(state.pitch);
      const maxSpan = Math.max(L_MM, H_MM + state.thicknessMm * 1.15);
      const scale = Math.min(w, h) / (maxSpan * 1.28) * 1.15;
      const cx = w * 0.50;
      const cy = h * 0.49;

      const proj = function (x, y, z) {
        return project3D(x, y, z, cx, cy, scale, cyaw, syaw, cpitch, spitch);
      };

      // Precompute deformed 3D node positions
      const defNodes3 = mesh3D.nodes.map(function (n) {
        return deform3D(n.x, n.y, n.z, amp);
      });

      // Fixed back-plane support frame at x = 0
      const tHalf = state.thicknessMm * 0.5;
      const hHalf = H_MM * 0.5;
      const wallCorners = [
        proj(0, -hHalf * 1.2, -tHalf * 1.2),
        proj(0,  hHalf * 1.2, -tHalf * 1.2),
        proj(0,  hHalf * 1.2,  tHalf * 1.2),
        proj(0, -hHalf * 1.2,  tHalf * 1.2)
      ];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wallCorners[0].sx, wallCorners[0].sy);
      for (let k = 1; k < 4; k++) ctx.lineTo(wallCorners[k].sx, wallCorners[k].sy);
      ctx.closePath();
      ctx.fillStyle = P.dark ? 'rgba(39,39,39,0.55)' : 'rgba(228,228,231,0.55)';
      ctx.fill();
      ctx.strokeStyle = P.clampStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Undeformed bounding box wireframe ghost
      if (state.showDeflected) {
        const boxPts = [
          proj(0, -hHalf, -tHalf), proj(L_MM, -hHalf, -tHalf),
          proj(L_MM, hHalf, -tHalf), proj(0, hHalf, -tHalf),
          proj(0, -hHalf, tHalf), proj(L_MM, -hHalf, tHalf),
          proj(L_MM, hHalf, tHalf), proj(0, hHalf, tHalf)
        ];
        ctx.save();
        ctx.strokeStyle = P.ghost;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        for (let e = 0; e < HEX_EDGES.length; e++) {
          const a = boxPts[HEX_EDGES[e][0]], b = boxPts[HEX_EDGES[e][1]];
          ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        }
        ctx.restore();
      }

      // Light direction in camera space for crisp flat engineering Lambert shading
      const lightDir = [0.42, 0.65, 0.63];
      const faceList = [];
      const gaussList = [];
      const partCx = L_MM * 0.5;
      const translucent = state.showGaussPts;

      for (let ei = 0; ei < mesh3D.elements.length; ei++) {
        const el = mesh3D.elements[ei];
        const isHex = el.type === 'HEX8';
        const nCount = el.nodes.length;

        // Element deformed centroid
        let dcx = 0, dcy = 0, dcz = 0;
        for (let k = 0; k < nCount; k++) {
          const dn = defNodes3[el.nodes[k]];
          dcx += dn.x; dcy += dn.y; dcz += dn.z;
        }
        dcx /= nCount; dcy /= nCount; dcz /= nCount;

        const exDx = (dcx - partCx) * exFrac * 0.90;
        const exDy = dcy * exFrac * 1.15;
        const exDz = dcz * exFrac * 1.25;
        const shrink = 1 - exFrac * 0.22;

        const ePts = new Array(nCount);
        const eProj = new Array(nCount);
        for (let k = 0; k < nCount; k++) {
          const dn = defNodes3[el.nodes[k]];
          const px = dcx + (dn.x - dcx) * shrink + exDx;
          const py = dcy + (dn.y - dcy) * shrink + exDy;
          const pz = dcz + (dn.z - dcz) * shrink + exDz;
          ePts[k] = [px, py, pz];
          eProj[k] = proj(px, py, pz);
        }

        const sNorm = stress3DNorm(el.cx, el.cy, el.cz);
        const baseRGB = stressColorRGB(sNorm, P.dark);
        const localFaces = isHex ? HEX_FACES : TET_FACES;

        for (let fi = 0; fi < localFaces.length; fi++) {
          const lf = localFaces[fi];
          let avgDepth = 0;
          const screenPts = [];
          for (let k = 0; k < lf.length; k++) {
            const sp = eProj[lf[k]];
            avgDepth += sp.depth;
            screenPts.push(sp);
          }
          avgDepth /= lf.length;

          // Compute world face normal for crisp flat shading
          const p0 = ePts[lf[0]], p1 = ePts[lf[1]], p2 = ePts[lf[2]];
          const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
          const v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
          const nrm = vecCross(u, v);
          const nLen = vecLen(nrm) || 1;
          // Rotate normal into view space
          const nx1 = (nrm[0] / nLen) * cyaw + (nrm[2] / nLen) * syaw;
          const nz1 = -(nrm[0] / nLen) * syaw + (nrm[2] / nLen) * cyaw;
          const ny2 = (nrm[1] / nLen) * cpitch - nz1 * spitch;
          const nz2 = (nrm[1] / nLen) * spitch + nz1 * cpitch;
          const ndotl = Math.abs(nx1 * lightDir[0] + ny2 * lightDir[1] + nz2 * lightDir[2]);
          const shade = 0.72 + 0.30 * ndotl;

          faceList.push({
            depth: avgDepth,
            pts: screenPts,
            rgb: baseRGB,
            shade: shade
          });
        }

        // Exact 8 internal 2x2x2 Gauss points for HEX8, or 1 centroid Gauss point for TET4
        if (state.showGaussPts) {
          if (isHex) {
            for (let g = 0; g < 8; g++) {
              const gp = HEX_GAUSS[g];
              let gx = 0, gy = 0, gz = 0;
              for (let k = 0; k < 8; k++) {
                const sg = HEX_SIGNS[k];
                const N = 0.125 * (1 + sg[0] * gp[0]) * (1 + sg[1] * gp[1]) * (1 + sg[2] * gp[2]);
                gx += N * ePts[k][0];
                gy += N * ePts[k][1];
                gz += N * ePts[k][2];
              }
              gaussList.push(proj(gx, gy, gz));
            }
          } else {
            gaussList.push(proj(dcx + exDx, dcy + exDy, dcz + exDz));
          }
        }
      }

      // Painter's algorithm sort (back-to-front)
      faceList.sort(function (a, b) { return a.depth - b.depth; });

      const faceAlpha = translucent ? (P.dark ? 0.24 : 0.22) : 0.90;
      const edgeStroke = translucent ? P.wireDim : P.wire;
      for (let i = 0; i < faceList.length; i++) {
        const f = faceList[i];
        ctx.beginPath();
        ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
        for (let k = 1; k < f.pts.length; k++) ctx.lineTo(f.pts[k].sx, f.pts[k].sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(f.rgb, f.shade, faceAlpha);
        ctx.fill();
        ctx.strokeStyle = edgeStroke;
        ctx.lineWidth = translucent ? 0.85 : 0.9;
        ctx.stroke();
      }

      // Draw internal Gauss points cleanly when toggled on
      if (state.showGaussPts && gaussList.length) {
        gaussList.sort(function (a, b) { return a.depth - b.depth; });
        ctx.fillStyle = P.amber;
        ctx.strokeStyle = P.dark ? '#000000' : '#FFFFFF';
        ctx.lineWidth = 0.9;
        for (let i = 0; i < gaussList.length; i++) {
          const gp = gaussList[i];
          ctx.beginPath();
          ctx.arc(gp.sx, gp.sy, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // 3D Node IDs & 3D RGB DOF Triads (u_x, u_y, u_z)
      if (state.showNodeIds || state.showDofArrows) {
        const occupied = {};
        for (let ni = 0; ni < mesh3D.nodes.length; ni++) {
          const rn = mesh3D.nodes[ni];
          const isSurface = rn.ix === 0 || rn.ix === mesh3D.nx ||
                            rn.iy === 0 || rn.iy === mesh3D.ny ||
                            rn.iz === 0 || rn.iz === mesh3D.nz;
          if (!isSurface) continue;
          const dn = defNodes3[ni];
          const sp = proj(dn.x, dn.y, dn.z);

          if (state.showNodeIds) {
            ctx.beginPath();
            ctx.arc(sp.sx, sp.sy, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = P.teal;
            ctx.fill();

            const cellKey = Math.floor(sp.sx / 30) + ',' + Math.floor(sp.sy / 18);
            if (!occupied[cellKey]) {
              occupied[cellKey] = true;
              ctx.fillStyle = P.ink;
              ctx.font = '600 9px ' + FONT_MONO;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'bottom';
              ctx.fillText('N' + ni, sp.sx + 4, sp.sy - 2);
            }
          }

          if (state.showDofArrows) {
            const isLead = (rn.ix === mesh3D.nx && rn.iy === mesh3D.ny && rn.iz === mesh3D.nz) ||
                           (rn.ix === Math.floor(mesh3D.nx * 0.5) && rn.iy === mesh3D.ny && rn.iz === mesh3D.nz);
            if (isLead) {
              draw3DDofTriad(ctx, dn.x, dn.y, dn.z, proj, P);
            }
          }
        }
      }

      // Tip Load Indicator (Vertical Force or Torque Arrow)
      if (state.loadCase === 'bending') {
        const tipTop = deform3D(L_MM, hHalf, 0, amp);
        const sA = proj(tipTop.x, tipTop.y + 22, tipTop.z);
        const sB = proj(tipTop.x, tipTop.y + 2, tipTop.z);
        ctx.strokeStyle = P.coral;
        ctx.fillStyle = P.coral;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sA.sx, sA.sy); ctx.lineTo(sB.sx, sB.sy); ctx.stroke();
        const ang = Math.atan2(sB.sy - sA.sy, sB.sx - sA.sx);
        ctx.beginPath();
        ctx.moveTo(sB.sx, sB.sy);
        ctx.lineTo(sB.sx - 8 * Math.cos(ang - 0.45), sB.sy - 8 * Math.sin(ang - 0.45));
        ctx.lineTo(sB.sx - 8 * Math.cos(ang + 0.45), sB.sy - 8 * Math.sin(ang + 0.45));
        ctx.closePath();
        ctx.fill();
        ctx.font = '600 11px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('F_y', sA.sx, sA.sy - 3);
      } else {
        // Curved torque indicator around tip X-axis
        const rad = Math.max(hHalf, tHalf) * 0.85;
        ctx.strokeStyle = P.coral;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        let prevP = null, lastP = null;
        for (let k = 0; k <= 16; k++) {
          const a = -0.3 + (k / 16) * 2.1;
          const pt = proj(L_MM + 6, Math.cos(a) * rad, Math.sin(a) * rad);
          if (k === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
          prevP = lastP;
          lastP = pt;
        }
        ctx.stroke();
        if (prevP && lastP) {
          const ang = Math.atan2(lastP.sy - prevP.sy, lastP.sx - prevP.sx);
          ctx.fillStyle = P.coral;
          ctx.beginPath();
          ctx.moveTo(lastP.sx, lastP.sy);
          ctx.lineTo(lastP.sx - 8 * Math.cos(ang - 0.5), lastP.sy - 8 * Math.sin(ang - 0.5));
          ctx.lineTo(lastP.sx - 8 * Math.cos(ang + 0.5), lastP.sy - 8 * Math.sin(ang + 0.5));
          ctx.closePath();
          ctx.fill();
          ctx.font = '600 11px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('T_x', lastP.sx + 6, lastP.sy);
        }
      }

      // Live rotating XYZ orientation triad (bottom-left)
      drawOrientationTriad(ctx, 34, h - 30, cyaw, syaw, cpitch, spitch, P);

      // Top-left crisp badge
      const typeLabel = state.elemType3D === 'tet4' ? 'TET4' : 'HEX8';
      const pillTxt = '3D Solid ' + typeLabel + ' · real Z = ' + state.thicknessMm + ' mm (' + mesh3D.nz + ' layers)';
      ctx.font = '600 10px ' + FONT_MONO;
      const pw = ctx.measureText(pillTxt).width + 16;
      roundRectPath(ctx, 10, 10, pw, 22, 6);
      ctx.fillStyle = P.surface;
      ctx.fill();
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = P.teal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillTxt, 18, 21.5);

      if (state.showGaussPts || state.showDofArrows) {
        const gPerEl = state.elemType3D === 'tet4' ? '1 Gauss pt / TET4' : '8 Gauss pts (2×2×2) / HEX8';
        const tag = state.showGaussPts ? gPerEl : '3 DOFs: u_x, u_y, u_z';
        const tw = ctx.measureText(tag).width + 14;
        roundRectPath(ctx, w - tw - 10, 10, tw, 22, 6);
        ctx.fillStyle = P.surface;
        ctx.fill();
        ctx.strokeStyle = state.showGaussPts ? P.amber : P.teal;
        ctx.stroke();
        ctx.fillStyle = state.showGaussPts ? P.amber : P.teal;
        ctx.textAlign = 'center';
        ctx.fillText(tag, w - tw * 0.5 - 10, 21.5);
      }
    }

    function draw3DDofTriad(ctx, x, y, z, proj, P) {
      const len = 14;
      const o = proj(x, y, z);
      const axes = [
        { p: proj(x + len, y, z), color: P.coral, lbl: 'u_x' },
        { p: proj(x, y + len, z), color: P.emerald, lbl: 'u_y' },
        { p: proj(x, y, z + len), color: P.cobalt, lbl: 'u_z' }
      ];
      ctx.lineWidth = 1.9;
      ctx.font = '600 9px ' + FONT_MONO;
      for (let i = 0; i < 3; i++) {
        const a = axes[i];
        ctx.strokeStyle = a.color;
        ctx.fillStyle = a.color;
        ctx.beginPath(); ctx.moveTo(o.sx, o.sy); ctx.lineTo(a.p.sx, a.p.sy); ctx.stroke();
        const ang = Math.atan2(a.p.sy - o.sy, a.p.sx - o.sx);
        ctx.beginPath();
        ctx.moveTo(a.p.sx, a.p.sy);
        ctx.lineTo(a.p.sx - 6 * Math.cos(ang - 0.5), a.p.sy - 6 * Math.sin(ang - 0.5));
        ctx.lineTo(a.p.sx - 6 * Math.cos(ang + 0.5), a.p.sy - 6 * Math.sin(ang + 0.5));
        ctx.closePath();
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.lbl, a.p.sx + Math.cos(ang) * 10, a.p.sy + Math.sin(ang) * 10);
      }
    }

    function drawOrientationTriad(ctx, ox, oy, cyaw, syaw, cpitch, spitch, P) {
      const len = 18;
      const axes = [
        { v: [1, 0, 0], color: P.coral, lbl: 'X' },
        { v: [0, 1, 0], color: P.emerald, lbl: 'Y' },
        { v: [0, 0, 1], color: P.cobalt, lbl: 'Z' }
      ];
      ctx.lineWidth = 1.6;
      ctx.font = '600 9px ' + FONT_MONO;
      for (let i = 0; i < 3; i++) {
        const v = axes[i].v;
        const x1 = v[0] * cyaw + v[2] * syaw;
        const z1 = -v[0] * syaw + v[2] * cyaw;
        const y2 = v[1] * cpitch - z1 * spitch;
        const tx = ox + x1 * len;
        const ty = oy - y2 * len;
        ctx.strokeStyle = axes[i].color;
        ctx.fillStyle = axes[i].color;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(axes[i].lbl, ox + x1 * (len + 8), oy - y2 * (len + 8));
      }
    }

    function drawBoth() {
      draw2DCanvas();
      draw3DCanvas();
    }

    /* --- Event Listeners & Smooth Animation Loop --- */
    if (thickRange) {
      thickRange.addEventListener('input', function () {
        state.thicknessMm = parseInt(thickRange.value, 10) || 12;
        rebuildMeshes();
        drawBoth();
      });
    }
    if (explodeRange) {
      explodeRange.addEventListener('input', function () {
        state.explodePct = parseInt(explodeRange.value, 10) || 0;
        if (explodeVal) explodeVal.textContent = state.explodePct + '%';
        drawBoth();
      });
    }

    const densityBtns = hostEl.querySelectorAll('[data-mc-density]');
    densityBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.density = btn.getAttribute('data-mc-density') || 'medium';
        densityBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        rebuildMeshes();
        drawBoth();
      });
    });

    const elemBtns = hostEl.querySelectorAll('[data-mc-elem3d]');
    elemBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.elemType3D = btn.getAttribute('data-mc-elem3d') || 'hex8';
        elemBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        rebuildMeshes();
        drawBoth();
      });
    });

    const loadBtns = hostEl.querySelectorAll('[data-mc-load]');
    loadBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.loadCase = btn.getAttribute('data-mc-load') || 'bending';
        loadBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        updateComparisonStrip();
        drawBoth();
      });
    });

    const toggleBtns = hostEl.querySelectorAll('[data-mc-toggle]');
    toggleBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-mc-toggle');
        if (!key || !(key in state)) return;
        state[key] = !state[key];
        btn.classList.toggle('active', !!state[key]);
        btn.setAttribute('aria-pressed', state[key] ? 'true' : 'false');
        drawBoth();
      });
    });

    // 2D Hover triangle inspector
    function ptInTri2D(px, py, a, b, c) {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      return !(hasNeg && hasPos);
    }

    if (c2d) {
      c2d.addEventListener('pointermove', function (ev) {
        const rect = c2d.getBoundingClientRect();
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;
        let hit = -1;
        for (let i = 0; i < last2DTrisScreen.length; i++) {
          const t = last2DTrisScreen[i];
          if (ptInTri2D(px, py, t.pts[0], t.pts[1], t.pts[2])) { hit = t.ei; break; }
        }
        if (hit !== state.hover2DElem) {
          state.hover2DElem = hit;
          if (foot2dR) {
            if (hit >= 0) {
              const nds = mesh2D.tris[hit];
              foot2dR.textContent = 'E' + hit + ' [N' + nds[0] + ',N' + nds[1] + ',N' + nds[2] + '] · 6 DOFs · 1 Gauss pt';
            } else {
              foot2dR.textContent = 'Hover triangle to inspect';
            }
          }
          draw2DCanvas();
        }
      });
      c2d.addEventListener('pointerleave', function () {
        if (state.hover2DElem !== -1) {
          state.hover2DElem = -1;
          if (foot2dR) foot2dR.textContent = 'Hover triangle to inspect';
          draw2DCanvas();
        }
      });
    }

    // 3D Pointer drag-to-orbit + double-click reset
    if (c3d) {
      c3d.addEventListener('pointerdown', function (ev) {
        state.dragging = true;
        state.dragLastX = ev.clientX;
        state.dragLastY = ev.clientY;
        c3d.classList.add('is-dragging');
        if (c3d.setPointerCapture) {
          try { c3d.setPointerCapture(ev.pointerId); } catch (_) {}
        }
      });
      c3d.addEventListener('pointermove', function (ev) {
        if (!state.dragging) return;
        const dx = ev.clientX - state.dragLastX;
        const dy = ev.clientY - state.dragLastY;
        state.dragLastX = ev.clientX;
        state.dragLastY = ev.clientY;
        state.yaw += dx * 0.0085;
        state.pitch = clamp(state.pitch + dy * 0.0085, -1.25, 1.25);
        draw3DCanvas();
      });
      const endDrag = function () {
        if (!state.dragging) return;
        state.dragging = false;
        c3d.classList.remove('is-dragging');
      };
      c3d.addEventListener('pointerup', endDrag);
      c3d.addEventListener('pointercancel', endDrag);
      c3d.addEventListener('dblclick', function () {
        state.yaw = -0.58;
        state.pitch = 0.36;
        draw3DCanvas();
      });
    }

    // Theme change + ResizeObserver reactivity (handles Mode 3 tab switches automatically)
    const onThemeChange = function () { drawBoth(); };
    if (global.addEventListener) global.addEventListener('ks-theme-change', onThemeChange);

    let ro = null;
    if (typeof global.ResizeObserver === 'function') {
      try {
        ro = new global.ResizeObserver(function () {
          if (!hostEl.isConnected) return;
          const r = c2d.getBoundingClientRect();
          if (r && r.width > 40) drawBoth();
        });
        ro.observe(hostEl);
      } catch (_) {}
    }

    // Gentle 60fps breathing load loop (only runs while visible & reduced-motion is off)
    let rafId = 0;
    let lastTs = 0;
    function tick(ts) {
      rafId = global.requestAnimationFrame(tick);
      if (!hostEl.isConnected) {
        global.cancelAnimationFrame(rafId);
        return;
      }
      if (prefersReducedMotion() || !state.showDeflected) return;
      if (global.document && global.document.hidden) return;
      const rect = c2d.getBoundingClientRect();
      if (!rect || rect.width < 40 || rect.bottom < 0 || rect.top > (global.innerHeight || 1000)) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      state.phase += dt * 1.9;
      drawBoth();
    }

    rebuildMeshes();
    drawBoth();
    if (typeof global.requestAnimationFrame === 'function') {
      rafId = global.requestAnimationFrame(tick);
    }

    hostEl.__mcCleanup = function () {
      if (rafId && global.cancelAnimationFrame) global.cancelAnimationFrame(rafId);
      if (ro && ro.disconnect) ro.disconnect();
      if (global.removeEventListener) global.removeEventListener('ks-theme-change', onThemeChange);
    };

    return {
      redraw: drawBoth,
      setState: function (patch) {
        if (!patch) return;
        Object.keys(patch).forEach(function (k) {
          if (k in state) state[k] = patch[k];
        });
        if (thickRange) thickRange.value = String(state.thicknessMm);
        if (explodeRange) explodeRange.value = String(state.explodePct);
        rebuildMeshes();
        drawBoth();
      },
      destroy: hostEl.__mcCleanup
    };
  }

  /* ---------- Public API Export ---------- */
  global.FEMMeshTheory = {
    compute2DMeshQuality: compute2DMeshQuality,
    compute3DMeshQuality: compute3DMeshQuality,
    renderElementTheoryCard: renderElementTheoryCard,
    renderConvergenceChart: renderConvergenceChart,
    renderPathStressChart: renderPathStressChart,
    renderQualityHistogram: renderQualityHistogram,
    renderSolverConsole: renderSolverConsole,
    initMeshCompare: initMeshCompare
  };
})(typeof window !== 'undefined' ? window : globalThis);
