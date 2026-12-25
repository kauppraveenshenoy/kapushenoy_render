/* ============================================================================
 * kapushenoy.com/math — Living Math Studio v4 Visual FX & Motion Engine
 * Exports: window.MathFX
 *   - initHeroCanvas(canvasEl) -> { destroy() }
 *   - createTweener()          -> { tweenTo, cancel, isActive }
 *   - createStageFX()          -> { triggerBurst, updateAndDraw, drawHoverPulse,
 *                                   drawFlowDots, drawCinemaOverlay, drawMissionHud }
 * Design system: flat B4 Obsidian (#000000/#181818/#1F1F1F/#272727/#313131) &
 * crisp Day whites, Geist / Geist Mono typography, prefers-reduced-motion safe.
 * ============================================================================ */

window.MathFX = (function () {
  'use strict';

  const FONT_MONO = '"Geist Mono", ui-monospace, monospace';
  const FONT_SANS = '"Geist", -apple-system, BlinkMacSystemFont, sans-serif';

  /* ---------- Utilities ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now()
      : Date.now();
  }

  function prefersReducedMotion() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function isFinePointer() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches
    );
  }

  function isDarkTheme() {
    return Boolean(
      typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.dataset &&
      document.documentElement.dataset.theme === 'dark'
    );
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  }

  /* Safe color -> rgba(r,g,b,a) supporting #RGB, #RRGGBB, rgb(...), rgba(...) */
  function toRGBA(color, alpha) {
    const a = clamp(Number.isFinite(alpha) ? alpha : 1, 0, 1);
    if (typeof color !== 'string' || !color) {
      return `rgba(29, 78, 216, ${a})`;
    }
    const s = color.trim();
    if (s[0] === '#') {
      const hex = s.slice(1);
      if (hex.length === 3) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
          return `rgba(${r}, ${g}, ${b}, ${a})`;
        }
      } else if (hex.length >= 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
          return `rgba(${r}, ${g}, ${b}, ${a})`;
        }
      }
    }
    const rgbMatch = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (rgbMatch) {
      return `rgba(${Math.round(+rgbMatch[1])}, ${Math.round(+rgbMatch[2])}, ${Math.round(+rgbMatch[3])}, ${a})`;
    }
    return `rgba(29, 78, 216, ${a})`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function truncateText(ctx, text, maxWidth) {
    if (!text) return '';
    if (ctx.measureText(text).width <= maxWidth) return text;
    const ell = '\u2026';
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(text.slice(0, mid) + ell).width <= maxWidth) lo = mid;
      else hi = mid - 1;
    }
    return lo > 0 ? text.slice(0, lo).trimEnd() + ell : ell;
  }

  function getDefaultPal(P) {
    if (P && typeof P === 'object') return P;
    const dark = isDarkTheme();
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

  /* ==========================================================================
   * 1. initHeroCanvas(canvasEl)
   *    High-DPI editorial mathematical backdrop for the /math/ hero card:
   *    - Layered travelling Fourier harmonic waves (low opacity under left text)
   *    - Orbiting Euler phasor + coupled epicycle ring on the right side
   *    - Subtle precision coordinate crosshairs
   *    - Delicate cursor wave ripple on fine pointers
   *    - Auto Day / Obsidian Night adaptation, ResizeObserver, IntersectionObserver,
   *      visibilitychange pausing, and reduced-motion static frame
   * ========================================================================== */
  function initHeroCanvas(canvasEl) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function') {
      return { destroy: function () {} };
    }

    const ctx = canvasEl.getContext('2d');
    if (!ctx) {
      return { destroy: function () {} };
    }

    const hostEl = canvasEl.parentElement || canvasEl;
    let destroyed = false;
    let rafId = 0;
    let inView = true;
    let reduced = prefersReducedMotion();
    let finePtr = isFinePointer();

    let w = 0;
    let h = 0;
    let dpr = 1;
    let simTime = 0;
    let lastTs = 0;

    // Fine-pointer interactive state
    const pointer = {
      active: false,
      x: 0,
      y: 0,
      smoothX: 0,
      smoothY: 0,
      alpha: 0,
      lastRippleX: -999,
      lastRippleY: -999,
      lastRippleTs: 0
    };
    const ripples = [];
    const MAX_RIPPLES = 5;

    function heroPalette(dark) {
      return dark ? {
        dark: true,
        ink: '#F5F5F5',
        muted: '#A1A1AA',
        grid: '#272727',
        gridBold: '#313131',
        cobalt: '#60A5FA',
        teal: '#2DD4BF',
        violet: '#A78BFA',
        amber: '#FBBF24',
        emerald: '#34D399'
      } : {
        dark: false,
        ink: '#0A0A0A',
        muted: '#52525B',
        grid: '#F0F0F2',
        gridBold: '#E4E4E7',
        cobalt: '#1D4ED8',
        teal: '#0D9488',
        violet: '#7C3AED',
        amber: '#D97706',
        emerald: '#059669'
      };
    }

    function measureAndResize() {
      if (destroyed) return false;
      const rect = hostEl.getBoundingClientRect
        ? hostEl.getBoundingClientRect()
        : { width: canvasEl.clientWidth || 0, height: canvasEl.clientHeight || 0 };
      const nextW = Math.max(0, Math.round(rect.width || canvasEl.clientWidth || 0));
      const nextH = Math.max(0, Math.round(rect.height || canvasEl.clientHeight || 0));
      if (nextW < 4 || nextH < 4) return false;

      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const bufW = Math.round(nextW * nextDpr);
      const bufH = Math.round(nextH * nextDpr);
      const changed = nextW !== w || nextH !== h || bufW !== canvasEl.width || bufH !== canvasEl.height;

      w = nextW;
      h = nextH;
      dpr = nextDpr;

      if (changed) {
        canvasEl.width = bufW;
        canvasEl.height = bufH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return true;
    }

    function makeHorizontalStroke(color, leftA, midA, peakA, endA) {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, toRGBA(color, leftA));
      grad.addColorStop(0.42, toRGBA(color, midA));
      grad.addColorStop(0.68, toRGBA(color, peakA));
      grad.addColorStop(0.92, toRGBA(color, peakA * 0.92));
      grad.addColorStop(1.0, toRGBA(color, endA));
      return grad;
    }

    function drawCrosshairNode(cx, cy, arm, color, strokeAlpha, haloAlpha) {
      ctx.save();
      if (haloAlpha > 0.002) {
        ctx.fillStyle = toRGBA(color, haloAlpha);
        ctx.beginPath();
        ctx.arc(cx, cy, arm * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = toRGBA(color, strokeAlpha);
      ctx.lineWidth = 1;
      const sx = Math.round(cx) + 0.5;
      const sy = Math.round(cy) + 0.5;
      ctx.beginPath();
      ctx.moveTo(sx - arm, sy);
      ctx.lineTo(sx - 3, sy);
      ctx.moveTo(sx + 3, sy);
      ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm);
      ctx.lineTo(sx, sy - 3);
      ctx.moveTo(sx, sy + 3);
      ctx.lineTo(sx, sy + arm);
      ctx.stroke();

      ctx.fillStyle = toRGBA(color, Math.min(1, strokeAlpha * 1.4));
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function renderFrame(t) {
      if (destroyed) return;
      if (w < 4 || h < 4) {
        if (!measureAndResize()) return;
      }

      const dark = isDarkTheme();
      const P = heroPalette(dark);
      const isNarrow = w < 680;
      const isMedium = w >= 680 && w < 960;
      const visScale = isNarrow ? 0.48 : (isMedium ? 0.80 : 1.0);

      // Pure transparent clear so flat B4 surface of .hero-frame shines cleanly
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Responsive Euler Phasor Ring geometry (right side)
      const ringCx = isNarrow ? w * 0.84 : (isMedium ? w * 0.81 : w * 0.805);
      const ringCy = isNarrow ? h * 0.21 : (isMedium ? h * 0.48 : h * 0.50);
      const ringR = isNarrow
        ? Math.min(h * 0.14, w * 0.16, 54)
        : (isMedium ? Math.min(h * 0.27, w * 0.115, 90) : Math.min(h * 0.34, w * 0.112, 114));

      // Wave anchor where the phasor projects into the travelling Fourier waves
      const waveAnchorX = isNarrow ? ringCx - ringR * 1.15 : ringCx - ringR * 1.42;
      const waveBaseY = ringCy;
      const theta = t * 0.66;
      const waveK = (Math.PI * 2) / Math.max(220, w * 0.37);

      // 1. Subtle precision coordinate lattice & crosshairs (weighted right to protect left headline contrast)
      const gridStep = isNarrow ? 36 : 44;
      const startCol = Math.floor((w * (isNarrow ? 0.45 : 0.34)) / gridStep) * gridStep;
      ctx.save();
      ctx.lineWidth = 1;
      for (let gx = startCol; gx < w - 12; gx += gridStep) {
        const horizFade = clamp((gx - w * (isNarrow ? 0.45 : 0.34)) / (w * 0.42), 0, 1);
        const edgeFade = clamp((w - gx) / 56, 0, 1);
        const colAlpha = horizFade * edgeFade * visScale;
        if (colAlpha < 0.02) continue;

        for (let gy = gridStep; gy < h - 12; gy += gridStep) {
          const vFade = clamp(Math.min(gy, h - gy) / 48, 0, 1);
          const a = colAlpha * vFade;
          if (a < 0.02) continue;

          const isMajor = ((Math.round(gx / gridStep) + Math.round(gy / gridStep)) % 2) === 0;
          if (isMajor) {
            const px = Math.round(gx) + 0.5;
            const py = Math.round(gy) + 0.5;
            ctx.strokeStyle = toRGBA(P.ink, a * (dark ? 0.11 : 0.085));
            ctx.beginPath();
            ctx.moveTo(px - 2.5, py);
            ctx.lineTo(px + 2.5, py);
            ctx.moveTo(px, py - 2.5);
            ctx.lineTo(px, py + 2.5);
            ctx.stroke();
          } else {
            ctx.fillStyle = toRGBA(P.ink, a * (dark ? 0.085 : 0.065));
            ctx.fillRect(Math.round(gx), Math.round(gy), 1, 1);
          }
        }
      }

      // Principal equilibrium axis line
      const axisY = Math.round(waveBaseY) + 0.5;
      ctx.strokeStyle = makeHorizontalStroke(
        P.ink,
        0.015 * visScale,
        0.03 * visScale,
        (dark ? 0.12 : 0.09) * visScale,
        0.03 * visScale
      );
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, axisY);
      ctx.lineTo(w - 16, axisY);
      ctx.stroke();
      ctx.restore();

      // 2. Layered Travelling Fourier Harmonic Waves
      const xEnd = Math.min(w - 12, waveAnchorX);
      const stepPx = isNarrow ? 5 : 3.5;

      function rippleDisplacement(x, y) {
        if (!ripples.length) return 0;
        let disp = 0;
        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i];
          const dist = Math.hypot(x - rp.x, y - rp.y);
          const front = rp.age * 135;
          const delta = dist - front;
          const env = Math.exp(-(delta * delta) / 950) * Math.exp(-rp.age * 2.1);
          disp += Math.sin(delta * 0.11) * env * 6.5;
        }
        return disp;
      }

      // Harmonic definitions (exact epicycle matching coefficients: 0.64, 0.24, 0.12)
      const harmonics = [
        {
          color: P.violet,
          lw: 1.0,
          leftA: 0.018,
          midA: 0.038,
          peakA: dark ? 0.28 : 0.22,
          endA: 0.08,
          fn: (u) => ringR * 0.20 * Math.sin(3 * (theta - waveK * u) - 0.3)
        },
        {
          color: P.teal,
          lw: 1.2,
          leftA: 0.024,
          midA: 0.052,
          peakA: dark ? 0.36 : 0.28,
          endA: 0.12,
          fn: (u) => ringR * 0.32 * Math.sin(2 * (theta - waveK * u) + 0.45)
        },
        {
          color: P.amber,
          lw: 1.05,
          leftA: 0.016,
          midA: 0.035,
          peakA: dark ? 0.24 : 0.20,
          endA: 0.08,
          dash: [4, 5],
          fn: (u) => ringR * 0.64 * Math.sin(theta - waveK * u)
        },
        {
          color: P.cobalt,
          lw: 1.75,
          leftA: 0.036,
          midA: 0.072,
          peakA: dark ? 0.60 : 0.46,
          endA: 0.22,
          composite: true,
          fn: (u) => ringR * (
            0.64 * Math.sin(theta - waveK * u) +
            0.24 * Math.sin(2 * (theta - waveK * u) + 0.45) +
            0.12 * Math.sin(3 * (theta - waveK * u) - 0.3)
          )
        }
      ];

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let hIdx = 0; hIdx < harmonics.length; hIdx++) {
        const hw = harmonics[hIdx];
        ctx.strokeStyle = makeHorizontalStroke(
          hw.color,
          hw.leftA * visScale,
          hw.midA * visScale,
          hw.peakA * visScale,
          hw.endA * visScale
        );
        ctx.lineWidth = hw.lw;
        ctx.setLineDash(hw.dash || []);
        ctx.beginPath();
        let started = false;
        for (let x = 0; x <= xEnd; x += stepPx) {
          const u = waveAnchorX - x;
          let y = waveBaseY - hw.fn(u);
          if (hw.composite && ripples.length) {
            // Keep left headline text zone calm even during cursor ripples
            const calmMask = clamp((x - w * 0.28) / (w * 0.28), 0.18, 1);
            y += rippleDisplacement(x, y) * calmMask;
          }
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        // Ensure exact connection right at x = xEnd
        const uEnd = waveAnchorX - xEnd;
        ctx.lineTo(xEnd, waveBaseY - hw.fn(uEnd));
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Subtle phase markers along the right portion of the composite wave
      if (!isNarrow) {
        const nodeCount = 4;
        const startX = w * 0.50;
        const spanX = Math.max(40, waveAnchorX - startX);
        for (let i = 0; i < nodeCount; i++) {
          const frac = (i + 0.5) / nodeCount;
          const nx = startX + frac * spanX;
          const u = waveAnchorX - nx;
          const ny = waveBaseY - harmonics[3].fn(u);
          const nAlpha = (0.20 + frac * 0.38) * visScale;
          ctx.fillStyle = toRGBA(P.cobalt, nAlpha * 0.28);
          ctx.beginPath();
          ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = toRGBA(P.cobalt, nAlpha);
          ctx.beginPath();
          ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Orbiting Euler Phasor + Epicycle Ring on the right side
      ctx.save();
      const ringAlpha = visScale;

      // Subtle glowing coordinate crosshair through ring origin
      ctx.strokeStyle = toRGBA(P.ink, (dark ? 0.13 : 0.10) * ringAlpha);
      ctx.lineWidth = 1;
      const rCross = ringR * 1.24;
      ctx.beginPath();
      ctx.moveTo(ringCx - rCross, Math.round(ringCy) + 0.5);
      ctx.lineTo(ringCx + rCross, Math.round(ringCy) + 0.5);
      ctx.moveTo(Math.round(ringCx) + 0.5, ringCy - rCross);
      ctx.lineTo(Math.round(ringCx) + 0.5, ringCy + rCross);
      ctx.stroke();

      // Gentle origin halo (editorial surgical glow, never gaudy)
      ctx.fillStyle = toRGBA(P.cobalt, (dark ? 0.10 : 0.07) * ringAlpha);
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, 14, 0, Math.PI * 2);
      ctx.fill();

      // Outer precision compass ring
      ctx.strokeStyle = toRGBA(P.ink, (dark ? 0.18 : 0.13) * ringAlpha);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Inner primary harmonic guide ring (0.64 * R)
      const r1 = ringR * 0.64;
      ctx.strokeStyle = toRGBA(P.cobalt, (dark ? 0.24 : 0.18) * ringAlpha);
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner core reference ring
      ctx.strokeStyle = toRGBA(P.ink, (dark ? 0.09 : 0.07) * ringAlpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      // Compass ticks every 15 degrees
      ctx.strokeStyle = toRGBA(P.ink, (dark ? 0.18 : 0.14) * ringAlpha);
      ctx.lineWidth = 1;
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const isCard = deg % 90 === 0;
        const inner = ringR - (isCard ? 6.5 : 3.2);
        const outer = ringR + (isCard ? 2.5 : 0);
        ctx.beginPath();
        ctx.moveTo(ringCx + Math.cos(rad) * inner, ringCy - Math.sin(rad) * inner);
        ctx.lineTo(ringCx + Math.cos(rad) * outer, ringCy - Math.sin(rad) * outer);
        ctx.stroke();
      }

      // Coupled Fourier Epicycles: 1st + 2nd + 3rd harmonic -> exact tip matches composite wave!
      const p1x = ringCx + Math.cos(theta) * r1;
      const p1y = ringCy - Math.sin(theta) * r1;

      const r2 = ringR * 0.24;
      const th2 = 2 * theta + 0.45;
      const p2x = p1x + Math.cos(th2) * r2;
      const p2y = p1y - Math.sin(th2) * r2;

      const r3 = ringR * 0.12;
      const th3 = 3 * theta - 0.3;
      const tipX = p2x + Math.cos(th3) * r3;
      const tipY = p2y - Math.sin(th3) * r3;

      // Subtle cos/sin triangle projection on primary phasor
      ctx.strokeStyle = toRGBA(P.teal, (dark ? 0.28 : 0.22) * ringAlpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ringCx, ringCy);
      ctx.lineTo(p1x, ringCy);
      ctx.stroke();
      ctx.strokeStyle = toRGBA(P.amber, (dark ? 0.28 : 0.22) * ringAlpha);
      ctx.beginPath();
      ctx.moveTo(p1x, ringCy);
      ctx.lineTo(p1x, p1y);
      ctx.stroke();

      // Secondary & tertiary epicycle orbit rings
      ctx.strokeStyle = toRGBA(P.teal, (dark ? 0.26 : 0.20) * ringAlpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p1x, p1y, r2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = toRGBA(P.violet, (dark ? 0.26 : 0.20) * ringAlpha);
      ctx.beginPath();
      ctx.arc(p2x, p2y, r3, 0, Math.PI * 2);
      ctx.stroke();

      // Phasor vector arms
      ctx.lineCap = 'round';
      ctx.strokeStyle = toRGBA(P.cobalt, (dark ? 0.72 : 0.56) * ringAlpha);
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(ringCx, ringCy);
      ctx.lineTo(p1x, p1y);
      ctx.stroke();

      ctx.strokeStyle = toRGBA(P.teal, (dark ? 0.65 : 0.52) * ringAlpha);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();

      ctx.strokeStyle = toRGBA(P.violet, (dark ? 0.62 : 0.48) * ringAlpha);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p2x, p2y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Horizontal dashed beam connecting epicycle tip to the travelling composite wave anchor!
      ctx.strokeStyle = toRGBA(P.cobalt, (dark ? 0.42 : 0.34) * ringAlpha);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(waveAnchorX, tipY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Joint & tip telemetry nodes
      ctx.fillStyle = toRGBA(P.ink, (dark ? 0.55 : 0.42) * ringAlpha);
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = toRGBA(P.teal, (dark ? 0.78 : 0.65) * ringAlpha);
      ctx.beginPath();
      ctx.arc(p1x, p1y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = toRGBA(P.violet, (dark ? 0.75 : 0.62) * ringAlpha);
      ctx.beginPath();
      ctx.arc(p2x, p2y, 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Active epicycle tip + wave anchor node with soft concentric ring
      const tipNodes = [[tipX, tipY], [waveAnchorX, tipY]];
      for (let i = 0; i < tipNodes.length; i++) {
        const nx = tipNodes[i][0];
        const ny = tipNodes[i][1];
        ctx.fillStyle = toRGBA(P.cobalt, (dark ? 0.18 : 0.13) * ringAlpha);
        ctx.beginPath();
        ctx.arc(nx, ny, 8.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = toRGBA(P.cobalt, (dark ? 0.45 : 0.34) * ringAlpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = toRGBA(P.cobalt, (dark ? 0.92 : 0.85) * ringAlpha);
        ctx.beginPath();
        ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle editorial monospace axis annotations (desktop/tablet only, B1 12px scale)
      if (!isNarrow && ringR >= 72) {
        ctx.font = `500 12px ${FONT_MONO}`;
        ctx.fillStyle = toRGBA(P.muted, (dark ? 0.50 : 0.44) * ringAlpha);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Re', ringCx + ringR + 8, ringCy - 5);
        ctx.fillText('Im', ringCx + 7, ringCy - ringR - 6);

        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = toRGBA(P.cobalt, (dark ? 0.54 : 0.46) * ringAlpha);
        ctx.fillText('e^(i\u03b8)', ringCx + ringR + 10, ringCy - ringR + 4);
      }
      ctx.restore();

      // 4. Delicate Interactive Cursor Wave Ripples & Crosshair (fine pointers)
      if (finePtr && !reduced) {
        if (ripples.length) {
          ctx.save();
          for (let i = 0; i < ripples.length; i++) {
            const rp = ripples[i];
            const u = clamp(rp.age / rp.maxAge, 0, 1);
            const fade = (1 - u) * (1 - u);
            // Attenuate ripples softly over the left headline area
            const calmMask = clamp((rp.x - w * 0.25) / (w * 0.35), 0.30, 1.0);
            const a1 = fade * (dark ? 0.26 : 0.20) * calmMask * visScale;
            const rOuter = 6 + easeOutCubic(u) * 86;
            const rInner = Math.max(0, rOuter - 16);

            ctx.strokeStyle = toRGBA(P.teal, a1);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rOuter, 0, Math.PI * 2);
            ctx.stroke();

            if (rInner > 4) {
              ctx.strokeStyle = toRGBA(P.cobalt, a1 * 0.65);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, rInner, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        if (pointer.alpha > 0.01) {
          const ptrMask = clamp((pointer.smoothX - w * 0.28) / (w * 0.32), 0.28, 1.0);
          drawCrosshairNode(
            pointer.smoothX,
            pointer.smoothY,
            12,
            P.teal,
            pointer.alpha * (dark ? 0.34 : 0.26) * ptrMask * visScale,
            pointer.alpha * (dark ? 0.08 : 0.05) * ptrMask * visScale
          );
        }
      }
    }

    function step(ts) {
      rafId = 0;
      if (destroyed || reduced || !inView || document.hidden) return;

      if (!lastTs) lastTs = ts;
      const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
      lastTs = ts;
      simTime += dt;

      // Update smooth pointer & ripples
      if (finePtr) {
        const targetAlpha = pointer.active ? 1 : 0;
        const k = 1 - Math.exp(-dt * 9);
        pointer.alpha += (targetAlpha - pointer.alpha) * k;
        pointer.smoothX += (pointer.x - pointer.smoothX) * k;
        pointer.smoothY += (pointer.y - pointer.smoothY) * k;

        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += dt;
          if (ripples[i].age >= ripples[i].maxAge) {
            ripples.splice(i, 1);
          }
        }
      }

      renderFrame(simTime);
      rafId = requestAnimationFrame(step);
    }

    function syncLoop() {
      if (destroyed) return;
      if (reduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        // Single crisp static composition
        renderFrame(1.1);
        return;
      }
      if (inView && !document.hidden) {
        if (!rafId) {
          lastTs = 0;
          rafId = requestAnimationFrame(step);
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    // Fine-pointer interaction bound to hostEl because canvasEl has pointer-events: none
    function onPointerMove(e) {
      if (destroyed || reduced || !finePtr || e.pointerType === 'touch') return;
      const rect = hostEl.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.smoothX = px;
        pointer.smoothY = py;
      }
      pointer.active = true;
      pointer.x = px;
      pointer.y = py;

      const tNow = nowMs();
      const moved = Math.hypot(px - pointer.lastRippleX, py - pointer.lastRippleY);
      if (moved >= 42 && (tNow - pointer.lastRippleTs) >= 130) {
        pointer.lastRippleX = px;
        pointer.lastRippleY = py;
        pointer.lastRippleTs = tNow;
        if (ripples.length >= MAX_RIPPLES) ripples.shift();
        ripples.push({ x: px, y: py, age: 0, maxAge: 1.25 });
      }
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onVisibilityChange() {
      syncLoop();
    }

    function onWindowResize() {
      if (measureAndResize() && reduced) {
        renderFrame(1.1);
      }
    }

    // ResizeObserver
    let resizeObs = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(function () {
        if (measureAndResize()) {
          if (reduced) renderFrame(1.1);
          else syncLoop();
        }
      });
      resizeObs.observe(hostEl);
    } else {
      window.addEventListener('resize', onWindowResize);
    }

    // IntersectionObserver
    let interObs = null;
    if (typeof IntersectionObserver !== 'undefined') {
      interObs = new IntersectionObserver(function (entries) {
        if (!entries || !entries.length) return;
        inView = Boolean(entries[0].isIntersecting);
        syncLoop();
      }, { threshold: 0.01, rootMargin: '80px' });
      interObs.observe(canvasEl);
    }

    // Theme MutationObserver so static reduced-motion frame updates instantly on Day/Night toggle
    let themeObs = null;
    if (typeof MutationObserver !== 'undefined' && document.documentElement) {
      themeObs = new MutationObserver(function () {
        if (!destroyed && (reduced || !rafId)) {
          renderFrame(reduced ? 1.1 : simTime);
        }
      });
      themeObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme']
      });
    }

    // Live reduced-motion preference listener
    const mql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    function onMotionPrefChange(ev) {
      reduced = Boolean(ev.matches);
      syncLoop();
    }
    if (mql) {
      if (mql.addEventListener) mql.addEventListener('change', onMotionPrefChange);
      else if (mql.addListener) mql.addListener(onMotionPrefChange);
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    if (finePtr) {
      hostEl.addEventListener('pointermove', onPointerMove, { passive: true });
      hostEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    // Initial measure, immediate crisp first paint (zero flash), & loop launch
    if (measureAndResize()) {
      renderFrame(reduced ? 1.1 : simTime);
    }
    syncLoop();

    return {
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (resizeObs) resizeObs.disconnect();
        else window.removeEventListener('resize', onWindowResize);
        if (interObs) interObs.disconnect();
        if (themeObs) themeObs.disconnect();
        if (mql) {
          if (mql.removeEventListener) mql.removeEventListener('change', onMotionPrefChange);
          else if (mql.removeListener) mql.removeListener(onMotionPrefChange);
        }
        document.removeEventListener('visibilitychange', onVisibilityChange);
        hostEl.removeEventListener('pointermove', onPointerMove);
        hostEl.removeEventListener('pointerleave', onPointerLeave);
        ripples.length = 0;
        ctx.clearRect(0, 0, w, h);
      }
    };
  }

  /* ==========================================================================
   * 2. createTweener()
   *    Smooth cubic ease-in-out (easeInOutCubic) numeric parameter tweener.
   *    - tweenTo(targetObj, destMap, durationMs = 650, onStep = null, onDone = null)
   *    - cancel()
   *    - isActive() -> boolean
   * ========================================================================== */
  function createTweener() {
    let rafId = 0;
    let active = false;
    let runId = 0;

    function cancel() {
      runId += 1;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      active = false;
    }

    function isActive() {
      return active;
    }

    function tweenTo(targetObj, destMap, durationMs, onStep, onDone, forceAnimate) {
      cancel();
      if (!targetObj || typeof targetObj !== 'object' || !destMap || typeof destMap !== 'object') {
        if (typeof onDone === 'function') onDone();
        return;
      }

      const dur = durationMs === undefined || durationMs === null ? 650 : Number(durationMs);
      const keys = Object.keys(destMap);
      const numTracks = [];

      // Apply non-numeric keys immediately; collect numeric interpolation tracks
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const destVal = destMap[k];
        if (typeof destVal === 'number' && Number.isFinite(destVal)) {
          const curVal = targetObj[k];
          if (typeof curVal === 'number' && Number.isFinite(curVal) && Math.abs(destVal - curVal) > 1e-9) {
            numTracks.push({ key: k, from: curVal, to: destVal });
          } else {
            targetObj[k] = destVal;
          }
        } else {
          targetObj[k] = destVal;
        }
      }

      // Instant set under prefers-reduced-motion (unless explicitly playing), zero duration, or no numeric deltas
      if ((!forceAnimate && prefersReducedMotion()) || !(dur > 0) || numTracks.length === 0) {
        for (let i = 0; i < numTracks.length; i++) {
          targetObj[numTracks[i].key] = numTracks[i].to;
        }
        active = false;
        if (typeof onStep === 'function') onStep(1);
        if (typeof onDone === 'function') onDone();
        return;
      }

      const myRun = runId;
      const startTs = nowMs();
      active = true;

      if (typeof onStep === 'function') {
        onStep(0);
        if (myRun !== runId) return; // cancelled or replaced inside onStep
      }

      function tick(ts) {
        if (myRun !== runId) return;
        const curTs = typeof ts === 'number' && Number.isFinite(ts) ? ts : nowMs();
        const raw = clamp((curTs - startTs) / dur, 0, 1);
        const eased = easeInOutCubic(raw);

        for (let i = 0; i < numTracks.length; i++) {
          const tr = numTracks[i];
          targetObj[tr.key] = raw >= 1 ? tr.to : (tr.from + (tr.to - tr.from) * eased);
        }

        if (raw >= 1) {
          rafId = 0;
          active = false;
          if (typeof onStep === 'function') onStep(1);
          if (myRun === runId && typeof onDone === 'function') onDone();
          return;
        }

        if (typeof onStep === 'function') onStep(eased);
        if (myRun !== runId) return;
        rafId = requestAnimationFrame(tick);
      }

      rafId = requestAnimationFrame(tick);
    }

    return {
      tweenTo: tweenTo,
      cancel: cancel,
      isActive: isActive
    };
  }

  /* ==========================================================================
   * 3. createStageFX()
   *    Per-canvas animation FX manager for the 880x470 simulator canvas.
   *    - triggerBurst(x, y, color)
   *    - updateAndDraw(ctx, W, H, P)
   *    - drawHoverPulse(ctx, x, y, color, t)
   *    - drawFlowDots(ctx, pts, color, t, speed = 1, count = 6)
   *    - drawCinemaOverlay(ctx, W, H, cinemaState, P)
   *    - drawMissionHud(ctx, W, H, evalObj, P)
   * ========================================================================== */
  function createStageFX() {
    const bursts = [];
    const MAX_BURSTS = 8;
    const PARTICLE_COUNT = 18;
    let lastUpdateTs = 0;

    // Mission HUD transition tracker (false -> true triggers celebratory solved flash)
    const missionState = {
      prevSolved: null,
      flashStartTs: -1,
      flashDuration: 2.6
    };

    function triggerBurst(x, y, color) {
      if (prefersReducedMotion()) return;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;

      const col = color || (isDarkTheme() ? '#34D399' : '#059669');
      const particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const baseAngle = (i / PARTICLE_COUNT) * Math.PI * 2;
        // Subtle deterministic angular & speed variation for refined geometric burst
        const jitter = Math.sin(i * 4.37 + x * 0.05) * 0.14;
        const ang = baseAngle + jitter;
        const speed = 78 + ((i * 37) % 100) * 1.15;
        const kind = i % 3; // 0: dot, 1: crisp diamond, 2: micro-dash
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 12,
          size: kind === 1 ? 3.2 : (kind === 2 ? 4.4 : 2.3),
          kind: kind,
          rot: ang,
          life: 0,
          maxLife: 0.68 + (i % 4) * 0.06
        });
      }

      if (bursts.length >= MAX_BURSTS) bursts.shift();
      bursts.push({
        x: x,
        y: y,
        color: col,
        age: 0,
        maxAge: 0.90,
        particles: particles
      });
    }

    function updateAndDraw(ctx, W, H, P) {
      if (!ctx) return;
      const tNow = nowMs();
      const dt = lastUpdateTs ? clamp((tNow - lastUpdateTs) / 1000, 0, 0.05) : (1 / 60);
      lastUpdateTs = tNow;

      if (!bursts.length) return;
      const pal = getDefaultPal(P);
      const drag = Math.pow(0.92, dt * 60);

      ctx.save();
      for (let b = bursts.length - 1; b >= 0; b--) {
        const burst = bursts[b];
        burst.age += dt;
        const bu = clamp(burst.age / burst.maxAge, 0, 1);

        // Expanding primary & secondary geometric rings
        if (bu < 0.78) {
          const ru = clamp(bu / 0.78, 0, 1);
          const re = easeOutCubic(ru);
          const ringAlpha = (1 - ru) * (1 - ru) * (pal.dark ? 0.72 : 0.62);

          ctx.strokeStyle = toRGBA(burst.color, ringAlpha);
          ctx.lineWidth = 2.0 * (1 - ru * 0.55);
          ctx.beginPath();
          ctx.arc(burst.x, burst.y, 8 + re * 44, 0, Math.PI * 2);
          ctx.stroke();

          // Secondary inner crisp geometric ring
          const rInner = 4 + re * 26;
          ctx.strokeStyle = toRGBA(burst.color, ringAlpha * 0.55);
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(burst.x, burst.y, rInner, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // 18 crisp micro-particles
        for (let i = 0; i < burst.particles.length; i++) {
          const pt = burst.particles[i];
          pt.life += dt;
          if (pt.life >= pt.maxLife) continue;

          pt.vx *= drag;
          pt.vy = pt.vy * drag + 48 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;

          const pu = clamp(pt.life / pt.maxLife, 0, 1);
          const alpha = (1 - pu) * (1 - pu) * (pal.dark ? 0.94 : 0.88);
          const sc = 1 - pu * 0.35;

          ctx.fillStyle = toRGBA(burst.color, alpha);
          ctx.strokeStyle = toRGBA(burst.color, alpha);

          if (pt.kind === 0) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size * sc, 0, Math.PI * 2);
            ctx.fill();
          } else if (pt.kind === 1) {
            const s = pt.size * sc;
            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(Math.PI / 4 + pu * 0.8);
            ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
            ctx.restore();
          } else {
            const velAng = Math.atan2(pt.vy, pt.vx);
            const halfLen = pt.size * sc * 0.75;
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pt.x - Math.cos(velAng) * halfLen, pt.y - Math.sin(velAng) * halfLen);
            ctx.lineTo(pt.x + Math.cos(velAng) * halfLen, pt.y + Math.sin(velAng) * halfLen);
            ctx.stroke();
          }
        }

        if (burst.age >= burst.maxAge) {
          bursts.splice(b, 1);
        }
      }
      ctx.restore();
    }

    function drawHoverPulse(ctx, x, y, color, t) {
      if (!ctx || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const col = color || (isDarkTheme() ? '#60A5FA' : '#1D4ED8');
      const time = Number.isFinite(t) ? t : (nowMs() * 0.003);
      const reduced = prefersReducedMotion();

      ctx.save();

      // Subtle translucent telemetry fill
      ctx.fillStyle = toRGBA(col, 0.11);
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();

      if (reduced) {
        // Static precision targeting reticle
        ctx.strokeStyle = toRGBA(col, 0.65);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = toRGBA(col, 0.32);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 21, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Two staggered expanding telemetry rings
        for (let k = 0; k < 2; k++) {
          const phase = ((time * 0.42 + k * 0.5) % 1 + 1) % 1;
          const rad = 10 + easeOutCubic(phase) * 22;
          const alpha = Math.sin(phase * Math.PI) * (1 - phase * 0.65) * 0.68;
          ctx.strokeStyle = toRGBA(col, alpha);
          ctx.lineWidth = 1.6 - phase * 0.7;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Inner breathing precision ring + 4 axis reticle ticks
        const innerR = 11.5 + Math.sin(time * 2.6) * 1.4;
        ctx.strokeStyle = toRGBA(col, 0.78);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, innerR, 0, Math.PI * 2);
        ctx.stroke();

        const tickOut = innerR + 4.5;
        const tickIn = innerR + 1.2;
        ctx.strokeStyle = toRGBA(col, 0.72);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x - tickOut, y); ctx.lineTo(x - tickIn, y);
        ctx.moveTo(x + tickIn, y);  ctx.lineTo(x + tickOut, y);
        ctx.moveTo(x, y - tickOut); ctx.lineTo(x, y - tickIn);
        ctx.moveTo(x, y + tickIn);  ctx.lineTo(x, y + tickOut);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawFlowDots(ctx, pts, color, t, speed, count) {
      if (!ctx || !Array.isArray(pts) || pts.length < 2) return;

      const spd = speed === undefined || speed === null ? 1 : Number(speed);
      const cnt = Math.max(1, Math.min(32, Math.round(count === undefined || count === null ? 6 : count)));
      const time = Number.isFinite(t) ? t : (nowMs() * 0.003);
      const col = color || (isDarkTheme() ? '#2DD4BF' : '#0D9488');
      const reduced = prefersReducedMotion();

      // Normalize polyline points (accept {x,y} or [x,y]) and compute cumulative arc lengths
      const n = pts.length;
      const xs = new Array(n);
      const ys = new Array(n);
      const cum = new Array(n);
      cum[0] = 0;

      for (let i = 0; i < n; i++) {
        const pt = pts[i];
        const px = Array.isArray(pt) ? pt[0] : (pt ? pt.x : NaN);
        const py = Array.isArray(pt) ? pt[1] : (pt ? pt.y : NaN);
        if (!Number.isFinite(px) || !Number.isFinite(py)) return;
        xs[i] = px;
        ys[i] = py;
        if (i > 0) {
          cum[i] = cum[i - 1] + Math.hypot(px - xs[i - 1], py - ys[i - 1]);
        }
      }

      const totalLen = cum[n - 1];
      if (!(totalLen > 2)) return;

      function sampleAtDist(dist) {
        const d = clamp(dist, 0, totalLen);
        let lo = 0;
        let hi = n - 1;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (cum[mid] <= d) lo = mid;
          else hi = mid;
        }
        const segLen = cum[hi] - cum[lo] || 1;
        const frac = (d - cum[lo]) / segLen;
        const dx = xs[hi] - xs[lo];
        const dy = ys[hi] - ys[lo];
        return {
          x: xs[lo] + dx * frac,
          y: ys[lo] + dy * frac,
          tx: dx / segLen,
          ty: dy / segLen
        };
      }

      const phaseOffset = reduced ? 0 : (((time * 0.22 * spd) % 1) + 1) % 1;
      const flowDir = spd < 0 ? -1 : 1;

      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < cnt; i++) {
        const u = reduced
          ? (i + 0.5) / cnt
          : (((i / cnt) + phaseOffset) % 1 + 1) % 1;
        const edgeFade = reduced ? 0.72 : clamp(Math.min(u / 0.06, (1 - u) / 0.06), 0, 1);
        if (edgeFade < 0.02) continue;

        const pos = sampleAtDist(u * totalLen);

        // Sleek trailing wake along negative tangent
        if (!reduced) {
          const wakeLen = Math.min(11, totalLen * 0.09);
          ctx.strokeStyle = toRGBA(col, 0.28 * edgeFade);
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y);
          ctx.lineTo(pos.x - pos.tx * wakeLen * flowDir, pos.y - pos.ty * wakeLen * flowDir);
          ctx.stroke();
        }

        // Soft telemetry halo
        ctx.fillStyle = toRGBA(col, 0.18 * edgeFade);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 5.2, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bead core
        ctx.fillStyle = toRGBA(col, 0.92 * edgeFade);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 2.75, 0, Math.PI * 2);
        ctx.fill();

        // Bright center pinpoint for legibility on both light and Obsidian surfaces
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.82 * edgeFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawCinemaOverlay(ctx, W, H, cinemaState, P) {
      if (!ctx || !cinemaState || !cinemaState.active) return;

      const pal = getDefaultPal(P);
      const accent = cinemaState.color || pal.teal || pal.blue;

      // Normalize progress to 0..1 regardless of whether caller passes 0..1 or 0..100
      let progress = 0;
      if (typeof cinemaState.progress === 'number' && Number.isFinite(cinemaState.progress)) {
        progress = cinemaState.progress > 1 ? cinemaState.progress / 100 : cinemaState.progress;
      } else if (typeof cinemaState.pct === 'number' && Number.isFinite(cinemaState.pct)) {
        progress = cinemaState.pct / 100;
      }
      progress = clamp(progress, 0, 1);

      const totalRaw = cinemaState.total || cinemaState.totalBeats || (Array.isArray(cinemaState.beats) ? cinemaState.beats.length : 3);
      const total = Math.max(1, Math.round(totalRaw));
      const idxRaw = typeof cinemaState.beatIdx === 'number'
        ? cinemaState.beatIdx
        : (typeof cinemaState.index === 'number' ? cinemaState.index : (typeof cinemaState.step === 'number' ? cinemaState.step : 0));
      const stepNum = clamp(Math.round(idxRaw) + 1, 1, total);

      const rawLabel = cinemaState.badge || cinemaState.label || cinemaState.title || cinemaState.caption || 'Live cinema';
      const stepTag = `CINEMA ${stepNum}/${total}`;

      ctx.save();
      const maxPillW = Math.min(W - 48, 480);
      const pillH = 26;
      const pillR = 8; // Exact B3 rounded-lg 8px pill

      ctx.font = `600 12px ${FONT_MONO}`;
      const tagW = ctx.measureText(stepTag).width;
      const fixedW = 14 + 8 + tagW + 14 + 14; // left pad + dot + tag + sep + right pad

      ctx.font = `500 12px ${FONT_SANS}`;
      const availLabelW = Math.max(60, maxPillW - fixedW);
      const cleanLabel = truncateText(ctx, String(rawLabel), availLabelW);
      const labelW = ctx.measureText(cleanLabel).width;

      const pillW = clamp(Math.ceil(fixedW + labelW), 180, maxPillW);
      // Positioned cleanly in the bottom-center breathing strip (y: H-30 .. H-4), clear of all handles & top titles
      const bx = Math.round((W - pillW) / 2);
      const by = H - pillH - 4;

      // Flat B4 surface fill + full-perimeter border (zero background gradient)
      ctx.fillStyle = pal.dark ? 'rgba(24, 24, 24, 0.94)' : 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = pal.dark ? '#313131' : '#E4E4E7';
      ctx.lineWidth = 1;
      roundRectPath(ctx, bx + 0.5, by + 0.5, pillW - 1, pillH - 1, pillR);
      ctx.fill();
      ctx.stroke();

      // Clipped inset 2px flat progress rail along the bottom edge of the 8px pill
      ctx.save();
      roundRectPath(ctx, bx + 1, by + 1, pillW - 2, pillH - 2, Math.max(2, pillR - 1));
      ctx.clip();
      const barY = by + pillH - 3;
      ctx.fillStyle = pal.dark ? '#272727' : '#F4F4F5';
      ctx.fillRect(bx, barY, pillW, 2.5);
      if (progress > 0.002) {
        ctx.fillStyle = accent;
        ctx.fillRect(bx, barY, Math.max(4, pillW * progress), 2.5);
      }
      ctx.restore();

      // Live indicator dot (subtle pulse unless reduced motion)
      const dotX = bx + 13;
      const dotY = by + (pillH - 2) / 2;
      const pulse = prefersReducedMotion() ? 0.5 : (0.5 + 0.5 * Math.sin(nowMs() * 0.006));
      ctx.fillStyle = toRGBA(accent, 0.16 + pulse * 0.14);
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Step counter (Geist Mono 12px semibold)
      const tagX = dotX + 9;
      ctx.font = `600 12px ${FONT_MONO}`;
      ctx.fillStyle = accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(stepTag, tagX, dotY + 0.5);

      // Separator dot
      const sepX = tagX + tagW + 7;
      ctx.fillStyle = pal.subtle || '#71717A';
      ctx.beginPath();
      ctx.arc(sepX, dotY, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Stage badge / caption (Geist 12px medium)
      ctx.font = `500 12px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.fillText(cleanLabel, sepX + 7, dotY + 0.5);

      ctx.restore();
    }

    function drawMissionHud(ctx, W, H, evalObj, P) {
      if (!ctx || !evalObj || typeof evalObj !== 'object') {
        missionState.prevSolved = null;
        return;
      }

      const pal = getDefaultPal(P);
      const solved = Boolean(evalObj.solved);
      const pct = clamp(Number.isFinite(evalObj.pct) ? evalObj.pct : (solved ? 100 : 0), 0, 100);

      // Detect false -> true transition cleanly
      if (missionState.prevSolved === false && solved === true) {
        missionState.flashStartTs = nowMs();
      } else if (!solved) {
        missionState.flashStartTs = -1;
      }
      missionState.prevSolved = solved;

      ctx.save();

      // 1. Celebratory flat emerald "Mission solved" pill flash right after solving
      const flashAge = missionState.flashStartTs >= 0 ? (nowMs() - missionState.flashStartTs) / 1000 : -1;
      if (flashAge >= 0 && flashAge < missionState.flashDuration) {
        const age = flashAge;
        const dur = missionState.flashDuration;
        const inU = clamp(age / 0.28, 0, 1);
        const outU = clamp((dur - age) / 0.45, 0, 1);
        const alpha = Math.min(easeOutCubic(inU), easeOutCubic(outU));
        const shiftY = prefersReducedMotion() ? 0 : (1 - easeOutCubic(inU)) * 8;

        const label = 'Mission solved';
        ctx.font = `600 12px ${FONT_MONO}`;
        const tw = ctx.measureText(label).width;
        const pillW = Math.ceil(tw + 32);
        const pillH = 26;
        const bx = W - pillW - 12;
        const by = H - pillH - 6 + shiftY;

        ctx.globalAlpha = alpha;

        // Subtle expanding perimeter ring during initial 0.55s
        if (!prefersReducedMotion() && age < 0.55) {
          const ru = easeOutCubic(age / 0.55);
          const pad = ru * 8;
          ctx.strokeStyle = toRGBA(pal.emerald, (1 - ru) * 0.55);
          ctx.lineWidth = 1.5;
          roundRectPath(ctx, bx - pad, by - pad, pillW + pad * 2, pillH + pad * 2, 8 + pad * 0.4);
          ctx.stroke();
        }

        // Solid emerald flat pill with var(--surface) contrast text (B4 compliant Day & Dark)
        ctx.fillStyle = pal.emerald;
        roundRectPath(ctx, bx, by, pillW, pillH, 8);
        ctx.fill();

        // Crisp vector checkmark
        const cx = bx + 13;
        const cy = by + pillH / 2;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 0.5);
        ctx.lineTo(cx - 1, cy + 3.5);
        ctx.lineTo(cx + 4.5, cy - 3);
        ctx.stroke();

        ctx.fillStyle = pal.bg;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 23, cy + 0.5);

        ctx.restore();
        return;
      }

      // 2. Subtle bottom-right corner progress arc (only shown when progress > 0 or solved)
      if (pct <= 0 && !solved) {
        ctx.restore();
        return;
      }

      const cx = W - 22;
      const cy = H - 20;
      const ringR = 11.5;
      const accent = solved ? pal.emerald : pal.blue;

      // Flat B4 circular disk
      ctx.fillStyle = pal.dark ? 'rgba(24, 24, 24, 0.92)' : 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = pal.dark ? '#313131' : '#E4E4E7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR + 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Background track arc
      ctx.strokeStyle = pal.dark ? '#272727' : '#E4E4E7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Active progress arc
      const startAng = -Math.PI / 2;
      const endAng = startAng + (pct / 100) * Math.PI * 2;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, startAng, endAng);
      ctx.stroke();

      // Center indicator: crisp vector checkmark when solved, subtle telemetry dot in progress
      if (solved) {
        ctx.strokeStyle = pal.emerald;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 0.3);
        ctx.lineTo(cx - 1.2, cy + 3.2);
        ctx.lineTo(cx + 4.2, cy - 2.8);
        ctx.stroke();
      } else {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    return {
      triggerBurst: triggerBurst,
      updateAndDraw: updateAndDraw,
      drawHoverPulse: drawHoverPulse,
      drawFlowDots: drawFlowDots,
      drawCinemaOverlay: drawCinemaOverlay,
      drawMissionHud: drawMissionHud
    };
  }

  return {
    initHeroCanvas: initHeroCanvas,
    createTweener: createTweener,
    createStageFX: createStageFX
  };
})();
