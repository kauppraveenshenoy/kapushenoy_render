/* ============================================================================
 * 20 CORE ELECTRONICS & ELECTRICAL ENGINEERING EXPERIMENTS (EL01 - EL20)
 * Every lab has 5 tunable parameters, live animated circuit/waveform rigs,
 * exact physics, synchronized oscilloscopes/Bode/IV curves, & industry dossiers.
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

  const ELEC_LABS = [
    /* EL01 */
    {
      id: 'el01', pill: 'Voltage Divider', tag: 'DC Circuits', appTag: 'Loaded Voltage Divider & Sensor Biasing',
      title: 'DC Voltage Divider, Loading Effect & Source Impedance Lab',
      short: 'Connect a load resistor (R_L) across a voltage divider! Watch output voltage sag as R_L drops below 10× R_2—and see why buffers matter in sensor circuits.',
      subtitle: 'Tune source voltage, divider resistors, load impedance, and source internal resistance to diagnose circuit loading errors.',
      appLabel: 'Loaded Divider Electron Flow', schLabel: 'Thevenin Loading Schematic',
      legend: [['V_out', 'Loaded Divider Output'], ['R_L', 'Connected Load Resistance'], ['Droop%', 'Voltage Sag Under Load']],
      formula: 'V<sub>out</sub> = V<sub>s</sub> &middot; (R<sub>2</sub>&#8214;R<sub>L</sub>) / [R<sub>int</sub> + R<sub>1</sub> + (R<sub>2</sub>&#8214;R<sub>L</sub>)]',
      theoryHint: 'ADC Sensor Conditioning · Op-Amp Voltage Followers · Battery Internal Sag',
      params: [
        { k: 'vs', sym: 'V_s', label: 'Supply Voltage (V_s)', min: 3, max: 24, step: 0.5, def: 12, unit: 'V' },
        { k: 'r1', sym: 'R₁', label: 'Top Resistor (R₁)', min: 100, max: 10000, step: 100, def: 2000, unit: 'Ω' },
        { k: 'r2', sym: 'R₂', label: 'Bottom Resistor (R₂)', min: 100, max: 10000, step: 100, def: 2000, unit: 'Ω' },
        { k: 'rl', sym: 'R_L', label: 'Load Resistance (R_L)', min: 200, max: 50000, step: 200, def: 10000, unit: 'Ω' },
        { k: 'ri', sym: 'R_int', label: 'Source Internal R_int', min: 0, max: 500, step: 10, def: 50, unit: 'Ω' }
      ],
      presets: [
        { name: 'Stiff Stiff Divider (No Sag)', vals: { vs: 12, r1: 1000, r2: 1000, rl: 30000, ri: 20 } },
        { name: 'Heavy Loading Droop!', vals: { vs: 12, r1: 4000, r2: 4000, rl: 1000, ri: 100 }, warn: true },
        { name: '3.3V ADC Sensor Tap', vals: { vs: 12, r1: 7200, r2: 2800, rl: 40000, ri: 20 } }
      ],
      compute(p, t) {
        const rPar = (p.r2 * p.rl) / (p.r2 + p.rl);
        const vOpen = p.vs * (p.r2 / (p.ri + p.r1 + p.r2));
        const vOut = p.vs * (rPar / (p.ri + p.r1 + rPar));
        const droopPct = ((vOpen - vOut) / Math.max(0.01, vOpen)) * 100;
        const iTotMa = (p.vs / (p.ri + p.r1 + rPar)) * 1000;
        const pLoadMw = ((vOut * vOut) / p.rl) * 1000;
        return {
          vOpen, vOut, droopPct, iTotMa, pLoadMw,
          status: droopPct > 12 ? `⚠ Severe Loading Droop (-${droopPct.toFixed(1)}%)` : `✓ Stable Output (${vOut.toFixed(2)} V)`,
          tone: droopPct > 12 ? 'warn' : 'good',
          metrics: [
            ['Loaded V_out', vOut.toFixed(2) + ' V'],
            ['No-Load V_open', vOpen.toFixed(2) + ' V'],
            ['Loading Droop', '-' + droopPct.toFixed(1) + '%'],
            ['Supply Current', iTotMa.toFixed(2) + ' mA']
          ],
          liveEq: `R₂‖R_L = ${Math.round(rPar)} Ω → V_out = ${vOut.toFixed(2)} V (Unloaded ${vOpen.toFixed(2)} V, Droop ${droopPct.toFixed(1)}%)`,
          insight: droopPct > 12
            ? `<strong>Loading Effect Alert!</strong> Load R<sub>L</sub> (${p.rl} &Omega;) is pulling current away from R<sub>2</sub>, collapsing V<sub>out</sub> by <strong>${droopPct.toFixed(1)}%</strong>! Use the <strong>10&times; Rule (R<sub>L</sub> &ge; 10 R<sub>2</sub>)</strong> or insert an Op-Amp buffer!`
            : `<strong>Clean Bias Voltage:</strong> Because R<sub>L</sub> is large compared to R<sub>2</sub>, output stays within <strong>${droopPct.toFixed(1)}%</strong> of ideal ${vOpen.toFixed(2)} V!`,
          topPlot: {
            title: 'OUTPUT VOLTAGE V_out (V) vs LOAD RESISTANCE R_L (kΩ)',
            xMin: 0.2, xMax: 50, yMin: 0, yMax: 24, xLabel: 'Load Resistance R_L (kΩ)', yLabel: 'V_out (V)',
            curves: [
              { label: 'No-Load Ideal', color: '#FBBF24', dashed: true, pts: [[0.2, vOpen], [50, vOpen]] },
              { label: 'Loaded V_out', color: '#34D399', pts: sample(0.2, 50, 60, rlk => { const rp = (p.r2 * rlk * 1000) / (p.r2 + rlk * 1000); return p.vs * (rp / (p.ri + p.r1 + rp)); }) }
            ],
            dot: { x: p.rl / 1000, y: vOut, color: droopPct > 12 ? '#FB7185' : '#34D399', label: `${vOut.toFixed(2)}V` }
          },
          scope: {
            title: 'LIVE VOLTAGE RAIL — Loaded V_out vs Ideal V_open', yLabel: 'Volts', yMax: 24, unit: 'V',
            a: vOut + 0.04 * Math.sin(t * 4), b: vOpen, aLbl: 'V_out', bLbl: 'V_open', aCol: droopPct > 12 ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('LOADED VOLTAGE DIVIDER NETWORK', 150, 22);
        // Wires + Battery left + R1 top + R2 middle + RL right
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(56, 76); ctx.lineTo(154, 76); ctx.moveTo(154, 176); ctx.lineTo(240, 176);
        ctx.moveTo(56, 266); ctx.lineTo(240, 266); ctx.moveTo(56, 76); ctx.lineTo(56, 266);
        ctx.stroke();
        // Battery symbol
        ctx.fillStyle = '#0F172A'; ctx.fillRect(36, 152, 40, 42);
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(42, 166); ctx.lineTo(70, 166); ctx.moveTo(48, 178); ctx.lineTo(64, 178); ctx.stroke();
        ctx.fillStyle = '#38BDF8'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`${p.vs}V`, 28, 176);
        gfx.drawResistor(ctx, 154, 76, 154, 176, '#FBBF24');
        gfx.drawResistor(ctx, 154, 176, 154, 266, '#34D399');
        gfx.drawResistor(ctx, 240, 176, 240, 266, r.droopPct > 12 ? '#FB7185' : '#38BDF8');
        gfx.drawFlowParticles(ctx, 56, 154, [76], t, 0.25 + r.iTotMa * 0.04, '#34D399');
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(`R₁`, 132, 130); ctx.fillText(`R₂`, 132, 226); ctx.fillText(`R_L`, 264, 226);
        gfx.drawGaugeBox(ctx, `V_OUT = ${r.vOut.toFixed(2)} V (DROOP -${r.droopPct.toFixed(1)}%)`, `I_supply = ${r.iTotMa.toFixed(2)} mA | P_load = ${r.pLoadMw.toFixed(1)} mW`, r.vOut / p.vs, r.droopPct > 12 ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Voltage Dividers Should Never Power Heavy Loads', title: 'Sensor Conditioning vs Linear Regulators', body: 'Voltage dividers are ideal for feeding high-impedance microcontroller ADC pins (10 M&Omega;+) or Op-Amp inputs, but fail miserably as power supplies because load current drags output voltage down!' },
        { kicker: 'Governing Physics', title: 'Parallel Impedance Reduction', body: 'Connecting load <em>R<sub>L</sub></em> in parallel with <em>R<sub>2</sub></em> lowers bottom resistance to <em>R<sub>2</sub>&#8214;R<sub>L</sub> = R<sub>2</sub>R<sub>L</sub>/(R<sub>2</sub>+R<sub>L</sub>)</em>, dropping output voltage.' },
        { kicker: 'PCB Design Rule', title: 'The 10× Stiff Divider Rule', body: 'Size divider resistors so <em>R<sub>2</sub> &le; R<sub>L</sub> / 10</em> (keeps loading error &lt; 5%), or insert a unity-gain Op-Amp follower between the divider and load!' }
      ]
    },

    /* EL02 */
    {
      id: 'el02', pill: 'Max Power Transfer', tag: 'Network Theorems', appTag: 'Thevenin Equivalent & RF/Audio Matching',
      title: 'Thevenin Equivalent & Maximum Power Transfer Lab',
      short: 'Sweep load resistance R_L across a Thevenin network! Watch load power P_L peak at exact impedance match (R_L = R_th) where efficiency crosses 50%.',
      subtitle: 'Compare Maximum Power Transfer (50% efficiency, RF/audio) against High-Efficiency Power Delivery (R_L ≫ R_th, power grids).',
      appLabel: 'Thevenin Source & Load Match', schLabel: 'Power vs Efficiency Trade-Off',
      legend: [['R_L = R_th', 'Max Power Match Point'], ['P_max', 'V_th² / (4 R_th)'], ['η = R_L/(R_th+R_L)', 'Transfer Efficiency']],
      formula: 'P<sub>L</sub> = V<sub>th</sub>&sup2;R<sub>L</sub> / (R<sub>th</sub> + R<sub>L</sub>)&sup2; &nbsp;|&nbsp; P<sub>max</sub> = V<sub>th</sub>&sup2; / (4R<sub>th</sub>)',
      theoryHint: '50 Ω RF Antenna Matching · Audio Speakers · Power Grid Efficiency (η > 95%)',
      params: [
        { k: 'rl', sym: 'R_L', label: 'Load Resistance (R_L)', min: 5, max: 300, step: 5, def: 50, unit: 'Ω' },
        { k: 'rth', sym: 'R_th', label: 'Thevenin Source R_th', min: 10, max: 150, step: 5, def: 50, unit: 'Ω' },
        { k: 'vth', sym: 'V_th', label: 'Thevenin Voltage (V_th)', min: 5, max: 48, step: 1, def: 20, unit: 'V' },
        { k: 'xth', sym: 'X_th', label: 'Source Reactance (X_th)', min: 0, max: 80, step: 5, def: 0, unit: 'Ω' },
        { k: 'xl', sym: 'X_L', label: 'Load Reactance (X_L)', min: -80, max: 80, step: 5, def: 0, unit: 'Ω' }
      ],
      presets: [
        { name: 'Exact 50Ω RF Match', vals: { rl: 50, rth: 50, vth: 20, xth: 0, xl: 0 } },
        { name: 'Conjugate AC Match', vals: { rl: 50, rth: 50, vth: 20, xth: 40, xl: -40 } },
        { name: 'Power Grid High-Eff (85%)', vals: { rl: 280, rth: 50, vth: 24, xth: 0, xl: 0 } }
      ],
      compute(p, t) {
        const z2 = Math.pow(p.rth + p.rl, 2) + Math.pow(p.xth + p.xl, 2);
        const iRms = p.vth / Math.sqrt(z2);
        const pLoad = iRms * iRms * p.rl;
        const pMax = (p.vth * p.vth) / (4 * p.rth);
        const eff = (p.rl / (p.rth + p.rl)) * 100;
        const matched = Math.abs(p.rl - p.rth) <= 5 && Math.abs(p.xth + p.xl) <= 5;
        return {
          iRms, pLoad, pMax, eff, matched,
          status: matched ? `✓ Exact Conjugate Match! (P_max = ${pMax.toFixed(2)} W)` : `Load Power ${pLoad.toFixed(2)} W (η = ${eff.toFixed(0)}%)`,
          tone: matched ? 'good' : 'blue',
          metrics: [
            ['Load Power P_L', pLoad.toFixed(2) + ' W'],
            ['Peak Possible P_max', pMax.toFixed(2) + ' W'],
            ['Efficiency (η)', eff.toFixed(1) + '%'],
            ['Load Current', (iRms * 1000).toFixed(0) + ' mA']
          ],
          liveEq: `R_L=${p.rl}Ω vs R_th=${p.rth}Ω | P_L=${pLoad.toFixed(2)}W (${((pLoad/pMax)*100).toFixed(0)}% of P_max) | η=${eff.toFixed(1)}%`,
          insight: matched
            ? `<strong>Impedance Match Achieved!</strong> Setting Z<sub>L</sub> = Z<sub>th</sub>* delivers 100% of available power (<strong>${pMax.toFixed(2)} W</strong>) at exactly 50% efficiency—essential for RF antennas and guitar amps!`
            : `<strong>Power vs Efficiency Trade-Off:</strong> Power grids NEVER match R<sub>L</sub> = R<sub>th</sub> (that would waste 50% heat in generator coils!)—they run R<sub>L</sub> &#8811; R<sub>th</sub> for &gt;95% efficiency!`,
          topPlot: {
            title: 'LOAD POWER P_L (W) vs R_L — PEAK AT R_L = R_th',
            xMin: 5, xMax: 300, yMin: 0, yMax: Math.max(4, Math.ceil(pMax * 1.25)), xLabel: 'Load Resistance R_L (Ω)', yLabel: 'Power (W)',
            curves: [{ label: 'Load Power P_L', color: '#34D399', pts: sample(5, 300, 65, r => (p.vth * p.vth * r) / (Math.pow(p.rth + r, 2) + Math.pow(p.xth + p.xl, 2))) }],
            dot: { x: p.rl, y: pLoad, color: matched ? '#34D399' : '#38BDF8', label: `${pLoad.toFixed(2)}W` }
          },
          botPlot: {
            title: 'POWER TRANSFER EFFICIENCY η (%) vs R_L (50% AT MATCH)',
            xMin: 5, xMax: 300, yMin: 0, yMax: 100, xLabel: 'Load Resistance R_L (Ω)', yLabel: 'η (%)',
            curves: [{ label: 'Efficiency η', color: '#FBBF24', pts: sample(5, 300, 50, r => (r / (p.rth + r)) * 100) }],
            dot: { x: p.rl, y: eff, color: '#FBBF24', label: `${eff.toFixed(0)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('THEVENIN EQUIVALENT POWER MATCH', 150, 22);
        // Dashed box around Thevenin source
        ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.setLineDash([4, 4]); ctx.strokeRect(24, 68, 146, 198); ctx.setLineDash([]);
        ctx.fillStyle = '#38BDF8'; ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.fillText('THEVENIN SOURCE', 97, 84);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(56, 114); ctx.lineTo(94, 114); ctx.moveTo(156, 114); ctx.lineTo(240, 114); ctx.moveTo(56, 240); ctx.lineTo(240, 240); ctx.moveTo(56, 114); ctx.lineTo(56, 240); ctx.stroke();
        ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(56, 178, 18, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#38BDF8'; ctx.stroke();
        ctx.fillStyle = '#F8FAFC'; ctx.fillText(`${p.vth}V`, 56, 181);
        gfx.drawResistor(ctx, 94, 114, 156, 114, '#FBBF24');
        gfx.drawResistor(ctx, 240, 114, 240, 240, r.matched ? '#34D399' : '#38BDF8');
        gfx.drawFlowParticles(ctx, 156, 240, [114], t, 0.25 + r.iRms * 0.8, '#34D399');
        ctx.fillStyle = '#FBBF24'; ctx.fillText(`R_th=${p.rth}Ω`, 125, 102);
        ctx.fillStyle = '#34D399'; ctx.fillText(`R_L=${p.rl}Ω`, 240, 256);
        gfx.drawGaugeBox(ctx, `DELIVERED POWER: ${r.pLoad.toFixed(2)} / ${r.pMax.toFixed(2)} W MAX`, `Efficiency η = ${r.eff.toFixed(1)}% | Current ${(r.iRms * 1000).toFixed(0)} mA`, r.pLoad / Math.max(0.01, r.pMax), r.matched ? '#34D399' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'RF Antennas vs Power Grids', title: 'Why 50 Ω Coax Exists Everywhere in Electronics', body: 'Radio receivers extract microwatts from distant satellites—so every RF connector, oscilloscope, and antenna is matched to <strong>50 &Omega;</strong> for Maximum Power Transfer (and zero signal reflection)!' },
        { kicker: 'Governing Physics', title: 'Setting dP_L/dR_L = 0 Yields R_L = R_th', body: 'For AC circuits with source impedance <em>Z<sub>th</sub> = R<sub>th</sub> + jX<sub>th</sub></em>, maximum power requires the <strong>complex conjugate</strong> load <em>Z<sub>L</sub> = R<sub>th</sub> &minus; jX<sub>th</sub></em> so reactances cancel completely!' },
        { kicker: 'Design Distinction', title: 'Never Match Mains Power Supplies!', body: 'Matching load to source wastes 50% of energy inside the source itself—utility transformers operate at <em>R<sub>L</sub> &gt; 20 R<sub>th</sub></em> to keep efficiency above 95%!' }
      ]
    },

    /* EL03 */
    {
      id: 'el03', pill: 'RC Transient', tag: 'Time-Domain Circuits', appTag: 'Capacitor Charging, Timing & Debouncing',
      title: 'RC Transient Charging, Discharging & Time Constant Lab',
      short: 'Drive a series RC circuit with a live square-wave pulse! Watch capacitor electric field charge exponentially across 1τ (63.2%) through 5τ (99.3%).',
      subtitle: 'Explore how τ = R·C controls rise time, pulse-width integration, switch debouncing, and high-speed digital signal rounding on PCBs.',
      appLabel: 'Capacitor E-Field Charge Plates', schLabel: 'Series RC Pulse Schematic',
      legend: [['τ = R·C', 'Time Constant (ms)'], ['1τ = 63.2%', 'First Time Constant'], ['5τ = 99.3%', 'Fully Charged']],
      formula: 'v<sub>C</sub>(t) = V<sub>s</sub>(1 &minus; e<sup>&minus;t/&tau;</sup>) &nbsp;|&nbsp; i<sub>C</sub>(t) = (V<sub>s</sub>/R)&middot;e<sup>&minus;t/&tau;</sup>',
      theoryHint: '555 Timers · Switch Debouncing · PCB Trace RC Delay (CPU Clock Limits)',
      params: [
        { k: 'R', sym: 'R', label: 'Resistance (R)', min: 1, max: 100, step: 1, def: 10, unit: 'kΩ' },
        { k: 'C', sym: 'C', label: 'Capacitance (C)', min: 0.5, max: 20, step: 0.5, def: 5.0, unit: 'µF' },
        { k: 'vs', sym: 'V_s', label: 'Pulse Amplitude (V_s)', min: 3, max: 20, step: 1, def: 10, unit: 'V' },
        { k: 'freq', sym: 'f', label: 'Pulse Frequency (f)', min: 0.5, max: 12, step: 0.5, def: 2.0, unit: 'Hz' },
        { k: 'duty', sym: 'D', label: 'Pulse Duty Cycle (D)', min: 20, max: 80, step: 5, def: 50, unit: '%' }
      ],
      presets: [
        { name: 'Clean Full Charge (5τ)', vals: { R: 10, C: 5.0, vs: 10, freq: 1.5, duty: 50 } },
        { name: 'RC Integrator Triangle', vals: { R: 40, C: 10.0, vs: 10, freq: 6.0, duty: 50 } },
        { name: 'Fast Spike Edge', vals: { R: 2, C: 1.0, vs: 12, freq: 3.0, duty: 50 } }
      ],
      compute(p, t) {
        const tauMs = p.R * p.C; // kOhm * uF = ms!
        const tauS = tauMs / 1000;
        const T = 1 / p.freq, tOn = T * (p.duty / 100);
        const modT = (t * 0.45) % T;
        // Exact periodic steady-state RC wave
        const e1 = Math.exp(-tOn / tauS), e2 = Math.exp(-(T - tOn) / tauS);
        const vMin = (p.vs * (1 - e1) * e2) / Math.max(1e-6, 1 - e1 * e2);
        const vMax = p.vs - (p.vs - vMin) * e1;
        const evalVc = (tt) => {
          const m = ((tt % T) + T) % T;
          return m <= tOn ? p.vs - (p.vs - vMin) * Math.exp(-m / tauS) : vMax * Math.exp(-(m - tOn) / tauS);
        };
        const vcNow = evalVc(modT);
        const vinNow = modT <= tOn ? p.vs : 0;
        const icMa = (vinNow - vcNow) / p.R;
        const energyMj = 0.5 * (p.C * 1e-6) * vcNow * vcNow * 1000;
        return {
          tauMs, vcNow, vinNow, icMa, energyMj, evalVc, T, tOn, vMax,
          status: tOn >= 4.5 * tauS ? `✓ Full Charge Reached (τ = ${tauMs.toFixed(0)} ms)` : `Integrating Mode (t_on = ${(tOn / tauS).toFixed(1)}τ)`,
          tone: tOn >= 4.5 * tauS ? 'good' : 'amber',
          metrics: [
            ['Time Constant τ', tauMs.toFixed(1) + ' ms'],
            ['5τ Settle Time', (5 * tauMs).toFixed(0) + ' ms'],
            ['Peak V_C', vMax.toFixed(2) + ' V'],
            ['Stored Energy', energyMj.toFixed(2) + ' mJ']
          ],
          liveEq: `τ = R·C = ${tauMs.toFixed(1)} ms | 1τ→${(0.632*p.vs).toFixed(1)}V, 5τ→${(0.993*p.vs).toFixed(1)}V | i_C=${icMa.toFixed(2)} mA`,
          insight: `<strong>Universal Timing Law:</strong> Every RC node—from pushbutton debouncers to nanometer CPU transistor gates—reaches <strong>63.2%</strong> in 1&tau; (${tauMs.toFixed(0)} ms) and <strong>99.3%</strong> in 5&tau; (${(5 * tauMs).toFixed(0)} ms)!`,
          topPlot: {
            title: 'STEP CHARGING CURVE v_C(t) — 1τ (63.2%) TO 5τ (99.3%)',
            xMin: 0, xMax: Math.max(0.1, 6 * tauS), yMin: 0, yMax: p.vs * 1.1, xLabel: 'Time t (s)', yLabel: 'v_C (V)',
            curves: [{ label: 'Step Charge', color: '#34D399', pts: sample(0, Math.max(0.1, 6 * tauS), 60, x => p.vs * (1 - Math.exp(-x / tauS))) }],
            dot: { x: tauS, y: 0.632 * p.vs, color: '#FBBF24', label: `1τ=${(0.632 * p.vs).toFixed(1)}V` }
          },
          scope: {
            title: 'LIVE RC PULSE OSCILLOSCOPE — Input v_in vs Cap v_C(t)', yLabel: 'Volts', yMax: p.vs * 1.15, unit: 'V',
            a: vcNow, b: vinNow, aLbl: 'Cap v_C', bLbl: 'Pulse v_in', aCol: '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`CAPACITOR ELECTRIC FIELD (τ = ${r.tauMs.toFixed(0)} ms)`, 150, 22);
        const chargeFrac = r.vcNow / p.vs;
        // Parallel capacitor plates glowing with E-field proportional to v_C(t)!
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(76, 108, 148, 12);
        ctx.fillStyle = '#94A3B8'; ctx.fillRect(76, 222, 148, 12);
        ctx.fillStyle = `rgba(52, 211, 153, ${0.06 + chargeFrac * 0.35})`;
        ctx.fillRect(82, 120, 136, 102);
        for (let k = 0; k < 5; k++) {
          const lx = 94 + k * 28;
          if (chargeFrac > 0.08) gfx.drawArrow(ctx, lx, 126, lx, 216, `rgba(52,211,153,${0.25 + chargeFrac * 0.75})`, 2);
        }
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.fillText(`v_C(t) = ${r.vcNow.toFixed(2)} V`, 150, 86);
        gfx.drawGaugeBox(ctx, `CAPACITOR CHARGE: ${(chargeFrac * 100).toFixed(0)}% (${r.vcNow.toFixed(1)} / ${p.vs} V)`, `Current i_C = ${r.icMa >= 0 ? '+' : ''}${r.icMa.toFixed(2)} mA | Energy ${r.energyMj.toFixed(2)} mJ`, chargeFrac, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why RC Time Constants Govern Digital Speed', title: 'From Switch Debouncers to 5 GHz Microprocessors', body: 'Every wire on a microchip has tiny resistance <em>R</em> and parasitic capacitance <em>C</em>. Charging those millions of picofarad RC nodes limits CPU clock frequency and drives dynamic power dissipation (<em>P = CV&sup2;f</em>)!' },
        { kicker: 'Governing Physics', title: 'Exponential Charge Asymptote', body: 'Capacitor current <em>i = C dv/dt</em> drops as voltage builds up, creating exact exponential charging <em>v<sub>C</sub>(t) = V<sub>s</sub>(1 &minus; e<sup>&minus;t/RC</sup>)</em>. When pulse width is much shorter than <em>&tau;</em>, an RC circuit acts as a mathematical integrator!' },
        { kicker: 'Hardware Design Rule', title: 'Wait 5τ Before Sampling!', body: 'When multiplexing slow sensors into an ADC, always allow at least <strong>5&tau;</strong> settling time (or 10&tau; for 12-bit precision!) before triggering conversion.' }
      ]
    },

    /* EL04 */
    {
      id: 'el04', pill: 'RL Flyback', tag: 'Inductive Switching', appTag: 'Inductive Kickback & Relay Flyback Diode',
      title: 'RL Inductive Kickback & Flyback Diode Protection Lab',
      short: 'Switch current OFF in a relay or solenoid coil! Watch v_L = L(di/dt) explode into a lethal hundreds-of-volts inductive spike unless a flyback diode clamps it.',
      subtitle: 'Understand why every relay coil, DC motor, and automotive fuel injector needs a freewheeling flyback diode to keep MOSFET switches alive.',
      appLabel: 'Solenoid Coil & Flyback Clamp', schLabel: 'Inductive Spike Schematic',
      legend: [['τ = L/R', 'Inductive Time Constant'], ['v_L = L di/dt', 'Kickback Voltage Spike'], ['Diode', 'Safe Freewheeling Path']],
      formula: 'i<sub>L</sub>(t) = (V<sub>s</sub>/R)(1&minus;e<sup>&minus;t/(L/R)</sup>) &nbsp;|&nbsp; v<sub>L</sub> = L&middot;(di<sub>L</sub>/dt)',
      theoryHint: 'Automotive Relays · Fuel Injectors · MOSFET Avalanche Destruction',
      params: [
        { k: 'L', sym: 'L', label: 'Coil Inductance (L)', min: 10, max: 500, step: 10, def: 120, unit: 'mH' },
        { k: 'R', sym: 'R', label: 'Coil Resistance (R)', min: 5, max: 100, step: 5, def: 20, unit: 'Ω' },
        { k: 'vs', sym: 'V_s', label: 'Supply Voltage (V_s)', min: 5, max: 48, step: 1, def: 12, unit: 'V' },
        { k: 'fly', sym: 'Diode', label: 'Flyback Diode (0=OFF, 1=ON)', min: 0, max: 1, step: 1, def: 1, unit: '', fmt: v => v ? 'PROTECTED' : 'NO DIODE!' },
        { k: 'toff', sym: 't_sw', label: 'MOSFET Turn-Off Speed', min: 1, max: 20, step: 1, def: 5, unit: 'µs' }
      ],
      presets: [
        { name: 'Protected Relay (Diode ON)', vals: { L: 120, R: 20, vs: 12, fly: 1, toff: 5 } },
        { name: 'Lethal Kickback (NO Diode!)', vals: { L: 150, R: 15, vs: 12, fly: 0, toff: 4 }, warn: true },
        { name: 'Heavy 24V Solenoid', vals: { L: 350, R: 12, vs: 24, fly: 1, toff: 5 } }
      ],
      compute(p, t) {
        const tauMs = p.L / p.R;
        const iMax = p.vs / p.R;
        const eMagMj = 0.5 * (p.L / 1000) * iMax * iMax * 1000;
        const vSpike = p.fly ? (p.vs + 0.7) : Math.min(950, p.vs + (p.L / 1000) * (iMax / (p.toff * 1e-4)));
        const cyc = (t * 0.55) % 2.0;
        const on = cyc < 1.0;
        const iNow = on ? iMax * (1 - Math.exp(-cyc / Math.max(0.05, tauMs / 35))) : iMax * Math.exp(-(cyc - 1.0) / (p.fly ? Math.max(0.08, tauMs / 35) : 0.04));
        const vLNow = on ? p.vs * Math.exp(-cyc / Math.max(0.05, tauMs / 35)) : (cyc < 1.12 && !p.fly ? -vSpike * Math.exp(-(cyc - 1.0) * 18) : -0.7 * (iNow / Math.max(0.01, iMax)));
        const danger = !p.fly && vSpike > 60;
        return {
          tauMs, iMax, eMagMj, vSpike, on, iNow, vLNow, danger,
          status: danger ? `⚠ LETHAL KICKBACK SPIKE (${Math.round(vSpike)} V)!` : `✓ Safely Clamped at ${(p.vs + 0.7).toFixed(1)} V`,
          tone: danger ? 'warn' : 'good',
          metrics: [
            ['Steady Coil I', (iMax * 1000).toFixed(0) + ' mA'],
            ['Peak Drain Spike', Math.round(vSpike) + ' V'],
            ['Time Const L/R', tauMs.toFixed(1) + ' ms'],
            ['Mag Energy ½LI²', eMagMj.toFixed(1) + ' mJ']
          ],
          liveEq: `I_max=${iMax.toFixed(2)}A, τ=${tauMs.toFixed(1)}ms | Turn-off V_peak = ${Math.round(vSpike)} V (${p.fly ? 'Diode Clamped' : 'UNCLAMPED!'})`,
          insight: danger
            ? `<strong>MOSFET Destroyed!</strong> Cutting ${iMax.toFixed(2)} A instantaneously forces magnetic energy (½LI²) to generate a <strong>${Math.round(vSpike)} V</strong> inductive kickback spike! Enable the <strong>Flyback Diode</strong> immediately!`
            : `<strong>Freewheeling Safety:</strong> When the switch opens, the reverse-biased flyback diode turns ON and circulates coil current harmlessly at 0.7 V—keeping the MOSFET completely safe!`,
          topPlot: {
            title: 'COIL CURRENT RISE i_L(t) (mA) — τ = L / R',
            xMin: 0, xMax: Math.max(10, 6 * tauMs), yMin: 0, yMax: iMax * 1150, xLabel: 'Time (ms)', yLabel: 'i_L (mA)',
            curves: [{ label: 'Coil Current', color: '#38BDF8', pts: sample(0, Math.max(10, 6 * tauMs), 60, x => iMax * 1000 * (1 - Math.exp(-x / tauMs))) }],
            dot: { x: tauMs, y: iMax * 632, color: '#34D399', label: `1τ=${(iMax * 632).toFixed(0)}mA` }
          },
          scope: {
            title: 'LIVE SWITCH NODE SCOPE — Coil Current vs Kickback Spike', yLabel: 'Scale', yMax: danger ? 400 : 30, unit: '',
            a: danger ? Math.max(-390, Math.min(390, vLNow)) : vLNow, b: iNow * (danger ? 120 : 12),
            aLbl: 'v_L(V)', bLbl: 'i_L', aCol: danger ? '#FB7185' : '#34D399', bCol: '#38BDF8'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('INDUCTOR COIL & FLYBACK CLAMP', 150, 22);
        // Magnetic field rings around inductor coil
        const flux = r.iNow / Math.max(0.05, r.iMax);
        ctx.strokeStyle = `rgba(56,189,248,${0.12 + flux * 0.55})`; ctx.lineWidth = 2;
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath(); ctx.ellipse(140, 154, 48 + k * 14, 24 + k * 10, 0, 0, Math.PI * 2); ctx.stroke();
        }
        gfx.drawInductor(ctx, 76, 154, 204, 154, '#38BDF8');
        // Flyback diode in parallel above inductor
        ctx.strokeStyle = p.fly ? '#34D399' : '#475569'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(86, 154); ctx.lineTo(86, 98); ctx.lineTo(194, 98); ctx.lineTo(194, 154); ctx.stroke();
        ctx.fillStyle = p.fly ? '#34D399' : '#475569';
        ctx.beginPath(); ctx.moveTo(154, 88); ctx.lineTo(132, 98); ctx.lineTo(154, 108); ctx.closePath(); ctx.fill();
        ctx.fillStyle = p.fly ? '#34D399' : '#FB7185'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(p.fly ? 'FLYBACK DIODE: ACTIVE' : 'NO DIODE — ARC RISK!', 144, 78);
        if (r.danger && !r.on) {
          ctx.fillStyle = '#FB7185'; ctx.font = '700 13px JetBrains Mono, monospace';
          ctx.fillText(`⚡ ${Math.round(r.vSpike)} V ARC!`, 150, 242);
        }
        gfx.drawGaugeBox(ctx, `SWITCH NODE PEAK = ${Math.round(r.vSpike)} V`, `Coil Current ${(r.iNow * 1000).toFixed(0)} mA | Switch: ${r.on ? 'CLOSED' : 'OPEN'}`, r.vSpike / 500, r.danger ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'The #1 Cause of Dead Microcontroller Boards', title: 'Why Relays & Motors Destroy Unprotected Transistors', body: 'An inductor resists sudden current drops by generating whatever voltage is needed (<em>v = L di/dt</em>)—easily reaching 300–1000 V from a 12 V battery and punching straight through a 30 V MOSFET!' },
        { kicker: 'Governing Physics', title: 'Conservation of Magnetic Flux Energy ½LI²', body: 'Adding an anti-parallel flyback diode (e.g. 1N4007 or fast Schottky) gives magnetic energy a low-voltage loop to dissipate safely inside coil resistance <em>R</em>.' },
        { kicker: 'Fast-Release Trick', title: 'Zener + Diode for Fast Solenoid Drop-Out', body: 'A plain diode slows relay release; placing a 24 V Zener in series with the flyback diode burns energy faster while still clamping voltage safely below the transistor rating!' }
      ]
    },

    /* EL05 */
    {
      id: 'el05', pill: 'RLC Resonance', tag: 'AC Circuits', appTag: 'Radio Tank Tuner, Q-Factor & Phasors',
      title: 'Series RLC Resonance, Q-Factor & Live Phasor Lab',
      short: 'Tune AC drive frequency across f_0 = 1/(2π√LC)! Watch inductive (V_L) and capacitive (V_C) phasors cancel at exact resonance—multiplying coil voltage by Q×!',
      subtitle: 'Control R, L, C, voltage, and frequency to explore radio tuning selectivity, bandwidth (Δf = f_0/Q), and resonant voltage magnification.',
      appLabel: 'Live Rotating AC Phasor Diagram', schLabel: 'Series RLC Impedance Triangle',
      legend: [['f₀', 'Resonant Freq 1/(2π√LC)'], ['Q = ω₀L/R', 'Quality Selectivity Factor'], ['BW = f₀/Q', '−3 dB Pass Bandwidth']],
      formula: 'f<sub>0</sub> = 1/(2&pi;&radic;LC) &nbsp;|&nbsp; Z = &radic;[R&sup2; + (&omega;L &minus; 1/&omega;C)&sup2;] &nbsp;|&nbsp; Q = &omega;<sub>0</sub>L/R',
      theoryHint: 'RF Radio Tuners · Induction Heaters · Wireless EV Charging Coils',
      params: [
        { k: 'f', sym: 'f', label: 'AC Drive Frequency (f)', min: 100, max: 2000, step: 10, def: 710, unit: 'Hz' },
        { k: 'R', sym: 'R', label: 'Series Resistance (R)', min: 5, max: 150, step: 5, def: 20, unit: 'Ω' },
        { k: 'L', sym: 'L', label: 'Inductance (L)', min: 10, max: 150, step: 5, def: 50, unit: 'mH' },
        { k: 'C', sym: 'C', label: 'Capacitance (C)', min: 0.2, max: 4.0, step: 0.1, def: 1.0, unit: 'µF' },
        { k: 'vac', sym: 'V_ac', label: 'AC Source Amplitude', min: 2, max: 24, step: 1, def: 10, unit: 'V' }
      ],
      presets: [
        { name: 'Exact Sharp Resonance', vals: { f: 710, R: 15, L: 50, C: 1.0, vac: 10 } },
        { name: 'Broad Low-Q Filter', vals: { f: 710, R: 110, L: 50, C: 1.0, vac: 10 } },
        { name: 'Inductive Lag (f > f₀)', vals: { f: 1350, R: 25, L: 50, C: 1.0, vac: 10 } }
      ],
      compute(p, t) {
        const L = p.L * 1e-3, C = p.C * 1e-6;
        const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
        const Q = (2 * Math.PI * f0 * L) / p.R;
        const bw = f0 / Q;
        const evalI = (fr) => {
          const w = 2 * Math.PI * fr, xl = w * L, xc = 1 / (w * C);
          const Z = Math.hypot(p.R, xl - xc);
          return { I: p.vac / Z, Z, xl, xc, phi: Math.atan2(xl - xc, p.R) };
        };
        const cur = evalI(p.f);
        const iMax = p.vac / p.R;
        const atRes = Math.abs(p.f - f0) / f0 < 0.06;
        return {
          f0, Q, bw, ...cur, iMax, atRes,
          status: atRes ? `✓ AT RESONANCE! (V_L = V_C = ${(cur.I * cur.xl).toFixed(0)} V!)` : (cur.xl > cur.xc ? 'Inductive Lagging (+φ)' : 'Capacitive Leading (−φ)'),
          tone: atRes ? 'good' : 'blue',
          metrics: [
            ['Resonant f₀', Math.round(f0) + ' Hz'],
            ['Q-Factor / BW', `${Q.toFixed(1)} / ${Math.round(bw)}Hz`],
            ['Current I', (cur.I * 1000).toFixed(0) + ' mA'],
            ['Impedance Z', Math.round(cur.Z) + ' Ω']
          ],
          liveEq: `f₀=${Math.round(f0)}Hz, Q=${Q.toFixed(1)} | X_L=${Math.round(cur.xl)}Ω, X_C=${Math.round(cur.xc)}Ω → Z=${Math.round(cur.Z)}Ω, φ=${(cur.phi*180/Math.PI).toFixed(0)}°`,
          insight: atRes
            ? `<strong>Resonant Voltage Magnification!</strong> X<sub>L</sub> and X<sub>C</sub> cancel completely (Z = R = ${p.R} &Omega;), driving peak current and boosting capacitor voltage to <strong>${(cur.I * cur.xc).toFixed(1)} V (${Q.toFixed(1)}&times; supply!)</strong>!`
            : `<strong>Reactive Filtering:</strong> Off-resonance impedance rises to ${Math.round(cur.Z)} &Omega;, rejecting unwanted stations outside the ${Math.round(bw)} Hz bandwidth!`,
          topPlot: {
            title: 'SERIES RLC RESONANCE CURRENT I(f) (mA) — Q SELECTIVITY',
            xMin: 100, xMax: 2000, yMin: 0, yMax: Math.max(100, Math.ceil(iMax * 1150 / 100) * 100), xLabel: 'Frequency f (Hz)', yLabel: 'Current (mA)',
            curves: [{ label: `Q = ${Q.toFixed(1)}`, color: '#38BDF8', pts: sample(100, 2000, 80, fr => evalI(fr).I * 1000) }],
            dot: { x: p.f, y: cur.I * 1000, color: atRes ? '#34D399' : '#FBBF24', label: `${(cur.I * 1000).toFixed(0)}mA` }
          },
          scope: {
            title: 'LIVE AC SCOPE — Source v(t) vs Circuit Current i(t)', yLabel: 'Amp', yMax: Math.max(15, p.vac * 1.2), unit: '',
            a: p.vac * Math.sin(t * 4), b: (cur.I / Math.max(0.01, iMax)) * p.vac * Math.sin(t * 4 - cur.phi),
            aLbl: 'Source v(t)', bLbl: 'Current i(t)', aCol: '#FBBF24', bCol: '#34D399'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('LIVE ROTATING AC PHASOR DIAGRAM', 150, 22);
        const cx = 150, cy = 176;
        ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.moveTo(56, cy); ctx.lineTo(244, cy); ctx.moveTo(cx, 84); ctx.lineTo(cx, 268); ctx.stroke();
        const scale = 68 / Math.max(1, r.Z);
        const vr = r.Z > 0 ? p.R * scale : 20, vl = Math.min(82, r.xl * scale), vc = Math.min(82, r.xc * scale);
        const ang = t * 1.8;
        gfx.drawArrow(ctx, cx, cy, cx + Math.cos(ang) * vr, cy - Math.sin(ang) * vr, '#34D399', 2.8);
        gfx.drawArrow(ctx, cx, cy, cx + Math.cos(ang + Math.PI / 2) * vl, cy - Math.sin(ang + Math.PI / 2) * vl, '#38BDF8', 2.4);
        gfx.drawArrow(ctx, cx, cy, cx + Math.cos(ang - Math.PI / 2) * vc, cy - Math.sin(ang - Math.PI / 2) * vc, '#FB7185', 2.4);
        ctx.font = '700 8.5px JetBrains Mono, monospace';
        ctx.fillStyle = '#34D399'; ctx.fillText('V_R', 44, 62);
        ctx.fillStyle = '#38BDF8'; ctx.fillText('V_L (+90°)', 140, 62);
        ctx.fillStyle = '#FB7185'; ctx.fillText('V_C (−90°)', 240, 62);
        gfx.drawGaugeBox(ctx, `Q-FACTOR = ${r.Q.toFixed(1)} | BANDWIDTH = ${Math.round(r.bw)} Hz`, `V_L=${(r.I * r.xl).toFixed(1)}V, V_C=${(r.I * r.xc).toFixed(1)}V | φ=${(r.phi * 180 / Math.PI).toFixed(0)}°`, r.I / Math.max(0.01, r.iMax), r.atRes ? '#34D399' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Wireless Chargers & Radios Use RLC Tanks', title: 'High-Q Selectivity & Energy Sloshing', body: 'Just like mechanical resonance (<em>f<sub>n</sub> = 1/2&pi;&radic;(k/m)</em>), an RLC tank swaps magnetic energy (½LI²) and electric energy (½CV²) cleanly at <em>f<sub>0</sub> = 1/2&pi;&radic;(LC)</em>—picking a single radio station out of thousands!' },
        { kicker: 'Governing Physics', title: 'Watch Out for High-Q Voltage Multiplication', body: 'At exact resonance, reactive voltages across the inductor and capacitor reach <strong>Q &times; V<sub>source</sub></strong>—a 12 V supply with Q = 20 puts <strong>240 V</strong> across the capacitor!' },
        { kicker: 'Tuning Rule', title: 'Bandwidth vs Selectivity Trade-Off', body: 'Higher Q gives sharper noise rejection (narrower <em>BW = f<sub>0</sub>/Q</em>), but slows down transient settling time.' }
      ]
    },

    /* EL06 */
    {
      id: 'el06', pill: 'Active Filter', tag: 'Analog Filters', appTag: 'Sallen-Key Butterworth / Chebyshev Low-Pass',
      title: 'Active Sallen-Key 2nd-Order Filter & Noise Rejection Lab',
      short: 'Filter high-frequency interference out of a clean sensor sine wave! Compare 1st-order (-20 dB/dec) vs 2nd-order (-40 dB/dec) Bode roll-off and Q peaking.',
      subtitle: 'Tune cutoff frequency (f_c), filter Q (Butterworth vs Chebyshev), and noise frequency to scrub real-time sensor signals clean.',
      appLabel: 'Live Signal Scrubbing Filter', schLabel: 'Sallen-Key Op-Amp Topology',
      legend: [['f_c', '−3 dB Cutoff Frequency'], ['−40 dB/dec', '2nd-Order Steep Roll-Off'], ['Q = 0.707', 'Maximally Flat Butterworth']],
      formula: '|H(j&omega;)| = 1 / &radic;[(1&minus;(&omega;/&omega;<sub>c</sub>)&sup2;)&sup2; + (&omega;/&omega;<sub>c</sub>Q)&sup2;]',
      theoryHint: 'ECG / EEG Bio-Amplifiers · Anti-Aliasing ADC Filters · Audio Crossovers',
      params: [
        { k: 'fc', sym: 'f_c', label: 'Cutoff Frequency (f_c)', min: 20, max: 1000, step: 10, def: 120, unit: 'Hz' },
        { k: 'Q', sym: 'Q', label: 'Filter Quality Factor (Q)', min: 0.4, max: 4.0, step: 0.1, def: 0.7, unit: '' },
        { k: 'fsig', sym: 'f_sig', label: 'Desired Signal Freq', min: 10, max: 200, step: 5, def: 40, unit: 'Hz' },
        { k: 'fnoi', sym: 'f_noi', label: 'Interference Noise Freq', min: 100, max: 2000, step: 50, def: 600, unit: 'Hz' },
        { k: 'namp', sym: 'V_n', label: 'Noise Amplitude', min: 0.0, max: 1.2, step: 0.1, def: 0.6, unit: 'V' }
      ],
      presets: [
        { name: 'Butterworth Flat (Q=0.71)', vals: { fc: 120, Q: 0.7, fsig: 40, fnoi: 600, namp: 0.6 } },
        { name: 'Chebyshev Peak (Q=2.8)', vals: { fc: 120, Q: 2.8, fsig: 40, fnoi: 600, namp: 0.6 } },
        { name: 'Too Low f_c (Kills Signal!)', vals: { fc: 25, Q: 0.7, fsig: 80, fnoi: 600, namp: 0.6 }, warn: true }
      ],
      compute(p, t) {
        const evalH = (f) => {
          const r = f / p.fc;
          return 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(r / p.Q, 2));
        };
        const hSig = evalH(p.fsig), hNoi = evalH(p.fnoi);
        const snrBoostDb = 20 * Math.log10(Math.max(1e-4, hSig / Math.max(1e-4, hNoi)));
        const sigLoss = hSig < 0.7;
        const inWave = Math.sin(t * 2.4) + p.namp * Math.sin(t * 2.4 * (p.fnoi / p.fsig));
        const outWave = hSig * Math.sin(t * 2.4 - 0.35) + hNoi * p.namp * Math.sin(t * 2.4 * (p.fnoi / p.fsig) - 1.4);
        return {
          hSig, hNoi, snrBoostDb, sigLoss, inWave, outWave, evalH,
          status: sigLoss ? `⚠ Cutoff Too Low — Signal Attenuated (${(hSig * 100).toFixed(0)}%)!` : `✓ Noise Cut by ${Math.round((1 - hNoi) * 100)}% (+${snrBoostDb.toFixed(1)} dB SNR)`,
          tone: sigLoss ? 'warn' : (p.Q > 1.8 ? 'amber' : 'good'),
          metrics: [
            ['Signal Pass', (hSig * 100).toFixed(0) + '%'],
            ['Noise Rejection', '-' + (20 * Math.log10(1 / Math.max(1e-4, hNoi))).toFixed(1) + ' dB'],
            ['SNR Gain', '+' + snrBoostDb.toFixed(1) + ' dB'],
            ['Filter Type', p.Q < 0.6 ? 'Bessel' : (p.Q < 0.85 ? 'Butterworth' : 'Chebyshev')]
          ],
          liveEq: `f_c=${p.fc}Hz, Q=${p.Q} | |H(f_sig)|=${hSig.toFixed(2)}, |H(f_noi)|=${hNoi.toFixed(3)} → +${snrBoostDb.toFixed(1)} dB SNR`,
          insight: sigLoss
            ? `<strong>Signal Clipped by Filter!</strong> Setting f<sub>c</sub> (${p.fc} Hz) below f<sub>sig</sub> (${p.fsig} Hz) attenuates your wanted signal! Raise f<sub>c</sub> safely above f<sub>sig</sub>!`
            : `<strong>Steep −40 dB/decade Scrubbing:</strong> Your 2nd-order filter passes <strong>${(hSig * 100).toFixed(0)}%</strong> of the ${p.fsig} Hz signal while crushing ${p.fnoi} Hz noise by <strong>${(20 * Math.log10(1 / Math.max(1e-4, hNoi))).toFixed(1)} dB</strong>!`,
          topPlot: {
            title: 'BODE FILTER MAGNITUDE |H(f)| (dB) — 2ND ORDER (−40 dB/DEC)',
            xMin: 1, xMax: 3.5, yMin: -40, yMax: 15, xLabel: 'log₁₀ Frequency (10¹ → 3 kHz)', yLabel: 'Gain (dB)',
            curves: [
              { label: '1st-Order Ref', color: '#64748B', dashed: true, pts: sample(1, 3.5, 60, lg => Math.max(-40, -10 * Math.log10(1 + Math.pow(Math.pow(10, lg) / p.fc, 2)))) },
              { label: `2nd-Order Q=${p.Q}`, color: '#34D399', pts: sample(1, 3.5, 70, lg => Math.max(-40, Math.min(15, 20 * Math.log10(evalH(Math.pow(10, lg)))))) }
            ],
            dot: { x: Math.log10(p.fc), y: Math.min(15, 20 * Math.log10(p.Q)), color: '#FBBF24', label: `f_c=${p.fc}Hz` }
          },
          scope: {
            title: 'LIVE FILTER SCOPE — Noisy Input vs Scrubbed Clean Output', yLabel: 'Volts', yMax: 2.5, unit: 'V',
            a: outWave, b: inWave, aLbl: 'Filtered Out', bLbl: 'Noisy In', aCol: '#34D399', bCol: '#FB7185'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SALLEN-KEY 2ND-ORDER ACTIVE FILTER', 150, 22);
        // Op-Amp triangle + R-R-C-C Sallen-Key topology
        gfx.drawResistor(ctx, 26, 174, 82, 174, '#FBBF24');
        gfx.drawResistor(ctx, 82, 174, 138, 174, '#FBBF24');
        gfx.drawCapacitor(ctx, 138, 174, 138, 242, '#34D399');
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(82, 174); ctx.lineTo(82, 112); ctx.lineTo(246, 112); ctx.lineTo(246, 174); ctx.stroke();
        // Op-amp symbol
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(158, 144); ctx.lineTo(222, 174); ctx.lineTo(158, 204); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 11px JetBrains Mono, monospace'; ctx.fillText('+', 168, 178); ctx.fillText('−', 168, 194);
        ctx.strokeStyle = '#38BDF8'; ctx.beginPath(); ctx.moveTo(138, 174); ctx.lineTo(158, 174); ctx.moveTo(222, 174); ctx.lineTo(274, 174); ctx.stroke();
        gfx.drawGaugeBox(ctx, `NOISE REJECTION: −${(20 * Math.log10(1 / Math.max(1e-4, r.hNoi))).toFixed(1)} dB AT ${p.fnoi} Hz`, `Signal Pass ${(r.hSig * 100).toFixed(0)}% | Type: ${p.Q < 0.85 ? 'Butterworth' : 'Chebyshev'}`, Math.min(1, r.snrBoostDb / 35), r.sigLoss ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Every Biomedical & Aerospace Sensor Needs Active Filters', title: 'Scrubbing 50/60 Hz Mains Hum & Vibration Noise', body: 'ECG heartbeat monitors, accelerometer DAQ cards, and drone IMUs use 2nd- and 4th-order Sallen-Key active filters right before the ADC to reject out-of-band noise without needing bulky inductors!' },
        { kicker: 'Governing Physics', title: 'Butterworth (Q=0.707) vs Chebyshev (Q>1)', body: '<em>Q = 0.707</em> gives maximally flat passband (zero ripple); higher <em>Q</em> gives steeper cutoff at the price of a resonant bump near <em>f<sub>c</sub></em>!' },
        { kicker: 'Filter Design Rule', title: 'Double the Order = Double the Slope', body: 'Each filter pole adds <strong>&minus;20 dB/decade</strong> roll-off—cascading two Sallen-Key stages gives a razor-sharp 4th-order &minus;80 dB/decade anti-aliasing brick wall!' }
      ]
    },

    /* EL07 */
    {
      id: 'el07', pill: 'Diode I–V', tag: 'Semiconductors', appTag: 'PN Junction Depletion & Shockley Curve',
      title: 'PN Junction Diode I–V Curve & Thermal Drift Lab',
      short: 'Bias a Silicon, Germanium, Schottky, or LED junction across temperature! Watch the depletion zone narrow in forward bias and trace the Shockley exponential curve + load line.',
      subtitle: 'See how forward threshold voltage drops by −2 mV/°C with temperature—used inside every CPU on-die thermal sensor!',
      appLabel: 'PN Junction Depletion Cutaway', schLabel: 'Diode Load-Line Circuit',
      legend: [['V_f', 'Turn-On Knee Voltage'], ['W_dep', 'Depletion Region Width'], ['−2mV/°C', 'Thermal Voltage Drift']],
      formula: 'I<sub>D</sub> = I<sub>s</sub>(e<sup>V<sub>D</sub>/(nV<sub>T</sub>)</sup> &minus; 1) &nbsp;|&nbsp; V<sub>T</sub> = kT/q &approx; 25.8 mV',
      theoryHint: 'Silicon vs Schottky Drop · LED Current Limiting · On-Chip Diode Thermometers',
      params: [
        { k: 'vs', sym: 'V_s', label: 'Bias Supply Voltage (V_s)', min: -3.0, max: 5.0, step: 0.1, def: 2.5, unit: 'V' },
        { k: 'R', sym: 'R', label: 'Current-Limit Resistor (R)', min: 20, max: 500, step: 10, def: 100, unit: 'Ω' },
        { k: 'mat', sym: 'Type', label: 'Diode Type (1=Schot, 2=Si, 3=LED)', min: 1, max: 3, step: 1, def: 2, unit: '', fmt: v => ['Schottky 0.3V', 'Silicon 0.7V', 'Blue LED 2.6V'][v - 1] },
        { k: 'T', sym: 'T', label: 'Junction Temperature (T)', min: -20, max: 125, step: 5, def: 25, unit: '°C' },
        { k: 'n', sym: 'n', label: 'Ideality Factor (n)', min: 1.0, max: 2.0, step: 0.1, def: 1.2, unit: '' }
      ],
      presets: [
        { name: 'Silicon 0.7V Forward', vals: { vs: 2.5, R: 100, mat: 2, T: 25, n: 1.2 } },
        { name: 'Low-Loss Schottky', vals: { vs: 2.5, R: 100, mat: 1, T: 25, n: 1.1 } },
        { name: 'Reverse Blocking (−2V)', vals: { vs: -2.0, R: 100, mat: 2, T: 25, n: 1.2 } }
      ],
      compute(p, t) {
        const vfBase = [0.30, 0.70, 2.55][p.mat - 1];
        const vf = Math.max(0.12, vfBase - 0.002 * (p.T - 25));
        const vt = 0.02585 * ((p.T + 273.15) / 300);
        const iMa = p.vs > vf ? ((p.vs - vf) / p.R) * 1000 : 0;
        const vd = p.vs > vf ? vf + p.n * vt * Math.log(1 + iMa / 2) : p.vs;
        const pMw = Math.max(0, vd * iMa);
        const depFrac = p.vs >= 0 ? Math.max(0.08, 0.45 * (1 - Math.min(1, p.vs / vf))) : Math.min(1, 0.45 + Math.abs(p.vs) * 0.18);
        return {
          vf, vt, iMa, vd, pMw, depFrac,
          status: p.vs < 0 ? 'Reverse Biased — Depletion Blocking!' : (iMa > 0.5 ? `✓ Conducting (${iMa.toFixed(1)} mA at ${vd.toFixed(2)} V)` : 'Below Forward Knee Voltage'),
          tone: p.vs < 0 ? 'amber' : (iMa > 0.5 ? 'good' : 'blue'),
          metrics: [
            ['Diode V_D', vd.toFixed(2) + ' V'],
            ['Forward I_D', iMa.toFixed(1) + ' mA'],
            ['Knee V_f(T)', vf.toFixed(2) + ' V'],
            ['Power Heat', pMw.toFixed(1) + ' mW']
          ],
          liveEq: `V_f(${p.T}°C)=${vf.toFixed(2)}V | Load-Line I_D = ${iMa.toFixed(1)} mA | P = ${pMw.toFixed(1)} mW`,
          insight: p.vs < 0
            ? `<strong>Reverse Blocking:</strong> Negative bias pulls electrons and holes apart, widening the insulating depletion zone so current stays near zero!`
            : `<strong>Exponential Turn-On:</strong> Once V<sub>s</sub> crosses ${vf.toFixed(2)} V, diode resistance collapses—that's why a series resistor (${p.R} &Omega;) is mandatory to prevent thermal runaway!`,
          topPlot: {
            title: 'SHOCKLEY DIODE I–V CURVE & RESISTOR LOAD LINE',
            xMin: -1, xMax: 4, yMin: 0, yMax: 50, xLabel: 'Diode Voltage V_D (V)', yLabel: 'I_D (mA)',
            curves: [
              { label: 'Diode I–V', color: '#34D399', pts: sample(-1, 4, 70, v => v <= vf - 0.15 ? 0 : Math.min(50, 2 * (Math.exp((v - vf) / (p.n * vt * 1.4)) - 1))) },
              { label: 'Load Line', color: '#FBBF24', dashed: true, pts: [[0, Math.max(0, (p.vs / p.R) * 1000)], [Math.max(0.1, p.vs), 0]] }
            ],
            dot: { x: Math.max(-1, Math.min(4, vd)), y: Math.min(50, iMa), color: '#38BDF8', label: `Q(${vd.toFixed(2)}V, ${iMa.toFixed(1)}mA)` }
          },
          scope: {
            title: 'LIVE JUNCTION CURRENT & THERMAL DRIFT (mA)', yLabel: 'mA', yMax: 60, unit: 'mA',
            a: iMa + (iMa > 0 ? 0.3 * Math.sin(t * 4) : 0), b: (p.vs > 0 ? (p.vs / p.R) * 1000 : 0), aLbl: 'I_D(mA)', bLbl: 'Short I', aCol: '#34D399', bCol: '#64748B'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('PN SEMICONDUCTOR DEPLETION ZONE', 150, 22);
        const y0 = 118, h = 112, depW = 14 + r.depFrac * 86;
        // P-type left (coral) & N-type right (cyan) + glowing insulating Depletion Zone center
        ctx.fillStyle = 'rgba(244,63,94,0.28)'; ctx.fillRect(30, y0, 120 - depW / 2, h);
        ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.fillRect(150 + depW / 2, y0, 120 - depW / 2, h);
        ctx.fillStyle = 'rgba(251,191,36,0.24)'; ctx.fillRect(150 - depW / 2, y0, depW, h);
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2; ctx.strokeRect(30, y0, 240, h);
        if (r.iMa > 0.5) gfx.drawFlowParticles(ctx, 32, 268, [146, 174, 202], t, 0.25 + r.iMa * 0.015, p.mat === 3 ? '#60A5FA' : '#34D399');
        ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillStyle = '#FB7185'; ctx.fillText('P-TYPE (+)', 70, 108);
        ctx.fillStyle = '#38BDF8'; ctx.fillText('N-TYPE (−)', 230, 108);
        ctx.fillStyle = '#FBBF24'; ctx.fillText('DEPLETION', 150, 248);
        gfx.drawGaugeBox(ctx, `DIODE CURRENT I_D = ${r.iMa.toFixed(1)} mA (V_D = ${r.vd.toFixed(2)} V)`, `Knee V_f(${p.T}°C) = ${r.vf.toFixed(2)} V | Depletion ${(r.depFrac * 100).toFixed(0)}%`, r.iMa / 50, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Schottky Diodes Power Efficient SMPS Converters', title: '0.3 V Drop vs 0.7 V Cuts Heat Loss in Half', body: 'In 5 V / 10 A power supplies, a standard Silicon diode wastes 7 W of heat (0.7 V &times; 10 A), whereas a metal-semiconductor <strong>Schottky diode</strong> cuts heat loss in half with ultra-fast nanosecond recovery!' },
        { kicker: 'Governing Physics', title: 'Built-In Barrier Potential & Thermal Sensors', body: 'Diffusion across the P–N boundary leaves behind ionized atoms creating an electric barrier (~0.7 V in Si). Because intrinsic carrier density rises with heat, forward voltage drops predictably at <strong>&minus;2 mV/&deg;C</strong>!' },
        { kicker: 'Hardware Rule', title: 'Always Include a Current-Limiting Resistor for LEDs', body: 'Above the knee voltage, tiny voltage variations trigger massive current surges—size <em>R = (V<sub>s</sub> &minus; V<sub>f</sub>) / I<sub>LED</sub></em> cleanly!' }
      ]
    },

    /* EL08 */
    {
      id: 'el08', pill: 'Bridge Rectifier', tag: 'AC-to-DC Power', appTag: 'Full-Wave Rectifier & Capacitor Ripple Filter',
      title: 'Full-Wave Bridge Rectifier & Capacitor Ripple Lab',
      short: 'Convert AC mains into smooth DC power! Compare Half-Wave vs Full-Wave bridges and size the bulk smoothing capacitor (C) to crush peak-to-peak voltage ripple.',
      subtitle: 'Observe alternating diode-pair conduction, diode drop loss (1.4 V), and exact ripple formula V_r ≈ I_L / (2 f C) live on the oscilloscope.',
      appLabel: '4-Diode Bridge Conduction', schLabel: 'Rectifier & Bulk Cap Schematic',
      legend: [['V_dc', 'Smoothed DC Output'], ['V_r(pp)', 'Peak-to-Peak Ripple'], ['2f = 100Hz', 'Full-Wave Ripple Freq']],
      formula: 'V<sub>r,pp</sub> &approx; I<sub>L</sub> / (2&middot;f&middot;C) &nbsp;|&nbsp; V<sub>dc</sub> &approx; V<sub>pk</sub> &minus; 1.4 &minus; V<sub>r,pp</sub>/2',
      theoryHint: 'Laptop Chargers · Linear Power Supplies · Capacitor Surge Current',
      params: [
        { k: 'vac', sym: 'V_rms', label: 'Transformer AC (V_rms)', min: 6, max: 36, step: 1, def: 15, unit: 'V' },
        { k: 'C', sym: 'C', label: 'Filter Capacitor (C)', min: 50, max: 4700, step: 50, def: 1000, unit: 'µF' },
        { k: 'rl', sym: 'R_L', label: 'DC Load Resistance (R_L)', min: 20, max: 500, step: 10, def: 120, unit: 'Ω' },
        { k: 'f', sym: 'f', label: 'AC Mains Frequency (f)', min: 50, max: 60, step: 10, def: 50, unit: 'Hz' },
        { k: 'fw', sym: 'Mode', label: 'Rectifier (1=Half, 2=Full Bridge)', min: 1, max: 2, step: 1, def: 2, unit: '', fmt: v => v === 2 ? 'Full-Wave' : 'Half-Wave' }
      ],
      presets: [
        { name: 'Clean 18V DC Supply', vals: { vac: 15, C: 2200, rl: 150, f: 50, fw: 2 } },
        { name: 'Heavy Ripple (Small Cap!)', vals: { vac: 15, C: 150, rl: 60, f: 50, fw: 2 }, warn: true },
        { name: 'Half-Wave Comparison', vals: { vac: 15, C: 1000, rl: 120, f: 50, fw: 1 } }
      ],
      compute(p, t) {
        const vPk = p.vac * Math.SQRT2 - (p.fw === 2 ? 1.4 : 0.7);
        const iDc = Math.max(0.01, vPk / p.rl);
        const vr = Math.min(vPk * 0.9, iDc / (p.fw * p.f * p.C * 1e-6));
        const vDc = Math.max(0.5, vPk - vr / 2);
        const ripPct = (vr / vDc) * 100;
        const ph = (t * 2.8) % (2 * Math.PI);
        const acNow = p.vac * Math.SQRT2 * Math.sin(ph);
        // Smooth sawtooth discharge between rectified peaks
        const subPh = p.fw === 2 ? (ph % Math.PI) : ph;
        const dcNow = Math.max(Math.abs(acNow) - 1.4, vPk - vr * (subPh / (p.fw === 2 ? Math.PI : 2 * Math.PI)));
        return {
          vPk, iDc, vr, vDc, ripPct, acNow, dcNow,
          status: ripPct > 12 ? `⚠ Excessive Ripple (${ripPct.toFixed(1)}%!) — Raise C` : `✓ Smooth DC (${vDc.toFixed(1)} V, Ripple ${ripPct.toFixed(1)}%)`,
          tone: ripPct > 12 ? 'warn' : 'good',
          metrics: [
            ['Average V_DC', vDc.toFixed(2) + ' V'],
            ['Ripple V_pp', vr.toFixed(2) + ' V'],
            ['Ripple Factor', ripPct.toFixed(1) + '%'],
            ['Load Current', (iDc * 1000).toFixed(0) + ' mA']
          ],
          liveEq: `V_pk=${vPk.toFixed(1)}V | V_ripple = I/(${p.fw}fC) = ${vr.toFixed(2)} Vpp → V_DC = ${vDc.toFixed(1)} V`,
          insight: ripPct > 12
            ? `<strong>Dirty DC Rail (${ripPct.toFixed(1)}% Ripple)!</strong> Small capacitor (${p.C} &micro;F) discharges deeply between AC peaks—causing 100 Hz audio hum or microcontroller resets! Increase <strong>C</strong> or switch to Full-Wave!`
            : `<strong>Full-Wave Advantage:</strong> Rectifying both AC halves doubles ripple frequency to <strong>${p.fw * p.f} Hz</strong>, cutting ripple in half compared to a single-diode half-wave rectifier!`,
          topPlot: {
            title: 'PEAK-TO-PEAK RIPPLE V_r (V) vs FILTER CAPACITOR C (µF)',
            xMin: 100, xMax: 4700, yMin: 0, yMax: Math.max(6, Math.ceil(vPk * 0.7)), xLabel: 'Filter Cap C (µF)', yLabel: 'Ripple (V)',
            curves: [
              { label: 'Half-Wave', color: '#FB7185', dashed: true, pts: sample(100, 4700, 60, c => Math.min(vPk * 0.7, iDc / (p.f * c * 1e-6))) },
              { label: 'Full-Wave', color: '#34D399', pts: sample(100, 4700, 60, c => Math.min(vPk * 0.7, iDc / (2 * p.f * c * 1e-6))) }
            ],
            dot: { x: p.C, y: Math.min(vPk * 0.7, vr), color: ripPct > 12 ? '#FB7185' : '#34D399', label: `${vr.toFixed(2)}Vpp` }
          },
          scope: {
            title: 'LIVE RECTIFIER OSCILLOSCOPE — AC Input vs Filtered DC', yLabel: 'Volts', yMax: Math.ceil(p.vac * 1.6), unit: 'V',
            a: dcNow, b: acNow, aLbl: 'DC Out', bLbl: 'AC In', aCol: '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.fw === 2 ? '4-DIODE FULL-WAVE BRIDGE' : 'SINGLE-DIODE HALF-WAVE', 150, 22);
        const cx = 132, cy = 166, pos = r.acNow >= 0;
        // Diamond bridge geometry lighting active diode pairs live!
        const pts = [[cx, cy - 58], [cx + 58, cy], [cx, cy + 58], [cx - 58, cy]];
        [[0, 1, pos], [2, 3, pos], [3, 0, !pos && p.fw === 2], [1, 2, !pos && p.fw === 2]].forEach(([a, b, act]) => {
          ctx.strokeStyle = act ? '#34D399' : '#475569'; ctx.lineWidth = act ? 3.5 : 1.8;
          ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
        });
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(pos ? 'AC + HALF' : 'AC − HALF', cx, cy + 4);
        gfx.drawCapacitor(ctx, 232, 126, 232, 206, '#38BDF8');
        ctx.fillStyle = '#38BDF8'; ctx.fillText(`${p.C}µF`, 232, 224);
        gfx.drawGaugeBox(ctx, `DC OUTPUT = ${r.vDc.toFixed(1)} V | RIPPLE = ${r.vr.toFixed(2)} Vpp`, `Load ${(r.iDc * 1000).toFixed(0)} mA | Ripple Freq = ${p.fw * p.f} Hz`, 1 - Math.min(1, r.ripPct / 30), r.ripPct > 12 ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Inside Every AC Wall Adapter & Power Supply', title: 'Bridge Rectification + Bulk Electrolytic Smoothing', body: 'Every AC-powered electronic device starts by rectifying 50/60 Hz mains into pulsating DC with a 4-diode bridge, then smoothing peaks with an aluminum electrolytic bulk capacitor!' },
        { kicker: 'Governing Physics', title: 'Why Peak Capacitor Charging Spikes Matter', body: 'Because the capacitor only recharges during narrow peak tips of the sine wave, diodes experience brief charging current spikes 5–10&times; larger than average DC load current!' },
        { kicker: 'Sizing Formula', title: 'Rule of Thumb for Bulk Capacitance', body: 'To keep ripple below 1 V<sub>pp</sub> at 1 A load on 50 Hz full-wave mains requires <em>C &ge; 1 / (2 &times; 50 &times; 1) = 10,000 &micro;F</em>!' }
      ]
    },

    /* EL09 */
    {
      id: 'el09', pill: 'Zener Regulator', tag: 'Voltage Regulation', appTag: 'Zener Breakdown Shunt Voltage Reference',
      title: 'Zener Diode Voltage Regulator & Load Regulation Lab',
      short: 'Keep output locked rock-steady at V_Z even as input supply swings and ripples! Watch shunt Zener current (I_Z) absorb excess current—or drop out of regulation.',
      subtitle: 'Size the series ballast resistor (R_s) properly so the Zener neither drops out at heavy load nor overheats at no-load.',
      appLabel: 'Shunt Regulator Current Split', schLabel: 'Line & Load Regulation Map',
      legend: [['V_Z', 'Clamped Zener Voltage'], ['I_Z = I_s − I_L', 'Shunt Current Margin'], ['P_Z', 'Zener Thermal Dissipation']],
      formula: 'I<sub>s</sub> = (V<sub>in</sub> &minus; V<sub>Z</sub>)/R<sub>s</sub> &nbsp;|&nbsp; I<sub>Z</sub> = I<sub>s</sub> &minus; V<sub>Z</sub>/R<sub>L</sub> &nbsp;|&nbsp; P<sub>Z</sub> = V<sub>Z</sub>I<sub>Z</sub>',
      theoryHint: 'Precision Voltage References · Automotive Overvoltage Clamps · ESD Protection',
      params: [
        { k: 'vin', sym: 'V_in', label: 'Unregulated Input (V_in)', min: 4, max: 24, step: 0.5, def: 14, unit: 'V' },
        { k: 'vz', sym: 'V_Z', label: 'Zener Breakdown (V_Z)', min: 3.3, max: 12.0, step: 0.3, def: 5.1, unit: 'V' },
        { k: 'rs', sym: 'R_s', label: 'Series Resistor (R_s)', min: 40, max: 500, step: 10, def: 150, unit: 'Ω' },
        { k: 'rl', sym: 'R_L', label: 'Load Resistance (R_L)', min: 60, max: 1000, step: 20, def: 240, unit: 'Ω' },
        { k: 'rip', sym: 'ΔV_in', label: 'Input Supply Ripple', min: 0, max: 4, step: 0.5, def: 2.0, unit: 'Vpp' }
      ],
      presets: [
        { name: 'Rock-Steady 5.1V Reg', vals: { vin: 14, vz: 5.1, rs: 150, rl: 240, rip: 2.0 } },
        { name: 'Drop-Out Failure!', vals: { vin: 7.5, vz: 5.1, rs: 220, rl: 120, rip: 1.5 }, warn: true },
        { name: 'Zener Overheat (>500mW)', vals: { vin: 22, vz: 9.0, rs: 80, rl: 800, rip: 1.0 }, warn: true }
      ],
      compute(p, t) {
        const vDiv = p.vin * (p.rl / (p.rs + p.rl));
        const reg = vDiv >= p.vz;
        const vOut = reg ? p.vz : vDiv;
        const iS = (p.vin - vOut) / p.rs;
        const iL = vOut / p.rl;
        const iZ = reg ? Math.max(0, iS - iL) : 0;
        const pZmw = vOut * iZ * 1000;
        const hot = pZmw > 500;
        const vinWave = p.vin + (p.rip / 2) * Math.sin(t * 3.5);
        const voutWave = (vinWave * (p.rl / (p.rs + p.rl))) >= p.vz ? p.vz + 0.03 * (vinWave - p.vin) : vinWave * (p.rl / (p.rs + p.rl));
        return {
          reg, vOut, iS, iL, iZ, pZmw, hot, vinWave, voutWave,
          status: !reg ? '⚠ OUT OF REGULATION (V_in Too Low / Load Too Heavy!)' : (hot ? `⚠ ZENER OVERHEATING (${Math.round(pZmw)} mW > 500 mW!)` : `✓ Locked at ${p.vz.toFixed(1)} V (I_Z=${(iZ * 1000).toFixed(0)} mA)`),
          tone: !reg || hot ? 'warn' : 'good',
          metrics: [
            ['Output V_out', vOut.toFixed(2) + ' V'],
            ['Zener Current I_Z', (iZ * 1000).toFixed(1) + ' mA'],
            ['Load Current I_L', (iL * 1000).toFixed(1) + ' mA'],
            ['Zener Heat P_Z', Math.round(pZmw) + ' mW']
          ],
          liveEq: `I_s=${(iS*1000).toFixed(0)}mA = I_Z(${(iZ*1000).toFixed(0)}mA) + I_L(${(iL*1000).toFixed(0)}mA) | P_Z = ${Math.round(pZmw)} mW`,
          insight: !reg
            ? `<strong>Dropout!</strong> Open divider voltage (${vDiv.toFixed(2)} V) fell below V<sub>Z</sub> (${p.vz} V)—so the Zener turned OFF and input ripple leaks straight into the output!`
            : (hot ? `<strong>Thermal Overload!</strong> Shunt Zener is burning <strong>${Math.round(pZmw)} mW</strong> (above typical 500 mW glass package limit)! Increase series resistor <strong>R<sub>s</sub></strong>!`
              : `<strong>Clean Shunt Regulation:</strong> Despite ${p.rip} V<sub>pp</sub> input ripple, output stays locked flat at <strong>${p.vz.toFixed(1)} V</strong> as the Zener absorbs every current fluctuation!`),
          topPlot: {
            title: 'LINE REGULATION CURVE V_out vs V_in (CLAMP KNEE)',
            xMin: 0, xMax: 24, yMin: 0, yMax: 15, xLabel: 'Input Voltage V_in (V)', yLabel: 'V_out (V)',
            curves: [{ label: 'V_out(V_in)', color: '#34D399', pts: sample(0, 24, 60, vi => Math.min(p.vz, vi * (p.rl / (p.rs + p.rl)))) }],
            dot: { x: p.vin, y: Math.min(15, vOut), color: !reg || hot ? '#FB7185' : '#34D399', label: `${vOut.toFixed(2)}V` }
          },
          scope: {
            title: 'LIVE RIPPLE REJECTION — Noisy V_in vs Clamped V_out', yLabel: 'Volts', yMax: 25, unit: 'V',
            a: voutWave, b: vinWave, aLbl: 'Reg V_out', bLbl: 'Noisy V_in', aCol: !reg ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ZENER SHUNT VOLTAGE REGULATOR', 150, 22);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(32, 114); ctx.lineTo(74, 114); ctx.moveTo(148, 114); ctx.lineTo(246, 114); ctx.moveTo(32, 236); ctx.lineTo(246, 236); ctx.stroke();
        gfx.drawResistor(ctx, 74, 114, 148, 114, '#FBBF24');
        // Zener diode vertical shunt
        ctx.strokeStyle = r.reg ? (r.hot ? '#FB7185' : '#34D399') : '#64748B'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(168, 114); ctx.lineTo(168, 236); ctx.stroke();
        ctx.fillStyle = r.reg ? (r.hot ? '#FB7185' : '#34D399') : '#64748B';
        ctx.beginPath(); ctx.moveTo(156, 186); ctx.lineTo(180, 186); ctx.lineTo(168, 162); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(154, 158); ctx.lineTo(158, 162); ctx.lineTo(178, 162); ctx.lineTo(182, 166); ctx.stroke();
        gfx.drawResistor(ctx, 246, 114, 246, 236, '#38BDF8');
        gfx.drawFlowParticles(ctx, 32, 168, [114], t, 0.3 + r.iS * 4, '#FBBF24');
        ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillStyle = '#34D399'; ctx.fillText(`I_Z=${(r.iZ * 1000).toFixed(0)}mA`, 168, 254);
        ctx.fillStyle = '#38BDF8'; ctx.fillText(`I_L=${(r.iL * 1000).toFixed(0)}mA`, 246, 254);
        gfx.drawGaugeBox(ctx, `ZENER HEAT = ${Math.round(r.pZmw)} / 500 mW RATING`, `V_out = ${r.vOut.toFixed(2)} V | Status: ${r.reg ? 'CLAMPED' : 'DROPOUT'}`, r.pZmw / 500, r.hot || !r.reg ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why 5.6 V Zeners Are Temperature-Compensated', title: 'Zener Tunneling vs Avalanche Breakdown', body: 'Below 5 V, quantum Zener tunneling has a negative temperature coefficient; above 6 V, Avalanche breakdown has a positive one—so a <strong>5.6 V Zener</strong> cancels both for near-zero thermal drift!' },
        { kicker: 'Governing Physics', title: 'Worst-Case Sizing Window', body: 'Always verify two extremes: (1) minimum <em>V<sub>in</sub></em> &amp; max load current must still keep <em>I<sub>Z</sub> &ge; 5 mA</em>; (2) maximum <em>V<sub>in</sub></em> &amp; zero load must keep <em>P<sub>Z</sub> &lt; P<sub>max</sub></em>!' },
        { kicker: 'Modern Upgrade', title: 'Zener + Transistor Pass Buffer', body: 'For high load currents, use a Zener to hold the base of an NPN pass transistor—creating a low-power series linear regulator!' }
      ]
    },

    /* EL10 */
    {
      id: 'el10', pill: 'BJT Amplifier', tag: 'Transistor Circuits', appTag: 'Common-Emitter Q-Point & Waveform Clipping',
      title: 'BJT Common-Emitter Amplifier & Q-Point Clipping Lab',
      short: 'Bias an NPN transistor on its I_C–V_CE DC Load Line! Drive a small AC audio signal and watch symmetric amplification—or harsh Saturation & Cutoff clipping!',
      subtitle: 'See why centering the Q-point right at V_CE ≈ V_CC/2 unlocks maximum undistorted voltage swing and gain A_v = −g_m R_C.',
      appLabel: 'BJT Amplifier Stage & Q-Point', schLabel: 'I_C–V_CE Load Line & Clipping',
      legend: [['Q-Point', 'DC Operating Bias (V_CE, I_C)'], ['A_v', 'Inverted Voltage Gain'], ['Clip', 'Saturation / Cutoff Distortion']],
      formula: 'I<sub>C</sub> = &beta;&middot;I<sub>B</sub> &nbsp;|&nbsp; V<sub>CE</sub> = V<sub>CC</sub> &minus; I<sub>C</sub>R<sub>C</sub> &nbsp;|&nbsp; A<sub>v</sub> &approx; &minus;g<sub>m</sub>R<sub>C</sub>',
      theoryHint: 'Audio Preamps · RF Low-Noise Amplifiers · Class-A Distortion Analysis',
      params: [
        { k: 'rb', sym: 'R_B', label: 'Base Bias Resistor (R_B)', min: 60, max: 600, step: 10, def: 220, unit: 'kΩ' },
        { k: 'rc', sym: 'R_C', label: 'Collector Resistor (R_C)', min: 0.5, max: 5.0, step: 0.1, def: 2.0, unit: 'kΩ' },
        { k: 'vin', sym: 'v_in', label: 'AC Input Signal (mV_pk)', min: 5, max: 120, step: 5, def: 25, unit: 'mV' },
        { k: 'beta', sym: 'β', label: 'Current Gain (β / h_FE)', min: 40, max: 250, step: 10, def: 120, unit: '' },
        { k: 'vcc', sym: 'V_CC', label: 'Collector Supply (V_CC)', min: 6, max: 18, step: 1, def: 12, unit: 'V' }
      ],
      presets: [
        { name: 'Centered Class-A (Clean)', vals: { rb: 220, rc: 2.0, vin: 20, beta: 120, vcc: 12 } },
        { name: 'Saturation Clipping!', vals: { rb: 90, rc: 2.4, vin: 40, beta: 140, vcc: 12 }, warn: true },
        { name: 'Cutoff Distortion!', vals: { rb: 520, rc: 1.5, vin: 60, beta: 90, vcc: 12 }, warn: true }
      ],
      compute(p, t) {
        const ibUa = ((p.vcc - 0.7) / (p.rb * 1000)) * 1e6;
        const icMaxMa = p.vcc / p.rc;
        const icMa = Math.min(icMaxMa * 0.98, (p.beta * ibUa) / 1000);
        const vce = Math.max(0.2, p.vcc - icMa * p.rc);
        const gm = icMa / 25.8; // A/V -> mA/mV
        const av = -(gm * p.rc * 1000) / (1 + 0.08 * gm * p.rc * 1000); // realistic finite gain
        const vSig = (p.vin / 1000) * Math.sin(t * 4);
        const vOutIdeal = vce + av * vSig;
        const vOutClip = Math.max(0.2, Math.min(p.vcc, vOutIdeal));
        const clipped = Math.abs(vOutIdeal - vOutClip) > 0.15 || vce < 1.2 || vce > p.vcc - 1.2;
        return {
          ibUa, icMa, icMaxMa, vce, av, vSig, vOutClip, clipped,
          status: clipped ? `⚠ OUTPUT CLIPPING! (${vce < p.vcc / 2 ? 'Saturation' : 'Cutoff'})` : `✓ Clean Inverted Gain A_v = ${av.toFixed(1)}×`,
          tone: clipped ? 'warn' : 'good',
          metrics: [
            ['Q-Point V_CE', vce.toFixed(2) + ' V'],
            ['Collector I_C', icMa.toFixed(2) + ' mA'],
            ['Voltage Gain A_v', av.toFixed(1) + '×'],
            ['Base I_B', ibUa.toFixed(0) + ' µA']
          ],
          liveEq: `Q(${vce.toFixed(1)}V, ${icMa.toFixed(2)}mA) | g_m=${(gm*1000).toFixed(0)} mS → A_v = ${av.toFixed(1)}×`,
          insight: clipped
            ? `<strong>Waveform Clipping!</strong> Q-point (V<sub>CE</sub> = ${vce.toFixed(1)} V) sits too close to ${vce < p.vcc / 2 ? '0.2 V Saturation' : p.vcc + ' V Cutoff'}, slicing off the peaks of your amplified audio wave! Adjust <strong>R<sub>B</sub></strong> to center V<sub>CE</sub> near ${(p.vcc / 2).toFixed(1)} V!`
            : `<strong>180&deg; Phase Inversion:</strong> Notice the amplified output wave rises when input falls—centered cleanly at V<sub>CE</sub> = ${vce.toFixed(1)} V with gain <strong>${Math.abs(av).toFixed(1)}&times;</strong>!`,
          topPlot: {
            title: 'BJT OUTPUT CHARACTERISTICS & DC LOAD LINE (Q-POINT)',
            xMin: 0, xMax: p.vcc, yMin: 0, yMax: Math.max(6, Math.ceil(icMaxMa * 1.15)), xLabel: 'V_CE (V)', yLabel: 'I_C (mA)',
            curves: [
              { label: 'DC Load Line', color: '#FBBF24', pts: [[0, icMaxMa], [p.vcc, 0]] },
              { label: `I_B = ${ibUa.toFixed(0)}µA`, color: '#38BDF8', pts: sample(0, p.vcc, 45, v => Math.min(icMaxMa * 1.1, ((p.beta * ibUa) / 1000) * (1 - Math.exp(-v / 0.25)) * (1 + 0.015 * v))) }
            ],
            dot: { x: vce, y: icMa, color: clipped ? '#FB7185' : '#34D399', label: `Q(${vce.toFixed(1)}V)` }
          },
          scope: {
            title: 'LIVE AMPLIFIER SCOPE — Input (scaled) vs Inverted V_out', yLabel: 'Volts', yMax: p.vcc, unit: 'V',
            a: vOutClip - p.vcc / 2, b: vSig * 40, aLbl: 'v_out (AC)', bLbl: 'v_in ×40', aCol: clipped ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('COMMON-EMITTER NPN AMPLIFIER', 150, 22);
        // NPN transistor circle + Collector R_C + Base R_B
        const cx = 166, cy = 186;
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, 56); ctx.lineTo(cx, 90); ctx.moveTo(cx, 152); ctx.lineTo(cx, 260); ctx.moveTo(46, 186); ctx.lineTo(148, 186); ctx.stroke();
        gfx.drawResistor(ctx, cx, 90, cx, 152, '#FBBF24');
        gfx.drawResistor(ctx, 74, 186, 134, 186, '#38BDF8');
        ctx.fillStyle = 'rgba(52,211,153,0.16)'; ctx.strokeStyle = r.clipped ? '#FB7185' : '#34D399'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(cx - 8, cy - 12); ctx.lineTo(cx - 8, cy + 12); ctx.moveTo(cx - 8, cy - 5); ctx.lineTo(cx + 8, cy - 16); ctx.moveTo(cx - 8, cy + 5); ctx.lineTo(cx + 8, cy + 16); ctx.stroke();
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`+V_CC=${p.vcc}V`, cx, 48);
        gfx.drawGaugeBox(ctx, `Q-POINT HEADROOM (V_CE = ${r.vce.toFixed(1)} / ${p.vcc} V)`, `Gain A_v = ${r.av.toFixed(1)}× | Status: ${r.clipped ? 'CLIPPING!' : 'LINEAR'}`, r.vce / p.vcc, r.clipped ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Foundation of Analog Audio & RF Electronics', title: 'Why Q-Point Biasing Prevents Distortion', body: 'An NPN transistor only amplifies linearly inside its Active Region (<em>0.3 V &lt; V<sub>CE</sub> &lt; V<sub>CC</sub></em>). Centering the DC Q-point at half supply maximizes clean output swing before hitting Saturation or Cutoff!' },
        { kicker: 'Governing Physics', title: 'Transconductance g_m = I_C / V_T', body: 'Small-signal gain scales directly with bias current <em>I<sub>C</sub></em>. Adding a small emitter resistor <em>R<sub>E</sub></em> stabilizes Q-point against temperature and &beta; variation across production transistors!' },
        { kicker: 'Design Rule', title: 'Voltage-Divider Bias Beats Fixed R_B', body: 'Because BJT &beta; varies 2–3&times; from chip to chip, industrial designs use a 4-resistor voltage-divider + emitter degeneration to lock Q-point independently of &beta;!' }
      ]
    },

    /* EL11 */
    {
      id: 'el11', pill: 'Power MOSFET', tag: 'Power Semiconductors', appTag: 'EV Inverter MOSFET Conduction & Switching Loss',
      title: 'Power MOSFET Channel, R_DS(on) & PWM Thermal Loss Lab',
      short: 'Drive a power MOSFET gate from cutoff through Triode into Saturation! Balance conduction loss (I²R_DS) vs high-frequency PWM switching loss and junction temperature.',
      subtitle: 'See why EV traction inverters and drone ESCs need strong 10–12 V gate drivers—and why raising PWM frequency trades smaller inductors for higher heat!',
      appLabel: 'MOSFET Inversion Channel Cutaway', schLabel: 'I_D–V_DS Curves & Thermal Budget',
      legend: [['V_GS > V_th', 'Inversion Channel Formed'], ['P_cond', 'I²·R_DS(on) Heat'], ['P_sw', '½ V·I·t_sw·f_sw Heat']],
      formula: 'P<sub>tot</sub> = D&middot;I<sub>D</sub>&sup2;R<sub>DS(on)</sub> + &frac12;V<sub>DS</sub>I<sub>D</sub>(t<sub>r</sub>+t<sub>f</sub>)f<sub>sw</sub>',
      theoryHint: 'EV SiC Inverters · Drone BLDC ESCs · Gate Driver Sizing & Heatsinks',
      params: [
        { k: 'vgs', sym: 'V_GS', label: 'Gate Drive Voltage (V_GS)', min: 0, max: 15, step: 0.5, def: 10, unit: 'V' },
        { k: 'id', sym: 'I_D', label: 'Load Current (I_D)', min: 2, max: 60, step: 2, def: 20, unit: 'A' },
        { k: 'fsw', sym: 'f_sw', label: 'PWM Switching Freq', min: 5, max: 250, step: 5, def: 40, unit: 'kHz' },
        { k: 'vds', sym: 'V_bus', label: 'DC Bus Voltage', min: 12, max: 120, step: 6, def: 48, unit: 'V' },
        { k: 'rdson', sym: 'R_ds', label: 'Rated R_DS(on) at 10V', min: 2, max: 40, step: 2, def: 8, unit: 'mΩ' }
      ],
      presets: [
        { name: 'Cool Drone ESC (10V Gate)', vals: { vgs: 10, id: 20, fsw: 32, vds: 24, rdson: 6 } },
        { name: 'Under-Driven Gate (4.5V!)', vals: { vgs: 4.5, id: 24, fsw: 40, vds: 48, rdson: 10 }, warn: true },
        { name: '200 kHz Switching Heat', vals: { vgs: 12, id: 30, fsw: 200, vds: 96, rdson: 8 }, warn: true }
      ],
      compute(p, t) {
        const vth = 3.0;
        const ov = Math.max(0, p.vgs - vth);
        const effR = ov < 0.2 ? 999 : (p.rdson / 1000) * Math.max(0.85, 7 / ov);
        const pCond = ov < 0.2 ? 0 : 0.5 * p.id * p.id * effR;
        const tSw = 80e-9; // 80 ns rise+fall
        const pSw = ov < 0.2 ? 0 : 0.5 * p.vds * p.id * tSw * (p.fsw * 1000);
        const pTot = pCond + pSw;
        const tj = 25 + pTot * 12; // 12 °C/W heatsink
        const hot = tj > 125 || (p.vgs > vth && p.vgs < 6);
        return {
          vth, ov, effR, pCond, pSw, pTot, tj, hot,
          status: ov < 0.2 ? 'MOSFET OFF (V_GS < V_th = 3.0 V)' : (tj > 125 ? `⚠ THERMAL RUNAWAY! (T_J = ${Math.round(tj)}°C)` : `✓ Cool Operation (T_J = ${Math.round(tj)}°C)`),
          tone: tj > 125 ? 'warn' : (ov < 0.2 ? 'blue' : 'good'),
          metrics: [
            ['Conduction Loss', pCond.toFixed(2) + ' W'],
            ['Switching Loss', pSw.toFixed(2) + ' W'],
            ['Total Heat', pTot.toFixed(2) + ' W'],
            ['Junction Temp', Math.round(tj) + ' °C']
          ],
          liveEq: `R_DS(eff)=${ov < 0.2 ? '∞' : (effR*1000).toFixed(1)+' mΩ'} | P_cond=${pCond.toFixed(1)}W + P_sw=${pSw.toFixed(1)}W = ${pTot.toFixed(1)}W → T_J=${Math.round(tj)}°C`,
          insight: ov < 0.2
            ? `<strong>Channel Pinched OFF:</strong> V<sub>GS</sub> (${p.vgs} V) is below threshold V<sub>th</sub> (3.0 V)—no electron inversion channel exists!`
            : (hot ? `<strong>Excessive MOSFET Heat (${Math.round(tj)}&deg;C)!</strong> ${p.vgs < 6 ? 'Weak gate voltage leaves the channel half-open with huge R_DS!' : 'High PWM frequency (' + p.fsw + ' kHz) makes switching losses explode!'} Drive Gate to 10–12 V or lower f<sub>sw</sub>!`
              : `<strong>Efficient Switching:</strong> Full 10–12 V gate enhancement drops R<sub>DS(on)</sub> to <strong>${(effR * 1000).toFixed(1)} m&Omega;</strong>—keeping efficiency above ${(100 * (1 - pTot / Math.max(10, p.vds * p.id * 0.5))).toFixed(1)}%!`),
          topPlot: {
            title: 'CONDUCTION vs SWITCHING LOSS (W) vs PWM FREQUENCY (kHz)',
            xMin: 5, xMax: 250, yMin: 0, yMax: Math.max(10, Math.ceil(pTot * 1.4)), xLabel: 'PWM Frequency f_sw (kHz)', yLabel: 'Power (W)',
            curves: [
              { label: 'Total Loss', color: '#FB7185', pts: sample(5, 250, 50, f => pCond + 0.5 * p.vds * p.id * tSw * f * 1000) },
              { label: 'Conduction I²R', color: '#38BDF8', dashed: true, pts: [[5, pCond], [250, pCond]] }
            ],
            dot: { x: p.fsw, y: pTot, color: hot ? '#FB7185' : '#34D399', label: `${pTot.toFixed(1)}W` }
          },
          botPlot: {
            title: 'MOSFET I_D vs V_DS FAMILY CURVE (TRIODE → SATURATION)',
            xMin: 0, xMax: 12, yMin: 0, yMax: 65, xLabel: 'Drain-Source V_DS (V)', yLabel: 'I_D (A)',
            curves: [{
              label: `V_GS = ${p.vgs}V`, color: '#34D399',
              pts: sample(0, 12, 50, v => ov < 0.2 ? 0 : Math.min(65, (v < ov ? 2.4 * (ov * v - 0.5 * v * v) : 1.2 * ov * ov) * 1.1))
            }]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('N-CHANNEL POWER MOSFET CUTAWAY', 150, 22);
        // P-substrate, N+ Source, N+ Drain, Oxide, Gate metal
        ctx.fillStyle = 'rgba(244,63,94,0.22)'; ctx.fillRect(32, 134, 236, 114);
        ctx.fillStyle = 'rgba(56,189,248,0.45)'; ctx.fillRect(42, 134, 54, 46); ctx.fillRect(204, 134, 54, 46);
        // Gate oxide + metal plate
        ctx.fillStyle = '#94A3B8'; ctx.fillRect(92, 122, 116, 12);
        ctx.fillStyle = r.ov > 0.2 ? '#FBBF24' : '#475569'; ctx.fillRect(98, 108, 104, 14);
        // Induced glowing electron channel proportional to V_GS - V_th!
        if (r.ov > 0.2) {
          const chH = Math.min(26, 4 + r.ov * 2.2);
          ctx.fillStyle = 'rgba(52,211,153,0.65)'; ctx.fillRect(96, 134, 108, chH);
          gfx.drawFlowParticles(ctx, 48, 252, [144], t, 0.35 + p.id * 0.015, '#FEF08A');
        }
        ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillStyle = '#F8FAFC';
        ctx.fillText(`GATE (${p.vgs}V)`, 150, 98);
        ctx.fillText('SRC', 69, 160); ctx.fillText('DRN', 231, 160);
        gfx.drawGaugeBox(ctx, `JUNCTION TEMP T_J = ${Math.round(r.tj)}°C (LIMIT 150°C)`, `Cond: ${r.pCond.toFixed(1)}W | Sw: ${r.pSw.toFixed(1)}W | Total ${r.pTot.toFixed(1)}W`, r.tj / 150, r.hot ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Silicon Carbide (SiC) MOSFETs Boost EV Range 8%', title: 'Crushing Switching & Conduction Heat', body: 'Tesla Model 3/Y and modern 800 V EVs replaced IGBTs with SiC MOSFETs—achieving ultra-low <em>R<sub>DS(on)</sub></em> and sub-30 ns switching edges that slash inverter waste heat!' },
        { kicker: 'Governing Physics', title: 'Never Drive a Standard MOSFET With 3.3 V GPIO!', body: 'A 3.3 V microcontroller pin barely cracks open a standard power MOSFET, leaving it trapped in high-resistance linear mode where it instantly burns up—use logic-level MOSFETs or dedicated 10–12 V gate drivers!' },
        { kicker: 'Thermal Rule', title: 'Junction Temp T_J = T_amb + P · R_θJA', body: 'Keep silicon junction temperature below 125°C for long lifetime—note that MOSFET <em>R<sub>DS(on)</sub></em> roughly doubles at 150°C!' }
      ]
    },

    /* EL12 */
    {
      id: 'el12', pill: 'Op-Amp Slew', tag: 'Analog ICs', appTag: 'Op-Amp Gain, Rail Clipping & Slew-Rate Distortion',
      title: 'Op-Amp Amplifier, Rail Clipping & Slew-Rate Lab',
      short: 'Configure an Inverting or Non-Inverting Op-Amp! Push amplitude into supply-rail clipping and push frequency past Full-Power Bandwidth to see classic triangular Slew-Rate distortion!',
      subtitle: 'Master the two real-world limits of every Op-Amp (LM741 vs modern rail-to-rail CMOS): Voltage Supply Saturation and finite Slew Rate (V/µs).',
      appLabel: 'Op-Amp Virtual Ground Circuit', schLabel: 'Gain & Slew-Rate Envelope',
      legend: [['G = 1+R_f/R_in', 'Closed-Loop Gain'], ['±V_cc', 'Output Rail Clipping'], ['SR (V/µs)', 'Max Output Slope dV/dt']],
      formula: 'A<sub>CL</sub> = &minus;R<sub>f</sub>/R<sub>in</sub> (Inv) &nbsp;|&nbsp; f<sub>FPBW</sub> = SR / (2&pi;V<sub>pk</sub>)',
      theoryHint: 'Audio Mixers · LM741 vs OPA2134 · Full-Power Slew Bandwidth',
      params: [
        { k: 'rf', sym: 'R_f', label: 'Feedback Resistor (R_f)', min: 1, max: 100, step: 1, def: 20, unit: 'kΩ' },
        { k: 'rin', sym: 'R_in', label: 'Input Resistor (R_in)', min: 1, max: 20, step: 1, def: 4, unit: 'kΩ' },
        { k: 'vin', sym: 'V_in', label: 'Input Peak Voltage (V_in)', min: 0.2, max: 5.0, step: 0.2, def: 1.4, unit: 'V' },
        { k: 'f', sym: 'f', label: 'Signal Frequency (f)', min: 1, max: 120, step: 2, def: 15, unit: 'kHz' },
        { k: 'sr', sym: 'SR', label: 'Op-Amp Slew Rate (SR)', min: 0.5, max: 15.0, step: 0.5, def: 1.5, unit: 'V/µs' }
      ],
      presets: [
        { name: 'Clean 5× Amplifier', vals: { rf: 20, rin: 4, vin: 1.4, f: 15, sr: 5.0 } },
        { name: 'Supply Rail Clipping!', vals: { rf: 40, rin: 4, vin: 2.0, f: 10, sr: 5.0 }, warn: true },
        { name: 'LM741 Slew Triangle!', vals: { rf: 20, rin: 4, vin: 1.6, f: 75, sr: 0.5 }, warn: true }
      ],
      compute(p, t) {
        const gain = p.rf / p.rin;
        const vPeakIdeal = gain * p.vin;
        const vRail = 12.0;
        const vPeak = Math.min(vRail, vPeakIdeal);
        const fpbwKhz = (p.sr * 1e6) / (2 * Math.PI * Math.max(0.5, vPeak)) / 1000;
        const railClip = vPeakIdeal > vRail;
        const slewLim = p.f > fpbwKhz;
        const ph = t * 3.0;
        const inW = p.vin * Math.sin(ph);
        let outW = -gain * inW;
        if (slewLim) {
          // Triangular slew-rate limited wave!
          const maxSlope = p.sr / (2 * Math.PI * (p.f / 1000));
          const tri = (2 / Math.PI) * Math.asin(Math.sin(ph + Math.PI / 2));
          outW = -Math.min(vPeak, maxSlope * 1.4) * tri;
        }
        outW = Math.max(-vRail, Math.min(vRail, outW));
        return {
          gain, vPeakIdeal, vPeak, fpbwKhz, railClip, slewLim, inW, outW,
          status: slewLim ? `⚠ SLEW-RATE DISTORTION! (f > ${fpbwKhz.toFixed(0)} kHz)` : (railClip ? '⚠ SUPPLY RAIL CLIPPED (±12V)!' : `✓ Clean −${gain.toFixed(1)}× Gain`),
          tone: slewLim || railClip ? 'warn' : 'good',
          metrics: [
            ['Closed Gain A_CL', '−' + gain.toFixed(1) + '×'],
            ['Peak Output', vPeak.toFixed(1) + ' V'],
            ['Slew FPBW', fpbwKhz.toFixed(1) + ' kHz'],
            ['Distortion', slewLim ? 'Triangle Slew' : (railClip ? 'Rail Clip' : 'None')]
          ],
          liveEq: `A_CL = -R_f/R_in = -${gain.toFixed(1)} | FPBW = SR/(2πV_p) = ${fpbwKhz.toFixed(1)} kHz vs f = ${p.f} kHz`,
          insight: slewLim
            ? `<strong>Slew-Rate Triangle Distortion!</strong> Output wants a slope faster than ${p.sr} V/&micro;s—turning your smooth sine wave into a distorted triangle wave! Upgrade to a faster Op-Amp (higher SR)!`
            : (railClip ? `<strong>Hit ±12 V Supply Rails!</strong> Ideal peak (${vPeakIdeal.toFixed(1)} V) exceeds &plusmn;12 V power supply—flattening the tops of the output wave!`
              : `<strong>Virtual Ground Magic:</strong> Huge open-loop gain pins the inverting (−) input right at 0 V, making gain depend purely on exact resistor ratio <strong>&minus;R<sub>f</sub>/R<sub>in</sub></strong>!`),
          topPlot: {
            title: 'MAX UNDISTORTED AMPLITUDE vs FREQUENCY (SLEW BOUNDARY)',
            xMin: 1, xMax: 120, yMin: 0, yMax: 15, xLabel: 'Signal Frequency f (kHz)', yLabel: 'Max V_pk (V)',
            curves: [{ label: `SR=${p.sr} V/µs`, color: '#38BDF8', pts: sample(1, 120, 60, fk => Math.min(12, (p.sr * 1e6) / (2 * Math.PI * fk * 1000))) }],
            dot: { x: p.f, y: Math.min(15, vPeakIdeal), color: slewLim || railClip ? '#FB7185' : '#34D399', label: `(${p.f}kHz, ${vPeak.toFixed(1)}V)` }
          },
          scope: {
            title: 'LIVE OP-AMP OSCILLOSCOPE — Input v_in vs Output v_out', yLabel: 'Volts', yMax: 14, unit: 'V',
            a: outW, b: inW, aLbl: 'v_out', bLbl: 'v_in', aCol: slewLim || railClip ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('INVERTING OP-AMP (VIRTUAL GROUND)', 150, 22);
        gfx.drawResistor(ctx, 28, 166, 98, 166, '#FBBF24');
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(98, 166); ctx.lineTo(98, 102); ctx.lineTo(118, 102); ctx.moveTo(192, 102); ctx.lineTo(246, 102); ctx.lineTo(246, 180); ctx.stroke();
        gfx.drawResistor(ctx, 118, 102, 192, 102, '#34D399');
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = r.slewLim || r.railClip ? '#FB7185' : '#38BDF8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(126, 146); ctx.lineTo(212, 180); ctx.lineTo(126, 214); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#94A3B8'; ctx.beginPath(); ctx.moveTo(98, 166); ctx.lineTo(126, 166); ctx.moveTo(212, 180); ctx.lineTo(272, 180); ctx.moveTo(126, 196); ctx.lineTo(98, 196); ctx.lineTo(98, 224); ctx.stroke();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText('R_in', 64, 152); ctx.fillText('R_f', 155, 88); ctx.fillText('0V (VG)', 84, 186);
        gfx.drawGaugeBox(ctx, `GAIN −${r.gain.toFixed(1)}× | SLEW LIMIT ${r.fpbwKhz.toFixed(1)} kHz`, `SR = ${p.sr} V/µs | Output Peak ${r.vPeak.toFixed(1)} V (±12V rails)`, r.vPeak / 12, r.slewLim || r.railClip ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Classic LM741 Fails on Modern Audio & Sensors', title: 'Full-Power Bandwidth & Slew Rate', body: 'The classic 1968 LM741 has a sluggish 0.5 V/&micro;s slew rate—at 10 V peak, it distorts into a triangle wave above just 8 kHz! Modern audio Op-Amps (OPA2134, NE5532) exceed 10–20 V/&micro;s.' },
        { kicker: 'Governing Physics', title: 'The Two Golden Rules of Negative-Feedback Op-Amps', body: '(1) Zero current enters the + and &minus; input pins; (2) Feedback forces <em>V<sub>+</sub> = V<sub>&minus;</sub></em>—creating the famous <strong>Virtual Ground</strong>!' },
        { kicker: 'PCB Rule', title: 'Decouple Supply Rails Close to the Chip', body: 'Always place 100 nF ceramic decoupling capacitors right next to &plusmn;V<sub>cc</sub> pins to prevent high-frequency self-oscillation!' }
      ]
    },

    /* EL13 */
    {
      id: 'el13', pill: 'Strain Bridge', tag: 'Instrumentation', appTag: 'Wheatstone Strain-Gauge & In-Amp CMRR',
      title: 'Wheatstone Strain-Gauge Bridge & Instrumentation Amp Lab',
      short: 'Measure tiny micro-strains (100 µε) on a steel wing spar amid 50 Hz common-mode hum! See how high CMRR (100 dB) Instrumentation Amplifiers extract millivolt bridge signals cleanly.',
      subtitle: 'Connect mechanical strain directly to precision analog instrumentation—powering digital weigh scales, aircraft load cells, and structural health sensors!',
      appLabel: 'Bending Beam + Wheatstone Bridge', schLabel: 'Differential CMRR Extraction',
      legend: [['GF ≈ 2.0', 'Gauge Factor (ΔR/R)/ε'], ['V_diff', 'Bridge Microvolt Output'], ['CMRR', 'Common-Mode Hum Rejection']],
      formula: 'V<sub>out</sub> = G&middot;(&frac14;V<sub>ex</sub>&middot;GF&middot;&epsilon;) + (G / 10<sup>CMRR/20</sup>)&middot;V<sub>cm</sub>',
      theoryHint: 'Load Cells & Weigh Scales · Aerospace Wing Strain Gauges · INA128 In-Amp',
      params: [
        { k: 'eps', sym: 'ε', label: 'Mechanical Strain (ε)', min: -1000, max: 1000, step: 50, def: 400, unit: 'µε' },
        { k: 'gain', sym: 'G', label: 'In-Amp Gain (G)', min: 10, max: 1000, step: 10, def: 200, unit: '×' },
        { k: 'cmrr', sym: 'CMRR', label: 'In-Amp CMRR (dB)', min: 20, max: 120, step: 5, def: 90, unit: 'dB' },
        { k: 'vex', sym: 'V_ex', label: 'Bridge Excitation (V_ex)', min: 2.5, max: 10.0, step: 0.5, def: 5.0, unit: 'V' },
        { k: 'vcm', sym: 'V_cm', label: '50 Hz Common-Mode Hum', min: 0, max: 5.0, step: 0.5, def: 2.0, unit: 'V' }
      ],
      presets: [
        { name: 'Precision INA128 (95 dB)', vals: { eps: 400, gain: 250, cmrr: 95, vex: 5.0, vcm: 2.0 } },
        { name: 'Poor CMRR Hum Leak!', vals: { eps: 300, gain: 250, cmrr: 35, vex: 5.0, vcm: 3.0 }, warn: true },
        { name: 'Full-Load 900 µε Wing', vals: { eps: 900, gain: 150, cmrr: 100, vex: 5.0, vcm: 2.0 } }
      ],
      compute(p, t) {
        const gf = 2.05;
        const vDiffMv = 0.25 * p.vex * gf * (p.eps * 1e-6) * 1000;
        const vSigOut = (vDiffMv / 1000) * p.gain;
        const cmLeak = p.vcm * p.gain / Math.pow(10, p.cmrr / 20);
        const humRatio = Math.abs(cmLeak / Math.max(0.05, Math.abs(vSigOut)));
        const noisy = humRatio > 0.15;
        const liveOut = vSigOut + cmLeak * Math.sin(t * 7);
        const stressMpa = (p.eps * 1e-6) * 200e9 / 1e6; // steel E = 200 GPa
        return {
          vDiffMv, vSigOut, cmLeak, noisy, liveOut, stressMpa,
          status: noisy ? `⚠ 50 Hz Hum Corrupting Signal! (Raise CMRR)` : `✓ Clean Load Cell Output (${vSigOut.toFixed(2)} V)`,
          tone: noisy ? 'warn' : 'good',
          metrics: [
            ['Bridge V_diff', vDiffMv.toFixed(2) + ' mV'],
            ['Clean Out V', vSigOut.toFixed(2) + ' V'],
            ['Hum Leak', (cmLeak * 1000).toFixed(1) + ' mV'],
            ['Steel Stress', stressMpa.toFixed(0) + ' MPa']
          ],
          liveEq: `V_diff=${vDiffMv.toFixed(2)}mV × G(${p.gain}) = ${vSigOut.toFixed(2)}V | Hum Leak = ${(cmLeak*1000).toFixed(1)} mV`,
          insight: noisy
            ? `<strong>Common-Mode Interference!</strong> Low CMRR (${p.cmrr} dB) lets <strong>${(cmLeak * 1000).toFixed(0)} mV</strong> of 50 Hz mains hum swamp your microvolt strain gauge! Use an <strong>Instrumentation Amp (&ge;90 dB CMRR)</strong>!`
            : `<strong>Micro-Strain Precision:</strong> A 3-Op-Amp Instrumentation Amp amplifies tiny <strong>${vDiffMv.toFixed(2)} mV</strong> bridge signals by ${p.gain}&times; while rejecting ${p.vcm} V of mains hum by ${p.cmrr} dB!`,
          topPlot: {
            title: 'AMPLIFIED OUTPUT VOLTAGE (V) vs MECHANICAL STRAIN (µε)',
            xMin: -1000, xMax: 1000, yMin: -5, yMax: 5, xLabel: 'Mechanical Strain ε (µε)', yLabel: 'V_out (V)',
            curves: [{ label: `G = ${p.gain}×`, color: '#34D399', pts: sample(-1000, 1000, 40, e => Math.max(-5, Math.min(5, 0.25 * p.vex * gf * (e * 1e-6) * p.gain))) }],
            dot: { x: p.eps, y: Math.max(-5, Math.min(5, vSigOut)), color: noisy ? '#FB7185' : '#34D399', label: `${vSigOut.toFixed(2)}V` }
          },
          scope: {
            title: 'LIVE DAQ SCOPE — Amplified Strain Signal + Hum Leak', yLabel: 'Volts', yMax: 5, unit: 'V',
            a: Math.max(-4.8, Math.min(4.8, liveOut)), b: Math.max(-4.8, Math.min(4.8, vSigOut)), aLbl: 'Measured', bLbl: 'True Strain', aCol: noisy ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('WHEATSTONE STRAIN-GAUGE BRIDGE', 150, 22);
        // Flexing steel test bar at top
        const bend = (p.eps / 1000) * 26;
        ctx.fillStyle = '#334155'; ctx.fillRect(24, 62, 18, 56);
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(42, 90); ctx.quadraticCurveTo(150, 90 + bend * 0.4, 256, 90 + bend); ctx.stroke();
        // Foil strain gauge patch glowing on top of bar
        ctx.fillStyle = '#FBBF24'; ctx.fillRect(96, 82, 34, 7);
        // Wheatstone diamond below
        const cx = 150, cy = 204;
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(cx, cy - 48); ctx.lineTo(cx + 54, cy); ctx.lineTo(cx, cy + 48); ctx.lineTo(cx - 54, cy); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(`+V_ex (${p.vex}V)`, cx, cy - 54);
        ctx.fillStyle = '#34D399'; ctx.fillText(`ΔV = ${r.vDiffMv.toFixed(2)} mV`, cx, cy + 4);
        gfx.drawGaugeBox(ctx, `STRAIN ${p.eps} µε → STRESS ${r.stressMpa.toFixed(0)} MPa`, `In-Amp Out = ${r.vSigOut.toFixed(2)} V | CMRR = ${p.cmrr} dB`, Math.abs(p.eps) / 1000, r.noisy ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Connecting Mechanical & Electronics Engineering', title: 'How Digital Scales & Aircraft Wing Tests Measure Micro-Strain', body: 'A foil strain gauge changes resistance by just 0.08% at 400 &micro;&epsilon;—completely invisible to a standard ohmmeter, yet effortlessly detected by a balanced <strong>Wheatstone Bridge + Instrumentation Amp</strong>!' },
        { kicker: 'Governing Physics', title: 'Why Common-Mode Rejection (CMRR) Is Everything', body: 'Long sensor cables pick up volts of 50/60 Hz mains hum equally on both wires (common-mode). An Instrumentation Amp subtracts both wires cleanly with 100+ dB CMRR (100,000:1 hum suppression)!' },
        { kicker: 'Field Testing Rule', title: 'Half/Full-Bridge Temperature Cancellation', body: 'Mounting a second dummy gauge on the underside of a bending beam doubles output sensitivity AND automatically cancels thermal expansion drift!' }
      ]
    },

    /* EL14 */
    {
      id: 'el14', pill: 'Buck SMPS', tag: 'Power Electronics', appTag: 'Step-Down Buck DC–DC Switch-Mode Converter',
      title: 'Buck DC–DC Switch-Mode Converter (SMPS) Lab',
      short: 'Step 24 V down to 5 V at >93% efficiency! Watch inductor current ramp triangularly through CCM vs DCM conduction and size L & C to suppress output voltage ripple.',
      subtitle: 'See why every phone charger, laptop motherboard, and drone BEC uses high-frequency PWM Buck converters instead of hot linear regulators!',
      appLabel: 'Buck Switch–Inductor Current Loop', schLabel: 'CCM vs DCM Waveform Analysis',
      legend: [['V_out = D·V_in', 'Duty-Cycle Step-Down'], ['Δi_L', 'Inductor Current Ripple'], ['CCM / DCM', 'Conduction Mode']],
      formula: 'V<sub>out</sub> = D&middot;V<sub>in</sub> (CCM) &nbsp;|&nbsp; &Delta;i<sub>L</sub> = V<sub>out</sub>(1&minus;D) / (f<sub>sw</sub>&middot;L)',
      theoryHint: 'Laptop / Phone VRM Power · 94% Efficiency vs 35% Linear · CCM/DCM Boundary',
      params: [
        { k: 'D', sym: 'D', label: 'PWM Duty Cycle (D)', min: 0.10, max: 0.90, step: 0.05, def: 0.35, unit: '' },
        { k: 'vin', sym: 'V_in', label: 'DC Input Voltage (V_in)', min: 12, max: 48, step: 2, def: 24, unit: 'V' },
        { k: 'L', sym: 'L', label: 'Inductor Value (L)', min: 10, max: 300, step: 10, def: 60, unit: 'µH' },
        { k: 'fsw', sym: 'f_sw', label: 'Switching Freq (f_sw)', min: 20, max: 250, step: 10, def: 100, unit: 'kHz' },
        { k: 'rl', sym: 'R_L', label: 'Load Resistance (R_L)', min: 1, max: 40, step: 1, def: 4, unit: 'Ω' }
      ],
      presets: [
        { name: '24V → 5V Drone BEC', vals: { D: 0.21, vin: 24, L: 60, fsw: 100, rl: 3 } },
        { name: 'DCM Light-Load Mode!', vals: { D: 0.35, vin: 24, L: 20, fsw: 50, rl: 28 }, warn: true },
        { name: 'Compact 250 kHz VRM', vals: { D: 0.25, vin: 12, L: 15, fsw: 250, rl: 2 } }
      ],
      compute(p, t) {
        const Lh = p.L * 1e-6, fHz = p.fsw * 1000;
        const vOutCcm = p.D * p.vin;
        const iOut = vOutCcm / p.rl;
        const diL = (vOutCcm * (1 - p.D)) / (fHz * Lh);
        const dcm = diL / 2 > iOut;
        const vOut = dcm ? p.vin * (2 / (1 + Math.sqrt(1 + (8 * Lh * fHz) / (p.rl * p.D * p.D)))) : vOutCcm;
        const eff = Math.min(96.5, 95.5 - 0.015 * p.fsw - (p.rl < 2 ? 2.5 : 0));
        const ph = (t * 2.2) % 1;
        const swOn = ph < p.D;
        const iWave = dcm
          ? (swOn ? ((p.vin - vOut) / (Lh * fHz)) * ph : Math.max(0, ((p.vin - vOut) / (Lh * fHz)) * p.D - (vOut / (Lh * fHz)) * (ph - p.D)))
          : (iOut - diL / 2) + (swOn ? (ph / p.D) * diL : (1 - (ph - p.D) / (1 - p.D)) * diL);
        return {
          vOut, iOut, diL, dcm, eff, swOn, iWave,
          status: dcm ? `⚡ Discontinuous Mode (DCM) — V_out Rises to ${vOut.toFixed(1)} V!` : `✓ Continuous Mode (CCM) — V_out = ${vOut.toFixed(2)} V`,
          tone: dcm ? 'amber' : 'good',
          metrics: [
            ['Output V_out', vOut.toFixed(2) + ' V'],
            ['Avg Load I_out', iOut.toFixed(2) + ' A'],
            ['Inductor Δi_L', diL.toFixed(2) + ' A'],
            ['SMPS Efficiency', eff.toFixed(1) + '%']
          ],
          liveEq: `D=${p.D.toFixed(2)} | V_out=${vOut.toFixed(2)}V | Δi_L=${diL.toFixed(2)}A (${dcm ? 'DCM!' : 'CCM'}) | η≈${eff.toFixed(1)}%`,
          insight: dcm
            ? `<strong>Discontinuous Conduction (DCM):</strong> Inductor current hits zero every cycle! Output voltage climbs above D&middot;V<sub>in</sub> (${vOutCcm.toFixed(1)} V)—requiring feedback duty-cycle reduction at light load!`
            : `<strong>Why SMPS Beats Linear Regulators:</strong> Stepping ${p.vin} V down to ${vOut.toFixed(1)} V via a linear regulator wastes ${((1 - p.D) * 100).toFixed(0)}% as heat—this Buck converter hits <strong>${eff.toFixed(1)}%</strong> efficiency!`,
          topPlot: {
            title: 'OUTPUT VOLTAGE V_out vs DUTY CYCLE D (CCM LINE vs DCM)',
            xMin: 0.1, xMax: 0.9, yMin: 0, yMax: p.vin, xLabel: 'Duty Cycle (D)', yLabel: 'V_out (V)',
            curves: [
              { label: 'Ideal CCM (D·V_in)', color: '#64748B', dashed: true, pts: [[0.1, 0.1 * p.vin], [0.9, 0.9 * p.vin]] },
              { label: 'Actual V_out', color: '#34D399', pts: sample(0.1, 0.9, 50, d => { const vc = d * p.vin; const di = (vc * (1 - d)) / (fHz * Lh); return (di / 2 > vc / p.rl) ? p.vin * (2 / (1 + Math.sqrt(1 + (8 * Lh * fHz) / (p.rl * d * d)))) : vc; }) }
            ],
            dot: { x: p.D, y: vOut, color: dcm ? '#FBBF24' : '#34D399', label: `${vOut.toFixed(1)}V` }
          },
          scope: {
            title: 'LIVE INDUCTOR CURRENT WAVEFORM i_L(t) (A)', yLabel: 'Amps', yMax: Math.max(4, Math.ceil((iOut + diL) * 1.2)), unit: 'A',
            a: iWave, b: iOut, aLbl: 'i_L(t)', bLbl: 'Avg I_out', aCol: '#38BDF8', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`BUCK CONVERTER (${r.swOn ? 'SWITCH ON — CHARGING L' : 'FREEWHEELING DIODE'})`, 150, 22);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(32, 120); ctx.lineTo(74, 120); ctx.moveTo(118, 120); ctx.lineTo(132, 120); ctx.moveTo(206, 120); ctx.lineTo(252, 120); ctx.moveTo(32, 232); ctx.lineTo(252, 232); ctx.stroke();
        // High-side MOSFET switch
        ctx.strokeStyle = r.swOn ? '#34D399' : '#FB7185'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(74, 120); ctx.lineTo(114, r.swOn ? 120 : 102); ctx.stroke();
        // Catch diode vertical
        ctx.strokeStyle = !r.swOn ? '#FBBF24' : '#475569'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(124, 120); ctx.lineTo(124, 232); ctx.stroke();
        gfx.drawInductor(ctx, 132, 120, 206, 120, '#38BDF8');
        gfx.drawCapacitor(ctx, 222, 120, 222, 232, '#34D399');
        gfx.drawResistor(ctx, 252, 120, 252, 232, '#FBBF24');
        gfx.drawFlowParticles(ctx, r.swOn ? 36 : 124, 252, [120], t, 0.35 + r.iOut * 0.08, r.swOn ? '#34D399' : '#FBBF24');
        gfx.drawGaugeBox(ctx, `V_OUT = ${r.vOut.toFixed(2)} V | EFF = ${r.eff.toFixed(1)}% (${r.dcm ? 'DCM' : 'CCM'})`, `Δi_L = ${r.diL.toFixed(2)} A | Load = ${r.iOut.toFixed(2)} A`, r.vOut / p.vin, r.dcm ? '#FBBF24' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Every Modern Gadget Uses Buck Converters', title: '95% Efficiency by Never Operating Transistors Half-Open', body: 'Instead of burning excess voltage as heat like an LM7805 linear regulator, a Buck converter switches a MOSFET fully ON or fully OFF at 100–500 kHz and averages pulses with an LC low-pass filter!' },
        { kicker: 'Governing Physics', title: 'Inductor Volt-Second Balance', body: 'In steady-state CCM, average voltage across an ideal inductor must be zero over one switching period: <em>(V<sub>in</sub>&minus;V<sub>out</sub>)D = V<sub>out</sub>(1&minus;D) &rArr; V<sub>out</sub> = D&middot;V<sub>in</sub></em>!' },
        { kicker: 'Sizing Rule', title: 'Target 30% Inductor Ripple Current', body: 'Power engineers size inductor <em>L</em> so peak-to-peak ripple <em>&Delta;i<sub>L</sub> &approx; 0.3 &times; I<sub>out,max</sub></em>—minimizing core losses while staying comfortably in CCM!' }
      ]
    },

    /* EL15 */
    {
      id: 'el15', pill: 'Boost SMPS', tag: 'Power Electronics', appTag: 'Step-Up Boost Converter & Winding ESR Collapse',
      title: 'Boost DC–DC Step-Up Converter & ESR Collapse Lab',
      short: 'Step 12 V up to 48 V+ using inductive kickback energy pumping! Push Duty Cycle past 0.85 and witness real-world winding resistance (r_L) cause gain collapse!',
      subtitle: 'Compare the textbook ideal gain 1/(1−D) against real parasitic inductor resistance r_L—explaining why Boost converters max out around 4–5× gain.',
      appLabel: 'Boost Inductive Energy Pump', schLabel: 'Real vs Ideal Gain Collapse Curve',
      legend: [['1/(1−D)', 'Ideal Boost Gain'], ['r_L / R_L', 'Parasitic Gain Collapse'], ['I_in', 'High Input Current Stress']],
      formula: 'V<sub>out</sub>/V<sub>in</sub> = [1/(1&minus;D)] &middot; 1 / [1 + r<sub>L</sub> / (R<sub>L</sub>(1&minus;D)&sup2;)]',
      theoryHint: 'Solar MPPT Inverters · EV Hybrid Battery Boosters · LED Backlight Drivers',
      params: [
        { k: 'D', sym: 'D', label: 'Switch Duty Cycle (D)', min: 0.10, max: 0.94, step: 0.02, def: 0.60, unit: '' },
        { k: 'vin', sym: 'V_in', label: 'DC Input Voltage (V_in)', min: 5, max: 24, step: 1, def: 12, unit: 'V' },
        { k: 'rl', sym: 'R_L', label: 'Load Resistance (R_L)', min: 10, max: 200, step: 5, def: 40, unit: 'Ω' },
        { k: 'esr', sym: 'r_L', label: 'Inductor Winding ESR (r_L)', min: 0.05, max: 2.5, step: 0.05, def: 0.40, unit: 'Ω' },
        { k: 'fsw', sym: 'f_sw', label: 'PWM Frequency', min: 20, max: 200, step: 10, def: 80, unit: 'kHz' }
      ],
      presets: [
        { name: '12V → 30V Solar Boost', vals: { D: 0.60, vin: 12, rl: 40, esr: 0.30, fsw: 80 } },
        { name: 'High-D ESR Collapse!', vals: { D: 0.90, vin: 12, rl: 30, esr: 0.60, fsw: 80 }, warn: true },
        { name: 'Ultra-Low ESR Coil', vals: { D: 0.78, vin: 12, rl: 50, esr: 0.08, fsw: 100 } }
      ],
      compute(p, t) {
        const evalBoost = (d) => {
          const om = Math.max(0.02, 1 - d);
          const idealG = 1 / om;
          const realG = idealG / (1 + p.esr / (p.rl * om * om));
          const eff = (1 / (1 + p.esr / (p.rl * om * om))) * 100;
          return { idealG, realG, eff };
        };
        const r = evalBoost(p.D);
        const vOut = p.vin * r.realG;
        const iOut = vOut / p.rl;
        const iIn = iOut / Math.max(0.04, 1 - p.D);
        const collapse = r.eff < 70;
        return {
          ...r, vOut, iOut, iIn, collapse,
          status: collapse ? `⚠ ESR GAIN COLLAPSE! (Eff dropped to ${r.eff.toFixed(0)}%!)` : `✓ Step-Up Boost: ${p.vin}V → ${vOut.toFixed(1)}V (η=${r.eff.toFixed(0)}%)`,
          tone: collapse ? 'warn' : 'good',
          metrics: [
            ['Output V_out', vOut.toFixed(1) + ' V'],
            ['Actual Gain', r.realG.toFixed(2) + '×'],
            ['Input Current', iIn.toFixed(2) + ' A'],
            ['Efficiency η', r.eff.toFixed(1) + '%']
          ],
          liveEq: `Ideal 1/(1-D)=${r.idealG.toFixed(2)}× vs Real ${r.realG.toFixed(2)}× (r_L=${p.esr}Ω) → V_out=${vOut.toFixed(1)}V, η=${r.eff.toFixed(1)}%`,
          insight: collapse
            ? `<strong>Real-World Boost Collapse!</strong> At D = ${p.D.toFixed(2)}, huge input current (${iIn.toFixed(1)} A) burns massive I²r<sub>L</sub> heat inside the inductor copper—causing output voltage to crash instead of climbing to infinity!`
            : `<strong>Inductive Voltage Pumping:</strong> Storing magnetic energy during ON-time and dumping it in series with V<sub>in</sub> during OFF-time cleanly steps ${p.vin} V up to <strong>${vOut.toFixed(1)} V</strong>!`,
          topPlot: {
            title: 'BOOST GAIN V_out/V_in vs DUTY CYCLE (IDEAL vs REAL ESR)',
            xMin: 0.1, xMax: 0.95, yMin: 1, yMax: 10, xLabel: 'Duty Cycle (D)', yLabel: 'Gain (×)',
            curves: [
              { label: 'Ideal 1/(1-D)', color: '#64748B', dashed: true, pts: sample(0.1, 0.92, 60, d => Math.min(10, 1 / (1 - d))) },
              { label: `Real (r_L=${p.esr}Ω)`, color: '#38BDF8', pts: sample(0.1, 0.94, 65, d => Math.min(10, evalBoost(d).realG)) }
            ],
            dot: { x: p.D, y: Math.min(10, r.realG), color: collapse ? '#FB7185' : '#34D399', label: `${r.realG.toFixed(2)}×` }
          },
          botPlot: {
            title: 'CONVERTER EFFICIENCY η (%) DROP AT HIGH DUTY CYCLE',
            xMin: 0.1, xMax: 0.95, yMin: 0, yMax: 100, xLabel: 'Duty Cycle (D)', yLabel: 'η (%)',
            curves: [{ label: 'Efficiency η', color: '#FBBF24', pts: sample(0.1, 0.94, 60, d => evalBoost(d).eff) }],
            dot: { x: p.D, y: r.eff, color: collapse ? '#FB7185' : '#34D399', label: `${r.eff.toFixed(0)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('BOOST STEP-UP ENERGY PUMP', 150, 22);
        const on = ((t * 2.2) % 1) < p.D;
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(30, 124); ctx.lineTo(54, 124); ctx.moveTo(128, 124); ctx.lineTo(254, 124); ctx.moveTo(30, 232); ctx.lineTo(254, 232); ctx.stroke();
        gfx.drawInductor(ctx, 54, 124, 128, 124, '#38BDF8');
        // Low-side shunt switch
        ctx.strokeStyle = on ? '#34D399' : '#475569'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(140, 124); ctx.lineTo(140, 162); ctx.moveTo(140, 200); ctx.lineTo(140, 232); ctx.moveTo(140, 162); ctx.lineTo(on ? 140 : 156, 198); ctx.stroke();
        // Series output diode
        ctx.fillStyle = !on ? '#FBBF24' : '#475569';
        ctx.beginPath(); ctx.moveTo(176, 114); ctx.lineTo(198, 124); ctx.lineTo(176, 134); ctx.closePath(); ctx.fill();
        gfx.drawCapacitor(ctx, 222, 124, 222, 232, '#34D399');
        gfx.drawResistor(ctx, 254, 124, 254, 232, '#FBBF24');
        gfx.drawFlowParticles(ctx, 34, on ? 140 : 254, [124], t, 0.35 + r.iIn * 0.05, on ? '#34D399' : '#FBBF24');
        gfx.drawGaugeBox(ctx, `BOOST OUTPUT = ${r.vOut.toFixed(1)} V (${r.realG.toFixed(2)}× GAIN)`, `Input ${r.iIn.toFixed(1)} A | Efficiency = ${r.eff.toFixed(1)}%`, r.eff / 100, r.collapse ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Powering Hybrid Cars & Solar Micro-Inverters', title: 'Why Toyota Prius Boosts 200 V Battery to 650 V', body: 'Boosting battery voltage inside an EV inverter lets electric traction motors run at lower current (smaller, lighter copper windings!)—making high-power Boost converters core to EV powertrains.' },
        { kicker: 'Governing Physics', title: 'Why You Can\'t Get 20× Gain From a Plain Boost', body: 'Real inductor copper resistance <em>r<sub>L</sub></em> scales by <em>1/(1&minus;D)&sup2;</em>—past D &approx; 0.82, efficiency plummets! For &gt;5&times; step-up, engineers use isolated Flyback or Transformer topologies.' },
        { kicker: 'Safety Warning', title: 'Never Run a Boost Open-Circuit!', body: 'Without a load or feedback voltage clamp, energy pumped into the output capacitor every cycle drives output voltage upward until the capacitor explodes!' }
      ]
    },

    /* EL16 */
    {
      id: 'el16', pill: '3-Phase & PFC', tag: 'AC Power Systems', appTag: 'Industrial 3-Phase Power-Factor Correction',
      title: '3-Phase Balanced AC Power & Power-Factor Correction Lab',
      short: 'Watch 120° balanced R–Y–B waveforms & rotating phasors! Add shunt PFC capacitor banks (kVAR) to shrink reactive power Q, cut line current, and avoid utility PF penalties.',
      subtitle: 'Master the Power Triangle (Active P, Reactive Q, Apparent S) powering every factory motor, transformer, and national grid!',
      appLabel: 'Rotating 3-Phase Phasor Star', schLabel: 'Active–Reactive Power Triangle',
      legend: [['P (kW)', 'Real Mechanical Work'], ['Q (kVAR)', 'Inductive vs Cap Reactive'], ['cos φ', 'Power Factor (Target ≥0.95)']],
      formula: 'S = &radic;3&middot;V<sub>L</sub>I<sub>L</sub> &nbsp;|&nbsp; P = S&middot;cos&phi; &nbsp;|&nbsp; Q<sub>net</sub> = Q<sub>motor</sub> &minus; Q<sub>cap</sub>',
      theoryHint: 'Industrial Utility PF Penalties · Capacitor Banks · Copper Line-Loss Savings',
      params: [
        { k: 'P', sym: 'P', label: 'Factory Motor Load (P)', min: 10, max: 200, step: 5, def: 80, unit: 'kW' },
        { k: 'pf0', sym: 'PF₀', label: 'Uncorrected Motor PF', min: 0.50, max: 0.95, step: 0.02, def: 0.70, unit: 'lag' },
        { k: 'qcap', sym: 'Q_c', label: 'PFC Capacitor Bank (Q_c)', min: 0, max: 140, step: 5, def: 45, unit: 'kVAR' },
        { k: 'vl', sym: 'V_L', label: '3-Phase Line Voltage', min: 208, max: 690, step: 10, def: 400, unit: 'V' },
        { k: 'f', sym: 'f', label: 'Grid Frequency (f)', min: 50, max: 60, step: 10, def: 50, unit: 'Hz' }
      ],
      presets: [
        { name: 'Uncorrected Factory (0.70)', vals: { P: 80, pf0: 0.70, qcap: 0, vl: 400, f: 50 }, warn: true },
        { name: 'Corrected Unity PF (0.98)', vals: { P: 80, pf0: 0.70, qcap: 68, vl: 400, f: 50 } },
        { name: 'Over-Corrected Leading', vals: { P: 80, pf0: 0.75, qcap: 120, vl: 400, f: 50 } }
      ],
      compute(p, t) {
        const qMot = p.P * Math.tan(Math.acos(p.pf0));
        const qNet = qMot - p.qcap;
        const S = Math.hypot(p.P, qNet);
        const pf = p.P / S;
        const iLine = (S * 1000) / (Math.sqrt(3) * p.vl);
        const iBase = ((p.P / p.pf0) * 1000) / (Math.sqrt(3) * p.vl);
        const lossCutPct = (1 - Math.pow(iLine / iBase, 2)) * 100;
        const penalty = pf < 0.90;
        const ph = t * 3.0;
        return {
          qMot, qNet, S, pf, iLine, iBase, lossCutPct, penalty,
          status: penalty ? `⚠ Utility PF Penalty! (${pf.toFixed(2)} < 0.90)` : `✓ Clean PF = ${pf.toFixed(2)} ${qNet >= 0 ? 'Lag' : 'Lead'} (Cable Loss −${Math.max(0, lossCutPct).toFixed(0)}%)`,
          tone: penalty ? 'warn' : 'good',
          metrics: [
            ['Corrected PF', pf.toFixed(3) + (qNet >= 0 ? ' L' : ' C')],
            ['Apparent S', S.toFixed(1) + ' kVA'],
            ['Line Current', iLine.toFixed(0) + ' A'],
            ['Cable I²R Cut', (lossCutPct >= 0 ? '-' : '+') + Math.abs(lossCutPct).toFixed(0) + '%']
          ],
          liveEq: `Q_net = ${qMot.toFixed(0)} - ${p.qcap} = ${qNet.toFixed(1)} kVAR → S=${S.toFixed(1)} kVA, I_L=${iLine.toFixed(0)}A (was ${iBase.toFixed(0)}A)`,
          insight: penalty
            ? `<strong>Reactive Power Waste!</strong> Inductive motors draw ${qMot.toFixed(0)} kVAR of magnetizing current, inflating line current to <strong>${iLine.toFixed(0)} A</strong>! Dial <strong>PFC Capacitors</strong> up to ~${Math.round(qMot * 0.85)} kVAR!`
            : `<strong>Instant Copper Loss Savings!</strong> Supplying ${p.qcap} kVAR locally drops feeder current from ${iBase.toFixed(0)} A to <strong>${iLine.toFixed(0)} A</strong>—cutting transformer &amp; cable I&sup2;R heat by <strong>${Math.max(0, lossCutPct).toFixed(0)}%</strong>!`,
          topPlot: {
            title: 'LINE CURRENT I_L (A) vs CAPACITOR BANK Q_c (kVAR)',
            xMin: 0, xMax: 140, yMin: 0, yMax: Math.ceil(iBase * 1.25 / 20) * 20, xLabel: 'PFC Capacitor Bank Q_c (kVAR)', yLabel: 'Current (A)',
            curves: [{ label: 'Line Current I_L', color: '#38BDF8', pts: sample(0, 140, 55, qc => (Math.hypot(p.P, qMot - qc) * 1000) / (Math.sqrt(3) * p.vl)) }],
            dot: { x: p.qcap, y: iLine, color: penalty ? '#FB7185' : '#34D399', label: `${iLine.toFixed(0)} A` }
          },
          scope: {
            title: 'LIVE 3-PHASE BALANCED WAVEFORMS (Phase R vs Phase Y)', yLabel: 'Volts', yMax: p.vl * 1.1, unit: 'V',
            a: (p.vl * 0.82) * Math.sin(ph), b: (p.vl * 0.82) * Math.sin(ph - (2 * Math.PI) / 3),
            aLbl: 'Phase R', bLbl: 'Phase Y (-120°)', aCol: '#FB7185', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('3-PHASE PHASORS & POWER TRIANGLE', 150, 22);
        const cx = 150, cy = 154, rad = 64, ang = t * 2.2;
        ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        [[0, '#FB7185', 'R'], [2 * Math.PI / 3, '#FBBF24', 'Y'], [4 * Math.PI / 3, '#38BDF8', 'B']].forEach(([off, col, lbl]) => {
          const a = ang - off;
          gfx.drawArrow(ctx, cx, cy, cx + Math.cos(a) * rad, cy - Math.sin(a) * rad, col, 2.8);
          ctx.fillStyle = col; ctx.font = '700 9.5px JetBrains Mono, monospace';
          ctx.fillText(lbl, cx + Math.cos(a) * (rad + 12), cy - Math.sin(a) * (rad + 12));
        });
        // Compact Power Triangle below phasor circle
        const tx = 48, ty = 278, pw = 136, qh = Math.max(-44, Math.min(44, (r.qNet / p.P) * 58));
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + pw, ty); ctx.stroke();
        ctx.strokeStyle = '#FBBF24'; ctx.beginPath(); ctx.moveTo(tx + pw, ty); ctx.lineTo(tx + pw, ty - qh); ctx.stroke();
        ctx.strokeStyle = '#38BDF8'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + pw, ty - qh); ctx.stroke();
        ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.fillStyle = '#34D399'; ctx.fillText(`P=${p.P}kW`, tx + 68, ty + 14);
        ctx.fillStyle = '#FBBF24'; ctx.fillText(`Q=${r.qNet.toFixed(0)}`, tx + pw + 26, ty - qh / 2);
        gfx.drawGaugeBox(ctx, `POWER FACTOR = ${r.pf.toFixed(3)} (TARGET ≥ 0.95)`, `Apparent ${r.S.toFixed(1)} kVA | Line Current ${r.iLine.toFixed(0)} A`, r.pf, r.penalty ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Factories Install Automatic Capacitor Banks', title: 'Slashing Electricity Bills & Freeing Transformer Capacity', body: 'Electric utilities fine factories whose power factor drops below 0.90 because reactive current heats transmission lines without doing useful work. Shunt capacitor banks pay for themselves in months!' },
        { kicker: 'Governing Physics', title: 'Why 3-Phase Delivers Constant Torque & Instant Power', body: 'Three sine waves spaced 120&deg; apart sum to constant instantaneous total power <em>P<sub>3&phi;</sub> = &radic;3 V<sub>L</sub>I<sub>L</sub>cos&phi;</em>—running smooth vibration-free industrial motors using 25% less copper than single-phase!' },
        { kicker: 'Grid Rule', title: 'Target 0.95–0.98 Lagging (Avoid Over-Correction)', body: 'Over-correcting into leading PF can cause voltage rise and harmonic resonance with utility transformers!' }
      ]
    },

    /* EL17 */
    {
      id: 'el17', pill: 'ADC & Nyquist', tag: 'Digital Signal Processing', appTag: 'Nyquist Aliasing & Quantization SQNR',
      title: 'ADC Sampling, Nyquist Aliasing & Bit-Depth Lab',
      short: 'Sample a continuous analog sine wave with a digital ADC! Drop sampling rate f_s below 2·f_sig to watch a fake aliased ghost frequency appear—and vary ADC bit depth (3–12 bit).',
      subtitle: 'Master the two pillars of every DAQ, oscilloscope, and digital audio recorder: Nyquist Sampling Theorem and Quantization Noise (6.02N + 1.76 dB).',
      appLabel: 'Live ADC Sample-and-Hold Staircase', schLabel: 'Nyquist Aliasing Folding Map',
      legend: [['f_s > 2 f_sig', 'Nyquist Criterion'], ['f_alias', 'Folded Ghost Frequency'], ['SQNR', '6.02N + 1.76 dB']],
      formula: 'f<sub>Nyq</sub> = f<sub>s</sub>/2 &nbsp;|&nbsp; SQNR = 6.02&middot;N + 1.76 dB &nbsp;|&nbsp; LSB = V<sub>FS</sub> / 2<sup>N</sup>',
      theoryHint: '44.1 kHz Audio CD · Vibration DAQ Aliasing Traps · 12-bit vs 24-bit ADCs',
      params: [
        { k: 'fsig', sym: 'f_sig', label: 'Analog Signal Freq (f_sig)', min: 10, max: 200, step: 5, def: 40, unit: 'Hz' },
        { k: 'fs', sym: 'f_s', label: 'ADC Sample Rate (f_s)', min: 40, max: 400, step: 10, def: 160, unit: 'Hz' },
        { k: 'bits', sym: 'N', label: 'ADC Resolution (Bits)', min: 3, max: 12, step: 1, def: 6, unit: 'bits' },
        { k: 'vfs', sym: 'V_FS', label: 'Full-Scale Range (V_FS)', min: 2, max: 10, step: 1, def: 5, unit: 'V' },
        { k: 'amp', sym: 'A', label: 'Input Amplitude (% FS)', min: 20, max: 100, step: 5, def: 85, unit: '%' }
      ],
      presets: [
        { name: 'Clean Oversampled (4×)', vals: { fsig: 40, fs: 240, bits: 10, vfs: 5, amp: 85 } },
        { name: 'Nyquist Aliasing Ghost!', vals: { fsig: 140, fs: 160, bits: 8, vfs: 5, amp: 85 }, warn: true },
        { name: 'Coarse 3-Bit Staircase', vals: { fsig: 30, fs: 240, bits: 3, vfs: 5, amp: 90 } }
      ],
      compute(p, t) {
        const fNyq = p.fs / 2;
        const aliased = p.fsig > fNyq;
        // Folded alias frequency
        const kFold = Math.round(p.fsig / p.fs);
        const fAlias = Math.abs(p.fsig - kFold * p.fs);
        const levels = Math.pow(2, p.bits);
        const lsbMv = (p.vfs / levels) * 1000;
        const sqnr = 6.02 * p.bits + 1.76 + 20 * Math.log10(p.amp / 100);
        const A = (p.vfs / 2) * (p.amp / 100);
        const quant = (v) => Math.round((v / (p.vfs / 2)) * (levels / 2)) * ((p.vfs / 2) / (levels / 2));
        return {
          fNyq, aliased, fAlias, levels, lsbMv, sqnr, A, quant,
          status: aliased ? `⚠ ALIASING! ${p.fsig} Hz Masquerades as ${fAlias.toFixed(0)} Hz!` : `✓ Clean Capture (SQNR = ${sqnr.toFixed(1)} dB)`,
          tone: aliased ? 'warn' : (p.bits <= 4 ? 'amber' : 'good'),
          metrics: [
            ['Nyquist f_s/2', fNyq.toFixed(0) + ' Hz'],
            ['Measured Freq', (aliased ? fAlias : p.fsig).toFixed(0) + ' Hz'],
            ['LSB Step Size', lsbMv.toFixed(1) + ' mV'],
            ['ADC SQNR', sqnr.toFixed(1) + ' dB']
          ],
          liveEq: `f_s=${p.fs}Hz (Nyq ${fNyq}Hz) | ${levels} levels (${lsbMv.toFixed(1)} mV/step) | SQNR=${sqnr.toFixed(1)} dB`,
          insight: aliased
            ? `<strong>Nyquist Violation!</strong> Sampling a ${p.fsig} Hz wave at only ${p.fs} Hz folds it down into a fake <strong>${fAlias.toFixed(0)} Hz ghost wave</strong>—no software filter can ever undo aliasing once sampled!`
            : `<strong>Clean Digitization:</strong> Each extra ADC bit adds <strong>+6.02 dB</strong> of dynamic range—${p.bits}-bit resolution gives ${levels} levels (${lsbMv.toFixed(1)} mV step)!`,
          topPlot: {
            title: 'DIGITAL RECONSTRUCTION — True Sine (Dashed) vs Sampled Staircase',
            xMin: 0, xMax: 0.05, yMin: -p.vfs / 2, yMax: p.vfs / 2, xLabel: 'Time (s)', yLabel: 'Volts',
            curves: [
              { label: `True ${p.fsig}Hz`, color: '#64748B', dashed: true, pts: sample(0, 0.05, 120, x => A * Math.sin(2 * Math.PI * p.fsig * x + t)) },
              { label: aliased ? `Alias ${fAlias.toFixed(0)}Hz!` : `ADC ${p.bits}-bit`, color: aliased ? '#FB7185' : '#34D399', pts: sample(0, 0.05, 120, x => { const ts = 1 / p.fs; const xs = Math.floor(x / ts) * ts; return quant(A * Math.sin(2 * Math.PI * p.fsig * xs + t)); }) }
            ]
          },
          botPlot: {
            title: 'NYQUIST FREQUENCY FOLDING MAP (MEASURED vs TRUE FREQ)',
            xMin: 0, xMax: 200, yMin: 0, yMax: 200, xLabel: 'True Signal f_sig (Hz)', yLabel: 'Measured (Hz)',
            curves: [{ label: 'Folded Freq', color: '#FBBF24', pts: sample(0, 200, 80, f => Math.abs(f - Math.round(f / p.fs) * p.fs)) }],
            dot: { x: p.fsig, y: fAlias, color: aliased ? '#FB7185' : '#34D399', label: `${fAlias.toFixed(0)}Hz` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SAMPLE-AND-HOLD & QUANTIZER', 150, 22);
        // Live mini oscilloscope showing sample stems & quantized binary code!
        const x0 = 24, y0 = 60, w = 252, h = 190, cy = y0 + h / 2;
        ctx.fillStyle = 'rgba(8,15,29,0.85)'; ctx.fillRect(x0, y0, w, h);
        ctx.strokeStyle = '#334155'; ctx.strokeRect(x0, y0, w, h);
        const nS = Math.max(4, Math.min(28, Math.round(p.fs * 0.05)));
        for (let i = 0; i <= nS; i++) {
          const u = i / nS, sx = x0 + u * w;
          const val = r.quant(r.A * Math.sin(2 * Math.PI * p.fsig * (u * 0.05) + t));
          const sy = cy - (val / (p.vfs / 2)) * (h * 0.42);
          ctx.strokeStyle = r.aliased ? '#FB7185' : '#34D399'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(sx, cy); ctx.lineTo(sx, sy); ctx.stroke();
          ctx.fillStyle = r.aliased ? '#FB7185' : '#34D399';
          ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
        }
        const curCode = Math.max(0, Math.min(r.levels - 1, Math.round(((r.A * Math.sin(t * 2) + p.vfs / 2) / p.vfs) * (r.levels - 1))));
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`BIN: ${curCode.toString(2).padStart(p.bits, '0')}`, 150, 274);
        gfx.drawGaugeBox(ctx, `NYQUIST RATIO f_s / f_sig = ${(p.fs / p.fsig).toFixed(2)}× (MIN 2.0×)`, `SQNR = ${r.sqnr.toFixed(1)} dB | Step = ${r.lsbMv.toFixed(1)} mV`, Math.min(1, p.fs / (2.5 * p.fsig)), r.aliased ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why CD Audio Samples at 44.1 kHz', title: 'Preventing Irreversible Aliasing Distortion', body: 'Human hearing tops out at 20 kHz, so CD audio samples at <strong>44.1 kHz (&gt; 2 &times; 20 kHz)</strong> with an analog low-pass anti-aliasing filter right ahead of the ADC!' },
        { kicker: 'Governing Physics', title: '6.02 dB Per Bit Dynamic Range', body: 'Every extra bit doubles quantization steps and drops quantization noise floor by 6 dB—12-bit gives ~74 dB, while 24-bit vibration/audio ADCs exceed 120+ dB!' },
        { kicker: 'DAQ Field Rule', title: 'Oversample 5×–10× for Clean Waveforms', body: 'While Nyquist guarantees frequency recovery at 2.01&times;, always sample <strong>5&times; to 10&times;</strong> the highest frequency of interest if you want crisp time-domain waveform peaks!' }
      ]
    },

    /* EL18 */
    {
      id: 'el18', pill: 'Fourier Epicycles', tag: 'Signals & Systems', appTag: 'Fourier Series Synthesis & Gibbs Overshoot',
      title: 'Fourier Harmonic Synthesis, Epicycles & Gibbs Lab',
      short: 'Stack rotating sinusoidal epicycle phasors (N = 1..25 harmonics) to build Square, Sawtooth, and Triangle waves live—and witness the famous 9% Gibbs overshoot!',
      subtitle: 'Visualize how ANY periodic electrical signal decomposes into pure sine harmonics with exact amplitude & phase spectra.',
      appLabel: 'Live Rotating Fourier Epicycles', schLabel: 'Harmonic Spectrum Breakdown',
      legend: [['N', 'Harmonics Summed'], ['a_n, b_n', 'Fourier Weights'], ['Gibbs 9%', 'Jump Edge Overshoot']],
      formula: 'f(t) = &Sigma;<sub>n=1..N</sub> A<sub>n</sub> sin(n&omega;<sub>0</sub>t + &phi;<sub>n</sub>)',
      theoryHint: 'Power-Grid Harmonic Distortion (THD) · Spectrum Analyzers · MP3 Compression',
      params: [
        { k: 'N', sym: 'N', label: 'Harmonics Summed (N)', min: 1, max: 25, step: 1, def: 5, unit: 'terms' },
        { k: 'type', sym: 'Wave', label: 'Target Wave (1=Sq, 2=Saw, 3=Tri)', min: 1, max: 3, step: 1, def: 1, unit: '', fmt: v => ['Square Wave', 'Sawtooth Wave', 'Triangle Wave'][v - 1] },
        { k: 'f0', sym: 'f₀', label: 'Fundamental Freq (f₀)', min: 10, max: 120, step: 5, def: 50, unit: 'Hz' },
        { k: 'amp', sym: 'A', label: 'Wave Amplitude (A)', min: 1, max: 10, step: 0.5, def: 5, unit: 'V' },
        { k: 'ph', sym: 'φ', label: 'Phase Shift (φ)', min: 0, max: 180, step: 15, def: 0, unit: '°' }
      ],
      presets: [
        { name: 'Square Wave (N=7)', vals: { N: 7, type: 1, f0: 50, amp: 5, ph: 0 } },
        { name: 'Gibbs Ringing (N=25)', vals: { N: 25, type: 1, f0: 50, amp: 5, ph: 0 } },
        { name: 'Sawtooth (All Harmonics)', vals: { N: 12, type: 2, f0: 50, amp: 5, ph: 0 } }
      ],
      compute(p, t) {
        const coeffs = [];
        for (let k = 1; k <= p.N; k++) {
          if (p.type === 1) { // Square: odd 4/(n*pi)
            const n = 2 * k - 1;
            coeffs.push({ n, a: (4 * p.amp) / (n * Math.PI) });
          } else if (p.type === 2) { // Sawtooth: all 2*(-1)^(n+1)/(n*pi)
            coeffs.push({ n: k, a: ((2 * p.amp) / (k * Math.PI)) * (k % 2 === 1 ? 1 : -1) });
          } else { // Triangle: odd 8/(n*pi)^2 alternating
            const n = 2 * k - 1;
            coeffs.push({ n, a: ((8 * p.amp) / (n * n * Math.PI * Math.PI)) * (k % 2 === 1 ? 1 : -1) });
          }
        }
        const phR = (p.ph * Math.PI) / 180;
        const evalW = (xRad) => coeffs.reduce((s, c) => s + c.a * Math.sin(c.n * xRad + phR), 0);
        const a1 = Math.abs(coeffs[0].a);
        const harmSq = coeffs.slice(1).reduce((s, c) => s + c.a * c.a, 0);
        const thd = (Math.sqrt(harmSq) / Math.max(1e-4, a1)) * 100;
        const bwHz = coeffs[coeffs.length - 1].n * p.f0;
        return {
          coeffs, evalW, thd, bwHz,
          status: p.type === 1 && p.N >= 9 ? `✓ Sharp Square + 9% Gibbs Ringing (${p.N} Harmonics)` : `Synthesizing ${p.N} Harmonics (THD = ${thd.toFixed(1)}%)`,
          tone: 'good',
          metrics: [
            ['Harmonics (N)', p.N + ' terms'],
            ['Highest Freq', bwHz + ' Hz'],
            ['THD Distortion', thd.toFixed(1) + '%'],
            ['Fundamental A₁', a1.toFixed(2) + ' V']
          ],
          liveEq: `${['Square', 'Sawtooth', 'Triangle'][p.type - 1]} | N=${p.N} → BW = ${bwHz} Hz | THD = ${thd.toFixed(1)}%`,
          insight: p.type === 1
            ? `<strong>Gibbs Phenomenon:</strong> Even with ${p.N} odd harmonics (1st, 3rd, 5th…), a jump discontinuity always keeps a ~9% overshoot spike at the corners—which requires wider bandwidth on high-speed digital buses!`
            : `<strong>Fast vs Slow Decay:</strong> Triangle waves decay rapidly as <strong>1/n&sup2;</strong> (needing just 3–4 harmonics!), whereas Sawtooth &amp; Square waves decay slowly as <strong>1/n</strong>!`,
          topPlot: {
            title: 'SYNTHESIZED FOURIER WAVEFORM f(t) vs PHASE',
            xMin: 0, xMax: 6.28, yMin: -p.amp * 1.4, yMax: p.amp * 1.4, xLabel: 'Phase ω₀t (rad)', yLabel: 'Volts',
            curves: [{ label: `N = ${p.N} Sum`, color: '#38BDF8', pts: sample(0, 6.28, 130, x => evalW(x + t * 0.9)) }]
          },
          botPlot: {
            title: 'HARMONIC AMPLITUDE SPECTRUM |A_n| vs HARMONIC ORDER n',
            xMin: 0, xMax: Math.max(10, coeffs[coeffs.length - 1].n + 1), yMin: 0, yMax: a1 * 1.15, xLabel: 'Harmonic Order (n)', yLabel: '|A_n| (V)',
            curves: coeffs.map(c => ({ color: '#FBBF24', width: 3.2, pts: [[c.n, 0], [c.n, Math.abs(c.a)]] }))
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('LIVE ROTATING FOURIER EPICYCLES', 150, 22);
        let x = 150, y = 176;
        const scale = 64 / Math.max(1, Math.abs(r.coeffs[0].a));
        const showN = Math.min(8, r.coeffs.length);
        for (let i = 0; i < showN; i++) {
          const c = r.coeffs[i];
          const rad = Math.abs(c.a) * scale;
          ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
          const ang = c.n * t * 1.1 + (p.ph * Math.PI) / 180 + (c.a < 0 ? Math.PI : 0);
          const nx = x + Math.cos(ang) * rad, ny = y - Math.sin(ang) * rad;
          ctx.strokeStyle = i === 0 ? '#38BDF8' : (i === 1 ? '#34D399' : '#FBBF24'); ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
          x = nx; y = ny;
        }
        ctx.fillStyle = '#FB7185'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        gfx.drawGaugeBox(ctx, `BANDWIDTH = ${r.bwHz} Hz (${p.N} HARMONICS)`, `THD = ${r.thd.toFixed(1)}% | Fundamental = ${Math.abs(r.coeffs[0].a).toFixed(2)} V`, p.N / 25, '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Digital Clocks Radiate High-Frequency EMI', title: 'Sharp Square Edges Need 10× Bandwidth!', body: 'A 100 MHz microcontroller square clock contains strong 3rd (300 MHz), 5th (500 MHz), and 7th (700 MHz) harmonics—requiring 1 GHz+ oscilloscopes and careful EMI shielding!' },
        { kicker: 'Governing Physics', title: 'Orthogonal Sine Decomposition', body: 'Jean-Baptiste Fourier proved every periodic signal can be synthesized uniquely from integer multiples of its fundamental frequency <em>f<sub>0</sub></em>.' },
        { kicker: 'Power Quality Rule', title: 'IEEE 519 Limit: Keep Grid THD < 5%', body: 'Nonlinear rectifiers and VFDs inject 5th &amp; 7th harmonics into factory grids—overheating neutral wires and transformers unless filtered below 5% THD!' }
      ]
    },

    /* EL19 */
    {
      id: 'el19', pill: 'AM / FM Radio', tag: 'RF Communications', appTag: 'AM Overmodulation & FM Carson Bandwidth',
      title: 'AM & FM Radio Modulation & Sideband Spectrum Lab',
      short: 'Modulate an RF carrier with an audio message! Compare AM envelope overmodulation (m > 1) against wide-band FM frequency deviation and live Carson sidebands.',
      subtitle: 'Inspect modulated RF waveforms and dynamic sideband spectra side-by-side—connecting radio broadcasting, aviation VHF, and telemetry links!',
      appLabel: 'RF Transmitter & Sideband Meter', schLabel: 'AM vs FM Envelope Comparison',
      legend: [['f_c', 'RF Carrier Frequency'], ['m / β', 'Modulation Index'], ['BW', 'Occupied RF Bandwidth']],
      formula: 'AM: (1+m&middot;cos&omega;<sub>m</sub>t)cos&omega;<sub>c</sub>t &nbsp;|&nbsp; FM BW &approx; 2(&beta;+1)f<sub>m</sub>',
      theoryHint: 'Aviation VHF AM (118–137 MHz) · FM Stereo Broadcast · Satellite Telemetry',
      params: [
        { k: 'mode', sym: 'Mode', label: 'Modulation (1=AM, 2=FM)', min: 1, max: 2, step: 1, def: 1, unit: '', fmt: v => v === 1 ? 'AM Radio' : 'FM Radio' },
        { k: 'idx', sym: 'm / β', label: 'Modulation Index (m or β)', min: 0.1, max: 3.0, step: 0.1, def: 0.8, unit: '' },
        { k: 'fm', sym: 'f_m', label: 'Message Audio Freq (f_m)', min: 1, max: 15, step: 1, def: 4, unit: 'kHz' },
        { k: 'fc', sym: 'f_c', label: 'RF Carrier Freq (f_c)', min: 50, max: 200, step: 10, def: 100, unit: 'kHz' },
        { k: 'pc', sym: 'P_c', label: 'Carrier Power (P_c)', min: 10, max: 100, step: 10, def: 50, unit: 'W' }
      ],
      presets: [
        { name: 'Clean 80% Aviation AM', vals: { mode: 1, idx: 0.8, fm: 4, fc: 100, pc: 50 } },
        { name: 'AM Overmodulation (m=1.5!)', vals: { mode: 1, idx: 1.5, fm: 4, fc: 100, pc: 50 }, warn: true },
        { name: 'Wideband FM (β=2.5)', vals: { mode: 2, idx: 2.5, fm: 5, fc: 100, pc: 50 } }
      ],
      compute(p, t) {
        const isAm = p.mode === 1;
        const overAm = isAm && p.idx > 1.0;
        const bwKhz = isAm ? 2 * p.fm : 2 * (p.idx + 1) * p.fm; // Carson's Rule for FM
        const pTot = isAm ? p.pc * (1 + 0.5 * p.idx * p.idx) : p.pc;
        const effPct = isAm ? ((0.5 * p.idx * p.idx) / (1 + 0.5 * p.idx * p.idx)) * 100 : 100;
        const evalRf = (x) => isAm
          ? (1 + p.idx * Math.sin(2 * Math.PI * 1.2 * x)) * Math.sin(2 * Math.PI * 12 * x)
          : Math.sin(2 * Math.PI * 12 * x + p.idx * 2.2 * Math.sin(2 * Math.PI * 1.2 * x));
        return {
          isAm, overAm, bwKhz, pTot, effPct, evalRf,
          status: overAm ? `⚠ AM OVERMODULATION (m=${p.idx} > 1.0) — Distortion!` : `✓ ${isAm ? 'AM' : 'FM'} Clean TX (BW = ${bwKhz.toFixed(0)} kHz)`,
          tone: overAm ? 'warn' : 'good',
          metrics: [
            ['RF Bandwidth', bwKhz.toFixed(0) + ' kHz'],
            ['Total TX Power', pTot.toFixed(1) + ' W'],
            ['Sideband Eff', effPct.toFixed(1) + '%'],
            ['Index (m / β)', p.idx.toFixed(1)]
          ],
          liveEq: isAm ? `AM: BW=2f_m=${bwKhz}kHz | P_tot=${pTot.toFixed(1)}W | Eff=${effPct.toFixed(0)}%` : `FM Carson BW = 2(β+1)f_m = ${bwKhz.toFixed(0)} kHz | Constant Envelope P=${p.pc}W`,
          insight: overAm
            ? `<strong>AM Envelope Pinch-Off!</strong> Setting m = ${p.idx.toFixed(1)} &gt; 1.0 flips carrier phase and creates harsh audio splatter into adjacent radio channels! Keep AM index &le; 1.0!`
            : (isAm ? `<strong>Why Aircraft Still Use AM VHF:</strong> Even if two pilots transmit simultaneously on AM, both voices remain audible instead of the louder one completely masking the weaker emergency call (FM capture effect)!`
              : `<strong>FM Noise Immunity:</strong> Because information lives purely in frequency—not amplitude—FM receivers clip amplitude static noise cleanly while trading wider Carson bandwidth (${bwKhz.toFixed(0)} kHz)!`),
          topPlot: {
            title: isAm ? 'MODULATED AM CARRIER ENVELOPE (m > 1 CLIPS!)' : 'CONSTANT-ENVELOPE FM CARRIER (FREQUENCY SWING)',
            xMin: 0, xMax: 1.0, yMin: -2.6, yMax: 2.6, xLabel: 'Time (norm)', yLabel: 'RF (V)',
            curves: [{ label: isAm ? 'AM Wave' : 'FM Wave', color: overAm ? '#FB7185' : '#38BDF8', pts: sample(0, 1.0, 180, x => evalRf(x + t * 0.08)) }]
          },
          botPlot: {
            title: 'RF SPECTRUM — CARRIER f_c & SIDEBANDS (kHz)',
            xMin: p.fc - 40, xMax: p.fc + 40, yMin: 0, yMax: 1.2, xLabel: 'Frequency (kHz)', yLabel: 'Rel Amp',
            curves: (() => {
              const lines = [{ color: '#38BDF8', width: 3.2, pts: [[p.fc, 0], [p.fc, isAm ? 1.0 : Math.max(0.15, Math.abs(Math.cos(p.idx * 0.7)))]] }];
              const nSide = isAm ? 1 : Math.min(5, Math.ceil(p.idx) + 1);
              for (let k = 1; k <= nSide; k++) {
                const amp = isAm ? p.idx / 2 : Math.max(0.08, Math.pow(p.idx / (2 * k), k) * Math.exp(-0.2 * p.idx));
                lines.push({ color: '#FBBF24', width: 2.8, pts: [[p.fc - k * p.fm, 0], [p.fc - k * p.fm, Math.min(1.1, amp)]] });
                lines.push({ color: '#FBBF24', width: 2.8, pts: [[p.fc + k * p.fm, 0], [p.fc + k * p.fm, Math.min(1.1, amp)]] });
              }
              return lines;
            })()
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(r.isAm ? 'AM RADIO TRANSMITTER TOWER' : 'FM WIDEBAND RF TRANSMITTER', 150, 22);
        // Radio tower radiating animated concentric RF wave rings
        const tx = 150, ty = 128;
        for (let k = 0; k < 4; k++) {
          const rad = 18 + ((t * 36 + k * 28) % 110);
          ctx.strokeStyle = `rgba(56,189,248,${Math.max(0, 1 - rad / 120)})`; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(tx, ty, rad, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        }
        ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - 32, 282); ctx.moveTo(tx, ty); ctx.lineTo(tx + 32, 282);
        ctx.moveTo(tx - 16, 206); ctx.lineTo(tx + 16, 206); ctx.moveTo(tx - 24, 244); ctx.lineTo(tx + 24, 244); ctx.stroke();
        ctx.fillStyle = r.overAm ? '#FB7185' : '#34D399'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI * 2); ctx.fill();
        gfx.drawGaugeBox(ctx, `${r.isAm ? 'AM' : 'FM'} BANDWIDTH = ${r.bwKhz.toFixed(0)} kHz | TX ${r.pTot.toFixed(0)} W`, `Carrier ${p.fc} kHz ± Sidebands | Eff ${r.effPct.toFixed(0)}%`, Math.min(1, r.bwKhz / 120), r.overAm ? '#FB7185' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why AM Wastes 67% Power & FM Dominates Music', title: 'Carrier Efficiency vs Noise Immunity', body: 'Even at 100% AM modulation, two-thirds of transmitter power sits in the uninformative carrier! FM achieves constant-envelope 100% class-C amplifier efficiency and crystal-clear static rejection.' },
        { kicker: 'Governing Physics', title: 'Carson\'s Bandwidth Rule for FM', body: 'FM theoretically creates infinite Bessel-function sidebands—Carson\'s rule <em>BW &approx; 2(&beta;+1)f<sub>m</sub></em> captures 98% of transmitted RF power!' },
        { kicker: 'Aviation Rule', title: 'Why ATC Uses AM Instead of FM', body: 'Because FM locks onto only the strongest transmitter ("capture effect"), a strong radio could block a weak Mayday call—so global aviation VHF stays AM!' }
      ]
    },

    /* EL20 */
    {
      id: 'el20', pill: 'RF VSWR Line', tag: 'RF & Microwaves', appTag: 'Coaxial Impedance Match, Reflections & VSWR',
      title: 'Transmission Line Impedance Matching & VSWR Lab',
      short: 'Terminate a 50 Ω coax cable with a mismatched antenna (R_L + jX_L)! Watch standing-wave voltage peaks form along the cable, measure Reflection |Γ|, and check VSWR & Return Loss.',
      subtitle: 'Understand why high-speed PCBs, 5G antennas, and satellite dishes demand VSWR < 1.5—or risk bouncing transmitter power straight back into the amplifier!',
      appLabel: 'Live Coax Standing-Wave Envelope', schLabel: 'Reflection |Γ| & Return Loss Map',
      legend: [['Γ', 'Reflection (Z_L−Z₀)/(Z_L+Z₀)'], ['VSWR', '(1+|Γ|) / (1−|Γ|)'], ['RL (dB)', '−20 log₁₀|Γ| Return Loss']],
      formula: '&Gamma; = (Z<sub>L</sub>&minus;Z<sub>0</sub>)/(Z<sub>L</sub>+Z<sub>0</sub>) &nbsp;|&nbsp; VSWR = (1+|&Gamma;|)/(1&minus;|&Gamma;|)',
      theoryHint: '5G Antenna Tuning · 50 Ω Microstrip PCBs · Return Loss ≥ 14 dB Target',
      params: [
        { k: 'rl', sym: 'R_L', label: 'Antenna Load Real (R_L)', min: 5, max: 200, step: 5, def: 50, unit: 'Ω' },
        { k: 'xl', sym: 'X_L', label: 'Antenna Reactance (X_L)', min: -120, max: 120, step: 5, def: 0, unit: 'Ω' },
        { k: 'z0', sym: 'Z₀', label: 'Coax Characteristic Z₀', min: 25, max: 100, step: 5, def: 50, unit: 'Ω' },
        { k: 'pin', sym: 'P_tx', label: 'Transmitter Power (P_tx)', min: 1, max: 100, step: 5, def: 25, unit: 'W' },
        { k: 'len', sym: 'L/λ', label: 'Cable Length (Wavelengths)', min: 0.5, max: 2.5, step: 0.25, def: 1.5, unit: 'λ' }
      ],
      presets: [
        { name: 'Perfect 50Ω Match (VSWR 1.0)', vals: { rl: 50, xl: 0, z0: 50, pin: 25, len: 1.5 } },
        { name: 'Reactive Detuned Antenna', vals: { rl: 75, xl: 65, z0: 50, pin: 25, len: 1.5 }, warn: true },
        { name: 'Severe Mismatch (VSWR > 4!)', vals: { rl: 15, xl: -40, z0: 50, pin: 50, len: 1.5 }, warn: true }
      ],
      compute(p, t) {
        const numRe = p.rl - p.z0, numIm = p.xl;
        const denRe = p.rl + p.z0, denIm = p.xl;
        const gMag = Math.hypot(numRe, numIm) / Math.max(1e-6, Math.hypot(denRe, denIm));
        const gAng = Math.atan2(numIm, numRe) - Math.atan2(denIm, denRe);
        const vswr = gMag >= 0.99 ? 99 : (1 + gMag) / (1 - gMag);
        const rlDb = gMag < 1e-4 ? 60 : -20 * Math.log10(gMag);
        const pRef = p.pin * gMag * gMag;
        const pDel = p.pin - pRef;
        const bad = vswr > 2.0;
        return {
          gMag, gAng, vswr, rlDb, pRef, pDel, bad,
          status: bad ? `⚠ HIGH VSWR (${vswr.toFixed(2)}:1) — ${pRef.toFixed(1)}W Reflected!` : `✓ Clean RF Match (VSWR ${vswr.toFixed(2)}:1, RL ${rlDb.toFixed(1)} dB)`,
          tone: bad ? 'warn' : (vswr > 1.5 ? 'amber' : 'good'),
          metrics: [
            ['VSWR Ratio', vswr.toFixed(2) + ' : 1'],
            ['Reflection |Γ|', gMag.toFixed(3)],
            ['Return Loss', rlDb.toFixed(1) + ' dB'],
            ['Reflected P', pRef.toFixed(1) + ' W']
          ],
          liveEq: `|Γ|=${gMag.toFixed(3)} → VSWR=${vswr.toFixed(2)}:1 | Delivered ${pDel.toFixed(1)}W, Reflected ${pRef.toFixed(1)}W (${(gMag*gMag*100).toFixed(1)}%)`,
          insight: bad
            ? `<strong>Antenna Mismatch Alert!</strong> ${(gMag * gMag * 100).toFixed(0)}% of your RF power (<strong>${pRef.toFixed(1)} W</strong>) bounces straight back down the coax—forming standing-wave voltage hot spots that can fry the RF amplifier!`
            : `<strong>Clean Traveling Wave:</strong> With Z<sub>L</sub> matched near ${p.z0} &Omega;, Return Loss hits <strong>${rlDb.toFixed(1)} dB</strong> and <strong>${((pDel / p.pin) * 100).toFixed(1)}%</strong> of power radiates cleanly!`,
          topPlot: {
            title: 'STANDING-WAVE VOLTAGE ENVELOPE |V(z)| ALONG COAX LINE',
            xMin: 0, xMax: p.len, yMin: 0, yMax: 2.2, xLabel: 'Distance from Antenna (λ)', yLabel: '|V| (norm)',
            curves: [
              { label: 'Envelope |V(z)|', color: '#FBBF24', dashed: true, pts: sample(0, p.len, 90, z => Math.hypot(1 + gMag * Math.cos(gAng - 4 * Math.PI * z), gMag * Math.sin(gAng - 4 * Math.PI * z))) },
              { label: 'Live Wave v(z,t)', color: bad ? '#FB7185' : '#38BDF8', pts: sample(0, p.len, 90, z => Math.abs(Math.cos(2 * Math.PI * z - t * 2.5) + gMag * Math.cos(-2 * Math.PI * z - t * 2.5 + gAng))) }
            ]
          },
          botPlot: {
            title: 'VSWR vs LOAD RESISTANCE R_L (MINIMUM 1.0 AT R_L = Z₀)',
            xMin: 5, xMax: 200, yMin: 1, yMax: 8, xLabel: 'Load Resistance R_L (Ω)', yLabel: 'VSWR',
            curves: [{ label: 'VSWR(R_L)', color: '#34D399', pts: sample(5, 200, 60, r => { const gm = Math.hypot(r - p.z0, p.xl) / Math.hypot(r + p.z0, p.xl); return Math.min(8, (1 + gm) / Math.max(0.05, 1 - gm)); }) }],
            dot: { x: p.rl, y: Math.min(8, vswr), color: bad ? '#FB7185' : '#34D399', label: `${vswr.toFixed(2)}:1` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`COAX TRANSMISSION LINE (Z₀ = ${p.z0} Ω)`, 150, 22);
        // Coax cable pipe + forward cyan wave + reflected coral wave
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.4;
        ctx.fillRect(28, 146, 198, 48); ctx.strokeRect(28, 146, 198, 48);
        gfx.drawFlowParticles(ctx, 32, 222, [160], t, 0.55, '#38BDF8');
        if (r.gMag > 0.08) gfx.drawFlowParticles(ctx, 32, 222, [182], -t, 0.55, '#FB7185');
        // Antenna dipole symbol on right end
        ctx.strokeStyle = r.bad ? '#FB7185' : '#34D399'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(226, 170); ctx.lineTo(254, 170); ctx.moveTo(254, 108); ctx.lineTo(254, 232); ctx.stroke();
        ctx.fillStyle = '#38BDF8'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText(`FWD ${p.pin}W →`, 110, 134);
        ctx.fillStyle = '#FB7185'; ctx.fillText(`← REF ${r.pRef.toFixed(1)}W`, 110, 214);
        gfx.drawGaugeBox(ctx, `RADIATED POWER = ${r.pDel.toFixed(1)} / ${p.pin} W (${((r.pDel / p.pin) * 100).toFixed(0)}%)`, `VSWR = ${r.vswr.toFixed(2)}:1 | Return Loss = ${r.rlDb.toFixed(1)} dB`, r.pDel / p.pin, r.bad ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why High-Speed USB, PCIe & 5G Need Controlled Impedance', title: 'Stopping Signal Reflections at GHz Speeds', body: 'Whenever cable length exceeds ~1/10th of a signal wavelength, wires behave as transmission lines—a mismatched load reflects energy backward, corrupting digital bits or burning out RF transmitters!' },
        { kicker: 'Governing Physics', title: 'Standing Waves From Forward + Reflected Interference', body: 'When reflected wave <em>&Gamma;</em> interferes with the forward wave, peaks reach <em>(1+|&Gamma;|)</em> and nulls drop to <em>(1&minus;|&Gamma;|)</em> every half-wavelength (&lambda;/2)!' },
        { kicker: 'RF Industry Spec', title: 'Target VSWR ≤ 1.5 (Return Loss ≥ 14 dB)', body: 'A 1.5:1 VSWR reflects less than 4% of power—achieved using Smith Chart LC matching networks or quarter-wave (&lambda;/4) impedance transformers!' }
      ]
    }
  ];

  window.registerCoreLabs('elec', ELEC_LABS);
})();
