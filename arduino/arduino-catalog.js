/* ============================================================================
 * kapushenoy.com/arduino — Component, Pinout & Bench Instrument Catalog
 * Exports window.ArduinoCatalog:
 *  - LEVELS (3), CATEGORIES (5), COMPONENTS (34 canonical), TYPE_ALIASES, UNO_PINS
 *  - getComponent(type), listByCategory(cat), searchComponents(query)
 *  - rotatePinOffset(dx, dy, rotationDeg), getPinWorldPos(part, pinId)
 * ============================================================================ */

window.ArduinoCatalog = (function () {
  'use strict';

  const LEVELS = [
    { id: 'beginner', label: 'Beginner', order: 1 },
    { id: 'intermediate', label: 'Intermediate', order: 2 },
    { id: 'advanced', label: 'Advanced', order: 3 }
  ];

  const CATEGORIES = [
    { id: 'basic', label: 'Basic' },
    { id: 'drivers', label: 'Drivers & Semi' },
    { id: 'sensors', label: 'Sensors' },
    { id: 'actuators', label: 'Actuators & Displays' },
    { id: 'instruments', label: 'Bench Instruments' }
  ];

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

  const UNO_TOP_LABELS = ['GND', '13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0'];
  const UNO_BOT_LABELS = ['3.3V', '5V', 'GND2', 'Vin', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  const PWM_NUMS = new Set([3, 5, 6, 9, 10, 11]);

  const UNO_PINS = [];
  UNO_TOP_LABELS.forEach((lbl, ti) => {
    const isGnd = lbl === 'GND';
    const num = isGnd ? null : parseInt(lbl, 10);
    UNO_PINS.push({
      id: isGnd ? 'GND' : 'D' + lbl,
      alias: lbl,
      canonical: isGnd ? 'uno:GND' : 'uno:D' + lbl,
      label: isGnd ? 'GND' : (PWM_NUMS.has(num) ? '~D' + lbl : 'D' + lbl),
      num,
      pwm: num !== null && PWM_NUMS.has(num),
      dir: isGnd ? 'gnd' : 'bidir',
      header: 'top',
      x: 92 + ti * 16.2,
      y: 86
    });
  });
  UNO_BOT_LABELS.forEach((lbl, bi) => {
    let id = lbl;
    let canonical = 'uno:' + lbl;
    let num = null;
    let dir = 'pwr';
    if (lbl === 'GND2') {
      id = 'GND2';
      canonical = 'uno:GND';
      dir = 'gnd';
    } else if (lbl === 'Vin') {
      id = 'VIN';
      canonical = 'uno:VIN';
    } else if (lbl.startsWith('A')) {
      num = 14 + parseInt(lbl.slice(1), 10);
      dir = 'bidir';
    }
    UNO_PINS.push({
      id,
      alias: lbl,
      canonical,
      label: lbl === 'GND2' ? 'GND' : lbl,
      num,
      pwm: false,
      dir,
      header: 'bottom',
      x: 124 + bi * 18.8,
      y: 368
    });
  });

  function p(id, label, dir, dx, dy) {
    return { id, label, dir, dx, dy };
  }

  const COMPONENTS = {
    /* ---------- Category 1: basic (8) ---------- */
    resistor: {
      type: 'resistor',
      name: 'Axial Resistor',
      cat: 'basic',
      simulatable: true,
      description: 'Through-hole axial carbon-film resistor limiting current and forming voltage dividers.',
      width: 64,
      height: 24,
      pins: [p('a', '1', 'passive', -32, 0), p('b', '2', 'passive', 32, 0)],
      defaultProps: { resistanceOhm: 220, tolerancePct: 5 },
      propSchema: [
        { key: 'resistanceOhm', label: 'Resistance', type: 'number', min: 1, max: 10000000, step: 10, unit: 'Ω' },
        { key: 'tolerancePct', label: 'Tolerance', type: 'select', options: ['1', '5', '10'], unit: '%' }
      ]
    },
    led: {
      type: 'led',
      name: '5mm LED',
      cat: 'basic',
      simulatable: true,
      description: 'Light-emitting diode with color-specific forward drop (Vf) and 40 mA overcurrent protection flag.',
      width: 36,
      height: 48,
      pins: [p('anode', '+ (A)', 'in', -8, 24), p('cathode', '− (K)', 'gnd', 8, 24)],
      defaultProps: { color: 'red', vf: 2.0, maxCurrentMa: 40 },
      propSchema: [
        { key: 'color', label: 'Color', type: 'select', options: ['red', 'amber', 'green', 'blue', 'white'] },
        { key: 'vf', label: 'Forward Voltage (Vf)', type: 'number', min: 1.5, max: 3.8, step: 0.1, unit: 'V' }
      ]
    },
    rgb_led: {
      type: 'rgb_led',
      name: 'RGB LED',
      cat: 'basic',
      simulatable: true,
      description: '4-pin tri-color RGB LED supporting common-cathode or common-anode wiring with per-channel PWM blending.',
      width: 52,
      height: 52,
      pins: [
        p('r', 'R', 'in', -18, 26),
        p('common', 'COM', 'gnd', -6, 26),
        p('g', 'G', 'in', 6, 26),
        p('b', 'B', 'in', 18, 26)
      ],
      defaultProps: { commonType: 'cathode', maxCurrentMa: 40 },
      propSchema: [
        { key: 'commonType', label: 'Common Pin', type: 'select', options: ['cathode', 'anode'] }
      ]
    },
    capacitor: {
      type: 'capacitor',
      name: 'Capacitor',
      cat: 'basic',
      simulatable: true,
      description: 'Electrolytic or ceramic capacitor modeling exponential RC charging/discharging and reverse-polarity checks.',
      width: 40,
      height: 48,
      pins: [p('pos', '+', 'passive', -8, 24), p('neg', '−', 'passive', 8, 24)],
      defaultProps: { capacitanceUf: 100, polarized: true, maxVoltageV: 25 },
      propSchema: [
        { key: 'capacitanceUf', label: 'Capacitance', type: 'number', min: 0.001, max: 100000, step: 1, unit: 'µF' },
        { key: 'polarized', label: 'Polarized Electrolytic', type: 'boolean' },
        { key: 'maxVoltageV', label: 'Rated Voltage', type: 'number', min: 5, max: 100, step: 5, unit: 'V' }
      ]
    },
    pushbutton: {
      type: 'pushbutton',
      name: 'Tactile Pushbutton',
      cat: 'basic',
      simulatable: true,
      description: '4-pin momentary tactile switch (1A-2A and 1B-2B internally bridged; A bridges to B when pressed).',
      width: 48,
      height: 48,
      pins: [
        p('a1', '1A', 'passive', -24, -14),
        p('a2', '2A', 'passive', 24, -14),
        p('b1', '1B', 'passive', -24, 14),
        p('b2', '2B', 'passive', 24, 14)
      ],
      defaultProps: { pressed: false, momentary: true },
      propSchema: [
        { key: 'pressed', label: 'Pressed', type: 'boolean' }
      ]
    },
    slide_switch: {
      type: 'slide_switch',
      name: 'SPDT Slide Switch',
      cat: 'basic',
      simulatable: true,
      description: 'Single-pole double-throw slide switch routing COM to throw A or throw B.',
      width: 48,
      height: 36,
      pins: [
        p('p1', 'A', 'passive', -14, 18),
        p('com', 'COM', 'passive', 0, 18),
        p('p2', 'B', 'passive', 14, 18)
      ],
      defaultProps: { position: 'A' },
      propSchema: [
        { key: 'position', label: 'Switch Position', type: 'select', options: ['A', 'B'] }
      ]
    },
    potentiometer: {
      type: 'potentiometer',
      name: '10kΩ Potentiometer',
      cat: 'basic',
      simulatable: true,
      description: '3-terminal rotary potentiometer acting as a variable resistive voltage divider.',
      width: 52,
      height: 56,
      pins: [
        p('vcc', 'VCC', 'pwr', -14, 28),
        p('wiper', 'SIG', 'out', 0, 28),
        p('gnd', 'GND', 'gnd', 14, 28)
      ],
      defaultProps: { resistanceOhm: 10000, valuePct: 55 },
      propSchema: [
        { key: 'valuePct', label: 'Wiper Position', type: 'range', min: 0, max: 100, step: 1, unit: '%' },
        { key: 'resistanceOhm', label: 'Total Resistance', type: 'number', min: 100, max: 1000000, step: 1000, unit: 'Ω' }
      ]
    },
    buzzer: {
      type: 'buzzer',
      name: 'Piezo Buzzer',
      cat: 'basic',
      simulatable: true,
      description: 'Piezoelectric sounder driven by tone() frequencies or DC active drive.',
      width: 48,
      height: 48,
      pins: [p('pos', '+', 'in', -10, 24), p('neg', '−', 'gnd', 10, 24)],
      defaultProps: { passive: true, resonantHz: 2048 },
      propSchema: [
        { key: 'passive', label: 'Passive (tone() driven)', type: 'boolean' }
      ]
    },

    /* ---------- Category 2: drivers (7) ---------- */
    mosfet_n: {
      type: 'mosfet_n',
      name: 'IRFZ44N N-MOSFET',
      cat: 'drivers',
      simulatable: true,
      description: 'N-channel power MOSFET switching low-side DC loads when V_GS exceeds V_th.',
      width: 44,
      height: 56,
      pins: [
        p('g', 'G', 'in', -12, 28),
        p('d', 'D', 'bidir', 0, 28),
        p('s', 'S', 'bidir', 12, 28)
      ],
      defaultProps: { vth: 2.5, rdsOn: 0.02 },
      propSchema: [
        { key: 'vth', label: 'Gate Threshold (Vth)', type: 'number', min: 1.0, max: 5.0, step: 0.1, unit: 'V' },
        { key: 'rdsOn', label: 'On-Resistance (RdsOn)', type: 'number', min: 0.005, max: 2.0, step: 0.005, unit: 'Ω' }
      ]
    },
    diode: {
      type: 'diode',
      name: '1N4007 Diode',
      cat: 'drivers',
      simulatable: true,
      description: 'Standard silicon rectifier and flyback protection diode with ~0.7 V forward drop.',
      width: 60,
      height: 24,
      pins: [p('a', 'A (+)', 'passive', -30, 0), p('k', 'K (−)', 'passive', 30, 0)],
      defaultProps: { vf: 0.7 },
      propSchema: [
        { key: 'vf', label: 'Forward Drop (Vf)', type: 'number', min: 0.2, max: 1.5, step: 0.05, unit: 'V' }
      ]
    },
    l298n: {
      type: 'l298n',
      name: 'L298N Dual H-Bridge',
      cat: 'drivers',
      simulatable: true,
      description: 'Dual full H-bridge motor driver for bidirectional speed and brake control of DC motors.',
      width: 96,
      height: 84,
      pins: [
        p('ena', 'ENA', 'in', -36, 42),
        p('in1', 'IN1', 'in', -24, 42),
        p('in2', 'IN2', 'in', -12, 42),
        p('in3', 'IN3', 'in', 0, 42),
        p('in4', 'IN4', 'in', 12, 42),
        p('enb', 'ENB', 'in', 24, 42),
        p('vcc12', '+12V', 'pwr', -48, -20),
        p('gnd', 'GND', 'gnd', -48, 0),
        p('vcc5', '+5V', 'pwr', -48, 20),
        p('out1', 'OUT1', 'out', 48, -24),
        p('out2', 'OUT2', 'out', 48, -8),
        p('out3', 'OUT3', 'out', 48, 8),
        p('out4', 'OUT4', 'out', 48, 24)
      ],
      defaultProps: { supplyV: 12.0 },
      propSchema: [
        { key: 'supplyV', label: 'Motor Supply', type: 'number', min: 5, max: 35, step: 0.5, unit: 'V' }
      ]
    },
    a4988: {
      type: 'a4988',
      name: 'A4988 Stepper Driver',
      cat: 'drivers',
      simulatable: true,
      description: 'Microstepping bipolar stepper motor driver controlled via STEP rising edges and DIR logic.',
      width: 72,
      height: 80,
      pins: [
        p('en', 'EN', 'in', -36, -28),
        p('vdd', 'VDD', 'pwr', -36, -14),
        p('gnd', 'GND', 'gnd', -36, 0),
        p('step', 'STEP', 'in', -36, 14),
        p('dir', 'DIR', 'in', -36, 28),
        p('vmot', 'VMOT', 'pwr', 36, -28),
        p('a1', '1A', 'out', 36, -10),
        p('a2', '1B', 'out', 36, 4),
        p('b1', '2A', 'out', 36, 18),
        p('b2', '2B', 'out', 36, 32)
      ],
      defaultProps: { microstep: 1, currentLimitA: 1.2 },
      propSchema: [
        { key: 'microstep', label: 'Microstep', type: 'select', options: ['1', '2', '4', '8', '16'] },
        { key: 'currentLimitA', label: 'Current Limit', type: 'number', min: 0.2, max: 2.0, step: 0.1, unit: 'A' }
      ]
    },
    uln2003: {
      type: 'uln2003',
      name: 'ULN2003 Darlington Array',
      cat: 'drivers',
      simulatable: true,
      description: '4-channel high-current sink driver array for unipolar stepper motors like the 28BYJ-48.',
      width: 90,
      height: 72,
      pins: [
        p('in1', 'IN1', 'in', -45, -21),
        p('in2', 'IN2', 'in', -45, -7),
        p('in3', 'IN3', 'in', -45, 7),
        p('in4', 'IN4', 'in', -45, 21),
        p('vcc', '+5V', 'pwr', -12, 36),
        p('gnd', 'GND', 'gnd', 12, 36),
        p('out1', 'A', 'out', 45, -21),
        p('out2', 'B', 'out', 45, -7),
        p('out3', 'C', 'out', 45, 7),
        p('out4', 'D', 'out', 45, 21)
      ],
      defaultProps: { supplyV: 5.0 },
      propSchema: [
        { key: 'supplyV', label: 'Coil Supply', type: 'number', min: 5, max: 12, step: 1, unit: 'V' }
      ]
    },
    relay5v: {
      type: 'relay5v',
      name: '5V Opto-Relay',
      cat: 'drivers',
      simulatable: true,
      description: 'Opto-isolated electromechanical SPDT relay bridging COM to NO or NC.',
      width: 84,
      height: 68,
      pins: [
        p('vcc', 'VCC', 'pwr', -42, -16),
        p('gnd', 'GND', 'gnd', -42, 0),
        p('in', 'IN', 'in', -42, 16),
        p('no', 'NO', 'passive', 42, -16),
        p('com', 'COM', 'passive', 42, 0),
        p('nc', 'NC', 'passive', 42, 16)
      ],
      defaultProps: { activeLow: false, triggerV: 3.0 },
      propSchema: [
        { key: 'activeLow', label: 'Active-Low Trigger', type: 'boolean' }
      ]
    },
    esc30a: {
      type: 'esc30a',
      name: '30A BLDC ESC',
      cat: 'drivers',
      simulatable: true,
      description: 'Electronic speed controller converting 1000–2000 µs servo pulses into 3-phase brushless drive.',
      width: 84,
      height: 56,
      pins: [
        p('sig', 'SIG', 'in', -42, -12),
        p('vcc', '+BATT', 'pwr', -42, 4),
        p('gnd', 'GND', 'gnd', -42, 18),
        p('u', 'U', 'out', 42, -14),
        p('v', 'V', 'out', 42, 0),
        p('w', 'W', 'out', 42, 14)
      ],
      defaultProps: { batteryV: 11.1, minUs: 1000, maxUs: 2000 },
      propSchema: [
        { key: 'batteryV', label: 'LiPo Battery', type: 'number', min: 7.4, max: 16.8, step: 0.1, unit: 'V' }
      ]
    },

    /* ---------- Category 3: sensors (7) ---------- */
    hcsr04: {
      type: 'hcsr04',
      name: 'HC-SR04 Ultrasonic',
      cat: 'sensors',
      simulatable: true,
      description: '40 kHz acoustic time-of-flight rangefinder measuring obstacle distance from 2 cm to 400 cm.',
      width: 96,
      height: 48,
      pins: [
        p('vcc', 'VCC', 'pwr', -21, 24),
        p('trig', 'TRIG', 'in', -7, 24),
        p('echo', 'ECHO', 'out', 7, 24),
        p('gnd', 'GND', 'gnd', 21, 24)
      ],
      defaultProps: { distanceCm: 34 },
      propSchema: [
        { key: 'distanceCm', label: 'Target Distance', type: 'range', min: 2, max: 400, step: 1, unit: 'cm' }
      ]
    },
    ldr: {
      type: 'ldr',
      name: 'LDR Photoresistor',
      cat: 'sensors',
      simulatable: true,
      description: 'Cadmium-sulfide light-dependent resistor varying from ~1 MΩ in darkness to ~1 kΩ in bright light.',
      width: 44,
      height: 48,
      pins: [p('a', '1', 'passive', -10, 24), p('b', '2', 'passive', 10, 24)],
      defaultProps: { lightPct: 72 },
      propSchema: [
        { key: 'lightPct', label: 'Ambient Light', type: 'range', min: 0, max: 100, step: 1, unit: '%' }
      ]
    },
    tmp36: {
      type: 'tmp36',
      name: 'TMP36 Temp Sensor',
      cat: 'sensors',
      simulatable: true,
      description: 'Precision analog temperature sensor outputting 10 mV/°C with a 500 mV offset at 0 °C.',
      width: 40,
      height: 44,
      pins: [
        p('vcc', '+Vs', 'pwr', -12, 22),
        p('out', 'Vout', 'out', 0, 22),
        p('gnd', 'GND', 'gnd', 12, 22)
      ],
      defaultProps: { tempC: 29.0 },
      propSchema: [
        { key: 'tempC', label: 'Temperature', type: 'range', min: -40, max: 125, step: 0.5, unit: '°C' }
      ]
    },
    dht22: {
      type: 'dht22',
      name: 'DHT22 Temp/Humidity',
      cat: 'sensors',
      simulatable: true,
      description: 'Single-wire digital temperature and relative humidity environmental sensor.',
      width: 56,
      height: 60,
      pins: [
        p('vcc', 'VCC', 'pwr', -18, 30),
        p('data', 'DATA', 'bidir', -6, 30),
        p('nc', 'NC', 'passive', 6, 30),
        p('gnd', 'GND', 'gnd', 18, 30)
      ],
      defaultProps: { tempC: 29.0, humidityPct: 54 },
      propSchema: [
        { key: 'tempC', label: 'Temperature', type: 'range', min: -40, max: 80, step: 0.5, unit: '°C' },
        { key: 'humidityPct', label: 'Relative Humidity', type: 'range', min: 0, max: 100, step: 1, unit: '%' }
      ]
    },
    pir: {
      type: 'pir',
      name: 'HC-SR501 PIR Motion',
      cat: 'sensors',
      simulatable: true,
      description: 'Passive infrared motion detector driving OUT to 3.3 V when warm movement is detected.',
      width: 68,
      height: 56,
      pins: [
        p('vcc', 'VCC', 'pwr', -14, 28),
        p('out', 'OUT', 'out', 0, 28),
        p('gnd', 'GND', 'gnd', 14, 28)
      ],
      defaultProps: { motion: false },
      propSchema: [
        { key: 'motion', label: 'Motion Detected', type: 'boolean' }
      ]
    },
    mq2: {
      type: 'mq2',
      name: 'MQ-2 Smoke/Gas',
      cat: 'sensors',
      simulatable: true,
      description: 'Chemiresistive gas/smoke sensor with proportional analog output A0 and threshold comparator D0.',
      width: 60,
      height: 52,
      pins: [
        p('vcc', 'VCC', 'pwr', -18, 26),
        p('gnd', 'GND', 'gnd', -6, 26),
        p('d0', 'D0', 'out', 6, 26),
        p('a0', 'A0', 'out', 18, 26)
      ],
      defaultProps: { gasPpm: 160, thresholdPpm: 420 },
      propSchema: [
        { key: 'gasPpm', label: 'Gas Concentration', type: 'range', min: 50, max: 1000, step: 10, unit: 'ppm' },
        { key: 'thresholdPpm', label: 'D0 Threshold', type: 'number', min: 100, max: 900, step: 10, unit: 'ppm' }
      ]
    },
    mpu6050: {
      type: 'mpu6050',
      name: 'MPU6050 6-Axis IMU',
      cat: 'sensors',
      simulatable: true,
      description: 'I2C 3-axis accelerometer and gyroscope reporting live Pitch and Roll orientation.',
      width: 68,
      height: 56,
      pins: [
        p('vcc', 'VCC', 'pwr', -21, 28),
        p('gnd', 'GND', 'gnd', -7, 28),
        p('scl', 'SCL', 'in', 7, 28),
        p('sda', 'SDA', 'bidir', 21, 28)
      ],
      defaultProps: { pitchDeg: 12, rollDeg: -8 },
      propSchema: [
        { key: 'pitchDeg', label: 'Pitch Angle', type: 'range', min: -45, max: 45, step: 1, unit: '°' },
        { key: 'rollDeg', label: 'Roll Angle', type: 'range', min: -45, max: 45, step: 1, unit: '°' }
      ]
    },

    /* ---------- Category 4: actuators (9) ---------- */
    dcmotor: {
      type: 'dcmotor',
      name: '12V Geared DC Motor',
      cat: 'actuators',
      simulatable: true,
      description: 'Brushed permanent-magnet DC geared motor with bidirectional rotation proportional to terminal voltage.',
      width: 68,
      height: 68,
      pins: [p('pos', '+', 'in', -34, -10), p('neg', '−', 'in', -34, 10)],
      defaultProps: { nominalV: 12, resistanceOhm: 12, maxRpm: 320 },
      propSchema: [
        { key: 'nominalV', label: 'Nominal Voltage', type: 'number', min: 3, max: 24, step: 1, unit: 'V' },
        { key: 'resistanceOhm', label: 'Winding Resistance', type: 'number', min: 2, max: 100, step: 1, unit: 'Ω' }
      ]
    },
    servo: {
      type: 'servo',
      name: 'SG90 Micro Servo',
      cat: 'actuators',
      simulatable: true,
      description: 'Closed-loop 180° positional micro servo controlled by 50 Hz PWM pulses.',
      width: 72,
      height: 48,
      pins: [
        p('sig', 'SIG', 'in', -16, 24),
        p('vcc', 'VCC', 'pwr', 0, 24),
        p('gnd', 'GND', 'gnd', 16, 24)
      ],
      defaultProps: { initialAngle: 90 },
      propSchema: [
        { key: 'initialAngle', label: 'Initial Angle', type: 'range', min: 0, max: 180, step: 1, unit: '°' }
      ]
    },
    stepper_nema: {
      type: 'stepper_nema',
      name: 'NEMA-17 Stepper',
      cat: 'actuators',
      simulatable: true,
      description: 'Bipolar 2-phase 200-step/rev (1.8°/step) hybrid stepper motor for CNC and robotics.',
      width: 72,
      height: 72,
      pins: [
        p('a1', '1A', 'in', -36, -18),
        p('a2', '1B', 'in', -36, -6),
        p('b1', '2A', 'in', -36, 6),
        p('b2', '2B', 'in', -36, 18)
      ],
      defaultProps: { stepAngleDeg: 1.8 },
      propSchema: [
        { key: 'stepAngleDeg', label: 'Step Angle', type: 'number', min: 0.9, max: 15, step: 0.9, unit: '°' }
      ]
    },
    stepper_28byj: {
      type: 'stepper_28byj',
      name: '28BYJ-48 Stepper',
      cat: 'actuators',
      simulatable: true,
      description: '5V 4-phase unipolar geared stepper motor driven by a ULN2003 Darlington array.',
      width: 64,
      height: 68,
      pins: [
        p('in1', 'A', 'in', -32, -16),
        p('in2', 'B', 'in', -32, -8),
        p('in3', 'C', 'in', -32, 0),
        p('in4', 'D', 'in', -32, 8),
        p('vcc', '+5V', 'pwr', -32, 16)
      ],
      defaultProps: { gearRatio: 64 },
      propSchema: [
        { key: 'gearRatio', label: 'Gear Ratio', type: 'number', min: 1, max: 64, step: 1 }
      ]
    },
    bldc_prop: {
      type: 'bldc_prop',
      name: '2212 BLDC + Prop',
      cat: 'actuators',
      simulatable: true,
      description: '3-phase outrunner brushless drone motor with propeller driven by an ESC.',
      width: 76,
      height: 76,
      pins: [
        p('u', 'U', 'in', -38, -12),
        p('v', 'V', 'in', -38, 0),
        p('w', 'W', 'in', -38, 12)
      ],
      defaultProps: { kvRating: 920, maxRpm: 11800 },
      propSchema: [
        { key: 'kvRating', label: 'KV Rating', type: 'number', min: 400, max: 2600, step: 20, unit: 'KV' }
      ]
    },
    fan12v: {
      type: 'fan12v',
      name: '12V Cooling Fan',
      cat: 'actuators',
      simulatable: true,
      description: 'Inductive 12V brushless DC cooling fan suitable for low-side MOSFET PWM speed control.',
      width: 68,
      height: 68,
      pins: [p('pos', '+12V', 'in', -34, -10), p('neg', '−', 'in', -34, 10)],
      defaultProps: { nominalV: 12, resistanceOhm: 60 },
      propSchema: [
        { key: 'nominalV', label: 'Nominal Voltage', type: 'number', min: 5, max: 24, step: 1, unit: 'V' },
        { key: 'resistanceOhm', label: 'Equivalent Resistance', type: 'number', min: 10, max: 500, step: 5, unit: 'Ω' }
      ]
    },
    lamp230v: {
      type: 'lamp230v',
      name: '230V AC Flood Lamp',
      cat: 'actuators',
      simulatable: true,
      description: 'Mains-voltage incandescent/LED flood lamp switched through a relay contact.',
      width: 60,
      height: 72,
      pins: [p('l', 'L', 'passive', -30, -10), p('n', 'N', 'passive', -30, 10)],
      defaultProps: { acVoltage: 230, powerW: 60 },
      propSchema: [
        { key: 'powerW', label: 'Lamp Power', type: 'number', min: 5, max: 200, step: 5, unit: 'W' }
      ]
    },
    lcd1602: {
      type: 'lcd1602',
      name: '16×2 Character LCD',
      cat: 'actuators',
      simulatable: true,
      description: 'HD44780-compatible 16-column by 2-row backlit alphanumeric display in 4-bit parallel mode.',
      width: 220,
      height: 72,
      pins: [
        p('vss', 'GND', 'gnd', -90, 36),
        p('vdd', 'VCC', 'pwr', -72, 36),
        p('rs', 'RS', 'in', -54, 36),
        p('e', 'E', 'in', -36, 36),
        p('d4', 'D4', 'in', -18, 36),
        p('d5', 'D5', 'in', 0, 36),
        p('d6', 'D6', 'in', 18, 36),
        p('d7', 'D7', 'in', 36, 36)
      ],
      defaultProps: { backlight: true },
      propSchema: [
        { key: 'backlight', label: 'Backlight On', type: 'boolean' }
      ]
    },
    oled128x64: {
      type: 'oled128x64',
      name: '0.96" SSD1306 OLED',
      cat: 'actuators',
      simulatable: true,
      description: '128×64 I2C dual-color OLED graphical display supporting text and attitude horizon graphics.',
      width: 176,
      height: 104,
      pins: [
        p('gnd', 'GND', 'gnd', -24, 52),
        p('vcc', 'VCC', 'pwr', -8, 52),
        p('scl', 'SCL', 'in', 8, 52),
        p('sda', 'SDA', 'bidir', 24, 52)
      ],
      defaultProps: { i2cAddr: '0x3C' },
      propSchema: [
        { key: 'i2cAddr', label: 'I2C Address', type: 'select', options: ['0x3C', '0x3D'] }
      ]
    },

    /* ---------- Category 5: instruments (3) ---------- */
    dc_supply: {
      type: 'dc_supply',
      name: 'Bench DC Power Supply',
      cat: 'instruments',
      simulatable: true,
      description: 'Configurable lab DC supply with automatic Constant-Voltage (CV) and Constant-Current (CC) limiting.',
      width: 120,
      height: 76,
      pins: [p('pos', '+V', 'out', -20, 38), p('neg', '−GND', 'gnd', 20, 38)],
      defaultProps: { voltage: 12.0, currentLimit: 2.0, enabled: true },
      propSchema: [
        { key: 'voltage', label: 'Output Voltage', type: 'number', min: 0, max: 30, step: 0.1, unit: 'V' },
        { key: 'currentLimit', label: 'Current Limit', type: 'number', min: 0.05, max: 5.0, step: 0.05, unit: 'A' },
        { key: 'enabled', label: 'Output Enabled', type: 'boolean' }
      ]
    },
    sig_gen: {
      type: 'sig_gen',
      name: 'Function Signal Generator',
      cat: 'instruments',
      simulatable: true,
      description: 'Synthesizes sine, square, triangle, and sawtooth waveforms with adjustable frequency, Vpp, offset, and duty.',
      width: 128,
      height: 76,
      pins: [p('out', 'OUT', 'out', -20, 38), p('gnd', 'GND', 'gnd', 20, 38)],
      defaultProps: { waveform: 'sine', freqHz: 100, vpp: 5.0, offsetV: 2.5, dutyPct: 50, enabled: true },
      propSchema: [
        { key: 'waveform', label: 'Waveform', type: 'select', options: ['sine', 'square', 'triangle', 'sawtooth'] },
        { key: 'freqHz', label: 'Frequency', type: 'number', min: 0.1, max: 50000, step: 1, unit: 'Hz' },
        { key: 'vpp', label: 'Amplitude (Vpp)', type: 'number', min: 0.1, max: 20, step: 0.1, unit: 'Vpp' },
        { key: 'offsetV', label: 'DC Offset', type: 'number', min: -10, max: 10, step: 0.1, unit: 'V' },
        { key: 'dutyPct', label: 'Duty Cycle', type: 'range', min: 5, max: 95, step: 1, unit: '%' },
        { key: 'enabled', label: 'Output Enabled', type: 'boolean' }
      ]
    },
    oscilloscope: {
      type: 'oscilloscope',
      name: 'Dual-Ch Oscilloscope',
      cat: 'instruments',
      simulatable: true,
      description: '2-channel digital storage oscilloscope with edge triggering, AC/DC coupling, and live waveform metrics.',
      width: 140,
      height: 84,
      pins: [
        p('ch1', 'CH1', 'in', -36, 42),
        p('ch2', 'CH2', 'in', 0, 42),
        p('gnd', 'GND', 'gnd', 36, 42)
      ],
      defaultProps: {
        timebaseMsDiv: 5,
        vPerDiv: 2,
        coupling: 'DC',
        triggerSrc: 'ch1',
        triggerSlope: 'rising',
        triggerLevelV: 2.5,
        paused: false
      },
      propSchema: [
        { key: 'timebaseMsDiv', label: 'Timebase', type: 'select', options: ['0.1', '0.2', '0.5', '1', '2', '5', '10', '20', '50', '100', '200', '500'], unit: 'ms/div' },
        { key: 'vPerDiv', label: 'Vertical Scale', type: 'select', options: ['0.5', '1', '2', '5', '10'], unit: 'V/div' },
        { key: 'coupling', label: 'Coupling', type: 'select', options: ['DC', 'AC'] },
        { key: 'triggerSrc', label: 'Trigger Source', type: 'select', options: ['ch1', 'ch2'] },
        { key: 'triggerSlope', label: 'Trigger Slope', type: 'select', options: ['rising', 'falling'] },
        { key: 'triggerLevelV', label: 'Trigger Level', type: 'number', min: -10, max: 20, step: 0.1, unit: 'V' },
        { key: 'paused', label: 'Freeze Capture', type: 'boolean' }
      ]
    }
  };

  function getComponent(type) {
    if (!type) return null;
    const key = String(type);
    return COMPONENTS[key] || COMPONENTS[TYPE_ALIASES[key]] || null;
  }

  function listByCategory(cat) {
    const all = Object.values(COMPONENTS);
    if (!cat) return all;
    const cKey = String(cat).trim().toLowerCase();
    if (!cKey || cKey === 'all') return all;
    return all.filter((c) => c.cat === cKey);
  }

  function searchComponents(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return Object.values(COMPONENTS);
    const aliasMatched = new Set();
    Object.keys(TYPE_ALIASES).forEach((alias) => {
      if (alias.toLowerCase().includes(q)) aliasMatched.add(TYPE_ALIASES[alias]);
    });
    return Object.values(COMPONENTS).filter((c) => {
      if (aliasMatched.has(c.type)) return true;
      return (
        c.type.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.cat.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }

  function rotatePinOffset(dx, dy, rotationDeg) {
    const deg = ((Math.round((Number(rotationDeg) || 0) / 90) * 90) % 360 + 360) % 360;
    const x = Number(dx) || 0;
    const y = Number(dy) || 0;
    if (deg === 90) return { dx: (-y) || 0, dy: x || 0 };
    if (deg === 180) return { dx: (-x) || 0, dy: (-y) || 0 };
    if (deg === 270) return { dx: y || 0, dy: (-x) || 0 };
    return { dx: x || 0, dy: y || 0 };
  }

  function getPinWorldPos(part, pinId) {
    if (!part) return { x: 0, y: 0 };
    const def = getComponent(part.type);
    if (!def || !Array.isArray(def.pins)) return { x: Number(part.x) || 0, y: Number(part.y) || 0 };
    const pin = def.pins.find((item) => item.id === pinId);
    if (!pin) return { x: Number(part.x) || 0, y: Number(part.y) || 0 };
    const r = rotatePinOffset(pin.dx, pin.dy, part.rotation || 0);
    return {
      x: (Number(part.x) || 0) + r.dx,
      y: (Number(part.y) || 0) + r.dy
    };
  }

  return {
    LEVELS,
    CATEGORIES,
    COMPONENTS,
    TYPE_ALIASES,
    UNO_PINS,
    getComponent,
    listByCategory,
    searchComponents,
    rotatePinOffset,
    getPinWorldPos
  };
})();
