/* ============================================================================
 * kapushenoy.com/sensors — Digital & Smart-Bus Sensor Modules (11..20)
 * Exports: window.SensorsDataDigital = { ITEMS }
 * 10 deeply educational digital, I2C, and 1-Wire sensor modules with live
 * finite-math timing analyzers, authentic manufacturer datasheet tables,
 * runnable Arduino UNO sketches, and datasheet-reading quizzes.
 * ============================================================================ */

window.SensorsDataDigital = (function () {
  'use strict';

  function num(val, fallback) {
    var n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function clamp01(v) {
    return clamp(v, 0, 1);
  }

  function roundT(t) {
    return Math.round(clamp01(t) * 10000) / 10000;
  }

  // Convert ordered list of [tStart, tEnd, level] segments into crisp square-wave
  // [[tNorm, 0|1], ...] pairs with explicit vertical edges across [0, 1].
  function buildWave(segments, idleLevel) {
    var idle = idleLevel ? 1 : 0;
    var pts = [[0, idle]];
    var curT = 0;
    var curL = idle;

    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      var s = roundT(seg[0]);
      var e = roundT(seg[1]);
      var lvl = seg[2] ? 1 : 0;
      if (e <= s) continue;
      if (s > curT) {
        if (curL !== idle) {
          pts.push([curT, idle]);
          curL = idle;
        }
        pts.push([s, idle]);
        curT = s;
      } else if (s < curT) {
        s = curT;
        if (e <= s) continue;
      }
      if (lvl !== curL) {
        pts.push([s, lvl]);
        curL = lvl;
      }
      pts.push([e, lvl]);
      curT = e;
    }

    if (curT < 1) {
      if (curL !== idle) {
        pts.push([curT, idle]);
        curL = idle;
      }
      pts.push([1, idle]);
    } else if (pts[pts.length - 1][0] < 1) {
      pts.push([1, curL]);
    }
    return pts;
  }

  // Build an I2C dual-channel frame (SCL clock + SDA data bits) over [0, 1].
  // bits: array of 0 | 1 representing START->addr+R/W+ACK+payload->STOP bits.
  function buildI2CFrame(bits, tStart, tEnd) {
    var count = Math.max(1, bits.length);
    var span = Math.max(0.1, tEnd - tStart);
    var slot = span / (count + 2); // +2 for START and STOP slots

    var sclSegs = [];
    var sdaSegs = [];

    // Idle HIGH before START
    sclSegs.push([0, tStart + slot * 0.65, 1]);
    sdaSegs.push([0, tStart + slot * 0.35, 1]);
    // START: SDA falls while SCL is HIGH, then SCL falls
    sdaSegs.push([tStart + slot * 0.35, tStart + slot, 0]);
    sclSegs.push([tStart + slot * 0.65, tStart + slot, 0]);

    for (var i = 0; i < count; i++) {
      var b0 = tStart + (i + 1) * slot;
      var b1 = b0 + slot;
      var bitVal = bits[i] ? 1 : 0;
      // SDA stable across full bit slot
      sdaSegs.push([b0, b1, bitVal]);
      // SCL rises in middle half of slot to sample SDA
      sclSegs.push([b0, b0 + slot * 0.25, 0]);
      sclSegs.push([b0 + slot * 0.25, b0 + slot * 0.75, 1]);
      sclSegs.push([b0 + slot * 0.75, b1, 0]);
    }

    // STOP: SCL rises first, then SDA rises while SCL is HIGH
    var st0 = tStart + (count + 1) * slot;
    sclSegs.push([st0, st0 + slot * 0.3, 0]);
    sclSegs.push([st0 + slot * 0.3, 1, 1]);
    sdaSegs.push([st0, st0 + slot * 0.65, 0]);
    sdaSegs.push([st0 + slot * 0.65, 1, 1]);

    return {
      scl: buildWave(sclSegs, 1),
      sda: buildWave(sdaSegs, 1)
    };
  }

  function intToBits(val, width) {
    var v = Math.round(val);
    var out = [];
    for (var i = width - 1; i >= 0; i--) {
      out.push((v >> i) & 1);
    }
    return out;
  }

  function toHex(val, digits) {
    var mask = (1 << (digits * 4)) - 1;
    var u = (Math.round(val) & mask) >>> 0;
    var s = u.toString(16).toUpperCase();
    while (s.length < digits) s = '0' + s;
    return '0x' + s;
  }

  // Build periodic square wave across [0, 1] with given cycle count, duty (0..1),
  // and normalized phase offset in cycles (positive shifts wave later/right).
  function buildPeriodicWave(cycles, duty, phaseCycles, activeLevel, bounceFrac) {
    var act = activeLevel ? 1 : 0;
    var idle = act ? 0 : 1;
    if (cycles <= 0.001) {
      return [[0, idle], [1, idle]];
    }
    var segs = [];
    var period = 1 / cycles;
    var d = clamp(duty, 0.04, 0.96);
    var shift = ((phaseCycles % 1) + 1) % 1;
    var startK = -2;
    var endK = Math.ceil(cycles) + 2;

    for (var k = startK; k <= endK; k++) {
      var p0 = (k + shift) * period;
      var p1 = p0 + d * period;
      if (p1 <= 0 || p0 >= 1) continue;
      var a = clamp01(p0);
      var b = clamp01(p1);
      if (bounceFrac && bounceFrac > 0 && b - a > 0.018) {
        var bf = Math.min(bounceFrac, (b - a) * 0.3);
        segs.push([a, a + bf * 0.35, act]);
        segs.push([a + bf * 0.35, a + bf * 0.65, idle]);
        segs.push([a + bf * 0.65, b, act]);
      } else {
        segs.push([a, b, act]);
      }
    }
    return buildWave(segs, idle);
  }

  var ITEMS = [
    /* ========================================================================
     * 11. HC-SR04 Ultrasonic Sonar
     * ====================================================================== */
    {
      id: 'hcsr04',
      num: '11',
      kind: 'sensor',
      signalType: 'digital',
      domain: 'distance',
      name: 'HC-SR04 Ultrasonic Sonar',
      partNo: 'Elecfreaks HC-SR04',
      tagline: 'Measures non-contact distance from 2 to 400 cm by timing a 40 kHz sound echo pulse.',
      badge: 'Digital Pulse',
      simLabId: 'ultrasonic',
      theory: {
        beginner: 'The HC-SR04 works like bat echolocation. Your Arduino sends a tiny 10 microsecond start ping on the TRIG pin, the module shouts eight silent 40 kHz ultrasonic chirps from one metal speaker, and the ECHO pin stays HIGH for the exact round-trip travel time until the reflection hits the second microphone.',
        mechanism: 'An onboard microcontroller drives a charge-pump amplifier (typically a MAX232 or similar bridge) to excite the piezoelectric TX ceramic disc at 40 kHz. A bandpass op-amp and comparator listen on the RX transducer. As soon as the burst ends, ECHO latches HIGH and drops LOW when the reflected envelope crosses the detection threshold, or times out after roughly 38 ms if no obstacle reflects the beam.',
        equation: 'd = (t_echo × c) / 2,   c = 331.3 + 0.606 × T (°C)',
        equationNote: 'At 20 °C, sound travels at c = 343.4 m/s (0.03434 cm/µs), so dividing t_echo in microseconds by 58.24 gives one-way distance in cm. Dividing by 2 accounts for the round trip out to the target and back.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V regulated from UNO 5V rail (15 mA typ)',
        interfacePin: 'D9 (TRIG output), D10 (ECHO input)',
        driverOrExternal: 'Direct 5V TTL digital interface (no external resistors needed)',
        wiringSummary: 'Power VCC from Arduino 5V and GND to GND. Connect TRIG to D9 so pulse output starts each ping, and ECHO to D10 to time the HIGH return pulse with pulseIn().',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: 'Regulated 5V DC supply (4.5 to 5.5 V); brownouts corrupt echo timing.' },
          { pin: '2', name: 'TRIG', dir: 'Input', uno: 'D9', note: 'Send a HIGH pulse >= 10 µs to launch the 8-cycle 40 kHz acoustic burst.' },
          { pin: '3', name: 'ECHO', dir: 'Output', uno: 'D10', note: '5V TTL pulse whose HIGH width equals the round-trip acoustic flight time.' },
          { pin: '4', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common ground reference with Arduino UNO.' }
        ],
        visualKind: 'hcsr04',
        wires: [
          { from: 'UNO 5V', to: 'HC-SR04 VCC', color: '#EF4444', label: '5V' },
          { from: 'UNO GND', to: 'HC-SR04 GND', color: '#1E293B', label: 'GND' },
          { from: 'UNO D9', to: 'HC-SR04 TRIG', color: '#F59E0B', label: 'TRIG (10µs)' },
          { from: 'HC-SR04 ECHO', to: 'UNO D10', color: '#0EA5E9', label: 'ECHO' }
        ]
      },
      controls: [
        { key: 'distCm', label: 'Target Distance', min: 1, max: 450, step: 1, default: 42, unit: 'cm' },
        { key: 'tempC', label: 'Air Temperature', min: -10, max: 50, step: 1, default: 20, unit: '°C' },
        { key: 'pollRateHz', label: 'Trigger Rate', min: 1, max: 40, step: 1, default: 10, unit: 'Hz' }
      ],
      evaluate: function (p) {
        var distCm = clamp(num(p && p.distCm, 42), 1, 450);
        var tempC = clamp(num(p && p.tempC, 20), -10, 50);
        var pollRateHz = clamp(num(p && p.pollRateHz, 10), 1, 40);

        var speedMs = 331.3 + 0.606 * tempC;
        var speedCmPerUs = speedMs / 10000;
        var cycleMs = 1000 / pollRateHz;
        var outOfRange = distCm > 400;
        var blindZone = distCm < 2;

        var echoUs = outOfRange ? 38000 : (2 * distCm) / speedCmPerUs;
        var echoMs = echoUs / 1000;
        var naiveCm = outOfRange ? 652 : (echoUs * 0.0343) / 2;
        var tempErrorCm = naiveCm - distCm;

        var danger = null;
        var warn = null;
        if (outOfRange) {
          danger = 'Out of range (> 400 cm max): ECHO hits the ~38 ms timeout ceiling and returns no valid reflection.';
        } else if (pollRateHz > 25) {
          danger = 'Cycle period ' + cycleMs.toFixed(1) + ' ms violates the 60 ms datasheet minimum: lingering 40 kHz wall echoes collide with the next ping.';
        } else if (blindZone) {
          warn = 'Inside 2 cm dead zone: piezoelectric ringing masks the returning echo before the receiver can settle.';
        } else if (pollRateHz > 16) {
          warn = 'Trigger rate ' + pollRateHz + ' Hz (' + cycleMs.toFixed(1) + ' ms period) is faster than the 60 ms recommended cycle; expect occasional ghost echoes in rooms.';
        } else if (Math.abs(tempErrorCm) > 1.5) {
          warn = 'At ' + tempC.toFixed(0) + ' °C, speed of sound shifts to ' + speedMs.toFixed(1) + ' m/s, causing ' + (tempErrorCm >= 0 ? '+' : '') + tempErrorCm.toFixed(1) + ' cm drift if using fixed 0.0343.';
        }

        // Timing window: 40 ms horizontal window
        var winMs = 40;
        var trigSegs = [[0.03, 0.055, 1]];
        if (cycleMs < winMs * 0.92) {
          var secondT = 0.03 + cycleMs / winMs;
          if (secondT < 0.96) trigSegs.push([secondT, Math.min(0.99, secondT + 0.025), 1]);
        }

        // 8-cycle 40 kHz burst visual right after TRIG
        var txSegs = [];
        for (var k = 0; k < 8; k++) {
          var bs = 0.062 + k * 0.008;
          txSegs.push([bs, bs + 0.004, 1]);
        }

        var echoStart = 0.135;
        var echoDurNorm = clamp(echoMs / winMs, 0.012, 0.84);
        var echoEnd = Math.min(0.985, echoStart + echoDurNorm);
        var echoSegs = [[echoStart, echoEnd, 1]];

        var timingSignals = [
          {
            name: 'TRIG (D9)',
            color: '#F59E0B',
            levelLabel: '10 µs start',
            points: buildWave(trigSegs, 0)
          },
          {
            name: '40 kHz TX',
            color: '#A855F7',
            levelLabel: '8-cycle burst',
            points: buildWave(txSegs, 0)
          },
          {
            name: 'ECHO (D10)',
            color: outOfRange ? '#EF4444' : '#0EA5E9',
            levelLabel: outOfRange ? '38 ms TIMEOUT' : echoUs.toFixed(0) + ' µs HIGH',
            points: buildWave(echoSegs, 0)
          }
        ];

        return {
          primaryReadout: outOfRange ? 'TIMEOUT (> 400 cm)' : distCm.toFixed(1) + ' cm',
          secondaryReadout: 'ECHO = ' + (echoMs >= 1 ? echoMs.toFixed(2) + ' ms' : echoUs.toFixed(0) + ' µs') + ' at c = ' + speedMs.toFixed(1) + ' m/s',
          metrics: [
            { label: 'Echo Pulse Width', val: echoUs.toFixed(0) + ' µs', tone: outOfRange ? 'coral' : 'teal' },
            { label: 'Speed of Sound', val: speedMs.toFixed(1) + ' m/s', tone: Math.abs(tempC - 20) > 15 ? 'amber' : 'emerald' },
            { label: 'Cycle Period', val: cycleMs.toFixed(1) + ' ms', tone: pollRateHz > 25 ? 'coral' : (pollRateHz > 16 ? 'amber' : 'cobalt') },
            { label: 'Fixed-c Error', val: outOfRange ? 'N/A' : (tempErrorCm >= 0 ? '+' : '') + tempErrorCm.toFixed(1) + ' cm', tone: Math.abs(tempErrorCm) > 1.5 ? 'amber' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'HC-SR04 Ultrasonic Echo Timing Analyzer',
            xLabel: 'Elapsed Time (40 ms capture window)',
            timeWindowLabel: '40 ms window',
            timingSignals: timingSignals,
            annotation: outOfRange
              ? 'No return echo detected before 38 ms timeout'
              : 'ECHO width = ' + echoUs.toFixed(0) + ' µs -> d = ' + distCm.toFixed(1) + ' cm (' + cycleMs.toFixed(0) + ' ms cycle)'
          },
          animState: {
            norm: clamp01(distCm / 400),
            active: !outOfRange && !blindZone,
            distCm: distCm,
            distNorm: clamp01(distCm / 400),
            echoUs: echoUs,
            tempC: tempC
          }
        };
      },
      datasheet: {
        manufacturer: 'Elecfreaks / HC-SR04 Standard Module',
        docRef: 'HC-SR04 Ultrasonic Ranging Module Datasheet (Rev 1.0)',
        summary: '5V piezoelectric 40 kHz sonar module providing direct pulse-width distance encoding from 2 cm to 400 cm with 3 mm nominal resolution.',
        specs: [
          { section: 'Power', param: 'Working Supply Voltage (VCC)', min: '4.5 V', typ: '5.0 V', max: '5.5 V', absMax: '6.0 V', decode: 'Run directly off the UNO 5V rail. Powering from 3.3V starves the internal 40 kHz driver and shrinks maximum range sharply.' },
          { section: 'Power', param: 'Working Current (I_CC)', min: '2 mA idle', typ: '15 mA', max: '20 mA', absMax: '—', decode: 'Draws brief current spikes while pulsing the TX transducer; add a 10 µF decoupling capacitor across VCC and GND if wires are long.' },
          { section: 'Acoustic', param: 'Ultrasonic Frequency (f_0)', min: '—', typ: '40 kHz', max: '—', absMax: '—', decode: 'Well above the 20 kHz human hearing ceiling, so the burst is silent to people while reflecting cleanly off solid flat walls.' },
          { section: 'Ranging', param: 'Measuring Distance Range', min: '2 cm', typ: '—', max: '400 cm', absMax: '—', decode: 'Objects closer than 2 cm sit inside the transducer ringing blind zone; soft cloth or steep angles reduce real-world max range below 400 cm.' },
          { section: 'Ranging', param: 'Resolution & Measuring Angle', min: '3 mm', typ: '15° cone', max: '30° total', absMax: '—', decode: 'The sound wave spreads in a 15 degree cone, so wide doorways or narrow poles can produce early reflections from side objects.' },
          { section: 'Timing', param: 'Trigger Input Pulse (t_TRIG)', min: '10 µs', typ: '10 µs', max: '—', absMax: '5.5 V logic', decode: 'Hold TRIG LOW for 2 µs, pulse HIGH for 10 µs, then return LOW. Shorter pulses may be missed by the module microcontroller.' },
          { section: 'Timing', param: 'Echo Output Pulse (t_ECHO)', min: '116 µs', typ: '58.3 µs/cm', max: '23.3 ms', absMax: '38 ms timeout', decode: 'Always pass a timeout such as pulseIn(ECHO, HIGH, 30000) in Arduino code so an open-sky reading never freezes your loop for a full second.' },
          { section: 'Timing', param: 'Measurement Cycle Period (T_cyc)', min: '60 ms', typ: '60 ms', max: '—', absMax: '—', decode: 'Wait at least 60 ms between triggers (under 16 Hz) so acoustic reflections from the previous ping fade out before listening again.' }
        ],
        proTip: 'Always pass a 30,000 µs timeout to pulseIn(ECHO_PIN, HIGH, 30000) so missing echoes return 0 quickly instead of stalling Arduino loop() for 1 full second.',
        commonMistake: 'Polling the sensor inside a tight loop() with no delay(60): stray 40 kHz echoes bouncing around a room trigger the next measurement early and create random false readings.'
      },
      code: {
        title: 'HC-SR04 Temperature-Aware Sonar Sketch',
        snippet: `const int TRIG_PIN = 9;
const int ECHO_PIN = 10;
const float AIR_TEMP_C = 20.0; // Adjust for ambient air

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long echoUs = pulseIn(ECHO_PIN, HIGH, 30000UL);
  if (echoUs == 0) {
    Serial.println("Out of range (> 400 cm)");
  } else {
    float cCmPerUs = (331.3 + 0.606 * AIR_TEMP_C) / 10000.0;
    float distCm = (echoUs * cCmPerUs) / 2.0;
    Serial.print("Distance: ");
    Serial.print(distCm, 1);
    Serial.println(" cm");
  }
  delay(65); // Respect datasheet >= 60 ms cycle period
}`
      },
      quiz: {
        question: 'Why does the HC-SR04 datasheet specify a minimum 60 ms delay between consecutive trigger pulses?',
        options: [
          {
            text: 'Because the piezoelectric transducers overheat and melt if pulsed faster than 16 times per second.',
            ok: false,
            explain: 'The 8-cycle 40 kHz burst lasts only 200 µs and draws ~15 mA average, so thermal heating is not the 60 ms constraint.'
          },
          {
            text: 'To let residual 40 kHz acoustic echoes from the previous ping die out so they do not falsely end the next reading.',
            ok: true,
            explain: 'Correct. Sound continues bouncing off walls past 4 m; waiting at least 60 ms ensures prior echoes decay before a new ECHO window opens.'
          },
          {
            text: 'Because Arduino pulseIn() takes a fixed 60 ms to execute regardless of distance.',
            ok: false,
            explain: 'pulseIn() finishes as soon as ECHO returns LOW (only ~1.2 ms at 20 cm); the 60 ms rule comes from room acoustics.'
          }
        ]
      }
    },

    /* ========================================================================
     * 12. VL53L0X Laser Time-of-Flight (ToF)
     * ====================================================================== */
    {
      id: 'vl53l0x',
      num: '12',
      kind: 'sensor',
      signalType: 'i2c',
      domain: 'distance',
      name: 'VL53L0X Laser Time-of-Flight',
      partNo: 'STMicroelectronics VL53L0X',
      tagline: 'Measures narrow-beam millimeter distance (30 to 2000 mm) over I2C using a 940 nm VCSEL laser.',
      badge: 'I2C 0x29 ToF',
      simLabId: 'ultrasonic',
      theory: {
        beginner: 'Unlike an ultrasonic sensor that spreads sound in a wide cone, the VL53L0X fires an invisible eye-safe infrared laser beam and times how long photons take to bounce back. It computes exact millimeters inside the chip and hands the clean number to your Arduino over two I2C wires.',
        mechanism: 'A 940 nm Vertical-Cavity Surface-Emitting Laser (VCSEL) emits picosecond optical pulses while an integrated array of Single-Photon Avalanche Diodes (SPADs) builds a statistical arrival histogram. Because light travels at 300,000 km/s, every millimeter of distance adds just 6.67 picoseconds of round-trip time, resolved by on-die time-to-digital converters and reported through I2C address 0x29.',
        equation: 'd = (c × t_ToF) / 2,   t_ToF ≈ 6.67 ps/mm × d(mm)',
        equationNote: 'Because the sensor times light directly rather than brightness, target color matters far less than on simple IR proximity sensors. Intense 940 nm sunlight raises SPAD background noise and shortens maximum range.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: 'Breakout VIN 3.3–5V (bare silicon core AVDD = 2.6–3.5V STRICT)',
        interfacePin: 'A4 (SDA), A5 (SCL) — I2C 7-bit address 0x29',
        driverOrExternal: 'Onboard 2.8V LDO regulator + I2C MOSFET level shifter on GY-VL53L0X breakout',
        wiringSummary: 'Connect breakout VIN to 3.3V (or 5V ONLY if your breakout has a 2.8V regulator), GND to GND, SCL to A5, and SDA to A4. Optionally wire XSHUT to D3 to reset or assign custom I2C addresses.',
        pins: [
          { pin: '1', name: 'VIN / AVDD', dir: 'Power', uno: '3.3V', note: 'Bare VL53L0X core max is 3.5 V (3.6 V Abs Max); breakout VIN accepts 3.3–5 V via 2.8 V LDO.' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Shared digital and optical ground return.' },
          { pin: '3', name: 'SCL', dir: 'Input', uno: 'A5', note: 'I2C clock line up to 400 kHz Fast Mode (level shifted on breakout).' },
          { pin: '4', name: 'SDA', dir: 'Bidirectional', uno: 'A4', note: 'I2C open-drain data line; default 7-bit device address is 0x29.' },
          { pin: '5', name: 'XSHUT', dir: 'Input', uno: 'D3', note: 'Active-LOW hardware shutdown; hold LOW to keep chip asleep while reassigning multi-sensor addresses.' }
        ],
        visualKind: 'vl53l0x',
        wires: [
          { from: 'UNO 3.3V', to: 'VL53L0X VIN', color: '#F97316', label: '3.3V' },
          { from: 'UNO GND', to: 'VL53L0X GND', color: '#1E293B', label: 'GND' },
          { from: 'UNO A5', to: 'VL53L0X SCL', color: '#A855F7', label: 'SCL (0x29)' },
          { from: 'UNO A4', to: 'VL53L0X SDA', color: '#0EA5E9', label: 'SDA' }
        ]
      },
      controls: [
        { key: 'distMm', label: 'Target Distance', min: 15, max: 2300, step: 10, default: 420, unit: 'mm' },
        { key: 'vdd', label: 'Core AVDD Voltage', min: 2.4, max: 4.0, step: 0.1, default: 2.8, unit: 'V' },
        { key: 'ambientKlux', label: 'Ambient Sunlight', min: 0, max: 100, step: 5, default: 5, unit: 'klux' }
      ],
      evaluate: function (p) {
        var distMm = clamp(num(p && p.distMm, 420), 15, 2300);
        var vdd = clamp(num(p && p.vdd, 2.8), 2.4, 4.0);
        var ambientKlux = clamp(num(p && p.ambientKlux, 5), 0, 100);

        // Effective max range shrinks under direct outdoor sunlight (940 nm background)
        var effectiveMaxMm = Math.round(2000 - ambientKlux * 13);
        var tofNs = (2 * distMm * 1e-3) / 2.99792458e8 * 1e9;
        var overAbsMax = vdd >= 3.6;
        var overOpMax = vdd > 3.5;
        var underVolt = vdd < 2.6;
        var outOfRange = distMm > effectiveMaxMm || distMm > 2000;
        var tooClose = distMm < 30;
        var reportedMm = outOfRange ? 8190 : Math.round(distMm);

        var danger = null;
        var warn = null;
        if (overAbsMax) {
          danger = 'Core AVDD = ' + vdd.toFixed(1) + ' V exceeds 3.6 V Absolute Maximum: bare VL53L0X silicon suffers permanent oxide breakdown. Always use a 2.8 V LDO and I2C level shifter.';
        } else if (underVolt) {
          danger = 'Core AVDD = ' + vdd.toFixed(1) + ' V is below 2.6 V minimum: internal VCSEL driver enters brownout reset.';
        } else if (outOfRange) {
          danger = 'Target at ' + distMm + ' mm exceeds ' + effectiveMaxMm + ' mm effective range (at ' + ambientKlux + ' klux ambient): register returns 8190 mm out-of-range flag.';
        } else if (overOpMax) {
          warn = 'Core AVDD = ' + vdd.toFixed(1) + ' V exceeds 3.5 V recommended operating ceiling; regulate to 2.8 V typical.';
        } else if (tooClose) {
          warn = 'Target closer than 30 mm minimum: cover-glass optical crosstalk degrades linear accuracy.';
        } else if (ambientKlux >= 50) {
          warn = 'Strong ambient sunlight (' + ambientKlux + ' klux) floods SPAD pixels, cutting reliable range to ~' + effectiveMaxMm + ' mm.';
        }

        // Encode real I2C transaction: 7-bit 0x29 (0101001) + Read(1) + ACK(0) + 12-bit distance MSB..LSB + NACK(1)
        var addrBits = intToBits(0x29, 7);
        var dataBits = intToBits(Math.min(4095, reportedMm), 12);
        var frameBits = addrBits.concat([1, 0], dataBits, [1]);
        var i2c = buildI2CFrame(frameBits, 0.04, 0.96);

        var timingSignals = [
          {
            name: 'SCL (A5)',
            color: '#A855F7',
            levelLabel: '400 kHz I2C',
            points: i2c.scl
          },
          {
            name: 'SDA (A4)',
            color: danger ? '#EF4444' : '#0EA5E9',
            levelLabel: '0x29 -> ' + toHex(reportedMm, 4),
            points: i2c.sda
          }
        ];

        return {
          primaryReadout: outOfRange ? '8190 mm (OUT OF RANGE)' : Math.round(distMm) + ' mm',
          secondaryReadout: 'Light ToF = ' + tofNs.toFixed(2) + ' ns · I2C 0x29 word ' + toHex(reportedMm, 4),
          metrics: [
            { label: 'Photon Flight Time', val: tofNs.toFixed(2) + ' ns', tone: 'teal' },
            { label: 'Effective Max Range', val: effectiveMaxMm + ' mm', tone: ambientKlux >= 50 ? 'amber' : 'emerald' },
            { label: 'Core AVDD Rail', val: vdd.toFixed(1) + ' V', tone: overAbsMax || underVolt ? 'coral' : (overOpMax ? 'amber' : 'cobalt') },
            { label: 'I2C Reg 0x1E..1F', val: toHex(reportedMm, 4), tone: outOfRange ? 'coral' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'VL53L0X I2C Bus Transaction (Addr 0x29 -> Distance Word)',
            xLabel: 'I2C Bit Clocks (START · 0x29+R · ACK · 12-bit Range · STOP)',
            timeWindowLabel: '~60 µs @ 400 kHz',
            timingSignals: timingSignals,
            annotation: '0x29 Read = ' + reportedMm + ' mm (' + toHex(reportedMm, 4) + ') · t_ToF = ' + tofNs.toFixed(2) + ' ns'
          },
          animState: {
            norm: clamp01(distMm / 2000),
            active: !overAbsMax && !underVolt && !outOfRange,
            distMm: distMm,
            distNorm: clamp01(distMm / 2000),
            tofNs: tofNs,
            ambientKlux: ambientKlux
          }
        };
      },
      datasheet: {
        manufacturer: 'STMicroelectronics',
        docRef: 'VL53L0X DS11555 Rev 2 — FlightSense ToF Ranging Sensor',
        summary: 'Miniature 4.4 × 2.4 mm optical module combining a Class 1 940 nm VCSEL laser and SPAD detector for direct millimeter ranging over I2C.',
        specs: [
          { section: 'Power', param: 'Core Supply Voltage (AVDD)', min: '2.6 V', typ: '2.8 V', max: '3.5 V', absMax: '3.6 V', decode: 'The bare ST chip runs at 2.8 V and dies permanently above 3.6 V. Only connect 5V if your breakout PCB explicitly includes a 2.8 V regulator and I2C level shifters.' },
          { section: 'Power', param: 'Active Ranging Current', min: '5 µA stby', typ: '19 mA', max: '40 mA peak', absMax: '—', decode: 'Average current is modest (~19 mA), but VCSEL laser pulses draw sharp 40 mA peaks requiring a close 100 nF + 4.7 µF decoupling pair.' },
          { section: 'Optical', param: 'VCSEL Laser Wavelength', min: '930 nm', typ: '940 nm', max: '950 nm', absMax: 'Class 1 Eye-Safe', decode: '940 nm infrared is invisible to the human eye (unlike 850 nm red glow) and sits inside a natural atmospheric water absorption dip.' },
          { section: 'Ranging', param: 'White Target Distance Range', min: '30 mm', typ: '1200 mm', max: '2000 mm', absMax: '—', decode: '2000 mm requires Long-Range mode indoors against a high-reflectance target; outdoor sunlight or dark surfaces cut effective distance substantially.' },
          { section: 'Ranging', param: 'Indoor Ranging Accuracy', min: '±3%', typ: '±5%', max: '±12%', absMax: '—', decode: 'High-accuracy mode extends timing budget to 200 ms for ±3% precision; default 33 ms mode trades slight noise for 30 Hz update rate.' },
          { section: 'Optics', param: 'Emitter / Receiver Field of View', min: '—', typ: '25° cone', max: '—', absMax: '—', decode: 'Much tighter than sonar, yet still a 25 degree cone — keep mounting bezels and clear protective windows recessed so internal reflections do not cause crosstalk.' },
          { section: 'Bus', param: 'I2C Address & Clock Speed', min: '—', typ: '0x29 (7-bit)', max: '400 kHz', absMax: '3.6 V I/O max', decode: 'Every VL53L0X boots with fixed address 0x29. Software can change the address temporarily in RAM until the next power cycle.' },
          { section: 'Timing', param: 'Measurement Timing Budget', min: '20 ms', typ: '33 ms', max: '200 ms', absMax: '—', decode: 'Longer budgets collect more returning photons, cutting statistical jitter and extending useful range at the cost of lower frame rate.' }
        ],
        proTip: 'Peel off the yellow translucent Kapton protective tape sitting over the tiny dual optical windows before testing — leaving it on locks readings near 40–60 mm.',
        commonMistake: 'Wiring multiple VL53L0X modules onto SDA/SCL without wiring each sensor XSHUT pin to a separate GPIO: all chips answer 0x29 simultaneously and corrupt the I2C bus.'
      },
      code: {
        title: 'VL53L0X I2C Laser Ranging Sketch (Pololu Library)',
        snippet: `#include <Wire.h>
#include <VL53L0X.h>

VL53L0X tof;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  Wire.setClock(400000); // 400 kHz Fast-Mode I2C

  tof.setTimeout(500);
  if (!tof.init()) {
    Serial.println("VL53L0X not found at 0x29!");
    while (1) {}
  }
  tof.setMeasurementTimingBudget(33000); // 33 ms default budget
}

void loop() {
  uint16_t mm = tof.readRangeSingleMillimeters();
  if (tof.timeoutOccurred() || mm >= 8190) {
    Serial.println("Out of range");
  } else {
    Serial.print("Laser ToF: ");
    Serial.print(mm);
    Serial.println(" mm");
  }
  delay(50);
}`
      },
      quiz: {
        question: 'You want to connect three VL53L0X sensors on the same Arduino UNO I2C bus, but every unit boots with default address 0x29. Which datasheet pin lets you assign unique addresses at startup?',
        options: [
          {
            text: 'SDA: wire a different pull-up resistor value to each sensor so the I2C master tells them apart.',
            ok: false,
            explain: 'Pull-up resistors set bus rise time only; they cannot change a device 7-bit I2C address.'
          },
          {
            text: 'AVDD: feed 2.6 V, 3.0 V, and 3.5 V to the three modules to shift their hardware address bits.',
            ok: false,
            explain: 'Supply voltage does not select I2C addresses on the VL53L0X.'
          },
          {
            text: 'XSHUT: hold all sensors LOW, then release them one at a time and write a unique I2C address to each chip.',
            ok: true,
            explain: 'Correct. Holding XSHUT LOW disables a sensor I2C interface so you can wake and re-address each module sequentially.'
          }
        ]
      }
    },

    /* ========================================================================
     * 13. DHT22 (AM2302) Climate Sensor
     * ====================================================================== */
    {
      id: 'dht22',
      num: '13',
      kind: 'sensor',
      signalType: 'onewire',
      domain: 'thermal',
      name: 'DHT22 (AM2302) Climate Sensor',
      partNo: 'Aosong AM2302 / DHT22',
      tagline: 'Transmits factory-calibrated temperature and humidity as a 40-bit single-wire pulse frame.',
      badge: '1-Wire 40-bit',
      simLabId: 'iotSafety',
      theory: {
        beginner: 'Inside the white vented plastic grid live two tiny analog sensors (one for air moisture, one for temperature) paired with a miniature chip that converts both readings into a 40-bit binary message. Your Arduino taps one wire to ask for a reading, and the DHT22 replies with short and long HIGH pulses representing 0s and 1s.',
        mechanism: 'A hygroscopic polymer capacitor absorbs water vapor in proportion to relative humidity, shifting its capacitance, while a precision NTC thermistor tracks air temperature. An embedded 8-bit MCU reads both using stored factory calibration coefficients and shifts out 5 bytes (16-bit RH×10, 16-bit sign-magnitude Temp×10, and 8-bit sum checksum) over an open-drain single-wire line requiring a 10 kΩ pull-up resistor.',
        equation: 'Bit 0 = 26–28 µs HIGH,   Bit 1 = 70 µs HIGH,   Checksum = (B0 + B1 + B2 + B3) mod 256',
        equationNote: 'Every bit begins with a 50 µs LOW separator. Note that DHT22 uses a proprietary single-wire protocol (not Maxim 1-Wire) and cannot share one data pin with other sensors.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '3.3–5.5 V DC from UNO 5V rail (1.5 mA max during read)',
        interfacePin: 'D2 (DATA single-wire bidirectional line)',
        driverOrExternal: 'Mandatory 10 kΩ (or 4.7 kΩ) pull-up resistor between DATA and VCC',
        wiringSummary: 'Connect pin 1 (VCC) to 5V, pin 4 (GND) to GND, and pin 2 (DATA) to Arduino D2 with a 10 kΩ pull-up resistor from D2 to 5V. Leave pin 3 (NC) unconnected.',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: '3.3 V to 5.5 V DC; 5 V gives stronger noise margin on cables longer than 1 m.' },
          { pin: '2', name: 'DATA', dir: 'Bidirectional', uno: 'D2', note: 'Open-drain single-wire bus; requires 4.7–10 kΩ external pull-up to VCC.' },
          { pin: '3', name: 'NC', dir: 'Unused', uno: '—', note: 'No internal connection; leave floating.' },
          { pin: '4', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Shared ground reference.' }
        ],
        visualKind: 'dht22',
        wires: [
          { from: 'UNO 5V', to: 'DHT22 VCC', color: '#EF4444', label: '5V' },
          { from: 'UNO GND', to: 'DHT22 GND', color: '#1E293B', label: 'GND' },
          { from: 'UNO D2', to: 'DHT22 DATA', color: '#10B981', label: 'DATA + 10kΩ PU' }
        ]
      },
      controls: [
        { key: 'tempC', label: 'Air Temperature', min: -45, max: 85, step: 0.5, default: 24.5, unit: '°C' },
        { key: 'rh', label: 'Relative Humidity', min: 0, max: 100, step: 1, default: 55, unit: '%RH' },
        { key: 'pollSec', label: 'Polling Interval', min: 0.5, max: 5.0, step: 0.5, default: 2.5, unit: 's' }
      ],
      evaluate: function (p) {
        var tempC = clamp(num(p && p.tempC, 24.5), -45, 85);
        var rh = clamp(num(p && p.rh, 55), 0, 100);
        var pollSec = clamp(num(p && p.pollSec, 2.5), 0.5, 5.0);

        var tempOut = tempC < -40 || tempC > 80;
        var pollViolation = pollSec < 2.0;

        // Exact DHT22 40-bit encoding
        var rhRaw = Math.round(clamp(rh, 0, 100) * 10);
        var b0 = (rhRaw >> 8) & 0xFF;
        var b1 = rhRaw & 0xFF;
        var tempMag = Math.round(Math.abs(clamp(tempC, -40, 80)) * 10);
        var tempWord = (tempC < 0 ? 0x8000 : 0) | (tempMag & 0x7FFF);
        var b2 = (tempWord >> 8) & 0xFF;
        var b3 = tempWord & 0xFF;
        var b4 = (b0 + b1 + b2 + b3) & 0xFF;

        // Dew point (Magnus formula, guarded for rh > 0)
        var rhSafe = Math.max(1, rh);
        var alpha = Math.log(rhSafe / 100) + (17.62 * tempC) / (243.12 + tempC);
        var dewC = (243.12 * alpha) / (17.62 - alpha);

        var danger = null;
        var warn = null;
        if (tempOut) {
          danger = 'Temperature ' + tempC.toFixed(1) + ' °C is outside the -40 to +80 °C operating range: polymer humidity membrane drifts permanently.';
        } else if (pollViolation) {
          danger = 'Polling every ' + pollSec.toFixed(1) + ' s breaks the 0.5 Hz (>= 2.0 s) datasheet limit: sensor returns stale frames, fails ACK, and self-heats.';
        } else if (rh >= 95) {
          warn = 'Humidity >= 95% RH risks liquid condensation on the polymer sensor element, temporarily pinning readings at 99.9%.';
        }

        // Build realistic pulse-width encoded DATA waveform showing Start + ACK + first 12 payload bits (RH MSB + Temp sign/high bits)
        var sampleBits = intToBits(b0, 4).concat(intToBits(b1, 4), intToBits(b2, 4));
        var dataSegs = [];
        // Idle HIGH, Host pulls LOW (start), release HIGH, Sensor ACK 80µs LOW + 80µs HIGH
        dataSegs.push([0.00, 0.04, 1]);
        dataSegs.push([0.04, 0.14, 0]); // Host start LOW
        dataSegs.push([0.14, 0.17, 1]); // Host release
        dataSegs.push([0.17, 0.23, 0]); // Sensor ACK LOW (80 µs)
        dataSegs.push([0.23, 0.29, 1]); // Sensor ACK HIGH (80 µs)

        var cursor = 0.29;
        var bitSlot = (0.96 - cursor) / sampleBits.length;
        for (var i = 0; i < sampleBits.length; i++) {
          var lowEnd = cursor + bitSlot * 0.38; // 50 µs LOW start of every bit
          var hiDur = sampleBits[i] ? bitSlot * 0.56 : bitSlot * 0.22; // 70 µs (1) vs 27 µs (0)
          dataSegs.push([cursor, lowEnd, 0]);
          dataSegs.push([lowEnd, Math.min(0.98, lowEnd + hiDur), 1]);
          if (lowEnd + hiDur < cursor + bitSlot) {
            dataSegs.push([lowEnd + hiDur, cursor + bitSlot, 0]);
          }
          cursor += bitSlot;
        }
        dataSegs.push([cursor, 1.0, 1]); // Return idle HIGH via 10 kΩ pull-up

        // Channel 2/3: 2.0 s cooldown gate vs user poll interval (normalized over 4 s window)
        var pollPos = clamp(pollSec / 4.0, 0.08, 0.95);
        var pollTrigSegs = [[0.04, 0.08, 1], [pollPos, Math.min(0.98, pollPos + 0.04), 1]];

        var timingSignals = [
          {
            name: 'DATA (D2)',
            color: danger ? '#EF4444' : '#10B981',
            levelLabel: '27µs=0 / 70µs=1',
            points: buildWave(dataSegs, 1)
          },
          {
            name: '2s COOLDOWN',
            color: '#F59E0B',
            levelLabel: 'Min 2.0 s wait',
            points: buildWave([[0.04, 0.54, 1]], 0)
          },
          {
            name: 'HOST POLL',
            color: pollViolation ? '#EF4444' : '#0EA5E9',
            levelLabel: pollSec.toFixed(1) + ' s interval',
            points: buildWave(pollTrigSegs, 0)
          }
        ];

        return {
          primaryReadout: tempC.toFixed(1) + ' °C · ' + rh.toFixed(0) + '% RH',
          secondaryReadout: '40-bit Frame: ' + toHex(b0, 2) + ' ' + toHex(b1, 2) + ' ' + toHex(b2, 2) + ' ' + toHex(b3, 2) + ' · CS ' + toHex(b4, 2),
          metrics: [
            { label: 'Dew Point', val: dewC.toFixed(1) + ' °C', tone: 'teal' },
            { label: 'Poll Rate', val: (1 / pollSec).toFixed(2) + ' Hz', tone: pollViolation ? 'coral' : 'emerald' },
            { label: '8-Bit Checksum', val: toHex(b4, 2), tone: 'cobalt' },
            { label: 'Sign-Mag Temp', val: toHex(tempWord, 4), tone: tempOut ? 'coral' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'DHT22 40-Bit Pulse-Width Protocol & 0.5 Hz Cooldown Gate',
            xLabel: 'Single-Wire Frame (Start · ACK · Pulse-Width Encoded Bits)',
            timeWindowLabel: '~5 ms frame / 4 s poll gate',
            timingSignals: timingSignals,
            annotation: 'RH=' + toHex(rhRaw, 4) + ', T=' + toHex(tempWord, 4) + ', Checksum=' + toHex(b4, 2) + (pollViolation ? ' (COLLIDES WITH 2s COOLDOWN)' : '')
          },
          animState: {
            norm: clamp01((tempC + 40) / 120),
            active: !danger,
            tempC: tempC,
            rh: rh,
            rhNorm: clamp01(rh / 100),
            pollSec: pollSec
          }
        };
      },
      datasheet: {
        manufacturer: 'Aosong Electronics (Guangzhou)',
        docRef: 'AM2302 / DHT22 Digital Temperature & Humidity Sensor Datasheet',
        summary: 'Factory-calibrated capacitive humidity and NTC temperature module outputting a 40-bit checksummed frame over one pull-up data line.',
        specs: [
          { section: 'Power', param: 'Supply Voltage (VDD)', min: '3.3 V', typ: '5.0 V', max: '5.5 V', absMax: '6.0 V', decode: 'Runs cleanly on either 3.3 V or 5 V logic. Choose 5 V on UNO for better immunity along jumper wires longer than 50 cm.' },
          { section: 'Power', param: 'Measuring / Standby Current', min: '40 µA stby', typ: '1.0 mA', max: '1.5 mA', absMax: '—', decode: 'Sleeps at microamp levels between reads, making it friendly for battery nodes when polled slowly.' },
          { section: 'Sensing', param: 'Temperature Range & Step', min: '-40 °C', typ: '0.1 °C step', max: '+80 °C', absMax: '—', decode: 'Far wider than the blue DHT11 (0 to 50 °C) with 10x finer 0.1 °C digital resolution.' },
          { section: 'Sensing', param: 'Temperature Accuracy', min: '—', typ: '±0.5 °C', max: '±1.0 °C', absMax: '—', decode: 'Resolution (0.1 °C) is finer than absolute accuracy (±0.5 °C), so display tenths for trends while knowing true offset is half a degree.' },
          { section: 'Sensing', param: 'Humidity Range & Accuracy', min: '0% RH', typ: '±2% RH', max: '100% RH', absMax: '±5% RH extreme', decode: 'Covers full 0 to 100% RH, though prolonged exposure above 95% RH or chemical vapors slowly shifts polymer calibration.' },
          { section: 'Timing', param: 'Minimum Sampling Period', min: '2.0 s', typ: '2.0 s', max: '—', absMax: '0.5 Hz max', decode: 'Never poll faster than once every 2 seconds; reading faster returns cached data, fails checksums, or warms the sensor.' },
          { section: 'Protocol', param: 'Bit 0 / Bit 1 High Pulse', min: '22 µs (0)', typ: '27 µs / 70 µs', max: '75 µs (1)', absMax: '—', decode: 'Arduino libraries briefly disable interrupts during the ~4 ms frame so microsecond timing thresholds are not skewed.' },
          { section: 'Circuit', param: 'External Pull-Up Resistor (R_pu)', min: '4.7 kΩ', typ: '10 kΩ', max: '10 kΩ', absMax: '—', decode: 'Bare 4-pin DHT22 sensors have NO internal pull-up; without a 4.7–10 kΩ resistor from DATA to VCC, the open-drain line floats and reads NaN.' }
        ],
        proTip: 'Negative temperatures on the DHT22 use sign-magnitude encoding (bit 15 = 1), NOT two-s complement — writing a raw parser without masking 0x7FFF displays huge wrong numbers below 0 °C.',
        commonMistake: 'Forgetting the 10 kΩ pull-up resistor on a bare 4-pin DHT22 or calling dht.readTemperature() inside a fast loop without waiting 2000 ms, which produces repeated NaN failures.'
      },
      code: {
        title: 'DHT22 Non-Blocking 2-Second Climate Reader',
        snippet: `#include <DHT.h>

const int DHT_PIN = 2;
DHT dht(DHT_PIN, DHT22);
unsigned long lastReadMs = 0;

void setup() {
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  if (millis() - lastReadMs >= 2500UL) { // Datasheet >= 2.0 s minimum
    lastReadMs = millis();
    float rh = dht.readHumidity();
    float tempC = dht.readTemperature();

    if (isnan(rh) || isnan(tempC)) {
      Serial.println("DHT22 checksum error — check 10k pull-up!");
      return;
    }
    Serial.print("Temp: "); Serial.print(tempC, 1);
    Serial.print(" C | RH: "); Serial.print(rh, 1);
    Serial.println(" %");
  }
}`
      },
      quiz: {
        question: 'In a DHT22 40-bit frame, Bytes 0–3 read 0x02, 0x26, 0x00, 0xF5. What must Byte 4 (checksum) equal, and what temperature does 0x00F5 (245 decimal) represent?',
        options: [
          {
            text: 'Checksum = 0x1D ((0x02+0x26+0x00+0xF5) & 0xFF), and temperature = +24.5 °C.',
            ok: true,
            explain: 'Correct. 2 + 38 + 0 + 245 = 285 = 0x11D, whose lower 8 bits are 0x1D; 245 tenths of a degree with bit 15 clear equals +24.5 °C.'
          },
          {
            text: 'Checksum = 0xFF, and temperature = +245.0 °C.',
            ok: false,
            explain: 'The DHT22 scales temperature by 10x (0.1 °C per LSB), and the checksum is the 8-bit modular sum of Bytes 0 through 3.'
          },
          {
            text: 'Checksum = 0x1D, and temperature = -24.5 °C.',
            ok: false,
            explain: 'Bit 15 of 0x00F5 is 0, meaning positive temperature; -24.5 °C would be encoded as 0x80F5.'
          }
        ]
      }
    },

    /* ========================================================================
     * 14. BME280 Pressure, Temp & Humidity
     * ====================================================================== */
    {
      id: 'bme280',
      num: '14',
      kind: 'sensor',
      signalType: 'i2c',
      domain: 'thermal',
      name: 'BME280 Barometric Pressure & Climate',
      partNo: 'Bosch Sensortec BME280',
      tagline: 'Measures 300 to 1100 hPa barometric pressure, temperature, and humidity over 3.3V I2C or SPI.',
      badge: 'I2C 0x76 Baro',
      simLabId: null,
      theory: {
        beginner: 'Inside a metal lid smaller than a sesame seed, the BME280 senses the weight of the air column above you plus temperature and humidity. Because air pressure drops predictably as you climb upward, a 0.12 hPa change is sharp enough to detect walking up a single flight of stairs.',
        mechanism: 'A vacuum-sealed silicon diaphragm flexes under ambient air pressure, unbalancing microscopic piezoresistive strain gauges in a Wheatstone bridge. A 20-bit sigma-delta ADC digitizes pressure and temperature while an internal calibration ROM (registers 0x88..0xA1 and 0xE1..0xF0) stores Bosch factory trim constants used in the compensation formula over I2C (0x76/0x77) or SPI.',
        equation: 'h = 44330 × [ 1 − (P / P_0)^(1 / 5.255) ]',
        equationNote: 'P is measured local pressure in hPa and P_0 is sea-level reference pressure (standard 1013.25 hPa). Weather fronts shift P_0 by 10 to 30 hPa, moving raw calculated altitude by ~8.4 m per hPa unless recalibrated.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: 'STRICT 3.3V from UNO 3.3V rail (NEVER 5V on bare 4-pin breakout)',
        interfacePin: 'A4 (SDA), A5 (SCL) — I2C 0x76 (SDO=GND) or 0x77 (SDO=3.3V)',
        driverOrExternal: 'Bidirectional 3.3V/5V I2C logic level shifter (or onboard LDO + FET shifters)',
        wiringSummary: 'Wire VCC strictly to UNO 3.3V, GND to GND, CSB to 3.3V (locks I2C mode), and SDO to GND for address 0x76. Route SDA (A4) and SCL (A5) through a 3.3V level shifter so UNO 5V pull-ups never overstress VDDIO.',
        pins: [
          { pin: '1', name: 'VCC / VDD', dir: 'Power', uno: '3.3V', note: 'STRICT 1.71 to 3.6 V operating range (4.25 V Abs Max). Connecting 5V destroys bare breakouts.' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common ground plane.' },
          { pin: '3', name: 'SCL / SCK', dir: 'Input', uno: 'A5 (3.3V)', note: 'I2C clock up to 3.4 MHz (or SPI clock when CSB is LOW).' },
          { pin: '4', name: 'SDA / SDI', dir: 'Bidirectional', uno: 'A4 (3.3V)', note: 'I2C open-drain data (or SPI MOSI).' },
          { pin: '5', name: 'CSB', dir: 'Input', uno: '3.3V', note: 'Hold HIGH (3.3V) to select I2C mode; pull LOW per transfer for 4-wire SPI.' },
          { pin: '6', name: 'SDO', dir: 'Input', uno: 'GND', note: 'Sets I2C address LSB: GND = 0x76, 3.3V = 0x77.' }
        ],
        visualKind: 'bme280',
        wires: [
          { from: 'UNO 3.3V', to: 'BME280 VCC', color: '#F97316', label: '3.3V ONLY' },
          { from: 'UNO GND', to: 'BME280 GND', color: '#1E293B', label: 'GND' },
          { from: 'UNO A5', to: 'BME280 SCL', color: '#A855F7', label: 'SCL (3.3V)' },
          { from: 'UNO A4', to: 'BME280 SDA', color: '#0EA5E9', label: 'SDA (0x76)' }
        ]
      },
      controls: [
        { key: 'altitudeM', label: 'True Altitude', min: -100, max: 5500, step: 25, default: 320, unit: 'm' },
        { key: 'seaLevelHpa', label: 'Sea-Level QNH (P₀)', min: 970, max: 1045, step: 1, default: 1013, unit: 'hPa' },
        { key: 'vdd', label: 'Supply Voltage (VDD)', min: 1.7, max: 5.0, step: 0.1, default: 3.3, unit: 'V' }
      ],
      evaluate: function (p) {
        var altitudeM = clamp(num(p && p.altitudeM, 320), -100, 5500);
        var seaLevelHpa = clamp(num(p && p.seaLevelHpa, 1013), 970, 1045);
        var vdd = clamp(num(p && p.vdd, 3.3), 1.7, 5.0);

        var ratio = clamp(1 - altitudeM / 44330, 0.05, 1.15);
        var pressureHpa = seaLevelHpa * Math.pow(ratio, 5.255);
        var pressurePa = Math.round(pressureHpa * 100);
        // Apparent altitude if firmware forgets local QNH and assumes 1013.25 hPa
        var stdAltM = 44330 * (1 - Math.pow(clamp(pressureHpa / 1013.25, 0.05, 1.5), 1 / 5.255));
        var altBiasM = stdAltM - altitudeM;
        var outOfPressureRange = pressureHpa < 300 || pressureHpa > 1100;

        var overAbs = vdd >= 4.25;
        var overOp = vdd > 3.6;
        var underOp = vdd < 1.71;

        var danger = null;
        var warn = null;
        if (overAbs) {
          danger = 'CRITICAL 3.3V CORE VIOLATION: VDD = ' + vdd.toFixed(1) + ' V exceeds 4.25 V Absolute Maximum. Direct 5V from UNO permanently destroys the BME280 silicon.';
        } else if (underOp) {
          danger = 'VDD = ' + vdd.toFixed(1) + ' V is below 1.71 V minimum operating floor; internal ADC and I2C core shut down.';
        } else if (overOp) {
          warn = 'VDD = ' + vdd.toFixed(1) + ' V exceeds 3.6 V recommended operating limit; regulate down to 3.3 V immediately.';
        } else if (outOfPressureRange) {
          warn = 'Pressure ' + pressureHpa.toFixed(1) + ' hPa sits outside the calibrated 300 to 1100 hPa datasheet envelope.';
        } else if (Math.abs(altBiasM) > 30) {
          warn = 'QNH differs from 1013.25 hPa: uncalibrated standard altimeter reads ' + stdAltM.toFixed(0) + ' m (' + (altBiasM >= 0 ? '+' : '') + altBiasM.toFixed(0) + ' m weather offset).';
        }

        // Encode I2C 0x76 (1110110) + R(1) + ACK(0) + 12-bit scaled pressure word + NACK(1)
        var pScaled = clamp(Math.round((pressureHpa - 300) * 4), 0, 4095);
        var frameBits = intToBits(0x76, 7).concat([1, 0], intToBits(pScaled, 12), [1]);
        var i2c = buildI2CFrame(frameBits, 0.04, 0.96);

        var timingSignals = [
          {
            name: 'SCL (A5)',
            color: '#A855F7',
            levelLabel: 'I2C 3.3V',
            points: i2c.scl
          },
          {
            name: 'SDA (A4)',
            color: overAbs ? '#EF4444' : '#0EA5E9',
            levelLabel: '0x76 -> ' + pressureHpa.toFixed(1) + ' hPa',
            points: i2c.sda
          }
        ];

        return {
          primaryReadout: pressureHpa.toFixed(2) + ' hPa',
          secondaryReadout: 'True Alt = ' + altitudeM.toFixed(0) + ' m · Std 1013.25 Alt = ' + stdAltM.toFixed(0) + ' m',
          metrics: [
            { label: 'Barometric Pressure', val: pressurePa + ' Pa', tone: outOfPressureRange ? 'amber' : 'teal' },
            { label: 'Core VDD Supply', val: vdd.toFixed(1) + ' V', tone: overAbs || underOp ? 'coral' : (overOp ? 'amber' : 'emerald') },
            { label: 'Weather Alt Shift', val: (altBiasM >= 0 ? '+' : '') + altBiasM.toFixed(0) + ' m', tone: Math.abs(altBiasM) > 30 ? 'amber' : 'cobalt' },
            { label: 'I2C Chip ID 0xD0', val: '0x60 (BME280)', tone: overAbs ? 'coral' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'BME280 I2C Pressure Register Burst (Addr 0x76 · Reg 0xF7..0xF9)',
            xLabel: 'I2C Transaction (START · 0x76+R · ACK · 20-bit ADC Slice · STOP)',
            timeWindowLabel: '~55 µs @ 400 kHz',
            timingSignals: timingSignals,
            annotation: 'P = ' + pressureHpa.toFixed(2) + ' hPa (' + (pressureHpa / 10).toFixed(2) + ' kPa) · Chip ID 0x60 (BMP280 = 0x58)'
          },
          animState: {
            norm: clamp01((pressureHpa - 300) / 800),
            active: !overAbs && !underOp,
            pressureHpa: pressureHpa,
            altitudeM: altitudeM,
            altNorm: clamp01((altitudeM + 100) / 5600),
            vdd: vdd
          }
        };
      },
      datasheet: {
        manufacturer: 'Bosch Sensortec',
        docRef: 'BST-BME280-DS002 Rev 1.6 — Combined Humidity & Pressure Sensor',
        summary: 'Ultra-compact 2.5 × 2.5 mm 3.3V environmental MEMS sensor combining barometric pressure, temperature, and humidity on I2C or SPI.',
        specs: [
          { section: 'Power', param: 'Core Supply Voltage (VDD)', min: '1.71 V', typ: '3.3 V', max: '3.6 V', absMax: '4.25 V', decode: 'The single most fatal mistake with purple 4-pin BME280 boards is connecting VCC to 5V. Check for an onboard regulator first; bare breakouts require 3.3V only.' },
          { section: 'Power', param: 'Interface Voltage (VDDIO)', min: '1.2 V', typ: '3.3 V', max: '3.6 V', absMax: '4.25 V', decode: 'SDA and SCL must not be pulled up to 5V directly; use a bidirectional MOSFET level shifter when wiring to a 5V Arduino UNO.' },
          { section: 'Power', param: 'Current (1 Hz P+T+H / Sleep)', min: '0.1 µA sleep', typ: '3.6 µA', max: '714 µA peak', absMax: '—', decode: 'Using Forced Mode (measure once then auto-sleep) keeps average draw at 3.6 µA, enabling coin-cell weather stations to run for years.' },
          { section: 'Pressure', param: 'Operating Pressure Range', min: '300 hPa', typ: '1013.25 hPa', max: '1100 hPa', absMax: '20000 hPa', decode: 'Covers roughly -500 m below sea level up to +9000 m (Mount Everest summit) without saturating.' },
          { section: 'Pressure', param: 'Relative Accuracy & Noise', min: '—', typ: '±0.12 hPa', max: '±1.0 hPa abs', absMax: '—', decode: 'Relative accuracy of ±0.12 hPa equals about ±1 meter of vertical height resolution when tracking climb rate.' },
          { section: 'Sensing', param: 'Temp & Humidity Accuracy', min: '-40..+85 °C', typ: '±1 °C / ±3%RH', max: '0..100% RH', absMax: '—', decode: 'Temperature is also used internally to compensate pressure drift; avoid mounting the chip right next to a hot voltage regulator.' },
          { section: 'Bus', param: 'I2C Address (SDO Pin) & Chip ID', min: '0x76 (GND)', typ: 'ID 0x60', max: '0x77 (VDDIO)', absMax: '3.4 MHz I2C', decode: 'Read register 0xD0 to verify the chip: genuine BME280 returns 0x60, while the cheaper pressure-only BMP280 returns 0x58.' },
          { section: 'Output', param: 'ADC Pressure Word Width', min: '16 bit', typ: '20 bit', max: '20 bit', absMax: '—', decode: 'Oversampling x16 plus the built-in IIR filter smooths door-slam air pressure spikes right inside silicon.' }
        ],
        proTip: 'Read register 0xD0 on boot: 0x60 confirms a true BME280 (with humidity), whereas 0x58 reveals a mislabeled BMP280 (no humidity element) — a frequent bargain-module mixup.',
        commonMistake: 'Wiring a bare 3.3V BME280 module to Arduino UNO 5V, or running the chip in Continuous Normal Mode at maximum oversampling where self-heating adds +1 to +2 °C error.'
      },
      code: {
        title: 'BME280 Forced-Mode Barometer & Altimeter',
        snippet: `#include <Wire.h>
#include <Adafruit_BME280.h>

Adafruit_BME280 bme;
const float LOCAL_QNH_HPA = 1013.25; // Local sea-level reference

void setup() {
  Serial.begin(9600);
  // SDO=GND -> 0x76 (use 0x77 if SDO=3.3V)
  if (!bme.begin(0x76)) {
    Serial.println("BME280 missing at 0x76 (check 3.3V & chip ID 0x60)");
    while (1) {}
  }
  bme.setSampling(Adafruit_BME280::MODE_FORCED,
                  Adafruit_BME280::SAMPLING_X1,
                  Adafruit_BME280::SAMPLING_X4,
                  Adafruit_BME280::SAMPLING_X1,
                  Adafruit_BME280::FILTER_X4);
}

void loop() {
  bme.takeForcedMeasurement();
  float pHpa = bme.readPressure() / 100.0F;
  float altM = bme.readAltitude(LOCAL_QNH_HPA);
  Serial.print("P: "); Serial.print(pHpa, 2);
  Serial.print(" hPa | Alt: "); Serial.print(altM, 1);
  Serial.println(" m");
  delay(1000);
}`
      },
      quiz: {
        question: 'Why must a bare 4-pin BME280 breakout board (with no onboard voltage regulator) NEVER be wired to the Arduino UNO 5V rail?',
        options: [
          {
            text: 'Because I2C communication cannot work when any sensor on the bus is powered above 3.3 V.',
            ok: false,
            explain: 'I2C itself works at 5 V on 5 V devices, but the BME280 silicon itself is a 3.3 V part.'
          },
          {
            text: 'Its operating max is 3.6 V and Absolute Maximum Rating is 4.25 V; 5 V permanently destroys the silicon.',
            ok: true,
            explain: 'Correct. Both VDD and VDDIO have a 4.25 V Absolute Maximum ceiling, so 5 V exceeds breakdown voltage immediately.'
          },
          {
            text: 'Because 5 V shifts the I2C address from 0x76 to 0x58.',
            ok: false,
            explain: 'Address 0x76 vs 0x77 is selected by the SDO pin, and 0x58 is the BMP280 chip ID register value, not an address.'
          }
        ]
      }
    },

    /* ========================================================================
     * 15. HC-SR501 PIR Infrared Motion Sensor
     * ====================================================================== */
    {
      id: 'pir501',
      num: '15',
      kind: 'sensor',
      signalType: 'digital',
      domain: 'motion',
      name: 'HC-SR501 PIR Motion Sensor',
      partNo: 'HC-SR501 (BISS0001 + RE200B)',
      tagline: 'Detects warm moving bodies up to 7 m away and outputs a timed 3.3V digital HIGH signal.',
      badge: 'Digital PIR',
      simLabId: 'pirRelay',
      theory: {
        beginner: 'Everything warm glows softly in far-infrared light. The white faceted dome focuses room infrared rays onto a dual-window detector that ignores steady room heat and triggers ONLY when a warm person or pet moves across zones, flipping OUT cleanly to 3.3V HIGH for the time set by the Tx knob.',
        mechanism: 'Two lithium tantalate pyroelectric crystals inside the RE200B can are wired in series opposition behind an 8 to 14 µm silicon filter, canceling uniform room temperature changes. As a warm target crosses the segmented HDPE Fresnel lens zones, alternating positive and negative microvolt pulses reach the BISS0001 ASIC, which amplifies them ~70 dB, checks a dual-threshold window comparator (Sx pot), fires a monostable hold timer (Tx pot), and enforces a 2.5 s inhibit lockout after falling LOW.',
        equation: 'T_hold ≈ 24576 × R_Tx × C_Tx  (3 s .. 300 s),   T_inhibit ≈ 2.5 s',
        equationNote: 'OUT swings to 3.3 V (not 5 V) because the module powers its BISS0001 IC from an onboard 3.3 V LDO. Since Arduino UNO recognizes >= 3.0 V as digital HIGH (0.6 × VCC), D2 reads it directly without a level shifter.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V DC from UNO 5V rail (onboard HT7133 steps down to 3.3V)',
        interfacePin: 'D2 (OUT — 3.3V digital TTL output)',
        driverOrExternal: 'Direct digital input (1 kΩ series resistor already on module OUT pin)',
        wiringSummary: 'Wire VCC to 5V, GND to GND, and the center OUT pin directly to Arduino D2. Allow 30 to 60 seconds after power-on for the pyroelectric bias circuit to settle before testing.',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: 'Accepts 4.5 to 20 V DC via onboard 3.3 V LDO regulator.' },
          { pin: '2', name: 'OUT', dir: 'Output', uno: 'D2', note: '3.3 V HIGH when motion detected, 0 V LOW when idle; source limited by 1 kΩ series resistor.' },
          { pin: '3', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common ground with Arduino UNO.' }
        ],
        visualKind: 'pir501',
        wires: [
          { from: 'UNO 5V', to: 'PIR VCC', color: '#EF4444', label: '5V (4.5–20V)' },
          { from: 'UNO GND', to: 'PIR GND', color: '#1E293B', label: 'GND' },
          { from: 'PIR OUT', to: 'UNO D2', color: '#10B981', label: 'OUT (3.3V)' }
        ]
      },
      controls: [
        { key: 'distM', label: 'Person Distance', min: 0.5, max: 9.0, step: 0.5, default: 3.0, unit: 'm' },
        { key: 'sxRange', label: 'Sx Sensitivity Pot', min: 3.0, max: 7.0, step: 0.5, default: 5.0, unit: 'm' },
        { key: 'txSec', label: 'Tx Hold Time Pot', min: 3, max: 120, step: 1, default: 12, unit: 's' }
      ],
      evaluate: function (p) {
        var distM = clamp(num(p && p.distM, 3.0), 0.5, 9.0);
        var sxRange = clamp(num(p && p.sxRange, 5.0), 3.0, 7.0);
        var txSec = clamp(num(p && p.txSec, 12), 3, 120);

        var detected = distM <= sxRange;
        var outV = detected ? 3.3 : 0.0;
        var inhibitSec = 2.5;
        var irSignalMv = clamp((1.6 / (distM * distM + 0.35)) * 10, 0.2, 18.0);
        var threshMv = clamp((1.6 / (sxRange * sxRange + 0.35)) * 10, 0.3, 6.0);

        var danger = null;
        var warn = null;
        if (!detected && distM <= 7.0) {
          warn = 'Target at ' + distM.toFixed(1) + ' m is beyond current Sx pot reach (' + sxRange.toFixed(1) + ' m). Turn Sx clockwise to extend detection up to 7 m.';
        } else if (distM > 7.0) {
          warn = 'Target at ' + distM.toFixed(1) + ' m exceeds the 7.0 m maximum optical reach of the Fresnel lens.';
        } else if (txSec > 60) {
          warn = 'Long Tx hold time (' + txSec + ' s) keeps OUT latched HIGH long after motion stops; rotate Tx fully counter-clockwise (~3 s) when timing in Arduino code.';
        }

        // Visual timing window scaled to 40 s (or txSec + 10 s)
        var winSec = Math.max(25, txSec + 10);
        var trigT = 0.12;
        var holdNorm = detected ? clamp(txSec / winSec, 0.06, 0.72) : 0;
        var inhNorm = detected ? clamp(inhibitSec / winSec, 0.04, 0.14) : 0;

        var irSegs = detected
          ? [[trigT - 0.03, trigT, 1], [trigT + 0.015, trigT + 0.04, 1]]
          : [];
        var outSegs = detected
          ? [[trigT, Math.min(0.86, trigT + holdNorm), 1]]
          : [];
        var inhStart = Math.min(0.86, trigT + holdNorm);
        var inhSegs = detected
          ? [[inhStart, Math.min(0.98, inhStart + inhNorm), 1]]
          : [];

        var timingSignals = [
          {
            name: 'RE200B IR',
            color: '#F59E0B',
            levelLabel: detected ? irSignalMv.toFixed(1) + ' mV > ' + threshMv.toFixed(1) : 'Below Sx',
            points: buildWave(irSegs, 0)
          },
          {
            name: 'OUT (D2)',
            color: detected ? '#10B981' : '#64748B',
            levelLabel: detected ? '3.3V (' + txSec + 's hold)' : '0.0V IDLE',
            points: buildWave(outSegs, 0)
          },
          {
            name: 'BISS INHIBIT',
            color: '#A855F7',
            levelLabel: '2.5 s lockout',
            points: buildWave(inhSegs, 0)
          }
        ];

        return {
          primaryReadout: detected ? 'MOTION — 3.3V HIGH' : 'IDLE — 0.0V LOW',
          secondaryReadout: 'Hold Tx = ' + txSec + ' s · Inhibit Ti = 2.5 s · Reach Sx = ' + sxRange.toFixed(1) + ' m',
          metrics: [
            { label: 'Digital OUT Pin', val: outV.toFixed(1) + ' V', tone: detected ? 'emerald' : 'cobalt' },
            { label: 'Hold Timer (Tx)', val: txSec + ' s', tone: txSec > 60 ? 'amber' : 'teal' },
            { label: 'Inhibit Lockout', val: '2.5 s', tone: 'violet' },
            { label: 'Range Margin', val: (sxRange - distM >= 0 ? '+' : '') + (sxRange - distM).toFixed(1) + ' m', tone: detected ? 'emerald' : 'amber' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'BISS0001 PIR Window Comparator, Hold & Lockout Timing',
            xLabel: 'Time Window (' + winSec.toFixed(0) + ' s horizontal span)',
            timeWindowLabel: winSec.toFixed(0) + ' s window',
            timingSignals: timingSignals,
            annotation: detected
              ? 'OUT latches 3.3V HIGH for ' + txSec + ' s, then ignores triggers for 2.5 s (T_i)'
              : 'Signal below Sx comparator threshold — OUT remains 0V LOW'
          },
          animState: {
            norm: clamp01(1 - distM / 9),
            active: detected,
            detected: detected,
            distM: distM,
            sxRange: sxRange,
            txSec: txSec
          }
        };
      },
      datasheet: {
        manufacturer: 'HC-SR501 / BISS0001 Controller IC',
        docRef: 'BISS0001 Micro Power PIR Motion Detector IC Datasheet',
        summary: 'Self-contained passive infrared motion module with dual-element pyroelectric sensor, Fresnel dome, and analog/digital timer ASIC.',
        specs: [
          { section: 'Power', param: 'Supply Voltage (VCC)', min: '4.5 V', typ: '5.0 V', max: '20 V', absMax: '24 V', decode: 'The onboard HT7133 linear regulator steps 5 to 20 V down to a clean 3.3 V rail for the sensitive pyroelectric amplifier.' },
          { section: 'Power', param: 'Quiescent Standby Current', min: '—', typ: '50 µA', max: '65 µA', absMax: '—', decode: 'Draws almost nothing while waiting for motion, ideal for solar or battery security nodes.' },
          { section: 'Output', param: 'Digital Output Voltage (V_OUT)', min: '0 V LOW', typ: '3.3 V HIGH', max: '3.3 V', absMax: '10 mA max', decode: 'Outputs 3.3 V HIGH (not 5 V) through a 1 kΩ resistor — enough to trigger UNO digital inputs (>= 3.0 V) but too weak to drive a relay coil directly.' },
          { section: 'Optics', param: 'Detection Cone & IR Band', min: '8 µm', typ: '110° cone', max: '14 µm IR', absMax: '—', decode: 'Peak sensitivity sits near 9.4 µm, matching 37 °C human skin radiation; glass windows block this band completely.' },
          { section: 'Range', param: 'Sensitivity Pot Reach (Sx)', min: '3 m', typ: '5 m', max: '7 m', absMax: '—', decode: 'Adjusts window-comparator threshold voltage. Lower sensitivity avoids false triggers from floor vents or distant pets.' },
          { section: 'Timing', param: 'Hold Time Pot (Tx)', min: '3 s', typ: '15 s', max: '300 s', absMax: '—', decode: 'Sets how long OUT stays HIGH after motion; turn fully counter-clockwise (~3 s) when you prefer software timing in Arduino.' },
          { section: 'Timing', param: 'Hardware Blockage Time (T_i)', min: '2.0 s', typ: '2.5 s', max: '3.0 s', absMax: '—', decode: 'Mandatory blind window after OUT drops LOW so relay switching transients or lamp heat cannot immediately re-trigger the dome.' },
          { section: 'Startup', param: 'Power-On Stabilization Time', min: '30 s', typ: '45 s', max: '60 s', absMax: '—', decode: 'During the first minute after applying power, the module fires 1 to 3 random false triggers while internal RC bias capacitors charge.' }
        ],
        proTip: 'Set the onboard jumper to H (Repeatable Trigger) and turn the Tx pot fully counter-clockwise (~3 s) so your Arduino sketch owns exact room-light timeout logic cleanly.',
        commonMistake: 'Pointing an HC-SR501 through a glass window or aiming it at an air-conditioning vent: glass blocks 10 µm far-infrared completely, while warm drafts cause constant false triggers.'
      },
      code: {
        title: 'HC-SR501 PIR Motion Detector with Warm-Up Guard',
        snippet: `const int PIR_PIN = 2;
const int LED_PIN = 13;

void setup() {
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("PIR stabilizing (wait ~30 s on real hardware)...");
}

void loop() {
  int motion = digitalRead(PIR_PIN); // 3.3V HIGH reads as 1 on UNO
  digitalWrite(LED_PIN, motion);

  static int prev = -1;
  if (motion != prev) {
    prev = motion;
    Serial.println(motion ? "MOTION DETECTED (OUT = 3.3V)" : "Idle (2.5s inhibit active)");
  }
  delay(20);
}`
      },
      quiz: {
        question: 'After the HC-SR501 OUT pin drops from 3.3 V HIGH back to 0 V LOW, why does waving your hand immediately in front of the dome fail to re-trigger the output for ~2.5 seconds?',
        options: [
          {
            text: 'The Fresnel dome needs 2.5 seconds to cool back down after absorbing infrared light.',
            ok: false,
            explain: 'The plastic Fresnel lens is passive optics; the 2.5 s dead window is generated digitally inside the BISS0001 timer.'
          },
          {
            text: 'Arduino digitalRead() latches LOW for 2.5 seconds after reading a 3.3 V signal.',
            ok: false,
            explain: 'Arduino GPIO pins read instantaneous voltage in nanoseconds; the lockout is purely inside the PIR module.'
          },
          {
            text: 'The BISS0001 ASIC enforces a ~2.5 s hardware inhibit (blockage) time T_i to prevent switching loads from falsely re-triggering the sensor.',
            ok: true,
            explain: 'Correct. Every falling edge of OUT starts the fixed BISS0001 blockage timer (~2.5 s) during which new IR pulses are ignored.'
          }
        ]
      }
    },

    /* ========================================================================
     * 16. MPU-6050 6-Axis MEMS IMU
     * ====================================================================== */
    {
      id: 'mpu6050',
      num: '16',
      kind: 'sensor',
      signalType: 'i2c',
      domain: 'motion',
      name: 'MPU-6050 6-Axis MEMS IMU',
      partNo: 'TDK InvenSense MPU-6050 (GY-521)',
      tagline: 'Streams 3-axis acceleration and 3-axis angular rate as 16-bit signed words over I2C 0x68.',
      badge: 'I2C 0x68 6-Axis',
      simLabId: 'mpuOled',
      theory: {
        beginner: 'This single thumbnail chip knows both which way gravity pulls (tilt) and how fast it is spinning in 3D space. Inside are microscopic etched silicon springs that bend under acceleration and vibrate to sense twist, turning motion into six 16-bit numbers read over two I2C wires.',
        mechanism: 'Three differential capacitive MEMS proof masses sense linear acceleration (including 1g static gravity), while three vibrating Coriolis MEMS structures deflect sideways proportionally to angular velocity ω. Six simultaneous 16-bit ADCs sample registers 0x3B..0x48 at up to 1 kHz. At default ±2g and ±250 °/s scales, raw signed integers divide cleanly by 16,384 LSB/g and 131 LSB/(°/s).',
        equation: 'a_g = raw_acc / 16384 (±2g),   ω = raw_gyro / 131 (±250°/s),   θ = atan2(a_x, a_z)',
        equationNote: 'The MPU-6050 boots in SLEEP mode (register PWR_MGMT_1 = 0x6B holds 0x40). Firmware must write 0x00 to register 0x6B over I2C before any axis register updates.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V to GY-521 VCC (onboard 3.3V LDO feeds bare IC VDD 2.375–3.46V)',
        interfacePin: 'A4 (SDA), A5 (SCL) — I2C address 0x68 (AD0=GND) or 0x69 (AD0=3.3V)',
        driverOrExternal: 'GY-521 breakout includes 3.3V LDO and 4.7 kΩ I2C pull-up resistors',
        wiringSummary: 'Connect GY-521 VCC to 5V, GND to GND, SCL to A5, and SDA to A4. Tie AD0 to GND to lock I2C address 0x68 (leave floating on GY-521 works via pull-down, but wiring GND is cleaner).',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: 'Feeds GY-521 onboard 3.3 V LDO (bare MPU-6050 IC VDD max is 3.46 V).' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Shared I2C and power ground.' },
          { pin: '3', name: 'SCL', dir: 'Input', uno: 'A5', note: 'I2C serial clock up to 400 kHz Fast Mode.' },
          { pin: '4', name: 'SDA', dir: 'Bidirectional', uno: 'A4', note: 'I2C serial data; bursts 14 consecutive bytes from 0x3B..0x48.' },
          { pin: '5', name: 'AD0', dir: 'Input', uno: 'GND', note: 'Address bit 0: LOW = 0x68, HIGH = 0x69.' },
          { pin: '6', name: 'INT', dir: 'Output', uno: 'D2', note: 'Optional Data-Ready hardware interrupt pulse on every new sample.' }
        ],
        visualKind: 'mpu6050',
        wires: [
          { from: 'UNO 5V', to: 'GY-521 VCC', color: '#EF4444', label: '5V (LDO->3.3V)' },
          { from: 'UNO GND', to: 'GY-521 GND', color: '#1E293B', label: 'GND' },
          { from: 'UNO A5', to: 'GY-521 SCL', color: '#A855F7', label: 'SCL (0x68)' },
          { from: 'UNO A4', to: 'GY-521 SDA', color: '#0EA5E9', label: 'SDA' }
        ]
      },
      controls: [
        { key: 'tiltDeg', label: 'Pitch Tilt Angle', min: -90, max: 90, step: 1, default: 22, unit: '°' },
        { key: 'gyroDps', label: 'Pitch Spin Rate', min: -300, max: 300, step: 5, default: 45, unit: '°/s' },
        { key: 'vibG', label: 'Linear Shock / Vib', min: 0, max: 3.0, step: 0.1, default: 0.0, unit: 'g' }
      ],
      evaluate: function (p) {
        var tiltDeg = clamp(num(p && p.tiltDeg, 22), -90, 90);
        var gyroDps = clamp(num(p && p.gyroDps, 45), -300, 300);
        var vibG = clamp(num(p && p.vibG, 0.0), 0, 3.0);

        var rad = tiltDeg * Math.PI / 180;
        var axG = Math.sin(rad) + (tiltDeg >= 0 ? vibG : -vibG);
        var azG = Math.cos(rad);

        // Default datasheet full-scale: ±2g -> 16384 LSB/g, ±250 °/s -> 131 LSB/(°/s)
        var accRawUnclamped = Math.round(axG * 16384);
        var accRaw = clamp(accRawUnclamped, -32768, 32767);
        var accClipped = Math.abs(axG) > 2.0;

        var gyroRawUnclamped = Math.round(gyroDps * 131);
        var gyroRaw = clamp(gyroRawUnclamped, -32768, 32767);
        var gyroClipped = Math.abs(gyroDps) > 250;

        var measuredTiltDeg = Math.atan2(accRaw / 16384, azG) * 180 / Math.PI;

        var danger = null;
        var warn = null;
        if (accClipped && gyroClipped) {
          danger = 'Both Accelerometer (> ±2 g) and Gyroscope (> ±250 °/s) saturated int16 (±32767). Raise AFS_SEL (0x1C) and FS_SEL (0x1B) in firmware.';
        } else if (accClipped) {
          danger = 'ACCEL_XOUT clipped at ' + accRaw + ' (> ±2.0 g default range). Write AFS_SEL=1 (±4g, 8192 LSB/g) or AFS_SEL=2 (±8g, 4096 LSB/g) to register 0x1C.';
        } else if (gyroClipped) {
          warn = 'GYRO_YOUT clipped at ' + gyroRaw + ' (> ±250 °/s default FS_SEL=0). Switch register 0x1B to ±500 °/s (65.5 LSB/°/s) or ±1000 °/s.';
        } else if (vibG > 0.35) {
          warn = 'Linear vibration (' + vibG.toFixed(1) + ' g) corrupts raw accelerometer tilt (' + measuredTiltDeg.toFixed(1) + '° vs true ' + tiltDeg + '°); fuse with gyro via complementary or Kalman filter.';
        }

        // Encode real I2C burst frame: 0x68 (1101000) + R(1) + ACK(0) + upper 12 bits of two's-complement ACCEL_XOUT + NACK(1)
        var accU16 = (accRaw & 0xFFFF) >>> 0;
        var accTop12 = (accU16 >> 4) & 0xFFF;
        var frameBits = intToBits(0x68, 7).concat([1, 0], intToBits(accTop12, 12), [1]);
        var i2c = buildI2CFrame(frameBits, 0.04, 0.96);

        var timingSignals = [
          {
            name: 'SCL (A5)',
            color: '#A855F7',
            levelLabel: '400 kHz I2C',
            points: i2c.scl
          },
          {
            name: 'SDA (A4)',
            color: accClipped ? '#EF4444' : '#0EA5E9',
            levelLabel: '0x68 -> ' + toHex(accU16, 4),
            points: i2c.sda
          }
        ];

        return {
          primaryReadout: 'a_x = ' + (accRaw / 16384).toFixed(2) + ' g · ω = ' + (gyroRaw / 131).toFixed(0) + ' °/s',
          secondaryReadout: 'ACCEL_XOUT = ' + accRaw + ' (' + toHex(accU16, 4) + ') · GYRO_YOUT = ' + gyroRaw,
          metrics: [
            { label: 'ACCEL_X (16384/g)', val: accRaw + ' LSB', tone: accClipped ? 'coral' : 'teal' },
            { label: 'GYRO_Y (131/°/s)', val: gyroRaw + ' LSB', tone: gyroClipped ? 'amber' : 'cobalt' },
            { label: 'Accel Pitch Est.', val: measuredTiltDeg.toFixed(1) + '°', tone: Math.abs(measuredTiltDeg - tiltDeg) > 8 ? 'amber' : 'emerald' },
            { label: 'Gravity Z-Axis', val: azG.toFixed(2) + ' g', tone: 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'MPU-6050 I2C 16-Bit Signed Register Burst (0x68 · Reg 0x3B)',
            xLabel: 'I2C Frame (START · 0x68+R · ACK · ACCEL_XOUT[15:4] · STOP)',
            timeWindowLabel: '~55 µs @ 400 kHz',
            timingSignals: timingSignals,
            annotation: 'ACCEL_XOUT = ' + accRaw + ' (' + toHex(accU16, 4) + ') @ 16384 LSB/g · GYRO_Y = ' + gyroRaw + ' @ 131 LSB/°/s'
          },
          animState: {
            norm: clamp01((tiltDeg + 90) / 180),
            active: true,
            tiltDeg: tiltDeg,
            pitchDeg: tiltDeg,
            rollDeg: clamp(gyroDps * 0.15, -45, 45),
            gyroDps: gyroDps,
            axG: axG,
            azG: azG
          }
        };
      },
      datasheet: {
        manufacturer: 'TDK InvenSense',
        docRef: 'PS-MPU-6000A-00 Rev 3.4 — MPU-6050 6-Axis MotionTracking Spec',
        summary: 'Single-die 3-axis MEMS accelerometer and 3-axis Coriolis gyroscope with synchronized 16-bit ADCs and I2C interface.',
        specs: [
          { section: 'Power', param: 'Bare IC Supply Voltage (VDD)', min: '2.375 V', typ: '3.3 V', max: '3.46 V', absMax: '6.0 V', decode: 'The GY-521 board includes a 3.3 V LDO so VCC accepts 5 V, whereas bare QFN chips need a clean 3.3 V regulator.' },
          { section: 'Power', param: 'Active 6-Axis / Sleep Current', min: '5 µA sleep', typ: '3.9 mA', max: '—', absMax: '—', decode: 'Draws 3.9 mA with all 6 axes active, or drops to 5 µA in Sleep mode.' },
          { section: 'Accel', param: 'Full-Scale Range (AFS_SEL 0..3)', min: '±2 g', typ: '±2 g boot', max: '±16 g', absMax: '10,000 g shock', decode: 'Higher ranges survive impacts without saturating, while ±2 g gives the finest tilt precision.' },
          { section: 'Accel', param: 'Sensitivity Scale Factor', min: '2048 LSB/g', typ: '16384 LSB/g', max: '16384 LSB/g', absMax: '±32767 int16', decode: 'Divide raw signed 16-bit counts by 16384 (±2g), 8192 (±4g), 4096 (±8g), or 2048 (±16g) to recover real g-force.' },
          { section: 'Gyro', param: 'Full-Scale Range (FS_SEL 0..3)', min: '±250 °/s', typ: '±250 °/s', max: '±2000 °/s', absMax: '—', decode: 'Drones and fast robotic arms often exceed 250 °/s and should select ±500 or ±2000 °/s.' },
          { section: 'Gyro', param: 'Gyro Sensitivity Scale Factor', min: '16.4 LSB/°/s', typ: '131 LSB/°/s', max: '131 LSB/°/s', absMax: '±32767 int16', decode: 'Divide raw gyro integers by 131 (±250), 65.5 (±500), 32.8 (±1000), or 16.4 (±2000) to obtain degrees per second.' },
          { section: 'Bus', param: 'I2C Address (AD0) & Clock', min: '0x68 (LOW)', typ: '0x68', max: '0x69 (HIGH)', absMax: '400 kHz I2C', decode: 'Two MPU-6050 boards can share one I2C bus by wiring one AD0 pin to GND (0x68) and the second to 3.3 V (0x69).' },
          { section: 'Startup', param: 'Power Management (Reg 0x6B)', min: '0x40 boot', typ: 'write 0x00', max: '—', absMax: '—', decode: 'Bit 6 (SLEEP) defaults to 1 on power-up; every sketch must write 0x00 to register 0x6B before reading axes.' }
        ],
        proTip: 'Read all 14 data bytes (0x3B through 0x48: Accel XYZ, Temp, Gyro XYZ) in a single Wire.requestFrom(0x68, 14) burst so all six channels come from the exact same hardware sample instant.',
        commonMistake: 'Reading registers 0x3B..0x48 without first clearing the SLEEP bit in PWR_MGMT_1 (0x6B), which causes all six channels to return zero forever.'
      },
      code: {
        title: 'MPU-6050 Raw I2C Burst Read (Zero-Library Register Code)',
        snippet: `#include <Wire.h>
const uint8_t MPU_ADDR = 0x68;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  Wire.setClock(400000);
  // Wake MPU-6050: clear SLEEP bit in PWR_MGMT_1 (0x6B)
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0x00);
  Wire.endTransmission(true);
}

void loop() {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, (uint8_t)14, (uint8_t)true);

  int16_t ax = (Wire.read() << 8) | Wire.read();
  int16_t ay = (Wire.read() << 8) | Wire.read();
  int16_t az = (Wire.read() << 8) | Wire.read();
  Wire.read(); Wire.read(); // Skip temperature bytes
  int16_t gx = (Wire.read() << 8) | Wire.read();
  int16_t gy = (Wire.read() << 8) | Wire.read();
  int16_t gz = (Wire.read() << 8) | Wire.read();

  float axG = ax / 16384.0;  // ±2g scale factor
  float gyDps = gy / 131.0;  // ±250 deg/s scale factor
  Serial.print("ax(g): "); Serial.print(axG, 2);
  Serial.print(" | gy(dps): "); Serial.println(gyDps, 1);
  delay(50);
}`
      },
      quiz: {
        question: 'At default ±2 g scale (16,384 LSB/g), a flat MPU-6050 reads ACCEL_ZOUT = +16,384. If you upload a fresh sketch and all six sensor registers stay frozen at 0, what datasheet requirement did your setup() forget?',
        options: [
          {
            text: 'Clearing the SLEEP bit by writing 0x00 to register PWR_MGMT_1 (0x6B) after power-up.',
            ok: true,
            explain: 'Correct. The MPU-6050 starts in Sleep mode (0x6B = 0x40) until firmware explicitly wakes it.'
          },
          {
            text: 'Connecting a 10 kΩ pull-down resistor to the INT pin.',
            ok: false,
            explain: 'The INT pin is an optional output; leaving it unconnected does not prevent I2C register polling.'
          },
          {
            text: 'Calling analogReference(INTERNAL) before Wire.begin().',
            ok: false,
            explain: 'The MPU-6050 digitizes sensors with its own internal 16-bit ADCs, not the Arduino analog ADC.'
          }
        ]
      }
    },

    /* ========================================================================
     * 17. A3144 Hall-Effect Magnetic Switch
     * ====================================================================== */
    {
      id: 'a3144',
      num: '17',
      kind: 'sensor',
      signalType: 'digital',
      domain: 'electrical',
      name: 'A3144 Hall-Effect Magnetic Switch',
      partNo: 'Allegro A3144EUA',
      tagline: 'Latches LOW on a South-pole magnetic field via an open-collector switch for contactless RPM sensing.',
      badge: 'Open-Collector Hall',
      simLabId: null,
      theory: {
        beginner: 'An A3144 is a contactless magnetic light switch inside a tiny 3-leg black transistor package. Bring the South pole of a magnet near its flat marked face and it pulls its output wire straight to GND; pull the magnet away and a 10 kΩ pull-up resistor lifts the wire back to 5V, counting every spin of a wheel with zero mechanical wear.',
        mechanism: 'Current flowing through a thin silicon Hall plate is deflected sideways by the Lorentz force F = q(v × B), producing a microvolt Hall voltage proportional to perpendicular magnetic flux B. An internal chopper amplifier and Schmitt trigger switch an open-collector NPN transistor ON once South flux exceeds Operate Point B_OP (~20 mT) and turn it OFF only after flux drops below Release Point B_RP (~14 mT). That built-in hysteresis stops contact bounce near the threshold.',
        equation: 'RPM = (60 × f_pulse) / N_magnets,   B_HYS = B_OP − B_RP,   I_sink = VCC / R_pullup',
        equationNote: 'Because the output is an open-collector NPN transistor, it can ONLY sink current to GND (<= 25 mA abs max) and cannot output 5V on its own — an external 10 kΩ pull-up resistor (or INPUT_PULLUP) is mandatory.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V from UNO 5V rail (wide 4.5–24 V industrial operating range)',
        interfacePin: 'D2 (INT0 hardware interrupt input)',
        driverOrExternal: 'Mandatory 10 kΩ pull-up resistor from OUT (pin 3) to 5V + optional 100 nF bypass cap',
        wiringSummary: 'Facing the flat beveled side with text on the TO-92 package: connect left pin (1) to 5V, center pin (2) to GND, and right pin (3) to Arduino D2 with a 10 kΩ pull-up resistor to 5V.',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: 'Left pin facing flat branded face; operates from 4.5 V up to 24 V DC.' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Center pin; common ground return for open-collector sink current.' },
          { pin: '3', name: 'OUT', dir: 'Output (OC)', uno: 'D2', note: 'Right pin; open-collector NPN pulls LOW on South pole — requires 10 kΩ pull-up to 5V.' }
        ],
        visualKind: 'a3144',
        wires: [
          { from: 'UNO 5V', to: 'A3144 Pin 1 (VCC)', color: '#EF4444', label: '5V' },
          { from: 'UNO GND', to: 'A3144 Pin 2 (GND)', color: '#1E293B', label: 'GND' },
          { from: 'A3144 Pin 3 (OUT)', to: 'UNO D2', color: '#0EA5E9', label: 'OUT + 10kΩ PU' }
        ]
      },
      controls: [
        { key: 'rpm', label: 'Rotor Speed (1 Magnet)', min: 0, max: 6000, step: 50, default: 1200, unit: 'RPM' },
        { key: 'fluxMt', label: 'Peak South Flux (B)', min: 0, max: 60, step: 1, default: 28, unit: 'mT' },
        { key: 'pullupK', label: 'Pull-Up Resistor', min: 0.1, max: 100, step: 0.5, default: 10, unit: 'kΩ' }
      ],
      evaluate: function (p) {
        var rpm = clamp(num(p && p.rpm, 1200), 0, 6000);
        var fluxMt = clamp(num(p && p.fluxMt, 28), 0, 60);
        var pullupK = clamp(num(p && p.pullupK, 10), 0.1, 100);

        var bOp = 20.0; // Typical 20 mT (200 G) South-pole operate threshold
        var bRp = 14.0; // Typical 14 mT (140 G) release threshold
        var triggered = fluxMt >= bOp;
        var freqHz = rpm / 60;
        var periodMs = freqHz > 0 ? 1000 / freqHz : 0;
        var sinkMa = 5.0 / pullupK; // 5V / (R in kΩ) = mA

        var danger = null;
        var warn = null;
        if (sinkMa > 25.0) {
          danger = 'Pull-up ' + pullupK.toFixed(1) + ' kΩ forces ' + sinkMa.toFixed(1) + ' mA into the open-collector NPN transistor, exceeding 25 mA Absolute Maximum sink current.';
        } else if (sinkMa > 20.0) {
          warn = 'Sink current ' + sinkMa.toFixed(1) + ' mA is above the 20 mA recommended continuous rating; use a 4.7 kΩ to 10 kΩ pull-up.';
        } else if (!triggered) {
          warn = 'Peak South flux ' + fluxMt + ' mT is below typical operate point B_OP (20 mT / 200 G): switch never latches LOW. Reduce air gap or flip magnet to South pole.';
        } else if (pullupK > 50) {
          warn = 'Weak pull-up (' + pullupK.toFixed(0) + ' kΩ) slows rising-edge RC recharge and increases noise pickup on long motor cables.';
        }

        // Visual window: 100 ms -> cycles shown = freqHz * 0.10 (clamped for clarity)
        var winMs = 100;
        var cycles = clamp(freqHz * (winMs / 1000), 0, 12);
        var fluxDuty = clamp((fluxMt - bRp) / 90, 0.12, 0.42);

        // Magnetic pass envelope (HIGH when South pole passes)
        var magPoints = triggered && cycles > 0
          ? buildPeriodicWave(cycles, fluxDuty, 0.12, 1, 0)
          : (triggered && rpm === 0 ? [[0, 1], [1, 1]] : [[0, 0], [1, 0]]);

        // Open-collector OUT is active-LOW (idles HIGH via R_pullup, pulls LOW when latched)
        var outPoints = triggered && cycles > 0
          ? buildPeriodicWave(cycles, fluxDuty, 0.12, 0, 0)
          : (triggered && rpm === 0 ? [[0, 0], [1, 0]] : [[0, 1], [1, 1]]);

        var timingSignals = [
          {
            name: 'B > B_OP (20mT)',
            color: '#F59E0B',
            levelLabel: triggered ? fluxMt + ' mT South' : 'No latch (<20mT)',
            points: magPoints
          },
          {
            name: 'OUT (D2 OC)',
            color: danger ? '#EF4444' : '#0EA5E9',
            levelLabel: triggered ? (rpm > 0 ? freqHz.toFixed(1) + ' Hz active-LOW' : '0.18V LATCHED') : '5.0V IDLE (PU)',
            points: outPoints
          }
        ];

        return {
          primaryReadout: triggered ? (rpm + ' RPM (' + freqHz.toFixed(1) + ' Hz)') : 'NO TRIGGER (B < B_OP)',
          secondaryReadout: 'Period = ' + (periodMs > 0 ? periodMs.toFixed(1) + ' ms' : 'Static') + ' · I_sink = ' + sinkMa.toFixed(2) + ' mA',
          metrics: [
            { label: 'Pulse Frequency', val: triggered ? freqHz.toFixed(1) + ' Hz' : '0.0 Hz', tone: triggered ? 'teal' : 'amber' },
            { label: 'South Flux Margin', val: (fluxMt - bOp >= 0 ? '+' : '') + (fluxMt - bOp) + ' mT', tone: triggered ? 'emerald' : 'amber' },
            { label: 'OC Sink Current', val: sinkMa.toFixed(2) + ' mA', tone: sinkMa > 25 ? 'coral' : (sinkMa > 20 ? 'amber' : 'cobalt') },
            { label: 'Hysteresis Band', val: '6 mT (60 G)', tone: 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'A3144 Unipolar Hall Switch & Open-Collector Tachometer Trace',
            xLabel: 'Elapsed Time (100 ms scope capture)',
            timeWindowLabel: '100 ms window',
            timingSignals: timingSignals,
            annotation: triggered
              ? 'Active-LOW falling edges at ' + freqHz.toFixed(1) + ' Hz -> ' + rpm + ' RPM (I_sink = ' + sinkMa.toFixed(2) + ' mA)'
              : 'Flux ' + fluxMt + ' mT < B_OP (20 mT): OUT stays pulled HIGH to 5V'
          },
          animState: {
            norm: clamp01(rpm / 6000),
            active: triggered,
            triggered: triggered,
            rpm: rpm,
            freqHz: freqHz,
            fluxMt: fluxMt,
            speedNorm: clamp01(rpm / 6000)
          }
        };
      },
      datasheet: {
        manufacturer: 'Allegro MicroSystems',
        docRef: 'A3144EUA Continuous-Time Unipolar Hall-Effect Switch Datasheet',
        summary: 'Rugged unipolar South-pole Hall magnetic switch with Schmitt hysteresis and open-collector NPN output for tachometers and end-stops.',
        specs: [
          { section: 'Power', param: 'Supply Voltage (VCC)', min: '4.5 V', typ: '5.0 V', max: '24 V', absMax: '28 V', decode: 'Wide supply range lets the same part work on 5 V Arduino boards or directly inside 12 V / 24 V automotive and CNC gear.' },
          { section: 'Power', param: 'Supply Current (I_CC)', min: '—', typ: '4.4 mA', max: '9.0 mA', absMax: '—', decode: 'Modest steady current draw; add a 100 nF ceramic cap near pins 1 and 2 on noisy motor housings.' },
          { section: 'Magnetic', param: 'Operate Point (B_OP, South)', min: '7.0 mT (70 G)', typ: '20 mT (200 G)', max: '35 mT (350 G)', absMax: 'Unipolar South', decode: 'A3144 responds ONLY to a South pole facing the flat branded front. North poles or sideways fields will not switch it.' },
          { section: 'Magnetic', param: 'Release Point (B_RP, South)', min: '5.0 mT (50 G)', typ: '14 mT (140 G)', max: '33 mT (330 G)', absMax: '—', decode: 'Output releases back to high-impedance only after flux drops below B_RP, lower than the turn-on threshold.' },
          { section: 'Magnetic', param: 'Built-In Hysteresis (B_HYS)', min: '2.0 mT (20 G)', typ: '5.5 mT (55 G)', max: '—', absMax: '—', decode: 'The gap between B_OP and B_RP guarantees a single clean digital edge without chatter even on slow-moving shafts.' },
          { section: 'Output', param: 'Open-Collector Sink Current', min: '—', typ: '0.5 mA (10kΩ)', max: '20 mA', absMax: '25 mA max', decode: 'Output transistor only pulls LOW. A 10 kΩ pull-up draws just 0.5 mA at 5 V — safe and crisp.' },
          { section: 'Output', param: 'Saturation Voltage (V_OUT(SAT))', min: '—', typ: '0.175 V', max: '0.4 V', absMax: '28 V off-state', decode: 'Pulls solidly below Arduino 0.8 V logic LOW ceiling even while sinking 20 mA.' },
          { section: 'Timing', param: 'Output Rise / Fall Time', min: '—', typ: '0.04 µs', max: '2.0 µs', absMax: '> 100 kHz', decode: 'Switches in microseconds, easily tracking shafts spinning past 50,000 RPM without lag.' }
        ],
        proTip: 'Attach the A3144 to Arduino D2 (INT0) with attachInterrupt(digitalPinToInterrupt(2), isr, FALLING) and time microseconds between falling edges for sub-1% RPM accuracy.',
        commonMistake: 'Leaving out the 10 kΩ pull-up resistor (and using plain INPUT instead of INPUT_PULLUP), or presenting the North pole of a neodymium magnet to the branded face so the switch never trips.'
      },
      code: {
        title: 'A3144 Interrupt-Driven RPM Tachometer',
        snippet: `const int HALL_PIN = 2; // Hardware interrupt INT0
volatile unsigned long pulseCount = 0;

void onSouthPole() {
  pulseCount++; // Triggers on active-LOW falling edge
}

void setup() {
  pinMode(HALL_PIN, INPUT_PULLUP); // Or external 10 kΩ to 5V
  attachInterrupt(digitalPinToInterrupt(HALL_PIN), onSouthPole, FALLING);
  Serial.begin(9600);
}

void loop() {
  delay(500);
  noInterrupts();
  unsigned long pulses = pulseCount;
  pulseCount = 0;
  interrupts();

  float freqHz = pulses / 0.5;
  float rpm = freqHz * 60.0; // 1 South-pole magnet on shaft
  Serial.print("Speed: ");
  Serial.print(rpm, 0);
  Serial.println(" RPM");
}`
      },
      quiz: {
        question: 'You wire an A3144 to Arduino pin D2 set to pinMode(2, INPUT) with no external pull-up resistor, and D2 floats randomly when no magnet is nearby. Which datasheet output design causes this?',
        options: [
          {
            text: 'Its analog Hall voltage sits at 2.5 V with no magnet, right inside the digital logic deadband.',
            ok: false,
            explain: 'That describes linear analog Hall sensors like the ACS712 or SS49E; the A3144 is a digital Schmitt-triggered switch.'
          },
          {
            text: 'Its open-collector NPN output can only pull the wire LOW to GND and leaves the pin floating unless a pull-up resistor lifts it to 5 V.',
            ok: true,
            explain: 'Correct. Open-collector stages act like a switch to ground; add a 10 kΩ pull-up to 5 V or enable INPUT_PULLUP.'
          },
          {
            text: 'It transmits 1-Wire serial packets that require a software library to decode.',
            ok: false,
            explain: 'The A3144 has no serial protocol — it outputs a simple active-LOW logic level.'
          }
        ]
      }
    },

    /* ========================================================================
     * 18. KY-040 Quadrature Rotary Encoder
     * ====================================================================== */
    {
      id: 'ky040',
      num: '18',
      kind: 'sensor',
      signalType: 'digital',
      domain: 'motion',
      name: 'KY-040 Quadrature Rotary Encoder',
      partNo: 'KY-040 (EC11 20-PPR Module)',
      tagline: 'Decodes infinite 360° knob rotation and CW vs CCW direction using 90° phase-shifted Gray code.',
      badge: 'Quadrature A/B',
      simLabId: null,
      theory: {
        beginner: 'Unlike a potentiometer that hits a physical stop after 270°, a rotary encoder spins forever in either direction like a car stereo volume dial. Two staggered switches inside (CLK and DT) click slightly out of sync so your Arduino can tell instantly whether you turned clockwise or counter-clockwise.',
        mechanism: 'A conductive slotted disc rotates past two mechanical wiper contacts offset by one quarter-cycle (90° electrical phase). Because only one contact changes at a time (2-bit Gray code), turning CW steps 11 -> 01 -> 00 -> 10 -> 11 (CLK leads DT by 90°), whereas turning CCW reverses to 11 -> 10 -> 00 -> 01 -> 11 (DT leads CLK by 90°). Leaf-spring contacts chatter for 1 to 5 ms per click, so state-table decoding or 0.1 µF RC debouncing prevents false double steps.',
        equation: '20 PPR = 80 quadrature states/rev (4.5°/state),   T_detent = 60,000 / (|RPM| × 20) ms',
        equationNote: 'Sampling DT on every falling edge of CLK gives 1x decoding (20 steps/rev): DT = HIGH means CW (+1), DT = LOW means CCW (-1). Full 4x Gray-code state tables track all 80 edges per revolution and naturally reject contact bounce.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V from UNO 5V rail (feeds onboard 10 kΩ pull-ups on CLK and DT)',
        interfacePin: 'D2 (CLK / INT0), D3 (DT / INT1), D4 (SW push button)',
        driverOrExternal: 'Onboard 10 kΩ pull-ups on CLK/DT; enable INPUT_PULLUP on SW (R1 often unpopulated)',
        wiringSummary: 'Connect + to 5V, GND to GND, CLK to D2, DT to D3, and SW to D4 configured with INPUT_PULLUP. For rock-solid fast turns, add 100 nF capacitors from CLK and DT to GND.',
        pins: [
          { pin: '1', name: 'CLK (A)', dir: 'Output', uno: 'D2', note: 'Quadrature Channel A; leads DT by 90° during clockwise rotation.' },
          { pin: '2', name: 'DT (B)', dir: 'Output', uno: 'D3', note: 'Quadrature Channel B; leads CLK by 90° during counter-clockwise rotation.' },
          { pin: '3', name: 'SW', dir: 'Output', uno: 'D4', note: 'Active-LOW shaft push button; use INPUT_PULLUP because many boards omit its pull-up resistor.' },
          { pin: '4', name: '+ (VCC)', dir: 'Power', uno: '5V', note: 'Pull-up voltage rail (3.3 V or 5 V compatible).' },
          { pin: '5', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Common contact ground.' }
        ],
        visualKind: 'ky040',
        wires: [
          { from: 'UNO 5V', to: 'KY-040 +', color: '#EF4444', label: '5V' },
          { from: 'UNO GND', to: 'KY-040 GND', color: '#1E293B', label: 'GND' },
          { from: 'KY-040 CLK', to: 'UNO D2', color: '#0EA5E9', label: 'CLK (A)' },
          { from: 'KY-040 DT', to: 'UNO D3', color: '#10B981', label: 'DT (B 90°)' },
          { from: 'KY-040 SW', to: 'UNO D4', color: '#F59E0B', label: 'SW' }
        ]
      },
      controls: [
        { key: 'velRpm', label: 'Knob Speed (-CCW / +CW)', min: -120, max: 120, step: 5, default: 30, unit: 'RPM' },
        { key: 'debounceMs', label: 'Debounce Filter', min: 0, max: 15, step: 0.5, default: 2.0, unit: 'ms' },
        { key: 'swPressed', label: 'Shaft Push Button', min: 0, max: 1, step: 1, default: 0, unit: 'press' }
      ],
      evaluate: function (p) {
        var velRpm = clamp(num(p && p.velRpm, 30), -120, 120);
        var debounceMs = clamp(num(p && p.debounceMs, 2.0), 0, 15);
        var swPressed = num(p && p.swPressed, 0) >= 0.5 ? 1 : 0;

        var absRpm = Math.abs(velRpm);
        var dir = velRpm > 0 ? 1 : (velRpm < 0 ? -1 : 0);
        var ppr = 20;
        var stepHz = (absRpm * ppr) / 60; // Full detents per second
        var quadHz = stepHz * 4;
        var detentMs = stepHz > 0 ? 1000 / stepHz : 0;
        var quarterMs = detentMs / 4;

        var danger = null;
        var warn = null;
        if (absRpm > 0 && debounceMs > quarterMs && quarterMs > 0) {
          danger = 'Debounce window (' + debounceMs.toFixed(1) + ' ms) exceeds 90° phase spacing (' + quarterMs.toFixed(1) + ' ms at ' + absRpm + ' RPM): Arduino misses quadrature transitions and counts backward.';
        } else if (absRpm > 0 && debounceMs < 0.5) {
          warn = 'Zero debouncing: mechanical leaf contacts chatter 1–5 ms on every click, causing phantom double-counts on simple edge interrupts.';
        } else if (absRpm > 90) {
          warn = 'High mechanical spin rate (' + absRpm + ' RPM): mechanical EC11 contacts approach their bounce-limited speed ceiling; optical encoders are preferred above 120 RPM.';
        }

        // 250 ms capture window
        var winMs = 250;
        var cycles = clamp(stepHz * (winMs / 1000), 0, 10);
        var bounceFrac = (debounceMs < 0.5 && cycles > 0) ? 0.14 : 0;

        // CW: CLK leads DT by +0.25 cycle (DT shifted right +0.25)
        // CCW: DT leads CLK by 0.25 cycle (DT shifted left -0.25 / +0.75)
        var clkPts = dir === 0
          ? [[0, 1], [1, 1]]
          : buildPeriodicWave(cycles, 0.5, 0.05, 0, bounceFrac);
        var dtShift = dir > 0 ? 0.30 : 0.80; // +0.25 or -0.25 relative to 0.05
        var dtPts = dir === 0
          ? [[0, 1], [1, 1]]
          : buildPeriodicWave(cycles, 0.5, dtShift, 0, bounceFrac);
        var swPts = swPressed ? [[0, 0], [1, 0]] : [[0, 1], [1, 1]];

        var dirLabel = dir > 0 ? 'CW (CLK leads DT +90°)' : (dir < 0 ? 'CCW (DT leads CLK +90°)' : 'STOPPED (Idle HIGH)');
        var graySeq = dir > 0 ? '11 -> 01 -> 00 -> 10' : (dir < 0 ? '11 -> 10 -> 00 -> 01' : '11 (resting detent)');

        var timingSignals = [
          {
            name: 'CLK (D2)',
            color: '#0EA5E9',
            levelLabel: dir === 0 ? '5V IDLE' : stepHz.toFixed(1) + ' Hz (Ch A)',
            points: clkPts
          },
          {
            name: 'DT (D3)',
            color: '#10B981',
            levelLabel: dir > 0 ? 'Lags 90° (CW)' : (dir < 0 ? 'Leads 90° (CCW)' : '5V IDLE'),
            points: dtPts
          },
          {
            name: 'SW (D4)',
            color: swPressed ? '#EF4444' : '#F59E0B',
            levelLabel: swPressed ? '0V PRESSED' : '5V RELEASED',
            points: swPts
          }
        ];

        return {
          primaryReadout: dirLabel,
          secondaryReadout: 'Gray Code: ' + graySeq + ' · ' + quadHz.toFixed(0) + ' edges/s (4x)',
          metrics: [
            { label: 'Detent Rate', val: stepHz.toFixed(1) + ' steps/s', tone: 'teal' },
            { label: '90° Phase Time', val: quarterMs > 0 ? quarterMs.toFixed(1) + ' ms' : '∞', tone: (absRpm > 0 && debounceMs > quarterMs) ? 'coral' : 'emerald' },
            { label: '4x Resolution', val: '80 cnt/rev (4.5°)', tone: 'cobalt' },
            { label: 'SW Button', val: swPressed ? 'LOW (Pressed)' : 'HIGH (Open)', tone: swPressed ? 'amber' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'KY-040 90° Quadrature Phase Analyzer (CLK vs DT Direction)',
            xLabel: 'Elapsed Time (250 ms logic capture)',
            timeWindowLabel: '250 ms window',
            timingSignals: timingSignals,
            annotation: dir === 0
              ? 'Both channels rest HIGH between detents; spin +/- RPM to flip 90° phase lead'
              : (dir > 0 ? 'CW: when CLK falls, DT is HIGH -> increment (+1)' : 'CCW: when CLK falls, DT is LOW -> decrement (-1)')
          },
          animState: {
            norm: clamp01((velRpm + 120) / 240),
            active: dir !== 0 || swPressed === 1,
            velRpm: velRpm,
            rpm: velRpm,
            dir: dir,
            swPressed: swPressed === 1
          }
        };
      },
      datasheet: {
        manufacturer: 'Alps / Generic EC11 KY-040 Module',
        docRef: 'EC11 Series 20-Detent Incremental Rotary Encoder Specification',
        summary: 'Mechanical 20-PPR quadrature rotary switch with 90° phase-offset Gray-code outputs and integrated momentary shaft push button.',
        specs: [
          { section: 'Power', param: 'Pull-Up Rail (+ / VCC)', min: '3.3 V', typ: '5.0 V', max: '5.5 V', absMax: '5 V / 10 mA', decode: 'The encoder itself is passive mechanical contacts; VCC simply feeds the onboard 10 kΩ pull-up resistors.' },
          { section: 'Resolution', param: 'Pulses Per Revolution (PPR)', min: '—', typ: '20 PPR', max: '80 states (4x)', absMax: '360° endless', decode: 'Each physical click completes 1 full cycle of CLK and DT (4 quadrature transitions = 4.5° per edge).' },
          { section: 'Phase', param: 'Channel A/B Phase Difference', min: '60°', typ: '90°', max: '120°', absMax: 'Gray code', decode: 'Because CLK and DT are offset by 90°, only one channel changes at a time, eliminating ambiguous transitions.' },
          { section: 'Timing', param: 'Contact Bounce Chatter (t_b)', min: '—', typ: '2 ms', max: '5 ms', absMax: 'at 60 RPM', decode: 'Metal spring contacts briefly bounce on make/break; use a 4-state Gray-code table or 100 nF filter caps for clean counts.' },
          { section: 'Electrical', param: 'Onboard Pull-Up Resistors', min: '—', typ: '10 kΩ (CLK/DT)', max: '—', absMax: 'SW often open', decode: 'Many KY-040 PCBs leave resistor pad R1 (SW pull-up) empty — always configure pinMode(SW_PIN, INPUT_PULLUP).' },
          { section: 'Mechanical', param: 'Rotational Life Rating', min: '15,000', typ: '30,000 cycles', max: '—', absMax: '—', decode: 'Designed for hand-turned user interfaces (menus, audio, CNC jog wheels), not high-speed continuous motor shafts.' },
          { section: 'Switch', param: 'Push-Button Rating (SW)', min: '—', typ: '10 mA @ 5V', max: '—', absMax: 'Active-LOW', decode: 'Pressing the knob shorts SW directly to GND; never sink high loads through the signal switch.' },
          { section: 'Speed', param: 'Max Reliable Spin Rate', min: '—', typ: '60 RPM', max: '120 RPM', absMax: 'Bounce-limited', decode: 'At 120 RPM, 90° phase edges occur every 6.25 ms — approaching mechanical contact bounce limits.' }
        ],
        proTip: 'Use a 16-entry Gray-code lookup table indexed by (prevAB << 2) | currAB inside an ISR: invalid bounce jumps map to 0 automatically, giving glitch-free counting with zero delay() calls.',
        commonMistake: 'Putting Serial.println() inside an attachInterrupt() handler or forgetting INPUT_PULLUP on SW, causing missed pulses and phantom button presses.'
      },
      code: {
        title: 'KY-040 Interrupt Quadrature Decoder with Push Reset',
        snippet: `const int CLK_PIN = 2; // INT0
const int DT_PIN  = 3;
const int SW_PIN  = 4;
volatile long encoderPos = 0;

void onClkFall() {
  // On CLK falling edge: DT HIGH = CW (+1), DT LOW = CCW (-1)
  if (digitalRead(DT_PIN) == HIGH) encoderPos++;
  else encoderPos--;
}

void setup() {
  pinMode(CLK_PIN, INPUT_PULLUP);
  pinMode(DT_PIN,  INPUT_PULLUP);
  pinMode(SW_PIN,  INPUT_PULLUP); // Required when PCB omits R1
  attachInterrupt(digitalPinToInterrupt(CLK_PIN), onClkFall, FALLING);
  Serial.begin(9600);
}

void loop() {
  static long lastPos = 0;
  long pos = encoderPos;
  if (pos != lastPos) {
    lastPos = pos;
    Serial.print("Position: ");
    Serial.println(pos);
  }
  if (digitalRead(SW_PIN) == LOW) {
    encoderPos = 0;
    Serial.println("Counter reset to 0");
    delay(250);
  }
}`
      },
      quiz: {
        question: 'On a KY-040 quadrature encoder, CLK falls from HIGH to LOW while DT is HIGH. Which way is the shaft turning, and why are two 90° offset channels needed?',
        options: [
          {
            text: 'Counter-clockwise; the second channel exists purely as a backup in case the first switch wears out.',
            ok: false,
            explain: 'Both channels are required simultaneously to resolve direction; CLK leading DT indicates clockwise rotation.'
          },
          {
            text: 'Clockwise; two channels double the supply voltage from 5 V to 10 V.',
            ok: false,
            explain: 'CLK and DT are logic signals referencing the same 5 V pull-up rail.'
          },
          {
            text: 'Clockwise (CLK leads DT by 90°); a single channel measures speed only, while two 90° offset channels encode both direction and step count.',
            ok: true,
            explain: 'Correct. Checking the level of DT at the moment CLK falls unambiguously separates clockwise from counter-clockwise motion.'
          }
        ]
      }
    },

    /* ========================================================================
     * 19. TCRT5000 Reflective IR Line/Proximity Sensor
     * ====================================================================== */
    {
      id: 'tcrt5000',
      num: '19',
      kind: 'sensor',
      signalType: 'digital',
      domain: 'optical',
      name: 'TCRT5000 Reflective IR Sensor',
      partNo: 'Vishay TCRT5000L + LM393',
      tagline: 'Distinguishes white paper from black tape at 2.5 mm using a 950 nm IR LED and LM393 comparator.',
      badge: 'IR Comparator',
      simLabId: 'nightLamp',
      theory: {
        beginner: 'This tiny twin-eye block powers almost every line-following robot. One blue-tinted eye shines invisible 950 nm infrared light downward, while the black eye measures how much bounces back. White paper reflects strongly, matte black tape absorbs it, and an onboard LM393 comparator pot turns that brightness into a crisp digital 0 or 1.',
        mechanism: 'A 950 nm GaAs infrared LED illuminates the surface while a daylight-blocking silicon NPN phototransistor sits beside it at a slight converging angle, peaking optical overlap near 2.5 mm. Reflected IR drives phototransistor collector current I_C through a 10 kΩ load resistor (pulling analog node V_AO LOW on bright reflection). The LM393 comparator compares V_AO against the trimmer potentiometer reference V_ref to drive digital output DO.',
        equation: 'V_AO = VCC − I_C(d, R) × R_L,   DO = LOW when V_AO < V_ref (reflective surface)',
        equationNote: 'Optical coupling follows a peaked curve: below 0.5 mm the emitter and detector cones no longer overlap, peak sensitivity occurs at 2.5 mm, and signal falls off rapidly beyond 12 to 15 mm.'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V from UNO 5V rail (~20 mA total including 950 nm IR LED)',
        interfacePin: 'D2 (DO LM393 comparator), A0 (optional raw AO analog node)',
        driverOrExternal: 'Onboard 100–220 Ω LED series resistor, 10 kΩ phototransistor load, LM393 + trimmer pot',
        wiringSummary: 'Wire VCC to 5V, GND to GND, and DO to Arduino D2 for fast black/white line detection. Optionally wire AO to A0 when tuning the blue trimmer pot for clean switching threshold.',
        pins: [
          { pin: '1', name: 'VCC', dir: 'Power', uno: '5V', note: '3.3 V to 5.5 V supply; feeds IR LED resistor and LM393 comparator.' },
          { pin: '2', name: 'GND', dir: 'Ground', uno: 'GND', note: 'Shared analog and comparator ground.' },
          { pin: '3', name: 'DO', dir: 'Output', uno: 'D2', note: 'Digital LM393 output: LOW on strong IR reflection (white), HIGH on dark/black line.' },
          { pin: '4', name: 'AO', dir: 'Analog Out', uno: 'A0', note: 'Raw phototransistor collector voltage (low voltage = high reflection, near 5 V = dark).' }
        ],
        visualKind: 'tcrt5000',
        wires: [
          { from: 'UNO 5V', to: 'TCRT5000 VCC', color: '#EF4444', label: '5V' },
          { from: 'UNO GND', to: 'TCRT5000 GND', color: '#1E293B', label: 'GND' },
          { from: 'TCRT5000 DO', to: 'UNO D2', color: '#10B981', label: 'DO (LM393)' },
          { from: 'TCRT5000 AO', to: 'UNO A0', color: '#F59E0B', label: 'AO (raw)' }
        ]
      },
      controls: [
        { key: 'reflectPct', label: 'Surface Reflectivity', min: 5, max: 95, step: 1, default: 82, unit: '%' },
        { key: 'distMm', label: 'Sensor Height (d)', min: 0.5, max: 20, step: 0.5, default: 2.5, unit: 'mm' },
        { key: 'threshV', label: 'LM393 Pot Threshold', min: 0.5, max: 4.5, step: 0.1, default: 2.4, unit: 'V' }
      ],
      evaluate: function (p) {
        var reflectPct = clamp(num(p && p.reflectPct, 82), 5, 95);
        var distMm = clamp(num(p && p.distMm, 2.5), 0.5, 20);
        var threshV = clamp(num(p && p.threshV, 2.4), 0.5, 4.5);

        // Vishay TCRT5000 Fig. 7 peaked optical coupling curve (peaks ~1.0 at d = 2.5 mm)
        var x = distMm / 2.5;
        var optGain = clamp((x * Math.exp(1 - x)), 0.03, 1.0);
        var icMa = 0.46 * (reflectPct / 100) * optGain; // collector current through 10 kΩ load
        var vAo = clamp(5.0 - icMa * 10.0, 0.25, 4.95);
        var isReflective = vAo < threshV; // Standard LM393 module: DO = LOW when reflective detected
        var doLevel = isReflective ? 0 : 1;

        // Also compute black-tape (10% refl) vs white-paper (85% refl) voltages at current height
        var vWhite = clamp(5.0 - 0.46 * 0.85 * optGain * 10.0, 0.25, 4.95);
        var vBlack = clamp(5.0 - 0.46 * 0.10 * optGain * 10.0, 0.25, 4.95);
        var contrastV = vBlack - vWhite;

        var danger = null;
        var warn = null;
        if (distMm > 15) {
          danger = 'Height ' + distMm.toFixed(1) + ' mm exceeds 15 mm datasheet operating range: reflected 950 nm signal collapses (contrast ' + contrastV.toFixed(2) + ' V). Mount near 2.5 mm.';
        } else if (threshV <= vWhite || threshV >= vBlack) {
          warn = 'LM393 threshold (' + threshV.toFixed(1) + ' V) sits outside the white/black voltage band (' + vWhite.toFixed(2) + ' V to ' + vBlack.toFixed(2) + ' V): DO stays stuck and cannot detect the line.';
        } else if (distMm < 1.0) {
          warn = 'Height ' + distMm.toFixed(1) + ' mm is below 1 mm: emitter and detector cones partially separate, reducing sensitivity.';
        } else if (distMm > 8.0) {
          warn = 'At ' + distMm.toFixed(1) + ' mm, optical coupling drops to ' + Math.round(optGain * 100) + '% of peak; move closer to 2.5 mm for crisp line contrast.';
        }

        // Simulate robot crossing a black tape stripe twice over 200 ms:
        // white (current reflectPct) -> black stripe (10%) -> white -> black stripe -> white
        var whiteDet = vAo < threshV;
        var blackDet = vBlack < threshV;
        var surfaceSegs = [
          [0.00, 0.24, 1], [0.24, 0.42, 0], [0.42, 0.68, 1], [0.68, 0.84, 0], [0.84, 1.00, 1]
        ];
        // Digital DO output: LOW when reflective detected, HIGH on dark line
        var doSegs = [
          [0.00, 0.24, whiteDet ? 0 : 1],
          [0.24, 0.42, blackDet ? 0 : 1],
          [0.42, 0.68, whiteDet ? 0 : 1],
          [0.68, 0.84, blackDet ? 0 : 1],
          [0.84, 1.00, whiteDet ? 0 : 1]
        ];
        var ledSegs = [
          [0.00, 0.24, whiteDet ? 1 : 0],
          [0.24, 0.42, blackDet ? 1 : 0],
          [0.42, 0.68, whiteDet ? 1 : 0],
          [0.68, 0.84, blackDet ? 1 : 0],
          [0.84, 1.00, whiteDet ? 1 : 0]
        ];

        var timingSignals = [
          {
            name: 'TRACK (W/B)',
            color: '#F59E0B',
            levelLabel: 'White / Black line',
            points: buildWave(surfaceSegs, 0)
          },
          {
            name: 'DO (D2 LM393)',
            color: danger ? '#EF4444' : '#0EA5E9',
            levelLabel: doLevel ? 'HIGH (Dark/Line)' : 'LOW (Reflective)',
            points: buildWave(doSegs, 1)
          },
          {
            name: 'DETECT LED',
            color: '#10B981',
            levelLabel: isReflective ? 'ON (Reflect)' : 'OFF (Dark)',
            points: buildWave(ledSegs, 0)
          }
        ];

        return {
          primaryReadout: isReflective ? 'REFLECTIVE — DO LOW (0V)' : 'DARK / LINE — DO HIGH (5V)',
          secondaryReadout: 'V_AO = ' + vAo.toFixed(2) + ' V vs V_ref = ' + threshV.toFixed(1) + ' V · Gain ' + Math.round(optGain * 100) + '%',
          metrics: [
            { label: 'Analog Node V_AO', val: vAo.toFixed(2) + ' V', tone: 'teal' },
            { label: 'Photocurrent I_C', val: (icMa * 1000).toFixed(0) + ' µA', tone: 'cobalt' },
            { label: 'Optical Coupling', val: Math.round(optGain * 100) + '%', tone: distMm > 15 ? 'coral' : (optGain < 0.45 ? 'amber' : 'emerald') },
            { label: 'W/B Swing', val: contrastV.toFixed(2) + ' V', tone: contrastV < 0.8 ? 'coral' : (threshV <= vWhite || threshV >= vBlack ? 'amber' : 'violet') }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'TCRT5000 + LM393 Comparator Line-Scan Logic Output',
            xLabel: 'Robot Sweeping Across White Paper & Black Tape Stripes',
            timeWindowLabel: '200 ms scan',
            timingSignals: timingSignals,
            annotation: 'V_AO = ' + vAo.toFixed(2) + ' V (' + reflectPct + '% refl @ ' + distMm.toFixed(1) + ' mm) vs Pot V_ref = ' + threshV.toFixed(1) + ' V'
          },
          animState: {
            norm: clamp01(reflectPct / 100),
            active: isReflective,
            detected: isReflective,
            reflectPct: reflectPct,
            distMm: distMm,
            vAo: vAo,
            threshV: threshV
          }
        };
      },
      datasheet: {
        manufacturer: 'Vishay Semiconductors',
        docRef: 'TCRT5000 / TCRT5000L Reflective Optical Sensor (Doc 83760 Rev 1.8)',
        summary: 'Compact 950 nm IR emitter and daylight-filtered phototransistor pair optimized for 2.5 mm line tracking, paper sensing, and encoder discs.',
        specs: [
          { section: 'Emitter', param: 'IR LED Peak Wavelength (λ_p)', min: '—', typ: '950 nm', max: '—', absMax: 'Daylight filter', decode: 'Matches the black phototransistor optical blocking dye so visible indoor room lamps cause minimal interference.' },
          { section: 'Emitter', param: 'IR LED Forward Voltage (V_F)', min: '—', typ: '1.25 V', max: '1.5 V', absMax: '60 mA I_F max', decode: 'Never connect a bare TCRT5000 IR LED straight to 5V — use a 150–220 Ω series resistor to hold I_F near 17–25 mA.' },
          { section: 'Detector', param: 'Collector Current (I_C @ 2.5 mm)', min: '0.5 mA', typ: '1.0 mA', max: '—', absMax: '100 mA I_C max', decode: 'Specified against a Kodak 90% white card at 2.5 mm with I_F = 10 mA; matte black tape drops I_C below 50 µA.' },
          { section: 'Detector', param: 'Dark Current (I_CEO)', min: '—', typ: '10 nA', max: '200 nA', absMax: '70 V V_CEO', decode: 'Tiny leakage in total darkness ensures V_AO pulls cleanly up toward 5 V over non-reflective gaps.' },
          { section: 'Optics', param: 'Peak Operating Distance (d)', min: '0.2 mm', typ: '2.5 mm', max: '15 mm', absMax: 'Best 2–4 mm', decode: 'Coupling peaks sharply around 2.5 mm; mounting the robot chassis too high kills white-vs-black contrast.' },
          { section: 'Comparator', param: 'LM393 Breakout Supply (VCC)', min: '3.3 V', typ: '5.0 V', max: '5.5 V', absMax: '36 V LM393 IC', decode: 'The LM393 converts analog V_AO into a snap-action digital rail whose trip point is tuned with the blue trimmer pot.' },
          { section: 'Timing', param: 'Phototransistor Rise / Fall Time', min: '—', typ: '15 µs', max: '—', absMax: '~20 kHz max', decode: 'Fast enough to count black/white optical encoder wheel stripes on spinning robot shafts.' },
          { section: 'Power', param: 'Total Package Power Dissipation', min: '—', typ: '—', max: '200 mW', absMax: '200 mW @ 25°C', decode: 'Running the IR LED around 15–20 mA keeps dissipation under 30 mW and prevents LED brightness drift.' }
        ],
        proTip: 'Check glossy black electrical tape under IR: some shiny vinyl tapes reflect 950 nm light almost like white paper. Matte black masking tape or laser-printed toner gives far higher IR contrast.',
        commonMistake: 'Mounting TCRT5000 modules 20–30 mm off the floor like an ultrasonic sensor, or expecting DO to go HIGH on white paper (most LM393 breakouts output LOW on white and HIGH on dark black lines).'
      },
      code: {
        title: 'TCRT5000 Dual-Output Line & Calibration Monitor',
        snippet: `const int DO_PIN = 2;  // LM393 digital comparator output
const int AO_PIN = A0; // Raw analog phototransistor node

void setup() {
  pinMode(DO_PIN, INPUT);
  Serial.begin(9600);
}

void loop() {
  int digitalLine = digitalRead(DO_PIN); // HIGH = dark/black line
  float vAo = analogRead(AO_PIN) * (5.0 / 1023.0);

  Serial.print("V_AO: ");
  Serial.print(vAo, 2);
  Serial.print(" V | Surface: ");
  Serial.println(digitalLine == HIGH ? "BLACK LINE (DO=HIGH)" : "WHITE FLOOR (DO=LOW)");
  delay(80);
}`
      },
      quiz: {
        question: 'According to the Vishay TCRT5000 datasheet, at what mounting distance from a track does reflected collector current peak, and what happens if you mount it 25 mm high?',
        options: [
          {
            text: 'Sensitivity peaks at 2.5 mm (0.2–15 mm range); at 25 mm the IR beam diverges too much for reliable white-vs-black contrast.',
            ok: true,
            explain: 'Correct. TCRT5000 is a short-range reflective coupler peaking near 2.5 mm; mounting it 25 mm away loses optical overlap.'
          },
          {
            text: 'Sensitivity peaks at 25 mm, so mounting it 2.5 mm from the floor saturates the IR LED permanently.',
            ok: false,
            explain: 'The Vishay Fig. 7 coupling curve peaks squarely around 2.5 mm and drops close to zero past 15–20 mm.'
          },
          {
            text: 'Mounting height does not matter because the 950 nm LED emits a collimated laser beam.',
            ok: false,
            explain: 'TCRT5000 uses a wide-angle GaAs LED, not a laser; reflected intensity drops steeply past 10 mm.'
          }
        ]
      }
    },

    /* ========================================================================
     * 20. DS18B20 Waterproof 1-Wire Thermometer
     * ====================================================================== */
    {
      id: 'ds18b20',
      num: '20',
      kind: 'sensor',
      signalType: 'onewire',
      domain: 'thermal',
      name: 'DS18B20 Waterproof 1-Wire Probe',
      partNo: 'Analog Devices DS18B20+',
      tagline: 'Measures -55 to +125 °C over a multi-drop 1-Wire bus with unique 64-bit ROM serial IDs.',
      badge: '1-Wire 64-bit ROM',
      simLabId: 'tempFan',
      theory: {
        beginner: 'Sealed inside a stainless steel probe, the DS18B20 measures liquids and harsh outdoor temperatures cleanly in degrees Celsius without any analog noise. Better yet, every single chip is laser-etched with its own 64-bit serial number so you can wire ten waterproof probes onto ONE Arduino pin using one 4.7 kΩ pull-up resistor.',
        mechanism: 'Two internal silicon oscillators — one temperature-stable and one temperature-sensitive — gate a digital counter to measure temperature directly without an external ADC. The result is stored in a CRC-protected 9-byte scratchpad as a signed 16-bit fixed-point number (0.0625 °C per LSB at 12-bit default). Master Reset (480 µs LOW) and 60 µs open-drain time slots communicate over Maxim 1-Wire using the chip unique 64-bit ROM address (family code 0x28).',
        equation: 'T (°C) = raw_int16 × 0.0625,   t_conv = 93.75 ms × 2^(res − 9)  (9..12 bit)',
        equationNote: 'Higher bit resolution doubles conversion time each step: 9-bit = 0.5 °C (93.75 ms), 10-bit = 0.25 °C (187.5 ms), 11-bit = 0.125 °C (375 ms), 12-bit = 0.0625 °C (750 ms).'
      },
      circuit: {
        board: 'Arduino UNO R3',
        supply: '5V from UNO 5V rail (red wire; 3.0–5.5 V operating range)',
        interfacePin: 'D2 (DQ 1-Wire multi-drop open-drain bus — yellow wire)',
        driverOrExternal: 'MANDATORY 4.7 kΩ pull-up resistor between DQ (D2) and 5V (shared by all probes on bus)',
        wiringSummary: 'Connect red wire (VDD) to 5V, black wire (GND) to GND, and yellow wire (DQ) to Arduino D2 with a single 4.7 kΩ pull-up resistor bridging D2 to 5V. Additional probes wire in parallel to the same three rails.',
        pins: [
          { pin: '1', name: 'GND (Black)', dir: 'Ground', uno: 'GND', note: 'Common 1-Wire return ground.' },
          { pin: '2', name: 'DQ (Yellow)', dir: 'Bidirectional', uno: 'D2', note: 'Open-drain 1-Wire bus; requires one 4.7 kΩ pull-up to 5V per bus (4 mA max sink).' },
          { pin: '3', name: 'VDD (Red)', dir: 'Power', uno: '5V', note: '3.0 to 5.5 V DC supply (external power recommended over parasite mode for > 85 °C or long cables).' }
        ],
        visualKind: 'ds18b20',
        wires: [
          { from: 'UNO 5V', to: 'DS18B20 Red (VDD)', color: '#EF4444', label: '5V (Red)' },
          { from: 'UNO GND', to: 'DS18B20 Black (GND)', color: '#1E293B', label: 'GND (Black)' },
          { from: 'UNO D2', to: 'DS18B20 Yellow (DQ)', color: '#F59E0B', label: 'DQ + 4.7kΩ PU' }
        ]
      },
      controls: [
        { key: 'tempC', label: 'Probe Temperature', min: -60, max: 135, step: 0.5, default: 26.5, unit: '°C' },
        { key: 'resBits', label: 'Resolution Mode', min: 9, max: 12, step: 1, default: 12, unit: 'bit' },
        { key: 'pullupK', label: 'DQ Pull-Up Resistor', min: 0.5, max: 22, step: 0.5, default: 4.7, unit: 'kΩ' }
      ],
      evaluate: function (p) {
        var tempC = clamp(num(p && p.tempC, 26.5), -60, 135);
        var resBits = Math.round(clamp(num(p && p.resBits, 12), 9, 12));
        var pullupK = clamp(num(p && p.pullupK, 4.7), 0.5, 22);

        var resIndex = resBits - 9; // 0..3
        var stepC = 0.5 / Math.pow(2, resIndex); // 0.5, 0.25, 0.125, 0.0625
        var convMs = 93.75 * Math.pow(2, resIndex); // 93.75, 187.5, 375, 750
        var quantTempC = Math.round(clamp(tempC, -55, 125) / stepC) * stepC;
        var rawInt16 = Math.round(quantTempC * 16); // Always scaled 1/16 °C with lower unused bits masked
        var maskClear = (1 << (12 - resBits)) - 1;
        rawInt16 = rawInt16 & (~maskClear);
        var rawU16 = (rawInt16 & 0xFFFF) >>> 0;

        var sinkMa = 5.0 / pullupK;
        var tempOutOfSpec = tempC < -55 || tempC > 125;
        var cableWarn = tempC > 85 && tempC <= 125;
        var pullupTooStiff = sinkMa > 4.0; // Exceeds 4 mA I_OL at V_OL <= 0.4 V
        var pullupTooWeak = pullupK > 10.0;

        var danger = null;
        var warn = null;
        if (tempOutOfSpec) {
          danger = 'Temperature ' + tempC.toFixed(1) + ' °C exceeds the -55 to +125 °C datasheet limit: silicon junction reliability and accuracy fail.';
        } else if (pullupTooStiff) {
          danger = 'Pull-up ' + pullupK.toFixed(1) + ' kΩ forces ' + sinkMa.toFixed(1) + ' mA into DQ (> 4.0 mA I_OL spec): V_OL rises above 0.4 V and breaks 1-Wire LOW slots. Use 4.7 kΩ.';
        } else if (cableWarn) {
          warn = 'Probe exceeds +85 °C: bare DS18B20 silicon works up to +125 °C (±2 °C), but standard waterproof PVC cable jackets soften above 85–100 °C — use silicone/PTFE wire.';
        } else if (pullupTooWeak) {
          warn = 'Weak pull-up (' + pullupK.toFixed(1) + ' kΩ) slows bus rise time on long waterproof cables and causes CRC failures during 15 µs read slots. Standard value is 4.7 kΩ.';
        }

        // Channel 1: 1-Wire Reset (480µs LOW) + Presence + 12-bit quantized temperature slots (LSB-first 1-Wire style)
        var dqSegs = [];
        dqSegs.push([0.00, 0.04, 1]);
        dqSegs.push([0.04, 0.16, 0]); // Master 480 µs Reset LOW
        dqSegs.push([0.16, 0.19, 1]); // Pull-up release
        dqSegs.push([0.19, 0.25, 0]); // Sensor Presence pulse LOW
        dqSegs.push([0.25, 0.29, 1]);

        var bits12 = intToBits(rawU16 & 0x0FFF, 12);
        var cursor = 0.29;
        var slotW = (0.96 - cursor) / bits12.length;
        for (var i = 0; i < bits12.length; i++) {
          // 1-Wire: Write/Read '1' = short LOW pulse; '0' = long LOW pulse
          var lowW = bits12[i] ? slotW * 0.22 : slotW * 0.72;
          dqSegs.push([cursor, cursor + lowW, 0]);
          dqSegs.push([cursor + lowW, cursor + slotW, 1]);
          cursor += slotW;
        }
        dqSegs.push([cursor, 1.0, 1]);

        // Channel 2: Conversion busy window scaled across an 800 ms window (93.75..750 ms)
        var busyEnd = clamp(0.06 + (convMs / 800) * 0.88, 0.14, 0.94);
        var busySegs = [[0.06, busyEnd, 1]];

        var timingSignals = [
          {
            name: 'DQ (D2 1-Wire)',
            color: danger ? '#EF4444' : '#F59E0B',
            levelLabel: 'RST · PRES · ' + toHex(rawU16, 4),
            points: buildWave(dqSegs, 1)
          },
          {
            name: 'CONV BUSY',
            color: '#0EA5E9',
            levelLabel: convMs.toFixed(convMs % 1 === 0 ? 0 : 2) + ' ms (' + resBits + '-bit)',
            points: buildWave(busySegs, 0)
          }
        ];

        return {
          primaryReadout: quantTempC.toFixed(resBits >= 11 ? 3 : 2) + ' °C',
          secondaryReadout: resBits + '-bit step = ' + stepC + ' °C · Max Conv = ' + convMs.toFixed(2) + ' ms · Word ' + toHex(rawU16, 4),
          metrics: [
            { label: 'Conversion Time', val: convMs.toFixed(convMs % 1 === 0 ? 0 : 2) + ' ms', tone: resBits === 12 ? 'teal' : 'emerald' },
            { label: 'LSB Step Size', val: stepC + ' °C', tone: 'cobalt' },
            { label: 'DQ Sink Current', val: sinkMa.toFixed(2) + ' mA', tone: pullupTooStiff ? 'coral' : (pullupTooWeak ? 'amber' : 'emerald') },
            { label: '16-Bit Scratchpad', val: toHex(rawU16, 4), tone: tempOutOfSpec ? 'coral' : 'violet' }
          ],
          danger: danger,
          warn: warn,
          graphType: 'timing',
          graphMeta: {
            title: 'DS18B20 1-Wire Reset/Slot Frame & Resolution Conversion Trade-Off',
            xLabel: '1-Wire Bus Protocol (Top) & 800 ms Conversion Window (Bottom)',
            timeWindowLabel: '800 ms conv scale',
            timingSignals: timingSignals,
            annotation: resBits + '-bit mode -> ' + stepC + ' °C step in ' + convMs.toFixed(2) + ' ms (ROM family 0x28, R_pu = ' + pullupK.toFixed(1) + ' kΩ)'
          },
          animState: {
            norm: clamp01((tempC + 55) / 180),
            active: !danger,
            tempC: tempC,
            resBits: resBits,
            convMs: convMs
          }
        };
      },
      datasheet: {
        manufacturer: 'Analog Devices / Maxim Integrated',
        docRef: 'DS18B20 Rev 6 — Programmable Resolution 1-Wire Digital Thermometer',
        summary: 'Factory-calibrated multi-drop 1-Wire digital thermometer with unique 64-bit ROM address, CRC check, and selectable 9 to 12 bit resolution.',
        specs: [
          { section: 'Power', param: 'Supply Voltage (VDD)', min: '3.0 V', typ: '5.0 V', max: '5.5 V', absMax: '6.0 V', decode: 'Supports external 3-wire power (most reliable) or 2-wire parasite power stolen from the DQ line.' },
          { section: 'Power', param: 'Active / Standby Current & I_OL', min: '750 nA stby', typ: '1.0 mA', max: '1.5 mA', absMax: '4 mA DQ sink', decode: 'The DQ open-drain pin guarantees V_OL <= 0.4 V only up to 4 mA sink — why a pull-up below ~1.2 kΩ breaks communication.' },
          { section: 'Sensing', param: 'Temperature Range (T)', min: '-55 °C', typ: '—', max: '+125 °C', absMax: 'PVC jacket <=85°C', decode: 'The steel tip handles boiling water (+100 °C), but standard black PVC leads soften above 85 °C unless ordered with silicone cable.' },
          { section: 'Accuracy', param: 'Error (-10 °C to +85 °C)', min: '-0.5 °C', typ: '±0.2 °C', max: '+0.5 °C', absMax: '±2.0 °C full span', decode: 'Guaranteed ±0.5 °C accuracy across everyday temperatures with zero user calibration.' },
          { section: 'Resolution', param: 'Programmable Precision', min: '9 bit (0.5°C)', typ: '12 bit (0.0625°C)', max: '12 bit', absMax: '16-bit signed', decode: 'Boots at 12-bit default; lowering to 9 or 10 bits speeds up control loops by 4x to 8x.' },
          { section: 'Timing', param: 'Conversion Time (t_conv)', min: '93.75 ms (9b)', typ: '750 ms (12b)', max: '750 ms', absMax: '187.5ms @ 10b', decode: 'Every added bit doubles ADC integration time: 9b=93.75 ms, 10b=187.5 ms, 11b=375 ms, 12b=750 ms.' },
          { section: 'Bus', param: 'Pull-Up Resistor & 64-Bit ROM', min: '2.2 kΩ', typ: '4.7 kΩ', max: '10 kΩ', absMax: 'Family 0x28', decode: 'One shared 4.7 kΩ pull-up serves the whole bus. On cables longer than 10 m, lowering R_pu to 2.2 kΩ sharpens rising edges.' },
          { section: 'Protocol', param: 'Reset Pulse & Bit Slots', min: '480 µs RST', typ: '60 µs slots', max: '—', absMax: '8-bit CRC', decode: 'Every scratchpad read includes a hardware 8-bit CRC; reading -127.0 °C means open wire, while +85.0 °C means conversion was not started.' }
        ],
        proTip: 'Call sensors.setWaitForConversion(false) in DallasTemperature so requestTemperatures() returns instantly and your Arduino stays responsive during the 750 ms conversion window.',
        commonMistake: 'Seeing +85.0 °C forever (power-on scratchpad default when a read happens before conversion finishes) or -127.0 °C (missing 4.7 kΩ pull-up resistor or swapped DQ/GND wires).'
      },
      code: {
        title: 'DS18B20 1-Wire Probe with Configurable Resolution',
        snippet: `#include <OneWire.h>
#include <DallasTemperature.h>

const int ONE_WIRE_BUS = 2; // Requires 4.7 kΩ pull-up to 5V
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

void setup() {
  Serial.begin(9600);
  sensors.begin();
  sensors.setResolution(10); // 10-bit: 0.25 C step, 187.5 ms conversion
}

void loop() {
  sensors.requestTemperatures(); // Sends 0x44 Convert T to all probes
  float tempC = sensors.getTempCByIndex(0);

  if (tempC == DEVICE_DISCONNECTED_C) {
    Serial.println("Error (-127 C): Check 4.7 kΩ pull-up and DQ wire!");
  } else {
    Serial.print("Probe 0: ");
    Serial.print(tempC, 2);
    Serial.println(" C");
  }
  delay(500);
}`
      },
      quiz: {
        question: 'Your Arduino runs a 5 Hz (200 ms) temperature control loop using a DS18B20 at default 12-bit resolution, and readings lag or block the loop. According to the datasheet, which resolution finishes cleanly under 200 ms?',
        options: [
          {
            text: '12-bit resolution with a smaller 470 Ω pull-up resistor to make the internal ADC run 4x faster.',
            ok: false,
            explain: 'Pull-up resistance only affects bus rise time (and 470 Ω overloads the 4 mA DQ pin); conversion speed is set strictly by the 9–12 bit resolution register.'
          },
          {
            text: '10-bit resolution (0.25 °C step, 187.5 ms max conversion time) or 9-bit (93.75 ms).',
            ok: true,
            explain: 'Correct. 12-bit takes up to 750 ms and 11-bit takes 375 ms; switching to 10-bit cuts conversion to 187.5 ms.'
          },
          {
            text: '11-bit resolution (375 ms conversion time) because 1-Wire doubles speed at 5 V.',
            ok: false,
            explain: '11-bit requires up to 375 ms regardless of 3.3 V or 5 V supply, which exceeds a 200 ms loop.'
          }
        ]
      }
    }
  ];

  return {
    ITEMS: ITEMS
  };
})();
