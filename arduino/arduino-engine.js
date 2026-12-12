/* ============================================================================
 * kapushenoy.com/arduino — Virtual ATmega328P Runtime & Arduino C++ Runner v2
 * Supports:
 *  - Digital I/O (D0–D13), 10-bit ADC (A0–A5), 8-bit Hardware PWM (~3,5,6,9,10,11)
 *  - Motor & Power Drivers: L298N Dual H-Bridge, A4988 Step/Dir Stepper,
 *    ULN2003 4-Phase Stepper, 5V Opto-Relay, 30A BLDC ESC, MOSFET PWM
 *  - Sensors: HC-SR04 Ultrasonic, MPU6050 6-Axis IMU, DHT22 Temp/Humidity,
 *    HC-SR501 PIR Motion, MQ-2 Smoke/Gas, LDR Light, TMP36, Potentiometer
 *  - Displays & Outputs: 16x2 Character LCD, 0.96" I2C SSD1306 OLED (text +
 *    artificial horizon!), SG90 Servo, Piezo Buzzer, RGB LED, Serial Monitor
 * ============================================================================ */

window.ArduinoEngine = (function () {
  'use strict';

  const PWM_PINS = new Set([3, 5, 6, 9, 10, 11]);

  function createBoardState() {
    return {
      running: false,
      startMs: 0,
      pinMode: new Array(20).fill('INPUT'),
      digitalOut: new Array(20).fill(0),
      digitalIn: new Array(20).fill(1),
      pwmOut: new Array(20).fill(-1),
      analogIn: new Array(6).fill(512),
      servoAngles: {},
      buzzerFreq: 0,
      buzzerPin: -1,
      // Stepper / Motor / Driver live state
      stepperSteps: 0,      // NEMA-17 (A4988) cumulative step count
      stepperDir: 1,        // +1 CW, -1 CCW
      ulnCoils: [0, 0, 0, 0], // ULN2003 IN1..IN4 active coil LEDs
      ulnAngle: 0,          // 28BYJ-48 angle (deg)
      escUs: 1000,          // 30A BLDC ESC pulse width (1000..2000 us)
      relayOn: false,
      // 16x2 LCD & 0.96" SSD1306 OLED virtual framebuffers
      lcdLines: ['Arduino UNO R3  ', 'Ready to Run... '],
      lcdCursor: { col: 0, row: 0 },
      oled: {
        title: 'SSD1306 I2C OLED',
        lines: ['Waiting for I2C...', 'SDA->A4  SCL->A5', ''],
        horizon: null // { pitch, roll } when artificial horizon mode is used
      },
      serialLog: [],
      txBlinkUntil: 0,
      // Interactive Virtual Environment Sensors
      env: {
        buttonPressed: false,
        potVal: 560,          // 0..1023
        distanceCm: 34,       // HC-SR04 (5..120 cm)
        lightPct: 72,         // LDR (0..100 %)
        tempC: 29.0,          // TMP36 / DHT22 (10..65 C)
        humidityPct: 54,      // DHT22 (20..95 %)
        pirMotion: false,     // HC-SR501 PIR
        gasPpm: 160,          // MQ-2 Smoke/Gas (50..900 ppm)
        imuPitch: 12,         // MPU6050 pitch (-45..+45 deg)
        imuRoll: -8,          // MPU6050 roll (-45..+45 deg)
        motorDir: 1           // UI switch for L298N/Stepper direction (+1, 0 brake, -1)
      },
      scope: {
        pinA: 13,
        pinB: 9,
        samplesA: new Array(120).fill(0),
        samplesB: new Array(120).fill(0),
        analogTrace: new Array(120).fill(2.5)
      },
      lastError: null
    };
  }

  /* ---------- Lightweight Arduino C++ -> Async JS Transpiler ---------- */
  function transpileSketch(code) {
    let s = String(code || '');
    s = s.replace(/^\s*#\s*include\s+[<"][^>"]+[>"]/gm, '// $&');
    s = s.replace(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/gm, 'const $1 = $2;');
    s = s.replace(/\bServo\s+([A-Za-z_]\w*)\s*;/g, 'const $1 = __createServo();');
    s = s.replace(/\bLiquidCrystal\s+([A-Za-z_]\w*)\s*\([^)]*\)\s*;/g, 'const $1 = __createLCD();');
    s = s.replace(/\bAdafruit_SSD1306\s+([A-Za-z_]\w*)(?:\s*\([^)]*\))?\s*;/g, 'const $1 = __createOLED();');
    s = s.replace(/\bvoid\s+setup\s*\(\s*\)/g, 'async function setup()');
    s = s.replace(/\bvoid\s+loop\s*\(\s*\)/g, 'async function loop()');
    s = s.replace(/\b(?:void|int|long|unsigned\s+long|float|double|bool|String)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g,
      (_, name, args) => {
        const cleanArgs = args.split(',').map(a => a.trim().replace(/^(?:const\s+)?(?:unsigned\s+)?(?:int|long|float|double|bool|char|byte|String)\s*\*?\s*/, '')).filter(Boolean).join(', ');
        return `async function ${name}(${cleanArgs}) {`;
      });
    s = s.replace(/\bconst\s+(?:unsigned\s+)?(?:int|long|float|double|bool|byte|char|String)\s+/g, 'const ');
    s = s.replace(/\b(?:unsigned\s+)?(?:int|long|float|double|bool|byte|char|String)\s+(?=[A-Za-z_])/g, 'let ');
    s = s.replace(/\bdelay\s*\(/g, 'await __delay(');
    s = s.replace(/\bdelayMicroseconds\s*\(/g, 'await __delayMicro(');
    s = s.replace(/(\d+\.\d+)f\b/g, '$1');
    return s;
  }

  function createRunner() {
    const state = createBoardState();
    let runToken = 0;
    let audioCtx = null, oscNode = null, gainNode = null, soundEnabled = false;

    function updateAudio(freq) {
      if (!soundEnabled || !state.running || freq <= 20) {
        if (gainNode && audioCtx) {
          try { gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015); } catch (_) {}
        }
        return;
      }
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          audioCtx = new AC();
          oscNode = audioCtx.createOscillator();
          gainNode = audioCtx.createGain();
          oscNode.type = 'square';
          gainNode.gain.value = 0;
          oscNode.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          oscNode.start();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        oscNode.frequency.setTargetAtTime(Math.min(4000, Math.max(80, freq)), audioCtx.currentTime, 0.01);
        gainNode.gain.setTargetAtTime(0.032, audioCtx.currentTime, 0.015);
      } catch (_) {}
    }

    function stop() {
      runToken++;
      state.running = false;
      state.buzzerFreq = 0;
      updateAudio(0);
    }

    function resetBoard() {
      stop();
      const envKeep = { ...state.env };
      const scopeKeep = { pinA: state.scope.pinA, pinB: state.scope.pinB };
      const fresh = createBoardState();
      Object.assign(state, fresh);
      state.env = envKeep;
      state.scope.pinA = scopeKeep.pinA;
      state.scope.pinB = scopeKeep.pinB;
    }

    function sampleScope() {
      const getPinV = (pin) => {
        if (pin < 0 || pin >= 20) return 0;
        if (state.pwmOut[pin] >= 0) {
          const duty = state.pwmOut[pin] / 255;
          const phase = ((performance.now() * 0.012) % 1);
          return phase < duty ? 5.0 : 0.0;
        }
        return state.digitalOut[pin] ? 5.0 : 0.0;
      };
      state.scope.samplesA.push(getPinV(state.scope.pinA));
      if (state.scope.samplesA.length > 120) state.scope.samplesA.shift();
      state.scope.samplesB.push(getPinV(state.scope.pinB));
      if (state.scope.samplesB.length > 120) state.scope.samplesB.shift();
      state.scope.analogTrace.push((state.env.potVal / 1023) * 5.0);
      if (state.scope.analogTrace.length > 120) state.scope.analogTrace.shift();
    }

    async function runSketch(code, onSerial, onError) {
      resetBoard();
      const myToken = ++runToken;
      state.running = true;
      state.startMs = performance.now();
      state.lastError = null;

      const HIGH = 1, LOW = 0;
      const INPUT = 'INPUT', OUTPUT = 'OUTPUT', INPUT_PULLUP = 'INPUT_PULLUP';
      const LED_BUILTIN = 13;
      const A0 = 14, A1 = 15, A2 = 16, A3 = 17, A4 = 18, A5 = 19;

      const checkAbort = () => {
        if (myToken !== runToken || !state.running) throw new Error('__SIM_STOPPED__');
      };

      const __delay = (ms) => new Promise((resolve, reject) => {
        const wait = Math.max(8, Math.min(4000, Number(ms) || 10));
        setTimeout(() => {
          if (myToken !== runToken || !state.running) reject(new Error('__SIM_STOPPED__'));
          else resolve();
        }, wait);
      });
      const __delayMicro = () => __delay(8);

      const millis = () => Math.round(performance.now() - state.startMs);
      const pinMode = (pin, mode) => { const p = Number(pin); if (p >= 0 && p < 20) state.pinMode[p] = mode; };

      const digitalWrite = (pin, val) => {
        const p = Number(pin);
        if (p < 0 || p >= 20) return;
        const prev = state.digitalOut[p];
        const next = val ? 1 : 0;
        state.pwmOut[p] = -1;
        state.digitalOut[p] = next;

        // Track A4988 STEP rising edge on Pin 3 (DIR on Pin 2)
        if (p === 2) state.stepperDir = next ? 1 : -1;
        if (p === 3 && prev === 0 && next === 1) {
          state.stepperSteps += state.stepperDir;
        }
        // Track ULN2003 4-phase coils on Pins 8, 9, 10, 11
        if (p >= 8 && p <= 11) {
          state.ulnCoils[p - 8] = next;
          if (next === 1) state.ulnAngle = (state.ulnAngle + (state.env.motorDir >= 0 ? 15 : -15) + 360) % 360;
        }
        // Track 5V Relay on Pin 7
        if (p === 7) state.relayOn = next === 1;
      };

      const digitalRead = (pin) => {
        const p = Number(pin);
        if (p === 2) {
          if (state.pinMode[p] === INPUT_PULLUP) return state.env.buttonPressed ? 0 : 1;
          return state.env.buttonPressed ? 1 : 0;
        }
        if (p === 4) return state.env.pirMotion ? 1 : 0;
        if (p === 5) return state.env.motorDir >= 0 ? 1 : 0;
        return state.digitalIn[p] || 0;
      };

      const analogWrite = (pin, val) => {
        const p = Number(pin);
        if (p >= 0 && p < 20) {
          const clamped = Math.max(0, Math.min(255, Math.round(Number(val) || 0)));
          state.pwmOut[p] = clamped;
          state.digitalOut[p] = clamped > 127 ? 1 : 0;
        }
      };

      const analogRead = (pin) => {
        const p = Number(pin);
        const idx = p >= 14 ? p - 14 : p;
        if (idx === 0) return Math.round(state.env.potVal);
        if (idx === 1) return Math.round((state.env.lightPct / 100) * 1023);
        if (idx === 2) {
          const v = 0.5 + 0.01 * state.env.tempC;
          return Math.max(0, Math.min(1023, Math.round((v / 5.0) * 1023)));
        }
        if (idx === 3) return Math.round(((state.env.gasPpm - 50) / 850) * 1023);
        return state.analogIn[idx] || 0;
      };

      const map = (x, inMin, inMax, outMin, outMax) => (inMax === inMin ? outMin : Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin));
      const constrain = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
      const abs = Math.abs, min = Math.min, max = Math.max, round = Math.round, sin = Math.sin, cos = Math.cos;

      // Sensor helpers for clean readable Arduino sketches
      const pulseIn = () => Math.round((state.env.distanceCm * 2) / 0.0343);
      const readUltrasonicCm = () => Number(state.env.distanceCm.toFixed(1));
      const readTempC = () => Number(state.env.tempC.toFixed(1));
      const readHumidity = () => Math.round(state.env.humidityPct);
      const readLightPct = () => Math.round(state.env.lightPct);
      const readGasPpm = () => Math.round(state.env.gasPpm);
      const readPitchDeg = () => Math.round(state.env.imuPitch);
      const readRollDeg = () => Math.round(state.env.imuRoll);
      const readMotorDir = () => state.env.motorDir;
      const readPIR = () => state.env.pirMotion ? 1 : 0;

      const tone = (pin, freq) => {
        state.buzzerPin = Number(pin);
        state.buzzerFreq = Math.max(0, Number(freq) || 0);
        updateAudio(state.buzzerFreq);
      };
      const noTone = () => { state.buzzerFreq = 0; updateAudio(0); };

      let serialLineBuf = '';
      const Serial = {
        begin(baud) { state.serialLog.push(`[Serial @ ${baud || 9600} baud]`); if (onSerial) onSerial(); },
        print(val) { state.txBlinkUntil = performance.now() + 140; serialLineBuf += String(val); },
        println(val) {
          state.txBlinkUntil = performance.now() + 140;
          const line = serialLineBuf + (val !== undefined ? String(val) : '');
          serialLineBuf = '';
          state.serialLog.push(line);
          if (state.serialLog.length > 60) state.serialLog.shift();
          if (onSerial) onSerial();
        }
      };

      const __createServo = () => {
        let attachedPin = 9;
        return {
          attach(pin) { attachedPin = Number(pin); state.servoAngles[attachedPin] = 90; },
          write(angle) {
            const a = Math.max(0, Math.min(180, Math.round(Number(angle) || 0)));
            state.servoAngles[attachedPin] = a;
            state.pwmOut[attachedPin] = Math.round(13 + (a / 180) * 20);
          },
          writeMicroseconds(us) {
            const u = Math.max(1000, Math.min(2000, Math.round(Number(us) || 1000)));
            state.escUs = u;
            state.pwmOut[attachedPin] = Math.round(((u - 1000) / 1000) * 255);
          }
        };
      };

      const __createLCD = () => ({
        begin() { state.lcdLines = ['                ', '                ']; },
        clear() { state.lcdLines = ['                ', '                ']; state.lcdCursor = { col: 0, row: 0 }; },
        setCursor(col, row) {
          state.lcdCursor.col = Math.max(0, Math.min(15, Number(col) || 0));
          state.lcdCursor.row = Math.max(0, Math.min(1, Number(row) || 0));
        },
        print(val) {
          const str = String(val);
          const r = state.lcdCursor.row;
          const line = (state.lcdLines[r] || '                ').padEnd(16, ' ');
          const c = state.lcdCursor.col;
          state.lcdLines[r] = (line.slice(0, c) + str + line.slice(c + str.length)).slice(0, 16);
          state.lcdCursor.col = Math.min(16, c + str.length);
        }
      });

      const __createOLED = () => ({
        begin() { state.oled = { title: 'OLED 128x64 I2C', lines: ['', '', ''], horizon: null }; },
        clearDisplay() { state.oled.lines = ['', '', '']; state.oled.horizon = null; },
        setTitle(t) { state.oled.title = String(t).slice(0, 20); },
        println(idx, txt) {
          const r = Math.max(0, Math.min(2, Number(idx) || 0));
          state.oled.lines[r] = String(txt).slice(0, 22);
        },
        drawHorizon(pitch, roll) { state.oled.horizon = { pitch: Number(pitch) || 0, roll: Number(roll) || 0 }; },
        display() {}
      });

      try {
        const jsBody = transpileSketch(code) + '\nreturn { setup: typeof setup === "function" ? setup : null, loop: typeof loop === "function" ? loop : null };';
        const factory = new Function(
          'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'LED_BUILTIN',
          'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
          '__delay', '__delayMicro', 'millis', 'pinMode', 'digitalWrite', 'digitalRead',
          'analogWrite', 'analogRead', 'map', 'constrain', 'abs', 'min', 'max', 'round', 'sin', 'cos',
          'pulseIn', 'readUltrasonicCm', 'readTempC', 'readHumidity', 'readLightPct',
          'readGasPpm', 'readPitchDeg', 'readRollDeg', 'readMotorDir', 'readPIR',
          'tone', 'noTone', 'Serial', '__createServo', '__createLCD', '__createOLED',
          jsBody
        );
        const fns = factory(
          HIGH, LOW, INPUT, OUTPUT, INPUT_PULLUP, LED_BUILTIN,
          A0, A1, A2, A3, A4, A5,
          __delay, __delayMicro, millis, pinMode, digitalWrite, digitalRead,
          analogWrite, analogRead, map, constrain, abs, min, max, round, sin, cos,
          pulseIn, readUltrasonicCm, readTempC, readHumidity, readLightPct,
          readGasPpm, readPitchDeg, readRollDeg, readMotorDir, readPIR,
          tone, noTone, Serial, __createServo, __createLCD, __createOLED
        );

        if (fns.setup) await fns.setup();
        checkAbort();
        while (myToken === runToken && state.running) {
          if (fns.loop) await fns.loop();
          checkAbort();
          await __delay(35);
        }
      } catch (err) {
        if (err && err.message === '__SIM_STOPPED__') return;
        state.running = false;
        state.lastError = err ? String(err.message || err) : 'Sketch compile error';
        updateAudio(0);
        if (onError) onError(state.lastError);
      }
    }

    return {
      state, runSketch, stop, resetBoard, sampleScope,
      setSound(on) { soundEnabled = !!on; if (!soundEnabled) updateAudio(0); },
      isSoundOn() { return soundEnabled; },
      PWM_PINS
    };
  }

  return { createRunner, PWM_PINS };
})();
