/* ============================================================================
 * kapushenoy.com/sensors — Interactive Sensors, Motors & Datasheet Lab Engine
 * Consumes shared contracts:
 *   - window.SensorsDataAnalog.ITEMS  (10 Analog Sensors)
 *   - window.SensorsDataDigital.ITEMS (10 Digital & Bus Sensors)
 *   - window.MotorsData.ITEMS         (6 Electric Motors)
 *   - window.MotorsData.DATASHEET_GUIDE (8 Interactive Datasheet Rules)
 *   - window.MotorsData.PRIMER_MODES    (4 Beginner Signal Modes)
 *   - window.SensorsCanvas.drawPrimerSignal / drawCircuitAndGraph
 * ============================================================================ */

window.SensorsStudio = (function () {
  'use strict';

  const STORAGE_KEY = 'ks_sensors_progress_v1';
  const REDUCE_MOTION = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const PRIMER_FALLBACK = [
    {
      id: 'analog',
      label: 'Analog + 10-bit ADC',
      summary: 'Analog sensors output a smooth continuous voltage between 0 V and 5 V. The Arduino UNO 10-bit ADC slices that range into 1024 integer steps (0 to 1023).',
      equation: 'ADC = round((V_in / 5.0) * 1023)   |   V_in = ADC * (5.0 / 1023)',
      keyTakeaway: 'Every 1 step on an Arduino UNO analog pin equals 4.88 mV. Small signals need an amplifier or lower reference voltage.'
    },
    {
      id: 'digital',
      label: 'Digital HIGH/LOW + Pull-Up',
      summary: 'Digital pins recognize only two logic states: LOW (below 1.5 V) and HIGH (above 3.0 V). An unconnected pin floats and picks up electrical noise.',
      equation: 'LOW < 0.3 * Vcc (1.5 V)   |   HIGH > 0.6 * Vcc (3.0 V)',
      keyTakeaway: 'Always wire a 10 kOhm pull-up or pull-down resistor (or enable INPUT_PULLUP) on switches and open-collector sensors.'
    },
    {
      id: 'pwm',
      label: 'PWM Duty Cycle (Motor/LED)',
      summary: 'Arduino UNO has no true DAC. Instead, PWM switches 5 V rapidly ON and OFF so motors and LEDs respond to the average voltage set by duty cycle.',
      equation: 'V_avg = V_cc * (Duty / 100%)   |   analogWrite(pin, 0..255)',
      keyTakeaway: 'PWM delivers full torque pulses with very low heat loss in a MOSFET or H-bridge compared to dropping voltage with a resistor.'
    },
    {
      id: 'bus',
      label: 'Digital Bus (I2C / 1-Wire)',
      summary: 'Smart sensors digitize inside the chip and transmit binary bytes over shared wires using clocked frames (I2C SDA/SCL) or timed pulses (1-Wire).',
      equation: 'I2C Frame: START -> 7-bit Addr + R/W -> ACK -> 8-bit Data -> STOP',
      keyTakeaway: 'Multiple I2C chips share A4 (SDA) and A5 (SCL) as long as each chip has a unique 7-bit address and bus pull-up resistors.'
    }
  ];

  const state = {
    items: [],
    itemsById: Object.create(null),
    primerModes: [],
    guideCards: [],

    // Primer state
    primerMode: 'analog',
    primerPaused: false,
    primerParams: {
      voltage: 2.5,
      duty: 50,
      freq: 2.0,
      pullup: true
    },

    // Datasheet guide state
    activeGuideIdx: 0,

    // Studio workbench state
    activeCategory: 'all',
    searchQuery: '',
    activeItemId: null,
    itemParams: Object.create(null),
    lastEval: null,
    selectedSpecIdx: 0,
    activeDockTab: 'theory',
    dockShowAll: false,
    canvasPaused: false,
    focusView: false,

    // Modal state
    modalCategory: 'all',
    modalQuery: '',
    modalPrevFocus: null,

    // Animation loop state
    rafId: null,
    simTime: 0,
    lastFrameMs: 0,

    // Persisted mastery progress
    progress: {
      explored: [],
      quizzes: []
    },
    quizAnswers: Object.create(null)
  };

  /* ---------- Utility Helpers ---------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isDark() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function itemCategoryKey(item) {
    if (!item) return 'analog';
    if (item.kind === 'motor' || item.signalType === 'motor') return 'motor';
    if (item.signalType === 'analog') return 'analog';
    return 'digital';
  }

  function signalLabel(item) {
    if (!item) return '';
    if (item.kind === 'motor' || item.signalType === 'motor') return 'Motor & Driver';
    const map = {
      analog: 'Analog Sensor',
      digital: 'Digital Sensor',
      i2c: 'I2C Bus Sensor',
      onewire: '1-Wire Sensor',
      pwm: 'PWM Sensor'
    };
    return map[item.signalType] || 'Sensor';
  }

  function formatControlVal(ctrl, val) {
    const n = Number(val);
    if (!isFinite(n)) return '--';
    const step = Number(ctrl.step) || 1;
    const dec = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
    const unit = ctrl.unit ? ' ' + ctrl.unit : '';
    return n.toFixed(dec) + unit;
  }

  /* ---------- Progress Persistence ---------- */
  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      state.progress = {
        explored: Array.isArray(raw.explored) ? Array.from(new Set(raw.explored)) : [],
        quizzes: Array.isArray(raw.quizzes) ? Array.from(new Set(raw.quizzes)) : []
      };
    } catch (_) {
      state.progress = { explored: [], quizzes: [] };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch (_) {}
  }

  function markExplored(id) {
    if (!id) return;
    if (!state.progress.explored.includes(id)) {
      state.progress.explored.push(id);
      saveProgress();
    }
    if (window.KSKit && typeof window.KSKit.recordActivity === 'function') {
      const item = state.itemsById[id];
      window.KSKit.recordActivity('sensor_lab', item ? item.name : id);
    }
  }

  function markQuizPassed(id) {
    if (!id) return;
    if (!state.progress.quizzes.includes(id)) {
      state.progress.quizzes.push(id);
      saveProgress();
    }
    if (window.KSKit && typeof window.KSKit.recordActivity === 'function') {
      const item = state.itemsById[id];
      window.KSKit.recordActivity('sensor_quiz', item ? item.name : id);
    }
  }

  function updateMasteryUI() {
    const total = state.items.length || 26;
    const exploredCount = state.progress.explored.filter((id) => Boolean(state.itemsById[id])).length;
    const quizCount = state.progress.quizzes.filter((id) => Boolean(state.itemsById[id])).length;
    const pct = Math.round(((exploredCount * 0.4 + quizCount * 0.6) / Math.max(1, total)) * 100);

    const textEl = document.getElementById('masteryProgressText');
    const fillEl = document.getElementById('masteryProgressFill');
    if (textEl) {
      textEl.textContent = `${exploredCount} of ${total} explored · ${quizCount} of ${total} quizzes passed`;
    }
    if (fillEl) {
      fillEl.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    }

    const active = state.itemsById[state.activeItemId];
    const dot = document.getElementById('dockQuizDot');
    if (dot) {
      dot.classList.toggle('is-solved', Boolean(active && state.progress.quizzes.includes(active.id)));
    }
  }

  /* ---------- Collect Data From Sibling Modules ---------- */
  function loadCatalogData() {
    const analog = (window.SensorsDataAnalog && Array.isArray(window.SensorsDataAnalog.ITEMS))
      ? window.SensorsDataAnalog.ITEMS
      : [];
    const digital = (window.SensorsDataDigital && Array.isArray(window.SensorsDataDigital.ITEMS))
      ? window.SensorsDataDigital.ITEMS
      : [];
    const motors = (window.MotorsData && Array.isArray(window.MotorsData.ITEMS))
      ? window.MotorsData.ITEMS
      : [];

    state.items = [].concat(analog, digital, motors).filter((it) => it && it.id);
    state.itemsById = Object.create(null);
    state.items.forEach((it) => {
      state.itemsById[it.id] = it;
    });

    state.primerModes = (window.MotorsData && Array.isArray(window.MotorsData.PRIMER_MODES) && window.MotorsData.PRIMER_MODES.length)
      ? window.MotorsData.PRIMER_MODES
      : PRIMER_FALLBACK;

    state.guideCards = (window.MotorsData && Array.isArray(window.MotorsData.DATASHEET_GUIDE))
      ? window.MotorsData.DATASHEET_GUIDE
      : [];

    // Update filter tab counts dynamically to match loaded items
    const catBar = document.getElementById('sensorCatBar');
    if (catBar) {
      const nAll = state.items.length;
      const nAn = analog.length;
      const nDig = digital.length;
      const nMot = motors.length;
      const setTxt = (sel, txt) => {
        const el = catBar.querySelector(sel);
        if (el) el.textContent = txt;
      };
      setTxt('[data-cat="all"]', `All ${nAll}`);
      setTxt('[data-cat="analog"]', `Analog Sensors (${nAn})`);
      setTxt('[data-cat="digital"]', `Digital & Bus (${nDig})`);
      setTxt('[data-cat="motor"]', `Motors & Drivers (${nMot})`);
    }
  }

  /* ---------- SECTION 1: SIGNAL FOUNDATIONS PRIMER ---------- */
  function renderPrimerTabs() {
    const host = document.getElementById('primerModeTabs');
    if (!host) return;
    host.innerHTML = state.primerModes.map((m) => `
      <button type="button" role="tab" class="primer-mode-btn ${m.id === state.primerMode ? 'active' : ''}" data-pmode="${esc(m.id)}" aria-selected="${m.id === state.primerMode ? 'true' : 'false'}">
        ${esc(m.label)}
      </button>
    `).join('');

    host.querySelectorAll('.primer-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setPrimerMode(btn.dataset.pmode));
    });
  }

  function updatePrimerCopyAndControls() {
    const modeObj = state.primerModes.find((m) => m.id === state.primerMode) || state.primerModes[0];
    if (!modeObj) return;

    const sumEl = document.getElementById('primerSummary');
    const eqEl = document.getElementById('primerEquation');
    const tkEl = document.getElementById('primerTakeaway');
    const badgeEl = document.getElementById('primerModeBadge');

    if (badgeEl) badgeEl.textContent = `Live Scope · ${modeObj.label}`;
    if (sumEl) sumEl.textContent = modeObj.summary || '';
    if (eqEl) eqEl.textContent = modeObj.equation || '';
    if (tkEl) tkEl.textContent = modeObj.keyTakeaway || '';

    // Highlight relevant controls cleanly per mode
    const row = document.getElementById('primerControlsRow');
    if (row) {
      const showMap = {
        analog:  { voltage: true,  duty: false, freq: true,  pullup: false },
        digital: { voltage: true,  duty: false, freq: true,  pullup: true  },
        pwm:     { voltage: false, duty: true,  freq: true,  pullup: false },
        bus:     { voltage: false, duty: false, freq: true,  pullup: true  }
      };
      const vis = showMap[state.primerMode] || { voltage: true, duty: true, freq: true, pullup: false };
      row.querySelectorAll('[data-pctrl]').forEach((box) => {
        const key = box.getAttribute('data-pctrl');
        box.hidden = !vis[key];
      });
    }

    updatePrimerReadout();
  }

  function updatePrimerReadout() {
    const p = state.primerParams;
    const vEl = document.getElementById('primerVoltageVal');
    const dEl = document.getElementById('primerDutyVal');
    const fEl = document.getElementById('primerFreqVal');
    const puEl = document.getElementById('primerPullupVal');
    const liveEl = document.getElementById('primerLiveReadout');

    if (vEl) vEl.textContent = `${p.voltage.toFixed(2)} V`;
    if (dEl) dEl.textContent = `${Math.round(p.duty)}%`;
    if (fEl) fEl.textContent = `${p.freq.toFixed(1)} Hz`;
    if (puEl) puEl.textContent = p.pullup ? '10kΩ Pull-Up ON' : 'Floating Pin Hazard';

    if (liveEl) {
      if (state.primerMode === 'analog') {
        const adc = Math.round((p.voltage / 5.0) * 1023);
        const quantV = (adc / 1023) * 5.0;
        liveEl.textContent = `V_in = ${p.voltage.toFixed(2)} V · 10-bit ADC = ${adc} / 1023 · Quantized = ${quantV.toFixed(3)} V`;
      } else if (state.primerMode === 'digital') {
        const logic = !p.pullup ? 'FLOATING (NOISE)' : (p.voltage >= 3.0 ? 'HIGH (1)' : p.voltage <= 1.5 ? 'LOW (0)' : 'UNDEFINED BAND');
        liveEl.textContent = `Pin = ${p.voltage.toFixed(2)} V · State: ${logic} · Pull-Up: ${p.pullup ? 'Enabled' : 'Open'}`;
      } else if (state.primerMode === 'pwm') {
        const vAvg = 5.0 * (p.duty / 100);
        const pwmByte = Math.round((p.duty / 100) * 255);
        liveEl.textContent = `Duty = ${Math.round(p.duty)}% · analogWrite(${pwmByte}) · V_avg = ${vAvg.toFixed(2)} V`;
      } else {
        liveEl.textContent = `I2C Addr 0x68 · Clock ${p.freq.toFixed(1)}x · Pull-Up: ${p.pullup ? '4.7kΩ Healthy' : 'Missing (Bus Stuck)'}`;
      }
    }
  }

  function setPrimerMode(modeId) {
    if (!state.primerModes.some((m) => m.id === modeId)) return;
    state.primerMode = modeId;
    document.querySelectorAll('#primerModeTabs .primer-mode-btn').forEach((b) => {
      const act = b.dataset.pmode === modeId;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    updatePrimerCopyAndControls();
    drawPrimerFrame();
  }

  function bindPrimerControls() {
    const vIn = document.getElementById('primerVoltage');
    const dIn = document.getElementById('primerDuty');
    const fIn = document.getElementById('primerFreq');
    const puBtn = document.getElementById('btnPrimerPullup');
    const pauseBtn = document.getElementById('btnPrimerPause');

    if (vIn) {
      vIn.addEventListener('input', () => {
        state.primerParams.voltage = parseFloat(vIn.value) || 0;
        updatePrimerReadout();
        drawPrimerFrame();
      });
    }
    if (dIn) {
      dIn.addEventListener('input', () => {
        state.primerParams.duty = parseFloat(dIn.value) || 0;
        updatePrimerReadout();
        drawPrimerFrame();
      });
    }
    if (fIn) {
      fIn.addEventListener('input', () => {
        state.primerParams.freq = parseFloat(fIn.value) || 1;
        updatePrimerReadout();
        drawPrimerFrame();
      });
    }
    if (puBtn) {
      puBtn.addEventListener('click', () => {
        state.primerParams.pullup = !state.primerParams.pullup;
        puBtn.classList.toggle('active', state.primerParams.pullup);
        puBtn.setAttribute('aria-pressed', state.primerParams.pullup ? 'true' : 'false');
        updatePrimerReadout();
        drawPrimerFrame();
      });
    }
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        state.primerPaused = !state.primerPaused;
        pauseBtn.textContent = state.primerPaused ? 'Resume trace' : 'Pause trace';
        pauseBtn.setAttribute('aria-pressed', state.primerPaused ? 'true' : 'false');
        pauseBtn.classList.toggle('active', state.primerPaused);
      });
    }
  }

  function setupHiDpiCanvas(canvas, logicalW, logicalH) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(logicalW * dpr);
    const targetH = Math.round(logicalH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function drawPrimerFrame() {
    const cv = document.getElementById('primerSignalCanvas');
    if (!cv) return;
    const W = 840;
    const H = 210;
    const ctx = setupHiDpiCanvas(cv, W, H);
    if (!ctx) return;

    const dark = isDark();
    const params = {
      voltage: state.primerParams.voltage,
      duty: state.primerParams.duty,
      freq: state.primerParams.freq,
      pullup: state.primerParams.pullup,
      pullUp: state.primerParams.pullup,
      floating: !state.primerParams.pullup
    };

    if (window.SensorsCanvas && typeof window.SensorsCanvas.drawPrimerSignal === 'function') {
      try {
        window.SensorsCanvas.drawPrimerSignal(ctx, W, H, state.primerMode, params, state.simTime, dark);
        return;
      } catch (_) {}
    }

    // Defensive fallback if canvas renderer is still loading
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = dark ? '#000000' : '#F4F4F5';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = dark ? '#A1A1AA' : '#52525B';
    ctx.font = '600 13px "Geist Mono", monospace';
    ctx.fillText('Signal visualizer ready — awaiting sensors-canvas.js renderer.', 24, H / 2);
  }

  /* ---------- SECTION 2: INTERACTIVE DATASHEET GUIDE ---------- */
  function renderTextOrList(val) {
    if (Array.isArray(val)) {
      return `<ul class="guide-detail-list">${val.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>`;
    }
    return `<p>${esc(val || '')}</p>`;
  }

  function renderDatasheetGuideGrid() {
    const grid = document.getElementById('datasheetGuideGrid');
    if (!grid) return;
    if (!state.guideCards.length) {
      grid.innerHTML = '<div class="empty-state body-6">Datasheet guide modules are loading.</div>';
      return;
    }

    grid.innerHTML = state.guideCards.map((card, idx) => `
      <button type="button" role="tab" class="guide-card-btn ${idx === state.activeGuideIdx ? 'active' : ''}" data-gidx="${idx}" aria-selected="${idx === state.activeGuideIdx ? 'true' : 'false'}">
        <div class="guide-card-top">
          <span class="caption-3 guide-card-num">${esc(card.num || String(idx + 1).padStart(2, '0'))}</span>
          <span class="caption-4 guide-card-tag">${esc(card.badge || '')}</span>
        </div>
        <strong class="title-4 guide-card-title">${esc(card.title || '')}</strong>
      </button>
    `).join('');

    grid.querySelectorAll('.guide-card-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectGuideCard(parseInt(btn.dataset.gidx, 10)));
    });
  }

  function selectGuideCard(idx) {
    if (!state.guideCards.length) return;
    const total = state.guideCards.length;
    state.activeGuideIdx = ((idx % total) + total) % total;
    const card = state.guideCards[state.activeGuideIdx];

    document.querySelectorAll('#datasheetGuideGrid .guide-card-btn').forEach((btn, i) => {
      const act = i === state.activeGuideIdx;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', act ? 'true' : 'false');
    });

    const stepBadge = document.getElementById('guideStepBadge');
    const badgeEl = document.getElementById('guideInspBadge');
    const titleEl = document.getElementById('guideInspTitle');
    const sumEl = document.getElementById('guideInspSummary');
    const exBox = document.getElementById('guideExampleBox');
    const exBody = document.getElementById('guideExampleBody');
    const lookEl = document.getElementById('guideInspLookFor');
    const flagEl = document.getElementById('guideInspRedFlag');
    const walkEl = document.getElementById('guideInspWalkthrough');

    if (stepBadge) stepBadge.textContent = `Rule ${card.num || String(state.activeGuideIdx + 1).padStart(2, '0')} of ${String(total).padStart(2, '0')}`;
    if (badgeEl) badgeEl.textContent = `${card.num || ''} · ${card.badge || 'Datasheet Section'}`;
    if (titleEl) titleEl.textContent = card.title || '';
    if (sumEl) sumEl.textContent = card.summary || '';

    if (exBox && exBody) {
      const rows = Array.isArray(card.exampleRow)
        ? card.exampleRow
        : (card.exampleRow ? [card.exampleRow] : []);
      exBox.hidden = !rows.length;
      exBody.innerHTML = rows.map((r) => `
        <tr>
          <td><strong>${esc(r.param || '--')}</strong></td>
          <td class="mono-cell">${esc(r.min != null ? r.min : '--')}</td>
          <td class="mono-cell">${esc(r.typ != null ? r.typ : '--')}</td>
          <td class="mono-cell">${esc(r.max != null ? r.max : '--')}</td>
          <td class="col-abs-val">${esc(r.absMax != null ? r.absMax : '--')}</td>
        </tr>
      `).join('');
    }

    if (lookEl) lookEl.innerHTML = renderTextOrList(card.whatToLookFor);
    if (flagEl) flagEl.innerHTML = renderTextOrList(card.redFlag);
    if (walkEl) walkEl.innerHTML = renderTextOrList(card.walkthrough);
  }

  function bindGuidePager() {
    document.getElementById('btnGuidePrev')?.addEventListener('click', () => selectGuideCard(state.activeGuideIdx - 1));
    document.getElementById('btnGuideNext')?.addEventListener('click', () => selectGuideCard(state.activeGuideIdx + 1));
  }

  /* ---------- SECTION 3: 26-MODULE STUDIO FILTERING & SIDEBAR ---------- */
  function filterItems(category, query) {
    const q = (query || '').trim().toLowerCase();
    return state.items.filter((it) => {
      if (category !== 'all' && itemCategoryKey(it) !== category) return false;
      if (!q) return true;
      const hay = [
        it.num,
        it.id,
        it.name,
        it.partNo,
        it.tagline,
        it.badge,
        it.domain,
        it.signalType,
        it.datasheet && it.datasheet.manufacturer
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderSidebarList() {
    const listEl = document.getElementById('sensorList');
    const countEl = document.getElementById('sensorMatchCount');
    if (!listEl) return;

    const matches = filterItems(state.activeCategory, state.searchQuery);
    if (countEl) {
      countEl.textContent = `${matches.length} of ${state.items.length} modules`;
    }

    if (!matches.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p class="body-6">No sensors or motors match "${esc(state.searchQuery)}".</p>
          <button type="button" class="btn btn-sm" id="btnClearSidebarSearch">Reset filter</button>
        </div>`;
      listEl.querySelector('#btnClearSidebarSearch')?.addEventListener('click', () => {
        state.searchQuery = '';
        state.activeCategory = 'all';
        const inp = document.getElementById('sensorSearch');
        if (inp) inp.value = '';
        syncCategoryTabs();
        renderSidebarList();
      });
      return;
    }

    listEl.innerHTML = matches.map((it) => {
      const act = it.id === state.activeItemId;
      const mastered = state.progress.quizzes.includes(it.id);
      return `
        <button type="button" class="sensor-nav-btn ${act ? 'active' : ''} ${mastered ? 'is-mastered' : ''}" data-item-id="${esc(it.id)}" aria-current="${act ? 'true' : 'false'}">
          <span class="caption-3 sensor-num">${esc(it.num || '')}</span>
          <span class="sensor-nav-meta">
            <span class="sensor-nav-title-row">
              <strong class="title-4 sensor-nav-title">${esc(it.name)}</strong>
              ${mastered ? '<span class="caption-3 sensor-nav-check" title="Datasheet quiz passed">&#10003;</span>' : ''}
            </span>
            <small class="caption-5 sensor-nav-sub">${esc(it.partNo || signalLabel(it))}</small>
          </span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.sensor-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectItem(btn.dataset.itemId, { syncUrl: true }));
    });
  }

  function syncCategoryTabs() {
    document.querySelectorAll('#sensorCatBar .cat-pill').forEach((pill) => {
      const act = pill.dataset.cat === state.activeCategory;
      pill.classList.toggle('active', act);
      pill.setAttribute('aria-selected', act ? 'true' : 'false');
    });
  }

  /* ---------- WORKBENCH EVALUATION & LIVE UPDATES ---------- */
  function getDefaultParams(item) {
    const p = {};
    (item && item.controls || []).forEach((c) => {
      p[c.key] = Number(c.default);
    });
    return p;
  }

  function getActiveParams(item) {
    if (!item) return {};
    if (!state.itemParams[item.id]) {
      state.itemParams[item.id] = getDefaultParams(item);
    }
    return state.itemParams[item.id];
  }

  function safeEvaluate(item, params) {
    if (!item || typeof item.evaluate !== 'function') {
      return {
        primaryReadout: '--',
        secondaryReadout: '',
        metrics: [],
        danger: null,
        warn: null,
        graphType: 'transfer',
        graphMeta: null,
        animState: { norm: 0.5, active: true }
      };
    }
    try {
      const res = item.evaluate(params);
      if (res && typeof res === 'object') return res;
    } catch (_) {}
    return {
      primaryReadout: '--',
      secondaryReadout: '',
      metrics: [],
      danger: null,
      warn: null,
      graphType: 'transfer',
      graphMeta: null,
      animState: { norm: 0.5, active: true }
    };
  }

  function updateAlertAndTelemetry() {
    const item = state.itemsById[state.activeItemId];
    if (!item) return;
    const params = getActiveParams(item);
    const res = safeEvaluate(item, params);
    state.lastEval = res;

    // Top readouts
    const priEl = document.getElementById('stagePrimaryReadout');
    const secEl = document.getElementById('stageSecondaryReadout');
    if (priEl) priEl.textContent = res.primaryReadout || '--';
    if (secEl) {
      secEl.textContent = res.secondaryReadout || '';
      secEl.hidden = !res.secondaryReadout;
    }

    // Datasheet Red-Flag Danger / Warning Banner
    const alertEl = document.getElementById('stageAlertBanner');
    const kindEl = document.getElementById('stageAlertKind');
    const txtEl = document.getElementById('stageAlertText');
    if (alertEl && kindEl && txtEl) {
      if (res.danger) {
        alertEl.hidden = false;
        alertEl.classList.remove('is-warn');
        kindEl.textContent = 'Datasheet Red Flag · Absolute Limit Exceeded';
        txtEl.textContent = res.danger;
      } else if (res.warn) {
        alertEl.hidden = false;
        alertEl.classList.add('is-warn');
        kindEl.textContent = 'Datasheet Caution · Approaching Operating Limit';
        txtEl.textContent = res.warn;
      } else {
        alertEl.hidden = true;
      }
    }

    // Telemetry cards
    const grid = document.getElementById('telemetryGrid');
    if (grid) {
      const metrics = Array.isArray(res.metrics) ? res.metrics : [];
      grid.innerHTML = metrics.map((m) => {
        const tone = m.tone ? `tone-${esc(m.tone)}` : '';
        return `
          <div class="telemetry-card ${tone}">
            <span class="caption-4 telemetry-lbl">${esc(m.label || '')}</span>
            <strong class="telemetry-val">${esc(m.val != null ? m.val : '--')}</strong>
          </div>`;
      }).join('');
    }

    // Live Serial Monitor output preview in Tab 3
    const serEl = document.getElementById('liveSerialPreview');
    if (serEl) {
      const lines = [
        `[${item.partNo || item.name}] Live Bench Output`,
        `> Primary: ${res.primaryReadout || '--'}`
      ];
      if (res.secondaryReadout) lines.push(`> Status : ${res.secondaryReadout}`);
      (res.metrics || []).slice(0, 4).forEach((m) => {
        lines.push(`> ${m.label}: ${m.val}`);
      });
      if (res.danger) lines.push(`! DATASHEET DANGER: ${res.danger}`);
      else if (res.warn) lines.push(`! DATASHEET WARN  : ${res.warn}`);
      serEl.textContent = lines.join('\n');
    }

    drawCircuitFrame();
  }

  function drawCircuitFrame() {
    const cv = document.getElementById('sensorCircuitCanvas');
    if (!cv) return;
    const W = 900;
    const H = 440;
    const ctx = setupHiDpiCanvas(cv, W, H);
    if (!ctx) return;

    const item = state.itemsById[state.activeItemId];
    const dark = isDark();

    if (item && window.SensorsCanvas && typeof window.SensorsCanvas.drawCircuitAndGraph === 'function') {
      try {
        const params = getActiveParams(item);
        const evalRes = state.lastEval || safeEvaluate(item, params);
        window.SensorsCanvas.drawCircuitAndGraph(ctx, W, H, item, params, evalRes, state.simTime, dark);
        return;
      } catch (_) {}
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = dark ? '#000000' : '#EEF2F6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = dark ? '#A1A1AA' : '#52525B';
    ctx.font = '600 14px "Geist Mono", monospace';
    ctx.fillText(item ? `Circuit canvas ready for ${item.name}` : 'Loading 26 hardware modules...', 28, H / 2);
  }

  function renderStimulusControls(item) {
    const grid = document.getElementById('controlsGrid');
    if (!grid) return;
    const params = getActiveParams(item);
    const controls = Array.isArray(item.controls) ? item.controls : [];

    grid.innerHTML = controls.map((c) => {
      const val = params[c.key] != null ? params[c.key] : c.default;
      const inputId = `ctrl_${item.id}_${c.key}`;
      return `
        <div class="slider-item">
          <div class="slider-top caption-4">
            <label for="${esc(inputId)}">${esc(c.label)}</label>
            <code data-ctrl-val="${esc(c.key)}">${esc(formatControlVal(c, val))}</code>
          </div>
          <input type="range" id="${esc(inputId)}" data-ctrl-key="${esc(c.key)}" min="${esc(c.min)}" max="${esc(c.max)}" step="${esc(c.step)}" value="${esc(val)}">
        </div>`;
    }).join('');

    grid.querySelectorAll('input[type="range"]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.ctrlKey;
        const ctrl = controls.find((c) => c.key === key);
        const nextVal = parseFloat(inp.value);
        params[key] = isFinite(nextVal) ? nextVal : 0;
        const valEl = grid.querySelector(`[data-ctrl-val="${key}"]`);
        if (valEl && ctrl) valEl.textContent = formatControlVal(ctrl, params[key]);
        updateAlertAndTelemetry();
      });
    });
  }

  /* ---------- TAB 1: THEORY & CIRCUIT ---------- */
  function renderTheoryTab(item) {
    const th = item.theory || {};
    const cir = item.circuit || {};

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val || '';
    };

    set('theoryBeginner', th.beginner);
    set('theoryMechanism', th.mechanism);
    set('theoryEquation', th.equation);
    set('theoryEquationNote', th.equationNote);
    set('wiringSummaryText', cir.wiringSummary);

    const metaGrid = document.getElementById('wiringMetaGrid');
    if (metaGrid) {
      const cards = [
        { k: 'Controller', v: cir.board || 'Arduino UNO R3' },
        { k: 'Supply rail', v: cir.supply || '5V DC' },
        { k: 'Interface pin', v: cir.interfacePin || '--' },
        { k: 'Driver or external parts', v: cir.driverOrExternal || 'Direct connection' }
      ];
      metaGrid.innerHTML = cards.map((c) => `
        <div class="wiring-meta-item">
          <span class="caption-4">${esc(c.k)}</span>
          <strong class="title-4">${esc(c.v)}</strong>
        </div>
      `).join('');
    }

    const tbody = document.getElementById('pinoutTableBody');
    if (tbody) {
      const pins = Array.isArray(cir.pins) ? cir.pins : [];
      tbody.innerHTML = pins.map((pin) => `
        <tr>
          <td class="mono-cell"><strong>${esc(pin.pin)}</strong></td>
          <td class="mono-cell">${esc(pin.name)}</td>
          <td class="mono-cell">${esc(pin.dir)}</td>
          <td class="mono-cell">${esc(pin.uno)}</td>
          <td>${esc(pin.note)}</td>
        </tr>
      `).join('');
    }
  }

  /* ---------- TAB 2: INTERACTIVE CLICK-TO-DECODE DATASHEET ---------- */
  function selectSpecRow(idx) {
    const item = state.itemsById[state.activeItemId];
    const specs = (item && item.datasheet && Array.isArray(item.datasheet.specs)) ? item.datasheet.specs : [];
    if (!specs.length) return;

    state.selectedSpecIdx = ((idx % specs.length) + specs.length) % specs.length;
    const row = specs[state.selectedSpecIdx];

    document.querySelectorAll('#dsSpecBody .ds-spec-row').forEach((tr, i) => {
      const sel = i === state.selectedSpecIdx;
      tr.classList.toggle('is-selected', sel);
      tr.setAttribute('aria-selected', sel ? 'true' : 'false');
    });

    const nameEl = document.getElementById('decoderParamName');
    const cntEl = document.getElementById('decoderRowCounter');
    const stripEl = document.getElementById('decoderValuesStrip');
    const txtEl = document.getElementById('decoderText');

    if (nameEl) nameEl.textContent = `${row.param || 'Parameter'}${row.section ? ` (${row.section})` : ''}`;
    if (cntEl) cntEl.textContent = `Row ${state.selectedSpecIdx + 1} of ${specs.length}`;
    if (stripEl) {
      stripEl.innerHTML = `
        <span class="decoder-val-chip caption-4"><span>Min</span><strong>${esc(row.min != null ? row.min : '--')}</strong></span>
        <span class="decoder-val-chip caption-4"><span>Typ</span><strong>${esc(row.typ != null ? row.typ : '--')}</strong></span>
        <span class="decoder-val-chip caption-4"><span>Max</span><strong>${esc(row.max != null ? row.max : '--')}</strong></span>
        <span class="decoder-val-chip is-abs caption-4"><span>Abs Max</span><strong>${esc(row.absMax != null ? row.absMax : '--')}</strong></span>`;
    }
    if (txtEl) txtEl.textContent = row.decode || 'Read Min/Typ/Max as the guaranteed operating window, and treat Abs Max as a strict hardware damage boundary.';
  }

  function renderDatasheetTab(item) {
    const ds = item.datasheet || {};
    const specs = Array.isArray(ds.specs) ? ds.specs : [];

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val || '';
    };

    set('dsManufacturer', ds.manufacturer || 'Manufacturer Reference');
    set('dsDocRef', ds.docRef || item.partNo || '');
    set('dsHeadingTitle', `${item.name} · Interactive Datasheet`);
    set('dsSummary', ds.summary || '');
    set('dsProTip', ds.proTip || '');
    set('dsCommonMistake', ds.commonMistake || '');

    const tbody = document.getElementById('dsSpecBody');
    if (tbody) {
      tbody.innerHTML = specs.map((s, idx) => `
        <tr class="ds-spec-row ${idx === 0 ? 'is-selected' : ''}" tabindex="0" role="button" data-sidx="${idx}" aria-selected="${idx === 0 ? 'true' : 'false'}">
          <td>
            <strong>${esc(s.param || '')}</strong>
            ${s.section ? `<div class="caption-5 ds-sec-tag">${esc(s.section)}</div>` : ''}
          </td>
          <td class="mono-cell">${esc(s.min != null ? s.min : '--')}</td>
          <td class="mono-cell">${esc(s.typ != null ? s.typ : '--')}</td>
          <td class="mono-cell">${esc(s.max != null ? s.max : '--')}</td>
          <td class="col-abs-val">${esc(s.absMax != null ? s.absMax : '--')}</td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.ds-spec-row').forEach((tr) => {
        const pick = () => selectSpecRow(parseInt(tr.dataset.sidx, 10));
        tr.addEventListener('click', pick);
        tr.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pick();
          }
        });
      });
    }

    state.selectedSpecIdx = 0;
    selectSpecRow(0);
  }

  /* ---------- TAB 3: ARDUINO CODE (SAFE SINGLE-PASS HIGHLIGHTER) ---------- */
  function highlightArduinoCpp(code) {
    const escaped = esc(code || '');
    const tokenRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;|^\s*#\s*(?:include|define|ifdef|ifndef|endif|pragma)\b[^\n]*|\b(?:const|int|float|double|void|unsigned|long|bool|boolean|byte|char|short|static|if|else|for|while|return|switch|case|break|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|RISING|FALLING|CHANGE)\b|\b(?:setup|loop|pinMode|digitalWrite|digitalRead|analogRead|analogWrite|delay|delayMicroseconds|millis|micros|pulseIn|map|constrain|attachInterrupt|digitalPinToInterrupt|Serial|Wire|Servo|OneWire|DallasTemperature|DHT|Adafruit_BME280|VL53L0X|HX711)\b|\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)/gm;

    return escaped.replace(tokenRe, (m) => {
      if (m.startsWith('//') || m.startsWith('/*')) return `<span class="tok-cmt">${m}</span>`;
      if (m.startsWith('&quot;')) return `<span class="tok-str">${m}</span>`;
      if (/^\s*#/.test(m)) return `<span class="tok-pre">${m}</span>`;
      if (/^(?:0x[0-9a-fA-F]+|\d)/.test(m)) return `<span class="tok-num">${m}</span>`;
      if (/^(?:setup|loop|pinMode|digitalWrite|digitalRead|analogRead|analogWrite|delay|delayMicroseconds|millis|micros|pulseIn|map|constrain|attachInterrupt|digitalPinToInterrupt|Serial|Wire|Servo|OneWire|DallasTemperature|DHT|Adafruit_BME280|VL53L0X|HX711)$/.test(m)) {
        return `<span class="tok-api">${m}</span>`;
      }
      return `<span class="tok-kw">${m}</span>`;
    });
  }

  function renderCodeTab(item) {
    const cd = item.code || {};
    const titleEl = document.getElementById('codeSketchTitle');
    const blockEl = document.getElementById('codeBlock');
    const simLink = document.getElementById('btnCodeSimLink');

    if (titleEl) titleEl.textContent = cd.title || `${item.name} — Arduino Sketch`;
    if (blockEl) blockEl.innerHTML = highlightArduinoCpp(cd.snippet || '// Arduino sketch');
    if (simLink) {
      if (item.simLabId) {
        simLink.hidden = false;
        simLink.href = `../arduino/?part=sim&lab=${encodeURIComponent(item.simLabId)}`;
      } else {
        simLink.hidden = true;
      }
    }
  }

  /* ---------- TAB 4: DATASHEET QUIZ ---------- */
  function renderQuizTab(item) {
    const q = item.quiz || {};
    const qEl = document.getElementById('quizQuestion');
    const optHost = document.getElementById('quizOptions');
    const fbEl = document.getElementById('quizFeedback');
    if (!qEl || !optHost || !fbEl) return;

    qEl.textContent = q.question || 'Inspect the datasheet table to answer this question.';
    const opts = Array.isArray(q.options) ? q.options : [];
    const chosenIdx = state.quizAnswers[item.id];
    const letters = ['A', 'B', 'C', 'D'];

    optHost.innerHTML = opts.map((opt, idx) => {
      let cls = '';
      if (chosenIdx === idx) cls = opt.ok ? 'is-correct' : 'is-wrong';
      else if (state.progress.quizzes.includes(item.id) && opt.ok) cls = 'is-correct';
      return `
        <button type="button" class="quiz-opt ${cls}" data-qidx="${idx}">
          <span class="caption-3 quiz-letter">${letters[idx] || String(idx + 1)}</span>
          <span class="body-5 quiz-opt-text">${esc(opt.text || '')}</span>
        </button>`;
    }).join('');

    const showFeedback = (opt) => {
      if (!opt) {
        fbEl.hidden = true;
        return;
      }
      fbEl.hidden = false;
      fbEl.className = `quiz-feedback ${opt.ok ? 'is-correct' : 'is-wrong'}`;
      fbEl.innerHTML = `
        <span class="caption-3 quiz-fb-kicker">${opt.ok ? 'Correct · Datasheet Verified' : 'Check the Datasheet Table Again'}</span>
        <p class="body-5">${esc(opt.explain || '')}</p>`;
    };

    if (chosenIdx != null && opts[chosenIdx]) {
      showFeedback(opts[chosenIdx]);
    } else if (state.progress.quizzes.includes(item.id)) {
      showFeedback(opts.find((o) => o.ok));
    } else {
      fbEl.hidden = true;
    }

    optHost.querySelectorAll('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.qidx, 10);
        const opt = opts[idx];
        if (!opt) return;
        state.quizAnswers[item.id] = idx;
        if (opt.ok) {
          markQuizPassed(item.id);
          updateMasteryUI();
          renderSidebarList();
          if (window.KSKit && typeof window.KSKit.triggerHaptic === 'function') {
            window.KSKit.triggerHaptic('milestone');
          }
        }
        renderQuizTab(item);
      });
    });
  }

  /* ---------- 4-TAB DOCK CONTROL ---------- */
  function setDockTab(tabKey) {
    state.activeDockTab = tabKey;
    if (state.dockShowAll) {
      state.dockShowAll = false;
      const allBtn = document.getElementById('btnDockShowAll');
      if (allBtn) {
        allBtn.classList.remove('active');
        allBtn.setAttribute('aria-pressed', 'false');
        allBtn.textContent = 'Show all';
      }
    }
    syncDockPanels();
  }

  function syncDockPanels() {
    document.querySelectorAll('#learnDockTabs .learn-dock-tab').forEach((btn) => {
      const act = !state.dockShowAll && btn.dataset.dock === state.activeDockTab;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', act ? 'true' : 'false');
    });

    document.querySelectorAll('#learningDock .dock-panel').forEach((panel) => {
      const key = panel.getAttribute('data-dock-panel');
      panel.hidden = !(state.dockShowAll || key === state.activeDockTab);
    });
  }

  /* ---------- SELECT ITEM & DEEP LINKING ---------- */
  function selectItem(id, opts) {
    const o = opts || {};
    const item = state.itemsById[id] || state.items[0];
    if (!item) return;

    state.activeItemId = item.id;
    markExplored(item.id);

    // Sync URL cleanly when user selects an item
    if (o.syncUrl) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('item', item.id);
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      } catch (_) {}
    }

    // Header details
    const numEl = document.getElementById('stageNumBadge');
    const partEl = document.getElementById('stagePartNo');
    const titleEl = document.getElementById('stageTitle');
    const tagEl = document.getElementById('stageTagline');
    const simBtn = document.getElementById('btnSimInArduino');

    if (numEl) {
      const domLabel = item.domain ? ` · ${item.domain.charAt(0).toUpperCase() + item.domain.slice(1)}` : '';
      numEl.textContent = `Module ${item.num || ''} · ${signalLabel(item)}${domLabel}`;
    }
    if (partEl) {
      partEl.textContent = item.partNo || item.badge || signalLabel(item);
      partEl.hidden = !(item.partNo || item.badge);
    }
    if (titleEl) titleEl.textContent = item.name || '';
    if (tagEl) tagEl.textContent = item.tagline || '';

    if (simBtn) {
      if (item.simLabId) {
        simBtn.hidden = false;
        simBtn.href = `../arduino/?part=sim&lab=${encodeURIComponent(item.simLabId)}`;
      } else {
        simBtn.hidden = true;
      }
    }

    renderStimulusControls(item);
    updateAlertAndTelemetry();
    renderTheoryTab(item);
    renderDatasheetTab(item);
    renderCodeTab(item);
    renderQuizTab(item);
    renderNextItemCard(item);
    renderSidebarList();
    updateMasteryUI();

    if (o.scrollToStudio) {
      const studioEl = document.getElementById('studio');
      if (studioEl) studioEl.scrollIntoView({ behavior: REDUCE_MOTION() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function renderNextItemCard(item) {
    const idx = state.items.findIndex((x) => x.id === item.id);
    const next = state.items[(idx + 1) % state.items.length];
    const card = document.getElementById('nextItemCard');
    if (!card || !next) return;

    const kEl = document.getElementById('nextItemKicker');
    const tEl = document.getElementById('nextItemTitle');
    const sEl = document.getElementById('nextItemSub');
    if (kEl) kEl.textContent = `Up next · Module ${next.num} (${signalLabel(next)})`;
    if (tEl) tEl.textContent = next.name;
    if (sEl) sEl.textContent = next.tagline || '';
  }

  function stepItem(delta) {
    if (!state.items.length) return;
    const idx = state.items.findIndex((x) => x.id === state.activeItemId);
    const next = state.items[(idx + delta + state.items.length) % state.items.length];
    if (next) selectItem(next.id, { syncUrl: true });
  }

  /* ---------- VISUAL 26-PART GRID MODAL ---------- */
  function renderCatalogModalGrid() {
    const grid = document.getElementById('catalogModalGrid');
    if (!grid) return;

    const matches = filterItems(state.modalCategory, state.modalQuery);
    if (!matches.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p class="body-6">No matching sensors or motors found for "${esc(state.modalQuery)}".</p></div>`;
      return;
    }

    grid.innerHTML = matches.map((it) => {
      const act = it.id === state.activeItemId;
      const mastered = state.progress.quizzes.includes(it.id);
      const explored = state.progress.explored.includes(it.id);
      const statusCls = mastered ? 'is-mastered' : (explored ? 'is-explored' : '');
      const statusTxt = mastered ? 'Quiz passed' : (explored ? 'Explored' : 'Start');

      return `
        <button type="button" class="modal-part-card ${act ? 'active' : ''} ${mastered ? 'is-mastered' : ''}" data-mid="${esc(it.id)}">
          <div class="modal-part-top">
            <span class="caption-3 modal-part-num">${esc(it.num)}</span>
            <span class="caption-4 modal-part-sig">${esc(signalLabel(it))}</span>
          </div>
          <strong class="title-4">${esc(it.name)}</strong>
          <p class="caption-5 modal-part-desc">${esc(it.tagline || '')}</p>
          <div class="modal-part-foot">
            <span class="caption-4 modal-part-no">${esc(it.partNo || '')}</span>
            <span class="caption-4 modal-part-status ${statusCls}">${statusTxt}</span>
          </div>
        </button>`;
    }).join('');

    grid.querySelectorAll('.modal-part-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.mid;
        closeCatalogModal();
        selectItem(id, { syncUrl: true, scrollToStudio: true });
      });
    });
  }

  function openCatalogModal() {
    const modal = document.getElementById('catalogModal');
    if (!modal) return;
    state.modalPrevFocus = document.activeElement;
    state.modalCategory = 'all';
    state.modalQuery = '';
    const inp = document.getElementById('modalSearch');
    if (inp) inp.value = '';
    document.querySelectorAll('#modalCatBar .cat-pill').forEach((p) => {
      const act = p.dataset.mcat === 'all';
      p.classList.toggle('active', act);
      p.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    renderCatalogModalGrid();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (inp) setTimeout(() => inp.focus(), 60);
  }

  function closeCatalogModal() {
    const modal = document.getElementById('catalogModal');
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.modalPrevFocus && typeof state.modalPrevFocus.focus === 'function') {
      state.modalPrevFocus.focus();
    }
  }

  /* ---------- BIND ALL WORKBENCH & MODAL EVENTS ---------- */
  function bindWorkbenchEvents() {
    // Category pills
    document.querySelectorAll('#sensorCatBar .cat-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.activeCategory = pill.dataset.cat || 'all';
        syncCategoryTabs();
        renderSidebarList();
      });
    });

    // Live sidebar search
    const searchEl = document.getElementById('sensorSearch');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        state.searchQuery = searchEl.value || '';
        renderSidebarList();
      });
    }

    // Prev / Next / Continue buttons
    document.getElementById('btnPrevItem')?.addEventListener('click', () => stepItem(-1));
    document.getElementById('btnNextItem')?.addEventListener('click', () => stepItem(1));
    document.getElementById('btnGoNextItem')?.addEventListener('click', () => {
      stepItem(1);
      const studioEl = document.getElementById('studio');
      if (studioEl) studioEl.scrollIntoView({ behavior: REDUCE_MOTION() ? 'auto' : 'smooth', block: 'start' });
    });

    // Reset sliders
    document.getElementById('btnResetControls')?.addEventListener('click', () => {
      const item = state.itemsById[state.activeItemId];
      if (!item) return;
      state.itemParams[item.id] = getDefaultParams(item);
      renderStimulusControls(item);
      updateAlertAndTelemetry();
    });

    // Pause / Resume circuit canvas
    document.getElementById('btnCanvasPause')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      state.canvasPaused = !state.canvasPaused;
      btn.textContent = state.canvasPaused ? 'Resume' : 'Pause';
      btn.setAttribute('aria-pressed', state.canvasPaused ? 'true' : 'false');
      btn.classList.toggle('active', state.canvasPaused);
    });

    // Focus view toggle
    document.getElementById('btnFocusStage')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      state.focusView = !state.focusView;
      document.getElementById('sensorsStudioGrid')?.classList.toggle('is-focused', state.focusView);
      btn.textContent = state.focusView ? 'Show sidebar' : 'Focus view';
      btn.setAttribute('aria-pressed', state.focusView ? 'true' : 'false');
      btn.classList.toggle('active', state.focusView);
      drawCircuitFrame();
    });

    // 4-tab Deep Learning Dock
    document.querySelectorAll('#learnDockTabs .learn-dock-tab').forEach((btn) => {
      btn.addEventListener('click', () => setDockTab(btn.dataset.dock));
    });

    document.getElementById('btnDockShowAll')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      state.dockShowAll = !state.dockShowAll;
      btn.classList.toggle('active', state.dockShowAll);
      btn.setAttribute('aria-pressed', state.dockShowAll ? 'true' : 'false');
      btn.textContent = state.dockShowAll ? 'Tabbed view' : 'Show all';
      syncDockPanels();
    });

    // Datasheet decoder stepper
    document.getElementById('btnDecoderPrev')?.addEventListener('click', () => selectSpecRow(state.selectedSpecIdx - 1));
    document.getElementById('btnDecoderNext')?.addEventListener('click', () => selectSpecRow(state.selectedSpecIdx + 1));

    // Quiz "Check Datasheet tab" shortcut
    document.getElementById('btnPeekDatasheet')?.addEventListener('click', () => setDockTab('datasheet'));

    // Copy Arduino sketch
    document.getElementById('btnCopyCode')?.addEventListener('click', () => {
      const item = state.itemsById[state.activeItemId];
      const snippet = (item && item.code && item.code.snippet) || '';
      if (!snippet) return;
      const lbl = document.getElementById('btnCopyCodeLabel');
      const flashCopied = () => {
        if (!lbl) return;
        lbl.textContent = 'Copied';
        setTimeout(() => { lbl.textContent = 'Copy sketch'; }, 1800);
      };
      if (window.KSKit && typeof window.KSKit.copyText === 'function') {
        window.KSKit.copyText(snippet, 'Arduino sketch copied to clipboard.');
        flashCopied();
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(snippet).then(flashCopied, () => {});
      }
    });

    // Visual 26-part modal triggers
    document.getElementById('btnBrowseCatalog')?.addEventListener('click', openCatalogModal);
    document.getElementById('btnBrowseCatalogGrid')?.addEventListener('click', openCatalogModal);
    document.getElementById('btnCloseCatalog')?.addEventListener('click', closeCatalogModal);

    const modal = document.getElementById('catalogModal');
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeCatalogModal();
    });

    document.getElementById('modalSearch')?.addEventListener('input', (e) => {
      state.modalQuery = e.target.value || '';
      renderCatalogModalGrid();
    });

    document.querySelectorAll('#modalCatBar .cat-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.modalCategory = pill.dataset.mcat || 'all';
        document.querySelectorAll('#modalCatBar .cat-pill').forEach((p) => {
          const act = p === pill;
          p.classList.toggle('active', act);
          p.setAttribute('aria-selected', act ? 'true' : 'false');
        });
        renderCatalogModalGrid();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCatalogModal();
    });

    // Re-render both canvases crisply on Day/Night theme switch or resize
    window.addEventListener('ks-theme-change', () => {
      drawPrimerFrame();
      drawCircuitFrame();
    });
    window.addEventListener('resize', () => {
      drawPrimerFrame();
      drawCircuitFrame();
    }, { passive: true });
  }

  /* ---------- MAIN ANIMATION LOOP ---------- */
  function startLoop() {
    if (state.rafId != null) return;
    state.lastFrameMs = performance.now();

    function tick(now) {
      const dt = Math.min(0.05, Math.max(0, (now - state.lastFrameMs) / 1000));
      state.lastFrameMs = now;

      if (!document.hidden && !REDUCE_MOTION()) {
        state.simTime += dt;
        if (!state.primerPaused) drawPrimerFrame();
        if (!state.canvasPaused) drawCircuitFrame();
      }
      state.rafId = requestAnimationFrame(tick);
    }

    // Always draw crisp initial frames immediately
    drawPrimerFrame();
    drawCircuitFrame();
    state.rafId = requestAnimationFrame(tick);
  }

  /* ---------- INIT ---------- */
  function init() {
    loadCatalogData();
    loadProgress();

    // Section 1: Primer
    renderPrimerTabs();
    bindPrimerControls();
    updatePrimerCopyAndControls();

    // Section 2: Datasheet guide
    renderDatasheetGuideGrid();
    bindGuidePager();
    selectGuideCard(0);

    // Section 3: Studio
    bindWorkbenchEvents();

    // Deep link ?item=<id>
    let initialId = state.items[0] ? state.items[0].id : null;
    let deepLinked = false;
    try {
      const qs = new URLSearchParams(window.location.search);
      const qItem = qs.get('item');
      if (qItem && state.itemsById[qItem]) {
        initialId = qItem;
        deepLinked = true;
      }
    } catch (_) {}

    if (initialId) {
      selectItem(initialId, { syncUrl: false, scrollToStudio: deepLinked });
    } else {
      renderSidebarList();
      updateMasteryUI();
    }

    syncDockPanels();
    startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    init,
    selectItem,
    getActiveItemId: () => state.activeItemId,
    getAllItems: () => state.items.slice(),
    get count() { return state.items.length; },
    setPrimerMode,
    selectGuideCard,
    setDockTab,
    openCatalogModal,
    closeCatalogModal
  };
})();
