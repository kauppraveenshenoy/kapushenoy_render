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

  function computeWireRoute(p0, p1, wireIdx) {
    const lane = ((wireIdx || 0) % 5) * 4.2;
    const isUnoTop0 = p0.x >= 78 && p0.x <= 336 && Math.abs(p0.y - 86) <= 10;
    const isUnoBot0 = p0.x >= 106 && p0.x <= 316 && Math.abs(p0.y - 368) <= 10;
    const isUnoTop1 = p1.x >= 78 && p1.x <= 336 && Math.abs(p1.y - 86) <= 10;
    const isUnoBot1 = p1.x >= 106 && p1.x <= 316 && Math.abs(p1.y - 368) <= 10;

    // Route UNO top-header wires cleanly through the upper bus corridor (never slashing across the PCB!)
    if ((isUnoTop0 || isUnoTop1) && Math.abs(p0.x - p1.x) > 45) {
      const busY = Math.min(p0.y, p1.y, 60) - 8 - lane;
      const midX = isUnoTop0 ? Math.max(352 - lane, Math.min(p1.x, 362)) : Math.max(352 - lane, Math.min(p0.x, 362));
      if (p1.y > 160 && isUnoTop0) {
        return [p0, { x: p0.x, y: busY }, { x: midX, y: busY }, { x: midX, y: p1.y }, p1];
      }
      if (p0.y > 160 && isUnoTop1) {
        return [p0, { x: midX, y: p0.y }, { x: midX, y: busY }, { x: p1.x, y: busY }, p1];
      }
      return [p0, { x: p0.x, y: busY }, { x: p1.x, y: busY }, p1];
    }

    // Route UNO bottom-header wires cleanly through the lower bus corridor (keeping ATmega328P 100% clear!)
    if ((isUnoBot0 || isUnoBot1) && Math.abs(p0.x - p1.x) > 45) {
      const busY = Math.max(p0.y, p1.y, 392) + 8 + lane;
      const midX = 352 + (lane * 0.6);
      if (p1.y < 300 && isUnoBot0) {
        return [p0, { x: p0.x, y: busY }, { x: midX, y: busY }, { x: midX, y: p1.y }, p1];
      }
      if (p0.y < 300 && isUnoBot1) {
        return [p0, { x: midX, y: p0.y }, { x: midX, y: busY }, { x: p1.x, y: busY }, p1];
      }
      return [p0, { x: p0.x, y: busY }, { x: p1.x, y: busY }, p1];
    }

    // Breadboard & local jumper wires: crisp gentle arc or rounded orthogonal bend
    const dx = Math.abs(p1.x - p0.x);
    const dy = Math.abs(p1.y - p0.y);
    if (dx > 28 && dy > 22) {
      const midX = p0.x + (p1.x - p0.x) * 0.5;
      return [p0, { x: midX, y: p0.y }, { x: midX, y: p1.y }, p1];
    }
    const lift = clamp(Math.hypot(dx, dy) * 0.16, 8, 22);
    return [p0, { x: (p0.x + p1.x) * 0.5, y: Math.min(p0.y, p1.y) - lift }, p1];
  }

  function findWireAt(wx, wy) {
    let best = null;
    let bestDist = 9;
    ui.wires.forEach((w, idx) => {
      const p0 = getEndpointWorldPos(w.from);
      const p1 = getEndpointWorldPos(w.to);
      if (!p0 || !p1) return;
      const pts = computeWireRoute(p0, p1, idx);
      for (let i = 0; i < pts.length - 1; i++) {
        const d = distToSegment(wx, wy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
        if (d < bestDist) {
          bestDist = d;
          best = w;
        }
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
    ctx.save();

    // 1. Authentic Notched Arduino UNO R3 PCB Silhouette + Ambient Drop Shadow
    const traceUnoPath = (inset) => {
      const i = inset || 0;
      const lx = x + i, ty = y + i, rx = x + w - i, by = y + h - i, notchOut = x + w + 8 - i;
      const r = Math.max(2, 8 - i);
      ctx.beginPath();
      ctx.moveTo(lx + r, ty);
      ctx.lineTo(rx - 2, ty);
      ctx.lineTo(rx - 2, ty + 34);
      ctx.lineTo(notchOut, ty + 46);
      ctx.lineTo(notchOut, by - 46);
      ctx.lineTo(rx - 2, by - 34);
      ctx.lineTo(rx - 2, by);
      ctx.lineTo(lx + r, by);
      ctx.quadraticCurveTo(lx, by, lx, by - r);
      ctx.lineTo(lx, ty + r);
      ctx.quadraticCurveTo(lx, ty, lx + r, ty);
      ctx.closePath();
    };

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    const pcbGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    pcbGrad.addColorStop(0, '#00979E');
    pcbGrad.addColorStop(0.55, '#007E85');
    pcbGrad.addColorStop(1, '#00636A');
    ctx.fillStyle = pcbGrad;
    traceUnoPath(0);
    ctx.fill();
    ctx.restore();

    // Crisp fiberglass edge rim + subtle inner silkscreen highlight
    ctx.strokeStyle = '#004E54';
    ctx.lineWidth = 1.6;
    traceUnoPath(0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    traceUnoPath(3);
    ctx.stroke();

    // 2. Subtle Etched Copper Traces & Solder Vias beneath the Teal Solder Mask
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 195, 204, 0.32)';
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 12; i++) {
      const px = x + 134 + i * 9.6;
      const topPinX = 108 + i * 16.2;
      ctx.beginPath();
      ctx.moveTo(px, y + 190);
      ctx.lineTo(px, y + 150 - (i % 3) * 6);
      ctx.lineTo(topPinX, y + 110);
      ctx.lineTo(topPinX, y + 32);
      ctx.stroke();
    }
    for (let j = 0; j < 6; j++) {
      const px = x + 192 + j * 9.6;
      const botPinX = 199.2 + j * 18.8;
      ctx.beginPath();
      ctx.moveTo(px, y + 240);
      ctx.lineTo(px, y + 266 + j * 3);
      ctx.lineTo(botPinX, y + 266 + j * 3);
      ctx.lineTo(botPinX, y + 294);
      ctx.stroke();
    }
    // Silver via pads along PCB
    const vias = [
      [x + 86, y + 106], [x + 98, y + 106], [x + 114, y + 166], [x + 122, y + 178],
      [x + 278, y + 168], [x + 286, y + 184], [x + 216, y + 266], [x + 244, y + 272]
    ];
    vias.forEach(([vx, vy]) => {
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath(); ctx.arc(vx, vy, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#00565C';
      ctx.beginPath(); ctx.arc(vx, vy, 1.0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // 3. 4 Authentic Brass-Plated Mounting Holes
    const mountHoles = [
      [x + 26, y + 16],
      [x + 62, y + h - 18],
      [x + w - 12, y + 66],
      [x + w - 12, y + h - 66]
    ];
    mountHoles.forEach(([mx, my]) => {
      const ring = ctx.createLinearGradient(mx - 6, my - 6, mx + 6, my + 6);
      ring.addColorStop(0, '#FEF08A');
      ring.addColorStop(0.55, '#D97706');
      ring.addColorStop(1, '#92400E');
      ctx.fillStyle = ring;
      ctx.beginPath(); ctx.arc(mx, my, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isDarkTheme() ? '#111316' : '#CBD5E1';
      ctx.beginPath(); ctx.arc(mx, my, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // 4. Tactile RESET Pushbutton (Top-Left Metallic Shell + Red Plunger)
    ctx.save();
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 12, y + 32, 22, 18, 2.5);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#334155';
    [[15, 35], [31, 35], [15, 47], [31, 47]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 1.3, 0, Math.PI * 2); ctx.fill();
    });
    const btnG = ctx.createRadialGradient(x + 21, y + 39, 1, x + 23, y + 41, 6);
    btnG.addColorStop(0, '#FB7185');
    btnG.addColorStop(0.6, '#E11D48');
    btnG.addColorStop(1, '#9F1239');
    ctx.fillStyle = btnG;
    ctx.beginPath(); ctx.arc(x + 23, y + 41, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 5. Brushed-Aluminum USB-B Port Housing (Overhanging Left Edge)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    const usbGrad = ctx.createLinearGradient(0, y + 58, 0, y + 116);
    usbGrad.addColorStop(0, '#F1F5F9');
    usbGrad.addColorStop(0.24, '#CBD5E1');
    usbGrad.addColorStop(0.52, '#94A3B8');
    usbGrad.addColorStop(0.8, '#E2E8F0');
    usbGrad.addColorStop(1, '#64748B');
    ctx.fillStyle = usbGrad;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    roundRect(ctx, x - 14, y + 58, 52, 58, 3);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    // USB crimp flange & inner details
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(x - 14, y + 66, 8, 42);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 2, y + 58); ctx.lineTo(x - 2, y + 116); ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    roundRect(ctx, x + 8, y + 68, 20, 7, 1.5); ctx.fill();
    roundRect(ctx, x + 8, y + 99, 20, 7, 1.5); ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 7.5px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('USB-B', x + 17, y + 90);

    // ATmega16U2 USB-Serial QFN Chip + Golden 501K Polyfuse + ICSP1
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 52, y + 66, 24, 24, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 6px Geist Mono, monospace';
    ctx.fillText('16U2', x + 64, y + 80);
    // Golden PTC Polyfuse
    const fuseGrad = ctx.createLinearGradient(x + 44, y + 102, x + 66, y + 116);
    fuseGrad.addColorStop(0, '#FEF08A'); fuseGrad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = fuseGrad;
    ctx.strokeStyle = '#854D0E';
    roundRect(ctx, x + 46, y + 102, 20, 12, 1.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#422006';
    ctx.font = '700 6px Geist Mono, monospace';
    ctx.fillText('501K', x + 56, y + 110);

    // 6. Molded Black 2.1mm DC Barrel Power Jack (Overhanging Bottom-Left)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    const dcGrad = ctx.createLinearGradient(0, y + 232, 0, y + 282);
    dcGrad.addColorStop(0, '#3F3F46');
    dcGrad.addColorStop(0.35, '#1E1E22');
    dcGrad.addColorStop(1, '#09090B');
    ctx.fillStyle = dcGrad;
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.2;
    roundRect(ctx, x - 11, y + 232, 48, 50, 3);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#09090B';
    ctx.fillRect(x - 11, y + 240, 10, 34);
    ctx.fillStyle = '#27272A';
    ctx.fillRect(x + 26, y + 242, 8, 30);
    ctx.fillStyle = '#D4D4D8';
    ctx.font = '700 7px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('7-12V', x + 13, y + 256);
    ctx.fillStyle = '#71717A';
    ctx.font = '600 6px Geist Mono, monospace';
    ctx.fillText('DC IN', x + 13, y + 266);

    // 7. SOT-223 5V Voltage Regulator + Two Cylindrical 47uF Aluminum Electrolytic Caps
    // Regulator
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(x + 46, y + 188, 22, 7);
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 0.9;
    roundRect(ctx, x + 44, y + 194, 26, 16, 1.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(x + 48, y + 210, 3, 5);
    ctx.fillRect(x + 55.5, y + 210, 3, 5);
    ctx.fillRect(x + 63, y + 210, 3, 5);

    // Twin 47uF Silver Aluminum Capacitors
    const drawElecCap = (cx, cy, r) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      const cg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
      cg.addColorStop(0, '#F8FAFC');
      cg.addColorStop(0.55, '#CBD5E1');
      cg.addColorStop(1, '#64748B');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      // Black cathode polarity crescent
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx, cy, r - 0.8, Math.PI * 0.55, Math.PI * 1.45);
      ctx.closePath();
      ctx.fill();
      // K-vent score cross
      ctx.strokeStyle = 'rgba(100,116,139,0.75)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.45, cy); ctx.lineTo(cx + r * 0.55, cy);
      ctx.moveTo(cx + r * 0.1, cy - r * 0.5); ctx.lineTo(cx + r * 0.1, cy + r * 0.5);
      ctx.stroke();
    };
    drawElecCap(x + 56, y + 236, 11.5);
    drawElecCap(x + 84, y + 236, 11.5);

    // 8. Brushed Metallic 16 MHz Quartz Crystal Oscillator + LM358
    const xtalGrad = ctx.createLinearGradient(x + 64, y + 136, x + 64, y + 150);
    xtalGrad.addColorStop(0, '#F8FAFC');
    xtalGrad.addColorStop(0.5, '#CBD5E1');
    xtalGrad.addColorStop(1, '#64748B');
    ctx.fillStyle = xtalGrad;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 54, y + 136, 36, 13, 6.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 6.5px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('16MHz', x + 72, y + 145);

    // 9. Right-Edge 2x3 Gold ICSP Header
    const drawIcsp = (ix, iy) => {
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = '#3F3F46';
      ctx.lineWidth = 0.9;
      roundRect(ctx, ix, iy, 18, 28, 2); ctx.fill(); ctx.stroke();
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(ix + 3.5 + c * 7.5, iy + 3.5 + r * 8.5, 4, 4);
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(ix + 4 + c * 7.5, iy + 4 + r * 8.5, 1.8, 1.8);
        }
      }
    };
    drawIcsp(x + 86, y + 66);
    drawIcsp(x + 276, y + 196);

    // 10. Authentic 28-Pin DIP Socket + ATmega328P-PU Microcontroller
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#0F0F12';
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 1.1;
    roundRect(ctx, x + 114, y + 188, 146, 54, 3);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 28 Gleaming Silver DIP Pins (14 top + 14 bottom)
    for (let i = 0; i < 14; i++) {
      const lx = x + 121 + i * 9.6;
      const pinG = ctx.createLinearGradient(lx, 0, lx + 4.5, 0);
      pinG.addColorStop(0, '#E2E8F0');
      pinG.addColorStop(0.5, '#94A3B8');
      pinG.addColorStop(1, '#F8FAFC');
      ctx.fillStyle = pinG;
      ctx.fillRect(lx, y + 185, 4.4, 8);
      ctx.fillRect(lx, y + 237, 4.4, 8);
    }

    // Beveled Matte-Charcoal Epoxy IC Body + Pin-1 Half-Moon Notch
    const icGrad = ctx.createLinearGradient(0, y + 193, 0, y + 237);
    icGrad.addColorStop(0, '#2D2D32');
    icGrad.addColorStop(0.18, '#1B1B1F');
    icGrad.addColorStop(1, '#101013');
    ctx.fillStyle = icGrad;
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 118, y + 193, 138, 44, 2.5);
    ctx.fill(); ctx.stroke();
    // Pin-1 semicircle orientation notch + dot
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(x + 118, y + 215, 6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3F3F46';
    ctx.beginPath(); ctx.arc(x + 130, y + 226, 2.2, 0, Math.PI * 2); ctx.fill();
    // Laser-etched IC lettering
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '700 9.5px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ATMEGA328P-PU', x + 189, y + 215);
    ctx.fillStyle = '#71717A';
    ctx.font = '600 6.5px Geist Mono, monospace';
    ctx.fillText('ATMEL · 16MHz AVR', x + 189, y + 228);

    // 11. Official-Style Arduino Silkscreen Branding (Infinity Badge + UNO Block)
    ctx.save();
    const bx = x + 114, by = y + 144;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(bx, by, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#007E85';
    ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.arc(bx - 4.4, by, 3.8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx + 4.4, by, 3.8, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 2.8, by);
    ctx.moveTo(bx + 2.8, by); ctx.lineTo(bx + 6, by);
    ctx.moveTo(bx + 4.4, by - 1.6); ctx.lineTo(bx + 4.4, by + 1.6);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 15px Geist, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ARDUINO', x + 130, y + 149);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x + 206, y + 135, 34, 17, 2.5); ctx.fill();
    ctx.fillStyle = '#007982';
    ctx.font = '800 10.5px Geist, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNO', x + 223, y + 147);
    ctx.fillStyle = '#CCFBF1';
    ctx.font = '600 8px Geist Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('R3', x + 243, y + 147);

    // Crisp Silkscreen Section Captions
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '700 7px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DIGITAL (PWM~)', x + 178, y + 66);
    ctx.fillText('POWER', x + 122, y + 258);
    ctx.fillText('ANALOG IN', x + 216, y + 258);
    ctx.restore();

    // 12. 4 Realistic SMD 0805 On-Board Status LEDs (ON, L, TX, RX) with Optical Glow
    const now = performance.now();
    const drawOnboardLED = (lx, ly, lbl, on, col) => {
      // Metallic solder end-caps
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(lx - 2, ly, 14, 6);
      if (on) {
        ctx.save();
        const glow = ctx.createRadialGradient(lx + 5, ly + 3, 1, lx + 5, ly + 3, 13);
        glow.addColorStop(0, col);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(lx + 5, ly + 3, 13, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = on ? col : '#27272A';
      ctx.fillRect(lx + 1, ly + 0.8, 8, 4.4);
      ctx.fillStyle = on ? '#FFFFFF' : 'rgba(255,255,255,0.78)';
      ctx.font = '700 7px Geist Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, lx + 15, ly + 5.5);
    };
    drawOnboardLED(x + 256, y + 114, 'ON', st.running, '#34D399');
    drawOnboardLED(x + 256, y + 130, 'L', st.running && (st.digitalOut[13] === 1 || st.pwmOut[13] > 20), '#FBBF24');
    drawOnboardLED(x + 256, y + 146, 'TX', st.running && now < st.txBlinkUntil, '#FB923C');
    drawOnboardLED(x + 256, y + 162, 'RX', false, '#FB923C');

    // 13. Real Matte-Black Female Pin Header Shrouds (with authentic Arduino bank split)
    const drawHeaderBar = (hx, hy, hw, hh) => {
      const hg = ctx.createLinearGradient(0, hy, 0, hy + hh);
      hg.addColorStop(0, '#2F2F35');
      hg.addColorStop(0.5, '#1B1B1F');
      hg.addColorStop(1, '#101013');
      ctx.fillStyle = hg;
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1;
      roundRect(ctx, hx, hy, hw, hh, 2.5);
      ctx.fill(); ctx.stroke();
      // Subtle molded plastic top sheen
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.moveTo(hx + 2, hy + 1.5); ctx.lineTo(hx + hw - 2, hy + 1.5); ctx.stroke();
    };
    // Top digital bank (GND..8 and 7..0 visually segmented)
    drawHeaderBar(83, 77, 114, 18);
    drawHeaderBar(198, 77, 129, 18);
    // Bottom power + analog banks
    drawHeaderBar(114, 359, 76, 18);
    drawHeaderBar(191, 359, 112, 18);

    // Individual Recessed Female Pin Sockets + ZERO-OVERLAP Vertical Silkscreen Pin Numbers!
    ArduinoCatalog.UNO_PINS.forEach((p) => {
      let hi = false;
      if (p.num !== null && st.running) {
        hi = st.digitalOut[p.num] === 1 || st.pwmOut[p.num] > 10;
      } else if (circuit && circuit.netMap && circuit.nodeVoltage) {
        const nid = circuit.netMap[p.canonical];
        if (nid !== undefined && Math.abs(circuit.nodeVoltage[nid] || 0) > 1.8) hi = true;
      }

      // Recessed square female socket hole with chamfer & internal brass contact glint
      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = p.id === '5V' ? '#EF4444' : (hi ? '#FBBF24' : '#3F3F46');
      ctx.lineWidth = hi ? 1.35 : 0.9;
      ctx.fillRect(p.x - 4.4, p.y - 4.4, 8.8, 8.8);
      ctx.strokeRect(p.x - 4.4, p.y - 4.4, 8.8, 8.8);

      // Inner contact dot (glows warm amber when active HIGH/PWM, crimson on 5V, subtle brass idle)
      ctx.fillStyle = p.id === '5V' ? '#EF4444' : (p.dir === 'gnd' ? '#64748B' : (hi ? '#FBBF24' : '#52525B'));
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);

      // Authentic Vertical Rotated (-90 deg) Silkscreen Label inside the PCB — ZERO OVERLAP!
      let silk = p.label;
      if (silk.startsWith('~D')) silk = '~' + silk.slice(2);
      else if (silk.startsWith('D') && /^\d+$/.test(silk.slice(1))) silk = silk.slice(1);
      if (silk === '1') silk = 'TX1';
      else if (silk === '0') silk = 'RX0';

      ctx.save();
      ctx.font = '700 7.6px Geist Mono, monospace';
      ctx.fillStyle = p.pwm ? '#7DD3FC' : (p.id === '5V' ? '#FCA5A5' : (p.id === '3.3V' || p.id === 'VIN' ? '#FDE047' : '#F8FAFC'));
      if (p.header === 'top') {
        ctx.translate(p.x + 2.6, p.y + 13);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'right';
        ctx.fillText(silk, 0, 0);
      } else {
        ctx.translate(p.x + 2.6, p.y - 13);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'left';
        ctx.fillText(silk, 0, 0);
      }
      ctx.restore();
    });

    ctx.restore();
  }

  function drawBreadboard(ctx) {
    if (!ui.breadboardEnabled) return;
    ctx.save();

    // 1. Warm Off-White Injection-Molded ABS Body with 3D Drop Shadow & Bevel
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    const bbGrad = ctx.createLinearGradient(BB_X, BB_Y, BB_X, BB_Y + BB_H);
    bbGrad.addColorStop(0, '#FDFDFB');
    bbGrad.addColorStop(0.5, '#F5F5F0');
    bbGrad.addColorStop(1, '#E9E9E2');
    ctx.fillStyle = bbGrad;
    ctx.strokeStyle = '#B8B8AE';
    ctx.lineWidth = 1.4;
    roundRect(ctx, BB_X, BB_Y, BB_W, BB_H, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Molded ABS interlocking dovetail tabs (top edge) & notches (bottom edge)
    ctx.fillStyle = '#EEEEEA';
    ctx.strokeStyle = '#C4C4BA';
    ctx.lineWidth = 1;
    [BB_X + 96, BB_X + BB_W - 116].forEach((tx) => {
      roundRect(ctx, tx, BB_Y - 4, 22, 6, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDarkTheme() ? '#111316' : '#DCE2EA';
      roundRect(ctx, tx, BB_Y + BB_H - 3, 22, 5, 1.5); ctx.fill();
      ctx.fillStyle = '#EEEEEA';
    });

    // Subtle inner perimeter rim bevel
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    roundRect(ctx, BB_X + 2, BB_Y + 2, BB_W - 4, BB_H - 4, 6.5);
    ctx.stroke();

    // Power rail divider grooves (separate top & bottom power buses visually like real MB-102)
    ctx.strokeStyle = '#D6D6CE';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(BB_X + 10, BB_Y + 41); ctx.lineTo(BB_X + BB_W - 10, BB_Y + 41);
    ctx.moveTo(BB_X + 10, BB_Y + BB_H - 41); ctx.lineTo(BB_X + BB_W - 10, BB_Y + BB_H - 41);
    ctx.stroke();

    // Crisp Red (+) and Blue (-) Power Rail Stripes + Printed Polarity Signs
    const drawRailLine = (ry, col, sign) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(BB_X + 20, ry);
      ctx.lineTo(BB_X + BB_W - 20, ry);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '700 8.5px Geist Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(sign, BB_X + 11, ry + 3);
      ctx.fillText(sign, BB_X + BB_W - 11, ry + 3);
    };
    drawRailLine(BB_Y + 12, '#DC2626', '+');
    drawRailLine(BB_Y + 37, '#2563EB', '−');
    drawRailLine(BB_Y + BB_H - 37, '#DC2626', '+');
    drawRailLine(BB_Y + BB_H - 12, '#2563EB', '−');

    // Recessed Center DIP Channel Trench with 3D inner shadow
    const chY = BB_Y + BB_H * 0.5 - 8;
    const chGrad = ctx.createLinearGradient(0, chY, 0, chY + 16);
    chGrad.addColorStop(0, '#D4D4CC');
    chGrad.addColorStop(0.28, '#E7E7E0');
    chGrad.addColorStop(1, '#F5F5F0');
    ctx.fillStyle = chGrad;
    ctx.strokeStyle = '#C8C8BE';
    ctx.lineWidth = 0.9;
    roundRect(ctx, BB_X + 14, chY, BB_W - 28, 16, 3);
    ctx.fill(); ctx.stroke();

    // Highlight hovered electrical strip or power bus rail
    const hoverGrp = ui.hoverPin && ui.hoverPin.groupKey ? ui.hoverPin.groupKey : null;
    if (hoverGrp) {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.72)';
      ctx.lineWidth = 1;
      if (hoverGrp === 'bb:rail_top_pos') { ctx.fillRect(BB_X + 16, BB_Y + 13, BB_W - 32, 10); ctx.strokeRect(BB_X + 16, BB_Y + 13, BB_W - 32, 10); }
      else if (hoverGrp === 'bb:rail_top_neg') { ctx.fillRect(BB_X + 16, BB_Y + 27, BB_W - 32, 10); ctx.strokeRect(BB_X + 16, BB_Y + 27, BB_W - 32, 10); }
      else if (hoverGrp === 'bb:rail_bot_pos') { ctx.fillRect(BB_X + 16, BB_Y + BB_H - 37, BB_W - 32, 10); ctx.strokeRect(BB_X + 16, BB_Y + BB_H - 37, BB_W - 32, 10); }
      else if (hoverGrp === 'bb:rail_bot_neg') { ctx.fillRect(BB_X + 16, BB_Y + BB_H - 23, BB_W - 32, 10); ctx.strokeRect(BB_X + 16, BB_Y + BB_H - 23, BB_W - 32, 10); }
      else {
        const m = /^bb:strip_(top|bot)_(\d+)$/.exec(hoverGrp);
        if (m) {
          const col = parseInt(m[2], 10);
          const hx = BB_START_X + (col - 1) * BB_COL_STEP;
          const hy = m[1] === 'top' ? BB_Y + 48 : BB_Y + 180;
          roundRect(ctx, hx - 5, hy, 10, 84, 3);
          ctx.fill(); ctx.stroke();
        }
      }
    }

    // Printed Row Letters (a-e & f-j) on Left & Right Margins
    ctx.fillStyle = '#71717A';
    ctx.font = '700 7px Geist Mono, monospace';
    ctx.textAlign = 'center';
    for (let r = 0; r < 5; r++) {
      const yTop = BB_Y + 56.5 + r * 18;
      const yBot = BB_Y + 188.5 + r * 18;
      ctx.fillText(BB_TOP_ROWS[r], BB_X + 9, yTop);
      ctx.fillText(BB_TOP_ROWS[r], BB_X + BB_W - 9, yTop);
      ctx.fillText(BB_BOT_ROWS[r], BB_X + 9, yBot);
      ctx.fillText(BB_BOT_ROWS[r], BB_X + BB_W - 9, yBot);
    }

    // 3D Chamfered Square Tie-Point Sockets + Column Numbers (1, 5, 10, 15, 20, 25, 30)
    const drawHole = (hx, hy) => {
      // Chamfered ABS socket recess
      ctx.fillStyle = '#D4D4CC';
      ctx.fillRect(hx - 2.6, hy - 2.6, 5.2, 5.2);
      // Dark interior well
      ctx.fillStyle = '#27272A';
      ctx.fillRect(hx - 1.8, hy - 1.8, 3.6, 3.6);
      // Tiny silver spring-clip glint inside hole
      ctx.fillStyle = '#71717A';
      ctx.fillRect(hx - 0.8, hy - 0.8, 1.4, 1.4);
    };

    for (let col = 1; col <= BB_COLS; col++) {
      const hx = BB_START_X + (col - 1) * BB_COL_STEP;
      drawHole(hx, BB_Y + 18);
      drawHole(hx, BB_Y + 32);
      drawHole(hx, BB_Y + BB_H - 32);
      drawHole(hx, BB_Y + BB_H - 18);
      for (let r = 0; r < 5; r++) {
        drawHole(hx, BB_Y + 54 + r * 18);
        drawHole(hx, BB_Y + 186 + r * 18);
      }
      if (col === 1 || col % 5 === 0) {
        ctx.fillStyle = '#71717A';
        ctx.font = '700 6.5px Geist Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(col), hx, BB_Y + 48);
        ctx.fillText(String(col), hx, BB_Y + BB_H - 44);
      }
    }

    ctx.restore();
  }

  function traceRoundedPolyline(ctx, pts, radius) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
      return;
    }
    if (pts.length === 3) {
      ctx.quadraticCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y);
      return;
    }
    const rMax = radius || 10;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1], cur = pts[i], next = pts[i + 1];
      const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
      const r = Math.min(rMax, d1 * 0.42, d2 * 0.42);
      if (r < 1) {
        ctx.lineTo(cur.x, cur.y);
      } else {
        ctx.arcTo(cur.x, cur.y, next.x, next.y, r);
      }
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  function samplePolyline(pts, u) {
    if (!pts || pts.length < 2) return { x: 0, y: 0 };
    if (pts.length === 3) {
      const inv = 1 - u;
      return {
        x: inv * inv * pts[0].x + 2 * inv * u * pts[1].x + u * u * pts[2].x,
        y: inv * inv * pts[0].y + 2 * inv * u * pts[1].y + u * u * pts[2].y
      };
    }
    let total = 0;
    const lens = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      lens.push(l);
      total += l;
    }
    if (total <= 0) return pts[0];
    let target = clamp(u, 0, 1) * total;
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i] || i === lens.length - 1) {
        const f = lens[i] > 0 ? target / lens[i] : 0;
        return {
          x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
          y: pts[i].y + (pts[i + 1].y - pts[i].y) * f
        };
      }
      target -= lens[i];
    }
    return pts[pts.length - 1];
  }

  function drawCurvedWire(ctx, p0, p1, col, isActive, isSelected, wireIdx) {
    ctx.save();
    const pts = computeWireRoute(p0, p1, wireIdx);

    if (isSelected) {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceRoundedPolyline(ctx, pts, 11);
      ctx.stroke();
    }

    // Soft cast shadow on workbench / PCB
    ctx.save();
    ctx.translate(0, 2);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceRoundedPolyline(ctx, pts, 11);
    ctx.stroke();
    ctx.restore();

    // Outer insulated wire jacket
    ctx.strokeStyle = col || '#38BDF8';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceRoundedPolyline(ctx, pts, 11);
    ctx.stroke();

    // Specular 3D insulation highlight along top of cable
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 0.9;
    traceRoundedPolyline(ctx, pts, 11);
    ctx.stroke();

    // Animated signal / current pulses along active energized wires
    if (isActive && st.running && !st.paused) {
      for (let k = 0; k < 2; k++) {
        const u = ((ui.animPhase * 0.36 + k * 0.5) % 1);
        const pt = samplePolyline(pts, u);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Realistic Black DuPont Male Pin Header Boots + Silver Pin Contact at both ends
    [p0, p1].forEach((pt) => {
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = '#52525B';
      ctx.lineWidth = 0.9;
      roundRect(ctx, pt.x - 3.6, pt.y - 3.6, 7.2, 7.2, 1.5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    });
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

    // Draw rotated component body (Photorealistic Hardware Sprites)
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;

    if (type === 'resistor') {
      const rVal = Math.max(1, Number(props.resistanceOhm) || 220);
      const exp = Math.max(0, Math.floor(Math.log10(rVal)) - 1);
      const sig = Math.round(rVal / Math.pow(10, exp));
      const d1 = Math.floor(sig / 10);
      const d2 = sig % 10;
      // Metallic tinned axial leads
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      const leadG = ctx.createLinearGradient(0, -2, 0, 2);
      leadG.addColorStop(0, '#F8FAFC'); leadG.addColorStop(0.5, '#94A3B8'); leadG.addColorStop(1, '#475569');
      ctx.strokeStyle = leadG; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-17, 0); ctx.moveTo(17, 0); ctx.lineTo(32, 0); ctx.stroke();
      // Sculpted dogbone ceramic resistor body with 3D cylindrical shading
      ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
      const bodyG = ctx.createLinearGradient(0, -9, 0, 9);
      bodyG.addColorStop(0, '#F3DEC0');
      bodyG.addColorStop(0.32, '#DEC094');
      bodyG.addColorStop(0.78, '#B89362');
      bodyG.addColorStop(1, '#8C6A40');
      ctx.fillStyle = bodyG; ctx.strokeStyle = '#6B4E2B'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-14, -9); ctx.quadraticCurveTo(-18, -9, -18, -5);
      ctx.lineTo(-18, 5); ctx.quadraticCurveTo(-18, 9, -14, 9);
      ctx.lineTo(-10, 9); ctx.quadraticCurveTo(-8, 7.2, -6, 7.2);
      ctx.lineTo(6, 7.2); ctx.quadraticCurveTo(8, 7.2, 10, 9);
      ctx.lineTo(14, 9); ctx.quadraticCurveTo(18, 9, 18, 5);
      ctx.lineTo(18, -5); ctx.quadraticCurveTo(18, -9, 14, -9);
      ctx.lineTo(10, -9); ctx.quadraticCurveTo(8, -7.2, 6, -7.2);
      ctx.lineTo(-6, -7.2); ctx.quadraticCurveTo(-8, -7.2, -10, -9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Crisp EIA 4-band color stripes
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = getResistorBandColor(d1); ctx.fillRect(-13.5, -8.2, 3.6, 16.4);
      ctx.fillStyle = getResistorBandColor(d2); ctx.fillRect(-5.5, -6.9, 3.6, 13.8);
      ctx.fillStyle = getResistorBandColor(exp); ctx.fillRect(2.2, -6.9, 3.6, 13.8);
      ctx.fillStyle = '#EAB308'; ctx.fillRect(10.5, -8.2, 3, 16.4);
      // Glossy top cylindrical reflection
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(-15, -6.2, 30, 2.2);
    } else if (type === 'led') {
      const colMap = { red: '#EF4444', amber: '#F59E0B', yellow: '#FBBF24', green: '#10B981', blue: '#38BDF8', white: '#F8FAFC' };
      const darkMap = { red: '#991B1B', amber: '#92400E', yellow: '#A16207', green: '#065F46', blue: '#1D4ED8', white: '#94A3B8' };
      const hiMap = { red: '#FCA5A5', amber: '#FDE68A', yellow: '#FEF08A', green: '#6EE7B7', blue: '#BAE6FD', white: '#FFFFFF' };
      const col = colMap[props.color] || '#EF4444';
      const darkCol = darkMap[props.color] || '#991B1B';
      const hiCol = hiMap[props.color] || '#FCA5A5';
      const br = clamp(ps.brightness || 0, 0, 1);

      // Metallic legs (bent anode + straight cathode)
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, 10); ctx.lineTo(-8, 24);
      ctx.moveTo(8, 10); ctx.lineTo(8, 24);
      ctx.stroke();

      // Multi-layer soft optical bloom halo when energized
      if (br > 0.04) {
        const halo = ctx.createRadialGradient(0, -4, 4, 0, -4, 34);
        halo.addColorStop(0, col);
        halo.addColorStop(0.55, 'rgba(255,255,255,0.18)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.globalAlpha = 0.65 * br;
        ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Flanged 5mm epoxy base rim (with cathode flat notch on right)
      ctx.fillStyle = darkCol;
      ctx.strokeStyle = ps.overcurrent ? '#FB7185' : '#18181B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -4, 15.5, 0.36, Math.PI * 2 - 0.36);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Translucent 3D domed epoxy lens
      const domeG = ctx.createRadialGradient(-4, -9, 2, 0, -4, 13.5);
      domeG.addColorStop(0, br > 0.08 ? '#FFFFFF' : hiCol);
      domeG.addColorStop(0.35, br > 0.08 ? hiCol : col);
      domeG.addColorStop(0.8, col);
      domeG.addColorStop(1, darkCol);
      ctx.fillStyle = domeG;
      ctx.beginPath(); ctx.arc(0, -4, 12.6, 0, Math.PI * 2); ctx.fill();

      // Internal lead-frame anvil & post silhouette inside clear epoxy
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-5, -8, 3.5, 7);
      ctx.fillRect(1, -10, 4.5, 9);

      // Curved glass specular highlight arc
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath(); ctx.ellipse(-4.5, -9, 4.2, 2.2, -0.65, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'rgb_led') {
      const r = Math.round((ps.rBrightness || 0) * 255);
      const g = Math.round((ps.gBrightness || 0) * 255);
      const b = Math.round((ps.bBrightness || 0) * 255);
      const lit = r + g + b > 15;
      const rgbStr = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2;
      [-18, -6, 6, 18].forEach((px) => {
        ctx.beginPath(); ctx.moveTo(px, 11); ctx.lineTo(px, 26); ctx.stroke();
      });
      if (lit) {
        const halo = ctx.createRadialGradient(0, -4, 4, 0, -4, 36);
        halo.addColorStop(0, rgbStr); halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo; ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.arc(0, -4, 36, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      const domeG = ctx.createRadialGradient(-5, -10, 2, 0, -4, 18);
      domeG.addColorStop(0, '#FFFFFF');
      domeG.addColorStop(0.45, lit ? rgbStr : '#E2E8F0');
      domeG.addColorStop(1, lit ? rgbStr : '#94A3B8');
      ctx.fillStyle = domeG;
      ctx.strokeStyle = ps.overcurrent ? '#FB7185' : '#475569';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, -4, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(-6, -10, 5, 2.5, -0.6, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'capacitor') {
      const pol = props.polarized !== false;
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(-8, 24); ctx.moveTo(8, 12); ctx.lineTo(8, 24); ctx.stroke();
      if (pol) {
        const cylG = ctx.createLinearGradient(-16, 0, 16, 0);
        cylG.addColorStop(0, '#1E3A8A'); cylG.addColorStop(0.32, '#3B82F6'); cylG.addColorStop(0.7, '#1D4ED8'); cylG.addColorStop(1, '#172554');
        ctx.fillStyle = cylG; ctx.strokeStyle = (ps.overVoltage || ps.reversePolarity) ? '#FB7185' : '#0F172A'; ctx.lineWidth = 1.4;
        roundRect(ctx, -15, -20, 30, 34, 5); ctx.fill(); ctx.stroke();
        // Metallic scored top cap
        ctx.fillStyle = '#CBD5E1';
        roundRect(ctx, -13, -20, 26, 6, 3); ctx.fill();
        // Silver cathode polarity band with minus signs
        ctx.fillStyle = '#E2E8F0'; ctx.fillRect(6, -14, 7.5, 27);
        ctx.fillStyle = '#1E293B'; ctx.font = '700 8px Geist Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText('−', 9.8, -4); ctx.fillText('−', 9.8, 7);
        // Compact live charge gauge bar
        const frac = clamp(Math.abs(ps.vCap || 0) / Math.max(1, Number(props.maxVoltageV) || 25), 0, 1);
        ctx.fillStyle = '#0F172A'; roundRect(ctx, -11, -10, 11, 19, 2); ctx.fill();
        ctx.fillStyle = '#34D399'; ctx.fillRect(-10, 8 - 17 * frac, 9, 17 * frac);
      } else {
        const discG = ctx.createRadialGradient(-4, -8, 2, 0, -2, 16);
        discG.addColorStop(0, '#FDBA74'); discG.addColorStop(0.55, '#EA580C'); discG.addColorStop(1, '#9A3412');
        ctx.fillStyle = discG; ctx.strokeStyle = '#7C2D12'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(0, -3, 15, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#431407'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText('104', 0, 0);
      }
    } else if (type === 'pushbutton') {
      const down = Boolean(ps.pressed);
      // 4 silver gull-wing switch legs
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#CBD5E1'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 0.8;
      [[-24, -14], [18, -14], [-24, 9], [18, 9]].forEach(([lx, ly]) => {
        ctx.fillRect(lx, ly, 6, 5); ctx.strokeRect(lx, ly, 6, 5);
      });
      // Omron-style metallic housing + black base
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#09090B'; ctx.lineWidth = 1.3;
      roundRect(ctx, -19, -19, 38, 38, 4); ctx.fill(); ctx.stroke();
      const plateG = ctx.createLinearGradient(-16, -16, 16, 16);
      plateG.addColorStop(0, '#F1F5F9'); plateG.addColorStop(0.5, '#CBD5E1'); plateG.addColorStop(1, '#94A3B8');
      ctx.fillStyle = plateG; roundRect(ctx, -16, -16, 32, 32, 3); ctx.fill();
      ctx.fillStyle = '#18181B';
      [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(([rx, ry]) => {
        ctx.beginPath(); ctx.arc(rx, ry, 2.3, 0, Math.PI * 2); ctx.fill();
      });
      const capR = down ? 9.5 : 11;
      const capG = ctx.createRadialGradient(-3, -3, 1, 0, 0, capR);
      capG.addColorStop(0, down ? '#FB7185' : '#52525B');
      capG.addColorStop(1, down ? '#BE123C' : '#18181B');
      ctx.fillStyle = capG;
      ctx.beginPath(); ctx.arc(0, 0, capR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#09090B'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (type === 'slide_switch') {
      const posB = ps.position === 'B' || props.position === 'B';
      const metalG = ctx.createLinearGradient(0, -12, 0, 12);
      metalG.addColorStop(0, '#E2E8F0'); metalG.addColorStop(0.5, '#94A3B8'); metalG.addColorStop(1, '#64748B');
      ctx.fillStyle = metalG; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.3;
      roundRect(ctx, -22, -11, 44, 22, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; roundRect(ctx, -16, -6, 32, 12, 2); ctx.fill();
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#71717A';
      roundRect(ctx, posB ? 1 : -15, -7, 14, 14, 2.5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#52525B'; ctx.lineWidth = 1;
      for (let g = -4; g <= 4; g += 3) {
        const gx = (posB ? 8 : -8) + g;
        ctx.beginPath(); ctx.moveTo(gx, -5); ctx.lineTo(gx, 5); ctx.stroke();
      }
    } else if (type === 'potentiometer') {
      const pct = clamp(ps.valuePct !== undefined ? ps.valuePct : (props.valuePct || 55), 0, 100);
      // Blue Bourns-style potentiometer body + silver leads
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#CBD5E1';
      [-12, 0, 12].forEach((lx) => ctx.fillRect(lx - 1.5, 14, 3, 10));
      const baseG = ctx.createRadialGradient(-5, -6, 3, 0, -2, 23);
      baseG.addColorStop(0, '#3B82F6'); baseG.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = baseG; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, -2, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Knurled charcoal rotary dial + brushed aluminum cap
      const knobG = ctx.createRadialGradient(-4, -6, 2, 0, -2, 14);
      knobG.addColorStop(0, '#52525B'); knobG.addColorStop(1, '#18181B');
      ctx.fillStyle = knobG; ctx.beginPath(); ctx.arc(0, -2, 14, 0, Math.PI * 2); ctx.fill();
      const capG = ctx.createLinearGradient(-9, -11, 9, 7);
      capG.addColorStop(0, '#F8FAFC'); capG.addColorStop(0.5, '#CBD5E1'); capG.addColorStop(1, '#64748B');
      ctx.fillStyle = capG; ctx.beginPath(); ctx.arc(0, -2, 9.5, 0, Math.PI * 2); ctx.fill();
      const ang = -Math.PI * 1.25 + (pct / 100) * (Math.PI * 1.5);
      ctx.strokeStyle = '#E11D48'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(Math.cos(ang) * 12, -2 + Math.sin(ang) * 12); ctx.stroke();
    } else if (type === 'buzzer') {
      const active = Boolean(ps.active);
      if (active && st.running) {
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        for (let k = 1; k <= 2; k++) {
          const rad = 22 + ((ui.animPhase * 22 + k * 14) % 24);
          ctx.strokeStyle = 'rgba(249,115,22,0.58)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
        }
      }
      const bzG = ctx.createRadialGradient(-5, -6, 2, 0, 0, 21);
      bzG.addColorStop(0, '#3F3F46'); bzG.addColorStop(0.7, '#18181B'); bzG.addColorStop(1, '#09090B');
      ctx.fillStyle = bzG; ctx.strokeStyle = active ? '#F97316' : '#52525B'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
      // Center acoustic bore showing brass piezo element inside
      ctx.fillStyle = '#09090B'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D97706'; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E4E4E7'; ctx.font = '700 8px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('+', -10, -8);
    } else if (type === 'mosfet_n') {
      // TO-220 brushed aluminum heatsink tab + bolt hole
      const tabG = ctx.createLinearGradient(-16, -24, 16, -12);
      tabG.addColorStop(0, '#F1F5F9'); tabG.addColorStop(0.5, '#CBD5E1'); tabG.addColorStop(1, '#64748B');
      ctx.fillStyle = tabG; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
      roundRect(ctx, -17, -25, 34, 13, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDarkTheme() ? '#111316' : '#CBD5E1';
      ctx.beginPath(); ctx.arc(0, -18.5, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.stroke();
      // Epoxy TO-220 package
      const epG = ctx.createLinearGradient(0, -13, 0, 15);
      epG.addColorStop(0, '#3F3F46'); epG.addColorStop(0.25, '#202024'); epG.addColorStop(1, '#0F0F12');
      ctx.fillStyle = epG; ctx.strokeStyle = ps.conducting ? '#34D399' : '#52525B'; ctx.lineWidth = 1.6;
      roundRect(ctx, -20, -13, 40, 28, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F5F5F5'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('IRFZ44N', 0, 1);
      ctx.fillStyle = '#A1A1AA'; ctx.font = '600 6.5px Geist Mono, monospace';
      ctx.fillText('G    D    S', 0, 11);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      [-12, 0, 12].forEach((lx) => {
        ctx.fillStyle = '#CBD5E1'; ctx.fillRect(lx - 1.6, 15, 3.2, 13);
      });
    } else if (type === 'diode') {
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-16, 0); ctx.moveTo(16, 0); ctx.lineTo(30, 0); ctx.stroke();
      const dG = ctx.createLinearGradient(0, -9, 0, 9);
      dG.addColorStop(0, '#52525B'); dG.addColorStop(0.3, '#27272A'); dG.addColorStop(1, '#09090B');
      ctx.fillStyle = dG; ctx.strokeStyle = ps.conducting ? '#34D399' : '#3F3F46'; ctx.lineWidth = 1.4;
      roundRect(ctx, -16, -8.5, 32, 17, 3.5); ctx.fill(); ctx.stroke();
      // Metallic silver cathode band
      const bandG = ctx.createLinearGradient(0, -8, 0, 8);
      bandG.addColorStop(0, '#F8FAFC'); bandG.addColorStop(0.5, '#CBD5E1'); bandG.addColorStop(1, '#64748B');
      ctx.fillStyle = bandG; ctx.fillRect(7.5, -7.8, 5, 15.6);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-14, -6, 20, 2);
    } else if (type === 'l298n') {
      // Iconic Red L298N Dual H-Bridge Module PCB + 3D Extruded Aluminum Heatsink + Blue Screw Terminals
      const pcbG = ctx.createLinearGradient(-46, -40, 46, 40);
      pcbG.addColorStop(0, '#EF4444'); pcbG.addColorStop(1, '#B91C1C');
      ctx.fillStyle = pcbG; ctx.strokeStyle = '#7F1D1D'; ctx.lineWidth = 1.6;
      roundRect(ctx, -46, -40, 92, 80, 5); ctx.fill(); ctx.stroke();
      // 4 brass mounting holes
      [[-40, -34], [40, -34], [-40, 34], [40, 34]].forEach(([mx, my]) => {
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(mx, my, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18181B'; ctx.beginPath(); ctx.arc(mx, my, 1.6, 0, Math.PI * 2); ctx.fill();
      });
      // Extruded multi-fin black anodized heatsink
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 1;
      roundRect(ctx, -26, -34, 52, 32, 2); ctx.fill(); ctx.stroke();
      for (let f = -21; f <= 21; f += 7) {
        ctx.fillStyle = '#3F3F46'; ctx.fillRect(f, -32, 3.2, 28);
        ctx.fillStyle = '#71717A'; ctx.fillRect(f, -32, 1.2, 28);
      }
      // Blue screw terminal block with gleaming brass screw heads
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#1E3A8A';
      roundRect(ctx, -38, 6, 76, 18, 2); ctx.fill(); ctx.stroke();
      [-26, -9, 9, 26].forEach((sx) => {
        ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(sx, 15, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(sx - 3, 15); ctx.lineTo(sx + 3, 15); ctx.stroke();
      });
      // Red SMD Power LED + silkscreen
      ctx.fillStyle = st.running ? '#F87171' : '#7F1D1D';
      ctx.fillRect(28, -28, 6, 4);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('L298N H-BRIDGE', 0, 34);
    } else if (type === 'a4988') {
      const pcbG = ctx.createLinearGradient(-34, -38, 34, 38);
      pcbG.addColorStop(0, '#9333EA'); pcbG.addColorStop(1, '#581C87');
      ctx.fillStyle = pcbG; ctx.strokeStyle = '#3B0764'; ctx.lineWidth = 1.6;
      roundRect(ctx, -34, -38, 68, 76, 5); ctx.fill(); ctx.stroke();
      // Left & right gold pin headers
      for (let py = -28; py <= 28; py += 9) {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-31, py - 2, 5, 4);
        ctx.fillRect(26, py - 2, 5, 4);
      }
      // Mini anodized aluminum heatsink over A4988 QFN
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#52525B';
      roundRect(ctx, -16, -24, 32, 28, 2); ctx.fill(); ctx.stroke();
      for (let fx = -12; fx <= 12; fx += 6) {
        ctx.fillStyle = '#71717A'; ctx.fillRect(fx - 1, -22, 2, 24);
      }
      // Silver current-limit potentiometer
      ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(0, 16, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-4, 16); ctx.lineTo(4, 16); ctx.moveTo(0, 12); ctx.lineTo(0, 20); ctx.stroke();
      ctx.fillStyle = (st.running && st.digitalOut[3]) ? '#38BDF8' : '#27272A';
      ctx.beginPath(); ctx.arc(16, 22, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('A4988', 0, -28);
    } else if (type === 'uln2003') {
      const pcbG = ctx.createLinearGradient(-44, -34, 44, 34);
      pcbG.addColorStop(0, '#2563EB'); pcbG.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = pcbG; ctx.strokeStyle = '#172554'; ctx.lineWidth = 1.6;
      roundRect(ctx, -44, -34, 88, 68, 5); ctx.fill(); ctx.stroke();
      // White 5-pin JST stepper header shroud
      ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#94A3B8';
      roundRect(ctx, -38, -29, 34, 10, 2); ctx.fill(); ctx.stroke();
      // ULN2003A DIP-16 IC with silver pins
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = '#3F3F46';
      roundRect(ctx, -34, -12, 44, 30, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(-31 + i * 5.2, -15, 2.5, 3);
        ctx.fillRect(-31 + i * 5.2, 18, 2.5, 3);
      }
      ctx.fillStyle = '#E4E4E7'; ctx.font = '700 7px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('ULN2003A', -12, 5);
      const coils = ps.coils || st.ulnCoils || [0, 0, 0, 0];
      ['A', 'B', 'C', 'D'].forEach((lbl, idx) => {
        const ly = -21 + idx * 14;
        const on = st.running && coils[idx] === 1;
        ctx.fillStyle = on ? '#EF4444' : '#3F3F46';
        ctx.beginPath(); ctx.arc(24, ly, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F5F5F5'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(lbl, 31, ly + 2.8);
      });
    } else if (type === 'relay5v') {
      const on = Boolean(ps.energized);
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = on ? '#38BDF8' : '#3F3F46'; ctx.lineWidth = 1.6;
      roundRect(ctx, -42, -32, 84, 64, 5); ctx.fill(); ctx.stroke();
      // Iconic Blue Songle SRD-05VDC-SL-C Sealed Cube
      const cubeG = ctx.createLinearGradient(-34, -24, 14, 24);
      cubeG.addColorStop(0, '#0EA5E9'); cubeG.addColorStop(1, '#0369A1');
      ctx.fillStyle = cubeG; ctx.strokeStyle = '#0C4A6E';
      roundRect(ctx, -34, -24, 46, 48, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E0F2FE'; ctx.font = '700 6.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('SRD-05VDC', -11, -13);
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-24, 4); ctx.lineTo(2, on ? -6 : 12); ctx.stroke();
      // Green 3-way screw terminal block
      ctx.fillStyle = '#16A34A'; ctx.strokeStyle = '#14532D';
      roundRect(ctx, 18, -22, 18, 44, 2); ctx.fill(); ctx.stroke();
      [-13, 0, 13].forEach((sy) => {
        ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(27, sy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(24.5, sy); ctx.lineTo(29.5, sy); ctx.stroke();
      });
    } else if (type === 'esc30a') {
      const escG = ctx.createLinearGradient(0, -26, 0, 26);
      escG.addColorStop(0, '#FACC15'); escG.addColorStop(0.5, '#EAB308'); escG.addColorStop(1, '#CA8A04');
      ctx.fillStyle = escG; ctx.strokeStyle = '#713F12'; ctx.lineWidth = 1.6;
      roundRect(ctx, -40, -26, 80, 52, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.26)'; ctx.fillRect(-36, -22, 72, 6);
      ctx.fillStyle = '#18181B'; ctx.font = '800 10.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('30A BLDC ESC', 0, -2);
      ctx.font = '700 8.5px Geist Mono, monospace';
      ctx.fillText((st.escUs || 1000) + ' us PWM', 0, 13);
    } else if (type === 'hcsr04') {
      const pcbG = ctx.createLinearGradient(-48, -22, 48, 22);
      pcbG.addColorStop(0, '#2563EB'); pcbG.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = pcbG; ctx.strokeStyle = '#172554'; ctx.lineWidth = 1.5;
      roundRect(ctx, -48, -22, 96, 44, 5); ctx.fill(); ctx.stroke();
      // Center 4 MHz quartz crystal can
      ctx.fillStyle = '#CBD5E1'; roundRect(ctx, -5, -18, 10, 8, 3); ctx.fill();
      // Two Brushed-Aluminum Ultrasonic Transducer Cans with Concentric Mesh Grille
      [-25, 25].forEach((dx, idx) => {
        const canG = ctx.createRadialGradient(dx - 4, -4, 2, dx, 0, 15);
        canG.addColorStop(0, '#F8FAFC'); canG.addColorStop(0.65, '#CBD5E1'); canG.addColorStop(1, '#64748B');
        ctx.fillStyle = canG; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(dx, 0, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(dx, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 0.7;
        for (let m = -6; m <= 6; m += 3) {
          ctx.beginPath(); ctx.moveTo(dx + m, -8); ctx.lineTo(dx + m, 8); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(dx - 8, m); ctx.lineTo(dx + 8, m); ctx.stroke();
        }
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 6.5px Geist Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(idx === 0 ? 'T' : 'R', dx, 20);
      });
    } else if (type === 'ldr') {
      const pct = clamp(ps.lightPct !== undefined ? ps.lightPct : (props.lightPct || 72), 0, 100);
      if (pct > 50) {
        const sg = ctx.createRadialGradient(0, -2, 6, 0, -2, 28);
        sg.addColorStop(0, 'rgba(250,204,21,0.34)'); sg.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, -2, 28, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#FDE68A'; ctx.strokeStyle = '#92400E'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -2, 18.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(10, -8); ctx.lineTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(-10, 4); ctx.lineTo(10, 4); ctx.stroke();
    } else if (type === 'tmp36') {
      // Realistic D-shaped TO-92 transistor package + 3 silver leads
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#CBD5E1';
      [-10, 0, 10].forEach((lx) => ctx.fillRect(lx - 1.3, 10, 2.6, 12));
      const toG = ctx.createLinearGradient(-16, -12, 16, 12);
      toG.addColorStop(0, '#3F3F46'); toG.addColorStop(0.5, '#18181B'); toG.addColorStop(1, '#09090B');
      ctx.fillStyle = toG; ctx.strokeStyle = '#52525B'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, -1, 15.5, Math.PI, 0); ctx.lineTo(15.5, 11); ctx.lineTo(-15.5, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E4E4E7'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('TMP36', 0, 5);
    } else if (type === 'dht22') {
      const dhG = ctx.createLinearGradient(-26, -28, 26, 28);
      dhG.addColorStop(0, '#FFFFFF'); dhG.addColorStop(1, '#E4E4E7');
      ctx.fillStyle = dhG; ctx.strokeStyle = '#71717A'; ctx.lineWidth = 1.5;
      roundRect(ctx, -26, -28, 52, 56, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(0, -22, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#52525B';
      for (let gx = -16; gx <= 12; gx += 10) {
        for (let gy = -14; gy <= 10; gy += 10) roundRect(ctx, gx, gy, 6.5, 6.5, 1); ctx.fill();
      }
      ctx.fillStyle = '#3F3F46'; ctx.font = '700 7px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('DHT22', 0, 24);
    } else if (type === 'pir') {
      const on = Boolean(ps.motion);
      ctx.fillStyle = '#047857'; ctx.strokeStyle = '#064E3B'; ctx.lineWidth = 1.5;
      roundRect(ctx, -32, 4, 64, 20, 4); ctx.fill(); ctx.stroke();
      // Translucent White Faceted Geodesic Fresnel Lens Dome
      const fG = ctx.createRadialGradient(-6, -8, 2, 0, 4, 24);
      fG.addColorStop(0, '#FFFFFF'); fG.addColorStop(0.75, on ? '#D1FAE5' : '#E2E8F0'); fG.addColorStop(1, on ? '#34D399' : '#94A3B8');
      ctx.fillStyle = fG; ctx.strokeStyle = on ? '#10B981' : '#64748B'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 4, 23, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Fresnel facet ribs
      ctx.strokeStyle = 'rgba(100,116,139,0.35)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(0, 4, 15, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(0, 4); ctx.moveTo(-14, -12); ctx.lineTo(0, 4); ctx.moveTo(14, -12); ctx.lineTo(0, 4); ctx.stroke();
    } else if (type === 'mq2') {
      const high = Boolean(ps.alarm);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = high ? '#F97316' : '#475569'; ctx.lineWidth = 1.6;
      roundRect(ctx, -28, -24, 56, 48, 5); ctx.fill(); ctx.stroke();
      // Stainless Steel Mesh Cap
      const capG = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
      capG.addColorStop(0, '#F8FAFC'); capG.addColorStop(0.65, '#CBD5E1'); capG.addColorStop(1, '#475569');
      ctx.fillStyle = capG; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = high ? '#EA580C' : '#334155'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.lineWidth = 0.7;
      for (let g = -8; g <= 8; g += 4) {
        ctx.beginPath(); ctx.moveTo(g, -9); ctx.lineTo(g, 9); ctx.moveTo(-9, g); ctx.lineTo(9, g); ctx.stroke();
      }
    } else if (type === 'mpu6050') {
      const pcbG = ctx.createLinearGradient(-32, -26, 32, 26);
      pcbG.addColorStop(0, '#0284C7'); pcbG.addColorStop(1, '#075985');
      ctx.fillStyle = pcbG; ctx.strokeStyle = '#0C4A6E'; ctx.lineWidth = 1.5;
      roundRect(ctx, -32, -26, 64, 52, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = '#52525B';
      roundRect(ctx, -10, -10, 20, 20, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34D399'; ctx.fillRect(18, -18, 5, 3);
      ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(0, -13); ctx.moveTo(13, 0); ctx.lineTo(22, 0); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 6.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('MPU6050', 0, 21);
    } else if (type === 'dcmotor') {
      const dir = ps.dir || 0;
      const rpm = ps.rpm || 0;
      const prevA = ui.dcAngles[part.id] || 0;
      ui.dcAngles[part.id] = prevA + dir * (rpm / 320) * (dtSec * 10);
      // Brushed Aluminum Cylindrical Motor Can
      const mG = ctx.createRadialGradient(-8, -8, 3, 0, 0, 31);
      mG.addColorStop(0, '#FDE68A'); mG.addColorStop(0.55, '#D97706'); mG.addColorStop(1, '#78350F');
      ctx.fillStyle = mG; ctx.strokeStyle = '#451A03'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(ui.dcAngles[part.id]);
      const hubG = ctx.createRadialGradient(-4, -4, 2, 0, 0, 19);
      hubG.addColorStop(0, '#FFFFFF'); hubG.addColorStop(1, '#CBD5E1');
      ctx.fillStyle = hubG; ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-2.5, -17, 5, 34); ctx.fillRect(-17, -2.5, 34, 5);
      ctx.fillStyle = '#EAB308'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'fan12v') {
      const sp = clamp((ps.speedPct || 0) / 100, 0, 1.5);
      const prevA = ui.fanAngles[part.id] || 0;
      ui.fanAngles[part.id] = prevA + sp * (dtSec * 14);
      // Molded Matte-Black 12V Axial Cooling Fan Shroud + 4 Corner Mounting Holes
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 1.6;
      roundRect(ctx, -32, -32, 64, 64, 8); ctx.fill(); ctx.stroke();
      [[-25, -25], [25, -25], [-25, 25], [25, 25]].forEach(([hx, hy]) => {
        ctx.fillStyle = '#52525B'; ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#09090B'; ctx.beginPath(); ctx.arc(0, 0, 25.5, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.rotate(ui.fanAngles[part.id]);
      for (let b = 0; b < 7; b++) {
        ctx.rotate((Math.PI * 2) / 7);
        ctx.fillStyle = sp > 0.05 ? '#38BDF8' : '#71717A';
        ctx.beginPath(); ctx.ellipse(12.5, 0, 11.5, 4.2, 0.32, 0, Math.PI * 2); ctx.fill();
      }
      const hubG = ctx.createRadialGradient(-2, -2, 1, 0, 0, 8);
      hubG.addColorStop(0, '#52525B'); hubG.addColorStop(1, '#18181B');
      ctx.fillStyle = hubG; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'servo') {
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
      // Iconic Translucent Cobalt-Blue SG90 Micro Servo with Mounting Ears
      ctx.fillStyle = '#1E40AF'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.3;
      roundRect(ctx, -40, -14, 80, 28, 3); ctx.fill(); ctx.stroke();
      const sG = ctx.createLinearGradient(-34, -22, 34, 22);
      sG.addColorStop(0, '#3B82F6'); sG.addColorStop(0.5, '#1D4ED8'); sG.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = sG; roundRect(ctx, -34, -22, 68, 44, 5); ctx.fill(); ctx.stroke();
      // White SG90 label & output gear boss
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; roundRect(ctx, -28, -11, 26, 22, 2); ctx.fill();
      ctx.fillStyle = '#1E3A8A'; ctx.font = '800 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('SG90', -15, 3);
      ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(12, 0, 11, 0, Math.PI * 2); ctx.fill();
      // White sculpted servo horn
      ctx.save(); ctx.translate(12, 0); ctx.rotate(((angDeg - 90) * Math.PI) / 180);
      ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
      roundRect(ctx, -5, -38, 10, 44, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#64748B';
      [-32, -24, -16].forEach((hy) => { ctx.beginPath(); ctx.arc(0, hy, 1.4, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'stepper_nema') {
      const stepDeg = Number(props.stepAngleDeg) || 1.8;
      const deg = ((st.stepperSteps * stepDeg) % 360 + 360) % 360;
      const faceG = ctx.createLinearGradient(-34, -34, 34, 34);
      faceG.addColorStop(0, '#E2E8F0'); faceG.addColorStop(0.5, '#94A3B8'); faceG.addColorStop(1, '#475569');
      ctx.fillStyle = faceG; ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 1.8;
      roundRect(ctx, -34, -34, 68, 68, 7); ctx.fill(); ctx.stroke();
      [[-26, -26], [26, -26], [-26, 26], [26, 26]].forEach(([bx, by]) => {
        ctx.fillStyle = '#18181B'; ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#64748B'; ctx.strokeStyle = '#334155';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate((deg * Math.PI) / 180);
      ctx.fillStyle = '#F8FAFC'; roundRect(ctx, -4, -20, 8, 25, 3); ctx.fill();
      ctx.fillStyle = '#0284C7'; ctx.beginPath(); ctx.arc(0, -14, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'stepper_28byj') {
      const stG = ctx.createRadialGradient(-6, -6, 3, 0, 0, 28);
      stG.addColorStop(0, '#F8FAFC'); stG.addColorStop(0.65, '#CBD5E1'); stG.addColorStop(1, '#64748B');
      ctx.fillStyle = stG; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2563EB'; ctx.strokeStyle = '#1E3A8A';
      roundRect(ctx, -15, -34, 30, 12, 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(((st.ulnAngle || 0) * Math.PI) / 180);
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; roundRect(ctx, -2.5, -21, 5, 22, 2); ctx.fill();
      ctx.restore();
    } else if (type === 'bldc_prop') {
      const frac = st.running ? clamp(((st.escUs || 1000) - 1000) / 1000, 0, 1) : 0;
      const prevA = ui.bldcAngles[part.id] || 0;
      ui.bldcAngles[part.id] = prevA + frac * (dtSec * 24);
      if (frac > 0.15) {
        ctx.fillStyle = 'rgba(56, 189, 248, ' + (0.08 + frac * 0.14).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#D97706'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(ui.bldcAngles[part.id]);
      ctx.fillStyle = '#27272A'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(-21, 0, 20, 5.2, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(21, 0, 20, 5.2, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'lamp230v') {
      const on = Boolean(ps.on);
      if (on) {
        const lg = ctx.createRadialGradient(0, -6, 6, 0, -6, 42);
        lg.addColorStop(0, 'rgba(253,224,71,0.55)'); lg.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -6, 42, 0, Math.PI * 2); ctx.fill();
      }
      const glassG = ctx.createRadialGradient(-6, -12, 2, 0, -6, 20);
      glassG.addColorStop(0, '#FFFFFF');
      glassG.addColorStop(0.45, on ? '#FEF08A' : '#E2E8F0');
      glassG.addColorStop(1, on ? '#EAB308' : '#94A3B8');
      ctx.fillStyle = glassG; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, -6, 19.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Threaded Edison E27 metal base
      const scG = ctx.createLinearGradient(-10, 0, 10, 0);
      scG.addColorStop(0, '#94A3B8'); scG.addColorStop(0.5, '#E2E8F0'); scG.addColorStop(1, '#475569');
      ctx.fillStyle = scG; roundRect(ctx, -9.5, 12, 19, 14, 3); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
      [16, 20, 24].forEach((ty) => { ctx.beginPath(); ctx.moveTo(-9, ty); ctx.lineTo(9, ty); ctx.stroke(); });
    } else if (type === 'lcd1602') {
      // Authentic Forest-Green 1602A PCB + 4 Brass Corner Mounting Holes + 16-Pin Solder Header Row
      const pcbG = ctx.createLinearGradient(-110, -36, 110, 36);
      pcbG.addColorStop(0, '#166534'); pcbG.addColorStop(1, '#14532D');
      ctx.fillStyle = pcbG; ctx.strokeStyle = '#052E16'; ctx.lineWidth = 1.5;
      roundRect(ctx, -110, -36, 220, 72, 5); ctx.fill(); ctx.stroke();
      [[-103, -29], [103, -29], [-103, 29], [103, 29]].forEach(([mx, my]) => {
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(mx, my, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18181B'; ctx.beginPath(); ctx.arc(mx, my, 1.5, 0, Math.PI * 2); ctx.fill();
      });
      // 16 gold solder pads along top edge
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(-90 + i * 7.5, -31, 2.1, 0, Math.PI * 2); ctx.fill();
      }
      // Matte Black Stamped Steel Bezel
      ctx.fillStyle = '#18181B'; ctx.strokeStyle = '#3F3F46'; ctx.lineWidth = 1.2;
      roundRect(ctx, -101, -24, 202, 52, 3); ctx.fill(); ctx.stroke();
      // Backlit Yellow-Green Character LCD Matrix
      const lit = st.running && props.backlight !== false;
      const lcdG = ctx.createLinearGradient(0, -19, 0, 23);
      lcdG.addColorStop(0, lit ? '#A3E635' : '#4D7C0F');
      lcdG.addColorStop(1, lit ? '#84CC16' : '#365314');
      ctx.fillStyle = lcdG;
      ctx.fillRect(-95, -19, 190, 42);
      // Faint 16x2 character matrix cell shadows
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let c = 0; c < 16; c++) {
        ctx.fillRect(-91 + c * 11.4, -15, 9.4, 15);
        ctx.fillRect(-91 + c * 11.4, 4, 9.4, 15);
      }
      ctx.fillStyle = '#1A2E05'; ctx.font = '700 11.5px Geist Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText((st.lcdLines[0] || '').slice(0, 16), -89, -3);
      ctx.fillText((st.lcdLines[1] || '').slice(0, 16), -89, 16);
    } else if (type === 'oled128x64') {
      // Deep Navy SSD1306 Breakout PCB + 4 Brass Holes + Copper FPC Ribbon
      ctx.fillStyle = '#1E3A8A'; ctx.strokeStyle = '#172554'; ctx.lineWidth = 1.5;
      roundRect(ctx, -88, -52, 176, 104, 6); ctx.fill(); ctx.stroke();
      [[-80, -44], [80, -44], [-80, 44], [80, 44]].forEach(([mx, my]) => {
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(mx, my, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18181B'; ctx.beginPath(); ctx.arc(mx, my, 1.5, 0, Math.PI * 2); ctx.fill();
      });
      // Bottom amber FPC flex connector
      ctx.fillStyle = '#D97706'; roundRect(ctx, -26, 40, 52, 11, 2); ctx.fill();
      ctx.fillStyle = '#09090B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.2;
      roundRect(ctx, -78, -38, 156, 78, 3); ctx.fill(); ctx.stroke();
      if (st.running) {
        ctx.fillStyle = '#FDE047'; ctx.font = '600 9.5px Geist Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(st.oled.title || 'SSD1306 OLED', 0, -24);
        if (st.oled.horizon) {
          const { pitch, roll } = st.oled.horizon;
          ctx.save();
          ctx.beginPath(); ctx.rect(-76, -17, 152, 42); ctx.clip();
          ctx.translate(0, 4 + pitch * 0.4);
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
          ctx.fillText(st.oled.lines[0] || '', -72, -3);
          ctx.fillText(st.oled.lines[1] || '', -72, 14);
          ctx.fillStyle = '#34D399';
          ctx.fillText(st.oled.lines[2] || '', -72, 31);
        }
      }
    } else if (type === 'dc_supply') {
      const boxG = ctx.createLinearGradient(0, -38, 0, 38);
      boxG.addColorStop(0, '#334155'); boxG.addColorStop(1, '#1E293B');
      ctx.fillStyle = boxG; ctx.strokeStyle = ps.mode === 'CC' ? '#FB7185' : '#34D399'; ctx.lineWidth = 1.6;
      roundRect(ctx, -60, -38, 120, 76, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#09090B'; roundRect(ctx, -52, -30, 104, 42, 3); ctx.fill();
      ctx.fillStyle = '#34D399'; ctx.font = '700 10.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText((ps.voltageV !== undefined ? ps.voltageV : (props.voltage || 12)).toFixed(1) + 'V ' + (ps.mode || 'CV'), 0, -12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(((ps.currentMa || 0) / 1000).toFixed(2) + 'A', 0, 5);
      // Red (+) & Black (-) banana jacks on front bezel
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(-34, 24, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09090B'; ctx.strokeStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(34, 24, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CBD5E1'; ctx.font = '700 7.5px Geist Mono, monospace';
      ctx.fillText('DC PSU', 0, 27);
    } else if (type === 'sig_gen') {
      const boxG = ctx.createLinearGradient(0, -38, 0, 38);
      boxG.addColorStop(0, '#334155'); boxG.addColorStop(1, '#1E293B');
      ctx.fillStyle = boxG; ctx.strokeStyle = ps.enabled !== false ? '#38BDF8' : '#52525B'; ctx.lineWidth = 1.6;
      roundRect(ctx, -64, -38, 128, 76, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#09090B'; roundRect(ctx, -54, -29, 108, 40, 3); ctx.fill();
      ctx.fillStyle = '#38BDF8'; ctx.font = '700 9.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(props.waveform || 'sine').toUpperCase() + ' ' + formatFreq(props.freqHz || 100), 0, -11);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText((props.vpp || 5) + 'Vpp', 0, 5);
      ctx.fillStyle = '#CBD5E1'; ctx.font = '700 7.5px Geist Mono, monospace';
      ctx.fillText('SIG GEN', 0, 26);
    } else if (type === 'oscilloscope') {
      const boxG = ctx.createLinearGradient(0, -42, 0, 42);
      boxG.addColorStop(0, '#334155'); boxG.addColorStop(1, '#1E293B');
      ctx.fillStyle = boxG; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 1.6;
      roundRect(ctx, -70, -42, 140, 84, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#09090B'; roundRect(ctx, -58, -33, 116, 52, 3); ctx.fill();
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const px = -54 + (i / 24) * 108;
        const py = -7 + Math.sin(i * 0.6 + ui.animPhase) * 12;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1'; ctx.font = '700 7.5px Geist Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('DSO SCOPE', 0, 32);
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

    // Bottom ID caption (high-contrast on off-white breadboard & Obsidian mat)
    ctx.fillStyle = isDarkTheme() ? '#A1A1AA' : '#475569';
    ctx.font = '700 7.5px Geist Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(part.id, x, y + rotH * 0.5 + 11);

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
    const dark = isDarkTheme();
    // Crisp Cirkit-style light drafting mat in Day Mode; sleek Obsidian slate mat in Night Mode
    ctx.fillStyle = dark ? '#111316' : '#E8EDF2';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle precision engineering dot grid
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.085)' : 'rgba(15,23,42,0.12)';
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

    // Wires routed cleanly underneath elevated component housings & displays (Cirkit/Tinkercad Z-order!)
    ui.wires.forEach((w, wIdx) => {
      const p0 = getEndpointWorldPos(w.from);
      const p1 = getEndpointWorldPos(w.to);
      if (!p0 || !p1) return;
      const canon = ArduinoCircuit.normalizeTerminalKey(w.from.partId, w.from.pinId, ui.breadboardEnabled);
      const nid = circuit && circuit.netMap ? circuit.netMap[canon] : undefined;
      const vNet = (nid !== undefined && circuit.nodeVoltage) ? Math.abs(circuit.nodeVoltage[nid] || 0) : 0;
      const active = vNet > 0.4;
      drawCurvedWire(ctx, p0, p1, w.color, active, ui.selectedWireId === w.id, wIdx);
    });

    // Placed parts cleanly above wire routes so LCD/OLED text and component bodies stay 100% unobstructed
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

    // HUD status pill inside canvas top-left (crisp Day & Obsidian Night contrast)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const modeTxt = ui.mode === 'blank' ? 'FREEFORM WORKBENCH' : ('LAB ' + String(ui.activeExperimentId || '').toUpperCase());
    const hudTxt = modeTxt + ' · TOOL: ' + ui.tool.toUpperCase() + ' · ' + (st.running ? (st.paused ? 'PAUSED' : 'POWER ON') : 'STANDBY');
    ctx.font = '600 ' + Math.round(10 * dpr) + 'px Geist Mono, monospace';
    const hudW = ctx.measureText(hudTxt).width + 18 * dpr;
    const hudH = 20 * dpr;
    ctx.fillStyle = dark ? 'rgba(24, 24, 27, 0.88)' : 'rgba(255, 255, 255, 0.90)';
    ctx.strokeStyle = dark ? '#313131' : '#CBD5E1';
    ctx.lineWidth = Math.max(1, dpr * 0.9);
    roundRect(ctx, 10 * dpr, 8 * dpr, hudW, hudH, 6 * dpr);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark ? '#E2E8F0' : '#1E293B';
    ctx.textAlign = 'left';
    ctx.fillText(hudTxt, 19 * dpr, 21.5 * dpr);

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
