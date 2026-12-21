/* ============================================================================
 * kapushenoy.com/arduino — Netlist Builder, Behavioral Physics & Scope Solver
 * Exports window.ArduinoCircuit:
 *  - createCircuitState(parts, wires, breadboardEnabled?)
 *  - stepPhysics(circuit, mcuState, envState, dtSec)
 *  - sampleOscilloscope(circuit, scopeConfig, simTimeSec)
 *  - normalizeTerminalKey(partId, pinId)
 * ============================================================================ */

window.ArduinoCircuit = (function () {
  'use strict';

  const LED_VF = {
    red: 2.0,
    amber: 2.1,
    yellow: 2.1,
    green: 2.2,
    blue: 3.1,
    white: 3.2
  };

  const RGB_VF = { r: 2.0, g: 2.2, b: 3.1 };

  const TYPE_ALIASES = {
    button: 'pushbutton',
    pot: 'potentiometer',
    rgb: 'rgb_led',
    ultrasonic: 'hcsr04',
    temp: 'tmp36',
    mosfet: 'mosfet_n',
    fan: 'fan12v',
    lcd: 'lcd1602',
    stepper: 'stepper_nema',
    byj48: 'stepper_28byj',
    relay: 'relay5v',
    lamp: 'lamp230v',
    esc: 'esc30a',
    bldc: 'bldc_prop',
    oled: 'oled128x64'
  };

  const INDUCTIVE_LOAD_TYPES = new Set([
    'fan12v',
    'dcmotor',
    'relay5v',
    'stepper_nema',
    'stepper_28byj',
    'bldc_prop'
  ]);

  const SCOPE_SAMPLES = 240;
  const SCOPE_CAPTURE_SAMPLES = 480;
  const SCOPE_BUFFER_MAX = 4096;
  const G_MIN = 1e-11;

  function clamp(val, lo, hi) {
    const v = Number(val);
    if (!isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function parseNumProp(val, fallback) {
    if (val === undefined || val === null || val === '' || typeof val === 'boolean') return fallback;
    const num = Number(val);
    return isFinite(num) ? num : fallback;
  }

  function computeMosfetRds(vgs, vth, rdsOn) {
    const gMax = 1.0 / Math.max(0.005, rdsOn);
    const vStart = vth - 0.05;
    const vSpan = 0.85;
    if (vgs <= vStart) return 1e9;
    if (vgs >= vStart + vSpan) return 1.0 / gMax;
    const u = (vgs - vStart) / vSpan;
    const g = 1e-9 + (gMax - 1e-9) * (u * u * u * u);
    return 1.0 / g;
  }

  function canonicalType(type) {
    const t = String(type || '');
    return TYPE_ALIASES[t] || t;
  }

  function getCatalogDef(type) {
    if (typeof window !== 'undefined' && window.ArduinoCatalog && typeof window.ArduinoCatalog.getComponent === 'function') {
      return window.ArduinoCatalog.getComponent(type);
    }
    return null;
  }

  function normalizeUnoPin(pinId) {
    const raw = String(pinId || '').trim();
    const up = raw.toUpperCase();
    if (up === 'GND' || up === 'GND1' || up === 'GND2' || up === 'GND3') return 'uno:GND';
    if (up === '5V' || up === '+5V') return 'uno:5V';
    if (up === '3.3V' || up === '3V3' || up === '+3.3V') return 'uno:3.3V';
    if (up === 'VIN') return 'uno:VIN';
    const dMatch = /^D?(\d{1,2})$/i.exec(raw);
    if (dMatch) {
      const n = parseInt(dMatch[1], 10);
      if (n >= 0 && n <= 13) return 'uno:D' + n;
      if (n >= 14 && n <= 19) return 'uno:A' + (n - 14);
    }
    const aMatch = /^A([0-5])$/i.exec(raw);
    if (aMatch) return 'uno:A' + aMatch[1];
    return 'uno:' + raw;
  }

  function normalizeBreadboardPin(pinId) {
    const raw = String(pinId || '').trim().toLowerCase();
    if (raw.startsWith('strip_top_') || raw.startsWith('strip_bot_') || raw.startsWith('rail_')) {
      return 'bb:' + raw;
    }
    const stripRow = /^([a-j])(\d+)$/.exec(raw);
    if (stripRow) {
      const row = stripRow[1];
      const col = stripRow[2];
      return row <= 'e' ? 'bb:strip_top_' + col : 'bb:strip_bot_' + col;
    }
    const topBot = /^(top|bot)_(\d+)$/.exec(raw);
    if (topBot) {
      return 'bb:strip_' + topBot[1] + '_' + topBot[2];
    }
    if (/^tp\d*$/.test(raw) || raw.startsWith('top_pos')) return 'bb:rail_top_pos';
    if (/^tn\d*$/.test(raw) || raw.startsWith('top_neg')) return 'bb:rail_top_neg';
    if (/^bp\d*$/.test(raw) || raw.startsWith('bot_pos')) return 'bb:rail_bot_pos';
    if (/^bn\d*$/.test(raw) || raw.startsWith('bot_neg')) return 'bb:rail_bot_neg';
    return 'bb:' + String(pinId || '').trim();
  }

  function normalizeTerminalKey(partId, pinId, breadboardEnabled) {
    const pid = String(partId || '').trim();
    const pin = String(pinId || '').trim();
    if (!pid) return '';
    if (pid.toLowerCase() === 'uno') return normalizeUnoPin(pin);
    if (pid.toLowerCase() === 'bb' && breadboardEnabled !== false) return normalizeBreadboardPin(pin);
    return pid + ':' + pin;
  }

  function parseEndpoint(ep, breadboardEnabled) {
    if (!ep) return { rawKey: '', canonKey: '' };
    if (typeof ep === 'string') {
      const s = ep.trim();
      if (s.includes(':')) {
        const idx = s.indexOf(':');
        const pId = s.slice(0, idx);
        const pin = s.slice(idx + 1);
        return {
          rawKey: pId + ':' + pin,
          canonKey: normalizeTerminalKey(pId, pin, breadboardEnabled)
        };
      }
      return {
        rawKey: 'uno:' + s,
        canonKey: normalizeUnoPin(s)
      };
    }
    const partId = ep.partId !== undefined ? String(ep.partId) : 'uno';
    const pinId = ep.pinId !== undefined ? String(ep.pinId) : '';
    const rawKey = partId + ':' + pinId;
    const canonKey = normalizeTerminalKey(partId, pinId, breadboardEnabled);
    return { rawKey, canonKey };
  }

  /* ---------- Disjoint-Set (Union-Find) ---------- */
  function createUnionFind() {
    const parent = Object.create(null);
    const rank = Object.create(null);
    const canonSet = new Set();

    function add(key, isCanon) {
      if (!key) return;
      if (parent[key] === undefined) {
        parent[key] = key;
        rank[key] = 0;
      }
      if (isCanon) canonSet.add(key);
    }

    function find(x) {
      add(x, false);
      let root = x;
      while (parent[root] !== root) root = parent[root];
      let cur = x;
      while (cur !== root) {
        const next = parent[cur];
        parent[cur] = root;
        cur = next;
      }
      return root;
    }

    function union(a, b) {
      if (!a || !b) return;
      const ra = find(a);
      const rb = find(b);
      if (ra === rb) return;
      if (rank[ra] < rank[rb]) {
        parent[ra] = rb;
      } else if (rank[ra] > rank[rb]) {
        parent[rb] = ra;
      } else {
        parent[rb] = ra;
        rank[ra] += 1;
      }
    }

    return { add, find, union, parent, canonSet };
  }

  function createInitialPartState(part) {
    const type = canonicalType(part.type);
    const props = part.props || {};
    if (type === 'capacitor') {
      return {
        vCap: Number(part.state && part.state.vCap) || 0,
        currentMa: 0,
        capacitanceUf: Number(props.capacitanceUf) || 100,
        reversePolarity: false,
        overVoltage: false
      };
    }
    if (type === 'dc_supply') {
      const vInit = clamp(parseNumProp(props.voltage, 12), 0, 30);
      return {
        mode: 'CV',
        hitCC: false,
        voltageV: props.enabled === false ? 0 : vInit,
        currentMa: 0,
        powerW: 0,
        enabled: props.enabled !== false
      };
    }
    if (type === 'sig_gen') {
      const offV = parseNumProp(props.offsetV, 2.5);
      return {
        waveform: props.waveform || 'sine',
        freqHz: parseNumProp(props.freqHz, 100),
        vpp: parseNumProp(props.vpp, 5),
        offsetV: offV,
        dutyPct: parseNumProp(props.dutyPct, 50),
        enabled: props.enabled !== false,
        instantV: offV
      };
    }
    if (type === 'led') {
      return { iMa: 0, brightness: 0, overcurrent: false, voltageDropV: 0 };
    }
    if (type === 'rgb_led') {
      return { rMa: 0, gMa: 0, bMa: 0, rBrightness: 0, gBrightness: 0, bBrightness: 0, overcurrent: false };
    }
    if (type === 'mosfet_n') {
      return {
        conducting: false,
        vgs: 0,
        vds: 0,
        drainCurrentMa: 0,
        dutyAvg: 0,
        flybackProtected: false,
        flybackWarning: false
      };
    }
    if (type === 'a4988') {
      return { steps: 0, dir: 1, enabled: true, prevStepHigh: false };
    }
    if (type === 'uln2003') {
      return { coils: [0, 0, 0, 0], angle: 0 };
    }
    if (type === 'relay5v') {
      return { energized: false, activeLow: !!props.activeLow };
    }
    return Object.assign({}, part.state || {});
  }

  function createCircuitState(parts, wires, breadboardEnabled) {
    const bbEnabled = breadboardEnabled !== false;
    const normParts = (Array.isArray(parts) ? parts : []).map((rawPart, idx) => {
      const cType = canonicalType(rawPart.type);
      const def = getCatalogDef(cType);
      const defaultProps = def && def.defaultProps ? def.defaultProps : {};
      const mergedProps = Object.assign({}, defaultProps, rawPart.props || {});
      // Allow legacy part.color / part.pin / part.pins to carry through cleanly
      if (rawPart.color && !rawPart.props?.color && cType === 'led') {
        mergedProps.color = rawPart.color;
      }
      return {
        id: String(rawPart.id || (cType + '_' + idx)),
        type: cType,
        rawType: rawPart.type,
        x: Number(rawPart.x) || 0,
        y: Number(rawPart.y) || 0,
        rotation: Number(rawPart.rotation) || 0,
        props: mergedProps,
        pinNets: rawPart.pinNets || null,
        breadboardPins: rawPart.breadboardPins || null,
        state: createInitialPartState({ type: cType, props: mergedProps, state: rawPart.state })
      };
    });

    const normWires = Array.isArray(wires) ? wires.slice() : [];
    const uf = createUnionFind();

    // Register canonical UNO pins
    const unoKeys = ['uno:GND', 'uno:5V', 'uno:3.3V', 'uno:VIN'];
    for (let i = 0; i <= 13; i++) unoKeys.push('uno:D' + i);
    for (let i = 0; i <= 5; i++) unoKeys.push('uno:A' + i);
    unoKeys.forEach((k) => uf.add(k, true));

    // Map UNO aliases to canonical keys
    uf.union('uno:GND', 'uno:GND1');
    uf.union('uno:GND', 'uno:GND2');
    uf.union('uno:GND', 'uno:GND3');
    for (let i = 0; i <= 13; i++) uf.union('uno:D' + i, 'uno:' + i);
    for (let i = 0; i <= 5; i++) {
      uf.union('uno:A' + i, 'uno:' + (14 + i));
      uf.union('uno:A' + i, 'uno:D' + (14 + i));
    }

    // Register component pins, internal static bridges, and breadboard mountings
    normParts.forEach((part) => {
      const def = getCatalogDef(part.type);
      if (def && Array.isArray(def.pins)) {
        def.pins.forEach((pin) => {
          uf.add(part.id + ':' + pin.id, true);
        });
      }
      if (part.type === 'pushbutton') {
        uf.add(part.id + ':a1', true);
        uf.add(part.id + ':a2', true);
        uf.add(part.id + ':b1', true);
        uf.add(part.id + ':b2', true);
        uf.union(part.id + ':a1', part.id + ':a2');
        uf.union(part.id + ':b1', part.id + ':b2');
      }
      const mountMap = part.pinNets || part.breadboardPins;
      if (mountMap && typeof mountMap === 'object') {
        Object.keys(mountMap).forEach((pinId) => {
          const target = mountMap[pinId];
          if (!target) return;
          const pKey = part.id + ':' + pinId;
          uf.add(pKey, true);
          const targetStr = String(target).trim();
          const ep = targetStr.includes(':')
            ? parseEndpoint(targetStr, bbEnabled)
            : parseEndpoint({ partId: 'bb', pinId: targetStr }, bbEnabled);
          if (ep.canonKey) {
            uf.add(ep.canonKey, true);
            uf.union(pKey, ep.canonKey);
            if (ep.rawKey && ep.rawKey !== ep.canonKey) {
              uf.add(ep.rawKey, false);
              uf.union(ep.rawKey, ep.canonKey);
            }
          }
        });
      }
    });

    // Union wires
    normWires.forEach((wire) => {
      if (!wire) return;
      const fromEp = parseEndpoint(wire.from, bbEnabled);
      const toEp = parseEndpoint(wire.to, bbEnabled);
      if (fromEp.canonKey) {
        uf.add(fromEp.canonKey, true);
        if (fromEp.rawKey && fromEp.rawKey !== fromEp.canonKey) {
          uf.add(fromEp.rawKey, false);
          uf.union(fromEp.rawKey, fromEp.canonKey);
        }
      }
      if (toEp.canonKey) {
        uf.add(toEp.canonKey, true);
        if (toEp.rawKey && toEp.rawKey !== toEp.canonKey) {
          uf.add(toEp.rawKey, false);
          uf.union(toEp.rawKey, toEp.canonKey);
        }
      }
      if (fromEp.canonKey && toEp.canonKey) {
        uf.union(fromEp.canonKey, toEp.canonKey);
      }
    });

    // Assign compact integer net IDs
    const rootToId = Object.create(null);
    const netMap = Object.create(null);
    const nets = Object.create(null);
    let nextNetId = 0;

    Object.keys(uf.parent).forEach((key) => {
      const root = uf.find(key);
      if (rootToId[root] === undefined) {
        rootToId[root] = nextNetId;
        nets[nextNetId] = [];
        nextNetId += 1;
      }
      const nid = rootToId[root];
      netMap[key] = nid;
      if (uf.canonSet.has(key)) {
        nets[nid].push(key);
      }
    });

    const nodeVoltage = Object.create(null);
    const nodeImpedance = Object.create(null);
    for (let i = 0; i < nextNetId; i++) {
      nodeVoltage[i] = 0;
      nodeImpedance[i] = 1 / G_MIN;
    }

    const partStates = Object.create(null);
    normParts.forEach((p) => {
      partStates[p.id] = p.state;
    });

    // Precompute external connectivity per UNO pin (0..19)
    const unoExternalConnected = new Array(20).fill(false);
    for (let p = 0; p < 20; p++) {
      const key = p < 14 ? 'uno:D' + p : 'uno:A' + (p - 14);
      const nid = netMap[key];
      if (nid !== undefined && nets[nid] && nets[nid].length > 1) {
        unoExternalConnected[p] = true;
      }
    }

    return {
      netMap,
      nets,
      netCount: nextNetId,
      nodeVoltage,
      nodeImpedance,
      partStates,
      scopeBuffer: [],
      metrics: {
        subSteps: 0,
        lastDtSec: 0,
        solveCount: 0
      },
      parts: normParts,
      wires: normWires,
      breadboardEnabled: bbEnabled,
      simTimeSec: 0,
      lastScopeFrame: null,
      _unoExternalConnected: unoExternalConnected,
      _lastMcuSnapshot: null
    };
  }

  /* ---------- Dense Linear Solver (Gaussian Elimination with Partial Pivoting) ---------- */
  function solveLinearSystem(A, b, n) {
    if (n <= 0) return new Float64Array(0);
    // Work on flat copies so callers can reuse templates safely
    const M = new Float64Array(n * n);
    const rhs = new Float64Array(n);
    M.set(A);
    rhs.set(b);

    for (let col = 0; col < n; col++) {
      let pivotRow = col;
      let maxAbs = Math.abs(M[col * n + col]);
      for (let row = col + 1; row < n; row++) {
        const val = Math.abs(M[row * n + col]);
        if (val > maxAbs) {
          maxAbs = val;
          pivotRow = row;
        }
      }
      if (pivotRow !== col) {
        const off1 = col * n;
        const off2 = pivotRow * n;
        for (let k = col; k < n; k++) {
          const tmp = M[off1 + k];
          M[off1 + k] = M[off2 + k];
          M[off2 + k] = tmp;
        }
        const tmpB = rhs[col];
        rhs[col] = rhs[pivotRow];
        rhs[pivotRow] = tmpB;
      }

      const diag = M[col * n + col];
      if (Math.abs(diag) < 1e-18) continue;

      const invDiag = 1.0 / diag;
      const colOff = col * n;
      for (let row = col + 1; row < n; row++) {
        const rowOff = row * n;
        const factor = M[rowOff + col] * invDiag;
        if (factor === 0) continue;
        M[rowOff + col] = 0;
        for (let k = col + 1; k < n; k++) {
          M[rowOff + k] -= factor * M[colOff + k];
        }
        rhs[row] -= factor * rhs[col];
      }
    }

    const x = new Float64Array(n);
    for (let row = n - 1; row >= 0; row--) {
      let sum = rhs[row];
      const rowOff = row * n;
      for (let col = row + 1; col < n; col++) {
        sum -= M[rowOff + col] * x[col];
      }
      const diag = M[rowOff + row];
      x[row] = Math.abs(diag) > 1e-18 ? sum / diag : 0;
    }
    return x;
  }

  function stampConductance(A, n, n1, n2, g) {
    if (n1 === n2 || g === 0) return;
    if (n1 !== undefined && n1 >= 0) A[n1 * n + n1] += g;
    if (n2 !== undefined && n2 >= 0) A[n2 * n + n2] += g;
    if (n1 !== undefined && n1 >= 0 && n2 !== undefined && n2 >= 0) {
      A[n1 * n + n2] -= g;
      A[n2 * n + n1] -= g;
    }
  }

  function stampVoltageSource(A, b, n, nPos, nNeg, vSrc, rSrc) {
    if (nPos === undefined || nPos < 0) return;
    const g = 1.0 / Math.max(1e-4, rSrc);
    if (nNeg === undefined || nNeg < 0) {
      A[nPos * n + nPos] += g;
      b[nPos] += vSrc * g;
    } else if (nPos !== nNeg) {
      stampConductance(A, n, nPos, nNeg, g);
      const iEq = vSrc * g;
      b[nPos] += iEq;
      b[nNeg] -= iEq;
    }
  }

  function evalSigGen(props, tSec) {
    if (props.enabled === false) return 0;
    const freq = Math.max(0.01, parseNumProp(props.freqHz, 100));
    const vpp = parseNumProp(props.vpp, 5.0);
    const offset = parseNumProp(props.offsetV, 0);
    const duty = clamp(parseNumProp(props.dutyPct, 50) / 100, 0.05, 0.95);
    const amp = vpp * 0.5;
    const rawPhase = tSec * freq;
    const phase = ((rawPhase % 1) + 1) % 1;
    const wf = String(props.waveform || 'sine').toLowerCase();
    if (wf === 'square') {
      return offset + (phase < duty ? amp : -amp);
    }
    if (wf === 'triangle') {
      return offset + amp * (phase < 0.5 ? (4 * phase - 1) : (3 - 4 * phase));
    }
    if (wf === 'sawtooth') {
      return offset + amp * (2 * phase - 1);
    }
    return offset + amp * Math.sin(2 * Math.PI * phase);
  }

  function getPartNet(circuit, partId, pinId) {
    const nid = circuit.netMap[partId + ':' + pinId];
    return nid !== undefined ? nid : -1;
  }

  function getLedVf(part) {
    const props = part.props || {};
    if (props.vf !== undefined && props.vf !== null && props.vf !== '' && !isNaN(Number(props.vf))) {
      // If user left default 2.0 while changing color to blue/green/white without updating vf
      const color = String(props.color || 'red').toLowerCase();
      const numVf = Number(props.vf);
      if (numVf === 2.0 && color !== 'red' && LED_VF[color] !== undefined) {
        return LED_VF[color];
      }
      return numVf;
    }
    return LED_VF[String(props.color || 'red').toLowerCase()] || 2.0;
  }

  function detectFlybackProtection(circuit, mosfetPart) {
    const drainNet = getPartNet(circuit, mosfetPart.id, 'd');
    if (drainNet < 0) return { hasInductiveLoad: false, protectedByDiode: false };

    let hasInductiveLoad = false;
    let protectedByDiode = false;

    const inductiveCandidates = [];
    circuit.parts.forEach((p) => {
      if (!INDUCTIVE_LOAD_TYPES.has(p.type)) return;
      if (p.type === 'fan12v' || p.type === 'dcmotor') {
        const nPos = getPartNet(circuit, p.id, 'pos');
        const nNeg = getPartNet(circuit, p.id, 'neg');
        if (nNeg === drainNet && nPos >= 0 && nPos !== drainNet) {
          inductiveCandidates.push({ switched: nNeg, supply: nPos });
        } else if (nPos === drainNet && nNeg >= 0 && nNeg !== drainNet) {
          inductiveCandidates.push({ switched: nPos, supply: nNeg });
        }
      } else if (p.type === 'relay5v') {
        const nVcc = getPartNet(circuit, p.id, 'vcc');
        const nGnd = getPartNet(circuit, p.id, 'gnd');
        if (nGnd === drainNet && nVcc >= 0) {
          inductiveCandidates.push({ switched: nGnd, supply: nVcc });
        }
      } else {
        const netsOfPart = circuit.nets;
        // Check if any pin of inductive load touches drainNet
        const def = getCatalogDef(p.type);
        const pins = def && def.pins ? def.pins : [];
        const touched = pins.some((pin) => getPartNet(circuit, p.id, pin.id) === drainNet);
        if (touched) {
          const other = pins.map((pin) => getPartNet(circuit, p.id, pin.id)).find((nid) => nid >= 0 && nid !== drainNet);
          if (other !== undefined && netsOfPart[other]) {
            inductiveCandidates.push({ switched: drainNet, supply: other });
          }
        }
      }
    });

    if (inductiveCandidates.length > 0) {
      hasInductiveLoad = true;
      protectedByDiode = inductiveCandidates.some((cand) =>
        circuit.parts.some((d) => {
          if (d.type !== 'diode') return false;
          const na = getPartNet(circuit, d.id, 'a');
          const nk = getPartNet(circuit, d.id, 'k');
          return na === cand.switched && nk === cand.supply;
        })
      );
    }

    return { hasInductiveLoad, protectedByDiode };
  }

  /* ---------- Core Sub-Step Matrix Assembler & Solver ---------- */
  function solveSubStep(circuit, mcuState, envState, tSub, dtSub, prevVoltages, dcSupplyModes, diodeStates, capOverrides, includeCaps, pwmStepCtx, mosfetVgsOverrides, capEsrMap) {
    const n = circuit.netCount;
    const A = new Float64Array(n * n);
    const b = new Float64Array(n);
    const refSeeds = new Uint8Array(n);
    const mosfetRdsOut = Object.create(null);

    // G_min bleed to 0V reference on every net for singularity immunity
    for (let i = 0; i < n; i++) {
      A[i * n + i] += G_MIN;
    }

    const gndNet = circuit.netMap['uno:GND'];
    const v5Net = circuit.netMap['uno:5V'];
    const v33Net = circuit.netMap['uno:3.3V'];

    // Reference UNO GND to 0V
    if (gndNet !== undefined) {
      A[gndNet * n + gndNet] += 1000.0;
      refSeeds[gndNet] = 1;
    }
    if (v5Net !== undefined) {
      stampVoltageSource(A, b, n, v5Net, gndNet, 5.0, 0.005);
      refSeeds[v5Net] = 1;
    }
    if (v33Net !== undefined) {
      stampVoltageSource(A, b, n, v33Net, gndNet, 3.3, 0.005);
      refSeeds[v33Net] = 1;
    }

    // MCU Digital & Analog Pin Drivers
    if (mcuState) {
      const pinModes = mcuState.pinMode || [];
      const digitalOut = mcuState.digitalOut || [];
      const pwmOut = mcuState.pwmOut || [];
      for (let p = 0; p < 20; p++) {
        const key = p < 14 ? 'uno:D' + p : 'uno:A' + (p - 14);
        const pNet = circuit.netMap[key];
        if (pNet === undefined) continue;
        const mode = pinModes[p] || 'INPUT';
        if (mode === 'OUTPUT') {
          let vPin;
          const pwmVal = pwmOut[p];
          if (pwmVal !== undefined && pwmVal >= 0) {
            const duty = clamp(pwmVal / 255, 0, 1);
            const freq = (p === 5 || p === 6) ? 980 : 490;
            if (pwmStepCtx && pwmStepCtx.dtSub * freq > 0.1) {
              if (duty <= 0) {
                vPin = 0.0;
              } else if (duty >= 1) {
                vPin = 5.0;
              } else {
                const stepIdx = pwmStepCtx.base + pwmStepCtx.idx;
                const on = Math.floor((stepIdx + 1) * duty) > Math.floor(stepIdx * duty);
                vPin = on ? 5.0 : 0.0;
              }
            } else {
              const phase = ((tSub * freq) % 1 + 1) % 1;
              vPin = phase < duty ? 5.0 : 0.0;
            }
          } else {
            vPin = digitalOut[p] ? 5.0 : 0.0;
          }
          stampVoltageSource(A, b, n, pNet, gndNet, vPin, 0.01);
          refSeeds[pNet] = 1;
        } else if (mode === 'INPUT_PULLUP') {
          if (v5Net !== undefined) {
            stampConductance(A, n, pNet, v5Net, 1.0 / 35000.0);
          } else {
            stampVoltageSource(A, b, n, pNet, gndNet, 5.0, 35000.0);
          }
          refSeeds[pNet] = 1;
        }
      }
    }

    const vPrev = prevVoltages || new Float64Array(n);

    // Stamp components
    circuit.parts.forEach((part) => {
      const props = part.props || {};
      const type = part.type;

      if (type === 'resistor') {
        const nA = getPartNet(circuit, part.id, 'a');
        const nB = getPartNet(circuit, part.id, 'b');
        const r = Math.max(0.1, parseNumProp(props.resistanceOhm, 220));
        stampConductance(A, n, nA, nB, 1.0 / r);
      } else if (type === 'pushbutton') {
        const nA1 = getPartNet(circuit, part.id, 'a1');
        const nB1 = getPartNet(circuit, part.id, 'b1');
        const pressed = Boolean(props.pressed || (props.bindEnv && envState && envState.buttonPressed) || (props.latched && part.state && part.state.pressed));
        const r = pressed ? 0.05 : 1e9;
        stampConductance(A, n, nA1, nB1, 1.0 / r);
      } else if (type === 'slide_switch') {
        const nCom = getPartNet(circuit, part.id, 'com');
        const nP1 = getPartNet(circuit, part.id, 'p1');
        const nP2 = getPartNet(circuit, part.id, 'p2');
        const posA = String(props.position || 'A').toUpperCase() === 'A';
        stampConductance(A, n, nCom, nP1, 1.0 / (posA ? 0.05 : 1e9));
        stampConductance(A, n, nCom, nP2, 1.0 / (posA ? 1e9 : 0.05));
      } else if (type === 'potentiometer') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nWiper = getPartNet(circuit, part.id, 'wiper');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const rTot = Math.max(10, parseNumProp(props.resistanceOhm, 10000));
        const rawAlpha = (props.bindEnv && envState && envState.potVal !== undefined)
          ? (parseNumProp(envState.potVal, 560) / 1023)
          : (parseNumProp(props.valuePct, 55) / 100);
        const alpha = clamp(rawAlpha, 0.001, 0.999);
        const rTop = (1 - alpha) * rTot;
        const rBot = alpha * rTot;
        stampConductance(A, n, nVcc, nWiper, 1.0 / rTop);
        stampConductance(A, n, nWiper, nGnd, 1.0 / rBot);
      } else if (type === 'ldr') {
        const nA = getPartNet(circuit, part.id, 'a');
        const nB = getPartNet(circuit, part.id, 'b');
        const lightPct = clamp(
          (props.bindEnv && envState && envState.lightPct !== undefined)
            ? parseNumProp(envState.lightPct, 72)
            : parseNumProp(props.lightPct, 72),
          0,
          100
        );
        const rLdr = 1000.0 * Math.pow(1000.0, 1.0 - lightPct / 100.0);
        stampConductance(A, n, nA, nB, 1.0 / rLdr);
      } else if (type === 'buzzer') {
        const nPos = getPartNet(circuit, part.id, 'pos');
        const nNeg = getPartNet(circuit, part.id, 'neg');
        stampConductance(A, n, nPos, nNeg, 1.0 / 1000.0);
      } else if (type === 'dc_supply') {
        if (props.enabled === false) return;
        const nPos = getPartNet(circuit, part.id, 'pos');
        const nNeg = getPartNet(circuit, part.id, 'neg');
        if (nPos < 0 || nNeg < 0 || nPos === nNeg) return;
        const vSet = clamp(parseNumProp(props.voltage, 12.0), 0, 30);
        const iLim = Math.max(0.01, parseNumProp(props.currentLimit, 2.0));
        const mode = (dcSupplyModes && dcSupplyModes[part.id]) || 'CV';
        if (mode === 'CC') {
          b[nPos] += iLim;
          b[nNeg] -= iLim;
          // Small bleed across supply terminals in CC mode so isolated supply stays bounded
          stampConductance(A, n, nPos, nNeg, 1e-6);
        } else {
          stampVoltageSource(A, b, n, nPos, nNeg, vSet, 0.01);
        }
      } else if (type === 'sig_gen') {
        if (props.enabled === false) return;
        const nOut = getPartNet(circuit, part.id, 'out');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const vSig = evalSigGen(props, tSub);
        stampVoltageSource(A, b, n, nOut, nGnd, vSig, 0.01);
        if (nOut >= 0 && nGnd < 0) refSeeds[nOut] = 1;
      } else if (type === 'led') {
        const nA = getPartNet(circuit, part.id, 'anode');
        const nK = getPartNet(circuit, part.id, 'cathode');
        if (nA < 0 || nK < 0 || nA === nK) return;
        const vf = getLedVf(part);
        const isOn = diodeStates ? Boolean(diodeStates[part.id]) : (vPrev[nA] - vPrev[nK] > vf);
        if (isOn) {
          const gOn = 1.0 / 2.0;
          stampConductance(A, n, nA, nK, gOn);
          const iEq = vf * gOn;
          b[nA] += iEq;
          b[nK] -= iEq;
        } else {
          stampConductance(A, n, nA, nK, 1e-9);
        }
      } else if (type === 'rgb_led') {
        const nCom = getPartNet(circuit, part.id, 'common');
        if (nCom < 0) return;
        const isAnode = String(props.commonType || 'cathode').toLowerCase() === 'anode';
        ['r', 'g', 'b'].forEach((ch) => {
          const nCh = getPartNet(circuit, part.id, ch);
          if (nCh < 0 || nCh === nCom) return;
          const nA = isAnode ? nCom : nCh;
          const nK = isAnode ? nCh : nCom;
          const vf = RGB_VF[ch];
          const key = part.id + ':' + ch;
          const isOn = diodeStates ? Boolean(diodeStates[key]) : (vPrev[nA] - vPrev[nK] > vf);
          if (isOn) {
            const gOn = 1.0 / 2.0;
            stampConductance(A, n, nA, nK, gOn);
            const iEq = vf * gOn;
            b[nA] += iEq;
            b[nK] -= iEq;
          } else {
            stampConductance(A, n, nA, nK, 1e-9);
          }
        });
      } else if (type === 'diode') {
        const nA = getPartNet(circuit, part.id, 'a');
        const nK = getPartNet(circuit, part.id, 'k');
        if (nA < 0 || nK < 0 || nA === nK) return;
        const vf = Math.max(0.05, parseNumProp(props.vf, 0.7));
        const isOn = diodeStates ? Boolean(diodeStates[part.id]) : (vPrev[nA] - vPrev[nK] > vf);
        if (isOn) {
          const gOn = 1.0 / 1.0;
          stampConductance(A, n, nA, nK, gOn);
          const iEq = vf * gOn;
          b[nA] += iEq;
          b[nK] -= iEq;
        } else {
          stampConductance(A, n, nA, nK, 1e-9);
        }
      } else if (type === 'mosfet_n') {
        const nG = getPartNet(circuit, part.id, 'g');
        const nD = getPartNet(circuit, part.id, 'd');
        const nS = getPartNet(circuit, part.id, 's');
        const vG = nG >= 0 ? vPrev[nG] : 0;
        const vS = nS >= 0 ? vPrev[nS] : 0;
        const vgs = (mosfetVgsOverrides && mosfetVgsOverrides[part.id] !== undefined)
          ? mosfetVgsOverrides[part.id]
          : (vG - vS);
        const vth = parseNumProp(props.vth, 2.5);
        const rdsOn = Math.max(0.005, parseNumProp(props.rdsOn, 0.02));
        const rDs = computeMosfetRds(vgs, vth, rdsOn);
        mosfetRdsOut[part.id] = rDs;
        stampConductance(A, n, nD, nS, 1.0 / rDs);
        stampConductance(A, n, nG, nS, 1e-9);
      } else if (type === 'fan12v' || type === 'dcmotor') {
        const nPos = getPartNet(circuit, part.id, 'pos');
        const nNeg = getPartNet(circuit, part.id, 'neg');
        const defR = type === 'fan12v' ? 60 : 12;
        const rawR = parseNumProp(props.resistanceOhm, defR);
        const rLoad = Math.max(1.0, rawR > 0 ? rawR : defR);
        stampConductance(A, n, nPos, nNeg, 1.0 / rLoad);
      } else if (type === 'lamp230v') {
        const nL = getPartNet(circuit, part.id, 'l');
        const nN = getPartNet(circuit, part.id, 'n');
        stampConductance(A, n, nL, nN, 1.0 / 500.0);
      } else if (type === 'relay5v') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nIn = getPartNet(circuit, part.id, 'in');
        const nCom = getPartNet(circuit, part.id, 'com');
        const nNo = getPartNet(circuit, part.id, 'no');
        const nNc = getPartNet(circuit, part.id, 'nc');
        const vVcc = nVcc >= 0 ? vPrev[nVcc] : 0;
        const vGnd = nGnd >= 0 ? vPrev[nGnd] : 0;
        const vIn = nIn >= 0 ? vPrev[nIn] : 0;
        const powered = (vVcc - vGnd) >= 3.5;
        const rawTrig = parseNumProp(props.triggerV, 3.0);
        const trigV = rawTrig > 0 ? rawTrig : 3.0;
        const activeLow = Boolean(props.activeLow);
        const energized = powered && (activeLow ? (vIn - vGnd) < 1.5 : (vIn - vGnd) >= trigV);
        stampConductance(A, n, nCom, nNo, 1.0 / (energized ? 0.05 : 1e9));
        stampConductance(A, n, nCom, nNc, 1.0 / (energized ? 1e9 : 0.05));
      } else if (type === 'tmp36') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nOut = getPartNet(circuit, part.id, 'out');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const vVcc = nVcc >= 0 ? vPrev[nVcc] : 0;
        const vGnd = nGnd >= 0 ? vPrev[nGnd] : 0;
        if (vVcc - vGnd >= 2.7) {
          const tempC = (props.bindEnv && envState && envState.tempC !== undefined)
            ? parseNumProp(envState.tempC, 29.0)
            : parseNumProp(props.tempC, 29.0);
          const vOut = clamp(0.5 + 0.01 * tempC, 0.05, 2.0);
          stampVoltageSource(A, b, n, nOut, nGnd, vOut, 50.0);
        }
      } else if (type === 'mq2') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nA0 = getPartNet(circuit, part.id, 'a0');
        const nD0 = getPartNet(circuit, part.id, 'd0');
        const vVcc = nVcc >= 0 ? vPrev[nVcc] : 0;
        const vGnd = nGnd >= 0 ? vPrev[nGnd] : 0;
        if (vVcc - vGnd >= 4.0) {
          const gasPpm = (props.bindEnv && envState && envState.gasPpm !== undefined)
            ? parseNumProp(envState.gasPpm, 160)
            : parseNumProp(props.gasPpm, 160);
          const thresh = parseNumProp(props.thresholdPpm, 420);
          const vA0 = 5.0 * clamp((gasPpm - 50) / 850, 0, 1);
          const vD0 = gasPpm > thresh ? 5.0 : 0.0;
          stampVoltageSource(A, b, n, nA0, nGnd, vA0, 100.0);
          stampVoltageSource(A, b, n, nD0, nGnd, vD0, 100.0);
        }
      } else if (type === 'pir') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nOut = getPartNet(circuit, part.id, 'out');
        const vVcc = nVcc >= 0 ? vPrev[nVcc] : 0;
        const vGnd = nGnd >= 0 ? vPrev[nGnd] : 0;
        if (vVcc - vGnd >= 4.0) {
          const motion = (props.bindEnv && envState) ? Boolean(envState.pirMotion) : Boolean(props.motion);
          stampVoltageSource(A, b, n, nOut, nGnd, motion ? 3.3 : 0.0, 100.0);
        }
      } else if (type === 'l298n') {
        const nVcc12 = getPartNet(circuit, part.id, 'vcc12');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nEna = getPartNet(circuit, part.id, 'ena');
        const nIn1 = getPartNet(circuit, part.id, 'in1');
        const nIn2 = getPartNet(circuit, part.id, 'in2');
        const nEnb = getPartNet(circuit, part.id, 'enb');
        const nIn3 = getPartNet(circuit, part.id, 'in3');
        const nIn4 = getPartNet(circuit, part.id, 'in4');
        const nOut1 = getPartNet(circuit, part.id, 'out1');
        const nOut2 = getPartNet(circuit, part.id, 'out2');
        const nOut3 = getPartNet(circuit, part.id, 'out3');
        const nOut4 = getPartNet(circuit, part.id, 'out4');
        const vGnd = nGnd >= 0 ? vPrev[nGnd] : 0;
        const vSup = (nVcc12 >= 0 && vPrev[nVcc12] - vGnd > 1.0)
          ? (vPrev[nVcc12] - vGnd)
          : (Number(props.supplyV) || 12.0);
        const enaOn = nEna >= 0 && (vPrev[nEna] - vGnd) >= 2.5;
        const in1Hi = nIn1 >= 0 && (vPrev[nIn1] - vGnd) >= 2.5;
        const in2Hi = nIn2 >= 0 && (vPrev[nIn2] - vGnd) >= 2.5;
        if (enaOn && in1Hi !== in2Hi) {
          stampVoltageSource(A, b, n, nOut1, nGnd, in1Hi ? vSup : 0, 1.0);
          stampVoltageSource(A, b, n, nOut2, nGnd, in2Hi ? vSup : 0, 1.0);
        } else {
          stampVoltageSource(A, b, n, nOut1, nGnd, 0, 1.0);
          stampVoltageSource(A, b, n, nOut2, nGnd, 0, 1.0);
        }
        const enbOn = nEnb >= 0 && (vPrev[nEnb] - vGnd) >= 2.5;
        const in3Hi = nIn3 >= 0 && (vPrev[nIn3] - vGnd) >= 2.5;
        const in4Hi = nIn4 >= 0 && (vPrev[nIn4] - vGnd) >= 2.5;
        if (enbOn && in3Hi !== in4Hi) {
          stampVoltageSource(A, b, n, nOut3, nGnd, in3Hi ? vSup : 0, 1.0);
          stampVoltageSource(A, b, n, nOut4, nGnd, in4Hi ? vSup : 0, 1.0);
        } else {
          stampVoltageSource(A, b, n, nOut3, nGnd, 0, 1.0);
          stampVoltageSource(A, b, n, nOut4, nGnd, 0, 1.0);
        }
      } else if (type === 'uln2003') {
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const vGnd = nGnd >= 0 ? vPrev[nGnd] : 0;
        for (let k = 1; k <= 4; k++) {
          const nIn = getPartNet(circuit, part.id, 'in' + k);
          const nOut = getPartNet(circuit, part.id, 'out' + k);
          if (nIn >= 0 && nOut >= 0 && (vPrev[nIn] - vGnd) >= 2.5) {
            stampVoltageSource(A, b, n, nOut, nGnd, 0, 1.0);
          }
        }
      } else if (type === 'capacitor' && includeCaps) {
        const nPos = getPartNet(circuit, part.id, 'pos');
        const nNeg = getPartNet(circuit, part.id, 'neg');
        const vCap = capOverrides && capOverrides[part.id] !== undefined
          ? capOverrides[part.id]
          : (circuit.partStates[part.id] ? circuit.partStates[part.id].vCap : 0);
        if (dtSub > 0) {
          if (nPos >= 0 && nNeg >= 0 && nPos !== nNeg) {
            const cFarads = Math.max(1e-12, (parseNumProp(props.capacitanceUf, 100)) * 1e-6);
            const rEsr = (capEsrMap && capEsrMap[part.id] !== undefined) ? capEsrMap[part.id] : 0.0;
            const gEff = 1.0 / (rEsr + dtSub / cFarads);
            stampConductance(A, n, nPos, nNeg, gEff);
            const iEq = gEff * vCap;
            b[nPos] += iEq;
            b[nNeg] -= iEq;
          }
        } else {
          stampVoltageSource(A, b, n, nPos, nNeg, vCap, 0.05);
        }
      }
    });

    const V = solveLinearSystem(A, b, n);
    return { A, b, V, refSeeds, mosfetRds: mosfetRdsOut };
  }

  function updateNonlinearStates(circuit, V, dcSupplyModes, diodeStates) {
    let changed = false;

    circuit.parts.forEach((part) => {
      const props = part.props || {};
      if (part.type === 'dc_supply' && props.enabled !== false) {
        const nPos = getPartNet(circuit, part.id, 'pos');
        const nNeg = getPartNet(circuit, part.id, 'neg');
        if (nPos < 0 || nNeg < 0 || nPos === nNeg) return;
        const vSet = clamp(parseNumProp(props.voltage, 12.0), 0, 30);
        const iLim = Math.max(0.01, parseNumProp(props.currentLimit, 2.0));
        const vDiff = V[nPos] - V[nNeg];
        const curMode = dcSupplyModes[part.id] || 'CV';
        if (curMode === 'CV') {
          const iOut = (vSet - vDiff) / 0.01;
          if (iOut > iLim + 1e-4) {
            dcSupplyModes[part.id] = 'CC';
            changed = true;
          }
        } else {
          if (vDiff > vSet + 1e-3) {
            dcSupplyModes[part.id] = 'CV';
            changed = true;
          }
        }
      } else if (part.type === 'led') {
        const nA = getPartNet(circuit, part.id, 'anode');
        const nK = getPartNet(circuit, part.id, 'cathode');
        if (nA < 0 || nK < 0 || nA === nK) return;
        const vf = getLedVf(part);
        const dv = V[nA] - V[nK];
        const nextOn = dv > vf;
        if (Boolean(diodeStates[part.id]) !== nextOn) {
          diodeStates[part.id] = nextOn;
          changed = true;
        }
      } else if (part.type === 'rgb_led') {
        const nCom = getPartNet(circuit, part.id, 'common');
        if (nCom < 0) return;
        const isAnode = String(props.commonType || 'cathode').toLowerCase() === 'anode';
        ['r', 'g', 'b'].forEach((ch) => {
          const nCh = getPartNet(circuit, part.id, ch);
          if (nCh < 0 || nCh === nCom) return;
          const nA = isAnode ? nCom : nCh;
          const nK = isAnode ? nCh : nCom;
          const vf = RGB_VF[ch];
          const key = part.id + ':' + ch;
          const nextOn = (V[nA] - V[nK]) > vf;
          if (Boolean(diodeStates[key]) !== nextOn) {
            diodeStates[key] = nextOn;
            changed = true;
          }
        });
      } else if (part.type === 'diode') {
        const nA = getPartNet(circuit, part.id, 'a');
        const nK = getPartNet(circuit, part.id, 'k');
        if (nA < 0 || nK < 0 || nA === nK) return;
        const vf = parseNumProp(props.vf, 0.7);
        const nextOn = (V[nA] - V[nK]) > vf;
        if (Boolean(diodeStates[part.id]) !== nextOn) {
          diodeStates[part.id] = nextOn;
          changed = true;
        }
      }
    });

    return changed;
  }

  function solveInstant(circuit, mcuState, envState, tSub, dtSub, vSeed, capOverrides, skipCapAdvance, pwmStepCtx) {
    const n = circuit.netCount;
    const dcSupplyModes = Object.create(null);
    const diodeStates = Object.create(null);
    let V = vSeed ? new Float64Array(vSeed) : new Float64Array(n);

    const capacitors = circuit.parts.filter((p) => p.type === 'capacitor');
    const mosfets = circuit.parts.filter((p) => p.type === 'mosfet_n');
    const hasCaps = capacitors.length > 0;
    const hasMosfets = mosfets.length > 0;

    // Seed diode states from previous voltage vector to minimize switching flips
    if (vSeed) {
      updateNonlinearStates(circuit, V, dcSupplyModes, diodeStates);
    }

    // Determine minimum ESR (10 ohm) ONLY for unresisted capacitors wired directly across stiff sources
    const capEsrMap = Object.create(null);
    if (hasCaps && !skipCapAdvance && dtSub > 0) {
      const openRes = solveSubStep(
        circuit, mcuState, envState, tSub, dtSub, V, dcSupplyModes, diodeStates,
        capOverrides, false, pwmStepCtx, null, null
      );
      capacitors.forEach((cap) => {
        const nPos = getPartNet(circuit, cap.id, 'pos');
        const nNeg = getPartNet(circuit, cap.id, 'neg');
        if (nPos < 0 || nNeg < 0 || nPos === nNeg) {
          capEsrMap[cap.id] = 0.0;
          return;
        }
        const iTest = new Float64Array(n);
        iTest[nPos] = 1.0;
        iTest[nNeg] = -1.0;
        const vTest = solveLinearSystem(openRes.A, iTest, n);
        const rThExt = vTest[nPos] - vTest[nNeg];
        capEsrMap[cap.id] = (isFinite(rThExt) && rThExt >= 0 && rThExt < 0.5) ? Math.max(0, 10.0 - rThExt) : 0.0;
      });
    }

    // Track per-MOSFET V_GS fixed-point state for single and coupled multi-MOSFET convergence
    const mosfetCount = mosfets.length;
    const mosfetCtrls = Object.create(null);
    const mosfetVgsOverrides = hasMosfets ? Object.create(null) : null;
    const vgsVec = hasMosfets ? new Float64Array(mosfetCount) : null;
    if (hasMosfets) {
      for (let i = 0; i < mosfetCount; i++) {
        const m = mosfets[i];
        const nG = getPartNet(circuit, m.id, 'g');
        const nS = getPartNet(circuit, m.id, 's');
        const vgsSeed = (nG >= 0 ? V[nG] : 0) - (nS >= 0 ? V[nS] : 0);
        const warm = circuit._lastMosfetVgs && circuit._lastMosfetVgs[m.id] !== undefined
          ? circuit._lastMosfetVgs[m.id]
          : vgsSeed;
        vgsVec[i] = warm;
        mosfetCtrls[m.id] = {
          vgs: warm,
          lo: null,
          hi: null,
          converged: false
        };
        mosfetVgsOverrides[m.id] = warm;
      }
    }

    const measureMosfetVgs = (vArr) => {
      const out = new Float64Array(mosfetCount);
      for (let i = 0; i < mosfetCount; i++) {
        const m = mosfets[i];
        const nG = getPartNet(circuit, m.id, 'g');
        const nS = getPartNet(circuit, m.id, 's');
        out[i] = (nG >= 0 ? vArr[nG] : 0) - (nS >= 0 ? vArr[nS] : 0);
      }
      return out;
    };

    const setMosfetOverrides = (vec) => {
      for (let i = 0; i < mosfetCount; i++) {
        mosfetVgsOverrides[mosfets[i].id] = vec[i];
      }
    };

    const maxIter = hasMosfets ? (mosfetCount > 1 ? 48 : 32) : 8;
    let lastRes = null;
    for (let it = 0; it < maxIter; it++) {
      if (hasMosfets) setMosfetOverrides(vgsVec);
      lastRes = solveSubStep(
        circuit, mcuState, envState, tSub, dtSub, V, dcSupplyModes, diodeStates,
        capOverrides, true, pwmStepCtx, mosfetVgsOverrides, capEsrMap
      );
      V = lastRes.V;
      const changed = updateNonlinearStates(circuit, V, dcSupplyModes, diodeStates);
      if (changed && hasMosfets) {
        // Reset MOSFET brackets if a diode or PSU mode flipped
        for (let i = 0; i < mosfetCount; i++) {
          const ctrl = mosfetCtrls[mosfets[i].id];
          ctrl.lo = null;
          ctrl.hi = null;
          ctrl.converged = false;
        }
      }

      let allMosfetsConv = true;
      if (hasMosfets) {
        const vgsMeas = measureMosfetVgs(V);
        const fVec = new Float64Array(mosfetCount);
        let maxErr = 0;
        let norm2 = 0;
        for (let i = 0; i < mosfetCount; i++) {
          const err = vgsMeas[i] - vgsVec[i];
          fVec[i] = err;
          const absErr = Math.abs(err);
          if (absErr > maxErr) maxErr = absErr;
          norm2 += err * err;
          mosfetCtrls[mosfets[i].id].converged = absErr <= 1e-3;
        }
        allMosfetsConv = maxErr <= 1e-3;

        if (!changed && allMosfetsConv && it >= 1) break;

        if (mosfetCount === 1) {
          const m = mosfets[0];
          const ctrl = mosfetCtrls[m.id];
          const err = fVec[0];
          if (Math.abs(err) > 1e-3) {
            const vth = parseNumProp((m.props || {}).vth, 2.5);
            const vLow = vth - 0.05;
            const vHigh = vth + 0.80;
            let nextVgs;
            if ((vgsVec[0] <= vLow && vgsMeas[0] <= vLow) || (vgsVec[0] >= vHigh && vgsMeas[0] >= vHigh)) {
              nextVgs = vgsMeas[0];
            } else {
              if (err > 0) {
                if (ctrl.lo === null || vgsVec[0] > ctrl.lo) ctrl.lo = vgsVec[0];
              } else {
                if (ctrl.hi === null || vgsVec[0] < ctrl.hi) ctrl.hi = vgsVec[0];
              }
              if (ctrl.lo !== null && ctrl.hi !== null) {
                nextVgs = 0.5 * (ctrl.lo + ctrl.hi);
              } else if (err < 0) {
                nextVgs = Math.max(vth - 0.1, Math.min(vgsVec[0] - 0.5, vgsMeas[0]));
                if (nextVgs >= vgsVec[0]) nextVgs = vgsVec[0] - 0.5;
              } else {
                nextVgs = Math.min(vth + 0.9, Math.max(vgsVec[0] + 0.5, vgsMeas[0]));
                if (nextVgs <= vgsVec[0]) nextVgs = vgsVec[0] + 0.5;
              }
            }
            vgsVec[0] = nextVgs;
            ctrl.vgs = nextVgs;
          }
        } else {
          // Coupled multi-MOSFET fixed-point solver:
          // 1) Snap flat-region MOSFETs on the same side, and stop at active band when crossing.
          // 2) Whenever any non-converged MOSFET is inside the active band, compute the M x M
          //    finite-difference Jacobian and take a damped Newton step with backtracking line search.
          let anyInBand = false;
          let anyFlatCross = false;
          const nextCand = new Float64Array(vgsVec);

          for (let i = 0; i < mosfetCount; i++) {
            if (Math.abs(fVec[i]) <= 1e-3) continue;
            const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
            const vLow = vth - 0.05;
            const vHigh = vth + 0.80;
            const cur = vgsVec[i];
            const meas = vgsMeas[i];
            if (cur > vLow - 1e-3 && cur < vHigh + 1e-3) {
              anyInBand = true;
            } else if ((cur <= vLow && meas <= vLow) || (cur >= vHigh && meas >= vHigh)) {
              nextCand[i] = meas;
            } else {
              anyFlatCross = true;
              nextCand[i] = vth + 0.25;
            }
          }

          if (!anyInBand) {
            for (let i = 0; i < mosfetCount; i++) {
              vgsVec[i] = nextCand[i];
              mosfetCtrls[mosfets[i].id].vgs = nextCand[i];
            }
          } else {
            // If another MOSFET is crossing from flat into/across the active band, move it in first
            // and re-evaluate V/vgsMeas on the next iteration before forming the Jacobian.
            if (anyFlatCross) {
              let moved = false;
              for (let i = 0; i < mosfetCount; i++) {
                if (Math.abs(fVec[i]) <= 1e-3) continue;
                const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
                const vLow = vth - 0.05;
                const vHigh = vth + 0.80;
                const cur = vgsVec[i];
                const meas = vgsMeas[i];
                if (cur > vLow - 1e-3 && cur < vHigh + 1e-3) continue;
                if ((cur <= vLow && meas <= vLow) || (cur >= vHigh && meas >= vHigh)) {
                  vgsVec[i] = meas;
                  mosfetCtrls[mosfets[i].id].vgs = meas;
                  moved = true;
                } else if (cur <= vLow && meas > vLow) {
                  vgsVec[i] = meas > vHigh ? (vth + 0.25) : meas;
                  mosfetCtrls[mosfets[i].id].vgs = vgsVec[i];
                  moved = true;
                } else if (cur >= vHigh && meas < vHigh) {
                  vgsVec[i] = meas < vLow ? (vth + 0.25) : meas;
                  mosfetCtrls[mosfets[i].id].vgs = vgsVec[i];
                  moved = true;
                }
              }
              if (moved) continue;
            }

            // Assemble M x M Jacobian J of F(x) = vgsMeas(x) - x
            const J = new Float64Array(mosfetCount * mosfetCount);
            const rhs = new Float64Array(mosfetCount);
            for (let i = 0; i < mosfetCount; i++) {
              J[i * mosfetCount + i] = -1.0;
              rhs[i] = -fVec[i];
            }

            const vPert = new Float64Array(vgsVec);
            for (let j = 0; j < mosfetCount; j++) {
              const vth = parseNumProp((mosfets[j].props || {}).vth, 2.5);
              const vLow = vth - 0.05;
              const vHigh = vth + 0.80;
              const cur = vgsVec[j];
              if (cur <= vLow - 1e-3 || cur >= vHigh + 1e-3) continue;

              const delta = (cur + 1e-3 < vHigh) ? 1e-3 : -1e-3;
              vPert.set(vgsVec);
              vPert[j] = cur + delta;
              setMosfetOverrides(vPert);
              const pertRes = solveSubStep(
                circuit, mcuState, envState, tSub, dtSub, V, dcSupplyModes, diodeStates,
                capOverrides, true, pwmStepCtx, mosfetVgsOverrides, capEsrMap
              );
              const pertMeas = measureMosfetVgs(pertRes.V);
              for (let i = 0; i < mosfetCount; i++) {
                J[i * mosfetCount + j] = ((pertMeas[i] - vgsMeas[i]) / delta) - (i === j ? 1.0 : 0.0);
              }
            }

            // Check for decoupled active MOSFETs (row i of J is -e_i, i.e., vgsMeas[i] is
            // unaffected by any active MOSFET's R_DS, as in common-source inverter cascades).
            let snappedUncoupled = false;
            for (let i = 0; i < mosfetCount; i++) {
              if (Math.abs(fVec[i]) <= 1e-3) continue;
              const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
              const vLow = vth - 0.05;
              const vHigh = vth + 0.80;
              if (vgsVec[i] > vLow + 0.05 && vgsVec[i] < vHigh - 0.05) {
                let rowCoupling = 0;
                for (let j = 0; j < mosfetCount; j++) {
                  rowCoupling += Math.abs(J[i * mosfetCount + j] + (i === j ? 1.0 : 0.0));
                }
                if (rowCoupling < 1e-4) {
                  vgsVec[i] = vgsMeas[i];
                  mosfetCtrls[mosfets[i].id].vgs = vgsMeas[i];
                  snappedUncoupled = true;
                }
              }
            }
            if (snappedUncoupled) continue;

            let dx = solveLinearSystem(J, rhs, mosfetCount);
            let validDx = true;
            for (let i = 0; i < mosfetCount; i++) {
              if (!isFinite(dx[i])) {
                validDx = false;
                break;
              }
            }
            if (!validDx) {
              dx = new Float64Array(mosfetCount);
              for (let i = 0; i < mosfetCount; i++) dx[i] = 0.25 * fVec[i];
            }

            // Trust-region cap: keep single-step motion of active-band MOSFETs <= 0.18 V
            // so quartic u^4 R_DS stiffness cannot overshoot across the active band.
            let maxBandStep = 0;
            for (let i = 0; i < mosfetCount; i++) {
              const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
              const vLow = vth - 0.05;
              const vHigh = vth + 0.80;
              if (vgsVec[i] > vLow - 1e-3 && vgsVec[i] < vHigh + 1e-3) {
                const absStep = Math.abs(dx[i]);
                if (absStep > maxBandStep) maxBandStep = absStep;
              }
            }
            if (maxBandStep > 0.18) {
              const trScale = 0.18 / maxBandStep;
              for (let i = 0; i < mosfetCount; i++) dx[i] *= trScale;
            }

            // Backtracking line search picking the step with smallest ||F||^2
            let bestAlpha = 0;
            let bestNorm2 = norm2;
            const trial = new Float64Array(mosfetCount);
            const alphas = [1.0, 0.5, 0.25, 0.125, 0.0625, 0.03125, 0.015625];
            for (let aIdx = 0; aIdx < alphas.length; aIdx++) {
              const alpha = alphas[aIdx];
              for (let i = 0; i < mosfetCount; i++) {
                let nextVal = vgsVec[i] + alpha * dx[i];
                const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
                const vLow = vth - 0.05;
                const vHigh = vth + 0.80;
                if ((vgsVec[i] < vLow && nextVal > vHigh) || (vgsVec[i] > vHigh && nextVal < vLow)) {
                  nextVal = vth + 0.25;
                } else if (vgsVec[i] > vLow + 1e-3 && vgsVec[i] < vHigh - 1e-3) {
                  if (nextVal <= vLow) nextVal = vLow + 1e-3;
                  else if (nextVal >= vHigh) nextVal = vHigh - 1e-3;
                }
                trial[i] = nextVal;
              }
              setMosfetOverrides(trial);
              const triRes = solveSubStep(
                circuit, mcuState, envState, tSub, dtSub, V, dcSupplyModes, diodeStates,
                capOverrides, true, pwmStepCtx, mosfetVgsOverrides, capEsrMap
              );
              const triMeas = measureMosfetVgs(triRes.V);
              let triNorm2 = 0;
              for (let i = 0; i < mosfetCount; i++) {
                const e = triMeas[i] - trial[i];
                triNorm2 += e * e;
              }
              if (triNorm2 < bestNorm2) {
                bestNorm2 = triNorm2;
                bestAlpha = alpha;
                if (triNorm2 < norm2 * 0.25) break;
              }
            }

            if (bestAlpha > 0) {
              for (let i = 0; i < mosfetCount; i++) {
                let nextVal = vgsVec[i] + bestAlpha * dx[i];
                const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
                const vLow = vth - 0.05;
                const vHigh = vth + 0.80;
                if ((vgsVec[i] < vLow && nextVal > vHigh) || (vgsVec[i] > vHigh && nextVal < vLow)) {
                  nextVal = vth + 0.25;
                } else if (vgsVec[i] > vLow + 1e-3 && vgsVec[i] < vHigh - 1e-3) {
                  if (nextVal <= vLow) nextVal = vLow + 1e-3;
                  else if (nextVal >= vHigh) nextVal = vHigh - 1e-3;
                }
                vgsVec[i] = nextVal;
                mosfetCtrls[mosfets[i].id].vgs = nextVal;
              }
            } else {
              for (let i = 0; i < mosfetCount; i++) {
                let nextVal = vgsVec[i] + clamp(0.1 * fVec[i], -0.1, 0.1);
                const vth = parseNumProp((mosfets[i].props || {}).vth, 2.5);
                const vLow = vth - 0.05;
                const vHigh = vth + 0.80;
                if ((vgsVec[i] < vLow && nextVal > vHigh) || (vgsVec[i] > vHigh && nextVal < vLow)) {
                  nextVal = vth + 0.25;
                }
                vgsVec[i] = nextVal;
                mosfetCtrls[mosfets[i].id].vgs = nextVal;
              }
            }
          }
        }
      } else {
        if (!changed && it >= 1) break;
      }
    }

    if (hasMosfets) {
      setMosfetOverrides(vgsVec);
      lastRes = solveSubStep(
        circuit, mcuState, envState, tSub, dtSub, V, dcSupplyModes, diodeStates,
        capOverrides, true, pwmStepCtx, mosfetVgsOverrides, capEsrMap
      );
      V = lastRes.V;
      if (!circuit._lastMosfetVgs) circuit._lastMosfetVgs = Object.create(null);
      for (let i = 0; i < mosfetCount; i++) {
        circuit._lastMosfetVgs[mosfets[i].id] = vgsVec[i];
      }
    }

    // Advance capacitor states from Backward-Euler solution when dtSub > 0 and !skipCapAdvance
    if (hasCaps && !skipCapAdvance && dtSub > 0) {
      capacitors.forEach((cap) => {
        const curVCap = capOverrides
          ? (capOverrides[cap.id] || 0)
          : (circuit.partStates[cap.id] ? circuit.partStates[cap.id].vCap : 0);

        const nPos = getPartNet(circuit, cap.id, 'pos');
        const nNeg = getPartNet(circuit, cap.id, 'neg');
        if (nPos < 0 || nNeg < 0 || nPos === nNeg) {
          if (capOverrides) capOverrides[cap.id] = 0;
          else if (circuit.partStates[cap.id]) {
            circuit.partStates[cap.id].vCap = 0;
            circuit.partStates[cap.id].currentMa = 0;
          }
          return;
        }

        const cFarads = Math.max(1e-12, parseNumProp(cap.props.capacitanceUf, 100) * 1e-6);
        const rEsr = capEsrMap[cap.id] !== undefined ? capEsrMap[cap.id] : 0.0;
        const gEff = 1.0 / (rEsr + dtSub / cFarads);
        const vTerm = (V[nPos] || 0) - (V[nNeg] || 0);
        const nextVCap = curVCap + (vTerm - curVCap) / (1.0 + (rEsr * cFarads) / dtSub);
        const iCapMa = gEff * (vTerm - curVCap) * 1000.0;

        if (capOverrides) {
          capOverrides[cap.id] = nextVCap;
        } else if (circuit.partStates[cap.id]) {
          circuit.partStates[cap.id].vCap = nextVCap;
          circuit.partStates[cap.id].currentMa = iCapMa;
        }
      });
    }

    return {
      V,
      A: lastRes ? lastRes.A : null,
      refSeeds: lastRes ? lastRes.refSeeds : null,
      dcSupplyModes,
      diodeStates,
      mosfetRds: lastRes ? lastRes.mosfetRds : Object.create(null)
    };
  }

  function computeNodeImpedances(circuit, A, refSeeds) {
    const n = circuit.netCount;
    if (n <= 0 || !A) return;

    const visited = new Uint8Array(n);
    const queue = [];
    if (refSeeds) {
      for (let i = 0; i < n; i++) {
        if (refSeeds[i]) {
          visited[i] = 1;
          queue.push(i);
        }
      }
    } else {
      const gndNet = circuit.netMap['uno:GND'];
      const v5Net = circuit.netMap['uno:5V'];
      const v33Net = circuit.netMap['uno:3.3V'];
      [gndNet, v5Net, v33Net].forEach((idx) => {
        if (idx !== undefined && idx >= 0 && !visited[idx]) {
          visited[idx] = 1;
          queue.push(idx);
        }
      });
    }

    // BFS over non-open conductances (> 1e-8 S, i.e. < 100 MOhm)
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      const rowOff = u * n;
      for (let v = 0; v < n; v++) {
        if (!visited[v] && v !== u && Math.abs(A[rowOff + v]) > 1e-8) {
          visited[v] = 1;
          queue.push(v);
        }
      }
    }

    // Identify UNO-connected nets for exact driving-point impedance solve
    const unoNetSet = new Set();
    for (let p = 0; p < 20; p++) {
      const key = p < 14 ? 'uno:D' + p : 'uno:A' + (p - 14);
      const nid = circuit.netMap[key];
      if (nid !== undefined) unoNetSet.add(nid);
    }

    for (let i = 0; i < n; i++) {
      if (!visited[i]) {
        circuit.nodeImpedance[i] = 1 / G_MIN;
        continue;
      }
      if (n <= 40 || unoNetSet.has(i)) {
        const rhs = new Float64Array(n);
        rhs[i] = 1.0;
        const vTest = solveLinearSystem(A, rhs, n);
        const rTh = vTest[i];
        circuit.nodeImpedance[i] = (isFinite(rTh) && rTh > 0) ? rTh : (1 / G_MIN);
      } else {
        const diag = A[i * n + i];
        circuit.nodeImpedance[i] = (!isFinite(diag) || diag <= G_MIN * 10) ? (1 / G_MIN) : (1.0 / diag);
      }
    }
  }

  function finalizeTelemetry(circuit, mcuState, envState, accum, subSteps, V, lastA, dcSupplyModes, refSeeds) {
    const n = circuit.netCount;
    for (let i = 0; i < n; i++) {
      circuit.nodeVoltage[i] = Number(V[i]) || 0;
    }
    if (lastA) computeNodeImpedances(circuit, lastA, refSeeds);

    circuit.parts.forEach((part) => {
      const props = part.props || {};
      const st = circuit.partStates[part.id] || (circuit.partStates[part.id] = {});
      const acc = accum[part.id] || {};
      const invN = 1.0 / Math.max(1, subSteps);

      if (part.type === 'resistor') {
        const nA = getPartNet(circuit, part.id, 'a');
        const nB = getPartNet(circuit, part.id, 'b');
        const dv = (nA >= 0 && nB >= 0) ? (V[nA] - V[nB]) : 0;
        const r = Math.max(0.1, parseNumProp(props.resistanceOhm, 220));
        const iMa = (dv / r) * 1000.0;
        st.voltageDropV = dv;
        st.currentMa = iMa;
        st.powerMw = Math.abs(dv * iMa);
      } else if (part.type === 'led') {
        const iAvgMa = (acc.iSumMa || 0) * invN;
        const maxMa = Math.max(1, parseNumProp(props.maxCurrentMa, 40));
        st.iMa = iAvgMa;
        st.brightness = clamp(iAvgMa / 20.0, 0, 1);
        st.overcurrent = iAvgMa > maxMa;
        const nA = getPartNet(circuit, part.id, 'anode');
        const nK = getPartNet(circuit, part.id, 'cathode');
        st.voltageDropV = (nA >= 0 && nK >= 0) ? (V[nA] - V[nK]) : 0;
      } else if (part.type === 'rgb_led') {
        const rMa = (acc.rSumMa || 0) * invN;
        const gMa = (acc.gSumMa || 0) * invN;
        const bMa = (acc.bSumMa || 0) * invN;
        const maxMa = Math.max(1, parseNumProp(props.maxCurrentMa, 40));
        st.rMa = rMa;
        st.gMa = gMa;
        st.bMa = bMa;
        st.rBrightness = clamp(rMa / 20.0, 0, 1);
        st.gBrightness = clamp(gMa / 20.0, 0, 1);
        st.bBrightness = clamp(bMa / 20.0, 0, 1);
        st.overcurrent = Math.max(rMa, gMa, bMa) > maxMa;
      } else if (part.type === 'diode') {
        const nA = getPartNet(circuit, part.id, 'a');
        const nK = getPartNet(circuit, part.id, 'k');
        const dv = (nA >= 0 && nK >= 0) ? (V[nA] - V[nK]) : 0;
        const vf = parseNumProp(props.vf, 0.7);
        const iMa = dv > vf ? ((dv - vf) / 1.0) * 1000.0 : 0;
        st.conducting = dv > vf;
        st.voltageDropV = dv;
        st.currentMa = iMa;
      } else if (part.type === 'capacitor') {
        const vCap = st.vCap || 0;
        const maxV = Math.max(0.1, parseNumProp(props.maxVoltageV, 25));
        st.capacitanceUf = Math.max(1e-6, parseNumProp(props.capacitanceUf, 100));
        st.reversePolarity = Boolean(props.polarized && vCap < -0.5);
        st.overVoltage = Math.abs(vCap) > maxV;
      } else if (part.type === 'pushbutton') {
        st.pressed = Boolean(props.pressed || (props.bindEnv && envState && envState.buttonPressed) || (props.latched && st.pressed));
      } else if (part.type === 'slide_switch') {
        st.position = String(props.position || 'A').toUpperCase();
      } else if (part.type === 'potentiometer') {
        const nW = getPartNet(circuit, part.id, 'wiper');
        st.valuePct = (props.bindEnv && envState && envState.potVal !== undefined)
          ? Math.round((clamp(parseNumProp(envState.potVal, 560), 0, 1023) / 1023) * 100)
          : clamp(parseNumProp(props.valuePct, 55), 0, 100);
        st.wiperVoltageV = nW >= 0 ? V[nW] : 0;
      } else if (part.type === 'ldr') {
        const lightPct = clamp(
          (props.bindEnv && envState && envState.lightPct !== undefined)
            ? parseNumProp(envState.lightPct, 72)
            : parseNumProp(props.lightPct, 72),
          0,
          100
        );
        st.lightPct = lightPct;
        st.resistanceOhm = 1000.0 * Math.pow(1000.0, 1.0 - lightPct / 100.0);
      } else if (part.type === 'mosfet_n') {
        const dutyAvg = (acc.dutySum || 0) * invN;
        const iAvgMa = (acc.iSumMa || 0) * invN;
        const nG = getPartNet(circuit, part.id, 'g');
        const nD = getPartNet(circuit, part.id, 'd');
        const nS = getPartNet(circuit, part.id, 's');
        const vgs = (nG >= 0 ? V[nG] : 0) - (nS >= 0 ? V[nS] : 0);
        const vds = (nD >= 0 ? V[nD] : 0) - (nS >= 0 ? V[nS] : 0);
        const fly = detectFlybackProtection(circuit, part);
        st.vgs = vgs;
        st.vds = vds;
        st.dutyAvg = dutyAvg;
        st.drainCurrentMa = iAvgMa;
        st.conducting = dutyAvg > 0.01;
        st.flybackProtected = fly.protectedByDiode;
        st.flybackWarning = fly.hasInductiveLoad && !fly.protectedByDiode;
      } else if (part.type === 'dc_supply') {
        if (props.enabled === false) {
          st.enabled = false;
          st.mode = 'OFF';
          st.hitCC = false;
          st.voltageV = 0;
          st.currentMa = 0;
          st.powerW = 0;
        } else {
          const nPos = getPartNet(circuit, part.id, 'pos');
          const nNeg = getPartNet(circuit, part.id, 'neg');
          const vSet = clamp(parseNumProp(props.voltage, 12.0), 0, 30);
          const iLim = Math.max(0.01, parseNumProp(props.currentLimit, 2.0));
          if (nPos >= 0 && nNeg >= 0 && nPos === nNeg) {
            st.enabled = true;
            st.mode = vSet > 0 ? 'CC' : 'CV';
            st.hitCC = vSet > 0;
            st.voltageV = 0;
            st.currentMa = vSet > 0 ? iLim * 1000.0 : 0;
            st.powerW = 0;
          } else if (nPos >= 0 && nNeg >= 0) {
            const finalMode = (dcSupplyModes && dcSupplyModes[part.id]) || 'CV';
            const hitCC = Boolean(acc.hitCC || finalMode === 'CC');
            const vOut = (acc.samples > 0) ? (acc.vSum / acc.samples) : (V[nPos] - V[nNeg]);
            const iAmps = (acc.samples > 0)
              ? ((acc.iSumMa / acc.samples) / 1000.0)
              : (finalMode === 'CC' ? iLim : Math.max(0, (vSet - vOut) / 0.01));
            const pW = (acc.samples > 0)
              ? (acc.pSumW / acc.samples)
              : Math.max(0, vOut * iAmps);
            st.enabled = true;
            st.hitCC = hitCC;
            st.mode = hitCC ? 'CC' : finalMode;
            st.voltageV = vOut;
            st.currentMa = iAmps * 1000.0;
            st.powerW = Math.max(0, pW);
          } else {
            st.enabled = true;
            st.hitCC = false;
            st.mode = 'CV';
            st.voltageV = vSet;
            st.currentMa = 0;
            st.powerW = 0;
          }
        }
      } else if (part.type === 'sig_gen') {
        st.enabled = props.enabled !== false;
        st.waveform = props.waveform || 'sine';
        st.freqHz = parseNumProp(props.freqHz, 100);
        st.vpp = parseNumProp(props.vpp, 5.0);
        st.offsetV = parseNumProp(props.offsetV, 0);
        st.dutyPct = parseNumProp(props.dutyPct, 50);
        st.instantV = evalSigGen(props, circuit.simTimeSec);
      } else if (part.type === 'fan12v') {
        const vAvg = (acc.vSum || 0) * invN;
        const rawNom = parseNumProp(props.nominalV, 12);
        const rawR = parseNumProp(props.resistanceOhm, 60);
        const nom = Math.max(1, rawNom > 0 ? rawNom : 12);
        const rLoad = Math.max(1, rawR > 0 ? rawR : 60);
        st.voltageV = vAvg;
        st.currentMa = (vAvg / rLoad) * 1000.0;
        st.speedPct = clamp((Math.abs(vAvg) / nom) * 100, 0, 150);
      } else if (part.type === 'dcmotor') {
        const vAvg = (acc.vSum || 0) * invN;
        const rawNom = parseNumProp(props.nominalV, 12);
        const rawR = parseNumProp(props.resistanceOhm, 12);
        const rawRpm = parseNumProp(props.maxRpm, 320);
        const nom = Math.max(1, rawNom > 0 ? rawNom : 12);
        const rLoad = Math.max(1, rawR > 0 ? rawR : 12);
        const maxRpm = Math.max(0, rawRpm > 0 ? rawRpm : 320);
        st.voltageV = vAvg;
        st.currentMa = (vAvg / rLoad) * 1000.0;
        st.dir = Math.abs(vAvg) < 0.3 ? 0 : (vAvg > 0 ? 1 : -1);
        st.rpm = Math.round(clamp(Math.abs(vAvg) / nom, 0, 1.5) * maxRpm);
      } else if (part.type === 'buzzer') {
        const nPos = getPartNet(circuit, part.id, 'pos');
        const nNeg = getPartNet(circuit, part.id, 'neg');
        const dv = (nPos >= 0 && nNeg >= 0) ? Math.abs(V[nPos] - V[nNeg]) : 0;
        const rawHz = parseNumProp(props.resonantHz, 2048);
        st.voltageV = dv;
        st.freqHz = (mcuState && mcuState.buzzerFreq) ? mcuState.buzzerFreq : (dv > 1.5 ? (rawHz > 0 ? rawHz : 2048) : 0);
        st.active = dv > 1.5 || Boolean(mcuState && mcuState.buzzerFreq > 20);
      } else if (part.type === 'relay5v') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nIn = getPartNet(circuit, part.id, 'in');
        const vVcc = nVcc >= 0 ? V[nVcc] : 0;
        const vGnd = nGnd >= 0 ? V[nGnd] : 0;
        const vIn = nIn >= 0 ? V[nIn] : 0;
        const powered = (vVcc - vGnd) >= 3.5;
        const rawTrig = parseNumProp(props.triggerV, 3.0);
        const trigV = rawTrig > 0 ? rawTrig : 3.0;
        const activeLow = Boolean(props.activeLow);
        st.activeLow = activeLow;
        st.energized = powered && (activeLow ? (vIn - vGnd) < 1.5 : (vIn - vGnd) >= trigV);
      } else if (part.type === 'lamp230v') {
        const nL = getPartNet(circuit, part.id, 'l');
        const nN = getPartNet(circuit, part.id, 'n');
        const dv = (nL >= 0 && nN >= 0) ? Math.abs(V[nL] - V[nN]) : 0;
        st.on = dv >= 1.5 || Boolean(mcuState && mcuState.relayOn);
        st.currentMa = (dv / 500.0) * 1000.0;
      } else if (part.type === 'tmp36') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nOut = getPartNet(circuit, part.id, 'out');
        const powered = (nVcc >= 0 ? V[nVcc] : 0) - (nGnd >= 0 ? V[nGnd] : 0) >= 2.7;
        st.powered = powered;
        st.tempC = (props.bindEnv && envState && envState.tempC !== undefined) ? parseNumProp(envState.tempC, 29) : parseNumProp(props.tempC, 29);
        st.vOut = nOut >= 0 ? V[nOut] : 0;
      } else if (part.type === 'mq2') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nA0 = getPartNet(circuit, part.id, 'a0');
        const powered = (nVcc >= 0 ? V[nVcc] : 0) - (nGnd >= 0 ? V[nGnd] : 0) >= 4.0;
        st.powered = powered;
        st.gasPpm = (props.bindEnv && envState && envState.gasPpm !== undefined) ? parseNumProp(envState.gasPpm, 160) : parseNumProp(props.gasPpm, 160);
        st.alarm = st.gasPpm > parseNumProp(props.thresholdPpm, 420);
        st.vA0 = nA0 >= 0 ? V[nA0] : 0;
      } else if (part.type === 'pir') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const nOut = getPartNet(circuit, part.id, 'out');
        const powered = (nVcc >= 0 ? V[nVcc] : 0) - (nGnd >= 0 ? V[nGnd] : 0) >= 4.0;
        st.powered = powered;
        st.motion = (props.bindEnv && envState) ? Boolean(envState.pirMotion) : Boolean(props.motion);
        st.vOut = nOut >= 0 ? V[nOut] : 0;
      } else if (part.type === 'hcsr04') {
        const dist = (props.bindEnv && envState && envState.distanceCm !== undefined)
          ? parseNumProp(envState.distanceCm, 34)
          : parseNumProp(props.distanceCm, 34);
        st.distanceCm = dist;
        st.echoUs = Math.round((dist * 2) / 0.0343);
      } else if (part.type === 'dht22') {
        st.tempC = (props.bindEnv && envState && envState.tempC !== undefined) ? parseNumProp(envState.tempC, 29) : parseNumProp(props.tempC, 29);
        st.humidityPct = (props.bindEnv && envState && envState.humidityPct !== undefined) ? parseNumProp(envState.humidityPct, 54) : parseNumProp(props.humidityPct, 54);
      } else if (part.type === 'mpu6050') {
        st.pitchDeg = (props.bindEnv && envState && envState.imuPitch !== undefined) ? parseNumProp(envState.imuPitch, 12) : parseNumProp(props.pitchDeg, 12);
        st.rollDeg = (props.bindEnv && envState && envState.imuRoll !== undefined) ? parseNumProp(envState.imuRoll, -8) : parseNumProp(props.rollDeg, -8);
      } else if (part.type === 'uln2003') {
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        const vGnd = nGnd >= 0 ? V[nGnd] : 0;
        st.coils = [1, 2, 3, 4].map((k) => {
          const nIn = getPartNet(circuit, part.id, 'in' + k);
          return (nIn >= 0 && (V[nIn] - vGnd) >= 2.5) ? 1 : 0;
        });
      }
    });

    // Write back resolved voltages to MCU circuitDigitalIn / circuitAnalogIn ONLY when externally connected & non-floating
    if (mcuState) {
      if (!Array.isArray(mcuState.circuitDigitalIn) || mcuState.circuitDigitalIn.length !== 20) {
        mcuState.circuitDigitalIn = new Array(20).fill(null);
      }
      if (!Array.isArray(mcuState.circuitAnalogIn) || mcuState.circuitAnalogIn.length !== 6) {
        mcuState.circuitAnalogIn = new Array(6).fill(null);
      }

      const pinModes = mcuState.pinMode || [];
      for (let p = 0; p < 20; p++) {
        const key = p < 14 ? 'uno:D' + p : 'uno:A' + (p - 14);
        const nid = circuit.netMap[key];
        const hasExt = circuit._unoExternalConnected ? circuit._unoExternalConnected[p] : false;
        const imp = nid !== undefined ? circuit.nodeImpedance[nid] : 1e12;
        const mode = pinModes[p] || 'INPUT';

        if (!hasExt || nid === undefined || imp >= 1e7) {
          mcuState.circuitDigitalIn[p] = null;
          if (p >= 14) mcuState.circuitAnalogIn[p - 14] = null;
        } else if (mode === 'OUTPUT') {
          mcuState.circuitDigitalIn[p] = mcuState.digitalOut && mcuState.digitalOut[p] ? 1 : 0;
          if (p >= 14) {
            const vOut = V[nid] || 0;
            mcuState.circuitAnalogIn[p - 14] = clamp(Math.round((vOut / 5.0) * 1023), 0, 1023);
          }
        } else {
          const vPin = V[nid] || 0;
          mcuState.circuitDigitalIn[p] = vPin >= 2.5 ? 1 : 0;
          if (p >= 14) {
            mcuState.circuitAnalogIn[p - 14] = clamp(Math.round((vPin / 5.0) * 1023), 0, 1023);
          }
        }
      }
    }
  }

  function stepPhysics(circuit, mcuState, envState, dtSec) {
    if (!circuit) return circuit;
    if (mcuState) {
      circuit._lastMcuSnapshot = {
        pinMode: mcuState.pinMode ? mcuState.pinMode.slice() : [],
        digitalOut: mcuState.digitalOut ? mcuState.digitalOut.slice() : [],
        pwmOut: mcuState.pwmOut ? mcuState.pwmOut.slice() : []
      };
    }
    circuit._lastEnvSnapshot = envState ? Object.assign({}, envState) : null;
    const rawDt = Number(dtSec);
    const dt = isNaN(rawDt) ? 0 : Math.min(1.0, Math.max(0, rawDt));

    const accum = Object.create(null);
    circuit.parts.forEach((p) => {
      accum[p.id] = { iSumMa: 0, rSumMa: 0, gSumMa: 0, bSumMa: 0, dutySum: 0, vSum: 0, pSumW: 0, samples: 0, hitCC: false };
    });

    const recordDcSupplySample = (part, V, modesObj, acc) => {
      const props = part.props || {};
      if (props.enabled === false) return;
      const nPos = getPartNet(circuit, part.id, 'pos');
      const nNeg = getPartNet(circuit, part.id, 'neg');
      if (nPos < 0 || nNeg < 0 || nPos === nNeg) return;
      const vSet = clamp(parseNumProp(props.voltage, 12.0), 0, 30);
      const iLim = Math.max(0.01, parseNumProp(props.currentLimit, 2.0));
      const vOut = V[nPos] - V[nNeg];
      const mode = (modesObj && modesObj[part.id]) || 'CV';
      const iAmps = mode === 'CC' ? iLim : Math.max(0, (vSet - vOut) / 0.01);
      acc.vSum += vOut;
      acc.iSumMa += iAmps * 1000.0;
      acc.pSumW += Math.max(0, vOut * iAmps);
      acc.samples += 1;
      if (mode === 'CC') acc.hitCC = true;
    };

    const n = circuit.netCount;
    let vSeed = new Float64Array(n);
    for (let i = 0; i < n; i++) vSeed[i] = circuit.nodeVoltage[i] || 0;

    if (dt <= 0) {
      // 1 combinational solve pass without advancing simTimeSec or polluting scopeBuffer
      const res = solveInstant(circuit, mcuState, envState, circuit.simTimeSec, 0, vSeed, null, true, null);
      vSeed = res.V;

      // Single-sample accumulation for telemetry
      circuit.parts.forEach((part) => {
        const acc = accum[part.id];
        if (part.type === 'led') {
          const nA = getPartNet(circuit, part.id, 'anode');
          const nK = getPartNet(circuit, part.id, 'cathode');
          const vf = getLedVf(part);
          if (nA >= 0 && nK >= 0 && vSeed[nA] - vSeed[nK] > vf) {
            acc.iSumMa += ((vSeed[nA] - vSeed[nK] - vf) / 2.0) * 1000.0;
          }
        } else if (part.type === 'rgb_led') {
          const nCom = getPartNet(circuit, part.id, 'common');
          const isAnode = String(part.props.commonType || 'cathode').toLowerCase() === 'anode';
          if (nCom >= 0) {
            ['r', 'g', 'b'].forEach((ch) => {
              const nCh = getPartNet(circuit, part.id, ch);
              if (nCh < 0) return;
              const nA = isAnode ? nCom : nCh;
              const nK = isAnode ? nCh : nCom;
              const vf = RGB_VF[ch];
              if (vSeed[nA] - vSeed[nK] > vf) {
                acc[ch + 'SumMa'] += ((vSeed[nA] - vSeed[nK] - vf) / 2.0) * 1000.0;
              }
            });
          }
        } else if (part.type === 'mosfet_n') {
          const nD = getPartNet(circuit, part.id, 'd');
          const nS = getPartNet(circuit, part.id, 's');
          const rDs = res.mosfetRds && res.mosfetRds[part.id] !== undefined ? res.mosfetRds[part.id] : 1e9;
          if (rDs < 1e6) {
            acc.dutySum += 1;
            acc.iSumMa += (((nD >= 0 ? vSeed[nD] : 0) - (nS >= 0 ? vSeed[nS] : 0)) / rDs) * 1000.0;
          }
        } else if (part.type === 'fan12v' || part.type === 'dcmotor') {
          const nPos = getPartNet(circuit, part.id, 'pos');
          const nNeg = getPartNet(circuit, part.id, 'neg');
          acc.vSum += (nPos >= 0 ? vSeed[nPos] : 0) - (nNeg >= 0 ? vSeed[nNeg] : 0);
        } else if (part.type === 'dc_supply') {
          recordDcSupplySample(part, vSeed, res.dcSupplyModes, acc);
        }
      });

      finalizeTelemetry(circuit, mcuState, envState, accum, 1, vSeed, res.A, res.dcSupplyModes, res.refSeeds);
      circuit.metrics.subSteps = 1;
      circuit.metrics.lastDtSec = 0;
      circuit.metrics.solveCount += 1;
      return circuit;
    }

    let hasActivePwm = false;
    if (mcuState && Array.isArray(mcuState.pwmOut)) {
      const modes = mcuState.pinMode || [];
      for (let p = 0; p < 20; p++) {
        if ((modes[p] || 'INPUT') === 'OUTPUT' && mcuState.pwmOut[p] !== undefined && mcuState.pwmOut[p] >= 0) {
          hasActivePwm = true;
          break;
        }
      }
    }
    let subSteps = Math.max(16, Math.min(256, Math.ceil(dt * 1000)));
    if (hasActivePwm && subSteps < 40) subSteps = 40;
    const dtSub = dt / subSteps;
    const tStart = circuit.simTimeSec;
    const pwmBase = circuit._pwmStepCursor || 0;
    let lastRes = null;

    for (let k = 0; k < subSteps; k++) {
      const tSub = tStart + (k + 0.5) * dtSub;
      const pwmCtx = hasActivePwm ? { idx: k, total: subSteps, base: pwmBase, dtSub } : null;
      lastRes = solveInstant(circuit, mcuState, envState, tSub, dtSub, vSeed, null, false, pwmCtx);
      vSeed = lastRes.V;

      // Accumulate sub-step averages & edge triggers
      circuit.parts.forEach((part) => {
        const acc = accum[part.id];
        if (part.type === 'led') {
          const nA = getPartNet(circuit, part.id, 'anode');
          const nK = getPartNet(circuit, part.id, 'cathode');
          const vf = getLedVf(part);
          if (nA >= 0 && nK >= 0 && vSeed[nA] - vSeed[nK] > vf) {
            acc.iSumMa += ((vSeed[nA] - vSeed[nK] - vf) / 2.0) * 1000.0;
          }
        } else if (part.type === 'rgb_led') {
          const nCom = getPartNet(circuit, part.id, 'common');
          const isAnode = String(part.props.commonType || 'cathode').toLowerCase() === 'anode';
          if (nCom >= 0) {
            ['r', 'g', 'b'].forEach((ch) => {
              const nCh = getPartNet(circuit, part.id, ch);
              if (nCh < 0) return;
              const nA = isAnode ? nCom : nCh;
              const nK = isAnode ? nCh : nCom;
              const vf = RGB_VF[ch];
              if (vSeed[nA] - vSeed[nK] > vf) {
                acc[ch + 'SumMa'] += ((vSeed[nA] - vSeed[nK] - vf) / 2.0) * 1000.0;
              }
            });
          }
        } else if (part.type === 'mosfet_n') {
          const nD = getPartNet(circuit, part.id, 'd');
          const nS = getPartNet(circuit, part.id, 's');
          const rDs = lastRes.mosfetRds && lastRes.mosfetRds[part.id] !== undefined ? lastRes.mosfetRds[part.id] : 1e9;
          if (rDs < 1e6) {
            acc.dutySum += 1;
            acc.iSumMa += (((nD >= 0 ? vSeed[nD] : 0) - (nS >= 0 ? vSeed[nS] : 0)) / rDs) * 1000.0;
          }
        } else if (part.type === 'fan12v' || part.type === 'dcmotor') {
          const nPos = getPartNet(circuit, part.id, 'pos');
          const nNeg = getPartNet(circuit, part.id, 'neg');
          acc.vSum += (nPos >= 0 ? vSeed[nPos] : 0) - (nNeg >= 0 ? vSeed[nNeg] : 0);
        } else if (part.type === 'a4988') {
          const st = circuit.partStates[part.id];
          const nEn = getPartNet(circuit, part.id, 'en');
          const nStep = getPartNet(circuit, part.id, 'step');
          const nDir = getPartNet(circuit, part.id, 'dir');
          const nGnd = getPartNet(circuit, part.id, 'gnd');
          const vGnd = nGnd >= 0 ? vSeed[nGnd] : 0;
          const enabled = nEn < 0 || (vSeed[nEn] - vGnd) < 2.5;
          const stepHigh = nStep >= 0 && (vSeed[nStep] - vGnd) >= 2.5;
          const dir = (nDir < 0 || (vSeed[nDir] - vGnd) >= 2.5) ? 1 : -1;
          st.enabled = enabled;
          st.dir = dir;
          if (enabled && !st.prevStepHigh && stepHigh) {
            st.steps = (st.steps || 0) + dir;
          }
          st.prevStepHigh = stepHigh;
        } else if (part.type === 'dc_supply') {
          recordDcSupplySample(part, vSeed, lastRes ? lastRes.dcSupplyModes : null, acc);
        }
      });

      // Record snapshot into ring buffer
      circuit.scopeBuffer.push({
        t: tStart + (k + 1) * dtSub,
        voltages: new Float32Array(vSeed)
      });
      if (circuit.scopeBuffer.length > SCOPE_BUFFER_MAX) {
        circuit.scopeBuffer.shift();
      }
    }

    if (hasActivePwm) {
      circuit._pwmStepCursor = (pwmBase + subSteps) % 255000;
    }
    circuit.simTimeSec = tStart + dt;
    finalizeTelemetry(circuit, mcuState, envState, accum, subSteps, vSeed, lastRes ? lastRes.A : null, lastRes ? lastRes.dcSupplyModes : null, lastRes ? lastRes.refSeeds : null);
    circuit.metrics.subSteps = subSteps;
    circuit.metrics.lastDtSec = dt;
    circuit.metrics.solveCount += subSteps;
    return circuit;
  }

  /* ---------- Oscilloscope Target Resolution & Sampling ---------- */
  function resolveScopeTarget(circuit, target) {
    if (target === undefined || target === null || target === '') return { net: -1, scopePart: null };
    const raw = String(target).trim();
    const low = raw.toLowerCase();

    // Direct oscilloscope channel shorthand ('ch1', 'ch2', 'osc1:ch1', etc.)
    if (low === 'ch1' || low === 'ch2') {
      const osc = circuit.parts.find((p) => p.type === 'oscilloscope');
      if (osc) {
        const nid = getPartNet(circuit, osc.id, low);
        const connected = nid >= 0 && circuit.nets[nid] && circuit.nets[nid].length > 1;
        return { net: connected ? nid : -1, scopePart: osc };
      }
      return { net: -1, scopePart: null };
    }

    if (low.startsWith('net:')) {
      const nid = parseInt(raw.slice(4), 10);
      return { net: isNaN(nid) ? -1 : nid, scopePart: null };
    }

    if (raw.includes(':')) {
      const idx = raw.indexOf(':');
      const pId = raw.slice(0, idx);
      const pinId = raw.slice(idx + 1);
      const canon = normalizeTerminalKey(pId, pinId, circuit.breadboardEnabled);
      const nid = circuit.netMap[canon] !== undefined ? circuit.netMap[canon] : circuit.netMap[raw];
      const part = circuit.parts.find((p) => p.id === pId);
      if (part && part.type === 'oscilloscope') {
        const connected = nid !== undefined && circuit.nets[nid] && circuit.nets[nid].length > 1;
        return { net: connected ? nid : -1, scopePart: part };
      }
      return { net: nid !== undefined ? nid : -1, scopePart: null };
    }

    // Try UNO pin alias ('13', 'D13', 'A0', '5V', 'GND', etc.)
    const unoKey = normalizeUnoPin(raw);
    if (circuit.netMap[unoKey] !== undefined) {
      return { net: circuit.netMap[unoKey], scopePart: null };
    }
    return { net: -1, scopePart: null };
  }

  function resolveScopeGndNet(circuit, ch1Part, ch2Part) {
    const osc = ch1Part || ch2Part || circuit.parts.find((p) => p.type === 'oscilloscope');
    if (!osc) return -1;
    const gndNid = getPartNet(circuit, osc.id, 'gnd');
    if (gndNid >= 0 && circuit.nets[gndNid] && circuit.nets[gndNid].length > 1) {
      return gndNid;
    }
    return -1;
  }

  function computeMetrics(samples, dtSample) {
    const n = samples.length;
    if (n === 0) {
      return { vpp: 0, vavg: 0, vmin: 0, vmax: 0, freqHz: 0, dutyPct: 0 };
    }
    let vmin = Infinity;
    let vmax = -Infinity;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = samples[i];
      if (v < vmin) vmin = v;
      if (v > vmax) vmax = v;
      sum += v;
    }
    const vavg = sum / n;
    const vpp = vmax - vmin;

    if (vpp < 0.05) {
      return {
        vpp,
        vavg,
        vmin,
        vmax,
        freqHz: 0,
        dutyPct: vavg >= 2.5 ? 100 : 0
      };
    }

    const mid = (vmin + vmax) * 0.5;
    const hyst = Math.max(0.02, 0.05 * vpp);
    const highTh = mid + hyst;
    const lowTh = mid - hyst;
    let isHigh = samples[0] >= mid;
    const risingIdx = [];
    const midEps = Math.max(1e-5, 1e-4 * vpp);
    let aboveCount = Math.abs(samples[0] - mid) <= midEps ? 0.5 : (samples[0] > mid ? 1 : 0);

    for (let i = 1; i < n; i++) {
      const v = samples[i];
      if (Math.abs(v - mid) <= midEps) aboveCount += 0.5;
      else if (v > mid) aboveCount += 1;
      if (!isHigh && v >= highTh) {
        isHigh = true;
        const prev = samples[i - 1];
        const denom = v - prev;
        const frac = denom !== 0 ? clamp((mid - prev) / denom, 0, 1) : 0;
        risingIdx.push((i - 1) + frac);
      } else if (isHigh && v <= lowTh) {
        isHigh = false;
      }
    }

    let freqHz = 0;
    if (risingIdx.length >= 2) {
      const avgPeriodSamples = (risingIdx[risingIdx.length - 1] - risingIdx[0]) / (risingIdx.length - 1);
      if (avgPeriodSamples > 0 && dtSample > 0) {
        freqHz = 1.0 / (avgPeriodSamples * dtSample);
      }
    }

    let dutyPct = (aboveCount / n) * 100.0;
    if (risingIdx.length >= 2) {
      const i0 = risingIdx[0];
      const i1 = risingIdx[risingIdx.length - 1];
      const span = i1 - i0;
      if (span > 0) {
        let highLen = 0;
        const kStart = Math.max(0, Math.floor(i0));
        const kEnd = Math.min(n - 2, Math.ceil(i1) - 1);
        for (let k = kStart; k <= kEnd; k++) {
          const a = Math.max(i0, k);
          const b = Math.min(i1, k + 1);
          if (b <= a) continue;
          const seg = b - a;
          const s0 = samples[k];
          const s1 = samples[k + 1];
          const dv = s1 - s0;
          const v0 = s0 + (a - k) * dv;
          const v1 = s0 + (b - k) * dv;
          const a0 = v0 - mid;
          const a1 = v1 - mid;
          if (Math.abs(a0) <= midEps && Math.abs(a1) <= midEps) {
            highLen += 0.5 * seg;
          } else if (a0 >= 0 && a1 >= 0) {
            highLen += seg;
          } else if (a0 <= 0 && a1 <= 0) {
            // 0
          } else {
            const cross = clamp((mid - v0) / (v1 - v0), 0, 1);
            if (a0 > 0) highLen += seg * cross;
            else highLen += seg * (1.0 - cross);
          }
        }
        dutyPct = clamp((highLen / span) * 100.0, 0, 100);
      }
    }

    return {
      vpp,
      vavg,
      vmin,
      vmax,
      freqHz,
      dutyPct
    };
  }

  function resampleFromBuffer(buffer, tStart, dtSample, totalSamples, netId, gndNetId) {
    const out = new Float32Array(totalSamples);
    if (netId < 0 || !buffer || buffer.length === 0) return out;
    let cursor = 0;
    const len = buffer.length;
    for (let i = 0; i < totalSamples; i++) {
      const t = tStart + i * dtSample;
      while (cursor + 1 < len && buffer[cursor + 1].t < t) {
        cursor++;
      }
      let vNet = 0;
      let vGnd = 0;
      if (t <= buffer[0].t) {
        vNet = buffer[0].voltages[netId] || 0;
        vGnd = gndNetId >= 0 ? (buffer[0].voltages[gndNetId] || 0) : 0;
      } else if (cursor + 1 >= len) {
        vNet = buffer[len - 1].voltages[netId] || 0;
        vGnd = gndNetId >= 0 ? (buffer[len - 1].voltages[gndNetId] || 0) : 0;
      } else {
        const s0 = buffer[cursor];
        const s1 = buffer[cursor + 1];
        const span = s1.t - s0.t;
        const alpha = span > 1e-12 ? clamp((t - s0.t) / span, 0, 1) : 0;
        const n0 = s0.voltages[netId] || 0;
        const n1 = s1.voltages[netId] || 0;
        vNet = n0 + (n1 - n0) * alpha;
        if (gndNetId >= 0) {
          const g0 = s0.voltages[gndNetId] || 0;
          const g1 = s1.voltages[gndNetId] || 0;
          vGnd = g0 + (g1 - g0) * alpha;
        }
      }
      out[i] = vNet - vGnd;
    }
    return out;
  }

  function getChannelPeriodicInfo(circuit, target) {
    if (!circuit) return { freqHz: 0, minPulseSec: Infinity };
    const resolved = resolveScopeTarget(circuit, target);
    const startNet = resolved.net;
    if (startNet < 0) return { freqHz: 0, minPulseSec: Infinity };

    // Power rails are excluded as pass-through bridges so unrelated subcircuits sharing GND/5V/3.3V don't leak
    const railNets = new Set();
    ['uno:GND', 'uno:5V', 'uno:3.3V', 'uno:VIN'].forEach((k) => {
      const nid = circuit.netMap[k];
      if (nid !== undefined && nid >= 0) railNets.add(nid);
    });
    circuit.parts.forEach((p) => {
      if (p.type === 'dc_supply' && p.props.enabled !== false) {
        const st = circuit.partStates && circuit.partStates[p.id];
        if (!st || (st.mode !== 'CC' && !st.hitCC)) {
          const nPos = getPartNet(circuit, p.id, 'pos');
          const nNeg = getPartNet(circuit, p.id, 'neg');
          if (nPos >= 0 && nNeg >= 0 && nPos !== nNeg && railNets.has(nNeg)) {
            railNets.add(nPos);
          }
        }
      }
    });

    const netSourceFreq = Object.create(null);
    const netSourceMinPulse = Object.create(null);
    const addSourceInfo = (nid, freq, minPulse) => {
      if (nid === undefined || nid < 0) return;
      if (!netSourceFreq[nid] || freq > netSourceFreq[nid]) {
        netSourceFreq[nid] = freq;
      }
      if (!netSourceMinPulse[nid] || minPulse < netSourceMinPulse[nid]) {
        netSourceMinPulse[nid] = minPulse;
      }
    };

    circuit.parts.forEach((p) => {
      if (p.type === 'sig_gen' && p.props.enabled !== false) {
        const f = Math.max(0.01, parseNumProp(p.props.freqHz, 100));
        const wf = String(p.props.waveform || 'sine').toLowerCase();
        let minPulse = 0.5 / f;
        if (wf === 'square') {
          const duty = clamp(parseNumProp(p.props.dutyPct, 50) / 100, 0.05, 0.95);
          minPulse = Math.min(duty, 1.0 - duty) / f;
        }
        const nOut = getPartNet(circuit, p.id, 'out');
        const nGnd = getPartNet(circuit, p.id, 'gnd');
        addSourceInfo(nOut, f, minPulse);
        if (nGnd >= 0 && !railNets.has(nGnd)) {
          addSourceInfo(nGnd, f, minPulse);
        }
      }
    });

    const snap = circuit._lastMcuSnapshot;
    if (snap && Array.isArray(snap.pwmOut)) {
      for (let p = 0; p < 20; p++) {
        if (snap.pwmOut[p] > 0 && snap.pwmOut[p] < 255 && (!snap.pinMode || snap.pinMode[p] === 'OUTPUT')) {
          const key = p < 14 ? 'uno:D' + p : 'uno:A' + (p - 14);
          const nid = circuit.netMap[key];
          if (nid !== undefined && nid >= 0) {
            const f = (p === 5 || p === 6) ? 980 : 490;
            const duty = clamp(snap.pwmOut[p] / 255, 0, 1);
            const minPulse = Math.min(duty, 1.0 - duty) / f;
            addSourceInfo(nid, f, minPulse);
          }
        }
      }
    }

    let maxFreq = netSourceFreq[startNet] || 0;
    let minPulseSec = netSourceMinPulse[startNet] || Infinity;
    if (railNets.has(startNet)) {
      return { freqHz: maxFreq, minPulseSec };
    }

    // Backward reachability graph ("which sources can drive/modulate target?")
    const adj = Object.create(null);
    const addEdge = (u, v) => {
      if (u === undefined || v === undefined || u < 0 || v < 0 || u === v) return;
      if (!adj[u]) adj[u] = [];
      adj[u].push(v);
    };
    const addBiEdge = (u, v) => {
      addEdge(u, v);
      addEdge(v, u);
    };

    const envSnap = circuit._lastEnvSnapshot;
    circuit.parts.forEach((part) => {
      const props = part.props || {};
      const st = (circuit.partStates && circuit.partStates[part.id]) || {};
      const t = part.type;
      if (t === 'resistor' || t === 'ldr') {
        addBiEdge(getPartNet(circuit, part.id, 'a'), getPartNet(circuit, part.id, 'b'));
      } else if (t === 'capacitor' || t === 'buzzer' || t === 'fan12v' || t === 'dcmotor') {
        addBiEdge(getPartNet(circuit, part.id, 'pos'), getPartNet(circuit, part.id, 'neg'));
      } else if (t === 'led') {
        addBiEdge(getPartNet(circuit, part.id, 'anode'), getPartNet(circuit, part.id, 'cathode'));
      } else if (t === 'rgb_led') {
        const nCom = getPartNet(circuit, part.id, 'common');
        ['r', 'g', 'b'].forEach((ch) => addBiEdge(nCom, getPartNet(circuit, part.id, ch)));
      } else if (t === 'diode') {
        addBiEdge(getPartNet(circuit, part.id, 'a'), getPartNet(circuit, part.id, 'k'));
      } else if (t === 'lamp230v') {
        addBiEdge(getPartNet(circuit, part.id, 'l'), getPartNet(circuit, part.id, 'n'));
      } else if (t === 'pushbutton') {
        const isPressed = Boolean(props.pressed || (props.bindEnv && envSnap && envSnap.buttonPressed) || (props.latched && st.pressed));
        if (isPressed) {
          addBiEdge(getPartNet(circuit, part.id, 'a1'), getPartNet(circuit, part.id, 'b1'));
        }
      } else if (t === 'slide_switch') {
        const posA = String(st.position || props.position || 'A').toUpperCase() === 'A';
        addBiEdge(
          getPartNet(circuit, part.id, 'com'),
          getPartNet(circuit, part.id, posA ? 'p1' : 'p2')
        );
      } else if (t === 'potentiometer') {
        const nVcc = getPartNet(circuit, part.id, 'vcc');
        const nW = getPartNet(circuit, part.id, 'wiper');
        const nGnd = getPartNet(circuit, part.id, 'gnd');
        addBiEdge(nVcc, nW);
        addBiEdge(nW, nGnd);
        addBiEdge(nVcc, nGnd);
      } else if (t === 'mosfet_n') {
        const nG = getPartNet(circuit, part.id, 'g');
        const nD = getPartNet(circuit, part.id, 'd');
        const nS = getPartNet(circuit, part.id, 's');
        addBiEdge(nD, nS);
        addEdge(nD, nG);
        addEdge(nS, nG);
      } else if (t === 'relay5v') {
        const nCom = getPartNet(circuit, part.id, 'com');
        const nNo = getPartNet(circuit, part.id, 'no');
        const nNc = getPartNet(circuit, part.id, 'nc');
        const nIn = getPartNet(circuit, part.id, 'in');
        addBiEdge(nCom, nNo);
        addBiEdge(nCom, nNc);
        addEdge(nCom, nIn);
        addEdge(nNo, nIn);
        addEdge(nNc, nIn);
      } else if (t === 'l298n') {
        const nEna = getPartNet(circuit, part.id, 'ena');
        const nIn1 = getPartNet(circuit, part.id, 'in1');
        const nIn2 = getPartNet(circuit, part.id, 'in2');
        const nEnb = getPartNet(circuit, part.id, 'enb');
        const nIn3 = getPartNet(circuit, part.id, 'in3');
        const nIn4 = getPartNet(circuit, part.id, 'in4');
        const nOut1 = getPartNet(circuit, part.id, 'out1');
        const nOut2 = getPartNet(circuit, part.id, 'out2');
        const nOut3 = getPartNet(circuit, part.id, 'out3');
        const nOut4 = getPartNet(circuit, part.id, 'out4');
        [nOut1, nOut2].forEach((o) => { addEdge(o, nEna); addEdge(o, nIn1); addEdge(o, nIn2); });
        [nOut3, nOut4].forEach((o) => { addEdge(o, nEnb); addEdge(o, nIn3); addEdge(o, nIn4); });
      } else if (t === 'uln2003') {
        for (let k = 1; k <= 4; k++) {
          addEdge(getPartNet(circuit, part.id, 'out' + k), getPartNet(circuit, part.id, 'in' + k));
        }
      }
    });

    const visited = new Set([startNet]);
    const queue = [startNet];
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      if (netSourceFreq[u] && netSourceFreq[u] > maxFreq) {
        maxFreq = netSourceFreq[u];
      }
      if (netSourceMinPulse[u] && netSourceMinPulse[u] < minPulseSec) {
        minPulseSec = netSourceMinPulse[u];
      }
      const neighbors = adj[u];
      if (!neighbors) continue;
      for (let i = 0; i < neighbors.length; i++) {
        const v = neighbors[i];
        if (visited.has(v)) continue;
        if (railNets.has(v)) {
          if (netSourceFreq[v] && netSourceFreq[v] > maxFreq) {
            maxFreq = netSourceFreq[v];
          }
          if (netSourceMinPulse[v] && netSourceMinPulse[v] < minPulseSec) {
            minPulseSec = netSourceMinPulse[v];
          }
          continue;
        }
        visited.add(v);
        queue.push(v);
      }
    }

    return { freqHz: maxFreq, minPulseSec };
  }

  function getChannelPeriodicFreqHz(circuit, target) {
    return getChannelPeriodicInfo(circuit, target).freqHz;
  }

  function collectActivePeriodicSources(circuit) {
    const sources = [];
    if (!circuit) return sources;
    circuit.parts.forEach((p) => {
      if (p.type === 'sig_gen' && p.props.enabled !== false) {
        const freq = Math.max(0.01, parseNumProp(p.props.freqHz, 100));
        const wf = String(p.props.waveform || 'sine').toLowerCase();
        const isSquare = wf === 'square';
        const duty = isSquare ? clamp(parseNumProp(p.props.dutyPct, 50) / 100, 0.05, 0.95) : 0.5;
        const minPulseSec = isSquare ? (Math.min(duty, 1.0 - duty) / freq) : (0.5 / freq);
        sources.push({ freq, duty, isSquare, minPulseSec });
      }
    });
    const snap = circuit._lastMcuSnapshot;
    if (snap && Array.isArray(snap.pwmOut)) {
      for (let p = 0; p < 20; p++) {
        if (snap.pwmOut[p] > 0 && snap.pwmOut[p] < 255 && (!snap.pinMode || snap.pinMode[p] === 'OUTPUT')) {
          const freq = (p === 5 || p === 6) ? 980 : 490;
          const duty = clamp(snap.pwmOut[p] / 255, 0, 1);
          const minPulseSec = Math.min(duty, 1.0 - duty) / freq;
          sources.push({ freq, duty, isSquare: true, minPulseSec });
        }
      }
    }
    return sources;
  }

  function isChannelPeriodicFast(freqHz, tWin, dtBuf, dtSample, bufSpan) {
    if (!(freqHz > 0)) return false;
    const period = 1.0 / freqHz;
    return tWin <= 0.2 || period < 8 * dtBuf || (dtSample * freqHz > 0.05) || (tWin > bufSpan);
  }

  function synthesizeSubWindow(circuit, tEnd, tWin, ch1Net, ch2Net, gndNet, samplesPerWin, singleWindowOnly) {
    const winSamples = samplesPerWin || SCOPE_SAMPLES;
    const total = singleWindowOnly ? winSamples : (winSamples * 2);
    const dtSample = tWin / winSamples;
    const tStart = singleWindowOnly ? (tEnd - tWin) : (tEnd - 2 * tWin);

    const ch1Raw = new Float32Array(total);
    const ch2Raw = new Float32Array(total);
    const mcuSnap = circuit._lastMcuSnapshot || null;
    const envSnap = circuit._lastEnvSnapshot || null;

    const capacitors = circuit.parts.filter((p) => p.type === 'capacitor');
    const capOverrides = Object.create(null);
    capacitors.forEach((c) => {
      capOverrides[c.id] = circuit.partStates[c.id] ? (circuit.partStates[c.id].vCap || 0) : 0;
    });

    const n = circuit.netCount;
    let vSeed = new Float64Array(n);
    for (let i = 0; i < n; i++) vSeed[i] = circuit.nodeVoltage[i] || 0;

    // Pre-warm capacitors for 1 window when fast periodic sources drive RC networks
    if (capacitors.length > 0) {
      const warmSteps = 240;
      const warmStart = tStart - tWin;
      for (let w = 0; w < warmSteps; w++) {
        const tw = warmStart + (w + 0.5) * dtSample;
        const r = solveInstant(circuit, mcuSnap, envSnap, tw, dtSample, vSeed, capOverrides, false, null);
        vSeed = r.V;
      }
    }

    for (let i = 0; i < total; i++) {
      const t = tStart + i * dtSample;
      const res = solveInstant(circuit, mcuSnap, envSnap, t, dtSample, vSeed, capOverrides, false, null);
      vSeed = res.V;
      const vGnd = gndNet >= 0 ? (vSeed[gndNet] || 0) : 0;
      if (ch1Net >= 0) ch1Raw[i] = (vSeed[ch1Net] || 0) - vGnd;
      if (ch2Net >= 0) ch2Raw[i] = (vSeed[ch2Net] || 0) - vGnd;
    }

    return { ch1Raw, ch2Raw };
  }

  function synthesizeEnvelopeWindow(circuit, tEnd, tWin, ch1Net, ch2Net, gndNet, maxFreqHz, ch1UnderSampled, ch2UnderSampled, ch1FreqHz, ch2FreqHz, minPulseSec) {
    const total = SCOPE_CAPTURE_SAMPLES;
    const dtBin = tWin / SCOPE_SAMPLES;
    const tStart = tEnd - 2 * tWin;

    const ch1Raw = new Float32Array(total);
    const ch2Raw = new Float32Array(total);
    const mcuSnap = circuit._lastMcuSnapshot || null;
    const envSnap = circuit._lastEnvSnapshot || null;

    const capacitors = circuit.parts.filter((p) => p.type === 'capacitor');
    const capOverrides = Object.create(null);
    capacitors.forEach((c) => {
      capOverrides[c.id] = circuit.partStates[c.id] ? (circuit.partStates[c.id].vCap || 0) : 0;
    });

    const n = circuit.netCount;
    let vSeed = new Float64Array(n);
    for (let i = 0; i < n; i++) vSeed[i] = circuit.nodeVoltage[i] || 0;

    const period = 1.0 / Math.max(1, maxFreqHz);
    const subPerBin = 8;
    const span = Math.min(dtBin, period);
    const dtSub = span / subPerBin;
    const env1 = ch1UnderSampled !== false;
    const env2 = ch2UnderSampled !== false;
    const dense1 = dtBin >= 0.5 / Math.max(1, ch1FreqHz || maxFreqHz);
    const dense2 = dtBin >= 0.5 / Math.max(1, ch2FreqHz || maxFreqHz);

    const sources = collectActivePeriodicSources(circuit);
    const narrowSources = (isFinite(minPulseSec) && minPulseSec < dtSub * 2.5)
      ? sources.filter((s) => s.minPulseSec < dtSub * 2.5)
      : [];

    const min1Arr = ch1Net >= 0 ? new Float32Array(total) : null;
    const max1Arr = ch1Net >= 0 ? new Float32Array(total) : null;
    const avg1Arr = ch1Net >= 0 ? new Float32Array(total) : null;
    const pt1Arr = ch1Net >= 0 ? new Float32Array(total) : null;
    const min2Arr = ch2Net >= 0 ? new Float32Array(total) : null;
    const max2Arr = ch2Net >= 0 ? new Float32Array(total) : null;
    const avg2Arr = ch2Net >= 0 ? new Float32Array(total) : null;
    const pt2Arr = ch2Net >= 0 ? new Float32Array(total) : null;

    for (let i = 0; i < total; i++) {
      const tBin = tStart + i * dtBin;
      let min1 = Infinity, max1 = -Infinity, sum1 = 0, pt1 = 0;
      let min2 = Infinity, max2 = -Infinity, sum2 = 0, pt2 = 0;

      const times = [];
      for (let s = 0; s < subPerBin; s++) {
        times.push(tBin + (s + 0.5) * dtSub);
      }
      if (narrowSources.length > 0) {
        for (let si = 0; si < narrowSources.length; si++) {
          const src = narrowSources[si];
          const srcSpan = Math.min(dtBin, 1.0 / src.freq);
          const phases = src.isSquare
            ? [0.5 * src.duty, src.duty + 0.5 * (1.0 - src.duty)]
            : [0.25, 0.5, 0.75];
          for (let pi = 0; pi < phases.length; pi++) {
            const ph = phases[pi];
            const k = Math.ceil(tBin * src.freq - ph);
            const tEv = (k + ph) / src.freq;
            if (tEv >= tBin && tEv <= tBin + srcSpan) {
              times.push(tEv);
            }
          }
        }
        times.sort((a, b) => a - b);
      }

      let prevT = times[0] - dtSub;
      let count = 0;
      for (let s = 0; s < times.length; s++) {
        const ts = times[s];
        if (s > 0 && Math.abs(ts - prevT) < 1e-12) continue;
        const dtStep = Math.max(1e-9, ts - prevT);
        prevT = ts;
        const res = solveInstant(circuit, mcuSnap, envSnap, ts, dtStep, vSeed, capOverrides, false, null);
        vSeed = res.V;
        const vGnd = gndNet >= 0 ? (vSeed[gndNet] || 0) : 0;
        if (ch1Net >= 0) {
          const v1 = (vSeed[ch1Net] || 0) - vGnd;
          if (count === 0) pt1 = v1;
          if (v1 < min1) min1 = v1;
          if (v1 > max1) max1 = v1;
          sum1 += v1;
        }
        if (ch2Net >= 0) {
          const v2 = (vSeed[ch2Net] || 0) - vGnd;
          if (count === 0) pt2 = v2;
          if (v2 < min2) min2 = v2;
          if (v2 > max2) max2 = v2;
          sum2 += v2;
        }
        count++;
      }
      const invC = 1.0 / Math.max(1, count);
      if (ch1Net >= 0) {
        min1Arr[i] = min1;
        max1Arr[i] = max1;
        avg1Arr[i] = sum1 * invC;
        pt1Arr[i] = pt1;
      }
      if (ch2Net >= 0) {
        min2Arr[i] = min2;
        max2Arr[i] = max2;
        avg2Arr[i] = sum2 * invC;
        pt2Arr[i] = pt2;
      }
    }

    const finalizeEnvChannel = (outArr, minArr, maxArr, avgArr, ptArr, envEnabled, denseMode) => {
      if (!envEnabled) {
        for (let i = 0; i < total; i++) outArr[i] = ptArr[i];
        return;
      }
      if (denseMode) {
        for (let i = 0; i < total; i++) outArr[i] = (i % 2 === 0) ? maxArr[i] : minArr[i];
        return;
      }
      let gSum = 0;
      for (let i = 0; i < total; i++) gSum += avgArr[i];
      const gAvg = gSum / total;
      for (let i = 0; i < total; i++) {
        outArr[i] = (maxArr[i] - gAvg >= gAvg - minArr[i]) ? maxArr[i] : minArr[i];
      }
    };

    if (ch1Net >= 0) finalizeEnvChannel(ch1Raw, min1Arr, max1Arr, avg1Arr, pt1Arr, env1, dense1);
    if (ch2Net >= 0) finalizeEnvChannel(ch2Raw, min2Arr, max2Arr, avg2Arr, pt2Arr, env2, dense2);

    return { ch1Raw, ch2Raw };
  }

  function applyAcCoupling(arr) {
    const n = arr.length;
    if (n === 0) return arr;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += arr[i];
    const mean = sum / n;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = arr[i] - mean;
    return out;
  }

  function sampleOscilloscope(circuit, scopeConfig, simTimeSec) {
    const cfg = scopeConfig || {};
    if (cfg.paused && circuit && circuit.lastScopeFrame) {
      return circuit.lastScopeFrame;
    }

    const timebaseMsDiv = Number(cfg.timebaseMsDiv) || 5;
    const tWin = Math.max(1e-5, 10.0 * timebaseMsDiv * 1e-3);
    const dtSample = tWin / SCOPE_SAMPLES;
    const tNow = simTimeSec !== undefined ? Number(simTimeSec) : (circuit ? circuit.simTimeSec : 0);

    if (!circuit) {
      const empty = new Float32Array(SCOPE_SAMPLES);
      return {
        ch1Samples: empty,
        ch2Samples: new Float32Array(SCOPE_SAMPLES),
        metrics: {
          ch1: computeMetrics(empty, dtSample),
          ch2: computeMetrics(empty, dtSample)
        },
        triggered: false
      };
    }

    const r1 = resolveScopeTarget(circuit, cfg.ch1Target);
    const r2 = resolveScopeTarget(circuit, cfg.ch2Target);
    const gndNet = resolveScopeGndNet(circuit, r1.scopePart, r2.scopePart);

    const buf = circuit.scopeBuffer || [];
    let dtBuf = 1e-3;
    let bufSpan = 0;
    if (buf.length >= 2) {
      bufSpan = buf[buf.length - 1].t - buf[0].t;
      dtBuf = bufSpan / (buf.length - 1);
    }

    let ch1Raw;
    let ch2Raw;

    const gndInfo = gndNet >= 0 ? getChannelPeriodicInfo(circuit, 'net:' + gndNet) : { freqHz: 0, minPulseSec: Infinity };
    const ch1Info = r1.net >= 0 ? getChannelPeriodicInfo(circuit, cfg.ch1Target) : { freqHz: 0, minPulseSec: Infinity };
    const ch2Info = r2.net >= 0 ? getChannelPeriodicInfo(circuit, cfg.ch2Target) : { freqHz: 0, minPulseSec: Infinity };
    const ch1FreqHz = r1.net >= 0 ? Math.max(ch1Info.freqHz, gndInfo.freqHz) : 0;
    const ch2FreqHz = r2.net >= 0 ? Math.max(ch2Info.freqHz, gndInfo.freqHz) : 0;
    const ch1MinPulse = r1.net >= 0 ? Math.min(ch1Info.minPulseSec, gndInfo.minPulseSec) : Infinity;
    const ch2MinPulse = r2.net >= 0 ? Math.min(ch2Info.minPulseSec, gndInfo.minPulseSec) : Infinity;
    const useSub1 = r1.net >= 0 && isChannelPeriodicFast(ch1FreqHz, tWin, dtBuf, dtSample, bufSpan);
    const useSub2 = r2.net >= 0 && isChannelPeriodicFast(ch2FreqHz, tWin, dtBuf, dtSample, bufSpan);
    const ch1UnderSampled = useSub1 && (dtSample * ch1FreqHz > 0.25 || (isFinite(ch1MinPulse) && dtSample > ch1MinPulse * 0.5));
    const ch2UnderSampled = useSub2 && (dtSample * ch2FreqHz > 0.25 || (isFinite(ch2MinPulse) && dtSample > ch2MinPulse * 0.5));
    const envFreqHz = Math.max(ch1UnderSampled ? ch1FreqHz : 0, ch2UnderSampled ? ch2FreqHz : 0);
    const envMinPulse = Math.min(ch1UnderSampled ? ch1MinPulse : Infinity, ch2UnderSampled ? ch2MinPulse : Infinity);
    const needsAliasFree1 = r1.net >= 0 && ch1FreqHz > 0 && (dtSample * ch1FreqHz > 0.05 || (isFinite(ch1MinPulse) && dtSample > ch1MinPulse * 0.4));
    const needsAliasFree2 = r2.net >= 0 && ch2FreqHz > 0 && (dtSample * ch2FreqHz > 0.05 || (isFinite(ch2MinPulse) && dtSample > ch2MinPulse * 0.4));

    const tStart = tNow - 2 * tWin;
    if (useSub1 || useSub2) {
      const synthCh1Net = useSub1 ? r1.net : -1;
      const synthCh2Net = useSub2 ? r2.net : -1;
      const synth = envFreqHz > 0
        ? synthesizeEnvelopeWindow(circuit, tNow, tWin, synthCh1Net, synthCh2Net, gndNet, envFreqHz, ch1UnderSampled, ch2UnderSampled, ch1FreqHz, ch2FreqHz, envMinPulse)
        : synthesizeSubWindow(circuit, tNow, tWin, synthCh1Net, synthCh2Net, gndNet);
      ch1Raw = useSub1
        ? synth.ch1Raw
        : resampleFromBuffer(buf, tStart, dtSample, SCOPE_CAPTURE_SAMPLES, r1.net, gndNet);
      ch2Raw = useSub2
        ? synth.ch2Raw
        : resampleFromBuffer(buf, tStart, dtSample, SCOPE_CAPTURE_SAMPLES, r2.net, gndNet);
    } else {
      ch1Raw = resampleFromBuffer(buf, tStart, dtSample, SCOPE_CAPTURE_SAMPLES, r1.net, gndNet);
      ch2Raw = resampleFromBuffer(buf, tStart, dtSample, SCOPE_CAPTURE_SAMPLES, r2.net, gndNet);
    }

    const isAc = String(cfg.coupling || 'DC').toUpperCase() === 'AC';
    if (isAc) {
      ch1Raw = applyAcCoupling(ch1Raw);
      ch2Raw = applyAcCoupling(ch2Raw);
    }

    // Trigger alignment
    const trigSrc = String(cfg.triggerSrc || 'ch1').toLowerCase() === 'ch2' ? ch2Raw : ch1Raw;
    const trigSlope = String(cfg.triggerSlope || 'rising').toLowerCase();
    const trigLevel = cfg.triggerLevelV !== undefined ? Number(cfg.triggerLevelV) : 2.5;

    const preTrigger = Math.floor(SCOPE_SAMPLES * 0.1); // 24
    const maxStart = SCOPE_CAPTURE_SAMPLES - SCOPE_SAMPLES; // 240
    let startIdx = maxStart;
    let triggered = false;

    for (let i = maxStart + preTrigger; i >= preTrigger + 1; i--) {
      const prev = trigSrc[i - 1];
      const cur = trigSrc[i];
      const hit = trigSlope === 'falling'
        ? (prev > trigLevel && cur <= trigLevel)
        : (prev < trigLevel && cur >= trigLevel);
      if (hit) {
        startIdx = i - preTrigger;
        triggered = true;
        break;
      }
    }

    const ch1Samples = ch1Raw.slice(startIdx, startIdx + SCOPE_SAMPLES);
    const ch2Samples = ch2Raw.slice(startIdx, startIdx + SCOPE_SAMPLES);

    let metricsCh1 = r1.net >= 0 ? computeMetrics(ch1Samples, dtSample) : { vpp: 0, vavg: 0, vmin: 0, vmax: 0, freqHz: 0, dutyPct: 0 };
    let metricsCh2 = r2.net >= 0 ? computeMetrics(ch2Samples, dtSample) : { vpp: 0, vavg: 0, vmin: 0, vmax: 0, freqHz: 0, dutyPct: 0 };

    // Decouple metrics per channel from display decimation so fast sources never truncate slow channels
    const pickChannelMetrics = (subRaw, dtMeas, dispMetrics, isUnderSampled, singleWindowOnly) => {
      const mRaw = isAc ? applyAcCoupling(subRaw) : subRaw;
      const measArr = singleWindowOnly ? mRaw : mRaw.slice(Math.floor(mRaw.length / 2));
      const subMetrics = computeMetrics(measArr, dtMeas);
      if (subMetrics.freqHz <= 0 && dispMetrics.freqHz > 0) {
        return dispMetrics;
      }
      if (isUnderSampled) {
        return {
          vpp: dispMetrics.vpp,
          vavg: dispMetrics.vavg,
          vmin: dispMetrics.vmin,
          vmax: dispMetrics.vmax,
          freqHz: subMetrics.freqHz,
          dutyPct: subMetrics.dutyPct
        };
      }
      return subMetrics;
    };

    const calcMeasParams = (tWinVal, freqHz, minPulseSec) => {
      const isNarrow = isFinite(minPulseSec) && minPulseSec < 50e-6;
      const cycles = isNarrow ? 3.37 : 10.37;
      const tMeasWin = Math.min(tWinVal, cycles / freqHz);
      let measSamples = SCOPE_SAMPLES;
      if (isFinite(minPulseSec) && minPulseSec > 0) {
        const needed = Math.ceil(tMeasWin / (minPulseSec * 0.22));
        if (needed > measSamples) {
          measSamples = Math.min(4096, needed);
        }
      }
      return { tMeasWin, measSamples, dtMeas: tMeasWin / measSamples };
    };

    if (needsAliasFree1 && needsAliasFree2 && Math.abs(ch1FreqHz - ch2FreqHz) <= 1e-6 * Math.max(ch1FreqHz, ch2FreqHz)) {
      const mp = calcMeasParams(tWin, ch1FreqHz, Math.min(ch1MinPulse, ch2MinPulse));
      const meas = synthesizeSubWindow(circuit, tNow, mp.tMeasWin, r1.net, r2.net, gndNet, mp.measSamples, true);
      metricsCh1 = pickChannelMetrics(meas.ch1Raw, mp.dtMeas, metricsCh1, ch1UnderSampled, true);
      metricsCh2 = pickChannelMetrics(meas.ch2Raw, mp.dtMeas, metricsCh2, ch2UnderSampled, true);
    } else {
      if (needsAliasFree1) {
        const mp1 = calcMeasParams(tWin, ch1FreqHz, ch1MinPulse);
        const meas1 = synthesizeSubWindow(circuit, tNow, mp1.tMeasWin, r1.net, -1, gndNet, mp1.measSamples, true);
        metricsCh1 = pickChannelMetrics(meas1.ch1Raw, mp1.dtMeas, metricsCh1, ch1UnderSampled, true);
      }
      if (needsAliasFree2) {
        const mp2 = calcMeasParams(tWin, ch2FreqHz, ch2MinPulse);
        const meas2 = synthesizeSubWindow(circuit, tNow, mp2.tMeasWin, -1, r2.net, gndNet, mp2.measSamples, true);
        metricsCh2 = pickChannelMetrics(meas2.ch2Raw, mp2.dtMeas, metricsCh2, ch2UnderSampled, true);
      }
    }

    const frame = {
      ch1Samples,
      ch2Samples,
      metrics: {
        ch1: metricsCh1,
        ch2: metricsCh2
      },
      triggered
    };

    circuit.lastScopeFrame = frame;
    return frame;
  }

  return {
    createCircuitState,
    stepPhysics,
    sampleOscilloscope,
    normalizeTerminalKey
  };
})();
