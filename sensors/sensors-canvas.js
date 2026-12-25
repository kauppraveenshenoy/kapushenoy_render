/* ============================================================================
 * kapushenoy.com/sensors — Photorealistic Circuit, 26 Animated Parts & Graphs
 * Exports window.SensorsCanvas:
 *  - drawPrimerSignal(ctx, W, H, mode, primerParams, t, dark)
 *  - drawCircuitAndGraph(ctx, W, H, item, params, evalRes, t, dark)
 * Zero external dependencies. High-DPI ready. Day & Obsidian Night Mode.
 * ============================================================================ */

(function () {
  'use strict';

  const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, sans-serif";
  const FONT_MONO = "'Geist Mono', ui-monospace, SFMono-Regular, monospace";

  /* --------------------------------------------------------------------------
   * 1. Safe Math, Theme & Primitive Helpers
   * -------------------------------------------------------------------------- */
  function safeNum(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : (fallback !== undefined ? fallback : 0);
  }

  function clamp(v, lo, hi) {
    const n = safeNum(v, lo);
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function lerp(a, b, u) {
    return a + (b - a) * u;
  }

  function mapRange(v, inMin, inMax, outMin, outMax) {
    const span = inMax - inMin;
    if (!Number.isFinite(span) || Math.abs(span) < 1e-12) {
      return (outMin + outMax) * 0.5;
    }
    return outMin + ((safeNum(v, inMin) - inMin) / span) * (outMax - outMin);
  }

  function pickParam(params, keys, fallback) {
    if (params && typeof params === 'object') {
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          const n = Number(params[k]);
          if (Number.isFinite(n)) return n;
        }
      }
    }
    return fallback;
  }

  function formatTick(val) {
    const n = safeNum(val, 0);
    const abs = Math.abs(n);
    if (abs < 1e-9) return '0';
    if (abs >= 10000) return (n / 1000).toFixed(0) + 'k';
    if (abs >= 1000) {
      const k = n / 1000;
      return (Math.abs(k - Math.round(k)) < 0.05 ? k.toFixed(0) : k.toFixed(1)) + 'k';
    }
    if (abs >= 100) return String(Math.round(n));
    if (abs >= 10) return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1);
    if (abs >= 1) return Math.abs(n - Math.round(n)) < 0.02 ? String(Math.round(n)) : n.toFixed(1);
    return n.toFixed(2);
  }

  function truncateText(ctx, text, maxW) {
    const str = String(text === undefined || text === null ? '' : text);
    if (!str || maxW <= 8) return '';
    if (ctx.measureText(str).width <= maxW) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rw = Math.max(0, safeNum(w, 0));
    const rh = Math.max(0, safeNum(h, 0));
    const rad = Math.max(0, Math.min(safeNum(r, 0), rw * 0.5, rh * 0.5));
    const sx = safeNum(x, 0);
    const sy = safeNum(y, 0);
    ctx.beginPath();
    ctx.moveTo(sx + rad, sy);
    ctx.lineTo(sx + rw - rad, sy);
    ctx.quadraticCurveTo(sx + rw, sy, sx + rw, sy + rad);
    ctx.lineTo(sx + rw, sy + rh - rad);
    ctx.quadraticCurveTo(sx + rw, sy + rh, sx + rw - rad, sy + rh);
    ctx.lineTo(sx + rad, sy + rh);
    ctx.quadraticCurveTo(sx, sy + rh, sx, sy + rh - rad);
    ctx.lineTo(sx, sy + rad);
    ctx.quadraticCurveTo(sx, sy, sx + rad, sy);
    ctx.closePath();
  }

  function getPalette(dark) {
    if (dark) {
      return {
        mat: '#181818',
        matDot: 'rgba(255,255,255,0.055)',
        card: '#1F1F1F',
        cardAlt: '#272727',
        border: '#313131',
        borderStrong: '#404045',
        ink: '#F4F4F5',
        muted: '#A1A1AA',
        subtle: '#71717A',
        grid: 'rgba(255,255,255,0.08)',
        gridStrong: 'rgba(255,255,255,0.16)',
        cobalt: '#38BDF8',
        cobaltSoft: 'rgba(56,189,248,0.16)',
        teal: '#2DD4BF',
        tealSoft: 'rgba(45,212,191,0.15)',
        amber: '#FBBF24',
        amberSoft: 'rgba(251,191,36,0.16)',
        coral: '#FB7185',
        coralSoft: 'rgba(251,113,133,0.18)',
        emerald: '#34D399',
        emeraldSoft: 'rgba(52,211,153,0.15)',
        violet: '#A78BFA',
        pillBg: '#272727',
        pillBorder: '#3A3A40',
        scopeBg: '#181818',
        shadow: 'rgba(0,0,0,0.45)'
      };
    }
    return {
      mat: '#EEF2F6',
      matDot: 'rgba(15,23,42,0.075)',
      card: '#FFFFFF',
      cardAlt: '#F8FAFC',
      border: '#CBD5E1',
      borderStrong: '#94A3B8',
      ink: '#0F172A',
      muted: '#475569',
      subtle: '#64748B',
      grid: 'rgba(15,23,42,0.075)',
      gridStrong: 'rgba(15,23,42,0.18)',
      cobalt: '#1D4ED8',
      cobaltSoft: 'rgba(29,78,216,0.11)',
      teal: '#0D9488',
      tealSoft: 'rgba(13,148,136,0.12)',
      amber: '#D97706',
      amberSoft: 'rgba(217,119,6,0.13)',
      coral: '#E11D48',
      coralSoft: 'rgba(225,29,72,0.13)',
      emerald: '#059669',
      emeraldSoft: 'rgba(5,150,105,0.12)',
      violet: '#7C3AED',
      pillBg: '#F1F5F9',
      pillBorder: '#CBD5E1',
      scopeBg: '#FFFFFF',
      shadow: 'rgba(15,23,42,0.14)'
    };
  }

  function resolveWireColor(c, fallback) {
    if (!c) return fallback || '#0EA5E9';
    const s = String(c).trim().toLowerCase();
    if (s.startsWith('#') || s.startsWith('rgb')) return c;
    const map = {
      red: '#EF4444',
      crimson: '#E11D48',
      black: '#27272A',
      gnd: '#27272A',
      blue: '#2563EB',
      cobalt: '#2563EB',
      cyan: '#06B6D4',
      teal: '#0D9488',
      green: '#16A34A',
      emerald: '#10B981',
      yellow: '#EAB308',
      amber: '#F59E0B',
      orange: '#F97316',
      purple: '#8B5CF6',
      violet: '#7C3AED',
      white: '#E2E8F0',
      gray: '#64748B',
      grey: '#64748B',
      brown: '#92400E',
      pink: '#EC4899'
    };
    return map[s] || fallback || '#0EA5E9';
  }

  function drawPill(ctx, x, y, text, bg, border, textCol, fontStr, align) {
    ctx.save();
    ctx.font = fontStr || ('600 10px ' + FONT_MONO);
    const padX = 8;
    const h = 20;
    const tw = ctx.measureText(text).width;
    const w = tw + padX * 2;
    let rx = x;
    if (align === 'right') rx = x - w;
    else if (align === 'center') rx = x - w * 0.5;
    roundRect(ctx, rx, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + w * 0.5, y + h * 0.5 + 0.5);
    ctx.restore();
    return w;
  }

  function drawArrowHead(ctx, x, y, angle, size, color) {
    const s = Math.max(2, safeNum(size, 6));
    ctx.save();
    ctx.translate(safeNum(x, 0), safeNum(y, 0));
    ctx.rotate(safeNum(angle, 0));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 1.45, -s * 0.68);
    ctx.lineTo(-s * 1.15, 0);
    ctx.lineTo(-s * 1.45, s * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAxialResistor(ctx, x1, y1, x2, y2, bands, label, dark) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 6) return;
    const ang = Math.atan2(dy, dx);
    const bodyL = Math.min(28, len * 0.58);
    const bodyH = 10;

    ctx.save();
    ctx.translate((x1 + x2) * 0.5, (y1 + y2) * 0.5);
    ctx.rotate(ang);

    // Metallic wire leads
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.lineTo(len * 0.5, 0);
    ctx.stroke();

    // Ceramic beige resistor body
    const bg = ctx.createLinearGradient(0, -bodyH * 0.5, 0, bodyH * 0.5);
    bg.addColorStop(0, '#F5E6C8');
    bg.addColorStop(0.45, '#E4CFA3');
    bg.addColorStop(1, '#B89D6D');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#7C6542';
    ctx.lineWidth = 0.9;
    roundRect(ctx, -bodyL * 0.5, -bodyH * 0.5, bodyL, bodyH, 3.5);
    ctx.fill();
    ctx.stroke();

    // Color bands
    const cols = bands && bands.length ? bands : ['#78350F', '#18181B', '#F97316', '#EAB308'];
    const bandPositions = [-0.30, -0.10, 0.10, 0.32];
    for (let i = 0; i < Math.min(cols.length, 4); i++) {
      ctx.fillStyle = cols[i];
      ctx.fillRect(bodyL * bandPositions[i] - 1.5, -bodyH * 0.5 + 0.6, 3, bodyH - 1.2);
    }

    // Specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(-bodyL * 0.4, -bodyH * 0.34, bodyL * 0.8, 1.8);
    ctx.restore();

    if (label) {
      ctx.save();
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.fillStyle = dark ? '#E4E4E7' : '#334155';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const vertical = Math.abs(dy) > Math.abs(dx);
      if (vertical) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, (x1 + x2) * 0.5 + 9, (y1 + y2) * 0.5);
      } else {
        ctx.fillText(label, (x1 + x2) * 0.5, Math.min(y1, y2) - 8);
      }
      ctx.restore();
    }
  }

  function drawCeramicCap(ctx, cx, cy, label, dark) {
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 5); ctx.lineTo(cx - 4, cy + 14);
    ctx.moveTo(cx + 4, cy + 5); ctx.lineTo(cx + 4, cy + 14);
    ctx.stroke();
    const g = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
    g.addColorStop(0, '#FDE68A');
    g.addColorStop(0.65, '#D97706');
    g.addColorStop(1, '#92400E');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 7.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#451A03';
    ctx.font = '700 6px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('104', cx, cy + 0.5);
    if (label) {
      ctx.fillStyle = dark ? '#A1A1AA' : '#475569';
      ctx.font = '600 7.5px ' + FONT_MONO;
      ctx.fillText(label, cx, cy - 11);
    }
    ctx.restore();
  }

  function drawElectrolyticCap(ctx, cx, cy, r, label, dark) {
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.35, cy + r); ctx.lineTo(cx - r * 0.35, cy + r + 8);
    ctx.moveTo(cx + r * 0.35, cy + r); ctx.lineTo(cx + r * 0.35, cy + r + 8);
    ctx.stroke();
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
    g.addColorStop(0, '#60A5FA');
    g.addColorStop(0.6, '#1E3A8A');
    g.addColorStop(1, '#0F172A');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Silver polarity stripe + top K-vent
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.4, cy); ctx.lineTo(cx + r * 0.4, cy);
    ctx.moveTo(cx, cy - r * 0.4); ctx.lineTo(cx, cy + r * 0.4);
    ctx.stroke();
    if (label) {
      ctx.fillStyle = dark ? '#A1A1AA' : '#475569';
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, cx, cy - r - 3);
    }
    ctx.restore();
  }

  function drawFlybackDiode(ctx, x1, y1, x2, y2, label, dark) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(ang);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0); ctx.lineTo(len * 0.5, 0);
    ctx.stroke();
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 0.9;
    roundRect(ctx, -11, -5, 22, 10, 2);
    ctx.fill();
    ctx.stroke();
    // Silver cathode ring
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(5, -4.5, 3.2, 9);
    ctx.restore();
    if (label) {
      ctx.save();
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.fillStyle = dark ? '#A1A1AA' : '#475569';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, mx, my - 8);
      ctx.restore();
    }
  }

  function tempToColor(norm) {
    const u = clamp(norm, 0, 1);
    if (u < 0.35) {
      const k = u / 0.35;
      return 'rgb(' + Math.round(lerp(56, 20, k)) + ',' + Math.round(lerp(189, 184, k)) + ',' + Math.round(lerp(248, 166, k)) + ')';
    }
    if (u < 0.7) {
      const k = (u - 0.35) / 0.35;
      return 'rgb(' + Math.round(lerp(20, 245, k)) + ',' + Math.round(lerp(184, 158, k)) + ',' + Math.round(lerp(166, 11, k)) + ')';
    }
    const k = (u - 0.7) / 0.3;
    return 'rgb(' + Math.round(lerp(245, 225, k)) + ',' + Math.round(lerp(158, 29, k)) + ',' + Math.round(lerp(11, 72, k)) + ')';
  }

  /* --------------------------------------------------------------------------
   * 2. PRIMER SIGNAL OSCILLOSCOPE (840 x 210 logical)
   * -------------------------------------------------------------------------- */
  function drawPrimerSignal(ctx, W, H, mode, primerParams, t, dark) {
    if (!ctx) return;
    const logW = 840;
    const logH = 210;
    const cw = (Number.isFinite(W) && W > 20) ? W : logW;
    const ch = (Number.isFinite(H) && H > 20) ? H : logH;
    const time = safeNum(t, 0);
    const pal = getPalette(!!dark);
    const p = (primerParams && typeof primerParams === 'object') ? primerParams : {};

    let rawDuty = pickParam(p, ['duty', 'dutyPct', 'pwm'], 50);
    if (rawDuty > 0 && rawDuty < 1) rawDuty *= 100;
    const voltage = clamp(pickParam(p, ['voltage', 'v', 'volts'], 3.2), 0, 5);
    const duty = clamp(rawDuty, 0, 100);
    const freq = clamp(pickParam(p, ['freq', 'frequency', 'hz'], 2), 0.25, 10);
    const hasPullupKey = (p.pullup !== undefined || p.pullUp !== undefined || p.floating !== undefined);
    const pullup = p.pullup !== undefined ? !!p.pullup : (p.pullUp !== undefined ? !!p.pullUp : (p.floating !== undefined ? !p.floating : true));

    const mRaw = String(mode || 'analog').toLowerCase();
    const m = (mRaw.indexOf('dig') >= 0) ? 'digital'
      : (mRaw.indexOf('pwm') >= 0) ? 'pwm'
      : (mRaw.indexOf('bus') >= 0 || mRaw.indexOf('i2c') >= 0 || mRaw.indexOf('wire') >= 0) ? 'bus'
      : 'analog';

    ctx.save();
    if (Math.abs(cw - logW) > 0.5 || Math.abs(ch - logH) > 0.5) {
      ctx.scale(cw / logW, ch / logH);
    }

    // Outer drafting background
    ctx.fillStyle = pal.mat;
    ctx.fillRect(0, 0, logW, logH);

    // Oscilloscope frame (left main plot) + Readout side card (right)
    const sx = 12, sy = 10, sw = 626, sh = 190;
    const rx = 648, ry = 10, rw = 180, rh = 190;

    roundRect(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = pal.scopeBg;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    roundRect(ctx, rx, ry, rw, rh, 10);
    ctx.fillStyle = pal.card;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner plot region inside oscilloscope frame
    const px = 54, py = 32, pw = 562, ph = 144;

    if (m === 'analog') {
      drawPrimerAnalog(ctx, px, py, pw, ph, rx, ry, rw, rh, voltage, freq, time, pal, dark);
    } else if (m === 'digital') {
      drawPrimerDigital(ctx, px, py, pw, ph, rx, ry, rw, rh, voltage, duty, freq, pullup, hasPullupKey, time, pal, dark);
    } else if (m === 'pwm') {
      drawPrimerPwm(ctx, px, py, pw, ph, rx, ry, rw, rh, duty, freq, time, pal, dark);
    } else {
      drawPrimerBus(ctx, px, py, pw, ph, rx, ry, rw, rh, voltage, duty, freq, time, pal, dark);
    }

    ctx.restore();
  }

  function drawScopeGrid(ctx, px, py, pw, ph, pal, yTicks) {
    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    const cols = 10;
    for (let i = 0; i <= cols; i++) {
      const x = px + (i / cols) * pw;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x, py + ph);
      ctx.stroke();
    }
    const rows = yTicks.length - 1;
    for (let j = 0; j <= rows; j++) {
      const y = py + (j / rows) * ph;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px + pw, y);
      ctx.stroke();

      ctx.fillStyle = pal.subtle;
      ctx.font = '600 9px ' + FONT_MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(yTicks[j], px - 7, y);
    }
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);
    ctx.restore();
  }

  function drawPrimerAnalog(ctx, px, py, pw, ph, rx, ry, rw, rh, voltage, freq, time, pal, dark) {
    drawScopeGrid(ctx, px, py, pw, ph, pal, ['5.0V', '3.75V', '2.5V', '1.25V', '0.0V']);

    // Header legend bar
    ctx.save();
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ANALOG WAVEFORM + 10-BIT ADC QUANTIZATION', px, py - 11);

    // Legend swatches
    ctx.fillStyle = pal.cobalt;
    ctx.fillRect(px + pw - 196, py - 13, 14, 3);
    ctx.fillStyle = pal.muted;
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillText('Continuous V(t)', px + pw - 178, py - 11);

    ctx.fillStyle = pal.amber;
    ctx.fillRect(px + pw - 86, py - 13, 14, 3);
    ctx.fillStyle = pal.muted;
    ctx.fillText('ADC Steps', px + pw - 68, py - 11);
    ctx.restore();

    const amp = Math.min(voltage, 5 - voltage, 1.35);
    const waveV = (u) => {
      const phase = u * freq * Math.PI * 2 - time * (1.2 + freq * 0.22);
      return clamp(voltage + amp * 0.86 * Math.sin(phase) + amp * 0.14 * Math.sin(phase * 2.1 + 0.5), 0, 5);
    };

    // Clip to scope box
    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Subtle shaded area under continuous curve
    const grad = ctx.createLinearGradient(0, py, 0, py + ph);
    grad.addColorStop(0, dark ? 'rgba(56,189,248,0.22)' : 'rgba(29,78,216,0.12)');
    grad.addColorStop(1, 'rgba(56,189,248,0.0)');
    ctx.beginPath();
    ctx.moveTo(px, py + ph);
    const N = 160;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const x = px + u * pw;
      const y = mapRange(waveV(u), 0, 5, py + ph, py);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(px + pw, py + ph);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Continuous smooth analog wave
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const x = px + u * pw;
      const y = mapRange(waveV(u), 0, 5, py + ph, py);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = pal.cobalt;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Quantized staircase overlay (visible discrete sample-and-hold steps illustrating ADC bins)
    const bins = 24;
    const visualLevels = 16; // Exaggerated visual quantization grid so beginners see staircase steps clearly
    ctx.beginPath();
    for (let s = 0; s < bins; s++) {
      const u0 = s / bins;
      const u1 = (s + 1) / bins;
      const vRaw = waveV(u0 + 0.5 / bins);
      const vQuant = Math.round((vRaw / 5) * visualLevels) / visualLevels * 5;
      const x0 = px + u0 * pw;
      const x1 = px + u1 * pw;
      const yq = mapRange(vQuant, 0, 5, py + ph, py);
      if (s === 0) ctx.moveTo(x0, yq);
      else ctx.lineTo(x0, yq);
      ctx.lineTo(x1, yq);
    }
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Sample strobe cursor
    const uProbe = 0.62;
    const xProbe = px + uProbe * pw;
    const vInst = waveV(uProbe);
    const yProbe = mapRange(vInst, 0, 5, py + ph, py);

    ctx.strokeStyle = pal.teal;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xProbe, py);
    ctx.lineTo(xProbe, py + ph);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = pal.tealSoft;
    ctx.beginPath(); ctx.arc(xProbe, yProbe, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.teal;
    ctx.beginPath(); ctx.arc(xProbe, yProbe, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark ? '#181818' : '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Center DC reference dashed line matching slider
    const ySet = mapRange(voltage, 0, 5, py + ph, py);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.22)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(px, ySet); ctx.lineTo(px + pw, ySet);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Bottom axis note
    ctx.save();
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'left';
    ctx.fillText('10-bit ADC Range: 0 .. 1023 counts', px, py + ph + 13);
    ctx.textAlign = 'right';
    ctx.fillText('1 LSB = 5.0V / 1023 = 4.89 mV', px + pw, py + ph + 13);
    ctx.restore();

    // Right readout card
    const adcCode = Math.round((voltage / 5) * 1023);
    drawPrimerReadoutCard(ctx, rx, ry, rw, rh, pal, {
      kicker: '10-BIT ADC CONVERTER',
      formula: 'V = (ADC / 1023) × 5V',
      bigLabel: 'ADC Count (analogRead)',
      bigVal: String(adcCode) + ' / 1023',
      bigColor: pal.cobalt,
      rows: [
        ['Input Voltage', voltage.toFixed(2) + ' V'],
        ['Live Sample', vInst.toFixed(2) + ' V'],
        ['Step Size', '4.89 mV / bit']
      ],
      barRatio: voltage / 5,
      barColor: pal.amber
    });
  }

  function drawPrimerDigital(ctx, px, py, pw, ph, rx, ry, rw, rh, voltage, duty, freq, pullup, hasPullupKey, time, pal, dark) {
    drawScopeGrid(ctx, px, py, pw, ph, pal, ['5.0V', '3.75V', '2.5V', '1.25V', '0.0V']);

    const yIH = mapRange(3.0, 0, 5, py + ph, py);
    const yIL = mapRange(1.5, 0, 5, py + ph, py);
    const isFloatingOnly = hasPullupKey && !pullup;
    const splitX = isFloatingOnly ? px : (px + pw * (hasPullupKey ? 0.70 : 0.57));

    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Logic threshold bands
    ctx.fillStyle = dark ? 'rgba(52,211,153,0.10)' : 'rgba(5,150,105,0.08)';
    ctx.fillRect(px, py, pw, yIH - py);
    ctx.fillStyle = dark ? 'rgba(251,113,133,0.11)' : 'rgba(225,29,72,0.08)';
    ctx.fillRect(px, yIH, pw, yIL - yIH);
    ctx.fillStyle = dark ? 'rgba(56,189,248,0.09)' : 'rgba(29,78,216,0.06)';
    ctx.fillRect(px, yIL, pw, (py + ph) - yIL);

    // Threshold dashed lines
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = pal.emerald;
    ctx.beginPath(); ctx.moveTo(px, yIH); ctx.lineTo(px + pw, yIH); ctx.stroke();
    ctx.strokeStyle = pal.cobalt;
    ctx.beginPath(); ctx.moveTo(px, yIL); ctx.lineTo(px + pw, yIL); ctx.stroke();
    ctx.setLineDash([]);

    // Zone labels on left edge
    ctx.font = '700 8px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.emerald;
    ctx.fillText('V_IH 3.0V · HIGH (1)', px + 6, yIH - 9);
    ctx.fillStyle = pal.coral;
    ctx.fillText('UNDEFINED ZONE (1.5V–3.0V)', px + 6, (yIH + yIL) * 0.5);
    ctx.fillStyle = pal.cobalt;
    ctx.fillText('V_IL 1.5V · LOW (0)', px + 6, yIL + 10);

    // Left Trace: Clean Active Pull-Up Digital 0V / 5V square wave (when pull-up enabled)
    if (!isFloatingOnly) {
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(splitX, py); ctx.lineTo(splitX, py + ph);
      ctx.stroke();
      ctx.setLineDash([]);

      const cycles = Math.max(1.2, freq * 0.85);
      const phaseShift = (time * (0.45 + freq * 0.14)) % 1;
      ctx.beginPath();
      const leftW = splitX - px - 6;
      const stepsL = 130;
      for (let i = 0; i <= stepsL; i++) {
        const u = i / stepsL;
        const cyc = (u * cycles + phaseShift) % 1;
        const high = cyc < 0.55;
        const x = px + u * leftW;
        const y = mapRange(high ? 4.88 : 0.12, 0, 5, py + ph, py);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Right / Full-Width Trace: Floating Pin Electromagnetic Noise Hazard
    const rightX = isFloatingOnly ? px + 2 : splitX + 6;
    const rightW = (px + pw) - rightX;
    ctx.beginPath();
    const stepsR = isFloatingOnly ? 180 : 110;
    const glitches = [];
    let prevZone = 0;
    for (let i = 0; i <= stepsR; i++) {
      const u = i / stepsR;
      const x = rightX + u * rightW;
      const noiseV = clamp(
        2.25
        + 1.08 * Math.sin(u * (isFloatingOnly ? 26.0 : 17.0) - time * 5.2)
        + 0.62 * Math.sin(u * (isFloatingOnly ? 58.0 : 39.0) + time * 9.5)
        + 0.38 * Math.cos(u * (isFloatingOnly ? 96.0 : 67.0) - time * 13.0),
        0.15, 4.85
      );
      const y = mapRange(noiseV, 0, 5, py + ph, py);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      const zone = noiseV > 3.0 ? 1 : (noiseV < 1.5 ? -1 : 0);
      if (i > 4 && zone !== prevZone && zone !== 0) {
        glitches.push({ x: x, y: y });
      }
      prevZone = zone;
    }
    ctx.strokeStyle = pal.coral;
    ctx.lineWidth = isFloatingOnly ? 2.3 : 2.0;
    ctx.stroke();

    // Red false-trigger glitch markers
    for (let g = 0; g < Math.min(glitches.length, isFloatingOnly ? 10 : 6); g++) {
      ctx.fillStyle = pal.coral;
      ctx.beginPath();
      ctx.arc(glitches[g].x, glitches[g].y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive voltage probe marker line
    const yProbe = mapRange(voltage, 0, 5, py + ph, py);
    const logicState = isFloatingOnly ? 'NOISE GLITCH!' : (voltage >= 3.0 ? 'HIGH (1)' : (voltage <= 1.5 ? 'LOW (0)' : 'UNDEFINED!'));
    const probeCol = isFloatingOnly ? pal.coral : (voltage >= 3.0 ? pal.emerald : (voltage <= 1.5 ? pal.cobalt : pal.amber));
    ctx.strokeStyle = probeCol;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(px, yProbe); ctx.lineTo(px + pw, yProbe);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = probeCol;
    ctx.beginPath(); ctx.arc(px + 12, yProbe, 4, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    // Top captions over each half
    ctx.save();
    ctx.font = '700 9px ' + FONT_MONO;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if (isFloatingOnly) {
      ctx.fillStyle = pal.coral;
      ctx.fillText('FLOATING INPUT PIN (PULL-UP OFF — 60Hz EMI FALSE TRIGGERS!)', px, py - 11);
    } else {
      ctx.fillStyle = pal.emerald;
      ctx.fillText('ACTIVE 10kΩ PULL-UP (CLEAN 0V / 5V)', px, py - 11);
      ctx.fillStyle = pal.coral;
      ctx.fillText('FLOATING HAZARD', splitX + 8, py - 11);
    }

    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.fillText('ATmega328P @ 5V: V_IL ≤ 1.5V (0.3×Vcc), V_IH ≥ 3.0V (0.6×Vcc)', px, py + ph + 13);
    ctx.restore();

    drawPrimerReadoutCard(ctx, rx, ry, rw, rh, pal, {
      kicker: 'CMOS LOGIC THRESHOLDS',
      formula: isFloatingOnly ? 'WARNING: FLOATING PIN!' : 'V_IL ≤ 1.5V | V_IH ≥ 3.0V',
      bigLabel: isFloatingOnly ? 'Pin State (No Pull-Up)' : ('Probe (' + voltage.toFixed(2) + ' V) Reads'),
      bigVal: logicState,
      bigColor: probeCol,
      rows: [
        ['Pull-Up State', pullup ? 'ON (10kΩ)' : 'OFF (Floating!)'],
        ['HIGH / LOW', '≥3.0V / ≤1.5V'],
        ['Arduino Fix', 'INPUT_PULLUP']
      ],
      barRatio: voltage / 5,
      barColor: probeCol
    });
  }

  function drawPrimerPwm(ctx, px, py, pw, ph, rx, ry, rw, rh, duty, freq, time, pal, dark) {
    drawScopeGrid(ctx, px, py, pw, ph, pal, ['5.0V', '3.75V', '2.5V', '1.25V', '0.0V']);

    const dFrac = clamp(duty / 100, 0, 1);
    const vAvg = 5.0 * dFrac;
    const cycles = clamp(Math.round(freq * 1.4 + 2), 2, 8);
    const periodPx = pw / cycles;
    const scrollPx = ((time * (28 + freq * 14)) % periodPx);

    ctx.save();
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PULSE-WIDTH MODULATION (5V SQUARE WAVE)', px, py - 11);

    ctx.fillStyle = pal.amber;
    ctx.fillRect(px + pw - 160, py - 13, 14, 3);
    ctx.fillStyle = pal.muted;
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillText('Avg V_eff = ' + vAvg.toFixed(2) + 'V', px + pw - 142, py - 11);
    ctx.restore();

    const yHi = py + 5;
    const yLo = py + ph - 5;
    const yAvg = mapRange(vAvg, 0, 5, yLo, yHi);

    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Fill area under ON pulses
    ctx.fillStyle = dark ? 'rgba(56,189,248,0.18)' : 'rgba(29,78,216,0.12)';
    for (let c = -1; c <= cycles + 1; c++) {
      const x0 = px + c * periodPx - scrollPx;
      const onW = periodPx * dFrac;
      if (onW > 0.5) {
        ctx.fillRect(x0, yHi, onW, yLo - yHi);
      }
    }

    // Crisp square wave outline
    ctx.beginPath();
    if (dFrac <= 0.005) {
      ctx.moveTo(px, yLo); ctx.lineTo(px + pw, yLo);
    } else if (dFrac >= 0.995) {
      ctx.moveTo(px, yHi); ctx.lineTo(px + pw, yHi);
    } else {
      let started = false;
      for (let c = -1; c <= cycles + 1; c++) {
        const x0 = px + c * periodPx - scrollPx;
        const xOn = x0 + periodPx * dFrac;
        const xEnd = x0 + periodPx;
        if (!started) {
          ctx.moveTo(x0, yLo);
          started = true;
        }
        ctx.lineTo(x0, yHi);
        ctx.lineTo(xOn, yHi);
        ctx.lineTo(xOn, yLo);
        ctx.lineTo(xEnd, yLo);
      }
    }
    ctx.strokeStyle = pal.cobalt;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Bold dashed Average Effective Voltage bar
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(px, yAvg);
    ctx.lineTo(px + pw, yAvg);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pill tag on the Average Voltage line
    const tagY = clamp(yAvg - 11, py + 4, py + ph - 24);
    drawPill(
      ctx,
      px + pw - 8,
      tagY,
      'V_avg = ' + vAvg.toFixed(2) + ' V (' + Math.round(duty) + '%)',
      dark ? '#2A2212' : '#FFFBEB',
      pal.amber,
      pal.amber,
      '700 9px ' + FONT_MONO,
      'right'
    );

    // Annotate t_ON bracket on first visible full cycle
    const bx0 = px + periodPx - scrollPx;
    if (dFrac > 0.14 && dFrac < 0.92 && periodPx > 55) {
      const bY = py + 16;
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx0 + 2, bY); ctx.lineTo(bx0 + periodPx * dFrac - 2, bY);
      ctx.stroke();
      ctx.fillStyle = pal.teal;
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('t_ON', bx0 + periodPx * dFrac * 0.5, bY + 10);
    }

    ctx.restore();

    ctx.save();
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'left';
    ctx.fillText('UNO Hardware PWM: ~D3, ~D5, ~D6, ~D9, ~D10, ~D11 (490 / 980 Hz)', px, py + ph + 13);
    ctx.restore();

    const pwmByte = Math.round(dFrac * 255);
    drawPrimerReadoutCard(ctx, rx, ry, rw, rh, pal, {
      kicker: 'PWM AVERAGE VOLTAGE',
      formula: 'V_avg = 5V × Duty',
      bigLabel: 'Effective Average V',
      bigVal: vAvg.toFixed(2) + ' V',
      bigColor: pal.amber,
      rows: [
        ['Duty Cycle', Math.round(duty) + ' %'],
        ['analogWrite()', pwmByte + ' / 255'],
        ['Peak Rails', '0.0V / 5.0V']
      ],
      barRatio: dFrac,
      barColor: pal.cobalt
    });
  }

  function drawPrimerBus(ctx, px, py, pw, ph, rx, ry, rw, rh, voltage, duty, freq, time, pal, dark) {
    // 20-slot I2C frame: IDLE, START, 7-bit Addr 0x68 (1101000), R/W(0), ACK(0), 8-bit Data, ACK(0), STOP, IDLE
    const dataByte = clamp(Math.round((voltage / 5) * 255), 0, 255);
    const addrBits = [1, 1, 0, 1, 0, 0, 0]; // 0x68
    const dataBits = [];
    for (let b = 7; b >= 0; b--) dataBits.push((dataByte >> b) & 1);

    // Build bit frame slots: { type, bit, label }
    const slots = [
      { type: 'idle', bit: 1 },
      { type: 'start', bit: 0 }
    ];
    for (let i = 0; i < 7; i++) slots.push({ type: 'addr', bit: addrBits[i] });
    slots.push({ type: 'rw', bit: 0 });
    slots.push({ type: 'ack', bit: 0 });
    for (let i = 0; i < 8; i++) slots.push({ type: 'data', bit: dataBits[i] });
    slots.push({ type: 'ack', bit: 0 });
    slots.push({ type: 'stop', bit: 1 });
    slots.push({ type: 'idle', bit: 1 });

    const totalSlots = slots.length; // 22 slots
    const slotW = pw / 16.5;
    const frameW = totalSlots * slotW;
    const scrollOffset = (time * (22 + freq * 14)) % frameW;

    // Header
    ctx.save();
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('I2C 2-WIRE BUS FRAME (SCL CLOCK + SDA DATA)', px, py - 11);
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.teal;
    ctx.textAlign = 'right';
    ctx.fillText('Addr 0x68 · Data 0x' + dataByte.toString(16).toUpperCase().padStart(2, '0'), px + pw, py - 11);
    ctx.restore();

    // Frame outline & horizontal channel split
    const sclTop = py + 24;
    const sclBot = py + 66;
    const sdaTop = py + 88;
    const sdaBot = py + 132;

    ctx.save();
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);

    // Track divider
    ctx.strokeStyle = pal.gridStrong;
    ctx.beginPath();
    ctx.moveTo(px, py + 76); ctx.lineTo(px + pw, py + 76);
    ctx.stroke();

    // Channel labels on left margin
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.cobalt;
    ctx.fillText('SCL', px - 8, (sclTop + sclBot) * 0.5 - 5);
    ctx.font = '600 7.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.fillText('CLK', px - 8, (sclTop + sclBot) * 0.5 + 7);

    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.fillStyle = pal.teal;
    ctx.fillText('SDA', px - 8, (sdaTop + sdaBot) * 0.5 - 5);
    ctx.font = '600 7.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.fillText('DATA', px - 8, (sdaTop + sdaBot) * 0.5 + 7);

    // Clip waveform drawing
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Horizontal HIGH/LOW guides
    ctx.strokeStyle = pal.grid;
    ctx.setLineDash([3, 3]);
    [sclTop, sclBot, sdaTop, sdaBot].forEach((gy) => {
      ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px + pw, gy); ctx.stroke();
    });
    ctx.setLineDash([]);

    const segColors = {
      start: pal.amber,
      addr: pal.cobalt,
      rw: pal.violet,
      ack: pal.emerald,
      data: pal.teal,
      stop: pal.coral
    };

    const drawFrameCopy = (baseX) => {
      // Segment top header brackets
      const groups = [
        { s: 1, len: 1, txt: 'START', col: segColors.start },
        { s: 2, len: 7, txt: '7-bit Addr 0x68', col: segColors.addr },
        { s: 9, len: 1, txt: 'W', col: segColors.rw },
        { s: 10, len: 1, txt: 'ACK', col: segColors.ack },
        { s: 11, len: 8, txt: '8-bit Data 0x' + dataByte.toString(16).toUpperCase().padStart(2, '0'), col: segColors.data },
        { s: 19, len: 1, txt: 'ACK', col: segColors.ack },
        { s: 20, len: 1, txt: 'STOP', col: segColors.stop }
      ];
      for (let g = 0; g < groups.length; g++) {
        const gr = groups[g];
        const gx = baseX + gr.s * slotW;
        const gw = gr.len * slotW;
        if (gx + gw < px - 10 || gx > px + pw + 10) continue;
        ctx.fillStyle = gr.col;
        ctx.globalAlpha = dark ? 0.22 : 0.14;
        roundRect(ctx, gx + 1, py + 4, gw - 2, 15, 3);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = gr.col;
        ctx.font = '700 8px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(truncateText(ctx, gr.txt, gw - 4), gx + gw * 0.5, py + 11.5);
      }

      // Vertical slot grid & bit numbers
      for (let i = 0; i < totalSlots; i++) {
        const x0 = baseX + i * slotW;
        if (x0 + slotW < px || x0 > px + pw) continue;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(x0, py + 20); ctx.lineTo(x0, py + ph); ctx.stroke();

        const sl = slots[i];
        if (sl.type === 'addr' || sl.type === 'data' || sl.type === 'rw' || sl.type === 'ack') {
          ctx.fillStyle = segColors[sl.type] || pal.muted;
          ctx.font = '700 8.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(sl.bit), x0 + slotW * 0.5, sdaBot + 7);
        }
      }

      // Draw SCL clock path
      ctx.beginPath();
      for (let i = 0; i < totalSlots; i++) {
        const x0 = baseX + i * slotW;
        const sl = slots[i];
        if (sl.type === 'idle') {
          if (i === 0) ctx.moveTo(x0, sclTop); else ctx.lineTo(x0, sclTop);
          ctx.lineTo(x0 + slotW, sclTop);
        } else if (sl.type === 'start') {
          ctx.lineTo(x0 + slotW * 0.72, sclTop);
          ctx.lineTo(x0 + slotW * 0.72, sclBot);
          ctx.lineTo(x0 + slotW, sclBot);
        } else if (sl.type === 'stop') {
          ctx.lineTo(x0 + slotW * 0.25, sclBot);
          ctx.lineTo(x0 + slotW * 0.25, sclTop);
          ctx.lineTo(x0 + slotW, sclTop);
        } else {
          // Regular clock pulse: LOW -> HIGH -> LOW
          ctx.lineTo(x0 + slotW * 0.22, sclBot);
          ctx.lineTo(x0 + slotW * 0.22, sclTop);
          ctx.lineTo(x0 + slotW * 0.76, sclTop);
          ctx.lineTo(x0 + slotW * 0.76, sclBot);
          ctx.lineTo(x0 + slotW, sclBot);
        }
      }
      ctx.strokeStyle = pal.cobalt;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Draw SDA data path
      ctx.beginPath();
      for (let i = 0; i < totalSlots; i++) {
        const x0 = baseX + i * slotW;
        const sl = slots[i];
        if (sl.type === 'idle') {
          if (i === 0) ctx.moveTo(x0, sdaTop); else ctx.lineTo(x0, sdaTop);
          ctx.lineTo(x0 + slotW, sdaTop);
        } else if (sl.type === 'start') {
          // SDA drops while SCL is HIGH!
          ctx.lineTo(x0 + slotW * 0.38, sdaTop);
          ctx.lineTo(x0 + slotW * 0.38, sdaBot);
          ctx.lineTo(x0 + slotW, sdaBot);
        } else if (sl.type === 'stop') {
          // SDA rises while SCL is HIGH!
          ctx.lineTo(x0 + slotW * 0.62, sdaBot);
          ctx.lineTo(x0 + slotW * 0.62, sdaTop);
          ctx.lineTo(x0 + slotW, sdaTop);
        } else {
          const yLvl = sl.bit ? sdaTop : sdaBot;
          ctx.lineTo(x0 + slotW * 0.08, yLvl);
          ctx.lineTo(x0 + slotW, yLvl);
        }
      }
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.1;
      ctx.stroke();
    };

    drawFrameCopy(px - scrollOffset);
    drawFrameCopy(px - scrollOffset + frameW);
    ctx.restore();

    ctx.save();
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'left';
    ctx.fillText('UNO I2C Pins: A4 (SDA), A5 (SCL) · Open-Drain w/ 4.7kΩ Pull-Ups', px, py + ph + 13);
    ctx.restore();

    drawPrimerReadoutCard(ctx, rx, ry, rw, rh, pal, {
      kicker: 'I2C SERIAL PACKET',
      formula: 'START → 0x68 → ACK → DATA',
      bigLabel: 'Live Payload Byte',
      bigVal: '0x' + dataByte.toString(16).toUpperCase().padStart(2, '0') + ' (' + dataByte + ')',
      bigColor: pal.teal,
      rows: [
        ['Slave Addr', '0x68 (7-bit)'],
        ['Clock Speed', '100 / 400 kHz'],
        ['Bus Pull-Up', '4.7kΩ to VCC']
      ],
      barRatio: dataByte / 255,
      barColor: pal.teal
    });
  }

  function drawPrimerReadoutCard(ctx, rx, ry, rw, rh, pal, info) {
    ctx.save();
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(info.kicker, rx + 12, ry + 12);

    // Formula box
    roundRect(ctx, rx + 10, ry + 28, rw - 20, 22, 5);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.strokeStyle = pal.pillBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = '700 9px ' + FONT_MONO;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateText(ctx, info.formula, rw - 28), rx + rw * 0.5, ry + 39.5);

    // Primary readout
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '600 9px ' + FONT_SANS;
    ctx.fillStyle = pal.muted;
    ctx.fillText(info.bigLabel, rx + 12, ry + 58);

    ctx.font = '700 17px ' + FONT_MONO;
    ctx.fillStyle = info.bigColor;
    ctx.fillText(truncateText(ctx, info.bigVal, rw - 24), rx + 12, ry + 73);

    // Visual progress bar
    const bx = rx + 12, by = ry + 99, bw = rw - 24, bh = 6;
    roundRect(ctx, bx, by, bw, bh, 3);
    ctx.fillStyle = pal.gridStrong;
    ctx.fill();
    const fillW = clamp(info.barRatio, 0, 1) * bw;
    if (fillW > 1) {
      roundRect(ctx, bx, by, fillW, bh, 3);
      ctx.fillStyle = info.barColor;
      ctx.fill();
    }

    // Key-value rows
    let rowY = ry + 116;
    for (let i = 0; i < info.rows.length; i++) {
      const r = info.rows[i];
      ctx.font = '500 9.5px ' + FONT_SANS;
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'left';
      ctx.fillText(r[0], rx + 12, rowY);
      ctx.font = '700 9.5px ' + FONT_MONO;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'right';
      ctx.fillText(r[1], rx + rw - 12, rowY);
      rowY += 21;
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 3. MAIN CIRCUIT + LIVE DATASHEET GRAPH CANVAS (900 x 440 logical)
   * -------------------------------------------------------------------------- */
  function drawCircuitAndGraph(ctx, W, H, item, params, evalRes, t, dark) {
    if (!ctx) return;
    const logW = 900;
    const logH = 440;
    const cw = (Number.isFinite(W) && W > 20) ? W : logW;
    const ch = (Number.isFinite(H) && H > 20) ? H : logH;
    const time = safeNum(t, 0);
    const pal = getPalette(!!dark);

    const safeItem = (item && typeof item === 'object') ? item : {};
    const safeParams = (params && typeof params === 'object') ? params : {};
    const safeEval = (evalRes && typeof evalRes === 'object') ? evalRes : {};
    const circuit = (safeItem.circuit && typeof safeItem.circuit === 'object') ? safeItem.circuit : {};
    const kind = String(circuit.visualKind || safeItem.id || 'tmp36');

    ctx.save();
    if (Math.abs(cw - logW) > 0.5 || Math.abs(ch - logH) > 0.5) {
      ctx.scale(cw / logW, ch / logH);
    }

    // 1. Drafting Mat Background + Subtle Blueprint Dot Grid
    ctx.fillStyle = pal.mat;
    ctx.fillRect(0, 0, logW, logH);
    ctx.fillStyle = pal.matDot;
    for (let gx = 16; gx < logW; gx += 20) {
      for (let gy = 16; gy < logH; gy += 20) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // 2. Left Pane Container (x: 16..508, y: 16..424)
    const lx = 16, ly = 16, lw = 492, lh = 408;
    roundRect(ctx, lx, ly, lw, lh, 12);
    ctx.fillStyle = dark ? '#1F1F1F' : '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = safeEval.danger ? pal.coral : (safeEval.warn ? pal.amber : pal.border);
    ctx.lineWidth = (safeEval.danger || safeEval.warn) ? 1.6 : 1.2;
    ctx.stroke();

    // Resolve active UNO pins from item.circuit.wires & pins
    const activePinMap = collectActiveUnoPins(circuit);

    // 3. Breadboard / Driver Stage (x: 204..496, y: 58..388)
    const isMotorStage = kind.indexOf('motor_') === 0;
    drawBreadboardBase(ctx, 204, 58, 292, 330, dark, isMotorStage);

    // 4. Notched Arduino UNO R3 Miniature PCB (x: 28..184, y: 82..356)
    const unoPins = drawUnoMini(ctx, activePinMap, time, dark, safeEval);

    // 5. External Conditioning / Driver Hardware (x: 214..324, y: 92..354)
    drawConditioningStage(ctx, kind, safeItem, safeParams, safeEval, time, dark);

    // 6. 3D Rounded DuPont Jumper Wires with Animated Current/Signal Dots
    drawJumperWires(ctx, unoPins, circuit, safeEval, time, dark);

    // 7. Authentic Animated Physical Sensor / Motor Artwork (centered ~406, 224)
    drawPhysicalPart(ctx, kind, 408, 224, safeItem, safeParams, safeEval, time, dark);

    // 8. Left Pane Top Header + Live Node Pill + Pulsing Danger/Warning Banner
    drawLeftOverlays(ctx, lx, ly, lw, lh, safeItem, circuit, safeEval, time, pal, dark);

    // 9. Right Pane Dynamic Live Datasheet Graph / Waveform (x: 522..884, y: 16..424)
    drawRightGraphPane(ctx, 522, 16, 362, 408, safeItem, safeParams, safeEval, time, pal, dark);

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 4. Miniature Notched Arduino UNO R3 PCB (x: 28..184, y: 82..356)
   * -------------------------------------------------------------------------- */
  function parseUnoPinKey(rawText) {
    if (!rawText) return null;
    const s = String(rawText).toUpperCase().trim();
    if (/^EXT/.test(s) || /\bEXT\b|\bLIPO\b|\bBATT\b|\bVMOT\b/.test(s)) return null;
    if (/\b3\.?3\s*V\b|\b3V3\b/.test(s)) return '3.3V';
    if (/\b5\s*V\b|\+5V/.test(s)) return '5V';
    if (/\bGND\b|\bGROUND\b/.test(s)) return 'GND';
    const aMatch = /\bA([0-5])\b/.exec(s);
    if (aMatch) return 'A' + aMatch[1];
    const dMatch = /~?D(1[0-3]|[2-9])\b/.exec(s);
    if (dMatch) return 'D' + dMatch[1];
    if (/\bSDA\b/.test(s)) return 'A4';
    if (/\bSCL\b/.test(s)) return 'A5';
    const bareD = /^(1[0-3]|[2-9])$/.exec(s);
    if (bareD) return 'D' + bareD[1];
    return null;
  }

  function extractUnoPinFromWire(w) {
    if (!w) return null;
    const fStr = String(w.from || '').trim();
    const tStr = String(w.to || '').trim();
    const fUp = fStr.toUpperCase();
    const tUp = tStr.toUpperCase();
    // Skip purely external supply wires (EXT+ -> VS/VMOT/VCC/5V/LIPO+)
    if (/^EXT/.test(fUp) || /^EXT/.test(tUp)) return null;
    // Prefer whichever side explicitly mentions UNO
    const fUno = /\bUNO\b/.test(fUp);
    const tUno = /\bUNO\b/.test(tUp);
    if (fUno && !tUno) return parseUnoPinKey(fStr);
    if (tUno && !fUno) return parseUnoPinKey(tStr);
    return parseUnoPinKey(fStr) || parseUnoPinKey(tStr);
  }

  function collectActiveUnoPins(circuit) {
    const active = Object.create(null);
    const wires = Array.isArray(circuit.wires) ? circuit.wires : [];
    for (let i = 0; i < wires.length; i++) {
      const w = wires[i] || {};
      const key = extractUnoPinFromWire(w);
      if (key) active[key] = resolveWireColor(w.color, '#38BDF8');
    }
    const pins = Array.isArray(circuit.pins) ? circuit.pins : [];
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i] || {};
      const key = parseUnoPinKey(p.uno);
      if (key && !active[key]) {
        active[key] = key === '5V' ? '#EF4444' : (key === '3.3V' ? '#F59E0B' : (key === 'GND' ? '#27272A' : '#38BDF8'));
      }
    }
    return active;
  }

  function drawUnoMini(ctx, activePins, time, dark, evalRes) {
    const x = 32, y = 84, w = 148, h = 270;
    const pinCoords = Object.create(null);

    ctx.save();

    // 1. Notched Vertical Arduino UNO R3 Silhouette + Ambient Shadow
    const traceUno = (inset) => {
      const i = inset || 0;
      const lx = x + i, ty = y + i, rx = x + w - i, by = y + h - i;
      const notchY = by + 4 - i;
      const r = Math.max(2, 6 - i);
      ctx.beginPath();
      ctx.moveTo(lx + r, ty);
      ctx.lineTo(rx - r, ty);
      ctx.quadraticCurveTo(rx, ty, rx, ty + r);
      ctx.lineTo(rx, by - 4);
      ctx.lineTo(rx - 18, by - 4);
      ctx.lineTo(rx - 26, notchY);
      ctx.lineTo(lx + 26, notchY);
      ctx.lineTo(lx + 18, by - 4);
      ctx.lineTo(lx, by - 4);
      ctx.lineTo(lx, ty + r);
      ctx.quadraticCurveTo(lx, ty, lx + r, ty);
      ctx.closePath();
    };

    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.55)' : 'rgba(15,23,42,0.24)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    const pcbGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    pcbGrad.addColorStop(0, '#00979E');
    pcbGrad.addColorStop(0.55, '#007E85');
    pcbGrad.addColorStop(1, '#006168');
    ctx.fillStyle = pcbGrad;
    traceUno(0);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#004A50';
    ctx.lineWidth = 1.4;
    traceUno(0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 0.9;
    traceUno(2.5);
    ctx.stroke();

    // Subtle etched copper traces
    ctx.strokeStyle = 'rgba(34,211,238,0.24)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 8; i++) {
      const py = y + 122 + i * 16;
      ctx.beginPath();
      ctx.moveTo(x + 92, py);
      ctx.lineTo(x + 116 + (i % 2) * 5, py);
      ctx.lineTo(x + 132, py - 4);
      ctx.stroke();
    }

    // 4 Brass Mounting Holes
    [[x + 12, y + 14], [x + w - 12, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]].forEach(([mx, my]) => {
      ctx.fillStyle = '#EAB308';
      ctx.beginPath(); ctx.arc(mx, my, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark ? '#1F1F1F' : '#E2E8F0';
      ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, Math.PI * 2); ctx.fill();
    });

    // 2. Brushed Metallic USB-B Port (Top-Left, overhanging y=76)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    const usbG = ctx.createLinearGradient(x + 20, 0, x + 58, 0);
    usbG.addColorStop(0, '#F1F5F9');
    usbG.addColorStop(0.3, '#CBD5E1');
    usbG.addColorStop(0.55, '#94A3B8');
    usbG.addColorStop(0.82, '#E2E8F0');
    usbG.addColorStop(1, '#64748B');
    ctx.fillStyle = usbG;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.1;
    roundRect(ctx, x + 20, y - 8, 38, 36, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 7px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('USB-B', x + 39, y + 12);

    // Tactile RESET button (center-top)
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.8;
    roundRect(ctx, x + 68, y + 5, 14, 12, 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath(); ctx.arc(x + 75, y + 11, 3.3, 0, Math.PI * 2); ctx.fill();

    // 3. Molded Black DC Barrel Jack (Top-Right, overhanging y=77)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    const dcG = ctx.createLinearGradient(x + 92, 0, x + 128, 0);
    dcG.addColorStop(0, '#3F3F46');
    dcG.addColorStop(0.4, '#18181B');
    dcG.addColorStop(1, '#09090B');
    ctx.fillStyle = dcG;
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.1;
    roundRect(ctx, x + 94, y - 7, 32, 34, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 6.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('7-12V', x + 110, y + 12);

    // 4. Arduino UNO R3 Silkscreen + Infinity Badge
    const bx = x + 74, by = y + 48;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10.5px ' + FONT_SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARDUINO', bx, by);
    roundRect(ctx, bx - 22, by + 9, 28, 13, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#007982';
    ctx.font = '800 8.5px ' + FONT_SANS;
    ctx.fillText('UNO', bx - 8, by + 16);
    ctx.fillStyle = '#CCFBF1';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.fillText('R3', bx + 9, by + 16);

    // 5. Glowing ON LED + TX/L Status LEDs
    const drawLed = (lx, ly, col, on, lbl) => {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(lx - 1.5, ly - 2, 9, 4);
      if (on) {
        const g = ctx.createRadialGradient(lx + 3, ly, 0.5, lx + 3, ly, 9);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(lx + 3, ly, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = on ? col : '#27272A';
      ctx.fillRect(lx, ly - 1.4, 6, 2.8);
      ctx.fillStyle = '#CCFBF1';
      ctx.font = '700 6.5px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.fillText(lbl, lx + 10, ly + 0.5);
    };
    const txPulse = Math.sin(time * 7) > 0.35 && !(evalRes && evalRes.danger);
    drawLed(x + 56, y + 81, '#34D399', true, 'ON');
    drawLed(x + 86, y + 81, '#FBBF24', txPulse, 'TX');

    // 6. Vertical 28-pin DIP ATMEGA328P-PU Chip
    const icX = x + 56, icY = y + 102, icW = 34, icH = 122;
    // 14 Silver DIP pins on each side
    ctx.fillStyle = '#CBD5E1';
    for (let i = 0; i < 14; i++) {
      const py = icY + 6 + i * 8.4;
      ctx.fillRect(icX - 4, py, 4.5, 3.2);
      ctx.fillRect(icX + icW - 0.5, py, 4.5, 3.2);
    }
    const icG = ctx.createLinearGradient(icX, 0, icX + icW, 0);
    icG.addColorStop(0, '#27272A');
    icG.addColorStop(0.5, '#18181B');
    icG.addColorStop(1, '#09090B');
    ctx.fillStyle = icG;
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 0.9;
    roundRect(ctx, icX, icY, icW, icH, 2.5);
    ctx.fill();
    ctx.stroke();
    // Pin-1 Half-Moon Notch at top of IC
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(icX + icW * 0.5, icY, 4.8, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    // Rotated ATMEGA328P-PU lettering
    ctx.save();
    ctx.translate(icX + icW * 0.5, icY + icH * 0.5 + 4);
    ctx.rotate(-Math.PI * 0.5);
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 8px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ATMEGA328P-PU', 0, -3);
    ctx.fillStyle = '#71717A';
    ctx.font = '600 6px ' + FONT_MONO;
    ctx.fillText('16MHz AVR', 0, 7);
    ctx.restore();

    // 16MHz Metallic Crystal below IC
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.8;
    roundRect(ctx, x + 59, y + 234, 28, 10, 5);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 6px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('16MHz', x + 73, y + 239.5);

    // 7. Female Pin Headers:
    // Left Edge (Power + Analog): 5V, 3.3V, GND, A0..A5 (9 pins)
    // Right Edge (Digital): D13..D2 (12 pins)
    const leftBank = ['5V', '3.3V', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
    const rightBank = ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2'];
    const pwmSet = { D11: 1, D10: 1, D9: 1, D6: 1, D5: 1, D3: 1 };

    // Left header shroud
    roundRect(ctx, x + 3, y + 40, 12, 208, 2);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Right header shroud
    roundRect(ctx, x + w - 15, y + 36, 12, 218, 2);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < leftBank.length; i++) {
      const id = leftBank[i];
      const px = x + 9;
      const py = y + 51 + i * 22.8;
      const actCol = activePins[id];
      pinCoords[id] = { x: px, y: py, side: 'left' };

      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = actCol || (id === '5V' ? '#EF4444' : '#3F3F46');
      ctx.lineWidth = actCol ? 1.5 : 0.8;
      ctx.fillRect(px - 3.6, py - 3.6, 7.2, 7.2);
      ctx.strokeRect(px - 3.6, py - 3.6, 7.2, 7.2);
      ctx.fillStyle = actCol || (id === '5V' ? '#EF4444' : (id === '3.3V' ? '#FBBF24' : '#52525B'));
      ctx.fillRect(px - 1.6, py - 1.6, 3.2, 3.2);

      ctx.font = (actCol ? '800 ' : '700 ') + '7.5px ' + FONT_MONO;
      ctx.fillStyle = actCol ? '#FFFFFF' : (id === '5V' ? '#FCA5A5' : (id === '3.3V' ? '#FDE047' : '#E2E8F0'));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(id, px + 8, py + 0.5);
    }

    for (let i = 0; i < rightBank.length; i++) {
      const id = rightBank[i];
      const px = x + w - 9;
      const py = y + 46 + i * 17.8;
      const actCol = activePins[id];
      pinCoords[id] = { x: px, y: py, side: 'right' };

      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = actCol || '#3F3F46';
      ctx.lineWidth = actCol ? 1.5 : 0.8;
      ctx.fillRect(px - 3.6, py - 3.6, 7.2, 7.2);
      ctx.strokeRect(px - 3.6, py - 3.6, 7.2, 7.2);
      ctx.fillStyle = actCol || '#52525B';
      ctx.fillRect(px - 1.6, py - 1.6, 3.2, 3.2);

      const lbl = pwmSet[id] ? ('~' + id) : id;
      ctx.font = (actCol ? '800 ' : '700 ') + '7.5px ' + FONT_MONO;
      ctx.fillStyle = actCol ? '#FFFFFF' : (pwmSet[id] ? '#7DD3FC' : '#E2E8F0');
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, px - 8, py + 0.5);
    }

    ctx.restore();
    return pinCoords;
  }

  /* --------------------------------------------------------------------------
   * 5. Breadboard / Driver Stage Base (x: 204..496, y: 58..388)
   * -------------------------------------------------------------------------- */
  function drawBreadboardBase(ctx, bx, by, bw, bh, dark, isMotorStage) {
    ctx.save();
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.14)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    const g = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (isMotorStage) {
      if (dark) {
        g.addColorStop(0, '#27272A');
        g.addColorStop(1, '#1C1C20');
      } else {
        g.addColorStop(0, '#F1F5F9');
        g.addColorStop(1, '#E2E8F0');
      }
    } else {
      if (dark) {
        g.addColorStop(0, '#2B2B2E');
        g.addColorStop(1, '#232326');
      } else {
        g.addColorStop(0, '#FDFDFB');
        g.addColorStop(1, '#EFEFE9');
      }
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = dark ? '#3F3F46' : '#CBD5E1';
    ctx.lineWidth = 1.2;
    roundRect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Top +5V/VCC Red Rail & Bottom GND Blue Rail
    const drawRail = (ry, col, sign, tag) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 18, ry);
      ctx.lineTo(bx + bw - 18, ry);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '700 8.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign, bx + 10, ry);
      ctx.textAlign = 'right';
      ctx.font = '700 7px ' + FONT_MONO;
      ctx.fillText(tag, bx + bw - 20, ry - 6);
    };
    drawRail(by + 16, '#EF4444', '+', isMotorStage ? 'POWER RAIL' : '+VCC');
    drawRail(by + bh - 14, '#2563EB', '−', 'GND');

    // Subtle breadboard tie-point holes in left conditioning zone
    const holeColor = dark ? '#141416' : '#3F3F46';
    const rimColor = dark ? '#3A3A3F' : '#D4D4CC';
    for (let col = 0; col < 10; col++) {
      const hx = bx + 18 + col * 12;
      // Rail holes
      ctx.fillStyle = holeColor;
      ctx.fillRect(hx - 1.4, by + 22, 2.8, 2.8);
      ctx.fillRect(hx - 1.4, by + bh - 24, 2.8, 2.8);
      if (!isMotorStage) {
        for (let r = 0; r < 14; r++) {
          const hy = by + 44 + r * 18;
          ctx.fillStyle = rimColor;
          ctx.fillRect(hx - 2.1, hy - 2.1, 4.2, 4.2);
          ctx.fillStyle = holeColor;
          ctx.fillRect(hx - 1.3, hy - 1.3, 2.6, 2.6);
        }
      }
    }

    // Subtle vertical zone separator between Conditioning/Driver & Physical Part Showcase
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(bx + 124, by + 32);
    ctx.lineTo(bx + 124, by + bh - 30);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 6. External Conditioning / Driver Hardware Stage (x: 214..324, y: 92..354)
   * -------------------------------------------------------------------------- */
  function drawConditioningStage(ctx, kind, item, params, evalRes, time, dark) {
    const cx = 268;
    const cy = 224;
    const anim = (evalRes && evalRes.animState) ? evalRes.animState : {};
    const active = anim.active !== false;

    ctx.save();

    // Small stage kicker
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.fillStyle = dark ? '#A1A1AA' : '#64748B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const isDriver = kind === 'loadcell' || kind === 'motor_dc' || kind === 'motor_nema17' || kind === 'motor_28byj' || kind === 'motor_bldc' || kind === 'motor_enc_dc' || kind === 'motor_servo';
    ctx.fillText(isDriver ? 'DRIVER / AMP' : 'CONDITIONING', cx, 88);

    if (kind === 'ntc10k' || kind === 'ldr' || kind === 'fsr402' || kind === 'mq2') {
      // 10kΩ Voltage Divider Resistor + V_out tap node
      const rLabel = kind === 'mq2' ? 'RL 10kΩ' : 'R_div 10kΩ';
      // Bus lines to VCC, V_out tap, GND
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, 76); ctx.lineTo(cx, 152); ctx.stroke();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, 290); ctx.lineTo(cx, 372); ctx.stroke();

      // Sensor tap wire going right to physical sensor
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, 214); ctx.lineTo(340, 214); ctx.stroke();
      // Top supply to sensor
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, 152); ctx.lineTo(340, 152); ctx.stroke();

      drawAxialResistor(ctx, cx, 218, cx, 290, ['#78350F', '#18181B', '#F97316', '#EAB308'], rLabel, dark);

      // Highlighted V_out junction node
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath(); ctx.arc(cx, 214, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = dark ? '#181818' : '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.fillStyle = dark ? '#FBBF24' : '#B45309';
      ctx.textAlign = 'right';
      ctx.fillText('V_out → A0', cx - 8, 210);
    } else if (kind === 'ds18b20') {
      // Mandatory 4.7kΩ Pull-Up Resistor (Yellow-Violet-Red-Gold)
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, 76); ctx.lineTo(cx, 144); ctx.stroke();
      drawAxialResistor(ctx, cx, 144, cx, 218, ['#EAB308', '#7C3AED', '#EF4444', '#D97706'], '4.7kΩ PU', dark);
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(222, 224); ctx.lineTo(cx, 224); ctx.lineTo(340, 224); ctx.stroke();
      ctx.fillStyle = '#10B981';
      ctx.beginPath(); ctx.arc(cx, 224, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.fillStyle = dark ? '#34D399' : '#047857';
      ctx.textAlign = 'center';
      ctx.fillText('1-WIRE DQ', cx, 240);
      drawCeramicCap(ctx, cx, 298, '0.1µF', dark);
    } else if (kind === 'dht22' || kind === 'a3144' || kind === 'ky040') {
      // 10kΩ Pull-Up Resistor
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, 76); ctx.lineTo(cx, 144); ctx.stroke();
      drawAxialResistor(ctx, cx, 144, cx, 218, ['#78350F', '#18181B', '#F97316', '#EAB308'], '10kΩ PU', dark);
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(222, 224); ctx.lineTo(cx, 224); ctx.lineTo(340, 224); ctx.stroke();
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath(); ctx.arc(cx, 224, 4, 0, Math.PI * 2); ctx.fill();
      if (kind === 'ky040') {
        drawCeramicCap(ctx, cx, 292, '0.1µF Debounce', dark);
      } else {
        ctx.font = '700 7.5px ' + FONT_MONO;
        ctx.fillStyle = dark ? '#38BDF8' : '#0369A1';
        ctx.textAlign = 'center';
        ctx.fillText(kind === 'a3144' ? 'OPEN-COLL.' : 'PULL-UP', cx, 240);
      }
    } else if (kind === 'vl53l0x' || kind === 'bme280' || kind === 'mpu6050') {
      // Dual 4.7kΩ I2C Pull-Ups (SDA + SCL)
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 22, 76); ctx.lineTo(cx - 22, 132);
      ctx.moveTo(cx + 22, 76); ctx.lineTo(cx + 22, 132);
      ctx.stroke();
      drawAxialResistor(ctx, cx - 22, 132, cx - 22, 206, ['#EAB308', '#7C3AED', '#EF4444', '#D97706'], '', dark);
      drawAxialResistor(ctx, cx + 22, 132, cx + 22, 206, ['#EAB308', '#7C3AED', '#EF4444', '#D97706'], '', dark);

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(220, 212); ctx.lineTo(342, 212); ctx.stroke();
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(220, 240); ctx.lineTo(342, 240); ctx.stroke();
      ctx.fillStyle = '#10B981'; ctx.beginPath(); ctx.arc(cx - 22, 212, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.arc(cx + 22, 240, 3.5, 0, Math.PI * 2); ctx.fill();

      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillStyle = dark ? '#E4E4E7' : '#334155';
      ctx.fillText('2× 4.7kΩ I2C', cx, 122);
      ctx.fillStyle = dark ? '#34D399' : '#059669';
      ctx.fillText('SDA (A4)', cx, 224);
      ctx.fillStyle = dark ? '#60A5FA' : '#1D4ED8';
      ctx.fillText('SCL (A5)', cx, 254);

      if (kind === 'bme280' || kind === 'vl53l0x') {
        drawPill(ctx, cx, 286, '3.3V LOGIC', dark ? '#2A2212' : '#FFFBEB', '#D97706', '#D97706', '700 7.5px ' + FONT_MONO, 'center');
      } else {
        drawPill(ctx, cx, 286, 'I2C 0x68', dark ? '#1E293B' : '#EFF6FF', '#3B82F6', dark ? '#38BDF8' : '#1D4ED8', '700 7.5px ' + FONT_MONO, 'center');
      }
    } else if (kind === 'tcrt5000') {
      // 220Ω LED resistor + 10kΩ Phototransistor pull-up + LM393 comparator badge
      drawAxialResistor(ctx, cx - 22, 134, cx - 22, 204, ['#EF4444', '#EF4444', '#78350F', '#D97706'], '', dark);
      drawAxialResistor(ctx, cx + 22, 134, cx + 22, 204, ['#78350F', '#18181B', '#F97316', '#D97706'], '', dark);
      ctx.font = '700 7px ' + FONT_MONO;
      ctx.fillStyle = dark ? '#E4E4E7' : '#334155';
      ctx.textAlign = 'center';
      ctx.fillText('220Ω', cx - 22, 124);
      ctx.fillText('10kΩ', cx + 22, 124);
      // Mini LM393 comparator chip
      roundRect(ctx, cx - 26, 238, 52, 34, 4);
      ctx.fillStyle = '#1D4ED8';
      ctx.fill();
      ctx.fillStyle = '#18181B';
      roundRect(ctx, cx - 12, 245, 24, 18, 2);
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 6.5px ' + FONT_MONO;
      ctx.fillText('LM393', cx, 256);
      ctx.fillStyle = '#93C5FD';
      ctx.fillText('COMPARATOR', cx, 284);
    } else if (kind === 'loadcell') {
      // HX711 Green 24-Bit Instrumentation Amplifier Board
      const hx = 226, hy = 136, hw = 84, hh = 172;
      roundRect(ctx, hx, hy, hw, hh, 5);
      const g = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      g.addColorStop(0, '#16A34A');
      g.addColorStop(1, '#14532D');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // HX711 SOP-16 IC
      ctx.fillStyle = '#18181B';
      roundRect(ctx, hx + 26, hy + 56, 32, 54, 2);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      for (let p = 0; p < 8; p++) {
        ctx.fillRect(hx + 22, hy + 60 + p * 6.2, 4, 2.5);
        ctx.fillRect(hx + 58, hy + 60 + p * 6.2, 4, 2.5);
      }
      ctx.save();
      ctx.translate(hx + 42, hy + 83);
      ctx.rotate(-Math.PI * 0.5);
      ctx.fillStyle = '#E4E4E7';
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HX711', 0, 0);
      ctx.restore();

      // Silkscreen labels
      ctx.fillStyle = '#DCFCE7';
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('HX711 24-BIT', hx + hw * 0.5, hy + 18);
      ctx.font = '600 6.5px ' + FONT_MONO;
      ctx.fillText('PGA ×128', hx + hw * 0.5, hy + 32);

      // Bridge pins on right side going to Load Cell
      const bLabels = [
        ['E+', '#EF4444'],
        ['E-', '#27272A'],
        ['A-', '#E2E8F0'],
        ['A+', '#22C55E']
      ];
      for (let i = 0; i < bLabels.length; i++) {
        const py = hy + 54 + i * 24;
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(hx + hw - 6, py, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 6.5px ' + FONT_MONO;
        ctx.textAlign = 'right';
        ctx.fillText(bLabels[i][0], hx + hw - 12, py + 2);
        // 4 bridge wires to load cell
        ctx.strokeStyle = bLabels[i][1];
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(hx + hw - 3, py);
        ctx.lineTo(342, py - 10 + i * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#BBF7D0';
      ctx.font = '700 7px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.fillText('DT / SCK', hx + 8, hy + hh - 14);
    } else if (kind === 'motor_dc' || kind === 'motor_enc_dc') {
      // L298N Red Dual H-Bridge Driver with Black Finned Heatsink + 1N4007 Flyback Badge
      const hx = 222, hy = 122, hw = 92, hh = 188;
      roundRect(ctx, hx, hy, hw, hh, 5);
      const g = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      g.addColorStop(0, '#DC2626');
      g.addColorStop(1, '#991B1B');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Black Finned Aluminum Heatsink
      roundRect(ctx, hx + 16, hy + 26, 60, 44, 2);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.strokeStyle = '#52525B';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      for (let f = 0; f < 6; f++) {
        ctx.fillStyle = '#3F3F46';
        ctx.fillRect(hx + 20 + f * 9, hy + 29, 4, 38);
      }
      ctx.fillStyle = '#E4E4E7';
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('L298N H-BRIDGE', hx + hw * 0.5, hy + 15);

      // Blue Screw Terminal Block (OUT1/OUT2) on right
      roundRect(ctx, hx + hw - 20, hy + 84, 18, 42, 2);
      ctx.fillStyle = '#2563EB';
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath(); ctx.arc(hx + hw - 11, hy + 96, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + hw - 11, hy + 114, 4.5, 0, Math.PI * 2); ctx.fill();

      // Motor output cables from L298N to motor
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(hx + hw - 2, hy + 96); ctx.lineTo(354, hy + 96); ctx.stroke();
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(hx + hw - 2, hy + 114); ctx.lineTo(354, hy + 114); ctx.stroke();

      // Power LED glowing
      ctx.fillStyle = '#EF4444';
      ctx.beginPath(); ctx.arc(hx + 16, hy + 96, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FEE2E2';
      ctx.font = '700 6.5px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.fillText('12V EXT', hx + 8, hy + 146);
      ctx.fillText('ENA IN1 IN2', hx + 8, hy + 162);

      // Flyback diode illustration below L298N
      drawFlybackDiode(ctx, hx + 16, hy + hh + 20, hx + hw - 16, hy + hh + 20, '1N4007 Flyback', dark);
    } else if (kind === 'motor_nema17') {
      // Purple A4988 Stepper Driver Carrier + 100uF VMOT Cap
      const hx = 226, hy = 132, hw = 84, hh = 152;
      roundRect(ctx, hx, hy, hw, hh, 5);
      const g = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      g.addColorStop(0, '#7C3AED');
      g.addColorStop(1, '#4C1D95');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#3B0764';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Silver mini heatsink in center
      ctx.fillStyle = '#CBD5E1';
      roundRect(ctx, hx + 22, hy + 38, 40, 40, 2);
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      for (let r = 0; r < 5; r++) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(hx + 24, hy + 42 + r * 7, 36, 3);
      }

      // Silver Vref Current-Limit Trimpot
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath(); ctx.arc(hx + 42, hy + 104, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx + 37, hy + 104); ctx.lineTo(hx + 47, hy + 104);
      ctx.moveTo(hx + 42, hy + 99); ctx.lineTo(hx + 42, hy + 109);
      ctx.stroke();

      ctx.fillStyle = '#F5F3FF';
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('A4988', hx + hw * 0.5, hy + 18);
      ctx.font = '600 6.5px ' + FONT_MONO;
      ctx.fillText('Vref POT', hx + hw * 0.5, hy + 122);
      ctx.fillText('STEP / DIR', hx + hw * 0.5, hy + 138);

      // 4 bipolar phase wires (1A, 1B, 2A, 2B) to NEMA-17
      const phCols = ['#EF4444', '#3B82F6', '#10B981', '#18181B'];
      for (let i = 0; i < 4; i++) {
        const py = hy + 44 + i * 20;
        ctx.strokeStyle = phCols[i];
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hx + hw, py); ctx.lineTo(352, py + 12); ctx.stroke();
      }
      // 100µF VMOT electrolytic decoupling cap
      drawElectrolyticCap(ctx, hx + 42, hy + hh + 24, 10, '100µF VMOT', dark);
    } else if (kind === 'motor_28byj') {
      // Blue ULN2003 Darlington Driver Board + 4 Animated Phase LEDs (A B C D)
      const hx = 222, hy = 128, hw = 92, hh = 186;
      roundRect(ctx, hx, hy, hw, hh, 5);
      const g = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      g.addColorStop(0, '#2563EB');
      g.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#EFF6FF';
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('ULN2003 DRIVER', hx + hw * 0.5, hy + 16);

      // ULN2003A DIP-16 IC
      ctx.fillStyle = '#18181B';
      roundRect(ctx, hx + 22, hy + 34, 48, 56, 2);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      for (let p = 0; p < 8; p++) {
        ctx.fillRect(hx + 18, hy + 38 + p * 6.5, 4, 2.6);
        ctx.fillRect(hx + 70, hy + 38 + p * 6.5, 4, 2.6);
      }
      ctx.fillStyle = '#E4E4E7';
      ctx.font = '700 7px ' + FONT_MONO;
      ctx.fillText('ULN2003A', hx + 46, hy + 64);

      // 4 Animated Phase LEDs (A, B, C, D) matching Wave / Full-Step / Half-Step mode
      const rate = Math.max(0.5, Math.abs(safeNum(anim.rpm, 8)) * 0.6 + 2);
      const dir = safeNum(anim.dir, 1) >= 0 ? 1 : -1;
      const smRaw = String(anim.stepMode || 'half').toLowerCase();
      const seq = smRaw.indexOf('wave') >= 0
        ? [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
        : (smRaw.indexOf('full') >= 0
          ? [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1], [1, 0, 0, 1]]
          : [[1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 0, 0], [0, 1, 1, 0],
             [0, 0, 1, 0], [0, 0, 1, 1], [0, 0, 0, 1], [1, 0, 0, 1]]);
      const stepIdx = active && !anim.stalled ? ((Math.floor(time * rate * 2) * dir) % seq.length + seq.length) % seq.length : 0;
      const leds = seq[stepIdx];
      const ledLabels = ['A', 'B', 'C', 'D'];
      for (let i = 0; i < 4; i++) {
        const lx = hx + 16 + i * 20;
        const ly = hy + 114;
        if (leds[i]) {
          const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 11);
          glow.addColorStop(0, 'rgba(239,68,68,0.95)');
          glow.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(lx, ly, 11, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = leds[i] ? '#EF4444' : '#3F1D1D';
        ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#DBEAFE';
        ctx.font = '700 7px ' + FONT_MONO;
        ctx.fillText(ledLabels[i], lx, ly + 13);
      }

      // White 5-Pin JST Connector + 5-color ribbon to 28BYJ-48
      roundRect(ctx, hx + hw - 14, hy + 138, 12, 36, 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      const ribCols = ['#EF4444', '#F97316', '#EAB308', '#EC4899', '#3B82F6'];
      for (let i = 0; i < 5; i++) {
        const ry = hy + 142 + i * 7;
        ctx.strokeStyle = ribCols[i];
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(hx + hw - 2, ry); ctx.lineTo(350, ry - 12); ctx.stroke();
      }
    } else if (kind === 'motor_bldc') {
      // Yellow 30A Brushless ESC Shrink-Wrapped Module
      const hx = 222, hy = 148, hw = 92, hh = 136;
      roundRect(ctx, hx, hy, hw, hh, 8);
      const g = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      g.addColorStop(0, '#FACC15');
      g.addColorStop(0.55, '#EAB308');
      g.addColorStop(1, '#CA8A04');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Label stripe on yellow heatshrink
      ctx.fillStyle = '#18181B';
      roundRect(ctx, hx + 8, hy + 34, hw - 16, 48, 4);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.font = '800 11px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('30A ESC', hx + hw * 0.5, hy + 54);
      ctx.fillStyle = '#E4E4E7';
      ctx.font = '600 7px ' + FONT_MONO;
      ctx.fillText('3-PHASE BEC', hx + hw * 0.5, hy + 70);
      ctx.fillStyle = '#422006';
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.fillText('3S LiPo 11.1V', hx + hw * 0.5, hy + 108);

      // 3 thick phase bullet cables (U, V, W) to BLDC motor
      const pCols = ['#2563EB', '#EAB308', '#EF4444'];
      for (let i = 0; i < 3; i++) {
        const py = hy + 46 + i * 22;
        ctx.strokeStyle = pCols[i];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hx + hw, py);
        ctx.quadraticCurveTo(hx + hw + 18, py, 360, 212 + (i - 1) * 14);
        ctx.stroke();
      }
      // LiPo battery pill below ESC
      drawPill(ctx, hx + hw * 0.5, hy + hh + 14, '11.1V LiPo', dark ? '#2A161A' : '#FFF1F2', '#E11D48', '#E11D48', '700 8px ' + FONT_MONO, 'center');
    } else if (kind === 'motor_servo') {
      // External 5V 2A BEC Power Supply + 470uF Bulk Cap + Shared GND
      const hx = 224, hy = 138, hw = 86, hh = 96;
      roundRect(ctx, hx, hy, hw, hh, 6);
      ctx.fillStyle = dark ? '#1E293B' : '#E2E8F0';
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = dark ? '#F8FAFC' : '#0F172A';
      ctx.font = '700 8.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('5V 2A BEC', hx + hw * 0.5, hy + 24);
      ctx.fillStyle = dark ? '#94A3B8' : '#475569';
      ctx.font = '600 7px ' + FONT_MONO;
      ctx.fillText('EXT SERVO PWR', hx + hw * 0.5, hy + 42);
      ctx.fillText('COMMON GND', hx + hw * 0.5, hy + 58);
      ctx.fillStyle = '#F97316';
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.fillText('50Hz PWM (D9)', hx + hw * 0.5, hy + 78);

      // 3-wire servo ribbon to SG90
      [['#F97316', 186], ['#EF4444', 196], ['#78350F', 206]].forEach(([col, ry]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(hx + hw, ry); ctx.lineTo(352, ry); ctx.stroke();
      });

      drawElectrolyticCap(ctx, hx + hw * 0.5, hy + hh + 38, 12, '470µF Bulk', dark);
    } else {
      // Clean decoupling capacitor + direct bus trace (tmp36, pot10k, acs712, mpx5010, adxl335, hcsr04, pir501)
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(222, 168); ctx.lineTo(342, 168); ctx.stroke();
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(222, 224); ctx.lineTo(342, 224); ctx.stroke();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(222, 280); ctx.lineTo(342, 280); ctx.stroke();

      drawCeramicCap(ctx, cx, 194, '0.1µF Bypass', dark);

      if (kind === 'adxl335') {
        drawPill(ctx, cx, 298, '3.3V STRICT MAX!', dark ? '#2A161A' : '#FFF1F2', '#E11D48', '#E11D48', '700 7px ' + FONT_MONO, 'center');
      } else if (kind === 'mpx5010') {
        drawCeramicCap(ctx, cx, 306, '470pF RC', dark);
      } else {
        ctx.font = '700 7.5px ' + FONT_MONO;
        ctx.fillStyle = dark ? '#A1A1AA' : '#475569';
        ctx.textAlign = 'center';
        ctx.fillText('DIRECT SIGNAL', cx, 304);
      }
    }

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 7. 3D Rounded DuPont Jumper Wires + Animated Current/Signal Dots
   * -------------------------------------------------------------------------- */
  function traceRoundedPath(ctx, pts, radius) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
      return;
    }
    const rMax = radius || 10;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1], cur = pts[i], next = pts[i + 1];
      const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
      const r = Math.min(rMax, d1 * 0.44, d2 * 0.44);
      if (r < 1) ctx.lineTo(cur.x, cur.y);
      else ctx.arcTo(cur.x, cur.y, next.x, next.y, r);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  function samplePath(pts, u) {
    if (!pts || pts.length < 2) return { x: 0, y: 0 };
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segs.push(d);
      total += d;
    }
    if (total < 1e-6) return pts[0];
    let target = clamp(u, 0, 1) * total;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i] || i === segs.length - 1) {
        const frac = segs[i] > 1e-6 ? target / segs[i] : 0;
        return {
          x: lerp(pts[i].x, pts[i + 1].x, frac),
          y: lerp(pts[i].y, pts[i + 1].y, frac)
        };
      }
      target -= segs[i];
    }
    return pts[pts.length - 1];
  }

  function drawJumperWires(ctx, unoPins, circuit, evalRes, time, dark) {
    const rawWires = Array.isArray(circuit.wires) ? circuit.wires : [];
    const wires = [];

    for (let i = 0; i < rawWires.length; i++) {
      const w = rawWires[i] || {};
      const pinKey = extractUnoPinFromWire(w);
      if (pinKey && unoPins[pinKey]) {
        wires.push({
          pinKey: pinKey,
          color: resolveWireColor(w.color, pinKey === '5V' ? '#EF4444' : (pinKey === 'GND' ? '#27272A' : '#0EA5E9')),
          label: w.label || pinKey
        });
      }
    }

    // Fallback: synthesize wires from circuit.pins if wires array was empty/unmatched
    if (wires.length === 0 && Array.isArray(circuit.pins)) {
      for (let i = 0; i < circuit.pins.length; i++) {
        const p = circuit.pins[i] || {};
        const key = parseUnoPinKey(p.uno);
        if (key && unoPins[key]) {
          const col = key === '5V' ? '#EF4444' : (key === '3.3V' ? '#F59E0B' : (key === 'GND' ? '#27272A' : (i % 2 === 0 ? '#0EA5E9' : '#10B981')));
          wires.push({ pinKey: key, color: col, label: p.name || key });
        }
      }
    }

    const anim = (evalRes && evalRes.animState) ? evalRes.animState : {};
    const moving = anim.active !== false;
    const speed = 0.28 + clamp(safeNum(anim.norm, 0.4), 0, 1) * 0.55;

    ctx.save();
    let topBusLane = 0;
    let botBusLane = 0;
    let rightLane = 0;

    for (let i = 0; i < wires.length; i++) {
      const w = wires[i];
      const up = unoPins[w.pinKey];
      if (!up) continue;

      let pts;
      const targetX = 216;
      if (up.side === 'left') {
        if (w.pinKey === '5V' || w.pinKey === '3.3V') {
          const laneY = 64 + topBusLane * 7;
          const laneX = 22 + topBusLane * 4;
          topBusLane++;
          pts = [
            { x: up.x, y: up.y },
            { x: laneX, y: up.y },
            { x: laneX, y: laneY },
            { x: targetX, y: laneY },
            { x: targetX, y: 74 }
          ];
        } else if (w.pinKey === 'GND') {
          const laneY = 372 + botBusLane * 6;
          const laneX = 22 + botBusLane * 4;
          botBusLane++;
          pts = [
            { x: up.x, y: up.y },
            { x: laneX, y: up.y },
            { x: laneX, y: laneY },
            { x: targetX, y: laneY }
          ];
        } else {
          // Analog pins A0..A5 route cleanly underneath UNO up into breadboard conditioning input
          const laneY = 362 + botBusLane * 6.5;
          const laneX = 21 + (botBusLane % 3) * 3.5;
          const midX = 191 + (botBusLane % 3) * 4;
          const destY = 202 + (botBusLane % 4) * 18;
          botBusLane++;
          pts = [
            { x: up.x, y: up.y },
            { x: laneX, y: up.y },
            { x: laneX, y: laneY },
            { x: midX, y: laneY },
            { x: midX, y: destY },
            { x: targetX, y: destY }
          ];
        }
      } else {
        // Digital pins D2..D13 go straight rightward across x: 171 -> 216
        const jogX = 188 + (rightLane % 3) * 5;
        const destY = clamp(up.y, 128, 336);
        rightLane++;
        pts = [
          { x: up.x, y: up.y },
          { x: jogX, y: up.y },
          { x: jogX, y: destY },
          { x: targetX, y: destY }
        ];
      }

      // 1. Soft shadow
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(0,0,0,0.52)' : 'rgba(15,23,42,0.18)';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.translate(0, 1.5);
      traceRoundedPath(ctx, pts, 9);
      ctx.stroke();
      ctx.restore();

      // 2. Dark outer cable casing
      ctx.strokeStyle = dark ? '#09090B' : '#1E293B';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceRoundedPath(ctx, pts, 9);
      ctx.stroke();

      // 3. Vivid DuPont wire insulation
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 2.6;
      traceRoundedPath(ctx, pts, 9);
      ctx.stroke();

      // 4. Glossy specular highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 0.85;
      traceRoundedPath(ctx, pts, 9);
      ctx.stroke();

      // 5. Animated signal / current flow dots
      if (moving) {
        const dotCount = 2;
        for (let d = 0; d < dotCount; d++) {
          const u = ((time * speed + d / dotCount + i * 0.17) % 1 + 1) % 1;
          const pt = samplePath(pts, u);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Molded black DuPont pin header boots at both ends
      const start = pts[0];
      const end = pts[pts.length - 1];
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 1;
      ctx.fillRect(start.x - 3.5, start.y - 3.5, 7, 7);
      ctx.strokeRect(start.x - 3.5, start.y - 3.5, 7, 7);
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark ? '#181818' : '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 8. Left Pane Header, Live Node Pill & Danger/Warn Alert Banner
   * -------------------------------------------------------------------------- */
  function drawLeftOverlays(ctx, lx, ly, lw, lh, item, circuit, evalRes, time, pal, dark) {
    ctx.save();

    // Top-left title & supply chip
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE CIRCUIT IMPLEMENTATION', lx + 14, ly + 18);

    const supplyTxt = circuit.supply ? String(circuit.supply).split(' ')[0] : '5V';
    const is3v3 = supplyTxt.indexOf('3.3') >= 0;
    drawPill(
      ctx,
      lx + 196,
      ly + 8,
      supplyTxt,
      is3v3 ? pal.amberSoft : pal.tealSoft,
      is3v3 ? pal.amber : pal.teal,
      is3v3 ? pal.amber : pal.teal,
      '700 8.5px ' + FONT_MONO,
      'left'
    );

    // Top-right live node voltage / signal readout pill
    const readout = evalRes.primaryReadout || evalRes.secondaryReadout || (item.partNo || 'LIVE');
    const pillCol = evalRes.danger ? pal.coral : (evalRes.warn ? pal.amber : pal.cobalt);
    const pillBg = evalRes.danger ? pal.coralSoft : (evalRes.warn ? pal.amberSoft : pal.cobaltSoft);
    drawPill(
      ctx,
      lx + lw - 10,
      ly + 8,
      truncateText(ctx, readout, 210),
      pillBg,
      pillCol,
      pillCol,
      '700 9px ' + FONT_MONO,
      'right'
    );

    // Bottom status bar OR Pulsing Danger / Warning Banner (y: 392..418)
    const bx = lx + 10, by = ly + lh - 30, bw = lw - 20, bh = 22;
    if (evalRes.danger || evalRes.warn) {
      const isDanger = !!evalRes.danger;
      const pulse = 0.65 + 0.35 * Math.sin(time * 7.5);
      const baseRgb = isDanger ? '225,29,72' : '217,119,6';
      roundRect(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = 'rgba(' + baseRgb + ',' + (dark ? 0.24 * pulse + 0.14 : 0.14 * pulse + 0.08).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + baseRgb + ',' + (0.65 + 0.35 * pulse).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Alert triangle icon
      const ax = bx + 13, ay = by + bh * 0.5;
      ctx.fillStyle = isDanger ? '#E11D48' : '#D97706';
      ctx.beginPath();
      ctx.moveTo(ax, ay - 6);
      ctx.lineTo(ax + 6.5, ay + 5.5);
      ctx.lineTo(ax - 6.5, ay + 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 8px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', ax, ay + 1.5);

      ctx.font = '700 9px ' + FONT_MONO;
      ctx.fillStyle = isDanger ? (dark ? '#FDA4AF' : '#9F1239') : (dark ? '#FDE68A' : '#92400E');
      ctx.textAlign = 'left';
      const msg = (isDanger ? 'DATASHEET LIMIT: ' : 'WARNING: ') + String(evalRes.danger || evalRes.warn);
      ctx.fillText(truncateText(ctx, msg, bw - 34), bx + 26, by + bh * 0.5 + 0.5);
    } else {
      roundRect(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = pal.pillBg;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = '600 8.5px ' + FONT_MONO;
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const caption = [circuit.interfacePin, circuit.driverOrExternal].filter(Boolean).join(' · ') || 'Arduino UNO R3 · Live Circuit';
      ctx.fillText(truncateText(ctx, caption, bw - 20), bx + 10, by + bh * 0.5 + 0.5);
    }

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 9. ALL 26 AUTHENTIC ANIMATED PHYSICAL COMPONENT ARTWORK RENDERERS
   *    Centered around (cx = 408, cy = 224), bounded neatly in x: 332..488, y: 88..356
   * -------------------------------------------------------------------------- */
  function drawPhysicalPart(ctx, kind, cx, cy, item, params, evalRes, t, dark) {
    const anim = (evalRes && evalRes.animState) ? evalRes.animState : {};
    const norm = clamp(safeNum(anim.norm, 0.5), 0, 1);
    const active = anim.active !== false;
    const stalled = !!anim.stalled;
    const danger = !!(evalRes && evalRes.danger);
    const pal = getPalette(!!dark);

    ctx.save();

    // Subtle danger overheat aura behind stressed component
    if (danger || stalled) {
      const p = 0.5 + 0.5 * Math.sin(t * 9);
      const rg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 68);
      rg.addColorStop(0, 'rgba(225,29,72,' + (0.28 + 0.16 * p).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(225,29,72,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, cy, 68, 0, Math.PI * 2); ctx.fill();
    }

    switch (kind) {
      case 'tmp36': drawPartTMP36(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'ntc10k': drawPartNTC10K(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'ldr': drawPartLDR(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'pot10k': drawPartPot10K(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'fsr402': drawPartFSR402(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'loadcell': drawPartLoadCell(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'mq2': drawPartMQ2(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'acs712': drawPartACS712(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'mpx5010': drawPartMPX5010(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'adxl335': drawPartADXL335(ctx, cx, cy, norm, params, anim, t, dark, pal); break;

      case 'hcsr04': drawPartHCSR04(ctx, cx, cy, safeNum(anim.distNorm, norm), params, t, dark, pal); break;
      case 'vl53l0x': drawPartVL53L0X(ctx, cx, cy, safeNum(anim.distNorm, norm), params, t, dark, pal); break;
      case 'dht22': drawPartDHT22(ctx, cx, cy, norm, params, t, dark, pal); break;
      case 'bme280': drawPartBME280(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'pir501': drawPartPIR501(ctx, cx, cy, norm, params, anim, active, t, dark, pal); break;
      case 'mpu6050': drawPartMPU6050(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'a3144': drawPartA3144(ctx, cx, cy, norm, params, anim, active, t, dark, pal); break;
      case 'ky040': drawPartKY040(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'tcrt5000': drawPartTCRT5000(ctx, cx, cy, norm, params, anim, active, t, dark, pal); break;
      case 'ds18b20': drawPartDS18B20(ctx, cx, cy, norm, params, t, dark, pal); break;

      case 'motor_dc': drawPartMotorDC(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'motor_servo': drawPartMotorServo(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'motor_nema17': drawPartMotorNEMA17(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'motor_28byj': drawPartMotor28BYJ(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'motor_bldc': drawPartMotorBLDC(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      case 'motor_enc_dc': drawPartMotorEncDC(ctx, cx, cy, norm, params, anim, t, dark, pal); break;
      default: drawPartTMP36(ctx, cx, cy, norm, params, t, dark, pal); break;
    }

    // Bottom caption under physical part
    ctx.font = '700 8px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, item.partNo || item.name || kind.toUpperCase(), 148), cx, 352);

    ctx.restore();
  }

  /* --- 01. TMP36: TO-92 + Glowing Thermal Heat Waves --- */
  function drawPartTMP36(ctx, cx, cy, norm, params, t, dark, pal) {
    const col = tempToColor(norm);
    // Thermal aura
    const aura = ctx.createRadialGradient(cx, cy - 6, 6, cx, cy - 6, 56);
    aura.addColorStop(0, col);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.25 + norm * 0.28;
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(cx, cy - 6, 56, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Animated rising wavy thermal convection lines
    const waveSpeed = 1.8 + norm * 4.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      const bx = cx + i * 20;
      for (let s = 0; s <= 18; s++) {
        const u = s / 18;
        const wy = cy - 42 - u * 44;
        const wx = bx + Math.sin(u * 6.5 - t * waveSpeed + i * 1.3) * (3 + norm * 4);
        if (s === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.42 + norm * 0.5;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3 Silver TO-92 Legs (+Vs, Vout, GND)
    const legLabels = ['+Vs', 'Vout', 'GND'];
    for (let i = 0; i < 3; i++) {
      const lx = cx - 18 + i * 18;
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, cy + 20); ctx.lineTo(lx, cy + 66); ctx.stroke();
      ctx.fillStyle = pal.subtle;
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText(legLabels[i], lx, cy + 78);
    }

    // TO-92 Matte-Black D-shaped flat-faced package
    const g = ctx.createLinearGradient(cx - 28, cy - 32, cx + 28, cy + 24);
    g.addColorStop(0, '#3F3F46');
    g.addColorStop(0.5, '#18181B');
    g.addColorStop(1, '#09090B');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx - 28, cy - 30, 56, 52, 8);
    ctx.fill();
    ctx.stroke();

    // Top bevel showing rounded back
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 30, 26, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 10px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('TMP36', cx, cy - 6);
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 7.5px ' + FONT_MONO;
    ctx.fillText('GT9Z', cx, cy + 8);
  }

  /* --- 02. NTC 10kΩ Epoxy Bead Thermistor --- */
  function drawPartNTC10K(ctx, cx, cy, norm, params, t, dark, pal) {
    const col = tempToColor(norm);
    // Thermal radial halo
    const aura = ctx.createRadialGradient(cx, cy - 18, 4, cx, cy - 18, 52);
    aura.addColorStop(0, col);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.25 + norm * 0.3;
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(cx, cy - 18, 52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Heat shimmer arcs
    for (let r = 0; r < 3; r++) {
      const rad = 22 + ((t * (14 + norm * 24) + r * 14) % 34);
      ctx.strokeStyle = col;
      ctx.globalAlpha = Math.max(0, 1 - (rad - 22) / 34) * 0.7;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 18, rad, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Curved silver leads
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 2); ctx.quadraticCurveTo(cx - 14, cy + 28, cx - 14, cy + 68);
    ctx.moveTo(cx + 7, cy - 2); ctx.quadraticCurveTo(cx + 14, cy + 28, cx + 14, cy + 68);
    ctx.stroke();

    // Glossy Dark-Blue/Black Epoxy Teardrop Bead
    const bg = ctx.createRadialGradient(cx - 7, cy - 26, 2, cx, cy - 18, 24);
    bg.addColorStop(0, '#60A5FA');
    bg.addColorStop(0.32, '#1E3A8A');
    bg.addColorStop(0.8, '#0F172A');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 18, 19, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular glossy dot
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(cx - 6, cy - 27, 4, 6.5, -0.35, 0, Math.PI * 2); ctx.fill();

    // Resistance drop indicator badge
    drawPill(ctx, cx, cy + 84, 'NTC B3950 · R↓ as T↑', pal.pillBg, col, col, '700 8px ' + FONT_MONO, 'center');
  }

  /* --- 03. GL5528 LDR Photoresistor + Animated Sun Rays --- */
  function drawPartLDR(ctx, cx, cy, norm, params, t, dark, pal) {
    // Animated Sun / Light Source above LDR
    const sunX = cx, sunY = cy - 86;
    const glowR = 20 + norm * 32;
    const sg = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, glowR);
    sg.addColorStop(0, 'rgba(250,204,21,' + (0.35 + norm * 0.65).toFixed(2) + ')');
    sg.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sunX, sunY, glowR, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = norm > 0.12 ? '#FACC15' : '#64748B';
    ctx.beginPath(); ctx.arc(sunX, sunY, 10 + norm * 3, 0, Math.PI * 2); ctx.fill();

    // Animated downward light photon rays hitting CdS disc
    const rayCount = Math.max(2, Math.round(2 + norm * 5));
    for (let i = 0; i < rayCount; i++) {
      const frac = rayCount === 1 ? 0 : (i / (rayCount - 1) - 0.5);
      const xStart = sunX + frac * 44;
      const xEnd = cx + frac * 34;
      const pulse = ((t * 1.9 + i * 0.23) % 1);
      ctx.strokeStyle = 'rgba(245,158,11,' + (0.2 + norm * 0.65).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -t * 36;
      ctx.beginPath(); ctx.moveTo(xStart, sunY + 14); ctx.lineTo(xEnd, cy - 28); ctx.stroke();
      ctx.setLineDash([]);
      // Traveling photon dot
      if (norm > 0.08) {
        const px = lerp(xStart, xEnd, pulse);
        const py = lerp(sunY + 14, cy - 28, pulse);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Twin metallic leads
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 24); ctx.lineTo(cx - 12, cy + 72);
    ctx.moveTo(cx + 12, cy + 24); ctx.lineTo(cx + 12, cy + 72);
    ctx.stroke();

    // Ceramic CdS Photoresistor Disc
    const discR = 30;
    ctx.fillStyle = '#F5F0E1';
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(cx, cy + 4, discR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Metallic contact half-moons
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.arc(cx, cy + 4, discR - 3, -0.35, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + 4, discR - 3, Math.PI - 0.35, Math.PI + 0.35); ctx.fill();

    // Iconic Reddish-Brown Serpentine CdS Track
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let k = -3; k <= 3; k++) {
      const sy = cy + 4 + k * 7;
      const hw = Math.sqrt(Math.max(1, (discR - 7) * (discR - 7) - (k * 7) * (k * 7)));
      if (k === -3) ctx.moveTo(cx - hw, sy);
      if (k % 2 === 0) {
        ctx.lineTo(cx + hw, sy);
        if (k < 3) ctx.lineTo(cx + hw, sy + 7);
      } else {
        ctx.lineTo(cx - hw, sy);
        if (k < 3) ctx.lineTo(cx - hw, sy + 7);
      }
    }
    ctx.stroke();
  }

  /* --- 04. 10kΩ Rotary Potentiometer Turning Live --- */
  function drawPartPot10K(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const deg = clamp(safeNum(anim.angleDeg, pickParam(params, ['angle', 'angleDeg', 'pos', 'wiper'], norm * 270)), 0, 270);
    const startAng = Math.PI * 0.75; // 135 deg (bottom-left)
    const sweepAng = (deg / 270) * (Math.PI * 1.5);
    const curAng = startAng + sweepAng;

    // 3 Bottom solder lugs (5V, WIPER, GND)
    const pins = [['5V', '#EF4444'], ['WIPER', '#F59E0B'], ['GND', '#2563EB']];
    for (let i = 0; i < 3; i++) {
      const px = cx - 26 + i * 26;
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1;
      ctx.fillRect(px - 3, cy + 44, 6, 26);
      ctx.strokeRect(px - 3, cy + 44, 6, 26);
      ctx.fillStyle = pins[i][1];
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText(pins[i][0], px, cy + 82);
    }

    // Outer metallic housing
    const bodyG = ctx.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, 46);
    bodyG.addColorStop(0, '#E2E8F0');
    bodyG.addColorStop(0.6, '#94A3B8');
    bodyG.addColorStop(1, '#475569');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Track arc + glowing active wiper arc
    ctx.strokeStyle = dark ? '#3F3F46' : '#CBD5E1';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, 52, startAng, startAng + Math.PI * 1.5); ctx.stroke();

    ctx.strokeStyle = pal.cobalt;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, 52, startAng, curAng); ctx.stroke();

    // Knurled dark rotary knob rotating smoothly
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(curAng);
    const knobG = ctx.createRadialGradient(-6, -6, 2, 0, 0, 30);
    knobG.addColorStop(0, '#3F3F46');
    knobG.addColorStop(0.7, '#18181B');
    knobG.addColorStop(1, '#09090B');
    ctx.fillStyle = knobG;
    ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill();
    // Knurl ridges
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1;
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
      ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29);
      ctx.stroke();
    }
    // Crisp white pointer notch
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(25, 0); ctx.stroke();
    ctx.restore();

    drawPill(ctx, cx, cy - 84, Math.round(deg) + '° / 270°', pal.cobaltSoft, pal.cobalt, pal.cobalt, '700 9px ' + FONT_MONO, 'center');
  }

  /* --- 05. FSR-402 Polymer Force Pad + Animated Pressing Force Arrow --- */
  function drawPartFSR402(ctx, cx, cy, norm, params, t, dark, pal) {
    // Flexible amber Kapton tail leading down
    ctx.fillStyle = 'rgba(217,119,6,0.55)';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx - 10, cy + 32, 20, 56, 3);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 36); ctx.lineTo(cx - 4, cy + 88);
    ctx.moveTo(cx + 4, cy + 36); ctx.lineTo(cx + 4, cy + 88);
    ctx.stroke();

    // Round polymer outer flange
    ctx.fillStyle = 'rgba(217,119,6,0.34)';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy + 12, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Active carbon-ink inner circle
    ctx.fillStyle = '#27272A';
    ctx.beginPath(); ctx.arc(cx, cy + 12, 32, 0, Math.PI * 2); ctx.fill();

    // Interdigitated silver conductive fingers
    ctx.strokeStyle = 'rgba(203,213,225,0.48)';
    ctx.lineWidth = 1.4;
    for (let k = -4; k <= 4; k++) {
      const y = cy + 12 + k * 6;
      const hw = Math.sqrt(Math.max(0, 28 * 28 - (k * 6) * (k * 6)));
      ctx.beginPath();
      ctx.moveTo(cx - hw + (k % 2 === 0 ? 0 : 6), y);
      ctx.lineTo(cx + hw - (k % 2 === 0 ? 6 : 0), y);
      ctx.stroke();
    }

    // Contact pressure glow ring scaling with applied force
    if (norm > 0.02) {
      const gr = 10 + norm * 24;
      const pg = ctx.createRadialGradient(cx, cy + 12, 2, cx, cy + 12, gr);
      pg.addColorStop(0, 'rgba(56,189,248,' + (0.3 + norm * 0.55).toFixed(2) + ')');
      pg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(cx, cy + 12, gr, 0, Math.PI * 2); ctx.fill();
    }

    // Animated downward pressing force arrow / plunger
    const pressOffset = norm * 16 + Math.sin(t * 4) * (norm > 0.05 ? 1.5 : 0);
    const arrowTop = cy - 92 + pressOffset;
    const arrowTip = cy - 18 + pressOffset * 0.7;
    ctx.strokeStyle = pal.cobalt;
    ctx.lineWidth = 4.5 + norm * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, arrowTop);
    ctx.lineTo(cx, arrowTip - 6);
    ctx.stroke();
    drawArrowHead(ctx, cx, arrowTip, Math.PI * 0.5, 7 + norm * 3, pal.cobalt);

    const forceN = pickParam(params, ['force', 'forceN', 'newtons', 'mass'], norm * 10);
    drawPill(ctx, cx, cy - 110, 'F = ' + forceN.toFixed(1) + ' N', pal.cobaltSoft, pal.cobalt, pal.cobalt, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 06. 5kg Aluminum Cantilever Strain-Gauge Load Cell Flexing Live --- */
  function drawPartLoadCell(ctx, cx, cy, norm, params, t, dark, pal) {
    const x0 = 338;
    const beamL = 128;
    const beamH = 30;
    const flex = norm * 20 + Math.sin(t * 5) * norm * 0.8;

    // Fixed anchor wall block on left
    ctx.fillStyle = dark ? '#3F3F46' : '#64748B';
    ctx.fillRect(x0 - 8, cy - 36, 12, 74);

    // Flexing aluminum cantilever bar (drawn as smooth quadratic deflected polygon)
    const pStartY = cy - beamH * 0.5;
    const pEndY = pStartY + flex;
    const bGrad = ctx.createLinearGradient(x0, pStartY, x0, pStartY + beamH + flex);
    bGrad.addColorStop(0, '#F1F5F9');
    bGrad.addColorStop(0.5, '#CBD5E1');
    bGrad.addColorStop(1, '#94A3B8');

    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x0, pStartY);
    ctx.quadraticCurveTo(x0 + beamL * 0.5, pStartY + flex * 0.28, x0 + beamL, pEndY);
    ctx.lineTo(x0 + beamL, pEndY + beamH);
    ctx.quadraticCurveTo(x0 + beamL * 0.5, pStartY + beamH + flex * 0.28, x0, pStartY + beamH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Classic binocular strain-concentrating cutout inside bar
    const midY = cy + flex * 0.38;
    ctx.fillStyle = dark ? '#27272A' : '#EFEFE9';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x0 + 46, midY, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x0 + 80, midY + flex * 0.14, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillRect(x0 + 48, midY - 4, 30, 8);

    // 4 Copper Foil Strain Gauges (2 tension on top glowing warm, 2 compression on bottom glowing cool)
    const sgTopCol = norm > 0.05 ? '#F97316' : '#B45309';
    const sgBotCol = norm > 0.05 ? '#0EA5E9' : '#B45309';
    ctx.fillStyle = sgTopCol;
    ctx.fillRect(x0 + 38, pStartY + flex * 0.12 - 3, 16, 4.5);
    ctx.fillRect(x0 + 72, pStartY + flex * 0.34 - 3, 16, 4.5);
    ctx.fillStyle = sgBotCol;
    ctx.fillRect(x0 + 38, pStartY + beamH + flex * 0.12 - 1.5, 16, 4.5);
    ctx.fillRect(x0 + 72, pStartY + beamH + flex * 0.34 - 1.5, 16, 4.5);

    // Mounting bolts
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(x0 + 14, cy - 7, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x0 + 14, cy + 7, 3.2, 0, Math.PI * 2); ctx.fill();

    // Hanging calibration mass weight on free tip
    const hookX = x0 + beamL - 12;
    const hookY = pEndY + beamH;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hookX, hookY); ctx.lineTo(hookX, hookY + 22); ctx.stroke();

    const wSize = 24 + norm * 14;
    roundRect(ctx, hookX - wSize * 0.5, hookY + 22, wSize, wSize * 0.85, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const rawG = pickParam(params, ['massG'], NaN);
    const kg = Number.isFinite(rawG) ? rawG / 1000 : pickParam(params, ['mass', 'massKg', 'weight', 'load'], norm * 5);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 8px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kg.toFixed(2) + 'kg', hookX, hookY + 22 + wSize * 0.43);

    // Strain indicator caption
    ctx.fillStyle = dark ? '#FB923C' : '#C2410C';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.fillText('TENSION (+ΔR)', x0 + 64, pStartY - 14);
    ctx.fillStyle = dark ? '#38BDF8' : '#0369A1';
    ctx.fillText('COMPRESSION (−ΔR)', x0 + 64, pStartY + beamH + 22 + flex * 0.25);
  }

  /* --- 07. MQ-2 Gas Sensor: Mesh Dome + Glowing Orange Heater + Drifting Smoke --- */
  function drawPartMQ2(ctx, cx, cy, norm, params, t, dark, pal) {
    // Drifting smoke / combustible gas cloud particles
    const count = Math.round(4 + norm * 14);
    for (let i = 0; i < count; i++) {
      const phase = ((t * (0.45 + norm * 0.5) + i * 0.19) % 1);
      const px = cx - 44 + ((i * 37) % 88) + Math.sin(t * 2.1 + i * 1.7) * 14;
      const py = cy - 26 - phase * 76;
      const rad = 6 + phase * (10 + norm * 10);
      ctx.fillStyle = dark ? 'rgba(203,213,225,' + ((1 - phase) * (0.14 + norm * 0.26)).toFixed(3) + ')'
        : 'rgba(100,116,139,' + ((1 - phase) * (0.14 + norm * 0.30)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }

    // Blue Breakout PCB Base
    roundRect(ctx, cx - 34, cy + 20, 68, 52, 5);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#DBEAFE';
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('MQ-2', cx, cy + 52);

    // Bakelite collar
    ctx.fillStyle = '#18181B';
    roundRect(ctx, cx - 26, cy + 12, 52, 14, 3);
    ctx.fill();

    // Stainless Steel Flame-Arrestor Mesh Dome
    const domeG = ctx.createLinearGradient(cx - 24, cy - 34, cx + 24, cy + 14);
    domeG.addColorStop(0, '#E2E8F0');
    domeG.addColorStop(0.5, '#94A3B8');
    domeG.addColorStop(1, '#64748B');
    ctx.fillStyle = domeG;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    roundRect(ctx, cx - 24, cy - 34, 48, 48, 12);
    ctx.fill();
    ctx.stroke();

    // Glowing Orange Internal 5V SnO2 Heater Coil Visible Through Mesh
    const hPulse = 0.78 + 0.22 * Math.sin(t * 5);
    const hg = ctx.createRadialGradient(cx, cy - 10, 2, cx, cy - 10, 22);
    hg.addColorStop(0, 'rgba(255,140,0,' + (0.9 * hPulse).toFixed(2) + ')');
    hg.addColorStop(0.55, 'rgba(234,88,12,' + (0.45 * hPulse).toFixed(2) + ')');
    hg.addColorStop(1, 'rgba(234,88,12,0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(cx, cy - 10, 22, 0, Math.PI * 2); ctx.fill();

    // Crosshatch stainless mesh lines
    ctx.save();
    roundRect(ctx, cx - 23, cy - 33, 46, 46, 11);
    ctx.clip();
    ctx.strokeStyle = 'rgba(30,41,59,0.45)';
    ctx.lineWidth = 0.85;
    for (let d = -50; d <= 50; d += 6) {
      ctx.beginPath(); ctx.moveTo(cx + d - 24, cy - 34); ctx.lineTo(cx + d + 24, cy + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + d + 24, cy - 34); ctx.lineTo(cx + d - 24, cy + 14); ctx.stroke();
    }
    ctx.restore();

    drawPill(ctx, cx, cy + 84, '5V HEATER ~160mA', pal.amberSoft, pal.amber, pal.amber, '700 8px ' + FONT_MONO, 'center');
  }

  /* --- 08. ACS712 Hall-Effect Current Sensor + Copper Busbar Arrows --- */
  function drawPartACS712(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const amps = pickParam(params, ['current', 'amps', 'currentA', 'I'], (norm - 0.5) * 40);
    const mag = clamp(Math.abs(amps) / 20, 0, 1);
    const dir = amps >= 0 ? 1 : -1;

    // Thick Copper Primary Current Busbar passing horizontally across top
    const busY = cy - 42;
    const busG = ctx.createLinearGradient(0, busY - 7, 0, busY + 7);
    busG.addColorStop(0, '#FDBA74');
    busG.addColorStop(0.5, '#EA580C');
    busG.addColorStop(1, '#9A3412');
    ctx.fillStyle = busG;
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx - 68, busY - 6, 136, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Animated directional current arrows along copper busbar
    if (Math.abs(amps) > 0.15) {
      const spd = 28 + mag * 90;
      for (let i = 0; i < 4; i++) {
        const u = (((t * spd * dir) / 120 + i * 0.25) % 1 + 1) % 1;
        const ax = cx - 56 + u * 112;
        drawArrowHead(ctx, ax, busY, dir > 0 ? 0 : Math.PI, 5, '#FEF08A');
      }
    }
    ctx.fillStyle = pal.subtle;
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'left'; ctx.fillText('IP+', cx - 68, busY - 12);
    ctx.textAlign = 'right'; ctx.fillText('IP−', cx + 68, busY - 12);

    // Blue ACS712 Breakout PCB
    roundRect(ctx, cx - 38, cy - 22, 76, 86, 6);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Green Screw Terminal Block at top of breakout
    roundRect(ctx, cx - 26, cy - 30, 52, 20, 2);
    ctx.fillStyle = '#16A34A';
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.arc(cx - 12, cy - 20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 12, cy - 20, 5, 0, Math.PI * 2); ctx.fill();

    // Expanding Hall-Effect Magnetic Field Rings around SOIC-8 IC
    if (mag > 0.03) {
      for (let r = 0; r < 3; r++) {
        const rad = 14 + ((t * (12 + mag * 26) + r * 10) % 28);
        ctx.strokeStyle = dir >= 0 ? '#38BDF8' : '#FB7185';
        ctx.globalAlpha = Math.max(0, 1 - (rad - 14) / 28) * (0.35 + mag * 0.55);
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy + 16, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // SOIC-8 ACS712 IC
    ctx.fillStyle = '#18181B';
    roundRect(ctx, cx - 15, cy + 4, 30, 24, 2);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    for (let p = 0; p < 4; p++) {
      ctx.fillRect(cx - 19, cy + 7 + p * 5.2, 4, 2.2);
      ctx.fillRect(cx + 15, cy + 7 + p * 5.2, 4, 2.2);
    }
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 6.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('ACS712', cx, cy + 18);

    ctx.fillStyle = '#DBEAFE';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.fillText('2.1kV ISOLATED', cx, cy + 50);

    drawPill(ctx, cx, cy + 76, (amps >= 0 ? '+' : '') + amps.toFixed(1) + ' A', pal.pillBg, dir >= 0 ? pal.cobalt : pal.coral, dir >= 0 ? pal.cobalt : pal.coral, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 09. MPX5010DP Differential Pressure + Pitot Tube Wind Streamlines --- */
  function drawPartMPX5010(ctx, cx, cy, norm, params, t, dark, pal) {
    // Pitot-static aerospace probe at top
    const py = cy - 68;
    // Animated aerodynamic wind streamlines rushing from right to left (into Pitot tip!)
    const windSpeed = 35 + norm * 160;
    for (let i = 0; i < 6; i++) {
      const sy = py - 24 + i * 10;
      const offset = ((t * windSpeed + i * 29) % 136);
      const xStart = cx + 68 - offset;
      const segLen = 20 + norm * 24;
      ctx.strokeStyle = pal.cobalt;
      ctx.globalAlpha = 0.25 + norm * 0.65;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(clamp(xStart, cx - 64, cx + 68), sy);
      ctx.lineTo(clamp(xStart - segLen, cx - 64, cx + 68), sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Sleek brushed-silver Pitot tube
    const ptG = ctx.createLinearGradient(0, py - 5, 0, py + 5);
    ptG.addColorStop(0, '#F8FAFC');
    ptG.addColorStop(0.5, '#94A3B8');
    ptG.addColorStop(1, '#475569');
    ctx.fillStyle = ptG;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    roundRect(ctx, cx - 32, py - 5, 76, 10, 4);
    ctx.fill(); ctx.stroke();
    // Total pressure nose opening
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.ellipse(cx + 43, py, 2.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();

    // Clear silicone tube connecting Pitot P_total to MPX5010 P1 port
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.72)' : 'rgba(100,116,139,0.68)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 24, py + 5);
    ctx.quadraticCurveTo(cx - 32, cy - 30, cx - 14, cy - 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56,189,248,' + (0.25 + norm * 0.6).toFixed(2) + ')';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // NXP MPX5010DP Dual-Port Black Molded Body
    // Port barbs P1 (Total) & P2 (Static)
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1;
    roundRect(ctx, cx - 19, cy - 16, 10, 22, 2); ctx.fill(); ctx.stroke();
    roundRect(ctx, cx + 9, cy - 16, 10, 22, 2); ctx.fill(); ctx.stroke();

    roundRect(ctx, cx - 34, cy + 4, 68, 46, 5);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('MPX5010DP', cx, cy + 24);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 7px ' + FONT_MONO;
    ctx.fillText('P1(TOT) − P2(STAT)', cx, cy + 38);

    // 6 SIP legs underneath
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const lx = cx - 22 + i * 8.8;
      ctx.beginPath(); ctx.moveTo(lx, cy + 50); ctx.lineTo(lx, cy + 70); ctx.stroke();
    }

    drawPill(ctx, cx, cy + 82, 'v = √(2ΔP / ρ)', pal.cobaltSoft, pal.cobalt, pal.cobalt, '700 8px ' + FONT_MONO, 'center');
  }

  /* --- 10. ADXL335 3-Axis MEMS Breakout Shaking Live + G-Force Vectors --- */
  function drawPartADXL335(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const gVal = pickParam(params, ['accel', 'accelG', 'gForce', 'ax', 'g'], (norm - 0.5) * 6);
    const vib = Math.abs(gVal) * 1.4;
    const jx = Math.sin(t * 28) * Math.min(4, vib);
    const jy = Math.cos(t * 23) * Math.min(3, vib * 0.7);

    ctx.save();
    ctx.translate(cx + jx, cy + jy);

    // Compact GY-61 Red/Crimson PCB
    roundRect(ctx, -38, -36, 76, 76, 6);
    const g = ctx.createLinearGradient(-38, -36, 38, 40);
    g.addColorStop(0, '#DC2626');
    g.addColorStop(1, '#991B1B');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Corner mounting holes
    [[-29, -27], [29, -27]].forEach(([mx, my]) => {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark ? '#27272A' : '#EFEFE9';
      ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();
    });

    // Tiny LFCSP-16 MEMS Chip in center
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#52525B';
    roundRect(ctx, -12, -12, 24, 24, 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 6px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('335', 0, 2);

    ctx.fillStyle = '#FEE2E2';
    ctx.font = '700 7px ' + FONT_MONO;
    ctx.fillText('ADXL335 ±3g', 0, 28);

    // Live G-Force Vector Arrow extending from MEMS center
    const vecLen = clamp(gVal / 3, -1, 1) * 58;
    if (Math.abs(vecLen) > 4) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(vecLen, 0); ctx.stroke();
      drawArrowHead(ctx, vecLen, 0, vecLen >= 0 ? 0 : Math.PI, 6, '#38BDF8');
    }
    // Vertical gravity reference vector
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 48); ctx.stroke();
    drawArrowHead(ctx, 0, 48, Math.PI * 0.5, 5, '#FBBF24');
    ctx.fillStyle = '#FBBF24';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.fillText('1g Z', 16, 50);

    ctx.restore();

    drawPill(ctx, cx, cy - 86, 'a = ' + (gVal >= 0 ? '+' : '') + gVal.toFixed(2) + ' g', pal.cobaltSoft, pal.cobalt, pal.cobalt, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 11. HC-SR04 Ultrasonic Cans + Expanding 40kHz Sonar Arcs & Movable Target --- */
  function drawPartHCSR04(ctx, cx, cy, norm, params, t, dark, pal) {
    const sx = 342;
    const targetX = lerp(388, 476, norm);

    // Blue HC-SR04 PCB (oriented sideways on left of showcase)
    roundRect(ctx, sx - 12, cy - 46, 28, 92, 4);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Twin Silver Ultrasonic Transducer Cans (T top, R bottom)
    [cy - 24, cy + 24].forEach((uy, idx) => {
      const cg = ctx.createLinearGradient(sx, uy - 14, sx + 22, uy + 14);
      cg.addColorStop(0, '#F1F5F9');
      cg.addColorStop(0.55, '#94A3B8');
      cg.addColorStop(1, '#475569');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.1;
      roundRect(ctx, sx + 8, uy - 15, 18, 30, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 7px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(idx === 0 ? 'T' : 'R', sx + 17, uy);
    });

    // Expanding 40kHz TX Cyan Sonar Arcs + Reflected Amber Echo Arcs
    const span = Math.max(18, targetX - (sx + 28));
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i / 3) % 1;
      const rTx = p * span;
      ctx.strokeStyle = pal.cobalt;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx + 26, cy - 24, Math.max(3, rTx), -0.45, 0.45);
      ctx.stroke();

      // Returning dashed echo arc from target toward R can
      const rRx = p * span;
      ctx.strokeStyle = pal.amber;
      ctx.globalAlpha = (1 - p) * 0.78;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(targetX, cy + 12, Math.max(3, rRx), Math.PI - 0.42, Math.PI + 0.42);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;

    // Movable Target Wall Block
    roundRect(ctx, targetX, cy - 42, 12, 84, 3);
    ctx.fillStyle = dark ? '#52525B' : '#475569';
    ctx.fill();
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Distance dimension line
    ctx.strokeStyle = pal.subtle;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + 26, cy + 62); ctx.lineTo(targetX, cy + 62);
    ctx.stroke();
    drawArrowHead(ctx, sx + 26, cy + 62, Math.PI, 4, pal.subtle);
    drawArrowHead(ctx, targetX, cy + 62, 0, 4, pal.subtle);
    const distCm = pickParam(params, ['dist', 'distCm', 'distance'], lerp(5, 350, norm));
    ctx.fillStyle = pal.ink;
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(distCm) + ' cm', (sx + 26 + targetX) * 0.5, cy + 75);
  }

  /* --- 12. VL53L0X Purple ToF Breakout + 940nm Ruby Laser Beam --- */
  function drawPartVL53L0X(ctx, cx, cy, norm, params, t, dark, pal) {
    const sx = 342;
    const targetX = lerp(392, 476, norm);

    // Purple GY-530 VL53L0X PCB
    roundRect(ctx, sx - 8, cy - 34, 34, 68, 5);
    const g = ctx.createLinearGradient(sx - 8, cy - 34, sx + 26, cy + 34);
    g.addColorStop(0, '#7C3AED');
    g.addColorStop(1, '#4C1D95');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#3B0764';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Dual Optical VCSEL/SPAD Sensor Aperture
    ctx.fillStyle = '#09090B';
    roundRect(ctx, sx + 6, cy - 12, 16, 24, 2);
    ctx.fill();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath(); ctx.arc(sx + 16, cy - 5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath(); ctx.arc(sx + 16, cy + 5, 3, 0, Math.PI * 2); ctx.fill();

    // Crisp 940nm Ruby Laser Beam + Traveling Photon Pulse
    ctx.save();
    ctx.strokeStyle = 'rgba(225,29,72,0.32)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sx + 22, cy - 5); ctx.lineTo(targetX, cy - 5); ctx.stroke();
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(sx + 22, cy - 5); ctx.lineTo(targetX, cy - 5); ctx.stroke();

    // Return photon beam (subtle dashed)
    ctx.strokeStyle = 'rgba(251,113,133,0.65)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = t * 50;
    ctx.beginPath(); ctx.moveTo(targetX, cy + 5); ctx.lineTo(sx + 22, cy + 5); ctx.stroke();
    ctx.setLineDash([]);

    // Moving photon bead
    const px = lerp(sx + 24, targetX - 2, (t * 2.2) % 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(px, cy - 5, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Movable Target Block + Ruby Laser Impact Dot
    roundRect(ctx, targetX, cy - 38, 12, 76, 3);
    ctx.fillStyle = dark ? '#52525B' : '#475569';
    ctx.fill();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath(); ctx.arc(targetX, cy - 5, 4.5, 0, Math.PI * 2); ctx.fill();

    drawPill(ctx, cx + 6, cy - 78, '940nm VCSEL LASER', pal.coralSoft, pal.coral, pal.coral, '700 8px ' + FONT_MONO, 'center');
    const distMm = pickParam(params, ['dist', 'distMm', 'distance'], lerp(50, 1800, norm));
    ctx.fillStyle = pal.ink;
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(distMm) + ' mm', (sx + 24 + targetX) * 0.5, cy + 60);
  }

  /* --- 13. DHT22 White Louvered Sensor + Humidity Droplets + Temp Glow --- */
  function drawPartDHT22(ctx, cx, cy, norm, params, t, dark, pal) {
    const hum = pickParam(params, ['humidity', 'rh', 'hum'], norm * 100);
    const temp = pickParam(params, ['temp', 'tempC', 'temperature'], 25);
    const tNorm = clamp((temp + 40) / 120, 0, 1);
    const hNorm = clamp(hum / 100, 0, 1);

    // Subtle temperature edge glow
    const tg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 62);
    tg.addColorStop(0, tempToColor(tNorm));
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Animated Falling Translucent Humidity Droplets
    const dropCount = Math.max(2, Math.round(2 + hNorm * 9));
    for (let i = 0; i < dropCount; i++) {
      const p = (t * (0.65 + hNorm * 0.6) + i * 0.27) % 1;
      const dx = cx - 44 + ((i * 23) % 88);
      const dy = cy - 84 + p * 124;
      ctx.fillStyle = 'rgba(56,189,248,' + ((1 - Math.abs(p - 0.5) * 1.8) * (0.3 + hNorm * 0.65)).toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(dx, dy - 5);
      ctx.quadraticCurveTo(dx + 4, dy + 2, dx, dy + 5);
      ctx.quadraticCurveTo(dx - 4, dy + 2, dx, dy - 5);
      ctx.fill();
    }

    // 4 Bottom Metallic Legs
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const lx = cx - 18 + i * 12;
      ctx.beginPath(); ctx.moveTo(lx, cy + 44); ctx.lineTo(lx, cy + 68); ctx.stroke();
    }

    // White AM2302 / DHT22 Housing + Top Mounting Tab
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    roundRect(ctx, cx - 12, cy - 58, 24, 18, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark ? '#27272A' : '#CBD5E1';
    ctx.beginPath(); ctx.arc(cx, cy - 50, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#94A3B8';
    roundRect(ctx, cx - 30, cy - 42, 60, 86, 5);
    ctx.fill(); ctx.stroke();

    // Ribbed Louver Ventilation Grille
    ctx.fillStyle = '#CBD5E1';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(cx - 22 + c * 12, cy - 30 + r * 9.5, 8, 5.5);
      }
    }
    ctx.fillStyle = '#334155';
    ctx.font = '700 8px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('AM2302', cx, cy + 34);
  }

  /* --- 14. BME280 Tiny Metal-Lid Purple Breakout + Altitude Pressure Bar --- */
  function drawPartBME280(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const bx = cx - 26;
    // Compact Purple Bosch BME280 PCB
    roundRect(ctx, bx - 26, cy - 36, 52, 72, 5);
    const g = ctx.createLinearGradient(bx - 26, cy - 36, bx + 26, cy + 36);
    g.addColorStop(0, '#7C3AED');
    g.addColorStop(1, '#4C1D95');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#3B0764';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Tiny Silver Square Metal-Lid LGA Sensor with Vent Pinhole!
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    roundRect(ctx, bx - 10, cy - 10, 20, 20, 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.arc(bx + 3, cy - 3, 2, 0, Math.PI * 2); ctx.fill();

    // Gold pads along bottom
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(bx - 15 + i * 10, cy + 26, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#EDE9FE';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('BME280', bx, cy - 22);

    // Animated Barometric Pressure / Altitude Vertical Column Gauge on right
    const gx = cx + 32, gy = cy - 64, gw = 22, gh = 128;
    roundRect(ctx, gx, gy, gw, gh, 6);
    ctx.fillStyle = pal.cardAlt;
    ctx.fill();
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const fillH = clamp(norm, 0.05, 1) * (gh - 8);
    const colG = ctx.createLinearGradient(0, gy + gh, 0, gy);
    colG.addColorStop(0, '#0D9488');
    colG.addColorStop(0.55, '#38BDF8');
    colG.addColorStop(1, '#818CF8');
    roundRect(ctx, gx + 4, gy + gh - 4 - fillH, gw - 8, fillH, 4);
    ctx.fillStyle = colG;
    ctx.fill();

    // Tick marks
    ctx.strokeStyle = pal.subtle;
    ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      const ty = gy + 8 + (k / 4) * (gh - 16);
      ctx.beginPath(); ctx.moveTo(gx - 4, ty); ctx.lineTo(gx, ty); ctx.stroke();
    }
    ctx.fillStyle = pal.muted;
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    const hpa = safeNum(anim && anim.pressureHpa, NaN);
    ctx.fillText(Number.isFinite(hpa) ? (Math.round(hpa) + ' hPa') : 'hPa/ALT', gx + gw * 0.5, gy - 8);
  }

  /* --- 15. HC-SR501 PIR Faceted Fresnel Dome + Sweeping IR Detection Cone --- */
  function drawPartPIR501(ctx, cx, cy, norm, params, anim, active, t, dark, pal) {
    // Sweeping IR Detection Cone projecting upward/outward
    const coneY = cy - 8;
    const sweep = Math.sin(t * 2.1) * 0.25;
    const detect = (anim && typeof anim.detected === 'boolean') ? anim.detected : (active && norm > 0.25);
    const coneCol = detect ? 'rgba(225,29,72,' : 'rgba(245,158,11,';
    const cg = ctx.createRadialGradient(cx, coneY, 10, cx, coneY, 92);
    cg.addColorStop(0, coneCol + (detect ? '0.38)' : '0.18)'));
    cg.addColorStop(1, coneCol + '0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(cx, coneY);
    ctx.arc(cx, coneY, 92, -Math.PI * 0.82 + sweep * 0.2, -Math.PI * 0.18 + sweep * 0.2);
    ctx.closePath();
    ctx.fill();

    // Animated Warm IR Target Silhouette entering cone
    const px = cx + Math.sin(t * 1.4) * (detect ? 18 : 54);
    const py = cy - 78;
    ctx.fillStyle = detect ? '#FB7185' : '#94A3B8';
    ctx.beginPath(); ctx.arc(px, py - 8, 5, 0, Math.PI * 2); ctx.fill();
    roundRect(ctx, px - 5.5, py - 2, 11, 14, 4); ctx.fill();

    // Green HC-SR501 Base PCB + Dual Orange Sx/Tx Trimpots
    roundRect(ctx, cx - 38, cy + 20, 76, 46, 5);
    ctx.fillStyle = '#15803D';
    ctx.fill();
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    [cx - 18, cx + 18].forEach((tx, idx) => {
      ctx.fillStyle = '#F97316';
      roundRect(ctx, tx - 8, cy + 44, 16, 14, 2); ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath(); ctx.arc(tx, cy + 51, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#DCFCE7';
      ctx.font = '700 6.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText(idx === 0 ? 'Sx' : 'Tx', tx, cy + 38);
    });

    // White Faceted Geodesic Fresnel Lens Dome
    const domeG = ctx.createRadialGradient(cx - 10, cy - 16, 4, cx, cy, 34);
    domeG.addColorStop(0, '#FFFFFF');
    domeG.addColorStop(0.7, '#E2E8F0');
    domeG.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = domeG;
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 34, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fresnel polygon facet ribs
    ctx.strokeStyle = 'rgba(100,116,139,0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 22, Math.PI, Math.PI * 2);
    ctx.arc(cx, cy + 20, 12, Math.PI, Math.PI * 2);
    for (let a = 1; a <= 5; a++) {
      const ang = Math.PI + (a / 6) * Math.PI;
      ctx.moveTo(cx, cy + 20);
      ctx.lineTo(cx + Math.cos(ang) * 34, cy + 20 + Math.sin(ang) * 34);
    }
    ctx.stroke();

    drawPill(ctx, cx, cy + 78, detect ? 'MOTION DETECTED (3.3V)' : 'IDLE (0V LOW)', detect ? pal.coralSoft : pal.pillBg, detect ? pal.coral : pal.border, detect ? pal.coral : pal.muted, '700 8px ' + FONT_MONO, 'center');
  }

  /* --- 16. MPU-6050 GY-521 + Live Tilting Pitch/Roll Artificial Horizon --- */
  function drawPartMPU6050(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const pitch = safeNum(anim && anim.pitchDeg, pickParam(params, ['tiltDeg', 'pitch', 'tilt', 'angle', 'angleDeg'], (norm - 0.5) * 90));
    const roll = safeNum(anim && anim.rollDeg, pickParam(params, ['roll', 'gyroDps', 'gyro', 'rate'], Math.sin(t * 1.4) * 18));
    const rollRad = (roll * Math.PI) / 180;
    const pitchPx = clamp(pitch, -60, 60) * 0.48;

    // Top Circular Pitch/Roll Artificial Horizon Attitude Indicator
    const hx = cx, hy = cy - 42, hr = 42;
    ctx.save();
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
    ctx.translate(hx, hy);
    ctx.rotate(-rollRad);
    // Sky
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(-hr * 2, -hr * 2 + pitchPx, hr * 4, hr * 2);
    // Ground
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-hr * 2, pitchPx, hr * 4, hr * 2);
    // Horizon line & pitch ladder
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-hr * 2, pitchPx); ctx.lineTo(hr * 2, pitchPx); ctx.stroke();
    ctx.lineWidth = 1;
    [-16, 16].forEach((dy) => {
      ctx.beginPath(); ctx.moveTo(-14, pitchPx + dy); ctx.lineTo(14, pitchPx + dy); ctx.stroke();
    });
    ctx.restore();

    // Horizon bezel & fixed aircraft wing reticle
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(hx - 18, hy); ctx.lineTo(hx - 6, hy); ctx.lineTo(hx - 6, hy + 4);
    ctx.moveTo(hx + 18, hy); ctx.lineTo(hx + 6, hy); ctx.lineTo(hx + 6, hy + 4);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath(); ctx.arc(hx, hy, 2.2, 0, Math.PI * 2); ctx.fill();

    // Tilting Blue GY-521 Breakout PCB below horizon
    ctx.save();
    ctx.translate(cx, cy + 44);
    ctx.rotate(rollRad * 0.55);
    roundRect(ctx, -38, -24, 76, 48, 5);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#18181B';
    roundRect(ctx, -10, -10, 20, 20, 2);
    ctx.fill();
    ctx.fillStyle = '#DBEAFE';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('MPU-6050', 0, 19);
    // Green power LED
    ctx.fillStyle = '#34D399';
    ctx.beginPath(); ctx.arc(26, -14, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* --- 17. A3144 Hall-Effect Sensor + Spinning N/S Magnet Rotor --- */
  function drawPartA3144(ctx, cx, cy, norm, params, anim, active, t, dark, pal) {
    const rpm = safeNum(anim && anim.rpm, pickParam(params, ['rpm', 'speed', 'freq'], lerp(60, 1200, norm)));
    const ang = t * (0.4 + clamp(rpm / 1200, 0, 1) * 7.0);
    const rx = cx + 16, ry = cy - 26, rRot = 34;

    // Spinning Magnet Rotor Wheel
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang);
    ctx.fillStyle = dark ? '#3F3F46' : '#CBD5E1';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, rRot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Embedded Red North & Blue South Magnet Poles
    ctx.fillStyle = '#EF4444';
    roundRect(ctx, -rRot + 2, -10, 18, 20, 3); ctx.fill();
    ctx.fillStyle = '#2563EB';
    roundRect(ctx, rRot - 20, -10, 18, 20, 3); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 9px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', -rRot + 11, 0);
    ctx.fillText('S', rRot - 11, 0);

    ctx.fillStyle = '#18181B';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Check if South pole is passing bottom sensor face (ang ≈ PI/2)
    const southAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const triggered = Math.abs(southAng - Math.PI * 0.5) < 0.55;

    // Magnetic flux arc when South pole triggers A3144
    if (triggered) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry + rRot + 8, 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(rx, ry + rRot + 8, 24, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
    }

    // Beveled TO-92 A3144 Hall Switch underneath rotor
    const hy = cy + 36;
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(rx + i * 10, hy + 18); ctx.lineTo(rx + i * 10, hy + 44); ctx.stroke();
    }
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = triggered ? '#38BDF8' : '#52525B';
    ctx.lineWidth = triggered ? 1.8 : 1.2;
    roundRect(ctx, rx - 18, hy - 10, 36, 28, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 8px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('A3144', rx, hy + 6);

    drawPill(ctx, cx, cy - 86, triggered ? 'SOUTH POLE → OUT LOW!' : Math.round(rpm) + ' RPM', triggered ? pal.tealSoft : pal.pillBg, triggered ? pal.teal : pal.border, triggered ? pal.teal : pal.muted, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 18. KY-040 Quadrature Rotary Encoder + A/B Phase Teeth --- */
  function drawPartKY040(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const vel = safeNum(anim && anim.velRpm, pickParam(params, ['velRpm', 'rpm'], (norm - 0.5) * 120));
    const dir = safeNum(anim && anim.dir, vel >= 0 ? 1 : -1) >= 0 ? 1 : -1;
    const swPressed = !!(anim && anim.swPressed) || !!pickParam(params, ['swPressed'], 0);
    const speed = 0.25 + clamp(Math.abs(vel) / 60, 0, 1) * 4.5;
    const ang = t * speed * dir;

    // Black KY-040 PCB Square
    roundRect(ctx, cx - 44, cy - 42, 88, 92, 6);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Quadrature Cutaway Slotted Wheel (20 teeth)
    ctx.save();
    ctx.translate(cx, cy - 2);
    ctx.rotate(ang);
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#94A3B8' : '#1E293B';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 34, a, a + Math.PI / 10);
      ctx.closePath();
      ctx.fill();
    }
    // Knurled metallic center shaft
    const shG = ctx.createRadialGradient(-4, -4, 1, 0, 0, 17);
    shG.addColorStop(0, '#F8FAFC');
    shG.addColorStop(0.6, '#94A3B8');
    shG.addColorStop(1, '#475569');
    ctx.fillStyle = shG;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.restore();

    // Glowing A (CLK) & B (DT) 90° Quadrature Sensors
    const clkOn = Math.sin(ang * 10) > 0;
    const dtOn = Math.cos(ang * 10) > 0;
    const drawSensorDot = (x, y, on, col, lbl) => {
      ctx.fillStyle = on ? col : '#27272A';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '700 7.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText(lbl, x, y + 14);
    };
    drawSensorDot(cx - 24, cy + 58, clkOn, '#38BDF8', 'CLK (A)');
    drawSensorDot(cx + 24, cy + 58, dtOn, '#2DD4BF', 'DT (B)');

    drawPill(ctx, cx, cy - 82, (swPressed ? 'SW PRESSED · ' : '') + (dir > 0 ? 'CW ↻ (A leads B)' : 'CCW ↺ (B leads A)'), swPressed ? pal.amberSoft : pal.cobaltSoft, swPressed ? pal.amber : pal.cobalt, swPressed ? pal.amber : pal.cobalt, '700 8px ' + FONT_MONO, 'center');
  }

  /* --- 19. TCRT5000 Reflective IR Sensor + White/Black Tape Reflection --- */
  function drawPartTCRT5000(ctx, cx, cy, norm, params, anim, active, t, dark, pal) {
    // Reflectance: high reflectPct => white surface (strong reflection), low => black tape (absorbed)
    const refNorm = clamp(safeNum(anim && anim.reflectPct, pickParam(params, ['reflectPct'], norm * 100)) / 100, 0, 1);
    const isWhite = (anim && typeof anim.detected === 'boolean') ? anim.detected : (refNorm >= 0.45);

    // Black Dual-Lens TCRT5000 Shroud at top
    roundRect(ctx, cx - 32, cy - 68, 64, 34, 4);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Translucent Blue 950nm IR Emitter LED (left) & Black Phototransistor (right)
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath(); ctx.arc(cx - 14, cy - 34, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = '#71717A';
    ctx.beginPath(); ctx.arc(cx + 14, cy - 34, 8, 0, Math.PI); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('TCRT5000', cx, cy - 50);

    // Moving Surface Strip below (White Paper vs Matte Black Tape)
    const surfY = cy + 36;
    roundRect(ctx, cx - 64, surfY, 128, 22, 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Black electrical tape stripe positioned by reflectance
    const tapeX = lerp(cx - 22, cx + 34, refNorm);
    ctx.fillStyle = '#09090B';
    ctx.fillRect(clamp(tapeX, cx - 62, cx + 22), surfY + 1, 42, 20);

    // Downward 950nm IR Emitter Beam
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 3]);
    ctx.lineDashOffset = -t * 36;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 26);
    ctx.lineTo(cx, surfY);
    ctx.stroke();

    // Reflected IR Bounce Beam (strong off white surface, absorbed on black tape!)
    if (isWhite) {
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, surfY);
      ctx.lineTo(cx + 14, cy - 26);
      ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath(); ctx.arc(cx, surfY, 4.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.setLineDash([]);
      ctx.fillStyle = '#EF4444';
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.fillText('ABSORBED', cx, surfY - 8);
    }
    ctx.setLineDash([]);

    drawPill(ctx, cx, cy + 74, isWhite ? 'WHITE SURFACE (REFLECTED)' : 'BLACK TAPE (ABSORBED)', isWhite ? pal.emeraldSoft : pal.pillBg, isWhite ? pal.emerald : pal.borderStrong, isWhite ? pal.emerald : pal.muted, '700 7.5px ' + FONT_MONO, 'center');
  }

  /* --- 20. DS18B20 Stainless Waterproof Probe Dipped in Colored Fluid --- */
  function drawPartDS18B20(ctx, cx, cy, norm, params, t, dark, pal) {
    const fluidCol = tempToColor(norm);

    // Glass Beaker Vessel
    const bx = cx - 44, by = cy - 10, bw = 88, bh = 86;
    // Animated Fluid with Rippling Meniscus
    ctx.save();
    roundRect(ctx, bx + 2, by + 12, bw - 4, bh - 14, 6);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    for (let x = 0; x <= bw; x += 6) {
      const wy = by + 20 + Math.sin(x * 0.14 + t * 3.5) * 2.5;
      ctx.lineTo(bx + x, wy);
    }
    ctx.lineTo(bx + bw, by + bh);
    ctx.closePath();
    ctx.fillStyle = fluidCol;
    ctx.globalAlpha = dark ? 0.45 : 0.34;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Rising tiny thermal bubbles when warm
    if (norm > 0.35) {
      for (let i = 0; i < 6; i++) {
        const p = (t * (0.5 + norm) + i * 0.19) % 1;
        const bubX = bx + 14 + ((i * 19) % (bw - 28));
        const bubY = by + bh - 8 - p * (bh - 30);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(bubX, bubY, 2 + (i % 2), 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();

    // Beaker glass walls
    ctx.strokeStyle = dark ? '#94A3B8' : '#64748B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh - 6);
    ctx.quadraticCurveTo(bx, by + bh, bx + 6, by + bh);
    ctx.lineTo(bx + bw - 6, by + bh);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw, by + bh - 6);
    ctx.lineTo(bx + bw, by);
    ctx.stroke();

    // Waterproof Black Cable & Strain-Relief Boot entering from top
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy - 86);
    ctx.quadraticCurveTo(cx, cy - 88, cx, cy - 58);
    ctx.stroke();
    roundRect(ctx, cx - 7, cy - 60, 14, 22, 3);
    ctx.fillStyle = '#18181B';
    ctx.fill();

    // Brushed Stainless Steel DS18B20 Cylindrical Capsule dipped into fluid
    const stG = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
    stG.addColorStop(0, '#94A3B8');
    stG.addColorStop(0.35, '#F8FAFC');
    stG.addColorStop(0.7, '#CBD5E1');
    stG.addColorStop(1, '#64748B');
    ctx.fillStyle = stG;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx - 9, cy - 38, 18, 92, 8);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.font = '700 6.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('304', cx, cy - 16);
    ctx.fillText('SS', cx, cy - 6);
  }

  /* --- 21. M1: Brushed PMDC Motor Spinning Rotor CW/CCW --- */
  function drawPartMotorDC(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const rpm = safeNum(anim.rpm, lerp(0, 3000, norm));
    const dir = safeNum(anim.dir, 1) >= 0 ? 1 : -1;
    const stalled = !!anim.stalled;
    const omega = stalled ? Math.sin(t * 40) * 0.08 : t * clamp(Math.abs(rpm) / 220, 0, 16) * dir;
    const r = 48;

    // Metallic brushed motor barrel housing
    const mg = ctx.createRadialGradient(cx - 14, cy - 14, 6, cx, cy, r);
    mg.addColorStop(0, '#E2E8F0');
    mg.addColorStop(0.55, '#94A3B8');
    mg.addColorStop(1, '#475569');
    ctx.fillStyle = mg;
    ctx.strokeStyle = stalled ? '#E11D48' : '#334155';
    ctx.lineWidth = stalled ? 2.4 : 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Cooling vent arcs on bezel
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3.5;
    for (let k = 0; k < 4; k++) {
      const a0 = k * Math.PI * 0.5 + 0.35;
      ctx.beginPath(); ctx.arc(cx, cy, r - 8, a0, a0 + 0.55); ctx.stroke();
    }

    // Spinning rotor disc + high-contrast pointer arm
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(omega);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = stalled ? '#FB7185' : '#38BDF8';
    roundRect(ctx, -4, -27, 8, 28, 3);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Curved CW / CCW motion arrow outside casing
    if (!stalled && Math.abs(rpm) > 10) {
      ctx.strokeStyle = pal.cobalt;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 11, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
      const tipA = dir >= 0 ? -Math.PI * 0.28 : -Math.PI * 0.72;
      drawArrowHead(ctx, cx + Math.cos(tipA) * (r + 11), cy + Math.sin(tipA) * (r + 11), tipA + (dir >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 5.5, pal.cobalt);
    }

    drawPill(ctx, cx, cy - 84, stalled ? 'STALLED! HIGH I_stall' : Math.round(Math.abs(rpm)) + ' RPM ' + (dir >= 0 ? 'CW' : 'CCW'), stalled ? pal.coralSoft : pal.cobaltSoft, stalled ? pal.coral : pal.cobalt, stalled ? pal.coral : pal.cobalt, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 22. M2: Blue SG90 Servo Sweeping White Horn 0..180° --- */
  function drawPartMotorServo(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const deg = clamp(safeNum(anim.angleDeg, pickParam(params, ['angle', 'angleDeg', 'targetAngle'], norm * 180)), 0, 180);
    const stalled = !!anim.stalled;
    const rad = Math.PI + (deg / 180) * Math.PI; // 0 deg left, 90 deg up, 180 deg right

    // Translucent Cobalt-Blue SG90 Servo Body
    const bx = cx - 32, by = cy - 10, bw = 64, bh = 78;
    // Mounting ears
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.2;
    roundRect(ctx, bx - 10, by + 12, bw + 20, 12, 3);
    ctx.fill(); ctx.stroke();

    const sg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    sg.addColorStop(0, '#3B82F6');
    sg.addColorStop(0.55, '#2563EB');
    sg.addColorStop(1, '#1D4ED8');
    ctx.fillStyle = sg;
    roundRect(ctx, bx, by, bw, bh, 5);
    ctx.fill(); ctx.stroke();

    // Subtle internal nylon gear train silhouette inside translucent shell
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, by + 18, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx - 14, by + 34, 9, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 9px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('SG90', cx, by + 50);
    ctx.fillStyle = '#BFDBFE';
    ctx.font = '600 7px ' + FONT_MONO;
    ctx.fillText('MICRO SERVO', cx, by + 63);

    // Graduated Protractor Scale Arc (0° .. 180°) above servo spline
    const px = cx, py = by + 6;
    ctx.strokeStyle = pal.gridStrong;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px, py, 56, Math.PI, Math.PI * 2); ctx.stroke();

    // Active torque/angle sweep arc
    ctx.strokeStyle = stalled ? pal.coral : pal.teal;
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(px, py, 56, Math.PI, rad); ctx.stroke();

    // Tick labels 0°, 90°, 180°
    ctx.fillStyle = pal.subtle;
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.fillText('0°', px - 64, py + 2);
    ctx.fillText('90°', px, py - 62);
    ctx.fillText('180°', px + 65, py + 2);

    // Crisp White Nylon Servo Horn Rotating Accurately to Commanded Angle
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rad + (stalled ? Math.sin(t * 44) * 0.04 : 0));
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineTo(48, -5);
    ctx.arc(48, 0, 5, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Horn linkage holes
    ctx.fillStyle = '#64748B';
    [20, 30, 40].forEach((hx) => {
      ctx.beginPath(); ctx.arc(hx, 0, 1.8, 0, Math.PI * 2); ctx.fill();
    });
    // Center brass spline screw
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawPill(ctx, cx, cy - 92, Math.round(deg) + '° (' + (1.0 + deg / 180).toFixed(2) + ' ms)', stalled ? pal.coralSoft : pal.tealSoft, stalled ? pal.coral : pal.teal, stalled ? pal.coral : pal.teal, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 23. M3: NEMA-17 Machined Faceplate Stepping + Energizing A/B Coils --- */
  function drawPartMotorNEMA17(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const stalled = !!anim.stalled;
    const pps = pickParam(params, ['pps', 'stepRate', 'speed', 'rpm'], lerp(50, 900, norm));
    const dir = safeNum(anim.dir, 1) >= 0 ? 1 : -1;
    // Discrete stepping feel at low speed, crisp spin at higher speed
    const stepRate = clamp(Math.abs(pps) / 35, 1, 24);
    const stepCount = stalled ? 0 : Math.floor(t * stepRate) * dir;
    const rotorAng = stalled ? Math.sin(t * 48) * 0.08 : (stepCount * Math.PI) / 12;
    const coilPhase = ((stepCount % 4) + 4) % 4;

    // Machined Chamfered Square Black-and-Silver NEMA-17 Faceplate
    const sz = 96;
    const x0 = cx - sz * 0.5, y0 = cy - sz * 0.5;
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.6;
    roundRect(ctx, x0, y0, sz, sz, 10);
    ctx.fill(); ctx.stroke();

    // Brushed aluminum front bezel
    const alG = ctx.createLinearGradient(x0, y0, x0 + sz, y0 + sz);
    alG.addColorStop(0, '#E2E8F0');
    alG.addColorStop(0.5, '#CBD5E1');
    alG.addColorStop(1, '#94A3B8');
    ctx.fillStyle = alG;
    roundRect(ctx, x0 + 6, y0 + 6, sz - 12, sz - 12, 7);
    ctx.fill();

    // 4 Corner M3 Mounting Bolts
    [[-34, -34], [34, -34], [-34, 34], [34, 34]].forEach(([dx, dy]) => {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.1, 0, Math.PI * 2); ctx.fill();
    });

    // Raised Circular Pilot Boss
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2); ctx.fill();

    // 4 Energizing Bipolar Stator Coil Indicators (A+, B+, A-, B-)
    const coils = [
      { ang: -Math.PI * 0.5, lbl: 'A+', on: coilPhase === 0 || coilPhase === 3, col: '#EF4444' },
      { ang: 0, lbl: 'B+', on: coilPhase === 0 || coilPhase === 1, col: '#3B82F6' },
      { ang: Math.PI * 0.5, lbl: 'A−', on: coilPhase === 1 || coilPhase === 2, col: '#F97316' },
      { ang: Math.PI, lbl: 'B−', on: coilPhase === 2 || coilPhase === 3, col: '#10B981' }
    ];
    for (let i = 0; i < coils.length; i++) {
      const c = coils[i];
      const qx = cx + Math.cos(c.ang) * 23;
      const qy = cy + Math.sin(c.ang) * 23;
      ctx.fillStyle = c.on ? c.col : '#334155';
      ctx.beginPath(); ctx.arc(qx, qy, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 6px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.lbl, qx, qy);
    }

    // D-Shaft Stepping Rotor
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotorAng);
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // D-flat pointer
    ctx.fillStyle = stalled ? '#E11D48' : '#7C3AED';
    ctx.fillRect(0, -2.5, 11, 5);
    ctx.restore();

    drawPill(ctx, cx, cy - 78, stalled ? 'MISSED STEPS / STALL!' : '1.8°/STEP · BIPOLAR', stalled ? pal.coralSoft : pal.pillBg, stalled ? pal.coral : pal.violet, stalled ? pal.coral : pal.violet, '700 8px ' + FONT_MONO, 'center');
  }

  /* --- 24. M4: 28BYJ-48 Silver Geared Stepper + Blue Plastic Boot --- */
  function drawPartMotor28BYJ(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const rpm = safeNum(anim.rpm, lerp(2, 14, norm));
    const dir = safeNum(anim.dir, 1) >= 0 ? 1 : -1;
    const stalled = !!anim.stalled;
    const ang = stalled ? 0 : t * clamp(Math.abs(rpm) * 0.25, 0.2, 5) * dir;

    // Iconic Blue Plastic 5-Wire Rear Terminal Boot on left side of cylinder
    roundRect(ctx, cx - 56, cy - 18, 24, 36, 4);
    ctx.fillStyle = '#2563EB';
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Two Stamped-Steel Side Mounting Ears
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx - 10, cy - 58, 20, 116, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark ? '#27272A' : '#EFEFE9';
    ctx.beginPath(); ctx.arc(cx, cy - 49, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + 49, 4, 0, Math.PI * 2); ctx.fill();

    // Round Silver Stamped-Steel 28BYJ-48 Body
    const bg = ctx.createRadialGradient(cx - 12, cy - 12, 6, cx, cy, 42);
    bg.addColorStop(0, '#F8FAFC');
    bg.addColorStop(0.55, '#CBD5E1');
    bg.addColorStop(1, '#64748B');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Offset Brass Flat-Sided Output Shaft (iconic offset gearbox!)
    const sx = cx + 10, sy = cy;
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.fillStyle = '#EAB308';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Double-flat output shaft bar + indicator flag
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-10, -2.5, 20, 5);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath(); ctx.arc(16, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawPill(ctx, cx, cy - 82, '1:64 GEARBOX · 4096 STEPS', pal.cobaltSoft, pal.cobalt, pal.cobalt, '700 7.5px ' + FONT_MONO, 'center');
  }

  /* --- 25. M5: Black/Copper 2212 Outrunner BLDC + Twin Carbon Prop Blades --- */
  function drawPartMotorBLDC(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const throttle = clamp(safeNum(anim.throttle, norm), 0, 1);
    const rpm = safeNum(anim.rpm, throttle * 11000);
    const omega = t * (2 + throttle * 32);

    // Downward Aerodynamic Propwash Thrust Streamlines
    if (throttle > 0.08) {
      for (let i = -2; i <= 2; i++) {
        const sx = cx + i * 18;
        const p = (t * (1.2 + throttle * 3.5) + Math.abs(i) * 0.21) % 1;
        const y0 = cy + 38 + p * 44;
        ctx.strokeStyle = pal.cobalt;
        ctx.globalAlpha = (1 - p) * (0.25 + throttle * 0.65);
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(sx, y0); ctx.lineTo(sx, y0 + 14 + throttle * 12); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Semi-Transparent High-Speed Motion Blur Disc when spinning fast
    if (throttle > 0.15) {
      const blurG = ctx.createRadialGradient(cx, cy, 12, cx, cy, 62);
      blurG.addColorStop(0, 'rgba(56,189,248,0)');
      blurG.addColorStop(0.75, 'rgba(56,189,248,' + (throttle * 0.22).toFixed(3) + ')');
      blurG.addColorStop(1, 'rgba(56,189,248,' + (throttle * 0.34).toFixed(3) + ')');
      ctx.fillStyle = blurG;
      ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
    }

    // Matte-Black Outrunner Stator Bell with Gleaming Copper Stator Windings Visible!
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 12 Copper Stator Windings Ring
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twin Aerodynamic Carbon-Fiber Propeller Blades Spinning!
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(omega);
    for (let b = 0; b < 2; b++) {
      ctx.save();
      ctx.rotate(b * Math.PI);
      const bladeG = ctx.createLinearGradient(0, -6, 62, 6);
      bladeG.addColorStop(0, '#27272A');
      bladeG.addColorStop(0.65, '#18181B');
      bladeG.addColorStop(1, '#3F3F46');
      ctx.fillStyle = bladeG;
      ctx.strokeStyle = '#71717A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, -3);
      ctx.quadraticCurveTo(36, -12, 62, -2);
      ctx.quadraticCurveTo(64, 3, 56, 5);
      ctx.quadraticCurveTo(32, 7, 8, 3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Safety yellow propeller tip stripe
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(54, -2.5, 5, 6);
      ctx.restore();
    }
    // Silver CNC Prop Adapter Spinner Cone
    const spG = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
    spG.addColorStop(0, '#FFFFFF');
    spG.addColorStop(0.6, '#CBD5E1');
    spG.addColorStop(1, '#475569');
    ctx.fillStyle = spG;
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawPill(ctx, cx, cy - 84, Math.round(rpm) + ' RPM · 1000KV', pal.amberSoft, pal.amber, pal.amber, '700 8.5px ' + FONT_MONO, 'center');
  }

  /* --- 26. M6: JGA25-370 DC Gearmotor + Rear Flashing Hall Encoder Wheel --- */
  function drawPartMotorEncDC(ctx, cx, cy, norm, params, anim, t, dark, pal) {
    const rpm = safeNum(anim.rpm, lerp(0, 260, norm));
    const dir = safeNum(anim.dir, 1) >= 0 ? 1 : -1;
    const stalled = !!anim.stalled;
    const ang = stalled ? 0 : t * clamp(Math.abs(rpm) / 45, 0, 12) * dir;

    // Front Brass Gearbox + Silver Motor Barrel (side-profile cutaway + rear encoder wheel)
    // Silver barrel
    const barG = ctx.createLinearGradient(0, cy - 28, 0, cy + 28);
    barG.addColorStop(0, '#E2E8F0');
    barG.addColorStop(0.5, '#94A3B8');
    barG.addColorStop(1, '#475569');
    ctx.fillStyle = barG;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx - 44, cy - 24, 52, 48, 4);
    ctx.fill(); ctx.stroke();

    // Brass Planetary Gearbox Nose (right side)
    const brG = ctx.createLinearGradient(0, cy - 26, 0, cy + 26);
    brG.addColorStop(0, '#FEF08A');
    brG.addColorStop(0.5, '#D97706');
    brG.addColorStop(1, '#92400E');
    ctx.fillStyle = brG;
    roundRect(ctx, cx + 8, cy - 26, 30, 52, 4);
    ctx.fill(); ctx.stroke();

    // Spinning Front Output Shaft + Hub Wheel
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(cx + 38, cy - 4, 18, 8);
    ctx.save();
    ctx.translate(cx + 58, cy);
    ctx.rotate(ang * 0.45);
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke();
    ctx.restore();

    // Rear Exposed Magnetic / Optical Quadrature Encoder Wheel (below barrel for clear view!)
    const ex = cx - 8, ey = cy + 66, er = 24;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang * 2.4);
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      ctx.fillStyle = s % 2 === 0 ? '#0F172A' : '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, er, a, a + Math.PI / 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#EAB308';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Dual Flashing Hall A / Hall B Pickups
    const chA = Math.sin(ang * 14) > 0;
    const chB = Math.cos(ang * 14) > 0;
    ctx.fillStyle = chA ? '#38BDF8' : '#334155';
    ctx.beginPath(); ctx.arc(ex + er + 8, ey - 8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = chB ? '#34D399' : '#334155';
    ctx.beginPath(); ctx.arc(ex + er + 8, ey + 8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 7.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38BDF8'; ctx.fillText('Ch A', ex + er + 16, ey - 6);
    ctx.fillStyle = '#34D399'; ctx.fillText('Ch B', ex + er + 16, ey + 10);

    drawPill(ctx, cx, cy - 72, stalled ? 'STALLED · PID MAX' : Math.round(Math.abs(rpm)) + ' RPM · QUAD ENC', stalled ? pal.coralSoft : pal.tealSoft, stalled ? pal.coral : pal.teal, stalled ? pal.coral : pal.teal, '700 8px ' + FONT_MONO, 'center');
  }

  /* --------------------------------------------------------------------------
   * 10. RIGHT PANE: DYNAMIC LIVE DATASHEET GRAPH / WAVEFORM (x: 522..884, y: 16..424)
   * -------------------------------------------------------------------------- */
  function drawRightGraphPane(ctx, gx, gy, gw, gh, item, params, evalRes, time, pal, dark) {
    ctx.save();

    // Card Container
    roundRect(ctx, gx, gy, gw, gh, 12);
    ctx.fillStyle = pal.card;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const gm = (evalRes && evalRes.graphMeta && typeof evalRes.graphMeta === 'object') ? evalRes.graphMeta : {};
    const gType = String(evalRes.graphType || (item.kind === 'motor' ? 'motor_curve' : 'transfer')).toLowerCase();

    // Header Row inside Right Pane
    const badgeLabel = gType === 'timing' ? 'LOGIC ANALYZER' : (gType === 'motor_curve' ? 'MOTOR CURVE' : 'DATASHEET CURVE');
    const badgeCol = gType === 'timing' ? pal.teal : (gType === 'motor_curve' ? pal.amber : pal.cobalt);
    const badgeBg = gType === 'timing' ? pal.tealSoft : (gType === 'motor_curve' ? pal.amberSoft : pal.cobaltSoft);

    ctx.font = '700 11px ' + FONT_SANS;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = gm.title || (item.name ? item.name + ' Curve' : 'Live Datasheet Response');
    ctx.fillText(truncateText(ctx, title, gw - 128), gx + 14, gy + 20);

    drawPill(ctx, gx + gw - 12, gy + 10, badgeLabel, badgeBg, badgeCol, badgeCol, '700 8px ' + FONT_MONO, 'right');

    // Subtle divider below header
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx + 12, gy + 38);
    ctx.lineTo(gx + gw - 12, gy + 38);
    ctx.stroke();

    if (gType === 'timing') {
      drawTimingGraph(ctx, gx, gy, gw, gh, gm, evalRes, time, pal, dark);
    } else if (gType === 'motor_curve') {
      drawMotorCurveGraph(ctx, gx, gy, gw, gh, gm, evalRes, time, pal, dark);
    } else {
      drawTransferGraph(ctx, gx, gy, gw, gh, gm, evalRes, time, pal, dark);
    }

    ctx.restore();
  }

  /* --- 10A. Analog Transfer Curve ('transfer') --- */
  function drawTransferGraph(ctx, gx, gy, gw, gh, gm, evalRes, time, pal, dark) {
    const px = gx + 54, py = gy + 54, pw = gw - 74, ph = 264;
    const pts = Array.isArray(gm.curvePts) ? gm.curvePts : [];

    // Safe numeric domain/range bounds
    let xMin = safeNum(gm.xMin, 0);
    let xMax = safeNum(gm.xMax, 100);
    let yMin = safeNum(gm.yMin, 0);
    let yMax = safeNum(gm.yMax, 5);
    if (Math.abs(xMax - xMin) < 1e-9) xMax = xMin + 1;
    if (Math.abs(yMax - yMin) < 1e-9) yMax = yMin + 1;

    const mapX = (v) => mapRange(v, xMin, xMax, px, px + pw);
    const mapY = (v) => mapRange(v, yMin, yMax, py + ph, py);

    // Plot backdrop
    ctx.fillStyle = pal.scopeBg;
    ctx.fillRect(px, py, pw, ph);

    // Gridlines + Numerical Axis Ticks
    ctx.save();
    const ticks = 4;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= ticks; i++) {
      const u = i / ticks;
      const vx = px + u * pw;
      const vy = py + (1 - u) * ph;
      ctx.beginPath(); ctx.moveTo(vx, py); ctx.lineTo(vx, py + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, vy); ctx.lineTo(px + pw, vy); ctx.stroke();

      ctx.fillStyle = pal.subtle;
      ctx.font = '600 8.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatTick(lerp(xMin, xMax, u)), vx, py + ph + 5);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatTick(lerp(yMin, yMax, u)), px - 6, vy);
    }

    // Clip to plot interior for safe/danger bands & curve
    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Optional Safe Zone tint
    if (Number.isFinite(Number(gm.safeMaxY))) {
      const sY = clamp(mapY(Number(gm.safeMaxY)), py, py + ph);
      ctx.fillStyle = dark ? 'rgba(52,211,153,0.06)' : 'rgba(5,150,105,0.05)';
      ctx.fillRect(px, sY, pw, (py + ph) - sY);
      ctx.strokeStyle = pal.emerald;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(px, sY); ctx.lineTo(px + pw, sY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Optional Red absMaxY Danger Band
    if (Number.isFinite(Number(gm.absMaxY))) {
      const absV = Number(gm.absMaxY);
      const aY = clamp(mapY(absV), py, py + ph);
      if (aY > py + 2) {
        ctx.fillStyle = dark ? 'rgba(251,113,133,0.16)' : 'rgba(225,29,72,0.10)';
        ctx.fillRect(px, py, pw, aY - py);
      }
      ctx.strokeStyle = pal.coral;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 3]);
      ctx.beginPath(); ctx.moveTo(px, aY); ctx.lineTo(px + pw, aY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.coral;
      ctx.font = '700 8px ' + FONT_MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('ABS MAX ' + formatTick(absV), px + pw - 5, Math.max(py + 12, aY - 3));
    }

    // Area under curve + Primary Transfer Curve
    if (pts.length >= 2) {
      const areaG = ctx.createLinearGradient(0, py, 0, py + ph);
      areaG.addColorStop(0, dark ? 'rgba(56,189,248,0.22)' : 'rgba(29,78,216,0.12)');
      areaG.addColorStop(1, 'rgba(56,189,248,0)');

      ctx.beginPath();
      let started = false;
      let firstX = px, lastX = px + pw;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) continue;
        const cxPt = mapX(Number(pt.x));
        const cyPt = mapY(Number(pt.y));
        if (!started) {
          ctx.moveTo(cxPt, py + ph);
          ctx.lineTo(cxPt, cyPt);
          firstX = cxPt;
          started = true;
        } else {
          ctx.lineTo(cxPt, cyPt);
        }
        lastX = cxPt;
      }
      if (started) {
        ctx.lineTo(lastX, py + ph);
        ctx.lineTo(firstX, py + ph);
        ctx.closePath();
        ctx.fillStyle = areaG;
        ctx.fill();
      }

      ctx.beginPath();
      started = false;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) continue;
        const cxPt = mapX(Number(pt.x));
        const cyPt = mapY(Number(pt.y));
        if (!started) { ctx.moveTo(cxPt, cyPt); started = true; }
        else ctx.lineTo(cxPt, cyPt);
      }
      ctx.strokeStyle = pal.cobalt;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Dashed Crosshair + Glowing Operating Point Dot (opX, opY)
    const opX = safeNum(gm.opX, (xMin + xMax) * 0.5);
    const opY = safeNum(gm.opY, (yMin + yMax) * 0.5);
    const ox = clamp(mapX(opX), px + 2, px + pw - 2);
    const oy = clamp(mapY(opY), py + 2, py + ph - 2);
    const dotCol = evalRes.danger ? pal.coral : (evalRes.warn ? pal.amber : pal.teal);

    ctx.strokeStyle = dotCol;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(ox, py + ph); ctx.lineTo(ox, oy);
    ctx.moveTo(px, oy); ctx.lineTo(ox, oy);
    ctx.stroke();
    ctx.setLineDash([]);

    const haloR = 10 + Math.sin(time * 5) * 2;
    ctx.fillStyle = dotCol;
    ctx.globalAlpha = 0.24;
    ctx.beginPath(); ctx.arc(ox, oy, haloR, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = dotCol;
    ctx.beginPath(); ctx.arc(ox, oy, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark ? '#181818' : '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Smart auto-positioned operating point coordinate tag
    const tagTxt = '(' + formatTick(opX) + ', ' + formatTick(opY) + ')';
    const alignRight = ox > px + pw * 0.58;
    const tagY = oy < py + 32 ? oy + 10 : oy - 26;
    drawPill(ctx, ox + (alignRight ? -8 : 8), tagY, tagTxt, dark ? '#18181B' : '#FFFFFF', dotCol, dotCol, '700 8.5px ' + FONT_MONO, alignRight ? 'right' : 'left');

    ctx.restore(); // end clip

    // Crisp plot box frame
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, py, pw, ph);

    // Axis Titles
    ctx.fillStyle = pal.muted;
    ctx.font = '700 9px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, gm.xLabel || 'Input Stimulus', pw), px + pw * 0.5, py + ph + 22);

    ctx.save();
    ctx.translate(gx + 14, py + ph * 0.5);
    ctx.rotate(-Math.PI * 0.5);
    ctx.fillStyle = pal.muted;
    ctx.font = '700 9px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateText(ctx, gm.yLabel || 'Output', ph), 0, 0);
    ctx.restore();

    // Bottom Live Readout Strip
    drawGraphFooterStrip(ctx, gx, gy, gw, gh, evalRes, pal, dark);
    ctx.restore();
  }

  /* --- 10B. Digital Logic Analyzer ('timing') --- */
  function drawTimingGraph(ctx, gx, gy, gw, gh, gm, evalRes, time, pal, dark) {
    const px = gx + 14, py = gy + 48, pw = gw - 28, ph = 278;
    const rawSigs = Array.isArray(gm.timingSignals) && gm.timingSignals.length > 0
      ? gm.timingSignals
      : [
          { name: 'CLK', color: pal.cobalt, levelLabel: '5V', points: [[0, 0], [0.25, 1], [0.5, 0], [0.75, 1], [1, 0]] },
          { name: 'DATA', color: pal.teal, levelLabel: '5V', points: [[0, 1], [0.3, 0], [0.7, 1], [1, 1]] }
        ];

    const chCount = Math.min(rawSigs.length, 4);
    const laneH = (ph - 22) / chCount;
    const labelW = 62;
    const waveX = px + labelW;
    const waveW = pw - labelW;

    ctx.save();
    // Scope box
    roundRect(ctx, px, py, pw, ph - 20, 8);
    ctx.fillStyle = pal.scopeBg;
    ctx.fill();
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Vertical time divisions inside waveform area
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let c = 0; c <= 8; c++) {
      const vx = waveX + (c / 8) * waveW;
      ctx.beginPath(); ctx.moveTo(vx, py); ctx.lineTo(vx, py + ph - 20); ctx.stroke();
    }

    // Channel divider lines + traces
    for (let i = 0; i < chCount; i++) {
      const sig = rawSigs[i] || {};
      const ly = py + i * laneH;
      const col = resolveWireColor(sig.color, i === 0 ? pal.cobalt : (i === 1 ? pal.teal : pal.amber));

      if (i > 0) {
        ctx.strokeStyle = pal.gridStrong;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px, ly); ctx.lineTo(px + pw, ly); ctx.stroke();
      }

      // Left channel badge cell
      ctx.fillStyle = dark ? '#232327' : '#F8FAFC';
      ctx.fillRect(px + 1, ly + 1, labelW - 2, laneH - 2);
      ctx.fillStyle = col;
      ctx.fillRect(px + 1, ly + 1, 3.5, laneH - 2);

      ctx.fillStyle = col;
      ctx.font = '800 9.5px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(truncateText(ctx, sig.name || ('CH' + (i + 1)), labelW - 10), px + 8, ly + laneH * 0.42);
      ctx.fillStyle = pal.subtle;
      ctx.font = '600 7.5px ' + FONT_MONO;
      ctx.fillText(truncateText(ctx, sig.levelLabel || '0/5V', labelW - 10), px + 8, ly + laneH * 0.68);

      const yHi = ly + laneH * 0.24;
      const yLo = ly + laneH * 0.78;

      // Dashed 1 / 0 rails
      ctx.strokeStyle = pal.grid;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(waveX, yHi); ctx.lineTo(waveX + waveW, yHi);
      ctx.moveTo(waveX, yLo); ctx.lineTo(waveX + waveW, yLo);
      ctx.stroke();
      ctx.setLineDash([]);

      // Normalize points [[tNorm, lvl], ...] or [{t, v}]
      const rawPts = Array.isArray(sig.points) ? sig.points : [];
      const normPts = [];
      for (let k = 0; k < rawPts.length; k++) {
        const pt = rawPts[k];
        if (Array.isArray(pt) && pt.length >= 2) {
          normPts.push([clamp(safeNum(pt[0], 0), 0, 1), safeNum(pt[1], 0) > 0.5 ? 1 : 0]);
        } else if (pt && typeof pt === 'object') {
          const tx = pt.t !== undefined ? pt.t : pt.x;
          const lv = pt.v !== undefined ? pt.v : (pt.level !== undefined ? pt.level : pt.y);
          normPts.push([clamp(safeNum(tx, 0), 0, 1), safeNum(lv, 0) > 0.5 ? 1 : 0]);
        }
      }
      if (normPts.length === 0) {
        normPts.push([0, 0], [1, 0]);
      }

      // Draw crisp logic step trace + subtle HIGH pulse fill
      ctx.save();
      ctx.beginPath();
      ctx.rect(waveX, ly + 1, waveW, laneH - 2);
      ctx.clip();

      // Fill under HIGH segments
      ctx.fillStyle = col;
      ctx.globalAlpha = dark ? 0.16 : 0.11;
      for (let k = 0; k < normPts.length - 1; k++) {
        const t0 = normPts[k][0], l0 = normPts[k][1];
        const t1 = normPts[k + 1][0];
        if (l0 === 1 && t1 > t0) {
          ctx.fillRect(waveX + t0 * waveW, yHi, (t1 - t0) * waveW, yLo - yHi);
        }
      }
      ctx.globalAlpha = 1;

      // Step polyline
      ctx.beginPath();
      let prevLvl = normPts[0][1];
      ctx.moveTo(waveX + normPts[0][0] * waveW, prevLvl ? yHi : yLo);
      for (let k = 1; k < normPts.length; k++) {
        const xk = waveX + normPts[k][0] * waveW;
        const lv = normPts[k][1];
        // Crisp step transition
        ctx.lineTo(xk, prevLvl ? yHi : yLo);
        if (lv !== prevLvl) {
          ctx.lineTo(xk, lv ? yHi : yLo);
        }
        prevLvl = lv;
      }
      ctx.lineTo(waveX + waveW, prevLvl ? yHi : yLo);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Subtle animated logic analyzer trigger scan beam
      const scanU = (time * 0.28) % 1;
      const scanX = waveX + scanU * waveW;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(scanX, ly + 2); ctx.lineTo(scanX, ly + laneH - 2);
      ctx.stroke();

      ctx.restore();
    }

    // Time window axis footer
    ctx.font = '600 8.5px ' + FONT_MONO;
    ctx.fillStyle = pal.subtle;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, gm.xLabel || 'Time (Logic Capture)', pw * 0.55), px + 2, py + ph - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.cobalt;
    ctx.fillText(truncateText(ctx, gm.timeWindowLabel || 'Live Window', pw * 0.45), px + pw - 2, py + ph - 14);

    // Timing annotation pill + footer readout
    const ann = gm.annotation || evalRes.secondaryReadout || evalRes.primaryReadout || 'Live digital waveform';
    const footY = gy + gh - 74;
    roundRect(ctx, gx + 12, footY, gw - 24, 24, 6);
    ctx.fillStyle = pal.tealSoft;
    ctx.fill();
    ctx.strokeStyle = pal.teal;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.teal;
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateText(ctx, ann, gw - 38), gx + gw * 0.5, footY + 12.5);

    drawGraphFooterStrip(ctx, gx, gy, gw, gh, evalRes, pal, dark);
    ctx.restore();
  }

  /* --- 10C. Dual-Axis Motor Datasheet Curve ('motor_curve') --- */
  function drawMotorCurveGraph(ctx, gx, gy, gw, gh, gm, evalRes, time, pal, dark) {
    const px = gx + 52, py = gy + 66, pw = gw - 100, ph = 250;
    const pts1 = Array.isArray(gm.curvePts) ? gm.curvePts : [];
    const pts2 = Array.isArray(gm.curve2Pts) ? gm.curve2Pts : [];
    const hasC2 = pts2.length >= 2;
    const anim = (evalRes && evalRes.animState) ? evalRes.animState : {};
    const stalled = !!anim.stalled || !!evalRes.danger;

    let xMin = safeNum(gm.xMin, 0);
    let xMax = safeNum(gm.xMax, 100);
    let yMin = safeNum(gm.yMin, 0);
    let yMax = safeNum(gm.yMax, 100);
    if (Math.abs(xMax - xMin) < 1e-9) xMax = xMin + 1;
    if (Math.abs(yMax - yMin) < 1e-9) yMax = yMin + 1;

    // Secondary Y-axis range
    let y2Max = safeNum(gm.curve2YMax, NaN);
    if (!Number.isFinite(y2Max) && hasC2) {
      let mx = 1;
      for (let i = 0; i < pts2.length; i++) {
        const v = safeNum(pts2[i] && pts2[i].y, 0);
        if (v > mx) mx = v;
      }
      y2Max = mx * 1.1;
    }
    if (!Number.isFinite(y2Max) || y2Max <= 1e-9) y2Max = 100;

    const mapX = (v) => mapRange(v, xMin, xMax, px, px + pw);
    const mapY1 = (v) => mapRange(v, yMin, yMax, py + ph, py);
    const mapY2 = (v) => mapRange(v, 0, y2Max, py + ph, py);

    ctx.save();

    // Top mini legend above plot
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.cobalt;
    ctx.fillRect(px, py - 15, 12, 3);
    ctx.fillText(truncateText(ctx, gm.curve1Label || gm.yLabel || 'Primary', pw * 0.52), px + 16, py - 13.5);

    if (hasC2) {
      ctx.fillStyle = pal.amber;
      ctx.fillRect(px + pw - 110, py - 15, 12, 3);
      ctx.fillText(truncateText(ctx, gm.curve2Label || 'Current / Eff', 96), px + pw - 94, py - 13.5);
    }

    // Plot area background
    ctx.fillStyle = pal.scopeBg;
    ctx.fillRect(px, py, pw, ph);

    // Grid + Left Y-axis (blue/cyan) + Right Y-axis (amber) + X-axis ticks
    const ticks = 4;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= ticks; i++) {
      const u = i / ticks;
      const vx = px + u * pw;
      const vy = py + (1 - u) * ph;
      ctx.beginPath(); ctx.moveTo(vx, py); ctx.lineTo(vx, py + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, vy); ctx.lineTo(px + pw, vy); ctx.stroke();

      ctx.font = '600 8.5px ' + FONT_MONO;
      ctx.fillStyle = pal.subtle;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatTick(lerp(xMin, xMax, u)), vx, py + ph + 5);

      ctx.fillStyle = pal.cobalt;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatTick(lerp(yMin, yMax, u)), px - 6, vy);

      if (hasC2) {
        ctx.fillStyle = pal.amber;
        ctx.textAlign = 'left';
        ctx.fillText(formatTick(lerp(0, y2Max, u)), px + pw + 6, vy);
      }
    }

    // Clip to interior
    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Curve 2 (Current / Efficiency) in Amber/Coral
    if (hasC2) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < pts2.length; i++) {
        const pt = pts2[i];
        if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) continue;
        const cxPt = mapX(Number(pt.x));
        const cyPt = mapY2(Number(pt.y));
        if (!started) { ctx.moveTo(cxPt, cyPt); started = true; }
        else ctx.lineTo(cxPt, cyPt);
      }
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.1;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Curve 1 (Primary Torque / Speed / Thrust) in Cobalt/Cyan
    if (pts1.length >= 2) {
      const areaG = ctx.createLinearGradient(0, py, 0, py + ph);
      areaG.addColorStop(0, dark ? 'rgba(56,189,248,0.20)' : 'rgba(29,78,216,0.11)');
      areaG.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.beginPath();
      let started = false;
      let firstX = px, lastX = px + pw;
      for (let i = 0; i < pts1.length; i++) {
        const pt = pts1[i];
        if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) continue;
        const cxPt = mapX(Number(pt.x));
        const cyPt = mapY1(Number(pt.y));
        if (!started) {
          ctx.moveTo(cxPt, py + ph);
          ctx.lineTo(cxPt, cyPt);
          firstX = cxPt;
          started = true;
        } else {
          ctx.lineTo(cxPt, cyPt);
        }
        lastX = cxPt;
      }
      if (started) {
        ctx.lineTo(lastX, py + ph);
        ctx.lineTo(firstX, py + ph);
        ctx.closePath();
        ctx.fillStyle = areaG;
        ctx.fill();
      }

      ctx.beginPath();
      started = false;
      for (let i = 0; i < pts1.length; i++) {
        const pt = pts1[i];
        if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) continue;
        const cxPt = mapX(Number(pt.x));
        const cyPt = mapY1(Number(pt.y));
        if (!started) { ctx.moveTo(cxPt, cyPt); started = true; }
        else ctx.lineTo(cxPt, cyPt);
      }
      ctx.strokeStyle = pal.cobalt;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Operating Point (opX, opY) + Crosshairs + Interpolated C2 Dot
    const opX = safeNum(gm.opX, (xMin + xMax) * 0.5);
    const opY = safeNum(gm.opY, (yMin + yMax) * 0.5);
    const ox = clamp(mapX(opX), px + 2, px + pw - 2);
    const oy = clamp(mapY1(opY), py + 2, py + ph - 2);
    const dotCol = stalled ? pal.coral : (evalRes.warn ? pal.amber : pal.teal);

    ctx.strokeStyle = dotCol;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(ox, py); ctx.lineTo(ox, py + ph);
    ctx.moveTo(px, oy); ctx.lineTo(ox, oy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Interpolated secondary curve marker at opX
    if (hasC2) {
      let y2Val = null;
      for (let i = 0; i < pts2.length - 1; i++) {
        const a = pts2[i], b = pts2[i + 1];
        if (!a || !b) continue;
        const ax = safeNum(a.x, NaN), bx = safeNum(b.x, NaN);
        if ((opX >= ax && opX <= bx) || (opX >= bx && opX <= ax)) {
          const frac = Math.abs(bx - ax) > 1e-9 ? (opX - ax) / (bx - ax) : 0;
          y2Val = lerp(safeNum(a.y, 0), safeNum(b.y, 0), clamp(frac, 0, 1));
          break;
        }
      }
      if (y2Val !== null) {
        const oy2 = clamp(mapY2(y2Val), py + 2, py + ph - 2);
        ctx.fillStyle = pal.amber;
        ctx.beginPath(); ctx.arc(ox, oy2, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = dark ? '#181818' : '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Glowing primary operating point dot (pulsing coral when stalled!)
    const haloR = (stalled ? 13 : 10) + Math.sin(time * (stalled ? 9 : 5)) * 2.5;
    ctx.fillStyle = dotCol;
    ctx.globalAlpha = stalled ? 0.34 : 0.24;
    ctx.beginPath(); ctx.arc(ox, oy, haloR, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = dotCol;
    ctx.beginPath(); ctx.arc(ox, oy, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark ? '#181818' : '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const tagTxt = stalled ? 'STALLED!' : ('(' + formatTick(opX) + ', ' + formatTick(opY) + ')');
    const alignRight = ox > px + pw * 0.56;
    const tagY = oy < py + 32 ? oy + 10 : oy - 26;
    drawPill(ctx, ox + (alignRight ? -8 : 8), tagY, tagTxt, dark ? '#18181B' : '#FFFFFF', dotCol, dotCol, '700 8.5px ' + FONT_MONO, alignRight ? 'right' : 'left');

    ctx.restore(); // end clip

    // Frame & Axis Labels
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, py, pw, ph);

    ctx.fillStyle = pal.muted;
    ctx.font = '700 9px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, gm.xLabel || 'Load / Speed', pw + 24), px + pw * 0.5, py + ph + 21);

    ctx.save();
    ctx.translate(gx + 13, py + ph * 0.5);
    ctx.rotate(-Math.PI * 0.5);
    ctx.fillStyle = pal.cobalt;
    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateText(ctx, gm.yLabel || gm.curve1Label || 'Primary', ph), 0, 0);
    ctx.restore();

    if (hasC2) {
      ctx.save();
      ctx.translate(gx + gw - 12, py + ph * 0.5);
      ctx.rotate(Math.PI * 0.5);
      ctx.fillStyle = pal.amber;
      ctx.font = '700 8.5px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(truncateText(ctx, gm.curve2Label || 'Secondary', ph), 0, 0);
      ctx.restore();
    }

    drawGraphFooterStrip(ctx, gx, gy, gw, gh, evalRes, pal, dark);
    ctx.restore();
  }

  function drawGraphFooterStrip(ctx, gx, gy, gw, gh, evalRes, pal, dark) {
    const fy = gy + gh - 42;
    const fx = gx + 12;
    const fw = gw - 24;
    const fh = 30;
    const isDanger = !!evalRes.danger || !!(evalRes.animState && evalRes.animState.stalled);
    const isWarn = !isDanger && !!evalRes.warn;

    roundRect(ctx, fx, fy, fw, fh, 7);
    ctx.fillStyle = isDanger ? pal.coralSoft : (isWarn ? pal.amberSoft : pal.pillBg);
    ctx.fill();
    ctx.strokeStyle = isDanger ? pal.coral : (isWarn ? pal.amber : pal.border);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const pTxt = String(evalRes.primaryReadout || 'Operating Point Active');
    const sTxt = evalRes.secondaryReadout ? String(evalRes.secondaryReadout) : '';

    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.fillStyle = isDanger ? pal.coral : (isWarn ? pal.amber : pal.ink);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateText(ctx, pTxt, sTxt ? fw * 0.52 : fw - 18), fx + 10, fy + fh * 0.5 + 0.5);

    if (sTxt) {
      ctx.font = '600 9px ' + FONT_MONO;
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'right';
      ctx.fillText(truncateText(ctx, sTxt, fw * 0.44), fx + fw - 10, fy + fh * 0.5 + 0.5);
    }
  }

  /* --------------------------------------------------------------------------
   * 11. Public Export
   * -------------------------------------------------------------------------- */
  window.SensorsCanvas = {
    drawCircuitAndGraph: drawCircuitAndGraph,
    drawPrimerSignal: drawPrimerSignal
  };
})();
