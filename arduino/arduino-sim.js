/* ============================================================================
 * kapushenoy.com/arduino — Cirkit/Wokwi-Style Interactive Arduino Simulator v2
 *  - 16 Complete Interactive Projects covering:
 *      • Basics (5): Blink, Traffic Light, Pushbutton, Pot PWM, RGB Mixer
 *      • Sensors (3): HC-SR04 Ultrasonic, LDR Night Lamp, TMP36 MOSFET Fan + LCD
 *      • Drivers & Motors (6): SG90 Servo, L298N H-Bridge DC Motor,
 *        A4988 + NEMA-17 Stepper, ULN2003 + 28BYJ-48 Stepper,
 *        HC-SR501 PIR + 5V Opto-Relay + 230V Lamp, 30A BLDC ESC + Drone Prop
 *      • Displays & IoT (2): MPU6050 6-Axis IMU + 0.96" I2C OLED Horizon,
 *        Smart Lab Safety Node (DHT22 + MQ-2 Gas + OLED + Relay + Alarm)
 *  - Photorealistic UNO R3, Breadboard, Drivers, Motors, Sensors & OLED Canvas
 *  - Animated Current-Flow Pulses on Active Wires + Direct Canvas Interaction
 *  - Live Pinout Wiring Strip + 3-Channel Oscilloscope + Serial Monitor
 * ============================================================================ */

