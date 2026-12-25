/* ============================================================================
 * kapushenoy.com — Shared Studio Kit (Zero-Dependency Static Utility Engine)
 * Provides across all pages (100% client-side, offline-ready, CSP-safe):
 *   1. Hidden-Iframe A4 Printable / Save-as-PDF Lab Reports & Academic Dossier
 *   2. Animated Lab Completion Receipt & 3D Peel-On Engineering Mastery Stickers
 *   3. Offline ISO-18004 Scannable QR SVG Generator + Classroom Projector Modal
 *   4. Tactile Pull-Cord "Idea Bulb" Day/Night Switch + Mobile Micro-Haptics
 *   5. Global Quick-Search Command Palette (Cmd/Ctrl + K) across 100+ items
 *   6. Keyboard-Accessible Click-to-Enlarge Image & Canvas Lightbox
 *   7. Unified "My Lab Passport" Client-Side Progress Drawer (localStorage)
 * ============================================================================ */

window.KSKit = (function () {
  'use strict';

  const PASSPORT_KEY = 'ks_passport_v1';
  const MATH_PROG_KEY = 'ks_math_progress_v4';
  const SENSORS_PROG_KEY = 'ks_sensors_progress_v1';
  const REDUCE_MOTION = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function siteRootPrefix() {
    const p = window.location.pathname || '/';
    // Root pages (/ or /index.html or /404.html) -> './', one-level subdirs (/math/, /fem/, ...) -> '../'
    const clean = p.replace(/\/index\.html$/i, '/');
    const segs = clean.split('/').filter(Boolean);
    if (segs.length === 0) return './';
    if (segs.length === 1 && /\.[a-z0-9]+$/i.test(segs[0])) return './';
    return '../'.repeat(segs.length - (/\.[a-z0-9]+$/i.test(segs[segs.length - 1]) ? 1 : 0));
  }

  function toSiteHref(rootPath) {
    const clean = String(rootPath || '/').replace(/^\/+/, '');
    return siteRootPrefix() + clean;
  }

  /* ---------- Toast & Mobile Micro-Haptics ---------- */
  let toastEl = null;
  let toastTimer = null;

  function showToast(msg, ms = 3000) {
    if (!toastEl) {
      toastEl = document.querySelector('.ks-pwa-toast');
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'ks-pwa-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        document.body.appendChild(toastEl);
      }
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function triggerHaptic(kind) {
    try {
      if (REDUCE_MOTION()) return;
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      if (kind === 'stamp') navigator.vibrate([16, 26, 46]);
      else if (kind === 'milestone') navigator.vibrate([14, 32, 22]);
      else navigator.vibrate(12);
    } catch (_) {}
  }

  function copyText(text, successMsg) {
    const val = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(
        () => {
          triggerHaptic('tap');
          showToast(successMsg || 'Copied to clipboard.');
        },
        () => {
          window.prompt('Copy text:', val);
        }
      );
    } else {
      window.prompt('Copy text:', val);
    }
  }

  /* ==========================================================================
   * PURE-JS ISO/IEC 18004 QR CODE GENERATOR (Versions 1..8, EC Level M, Byte Mode)
   * Generates real, camera-scannable crisp SVG QR codes 100% offline!
   * ========================================================================== */
  const QRGen = (function () {
    // GF(256) with primitive polynomial 0x11D
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    function gfMul(a, b) {
      return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
    }

    function rsGenPoly(deg) {
      let poly = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(poly.length + 1).fill(0);
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], EXP[i]);
        }
        poly = next;
      }
      return poly;
    }

    function rsEncode(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const out = new Uint8Array(data.length + ecLen);
      out.set(data);
      for (let i = 0; i < data.length; i++) {
        const coef = out[i];
        if (coef !== 0) {
          for (let j = 1; j < gen.length; j++) {
            out[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return out.slice(data.length);
    }

    // Version specs for EC Level M: [totalDataBytes, ecBytesPerBlock, blocksGroup1, dataPerBlockG1, blocksGroup2, dataPerBlockG2, alignCoords]
    const VER_M = {
      1: [16, 10, 1, 16, 0, 0, []],
      2: [28, 16, 1, 28, 0, 0, [6, 18]],
      3: [44, 26, 1, 44, 0, 0, [6, 22]],
      4: [64, 18, 2, 32, 0, 0, [6, 26]],
      5: [86, 24, 2, 43, 0, 0, [6, 30]],
      6: [108, 16, 4, 27, 0, 0, [6, 34]],
      7: [124, 18, 4, 31, 0, 0, [6, 22, 38]],
      8: [154, 22, 2, 38, 2, 39, [6, 24, 42]]
    };

    function encodeBytes(text) {
      if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(text));
      const arr = [];
      for (let i = 0; i < text.length; i++) arr.push(text.charCodeAt(i) & 0xff);
      return arr;
    }

    function buildMatrix(text) {
      const bytes = encodeBytes(String(text || 'https://kapushenoy.com'));
      let ver = 1;
      while (ver <= 8) {
        const cap = VER_M[ver][0];
        // 4 bits mode (0100) + 8 bits len + 8*N + 4 bits terminator -> bytes needed = ceil((12 + 8*N)/8) <= cap
        if (bytes.length + 2 <= cap) break;
        ver++;
      }
      if (ver > 8) {
        ver = 8;
        bytes.length = VER_M[8][0] - 2;
      }

      const [totalData, ecPerBlk, b1, d1, b2, d2, aligns] = VER_M[ver];
      const bits = [];
      const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, 8);
      for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
      const maxBits = totalData * 8;
      for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const codewords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        codewords.push(b);
      }
      const pads = [0xec, 0x11];
      let pi = 0;
      while (codewords.length < totalData) {
        codewords.push(pads[pi & 1]);
        pi++;
      }

      // Split into RS blocks and interleave
      const dataBlocks = [];
      const ecBlocks = [];
      let off = 0;
      for (let i = 0; i < b1; i++) {
        const blk = codewords.slice(off, off + d1);
        off += d1;
        dataBlocks.push(blk);
        ecBlocks.push(rsEncode(blk, ecPerBlk));
      }
      for (let i = 0; i < b2; i++) {
        const blk = codewords.slice(off, off + d2);
        off += d2;
        dataBlocks.push(blk);
        ecBlocks.push(rsEncode(blk, ecPerBlk));
      }

      const finalBytes = [];
      const maxD = Math.max(d1, d2);
      for (let i = 0; i < maxD; i++) {
        for (let b = 0; b < dataBlocks.length; b++) {
          if (i < dataBlocks[b].length) finalBytes.push(dataBlocks[b][i]);
        }
      }
      for (let i = 0; i < ecPerBlk; i++) {
        for (let b = 0; b < ecBlocks.length; b++) {
          finalBytes.push(ecBlocks[b][i]);
        }
      }

      const size = ver * 4 + 17;
      const mat = Array.from({ length: size }, () => new Int8Array(size)); // 0=empty, 1=dark, -1=light
      const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

      const setMod = (r, c, dark, fn) => {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        mat[r][c] = dark ? 1 : -1;
        if (fn) isFunc[r][c] = 1;
      };

      const drawFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const r = r0 + dr, c = c0 + dc;
            if (r < 0 || c < 0 || r >= size || c >= size) continue;
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const dark = inOuter && (
              dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
              (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
            );
            setMod(r, c, dark, true);
          }
        }
      };

      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      // Alignment patterns
      for (let i = 0; i < aligns.length; i++) {
        for (let j = 0; j < aligns.length; j++) {
          const ar = aligns[i], ac = aligns[j];
          if (isFunc[ar][ac]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setMod(ar + dr, ac + dc, dark, true);
            }
          }
        }
      }

      // Timing patterns
      for (let i = 8; i < size - 8; i++) {
        if (!isFunc[6][i]) setMod(6, i, i % 2 === 0, true);
        if (!isFunc[i][6]) setMod(i, 6, i % 2 === 0, true);
      }

      // Dark module + reserve format info areas
      setMod(size - 8, 8, true, true);
      for (let i = 0; i < 9; i++) {
        if (!isFunc[8][i]) isFunc[8][i] = 1;
        if (!isFunc[i][8]) isFunc[i][8] = 1;
      }
      for (let i = 0; i < 8; i++) {
        if (!isFunc[8][size - 1 - i]) isFunc[8][size - 1 - i] = 1;
        if (!isFunc[size - 1 - i][8]) isFunc[size - 1 - i][8] = 1;
      }

      // Version info for ver >= 7 (18 bits BCH)
      if (ver >= 7) {
        let rem = ver;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
        const vBits = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) {
          const dark = Boolean((vBits >> i) & 1);
          const a = size - 11 + (i % 3);
          const b = Math.floor(i / 3);
          setMod(a, b, dark, true);
          setMod(b, a, dark, true);
        }
      }

      // Place data bits in zig-zag columns
      const allBits = [];
      for (let i = 0; i < finalBytes.length; i++) {
        for (let b = 7; b >= 0; b--) allBits.push((finalBytes[i] >> b) & 1);
      }
      let bi = 0;
      let up = true;
      for (let col = size - 1; col >= 1; col -= 2) {
        if (col === 6) col = 5;
        for (let step = 0; step < size; step++) {
          const r = up ? size - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (!isFunc[r][c]) {
              const bit = bi < allBits.length ? allBits[bi++] : 0;
              mat[r][c] = bit ? 1 : -1;
            }
          }
        }
        up = !up;
      }

      // Evaluate masks 0..7 and pick lowest penalty
      const maskFns = [
        (r, c) => (r + c) % 2 === 0,
        (r) => r % 2 === 0,
        (_, c) => c % 3 === 0,
        (r, c) => (r + c) % 3 === 0,
        (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
        (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
        (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
        (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
      ];

      function writeFormat(grid, maskIdx) {
        // EC Level M = 00
        const data = (0b00 << 3) | maskIdx;
        let rem = data;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
        const fBits = ((data << 10) | rem) ^ 0x5412;
        const bit = (i) => ((fBits >> i) & 1) ? 1 : -1;
        for (let i = 0; i <= 5; i++) grid[8][i] = bit(14 - i);
        grid[8][7] = bit(8);
        grid[8][8] = bit(7);
        grid[7][8] = bit(6);
        for (let i = 9; i < 15; i++) grid[14 - i][8] = bit(14 - i);
        for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = bit(i);
        for (let i = 0; i < 7; i++) grid[size - 7 + i][8] = bit(14 - i);
      }

      function scoreGrid(grid) {
        let pen = 0;
        for (let r = 0; r < size; r++) {
          let runR = 1, runC = 1;
          for (let c = 1; c < size; c++) {
            if (grid[r][c] === grid[r][c - 1]) { runR++; if (runR === 5) pen += 3; else if (runR > 5) pen += 1; }
            else runR = 1;
            if (grid[c][r] === grid[c - 1][r]) { runC++; if (runC === 5) pen += 3; else if (runC > 5) pen += 1; }
            else runC = 1;
          }
        }
        for (let r = 0; r < size - 1; r++) {
          for (let c = 0; c < size - 1; c++) {
            const v = grid[r][c];
            if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) pen += 3;
          }
        }
        return pen;
      }

      let bestGrid = null;
      let bestScore = Infinity;
      for (let m = 0; m < 8; m++) {
        const g = mat.map((row) => new Int8Array(row));
        const fn = maskFns[m];
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!isFunc[r][c] && fn(r, c)) g[r][c] = -g[r][c];
          }
        }
        writeFormat(g, m);
        const sc = scoreGrid(g);
        if (sc < bestScore) { bestScore = sc; bestGrid = g; }
      }
      return { size, grid: bestGrid };
    }

    function toSvg(text, opts) {
      const o = opts || {};
      const px = o.size || 220;
      const fg = o.fg || '#0A0A0A';
      const bg = o.bg || '#FFFFFF';
      const { size, grid } = buildMatrix(text);
      const qz = 4;
      const dim = size + qz * 2;
      let d = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c] === 1) {
            d += `M${c + qz},${r + qz}h1v1h-1z`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="Scannable QR code for ${esc(text)}"><rect width="${dim}" height="${dim}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
    }

    return { buildMatrix, toSvg };
  })();

  /* ==========================================================================
   * #8 UNIFIED "MY LAB PASSPORT" CLIENT-SIDE PROGRESS TRACKER (localStorage)
   * ========================================================================== */
  function readPassport() {
    const base = {
      visitedPages: [],
      mathExplored: [],
      mathMissions: [],
      mathPuzzles: [],
      femSolves: 0,
      femConverged: false,
      arduinoRuns: 0,
      arduinoLabs: [],
      sensorsExplored: [],
      sensorsQuizzes: [],
      learnLabs: [],
      receiptsPrinted: 0,
      lastLab: null
    };
    try {
      const raw = JSON.parse(localStorage.getItem(PASSPORT_KEY) || '{}');
      Object.assign(base, raw);
    } catch (_) {}
    // Merge Living Math v4 progress automatically!
    try {
      const mp = JSON.parse(localStorage.getItem(MATH_PROG_KEY) || '{}');
      if (Array.isArray(mp.explored)) base.mathExplored = Array.from(new Set([...base.mathExplored, ...mp.explored]));
      if (Array.isArray(mp.missions)) base.mathMissions = Array.from(new Set([...base.mathMissions, ...mp.missions]));
      if (Array.isArray(mp.puzzles)) base.mathPuzzles = Array.from(new Set([...base.mathPuzzles, ...mp.puzzles]));
    } catch (_) {}
    // Merge Sensors, Motors & Datasheet Lab progress automatically!
    try {
      const sp = JSON.parse(localStorage.getItem(SENSORS_PROG_KEY) || '{}');
      if (Array.isArray(sp.explored)) base.sensorsExplored = Array.from(new Set([...base.sensorsExplored, ...sp.explored]));
      if (Array.isArray(sp.quizzes)) base.sensorsQuizzes = Array.from(new Set([...base.sensorsQuizzes, ...sp.quizzes]));
    } catch (_) {}
    return base;
  }

  function savePassport(p) {
    try { localStorage.setItem(PASSPORT_KEY, JSON.stringify(p)); } catch (_) {}
  }

  function recordActivity(kind, label) {
    const p = readPassport();
    const clean = String(label || '').trim();
    if (kind === 'page' && clean && !p.visitedPages.includes(clean)) p.visitedPages.push(clean);
    if (kind === 'fem_solve') p.femSolves = (p.femSolves || 0) + 1;
    if (kind === 'fem_converge') p.femConverged = true;
    if (kind === 'arduino_run') {
      p.arduinoRuns = (p.arduinoRuns || 0) + 1;
      if (clean && !p.arduinoLabs.includes(clean)) p.arduinoLabs.push(clean);
    }
    if (kind === 'sensor_lab' && clean && !p.sensorsExplored.includes(clean)) p.sensorsExplored.push(clean);
    if (kind === 'sensor_quiz' && clean && !p.sensorsQuizzes.includes(clean)) p.sensorsQuizzes.push(clean);
    if (kind === 'learn_lab' && clean && !p.learnLabs.includes(clean)) p.learnLabs.push(clean);
    if (kind === 'receipt') p.receiptsPrinted = (p.receiptsPrinted || 0) + 1;
    if (clean && kind !== 'page') {
      p.lastLab = { kind, label: clean, at: new Date().toISOString() };
    }
    savePassport(p);
    return p;
  }

  function getMasteryStickers(p) {
    const data = p || readPassport();
    const mathUnlocked = data.mathMissions.length >= 1 || data.mathPuzzles.length >= 1 || data.mathExplored.length >= 3;
    const femUnlocked = data.femSolves >= 1 || data.femConverged || data.visitedPages.includes('/fem/');
    const arduinoUnlocked = data.arduinoRuns >= 1 || data.arduinoLabs.length >= 1 || data.visitedPages.includes('/arduino/');
    const sensorsUnlocked = data.sensorsQuizzes.length >= 1 || data.sensorsExplored.length >= 2 || data.visitedPages.includes('/sensors/');
    const labsUnlocked = data.learnLabs.length >= 1 || data.visitedPages.includes('/learn/');
    const studiosVisited = ['/math/', '/fem/', '/arduino/', '/sensors/', '/learn/'].filter((s) => data.visitedPages.includes(s)).length;
    const systemsUnlocked = studiosVisited >= 3 || (mathUnlocked && femUnlocked && (arduinoUnlocked || sensorsUnlocked));
    return [
      { id: 'math',    title: 'Math Explorer',     sub: `${data.mathExplored.length}/24 explored · ${data.mathMissions.length} missions`, tone: 'cobalt',  unlocked: mathUnlocked },
      { id: 'fem',     title: 'FEM Converger',     sub: data.femConverged ? 'Convergence verified' : (data.femSolves ? `${data.femSolves} FEA solves` : 'Run 2D/3D FEA'), tone: 'teal',    unlocked: femUnlocked },
      { id: 'arduino', title: 'Circuit Builder',   sub: data.arduinoRuns ? `${data.arduinoRuns} live simulations` : 'Run an Arduino circuit', tone: 'amber',   unlocked: arduinoUnlocked },
      { id: 'sensors', title: 'Datasheet Decoder', sub: `${data.sensorsExplored.length}/26 parts · ${data.sensorsQuizzes.length} quizzes`, tone: 'teal',    unlocked: sensorsUnlocked },
      { id: 'learn',   title: 'Lab Investigator',  sub: data.learnLabs.length ? `${data.learnLabs.length} core labs explored` : 'Explore 96 Labs', tone: 'violet',  unlocked: labsUnlocked },
      { id: 'systems', title: 'Systems Thinker',   sub: `${studiosVisited}/5 core studios explored`, tone: 'emerald', unlocked: systemsUnlocked }
    ];
  }

  /* ==========================================================================
   * #1 ZERO-POPUP HIDDEN-IFRAME A4 PRINTABLE / SAVE-AS-PDF REPORTS
   * ========================================================================== */
  function triggerHiddenIframePrint(htmlString, docTitle) {
    const old = document.getElementById('ks-print-frame');
    if (old) old.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'ks-print-frame';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win.document;
    doc.open();
    doc.write(htmlString);
    doc.close();

    const prevTitle = document.title;
    const doPrint = () => {
      try {
        if (docTitle) document.title = docTitle;
        win.focus();
        win.print();
      } finally {
        setTimeout(() => { document.title = prevTitle; }, 650);
      }
    };

    const imgs = Array.from(doc.images || []);
    if (!imgs.length) { setTimeout(doPrint, 120); return; }
    let settled = 0;
    let fired = false;
    const finish = () => {
      if (fired) return;
      fired = true;
      setTimeout(doPrint, 100);
    };
    const onDone = () => { settled += 1; if (settled >= imgs.length) finish(); };
    imgs.forEach((img) => {
      if (img.complete) onDone();
      else {
        img.addEventListener('load', onDone, { once: true });
        img.addEventListener('error', onDone, { once: true });
      }
    });
    setTimeout(finish, 2200);
  }

  function buildA4ReportHtml(opts) {
    const o = opts || {};
    const nowStr = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    const pageUrl = o.url || window.location.href;
    const qrSvg = QRGen.toSvg(pageUrl, { size: 78, fg: '#0A0A0A', bg: '#FFFFFF' });
    const kpisHtml = (o.kpis || []).length
      ? `<div class="kpi-grid">${o.kpis.map((k) => `<div class="kpi-box"><div class="kpi-lbl">${esc(k.label)}</div><div class="kpi-val">${esc(k.value)}</div></div>`).join('')}</div>`
      : '';
    const snapsHtml = (o.snapshots || []).length
      ? o.snapshots.map((s) => `<div class="snap-wrap"><div class="sec-h">${esc(s.title)}</div><img class="snap-img" src="${s.dataUrl}" alt="${esc(s.title)}"/>${s.caption ? `<div class="snap-cap">${esc(s.caption)}</div>` : ''}</div>`).join('')
      : '';
    const secsHtml = (o.sections || []).map((sec) => {
      const body = sec.code
        ? `<pre class="code-blk">${esc(sec.code)}</pre>`
        : (sec.rows
          ? `<table><thead><tr>${sec.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${sec.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
          : `<p class="sec-p">${esc(sec.text || '')}</p>`);
      return `<div class="sec-blk"><div class="sec-h">${esc(sec.title)}</div>${body}</div>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>${esc(o.docTitle || o.title || 'kapushenoy.com Report')}</title>
<style>
  @page { size: A4; margin: 13mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0A0A0A; background: #FFFFFF; margin: 0; font-size: 11px; line-height: 1.48; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; border-bottom: 2px solid #0A0A0A; padding-bottom: 10px; margin-bottom: 14px; }
  .brand { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #0D9488; }
  h1 { margin: 4px 0 3px; font-size: 18px; line-height: 1.2; color: #0A0A0A; }
  .sub { font-size: 11px; color: #52525B; margin: 0; }
  .meta { font-size: 9.5px; color: #71717A; margin-top: 6px; font-family: ui-monospace, SFMono-Regular, monospace; }
  .qr-box { text-align: center; flex-shrink: 0; border: 1px solid #E4E4E7; border-radius: 8px; padding: 5px; }
  .qr-cap { font-size: 8px; color: #52525B; margin-top: 2px; font-family: ui-monospace, monospace; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
  .kpi-box { border: 1px solid #E4E4E7; border-radius: 8px; padding: 8px 10px; background: #FAFAFA; }
  .kpi-lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 0.05em; color: #71717A; font-weight: 600; }
  .kpi-val { font-size: 13px; font-weight: 700; color: #0A0A0A; margin-top: 2px; font-family: ui-monospace, monospace; }
  .sec-blk, .snap-wrap { margin-bottom: 12px; page-break-inside: avoid; }
  .sec-h { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #1D4ED8; border-bottom: 1px solid #E4E4E7; padding-bottom: 4px; margin-bottom: 6px; }
  .sec-p { margin: 0; color: #27272A; white-space: pre-line; }
  .snap-img { width: 100%; max-height: 300px; object-fit: contain; border: 1px solid #E4E4E7; border-radius: 8px; background: #FFFFFF; display: block; }
  .snap-cap { font-size: 9.5px; color: #71717A; margin-top: 4px; }
  .code-blk { background: #F4F4F5; border: 1px solid #E4E4E7; border-radius: 8px; padding: 9px 11px; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 9.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word; margin: 0; }
  table { width: 100%; border-collapse: collapse; font-size: 10px; }
  th, td { border: 1px solid #E4E4E7; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #F4F4F5; font-weight: 700; color: #0A0A0A; }
  .foot { margin-top: 16px; padding-top: 8px; border-top: 1px solid #E4E4E7; display: flex; justify-content: space-between; font-size: 9px; color: #71717A; font-family: ui-monospace, monospace; }
</style></head><body>
  <div class="head">
    <div>
      <div class="brand">${esc(o.kicker || 'kapushenoy.com · Interactive Engineering & Science Report')}</div>
      <h1>${esc(o.title || document.title)}</h1>
      ${o.subtitle ? `<p class="sub">${esc(o.subtitle)}</p>` : ''}
      <div class="meta">Generated: ${esc(nowStr)} · Source: ${esc(pageUrl)}</div>
    </div>
    <div class="qr-box">${qrSvg}<div class="qr-cap">Scan live lab</div></div>
  </div>
  ${kpisHtml}
  ${snapsHtml}
  ${secsHtml}
  <div class="foot">
    <span>Dr. Praveen Shenoy K · Dept. of Aeronautical Engineering, SIT Mangaluru</span>
    <span>kapushenoy.com · Verified Browser Lab Export</span>
  </div>
</body></html>`;
  }

  function safeCanvasPng(sel) {
    try {
      const cv = typeof sel === 'string' ? document.querySelector(sel) : sel;
      if (!cv || typeof cv.toDataURL !== 'function' || !cv.width || !cv.height) return null;
      return cv.toDataURL('image/png');
    } catch (_) { return null; }
  }

  function printReport(opts) {
    triggerHaptic('tap');
    const html = buildA4ReportHtml(opts);
    triggerHiddenIframePrint(html, opts.docTitle || opts.title || 'kapushenoy-report');
  }

  function printCurrentLabReport() {
    const p = window.location.pathname || '/';
    const snapshots = [];
    const kpis = [];
    const sections = [];
    let title = document.title.replace(/\s*[—|-]\s*Dr\.\s*Praveen.*$/i, '').trim();
    let subtitle = '';
    let kicker = 'kapushenoy.com · Interactive Lab Report';

    if (p.includes('/math')) {
      kicker = 'kapushenoy.com/math · Living Math Studio Report';
      title = document.getElementById('labTitle')?.textContent?.trim() || 'Living Math Studio Experiment';
      subtitle = document.getElementById('labSubtitle')?.textContent?.trim() || '';
      const png = safeCanvasPng('#mathCanvas');
      if (png) snapshots.push({ title: 'Live Dual-Reality Visual Simulation', dataUrl: png, caption: document.getElementById('labDragHint')?.textContent?.trim() || '' });
      const formulaTxt = document.getElementById('mathFormulaBar')?.textContent?.replace(/\s+/g, ' ').trim();
      if (formulaTxt) sections.push({ title: 'Live Formula State', code: formulaTxt });
      const mTitle = document.getElementById('missionTitle')?.textContent?.trim();
      const mStat = document.getElementById('missionStatus')?.textContent?.trim();
      if (mTitle) kpis.push({ label: 'Active Mission', value: mTitle.slice(0, 28) });
      if (mStat) kpis.push({ label: 'Mission Status', value: mStat.slice(0, 28) });
      const modTag = document.getElementById('labNumTag')?.textContent?.trim();
      if (modTag) kpis.push({ label: 'Module', value: modTag.split('·')[0].trim() });
      const says = document.getElementById('viewSays')?.textContent?.trim();
      const sees = document.getElementById('viewSees')?.textContent?.trim();
      const bridge = document.getElementById('viewBridge')?.textContent?.trim();
      if (says || sees || bridge) {
        sections.push({
          title: 'Conceptual & Engineering Summary',
          headers: ['Perspective', 'Explanation'],
          rows: [
            ['What the formula says', says || '—'],
            ['What you are seeing', sees || '—'],
            ['Engineering bridge', bridge || '—']
          ]
        });
      }
    } else if (p.includes('/fem')) {
      kicker = 'kapushenoy.com/fem · Finite Element Analysis Report';
      const is3d = document.getElementById('mode-workbench3d')?.classList.contains('active');
      const isGuide = document.getElementById('mode-guide')?.classList.contains('active');
      if (is3d) {
        title = '3D Solid Finite Element Analysis Report (HEX8 / TET4)';
        subtitle = document.getElementById('wb3Status')?.textContent?.trim() || 'ANSYS-style 3D Static Structural Solve';
        const png = safeCanvasPng('#wb3Canvas');
        if (png) snapshots.push({ title: '3D Solid Stress / Deformation Contour', dataUrl: png });
        const convPng = safeCanvasPng('#wb3ConvCanvas');
        if (convPng) snapshots.push({ title: '3D Mesh Convergence Study', dataUrl: convPng });
        for (let i = 0; i < 4; i++) {
          const lbl = document.getElementById(`wb3ML_${i}`)?.textContent?.trim();
          const val = document.getElementById(`wb3MV_${i}`)?.textContent?.trim();
          if (lbl && val) kpis.push({ label: lbl, value: val });
        }
        const elTxt = document.getElementById('wb3ElementTheory')?.textContent?.replace(/\s+/g, ' ').trim();
        if (elTxt) sections.push({ title: 'Inspected 3D Element Theory', text: elTxt.slice(0, 700) });
      } else if (isGuide) {
        title = '1D / 2D / 3D Finite Element Mesh & Theory Summary';
        const png = safeCanvasPng('#egCanvas');
        if (png) snapshots.push({ title: 'Element Shape Function & Mode Visualization', dataUrl: png });
        const info = document.getElementById('egInfo')?.textContent?.replace(/\s+/g, ' ').trim();
        if (info) sections.push({ title: 'Selected Finite Element Details', text: info.slice(0, 900) });
      } else {
        title = '2D CAD-to-FEM Static Structural Report';
        subtitle = document.getElementById('wbStatus')?.textContent?.trim() || '2D Plane Stress / Plane Strain Solve';
        const png = safeCanvasPng('#wbCanvas');
        if (png) snapshots.push({ title: '2D Mesh & Stress Contour Plot', dataUrl: png });
        const convPng = safeCanvasPng('#wb2ConvCanvas');
        if (convPng) snapshots.push({ title: '2D h-Refinement Convergence Plot', dataUrl: convPng });
        for (let i = 0; i < 4; i++) {
          const lbl = document.getElementById(`wbML_${i}`)?.textContent?.trim();
          const val = document.getElementById(`wbMV_${i}`)?.textContent?.trim();
          if (lbl && val) kpis.push({ label: lbl, value: val });
        }
        const elTxt = document.getElementById('wb2ElementTheory')?.textContent?.replace(/\s+/g, ' ').trim();
        if (elTxt) sections.push({ title: 'Inspected 2D Element Theory', text: elTxt.slice(0, 700) });
      }
    } else if (p.includes('/sensors')) {
      kicker = 'kapushenoy.com/sensors · Sensors, Motors & Datasheet Lab Report';
      title = document.getElementById('stageTitle')?.textContent?.trim() || 'Sensors, Motors & Datasheet Lab';
      subtitle = document.getElementById('stagePartNo')?.textContent?.trim() || document.getElementById('stageTagline')?.textContent?.trim() || '';
      const png = safeCanvasPng('#sensorCircuitCanvas');
      if (png) snapshots.push({ title: 'Live Circuit Wiring & Datasheet Curve', dataUrl: png, caption: document.getElementById('stagePrimaryReadout')?.textContent?.trim() || '' });
      document.querySelectorAll('#telemetryGrid .telemetry-card').forEach((card, idx) => {
        if (idx >= 4) return;
        const lbl = card.querySelector('.telemetry-lbl')?.textContent?.trim();
        const val = card.querySelector('.telemetry-val')?.textContent?.trim();
        if (lbl && val) kpis.push({ label: lbl, value: val });
      });
      const specRows = [];
      document.querySelectorAll('#dsSpecBody tr').forEach((tr) => {
        const tds = Array.from(tr.querySelectorAll('td')).map((td) => td.textContent.replace(/\s+/g, ' ').trim());
        if (tds.length >= 5) specRows.push(tds.slice(0, 5));
      });
      if (specRows.length) {
        sections.push({
          title: 'Key Manufacturer Datasheet Specifications',
          headers: ['Parameter', 'Min', 'Typ', 'Max', 'Abs Max'],
          rows: specRows
        });
      }
      const codeTxt = document.getElementById('codeBlock')?.textContent?.trim();
      if (codeTxt) sections.push({ title: 'Arduino UNO Reference Sketch', code: codeTxt.slice(0, 2600) });
    } else if (p.includes('/arduino')) {
      kicker = 'kapushenoy.com/arduino · Arduino & Electronics Lab Report';
      const activeTitle = document.querySelector('#ardActiveLabTitle, .ard-lab-title, .ard-stage-title, h2')?.textContent?.trim();
      title = activeTitle || 'Arduino Circuit Simulation Report';
      const cv = document.querySelector('#ardWorkbenchCanvas, #ardCanvas, canvas.ard-canvas, #mode-simulator canvas');
      const png = safeCanvasPng(cv);
      if (png) snapshots.push({ title: 'Live Circuit & Breadboard Wiring', dataUrl: png });
      const scope = safeCanvasPng('#ardScopeCanvas, canvas[id*="Scope"]');
      if (scope) snapshots.push({ title: 'Virtual Oscilloscope Trace', dataUrl: scope });
      const codeEl = document.querySelector('#ardCodeEditor, textarea[id*="Code"], textarea');
      if (codeEl && codeEl.value) sections.push({ title: 'Arduino Sketch Code', code: codeEl.value.slice(0, 2600) });
      const ser = document.querySelector('#ardSerialOut, #serialOutput')?.textContent?.trim();
      if (ser) sections.push({ title: 'Serial Monitor Output', code: ser.slice(0, 800) });
    } else if (p.includes('/research') || p === '/' || p.endsWith('/index.html')) {
      return printAcademicDossier();
    } else {
      const cv = document.querySelector('main canvas, .canvas-wrap canvas, canvas:not(#ksBgCanvas)');
      const png = safeCanvasPng(cv);
      if (png) snapshots.push({ title: 'Interactive Simulation Snapshot', dataUrl: png });
      const h1 = document.querySelector('h1')?.textContent?.trim();
      if (h1) title = h1;
      const desc = document.querySelector('meta[name="description"]')?.getAttribute('content');
      if (desc) subtitle = desc;
    }

    printReport({
      kicker,
      title,
      subtitle,
      kpis,
      snapshots,
      sections,
      docTitle: title.replace(/[^a-z0-9]+/gi, '_').slice(0, 50)
    });
  }

  function printAcademicDossier() {
    printReport({
      kicker: 'kapushenoy.com · Official Academic & Engineering Dossier',
      title: 'Dr. Praveen Shenoy K — Academic Profile & Research Summary',
      subtitle: 'Associate Professor & Head, Department of Aeronautical Engineering · Srinivas Institute of Technology, Mangaluru · Ph.D., CSD NITK Surathkal',
      url: 'https://kapushenoy.com/research/',
      docTitle: 'Dr_Praveen_Shenoy_K_Academic_Dossier',
      kpis: [
        { label: 'Experience', value: '14+ Years' },
        { label: 'ORCID ID', value: '0000-0002-6014-3391' },
        { label: 'IEEE Member', value: '99480326' },
        { label: 'Contact', value: 'praveenshenoyk@gmail.com' }
      ],
      sections: [
        {
          title: 'Current Leadership & Research Focus',
          text: 'Associate Professor & Head of the Department of Aeronautical Engineering and Convenor, Innovation & Design Thinking at Srinivas Institute of Technology (SIT), Valachil, Mangaluru. Ph.D. from the Centre for System Design (CSD), NITK Surathkal specializing in semi-active torsional vibration isolation using Magnetorheological Elastomers (MREs), experimental modal & vibration analysis, structural dynamics, co-axial rotor dynamics, and CubeSat / UAV engineering.'
        },
        {
          title: 'Open Browser Engineering Platforms Built on kapushenoy.com',
          headers: ['Platform', 'Route', 'Capabilities'],
          rows: [
            ['ANSYS-Class 2D/3D FEM Studio', '/fem/', '2D CST & 3D HEX8/TET4 solvers, Plane Stress/Strain, h-Refinement convergence, Path Linearization, Live Mesh Theory Lens & 2D vs 3D Dissector'],
            ['Living Math Studio v5', '/math/', '24 dual-reality visual mathematics studios with 4-beat invention stories, Pause & Think puzzles, Cinema Director, live missions & rabbit holes'],
            ['Arduino & Electronics Studio', '/arduino/', '34-component catalog, MNA/RC/MOSFET physics, 19 progressive Beginner/Intermediate/Advanced labs, DC PSU, Signal Generator & Dual-Channel Oscilloscope'],
            ['96 Visual Engineering Labs', '/learn/', 'Interactive Vibrations, Aeronautics, Control Systems, Mechanical & Electronics simulations organized semester-wise']
          ]
        },
        {
          title: 'Verified Academic & Contact Links',
          headers: ['Channel', 'Details'],
          rows: [
            ['Email', 'praveenshenoyk@gmail.com'],
            ['Website', 'https://kapushenoy.com'],
            ['Google Scholar', 'https://scholar.google.co.in/citations?user=9ZitejEAAAAJ&hl=en'],
            ['ORCID', 'https://orcid.org/0000-0002-6014-3391'],
            ['LinkedIn', 'https://www.linkedin.com/in/praveenshenoyk/']
          ]
        }
      ]
    });
  }

  function printPassportReport() {
    const p = readPassport();
    const stickers = getMasteryStickers(p);
    const unlocked = stickers.filter((s) => s.unlocked).length;
    printReport({
      kicker: 'kapushenoy.com · Student Engineering Lab Passport',
      title: 'Personal Learning & Simulation Progress Summary',
      subtitle: 'Browser-verified activity across Living Math Studio, 2D/3D FEM Studio, Arduino Studio, Sensors & Motors Lab, and 96 Visual Engineering Labs',
      docTitle: 'kapushenoy_Lab_Passport',
      kpis: [
        { label: 'Badges Unlocked', value: `${unlocked} / ${stickers.length}` },
        { label: 'Math Missions', value: `${p.mathMissions.length} / 24` },
        { label: 'Sensors & Motors', value: `${p.sensorsExplored.length} / 26` },
        { label: 'FEM / Arduino', value: `${p.femSolves} / ${p.arduinoRuns}` }
      ],
      sections: [
        {
          title: 'Engineering Mastery Badges',
          headers: ['Badge', 'Status', 'Evidence'],
          rows: stickers.map((s) => [s.title, s.unlocked ? 'UNLOCKED' : 'IN PROGRESS', s.sub])
        }
      ]
    });
  }

  /* ==========================================================================
   * #2 ANIMATED LAB COMPLETION RECEIPT & 3D PEEL-ON METALLIC MASTERY STICKERS
   * ========================================================================== */
  let sealCounter = 0;

  function renderVerifiedSealSvg(sizePx) {
    sealCounter += 1;
    const uid = `ksseal${sealCounter}`;
    const sz = sizePx || 86;
    return `
      <svg class="ks-seal-svg" viewBox="0 0 140 140" width="${sz}" height="${sz}" role="img" aria-label="kapushenoy.com Verified Lab Seal" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <path id="${uid}-top" d="M 22,70 A 48,48 0 0,1 118,70" />
          <path id="${uid}-bot" d="M 21,70 A 49,49 0 0,0 119,70" />
        </defs>
        <circle cx="70" cy="70" r="64" fill="rgba(13, 148, 136, 0.05)" stroke="currentColor" stroke-width="3" />
        <circle cx="70" cy="70" r="58" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.85" />
        <circle cx="70" cy="70" r="35" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.72" />
        <text fill="currentColor" font-family="Geist Mono, ui-monospace, monospace" font-size="11.5" font-weight="700" letter-spacing="2.2">
          <textPath href="#${uid}-top" startOffset="50%" text-anchor="middle" dominant-baseline="central">KAPUSHENOY</textPath>
        </text>
        <text fill="currentColor" font-family="Geist Mono, ui-monospace, monospace" font-size="11" font-weight="700" letter-spacing="2.6">
          <textPath href="#${uid}-bot" startOffset="50%" text-anchor="middle" dominant-baseline="central">LAB VERIFIED</textPath>
        </text>
        <rect x="14" y="56.5" width="112" height="27" rx="4" fill="var(--surface, #FFFFFF)" stroke="currentColor" stroke-width="1.8" />
        <text x="70" y="74" text-anchor="middle" fill="currentColor" font-family="Geist Mono, ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.6">VERIFIED</text>
      </svg>`;
  }

  function buildBarcodeHtml(seed) {
    const s = String(seed || 'KS-LAB-2026');
    let out = '';
    for (let i = 0; i < 34; i++) {
      const ch = s.charCodeAt(i % s.length);
      const w = ((ch + i * 7) % 3) + 1;
      const g = ((ch + i * 3) % 2) + 1;
      out += `<span class="ks-rcpt-bar" style="width:${w}px;margin-right:${g}px"></span>`;
    }
    return out;
  }

  function openLabReceipt(opts) {
    const o = opts || {};
    const pass = recordActivity('receipt', o.labTitle || document.title);
    const stickers = getMasteryStickers(pass);
    const unlockedCount = stickers.filter((s) => s.unlocked).length;

    const p = window.location.pathname || '/';
    const studioName = o.studio || (
      p.includes('/math') ? 'Living Math Studio' :
      p.includes('/fem') ? '2D/3D FEM Workbench' :
      p.includes('/sensors') ? 'Sensors, Motors & Datasheet Lab' :
      p.includes('/arduino') ? 'Arduino Electronics Studio' :
      p.includes('/learn') ? '96 Visual Engineering Labs' : 'kapushenoy.com Engineering Studio'
    );
    const labTitle = o.labTitle ||
      document.getElementById('stageTitle')?.textContent?.trim() ||
      document.getElementById('labTitle')?.textContent?.trim() ||
      document.querySelector('#ardActiveLabTitle, h1')?.textContent?.trim() ||
      studioName;
    const refCode = o.refCode || `KS-${studioName.slice(0, 3).toUpperCase()}-${String(Date.now()).slice(-6)}`;
    const ts = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    const metricLine = o.metric || (
      p.includes('/math') ? (document.getElementById('missionStatus')?.textContent?.trim() || 'Interactive formula verified') :
      p.includes('/fem') ? (`Peak σ_vm: ${document.getElementById('wbMV_0')?.textContent?.trim() || document.getElementById('wb3MV_0')?.textContent?.trim() || 'Solved'}`) :
      p.includes('/sensors') ? (document.getElementById('stagePrimaryReadout')?.textContent?.trim() || 'Datasheet & circuit verified') :
      'Live browser simulation completed'
    );

    const old = document.getElementById('ksReceiptModal');
    if (old) old.remove();

    const backdrop = document.createElement('div');
    backdrop.className = 'ks-kit-backdrop';
    backdrop.id = 'ksReceiptModal';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'ksRcptDialogTitle');
    backdrop.innerHTML = `
      <div class="ks-kit-dialog ks-rcpt-dialog">
        <div class="ks-kit-top">
          <div>
            <div class="caption-3" style="color:var(--teal);text-transform:uppercase;letter-spacing:0.06em;">Lab completion receipt</div>
            <h3 class="title-2" id="ksRcptDialogTitle">Verified Simulation Record &amp; Mastery Badges</h3>
          </div>
          <button type="button" class="ks-kit-close" data-close aria-label="Close receipt">&times;</button>
        </div>
        <div class="ks-rcpt-stage" data-rcpt-stage>
          <div class="ks-rcpt-col">
            <div class="ks-rcpt-dispenser" aria-hidden="true">
              <div class="ks-rcpt-disp-top">
                <span class="caption-4">KAPUSHENOY.COM · LAB DISPENSER</span>
                <span class="ks-rcpt-leds"><span class="ks-led-t"></span><span class="ks-led-a"></span></span>
              </div>
              <div class="ks-rcpt-slot"></div>
            </div>
            <div class="ks-rcpt-viewport">
              <div class="ks-rcpt-sheet">
                <div class="ks-rcpt-org">KAPUSHENOY.COM</div>
                <div class="ks-rcpt-sub">${esc(studioName)}</div>
                <span class="ks-rcpt-pill">BROWSER VERIFIED</span>
                <div class="ks-rcpt-tear"></div>
                <div class="ks-rcpt-ref-cap">LAB REFERENCE CODE</div>
                <div class="ks-rcpt-ref">${esc(refCode)}</div>
                <div class="ks-rcpt-rows">
                  <div><span>Experiment</span><strong>${esc(labTitle.slice(0, 56))}</strong></div>
                  <div><span>Result</span><strong>${esc(metricLine.slice(0, 52))}</strong></div>
                  <div><span>Completed</span><strong>${esc(ts)}</strong></div>
                  <div><span>Badges</span><strong>${unlockedCount} of ${stickers.length} Unlocked</strong></div>
                </div>
                <div class="ks-rcpt-tear"></div>
                <div class="ks-rcpt-foot-row">
                  <div>
                    <div class="ks-rcpt-bars">${buildBarcodeHtml(refCode)}</div>
                    <div class="ks-rcpt-bar-cap">EXPLORE · SIMULATE · VERIFY</div>
                  </div>
                  <div class="ks-rcpt-seal">${renderVerifiedSealSvg(82)}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="ks-sticker-col">
            <div class="caption-3" style="color:var(--amber);text-transform:uppercase;letter-spacing:0.06em;">Peel on mastery stickers</div>
            <h4 class="title-3" style="margin:4px 0 12px;">${unlockedCount} of ${stickers.length} Engineering Badges Unlocked</h4>
            <div class="ks-sticker-grid">
              ${stickers.map((st, idx) => `
                <div class="ks-sticker ks-st-${st.tone} ${st.unlocked ? 'is-unlocked' : 'is-locked'}" style="--st-delay:${(0.28 + idx * 0.14).toFixed(2)}s;">
                  <span class="ks-st-curl" aria-hidden="true"></span>
                  <div class="ks-st-body">
                    <div class="ks-st-name">${esc(st.title)}</div>
                    <div class="ks-st-sub">${esc(st.sub)}</div>
                  </div>
                  <span class="ks-st-mark">${st.unlocked ? '✓' : '○'}</span>
                </div>`).join('')}
            </div>
          </div>
        </div>
        <div class="ks-kit-actions">
          <button type="button" class="ks-kit-btn" id="ksRcptReplay">Replay stamp</button>
          <button type="button" class="ks-kit-btn" id="ksRcptQr">Share QR</button>
          <button type="button" class="ks-kit-btn primary" id="ksRcptPdf">Save Lab PDF</button>
        </div>
      </div>`;

    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('open'));

    const stage = backdrop.querySelector('[data-rcpt-stage]');
    let stampTimer = null;
    const playAnim = () => {
      if (!stage) return;
      clearTimeout(stampTimer);
      const sheet = stage.querySelector('.ks-rcpt-sheet');
      if (sheet) sheet.classList.remove('is-impact');
      stage.classList.remove('is-playing');
      void stage.offsetWidth;
      stage.classList.add('is-playing');
      if (!REDUCE_MOTION()) {
        stampTimer = setTimeout(() => {
          triggerHaptic('stamp');
          if (sheet) {
            sheet.classList.remove('is-impact');
            void sheet.offsetWidth;
            sheet.classList.add('is-impact');
          }
        }, 1200);
      }
    };
    playAnim();

    const close = () => {
      clearTimeout(stampTimer);
      backdrop.classList.remove('open');
      setTimeout(() => backdrop.remove(), 240);
    };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop || e.target.closest('[data-close]')) close(); });
    backdrop.querySelector('#ksRcptReplay')?.addEventListener('click', playAnim);
    backdrop.querySelector('#ksRcptQr')?.addEventListener('click', () => { close(); openShareQR(); });
    backdrop.querySelector('#ksRcptPdf')?.addEventListener('click', () => printCurrentLabReport());
    const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
  }

  /* ==========================================================================
   * #3 CLASSROOM "PROJECTOR QR & SHARE LINK" MODAL
   * ========================================================================== */
  function getCurrentShareUrl() {
    try {
      const u = new URL(window.location.href);
      if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') {
        return `https://kapushenoy.com${u.pathname}${u.search}${u.hash}`;
      }
      return u.href;
    } catch (_) {
      return 'https://kapushenoy.com/';
    }
  }

  function openShareQR(opts) {
    const o = opts || {};
    const shareUrl = o.url || getCurrentShareUrl();
    const title = o.title ||
      document.getElementById('labTitle')?.textContent?.trim() ||
      document.querySelector('h1')?.textContent?.trim() ||
      'kapushenoy.com';

    const old = document.getElementById('ksQrModal');
    if (old) old.remove();

    const qrSmall = QRGen.toSvg(shareUrl, { size: 224 });
    const qrBig = QRGen.toSvg(shareUrl, { size: 340 });

    const backdrop = document.createElement('div');
    backdrop.className = 'ks-kit-backdrop';
    backdrop.id = 'ksQrModal';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'ksQrTitle');
    backdrop.innerHTML = `
      <div class="ks-kit-dialog ks-qr-dialog">
        <div class="ks-kit-top">
          <div>
            <div class="caption-3" style="color:var(--cobalt);text-transform:uppercase;letter-spacing:0.06em;">Classroom share pass</div>
            <h3 class="title-2" id="ksQrTitle">${esc(title)}</h3>
          </div>
          <button type="button" class="ks-kit-close" data-close aria-label="Close QR share dialog">&times;</button>
        </div>
        <div class="ks-qr-frame" id="ksQrSvgBox">${qrSmall}</div>
        <div class="ks-qr-url-row">
          <code class="caption-4" id="ksQrUrlTxt">${esc(shareUrl)}</code>
        </div>
        <p class="body-6" style="color:var(--muted);text-align:center;">Students can scan this QR code straight from a classroom projector to open this exact page or lab with zero login.</p>
        <div class="ks-kit-actions" style="justify-content:center;">
          <button type="button" class="ks-kit-btn primary" id="ksQrCopy">Copy link</button>
          <button type="button" class="ks-kit-btn" id="ksQrProjector">Projector mode</button>
          <button type="button" class="ks-kit-btn" id="ksQrDownload">Download SVG</button>
        </div>
      </div>`;

    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('open'));

    let isProjector = false;
    const dlg = backdrop.querySelector('.ks-qr-dialog');
    const svgBox = backdrop.querySelector('#ksQrSvgBox');
    const projBtn = backdrop.querySelector('#ksQrProjector');

    projBtn?.addEventListener('click', () => {
      isProjector = !isProjector;
      dlg.classList.toggle('is-projector', isProjector);
      if (svgBox) svgBox.innerHTML = isProjector ? qrBig : qrSmall;
      projBtn.textContent = isProjector ? 'Standard size' : 'Projector mode';
    });

    backdrop.querySelector('#ksQrCopy')?.addEventListener('click', () => {
      copyText(shareUrl, 'Lab link copied to clipboard.');
    });

    backdrop.querySelector('#ksQrDownload')?.addEventListener('click', () => {
      const blob = new Blob([qrBig], { type: 'image/svg+xml;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kapushenoy-lab-qr.svg';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      showToast('QR SVG downloaded.');
    });

    const close = () => {
      backdrop.classList.remove('open');
      setTimeout(() => backdrop.remove(), 220);
    };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop || e.target.closest('[data-close]')) close(); });
    const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
  }

  /* ==========================================================================
   * #4 TACTILE PULL-CORD "IDEA BULB" THEME SWITCH (HOMEPAGE HERO)
   * ========================================================================== */
  function mountPullCord(hostEl) {
    const host = typeof hostEl === 'string' ? document.querySelector(hostEl) : hostEl;
    if (!host || host.querySelector('#ksIdeaPullCord')) return;

    const isDark = () => document.documentElement.dataset.theme === 'dark';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ksIdeaPullCord';
    btn.className = 'ks-pull-cord' + (isDark() ? ' is-lit' : '');
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', isDark() ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Pull cord to switch between Day Mode and Obsidian Night Mode');
    btn.title = 'Pull or tap the Idea Bulb cord to toggle Night Mode';
    btn.innerHTML = `
      <span class="ks-pull-mount" aria-hidden="true"></span>
      <span class="ks-pull-assembly" aria-hidden="true">
        <span class="ks-pull-string"></span>
        <span class="ks-pull-bulb-wrap">
          <span class="ks-pull-halo"></span>
          <svg class="ks-pull-bulb" viewBox="0 0 28 34" width="24" height="30" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="1" width="8" height="4" rx="1.5" fill="currentColor" opacity="0.72"/>
            <path d="M14 5C8.9 5 5 8.9 5 13.8C5 17.1 6.7 19.6 8.8 21.6C9.7 22.5 10.2 23.5 10.4 24.8H17.6C17.8 23.5 18.3 22.5 19.2 21.6C21.3 19.6 23 17.1 23 13.8C23 8.9 19.1 5 14 5Z" class="ks-bulb-glass" stroke="currentColor" stroke-width="1.8"/>
            <path d="M11.5 16.5C11.5 14.8 12.6 13.8 14 13.8C15.4 13.8 16.5 14.8 16.5 16.5M14 13.8V19.2" class="ks-bulb-fil" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            <rect x="10.2" y="25.2" width="7.6" height="2.4" rx="1" fill="currentColor" opacity="0.85"/>
            <rect x="11.2" y="28.4" width="5.6" height="2.2" rx="1" fill="currentColor" opacity="0.65"/>
          </svg>
        </span>
        <span class="ks-pull-lbl">${isDark() ? 'Day' : 'Pull'}</span>
      </span>`;
    host.appendChild(btn);

    const sync = () => {
      const dark = isDark();
      btn.classList.toggle('is-lit', dark);
      btn.setAttribute('aria-checked', dark ? 'true' : 'false');
      const lbl = btn.querySelector('.ks-pull-lbl');
      if (lbl) lbl.textContent = dark ? 'Day' : 'Pull';
    };
    window.addEventListener('ks-theme-change', sync);

    const doToggle = () => {
      btn.classList.remove('is-snapping');
      void btn.offsetWidth;
      btn.classList.add('is-snapping');
      triggerHaptic('tap');
      const toggleBtn = document.getElementById('ksThemeToggle');
      if (toggleBtn) toggleBtn.click();
      else {
        const nextDark = !isDark();
        if (nextDark) document.documentElement.dataset.theme = 'dark';
        else delete document.documentElement.dataset.theme;
        try { localStorage.setItem('ks_theme', nextDark ? 'dark' : 'light'); } catch (_) {}
        sync();
      }
      setTimeout(() => btn.classList.remove('is-snapping'), 480);
    };

    const asm = btn.querySelector('.ks-pull-assembly');
    let dragging = false, startY = 0, pullDelta = 0, byDrag = false;

    btn.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      dragging = true; byDrag = false; startY = e.clientY; pullDelta = 0;
      btn.classList.add('is-pulling');
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
    });
    btn.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      pullDelta = Math.min(32, Math.max(0, e.clientY - startY) * 0.72);
      if (asm) asm.style.transform = `translateY(${pullDelta.toFixed(1)}px)`;
    });
    const endPull = (e) => {
      if (!dragging) return;
      dragging = false;
      btn.classList.remove('is-pulling');
      if (asm) asm.style.transform = '';
      try { if (e && e.pointerId !== undefined) btn.releasePointerCapture(e.pointerId); } catch (_) {}
      if (pullDelta >= 12) { byDrag = true; doToggle(); }
    };
    btn.addEventListener('pointerup', endPull);
    btn.addEventListener('pointercancel', endPull);
    btn.addEventListener('click', () => {
      if (byDrag) { byDrag = false; return; }
      if (asm) {
        asm.style.transform = 'translateY(14px)';
        setTimeout(() => { asm.style.transform = ''; doToggle(); }, 90);
      } else doToggle();
    });
  }

  /* ==========================================================================
   * #5 GLOBAL QUICK-SEARCH COMMAND PALETTE (Cmd/Ctrl + K)
   * ========================================================================== */
  const SEARCH_INDEX = [
    // Pages & Actions
    { cat: 'Page', title: 'Home — Dr. Praveen Shenoy K', sub: 'Overview, featured studios, bio & Contact Me', url: '/' },
    { cat: 'Page', title: 'Contact Me — Inquiry, Email, vCard & QR', sub: 'Student mentorship, R&D collaboration, invited talks & office info', url: '/contact/' },
    { cat: 'Page', title: 'FEM Studio (2D & 3D ANSYS-Class Workbench)', sub: '24 CAD parts, HEX8/TET4 solver, convergence & 2D vs 3D dissector', url: '/fem/' },
    { cat: 'Page', title: 'Living Math Studio v5 (24 Visual Labs)', sub: '24 dual-reality visual labs, Start from Zero path, Cinema stories & live missions', url: '/math/' },
    { cat: 'Page', title: 'Arduino & Electronics Studio (19 Progressive Labs)', sub: 'Cirkit-inspired 3-pane GUI, 34 components, MOSFETs & oscilloscope', url: '/arduino/' },
    { cat: 'Page', title: 'Sensors, Motors & Datasheet Lab (20 Sensors + 6 Motors)', sub: 'Interactive circuits, live transfer curves, timing analyzers & click-to-decode datasheets', url: '/sensors/' },
    { cat: 'Page', title: '96 Visual Engineering Labs', sub: 'Vibrations, Aeronautics, Controls, Mechanical & Electronics semester labs', url: '/learn/' },
    { cat: 'Page', title: 'Research, Publications, Patents & Grants', sub: 'MRE torsional isolators, co-axial rotors, CubeSats & vibration R&D', url: '/research/' },
    { cat: 'Page', title: 'Engineering Calculators & Tools', sub: 'ISA atmosphere, Reynolds, Mach, cantilever beam & vibration calculators', url: '/tools/' },
    { cat: 'Page', title: 'Interactive Science Games & Challenges', sub: 'Hands-on aerospace & physics mini-games', url: '/play/' },
    { cat: 'Page', title: 'Student Mentorship & Project Guide', sub: 'Final-year projects, IEEE/Scopus publishing & career guidance', url: '/mentor/' },
    { cat: 'Page', title: 'Beyond the Lab', sub: 'Aerospace culture, outreach & personal reflections', url: '/beyond/' },

    // Quick Commands
    { cat: 'Action', title: 'Save Current Lab Report / Dossier as PDF', sub: 'Zero-popup A4 printable PDF export with live canvas snapshot', act: 'pdf' },
    { cat: 'Action', title: 'Open Classroom Projector QR Code', sub: 'Generate scannable offline QR pass for this exact page', act: 'qr' },
    { cat: 'Action', title: 'Print Animated Lab Completion Receipt', sub: 'Thermal receipt roll-out with 5 peel-on mastery stickers', act: 'receipt' },
    { cat: 'Action', title: 'Open My Lab Passport (Learning Progress)', sub: 'View badges & progress across Math, FEM, Arduino and 96 Labs', act: 'passport' },
    { cat: 'Action', title: 'Toggle Day / Obsidian Night Mode', sub: 'Switch site-wide visual theme immediately', act: 'theme' },

    // Living Math 24 Studios
    { cat: 'Math', title: '01 Derivative — Car Speedometer & Radar Gun', sub: 'Instantaneous slope & average speed shrinking to zero', url: '/math/?lab=deriv' },
    { cat: 'Math', title: '02 Integral — Aircraft Wing Fuel Tank Meter', sub: 'Flow rate accumulation & signed Riemann slices', url: '/math/?lab=integral' },
    { cat: 'Math', title: '03 Taylor Series — Flight-Chip Twin Pendulums', sub: 'Polynomial approximations matching real nonlinear motion', url: '/math/?lab=taylor' },
    { cat: 'Math', title: '04 Matrix & Determinant — Aircraft Wing Skin Panel', sub: 'Linear transformations, shear, rotation & area scaling', url: '/math/?lab=matrix' },
    { cat: 'Math', title: '05 Eigenvalues & Eigenvectors — 2-Story Building', sub: 'Natural earthquake dance shapes, modes & resonance', url: '/math/?lab=eigen' },
    { cat: 'Math', title: '06 Dot Product — Cargo Crate Tow Rope Work', sub: 'Force alignment, projection & wasted vertical effort', url: '/math/?lab=dot' },
    { cat: 'Math', title: '07 Euler Formula — Spinning AC Generator Phasor', sub: 'Complex rotation, sine/cosine waves & e^(iπ)+1=0', url: '/math/?lab=euler' },
    { cat: 'Math', title: '08 Fourier Transform — Cracked Turbine FFT', sub: 'Harmonic epicycles & frequency spectrum fault diagnosis', url: '/math/?lab=fourier' },
    { cat: 'Math', title: '09 Laplace s-Plane — Quadcopter Flight Stability', sub: 'Left half-plane decay vs right half-plane instability', url: '/math/?lab=laplace' },
    { cat: 'Math', title: '10 Differential Equations — Car Shock Absorber', sub: 'Underdamped, critically damped & overdamped ODE response', url: '/math/?lab=ode' },
    { cat: 'Math', title: '11 Gradient Vector — Search & Rescue Drone Beacon', sub: 'Steepest ascent/descent on 3D contour terrain', url: '/math/?lab=gradient' },
    { cat: 'Math', title: '12 Gaussian Curve — CNC Bearing Quality Control', sub: 'Mean, standard deviation & Six-Sigma scrap rate', url: '/math/?lab=gaussian' },
    { cat: 'Math', title: '13 Cross Product — Aircraft Engine Torque Wrench', sub: 'Lever arm, perpendicular pull force, r × F & maximum bolt torque', url: '/math/?lab=cross' },
    { cat: 'Math', title: '14 Complex Multiplication — Phased-Array Radar Beam Steering', sub: 'Rotating & scaling signals in one step on the Argand plane', url: '/math/?lab=complex' },
    { cat: 'Math', title: '15 Bayes Theorem — Aircraft Sensor Fault & Crack Detection', sub: 'Base-rate paradox, true positives vs false alarms & posterior odds', url: '/math/?lab=bayes' },
    { cat: 'Math', title: '16 Markov Chains — CubeSat Orbital Power States', sub: 'Random state transitions, probability flow & equilibrium lock-in', url: '/math/?lab=markov' },
    { cat: 'Math', title: '17 Singular Value Decomposition (SVD) — Satellite Compression', sub: 'Low-rank matrix layers, singular value spectrum & storage savings', url: '/math/?lab=svd' },
    { cat: 'Math', title: '18 Convolution (f * g) — Drone IMU Accelerometer Smoothing', sub: 'Sliding filter kernel, Gaussian smoothing & vibration spike removal', url: '/math/?lab=conv' },
    { cat: 'Math', title: '19 Divergence & Curl — Airflow Sources & Wingtip Vortices', sub: 'Fluid expansion, local spin, vector fields & paddlewheel probe', url: '/math/?lab=vectorfield' },
    { cat: 'Math', title: '20 Logarithms & Decibels — Jet Engine & Bode Low-Pass Filter', sub: 'Log frequency scale, −3 dB cutoff & −20 dB/decade roll-off', url: '/math/?lab=bode' },
    { cat: 'Math', title: '21 Forced Resonance & Beats — Suspension Bridge & Engine Sway', sub: 'Natural frequency match, FRF magnification peak & acoustic beats', url: '/math/?lab=resonance' },
    { cat: 'Math', title: '22 Bézier Curves — Aircraft Airfoil CAD & CNC Spline Paths', sub: 'De Casteljau interpolation, control handles & Bernstein basis weights', url: '/math/?lab=bezier' },
    { cat: 'Math', title: '23 Linear Programming — Cargo Airline Payload & Profit Optimizer', sub: 'Feasible polygon, weight/volume limits & optimal corner vertex', url: '/math/?lab=linprog' },
    { cat: 'Math', title: '24 Monte Carlo Simulation — Rocket Landing Dispersion & π', sub: 'Random sampling drops, landing pad hit rate & π convergence', url: '/math/?lab=montecarlo' },

    // FEM Studio Modes
    { cat: 'FEM', title: '2D CAD-to-FEM Static Structural Workbench', sub: 'Plane Stress vs Plane Strain, h-Refinement convergence & Path A→B', url: '/fem/?mode=workbench' },
    { cat: 'FEM', title: '3D Solid FEA Workbench (HEX8 & TET4)', sub: '12 3D parts, exploded bricks, 8 Gauss points & 6-component Cauchy stress', url: '/fem/?mode=workbench3d' },
    { cat: 'FEM', title: 'Live 2D Surface Mesh vs 3D Solid Mesh Dissector', sub: 'Compare 2D vs 3D meshes side by side with thickness & explode controls', url: '/fem/?mode=guide' },
    { cat: 'FEM', title: '12 Guided FEM & 3D Mesh Labs', sub: 'Springs, bars, trusses, beams, modal vibration, thermal & 3D HEX8', url: '/fem/?mode=labs' },

    // Arduino Studio Progressive Tracks
    { cat: 'Arduino', title: 'Arduino Beginner Track — LEDs, Resistors, Buttons & Pots', sub: '6 progressive foundational digital & analog I/O labs', url: '/arduino/#simulator' },
    { cat: 'Arduino', title: 'Arduino Intermediate Track — Sensors, Servos, OLED & Drivers', sub: 'HC-SR04, DHT22, MPU6050, L298N H-bridge, steppers & relays', url: '/arduino/#simulator' },
    { cat: 'Arduino', title: 'Arduino Advanced Track — RC Timing, MOSFETs, PSU & Oscilloscope', sub: 'IRFZ44N power switching, signal generator & dual-channel scope probing', url: '/arduino/#simulator' },
    { cat: 'Arduino', title: '18 Sensors, Actuators & Drivers Hardware Encyclopedia', sub: 'Pinouts, schematics, driver ratings & Simulate Live links', url: '/arduino/#encyclopedia' },

    // Sensors, Motors & Datasheet Lab (20 Sensors + 6 Motors)
    { cat: 'Sensors', title: '01 TMP36 Linear Analog Temperature Sensor', sub: 'Analog Devices · 10 mV/°C, 500 mV offset, -40 to 125 °C transfer curve', url: '/sensors/?item=tmp36' },
    { cat: 'Sensors', title: '02 NTC 10kΩ Thermistor (B3950)', sub: 'Vishay · Nonlinear Steinhart-Hart beta curve in 10kΩ voltage divider', url: '/sensors/?item=ntc10k' },
    { cat: 'Sensors', title: '03 GL5528 CdS Photoresistor / LDR', sub: 'Optical resistance 10kΩ to 1MΩ in 10kΩ voltage divider', url: '/sensors/?item=ldr' },
    { cat: 'Sensors', title: '04 10kΩ Linear Rotary Potentiometer', sub: 'Bourns PTV09 · Ratiometric 0 to 270° wiper divider & 10-bit ADC', url: '/sensors/?item=pot10k' },
    { cat: 'Sensors', title: '05 FSR-402 Force-Sensitive Resistor', sub: 'Interlink · Tactile 0.1 to 10 N force conductance curve', url: '/sensors/?item=fsr402' },
    { cat: 'Sensors', title: '06 5 kg Strain Gauge Load Cell + HX711', sub: 'Wheatstone bridge 1.0 mV/V + 24-bit PGA gain 128 amplifier', url: '/sensors/?item=loadcell' },
    { cat: 'Sensors', title: '07 MQ-2 Combustible Gas & Smoke Sensor', sub: 'Hanwei SnO2 5V heater coil, log-log Rs/R0 ppm curve & RL divider', url: '/sensors/?item=mq2' },
    { cat: 'Sensors', title: '08 ACS712-20A Hall-Effect Current Sensor', sub: 'Allegro · 100 mV/A at 2.50 V zero-current bias, -20 to +20 A isolation', url: '/sensors/?item=acs712' },
    { cat: 'Sensors', title: '09 MPX5010DP Differential Airspeed / Pressure Sensor', sub: 'NXP · 0 to 10 kPa Pitot tube ΔP to airspeed, 450 mV/kPa', url: '/sensors/?item=mpx5010' },
    { cat: 'Sensors', title: '10 ADXL335 3-Axis Analog MEMS Accelerometer', sub: 'Analog Devices · ±3g, 300 mV/g, strict 3.3 V max supply limit', url: '/sensors/?item=adxl335' },
    { cat: 'Sensors', title: '11 HC-SR04 Ultrasonic Sonar Sensor', sub: '40 kHz 10µs TRIG to ECHO pulse timing, 2 to 400 cm distance', url: '/sensors/?item=hcsr04' },
    { cat: 'Sensors', title: '12 VL53L0X Laser Time-of-Flight (ToF)', sub: 'STMicroelectronics · 940 nm VCSEL laser, I2C 0x29, 30 to 2000 mm', url: '/sensors/?item=vl53l0x' },
    { cat: 'Sensors', title: '13 DHT22 (AM2302) Climate Sensor', sub: 'Aosong · Single-wire 40-bit temperature & humidity frame, 0.5 Hz max', url: '/sensors/?item=dht22' },
    { cat: 'Sensors', title: '14 BME280 Pressure, Temp & Humidity Sensor', sub: 'Bosch Sensortec · I2C 0x76/0x77 barometric altitude, 3.3 V core', url: '/sensors/?item=bme280' },
    { cat: 'Sensors', title: '15 HC-SR501 PIR Infrared Motion Sensor', sub: 'BISS0001 pyroelectric Fresnel dome, sensitivity & hold time pots', url: '/sensors/?item=pir501' },
    { cat: 'Sensors', title: '16 MPU-6050 6-Axis MEMS IMU', sub: 'TDK InvenSense · I2C 0x68 accelerometer + gyroscope LSB/g scale', url: '/sensors/?item=mpu6050' },
    { cat: 'Sensors', title: '17 A3144 Hall-Effect Magnetic Switch', sub: 'Allegro · South-pole hysteresis, open-collector 10kΩ pull-up RPM', url: '/sensors/?item=a3144' },
    { cat: 'Sensors', title: '18 KY-040 Quadrature Rotary Encoder', sub: '20 PPR CLK/DT 90° phase-shifted Gray code CW/CCW direction', url: '/sensors/?item=ky040' },
    { cat: 'Sensors', title: '19 TCRT5000 Reflective IR Line Sensor', sub: 'Vishay · 950 nm IR LED, phototransistor & LM393 comparator pot', url: '/sensors/?item=tcrt5000' },
    { cat: 'Sensors', title: '20 DS18B20 Waterproof 1-Wire Thermometer', sub: 'Analog Devices/Maxim · 64-bit ROM multi-drop bus & 4.7kΩ pull-up', url: '/sensors/?item=ds18b20' },
    { cat: 'Sensors', title: 'M1 Brushed PMDC Motor (12V + L298N H-Bridge)', sub: 'Back-EMF, linear torque-speed line, stall current & flyback diodes', url: '/sensors/?item=motor_dc' },
    { cat: 'Sensors', title: 'M2 Closed-Loop RC Servo Motor (SG90 / MG996R)', sub: '50 Hz 1.0 to 2.0 ms PWM pulse, 0 to 180° horn & BEC stall limit', url: '/sensors/?item=motor_servo' },
    { cat: 'Sensors', title: 'M3 Bipolar Hybrid Stepper (NEMA-17 + A4988)', sub: '200 steps/rev, microstepping, Vref chopper current & pull-out curve', url: '/sensors/?item=motor_nema17' },
    { cat: 'Sensors', title: 'M4 Unipolar Geared Stepper (28BYJ-48 + ULN2003)', sub: '5-wire unipolar coils, 1:63.68 gearbox, 4096 half-steps/rev', url: '/sensors/?item=motor_28byj' },
    { cat: 'Sensors', title: 'M5 3-Phase BLDC Outrunner (2212 1000KV + 30A ESC)', sub: 'KV RPM law, 6-step commutation, 1000 to 2000µs arming & thrust', url: '/sensors/?item=motor_bldc' },
    { cat: 'Sensors', title: 'M6 DC Gearmotor with Quadrature Hall Encoder', sub: 'JGA25-370 + L298N · Gearbox torque multiplication & Hall A/B CPR', url: '/sensors/?item=motor_enc_dc' },

    // 96 Labs Domains
    { cat: 'Labs', title: 'Vibrations Engineering Labs (10 Experiments)', sub: 'SDOF, Tuned Mass Damper, MRE isolation, FRF, transmissibility & modal', url: '/learn/#vibrations' },
    { cat: 'Labs', title: 'Aeronautics & Propulsion Labs', sub: 'Airfoil lift/drag, wind tunnel, climb performance & stability', url: '/learn/#aero' },
    { cat: 'Labs', title: 'Control Systems Labs (PID, Bode, Root Locus)', sub: 'Step response, damping ratio & closed-loop tuning', url: '/learn/#controls' },
    { cat: 'Labs', title: 'Basic & Core Electronics Labs', sub: 'Ohm law, RC/RLC circuits, op-amps, diodes, BJTs & logic gates', url: '/learn/#core' }
  ];

  let cmdEl = null;

  function openQuickSearch() {
    if (cmdEl) {
      cmdEl.classList.add('open');
      cmdEl.querySelector('#ksCmdInput')?.focus();
      return;
    }

    cmdEl = document.createElement('div');
    cmdEl.className = 'ks-kit-backdrop';
    cmdEl.id = 'ksCmdPalette';
    cmdEl.setAttribute('role', 'dialog');
    cmdEl.setAttribute('aria-modal', 'true');
    cmdEl.setAttribute('aria-label', 'Quick search across kapushenoy.com');
    cmdEl.innerHTML = `
      <div class="ks-kit-dialog ks-cmd-dialog">
        <div class="ks-cmd-head">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="search" id="ksCmdInput" class="ks-cmd-input" placeholder="Search 150+ labs, FEM, Math, Arduino, Research, Contact…" autocomplete="off" />
          <kbd class="ks-cmd-kbd">ESC</kbd>
        </div>
        <div class="ks-cmd-cats" id="ksCmdCats">
          <button type="button" class="ks-cmd-cat active" data-cat="all">All</button>
          <button type="button" class="ks-cmd-cat" data-cat="Math">Math</button>
          <button type="button" class="ks-cmd-cat" data-cat="FEM">FEM</button>
          <button type="button" class="ks-cmd-cat" data-cat="Arduino">Arduino</button>
          <button type="button" class="ks-cmd-cat" data-cat="Sensors">Sensors</button>
          <button type="button" class="ks-cmd-cat" data-cat="Labs">Labs</button>
          <button type="button" class="ks-cmd-cat" data-cat="Action">Tools</button>
        </div>
        <div class="ks-cmd-list" id="ksCmdList" data-lenis-prevent></div>
        <div class="ks-cmd-foot caption-4">
          <span>↑↓ navigate · Enter open</span>
          <span>Cmd/Ctrl + K anywhere</span>
        </div>
      </div>`;
    document.body.appendChild(cmdEl);

    const inp = cmdEl.querySelector('#ksCmdInput');
    const list = cmdEl.querySelector('#ksCmdList');
    let activeCat = 'all';
    let selIdx = 0;
    let filtered = [];

    const close = () => cmdEl.classList.remove('open');

    const execute = (item) => {
      close();
      if (!item) return;
      if (item.act === 'pdf') printCurrentLabReport();
      else if (item.act === 'qr') openShareQR();
      else if (item.act === 'receipt') openLabReceipt();
      else if (item.act === 'passport') openPassport();
      else if (item.act === 'theme') document.getElementById('ksThemeToggle')?.click();
      else if (item.url) window.location.href = toSiteHref(item.url);
    };

    const renderList = () => {
      const q = (inp.value || '').trim().toLowerCase();
      filtered = SEARCH_INDEX.filter((it) => {
        if (activeCat !== 'all' && it.cat !== activeCat) return false;
        if (!q) return true;
        return (`${it.title} ${it.sub} ${it.cat}`).toLowerCase().includes(q);
      });
      selIdx = Math.min(selIdx, Math.max(0, filtered.length - 1));
      if (!filtered.length) {
        list.innerHTML = `<div class="ks-cmd-empty body-5">No matching labs or tools found for "${esc(inp.value)}".</div>`;
        return;
      }
      list.innerHTML = filtered.map((it, idx) => `
        <button type="button" class="ks-cmd-item ${idx === selIdx ? 'active' : ''}" data-cidx="${idx}">
          <span class="ks-cmd-badge caption-3">${esc(it.cat)}</span>
          <span class="ks-cmd-txt">
            <strong class="title-4">${esc(it.title)}</strong>
            <small class="caption-5">${esc(it.sub)}</small>
          </span>
          <span class="ks-cmd-arr" aria-hidden="true">&rarr;</span>
        </button>`).join('');
      list.querySelectorAll('.ks-cmd-item').forEach((b) => {
        b.addEventListener('click', () => execute(filtered[parseInt(b.dataset.cidx, 10)]));
      });
    };

    cmdEl.querySelectorAll('.ks-cmd-cat').forEach((b) => {
      b.addEventListener('click', () => {
        activeCat = b.dataset.cat;
        cmdEl.querySelectorAll('.ks-cmd-cat').forEach((x) => x.classList.toggle('active', x === b));
        selIdx = 0;
        renderList();
      });
    });

    inp.addEventListener('input', () => { selIdx = 0; renderList(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); selIdx = Math.min(filtered.length - 1, selIdx + 1); renderList(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selIdx = Math.max(0, selIdx - 1); renderList(); }
      else if (e.key === 'Enter') { e.preventDefault(); execute(filtered[selIdx]); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    cmdEl.addEventListener('click', (e) => { if (e.target === cmdEl) close(); });

    renderList();
    requestAnimationFrame(() => {
      cmdEl.classList.add('open');
      inp.focus();
    });
  }

  /* ==========================================================================
   * #7 KEYBOARD-ACCESSIBLE CLICK-TO-ENLARGE LIGHTBOX
   * ========================================================================== */
  function openLightbox(items, startIdx) {
    const list = (items || []).filter((x) => x && x.src);
    if (!list.length) return;
    let idx = Math.max(0, Math.min(list.length - 1, startIdx || 0));
    const prevFocus = document.activeElement;

    const old = document.getElementById('ksLightbox');
    if (old) old.remove();

    const lb = document.createElement('div');
    lb.className = 'ks-kit-backdrop ks-lb-backdrop';
    lb.id = 'ksLightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Enlarged media viewer');
    lb.innerHTML = `
      <div class="ks-lb-box">
        <div class="ks-lb-bar">
          <div>
            <strong class="title-4" id="ksLbTitle"></strong>
            <span class="caption-4" id="ksLbCount" style="margin-left:10px;color:var(--subtle);"></span>
          </div>
          <button type="button" class="ks-kit-close" id="ksLbClose" aria-label="Close lightbox">&times;</button>
        </div>
        <div class="ks-lb-stage">
          <button type="button" class="ks-lb-nav prev" id="ksLbPrev" aria-label="Previous image">&larr;</button>
          <img id="ksLbImg" class="ks-lb-img" alt="" />
          <button type="button" class="ks-lb-nav next" id="ksLbNext" aria-label="Next image">&rarr;</button>
        </div>
        <p class="body-6 ks-lb-cap" id="ksLbCap"></p>
      </div>`;
    document.body.appendChild(lb);

    const imgEl = lb.querySelector('#ksLbImg');
    const titleEl = lb.querySelector('#ksLbTitle');
    const capEl = lb.querySelector('#ksLbCap');
    const cntEl = lb.querySelector('#ksLbCount');
    const prevBtn = lb.querySelector('#ksLbPrev');
    const nextBtn = lb.querySelector('#ksLbNext');

    const render = () => {
      const it = list[idx];
      imgEl.src = it.src;
      imgEl.alt = it.title || 'Enlarged preview';
      titleEl.textContent = it.title || 'Preview';
      capEl.textContent = it.caption || '';
      capEl.hidden = !it.caption;
      cntEl.textContent = list.length > 1 ? `${idx + 1} / ${list.length}` : '';
      prevBtn.hidden = list.length <= 1;
      nextBtn.hidden = list.length <= 1;
    };
    render();
    requestAnimationFrame(() => lb.classList.add('open'));

    const close = () => {
      lb.classList.remove('open');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => {
        lb.remove();
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
      }, 200);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft' && list.length > 1) { idx = (idx - 1 + list.length) % list.length; render(); }
      else if (e.key === 'ArrowRight' && list.length > 1) { idx = (idx + 1) % list.length; render(); }
    };
    document.addEventListener('keydown', onKey);
    lb.querySelector('#ksLbClose')?.addEventListener('click', close);
    prevBtn?.addEventListener('click', () => { idx = (idx - 1 + list.length) % list.length; render(); });
    nextBtn?.addEventListener('click', () => { idx = (idx + 1) % list.length; render(); });
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  }

  function bindAutoLightbox() {
    const els = Array.from(document.querySelectorAll('[data-ks-lightbox], .ks-zoomable'));
    if (!els.length) return;
    const items = els.map((el) => ({
      src: el.getAttribute('data-ks-lightbox') || el.getAttribute('src') || '',
      title: el.getAttribute('data-ks-title') || el.getAttribute('alt') || 'Visual preview',
      caption: el.getAttribute('data-ks-caption') || ''
    }));
    els.forEach((el, i) => {
      el.style.cursor = 'zoom-in';
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.addEventListener('click', () => openLightbox(items, i));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(items, i); }
      });
    });
  }

  /* ==========================================================================
   * #8 "MY LAB PASSPORT" UNIFIED PROGRESS DRAWER
   * ========================================================================== */
  function openPassport() {
    const p = readPassport();
    const stickers = getMasteryStickers(p);
    const unlocked = stickers.filter((s) => s.unlocked).length;
    const pct = Math.round((unlocked / stickers.length) * 100);

    const old = document.getElementById('ksPassportModal');
    if (old) old.remove();

    const backdrop = document.createElement('div');
    backdrop.className = 'ks-kit-backdrop';
    backdrop.id = 'ksPassportModal';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'ksPassTitle');
    backdrop.innerHTML = `
      <div class="ks-kit-dialog ks-pass-dialog">
        <div class="ks-kit-top">
          <div>
            <div class="caption-3" style="color:var(--teal);text-transform:uppercase;letter-spacing:0.06em;">My lab passport · Zero login</div>
            <h3 class="title-2" id="ksPassTitle">Your Engineering Progress (${pct}%)</h3>
          </div>
          <button type="button" class="ks-kit-close" data-close aria-label="Close Lab Passport">&times;</button>
        </div>
        <div class="ks-pass-track"><div class="ks-pass-fill" style="width:${pct}%"></div></div>
        <div class="ks-pass-kpis">
          <div class="ks-pass-kpi"><span class="caption-4">Living Math</span><strong>${p.mathExplored.length}/24 · ${p.mathMissions.length} solved</strong></div>
          <div class="ks-pass-kpi"><span class="caption-4">FEM Studio</span><strong>${p.femSolves} solves${p.femConverged ? ' · Conv ✓' : ''}</strong></div>
          <div class="ks-pass-kpi"><span class="caption-4">Sensors &amp; Motors</span><strong>${p.sensorsExplored.length}/26 · ${p.sensorsQuizzes.length} quizzes</strong></div>
          <div class="ks-pass-kpi"><span class="caption-4">Mastery Badges</span><strong>${unlocked} of ${stickers.length}</strong></div>
        </div>
        <div class="ks-sticker-grid">
          ${stickers.map((st) => `
            <div class="ks-sticker ks-st-${st.tone} ${st.unlocked ? 'is-unlocked' : 'is-locked'}" style="--st-delay:0s;">
              <div class="ks-st-body">
                <div class="ks-st-name">${esc(st.title)}</div>
                <div class="ks-st-sub">${esc(st.sub)}</div>
              </div>
              <span class="ks-st-mark">${st.unlocked ? '✓' : '○'}</span>
            </div>`).join('')}
        </div>
        <div class="ks-kit-actions">
          <button type="button" class="ks-kit-btn" id="ksPassReset">Reset progress</button>
          <button type="button" class="ks-kit-btn" id="ksPassReceipt">Lab Receipt</button>
          <button type="button" class="ks-kit-btn primary" id="ksPassPdf">Save Passport PDF</button>
        </div>
      </div>`;
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('open'));

    const close = () => {
      backdrop.classList.remove('open');
      setTimeout(() => backdrop.remove(), 220);
    };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop || e.target.closest('[data-close]')) close(); });
    backdrop.querySelector('#ksPassReceipt')?.addEventListener('click', () => { close(); openLabReceipt(); });
    backdrop.querySelector('#ksPassPdf')?.addEventListener('click', () => printPassportReport());
    backdrop.querySelector('#ksPassReset')?.addEventListener('click', () => {
      try { localStorage.removeItem(PASSPORT_KEY); } catch (_) {}
      close();
      showToast('Local Lab Passport progress cleared.');
    });
    const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
  }

  /* ==========================================================================
   * AUTO-WIRE HEADER SEARCH, FOOTER UTILITIES, PASSPORT TELEMETRY & DEEP LINKS
   * ========================================================================== */
  function autoWireGlobalUI() {
    // 1. Track page visit in Lab Passport
    const p = window.location.pathname || '/';
    if (p.includes('/math')) recordActivity('page', '/math/');
    else if (p.includes('/fem')) recordActivity('page', '/fem/');
    else if (p.includes('/sensors')) recordActivity('page', '/sensors/');
    else if (p.includes('/arduino')) recordActivity('page', '/arduino/');
    else if (p.includes('/learn')) recordActivity('page', '/learn/');

    // 2. Global Cmd/Ctrl + K keyboard shortcut
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openQuickSearch();
      }
    });

    // 3. Inject subtle Quick-Search icon button in desktop floating header + mobile drawer
    const nav = document.querySelector('nav.site-nav');
    if (nav && !document.getElementById('ksSearchBtn')) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.id = 'ksSearchBtn';
      sBtn.className = 'ks-search-btn';
      sBtn.title = 'Quick search across kapushenoy.com (Cmd/Ctrl + K)';
      sBtn.setAttribute('aria-label', 'Quick search (Command K)');
      sBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><kbd>⌘K</kbd>';
      sBtn.addEventListener('click', openQuickSearch);
      const installBtn = document.getElementById('ksInstallBtn');
      const themeBtn = document.getElementById('ksThemeToggle');
      if (installBtn) nav.insertBefore(sBtn, installBtn);
      else if (themeBtn) nav.insertBefore(sBtn, themeBtn);
      else nav.appendChild(sBtn);
    }

    // Add Quick Search + Contact Me + Passport links inside mobile drawer if present
    const mobPanel = document.querySelector('.ks-mob-panel');
    if (mobPanel && !document.getElementById('ksMobContact')) {
      const hasContact = Array.from(mobPanel.querySelectorAll('a')).some((a) => (a.getAttribute('href') || '').includes('contact'));
      if (!hasContact) {
        const ca = document.createElement('a');
        ca.id = 'ksMobContact';
        ca.href = toSiteHref('/contact/');
        ca.textContent = 'Contact';
        const mobInst = document.getElementById('ksMobInstall');
        if (mobInst) mobPanel.insertBefore(ca, mobInst);
        else mobPanel.appendChild(ca);
      }
      const utilRow = document.createElement('div');
      utilRow.className = 'ks-mob-utils';
      utilRow.innerHTML = `
        <button type="button" class="ks-mob-util-btn" id="ksMobSearch">Search</button>
        <button type="button" class="ks-mob-util-btn" id="ksMobPass">Lab Passport</button>
        <button type="button" class="ks-mob-util-btn" id="ksMobQr">Share QR</button>`;
      mobPanel.appendChild(utilRow);
      const closeMob = () => {
        mobPanel.classList.remove('open');
        document.getElementById('ksMobToggle')?.setAttribute('aria-expanded', 'false');
      };
      utilRow.querySelector('#ksMobSearch')?.addEventListener('click', () => { closeMob(); openQuickSearch(); });
      utilRow.querySelector('#ksMobPass')?.addEventListener('click', () => { closeMob(); openPassport(); });
      utilRow.querySelector('#ksMobQr')?.addEventListener('click', () => { closeMob(); openShareQR(); });
    }

    // 4. Inject clean Contact + Studio Utility triggers in Footer across all pages
    const footerLinks = document.querySelector('.site-footer-links');
    if (footerLinks && !document.getElementById('ksFooterContact')) {
      const hasContact = Array.from(footerLinks.querySelectorAll('a')).some((a) => (a.getAttribute('href') || '').includes('contact'));
      if (!hasContact) {
        const a = document.createElement('a');
        a.id = 'ksFooterContact';
        a.href = toSiteHref('/contact/');
        a.textContent = 'Contact';
        footerLinks.appendChild(a);
      }
      const mkBtn = (id, label, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.id = id;
        b.className = 'ks-footer-util';
        b.textContent = label;
        b.addEventListener('click', fn);
        footerLinks.appendChild(b);
      };
      mkBtn('ksFooterPdf', 'Save PDF', printCurrentLabReport);
      mkBtn('ksFooterQr', 'Share QR', () => openShareQR());
      mkBtn('ksFooterPass', 'Lab Passport', openPassport);
    }

    // 5. Passive telemetry hooks for FEM & Arduino solve/run actions (zero intrusion!)
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      const id = btn.id || '';
      const txt = (btn.textContent || '').trim();
      if (p.includes('/fem')) {
        if (btn.classList.contains('wb-solve-big') || /solve/i.test(txt)) recordActivity('fem_solve', 'FEA Solve');
        if (id === 'btnWb2Conv' || id === 'btnWb3Conv') recordActivity('fem_converge', 'Mesh Convergence');
      } else if (p.includes('/arduino')) {
        if (/run|simulate/i.test(txt) || id.toLowerCase().includes('run')) {
          const curLab = document.querySelector('.ard-lab-item.active, #ardActiveLabTitle')?.textContent?.trim() || 'Arduino Circuit';
          recordActivity('arduino_run', curLab);
        }
      } else if (p.includes('/learn')) {
        if (btn.classList.contains('sublab-pill') || btn.classList.contains('core-card')) {
          recordActivity('learn_lab', txt.slice(0, 48));
        }
      }
    });

    // 6. Auto-mount floating studio utility bar on interactive studio pages (/math, /fem, /arduino, /sensors, /learn)
    if (p.includes('/math') || p.includes('/fem') || p.includes('/arduino') || p.includes('/sensors') || p.includes('/learn')) {
      if (!document.getElementById('ksStudioUtilityBar')) {
        const bar = document.createElement('div');
        bar.id = 'ksStudioUtilityBar';
        bar.className = 'ks-studio-util-bar';
        bar.setAttribute('aria-label', 'Lab export and sharing utilities');
        bar.innerHTML = `
          <button type="button" class="ks-util-pill caption-3" id="ksUtilPdf" title="Save A4 PDF Lab Report">PDF Report</button>
          <button type="button" class="ks-util-pill caption-3" id="ksUtilQr" title="Projector QR & Share Link">Share QR</button>
          <button type="button" class="ks-util-pill caption-3" id="ksUtilReceipt" title="Animated Lab Completion Receipt & Stickers">Lab Receipt</button>
          <button type="button" class="ks-util-pill caption-3" id="ksUtilPass" title="My Lab Passport & Badges">Passport</button>`;
        const target =
          document.querySelector('#studio .cat-bar') ||
          document.querySelector('.mode-bar') ||
          document.querySelector('.ard-topbar') ||
          document.querySelector('.domain-bar-wrap .domain-bar, .domain-bar') ||
          document.querySelector('main');
        if (target && target.parentElement) {
          if (target.classList.contains('mode-bar')) target.appendChild(bar);
          else target.parentElement.insertBefore(bar, target);
        }
        bar.querySelector('#ksUtilPdf')?.addEventListener('click', printCurrentLabReport);
        bar.querySelector('#ksUtilQr')?.addEventListener('click', () => openShareQR());
        bar.querySelector('#ksUtilReceipt')?.addEventListener('click', () => openLabReceipt());
        bar.querySelector('#ksUtilPass')?.addEventListener('click', openPassport);
      }
    }

    // 7. Handle clean deep-link query parameters (?lab=... on /math, ?mode=... on /fem, ?item=... on /sensors)
    try {
      const qs = new URLSearchParams(window.location.search);
      const qLab = qs.get('lab');
      const qMode = qs.get('mode');
      const qItem = qs.get('item');
      if (p.includes('/math') && qLab && window.MathStudio && typeof window.MathStudio.selectLab === 'function') {
        const isCurrent = () => typeof window.MathStudio.getActiveLabId === 'function' && window.MathStudio.getActiveLabId() === qLab;
        if (!isCurrent()) {
          setTimeout(() => {
            if (!isCurrent()) window.MathStudio.selectLab(qLab);
          }, 80);
        }
      }
      if (p.includes('/sensors') && qItem && window.SensorsStudio && typeof window.SensorsStudio.selectItem === 'function') {
        const isCurrentItem = () => typeof window.SensorsStudio.getActiveItemId === 'function' && window.SensorsStudio.getActiveItemId() === qItem;
        if (!isCurrentItem()) {
          setTimeout(() => {
            if (!isCurrentItem()) window.SensorsStudio.selectItem(qItem, { syncUrl: false, scrollToStudio: true });
          }, 80);
        }
      }
      if (p.includes('/fem') && qMode && typeof window.switchFemMode === 'function') {
        setTimeout(() => window.switchFemMode(qMode), 80);
      }
    } catch (_) {}

    bindAutoLightbox();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoWireGlobalUI);
  } else {
    autoWireGlobalUI();
  }

  return {
    generateQrSvg: QRGen.toSvg,
    printReport,
    printCurrentLabReport,
    printAcademicDossier,
    printPassportReport,
    openLabReceipt,
    openShareQR,
    mountPullCord,
    openQuickSearch,
    openLightbox,
    openPassport,
    recordActivity,
    readPassport,
    getMasteryStickers,
    triggerHaptic,
    showToast,
    copyText
  };
})();
