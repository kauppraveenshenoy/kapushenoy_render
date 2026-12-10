/* ============================================================================
 * CORE ENGINEERING 60-LAB INTERACTIVE STUDIO ENGINE
 * Powers 20 Aeronautical + 20 Electronics + 20 Mechanical experiments
 * Unified minimalist template, phosphor-glow canvases, hover crosshair inspect,
 * smooth curve morphing, live synchronized scopes, & industry theory dossiers.
 * ============================================================================ */

window.CORE_CATALOG = [];
window.CORE_BY_ID = {};

(function () {
  let activeLab = null;
  let coreParams = {};
  let coreViewMode = 'app';
  let coreTime = 0;
  let coreSweepOn = false;
  let coreSweepDir = 1;
  let coreSweepPos = 0;
  let coreScopeA = Array(140).fill(0);
  let coreScopeB = Array(140).fill(0);
  let coreHover = { active: false, x: 0, y: 0 };
  let corePlotMeta = { top: null, bot: null };
  let coreFilter = 'all';
  let coreSearch = '';
  let coreLoopStarted = false;

  const CAT_STYLE = {
    vib:  { label: 'Vibrations',   accent: '#F59E0B', soft: 'var(--amber-soft)', text: 'var(--amber)', dot: 'var(--amber)' },
    aero: { label: 'Aeronautical', accent: '#38BDF8', soft: 'var(--blue-soft)',  text: 'var(--blue)',  dot: 'var(--cobalt)' },
    elec: { label: 'Electronics',  accent: '#34D399', soft: 'var(--teal-soft)',  text: 'var(--teal)',  dot: 'var(--teal)' },
    mech: { label: 'Mechanical',   accent: '#FBBF24', soft: 'var(--amber-soft)', text: 'var(--amber)', dot: 'var(--amber)' }
  };

  /* Exact academic semester mapping across all 96 labs */
  const SEMESTER_MAP = {
    // Vibrations (10)
    sdof: 5, beat: 5, coulomb: 5,
    tmd: 6, baseiso: 6, torsion: 6,
    modal: 7, whirl: 7,
    mre: 8, rotor: 8,
    // Aeronautical Built-in (10) + Core (20) = 30
    ae01: 3, ae02: 3, ae03: 3, ae04: 3, aero: 3,
    ae05: 4, ae06: 4, ae07: 4, breguet: 4, ae10: 4,
    ae08: 5, ae09: 5, nozzle: 5, ae11: 5, ae12: 5,
    oblique: 6, ae13: 6, ae14: 6, ae15: 6, ae18: 6,
    longstab: 7, pid: 7, coax: 7, ae20: 7, splane: 7,
    ae19: 8, bode: 8, lqr: 8, ae16: 8, ae17: 8,
    // Electronics Basic (16) + Core (20) = 36
    be01: 1, be02: 1, be03: 1, be04: 1, be05: 1, be06: 1, be07: 1, be08: 1, be09: 1,
    be10: 2, be11: 2, be12: 2, be13: 2, be14: 2, be15: 2, be16: 2,
    el01: 3, el02: 3, el03: 3, el04: 3, el05: 3,
    el06: 4, el07: 4, el08: 4, el09: 4, el10: 4,
    el11: 5, el12: 5, el13: 5, el14: 5, el15: 5,
    el16: 6, el17: 6, el18: 6, el19: 6, el20: 6,
    // Mechanical Core (20)
    me01: 3, me02: 3, me03: 3, me04: 3,
    me05: 4, me06: 4, me07: 4, me10: 4,
    me08: 5, me09: 5, me11: 5, me12: 5,
    me13: 6, me14: 6, me15: 6, me16: 6,
    me17: 7, me18: 7, me19: 7, me20: 7
  };

  const SEMESTER_TITLES = {
    vib: {
      5: 'SDOF Free, Forced Beating & Friction Damping',
      6: 'Isolation, 2-DOF Absorbers & Torsional Shafts',
      7: 'Experimental Modal Analysis & Rotordynamics',
      8: 'Smart MRE Isolators & Fuzzy Vibration Control'
    },
    aero: {
      3: 'Flight Atmosphere & Fundamental Aerodynamics',
      4: 'Wing Theory, High-Lift Flaps & Aircraft Performance',
      5: 'Flight Envelope, Maneuvers & Compressible Flow',
      6: 'Supersonic Shocks, Jet Propulsion & Wing Structures',
      7: 'Flight Stability, Rotorcraft & Control Design',
      8: 'Aeroelastic Flutter, FBW Margins & Space Flight'
    },
    elec: {
      1: 'Basic Electronics Foundations (DC, Passives, AC & Transformers)',
      2: 'Basic Semiconductors, Op-Amps, Digital Logic & 555 Timer',
      3: 'Network Theorems, RC/RL Transients & RLC Resonance',
      4: 'Active Filters, Diode Regulators & BJT Amplifiers',
      5: 'Power MOSFETs, Instrumentation & SMPS Converters',
      6: '3-Phase Power, DSP Sampling & RF Communications'
    },
    mech: {
      3: 'Strength of Materials, Buckling & Fatigue',
      4: 'Machine Elements, Pressure Vessels & Tribology',
      5: 'Kinematics of Machines & Power Cycles',
      6: 'HVAC Refrigeration & Heat Transfer',
      7: 'Fluid Mechanics & Turbomachinery'
    },
    all: {
      1: 'Basic Electronics Foundations',
      2: 'Basic Semiconductors, Op-Amps & Digital',
      3: 'Core Mechanics, Circuits & Aerodynamics',
      4: 'Wing Theory, Analog Circuits & Machine Design',
      5: 'Vibrations, Flight Compressible Flow & Power Electronics',
      6: 'Propulsion, Heat Transfer, Isolation & RF/DSP',
      7: 'Modal Testing, Flight Control & Turbomachinery',
      8: 'Smart MREs, Aeroelasticity, FBW & Orbital Mechanics'
    }
  };

  /* Metadata for the 20 built-in dedicated HTML labs (10 Vibrations + 10 Aeronautical/Control) */
  const BUILTIN_LABS = [
    // Vibrations (10)
    { id: 'sdof', cat: 'vib', sem: 5, code: 'VB01', pill: 'SDOF Damping', tag: 'Vibrations', title: 'SDOF Free & Damped Vibration', short: 'Pluck a spring-mass-damper to compare Undamped, Underdamped, Critically Damped, and Overdamped motion with live exponential decay & log decrement.' },
    { id: 'beat', cat: 'vib', sem: 5, code: 'VB02', pill: 'Forced Beating', tag: 'Forced Response', title: 'Forced Beating & Resonance Growth', short: 'Excite a twin-engine aircraft wing or compressor near natural frequency to observe slow beating envelopes and linear resonant build-up.' },
    { id: 'coulomb', cat: 'vib', sem: 5, code: 'VB03', pill: 'Coulomb Friction', tag: 'Nonlinear Damping', title: 'Coulomb Dry Friction & Stick-Slip Lab', short: 'Release a railway bogie shoe on dry friction! Watch linear amplitude decay (unlike viscous exponential) and permanent static dead-zone locking.' },
    { id: 'tmd', cat: 'vib', sem: 6, code: 'VB04', pill: '2-DOF TMD', tag: 'Absorbers', title: '2-DOF Tuned Mass Damper (TMD)', short: 'Attach a Taipei-101 tuned secondary absorber to a resonating machine! Watch the single resonance peak split in two and freeze primary motion at anti-resonance.' },
    { id: 'baseiso', cat: 'vib', sem: 6, code: 'VB05', pill: 'Seismic Isolation', tag: 'Base Excitation', title: 'Base Excitation & Seismic Isolation', short: 'Shake a hospital or cleanroom floor on elastomeric bearings! Compare fixed-base resonance against seismic isolation (r > √2) with live ground-vs-building scope.' },
    { id: 'torsion', cat: 'vib', sem: 6, code: 'VB06', pill: 'Torsional Shaft', tag: 'Drivetrains', title: '2-Rotor Torsional Shaft Vibration', short: 'Twist a twin-flywheel marine/engine shaft into counter-phase torsional resonance! Locate the stationary zero-twist Node and watch dynamic shear stress.' },
    { id: 'modal', cat: 'vib', sem: 7, code: 'VB07', pill: 'Impact Modal', tag: 'Modal Analysis', title: 'Impact Hammer & Beam Modal Lab', short: 'Inspired by Dr. Praveen Shenoy’s LabVIEW Cantilever & EMA papers! Strike a beam to inspect Modes 1–3, nodal points, ring-down, and live FRF peaks.' },
    { id: 'whirl', cat: 'vib', sem: 7, code: 'VB08', pill: 'Jeffcott Whirl', tag: 'Rotordynamics', title: 'Jeffcott Rotor Whirling & Bode Phase Flip', short: 'Watch a flexible turbine shaft whirl in a live 2D orbit past critical speed! Observe the 0° → 90° → 180° Bode phase flip and super-critical self-centering.' },
    { id: 'mre', cat: 'vib', sem: 8, code: 'VB09', pill: 'MRE Torsional', tag: 'Granted Patent', title: 'MRE Torsional Vibration Isolator', short: 'Inspired by Dr. Praveen Shenoy’s Granted Patent (563104) & Ph.D. at NITK! Apply a magnetic field to stiffen a shear-mode MRE coupling and detune resonance.' },
    { id: 'rotor', cat: 'vib', sem: 8, code: 'VB10', pill: 'Fuzzy MRE Rotor', tag: 'Machinery & HAVS', title: 'Rotating Unbalance & Fuzzy MRE', short: 'Sweep an unbalanced rotor past critical speed (1500 RPM) and compare Passive Rubber against Smart Fuzzy-Controlled MRE mounts for motor & tool isolation.' },
    // Aeronautical & Flight Control (10)
    { id: 'aero', cat: 'aero', sem: 3, code: 'AF01', pill: 'Airfoil Stall', tag: 'Aerodynamics', title: 'Airfoil Wind Tunnel & Stall Lab', short: 'Tilt an airplane wing in a live wind tunnel! Watch lift rise linearly with Angle of Attack, streamlines detach into stall, and pressure distribution shift.' },
    { id: 'breguet', cat: 'aero', sem: 4, code: 'AF02', pill: 'Drag Polar', tag: 'Performance', title: 'Aircraft Drag Polar, Thrust & Glide Range', short: 'Balance Parasitic vs. Induced Drag! Find minimum-drag cruise speed (Max L/D), best climb thrust margin, and absolute service ceiling.' },
    { id: 'nozzle', cat: 'aero', sem: 5, code: 'AF03', pill: 'Mach Nozzle', tag: 'Gas Dynamics', title: 'De Laval Supersonic Rocket Nozzle', short: 'Compress gas to Mach 1 at the choked throat, expand into supersonic Mach diamonds, or trigger normal shock waves inside the diverging bell.' },
    { id: 'oblique', cat: 'aero', sem: 6, code: 'AF04', pill: 'Oblique Shock', tag: 'Supersonics', title: 'Supersonic Oblique Shock & Mach Cone', short: 'Fly a supersonic wedge! Watch the oblique shock tilt on the θ–β–M curve and detach into a glowing bow shock above θ_max.' },
    { id: 'longstab', cat: 'aero', sem: 7, code: 'AF05', pill: 'Pitch & Phugoid', tag: 'Flight Dynamics', title: 'Aircraft Pitch Stability & Phugoid Lab', short: 'Slide Center of Gravity (CG) relative to the Neutral Point! Watch Static Margin flip from damped recovery to divergent nose-up pitch instability.' },
    { id: 'pid', cat: 'aero', sem: 7, code: 'AF06', pill: 'Quadcopter PID', tag: 'Flight Control', title: 'Quadcopter & 3-DOF PID Control Lab', short: 'Tune Kp, Ki, and Kd gains to stabilize a quadcopter against wind gusts—eliminating steady-state droop without triggering violent derivative oscillation.' },
    { id: 'coax', cat: 'aero', sem: 7, code: 'AF07', pill: 'Co-Axial Rotor', tag: 'UAV Patent', title: 'Co-Axial Contra-Rotating Rotor Lab', short: 'Inspired by Dr. Praveen Shenoy’s Co-Axial UAV Patent! Cancel yaw reaction torque with dual counter-spinning rotors and inspect downwash interference.' },
    { id: 'splane', cat: 'aero', sem: 7, code: 'AF08', pill: 'S-Plane Poles', tag: 'Control Theory', title: 'S-Plane Pole Placement & Step Response', short: 'Drag complex closed-loop poles directly on the s-plane! Watch step response morph from sluggish overdamped to ringing underdamped to RHP blow-up.' },
    { id: 'bode', cat: 'aero', sem: 8, code: 'AF09', pill: 'Bode Margins', tag: 'FBW Control', title: 'Bode Stability Margins & Time-Delay PIO', short: 'Inject fly-by-wire sensor latency! Watch phase lag erode Phase Margin until Pilot-Induced Oscillation (PIO) destabilizes the closed loop.' },
    { id: 'lqr', cat: 'aero', sem: 8, code: 'AF10', pill: 'Rocket LQR', tag: 'Optimal Control', title: 'Reusable Rocket Landing LQR Lab', short: 'Balance a vertical-landing rocket booster on a gimbaled nozzle with Optimal LQR! Tune Q vs R weights and blast crosswind gusts in real time.' }
  ];

  window.SEMESTER_MAP = SEMESTER_MAP;
  window.BUILTIN_LABS = BUILTIN_LABS;

  window.registerCoreLabs = function (cat, list, prefix) {
    const pfx = prefix || (cat === 'aero' ? 'AE' : cat === 'elec' ? 'EL' : 'ME');
    list.forEach((lab, idx) => {
      lab.cat = cat;
      lab.num = idx + 1;
      lab.code = lab.code || (pfx + String(idx + 1).padStart(2, '0'));
      lab.sem = lab.sem || SEMESTER_MAP[lab.id] || 3;
      lab.isCore = true;
      window.CORE_CATALOG.push(lab);
      window.CORE_BY_ID[lab.id] = lab;
    });
  };

  /* ---------- Studio Backdrop, Glow Plotting & Hover Crosshair ---------- */
  function drawStudioBackdrop(ctx, w, h, accent) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#070E1D');
    bg.addColorStop(0.55, '#0D172B');
    bg.addColorStop(1, '#081020');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial instrument spotlight on left rig
    const spot = ctx.createRadialGradient(152, 185, 16, 152, 185, 175);
    spot.addColorStop(0, accent + '20');
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, 315, h);

    // Fine engineering grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 20; x < w; x += 20) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 20; y < h; y += 20) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    // Subtle stage divider
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.beginPath(); ctx.moveTo(298, 16); ctx.lineTo(298, h - 16); ctx.stroke();
  }

  function drawGlowCurve(ctx, pts, color, width, dashed) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2.5;
    if (dashed) ctx.setLineDash([5, 4]);
    else {
      ctx.shadowColor = color;
      ctx.shadowBlur = 7;
    }
    ctx.beginPath();
    pts.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    });
    ctx.stroke();
    ctx.restore();
  }

  function drawAxes(ctx, cfg) {
    const { x, y, w, h, xMin, xMax, yMin, yMax, xTicks, yTicks, xLabel, yLabel, title } = cfg;
    const xFmt = cfg.xFmt || (v => (Math.abs(v) >= 100 ? Math.round(v) : Number(v.toFixed(1))) + '');
    const yFmt = cfg.yFmt || (v => (Math.abs(v) >= 100 ? Math.round(v) : Number(v.toFixed(1))) + '');

    ctx.fillStyle = 'rgba(7, 13, 26, 0.78)';
    ctx.fillRect(x, y, w, h);

    const toX = v => x + ((v - xMin) / Math.max(1e-9, xMax - xMin)) * w;
    const toY = v => y + h - ((v - yMin) / Math.max(1e-9, yMax - yMin)) * h;

    ctx.font = '600 9.5px JetBrains Mono, monospace';
    xTicks.forEach(t => {
      const px = toX(t);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
      ctx.fillText(xFmt(t), px, y + h + 13);
    });
    yTicks.forEach(t => {
      const py = toY(t);
      ctx.strokeStyle = Math.abs(t) < 1e-9 ? 'rgba(148, 163, 184, 0.34)' : 'rgba(148, 163, 184, 0.13)';
      ctx.lineWidth = Math.abs(t) < 1e-9 ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right';
      ctx.fillText(yFmt(t), x - 6, py + 3.5);
    });

    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, w, h);

    if (title) {
      ctx.fillStyle = '#E2E8F0'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(title, x, y - 8);
    }
    if (xLabel) {
      ctx.fillStyle = '#CBD5E1'; ctx.font = '600 9.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(xLabel, x + w / 2, y + h + 26);
    }
    if (yLabel) {
      ctx.save();
      ctx.translate(x - 36, y + h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#CBD5E1'; ctx.font = '600 9.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(yLabel, 0, 0);
      ctx.restore();
    }
    return { toX, toY, fromX: px => xMin + ((px - x) / w) * (xMax - xMin), fromY: py => yMin + ((y + h - py) / h) * (yMax - yMin) };
  }

  function makeTicks(min, max, count) {
    const out = [];
    for (let i = 0; i <= count; i++) out.push(min + ((max - min) * i) / count);
    return out;
  }

  function drawBadge(ctx, px, py, text, color, minX, maxX, minY) {
    ctx.font = '700 9.5px JetBrains Mono, monospace';
    const tw = ctx.measureText(text).width + 12;
    let bx = px + 9, by = py - 21;
    if (bx + tw > maxX) bx = px - tw - 9;
    if (bx < minX) bx = minX + 4;
    if (by < minY + 2) by = py + 9;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = color; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(bx, by, tw, 17, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F8FAFC'; ctx.textAlign = 'left';
    ctx.fillText(text, bx + 6, by + 11.8);
  }

  /* ---------- Universal Reusable Rig Drawing Primitives (Exposed to Labs) ---------- */
  window.CORE_GFX = {
    drawSpring(ctx, x, y1, y2, coils, w, col) {
      ctx.strokeStyle = col || '#34D399'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
      ctx.beginPath();
      const pad = 8, s1 = y1 + pad, s2 = y2 - pad, span = Math.max(12, s2 - s1);
      ctx.moveTo(x, y1); ctx.lineTo(x, s1);
      for (let i = 0; i < coils; i++) {
        ctx.lineTo(x - w, s1 + ((i + 0.25) / coils) * span);
        ctx.lineTo(x + w, s1 + ((i + 0.75) / coils) * span);
      }
      ctx.lineTo(x, s2); ctx.lineTo(x, y2); ctx.stroke();
    },
    drawArrow(ctx, x0, y0, x1, y1, col, lw) {
      const ang = Math.atan2(y1 - y0, x1 - x0);
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 2.4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 8 * Math.cos(ang - 0.42), y1 - 8 * Math.sin(ang - 0.42));
      ctx.lineTo(x1 - 8 * Math.cos(ang + 0.42), y1 - 8 * Math.sin(ang + 0.42));
      ctx.closePath(); ctx.fill();
    },
    drawFlowParticles(ctx, x0, x1, yList, t, speed, col) {
      ctx.fillStyle = col || '#38BDF8';
      yList.forEach((y, row) => {
        for (let k = 0; k < 4; k++) {
          const u = ((t * speed + k * 0.25 + row * 0.09) % 1 + 1) % 1;
          const px = x0 + u * (x1 - x0);
          ctx.beginPath(); ctx.arc(px, y, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      });
    },
    drawGaugeBox(ctx, title, sub, frac, col, yTop) {
      const y = yTop || 314;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(20, y, 260, 62, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.font = '700 9px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(title, 32, y + 18);
      ctx.fillStyle = '#0F172A'; ctx.fillRect(32, y + 27, 236, 11);
      ctx.fillStyle = col || '#38BDF8';
      ctx.fillRect(32, y + 27, 236 * Math.max(0.02, Math.min(1, frac)), 11);
      ctx.fillStyle = '#E2E8F0'; ctx.font = '600 9px JetBrains Mono, monospace';
      ctx.fillText(sub, 32, y + 52);
    },
    drawGear(ctx, cx, cy, r, teeth, ang, col) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = col + '28'; ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const rr = i % 2 === 0 ? r + 5 : r - 3;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    },
    drawResistor(ctx, x1, y1, x2, y2, col) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
      ctx.strokeStyle = col || '#FBBF24'; ctx.lineWidth = 2.3; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.2, 0);
      for (let i = 0; i < 5; i++) {
        ctx.lineTo(len * (0.25 + i * 0.12), i % 2 === 0 ? -7 : 7);
      }
      ctx.lineTo(len * 0.82, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.restore();
    },
    drawInductor(ctx, x1, y1, x2, y2, col) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
      ctx.strokeStyle = col || '#38BDF8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.18, 0);
      const r = (len * 0.64) / 8;
      for (let i = 0; i < 4; i++) ctx.arc(len * 0.18 + r + i * 2 * r, 0, r, Math.PI, 0, false);
      ctx.lineTo(len, 0); ctx.stroke();
      ctx.restore();
    },
    drawCapacitor(ctx, x1, y1, x2, y2, col) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
      ctx.strokeStyle = col || '#34D399'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(len * 0.44, 0);
      ctx.moveTo(len * 0.44, -12); ctx.lineTo(len * 0.44, 12);
      ctx.moveTo(len * 0.56, -12); ctx.lineTo(len * 0.56, 12);
      ctx.moveTo(len * 0.56, 0); ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.restore();
    },
    drawAirfoil(ctx, cx, cy, chord, aoaDeg, camber, col) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((-aoaDeg * Math.PI) / 180);
      ctx.fillStyle = (col || '#38BDF8') + '30'; ctx.strokeStyle = col || '#38BDF8'; ctx.lineWidth = 2.4;
      const half = chord / 2, cam = (camber || 0.04) * chord;
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.bezierCurveTo(-half * 0.6, -chord * 0.16 - cam, half * 0.25, -chord * 0.11 - cam, half, 0);
      ctx.bezierCurveTo(half * 0.25, chord * 0.07 - cam * 0.4, -half * 0.6, chord * 0.10 - cam * 0.3, -half, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  };

  /* ---------- Unified Semester-Grouped Hub Renderer (All 96 Labs) ---------- */
  let hubActiveDom = 'all';
  let hubActiveSem = 'all';

  window.getUnifiedLabs = function (dom) {
    const all = BUILTIN_LABS.concat(window.CORE_CATALOG);
    const filtered = (!dom || dom === 'all') ? all : all.filter(l => l.cat === dom);
    return filtered.slice().sort((a, b) => (a.sem - b.sem) || a.code.localeCompare(b.code));
  };

  window.setHubSemFilter = function (sem) {
    hubActiveSem = sem;
    window.renderUnifiedHub(hubActiveDom, true);
  };

  window.setHubSearch = function (val) {
    coreSearch = (val || '').trim().toLowerCase();
    window.renderUnifiedHub(hubActiveDom, true);
  };

  window.renderDisciplineSubbar = function (dom, activeId, activeSem) {
    const bar = document.getElementById('sublabBar');
    if (!bar) return;
    if (!dom || dom === 'all' || dom === 'battle') {
      bar.classList.remove('show');
      bar.innerHTML = '';
      return;
    }
    const st = CAT_STYLE[dom];
    const allInDom = window.getUnifiedLabs(dom);
    const sems = [...new Set(allInDom.map(l => l.sem))].sort((a, b) => a - b);

    // If inside a specific lab, show Back to Discipline + that Semester's labs for crisp navigation
    if (activeId && activeId !== 'hub') {
      const targetSem = activeSem || SEMESTER_MAP[activeId] || sems[0];
      const semLabs = allInDom.filter(l => l.sem === targetSem);
      bar.innerHTML =
        `<button class="sublab-pill" onclick="selectDomain('${dom}')" style="border-color:var(--cobalt);color:var(--cobalt);">&larr; ${st.label} (${allInDom.length})</button>` +
        `<span class="sublab-label">Sem ${targetSem} (${semLabs.length}):</span>` +
        semLabs.map(s => {
          const fn = s.isCore ? `openCoreLab('${s.id}')` : `showView('${s.id}')`;
          return `<button class="sublab-pill${s.id === activeId ? ' active' : ''}" onclick="${fn}">${s.code} ${s.pill}</button>`;
        }).join('');
      bar.classList.add('show');
      return;
    }

    // On a discipline hub view, show Semester quick-jump pills right in sublabBar!
    bar.innerHTML =
      `<span class="sublab-label">${st.label} Semesters:</span>` +
      `<button class="sublab-pill${hubActiveSem === 'all' ? ' active' : ''}" onclick="setHubSemFilter('all')">All (${allInDom.length})</button>` +
      sems.map(sm => {
        const cnt = allInDom.filter(l => l.sem === sm).length;
        return `<button class="sublab-pill${String(hubActiveSem) === String(sm) ? ' active' : ''}" onclick="setHubSemFilter(${sm})">Sem ${sm} (${cnt})</button>`;
      }).join('');
    bar.classList.add('show');
  };

  window.renderUnifiedHub = function (dom, keepSem) {
    if (dom) hubActiveDom = dom;
    if (!keepSem) hubActiveSem = 'all';

    const sectionsWrap = document.getElementById('unifiedHubSections');
    const semBar = document.getElementById('hubSemPills');
    const cntEl = document.getElementById('coreCatalogCount');
    if (!sectionsWrap) return;

    const domLabs = window.getUnifiedLabs(hubActiveDom);
    const semsAvail = [...new Set(domLabs.map(l => l.sem))].sort((a, b) => a - b);

    // Build semester filter pills in the toolbar
    if (semBar) {
      semBar.innerHTML =
        `<button class="core-subtab${hubActiveSem === 'all' ? ' active' : ''}" onclick="setHubSemFilter('all')">All Semesters (${domLabs.length})</button>` +
        semsAvail.map(sm => {
          const n = domLabs.filter(l => l.sem === sm).length;
          return `<button class="core-subtab${String(hubActiveSem) === String(sm) ? ' active' : ''}" onclick="setHubSemFilter(${sm})">Sem ${sm} (${n})</button>`;
        }).join('');
    }

    // Apply semester + search filters
    const filtered = domLabs.filter(lab => {
      if (hubActiveSem !== 'all' && String(lab.sem) !== String(hubActiveSem)) return false;
      if (coreSearch) {
        const hay = (`sem ${lab.sem} semester ${lab.sem} ${lab.code} ${lab.title} ${lab.short} ${lab.tag || ''} ${lab.appTag || ''} ${CAT_STYLE[lab.cat].label}`).toLowerCase();
        if (!hay.includes(coreSearch)) return false;
      }
      return true;
    });

    if (cntEl) {
      const lbl = hubActiveDom === 'all' ? 'Total Labs' : (CAT_STYLE[hubActiveDom].label + ' Labs');
      cntEl.textContent = `Showing ${filtered.length} of ${domLabs.length} ${lbl}`;
    }

    // Group filtered labs by Semester (ascending)
    const grouped = {};
    filtered.forEach(lab => {
      if (!grouped[lab.sem]) grouped[lab.sem] = [];
      grouped[lab.sem].push(lab);
    });
    const semKeys = Object.keys(grouped).map(Number).sort((a, b) => a - b);
    const titleMap = SEMESTER_TITLES[hubActiveDom] || SEMESTER_TITLES.all;

    if (!semKeys.length) {
      sectionsWrap.innerHTML = `<div class="sem-empty">No labs matched "<strong>${coreSearch}</strong>". Clear search or choose another semester.</div>`;
    } else {
      sectionsWrap.innerHTML = semKeys.map(sm => {
        const list = grouped[sm];
        const subtitle = titleMap[sm] || 'Core Engineering Laboratory';
        const cardsHtml = list.map(lab => {
          const st = CAT_STYLE[lab.cat];
          const clickFn = lab.isCore ? `openCoreLab('${lab.id}')` : `showView('${lab.id}')`;
          const cta = lab.isCore ? `Launch ${lab.params.length}-Param Lab &rarr;` : `Open Interactive Lab &rarr;`;
          const isNewBasic = lab.code.startsWith('BE');
          const badge = `${st.label} &middot; Sem ${lab.sem} &middot; ${lab.code}${isNewBasic ? ' &middot; Basic' : ''}`;
          return `
            <button class="lab-card" onclick="${clickFn}">
              <div>
                <span class="tag" style="background:${st.soft};color:${st.text};">${badge}</span>
                <h2>${lab.title}</h2>
                <p>${lab.short}</p>
              </div>
              <span class="card-go">${cta}</span>
            </button>`;
        }).join('');
        return `
          <div class="sem-group">
            <div class="sem-header">
              <div class="sem-header-left">
                <span class="sem-pill">Semester ${sm}</span>
                <h3>${subtitle}</h3>
              </div>
              <span class="sem-count">${list.length} ${list.length === 1 ? 'Lab' : 'Labs'}</span>
            </div>
            <div class="hub-grid">${cardsHtml}</div>
          </div>`;
      }).join('');
    }

    // Keep sublabBar synced on discipline hub views
    if (window.currentView === 'hub') {
      window.renderDisciplineSubbar(hubActiveDom, 'hub');
    }
  };

  // Backwards-compatible aliases
  window.renderCoreHubGrid = function () { window.renderUnifiedHub(hubActiveDom, true); };
  window.setCoreHubFilter = function (cat) {
    if (typeof window.selectDomain === 'function') window.selectDomain(cat);
  };
  window.setCoreHubSearch = window.setHubSearch;

  /* ---------- Open Any of the 76 Studio Labs in the Unified Studio View ---------- */
  window.openCoreLab = function (id) {
    const lab = window.CORE_BY_ID[id];
    if (!lab) return;
    activeLab = lab;
    coreViewMode = 'app';
    coreTime = 0;
    coreSweepOn = false;
    coreScopeA.fill(0);
    coreScopeB.fill(0);

    // Initialize parameters from defaults
    coreParams = {};
    lab.params.forEach(p => { coreParams[p.k] = p.def; });

    // Switch view to #view-corestudio
    if (typeof window.showView === 'function') {
      window.showView('corestudio', true);
    }
    // Highlight the lab's exact discipline tab (aero / elec / mech)
    document.querySelectorAll('.dom-tab').forEach(b => b.classList.toggle('active', b.dataset.dom === lab.cat));
    if (typeof window.syncDomTabGlide === 'function') window.syncDomTabGlide();
    const lbl = document.getElementById('labSwitchLabel');
    if (lbl) lbl.textContent = `${lab.code}. ${lab.title.slice(0, 18)} ▾`;

    // Populate sub-lab pill bar with quick switches for same discipline & semester
    window.renderDisciplineSubbar(lab.cat, lab.id, lab.sem);

    // Header & Presets
    const st = CAT_STYLE[lab.cat];
    document.getElementById('csEyebrow').innerHTML = `${lab.code} &middot; Semester ${lab.sem} &middot; ${st.label} Engineering &middot; ${lab.appTag}`;
    document.getElementById('csTitle').textContent = lab.title;
    document.getElementById('csSubtitle').textContent = lab.subtitle;

    const pRow = document.getElementById('csPresets');
    pRow.innerHTML =
      `<button class="btn primary" id="btnCsSweep" onclick="toggleCoreSweep()">&#9654; Auto-Sweep ${lab.params[0].sym}</button>` +
      lab.presets.map((pr, i) => `<button class="btn${pr.warn ? '" style="border-color:#F4B9BA;color:var(--red);' : ''}" onclick="applyCorePreset(${i})">${pr.name}</button>`).join('') +
      `<button class="btn" onclick="resetCoreLab()">&#8635; Reset</button>`;

    // View toggle buttons
    document.getElementById('btnCsApp').textContent = lab.appLabel || 'Real-World Application';
    document.getElementById('btnCsSch').textContent = lab.schLabel || 'Engineering Schematic';
    document.getElementById('btnCsApp').classList.add('active');
    document.getElementById('btnCsSch').classList.remove('active');

    // Legend strip
    document.getElementById('csLegend').innerHTML = lab.legend.map((lg, i) => {
      const cls = i === 1 ? ' teal' : (i === 2 ? ' amber' : '');
      return `<span class="app-pill${cls}"><b>${lg[0]}</b> ${lg[1]}</span>`;
    }).join('');

    // Build Main Sliders (first 3 params) & Advanced Drawer (remaining params — 5 to 6 total!)
    const mainP = lab.params.slice(0, 3);
    const advP = lab.params.slice(3);

    const sliderHtml = p => `
      <div class="control-group">
        <div class="control-top"><span>${p.label}</span><code id="csLbl_${p.k}">${p.fmt ? p.fmt(p.def) : p.def + ' ' + p.unit}</code></div>
        <input id="csSl_${p.k}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.def}" oninput="onCoreParam('${p.k}', this.value)">
      </div>`;

    document.getElementById('csControlsTitle').textContent = `${st.label} Controls (${lab.params.length} Parameters)`;
    document.getElementById('csMainControls').innerHTML = mainP.map(sliderHtml).join('');
    const advWrap = document.getElementById('csAdvDrawer');
    if (advP.length) {
      advWrap.style.display = 'block';
      document.getElementById('csAdvSummary').innerHTML = `<span>Advanced Parameters (${advP.map(p => p.sym).join(', ')})</span> <span>&#9662;</span>`;
      document.getElementById('csAdvControls').innerHTML = advP.map(sliderHtml).join('');
    } else {
      advWrap.style.display = 'none';
    }

    // Formula bar static equation
    document.getElementById('csFormulaStatic').innerHTML = lab.formula;

    // 3-Card Industry Theory Dossier
    const dot = document.getElementById('csTheoryDot');
    if (dot) dot.style.background = st.dot;
    document.getElementById('csTheoryHint').textContent = lab.theoryHint;
    document.getElementById('csTheoryGrid').innerHTML = `
      <div class="theory-card ind">
        <div class="theory-kicker">${lab.theory[0].kicker}</div>
        <h4>${lab.theory[0].title}</h4>
        <p>${lab.theory[0].body}</p>
      </div>
      <div class="theory-card">
        <div class="theory-kicker">${lab.theory[1].kicker}</div>
        <h4>${lab.theory[1].title}</h4>
        <p>${lab.theory[1].body}</p>
      </div>
      <div class="theory-card rule">
        <div class="theory-kicker">${lab.theory[2].kicker}</div>
        <h4>${lab.theory[2].title}</h4>
        <p>${lab.theory[2].body}</p>
      </div>`;

    document.getElementById('csTheoryDrawer').open = false;
    updateCoreMetrics();
    attachCanvasHover();
    if (!coreLoopStarted) { coreLoopStarted = true; requestAnimationFrame(drawCoreLoop); }
  };

  window.setCoreViewMode = function (mode) {
    coreViewMode = mode;
    document.getElementById('btnCsApp').classList.toggle('active', mode === 'app');
    document.getElementById('btnCsSch').classList.toggle('active', mode === 'sch');
  };

  window.onCoreParam = function (k, val, fromSweep) {
    if (!activeLab) return;
    if (!fromSweep && coreSweepOn) window.toggleCoreSweep(false);
    const num = parseFloat(val);
    coreParams[k] = num;
    const p = activeLab.params.find(x => x.k === k);
    const el = document.getElementById('csLbl_' + k);
    if (el && p) el.textContent = p.fmt ? p.fmt(num) : (num + ' ' + p.unit);
    updateCoreMetrics();
  };

  window.applyCorePreset = function (idx) {
    if (!activeLab || !activeLab.presets[idx]) return;
    if (coreSweepOn) window.toggleCoreSweep(false);
    const pr = activeLab.presets[idx];
    Object.keys(pr.vals).forEach(k => {
      coreParams[k] = pr.vals[k];
      const sl = document.getElementById('csSl_' + k);
      if (sl) sl.value = pr.vals[k];
      const p = activeLab.params.find(x => x.k === k);
      const lbl = document.getElementById('csLbl_' + k);
      if (lbl && p) lbl.textContent = p.fmt ? p.fmt(pr.vals[k]) : (pr.vals[k] + ' ' + p.unit);
    });
    updateCoreMetrics();
    if (typeof window.playTone === 'function') window.playTone(520, 0.07);
  };

  window.resetCoreLab = function () {
    if (!activeLab) return;
    if (coreSweepOn) window.toggleCoreSweep(false);
    coreTime = 0;
    coreScopeA.fill(0); coreScopeB.fill(0);
    activeLab.params.forEach(p => {
      coreParams[p.k] = p.def;
      const sl = document.getElementById('csSl_' + p.k);
      if (sl) sl.value = p.def;
      const lbl = document.getElementById('csLbl_' + p.k);
      if (lbl) lbl.textContent = p.fmt ? p.fmt(p.def) : (p.def + ' ' + p.unit);
    });
    updateCoreMetrics();
  };

  window.toggleCoreSweep = function (force) {
    if (!activeLab) return;
    coreSweepOn = typeof force === 'boolean' ? force : !coreSweepOn;
    if (coreSweepOn) {
      const p0 = activeLab.params[0];
      coreSweepPos = coreParams[p0.k];
      if (coreSweepPos >= p0.max) coreSweepDir = -1;
      if (coreSweepPos <= p0.min) coreSweepDir = 1;
    }
    const b = document.getElementById('btnCsSweep');
    if (b) {
      b.innerHTML = coreSweepOn ? '&#9208; Stop Sweep' : `&#9654; Auto-Sweep ${activeLab.params[0].sym}`;
      b.classList.toggle('active-toggle', coreSweepOn);
    }
  };

  function updateCoreMetrics() {
    if (!activeLab) return;
    const res = activeLab.compute(coreParams, coreTime);
    for (let i = 0; i < 4; i++) {
      const m = res.metrics[i] || ['—', '—'];
      document.getElementById('csML_' + i).innerHTML = m[0];
      document.getElementById('csMV_' + i).textContent = m[1];
    }
    const stEl = document.getElementById('csStatus');
    stEl.textContent = res.status;
    stEl.style.color = res.tone === 'warn' ? 'var(--red)' : (res.tone === 'good' ? 'var(--green)' : (res.tone === 'amber' ? 'var(--amber)' : 'var(--blue)'));
    document.getElementById('csLiveEq').textContent = res.liveEq;
    const ins = document.getElementById('csInsight');
    ins.className = 'callout' + (res.tone === 'warn' ? ' warn' : (res.tone === 'good' ? ' good' : ''));
    ins.innerHTML = res.insight;
  }

  function attachCanvasHover() {
    const c = document.getElementById('coreCanvas');
    if (!c || c._hoverBound) return;
    c._hoverBound = true;
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect();
      coreHover.active = true;
      coreHover.x = ((e.clientX - r.left) / r.width) * c.width;
      coreHover.y = ((e.clientY - r.top) / r.height) * c.height;
    });
    c.addEventListener('mouseleave', () => { coreHover.active = false; });
  }

  /* ---------- 60 FPS Studio Animation & Dual-Panel Live Graph Loop ---------- */
  function drawCoreLoop() {
    if (window.currentView === 'corestudio' && activeLab) {
      const c = document.getElementById('coreCanvas');
      if (c) {
        const ctx = c.getContext('2d');
        const st = CAT_STYLE[activeLab.cat];
        drawStudioBackdrop(ctx, c.width, c.height, st.accent);

        coreTime += 0.032;

        // Smooth parameter auto-sweep when active
        if (coreSweepOn) {
          const p0 = activeLab.params[0];
          const span = p0.max - p0.min;
          coreSweepPos += coreSweepDir * (span / 180);
          if (coreSweepPos >= p0.max) { coreSweepPos = p0.max; coreSweepDir = -1; }
          if (coreSweepPos <= p0.min) { coreSweepPos = p0.min; coreSweepDir = 1; }
          const snapped = Math.round((coreSweepPos - p0.min) / p0.step) * p0.step + p0.min;
          const clamped = Math.max(p0.min, Math.min(p0.max, Number(snapped.toFixed(4))));
          if (clamped !== coreParams[p0.k]) {
            const sl = document.getElementById('csSl_' + p0.k);
            if (sl) sl.value = clamped;
            window.onCoreParam(p0.k, clamped, true);
          }
        }

        const res = activeLab.compute(coreParams, coreTime);

        // 1. Left Stage: Custom Real-World Rig / Schematic Renderer (x: 14..288)
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, 296, c.height); ctx.clip();
        activeLab.drawRig(ctx, coreParams, res, coreTime, coreViewMode, window.CORE_GFX, st.accent);
        ctx.restore();

        // 2. Right Stage Top: Calibrated Primary Scientific Curve (x: 342..718, y: 32..194)
        const gx = 342, gy = 32, gw = 376, gh = 162;
        const pTop = res.topPlot;
        const axTop = drawAxes(ctx, {
          x: gx, y: gy, w: gw, h: gh,
          xMin: pTop.xMin, xMax: pTop.xMax, yMin: pTop.yMin, yMax: pTop.yMax,
          xTicks: pTop.xTicks || makeTicks(pTop.xMin, pTop.xMax, 4),
          yTicks: pTop.yTicks || makeTicks(pTop.yMin, pTop.yMax, 4),
          xLabel: pTop.xLabel, yLabel: pTop.yLabel, title: pTop.title
        });
        corePlotMeta.top = { box: { x: gx, y: gy, w: gw, h: gh }, ax: axTop, plot: pTop };

        // Optional shaded zone on top plot
        if (pTop.shade) {
          const sx1 = axTop.toX(Math.max(pTop.xMin, pTop.shade.x1 ?? pTop.xMin));
          const sx2 = axTop.toX(Math.min(pTop.xMax, pTop.shade.x2 ?? pTop.xMax));
          const sy1 = axTop.toY(Math.min(pTop.yMax, pTop.shade.y2 ?? pTop.yMax));
          const sy2 = axTop.toY(Math.max(pTop.yMin, pTop.shade.y1 ?? pTop.yMin));
          ctx.fillStyle = pTop.shade.color || 'rgba(52, 211, 153, 0.12)';
          ctx.fillRect(sx1, sy1, sx2 - sx1, sy2 - sy1);
        }

        // Draw curves on top plot
        (pTop.curves || []).forEach(cv => {
          const pts = cv.pts.map(([vx, vy]) => [
            axTop.toX(Math.max(pTop.xMin, Math.min(pTop.xMax, vx))),
            axTop.toY(Math.max(pTop.yMin, Math.min(pTop.yMax, vy)))
          ]);
          drawGlowCurve(ctx, pts, cv.color || st.accent, cv.width || 2.5, cv.dashed);
        });

        // Legend for top plot
        if (pTop.curves && pTop.curves.length > 1) {
          ctx.font = '600 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'right';
          pTop.curves.forEach((cv, idx) => {
            if (!cv.label) return;
            ctx.fillStyle = cv.color || st.accent;
            ctx.fillText((cv.dashed ? '--- ' : '─── ') + cv.label, gx + gw - 6, gy + 13 + idx * 12);
          });
        }

        // Pulsing operating point beacon on top plot
        if (pTop.dot) {
          const dx = axTop.toX(Math.max(pTop.xMin, Math.min(pTop.xMax, pTop.dot.x)));
          const dy = axTop.toY(Math.max(pTop.yMin, Math.min(pTop.yMax, pTop.dot.y)));
          const dCol = pTop.dot.color || st.accent;
          const pulse = 0.5 + 0.5 * Math.sin(coreTime * 4.5);
          ctx.save();
          ctx.strokeStyle = dCol; ctx.globalAlpha = 0.25 + pulse * 0.45; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(dx, dy, 7 + pulse * 6, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = dCol; ctx.beginPath(); ctx.arc(dx, dy, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FFF'; ctx.lineWidth = 1.6; ctx.stroke();
          if (pTop.dot.label) drawBadge(ctx, dx, dy, pTop.dot.label, dCol, gx, gx + gw, gy);
        }

        // 3. Right Stage Bottom: Live Synchronized Dual-Channel Scope OR Secondary Dynamic Plot
        const gyB = 252, ghB = 114;
        if (res.scope) {
          coreScopeA.shift(); coreScopeA.push(res.scope.a);
          coreScopeB.shift(); coreScopeB.push(res.scope.b);
          if (typeof window.drawLiveScope === 'function') {
            window.drawLiveScope(ctx, {
              x: gx, y: gyB, w: gw, h: ghB,
              yMax: res.scope.yMax || 10,
              title: res.scope.title || 'LIVE REAL-TIME TELEMETRY SCOPE',
              yLabel: res.scope.yLabel || 'Signal',
              unit: res.scope.unit || '',
              phase: coreTime * 1.4,
              channels: [
                { data: coreScopeB, color: res.scope.bCol || '#FBBF24', label: res.scope.bLbl || 'Ref', dashed: true, width: 1.6 },
                { data: coreScopeA, color: res.scope.aCol || st.accent, label: res.scope.aLbl || 'Live', dashed: false, width: 2.4 }
              ]
            });
          }
          corePlotMeta.bot = null;
        } else if (res.botPlot) {
          const pBot = res.botPlot;
          const axBot = drawAxes(ctx, {
            x: gx, y: gyB, w: gw, h: ghB,
            xMin: pBot.xMin, xMax: pBot.xMax, yMin: pBot.yMin, yMax: pBot.yMax,
            xTicks: pBot.xTicks || makeTicks(pBot.xMin, pBot.xMax, 4),
            yTicks: pBot.yTicks || makeTicks(pBot.yMin, pBot.yMax, 2),
            xLabel: pBot.xLabel, yLabel: pBot.yLabel, title: pBot.title
          });
          corePlotMeta.bot = { box: { x: gx, y: gyB, w: gw, h: ghB }, ax: axBot, plot: pBot };
          (pBot.curves || []).forEach(cv => {
            const pts = cv.pts.map(([vx, vy]) => [
              axBot.toX(Math.max(pBot.xMin, Math.min(pBot.xMax, vx))),
              axBot.toY(Math.max(pBot.yMin, Math.min(pBot.yMax, vy)))
            ]);
            drawGlowCurve(ctx, pts, cv.color || '#34D399', cv.width || 2.3, cv.dashed);
          });
          if (pBot.dot) {
            const dx = axBot.toX(Math.max(pBot.xMin, Math.min(pBot.xMax, pBot.dot.x)));
            const dy = axBot.toY(Math.max(pBot.yMin, Math.min(pBot.yMax, pBot.dot.y)));
            ctx.fillStyle = pBot.dot.color || '#34D399';
            ctx.beginPath(); ctx.arc(dx, dy, 4.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#FFF'; ctx.lineWidth = 1.5; ctx.stroke();
            if (pBot.dot.label) drawBadge(ctx, dx, dy, pBot.dot.label, pBot.dot.color || '#34D399', gx, gx + gw, gyB);
          }
        }

        // 4. Interactive Hover Crosshair Cursor Inspection on Top/Bottom Graphs!
        if (coreHover.active) {
          [corePlotMeta.top, corePlotMeta.bot].forEach(meta => {
            if (!meta) return;
            const b = meta.box;
            if (coreHover.x >= b.x && coreHover.x <= b.x + b.w && coreHover.y >= b.y && coreHover.y <= b.y + b.h) {
              ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(coreHover.x, b.y); ctx.lineTo(coreHover.x, b.y + b.h);
              ctx.moveTo(b.x, coreHover.y); ctx.lineTo(b.x + b.w, coreHover.y);
              ctx.stroke(); ctx.setLineDash([]);
              const vx = meta.ax.fromX(coreHover.x), vy = meta.ax.fromY(coreHover.y);
              drawBadge(ctx, coreHover.x, coreHover.y, `x=${vx.toFixed(1)}, y=${vy.toFixed(1)}`, '#E2E8F0', b.x, b.x + b.w, b.y);
            }
          });
        }
      }
    }
    requestAnimationFrame(drawCoreLoop);
  }
})();
