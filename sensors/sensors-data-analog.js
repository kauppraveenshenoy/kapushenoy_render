/* ============================================================================
 * kapushenoy.com/sensors — Analog Sensor Modules (01 to 10)
 * Exports window.SensorsDataAnalog = { ITEMS }
 * Pure finite-math transfer functions, authentic manufacturer datasheet specs,
 * Arduino UNO R3 wiring, C++ sketches, and datasheet-reading quizzes.
 * ============================================================================ */

window.SensorsDataAnalog = (function () {
  'use strict';

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function num(p, key, fallback) {
    if (!p || typeof p !== 'object') return fallback;
    const n = Number(p[key]);
    return Number.isFinite(n) ? n : fallback;
  }

  function safeDiv(a, b, fallback) {
    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) < 1e-12) {
      return fallback;
    }
    const r = a / b;
    return Number.isFinite(r) ? r : fallback;
  }

  function fmt(v, digits) {
    const n = Number(v);
    return Number.isFinite(n) ? n.toFixed(digits) : '0';
  }

  function fmtOhms(ohms) {
    if (!Number.isFinite(ohms) || ohms < 0) return '0 Ω';
    if (ohms >= 1e6) return (ohms / 1e6).toFixed(2) + ' MΩ';
    if (ohms >= 1e3) return (ohms / 1e3).toFixed(2) + ' kΩ';
    return ohms.toFixed(0) + ' Ω';
  }

  function sampleCurve(xMin, xMax, count, fn) {
    const pts = [];
    const steps = Math.max(2, count);
    for (let i = 0; i < steps; i++) {
      const x = xMin + ((xMax - xMin) * i) / (steps - 1);
      const y = fn(x);
      pts.push({
        x: Number(x.toFixed(4)),
        y: Number.isFinite(y) ? Number(y.toFixed(4)) : 0
      });
    }
    return pts;
  }

  const ITEMS = [
    /* ========================================================================
     * 01. TMP36 Linear Analog Temperature Sensor
     * ======================================================================== */
    {
      id: 'tmp36',
      num: '01',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'thermal',
      name: 'TMP36 Linear Analog Temperature Sensor',
      partNo: 'Analog Devices TMP36GT9Z',
      tagline: 'Direct millivolt thermometer with 500 mV zero-degree offset for reading sub-zero temperatures on a single supply.',
      badge: '10 mV/°C · Linear',
      simLabId: 'tempFan',

      theory: {
        beginner: 'The TMP36 behaves like a tiny electronic ruler for heat. Every time the room warms up by 1 °C, its middle pin rises by exactly 10 millivolts (0.010 V). At 0 °C it outputs 0.500 V instead of 0 V so freezing temperatures still produce a positive voltage that an Arduino can read without negative power rails.',
        mechanism: 'Inside the three-pin TO-92 package sits a silicon bandgap temperature core. Two matched bipolar transistors run at a fixed ratio of collector current densities, producing a base-emitter voltage difference (ΔVbe) that is strictly proportional to absolute temperature in Kelvin. An internal amplifier scales that signal to 10 mV/°C and adds a precision 500 mV offset so the output stays linear across the full −40 °C to +125 °C range.',
        equation: 'Vout = 0.500 + 0.010 × T(°C)   ⇒   T(°C) = (Vout − 0.500) × 100',
        equationNote: 'Vout is measured in volts (0.10 V at −40 °C, 0.75 V at +25 °C, 1.75 V at +125 °C). With Arduino UNO default 5.0 V AREF, each 10-bit ADC step equals 4.88 mV, which sets temperature resolution to 0.49 °C per step. Switching to the 1.1 V internal reference sharpens resolution to 0.11 °C per step up to +60 °C.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (2.7 V to 5.5 V)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: '0.1 µF ceramic decoupling capacitor between +Vs and GND',
        wiringSummary: 'Hold the TO-92 package with the flat face pointing toward you and legs pointing down. Wire Pin 1 (left) to UNO 5V, Pin 2 (center) to A0, and Pin 3 (right) to GND. Place a 0.1 µF ceramic capacitor right beside Pin 1 and Pin 3 to suppress USB supply noise.',
        pins: [
          { pin: '1', name: '+Vs', dir: 'Power', uno: '5V', note: 'Supply rail from 2.7 V to 5.5 V (left leg facing flat side)' },
          { pin: '2', name: 'Vout', dir: 'Output', uno: 'A0', note: 'Linear 10 mV/°C analog signal with 500 mV offset at 0 °C' },
          { pin: '3', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common ground reference (right leg facing flat side)' }
        ],
        visualKind: 'tmp36',
        wires: [
          { from: 'UNO 5V', to: 'TMP36 Pin 1 (+Vs)', color: '#EF4444', label: '5V Supply' },
          { from: 'TMP36 Pin 2 (Vout)', to: 'UNO A0', color: '#0EA5E9', label: 'Analog Out' },
          { from: 'TMP36 Pin 3 (GND)', to: 'UNO GND', color: '#334155', label: 'GND' }
        ]
      },

      controls: [
        { key: 'tempC', label: 'Ambient Temperature', min: -50, max: 150, step: 1, default: 25, unit: '°C' },
        { key: 'vcc', label: 'Supply Voltage (Vs)', min: 2.2, max: 7.4, step: 0.1, default: 5.0, unit: 'V' },
        { key: 'vref', label: 'ADC Reference (AREF)', min: 1.1, max: 5.0, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const tempC = clamp(num(p, 'tempC', 25), -50, 150);
        const vcc = clamp(num(p, 'vcc', 5.0), 2.2, 7.4);
        const vref = clamp(num(p, 'vref', 5.0), 1.1, 5.0);

        const headroom = Math.max(0.1, vcc - 0.5);
        const rawV = 0.5 + 0.01 * tempC;
        const vOut = clamp(rawV, 0.05, Math.min(2.2, headroom));
        const adcFloat = safeDiv(vOut, vref, 0) * 1023;
        const adc = Math.round(clamp(adcFloat, 0, 1023));
        const stepC = safeDiv(vref, 1023, 0.005) / 0.01;
        const tMeasured = ((adc / 1023) * vref - 0.5) * 100;

        let danger = null;
        let warn = null;

        if (vcc > 7.0) {
          danger = 'Supply voltage (' + fmt(vcc, 1) + ' V) exceeds the 7.0 V Absolute Maximum Rating. Permanent silicon breakdown can destroy the TMP36 immediately. Power from UNO 5V or 3.3V.';
        } else if (vref > vcc + 0.05) {
          danger = 'ADC reference (' + fmt(vref, 1) + ' V) exceeds supply voltage (' + fmt(vcc, 1) + ' V). On ATmega328P, AREF must never exceed VCC or internal clamp diodes conduct.';
        } else if (vcc > 5.5) {
          warn = 'Supply (' + fmt(vcc, 1) + ' V) exceeds the 5.5 V recommended operating limit. Accuracy and long-term reliability are no longer guaranteed.';
        } else if (vcc < 2.7) {
          warn = 'Supply (' + fmt(vcc, 1) + ' V) is below the 2.7 V minimum operating spec. Internal bandgap reference drops out and readings drift downward.';
        } else if (vOut > vref) {
          warn = 'Sensor output (' + fmt(vOut, 2) + ' V) exceeds AREF (' + fmt(vref, 1) + ' V), saturating the 10-bit ADC at 1023. Increase AREF to measure above ' + fmt((vref - 0.5) * 100, 0) + ' °C.';
        } else if (tempC > 125) {
          warn = 'Temperature (' + fmt(tempC, 0) + ' °C) exceeds the 125 °C continuous rating. Extended operation up to 150 °C degrades long-term calibration.';
        } else if (tempC < -40) {
          warn = 'Temperature (' + fmt(tempC, 0) + ' °C) is below the −40 °C minimum spec. Output nears 0 V floor and accuracy degrades.';
        }

        const curvePts = sampleCurve(-50, 150, 41, (t) => clamp(0.5 + 0.01 * t, 0.05, Math.min(2.2, headroom)));

        return {
          primaryReadout: fmt(vOut, 3) + ' V  (' + fmt(tempC, 1) + ' °C)',
          secondaryReadout: 'ADC ' + adc + ' / 1023 (quantized ' + fmt(tMeasured, 1) + ' °C) · ' + fmt(stepC, 2) + ' °C/LSB',
          metrics: [
            { label: 'Output Voltage', val: fmt(vOut * 1000, 0) + ' mV', tone: vOut > vref ? 'amber' : 'emerald' },
            { label: '10-Bit ADC Code', val: adc + ' / 1023', tone: adc >= 1023 ? 'amber' : 'cobalt' },
            { label: 'ADC Step Size', val: fmt(stepC, 2) + ' °C/step', tone: stepC <= 0.25 ? 'teal' : 'violet' },
            { label: 'Supply Margin', val: vcc > 7.0 ? 'OVER ABS MAX' : (vcc < 2.7 || vcc > 5.5 ? 'OUT OF SPEC' : 'In Spec'), tone: vcc > 7.0 ? 'coral' : (vcc < 2.7 || vcc > 5.5 ? 'amber' : 'emerald') }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'TMP36 Transfer Curve (Vout vs Temperature)',
            xLabel: 'Temperature (°C)',
            yLabel: 'Output Voltage (V)',
            xMin: -50,
            xMax: 150,
            yMin: 0,
            yMax: 2.2,
            opX: tempC,
            opY: vOut,
            curvePts,
            safeMaxY: 1.75,
            absMaxY: 2.0
          },
          animState: {
            norm: clamp((tempC + 50) / 200, 0, 1),
            active: vcc >= 2.2,
            tempC,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Analog Devices',
        docRef: 'TMP35/TMP36/TMP37 Datasheet (Rev. H)',
        summary: 'Low-voltage precision centigrade temperature sensor with buffered 10 mV/°C analog output, 500 mV offset at 0 °C, and under 50 µA quiescent current.',
        specs: [
          {
            section: 'Power',
            param: 'Supply Voltage (Vs)',
            min: '2.7 V',
            typ: '5.0 V',
            max: '5.5 V',
            absMax: '7.0 V',
            decode: 'Always run inside the Min to Max operating window (2.7 V to 5.5 V). The 7.0 V Abs Max column is the survival ceiling, not a working voltage; crossing it risks permanent silicon failure.'
          },
          {
            section: 'Transfer',
            param: 'Output Scale Factor',
            min: '9.7 mV/°C',
            typ: '10.0 mV/°C',
            max: '10.3 mV/°C',
            absMax: '—',
            decode: 'This slope tells your code how many millivolts represent one degree Celsius. Multiply voltage in volts by 100 after subtracting the 0.500 V offset.'
          },
          {
            section: 'Transfer',
            param: 'Output Voltage at +25 °C',
            min: '730 mV',
            typ: '750 mV',
            max: '770 mV',
            absMax: '—',
            decode: 'Quick breadboard sanity check: at room temperature (~25 °C), a multimeter on Pin 2 should read about 0.75 V. If it reads 0 V or 5 V, check your pin orientation.'
          },
          {
            section: 'Accuracy',
            param: 'Temperature Error (−40 to +125 °C)',
            min: '−2.0 °C',
            typ: '±1.0 °C',
            max: '+2.0 °C',
            absMax: '—',
            decode: 'Even with a perfect ADC, any individual TMP36 can be off by up to ±2 °C over temperature. Do not display 4 decimal places of fake precision without calibration.'
          },
          {
            section: 'Operating',
            param: 'Specified Temperature Range',
            min: '−40 °C',
            typ: '25 °C',
            max: '+125 °C',
            absMax: '+150 °C',
            decode: 'Guaranteed accuracy holds from −40 °C to +125 °C. Above 125 °C the sensor still responds up to 150 °C, but long-term drift increases.'
          },
          {
            section: 'Power',
            param: 'Quiescent Supply Current',
            min: '—',
            typ: '35 µA',
            max: '50 µA',
            absMax: '—',
            decode: 'Tiny 50 µA draw produces under 0.25 mW of heat inside the chip, keeping self-heating below 0.1 °C in still air so the sensor measures room air rather than itself.'
          },
          {
            section: 'Output',
            param: 'Load Capacitance / Output Current',
            min: '0 nF',
            typ: '0.1 nF',
            max: '10 nF / 50 µA',
            absMax: 'Short-circuit safe',
            decode: 'The output stage is weak (50 µA max) and oscillates if driving long shielded cables over 10 nF. Add a 750 Ω series resistor on Vout if wiring over 1 meter.'
          },
          {
            section: 'Thermal',
            param: 'Thermal Resistance (TO-92, θJA)',
            min: '—',
            typ: '180 °C/W',
            max: '—',
            absMax: 'Tj 150 °C',
            decode: 'Tells how many degrees the silicon die heats up per watt dissipated. Multiply power (Vs × Is) by 180 °C/W to verify self-heating stays tiny.'
          }
        ],
        proTip: 'Place a 0.1 µF ceramic capacitor directly across Pin 1 (+Vs) and Pin 3 (GND) and average 16 ADC samples in code. For room-temperature projects (0 to 50 °C), enable analogReference(INTERNAL) (1.1 V) to jump from 0.49 °C to 0.11 °C per ADC step.',
        commonMistake: 'Reading the TO-92 pinout from the curved back side instead of the flat face reverses +Vs and GND. The TMP36 heats up rapidly (often scorching hot to the touch) and outputs rail voltage until power is cut.'
      },

      code: {
        title: 'TMP36 Linear Temperature Reader (Arduino UNO R3)',
        snippet: `// TMP36 Pin 1 (+Vs) -> 5V, Pin 2 (Vout) -> A0, Pin 3 (GND) -> GND
const int PIN_TMP36 = A0;
const float VREF = 5.0; // Measure actual 5V rail with multimeter for best accuracy

void setup() {
  Serial.begin(9600);
}

void loop() {
  // Average 16 samples to reject USB 5V rail ripple
  long sum = 0;
  for (int i = 0; i < 16; i++) {
    sum += analogRead(PIN_TMP36);
    delay(2);
  }
  float adcAvg = sum / 16.0;
  float vOut = (adcAvg / 1023.0) * VREF;
  float tempC = (vOut - 0.500) * 100.0;

  Serial.print("Vout: ");
  Serial.print(vOut, 3);
  Serial.print(" V  |  Temp: ");
  Serial.print(tempC, 1);
  Serial.println(" C");
  delay(500);
}`
      },

      quiz: {
        question: 'Your multimeter measures 0.750 V on TMP36 Pin 2 at room temperature, and you want to run the sensor off a 9 V battery directly on Pin 1. Checking the datasheet table above, what happens?',
        options: [
          {
            text: 'It reads 25 °C cleanly because the internal amplifier regulates up to 12 V.',
            ok: false,
            explain: 'Look at the Supply Voltage row: recommended Max is 5.5 V and Absolute Maximum is 7.0 V. There is no 12 V regulator inside the TMP36.'
          },
          {
            text: '9 V exceeds the 7.0 V Absolute Maximum Rating and can permanently damage the chip.',
            ok: true,
            explain: 'Correct. Even though 0.750 V corresponds to 25 °C under normal power, applying 9 V to +Vs exceeds the 7.0 V Absolute Maximum Rating. Always power from a 2.7 V to 5.5 V rail.'
          },
          {
            text: 'The output scale factor doubles to 20 mV/°C so you divide the reading by 2.',
            ok: false,
            explain: 'TMP36 output is non-ratiometric (fixed 10 mV/°C across 2.7 V to 5.5 V), and 9 V exceeds the 7.0 V breakdown ceiling.'
          }
        ]
      }
    },

    /* ========================================================================
     * 02. NTC 10kΩ Thermistor B3950
     * ======================================================================== */
    {
      id: 'ntc10k',
      num: '02',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'thermal',
      name: 'NTC 10kΩ Thermistor (B3950)',
      partNo: 'Vishay NTCLE100E3103JB0 (10k β=3950)',
      tagline: 'High-sensitivity ceramic semiconductor resistor whose resistance drops exponentially as temperature rises.',
      badge: 'Steinhart-Hart · β=3950 K',
      simLabId: 'tempFan',

      theory: {
        beginner: 'Unlike the TMP36, a thermistor has no amplifier or brain inside. It is simply a tiny bead of special ceramic whose electrical resistance shrinks dramatically when warmed: around 10,000 Ω at room temperature, plunging below 1,000 Ω in boiling water. Pairing it with one ordinary 10 kΩ resistor turns that changing resistance into a voltage Arduino can read.',
        mechanism: 'NTC stands for Negative Temperature Coefficient. Inside the sintered metal-oxide bead (manganese, nickel, and cobalt oxides), electrons are bound in a semiconducting crystal lattice. Thermal energy kicks exponentially more electrons into the conduction band as temperature rises, so resistance falls according to the Arrhenius / Steinhart-Hart β-parameter law. Because resistance is nonlinear, firmware computes temperature in Kelvin using a natural logarithm.',
        equation: 'R(T) = R0 · exp( β · (1/T − 1/T0) )   |   Vout = Vcc · Rfixed / (R(T) + Rfixed)',
        equationNote: 'Temperatures T and T0 must be in Kelvin (K = °C + 273.15). Here R0 = 10 kΩ at T0 = 298.15 K (25 °C) and β = 3950 K. Wiring NTC from Vcc to A0 and Rfixed from A0 to GND makes Vout rise with temperature and cancels Vcc variation in the ADC ratio.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (Ratiometric Divider)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: '10 kΩ ±1% metal-film fixed divider resistor + optional 0.1 µF filter cap',
        wiringSummary: 'Connect one lead of the 10k NTC thermistor to UNO 5V and the other lead to the breadboard midpoint node. Connect a 10 kΩ 1% fixed resistor from that same midpoint to GND, and run a jumper from the midpoint to UNO A0.',
        pins: [
          { pin: '1', name: 'NTC Lead A', dir: 'Passive', uno: '5V', note: 'Non-polarized thermistor lead tied to 5V reference rail' },
          { pin: '2', name: 'NTC Lead B', dir: 'Output', uno: 'A0', note: 'Divider midpoint shared with Rfixed (10 kΩ to GND)' },
          { pin: 'R1', name: 'Rfixed (10k)', dir: 'Ground', uno: 'GND', note: 'Precision 1% resistor matching R0 = 10 kΩ centers peak sensitivity at 25 °C' }
        ],
        visualKind: 'ntc10k',
        wires: [
          { from: 'UNO 5V', to: 'NTC Lead A', color: '#EF4444', label: '5V Top Rail' },
          { from: 'Divider Midpoint', to: 'UNO A0', color: '#0EA5E9', label: 'Vout Divider' },
          { from: 'Rfixed Bottom', to: 'UNO GND', color: '#334155', label: 'GND' }
        ]
      },

      controls: [
        { key: 'tempC', label: 'Probe Temperature', min: -40, max: 150, step: 1, default: 25, unit: '°C' },
        { key: 'rFixed', label: 'Fixed Resistor (Rfixed)', min: 0.5, max: 100, step: 0.5, default: 10, unit: 'kΩ' },
        { key: 'vcc', label: 'Supply Voltage (Vcc)', min: 3.3, max: 5.5, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const tempC = clamp(num(p, 'tempC', 25), -40, 150);
        const rFixedK = clamp(num(p, 'rFixed', 10), 0.5, 100);
        const vcc = clamp(num(p, 'vcc', 5.0), 3.3, 5.5);

        const R0 = 10000;
        const T0 = 298.15;
        const BETA = 3950;
        const rFixed = rFixedK * 1000;

        const rNtcAt = (tc) => {
          const tk = tc + 273.15;
          return R0 * Math.exp(BETA * (1 / tk - 1 / T0));
        };

        const rNtc = rNtcAt(tempC);
        const vOut = vcc * safeDiv(rFixed, rNtc + rFixed, 0.5);
        const adc = Math.round(clamp(safeDiv(vOut, vcc, 0.5) * 1023, 0, 1023));
        const currentA = safeDiv(vcc, rNtc + rFixed, 0);
        const pNtcMw = currentA * currentA * rNtc * 1000;
        const dissipationMwPerK = 7.0; // Vishay NTCLE100E3 still air
        const selfHeatC = pNtcMw / dissipationMwPerK;

        // Local sensitivity dV/dT (mV/°C)
        const vPlus = vcc * safeDiv(rFixed, rNtcAt(tempC + 0.5) + rFixed, 0.5);
        const vMinus = vcc * safeDiv(rFixed, rNtcAt(tempC - 0.5) + rFixed, 0.5);
        const dvDtMv = (vPlus - vMinus) * 1000;

        let danger = null;
        let warn = null;

        if (tempC > 125) {
          danger = 'Temperature (' + fmt(tempC, 0) + ' °C) exceeds the 125 °C epoxy coating limit. Standard epoxy-beaded NTC thermistors blister above 125 °C; switch to a glass-sealed probe.';
        } else if (selfHeatC > 1.0) {
          danger = 'Severe self-heating (' + fmt(selfHeatC, 2) + ' °C error at ' + fmt(pNtcMw, 1) + ' mW). Fixed resistor is too small, letting divider current warm the thermistor bead. Increase Rfixed to 10 kΩ.';
        } else if (selfHeatC > 0.25) {
          warn = 'Noticeable self-heating (' + fmt(selfHeatC, 2) + ' °C offset, ' + fmt(pNtcMw, 2) + ' mW). Raise Rfixed to keep bead dissipation under 1.5 mW.';
        } else if (dvDtMv < 8) {
          warn = 'Low divider slope (' + fmt(dvDtMv, 1) + ' mV/°C) at ' + fmt(tempC, 0) + ' °C because Rfixed (' + fmt(rFixedK, 1) + ' kΩ) is far from R_NTC (' + fmtOhms(rNtc) + '). Match Rfixed near R_NTC for best resolution.';
        }

        const curvePts = sampleCurve(-40, 150, 39, (tc) => {
          const r = rNtcAt(tc);
          return vcc * safeDiv(rFixed, r + rFixed, 0.5);
        });

        return {
          primaryReadout: fmt(vOut, 3) + ' V  (R = ' + fmtOhms(rNtc) + ')',
          secondaryReadout: 'ADC ' + adc + ' / 1023 · Slope ' + fmt(dvDtMv, 1) + ' mV/°C · Self-heat +' + fmt(selfHeatC, 2) + ' °C',
          metrics: [
            { label: 'NTC Resistance', val: fmtOhms(rNtc), tone: 'cobalt' },
            { label: 'Divider Voltage', val: fmt(vOut, 3) + ' V', tone: 'emerald' },
            { label: 'Local Sensitivity', val: fmt(dvDtMv, 1) + ' mV/°C', tone: dvDtMv < 8 ? 'amber' : 'teal' },
            { label: 'Self-Heating', val: '+' + fmt(selfHeatC, 2) + ' °C', tone: selfHeatC > 1.0 ? 'coral' : (selfHeatC > 0.25 ? 'amber' : 'violet') }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'NTC 10k Divider Curve (Vout vs Temperature)',
            xLabel: 'Temperature (°C)',
            yLabel: 'Divider Output (V)',
            xMin: -40,
            xMax: 150,
            yMin: 0,
            yMax: 5.5,
            opX: tempC,
            opY: vOut,
            curvePts,
            safeMaxY: vcc * 0.92,
            absMaxY: 5.5
          },
          animState: {
            norm: clamp((tempC + 40) / 190, 0, 1),
            active: true,
            tempC,
            rNtc,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Vishay BCcomponents',
        docRef: 'NTCLE100E3 Radial Leaded NTC Thermistors (Doc 29049)',
        summary: 'Epoxy-coated 10 kΩ NTC thermistor with high −4.4%/°C sensitivity near room temperature and ratiometric divider immunity to supply drift.',
        specs: [
          {
            section: 'Transfer',
            param: 'Zero-Power Resistance at 25 °C (R25)',
            min: '9.5 kΩ',
            typ: '10.0 kΩ',
            max: '10.5 kΩ',
            absMax: '—',
            decode: 'The nominal 10 kΩ label only holds at exactly 25 °C with negligible measuring current. A ±5% (J-code) part can start at 9.5 to 10.5 kΩ; buy ±1% (F-code) for tighter accuracy.'
          },
          {
            section: 'Transfer',
            param: 'B-Value Constant (B25/85)',
            min: '3910 K',
            typ: '3950 K',
            max: '3990 K',
            absMax: '—',
            decode: 'Describes how steeply resistance falls between 25 °C and 85 °C. Plug this exact β value into the Steinhart-Hart equation in your Arduino sketch.'
          },
          {
            section: 'Accuracy',
            param: 'Temp Coefficient at 25 °C (α)',
            min: '—',
            typ: '−4.39 %/°C',
            max: '—',
            absMax: '—',
            decode: 'Resistance drops over 4% for every single degree of warming, making thermistors nearly 10 times more sensitive than metallic RTD probes near 25 °C.'
          },
          {
            section: 'Thermal',
            param: 'Dissipation Factor in Still Air (δ)',
            min: '—',
            typ: '7.0 mW/K',
            max: '—',
            absMax: '—',
            decode: 'Divide the electrical power heating the bead (I² × R_NTC) by 7 mW/K to calculate how many degrees the probe warms itself above ambient air.'
          },
          {
            section: 'Power',
            param: 'Maximum Power Dissipation (25 °C)',
            min: '—',
            typ: '—',
            max: '500 mW',
            absMax: '500 mW',
            decode: '500 mW is the thermal destruction rating, NOT a sensing target. For accurate thermometry, keep bead power under 1 mW using a 10 kΩ divider.'
          },
          {
            section: 'Operating',
            param: 'Operating Temperature Range',
            min: '−40 °C',
            typ: '25 °C',
            max: '+125 °C',
            absMax: '+150 °C',
            decode: 'Standard epoxy lacquer protects the bead up to 125 °C. For 3D-printer hotends (200 to 300 °C), you must pick a glass-encapsulated thermistor.'
          },
          {
            section: 'Dynamic',
            param: 'Thermal Time Constant (Still Air)',
            min: '—',
            typ: '15 s',
            max: '—',
            absMax: '—',
            decode: 'Time to reach 63.2% of a sudden temperature jump in still air. Wait about 5 time constants (~75 s) for a bead in air to fully settle, or use thermal paste on a heatsink.'
          }
        ],
        proTip: 'Because both the divider and Arduino default ADC share the 5V rail, Vcc cancels out completely in R_NTC = Rfixed × (1023 / ADC − 1). Use a 1% metal-film resistor for Rfixed and measure it once with an ohmmeter.',
        commonMistake: 'Forgetting to convert Celsius to Kelvin (+273.15) inside the β-equation, or choosing a 1 kΩ fixed resistor that pumps excess current through the bead and creates a multi-degree self-heating offset.'
      },

      code: {
        title: 'NTC 10k B3950 Steinhart-Hart Reader (Arduino UNO R3)',
        snippet: `// Wiring: 5V -> NTC 10k -> A0 -> Rfixed (10k) -> GND
const int PIN_NTC = A0;
const float R_FIXED = 10000.0; // Measure actual resistor for best accuracy
const float R0 = 10000.0;      // Nominal NTC resistance at 25 C
const float T0 = 298.15;       // 25 C in Kelvin
const float BETA = 3950.0;     // Datasheet B25/85 constant

void setup() {
  Serial.begin(9600);
}

void loop() {
  int adc = analogRead(PIN_NTC);
  if (adc <= 0 || adc >= 1023) {
    Serial.println("Open or shorted thermistor check wiring");
    delay(500);
    return;
  }
  // Ratiometric formula: supply voltage Vcc cancels out cleanly
  float rNtc = R_FIXED * (1023.0 / adc - 1.0);
  float invT = (1.0 / T0) + (log(rNtc / R0) / BETA);
  float tempC = (1.0 / invT) - 273.15;

  Serial.print("R_NTC: ");
  Serial.print(rNtc, 0);
  Serial.print(" ohm  |  Temp: ");
  Serial.print(tempC, 2);
  Serial.println(" C");
  delay(500);
}`
      },

      quiz: {
        question: 'If a 10 kΩ NTC thermistor dissipates 14 mW in a poorly chosen voltage divider in still air (dissipation factor δ = 7.0 mW/K), how much false self-heating error appears in your reading?',
        options: [
          {
            text: 'About +0.1 °C because thermistors never self-heat below 500 mW.',
            ok: false,
            explain: '500 mW is the damage limit, not the zero-error limit. Even a few milliwatts warm the tiny bead noticeably.'
          },
          {
            text: 'About +2.0 °C above the true ambient air temperature.',
            ok: true,
            explain: 'Correct. ΔT = P / δ = 14 mW ÷ 7.0 mW/K = +2.0 °C. Keeping divider current small with Rfixed ≥ 10 kΩ avoids this hidden bias.'
          },
          {
            text: 'About −2.0 °C because NTC has a negative temperature coefficient.',
            ok: false,
            explain: 'Electrical power always adds heat (warming the bead), which lowers R_NTC and makes your firmware report a higher (positive offset) temperature.'
          }
        ]
      }
    },

    /* ========================================================================
     * 03. GL5528 CdS Photoresistor / LDR
     * ======================================================================== */
    {
      id: 'ldr',
      num: '03',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'optical',
      name: 'GL5528 CdS Photoresistor (LDR)',
      partNo: 'Senba Optoelectronic GL5528',
      tagline: 'Light-controlled resistor spanning 1 MΩ in darkness down to under 1 kΩ in bright daylight.',
      badge: '10 kΩ..1 MΩ · 540 nm Peak',
      simLabId: 'nightLamp',

      theory: {
        beginner: 'An LDR (Light Dependent Resistor) acts like a solar dimmer valve for electricity. In total darkness it blocks current almost completely (over 1,000,000 Ω). Shine a desk lamp on the zig-zag track on its face and resistance collapses by more than a thousand times, letting a simple voltage divider tell your Arduino whether it is dusk, indoor lighting, or direct sun.',
        mechanism: 'The reddish serpentine pattern on top is cadmium sulfide (CdS), a wide-bandgap photoconductive semiconductor whose peak spectral response sits near 540 nm (green-yellow, matching the human eye). Incoming photons with energy above the bandgap knock valence electrons free into the conduction band. Resistance follows a power law R ∝ L^(−γ), where γ (typically 0.7 for GL5528) sets the log-log slope.',
        equation: 'R_LDR ≈ R10 · (L / 10)^(−γ)   |   Vout = Vcc · Rpull / (R_LDR + Rpull)',
        equationNote: 'L is illuminance in lux, R10 ≈ 15 kΩ is the resistance at 10 lux, and γ ≈ 0.7 is the datasheet gamma slope. Putting the LDR on top (5V to A0) and Rpull to GND makes Vout rise as light brightens.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (Divider Supply)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: '10 kΩ fixed pull-down resistor (adjust to 47 kΩ for dim twilight detection)',
        wiringSummary: 'Wire one non-polarized leg of the GL5528 LDR to UNO 5V and the second leg to the divider node. Wire a 10 kΩ pull-down resistor from that node to GND, and jump the node to UNO A0.',
        pins: [
          { pin: '1', name: 'LDR Lead 1', dir: 'Passive', uno: '5V', note: 'Non-polarized CdS photoresistor terminal connected to 5V' },
          { pin: '2', name: 'LDR Lead 2', dir: 'Output', uno: 'A0', note: 'Divider output voltage rising with brightness' },
          { pin: 'R1', name: 'Rpull (10k)', dir: 'Ground', uno: 'GND', note: 'Pull-down resistor setting the twilight/daylight voltage knee' }
        ],
        visualKind: 'ldr',
        wires: [
          { from: 'UNO 5V', to: 'LDR Lead 1', color: '#EF4444', label: '5V Supply' },
          { from: 'Divider Node', to: 'UNO A0', color: '#0EA5E9', label: 'Light Signal' },
          { from: 'Rpull Bottom', to: 'UNO GND', color: '#334155', label: 'GND' }
        ]
      },

      controls: [
        { key: 'lux', label: 'Illuminance', min: 0, max: 1000, step: 5, default: 50, unit: 'lux' },
        { key: 'rPull', label: 'Pull-Down Resistor (Rpull)', min: 0.4, max: 100, step: 0.4, default: 10, unit: 'kΩ' },
        { key: 'vcc', label: 'Divider Supply (Vcc)', min: 3.3, max: 6.5, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const lux = clamp(num(p, 'lux', 50), 0, 1000);
        const rPullK = clamp(num(p, 'rPull', 10), 0.4, 100);
        const vcc = clamp(num(p, 'vcc', 5.0), 3.3, 6.5);

        const rPull = rPullK * 1000;
        const rLdrAt = (lx) => {
          if (lx <= 0.025) return 1.2e6;
          return clamp(15000 * Math.pow(lx / 10, -0.7), 350, 1.2e6);
        };

        const rLdr = rLdrAt(lux);
        const vOut = vcc * safeDiv(rPull, rLdr + rPull, 0);
        const adc = Math.round(clamp(safeDiv(vOut, 5.0, 0) * 1023, 0, 1023));
        const iMa = safeDiv(vcc, rLdr + rPull, 0) * 1000;
        const pLdrMw = (iMa * 1e-3) * (iMa * 1e-3) * rLdr * 1000;
        const rThev = safeDiv(rLdr * rPull, rLdr + rPull, 0);

        let lightBand = 'Darkness';
        if (lux >= 500) lightBand = 'Bright Office / Daylight';
        else if (lux >= 100) lightBand = 'Room Lighting';
        else if (lux >= 10) lightBand = 'Dim Twilight';
        else if (lux > 0) lightBand = 'Moonlight / Dusk';

        let danger = null;
        let warn = null;

        if (vOut > 5.5) {
          danger = 'Divider output (' + fmt(vOut, 2) + ' V) exceeds Arduino UNO A0 pin Absolute Maximum (5.5 V). High voltage damages ATmega328P input clamp diodes. Power the divider from 5V.';
        } else if (vcc > 5.5) {
          warn = 'Divider supply (' + fmt(vcc, 1) + ' V) exceeds UNO 5V logic rail. When bright light lowers R_LDR, Vout can exceed 5.5 V and damage pin A0.';
        } else if (rPullK < 1.0) {
          warn = 'Pull-down resistor (' + fmt(rPullK, 1) + ' kΩ) is very low, drawing ' + fmt(iMa, 1) + ' mA in bright light and shrinking dark-room signal swing. Use 10 kΩ for general lighting.';
        } else if (rThev > 10000 && lux > 5) {
          warn = 'Divider source impedance (' + fmtOhms(rThev) + ') exceeds UNO 10 kΩ ADC spec. Add a 0.1 µF capacitor from A0 to GND or lower Rpull toward 10 kΩ.';
        }

        const curvePts = sampleCurve(0, 1000, 41, (lx) => {
          const r = rLdrAt(lx);
          return vcc * safeDiv(rPull, r + rPull, 0);
        });

        return {
          primaryReadout: fmt(vOut, 2) + ' V  (' + lightBand + ')',
          secondaryReadout: 'R_LDR ' + fmtOhms(rLdr) + ' · ADC ' + adc + ' / 1023 · P_LDR ' + fmt(pLdrMw, 1) + ' mW',
          metrics: [
            { label: 'LDR Resistance', val: fmtOhms(rLdr), tone: 'cobalt' },
            { label: 'Divider Voltage', val: fmt(vOut, 2) + ' V', tone: vOut > 5.5 ? 'coral' : 'emerald' },
            { label: '10-Bit ADC Code', val: adc + ' / 1023', tone: 'teal' },
            { label: 'Source Impedance', val: fmtOhms(rThev), tone: rThev > 10000 ? 'amber' : 'violet' }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'GL5528 Divider Response (Vout vs Illuminance)',
            xLabel: 'Illuminance (lux)',
            yLabel: 'Output Voltage (V)',
            xMin: 0,
            xMax: 1000,
            yMin: 0,
            yMax: 6.5,
            opX: lux,
            opY: vOut,
            curvePts,
            safeMaxY: 5.0,
            absMaxY: 5.5
          },
          animState: {
            norm: clamp(lux / 1000, 0, 1),
            active: lux > 0,
            lux,
            rLdr,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Senba Optoelectronic',
        docRef: 'GL5528 CdS Photoconductive Cell Specification',
        summary: '5 mm epoxy-encapsulated cadmium sulfide photoresistor with human-eye 540 nm peak spectral response and 1000:1 dark-to-light resistance ratio.',
        specs: [
          {
            section: 'Optical',
            param: 'Light Resistance at 10 lux',
            min: '10 kΩ',
            typ: '15 kΩ',
            max: '20 kΩ',
            absMax: '—',
            decode: 'Notice the wide 2:1 manufacturing tolerance (10 to 20 kΩ at 10 lux). Never expect two LDRs to report the exact same lux without calibrating a threshold per unit.'
          },
          {
            section: 'Optical',
            param: 'Dark Resistance (0 lux, 10 s)',
            min: '1.0 MΩ',
            typ: '2.0 MΩ',
            max: '—',
            absMax: '—',
            decode: 'After 10 seconds in complete darkness, resistance climbs past 1 MΩ. In a 10 kΩ divider, Vout drops below 0.05 V (ADC under 10), giving a clean darkness trigger.'
          },
          {
            section: 'Transfer',
            param: 'Gamma Value (γ at 10–100 lux)',
            min: '0.6',
            typ: '0.7',
            max: '0.8',
            absMax: '—',
            decode: 'Slope on a log(R) vs log(lux) datasheet graph. A 10× jump in light lowers resistance by a factor of 10^0.7 ≈ 5×.'
          },
          {
            section: 'Optical',
            param: 'Spectral Peak Wavelength',
            min: '—',
            typ: '540 nm',
            max: '—',
            absMax: '—',
            decode: 'Peaks in green-yellow visible light, closely matching human eye sensitivity. Unlike photodiodes, CdS ignores most infrared LEDs.'
          },
          {
            section: 'Dynamic',
            param: 'Response Time (Rise / Fall)',
            min: '—',
            typ: '20 ms / 30 ms',
            max: '—',
            absMax: '—',
            decode: 'CdS cells are sluggish compared to silicon photodiodes (microseconds). They work cleanly for automatic night lamps, but cannot track fast laser beams or IR remotes.'
          },
          {
            section: 'Power',
            param: 'Max Power Dissipation (25 °C)',
            min: '—',
            typ: '—',
            max: '100 mW',
            absMax: '100 mW',
            decode: 'At 5 V with a 10 kΩ pull-down resistor, worst-case LDR dissipation is only 0.625 mW (when R_LDR = Rpull), giving over 150× safety margin.'
          },
          {
            section: 'Absolute Max',
            param: 'Maximum Applied Voltage (DC)',
            min: '—',
            typ: '5 V',
            max: '—',
            absMax: '150 V',
            decode: 'The LDR itself withstands 150 V DC, but the Arduino A0 pin connected to it only tolerates 5.5 V max. Always design to the lowest Abs Max in the circuit.'
          }
        ],
        proTip: 'Add software hysteresis (for example, turn a night lamp ON when ADC < 280 and OFF when ADC > 360) so passing shadows or lamp bounce never cause rapid relay chatter at dusk.',
        commonMistake: 'Wiring the LDR directly between 5V and A0 without a pull-down resistor. Without Rpull to form a divider, almost no current flows into A0 and the reading stays stuck near 1023 even in pitch darkness.'
      },

      code: {
        title: 'GL5528 Automatic Night Lamp with Hysteresis (Arduino UNO R3)',
        snippet: `// Wiring: 5V -> GL5528 LDR -> A0 -> 10k resistor -> GND
const int PIN_LDR = A0;
const int PIN_LAMP = 9;
const float R_PULL = 10000.0;
bool lampOn = false;

void setup() {
  pinMode(PIN_LAMP, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int adc = analogRead(PIN_LDR);
  float rLdr = (adc > 0) ? R_PULL * (1023.0 / adc - 1.0) : 1200000.0;
  float estLux = 10.0 * pow(15000.0 / max(rLdr, 350.0), 1.0 / 0.7);

  // Hysteresis prevents rapid flicker near dusk
  if (!lampOn && adc < 280) lampOn = true;
  if (lampOn && adc > 360)  lampOn = false;
  digitalWrite(PIN_LAMP, lampOn ? HIGH : LOW);

  Serial.print("ADC: ");
  Serial.print(adc);
  Serial.print("  |  Est Lux: ");
  Serial.print(estLux, 1);
  Serial.print("  |  Lamp: ");
  Serial.println(lampOn ? "ON" : "OFF");
  delay(250);
}`
      },

      quiz: {
        question: 'You want to build a high-speed optical tachometer that counts 2,000 laser pulses per second (0.5 ms per pulse). Checking the GL5528 datasheet table, why is this LDR the wrong sensor?',
        options: [
          {
            text: 'Its 20 ms rise and 30 ms fall response time is 40 to 60 times slower than a 0.5 ms pulse.',
            ok: true,
            explain: 'Correct. CdS photoconductive carriers recombine slowly (20 to 30 ms), blurring rapid pulses into a steady average. Use a silicon photodiode or phototransistor instead.'
          },
          {
            text: 'Its 150 V maximum voltage rating prevents it from operating at 5 V.',
            ok: false,
            explain: '150 V is the Absolute Maximum ceiling, not a minimum required voltage. LDRs work cleanly at 3.3 V or 5 V.'
          },
          {
            text: 'Its dark resistance is below 10 kΩ so it cannot turn off between pulses.',
            ok: false,
            explain: 'Dark resistance is ≥ 1.0 MΩ (very high). The bottleneck for fast pulses is its 20–30 ms response time.'
          }
        ]
      }
    },

    /* ========================================================================
     * 04. 10kΩ Linear Rotary Potentiometer
     * ======================================================================== */
    {
      id: 'pot10k',
      num: '04',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'motion',
      name: '10kΩ Linear Rotary Potentiometer',
      partNo: 'Bourns PTV09A-4020F-B103',
      tagline: 'Ratiometric 270-degree mechanical voltage divider showcasing 10-bit ADC quantization and source impedance.',
      badge: '0..270° · Ratiometric',
      simLabId: 'potDimmer',

      theory: {
        beginner: 'Inside a rotary knob sits a curved strip of resistive material connected between 5 V at one end and 0 V at the other. Turning the shaft slides a tiny metal finger (the wiper) along that strip, tapping off any voltage smoothly between 0 V and 5 V in exact proportion to the shaft angle.',
        mechanism: 'The Bourns B103 code tells you two specs at once: B means linear taper (uniform resistance per degree across the 270° mechanical travel) and 103 means 10 × 10³ = 10 kΩ end-to-end. Looking back into the wiper pin, the Arduino ADC sees the upper and lower track halves in parallel, creating a Thevenin source resistance Rth = Rtotal · α(1 − α) that peaks at Rtotal / 4 at mid-rotation (2.5 kΩ for a 10 kΩ pot, comfortably below the ATmega328P 10 kΩ ADC limit).',
        equation: 'Vout = Vcc · (θ / 270°)   |   ADC = round(1023 · θ / 270°)   |   Rth = Rtotal · α(1 − α)',
        equationNote: 'α = θ / 270° is the normalized wiper position (0 to 1). Because Vout and the Arduino ADC reference both scale with Vcc, supply fluctuations cancel out completely in the digital ADC reading.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (Ratiometric to AREF)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: 'None required for 10 kΩ track (optional 0.1 µF wiper cap for long leads)',
        wiringSummary: 'Connect outer Pin 1 (CCW end) to UNO GND, outer Pin 3 (CW end) to UNO 5V, and center Pin 2 (wiper) directly to UNO A0. Swapping Pin 1 and Pin 3 simply reverses clockwise and counter-clockwise direction.',
        pins: [
          { pin: '1', name: 'CCW End', dir: 'Ground', uno: 'GND', note: 'Counter-clockwise end of 10 kΩ carbon element (0° = 0 V)' },
          { pin: '2', name: 'Wiper', dir: 'Output', uno: 'A0', note: 'Sliding tap delivering 0 V to Vcc linearly across 270°' },
          { pin: '3', name: 'CW End', dir: 'Power', uno: '5V', note: 'Clockwise end of resistive track (270° = Vcc)' }
        ],
        visualKind: 'pot10k',
        wires: [
          { from: 'UNO GND', to: 'Pot Pin 1 (CCW)', color: '#334155', label: 'GND (0°)' },
          { from: 'Pot Pin 2 (Wiper)', to: 'UNO A0', color: '#0EA5E9', label: 'Wiper Out' },
          { from: 'UNO 5V', to: 'Pot Pin 3 (CW)', color: '#EF4444', label: '5V (270°)' }
        ]
      },

      controls: [
        { key: 'angle', label: 'Shaft Angle', min: 0, max: 270, step: 1, default: 135, unit: '°' },
        { key: 'rTotal', label: 'Potentiometer Resistance', min: 0.5, max: 200, step: 0.5, default: 10, unit: 'kΩ' },
        { key: 'vcc', label: 'Supply Voltage (Vcc)', min: 3.3, max: 5.5, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const angle = clamp(num(p, 'angle', 135), 0, 270);
        const rTotalK = clamp(num(p, 'rTotal', 10), 0.5, 200);
        const vcc = clamp(num(p, 'vcc', 5.0), 3.3, 5.5);

        const alpha = angle / 270;
        const vOut = vcc * alpha;
        const adc = Math.round(clamp(alpha * 1023, 0, 1023));
        const rTotal = rTotalK * 1000;
        const rThev = rTotal * alpha * (1 - alpha);
        const pTrackMw = safeDiv(vcc * vcc, rTotal, 0) * 1000;
        const iTrackMa = safeDiv(vcc, rTotal, 0) * 1000;
        const degPerLsb = 270 / 1023;
        const quantAngle = (adc / 1023) * 270;

        let danger = null;
        let warn = null;

        if (pTrackMw > 50.0) {
          danger = 'Element dissipation (' + fmt(pTrackMw, 1) + ' mW at ' + fmt(iTrackMa, 1) + ' mA) exceeds Bourns PTV09 50 mW power rating. Track overheats and drifts permanently; use a 10 kΩ potentiometer.';
        } else if (rThev > 10000) {
          warn = 'Wiper Thevenin resistance (' + fmtOhms(rThev) + ') exceeds the ATmega328P 10 kΩ maximum ADC source impedance. The internal 14 pF sample-and-hold capacitor fails to settle cleanly between channels.';
        } else if (rTotalK > 40) {
          warn = 'A ' + fmt(rTotalK, 0) + ' kΩ pot reaches ' + fmtOhms(rTotal * 0.25) + ' source impedance at mid-travel (above UNO 10 kΩ ADC spec). Choose 10 kΩ for direct analogRead().';
        } else if (pTrackMw > 30.0) {
          warn = 'Low track resistance (' + fmt(rTotalK, 1) + ' kΩ) draws ' + fmt(iTrackMa, 1) + ' mA continuously (' + fmt(pTrackMw, 1) + ' mW). 10 kΩ uses 20× less idle power.';
        }

        const curvePts = sampleCurve(0, 270, 37, (deg) => vcc * (deg / 270));

        return {
          primaryReadout: fmt(vOut, 3) + ' V  (ADC ' + adc + ' / 1023)',
          secondaryReadout: fmt(quantAngle, 2) + '° quantized · Rth ' + fmtOhms(rThev) + ' · ' + fmt(degPerLsb, 3) + '°/LSB',
          metrics: [
            { label: 'Wiper Voltage', val: fmt(vOut, 3) + ' V', tone: 'emerald' },
            { label: '10-Bit ADC Code', val: adc + ' / 1023', tone: 'cobalt' },
            { label: 'Source Impedance', val: fmtOhms(rThev), tone: rThev > 10000 ? 'amber' : 'teal' },
            { label: 'Track Power', val: fmt(pTrackMw, 2) + ' mW', tone: pTrackMw > 50 ? 'coral' : (pTrackMw > 30 ? 'amber' : 'violet') }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'Linear Potentiometer Transfer Curve (Vout vs Angle)',
            xLabel: 'Shaft Angle (°)',
            yLabel: 'Wiper Voltage (V)',
            xMin: 0,
            xMax: 270,
            yMin: 0,
            yMax: 5.5,
            opX: angle,
            opY: vOut,
            curvePts,
            safeMaxY: vcc,
            absMaxY: 5.5
          },
          animState: {
            norm: alpha,
            active: true,
            angleDeg: angle,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Bourns',
        docRef: 'PTV09 Series 9 mm Insulated Shaft Potentiometer Datasheet',
        summary: 'Compact panel/breadboard 10 kΩ linear-taper rotary potentiometer with 270° electrical travel, 50 mW element rating, and 10,000-cycle rotational life.',
        specs: [
          {
            section: 'Electrical',
            param: 'Total Resistance (Code B103)',
            min: '8.0 kΩ',
            typ: '10.0 kΩ',
            max: '12.0 kΩ',
            absMax: '—',
            decode: 'B103 means Linear Taper (B) and 10 × 10³ Ω = 10 kΩ with ±20% tolerance. Because it works as a voltage divider ratio, that ±20% end-to-end tolerance cancels out completely.'
          },
          {
            section: 'Mechanical',
            param: 'Total Mechanical / Electrical Travel',
            min: '260°',
            typ: '270°',
            max: '280°',
            absMax: 'End-stop 0.3 N·m',
            decode: 'Standard single-turn pots do not spin 360°. Forcing the knob past its 0° or 270° mechanical stop snaps the internal plastic lug.'
          },
          {
            section: 'Power',
            param: 'Power Rating (Linear B Taper, 50 °C)',
            min: '—',
            typ: '—',
            max: '0.05 W (50 mW)',
            absMax: '50 mW',
            decode: 'At 5 V across 10 kΩ, power is V²/R = 2.5 mW (20× below limit). Using a 500 Ω pot at 5.5 V dissipates 60.5 mW and overheats the carbon film.'
          },
          {
            section: 'Electrical',
            param: 'Maximum Operating Voltage',
            min: '—',
            typ: '5 V',
            max: '50 V AC / 20 V DC',
            absMax: '50 V',
            decode: 'Even though the track handles 20 V DC, voltage applied must also keep V²/R below 50 mW AND keep wiper output under your microcontroller VCC.'
          },
          {
            section: 'Interface',
            param: 'Peak Wiper Source Impedance (Rth)',
            min: '0 Ω',
            typ: '2.5 kΩ (at 135°)',
            max: '3.0 kΩ',
            absMax: 'ADC spec ≤ 10 kΩ',
            decode: 'At mid-rotation, the ADC sees R/2 in parallel with R/2 = R/4. That is why 10 kΩ (2.5 kΩ max Rth) is the sweet spot for Arduino UNO, whereas 100 kΩ (25 kΩ max Rth) causes crosstalk.'
          },
          {
            section: 'Accuracy',
            param: 'Residual Resistance at End-Stops',
            min: '—',
            typ: '10 Ω',
            max: '20 Ω',
            absMax: '—',
            decode: 'Even twisted fully to 0° or 270°, tiny contact resistance leaves a few millivolts of deadband (ADC might stop at 2 or 1021 instead of 0 and 1023).'
          },
          {
            section: 'Mechanical',
            param: 'Rotational Life',
            min: '10,000 cycles',
            typ: '15,000 cycles',
            max: '—',
            absMax: '—',
            decode: 'Carbon wipers wear down mechanically over tens of thousands of turns. For continuous spinning shafts or robot wheels, switch to a contactless Hall or optical encoder.'
          }
        ],
        proTip: 'Always pick 10 kΩ linear (B103) for microcontroller knobs: it draws a negligible 0.5 mA at 5 V while keeping maximum source impedance at 2.5 kΩ—four times faster than the ATmega328P 10 kΩ ADC charging limit.',
        commonMistake: 'Buying an A103 (audio/logarithmic taper) potentiometer by accident for angle sensing, or connecting 5V to the center wiper pin and turning the knob to the GND end-stop, creating a direct 5V-to-GND short circuit.'
      },

      code: {
        title: '10k Potentiometer Angle & PWM Dimmer (Arduino UNO R3)',
        snippet: `// Wiring: Pin 1 -> GND, Pin 2 (Wiper) -> A0, Pin 3 -> 5V
const int PIN_POT = A0;
const int PIN_LED = 9; // PWM output

void setup() {
  pinMode(PIN_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int adc = analogRead(PIN_POT);           // 0..1023 (10-bit)
  float angleDeg = (adc / 1023.0) * 270.0; // Linear 0..270 deg
  int pwmDuty = adc >> 2;                  // Fast 10-bit to 8-bit (0..255)

  analogWrite(PIN_LED, pwmDuty);

  Serial.print("ADC: ");
  Serial.print(adc);
  Serial.print("  |  Angle: ");
  Serial.print(angleDeg, 1);
  Serial.print(" deg  |  PWM: ");
  Serial.println(pwmDuty);
  delay(100);
}`
      },

      quiz: {
        question: 'Why do Arduino engineers strongly prefer a 10 kΩ (B103) potentiometer over a 100 kΩ (B104) potentiometer when reading multiple analog channels directly?',
        options: [
          {
            text: 'A 100 kΩ pot exceeds the 50 mW element power rating at 5 V.',
            ok: false,
            explain: 'Higher resistance dissipates LESS power (P = V²/R = 0.25 mW for 100 kΩ). Low resistance (< 500 Ω) is what risks exceeding 50 mW.'
          },
          {
            text: 'A 100 kΩ pot only rotates 90° instead of 270°.',
            ok: false,
            explain: 'Mechanical rotation angle (270°) is independent of track resistance.'
          },
          {
            text: 'A 100 kΩ pot reaches 25 kΩ Thevenin impedance at mid-travel, exceeding the ATmega328P 10 kΩ ADC source impedance spec.',
            ok: true,
            explain: 'Correct. Peak wiper source impedance is Rtotal / 4. At 10 kΩ it peaks at 2.5 kΩ (fast, accurate ADC sampling); at 100 kΩ it peaks at 25 kΩ, causing sluggish charging and channel bleed.'
          }
        ]
      }
    },

    /* ========================================================================
     * 05. FSR-402 Force-Sensitive Resistor
     * ======================================================================== */
    {
      id: 'fsr402',
      num: '05',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'force',
      name: 'FSR-402 Force-Sensitive Resistor',
      partNo: 'Interlink Electronics FSR 402',
      tagline: 'Ultra-thin tactile polymer pressure pad whose conductance increases smoothly across 0.1 N to 10 N of finger force.',
      badge: '0.1..10 N · Tactile Pad',
      simLabId: 'potDimmer',

      theory: {
        beginner: 'An FSR-402 is a paper-thin flexible circle that senses how hard you press on it. Untouched, it behaves like an open switch (over 1,000,000 Ω). A gentle fingertip tap drops its resistance down near 10 kΩ, and a firm squeeze drives it near 1 kΩ, turning finger force into a smooth analog voltage.',
        mechanism: 'Two thin polyester layers sit separated by a tiny adhesive spacer ring: one sheet carries interlocking silver conductive fingers, and the facing sheet is coated with microscopic textured dots of semiconducting Polymer Thick Film (PTF) ink. Pushing the layers together bridges more conductive micro-contacts in parallel, so electrical conductance G = 1/R rises almost linearly with applied force F while resistance R drops inversely.',
        equation: 'G = 1 / R_FSR ∝ F^0.78   |   Vout = Vcc · Rm / (Rm + R_FSR)',
        equationNote: 'Rm is the fixed measuring pull-down resistor (typically 10 kΩ). Changing Rm reshapes the entire voltage-vs-force curve: large Rm (47–100 kΩ) maximizes light-touch sensitivity, while smaller Rm (3.3–10 kΩ) expands heavy-press headroom.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (Divider Supply)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: '10 kΩ measuring pull-down resistor Rm (do not solder directly to FSR tabs without heat sink)',
        wiringSummary: 'Seat the FSR-402 crimp pins in the breadboard (never hold a hot soldering iron on the plastic tail). Connect one pin to UNO 5V, the other pin to UNO A0, and wire a 10 kΩ pull-down resistor Rm from A0 to GND.',
        pins: [
          { pin: '1', name: 'FSR Pin 1', dir: 'Passive', uno: '5V', note: 'Non-polarized flexible membrane lead connected to 5V' },
          { pin: '2', name: 'FSR Pin 2', dir: 'Output', uno: 'A0', note: 'Divider node rising from 0 V (no press) toward 5 V (firm press)' },
          { pin: 'Rm', name: 'Pull-Down Rm', dir: 'Ground', uno: 'GND', note: '10 kΩ resistor sets force curve slope and caps sensor current' }
        ],
        visualKind: 'fsr402',
        wires: [
          { from: 'UNO 5V', to: 'FSR Pin 1', color: '#EF4444', label: '5V Supply' },
          { from: 'FSR Pin 2 / Rm Node', to: 'UNO A0', color: '#0EA5E9', label: 'Force Signal' },
          { from: 'Rm Bottom', to: 'UNO GND', color: '#334155', label: 'GND' }
        ]
      },

      controls: [
        { key: 'forceN', label: 'Applied Force', min: 0, max: 25, step: 0.2, default: 2.4, unit: 'N' },
        { key: 'rMeasure', label: 'Measuring Resistor (Rm)', min: 1, max: 100, step: 1, default: 10, unit: 'kΩ' },
        { key: 'vcc', label: 'Supply Voltage (Vcc)', min: 3.3, max: 5.5, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const forceN = clamp(num(p, 'forceN', 2.4), 0, 25);
        const rMeasureK = clamp(num(p, 'rMeasure', 10), 1, 100);
        const vcc = clamp(num(p, 'vcc', 5.0), 3.3, 5.5);

        const rm = rMeasureK * 1000;
        const rFsrAt = (f) => {
          if (f < 0.08) return 2.0e6; // > 1 MΩ stand-off resistance
          return clamp(9500 / Math.pow(f, 0.78), 350, 2.0e6);
        };

        const rFsr = rFsrAt(forceN);
        const gMicroS = safeDiv(1e6, rFsr, 0);
        const vOut = vcc * safeDiv(rm, rm + rFsr, 0);
        const adc = Math.round(clamp(safeDiv(vOut, vcc, 0) * 1023, 0, 1023));
        const iMa = safeDiv(vcc, rm + rFsr, 0) * 1000;

        let danger = null;
        let warn = null;

        if (forceN > 20.0) {
          danger = 'Applied force (' + fmt(forceN, 1) + ' N) exceeds the 20 N saturation ceiling. Excess or sharp loads permanently indent the polymer spacer and ruin stand-off resistance.';
        } else if (iMa > 2.5) {
          warn = 'Sensor current (' + fmt(iMa, 2) + ' mA) exceeds Interlink 1 mA/cm² guideline (1.27 mA on FSR-402). Increase Rm to 10 kΩ to avoid polymer ink drift.';
        } else if (forceN > 10.0) {
          warn = 'Force (' + fmt(forceN, 1) + ' N) exceeds the 10 N rated sensing window. Output compresses against Vcc so further pressure changes barely move the ADC.';
        } else if (forceN > 0 && forceN < 0.1) {
          warn = 'Below the 0.1 N actuation force threshold. The internal spacer keeps polymer layers separated above 1 MΩ.';
        } else if (rMeasureK > 47 && forceN > 2.0) {
          warn = 'Large Rm (' + fmt(rMeasureK, 0) + ' kΩ) saturates Vout early at low forces. Drop Rm to 10 kΩ to preserve headroom up to 10 N.';
        }

        const curvePts = sampleCurve(0, 25, 41, (f) => {
          const r = rFsrAt(f);
          return vcc * safeDiv(rm, rm + r, 0);
        });

        return {
          primaryReadout: fmt(vOut, 2) + ' V  (' + fmt(forceN, 1) + ' N)',
          secondaryReadout: 'R_FSR ' + fmtOhms(rFsr) + ' · Conductance ' + fmt(gMicroS, 0) + ' µS · ADC ' + adc,
          metrics: [
            { label: 'FSR Resistance', val: fmtOhms(rFsr), tone: 'cobalt' },
            { label: 'Conductance (1/R)', val: fmt(gMicroS, 0) + ' µS', tone: 'teal' },
            { label: 'Divider Voltage', val: fmt(vOut, 2) + ' V', tone: forceN > 20 ? 'coral' : (forceN > 10 ? 'amber' : 'emerald') },
            { label: 'Sensor Current', val: fmt(iMa, 2) + ' mA', tone: iMa > 2.5 ? 'amber' : 'violet' }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'FSR-402 Force Response (Vout vs Applied Force)',
            xLabel: 'Applied Force (N)',
            yLabel: 'Output Voltage (V)',
            xMin: 0,
            xMax: 25,
            yMin: 0,
            yMax: 5.5,
            opX: forceN,
            opY: vOut,
            curvePts,
            safeMaxY: vcc * 0.88,
            absMaxY: 5.5
          },
          animState: {
            norm: clamp(forceN / 20, 0, 1),
            active: forceN >= 0.1,
            forceN,
            rFsr,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Interlink Electronics',
        docRef: 'FSR 402 Data Sheet & Integration Guide (Rev. D)',
        summary: '12.7 mm round polymer thick-film tactile pressure sensor engineered for human touch and robotic grip detection, not calibrated weighing.',
        specs: [
          {
            section: 'Operating',
            param: 'Force Sensitivity Range',
            min: '0.1 N',
            typ: '1 to 10 N',
            max: '10 N',
            absMax: '20 N (sat.)',
            decode: 'About 10 grams (0.1 N) wakes the pad up, and useful sensitivity runs to about 1 kg-force (10 N). Above 20 N, the sensor bottoms out mechanically.'
          },
          {
            section: 'Electrical',
            param: 'Stand-Off Resistance (Unloaded)',
            min: '1.0 MΩ',
            typ: '> 10 MΩ',
            max: '—',
            absMax: '—',
            decode: 'When untouched, resistance stays above 1 MΩ so the pull-down resistor pulls A0 cleanly to 0.00 V (ADC 0).'
          },
          {
            section: 'Accuracy',
            param: 'Single-Part Repeatability',
            min: '−2 %',
            typ: '±2 %',
            max: '+2 %',
            absMax: '—',
            decode: 'Pressing the same spot with the exact same flat rubber puck repeats within ±2%. However, different spots or sharp corners change readings widely.'
          },
          {
            section: 'Accuracy',
            param: 'Part-to-Part Repeatability',
            min: '−15 %',
            typ: '±15 %',
            max: '+15 %',
            absMax: '—',
            decode: 'Two FSR-402 sensors side by side can disagree by ±15% to ±25%. Use an FSR for pressure touch pads and gripper feel, and choose a Wheatstone load cell for gram-accurate scales.'
          },
          {
            section: 'Accuracy',
            param: 'Hysteresis (Loading vs Unloading)',
            min: '—',
            typ: '+10 %',
            max: '—',
            absMax: '—',
            decode: 'The polymer ink rebounds slowly after squeezing, so releasing force reads roughly 10% higher conductance than increasing force at the same Newtons.'
          },
          {
            section: 'Power',
            param: 'Recommended Max Current Density',
            min: '—',
            typ: '0.5 mA/cm²',
            max: '1.0 mA/cm²',
            absMax: '5 mA/cm²',
            decode: 'The 12.7 mm circle has 1.27 cm² active area, so keep steady current near or below 1.27 mA using Rm ≥ 3.3 kΩ (10 kΩ is standard).'
          },
          {
            section: 'Mechanical',
            param: 'Actuation Life (1 kg, silicone actuator)',
            min: '10M cycles',
            typ: '> 10M cycles',
            max: '—',
            absMax: 'Bend R ≥ 5 mm',
            decode: 'Lasts over 10 million presses when mounted flat on a rigid backing with a soft elastomeric puck. Bending the active area creases the spacer and shorts the pad.'
          }
        ],
        proTip: 'Mount the FSR-402 flat on a rigid surface and place a thin 10 mm silicone puck centered on the active circle so fingertip force distributes evenly without pressing the outer perimeter ring.',
        commonMistake: 'Using an FSR-402 to build a precision kitchen scale, or soldering wires directly onto the plastic film tail (melting the polyester substrate in under two seconds).'
      },

      code: {
        title: 'FSR-402 Conductance & Touch Force Estimator (Arduino UNO R3)',
        snippet: `// Wiring: 5V -> FSR-402 -> A0 -> Rm (10k) -> GND
const int PIN_FSR = A0;
const float R_M = 10000.0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int adc = analogRead(PIN_FSR);
  if (adc < 5) {
    Serial.println("No touch detected (R_FSR > 1 Mohm)");
    delay(200);
    return;
  }

  float rFsr = R_M * (1023.0 / adc - 1.0);
  float conductanceMicroS = 1000000.0 / rFsr;
  // Approximate force from Interlink power-law curve (calibrate per puck)
  float forceN = pow(9500.0 / max(rFsr, 350.0), 1.0 / 0.78);

  Serial.print("R_FSR: ");
  Serial.print(rFsr, 0);
  Serial.print(" ohm  |  G: ");
  Serial.print(conductanceMicroS, 0);
  Serial.print(" uS  |  Est Force: ");
  Serial.print(forceN, 2);
  Serial.println(" N");
  delay(200);
}`
      },

      quiz: {
        question: 'A student wants to weigh chemicals to ±0.1 gram accuracy and compares the FSR-402 against a strain-gauge load cell. Which datasheet specification proves the FSR-402 is unsuitable for precision weighing?',
        options: [
          {
            text: '±15% part-to-part repeatability and ~10% hysteresis.',
            ok: true,
            explain: 'Correct. Polymer thick-film sensors exhibit large hysteresis (~10%) and ±15% unit variation, making them ideal for tactile touch/grip intensity rather than precision mass scales.'
          },
          {
            text: '1.0 MΩ minimum stand-off resistance.',
            ok: false,
            explain: 'High stand-off resistance is actually helpful—it ensures a clean 0 V reading when no force is applied.'
          },
          {
            text: '0.1 N actuation force threshold.',
            ok: false,
            explain: 'While 0.1 N (~10 g) does set a light-touch floor, the fundamental blocker across the entire range is the 10% hysteresis and ±15% repeatability.'
          }
        ]
      }
    },

    /* ========================================================================
     * 06. 5 kg Wheatstone Bridge Strain Gauge Load Cell + HX711
     * ======================================================================== */
    {
      id: 'loadcell',
      num: '06',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'force',
      name: '5 kg Wheatstone Load Cell + HX711',
      partNo: 'HT Sensor TAL220B + Avia HX711',
      tagline: 'Precision aluminum strain-gauge bridge producing microvolt signals amplified 128× by a 24-bit ADC.',
      badge: '1.0 mV/V · 24-Bit PGA',
      simLabId: null,

      theory: {
        beginner: 'Inside every digital kitchen scale sits a machined aluminum bar with four microscopic zigzag foil resistors glued to its narrow waist. Placing a weight bends the bar by less than the thickness of a hair, stretching two resistors and squashing two others. The resulting voltage change is tiny—only a few thousandths of a volt—so a dedicated HX711 amplifier chip boosts it 128 times and converts it with 24-bit precision.',
        mechanism: 'The four 1000 Ω strain gauges form a full Wheatstone bridge: two top/bottom gauges experience tensile strain (+ε, resistance rises) and two opposite gauges experience compressive strain (−ε, resistance drops). Because all four gauges share the same aluminum bar, thermal expansion cancels out automatically. At full 5 kg load, the bridge outputs only 1.0 mV per volt of excitation (~4.3 mV total)—smaller than ONE step of Arduino UNO 10-bit ADC (4.88 mV). The HX711 combines a low-noise 128× Programmable Gain Amplifier (PGA) with a 24-bit Delta-Sigma ADC to resolve sub-gram mass cleanly.',
        equation: 'Vdiff = Vexc · S · (m / 5000 g)   |   Counts = round( (Vdiff / Vfs) · (2^23 − 1) )',
        equationNote: 'Rated bridge sensitivity S = 1.0 mV/V at 5000 g. On HX711 Channel A with Gain = 128, full-scale differential input is Vfs = ±0.5 · Vexc / 128 (±16.8 mV at Vexc = 4.3 V), giving roughly 430 raw counts per gram.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V to HX711 VCC (regulated ~4.3 V E+ to bridge)',
        interfacePin: 'D2 (DOUT) & D3 (SCK) clocked serial from HX711',
        driverOrExternal: 'HX711 24-bit Load Cell Amplifier Module (Gain 128 Channel A)',
        wiringSummary: 'Bolt one end of the TAL220B bar solidly to a base and leave the arrow end cantilevered with clearance underneath. Wire Load Cell Red -> E+, Black -> E−, White -> A−, Green -> A+ on the HX711 board. Then wire HX711 VCC -> UNO 5V, GND -> GND, DT -> D2, and SCK -> D3.',
        pins: [
          { pin: 'E+', name: 'Red (Excitation +)', dir: 'Power', uno: 'HX711 E+', note: 'Regulated bridge supply (~4.3 V from HX711 AVDD)' },
          { pin: 'E−', name: 'Black (Excitation −)', dir: 'Ground', uno: 'HX711 E−', note: 'Bridge ground return' },
          { pin: 'A+', name: 'Green (Signal +)', dir: 'Output', uno: 'HX711 A+', note: 'Positive differential Wheatstone bridge node (mV level)' },
          { pin: 'A−', name: 'White (Signal −)', dir: 'Output', uno: 'HX711 A−', note: 'Negative differential bridge node (mV level)' },
          { pin: 'DT/SCK', name: 'HX711 Digital Out', dir: 'Output', uno: 'D2 / D3', note: '24-bit amplified signed counts clocked into UNO' }
        ],
        visualKind: 'loadcell',
        wires: [
          { from: 'UNO 5V', to: 'HX711 VCC', color: '#EF4444', label: '5V Power' },
          { from: 'UNO GND', to: 'HX711 GND', color: '#334155', label: 'GND' },
          { from: 'HX711 DT', to: 'UNO D2', color: '#0EA5E9', label: '24-Bit Data' },
          { from: 'HX711 SCK', to: 'UNO D3', color: '#F59E0B', label: 'Clock' }
        ]
      },

      controls: [
        { key: 'massG', label: 'Sample Mass', min: 0, max: 7500, step: 50, default: 1250, unit: 'g' },
        { key: 'tareG', label: 'Container Tare Mass', min: 0, max: 2000, step: 50, default: 0, unit: 'g' },
        { key: 'vExc', label: 'HX711 Excitation (AVDD)', min: 2.2, max: 6.2, step: 0.1, default: 4.3, unit: 'V' }
      ],

      evaluate(p) {
        const massG = clamp(num(p, 'massG', 1250), 0, 7500);
        const tareG = clamp(num(p, 'tareG', 0), 0, 2000);
        const vExc = clamp(num(p, 'vExc', 4.3), 2.2, 6.2);

        const totalG = massG + tareG;
        const sensMvPerV = 1.0; // TAL220B 1.0 mV/V at 5000 g
        const vDiffMv = vExc * sensMvPerV * (totalG / 5000);
        const vFsMv = (0.5 * vExc * 1000) / 128; // ±0.5 * AVDD / 128 in mV
        const rawCounts = Math.round(clamp(safeDiv(vDiffMv, vFsMv, 0) * 8388607, -8388608, 8388607));
        const tareCounts = Math.round(clamp(safeDiv(vExc * sensMvPerV * (tareG / 5000), vFsMv, 0) * 8388607, -8388608, 8388607));
        const netCounts = rawCounts - tareCounts;
        const countsPerGram = safeDiv(vExc * sensMvPerV / 5000, vFsMv, 0) * 8388607;
        const uno10BitSteps = safeDiv(vDiffMv, 4.8876, 0);

        let danger = null;
        let warn = null;

        if (vExc > 5.5) {
          danger = 'Supply (' + fmt(vExc, 1) + ' V) exceeds HX711 5.5 V maximum operating voltage (6.0 V abs max). Power HX711 from UNO 5V so its internal regulator holds E+ near 4.3 V.';
        } else if (totalG > 6000) {
          danger = 'Total beam load (' + fmt(totalG, 0) + ' g including tare) exceeds the 120% safe overload ceiling (6000 g). Aluminum flexure risks permanent plastic yielding and ruined zero balance.';
        } else if (vExc < 2.6) {
          warn = 'Excitation (' + fmt(vExc, 1) + ' V) is below the HX711 2.6 V minimum operating spec. Internal bandgap drops out and conversions stall.';
        } else if (totalG > 5000) {
          warn = 'Total load (' + fmt(totalG, 0) + ' g including ' + fmt(tareG, 0) + ' g tare) exceeds 5000 g rated capacity. Nonlinearity and creep rise past 100% full scale.';
        } else if (tareG > 1250) {
          warn = 'Heavy tare container consumes ' + fmt((tareG / 5000) * 100, 0) + '% of mechanical rated capacity even when the display reads 0 g.';
        }

        const curvePts = sampleCurve(0, 7500, 38, (g) => vExc * sensMvPerV * (g / 5000));

        return {
          primaryReadout: fmt(vDiffMv, 3) + ' mV  (' + fmt(massG, 0) + ' g net)',
          secondaryReadout: 'HX711 ' + netCounts.toLocaleString() + ' net counts · ' + fmt(countsPerGram, 1) + ' cts/g · UNO 10-bit alone: ' + fmt(uno10BitSteps, 2) + ' LSB',
          metrics: [
            { label: 'Bridge Output', val: fmt(vDiffMv, 3) + ' mV', tone: totalG > 6000 ? 'coral' : (totalG > 5000 ? 'amber' : 'emerald') },
            { label: 'HX711 Net Counts', val: netCounts.toLocaleString(), tone: 'cobalt' },
            { label: 'Total Beam Load', val: fmt(totalG, 0) + ' / 5000 g', tone: totalG > 6000 ? 'coral' : (totalG > 5000 ? 'amber' : 'teal') },
            { label: 'PGA Full-Scale', val: '±' + fmt(vFsMv, 1) + ' mV', tone: vExc > 5.5 ? 'coral' : 'violet' }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'Wheatstone Bridge Differential Output (mV vs Total Load)',
            xLabel: 'Total Mechanical Load (g)',
            yLabel: 'Bridge Differential Vdiff (mV)',
            xMin: 0,
            xMax: 7500,
            yMin: 0,
            yMax: 8.5,
            opX: totalG,
            opY: vDiffMv,
            curvePts,
            safeMaxY: vExc * 1.0,
            absMaxY: vExc * 1.2
          },
          animState: {
            norm: clamp(totalG / 6000, 0, 1),
            active: vExc >= 2.6,
            massG,
            totalG,
            vDiffMv,
            vcc: vExc,
            adc: netCounts,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'HT Sensor / Avia Semiconductor',
        docRef: 'TAL220B 5 kg Load Cell & HX711 24-Bit ADC Datasheet',
        summary: 'Full 1000 Ω four-gauge aluminum beam load cell paired with a 128× gain 24-bit Delta-Sigma converter for sub-gram weighing.',
        specs: [
          {
            section: 'Transfer',
            param: 'Rated Output Sensitivity',
            min: '0.85 mV/V',
            typ: '1.00 mV/V',
            max: '1.15 mV/V',
            absMax: '—',
            decode: 'At full 5 kg load, the bridge produces only 1.0 mV for every 1 V of excitation (~4.3 mV total). That tiny microvolt signal is why direct connection to Arduino A0 fails.'
          },
          {
            section: 'Mechanical',
            param: 'Safe / Ultimate Overload',
            min: '—',
            typ: '5 kg rated',
            max: '120 % FS (6 kg)',
            absMax: '150 % FS (7.5 kg)',
            decode: 'Safe overload (6 kg) includes your weighing tray plus sample. Crossing 150% (7.5 kg) bends the aluminum permanently so zero balance never returns.'
          },
          {
            section: 'Electrical',
            param: 'Bridge Input / Output Impedance',
            min: '950 Ω',
            typ: '1000 Ω',
            max: '1050 Ω',
            absMax: '—',
            decode: 'Check E+ to E− and A+ to A− with a multimeter (~1000 Ω each) to identify wire pairs if a manufacturer used non-standard insulation colors.'
          },
          {
            section: 'HX711 PGA',
            param: 'Channel A Gain & Full-Scale Input',
            min: 'Gain 64',
            typ: 'Gain 128',
            max: '±20 mV (at 5 V)',
            absMax: 'AVDD + 0.1 V',
            decode: 'At Gain 128, ±16.8 mV (at 4.3 V E+) fills the entire 24-bit signed span (±8.38 million counts), easily capturing our 0 to 4.3 mV load cell signal.'
          },
          {
            section: 'Power',
            param: 'HX711 Supply Voltage (DVDD / AVDD)',
            min: '2.6 V',
            typ: '5.0 V',
            max: '5.5 V',
            absMax: '6.0 V',
            decode: 'Runs cleanly on either 3.3 V or 5 V microcontrollers. Crossing 5.5 V violates operating limits and risks damaging the low-noise analog regulator.'
          },
          {
            section: 'Dynamic',
            param: 'HX711 Output Sample Rate',
            min: '10 SPS',
            typ: '10 SPS',
            max: '80 SPS',
            absMax: '—',
            decode: 'Default RATE pin LOW gives 10 samples/second with strongest 50/60 Hz mains hum rejection. Pull RATE HIGH for 80 SPS when tracking fast force events.'
          },
          {
            section: 'Accuracy',
            param: 'Combined Nonlinearity + Hysteresis',
            min: '—',
            typ: '±0.05 % FS',
            max: '±0.10 % FS',
            absMax: '—',
            decode: '0.05% of 5000 g is ±2.5 g worst-case absolute accuracy without multi-point curve fitting—more than 200 times better linearity than an FSR pad.'
          }
        ],
        proTip: 'Twist the green (A+) and white (A−) signal wires tightly together and keep them away from motors or AC cords. Even 50 µV of induced hum looks like ~50 grams of phantom weight at Gain 128.',
        commonMistake: 'Bolting the load cell flat against a tabletop without spacers. The machined waist must hang free as a cantilever so the two center holes can deflect slightly under load.'
      },

      code: {
        title: 'HX711 24-Bit Load Cell Reader (Arduino UNO R3)',
        snippet: `// Wiring: HX711 VCC->5V, GND->GND, DT->D2, SCK->D3
// Load Cell: Red->E+, Black->E-, White->A-, Green->A+
const int PIN_DOUT = 2;
const int PIN_SCK  = 3;
float scaleFactor  = 429.5; // Calibrate with a known reference weight (counts/gram)
long  tareOffset   = 0;

long readHX711() {
  while (digitalRead(PIN_DOUT) == HIGH) {} // Wait until conversion ready
  long count = 0;
  for (int i = 0; i < 24; i++) {
    digitalWrite(PIN_SCK, HIGH);
    count = (count << 1) | digitalRead(PIN_DOUT);
    digitalWrite(PIN_SCK, LOW);
  }
  // 25th clock pulse selects Channel A, Gain 128 for next sample
  digitalWrite(PIN_SCK, HIGH);
  delayMicroseconds(1);
  digitalWrite(PIN_SCK, LOW);
  if (count & 0x800000L) count |= 0xFF000000L; // Sign-extend 24-bit two's complement
  return count;
}

void setup() {
  pinMode(PIN_DOUT, INPUT);
  pinMode(PIN_SCK, OUTPUT);
  Serial.begin(9600);
  delay(300);
  tareOffset = readHX711();
}

void loop() {
  long netCounts = readHX711() - tareOffset;
  float grams = netCounts / scaleFactor;
  Serial.print("Net counts: ");
  Serial.print(netCounts);
  Serial.print("  |  Mass: ");
  Serial.print(grams, 1);
  Serial.println(" g");
  delay(250);
}`
      },

      quiz: {
        question: 'Why can you NOT wire the TAL220B 5 kg load cell differential output directly into Arduino UNO pin A0 without an HX711 amplifier?',
        options: [
          {
            text: 'The load cell outputs a 40 kHz digital pulse train that analogRead() cannot sample.',
            ok: false,
            explain: 'A load cell is a purely passive analog Wheatstone resistor bridge that outputs a continuous microvolt DC signal.'
          },
          {
            text: 'The load cell requires 24 V excitation to produce any signal.',
            ok: false,
            explain: 'TAL220B works cleanly at ~4.3 V to 5 V excitation; higher excitation still only produces 1.0 mV/V.'
          },
          {
            text: 'Full 5 kg load produces only ~4.3 mV (1.0 mV/V), which is smaller than a single 4.88 mV step of UNO 10-bit ADC.',
            ok: true,
            explain: 'Correct. The entire 0 to 5000 g scale spans less than 1 LSB on Arduino UNO A0. You need the HX711 128× PGA and 24-bit ADC to resolve grams.'
          }
        ]
      }
    },

    /* ========================================================================
     * 07. MQ-2 Combustible Gas & Smoke Sensor
     * ======================================================================== */
    {
      id: 'mq2',
      num: '07',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'gas',
      name: 'MQ-2 Combustible Gas & Smoke Sensor',
      partNo: 'Hanwei Electronics MQ-2',
      tagline: 'Heated tin-dioxide chemiresistor detecting 200 to 10,000 ppm of LPG, propane, methane, and smoke.',
      badge: '5V Heater · Log-Log ppm',
      simLabId: 'iotSafety',

      theory: {
        beginner: 'Underneath the stainless steel anti-explosion mesh sits a tiny glowing heater coil that keeps a ceramic tube hot—around 300 °C. In fresh air, oxygen clings to the heated sensing layer and makes its electrical resistance high. When propane, LPG, or smoke drifts through the mesh, those gases react with the trapped oxygen, resistance plummets, and the voltage across the load resistor jumps upward.',
        mechanism: 'The sensing layer is n-type polycrystalline tin dioxide (SnO2) baked onto an Al2O3 ceramic tube warmed by a 33 Ω nickel-chromium filament (~150 mA at 5.0 V). In clean air, adsorbed oxygen ions (O⁻) pull free electrons out of the SnO2 surface, creating a high-resistance depletion barrier (Rs/R0 ≈ 9.8). Reducing combustible gases oxidize on the hot surface, releasing trapped electrons back into the conduction band so Rs falls along a log-log power curve Rs/R0 = a · (ppm)^b.',
        equation: 'Rs / R0 = 18.0 · (ppm)^(−0.455)   |   Vout = Vc · RL / (Rs + RL)',
        equationNote: 'R0 is the sensor resistance measured in clean air divided by 9.8 (typically ~10 kΩ after 24-hour burn-in). RL is the load resistor (2 kΩ to 47 kΩ; 5 kΩ typical). Note: MQ-2 reacts to multiple gases simultaneously and requires calibration in clean air.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V regulated (150 mA heater — use external 5V if running multiple sensors)',
        interfacePin: 'A0 (Analog Out) + optional D4 (Comparator DO)',
        driverOrExternal: 'MQ-2 breakout board with 5 kΩ load resistor RL and LM393 comparator',
        wiringSummary: 'Connect MQ-2 module VCC to a solid 5V rail (never 3.3V), GND to UNO GND, and AO to UNO A0. Allow at least 2 to 5 minutes of warm-up (24 hours for first-time burn-in) so the SnO2 heater stabilizes before recording clean-air R0.',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: '5.0 V ± 0.1 V supply powering both the ~150 mA heater and sensing divider' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common ground return for heater coil and load resistor RL' },
          { pin: '3', name: 'AO', dir: 'Output', uno: 'A0', note: 'Analog voltage across load resistor RL rising with gas concentration' },
          { pin: '4', name: 'DO', dir: 'Output', uno: 'D4 (opt)', note: 'Onboard LM393 comparator digital alarm output set by trimpot' }
        ],
        visualKind: 'mq2',
        wires: [
          { from: 'UNO 5V', to: 'MQ-2 VCC (Heater+Vc)', color: '#EF4444', label: '5V (150 mA)' },
          { from: 'MQ-2 AO', to: 'UNO A0', color: '#0EA5E9', label: 'Gas Analog Out' },
          { from: 'MQ-2 GND', to: 'UNO GND', color: '#334155', label: 'GND' }
        ]
      },

      controls: [
        { key: 'ppm', label: 'LPG / Smoke Concentration', min: 0, max: 12000, step: 50, default: 400, unit: 'ppm' },
        { key: 'vHeater', label: 'Heater Voltage (VH)', min: 3.5, max: 6.0, step: 0.1, default: 5.0, unit: 'V' },
        { key: 'rLoad', label: 'Load Resistor (RL)', min: 1, max: 47, step: 1, default: 5, unit: 'kΩ' }
      ],

      evaluate(p) {
        const ppm = clamp(num(p, 'ppm', 400), 0, 12000);
        const vHeater = clamp(num(p, 'vHeater', 5.0), 3.5, 6.0);
        const rLoadK = clamp(num(p, 'rLoad', 5), 1, 47);

        const vc = 5.0;
        const r0 = 10000; // Calibrated R0 ~10 kΩ (clean air Rs ≈ 98 kΩ)
        const rLoad = rLoadK * 1000;
        const rHeater = 33.0;
        const iHeatMa = (vHeater / rHeater) * 1000;
        const pHeatMw = ((vHeater * vHeater) / rHeater) * 1000;

        // Under-heated SnO2 loses surface reaction efficiency sharply
        const heatEfficiency = clamp((vHeater - 3.2) / 1.8, 0.15, 1.0);

        const rsAt = (conc) => {
          if (conc <= 20) return r0 * 9.8;
          const idealRatio = clamp(18.0 * Math.pow(conc, -0.455), 0.22, 9.8);
          // Cold heater shifts apparent Rs back toward clean air
          const effRatio = 9.8 - heatEfficiency * (9.8 - idealRatio);
          return r0 * effRatio;
        };

        const rs = rsAt(ppm);
        const ratio = rs / r0;
        const vOut = vc * safeDiv(rLoad, rs + rLoad, 0);
        const adc = Math.round(clamp((vOut / vc) * 1023, 0, 1023));
        const pSenseMw = safeDiv(vc * vc * rs, (rs + rLoad) * (rs + rLoad), 0) * 1000;
        const lelPct = (ppm / 21000) * 100; // Propane LEL ≈ 2.1% = 21,000 ppm

        let danger = null;
        let warn = null;

        if (vHeater > 5.3) {
          danger = 'Heater voltage (' + fmt(vHeater, 1) + ' V) exceeds 5.0 V ± 0.1 V spec (' + fmt(pHeatMw, 0) + ' mW > 800 mW limit). Overheating burns out the internal Ni-Cr coil.';
        } else if (ppm >= 10000) {
          danger = 'Concentration (' + fmt(ppm, 0) + ' ppm, ' + fmt(lelPct, 0) + '% LEL) hits the 10,000 ppm sensor ceiling and enters hazardous explosive territory. Ventilate immediately.';
        } else if (vHeater < 4.8) {
          warn = 'Heater below 4.8 V (' + fmt(pHeatMw, 0) + ' mW) cannot hold SnO2 near 300 °C. Surface catalysis slows and gas readings become falsely low.';
        } else if (ppm >= 2000) {
          warn = 'Combustible gas alert (' + fmt(ppm, 0) + ' ppm, ~' + fmt(lelPct, 0) + '% LEL). Activate exhaust ventilation; hobby MQ-2 modules are not certified life-safety detectors.';
        } else if (rLoadK < 2) {
          warn = 'Load resistor (' + fmt(rLoadK, 0) + ' kΩ) is below the 2 kΩ datasheet minimum, raising sensing power (' + fmt(pSenseMw, 1) + ' mW) and shrinking low-ppm response.';
        }

        const curvePts = sampleCurve(0, 12000, 41, (c) => {
          const r = rsAt(c);
          return vc * safeDiv(rLoad, r + rLoad, 0);
        });

        return {
          primaryReadout: fmt(vOut, 2) + ' V  (Rs/R0 = ' + fmt(ratio, 2) + ')',
          secondaryReadout: 'Heater ' + fmt(iHeatMa, 0) + ' mA (' + fmt(pHeatMw, 0) + ' mW) · ADC ' + adc + ' / 1023',
          metrics: [
            { label: 'Ratio Rs / R0', val: fmt(ratio, 2), tone: ppm >= 2000 ? 'amber' : 'cobalt' },
            { label: 'Analog Output', val: fmt(vOut, 2) + ' V', tone: ppm >= 10000 ? 'coral' : (ppm >= 2000 ? 'amber' : 'emerald') },
            { label: 'Heater Power', val: fmt(pHeatMw, 0) + ' mW', tone: vHeater > 5.3 ? 'coral' : (vHeater < 4.8 ? 'amber' : 'teal') },
            { label: 'Est. Propane LEL', val: fmt(lelPct, 1) + ' %', tone: ppm >= 10000 ? 'coral' : (ppm >= 2000 ? 'amber' : 'violet') }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'MQ-2 Response Curve (Vout vs LPG / Smoke ppm)',
            xLabel: 'Gas Concentration (ppm)',
            yLabel: 'Divider Output Vout (V)',
            xMin: 0,
            xMax: 12000,
            yMin: 0,
            yMax: 5.2,
            opX: ppm,
            opY: vOut,
            curvePts,
            safeMaxY: 2.5,
            absMaxY: 3.8
          },
          animState: {
            norm: clamp(ppm / 10000, 0, 1),
            active: vHeater >= 4.0,
            ppm,
            vHeater,
            vOut,
            vcc: vHeater,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Hanwei Electronics',
        docRef: 'MQ-2 Semiconductor Sensor for Combustible Gas Datasheet',
        summary: 'Heated SnO2 metal-oxide gas sensor detecting 200 to 10,000 ppm of LPG, propane, hydrogen, methane, and smoke using a 5.0 V filament.',
        specs: [
          {
            section: 'Power',
            param: 'Heater Voltage (VH)',
            min: '4.9 V',
            typ: '5.0 V',
            max: '5.1 V',
            absMax: '5.5 V',
            decode: 'Tight ±0.1 V heater tolerance keeps the SnO2 tube at the exact reaction temperature. Running from 3.3 V fails to heat the catalyst; exceeding 5.5 V shortens filament life.'
          },
          {
            section: 'Power',
            param: 'Heater Resistance & Power (RH / PH)',
            min: '31 Ω',
            typ: '33 Ω / 760 mW',
            max: '35 Ω',
            absMax: '800 mW',
            decode: 'Draws ~150 mA continuously—far too heavy for a coin cell or GPIO pin, and warm to the touch during normal operation. Never power an MQ-2 directly from an Arduino digital pin.'
          },
          {
            section: 'Operating',
            param: 'Detection Concentration Scope',
            min: '200 ppm',
            typ: '300–5000 ppm',
            max: '10,000 ppm',
            absMax: '—',
            decode: 'Below 200 ppm the curve flattens into background humidity/temperature drift; above 10,000 ppm the SnO2 surface saturates.'
          },
          {
            section: 'Transfer',
            param: 'Sensing Resistance (Rs at 1000 ppm LPG)',
            min: '3 kΩ',
            typ: '10 kΩ',
            max: '30 kΩ',
            absMax: '—',
            decode: 'Because individual sensors span 3 kΩ to 30 kΩ, you MUST measure your own unit in clean outdoor air to store its personal R0 baseline.'
          },
          {
            section: 'Circuit',
            param: 'Load Resistance (RL)',
            min: '2 kΩ',
            typ: '5 kΩ',
            max: '47 kΩ',
            absMax: 'Ps ≤ 15 mW',
            decode: 'RL forms a divider with Rs and caps power dissipated inside the delicate tin-dioxide layer below 15 mW. Common breakouts install a 1 kΩ to 5 kΩ resistor, so inspect your board marking before coding.'
          },
          {
            section: 'Timing',
            param: 'Preheat / Burn-In Time',
            min: '2 min (daily)',
            typ: '24 hr (new)',
            max: '48 hr',
            absMax: '—',
            decode: 'A brand-new MQ-2 drifts downwards for its first 24 hours powered on as factory moisture bakes off the ceramic tube. Wait at least 2 minutes after every cold boot.'
          },
          {
            section: 'Selectivity',
            param: 'Cross-Sensitivity (LPG / H2 / Alcohol)',
            min: '—',
            typ: 'Broad-spectrum',
            max: '—',
            absMax: '—',
            decode: 'MQ-2 cannot tell LPG apart from rubbing alcohol vapor or kitchen smoke. Treat it as a general combustible-vapor detector, never as a single-gas analyzer.'
          }
        ],
        proTip: 'Check the actual SMD load resistor RL printed on your MQ-2 breakout (many cheap clones fit 1 kΩ instead of 5 kΩ). Plug your real RL value into Rs = RL × (1023 / ADC − 1) so the Rs/R0 ratio matches Hanwei Fig. 3.',
        commonMistake: 'Reading the sensor 2 seconds after turning on Arduino USB power and thinking a gas leak exists—cold SnO2 initially spikes high until the 33 Ω heater warms up for 1 to 2 minutes.'
      },

      code: {
        title: 'MQ-2 Log-Log LPG Concentration Estimator (Arduino UNO R3)',
        snippet: `// Wiring: MQ-2 VCC -> 5V (150mA), GND -> GND, AO -> A0
const int PIN_MQ2 = A0;
const float R_LOAD = 5000.0; // Verify RL resistor on your breakout board
const float R0_CLEAN = 10000.0; // Calibrate once in clean air: R0 = Rs_air / 9.8

void setup() {
  Serial.begin(9600);
  Serial.println("Warming MQ-2 heater... allow 2 minutes for stable baseline");
}

void loop() {
  int adc = analogRead(PIN_MQ2);
  if (adc < 2) adc = 2;
  float rs = R_LOAD * (1023.0 / adc - 1.0);
  float ratio = rs / R0_CLEAN;

  // Invert Hanwei Fig. 3 LPG power law: Rs/R0 = 18.0 * ppm^(-0.455)
  float ppm = (ratio < 9.5) ? pow(18.0 / max(ratio, 0.22), 1.0 / 0.455) : 0.0;

  Serial.print("Rs/R0: ");
  Serial.print(ratio, 2);
  Serial.print("  |  Est LPG: ");
  Serial.print(ppm, 0);
  Serial.println(" ppm");
  delay(500);
}`
      },

      quiz: {
        question: 'A student connects an MQ-2 breakout to Arduino 3.3V instead of 5V to save battery power. Based on the datasheet table, what goes wrong?',
        options: [
          {
            text: 'The 33 Ω heater falls far below the 5.0 V ± 0.1 V spec, so the SnO2 stays too cool for reliable gas catalysis.',
            ok: true,
            explain: 'Correct. At 3.3 V heater power drops from ~760 mW down to ~330 mW—less than half—so oxygen adsorption and gas reduction stall.'
          },
          {
            text: 'The heater draws over 1,000 mW and melts the stainless steel mesh.',
            ok: false,
            explain: 'Lower voltage produces LESS heater power (P = V²/R). Overvoltage (> 5.5 V) is what risks coil burnout.'
          },
          {
            text: 'The sensor switches automatically to detect only carbon dioxide.',
            ok: false,
            explain: 'MQ-2 is a heated SnO2 combustible-gas sensor and cannot measure CO2 accurately at any heater voltage.'
          }
        ]
      }
    },

    /* ========================================================================
     * 08. ACS712-20A Hall-Effect Current Sensor
     * ======================================================================== */
    {
      id: 'acs712',
      num: '08',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'electrical',
      name: 'ACS712-20A Hall-Effect Current Sensor',
      partNo: 'Allegro ACS712ELCTR-20A-T',
      tagline: 'Galvanically isolated bidirectional current sensor outputting 100 mV/A centered at 2.50 V zero-current bias.',
      badge: '100 mV/A · ±20 A Isolated',
      simLabId: 'mosfetBench',

      theory: {
        beginner: 'Measuring heavy motor or battery current with a normal resistor wastes power and ties your high-power ground directly to your Arduino. The ACS712 solves both problems by sensing the magnetic field created around an internal copper bar. At 0 A, its output sits right in the middle at 2.50 V; forward current pushes the voltage up by 0.10 V per amp, while reverse current pulls it down by 0.10 V per amp.',
        mechanism: 'Load current passes through a thick, ultra-low-resistance (1.2 mΩ) copper conduction path between pins IP+ and IP−, generating a magnetic flux density proportional to Ip. A precision linear Hall-effect IC inside the same SOIC-8 package senses that magnetic field across a 2.1 kV RMS dielectric isolation barrier and outputs a ratiometric voltage centered at VCC / 2. Because it measures magnetic flux rather than voltage drop, the high-current circuit stays electrically isolated from Arduino logic.',
        equation: 'Vout = (Vcc / 2) + S · Ip   ⇒   Ip = (Vout − Vcc / 2) / S',
        equationNote: 'For the 20 A variant at Vcc = 5.0 V, zero-current bias is 2.500 V and sensitivity S = 0.100 V/A (100 mV/A). Positive Ip yields 2.50 to 4.50 V (+20 A); negative Ip yields 2.50 down to 0.50 V (−20 A).'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (4.5 V to 5.5 V strictly required)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: 'Screw-terminal high-current busbar in series with motor/battery load + 1 nF FILTER cap',
        wiringSummary: 'Wire the high-current screw terminals (IP+ and IP−) IN SERIES with one leg of your motor or power supply load, never across power and ground. On the logic header, connect VCC to UNO 5V, GND to UNO GND, and OUT to UNO A0.',
        pins: [
          { pin: 'IP+', name: 'Current In (+)', dir: 'High-Current', uno: 'Load Series +', note: 'Isolated copper path input (positive current raises Vout above 2.5 V)' },
          { pin: 'IP−', name: 'Current Out (−)', dir: 'High-Current', uno: 'Load Series −', note: 'Isolated copper path exit (1.2 mΩ internal resistance)' },
          { pin: 'VCC', name: 'Logic Supply', dir: 'Power', uno: '5V', note: '4.5 V to 5.5 V rail setting the VCC/2 midpoint bias' },
          { pin: 'OUT', name: 'VIOUT Signal', dir: 'Output', uno: 'A0', note: '0.50 V (−20 A) to 2.50 V (0 A) to 4.50 V (+20 A)' },
          { pin: 'GND', name: 'Logic Ground', dir: 'Ground', uno: 'GND', note: 'Isolated from IP+/IP− up to 2.1 kV RMS' }
        ],
        visualKind: 'acs712',
        wires: [
          { from: 'UNO 5V', to: 'ACS712 VCC', color: '#EF4444', label: '5V Supply' },
          { from: 'ACS712 OUT', to: 'UNO A0', color: '#0EA5E9', label: '100 mV/A Out' },
          { from: 'ACS712 GND', to: 'UNO GND', color: '#334155', label: 'Logic GND' }
        ]
      },

      controls: [
        { key: 'currentA', label: 'Load Current (Ip)', min: -28, max: 28, step: 0.5, default: 5.0, unit: 'A' },
        { key: 'vcc', label: 'Supply Voltage (VCC)', min: 4.0, max: 6.0, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const currentA = clamp(num(p, 'currentA', 5.0), -28, 28);
        const vcc = clamp(num(p, 'vcc', 5.0), 4.0, 6.0);

        const vZero = vcc / 2;
        const sensVperA = 0.100 * (vcc / 5.0); // Ratiometric sensitivity
        const rawV = vZero + sensVperA * currentA;
        const vOut = clamp(rawV, 0.25, Math.max(0.3, vcc - 0.25));
        const adc = Math.round(clamp(safeDiv(vOut, vcc, 0.5) * 1023, 0, 1023));
        const pCopperW = currentA * currentA * 0.0012; // 1.2 mΩ copper path
        const aPerLsb = safeDiv(vcc / 1023, sensVperA, 0.05);
        const direction = Math.abs(currentA) < 0.05 ? 'Zero' : (currentA > 0 ? 'Forward (+)' : 'Reverse (−)');

        let danger = null;
        let warn = null;

        if (vcc > 5.5) {
          danger = 'Supply (' + fmt(vcc, 1) + ' V) exceeds the 5.5 V operating maximum. Overvoltage breaks ratiometric accuracy and stresses the Hall IC (8.0 V abs max). Power from UNO 5V.';
        } else if (Math.abs(currentA) > 25) {
          danger = 'Load current (' + fmt(currentA, 1) + ' A) saturates the output amplifier and heats the SOIC-8 copper path (' + fmt(pCopperW, 2) + ' W). Exceeding ±20 A continuously risks board overheating.';
        } else if (vcc < 4.5) {
          warn = 'Supply (' + fmt(vcc, 1) + ' V) is below the 4.5 V minimum spec. Zero-current midpoint drops to ' + fmt(vZero, 2) + ' V, introducing a ' + fmt((2.5 - vZero) / 0.1, 1) + ' A offset if code assumes 2.50 V.';
        } else if (Math.abs(currentA) > 20) {
          warn = 'Current (' + fmt(currentA, 1) + ' A) exceeds the ±20 A rated linear range. Total output error increases and the amplifier nears rail compression.';
        }

        const curvePts = sampleCurve(-28, 28, 41, (ip) => clamp(vZero + sensVperA * ip, 0.25, Math.max(0.3, vcc - 0.25)));

        return {
          primaryReadout: fmt(vOut, 3) + ' V  (' + (currentA >= 0 ? '+' : '') + fmt(currentA, 1) + ' A ' + direction + ')',
          secondaryReadout: 'Zero bias ' + fmt(vZero, 2) + ' V · ' + fmt(sensVperA * 1000, 0) + ' mV/A · ADC ' + adc + ' / 1023',
          metrics: [
            { label: 'Output Voltage', val: fmt(vOut, 3) + ' V', tone: Math.abs(currentA) > 25 ? 'coral' : (Math.abs(currentA) > 20 ? 'amber' : 'emerald') },
            { label: 'Zero-Current Bias', val: fmt(vZero, 2) + ' V', tone: (vcc < 4.5 || vcc > 5.5) ? 'amber' : 'cobalt' },
            { label: 'Copper Path Loss', val: fmt(pCopperW * 1000, 0) + ' mW', tone: pCopperW > 0.6 ? 'amber' : 'teal' },
            { label: 'ADC Resolution', val: fmt(aPerLsb * 1000, 1) + ' mA/LSB', tone: 'violet' }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'ACS712-20A Transfer Curve (Vout vs Bidirectional Current)',
            xLabel: 'Primary Current Ip (A)',
            yLabel: 'Output Voltage (V)',
            xMin: -28,
            xMax: 28,
            yMin: 0,
            yMax: 5.5,
            opX: currentA,
            opY: vOut,
            curvePts,
            safeMaxY: 4.5,
            absMaxY: 5.0
          },
          animState: {
            norm: clamp((currentA + 25) / 50, 0, 1),
            active: Math.abs(currentA) > 0.1,
            currentA,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Allegro MicroSystems',
        docRef: 'ACS712 Fully Integrated Hall-Effect Current Sensor IC (Rev. 17)',
        summary: 'SOIC-8 Hall-effect current transducer with 1.2 mΩ copper conductor, 2.1 kV RMS isolation, and 100 mV/A bidirectional analog output.',
        specs: [
          {
            section: 'Operating',
            param: 'Optimized Sensing Range (20A Model)',
            min: '−20 A',
            typ: '0 A',
            max: '+20 A',
            absMax: '±100 A (100 ms)',
            decode: 'Continuous linear readings span −20 A to +20 A. The 100 A Abs Max is a brief 100 ms motor inrush survival pulse, not a continuous rating.'
          },
          {
            section: 'Transfer',
            param: 'Sensitivity (x20A Variant, 5 V)',
            min: '96 mV/A',
            typ: '100 mV/A',
            max: '104 mV/A',
            absMax: '—',
            decode: 'Always verify the suffix on your chip: 05B = 185 mV/A (±5 A), 20A = 100 mV/A (±20 A), 30A = 66 mV/A (±30 A). Using the wrong constant scales every reading wrong.'
          },
          {
            section: 'Transfer',
            param: 'Zero-Current Output Voltage',
            min: '—',
            typ: 'VCC × 0.5 (2.50 V)',
            max: '—',
            absMax: '—',
            decode: 'Because the midpoint is VCC / 2, Arduino ratiometric ADC always reads ~512 at 0 A even if USB 5V sags to 4.75 V—calibrate zero in ADC counts, not hardcoded 2.50 V.'
          },
          {
            section: 'Power',
            param: 'Supply Voltage (VCC)',
            min: '4.5 V',
            typ: '5.0 V',
            max: '5.5 V',
            absMax: '8.0 V',
            decode: 'ACS712 requires a 5 V supply and will NOT work properly on 3.3 V boards without a 5 V rail and resistor divider on OUT.'
          },
          {
            section: 'Electrical',
            param: 'Internal Conductor Resistance',
            min: '—',
            typ: '1.2 mΩ',
            max: '—',
            absMax: '—',
            decode: 'At 20 A, voltage drop is just 24 mV and heat loss is I²R = 0.48 W—far cooler than a bulky 0.1 Ω shunt resistor (which would waste 40 W).'
          },
          {
            section: 'Safety',
            param: 'Dielectric Isolation Voltage',
            min: '2.1 kV RMS',
            typ: '2.1 kV RMS',
            max: '—',
            absMax: '60 s test',
            decode: 'The IC package isolates IP+/IP− from the Arduino logic side, but cheap hobby breakout PCBs often lack proper creepage slots for mains AC—stick to low-voltage DC benches.'
          },
          {
            section: 'Dynamic',
            param: 'Internal Bandwidth / Noise',
            min: '—',
            typ: '80 kHz / 11 mVpp',
            max: '—',
            absMax: '—',
            decode: 'Wide 80 kHz bandwidth catches motor PWM pulses cleanly, but adds ~11 mV (~110 mA) of baseline noise. Average 32 to 64 samples in code for smooth DC current.'
          }
        ],
        proTip: 'Measure your zero-current ADC average at startup before turning the load ON, and keep strong neodymium magnets or motor stators at least 3 cm away—external stray magnetic fields add fake current offset to a Hall sensor.',
        commonMistake: 'Wiring IP+ and IP− in parallel across battery + and − like a voltmeter. Because the internal copper path is only 1.2 mΩ, connecting it across a battery creates a dead short circuit.'
      },

      code: {
        title: 'ACS712-20A Bidirectional Current Meter (Arduino UNO R3)',
        snippet: `// Wiring: IP+/IP- IN SERIES with load; VCC -> 5V, GND -> GND, OUT -> A0
const int PIN_ACS = A0;
const float VREF = 5.0;
const float SENS_V_PER_A = 0.100; // 100 mV/A for ACS712-20A variant
float zeroAdc = 512.0;

float sampleAvg(int n) {
  long sum = 0;
  for (int i = 0; i < n; i++) {
    sum += analogRead(PIN_ACS);
    delayMicroseconds(200);
  }
  return sum / (float)n;
}

void setup() {
  Serial.begin(9600);
  delay(200);
  // Auto-zero at startup with load disconnected (ratiometric calibration)
  zeroAdc = sampleAvg(64);
}

void loop() {
  float adcNow = sampleAvg(32);
  float deltaV = ((adcNow - zeroAdc) / 1023.0) * VREF;
  float currentA = deltaV / SENS_V_PER_A;

  Serial.print("Current: ");
  Serial.print(currentA, 2);
  Serial.println(" A");
  delay(250);
}`
      },

      quiz: {
        question: 'Your Arduino UNO reads 3.80 V from an ACS712-20A powered at 5.0 V. Using the datasheet transfer specifications, what current is flowing through the copper path?',
        options: [
          {
            text: '+38.0 A forward current.',
            ok: false,
            explain: 'You forgot to subtract the 2.50 V zero-current midpoint bias (VCC / 2) before dividing by 0.100 V/A.'
          },
          {
            text: '+13.0 A forward current.',
            ok: true,
            explain: 'Correct. Ip = (3.80 V − 2.50 V) ÷ 0.100 V/A = +13.0 A flowing from IP+ to IP−, safely inside the ±20 A linear range.'
          },
          {
            text: '−13.0 A reverse current.',
            ok: false,
            explain: 'Voltages above 2.50 V correspond to positive forward current; reverse current pulls Vout below 2.50 V.'
          }
        ]
      }
    },

    /* ========================================================================
     * 09. MPX5010DP Differential Airspeed / Pressure Sensor
     * ======================================================================== */
    {
      id: 'mpx5010',
      num: '09',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'force',
      name: 'MPX5010DP Differential Airspeed Sensor',
      partNo: 'NXP Semiconductors MPX5010DP',
      tagline: 'Dual-port silicon Pitot-tube differential pressure transducer converting 0 to 10 kPa into airspeed.',
      badge: '450 mV/kPa · Pitot Airspeed',
      simLabId: null,

      theory: {
        beginner: 'How does an airplane or UAV drone know how fast it is flying through the air? A Pitot tube points straight into the wind to trap ram air pressure (Port 1), while side holes sample calm ambient air pressure (Port 2). The MPX5010DP measures the difference between those two pressures and turns it into a clean 0.20 V to 4.70 V signal that Bernoulli’s equation converts directly into airspeed.',
        mechanism: 'Inside the dual-barbed housing sits a monolithic micromachined silicon diaphragm etched with a piezoresistive strain gauge, laser-trimmed temperature compensation, and an integrated instrumentation amplifier. Pressure difference ΔP = P1 − P2 deflects the silicon membrane, shifting output voltage linearly by 450 mV/kPa from a 0.20 V zero offset. Because dynamic pressure equals q = ½ ρ v², airspeed scales with the square root of ΔP divided by local air density ρ.',
        equation: 'Vout = Vs · (0.09 · ΔP_kPa + 0.04)   |   v = sqrt( 2 · ΔP_Pa / ρ )',
        equationNote: 'At Vs = 5.0 V, offset is 0.20 V and slope is 450 mV/kPa (0.20 V at 0 kPa up to 4.70 V at 10 kPa). Sea-level standard air density is ρ = 1.225 kg/m³ and decreases with altitude.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V (4.75 V to 5.25 V regulated)',
        interfacePin: 'A0 (Analog Input)',
        driverOrExternal: 'Pitot-static silicone tubing (P1 = Total/Ram, P2 = Static) + 1.0 µF & 0.01 µF decoupling caps',
        wiringSummary: 'With the notched Pin 1 on the left (looking at the dual-port pressure face): wire Pin 1 (Vout) to UNO A0, Pin 2 (GND) to UNO GND, and Pin 3 (Vs) to UNO 5V. Leave Pins 4, 5, and 6 unconnected (factory test pins). Connect Pitot total port to P1 (pressure side) and static ring to P2 (vacuum side).',
        pins: [
          { pin: '1', name: 'Vout (Notched)', dir: 'Output', uno: 'A0', note: 'Amplified 0.20 V to 4.70 V linear pressure output (marked with notched lead)' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common ground with 1.0 µF + 0.01 µF decoupling caps to Pin 3' },
          { pin: '3', name: 'Vs (+5V)', dir: 'Power', uno: '5V', note: 'Regulated 4.75 V to 5.25 V supply (Abs Max 5.5 V)' },
          { pin: '4–6', name: 'N/C', dir: 'Passive', uno: 'Leave Open', note: 'Internal factory calibration pins—never tie to GND or 5V' }
        ],
        visualKind: 'mpx5010',
        wires: [
          { from: 'MPX Pin 1 (Vout)', to: 'UNO A0', color: '#0EA5E9', label: '450 mV/kPa Out' },
          { from: 'MPX Pin 2 (GND)', to: 'UNO GND', color: '#334155', label: 'GND' },
          { from: 'UNO 5V', to: 'MPX Pin 3 (Vs)', color: '#EF4444', label: '5V Regulated' }
        ]
      },

      controls: [
        { key: 'dpKpa', label: 'Differential Pressure (ΔP)', min: 0, max: 12.0, step: 0.1, default: 1.5, unit: 'kPa' },
        { key: 'altM', label: 'Density Altitude', min: 0, max: 6000, step: 200, default: 0, unit: 'm' },
        { key: 'vcc', label: 'Supply Voltage (Vs)', min: 4.2, max: 5.8, step: 0.1, default: 5.0, unit: 'V' }
      ],

      evaluate(p) {
        const dpKpa = clamp(num(p, 'dpKpa', 1.5), 0, 12.0);
        const altM = clamp(num(p, 'altM', 0), 0, 6000);
        const vcc = clamp(num(p, 'vcc', 5.0), 4.2, 5.8);

        // ISA troposphere air density model
        const rho = 1.225 * Math.pow(clamp(1 - 2.25577e-5 * altM, 0.1, 1.0), 4.25588);
        const vOutRaw = vcc * (0.09 * dpKpa + 0.04);
        const vOut = clamp(vOutRaw, 0.05, Math.max(0.2, vcc - 0.15));
        const adc = Math.round(clamp(safeDiv(vOut, vcc, 0) * 1023, 0, 1023));
        const dpPa = dpKpa * 1000;
        const tasMs = Math.sqrt(safeDiv(2 * dpPa, rho, 0));
        const iasMs = Math.sqrt(safeDiv(2 * dpPa, 1.225, 0));
        const tasKmh = tasMs * 3.6;

        let danger = null;
        let warn = null;

        if (vcc > 5.5) {
          danger = 'Supply (' + fmt(vcc, 1) + ' V) exceeds NXP MPX5010DP 5.5 V Absolute Maximum Rating. Overvoltage damages the on-chip instrumentation amplifier. Use a clean 5.0 V regulator.';
        } else if (dpKpa > 10.5) {
          danger = 'Differential pressure (' + fmt(dpKpa, 1) + ' kPa) saturates the output against the supply rail. Indicated airspeed freezes flat; step up to MPX5050DP (50 kPa) for faster flight.';
        } else if (vcc < 4.75 || vcc > 5.25) {
          warn = 'Supply (' + fmt(vcc, 1) + ' V) is outside the 4.75 V to 5.25 V recommended operating band. Ratiometric offset and 450 mV/kPa slope shift with Vs.';
        } else if (dpKpa > 10.0) {
          warn = 'Pressure (' + fmt(dpKpa, 1) + ' kPa) exceeds the 10.0 kPa rated span and approaches upper rail saturation.';
        } else if (tasMs > 100) {
          warn = 'True airspeed (' + fmt(tasMs, 1) + ' m/s, ~Mach 0.30) enters compressible flow territory. Standard incompressible Bernoulli begins overestimating airspeed.';
        }

        const curvePts = sampleCurve(0, 12.0, 41, (dp) => clamp(vcc * (0.09 * dp + 0.04), 0.05, Math.max(0.2, vcc - 0.15)));

        return {
          primaryReadout: fmt(vOut, 3) + ' V  (TAS ' + fmt(tasMs, 1) + ' m/s · ' + fmt(tasKmh, 0) + ' km/h)',
          secondaryReadout: 'ΔP ' + fmt(dpKpa, 1) + ' kPa · IAS ' + fmt(iasMs, 1) + ' m/s · ρ ' + fmt(rho, 3) + ' kg/m³',
          metrics: [
            { label: 'Output Voltage', val: fmt(vOut, 3) + ' V', tone: dpKpa > 10.5 ? 'coral' : (dpKpa > 10 ? 'amber' : 'emerald') },
            { label: 'True Airspeed (TAS)', val: fmt(tasMs, 1) + ' m/s', tone: tasMs > 100 ? 'amber' : 'teal' },
            { label: 'Air Density (ρ)', val: fmt(rho, 3) + ' kg/m³', tone: 'cobalt' },
            { label: '10-Bit ADC Code', val: adc + ' / 1023', tone: 'violet' }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'MPX5010DP Transfer Curve (Vout vs Differential Pressure)',
            xLabel: 'Differential Pressure ΔP (kPa)',
            yLabel: 'Output Voltage (V)',
            xMin: 0,
            xMax: 12.0,
            yMin: 0,
            yMax: 5.5,
            opX: dpKpa,
            opY: vOut,
            curvePts,
            safeMaxY: 4.7,
            absMaxY: 5.0
          },
          animState: {
            norm: clamp(dpKpa / 10, 0, 1),
            active: dpKpa > 0.05,
            dpKpa,
            airspeedMs: tasMs,
            vOut,
            vcc,
            adc,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'NXP Semiconductors',
        docRef: 'MPX5010 / MPXV5010G Integrated Silicon Pressure Sensor (Rev. 14)',
        summary: 'Temperature-compensated monolithic differential pressure sensor spanning 0 to 10 kPa (0 to ~128 m/s airspeed) with 450 mV/kPa output.',
        specs: [
          {
            section: 'Operating',
            param: 'Differential Pressure Range (P1 > P2)',
            min: '0 kPa',
            typ: '0–10 kPa',
            max: '10 kPa',
            absMax: '40 kPa',
            decode: 'Measures positive differential pressure P1 − P2 up to 10 kPa (10,000 Pa ≈ 102 cm of water). Survives 40 kPa brief overpressure without rupturing the silicon diaphragm.'
          },
          {
            section: 'Transfer',
            param: 'Sensitivity (VFSS / ΔP at 5.0 V)',
            min: '—',
            typ: '450 mV/kPa',
            max: '—',
            absMax: '—',
            decode: 'Each 1 kPa adds 450 mV. On UNO 10-bit ADC (4.88 mV/step), pressure resolution is ~10.8 Pa per count—great for flight speeds above 10 m/s, coarse near 2 m/s due to the square root.'
          },
          {
            section: 'Transfer',
            param: 'Zero-Pressure Offset (Voff at 5.0 V)',
            min: '0.0 V',
            typ: '0.20 V',
            max: '0.425 V',
            absMax: '—',
            decode: 'At zero wind, individual chips sit anywhere from 0.0 V to 0.425 V. Always sample and store your zero-wind offset during pre-flight initialization before subtracting it.'
          },
          {
            section: 'Power',
            param: 'Supply Voltage (Vs)',
            min: '4.75 V',
            typ: '5.00 V',
            max: '5.25 V',
            absMax: '5.50 V',
            decode: 'Notice how tight the Abs Max is: 5.50 V leaves only 0.25 V margin above Max operating. Never wire an unregulated 6 V battery pack to Pin 3.'
          },
          {
            section: 'Accuracy',
            param: 'Total Error Band (0 °C to 85 °C)',
            min: '−5.0 % VFSS',
            typ: '±2.0 % VFSS',
            max: '+5.0 % VFSS',
            absMax: '—',
            decode: '5% of 4.5 V full-scale span equals ±225 mV (±0.5 kPa) primarily from initial zero-offset spread. Auto-zeroing on the ground removes most of this error.'
          },
          {
            section: 'Dynamic',
            param: 'Response Time (10% to 90%)',
            min: '—',
            typ: '1.0 ms',
            max: '—',
            absMax: '—',
            decode: 'Fast 1 ms step response easily tracks gust turbulence and wind-tunnel transients. Keep silicone Pitot tubing short to avoid acoustic lag.'
          },
          {
            section: 'Power',
            param: 'Supply Current (Io)',
            min: '—',
            typ: '5.0 mA',
            max: '10.0 mA',
            absMax: '—',
            decode: 'Low 5 mA current allows powering directly from the Arduino 5V regulator along with the recommended 1.0 µF and 0.01 µF decoupling capacitors.'
          }
        ],
        proTip: 'Always run a 1-second zero-wind calibration average while shielding the Pitot tube on the bench, and remember that because v = sqrt(2ΔP/ρ), a tiny pressure error near 0 Pa looks large in m/s until airspeed rises above ~6 m/s.',
        commonMistake: 'Swapping Port P1 (pressure/ram) and Port P2 (static), which drives the output down into the 0 V floor whenever wind blows, OR wiring factory test Pins 4, 5, and 6 to ground.'
      },

      code: {
        title: 'MPX5010DP Pitot-Tube Airspeed Meter (Arduino UNO R3)',
        snippet: `// Wiring: Pin 1 (notched Vout) -> A0, Pin 2 -> GND, Pin 3 -> 5V (Pins 4-6 open)
const int PIN_MPX = A0;
const float RHO_SEA_LEVEL = 1.225; // kg/m^3 at ISA sea level
float zeroAdc = 41.0;              // ~0.20 V / 5.0 V * 1023

void setup() {
  Serial.begin(9600);
  // Zero-wind offset calibration at startup
  long sum = 0;
  for (int i = 0; i < 64; i++) {
    sum += analogRead(PIN_MPX);
    delay(5);
  }
  zeroAdc = sum / 64.0;
}

void loop() {
  int adc = analogRead(PIN_MPX);
  // Ratiometric: Vout/Vs = 0.09 * dP_kPa + 0.04  =>  dP_kPa = (deltaADC / 1023) / 0.09
  float deltaRatio = (adc - zeroAdc) / 1023.0;
  float dpKpa = max(0.0f, deltaRatio / 0.09f);
  float dpPa = dpKpa * 1000.0;
  float airspeedMs = sqrt((2.0 * dpPa) / RHO_SEA_LEVEL);

  Serial.print("dP: ");
  Serial.print(dpKpa, 2);
  Serial.print(" kPa  |  Airspeed: ");
  Serial.print(airspeedMs, 1);
  Serial.println(" m/s");
  delay(200);
}`
      },

      quiz: {
        question: 'Look at the MPX5010DP datasheet Supply Voltage row and Pinout table. Which action can immediately damage or disable the sensor on a breadboard?',
        options: [
          {
            text: 'Reading Vout with a 5 V Arduino UNO analog pin A0.',
            ok: false,
            explain: 'Vout spans 0.20 V to 4.70 V at 5.0 V supply, matching Arduino UNO A0 cleanly.'
          },
          {
            text: 'Leaving Port P2 open to ambient room air while pressurizing Port P1 to 5 kPa.',
            ok: false,
            explain: 'Leaving P2 open to ambient air simply makes the differential sensor act as a 0 to 10 kPa gauge pressure sensor, which is completely normal.'
          },
          {
            text: 'Connecting Pin 3 (Vs) to a 6.0 V bench rail (exceeding the 5.5 V Absolute Maximum Rating) or tying Pins 4–6 to ground.',
            ok: true,
            explain: 'Correct. MPX5010DP has a strict 5.5 V Absolute Maximum supply limit and Pins 4–6 are internal factory trim nodes that must remain unconnected.'
          }
        ]
      }
    },

    /* ========================================================================
     * 10. ADXL335 3-Axis Analog MEMS Accelerometer
     * ======================================================================== */
    {
      id: 'adxl335',
      num: '10',
      kind: 'sensor',
      signalType: 'analog',
      domain: 'motion',
      name: 'ADXL335 3-Axis Analog MEMS Accelerometer',
      partNo: 'Analog Devices ADXL335BCPZ',
      tagline: 'Micro-machined ±3 g silicon spring-mass vibration and tilt sensor with strict 3.6 V maximum supply ceiling.',
      badge: '±3 g · 3.3V STRICT MAX',
      simLabId: 'mpuOled',

      theory: {
        beginner: 'Inside this tiny 4 mm chip floats a microscopic silicon weight suspended on four hair-thin springs. Tilt the board and gravity tugs that tiny mass sideways; shake a rocket fairing or drone arm and inertia pushes it back and forth. Three analog pins (X, Y, Z) sit at half the supply voltage (1.65 V on a 3.3 V rail) at 0 g, rising by about 0.30 to 0.33 V for every +1 g of acceleration.',
        mechanism: 'The ADXL335 uses surface-micromachined polysilicon fingers moving between fixed differential capacitor plates. Acceleration deflects the proof mass (x = m·a/k), unbalancing capacitance by mere femtofarads; an on-chip synchronous demodulator turns that shift into a ratiometric analog voltage buffered through a 32 kΩ output resistor. Adding external capacitors Cx, Cy, Cz forms a hardware low-pass anti-aliasing filter with cutoff f = 1 / (2π · 32 kΩ · C), critical for clean aerospace vibration spectra.',
        equation: 'Vout = (Vs / 2) + S(Vs) · a_g   |   f(−3dB) = 1 / (2π · 32 kΩ · C_filt)',
        equationNote: 'Datasheet sensitivity is 300 mV/g typical at Vs = 3.0 V (1.50 V zero-g bias) and scales ratiometrically to 330 mV/g around 1.65 V when powered from UNO 3.3 V. CRITICAL: Absolute Maximum Vs is 3.6 V—never wire a bare ADXL335 to 5V.'
      },

      circuit: {
        board: 'Arduino UNO R3',
        supply: '3.3V STRICT (1.8 V to 3.6 V Abs Max)',
        interfacePin: 'A0 (Xout), A1 (Yout), A2 (Zout)',
        driverOrExternal: '0.1 µF filter capacitors Cx/Cy/Cz (50 Hz bandwidth) + 0.1 µF supply decoupling cap',
        wiringSummary: 'CRITICAL: Connect ADXL335 VCC ONLY to Arduino UNO 3.3V pin (never 5V unless your breakout explicitly has an onboard 3.3V LDO regulator). Connect GND to UNO GND, and wire XOUT -> A0, YOUT -> A1, and ZOUT -> A2. Optional: jumper UNO 3.3V to AREF and call analogReference(EXTERNAL) for full 10-bit resolution.',
        pins: [
          { pin: 'VCC', name: 'Vs (3.3V ONLY)', dir: 'Power', uno: '3.3V', note: 'STRICT 1.8 V to 3.6 V max—Arduino 5V destroys the bare ADXL335 IC' },
          { pin: 'GND', name: 'COM / GND', dir: 'Ground', uno: 'GND', note: 'Common ground reference with 0.1 µF decoupling cap' },
          { pin: 'X', name: 'XOUT', dir: 'Output', uno: 'A0', note: 'X-axis analog acceleration (~1.65 V at 0 g, ±330 mV/g at 3.3 V)' },
          { pin: 'Y', name: 'YOUT', dir: 'Output', uno: 'A1', note: 'Y-axis analog acceleration (~1.65 V at 0 g)' },
          { pin: 'Z', name: 'ZOUT', dir: 'Output', uno: 'A2', note: 'Z-axis analog acceleration (reads ~+1 g = ~1.98 V flat on desk)' }
        ],
        visualKind: 'adxl335',
        wires: [
          { from: 'UNO 3.3V', to: 'ADXL335 VCC (3.3V)', color: '#F97316', label: '3.3V STRICT' },
          { from: 'ADXL335 XOUT', to: 'UNO A0', color: '#0EA5E9', label: 'X-Axis' },
          { from: 'ADXL335 YOUT', to: 'UNO A1', color: '#10B981', label: 'Y-Axis' },
          { from: 'ADXL335 ZOUT', to: 'UNO A2', color: '#8B5CF6', label: 'Z-Axis' },
          { from: 'ADXL335 GND', to: 'UNO GND', color: '#334155', label: 'GND' }
        ]
      },

      controls: [
        { key: 'accelG', label: 'Applied Acceleration (Axis)', min: -4.5, max: 4.5, step: 0.1, default: 1.0, unit: 'g' },
        { key: 'vcc', label: 'Supply Voltage (Vs)', min: 1.5, max: 5.0, step: 0.1, default: 3.3, unit: 'V' },
        { key: 'cFilt', label: 'Filter Capacitor (Cx/Cy/Cz)', min: 10, max: 470, step: 10, default: 100, unit: 'nF' }
      ],

      evaluate(p) {
        const accelG = clamp(num(p, 'accelG', 1.0), -4.5, 4.5);
        const vcc = clamp(num(p, 'vcc', 3.3), 1.5, 5.0);
        const cFiltNf = clamp(num(p, 'cFilt', 100), 10, 470);

        const vZero = vcc / 2;
        const sensVperG = 0.300 * (vcc / 3.0); // 300 mV/g at 3.0 V -> 330 mV/g at 3.3 V
        const clipG = 3.6;
        const effectiveG = clamp(accelG, -clipG, clipG);
        const vOut = clamp(vZero + sensVperG * effectiveG, 0.1, Math.max(0.2, vcc - 0.1));
        const adc5V = Math.round(clamp((vOut / 5.0) * 1023, 0, 1023));

        // ADXL335 internal RFILT = 32 kΩ => f(-3dB) = 1 / (2 * pi * 32000 * C)
        const cFarads = cFiltNf * 1e-9;
        const fCutoffHz = Math.min(1600, safeDiv(1, 2 * Math.PI * 32000 * cFarads, 50));
        // RMS noise = 150 µg/sqrt(Hz) * sqrt(1.6 * BW) in mg
        const rmsNoiseMg = 0.150 * Math.sqrt(1.6 * fCutoffHz);

        let danger = null;
        let warn = null;

        if (vcc > 3.6) {
          danger = 'CRITICAL OVERVOLTAGE: Supply (' + fmt(vcc, 1) + ' V) exceeds the 3.6 V Absolute Maximum Rating. Connecting a bare ADXL335 to Arduino 5V destroys the chip immediately. Move VCC to the 3.3V pin.';
        } else if (Math.abs(accelG) > 3.6) {
          danger = 'Acceleration (' + fmt(accelG, 1) + ' g) hits the internal ±3.6 g mechanical/amplifier rail. Output clips flat; use an ADXL377 (±200 g) for high-G rocket launches or impact tests.';
        } else if (vcc < 1.8) {
          warn = 'Supply (' + fmt(vcc, 1) + ' V) is below the 1.8 V minimum operating spec. Internal 1 MHz clock and demodulator shut down.';
        } else if (Math.abs(accelG) > 3.0) {
          warn = 'Acceleration (' + fmt(accelG, 1) + ' g) exceeds the ±3.0 g guaranteed linear full-scale range. Nonlinearity climbs steeply past ±3 g.';
        }

        const curvePts = sampleCurve(-4.5, 4.5, 37, (g) => {
          const cg = clamp(g, -clipG, clipG);
          return clamp(vZero + sensVperG * cg, 0.1, Math.max(0.2, vcc - 0.1));
        });

        return {
          primaryReadout: fmt(vOut, 3) + ' V  (' + (accelG >= 0 ? '+' : '') + fmt(accelG, 1) + ' g)',
          secondaryReadout: 'Zero-g ' + fmt(vZero, 2) + ' V · ' + fmt(sensVperG * 1000, 0) + ' mV/g · BW ' + fmt(fCutoffHz, 0) + ' Hz · Noise ' + fmt(rmsNoiseMg, 1) + ' mg',
          metrics: [
            { label: 'Axis Voltage', val: fmt(vOut, 3) + ' V', tone: vcc > 3.6 || Math.abs(accelG) > 3.6 ? 'coral' : (Math.abs(accelG) > 3.0 ? 'amber' : 'emerald') },
            { label: 'Supply Rating', val: fmt(vcc, 1) + ' / 3.6 V max', tone: vcc > 3.6 ? 'coral' : (vcc < 1.8 ? 'amber' : 'teal') },
            { label: 'Filter Cutoff', val: fmt(fCutoffHz, 0) + ' Hz', tone: 'cobalt' },
            { label: 'RMS Noise Floor', val: fmt(rmsNoiseMg, 1) + ' mg', tone: rmsNoiseMg > 4 ? 'amber' : 'violet' }
          ],
          danger,
          warn,
          graphType: 'transfer',
          graphMeta: {
            title: 'ADXL335 Transfer Curve (Vout vs Acceleration g)',
            xLabel: 'Acceleration (g)',
            yLabel: 'Axis Output Voltage (V)',
            xMin: -4.5,
            xMax: 4.5,
            yMin: 0,
            yMax: 3.6,
            opX: accelG,
            opY: vOut,
            curvePts,
            safeMaxY: clamp(vZero + sensVperG * 3.0, 0.2, 3.5),
            absMaxY: 3.6
          },
          animState: {
            norm: clamp((accelG + 3.6) / 7.2, 0, 1),
            active: vcc >= 1.8 && vcc <= 3.6,
            accelG,
            fCutoffHz,
            vOut,
            vcc,
            adc: adc5V,
            danger: Boolean(danger),
            warn: Boolean(warn)
          }
        };
      },

      datasheet: {
        manufacturer: 'Analog Devices',
        docRef: 'ADXL335 Small, Low Power, 3-Axis ±3 g Accelerometer (Rev. B)',
        summary: 'Analog-output 3-axis MEMS accelerometer with user-selectable analog RC bandwidth filtering, 350 µA draw, and strict 3.6 V absolute maximum supply limit.',
        specs: [
          {
            section: 'Absolute Max',
            param: 'Supply Voltage (Vs)',
            min: '1.8 V',
            typ: '3.0 / 3.3 V',
            max: '3.6 V',
            absMax: '3.6 V',
            decode: 'RED-FLAG ROW: Operating Max and Absolute Maximum are BOTH 3.6 V—there is zero headroom for a 5 V rail. Always double-check whether your breakout board has an onboard 3.3 V regulator.'
          },
          {
            section: 'Operating',
            param: 'Measurement Range (Full Scale)',
            min: '±3.0 g',
            typ: '±3.6 g',
            max: '—',
            absMax: '10,000 g shock',
            decode: 'Measures ±3 g cleanly for tilt, human motion, and structural vibration, while surviving brutal 10,000 g mechanical drops without breaking the microscopic silicon springs.'
          },
          {
            section: 'Transfer',
            param: 'Sensitivity (Ratiometric, at Vs = 3.0 V)',
            min: '270 mV/g',
            typ: '300 mV/g',
            max: '330 mV/g',
            absMax: '—',
            decode: 'Specified at 3.0 V (300 mV/g); powered from UNO 3.3 V it scales ratiometrically by 3.3/3.0 to ~330 mV/g. Hardcoding 300 mV/g on a 3.3 V rail creates a 10% scale error.'
          },
          {
            section: 'Transfer',
            param: 'Zero-g Bias Level (Ratiometric)',
            min: '1.35 V',
            typ: 'Vs / 2 (1.65 V @ 3.3V)',
            max: '1.65 V (@ 3.0V)',
            absMax: '—',
            decode: 'Zero-g sits near Vs / 2 (1.65 V on a 3.3 V supply), but varies ±150 mV per chip. Measure the static +1 g and −1 g flip readings on each axis to calibrate exact bias and scale.'
          },
          {
            section: 'Dynamic',
            param: 'Output Filter Resistor (RFILT)',
            min: '27.2 kΩ',
            typ: '32 kΩ',
            max: '36.8 kΩ',
            absMax: '—',
            decode: 'The chip embeds a 32 kΩ resistor on X, Y, and Z so a single external capacitor C sets analog anti-aliasing cutoff f = 5 µF / C (e.g., 0.1 µF = 50 Hz). Also note 32 kΩ > UNO 10 kΩ ADC spec—avoid rapid multi-channel switching without brief settling.'
          },
          {
            section: 'Dynamic',
            param: 'Noise Density (X/Y vs Z)',
            min: '—',
            typ: '150 / 300 µg/√Hz',
            max: '—',
            absMax: '—',
            decode: 'Wider bandwidth lets in higher RMS noise (proportional to √BW). Pick the smallest cutoff frequency your vibration test needs to keep the noise floor crisp.'
          },
          {
            section: 'Power',
            param: 'Supply Current (Is)',
            min: '—',
            typ: '350 µA',
            max: '—',
            absMax: '—',
            decode: 'Draws only 0.35 mA, allowing months of battery-powered structural health monitoring.'
          }
        ],
        proTip: 'Perform a 6-face gravity tumble calibration (+1 g and −1 g on X, Y, Z) to solve both exact zero-g offset and exact mV/g scale per axis: Zero = (V_+1g + V_−1g)/2 and Scale = (V_+1g − V_−1g)/2.',
        commonMistake: 'Plugging a bare ADXL335 into Arduino 5V (destroying the 3.6 V-max IC instantly), OR sampling X, Y, Z back-to-back in a tight loop where the internal 32 kΩ output resistor causes channel-to-channel ghosting unless you do a dummy read first.'
      },

      code: {
        title: 'ADXL335 3-Axis Vibration & Tilt Reader (Arduino UNO R3)',
        snippet: `// STRICT 3.3V SUPPLY: Wire ADXL335 VCC -> UNO 3.3V (NEVER 5V), GND -> GND
// XOUT -> A0, YOUT -> A1, ZOUT -> A2
const int PIN_X = A0, PIN_Y = A1, PIN_Z = A2;
const float V_ADC_REF = 5.0;   // UNO default 5V AREF
const float V_ZERO_G  = 1.65;  // Vs / 2 at 3.3V supply
const float SENS_V_G  = 0.330; // 300 mV/g * (3.3 / 3.0) ratiometric scaling

float readAxisG(int pin) {
  analogRead(pin);             // Dummy read lets 32k RFILT charge ADC S/H cap
  delayMicroseconds(100);
  int adc = analogRead(pin);
  float volts = (adc / 1023.0) * V_ADC_REF;
  return (volts - V_ZERO_G) / SENS_V_G;
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  float gx = readAxisG(PIN_X);
  float gy = readAxisG(PIN_Y);
  float gz = readAxisG(PIN_Z);
  float gMag = sqrt(gx * gx + gy * gy + gz * gz);

  Serial.print("X: "); Serial.print(gx, 2);
  Serial.print(" g | Y: "); Serial.print(gy, 2);
  Serial.print(" g | Z: "); Serial.print(gz, 2);
  Serial.print(" g | |g|: "); Serial.println(gMag, 2);
  delay(150);
}`
      },

      quiz: {
        question: 'You want to monitor 40 Hz structural vibration on a drone boom using an ADXL335 powered at 3.3 V. Checking the datasheet table, which combination is safe and mathematically sound?',
        options: [
          {
            text: 'Power from UNO 5V rail for wider voltage swing and install 10 µF filter capacitors.',
            ok: false,
            explain: '5V exceeds the 3.6 V Absolute Maximum Rating and destroys the IC, while 10 µF lowers bandwidth to 0.5 Hz and filters out the entire 40 Hz vibration.'
          },
          {
            text: 'Power strictly from UNO 3.3V rail, use ~0.047–0.1 µF filter caps (~50–100 Hz cutoff), and scale by ~330 mV/g around 1.65 V.',
            ok: true,
            explain: 'Correct. 3.3 V respects the 3.6 V Abs Max, 0.1 µF sets f(−3dB) = 50 Hz (passing 40 Hz cleanly while cutting high-frequency noise), and ratiometric scaling gives ~330 mV/g around 1.65 V.'
          },
          {
            text: 'Power from 1.5 V AA cell and expect 300 mV/g sensitivity across ±16 g.',
            ok: false,
            explain: '1.5 V is below the 1.8 V minimum supply spec, and ADXL335 is a ±3 g sensor, not ±16 g.'
          }
        ]
      }
    }
  ];

  return { ITEMS };
})();
