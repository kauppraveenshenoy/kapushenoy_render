/* ============================================================================
 * 16 BASIC ELECTRONICS FOUNDATIONAL EXPERIMENTS (BE01 - BE16)
 * Sem 1 (BE01-BE09): DC Basics, Resistors, LEDs, Capacitors, Inductors, AC, Transformers
 * Sem 2 (BE10-BE16): Clippers/Clampers, Rectifiers, BJT Switch, Op-Amps, Logic, 555 Timer
 * Every lab features 5 tunable parameters, live animated rigs, phosphor-glow
 * calibrated graphs, Auto-Sweep, hover crosshair readouts, & 3-card industry theory.
 * ============================================================================ */

(function () {
  const sample = (xMin, xMax, n, fn) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const x = xMin + ((xMax - xMin) * i) / n;
      out.push([x, fn(x)]);
    }
    return out;
  };

  const BASIC_ELEC_LABS = [
    /* BE01 - Sem 1 */
    {
      id: 'be01', sem: 1, pill: "Ohm's Law", tag: 'Basic DC', appTag: "Ohm's Law, Drift Current & Resistor Thermal Rating",
      title: "Ohm's Law, Electron Drift & Resistor Heating Lab",
      short: "Tune battery voltage, resistance, temperature coefficient, and wattage rating! Watch electrons speed up, resistor body glow hot if overloaded, and live V-I & Power curves morph.",
      subtitle: "See the exact physical link between voltage push (V), resistance friction (R), electron flow (I), and Joule heating (P = I²R).",
      appLabel: 'Live DC Loop & Thermal Glow', schLabel: 'Linear V-I Schematic',
      legend: [['V = I·R', "Ohm's Law Slope"], ['P = V²/R', 'Joule Heat Loss'], ['P_max', 'Resistor Wattage Rating']],
      formula: 'I = V / R(T) &nbsp;|&nbsp; P = V&middot;I = I&sup2;R = V&sup2;/R &nbsp;|&nbsp; R(T) = R<sub>0</sub>[1 + &alpha;(T&minus;25)]',
      theoryHint: 'Quarter-Watt Carbon Film Ratings · PCB Trace Heating · Automotive Fuse Sizing',
      params: [
        { k: 'v', sym: 'V', label: 'DC Battery Voltage (V)', min: 1, max: 24, step: 0.5, def: 9, unit: 'V' },
        { k: 'r', sym: 'R', label: 'Resistance at 25°C (R)', min: 20, max: 1000, step: 10, def: 220, unit: 'Ω' },
        { k: 'pmax', sym: 'P_rat', label: 'Resistor Power Rating', min: 0.25, max: 2.0, step: 0.25, def: 0.5, unit: 'W' },
        { k: 'temp', sym: 'T', label: 'Ambient Temperature (T)', min: 20, max: 120, step: 5, def: 25, unit: '°C' },
        { k: 'tcr', sym: 'α', label: 'Temp Coeff TCR (%/°C)', min: 0, max: 0.5, step: 0.05, def: 0.05, unit: '%/°C' }
      ],
      presets: [
        { name: 'Safe 9V / 220Ω (½W)', vals: { v: 9, r: 220, pmax: 0.5, temp: 25, tcr: 0.05 } },
        { name: 'Overloaded ¼W Burnout!', vals: { v: 12, r: 100, pmax: 0.25, temp: 45, tcr: 0.1 }, warn: true },
        { name: 'High-Power 2W Wirewound', vals: { v: 18, r: 220, pmax: 2.0, temp: 35, tcr: 0.05 } }
      ],
      compute(p) {
        const rEff = p.r * (1 + (p.tcr / 100) * (p.temp - 25));
        const iA = p.v / rEff;
        const iMa = iA * 1000;
        const pW = p.v * iA;
        const loadPct = (pW / p.pmax) * 100;
        const hot = pW > p.pmax;
        const rTempC = p.temp + (pW / p.pmax) * 85;
        return {
          rEff, iA, iMa, pW, loadPct, hot, rTempC,
          status: hot ? `⚠ OVERPOWERED (${pW.toFixed(2)}W > ${p.pmax}W Rating!)` : `✓ Safe Thermal Margin (${loadPct.toFixed(0)}% of ${p.pmax}W)`,
          tone: hot ? 'warn' : (loadPct > 75 ? 'amber' : 'good'),
          metrics: [
            ['Current (I)', iMa.toFixed(1) + ' mA'],
            ['Power Heat (P)', pW.toFixed(2) + ' W'],
            ['Rating Load', loadPct.toFixed(0) + '%'],
            ['Body Temp', Math.round(rTempC) + ' °C']
          ],
          liveEq: `I = ${p.v}V / ${rEff.toFixed(1)}Ω = ${iMa.toFixed(1)} mA | P = ${pW.toFixed(2)} W (Limit ${p.pmax} W)`,
          insight: hot
            ? `<strong>Magic Smoke Warning!</strong> Resistor dissipates <strong>${pW.toFixed(2)} W</strong>—exceeding its <strong>${p.pmax} W</strong> package limit (${loadPct.toFixed(0)}%)! Increase R, lower V, or upgrade to a larger wattage resistor!`
            : `<strong>Linear Ohmic Conduction:</strong> Doubling voltage doubles current—but <em>quadruples</em> heat dissipation because <strong>P = V&sup2;/R</strong>. Current margin is healthy at ${Math.round(rTempC)}&deg;C.`,
          topPlot: {
            title: "OHM'S LAW V–I CHARACTERISTIC (SLOPE = 1/R)",
            xMin: 0, xMax: 24, yMin: 0, yMax: 250, xLabel: 'Voltage V (V)', yLabel: 'Current I (mA)',
            curves: [{ label: `R=${Math.round(rEff)}Ω`, color: '#38BDF8', pts: sample(0, 24, 50, v => Math.min(250, (v / rEff) * 1000)) }],
            dot: { x: p.v, y: Math.min(250, iMa), color: hot ? '#FB7185' : '#34D399', label: `${iMa.toFixed(0)}mA` }
          },
          botPlot: {
            title: 'QUADRATIC JOULE HEATING P = V²/R vs POWER LIMIT',
            xMin: 0, xMax: 24, yMin: 0, yMax: 2.5, xLabel: 'Voltage V (V)', yLabel: 'Power (W)',
            curves: [
              { label: 'P = V²/R', color: '#FBBF24', pts: sample(0, 24, 55, v => Math.min(2.5, (v * v) / rEff)) },
              { label: 'Rating Limit', color: '#FB7185', dash: [5, 4], pts: [[0, p.pmax], [24, p.pmax]] }
            ],
            dot: { x: p.v, y: Math.min(2.5, pW), color: hot ? '#FB7185' : '#34D399', label: `${pW.toFixed(2)}W` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(mode === 'app' ? 'DC CIRCUIT & RESISTOR THERMAL VIEW' : "OHM'S LAW CIRCUIT SCHEMATIC", 150, 22);
        const lx = 58, rx = 242, ty = 78, by = 226;
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 3;
        ctx.strokeRect(lx, ty, rx - lx, by - ty);
        // Battery on left wire
        ctx.fillStyle = '#0D172B'; ctx.fillRect(lx - 14, 126, 28, 52);
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lx - 14, 138); ctx.lineTo(lx + 14, 138); ctx.stroke();
        ctx.strokeStyle = '#FB7185'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(lx - 8, 152); ctx.lineTo(lx + 8, 152); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`${p.v}V`, lx - 26, 152);
        // Glowing resistor on top wire
        const heat = Math.min(1, r.loadPct / 120);
        if (heat > 0.35) {
          const g = ctx.createRadialGradient(150, ty, 6, 150, ty, 44);
          g.addColorStop(0, `rgba(251,113,133,${heat * 0.65})`);
          g.addColorStop(1, 'rgba(251,113,133,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(150, ty, 44, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = r.hot ? '#7F1D1D' : '#1E293B';
        ctx.strokeStyle = r.hot ? '#FB7185' : '#FBBF24'; ctx.lineWidth = 2.5;
        ctx.fillRect(114, ty - 14, 72, 28); ctx.strokeRect(114, ty - 14, 72, 28);
        ctx.fillStyle = '#F8FAFC'; ctx.fillText(`${Math.round(r.rEff)}Ω`, 150, ty + 4);
        // Animated electron dots along perimeter
        const spd = Math.min(260, 18 + r.iMa * 1.1);
        const perim = 2 * ((rx - lx) + (by - ty));
        ctx.fillStyle = '#38BDF8';
        for (let i = 0; i < 12; i++) {
          let d = ((t * spd + (i * perim) / 12) % perim);
          let px, py;
          const w = rx - lx, h = by - ty;
          if (d < w) { px = lx + d; py = ty; }
          else if (d < w + h) { px = rx; py = ty + (d - w); }
          else if (d < 2 * w + h) { px = rx - (d - w - h); py = by; }
          else { px = lx; py = by - (d - 2 * w - h); }
          ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
        }
        // Ammeter on bottom wire
        ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(150, by, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38BDF8'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText('A', 150, by + 3);
        ctx.fillStyle = '#94A3B8'; ctx.fillText(`${r.iMa.toFixed(1)} mA`, 150, by + 32);
        gfx.drawGaugeBox(ctx, `POWER = ${r.pW.toFixed(2)} W / ${p.pmax.toFixed(2)} W (${r.loadPct.toFixed(0)}%)`, `Resistor Body Temp ≈ ${Math.round(r.rTempC)}°C | I = ${r.iMa.toFixed(1)} mA`, Math.min(1, r.loadPct / 100), r.hot ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why First-Year Circuits Burn Up', title: 'Always Check Power Dissipation Alongside Resistance', body: 'Two resistors with identical 100 &Omega; resistance can have totally different physical sizes (&#188; W vs 5 W). Exceeding wattage chars the carbon film and drifts resistance wildly!' },
        { kicker: 'Governing Physics', title: 'Microscopic Electron Drift & Joule Heating', body: 'Electric field accelerates free electrons inside the resistor lattice; every collision converts electrical potential energy into crystal vibration heat at rate <em>P = I&sup2;R</em>.' },
        { kicker: 'Industry Derating Rule', title: '50% Thermal Power Derating Standard', body: 'Aerospace and automotive boards never run a resistor above 50% of its rated wattage—for 0.20 W heat dissipation, always install at least a 0.5 W resistor!' }
      ]
    },

    /* BE02 - Sem 1 */
    {
      id: 'be02', sem: 1, pill: 'Series vs Parallel', tag: 'Basic DC', appTag: 'Series, Parallel & Mixed Resistor Networks',
      title: 'Series vs. Parallel Resistors & Equivalent Resistance Lab',
      short: 'Switch 3 resistors between Series, Parallel, and Mixed networks! Watch total resistance collapse in parallel while branch currents surge—and see why homes wire outlets in parallel.',
      subtitle: 'Compare how equivalent resistance (R_eq), branch currents, and individual voltage drops behave across fundamental circuit topologies.',
      appLabel: '3-Branch Live Network Rig', schLabel: 'Topology Equivalent Map',
      legend: [['R_eq', 'Total Equivalent Resistance'], ['I_tot', 'Main Supply Current'], ['Branch Split', 'Voltage vs Current Sharing']],
      formula: 'Series: R<sub>eq</sub> = R<sub>1</sub>+R<sub>2</sub>+R<sub>3</sub> &nbsp;|&nbsp; Parallel: 1/R<sub>eq</sub> = 1/R<sub>1</sub>+1/R<sub>2</sub>+1/R<sub>3</sub>',
      theoryHint: 'Home AC Parallel Outlets · Holiday String Series Failure · Shunt Current Dividers',
      params: [
        { k: 'mode', sym: 'Topo', label: 'Topology (1=Ser, 2=Par, 3=Mix)', min: 1, max: 3, step: 1, def: 2, unit: '', fmt: v => v === 1 ? 'Series' : (v === 2 ? 'Parallel' : 'R₁ + (R₂‖R₃)') },
        { k: 'r1', sym: 'R₁', label: 'Resistor R₁', min: 50, max: 1000, step: 25, def: 200, unit: 'Ω' },
        { k: 'r2', sym: 'R₂', label: 'Resistor R₂', min: 50, max: 1000, step: 25, def: 300, unit: 'Ω' },
        { k: 'r3', sym: 'R₃', label: 'Resistor R₃', min: 50, max: 1000, step: 25, def: 600, unit: 'Ω' },
        { k: 'vs', sym: 'V_s', label: 'Supply Voltage (V_s)', min: 3, max: 24, step: 1, def: 12, unit: 'V' }
      ],
      presets: [
        { name: 'All Series (Voltage Divider)', vals: { mode: 1, r1: 200, r2: 300, r3: 600, vs: 12 } },
        { name: 'All Parallel (Current Divider)', vals: { mode: 2, r1: 200, r2: 300, r3: 600, vs: 12 } },
        { name: 'Mixed R₁ + (R₂‖R₃)', vals: { mode: 3, r1: 200, r2: 300, r3: 600, vs: 12 } }
      ],
      compute(p) {
        const evalReq = (r1) => {
          if (p.mode === 1) return r1 + p.r2 + p.r3;
          if (p.mode === 2) return 1 / (1 / r1 + 1 / p.r2 + 1 / p.r3);
          return r1 + (p.r2 * p.r3) / (p.r2 + p.r3);
        };
        const req = evalReq(p.r1);
        const iTot = (p.vs / req) * 1000;
        let i1, i2, i3, v1, v2, v3;
        if (p.mode === 1) {
          i1 = i2 = i3 = iTot;
          v1 = p.vs * (p.r1 / req); v2 = p.vs * (p.r2 / req); v3 = p.vs * (p.r3 / req);
        } else if (p.mode === 2) {
          v1 = v2 = v3 = p.vs;
          i1 = (p.vs / p.r1) * 1000; i2 = (p.vs / p.r2) * 1000; i3 = (p.vs / p.r3) * 1000;
        } else {
          i1 = iTot;
          v1 = (i1 / 1000) * p.r1;
          const vPar = p.vs - v1;
          v2 = v3 = vPar;
          i2 = (vPar / p.r2) * 1000; i3 = (vPar / p.r3) * 1000;
        }
        const pTot = p.vs * (iTot / 1000);
        const topoName = p.mode === 1 ? 'Series' : (p.mode === 2 ? 'Parallel' : 'Mixed');
        return {
          req, iTot, i1, i2, i3, v1, v2, v3, pTot, topoName, evalReq,
          status: `${topoName} Network | R_eq = ${req.toFixed(1)} Ω | I_tot = ${iTot.toFixed(1)} mA`,
          tone: p.mode === 2 && iTot > 220 ? 'amber' : 'good',
          metrics: [
            ['Equiv R_eq', req.toFixed(1) + ' Ω'],
            ['Total Current', iTot.toFixed(1) + ' mA'],
            ['Branch I₁/I₂/I₃', `${Math.round(i1)}/${Math.round(i2)}/${Math.round(i3)}mA`],
            ['Total Power', pTot.toFixed(2) + ' W']
          ],
          liveEq: `${topoName}: R_eq = ${req.toFixed(1)} Ω | V₁=${v1.toFixed(1)}V, V₂=${v2.toFixed(1)}V, V₃=${v3.toFixed(1)}V`,
          insight: p.mode === 1
            ? `<strong>Series Rule:</strong> Identical current (<strong>${iTot.toFixed(1)} mA</strong>) passes through every resistor, while supply voltage divides proportionally to resistance (largest resistor drops the biggest voltage)!`
            : (p.mode === 2
              ? `<strong>Parallel Rule:</strong> Equivalent resistance (<strong>${req.toFixed(1)} Ω</strong>) is ALWAYS smaller than the smallest branch (${Math.min(p.r1, p.r2, p.r3)} Ω)! Every load receives full ${p.vs} V independently.`
              : `<strong>Mixed Network:</strong> First combine parallel branches R₂‖R₃ = ${((p.r2 * p.r3) / (p.r2 + p.r3)).toFixed(0)} Ω, then add R₁ in series (${req.toFixed(0)} Ω total).`),
          topPlot: {
            title: 'EQUIVALENT RESISTANCE R_eq AS R₁ VARIES (50–1000 Ω)',
            xMin: 50, xMax: 1000, yMin: 0, yMax: 2000, xLabel: 'R₁ (Ω)', yLabel: 'R_eq (Ω)',
            curves: [{ label: `${topoName} R_eq`, color: '#38BDF8', pts: sample(50, 1000, 50, x => Math.min(2000, evalReq(x))) }],
            dot: { x: p.r1, y: Math.min(2000, req), color: '#34D399', label: `${req.toFixed(0)}Ω` }
          },
          botPlot: {
            title: 'TOTAL SUPPLY CURRENT I_tot vs R₁ (mA)',
            xMin: 50, xMax: 1000, yMin: 0, yMax: 350, xLabel: 'R₁ (Ω)', yLabel: 'I_tot (mA)',
            curves: [{ label: 'I_tot(R₁)', color: '#FBBF24', pts: sample(50, 1000, 50, x => Math.min(350, (p.vs / evalReq(x)) * 1000)) }],
            dot: { x: p.r1, y: Math.min(350, iTot), color: '#34D399', label: `${iTot.toFixed(0)}mA` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${r.topoName.toUpperCase()} RESISTOR NETWORK (${p.vs}V)`, 150, 22);
        const drawR = (cx, cy, label, val, cur, vDrop) => {
          const glow = Math.min(1, cur / 120);
          ctx.fillStyle = '#1E293B'; ctx.strokeStyle = glow > 0.6 ? '#FBBF24' : '#38BDF8'; ctx.lineWidth = 2;
          ctx.fillRect(cx - 28, cy - 12, 56, 24); ctx.strokeRect(cx - 28, cy - 12, 56, 24);
          ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9.5px JetBrains Mono, monospace';
          ctx.fillText(`${label}:${val}Ω`, cx, cy + 3);
          ctx.fillStyle = '#34D399'; ctx.font = '600 8.5px JetBrains Mono, monospace';
          ctx.fillText(`${cur.toFixed(0)}mA · ${vDrop.toFixed(1)}V`, cx, cy + 25);
        };
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.5;
        if (p.mode === 1) {
          ctx.strokeRect(36, 76, 228, 162);
          drawR(86, 76, 'R1', p.r1, r.i1, r.v1);
          drawR(152, 76, 'R2', p.r2, r.i2, r.v2);
          drawR(218, 76, 'R3', p.r3, r.i3, r.v3);
          const xDot = 36 + ((t * (25 + r.iTot * 0.8)) % 228);
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(xDot, 238, 4, 0, Math.PI * 2); ctx.fill();
        } else if (p.mode === 2) {
          ctx.beginPath(); ctx.moveTo(46, 62); ctx.lineTo(46, 242); ctx.moveTo(254, 62); ctx.lineTo(254, 242);
          [82, 152, 222].forEach(y => { ctx.moveTo(46, y); ctx.lineTo(254, y); });
          ctx.stroke();
          drawR(150, 82, 'R1', p.r1, r.i1, r.v1);
          drawR(150, 152, 'R2', p.r2, r.i2, r.v2);
          drawR(150, 222, 'R3', p.r3, r.i3, r.v3);
          [[82, r.i1], [152, r.i2], [222, r.i3]].forEach(([y, cur]) => {
            const xd = 52 + ((t * (22 + cur * 0.9)) % 196);
            ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(xd, y, 3.8, 0, Math.PI * 2); ctx.fill();
          });
        } else {
          ctx.beginPath(); ctx.moveTo(36, 152); ctx.lineTo(132, 152);
          ctx.moveTo(132, 98); ctx.lineTo(132, 206); ctx.moveTo(260, 98); ctx.lineTo(260, 206);
          ctx.moveTo(132, 98); ctx.lineTo(260, 98); ctx.moveTo(132, 206); ctx.lineTo(260, 206);
          ctx.stroke();
          drawR(82, 152, 'R1', p.r1, r.i1, r.v1);
          drawR(196, 98, 'R2', p.r2, r.i2, r.v2);
          drawR(196, 206, 'R3', p.r3, r.i3, r.v3);
        }
        gfx.drawGaugeBox(ctx, `R_eq = ${r.req.toFixed(1)} Ω | TOTAL CURRENT = ${r.iTot.toFixed(1)} mA`, `Power Delivered = ${r.pTot.toFixed(2)} W | ${r.topoName} Topology`, Math.min(1, r.iTot / 250), '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Every Wall Outlet Is Parallel', title: 'Independent Voltage & Fault Tolerance', body: 'Household lighting and appliances are wired in parallel across 230 V/120 V mains so turning off one lamp never cuts power to the refrigerator—and every device sees full rated voltage!' },
        { kicker: 'Governing Physics', title: 'Adding Parallel Paths Always Lowers Total Resistance', body: 'Think of toll lanes on a highway: opening an extra parallel lane—even a narrow 1 k&Omega; one—can only <em>increase</em> total conductance and <em>decrease</em> equivalent resistance!' },
        { kicker: 'Quick Mental Math', title: 'Equal Parallel Resistors Shortcut', body: 'When <em>N</em> identical resistors of value <em>R</em> are wired in parallel, <em>R<sub>eq</sub> = R / N</em>—handy for sharing wattage across multiple &#188; W resistors!' }
      ]
    },

    /* BE03 - Sem 1 */
    {
      id: 'be03', sem: 1, pill: "Kirchhoff's KVL/KCL", tag: 'Basic DC', appTag: 'Two-Loop Nodal & Mesh Circuit Solver',
      title: "Kirchhoff's Laws (KVL Voltage Loops & KCL Node Currents)",
      short: "Balance a 2-battery, 3-resistor dual-loop circuit! Watch exact node voltage (V_A) solve live while KCL (I₁ + I₂ = I₃) and KVL loop drops sum to exactly zero.",
      subtitle: "Flip battery polarity or load resistance and watch branch current directions reverse live—proving conservation of charge and energy.",
      appLabel: 'Dual-Loop Current Arrows', schLabel: 'KVL Potential Waterfall',
      legend: [['ΣI_node = 0', 'KCL Charge Conservation'], ['ΣV_loop = 0', 'KVL Energy Conservation'], ['V_A', 'Central Node Potential']],
      formula: 'KCL: I<sub>1</sub> + I<sub>2</sub> = I<sub>3</sub> &nbsp;|&nbsp; V<sub>A</sub> = (V<sub>1</sub>/R<sub>1</sub> + V<sub>2</sub>/R<sub>2</sub>) / (1/R<sub>1</sub> + 1/R<sub>2</sub> + 1/R<sub>3</sub>)',
      theoryHint: 'Dual-Battery EV Bus Sharing · Microgrid Load Balancing · SPICE Nodal Solvers',
      params: [
        { k: 'v1', sym: 'V₁', label: 'Left Source Voltage (V₁)', min: 0, max: 24, step: 0.5, def: 12, unit: 'V' },
        { k: 'v2', sym: 'V₂', label: 'Right Source Voltage (V₂)', min: 0, max: 24, step: 0.5, def: 6, unit: 'V' },
        { k: 'r1', sym: 'R₁', label: 'Left Branch R₁', min: 50, max: 1000, step: 25, def: 200, unit: 'Ω' },
        { k: 'r2', sym: 'R₂', label: 'Right Branch R₂', min: 50, max: 1000, step: 25, def: 300, unit: 'Ω' },
        { k: 'r3', sym: 'R₃', label: 'Center Load R₃', min: 50, max: 1000, step: 25, def: 400, unit: 'Ω' }
      ],
      presets: [
        { name: 'Balanced Dual Supply', vals: { v1: 12, v2: 12, r1: 200, r2: 200, r3: 400 } },
        { name: 'Reverse Charging V₂!', vals: { v1: 20, v2: 6, r1: 150, r2: 200, r3: 600 }, warn: true },
        { name: 'Heavy Center Load', vals: { v1: 12, v2: 9, r1: 200, r2: 200, r3: 100 } }
      ],
      compute(p) {
        const g1 = 1 / p.r1, g2 = 1 / p.r2, g3 = 1 / p.r3;
        const solveVa = (v1) => (v1 * g1 + p.v2 * g2) / (g1 + g2 + g3);
        const va = solveVa(p.v1);
        const i1 = ((p.v1 - va) / p.r1) * 1000;
        const i2 = ((p.v2 - va) / p.r2) * 1000;
        const i3 = (va / p.r3) * 1000;
        const kclErr = Math.abs(i1 + i2 - i3);
        const rev = i2 < 0 || i1 < 0;
        return {
          va, i1, i2, i3, kclErr, rev, solveVa,
          status: rev ? `⚡ BACK-CHARGING (${i2 < 0 ? 'I₂' : 'I₁'} Reversed into Lower Source!)` : `✓ KCL Exact: ${i1.toFixed(1)} + ${i2.toFixed(1)} = ${i3.toFixed(1)} mA`,
          tone: rev ? 'amber' : 'good',
          metrics: [
            ['Node V_A', va.toFixed(2) + ' V'],
            ['Branch I₁', i1.toFixed(1) + ' mA'],
            ['Branch I₂', i2.toFixed(1) + ' mA'],
            ['Load I₃', i3.toFixed(1) + ' mA']
          ],
          liveEq: `KCL: I₁(${i1.toFixed(1)}) + I₂(${i2.toFixed(1)}) = I₃(${i3.toFixed(1)}) mA | KVL Loop 1: ${p.v1}−${((i1/1000)*p.r1).toFixed(2)}−${va.toFixed(2)} = 0.00 V`,
          insight: rev
            ? `<strong>Current Reversal Detected!</strong> Because node voltage <strong>V<sub>A</sub> = ${va.toFixed(2)} V</strong> exceeds the weaker battery, current flows <em>backwards</em> into it—exactly how an alternator recharges a 12 V car battery!`
            : `<strong>Both Sources Feed Load R₃:</strong> Node A settles at <strong>${va.toFixed(2)} V</strong> so incoming currents I₁ + I₂ equal outgoing load current I₃ to exact mathematical precision!`,
          topPlot: {
            title: 'BRANCH CURRENTS I₁, I₂, I₃ vs LEFT SOURCE V₁ (mA)',
            xMin: 0, xMax: 24, yMin: -60, yMax: 120, xLabel: 'Source V₁ (V)', yLabel: 'Current (mA)',
            curves: [
              { label: 'I₁ (mA)', color: '#38BDF8', pts: sample(0, 24, 50, x => ((x - solveVa(x)) / p.r1) * 1000) },
              { label: 'I₂ (mA)', color: '#FBBF24', pts: sample(0, 24, 50, x => ((p.v2 - solveVa(x)) / p.r2) * 1000) },
              { label: 'I₃ (mA)', color: '#34D399', pts: sample(0, 24, 50, x => (solveVa(x) / p.r3) * 1000) }
            ],
            dot: { x: p.v1, y: i3, color: '#34D399', label: `I₃=${i3.toFixed(0)}mA` }
          },
          botPlot: {
            title: 'CENTRAL NODE VOLTAGE V_A vs LEFT SOURCE V₁',
            xMin: 0, xMax: 24, yMin: 0, yMax: 20, xLabel: 'Source V₁ (V)', yLabel: 'V_A (V)',
            curves: [{ label: 'V_A (V)', color: '#A78BFA', pts: sample(0, 24, 50, x => solveVa(x)) }],
            dot: { x: p.v1, y: va, color: '#A78BFA', label: `${va.toFixed(2)}V` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('2-LOOP KIRCHHOFF NETWORK (NODE A)', 150, 22);
        // Two loops: Left (42..150), Right (150..258), top y=82, bottom y=230
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.6;
        ctx.strokeRect(42, 82, 216, 148);
        ctx.beginPath(); ctx.moveTo(150, 82); ctx.lineTo(150, 230); ctx.stroke();
        // Node A highlight
        ctx.fillStyle = '#A78BFA'; ctx.beginPath(); ctx.arc(150, 82, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`Node A: ${r.va.toFixed(2)}V`, 150, 68);
        // Sources V1, V2
        ctx.fillStyle = '#34D399'; ctx.fillText(`V₁=${p.v1}V`, 42, 160);
        ctx.fillStyle = '#FBBF24'; ctx.fillText(`V₂=${p.v2}V`, 258, 160);
        // Resistors
        const rBox = (x, y, txt) => {
          ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.8;
          ctx.fillRect(x - 22, y - 10, 44, 20); ctx.strokeRect(x - 22, y - 10, 44, 20);
          ctx.fillStyle = '#F8FAFC'; ctx.font = '700 8.8px JetBrains Mono, monospace'; ctx.fillText(txt, x, y + 3);
        };
        rBox(96, 82, `${p.r1}Ω`);
        rBox(204, 82, `${p.r2}Ω`);
        rBox(150, 156, `${p.r3}Ω`);
        // Animated directional charge dots for I1, I2, I3
        const dot1 = 48 + ((((r.i1 >= 0 ? 1 : -1) * t * (16 + Math.abs(r.i1) * 0.7)) % 92 + 92) % 92);
        const dot2 = 252 - ((((r.i2 >= 0 ? 1 : -1) * t * (16 + Math.abs(r.i2) * 0.7)) % 92 + 92) % 92);
        const dot3 = 92 + ((t * (16 + Math.abs(r.i3) * 0.7)) % 130);
        ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(dot1, 82, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = r.i2 < 0 ? '#FB7185' : '#FBBF24'; ctx.beginPath(); ctx.arc(dot2, 82, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.arc(150, dot3, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(`I₁=${r.i1.toFixed(1)}mA`, 96, 110);
        ctx.fillText(`I₂=${r.i2.toFixed(1)}mA`, 204, 110);
        ctx.fillText(`I₃=${r.i3.toFixed(1)}mA ↓`, 150, 248);
        gfx.drawGaugeBox(ctx, `KCL CHECK: I₁ + I₂ − I₃ = 0.00 mA`, `Node A = ${r.va.toFixed(2)} V | KVL Loop Sum = 0.00 V`, 0.95, r.rev ? '#FBBF24' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Engine Behind Every Circuit Simulator', title: 'How SPICE & LTspice Solve Million-Node Chips', body: 'Every modern EDA simulator translates schematics into a giant matrix of <strong>Kirchhoff Current Law (KCL)</strong> node equations—solving every voltage in microseconds!' },
        { kicker: 'Governing Physics', title: 'Conservation of Charge & Electrostatic Energy', body: 'KCL states charge cannot pile up at a wire junction (<em>&Sigma;I<sub>in</sub> = &Sigma;I<sub>out</sub></em>); KVL states climbing and descending potentials around any closed loop returns to zero net energy change!' },
        { kicker: 'Practical Battery Warning', title: 'Never Parallel Mismatched Batteries Directly', body: 'Connecting a 14 V battery directly across an 11 V battery drives huge reverse current limited only by tiny milliohm internal resistances—causing violent overheating!' }
      ]
    },

    /* BE04 - Sem 1 */
    {
      id: 'be04', sem: 1, pill: 'Color Code Lab', tag: 'Components', appTag: '4-Band Resistor Color Decoder & Tolerance Bounds',
      title: 'Resistor Color Code, Tolerance Band & Value Spread Lab',
      short: 'Dial the 4 colored bands of an axial resistor and decode its exact Ohms live! Inspect manufacturing min/max tolerance bands (±1% Metal Film vs ±10% Carbon) and circuit current spread.',
      subtitle: 'Master the universal electronics color code while seeing why precision ±1% metal-film resistors matter in instrumentation.',
      appLabel: 'Axial Resistor Color Body', schLabel: 'Tolerance Min/Max Spread',
      legend: [['Bands 1–2', 'Significant Digits'], ['Band 3', 'Decimal Multiplier (10ⁿ)'], ['Band 4', 'Tolerance (±1% to ±10%)']],
      formula: 'R = (10&middot;D<sub>1</sub> + D<sub>2</sub>) &times; 10<sup>M</sup> &nbsp;&plusmn;&nbsp; Tol%',
      theoryHint: 'E12 / E24 / E96 Standard Series · Metal Film vs Carbon Film · Worst-Case Circuit Analysis',
      params: [
        { k: 'd1', sym: 'Band1', label: '1st Digit Band (1–9)', min: 1, max: 9, step: 1, def: 4, unit: '' },
        { k: 'd2', sym: 'Band2', label: '2nd Digit Band (0–9)', min: 0, max: 9, step: 1, def: 7, unit: '' },
        { k: 'mul', sym: 'Mult', label: 'Multiplier Band (10ⁿ)', min: 0, max: 5, step: 1, def: 2, unit: '', fmt: v => `×10^${v}` },
        { k: 'tol', sym: 'Tol', label: 'Tolerance Band (±%)', min: 1, max: 3, step: 1, def: 2, unit: '', fmt: v => v === 1 ? '±1% (Brown)' : (v === 2 ? '±5% (Gold)' : '±10% (Silver)') },
        { k: 'vs', sym: 'V_s', label: 'Test Supply Voltage', min: 3, max: 15, step: 1, def: 5, unit: 'V' }
      ],
      presets: [
        { name: 'Classic 4.7 kΩ ±5% (Yel-Vio-Red)', vals: { d1: 4, d2: 7, mul: 2, tol: 2, vs: 5 } },
        { name: 'LED Standard 330 Ω ±5%', vals: { d1: 3, d2: 3, mul: 1, tol: 2, vs: 5 } },
        { name: 'Precision 10 kΩ ±1% Metal', vals: { d1: 1, d2: 0, mul: 3, tol: 1, vs: 5 } }
      ],
      compute(p) {
        const COLORS = [
          ['Black', '#111827'], ['Brown', '#78350F'], ['Red', '#DC2626'], ['Orange', '#EA580C'],
          ['Yellow', '#EAB308'], ['Green', '#16A34A'], ['Blue', '#2563EB'], ['Violet', '#7C3AED'],
          ['Grey', '#6B7280'], ['White', '#F8FAFC']
        ];
        const tolPct = p.tol === 1 ? 1 : (p.tol === 2 ? 5 : 10);
        const tolCol = p.tol === 1 ? ['Brown', '#78350F'] : (p.tol === 2 ? ['Gold', '#CA8A04'] : ['Silver', '#9CA3AF']);
        const rNom = (p.d1 * 10 + p.d2) * Math.pow(10, p.mul);
        const rMin = rNom * (1 - tolPct / 100);
        const rMax = rNom * (1 + tolPct / 100);
        const fmtR = (val) => val >= 1e6 ? (val / 1e6).toFixed(2) + ' MΩ' : (val >= 1e3 ? (val / 1e3).toFixed(2) + ' kΩ' : val.toFixed(0) + ' Ω');
        const iNom = (p.vs / rNom) * 1000;
        const iMax = (p.vs / rMin) * 1000;
        const iMin = (p.vs / rMax) * 1000;
        const sig = (tolPct / 100) / 2.5;
        return {
          COLORS, tolPct, tolCol, rNom, rMin, rMax, fmtR, iNom, iMin, iMax, sig,
          status: `${COLORS[p.d1][0]} – ${COLORS[p.d2][0]} – ${COLORS[p.mul][0]} – ${tolCol[0]} = ${fmtR(rNom)} ±${tolPct}%`,
          tone: tolPct === 1 ? 'good' : (tolPct === 5 ? 'blue' : 'amber'),
          metrics: [
            ['Nominal R', fmtR(rNom)],
            ['Min Bound', fmtR(rMin)],
            ['Max Bound', fmtR(rMax)],
            ['Test Current', iNom >= 1 ? iNom.toFixed(2) + ' mA' : (iNom * 1000).toFixed(1) + ' µA']
          ],
          liveEq: `(${p.d1}${p.d2}) × 10^${p.mul} = ${fmtR(rNom)} ±${tolPct}% → Range [${fmtR(rMin)}, ${fmtR(rMax)}]`,
          insight: `<strong>Decoded Band Sequence:</strong> <strong>${COLORS[p.d1][0]}(${p.d1}) · ${COLORS[p.d2][0]}(${p.d2}) · ${COLORS[p.mul][0]}(×10<sup>${p.mul}</sup>) · ${tolCol[0]}(±${tolPct}%)</strong>. Any factory part from this bin can legally measure between <strong>${fmtR(rMin)}</strong> and <strong>${fmtR(rMax)}</strong>!`,
          topPlot: {
            title: 'MANUFACTURING TOLERANCE BELL CURVE (RELATIVE TO R_NOM)',
            xMin: -12, xMax: 12, yMin: 0, yMax: 1.15, xLabel: 'Deviation from Nominal (%)', yLabel: 'Rel Density',
            shade: { x1: -tolPct, x2: tolPct, y1: 0, y2: 1.15, color: 'rgba(52,211,153,0.14)' },
            curves: [{ label: `±${tolPct}% Spec`, color: '#38BDF8', pts: sample(-12, 12, 80, d => Math.exp(-0.5 * Math.pow(d / (tolPct / 2.2), 2))) }],
            dot: { x: 0, y: 1.0, color: '#34D399', label: fmtR(rNom) }
          },
          botPlot: {
            title: `WORST-CASE CURRENT SPREAD AT ${p.vs} V ACROSS TOLERANCE`,
            xMin: -12, xMax: 12, yMin: iNom * 0.84, yMax: iNom * 1.18, xLabel: 'Resistor Error (%)', yLabel: 'Current (mA)',
            curves: [{ label: 'I(ΔR)', color: '#FBBF24', pts: sample(-tolPct, tolPct, 40, d => (p.vs / (rNom * (1 + d / 100))) * 1000) }],
            dot: { x: 0, y: iNom, color: '#34D399', label: `${iNom.toFixed(2)}mA` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('4-BAND AXIAL RESISTOR COLOR DECODER', 150, 22);
        // Leads
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(22, 146); ctx.lineTo(278, 146); ctx.stroke();
        // Ceramic body (blue for 1% metal film, tan for 5/10% carbon)
        const bodyFill = r.tolPct === 1 ? '#3B82F6' : '#D6B88C';
        const bodyStroke = r.tolPct === 1 ? '#93C5FD' : '#A68655';
        ctx.fillStyle = bodyFill; ctx.strokeStyle = bodyStroke; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(66, 112, 168, 68, 18); ctx.fill(); ctx.stroke();
        // 4 color bands
        const bands = [
          { x: 90, c: r.COLORS[p.d1][1], name: r.COLORS[p.d1][0], sub: String(p.d1) },
          { x: 122, c: r.COLORS[p.d2][1], name: r.COLORS[p.d2][0], sub: String(p.d2) },
          { x: 154, c: r.COLORS[p.mul][1], name: r.COLORS[p.mul][0], sub: `10^${p.mul}` },
          { x: 202, c: r.tolCol[1], name: r.tolCol[0], sub: `±${r.tolPct}%` }
        ];
        bands.forEach(b => {
          ctx.fillStyle = b.c; ctx.fillRect(b.x - 7, 113, 14, 66);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.strokeRect(b.x - 7, 113, 14, 66);
          ctx.fillStyle = '#E2E8F0'; ctx.font = '700 8.8px JetBrains Mono, monospace';
          ctx.fillText(b.sub, b.x, 202);
          ctx.fillStyle = '#94A3B8'; ctx.font = '600 8px Plus Jakarta Sans, sans-serif';
          ctx.fillText(b.name, b.x, 98);
        });
        ctx.fillStyle = '#F8FAFC'; ctx.font = '800 15px JetBrains Mono, monospace';
        ctx.fillText(`${r.fmtR(r.rNom)}  ±${r.tolPct}%`, 150, 250);
        gfx.drawGaugeBox(ctx, `VALID RANGE: ${r.fmtR(r.rMin)} — ${r.fmtR(r.rMax)}`, `${r.tolPct === 1 ? 'Blue Metal-Film Precision' : 'Tan Carbon-Film General Purpose'}`, 1 - r.tolPct / 15, '#34D399', 316);
      },
      theory: [
        { kicker: 'Bench Skill Every Engineer Needs', title: 'BB ROY of Great Britain Had a Very Good Wife', body: 'Black(0), Brown(1), Red(2), Orange(3), Yellow(4), Green(5), Blue(6), Violet(7), Grey(8), White(9)—memorizing this mnemonic lets you read any breadboard resistor in 2 seconds!' },
        { kicker: 'Why Blue vs Tan Bodies?', title: 'Carbon Film (±5%) vs Metal Film (±1%)', body: 'Tan carbon-film resistors are cheap for LEDs and pull-ups, while blue metal-film resistors have 5&times; tighter tolerance, far lower thermal noise, and low temperature drift for op-amp &amp; ADC dividers.' },
        { kicker: 'Design Standard', title: 'Why 4.7 kΩ & 330 Ω Exist Instead of 4.5 kΩ', body: 'IEC E12/E24 standard values are spaced logarithmically so tolerance bands overlap cleanly without gaps or wasted manufacturing bins!' }
      ]
    },

    /* BE05 - Sem 1 */
    {
      id: 'be05', sem: 1, pill: 'LED Resistor Lab', tag: 'Basic Diodes', appTag: 'LED Forward Voltage, Bandgap Color & Current Limiter',
      title: 'LED Current-Limiting Resistor & Color Bandgap Lab',
      short: 'Pick Red, Amber, Green, Blue, or White LEDs! Size the series resistor to hit a bright 15–20 mA glow without blowing up the LED junction above 30 mA.',
      subtitle: 'Connect semiconductor bandgap photon color (1.8 V Red to 3.3 V Blue/White) directly to load-line circuit sizing.',
      appLabel: 'Glowing LED & Load Line', schLabel: 'LED Bandgap Schematic',
      legend: [['V_f', 'LED Forward Voltage Drop'], ['I_LED', 'Safe Drive (5–25 mA)'], ['R_lim', 'Series Ballast Resistor']],
      formula: 'I<sub>LED</sub> = (V<sub>s</sub> &minus; V<sub>f</sub>) / R &nbsp;|&nbsp; R<sub>min</sub> = (V<sub>s</sub> &minus; V<sub>f</sub>) / I<sub>max</sub>',
      theoryHint: 'Arduino GPIO 20mA Pin Limit · Semiconductor Bandgap Color · Constant-Current LED Drivers',
      params: [
        { k: 'col', sym: 'LED', label: 'LED Color (1=Red..5=White)', min: 1, max: 5, step: 1, def: 1, unit: '', fmt: v => ['Red 1.8V', 'Amber 2.0V', 'Green 2.2V', 'Blue 3.2V', 'White 3.3V'][v - 1] },
        { k: 'vs', sym: 'V_s', label: 'Supply Voltage (V_s)', min: 2, max: 12, step: 0.5, def: 5, unit: 'V' },
        { k: 'r', sym: 'R', label: 'Series Resistor (R)', min: 20, max: 1000, step: 10, def: 220, unit: 'Ω' },
        { k: 'n', sym: 'N', label: 'LEDs in Series (N)', min: 1, max: 3, step: 1, def: 1, unit: 'LEDs' },
        { k: 'imax', sym: 'I_max', label: 'LED Max Rating (I_max)', min: 15, max: 40, step: 5, def: 25, unit: 'mA' }
      ],
      presets: [
        { name: 'Arduino 5V + Red LED (220Ω)', vals: { col: 1, vs: 5, r: 220, n: 1, imax: 25 } },
        { name: 'LED Burnout (No Resistor!)', vals: { col: 1, vs: 5, r: 30, n: 1, imax: 25 }, warn: true },
        { name: '12V Car Strip (3× Blue LEDs)', vals: { col: 4, vs: 12, r: 150, n: 3, imax: 25 } }
      ],
      compute(p) {
        const LEDS = [
          { name: 'Red (630nm)', vf: 1.8, hex: '#EF4444' },
          { name: 'Amber (590nm)', vf: 2.0, hex: '#F59E0B' },
          { name: 'Green (525nm)', vf: 2.2, hex: '#22C55E' },
          { name: 'Blue (465nm)', vf: 3.2, hex: '#3B82F6' },
          { name: 'White (Phosphor)', vf: 3.3, hex: '#F8FAFC' }
        ];
        const led = LEDS[p.col - 1];
        const vfTot = led.vf * p.n;
        const lit = p.vs > vfTot;
        const iMa = lit ? ((p.vs - vfTot) / p.r) * 1000 : 0;
        const burned = iMa > p.imax;
        const pLedMw = vfTot * iMa;
        const pResMw = (p.vs - vfTot) * (lit ? iMa : 0);
        const rRec = Math.max(10, Math.ceil(((p.vs - vfTot) / 0.015) / 10) * 10);
        return {
          led, vfTot, lit, iMa, burned, pLedMw, pResMw, rRec,
          status: burned ? `⚠ LED BURNOUT (${iMa.toFixed(0)} mA > ${p.imax} mA!)` : (!lit ? `OFF (V_s=${p.vs}V < ${vfTot.toFixed(1)}V Forward Threshold)` : `✓ Bright Glow (${iMa.toFixed(1)} mA)`),
          tone: burned ? 'warn' : (!lit ? 'amber' : 'good'),
          metrics: [
            ['LED Current', iMa.toFixed(1) + ' mA'],
            ['Total V_f Drop', vfTot.toFixed(1) + ' V'],
            ['Resistor Heat', Math.round(pResMw) + ' mW'],
            ['Rec R (15mA)', lit ? rRec + ' Ω' : 'Raise V_s']
          ],
          liveEq: `I_LED = (${p.vs}V − ${p.n}×${led.vf}V) / ${p.r}Ω = ${iMa.toFixed(1)} mA | Limit = ${p.imax} mA`,
          insight: burned
            ? `<strong>Thermal Pop!</strong> Because LEDs have a steep exponential I–V curve, a tiny ${p.r} Ω resistor floods <strong>${iMa.toFixed(1)} mA</strong> through the die! Raise R to at least <strong>${rRec} Ω</strong> for a safe 15 mA glow.`
            : (!lit ? `<strong>Below Bandgap Threshold!</strong> ${p.n}× ${led.name} LEDs need at least <strong>${vfTot.toFixed(1)} V</strong> before electrons can jump the semiconductor bandgap and emit photons!`
              : `<strong>Optimal Photon Emission:</strong> Each electron drops across the <strong>${led.vf} eV</strong> bandgap emitting ${led.name} light while resistor R safely absorbs ${Math.round(pResMw)} mW excess voltage!`),
          topPlot: {
            title: 'LED EXPONENTIAL I–V CURVE & RESISTOR LOAD-LINE INTERSECTION',
            xMin: 0, xMax: 12, yMin: 0, yMax: 50, xLabel: 'LED Voltage (V)', yLabel: 'Current (mA)',
            curves: [
              { label: 'LED I–V', color: led.hex, pts: sample(0, 12, 80, v => Math.min(50, 0.05 * Math.exp((v - vfTot + 0.55) * 9))) },
              { label: 'Load Line', color: '#38BDF8', pts: [[0, Math.min(50, (p.vs / p.r) * 1000)], [p.vs, 0]] }
            ],
            dot: { x: Math.min(p.vs, vfTot), y: Math.min(50, iMa), color: burned ? '#FB7185' : '#34D399', label: `${iMa.toFixed(1)}mA` }
          },
          botPlot: {
            title: 'LED CURRENT vs SERIES RESISTOR R (SAFE ZONE SHADED)',
            xMin: 20, xMax: 1000, yMin: 0, yMax: 60, xLabel: 'Resistor R (Ω)', yLabel: 'I_LED (mA)',
            shade: { x1: 20, x2: 1000, y1: 5, y2: p.imax, color: 'rgba(52,211,153,0.12)' },
            curves: [{ label: 'I_LED(R)', color: '#FBBF24', pts: sample(20, 1000, 60, rx => lit ? Math.min(60, ((p.vs - vfTot) / rx) * 1000) : 0) }],
            dot: { x: p.r, y: Math.min(60, iMa), color: burned ? '#FB7185' : '#34D399', label: `${p.r}Ω` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${r.led.name.toUpperCase()} LED DRIVER CIRCUIT`, 150, 22);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.6;
        ctx.strokeRect(52, 88, 196, 140);
        // Series resistor on top
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2;
        ctx.fillRect(114, 76, 72, 24); ctx.strokeRect(114, 76, 72, 24);
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.fillText(`${p.r} Ω`, 150, 92);
        // Glowing LED Dome on right branch
        const cx = 248, cy = 158;
        const bright = r.lit ? Math.min(1, r.iMa / 20) : 0;
        if (bright > 0.02) {
          const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, r.burned ? 56 : 16 + bright * 34);
          halo.addColorStop(0, r.burned ? '#FB7185' : r.led.hex);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = r.burned ? '#7F1D1D' : (r.lit ? r.led.hex : '#334155');
        ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`${p.n}× LED`, cx - 42, cy + 4);
        ctx.fillStyle = '#34D399'; ctx.fillText(`${p.vs}V`, 28, 160);
        // Animated photons shooting out of LED
        if (r.lit && !r.burned) {
          ctx.strokeStyle = r.led.hex; ctx.lineWidth = 1.8;
          for (let k = 0; k < 3; k++) {
            const ang = -0.6 + k * 0.45;
            const d0 = 20 + ((t * 32 + k * 9) % 18);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * d0, cy + Math.sin(ang) * d0);
            ctx.lineTo(cx + Math.cos(ang) * (d0 + 9), cy + Math.sin(ang) * (d0 + 9));
            ctx.stroke();
          }
        }
        gfx.drawGaugeBox(ctx, `I_LED = ${r.iMa.toFixed(1)} mA / ${p.imax} mA MAX`, `Bandgap Drop = ${r.vfTot.toFixed(1)} V | Efficiency = ${r.lit ? ((r.vfTot / p.vs) * 100).toFixed(0) : 0}%`, Math.min(1, r.iMa / p.imax), r.burned ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why You Can Never Wire an LED Straight to a Battery', title: 'LEDs Are Current-Controlled, Not Voltage-Controlled', body: 'Above its forward knee voltage (<em>V<sub>f</sub></em>), an LED behaves almost like a dead short—even 0.2 V extra supply voltage multiplies current 10&times; unless a series resistor or current driver limits it!' },
        { kicker: 'Quantum Physics in Your Pocket', title: 'Higher Photon Energy = Higher Forward Voltage', body: 'Red photons carry ~1.8 eV (<em>V<sub>f</sub> &approx; 1.8 V</em>), green ~2.2 eV, and blue ~3.2 eV—that is why Blue LEDs required a Nobel-Prize GaN breakthrough and cannot light on a single 1.5 V AA cell!' },
        { kicker: 'Efficiency Tip', title: 'Stack LEDs in Series for 12 V Systems', body: 'Putting 3 blue LEDs in series (9.6 V total) on a 12 V rail jumps efficiency from 27% to 80% because far less voltage is wasted as heat in the resistor!' }
      ]
    },

    /* BE06 - Sem 1 */
    {
      id: 'be06', sem: 1, pill: 'Capacitor Physics', tag: 'Passives', appTag: 'Parallel-Plate Capacitor, Dielectric & Breakdown',
      title: 'Parallel-Plate Capacitor, Dielectric & Electric Field Lab',
      short: 'Slide plates closer, insert Mica or High-K Ceramic dielectrics, and crank voltage! Watch capacitance jump, electric field lines intensify, and detect dielectric spark breakdown.',
      subtitle: 'Build physical intuition for C = ε₀ε_r A/d, electric field strength E = V/d, and stored electrostatic energy ½CV².',
      appLabel: 'Live E-Field & Polarized Dielectric', schLabel: 'Dielectric Breakdown Map',
      legend: [['C = εA/d', 'Plate Capacitance'], ['E = V/d', 'Internal Electric Field'], ['U = ½CV²', 'Stored Energy']],
      formula: 'C = &epsilon;<sub>0</sub>&epsilon;<sub>r</sub>A / d &nbsp;|&nbsp; Q = C&middot;V &nbsp;|&nbsp; E = V / d &nbsp;|&nbsp; U = &frac12;CV&sup2;',
      theoryHint: 'MLCC Ceramic Capacitors · Camera Flash Banks · EV DC-Link Film Capacitors',
      params: [
        { k: 'd', sym: 'd', label: 'Plate Separation (d)', min: 0.2, max: 5.0, step: 0.2, def: 1.0, unit: 'mm' },
        { k: 'er', sym: 'ε_r', label: 'Dielectric (1=Air..4=Ceramic)', min: 1, max: 4, step: 1, def: 3, unit: '', fmt: v => ['Air (ε=1)', 'Paper (ε=3.5)', 'Mica (ε=6)', 'Ceramic (ε=40)'][v - 1] },
        { k: 'v', sym: 'V', label: 'Applied Voltage (V)', min: 5, max: 500, step: 5, def: 100, unit: 'V' },
        { k: 'area', sym: 'A', label: 'Plate Area (A)', min: 10, max: 200, step: 10, def: 80, unit: 'cm²' },
        { k: 'npar', sym: 'N', label: 'Stacked Parallel Plates', min: 1, max: 10, step: 1, def: 2, unit: 'layers' }
      ],
      presets: [
        { name: 'Air Variable Tuning Cap', vals: { d: 1.0, er: 1, v: 100, area: 80, npar: 2 } },
        { name: 'High-K Multi-Layer MLCC', vals: { d: 0.4, er: 4, v: 50, area: 120, npar: 10 } },
        { name: 'Dielectric Arc Breakdown!', vals: { d: 0.2, er: 1, v: 500, area: 80, npar: 2 }, warn: true }
      ],
      compute(p) {
        const DIE = [
          { name: 'Air', er: 1.0, eMax: 3000, col: 'rgba(56,189,248,0.08)' },
          { name: 'Waxed Paper', er: 3.5, eMax: 14000, col: 'rgba(251,191,36,0.22)' },
          { name: 'Mica', er: 6.0, eMax: 60000, col: 'rgba(167,139,250,0.26)' },
          { name: 'Ceramic (BaTiO₃)', er: 40.0, eMax: 12000, col: 'rgba(52,211,153,0.28)' }
        ];
        const mat = DIE[p.er - 1];
        const eps0 = 8.854e-12;
        const evalCnf = (dmm) => (eps0 * mat.er * (p.area * 1e-4) * p.npar) / (dmm * 1e-3) * 1e9;
        const cNf = evalCnf(p.d);
        const eField = p.v / (p.d * 1e-3) / 1000; // kV/m
        const eMaxKvm = mat.eMax; // V/mm = kV/m
        const arc = eField * 1000 > eMaxKvm;
        const uUj = 0.5 * (cNf * 1e-9) * p.v * p.v * 1e6;
        const qUc = (cNf * 1e-9) * p.v * 1e6;
        return {
          mat, cNf, eField, eMaxKvm, arc, uUj, qUc, evalCnf,
          status: arc ? `⚡ DIELECTRIC BREAKDOWN SPARK (${(eField).toFixed(0)} > ${(eMaxKvm/1000).toFixed(0)} kV/mm!)` : `✓ Safe Field (${((eField * 1000 / eMaxKvm) * 100).toFixed(1)}% of Breakdown)`,
          tone: arc ? 'warn' : 'good',
          metrics: [
            ['Capacitance C', cNf.toFixed(2) + ' nF'],
            ['Charge Q', qUc.toFixed(3) + ' µC'],
            ['Energy ½CV²', uUj.toFixed(2) + ' µJ'],
            ['E-Field V/d', (p.v / p.d).toFixed(0) + ' V/mm']
          ],
          liveEq: `C = ${p.npar}×ε₀(${mat.er})(${p.area}cm²)/${p.d}mm = ${cNf.toFixed(2)} nF | E = ${(p.v/p.d).toFixed(0)} V/mm`,
          insight: arc
            ? `<strong>Insulation Punched Through!</strong> Electric field <strong>${(p.v/p.d).toFixed(0)} V/mm</strong> exceeds ${mat.name}'s breakdown strength (${eMaxKvm} V/mm)! Widen gap <strong>d</strong>, reduce V, or insert Mica/Paper!`
            : `<strong>Dipole Polarization Magic:</strong> Inserting <strong>${mat.name} (ε<sub>r</sub>=${mat.er})</strong> multiplies charge storage ${mat.er}&times; by aligning internal molecular dipoles to oppose the external field!`,
          topPlot: {
            title: 'CAPACITANCE C vs PLATE GAP d (HYPERBOLIC 1/d LAW)',
            xMin: 0.2, xMax: 5.0, yMin: 0, yMax: Math.max(10, evalCnf(0.25)), xLabel: 'Plate Gap d (mm)', yLabel: 'C (nF)',
            curves: [{ label: `${mat.name} C(d)`, color: '#38BDF8', pts: sample(0.2, 5.0, 60, x => Math.min(Math.max(10, evalCnf(0.25)), evalCnf(x))) }],
            dot: { x: p.d, y: Math.min(Math.max(10, evalCnf(0.25)), cNf), color: arc ? '#FB7185' : '#34D399', label: `${cNf.toFixed(1)}nF` }
          },
          botPlot: {
            title: 'STORED ELECTROSTATIC ENERGY U = ½CV² vs VOLTAGE',
            xMin: 0, xMax: 500, yMin: 0, yMax: Math.max(5, 0.5 * (cNf * 1e-9) * 500 * 500 * 1e6), xLabel: 'Voltage V (V)', yLabel: 'Energy (µJ)',
            curves: [{ label: 'U(V)', color: '#FBBF24', pts: sample(0, 500, 50, v => 0.5 * (cNf * 1e-9) * v * v * 1e6) }],
            dot: { x: p.v, y: uUj, color: arc ? '#FB7185' : '#34D399', label: `${uUj.toFixed(1)}µJ` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`PARALLEL-PLATE CAPACITOR (${r.mat.name.toUpperCase()})`, 150, 22);
        const gapPx = 28 + (p.d / 5.0) * 100;
        const wPx = 76 + (p.area / 200) * 116;
        const topY = 160 - gapPx / 2, botY = 160 + gapPx / 2;
        const x1 = 150 - wPx / 2;
        // Dielectric slab
        ctx.fillStyle = r.mat.col;
        ctx.fillRect(x1 + 4, topY + 6, wPx - 8, gapPx - 12);
        // E-field arrows
        const nArr = 7;
        for (let i = 0; i < nArr; i++) {
          const ax = x1 + 14 + (i * (wPx - 28)) / (nArr - 1);
          ctx.strokeStyle = r.arc ? '#FB7185' : 'rgba(56,189,248,0.65)';
          ctx.lineWidth = r.arc ? 2.2 : 1.4;
          ctx.beginPath(); ctx.moveTo(ax, topY + 8); ctx.lineTo(ax, botY - 8); ctx.stroke();
        }
        // Spark arc if breakdown!
        if (r.arc) {
          ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(150, topY + 6);
          for (let s = 1; s <= 5; s++) ctx.lineTo(150 + Math.sin(t * 40 + s * 4) * 14, topY + 6 + (gapPx - 12) * (s / 6));
          ctx.lineTo(150, botY - 6); ctx.stroke();
        }
        // Metal plates
        ctx.fillStyle = '#FB7185'; ctx.fillRect(x1, topY - 7, wPx, 10);
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(x1, botY - 3, wPx, 10);
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`+Q (+${p.v}V)`, 150, topY - 14);
        ctx.fillText(`−Q (0V) · ${p.npar} Layers`, 150, botY + 22);
        gfx.drawGaugeBox(ctx, `C = ${r.cNf.toFixed(2)} nF | FIELD = ${(p.v / p.d).toFixed(0)} V/mm`, `Breakdown Limit (${r.mat.name}): ${r.eMaxKvm} V/mm`, Math.min(1, (p.v / p.d) / r.eMaxKvm), r.arc ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Tiny SMD Capacitors Pack 100 µF', title: 'Hundreds of Stacked Micron-Thin Ceramic Layers', body: 'By shrinking dielectric thickness <em>d</em> to 2 &micro;m and stacking 200 interleaved layers of high-<em>&epsilon;<sub>r</sub></em> Barium Titanate ceramic, an MLCC grain stores massive capacitance!' },
        { kicker: 'Governing Physics', title: 'Voltage Rating = Safe Electric Field Limit', body: 'Every capacitor voltage stamp (e.g., 16 V, 50 V, 450 V) simply guarantees <em>V/d</em> stays safely below the dielectric breakdown threshold!' },
        { kicker: 'Safety Rule', title: 'Discharge High-Voltage Bulk Caps Before Touching', body: 'Because stored energy scales as <em>V&sup2;</em>, a 400 V power-supply capacitor holds a lethal shock minutes after unplugging—always include a bleed resistor!' }
      ]
    },

    /* BE07 - Sem 1 */
    {
      id: 'be07', sem: 1, pill: 'Inductor & Flux', tag: 'Passives', appTag: 'Solenoid Inductance, Magnetic Flux & Core Saturation',
      title: 'Inductor Solenoid, Magnetic Core & Saturation Knee Lab',
      short: 'Wind copper turns around Air, Ferrite, or Silicon Steel cores! Watch inductance jump as N² and see high DC current saturate the iron core—collapsing inductance abruptly.',
      subtitle: 'Visualize Faraday magnetic energy storage (½LI²), B–H core saturation, and why power inductors require an air gap.',
      appLabel: 'Solenoid Flux & Core Field', schLabel: 'B–H Core Saturation Curve',
      legend: [['L ∝ μ·N²', 'Coil Self-Inductance'], ['B (Tesla)', 'Core Magnetic Flux Density'], ['B_sat', 'Saturation Collapse Limit']],
      formula: 'L = &mu;<sub>0</sub>&mu;<sub>r</sub>N&sup2;A / l &nbsp;|&nbsp; B = &mu;<sub>0</sub>&mu;<sub>r</sub>(N&middot;I / l) &nbsp;|&nbsp; U = &frac12;LI&sup2;',
      theoryHint: 'SMPS Power Chokes · Relay Coils · EV Motor Stator Saturation',
      params: [
        { k: 'N', sym: 'N', label: 'Number of Turns (N)', min: 20, max: 300, step: 10, def: 100, unit: 'turns' },
        { k: 'cur', sym: 'I', label: 'DC Coil Current (I)', min: 0.2, max: 10.0, step: 0.2, def: 2.0, unit: 'A' },
        { k: 'core', sym: 'Core', label: 'Core (1=Air, 2=Ferrite, 3=Steel)', min: 1, max: 3, step: 1, def: 2, unit: '', fmt: v => ['Air (μ=1)', 'Ferrite (μ=400)', 'Steel (μ=1200)'][v - 1] },
        { k: 'len', sym: 'l', label: 'Coil Length (l)', min: 2, max: 12, step: 1, def: 5, unit: 'cm' },
        { k: 'area', sym: 'A', label: 'Core Area (A)', min: 0.5, max: 5.0, step: 0.5, def: 2.0, unit: 'cm²' }
      ],
      presets: [
        { name: 'Linear Ferrite Choke (2A)', vals: { N: 100, cur: 2.0, core: 2, len: 5, area: 2.0 } },
        { name: 'Core Saturated! (8A Spike)', vals: { N: 180, cur: 8.0, core: 2, len: 4, area: 2.0 }, warn: true },
        { name: 'RF Air-Core Coil (Never Sats)', vals: { N: 120, cur: 5.0, core: 1, len: 5, area: 2.0 } }
      ],
      compute(p) {
        const CORES = [
          { name: 'Air Core', mur: 1, bsat: 99, col: '#334155' },
          { name: 'MnZn Ferrite', mur: 400, bsat: 0.42, col: '#475569' },
          { name: 'Silicon Steel', mur: 1200, bsat: 1.55, col: '#64748B' }
        ];
        const c = CORES[p.core - 1];
        const mu0 = 4 * Math.PI * 1e-7;
        const lM = p.len * 1e-2, aM = p.area * 1e-4;
        const lUnsatMh = (mu0 * c.mur * p.N * p.N * aM / lM) * 1000;
        const evalB = (iVal) => {
          const H = (p.N * iVal) / lM;
          const bLin = mu0 * c.mur * H;
          return p.core === 1 ? bLin : c.bsat * Math.tanh(bLin / c.bsat);
        };
        const evalLeff = (iVal) => {
          const H = (p.N * iVal) / lM;
          const bLin = mu0 * c.mur * H;
          if (p.core === 1) return lUnsatMh;
          const sech = 1 / Math.cosh(bLin / c.bsat);
          return Math.max(lUnsatMh / c.mur, lUnsatMh * sech * sech);
        };
        const B = evalB(p.cur);
        const lEffMh = evalLeff(p.cur);
        const satRatio = p.core === 1 ? 0 : B / c.bsat;
        const sat = satRatio > 0.85;
        const energyMj = 0.5 * (lEffMh * 1e-3) * p.cur * p.cur * 1000;
        return {
          c, lUnsatMh, lEffMh, B, satRatio, sat, energyMj, evalB, evalLeff,
          status: sat ? `⚠ CORE SATURATED! L Dropped ${((1 - lEffMh / lUnsatMh) * 100).toFixed(0)}%` : `✓ Linear Magnetic Region (B = ${B.toFixed(3)} T)`,
          tone: sat ? 'warn' : 'good',
          metrics: [
            ['Effective L', lEffMh >= 1 ? lEffMh.toFixed(2) + ' mH' : (lEffMh * 1000).toFixed(1) + ' µH'],
            ['Flux Density B', B.toFixed(3) + ' T'],
            ['Core Sat %', p.core === 1 ? '0% (Air)' : (satRatio * 100).toFixed(0) + '%'],
            ['Energy ½LI²', energyMj.toFixed(2) + ' mJ']
          ],
          liveEq: `L_0=${lUnsatMh.toFixed(2)}mH → L_eff(${p.cur}A)=${lEffMh.toFixed(2)}mH | B=${B.toFixed(3)}T (B_sat=${p.core === 1 ? '∞' : c.bsat + 'T'})`,
          insight: sat
            ? `<strong>Magnetic Saturation Knee Hit!</strong> Nearly all magnetic domains in the ${c.name} are aligned—so incremental inductance collapsed to <strong>${lEffMh.toFixed(2)} mH</strong>! Reduce turns, enlarge core, or add an air gap!`
            : `<strong>Quadratic Turns Gain (N&sup2;):</strong> Doubling turns quadruples inductance—while magnetic flux density stays safely in the linear permeability region (<strong>B = ${B.toFixed(3)} T</strong>).`,
          topPlot: {
            title: 'CORE MAGNETIZATION B–I CURVE (SATURATION KNEE)',
            xMin: 0, xMax: 10, yMin: 0, yMax: p.core === 3 ? 1.8 : 0.6, xLabel: 'Coil Current I (A)', yLabel: 'Flux B (T)',
            curves: [{ label: `${c.name} B(I)`, color: '#38BDF8', pts: sample(0, 10, 60, i => evalB(i)) }],
            dot: { x: p.cur, y: Math.min(p.core === 3 ? 1.8 : 0.6, B), color: sat ? '#FB7185' : '#34D399', label: `${B.toFixed(2)}T` }
          },
          botPlot: {
            title: 'EFFECTIVE INDUCTANCE L(I) ROLL-OFF UNDER DC BIAS',
            xMin: 0, xMax: 10, yMin: 0, yMax: Math.max(0.1, lUnsatMh * 1.15), xLabel: 'DC Current I (A)', yLabel: 'L_eff (mH)',
            curves: [{ label: 'L_eff(I)', color: '#FBBF24', pts: sample(0, 10, 60, i => evalLeff(i)) }],
            dot: { x: p.cur, y: lEffMh, color: sat ? '#FB7185' : '#34D399', label: `${lEffMh.toFixed(2)}mH` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`SOLENOID COIL & ${r.c.name.toUpperCase()}`, 150, 22);
        // Magnetic flux loops around coil
        const nFlux = Math.max(2, Math.min(6, Math.round(2 + r.satRatio * 5)));
        for (let k = 1; k <= nFlux; k++) {
          ctx.strokeStyle = r.sat ? `rgba(251,113,133,${0.7 - k * 0.08})` : `rgba(56,189,248,${0.75 - k * 0.09})`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 4]);
          ctx.lineDashOffset = -t * (20 + p.cur * 8);
          ctx.beginPath(); ctx.ellipse(150, 152, 82 + k * 9, 26 + k * 14, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.setLineDash([]);
        // Core cylinder
        const cw = 90 + p.len * 8;
        ctx.fillStyle = r.c.col; ctx.strokeStyle = r.sat ? '#FB7185' : '#94A3B8'; ctx.lineWidth = 2;
        ctx.fillRect(150 - cw / 2, 134, cw, 36); ctx.strokeRect(150 - cw / 2, 134, cw, 36);
        // Copper windings
        const coils = Math.min(18, Math.max(5, Math.round(p.N / 16)));
        ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3.2;
        for (let i = 0; i < coils; i++) {
          const wx = (150 - cw / 2 + 10) + (i * (cw - 20)) / (coils - 1);
          ctx.beginPath(); ctx.ellipse(wx, 152, 4, 24, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        }
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`${p.N} Turns · I = ${p.cur.toFixed(1)} A`, 150, 256);
        gfx.drawGaugeBox(ctx, `L_eff = ${r.lEffMh.toFixed(2)} mH | B = ${r.B.toFixed(3)} T`, r.sat ? 'Core Saturated — Inductance Collapsed!' : `Stored Magnetic Energy = ${r.energyMj.toFixed(2)} mJ`, Math.min(1, r.satRatio), r.sat ? '#FB7185' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Power Inductors Have an Air Gap', title: 'Preventing Sudden Switching Transistor Short-Circuits', body: 'When a switching regulator inductor saturates, inductance drops 100&times; in microseconds—causing current to spike vertically and blow up the MOSFET! Cutting a tiny air gap stores energy in the gap instead.' },
        { kicker: 'Governing Physics', title: 'Inductors Oppose Any Change in Current (V = L dI/dt)', body: 'Just as a heavy flywheel resists sudden speed changes, an inductor stores momentum in its magnetic field—smoothing ripple current in power supplies and motors.' },
        { kicker: 'Frequency Rule', title: 'Ferrite for kHz Switching, Laminated Steel for 50 Hz', body: 'Solid iron cores suffer massive eddy-current heating at high frequencies, so 100 kHz SMPS converters always use high-resistivity Ferrite cores!' }
      ]
    },

    /* BE08 - Sem 1 */
    {
      id: 'be08', sem: 1, pill: 'AC Sine & RMS', tag: 'AC Basics', appTag: 'AC Sinusoids, True RMS Heating & Phasor Rotation',
      title: 'AC Sine Wave, True RMS vs. Peak & Phase Shift Lab',
      short: 'Compare Peak (V_p), Peak-to-Peak (V_pp), Average, and True RMS voltage with a live rotating phasor circle! See why 230 V mains actually peaks at 325 V every 10 ms.',
      subtitle: 'Build rock-solid intuition for frequency, period, phase lead/lag, and why True RMS equals equivalent DC heating power.',
      appLabel: 'Live Rotating Phasor Clock', schLabel: 'DC vs AC Heating Comparison',
      legend: [['V_p', 'Peak Amplitude'], ['V_rms = V_p/√2', 'Equivalent DC Heating'], ['φ', 'Phase Lead / Lag Angle']],
      formula: 'v(t) = V<sub>p</sub>sin(2&pi;ft + &phi;) + V<sub>DC</sub> &nbsp;|&nbsp; V<sub>rms</sub> = &radic;(V<sub>DC</sub>&sup2; + V<sub>p</sub>&sup2;/2)',
      theoryHint: '230V/50Hz & 120V/60Hz Mains · True-RMS Multimeters · Audio & AC Phasors',
      params: [
        { k: 'vp', sym: 'V_p', label: 'Peak Voltage (V_p)', min: 2, max: 350, step: 2, def: 325, unit: 'V' },
        { k: 'freq', sym: 'f', label: 'AC Frequency (f)', min: 10, max: 120, step: 5, def: 50, unit: 'Hz' },
        { k: 'phi', sym: 'φ', label: 'Phase Shift (φ)', min: -180, max: 180, step: 15, def: 60, unit: '°' },
        { k: 'vdc', sym: 'V_dc', label: 'DC Offset (V_DC)', min: 0, max: 100, step: 5, def: 0, unit: 'V' },
        { k: 'rl', sym: 'R_L', label: 'Heater Load (R_L)', min: 10, max: 500, step: 10, def: 100, unit: 'Ω' }
      ],
      presets: [
        { name: 'India/EU Mains (230V RMS, 50Hz)', vals: { vp: 325, freq: 50, phi: 0, vdc: 0, rl: 100 } },
        { name: 'US Mains (120V RMS, 60Hz)', vals: { vp: 170, freq: 60, phi: 90, vdc: 0, rl: 100 } },
        { name: 'Biased Sensor (10V + 5V DC)', vals: { vp: 10, freq: 50, phi: 45, vdc: 5, rl: 100 } }
      ],
      compute(p, t) {
        const vRms = Math.sqrt(p.vdc * p.vdc + 0.5 * p.vp * p.vp);
        const vpp = 2 * p.vp;
        const periodMs = 1000 / p.freq;
        const pAvgW = (vRms * vRms) / p.rl;
        const phiRad = (p.phi * Math.PI) / 180;
        const v1Now = p.vdc + p.vp * Math.sin(t * 2.4);
        const v2Now = p.vdc + p.vp * Math.sin(t * 2.4 + phiRad);
        return {
          vRms, vpp, periodMs, pAvgW, phiRad, v1Now, v2Now,
          status: `V_rms = ${vRms.toFixed(1)} V | Peak = ${p.vp} V | T = ${periodMs.toFixed(1)} ms`,
          tone: 'good',
          metrics: [
            ['True RMS', vRms.toFixed(1) + ' V'],
            ['Peak-to-Peak', vpp.toFixed(0) + ' Vpp'],
            ['Period (T)', periodMs.toFixed(1) + ' ms'],
            ['Heater Power', pAvgW.toFixed(0) + ' W']
          ],
          liveEq: `V_rms = √(${p.vdc}² + ${p.vp}²/2) = ${vRms.toFixed(1)} V | P_avg = V_rms²/R = ${pAvgW.toFixed(0)} W`,
          insight: `<strong>Why Mains Is Rated in RMS:</strong> An AC wave peaking at <strong>${p.vp} V</strong> delivers the exact same heat (<strong>${pAvgW.toFixed(0)} W</strong>) into a ${p.rl} Ω load as a steady <strong>${vRms.toFixed(1)} V DC</strong> battery—that is why capacitors on 230 V mains must be rated &ge; 400 V!`,
          topPlot: {
            title: 'REFERENCE WAVE vs PHASE-SHIFTED WAVE & RMS LEVEL',
            xMin: 0, xMax: 40, yMin: -p.vp - 20, yMax: p.vp + p.vdc + 25, xLabel: 'Time (ms)', yLabel: 'Volts (V)',
            curves: [
              { label: 'Ref v₁(t)', color: '#38BDF8', pts: sample(0, 40, 100, ms => p.vdc + p.vp * Math.sin(2 * Math.PI * p.freq * (ms / 1000) + t * 0.6)) },
              { label: `Shifted (${p.phi}°)`, color: '#FBBF24', pts: sample(0, 40, 100, ms => p.vdc + p.vp * Math.sin(2 * Math.PI * p.freq * (ms / 1000) + phiRad + t * 0.6)) },
              { label: 'V_rms', color: '#34D399', dash: [5, 4], pts: [[0, vRms], [40, vRms]] }
            ]
          },
          botPlot: {
            title: 'INSTANTANEOUS PULSATING POWER p(t) = v²(t)/R (AVERAGE = P_avg)',
            xMin: 0, xMax: 40, yMin: 0, yMax: Math.max(10, ((p.vp + p.vdc) ** 2 / p.rl) * 1.15), xLabel: 'Time (ms)', yLabel: 'Power (W)',
            curves: [
              { label: 'p(t)', color: '#A78BFA', pts: sample(0, 40, 90, ms => { const vv = p.vdc + p.vp * Math.sin(2 * Math.PI * p.freq * (ms / 1000) + t * 0.6); return (vv * vv) / p.rl; }) },
              { label: 'Avg Power', color: '#34D399', dash: [5, 4], pts: [[0, pAvgW], [40, pAvgW]] }
            ]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('LIVE ROTATING PHASOR VECTOR DIAGRAM', 150, 22);
        const cx = 150, cy = 160, rad = 88;
        ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, rad * 0.707, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - rad - 12, cy); ctx.lineTo(cx + rad + 12, cy);
        ctx.moveTo(cx, cy - rad - 12); ctx.lineTo(cx, cy + rad + 12); ctx.stroke();
        const a1 = -t * 1.8;
        const a2 = a1 - r.phiRad;
        // Phasor 1
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad); ctx.stroke();
        ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad, 5, 0, Math.PI * 2); ctx.fill();
        // Phasor 2
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad); ctx.stroke();
        ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#34D399'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(`Inner Ring = V_rms (${r.vRms.toFixed(0)}V)`, 150, 274);
        gfx.drawGaugeBox(ctx, `V_rms = ${r.vRms.toFixed(1)} V | V_peak = ${p.vp} V`, `Phase Separation φ = ${p.phi}° | f = ${p.freq} Hz`, 0.707, '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Cheap Multimeters Lie on Dimmer Circuits', title: 'Average-Responding vs True-RMS Meters', body: 'Cheap multimeters only measure peak or rectified average and multiply by 1.11—which fails completely on PWM motor drives or distorted waveforms. Always use a <strong>True-RMS</strong> meter on power electronics!' },
        { kicker: 'Governing Physics', title: 'Mean of Sin²(ωt) Is Exactly ½', body: 'Because instantaneous heating power <em>p(t) = V<sub>p</sub>&sup2;sin&sup2;(&omega;t)/R</em> oscillates symmetrically between 0 and <em>V<sub>p</sub>&sup2;/R</em>, its average equals <em>&frac12;V<sub>p</sub>&sup2;/R</em>—giving <em>V<sub>rms</sub> = V<sub>p</sub>/&radic;2</em>!' },
        { kicker: 'Insulation Safety Rule', title: 'Peak Voltage Punctures Insulation, RMS Heats Wires', body: 'On 230 V<sub>rms</sub> AC lines, the peak hits &plusmn;325 V twice every cycle—so diodes and capacitors must be rated for peak (400–600 V), while wire gauges are sized for RMS current!' }
      ]
    },

    /* BE09 - Sem 1 */
    {
      id: 'be09', sem: 1, pill: 'Transformer Lab', tag: 'Magnetics', appTag: 'Step-Up / Step-Down Transformer & Turns Ratio',
      title: 'Step-Up / Step-Down Transformer, Turns Ratio & Efficiency Lab',
      short: 'Wind primary (N_p) and secondary (N_s) coils onto a shared iron core! Watch voltage step down while current steps UP—keeping power balanced minus copper & core losses.',
      subtitle: 'See why electrical grids step up to 400 kV for transmission and step back down to 230 V / 12 V at your desk.',
      appLabel: 'Laminated Iron Core Flux Loop', schLabel: 'Reflected Impedance View',
      legend: [['V_s/V_p = N_s/N_p', 'Voltage Ratio'], ['I_s/I_p = N_p/N_s', 'Inverse Current Ratio'], ['η%', 'Transformer Efficiency']],
      formula: 'V<sub>s</sub>/V<sub>p</sub> = N<sub>s</sub>/N<sub>p</sub> = I<sub>p</sub>/I<sub>s</sub> &nbsp;|&nbsp; Z<sub>ref</sub> = (N<sub>p</sub>/N<sub>s</sub>)&sup2;R<sub>L</sub>',
      theoryHint: 'Power Grid Substations · 230V→12V Bench Adapters · Galvanic Medical Isolation',
      params: [
        { k: 'vp', sym: 'V_p', label: 'Primary Voltage (V_p)', min: 12, max: 240, step: 6, def: 240, unit: 'V' },
        { k: 'np', sym: 'N_p', label: 'Primary Turns (N_p)', min: 50, max: 1000, step: 50, def: 400, unit: 'turns' },
        { k: 'ns', sym: 'N_s', label: 'Secondary Turns (N_s)', min: 10, max: 1000, step: 10, def: 40, unit: 'turns' },
        { k: 'rl', sym: 'R_L', label: 'Secondary Load (R_L)', min: 4, max: 200, step: 4, def: 12, unit: 'Ω' },
        { k: 'rcu', sym: 'R_w', label: 'Winding Copper Loss R_w', min: 0.1, max: 5.0, step: 0.2, def: 0.5, unit: 'Ω' }
      ],
      presets: [
        { name: '240V → 24V Bench Step-Down', vals: { vp: 240, np: 400, ns: 40, rl: 12, rcu: 0.5 } },
        { name: '1:1 Medical Isolation', vals: { vp: 240, np: 400, ns: 400, rl: 120, rcu: 0.5 } },
        { name: '12V → 240V Inverter Step-Up', vals: { vp: 12, np: 50, ns: 1000, rl: 200, rcu: 0.5 } }
      ],
      compute(p, t) {
        const kRatio = p.ns / p.np;
        const vsIdeal = p.vp * kRatio;
        const isA = vsIdeal / (p.rl + p.rcu);
        const vsLoad = isA * p.rl;
        const ipA = isA * kRatio;
        const pOut = vsLoad * isA;
        const pCore = 0.015 * p.vp; // small iron hysteresis/eddy loss
        const pCu = isA * isA * p.rcu;
        const pIn = pOut + pCu + pCore;
        const eff = (pOut / Math.max(0.01, pIn)) * 100;
        const zRef = p.rl / (kRatio * kRatio);
        const kind = kRatio > 1.05 ? 'STEP-UP' : (kRatio < 0.95 ? 'STEP-DOWN' : '1:1 ISOLATION');
        return {
          kRatio, vsIdeal, vsLoad, isA, ipA, pOut, pIn, eff, zRef, kind,
          status: `${kind} (${p.np}:${p.ns}) | V_s = ${vsLoad.toFixed(1)} V | η = ${eff.toFixed(1)}%`,
          tone: eff < 78 ? 'warn' : 'good',
          metrics: [
            ['Secondary V_s', vsLoad.toFixed(1) + ' V'],
            ['Sec Current I_s', isA.toFixed(2) + ' A'],
            ['Pri Current I_p', ipA.toFixed(2) + ' A'],
            ['Efficiency η', eff.toFixed(1) + '%']
          ],
          liveEq: `Ratio N_s/N_p = ${kRatio.toFixed(2)} → V_s=${vsLoad.toFixed(1)}V, I_s=${isA.toFixed(2)}A, Z_ref=${zRef >= 1000 ? (zRef/1000).toFixed(1)+'kΩ' : zRef.toFixed(0)+'Ω'}`,
          insight: `<strong>Power Conservation Law:</strong> Stepping voltage ${kRatio < 1 ? 'down' : 'up'} by <strong>${kRatio < 1 ? (1/kRatio).toFixed(1)+'×' : kRatio.toFixed(1)+'×'}</strong> simultaneously multiplies secondary current by the exact inverse—delivering <strong>${pOut.toFixed(1)} W</strong> at <strong>${eff.toFixed(1)}%</strong> efficiency!`,
          topPlot: {
            title: 'PRIMARY vs SECONDARY LIVE AC WAVEFORMS (SCALED)',
            xMin: 0, xMax: 40, yMin: -Math.max(p.vp, vsLoad) * 1.15, yMax: Math.max(p.vp, vsLoad) * 1.15, xLabel: 'Time (ms)', yLabel: 'Volts (V)',
            curves: [
              { label: `Primary ${p.vp}V`, color: '#38BDF8', pts: sample(0, 40, 80, ms => p.vp * Math.sin(2 * Math.PI * 0.05 * ms + t * 1.4)) },
              { label: `Secondary ${vsLoad.toFixed(0)}V`, color: '#34D399', pts: sample(0, 40, 80, ms => vsLoad * Math.sin(2 * Math.PI * 0.05 * ms + t * 1.4)) }
            ]
          },
          botPlot: {
            title: 'TRANSFORMER EFFICIENCY η% vs LOAD RESISTANCE R_L',
            xMin: 4, xMax: 200, yMin: 50, yMax: 100, xLabel: 'Load R_L (Ω)', yLabel: 'Efficiency (%)',
            curves: [{ label: 'η(R_L)', color: '#FBBF24', pts: sample(4, 200, 50, rlx => {
              const i2 = vsIdeal / (rlx + p.rcu);
              const po = i2 * i2 * rlx;
              return (po / (po + i2 * i2 * p.rcu + pCore)) * 100;
            }) }],
            dot: { x: p.rl, y: eff, color: '#34D399', label: `${eff.toFixed(1)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${r.kind} IRON-CORE TRANSFORMER`, 150, 22);
        // Laminated square iron core frame
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 22;
        ctx.strokeRect(86, 78, 128, 146);
        // Animated magnetic flux circulating in core
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]); ctx.lineDashOffset = -Math.sin(t * 2.5) * 45;
        ctx.strokeRect(86, 78, 128, 146); ctx.setLineDash([]);
        // Primary coil (left leg)
        const nPVis = Math.max(4, Math.min(12, Math.round(p.np / 80)));
        ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3.2;
        for (let i = 0; i < nPVis; i++) {
          const y = 96 + (i * 110) / Math.max(1, nPVis - 1);
          ctx.beginPath(); ctx.moveTo(68, y); ctx.lineTo(104, y + 4); ctx.stroke();
        }
        // Secondary coil (right leg)
        const nSVis = Math.max(3, Math.min(12, Math.round(p.ns / 80)));
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3.2;
        for (let i = 0; i < nSVis; i++) {
          const y = 96 + (i * 110) / Math.max(1, nSVis - 1);
          ctx.beginPath(); ctx.moveTo(196, y); ctx.lineTo(232, y + 4); ctx.stroke();
        }
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`${p.vp}V`, 42, 146); ctx.fillText(`${r.ipA.toFixed(2)}A`, 42, 162);
        ctx.fillStyle = '#34D399';
        ctx.fillText(`${r.vsLoad.toFixed(1)}V`, 262, 146); ctx.fillText(`${r.isA.toFixed(2)}A`, 262, 162);
        gfx.drawGaugeBox(ctx, `OUT = ${r.pOut.toFixed(1)} W | η = ${r.eff.toFixed(1)}%`, `Turns ${p.np} : ${p.ns} | V_s = ${r.vsLoad.toFixed(1)} V`, r.eff / 100, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Our Electrical Grid Is AC (Not DC)', title: 'Nikola Tesla & George Westinghouse Won the War of Currents', body: 'By stepping generator voltage up to 400 kV, transmission line current drops 1000&times;—cutting <em>I&sup2;R</em> cable heat loss by a factor of one million! Transformers only work on changing AC flux.' },
        { kicker: 'Governing Physics', title: 'Faraday Mutual Induction (e = −N dΦ/dt)', body: 'Alternating primary current drives oscillating magnetic flux &Phi;(t) around the laminated silicon-steel core; both windings link the same flux, locking <em>V<sub>s</sub>/V<sub>p</sub> = N<sub>s</sub>/N<sub>p</sub></em>!' },
        { kicker: 'Why Core Plates Are Laminated', title: 'Breaking Eddy-Current Loops', body: 'Slicing the iron core into thin insulated sheets blocks circular eddy currents—pushing utility transformer efficiencies above 98%!' }
      ]
    },

    /* BE10 - Sem 2 */
    {
      id: 'be10', sem: 2, pill: 'Clipper & Clamper', tag: 'Diode Waveshaping', appTag: 'Diode Voltage Clipper & DC Level Clamper',
      title: 'Diode Clipper & DC Clamper Waveshaping Lab',
      short: 'Slice dangerous overvoltage peaks cleanly with a biased diode clipper, or shift an entire AC wave above 0 V with a capacitor-diode clamper! Inspect the live transfer curve.',
      subtitle: 'See how a single $0.05 diode protects expensive microcontroller ADC pins from overvoltage spikes and restores DC video baselines.',
      appLabel: 'Waveshaper Input→Output Stage', schLabel: 'V_out vs V_in Transfer Map',
      legend: [['V_clip = V_b+V_f', 'Clipping Ceiling'], ['Clamp Shift', 'DC Baseline Restoration'], ['ESD Clamp', 'MCU Input Protection']],
      formula: 'Clipper: V<sub>out</sub> = min(V<sub>in</sub>, V<sub>bias</sub> + V<sub>f</sub>) &nbsp;|&nbsp; Clamper: V<sub>out</sub> = V<sub>in</sub> + (V<sub>p</sub> &minus; V<sub>f</sub>)',
      theoryHint: 'MCU ESD Pin Protection Diodes · Guitar Fuzz Overdrive · TV DC Restorers',
      params: [
        { k: 'mode', sym: 'Mode', label: 'Circuit (1=Clip+, 2=Dual, 3=Clamp)', min: 1, max: 3, step: 1, def: 1, unit: '', fmt: v => v === 1 ? 'Pos Clipper' : (v === 2 ? 'Dual Limiter' : 'Pos Clamper') },
        { k: 'vp', sym: 'V_p', label: 'Input AC Peak (V_p)', min: 2, max: 12, step: 0.5, def: 8, unit: 'V' },
        { k: 'vb', sym: 'V_b', label: 'Bias Reference (V_bias)', min: 0, max: 6, step: 0.5, def: 2.5, unit: 'V' },
        { k: 'vf', sym: 'V_f', label: 'Diode Drop (Si 0.7 / Sch 0.3)', min: 0.3, max: 0.8, step: 0.1, def: 0.7, unit: 'V' },
        { k: 'freq', sym: 'f', label: 'Signal Frequency', min: 1, max: 10, step: 1, def: 2, unit: 'kHz' }
      ],
      presets: [
        { name: '3.3V MCU Overvoltage Clamp', vals: { mode: 1, vp: 8, vb: 2.6, vf: 0.7, freq: 2 } },
        { name: 'Guitar Fuzz Symmetric Clip', vals: { mode: 2, vp: 8, vb: 1.5, vf: 0.7, freq: 2 } },
        { name: 'Positive DC Clamper (+V_p)', vals: { mode: 3, vp: 6, vb: 0, vf: 0.7, freq: 2 } }
      ],
      compute(p, t) {
        const lim = p.vb + p.vf;
        const shape = (vin) => {
          if (p.mode === 1) return Math.min(vin, lim);
          if (p.mode === 2) return Math.max(-lim, Math.min(lim, vin));
          return vin + Math.max(0, p.vp - p.vf) + p.vb;
        };
        const vPeakOut = shape(p.vp);
        const vMinOut = shape(-p.vp);
        const clipped = p.mode !== 3 && p.vp > lim;
        const mName = p.mode === 1 ? 'Positive Clipper' : (p.mode === 2 ? 'Dual Limiter' : 'Positive Clamper');
        return {
          lim, shape, vPeakOut, vMinOut, clipped, mName,
          status: p.mode === 3 ? `✓ Clamped Upward: [${vMinOut.toFixed(1)}V .. +${vPeakOut.toFixed(1)}V]` : (clipped ? `✂ Clipping Active at ±${lim.toFixed(1)} V` : 'Pass-Through (Below Clipping Knee)'),
          tone: clipped ? 'amber' : 'good',
          metrics: [
            ['Output Peak +', vPeakOut.toFixed(2) + ' V'],
            ['Output Valley −', vMinOut.toFixed(2) + ' V'],
            ['Clip Threshold', lim.toFixed(2) + ' V'],
            ['DC Shift', p.mode === 3 ? '+' + (p.vp - p.vf + p.vb).toFixed(1) + ' V' : '0.0 V']
          ],
          liveEq: p.mode === 3 ? `V_out = V_in + ${(p.vp - p.vf + p.vb).toFixed(1)}V → Valley pinned at ${vMinOut.toFixed(2)}V` : `Clip Ceiling = V_b(${p.vb}) + V_f(${p.vf}) = ${lim.toFixed(2)} V`,
          insight: p.mode === 3
            ? `<strong>Capacitor DC Restoration:</strong> During the negative half-cycle the diode charges the series capacitor to <strong>${(p.vp - p.vf).toFixed(1)} V</strong>—lifting the entire AC signal cleanly above ground without changing its peak-to-peak height!`
            : `<strong>Peak Protection Slicing:</strong> Whenever input climbs above <strong>${lim.toFixed(2)} V</strong>, the forward-biased diode shunts excess current away—protecting downstream 3.3 V logic pins!`,
          topPlot: {
            title: `${mName.toUpperCase()} — INPUT vs SHAPED OUTPUT WAVEFORM`,
            xMin: 0, xMax: 1.0, yMin: -12, yMax: 16, xLabel: 'Time (ms)', yLabel: 'Volts (V)',
            curves: [
              { label: 'Input V_in', color: '#94A3B8', dash: [4, 4], pts: sample(0, 1.0, 100, x => p.vp * Math.sin(2 * Math.PI * p.freq * x + t * 1.2)) },
              { label: 'Output V_out', color: '#34D399', pts: sample(0, 1.0, 100, x => shape(p.vp * Math.sin(2 * Math.PI * p.freq * x + t * 1.2))) }
            ]
          },
          botPlot: {
            title: 'VOLTAGE TRANSFER CHARACTERISTIC (V_out vs V_in)',
            xMin: -12, xMax: 12, yMin: -12, yMax: 16, xLabel: 'V_in (V)', yLabel: 'V_out (V)',
            curves: [{ label: 'Transfer', color: '#38BDF8', pts: sample(-12, 12, 80, vin => shape(vin)) }],
            dot: { x: p.vp, y: vPeakOut, color: '#FBBF24', label: `(${p.vp},${vPeakOut.toFixed(1)})` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(r.mName.toUpperCase() + ' TOPOLOGY', 150, 22);
        // Clean schematic drawing
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(32, 118); ctx.lineTo(268, 118); ctx.moveTo(32, 226); ctx.lineTo(268, 226);
        ctx.moveTo(166, 118); ctx.lineTo(166, 226); ctx.stroke();
        // Series element (R for clipper, C for clamper)
        ctx.fillStyle = '#0D172B'; ctx.fillRect(72, 102, 56, 32);
        if (p.mode === 3) {
          ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(94, 102); ctx.lineTo(94, 134); ctx.moveTo(106, 102); ctx.lineTo(106, 134); ctx.stroke();
          ctx.fillStyle = '#38BDF8'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText('C_clamp', 100, 94);
        } else {
          ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2;
          ctx.fillRect(76, 106, 48, 24); ctx.strokeRect(76, 106, 48, 24);
          ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText('R_s', 100, 122);
        }
        // Shunt Diode symbol
        ctx.fillStyle = r.clipped || p.mode === 3 ? '#34D399' : '#94A3B8';
        ctx.beginPath();
        if (p.mode === 3) { ctx.moveTo(166, 152); ctx.lineTo(154, 174); ctx.lineTo(178, 174); }
        else { ctx.moveTo(166, 174); ctx.lineTo(154, 152); ctx.lineTo(178, 152); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`V_b=${p.vb}V`, 204, 198);
        ctx.fillStyle = '#38BDF8'; ctx.fillText(`V_in ±${p.vp}V`, 46, 176);
        ctx.fillStyle = '#34D399'; ctx.fillText(`V_out`, 254, 176);
        gfx.drawGaugeBox(ctx, `OUT SWING: ${r.vMinOut.toFixed(1)} V to +${r.vPeakOut.toFixed(1)} V`, `${r.mName} | Diode Knee = ${p.vf} V`, 0.72, '#34D399', 316);
      },
      theory: [
        { kicker: 'Inside Every Microcontroller Pin', title: 'Dual Schottky Clamp Diodes Save Chips from Static', body: 'Every GPIO pin on an Arduino, STM32, or aerospace ECU contains two internal clamp diodes tied to V<sub>CC</sub> and GND—shunting accidental 12 V surges safely away from delicate 5 nm gates!' },
        { kicker: 'Audio Engineering Classic', title: 'How Diode Clippers Create Rock Guitar Overdrive', body: 'Famous overdrive pedals simply place two anti-parallel diodes across an op-amp stage—softly clipping sine peaks into warm odd-harmonic overdrive!' },
        { kicker: 'Difference in One Sentence', title: 'Clippers Slice Shape; Clampers Shift DC Offset', body: 'Clippers use a series resistor and flatten peaks; clampers use a series capacitor to preserve full waveform shape while lifting or lowering its DC baseline!' }
      ]
    },

    /* BE11 - Sem 2 */
    {
      id: 'be11', sem: 2, pill: 'Half vs Full Rect', tag: 'Power Basics', appTag: 'Half-Wave vs Center-Tap Full-Wave Rectifier & PIV',
      title: 'Half-Wave vs. Center-Tap Full-Wave Rectifier & PIV Lab',
      short: 'Compare single-diode Half-Wave against 2-diode Center-Tap Full-Wave rectification! Watch DC average double, ripple factor plunge from 1.21 to 0.48, and inspect 2× PIV diode voltage stress.',
      subtitle: 'See why every serious DC power supply rejects half-wave rectification and why center-tap diodes need 2× reverse breakdown voltage.',
      appLabel: 'Half vs Center-Tap Stage', schLabel: 'PIV & Ripple Factor Metrics',
      legend: [['V_DC', 'Average DC Output'], ['γ = V_ac/V_dc', 'Ripple Factor'], ['PIV', 'Peak Inverse Voltage Stress']],
      formula: 'HW: V<sub>dc</sub> = V<sub>m</sub>/&pi; (&gamma;=1.21) &nbsp;|&nbsp; FW: V<sub>dc</sub> = 2V<sub>m</sub>/&pi; (&gamma;=0.48, PIV=2V<sub>m</sub>)',
      theoryHint: 'DC Efficiency (40.6% vs 81.2%) · Diode 1N4007 PIV Ratings · Ripple Frequency Doubling',
      params: [
        { k: 'mode', sym: 'Type', label: 'Rectifier (1=Half, 2=Center-Tap)', min: 1, max: 2, step: 1, def: 2, unit: '', fmt: v => v === 1 ? 'Half-Wave' : 'Center-Tap FW' },
        { k: 'vm', sym: 'V_m', label: 'Secondary Peak V_m (per half)', min: 5, max: 30, step: 1, def: 15, unit: 'V' },
        { k: 'rl', sym: 'R_L', label: 'Load Resistance (R_L)', min: 50, max: 1000, step: 25, def: 200, unit: 'Ω' },
        { k: 'vf', sym: 'V_f', label: 'Diode Forward Drop (V_f)', min: 0.3, max: 1.0, step: 0.1, def: 0.7, unit: 'V' },
        { k: 'f', sym: 'f', label: 'AC Mains Frequency', min: 50, max: 60, step: 10, def: 50, unit: 'Hz' }
      ],
      presets: [
        { name: 'Half-Wave (Heavy 121% Ripple)', vals: { mode: 1, vm: 15, rl: 200, vf: 0.7, f: 50 }, warn: true },
        { name: 'Center-Tap Full-Wave (81% Eff)', vals: { mode: 2, vm: 15, rl: 200, vf: 0.7, f: 50 } },
        { name: 'High-Voltage PIV Stress (30V)', vals: { mode: 2, vm: 30, rl: 500, vf: 0.7, f: 60 } }
      ],
      compute(p, t) {
        const fw = p.mode === 2;
        const vPeak = Math.max(0, p.vm - p.vf);
        const vDc = fw ? (2 * vPeak) / Math.PI : vPeak / Math.PI;
        const vRms = fw ? vPeak / Math.sqrt(2) : vPeak / 2;
        const gamma = Math.sqrt(Math.max(0, (vRms / Math.max(0.01, vDc)) ** 2 - 1));
        const effPct = (vDc * vDc) / Math.max(0.01, vRms * vRms) * 100;
        const piv = fw ? 2 * p.vm : p.vm;
        const fRip = fw ? 2 * p.f : p.f;
        const iDcMa = (vDc / p.rl) * 1000;
        return {
          fw, vPeak, vDc, vRms, gamma, effPct, piv, fRip, iDcMa,
          status: fw ? `✓ Full-Wave: η=${effPct.toFixed(1)}% | γ=${gamma.toFixed(2)} | PIV=${piv}V` : `⚠ Half-Wave: Only ${effPct.toFixed(1)}% Eff & 1.21 Ripple!`,
          tone: fw ? 'good' : 'amber',
          metrics: [
            ['Average V_DC', vDc.toFixed(2) + ' V'],
            ['Ripple Factor γ', gamma.toFixed(2)],
            ['Rectifier Eff', effPct.toFixed(1) + '%'],
            ['Diode PIV Stress', piv.toFixed(0) + ' V']
          ],
          liveEq: `${fw ? 'Full-Wave' : 'Half-Wave'}: V_dc=${vDc.toFixed(2)}V | f_ripple=${fRip}Hz | PIV=${piv}V`,
          insight: fw
            ? `<strong>Double DC Output & Double Ripple Frequency:</strong> Center-tap full-wave rectification jumps theoretical efficiency from 40.6% to <strong>81.2%</strong> and cuts ripple factor to <strong>0.48</strong>—just remember each diode must withstand <strong>2×V<sub>m</sub> = ${piv} V</strong> PIV!`
            : `<strong>Half the Energy Wasted:</strong> Half-wave rectification blocks every negative cycle—leaving huge dead gaps, a massive <strong>1.21 ripple factor</strong>, and poor 40.6% conversion efficiency!`,
          topPlot: {
            title: fw ? 'CENTER-TAP FULL-WAVE PULSATING DC (2× MAINS FREQ)' : 'HALF-WAVE RECTIFIED OUTPUT (NEGATIVE HALF BLOCKED)',
            xMin: 0, xMax: 40, yMin: -p.vm * 0.25, yMax: p.vm * 1.15, xLabel: 'Time (ms)', yLabel: 'V_out (V)',
            curves: [
              { label: 'V_out(t)', color: '#34D399', pts: sample(0, 40, 120, ms => {
                const s = p.vm * Math.sin(2 * Math.PI * (p.f / 1000) * ms + t * 1.2);
                return fw ? Math.max(0, Math.abs(s) - p.vf) : Math.max(0, s - p.vf);
              }) },
              { label: 'V_DC Avg', color: '#FBBF24', dash: [5, 4], pts: [[0, vDc], [40, vDc]] }
            ]
          },
          botPlot: {
            title: 'EFFICIENCY & RIPPLE COMPARISON: HALF-WAVE vs FULL-WAVE',
            xMin: 0, xMax: 30, yMin: 0, yMax: 22, xLabel: 'Peak Input V_m (V)', yLabel: 'V_DC Avg (V)',
            curves: [
              { label: 'Full-Wave V_DC', color: '#34D399', pts: sample(2, 30, 40, vm => Math.max(0, (2 * (vm - p.vf)) / Math.PI)) },
              { label: 'Half-Wave V_DC', color: '#FB7185', dash: [5, 4], pts: sample(2, 30, 40, vm => Math.max(0, (vm - p.vf) / Math.PI)) }
            ],
            dot: { x: p.vm, y: vDc, color: '#38BDF8', label: `${vDc.toFixed(1)}V` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(r.fw ? 'CENTER-TAP FULL-WAVE RECTIFIER' : 'SINGLE-DIODE HALF-WAVE RECTIFIER', 150, 22);
        const cyc = Math.sin(t * 2.5);
        const d1On = cyc > 0.08, d2On = r.fw && cyc < -0.08;
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.4;
        ctx.strokeRect(48, 84, 196, 136);
        if (r.fw) {
          ctx.beginPath(); ctx.moveTo(48, 152); ctx.lineTo(192, 152); ctx.stroke();
        }
        // D1 on top rail
        ctx.fillStyle = d1On ? '#34D399' : '#475569';
        ctx.beginPath(); ctx.moveTo(156, 84); ctx.lineTo(132, 72); ctx.lineTo(132, 96); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText(d1On ? 'D1 ON' : 'D1 OFF', 142, 64);
        // D2 on bottom rail if center-tap
        if (r.fw) {
          ctx.fillStyle = d2On ? '#38BDF8' : '#475569';
          ctx.beginPath(); ctx.moveTo(156, 220); ctx.lineTo(132, 208); ctx.lineTo(132, 232); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#E2E8F0'; ctx.fillText(d2On ? 'D2 ON' : 'D2 OFF', 142, 246);
        }
        // Load resistor on right
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2;
        ctx.fillRect(228, 126, 32, 52); ctx.strokeRect(228, 126, 32, 52);
        ctx.fillStyle = '#F8FAFC'; ctx.fillText(`${p.rl}Ω`, 244, 156);
        gfx.drawGaugeBox(ctx, `V_DC = ${r.vDc.toFixed(2)} V | EFF = ${r.effPct.toFixed(1)}%`, `Ripple Factor γ = ${r.gamma.toFixed(2)} | PIV = ${r.piv} V`, r.effPct / 100, r.fw ? '#34D399' : '#FBBF24', 316);
      },
      theory: [
        { kicker: 'Why Half-Wave Fails in Audio & Power', title: 'Transformer Core DC Saturation & 50 Hz Hum', body: 'Half-wave rectifiers pull asymmetric DC current through the transformer secondary—causing core saturation and loud 50/60 Hz hum. Full-wave rectifiers draw balanced symmetric cycles!' },
        { kicker: 'Governing Physics', title: 'Why Center-Tap Doubles PIV Stress to 2V_m', body: 'When D1 conducts, the entire top-to-bottom secondary span (<em>2V<sub>m</sub></em>) appears in reverse across blocking diode D2—requiring double the reverse voltage rating!' },
        { kicker: 'Efficiency Benchmark', title: '40.6% Half-Wave vs 81.2% Full-Wave', body: 'Without a smoothing capacitor, pulsating full-wave DC delivers 81.2% DC power efficiency—and adding a bulk electrolytic capacitor lifts it above 95%!' }
      ]
    },

    /* BE12 - Sem 2 */
    {
      id: 'be12', sem: 2, pill: 'BJT Switch Lab', tag: 'Transistors', appTag: 'NPN BJT Electronic Switch & Relay Driver',
      title: 'BJT as an Electronic Switch: Cut-Off, Active & Saturation Lab',
      short: 'Drive a 12 V relay/motor load from a tiny 3.3 V or 5 V microcontroller pin! Tune base resistor R_B to slam the NPN BJT cleanly into hard saturation (V_CE = 0.2 V) without overheating.',
      subtitle: 'Learn the #1 beginner transistor mistake: starving base current leaves the BJT half-on in the Active Zone burning huge I_C × V_CE heat!',
      appLabel: 'MCU→BJT Relay Driver Rig', schLabel: 'BJT Switching Load Line',
      legend: [['Cut-Off', 'Switch OPEN (I_C = 0)'], ['Active', 'Half-On Danger Heat!'], ['Saturation', 'Switch CLOSED (0.2V)']],
      formula: 'I<sub>B</sub> = (V<sub>BB</sub> &minus; 0.7)/R<sub>B</sub> &nbsp;|&nbsp; I<sub>C,sat</sub> = (V<sub>CC</sub> &minus; 0.2)/R<sub>C</sub> &nbsp;|&nbsp; Overdrive = &beta;I<sub>B</sub>/I<sub>C,sat</sub>',
      theoryHint: 'Arduino Relay Modules · Solenoid Drivers · Forced-Beta (β_forced = 10) Rule',
      params: [
        { k: 'vbb', sym: 'V_in', label: 'MCU Base Drive (V_in)', min: 0, max: 5, step: 0.2, def: 3.4, unit: 'V' },
        { k: 'rb', sym: 'R_B', label: 'Base Resistor (R_B)', min: 100, max: 20000, step: 200, def: 1000, unit: 'Ω' },
        { k: 'rc', sym: 'R_L', label: 'Load Coil Resistance (R_L)', min: 20, max: 500, step: 10, def: 100, unit: 'Ω' },
        { k: 'vcc', sym: 'V_CC', label: 'Load Supply (V_CC)', min: 5, max: 24, step: 1, def: 12, unit: 'V' },
        { k: 'beta', sym: 'β', label: 'Transistor Gain (h_FE / β)', min: 30, max: 250, step: 10, def: 100, unit: '' }
      ],
      presets: [
        { name: 'Hard Saturation (Cool Switch)', vals: { vbb: 3.4, rb: 1000, rc: 100, vcc: 12, beta: 100 } },
        { name: 'Half-On Active Overheat!', vals: { vbb: 3.4, rb: 10000, rc: 60, vcc: 12, beta: 100 }, warn: true },
        { name: 'Cut-Off (Switch OFF)', vals: { vbb: 0.2, rb: 1000, rc: 100, vcc: 12, beta: 100 } }
      ],
      compute(p) {
        const evalState = (rbVal) => {
          if (p.vbb <= 0.65) return { mode: 'CUT-OFF', ib: 0, ic: 0, vce: p.vcc, pBjt: 0, od: 0 };
          const ib = (p.vbb - 0.7) / rbVal; // A
          const icSat = (p.vcc - 0.2) / p.rc; // A
          const icTry = p.beta * ib;
          const sat = icTry >= icSat;
          const ic = sat ? icSat : icTry;
          const vce = sat ? 0.2 : Math.max(0.2, p.vcc - ic * p.rc);
          return { mode: sat ? 'SATURATION' : 'ACTIVE (HOT!)', ib, ic, vce, pBjt: vce * ic * 1000, od: icTry / Math.max(1e-6, icSat) };
        };
        const st = evalState(p.rb);
        const hot = st.mode.startsWith('ACTIVE') && st.pBjt > 180;
        const pLoadMw = (p.vcc - st.vce) * st.ic * 1000;
        return {
          ...st, hot, pLoadMw, evalState,
          status: st.mode === 'SATURATION' ? `✓ HARD SATURATION (V_CE=0.2V | Overdrive ${st.od.toFixed(1)}×)` : (st.mode === 'CUT-OFF' ? '○ CUT-OFF (Load OFF, 0 mW)' : `⚠ ACTIVE ZONE HEAT (${Math.round(st.pBjt)} mW Wasted in BJT!)`),
          tone: hot ? 'warn' : (st.mode === 'SATURATION' ? 'good' : 'blue'),
          metrics: [
            ['BJT Region', st.mode.split(' ')[0]],
            ['Load Current I_C', (st.ic * 1000).toFixed(1) + ' mA'],
            ['Switch Drop V_CE', st.vce.toFixed(2) + ' V'],
            ['BJT Heat P_Q', Math.round(st.pBjt) + ' mW']
          ],
          liveEq: `I_B=${(st.ib*1000).toFixed(2)}mA | I_C=${(st.ic*1000).toFixed(1)}mA | V_CE=${st.vce.toFixed(2)}V | P_BJT=${Math.round(st.pBjt)}mW`,
          insight: st.mode === 'SATURATION'
            ? `<strong>Textbook Cool Switch!</strong> Base overdrive (${st.od.toFixed(1)}&times;) slams V<sub>CE</sub> down to <strong>0.20 V</strong>—so the load receives <strong>${Math.round(pLoadMw)} mW</strong> while the transistor stays ice-cool at only <strong>${Math.round(st.pBjt)} mW</strong>!`
            : (st.mode === 'CUT-OFF' ? `<strong>Cut-Off (Open Switch):</strong> V<sub>in</sub> is below 0.7 V V<sub>BE</sub> turn-on threshold, so zero current flows and the load is completely OFF.`
              : `<strong>Half-On Thermal Trap!</strong> Base resistor R<sub>B</sub> = ${p.rb} Ω is too large—leaving the BJT stuck at V<sub>CE</sub> = ${st.vce.toFixed(1)} V burning <strong>${Math.round(st.pBjt)} mW</strong>! Lower R<sub>B</sub> to force saturation!`),
          topPlot: {
            title: 'BJT SWITCH DROP V_CE & HEAT vs BASE RESISTOR R_B',
            xMin: 100, xMax: 20000, yMin: 0, yMax: p.vcc + 2, xLabel: 'Base Resistor R_B (Ω)', yLabel: 'V_CE (V)',
            curves: [{ label: 'V_CE(R_B)', color: '#38BDF8', pts: sample(100, 20000, 80, rx => evalState(rx).vce) }],
            dot: { x: p.rb, y: st.vce, color: hot ? '#FB7185' : '#34D399', label: `${st.vce.toFixed(2)}V` }
          },
          botPlot: {
            title: 'TRANSISTOR THERMAL DISSIPATION P_Q = V_CE·I_C (mW)',
            xMin: 100, xMax: 20000, yMin: 0, yMax: Math.max(250, ((p.vcc * p.vcc) / (4 * p.rc)) * 1100), xLabel: 'Base Resistor R_B (Ω)', yLabel: 'BJT Heat (mW)',
            curves: [{ label: 'P_BJT (mW)', color: '#FB7185', pts: sample(100, 20000, 80, rx => evalState(rx).pBjt) }],
            dot: { x: p.rb, y: st.pBjt, color: hot ? '#FB7185' : '#34D399', label: `${Math.round(st.pBjt)}mW` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('NPN BJT RELAY / MOTOR SWITCH DRIVER', 150, 22);
        // Load coil on top collector branch
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(186, 54); ctx.lineTo(186, 146); ctx.moveTo(186, 186); ctx.lineTo(186, 246);
        ctx.moveTo(44, 166); ctx.lineTo(156, 166); ctx.stroke();
        // Load indicator (Relay / Lamp)
        const onFrac = r.ic / Math.max(1e-4, (p.vcc - 0.2) / p.rc);
        if (onFrac > 0.1) {
          const g = ctx.createRadialGradient(186, 98, 4, 186, 98, 36);
          g.addColorStop(0, `rgba(52,211,153,${onFrac * 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(186, 98, 36, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = onFrac > 0.8 ? '#34D399' : '#FBBF24'; ctx.lineWidth = 2.2;
        ctx.fillRect(156, 76, 60, 40); ctx.strokeRect(156, 76, 60, 40);
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(`LOAD ${p.rc}Ω`, 186, 100);
        // Base resistor
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
        ctx.fillRect(72, 155, 58, 22); ctx.strokeRect(72, 155, 58, 22);
        ctx.fillStyle = '#F8FAFC'; ctx.fillText(`${p.rb >= 1000 ? (p.rb/1000).toFixed(1)+'k' : p.rb}Ω`, 101, 170);
        // NPN Circle
        ctx.fillStyle = r.hot ? 'rgba(251,113,133,0.28)' : 'rgba(56,189,248,0.14)';
        ctx.strokeStyle = r.hot ? '#FB7185' : (r.mode === 'SATURATION' ? '#34D399' : '#94A3B8'); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(174, 166, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.fillText('NPN', 174, 170);
        ctx.fillStyle = '#38BDF8'; ctx.fillText(`${p.vbb}V`, 36, 152);
        ctx.fillStyle = '#FBBF24'; ctx.fillText(`+${p.vcc}V`, 186, 46);
        gfx.drawGaugeBox(ctx, `MODE: ${r.mode} | V_CE = ${r.vce.toFixed(2)} V`, `Load I_C = ${(r.ic * 1000).toFixed(1)} mA | BJT Heat = ${Math.round(r.pBjt)} mW`, onFrac, r.hot ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'How a 3.3 V Chip Switches a 24 V Industrial Valve', title: 'Small Base Current Controls 100× Larger Collector Load', body: 'A microcontroller pin can only source ~10 mA at 3.3 V—far too weak to pull a solenoid. An NPN BJT amplifies 3 mA base drive into 120 mA collector load current effortlessly!' },
        { kicker: 'Why Saturation Stays Cool', title: 'Zero Current (OFF) or Zero Voltage (ON) = Near-Zero Heat', body: 'Since <em>P = V<sub>CE</sub> &times; I<sub>C</sub></em>, both endpoints dissipate almost zero watts—maximum heat strikes right in the middle of the Active Region at <em>V<sub>CE</sub> = V<sub>CC</sub>/2</em>!' },
        { kicker: 'Golden Switching Rule', title: 'Use Forced Beta β_forced = 10 for Guaranteed Saturation', body: 'Never size R<sub>B</sub> using datasheet maximum &beta;=200—always supply <em>I<sub>B</sub> &approx; I<sub>C</sub>/10</em> so every part saturates hard even in freezing winter!' }
      ]
    },

    /* BE13 - Sem 2 */
    {
      id: 'be13', sem: 2, pill: 'Op-Amp Gain Lab', tag: 'Op-Amps', appTag: 'Inverting vs Non-Inverting Operational Amplifier',
      title: 'Inverting & Non-Inverting Op-Amp Gain & Rail Clipping Lab',
      short: 'Switch between Inverting (−R_f/R_in) and Non-Inverting (1 + R_f/R_in) configurations! Watch live 180° phase flip, virtual ground node balance, and power-rail saturation clipping.',
      subtitle: 'Master the two golden rules of ideal op-amps (zero input current, virtual short V+ ≈ V−) in one interactive bench.',
      appLabel: 'Op-Amp Feedback Stage', schLabel: 'Gain & Rail Saturation Curve',
      legend: [['A_v', 'Closed-Loop Voltage Gain'], ['V+ ≈ V−', 'Negative Feedback Virtual Short'], ['±V_sat', 'Supply Rail Clipping']],
      formula: 'Inv: A<sub>v</sub> = &minus;R<sub>f</sub>/R<sub>in</sub> &nbsp;|&nbsp; Non-Inv: A<sub>v</sub> = 1 + R<sub>f</sub>/R<sub>in</sub>',
      theoryHint: 'Microphone Pre-Amps · Thermocouple Amplifiers · Audio Mixers & Buffers',
      params: [
        { k: 'mode', sym: 'Cfg', label: 'Config (1=Invert, 2=Non-Invert)', min: 1, max: 2, step: 1, def: 1, unit: '', fmt: v => v === 1 ? 'Inverting (−Rf/Rin)' : 'Non-Inv (1+Rf/Rin)' },
        { k: 'rf', sym: 'R_f', label: 'Feedback Resistor (R_f)', min: 1, max: 100, step: 1, def: 47, unit: 'kΩ' },
        { k: 'rin', sym: 'R_in', label: 'Input Resistor (R_in)', min: 1, max: 50, step: 1, def: 10, unit: 'kΩ' },
        { k: 'vin', sym: 'V_in', label: 'Input Sine Peak (V_in)', min: 0.2, max: 5.0, step: 0.2, def: 1.6, unit: 'V' },
        { k: 'vrail', sym: '±V_s', label: 'Supply Rails (±V_rail)', min: 5, max: 18, step: 1, def: 12, unit: 'V' }
      ],
      presets: [
        { name: 'Clean −4.7× Inverting Amp', vals: { mode: 1, rf: 47, rin: 10, vin: 1.6, vrail: 12 } },
        { name: 'Rail Clipping Distortion!', vals: { mode: 1, rf: 80, rin: 5, vin: 2.0, vrail: 12 }, warn: true },
        { name: 'Non-Inverting +5.7× Buffer', vals: { mode: 2, rf: 47, rin: 10, vin: 1.6, vrail: 12 } }
      ],
      compute(p, t) {
        const isInv = p.mode === 1;
        const gain = isInv ? -(p.rf / p.rin) : (1 + p.rf / p.rin);
        const vSat = p.vrail - 1.2;
        const vIdealPeak = Math.abs(gain) * p.vin;
        const clipped = vIdealPeak > vSat;
        const vActualPeak = Math.min(vSat, vIdealPeak);
        const gainDb = 20 * Math.log10(Math.abs(gain));
        const evalOut = (vi) => Math.max(-vSat, Math.min(vSat, gain * vi));
        return {
          isInv, gain, vSat, vIdealPeak, vActualPeak, clipped, gainDb, evalOut,
          status: clipped ? `⚠ RAIL CLIPPING! (±${vSat.toFixed(1)}V Max — Lower Gain or Raise ±V_s)` : `✓ Clean Linear Gain A_v = ${gain >= 0 ? '+' : ''}${gain.toFixed(2)}× (${gainDb.toFixed(1)} dB)`,
          tone: clipped ? 'warn' : 'good',
          metrics: [
            ['Voltage Gain A_v', (gain >= 0 ? '+' : '') + gain.toFixed(2) + '×'],
            ['Gain (dB)', gainDb.toFixed(1) + ' dB'],
            ['Output Peak', vActualPeak.toFixed(2) + ' V'],
            ['Phase Shift', isInv ? '180° Inverted' : '0° In-Phase']
          ],
          liveEq: `${isInv ? 'A_v = −R_f/R_in' : 'A_v = 1 + R_f/R_in'} = ${gain.toFixed(2)}× | Ideal Peak = ${vIdealPeak.toFixed(1)}V vs Rail ±${vSat.toFixed(1)}V`,
          insight: clipped
            ? `<strong>Output Slammed into Power Rails!</strong> Ideal output (±${vIdealPeak.toFixed(1)} V) exceeds op-amp headroom (±${vSat.toFixed(1)} V), flattening peaks into distorted square-ish caps! Reduce R<sub>f</sub> or raise ±V<sub>rail</sub>.`
            : (isInv ? `<strong>Virtual Ground Magic:</strong> Negative feedback holds the inverting (−) pin locked at 0.00 V, forcing output to swing exactly <strong>180° out of phase</strong> by −${(p.rf / p.rin).toFixed(2)}×!`
              : `<strong>Ultra-High Input Impedance:</strong> Non-inverting input draws virtually zero current—making it ideal for delicate sensors while boosting voltage by <strong>+${gain.toFixed(2)}×</strong> in phase!`),
          topPlot: {
            title: isInv ? 'INVERTING OP-AMP: 180° PHASE FLIP & RAIL HEADROOM' : 'NON-INVERTING OP-AMP: IN-PHASE GAIN & HEADROOM',
            xMin: 0, xMax: 1.0, yMin: -p.vrail - 1, yMax: p.vrail + 1, xLabel: 'Time (ms)', yLabel: 'Volts (V)',
            curves: [
              { label: 'V_in', color: '#94A3B8', dash: [4, 4], pts: sample(0, 1.0, 90, x => p.vin * Math.sin(2 * Math.PI * 2 * x + t * 1.4)) },
              { label: 'V_out', color: clipped ? '#FB7185' : '#34D399', pts: sample(0, 1.0, 100, x => evalOut(p.vin * Math.sin(2 * Math.PI * 2 * x + t * 1.4))) },
              { label: '+V_sat', color: '#FBBF24', dash: [3, 4], pts: [[0, vSat], [1, vSat]] }
            ]
          },
          botPlot: {
            title: 'DC TRANSFER CURVE V_out vs V_in (LINEAR SLOPE → SATURATION)',
            xMin: -5, xMax: 5, yMin: -18, yMax: 18, xLabel: 'V_in (V)', yLabel: 'V_out (V)',
            curves: [{ label: `Slope ${gain.toFixed(1)}`, color: '#38BDF8', pts: sample(-5, 5, 80, vi => evalOut(vi)) }],
            dot: { x: p.vin, y: evalOut(p.vin), color: clipped ? '#FB7185' : '#34D399', label: `${evalOut(p.vin).toFixed(1)}V` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(r.isInv ? 'INVERTING OP-AMP (VIRTUAL GROUND)' : 'NON-INVERTING OP-AMP STAGE', 150, 22);
        // Feedback loop over top
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(100, 146); ctx.lineTo(100, 82); ctx.lineTo(234, 82); ctx.lineTo(234, 162);
        ctx.moveTo(38, 146); ctx.lineTo(136, 146);
        ctx.moveTo(106, 178); ctx.lineTo(136, 178);
        ctx.moveTo(212, 162); ctx.lineTo(266, 162); ctx.stroke();
        // R_f box
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
        ctx.fillRect(142, 70, 56, 24); ctx.strokeRect(142, 70, 56, 24);
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText(`Rf ${p.rf}k`, 170, 86);
        // R_in box
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2;
        ctx.fillRect(50, 134, 44, 24); ctx.strokeRect(50, 134, 44, 24);
        ctx.fillStyle = '#F8FAFC'; ctx.fillText(`${p.rin}k`, 72, 150);
        // Op-Amp Triangle
        ctx.fillStyle = '#13203B'; ctx.strokeStyle = r.clipped ? '#FB7185' : '#34D399'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(136, 126); ctx.lineTo(136, 198); ctx.lineTo(212, 162); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FB7185'; ctx.font = '800 13px JetBrains Mono, monospace'; ctx.fillText('−', 148, 151);
        ctx.fillStyle = '#34D399'; ctx.fillText('+', 148, 183);
        ctx.fillStyle = '#A78BFA'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(r.isInv ? 'V_in →' : 'GND', 34, 130);
        ctx.fillText(r.isInv ? 'GND' : 'V_in →', 86, 182);
        ctx.fillStyle = '#34D399'; ctx.fillText(`A_v = ${r.gain.toFixed(1)}×`, 170, 232);
        gfx.drawGaugeBox(ctx, `GAIN = ${r.gain.toFixed(2)}× (${r.gainDb.toFixed(1)} dB) | ±${p.vrail}V RAILS`, r.clipped ? 'Output Clipped at Supply Rail!' : `Headroom Margin: ${(r.vSat - r.vActualPeak).toFixed(1)} V`, Math.min(1, r.vActualPeak / r.vSat), r.clipped ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'The Two Golden Rules of Op-Amps', title: 'Zero Input Current + Virtual Short (V+ = V−)', body: 'Because an op-amp has enormous open-loop gain (~100,000&times;), negative feedback automatically drives the output until <em>V<sub>+</sub> &approx; V<sub>&minus;</sub></em>—letting you derive almost any analog circuit in two lines of algebra!' },
        { kicker: 'Why Resistors Set Gain, Not Transistor Beta', title: 'Precision Independent of Temperature & Silicon', body: 'Closed-loop gain depends strictly on the ratio <em>R<sub>f</sub>/R<sub>in</sub></em>—so two 1% resistors produce a rock-solid amplifier unaffected by temperature swings!' },
        { kicker: 'Unity-Gain Buffer Trick', title: 'Set R_f = 0 (Short) on Non-Inverting → Gain = +1.000', body: 'Wiring the output directly back to the (−) pin creates a voltage follower that isolates weak sensors from heavy loads with zero voltage drop!' }
      ]
    },

    /* BE14 - Sem 2 */
    {
      id: 'be14', sem: 2, pill: 'Schmitt Trigger', tag: 'Comparators', appTag: 'Comparator Noise Chatter vs Schmitt Hysteresis',
      title: 'Op-Amp Comparator & Schmitt Trigger Hysteresis Lab',
      short: 'Feed a noisy temperature sensor into a plain comparator and watch the relay chatter wildly! Then add positive-feedback hysteresis (V_UTP, V_LTP) to snap into a clean glitch-free digital pulse.',
      subtitle: 'Discover why positive feedback (hysteresis) is the secret weapon behind every clean thermostat, tachometer, and digital input buffer.',
      appLabel: 'Noisy Sensor → Clean Digital', schLabel: 'Hysteresis Transfer Loop',
      legend: [['V_UTP / V_LTP', 'Upper & Lower Trip Points'], ['ΔV_H', 'Hysteresis Noise Immunity Band'], ['Chatter', 'False Glitch Transitions']],
      formula: 'V<sub>UTP</sub> = +&beta;V<sub>sat</sub> &nbsp;|&nbsp; V<sub>LTP</sub> = &minus;&beta;V<sub>sat</sub> &nbsp;|&nbsp; &Delta;V<sub>H</sub> = 2(R<sub>1</sub>/(R<sub>1</sub>+R<sub>2</sub>))V<sub>sat</sub>',
      theoryHint: 'HVAC Thermostats · Hall-Effect Tachometers · 74HC14 Debouncing Buffers',
      params: [
        { k: 'hyst', sym: 'ΔV_H', label: 'Hysteresis Band (ΔV_H)', min: 0, max: 4.0, step: 0.2, def: 1.6, unit: 'V' },
        { k: 'noise', sym: 'V_n', label: 'Sensor Noise Level (V_n)', min: 0.0, max: 2.5, step: 0.1, def: 0.9, unit: 'Vpp' },
        { k: 'vref', sym: 'V_ref', label: 'Center Threshold (V_ref)', min: -2.0, max: 2.0, step: 0.2, def: 0.0, unit: 'V' },
        { k: 'vamp', sym: 'V_sig', label: 'Slow Signal Amplitude', min: 1.5, max: 5.0, step: 0.5, def: 3.5, unit: 'V' },
        { k: 'vout', sym: 'V_cc', label: 'Logic High Level (V_OH)', min: 3.3, max: 12.0, step: 0.5, def: 5.0, unit: 'V' }
      ],
      presets: [
        { name: 'Plain Comparator (Chatter!)', vals: { hyst: 0.0, noise: 1.0, vref: 0.0, vamp: 3.5, vout: 5.0 }, warn: true },
        { name: 'Clean Schmitt Trigger (1.6V)', vals: { hyst: 1.6, noise: 1.0, vref: 0.0, vamp: 3.5, vout: 5.0 } },
        { name: 'Heavy Industrial Noise (2.2V)', vals: { hyst: 2.8, noise: 2.2, vref: 0.0, vamp: 4.0, vout: 5.0 } }
      ],
      compute(p, t) {
        const utp = p.vref + p.hyst / 2;
        const ltp = p.vref - p.hyst / 2;
        const nPts = 240;
        const inPts = [], outPts = [];
        let state = 0, flips = 0;
        for (let i = 0; i <= nPts; i++) {
          const x = i / nPts;
          const sig = p.vamp * Math.sin(2 * Math.PI * 1.5 * x + t * 0.7)
            + (p.noise * 0.55) * Math.sin(2 * Math.PI * 29 * x + 1.1)
            + (p.noise * 0.45) * Math.cos(2 * Math.PI * 47 * x);
          inPts.push([x, sig]);
          const prev = state;
          if (sig >= utp) state = 1;
          else if (sig <= ltp) state = 0;
          if (i > 0 && state !== prev) flips++;
          outPts.push([x, state * p.vout]);
        }
        const chatter = flips > 3 || (p.hyst < p.noise * 0.5 && p.noise >= 0.3);
        const clean = !chatter;
        return {
          utp, ltp, inPts, outPts, flips, clean, chatter,
          status: chatter ? `⚠ RELAY CHATTER! (${flips} False Glitches — Increase ΔV_H!)` : `✓ Glitch-Free Clean Switching (${flips} Transitions)`,
          tone: chatter ? 'warn' : 'good',
          metrics: [
            ['Upper Trip UTP', utp.toFixed(2) + ' V'],
            ['Lower Trip LTP', ltp.toFixed(2) + ' V'],
            ['Noise Immunity', p.hyst.toFixed(2) + ' V'],
            ['Switch Edges', flips + (chatter ? ' ⚠' : ' ✓')]
          ],
          liveEq: `Deadband ΔV_H = ${p.hyst.toFixed(1)} V vs Noise ${p.noise.toFixed(1)} Vpp → ${flips} Output Transitions`,
          insight: chatter
            ? `<strong>Comparator Chatter Alert!</strong> With hysteresis ΔV<sub>H</sub> (${p.hyst.toFixed(1)} V) smaller than noise (${p.noise.toFixed(1)} V<sub>pp</sub>), the output fires <strong>${flips} false transitions</strong>—destroying mechanical relays and miscounting RPM pulses! Raise ΔV<sub>H</sub>!`
            : `<strong>Rock-Solid Hysteresis:</strong> Because the trigger turns ON at <strong>+${utp.toFixed(2)} V</strong> and refuses to turn OFF until falling below <strong>${ltp.toFixed(2)} V</strong>, sensor noise inside the band is completely ignored!`,
          topPlot: {
            title: 'NOISY ANALOG SENSOR vs UTP/LTP HYSTERESIS WINDOW',
            xMin: 0, xMax: 1.0, yMin: -6, yMax: 6, xLabel: 'Time (norm)', yLabel: 'Sensor (V)',
            shade: { x1: 0, x2: 1.0, y1: ltp, y2: utp, color: 'rgba(251,191,36,0.16)' },
            curves: [
              { label: 'Noisy Sensor', color: '#38BDF8', pts: inPts },
              { label: 'UTP', color: '#34D399', dash: [4, 4], pts: [[0, utp], [1, utp]] },
              { label: 'LTP', color: '#FB7185', dash: [4, 4], pts: [[0, ltp], [1, ltp]] }
            ]
          },
          botPlot: {
            title: chatter ? 'CHATTERING DIGITAL OUTPUT (GLITCH BURSTS!)' : 'CLEAN DIGITAL SQUARE WAVE OUTPUT',
            xMin: 0, xMax: 1.0, yMin: -0.5, yMax: p.vout + 1, xLabel: 'Time (norm)', yLabel: 'V_out (V)',
            curves: [{ label: 'Digital Out', color: chatter ? '#FB7185' : '#34D399', pts: outPts }]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SCHMITT TRIGGER HYSTERESIS LOOP', 150, 22);
        // Classic hysteresis loop graphic
        const cx = 150, cy = 158;
        ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(42, cy); ctx.lineTo(258, cy); ctx.moveTo(cx, 60); ctx.lineTo(cx, 250); ctx.stroke();
        const xU = cx + r.utp * 24, xL = cx + r.ltp * 24;
        const yH = cy - 68, yL = cy + 68;
        ctx.strokeStyle = r.chatter ? '#FB7185' : '#34D399'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(46, yL); ctx.lineTo(xU, yL); ctx.lineTo(xU, yH); ctx.lineTo(254, yH);
        ctx.moveTo(254, yH); ctx.lineTo(xL, yH); ctx.lineTo(xL, yL); ctx.lineTo(46, yL);
        ctx.stroke();
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`LTP=${r.ltp.toFixed(1)}V`, xL - 22, yL + 18);
        ctx.fillText(`UTP=${r.utp.toFixed(1)}V`, xU + 22, yH - 10);
        ctx.fillStyle = '#38BDF8'; ctx.fillText(`ΔV_H = ${p.hyst.toFixed(1)} V`, 150, 262);
        gfx.drawGaugeBox(ctx, r.chatter ? `CHATTER: ${r.flips} GLITCHES!` : `CLEAN HYSTERESIS (${r.flips} EDGES)`, `Deadband ${p.hyst.toFixed(1)} V vs Noise ${p.noise.toFixed(1)} Vpp`, r.chatter ? 0.25 : 0.95, r.chatter ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Your AC Thermostat Does Not Click Every Second', title: 'Positive Feedback Creates Intentional Memory', body: 'Your room AC turns ON at 25&deg;C and waits until 23.5&deg;C to turn OFF—that 1.5&deg;C hysteresis deadband saves the compressor motor from burning out by rapid short-cycling!' },
        { kicker: 'Governing Physics', title: 'Positive Feedback vs Negative Feedback', body: 'Feeding a fraction of output back to the <strong>non-inverting (+)</strong> input shifts the switching threshold upward when LOW and downward when HIGH—locking transitions decisively!' },
        { kicker: 'Digital Design Rule', title: 'Always Debounce Slow Analog or Button Edges with 74HC14', body: 'Feeding a slow noisy ramp into a standard digital gate causes rapid double-clocking and shoot-through current—always square it up with a Schmitt Trigger!' }
      ]
    },

    /* BE15 - Sem 2 */
    {
      id: 'be15', sem: 2, pill: 'Logic Gates Lab', tag: 'Digital Basics', appTag: 'Boolean Logic Gates, Truth Table & Timing',
      title: 'Digital Logic Gates, Boolean Algebra & Timing Waveform Lab',
      short: 'Test AND, OR, NAND, NOR, XOR, and XNOR gates! Toggle Inputs A & B, adjust logic voltage & propagation delay (t_pd), and watch live digital timing diagrams and noise margins.',
      subtitle: 'Connect Boolean truth tables directly to real CMOS voltage levels (0 V / 5 V), universal NAND/NOR building blocks, and gate propagation delay.',
      appLabel: 'Live Gate & LED Logic Probe', schLabel: 'CMOS Noise Margin Map',
      legend: [['A, B', 'Binary Logic Inputs (0 / 1)'], ['Y', 'Boolean Gate Output'], ['t_pd', 'Nanosecond Gate Delay']],
      formula: 'NAND = &not;(A&middot;B) &nbsp;|&nbsp; XOR = A&oplus;B &nbsp;|&nbsp; De Morgan: &not;(A&middot;B) = &not;A + &not;B',
      theoryHint: 'Universal NAND Flash Memory · Half-Adder XOR Circuits · CMOS Noise Immunity',
      params: [
        { k: 'gate', sym: 'Gate', label: 'Gate (1=AND 2=OR 3=NAND 4=NOR 5=XOR 6=XNOR)', min: 1, max: 6, step: 1, def: 3, unit: '', fmt: v => ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'][v - 1] },
        { k: 'a', sym: 'In A', label: 'Input A (0=LOW, 1=HIGH)', min: 0, max: 1, step: 1, def: 1, unit: '', fmt: v => v ? '1 (HIGH)' : '0 (LOW)' },
        { k: 'b', sym: 'In B', label: 'Input B (0=LOW, 1=HIGH)', min: 0, max: 1, step: 1, def: 0, unit: '', fmt: v => v ? '1 (HIGH)' : '0 (LOW)' },
        { k: 'vcc', sym: 'V_DD', label: 'CMOS Logic Supply (V_DD)', min: 1.8, max: 5.0, step: 0.2, def: 5.0, unit: 'V' },
        { k: 'tpd', sym: 't_pd', label: 'Propagation Delay (t_pd)', min: 2, max: 40, step: 2, def: 10, unit: 'ns' }
      ],
      presets: [
        { name: 'Universal NAND (1, 0 → 1)', vals: { gate: 3, a: 1, b: 0, vcc: 5.0, tpd: 10 } },
        { name: 'Binary Half-Adder XOR', vals: { gate: 5, a: 1, b: 1, vcc: 5.0, tpd: 8 } },
        { name: '3.3V Fast CMOS AND', vals: { gate: 1, a: 1, b: 1, vcc: 3.4, tpd: 4 } }
      ],
      compute(p) {
        const GATES = [
          { name: 'AND', expr: 'Y = A · B', fn: (a, b) => a & b },
          { name: 'OR', expr: 'Y = A + B', fn: (a, b) => a | b },
          { name: 'NAND', expr: 'Y = ¬(A · B)', fn: (a, b) => (a & b) ? 0 : 1 },
          { name: 'NOR', expr: 'Y = ¬(A + B)', fn: (a, b) => (a | b) ? 0 : 1 },
          { name: 'XOR', expr: 'Y = A ⊕ B', fn: (a, b) => a ^ b },
          { name: 'XNOR', expr: 'Y = ¬(A ⊕ B)', fn: (a, b) => (a ^ b) ? 0 : 1 }
        ];
        const g = GATES[p.gate - 1];
        const y = g.fn(p.a, p.b);
        const fMaxMhz = 1000 / (2 * p.tpd);
        const nmV = p.vcc * 0.30; // CMOS 30% noise margin
        // Generate 4-slot timing diagram (00, 01, 10, 11) with propagation delay shift
        const dFrac = (p.tpd / 40) * 0.14;
        const stepWave = (fn) => {
          const pts = [];
          for (let i = 0; i <= 160; i++) {
            const x = i / 160; // 0..1 -> 4 slots of 0.25
            pts.push([x, fn(x)]);
          }
          return pts;
        };
        const aOf = x => x >= 0.5 ? 1 : 0;
        const bOf = x => (x % 0.5) >= 0.25 ? 1 : 0;
        const yOf = x => {
          const xd = Math.max(0, x - dFrac);
          return g.fn(aOf(xd), bOf(xd));
        };
        return {
          g, y, fMaxMhz, nmV, aOf, bOf, yOf, stepWave,
          status: `${g.name}(${p.a}, ${p.b}) = ${y} (${y ? p.vcc.toFixed(1) + 'V HIGH' : '0.0V LOW'})`,
          tone: y ? 'good' : 'blue',
          metrics: [
            ['Output Y', y ? '1 (HIGH)' : '0 (LOW)'],
            ['Output Voltage', (y ? p.vcc : 0).toFixed(1) + ' V'],
            ['Noise Margin', nmV.toFixed(2) + ' V'],
            ['Max Toggle', fMaxMhz.toFixed(0) + ' MHz']
          ],
          liveEq: `${g.name}: ${g.expr} | Inputs (${p.a},${p.b}) → Y = ${y} | t_pd = ${p.tpd} ns`,
          insight: p.gate === 3 || p.gate === 4
            ? `<strong>Universal Logic Gate (${g.name}):</strong> Every processor, ALU, and memory chip on Earth can be built using <em>only</em> ${g.name} gates—which is why your SSD is called <strong>NAND Flash</strong>!`
            : (p.gate === 5 ? `<strong>Binary Addition Core (XOR):</strong> Output goes HIGH only when A and B differ—forming the exact Sum bit of every digital CPU adder and parity checker!`
              : `<strong>Clean CMOS Switching:</strong> Output snaps rail-to-rail (0 V or ${p.vcc.toFixed(1)} V) after a <strong>${p.tpd} ns</strong> transistor switching delay with ±${nmV.toFixed(2)} V noise immunity!`),
          topPlot: {
            title: 'DIGITAL TIMING DIAGRAM — INPUTS A (TOP) & B (BOTTOM)',
            xMin: 0, xMax: 1.0, yMin: -0.2, yMax: 2.6, xLabel: 'Cycle (00 → 01 → 10 → 11)', yLabel: 'Logic',
            curves: [
              { label: 'Input A', color: '#38BDF8', pts: stepWave(x => 1.4 + aOf(x) * 0.9) },
              { label: 'Input B', color: '#FBBF24', pts: stepWave(x => 0.1 + bOf(x) * 0.9) }
            ]
          },
          botPlot: {
            title: `${g.name} GATE OUTPUT Y(t) WITH ${p.tpd} ns PROPAGATION DELAY`,
            xMin: 0, xMax: 1.0, yMin: -0.3, yMax: p.vcc + 0.8, xLabel: 'Time (4 Truth-Table States)', yLabel: 'V_out (V)',
            curves: [{ label: `${g.name} Out`, color: '#34D399', pts: stepWave(x => yOf(x) * p.vcc) }]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${r.g.name} LOGIC GATE & TRUTH TABLE`, 150, 22);
        // Input wires A & B
        ctx.strokeStyle = p.a ? '#34D399' : '#64748B'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(36, 98); ctx.lineTo(106, 98); ctx.stroke();
        ctx.strokeStyle = p.b ? '#34D399' : '#64748B';
        ctx.beginPath(); ctx.moveTo(36, 138); ctx.lineTo(106, 138); ctx.stroke();
        // Gate box
        ctx.fillStyle = '#13203B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(106, 78, 86, 80, [8, 36, 36, 8]); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '800 14px JetBrains Mono, monospace'; ctx.fillText(r.g.name, 148, 123);
        // Inversion bubble for NAND/NOR/XNOR
        if ([3, 4, 6].includes(p.gate)) {
          ctx.fillStyle = '#0D172B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(198, 118, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        // Output wire & glowing LED
        ctx.strokeStyle = r.y ? '#34D399' : '#64748B'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(204, 118); ctx.lineTo(246, 118); ctx.stroke();
        if (r.y) {
          const g = ctx.createRadialGradient(258, 118, 3, 258, 118, 28);
          g.addColorStop(0, 'rgba(52,211,153,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(258, 118, 28, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = r.y ? '#34D399' : '#334155'; ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(258, 118, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`A=${p.a}`, 44, 88); ctx.fillText(`B=${p.b}`, 44, 156); ctx.fillText(`Y=${r.y}`, 258, 144);
        // Compact Truth Table below gate
        const rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText('A   B  →  Y', 150, 186);
        rows.forEach(([ra, rb], idx) => {
          const active = ra === p.a && rb === p.b;
          const ry = 204 + idx * 20;
          if (active) { ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(88, ry - 12, 124, 16); }
          ctx.fillStyle = active ? '#34D399' : '#CBD5E1';
          ctx.fillText(`${ra}   ${rb}  →  ${r.g.fn(ra, rb)}`, 150, ry);
        });
        gfx.drawGaugeBox(ctx, `${r.g.expr} | OUTPUT = ${r.y} (${(r.y * p.vcc).toFixed(1)} V)`, `t_pd = ${p.tpd} ns | Max Freq ≈ ${r.fMaxMhz.toFixed(0)} MHz`, r.y ? 1 : 0.08, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Digital Beats Analog for Computing', title: 'Immense Noise Margins Restore Clean 0s & 1s at Every Stage', body: 'Even if 1.2 V of interference hits a 5 V CMOS wire, the next logic gate snaps it back to a pristine 0.00 V or 5.00 V—allowing billions of gates to cascade with zero drift!' },
        { kicker: 'Governing Algebra', title: 'De Morgan & Universal NAND/NOR Gates', body: 'Every modern chip foundry optimizes tiny 4-transistor CMOS NAND gates because <em>NOT, AND, OR, XOR</em> can all be constructed strictly from NAND building blocks!' },
        { kicker: 'Speed Limit', title: 'Propagation Delay Sets CPU Clock Ceiling', body: 'Every transistor gate takes picoseconds/nanoseconds (<em>t<sub>pd</sub></em>) to charge stray wire capacitance—critical path sum of <em>t<sub>pd</sub></em> determines maximum GHz clock speed!' }
      ]
    },

    /* BE16 - Sem 2 */
    {
      id: 'be16', sem: 2, pill: '555 Timer IC', tag: 'Oscillators', appTag: 'NE555 Astable Multivibrator & PWM Clock Generator',
      title: '555 Timer Astable Oscillator, Duty Cycle & Sawtooth Lab',
      short: 'Tune R_A, R_B, and timing capacitor C on the legendary NE555 IC! Watch the capacitor bounce between ⅓V_CC and ⅔V_CC while driving a live blinking LED & square-wave clock.',
      subtitle: 'Understand the world’s best-selling integrated circuit (>1 billion made/year)—connecting RC charging directly to comparator flip-flops.',
      appLabel: 'NE555 8-Pin DIP & Blinking LED', schLabel: '⅓–⅔ V_CC Trigger Waveforms',
      legend: [['V_C(t)', 'Capacitor Bounce (⅓–⅔ V_CC)'], ['f = 1.44/((Ra+2Rb)C)', 'Clock Frequency'], ['Duty %', 'High-Time Fraction']],
      formula: 'f = 1.44 / [(R<sub>A</sub> + 2R<sub>B</sub>)C] &nbsp;|&nbsp; Duty = (R<sub>A</sub> + R<sub>B</sub>) / (R<sub>A</sub> + 2R<sub>B</sub>)',
      theoryHint: 'PWM Dimming & Servo Pulses · LED Flashers · Audio Tone & Watchdog Timers',
      params: [
        { k: 'ra', sym: 'R_A', label: 'Upper Resistor (R_A)', min: 1, max: 100, step: 1, def: 10, unit: 'kΩ' },
        { k: 'rb', sym: 'R_B', label: 'Middle Resistor (R_B)', min: 1, max: 100, step: 1, def: 47, unit: 'kΩ' },
        { k: 'c', sym: 'C', label: 'Timing Capacitor (C)', min: 1, max: 100, step: 1, def: 10, unit: 'µF' },
        { k: 'vcc', sym: 'V_CC', label: 'Supply Voltage (V_CC)', min: 5, max: 15, step: 1, def: 9, unit: 'V' },
        { k: 'bypass', sym: 'Diode', label: 'Bypass Diode (0=Std, 1=<50% PWM)', min: 0, max: 1, step: 1, def: 0, unit: '', fmt: v => v ? 'ON (Full PWM)' : 'OFF (Classic)' }
      ],
      presets: [
        { name: 'Classic ~1.4 Hz LED Flasher', vals: { ra: 10, rb: 47, c: 10, vcc: 9, bypass: 0 } },
        { name: 'Near 50% Square Clock', vals: { ra: 2, rb: 50, c: 5, vcc: 5, bypass: 0 } },
        { name: '25% Duty PWM (Bypass Diode)', vals: { ra: 15, rb: 45, c: 10, vcc: 9, bypass: 1 } }
      ],
      compute(p, t) {
        const raO = p.ra * 1000, rbO = p.rb * 1000, cF = p.c * 1e-6;
        const tHigh = p.bypass ? 0.693 * raO * cF : 0.693 * (raO + rbO) * cF;
        const tLow = 0.693 * rbO * cF;
        const T = tHigh + tLow;
        const freq = 1 / T;
        const duty = (tHigh / T) * 100;
        const vLo = p.vcc / 3, vHi = (2 * p.vcc) / 3;
        const phase = ((t * Math.min(2.8, Math.max(0.35, freq * 0.45))) % 1 + 1) % 1;
        const dFrac = duty / 100;
        const outHigh = phase < dFrac;
        const evalVc = (ph) => {
          const pp = ((ph % 1) + 1) % 1;
          if (pp < dFrac) {
            const u = pp / Math.max(0.01, dFrac);
            return vLo + (vHi - vLo) * (1 - Math.exp(-u * 1.1)) / (1 - Math.exp(-1.1));
          }
          const u = (pp - dFrac) / Math.max(0.01, 1 - dFrac);
          return vHi - (vHi - vLo) * (1 - Math.exp(-u * 1.1)) / (1 - Math.exp(-1.1));
        };
        const vcNow = evalVc(phase);
        return {
          tHigh, tLow, T, freq, duty, vLo, vHi, outHigh, vcNow, evalVc, dFrac,
          status: `f = ${freq >= 100 ? freq.toFixed(0) : freq.toFixed(2)} Hz | Duty = ${duty.toFixed(1)}% | Output ${outHigh ? 'HIGH' : 'LOW'}`,
          tone: 'good',
          metrics: [
            ['Frequency (f)', freq >= 100 ? freq.toFixed(0) + ' Hz' : freq.toFixed(2) + ' Hz'],
            ['Duty Cycle', duty.toFixed(1) + '%'],
            ['High Time t_H', (tHigh * 1000).toFixed(0) + ' ms'],
            ['Low Time t_L', (tLow * 1000).toFixed(0) + ' ms']
          ],
          liveEq: `T = ${(T*1000).toFixed(0)} ms (t_H=${(tHigh*1000).toFixed(0)}ms, t_L=${(tLow*1000).toFixed(0)}ms) | V_C bounces [${vLo.toFixed(1)}V .. ${vHi.toFixed(1)}V]`,
          insight: `<strong>Why Frequency Is Independent of V<sub>CC</sub>:</strong> Inside the 555 IC, three equal 5 k&Omega; resistors set thresholds at exactly <strong>&frac13;V<sub>CC</sub> (${vLo.toFixed(1)} V)</strong> and <strong>&frac23;V<sub>CC</sub> (${vHi.toFixed(1)} V)</strong>—so battery sag barely shifts timing at all!`,
          topPlot: {
            title: 'CAPACITOR SAWTOOTH V_C(t) BOUNCING BETWEEN ⅓V_CC & ⅔V_CC',
            xMin: 0, xMax: 2.0, yMin: 0, yMax: p.vcc + 1, xLabel: 'Cycles (T)', yLabel: 'V_C (V)',
            curves: [
              { label: 'V_C(t)', color: '#38BDF8', pts: sample(0, 2.0, 120, x => evalVc(x + t * 0.25)) },
              { label: '⅔ V_CC', color: '#FBBF24', dash: [4, 4], pts: [[0, vHi], [2, vHi]] },
              { label: '⅓ V_CC', color: '#FB7185', dash: [4, 4], pts: [[0, vLo], [2, vLo]] }
            ]
          },
          botPlot: {
            title: `PIN 3 SQUARE-WAVE OUTPUT (${duty.toFixed(1)}% DUTY CYCLE)`,
            xMin: 0, xMax: 2.0, yMin: -0.5, yMax: p.vcc + 1, xLabel: 'Cycles (T)', yLabel: 'Pin 3 (V)',
            curves: [{ label: 'Out Pin 3', color: '#34D399', pts: sample(0, 2.0, 140, x => (((x + t * 0.25) % 1) < dFrac ? p.vcc - 0.6 : 0.1)) }]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('NE555 8-PIN TIMER IC & LIVE BLINKING LED', 150, 22);
        // 8-pin DIP IC package
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.4;
        ctx.fillRect(88, 72, 108, 148); ctx.strokeRect(88, 72, 108, 148);
        // Notch
        ctx.beginPath(); ctx.arc(142, 72, 11, 0, Math.PI); ctx.stroke();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '800 15px JetBrains Mono, monospace'; ctx.fillText('NE555', 142, 142);
        ctx.fillStyle = '#94A3B8'; ctx.font = '600 8.5px JetBrains Mono, monospace'; ctx.fillText('ASTABLE', 142, 160);
        // 8 Pins
        const leftPins = ['1 GND', '2 TRIG', '3 OUT', '4 RST'];
        const rightPins = ['8 VCC', '7 DIS', '6 THR', '5 CTL'];
        for (let i = 0; i < 4; i++) {
          const py = 96 + i * 32;
          ctx.fillStyle = '#CBD5E1'; ctx.fillRect(74, py - 4, 14, 8); ctx.fillRect(196, py - 4, 14, 8);
          ctx.fillStyle = (i === 2 && r.outHigh) ? '#34D399' : '#94A3B8'; ctx.font = '700 8px JetBrains Mono, monospace';
          ctx.textAlign = 'right'; ctx.fillText(leftPins[i], 70, py + 3);
          ctx.textAlign = 'left'; ctx.fillText(rightPins[i], 214, py + 3);
        }
        ctx.textAlign = 'center';
        // Blinking LED attached to Pin 3
        const lx = 44, ly = 250;
        if (r.outHigh) {
          const g = ctx.createRadialGradient(lx, ly, 3, lx, ly, 26);
          g.addColorStop(0, 'rgba(52,211,153,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = r.outHigh ? '#34D399' : '#334155'; ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(lx, ly, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`PIN 3 LED: ${r.outHigh ? 'ON' : 'OFF'} | V_C=${r.vcNow.toFixed(1)}V`, 164, 254);
        gfx.drawGaugeBox(ctx, `f = ${r.freq.toFixed(2)} Hz | DUTY = ${r.duty.toFixed(1)}%`, `R_A=${p.ra}k, R_B=${p.rb}k, C=${p.c}µF | ${p.vcc}V Supply`, r.duty / 100, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why It Is Named the "555" Timer', title: 'Three Internal 5 kΩ Precision Divider Resistors', body: 'Hans Camenzind designed the 555 in 1971 around three matched 5 k&Omega; resistors setting exact &frac13;V<sub>CC</sub> and &frac23;V<sub>CC</sub> comparator trip levels—and over 10 billion chips have been sold since!' },
        { kicker: 'Governing Physics', title: 'Why Classic Astable Duty Cycle Always Exceeds 50%', body: 'Because the capacitor charges through <em>R<sub>A</sub> + R<sub>B</sub></em> but discharges only through <em>R<sub>B</sub></em>, standard duty cycle is always >50%—adding a bypass diode across <em>R<sub>B</sub></em> unlocks full 1%–99% PWM!' },
        { kicker: 'Real-World Uses', title: 'From Toy Sirens to Industrial Watchdogs', body: '555 timers drive LED flashers, DC motor PWM dimmers, debounce delays, and hardware watchdog timers that reset frozen microcontrollers automatically!' }
      ]
    }
  ];

  window.registerCoreLabs('elec', BASIC_ELEC_LABS, 'BE');
})();
