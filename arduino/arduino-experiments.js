/* ============================================================================
 * kapushenoy.com/arduino — 19 Progressive Guided Arduino Experiments
 * Exports window.ArduinoExperiments:
 *  - LEVELS, EXPERIMENTS (Array[19]), EXPERIMENTS_BY_ID
 *  - getById(id), listByLevel(level), listAll()
 * Levels:
 *  - beginner (6): blink, traffic, button, potDimmer, rgbMixer, nightLamp
 *  - intermediate (6): rcTiming, ultrasonic, servo, pirRelay, uln2003, tempFan
 *  - advanced (7): mosfetBench, rcFilterScope, l298n, a4988, bldcEsc, mpuOled, iotSafety
 * ============================================================================ */

window.ArduinoExperiments = (function () {
  'use strict';

  const LEVELS = [
    {
      id: 'beginner',
      label: 'Beginner',
      order: 1,
      description: 'Foundational digital I/O, buttons, ADC, PWM, RGB mixing & LDR dividers.'
    },
    {
      id: 'intermediate',
      label: 'Intermediate',
      order: 2,
      description: 'RC time constants, ultrasonic ranging, servos, relays, unipolar steppers & MOSFETs.'
    },
    {
      id: 'advanced',
      label: 'Advanced',
      order: 3,
      description: 'Bench power/MOSFET characterization, Signal Gen + Scope RC filtering, H-Bridge, CNC stepper, BLDC ESC & I2C/IoT.'
    }
  ];

  function w(id, fromPart, fromPin, toPart, toPin, color) {
    return {
      id,
      from: { partId: fromPart, pinId: fromPin },
      to: { partId: toPart, pinId: toPin },
      color
    };
  }

  function p(id, type, label, x, y, rotation, props) {
    return {
      id,
      type,
      label,
      x,
      y,
      rotation: rotation || 0,
      props: props || {}
    };
  }

  const EXPERIMENTS = [
    /* ========================================================================
     * LEVEL 1: BEGINNER (6)
     * ======================================================================== */
    {
      id: 'blink',
      num: '01',
      level: 'beginner',
      orderInLevel: 1,
      cat: 'basic',
      name: 'Blink & External LED (Pin 13)',
      summary: 'Classic digital output: toggles Pin 13 HIGH (5V) and LOW (0V) through a 220 Ω current-limiting resistor.',
      wiringText: ['D13 → 220Ω → LED (+)', 'LED (−) → GND', 'On-board LED "L" mirrors D13'],
      parts: [
        p('r1', 'resistor', '220Ω LIMITER', 470, 210, 0, { resistanceOhm: 220 }),
        p('led1', 'led', 'D13 RED LED', 590, 210, 0, { color: 'red', vf: 2.0 })
      ],
      wires: [
        w('w1', 'uno', 'D13', 'r1', 'a', '#EF4444'),
        w('w2', 'r1', 'b', 'led1', 'anode', '#EF4444'),
        w('w3', 'led1', 'cathode', 'uno', 'GND', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D13',
          ch2Target: 'led1:anode',
          timebaseMsDiv: 100,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: [],
      code: `// Project 01: Classic Blink & External LED
const int LED_PIN = 13;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Blink started on Pin 13!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED -> ON (5.0V)");
  delay(550);

  digitalWrite(LED_PIN, LOW);
  Serial.println("LED -> OFF (0.0V)");
  delay(550);
}`
    },

    {
      id: 'traffic',
      num: '02',
      level: 'beginner',
      orderInLevel: 2,
      cat: 'basic',
      name: 'Traffic Light FSM (D11–D13)',
      summary: '3-state finite-state machine sequencing Red, Amber, and Green LEDs with 220 Ω resistors across D13, D12, and D11.',
      wiringText: ['D13 → 220Ω → Red LED', 'D12 → 220Ω → Amber LED', 'D11 → 220Ω → Green LED', 'Common Cathode → GND'],
      parts: [
        p('ledR', 'led', 'RED (D13)', 450, 175, 0, { color: 'red', vf: 2.0 }),
        p('ledY', 'led', 'AMBER (D12)', 560, 175, 0, { color: 'amber', vf: 2.1 }),
        p('ledG', 'led', 'GREEN (D11)', 670, 175, 0, { color: 'green', vf: 2.2 }),
        p('rR', 'resistor', '220Ω RED', 450, 280, 90, { resistanceOhm: 220 }),
        p('rY', 'resistor', '220Ω AMB', 560, 280, 90, { resistanceOhm: 220 }),
        p('rG', 'resistor', '220Ω GRN', 670, 280, 90, { resistanceOhm: 220 })
      ],
      wires: [
        w('w1', 'uno', 'D13', 'rR', 'b', '#EF4444'),
        w('w2', 'rR', 'a', 'ledR', 'anode', '#EF4444'),
        w('w3', 'ledR', 'cathode', 'uno', 'GND', '#1E293B'),
        w('w4', 'uno', 'D12', 'rY', 'b', '#F59E0B'),
        w('w5', 'rY', 'a', 'ledY', 'anode', '#F59E0B'),
        w('w6', 'ledY', 'cathode', 'uno', 'GND', '#1E293B'),
        w('w7', 'uno', 'D11', 'rG', 'b', '#10B981'),
        w('w8', 'rG', 'a', 'ledG', 'anode', '#10B981'),
        w('w9', 'ledG', 'cathode', 'uno', 'GND2', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D13',
          ch2Target: 'uno:D11',
          timebaseMsDiv: 200,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: [],
      code: `// Project 02: 3-LED Traffic Light Sequencer
const int RED = 13, YELLOW = 12, GREEN = 11;

void setup() {
  pinMode(RED, OUTPUT); pinMode(YELLOW, OUTPUT); pinMode(GREEN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(GREEN, HIGH); digitalWrite(YELLOW, LOW); digitalWrite(RED, LOW);
  Serial.println("STATE: GREEN (GO)");
  delay(1200);

  digitalWrite(GREEN, LOW); digitalWrite(YELLOW, HIGH);
  Serial.println("STATE: AMBER (CAUTION)");
  delay(550);

  digitalWrite(YELLOW, LOW); digitalWrite(RED, HIGH);
  Serial.println("STATE: RED (STOP)");
  delay(1100);
}`
    },

    {
      id: 'button',
      num: '03',
      level: 'beginner',
      orderInLevel: 3,
      cat: 'basic',
      name: 'Pushbutton INPUT_PULLUP + Piezo',
      summary: 'Reads a tactile pushbutton on Pin D2 using internal INPUT_PULLUP and drives a 220 Ω-protected LED (D13) + 880 Hz Piezo (D8).',
      wiringText: ['Button → D2 & GND (INPUT_PULLUP)', 'D13 → 220Ω → Status LED → GND', 'Piezo Buzzer → D8 & GND'],
      parts: [
        p('btn1', 'pushbutton', 'PUSH BUTTON (D2)', 455, 280, 0, { pressed: false, momentary: true, bindEnv: true }),
        p('r1', 'resistor', '220Ω LED', 550, 170, 0, { resistanceOhm: 220 }),
        p('led1', 'led', 'STATUS LED (D13)', 650, 170, 0, { color: 'blue', vf: 3.1 }),
        p('buz1', 'buzzer', 'PIEZO (D8)', 670, 280, 0, { passive: true, resonantHz: 880 })
      ],
      wires: [
        w('w1', 'uno', 'D2', 'btn1', 'a1', '#8B5CF6'),
        w('w2', 'btn1', 'b1', 'uno', 'GND', '#1E293B'),
        w('w3', 'uno', 'D13', 'r1', 'a', '#0284C7'),
        w('w4', 'r1', 'b', 'led1', 'anode', '#0284C7'),
        w('w5', 'led1', 'cathode', 'uno', 'GND', '#1E293B'),
        w('w6', 'uno', 'D8', 'buz1', 'pos', '#F97316'),
        w('w7', 'buz1', 'neg', 'uno', 'GND2', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D2',
          ch2Target: 'uno:D13',
          timebaseMsDiv: 50,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'falling',
          triggerLevelV: 2.5
        }
      },
      controls: ['button'],
      code: `// Project 03: Digital Input with Internal INPUT_PULLUP
const int BTN_PIN = 2, LED_PIN = 13, BUZZER = 8;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Click & hold the breadboard button!");
}

void loop() {
  if (digitalRead(BTN_PIN) == LOW) {
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER, 880);
    Serial.println("Button PRESSED -> LED ON + 880 Hz Beep");
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER);
  }
  delay(120);
}`
    },

    {
      id: 'potDimmer',
      num: '04',
      level: 'beginner',
      orderInLevel: 4,
      cat: 'basic',
      name: 'Potentiometer ADC → PWM Dimmer',
      summary: 'Reads 10-bit analog voltage on A0 (0–1023) and maps it to an 8-bit hardware PWM duty cycle (0–255) on ~D9.',
      wiringText: ['10kΩ Pot Wiper → A0', 'Pot Ends → 5V & GND', 'PWM LED → ~D9 → 220Ω → GND'],
      parts: [
        p('pot1', 'potentiometer', '10kΩ POT (A0)', 465, 270, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('r1', 'resistor', '220Ω LIMITER', 575, 180, 0, { resistanceOhm: 220 }),
        p('led1', 'led', 'PWM LED (~D9)', 675, 180, 0, { color: 'blue', vf: 3.1 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D9', 'r1', 'a', '#2563EB'),
        w('w5', 'r1', 'b', 'led1', 'anode', '#2563EB'),
        w('w6', 'led1', 'cathode', 'uno', 'GND', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D9',
          ch2Target: 'uno:A0',
          timebaseMsDiv: 1,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['pot'],
      code: `// Project 04: 10-bit ADC (A0) -> 8-bit PWM (~D9) Dimmer
const int POT_PIN = A0, LED_PIN = 9;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(POT_PIN);         // 0..1023
  int pwm = map(raw, 0, 1023, 0, 255);   // 0..255
  analogWrite(LED_PIN, pwm);

  float volts = (raw * 5.0) / 1023.0;
  Serial.println("A0=" + raw + " (" + volts.toFixed(2) + "V) -> PWM=" + pwm);
  delay(220);
}`
    },

    {
      id: 'rgbMixer',
      num: '05',
      level: 'beginner',
      orderInLevel: 5,
      cat: 'basic',
      name: 'RGB Color Mixer (3× PWM ~9,~10,~11)',
      summary: 'Blends Red, Green, and Blue channels simultaneously with 3 independent hardware PWM signals and 220 Ω channel resistors.',
      wiringText: ['Red → ~D9 → 220Ω', 'Green → ~D10 → 220Ω', 'Blue → ~D11 → 220Ω', 'Common Cathode → GND · Hue Pot → A0'],
      parts: [
        p('pot1', 'potentiometer', 'HUE KNOB (A0)', 445, 275, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('rR', 'resistor', '220Ω R', 540, 145, 0, { resistanceOhm: 220 }),
        p('rG', 'resistor', '220Ω G', 540, 205, 0, { resistanceOhm: 220 }),
        p('rB', 'resistor', '220Ω B', 540, 265, 0, { resistanceOhm: 220 }),
        p('rgb1', 'rgb_led', 'RGB LED (~9,~10,~11)', 680, 205, 0, { commonType: 'cathode' })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D9', 'rR', 'a', '#EF4444'),
        w('w5', 'rR', 'b', 'rgb1', 'r', '#EF4444'),
        w('w6', 'uno', 'D10', 'rG', 'a', '#10B981'),
        w('w7', 'rG', 'b', 'rgb1', 'g', '#10B981'),
        w('w8', 'uno', 'D11', 'rB', 'a', '#2563EB'),
        w('w9', 'rB', 'b', 'rgb1', 'b', '#2563EB'),
        w('w10', 'rgb1', 'common', 'uno', 'GND', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D9',
          ch2Target: 'uno:D10',
          timebaseMsDiv: 1,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['pot'],
      code: `// Project 05: RGB LED Spectrum Mixer (3x PWM)
const int R_PIN = 9, G_PIN = 10, B_PIN = 11;

void setup() {
  pinMode(R_PIN, OUTPUT); pinMode(G_PIN, OUTPUT); pinMode(B_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int hue = map(analogRead(A0), 0, 1023, 0, 360);
  int r = constrain(round(127 + 127 * cos(hue * 0.01745)), 0, 255);
  int g = constrain(round(127 + 127 * cos((hue - 120) * 0.01745)), 0, 255);
  int b = constrain(round(127 + 127 * cos((hue - 240) * 0.01745)), 0, 255);

  analogWrite(R_PIN, r); analogWrite(G_PIN, g); analogWrite(B_PIN, b);
  Serial.println("Hue=" + hue + " deg | RGB(" + r + "," + g + "," + b + ")");
  delay(180);
}`
    },

    {
      id: 'nightLamp',
      num: '06',
      level: 'beginner',
      orderInLevel: 6,
      cat: 'sensors',
      name: 'Auto Dusk-to-Dawn Night Lamp (LDR)',
      summary: 'LDR + 10 kΩ voltage divider on A1 measures ambient light and smoothly ramps a warm street lamp via PWM ~D10 at dusk.',
      wiringText: ['5V → LDR → Node(A1) → 10kΩ → GND', 'Street Lamp LED → ~D10 → 220Ω → GND'],
      parts: [
        p('ldr1', 'ldr', 'LDR SENSOR (A1)', 455, 195, 0, { lightPct: 72, bindEnv: true }),
        p('rDiv', 'resistor', '10kΩ DIVIDER', 455, 295, 90, { resistanceOhm: 10000 }),
        p('rLed', 'resistor', '220Ω LIMITER', 575, 195, 0, { resistanceOhm: 220 }),
        p('led1', 'led', 'STREET LAMP (~D10)', 680, 195, 0, { color: 'amber', vf: 2.1 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'ldr1', 'a', '#EF4444'),
        w('w2', 'ldr1', 'b', 'uno', 'A1', '#D97706'),
        w('w3', 'uno', 'A1', 'rDiv', 'a', '#D97706'),
        w('w4', 'rDiv', 'b', 'uno', 'GND2', '#1E293B'),
        w('w5', 'uno', 'D10', 'rLed', 'a', '#F59E0B'),
        w('w6', 'rLed', 'b', 'led1', 'anode', '#F59E0B'),
        w('w7', 'led1', 'cathode', 'uno', 'GND', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D10',
          ch2Target: 'uno:A1',
          timebaseMsDiv: 1,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['light'],
      code: `// Project 06: Automatic Dusk-to-Dawn Night Lamp (LDR on A1)
const int LDR_PIN = A1, LAMP = 10;

void setup() {
  pinMode(LAMP, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int lightVal = analogRead(LDR_PIN); // 0=dark .. 1023=bright
  int brightness = map(constrain(lightVal, 0, 600), 600, 0, 0, 255);
  analogWrite(LAMP, brightness);
  Serial.println("Light=" + readLightPct() + "% -> Lamp PWM=" + brightness);
  delay(220);
}`
    },

    /* ========================================================================
     * LEVEL 2: INTERMEDIATE (6)
     * ======================================================================== */
    {
      id: 'rcTiming',
      num: '07',
      level: 'intermediate',
      orderInLevel: 1,
      cat: 'basic',
      name: 'RC Capacitor Charging & Time Constant (τ = R·C)',
      summary: 'Drives a 10 kΩ + 100 µF RC network (τ = 1.0 s) from D9 via digitalWrite HIGH/LOW, samples exponential Vcap on A0, lights D13 above 1τ (3.16 V), and plots live curves on the Oscilloscope.',
      wiringText: ['D9 → 10kΩ → Cap (+) & A0', 'Cap (−) → GND', 'D13 → 220Ω → 1τ LED → GND', 'Scope CH1: D9 · CH2: Cap (+)'],
      parts: [
        p('rRc', 'resistor', '10kΩ RC', 465, 175, 0, { resistanceOhm: 10000 }),
        p('c1', 'capacitor', '100µF CAP', 585, 175, 0, { capacitanceUf: 100, polarized: true, maxVoltageV: 25 }),
        p('rLed', 'resistor', '220Ω LED', 465, 285, 0, { resistanceOhm: 220 }),
        p('led1', 'led', '1τ THRESHOLD', 585, 285, 0, { color: 'green', vf: 2.2 }),
        p('osc1', 'oscilloscope', 'RC SCOPE', 720, 225, 0, {
          timebaseMsDiv: 500,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        })
      ],
      wires: [
        w('w1', 'uno', 'D9', 'rRc', 'a', '#38BDF8'),
        w('w2', 'rRc', 'b', 'c1', 'pos', '#10B981'),
        w('w3', 'c1', 'pos', 'uno', 'A0', '#0D9488'),
        w('w4', 'c1', 'neg', 'uno', 'GND', '#1E293B'),
        w('w5', 'uno', 'D13', 'rLed', 'a', '#22C55E'),
        w('w6', 'rLed', 'b', 'led1', 'anode', '#22C55E'),
        w('w7', 'led1', 'cathode', 'uno', 'GND2', '#1E293B'),
        w('w8', 'uno', 'D9', 'osc1', 'ch1', '#38BDF8'),
        w('w9', 'c1', 'pos', 'osc1', 'ch2', '#F59E0B'),
        w('w10', 'uno', 'GND', 'osc1', 'gnd', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D9',
          ch2Target: 'c1:pos',
          timebaseMsDiv: 500,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: [],
      code: `// Project 07: RC Capacitor Charging & Time Constant (tau = 10k * 100uF = 1.0 s)
const int RC_PIN = 9, LED_PIN = 13, CAP_PIN = A0;
unsigned long lastToggleMs = 0;
int driveHigh = 1;

void setup() {
  pinMode(RC_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(RC_PIN, HIGH);
  Serial.begin(9600);
  Serial.println("RC Step Response Started: tau = 10k * 100uF = 1.0 s");
}

void loop() {
  unsigned long now = millis();
  if (now - lastToggleMs >= 2500) {
    lastToggleMs = now;
    driveHigh = !driveHigh;
    digitalWrite(RC_PIN, driveHigh ? HIGH : LOW);
  }
  int raw = analogRead(CAP_PIN);
  float vCap = (raw * 5.0) / 1023.0;
  float vIn = driveHigh ? 5.0 : 0.0;
  digitalWrite(LED_PIN, vCap >= 3.16 ? HIGH : LOW);
  Serial.println("Vin=" + vIn.toFixed(2) + " Vcap=" + vCap.toFixed(2));
  delay(100);
}`
    },

    {
      id: 'ultrasonic',
      num: '08',
      level: 'intermediate',
      orderInLevel: 2,
      cat: 'sensors',
      name: 'HC-SR04 Ultrasonic Sonar Radar',
      summary: 'Measures 40 kHz echo distance (d = t·0.0343/2) on D7/D6 and triggers 220 Ω-protected Alert/Safe LEDs + Piezo alarm.',
      wiringText: ['HC-SR04 VCC→5V · TRIG→D7 · ECHO→D6 · GND→GND', 'Alert LED→D12 (220Ω)', 'Safe LED→D11 (220Ω)', 'Piezo→D8'],
      parts: [
        p('us1', 'hcsr04', 'HC-SR04 (D7/D6)', 495, 145, 0, { distanceCm: 34, bindEnv: true }),
        p('rR', 'resistor', '220Ω RED', 440, 230, 90, { resistanceOhm: 220 }),
        p('rG', 'resistor', '220Ω GRN', 545, 230, 90, { resistanceOhm: 220 }),
        p('ledR', 'led', 'ALERT (<25cm)', 440, 315, 0, { color: 'red', vf: 2.0 }),
        p('ledG', 'led', 'SAFE (D11)', 545, 315, 0, { color: 'green', vf: 2.2 }),
        p('buz1', 'buzzer', 'ALARM (D8)', 685, 280, 0, { passive: true, resonantHz: 1200 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'us1', 'vcc', '#EF4444'),
        w('w2', 'uno', 'D7', 'us1', 'trig', '#0284C7'),
        w('w3', 'us1', 'echo', 'uno', 'D6', '#38BDF8'),
        w('w4', 'us1', 'gnd', 'uno', 'GND', '#1E293B'),
        w('w5', 'uno', 'D12', 'rR', 'a', '#EF4444'),
        w('w6', 'rR', 'b', 'ledR', 'anode', '#EF4444'),
        w('w7', 'ledR', 'cathode', 'uno', 'GND', '#1E293B'),
        w('w8', 'uno', 'D11', 'rG', 'a', '#10B981'),
        w('w9', 'rG', 'b', 'ledG', 'anode', '#10B981'),
        w('w10', 'ledG', 'cathode', 'uno', 'GND2', '#1E293B'),
        w('w11', 'uno', 'D8', 'buz1', 'pos', '#F97316'),
        w('w12', 'buz1', 'neg', 'uno', 'GND2', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D12',
          ch2Target: 'uno:D8',
          timebaseMsDiv: 50,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['distance'],
      code: `// Project 08: HC-SR04 Ultrasonic Obstacle Radar
const int TRIG = 7, ECHO = 6;
const int RED_LED = 12, GRN_LED = 11, BUZZER = 8;

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(RED_LED, OUTPUT); pinMode(GRN_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long echoUs = pulseIn(ECHO, HIGH);
  float distCm = (echoUs * 0.0343) / 2.0;

  if (distCm < 25) {
    digitalWrite(RED_LED, HIGH); digitalWrite(GRN_LED, LOW);
    tone(BUZZER, 1200);
    Serial.println("DANGER! Obstacle at " + distCm.toFixed(1) + " cm");
  } else {
    digitalWrite(RED_LED, LOW); digitalWrite(GRN_LED, HIGH);
    noTone(BUZZER);
    Serial.println("Clear: " + distCm.toFixed(1) + " cm");
  }
  delay(240);
}`
    },

    {
      id: 'servo',
      num: '09',
      level: 'intermediate',
      orderInLevel: 3,
      cat: 'actuators',
      name: 'SG90 Servo Actuator & Aileron Control',
      summary: 'Steers a closed-loop SG90 Micro Servo (0°–180°) via 50 Hz PWM pulses (~D9) from Potentiometer A0.',
      wiringText: ['SG90 SIG → ~D9', 'SG90 VCC → 5V · GND → GND', 'Potentiometer → 5V / A0 / GND'],
      parts: [
        p('pot1', 'potentiometer', 'STICK INPUT (A0)', 465, 265, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('srv1', 'servo', 'SG90 SERVO (~D9)', 655, 205, 0, { initialAngle: 90 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D9', 'srv1', 'sig', '#F59E0B'),
        w('w5', 'uno', '5V', 'srv1', 'vcc', '#EF4444'),
        w('w6', 'srv1', 'gnd', 'uno', 'GND', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D9',
          ch2Target: 'uno:A0',
          timebaseMsDiv: 2,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['pot'],
      code: `// Project 09: SG90 Closed-Loop Servo Control (0..180 deg)
#include <Servo.h>
Servo aileron;

void setup() {
  aileron.attach(9);
  Serial.begin(9600);
}

void loop() {
  int stick = analogRead(A0);
  int angle = map(stick, 0, 1023, 0, 180);
  aileron.write(angle);
  Serial.println("Stick ADC=" + stick + " -> Servo Angle=" + angle + " deg");
  delay(140);
}`
    },

    {
      id: 'pirRelay',
      num: '10',
      level: 'intermediate',
      orderInLevel: 4,
      cat: 'drivers',
      name: 'PIR Motion → 5V Opto-Relay → 230V Lamp',
      summary: 'Detects warm body motion on D4 via HC-SR501 PIR and snaps the 5V Opto-Relay on D7 to switch the flood lamp.',
      wiringText: ['HC-SR501 PIR: VCC→5V · OUT→D4 · GND→GND', '5V Relay: VCC→5V · IN→D7 · GND→GND', 'Relay COM→5V · NO→Lamp→GND'],
      parts: [
        p('pir1', 'pir', 'HC-SR501 PIR (D4)', 445, 220, 0, { motion: false, bindEnv: true }),
        p('rel1', 'relay5v', '5V OPTO-RELAY (D7)', 585, 220, 0, { activeLow: false, triggerV: 3.0 }),
        p('lmp1', 'lamp230v', '230V AC FLOOD LAMP', 725, 220, 0, { acVoltage: 230, powerW: 60 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pir1', 'vcc', '#EF4444'),
        w('w2', 'pir1', 'out', 'uno', 'D4', '#10B981'),
        w('w3', 'pir1', 'gnd', 'uno', 'GND', '#1E293B'),
        w('w4', 'uno', '5V', 'rel1', 'vcc', '#EF4444'),
        w('w5', 'uno', 'GND', 'rel1', 'gnd', '#1E293B'),
        w('w6', 'uno', 'D7', 'rel1', 'in', '#0284C7'),
        w('w7', 'uno', '5V', 'rel1', 'com', '#F59E0B'),
        w('w8', 'rel1', 'no', 'lmp1', 'l', '#F59E0B'),
        w('w9', 'lmp1', 'n', 'uno', 'GND2', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D4',
          ch2Target: 'uno:D7',
          timebaseMsDiv: 50,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.0
        }
      },
      controls: ['pir'],
      code: `// Project 10: PIR Motion Sensor + 5V Opto-Isolated Relay + 230V Lamp
const int PIR_PIN = 4, RELAY_PIN = 7;

void setup() {
  pinMode(PIR_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Click the PIR Fresnel dome or button to trigger motion!");
}

void loop() {
  int motion = digitalRead(PIR_PIN);
  if (motion == HIGH) {
    digitalWrite(RELAY_PIN, HIGH);
    Serial.println("PIR MOTION DETECTED -> Relay CLOSED -> 230V Lamp ON!");
  } else {
    digitalWrite(RELAY_PIN, LOW);
    Serial.println("Area Quiet -> Relay OPEN -> Lamp OFF");
  }
  delay(240);
}`
    },

    {
      id: 'uln2003',
      num: '11',
      level: 'intermediate',
      orderInLevel: 5,
      cat: 'drivers',
      name: 'ULN2003 4-Phase Driver + 28BYJ-48',
      summary: 'Energizes 4 unipolar coils in sequence (D8→D9→D10→D11), lighting the 4 phase indicators on ULN2003 as 28BYJ-48 steps.',
      wiringText: ['ULN2003 IN1–IN4 → D8, D9, D10, D11', 'ULN2003 +5V/GND → 5V/GND', 'OUT1–4 & +5V → 28BYJ-48'],
      parts: [
        p('uln1', 'uln2003', 'ULN2003 (4 PHASE LEDS)', 515, 215, 0, { supplyV: 5.0 }),
        p('byj1', 'stepper_28byj', '28BYJ-48 STEPPER', 695, 215, 0, { gearRatio: 64 })
      ],
      wires: [
        w('w1', 'uno', 'D8', 'uln1', 'in1', '#EF4444'),
        w('w2', 'uno', 'D9', 'uln1', 'in2', '#F59E0B'),
        w('w3', 'uno', 'D10', 'uln1', 'in3', '#10B981'),
        w('w4', 'uno', 'D11', 'uln1', 'in4', '#38BDF8'),
        w('w5', 'uno', '5V', 'uln1', 'vcc', '#EF4444'),
        w('w6', 'uno', 'GND', 'uln1', 'gnd', '#1E293B'),
        w('w7', 'uln1', 'out1', 'byj1', 'in1', '#EF4444'),
        w('w8', 'uln1', 'out2', 'byj1', 'in2', '#F59E0B'),
        w('w9', 'uln1', 'out3', 'byj1', 'in3', '#10B981'),
        w('w10', 'uln1', 'out4', 'byj1', 'in4', '#38BDF8'),
        w('w11', 'uno', '5V', 'byj1', 'vcc', '#EF4444')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D8',
          ch2Target: 'uno:D9',
          timebaseMsDiv: 100,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['motorDirSimple'],
      code: `// Project 11: ULN2003 Darlington Array + 28BYJ-48 Unipolar Stepper
const int IN1 = 8, IN2 = 9, IN3 = 10, IN4 = 11;

void setup() {
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int fwd = (readMotorDir() >= 0);
  // 4-Phase Wave Drive Sequence (watch A-B-C-D LEDs on ULN2003!)
  digitalWrite(IN1, fwd ? HIGH : LOW); digitalWrite(IN4, fwd ? LOW : HIGH);
  digitalWrite(IN2, LOW); digitalWrite(IN3, LOW); delay(130);

  digitalWrite(IN1, LOW); digitalWrite(IN4, LOW);
  digitalWrite(IN2, fwd ? HIGH : LOW); digitalWrite(IN3, fwd ? LOW : HIGH); delay(130);

  digitalWrite(IN1, LOW); digitalWrite(IN4, LOW);
  digitalWrite(IN2, fwd ? LOW : HIGH); digitalWrite(IN3, fwd ? HIGH : LOW); delay(130);

  digitalWrite(IN3, LOW); digitalWrite(IN2, LOW);
  digitalWrite(IN4, fwd ? HIGH : LOW); digitalWrite(IN1, fwd ? LOW : HIGH); delay(130);

  Serial.println("ULN2003 4-Phase Cycle -> " + (fwd ? "CW" : "CCW"));
}`
    },

    {
      id: 'tempFan',
      num: '12',
      level: 'intermediate',
      orderInLevel: 6,
      cat: 'sensors',
      name: 'MOSFET Thermal Cooling Fan + 16×2 LCD',
      summary: 'Reads TMP36 on A2, displays live °C telemetry on a 16×2 LCD, and drives a 12V fan via IRFZ44N MOSFET PWM on ~D6 with 1N4007 flyback protection.',
      wiringText: ['TMP36 → 5V / A2 / GND', 'MOSFET Gate → 220Ω → ~D6 · Source → GND', '12V Supply (+) → Fan (+) · Fan (−) → Drain · 1N4007 Flyback across Fan', '16×2 LCD → D12, D11, D5–D2'],
      parts: [
        p('lcd1', 'lcd1602', '16×2 CHARACTER LCD', 515, 120, 0, { backlight: true }),
        p('dc1', 'dc_supply', '12V FAN SUPPLY', 725, 120, 0, { voltage: 12.0, currentLimit: 2.0, enabled: true }),
        p('tmp1', 'tmp36', 'TMP36 (A2)', 415, 265, 0, { tempC: 29.0, bindEnv: true }),
        p('rGate', 'resistor', '220Ω GATE', 495, 265, 0, { resistanceOhm: 220 }),
        p('mos1', 'mosfet_n', 'IRFZ44N MOSFET', 575, 265, 0, { vth: 2.5, rdsOn: 0.02 }),
        p('d1', 'diode', '1N4007 FLYBACK', 635, 265, 90, { vf: 0.7 }),
        p('fan1', 'fan12v', '12V PWM FAN (~D6)', 725, 265, 0, { nominalV: 12, resistanceOhm: 60 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'lcd1', 'vdd', '#EF4444'),
        w('w2', 'uno', 'GND', 'lcd1', 'vss', '#1E293B'),
        w('w3', 'uno', 'D12', 'lcd1', 'rs', '#059669'),
        w('w4', 'uno', 'D11', 'lcd1', 'e', '#059669'),
        w('w5', 'uno', 'D5', 'lcd1', 'd4', '#10B981'),
        w('w6', 'uno', 'D4', 'lcd1', 'd5', '#10B981'),
        w('w7', 'uno', 'D3', 'lcd1', 'd6', '#10B981'),
        w('w8', 'uno', 'D2', 'lcd1', 'd7', '#10B981'),
        w('w9', 'uno', '5V', 'tmp1', 'vcc', '#EF4444'),
        w('w10', 'tmp1', 'out', 'uno', 'A2', '#E11D48'),
        w('w11', 'tmp1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w12', 'uno', 'D6', 'rGate', 'a', '#0284C7'),
        w('w13', 'rGate', 'b', 'mos1', 'g', '#0284C7'),
        w('w14', 'mos1', 's', 'uno', 'GND', '#1E293B'),
        w('w15', 'dc1', 'pos', 'fan1', 'pos', '#EF4444'),
        w('w16', 'fan1', 'neg', 'mos1', 'd', '#F59E0B'),
        w('w17', 'dc1', 'neg', 'uno', 'GND', '#1E293B'),
        w('w18', 'd1', 'a', 'mos1', 'd', '#F59E0B'),
        w('w19', 'd1', 'k', 'dc1', 'pos', '#EF4444')
      ],
      instruments: {
        dcSupply: { voltage: 12.0, currentLimit: 2.0, enabled: true },
        scope: {
          ch1Target: 'uno:D6',
          ch2Target: 'mos1:d',
          timebaseMsDiv: 1,
          vPerDiv: 5,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['temp'],
      code: `// Project 12: Smart Thermal Fan (TMP36 + IRFZ44N MOSFET + 16x2 LCD)
#include <LiquidCrystal.h>
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);
const int MOSFET_GATE = 6;

void setup() {
  lcd.begin(16, 2);
  pinMode(MOSFET_GATE, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float tempC = readTempC();
  int fanPwm = tempC > 30 ? map(constrain(round(tempC), 30, 60), 30, 60, 90, 255) : 0;
  analogWrite(MOSFET_GATE, fanPwm);

  lcd.setCursor(0, 0);
  lcd.print("Temp: " + tempC.toFixed(1) + " C     ");
  lcd.setCursor(0, 1);
  lcd.print(fanPwm > 0 ? "FAN: ON (" + Math.round(fanPwm/2.55) + "%)  " : "FAN: STANDBY    ");
  Serial.println("Temp=" + tempC + "C | MOSFET PWM=" + fanPwm);
  delay(240);
}`
    },

    /* ========================================================================
     * LEVEL 3: ADVANCED (7)
     * ======================================================================== */
    {
      id: 'mosfetBench',
      num: '13',
      level: 'advanced',
      orderInLevel: 1,
      cat: 'drivers',
      name: 'IRFZ44N MOSFET PWM Load & Flyback Bench',
      summary: 'Low-side IRFZ44N power MOSFET switches a 12V inductive cooling fan from a bench DC Power Supply using PWM (~D9), 10 kΩ gate pull-down, 1N4007 flyback diode, and Dual-Channel Oscilloscope probing Gate vs Drain.',
      wiringText: ['Pot → 5V / A0 / GND', '~D9 → 220Ω → Gate · Gate → 10kΩ → GND', '12V DC (+) → Fan (+) · Fan (−) → Drain · Source → GND', '1N4007 Flyback: A→Drain, K→+12V', 'Scope CH1: Gate · CH2: Drain'],
      parts: [
        p('dc1', 'dc_supply', '12V BENCH PSU', 470, 120, 0, { voltage: 12.0, currentLimit: 2.0, enabled: true }),
        p('osc1', 'oscilloscope', 'GATE / DRAIN SCOPE', 685, 120, 0, {
          timebaseMsDiv: 1,
          vPerDiv: 5,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }),
        p('pot1', 'potentiometer', 'PWM DIAL (A0)', 415, 275, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('rGate', 'resistor', '220Ω GATE', 490, 275, 0, { resistanceOhm: 220 }),
        p('rPull', 'resistor', '10kΩ PULLDOWN', 555, 275, 90, { resistanceOhm: 10000 }),
        p('mos1', 'mosfet_n', 'IRFZ44N MOSFET', 610, 275, 0, { vth: 2.5, rdsOn: 0.02 }),
        p('d1', 'diode', '1N4007 FLYBACK', 665, 275, 90, { vf: 0.7 }),
        p('fan1', 'fan12v', '12V INDUCTIVE FAN', 740, 275, 0, { nominalV: 12, resistanceOhm: 60 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D9', 'rGate', 'a', '#38BDF8'),
        w('w5', 'rGate', 'b', 'mos1', 'g', '#38BDF8'),
        w('w6', 'mos1', 'g', 'rPull', 'a', '#64748B'),
        w('w7', 'rPull', 'b', 'uno', 'GND', '#1E293B'),
        w('w8', 'mos1', 's', 'uno', 'GND', '#1E293B'),
        w('w9', 'dc1', 'neg', 'uno', 'GND', '#1E293B'),
        w('w10', 'dc1', 'pos', 'fan1', 'pos', '#EF4444'),
        w('w11', 'fan1', 'neg', 'mos1', 'd', '#F59E0B'),
        w('w12', 'd1', 'a', 'mos1', 'd', '#F59E0B'),
        w('w13', 'd1', 'k', 'dc1', 'pos', '#EF4444'),
        w('w14', 'mos1', 'g', 'osc1', 'ch1', '#38BDF8'),
        w('w15', 'mos1', 'd', 'osc1', 'ch2', '#F59E0B'),
        w('w16', 'uno', 'GND', 'osc1', 'gnd', '#1E293B')
      ],
      instruments: {
        dcSupply: { voltage: 12.0, currentLimit: 2.0, enabled: true },
        scope: {
          ch1Target: 'osc1:ch1',
          ch2Target: 'osc1:ch2',
          timebaseMsDiv: 1,
          vPerDiv: 5,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['pot'],
      code: `// Project 13: IRFZ44N Low-Side Power MOSFET PWM Bench + 1N4007 Flyback
const int POT_PIN = A0, GATE_PIN = 9;

void setup() {
  pinMode(GATE_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("MOSFET PWM Bench Ready (Vth=2.5V, 1N4007 Flyback Active)");
}

void loop() {
  int raw = analogRead(POT_PIN);
  int pwm = map(raw, 0, 1023, 0, 255);
  analogWrite(GATE_PIN, pwm);
  int dutyPct = map(pwm, 0, 255, 0, 100);
  Serial.println("Duty=" + dutyPct + "% PWM=" + pwm);
  delay(160);
}`
    },

    {
      id: 'rcFilterScope',
      num: '14',
      level: 'advanced',
      orderInLevel: 2,
      cat: 'instruments',
      name: 'Signal Generator + RC Low-Pass Filter + Dual Scope',
      summary: 'Drives a 1 kΩ + 1 µF RC low-pass filter (fc ≈ 159 Hz) from a 500 Hz 0–5V square wave Signal Generator, monitors filtered DC voltage on A0, and compares input vs smoothed output on the Dual-Channel Oscilloscope.',
      wiringText: ['SigGen OUT → 1kΩ → Cap (+) & A0', 'SigGen GND & Cap (−) → GND', 'Scope CH1: SigGen OUT · CH2: Cap (+)'],
      parts: [
        p('sig1', 'sig_gen', '500 Hz SIG GEN', 470, 125, 0, {
          waveform: 'square',
          freqHz: 500,
          vpp: 5.0,
          offsetV: 2.5,
          dutyPct: 50,
          enabled: true
        }),
        p('osc1', 'oscilloscope', 'FILTER SCOPE', 685, 125, 0, {
          timebaseMsDiv: 1,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }),
        p('r1', 'resistor', '1kΩ SERIES', 495, 275, 0, { resistanceOhm: 1000 }),
        p('c1', 'capacitor', '1µF SHUNT', 625, 275, 0, { capacitanceUf: 1, polarized: false, maxVoltageV: 25 })
      ],
      wires: [
        w('w1', 'sig1', 'out', 'r1', 'a', '#38BDF8'),
        w('w2', 'sig1', 'gnd', 'uno', 'GND', '#1E293B'),
        w('w3', 'r1', 'b', 'c1', 'pos', '#10B981'),
        w('w4', 'c1', 'neg', 'uno', 'GND', '#1E293B'),
        w('w5', 'c1', 'pos', 'uno', 'A0', '#0D9488'),
        w('w6', 'sig1', 'out', 'osc1', 'ch1', '#38BDF8'),
        w('w7', 'c1', 'pos', 'osc1', 'ch2', '#F59E0B'),
        w('w8', 'uno', 'GND', 'osc1', 'gnd', '#1E293B')
      ],
      instruments: {
        sigGen: {
          waveform: 'square',
          freqHz: 500,
          vpp: 5.0,
          offsetV: 2.5,
          dutyPct: 50,
          enabled: true
        },
        scope: {
          ch1Target: 'osc1:ch1',
          ch2Target: 'osc1:ch2',
          timebaseMsDiv: 1,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: [],
      code: `// Project 14: Signal Generator + RC Low-Pass Filter (fc ~ 159 Hz) + Dual Scope
const int FILT_PIN = A0;

void setup() {
  Serial.begin(9600);
  Serial.println("RC Low-Pass Filter Monitor: R=1k, C=1uF (fc=159 Hz)");
}

void loop() {
  int raw = analogRead(FILT_PIN);
  float vFilt = (raw * 5.0) / 1023.0;
  Serial.println("Vfilt=" + vFilt.toFixed(2) + " A0=" + raw);
  delay(120);
}`
    },

    {
      id: 'l298n',
      num: '15',
      level: 'advanced',
      orderInLevel: 3,
      cat: 'drivers',
      name: 'L298N Dual H-Bridge + 12V DC Motor',
      summary: 'Controls a 12V DC geared motor’s speed (ENA PWM ~D9) and Forward/Brake/Reverse polarity (IN1 D8, IN2 D7) powered by a 12V DC Supply.',
      wiringText: ['L298N ENA→~D9 · IN1→D8 · IN2→D7', '12V DC (+)→+12V · Common GND · +5V→5V', 'OUT1/OUT2 → 12V DC Motor · Speed Pot → A0'],
      parts: [
        p('dc1', 'dc_supply', '12V MOTOR PSU', 565, 115, 0, { voltage: 12.0, currentLimit: 2.5, enabled: true }),
        p('pot1', 'potentiometer', 'PWM SPEED (A0)', 435, 270, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('drv1', 'l298n', 'L298N H-BRIDGE', 565, 270, 0, { supplyV: 12.0 }),
        p('mtr1', 'dcmotor', '12V DC MOTOR', 720, 270, 0, { nominalV: 12, resistanceOhm: 12, maxRpm: 320 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D9', 'drv1', 'ena', '#38BDF8'),
        w('w5', 'uno', 'D8', 'drv1', 'in1', '#10B981'),
        w('w6', 'uno', 'D7', 'drv1', 'in2', '#F59E0B'),
        w('w7', 'dc1', 'pos', 'drv1', 'vcc12', '#EF4444'),
        w('w8', 'dc1', 'neg', 'drv1', 'gnd', '#1E293B'),
        w('w9', 'uno', 'GND', 'drv1', 'gnd', '#1E293B'),
        w('w10', 'uno', '5V', 'drv1', 'vcc5', '#EF4444'),
        w('w11', 'drv1', 'out1', 'mtr1', 'pos', '#EF4444'),
        w('w12', 'drv1', 'out2', 'mtr1', 'neg', '#1E293B')
      ],
      instruments: {
        dcSupply: { voltage: 12.0, currentLimit: 2.5, enabled: true },
        scope: {
          ch1Target: 'uno:D9',
          ch2Target: 'uno:D8',
          timebaseMsDiv: 1,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['motorDir', 'pot'],
      code: `// Project 15: L298N Dual H-Bridge DC Motor Driver
const int ENA = 9, IN1 = 8, IN2 = 7;

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  Serial.begin(9600);
  Serial.println("L298N Ready! Toggle Forward/Brake/Reverse & slide PWM.");
}

void loop() {
  int speedPwm = map(analogRead(A0), 0, 1023, 0, 255);
  int dir = readMotorDir(); // +1=FWD, 0=BRAKE, -1=REV

  if (dir > 0) {
    digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);
    analogWrite(ENA, speedPwm);
    Serial.println("L298N: FORWARD (CW) | PWM=" + speedPwm);
  } else if (dir < 0) {
    digitalWrite(IN1, LOW); digitalWrite(IN2, HIGH);
    analogWrite(ENA, speedPwm);
    Serial.println("L298N: REVERSE (CCW) | PWM=" + speedPwm);
  } else {
    digitalWrite(IN1, HIGH); digitalWrite(IN2, HIGH);
    analogWrite(ENA, 0);
    Serial.println("L298N: ACTIVE MAGNETIC BRAKE");
  }
  delay(200);
}`
    },

    {
      id: 'a4988',
      num: '16',
      level: 'advanced',
      orderInLevel: 4,
      cat: 'drivers',
      name: 'A4988 Stepper Driver + NEMA-17 Motor',
      summary: 'Drives a NEMA-17 bipolar stepper in discrete 1.8° steps using DIR (D2) and STEP pulses (D3) with a 12V motor supply.',
      wiringText: ['A4988 DIR→D2 · STEP→D3 · EN→GND', 'VDD→5V · VMOT→12V DC (+) · GND→Common GND', '1A/1B/2A/2B → NEMA-17 Coils · Rate Pot → A0'],
      parts: [
        p('dc1', 'dc_supply', '12V STEPPER PSU', 560, 115, 0, { voltage: 12.0, currentLimit: 2.0, enabled: true }),
        p('pot1', 'potentiometer', 'STEP RATE (A0)', 435, 270, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('drv1', 'a4988', 'A4988 DRIVER', 560, 270, 0, { microstep: 1, currentLimitA: 1.2 }),
        p('stp1', 'stepper_nema', 'NEMA-17 (1.8°/STEP)', 710, 270, 0, { stepAngleDeg: 1.8 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D2', 'drv1', 'dir', '#A855F7'),
        w('w5', 'uno', 'D3', 'drv1', 'step', '#38BDF8'),
        w('w6', 'uno', 'GND', 'drv1', 'en', '#1E293B'),
        w('w7', 'uno', '5V', 'drv1', 'vdd', '#EF4444'),
        w('w8', 'uno', 'GND', 'drv1', 'gnd', '#1E293B'),
        w('w9', 'dc1', 'pos', 'drv1', 'vmot', '#EF4444'),
        w('w10', 'dc1', 'neg', 'uno', 'GND', '#1E293B'),
        w('w11', 'drv1', 'a1', 'stp1', 'a1', '#EF4444'),
        w('w12', 'drv1', 'a2', 'stp1', 'a2', '#F59E0B'),
        w('w13', 'drv1', 'b1', 'stp1', 'b1', '#10B981'),
        w('w14', 'drv1', 'b2', 'stp1', 'b2', '#38BDF8')
      ],
      instruments: {
        dcSupply: { voltage: 12.0, currentLimit: 2.0, enabled: true },
        scope: {
          ch1Target: 'uno:D3',
          ch2Target: 'uno:D2',
          timebaseMsDiv: 50,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['motorDirSimple', 'pot'],
      code: `// Project 16: A4988 Microstepping Driver + NEMA-17 Stepper
const int DIR_PIN = 2, STEP_PIN = 3;

void setup() {
  pinMode(DIR_PIN, OUTPUT); pinMode(STEP_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("A4988 + NEMA-17 Ready (200 steps/rev = 1.8 deg/step)");
}

void loop() {
  int dir = readMotorDir() >= 0 ? HIGH : LOW;
  digitalWrite(DIR_PIN, dir);
  int stepDelay = map(analogRead(A0), 0, 1023, 220, 25);

  // Fire 1 clean rising-edge STEP pulse
  digitalWrite(STEP_PIN, HIGH);
  delay(stepDelay);
  digitalWrite(STEP_PIN, LOW);
  delay(stepDelay);

  Serial.println((dir == HIGH ? "CW " : "CCW ") + "STEP pulse | delay=" + stepDelay + "ms");
}`
    },

    {
      id: 'bldcEsc',
      num: '17',
      level: 'advanced',
      orderInLevel: 5,
      cat: 'drivers',
      name: '30A BLDC ESC + Drone Propeller (~D9)',
      summary: 'Generates 1000–2000 µs servo ESC pulses on ~D9 to throttle a 3-phase Brushless Drone Motor powered by an 11.1V 3S supply.',
      wiringText: ['30A ESC SIG→~D9 · GND→GND · +BATT→11.1V DC (+)', 'U/V/W → 2212 BLDC Prop · Throttle Pot → A0'],
      parts: [
        p('dc1', 'dc_supply', '11.1V 3S LIPO', 560, 115, 0, { voltage: 11.1, currentLimit: 5.0, enabled: true }),
        p('pot1', 'potentiometer', 'THROTTLE (A0)', 435, 270, 0, { resistanceOhm: 10000, valuePct: 55, bindEnv: true }),
        p('esc1', 'esc30a', '30A BLDC ESC (~D9)', 560, 270, 0, { batteryV: 11.1, minUs: 1000, maxUs: 2000 }),
        p('prp1', 'bldc_prop', '2212 BRUSHLESS PROP', 710, 270, 0, { kvRating: 920, maxRpm: 11800 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'pot1', 'vcc', '#EF4444'),
        w('w2', 'pot1', 'wiper', 'uno', 'A0', '#0D9488'),
        w('w3', 'pot1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w4', 'uno', 'D9', 'esc1', 'sig', '#F59E0B'),
        w('w5', 'uno', 'GND', 'esc1', 'gnd', '#1E293B'),
        w('w6', 'dc1', 'pos', 'esc1', 'vcc', '#EF4444'),
        w('w7', 'dc1', 'neg', 'uno', 'GND', '#1E293B'),
        w('w8', 'esc1', 'u', 'prp1', 'u', '#38BDF8'),
        w('w9', 'esc1', 'v', 'prp1', 'v', '#38BDF8'),
        w('w10', 'esc1', 'w', 'prp1', 'w', '#38BDF8')
      ],
      instruments: {
        dcSupply: { voltage: 11.1, currentLimit: 5.0, enabled: true },
        scope: {
          ch1Target: 'uno:D9',
          ch2Target: 'uno:A0',
          timebaseMsDiv: 2,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['pot'],
      code: `// Project 17: 30A BLDC ESC + Brushless Quadcopter Propeller
#include <Servo.h>
Servo esc;

void setup() {
  esc.attach(9);
  esc.writeMicroseconds(1000); // Arm ESC at min throttle
  Serial.begin(9600);
  Serial.println("ESC Armed at 1000 us! Advance Throttle Knob (A0).");
}

void loop() {
  int raw = analogRead(A0);
  int us = map(raw, 0, 1023, 1000, 2000);
  esc.writeMicroseconds(us);

  int rpm = map(us, 1000, 2000, 0, 11800);
  int thrustG = map(us, 1000, 2000, 0, 840);
  Serial.println("ESC=" + us + " us | " + rpm + " RPM | Thrust=" + thrustG + " g");
  delay(180);
}`
    },

    {
      id: 'mpuOled',
      num: '18',
      level: 'advanced',
      orderInLevel: 6,
      cat: 'sensors',
      name: 'MPU6050 6-Axis IMU + 0.96" I2C OLED',
      summary: 'Reads live Pitch & Roll over the shared 2-wire I2C bus (A4/A5) and renders an Artificial Horizon on a 128×64 SSD1306 OLED with a D13 bank warning LED.',
      wiringText: ['I2C SDA→A4 · SCL→A5 (MPU6050 + OLED)', 'VCC→5V · GND→GND', 'D13 → 220Ω → Bank Warn LED → GND'],
      parts: [
        p('r1', 'resistor', '220Ω WARN', 445, 120, 0, { resistanceOhm: 220 }),
        p('led1', 'led', 'BANK WARN (D13)', 525, 120, 0, { color: 'red', vf: 2.0 }),
        p('mpu1', 'mpu6050', 'MPU6050 IMU (0x68)', 465, 255, 0, { pitchDeg: 12, rollDeg: -8, bindEnv: true }),
        p('oled1', 'oled128x64', '0.96" SSD1306 OLED (0x3C)', 665, 220, 0, { i2cAddr: '0x3C' })
      ],
      wires: [
        w('w1', 'uno', 'D13', 'r1', 'a', '#EF4444'),
        w('w2', 'r1', 'b', 'led1', 'anode', '#EF4444'),
        w('w3', 'led1', 'cathode', 'uno', 'GND', '#1E293B'),
        w('w4', 'uno', '5V', 'mpu1', 'vcc', '#EF4444'),
        w('w5', 'uno', 'GND', 'mpu1', 'gnd', '#1E293B'),
        w('w6', 'uno', 'A4', 'mpu1', 'sda', '#10B981'),
        w('w7', 'uno', 'A5', 'mpu1', 'scl', '#F59E0B'),
        w('w8', 'uno', '5V', 'oled1', 'vcc', '#EF4444'),
        w('w9', 'uno', 'GND2', 'oled1', 'gnd', '#1E293B'),
        w('w10', 'uno', 'A4', 'oled1', 'sda', '#10B981'),
        w('w11', 'uno', 'A5', 'oled1', 'scl', '#F59E0B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D13',
          ch2Target: 'uno:A4',
          timebaseMsDiv: 50,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['imu'],
      code: `// Project 18: I2C MPU6050 6-Axis IMU + 0.96" SSD1306 OLED Horizon
#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display;

void setup() {
  display.begin();
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("I2C Bus Init: MPU6050(0x68) + OLED(0x3C) on A4/A5");
}

void loop() {
  int pitch = readPitchDeg();
  int roll  = readRollDeg();
  int warn  = (abs(pitch) > 25 || abs(roll) > 25);
  digitalWrite(13, warn ? HIGH : LOW);

  display.clearDisplay();
  display.setTitle(warn ? "! BANK ANGLE WARN !" : "ATTITUDE HORIZON");
  display.drawHorizon(pitch, roll);
  display.println(2, "P:" + pitch + "d  R:" + roll + "d");
  display.display();

  Serial.println("IMU Pitch=" + pitch + " deg | Roll=" + roll + " deg");
  delay(150);
}`
    },

    {
      id: 'iotSafety',
      num: '19',
      level: 'advanced',
      orderInLevel: 7,
      cat: 'sensors',
      name: 'Smart Lab Safety Node (DHT22+MQ-2+OLED)',
      summary: 'Multi-sensor IoT node combining DHT22 climate (D4 w/ 10 kΩ pull-up), MQ-2 gas (A3), I2C OLED dashboard (A4/A5), 5V exhaust Relay (D7), and Piezo alarm (D8).',
      wiringText: ['DHT22 DATA→D4 (10kΩ pull-up to 5V)', 'MQ-2 A0→A3 · VCC→5V · GND→GND', 'OLED I2C→A4/A5', 'Relay IN→D7 · Alarm Piezo→D8'],
      parts: [
        p('dht1', 'dht22', 'DHT22 (D4)', 435, 145, 0, { tempC: 29.0, humidityPct: 54, bindEnv: true }),
        p('rPull', 'resistor', '10kΩ PULLUP', 505, 145, 90, { resistanceOhm: 10000 }),
        p('oled1', 'oled128x64', 'OLED DASHBOARD (I2C)', 665, 145, 0, { i2cAddr: '0x3C' }),
        p('mq2_1', 'mq2', 'MQ-2 GAS (A3)', 445, 295, 0, { gasPpm: 160, thresholdPpm: 420, bindEnv: true }),
        p('rel1', 'relay5v', 'EXHAUST RELAY (D7)', 580, 295, 0, { activeLow: false, triggerV: 3.0 }),
        p('buz1', 'buzzer', 'ALARM (D8)', 715, 295, 0, { passive: true, resonantHz: 1400 })
      ],
      wires: [
        w('w1', 'uno', '5V', 'dht1', 'vcc', '#EF4444'),
        w('w2', 'dht1', 'data', 'uno', 'D4', '#38BDF8'),
        w('w3', 'uno', '5V', 'rPull', 'a', '#EF4444'),
        w('w4', 'rPull', 'b', 'uno', 'D4', '#38BDF8'),
        w('w5', 'dht1', 'gnd', 'uno', 'GND', '#1E293B'),
        w('w6', 'uno', '5V', 'oled1', 'vcc', '#EF4444'),
        w('w7', 'uno', 'GND', 'oled1', 'gnd', '#1E293B'),
        w('w8', 'uno', 'A4', 'oled1', 'sda', '#10B981'),
        w('w9', 'uno', 'A5', 'oled1', 'scl', '#F59E0B'),
        w('w10', 'uno', '5V', 'mq2_1', 'vcc', '#EF4444'),
        w('w11', 'mq2_1', 'gnd', 'uno', 'GND2', '#1E293B'),
        w('w12', 'mq2_1', 'a0', 'uno', 'A3', '#F97316'),
        w('w13', 'uno', '5V', 'rel1', 'vcc', '#EF4444'),
        w('w14', 'uno', 'GND', 'rel1', 'gnd', '#1E293B'),
        w('w15', 'uno', 'D7', 'rel1', 'in', '#0284C7'),
        w('w16', 'uno', 'D8', 'buz1', 'pos', '#EF4444'),
        w('w17', 'buz1', 'neg', 'uno', 'GND2', '#1E293B')
      ],
      instruments: {
        scope: {
          ch1Target: 'uno:D7',
          ch2Target: 'uno:A3',
          timebaseMsDiv: 50,
          vPerDiv: 2,
          coupling: 'DC',
          triggerSrc: 'ch1',
          triggerSlope: 'rising',
          triggerLevelV: 2.5
        }
      },
      controls: ['temp', 'humidity', 'gas'],
      code: `// Project 19: Smart Lab Safety & Climate Node
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 oled;
const int RELAY = 7, BUZZER = 8;

void setup() {
  oled.begin();
  pinMode(RELAY, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float t = readTempC();
  int rh  = readHumidity();
  int gas = readGasPpm();
  int alarm = (gas > 420 || t > 45);

  digitalWrite(RELAY, alarm ? HIGH : LOW);
  if (alarm) tone(BUZZER, 1400); else noTone(BUZZER);

  oled.clearDisplay();
  oled.setTitle(alarm ? "!! GAS/HEAT ALARM !!" : "LAB SAFETY: NOMINAL");
  oled.println(0, "T:" + t.toFixed(1) + "C   RH:" + rh + "%");
  oled.println(1, "MQ-2 Gas: " + gas + " ppm");
  oled.println(2, alarm ? "EXHAUST RELAY: ON!" : "Ventilation: Standby");
  oled.display();

  Serial.println("T=" + t + "C RH=" + rh + "% Gas=" + gas + "ppm");
  delay(240);
}`
    }
  ];

  const EXPERIMENTS_BY_ID = Object.create(null);
  EXPERIMENTS.forEach((exp) => {
    EXPERIMENTS_BY_ID[exp.id] = exp;
  });

  function getById(id) {
    if (!id) return null;
    return EXPERIMENTS_BY_ID[String(id)] || null;
  }

  function listByLevel(level) {
    if (!level) return listAll();
    const lv = String(level).trim().toLowerCase();
    if (!lv || lv === 'all') return listAll();
    return EXPERIMENTS
      .filter((exp) => exp.level === lv)
      .slice()
      .sort((a, b) => a.orderInLevel - b.orderInLevel);
  }

  function listAll() {
    return EXPERIMENTS.slice();
  }

  return {
    LEVELS,
    EXPERIMENTS,
    EXPERIMENTS_BY_ID,
    getById,
    listByLevel,
    listAll
  };
})();
