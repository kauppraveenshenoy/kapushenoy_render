/* ============================================================================
 * kapushenoy.com/arduino — Last-Minute-Engineers & Random-Nerd-Tutorials Style
 * Visual Interactive Arduino Course (6 Interactive Lessons) +
 * 18-Module Sensors, Drivers & Actuators Visual Hardware Encyclopedia
 * ============================================================================ */

window.ArduinoCourse = (function () {
  'use strict';

  /* ---------- Interactive Lesson Widgets State ---------- */
  const wState = {
    lesson: 'arch',
    hwCat: 'all',
    ledVs: 5.0,
    ledColor: 'red',
    adcVolts: 2.50,
    pwmVal: 128,
    hbridgeMode: 'fwd' // 'fwd' | 'rev' | 'brake' | 'coast'
  };

  const LED_SPECS = {
    red:    { name: 'Red LED',    vf: 2.0, col: '#EF4444' },
    amber:  { name: 'Yellow LED', vf: 2.1, col: '#F59E0B' },
    green:  { name: 'Green LED',  vf: 2.2, col: '#10B981' },
    blue:   { name: 'Blue LED',   vf: 3.1, col: '#3B82F6' },
    white:  { name: 'White LED',  vf: 3.2, col: '#F8FAFC' }
  };

  /* ---------- 6 Structured Interactive Course Lessons ---------- */
  const LESSONS = [
    {
      id: 'arch', num: '01', level: 'Beginner', simProj: 'blink', simLabel: 'Simulate Blink (Project 01)',
      title: 'How Arduino Thinks: Sense → Decide → Act',
      sub: 'Microcontroller architecture, Flash vs SRAM, and the void setup() / void loop() execution cycle.'
    },
    {
      id: 'digital', num: '02', level: 'Beginner', simProj: 'button', simLabel: 'Simulate LED + Pushbutton (Project 03)',
      title: 'Digital I/O, Polarity & Live LED Resistor Calculator',
      sub: 'Why 5V directly burns out an LED, Ohm’s Law sizing, and internal INPUT_PULLUP buttons.'
    },
    {
      id: 'adc', num: '03', level: 'Beginner', simProj: 'potDimmer', simLabel: 'Simulate Potentiometer ADC (Project 04)',
      title: 'Analog Sensors & Live 10-Bit ADC Binary Quantizer',
      sub: 'How Arduino slices continuous 0–5V voltage into 1,024 discrete digital levels (4.88 mV/step).'
    },
    {
      id: 'pwm', num: '04', level: 'Intermediate', simProj: 'servo', simLabel: 'Simulate Servo & PWM (Project 07)',
      title: 'PWM (~ Pins), Duty Cycle & Servo Pulse Control',
      sub: 'Modulating 5V digital pulses at 490 Hz to smoothly dim LEDs, ramp fan RPM, and steer servos.'
    },
    {
      id: 'drivers', num: '05', level: 'Essential', simProj: 'l298n', simLabel: 'Simulate L298N H-Bridge Live (Project 10)',
      title: 'Why Motors Need Drivers: H-Bridge, Stepper, Relay & ESC',
      sub: 'Never connect a motor directly to an Arduino pin (40 mA limit)! Interactive 4-switch H-Bridge demo.'
    },
    {
      id: 'buses', num: '06', level: 'Pro Maker', simProj: 'mpuOled', simLabel: 'Simulate I2C MPU6050 + OLED (Project 15)',
      title: 'I2C, SPI, UART Buses & Breadboard X-Ray Guide',
      sub: 'Talk to IMUs and OLED screens over just 2 shared I2C wires (A4/A5) + zero-short breadboard rules.'
    }
  ];

  function renderLessonBody(id) {
    if (id === 'arch') {
      return `
        <div class="lesson-figure">
          <svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg">
            <rect x="16" y="42" width="164" height="126" rx="12" fill="#13203A" stroke="#34D399" stroke-width="2"/>
            <text x="98" y="68" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">1. SENSORS (INPUT)</text>
            <text x="98" y="92" text-anchor="middle" fill="#E2E8F0" font-family="Plus Jakarta Sans,sans-serif" font-size="11.5">Buttons, Potentiometers</text>
            <text x="98" y="112" text-anchor="middle" fill="#E2E8F0" font-family="Plus Jakarta Sans,sans-serif" font-size="11.5">HC-SR04, MPU6050, DHT22</text>
            <rect x="34" y="130" width="128" height="24" rx="6" fill="#0B1222"/>
            <text x="98" y="146" text-anchor="middle" fill="#6EE7B7" font-family="JetBrains Mono,monospace" font-size="10">digitalRead / analogRead</text>

            <path d="M184 105 L228 105" stroke="#38BDF8" stroke-width="3"/>
            <polygon points="232,105 220,99 220,111" fill="#38BDF8"/>

            <rect x="236" y="22" width="168" height="166" rx="14" fill="#006670" stroke="#38BDF8" stroke-width="2.4"/>
            <text x="320" y="48" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">2. ATMEGA328P MCU</text>
            <rect x="254" y="62" width="132" height="44" rx="8" fill="#0B1222"/>
            <text x="320" y="81" text-anchor="middle" fill="#FBBF24" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">void setup()</text>
            <text x="320" y="96" text-anchor="middle" fill="#94A3B8" font-family="Plus Jakarta Sans,sans-serif" font-size="9.5">Configures pins ONCE</text>
            <rect x="254" y="116" width="132" height="54" rx="8" fill="#0B1222"/>
            <text x="320" y="138" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">void loop() &#8635;</text>
            <text x="320" y="155" text-anchor="middle" fill="#94A3B8" font-family="Plus Jakarta Sans,sans-serif" font-size="9.5">16 MHz endless cycle</text>

            <path d="M408 105 L452 105" stroke="#FBBF24" stroke-width="3"/>
            <polygon points="456,105 444,99 444,111" fill="#FBBF24"/>

            <rect x="460" y="42" width="164" height="126" rx="12" fill="#13203A" stroke="#FB7185" stroke-width="2"/>
            <text x="542" y="68" text-anchor="middle" fill="#FB7185" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">3. DRIVERS &amp; ACTUATORS</text>
            <text x="542" y="92" text-anchor="middle" fill="#E2E8F0" font-family="Plus Jakarta Sans,sans-serif" font-size="11.5">L298N, A4988, Relay, ESC</text>
            <text x="542" y="112" text-anchor="middle" fill="#E2E8F0" font-family="Plus Jakarta Sans,sans-serif" font-size="11.5">Motors, Servos, OLED, LCD</text>
            <rect x="478" y="130" width="128" height="24" rx="6" fill="#0B1222"/>
            <text x="542" y="146" text-anchor="middle" fill="#FDA4AF" font-family="JetBrains Mono,monospace" font-size="10">digitalWrite / analogWrite</text>
          </svg>
        </div>
        <div class="analogy-box"><strong>Intuitive Mental Model:</strong> Think of Arduino as a dedicated reflex brain. Unlike a Windows/Mac computer running 100 background apps, an Arduino runs <em>only your single control loop</em> deterministically—making it ideal for drones, robotic arms, and vibration dampers!</div>
        <div class="lesson-spec-grid">
          <div class="ls-box"><span>Flash Memory (Code)</span><strong>32 KB</strong><small>Stores your C++ sketch even when power is off</small></div>
          <div class="ls-box"><span>SRAM (Variables)</span><strong>2 KB</strong><small>Fast working memory while loop() runs</small></div>
          <div class="ls-box"><span>Pin Current Limit</span><strong>20 mA safe</strong><small>40 mA max—use Drivers for motors &amp; lamps!</small></div>
        </div>`;
    }

    if (id === 'digital') {
      const led = LED_SPECS[wState.ledColor] || LED_SPECS.red;
      const If = 0.015; // 15 mA safe LED current
      const Rcalc = Math.max(47, Math.round((wState.ledVs - led.vf) / If));
      const stdVals = [47, 100, 150, 220, 330, 470, 560, 680, 1000];
      const Rstd = stdVals.find(v => v >= Rcalc) || 1000;
      const Iactual = Math.max(0, ((wState.ledVs - led.vf) / Rstd) * 1000);
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive Ohm's Law LED Resistor Calculator</span>
            <code>R = (${wState.ledVs.toFixed(1)}V &minus; ${led.vf.toFixed(1)}V) / 15mA = ${Rcalc} &Omega; &rarr; Use ${Rstd} &Omega;</code>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            ${[3.3, 5.0, 9.0, 12.0].map(v => `<button class="mini-pill ${wState.ledVs === v ? 'active' : ''}" onclick="ArduinoCourse.setLedVs(${v})">Supply ${v}V</button>`).join('')}
            <span style="width:1px;background:var(--border);margin:0 4px;"></span>
            ${Object.keys(LED_SPECS).map(c => `<button class="mini-pill ${wState.ledColor === c ? 'active' : ''}" onclick="ArduinoCourse.setLedCol('${c}')">${LED_SPECS[c].name}</button>`).join('')}
          </div>
          <svg viewBox="0 0 600 150" style="width:100%;background:#0B1222;border-radius:10px;display:block;">
            <rect x="20" y="36" width="98" height="72" rx="8" fill="#006670" stroke="#38BDF8" stroke-width="2"/>
            <text x="69" y="66" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">SUPPLY</text>
            <text x="69" y="88" text-anchor="middle" fill="#FBBF24" font-family="JetBrains Mono,monospace" font-size="13" font-weight="700">${wState.ledVs.toFixed(1)} V</text>
            <line x1="118" y1="68" x2="188" y2="68" stroke="#EF4444" stroke-width="3"/>
            <rect x="188" y="54" width="96" height="28" rx="6" fill="#D6B88C" stroke="#F8FAFC" stroke-width="1.5"/>
            <rect x="204" y="54" width="8" height="28" fill="#EF4444"/><rect x="222" y="54" width="8" height="28" fill="#EF4444"/><rect x="240" y="54" width="8" height="28" fill="#92400E"/>
            <text x="236" y="42" text-anchor="middle" fill="#FDE68A" font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="700">R = ${Rstd} &Omega;</text>
            <line x1="284" y1="68" x2="365" y2="68" stroke="#EF4444" stroke-width="3"/>
            <circle cx="395" cy="68" r="24" fill="${led.col}44" stroke="${led.col}" stroke-width="2.6"/>
            <circle cx="395" cy="68" r="12" fill="${led.col}"/>
            <text x="395" y="34" text-anchor="middle" fill="#E2E8F0" font-family="JetBrains Mono,monospace" font-size="11">${led.name} (V_f=${led.vf}V)</text>
            <path d="M419 68 L515 68 L515 128 L69 128 L69 108" fill="none" stroke="#94A3B8" stroke-width="2.6"/>
            <text x="300" y="142" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="700">Actual LED Current I = ${Iactual.toFixed(1)} mA (Safe &lt; 20 mA &#10003;)</text>
          </svg>
        </div>
        <div class="rule-box"><strong>Pin Polarity &amp; Pull-Up Tip:</strong> Connect the <strong>Long LED Leg (Anode +)</strong> toward the resistor &amp; Arduino pin, and the <strong>Short Leg (Cathode &minus;)</strong> to <code>GND</code>. For pushbuttons, always use <code>pinMode(2, INPUT_PULLUP)</code> so idle = <code>HIGH</code> and pressed = <code>LOW</code> with zero floating noise!</div>`;
    }

    if (id === 'adc') {
      const adc = Math.max(0, Math.min(1023, Math.round((wState.adcVolts / 5.0) * 1023)));
      const bin = adc.toString(2).padStart(10, '0');
      const bitsHtml = bin.split('').map((b, i) =>
        `<div class="adc-bit ${b === '1' ? 'on' : ''}"><span>${b}</span><small>2<sup>${9 - i}</sup></small></div>`
      ).join('');
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive 10-Bit ADC Quantizer (A0 – A5)</span>
            <code>${wState.adcVolts.toFixed(2)} V &rarr; analogRead(A0) = ${adc}</code>
          </div>
          <div class="control-group">
            <div class="control-top"><span>Slide Sensor Input Voltage on Pin A0</span><code>${wState.adcVolts.toFixed(2)} V (Step = 4.88 mV)</code></div>
            <input type="range" min="0" max="5" step="0.05" value="${wState.adcVolts}" oninput="ArduinoCourse.setAdcVolts(this.value)">
          </div>
          <div class="adc-bits-row">${bitsHtml}</div>
          <div style="display:flex;justify-content:space-between;font-family:'JetBrains Mono',monospace;font-size:0.74rem;color:var(--muted);margin-top:8px;">
            <span>Binary: <strong>0b${bin}</strong></span>
            <span>Decimal: <strong>${adc} / 1023</strong></span>
            <span>Mapped 0–100%: <strong>${Math.round((adc / 1023) * 100)}%</strong></span>
          </div>
        </div>
        <div class="analogy-box"><strong>Why 10 Bits Matters:</strong> Arduino UNO divides 0–5V into <strong>2<sup>10</sup> = 1,024 steps</strong> (4.88 mV per step). That turns raw voltages from potentiometers, LDR light dividers, TMP36 thermometers, and MQ-2 gas sensors into clean integers your code can compare with <code>if()</code> or rescale with <code>map()</code>!</div>`;
    }

    if (id === 'pwm') {
      const duty = Math.round((wState.pwmVal / 255) * 100);
      const vAvg = (wState.pwmVal / 255) * 5.0;
      const period = 120;
      const onW = Math.max(2, (wState.pwmVal / 255) * period);
      let dPath = 'M20 96 ';
      for (let k = 0; k < 4; k++) {
        const x0 = 20 + k * period;
        if (wState.pwmVal === 0) dPath += `L${x0 + period} 96 `;
        else if (wState.pwmVal === 255) dPath += `L${x0} 26 L${x0 + period} 26 `;
        else dPath += `L${x0} 26 L${x0 + onW} 26 L${x0 + onW} 96 L${x0 + period} 96 `;
      }
      const avgY = 96 - (wState.pwmVal / 255) * 70;
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive Hardware PWM (~) Waveform Lab</span>
            <code>analogWrite(9, ${wState.pwmVal}) &rarr; ${duty}% Duty &rarr; ${vAvg.toFixed(2)}V Avg</code>
          </div>
          <div class="control-group">
            <div class="control-top"><span>PWM 8-Bit Value (0..255)</span><code>${wState.pwmVal} (${duty}%)</code></div>
            <input type="range" min="0" max="255" step="5" value="${wState.pwmVal}" oninput="ArduinoCourse.setPwmVal(this.value)">
          </div>
          <svg viewBox="0 0 540 120" style="width:100%;background:#0B1222;border-radius:10px;display:block;">
            <line x1="20" y1="26" x2="520" y2="26" stroke="rgba(148,163,184,0.18)" stroke-dasharray="4 4"/>
            <line x1="20" y1="96" x2="520" y2="96" stroke="rgba(148,163,184,0.28)"/>
            <line x1="20" y1="${avgY.toFixed(1)}" x2="520" y2="${avgY.toFixed(1)}" stroke="#FBBF24" stroke-width="1.6" stroke-dasharray="6 4"/>
            <path d="${dPath}" fill="none" stroke="#38BDF8" stroke-width="3"/>
            <text x="524" y="30" fill="#94A3B8" font-family="JetBrains Mono,monospace" font-size="9">5V</text>
            <text x="524" y="99" fill="#94A3B8" font-family="JetBrains Mono,monospace" font-size="9">0V</text>
            <text x="30" y="113" fill="#FBBF24" font-family="JetBrains Mono,monospace" font-size="10">Dashed Gold = Effective Average Voltage (${vAvg.toFixed(2)}V)</text>
          </svg>
        </div>
        <div class="rule-box"><strong>Hardware PWM Pins on UNO:</strong> Only pins marked with a tilde <strong>(~3, ~5, ~6, ~9, ~10, ~11)</strong> generate true hardware PWM. Use them to dim LEDs, drive L298N motor speed (<code>ENA/ENB</code>), or generate 50 Hz Servo / BLDC ESC pulses!</div>`;
    }

    if (id === 'drivers') {
      const m = wState.hbridgeMode;
      const cfg = {
        fwd:   { q: [1, 0, 0, 1], in1: 'HIGH', in2: 'LOW',  txt: 'Q1 & Q4 CLOSED → Current flows LEFT → RIGHT → Motor spins CLOCKWISE (Forward)!', col: '#34D399' },
        rev:   { q: [0, 1, 1, 0], in1: 'LOW',  in2: 'HIGH', txt: 'Q2 & Q3 CLOSED → Current reverses RIGHT → LEFT → Motor spins COUNTER-CLOCKWISE!', col: '#38BDF8' },
        brake: { q: [0, 0, 1, 1], in1: 'HIGH', in2: 'HIGH', txt: 'Both bottom switches shorted → Dynamic Magnetic Braking stops the shaft rapidly!', col: '#FBBF24' },
        coast: { q: [0, 0, 0, 0], in1: 'LOW',  in2: 'LOW',  txt: 'All 4 transistors OPEN → Motor disconnects and coasts freely to a stop.', col: '#94A3B8' }
      }[m];
      const sw = (x, y, lbl, on) => `
        <rect x="${x}" y="${y}" width="58" height="32" rx="6" fill="${on ? 'rgba(16,185,129,0.28)' : '#1E293B'}" stroke="${on ? '#34D399' : '#475569'}" stroke-width="2"/>
        <text x="${x + 29}" y="${y + 20}" text-anchor="middle" fill="${on ? '#6EE7B7' : '#94A3B8'}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${lbl} ${on ? 'ON' : 'OFF'}</text>`;
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive L298N H-Bridge Driver Truth Table</span>
            <code>IN1=${cfg.in1} · IN2=${cfg.in2}</code>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">
            <button class="mini-pill ${m === 'fwd' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('fwd')">Forward (CW)</button>
            <button class="mini-pill ${m === 'rev' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('rev')">Reverse (CCW)</button>
            <button class="mini-pill ${m === 'brake' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('brake')">Active Brake</button>
            <button class="mini-pill ${m === 'coast' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('coast')">Free Coast</button>
          </div>
          <svg viewBox="0 0 580 185" style="width:100%;background:#0B1222;border-radius:10px;display:block;">
            <text x="290" y="20" text-anchor="middle" fill="#EF4444" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">+12V EXTERNAL MOTOR BATTERY RAIL (SEPARATE FROM ARDUINO 5V!)</text>
            <line x1="150" y1="28" x2="430" y2="28" stroke="#EF4444" stroke-width="2.5"/>
            <line x1="179" y1="28" x2="179" y2="156" stroke="#475569" stroke-width="2.2"/>
            <line x1="401" y1="28" x2="401" y2="156" stroke="#475569" stroke-width="2.2"/>
            <line x1="179" y1="92" x2="401" y2="92" stroke="${cfg.col}" stroke-width="3.2"/>
            ${sw(150, 42, 'Q1', cfg.q[0])}
            ${sw(372, 42, 'Q2', cfg.q[1])}
            ${sw(150, 114, 'Q3', cfg.q[2])}
            ${sw(372, 114, 'Q4', cfg.q[3])}
            <circle cx="290" cy="92" r="24" fill="#13203A" stroke="${cfg.col}" stroke-width="2.6"/>
            <text x="290" y="96" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">MOTOR</text>
            <line x1="150" y1="158" x2="430" y2="158" stroke="#94A3B8" stroke-width="2.5"/>
            <text x="290" y="176" text-anchor="middle" fill="${cfg.col}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${cfg.txt}</text>
          </svg>
        </div>
        <div class="rule-box"><strong>Why Direct Motor Connection Destroys Arduinos:</strong> (1) A small DC motor draws <strong>500–2000 mA</strong> while an Arduino pin maxes out at <strong>40 mA</strong>! (2) Switching an inductive coil OFF fires a massive <strong>back-EMF voltage spike</strong> that fries the ATmega328P. Drivers (<code>L298N</code>, <code>A4988</code>, <code>ULN2003</code>, <code>Relay</code>, <code>ESC</code>, <code>MOSFET + Flyback Diode</code>) safely isolate logic from high-power muscle!</div>`;
    }

    // Lesson 06: Buses & Breadboard X-Ray
    return `
      <div class="lesson-figure">
        <svg viewBox="0 0 620 190" xmlns="http://www.w3.org/2000/svg">
          <rect x="18" y="42" width="136" height="106" rx="10" fill="#006670" stroke="#38BDF8" stroke-width="2"/>
          <text x="86" y="74" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">ARDUINO UNO</text>
          <text x="86" y="98" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono,monospace" font-size="10.5">A4 = SDA (Data)</text>
          <text x="86" y="118" text-anchor="middle" fill="#FBBF24" font-family="JetBrains Mono,monospace" font-size="10.5">A5 = SCL (Clock)</text>
          <!-- Shared 2-wire I2C Bus -->
          <line x1="154" y1="78" x2="575" y2="78" stroke="#34D399" stroke-width="2.8"/>
          <line x1="154" y1="104" x2="575" y2="104" stroke="#FBBF24" stroke-width="2.8"/>
          <!-- Device 1: MPU6050 -->
          <line x1="255" y1="78" x2="255" y2="128" stroke="#34D399" stroke-width="2"/><line x1="275" y1="104" x2="275" y2="128" stroke="#FBBF24" stroke-width="2"/>
          <rect x="206" y="128" width="122" height="46" rx="8" fill="#13203A" stroke="#38BDF8" stroke-width="1.8"/>
          <text x="267" y="148" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">MPU6050 IMU</text>
          <text x="267" y="164" text-anchor="middle" fill="#7DD3FC" font-family="JetBrains Mono,monospace" font-size="9.5">Addr: 0x68</text>
          <!-- Device 2: SSD1306 OLED -->
          <line x1="405" y1="78" x2="405" y2="128" stroke="#34D399" stroke-width="2"/><line x1="425" y1="104" x2="425" y2="128" stroke="#FBBF24" stroke-width="2"/>
          <rect x="356" y="128" width="122" height="46" rx="8" fill="#13203A" stroke="#2DD4BF" stroke-width="1.8"/>
          <text x="417" y="148" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">0.96" OLED</text>
          <text x="417" y="164" text-anchor="middle" fill="#5EEAD4" font-family="JetBrains Mono,monospace" font-size="9.5">Addr: 0x3C</text>
          <!-- Device 3: BMP280 -->
          <line x1="535" y1="78" x2="535" y2="128" stroke="#34D399" stroke-width="2"/><line x1="555" y1="104" x2="555" y2="128" stroke="#FBBF24" stroke-width="2"/>
          <rect x="494" y="128" width="108" height="46" rx="8" fill="#13203A" stroke="#A78BFA" stroke-width="1.8"/>
          <text x="548" y="148" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">BMP280</text>
          <text x="548" y="164" text-anchor="middle" fill="#C4B5FD" font-family="JetBrains Mono,monospace" font-size="9.5">Addr: 0x76</text>
          <text x="365" y="40" text-anchor="middle" fill="#E2E8F0" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">I2C BUS: UP TO 127 SENSORS &amp; DISPLAYS ON JUST 2 WIRES (A4 + A5)!</text>
        </svg>
      </div>
      <div class="lesson-spec-grid">
        <div class="ls-box"><span>UART Serial (D0/D1)</span><strong>2 Wires · 1-to-1</strong><small>USB Serial Monitor, GPS, Bluetooth HC-05</small></div>
        <div class="ls-box"><span>I2C Bus (A4/A5)</span><strong>2 Wires · 127 Devs</strong><small>MPU6050 IMU, OLED, Barometer, RTC Clock</small></div>
        <div class="ls-box"><span>SPI Bus (D10–D13)</span><strong>4 Wires · Ultra Fast</strong><small>SD Cards, TFT Displays, LoRa/nRF24 Radio</small></div>
      </div>`;
  }

  /* ---------- 18-Module Visual Hardware Encyclopedia (Drivers, Sensors, Actuators) ---------- */
  const HARDWARE = [
    // --- MOTOR & POWER DRIVERS (6) ---
    {
      id: 'l298n', cat: 'drivers', name: 'L298N Dual H-Bridge Driver', tag: 'Motor Driver · PWM + Dir',
      specs: '5–35V · 2A / Ch · 2 DC or 1 Stepper', simProj: 'l298n', color: '#DC2626',
      desc: 'Classic red heatsink dual H-bridge module controlling speed (ENA/ENB PWM) and CW/CCW direction (IN1–IN4) of two brushed DC motors.',
      wiring: 'ENA→~D9 · IN1→D8 · IN2→D7 · +12V→Batt · GND→Common GND',
      svg: '<rect x="14" y="14" width="72" height="52" rx="6" fill="#DC2626"/><rect x="30" y="20" width="40" height="22" rx="2" fill="#1E293B"/><rect x="36" y="22" width="6" height="18" fill="#64748B"/><rect x="47" y="22" width="6" height="18" fill="#64748B"/><rect x="58" y="22" width="6" height="18" fill="#64748B"/><rect x="20" y="48" width="60" height="12" rx="2" fill="#2563EB"/>'
    },
    {
      id: 'a4988', cat: 'drivers', name: 'A4988 Microstepping Driver', tag: 'Stepper Driver · STEP/DIR',
      specs: '8–35V · 2A · Up to 1/16 Microstep', simProj: 'a4988', color: '#7C3AED',
      desc: 'Compact Pololu carrier driving NEMA-17 bipolar stepper motors in 3D printers & CNC axes using just TWO Arduino pins: STEP pulses & DIR!',
      wiring: 'STEP→D3 · DIR→D2 · VMOT→12V · VDD→5V · 1A/1B/2A/2B→Coils',
      svg: '<rect x="20" y="12" width="60" height="56" rx="5" fill="#7C3AED"/><rect x="35" y="22" width="30" height="24" rx="2" fill="#0F172A"/><circle cx="50" cy="56" r="6" fill="#CBD5E1" stroke="#475569" stroke-width="1.5"/><line x1="24" y1="16" x2="24" y2="64" stroke="#FBBF24" stroke-width="3" stroke-dasharray="3 3"/><line x1="76" y1="16" x2="76" y2="64" stroke="#FBBF24" stroke-width="3" stroke-dasharray="3 3"/>'
    },
    {
      id: 'uln2003', cat: 'drivers', name: 'ULN2003 Darlington Array', tag: 'Unipolar Driver · 4-Phase',
      specs: '5–12V · 500mA / Ch · 4 Phase LEDs', simProj: 'uln2003', color: '#2563EB',
      desc: '7-channel Darlington transistor driver board paired with the popular 28BYJ-48 geared stepper motor—complete with 4 red coil-phase indicator LEDs!',
      wiring: 'IN1→D8 · IN2→D9 · IN3→D10 · IN4→D11 · +5V/GND→Ext 5V',
      svg: '<rect x="14" y="14" width="72" height="52" rx="6" fill="#1D4ED8"/><rect x="26" y="26" width="32" height="22" rx="2" fill="#0F172A"/><circle cx="68" cy="24" r="3.5" fill="#EF4444"/><circle cx="68" cy="34" r="3.5" fill="#EF4444"/><circle cx="68" cy="44" r="3.5" fill="#EF4444"/><circle cx="68" cy="54" r="3.5" fill="#EF4444"/>'
    },
    {
      id: 'relay5v', cat: 'drivers', name: '5V Opto-Isolated Relay Module', tag: 'Power Switch · AC/DC Load',
      specs: '5V Coil · Switches 250V AC / 10A', simProj: 'pirRelay', color: '#0284C7',
      desc: 'Electromagnetic switch + optical isolator letting a tiny 5V Arduino pin safely turn high-voltage room lamps, pumps, or industrial fans ON/OFF!',
      wiring: 'IN→D7 · VCC→5V · GND→GND · COM/NO→High-Power Load Loop',
      svg: '<rect x="14" y="14" width="72" height="52" rx="6" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/><rect x="22" y="20" width="38" height="40" rx="3" fill="#0284C7"/><rect x="65" y="22" width="14" height="36" rx="2" fill="#22C55E"/>'
    },
    {
      id: 'esc30a', cat: 'drivers', name: '30A BLDC Brushless ESC', tag: 'Drone Driver · 3-Phase',
      specs: '7.4–14.8V (2S–4S LiPo) · 1000–2000 µs', simProj: 'bldcEsc', color: '#D97706',
      desc: 'Electronic Speed Controller converting 50 Hz Arduino Servo pulses (1000–2000 µs) into 3-phase high-current commutation for brushless quadcopter motors!',
      wiring: 'Signal→~D9 · GND→GND · Red/Blk→LiPo · 3 Out→BLDC Phases',
      svg: '<rect x="16" y="18" width="68" height="44" rx="6" fill="#EAB308" stroke="#713F12" stroke-width="1.8"/><text x="50" y="44" text-anchor="middle" fill="#0F172A" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">30A ESC</text><line x1="6" y1="30" x2="16" y2="30" stroke="#EF4444" stroke-width="3"/><line x1="6" y1="50" x2="16" y2="50" stroke="#1E293B" stroke-width="3"/><line x1="84" y1="26" x2="94" y2="26" stroke="#38BDF8" stroke-width="2.5"/><line x1="84" y1="40" x2="94" y2="40" stroke="#38BDF8" stroke-width="2.5"/><line x1="84" y1="54" x2="94" y2="54" stroke="#38BDF8" stroke-width="2.5"/>'
    },
    {
      id: 'mosfet', cat: 'drivers', name: 'IRFZ44N MOSFET + Flyback Diode', tag: 'Solid-State PWM Driver',
      specs: 'Up to 55V · 49A · Silent High-Freq PWM', simProj: 'tempFan', color: '#059669',
      desc: 'Zero-click solid-state power transistor driving high-current PWM cooling fans, LED strips, solenoids, and MRE electromagnetic coils with a 1N4007 flyback diode!',
      wiring: 'Gate→220Ω→~D6 · Drain→Load(−) · Source→GND · Diode across Load',
      svg: '<rect x="34" y="10" width="32" height="14" rx="2" fill="#94A3B8"/><circle cx="50" cy="17" r="4" fill="#0F172A"/><rect x="30" y="24" width="40" height="30" rx="2" fill="#1E293B"/><line x1="38" y1="54" x2="38" y2="70" stroke="#CBD5E1" stroke-width="3"/><line x1="50" y1="54" x2="50" y2="70" stroke="#CBD5E1" stroke-width="3"/><line x1="62" y1="54" x2="62" y2="70" stroke="#CBD5E1" stroke-width="3"/>'
    },

    // --- SENSORS (7) ---
    {
      id: 'hcsr04', cat: 'sensors', name: 'HC-SR04 Ultrasonic Sonar', tag: 'Distance · 40 kHz Echo',
      specs: '5V · Range 2–400 cm · ±3 mm Accuracy', simProj: 'ultrasonic', color: '#0284C7',
      desc: 'Emits an ultrasonic burst from TRIG and measures ECHO return time (d = t·0.0343/2) for obstacle-avoiding robots & indoor drones.',
      wiring: 'VCC→5V · TRIG→D7 · ECHO→D6 · GND→GND',
      svg: '<rect x="10" y="18" width="80" height="44" rx="5" fill="#1D4ED8"/><circle cx="30" cy="40" r="14" fill="#CBD5E1" stroke="#334155" stroke-width="2"/><circle cx="70" cy="40" r="14" fill="#CBD5E1" stroke="#334155" stroke-width="2"/><circle cx="30" cy="40" r="7" fill="#475569"/><circle cx="70" cy="40" r="7" fill="#475569"/>'
    },
    {
      id: 'mpu6050', cat: 'sensors', name: 'MPU6050 6-Axis IMU (Accel+Gyro)', tag: 'Motion · I2C (0x68)',
      specs: '3.3–5V · 3-Axis Accel + 3-Axis Gyro', simProj: 'mpuOled', color: '#0D9488',
      desc: 'MEMS Inertial Measurement Unit measuring real-time Pitch, Roll, and Vibration G-forces for quadcopters, gimbals, and modal vibration rigs!',
      wiring: 'VCC→5V · GND→GND · SDA→A4 · SCL→A5',
      svg: '<rect x="18" y="14" width="64" height="52" rx="5" fill="#0284C7"/><rect x="40" y="30" width="20" height="20" rx="2" fill="#0F172A"/><path d="M50 20 L50 27 M58 40 L68 40" stroke="#FBBF24" stroke-width="2"/>'
    },
    {
      id: 'dht22', cat: 'sensors', name: 'DHT22 Temp & Humidity Sensor', tag: 'Climate · 1-Wire Digital',
      specs: '3.3–5V · −40..80°C · 0–100% RH', simProj: 'iotSafety', color: '#38BDF8',
      desc: 'Calibrated digital capacitive humidity + thermistor sensor outputting accurate environmental telemetry over a single data pin.',
      wiring: 'VCC→5V · DATA→D4 (w/ 10kΩ pull-up) · GND→GND',
      svg: '<rect x="24" y="10" width="52" height="52" rx="5" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/><g fill="#94A3B8"><rect x="32" y="18" width="8" height="8"/><rect x="46" y="18" width="8" height="8"/><rect x="60" y="18" width="8" height="8"/><rect x="32" y="32" width="8" height="8"/><rect x="46" y="32" width="8" height="8"/><rect x="60" y="32" width="8" height="8"/></g>'
    },
    {
      id: 'pir', cat: 'sensors', name: 'HC-SR501 PIR Motion Sensor', tag: 'Infrared · Digital HIGH',
      specs: '5V · 120° Fresnel Lens · 7m Range', simProj: 'pirRelay', color: '#10B981',
      desc: 'Detects warm human/animal body infrared radiation changes, outputting clean HIGH (3.3V/5V) to trigger automated lights & security alarms.',
      wiring: 'VCC→5V · OUT→D4 · GND→GND',
      svg: '<rect x="18" y="42" width="64" height="22" rx="4" fill="#059669"/><path d="M26 42 A24 24 0 0 1 74 42 Z" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.8"/><path d="M36 42 A14 14 0 0 1 64 42" fill="none" stroke="#CBD5E1" stroke-width="1.2"/>'
    },
    {
      id: 'mq2', cat: 'sensors', name: 'MQ-2 Smoke & Flammable Gas', tag: 'Safety · Analog A3',
      specs: '5V Heater · LPG, Methane, Smoke (ppm)', simProj: 'iotSafety', color: '#F97316',
      desc: 'SnO₂ semiconductor gas sensor whose conductivity rises rapidly when smoke or combustible gas is detected—ideal for smart lab fire safety!',
      wiring: 'VCC→5V · GND→GND · AO→A3 (Analog PPM) · DO→Digital Alert',
      svg: '<rect x="18" y="20" width="64" height="44" rx="6" fill="#1E293B"/><circle cx="50" cy="40" r="18" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/><circle cx="50" cy="40" r="12" fill="#475569" stroke="#94A3B8" stroke-dasharray="2 2"/>'
    },
    {
      id: 'ldr', cat: 'sensors', name: 'LDR Photoresistor (Light Cell)', tag: 'Optical · Voltage Divider',
      specs: '5V Divider · 1 kΩ (Sun) to 1 MΩ (Dark)', simProj: 'nightLamp', color: '#D97706',
      desc: 'Cadmium-sulfide resistor whose resistance drops in bright sunlight; paired with a 10 kΩ fixed resistor into A1 to automate street lamps.',
      wiring: '5V→LDR→Node(A1)→10kΩ→GND',
      svg: '<circle cx="50" cy="36" r="20" fill="#B45309" stroke="#F59E0B" stroke-width="2"/><path d="M38 28 L62 28 L38 36 L62 36 L38 44 L62 44" fill="none" stroke="#FDE68A" stroke-width="2.2"/>'
    },
    {
      id: 'tmp36', cat: 'sensors', name: 'TMP36 Temp & 10kΩ Potentiometer', tag: 'Precision Analog · A0/A2',
      specs: '5V · 10 mV/°C Linear · 0–5V Knob', simProj: 'tempFan', color: '#E11D48',
      desc: 'Linear solid-state thermometer (T = (V − 0.5) × 100 °C) and rotary 10 kΩ dial—the fastest way to learn 10-bit ADC calibration.',
      wiring: 'Pin1→5V · Pin2(Out)→A2/A0 · Pin3→GND',
      svg: '<path d="M32 42 A18 18 0 0 1 68 42 L68 54 L32 54 Z" fill="#1E293B" stroke="#94A3B8" stroke-width="1.8"/><text x="50" y="48" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="700">TMP36</text><line x1="40" y1="54" x2="40" y2="68" stroke="#CBD5E1" stroke-width="2.5"/><line x1="50" y1="54" x2="50" y2="68" stroke="#CBD5E1" stroke-width="2.5"/><line x1="60" y1="54" x2="60" y2="68" stroke="#CBD5E1" stroke-width="2.5"/>'
    },

    // --- ACTUATORS & DISPLAYS (5) ---
    {
      id: 'sg90', cat: 'actuators', name: 'SG90 Micro Servo Motor', tag: 'Closed-Loop · 0°–180°',
      specs: '5V · 50 Hz Pulse (1–2 ms) · 1.8 kg·cm', simProj: 'servo', color: '#2563EB',
      desc: 'Built-in gearmotor + feedback potentiometer holds any commanded angle accurately—used for RC aircraft ailerons, pan-tilt cameras, and grippers.',
      wiring: 'Orange(Sig)→~D9 · Red→5V · Brown→GND',
      svg: '<rect x="18" y="28" width="56" height="36" rx="5" fill="#2563EB"/><circle cx="56" cy="46" r="7" fill="#F8FAFC"/><rect x="52" y="14" width="8" height="32" rx="4" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5"/>'
    },
    {
      id: 'stepper', cat: 'actuators', name: 'NEMA-17 & 28BYJ-48 Steppers', tag: 'Precision · 1.8°/Step',
      specs: '200 Steps/Rev · Needs A4988 / ULN2003', simProj: 'a4988', color: '#64748B',
      desc: 'Moves in exact discrete angular steps without encoders! Pair NEMA-17 with an A4988 driver or 28BYJ-48 with a ULN2003 driver.',
      wiring: 'Never direct to UNO! Always route via A4988 or ULN2003 driver.',
      svg: '<rect x="22" y="14" width="56" height="52" rx="8" fill="#334155" stroke="#94A3B8" stroke-width="2"/><circle cx="50" cy="40" r="16" fill="#64748B"/><circle cx="50" cy="40" r="6" fill="#E2E8F0"/>'
    },
    {
      id: 'dcmotor', cat: 'actuators', name: '12V DC Motor & BLDC Drone Prop', tag: 'Rotary Drive · High Current',
      specs: '6–14.8V · Needs L298N / ESC Driver', simProj: 'bldcEsc', color: '#0D9488',
      desc: 'Brushed DC motors reverse polarity via L298N H-Bridge for wheeled rovers; 3-phase BLDC motors spin propellers at 10,000+ RPM via a 30A ESC!',
      wiring: 'DC → L298N OUT1/OUT2 | BLDC → 30A ESC 3-Phase Leads',
      svg: '<circle cx="50" cy="40" r="24" fill="#0F172A" stroke="#38BDF8" stroke-width="2"/><ellipse cx="50" cy="24" rx="5" ry="14" fill="#38BDF8"/><ellipse cx="50" cy="56" rx="5" ry="14" fill="#38BDF8"/><ellipse cx="34" cy="40" rx="14" ry="5" fill="#2DD4BF"/><ellipse cx="66" cy="40" rx="14" ry="5" fill="#2DD4BF"/><circle cx="50" cy="40" r="5" fill="#F8FAFC"/>'
    },
    {
      id: 'oled', cat: 'actuators', name: '0.96" SSD1306 I2C OLED (128×64)', tag: 'Graphic Display · I2C',
      specs: '3.3–5V · Self-Emissive · Only 4 Wires!', simProj: 'mpuOled', color: '#38BDF8',
      desc: 'Ultra-sharp self-lit pixel screen capable of rendering live artificial horizons, telemetry charts, and sensor dashboards over just SDA/SCL!',
      wiring: 'VCC→5V · GND→GND · SDA→A4 · SCL→A5',
      svg: '<rect x="12" y="14" width="76" height="52" rx="5" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/><rect x="18" y="22" width="64" height="36" rx="2" fill="#020617"/><line x1="24" y1="40" x2="76" y2="34" stroke="#38BDF8" stroke-width="2"/><text x="50" y="32" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono,monospace" font-size="8">OLED 128x64</text>'
    },
    {
      id: 'lcd1602', cat: 'actuators', name: '16×2 LCD & Piezo / RGB Indicators', tag: 'Text Display & Audio',
      specs: '5V · 2 Rows × 16 Chars · Tone Alerts', simProj: 'tempFan', color: '#65A30D',
      desc: 'Classic green backlit 16×2 alphanumeric display for standalone instrument readouts paired with Piezo buzzers & RGB status LEDs.',
      wiring: 'RS→D12 · E→D11 · D4–D7→D5–D2 (or 2-wire I2C backpack!)',
      svg: '<rect x="10" y="16" width="80" height="48" rx="5" fill="#1E293B"/><rect x="16" y="23" width="68" height="34" rx="2" fill="#84CC16"/><text x="22" y="38" fill="#0F172A" font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="800">Temp: 42.0 C</text><text x="22" y="51" fill="#0F172A" font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="800">FAN: ON 61%</text>'
    }
  ];

  function renderLessonsUI() {
    const nav = document.getElementById('ardLessonNav');
    const stage = document.getElementById('ardLessonStage');
    if (!nav || !stage) return;

    nav.innerHTML = LESSONS.map(l => `
      <button class="lesson-nav-btn ${l.id === wState.lesson ? 'active' : ''}" data-lesson="${l.id}" onclick="ArduinoCourse.selectLesson('${l.id}')">
        <span class="ln-num">${l.num}</span>
        <span><strong>${l.title}</strong><small>${l.level}</small></span>
      </button>`).join('');

    const cur = LESSONS.find(l => l.id === wState.lesson) || LESSONS[0];
    stage.innerHTML = `
      <div class="lesson-stage-head">
        <div>
          <div class="eyebrow" style="margin-bottom:3px;">Module ${cur.num} &middot; ${cur.level}</div>
          <h3>${cur.title}</h3>
          <p>${cur.sub}</p>
        </div>
        <button class="btn primary" onclick="ArduinoCourse.launchSim('${cur.simProj}')">&#9889; ${cur.simLabel} &rarr;</button>
      </div>
      <div class="lesson-stage-content">${renderLessonBody(cur.id)}</div>`;
  }

  function renderEncyclopedia() {
    const grid = document.getElementById('ardHwGrid');
    if (!grid) return;
    document.querySelectorAll('.hw-cat-pill').forEach(b => b.classList.toggle('active', b.dataset.hwcat === wState.hwCat));
    const list = HARDWARE.filter(h => wState.hwCat === 'all' || h.cat === wState.hwCat);
    grid.innerHTML = list.map(h => `
      <article class="hw-card" style="--hw-accent:${h.color};">
        <div class="hw-top">
          <div class="hw-svg-wrap"><svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg">${h.svg}</svg></div>
          <div>
            <span class="hw-badge">${h.tag}</span>
            <h4>${h.name}</h4>
            <div class="hw-specs">${h.specs}</div>
          </div>
        </div>
        <p class="hw-desc">${h.desc}</p>
        <div class="hw-wiring"><strong>Pinout:</strong> <code>${h.wiring}</code></div>
        <div class="hw-foot">
          <button class="btn primary" style="width:100%;justify-content:center;font-size:0.78rem;" onclick="ArduinoCourse.launchSim('${h.simProj}')">&#9889; Simulate Live in Part 2 &rarr;</button>
        </div>
      </article>`).join('');
  }

  function init() {
    renderLessonsUI();
    renderEncyclopedia();
  }

  return {
    init,
    selectLesson(id) { wState.lesson = id; renderLessonsUI(); },
    setHwCat(cat) { wState.hwCat = cat; renderEncyclopedia(); },
    setLedVs(v) { wState.ledVs = v; renderLessonsUI(); },
    setLedCol(c) { wState.ledColor = c; renderLessonsUI(); },
    setAdcVolts(v) { wState.adcVolts = parseFloat(v); renderLessonsUI(); },
    setPwmVal(v) { wState.pwmVal = parseInt(v, 10); renderLessonsUI(); },
    setHBridge(m) { wState.hbridgeMode = m; renderLessonsUI(); },
    launchSim(projKey) {
      if (typeof window.switchArdPart === 'function') window.switchArdPart('sim', projKey);
    },
    hwCount: HARDWARE.length,
    lessonCount: LESSONS.length
  };
})();
