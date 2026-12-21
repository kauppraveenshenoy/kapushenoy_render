/* ============================================================================
 * kapushenoy.com/arduino — Cirkit Studio GUI, Workbench & Bench Instruments
 * Exports window.ArduinoStudio
 * Integrates:
 *  - window.ArduinoCatalog (34 canonical components & UNO_PINS)
 *  - window.ArduinoCircuit (Union-Find netlist, MNA physics, Scope sampler)
 *  - window.ArduinoEngine  (ATmega328P transpiler, runner, Serial RX/Plotter)
 *  - window.ArduinoExperiments (19 progressive labs: Beginner 6, Int 6, Adv 7)
 * ============================================================================ */

window.ArduinoStudio = (function () {
  'use strict';

  const WORLD_W = 820;
  const WORLD_H = 440;
  const BB_X = 374;
  const BB_Y = 66;
  const BB_W = 416;
  const BB_H = 322;
  const BB_COLS = 30;
  const BB_COL_STEP = 12.8;
  const BB_START_X = BB_X + 22;
  const BB_TOP_ROWS = ['a', 'b', 'c', 'd', 'e'];
  const BB_BOT_ROWS = ['f', 'g', 'h', 'i', 'j'];

  const WIRE_PALETTE = [
    '#38BDF8',
    '#EF4444',
    '#1E293B',
    '#10B981',
    '#F59E0B',
    '#A855F7',
    '#0D9488',
    '#F97316'
  ];

  const BLANK_SKETCH = `// Freeform Workbench Sketch
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("Freeform workbench ready");
}

void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}`;

  let circuit = null;
  let rafId = null;
  let lastFrameMs = 0;
  let lastUiTickMs = 0;
  let resizeObserver = null;
  let isInitialized = false;

  const ui = {
    mode: 'experiment',
    activeExperimentId: 'blink',
    leftTab: 'experiments',
    projLevel: 'all',
    partCat: 'all',
    partSearch: '',
    rightTab: 'serial',
    instrumentTab: 'all',
    mobilePane: 'canvas',
    tool: 'select',
    wireColor: '#38BDF8',
    wireStart: null,
    pointerWorld: { x: 0, y: 0 },
    hoverPin: null,
    hoverWireId: null,
    selectedPartId: null,
    selectedWireId: null,
    breadboardEnabled: true,
    camera: { zoom: 1, panX: 0, panY: 0 },
    parts: [],
    wires: [],
    nextPartSeq: 1,
    nextWireSeq: 1,
    controls: [],
    wiringText: [],
    instruments: {
      dcSupply: { voltage: 12.0, currentLimit: 2.0, enabled: true },
      sigGen: { waveform: 'sine', freqHz: 100, vpp: 5.0, offsetV: 2.5, dutyPct: 50, enabled: true },
      scope: {
        ch1Target: 'uno:D13',
        ch2Target: 'led1:anode',
        timebaseMsDiv: 5,
        vPerDiv: 2,
        coupling: 'DC',
        triggerSrc: 'ch1',
        triggerSlope: 'rising',
        triggerLevelV: 2.5,
        triggerMode: 'auto',
        paused: false
      }
    },
    animPhase: 0,
    fanAngles: {},
    dcAngles: {},
    bldcAngles: {},
    drag: null,
    lastInspectorKey: '',
    needsRedraw: true,
    lastTriggeredScopeFrame: null
  };

  let paletteDrag = null;
  let dragGhostEl = null;
  let suppressClickPartType = null;
  let suppressClickTimer = null;

  function markDirty() {
    ui.needsRedraw = true;
  }

  function removeDragGhost() {
    if (dragGhostEl && dragGhostEl.parentNode) {
      dragGhostEl.parentNode.removeChild(dragGhostEl);
    }
    dragGhostEl = null;
  }

  function showDragGhost(label, clientX, clientY) {
    if (!dragGhostEl) {
      dragGhostEl = document.createElement('div');
      dragGhostEl.className = 'ard-drag-ghost';
      dragGhostEl.textContent = label || 'Component';
      document.body.appendChild(dragGhostEl);
    }
    dragGhostEl.style.left = Math.round(clientX + 12) + 'px';
    dragGhostEl.style.top = Math.round(clientY + 12) + 'px';
  }

  function handleSerialLine() {
    refreshSerialUI();
  }

  function handleEngineUpdate() {
    syncStatusUI();
  }

  const runner = ArduinoEngine.createRunner(handleSerialLine, handleEngineUpdate, {
    onPinChange: function () {
      if (circuit) {
        syncEnvToParts();
      }
    }
  });
  const st = runner.state;

  /* ---------- Utilities ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isDarkTheme() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function showCanvasNotice(msg, kind) {
    const el = document.getElementById('ardCanvasNotice');
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'ard-inline-notice';
      return;
    }
    el.hidden = false;
    el.textContent = msg;
    el.className = 'ard-inline-notice ' + (kind || '');
  }

  function showDiagnostics(diagnostics, runtimeErr) {
    const banner = document.getElementById('ardDiagnosticBanner');
    const compStatus = document.getElementById('ardCompileStatus');
    const list = Array.isArray(diagnostics) ? diagnostics : [];
    const errors = list.filter((d) => d.level === 'error');
    const warnings = list.filter((d) => d.level === 'warning');

    if (runtimeErr) {
      if (banner) {
        banner.hidden = false;
        banner.className = 'ard-diagnostic-banner';
        banner.textContent = 'Runtime error: ' + runtimeErr;
      }
      if (compStatus) compStatus.textContent = 'Error';
      return;
    }
    if (errors.length) {
      if (banner) {
        banner.hidden = false;
        banner.className = 'ard-diagnostic-banner';
        const first = errors[0];
        banner.textContent = (first.line ? 'Line ' + first.line + ': ' : '') + first.message;
      }
      if (compStatus) compStatus.textContent = 'Compile Error';
      return;
    }
    if (warnings.length) {
      if (banner) {
        banner.hidden = false;
        banner.className = 'ard-diagnostic-banner warn';
        banner.textContent = warnings[0].message;
      }
      if (compStatus) compStatus.textContent = 'Warning';
      return;
    }
    if (banner) {
      banner.hidden = true;
      banner.textContent = '';
    }
    if (compStatus) compStatus.textContent = 'Verified';
  }

  /* ---------- UNO, Breadboard & Part Pin Geometry ---------- */
  function getUnoPinDef(pinId) {
    const raw = String(pinId || '').trim();
    const up = raw.toUpperCase();
    const pins = ArduinoCatalog.UNO_PINS;
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      if (p.id.toUpperCase() === up || p.alias.toUpperCase() === up) {
        return p;
      }
    }
    const canonUp = up.startsWith('UNO:') ? up : 'UNO:' + up;
    for (let i = 0; i < pins.length; i++) {
      if (pins[i].canonical.toUpperCase() === canonUp) {
        return pins[i];
      }
    }
    return null;
  }

  function getBreadboardHolePos(pinId) {
    const raw = String(pinId || '').trim().toLowerCase();
    let m = /^([a-e])(\d{1,2})$/.exec(raw);
    if (m) {
      const rowIdx = BB_TOP_ROWS.indexOf(m[1]);
      const col = clamp(parseInt(m[2], 10), 1, BB_COLS);
      return {
        x: BB_START_X + (col - 1) * BB_COL_STEP,
        y: BB_Y + 54 + rowIdx * 18,
        groupKey: 'bb:strip_top_' + col,
        label: 'BB ' + m[1] + col
      };
    }
    m = /^([f-j])(\d{1,2})$/.exec(raw);
    if (m) {
      const rowIdx = BB_BOT_ROWS.indexOf(m[1]);
      const col = clamp(parseInt(m[2], 10), 1, BB_COLS);
      return {
        x: BB_START_X + (col - 1) * BB_COL_STEP,
        y: BB_Y + 186 + rowIdx * 18,
        groupKey: 'bb:strip_bot_' + col,
        label: 'BB ' + m[1] + col
      };
    }
    m = /^(tp|tn|bp|bn)(\d*)$/.exec(raw);
    if (m) {
      const rail = m[1];
      const col = clamp(parseInt(m[2] || '1', 10), 1, BB_COLS);
      const yMap = {
        tp: BB_Y + 18,
        tn: BB_Y + 32,
        bp: BB_Y + BB_H - 32,
        bn: BB_Y + BB_H - 18
      };
      const gMap = {
        tp: 'bb:rail_top_pos',
        tn: 'bb:rail_top_neg',
        bp: 'bb:rail_bot_pos',
        bn: 'bb:rail_bot_neg'
      };
      return {
        x: BB_START_X + (col - 1) * BB_COL_STEP,
        y: yMap[rail],
        groupKey: gMap[rail],
        label: 'BB ' + rail.toUpperCase() + col
      };
    }
    return null;
  }

  function getEndpointWorldPos(ep) {
    if (!ep) return null;
    const partId = String(ep.partId || '').trim();
    const pinId = String(ep.pinId || '').trim();
    if (partId.toLowerCase() === 'uno') {
      const up = getUnoPinDef(pinId);
      return up ? { x: up.x, y: up.y } : { x: 92, y: 86 };
    }
    if (partId.toLowerCase() === 'bb') {
      const hole = getBreadboardHolePos(pinId);
      return hole ? { x: hole.x, y: hole.y } : { x: BB_START_X, y: BB_Y + 54 };
    }
    const part = ui.parts.find((p) => p.id === partId);
    if (!part) return null;
    return ArduinoCatalog.getPinWorldPos(part, pinId);
  }

  /* ---------- Netlist Rebuild & Live Environment Sync ---------- */
  function syncEnvToParts() {
    let changed = false;
    ui.parts.forEach((part) => {
      if (!part.props || !part.props.bindEnv) return;
      if (part.type === 'pushbutton') {
        part.props.pressed = Boolean(st.env.buttonPressed);
        changed = true;
      } else if (part.type === 'potentiometer') {
        part.props.valuePct = Math.round((Number(st.env.potVal) / 1023) * 100);
        changed = true;
      } else if (part.type === 'hcsr04') {
        part.props.distanceCm = Number(st.env.distanceCm);
        changed = true;
      } else if (part.type === 'ldr') {
        part.props.lightPct = Number(st.env.lightPct);
        changed = true;
      } else if (part.type === 'tmp36') {
        part.props.tempC = Number(st.env.tempC);
        changed = true;
      } else if (part.type === 'dht22') {
        part.props.tempC = Number(st.env.tempC);
        part.props.humidityPct = Number(st.env.humidityPct);
        changed = true;
      } else if (part.type === 'pir') {
        part.props.motion = Boolean(st.env.pirMotion);
        changed = true;
      } else if (part.type === 'mq2') {
        part.props.gasPpm = Number(st.env.gasPpm);
        changed = true;
      } else if (part.type === 'mpu6050') {
        part.props.pitchDeg = Number(st.env.imuPitch);
        part.props.rollDeg = Number(st.env.imuRoll);
        changed = true;
      }
    });
    if (changed && circuit && Array.isArray(circuit.parts)) {
      circuit.parts.forEach((cp) => {
        const up = ui.parts.find((p) => p.id === cp.id);
        if (up) cp.props = Object.assign({}, up.props);
      });
    }
  }

  function numOr(v, fb) {
    if (v === undefined || v === null || v === '' || typeof v === 'boolean') return fb;
    const n = Number(v);
    return isFinite(n) ? n : fb;
  }

  function syncPartToEnv(part) {
    if (!part || !part.props || !part.props.bindEnv) return;
    if (part.type === 'pushbutton') st.env.buttonPressed = Boolean(part.props.pressed);
    else if (part.type === 'potentiometer') st.env.potVal = Math.round((clamp(numOr(part.props.valuePct, 55), 0, 100) / 100) * 1023);
    else if (part.type === 'hcsr04') st.env.distanceCm = numOr(part.props.distanceCm, 34);
    else if (part.type === 'ldr') st.env.lightPct = numOr(part.props.lightPct, 0);
    else if (part.type === 'tmp36') st.env.tempC = numOr(part.props.tempC, 29);
    else if (part.type === 'dht22') {
      st.env.tempC = numOr(part.props.tempC, 29);
      st.env.humidityPct = numOr(part.props.humidityPct, 54);
    } else if (part.type === 'pir') st.env.pirMotion = Boolean(part.props.motion);
    else if (part.type === 'mq2') st.env.gasPpm = numOr(part.props.gasPpm, 160);
    else if (part.type === 'mpu6050') {
      st.env.imuPitch = numOr(part.props.pitchDeg, 0);
      st.env.imuRoll = numOr(part.props.rollDeg, 0);
    }
    renderEnvControls();
  }

  function rebuildCircuit(preserveStates) {
    const prevStates = (preserveStates && circuit && circuit.partStates) ? circuit.partStates : {};
    const prevTime = (preserveStates && circuit) ? circuit.simTimeSec : 0;
    const prevBuf = (preserveStates && circuit && Array.isArray(circuit.scopeBuffer)) ? circuit.scopeBuffer : [];

    const payloadParts = ui.parts.map((p) => ({
      id: p.id,
      type: p.type,
      label: p.label,
      x: p.x,
      y: p.y,
      rotation: p.rotation || 0,
      props: Object.assign({}, p.props || {}),
      state: (preserveStates && prevStates[p.id]) ? Object.assign({}, prevStates[p.id]) : undefined
    }));

    circuit = ArduinoCircuit.createCircuitState(payloadParts, ui.wires, ui.breadboardEnabled);
    if (preserveStates) {
      circuit.simTimeSec = prevTime;
      circuit.scopeBuffer = prevBuf;
    }
    runner.bindCircuit(circuit);
    ArduinoCircuit.stepPhysics(circuit, st, st.env, 0);
    populateScopeNodeOptions();
    syncInstrumentDocksFromParts();
    renderWiringBar();
    refreshInspector(true);
    updateInstrumentTelemetry();
  }

  function getDcSupplyPart() {
    return ui.parts.find((p) => (ArduinoCatalog.getComponent(p.type)?.type || p.type) === 'dc_supply') || null;
  }

  function getSigGenPart() {
    return ui.parts.find((p) => (ArduinoCatalog.getComponent(p.type)?.type || p.type) === 'sig_gen') || null;
  }

  function getScopePart() {
    return ui.parts.find((p) => (ArduinoCatalog.getComponent(p.type)?.type || p.type) === 'oscilloscope') || null;
  }

  function syncInstrumentDocksFromParts() {
    const dc = getDcSupplyPart();
    const dcMissing = document.getElementById('ardDcSupplyMissing');
    if (dc) {
      ui.instruments.dcSupply = {
        voltage: Number(dc.props.voltage !== undefined ? dc.props.voltage : 12),
        currentLimit: Number(dc.props.currentLimit !== undefined ? dc.props.currentLimit : 2),
        enabled: dc.props.enabled !== false
      };
      if (dcMissing) dcMissing.hidden = true;
    } else if (dcMissing) {
      dcMissing.hidden = false;
    }

    const dcV = document.getElementById('ardDcSupplyV');
    const dcVNum = document.getElementById('ardDcSupplyVNum');
    const dcVLbl = document.getElementById('ardDcSupplyVLbl');
    const dcI = document.getElementById('ardDcSupplyI');
    const dcINum = document.getElementById('ardDcSupplyINum');
    const dcILbl = document.getElementById('ardDcSupplyILbl');
    const dcBtn = document.getElementById('btnDcSupplyToggle');
    if (dcV) dcV.value = ui.instruments.dcSupply.voltage;
    if (dcVNum) dcVNum.value = ui.instruments.dcSupply.voltage.toFixed(1);
    if (dcVLbl) dcVLbl.textContent = ui.instruments.dcSupply.voltage.toFixed(1) + ' V';
    if (dcI) dcI.value = ui.instruments.dcSupply.currentLimit;
    if (dcINum) dcINum.value = ui.instruments.dcSupply.currentLimit.toFixed(2);
    if (dcILbl) dcILbl.textContent = ui.instruments.dcSupply.currentLimit.toFixed(2) + ' A';
    if (dcBtn) {
      dcBtn.textContent = ui.instruments.dcSupply.enabled ? 'ON' : 'OFF';
      dcBtn.classList.toggle('active', ui.instruments.dcSupply.enabled);
      dcBtn.setAttribute('aria-pressed', ui.instruments.dcSupply.enabled ? 'true' : 'false');
    }

    const sg = getSigGenPart();
    const sgMissing = document.getElementById('ardSigGenMissing');
    if (sg) {
      ui.instruments.sigGen = {
        waveform: sg.props.waveform || 'sine',
        freqHz: Number(sg.props.freqHz !== undefined ? sg.props.freqHz : 100),
        vpp: Number(sg.props.vpp !== undefined ? sg.props.vpp : 5),
        offsetV: Number(sg.props.offsetV !== undefined ? sg.props.offsetV : 0),
        dutyPct: Number(sg.props.dutyPct !== undefined ? sg.props.dutyPct : 50),
        enabled: sg.props.enabled !== false
      };
      if (sgMissing) sgMissing.hidden = true;
    } else if (sgMissing) {
      sgMissing.hidden = false;
    }

    const sgWave = document.getElementById('ardSigGenWave');
    const sgFreq = document.getElementById('ardSigGenFreq');
    const sgVpp = document.getElementById('ardSigGenVpp');
    const sgOff = document.getElementById('ardSigGenOffset');
    const sgDuty = document.getElementById('ardSigGenDuty');
    const sgDutyLbl = document.getElementById('ardSigGenDutyLbl');
    const sgBtn = document.getElementById('btnSigGenToggle');
    if (sgWave) sgWave.value = ui.instruments.sigGen.waveform;
    if (sgFreq) sgFreq.value = ui.instruments.sigGen.freqHz;
    if (sgVpp) sgVpp.value = ui.instruments.sigGen.vpp;
    if (sgOff) sgOff.value = ui.instruments.sigGen.offsetV;
    if (sgDuty) sgDuty.value = ui.instruments.sigGen.dutyPct;
    if (sgDutyLbl) sgDutyLbl.textContent = Math.round(ui.instruments.sigGen.dutyPct) + '%';
    if (sgBtn) {
      sgBtn.textContent = ui.instruments.sigGen.enabled ? 'ON' : 'OFF';
      sgBtn.classList.toggle('active', ui.instruments.sigGen.enabled);
      sgBtn.setAttribute('aria-pressed', ui.instruments.sigGen.enabled ? 'true' : 'false');
    }

    const sc = getScopePart();
    if (sc && sc.props) {
      if (sc.props.timebaseMsDiv !== undefined) ui.instruments.scope.timebaseMsDiv = Number(sc.props.timebaseMsDiv);
      if (sc.props.vPerDiv !== undefined) ui.instruments.scope.vPerDiv = Number(sc.props.vPerDiv);
      if (sc.props.coupling) ui.instruments.scope.coupling = sc.props.coupling;
      if (sc.props.triggerSrc) ui.instruments.scope.triggerSrc = sc.props.triggerSrc;
      if (sc.props.triggerSlope) ui.instruments.scope.triggerSlope = sc.props.triggerSlope;
      if (sc.props.triggerLevelV !== undefined) ui.instruments.scope.triggerLevelV = Number(sc.props.triggerLevelV);
      if (sc.props.triggerMode) ui.instruments.scope.triggerMode = String(sc.props.triggerMode).toLowerCase() === 'normal' ? 'normal' : 'auto';
      if (sc.props.paused !== undefined) ui.instruments.scope.paused = Boolean(sc.props.paused);
    }

    const scTb = document.getElementById('ardScopeTimebase');
    const scVd = document.getElementById('ardScopeVdiv');
    const scCp = document.getElementById('ardScopeCoupling');
    const scTs = document.getElementById('ardScopeTrigSrc');
    const scSl = document.getElementById('ardScopeTrigSlope');
    const scLv = document.getElementById('ardScopeTrigLevel');
    const scTm = document.getElementById('ardScopeTrigMode');
    const scPause = document.getElementById('btnArdScopePause');
    if (scTb) scTb.value = String(ui.instruments.scope.timebaseMsDiv);
    if (scVd) scVd.value = String(ui.instruments.scope.vPerDiv);
    if (scCp) scCp.value = String(ui.instruments.scope.coupling);
    if (scTs) scTs.value = String(ui.instruments.scope.triggerSrc);
    if (scSl) scSl.value = String(ui.instruments.scope.triggerSlope);
    if (scLv) scLv.value = String(ui.instruments.scope.triggerLevelV);
    if (scTm) scTm.value = String(ui.instruments.scope.triggerMode || 'auto');
    if (scPause) {
      scPause.textContent = ui.instruments.scope.paused ? 'Run' : 'Hold';
      scPause.classList.toggle('active', ui.instruments.scope.paused);
      scPause.setAttribute('aria-pressed', ui.instruments.scope.paused ? 'true' : 'false');
    }
  }

  function populateScopeNodeOptions() {
    const ch1Sel = document.getElementById('ardScopeCh1');
    const ch2Sel = document.getElementById('ardScopeCh2');
    if (!ch1Sel || !ch2Sel) return;

    const opts = [];
    ui.parts.forEach((part) => {
      const def = ArduinoCatalog.getComponent(part.type);
      if (!def || !Array.isArray(def.pins)) return;
      if (def.type === 'oscilloscope') {
        opts.push({ val: part.id + ':ch1', txt: part.id + ' CH1 Probe' });
        opts.push({ val: part.id + ':ch2', txt: part.id + ' CH2 Probe' });
      }
    });

    ArduinoCatalog.UNO_PINS.forEach((p) => {
      if (p.id === 'GND2') return;
      opts.push({ val: p.canonical, txt: 'UNO ' + p.label + ' (' + p.canonical + ')' });
    });

    ui.parts.forEach((part) => {
      const def = ArduinoCatalog.getComponent(part.type);
      if (!def || !Array.isArray(def.pins) || def.type === 'oscilloscope') return;
      def.pins.forEach((pin) => {
        opts.push({ val: part.id + ':' + pin.id, txt: part.id + ':' + pin.id + ' (' + def.name + ')' });
      });
    });

    const renderOpts = (sel, currentVal) => {
      const html = opts.map((o) => '<option value="' + escapeHtml(o.val) + '">' + escapeHtml(o.txt) + '</option>').join('');
      sel.innerHTML = html;
      const found = opts.some((o) => o.val === currentVal);
      if (found) {
        sel.value = currentVal;
      } else if (opts.length) {
        sel.selectedIndex = 0;
      }
    };

    renderOpts(ch1Sel, ui.instruments.scope.ch1Target);
    renderOpts(ch2Sel, ui.instruments.scope.ch2Target);
    if (ch1Sel.value) ui.instruments.scope.ch1Target = ch1Sel.value;
    if (ch2Sel.value) ui.instruments.scope.ch2Target = ch2Sel.value;
  }

  /* ---------- Left Dock: 19 Experiments & 34-Part Library ---------- */
  function setLeftTab(tab) {
    ui.leftTab = tab === 'parts' ? 'parts' : 'experiments';
    document.querySelectorAll('.left-dock-tab').forEach((b) => {
      const act = b.dataset.lefttab === ui.leftTab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    const expWrap = document.getElementById('ardLeftExperiments');
    const partsWrap = document.getElementById('ardLeftParts');
    if (expWrap) expWrap.hidden = ui.leftTab !== 'experiments';
    if (partsWrap) partsWrap.hidden = ui.leftTab !== 'parts';
  }

  function setProjLevel(level) {
    const lv = String(level || 'all').toLowerCase();
    ui.projLevel = ['all', 'beginner', 'intermediate', 'advanced'].includes(lv) ? lv : 'all';
    renderProjectList();
  }

  function setProjCat(cat) {
    const c = String(cat || 'all').toLowerCase();
    if (c === 'beginner' || c === 'intermediate' || c === 'advanced' || c === 'all') {
      setProjLevel(c);
    } else {
      setProjLevel('all');
    }
  }

  function renderProjectList() {
    const list = document.getElementById('ardProjectList');
    if (!list) return;
    document.querySelectorAll('.sim-cat-pill').forEach((b) => {
      const act = b.dataset.simlevel === ui.projLevel;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });

    const exps = ArduinoExperiments.listByLevel(ui.projLevel);
    const levelLabel = {
      beginner: 'Beginner (01 to 06)',
      intermediate: 'Intermediate (07 to 12)',
      advanced: 'Advanced (13 to 19)'
    };

    let html = '';
    let lastLevel = '';
    exps.forEach((exp) => {
      if (ui.projLevel === 'all' && exp.level !== lastLevel) {
        lastLevel = exp.level;
        html += '<div class="ard-level-header">' + escapeHtml(levelLabel[exp.level] || exp.level) + '</div>';
      }
      const isActive = ui.mode === 'experiment' && ui.activeExperimentId === exp.id;
      html += '<button type="button" class="ard-proj-btn ' + (isActive ? 'active' : '') + '" data-proj="' + escapeHtml(exp.id) + '" aria-pressed="' + (isActive ? 'true' : 'false') + '" onclick="ArduinoStudio.loadProject(\'' + escapeHtml(exp.id) + '\')">' +
        '<span class="ard-proj-num">' + escapeHtml(exp.num) + '</span>' +
        '<span class="ard-proj-meta">' +
          '<span class="ard-proj-top"><strong>' + escapeHtml(exp.name) + '</strong><span class="ard-lvl-badge">' + escapeHtml(exp.level) + '</span></span>' +
          '<small>' + escapeHtml(exp.summary) + '</small>' +
        '</span>' +
      '</button>';
    });
    list.innerHTML = html;
  }

  function setPartCat(cat) {
    ui.partCat = String(cat || 'all');
    renderPartsLibrary();
  }

  function setPartSearch(query) {
    ui.partSearch = String(query || '');
    renderPartsLibrary();
  }

  function renderPartsLibrary() {
    const grid = document.getElementById('ardPartsGrid');
    if (!grid) return;

    document.querySelectorAll('.part-cat-pill').forEach((b) => {
      const act = b.dataset.partcat === ui.partCat;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });

    const searched = ArduinoCatalog.searchComponents(ui.partSearch);
    const filtered = ui.partCat === 'all'
      ? searched
      : searched.filter((c) => c.cat === ui.partCat);

    if (!filtered.length) {
      grid.innerHTML = '<div class="ard-empty-state">' +
        '<span>No components match "' + escapeHtml(ui.partSearch) + '".</span>' +
        '<button type="button" class="btn btn-sm" onclick="ArduinoStudio.resetPartFilter()">Reset Filter</button>' +
      '</div>';
      return;
    }

    const catLabelMap = Object.create(null);
    (ArduinoCatalog.CATEGORIES || []).forEach((cat) => {
      catLabelMap[cat.id] = cat.label;
    });

    grid.innerHTML = filtered.map((c) => {
      const catLabel = catLabelMap[c.cat] || c.cat;
      return '<button type="button" class="ard-part-card" draggable="true" data-part-type="' + escapeHtml(c.type) + '" data-parttype="' + escapeHtml(c.type) + '" data-desc="' + escapeHtml(c.description) + '">' +
        '<div class="ard-part-card-head">' +
          '<strong>' + escapeHtml(c.name) + '</strong>' +
          '<span class="ard-part-pins">' + c.pins.length + ' pins</span>' +
        '</div>' +
        '<small>' + escapeHtml(catLabel) + '</small>' +
      '</button>';
    }).join('');

    grid.querySelectorAll('.ard-part-card').forEach((el) => {
      const partType = el.dataset.partType;
      const partName = (el.querySelector('strong') && el.querySelector('strong').textContent) || partType;

      const startPaletteDrag = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        const ptrId = e.pointerId != null ? e.pointerId : null;
        if (paletteDrag && paletteDrag.type === partType) {
          if (paletteDrag.pointerId == null && ptrId != null) paletteDrag.pointerId = ptrId;
          return;
        }
        paletteDrag = {
          type: partType,
          name: partName,
          pointerId: ptrId,
          startX: Number(e.clientX) || 0,
          startY: Number(e.clientY) || 0,
          moved: false,
          html5Active: false,
          placed: false
        };
      };

      el.addEventListener('pointerdown', startPaletteDrag);
      el.addEventListener('mousedown', startPaletteDrag);

      el.addEventListener('dragstart', function (e) {
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/arduino-part', partType);
          e.dataTransfer.setData('text/plain', partType);
          e.dataTransfer.effectAllowed = 'copy';
        }
        if (!paletteDrag) {
          paletteDrag = {
            type: partType,
            name: partName,
            startX: Number(e.clientX) || 0,
            startY: Number(e.clientY) || 0,
            moved: true,
            html5Active: true,
            placed: false
          };
        } else {
          paletteDrag.html5Active = true;
        }
        removeDragGhost();
      });

      el.addEventListener('dragend', function () {
        removeDragGhost();
        if (paletteDrag && paletteDrag.html5Active) {
          paletteDrag = null;
        }
      });

      el.addEventListener('click', function () {
        if (suppressClickPartType === partType) {
          suppressClickPartType = null;
          if (suppressClickTimer) {
            clearTimeout(suppressClickTimer);
            suppressClickTimer = null;
          }
          return;
        }
        addPart(partType);
      });
    });
  }

  function resetPartFilter() {
    ui.partCat = 'all';
    ui.partSearch = '';
    const inp = document.getElementById('ardPartSearch');
    if (inp) inp.value = '';
    renderPartsLibrary();
  }

  /* ---------- Load Experiment & Blank Workbench ---------- */
  function loadProject(id) {
    const exp = ArduinoExperiments.getById(id);
    if (!exp) return false;

    ui.mode = 'experiment';
    ui.activeExperimentId = exp.id;
    ui.selectedPartId = null;
    ui.selectedWireId = null;
    ui.wireStart = null;
    ui.controls = Array.isArray(exp.controls) ? exp.controls.slice() : [];
    ui.wiringText = Array.isArray(exp.wiringText) ? exp.wiringText.slice() : [];

    // Deep clone parts and wires
    let maxPartSeq = 1;
    ui.parts = (exp.parts || []).map((p, idx) => {
      const def = ArduinoCatalog.getComponent(p.type);
      const defaultProps = def && def.defaultProps ? def.defaultProps : {};
      maxPartSeq = Math.max(maxPartSeq, idx + 2);
      return {
        id: String(p.id),
        type: def ? def.type : p.type,
        label: p.label || (def ? def.name : p.type),
        x: numOr(p.x, 500),
        y: numOr(p.y, 200),
        rotation: numOr(p.rotation, 0),
        props: Object.assign({}, defaultProps, p.props || {})
      };
    });
    ui.nextPartSeq = maxPartSeq;

    let maxWireSeq = 1;
    ui.wires = (exp.wires || []).map((w, idx) => {
      maxWireSeq = Math.max(maxWireSeq, idx + 2);
      return {
        id: String(w.id || ('w' + (idx + 1))),
        from: { partId: w.from.partId, pinId: w.from.pinId },
        to: { partId: w.to.partId, pinId: w.to.pinId },
        color: w.color || '#38BDF8'
      };
    });
    ui.nextWireSeq = maxWireSeq;

    // Apply experiment instruments
    const inst = exp.instruments || {};
    ui.instruments.dcSupply = Object.assign({ voltage: 12.0, currentLimit: 2.0, enabled: true }, inst.dcSupply || {});
    ui.instruments.sigGen = Object.assign({ waveform: 'sine', freqHz: 100, vpp: 5.0, offsetV: 2.5, dutyPct: 50, enabled: true }, inst.sigGen || {});
    ui.instruments.scope = Object.assign({
      ch1Target: 'uno:D13',
      ch2Target: 'uno:GND',
      timebaseMsDiv: 5,
      vPerDiv: 2,
      coupling: 'DC',
      triggerSrc: 'ch1',
      triggerSlope: 'rising',
      triggerLevelV: 2.5,
      triggerMode: 'auto',
      paused: false
    }, inst.scope || {});
    ui.lastTriggeredScopeFrame = null;

    // Sync bindEnv parts with current st.env
    syncPartPropsFromInitialExperiment();

    const ed = document.getElementById('ardCodeEditor');
    if (ed) ed.value = exp.code || BLANK_SKETCH;

    showCanvasNotice('', '');
    rebuildCircuit(false);
    renderProjectList();
    renderEnvControls();
    run();
    redraw();
    return true;
  }

  function syncPartPropsFromInitialExperiment() {
    ui.parts.forEach((part) => {
      if (!part.props || !part.props.bindEnv) return;
      if (part.type === 'pushbutton' && part.props.pressed !== undefined) st.env.buttonPressed = Boolean(part.props.pressed);
      else if (part.type === 'potentiometer' && part.props.valuePct !== undefined) st.env.potVal = Math.round((Number(part.props.valuePct) / 100) * 1023);
      else if (part.type === 'hcsr04' && part.props.distanceCm !== undefined) st.env.distanceCm = Number(part.props.distanceCm);
      else if (part.type === 'ldr' && part.props.lightPct !== undefined) st.env.lightPct = Number(part.props.lightPct);
      else if (part.type === 'tmp36' && part.props.tempC !== undefined) st.env.tempC = Number(part.props.tempC);
      else if (part.type === 'dht22') {
        if (part.props.tempC !== undefined) st.env.tempC = Number(part.props.tempC);
        if (part.props.humidityPct !== undefined) st.env.humidityPct = Number(part.props.humidityPct);
      } else if (part.type === 'pir' && part.props.motion !== undefined) st.env.pirMotion = Boolean(part.props.motion);
      else if (part.type === 'mq2' && part.props.gasPpm !== undefined) st.env.gasPpm = Number(part.props.gasPpm);
      else if (part.type === 'mpu6050') {
        if (part.props.pitchDeg !== undefined) st.env.imuPitch = Number(part.props.pitchDeg);
        if (part.props.rollDeg !== undefined) st.env.imuRoll = Number(part.props.rollDeg);
      }
    });
  }

  function loadBlankWorkbench() {
    runner.stop();
    runner.resetBoard();
    ui.mode = 'blank';
    ui.activeExperimentId = null;
    ui.selectedPartId = null;
    ui.selectedWireId = null;
    ui.wireStart = null;
    ui.parts = [];
    ui.wires = [];
    ui.nextPartSeq = 1;
    ui.nextWireSeq = 1;
    ui.controls = [];
    ui.wiringText = [];
    ui.instruments.scope = {
      ch1Target: 'uno:D13',
      ch2Target: 'uno:A0',
      timebaseMsDiv: 5,
      vPerDiv: 2,
      coupling: 'DC',
      triggerSrc: 'ch1',
      triggerSlope: 'rising',
      triggerLevelV: 2.5,
      triggerMode: 'auto',
      paused: false
    };
    ui.lastTriggeredScopeFrame = null;

    const ed = document.getElementById('ardCodeEditor');
    if (ed) ed.value = BLANK_SKETCH;

    setLeftTab('parts');
    setTool('select');
    showDiagnostics([], null);
    showCanvasNotice('Blank workbench ready. Click or drag parts from the Parts Library onto the canvas and connect pins with the Wire tool.', 'ok');
    rebuildCircuit(false);
    renderProjectList();
    renderEnvControls();
    refreshSerialUI();
    syncStatusUI();
    redraw();
  }

  /* ---------- Simulation Execution Controls ---------- */
  function run() {
    const ed = document.getElementById('ardCodeEditor');
    const code = ed ? ed.value : BLANK_SKETCH;
    const res = runner.load(code);
    showDiagnostics(res.diagnostics, null);
    if (!res.ok) {
      syncStatusUI();
      return false;
    }
    runner.bindCircuit(circuit);
    runner.start();
    syncStatusUI();
    redraw();
    return true;
  }

  function pause() {
    if (!st.running) return;
    if (st.paused) {
      resume();
    } else {
      runner.pause();
      syncStatusUI();
      markDirty();
      redraw();
    }
  }

  function resume() {
    if (!st.running) {
      run();
      return;
    }
    if (st.paused) {
      runner.resume();
      syncStatusUI();
      markDirty();
    }
  }

  async function step() {
    if (!st.running) {
      const ed = document.getElementById('ardCodeEditor');
      const code = ed ? ed.value : BLANK_SKETCH;
      const res = runner.load(code);
      showDiagnostics(res.diagnostics, null);
      if (!res.ok) {
        syncStatusUI();
        return;
      }
      runner.bindCircuit(circuit);
    }
    await runner.step();
    if (circuit) {
      syncEnvToParts();
      ArduinoCircuit.stepPhysics(circuit, st, st.env, 0.1);
      if (!ui.instruments.scope.paused) {
        ArduinoCircuit.sampleOscilloscope(circuit, ui.instruments.scope, circuit.simTimeSec);
      }
    }
    if (st.lastError) {
      showDiagnostics([], st.lastError);
    }
    syncStatusUI();
    refreshSerialUI();
    refreshInspector(false);
    updateInstrumentTelemetry();
    redraw();
  }

  function reset() {
    if (ui.mode === 'experiment' && ui.activeExperimentId) {
      loadProject(ui.activeExperimentId);
    } else {
      loadBlankWorkbench();
    }
  }

  function toggleSimulation() {
    if (st.running) {
      runner.stop();
      syncStatusUI();
      redraw();
    } else {
      run();
    }
  }

  function syncStatusUI() {
    const badge = document.getElementById('ardSimStatus');
    const runBtn = document.getElementById('btnArdRun');
    const pauseBtn = document.getElementById('btnArdPause');
    const compStatus = document.getElementById('ardCompileStatus');

    if (st.lastError) {
      if (badge) {
        badge.textContent = 'Error';
        badge.className = 'sim-status-badge error';
      }
      showDiagnostics([], st.lastError);
    } else if (st.running && st.paused) {
      if (badge) {
        badge.textContent = 'Paused';
        badge.className = 'sim-status-badge paused';
      }
    } else if (st.running) {
      if (badge) {
        badge.textContent = 'Running';
        badge.className = 'sim-status-badge running';
      }
    } else {
      if (badge) {
        badge.textContent = 'Stopped';
        badge.className = 'sim-status-badge';
      }
    }

    if (runBtn) {
      runBtn.textContent = st.running ? 'Stop' : 'Start Simulation';
      runBtn.setAttribute('aria-label', st.running ? 'Stop Simulation' : 'Start Simulation');
      runBtn.classList.toggle('active', st.running);
    }
    if (pauseBtn) {
      pauseBtn.textContent = (st.running && st.paused) ? 'Resume' : 'Pause';
      pauseBtn.disabled = !st.running;
      pauseBtn.classList.toggle('active', Boolean(st.running && st.paused));
    }
    if (compStatus && !st.lastError) {
      compStatus.textContent = st.running ? (st.paused ? 'Paused' : 'Running') : 'Ready';
    }
  }

  /* ---------- Workbench Part & Wire Manipulation ---------- */
  function addPart(type, x, y, propsOverride) {
    const def = ArduinoCatalog.getComponent(type);
    if (!def) return null;

    const seq = ui.nextPartSeq++;
    const prefixMap = {
      resistor: 'r',
      led: 'led',
      rgb_led: 'rgb',
      capacitor: 'c',
      pushbutton: 'btn',
      slide_switch: 'sw',
      potentiometer: 'pot',
      buzzer: 'buz',
      mosfet_n: 'mos',
      diode: 'd',
      dc_supply: 'dc',
      sig_gen: 'sig',
      oscilloscope: 'osc'
    };
    const prefix = prefixMap[def.type] || def.type.replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'part';
    let id = prefix + seq;
    while (ui.parts.some((p) => p.id === id)) {
      id = prefix + (ui.nextPartSeq++);
    }

    const idx = ui.parts.length;
    const defaultX = clamp(440 + (idx % 3) * 120, 390, 770);
    const defaultY = clamp(140 + Math.floor(idx / 3) * 95, 95, 370);
    const px = x !== undefined ? clamp(Number(x), 40, WORLD_W - 40) : defaultX;
    const py = y !== undefined ? clamp(Number(y), 40, WORLD_H - 40) : defaultY;

    const newPart = {
      id,
      type: def.type,
      label: def.name.toUpperCase(),
      x: Math.round(px),
      y: Math.round(py),
      rotation: 0,
      props: Object.assign({}, def.defaultProps || {}, propsOverride || {})
    };

    ui.parts.push(newPart);
    ui.selectedPartId = newPart.id;
    ui.selectedWireId = null;
    if (ui.tool === 'wire') setTool('select');
    showCanvasNotice('', '');
    rebuildCircuit(true);
    redraw();
    return newPart;
  }

  function deleteSelected() {
    if (ui.selectedPartId) {
      const targetId = ui.selectedPartId;
      ui.parts = ui.parts.filter((p) => p.id !== targetId);
      ui.wires = ui.wires.filter((w) => w.from.partId !== targetId && w.to.partId !== targetId);
      ui.selectedPartId = null;
      rebuildCircuit(true);
      redraw();
      return;
    }
    if (ui.selectedWireId) {
      const targetWire = ui.selectedWireId;
      ui.wires = ui.wires.filter((w) => w.id !== targetWire);
      ui.selectedWireId = null;
      rebuildCircuit(true);
      redraw();
    }
  }

  function rotateSelected() {
    if (!ui.selectedPartId) return;
    const part = ui.parts.find((p) => p.id === ui.selectedPartId);
    if (!part) return;
    part.rotation = ((Number(part.rotation) || 0) + 90) % 360;
    redraw();
  }

  function setTool(tool) {
    const map = { interact: 'select', delWire: 'delete' };
    const next = map[tool] || tool;
    ui.tool = ['select', 'wire', 'delete'].includes(next) ? next : 'select';
    ui.wireStart = null;
    document.querySelectorAll('.ard-tool-btn').forEach((b) => {
      const act = b.dataset.tool === ui.tool;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    redraw();
  }

  function setWireColor(hex) {
    ui.wireColor = String(hex || '#38BDF8');
    document.querySelectorAll('.wire-swatch').forEach((b) => {
      const colAttr = (b.dataset && b.dataset.wirecolor) ? String(b.dataset.wirecolor) : '';
      const act = colAttr.toLowerCase() === ui.wireColor.toLowerCase();
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    if (ui.selectedWireId) {
      const w = ui.wires.find((item) => item.id === ui.selectedWireId);
      if (w) {
        w.color = ui.wireColor;
        markDirty();
        redraw();
      }
    }
  }

  function toggleBreadboard(force) {
    ui.breadboardEnabled = typeof force === 'boolean' ? force : !ui.breadboardEnabled;
    const btn = document.getElementById('btnArdBreadboard');
    if (btn) {
      btn.classList.toggle('active', ui.breadboardEnabled);
      btn.setAttribute('aria-pressed', ui.breadboardEnabled ? 'true' : 'false');
    }
    rebuildCircuit(true);
    redraw();
  }

  function selectPart(id) {
    ui.selectedPartId = id || null;
    ui.selectedWireId = null;
    updateToolbarSelectionButtons();
    refreshInspector(true);
    redraw();
  }

  function selectWire(id) {
    ui.selectedWireId = id || null;
    ui.selectedPartId = null;
    updateToolbarSelectionButtons();
    refreshInspector(true);
    redraw();
  }

  function updateToolbarSelectionButtons() {
    const rotBtn = document.getElementById('btnArdRotate');
    const delBtn = document.getElementById('btnArdDeleteSel');
    if (rotBtn) rotBtn.disabled = !ui.selectedPartId;
    if (delBtn) delBtn.disabled = !(ui.selectedPartId || ui.selectedWireId);
  }

  function updatePartProp(partId, key, rawValue) {
    const part = ui.parts.find((p) => p.id === partId);
    if (!part) return;
    const def = ArduinoCatalog.getComponent(part.type);
    const schemaItem = def && Array.isArray(def.propSchema)
      ? def.propSchema.find((s) => s.key === key)
      : null;

    let cleanVal = rawValue;
    if (schemaItem) {
      if (schemaItem.type === 'number' || schemaItem.type === 'range') {
        const num = parseFloat(rawValue);
        const fallback = part.props[key] !== undefined ? Number(part.props[key]) : (schemaItem.min || 0);
        let bounded = isNaN(num) ? fallback : num;
        if (schemaItem.min !== undefined) bounded = Math.max(schemaItem.min, bounded);
        if (schemaItem.max !== undefined) bounded = Math.min(schemaItem.max, bounded);
        cleanVal = bounded;
      } else if (schemaItem.type === 'boolean') {
        cleanVal = Boolean(rawValue);
      } else if (schemaItem.type === 'select') {
        const strVal = String(rawValue);
        if (Array.isArray(schemaItem.options) && schemaItem.options.length) {
          cleanVal = schemaItem.options.includes(strVal) ? strVal : schemaItem.options[0];
        } else {
          cleanVal = strVal;
        }
      }
    }

    part.props[key] = cleanVal;
    if (circuit && Array.isArray(circuit.parts)) {
      const cp = circuit.parts.find((c) => c.id === part.id);
      if (cp) cp.props[key] = cleanVal;
    }

    if (part.props.bindEnv) {
      syncPartToEnv(part);
    }

    if (part.type === 'dc_supply' || part.type === 'sig_gen' || part.type === 'oscilloscope') {
      syncInstrumentDocksFromParts();
    }

    if (circuit) {
      ArduinoCircuit.stepPhysics(circuit, st, st.env, 0);
      if (!ui.instruments.scope.paused) {
        ArduinoCircuit.sampleOscilloscope(circuit, ui.instruments.scope, circuit.simTimeSec);
      }
    }
    refreshInspector(false);
    updateInstrumentTelemetry();
    redraw();
  }

  function setZoom(nextZoom) {
    ui.camera.zoom = clamp(Number(nextZoom) || 1, 0.5, 2.5);
    const lbl = document.getElementById('ardZoomReadout');
    if (lbl) lbl.textContent = Math.round(ui.camera.zoom * 100) + '%';
    redraw();
  }

  function getZoom() {
    return ui.camera.zoom;
  }

  function fitView() {
    ui.camera.zoom = 1;
    ui.camera.panX = 0;
    ui.camera.panY = 0;
    const lbl = document.getElementById('ardZoomReadout');
    if (lbl) lbl.textContent = '100%';
    redraw();
  }

  /* ---------- Inspector & Environment Controls ---------- */
  function refreshInspector(forceRebuildForm) {
    updateToolbarSelectionButtons();
    const tagEl = document.getElementById('ardInspectorTag');
    const liveEl = document.getElementById('ardInspectorLive');
    const formEl = document.getElementById('ardInspectorForm');
    if (!formEl || !liveEl || !tagEl) return;

    if (ui.selectedPartId) {
      const part = ui.parts.find((p) => p.id === ui.selectedPartId);
      if (!part) {
        ui.selectedPartId = null;
        refreshInspector(true);
        return;
      }
      const def = ArduinoCatalog.getComponent(part.type);
      const ps = (circuit && circuit.partStates && circuit.partStates[part.id]) || {};
      tagEl.textContent = (def ? def.name : part.type) + ' (' + part.id + ')';

      // Live electrical telemetry chips
      const chips = [];
      if (part.type === 'resistor' && ps.currentMa !== undefined) {
        chips.push({ txt: 'I = ' + ps.currentMa.toFixed(2) + ' mA' });
        chips.push({ txt: 'P = ' + (ps.powerMw || 0).toFixed(1) + ' mW' });
      } else if (part.type === 'led') {
        chips.push({ txt: 'I = ' + (ps.iMa || 0).toFixed(1) + ' mA', cls: ps.overcurrent ? 'warn' : 'good' });
        if (ps.overcurrent) chips.push({ txt: 'OVERCURRENT >40mA', cls: 'warn' });
      } else if (part.type === 'capacitor') {
        chips.push({ txt: 'Vcap = ' + (ps.vCap || 0).toFixed(2) + ' V', cls: ps.overVoltage ? 'warn' : 'good' });
        if (ps.reversePolarity) chips.push({ txt: 'REVERSE POLARITY', cls: 'warn' });
      } else if (part.type === 'mosfet_n') {
        chips.push({ txt: 'Vgs = ' + (ps.vgs || 0).toFixed(2) + ' V' });
        chips.push({ txt: 'Duty = ' + Math.round((ps.dutyAvg || 0) * 100) + '%', cls: ps.conducting ? 'good' : '' });
        chips.push({ txt: 'Id = ' + (ps.drainCurrentMa || 0).toFixed(1) + ' mA' });
        if (ps.flybackProtected) chips.push({ txt: 'FLYBACK OK', cls: 'good' });
        if (ps.flybackWarning) chips.push({ txt: 'NO FLYBACK DIODE', cls: 'warn' });
      } else if (part.type === 'dc_supply') {
        chips.push({ txt: 'Mode ' + (ps.mode || 'OFF'), cls: ps.mode === 'CC' ? 'warn' : 'good' });
        chips.push({ txt: 'Vout = ' + (ps.voltageV || 0).toFixed(2) + ' V' });
        chips.push({ txt: 'Iload = ' + ((ps.currentMa || 0) / 1000).toFixed(3) + ' A' });
      } else if (part.type === 'sig_gen') {
        chips.push({ txt: 'Vinst = ' + (ps.instantV || 0).toFixed(2) + ' V' });
      } else if (part.type === 'potentiometer') {
        chips.push({ txt: 'Wiper = ' + (ps.wiperVoltageV || 0).toFixed(2) + ' V' });
      } else if (part.type === 'fan12v' || part.type === 'dcmotor') {
        chips.push({ txt: 'Vload = ' + (ps.voltageV || 0).toFixed(2) + ' V' });
        chips.push({ txt: 'Iload = ' + (ps.currentMa || 0).toFixed(1) + ' mA' });
      }
      liveEl.innerHTML = chips.map((c) => '<span class="ard-telemetry-chip ' + (c.cls || '') + '">' + escapeHtml(c.txt) + '</span>').join('');

      const formKey = 'part:' + part.id + ':' + (def ? def.type : part.type);
      if (forceRebuildForm || ui.lastInspectorKey !== formKey) {
        ui.lastInspectorKey = formKey;
        const schema = (def && Array.isArray(def.propSchema)) ? def.propSchema : [];
        let formHtml = '<div class="ard-inspector-grid">';
        schema.forEach((s) => {
          const val = part.props[s.key] !== undefined ? part.props[s.key] : (def.defaultProps ? def.defaultProps[s.key] : '');
          const fieldId = 'insp_' + part.id + '_' + s.key;
          formHtml += '<div class="ard-prop-field">';
          formHtml += '<label for="' + escapeHtml(fieldId) + '"><span>' + escapeHtml(s.label) + '</span><span>' + escapeHtml(s.unit || '') + '</span></label>';
          if (s.type === 'select') {
            formHtml += '<select id="' + escapeHtml(fieldId) + '" class="ard-select" data-propkey="' + escapeHtml(s.key) + '">';
            (s.options || []).forEach((opt) => {
              formHtml += '<option value="' + escapeHtml(opt) + '"' + (String(val) === String(opt) ? ' selected' : '') + '>' + escapeHtml(opt) + '</option>';
            });
            formHtml += '</select>';
          } else if (s.type === 'boolean') {
            formHtml += '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="' + escapeHtml(fieldId) + '" data-propkey="' + escapeHtml(s.key) + '"' + (val ? ' checked' : '') + '><span>' + (val ? 'Enabled' : 'Disabled') + '</span></label>';
          } else if (s.type === 'range') {
            formHtml += '<input type="range" id="' + escapeHtml(fieldId) + '" data-propkey="' + escapeHtml(s.key) + '" min="' + (s.min !== undefined ? s.min : 0) + '" max="' + (s.max !== undefined ? s.max : 100) + '" step="' + (s.step !== undefined ? s.step : 1) + '" value="' + escapeHtml(val) + '">';
          } else {
            formHtml += '<input type="number" id="' + escapeHtml(fieldId) + '" class="ard-input" data-propkey="' + escapeHtml(s.key) + '" min="' + (s.min !== undefined ? s.min : '') + '" max="' + (s.max !== undefined ? s.max : '') + '" step="' + (s.step !== undefined ? s.step : 'any') + '" value="' + escapeHtml(val) + '">';
          }
          formHtml += '</div>';
        });
        formHtml += '</div>';
        formHtml += '<div class="ard-inspector-actions">' +
          '<button type="button" class="btn btn-sm" onclick="ArduinoStudio.rotateSelected()">Rotate 90&deg;</button>' +
          '<button type="button" class="btn btn-sm" onclick="ArduinoStudio.deleteSelected()">Delete Part</button>' +
        '</div>';
        formEl.innerHTML = formHtml;

        formEl.querySelectorAll('[data-propkey]').forEach((inputEl) => {
          const pKey = inputEl.dataset.propkey;
          const evName = inputEl.type === 'range' ? 'input' : 'change';
          inputEl.addEventListener(evName, function () {
            const v = inputEl.type === 'checkbox' ? inputEl.checked : inputEl.value;
            updatePartProp(part.id, pKey, v);
            if (inputEl.type === 'number' && part.props[pKey] !== undefined) {
              inputEl.value = part.props[pKey];
            }
          });
        });
      }
      return;
    }

    if (ui.selectedWireId) {
      const w = ui.wires.find((item) => item.id === ui.selectedWireId);
      if (!w) {
        ui.selectedWireId = null;
        refreshInspector(true);
        return;
      }
      tagEl.textContent = 'Wire (' + w.id + ')';
      const epKey = w.from.partId + ':' + w.from.pinId;
      const canon = ArduinoCircuit.normalizeTerminalKey(w.from.partId, w.from.pinId, ui.breadboardEnabled);
      const nid = circuit && circuit.netMap ? (circuit.netMap[canon] !== undefined ? circuit.netMap[canon] : circuit.netMap[epKey]) : undefined;
      const vNet = (nid !== undefined && circuit.nodeVoltage) ? (circuit.nodeVoltage[nid] || 0) : 0;
      liveEl.innerHTML = '<span class="ard-telemetry-chip">' + escapeHtml(w.from.partId + ':' + w.from.pinId + ' to ' + w.to.partId + ':' + w.to.pinId) + '</span>' +
        '<span class="ard-telemetry-chip">' + (nid !== undefined ? ('net #' + nid + ' · ' + vNet.toFixed(2) + ' V') : 'unconnected') + '</span>';

      const wKey = 'wire:' + w.id;
      if (forceRebuildForm || ui.lastInspectorKey !== wKey) {
        ui.lastInspectorKey = wKey;
        formEl.innerHTML = '<div class="ard-inspector-actions">' +
          WIRE_PALETTE.map((col) => {
            const isAct = col.toLowerCase() === String(w.color).toLowerCase();
            return '<button type="button" class="wire-swatch ' + (isAct ? 'active' : '') + '" data-wirecolor="' + col + '" style="background:' + col + '" aria-label="Recolor wire ' + col + '" aria-pressed="' + (isAct ? 'true' : 'false') + '" onclick="ArduinoStudio.setWireColor(\'' + col + '\')"></button>';
          }).join('') +
          '<button type="button" class="btn btn-sm" onclick="ArduinoStudio.deleteSelected()">Delete Wire</button>' +
        '</div>';
      }
      return;
    }

    tagEl.textContent = 'No selection';
    liveEl.innerHTML = '';
    if (forceRebuildForm || ui.lastInspectorKey !== 'empty') {
      ui.lastInspectorKey = 'empty';
      formEl.innerHTML = '<div class="ard-tip">Click any placed component or wire on the canvas to inspect or edit parameters, or switch to the Wire tool to route pins.</div>';
    }
  }

  function renderWiringBar() {
    const bar = document.getElementById('ardWiringBar');
    if (!bar) return;
    if (ui.mode === 'experiment' && ui.wiringText.length) {
      bar.innerHTML = '<span class="wb-pin-lbl">PINOUT WIRING:</span>' +
        ui.wiringText.map((txt) => '<span class="wb-pin-chip">' + escapeHtml(txt) + '</span>').join('');
    } else if (ui.wires.length) {
      const preview = ui.wires.slice(0, 6).map((w) => w.from.partId + ':' + w.from.pinId + ' to ' + w.to.partId + ':' + w.to.pinId);
      bar.innerHTML = '<span class="wb-pin-lbl">WORKBENCH WIRES (' + ui.wires.length + '):</span>' +
        preview.map((txt) => '<span class="wb-pin-chip">' + escapeHtml(txt) + '</span>').join('');
    } else {
      bar.innerHTML = '<span class="wb-pin-lbl">WORKBENCH:</span><span class="wb-pin-chip">Place parts from the Parts Library and click two pins in Wire mode to connect.</span>';
    }
  }

  function renderEnvControls() {
    const box = document.getElementById('ardEnvControls');
    if (!box) return;
    const ctrls = ui.controls || [];
    let html = '';

    if (ctrls.includes('button')) {
      html += '<button type="button" class="btn primary" style="width:100%;margin-bottom:8px;" ' +
        'onmousedown="ArduinoStudio.setButton(true)" onmouseup="ArduinoStudio.setButton(false)" ' +
        'onmouseleave="ArduinoStudio.setButton(false)" ontouchstart="ArduinoStudio.setButton(true)" ontouchend="ArduinoStudio.setButton(false)">' +
        'Hold Breadboard Pushbutton (Pin D2)</button>';
    }
    if (ctrls.includes('motorDir')) {
      const d = st.env.motorDir;
      html += '<div class="control-group"><div class="control-top"><span>H Bridge Direction Logic (IN1 / IN2)</span><code>' + (d > 0 ? 'FORWARD (CW)' : (d < 0 ? 'REVERSE (CCW)' : 'ACTIVE BRAKE')) + '</code></div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">' +
        '<button type="button" class="btn btn-sm ' + (d === 1 ? 'primary' : '') + '" onclick="ArduinoStudio.setMotorDir(1)">Forward (CW)</button>' +
        '<button type="button" class="btn btn-sm ' + (d === 0 ? 'primary' : '') + '" onclick="ArduinoStudio.setMotorDir(0)">Brake</button>' +
        '<button type="button" class="btn btn-sm ' + (d === -1 ? 'primary' : '') + '" onclick="ArduinoStudio.setMotorDir(-1)">Reverse (CCW)</button>' +
        '</div></div>';
    }
    if (ctrls.includes('motorDirSimple')) {
      const d = st.env.motorDir >= 0 ? 1 : -1;
      html += '<div class="control-group"><div class="control-top"><span>Stepper Rotation Direction</span><code>' + (d > 0 ? 'CLOCKWISE (CW)' : 'COUNTER CW (CCW)') + '</code></div>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">' +
        '<button type="button" class="btn btn-sm ' + (d === 1 ? 'primary' : '') + '" onclick="ArduinoStudio.setMotorDir(1)">Spin Clockwise</button>' +
        '<button type="button" class="btn btn-sm ' + (d === -1 ? 'primary' : '') + '" onclick="ArduinoStudio.setMotorDir(-1)">Spin Counter CW</button>' +
        '</div></div>';
    }
    if (ctrls.includes('pir')) {
      const on = st.env.pirMotion;
      html += '<button type="button" class="btn ' + (on ? 'teal' : 'primary') + '" style="width:100%;margin-bottom:8px;" onclick="ArduinoStudio.togglePIR()">' +
        (on ? 'Motion Active (PIR HIGH = 3.3V) Click to Clear' : 'Trigger PIR Motion Sensor (or Click Dome on Canvas)') + '</button>';
    }
    if (ctrls.includes('pot')) {
      const expId = ui.activeExperimentId;
      const potTitle = expId === 'bldcEsc' ? 'ESC Throttle Stick (1000 to 2000 us)' :
                       expId === 'l298n' ? 'L298N PWM Speed Control (A0 to ~D9)' :
                       expId === 'a4988' ? 'A4988 Stepper Pulse Rate (A0)' : 'Potentiometer A0 (Drag Knob or Slide)';
      html += '<div class="control-group"><div class="control-top"><span>' + potTitle + '</span><code id="ardLblPot">' + st.env.potVal + ' (' + ((st.env.potVal / 1023) * 5).toFixed(2) + 'V)</code></div>' +
        '<input type="range" min="0" max="1023" step="4" value="' + st.env.potVal + '" oninput="ArduinoStudio.setEnv(\'potVal\', this.value)"></div>';
    }
    if (ctrls.includes('distance')) {
      html += '<div class="control-group"><div class="control-top"><span>HC-SR04 Obstacle Distance (Drag Block or Slide)</span><code id="ardLblDist">' + st.env.distanceCm + ' cm</code></div>' +
        '<input type="range" min="2" max="400" step="1" value="' + st.env.distanceCm + '" oninput="ArduinoStudio.setEnv(\'distanceCm\', this.value)"></div>';
    }
    if (ctrls.includes('light')) {
      html += '<div class="control-group"><div class="control-top"><span>Ambient Sunlight (LDR A1)</span><code id="ardLblLight">' + st.env.lightPct + '%</code></div>' +
        '<input type="range" min="0" max="100" step="1" value="' + st.env.lightPct + '" oninput="ArduinoStudio.setEnv(\'lightPct\', this.value)"></div>';
    }
    if (ctrls.includes('temp')) {
      html += '<div class="control-group"><div class="control-top"><span>Temperature Sensor (' + (ui.activeExperimentId === 'iotSafety' ? 'DHT22' : 'TMP36 A2') + ')</span><code id="ardLblTemp">' + Number(st.env.tempC).toFixed(1) + ' C</code></div>' +
        '<input type="range" min="15" max="62" step="0.5" value="' + st.env.tempC + '" oninput="ArduinoStudio.setEnv(\'tempC\', this.value)"></div>';
    }
    if (ctrls.includes('humidity')) {
      html += '<div class="control-group"><div class="control-top"><span>DHT22 Relative Humidity</span><code id="ardLblHum">' + st.env.humidityPct + '% RH</code></div>' +
        '<input type="range" min="20" max="95" step="1" value="' + st.env.humidityPct + '" oninput="ArduinoStudio.setEnv(\'humidityPct\', this.value)"></div>';
    }
    if (ctrls.includes('gas')) {
      html += '<div class="control-group"><div class="control-top"><span>MQ-2 Smoke &amp; Flammable Gas (A3, Alarm above 420 ppm)</span><code id="ardLblGas">' + st.env.gasPpm + ' ppm</code></div>' +
        '<input type="range" min="60" max="880" step="10" value="' + st.env.gasPpm + '" oninput="ArduinoStudio.setEnv(\'gasPpm\', this.value)"></div>';
    }
    if (ctrls.includes('imu')) {
      html += '<div class="imu-grid">' +
        '<div class="control-group"><div class="control-top"><span>MPU6050 Pitch Angle</span><code id="ardLblPitch">' + st.env.imuPitch + '&deg;</code></div>' +
        '<input type="range" min="-45" max="45" step="1" value="' + st.env.imuPitch + '" oninput="ArduinoStudio.setEnv(\'imuPitch\', this.value)"></div>' +
        '<div class="control-group"><div class="control-top"><span>MPU6050 Roll Angle</span><code id="ardLblRoll">' + st.env.imuRoll + '&deg;</code></div>' +
        '<input type="range" min="-45" max="45" step="1" value="' + st.env.imuRoll + '" oninput="ArduinoStudio.setEnv(\'imuRoll\', this.value)"></div>' +
        '</div>';
    }

    if (!html) {
      html = '<div class="ard-tip">Inspect live Arduino pins, wire current pulses, the dual channel oscilloscope, and Serial output, or edit the C++ sketch and click Verify &amp; Run.</div>';
    }
    box.innerHTML = html;
  }

  /* ---------- Right Dock: Serial Monitor & Plotter ---------- */
  function setRightTab(tab) {
    ui.rightTab = tab === 'plotter' ? 'plotter' : 'serial';
    document.querySelectorAll('.serial-tab').forEach((b) => {
      const target = ui.rightTab === 'plotter' ? 'plotter' : 'monitor';
      const act = b.dataset.serialtab === target;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    const mon = document.getElementById('ardSerialMonitorView');
    const plt = document.getElementById('ardSerialPlotterView');
    if (mon) mon.hidden = ui.rightTab === 'plotter';
    if (plt) plt.hidden = ui.rightTab !== 'plotter';
    if (ui.rightTab === 'plotter') {
      drawPlotter();
    }
  }

  function refreshSerialUI() {
    const box = document.getElementById('ardSerialLog');
    if (box) {
      box.textContent = st.serialLog.length ? st.serialLog.join('\n') : 'Serial Monitor ready (9600 baud).';
      box.scrollTop = box.scrollHeight;
    }
    if (ui.rightTab === 'plotter') {
      drawPlotter();
    }
  }

  function sendSerial() {
    const inp = document.getElementById('ardSerialInput');
    if (!inp) return;
    const text = inp.value;
    if (!text) return;
    sendSerialInput(text + '\n');
    inp.value = '';
  }

  function sendSerialInput(text) {
    const str = String(text === undefined || text === null ? '' : text);
    runner.sendSerialInput(str);
    const clean = str.replace(/\r?\n$/, '');
    if (clean) {
      st.serialLog.push('RX> ' + clean);
      if (st.serialLog.length > 60) st.serialLog.shift();
      refreshSerialUI();
    }
  }

  function clearSerial() {
    st.serialLog = [];
    st.serialPlotSamples = [];
    st.serialPlotLabels = [];
    refreshSerialUI();
    drawPlotter();
  }

  function drawPlotter() {
    const c = document.getElementById('ardPlotterCanvas');
    const emptyMsg = document.getElementById('ardPlotterEmpty');
    if (!c) return;
    const samples = st.serialPlotSamples || [];
    if (emptyMsg) emptyMsg.hidden = samples.length > 0;

    const rect = c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (rect.width >= 20 && rect.height >= 20) {
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (c.width !== tw || c.height !== th) {
        c.width = tw;
        c.height = th;
      }
    }

    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.save();
    ctx.fillStyle = isDarkTheme() ? '#000000' : '#181818';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let gx = 1; gx < 5; gx++) {
      const x = (gx / 5) * w;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let gy = 1; gy < 4; gy++) {
      const y = (gy / 4) * h;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    if (!samples.length) {
      ctx.fillStyle = '#A1A1AA';
      ctx.font = '500 ' + Math.round(11 * dpr) + 'px Geist Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Awaiting numeric Serial telemetry', w / 2, h / 2);
      ctx.restore();
      return;
    }

    let minV = Infinity;
    let maxV = -Infinity;
    let chCount = 1;
    samples.forEach((s) => {
      const vals = s.values || [];
      chCount = Math.max(chCount, vals.length);
      vals.forEach((v) => {
        if (isFinite(v)) {
          if (v < minV) minV = v;
          if (v > maxV) maxV = v;
        }
      });
    });
    if (!isFinite(minV) || !isFinite(maxV)) {
      minV = 0; maxV = 5;
    }
    if (Math.abs(maxV - minV) < 1e-6) {
      minV -= 1; maxV += 1;
    }
    const pad = (maxV - minV) * 0.1;
    minV -= pad;
    maxV += pad;

    const palette = ['#38BDF8', '#F59E0B', '#34D399', '#FB7185', '#A78BFA'];
    const padPx = 12 * dpr;
    for (let ch = 0; ch < chCount; ch++) {
      ctx.strokeStyle = palette[ch % palette.length];
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < samples.length; i++) {
        const val = samples[i].values && samples[i].values[ch];
        if (val === undefined || !isFinite(val)) continue;
        const px = padPx + (i / Math.max(1, samples.length - 1)) * (w - padPx * 2);
        const py = h - padPx - ((val - minV) / (maxV - minV)) * (h - padPx * 2);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Legend
    const last = samples[samples.length - 1];
    ctx.font = '600 ' + Math.round(10 * dpr) + 'px Geist Mono, monospace';
    ctx.textAlign = 'left';
    let lx = padPx;
    (last.values || []).forEach((v, idx) => {
      const lbl = (st.serialPlotLabels && st.serialPlotLabels[idx]) || ('CH' + (idx + 1));
      const txt = lbl + ': ' + Number(v).toFixed(2);
      ctx.fillStyle = palette[idx % palette.length];
      ctx.fillText(txt, lx, padPx + 4 * dpr);
      lx += ctx.measureText(txt).width + 12 * dpr;
    });

    ctx.restore();
  }

  /* ---------- Virtual Bench Instruments Dock ---------- */
  function setInstrumentTab(tab) {
    const t = String(tab || 'all');
    ui.instrumentTab = ['all', 'scope', 'dc_supply', 'sig_gen'].includes(t) ? t : 'all';
    document.querySelectorAll('.inst-tab').forEach((b) => {
      const act = b.dataset.insttab === ui.instrumentTab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    const grid = document.getElementById('ardBenchGrid');
    if (grid) grid.setAttribute('data-instfilter', ui.instrumentTab);
    markDirty();
    if (ui.instrumentTab === 'all' || ui.instrumentTab === 'scope') {
      drawOscilloscope();
    }
  }

  function setMobilePane(pane) {
    const aliasMap = {
      workbench: 'canvas',
      experiments: 'left',
      parts: 'left',
      code: 'right',
      serial: 'right'
    };
    const next = aliasMap[pane] || pane;
    ui.mobilePane = ['canvas', 'left', 'right', 'instruments'].includes(next) ? next : 'canvas';
    const sec = document.getElementById('ard-part-sim');
    if (sec) sec.setAttribute('data-mob-view', ui.mobilePane);
    document.querySelectorAll('.sim-mob-tab').forEach((b) => {
      const act = b.dataset.simview === ui.mobilePane;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    markDirty();
    requestAnimationFrame(() => {
      resizeCanvas();
      redraw();
    });
  }

  function toggleScopePause() {
    ui.instruments.scope.paused = !ui.instruments.scope.paused;
    markDirty();
    const sc = getScopePart();
    if (sc) {
      updatePartProp(sc.id, 'paused', ui.instruments.scope.paused);
    } else {
      syncInstrumentDocksFromParts();
      drawOscilloscope();
    }
  }

  function updateScopeConfig(key, value) {
    let cleanVal = value;
    if (key === 'triggerMode') {
      cleanVal = String(value || 'auto').toLowerCase() === 'normal' ? 'normal' : 'auto';
    }
    ui.instruments.scope[key] = cleanVal;
    if (key === 'triggerMode' || key === 'ch1Target' || key === 'ch2Target' || key === 'coupling' || key === 'triggerSrc') {
      ui.lastTriggeredScopeFrame = null;
    }
    markDirty();
    const sc = getScopePart();
    if (sc && sc.props && key in sc.props) {
      updatePartProp(sc.id, key, cleanVal);
    } else {
      syncInstrumentDocksFromParts();
      drawOscilloscope();
    }
  }

  function toggleDcSupply() {
    const next = !ui.instruments.dcSupply.enabled;
    ui.instruments.dcSupply.enabled = next;
    markDirty();
    const dc = getDcSupplyPart();
    if (dc) {
      updatePartProp(dc.id, 'enabled', next);
    } else {
      syncInstrumentDocksFromParts();
    }
  }

  function updateDcSupply(key, rawValue) {
    const val = parseFloat(rawValue);
    if (isNaN(val)) return;
    if (key === 'voltage') ui.instruments.dcSupply.voltage = clamp(val, 0, 30);
    if (key === 'currentLimit') ui.instruments.dcSupply.currentLimit = clamp(val, 0.05, 5.0);
    markDirty();
    const dc = getDcSupplyPart();
    if (dc) {
      updatePartProp(dc.id, key, ui.instruments.dcSupply[key]);
    } else {
      syncInstrumentDocksFromParts();
    }
  }

  function toggleSigGen() {
    const next = !ui.instruments.sigGen.enabled;
    ui.instruments.sigGen.enabled = next;
    markDirty();
    const sg = getSigGenPart();
    if (sg) {
      updatePartProp(sg.id, 'enabled', next);
    } else {
      syncInstrumentDocksFromParts();
    }
  }

  function updateSigGen(key, rawValue) {
    if (key === 'waveform') {
      ui.instruments.sigGen.waveform = String(rawValue || 'sine');
    } else {
      const val = parseFloat(rawValue);
      if (isNaN(val)) return;
      if (key === 'freqHz') ui.instruments.sigGen.freqHz = clamp(val, 0.1, 50000);
      if (key === 'vpp') ui.instruments.sigGen.vpp = clamp(val, 0.1, 20);
      if (key === 'offsetV') ui.instruments.sigGen.offsetV = clamp(val, -10, 10);
      if (key === 'dutyPct') ui.instruments.sigGen.dutyPct = clamp(val, 5, 95);
    }
    markDirty();
    const sg = getSigGenPart();
    if (sg) {
      updatePartProp(sg.id, key, ui.instruments.sigGen[key]);
    } else {
      syncInstrumentDocksFromParts();
    }
  }

  function updateInstrumentTelemetry() {
    if (!circuit) return;
    const dc = getDcSupplyPart();
    const dcModeEl = document.getElementById('ardDcSupplyMode');
    const dcReadEl = document.getElementById('ardDcSupplyReadout');
    if (dc && circuit.partStates[dc.id]) {
      const ds = circuit.partStates[dc.id];
      const mode = ds.mode || (ds.enabled === false ? 'OFF' : 'CV');
      if (dcModeEl) {
        dcModeEl.textContent = mode;
        dcModeEl.className = 'sim-status-badge ' + (mode === 'CC' ? 'error' : (mode === 'CV' ? 'running' : ''));
      }
      if (dcReadEl) {
        const vStr = (ds.voltageV || 0).toFixed(2) + ' V';
        const iStr = ((ds.currentMa || 0) / 1000).toFixed(3) + ' A';
        const pStr = (ds.powerW || 0).toFixed(2) + ' W';
        dcReadEl.innerHTML = '<span>' + vStr + '</span><span>' + iStr + '</span><span>' + pStr + '</span>';
      }
    } else if (dcModeEl && dcReadEl) {
      dcModeEl.textContent = ui.instruments.dcSupply.enabled ? 'STANDBY' : 'OFF';
      dcModeEl.className = 'sim-status-badge';
      dcReadEl.innerHTML = '<span>' + ui.instruments.dcSupply.voltage.toFixed(2) + ' V</span><span>0.000 A</span><span>0.00 W</span>';
    }

    const sg = getSigGenPart();
    const sgReadEl = document.getElementById('ardSigGenReadout');
    if (sg && circuit.partStates[sg.id] && sgReadEl) {
      const ss = circuit.partStates[sg.id];
      sgReadEl.textContent = ss.enabled ? ((ss.instantV || 0).toFixed(2) + ' V') : 'OFF';
    } else if (sgReadEl) {
      sgReadEl.textContent = ui.instruments.sigGen.enabled ? 'STANDBY' : 'OFF';
    }
  }

  function formatFreq(hz) {
    if (!hz || hz <= 0) return '0 Hz';
    if (hz >= 1000) return (hz / 1000).toFixed(2) + ' kHz';
    return hz.toFixed(1) + ' Hz';
  }

  function drawOscilloscope() {
    const c = document.getElementById('ardScopeCanvas');
    if (!c) return;

    const rect = c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (rect.width >= 20 && rect.height >= 20) {
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (c.width !== tw || c.height !== th) {
        c.width = tw;
        c.height = th;
      }
    }

    const frame = circuit
      ? ArduinoCircuit.sampleOscilloscope(circuit, ui.instruments.scope, circuit.simTimeSec)
      : null;

    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.save();
    ctx.fillStyle = isDarkTheme() ? '#000000' : '#181818';
    ctx.fillRect(0, 0, w, h);

    // 10x8 Graticule
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let gx = 1; gx < 10; gx++) {
      const x = (gx / 10) * w;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let gy = 1; gy < 8; gy++) {
      const y = (gy / 8) * h;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Center 0V baseline (midY at 62.5% height so positive 0..12V signals sit comfortably above 0V)
    const vDiv = Math.max(0.1, Number(ui.instruments.scope.vPerDiv) || 2);
    const pxPerDivY = h / 8;
    const zeroY = h * 0.625;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(0, zeroY); ctx.lineTo(w, zeroY); ctx.stroke();

    // Trigger level dashed line
    const trigLvl = Number(ui.instruments.scope.triggerLevelV) || 0;
    const trigY = zeroY - (trigLvl / vDiv) * pxPerDivY;
    if (trigY >= 0 && trigY <= h) {
      ctx.save();
      ctx.setLineDash([5 * dpr, 5 * dpr]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.beginPath(); ctx.moveTo(0, trigY); ctx.lineTo(w, trigY); ctx.stroke();
      ctx.restore();
    }

    const plotChannel = (samples, color) => {
      if (!samples || !samples.length) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const px = (i / Math.max(1, samples.length - 1)) * w;
        const py = clamp(zeroY - (samples[i] / vDiv) * pxPerDivY, 2, h - 2);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    const trigMode = String(ui.instruments.scope.triggerMode || 'auto').toLowerCase() === 'normal' ? 'normal' : 'auto';
    let displayFrame = frame;
    let trigStatusText = 'AUTO';
    let trigStatusClass = 'sim-status-badge';

    if (frame) {
      if (ui.instruments.scope.paused) {
        trigStatusText = 'HOLD';
        trigStatusClass = 'sim-status-badge paused';
      } else if (frame.triggered) {
        ui.lastTriggeredScopeFrame = frame;
        trigStatusText = 'TRIG';
        trigStatusClass = 'sim-status-badge running';
      } else if (trigMode === 'normal') {
        trigStatusText = 'WAIT';
        trigStatusClass = 'sim-status-badge paused';
        if (ui.lastTriggeredScopeFrame) {
          displayFrame = ui.lastTriggeredScopeFrame;
        } else {
          const nSamp = (frame.ch1Samples && frame.ch1Samples.length) || 240;
          displayFrame = {
            ch1Samples: new Float32Array(nSamp),
            ch2Samples: new Float32Array(nSamp),
            metrics: {
              ch1: { vpp: 0, vavg: 0, vmin: 0, vmax: 0, freqHz: 0, dutyPct: 0 },
              ch2: { vpp: 0, vavg: 0, vmin: 0, vmax: 0, freqHz: 0, dutyPct: 0 }
            },
            triggered: false
          };
        }
      } else {
        trigStatusText = 'AUTO';
        trigStatusClass = 'sim-status-badge';
      }
    }

    if (displayFrame) {
      plotChannel(displayFrame.ch1Samples, '#38BDF8');
      plotChannel(displayFrame.ch2Samples, '#F59E0B');

      const trigBadge = document.getElementById('ardScopeTrigStatus');
      if (trigBadge) {
        trigBadge.textContent = trigStatusText;
        trigBadge.className = trigStatusClass;
      }

      const m1 = displayFrame.metrics.ch1;
      const m2 = displayFrame.metrics.ch2;
      const r1 = document.getElementById('ardScopeReadoutCh1');
      const r2 = document.getElementById('ardScopeReadoutCh2');
      if (r1) {
        r1.textContent = 'CH1 (' + ui.instruments.scope.ch1Target + '): Vpp ' + m1.vpp.toFixed(2) + 'V · Vavg ' + m1.vavg.toFixed(2) + 'V · Freq ' + formatFreq(m1.freqHz) + ' · Duty ' + Math.round(m1.dutyPct) + '%';
      }
      if (r2) {
        r2.textContent = 'CH2 (' + ui.instruments.scope.ch2Target + '): Vpp ' + m2.vpp.toFixed(2) + 'V · Vavg ' + m2.vavg.toFixed(2) + 'V · Freq ' + formatFreq(m2.freqHz) + ' · Duty ' + Math.round(m2.dutyPct) + '%';
      }
    }

    // Legend overlay
    ctx.font = '600 ' + Math.round(10 * dpr) + 'px Geist Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('CH1 ' + ui.instruments.scope.ch1Target, 10 * dpr, 14 * dpr);
    ctx.fillStyle = '#F59E0B';
    ctx.fillText('CH2 ' + ui.instruments.scope.ch2Target, 10 * dpr, 28 * dpr);
    ctx.fillStyle = '#A1A1AA';
    ctx.textAlign = 'right';
    ctx.fillText(ui.instruments.scope.timebaseMsDiv + ' ms/div · ' + vDiv + ' V/div · ' + ui.instruments.scope.coupling + ' · ' + trigMode.toUpperCase(), w - 10 * dpr, 14 * dpr);

    ctx.restore();
  }

  /* ---------- Canvas Coordinate Math & Hit Testing ---------- */
  function getViewTransform(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const baseScale = Math.min(w / WORLD_W, h / WORLD_H);
    const offX = (w - WORLD_W * baseScale) * 0.5;
    const offY = (h - WORLD_H * baseScale) * 0.5;
    return { w, h, baseScale, offX, offY };
  }

  function screenToWorld(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dprX = canvas.width / Math.max(1, rect.width);
    const dprY = canvas.height / Math.max(1, rect.height);
    const sx = (clientX - rect.left) * dprX;
    const sy = (clientY - rect.top) * dprY;
    const vt = getViewTransform(canvas);
    const wx = ((sx - vt.offX) / vt.baseScale - ui.camera.panX) / ui.camera.zoom;
    const wy = ((sy - vt.offY) / vt.baseScale - ui.camera.panY) / ui.camera.zoom;
    return { wx, wy, sx, sy, rect };
  }

  function worldToCss(canvas, wx, wy) {
    const rect = canvas.getBoundingClientRect();
    const vt = getViewTransform(canvas);
    const sx = vt.offX + (wx * ui.camera.zoom + ui.camera.panX) * vt.baseScale;
    const sy = vt.offY + (wy * ui.camera.zoom + ui.camera.panY) * vt.baseScale;
    return {
      x: (sx / Math.max(1, canvas.width)) * rect.width,
      y: (sy / Math.max(1, canvas.height)) * rect.height
    };
  }

  function findPinAt(wx, wy, radius) {
    const r = radius || 10;
    let best = null;
    let bestDist = r;

    // 1. UNO pins
    ArduinoCatalog.UNO_PINS.forEach((p) => {
      const d = Math.hypot(wx - p.x, wy - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = {
          partId: 'uno',
          pinId: p.id,
          label: 'UNO ' + p.label,
          canonKey: p.canonical,
          x: p.x,
          y: p.y
        };
      }
    });

    // 2. Placed component pins
    ui.parts.forEach((part) => {
      const def = ArduinoCatalog.getComponent(part.type);
      if (!def || !Array.isArray(def.pins)) return;
      def.pins.forEach((pin) => {
        const pos = ArduinoCatalog.getPinWorldPos(part, pin.id);
        const d = Math.hypot(wx - pos.x, wy - pos.y);
        if (d < bestDist) {
          bestDist = d;
          best = {
            partId: part.id,
            pinId: pin.id,
            label: part.id + ':' + pin.label,
            canonKey: part.id + ':' + pin.id,
            x: pos.x,
            y: pos.y
          };
        }
      });
    });

    // 3. Breadboard holes (when enabled and within tight hole radius)
    if (ui.breadboardEnabled && wx >= BB_X && wx <= BB_X + BB_W && wy >= BB_Y && wy <= BB_Y + BB_H) {
      let bbBestDist = Math.min(bestDist, 7.5);
      for (let col = 1; col <= BB_COLS; col++) {
        const hx = BB_START_X + (col - 1) * BB_COL_STEP;
        if (Math.abs(wx - hx) > 8) continue;
        // Power rails
        const rails = [
          { id: 'tp' + col, y: BB_Y + 18, gk: 'bb:rail_top_pos', lbl: 'BB +5V Rail' },
          { id: 'tn' + col, y: BB_Y + 32, gk: 'bb:rail_top_neg', lbl: 'BB GND Rail' },
          { id: 'bp' + col, y: BB_Y + BB_H - 32, gk: 'bb:rail_bot_pos', lbl: 'BB +5V Rail' },
          { id: 'bn' + col, y: BB_Y + BB_H - 18, gk: 'bb:rail_bot_neg', lbl: 'BB GND Rail' }
        ];
        rails.forEach((rl) => {
          const d = Math.hypot(wx - hx, wy - rl.y);
          if (d < bbBestDist) {
            bbBestDist = d;
            best = { partId: 'bb', pinId: rl.id, label: rl.lbl, canonKey: rl.gk, groupKey: rl.gk, x: hx, y: rl.y };
          }
        });
        BB_TOP_ROWS.forEach((rowName, ri) => {
          const hy = BB_Y + 54 + ri * 18;
          const d = Math.hypot(wx - hx, wy - hy);
          if (d < bbBestDist) {
            bbBestDist = d;
            best = { partId: 'bb', pinId: rowName + col, label: 'BB ' + rowName + col, canonKey: 'bb:strip_top_' + col, groupKey: 'bb:strip_top_' + col, x: hx, y: hy };
          }
        });
        BB_BOT_ROWS.forEach((rowName, ri) => {
          const hy = BB_Y + 186 + ri * 18;
          const d = Math.hypot(wx - hx, wy - hy);
          if (d < bbBestDist) {
            bbBestDist = d;
            best = { partId: 'bb', pinId: rowName + col, label: 'BB ' + rowName + col, canonKey: 'bb:strip_bot_' + col, groupKey: 'bb:strip_bot_' + col, x: hx, y: hy };
          }
        });
      }
    }

    return best;
  }

  function getPartBounds(partOrId) {
    const part = typeof partOrId === 'string' ? ui.parts.find((p) => p.id === partOrId) : partOrId;
    if (!part) return null;
    const def = ArduinoCatalog.getComponent(part.type);
    const rot = ((Math.round((Number(part.rotation) || 0) / 90) * 90) % 360 + 360) % 360;
    const rawW = def ? def.width : 48;
    const rawH = def ? def.height : 48;
    const width = (rot === 90 || rot === 270) ? rawH : rawW;
    const height = (rot === 90 || rot === 270) ? rawW : rawH;
    return {
      x: part.x,
      y: part.y,
      width,
      height,
      left: part.x - width * 0.5,
      top: part.y - height * 0.5,
      right: part.x + width * 0.5,
      bottom: part.y + height * 0.5
    };
  }

  function findPartAt(wx, wy) {
    for (let i = ui.parts.length - 1; i >= 0; i--) {
      const part = ui.parts[i];
      const b = getPartBounds(part);
      if (!b) continue;
      const pad = 8;
      if (wx >= b.left - pad && wx <= b.right + pad &&
          wy >= b.top - pad && wy <= b.bottom + pad) {
        return part;
      }
    }
    return null;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function findWireAt(wx, wy) {
    let best = null;
    let bestDist = 9;
    ui.wires.forEach((w) => {
      const p0 = getEndpointWorldPos(w.from);
      const p1 = getEndpointWorldPos(w.to);
      if (!p0 || !p1) return;
      const mx = (p0.x + p1.x) * 0.5;
      const cy = Math.min(p0.y, p1.y) - 34;
      let prevX = p0.x;
      let prevY = p0.y;
      for (let s = 1; s <= 12; s++) {
        const u = s / 12;
        const inv = 1 - u;
        const bx = inv * inv * p0.x + 2 * inv * u * mx + u * u * p1.x;
        const by = inv * inv * p0.y + 2 * inv * u * cy + u * u * p1.y;
        const d = distToSegment(wx, wy, prevX, prevY, bx, by);
        if (d < bestDist) {
          bestDist = d;
          best = w;
        }
        prevX = bx;
        prevY = by;
      }
    });
    return best;
  }

  function updatePinTooltip(canvas, pin) {
    const tip = document.getElementById('ardPinTooltip');
    if (!tip) return;
    if (!pin) {
      tip.hidden = true;
      return;
    }
    let netText = 'unconnected';
    if (circuit && circuit.netMap) {
      const nid = circuit.netMap[pin.canonKey];
      if (nid !== undefined) {
        const imp = circuit.nodeImpedance ? circuit.nodeImpedance[nid] : 1e12;
        const v = circuit.nodeVoltage ? (circuit.nodeVoltage[nid] || 0) : 0;
        netText = 'net #' + nid + ' · ' + (imp >= 1e7 ? 'FLOATING' : (v.toFixed(2) + ' V'));
      }
    }
    tip.textContent = pin.label + ' (' + netText + ')';
    const css = worldToCss(canvas, pin.x, pin.y);
    const wrapRect = canvas.getBoundingClientRect();
    tip.hidden = false;
    tip.style.left = clamp(css.x + 12, 8, Math.max(8, wrapRect.width - 190)) + 'px';
    tip.style.top = clamp(css.y - 32, 8, Math.max(8, wrapRect.height - 32)) + 'px';
  }

  /* ---------- Canvas Events (Wire, Drag, Pan, Zoom, Drop, Tooltip) ---------- */
  function bindCanvas() {
    const c = document.getElementById('ardCanvas');
    const wrap = document.getElementById('ardCanvasWrap');
    if (!c || c._ardBound) return;
    c._ardBound = true;

    c.addEventListener('dragover', function (e) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });

    c.addEventListener('drop', function (e) {
      e.preventDefault();
      const type = (e.dataTransfer && (e.dataTransfer.getData('text/arduino-part') || e.dataTransfer.getData('text/plain'))) || (paletteDrag && paletteDrag.type);
      removeDragGhost();
      paletteDrag = null;
      if (!type) return;
      const pos = screenToWorld(c, e.clientX, e.clientY);
      addPart(type, pos.wx, pos.wy);
    });

    const handlePaletteMove = function (e) {
      if (!paletteDrag || paletteDrag.html5Active) return;
      if (paletteDrag.pointerId != null && e.pointerId != null && e.pointerId !== paletteDrag.pointerId) return;
      const dist = Math.hypot((Number(e.clientX) || 0) - paletteDrag.startX, (Number(e.clientY) || 0) - paletteDrag.startY);
      if (dist > 6) {
        paletteDrag.moved = true;
        showDragGhost(paletteDrag.name, Number(e.clientX) || 0, Number(e.clientY) || 0);
      }
    };

    const handlePaletteUp = function (e) {
      if (!paletteDrag) return;
      if (paletteDrag.pointerId != null && e.pointerId != null && e.pointerId !== paletteDrag.pointerId) return;
      if (paletteDrag.html5Active) return;
      if (paletteDrag.moved) {
        suppressClickPartType = paletteDrag.type;
        if (suppressClickTimer) clearTimeout(suppressClickTimer);
        suppressClickTimer = setTimeout(function () {
          suppressClickPartType = null;
          suppressClickTimer = null;
        }, 120);
        if (!paletteDrag.placed) {
          const rect = c.getBoundingClientRect();
          const cx = Number(e.clientX);
          const cy = Number(e.clientY);
          if (rect.width > 0 && rect.height > 0 && cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom) {
            paletteDrag.placed = true;
            const pos = screenToWorld(c, cx, cy);
            addPart(paletteDrag.type, pos.wx, pos.wy);
          }
        }
      }
      removeDragGhost();
      paletteDrag = null;
    };

    const cancelPaletteDrag = function (e) {
      if (!paletteDrag) return;
      if (e && e.type !== 'blur' && paletteDrag.pointerId != null && e.pointerId != null && e.pointerId !== paletteDrag.pointerId) return;
      removeDragGhost();
      paletteDrag = null;
    };

    window.addEventListener('pointermove', handlePaletteMove);
    window.addEventListener('mousemove', handlePaletteMove);
    window.addEventListener('pointerup', handlePaletteUp);
    window.addEventListener('mouseup', handlePaletteUp);
    window.addEventListener('pointercancel', cancelPaletteDrag);
    window.addEventListener('blur', cancelPaletteDrag);

    c.addEventListener('contextmenu', function (e) {
      if (ui.wireStart) {
        e.preventDefault();
        ui.wireStart = null;
        redraw();
      }
    });

    c.addEventListener('pointerdown', function (e) {
      const pos = screenToWorld(c, e.clientX, e.clientY);
      ui.pointerWorld = { x: pos.wx, y: pos.wy };

      if (ui.tool === 'wire') {
        const pin = findPinAt(pos.wx, pos.wy, 12);
        if (!pin) {
          if (ui.wireStart) {
            ui.wireStart = null;
            redraw();
          }
          return;
        }
        if (!ui.wireStart) {
          ui.wireStart = pin;
          redraw();
          return;
        }
        if (ui.wireStart.partId === pin.partId && ui.wireStart.pinId === pin.pinId) {
          ui.wireStart = null;
          redraw();
          return;
        }
        ui.wires.push({
          id: 'w' + (ui.nextWireSeq++),
          from: { partId: ui.wireStart.partId, pinId: ui.wireStart.pinId },
          to: { partId: pin.partId, pinId: pin.pinId },
          color: ui.wireColor
        });
        ui.wireStart = null;
        rebuildCircuit(true);
        redraw();
        return;
      }

      if (ui.tool === 'delete') {
        const part = findPartAt(pos.wx, pos.wy);
        if (part) {
          ui.selectedPartId = part.id;
          deleteSelected();
          return;
        }
        const wire = findWireAt(pos.wx, pos.wy);
        if (wire) {
          ui.selectedWireId = wire.id;
          deleteSelected();
        }
        return;
      }

      // Select tool
      const part = findPartAt(pos.wx, pos.wy);
      if (part) {
        selectPart(part.id);
        const distCenter = Math.hypot(pos.wx - part.x, pos.wy - part.y);
        if (part.type === 'pushbutton' && distCenter <= 16) {
          updatePartProp(part.id, 'pressed', true);
          ui.drag = { kind: 'button', partId: part.id };
          return;
        }
        if (part.type === 'potentiometer' && distCenter <= 15) {
          ui.drag = { kind: 'pot', partId: part.id };
          return;
        }
        ui.drag = {
          kind: 'part',
          partId: part.id,
          startWx: pos.wx,
          startWy: pos.wy,
          origX: part.x,
          origY: part.y,
          moved: false
        };
        return;
      }

      // Check hcsr04 obstacle drag
      const us = ui.parts.find((p) => p.type === 'hcsr04');
      if (us && pos.wy > us.y - 36 && pos.wy < us.y + 36 && pos.wx > us.x + 48 && pos.wx < us.x + 260) {
        selectPart(us.id);
        ui.drag = { kind: 'obstacle', partId: us.id };
        const distCm = Math.round(clamp(5 + ((pos.wx - (us.x + 76)) / 155) * 115, 2, 400));
        updatePartProp(us.id, 'distanceCm', distCm);
        return;
      }

      const wire = findWireAt(pos.wx, pos.wy);
      if (wire) {
        selectWire(wire.id);
        return;
      }

      // Empty background -> pan camera + clear selection
      selectPart(null);
      ui.drag = {
        kind: 'pan',
        startSx: pos.sx,
        startSy: pos.sy,
        origPanX: ui.camera.panX,
        origPanY: ui.camera.panY
      };
    });

    c.addEventListener('pointermove', function (e) {
      const pos = screenToWorld(c, e.clientX, e.clientY);
      ui.pointerWorld = { x: pos.wx, y: pos.wy };

      if (ui.drag) {
        if (ui.drag.kind === 'part') {
          const part = ui.parts.find((p) => p.id === ui.drag.partId);
          if (part) {
            const dx = pos.wx - ui.drag.startWx;
            const dy = pos.wy - ui.drag.startWy;
            if (Math.hypot(dx, dy) > 3) ui.drag.moved = true;
            part.x = Math.round(clamp(ui.drag.origX + dx, 30, WORLD_W - 30));
            part.y = Math.round(clamp(ui.drag.origY + dy, 30, WORLD_H - 30));
            if (circuit) {
              const cp = circuit.parts.find((p) => p.id === part.id);
              if (cp) { cp.x = part.x; cp.y = part.y; }
            }
            redraw();
          }
          return;
        }
        if (ui.drag.kind === 'pot') {
          const pot = ui.parts.find((p) => p.id === ui.drag.partId);
          if (pot) {
            const ang = Math.atan2(pos.wy - pot.y, pos.wx - pot.x);
            const norm = clamp((ang + Math.PI * 1.25) / (Math.PI * 1.5), 0, 1);
            updatePartProp(pot.id, 'valuePct', Math.round(norm * 100));
          }
          return;
        }
        if (ui.drag.kind === 'obstacle') {
          const us = ui.parts.find((p) => p.id === ui.drag.partId);
          if (us) {
            const distCm = Math.round(clamp(5 + ((pos.wx - (us.x + 76)) / 155) * 115, 2, 400));
            updatePartProp(us.id, 'distanceCm', distCm);
          }
          return;
        }
        if (ui.drag.kind === 'pan') {
          const vt = getViewTransform(c);
          ui.camera.panX = ui.drag.origPanX + (pos.sx - ui.drag.startSx) / vt.baseScale;
          ui.camera.panY = ui.drag.origPanY + (pos.sy - ui.drag.startSy) / vt.baseScale;
          redraw();
          return;
        }
      }

      const pin = findPinAt(pos.wx, pos.wy, 11);
      const pinChanged = (Boolean(pin) !== Boolean(ui.hoverPin)) ||
        (pin && ui.hoverPin && (pin.partId !== ui.hoverPin.partId || pin.pinId !== ui.hoverPin.pinId));
      ui.hoverPin = pin;
      updatePinTooltip(c, pin);
      if (ui.wireStart || pinChanged) {
        markDirty();
        redraw();
      }
    });

    c.addEventListener('pointerleave', function () {
      const hadHover = Boolean(ui.hoverPin);
      ui.hoverPin = null;
      updatePinTooltip(c, null);
      if (hadHover || ui.wireStart) {
        markDirty();
        redraw();
      }
    });

    window.addEventListener('pointerup', function () {
      if (!ui.drag) return;
      if (ui.drag.kind === 'button') {
        updatePartProp(ui.drag.partId, 'pressed', false);
      } else if (ui.drag.kind === 'part' && !ui.drag.moved) {
        const part = ui.parts.find((p) => p.id === ui.drag.partId);
        if (part && part.type === 'slide_switch') {
          updatePartProp(part.id, 'position', part.props.position === 'A' ? 'B' : 'A');
        } else if (part && part.type === 'pir') {
          updatePartProp(part.id, 'motion', !part.props.motion);
        }
      }
      ui.drag = null;
    });

    c.addEventListener('wheel', function (e) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom(ui.camera.zoom + delta);
    }, { passive: false });

    c.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && ui.wireStart) {
        ui.wireStart = null;
        redraw();
      }
    });

    if (!document._ardDocKeyBound) {
      document._ardDocKeyBound = true;
      document.addEventListener('keydown', function (e) {
        const modal = document.getElementById('ardJsonModal');
        if (e.key === 'Escape') {
          if (modal && !modal.hidden) {
            e.preventDefault();
            closeJsonModal();
            return;
          }
          if (ui.wireStart) {
            ui.wireStart = null;
            markDirty();
            redraw();
          }
          return;
        }

        if (modal && !modal.hidden) {
          if (e.key === 'Tab') {
            const focusables = Array.from(
              modal.querySelectorAll('button, textarea, input, select, a[href], [tabindex]:not([tabindex="-1"])')
            ).filter((el) => {
              if (!el || el.disabled || el.hidden || el.closest('[hidden]')) return false;
              const style = window.getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden') return false;
              return el.offsetParent !== null || style.position === 'fixed';
            });
            if (!focusables.length) {
              e.preventDefault();
              return;
            }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const ae = document.activeElement;
            if (e.shiftKey) {
              if (!modal.contains(ae) || ae === first) {
                e.preventDefault();
                last.focus();
              }
            } else if (!modal.contains(ae) || ae === last) {
              e.preventDefault();
              first.focus();
            }
          }
          return;
        }
        const simSec = document.getElementById('ard-part-sim');
        if (!simSec || !simSec.classList.contains('active')) return;

        const ae = document.activeElement;
        if (ae) {
          const tag = (ae.tagName || '').toUpperCase();
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae.isContentEditable) {
            return;
          }
          if (ae.closest && ae.closest('[contenteditable]')) return;
        }

        if ((e.key === 'Delete' || e.key === 'Backspace') && (ui.selectedPartId || ui.selectedWireId)) {
          e.preventDefault();
          deleteSelected();
        } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (ui.selectedPartId) {
            e.preventDefault();
            rotateSelected();
          }
        }
      });
    }

    if (typeof ResizeObserver === 'function' && wrap) {
      resizeObserver = new ResizeObserver(function () {
        resizeCanvas();
        markDirty();
        redraw();
      });
      resizeObserver.observe(wrap);
    }
    window.addEventListener('resize', function () {
      resizeCanvas();
      markDirty();
      redraw();
    });
    window.addEventListener('ks-theme-change', function () {
      markDirty();
      redraw();
    });
  }

  function resizeCanvas() {
    const c = document.getElementById('ardCanvas');
    if (!c) return;
    const rect = c.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.round(rect.width * dpr);
    const th = Math.round(rect.height * dpr);
    if (c.width !== tw || c.height !== th) {
      c.width = tw;
      c.height = th;
      markDirty();
    }
  }

  /* ---------- Canvas Drawing Helpers ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawTag(ctx, x, y, txt, bg) {
    ctx.save();
    ctx.font = '600 8.5px Geist Mono, monospace';
    const w = ctx.measureText(txt).width + 10;
    ctx.fillStyle = bg;
    roundRect(ctx, x - w * 0.5, y - 9, w, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(txt, x, y + 1.5);
    ctx.restore();
  }

  function drawUnoBoard(ctx) {
    const x = 32, y = 66, w = 298, h = 322;
    ctx.fillStyle = '#007982';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.4;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // USB-B & Barrel Jack
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4;
    ctx.fillRect(x - 14, y + 36, 46, 56);
    ctx.strokeRect(x - 14, y + 36, 46, 56);
    ctx.fillStyle = '#1F1F1F';
    ctx.strokeStyle = '#52525B';
    ctx.fillRect(x - 10, y + 225, 44, 48);
    ctx.strokeRect(x - 10, y + 225, 44, 48);

    // ATmega328P-PU DIP-28
    ctx.fillStyle = '#181818';
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x + 128, y + 194, 134, 44);
    ctx.strokeRect(x + 128, y + 194, 134, 44);
    ctx.fillStyle = '#A1A1AA';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(x + 133 + i * 9.2, y + 188, 4.5, 6);
      ctx.fillRect(x + 133 + i * 9.2, y + 238, 4.5, 6);
    }
    ctx.fillStyle = '#F5F5F5';
    ctx.font = '600 9.5px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ATmega328P-PU', x + 195, y + 220);

    // Crystal & Reset
    ctx.fillStyle = '#E4E4E7';
    roundRect(ctx, x + 82, y + 132, 28, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(x + 56, y + 24, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F5F5F5';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Silkscreen
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px Geist, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ARDUINO', x + 98, y + 122);
    ctx.fillStyle = '#CCFBF1';
    ctx.font = '600 12px Geist Mono, monospace';
    ctx.fillText('UNO R3', x + 188, y + 122);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 8.5px Geist Mono, monospace';
    ctx.fillText('DIGITAL (PWM ~)', x + 120, y + 40);
    ctx.fillText('POWER       ANALOG IN', x + 100, y + 286);

    // On-board LEDs
    const now = performance.now();
    const drawOnboardLED = (lx, ly, lbl, on, col) => {
      ctx.fillStyle = on ? col : 'rgba(24,24,24,0.65)';
      ctx.fillRect(lx, ly, 10, 6);
      ctx.fillStyle = '#F5F5F5';
      ctx.font = '600 7.5px Geist Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, lx + 14, ly + 6);
    };
    drawOnboardLED(x + 248, y + 104, 'ON', st.running, '#34D399');
    drawOnboardLED(x + 248, y + 122, 'L', st.running && (st.digitalOut[13] === 1 || st.pwmOut[13] > 20), '#FBBF24');
    drawOnboardLED(x + 248, y + 140, 'TX', st.running && now < st.txBlinkUntil, '#FB923C');

    // Pin Header Strips
    ctx.fillStyle = '#181818';
    ctx.fillRect(82, 76, 248, 20);
    ctx.fillRect(114, 358, 192, 20);

    ArduinoCatalog.UNO_PINS.forEach((p) => {
      let hi = false;
      if (p.num !== null && st.running) {
        hi = st.digitalOut[p.num] === 1 || st.pwmOut[p.num] > 10;
      } else if (circuit && circuit.netMap && circuit.nodeVoltage) {
        const nid = circuit.netMap[p.canonical];
        if (nid !== undefined && Math.abs(circuit.nodeVoltage[nid] || 0) > 1.8) hi = true;
      }
      ctx.fillStyle = p.id === '5V' ? '#EF4444' : (p.dir === 'gnd' ? '#64748B' : (hi ? '#FBBF24' : '#3F3F46'));
      ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
      ctx.fillStyle = p.pwm ? '#7DD3FC' : '#F5F5F5';
      ctx.font = '600 8px Geist Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x, p.header === 'top' ? p.y - 11 : p.y + 17);
    });
  }

  function drawBreadboard(ctx) {
    if (!ui.breadboardEnabled) return;
    ctx.fillStyle = '#F4F4F5';
    ctx.strokeStyle = '#A1A1AA';
    ctx.lineWidth = 1.5;
    roundRect(ctx, BB_X, BB_Y, BB_W, BB_H, 10);
    ctx.fill();
    ctx.stroke();

    // Power rail stripes
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(BB_X + 16, BB_Y + 18); ctx.lineTo(BB_X + BB_W - 16, BB_Y + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(BB_X + 16, BB_Y + BB_H - 32); ctx.lineTo(BB_X + BB_W - 16, BB_Y + BB_H - 32); ctx.stroke();
    ctx.strokeStyle = '#2563EB';
    ctx.beginPath(); ctx.moveTo(BB_X + 16, BB_Y + 32); ctx.lineTo(BB_X + BB_W - 16, BB_Y + 32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(BB_X + 16, BB_Y + BB_H - 18); ctx.lineTo(BB_X + BB_W - 16, BB_Y + BB_H - 18); ctx.stroke();

    // Center DIP channel
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(BB_X + 14, BB_Y + BB_H * 0.5 - 7, BB_W - 28, 14);

    // Highlight hovered strip or rail
    const hoverGrp = ui.hoverPin && ui.hoverPin.groupKey ? ui.hoverPin.groupKey : null;
    if (hoverGrp) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      if (hoverGrp === 'bb:rail_top_pos') ctx.fillRect(BB_X + 14, BB_Y + 12, BB_W - 28, 12);
      else if (hoverGrp === 'bb:rail_top_neg') ctx.fillRect(BB_X + 14, BB_Y + 26, BB_W - 28, 12);
      else if (hoverGrp === 'bb:rail_bot_pos') ctx.fillRect(BB_X + 14, BB_Y + BB_H - 38, BB_W - 28, 12);
      else if (hoverGrp === 'bb:rail_bot_neg') ctx.fillRect(BB_X + 14, BB_Y + BB_H - 24, BB_W - 28, 12);
      else {
        const m = /^bb:strip_(top|bot)_(\d+)$/.exec(hoverGrp);
        if (m) {
          const col = parseInt(m[2], 10);
          const hx = BB_START_X + (col - 1) * BB_COL_STEP;
          const hy = m[1] === 'top' ? BB_Y + 46 : BB_Y + 178;
          ctx.fillRect(hx - 5, hy, 10, 88);
        }
      }
    }

    // 30 columns of holes
    ctx.fillStyle = '#52525B';
    for (let col = 1; col <= BB_COLS; col++) {
      const hx = BB_START_X + (col - 1) * BB_COL_STEP;
      ctx.fillRect(hx - 1.5, BB_Y + 16.5, 3, 3);
      ctx.fillRect(hx - 1.5, BB_Y + 30.5, 3, 3);
      ctx.fillRect(hx - 1.5, BB_Y + BB_H - 33.5, 3, 3);
      ctx.fillRect(hx - 1.5, BB_Y + BB_H - 19.5, 3, 3);
      for (let r = 0; r < 5; r++) {
        ctx.fillRect(hx - 1.5, BB_Y + 52.5 + r * 18, 3, 3);
        ctx.fillRect(hx - 1.5, BB_Y + 184.5 + r * 18, 3, 3);
      }
    }

    ctx.fillStyle = '#52525B';
    ctx.font = '600 8px Geist Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('400 POINT BREADBOARD STAGE', BB_X + BB_W - 14, BB_Y + BB_H - 4);
  }

  function drawCurvedWire(ctx, p0, p1, col, isActive, isSelected) {
    ctx.save();
    const mx = (p0.x + p1.x) * 0.5;
    const cy = Math.min(p0.y, p1.y) - 34;

    if (isSelected) {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(mx, cy, p1.x, p1.y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y + 1.5);
    ctx.quadraticCurveTo(mx, cy + 1.5, p1.x, p1.y + 1.5);
    ctx.stroke();

    ctx.strokeStyle = col || '#38BDF8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(mx, cy, p1.x, p1.y);
    ctx.stroke();

    if (isActive && st.running && !st.paused) {
      for (let k = 0; k < 2; k++) {
        const u = ((ui.animPhase * 0.38 + k * 0.5) % 1);
        const inv = 1 - u;
        const bx = inv * inv * p0.x + 2 * inv * u * mx + u * u * p1.x;
        const by = inv * inv * p0.y + 2 * inv * u * cy + u * u * p1.y;
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#F5F5F5';
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 2.8, 0, Math.PI * 2);
    ctx.arc(p1.x, p1.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function getResistorBandColor(digit) {
    const map = ['#181818', '#92400E', '#EF4444', '#F97316', '#EAB308', '#16A34A', '#2563EB', '#9333EA', '#71717A', '#F5F5F5'];
    return map[((digit % 10) + 10) % 10];
  }

  function formatResistance(ohm) {
    const r = Number(ohm) || 220;
    if (r >= 1000000) return (r / 1000000).toFixed(1) + 'M';
    if (r >= 1000) return (r / 1000).toFixed(r % 1000 === 0 ? 0 : 1) + 'k';
    return Math.round(r) + 'R';
  }

  function drawComponent(ctx, part, dtSec) {
    const def = ArduinoCatalog.getComponent(part.type);
    const type = def ? def.type : part.type;
    const props = part.props || {};
    const ps = (circuit && circuit.partStates && circuit.partStates[part.id]) || {};
    const x = part.x;
    const y = part.y;
    const rot = ((Math.round((Number(part.rotation) || 0) / 90) * 90) % 360 + 360) % 360;
    const isSel = ui.selectedPartId === part.id;

    ctx.save();

    if (isSel) {
      const b = getPartBounds(part);
      const bw = b ? b.width : 48;
      const bh = b ? b.height : 48;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      roundRect(ctx, x - bw * 0.5 - 6, y - bh * 0.5 - 6, bw + 12, bh + 12, 8);
      ctx.stroke();
    }

    // Draw rotated component body
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);

    if (type === 'resistor') {
      const rVal = Math.max(1, Number(props.resistanceOhm) || 220);
      const exp = Math.max(0, Math.floor(Math.log10(rVal)) - 1);
      const sig = Math.round(rVal / Math.pow(10, exp));
      const d1 = Math.floor(sig / 10);
      const d2 = sig % 10;
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-18, 0); ctx.moveTo(18, 0); ctx.lineTo(32, 0); ctx.stroke();
      ctx.fillStyle = '#D6B88C'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.4;
      roundRect(ctx, -18, -9, 36, 18, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = getResistorBandColor(d1); ctx.fillRect(-12, -8, 4, 16);
      ctx.fillStyle = getResistorBandColor(d2); ctx.fillRect(-4, -8, 4, 16);
      ctx.fillStyle = getResistorBandColor(exp); ctx.fillRect(4, -8, 4, 16);
      ctx.fillStyle = '#FBBF24'; ctx.fillRect(11, -8, 3, 16);
    } else if (type === 'led') {
      const colMap = { red: '#EF4444', amber: '#F59E0B', yellow: '#FBBF24', green: '#10B981', blue: '#38BDF8', white: '#F8FAFC' };
      const unlitMap = { red: '#7F1D1D', amber: '#78350F', yellow: '#854D0E', green: '#065F46', blue: '#1E40AF', white: '#CBD5E1' };
      const col = colMap[props.color] || '#EF4444';
      const unlitCol = unlitMap[props.color] || '#7F1D1D';
      const br = clamp(ps.brightness || 0, 0, 1);
      if (br > 0.04) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.22 * br;
        ctx.beginPath(); ctx.arc(0, -4, 30, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(-8, 24); ctx.moveTo(8, 12); ctx.lineTo(8, 24); ctx.stroke();
      ctx.fillStyle = br > 0.05 ? col : unlitCol;
      ctx.strokeStyle = ps.overcurrent ? '#FB7185' : '#181818';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -4, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (type === 'rgb_led') {
      const r = Math.round((ps.rBrightness || 0) * 255);
      const g = Math.round((ps.gBrightness || 0) * 255);
      const b = Math.round((ps.bBrightness || 0) * 255);
      const lit = r + g + b > 15;
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
      [-18, -6, 6, 18].forEach((px) => {
        ctx.beginPath(); ctx.moveTo(px, 12); ctx.lineTo(px, 26); ctx.stroke();
      });
      ctx.fillStyle = lit ? ('rgb(' + r + ',' + g + ',' + b + ')') : '#CBD5E1';
      ctx.strokeStyle = ps.overcurrent ? '#FB7185' : '#181818';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -4, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (type === 'capacitor') {
      const pol = props.polarized !== false;
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(-8, 24); ctx.moveTo(8, 12); ctx.lineTo(8, 24); ctx.stroke();
      ctx.fillStyle = pol ? '#1D4ED8' : '#D97706';
      ctx.strokeStyle = (ps.overVoltage || ps.reversePolarity) ? '#FB7185' : '#181818';
      ctx.lineWidth = 1.8;
      roundRect(ctx, -16, -20, 32, 34, pol ? 5 : 14); ctx.fill(); ctx.stroke();
      if (pol) {
        ctx.fillStyle = '#E4E4E7'; ctx.fillRect(6, -19, 8, 32);
      }
      const frac = clamp(Math.abs(ps.vCap || 0) / Math.max(1, Number(props.maxVoltageV) || 25), 0, 1);
      ctx.fillStyle = '#181818'; ctx.fillRect(-12, -12, 14, 20);
      ctx.fillStyle = '#34D399'; ctx.fillRect(-12, 8 - 20 * frac, 14, 20 * frac);
    } else if (type === 'pushbutton') {
      const down = Boolean(ps.pressed);
      ctx.fillStyle = '#3F3F46'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.6;
      roundRect(ctx, -20, -20, 40, 40, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = down ? '#EF4444' : '#27272A';
      ctx.beginPath(); ctx.arc(0, 0, down ? 11 : 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#A1A1AA'; ctx.stroke();
    } else if (type === 'slide_switch') {
      const posB = ps.position === 'B' || props.position === 'B';
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#52525B'; ctx.lineWidth = 1.6;
      roundRect(ctx, -22, -12, 44, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F5F5F5';
      roundRect(ctx, posB ? 2 : -18, -8, 16, 16, 4); ctx.fill();
    } else if (type === 'potentiometer') {
      const pct = clamp(ps.valuePct !== undefined ? ps.valuePct : (props.valuePct || 55), 0, 100);
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, -2, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F4F4F5'; ctx.beginPath(); ctx.arc(0, -2, 14, 0, Math.PI * 2); ctx.fill();
      const ang = -Math.PI * 1.25 + (pct / 100) * (Math.PI * 1.5);
      ctx.strokeStyle = '#E11D48'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(Math.cos(ang) * 12, -2 + Math.sin(ang) * 12); ctx.stroke();
    } else if (type === 'buzzer') {
      const active = Boolean(ps.active);
      if (active && st.running) {
        for (let k = 1; k <= 2; k++) {
          const rad = 22 + ((ui.animPhase * 22 + k * 14) % 24);
          ctx.strokeStyle = 'rgba(249,115,22,0.55)';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.fillStyle = '#181818'; ctx.strokeStyle = active ? '#F97316' : '#52525B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#71717A'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'mosfet_n') {
      ctx.fillStyle = '#A1A1AA'; ctx.fillRect(-16, -24, 32, 11);
      ctx.fillStyle = '#181818'; ctx.beginPath(); ctx.arc(0, -18, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = ps.conducting ? '#34D399' : '#52525B'; ctx.lineWidth = 2;
      ctx.fillRect(-20, -13, 40, 28); ctx.strokeRect(-20, -13, 40, 28);
      ctx.fillStyle = '#F5F5F5'; ctx.font = '600 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('IRFZ44N', 0, 4);
      [-12, 0, 12].forEach((lx) => { ctx.fillStyle = '#CBD5E1'; ctx.fillRect(lx - 1.5, 15, 3, 13); });
    } else if (type === 'diode') {
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-16, 0); ctx.moveTo(16, 0); ctx.lineTo(30, 0); ctx.stroke();
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = ps.conducting ? '#34D399' : '#52525B'; ctx.lineWidth = 1.6;
      roundRect(ctx, -16, -9, 32, 18, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E4E4E7'; ctx.fillRect(8, -8, 5, 16);
    } else if (type === 'l298n') {
      ctx.fillStyle = '#DC2626'; ctx.strokeStyle = '#7F1D1D'; ctx.lineWidth = 2;
      roundRect(ctx, -46, -40, 92, 80, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181818'; ctx.fillRect(-24, -30, 48, 28);
      ctx.fillStyle = '#52525B';
      for (let f = -18; f <= 18; f += 9) ctx.fillRect(f, -28, 4, 24);
      ctx.fillStyle = '#2563EB'; ctx.fillRect(-38, 8, 76, 16);
      ctx.fillStyle = '#F5F5F5'; ctx.font = '600 8px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('L298N', 0, 19);
    } else if (type === 'a4988') {
      ctx.fillStyle = '#7C3AED'; ctx.strokeStyle = '#4C1D95'; ctx.lineWidth = 2;
      roundRect(ctx, -34, -38, 68, 76, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181818'; ctx.fillRect(-16, -20, 32, 26);
      ctx.fillStyle = '#F5F5F5'; ctx.font = '600 8px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('A4988', 0, -4);
      ctx.fillStyle = (st.running && st.digitalOut[3]) ? '#38BDF8' : '#27272A';
      ctx.beginPath(); ctx.arc(16, 18, 4, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'uln2003') {
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#1E3A8A'; ctx.lineWidth = 2;
      roundRect(ctx, -44, -34, 88, 68, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181818'; ctx.fillRect(-32, -16, 40, 32);
      ctx.fillStyle = '#F5F5F5'; ctx.font = '600 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('ULN2003', -12, 3);
      const coils = ps.coils || st.ulnCoils || [0, 0, 0, 0];
      ['A', 'B', 'C', 'D'].forEach((lbl, idx) => {
        const ly = -21 + idx * 14;
        const on = st.running && coils[idx] === 1;
        ctx.fillStyle = on ? '#EF4444' : '#3F3F46';
        ctx.beginPath(); ctx.arc(24, ly, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F5F5F5'; ctx.font = '600 7.5px Geist Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(lbl, 31, ly + 3);
      });
    } else if (type === 'relay5v') {
      const on = Boolean(ps.energized);
      ctx.fillStyle = '#181818'; ctx.strokeStyle = on ? '#38BDF8' : '#3F3F46'; ctx.lineWidth = 2;
      roundRect(ctx, -40, -32, 80, 64, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0284C7'; roundRect(ctx, -32, -24, 42, 48, 4); ctx.fill();
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(4, on ? -12 : 12); ctx.stroke();
    } else if (type === 'esc30a') {
      ctx.fillStyle = '#EAB308'; ctx.strokeStyle = '#713F12'; ctx.lineWidth = 2;
      roundRect(ctx, -40, -26, 80, 52, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181818'; ctx.font = '700 11px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('30A ESC', 0, -2);
      ctx.font = '600 8.5px Geist Mono, monospace';
      ctx.fillText((st.escUs || 1000) + ' us', 0, 14);
    } else if (type === 'hcsr04') {
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.6;
      roundRect(ctx, -48, -22, 96, 44, 6); ctx.fill(); ctx.stroke();
      [-24, 24].forEach((dx) => {
        ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(dx, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3F3F46'; ctx.beginPath(); ctx.arc(dx, 0, 7, 0, Math.PI * 2); ctx.fill();
      });
    } else if (type === 'ldr') {
      const pct = clamp(ps.lightPct !== undefined ? ps.lightPct : (props.lightPct || 72), 0, 100);
      ctx.fillStyle = '#B45309'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, -2, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(9, -7); ctx.lineTo(-9, -1); ctx.lineTo(9, -1); ctx.lineTo(-9, 5); ctx.lineTo(9, 5); ctx.stroke();
      if (pct > 50) {
        ctx.fillStyle = 'rgba(250,204,21,0.18)';
        ctx.beginPath(); ctx.arc(0, -2, 26, 0, Math.PI * 2); ctx.fill();
      }
    } else if (type === 'tmp36') {
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#52525B'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI, 0); ctx.lineTo(16, 12); ctx.lineTo(-16, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F5F5F5'; ctx.font = '600 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('TMP36', 0, 5);
    } else if (type === 'dht22') {
      ctx.fillStyle = '#F4F4F5'; ctx.strokeStyle = '#52525B'; ctx.lineWidth = 1.8;
      roundRect(ctx, -26, -28, 52, 56, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#A1A1AA';
      for (let gx = -15; gx <= 11; gx += 11) {
        for (let gy = -16; gy <= 8; gy += 11) ctx.fillRect(gx, gy, 6, 6);
      }
    } else if (type === 'pir') {
      const on = Boolean(ps.motion);
      ctx.fillStyle = '#059669'; ctx.strokeStyle = '#064E3B'; ctx.lineWidth = 1.6;
      roundRect(ctx, -32, 4, 64, 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = on ? '#ECFDF5' : '#F4F4F5'; ctx.strokeStyle = on ? '#10B981' : '#A1A1AA'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 4, 24, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (type === 'mq2') {
      const high = Boolean(ps.alarm);
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = high ? '#F97316' : '#52525B'; ctx.lineWidth = 2;
      roundRect(ctx, -28, -24, 56, 48, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = high ? '#EA580C' : '#52525B'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'mpu6050') {
      ctx.fillStyle = '#0284C7'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.8;
      roundRect(ctx, -32, -26, 64, 52, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181818'; ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -12); ctx.moveTo(12, 0); ctx.lineTo(22, 0); ctx.stroke();
    } else if (type === 'dcmotor') {
      const dir = ps.dir || 0;
      const rpm = ps.rpm || 0;
      const prevA = ui.dcAngles[part.id] || 0;
      ui.dcAngles[part.id] = prevA + dir * (rpm / 320) * (dtSec * 10);
      ctx.fillStyle = '#D97706'; ctx.strokeStyle = '#78350F'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(ui.dcAngles[part.id]);
      ctx.fillStyle = '#FEF3C7'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#181818'; ctx.fillRect(-3, -18, 6, 36); ctx.fillRect(-18, -3, 36, 6);
      ctx.restore();
    } else if (type === 'fan12v') {
      const sp = clamp((ps.speedPct || 0) / 100, 0, 1.5);
      const prevA = ui.fanAngles[part.id] || 0;
      ui.fanAngles[part.id] = prevA + sp * (dtSec * 14);
      ctx.fillStyle = '#181818'; ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 2;
      roundRect(ctx, -32, -32, 64, 64, 10); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(ui.fanAngles[part.id]);
      for (let b = 0; b < 5; b++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.fillStyle = sp > 0.05 ? '#38BDF8' : '#71717A';
        ctx.beginPath(); ctx.ellipse(12, 0, 11, 4.5, 0.25, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#E4E4E7'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'servo') {
      // Find which UNO pin connects to servo sig
      let angDeg = numOr(props.initialAngle, 90);
      if (circuit && circuit.netMap) {
        const sigNid = circuit.netMap[part.id + ':sig'];
        if (sigNid !== undefined) {
          for (let pNum = 0; pNum <= 13; pNum++) {
            if (circuit.netMap['uno:D' + pNum] === sigNid && st.servoAngles[pNum] !== undefined) {
              angDeg = st.servoAngles[pNum];
              break;
            }
          }
        }
      }
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.8;
      roundRect(ctx, -34, -22, 68, 44, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F4F4F5'; ctx.beginPath(); ctx.arc(10, 0, 9, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(10, 0); ctx.rotate(((angDeg - 90) * Math.PI) / 180);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.4;
      roundRect(ctx, -5, -38, 10, 44, 4); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (type === 'stepper_nema') {
      const stepDeg = Number(props.stepAngleDeg) || 1.8;
      const deg = ((st.stepperSteps * stepDeg) % 360 + 360) % 360;
      ctx.fillStyle = '#3F3F46'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 2;
      roundRect(ctx, -34, -34, 68, 68, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#71717A'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.rotate((deg * Math.PI) / 180);
      ctx.fillStyle = '#F5F5F5'; ctx.fillRect(-4, -20, 8, 24);
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -15, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'stepper_28byj') {
      ctx.fillStyle = '#A1A1AA'; ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2563EB'; ctx.fillRect(-15, -34, 30, 11);
      ctx.save(); ctx.rotate(((st.ulnAngle || 0) * Math.PI) / 180);
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-3, -22, 6, 24);
      ctx.restore();
    } else if (type === 'bldc_prop') {
      const frac = st.running ? clamp(((st.escUs || 1000) - 1000) / 1000, 0, 1) : 0;
      const prevA = ui.bldcAngles[part.id] || 0;
      ui.bldcAngles[part.id] = prevA + frac * (dtSec * 24);
      ctx.fillStyle = '#181818'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(ui.bldcAngles[part.id]);
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(-21, 0, 20, 5.5, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(21, 0, 20, 5.5, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F5F5F5'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'lamp230v') {
      const on = Boolean(ps.on);
      if (on) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath(); ctx.arc(0, -6, 36, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = on ? '#FDE047' : '#CBD5E1'; ctx.strokeStyle = '#52525B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -6, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#71717A'; roundRect(ctx, -10, 13, 20, 14, 3); ctx.fill();
    } else if (type === 'lcd1602') {
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#181818'; ctx.lineWidth = 2;
      roundRect(ctx, -110, -36, 220, 72, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = (st.running && props.backlight !== false) ? '#84CC16' : '#365314';
      ctx.fillRect(-98, -24, 196, 48);
      ctx.fillStyle = '#181818'; ctx.font = '600 12px Geist Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText((st.lcdLines[0] || '').slice(0, 16), -90, -5);
      ctx.fillText((st.lcdLines[1] || '').slice(0, 16), -90, 14);
    } else if (type === 'oled128x64') {
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
      roundRect(ctx, -88, -52, 176, 104, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000000';
      ctx.fillRect(-78, -40, 156, 80);
      if (st.running) {
        ctx.fillStyle = '#FDE047'; ctx.font = '600 9.5px Geist Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(st.oled.title || 'SSD1306 OLED', 0, -26);
        if (st.oled.horizon) {
          const { pitch, roll } = st.oled.horizon;
          ctx.save();
          ctx.beginPath(); ctx.rect(-76, -18, 152, 42); ctx.clip();
          ctx.translate(0, 3 + pitch * 0.4);
          ctx.rotate((-roll * Math.PI) / 180);
          ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(-110, -50, 220, 50);
          ctx.fillStyle = 'rgba(245,158,11,0.22)'; ctx.fillRect(-110, 0, 220, 50);
          ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#38BDF8'; ctx.font = '600 9.5px Geist Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(st.oled.lines[2] || '', 0, 34);
        } else {
          ctx.fillStyle = '#38BDF8'; ctx.font = '600 9.5px Geist Mono, monospace'; ctx.textAlign = 'left';
          ctx.fillText(st.oled.lines[0] || '', -72, -4);
          ctx.fillText(st.oled.lines[1] || '', -72, 13);
          ctx.fillStyle = '#34D399';
          ctx.fillText(st.oled.lines[2] || '', -72, 30);
        }
      }
    } else if (type === 'dc_supply') {
      ctx.fillStyle = '#1F1F1F'; ctx.strokeStyle = ps.mode === 'CC' ? '#FB7185' : '#34D399'; ctx.lineWidth = 2;
      roundRect(ctx, -60, -38, 120, 76, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000000'; ctx.fillRect(-50, -28, 100, 40);
      ctx.fillStyle = '#34D399'; ctx.font = '600 10px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText((ps.voltageV !== undefined ? ps.voltageV : (props.voltage || 12)).toFixed(1) + 'V ' + (ps.mode || 'CV'), 0, -10);
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(((ps.currentMa || 0) / 1000).toFixed(2) + 'A', 0, 6);
      ctx.fillStyle = '#A1A1AA'; ctx.font = '600 8px Geist Mono, monospace';
      ctx.fillText('DC SUPPLY', 0, 26);
    } else if (type === 'sig_gen') {
      ctx.fillStyle = '#1F1F1F'; ctx.strokeStyle = ps.enabled !== false ? '#38BDF8' : '#52525B'; ctx.lineWidth = 2;
      roundRect(ctx, -64, -38, 128, 76, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000000'; ctx.fillRect(-54, -28, 108, 40);
      ctx.fillStyle = '#38BDF8'; ctx.font = '600 9.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(props.waveform || 'sine').toUpperCase() + ' ' + formatFreq(props.freqHz || 100), 0, -10);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText((props.vpp || 5) + 'Vpp', 0, 6);
      ctx.fillStyle = '#A1A1AA'; ctx.font = '600 8px Geist Mono, monospace';
      ctx.fillText('SIG GEN', 0, 26);
    } else if (type === 'oscilloscope') {
      ctx.fillStyle = '#1F1F1F'; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2;
      roundRect(ctx, -70, -42, 140, 84, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000000'; ctx.fillRect(-58, -32, 116, 52);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const px = -54 + (i / 24) * 108;
        const py = -6 + Math.sin(i * 0.6 + ui.animPhase) * 12;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#A1A1AA'; ctx.font = '600 8px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('OSCILLOSCOPE', 0, 32);
    }

    ctx.restore();

    // HC-SR04 interactive obstacle block (unrotated right of sensor)
    if (type === 'hcsr04') {
      const dist = clamp(ps.distanceCm !== undefined ? ps.distanceCm : (props.distanceCm || 34), 2, 400);
      const obsX = x + 76 + ((clamp(dist, 5, 120) - 5) / 115) * 155;
      ctx.fillStyle = dist < 25 ? '#E11D48' : '#0EA5E9';
      ctx.strokeStyle = '#181818'; ctx.lineWidth = 1.5;
      roundRect(ctx, obsX, y - 24, 18, 48, 4); ctx.fill(); ctx.stroke();
      drawTag(ctx, (x + 48 + obsX) * 0.5, y - 30, Math.round(dist) + ' cm', dist < 25 ? '#E11D48' : '#0284C7');
    }

    // Draw pin solder terminals
    if (def && Array.isArray(def.pins)) {
      def.pins.forEach((pin) => {
        const pos = ArduinoCatalog.getPinWorldPos(part, pin.id);
        const hovered = ui.hoverPin && ui.hoverPin.partId === part.id && ui.hoverPin.pinId === pin.id;
        ctx.fillStyle = hovered ? '#FBBF24' : '#E4E4E7';
        ctx.strokeStyle = '#181818';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, hovered ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // Component Status Badges & Value Tags (using rotated height)
    const rotH = def ? (Math.abs(rot) % 180 === 90 ? def.width : def.height) : 48;
    const topY = y - rotH * 0.5 - 10;
    if (type === 'resistor') {
      drawTag(ctx, x, topY, formatResistance(props.resistanceOhm) + ' ' + (ps.currentMa || 0).toFixed(1) + 'mA', '#3F3F46');
    } else if (type === 'led') {
      if (ps.overcurrent) drawTag(ctx, x, topY - 16, '>40mA OVERCURRENT', '#E11D48');
      drawTag(ctx, x, topY, (ps.iMa || 0).toFixed(1) + 'mA', ps.overcurrent ? '#E11D48' : ((ps.iMa || 0) > 1 ? '#059669' : '#3F3F46'));
    } else if (type === 'rgb_led') {
      if (ps.overcurrent) drawTag(ctx, x, topY, '>40mA OVERCURRENT', '#E11D48');
    } else if (type === 'capacitor') {
      const capLbl = (props.capacitanceUf || 100) + 'uF · ' + (ps.vCap || 0).toFixed(2) + 'V';
      drawTag(ctx, x, topY, capLbl, (ps.overVoltage || ps.reversePolarity) ? '#E11D48' : '#1D4ED8');
    } else if (type === 'mosfet_n') {
      if (ps.flybackWarning) drawTag(ctx, x, topY - 16, 'NO FLYBACK DIODE', '#E11D48');
      else if (ps.flybackProtected) drawTag(ctx, x, topY - 16, 'FLYBACK OK', '#059669');
      drawTag(ctx, x, topY, ps.conducting ? ('ON ' + Math.round((ps.dutyAvg || 0) * 100) + '%') : 'GATE OFF', ps.conducting ? '#059669' : '#3F3F46');
    } else if (type === 'potentiometer') {
      drawTag(ctx, x, topY, Math.round(ps.valuePct !== undefined ? ps.valuePct : numOr(props.valuePct, 55)) + '% (' + (ps.wiperVoltageV || 0).toFixed(2) + 'V)', '#0D9488');
    } else if (type === 'pushbutton') {
      drawTag(ctx, x, topY, ps.pressed ? 'PRESSED' : 'BUTTON', ps.pressed ? '#E11D48' : '#3F3F46');
    } else if (type === 'pir') {
      drawTag(ctx, x, topY, ps.motion ? 'MOTION HIGH' : 'PIR QUIET', ps.motion ? '#059669' : '#3F3F46');
    } else if (type === 'tmp36') {
      drawTag(ctx, x, topY, (ps.tempC !== undefined ? ps.tempC : 29).toFixed(1) + ' C', '#0284C7');
    } else if (type === 'mq2') {
      drawTag(ctx, x, topY, Math.round(ps.gasPpm !== undefined ? ps.gasPpm : 160) + ' ppm', ps.alarm ? '#EA580C' : '#3F3F46');
    } else if (type === 'relay5v') {
      drawTag(ctx, x, topY, ps.energized ? 'RELAY CLOSED' : 'RELAY OPEN', ps.energized ? '#059669' : '#3F3F46');
    } else if (type === 'fan12v') {
      drawTag(ctx, x, topY, Math.round(ps.speedPct || 0) + '% FAN', (ps.speedPct || 0) > 5 ? '#0284C7' : '#3F3F46');
    } else if (type === 'dcmotor') {
      drawTag(ctx, x, topY, (ps.dir > 0 ? 'CW ' : (ps.dir < 0 ? 'CCW ' : '')) + (ps.rpm || 0) + ' RPM', ps.dir ? '#059669' : '#3F3F46');
    }

    // Bottom ID caption
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 8px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(part.id, x, y + rotH * 0.5 + 12);

    ctx.restore();
  }

  function redraw(dtSec) {
    const c = document.getElementById('ardCanvas');
    if (!c) return;
    const sec = document.getElementById('ard-part-sim');
    if (sec && !sec.classList.contains('active')) return;
    if (c.width < 10 || c.height < 10) return;

    ui.needsRedraw = false;
    const ctx = c.getContext('2d');
    const vt = getViewTransform(c);

    ctx.save();
    ctx.fillStyle = isDarkTheme() ? '#000000' : '#181818';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle grid
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    const gridStep = Math.max(18, 22 * vt.baseScale);
    for (let gx = gridStep; gx < c.width; gx += gridStep) {
      for (let gy = gridStep; gy < c.height; gy += gridStep) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // Apply camera transform
    ctx.save();
    ctx.translate(vt.offX, vt.offY);
    ctx.scale(vt.baseScale, vt.baseScale);
    ctx.translate(ui.camera.panX, ui.camera.panY);
    ctx.scale(ui.camera.zoom, ui.camera.zoom);

    drawUnoBoard(ctx);
    drawBreadboard(ctx);

    // Wires
    ui.wires.forEach((w) => {
      const p0 = getEndpointWorldPos(w.from);
      const p1 = getEndpointWorldPos(w.to);
      if (!p0 || !p1) return;
      const canon = ArduinoCircuit.normalizeTerminalKey(w.from.partId, w.from.pinId, ui.breadboardEnabled);
      const nid = circuit && circuit.netMap ? circuit.netMap[canon] : undefined;
      const vNet = (nid !== undefined && circuit.nodeVoltage) ? Math.abs(circuit.nodeVoltage[nid] || 0) : 0;
      const active = vNet > 0.4;
      drawCurvedWire(ctx, p0, p1, w.color, active, ui.selectedWireId === w.id);
    });

    // Placed parts
    ui.parts.forEach((p) => drawComponent(ctx, p, dtSec || 0));

    // Wire rubber-band preview
    if (ui.wireStart) {
      const target = ui.hoverPin || ui.pointerWorld;
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ui.wireStart.x, ui.wireStart.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ui.wireStart.x, ui.wireStart.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hovered pin ring
    if (ui.hoverPin) {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ui.hoverPin.x, ui.hoverPin.y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // HUD status bar inside canvas top-left
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 ' + Math.round(10 * dpr) + 'px Geist Mono, monospace';
    ctx.textAlign = 'left';
    const modeTxt = ui.mode === 'blank' ? 'FREEFORM WORKBENCH' : ('LAB ' + String(ui.activeExperimentId || '').toUpperCase());
    ctx.fillText(modeTxt + ' · TOOL: ' + ui.tool.toUpperCase() + ' · ' + (st.running ? (st.paused ? 'PAUSED' : 'POWER ON') : 'STANDBY'), 12 * dpr, 18 * dpr);

    ctx.restore();

    drawOscilloscope();
    if (ui.rightTab === 'plotter') drawPlotter();
  }

  /* ---------- JSON Export and Import Modal Helpers ---------- */
  function exportCircuitJson() {
    const ed = document.getElementById('ardCodeEditor');
    const payload = {
      version: 1,
      mode: ui.mode,
      activeExperimentId: ui.activeExperimentId,
      breadboardEnabled: ui.breadboardEnabled,
      parts: ui.parts.map((p) => ({
        id: p.id,
        type: p.type,
        label: p.label,
        x: p.x,
        y: p.y,
        rotation: p.rotation || 0,
        props: Object.assign({}, p.props || {})
      })),
      wires: ui.wires.map((w) => ({
        id: w.id,
        from: Object.assign({}, w.from),
        to: Object.assign({}, w.to),
        color: w.color
      })),
      instruments: ui.instruments,
      code: ed ? ed.value : BLANK_SKETCH
    };
    return JSON.stringify(payload, null, 2);
  }

  function importCircuitJson(jsonOrObj) {
    try {
      const obj = typeof jsonOrObj === 'string' ? JSON.parse(jsonOrObj) : jsonOrObj;
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.parts) || !Array.isArray(obj.wires)) {
        return { ok: false, error: 'Invalid circuit JSON: missing parts or wires array.' };
      }

      const nextParts = [];
      for (let i = 0; i < obj.parts.length; i++) {
        const raw = obj.parts[i];
        if (!raw || !raw.type) return { ok: false, error: 'Part at index ' + i + ' is missing a type.' };
        const def = ArduinoCatalog.getComponent(raw.type);
        if (!def) return { ok: false, error: 'Unknown component type: ' + raw.type };
        nextParts.push({
          id: String(raw.id || (def.type + (i + 1))),
          type: def.type,
          label: raw.label || def.name,
          x: numOr(raw.x, 480),
          y: numOr(raw.y, 200),
          rotation: numOr(raw.rotation, 0),
          props: Object.assign({}, def.defaultProps || {}, raw.props || {})
        });
      }

      const nextWires = [];
      for (let i = 0; i < obj.wires.length; i++) {
        const w = obj.wires[i];
        if (
          !w || typeof w !== 'object' ||
          !w.from || typeof w.from !== 'object' ||
          typeof w.from.partId !== 'string' || !w.from.partId ||
          typeof w.from.pinId !== 'string' || !w.from.pinId ||
          !w.to || typeof w.to !== 'object' ||
          typeof w.to.partId !== 'string' || !w.to.partId ||
          typeof w.to.pinId !== 'string' || !w.to.pinId
        ) {
          return { ok: false, error: 'Invalid wire at index ' + i + ': missing from/to partId or pinId.' };
        }
        nextWires.push({
          id: String(w.id || ('w' + (i + 1))),
          from: { partId: String(w.from.partId), pinId: String(w.from.pinId) },
          to: { partId: String(w.to.partId), pinId: String(w.to.pinId) },
          color: (typeof w.color === 'string' && w.color) ? w.color : '#38BDF8'
        });
      }

      runner.stop();
      runner.resetBoard();
      ui.mode = 'blank';
      ui.activeExperimentId = null;
      ui.parts = nextParts;
      ui.wires = nextWires;
      ui.nextPartSeq = nextParts.length + 1;
      ui.nextWireSeq = nextWires.length + 1;
      ui.selectedPartId = null;
      ui.selectedWireId = null;
      ui.breadboardEnabled = obj.breadboardEnabled !== false;
      ui.lastTriggeredScopeFrame = null;
      if (obj.instruments) {
        if (obj.instruments.dcSupply) Object.assign(ui.instruments.dcSupply, obj.instruments.dcSupply);
        if (obj.instruments.sigGen) Object.assign(ui.instruments.sigGen, obj.instruments.sigGen);
        if (obj.instruments.scope) Object.assign(ui.instruments.scope, obj.instruments.scope);
      }

      const ed = document.getElementById('ardCodeEditor');
      if (ed && typeof obj.code === 'string') ed.value = obj.code;

      const bbBtn = document.getElementById('btnArdBreadboard');
      if (bbBtn) {
        bbBtn.classList.toggle('active', ui.breadboardEnabled);
        bbBtn.setAttribute('aria-pressed', ui.breadboardEnabled ? 'true' : 'false');
      }

      rebuildCircuit(false);
      renderProjectList();
      renderEnvControls();
      syncStatusUI();
      redraw();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: 'Invalid JSON syntax: ' + (err && err.message ? err.message : String(err)) };
    }
  }

  let jsonModalOpener = null;

  function openExportModal() {
    const modal = document.getElementById('ardJsonModal');
    const txt = document.getElementById('ardJsonText');
    const errEl = document.getElementById('ardJsonError');
    const okEl = document.getElementById('ardJsonStatus');
    jsonModalOpener = document.activeElement;
    if (errEl) errEl.hidden = true;
    if (okEl) okEl.hidden = true;
    if (txt) txt.value = exportCircuitJson();
    if (modal) modal.hidden = false;
    if (txt && typeof txt.focus === 'function') txt.focus();
  }

  function openImportModal() {
    const modal = document.getElementById('ardJsonModal');
    const txt = document.getElementById('ardJsonText');
    const errEl = document.getElementById('ardJsonError');
    const okEl = document.getElementById('ardJsonStatus');
    jsonModalOpener = document.activeElement;
    if (errEl) errEl.hidden = true;
    if (okEl) okEl.hidden = true;
    if (txt) txt.value = exportCircuitJson();
    if (modal) modal.hidden = false;
    if (txt && typeof txt.focus === 'function') txt.focus();
  }

  function closeJsonModal() {
    const modal = document.getElementById('ardJsonModal');
    if (modal) modal.hidden = true;
    if (jsonModalOpener && typeof jsonModalOpener.focus === 'function' && document.contains(jsonModalOpener)) {
      jsonModalOpener.focus();
    }
    jsonModalOpener = null;
  }

  function copyJsonModal() {
    const txt = document.getElementById('ardJsonText');
    const okEl = document.getElementById('ardJsonStatus');
    if (!txt) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt.value).catch(function () {});
    }
    if (okEl) {
      okEl.hidden = false;
      okEl.textContent = 'Circuit JSON copied to clipboard.';
    }
  }

  function downloadJsonModal() {
    const txt = document.getElementById('ardJsonText');
    const content = txt ? txt.value : exportCircuitJson();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (ui.activeExperimentId || 'workbench') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function applyJsonModal() {
    const txt = document.getElementById('ardJsonText');
    const errEl = document.getElementById('ardJsonError');
    const okEl = document.getElementById('ardJsonStatus');
    if (!txt) return;
    const res = importCircuitJson(txt.value);
    if (!res.ok) {
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = res.error;
      }
      if (okEl) okEl.hidden = true;
      return;
    }
    if (errEl) errEl.hidden = true;
    if (okEl) {
      okEl.hidden = false;
      okEl.textContent = 'Circuit JSON loaded successfully.';
    }
    closeJsonModal();
  }

  function handleJsonFile(inputEl) {
    if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
    const reader = new FileReader();
    reader.onload = function () {
      const txt = document.getElementById('ardJsonText');
      if (txt) txt.value = String(reader.result || '');
      applyJsonModal();
    };
    reader.readAsText(inputEl.files[0]);
  }

  /* ---------- Part 1: UNO R3 Anatomy Explorer ---------- */
  const PINOUT_INFO = {
    mcu: {
      title: 'ATmega328P-PU Microcontroller (The Brain)',
      specs: '8 bit AVR · 16 MHz Clock · 32 KB Flash · 2 KB SRAM · 1 KB EEPROM',
      body: 'Executes your compiled C++ sketch (setup and loop) 16 million times per second. It reads voltages from sensors, runs your math and logic, and flips pins between 0V and 5V.'
    },
    digital: {
      title: 'Digital I/O Pins (D0 to D13)',
      specs: 'LOW = 0V · HIGH = 5V · Safe Current = 20 mA (Abs Max 40 mA)',
      body: 'Use pinMode(), digitalWrite(), and digitalRead() for LEDs, relays, stepper drivers, and pushbuttons. Pins D0 and D1 carry USB Serial; Pin D13 mirrors the on board amber L LED.'
    },
    pwm: {
      title: 'PWM (~) Analog Emulation Pins (~3, ~5, ~6, ~9, ~10, ~11)',
      specs: '8 bit Duty Cycle (0 to 255) · 490 Hz / 980 Hz Switching',
      body: 'Rapidly switches 5V ON and OFF using analogWrite(pin, 0..255) to smoothly dim LEDs, modulate L298N and MOSFET motor speeds, and drive 50 Hz Servo and BLDC ESC signals.'
    },
    analog: {
      title: 'Analog Input Pins (A0 to A5 · 10 Bit ADC + I2C)',
      specs: '0 to 5V maps to Integer 0 to 1023 (4.88 mV/step) · A4=SDA · A5=SCL',
      body: 'Reads continuous voltages from potentiometers, LDRs, TMP36, and MQ-2 gas sensors. Pins A4 (SDA) and A5 (SCL) also serve as the hardware I2C bus for MPU6050 IMUs and OLED screens.'
    },
    power: {
      title: 'Power Supply & Ground Rails (3.3V, 5V, GND, Vin)',
      specs: 'USB 5V OR DC Jack 7 to 12V · Always share common GND with external motor supplies',
      body: 'Power logic sensors from 5V or 3.3V, and power DC, Stepper, and BLDC motors from an external bench DC supply through a Driver (L298N, A4988, IRFZ44N MOSFET, ESC) with a shared GND wire.'
    },
    usb: {
      title: 'USB-B Port & Serial Bridge (ATmega16U2)',
      specs: '5V Power + Sketch Upload + 9600 to 115200 Baud Serial Telemetry',
      body: 'Powers the board, flashes your C++ sketch, and streams live sensor readings to the Serial Monitor and Serial Plotter via Serial.println().'
    }
  };

  function selectAnatomy(key) {
    const d = PINOUT_INFO[key];
    if (!d) return;
    document.querySelectorAll('.uno-part-btn').forEach((b) => b.classList.toggle('active', b.dataset.part === key));
    document.querySelectorAll('.uno-hotspot').forEach((h) => h.classList.toggle('active', h.dataset.part === key));
    const card = document.getElementById('unoAnatomyCard');
    if (card) {
      card.innerHTML =
        '<div class="eyebrow" style="margin-bottom:6px;">Selected UNO R3 Block</div>' +
        '<h3 class="uno-anatomy-title">' + escapeHtml(d.title) + '</h3>' +
        '<div class="uno-anatomy-specs">' + escapeHtml(d.specs) + '</div>' +
        '<p class="uno-anatomy-body">' + escapeHtml(d.body) + '</p>';
    }
  }

  /* ---------- Animation & Physics Loop ---------- */
  function startLoop() {
    if (rafId !== null) return;
    lastFrameMs = performance.now();
    lastUiTickMs = lastFrameMs;

    function tick(now) {
      const dtSec = clamp((now - lastFrameMs) / 1000, 0.001, 0.05);
      lastFrameMs = now;
      const isSimRunning = Boolean(st.running && !st.paused);

      if (circuit) {
        if (isSimRunning) {
          ui.animPhase += dtSec * 3.0;
          syncEnvToParts();
          ArduinoCircuit.stepPhysics(circuit, st, st.env, dtSec);
          ui.needsRedraw = true;
        }
        if (st.lastError) {
          syncStatusUI();
        }
      }

      const simSec = document.getElementById('ard-part-sim');
      if (simSec && simSec.classList.contains('active') && (isSimRunning || ui.needsRedraw)) {
        ui.needsRedraw = false;
        redraw(isSimRunning ? dtSec : 0);
        if (now - lastUiTickMs >= 120) {
          lastUiTickMs = now;
          refreshInspector(false);
          updateInstrumentTelemetry();
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  function init() {
    if (isInitialized) return;
    isInitialized = true;

    bindCanvas();
    selectAnatomy('mcu');
    renderPartsLibrary();
    loadProject('blink');
    setLeftTab('experiments');
    setRightTab('serial');
    setInstrumentTab('all');
    setMobilePane('canvas');
    resizeCanvas();
    startLoop();
  }

  return {
    projectCount: ArduinoExperiments.EXPERIMENTS.length,
    init,
    loadProject,
    loadBlankWorkbench,
    run,
    pause,
    resume,
    step,
    reset,
    resetProject: reset,
    startSimulation: run,
    toggleSimulation,
    isRunning: function () { return Boolean(st.running); },

    addPart,
    addExtraPart: function (type) { return addPart(type); },
    deleteSelected,
    rotateSelected,
    setTool,
    setWireColor,
    toggleBreadboard,
    selectPart,
    selectWire,
    updatePartProp,
    setZoom,
    getZoom,
    fitView,

    exportCircuitJson,
    importCircuitJson,
    openExportModal,
    openImportModal,
    closeJsonModal,
    copyJsonModal,
    downloadJsonModal,
    applyJsonModal,
    handleJsonFile,

    setLeftTab,
    setProjLevel,
    setProjCat,
    setPartCat,
    setPartSearch,
    resetPartFilter,
    setRightTab,
    setInstrumentTab,
    setMobilePane,
    resizeCanvas,
    redraw,
    markDirty,
    getPartBounds,

    sendSerial,
    sendSerialInput,
    clearSerial,
    toggleSound: function () {
      runner.setSound(!runner.isSoundOn());
      const b = document.getElementById('btnArdSound');
      if (b) {
        const on = runner.isSoundOn();
        b.textContent = on ? 'Sound On' : 'Sound Off';
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    },
    setButton: function (v) {
      st.env.buttonPressed = Boolean(v);
      syncEnvToParts();
      if (circuit) ArduinoCircuit.stepPhysics(circuit, st, st.env, 0);
      redraw();
    },
    setMotorDir: function (d) {
      st.env.motorDir = Number(d);
      renderEnvControls();
    },
    togglePIR: function () {
      st.env.pirMotion = !st.env.pirMotion;
      syncEnvToParts();
      if (circuit) ArduinoCircuit.stepPhysics(circuit, st, st.env, 0);
      renderEnvControls();
      redraw();
    },
    setEnv: function (k, v) {
      st.env[k] = parseFloat(v);
      const mapLbl = {
        potVal: ['ardLblPot', st.env.potVal + ' (' + ((st.env.potVal / 1023) * 5).toFixed(2) + 'V)'],
        distanceCm: ['ardLblDist', st.env.distanceCm + ' cm'],
        lightPct: ['ardLblLight', st.env.lightPct + '%'],
        tempC: ['ardLblTemp', Number(st.env.tempC).toFixed(1) + ' C'],
        humidityPct: ['ardLblHum', st.env.humidityPct + '% RH'],
        gasPpm: ['ardLblGas', st.env.gasPpm + ' ppm'],
        imuPitch: ['ardLblPitch', st.env.imuPitch + '\u00B0'],
        imuRoll: ['ardLblRoll', st.env.imuRoll + '\u00B0']
      };
      if (mapLbl[k]) {
        const el = document.getElementById(mapLbl[k][0]);
        if (el) el.textContent = mapLbl[k][1];
      }
      syncEnvToParts();
      if (circuit) ArduinoCircuit.stepPhysics(circuit, st, st.env, 0);
      refreshInspector(false);
      markDirty();
      redraw();
    },
    selectAnatomy,
    toggleScopePause,
    updateScopeConfig,
    toggleDcSupply,
    updateDcSupply,
    toggleSigGen,
    updateSigGen
  };
})();
