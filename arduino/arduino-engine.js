/* ============================================================================
 * kapushenoy.com/arduino — Virtual ATmega328P Runtime & Arduino C++ Runner
 * Safely transpiles & executes student-edited Arduino C++ sketches live in the
 * browser with cooperative async delay(), real pin registers (D0-D13, A0-A5),
 * PWM duty cycles, Servo angles, 16x2 LCD buffer, Piezo Tone, & Serial Monitor!
 * ============================================================================ */

window.ArduinoEngine = (function () {
  'use strict';

  const PWM_PINS = new Set([3, 5, 6, 9, 10, 11]);

  function createBoardState() {
    return {
      running: false,
      startMs: 0,
      simMs: 0,
      pinMode: new Array(20).fill('INPUT'),   // 0..13 digital, 14..19 = A0..A5
      digitalOut: new Array(20).fill(0),      // 0 or 1
      digitalIn: new Array(20).fill(1),       // default HIGH for INPUT_PULLUP
      pwmOut: new Array(20).fill(-1),         // -1 = digital mode, 0..255 = PWM
      analogIn: new Array(6).fill(512),       // A0..A5 (0..1023)
      servoAngles: {},                        // pin -> 0..180 deg
      buzzerFreq: 0,
      buzzerPin: -1,
      lcdLines: ['Arduino UNO R3  ', 'Ready to Run... '],
      lcdCursor: { col: 0, row: 0 },
      serialLog: [],
      txBlinkUntil: 0,
      rxBlinkUntil: 0,
      // Live virtual environment sensor states (interactive on canvas & sliders!)
      env: {
        buttonPressed: false,
        potVal: 512,        // 0..1023
        pot2Val: 420,       // secondary knob / vibration amplitude
        distanceCm: 34,     // HC-SR04 obstacle distance (4..150 cm)
        lightPct: 72,       // LDR ambient light (0=dark .. 100=bright)
        tempC: 28.5         // TMP36 ambient temp (10..70 C)
      },
      // Rolling oscilloscope samples for active signal pins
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
    // Strip C++ #include headers (Servo, LiquidCrystal are injected natively)
    s = s.replace(/^\s*#\s*include\s+[<"][^>"]+[>"]/gm, '// $&');
    // Convert #define NAME VAL -> const NAME = VAL;
    s = s.replace(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/gm, 'const $1 = $2;');
    // Convert Servo myServo; -> const myServo = __createServo();
    s = s.replace(/\bServo\s+([A-Za-z_]\w*)\s*;/g, 'const $1 = __createServo();');
    // Convert LiquidCrystal lcd(...); -> const lcd = __createLCD();
    s = s.replace(/\bLiquidCrystal\s+([A-Za-z_]\w*)\s*\([^)]*\)\s*;/g, 'const $1 = __createLCD();');
    // Convert void setup() / void loop() -> async function setup/loop
    s = s.replace(/\bvoid\s+setup\s*\(\s*\)/g, 'async function setup()');
    s = s.replace(/\bvoid\s+loop\s*\(\s*\)/g, 'async function loop()');
    // Convert other C++ helper functions: void/int/float/bool/long fn(args) {
    s = s.replace(/\b(?:void|int|long|unsigned\s+long|float|double|bool|String)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g,
      (_, name, args) => {
        const cleanArgs = args.split(',').map(a => a.trim().replace(/^(?:const\s+)?(?:unsigned\s+)?(?:int|long|float|double|bool|char|byte|String)\s*\*?\s*/, '')).filter(Boolean).join(', ');
        return `async function ${name}(${cleanArgs}) {`;
      });
    // Convert typed variable declarations (const int, int, float, long, bool, byte, String)
    s = s.replace(/\bconst\s+(?:unsigned\s+)?(?:int|long|float|double|bool|byte|char|String)\s+/g, 'const ');
    s = s.replace(/\b(?:unsigned\s+)?(?:int|long|float|double|bool|byte|char|String)\s+(?=[A-Za-z_])/g, 'let ');
    // Make delay(...) and custom helper calls awaitable
    s = s.replace(/\bdelay\s*\(/g, 'await __delay(');
    s = s.replace(/\bdelayMicroseconds\s*\(/g, 'await __delayMicro(');
    // Clean C++ float literals like 5.0f -> 5.0
    s = s.replace(/(\d+\.\d+)f\b/g, '$1');
    return s;
  }

  /* ---------- Cooperative Virtual Arduino Runner ---------- */
  function createRunner() {
    const state = createBoardState();
    let runToken = 0;
    let audioCtx = null;
    let oscNode = null;
    let gainNode = null;
    let soundEnabled = false;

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
        gainNode.gain.setTargetAtTime(0.035, audioCtx.currentTime, 0.015);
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
          // Synthesize crisp PWM square wave proportional to duty cycle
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
      const a0V = (state.env.potVal / 1023) * 5.0;
      state.scope.analogTrace.push(a0V);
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
      const pinMode = (pin, mode) => {
        const p = Number(pin);
        if (p >= 0 && p < 20) state.pinMode[p] = mode;
      };
      const digitalWrite = (pin, val) => {
        const p = Number(pin);
        if (p >= 0 && p < 20) {
          state.pwmOut[p] = -1;
          state.digitalOut[p] = val ? 1 : 0;
        }
      };
      const digitalRead = (pin) => {
        const p = Number(pin);
        if (p === 2 || p === 3 || p === 4 || p === 7) {
          if (state.pinMode[p] === INPUT_PULLUP) return state.env.buttonPressed ? 0 : 1;
          return state.env.buttonPressed ? 1 : 0;
        }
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
          // TMP36 formula: V = 0.5 + 0.01 * tempC -> ADC = (V / 5) * 1023
          const v = 0.5 + 0.01 * state.env.tempC;
          return Math.max(0, Math.min(1023, Math.round((v / 5.0) * 1023)));
        }
        if (idx === 3) return Math.round(state.env.pot2Val);
        return state.analogIn[idx] || 0;
      };
      const map = (x, inMin, inMax, outMin, outMax) => {
        if (inMax === inMin) return outMin;
        return Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin);
      };
      const constrain = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
      const abs = Math.abs, min = Math.min, max = Math.max, round = Math.round, sin = Math.sin, cos = Math.cos;

      // Sensor convenience helpers matching standard Arduino project patterns
      const pulseIn = () => Math.round((state.env.distanceCm * 2) / 0.0343); // HC-SR04 echo us!
      const readUltrasonicCm = () => Number(state.env.distanceCm.toFixed(1));
      const readTempC = () => Number(state.env.tempC.toFixed(1));
      const readLightPct = () => Math.round(state.env.lightPct);

      const tone = (pin, freq) => {
        state.buzzerPin = Number(pin);
        state.buzzerFreq = Math.max(0, Number(freq) || 0);
        updateAudio(state.buzzerFreq);
      };
      const noTone = () => {
        state.buzzerFreq = 0;
        updateAudio(0);
      };

      // Virtual Serial Monitor
      let serialLineBuf = '';
      const Serial = {
        begin(baud) {
          state.serialLog.push(`[Serial connected @ ${baud || 9600} baud]`);
          if (onSerial) onSerial();
        },
        print(val) {
          state.txBlinkUntil = performance.now() + 140;
          serialLineBuf += String(val);
        },
        println(val) {
          state.txBlinkUntil = performance.now() + 140;
          const line = serialLineBuf + (val !== undefined ? String(val) : '');
          serialLineBuf = '';
          state.serialLog.push(line);
          if (state.serialLog.length > 60) state.serialLog.shift();
          if (onSerial) onSerial();
        }
      };

      // Virtual Servo library
      const __createServo = () => {
        let attachedPin = 9;
        return {
          attach(pin) { attachedPin = Number(pin); state.servoAngles[attachedPin] = 90; },
          write(angle) {
            const a = Math.max(0, Math.min(180, Math.round(Number(angle) || 0)));
            state.servoAngles[attachedPin] = a;
            state.pwmOut[attachedPin] = Math.round(13 + (a / 180) * 20);
          }
        };
      };

      // Virtual 16x2 LiquidCrystal LCD library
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
          let line = (state.lcdLines[r] || '                ').padEnd(16, ' ');
          const c = state.lcdCursor.col;
          const next = (line.slice(0, c) + str + line.slice(c + str.length)).slice(0, 16);
          state.lcdLines[r] = next;
          state.lcdCursor.col = Math.min(16, c + str.length);
        }
      });

      try {
        const jsBody = transpileSketch(code) + '\nreturn { setup: typeof setup === "function" ? setup : null, loop: typeof loop === "function" ? loop : null };';
        const factory = new Function(
          'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'LED_BUILTIN',
          'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
          '__delay', '__delayMicro', 'millis', 'pinMode', 'digitalWrite', 'digitalRead',
          'analogWrite', 'analogRead', 'map', 'constrain', 'abs', 'min', 'max', 'round', 'sin', 'cos',
          'pulseIn', 'readUltrasonicCm', 'readTempC', 'readLightPct',
          'tone', 'noTone', 'Serial', '__createServo', '__createLCD',
          jsBody
        );
        const fns = factory(
          HIGH, LOW, INPUT, OUTPUT, INPUT_PULLUP, LED_BUILTIN,
          A0, A1, A2, A3, A4, A5,
          __delay, __delayMicro, millis, pinMode, digitalWrite, digitalRead,
          analogWrite, analogRead, map, constrain, abs, min, max, round, sin, cos,
          pulseIn, readUltrasonicCm, readTempC, readLightPct,
          tone, noTone, Serial, __createServo, __createLCD
        );

        if (fns.setup) await fns.setup();
        checkAbort();

        while (myToken === runToken && state.running) {
          if (fns.loop) await fns.loop();
          checkAbort();
          // Cooperative yield so tight loops without delay() never freeze the UI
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
      state,
      runSketch,
      stop,
      resetBoard,
      sampleScope,
      setSound(on) { soundEnabled = !!on; if (!soundEnabled) updateAudio(0); },
      isSoundOn() { return soundEnabled; },
      PWM_PINS
    };
  }

  return { createRunner, PWM_PINS };
})();
