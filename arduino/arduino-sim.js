/* ============================================================================
 * kapushenoy.com/arduino — Cirkit-Style Interactive Arduino Simulator &
 * Part 1 Interactive UNO R3 Pinout Inspector
 *  - 10 Complete Interactive Projects (LED, Traffic, Button, Pot PWM, RGB,
 *    Ultrasonic Radar, Servo Sweep, Night Lamp, Temp Fan + LCD, Aero Stabilizer)
 *  - Authentic Arduino UNO R3 + Breadboard + Curved Jumper Wires + Animated Parts
 *  - Direct Canvas Interaction (Click Button, Drag Potentiometer / Obstacle,
 *    Draw Custom Jumper Wires, Add Extra Components!)
 *  - Live 3-Channel PWM/Digital/Analog Oscilloscope + Real-Time Serial Monitor
 * ============================================================================ */

window.ArduinoStudio = (function () {
  'use strict';

  const runner = window.ArduinoEngine.createRunner();
  const st = runner.state;

  /* ---------- Exact Pin Coordinates on the 820x490 Circuit Canvas ---------- */
  const UNO_TOP_PINS = ['GND', '13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0'];
  const UNO_BOT_PINS = ['3.3V', '5V', 'GND2', 'Vin', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];

  function getUnoPinXY(label) {
    const k = String(label);
    const ti = UNO_TOP_PINS.indexOf(k);
    if (ti >= 0) return [92 + ti * 16.2, 86];
    const bi = UNO_BOT_PINS.indexOf(k);
    if (bi >= 0) return [124 + bi * 18.8, 368];
    return [180, 220];
  }

  /* ---------- 10 Complete Interactive Arduino Projects ---------- */
  const PROJECTS = {
    blink: {
      num: '01', name: 'Blink & External LED (Pin 13)',
      summary: 'Classic "Hello World" of embedded systems: toggles Pin 13 HIGH (5V) and LOW (0V) through a 220 Ω resistor.',
      scopeA: 13, scopeB: 13, controls: [],
      parts: [
        { id: 'led1', type: 'led', color: '#EF4444', label: 'D13 Red LED', pin: 13, x: 525, y: 175 }
      ],
      wires: [
        { from: '13', to: 'led1', col: '#EF4444' },
        { from: 'GND', to: 'led1_gnd', col: '#1E293B' }
      ],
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
    traffic: {
      num: '02', name: 'Traffic Light Controller (D11–D13)',
      summary: 'Automated 3-state finite-state machine sequencing Red, Amber, and Green LEDs across Digital Pins 13, 12, and 11.',
      scopeA: 13, scopeB: 11, controls: [],
      parts: [
        { id: 'ledR', type: 'led', color: '#EF4444', label: 'RED (D13)', pin: 13, x: 470, y: 175 },
        { id: 'ledY', type: 'led', color: '#F59E0B', label: 'AMBER (D12)', pin: 12, x: 560, y: 175 },
        { id: 'ledG', type: 'led', color: '#10B981', label: 'GREEN (D11)', pin: 11, x: 650, y: 175 }
      ],
      wires: [
        { from: '13', to: 'ledR', col: '#EF4444' },
        { from: '12', to: 'ledY', col: '#F59E0B' },
        { from: '11', to: 'ledG', col: '#10B981' },
        { from: 'GND', to: 'ledR_gnd', col: '#1E293B' }
      ],
      code: `// Project 02: 3-LED Traffic Light Sequencer
const int RED = 13;
const int YELLOW = 12;
const int GREEN = 11;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  // GREEN -> GO
  digitalWrite(GREEN, HIGH); digitalWrite(YELLOW, LOW); digitalWrite(RED, LOW);
  Serial.println("STATE: GREEN (GO)");
  delay(1200);

  // YELLOW -> CAUTION
  digitalWrite(GREEN, LOW); digitalWrite(YELLOW, HIGH);
  Serial.println("STATE: AMBER (PREPARE TO STOP)");
  delay(550);

  // RED -> STOP
  digitalWrite(YELLOW, LOW); digitalWrite(RED, HIGH);
  Serial.println("STATE: RED (STOP)");
  delay(1100);
}`
    },
    button: {
      num: '03', name: 'Pushbutton & Pull-Up Input (D2)',
      summary: 'Click & hold the tactile button on the breadboard (or control bar) to read INPUT_PULLUP on Pin 2 and trigger LED + Buzzer!',
      scopeA: 13, scopeB: 8, controls: ['button'],
      parts: [
        { id: 'btn1', type: 'button', label: 'PUSH BUTTON (D2)', pin: 2, x: 470, y: 275 },
        { id: 'led1', type: 'led', color: '#38BDF8', label: 'STATUS LED (D13)', pin: 13, x: 575, y: 165 },
        { id: 'buz1', type: 'buzzer', label: 'PIEZO (D8)', pin: 8, x: 680, y: 255 }
      ],
      wires: [
        { from: '2', to: 'btn1', col: '#8B5CF6' },
        { from: '13', to: 'led1', col: '#0284C7' },
        { from: '8', to: 'buz1', col: '#F97316' },
        { from: 'GND', to: 'btn1_gnd', col: '#1E293B' }
      ],
      code: `// Project 03: Digital Input with Internal INPUT_PULLUP
const int BTN_PIN = 2;
const int LED_PIN = 13;
const int BUZZER  = 8;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Press the button on the breadboard!");
}

void loop() {
  int pressed = (digitalRead(BTN_PIN) == LOW);
  if (pressed) {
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
    potDimmer: {
      num: '04', name: 'Potentiometer ADC → PWM Dimmer',
      summary: 'Reads 10-bit analog voltage on A0 (0–1023) and maps it to an 8-bit PWM duty cycle (0–255) on Pin ~9!',
      scopeA: 9, scopeB: 13, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: '10kΩ POT (A0)', pin: 'A0', x: 485, y: 270 },
        { id: 'led1', type: 'led', color: '#38BDF8', label: 'PWM LED (~D9)', pin: 9, x: 645, y: 175 }
      ],
      wires: [
        { from: '5V', to: 'pot1_vcc', col: '#EF4444' },
        { from: 'A0', to: 'pot1', col: '#0D9488' },
        { from: '9', to: 'led1', col: '#2563EB' },
        { from: 'GND2', to: 'pot1_gnd', col: '#1E293B' }
      ],
      code: `// Project 04: 10-bit ADC (A0) -> 8-bit PWM (~D9) Dimmer
const int POT_PIN = A0;
const int LED_PIN = 9;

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
    rgbMixer: {
      num: '05', name: 'RGB Color Mixer (3× PWM ~9,~10,~11)',
      summary: 'Drives Red, Green, and Blue channels simultaneously with independent PWM duty cycles for smooth color blending.',
      scopeA: 9, scopeB: 10, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'HUE KNOB (A0)', pin: 'A0', x: 470, y: 275 },
        { id: 'rgb1', type: 'rgb', label: 'RGB LED (~9,~10,~11)', pins: [9, 10, 11], x: 635, y: 185 }
      ],
      wires: [
        { from: '9', to: 'rgb1_r', col: '#EF4444' },
        { from: '10', to: 'rgb1_g', col: '#10B981' },
        { from: '11', to: 'rgb1_b', col: '#2563EB' },
        { from: 'A0', to: 'pot1', col: '#0D9488' }
      ],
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

  analogWrite(R_PIN, r);
  analogWrite(G_PIN, g);
  analogWrite(B_PIN, b);
  Serial.println("Hue=" + hue + " deg | RGB(" + r + "," + g + "," + b + ")");
  delay(180);
}`
    },
    ultrasonic: {
      num: '06', name: 'Ultrasonic Sonar Radar (HC-SR04)',
      summary: 'Measures obstacle distance via 40 kHz echo time (d = t·0.0343/2), lighting danger LEDs and pulsing the piezo alarm!',
      scopeA: 12, scopeB: 8, controls: ['distance'],
      parts: [
        { id: 'us1', type: 'ultrasonic', label: 'HC-SR04 (D7/D6)', x: 510, y: 155 },
        { id: 'ledR', type: 'led', color: '#EF4444', label: 'ALERT (<25cm)', pin: 12, x: 475, y: 310 },
        { id: 'ledG', type: 'led', color: '#10B981', label: 'SAFE', pin: 11, x: 565, y: 310 },
        { id: 'buz1', type: 'buzzer', label: 'ALARM (D8)', pin: 8, x: 675, y: 300 }
      ],
      wires: [
        { from: '7', to: 'us1', col: '#0284C7' },
        { from: '12', to: 'ledR', col: '#EF4444' },
        { from: '11', to: 'ledG', col: '#10B981' },
        { from: '8', to: 'buz1', col: '#F97316' }
      ],
      code: `// Project 06: HC-SR04 Ultrasonic Obstacle Radar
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
    servo: {
      num: '07', name: 'Servo Actuator & Aileron Control',
      summary: 'Steers an SG90 Servo Motor (0°–180°) directly from Potentiometer A0—identical to RC aircraft control surfaces!',
      scopeA: 9, scopeB: 13, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'STICK INPUT (A0)', pin: 'A0', x: 475, y: 270 },
        { id: 'srv1', type: 'servo', label: 'SG90 SERVO (~D9)', pin: 9, x: 645, y: 210 }
      ],
      wires: [
        { from: '5V', to: 'srv1_vcc', col: '#EF4444' },
        { from: '9', to: 'srv1', col: '#F59E0B' },
        { from: 'A0', to: 'pot1', col: '#0D9488' },
        { from: 'GND2', to: 'srv1_gnd', col: '#1E293B' }
      ],
      code: `// Project 07: Servo Control Surface Steering (0..180 deg)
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
    nightLamp: {
      num: '08', name: 'Auto Night Lamp (LDR Light Sensor)',
      summary: 'Uses an LDR voltage divider on A1 to measure ambient sunlight and automatically switch on a high-brightness lamp at dusk!',
      scopeA: 10, scopeB: 13, controls: ['light'],
      parts: [
        { id: 'ldr1', type: 'ldr', label: 'LDR SENSOR (A1)', pin: 'A1', x: 485, y: 255 },
        { id: 'led1', type: 'led', color: '#FBBF24', label: 'STREET LAMP (~D10)', pin: 10, x: 650, y: 195 }
      ],
      wires: [
        { from: '5V', to: 'ldr1_vcc', col: '#EF4444' },
        { from: 'A1', to: 'ldr1', col: '#D97706' },
        { from: '10', to: 'led1', col: '#F59E0B' },
        { from: 'GND2', to: 'ldr1_gnd', col: '#1E293B' }
      ],
      code: `// Project 08: Automatic Dusk-to-Dawn Night Lamp (LDR on A1)
const int LDR_PIN = A1;
const int LAMP    = 10;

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
    tempFan: {
      num: '09', name: 'Smart Temp Cooling Fan + 16×2 LCD',
      summary: 'Reads TMP36 temperature on A2, prints live telemetry on a backlit 16×2 LCD, and ramps cooling fan PWM speed automatically!',
      scopeA: 6, scopeB: 13, controls: ['temp'],
      parts: [
        { id: 'lcd1', type: 'lcd', label: '16×2 CHARACTER LCD', x: 580, y: 125 },
        { id: 'tmp1', type: 'temp', label: 'TMP36 (A2)', pin: 'A2', x: 465, y: 295 },
        { id: 'fan1', type: 'fan', label: 'PWM FAN (~D6)', pin: 6, x: 675, y: 295 }
      ],
      wires: [
        { from: 'A2', to: 'tmp1', col: '#E11D48' },
        { from: '6', to: 'fan1', col: '#0284C7' },
        { from: '12', to: 'lcd1', col: '#059669' },
        { from: '5V', to: 'tmp1_vcc', col: '#EF4444' }
      ],
      code: `// Project 09: Smart Thermal Controller (TMP36 + 16x2 LCD + PWM Fan)
#include <LiquidCrystal.h>
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);
const int FAN_PIN = 6;

void setup() {
  lcd.begin(16, 2);
  pinMode(FAN_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float tempC = readTempC();
  int fanPwm = tempC > 30 ? map(constrain(round(tempC), 30, 60), 30, 60, 90, 255) : 0;
  analogWrite(FAN_PIN, fanPwm);

  lcd.setCursor(0, 0);
  lcd.print("Temp: " + tempC.toFixed(1) + " C     ");
  lcd.setCursor(0, 1);
  lcd.print(fanPwm > 0 ? "FAN: ON (" + Math.round(fanPwm/2.55) + "%)  " : "FAN: STANDBY    ");
  Serial.println("Temp=" + tempC + "C | Fan PWM=" + fanPwm);
  delay(260);
}`
    },
    aeroStabilizer: {
      num: '10', name: 'Aero Wing Pitch & Vibration Stabilizer',
      summary: 'Aerospace closed-loop demo: senses wing pitch (A0), counter-deflects the trim servo (~D9), updates 16×2 telemetry LCD & triggers overload alert!',
      scopeA: 9, scopeB: 13, controls: ['pot'],
      parts: [
        { id: 'lcd1', type: 'lcd', label: 'FLIGHT TELEMETRY LCD', x: 580, y: 120 },
        { id: 'pot1', type: 'pot', label: 'PITCH SENSOR (A0)', pin: 'A0', x: 455, y: 295 },
        { id: 'srv1', type: 'servo', label: 'TRIM SERVO (~D9)', pin: 9, x: 595, y: 295 },
        { id: 'led1', type: 'led', color: '#EF4444', label: 'STALL WARN', pin: 13, x: 725, y: 295 }
      ],
      wires: [
        { from: 'A0', to: 'pot1', col: '#0D9488' },
        { from: '9', to: 'srv1', col: '#F59E0B' },
        { from: '13', to: 'led1', col: '#EF4444' },
        { from: '12', to: 'lcd1', col: '#059669' }
      ],
      code: `// Project 10: Aerospace Closed-Loop Pitch Stabilizer
#include <Servo.h>
#include <LiquidCrystal.h>
Servo trimTab;
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);

void setup() {
  trimTab.attach(9);
  lcd.begin(16, 2);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int pitchDeg = map(analogRead(A0), 0, 1023, -30, 30);
  int cmdServo = constrain(90 - pitchDeg * 2, 15, 165);
  trimTab.write(cmdServo);

  int stall = (abs(pitchDeg) > 18);
  digitalWrite(13, stall ? HIGH : LOW);

  lcd.setCursor(0, 0);
  lcd.print("Pitch: " + (pitchDeg >= 0 ? "+" : "") + pitchDeg + " deg   ");
  lcd.setCursor(0, 1);
  lcd.print(stall ? "!! STALL ALERT !" : "Trim Cmd: " + cmdServo + "d  ");
  Serial.println("Pitch=" + pitchDeg + "d -> Trim=" + cmdServo + "d");
  delay(180);
}`
    }
  };

  /* ---------- Studio UI State ---------- */
  const ui = {
    project: 'blink',
    tool: 'interact', // 'interact' | 'wire' | 'delWire'
    wireStart: null,  // { label, x, y }
    customParts: [],
    customWires: [],
    showVoltages: true,
    fanAngle: 0,
    draggingTarget: null, // 'pot' | 'obstacle'
    t: 0
  };

  function getActiveParts() {
    const pr = PROJECTS[ui.project];
    return (pr ? pr.parts : []).concat(ui.customParts);
  }

  function getPartAnchor(key) {
    const clean = key.replace(/_(gnd|vcc|r|g|b)$/, '');
    const p = getActiveParts().find(x => x.id === clean);
    if (!p) return [520, 220];
    if (key.endsWith('_gnd')) return [p.x + 14, p.y + 30];
    if (key.endsWith('_vcc')) return [p.x - 14, p.y + 30];
    if (key.endsWith('_r')) return [p.x - 14, p.y + 28];
    if (key.endsWith('_g')) return [p.x, p.y + 28];
    if (key.endsWith('_b')) return [p.x + 14, p.y + 28];
    return [p.x, p.y + 28];
  }

  function refreshSerialUI() {
    const box = document.getElementById('ardSerialLog');
    if (!box) return;
    box.textContent = st.serialLog.length ? st.serialLog.join('\n') : '// Serial Monitor (9600 baud) — waiting for output...';
    box.scrollTop = box.scrollHeight;
  }

  function refreshStatusUI() {
    const el = document.getElementById('ardSimStatus');
    const runBtn = document.getElementById('btnArdRun');
    if (el) {
      if (st.lastError) {
        el.textContent = '⚠ Sketch Error: ' + st.lastError;
        el.style.color = 'var(--coral)';
      } else if (st.running) {
        el.textContent = `● RUNNING LIVE · ${PROJECTS[ui.project].name}`;
        el.style.color = 'var(--emerald)';
      } else {
        el.textContent = '⏸ STOPPED — Click ▶ Run Simulation';
        el.style.color = 'var(--subtle)';
      }
    }
    if (runBtn) {
      runBtn.innerHTML = st.running ? '&#9632; Stop Simulation' : '&#9654; Start Simulation';
      runBtn.className = st.running ? 'btn' : 'btn primary';
    }
  }

  function renderEnvControls() {
    const box = document.getElementById('ardEnvControls');
    if (!box) return;
    const pr = PROJECTS[ui.project];
    let html = '';
    if (pr.controls.includes('button')) {
      html += `<button class="btn primary" style="width:100%;justify-content:center;margin-bottom:8px;"
        onmousedown="ArduinoStudio.setButton(true)" onmouseup="ArduinoStudio.setButton(false)"
        onmouseleave="ArduinoStudio.setButton(false)" ontouchstart="ArduinoStudio.setButton(true)" ontouchend="ArduinoStudio.setButton(false)">
        &#128308; Hold Breadboard Pushbutton (Pin D2)</button>`;
    }
    if (pr.controls.includes('pot')) {
      html += `<div class="control-group"><div class="control-top"><span>Potentiometer A0 (Drag Knob or Slide)</span><code id="ardLblPot">${st.env.potVal} (${((st.env.potVal / 1023) * 5).toFixed(2)}V)</code></div>
        <input type="range" min="0" max="1023" step="4" value="${st.env.potVal}" oninput="ArduinoStudio.setEnv('potVal', this.value)"></div>`;
    }
    if (pr.controls.includes('distance')) {
      html += `<div class="control-group"><div class="control-top"><span>HC-SR04 Obstacle Distance</span><code id="ardLblDist">${st.env.distanceCm} cm</code></div>
        <input type="range" min="5" max="120" step="1" value="${st.env.distanceCm}" oninput="ArduinoStudio.setEnv('distanceCm', this.value)"></div>`;
    }
    if (pr.controls.includes('light')) {
      html += `<div class="control-group"><div class="control-top"><span>Ambient Sunlight (LDR A1)</span><code id="ardLblLight">${st.env.lightPct}%</code></div>
        <input type="range" min="0" max="100" step="1" value="${st.env.lightPct}" oninput="ArduinoStudio.setEnv('lightPct', this.value)"></div>`;
    }
    if (pr.controls.includes('temp')) {
      html += `<div class="control-group"><div class="control-top"><span>Ambient Temp (TMP36 A2)</span><code id="ardLblTemp">${st.env.tempC.toFixed(1)} °C</code></div>
        <input type="range" min="15" max="62" step="0.5" value="${st.env.tempC}" oninput="ArduinoStudio.setEnv('tempC', this.value)"></div>`;
    }
    if (!html) {
      html = `<div class="ard-tip">Watch the live Arduino UNO LEDs, breadboard components, oscilloscope, and Serial Monitor—or edit the C++ code on the right and hit <strong>Run Code</strong>!</div>`;
    }
    box.innerHTML = html;
  }

  function renderProjectList() {
    const list = document.getElementById('ardProjectList');
    if (!list) return;
    list.innerHTML = Object.keys(PROJECTS).map(k => {
      const p = PROJECTS[k];
      return `<button class="ard-proj-btn ${k === ui.project ? 'active' : ''}" data-proj="${k}" onclick="ArduinoStudio.loadProject('${k}')">
        <span class="ard-proj-num">${p.num}</span>
        <span><strong>${p.name}</strong><small>${p.summary}</small></span>
      </button>`;
    }).join('');
  }

  function loadProject(key) {
    if (!PROJECTS[key]) return;
    ui.project = key;
    ui.customParts = [];
    ui.customWires = [];
    ui.wireStart = null;
    const pr = PROJECTS[key];
    st.scope.pinA = pr.scopeA;
    st.scope.pinB = pr.scopeB;
    const ed = document.getElementById('ardCodeEditor');
    if (ed) ed.value = pr.code;
    renderProjectList();
    renderEnvControls();
    startSimulation();
  }

  function startSimulation() {
    const ed = document.getElementById('ardCodeEditor');
    const code = ed ? ed.value : PROJECTS[ui.project].code;
    runner.runSketch(code, refreshSerialUI, () => refreshStatusUI());
    refreshSerialUI();
    refreshStatusUI();
  }

  function toggleSimulation() {
    if (st.running) {
      runner.stop();
      refreshStatusUI();
    } else {
      startSimulation();
    }
  }

  /* ---------- High-DPI Cirkit-Style Canvas Renderer (Arduino UNO + Breadboard) ---------- */
  function drawUnoBoard(ctx) {
    const x = 32, y = 66, w = 298, h = 322;
    // Drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    // Iconic Arduino Teal PCB
    const pcb = ctx.createLinearGradient(x, y, x + w, y + h);
    pcb.addColorStop(0, '#008B94'); pcb.addColorStop(1, '#00626B');
    ctx.fillStyle = pcb;
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();

    // USB-B Silver Connector (left-top) & DC Barrel Jack (left-bottom)
    ctx.fillStyle = '#CBD5E1'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.4;
    ctx.fillRect(x - 14, y + 36, 46, 56); ctx.strokeRect(x - 14, y + 36, 46, 56);
    ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#475569';
    ctx.fillRect(x - 10, y + 225, 44, 48); ctx.strokeRect(x - 10, y + 225, 44, 48);

    // ATmega328P-PU DIP-28 Microcontroller IC
    ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
    ctx.fillRect(x + 128, y + 194, 134, 44); ctx.strokeRect(x + 128, y + 194, 134, 44);
    ctx.fillStyle = '#94A3B8';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(x + 133 + i * 9.2, y + 188, 4.5, 6);
      ctx.fillRect(x + 133 + i * 9.2, y + 238, 4.5, 6);
    }
    ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText('ATMEGA328P-PU', x + 195, y + 220);

    // 16 MHz Crystal + Reset Button
    ctx.fillStyle = '#E2E8F0'; roundRect(ctx, x + 82, y + 132, 28, 12, 5); ctx.fill();
    ctx.fillStyle = '#E11D48'; ctx.beginPath(); ctx.arc(x + 56, y + 24, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 1.5; ctx.stroke();

    // Board Silkscreen Title
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 17px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ARDUINO', x + 98, y + 122);
    ctx.fillStyle = '#CCFBF1'; ctx.font = '700 12px JetBrains Mono, monospace';
    ctx.fillText('UNO R3', x + 188, y + 122);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '600 8.5px JetBrains Mono, monospace';
    ctx.fillText('DIGITAL (PWM ~)', x + 120, y + 40);
    ctx.fillText('POWER       ANALOG IN', x + 100, y + 286);

    // On-board LEDs: ON (Green), L (Pin 13 Amber), TX/RX (Amber)
    const now = performance.now();
    const drawOnboardLED = (lx, ly, lbl, on, col) => {
      ctx.fillStyle = on ? col : 'rgba(15,23,42,0.55)';
      if (on) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillRect(lx, ly, 10, 6); ctx.restore(); }
      else ctx.fillRect(lx, ly, 10, 6);
      ctx.fillStyle = '#E2E8F0'; ctx.font = '700 7.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText(lbl, lx + 14, ly + 6);
    };
    drawOnboardLED(x + 248, y + 104, 'ON', st.running, '#34D399');
    drawOnboardLED(x + 248, y + 122, 'L', st.running && (st.digitalOut[13] === 1 || st.pwmOut[13] > 20), '#FBBF24');
    drawOnboardLED(x + 248, y + 140, 'TX', st.running && now < st.txBlinkUntil, '#FB923C');

    // Black Female Pin Header Strips (Top Digital & Bottom Power/Analog)
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(82, 76, 248, 20);
    ctx.fillRect(114, 358, 192, 20);

    UNO_TOP_PINS.forEach((lbl) => {
      const [px, py] = getUnoPinXY(lbl);
      const isPwm = ['3', '5', '6', '9', '10', '11'].includes(lbl);
      const pNum = parseInt(lbl, 10);
      const isHi = !isNaN(pNum) && st.running && (st.digitalOut[pNum] === 1 || st.pwmOut[pNum] > 10);
      ctx.fillStyle = isHi ? '#FBBF24' : '#334155';
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.fillStyle = isPwm ? '#7DD3FC' : '#E2E8F0';
      ctx.font = '700 8px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(isPwm ? `~${lbl}` : lbl, px, py - 11);
    });

    UNO_BOT_PINS.forEach((lbl) => {
      const [px, py] = getUnoPinXY(lbl);
      ctx.fillStyle = lbl === '5V' ? '#EF4444' : (lbl.startsWith('GND') ? '#64748B' : '#334155');
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 8px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(lbl === 'GND2' ? 'GND' : lbl, px, py + 17);
    });
  }

  function drawBreadboard(ctx) {
    const x = 374, y = 66, w = 416, h = 322;
    ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();

    // Red +5V & Blue GND Power Rails
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 18); ctx.lineTo(x + w - 16, y + 18); ctx.stroke();
    ctx.strokeStyle = '#2563EB';
    ctx.beginPath(); ctx.moveTo(x + 16, y + 32); ctx.lineTo(x + w - 16, y + 32); ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.beginPath(); ctx.moveTo(x + 16, y + h - 32); ctx.lineTo(x + w - 16, y + h - 32); ctx.stroke();
    ctx.strokeStyle = '#2563EB';
    ctx.beginPath(); ctx.moveTo(x + 16, y + h - 18); ctx.lineTo(x + w - 16, y + h - 18); ctx.stroke();

    // Center DIP Trench
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(x + 14, y + h / 2 - 7, w - 28, 14);

    // Tie-Point Holes Matrix
    ctx.fillStyle = '#94A3B8';
    for (let cx = x + 26; cx <= x + w - 24; cx += 18) {
      for (let r = 0; r < 5; r++) {
        ctx.fillRect(cx - 1.5, y + 54 + r * 18, 3, 3);
        ctx.fillRect(cx - 1.5, y + 186 + r * 18, 3, 3);
      }
    }
    ctx.fillStyle = '#64748B'; ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'right';
    ctx.fillText('HALF-SIZE PROTOTYPING BREADBOARD', x + w - 14, y + h - 4);
  }

  function drawCurvedWire(ctx, p0, p1, col) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    const mx = (p0[0] + p1[0]) * 0.5;
    const cy = Math.min(p0[1], p1[1]) - 36;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1] + 2); ctx.quadraticCurveTo(mx, cy + 2, p1[0], p1[1] + 2); ctx.stroke();
    ctx.strokeStyle = col || '#38BDF8'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(mx, cy, p1[0], p1[1]); ctx.stroke();
    // Wire pin tips
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath(); ctx.arc(p0[0], p0[1], 3.2, 0, Math.PI * 2); ctx.arc(p1[0], p1[1], 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawComponent(ctx, part) {
    const { x, y, type, label } = part;
    ctx.save();
    if (type === 'led') {
      const p = part.pin;
      const duty = st.running ? (st.pwmOut[p] >= 0 ? st.pwmOut[p] / 255 : (st.digitalOut[p] ? 1 : 0)) : 0;
      // 220 Ohm Resistor beside LED
      ctx.fillStyle = '#D6B88C'; ctx.fillRect(x - 10, y + 22, 20, 9);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(x - 6, y + 22, 3, 9); ctx.fillRect(x - 1, y + 22, 3, 9);
      ctx.fillStyle = '#78350F'; ctx.fillRect(x + 4, y + 22, 3, 9);
      // Glowing Radial Halo
      if (duty > 0.03) {
        const g = ctx.createRadialGradient(x, y, 4, x, y, 46);
        g.addColorStop(0, part.color);
        g.addColorStop(0.45, part.color + '88');
        g.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.min(1, 0.25 + duty * 0.85);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = duty > 0.05 ? part.color : '#CBD5E1';
      ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(x - 5, y - 5, 4.5, 0, Math.PI * 2); ctx.fill();
      if (ui.showVoltages && st.running) {
        drawTag(ctx, x, y - 26, `${(duty * 5).toFixed(1)}V (${Math.round(duty * 100)}%)`, duty > 0.1 ? '#1D4ED8' : '#475569');
      }
    } else if (type === 'rgb') {
      const r = st.running && st.pwmOut[9] >= 0 ? st.pwmOut[9] : 0;
      const g = st.running && st.pwmOut[10] >= 0 ? st.pwmOut[10] : 0;
      const b = st.running && st.pwmOut[11] >= 0 ? st.pwmOut[11] : 0;
      const col = `rgb(${r},${g},${b})`;
      if (r + g + b > 20) {
        const rg = ctx.createRadialGradient(x, y, 4, x, y, 56);
        rg.addColorStop(0, col); rg.addColorStop(1, 'transparent');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 56, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = (r + g + b > 10) ? col : '#E2E8F0';
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawTag(ctx, x, y - 32, `RGB(${r},${g},${b})`, '#0F172A');
    } else if (type === 'button') {
      const down = st.env.buttonPressed;
      ctx.fillStyle = '#334155'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
      roundRect(ctx, x - 24, y - 24, 48, 48, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = down ? '#EF4444' : '#1E293B';
      ctx.beginPath(); ctx.arc(x, y, down ? 13 : 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 1.5; ctx.stroke();
      drawTag(ctx, x, y - 34, down ? 'PRESSED (0V)' : 'CLICK BUTTON', down ? '#E11D48' : '#334155');
    } else if (type === 'pot') {
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      const ang = -Math.PI * 1.25 + (st.env.potVal / 1023) * (Math.PI * 1.5);
      ctx.strokeStyle = '#E11D48'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14); ctx.stroke();
      drawTag(ctx, x, y - 34, `A0: ${st.env.potVal} (${((st.env.potVal / 1023) * 5).toFixed(2)}V)`, '#0D9488');
    } else if (type === 'buzzer') {
      const active = st.running && st.buzzerFreq > 20;
      if (active) {
        for (let k = 1; k <= 3; k++) {
          const rad = 22 + ((ui.t * 28 + k * 14) % 34);
          ctx.strokeStyle = `rgba(249,115,22,${(1 - (rad - 22) / 34).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#64748B'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      drawTag(ctx, x, y - 32, active ? `TONE ${st.buzzerFreq} Hz` : 'SILENT', active ? '#EA580C' : '#475569');
    } else if (type === 'ultrasonic') {
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
      roundRect(ctx, x - 48, y - 22, 96, 44, 6); ctx.fill(); ctx.stroke();
      // Twin metallic transducers
      [-24, 24].forEach(dx => {
        ctx.fillStyle = '#CBD5E1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(x + dx, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(x + dx, y, 8, 0, Math.PI * 2); ctx.fill();
      });
      // Animated sonar ping wave & draggable obstacle target on the right!
      const obsX = x + 76 + ((st.env.distanceCm - 5) / 115) * 155;
      if (st.running) {
        const waveR = 16 + ((ui.t * 48) % Math.max(20, obsX - (x + 48)));
        ctx.strokeStyle = 'rgba(14,165,233,0.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x + 48, y, waveR, -0.45, 0.45); ctx.stroke();
      }
      ctx.fillStyle = st.env.distanceCm < 25 ? '#E11D48' : '#0EA5E9';
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
      roundRect(ctx, obsX, y - 28, 20, 56, 5); ctx.fill(); ctx.stroke();
      drawTag(ctx, (x + 48 + obsX) / 2, y - 34, `${st.env.distanceCm} cm (Drag Target)`, st.env.distanceCm < 25 ? '#E11D48' : '#0284C7');
    } else if (type === 'servo') {
      const angDeg = st.servoAngles[part.pin] !== undefined ? st.servoAngles[part.pin] : 90;
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.8;
      roundRect(ctx, x - 34, y - 22, 68, 44, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(x + 10, y, 9, 0, Math.PI * 2); ctx.fill();
      // Rotating white servo horn
      const rad = ((angDeg - 90) * Math.PI) / 180;
      ctx.save(); ctx.translate(x + 10, y); ctx.rotate(rad);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.5;
      roundRect(ctx, -6, -42, 12, 48, 5); ctx.fill(); ctx.stroke();
      ctx.restore();
      drawTag(ctx, x, y - 48, `SERVO: ${angDeg}°`, '#D97706');
    } else if (type === 'ldr') {
      const pct = st.env.lightPct;
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 44);
      glow.addColorStop(0, `rgba(250,204,21,${(pct / 120).toFixed(2)})`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#B45309'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 10, y - 6); ctx.lineTo(x + 10, y - 6); ctx.lineTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x - 10, y + 6); ctx.lineTo(x + 10, y + 6); ctx.stroke();
      drawTag(ctx, x, y - 32, `LIGHT: ${pct}%`, '#B45309');
    } else if (type === 'temp') {
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, 17, Math.PI, 0); ctx.lineTo(x + 17, y + 12); ctx.lineTo(x - 17, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.font = '700 8px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('TMP36', x, y + 4);
      drawTag(ctx, x, y - 28, `${st.env.tempC.toFixed(1)} °C`, st.env.tempC > 34 ? '#E11D48' : '#0284C7');
    } else if (type === 'fan') {
      const pwm = st.running && st.pwmOut[part.pin] >= 0 ? st.pwmOut[part.pin] : 0;
      ui.fanAngle += (pwm / 255) * 0.42;
      ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      roundRect(ctx, x - 32, y - 32, 64, 64, 10); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.rotate(ui.fanAngle);
      for (let b = 0; b < 5; b++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.fillStyle = pwm > 10 ? '#38BDF8' : '#64748B';
        ctx.beginPath(); ctx.ellipse(12, 0, 12, 5, 0.25, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawTag(ctx, x, y - 42, pwm > 0 ? `FAN ${Math.round(pwm / 2.55)}% PWM` : 'FAN OFF', pwm > 0 ? '#0284C7' : '#475569');
    } else if (type === 'lcd') {
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2;
      roundRect(ctx, x - 118, y - 36, 236, 72, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.running ? '#84CC16' : '#365314';
      ctx.fillRect(x - 104, y - 24, 208, 48);
      ctx.fillStyle = '#0F172A'; ctx.font = '800 13.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText((st.lcdLines[0] || '').slice(0, 16), x - 96, y - 4);
      ctx.fillText((st.lcdLines[1] || '').slice(0, 16), x - 96, y + 16);
    }
    // Component Caption
    ctx.fillStyle = '#334155'; ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(label || '', x, y + 48);
    ctx.restore();
  }

  function drawTag(ctx, x, y, txt, bg) {
    ctx.font = '700 8.5px JetBrains Mono, monospace';
    const w = ctx.measureText(txt).width + 10;
    ctx.fillStyle = bg;
    roundRect(ctx, x - w / 2, y - 10, w, 16, 4); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
    ctx.fillText(txt, x, y + 1);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawWorkbench() {
    const c = document.getElementById('ardCanvas');
    if (!c) return;
    const sec = document.getElementById('ard-part-sim');
    if (sec && !sec.classList.contains('active')) return;

    ui.t += 0.04;
    if (st.running) runner.sampleScope();

    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;

    // Clean Cirkit-style blueprint dot-grid canvas backdrop
    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(148,163,184,0.18)';
    for (let gx = 18; gx < w; gx += 22) {
      for (let gy = 18; gy < h; gy += 22) ctx.fillRect(gx, gy, 1.5, 1.5);
    }

    // Header HUD inside canvas
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`CIRKIT-STYLE ARDUINO WORKBENCH · TOOL: ${ui.tool.toUpperCase()} · ${st.running ? 'POWER ON (5.0V USB)' : 'STANDBY'}`, 16, 22);

    drawUnoBoard(ctx);
    drawBreadboard(ctx);

    // Draw preset + custom curved jumper wires
    const pr = PROJECTS[ui.project];
    (pr ? pr.wires : []).forEach(wr => {
      drawCurvedWire(ctx, getUnoPinXY(wr.from), getPartAnchor(wr.to), wr.col);
    });
    ui.customWires.forEach(wr => {
      drawCurvedWire(ctx, wr.p0, wr.p1, wr.col);
    });

    // Draw all components
    getActiveParts().forEach(p => drawComponent(ctx, p));

    // Pending custom wire anchor highlight
    if (ui.wireStart) {
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(ui.wireStart.x, ui.wireStart.y, 9, 0, Math.PI * 2); ctx.stroke();
    }

    drawScope();
  }

  function drawScope() {
    const c = document.getElementById('ardScopeCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#070E1D'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }

    const plotTrace = (arr, col, yBot, yH) => {
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < arr.length; i++) {
        const px = 12 + (i / (arr.length - 1)) * (w - 24);
        const py = yBot - (arr[i] / 5.0) * yH;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    plotTrace(st.scope.samplesA, '#38BDF8', 42, 26);
    plotTrace(st.scope.samplesB, '#FBBF24', 82, 26);
    plotTrace(st.scope.analogTrace, '#34D399', 82, 62);

    ctx.font = '700 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = '#38BDF8'; ctx.fillText(`CH1 D${st.scope.pinA} (0–5V)`, 14, 13);
    ctx.fillStyle = '#FBBF24'; ctx.fillText(`CH2 D${st.scope.pinB} (0–5V)`, 145, 13);
    ctx.fillStyle = '#34D399'; ctx.fillText(`A0 ANALOG (${((st.env.potVal / 1023) * 5).toFixed(2)}V)`, 280, 13);
  }

  /* ---------- Interactive Canvas Clicking & Dragging ---------- */
  function bindCanvas() {
    const c = document.getElementById('ardCanvas');
    if (!c || c._ardBound) return;
    c._ardBound = true;

    const toXY = (e) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
    };

    c.addEventListener('mousedown', (e) => {
      const [mx, my] = toXY(e);
      if (ui.tool === 'wire') {
        if (!ui.wireStart) {
          ui.wireStart = { x: mx, y: my };
        } else {
          const cols = ['#38BDF8', '#F59E0B', '#10B981', '#EC4899', '#A855F7'];
          ui.customWires.push({ p0: [ui.wireStart.x, ui.wireStart.y], p1: [mx, my], col: cols[ui.customWires.length % cols.length] });
          ui.wireStart = null;
        }
        return;
      }
      if (ui.tool === 'delWire') {
        if (ui.customWires.length) ui.customWires.pop();
        return;
      }

      // Direct interaction with Breadboard Pushbutton, Potentiometer, or Ultrasonic Obstacle!
      const parts = getActiveParts();
      for (const p of parts) {
        if (p.type === 'button' && Math.hypot(mx - p.x, my - p.y) < 30) {
          st.env.buttonPressed = true;
          return;
        }
        if (p.type === 'pot' && Math.hypot(mx - p.x, my - p.y) < 32) {
          ui.draggingTarget = 'pot';
          return;
        }
        if (p.type === 'ultrasonic' && my > p.y - 36 && my < p.y + 36 && mx > p.x + 50) {
          ui.draggingTarget = 'obstacle';
          updateObstacleFromX(mx, p.x);
          return;
        }
      }
    });

    const updateObstacleFromX = (mx, ux) => {
      const frac = Math.max(0, Math.min(1, (mx - (ux + 76)) / 155));
      st.env.distanceCm = Math.round(5 + frac * 115);
      renderEnvControls();
    };

    window.addEventListener('mousemove', (e) => {
      if (!ui.draggingTarget) return;
      const [mx, my] = toXY(e);
      if (ui.draggingTarget === 'pot') {
        const pot = getActiveParts().find(p => p.type === 'pot');
        if (pot) {
          const ang = Math.atan2(my - pot.y, mx - pot.x);
          const norm = Math.max(0, Math.min(1, (ang + Math.PI * 1.25) / (Math.PI * 1.5)));
          st.env.potVal = Math.round(norm * 1023);
          renderEnvControls();
        }
      } else if (ui.draggingTarget === 'obstacle') {
        const us = getActiveParts().find(p => p.type === 'ultrasonic');
        if (us) updateObstacleFromX(mx, us.x);
      }
    });

    window.addEventListener('mouseup', () => {
      st.env.buttonPressed = false;
      ui.draggingTarget = null;
    });
  }

  /* ---------- Part 1: Interactive Arduino UNO Pinout & Anatomy Inspector ---------- */
  const PINOUT_INFO = {
    mcu: {
      title: 'ATmega328P-PU Microcontroller (The Brain)',
      specs: '8-bit AVR · 16 MHz Clock · 32 KB Flash · 2 KB SRAM · 1 KB EEPROM',
      body: 'This 28-pin black chip executes your compiled C++ sketch (setup & loop) 16 million instructions per second. It reads voltages from sensors, runs your math/if-else logic, and flips output pins between 0V and 5V!'
    },
    digital: {
      title: 'Digital I/O Pins (D0 – D13)',
      specs: 'Logic LOW = 0V · Logic HIGH = 5V · Safe Current = 20 mA (Abs Max 40 mA)',
      body: 'Use pinMode(pin, OUTPUT/INPUT_PULLUP), digitalWrite(), and digitalRead() to control LEDs, relays, buzzers, and pushbuttons. Pins D0 (RX) and D1 (TX) carry USB Serial communication; Pin D13 connects to the built-in amber LED!'
    },
    pwm: {
      title: 'PWM (~) Analog-Emulation Pins (~3, ~5, ~6, ~9, ~10, ~11)',
      specs: '8-bit Duty Cycle (0..255) · 490 Hz / 980 Hz Switching',
      body: 'Marked with a tilde (~), these 6 pins rapidly switch 5V ON and OFF hundreds of times per second using analogWrite(pin, 0..255). By varying the ON-time (duty cycle), you smoothly dim LEDs, vary DC fan RPM, and steer Servo motors!'
    },
    analog: {
      title: 'Analog Input Pins (A0 – A5 · 10-Bit ADC)',
      specs: '0.0V to 5.0V -> Integer 0 to 1023 (4.88 mV per step)',
      body: 'Real-world sensors (potentiometers, temperature sensors, LDR light cells, strain gauges, accelerometers) output smooth continuous voltages. The built-in 10-bit Analog-to-Digital Converter turns 0–5V into a clean number from 0 to 1023 via analogRead(A0)!'
    },
    power: {
      title: 'Power Supply & Ground Rails (3.3V, 5V, GND, Vin)',
      specs: 'USB 5V Input OR DC Jack 7–12V Regulated Down to 5V & 3.3V',
      body: 'Every circuit needs a complete loop back to GND (0V reference)! Use the 5V pin to power sensors/servos (up to ~400 mA on USB), 3.3V for delicate Bluetooth/IMU chips, and Vin when feeding a 9V battery directly.'
    },
    usb: {
      title: 'USB-B Port & Serial Bridge (ATmega16U2)',
      specs: '5V Power + Code Upload + 9600–115200 Baud Serial Monitor',
      body: 'Supplies regulated 5V power from your laptop, uploads your compiled C++ sketch into Flash memory, and streams live debugging telemetry back to your Serial Monitor via Serial.println()!'
    }
  };

  function selectAnatomy(key) {
    const d = PINOUT_INFO[key];
    if (!d) return;
    document.querySelectorAll('.uno-part-btn').forEach(b => b.classList.toggle('active', b.dataset.part === key));
    document.querySelectorAll('.uno-hotspot').forEach(h => h.classList.toggle('active', h.dataset.part === key));
    const card = document.getElementById('unoAnatomyCard');
    if (card) {
      card.innerHTML = `
        <div class="eyebrow" style="margin-bottom:4px;">Selected Hardware Block</div>
        <h3 style="font-family:'Newsreader',serif;font-size:1.3rem;margin-bottom:6px;">${d.title}</h3>
        <div style="font-family:'JetBrains Mono',monospace;font-size:0.74rem;color:var(--cobalt);background:var(--cobalt-soft);padding:6px 10px;border-radius:8px;margin-bottom:10px;font-weight:600;">${d.specs}</div>
        <p style="font-size:0.87rem;color:var(--muted);line-height:1.6;margin:0;">${d.body}</p>`;
    }
  }

  function init() {
    bindCanvas();
    selectAnatomy('mcu');
    loadProject('blink');
    (function loop() {
      drawWorkbench();
      requestAnimationFrame(loop);
    })();
  }

  return {
    init, loadProject, startSimulation, toggleSimulation, selectAnatomy,
    setTool(t) {
      ui.tool = t; ui.wireStart = null;
      document.querySelectorAll('.ard-tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
    },
    addExtraPart(type) {
      const idx = ui.customParts.length;
      const x = 440 + (idx % 3) * 115;
      const y = 340 - Math.floor(idx / 3) * 85;
      if (type === 'led') ui.customParts.push({ id: 'cled' + idx, type: 'led', color: '#34D399', label: 'EXTRA LED (D13)', pin: 13, x, y });
      else if (type === 'buzzer') ui.customParts.push({ id: 'cbuz' + idx, type: 'buzzer', label: 'EXTRA BUZZER', pin: 8, x, y });
      else if (type === 'servo') ui.customParts.push({ id: 'csrv' + idx, type: 'servo', label: 'EXTRA SERVO (D9)', pin: 9, x, y });
    },
    setButton(v) { st.env.buttonPressed = !!v; },
    setEnv(k, v) {
      st.env[k] = parseFloat(v);
      const mapLbl = {
        potVal: ['ardLblPot', `${st.env.potVal} (${((st.env.potVal / 1023) * 5).toFixed(2)}V)`],
        distanceCm: ['ardLblDist', `${st.env.distanceCm} cm`],
        lightPct: ['ardLblLight', `${st.env.lightPct}%`],
        tempC: ['ardLblTemp', `${st.env.tempC.toFixed(1)} °C`]
      };
      if (mapLbl[k]) {
        const el = document.getElementById(mapLbl[k][0]);
        if (el) el.textContent = mapLbl[k][1];
      }
    },
    toggleSound() {
      runner.setSound(!runner.isSoundOn());
      const b = document.getElementById('btnArdSound');
      if (b) b.innerHTML = runner.isSoundOn() ? '&#128266; Sound On' : '&#128263; Sound Off';
    },
    clearSerial() { st.serialLog = []; refreshSerialUI(); },
    resetProject() { loadProject(ui.project); },
    projectCount: Object.keys(PROJECTS).length
  };
})();