window.ArduinoStudio = (function () {
  'use strict';

  const runner = window.ArduinoEngine.createRunner();
  const st = runner.state;

  /* ---------- Exact Pin Coordinates on the 820x440 Circuit Canvas ---------- */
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

  /* ---------- 16 Complete Interactive Arduino Projects ---------- */
  const PROJECTS = {
    blink: {
      num: '01', cat: 'basics', name: 'Blink & External LED (Pin 13)',
      summary: 'Classic digital output: toggles Pin 13 HIGH (5V) and LOW (0V) through a 220 Ω current-limiting resistor.',
      wiring: ['D13 → 220Ω → LED (+)', 'LED (−) → GND', 'On-board LED "L" mirrors D13'],
      scopeA: 13, scopeB: 13, controls: [],
      parts: [
        { id: 'led1', type: 'led', color: '#EF4444', label: 'D13 RED LED', pin: 13, x: 555, y: 195 }
      ],
      wires: [
        { from: '13', to: 'led1', col: '#EF4444', pin: 13 },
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
      num: '02', cat: 'basics', name: 'Traffic Light FSM (D11–D13)',
      summary: '3-state finite-state machine sequencing Red, Amber, and Green LEDs across Digital Pins 13, 12, and 11.',
      wiring: ['D13 → Red LED', 'D12 → Amber LED', 'D11 → Green LED', 'Common Cathode → GND'],
      scopeA: 13, scopeB: 11, controls: [],
      parts: [
        { id: 'ledR', type: 'led', color: '#EF4444', label: 'RED (D13)', pin: 13, x: 470, y: 195 },
        { id: 'ledY', type: 'led', color: '#F59E0B', label: 'AMBER (D12)', pin: 12, x: 575, y: 195 },
        { id: 'ledG', type: 'led', color: '#10B981', label: 'GREEN (D11)', pin: 11, x: 680, y: 195 }
      ],
      wires: [
        { from: '13', to: 'ledR', col: '#EF4444', pin: 13 },
        { from: '12', to: 'ledY', col: '#F59E0B', pin: 12 },
        { from: '11', to: 'ledG', col: '#10B981', pin: 11 },
        { from: 'GND', to: 'ledR_gnd', col: '#1E293B' }
      ],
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

    button: {
      num: '03', cat: 'basics', name: 'Pushbutton INPUT_PULLUP + Piezo',
      summary: 'Click & hold the tactile button on the breadboard (or control bar) to read Pin D2 and trigger LED + 880 Hz Piezo!',
      wiring: ['Button → D2 & GND (INPUT_PULLUP)', 'Status LED → D13', 'Piezo Buzzer → D8'],
      scopeA: 13, scopeB: 8, controls: ['button'],
      parts: [
        { id: 'btn1', type: 'button', label: 'PUSH BUTTON (D2)', pin: 2, x: 470, y: 270 },
        { id: 'led1', type: 'led', color: '#38BDF8', label: 'STATUS LED (D13)', pin: 13, x: 580, y: 170 },
        { id: 'buz1', type: 'buzzer', label: 'PIEZO (D8)', pin: 8, x: 690, y: 255 }
      ],
      wires: [
        { from: '2', to: 'btn1', col: '#8B5CF6', pin: 2 },
        { from: '13', to: 'led1', col: '#0284C7', pin: 13 },
        { from: '8', to: 'buz1', col: '#F97316', pin: 8 },
        { from: 'GND', to: 'btn1_gnd', col: '#1E293B' }
      ],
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

    potDimmer: {
      num: '04', cat: 'basics', name: 'Potentiometer ADC → PWM Dimmer',
      summary: 'Reads 10-bit analog voltage on A0 (0–1023) and maps it to an 8-bit hardware PWM duty cycle (0–255) on ~D9!',
      wiring: ['10kΩ Pot Wiper → A0', 'Pot Ends → 5V & GND', 'PWM LED → ~D9 → 220Ω → GND'],
      scopeA: 9, scopeB: 13, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: '10kΩ POT (A0)', pin: 'A0', x: 485, y: 265 },
        { id: 'led1', type: 'led', color: '#38BDF8', label: 'PWM LED (~D9)', pin: 9, x: 655, y: 185 }
      ],
      wires: [
        { from: '5V', to: 'pot1_vcc', col: '#EF4444' },
        { from: 'A0', to: 'pot1', col: '#0D9488' },
        { from: '9', to: 'led1', col: '#2563EB', pin: 9 },
        { from: 'GND2', to: 'pot1_gnd', col: '#1E293B' }
      ],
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

    rgbMixer: {
      num: '05', cat: 'basics', name: 'RGB Color Mixer (3× PWM ~9,~10,~11)',
      summary: 'Blends Red, Green, and Blue channels simultaneously with 3 independent hardware PWM signals.',
      wiring: ['Red → ~D9', 'Green → ~D10', 'Blue → ~D11', 'Hue Dial → A0'],
      scopeA: 9, scopeB: 10, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'HUE KNOB (A0)', pin: 'A0', x: 475, y: 265 },
        { id: 'rgb1', type: 'rgb', label: 'RGB LED (~9,~10,~11)', pins: [9, 10, 11], x: 645, y: 190 }
      ],
      wires: [
        { from: '9', to: 'rgb1_r', col: '#EF4444', pin: 9 },
        { from: '10', to: 'rgb1_g', col: '#10B981', pin: 10 },
        { from: '11', to: 'rgb1_b', col: '#2563EB', pin: 11 },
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

  analogWrite(R_PIN, r); analogWrite(G_PIN, g); analogWrite(B_PIN, b);
  Serial.println("Hue=" + hue + " deg | RGB(" + r + "," + g + "," + b + ")");
  delay(180);
}`
    },

    ultrasonic: {
      num: '06', cat: 'sensors', name: 'HC-SR04 Ultrasonic Sonar Radar',
      summary: 'Drag the obstacle target on the canvas to measure 40 kHz echo distance (d = t·0.0343/2) and trigger alerts!',
      wiring: ['HC-SR04 TRIG → D7 · ECHO → D6', 'Alert LED → D12', 'Safe LED → D11', 'Piezo → D8'],
      scopeA: 12, scopeB: 8, controls: ['distance'],
      parts: [
        { id: 'us1', type: 'ultrasonic', label: 'HC-SR04 (D7/D6)', x: 510, y: 155 },
        { id: 'ledR', type: 'led', color: '#EF4444', label: 'ALERT (<25cm)', pin: 12, x: 470, y: 305 },
        { id: 'ledG', type: 'led', color: '#10B981', label: 'SAFE (D11)', pin: 11, x: 575, y: 305 },
        { id: 'buz1', type: 'buzzer', label: 'ALARM (D8)', pin: 8, x: 685, y: 295 }
      ],
      wires: [
        { from: '7', to: 'us1', col: '#0284C7', pin: 7 },
        { from: '12', to: 'ledR', col: '#EF4444', pin: 12 },
        { from: '11', to: 'ledG', col: '#10B981', pin: 11 },
        { from: '8', to: 'buz1', col: '#F97316', pin: 8 }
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

    nightLamp: {
      num: '07', cat: 'sensors', name: 'Auto Dusk-to-Dawn Night Lamp (LDR)',
      summary: 'LDR voltage divider on A1 measures ambient light and smoothly ramps a warm street lamp via PWM ~D10 at dusk!',
      wiring: ['5V → LDR → Node(A1) → 10kΩ → GND', 'Street Lamp LED → ~D10 (PWM)'],
      scopeA: 10, scopeB: 13, controls: ['light'],
      parts: [
        { id: 'ldr1', type: 'ldr', label: 'LDR SENSOR (A1)', pin: 'A1', x: 485, y: 255 },
        { id: 'led1', type: 'led', color: '#FBBF24', label: 'STREET LAMP (~D10)', pin: 10, x: 655, y: 195 }
      ],
      wires: [
        { from: '5V', to: 'ldr1_vcc', col: '#EF4444' },
        { from: 'A1', to: 'ldr1', col: '#D97706' },
        { from: '10', to: 'led1', col: '#F59E0B', pin: 10 },
        { from: 'GND2', to: 'ldr1_gnd', col: '#1E293B' }
      ],
      code: `// Project 07: Automatic Dusk-to-Dawn Night Lamp (LDR on A1)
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

    tempFan: {
      num: '08', cat: 'sensors', name: 'MOSFET Thermal Cooling Fan + 16×2 LCD',
      summary: 'Reads TMP36 on A2, displays live °C telemetry on a 16×2 LCD, and drives a 12V fan via IRFZ44N MOSFET PWM on ~D6!',
      wiring: ['TMP36 Out → A2', 'IRFZ44N MOSFET Gate → 220Ω → ~D6', '16×2 LCD → D12,D11,D5–D2'],
      scopeA: 6, scopeB: 13, controls: ['temp'],
      parts: [
        { id: 'lcd1', type: 'lcd', label: '16×2 CHARACTER LCD', x: 580, y: 122 },
        { id: 'tmp1', type: 'temp', label: 'TMP36 (A2)', pin: 'A2', x: 445, y: 292 },
        { id: 'mos1', type: 'mosfet', label: 'IRFZ44N MOSFET', pin: 6, x: 560, y: 292 },
        { id: 'fan1', type: 'fan', label: '12V PWM FAN (~D6)', pin: 6, x: 695, y: 292 }
      ],
      wires: [
        { from: 'A2', to: 'tmp1', col: '#E11D48' },
        { from: '6', to: 'mos1', col: '#0284C7', pin: 6 },
        { from: '12', to: 'lcd1', col: '#059669' },
        { from: '5V', to: 'tmp1_vcc', col: '#EF4444' }
      ],
      code: `// Project 08: Smart Thermal Fan (TMP36 + IRFZ44N MOSFET + 16x2 LCD)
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

    servo: {
      num: '09', cat: 'drivers', name: 'SG90 Servo Actuator & Aileron Control',
      summary: 'Steers a closed-loop SG90 Micro Servo (0°–180°) via 50 Hz PWM pulses (~D9) from Potentiometer A0!',
      wiring: ['SG90 Orange Signal → ~D9', 'SG90 Red/Brown → 5V / GND', 'Control Dial → A0'],
      scopeA: 9, scopeB: 13, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'STICK INPUT (A0)', pin: 'A0', x: 475, y: 265 },
        { id: 'srv1', type: 'servo', label: 'SG90 SERVO (~D9)', pin: 9, x: 650, y: 210 }
      ],
      wires: [
        { from: '5V', to: 'srv1_vcc', col: '#EF4444' },
        { from: '9', to: 'srv1', col: '#F59E0B', pin: 9 },
        { from: 'A0', to: 'pot1', col: '#0D9488' },
        { from: 'GND2', to: 'srv1_gnd', col: '#1E293B' }
      ],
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

    l298n: {
      num: '10', cat: 'drivers', name: 'L298N Dual H-Bridge + 12V DC Motor',
      summary: 'Controls a 12V DC geared motor’s speed (ENA PWM ~D9) and Forward/Brake/Reverse polarity (IN1 D8, IN2 D7) safely via L298N!',
      wiring: ['L298N ENA → ~D9 (PWM)', 'IN1 → D8 · IN2 → D7', 'Speed Knob → A0', 'OUT1/OUT2 → 12V DC Motor'],
      scopeA: 9, scopeB: 8, controls: ['motorDir', 'pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'PWM SPEED (A0)', pin: 'A0', x: 438, y: 295 },
        { id: 'drv1', type: 'l298n', label: 'L298N H-BRIDGE', x: 562, y: 210 },
        { id: 'mtr1', type: 'dcmotor', label: '12V DC MOTOR', x: 715, y: 210 }
      ],
      wires: [
        { from: '9', to: 'drv1_ena', col: '#38BDF8', pin: 9 },
        { from: '8', to: 'drv1_in1', col: '#10B981', pin: 8 },
        { from: '7', to: 'drv1_in2', col: '#F59E0B', pin: 7 },
        { from: 'A0', to: 'pot1', col: '#0D9488' }
      ],
      code: `// Project 10: L298N Dual H-Bridge DC Motor Driver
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

    a4988: {
      num: '11', cat: 'drivers', name: 'A4988 Stepper Driver + NEMA-17 Motor',
      summary: 'Drives a CNC / 3D-Printer NEMA-17 bipolar stepper in discrete 1.8° steps using just TWO pins: DIR (D2) and STEP pulses (D3)!',
      wiring: ['A4988 DIR → D2', 'A4988 STEP → D3', 'Step Rate Knob → A0', '1A/1B/2A/2B → NEMA-17 Coils'],
      scopeA: 3, scopeB: 2, controls: ['motorDirSimple', 'pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'STEP RATE (A0)', pin: 'A0', x: 438, y: 295 },
        { id: 'drv1', type: 'a4988', label: 'A4988 DRIVER', x: 558, y: 210 },
        { id: 'stp1', type: 'stepper', label: 'NEMA-17 (1.8°/STEP)', x: 708, y: 210 }
      ],
      wires: [
        { from: '2', to: 'drv1_dir', col: '#A855F7', pin: 2 },
        { from: '3', to: 'drv1_step', col: '#38BDF8', pin: 3 },
        { from: 'A0', to: 'pot1', col: '#0D9488' }
      ],
      code: `// Project 11: A4988 Microstepping Driver + NEMA-17 Stepper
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

    uln2003: {
      num: '12', cat: 'drivers', name: 'ULN2003 4-Phase Driver + 28BYJ-48',
      summary: 'Energizes 4 unipolar coils in sequence (D8→D9→D10→D11), lighting the 4 red phase LEDs on ULN2003 as 28BYJ-48 steps!',
      wiring: ['ULN2003 IN1–IN4 → D8, D9, D10, D11', 'External +5V/GND → ULN2003', '5-Pin JST → 28BYJ-48'],
      scopeA: 8, scopeB: 9, controls: ['motorDirSimple'],
      parts: [
        { id: 'uln1', type: 'uln2003', label: 'ULN2003 (4 PHASE LEDS)', x: 515, y: 215 },
        { id: 'byj1', type: 'byj48', label: '28BYJ-48 STEPPER', x: 695, y: 215 }
      ],
      wires: [
        { from: '8', to: 'uln1_in1', col: '#EF4444', pin: 8 },
        { from: '9', to: 'uln1_in2', col: '#F59E0B', pin: 9 },
        { from: '10', to: 'uln1_in3', col: '#10B981', pin: 10 },
        { from: '11', to: 'uln1_in4', col: '#38BDF8', pin: 11 }
      ],
      code: `// Project 12: ULN2003 Darlington Array + 28BYJ-48 Unipolar Stepper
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

  digitalWrite(IN2, LOW); digitalWrite(IN3, fwd ? HIGH : LOW);
  digitalWrite(IN2, fwd ? LOW : HIGH); delay(130);

  digitalWrite(IN3, LOW); digitalWrite(IN2, LOW);
  digitalWrite(IN4, fwd ? HIGH : LOW); digitalWrite(IN1, fwd ? LOW : HIGH); delay(130);

  Serial.println("ULN2003 4-Phase Cycle -> " + (fwd ? "CW" : "CCW"));
}`
    },

    pirRelay: {
      num: '13', cat: 'drivers', name: 'PIR Motion → 5V Opto-Relay → 230V Lamp',
      summary: 'Click the PIR dome (or button) to detect warm body motion on D4 and snap the 5V Opto-Relay on D7 to light a 230V flood lamp!',
      wiring: ['HC-SR501 PIR OUT → D4', '5V Opto-Relay IN → D7', 'Relay COM/NO → 230V AC Flood Lamp'],
      scopeA: 4, scopeB: 7, controls: ['pir'],
      parts: [
        { id: 'pir1', type: 'pir', label: 'HC-SR501 PIR (D4)', x: 446, y: 220 },
        { id: 'rel1', type: 'relay', label: '5V OPTO-RELAY (D7)', x: 584, y: 220 },
        { id: 'lmp1', type: 'lamp', label: '230V AC FLOOD LAMP', x: 722, y: 215 }
      ],
      wires: [
        { from: '4', to: 'pir1', col: '#10B981', pin: 4 },
        { from: '7', to: 'rel1', col: '#0284C7', pin: 7 },
        { from: '5V', to: 'pir1_vcc', col: '#EF4444' },
        { from: 'GND', to: 'rel1_gnd', col: '#1E293B' }
      ],
      code: `// Project 13: PIR Motion Sensor + 5V Opto-Isolated Relay + 230V Lamp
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

    bldcEsc: {
      num: '14', cat: 'drivers', name: '30A BLDC ESC + Drone Propeller (~D9)',
      summary: 'Generates 1000–2000 µs servo ESC pulses on ~D9 to throttle a 3-phase Brushless Drone Motor with live RPM & Thrust telemetry!',
      wiring: ['30A ESC Signal → ~D9 (1000–2000 µs)', 'ESC GND → UNO GND', '3-Phase U/V/W → BLDC Motor', 'Throttle → A0'],
      scopeA: 9, scopeB: 13, controls: ['pot'],
      parts: [
        { id: 'pot1', type: 'pot', label: 'THROTTLE (A0)', pin: 'A0', x: 438, y: 295 },
        { id: 'esc1', type: 'esc', label: '30A BLDC ESC (~D9)', x: 558, y: 210 },
        { id: 'prp1', type: 'bldc', label: '2212 BRUSHLESS PROP', x: 706, y: 210 }
      ],
      wires: [
        { from: '9', to: 'esc1', col: '#F59E0B', pin: 9 },
        { from: 'A0', to: 'pot1', col: '#0D9488' },
        { from: 'GND2', to: 'esc1_gnd', col: '#1E293B' }
      ],
      code: `// Project 14: 30A BLDC ESC + Brushless Quadcopter Propeller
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

    mpuOled: {
      num: '15', cat: 'iot', name: 'MPU6050 6-Axis IMU + 0.96" I2C OLED',
      summary: 'Reads live Pitch & Roll over the 2-wire I2C bus (A4/A5) and renders a glowing Artificial Horizon on a 128×64 SSD1306 OLED!',
      wiring: ['I2C SDA → A4 (Shared: MPU6050 + OLED)', 'I2C SCL → A5 (Shared)', 'Bank Warning LED → D13'],
      scopeA: 13, scopeB: 13, controls: ['imu'],
      parts: [
        { id: 'led1', type: 'led', color: '#EF4444', label: 'BANK WARN (D13)', pin: 13, x: 452, y: 122 },
        { id: 'mpu1', type: 'mpu6050', label: 'MPU6050 IMU (0x68)', x: 455, y: 262 },
        { id: 'oled1', type: 'oled', label: '0.96" SSD1306 OLED (0x3C)', x: 658, y: 215 }
      ],
      wires: [
        { from: 'A4', to: 'mpu1_sda', col: '#10B981' },
        { from: 'A5', to: 'mpu1_scl', col: '#F59E0B' },
        { from: '13', to: 'led1', col: '#EF4444', pin: 13 }
      ],
      code: `// Project 15: I2C MPU6050 6-Axis IMU + 0.96" SSD1306 OLED Horizon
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

    iotSafety: {
      num: '16', cat: 'iot', name: 'Smart Lab Safety Node (DHT22+MQ-2+OLED)',
      summary: 'Multi-sensor IoT node combining DHT22 climate, MQ-2 smoke/gas (A3), I2C OLED dashboard, 5V Relay exhaust fan & Piezo alarm!',
      wiring: ['DHT22 → D4 · MQ-2 Smoke → A3', 'OLED I2C → A4/A5', 'Exhaust Relay → D7 · Alarm → D8'],
      scopeA: 7, scopeB: 8, controls: ['temp', 'humidity', 'gas'],
      parts: [
        { id: 'dht1', type: 'dht22', label: 'DHT22 (D4)', x: 444, y: 148 },
        { id: 'mq2_1', type: 'mq2', label: 'MQ-2 GAS (A3)', x: 444, y: 292 },
        { id: 'oled1', type: 'oled', label: 'OLED DASHBOARD (I2C)', x: 646, y: 148 },
        { id: 'rel1', type: 'relay', label: 'EXHAUST RELAY (D7)', x: 582, y: 292 },
        { id: 'buz1', type: 'buzzer', label: 'ALARM (D8)', pin: 8, x: 718, y: 292 }
      ],
      wires: [
        { from: 'A3', to: 'mq2_1', col: '#F97316' },
        { from: 'A4', to: 'oled1', col: '#10B981' },
        { from: '7', to: 'rel1', col: '#0284C7', pin: 7 },
        { from: '8', to: 'buz1', col: '#EF4444', pin: 8 }
      ],
      code: `// Project 16: Smart Lab Safety & Climate Node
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
  };

  /* ---------- Studio UI State ---------- */
  const ui = {
    project: 'blink',
    projCat: 'all',
    tool: 'interact', // 'interact' | 'wire' | 'delWire'
    wireStart: null,
    customParts: [],
    customWires: [],
    showVoltages: true,
    fanAngle: 0,
    dcAngle: 0,
    bldcAngle: 0,
    draggingTarget: null,
    t: 0
  };

  function getActiveParts() {
    const pr = PROJECTS[ui.project];
    return (pr ? pr.parts : []).concat(ui.customParts);
  }

  function getPartAnchor(key) {
    const clean = key.replace(/_(gnd|vcc|r|g|b|ena|in1|in2|in3|in4|dir|step|sda|scl)$/, '');
    const p = getActiveParts().find(x => x.id === clean);
    if (!p) return [520, 220];
    if (key.endsWith('_gnd')) return [p.x + 14, p.y + 30];
    if (key.endsWith('_vcc')) return [p.x - 14, p.y + 30];
    if (key.endsWith('_r') || key.endsWith('_ena') || key.endsWith('_dir')) return [p.x - 18, p.y + 28];
    if (key.endsWith('_g') || key.endsWith('_in1') || key.endsWith('_step') || key.endsWith('_sda')) return [p.x - 6, p.y + 28];
    if (key.endsWith('_b') || key.endsWith('_in2') || key.endsWith('_scl')) return [p.x + 8, p.y + 28];
    if (key.endsWith('_in3')) return [p.x + 18, p.y + 28];
    if (key.endsWith('_in4')) return [p.x + 28, p.y + 28];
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
        el.textContent = '⏸ STOPPED — Click ▶ Start Simulation';
        el.style.color = 'var(--subtle)';
      }
    }
    if (runBtn) {
      runBtn.innerHTML = st.running ? '&#9632; Stop Simulation' : '&#9654; Start Simulation';
      runBtn.className = st.running ? 'btn' : 'btn primary';
    }
  }

  function renderWiringBar() {
    const bar = document.getElementById('ardWiringBar');
    if (!bar) return;
    const pr = PROJECTS[ui.project];
    if (!pr || !pr.wiring) { bar.innerHTML = ''; return; }
    bar.innerHTML = `<span class="wb-pin-lbl">PINOUT WIRING:</span>` +
      pr.wiring.map(w => `<span class="wb-pin-chip">${w}</span>`).join('');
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
    if (pr.controls.includes('motorDir')) {
      const d = st.env.motorDir;
      html += `<div class="control-group"><div class="control-top"><span>H-Bridge Direction Logic (IN1 / IN2)</span><code>${d > 0 ? 'FORWARD (CW)' : (d < 0 ? 'REVERSE (CCW)' : 'ACTIVE BRAKE')}</code></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
          <button class="btn ${d === 1 ? 'primary' : ''}" style="justify-content:center;" onclick="ArduinoStudio.setMotorDir(1)">&#9654; Forward (CW)</button>
          <button class="btn ${d === 0 ? 'primary' : ''}" style="justify-content:center;" onclick="ArduinoStudio.setMotorDir(0)">&#9632; Brake</button>
          <button class="btn ${d === -1 ? 'primary' : ''}" style="justify-content:center;" onclick="ArduinoStudio.setMotorDir(-1)">&#9664; Reverse (CCW)</button>
        </div></div>`;
    }
    if (pr.controls.includes('motorDirSimple')) {
      const d = st.env.motorDir >= 0 ? 1 : -1;
      html += `<div class="control-group"><div class="control-top"><span>Stepper Rotation Direction</span><code>${d > 0 ? 'CLOCKWISE (CW)' : 'COUNTER-CW (CCW)'}</code></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <button class="btn ${d === 1 ? 'primary' : ''}" style="justify-content:center;" onclick="ArduinoStudio.setMotorDir(1)">&#8635; Spin Clockwise</button>
          <button class="btn ${d === -1 ? 'primary' : ''}" style="justify-content:center;" onclick="ArduinoStudio.setMotorDir(-1)">&#8634; Spin Counter-CW</button>
        </div></div>`;
    }
    if (pr.controls.includes('pir')) {
      const on = st.env.pirMotion;
      html += `<button class="btn ${on ? 'teal' : 'primary'}" style="width:100%;justify-content:center;margin-bottom:8px;" onclick="ArduinoStudio.togglePIR()">
        ${on ? '&#128994; Motion Active (PIR HIGH = 5V) — Click to Clear' : '&#128694; Trigger PIR Motion Sensor (or Click Dome on Canvas!)'}</button>`;
    }
    if (pr.controls.includes('pot')) {
      const potTitle = ui.project === 'bldcEsc' ? 'ESC Throttle Stick (1000–2000 µs)' :
                       ui.project === 'l298n' ? 'L298N PWM Speed Control (A0 → ~D9)' :
                       ui.project === 'a4988' ? 'A4988 Stepper Pulse Rate (A0)' : 'Potentiometer A0 (Drag Knob or Slide)';
      html += `<div class="control-group"><div class="control-top"><span>${potTitle}</span><code id="ardLblPot">${st.env.potVal} (${((st.env.potVal / 1023) * 5).toFixed(2)}V)</code></div>
        <input type="range" min="0" max="1023" step="4" value="${st.env.potVal}" oninput="ArduinoStudio.setEnv('potVal', this.value)"></div>`;
    }
    if (pr.controls.includes('distance')) {
      html += `<div class="control-group"><div class="control-top"><span>HC-SR04 Obstacle Distance (Drag Blue Block or Slide)</span><code id="ardLblDist">${st.env.distanceCm} cm</code></div>
        <input type="range" min="5" max="120" step="1" value="${st.env.distanceCm}" oninput="ArduinoStudio.setEnv('distanceCm', this.value)"></div>`;
    }
    if (pr.controls.includes('light')) {
      html += `<div class="control-group"><div class="control-top"><span>Ambient Sunlight (LDR A1)</span><code id="ardLblLight">${st.env.lightPct}%</code></div>
        <input type="range" min="0" max="100" step="1" value="${st.env.lightPct}" oninput="ArduinoStudio.setEnv('lightPct', this.value)"></div>`;
    }
    if (pr.controls.includes('temp')) {
      html += `<div class="control-group"><div class="control-top"><span>Temperature Sensor (${ui.project === 'iotSafety' ? 'DHT22' : 'TMP36 A2'})</span><code id="ardLblTemp">${st.env.tempC.toFixed(1)} °C</code></div>
        <input type="range" min="15" max="62" step="0.5" value="${st.env.tempC}" oninput="ArduinoStudio.setEnv('tempC', this.value)"></div>`;
    }
    if (pr.controls.includes('humidity')) {
      html += `<div class="control-group"><div class="control-top"><span>DHT22 Relative Humidity</span><code id="ardLblHum">${st.env.humidityPct}% RH</code></div>
        <input type="range" min="20" max="95" step="1" value="${st.env.humidityPct}" oninput="ArduinoStudio.setEnv('humidityPct', this.value)"></div>`;
    }
    if (pr.controls.includes('gas')) {
      html += `<div class="control-group"><div class="control-top"><span>MQ-2 Smoke &amp; Flammable Gas (A3) — Alarm &gt; 420 ppm</span><code id="ardLblGas">${st.env.gasPpm} ppm</code></div>
        <input type="range" min="60" max="880" step="10" value="${st.env.gasPpm}" oninput="ArduinoStudio.setEnv('gasPpm', this.value)"></div>`;
    }
    if (pr.controls.includes('imu')) {
      html += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div class="control-group"><div class="control-top"><span>MPU6050 Pitch Angle</span><code id="ardLblPitch">${st.env.imuPitch}°</code></div>
          <input type="range" min="-45" max="45" step="1" value="${st.env.imuPitch}" oninput="ArduinoStudio.setEnv('imuPitch', this.value)"></div>
        <div class="control-group"><div class="control-top"><span>MPU6050 Roll Angle</span><code id="ardLblRoll">${st.env.imuRoll}°</code></div>
          <input type="range" min="-45" max="45" step="1" value="${st.env.imuRoll}" oninput="ArduinoStudio.setEnv('imuRoll', this.value)"></div>
      </div>`;
    }
    if (!html) {
      html = `<div class="ard-tip">Watch the live Arduino UNO LEDs, animated wire current pulses, oscilloscope, and Serial Monitor—or edit the C++ code on the right and click <strong>Run Code</strong>!</div>`;
    }
    box.innerHTML = html;
  }

  function renderProjectList() {
    const list = document.getElementById('ardProjectList');
    if (!list) return;
    document.querySelectorAll('.sim-cat-pill').forEach(b => b.classList.toggle('active', b.dataset.simcat === ui.projCat));
    const keys = Object.keys(PROJECTS).filter(k => ui.projCat === 'all' || PROJECTS[k].cat === ui.projCat);
    list.innerHTML = keys.map(k => {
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
    if (ui.projCat !== 'all' && PROJECTS[key].cat !== ui.projCat) ui.projCat = 'all';
    ui.customParts = [];
    ui.customWires = [];
    ui.wireStart = null;
    const pr = PROJECTS[key];
    st.scope.pinA = pr.scopeA;
    st.scope.pinB = pr.scopeB;
    const ed = document.getElementById('ardCodeEditor');
    if (ed) ed.value = pr.code;
    renderProjectList();
    renderWiringBar();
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
    if (st.running) { runner.stop(); refreshStatusUI(); }
    else startSimulation();
  }

  /* ---------- High-DPI Cirkit-Style Canvas Renderer ---------- */
  function drawUnoBoard(ctx) {
    const x = 32, y = 66, w = 298, h = 322;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    const pcb = ctx.createLinearGradient(x, y, x + w, y + h);
    pcb.addColorStop(0, '#008B94'); pcb.addColorStop(1, '#00626B');
    ctx.fillStyle = pcb;
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();

    // USB-B & DC Barrel Jack
    ctx.fillStyle = '#CBD5E1'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.4;
    ctx.fillRect(x - 14, y + 36, 46, 56); ctx.strokeRect(x - 14, y + 36, 46, 56);
    ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#475569';
    ctx.fillRect(x - 10, y + 225, 44, 48); ctx.strokeRect(x - 10, y + 225, 44, 48);

    // ATmega328P-PU DIP-28 MCU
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

    // Silkscreen
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 17px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ARDUINO', x + 98, y + 122);
    ctx.fillStyle = '#CCFBF1'; ctx.font = '700 12px JetBrains Mono, monospace';
    ctx.fillText('UNO R3', x + 188, y + 122);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '600 8.5px JetBrains Mono, monospace';
    ctx.fillText('DIGITAL (PWM ~)', x + 120, y + 40);
    ctx.fillText('POWER       ANALOG IN', x + 100, y + 286);

    // On-board LEDs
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

    // Pin Header Strips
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

    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 18); ctx.lineTo(x + w - 16, y + 18); ctx.stroke();
    ctx.strokeStyle = '#2563EB';
    ctx.beginPath(); ctx.moveTo(x + 16, y + 32); ctx.lineTo(x + w - 16, y + 32); ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.beginPath(); ctx.moveTo(x + 16, y + h - 32); ctx.lineTo(x + w - 16, y + h - 32); ctx.stroke();
    ctx.strokeStyle = '#2563EB';
    ctx.beginPath(); ctx.moveTo(x + 16, y + h - 18); ctx.lineTo(x + w - 16, y + h - 18); ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(x + 14, y + h / 2 - 7, w - 28, 14);

    ctx.fillStyle = '#94A3B8';
    for (let cx = x + 26; cx <= x + w - 24; cx += 18) {
      for (let r = 0; r < 5; r++) {
        ctx.fillRect(cx - 1.5, y + 54 + r * 18, 3, 3);
        ctx.fillRect(cx - 1.5, y + 186 + r * 18, 3, 3);
      }
    }
    ctx.fillStyle = '#64748B'; ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'right';
    ctx.fillText('PROTOTYPING BREADBOARD & DRIVER STAGE', x + w - 14, y + h - 4);
  }

  function drawCurvedWire(ctx, p0, p1, col, isActive) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    const mx = (p0[0] + p1[0]) * 0.5;
    const cy = Math.min(p0[1], p1[1]) - 36;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1] + 2); ctx.quadraticCurveTo(mx, cy + 2, p1[0], p1[1] + 2); ctx.stroke();
    ctx.strokeStyle = col || '#38BDF8'; ctx.lineWidth = 3.1;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(mx, cy, p1[0], p1[1]); ctx.stroke();

    // Animated current-flow pulses on active wires!
    if (isActive && st.running) {
      for (let k = 0; k < 2; k++) {
        const u = ((ui.t * 0.35 + k * 0.5) % 1);
        const inv = 1 - u;
        const bx = inv * inv * p0[0] + 2 * inv * u * mx + u * u * p1[0];
        const by = inv * inv * p0[1] + 2 * inv * u * cy + u * u * p1[1];
        ctx.fillStyle = '#FEF08A';
        ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath(); ctx.arc(p0[0], p0[1], 3.1, 0, Math.PI * 2); ctx.arc(p1[0], p1[1], 3.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ---------- Inter-module Power/Bus Leads (Driver -> Motor, I2C Daisy Chain) ---------- */
  function drawModuleLinks(ctx) {
    const parts = getActiveParts();
    const byType = (t) => parts.find(p => p.type === t);

    // L298N -> DC Motor heavy leads
    const l298 = byType('l298n'), dcm = byType('dcmotor');
    if (l298 && dcm) {
      const active = st.running && (st.pwmOut[9] > 10) && (st.digitalOut[8] !== st.digitalOut[7]);
      drawCurvedWire(ctx, [l298.x + 42, l298.y - 10], [dcm.x - 32, dcm.y - 10], '#EF4444', active);
      drawCurvedWire(ctx, [l298.x + 42, l298.y + 10], [dcm.x - 32, dcm.y + 10], '#2563EB', active);
    }

    // A4988 -> NEMA-17 4-wire bipolar coils
    const a4 = byType('a4988'), stp = byType('stepper');
    if (a4 && stp) {
      const cols = ['#EF4444', '#2563EB', '#10B981', '#1E293B'];
      cols.forEach((c, i) => {
        const dy = -15 + i * 10;
        drawCurvedWire(ctx, [a4.x + 34, a4.y + dy], [stp.x - 34, stp.y + dy], c, st.running && st.digitalOut[3] === 1);
      });
    }

    // ULN2003 -> 28BYJ-48 5-wire ribbon
    const uln = byType('uln2003'), byj = byType('byj48');
    if (uln && byj) {
      const cols = ['#EF4444', '#F59E0B', '#EC4899', '#3B82F6', '#A855F7'];
      cols.forEach((c, i) => {
        const dy = -16 + i * 8;
        drawCurvedWire(ctx, [uln.x + 42, uln.y + dy], [byj.x - 32, byj.y + dy], c, st.running && st.ulnCoils[i % 4] === 1);
      });
    }

    // Relay -> 230V AC Lamp load lines
    const rel = byType('relay'), lmp = byType('lamp');
    if (rel && lmp) {
      drawCurvedWire(ctx, [rel.x + 38, rel.y - 10], [lmp.x - 28, lmp.y - 10], '#DC2626', st.running && st.relayOn);
      drawCurvedWire(ctx, [rel.x + 38, rel.y + 10], [lmp.x - 28, lmp.y + 10], '#334155', st.running && st.relayOn);
    }

    // 30A ESC -> BLDC 3-phase U/V/W leads
    const esc = byType('esc'), bldc = byType('bldc');
    if (esc && bldc) {
      const active = st.running && st.escUs > 1060;
      [-12, 0, 12].forEach((dy, i) => {
        drawCurvedWire(ctx, [esc.x + 40, esc.y + dy], [bldc.x - 36, bldc.y + dy], ['#0284C7', '#0EA5E9', '#38BDF8'][i], active);
      });
    }

    // MPU6050 -> SSD1306 OLED shared I2C bus
    const mpu = byType('mpu6050'), oled = byType('oled');
    if (mpu && oled) {
      drawCurvedWire(ctx, [mpu.x + 34, mpu.y - 8], [oled.x - 62, oled.y + 18], '#10B981', st.running);
      drawCurvedWire(ctx, [mpu.x + 34, mpu.y + 8], [oled.x - 62, oled.y + 28], '#F59E0B', st.running);
    }

    // MOSFET -> PWM Fan drive wire
    const mos = byType('mosfet'), fan = byType('fan');
    if (mos && fan) {
      const active = st.running && st.pwmOut[6] > 20;
      drawCurvedWire(ctx, [mos.x + 26, mos.y], [fan.x - 32, fan.y], '#0284C7', active);
    }
  }

  function drawComponent(ctx, part) {
    const { x, y, type, label } = part;
    ctx.save();

    if (type === 'led') {
      const p = part.pin;
      const duty = st.running ? (st.pwmOut[p] >= 0 ? st.pwmOut[p] / 255 : (st.digitalOut[p] ? 1 : 0)) : 0;
      ctx.fillStyle = '#D6B88C'; ctx.fillRect(x - 10, y + 22, 20, 9);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(x - 6, y + 22, 3, 9); ctx.fillRect(x - 1, y + 22, 3, 9);
      ctx.fillStyle = '#78350F'; ctx.fillRect(x + 4, y + 22, 3, 9);
      if (duty > 0.03) {
        const g = ctx.createRadialGradient(x, y, 4, x, y, 46);
        g.addColorStop(0, part.color); g.addColorStop(0.45, part.color + '88'); g.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.min(1, 0.25 + duty * 0.85);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = duty > 0.05 ? part.color : '#CBD5E1';
      ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x - 5, y - 5, 4.5, 0, Math.PI * 2); ctx.fill();
      if (ui.showVoltages && st.running) drawTag(ctx, x, y - 26, `${(duty * 5).toFixed(1)}V (${Math.round(duty * 100)}%)`, duty > 0.1 ? '#1D4ED8' : '#475569');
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
      drawTag(ctx, x, y - 34, `A0: ${st.env.potVal}`, '#0D9488');
    } else if (type === 'buzzer') {
      const active = st.running && st.buzzerFreq > 20;
      if (active) {
        for (let k = 1; k <= 3; k++) {
          const rad = 22 + ((ui.t * 28 + k * 14) % 34);
          ctx.strokeStyle = `rgba(249,115,22,${(1 - (rad - 22) / 34).toFixed(2)})`;
          ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#64748B'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      drawTag(ctx, x, y - 32, active ? `TONE ${st.buzzerFreq} Hz` : 'SILENT', active ? '#EA580C' : '#475569');
    } else if (type === 'ultrasonic') {
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
      roundRect(ctx, x - 48, y - 22, 96, 44, 6); ctx.fill(); ctx.stroke();
      [-24, 24].forEach(dx => {
        ctx.fillStyle = '#CBD5E1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(x + dx, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(x + dx, y, 8, 0, Math.PI * 2); ctx.fill();
      });
      const obsX = x + 76 + ((st.env.distanceCm - 5) / 115) * 155;
      if (st.running) {
        const waveR = 16 + ((ui.t * 48) % Math.max(20, obsX - (x + 48)));
        ctx.strokeStyle = 'rgba(14,165,233,0.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x + 48, y, waveR, -0.45, 0.45); ctx.stroke();
      }
      ctx.fillStyle = st.env.distanceCm < 25 ? '#E11D48' : '#0EA5E9';
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
      roundRect(ctx, obsX, y - 28, 20, 56, 5); ctx.fill(); ctx.stroke();
      drawTag(ctx, (x + 48 + obsX) / 2, y - 34, `${st.env.distanceCm} cm (Drag)`, st.env.distanceCm < 25 ? '#E11D48' : '#0284C7');
    } else if (type === 'servo') {
      const angDeg = st.servoAngles[part.pin] !== undefined ? st.servoAngles[part.pin] : 90;
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.8;
      roundRect(ctx, x - 34, y - 22, 68, 44, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(x + 10, y, 9, 0, Math.PI * 2); ctx.fill();
      const rad = ((angDeg - 90) * Math.PI) / 180;
      ctx.save(); ctx.translate(x + 10, y); ctx.rotate(rad);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.5;
      roundRect(ctx, -6, -42, 12, 48, 5); ctx.fill(); ctx.stroke();
      ctx.restore();
      drawTag(ctx, x, y - 48, `SERVO: ${angDeg}°`, '#D97706');
    } else if (type === 'ldr') {
      const pct = st.env.lightPct;
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 44);
      glow.addColorStop(0, `rgba(250,204,21,${(pct / 120).toFixed(2)})`); glow.addColorStop(1, 'transparent');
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
    } else if (type === 'mosfet') {
      const pwm = st.running && st.pwmOut[part.pin] >= 0 ? st.pwmOut[part.pin] : 0;
      ctx.fillStyle = '#94A3B8'; ctx.fillRect(x - 16, y - 26, 32, 12);
      ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(x, y - 20, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = pwm > 10 ? '#34D399' : '#475569'; ctx.lineWidth = 1.8;
      ctx.fillRect(x - 20, y - 14, 40, 30); ctx.strokeRect(x - 20, y - 14, 40, 30);
      ctx.fillStyle = '#E2E8F0'; ctx.font = '700 7.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('IRFZ44N', x, y + 4);
      [-10, 0, 10].forEach(dx => { ctx.fillStyle = '#CBD5E1'; ctx.fillRect(x + dx - 1.5, y + 16, 3, 12); });
      drawTag(ctx, x, y - 34, pwm > 10 ? `GATE PWM ${Math.round(pwm/2.55)}%` : 'GATE OFF', pwm > 10 ? '#059669' : '#475569');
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
      roundRect(ctx, x - 118, y - 34, 236, 68, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.running ? '#84CC16' : '#365314';
      ctx.fillRect(x - 104, y - 22, 208, 44);
      ctx.fillStyle = '#0F172A'; ctx.font = '800 13px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText((st.lcdLines[0] || '').slice(0, 16), x - 96, y - 3);
      ctx.fillText((st.lcdLines[1] || '').slice(0, 16), x - 96, y + 15);
    } else if (type === 'l298n') {
      // Red L298N Dual H-Bridge Module + Aluminum Heatsink
      ctx.fillStyle = '#DC2626'; ctx.strokeStyle = '#7F1D1D'; ctx.lineWidth = 2;
      roundRect(ctx, x - 42, y - 36, 84, 72, 6); ctx.fill(); ctx.stroke();
      // Black aluminum heatsink fins
      ctx.fillStyle = '#0F172A'; ctx.fillRect(x - 24, y - 28, 48, 28);
      ctx.fillStyle = '#475569';
      for (let f = -18; f <= 18; f += 9) ctx.fillRect(x + f, y - 26, 4, 24);
      // Blue screw terminal blocks
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(x - 36, y + 10, 72, 16);
      ctx.fillStyle = '#E2E8F0'; ctx.font = '700 8px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('L298N 2A', x, y + 21);
      // Power LED
      ctx.fillStyle = st.running ? '#34D399' : '#334155';
      ctx.beginPath(); ctx.arc(x - 30, y - 24, 4, 0, Math.PI * 2); ctx.fill();
      const in1 = st.digitalOut[8], in2 = st.digitalOut[7];
      const modeTxt = (in1 && !in2) ? 'IN1:1 IN2:0 (CW)' : (!in1 && in2) ? 'IN1:0 IN2:1 (CCW)' : 'BRAKE / STOP';
      drawTag(ctx, x, y - 46, modeTxt, (in1 !== in2) ? '#DC2626' : '#475569');
    } else if (type === 'dcmotor') {
      const pwm = st.running && st.pwmOut[9] >= 0 ? st.pwmOut[9] : 0;
      const in1 = st.digitalOut[8], in2 = st.digitalOut[7];
      const dir = (in1 && !in2) ? 1 : (!in1 && in2) ? -1 : 0;
      ui.dcAngle += dir * (pwm / 255) * 0.36;
      ctx.fillStyle = '#D97706'; ctx.strokeStyle = '#78350F'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.rotate(ui.dcAngle);
      ctx.fillStyle = '#FEF3C7'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-3, -20, 6, 40); ctx.fillRect(-20, -3, 40, 6);
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(0, -14, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const rpm = Math.round(Math.abs(dir) * (pwm / 255) * 320);
      drawTag(ctx, x, y - 44, dir ? `${dir > 0 ? 'CW' : 'CCW'} ${rpm} RPM` : 'STOPPED (0 RPM)', dir ? '#059669' : '#475569');
    } else if (type === 'a4988') {
      ctx.fillStyle = '#7C3AED'; ctx.strokeStyle = '#4C1D95'; ctx.lineWidth = 2;
      roundRect(ctx, x - 34, y - 38, 68, 76, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.fillRect(x - 16, y - 22, 32, 28);
      ctx.fillStyle = '#E2E8F0'; ctx.font = '700 7.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('A4988', x, y - 6);
      // Current-limit trimpot
      ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(x, y + 20, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.beginPath(); ctx.moveTo(x - 4, y + 20); ctx.lineTo(x + 4, y + 20); ctx.stroke();
      // Gold pin headers
      for (let i = -28; i <= 28; i += 8) {
        ctx.fillStyle = '#FBBF24'; ctx.fillRect(x - 30, y + i, 5, 4); ctx.fillRect(x + 25, y + i, 5, 4);
      }
      // STEP pulse blink LED
      ctx.fillStyle = (st.running && st.digitalOut[3]) ? '#38BDF8' : '#1E293B';
      ctx.beginPath(); ctx.arc(x + 18, y + 20, 4, 0, Math.PI * 2); ctx.fill();
      drawTag(ctx, x, y - 48, `DIR:${st.stepperDir > 0 ? 'CW' : 'CCW'} · STEPS:${st.stepperSteps}`, '#7C3AED');
    } else if (type === 'stepper') {
      const deg = ((st.stepperSteps * 1.8) % 360 + 360) % 360;
      const rad = (deg * Math.PI) / 180;
      ctx.fillStyle = '#334155'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2;
      roundRect(ctx, x - 34, y - 34, 68, 68, 10); ctx.fill(); ctx.stroke();
      [[-25, -25], [25, -25], [-25, 25], [25, 25]].forEach(([dx, dy]) => {
        ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(x + dx, y + dy, 3.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#64748B'; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate(rad);
      ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.5;
      ctx.fillRect(-4, -22, 8, 28); ctx.strokeRect(-4, -22, 8, 28);
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -16, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawTag(ctx, x, y - 46, `NEMA-17: ${deg.toFixed(1)}°`, '#0284C7');
    } else if (type === 'uln2003') {
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#1E3A8A'; ctx.lineWidth = 2;
      roundRect(ctx, x - 44, y - 34, 88, 68, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.fillRect(x - 32, y - 16, 40, 32);
      ctx.fillStyle = '#E2E8F0'; ctx.font = '700 7.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('ULN2003', x - 12, y + 3);
      // 4 glowing red phase LEDs (A, B, C, D)
      ['A', 'B', 'C', 'D'].forEach((lbl, i) => {
        const ly = y - 21 + i * 14;
        const on = st.running && st.ulnCoils[i] === 1;
        if (on) { ctx.shadowColor = '#EF4444'; ctx.shadowBlur = 10; }
        ctx.fillStyle = on ? '#EF4444' : '#334155';
        ctx.beginPath(); ctx.arc(x + 24, ly, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 7.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(lbl, x + 32, ly + 3);
      });
      drawTag(ctx, x, y - 44, `COILS: [${st.ulnCoils.join('')}]`, '#1D4ED8');
    } else if (type === 'byj48') {
      const rad = (st.ulnAngle * Math.PI) / 180;
      ctx.fillStyle = '#94A3B8'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2563EB'; ctx.fillRect(x - 16, y - 36, 32, 12);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rad);
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-3, -24, 6, 26);
      ctx.restore();
      drawTag(ctx, x, y - 46, `28BYJ-48: ${Math.round(st.ulnAngle)}°`, '#0D9488');
    } else if (type === 'pir') {
      const on = st.env.pirMotion;
      if (on) {
        for (let k = 1; k <= 3; k++) {
          const rad = 28 + ((ui.t * 24 + k * 12) % 28);
          ctx.strokeStyle = `rgba(16,185,129,${(1 - (rad - 28) / 28).toFixed(2)})`;
          ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 2, rad, Math.PI, 0); ctx.stroke();
        }
      }
      ctx.fillStyle = '#059669'; ctx.strokeStyle = '#064E3B'; ctx.lineWidth = 1.8;
      roundRect(ctx, x - 34, y + 6, 68, 22, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = on ? '#ECFDF5' : '#F8FAFC'; ctx.strokeStyle = on ? '#10B981' : '#94A3B8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y + 6, 26, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Geodesic Fresnel lines
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y + 6, 15, Math.PI, 0); ctx.stroke();
      drawTag(ctx, x, y - 36, on ? 'MOTION! (5V)' : 'CLICK PIR DOME', on ? '#059669' : '#475569');
    } else if (type === 'relay') {
      const on = st.running && st.relayOn;
      ctx.fillStyle = '#0F172A'; ctx.strokeStyle = on ? '#38BDF8' : '#334155'; ctx.lineWidth = 2;
      roundRect(ctx, x - 38, y - 32, 76, 64, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0284C7'; roundRect(ctx, x - 30, y - 24, 42, 48, 4); ctx.fill();
      ctx.fillStyle = '#22C55E'; ctx.fillRect(x + 16, y - 22, 16, 44);
      // Animated physical contact arm inside relay!
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 4, on ? y - 12 : y + 12); ctx.stroke();
      ctx.fillStyle = on ? '#34D399' : '#64748B';
      ctx.beginPath(); ctx.arc(x - 22, y - 16, 4, 0, Math.PI * 2); ctx.fill();
      drawTag(ctx, x, y - 42, on ? 'RELAY: CLOSED (ON)' : 'RELAY: OPEN (OFF)', on ? '#059669' : '#475569');
    } else if (type === 'lamp') {
      const on = st.running && st.relayOn;
      if (on) {
        const lg = ctx.createRadialGradient(x, y - 4, 6, x, y - 4, 58);
        lg.addColorStop(0, '#FEF08A'); lg.addColorStop(0.5, 'rgba(250,204,21,0.55)'); lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y - 4, 58, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = on ? '#FDE047' : '#CBD5E1'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y - 6, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#64748B'; roundRect(ctx, x - 11, y + 14, 22, 14, 3); ctx.fill();
      drawTag(ctx, x, y - 40, on ? '230V LAMP: ON!' : '230V LAMP: OFF', on ? '#D97706' : '#475569');
    } else if (type === 'esc') {
      ctx.fillStyle = '#EAB308'; ctx.strokeStyle = '#713F12'; ctx.lineWidth = 2;
      roundRect(ctx, x - 40, y - 26, 80, 52, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.font = '800 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('30A ESC', x, y - 2);
      ctx.font = '700 8.5px JetBrains Mono, monospace';
      ctx.fillText(`${st.escUs} µs`, x, y + 14);
      drawTag(ctx, x, y - 38, `PULSE: ${st.escUs} µs`, '#D97706');
    } else if (type === 'bldc') {
      const frac = st.running ? Math.max(0, (st.escUs - 1000) / 1000) : 0;
      ui.bldcAngle += frac * 0.95;
      // Spinning motion-blur prop disc at high throttle
      if (frac > 0.15) {
        ctx.fillStyle = `rgba(56,189,248,${(frac * 0.25).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(x, y, 42, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.rotate(ui.bldcAngle);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(-22, 0, 22, 6, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(22, 0, 22, 6, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const rpm = Math.round(frac * 11800), g = Math.round(frac * 840);
      drawTag(ctx, x, y - 48, `${rpm} RPM · ${g}g`, frac > 0.1 ? '#0284C7' : '#475569');
    } else if (type === 'mpu6050') {
      ctx.fillStyle = '#0284C7'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2;
      roundRect(ctx, x - 34, y - 28, 68, 56, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.fillRect(x - 10, y - 10, 20, 20);
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x, y - 12); ctx.moveTo(x + 12, y); ctx.lineTo(x + 24, y); ctx.stroke();
      drawTag(ctx, x, y - 38, `P:${st.env.imuPitch}° R:${st.env.imuRoll}°`, '#0D9488');
    } else if (type === 'oled') {
      // 0.96" SSD1306 I2C OLED Display (128x64)
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
      roundRect(ctx, x - 94, y - 52, 188, 104, 8); ctx.fill(); ctx.stroke();
      // Pure obsidian OLED glass
      ctx.fillStyle = '#020617';
      ctx.fillRect(x - 84, y - 40, 168, 80);
      if (st.running) {
        // Yellow top status zone (authentic dual-color 0.96" SSD1306!)
        ctx.fillStyle = '#FDE047'; ctx.font = '800 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(st.oled.title || 'SSD1306 OLED', x, y - 26);
        ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - 82, y - 20); ctx.lineTo(x + 82, y - 20); ctx.stroke();

        if (st.oled.horizon) {
          // Live Artificial Horizon graphics!
          const { pitch, roll } = st.oled.horizon;
          ctx.save();
          ctx.beginPath(); ctx.rect(x - 82, y - 18, 164, 42); ctx.clip();
          ctx.translate(x, y + 3 + pitch * 0.42);
          ctx.rotate((-roll * Math.PI) / 180);
          ctx.fillStyle = 'rgba(56,189,248,0.18)'; ctx.fillRect(-120, -60, 240, 60);
          ctx.fillStyle = 'rgba(245,158,11,0.22)'; ctx.fillRect(-120, 0, 240, 60);
          ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-100, 0); ctx.lineTo(100, 0); ctx.stroke();
          ctx.restore();
          // Center aircraft crosshair
          ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x - 16, y + 3); ctx.lineTo(x - 5, y + 3); ctx.moveTo(x + 5, y + 3); ctx.lineTo(x + 16, y + 3); ctx.stroke();
          ctx.fillStyle = '#38BDF8'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(st.oled.lines[2] || '', x, y + 35);
        } else {
          ctx.fillStyle = '#38BDF8'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
          ctx.fillText(st.oled.lines[0] || '', x - 78, y - 4);
          ctx.fillText(st.oled.lines[1] || '', x - 78, y + 14);
          ctx.fillStyle = '#34D399';
          ctx.fillText(st.oled.lines[2] || '', x - 78, y + 32);
        }
      }
    } else if (type === 'dht22') {
      ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2;
      roundRect(ctx, x - 26, y - 28, 52, 56, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      for (let gx = -16; gx <= 12; gx += 12) for (let gy = -18; gy <= 8; gy += 12) ctx.fillRect(x + gx, y + gy, 7, 7);
      drawTag(ctx, x, y - 38, `${st.env.tempC.toFixed(0)}°C · ${st.env.humidityPct}%`, '#0284C7');
    } else if (type === 'mq2') {
      const high = st.env.gasPpm > 420;
      if (high) {
        const gg = ctx.createRadialGradient(x, y, 6, x, y, 44);
        gg.addColorStop(0, 'rgba(249,115,22,0.55)'); gg.addColorStop(1, 'transparent');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = high ? '#F97316' : '#475569'; ctx.lineWidth = 2;
      roundRect(ctx, x - 28, y - 22, 56, 44, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = high ? '#EA580C' : '#475569'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      drawTag(ctx, x, y - 34, `${st.env.gasPpm} ppm`, high ? '#EA580C' : '#475569');
    }

    // Component Caption
    ctx.fillStyle = '#334155'; ctx.font = '700 8px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    const capY = (type === 'oled') ? y + 65 : (type === 'lcd' ? y + 46 : y + 48);
    ctx.fillText(label || '', x, capY);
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

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(148,163,184,0.18)';
    for (let gx = 18; gx < w; gx += 22) for (let gy = 18; gy < h; gy += 22) ctx.fillRect(gx, gy, 1.5, 1.5);

    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`CIRKIT/WOKWI-STYLE WORKBENCH · TOOL: ${ui.tool.toUpperCase()} · ${st.running ? 'POWER ON (5.0V USB)' : 'STANDBY'}`, 16, 22);

    drawUnoBoard(ctx);
    drawBreadboard(ctx);

    // Preset + custom curved jumper wires with live current pulses
    const pr = PROJECTS[ui.project];
    (pr ? pr.wires : []).forEach(wr => {
      const active = wr.pin !== undefined && (st.digitalOut[wr.pin] === 1 || st.pwmOut[wr.pin] > 15);
      drawCurvedWire(ctx, getUnoPinXY(wr.from), getPartAnchor(wr.to), wr.col, active);
    });
    drawModuleLinks(ctx);
    ui.customWires.forEach(wr => drawCurvedWire(ctx, wr.p0, wr.p1, wr.col, false));

    getActiveParts().forEach(p => drawComponent(ctx, p));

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
        if (!ui.wireStart) ui.wireStart = { x: mx, y: my };
        else {
          const cols = ['#38BDF8', '#F59E0B', '#10B981', '#EC4899', '#A855F7'];
          ui.customWires.push({ p0: [ui.wireStart.x, ui.wireStart.y], p1: [mx, my], col: cols[ui.customWires.length % cols.length] });
          ui.wireStart = null;
        }
        return;
      }
      if (ui.tool === 'delWire') { if (ui.customWires.length) ui.customWires.pop(); return; }

      const parts = getActiveParts();
      for (const p of parts) {
        if (p.type === 'button' && Math.hypot(mx - p.x, my - p.y) < 30) { st.env.buttonPressed = true; return; }
        if (p.type === 'pir' && Math.hypot(mx - p.x, my - p.y) < 34) { st.env.pirMotion = !st.env.pirMotion; renderEnvControls(); return; }
        if (p.type === 'pot' && Math.hypot(mx - p.x, my - p.y) < 32) { ui.draggingTarget = 'pot'; return; }
        if (p.type === 'ultrasonic' && my > p.y - 36 && my < p.y + 36 && mx > p.x + 50) {
          ui.draggingTarget = 'obstacle'; updateObstacleFromX(mx, p.x); return;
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

    window.addEventListener('mouseup', () => { st.env.buttonPressed = false; ui.draggingTarget = null; });
  }

  /* ---------- Part 1: Interactive UNO R3 Pinout Inspector ---------- */
  const PINOUT_INFO = {
    mcu: {
      title: 'ATmega328P-PU Microcontroller (The Brain)',
      specs: '8-bit AVR · 16 MHz Clock · 32 KB Flash · 2 KB SRAM · 1 KB EEPROM',
      body: 'Executes your compiled C++ sketch (setup & loop) 16 million times per second. It reads voltages from sensors, runs your math/if-else logic, and flips pins between 0V and 5V.'
    },
    digital: {
      title: 'Digital I/O Pins (D0 – D13)',
      specs: 'LOW = 0V · HIGH = 5V · Safe Current = 20 mA (Abs Max 40 mA)',
      body: 'Use pinMode(), digitalWrite(), and digitalRead() for LEDs, relays, stepper drivers, and pushbuttons. Pins D0/D1 carry USB Serial; Pin D13 mirrors the on-board amber "L" LED.'
    },
    pwm: {
      title: 'PWM (~) Analog-Emulation Pins (~3, ~5, ~6, ~9, ~10, ~11)',
      specs: '8-bit Duty Cycle (0..255) · 490 Hz / 980 Hz Switching',
      body: 'Rapidly switches 5V ON and OFF using analogWrite(pin, 0..255) to smoothly dim LEDs, modulate L298N/MOSFET motor speeds, and drive 50 Hz Servo & BLDC ESC signals.'
    },
    analog: {
      title: 'Analog Input Pins (A0 – A5 · 10-Bit ADC + I2C)',
      specs: '0–5V → Integer 0..1023 (4.88 mV/step) · A4=SDA · A5=SCL',
      body: 'Reads continuous voltages from potentiometers, LDRs, TMP36, and MQ-2 gas sensors. Pins A4 (SDA) and A5 (SCL) also serve as the hardware I2C bus for MPU6050 IMUs and OLED screens!'
    },
    power: {
      title: 'Power Supply & Ground Rails (3.3V, 5V, GND, Vin)',
      specs: 'USB 5V OR DC Jack 7–12V · Always Common-GND External Motor Supplies!',
      body: 'Power logic sensors from 5V/3.3V, but ALWAYS power DC/Stepper/BLDC motors from a separate external battery through a Driver (L298N, A4988, ESC) with a shared GND wire.'
    },
    usb: {
      title: 'USB-B Port & Serial Bridge (ATmega16U2)',
      specs: '5V Power + Sketch Upload + 9600–115200 Baud Serial Telemetry',
      body: 'Powers the board, flashes your C++ sketch, and streams live sensor readings to your Serial Monitor via Serial.println().'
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
        <div class="eyebrow" style="margin-bottom:4px;">Selected UNO R3 Block</div>
        <h3 style="font-family:'Newsreader',serif;font-size:1.28rem;margin-bottom:6px;">${d.title}</h3>
        <div style="font-family:'JetBrains Mono',monospace;font-size:0.73rem;color:var(--cobalt);background:var(--cobalt-soft);padding:6px 10px;border-radius:8px;margin-bottom:10px;font-weight:600;">${d.specs}</div>
        <p style="font-size:0.86rem;color:var(--muted);line-height:1.6;margin:0;">${d.body}</p>`;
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
    setProjCat(cat) { ui.projCat = cat; renderProjectList(); },
    setTool(t) {
      ui.tool = t; ui.wireStart = null;
      document.querySelectorAll('.ard-tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
    },
    addExtraPart(type) {
      const idx = ui.customParts.length;
      const x = 445 + (idx % 3) * 115;
      const y = 342 - Math.floor(idx / 3) * 85;
      if (type === 'led') ui.customParts.push({ id: 'cled' + idx, type: 'led', color: '#34D399', label: 'EXTRA LED (D13)', pin: 13, x, y });
      else if (type === 'buzzer') ui.customParts.push({ id: 'cbuz' + idx, type: 'buzzer', label: 'EXTRA BUZZER (D8)', pin: 8, x, y });
      else if (type === 'servo') ui.customParts.push({ id: 'csrv' + idx, type: 'servo', label: 'EXTRA SERVO (~D9)', pin: 9, x, y });
      else if (type === 'oled') ui.customParts.push({ id: 'coled' + idx, type: 'oled', label: 'EXTRA I2C OLED', x: 640, y: 145 });
    },
    setButton(v) { st.env.buttonPressed = !!v; },
    setMotorDir(d) { st.env.motorDir = d; renderEnvControls(); },
    togglePIR() { st.env.pirMotion = !st.env.pirMotion; renderEnvControls(); },
    setEnv(k, v) {
      st.env[k] = parseFloat(v);
      const mapLbl = {
        potVal: ['ardLblPot', `${st.env.potVal} (${((st.env.potVal / 1023) * 5).toFixed(2)}V)`],
        distanceCm: ['ardLblDist', `${st.env.distanceCm} cm`],
        lightPct: ['ardLblLight', `${st.env.lightPct}%`],
        tempC: ['ardLblTemp', `${st.env.tempC.toFixed(1)} °C`],
        humidityPct: ['ardLblHum', `${st.env.humidityPct}% RH`],
        gasPpm: ['ardLblGas', `${st.env.gasPpm} ppm`],
        imuPitch: ['ardLblPitch', `${st.env.imuPitch}°`],
        imuRoll: ['ardLblRoll', `${st.env.imuRoll}°`]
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
