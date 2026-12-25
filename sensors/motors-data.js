/* ============================================================================
 * kapushenoy.com/sensors — Electric Motors, Drivers, Datasheet Decoder & Signal Primer
 * Exports window.MotorsData = { ITEMS, DATASHEET_GUIDE, PRIMER_MODES }
 *   - ITEMS (6): M1 PMDC + L298N, M2 RC Servo, M3 NEMA-17 + A4988,
 *                M4 28BYJ-48 + ULN2003, M5 2212 BLDC + 30A ESC,
 *                M6 JGA25-370 Geared DC + Hall Quadrature Encoder + PID
 *   - DATASHEET_GUIDE (8): Universal Engineering Datasheet Decoder Cards
 *   - PRIMER_MODES (4): Foundations Signal Primer Modes
 * ============================================================================ */

window.MotorsData = (function () {
  'use strict';

  function num(v, fallback) {
    return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  }

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  function r(v, digits) {
    if (!Number.isFinite(v)) return 0;
    const p = Math.pow(10, digits || 0);
    return Math.round(v * p) / p;
  }

  function fmtComma(n) {
    if (!Number.isFinite(n)) return '0';
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* ==========================================================================
   * 1. SIX ELECTRIC MOTOR & ACTUATOR MODULES (M1 .. M6)
   * ========================================================================== */
  const ITEMS = [
    /* ------------------------------------------------------------------------
     * M1: Brushed Permanent Magnet DC Motor (12V PMDC + L298N H-Bridge)
     * ------------------------------------------------------------------------ */
    {
      id: 'motor_dc',
      num: 'M1',
      kind: 'motor',
      signalType: 'motor',
      domain: 'motor',
      name: 'Brushed DC Motor + L298N H-Bridge',
      partNo: 'RS-385PH-2270 (12V PMDC) + STMicro L298N',
      tagline: 'Speed tracks supply voltage, torque tracks current, and back-EMF limits current once the shaft spins.',
      badge: 'Brushed PMDC',
      simLabId: 'l298n',
      theory: {
        beginner: 'Inside a brushed DC motor, stationary magnets surround a spinning copper coil called the armature. When you push current through the coil, magnetic force spins the shaft. As soon as the shaft turns, the spinning coil acts like a generator and pushes back against your battery with an opposing voltage called back-EMF. That opposing voltage automatically keeps current low at free speed, and vanishes completely if you jam the shaft.',
        mechanism: 'Carbon brushes slide across a split copper ring (the commutator), reversing coil current every half turn so torque always pushes in one direction. Because an Arduino pin supplies at most 20 mA, you drive the motor through an L298N H-Bridge: four internal transistor switches flip polarity for CW or CCW rotation, while PWM on ENA rapidly chops the supply to control average voltage. Four reverse-biased flyback diodes safely recycle inductive voltage spikes whenever the transistors switch off.',
        equation: 'V_m = I · R_a + k_e · ω    |    τ = k_t · (I − I_0)    |    P_max at τ = 0.5 · τ_stall',
        equationNote: 'V_m is effective voltage after the L298N ~2.0 V Darlington drop, R_a = 3.5 Ω is armature resistance, k_e = k_t = 0.016 N·m/A, and ω is angular velocity in rad/s.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '12V 3A External DC Supply (L298N VS) + 5V USB (UNO) with Common GND',
        interfacePin: 'D9 (ENA PWM), D8 (IN1), D7 (IN2)',
        driverOrExternal: 'L298N Dual H-Bridge Module with 4x 1N4007/1N5819 flyback diodes and heatsink',
        wiringSummary: 'Connect external 12V to L298N VS and tie L298N GND directly to Arduino GND. Remove the ENA jumper so Arduino D9 feeds 490 Hz PWM for speed control, while D8 and D7 select direction.',
        pins: [
          { pin: 'VS', name: 'Motor Power (+12V)', dir: 'PWR', uno: 'External +12V', note: 'Never power a 12V DC motor from the Arduino 5V or VIN pin.' },
          { pin: 'GND', name: 'Common Ground', dir: 'GND', uno: 'GND + Ext GND', note: 'Must bond Arduino GND and motor supply GND together for logic signals.' },
          { pin: 'ENA', name: 'Channel A Enable (PWM)', dir: 'IN', uno: 'D9 (~PWM)', note: 'Remove onboard jumper; analogWrite(9, 0..255) controls speed.' },
          { pin: 'IN1', name: 'Direction Input 1', dir: 'IN', uno: 'D8', note: 'HIGH with IN2 LOW spins CW; LOW with IN2 HIGH spins CCW.' },
          { pin: 'IN2', name: 'Direction Input 2', dir: 'IN', uno: 'D7', note: 'Both HIGH engages active dynamic braking; both LOW coasts.' },
          { pin: 'OUT1 / OUT2', name: 'Armature Leads', dir: 'OUT', uno: 'Motor + / −', note: 'Protected by 4 external fast-recovery flyback diodes to VS and GND.' }
        ],
        visualKind: 'motor_dc',
        wires: [
          { from: 'D9', to: 'ENA', color: '#F59E0B', label: 'PWM' },
          { from: 'D8', to: 'IN1', color: '#3B82F6', label: 'IN1' },
          { from: 'D7', to: 'IN2', color: '#10B981', label: 'IN2' },
          { from: 'GND', to: 'GND', color: '#334155', label: 'GND' },
          { from: 'EXT+', to: 'VS', color: '#EF4444', label: '12V' }
        ]
      },
      controls: [
        { key: 'pwm', label: 'PWM Duty & Direction', min: -100, max: 100, step: 5, default: 75, unit: '%' },
        { key: 'load', label: 'Shaft Load Torque', min: 0, max: 60, step: 1, default: 15, unit: 'mN·m' },
        { key: 'vs', label: 'Motor Supply (VS)', min: 5, max: 24, step: 0.5, default: 12, unit: 'V' }
      ],
      evaluate: function (p) {
        const cfg = p || {};
        const pwm = clamp(num(cfg.pwm, 75), -100, 100);
        const load = clamp(num(cfg.load, 15), 0, 60);
        const vs = clamp(num(cfg.vs, 12), 5, 24);

        const Ra = 3.5;       // Ohms armature resistance
        const kt = 16.0;      // mN·m / A
        const ke = 0.016;     // V / (rad/s)
        const i0 = 0.16;      // A no-load bearing/brush friction current
        const vDrop = 2.0;    // L298N BJT Darlington saturation drop
        const absPwm = Math.abs(pwm);
        const dir = pwm > 0 ? 1 : pwm < 0 ? -1 : 0;

        const vAfterDriver = Math.max(0, vs - vDrop);
        const vm = absPwm > 0 ? vAfterDriver * (absPwm / 100) : 0;
        const iStall = vm > 0 ? vm / Ra : 0;
        const tauStall = Math.max(0, kt * (iStall - i0));
        const omegaNL = vm > i0 * Ra ? (vm - i0 * Ra) / ke : 0;
        const rpmNL = omegaNL * (60 / (2 * Math.PI));

        let stalled = false;
        let rpmMag = 0;
        let iDraw = 0;
        let backEmf = 0;
        let actualTorque = 0;

        if (absPwm === 0 || vm <= i0 * Ra) {
          rpmMag = 0;
          iDraw = vm > 0 ? vm / Ra : 0;
          backEmf = 0;
          actualTorque = 0;
          stalled = absPwm > 0 && load > 0;
        } else if (load >= tauStall) {
          stalled = true;
          rpmMag = 0;
          iDraw = iStall;
          backEmf = 0;
          actualTorque = tauStall;
        } else {
          stalled = false;
          actualTorque = load;
          iDraw = i0 + load / kt;
          backEmf = Math.max(0, vm - iDraw * Ra);
          const omega = backEmf / ke;
          rpmMag = omega * (60 / (2 * Math.PI));
        }

        const omegaRad = rpmMag * (2 * Math.PI / 60);
        const pMech = (actualTorque / 1000) * omegaRad;
        const pElecMotor = vm * iDraw;
        const pL298nLoss = absPwm > 0 ? vDrop * iDraw * (absPwm / 100) : 0;
        const effPct = pElecMotor > 0.05 ? clamp((pMech / pElecMotor) * 100, 0, 88) : 0;
        const peakPowerW = (tauStall / 1000) * omegaNL * 0.25;

        // Build Torque-Speed curve + Current curve
        const xMax = 8000;
        const yMax = 80;
        const c2Max = 6.0;
        const pts1 = [];
        const pts2 = [];
        const N = 36;
        for (let i = 0; i <= N; i++) {
          const frac = i / N;
          const xSpeed = rpmNL > 1 ? frac * Math.min(xMax, rpmNL) : frac * 1000;
          const tVal = rpmNL > 1 ? clamp(tauStall * (1 - xSpeed / rpmNL), 0, yMax) : 0;
          const iVal = rpmNL > 1 ? clamp(iStall - (iStall - i0) * (xSpeed / rpmNL), 0, c2Max) : 0;
          pts1.push({ x: r(xSpeed, 1), y: r(tVal, 2) });
          pts2.push({ x: r(xSpeed, 1), y: r(iVal, 3) });
        }

        let danger = null;
        let warn = null;
        if (vs > 15) {
          danger = 'OVER-VOLTAGE (' + vs.toFixed(1) + ' V > 15 V Abs Max): Exceeds RS-385PH brush rating. Severe commutator arcing and winding insulation damage.';
        } else if (stalled && iDraw > 2.0) {
          danger = 'ROTOR STALLED (' + iDraw.toFixed(2) + ' A > 2.0 A L298N max): Back-EMF dropped to 0 V. Full stall current triggers L298N thermal shutdown or melts windings.';
        } else if (iDraw > 2.0) {
          danger = 'OVER-CURRENT (' + iDraw.toFixed(2) + ' A > 2.0 A continuous): Exceeds L298N single-channel rating. Heatsink reaches thermal cutoff quickly.';
        } else if (stalled) {
          warn = 'MOTOR STALLED: Load torque (' + load + ' mN·m) exceeds stall torque (' + tauStall.toFixed(1) + ' mN·m). Reduce shaft load or raise PWM duty.';
        } else if (vs < 7) {
          warn = 'LOW SUPPLY VOLTAGE (' + vs.toFixed(1) + ' V): L298N loses ~2.0 V across its Darlington transistors, leaving only ' + vAfterDriver.toFixed(1) + ' V for the motor.';
        } else if (tauStall > 0 && load > 0.55 * tauStall) {
          warn = 'PAST PEAK POWER (0.5 τ_stall = ' + (tauStall * 0.5).toFixed(1) + ' mN·m): Copper I²R heat rises faster than useful shaft work.';
        }

        const signedRpm = dir * rpmMag;
        const dirTag = dir > 0 ? 'CW' : dir < 0 ? 'CCW' : 'STOP';

        return {
          primaryReadout: stalled ? '0 RPM (STALLED)' : fmtComma(rpmMag) + ' RPM ' + dirTag,
          secondaryReadout: iDraw.toFixed(2) + ' A · Back-EMF ' + backEmf.toFixed(2) + ' V · ' + pMech.toFixed(2) + ' W mech',
          metrics: [
            { label: 'Armature Current', val: iDraw.toFixed(2) + ' A', tone: iDraw > 2.0 ? 'coral' : iDraw > 1.4 ? 'amber' : 'emerald' },
            { label: 'Back-EMF (E_b)', val: backEmf.toFixed(2) + ' V', tone: stalled ? 'coral' : 'cobalt' },
            { label: 'Mech Power / Peak', val: pMech.toFixed(2) + ' / ' + peakPowerW.toFixed(1) + ' W', tone: 'teal' },
            { label: 'Eff / L298N Heat', val: Math.round(effPct) + '% · ' + pL298nLoss.toFixed(1) + ' W', tone: pL298nLoss > 3.5 ? 'amber' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'motor_curve',
          graphMeta: {
            title: 'PMDC Torque-Speed & Current Characteristic',
            xLabel: 'Rotor Speed (RPM)',
            yLabel: 'Torque (mN·m)',
            xMin: 0,
            xMax: xMax,
            yMin: 0,
            yMax: yMax,
            opX: r(clamp(rpmMag, 0, xMax), 1),
            opY: r(clamp(actualTorque, 0, yMax), 2),
            curvePts: pts1,
            curve1Label: 'Torque (mN·m)',
            curve2Pts: pts2,
            curve2Label: 'Current (A)',
            curve2YMax: c2Max
          },
          animState: {
            norm: clamp(rpmMag / 6000, 0, 1),
            rpm: r(signedRpm, 1),
            angleDeg: 0,
            dir: dir,
            throttle: absPwm / 100,
            active: absPwm > 0 && !stalled,
            stalled: stalled
          }
        };
      },
      datasheet: {
        manufacturer: 'Mabuchi Motor / STMicroelectronics',
        docRef: 'RS-385PH-2270 & L298N DS0483 Rev 13',
        summary: 'Defines nominal voltage range, linear torque-speed constants, stall current thermal hazard, and L298N dual BJT H-bridge current and voltage drop ratings.',
        specs: [
          { section: 'Supply', param: 'Motor Nominal Voltage (V_nom)', min: '6.0 V', typ: '12.0 V', max: '15.0 V', absMax: '18.0 V', decode: 'Run between 6 V and 15 V. Exceeding 15 V sparks heavily at the carbon brushes and overheats the copper winding enamel.' },
          { section: 'Speed', param: 'No-Load Speed at 10V motor', min: '5,100 RPM', typ: '5,630 RPM', max: '6,200 RPM', absMax: '—', decode: 'The maximum free-running speed when shaft torque is zero. At this point back-EMF nearly equals applied voltage.' },
          { section: 'Torque', param: 'Stall Torque at 10V motor (τ_stall)', min: '38 mN·m', typ: '43.2 mN·m', max: '49 mN·m', absMax: '—', decode: 'Maximum twist produced at 0 RPM. Mechanical output power peaks at exactly half of stall torque and half of no-load speed.' },
          { section: 'Electrical', param: 'Armature Resistance (R_a)', min: '3.1 Ω', typ: '3.5 Ω', max: '3.9 Ω', absMax: '—', decode: 'Measure across motor terminals while held still. Directly sets worst-case stall current via Ohm law: I_stall = V_m / R_a.' },
          { section: 'Electrical', param: 'Stall Current (I_stall at 10V)', min: '2.56 A', typ: '2.86 A', max: '3.22 A', absMax: '4.0 A', decode: 'When the rotor jams, back-EMF drops to zero and current spikes up to 15x no-load current. Size power supplies and fuses for this value.' },
          { section: 'Driver', param: 'L298N Saturation Drop (V_CEsat)', min: '1.8 V', typ: '2.0 V', max: '3.2 V', absMax: '4.9 V @2A', decode: 'Old BJT Darlington switches inside L298N waste 2 to 3 V as pure heat. Modern MOSFET drivers like TB6612FNG waste under 0.3 V.' },
          { section: 'Driver', param: 'L298N Continuous Channel Current', min: '—', typ: '1.5 A', max: '2.0 A', absMax: '3.0 A (100 µs)', decode: 'Each H-bridge channel handles 2 A DC only with a bolt-on aluminum heatsink. Do not trust the 3 A peak number for steady loads.' },
          { section: 'Protection', param: 'Flyback Clamping Diodes (D1–D4)', min: '2 A', typ: '1N5819', max: '40 V', absMax: 't_rr < 200 ns', decode: 'Inductive coils fight sudden current turn-off with negative voltage spikes exceeding 60 V. Fast Schottky diodes safely return that energy to VS.' }
        ],
        proTip: 'Whenever you need high efficiency on battery power, swap the L298N for a MOSFET H-bridge (TB6612FNG or DRV8871) to recover the 2 V saturation loss and eliminate the bulky heatsink.',
        commonMistake: 'Powering a 12V DC motor through the Arduino VIN/5V rail or forgetting the shared GND wire between the 12V battery and Arduino, causing erratic resets or silent dead output.'
      },
      code: {
        title: 'L298N Bidirectional PWM Speed & Ramp Control',
        snippet: `// M1: Brushed 12V PMDC Motor + L298N H-Bridge
const int PIN_ENA = 9;  // PWM speed pin (remove ENA jumper)
const int PIN_IN1 = 8;  // Direction bit 1
const int PIN_IN2 = 7;  // Direction bit 2

void setMotor(int speedPct) {
  speedPct = constrain(speedPct, -100, 100);
  int pwmVal = map(abs(speedPct), 0, 100, 0, 255);
  if (speedPct > 0) {
    digitalWrite(PIN_IN1, HIGH);
    digitalWrite(PIN_IN2, LOW);
  } else if (speedPct < 0) {
    digitalWrite(PIN_IN1, LOW);
    digitalWrite(PIN_IN2, HIGH);
  } else {
    digitalWrite(PIN_IN1, LOW);  // Coast stop (HIGH/HIGH = brake)
    digitalWrite(PIN_IN2, LOW);
  }
  analogWrite(PIN_ENA, pwmVal);
}

void setup() {
  pinMode(PIN_ENA, OUTPUT);
  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
}

void loop() {
  // Soft ramp avoids inrush stall current spikes on startup
  for (int s = 0; s <= 75; s += 5) { setMotor(s); delay(80); }
  delay(1500);
  setMotor(0); delay(500);
  for (int s = 0; s >= -75; s -= 5) { setMotor(s); delay(80); }
  delay(1500);
}`
      },
      quiz: {
        question: 'You power this RS-385PH motor (R_a = 3.5 Ω) from a 12V supply through an L298N (2.0 V drop) at 100% PWM and the wheel jams completely. What happens to the current?',
        options: [
          { text: 'Current stays near the 0.16 A no-load draw because the shaft is not doing work.', ok: false, explain: 'No-load current only applies at free speed when back-EMF opposes the supply. At 0 RPM, back-EMF is zero.' },
          { text: 'Back-EMF drops to 0 V, so current spikes to ~2.86 A, exceeding the L298N 2.0 A continuous channel limit.', ok: true, explain: 'Correct! With 10 V across R_a = 3.5 Ω and E_b = 0 V, I_stall = 10 / 3.5 = 2.86 A — well above the L298N 2.0 A continuous limit.' },
          { text: 'The flyback diodes clamp the DC stall current to 1.0 A automatically.', ok: false, explain: 'Flyback diodes only conduct during transient inductive switching spikes when transistors turn off, not during steady DC stall.' }
        ]
      }
    },

    /* ------------------------------------------------------------------------
     * M2: Closed-Loop RC Servo Motor (SG90 / MG996R)
     * ------------------------------------------------------------------------ */
    {
      id: 'motor_servo',
      num: 'M2',
      kind: 'motor',
      signalType: 'motor',
      domain: 'motor',
      name: 'Closed-Loop RC Servo Motor',
      partNo: 'TowerPro SG90 (Micro 9g) / MG996R (Metal Gear)',
      tagline: 'One 50 Hz PWM wire commands an exact angle from 0° to 180° using an internal potentiometer feedback loop.',
      badge: 'Closed-Loop PWM',
      simLabId: 'servo',
      theory: {
        beginner: 'Unlike a normal DC motor that spins continuously, an RC servo turns to an exact angle and holds it against outside pushes. You tell it where to point using the width of a short electrical pulse repeated 50 times per second: 1.0 ms means 0°, 1.5 ms means 90° center, and 2.0 ms means 180°.',
        mechanism: 'Inside the plastic housing sit four parts working as a self-contained closed-loop controller: a tiny DC motor, a high-ratio reduction gear train, a rotary potentiometer mechanically coupled to the output horn, and a dedicated analog/digital comparator IC (such as KC5188). The IC compares the incoming PWM pulse width against the potentiometer voltage; any error drives its built-in H-bridge until the horn reaches the commanded angle within the 5 µs deadband.',
        equation: 'θ_cmd = 180° · (t_pulse − 1000 µs) / 1000 µs    |    f_frame = 50 Hz (T = 20 ms)',
        equationNote: 'Pulse width t_pulse encodes target position, NOT speed. Duty cycle stays strictly between 5% (1 ms) and 10% (2 ms) of the 20 ms frame.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: 'External 5.0V 2A BEC / Buck Regulator (Servo Red) + Common GND with UNO',
        interfacePin: 'D9 (50 Hz Servo PWM Signal)',
        driverOrExternal: 'Internal H-bridge + feedback pot inside servo; external 5V BEC + 470 µF bulk cap recommended',
        wiringSummary: 'Connect the orange/yellow signal wire to Arduino D9. Power the red V+ wire from an external 5V BEC (especially for MG996R or multi-servo arms) and tie brown/black GND to both the BEC and Arduino GND.',
        pins: [
          { pin: 'Orange / Yellow', name: 'PWM Control Signal', dir: 'IN', uno: 'D9 (Servo.h)', note: 'High-impedance logic input (< 1 mA). Needs 50 Hz 1000–2000 µs pulses.' },
          { pin: 'Red', name: 'Servo Power (+4.8V..6.0V)', dir: 'PWR', uno: 'Ext 5V BEC', note: 'Never exceed 6.0 V. Stalling SG90 draws ~700 mA; MG996R draws 2.5 A.' },
          { pin: 'Brown / Black', name: 'Common Ground', dir: 'GND', uno: 'GND + BEC GND', note: 'Without shared GND, the PWM pulse has no voltage reference and horn jitters wildly.' }
        ],
        visualKind: 'motor_servo',
        wires: [
          { from: 'D9', to: 'SIG', color: '#F59E0B', label: '50Hz PWM' },
          { from: 'EXT+', to: 'VCC', color: '#EF4444', label: '5V BEC' },
          { from: 'GND', to: 'GND', color: '#334155', label: 'GND' }
        ]
      },
      controls: [
        { key: 'pulseUs', label: 'PWM Pulse Width', min: 500, max: 2500, step: 25, default: 1500, unit: 'µs' },
        { key: 'loadKgCm', label: 'External Horn Load', min: 0, max: 2.5, step: 0.1, default: 0.4, unit: 'kg·cm' },
        { key: 'vcc', label: 'Servo Supply (V_servo)', min: 3.5, max: 7.5, step: 0.1, default: 5.0, unit: 'V' }
      ],
      evaluate: function (p) {
        const cfg = p || {};
        const pulseUs = clamp(num(cfg.pulseUs, 1500), 500, 2500);
        const loadKgCm = clamp(num(cfg.loadKgCm, 0.4), 0, 2.5);
        const vcc = clamp(num(cfg.vcc, 5.0), 3.5, 7.5);

        const rawAngle = ((pulseUs - 1000) / 1000) * 180;
        const hardStop = pulseUs < 900 || pulseUs > 2100;
        const clampedAngle = clamp(rawAngle, 0, 180);
        const dutyPct = (pulseUs / 20000) * 100;

        // SG90 specs: 1.8 kg·cm @ 4.8V, 2.25 kg·cm @ 6.0V; 0.12 s/60° @ 4.8V
        const tauStall = 1.8 * (vcc / 4.8);
        const transit60s = 0.12 * (4.8 / Math.max(3.2, vcc));
        const brownout = vcc < 4.2;
        const overload = loadKgCm > tauStall;
        const stalled = hardStop || overload || brownout;

        const stallCurrentA = 0.72 * (vcc / 5.0);
        const loadFrac = clamp(loadKgCm / Math.max(0.1, tauStall), 0, 1);
        let iDrawA = 0.012 + loadFrac * (stallCurrentA - 0.012);
        if (hardStop || overload) iDrawA = stallCurrentA;
        if (brownout) iDrawA = 0.08;
        const iDrawMa = iDrawA * 1000;
        const pWatt = vcc * iDrawA;

        // Curve 1: Pulse Width (500..2500 µs) -> Shaft Angle (0..180°)
        // Curve 2: Pulse Width -> Current Draw (mA), spiking sharply in hard-stop zones
        const pts1 = [];
        const pts2 = [];
        const N = 40;
        for (let i = 0; i <= N; i++) {
          const us = 500 + (2000 * i) / N;
          const ang = clamp(((us - 1000) / 1000) * 180, 0, 180);
          const isStop = us < 900 || us > 2100;
          const curMa = (isStop || overload) ? stallCurrentA * 1000 : (0.012 + loadFrac * (stallCurrentA - 0.012)) * 1000;
          pts1.push({ x: r(us, 0), y: r(ang, 1) });
          pts2.push({ x: r(us, 0), y: r(clamp(curMa, 0, 1100), 0) });
        }

        let danger = null;
        let warn = null;
        if (vcc > 6.5) {
          danger = 'OVER-VOLTAGE (' + vcc.toFixed(1) + ' V > 6.5 V Abs Max): Destroys the internal KC5188 servo IC and H-bridge output stage.';
        } else if (hardStop) {
          danger = 'END-STOP STALL (' + pulseUs + ' µs): Pulse outside 1000–2000 µs rams the horn against the internal plastic stop at ' + Math.round(iDrawMa) + ' mA, stripping gears.';
        } else if (overload) {
          danger = 'TORQUE STALL (' + loadKgCm.toFixed(1) + ' > ' + tauStall.toFixed(2) + ' kg·cm): Servo locked at ' + Math.round(iDrawMa) + ' mA stall current. Use an external 5V BEC or MG996R.';
        } else if (brownout) {
          warn = 'BROWNOUT (' + vcc.toFixed(1) + ' V < 4.8 V Min): Internal comparator loses reference; horn jitters and cannot hold torque.';
        } else if (iDrawMa >= 450) {
          warn = 'BEC POWER REQUIRED (' + Math.round(iDrawMa) + ' mA): Exceeds safe Arduino UNO 5V pin draw (~400 mA). Power from an external 5V 2A BEC with shared GND.';
        } else if (vcc > 6.0) {
          warn = 'ABOVE 6.0 V RECOMMENDED: Accelerates motor brush wear and IC heating. Keep supply inside 4.8–6.0 V.';
        }

        return {
          primaryReadout: Math.round(clampedAngle) + '° (' + pulseUs + ' µs)',
          secondaryReadout: Math.round(iDrawMa) + ' mA · Stall limit ' + tauStall.toFixed(2) + ' kg·cm · ' + transit60s.toFixed(2) + ' s/60°',
          metrics: [
            { label: 'Target Angle', val: Math.round(clampedAngle) + '°', tone: hardStop ? 'coral' : 'emerald' },
            { label: 'Current Draw', val: Math.round(iDrawMa) + ' mA', tone: iDrawMa > 600 ? 'coral' : iDrawMa > 450 ? 'amber' : 'teal' },
            { label: 'Stall Torque', val: tauStall.toFixed(2) + ' kg·cm', tone: overload ? 'coral' : 'cobalt' },
            { label: '50 Hz Duty / Pwr', val: dutyPct.toFixed(1) + '% · ' + pWatt.toFixed(2) + ' W', tone: 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'motor_curve',
          graphMeta: {
            title: 'RC Servo Angle & End-Stop Current vs Pulse Width',
            xLabel: 'PWM Pulse Width (µs)',
            yLabel: 'Horn Angle (°)',
            xMin: 500,
            xMax: 2500,
            yMin: 0,
            yMax: 180,
            opX: pulseUs,
            opY: r(clampedAngle, 1),
            curvePts: pts1,
            curve1Label: 'Horn Angle (°)',
            curve2Pts: pts2,
            curve2Label: 'Current (mA)',
            curve2YMax: 1100
          },
          animState: {
            norm: clampedAngle / 180,
            rpm: 0,
            angleDeg: r(clampedAngle, 1),
            dir: pulseUs >= 1500 ? 1 : -1,
            throttle: dutyPct / 100,
            active: !brownout,
            stalled: stalled
          }
        };
      },
      datasheet: {
        manufacturer: 'TowerPro',
        docRef: 'SG90 9g Micro Servo & MG996R Technical Spec',
        summary: 'Specifies 50 Hz pulse-width encoding, voltage-dependent stall torque and transit speed, deadband width, and worst-case stall current draw.',
        specs: [
          { section: 'Supply', param: 'Operating Supply Voltage (V_CC)', min: '4.8 V', typ: '5.0 V', max: '6.0 V', absMax: '6.5 V', decode: 'Run from a regulated 5V BEC or 4x NiMH pack. Connecting a 2S LiPo (7.4–8.4 V) directly destroys the internal IC.' },
          { section: 'Signal', param: 'Control Pulse Width (0°–180°)', min: '1000 µs', typ: '1500 µs', max: '2000 µs', absMax: '500–2400 µs', decode: '1500 µs centers the shaft at 90°. Pushing past the mechanical travel range jams the horn into the plastic stop at full stall current.' },
          { section: 'Signal', param: 'Frame Period / Refresh Rate', min: '16 ms', typ: '20 ms (50 Hz)', max: '25 ms', absMax: '—', decode: 'Standard analog servos update their motor drive 50 times per second. Arduino analogWrite() at 490 Hz will NOT work; always use Servo.h.' },
          { section: 'Torque', param: 'SG90 Stall Torque (4.8V / 6.0V)', min: '1.6 kg·cm', typ: '1.8 kg·cm', max: '2.2 kg·cm', absMax: '—', decode: '1.8 kg·cm means the horn can hold 1.8 kg at a 1 cm lever arm, or 0.36 kg at 5 cm. For heavier robots, MG996R delivers 9.4–11 kg·cm.' },
          { section: 'Speed', param: 'No-Load Transit Speed (60°)', min: '0.10 s', typ: '0.12 s', max: '0.15 s', absMax: '—', decode: 'Time required to sweep 60° unloaded at 4.8 V (~500 °/s). Higher voltage increases speed slightly at the cost of shorter brush life.' },
          { section: 'Current', param: 'Running / Stall Current (SG90)', min: '10 mA idle', typ: '220 mA run', max: '720 mA stall', absMax: '2.5 A (MG996R)', decode: 'Idle current is tiny, but stalling a single SG90 pulls ~720 mA (and MG996R pulls 2.5 A), instantly crashing an Arduino USB power rail.' },
          { section: 'Control', param: 'Deadband Width', min: '4 µs', typ: '5 µs', max: '10 µs', absMax: '—', decode: 'Minimum pulse change required before the motor reacts (~0.9°). Prevents the servo from hunting back and forth at rest.' }
        ],
        proTip: 'Add a 470 µF electrolytic capacitor across the external 5V BEC power rail next to your servos to absorb sudden current spikes during rapid reversals.',
        commonMistake: 'Driving a servo with Arduino analogWrite() (490/980 Hz PWM) instead of Servo.h (50 Hz), or powering an MG996R from the UNO 5V pin so the microcontroller resets every time the horn moves.'
      },
      code: {
        title: '50 Hz Microsecond RC Servo Control (Servo.h)',
        snippet: `// M2: Closed-Loop RC Servo Motor (SG90 / MG996R)
#include <Servo.h>

Servo armServo;
const int PIN_SERVO = 9;

void setup() {
  // Clamp to safe 1000-2000 us window to avoid plastic end-stop stall
  armServo.attach(PIN_SERVO, 1000, 2000);
  armServo.writeMicroseconds(1500); // Center at 90 deg
  delay(800);
}

void loop() {
  // Smooth sweep from 0 deg (1000 us) to 180 deg (2000 us)
  for (int us = 1000; us <= 2000; us += 20) {
    armServo.writeMicroseconds(us);
    delay(25);
  }
  delay(600);
  for (int us = 2000; us >= 1000; us -= 20) {
    armServo.writeMicroseconds(us);
    delay(25);
  }
  delay(600);
}`
      },
      quiz: {
        question: 'Your robotic gripper uses two MG996R servos powered from the Arduino UNO 5V pin. Every time the claw closes firmly on an object, the Arduino reboots. What does the datasheet explain?',
        options: [
          { text: 'The PWM signal wire is drawing too much current from pin D9.', ok: false, explain: 'The PWM signal input is high-impedance and draws less than 1 mA.' },
          { text: 'Stalling an MG996R draws up to 2.5 A, collapsing the Arduino 5V rail; servos need an external 5V BEC with shared GND.', ok: true, explain: 'Correct! Gripping a solid object stalls the servo motor. Two MG996R servos can demand 5 A peak, browning out the UNO regulator.' },
          { text: 'The 5 µs deadband causes a short circuit when the pulse equals 1500 µs.', ok: false, explain: 'Deadband simply ignores tiny pulse jitter under 5 µs to keep the horn steady.' }
        ]
      }
    },

    /* ------------------------------------------------------------------------
     * M3: Bipolar Hybrid Stepper Motor (NEMA-17 17HS4401 + A4988)
     * ------------------------------------------------------------------------ */
    {
      id: 'motor_nema17',
      num: 'M3',
      kind: 'motor',
      signalType: 'motor',
      domain: 'motor',
      name: 'NEMA-17 Bipolar Stepper + A4988',
      partNo: '17HS4401 (1.8° Hybrid) + Allegro A4988 Driver',
      tagline: 'Precision open-loop stepping down to 0.1125° per microstep with active chopper current limiting.',
      badge: 'Bipolar Stepper',
      simLabId: 'a4988',
      theory: {
        beginner: 'A stepper motor divides one full circle into 200 crisp magnetic detents, each exactly 1.8° apart. Every time the Arduino sends a single short pulse to the A4988 STEP pin, the shaft locks onto the next tooth—letting 3D printers and CNC machines move accurately to fractions of a millimeter without an encoder, as long as load torque never exceeds the motor pull-out limit.',
        mechanism: 'Inside the 17HS4401 sit two independent stator coil pairs (A and B) surrounding a 50-tooth magnetized rotor. Because coil resistance is tiny (1.5 Ω), connecting 12 V directly would push a destructive 8 A. The A4988 solves this with constant-current PWM chopping: it monitors phase current across sense resistors (R_sense = 0.10 Ω) and switches MOSFETs off whenever current hits I_max = V_ref / (8 · R_sense). By proportioning sine and cosine currents between coils A and B, it splits each 1.8° full step into up to 16 smooth microsteps.',
        equation: 'I_max = V_ref / (8 · R_sense)    |    RPM = (PPS / (200 · M)) · 60',
        equationNote: 'For R_sense = 0.10 Ω, V_ref = 0.68 V limits each phase to 0.85 A. Microstep divisor M is 1, 2, 4, 8, or 16 via MS1–MS3.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '12V–24V 2A Motor Supply (VMOT + 100 µF Cap) + 5V Logic (VDD from UNO)',
        interfacePin: 'D3 (STEP), D2 (DIR), D4/D5/D6 (MS1/MS2/MS3)',
        driverOrExternal: 'Allegro A4988 Carrier + 100 µF ≥35V decoupling cap on VMOT + stick-on heatsink',
        wiringSummary: 'Place a 100 µF electrolytic capacitor right across VMOT and GND to absorb back-EMF spikes. Jumper RESET to SLEEP on the A4988, wire STEP to D3 and DIR to D2, and NEVER unplug the motor while VMOT is powered.',
        pins: [
          { pin: 'VMOT / GND', name: 'Motor Supply (8–35V)', dir: 'PWR', uno: 'External +12V', note: 'Requires 100 µF capacitor across VMOT–GND to prevent killing the A4988 on power-up.' },
          { pin: 'VDD / GND', name: 'Logic Supply (3.3–5V)', dir: 'PWR', uno: '5V & GND', note: 'Powers internal logic decoder; share GND with VMOT supply.' },
          { pin: 'STEP', name: 'Step Pulse Input', dir: 'IN', uno: 'D3', note: 'Each rising edge (≥1 µs HIGH) advances rotor by 1 microstep.' },
          { pin: 'DIR', name: 'Rotation Direction', dir: 'IN', uno: 'D2', note: 'LOW = CW, HIGH = CCW. Hold stable ≥200 ns before STEP edge.' },
          { pin: 'RST + SLP', name: 'Reset & Sleep (Active Low)', dir: 'IN', uno: 'Jumper Together', note: 'Tie RESET and SLEEP together so internal pull-up keeps driver awake.' },
          { pin: '1A/1B, 2A/2B', name: 'Bipolar Coil Pairs', dir: 'OUT', uno: 'NEMA-17 Leads', note: 'Verify each coil pair with multimeter (~1.5 Ω). Never disconnect while live!' }
        ],
        visualKind: 'motor_nema17',
        wires: [
          { from: 'D3', to: 'STEP', color: '#F59E0B', label: 'STEP' },
          { from: 'D2', to: 'DIR', color: '#3B82F6', label: 'DIR' },
          { from: '5V', to: 'VDD', color: '#EF4444', label: '5V' },
          { from: 'GND', to: 'GND', color: '#334155', label: 'GND' },
          { from: 'EXT+', to: 'VMOT', color: '#8B5CF6', label: '12V' }
        ]
      },
      controls: [
        { key: 'pps', label: 'Step Pulse Rate (STEP)', min: 0, max: 4000, step: 50, default: 600, unit: 'PPS' },
        { key: 'microIdx', label: 'Microstep (0=1/1 .. 4=1/16)', min: 0, max: 4, step: 1, default: 2, unit: 'lvl' },
        { key: 'vref', label: 'A4988 Vref Current Limit', min: 0.2, max: 1.4, step: 0.05, default: 0.68, unit: 'V' }
      ],
      evaluate: function (p) {
        const cfg = p || {};
        const pps = clamp(num(cfg.pps, 600), 0, 4000);
        const microIdx = clamp(Math.round(num(cfg.microIdx, 2)), 0, 4);
        const vref = clamp(num(cfg.vref, 0.68), 0.2, 1.4);

        const microTable = [1, 2, 4, 8, 16];
        const microLabels = ['1/1 Full', '1/2 Half', '1/4 Quarter', '1/8 Eighth', '1/16 Micro'];
        const microDiv = microTable[microIdx];
        const microLabel = microLabels[microIdx];

        const rSense = 0.10; // Ohms
        const iMax = vref / (8 * rSense); // A per phase
        const stepsPerRev = 200 * microDiv;
        const stepAngleDeg = 1.8 / microDiv;
        const rpmCmd = (pps / stepsPerRev) * 60;
        const fullStepHz = pps / microDiv;

        // 17HS4401: 40 N·cm holding @ 1.7A, L = 3.2 mH, Vs = 12V
        const tauHold = 40 * Math.min(1.12, iMax / 1.70);
        const fKnee = Math.max(180, 12 / (2 * Math.PI * 0.0032 * Math.max(0.28, iMax)));
        const loadReqNcm = 10.0; // Typical 3D printer carriage load torque (10 N·cm)

        function calcPullOut(stepRatePps) {
          const fFull = stepRatePps / microDiv;
          return (tauHold * 0.88) / Math.sqrt(1 + Math.pow(fFull / fKnee, 2));
        }

        const tauPullOut = calcPullOut(pps);
        const missedSteps = pps > 0 && tauPullOut < loadReqNcm;
        const actualRpm = missedSteps ? 0 : rpmCmd;
        const mechPowerW = (tauPullOut / 100) * (actualRpm * 2 * Math.PI / 60);

        // Curve 1: Pull-Out Torque (N·cm) vs Step Pulse Rate (0..4000 PPS)
        // Curve 2: Available Mechanical Power (W) vs Step Pulse Rate
        const pts1 = [];
        const pts2 = [];
        const N = 40;
        for (let i = 0; i <= N; i++) {
          const f = (4000 * i) / N;
          const tOut = calcPullOut(f);
          const rpmAtF = (f / stepsPerRev) * 60;
          const pW = (tOut / 100) * (rpmAtF * 2 * Math.PI / 60);
          pts1.push({ x: r(f, 0), y: r(clamp(tOut, 0, 45), 2) });
          pts2.push({ x: r(f, 0), y: r(clamp(pW, 0, 18), 2) });
        }

        let danger = null;
        let warn = null;
        if (iMax > 1.55) {
          danger = 'A4988 THERMAL DANGER (I_max = ' + iMax.toFixed(2) + ' A): Exceeds heatsinked A4988 safe continuous limit (1.5 A). Triggers thermal shutdown or burns PCB traces.';
        } else if (missedSteps) {
          danger = 'MISSED STEPS / STALL: Pull-out torque (' + tauPullOut.toFixed(1) + ' N·cm) fell below 10.0 N·cm gantry load at ' + pps + ' PPS. Lower speed, raise Vref, or use 24V VMOT.';
        } else if (iMax > 1.0) {
          warn = 'HEATSINK REQUIRED (I_max = ' + iMax.toFixed(2) + ' A > 1.0 A): Stick an aluminum heatsink with airflow onto the A4988 IC.';
        } else if (tauPullOut < loadReqNcm * 1.35) {
          warn = 'LOW TORQUE MARGIN (' + tauPullOut.toFixed(1) + ' N·cm vs 10 N·cm load): Sudden acceleration will skip steps. Add a trapezoidal speed ramp.';
        }

        return {
          primaryReadout: missedSteps ? 'STALLED (SKIPPED)' : r(actualRpm, 1) + ' RPM (' + microLabel + ')',
          secondaryReadout: 'I_max ' + iMax.toFixed(2) + ' A · Pull-out ' + tauPullOut.toFixed(1) + ' N·cm · ' + stepAngleDeg.toFixed(3) + '°/step',
          metrics: [
            { label: 'Chopper I_max', val: iMax.toFixed(2) + ' A', tone: iMax > 1.55 ? 'coral' : iMax > 1.0 ? 'amber' : 'emerald' },
            { label: 'Pull-Out Torque', val: tauPullOut.toFixed(1) + ' N·cm', tone: missedSteps ? 'coral' : tauPullOut < 13.5 ? 'amber' : 'teal' },
            { label: 'Resolution', val: stepsPerRev + ' stp/rev', tone: 'cobalt' },
            { label: 'Full-Step Freq', val: Math.round(fullStepHz) + ' Hz · ' + mechPowerW.toFixed(1) + ' W', tone: 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'motor_curve',
          graphMeta: {
            title: 'NEMA-17 Pull-Out Torque Roll-Off & Power vs PPS',
            xLabel: 'Step Rate (PPS)',
            yLabel: 'Pull-Out Torque (N·cm)',
            xMin: 0,
            xMax: 4000,
            yMin: 0,
            yMax: 45,
            opX: pps,
            opY: r(clamp(tauPullOut, 0, 45), 2),
            curvePts: pts1,
            curve1Label: 'Pull-Out Torque (N·cm)',
            curve2Pts: pts2,
            curve2Label: 'Shaft Power (W)',
            curve2YMax: 18,
            safeMaxY: loadReqNcm
          },
          animState: {
            norm: clamp(actualRpm / 300, 0, 1),
            rpm: r(actualRpm, 1),
            angleDeg: r((pps * stepAngleDeg) % 360, 1),
            dir: pps > 0 ? 1 : 0,
            stepMode: microLabel,
            active: pps > 0 && !missedSteps,
            stalled: missedSteps
          }
        };
      },
      datasheet: {
        manufacturer: 'USONGSHINE / Allegro MicroSystems',
        docRef: '17HS4401 Spec & A4988-DS Rev 5',
        summary: 'Covers NEMA-17 coil resistance and inductance, holding torque at rated current, and A4988 chopper current setting via V_ref and R_sense.',
        specs: [
          { section: 'Mechanical', param: 'Full Step Angle (200 steps/rev)', min: '1.71°', typ: '1.80°', max: '1.89°', absMax: '±5% non-cumul.', decode: 'Step error does not accumulate over rotations: after 200 full steps the shaft returns to within ±0.09° of zero.' },
          { section: 'Torque', param: 'Holding Torque (2 phases on)', min: '38 N·cm', typ: '40 N·cm', max: '—', absMax: '—', decode: 'Static torque holding a stopped rotor at 1.7 A. Moving pull-out torque is always lower and drops as speed climbs.' },
          { section: 'Electrical', param: 'Phase Resistance / Inductance', min: '1.35 Ω', typ: '1.5 Ω / 3.2 mH', max: '1.65 Ω', absMax: '—', decode: 'Low resistance requires a current-limiting chopper driver; coil inductance (3.2 mH) causes high-speed torque roll-off unless you raise VMOT (e.g. 24 V).' },
          { section: 'Electrical', param: 'Rated Phase Current (17HS4401)', min: '—', typ: '1.5 A', max: '1.7 A', absMax: '1.7 A / phase', decode: 'Set A4988 V_ref to 70–85% of rated current (0.85–1.2 A) to keep motor temperature below 60 °C during long prints.' },
          { section: 'Driver', param: 'A4988 Motor Supply (VMOT)', min: '8.0 V', typ: '12–24 V', max: '35.0 V', absMax: '35.0 V', decode: 'Higher VMOT (24 V vs 12 V) pushes current through coil inductance twice as fast, extending high-speed pull-out torque.' },
          { section: 'Driver', param: 'A4988 Continuous Output Current', min: '—', typ: '1.0 A bare', max: '1.5 A cooled', absMax: '2.0 A peak', decode: 'Without a heatsink, A4988 hits thermal shutdown above 1.0 A. Always verify your carrier board R_sense value (0.05, 0.068, or 0.10 Ω) before computing V_ref.' },
          { section: 'Timing', param: 'Minimum STEP Pulse Width (t_WH)', min: '1.0 µs', typ: '5.0 µs', max: '—', absMax: '—', decode: 'Hold STEP HIGH for at least 1 µs and LOW for at least 1 µs. Arduino digitalWrite() naturally takes ~4 µs, safely meeting the spec.' },
          { section: 'Thermal', param: 'A4988 Thermal Shutdown (T_JTSD)', min: '150 °C', typ: '165 °C', max: '180 °C', absMax: '150 °C op max', decode: 'Internal protection cuts off the MOSFET bridges when die temperature exceeds 165 °C, making the motor twitch or drop steps.' }
        ],
        proTip: 'Measure V_ref directly between the A4988 metal trimpot screw and GND with a multimeter while VDD is powered, BEFORE connecting the stepper motor.',
        commonMistake: 'Unplugging or wiggling the 4-wire stepper connector while 12V VMOT is energized: the collapsing coil inductance generates an unclamped voltage arc that instantly kills the A4988 chip.'
      },
      code: {
        title: 'A4988 Quarter-Step Smooth Pulse Driver',
        snippet: `// M3: NEMA-17 17HS4401 + A4988 (Quarter-Step = 800 steps/rev)
const int PIN_STEP = 3;
const int PIN_DIR  = 2;
const int STEPS_PER_REV = 800; // MS1=LOW, MS2=HIGH, MS3=LOW (1/4 step)

void stepMove(long steps, int pulseDelayUs) {
  digitalWrite(PIN_DIR, steps >= 0 ? HIGH : LOW);
  long count = abs(steps);
  for (long i = 0; i < count; i++) {
    digitalWrite(PIN_STEP, HIGH);
    delayMicroseconds(5);           // > 1.0 us datasheet minimum
    digitalWrite(PIN_STEP, LOW);
    delayMicroseconds(pulseDelayUs);
  }
}

void setup() {
  pinMode(PIN_STEP, OUTPUT);
  pinMode(PIN_DIR, OUTPUT);
}

void loop() {
  // 1 full revolution CW at ~600 PPS (1660 us period)
  stepMove(STEPS_PER_REV, 1660);
  delay(800);
  // 1 full revolution CCW
  stepMove(-STEPS_PER_REV, 1660);
  delay(800);
}`
      },
      quiz: {
        question: 'Your A4988 board uses R_sense = 0.10 Ω resistors and you want to limit motor current to 1.00 A per phase so the chip runs cool without a fan. What V_ref voltage should you dial in?',
        options: [
          { text: 'V_ref = 0.80 V (from V_ref = I_max × 8 × R_sense = 1.00 × 8 × 0.10)', ok: true, explain: 'Correct! V_ref = 1.00 A × 8 × 0.10 Ω = 0.80 V sets the internal chopper comparator right at 1.00 A per phase.' },
          { text: 'V_ref = 1.00 V (1 V per Ampere directly)', ok: false, explain: 'At V_ref = 1.00 V with R_sense = 0.10 Ω, I_max = 1.00 / 0.80 = 1.25 A, which will overheat an uncooled A4988.' },
          { text: 'V_ref = 0.10 V (equal to R_sense)', ok: false, explain: '0.10 V sets I_max to just 0.125 A — too weak to overcome bearing friction and move the shaft.' }
        ]
      }
    },

    /* ------------------------------------------------------------------------
     * M4: Unipolar Geared Stepper Motor (28BYJ-48 + ULN2003)
     * ------------------------------------------------------------------------ */
    {
      id: 'motor_28byj',
      num: 'M4',
      kind: 'motor',
      signalType: 'motor',
      domain: 'motor',
      name: 'Unipolar Geared Stepper (28BYJ-48)',
      partNo: '28BYJ-48-5V + TI ULN2003AN Darlington Array',
      tagline: 'Five-wire unipolar coils plus a 63.68:1 gearbox deliver 4,076 crisp half-steps per revolution for pennies.',
      badge: 'Unipolar Geared',
      simLabId: 'uln2003',
      theory: {
        beginner: 'The 28BYJ-48 is the classic starter stepper found in air-conditioner vents, smart blinds, and slow camera sliders. Instead of an expensive H-bridge, its five wires share one central +5V tap, so four simple low-side transistor switches inside the ULN2003 chip just pull each coil wire down to GND in sequence to walk the shaft around.',
        mechanism: 'Two stator windings are center-tapped and tied together to the red +5V wire, creating four half-coils (Blue, Pink, Yellow, Orange). Switching one coil at a time (Wave drive) saves power at 70% torque; energizing two adjacent coils (Full-step) maximizes torque; alternating 1 and 2 coils (8-state Half-step) doubles angular resolution to 5.625° at the rotor. Passing through the internal 63.68395:1 four-stage spur gearbox turns 64 rotor half-steps into 4,076 output half-steps per full shaft turn (0.088°/step).',
        equation: 'Steps/Rev (Half) = 64 × 63.684 ≈ 4,076    |    I_coil = (V_CC − V_CEsat) / 50 Ω',
        equationNote: 'Every ULN2003 Darlington channel includes a built-in clamp diode wired to COM (+5V), protecting the transistors from inductive coil kickback automatically.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: 'External 5.0V 500mA Supply (ULN2003 +5V Header) + Common GND with UNO',
        interfacePin: 'D8 (IN1), D9 (IN2), D10 (IN3), D11 (IN4)',
        driverOrExternal: 'ULN2003AN 7-Channel Darlington Driver Board with 4 phase LEDs & internal clamp diodes',
        wiringSummary: 'Plug the keyed 5-pin white JST connector straight into the ULN2003 board. Wire IN1–IN4 to Arduino D8–D11 and power the ULN2003 5V header from a dedicated 5V source with GND tied to Arduino GND.',
        pins: [
          { pin: 'IN1', name: 'Phase A (Blue coil)', dir: 'IN', uno: 'D8', note: 'HIGH turns on Darlington channel 1, sinking Blue wire to GND.' },
          { pin: 'IN2', name: 'Phase B (Pink coil)', dir: 'IN', uno: 'D9', note: 'LED B lights up whenever coil B is energized.' },
          { pin: 'IN3', name: 'Phase C (Yellow coil)', dir: 'IN', uno: 'D10', note: 'Remember to swap pins 2 & 3 (8, 10, 9, 11) if using Arduino Stepper.h!' },
          { pin: 'IN4', name: 'Phase D (Orange coil)', dir: 'IN', uno: 'D11', note: 'Completes the 4-phase clockwise/counterclockwise firing sequence.' },
          { pin: '+5V (Red)', name: 'Common Center Tap (COM)', dir: 'PWR', uno: 'External 5V', note: 'Feeds center taps of both coils and ULN2003 internal flyback diodes.' },
          { pin: 'GND (−)', name: 'Driver Ground', dir: 'GND', uno: 'GND + Ext GND', note: 'Return path for all 4 Darlington low-side switches.' }
        ],
        visualKind: 'motor_28byj',
        wires: [
          { from: 'D8', to: 'IN1', color: '#3B82F6', label: 'IN1' },
          { from: 'D9', to: 'IN2', color: '#EC4899', label: 'IN2' },
          { from: 'D10', to: 'IN3', color: '#F59E0B', label: 'IN3' },
          { from: 'D11', to: 'IN4', color: '#10B981', label: 'IN4' },
          { from: 'EXT+', to: '5V', color: '#EF4444', label: '5V' },
          { from: 'GND', to: 'GND', color: '#334155', label: 'GND' }
        ]
      },
      controls: [
        { key: 'stepRate', label: 'Step Frequency', min: 0, max: 900, step: 25, default: 300, unit: 'Hz' },
        { key: 'driveMode', label: 'Drive (0=Wave, 1=Full, 2=Half)', min: 0, max: 2, step: 1, default: 2, unit: 'mode' },
        { key: 'vcc', label: 'Motor Supply (VCC)', min: 4.0, max: 12.0, step: 0.5, default: 5.0, unit: 'V' }
      ],
      evaluate: function (p) {
        const cfg = p || {};
        const stepRate = clamp(num(cfg.stepRate, 300), 0, 900);
        const driveMode = clamp(Math.round(num(cfg.driveMode, 2)), 0, 2);
        const vcc = clamp(num(cfg.vcc, 5.0), 4.0, 12.0);

        const modes = [
          { name: 'Wave (1-Coil)', stepsPerRev: 2038, coils: 1.0, torqueScale: 0.70, maxHz: 450 },
          { name: 'Full (2-Coil)', stepsPerRev: 2038, coils: 2.0, torqueScale: 1.00, maxHz: 500 },
          { name: 'Half (8-State)', stepsPerRev: 4076, coils: 1.5, torqueScale: 0.85, maxHz: 650 }
        ];
        const m = modes[driveMode];

        const rCoil = 50.0; // Ohms per half-winding (5V version)
        const vSat = 0.9;   // ULN2003 Darlington V_CE(sat)
        const vCoil = Math.max(0, vcc - vSat);
        const iCoil = vCoil / rCoil;
        const iTotal = stepRate > 0 ? iCoil * m.coils : iCoil * m.coils; // holding current unless coils disabled
        const pTotal = vcc * iTotal;

        // Rated pull-in torque ~34.3 mN·m at 5V full-step, 100 Hz
        const vFactor = clamp(vCoil / 4.1, 0.2, 1.45);
        function torqueAtHz(hz) {
          if (hz > m.maxHz) return 0;
          const base = 36.0 * m.torqueScale * vFactor;
          const roll = 1 / Math.sqrt(1 + Math.pow(hz / (m.maxHz * 0.62), 2.4));
          return base * roll;
        }

        const stalled = stepRate > m.maxHz;
        const torqueNow = stalled ? 0 : torqueAtHz(stepRate);
        const rpmOut = stalled ? 0 : (stepRate / m.stepsPerRev) * 60;
        const degPerStep = 360 / m.stepsPerRev;

        const pts1 = [];
        const pts2 = [];
        const N = 36;
        for (let i = 0; i <= N; i++) {
          const hz = (900 * i) / N;
          const tq = torqueAtHz(hz);
          const sp = hz <= m.maxHz ? (hz / m.stepsPerRev) * 60 : 0;
          pts1.push({ x: r(hz, 0), y: r(clamp(tq, 0, 55), 2) });
          pts2.push({ x: r(hz, 0), y: r(clamp(sp, 0, 20), 2) });
        }

        let danger = null;
        let warn = null;
        if (vcc > 6.5) {
          danger = 'OVER-VOLTAGE (' + vcc.toFixed(1) + ' V on 5V 28BYJ-48): Coil power spikes to ' + pTotal.toFixed(2) + ' W, melting winding enamel on the 50 Ω coils.';
        } else if (stalled) {
          danger = 'PULL-OUT EXCEEDED (' + stepRate + ' Hz > ' + m.maxHz + ' Hz max): Rotor cannot follow coil switching — shaft buzzes at 0 RPM.';
        } else if (stepRate > m.maxHz * 0.8) {
          warn = 'NEAR PULL-OUT LIMIT: Torque drops steeply past ' + Math.round(m.maxHz * 0.8) + ' Hz. Reduce frequency for reliable startups.';
        } else if (vcc < 4.5) {
          warn = 'LOW SUPPLY (' + vcc.toFixed(1) + ' V): After ULN2003 0.9 V Darlington drop, only ' + vCoil.toFixed(1) + ' V reaches the coils.';
        }

        return {
          primaryReadout: stalled ? '0 RPM (BUZZ/STALL)' : rpmOut.toFixed(2) + ' RPM (' + m.name + ')',
          secondaryReadout: Math.round(iTotal * 1000) + ' mA · ' + torqueNow.toFixed(1) + ' mN·m · ' + degPerStep.toFixed(3) + '°/step',
          metrics: [
            { label: 'Output Torque', val: torqueNow.toFixed(1) + ' mN·m', tone: stalled ? 'coral' : torqueNow < 15 ? 'amber' : 'emerald' },
            { label: 'Total Current', val: Math.round(iTotal * 1000) + ' mA', tone: vcc > 6.5 ? 'coral' : 'teal' },
            { label: 'Gear Resolution', val: m.stepsPerRev + ' stp/rev', tone: 'cobalt' },
            { label: 'Coil Power', val: pTotal.toFixed(2) + ' W', tone: pTotal > 1.8 ? 'coral' : pTotal > 1.2 ? 'amber' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'motor_curve',
          graphMeta: {
            title: '28BYJ-48 Pull-In Torque & Output Speed vs Step Rate',
            xLabel: 'Step Frequency (Hz)',
            yLabel: 'Output Torque (mN·m)',
            xMin: 0,
            xMax: 900,
            yMin: 0,
            yMax: 55,
            opX: stepRate,
            opY: r(clamp(torqueNow, 0, 55), 2),
            curvePts: pts1,
            curve1Label: 'Output Torque (mN·m)',
            curve2Pts: pts2,
            curve2Label: 'Shaft Speed (RPM)',
            curve2YMax: 20
          },
          animState: {
            norm: clamp(rpmOut / 15, 0, 1),
            rpm: r(rpmOut, 2),
            angleDeg: r((stepRate * degPerStep) % 360, 1),
            dir: stepRate > 0 ? 1 : 0,
            stepMode: m.name,
            active: stepRate > 0 && !stalled,
            stalled: stalled
          }
        };
      },
      datasheet: {
        manufacturer: 'Kiatronics / Texas Instruments',
        docRef: '28BYJ-48-5V Datasheet & TI ULN2003A SLRS027P',
        summary: 'Documents the 5-wire unipolar coil resistance, exact internal spur gear ratio, maximum pull-in frequency, and ULN2003 Darlington current sink specs.',
        specs: [
          { section: 'Supply', param: 'Rated Coil Voltage (5V Model)', min: '4.5 V', typ: '5.0 V', max: '5.5 V', absMax: '6.5 V', decode: 'Make sure your stamp says 5V (not 12V). Running the 5V model on 12V pushes 4x the heat power (P = V²/R) into the sealed can.' },
          { section: 'Gearbox', param: 'Internal Gear Reduction Ratio', min: '—', typ: '63.68395:1', max: '64:1 nom.', absMax: '—', decode: 'Real gears inside are 32/9 × 22/11 × 26/9 × 31/10 = 63.68395. Use 4076 (not 4096) half-steps/rev for accurate clock hands!' },
          { section: 'Motion', param: 'Stride Angle (Half-Step Mode)', min: '—', typ: '5.625° / 64', max: '0.088°/step', absMax: '—', decode: 'The inner rotor takes 64 half-steps per turn; divided by the gearbox, each output half-step moves just 0.088°.' },
          { section: 'Speed', param: 'Max Pull-In / Pull-Out Frequency', min: '—', typ: '500 Hz in', max: '650 Hz out', absMax: '900 Hz no-load', decode: 'Starting straight at 700 Hz fails immediately because rotor inertia cannot jump from 0 to 10 RPM in 1.4 ms.' },
          { section: 'Torque', param: 'In-Position Pull-In Torque (100 Hz)', min: '30 mN·m', typ: '34.3 mN·m', max: '40 mN·m', absMax: '80 mN·m detent', decode: '34.3 mN·m equals ~350 gf·cm: enough to turn louvers, dials, or a small webcam, but not heavy robot wheels.' },
          { section: 'Electrical', param: 'DC Winding Resistance (25 °C)', min: '46 Ω', typ: '50 Ω', max: '54 Ω', absMax: '—', decode: 'Measure from Red (center tap) to any phase wire to get ~50 Ω, or phase-to-phase to get ~100 Ω.' },
          { section: 'Driver', param: 'ULN2003 Collector Current & V_CEsat', min: '0.9 V sat', typ: '150 mA load', max: '500 mA/ch', absMax: '50 V / 500 mA', decode: 'Each of the 7 Darlington pairs sinks up to 500 mA and includes an integrated freewheeling diode to COM for inductive protection.' }
        ],
        proTip: 'Write LOW to all four IN1–IN4 pins whenever the shaft does not need holding torque—this cuts idle current from ~160 mA down to 0 mA and stops the metal can from getting warm.',
        commonMistake: 'Using Arduino Stepper(2048, 8, 9, 10, 11) in sequential pin order: because the 28BYJ-48 wires cross internally, you must pass (8, 10, 9, 11) or the rotor only vibrates in place.'
      },
      code: {
        title: '28BYJ-48 8-State Half-Step Sequence (ULN2003)',
        snippet: `// M4: 28BYJ-48 Unipolar Stepper + ULN2003 (4076 half-steps/rev)
const int PINS[4] = {8, 9, 10, 11}; // IN1, IN2, IN3, IN4
const byte HALF_SEQ[8][4] = {
  {1,0,0,0}, {1,1,0,0}, {0,1,0,0}, {0,1,1,0},
  {0,0,1,0}, {0,0,1,1}, {0,0,0,1}, {1,0,0,1}
};

void stepHalf(long steps, int delayUs) {
  int dir = (steps >= 0) ? 1 : -1;
  static int idx = 0;
  for (long s = 0; s < abs(steps); s++) {
    idx = (idx + dir + 8) % 8;
    for (int c = 0; c < 4; c++) digitalWrite(PINS[c], HALF_SEQ[idx][c]);
    delayMicroseconds(delayUs);
  }
  // De-energize coils at rest to prevent heating
  for (int c = 0; c < 4; c++) digitalWrite(PINS[c], LOW);
}

void setup() {
  for (int c = 0; c < 4; c++) pinMode(PINS[c], OUTPUT);
}

void loop() {
  stepHalf(4076, 2000);  // Exact 360 deg CW (~500 Hz -> 7.3 RPM)
  delay(1000);
  stepHalf(-2038, 2000); // Exact 180 deg CCW
  delay(1000);
}`
      },
      quiz: {
        question: 'You build a 28BYJ-48 dial gauge using 8-state half-stepping and command 4,096 steps per revolution, yet after 10 full turns the pointer drifts ahead by 18°. Why?',
        options: [
          { text: 'The ULN2003 0.9 V saturation drop makes the gearbox slip by 0.5%.', ok: false, explain: 'Gear teeth mesh positively without slip; voltage drop only lowers torque.' },
          { text: 'The true internal gear ratio is 63.684:1 (4,076 half-steps/rev), not an exact 64:1 (4,096).', ok: true, explain: 'Correct! Commanding 4,096 instead of 4,075.77 overshoots by ~20.2 half-steps (1.79°) every turn, adding up to ~18° after 10 turns.' },
          { text: 'Unipolar motors lose 2 steps every time all 4 coils are turned off.', ok: false, explain: 'The drift is systematic and deterministic from the compound gear teeth ratio.' }
        ]
      }
    },

    /* ------------------------------------------------------------------------
     * M5: 3-Phase Brushless DC Outrunner Motor (2212 1000KV + 30A ESC)
     * ------------------------------------------------------------------------ */
    {
      id: 'motor_bldc',
      num: 'M5',
      kind: 'motor',
      signalType: 'motor',
      domain: 'motor',
      name: '3-Phase Brushless Outrunner + 30A ESC',
      partNo: 'A2212/13T 1000KV Outrunner + 30A BLHeli/SimonK ESC',
      tagline: 'Zero friction brushes, high power-to-weight ratio, and electronic 3-phase commutation driven by 1000–2000 µs throttle.',
      badge: '3-Phase BLDC',
      simLabId: 'bldcEsc',
      theory: {
        beginner: 'A brushless drone motor flips a brushed motor inside out: the copper coils sit motionless at the center while the outer aluminum bell lined with strong neodymium magnets spins around them. With no carbon brushes rubbing or sparking, it delivers over 100 W from a 50-gram package—but it can never run straight from a battery without an Electronic Speed Controller (ESC).',
        mechanism: 'The 30A ESC contains a 3-phase MOSFET inverter (6 power transistors) plus a fast microcontroller. Using 6-step trapezoidal commutation, it energizes two of the three phase wires (U, V, W) at any instant while listening to the back-EMF zero-crossing on the floating third wire to know exact rotor position without sensors. You command the ESC with a standard 50 Hz servo pulse (1000 µs = disarmed stop, 2000 µs = 100% throttle). Under a propeller, aerodynamic thrust rises with RPM squared while shaft power climbs with RPM cubed.',
        equation: 'RPM_nl = KV · V_batt · Throttle    |    T_prop ∝ RPM²    |    P_prop ∝ RPM³',
        equationNote: 'KV (RPM per Volt) is inversely proportional to torque constant (k_t ≈ 9.55 / KV). Swapping to a higher-KV motor on the same propeller spikes current sharply!'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '3S LiPo Battery (11.1V nom / 12.6V full, ≥25C) to ESC Thick Red/Black XT60',
        interfacePin: 'D9 (50 Hz ESC Throttle PWM: 1000–2000 µs)',
        driverOrExternal: '30A 3-Phase ESC (with built-in 5V BEC) + 3.5 mm bullet connectors to U/V/W phases',
        wiringSummary: 'Connect the three motor leads to the ESC U/V/W outputs (swap any two leads to reverse spin direction). Wire the ESC thin signal (white/orange) to Arduino D9 and black GND to Arduino GND. REMOVE the propeller during bench testing!',
        pins: [
          { pin: 'Signal (White)', name: 'Throttle PWM (1000–2000 µs)', dir: 'IN', uno: 'D9 (Servo.h)', note: 'Send 1000 µs for ≥2 s on startup so ESC plays arming beeps safely.' },
          { pin: 'GND (Black)', name: 'Signal Ground', dir: 'GND', uno: 'GND', note: 'Reference ground for the 50 Hz throttle signal.' },
          { pin: 'BEC +5V (Red)', name: 'ESC 5V Output (Optional)', dir: 'PWR', uno: 'Unconnected on USB', note: 'Leave disconnected when UNO is plugged into USB to avoid fighting two 5V sources.' },
          { pin: 'BATT + / −', name: 'High-Current LiPo Input', dir: 'PWR', uno: '3S LiPo XT60', note: 'Carries 10–30 A! Use thick 14–16 AWG silicone wire, never breadboard jumpers.' },
          { pin: 'U / V / W', name: '3-Phase AC Drive Leads', dir: 'OUT', uno: 'BLDC Motor 3 Wires', note: '6-step trapezoidal drive; swapping any two wires reverses motor direction.' }
        ],
        visualKind: 'motor_bldc',
        wires: [
          { from: 'D9', to: 'THR', color: '#F59E0B', label: '1000-2000µs' },
          { from: 'GND', to: 'GND', color: '#334155', label: 'GND' },
          { from: 'EXT+', to: 'LIPO+', color: '#EF4444', label: '3S 11.1V' }
        ]
      },
      controls: [
        { key: 'throttleUs', label: 'ESC Throttle Pulse', min: 1000, max: 2000, step: 20, default: 1460, unit: 'µs' },
        { key: 'cells', label: 'LiPo Pack Voltage (3S=11.1V)', min: 7.4, max: 16.8, step: 0.2, default: 11.1, unit: 'V' },
        { key: 'kv', label: 'Motor KV Rating', min: 800, max: 1400, step: 100, default: 1000, unit: 'RPM/V' }
      ],
      evaluate: function (p) {
        const cfg = p || {};
        const throttleUs = clamp(num(cfg.throttleUs, 1460), 1000, 2000);
        const cells = clamp(num(cfg.cells, 11.1), 7.4, 16.8);
        const kv = clamp(num(cfg.kv, 1000), 800, 1400);

        const thr = clamp((throttleUs - 1000) / 1000, 0, 1);
        const armedIdle = throttleUs <= 1040;

        // 1045 propeller aerodynamic model anchored to real A2212 1000KV 3S bench test:
        // At 11.1V, 1000KV, 100% thr -> ~8,800 RPM loaded, ~820 gf thrust, ~12.5 A
        function calcAtThr(tFrac) {
          if (tFrac <= 0.04) {
            return { rpm: 0, thrustG: 0, iDraw: 0.06, pElec: cells * 0.06, pMech: 0, eFreq: 0 };
          }
          const rpmNL = kv * cells * tFrac;
          const loadSag = clamp(0.86 - 0.06 * (kv / 1000) * tFrac, 0.65, 0.86);
          const rpmLoaded = rpmNL * loadSag;
          const ratio = rpmLoaded / 8800;
          const thrustG = 820 * ratio * ratio;
          const pMech = 110 * ratio * ratio * ratio;
          const eff = clamp(0.68 + 0.13 * Math.sin(Math.PI * Math.min(1, tFrac * 0.92)), 0.55, 0.82);
          const pElec = pMech / eff + 4.5 * tFrac;
          const iDraw = clamp(pElec / cells, 0.1, 45);
          const eFreq = (rpmLoaded / 60) * 7; // 14 magnets = 7 pole pairs
          return { rpm: rpmLoaded, thrustG: thrustG, iDraw: iDraw, pElec: pElec, pMech: pMech, eFreq: eFreq };
        }

        const now = calcAtThr(thr);
        const thrustN = now.thrustG * 0.00981;
        const gPerWatt = now.pElec > 1 ? now.thrustG / now.pElec : 0;

        const pts1 = [];
        const pts2 = [];
        const N = 40;
        for (let i = 0; i <= N; i++) {
          const tf = i / N;
          const st = calcAtThr(tf);
          pts1.push({ x: r(tf * 100, 1), y: r(clamp(st.thrustG, 0, 1800), 1) });
          pts2.push({ x: r(tf * 100, 1), y: r(clamp(st.iDraw, 0, 35), 2) });
        }

        let danger = null;
        let warn = null;
        if (now.iDraw > 16.0) {
          danger = 'OVER-CURRENT (' + now.iDraw.toFixed(1) + ' A > 16 A 60s Max): 1045 prop at ' + cells.toFixed(1) + ' V (' + kv + 'KV) overheats A2212 windings and risks magnet demagnetization.';
        } else if (cells > 13.0 && thr > 0.55) {
          danger = '4S OVER-PROP HAZARD (' + cells.toFixed(1) + ' V): A2212 1000KV + 1045 prop is rated for 2S–3S LiPo (max 12.6 V). Switch to an 8045 prop on 4S.';
        } else if (now.iDraw > 12.0) {
          warn = 'ABOVE 12 A CONTINUOUS: Motor exceeds continuous thermal rating; keep bursts short or step down prop pitch.';
        } else if (armedIdle) {
          warn = 'ESC ARMED / IDLE (≤1040 µs): Always initialize at 1000 µs for 2 seconds with propellers removed before advancing throttle.';
        }

        return {
          primaryReadout: armedIdle ? '0 RPM (ARMED IDLE)' : fmtComma(now.rpm) + ' RPM',
          secondaryReadout: Math.round(now.thrustG) + ' gf (' + thrustN.toFixed(2) + ' N) · ' + now.iDraw.toFixed(1) + ' A · ' + Math.round(now.pElec) + ' W',
          metrics: [
            { label: 'Static Thrust', val: Math.round(now.thrustG) + ' gf', tone: 'emerald' },
            { label: 'ESC Current', val: now.iDraw.toFixed(1) + ' A', tone: now.iDraw > 16 ? 'coral' : now.iDraw > 12 ? 'amber' : 'teal' },
            { label: 'Input Power', val: Math.round(now.pElec) + ' W', tone: now.pElec > 180 ? 'coral' : 'cobalt' },
            { label: '3-Ph Commutation', val: Math.round(now.eFreq) + ' Hz · ' + gPerWatt.toFixed(1) + ' g/W', tone: 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'motor_curve',
          graphMeta: {
            title: 'BLDC Static Thrust (∝ RPM²) & Current (∝ RPM³) vs Throttle',
            xLabel: 'Throttle (%)',
            yLabel: 'Static Thrust (gf)',
            xMin: 0,
            xMax: 100,
            yMin: 0,
            yMax: 1800,
            opX: r(thr * 100, 1),
            opY: r(clamp(now.thrustG, 0, 1800), 1),
            curvePts: pts1,
            curve1Label: 'Static Thrust (gf)',
            curve2Pts: pts2,
            curve2Label: 'ESC Current (A)',
            curve2YMax: 35
          },
          animState: {
            norm: clamp(now.rpm / 10000, 0, 1),
            rpm: r(now.rpm, 0),
            angleDeg: 0,
            dir: armedIdle ? 0 : 1,
            throttle: thr,
            active: !armedIdle,
            stalled: false
          }
        };
      },
      datasheet: {
        manufacturer: 'XXD / Hobbywing / BLHeli',
        docRef: 'A2212-13T 1000KV & 30A Brushless ESC Spec',
        summary: 'Defines motor KV constant, LiPo cell limits, 60-second current cap, propeller pairing guidance, and 30A ESC throttle calibration and arming sequence.',
        specs: [
          { section: 'Constant', param: 'Velocity Constant (KV)', min: '960', typ: '1000 RPM/V', max: '1040', absMax: '—', decode: 'No-load RPM per Volt applied. Lower KV (e.g. 920KV) swings larger props slowly; higher KV (2200KV) spins tiny racing props fast.' },
          { section: 'Supply', param: 'LiPo Battery Range (1045 Prop)', min: '2S (7.4 V)', typ: '3S (11.1 V)', max: '3S (12.6 V)', absMax: '4S w/ 8045', decode: 'A fully charged 3S LiPo starts at 12.6 V (4.2 V/cell). Using 4S with a 10-inch prop drives cubic power draw straight past winding limits.' },
          { section: 'Current', param: 'Max Efficiency / Peak Current', min: '4 A', typ: '10 A (80% eff)', max: '12 A cont.', absMax: '16 A (60 s)', decode: 'Peak motor efficiency (~80%) sits between 4 A and 10 A. Pushing past 16 A for over a minute cooks the copper enamel.' },
          { section: 'Electrical', param: 'Phase-to-Phase Resistance (R_m)', min: '0.08 Ω', typ: '0.09 Ω', max: '0.11 Ω', absMax: '—', decode: 'Ultra-low winding resistance enables 15+ A bursts with tiny heat loss, but means an instant dead short if you stall the bell.' },
          { section: 'Architecture', param: 'Configuration (Stator / Poles)', min: '—', typ: '12N14P', max: '7 pole pairs', absMax: '—', decode: '12 stator electromagnets and 14 rotor magnets (7 pole pairs). ESC electrical switching frequency equals (RPM / 60) × 7.' },
          { section: 'ESC', param: 'ESC Continuous / Burst Rating', min: '—', typ: '30 A cont.', max: '40 A (10 s)', absMax: '45 A', decode: 'Always oversize your ESC by 1.5–2x above max motor current (30 A ESC for a 12–16 A motor) for thermal safety margin.' },
          { section: 'Control', param: 'Throttle Arming & Full Span', min: '1000 µs stop', typ: '1500 µs mid', max: '2000 µs full', absMax: '50–400 Hz', decode: 'ESC refuses to spin until it receives minimum throttle (~1000 µs) at power-on — a critical safety interlock against runaway propellers.' }
        ],
        proTip: 'Always remove propellers when testing ESC code on a desk, and power the Arduino over USB with the ESC red BEC wire disconnected so the two 5V regulators never fight.',
        commonMistake: 'Powering a 30A ESC through thin breadboard jumper wires or a 1A wall adapter: voltage sags instantly on motor startup, causing the ESC to beep endlessly and reset.'
      },
      code: {
        title: 'Safe ESC Arming & Gradual BLDC Throttle Ramp',
        snippet: `// M5: 2212 1000KV Brushless Motor + 30A ESC
// SAFETY: Remove propeller before uploading or testing!
#include <Servo.h>

Servo esc;
const int PIN_ESC = 9;

void setup() {
  esc.attach(PIN_ESC, 1000, 2000);
  // Mandatory arming handshake: hold 1000 us minimum throttle
  esc.writeMicroseconds(1000);
  delay(2500); // Wait for ESC "ready" musical beep
}

void loop() {
  // Smooth ramp up to 50% throttle (1500 us)
  for (int us = 1080; us <= 1500; us += 10) {
    esc.writeMicroseconds(us);
    delay(40);
  }
  delay(2000);
  // Smooth spin-down back to armed idle
  for (int us = 1500; us >= 1000; us -= 10) {
    esc.writeMicroseconds(us);
    delay(30);
  }
  delay(3000);
}`
      },
      quiz: {
        question: 'You double the RPM of a BLDC propeller by switching from a 2S battery to a 4S battery on the same 1045 prop. Roughly how much does required aerodynamic shaft power increase?',
        options: [
          { text: '2× power, because power scales linearly with speed.', ok: false, explain: 'Aerodynamic drag torque grows with RPM², so power (torque × RPM) scales much steeper than linear.' },
          { text: '4× power, matching the thrust increase.', ok: false, explain: 'Static thrust scales with RPM² (4×), while shaft power scales with RPM³.' },
          { text: 'Up to 8× power (P ∝ RPM³), easily exceeding the A2212 16 A winding limit.', ok: true, explain: 'Correct! Because propeller drag torque scales with RPM² and P = τ·ω, doubling RPM demands 2³ = 8× mechanical power—burning out an over-propped motor.' }
        ]
      }
    },

    /* ------------------------------------------------------------------------
     * M6: DC Gearmotor with Quadrature Hall Encoder (JGA25-370 + L298N + PID)
     * ------------------------------------------------------------------------ */
    {
      id: 'motor_enc_dc',
      num: 'M6',
      kind: 'motor',
      signalType: 'motor',
      domain: 'motor',
      name: 'DC Gearmotor + Quadrature Hall Encoder',
      partNo: 'JGA25-370 (12V Metal Gear + 11 PPR Hall A/B) + L298N',
      tagline: 'Gearbox multiplies torque by G·η while 90° phase-shifted Hall pulses let a PID loop hold exact RPM under changing loads.',
      badge: 'Geared + Hall PID',
      simLabId: 'l298n',
      theory: {
        beginner: 'A bare DC motor spins at 6,500 RPM with barely enough torque to roll a heavy robot up a ramp, and slows down whenever the floor gets steeper. Bolting on a metal spur gearbox trades excess speed for massive wheel torque, while a tiny spinning magnetic disc on the rear shaft counts every fraction of a turn so your Arduino PID loop automatically adds PWM whenever a hill tries to slow the wheel.',
        mechanism: 'Inside the JGA25-370, a 12V brushed core drives a multi-stage steel gearhead of ratio G (e.g., 35:1), dividing speed by G while multiplying torque by G · η (where gearbox friction efficiency η ≈ 0.76). On the fast rear shaft, a ring magnet passes two Hall-effect sensors spaced 90 electrical degrees apart (Channel A and Channel B, 11 pulses/rev each). Reading all four rising/falling transitions (4x quadrature decoding) produces 44 × G counts per output shaft turn—and checking whether A leads B or B leads A immediately reveals rotation direction.',
        equation: 'τ_out = G · η · τ_m    |    ω_out = ω_m / G    |    CPR_out = 4 · PPR · G',
        equationNote: 'At G = 35:1 with an 11 PPR Hall disc, 4x quadrature gives 1,540 counts per wheel revolution (0.23° resolution) for rock-solid PID speed control.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '12V 2A Motor Supply (L298N VS) + 5V Logic (Encoder VCC from UNO 5V)',
        interfacePin: 'D2 (Hall A INT0), D3 (Hall B INT1), D9 (ENA PWM), D7/D8 (IN1/IN2)',
        driverOrExternal: 'L298N H-Bridge Driver + Internal Open-Collector Hall Pull-Ups (INPUT_PULLUP on D2/D3)',
        wiringSummary: 'Wire the two thick motor leads (M1/M2) to L298N OUT1/OUT2. Power the encoder PCB from Arduino 5V and GND, and wire Hall Channel A and B straight to hardware interrupt pins D2 and D3 with INPUT_PULLUP enabled.',
        pins: [
          { pin: 'M1 / M2 (Red/Wht)', name: 'DC Core Armature Leads', dir: 'PWR', uno: 'L298N OUT1/OUT2', note: 'High-current 12V motor drive; keep away from encoder signal wires.' },
          { pin: 'VCC (Blue)', name: 'Hall Sensor Power (3.3–5V)', dir: 'PWR', uno: '5V', note: 'Never connect 12V to encoder VCC—instant Hall IC destruction!' },
          { pin: 'GND (Black)', name: 'Encoder Ground', dir: 'GND', uno: 'GND', note: 'Tied cleanly to Arduino GND and L298N logic GND.' },
          { pin: 'C1 / Ch A (Yellow)', name: 'Quadrature Channel A', dir: 'OUT', uno: 'D2 (INT0)', note: 'Hardware interrupt pin; leads Channel B by 90° during forward rotation.' },
          { pin: 'C2 / Ch B (Green)', name: 'Quadrature Channel B', dir: 'OUT', uno: 'D3 (INT1)', note: 'Second hardware interrupt enables 4x decoding and instant direction check.' },
          { pin: 'ENA / IN1 / IN2', name: 'L298N PWM & Dir Inputs', dir: 'IN', uno: 'D9, D8, D7', note: 'PID loop continuously updates analogWrite(D9, u) to hold target RPM.' }
        ],
        visualKind: 'motor_enc_dc',
        wires: [
          { from: 'D2', to: 'CHA', color: '#F59E0B', label: 'Hall A (INT0)' },
          { from: 'D3', to: 'CHB', color: '#10B981', label: 'Hall B (INT1)' },
          { from: '5V', to: 'ENC5V', color: '#3B82F6', label: '5V Hall' },
          { from: 'D9', to: 'ENA', color: '#8B5CF6', label: 'PID PWM' },
          { from: 'EXT+', to: 'VS', color: '#EF4444', label: '12V' },
          { from: 'GND', to: 'GND', color: '#334155', label: 'GND' }
        ]
      },
      controls: [
        { key: 'targetRpm', label: 'PID Target Output Speed', min: 0, max: 240, step: 5, default: 100, unit: 'RPM' },
        { key: 'loadNm', label: 'Wheel Load Torque', min: 0, max: 1.2, step: 0.05, default: 0.25, unit: 'N·m' },
        { key: 'gearRatio', label: 'Gearbox Ratio (G:1)', min: 10, max: 100, step: 5, default: 35, unit: ':1' }
      ],
      evaluate: function (p) {
        const cfg = p || {};
        const targetRpm = clamp(num(cfg.targetRpm, 100), 0, 240);
        const loadNm = clamp(num(cfg.loadNm, 0.25), 0, 1.2);
        const gearRatio = clamp(num(cfg.gearRatio, 35), 10, 100);

        // 12V JGA25-370 core behind L298N (~10.5V effective)
        const rpmCoreNL = 6500;
        const tauCoreStall = 0.036; // N·m (36 mN·m)
        const iCoreStall = 2.10;    // A
        const iCore0 = 0.14;        // A
        const etaGear = 0.76;       // 3-stage metal spur gearbox efficiency

        const rpmOutNL = rpmCoreNL / gearRatio;
        const tauOutStall = tauCoreStall * gearRatio * etaGear;
        const rpmMaxAtLoad = Math.max(0, rpmOutNL * (1 - loadNm / Math.max(0.01, tauOutStall)));

        let stalled = false;
        let pidSaturated = false;
        let pwmPct = 0;
        let actualRpm = 0;

        if (targetRpm === 0) {
          pwmPct = 0;
          actualRpm = 0;
        } else if (loadNm >= tauOutStall) {
          stalled = true;
          pidSaturated = true;
          pwmPct = 100;
          actualRpm = 0;
        } else {
          const reqPwmFrac = (targetRpm / rpmOutNL) + (loadNm / tauOutStall);
          if (reqPwmFrac <= 1.0) {
            pwmPct = reqPwmFrac * 100;
            actualRpm = targetRpm;
          } else {
            pidSaturated = true;
            pwmPct = 100;
            actualRpm = rpmMaxAtLoad;
          }
        }

        const iDraw = pwmPct === 0
          ? 0
          : stalled
            ? iCoreStall
            : iCore0 + (iCoreStall - iCore0) * clamp(loadNm / Math.max(0.01, tauOutStall), 0, 1);

        const cprOut = Math.round(44 * gearRatio); // 11 PPR * 4x quadrature * G
        const encHz = (actualRpm / 60) * cprOut;
        const pMechOut = loadNm * (actualRpm * 2 * Math.PI / 60);
        const pElecIn = 10.5 * (pwmPct / 100) * iDraw;
        const totalEff = pElecIn > 0.05 ? clamp((pMechOut / pElecIn) * 100, 0, 75) : 0;

        // Curve 1: Output Speed (RPM) vs Load Torque (N·m) at 100% PWM
        // Curve 2: Overall Gearmotor Efficiency (%) vs Load Torque
        const xMax = Math.max(1.2, r(tauOutStall * 1.15, 2));
        const yMax = Math.max(250, Math.ceil((rpmOutNL * 1.15) / 50) * 50);
        const pts1 = [];
        const pts2 = [];
        const N = 36;
        for (let i = 0; i <= N; i++) {
          const tq = (tauOutStall * i) / N;
          const sp = Math.max(0, rpmOutNL * (1 - tq / tauOutStall));
          const iAtT = iCore0 + (iCoreStall - iCore0) * (tq / tauOutStall);
          const pOut = tq * (sp * 2 * Math.PI / 60);
          const pIn = 10.5 * iAtT;
          const eff = pIn > 0.05 ? clamp((pOut / pIn) * 100, 0, 75) : 0;
          pts1.push({ x: r(tq, 3), y: r(sp, 1) });
          pts2.push({ x: r(tq, 3), y: r(eff, 1) });
        }

        let danger = null;
        let warn = null;
        if (stalled) {
          danger = 'GEARBOX STALLED (' + loadNm.toFixed(2) + ' N·m ≥ ' + tauOutStall.toFixed(2) + ' N·m): Drawing ' + iDraw.toFixed(2) + ' A stall current — risk of stripped spur teeth and L298N cutoff.';
        } else if (loadNm > 0.82 * tauOutStall) {
          danger = 'GEAR OVERLOAD ZONE (>82% Stall): Running metal spur gears near stall torque accelerates tooth shear on impact loads.';
        } else if (pidSaturated) {
          warn = 'PID SATURATED (100% PWM): Target ' + targetRpm + ' RPM exceeds max loaded speed (' + Math.round(rpmMaxAtLoad) + ' RPM). Lower gear ratio or reduce wheel load.';
        } else if (encHz > 7500) {
          warn = 'HIGH INTERRUPT RATE (' + fmtComma(encHz) + ' Hz): Keep UNO ISR ultra-short (integer increment only) so quadrature counts never slip.';
        }

        return {
          primaryReadout: stalled ? '0 RPM (STALLED)' : Math.round(actualRpm) + ' RPM (PID ' + Math.round(pwmPct) + '% PWM)',
          secondaryReadout: fmtComma(encHz) + ' Hz Hall A/B · ' + fmtComma(cprOut) + ' CPR · Stall ' + tauOutStall.toFixed(2) + ' N·m',
          metrics: [
            { label: 'PID PWM Duty', val: Math.round(pwmPct) + '%', tone: pidSaturated ? 'amber' : 'emerald' },
            { label: 'Hall A/B Rate', val: fmtComma(encHz) + ' Hz', tone: encHz > 7500 ? 'amber' : 'cobalt' },
            { label: 'Output Stall τ', val: tauOutStall.toFixed(2) + ' N·m', tone: stalled ? 'coral' : loadNm > 0.82 * tauOutStall ? 'amber' : 'teal' },
            { label: 'Current / Eff', val: iDraw.toFixed(2) + ' A · ' + Math.round(totalEff) + '%', tone: iDraw > 1.8 ? 'coral' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'motor_curve',
          graphMeta: {
            title: 'Gearmotor Envelope (100% PWM) & Efficiency vs Torque',
            xLabel: 'Output Torque (N·m)',
            yLabel: 'Output Speed (RPM)',
            xMin: 0,
            xMax: xMax,
            yMin: 0,
            yMax: yMax,
            opX: r(clamp(loadNm, 0, xMax), 3),
            opY: r(clamp(actualRpm, 0, yMax), 1),
            curvePts: pts1,
            curve1Label: 'Max Speed Envelope (RPM)',
            curve2Pts: pts2,
            curve2Label: 'Efficiency (%)',
            curve2YMax: 80
          },
          animState: {
            norm: clamp(actualRpm / Math.max(50, rpmOutNL), 0, 1),
            rpm: r(actualRpm, 1),
            angleDeg: 0,
            dir: actualRpm > 0 ? 1 : 0,
            throttle: pwmPct / 100,
            active: actualRpm > 0 && !stalled,
            stalled: stalled
          }
        };
      },
      datasheet: {
        manufacturer: 'Chihai Motor / Pololu 25D Series',
        docRef: 'JGA25-370-12V Gearmotor & Dual Hall Encoder Spec',
        summary: 'Covers core motor speed-torque scaling across gear ratios, steel gearbox efficiency and radial load limits, and 11 PPR quadrature Hall sensor ratings.',
        specs: [
          { section: 'Motor', param: 'Rated Motor Voltage (M1/M2)', min: '6.0 V', typ: '12.0 V', max: '12.6 V', absMax: '15.0 V', decode: 'Core motor voltage applied through the H-bridge. Never route this 12V rail to the encoder VCC pin.' },
          { section: 'Gearbox', param: 'Gear Reduction & Efficiency (η)', min: '4.4:1', typ: '34:1 (η=76%)', max: '170:1', absMax: '25 kg·cm gear', decode: 'Every stage of spur gears loses roughly 8–10% to tooth friction; higher ratios multiply torque dramatically while cutting top RPM.' },
          { section: 'Performance', param: 'Output No-Load Speed (34:1 @ 12V)', min: '170 RPM', typ: '190 RPM', max: '215 RPM', absMax: '—', decode: 'Directly equals bare 6,500 RPM core divided by 34:1 reduction (with L298N voltage drop factored in).' },
          { section: 'Performance', param: 'Output Stall Torque (34:1)', min: '0.82 N·m', typ: '0.96 N·m', max: '1.10 N·m', absMax: '2.0 N·m gear', decode: 'Keep steady robot operating torque below 25–35% of stall torque for long gear life and peak efficiency.' },
          { section: 'Current', param: 'No-Load / Stall Current (12V)', min: '0.12 A', typ: '0.45 A rated', max: '2.10 A stall', absMax: '2.50 A', decode: 'At stall, current jumps 15x above no-load draw. Add a software stall timeout in your PID loop if encoder counts stay zero at 100% PWM!' },
          { section: 'Encoder', param: 'Hall Sensor Supply Voltage (VCC)', min: '3.3 V', typ: '5.0 V', max: '5.5 V', absMax: '6.0 V', decode: 'Powers the two tiny Hall switches on the rear PCB. Safe directly from Arduino 5V (draws < 15 mA).' },
          { section: 'Encoder', param: 'Magnetic Ring Resolution (PPR)', min: '—', typ: '11 PPR / ch', max: '44 CPR motor', absMax: '90° ±20° phase', decode: '11 magnetic pole pairs on the motor shaft yield 44 quadrature edges per motor turn, multiplied by gear ratio G at the wheel.' },
          { section: 'Output', param: 'Hall Output Stage (C1 / C2)', min: '0 V LOW', typ: 'Open-Collector', max: '5 V HIGH', absMax: '20 mA sink', decode: 'Many encoder boards require pull-up resistors to read crisp HIGH pulses; always set pinMode(pin, INPUT_PULLUP) on Arduino.' }
        ],
        proTip: 'Compute RPM inside a fixed 20–50 ms timer window using volatile atomic reads (noInterrupts() copy) and add a 0.5 s zero-count stall shutoff to protect your gearbox and H-bridge.',
        commonMistake: 'Wiring the 12V motor supply into the blue Encoder VCC wire (destroying both Hall ICs instantly) or polling encoder pins in loop() instead of hardware interrupts D2/D3, missing half the pulses.'
      },
      code: {
        title: 'Quadrature Hall Encoder ISR + Proportional-Integral Speed Loop',
        snippet: `// M6: JGA25-370 Gearmotor + Quadrature Hall Encoder + PI Speed Loop
const int PIN_CHA = 2, PIN_CHB = 3; // Hardware interrupts INT0/INT1
const int PIN_ENA = 9, PIN_IN1 = 8, PIN_IN2 = 7;
const float CPR_OUT = 1540.0;       // 11 PPR * 4x * 35:1 gearbox
const float TARGET_RPM = 120.0;

volatile long encCount = 0;
float integralErr = 0.0;
unsigned long lastMs = 0;

void isrChA() {
  // Quadrature check: if A == B, reverse; else forward
  encCount += (digitalRead(PIN_CHA) == digitalRead(PIN_CHB)) ? -1 : 1;
}

void setup() {
  pinMode(PIN_CHA, INPUT_PULLUP);
  pinMode(PIN_CHB, INPUT_PULLUP);
  pinMode(PIN_ENA, OUTPUT); pinMode(PIN_IN1, OUTPUT); pinMode(PIN_IN2, OUTPUT);
  digitalWrite(PIN_IN1, HIGH); digitalWrite(PIN_IN2, LOW);
  attachInterrupt(digitalPinToInterrupt(PIN_CHA), isrChA, CHANGE);
  Serial.begin(115200);
}

void loop() {
  unsigned long now = millis();
  if (now - lastMs >= 50) { // 20 Hz closed-loop PID update
    noInterrupts(); long ticks = encCount; encCount = 0; interrupts();
    float dt = (now - lastMs) / 1000.0;
    lastMs = now;
    float rpm = (ticks / (CPR_OUT * 0.5)) / dt * 60.0; // 2x on ChA CHANGE
    float err = TARGET_RPM - rpm;
    integralErr = constrain(integralErr + err * dt, -100, 100);
    int pwm = constrain((int)(1.4 * err + 3.2 * integralErr), 0, 255);
    analogWrite(PIN_ENA, pwm);
    Serial.println(rpm);
  }
}`
      },
      quiz: {
        question: 'Your 35:1 JGA25-370 wheel motor has an 11 PPR quadrature Hall disc on the motor shaft. You decode all 4 edges (4x quadrature) on Channels A and B. How many encoder counts equal one exact wheel revolution?',
        options: [
          { text: '44 counts per wheel revolution', ok: false, explain: '44 counts is one revolution of the fast bare motor shaft BEFORE the 35:1 reduction gearbox.' },
          { text: '385 counts per wheel revolution', ok: false, explain: '385 (11 × 35) only counts rising edges on one channel (1x decoding), missing 3/4 of the quadrature resolution.' },
          { text: '1,540 counts per wheel revolution (4 × 11 PPR × 35)', ok: true, explain: 'Correct! Because the Hall disc sits on the fast rear shaft, 4x quadrature multiplies 11 × 4 × 35 = 1,540 ticks per output turn (0.23° precision).' }
        ]
      }
    }
  ];

  /* ==========================================================================
   * 2. EIGHT "HOW TO READ ANY ENGINEERING DATASHEET" DECODER CARDS
   * ========================================================================== */
  const DATASHEET_GUIDE = [
    {
      id: 'abs_max',
      num: '01',
      title: 'Absolute Maximum Ratings vs Recommended Conditions',
      badge: 'Survival Limits',
      summary: 'Absolute Maximum Ratings are stress limits where permanent silicon or winding damage begins—never design a circuit to operate there. Always design inside Recommended Operating Conditions.',
      whatToLookFor: 'Compare the Recommended Operating table (Min / Typ / Max) against the separate Absolute Maximum table. Leave at least 20% voltage and 30% current margin below Abs Max.',
      redFlag: 'Seeing a 3.3V sensor (like ADXL335 or BME280) with V_DD Abs Max = 3.6 V and plugging it into an Arduino UNO 5V rail—instant destruction.',
      exampleRow: {
        param: 'ATmega328P Digital I/O Pin DC Current',
        min: '—',
        typ: '10 mA',
        max: '20 mA',
        absMax: '40 mA (Damage)'
      },
      walkthrough: 'The Arduino UNO datasheet lists 40 mA under Absolute Maximum Ratings, yet guarantees valid output voltage only up to 20 mA. Always size LED resistors for 10–15 mA and use a transistor or driver IC for any motor or relay.'
    },
    {
      id: 'pinout',
      num: '02',
      title: 'Pinout & Package Drawings (Pin-1 Dot, Notch & View)',
      badge: 'Orientation',
      summary: 'A flipped chip swaps VCC and GND in one second. Always check whether the datasheet drawing is a Top View or Bottom View before placing parts on a breadboard.',
      whatToLookFor: 'Locate the Pin-1 circular dot, U-shaped DIP notch, beveled IC edge, or TO-92 flat face. Count DIP and SOIC pins counterclockwise starting from Pin 1 when looking from above.',
      redFlag: 'Confusing a TO-92 Bottom View with a Top View on a TMP36 temperature sensor: reversing +5V and GND turns the plastic body scorching hot in seconds.',
      exampleRow: {
        param: 'TMP36 TO-92 Lead Order (Flat Face Forward)',
        min: 'Pin 1 (+Vs)',
        typ: 'Pin 2 (Vout)',
        max: 'Pin 3 (GND)',
        absMax: 'Reversed = Burnout'
      },
      walkthrough: 'Hold a TO-92 sensor with its flat printed face toward you and legs pointing down: left is Pin 1, middle is Pin 2, right is Pin 3. Always verify the package footnote ("TOP VIEW" vs "BOTTOM VIEW") on page 1.'
    },
    {
      id: 'electrical',
      num: '03',
      title: 'Electrical Characteristics, Sensitivity & Resolution',
      badge: 'Spec Tables',
      summary: 'The Electrical Characteristics table translates real-world physics (temperature, current, force, distance) into exact millivolts or digital counts your Arduino code must compute.',
      whatToLookFor: 'Check the Test Conditions column (supply voltage V_CC and ambient temperature T_A) right beside every number. Sensitivity (e.g. 10 mV/°C or 100 mV/A) and zero-point offset let you write exact conversion formulas.',
      redFlag: 'Using a "Typ" value without noticing a wide Min–Max spread, or assuming a sensor output starts at 0 V when it actually sits at a 0.50 V or 2.50 V mid-rail bias.',
      exampleRow: {
        param: 'ACS712-20A Current Sensitivity (at 5.0V)',
        min: '96 mV/A',
        typ: '100 mV/A',
        max: '104 mV/A',
        absMax: '±20 A Range'
      },
      walkthrough: 'At 0 A, ACS712 outputs 2.50 V (half of V_CC). A +5 A load shifts V_out up by 5 × 100 mV = +0.50 V to 3.00 V; a −5 A reverse current shifts it down to 2.00 V. Reading the offset prevents huge calibration bugs.'
    },
    {
      id: 'curves',
      num: '04',
      title: 'Transfer Functions & Characteristic Curves',
      badge: 'Graphs',
      summary: 'A single table row only captures one test point. Characteristic graphs show nonlinearity, saturation walls, log-log gas curves, and motor torque-speed roll-off across the full operating span.',
      whatToLookFor: 'Inspect both axis scales FIRST (linear vs logarithmic), check where the curve flattens out (saturation), and note the peak-efficiency or peak-power knee on motor plots.',
      redFlag: 'Fitting a straight line to an NTC thermistor or MQ-2 log-log curve, or running a stepper at a pulse rate where the pull-out torque curve dives below your mechanism load.',
      exampleRow: {
        param: 'PMDC Peak Mechanical Power Point (P_max)',
        min: '0.45 τ_stall',
        typ: '0.50 τ_stall',
        max: '0.55 τ_stall',
        absMax: '1.00 τ_stall (0 RPM)'
      },
      walkthrough: 'On a linear DC motor torque-speed graph, torque starts high at 0 RPM and falls linearly to zero at no-load speed. Mechanical power (τ × ω) forms a parabola peaking at exactly half stall torque—while efficiency peaks earlier around 15–25% stall torque.'
    },
    {
      id: 'timing',
      num: '05',
      title: 'Timing Diagrams & Communication Bus Rules',
      badge: 'Protocols',
      summary: 'Digital sensors and stepper drivers obey strict microsecond rules: minimum pulse widths, setup/hold windows, I2C slave addresses, and start/stop frame handshakes.',
      whatToLookFor: 'Find minimum HIGH/LOW pulse widths (t_WH, t_WL), conversion wait times (e.g. 750 ms for 12-bit DS18B20), default 7-bit I2C hex addresses (0x68, 0x76), and maximum clock speed (100 kHz vs 400 kHz).',
      redFlag: 'Polling a DHT22 faster than once every 2 seconds (it returns stale/checksum errors) or sending an A4988 STEP pulse shorter than 1 µs.',
      exampleRow: {
        param: 'RC Servo Control Pulse (t_HIGH, 50 Hz)',
        min: '1000 µs (0°)',
        typ: '1500 µs (90°)',
        max: '2000 µs (180°)',
        absMax: '20 ms Frame'
      },
      walkthrough: 'Timing waveforms read strictly left to right. Vertical dashed arrows show minimum delays between edges (such as DIR changing at least 200 ns before a STEP rising edge on the A4988).'
    },
    {
      id: 'app_circuit',
      num: '06',
      title: 'Typical Application Circuit (Supporting Parts)',
      badge: 'Reference Wiring',
      summary: 'Almost no IC or motor works completely naked. The Typical Application schematic shows the exact external resistors, decoupling capacitors, and flyback diodes the manufacturer tested with.',
      whatToLookFor: 'Scan immediately for 0.1 µF ceramic decoupling capacitors across VCC–GND, 4.7 kΩ pull-up resistors on open-drain buses (I2C, 1-Wire, Hall outputs), bulk 100–470 µF motor caps, and inductive clamp diodes.',
      redFlag: 'Omitting the 4.7 kΩ pull-up on a DS18B20 (bus stays dead), skipping the 100 µF cap on A4988 VMOT (voltage spike kills IC), or omitting flyback diodes across a DC motor.',
      exampleRow: {
        param: 'I2C / 1-Wire Pull-Up Resistor (R_PU)',
        min: '2.2 kΩ',
        typ: '4.7 kΩ',
        max: '10 kΩ',
        absMax: '0 Ω (Dead Short)'
      },
      walkthrough: 'Open-drain buses can only pull a wire LOW to GND; they rely on the external 4.7 kΩ resistor to pull the line cleanly back to HIGH. Too large a resistor rounds off square edges; too small wastes current.'
    },
    {
      id: 'thermal',
      num: '07',
      title: 'Power Dissipation, Stall Current & Thermal Derating',
      badge: 'Heat & Power',
      summary: 'Voltage alone rarely kills drivers—heat does. Power dissipation P = V_drop × I (or I² × R) warms every regulator, resistor, and H-bridge until silicon junction temperature crosses its thermal limit.',
      whatToLookFor: 'Compute worst-case power loss during motor stall, check Junction-to-Ambient thermal resistance θ_JA (°C/W), and look at Thermal Derating curves that lower safe current above 25 °C.',
      redFlag: 'Drawing 1.8 A continuously through an L298N without a heatsink: 2.5 V drop × 1.8 A = 4.5 W of heat pushes the bare IC above 150 °C in under 20 seconds.',
      exampleRow: {
        param: 'L298N Junction Temperature (T_J)',
        min: '−25 °C',
        typ: '70 °C',
        max: '130 °C',
        absMax: '150 °C (Shutdown)'
      },
      walkthrough: 'Multiply dissipated Watts by thermal resistance (°C/W) and add room temperature (25 °C) to estimate chip temperature: T_J = T_A + P × θ_JA. Adding an aluminum heatsink drops θ_JA from ~35 °C/W down to ~5 °C/W.'
    },
    {
      id: 'accuracy',
      num: '08',
      title: 'Tolerance, Accuracy vs Precision & Calibration Offsets',
      badge: 'Error Budget',
      summary: 'Resolution tells you how finely a sensor counts; accuracy tells you how close that number is to true reality. Real parts carry manufacturing tolerances, zero offsets, and temperature drift.',
      whatToLookFor: 'Separate Resolution (e.g. 0.0625 °C per LSB), Repeatability/Precision (noise scatter), and Accuracy (e.g. ±0.5 °C or ±2% full-scale). Check whether resistor tolerances (1% vs 5%) dominate your voltage divider error.',
      redFlag: 'Printing 5 decimal places from a TMP36 on Arduino Serial Monitor (e.g. 24.83712 °C) when the sensor accuracy is ±2 °C and 10-bit ADC step size is 0.49 °C.',
      exampleRow: {
        param: 'TMP36 Room-Temp Accuracy (25 °C)',
        min: '−2.0 °C',
        typ: '±1.0 °C',
        max: '+2.0 °C',
        absMax: '±3.0 °C Full Span'
      },
      walkthrough: 'A constant zero-offset error (like a load cell reading +14 g when empty) is easy to cancel in code with a startup tare(). Random noise shrinks by averaging 16–32 samples; nonlinearity requires a lookup table or Beta equation.'
    }
  ];

  /* ==========================================================================
   * 3. FOUR INTERACTIVE BEGINNER SIGNAL PRIMER MODES
   * ========================================================================== */
  const PRIMER_MODES = [
    {
      id: 'analog',
      label: 'Analog + 10-bit ADC',
      summary: 'Continuous physical quantities (temperature, light, force, current) map smoothly to a voltage between 0 V and 5 V. The Arduino UNO 10-bit Analog-to-Digital Converter slices that span into 1,024 discrete integer steps (0 to 1023), about 4.89 mV per step.',
      equation: 'ADC = round((V_in / 5.0 V) × 1023)    |    V_in = ADC × (5.0 / 1023)',
      keyTakeaway: 'Connect analog sensors to pins A0–A5 and read them with analogRead(). Never feed more than 5.0 V (or 3.3 V on 3.3V boards) into an ADC pin.'
    },
    {
      id: 'digital',
      label: 'Digital HIGH/LOW + Pull-Up',
      summary: 'Digital pins recognize only two logic states: LOW (below 1.5 V) and HIGH (above 3.0 V on a 5V UNO). An unconnected wire floats like an antenna picking up random static noise—so switches and open-collector sensors always need a pull-up or pull-down resistor.',
      equation: 'V_in < 1.5 V → LOW (0)    |    V_in > 3.0 V → HIGH (1)',
      keyTakeaway: 'Enable Arduino internal pull-ups with pinMode(pin, INPUT_PULLUP) for buttons and Hall switches so the pin rests cleanly at 5 V until pulled to GND.'
    },
    {
      id: 'pwm',
      label: 'PWM Duty Cycle (Motor/LED)',
      summary: 'Arduino UNO has no true analog output DAC. Instead, Pulse Width Modulation switches a digital pin rapidly between 0 V and 5 V (490 or 980 Hz); changing the ON-time fraction (Duty Cycle, 0–100%) controls average voltage to dim LEDs or set DC motor speed.',
      equation: 'V_avg = V_CC × (t_ON / T) = 5.0 V × (analogWrite / 255)',
      keyTakeaway: 'Use ~PWM pins (D3, D5, D6, D9, D10, D11) with analogWrite(pin, 0..255). For RC servos and ESCs, use Servo.h for exact 50 Hz (1000–2000 µs) pulses instead.'
    },
    {
      id: 'bus',
      label: 'Digital Bus (I2C / 1-Wire)',
      summary: 'Smart sensors convert readings internally and transmit exact digital bytes over shared wires—eliminating analog noise and ADC quantization error. I2C uses two pull-up wires (SDA data + SCL clock) with unique 7-bit hex addresses so dozens of chips share pins A4/A5.',
      equation: 'I2C Frame: START → [7-bit Addr + R/W] → ACK → [8-bit Data] → STOP',
      keyTakeaway: 'I2C (A4=SDA, A5=SCL) and 1-Wire both require external pull-up resistors (typically 4.7 kΩ to 3.3V or 5V) so open-drain chips can release the line back HIGH.'
    }
  ];

  return {
    ITEMS: ITEMS,
    DATASHEET_GUIDE: DATASHEET_GUIDE,
    PRIMER_MODES: PRIMER_MODES
  };
})();
