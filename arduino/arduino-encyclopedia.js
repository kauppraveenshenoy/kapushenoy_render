/* ============================================================================
 * kapushenoy.com/arduino — Visual Interactive Arduino Course (6 Modules) +
 * 18-Module Sensors, Actuators & Drivers Hardware Encyclopedia
 * Exports window.ArduinoCourse:
 *  - LESSONS (6), HARDWARE (18), hwCount, lessonCount
 *  - init(), selectLesson(id), setHwCat(cat), launchSim(projId)
 *  - calcLed(vs, color), updateAdc(mv), updatePwm(val), setHb(mode)
 *  - Legacy aliases: setLedVs, setLedCol, setAdcVolts, setPwmVal, setHBridge
 * ============================================================================ */

window.ArduinoCourse = (function () {
  'use strict';

  const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  const VALID_HW_CATS = ['all', 'drivers', 'sensors', 'actuators'];
  const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, sans-serif";
  const FONT_MONO = "'Geist Mono', ui-monospace, monospace";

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
    red:   { name: 'Red LED',    vf: 2.0, col: '#EF4444' },
    amber: { name: 'Yellow LED', vf: 2.1, col: '#F59E0B' },
    green: { name: 'Green LED',  vf: 2.2, col: '#10B981' },
    blue:  { name: 'Blue LED',   vf: 3.1, col: '#3B82F6' },
    white: { name: 'White LED',  vf: 3.2, col: '#F5F5F5' }
  };

  const HB_MODES = {
    fwd: {
      mode: 'fwd',
      q: [1, 0, 0, 1],
      in1: 'HIGH',
      in2: 'LOW',
      txt: 'Q1 and Q4 CLOSED: Current flows LEFT to RIGHT, spinning motor CLOCKWISE (Forward)',
      col: '#34D399'
    },
    rev: {
      mode: 'rev',
      q: [0, 1, 1, 0],
      in1: 'LOW',
      in2: 'HIGH',
      txt: 'Q2 and Q3 CLOSED: Current reverses RIGHT to LEFT, spinning motor COUNTERCLOCKWISE',
      col: '#38BDF8'
    },
    brake: {
      mode: 'brake',
      q: [0, 0, 1, 1],
      in1: 'HIGH',
      in2: 'HIGH',
      txt: 'Both bottom switches shorted: Dynamic magnetic braking stops the shaft rapidly',
      col: '#FBBF24'
    },
    coast: {
      mode: 'coast',
      q: [0, 0, 0, 0],
      in1: 'LOW',
      in2: 'LOW',
      txt: 'All 4 transistors OPEN: Motor disconnects and coasts freely to a stop',
      col: '#A1A1AA'
    }
  };

  function svgIcon(name) {
    const base = 'width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"';
    if (name === 'bolt') {
      return `<svg ${base}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`;
    }
    if (name === 'arrowRight') {
      return `<svg ${base}><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>`;
    }
    if (name === 'check') {
      return `<svg ${base}><path d="M5 12l5 5L20 7"/></svg>`;
    }
    if (name === 'refresh') {
      return `<svg ${base}><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>`;
    }
    return '';
  }

  /* ---------- Idempotent B4 & Obsidian Style Layer ---------- */
  function injectCourseStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ardCourseB4Styles')) return;
    const style = document.createElement('style');
    style.id = 'ardCourseB4Styles';
    style.textContent = `
      /* B1 Typography, B4 Flat Surfaces & Full-Perimeter Borders */
      #ardLessonNav, #ardLessonStage, #ardHwGrid {
        font-family: var(--font-sans, ${FONT_SANS});
      }
      #ardLessonNav em, #ardLessonNav i,
      #ardLessonStage em, #ardLessonStage i,
      #ardHwGrid em, #ardHwGrid i {
        font-style: normal;
      }
      #ardLessonStage .eyebrow,
      #ardLessonStage code,
      #ardLessonStage .ilb-head code,
      #ardLessonStage .ls-box span,
      #ardLessonStage .adc-bit span,
      #ardLessonStage .adc-bit small,
      #ardLessonNav .ln-num,
      #ardLessonNav small,
      #ardHwGrid .hw-badge,
      #ardHwGrid .hw-level-badge,
      #ardHwGrid .hw-specs,
      #ardHwGrid .hw-wiring code {
        font-family: var(--font-mono, ${FONT_MONO});
      }

      /* Lesson Navigation */
      #ardLessonNav .lesson-nav-btn {
        background: var(--surface, #FFFFFF);
        background-image: none;
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        border-radius: 12px;
        box-shadow: none;
        padding: 12px;
        transition: transform 300ms cubic-bezier(0.22,1,0.36,1), border-color 300ms cubic-bezier(0.22,1,0.36,1), background-color 300ms cubic-bezier(0.22,1,0.36,1);
      }
      #ardLessonNav .lesson-nav-btn:hover {
        border-color: var(--border-strong, rgba(0,0,0,0.16));
        transform: translateX(2px);
      }
      #ardLessonNav .lesson-nav-btn:active {
        transform: scale(0.98);
      }
      #ardLessonNav .lesson-nav-btn:focus-visible,
      #ardLessonStage button:focus-visible,
      #ardHwGrid button:focus-visible {
        outline: 2px solid var(--teal, #0D9488);
        outline-offset: 2px;
      }
      #ardLessonNav .lesson-nav-btn.active {
        background: var(--surface-elevated, #F4F4F5);
        background-image: none;
        border: 1px solid var(--teal, #0D9488);
        box-shadow: none;
      }
      #ardLessonNav .lesson-nav-btn strong {
        font-family: var(--font-sans, ${FONT_SANS});
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-wrap: balance;
      }
      #ardLessonNav .lesson-nav-btn small {
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }

      /* Lesson Stage */
      #ardLessonStage.lesson-stage {
        background: var(--surface, #FFFFFF);
        background-image: none;
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        border-radius: 16px;
        box-shadow: none;
        padding: 24px;
      }
      #ardLessonStage .lesson-stage-head h3 {
        font-family: var(--font-sans, ${FONT_SANS});
        font-size: 20px;
        line-height: 28px;
        font-weight: 600;
        letter-spacing: -0.01em;
        text-wrap: balance;
        color: var(--ink, #0A0A0A);
      }
      #ardLessonStage .lesson-stage-head p,
      #ardLessonStage .analogy-box,
      #ardLessonStage .rule-box {
        font-family: var(--font-sans, ${FONT_SANS});
        font-size: 14px;
        line-height: 20px;
        font-weight: 400;
        text-wrap: pretty;
      }
      #ardLessonStage .lesson-figure {
        background: #181818;
        border: 1px solid #272727;
        border-radius: 12px;
        padding: 12px;
      }
      #ardLessonStage .interactive-lab-box,
      #ardLessonStage .ls-box {
        background: var(--surface-elevated, #F4F4F5);
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        border-radius: 12px;
      }
      #ardLessonStage .analogy-box,
      #ardLessonStage .rule-box {
        background: var(--surface-elevated, #F4F4F5);
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        border-left-width: 1px;
        border-radius: 12px;
        color: var(--ink, #0A0A0A);
        padding: 12px 16px;
      }
      #ardLessonStage .mini-pill {
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        padding: 6px 12px;
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        background: var(--surface, #FFFFFF);
        color: var(--muted, #52525B);
        transition: transform 300ms cubic-bezier(0.22,1,0.36,1), border-color 300ms cubic-bezier(0.22,1,0.36,1), background-color 300ms cubic-bezier(0.22,1,0.36,1);
      }
      #ardLessonStage .mini-pill:active {
        transform: scale(0.98);
      }
      #ardLessonStage .adc-bit.on {
        background: #181818;
        border-color: #34D399;
        box-shadow: none;
      }
      #ardLessonStage .lesson-stage-head .btn.primary,
      #ardHwGrid .hw-foot .btn.primary {
        font-family: var(--font-sans, ${FONT_SANS});
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        padding: 8px 12px;
        border-radius: 10px;
        gap: 6px;
        transition: transform 300ms cubic-bezier(0.22,1,0.36,1), border-color 300ms cubic-bezier(0.22,1,0.36,1), background-color 300ms cubic-bezier(0.22,1,0.36,1);
      }
      #ardLessonStage .lesson-stage-head .btn.primary:active,
      #ardHwGrid .hw-foot .btn.primary:active {
        transform: scale(0.98);
      }

      /* Hardware Encyclopedia Grid Cards */
      #ardHwGrid .hw-card {
        background: var(--surface, #FFFFFF);
        background-image: none;
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        border-top: 1px solid var(--border, rgba(0,0,0,0.085));
        border-radius: 16px;
        padding: 16px;
        box-shadow: none;
        gap: 12px;
        transition: transform 300ms cubic-bezier(0.22,1,0.36,1), border-color 300ms cubic-bezier(0.22,1,0.36,1), background-color 300ms cubic-bezier(0.22,1,0.36,1);
      }
      #ardHwGrid .hw-card:hover {
        border-color: var(--border-strong, rgba(0,0,0,0.16));
        transform: translateY(-2px);
        box-shadow: none;
      }
      #ardHwGrid .hw-svg-wrap {
        background: #181818;
        border: 1px solid #272727;
        border-radius: 8px;
      }
      #ardHwGrid .hw-badge-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 4px;
      }
      #ardHwGrid .hw-badge {
        margin-bottom: 0;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
      }
      #ardHwGrid .hw-level-badge {
        display: inline-block;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 6px;
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        background: var(--surface-elevated, #F4F4F5);
        color: var(--ink, #0A0A0A);
      }
      #ardHwGrid .hw-card h4 {
        font-family: var(--font-sans, ${FONT_SANS});
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        text-wrap: balance;
      }
      #ardHwGrid .hw-specs {
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      #ardHwGrid .hw-desc {
        font-family: var(--font-sans, ${FONT_SANS});
        font-size: 14px;
        line-height: 20px;
        font-weight: 400;
        text-wrap: pretty;
      }
      #ardHwGrid .hw-wiring {
        background: var(--surface-elevated, #F4F4F5);
        border: 1px solid var(--border, rgba(0,0,0,0.085));
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 12px;
        line-height: 16px;
      }
      #ardHwGrid .hw-wiring code {
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }

      /* Obsidian Night Mode Overrides (#000000 / #181818 / #1F1F1F / #272727 / #313131) */
      html[data-theme="dark"] #ardLessonNav .lesson-nav-btn {
        background: #181818;
        border-color: #272727;
      }
      html[data-theme="dark"] #ardLessonNav .lesson-nav-btn:hover {
        background: #1F1F1F;
        border-color: #313131;
      }
      html[data-theme="dark"] #ardLessonNav .lesson-nav-btn.active {
        background: #1F1F1F;
        border-color: var(--teal, #2DD4BF);
      }
      html[data-theme="dark"] #ardLessonStage.lesson-stage {
        background: #181818;
        border-color: #272727;
      }
      html[data-theme="dark"] #ardLessonStage .lesson-stage-head h3 {
        color: #F5F5F5;
      }
      html[data-theme="dark"] #ardLessonStage .interactive-lab-box,
      html[data-theme="dark"] #ardLessonStage .ls-box,
      html[data-theme="dark"] #ardLessonStage .analogy-box,
      html[data-theme="dark"] #ardLessonStage .rule-box {
        background: #1F1F1F !important;
        border-color: #272727 !important;
        color: #F5F5F5 !important;
      }
      html[data-theme="dark"] #ardLessonStage .mini-pill {
        background: #272727;
        border-color: #313131;
        color: #D4D4D8;
      }
      html[data-theme="dark"] #ardLessonStage .mini-pill.active {
        background: #F5F5F5;
        border-color: #F5F5F5;
        color: #000000;
      }
      html[data-theme="dark"] #ardLessonStage .adc-bit {
        background: #181818;
        border-color: #272727;
      }
      html[data-theme="dark"] #ardLessonStage .adc-bit.on {
        background: #272727;
        border-color: #34D399;
      }
      html[data-theme="dark"] #ardHwGrid .hw-card {
        background: #181818;
        border-color: #272727;
        border-top-color: #272727;
      }
      html[data-theme="dark"] #ardHwGrid .hw-card:hover {
        border-color: #313131;
        border-top-color: #313131;
      }
      html[data-theme="dark"] #ardHwGrid .hw-level-badge,
      html[data-theme="dark"] #ardHwGrid .hw-wiring {
        background: #1F1F1F;
        border-color: #272727;
        color: #E4E4E7;
      }
      html[data-theme="dark"] #ardHwGrid .hw-wiring code {
        color: #F5F5F5;
      }

      @media (prefers-reduced-motion: reduce) {
        #ardLessonNav .lesson-nav-btn,
        #ardLessonStage .mini-pill,
        #ardHwGrid .hw-card {
          transition: opacity 200ms linear;
        }
        #ardLessonNav .lesson-nav-btn:hover,
        #ardHwGrid .hw-card:hover,
        #ardLessonNav .lesson-nav-btn:active,
        #ardLessonStage .mini-pill:active {
          transform: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---------- 6 Structured Interactive Course Lessons ---------- */
  const LESSONS = [
    {
      id: 'arch',
      num: '01',
      level: 'Beginner',
      simProj: 'blink',
      simLabel: 'Simulate Blink',
      title: 'How Arduino Thinks: Sense, Decide, Act',
      sub: 'Microcontroller architecture, Flash versus SRAM memory, and the void setup() and void loop() execution cycle.'
    },
    {
      id: 'digital',
      num: '02',
      level: 'Beginner',
      simProj: 'button',
      simLabel: 'Simulate Pushbutton and LED',
      title: 'Digital I/O, Polarity & Live LED Resistor Calculator',
      sub: 'Why 5V directly burns out an LED, Ohm’s Law sizing, and internal INPUT_PULLUP buttons.'
    },
    {
      id: 'adc',
      num: '03',
      level: 'Beginner',
      simProj: 'potDimmer',
      simLabel: 'Simulate Potentiometer ADC',
      title: 'Analog Sensors & Live 10 Bit ADC Binary Quantizer',
      sub: 'How Arduino slices continuous 0 to 5V voltage into 1,024 discrete digital levels (4.88 mV per step).'
    },
    {
      id: 'pwm',
      num: '04',
      level: 'Intermediate',
      simProj: 'servo',
      simLabel: 'Simulate Servo and PWM',
      title: 'PWM (~ Pins), Duty Cycle & Servo Pulse Control',
      sub: 'Modulating 5V digital pulses at 490 Hz to smoothly dim LEDs, ramp fan RPM, and steer servos.'
    },
    {
      id: 'drivers',
      num: '05',
      level: 'Advanced',
      simProj: 'l298n',
      simLabel: 'Simulate L298N H Bridge',
      title: 'Why Motors Need Drivers: H Bridge, Stepper, Relay & ESC',
      sub: 'Never connect a motor directly to an Arduino pin (40 mA limit). Interactive 4 switch H Bridge demonstration.'
    },
    {
      id: 'buses',
      num: '06',
      level: 'Advanced',
      simProj: 'mpuOled',
      simLabel: 'Simulate I2C MPU6050 and OLED',
      title: 'I2C, SPI, UART Buses & Breadboard Signal Routing Guide',
      sub: 'Communicate with IMUs and OLED screens over 2 shared I2C wires (A4 and A5) with clean breadboard rules.'
    }
  ];

  function computeLedCalc(vsInput, colorInput) {
    const rawVs = vsInput !== undefined ? Number(vsInput) : wState.ledVs;
    const vs = Math.max(1.5, Math.min(24.0, isNaN(rawVs) ? 5.0 : rawVs));
    const color = (colorInput && LED_SPECS[colorInput]) ? colorInput : wState.ledColor;
    wState.ledVs = vs;
    wState.ledColor = color;

    const led = LED_SPECS[color] || LED_SPECS.red;
    const targetIf = 0.015; // 15 mA safe LED current
    const rCalc = Math.max(47, Math.round((vs - led.vf) / targetIf));
    const stdVals = [47, 100, 150, 220, 330, 470, 560, 680, 1000, 1500, 2200];
    const rStd = stdVals.find(v => v >= rCalc) || 2200;
    const iActualMa = Math.max(0, ((vs - led.vf) / rStd) * 1000);
    const safe = iActualMa <= 20.0;
    return { vs, color, vf: led.vf, rCalc, rStd, iActualMa, safe };
  }

  function computeAdcState(mvInput) {
    const rawMv = mvInput !== undefined ? Number(mvInput) : (wState.adcVolts * 1000);
    const clampedMv = Math.max(0, Math.min(5000, isNaN(rawMv) ? 2500 : rawMv));
    const volts = clampedMv / 1000;
    wState.adcVolts = volts;
    const adc = Math.max(0, Math.min(1023, Math.round((volts / 5.0) * 1023)));
    const bin = adc.toString(2).padStart(10, '0');
    const pct = Math.round((adc / 1023) * 100);
    return { volts, mv: Math.round(clampedMv), adc, bin, pct };
  }

  function computePwmState(valInput) {
    const raw = valInput !== undefined ? parseInt(valInput, 10) : wState.pwmVal;
    const val = Math.max(0, Math.min(255, isNaN(raw) ? 128 : raw));
    wState.pwmVal = val;
    const dutyPct = Math.round((val / 255) * 100);
    const vAvg = (val / 255) * 5.0;
    return { val, dutyPct, vAvg };
  }

  function renderLessonBody(id) {
    if (id === 'arch') {
      return `
        <div class="lesson-figure">
          <svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg">
            <rect x="16" y="42" width="164" height="126" rx="12" fill="#1F1F1F" stroke="#34D399" stroke-width="2"/>
            <text x="98" y="68" text-anchor="middle" fill="#34D399" font-family="${FONT_MONO}" font-size="11" font-weight="700">1. SENSORS (INPUT)</text>
            <text x="98" y="92" text-anchor="middle" fill="#F5F5F5" font-family="${FONT_SANS}" font-size="11.5">Buttons, Potentiometers</text>
            <text x="98" y="112" text-anchor="middle" fill="#F5F5F5" font-family="${FONT_SANS}" font-size="11.5">HC-SR04, MPU6050, DHT22</text>
            <rect x="34" y="130" width="128" height="24" rx="6" fill="#181818" stroke="#272727" stroke-width="1"/>
            <text x="98" y="146" text-anchor="middle" fill="#6EE7B7" font-family="${FONT_MONO}" font-size="10">digitalRead / analogRead</text>

            <path d="M184 105 L228 105" stroke="#38BDF8" stroke-width="3"/>
            <polygon points="232,105 220,99 220,111" fill="#38BDF8"/>

            <rect x="236" y="22" width="168" height="166" rx="14" fill="#1F1F1F" stroke="#14B8A6" stroke-width="2.2"/>
            <text x="320" y="48" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="12" font-weight="700">2. ATMEGA328P MCU</text>
            <rect x="254" y="62" width="132" height="44" rx="8" fill="#181818" stroke="#272727" stroke-width="1"/>
            <text x="320" y="81" text-anchor="middle" fill="#FBBF24" font-family="${FONT_MONO}" font-size="11" font-weight="700">void setup()</text>
            <text x="320" y="96" text-anchor="middle" fill="#A1A1AA" font-family="${FONT_SANS}" font-size="9.5">Configures pins ONCE</text>
            <rect x="254" y="116" width="132" height="54" rx="8" fill="#181818" stroke="#272727" stroke-width="1"/>
            <text x="320" y="138" text-anchor="middle" fill="#34D399" font-family="${FONT_MONO}" font-size="11" font-weight="700">void loop() [CYCLE]</text>
            <text x="320" y="155" text-anchor="middle" fill="#A1A1AA" font-family="${FONT_SANS}" font-size="9.5">16 MHz endless cycle</text>

            <path d="M408 105 L452 105" stroke="#FBBF24" stroke-width="3"/>
            <polygon points="456,105 444,99 444,111" fill="#FBBF24"/>

            <rect x="460" y="42" width="164" height="126" rx="12" fill="#1F1F1F" stroke="#FB7185" stroke-width="2"/>
            <text x="542" y="68" text-anchor="middle" fill="#FB7185" font-family="${FONT_MONO}" font-size="11" font-weight="700">3. DRIVERS &amp; ACTUATORS</text>
            <text x="542" y="92" text-anchor="middle" fill="#F5F5F5" font-family="${FONT_SANS}" font-size="11.5">L298N, A4988, Relay, ESC</text>
            <text x="542" y="112" text-anchor="middle" fill="#F5F5F5" font-family="${FONT_SANS}" font-size="11.5">Motors, Servos, OLED, LCD</text>
            <rect x="478" y="130" width="128" height="24" rx="6" fill="#181818" stroke="#272727" stroke-width="1"/>
            <text x="542" y="146" text-anchor="middle" fill="#FDA4AF" font-family="${FONT_MONO}" font-size="10">digitalWrite / analogWrite</text>
          </svg>
        </div>
        <div class="analogy-box"><strong>Intuitive Mental Model:</strong> Think of Arduino as a dedicated reflex brain. Unlike a Windows or Mac computer running 100 background apps, an Arduino runs <strong>only your single control loop</strong> deterministically, making it ideal for drones, robotic arms, and vibration dampers.</div>
        <div class="lesson-spec-grid">
          <div class="ls-box"><span>Flash Memory (Code)</span><strong>32 KB</strong><small>Stores your C++ sketch even when power is off</small></div>
          <div class="ls-box"><span>SRAM (Variables)</span><strong>2 KB</strong><small>Fast working memory while loop() runs</small></div>
          <div class="ls-box"><span>Pin Current Limit</span><strong>20 mA safe</strong><small>40 mA max. Always use Drivers for motors and lamps.</small></div>
        </div>`;
    }

    if (id === 'digital') {
      const calc = computeLedCalc(wState.ledVs, wState.ledColor);
      const led = LED_SPECS[calc.color] || LED_SPECS.red;
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive Ohm’s Law LED Resistor Calculator</span>
            <code>R = (${calc.vs.toFixed(1)}V &minus; ${calc.vf.toFixed(1)}V) / 15mA = ${calc.rCalc} &Omega; &rarr; Use ${calc.rStd} &Omega;</code>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            ${[3.3, 5.0, 9.0, 12.0].map(v => `<button class="mini-pill ${calc.vs === v ? 'active' : ''}" onclick="ArduinoCourse.setLedVs(${v})">Supply ${v}V</button>`).join('')}
            <span style="width:1px;background:var(--border);margin:0 4px;"></span>
            ${Object.keys(LED_SPECS).map(c => `<button class="mini-pill ${calc.color === c ? 'active' : ''}" onclick="ArduinoCourse.setLedCol('${c}')">${LED_SPECS[c].name}</button>`).join('')}
          </div>
          <svg viewBox="0 0 600 150" style="width:100%;background:#181818;border:1px solid #272727;border-radius:10px;display:block;">
            <rect x="20" y="36" width="98" height="72" rx="8" fill="#1F1F1F" stroke="#14B8A6" stroke-width="2"/>
            <text x="69" y="66" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="11" font-weight="700">SUPPLY</text>
            <text x="69" y="88" text-anchor="middle" fill="#FBBF24" font-family="${FONT_MONO}" font-size="13" font-weight="700">${calc.vs.toFixed(1)} V</text>
            <line x1="118" y1="68" x2="188" y2="68" stroke="#EF4444" stroke-width="3"/>
            <rect x="188" y="54" width="96" height="28" rx="6" fill="#D6B88C" stroke="#F5F5F5" stroke-width="1.5"/>
            <rect x="204" y="54" width="8" height="28" fill="#EF4444"/><rect x="222" y="54" width="8" height="28" fill="#EF4444"/><rect x="240" y="54" width="8" height="28" fill="#92400E"/>
            <text x="236" y="42" text-anchor="middle" fill="#FDE68A" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">R = ${calc.rStd} &Omega;</text>
            <line x1="284" y1="68" x2="365" y2="68" stroke="#EF4444" stroke-width="3"/>
            <circle cx="395" cy="68" r="24" fill="${led.col}44" stroke="${led.col}" stroke-width="2.6"/>
            <circle cx="395" cy="68" r="12" fill="${led.col}"/>
            <text x="395" y="34" text-anchor="middle" fill="#F5F5F5" font-family="${FONT_MONO}" font-size="11">${led.name} (Vf=${led.vf}V)</text>
            <path d="M419 68 L515 68 L515 128 L69 128 L69 108" fill="none" stroke="#A1A1AA" stroke-width="2.6"/>
            <text x="300" y="142" text-anchor="middle" fill="${calc.safe ? '#34D399' : '#F87171'}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">Actual LED Current I = ${calc.iActualMa.toFixed(1)} mA (${calc.safe ? 'Safe under 20 mA' : 'Over 20 mA limit'})</text>
          </svg>
        </div>
        <div class="rule-box"><strong>Pin Polarity &amp; Pullup Tip:</strong> Connect the <strong>Long LED Leg (Anode +)</strong> toward the resistor and Arduino pin, and the <strong>Short Leg (Cathode &minus;)</strong> to <code>GND</code>. For pushbuttons, always use <code>pinMode(2, INPUT_PULLUP)</code> so idle reads <code>HIGH</code> and pressed reads <code>LOW</code> with zero floating noise.</div>`;
    }

    if (id === 'adc') {
      const adcRes = computeAdcState(wState.adcVolts * 1000);
      const bitsHtml = adcRes.bin.split('').map((b, i) =>
        `<div class="adc-bit ${b === '1' ? 'on' : ''}"><span>${b}</span><small>2<sup>${9 - i}</sup></small></div>`
      ).join('');
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive 10 Bit ADC Quantizer (A0 to A5)</span>
            <code>${adcRes.volts.toFixed(2)} V &rarr; analogRead(A0) = ${adcRes.adc}</code>
          </div>
          <div class="control-group">
            <div class="control-top"><span>Slide Sensor Input Voltage on Pin A0</span><code>${adcRes.volts.toFixed(2)} V (Step = 4.88 mV)</code></div>
            <input type="range" min="0" max="5" step="0.05" value="${adcRes.volts}" oninput="ArduinoCourse.setAdcVolts(this.value)">
          </div>
          <div class="adc-bits-row">${bitsHtml}</div>
          <div style="display:flex;justify-content:space-between;font-family:${FONT_MONO};font-size:12px;line-height:16px;color:var(--muted);margin-top:8px;">
            <span>Binary: <strong>0b${adcRes.bin}</strong></span>
            <span>Decimal: <strong>${adcRes.adc} / 1023</strong></span>
            <span>Mapped 0 to 100%: <strong>${adcRes.pct}%</strong></span>
          </div>
        </div>
        <div class="analogy-box"><strong>Why 10 Bits Matters:</strong> Arduino UNO divides 0 to 5V into <strong>2<sup>10</sup> = 1,024 steps</strong> (4.88 mV per step). That turns raw voltages from potentiometers, LDR light dividers, TMP36 thermometers, and MQ-2 gas sensors into clean integers your code can compare with <code>if()</code> or rescale with <code>map()</code>.</div>`;
    }

    if (id === 'pwm') {
      const pwmRes = computePwmState(wState.pwmVal);
      const period = 120;
      const onW = Math.max(2, (pwmRes.val / 255) * period);
      let dPath = 'M20 96 ';
      for (let k = 0; k < 4; k++) {
        const x0 = 20 + k * period;
        if (pwmRes.val === 0) dPath += `L${x0 + period} 96 `;
        else if (pwmRes.val === 255) dPath += `L${x0} 26 L${x0 + period} 26 `;
        else dPath += `L${x0} 26 L${x0 + onW} 26 L${x0 + onW} 96 L${x0 + period} 96 `;
      }
      const avgY = 96 - (pwmRes.val / 255) * 70;
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive Hardware PWM (~) Waveform Lab</span>
            <code>analogWrite(9, ${pwmRes.val}) &rarr; ${pwmRes.dutyPct}% Duty &rarr; ${pwmRes.vAvg.toFixed(2)}V Avg</code>
          </div>
          <div class="control-group">
            <div class="control-top"><span>PWM 8 Bit Value (0..255)</span><code>${pwmRes.val} (${pwmRes.dutyPct}%)</code></div>
            <input type="range" min="0" max="255" step="5" value="${pwmRes.val}" oninput="ArduinoCourse.setPwmVal(this.value)">
          </div>
          <svg viewBox="0 0 540 120" style="width:100%;background:#181818;border:1px solid #272727;border-radius:10px;display:block;">
            <line x1="20" y1="26" x2="520" y2="26" stroke="#313131" stroke-dasharray="4 4"/>
            <line x1="20" y1="96" x2="520" y2="96" stroke="#313131"/>
            <line x1="20" y1="${avgY.toFixed(1)}" x2="520" y2="${avgY.toFixed(1)}" stroke="#FBBF24" stroke-width="1.6" stroke-dasharray="6 4"/>
            <path d="${dPath}" fill="none" stroke="#38BDF8" stroke-width="3"/>
            <text x="524" y="30" fill="#A1A1AA" font-family="${FONT_MONO}" font-size="9">5V</text>
            <text x="524" y="99" fill="#A1A1AA" font-family="${FONT_MONO}" font-size="9">0V</text>
            <text x="30" y="113" fill="#FBBF24" font-family="${FONT_MONO}" font-size="10">Dashed Gold = Effective Average Voltage (${pwmRes.vAvg.toFixed(2)}V)</text>
          </svg>
        </div>
        <div class="rule-box"><strong>Hardware PWM Pins on UNO:</strong> Only pins marked with a tilde <strong>(~3, ~5, ~6, ~9, ~10, ~11)</strong> generate true hardware PWM. Use them to dim LEDs, drive L298N motor speed (<code>ENA/ENB</code>), or generate 50 Hz Servo and BLDC ESC pulses.</div>`;
    }

    if (id === 'drivers') {
      const m = HB_MODES[wState.hbridgeMode] ? wState.hbridgeMode : 'fwd';
      const cfg = HB_MODES[m];
      const sw = (x, y, lbl, on) => `
        <rect x="${x}" y="${y}" width="58" height="32" rx="6" fill="${on ? '#1F1F1F' : '#181818'}" stroke="${on ? '#34D399' : '#313131'}" stroke-width="2"/>
        <text x="${x + 29}" y="${y + 20}" text-anchor="middle" fill="${on ? '#6EE7B7' : '#A1A1AA'}" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${lbl} ${on ? 'ON' : 'OFF'}</text>`;
      return `
        <div class="interactive-lab-box">
          <div class="ilb-head">
            <span>Interactive L298N H Bridge Driver Truth Table</span>
            <code>IN1=${cfg.in1} &middot; IN2=${cfg.in2}</code>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">
            <button class="mini-pill ${m === 'fwd' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('fwd')">Forward (CW)</button>
            <button class="mini-pill ${m === 'rev' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('rev')">Reverse (CCW)</button>
            <button class="mini-pill ${m === 'brake' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('brake')">Active Brake</button>
            <button class="mini-pill ${m === 'coast' ? 'active' : ''}" onclick="ArduinoCourse.setHBridge('coast')">Free Coast</button>
          </div>
          <svg viewBox="0 0 580 185" style="width:100%;background:#181818;border:1px solid #272727;border-radius:10px;display:block;">
            <text x="290" y="20" text-anchor="middle" fill="#EF4444" font-family="${FONT_MONO}" font-size="11" font-weight="700">+12V EXTERNAL MOTOR BATTERY RAIL (SEPARATE FROM ARDUINO 5V)</text>
            <line x1="150" y1="28" x2="430" y2="28" stroke="#EF4444" stroke-width="2.5"/>
            <line x1="179" y1="28" x2="179" y2="156" stroke="#313131" stroke-width="2.2"/>
            <line x1="401" y1="28" x2="401" y2="156" stroke="#313131" stroke-width="2.2"/>
            <line x1="179" y1="92" x2="401" y2="92" stroke="${cfg.col}" stroke-width="3.2"/>
            ${sw(150, 42, 'Q1', cfg.q[0])}
            ${sw(372, 42, 'Q2', cfg.q[1])}
            ${sw(150, 114, 'Q3', cfg.q[2])}
            ${sw(372, 114, 'Q4', cfg.q[3])}
            <circle cx="290" cy="92" r="24" fill="#1F1F1F" stroke="${cfg.col}" stroke-width="2.6"/>
            <text x="290" y="96" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">MOTOR</text>
            <line x1="150" y1="158" x2="430" y2="158" stroke="#A1A1AA" stroke-width="2.5"/>
            <text x="290" y="176" text-anchor="middle" fill="${cfg.col}" font-family="${FONT_MONO}" font-size="10" font-weight="700">${cfg.txt}</text>
          </svg>
        </div>
        <div class="rule-box"><strong>Why Direct Motor Connection Destroys Arduinos:</strong> (1) A small DC motor draws <strong>500 to 2000 mA</strong> while an Arduino pin maxes out at <strong>40 mA</strong>. (2) Switching an inductive coil OFF fires a massive <strong>back EMF voltage spike</strong> that damages the ATmega328P. Drivers (<code>L298N</code>, <code>A4988</code>, <code>ULN2003</code>, <code>Relay</code>, <code>ESC</code>, <code>MOSFET + Flyback Diode</code>) safely isolate logic from high power loads.</div>`;
    }

    // Lesson 06: Buses & Breadboard Signal Routing
    return `
      <div class="lesson-figure">
        <svg viewBox="0 0 620 190" xmlns="http://www.w3.org/2000/svg">
          <rect x="18" y="42" width="136" height="106" rx="10" fill="#1F1F1F" stroke="#14B8A6" stroke-width="2"/>
          <text x="86" y="74" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="12" font-weight="700">ARDUINO UNO</text>
          <text x="86" y="98" text-anchor="middle" fill="#34D399" font-family="${FONT_MONO}" font-size="10.5">A4 = SDA (Data)</text>
          <text x="86" y="118" text-anchor="middle" fill="#FBBF24" font-family="${FONT_MONO}" font-size="10.5">A5 = SCL (Clock)</text>
          <line x1="154" y1="78" x2="575" y2="78" stroke="#34D399" stroke-width="2.8"/>
          <line x1="154" y1="104" x2="575" y2="104" stroke="#FBBF24" stroke-width="2.8"/>
          <line x1="255" y1="78" x2="255" y2="128" stroke="#34D399" stroke-width="2"/><line x1="275" y1="104" x2="275" y2="128" stroke="#FBBF24" stroke-width="2"/>
          <rect x="206" y="128" width="122" height="46" rx="8" fill="#1F1F1F" stroke="#38BDF8" stroke-width="1.8"/>
          <text x="267" y="148" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">MPU6050 IMU</text>
          <text x="267" y="164" text-anchor="middle" fill="#7DD3FC" font-family="${FONT_MONO}" font-size="9.5">Addr: 0x68</text>
          <line x1="405" y1="78" x2="405" y2="128" stroke="#34D399" stroke-width="2"/><line x1="425" y1="104" x2="425" y2="128" stroke="#FBBF24" stroke-width="2"/>
          <rect x="356" y="128" width="122" height="46" rx="8" fill="#1F1F1F" stroke="#2DD4BF" stroke-width="1.8"/>
          <text x="417" y="148" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">0.96" OLED</text>
          <text x="417" y="164" text-anchor="middle" fill="#5EEAD4" font-family="${FONT_MONO}" font-size="9.5">Addr: 0x3C</text>
          <line x1="535" y1="78" x2="535" y2="128" stroke="#34D399" stroke-width="2"/><line x1="555" y1="104" x2="555" y2="128" stroke="#FBBF24" stroke-width="2"/>
          <rect x="494" y="128" width="108" height="46" rx="8" fill="#1F1F1F" stroke="#A78BFA" stroke-width="1.8"/>
          <text x="548" y="148" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">BMP280</text>
          <text x="548" y="164" text-anchor="middle" fill="#C4B5FD" font-family="${FONT_MONO}" font-size="9.5">Addr: 0x76</text>
          <text x="365" y="40" text-anchor="middle" fill="#F5F5F5" font-family="${FONT_MONO}" font-size="11" font-weight="700">I2C BUS: UP TO 127 SENSORS &amp; DISPLAYS ON JUST 2 WIRES (A4 + A5)</text>
        </svg>
      </div>
      <div class="lesson-spec-grid">
        <div class="ls-box"><span>UART Serial (D0/D1)</span><strong>2 Wires &middot; 1 to 1</strong><small>USB Serial Monitor, GPS, Bluetooth HC05</small></div>
        <div class="ls-box"><span>I2C Bus (A4/A5)</span><strong>2 Wires &middot; 127 Devs</strong><small>MPU6050 IMU, OLED, Barometer, RTC Clock</small></div>
        <div class="ls-box"><span>SPI Bus (D10 to D13)</span><strong>4 Wires &middot; Ultra Fast</strong><small>SD Cards, TFT Displays, LoRa and nRF24 Radio</small></div>
      </div>`;
  }

  /* ---------- 18-Module Visual Hardware Encyclopedia (Drivers, Sensors, Actuators) ---------- */
  const HARDWARE = [
    // --- MOTOR & POWER DRIVERS (6) ---
    {
      id: 'l298n',
      cat: 'drivers',
      level: 'Advanced',
      name: 'L298N Dual H Bridge Driver',
      tag: 'Motor Driver · PWM + Dir',
      specs: '5 to 35 V · 2 A / Ch · 2 DC or 1 Stepper',
      simProj: 'l298n',
      color: '#DC2626',
      desc: 'Classic red heatsink dual H bridge module controlling speed (ENA/ENB PWM) and CW/CCW direction (IN1 to IN4) of two brushed DC motors.',
      wiring: 'ENA→~D9 · IN1→D8 · IN2→D7 · +12V→Batt · GND→Common GND',
      svg: '<rect x="14" y="14" width="72" height="52" rx="6" fill="#DC2626"/><rect x="30" y="20" width="40" height="22" rx="2" fill="#272727"/><rect x="36" y="22" width="6" height="18" fill="#71717A"/><rect x="47" y="22" width="6" height="18" fill="#71717A"/><rect x="58" y="22" width="6" height="18" fill="#71717A"/><rect x="20" y="48" width="60" height="12" rx="2" fill="#2563EB"/>'
    },
    {
      id: 'a4988',
      cat: 'drivers',
      level: 'Advanced',
      name: 'A4988 Microstepping Driver',
      tag: 'Stepper Driver · STEP/DIR',
      specs: '8 to 35 V · 2 A · Up to 1/16 Microstep',
      simProj: 'a4988',
      color: '#7C3AED',
      desc: 'Compact Pololu carrier driving NEMA-17 bipolar stepper motors in 3D printers and CNC axes using two Arduino pins: STEP pulses and DIR.',
      wiring: 'STEP→D3 · DIR→D2 · VMOT→12V · VDD→5V · 1A/1B/2A/2B→Coils',
      svg: '<rect x="20" y="12" width="60" height="56" rx="5" fill="#7C3AED"/><rect x="35" y="22" width="30" height="24" rx="2" fill="#1F1F1F"/><circle cx="50" cy="56" r="6" fill="#D4D4D8" stroke="#52525B" stroke-width="1.5"/><line x1="24" y1="16" x2="24" y2="64" stroke="#FBBF24" stroke-width="3" stroke-dasharray="3 3"/><line x1="76" y1="16" x2="76" y2="64" stroke="#FBBF24" stroke-width="3" stroke-dasharray="3 3"/>'
    },
    {
      id: 'uln2003',
      cat: 'drivers',
      level: 'Intermediate',
      name: 'ULN2003 Darlington Array',
      tag: 'Unipolar Driver · 4 Phase',
      specs: '5 to 12 V · 500 mA / Ch · 4 Phase LEDs',
      simProj: 'uln2003',
      color: '#2563EB',
      desc: '7 channel Darlington transistor driver board paired with the popular 28BYJ-48 geared stepper motor with 4 red coil phase indicator LEDs.',
      wiring: 'IN1→D8 · IN2→D9 · IN3→D10 · IN4→D11 · +5V/GND→Ext 5V',
      svg: '<rect x="14" y="14" width="72" height="52" rx="6" fill="#1D4ED8"/><rect x="26" y="26" width="32" height="22" rx="2" fill="#1F1F1F"/><circle cx="68" cy="24" r="3.5" fill="#EF4444"/><circle cx="68" cy="34" r="3.5" fill="#EF4444"/><circle cx="68" cy="44" r="3.5" fill="#EF4444"/><circle cx="68" cy="54" r="3.5" fill="#EF4444"/>'
    },
    {
      id: 'relay5v',
      cat: 'drivers',
      level: 'Intermediate',
      name: '5V Optically Isolated Relay Module',
      tag: 'Power Switch · AC/DC Load',
      specs: '5 V Coil · Switches 250 V AC / 10 A',
      simProj: 'pirRelay',
      color: '#0284C7',
      desc: 'Electromagnetic switch and optical isolator letting a 5V Arduino pin safely switch high voltage room lamps, pumps, or industrial fans ON or OFF.',
      wiring: 'IN→D7 · VCC→5V · GND→GND · COM/NO→High Power Load Loop',
      svg: '<rect x="14" y="14" width="72" height="52" rx="6" fill="#1F1F1F" stroke="#38BDF8" stroke-width="1.5"/><rect x="22" y="20" width="38" height="40" rx="3" fill="#0284C7"/><rect x="65" y="22" width="14" height="36" rx="2" fill="#22C55E"/>'
    },
    {
      id: 'esc30a',
      cat: 'drivers',
      level: 'Advanced',
      name: '30A BLDC Brushless ESC',
      tag: 'Drone Driver · 3 Phase',
      specs: '7.4 to 14.8 V (2S to 4S LiPo) · 1000 to 2000 µs',
      simProj: 'bldcEsc',
      color: '#D97706',
      desc: 'Electronic Speed Controller converting 50 Hz Arduino Servo pulses (1000 to 2000 µs) into 3 phase high current commutation for brushless quadcopter motors.',
      wiring: 'Signal→~D9 · GND→GND · Red/Blk→LiPo · 3 Out→BLDC Phases',
      svg: '<rect x="16" y="18" width="68" height="44" rx="6" fill="#EAB308" stroke="#713F12" stroke-width="1.8"/><text x="50" y="44" text-anchor="middle" fill="#181818" font-family="' + FONT_MONO + '" font-size="11.5" font-weight="700">30A ESC</text><line x1="6" y1="30" x2="16" y2="30" stroke="#EF4444" stroke-width="3"/><line x1="6" y1="50" x2="16" y2="50" stroke="#272727" stroke-width="3"/><line x1="84" y1="26" x2="94" y2="26" stroke="#38BDF8" stroke-width="2.5"/><line x1="84" y1="40" x2="94" y2="40" stroke="#38BDF8" stroke-width="2.5"/><line x1="84" y1="54" x2="94" y2="54" stroke="#38BDF8" stroke-width="2.5"/>'
    },
    {
      id: 'mosfet',
      cat: 'drivers',
      level: 'Advanced',
      name: 'IRFZ44N MOSFET + Flyback Diode',
      tag: 'Solid State PWM Driver',
      specs: 'Up to 55 V · 49 A · Silent High Frequency PWM',
      simProj: 'mosfetBench',
      color: '#059669',
      desc: 'Silent solid state power transistor driving high current PWM cooling fans, LED strips, solenoids, and electromagnetic coils with a 1N4007 flyback diode.',
      wiring: 'Gate→220Ω→~D9 · Drain→Load(−) · Source→GND · Diode across Load',
      svg: '<rect x="34" y="10" width="32" height="14" rx="2" fill="#A1A1AA"/><circle cx="50" cy="17" r="4" fill="#181818"/><rect x="30" y="24" width="40" height="30" rx="2" fill="#272727"/><line x1="38" y1="54" x2="38" y2="70" stroke="#D4D4D8" stroke-width="3"/><line x1="50" y1="54" x2="50" y2="70" stroke="#D4D4D8" stroke-width="3"/><line x1="62" y1="54" x2="62" y2="70" stroke="#D4D4D8" stroke-width="3"/>'
    },

    // --- SENSORS (7) ---
    {
      id: 'hcsr04',
      cat: 'sensors',
      level: 'Intermediate',
      name: 'HC-SR04 Ultrasonic Sonar',
      tag: 'Distance · 40 kHz Echo',
      specs: '5 V · Range 2 to 400 cm · ±3 mm Accuracy',
      simProj: 'ultrasonic',
      color: '#0284C7',
      desc: 'Emits an ultrasonic burst from TRIG and measures ECHO return time (d = t·0.0343/2) for obstacle avoiding robots and indoor drones.',
      wiring: 'VCC→5V · TRIG→D7 · ECHO→D6 · GND→GND',
      svg: '<rect x="10" y="18" width="80" height="44" rx="5" fill="#1D4ED8"/><circle cx="30" cy="40" r="14" fill="#D4D4D8" stroke="#313131" stroke-width="2"/><circle cx="70" cy="40" r="14" fill="#D4D4D8" stroke="#313131" stroke-width="2"/><circle cx="30" cy="40" r="7" fill="#52525B"/><circle cx="70" cy="40" r="7" fill="#52525B"/>'
    },
    {
      id: 'mpu6050',
      cat: 'sensors',
      level: 'Advanced',
      name: 'MPU6050 6 Axis IMU (Accel+Gyro)',
      tag: 'Motion · I2C (0x68)',
      specs: '3.3 to 5 V · 3 Axis Accel + 3 Axis Gyro',
      simProj: 'mpuOled',
      color: '#0D9488',
      desc: 'MEMS Inertial Measurement Unit measuring real time Pitch, Roll, and vibration G forces for quadcopters, gimbals, and modal vibration rigs.',
      wiring: 'VCC→5V · GND→GND · SDA→A4 · SCL→A5',
      svg: '<rect x="18" y="14" width="64" height="52" rx="5" fill="#0284C7"/><rect x="40" y="30" width="20" height="20" rx="2" fill="#1F1F1F"/><path d="M50 20 L50 27 M58 40 L68 40" stroke="#FBBF24" stroke-width="2"/>'
    },
    {
      id: 'dht22',
      cat: 'sensors',
      level: 'Advanced',
      name: 'DHT22 Temp & Humidity Sensor',
      tag: 'Climate · Single Wire Digital',
      specs: '3.3 to 5 V · minus 40 to 80 °C · 0 to 100% RH',
      simProj: 'iotSafety',
      color: '#38BDF8',
      desc: 'Calibrated digital capacitive humidity and thermistor sensor outputting accurate environmental telemetry over a single data pin.',
      wiring: 'VCC→5V · DATA→D4 (with 10kΩ pullup) · GND→GND',
      svg: '<rect x="24" y="10" width="52" height="52" rx="5" fill="#F4F4F5" stroke="#71717A" stroke-width="2"/><g fill="#A1A1AA"><rect x="32" y="18" width="8" height="8"/><rect x="46" y="18" width="8" height="8"/><rect x="60" y="18" width="8" height="8"/><rect x="32" y="32" width="8" height="8"/><rect x="46" y="32" width="8" height="8"/><rect x="60" y="32" width="8" height="8"/></g>'
    },
    {
      id: 'pir',
      cat: 'sensors',
      level: 'Intermediate',
      name: 'HC-SR501 PIR Motion Sensor',
      tag: 'Infrared · Digital HIGH',
      specs: '5 V · 120° Fresnel Lens · 7 m Range',
      simProj: 'pirRelay',
      color: '#10B981',
      desc: 'Detects warm human or animal body infrared radiation changes, outputting clean HIGH (3.3V/5V) to trigger automated lights and security alarms.',
      wiring: 'VCC→5V · OUT→D4 · GND→GND',
      svg: '<rect x="18" y="42" width="64" height="22" rx="4" fill="#059669"/><path d="M26 42 A24 24 0 0 1 74 42 Z" fill="#F5F5F5" stroke="#A1A1AA" stroke-width="1.8"/><path d="M36 42 A14 14 0 0 1 64 42" fill="none" stroke="#D4D4D8" stroke-width="1.2"/>'
    },
    {
      id: 'mq2',
      cat: 'sensors',
      level: 'Advanced',
      name: 'MQ-2 Smoke & Flammable Gas',
      tag: 'Safety · Analog A3',
      specs: '5 V Heater · LPG, Methane, Smoke (ppm)',
      simProj: 'iotSafety',
      color: '#F97316',
      desc: 'SnO2 semiconductor gas sensor whose conductivity rises rapidly when smoke or combustible gas is detected, ideal for smart lab fire safety.',
      wiring: 'VCC→5V · GND→GND · AO→A3 (Analog PPM) · DO→Digital Alert',
      svg: '<rect x="18" y="20" width="64" height="44" rx="6" fill="#272727"/><circle cx="50" cy="40" r="18" fill="#D4D4D8" stroke="#71717A" stroke-width="2"/><circle cx="50" cy="40" r="12" fill="#52525B" stroke="#A1A1AA" stroke-dasharray="2 2"/>'
    },
    {
      id: 'ldr',
      cat: 'sensors',
      level: 'Beginner',
      name: 'LDR Photoresistor (Light Cell)',
      tag: 'Optical · Voltage Divider',
      specs: '5 V Divider · 1 kΩ (Sun) to 1 MΩ (Dark)',
      simProj: 'nightLamp',
      color: '#D97706',
      desc: 'Cadmium sulfide resistor whose resistance drops in bright sunlight; paired with a 10 kΩ fixed resistor into A1 to automate street lamps.',
      wiring: '5V→LDR→Node(A1)→10kΩ→GND',
      svg: '<circle cx="50" cy="36" r="20" fill="#B45309" stroke="#F59E0B" stroke-width="2"/><path d="M38 28 L62 28 L38 36 L62 36 L38 44 L62 44" fill="none" stroke="#FDE68A" stroke-width="2.2"/>'
    },
    {
      id: 'tmp36',
      cat: 'sensors',
      level: 'Intermediate',
      name: 'TMP36 Temp & 10kΩ Potentiometer',
      tag: 'Precision Analog · A0/A2',
      specs: '5 V · 10 mV/°C Linear · 0 to 5 V Knob',
      simProj: 'tempFan',
      color: '#E11D48',
      desc: 'Linear solid state thermometer (T = (V − 0.5) × 100 °C) and rotary 10 kΩ dial, the fastest way to learn 10 bit ADC calibration.',
      wiring: 'Pin1→5V · Pin2(Out)→A2/A0 · Pin3→GND',
      svg: '<path d="M32 42 A18 18 0 0 1 68 42 L68 54 L32 54 Z" fill="#272727" stroke="#A1A1AA" stroke-width="1.8"/><text x="50" y="48" text-anchor="middle" fill="#F5F5F5" font-family="' + FONT_MONO + '" font-size="8.5" font-weight="700">TMP36</text><line x1="40" y1="54" x2="40" y2="68" stroke="#D4D4D8" stroke-width="2.5"/><line x1="50" y1="54" x2="50" y2="68" stroke="#D4D4D8" stroke-width="2.5"/><line x1="60" y1="54" x2="60" y2="68" stroke="#D4D4D8" stroke-width="2.5"/>'
    },

    // --- ACTUATORS & DISPLAYS (5) ---
    {
      id: 'sg90',
      cat: 'actuators',
      level: 'Intermediate',
      name: 'SG90 Micro Servo Motor',
      tag: 'Closed Loop · 0° to 180°',
      specs: '5 V · 50 Hz Pulse (1 to 2 ms) · 1.8 kg·cm',
      simProj: 'servo',
      color: '#2563EB',
      desc: 'Built in gearmotor and feedback potentiometer hold any commanded angle accurately for RC aircraft ailerons, pan and tilt cameras, and grippers.',
      wiring: 'Orange(Sig)→~D9 · Red→5V · Brown→GND',
      svg: '<rect x="18" y="28" width="56" height="36" rx="5" fill="#2563EB"/><circle cx="56" cy="46" r="7" fill="#F5F5F5"/><rect x="52" y="14" width="8" height="32" rx="4" fill="#FFFFFF" stroke="#181818" stroke-width="1.5"/>'
    },
    {
      id: 'stepper',
      cat: 'actuators',
      level: 'Advanced',
      name: 'NEMA-17 & 28BYJ-48 Steppers',
      tag: 'Precision · 1.8°/Step',
      specs: '200 Steps/Rev · Needs A4988 / ULN2003',
      simProj: 'a4988',
      color: '#71717A',
      desc: 'Moves in exact discrete angular steps without encoders. Pair NEMA-17 with an A4988 driver or 28BYJ-48 with a ULN2003 driver.',
      wiring: 'Route through A4988 or ULN2003 driver instead of direct UNO pins.',
      svg: '<rect x="22" y="14" width="56" height="52" rx="8" fill="#272727" stroke="#A1A1AA" stroke-width="2"/><circle cx="50" cy="40" r="16" fill="#52525B"/><circle cx="50" cy="40" r="6" fill="#E4E4E7"/>'
    },
    {
      id: 'dcmotor',
      cat: 'actuators',
      level: 'Advanced',
      name: '12V DC Motor & BLDC Drone Prop',
      tag: 'Rotary Drive · High Current',
      specs: '6 to 14.8 V · Needs L298N / ESC Driver',
      simProj: 'bldcEsc',
      color: '#0D9488',
      desc: 'Brushed DC motors reverse polarity via L298N H Bridge for wheeled rovers; 3 phase BLDC motors spin propellers above 10,000 RPM via a 30A ESC.',
      wiring: 'DC → L298N OUT1/OUT2 | BLDC → 30A ESC 3 Phase Leads',
      svg: '<circle cx="50" cy="40" r="24" fill="#1F1F1F" stroke="#38BDF8" stroke-width="2"/><ellipse cx="50" cy="24" rx="5" ry="14" fill="#38BDF8"/><ellipse cx="50" cy="56" rx="5" ry="14" fill="#38BDF8"/><ellipse cx="34" cy="40" rx="14" ry="5" fill="#2DD4BF"/><ellipse cx="66" cy="40" rx="14" ry="5" fill="#2DD4BF"/><circle cx="50" cy="40" r="5" fill="#F5F5F5"/>'
    },
    {
      id: 'oled',
      cat: 'actuators',
      level: 'Advanced',
      name: '0.96" SSD1306 I2C OLED (128×64)',
      tag: 'Graphic Display · I2C',
      specs: '3.3 to 5 V · Self Emissive · Only 4 Wires',
      simProj: 'mpuOled',
      color: '#38BDF8',
      desc: 'Ultra sharp self lit pixel screen capable of rendering live artificial horizons, telemetry charts, and sensor dashboards over SDA and SCL.',
      wiring: 'VCC→5V · GND→GND · SDA→A4 · SCL→A5',
      svg: '<rect x="12" y="14" width="76" height="52" rx="5" fill="#272727" stroke="#38BDF8" stroke-width="1.8"/><rect x="18" y="22" width="64" height="36" rx="2" fill="#000000"/><line x1="24" y1="40" x2="76" y2="34" stroke="#38BDF8" stroke-width="2"/><text x="50" y="32" text-anchor="middle" fill="#38BDF8" font-family="' + FONT_MONO + '" font-size="8">OLED 128x64</text>'
    },
    {
      id: 'lcd1602',
      cat: 'actuators',
      level: 'Intermediate',
      name: '16×2 LCD & Piezo / RGB Indicators',
      tag: 'Text Display & Audio',
      specs: '5 V · 2 Rows × 16 Chars · Tone Alerts',
      simProj: 'tempFan',
      color: '#65A30D',
      desc: 'Classic green backlit 16×2 alphanumeric display for standalone instrument readouts paired with Piezo buzzers and RGB status LEDs.',
      wiring: 'RS→D12 · E→D11 · D4..D7→D5..D2 (or 2 wire I2C backpack)',
      svg: '<rect x="10" y="16" width="80" height="48" rx="5" fill="#272727"/><rect x="16" y="23" width="68" height="34" rx="2" fill="#84CC16"/><text x="22" y="38" fill="#181818" font-family="' + FONT_MONO + '" font-size="8" font-weight="700">Temp: 42.0 C</text><text x="22" y="51" fill="#181818" font-family="' + FONT_MONO + '" font-size="8" font-weight="700">FAN: ON 61%</text>'
    }
  ];

  function renderLessonsUI() {
    if (typeof document === 'undefined') return;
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
        <button class="btn primary" onclick="ArduinoCourse.launchSim('${cur.simProj}')">${svgIcon('bolt')}<span>${cur.simLabel}</span>${svgIcon('arrowRight')}</button>
      </div>
      <div class="lesson-stage-content">${renderLessonBody(cur.id)}</div>`;
  }

  function renderEncyclopedia() {
    if (typeof document === 'undefined') return;
    const grid = document.getElementById('ardHwGrid');
    if (!grid) return;
    document.querySelectorAll('.hw-cat-pill').forEach(b => b.classList.toggle('active', b.dataset.hwcat === wState.hwCat));
    const list = HARDWARE.filter(h => wState.hwCat === 'all' || h.cat === wState.hwCat);
    grid.innerHTML = list.map(h => `
      <article class="hw-card" style="--hw-accent:${h.color};">
        <div class="hw-top">
          <div class="hw-svg-wrap"><svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg">${h.svg}</svg></div>
          <div>
            <div class="hw-badge-row">
              <span class="hw-badge">${h.tag}</span>
              <span class="hw-level-badge">${h.level}</span>
            </div>
            <h4>${h.name}</h4>
            <div class="hw-specs">${h.specs}</div>
          </div>
        </div>
        <p class="hw-desc">${h.desc}</p>
        <div class="hw-wiring"><strong>Pinout:</strong> <code>${h.wiring}</code></div>
        <div class="hw-foot">
          <button class="btn primary" style="width:100%;justify-content:center;" onclick="ArduinoCourse.launchSim('${h.simProj}')">${svgIcon('bolt')}<span>Simulate Live in Part 2</span>${svgIcon('arrowRight')}</button>
        </div>
      </article>`).join('');
  }

  function init() {
    if (typeof document === 'undefined') return;
    injectCourseStyles();
    renderLessonsUI();
    renderEncyclopedia();
  }

  function selectLesson(id) {
    if (LESSONS.some(l => l.id === id)) {
      wState.lesson = id;
    }
    renderLessonsUI();
  }

  function setHwCat(cat) {
    if (VALID_HW_CATS.indexOf(cat) >= 0) {
      wState.hwCat = cat;
    }
    renderEncyclopedia();
  }

  function calcLed(vs, color) {
    const res = computeLedCalc(vs, color);
    if (wState.lesson === 'digital') renderLessonsUI();
    return res;
  }

  function updateAdc(mv) {
    const res = computeAdcState(mv);
    if (wState.lesson === 'adc') renderLessonsUI();
    return res;
  }

  function updatePwm(val) {
    const res = computePwmState(val);
    if (wState.lesson === 'pwm') renderLessonsUI();
    return res;
  }

  function setHb(mode) {
    const next = HB_MODES[mode] ? mode : 'fwd';
    wState.hbridgeMode = next;
    if (wState.lesson === 'drivers') renderLessonsUI();
    return Object.assign({}, HB_MODES[next]);
  }

  function launchSim(projId) {
    const LEGACY_FALLBACK = {
      rcTiming: 'potDimmer',
      mosfetBench: 'tempFan',
      rcFilterScope: 'potDimmer'
    };
    let target = projId;
    if (typeof window !== 'undefined' && window.ArduinoStudio && window.ArduinoStudio.projectCount === 16 && LEGACY_FALLBACK[projId]) {
      target = LEGACY_FALLBACK[projId];
    }
    if (typeof window !== 'undefined' && typeof window.switchArdPart === 'function') {
      window.switchArdPart('sim', target);
    } else if (typeof window !== 'undefined' && window.ArduinoStudio && typeof window.ArduinoStudio.loadProject === 'function') {
      window.ArduinoStudio.loadProject(target);
    }
  }

  return {
    LESSONS,
    HARDWARE,
    VALID_LEVELS,
    init,
    selectLesson,
    setHwCat,
    launchSim,
    calcLed,
    updateAdc,
    updatePwm,
    setHb,
    // Legacy mutator aliases preserved for backward compatibility
    setLedVs(v) { return calcLed(Number(v), wState.ledColor); },
    setLedCol(c) { return calcLed(wState.ledVs, c); },
    setAdcVolts(v) { return updateAdc(parseFloat(v) * 1000); },
    setPwmVal(v) { return updatePwm(parseInt(v, 10)); },
    setHBridge(m) { return setHb(m); },
    hwCount: HARDWARE.length,
    lessonCount: LESSONS.length
  };
})();
