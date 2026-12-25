/* =========================================================================
   kapushenoy.com — Shared Science Watermark & Dropdown Behavior
   ========================================================================= */
(function () {
  // 0. Restore saved Night/Day preference immediately across all 9 pages
  try {
    const savedTheme = localStorage.getItem('ks_theme');
    if (savedTheme === 'dark') document.documentElement.dataset.theme = 'dark';
  } catch (_) {}

  // 1. Inject Top Scroll Progress Hairline + Full-Page Multi-Discipline Science Watermark
  const spectrum = document.createElement('div');
  spectrum.className = 'top-spectrum';
  spectrum.setAttribute('aria-hidden', 'true');
  spectrum.innerHTML = '<div class="top-spectrum-fill" id="ksScrollFill"></div>';

  const wm = document.createElement('div');
  wm.className = 'science-watermark';
  wm.setAttribute('aria-hidden', 'true');
  wm.innerHTML = `
    <div class="wm-aurora a1"></div>
    <div class="wm-aurora a2"></div>
    <div class="wm-aurora a3"></div>
    <canvas class="ks-bg-canvas" id="ksBgCanvas"></canvas>
    <svg viewBox="0 0 1440 960" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- 1. AERONAUTICS: Cambered Airfoil & Flowing Streamlines -->
      <g opacity="0.165" stroke="#1D4ED8" stroke-width="1.6" class="wm-drift">
        <path class="wm-flow" d="M980 95 C1060 92, 1135 55, 1235 66 C1310 75, 1365 92, 1435 104"/>
        <path class="wm-flow" d="M975 124 C1058 118, 1132 76, 1240 90 C1315 99, 1368 114, 1438 128"/>
        <path class="wm-flow" d="M982 184 C1070 184, 1152 198, 1255 186 C1330 177, 1380 170, 1440 174"/>
        <path class="wm-flow" d="M986 210 C1076 212, 1164 226, 1265 214 C1336 206, 1386 198, 1440 202"/>
        <path d="M1072 156 C1092 108, 1190 104, 1326 146 C1210 162, 1110 176, 1072 156 Z" fill="#1D4ED8" fill-opacity="0.12" stroke-width="2.1"/>
        <line x1="1182" y1="142" x2="1182" y2="54" stroke="#0D9488" stroke-width="2" stroke-dasharray="5 4"/>
        <polygon points="1182,44 1176,58 1188,58" fill="#0D9488"/>
        <text x="1192" y="64" fill="#0D9488" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" stroke="none">L = ½ρV²SC_L</text>
      </g>

      <!-- 2. VIBRATIONS & DYNAMICS: Damped Harmonic Wave + Decay Envelope -->
      <g opacity="0.16" stroke="#0D9488" stroke-width="1.6">
        <line x1="56" y1="150" x2="450" y2="150" stroke="#64748B" stroke-width="1" stroke-dasharray="4 4"/>
        <path d="M60 72 Q170 96, 280 124 T445 144" stroke="#D97706" stroke-width="1.5" stroke-dasharray="6 4"/>
        <path d="M60 228 Q170 204, 280 176 T445 156" stroke="#D97706" stroke-width="1.5" stroke-dasharray="6 4"/>
        <path class="wm-flow" d="M60 76 C76 76, 82 218, 102 218 C122 218, 128 94, 148 94 C168 94, 175 198, 196 198 C217 198, 224 112, 244 112 C264 112, 271 182, 292 182 C312 182, 320 128, 340 128 C360 128, 368 168, 388 168 C408 168, 418 140, 444 146" stroke-width="2.1"/>
        <text x="68" y="60" fill="#0D9488" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" stroke="none">m·x″ + c·x′ + k·x = 0</text>
      </g>

      <!-- 3. ATOMIC & QUANTUM SCIENCE: Rotating Orbital Rings -->
      <g opacity="0.145" stroke="#7C3AED" stroke-width="1.6" transform="translate(690, 122)">
        <g class="wm-spin-slow">
          <ellipse rx="78" ry="26" transform="rotate(28)"/>
          <ellipse rx="78" ry="26" transform="rotate(-28)"/>
          <ellipse rx="78" ry="26" transform="rotate(90)"/>
          <circle r="8" fill="#7C3AED" fill-opacity="0.32"/>
          <circle cx="67" cy="36" r="4.5" fill="#1D4ED8"/>
          <circle cx="-62" cy="40" r="4.5" fill="#0D9488"/>
          <circle cx="0" cy="-78" r="4.5" fill="#D97706"/>
        </g>
      </g>

      <!-- 4. SMART MATERIALS (MRE) & MAGNETISM -->
      <g opacity="0.15" stroke="#1D4ED8" stroke-width="1.6" transform="translate(56, 360)">
        <rect x="24" y="28" width="122" height="86" rx="8" stroke-dasharray="6 4" fill="#1D4ED8" fill-opacity="0.05"/>
        <path class="wm-flow" d="M52 8 L52 134"/><path class="wm-flow" d="M85 6 L85 136"/><path class="wm-flow" d="M118 8 L118 134"/>
        <path class="wm-flow" d="M24 22 C-14 44, -14 98, 24 120" stroke="#0284C7"/>
        <path class="wm-flow" d="M146 22 C184 44, 184 98, 146 120" stroke="#0284C7"/>
        <circle cx="52" cy="44" r="4" fill="#1D4ED8"/><circle cx="52" cy="64" r="4" fill="#1D4ED8"/><circle cx="52" cy="84" r="4" fill="#1D4ED8"/><circle cx="52" cy="100" r="4" fill="#1D4ED8"/>
        <circle cx="85" cy="44" r="4" fill="#1D4ED8"/><circle cx="85" cy="64" r="4" fill="#1D4ED8"/><circle cx="85" cy="84" r="4" fill="#1D4ED8"/><circle cx="85" cy="100" r="4" fill="#1D4ED8"/>
        <circle cx="118" cy="44" r="4" fill="#1D4ED8"/><circle cx="118" cy="64" r="4" fill="#1D4ED8"/><circle cx="118" cy="84" r="4" fill="#1D4ED8"/><circle cx="118" cy="100" r="4" fill="#1D4ED8"/>
        <text x="14" y="154" fill="#1D4ED8" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" stroke="none">MRE FIELD B(mT) → k(B)</text>
      </g>

      <!-- 5. SPACE & CUBESAT ORBITAL SCIENCE -->
      <g opacity="0.155" stroke="#0284C7" stroke-width="1.6" transform="translate(1130, 410)" class="wm-float">
        <ellipse cx="90" cy="80" rx="135" ry="42" transform="rotate(-18 90 80)" stroke-dasharray="7 5"/>
        <rect x="64" y="42" width="44" height="44" rx="4" fill="#0284C7" fill-opacity="0.11" stroke-width="2"/>
        <line x1="64" y1="42" x2="78" y2="28"/><line x1="108" y1="42" x2="122" y2="28"/><line x1="108" y1="86" x2="122" y2="72"/>
        <path d="M78 28 H122 V72"/>
        <rect x="8" y="50" width="50" height="24" rx="2"/><line x1="25" y1="50" x2="25" y2="74"/><line x1="42" y1="50" x2="42" y2="74"/>
        <rect x="114" y="50" width="50" height="24" rx="2"/><line x1="131" y1="50" x2="131" y2="74"/><line x1="148" y1="50" x2="148" y2="74"/>
        <line x1="86" y1="28" x2="86" y2="6"/><circle cx="86" cy="4" r="3" fill="#0284C7"/>
        <text x="26" y="142" fill="#0284C7" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" stroke="none">CUBESAT TELEMETRY</text>
      </g>

      <!-- 6. MECHANICAL ENGINEERING: Continuously Meshing Gears + Spring-Mass -->
      <g opacity="0.15" stroke="#D97706" stroke-width="1.6" transform="translate(68, 690)">
        <g class="wm-spin-cw">
          <circle cx="84" cy="94" r="46" stroke-dasharray="10 6" stroke-width="6"/>
          <circle cx="84" cy="94" r="32"/>
          <circle cx="84" cy="94" r="12" fill="#D97706" fill-opacity="0.16"/>
          <line x1="84" y1="62" x2="84" y2="126" stroke-width="1.3"/>
          <line x1="52" y1="94" x2="116" y2="94" stroke-width="1.3"/>
        </g>
        <g class="wm-spin-ccw">
          <circle cx="152" cy="144" r="28" stroke-dasharray="8 5" stroke-width="5"/>
          <circle cx="152" cy="144" r="18"/>
          <circle cx="152" cy="144" r="6" fill="#D97706" fill-opacity="0.20"/>
          <line x1="152" y1="126" x2="152" y2="162" stroke-width="1.2"/>
        </g>
        <line x1="230" y1="40" x2="310" y2="40" stroke="#0F172A" stroke-width="2.5"/>
        <path d="M250 40 L250 54 L240 62 L260 72 L240 82 L260 92 L240 102 L250 110 L250 124" stroke="#1D4ED8"/>
        <line x1="290" y1="40" x2="290" y2="82" stroke="#0D9488"/>
        <line x1="280" y1="82" x2="300" y2="82" stroke="#0D9488" stroke-width="2.5"/>
        <path d="M276 68 V96 H304 V68 M290 96 V124" stroke="#0D9488"/>
        <rect x="236" y="124" width="68" height="36" rx="5" fill="#1D4ED8" fill-opacity="0.10" stroke="#1D4ED8"/>
        <text x="256" y="147" fill="#1D4ED8" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" stroke="none">m, k</text>
      </g>

      <!-- 7. CHEMISTRY & LIFE SCIENCE: Molecular Hexagon Lattice + DNA Helix -->
      <g opacity="0.14" stroke="#059669" stroke-width="1.6" transform="translate(560, 740)" class="wm-float">
        <polygon points="45,10 80,30 80,70 45,90 10,70 10,30"/>
        <polygon points="115,10 150,30 150,70 115,90 80,70 80,30"/>
        <polygon points="80,70 115,90 115,130 80,150 45,130 45,90"/>
        <circle cx="45" cy="10" r="4" fill="#059669"/><circle cx="80" cy="30" r="4" fill="#059669"/>
        <circle cx="115" cy="90" r="4" fill="#059669"/><circle cx="150" cy="30" r="4" fill="#059669"/>
        <circle cx="80" cy="150" r="4" fill="#059669"/>
        <path d="M210 24 C240 52, 240 92, 210 120 C180 148, 180 168, 210 184" stroke="#0D9488" stroke-width="1.8"/>
        <path d="M258 24 C228 52, 228 92, 258 120 C288 148, 288 168, 258 184" stroke="#7C3AED" stroke-width="1.8"/>
        <line x1="216" y1="42" x2="252" y2="42" stroke="#94A3B8"/>
        <line x1="224" y1="68" x2="244" y2="68" stroke="#94A3B8"/>
        <line x1="216" y1="102" x2="252" y2="102" stroke="#94A3B8"/>
        <line x1="196" y1="142" x2="272" y2="142" stroke="#94A3B8"/>
      </g>

      <!-- 8. MATHEMATICS & FRF RESONANCE SHIFT -->
      <g opacity="0.155" stroke="#7C3AED" stroke-width="1.6" transform="translate(1030, 695)">
        <line x1="10" y1="170" x2="340" y2="170" stroke="#475569" stroke-width="1.4"/>
        <line x1="30" y1="20" x2="30" y2="184" stroke="#475569" stroke-width="1.4"/>
        <path d="M30 160 C80 156, 118 148, 138 42 C158 148, 198 156, 250 162 L330 166" stroke="#E11D48" stroke-width="2" stroke-dasharray="5 4"/>
        <path d="M30 160 C95 158, 152 154, 210 74 C242 146, 282 158, 330 165" stroke="#1D4ED8" stroke-width="2.2"/>
        <rect x="194" y="106" width="14" height="64" fill="#7C3AED" fill-opacity="0.14" stroke="none"/>
        <rect x="212" y="84" width="14" height="86" fill="#1D4ED8" fill-opacity="0.14" stroke="none"/>
        <rect x="230" y="122" width="14" height="48" fill="#0D9488" fill-opacity="0.14" stroke="none"/>
        <text x="150" y="34" fill="#E11D48" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" stroke="none">f_n(0 mT) → f_n(B)</text>
        <text x="235" y="192" fill="#7C3AED" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" stroke="none">∫ f(x)dx · FFT</text>
      </g>

      <!-- 9. SLOWLY ROTATING CENTER COMPASS CALIBRATION RINGS -->
      <g opacity="0.065" stroke="#1D4ED8" stroke-width="1.2">
        <circle class="wm-spin-slow" cx="720" cy="480" r="245" stroke-dasharray="3 9"/>
        <circle class="wm-spin-rev" cx="720" cy="480" r="320" stroke-dasharray="8 14"/>
      </g>
    </svg>
  `;

  document.body.prepend(wm);
  document.body.prepend(spectrum);

  // 2. Close any open header dropdown when clicking outside or pressing Escape
  document.addEventListener('click', (e) => {
    document.querySelectorAll('details.nav-dropdown[open]').forEach((dd) => {
      if (!dd.contains(e.target)) dd.open = false;
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('details.nav-dropdown[open]').forEach((dd) => { dd.open = false; });
    }
  });

  // 3. Auto-fill footer copyright year
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  // 4. Live 60 FPS Interactive Engineering Mesh & Harmonic Wave Canvas + Blueprint Draw
  if (!reduceMotion) {
    // 4a. Interactive FEA / Vortex-Lattice Constellation + Flowing Harmonic Ribbons
    const bgCanvas = wm.querySelector('#ksBgCanvas');
    if (bgCanvas && bgCanvas.getContext) {
      const ctx = bgCanvas.getContext('2d');
      const PALETTE = [
        [29, 78, 216],   // cobalt
        [13, 148, 136],  // teal
        [124, 58, 237],  // violet
        [217, 119, 6]    // amber
      ];
      let cw = 0, ch = 0, dpr = 1;
      let nodes = [];
      let bgTime = 0;
      const mouse = { x: -9999, y: -9999, active: false };

      function resizeBg() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cw = window.innerWidth;
        ch = window.innerHeight;
        bgCanvas.width = Math.round(cw * dpr);
        bgCanvas.height = Math.round(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = cw < 680 ? 22 : Math.min(46, Math.max(30, Math.round((cw * ch) / 30000)));
        if (nodes.length !== count) {
          nodes = Array.from({ length: count }, (_, i) => ({
            x: Math.random() * cw,
            y: Math.random() * ch,
            vx: (Math.random() - 0.5) * 0.42,
            vy: (Math.random() - 0.5) * 0.36,
            r: 1.8 + (i % 3) * 0.85,
            col: PALETTE[i % PALETTE.length],
            phase: Math.random() * Math.PI * 2
          }));
        }
      }
      resizeBg();
      window.addEventListener('resize', resizeBg, { passive: true });
      if (finePointer) {
        window.addEventListener('pointermove', (e) => {
          mouse.x = e.clientX;
          mouse.y = e.clientY;
          mouse.active = true;
        }, { passive: true });
        window.addEventListener('pointerleave', () => { mouse.active = false; });
      }

      function tickBg() {
        if (!document.hidden) {
          ctx.clearRect(0, 0, cw, ch);
          bgTime += 0.014;

          // Subtle Dual Travelling Harmonic / Aerodynamic Streamline Ribbons
          const isDark = document.documentElement.dataset.theme === 'dark';
          for (let w = 0; w < 2; w++) {
            const baseY = ch * (w === 0 ? 0.34 : 0.72);
            const amp = (w === 0 ? 22 : 18);
            const freq = (w === 0 ? 0.0042 : 0.0033);
            const spd = (w === 0 ? 1.1 : -0.85);
            ctx.beginPath();
            for (let x = 0; x <= cw; x += 18) {
              const y = baseY
                + Math.sin(x * freq + bgTime * spd) * amp
                + Math.cos(x * freq * 1.9 - bgTime * 0.65) * (amp * 0.35);
              if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = isDark
              ? (w === 0 ? 'rgba(96, 165, 250, 0.14)' : 'rgba(45, 212, 191, 0.14)')
              : (w === 0 ? 'rgba(29, 78, 216, 0.085)' : 'rgba(13, 148, 136, 0.085)');
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }

          // Update & draw physics constellation nodes + connecting FEA mesh lines
          const linkDist = cw < 680 ? 115 : 152;
          const mouseDist = 175;
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            n.x += n.vx + Math.sin(bgTime * 0.7 + n.phase) * 0.14;
            n.y += n.vy + Math.cos(bgTime * 0.6 + n.phase) * 0.12;
            if (n.x < -20) n.x = cw + 20;
            if (n.x > cw + 20) n.x = -20;
            if (n.y < -20) n.y = ch + 20;
            if (n.y > ch + 20) n.y = -20;

            // Gentle pointer field interaction
            if (mouse.active) {
              const dx = mouse.x - n.x;
              const dy = mouse.y - n.y;
              const d = Math.hypot(dx, dy);
              if (d < mouseDist && d > 1) {
                const pull = (1 - d / mouseDist);
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(mouse.x, mouse.y);
                ctx.strokeStyle = `rgba(13, 148, 136, ${(pull * 0.22).toFixed(3)})`;
                ctx.lineWidth = 1.05;
                ctx.stroke();
                n.x += (dx / d) * pull * 0.28;
                n.y += (dy / d) * pull * 0.28;
              }
            }

            for (let j = i + 1; j < nodes.length; j++) {
              const m = nodes[j];
              const dx = n.x - m.x;
              const dy = n.y - m.y;
              const d = Math.hypot(dx, dy);
              if (d < linkDist) {
                const a = (1 - d / linkDist) * 0.14;
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(m.x, m.y);
                ctx.strokeStyle = `rgba(${n.col[0]}, ${n.col[1]}, ${n.col[2]}, ${a.toFixed(3)})`;
                ctx.lineWidth = 0.9;
                ctx.stroke();
              }
            }

            const pulse = 0.55 + 0.45 * Math.sin(bgTime * 1.8 + n.phase);
            const colRgb = isDark ? [96, 165, 250] : n.col;
            ctx.fillStyle = `rgba(${colRgb[0]}, ${colRgb[1]}, ${colRgb[2]}, ${(0.20 + pulse * 0.24).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        requestAnimationFrame(tickBg);
      }
      requestAnimationFrame(tickBg);
    }

    // 4b. Blueprint SVG Line-Drawing + Subtle Scroll Parallax
    const svg = wm.querySelector('svg');
    if (svg) {
      const solidStrokes = svg.querySelectorAll('path:not([stroke-dasharray]):not(.wm-flow), line:not([stroke-dasharray]):not(.wm-flow), ellipse:not([stroke-dasharray]), polygon:not([stroke-dasharray])');
      solidStrokes.forEach((el, idx) => {
        try {
          if (typeof el.getTotalLength !== 'function') return;
          const len = el.getTotalLength();
          if (!len || !isFinite(len) || len < 8) return;
          el.style.strokeDasharray = `${len}`;
          el.style.strokeDashoffset = `${len}`;
          el.animate(
            [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
            {
              duration: 1350,
              delay: Math.min(idx * 26, 700),
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'forwards'
            }
          ).onfinish = () => {
            el.style.strokeDasharray = '';
            el.style.strokeDashoffset = '';
          };
        } catch (_) {}
      });

      // Quiet scroll parallax depth on watermark
      let pTick = false;
      window.addEventListener('scroll', () => {
        if (pTick) return;
        pTick = true;
        requestAnimationFrame(() => {
          const shift = Math.min(48, window.scrollY * 0.045);
          svg.style.transform = `translate3d(0, ${-shift.toFixed(1)}px, 0)`;
          pTick = false;
        });
      }, { passive: true });
    }
  }

  // 5. React Bits-style Micro-3D Perspective Tilt + Radial Cursor Spotlight (delegated)
  if (!reduceMotion && finePointer) {
    const TILT_SEL = '.card, .portrait-card, .lab-card, .stat-card';
    let activeCard = null;

    document.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest(TILT_SEL) : null;
      if (activeCard && activeCard !== card) {
        activeCard.style.transform = '';
        activeCard.style.setProperty('--spot-o', '0');
        activeCard = null;
      }
      if (!card) return;
      activeCard = card;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const px = (x / rect.width) - 0.5;
      const py = (y / rect.height) - 0.5;
      const maxDeg = card.classList.contains('portrait-card') ? 4.2 : 2.8;
      const rx = (-py * maxDeg * 2).toFixed(2);
      const ry = (px * maxDeg * 2).toFixed(2);
      card.style.setProperty('--mx', `${x.toFixed(1)}px`);
      card.style.setProperty('--my', `${y.toFixed(1)}px`);
      card.style.setProperty('--spot-o', '1');
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      if (activeCard) {
        activeCard.style.transform = '';
        activeCard.style.setProperty('--spot-o', '0');
        activeCard = null;
      }
    });
  }

  // 6. Smooth Spring-Eased Stat Number Counters (.stat-num)
  function animateStatCounters() {
    const nums = document.querySelectorAll('.stat-num');
    if (!nums.length) return;

    const runCounter = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = '1';
      const raw = (el.textContent || '').trim();
      const match = raw.match(/^(\d+)(.*)$/);
      if (!match) return;
      const target = parseInt(match[1], 10);
      const suffix = match[2] || '';
      if (reduceMotion || target <= 1) { el.textContent = target + suffix; return; }
      const dur = Math.min(1150, 520 + target * 7);
      const start = performance.now();
      const step = (now) => {
        const u = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - u, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (u < 1) requestAnimationFrame(step);
        else el.textContent = target + suffix;
      };
      el.textContent = '0' + suffix;
      requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            runCounter(en.target);
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.25 });
      nums.forEach((el) => io.observe(el));
    } else {
      nums.forEach(runCounter);
    }
  }

  // 7. Clean Staggered Scroll Reveals (.card, .drawer, .sec-drawer)
  function initScrollReveals() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    const targets = document.querySelectorAll('.grid > .card, .bento-grid > .card, .steps-grid > .step-card, .accordion-stack > .drawer, .lower-drawers > .sec-drawer');
    if (!targets.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('ks-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

    targets.forEach((el, i) => {
      el.classList.add('ks-reveal');
      el.style.transitionDelay = `${Math.min((i % 6) * 55, 240)}ms`;
      io.observe(el);
    });
  }

  // 8. Astryx / 21st.dev Fluid Gliding Header Nav Pill + Scroll Progress Hairline
  function initFluidNavAndScroll() {
    const header = document.querySelector('header.site-header');
    const fill = document.getElementById('ksScrollFill');
    let sTick = false;
    const syncScroll = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const frac = Math.max(0.06, Math.min(1, window.scrollY / docH));
      if (fill) fill.style.transform = `scaleX(${frac.toFixed(4)})`;
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 10);
      sTick = false;
    };
    window.addEventListener('scroll', () => {
      if (!sTick) { sTick = true; requestAnimationFrame(syncScroll); }
    }, { passive: true });
    syncScroll();

    const nav = document.querySelector('nav.site-nav');
    if (!nav || !finePointer) return;
    const links = Array.from(nav.querySelectorAll(':scope > a'));
    if (!links.length) return;
    const pill = document.createElement('span');
    pill.className = 'ks-nav-pill';
    pill.setAttribute('aria-hidden', 'true');
    nav.prepend(pill);
    nav.classList.add('ks-glide-ready');

    const moveTo = (el, show) => {
      if (!el) { pill.style.opacity = '0'; return; }
      pill.style.width = `${el.offsetWidth}px`;
      pill.style.height = `${el.offsetHeight}px`;
      pill.style.transform = `translate3d(${el.offsetLeft}px, ${el.offsetTop}px, 0)`;
      pill.style.opacity = show ? '1' : '0';
    };

    links.forEach(a => {
      a.addEventListener('mouseenter', () => {
        const isAct = Array.from(a.classList).some(c => c.startsWith('active'));
        moveTo(a, !isAct);
      });
    });
    nav.addEventListener('mouseleave', () => { pill.style.opacity = '0'; });
  }

  // 9. Fluid Spring Accordion for All <details class="drawer"> (21st.dev / WAAPI)
  function initFluidDrawers() {
    if (reduceMotion) return;
    document.addEventListener('click', (e) => {
      const sum = e.target && e.target.closest ? e.target.closest('details.drawer > summary') : null;
      if (!sum) return;
      const det = sum.parentElement;
      const body = det.querySelector(':scope > .drawer-body');
      if (!body || typeof body.animate !== 'function') return;
      if (det.dataset.animating === '1') { e.preventDefault(); return; }

      e.preventDefault();
      det.dataset.animating = '1';
      const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

      if (!det.open) {
        det.open = true;
        const targetH = body.scrollHeight;
        const anim = body.animate(
          [
            { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px' },
            { height: `${targetH}px`, opacity: 1, paddingTop: '14px', paddingBottom: '20px' }
          ],
          { duration: 320, easing: ease }
        );
        anim.onfinish = () => { det.dataset.animating = ''; };
      } else {
        const startH = body.offsetHeight;
        const anim = body.animate(
          [
            { height: `${startH}px`, opacity: 1, paddingTop: '14px', paddingBottom: '20px' },
            { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px' }
          ],
          { duration: 240, easing: ease }
        );
        anim.onfinish = () => {
          det.open = false;
          det.dataset.animating = '';
        };
      }
    });
  }

  // 10. Subtle Magnetic Pointer Pull on Primary CTAs (Unslop Tactile Micro-Motion)
  function initMagneticButtons() {
    if (reduceMotion || !finePointer) return;
    const SEL = '.btn-primary, .btn-secondary, .wb-solve-big';
    let activeBtn = null;
    document.addEventListener('pointermove', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (activeBtn && activeBtn !== btn) {
        activeBtn.style.transform = '';
        activeBtn = null;
      }
      if (!btn) return;
      activeBtn = btn;
      const r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = ((e.clientX - (r.left + r.width * 0.5)) / (r.width * 0.5)) * 2.8;
      const dy = ((e.clientY - (r.top + r.height * 0.5)) / (r.height * 0.5)) * 2.2;
      btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${(dy - 1.2).toFixed(2)}px, 0)`;
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      if (activeBtn) { activeBtn.style.transform = ''; activeBtn = null; }
    });
  }

  // 11. Lenis Inertial Smooth Scrolling (darkroomengineering/lenis via CDN, graceful fallback)
  function initLenisSmoothScroll() {
    if (reduceMotion) return;
    // Protect inner scrollable panels from being hijacked by Lenis wheel handler
    const protectScrollables = () => {
      document.querySelectorAll('.mat-scroll, .eg-selector, .nav-dropdown-panel, .qr-modal, [data-lenis-prevent]').forEach(el => {
        el.setAttribute('data-lenis-prevent', '');
      });
    };
    protectScrollables();

    const startLenis = () => {
      if (typeof window.Lenis !== 'function' || window.__ksLenis) return;
      try {
        const lenis = new window.Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.4
        });
        window.__ksLenis = lenis;
        if (window.gsap && window.ScrollTrigger) {
          lenis.on('scroll', window.ScrollTrigger.update);
        }
        // Smooth anchor links (#profile, #spaces, etc.) through Lenis
        document.addEventListener('click', (e) => {
          const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
          if (!a) return;
          const id = a.getAttribute('href');
          if (!id || id === '#') return;
          const tgt = document.querySelector(id);
          if (tgt) {
            e.preventDefault();
            lenis.scrollTo(tgt, { offset: -74 });
          }
        });
        function raf(time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      } catch (_) {}
    };

    if (typeof window.Lenis === 'function') {
      startLenis();
    } else {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js';
      s.async = true;
      s.onload = startLenis;
      s.onerror = () => {};
      document.head.appendChild(s);
    }
  }

  // 12. Site-Wide Night Mode Toggle Button (Auto-Injected in Sticky Header Across All 9 Pages)
  function initNightModeToggle() {
    const nav = document.querySelector('nav.site-nav');
    if (!nav || document.getElementById('ksThemeToggle')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ksThemeToggle';
    btn.className = 'ks-theme-btn';
    btn.setAttribute('aria-label', 'Toggle Night Mode');

    const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';

    const syncLabel = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      btn.innerHTML = dark ? `${SUN_SVG}<span>Day</span>` : `${MOON_SVG}<span>Night</span>`;
      btn.title = dark ? 'Switch to Day Mode' : 'Switch to Night Mode';
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      const tc = document.querySelector('meta[name="theme-color"]');
      if (tc) tc.setAttribute('content', dark ? '#000000' : '#FAFAFA');
    };

    btn.addEventListener('click', () => {
      const nextDark = document.documentElement.dataset.theme !== 'dark';
      if (nextDark) {
        document.documentElement.dataset.theme = 'dark';
        try { localStorage.setItem('ks_theme', 'dark'); } catch (_) {}
      } else {
        delete document.documentElement.dataset.theme;
        try { localStorage.setItem('ks_theme', 'light'); } catch (_) {}
      }
      syncLabel();
      window.dispatchEvent(new CustomEvent('ks-theme-change', { detail: { dark: nextDark } }));
    });

    syncLabel();
    nav.appendChild(btn);
  }

  // 13. B7 Animated Mobile Full-Height Drawer + B11 Word-by-Word Scroll Tagline Reveal
  function initElayaMobileAndTagline() {
    // B7: Mobile menu toggle for floating header
    const header = document.querySelector('header.site-header.floating');
    const nav = header && header.querySelector('nav.site-nav');
    if (header && nav && !document.getElementById('ksMobToggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ksMobToggle';
      btn.className = 'ks-mob-toggle';
      btn.setAttribute('aria-label', 'Toggle navigation menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<span></span><span></span>';
      nav.appendChild(btn);

      const panel = document.createElement('div');
      panel.className = 'ks-mob-panel';
      panel.setAttribute('aria-hidden', 'true');
      const links = Array.from(nav.querySelectorAll(':scope > a'));
      links.forEach((a, i) => {
        const clone = a.cloneNode(true);
        // B7 Link entrance: 60ms stagger capped at 400ms total
        clone.style.transitionDelay = `${Math.min(i * 60, 400)}ms`;
        clone.addEventListener('click', () => setOpen(false));
        panel.appendChild(clone);
      });
      document.body.appendChild(panel);

      const setOpen = (open) => {
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.setAttribute('aria-hidden', open ? 'false' : 'true');
        panel.classList.toggle('open', open);
      };
      btn.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    }

    // B11: Mandatory Word-by-Word Scroll-Driven Tagline Reveal (rAF throttled, reduced-motion safe)
    const taglines = document.querySelectorAll('[data-tagline-reveal]');
    if (!taglines.length) return;

    taglines.forEach((el) => {
      const raw = (el.textContent || '').trim();
      if (!raw) return;
      const words = raw.split(/\s+/);
      el.innerHTML = words.map(w => `<span class="tr-word">${w}</span>`).join(' ');
      const spans = Array.from(el.querySelectorAll('.tr-word'));

      if (reduceMotion) {
        spans.forEach(s => s.classList.add('lit'));
        return;
      }

      let ticking = false;
      const updateWords = () => {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        // Start lighting as top crosses 85% viewport height, complete by 32% viewport height
        const progress = Math.max(0, Math.min(1, (vh * 0.86 - rect.top) / (vh * 0.54 + rect.height * 0.4)));
        const activeCount = Math.floor(progress * (spans.length + 0.5));
        for (let i = 0; i < spans.length; i++) {
          spans[i].classList.toggle('lit', i < activeCount);
        }
        ticking = false;
      };

      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateWords);
        }
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      updateWords();
    });
  }

  // 14. Installable Chrome Web App (PWA): Service Worker + 1-Click Install UI + Offline Status
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById('ksInstallBtn');
    if (btn) {
      btn.classList.add('is-ready');
      btn.title = 'Install kapushenoy.com as a Chrome App';
    }
    const modalBtn = document.getElementById('ksPwaDirectInstall');
    if (modalBtn) modalBtn.hidden = false;
  });

  function initChromeWebApp() {
    const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;

    // 14a. Register offline-capable Service Worker at root scope & auto-refresh cleanly when upgrading an old SW
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let swRefreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swRefreshing) return;
        swRefreshing = true;
        window.location.reload();
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' })
          .then((reg) => { if (reg && typeof reg.update === 'function') reg.update().catch(() => {}); })
          .catch(() => {});
      });
    }

    // 14b. Subtle toast helper (install confirmation + offline indicator)
    const toast = document.createElement('div');
    toast.className = 'ks-pwa-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
    let toastTimer = null;
    const showToast = (msg, ms = 3800) => {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
    };

    window.addEventListener('offline', () => showToast('Offline mode active · Cached studios and labs are ready.', 4500));
    window.addEventListener('online', () => showToast('Back online · Live updates resumed.', 2600));

    if (isStandalone) {
      document.documentElement.dataset.displayMode = 'standalone';
      return;
    }

    const APP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="3"/><path d="M12 8v6"/><path d="M9.5 11.5 12 14l2.5-2.5"/><path d="M8 21h8"/></svg>';

    // 14c. Clean flat Install Guide Modal (fallback when Chrome native prompt is not active yet)
    const backdrop = document.createElement('div');
    backdrop.className = 'ks-pwa-backdrop';
    backdrop.id = 'ksAppModal';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'ksPwaTitle');
    backdrop.innerHTML = `
      <div class="ks-pwa-dialog">
        <div class="ks-pwa-top">
          <div class="ks-pwa-brand">
            <img class="ks-pwa-icon" src="/assets/icons/icon-192.png" alt="kapushenoy.com app icon" width="48" height="48">
            <div>
              <div class="title-3" id="ksPwaTitle">Install kapushenoy.com</div>
              <div class="caption-4" style="color: var(--teal);">Chrome Web App &middot; Offline Ready</div>
            </div>
          </div>
          <button type="button" class="ks-pwa-close" id="ksPwaClose" aria-label="Close install dialog">&times;</button>
        </div>
        <p class="body-5" style="color: var(--muted);">Run the 2D/3D FEM Workbench, Living Math Studio, Arduino Simulator, and 96 Engineering Labs in their own standalone desktop or mobile app window.</p>
        <div class="ks-pwa-steps">
          <div class="ks-pwa-step">
            <strong>Google Chrome (Mac, Windows &amp; Chromebook)</strong>
            <span>Click the Install App icon in the right end of Chrome's address bar, or open Chrome menu (&vellip;) &rarr; Cast, save, and share &rarr; Install page as app.</span>
          </div>
          <div class="ks-pwa-step">
            <strong>Android Chrome &amp; iPhone / iPad Safari</strong>
            <span>On Android, tap (&vellip;) &rarr; Install app. On iPhone or iPad, tap Share &rarr; Add to Home Screen.</span>
          </div>
        </div>
        <div class="ks-pwa-perks">
          <span class="ks-pwa-perk">Standalone app window</span>
          <span class="ks-pwa-perk">Dock &amp; taskbar shortcuts</span>
          <span class="ks-pwa-perk">Works offline</span>
        </div>
        <div class="ks-pwa-actions">
          <button type="button" class="ks-pwa-btn-ghost" id="ksPwaDismiss">Got it</button>
          <button type="button" class="ks-pwa-btn-main" id="ksPwaDirectInstall" hidden>Install now</button>
        </div>
      </div>`;
    document.body.appendChild(backdrop);

    const closeModal = () => backdrop.classList.remove('open');
    const openModal = () => {
      const directBtn = document.getElementById('ksPwaDirectInstall');
      if (directBtn) directBtn.hidden = !deferredInstallPrompt;
      backdrop.classList.add('open');
    };

    const triggerInstall = async () => {
      if (deferredInstallPrompt) {
        const promptEv = deferredInstallPrompt;
        deferredInstallPrompt = null;
        try {
          promptEv.prompt();
          const res = await promptEv.userChoice;
          if (res && res.outcome === 'accepted') {
            closeModal();
            showToast('Installing kapushenoy.com Chrome App…');
          }
        } catch (_) {
          openModal();
        }
      } else {
        openModal();
      }
    };

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
    document.getElementById('ksPwaClose')?.addEventListener('click', closeModal);
    document.getElementById('ksPwaDismiss')?.addEventListener('click', closeModal);
    document.getElementById('ksPwaDirectInstall')?.addEventListener('click', triggerInstall);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    // 14d. Inject compact "App" button in header nav (right before Night Mode toggle)
    const nav = document.querySelector('nav.site-nav');
    if (nav && !document.getElementById('ksInstallBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ksInstallBtn';
      btn.className = 'ks-install-btn' + (deferredInstallPrompt ? ' is-ready' : '');
      btn.innerHTML = `${APP_SVG}<span>App</span>`;
      btn.title = 'Install kapushenoy.com Chrome App';
      btn.setAttribute('aria-label', 'Install Chrome App');
      btn.addEventListener('click', triggerInstall);
      const themeBtn = document.getElementById('ksThemeToggle');
      if (themeBtn) nav.insertBefore(btn, themeBtn);
      else nav.appendChild(btn);
    }

    // 14e. Add "Install Chrome App" button inside mobile drawer + footer links
    const mobPanel = document.querySelector('.ks-mob-panel');
    if (mobPanel && !document.getElementById('ksMobInstall')) {
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.id = 'ksMobInstall';
      mBtn.className = 'ks-mob-install';
      mBtn.innerHTML = `${APP_SVG}<span>Install Chrome App</span>`;
      mBtn.addEventListener('click', () => {
        mobPanel.classList.remove('open');
        const toggle = document.getElementById('ksMobToggle');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
        triggerInstall();
      });
      mobPanel.appendChild(mBtn);
    }

    const footerLinks = document.querySelector('.site-footer-links');
    if (footerLinks && !document.getElementById('ksFooterInstall')) {
      const fBtn = document.createElement('button');
      fBtn.type = 'button';
      fBtn.id = 'ksFooterInstall';
      fBtn.className = 'ks-footer-install';
      fBtn.textContent = 'Install App';
      fBtn.addEventListener('click', triggerInstall);
      footerLinks.appendChild(fBtn);
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      closeModal();
      document.getElementById('ksInstallBtn')?.remove();
      document.getElementById('ksMobInstall')?.remove();
      document.getElementById('ksFooterInstall')?.remove();
      showToast('kapushenoy.com installed! Launch it anytime from your Dock or Chrome Apps.', 5000);
    });
  }

  // 15. Auto-Load Shared Studio Kit (PDF Reports, Lab Receipts, Projector QR, Cmd+K Search, Lightbox, Passport)
  function loadStudioKit() {
    if (window.KSKit || document.getElementById('ksStudioKitScript')) return;
    try {
      const scripts = document.querySelectorAll('script[src]');
      let base = './assets/';
      for (let i = 0; i < scripts.length; i++) {
        const src = scripts[i].getAttribute('src') || '';
        if (src.includes('theme.js')) {
          base = src.replace(/theme\.js.*$/, '');
          break;
        }
      }
      const s = document.createElement('script');
      s.id = 'ksStudioKitScript';
      s.src = base + 'studio-kit.js';
      s.defer = true;
      document.head.appendChild(s);
    } catch (_) {}
  }

  function bootAll() {
    animateStatCounters();
    initScrollReveals();
    initFluidNavAndScroll();
    initFluidDrawers();
    initMagneticButtons();
    initLenisSmoothScroll();
    initNightModeToggle();
    initElayaMobileAndTagline();
    initChromeWebApp();
    loadStudioKit();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAll);
  } else {
    bootAll();
  }
})();
