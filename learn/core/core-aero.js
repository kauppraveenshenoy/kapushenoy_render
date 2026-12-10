/* ============================================================================
 * 20 CORE AERONAUTICAL ENGINEERING EXPERIMENTS (AE01 - AE20)
 * Every lab has 5-6 tunable parameters, real-world visual + schematic mode,
 * live calibrated curves, synchronized scopes, & 3-card industry dossiers.
 * ============================================================================ */

(function () {
  const isa = (hKm, dT = 0) => {
    const h = Math.max(0, Math.min(25, hKm));
    let T, P;
    if (h <= 11) {
      T = 288.15 - 6.5 * h + dT;
      P = 101325 * Math.pow((288.15 - 6.5 * h) / 288.15, 5.2561);
    } else {
      T = 216.65 + dT;
      P = 22632 * Math.exp(-0.1577 * (h - 11));
    }
    const rho = P / (287.05 * Math.max(150, T));
    const a = Math.sqrt(1.4 * 287.05 * Math.max(150, T));
    return { T, P, rho, a };
  };

  const sample = (xMin, xMax, n, fn) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const x = xMin + ((xMax - xMin) * i) / n;
      out.push([x, fn(x)]);
    }
    return out;
  };

  const pmNu = (M, g) => {
    if (M <= 1.0001) return 0;
    const gp = Math.sqrt((g + 1) / (g - 1));
    const m2 = Math.sqrt(M * M - 1);
    return (gp * Math.atan(m2 / gp) - Math.atan(m2)) * (180 / Math.PI);
  };

  const solvePM = (nuDeg, g) => {
    let lo = 1.001, hi = 9.0;
    for (let i = 0; i < 36; i++) {
      const mid = 0.5 * (lo + hi);
      if (pmNu(mid, g) < nuDeg) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  };

  const AERO_LABS = [
    /* AE01 */
    {
      id: 'ae01', pill: 'ISA Atmosphere', tag: 'Atmospheric Flight', appTag: 'Altimetry & Jet Cruise Layers',
      title: 'ISA Standard Atmosphere & IAS/TAS/Mach Lab',
      short: 'Climb from sea level to 20 km across the Tropopause! Convert Indicated Airspeed (IAS) to True Airspeed (TAS) and Mach under hot/cold ISA deviations.',
      subtitle: 'Explore how temperature lapse, air density drop, and ISA deviations transform cockpit Indicated Airspeed (IAS) into True Airspeed (TAS) and Mach number.',
      appLabel: 'Atmosphere Altitude Cutaway', schLabel: 'ISA Lapse Profile Schematic',
      legend: [['h', 'Geometric Altitude (km)'], ['TAS', 'IAS × √(ρ₀/ρ)'], ['ΔT', 'Hot/Cold Day ISA Deviation']],
      formula: 'T(h)=288.15&minus;6.5h+&Delta;T &nbsp;|&nbsp; TAS = IAS&middot;&radic;(&rho;<sub>0</sub>/&rho;) &nbsp;|&nbsp; M = TAS/&radic;(&gamma;RT)',
      theoryHint: 'Airliner Flight Levels · Coffin Corner · Hot-and-High Airport Performance',
      params: [
        { k: 'h', sym: 'h', label: 'Cruise Altitude (h)', min: 0, max: 20, step: 0.5, def: 10.5, unit: 'km' },
        { k: 'ias', sym: 'IAS', label: 'Indicated Airspeed (IAS)', min: 60, max: 200, step: 5, def: 135, unit: 'm/s' },
        { k: 'dT', sym: 'ΔT', label: 'ISA Temp Deviation (ΔT)', min: -25, max: 30, step: 1, def: 0, unit: '°C' },
        { k: 'qnh', sym: 'QNH', label: 'Sea-Level Pressure (QNH)', min: 970, max: 1040, step: 2, def: 1013, unit: 'hPa' },
        { k: 'mmo', sym: 'M_mo', label: 'Max Operating Mach (M_mo)', min: 0.65, max: 0.95, step: 0.02, def: 0.84, unit: 'M' }
      ],
      presets: [
        { name: 'Airliner FL350', vals: { h: 10.5, ias: 135, dT: 0, qnh: 1013, mmo: 0.84 } },
        { name: 'Hot & High Takeoff', vals: { h: 2.5, ias: 75, dT: 25, qnh: 995, mmo: 0.84 } },
        { name: 'U-2 Stratosphere', vals: { h: 19.0, ias: 65, dT: -5, qnh: 1013, mmo: 0.78 }, warn: true }
      ],
      compute(p, t) {
        const at = isa(p.h, p.dT);
        const P = at.P * (p.qnh / 1013.25);
        const rho = P / (287.05 * at.T);
        const tas = p.ias * Math.sqrt(1.225 / rho);
        const M = tas / at.a;
        const densAlt = p.h + (p.dT / 6.5) * 0.78;
        const overM = M > p.mmo;
        return {
          at, P, rho, tas, M, densAlt,
          status: overM ? `⚠ Overspeed Mach! (${M.toFixed(2)} > ${p.mmo})` : (p.h > 11 ? 'Stratosphere (Isothermal 216.7 K)' : 'Troposphere (Lapse -6.5 K/km)'),
          tone: overM ? 'warn' : (p.h > 11 ? 'good' : 'blue'),
          metrics: [
            ['Air Density (ρ)', rho.toFixed(3) + ' kg/m³'],
            ['True Airspeed', Math.round(tas) + ' m/s'],
            ['Mach Number', 'M ' + M.toFixed(2)],
            ['Temp / Speed a', `${(at.T - 273.15).toFixed(0)}°C / ${Math.round(at.a)}`]
          ],
          liveEq: `h=${p.h}km → ρ=${rho.toFixed(3)} kg/m³ | TAS=${tas.toFixed(0)} m/s (${((tas/p.ias-1)*100).toFixed(0)}% > IAS) | M=${M.toFixed(2)}`,
          insight: overM
            ? `<strong>Mach Overspeed Warning!</strong> Thin air at ${p.h} km boosted TAS to <strong>${Math.round(tas)} m/s (M ${M.toFixed(2)})</strong> past M<sub>mo</sub> (${p.mmo})—approaching high-altitude Coffin Corner!`
            : `<strong>Why Jets Cruise High:</strong> At ${p.h} km, density drops to <strong>${((rho / 1.225) * 100).toFixed(0)}%</strong> of sea level, letting ${p.ias} m/s IAS deliver <strong>${Math.round(tas)} m/s</strong> True Airspeed (Density Alt ${densAlt.toFixed(1)} km)!`,
          topPlot: {
            title: 'ISA DENSITY RATIO (ρ/ρ₀) & MACH vs ALTITUDE',
            xMin: 0, xMax: 20, yMin: 0, yMax: 1.4, xLabel: 'Altitude h (km)', yLabel: 'Ratio / Mach',
            shade: { x1: 11, x2: 20, color: 'rgba(56, 189, 248, 0.08)' },
            curves: [
              { label: 'ρ / ρ₀', color: '#38BDF8', pts: sample(0, 20, 60, h => isa(h, p.dT).rho / 1.225) },
              { label: 'Mach M(h)', color: '#FBBF24', pts: sample(0, 20, 60, h => { const a = isa(h, p.dT); return (p.ias * Math.sqrt(1.225 / a.rho)) / a.a; }) }
            ],
            dot: { x: p.h, y: Math.min(1.4, M), color: overM ? '#FB7185' : '#34D399', label: `M=${M.toFixed(2)}` }
          },
          scope: {
            title: 'LIVE AIRSPEED TELEMETRY — TAS vs IAS (m/s)', yLabel: 'm/s', yMax: 420, unit: '',
            a: tas + 2 * Math.sin(t * 2), b: p.ias, aLbl: 'TAS', bLbl: 'IAS', aCol: overM ? '#FB7185' : '#38BDF8', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(mode === 'app' ? 'ATMOSPHERE LAYERS & JET ALTITUDE' : 'ISA LAPSE & DENSITY COLUMN', 150, 22);
        // Atmospheric gradient sky column
        const sky = ctx.createLinearGradient(0, 38, 0, 300);
        sky.addColorStop(0, '#020617'); sky.addColorStop(0.45, '#1E3A8A'); sky.addColorStop(1, '#0EA5E9');
        ctx.fillStyle = sky; ctx.fillRect(24, 38, 252, 262);
        // Tropopause line at 11 km
        const yTrop = 300 - (11 / 20) * 262;
        ctx.strokeStyle = 'rgba(251,191,36,0.7)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(24, yTrop); ctx.lineTo(276, yTrop); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'right';
        ctx.fillText('TROPOPAUSE 11 km', 270, yTrop - 4);
        // Aircraft flying at live altitude yAlt
        const yAlt = 300 - (p.h / 20) * 250;
        gfx.drawFlowParticles(ctx, 28, 272, [yAlt - 12, yAlt + 12], -t, 0.25 + r.M * 0.4, 'rgba(224,242,254,0.45)');
        ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = r.M > p.mmo ? '#FB7185' : '#38BDF8'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(180, yAlt); ctx.lineTo(132, yAlt - 7); ctx.lineTo(122, yAlt - 18); ctx.lineTo(132, yAlt + 5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        gfx.drawGaugeBox(ctx, `ALTITUDE ${p.h.toFixed(1)} km | PRESSURE ${(r.P / 1000).toFixed(1)} kPa`, `TAS ${Math.round(r.tas)} m/s | Density Alt ${r.densAlt.toFixed(1)} km`, p.h / 20, '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Aviation Standardizes the Atmosphere', title: 'Flight Levels, Engine Thrust & Hot-and-High Takeoffs', body: 'Aircraft engines and wings depend on air <strong>density (&rho;)</strong>, not geometric height. On a +30&deg;C hot day at Denver or Leh, thinner air creates a much higher <strong>Density Altitude</strong>—requiring up to 40% longer runways and reduced takeoff payload!' },
        { kicker: 'Governing Physics', title: 'Hydrostatic Equilibrium & The Tropopause', body: 'Temperature drops linearly at <strong>&minus;6.5&deg;C/km</strong> up to 11 km (Tropopause), then stays isothermal at <strong>216.65 K (&minus;56.5&deg;C)</strong> up to 20 km. Because pitot dynamic pressure scales with &rho;V&sup2;, keeping IAS constant causes TAS to rise rapidly with altitude!' },
        { kicker: 'Flight Operations Rules', title: 'Avoiding High-Altitude Coffin Corner', body: 'As altitude climbs, minimum stall TAS rises while maximum Mach speed (M<sub>mo</sub>) falls—pinching the safe flight envelope into the famous <strong>Coffin Corner</strong> (U-2 flies with just a ~10 knot margin at 21 km!).' }
      ]
    },

    /* AE02 */
    {
      id: 'ae02', pill: 'Pitot-Static Probe', tag: 'Air Data Systems', appTag: 'Flight Instrumentation & Icing',
      title: 'Pitot-Static Airspeed & Compressible Mach Probe',
      short: 'Measure stagnation vs static pressure across subsonic & transonic flight! Compare incompressible Bernoulli error and simulate dangerous Pitot icing blockage.',
      subtitle: 'See how aircraft Air Data Computers extract airspeed from total vs static pressure—and why compressibility and pitot-probe icing cause critical cockpit errors.',
      appLabel: 'Heated Pitot-Static Tube', schLabel: 'Differential Pressure Schematic',
      legend: [['P_t', 'Total Stagnation Pressure'], ['P_s', 'Ambient Static Port'], ['q_c', 'Impact Pressure (P_t − P_s)']],
      formula: 'q<sub>c</sub> = P<sub>s</sub>[(1+0.2M&sup2;)<sup>3.5</sup> &minus; 1] &nbsp;|&nbsp; V<sub>inc</sub> = &radic;(2q<sub>c</sub>/&rho;)',
      theoryHint: 'Air Data Computers · Compressibility Error · Pitot Icing Safety (AF447 Lesson)',
      params: [
        { k: 'V', sym: 'V', label: 'True Airspeed (V)', min: 30, max: 310, step: 5, def: 180, unit: 'm/s' },
        { k: 'h', sym: 'h', label: 'Altitude (h)', min: 0, max: 14, step: 0.5, def: 6.0, unit: 'km' },
        { k: 'ice', sym: 'Ice', label: 'Pitot Icing Blockage (%)', min: 0, max: 100, step: 5, def: 0, unit: '%' },
        { k: 'aoa', sym: 'α_p', label: 'Probe Misalignment (α)', min: 0, max: 20, step: 1, def: 2, unit: '°' },
        { k: 'serr', sym: 'ΔP_s', label: 'Static Port Bias', min: -1.5, max: 1.5, step: 0.1, def: 0, unit: 'kPa' }
      ],
      presets: [
        { name: 'Clean Subsonic (M=0.3)', vals: { V: 100, h: 2.0, ice: 0, aoa: 1, serr: 0 } },
        { name: 'Transonic Jet (M=0.85)', vals: { V: 265, h: 10.0, ice: 0, aoa: 2, serr: 0 } },
        { name: 'Severe Pitot Icing!', vals: { V: 220, h: 9.0, ice: 85, aoa: 4, serr: 0 }, warn: true }
      ],
      compute(p, t) {
        const at = isa(p.h);
        const M = p.V / at.a;
        const cosLoss = Math.pow(Math.cos((p.aoa * Math.PI) / 180), 2);
        const qcTrue = at.P * (Math.pow(1 + 0.2 * M * M, 3.5) - 1);
        const qcMeas = Math.max(0, qcTrue * (1 - p.ice / 100) * cosLoss - p.serr * 1000);
        const vInc = Math.sqrt((2 * qcMeas) / at.rho);
        const compErrPct = M > 0.05 ? ((Math.sqrt((2 * qcTrue) / at.rho) - p.V) / p.V) * 100 : 0;
        const warn = p.ice > 30 || Math.abs(vInc - p.V) > 25;
        return {
          at, M, qcTrue, qcMeas, vInc, compErrPct,
          status: p.ice > 30 ? '⚠ Pitot Icing — Airspeed Unreliable!' : (M > 0.4 ? `Compressibility Bias (+${compErrPct.toFixed(1)}%)` : '✓ Accurate Air Data Reading'),
          tone: warn ? 'warn' : (M > 0.4 ? 'amber' : 'good'),
          metrics: [
            ['Impact Press q_c', (qcMeas / 1000).toFixed(2) + ' kPa'],
            ['Bernoulli V_inc', Math.round(vInc) + ' m/s'],
            ['True Mach (M)', 'M ' + M.toFixed(2)],
            ['Comp. Error', '+' + compErrPct.toFixed(1) + '%']
          ],
          liveEq: `P_s=${(at.P/1000).toFixed(1)} kPa, q_c=${(qcMeas/1000).toFixed(2)} kPa → V_inc=${Math.round(vInc)} vs True ${p.V} m/s`,
          insight: p.ice > 30
            ? `<strong>Pitot Blockage Alert (${p.ice}% Iced)!</strong> Blocked total-pressure port makes cockpit airspeed collapse to <strong>${Math.round(vInc)} m/s</strong> while actual jet speed is ${p.V} m/s—triggering unreliable-airspeed procedures!`
            : `<strong>Compressible Air Physics:</strong> Above Mach 0.3, air compresses inside the Pitot nose—naive Bernoulli over-reads airspeed by <strong>+${compErrPct.toFixed(1)}%</strong> unless the Air Data Computer applies isentropic correction!`,
          topPlot: {
            title: 'INCOMPRESSIBLE ERROR (%) vs FLIGHT MACH NUMBER',
            xMin: 0.05, xMax: 1.0, yMin: 0, yMax: 15, xLabel: 'Flight Mach Number (M)', yLabel: 'Error (%)',
            shade: { x1: 0.3, x2: 1.0, color: 'rgba(251, 191, 36, 0.10)' },
            curves: [{ label: 'Bernoulli Bias %', color: '#38BDF8', pts: sample(0.05, 0.99, 60, m => (Math.sqrt((2 * (Math.pow(1 + 0.2 * m * m, 3.5) - 1)) / (1.4 * m * m)) - 1) * 100) }],
            dot: { x: Math.min(0.99, M), y: Math.min(15, compErrPct), color: warn ? '#FB7185' : '#34D399', label: `M=${M.toFixed(2)}, +${compErrPct.toFixed(1)}%` }
          },
          scope: {
            title: 'LIVE AIR DATA SCOPE — Indicated vs True Airspeed', yLabel: 'm/s', yMax: 340, unit: '',
            a: vInc + 1.5 * Math.sin(t * 2.3), b: p.V, aLbl: 'Pitot V', bLbl: 'True V', aCol: warn ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(mode === 'app' ? 'AIRCRAFT PITOT-STATIC PROBE' : 'DIFFERENTIAL PRESSURE TRANSDUCER', 150, 22);
        gfx.drawFlowParticles(ctx, 18, 282, [96, 130, 166, 204, 236], t, 0.2 + r.M * 0.6, 'rgba(56,189,248,0.55)');
        // Metallic Pitot tube body pointing left into airflow
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(96, 146, 166, 40, [14, 4, 4, 14]); ctx.fill(); ctx.stroke();
        // Stagnation total port at tip + static side ports
        ctx.fillStyle = p.ice > 30 ? '#E0F2FE' : '#FBBF24';
        ctx.beginPath(); ctx.arc(98, 166, 9, 0, Math.PI * 2); ctx.fill();
        if (p.ice > 15) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.beginPath(); ctx.arc(92, 166, 6 + (p.ice / 100) * 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FB7185'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText(`ICE ${p.ice}%`, 92, 132);
        }
        ctx.fillStyle = '#34D399';
        ctx.fillRect(168, 144, 10, 4); ctx.fillRect(168, 184, 10, 4);
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText('P_t (Total)', 72, 206);
        ctx.fillStyle = '#34D399'; ctx.fillText('P_s (Static)', 174, 206);
        gfx.drawGaugeBox(ctx, `IMPACT PRESSURE q_c = ${(r.qcMeas / 1000).toFixed(2)} kPa`, `Readout: ${Math.round(r.vInc)} m/s vs True ${p.V} m/s`, r.qcMeas / 45000, p.ice > 30 ? '#FB7185' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Triple-Redundant Pitot Tubes Are Mandatory', title: 'Air Data Integrity & Heated Anti-Ice Systems', body: 'Modern airliners fly with 3 independent electrically heated Pitot-Static probes feeding separate Air Data Computers. Following lessons from Air France 447, pilots train extensively to recognize blocked Pitot readings and fly Pitch + Power tables manually.' },
        { kicker: 'Governing Physics', title: 'Stagnation Isentropic Compression', body: 'Air decelerating adiabatically to rest inside the Pitot nose rises in pressure to <strong>P<sub>t</sub> = P<sub>s</sub>(1 + 0.2M&sup2;)<sup>3.5</sup></strong>. Below Mach 0.3, binomial expansion simplifies cleanly to Bernoulli <em>P<sub>t</sub> &minus; P<sub>s</sub> &approx; &frac12;&rho;V&sup2;</em>.' },
        { kicker: 'Aerospace Testing Rules', title: 'Probe Placement & Static Source Error', body: 'Mount Pitot probes well outside the fuselage boundary layer (typically on the forward nose cone) and calibrate static position error during flight-test tower fly-bys!' }
      ]
    },

    /* AE03 */
    {
      id: 'ae03', pill: 'Boundary Layer', tag: 'Viscous Aerodynamics', appTag: 'Laminar vs Turbulent Skin Friction',
      title: 'Boundary Layer Laminar–Turbulent Transition Lab',
      short: 'Watch the boundary layer grow along an aircraft wing chord! Compare Blasius laminar vs 1/7th-power turbulent velocity profiles and drag penalty.',
      subtitle: 'Control airspeed, chord length, altitude, and surface roughness to shift the critical Reynolds transition point and slash skin-friction drag.',
      appLabel: 'Wing Surface Boundary Layer', schLabel: 'Velocity Profile u(y) Schematic',
      legend: [['Re_x', 'Local Reynolds Number'], ['δ(x)', 'Boundary Layer Thickness'], ['C_f', 'Skin-Friction Drag Coeff']],
      formula: 'Re<sub>x</sub> = Ux/&nu; &nbsp;|&nbsp; &delta;<sub>lam</sub>=5x/&radic;Re<sub>x</sub> &nbsp;|&nbsp; &delta;<sub>turb</sub>=0.37x/Re<sub>x</sub><sup>0.2</sup>',
      theoryHint: 'Natural Laminar Flow Wings · Riblet Films · Insect Roughness Drag',
      params: [
        { k: 'U', sym: 'U', label: 'Freestream Speed (U)', min: 15, max: 140, step: 5, def: 65, unit: 'm/s' },
        { k: 'c', sym: 'c', label: 'Wing Chord (c)', min: 0.4, max: 4.0, step: 0.2, def: 1.8, unit: 'm' },
        { k: 'recr', sym: 'Re_c', label: 'Transition Re_crit (×10⁵)', min: 1.0, max: 12.0, step: 0.5, def: 5.0, unit: '×10⁵' },
        { k: 'h', sym: 'h', label: 'Altitude (h)', min: 0, max: 12, step: 1, def: 2, unit: 'km' },
        { k: 'rough', sym: 'k_s', label: 'Surface Roughness Boost', min: 1.0, max: 2.2, step: 0.1, def: 1.0, unit: '×' }
      ],
      presets: [
        { name: 'Glider Laminar Wing', vals: { U: 35, c: 1.0, recr: 10.0, h: 2, rough: 1.0 } },
        { name: 'Jet Wing Cruise', vals: { U: 120, c: 3.0, recr: 5.0, h: 10, rough: 1.0 } },
        { name: 'Rough / Bugged Leading Edge', vals: { U: 75, c: 2.0, recr: 1.5, h: 1, rough: 1.8 }, warn: true }
      ],
      compute(p, t) {
        const at = isa(p.h);
        const nu = 1.789e-5 / at.rho;
        const ReL = (p.U * p.c) / nu;
        const xTr = Math.min(p.c, ((p.recr * 1e5) * nu) / p.U);
        const lamFrac = (xTr / p.c) * 100;
        const dEnd = (xTr < p.c ? 0.37 * p.c / Math.pow(ReL, 0.2) : 5 * p.c / Math.sqrt(ReL)) * 1000 * p.rough;
        const cfLam = 1.328 / Math.sqrt(Math.max(100, ReL));
        const cfMix = (xTr < p.c ? (0.074 / Math.pow(ReL, 0.2) - (1742 * (p.recr / 5)) / ReL) : cfLam) * p.rough;
        return {
          nu, ReL, xTr, lamFrac, dEnd, cfMix: Math.max(cfLam, cfMix),
          status: lamFrac > 45 ? `✓ High Laminar Extent (${lamFrac.toFixed(0)}%)` : `Turbulent Dominated (${(100 - lamFrac).toFixed(0)}% Turb)`,
          tone: lamFrac > 45 ? 'good' : (p.rough > 1.3 ? 'warn' : 'blue'),
          metrics: [
            ['Chord Re_c', (ReL / 1e6).toFixed(2) + ' ×10⁶'],
            ['Transition x_tr', `${xTr.toFixed(2)} m (${lamFrac.toFixed(0)}%)`],
            ['TE Thickness δ', dEnd.toFixed(1) + ' mm'],
            ['Drag Coeff C_f', (Math.max(cfLam, cfMix) * 1000).toFixed(2) + ' ×10⁻³']
          ],
          liveEq: `Re_c=${(ReL/1e6).toFixed(2)}M | x_tr=${xTr.toFixed(2)}m | δ(c)=${dEnd.toFixed(1)}mm | C_f=${(Math.max(cfLam, cfMix)*1000).toFixed(2)}e-3`,
          insight: `<strong>Skin-Friction Savings:</strong> Keeping the forward <strong>${lamFrac.toFixed(0)}%</strong> of the wing laminar slashes drag because turbulent eddies carry far higher wall shear stress (but resist stall separation better)!`,
          topPlot: {
            title: 'BOUNDARY LAYER THICKNESS δ(x) ALONG WING CHORD',
            xMin: 0, xMax: p.c, yMin: 0, yMax: Math.max(25, Math.ceil(dEnd * 1.3 / 10) * 10),
            xLabel: 'Distance from Leading Edge x (m)', yLabel: 'δ (mm)',
            shade: { x1: xTr, x2: p.c, color: 'rgba(251, 113, 133, 0.11)' },
            curves: [{
              label: 'δ(x) Growth', color: '#38BDF8',
              pts: sample(0.02, p.c, 70, x => {
                const rex = Math.max(100, (p.U * x) / nu);
                return (x < xTr ? 5 * x / Math.sqrt(rex) : 0.37 * x / Math.pow(rex, 0.2)) * 1000 * p.rough;
              })
            }],
            dot: { x: xTr, y: (5 * xTr / Math.sqrt(Math.max(100, (p.U * xTr) / nu))) * 1000 * p.rough, color: '#FBBF24', label: `Transition x=${xTr.toFixed(2)}m` }
          },
          botPlot: {
            title: 'VELOCITY PROFILE u(y)/U — Laminar (Cyan) vs Turbulent (Gold)',
            xMin: 0, xMax: 1.0, yMin: 0, yMax: 1.0, xLabel: 'Velocity Ratio u / U_∞', yLabel: 'Height y / δ',
            curves: [
              { label: 'Laminar (Blasius)', color: '#38BDF8', pts: sample(0, 1, 30, y => [2 * y - y * y, y]).map(z => z[1]) },
              { label: 'Turbulent (1/7)', color: '#FBBF24', dashed: true, pts: sample(0, 1, 30, y => [Math.pow(y, 1 / 7), y]).map(z => z[1]) }
            ]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('WING BOUNDARY LAYER TRANSITION', 150, 22);
        const yWall = 266, x0 = 24, x1 = 276, xTrPx = x0 + (r.xTr / p.c) * (x1 - x0);
        ctx.fillStyle = '#334155'; ctx.fillRect(x0, yWall, x1 - x0, 18);
        // Laminar fill (cyan) + Turbulent thicker wedge (coral)
        ctx.fillStyle = 'rgba(56,189,248,0.22)';
        ctx.beginPath(); ctx.moveTo(x0, yWall); ctx.quadraticCurveTo((x0 + xTrPx) / 2, yWall - 24, xTrPx, yWall - 32); ctx.lineTo(xTrPx, yWall); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(251,113,133,0.22)';
        ctx.beginPath(); ctx.moveTo(xTrPx, yWall - 32); ctx.lineTo(x1, yWall - 96); ctx.lineTo(x1, yWall); ctx.lineTo(xTrPx, yWall); ctx.closePath(); ctx.fill();
        // Smooth vs wavy turbulent streamlines
        gfx.drawFlowParticles(ctx, x0, xTrPx, [yWall - 10, yWall - 20], t, 0.45, '#38BDF8');
        for (let k = 0; k < 6; k++) {
          const px = xTrPx + ((t * 50 + k * 28) % Math.max(10, x1 - xTrPx));
          const py = yWall - 18 - (k % 3) * 20 + Math.sin(t * 9 + k * 2) * 8;
          ctx.fillStyle = '#FB7185'; ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#FBBF24'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(xTrPx, 110); ctx.lineTo(xTrPx, yWall); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText('TRANSITION', xTrPx, 102);
        gfx.drawGaugeBox(ctx, `LAMINAR EXTENT: ${r.lamFrac.toFixed(0)}% OF CHORD`, `C_f = ${(r.cfMix * 1000).toFixed(2)}e-3 | δ_TE = ${r.dEnd.toFixed(1)} mm`, r.lamFrac / 100, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Laminar Flow Saves 10%+ Jet Fuel', title: 'Natural Laminar Flow Wings & Sharkskin Riblets', body: 'Skin-friction drag accounts for nearly half of a commercial airliner\'s cruise drag. Keeping wing surfaces mirror-smooth (like Boeing 787 engine nacelles and sailplane wings) delays transition, slashing drag dramatically.' },
        { kicker: 'Governing Physics', title: 'Prandtl\'s No-Slip Boundary Layer', body: 'Fluid sticks to the wing surface (<em>u = 0</em>) and recovers to <em>0.99 U<sub>&infin;</sub></em> across thickness <em>&delta;(x)</em>. Laminar layers have gentle shear but detach easily; turbulent eddies mix high-speed air downward—higher friction, yet far stronger resistance against stall!' },
        { kicker: 'Design Trade-Off Rules', title: 'Vortex Generators & Trip Strips', body: 'On fighter intakes and airliner wings near ailerons, engineers intentionally mount tiny <strong>vortex generators</strong> to energize turbulent flow and prevent flow separation at high angles of attack!' }
      ]
    },

    /* AE04 */
    {
      id: 'ae04', pill: 'Magnus Lift', tag: 'Potential Flow', appTag: 'Kutta-Joukowski & Flettner Rotor Ships',
      title: 'Kutta–Joukowski Magnus Lift & Spinning Cylinder Lab',
      short: 'Spin a cylinder in crossflow to generate sideways Magnus Lift (L = ρUΓ)! Watch stagnation points migrate and detach as spin ratio increases.',
      subtitle: 'Connect potential-flow circulation (Γ) directly to aerodynamic lift—powering Flettner wind-assisted cargo ships, curving baseballs, and airfoil circulation theory.',
      appLabel: 'Spinning Flettner Rotor Flow', schLabel: 'Stagnation & Circulation Diagram',
      legend: [['Γ', 'Circulation 2πR²ω'], ['L\'', 'Lift/Span ρU∞Γ'], ['α_s', 'Spin Ratio ωR / U∞']],
      formula: 'L&prime; = &rho;&middot;U<sub>&infin;</sub>&middot;&Gamma; &nbsp;|&nbsp; &Gamma; = 2&pi;R&sup2;&omega; &nbsp;|&nbsp; C<sub>L</sub> = 2&pi;&middot;(&omega;R/U<sub>&infin;</sub>)',
      theoryHint: 'Flettner Wind-Rotor Cargo Ships · Kutta-Joukowski Theorem · Sports Aerodynamics',
      params: [
        { k: 'rpm', sym: 'RPM', label: 'Cylinder Spin Speed (N)', min: 0, max: 900, step: 20, def: 320, unit: 'RPM' },
        { k: 'U', sym: 'U', label: 'Wind Speed (U_∞)', min: 5, max: 35, step: 1, def: 15, unit: 'm/s' },
        { k: 'R', sym: 'R', label: 'Cylinder Radius (R)', min: 0.2, max: 1.5, step: 0.1, def: 0.6, unit: 'm' },
        { k: 'b', sym: 'b', label: 'Rotor Height / Span (b)', min: 1, max: 18, step: 1, def: 8, unit: 'm' },
        { k: 'rho', sym: 'ρ', label: 'Air Density (ρ)', min: 0.8, max: 1.3, step: 0.05, def: 1.225, unit: 'kg/m³' }
      ],
      presets: [
        { name: 'Flettner Cargo Ship', vals: { rpm: 240, U: 14, R: 1.2, b: 16, rho: 1.225 } },
        { name: 'Stagnation Merge (α=2)', vals: { rpm: 480, U: 15, R: 0.6, b: 6, rho: 1.225 } },
        { name: 'Zero Spin (Symmetrical)', vals: { rpm: 0, U: 15, R: 0.6, b: 6, rho: 1.225 } }
      ],
      compute(p, t) {
        const w = (p.rpm * 2 * Math.PI) / 60;
        const spinRatio = (w * p.R) / Math.max(0.5, p.U);
        const gamma = 2 * Math.PI * p.R * p.R * w;
        const Ltot = p.rho * p.U * gamma * p.b;
        const cl = Math.min(12, 2 * Math.PI * spinRatio);
        return {
          w, spinRatio, gamma, Ltot, cl,
          status: spinRatio >= 2 ? '⚡ Stagnation Detached — Super-Circulation!' : (spinRatio > 0.1 ? '✓ Magnus Lift Active (L = ρUΓ)' : 'Zero Spin — Zero Net Lift'),
          tone: spinRatio >= 2 ? 'amber' : (spinRatio > 0.1 ? 'good' : 'blue'),
          metrics: [
            ['Spin Ratio ωR/U', spinRatio.toFixed(2)],
            ['Circulation (Γ)', gamma.toFixed(1) + ' m²/s'],
            ['Lift Coeff C_L', cl.toFixed(2)],
            ['Total Lift (L)', (Ltot / 1000).toFixed(2) + ' kN']
          ],
          liveEq: `Γ=${gamma.toFixed(1)} m²/s | L = ρUΓb = ${(Ltot/1000).toFixed(2)} kN | C_L=${cl.toFixed(2)}`,
          insight: `<strong>Circulation Creates Lift:</strong> Spinning the rotor at ${p.rpm} RPM accelerates airflow over the top and slows it underneath—generating <strong>${(Ltot / 1000).toFixed(2)} kN</strong> of sideways Magnus thrust (C<sub>L</sub> = ${cl.toFixed(2)})!`,
          topPlot: {
            title: 'SURFACE PRESSURE COEFFICIENT C_p(θ) AROUND CYLINDER',
            xMin: 0, xMax: 360, yMin: -10, yMax: 2, xLabel: 'Angle θ around Cylinder (°)', yLabel: 'C_p',
            curves: [{
              label: 'C_p(θ)', color: '#38BDF8',
              pts: sample(0, 360, 72, deg => {
                const rad = (deg * Math.PI) / 180;
                const vRatio = -2 * Math.sin(rad) - spinRatio;
                return Math.max(-10, 1 - vRatio * vRatio);
              })
            }],
            dot: { x: 90, y: Math.max(-10, 1 - Math.pow(-2 - spinRatio, 2)), color: '#34D399', label: `Top Suction C_p=${(1 - Math.pow(2 + spinRatio, 2)).toFixed(1)}` }
          },
          scope: {
            title: 'LIVE LIFT THRUST TELEMETRY — Magnus Force (kN)', yLabel: 'kN', yMax: Math.max(10, Math.ceil((Ltot / 1000) * 1.4)), unit: '',
            a: Ltot / 1000 + 0.15 * Math.sin(t * 3), b: (Ltot / 1000) * 0.5, aLbl: 'Magnus L', bLbl: 'Base', aCol: '#34D399', bCol: '#64748B'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('MAGNUS EFFECT SPINNING CYLINDER', 150, 22);
        const cx = 150, cy = 178, rad = 36 + p.R * 16;
        // Curved streamlines bent downward by circulation (upward lift reaction!)
        const bend = Math.min(48, r.spinRatio * 22);
        for (let row = -3; row <= 3; row++) {
          const y0 = cy + row * 28;
          ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(20, y0); ctx.quadraticCurveTo(cx, y0 - bend * 0.45 + (row === 0 ? -rad * 1.2 : 0), 280, y0 + bend * 0.65); ctx.stroke();
        }
        // Spinning cylinder
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (0.4 + r.spinRatio * 2.5));
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); ctx.stroke();
        }
        ctx.restore();
        if (r.Ltot > 10) gfx.drawArrow(ctx, cx, cy - rad - 4, cx, Math.max(40, cy - rad - 16 - Math.min(46, r.spinRatio * 18)), '#34D399', 3.2);
        gfx.drawGaugeBox(ctx, `MAGNUS LIFT = ${(r.Ltot / 1000).toFixed(2)} kN (C_L = ${r.cl.toFixed(2)})`, `Spin Ratio α = ${r.spinRatio.toFixed(2)} | Γ = ${r.gamma.toFixed(1)} m²/s`, Math.min(1, r.spinRatio / 3), '#34D399', 316);
      },
      theory: [
        { kicker: 'Modern Maritime Green Propulsion', title: 'Flettner Wind-Rotor Ships Cutting Fuel by 20%', body: 'Giant 30-meter spinning Flettner cylinders mounted on modern Maersk and Norsepower bulk carriers harness crosswinds via the Magnus effect—delivering 5–10&times; higher lift coefficients than rigid cloth sails!' },
        { kicker: 'Governing Physics', title: 'Kutta–Joukowski Theorem: L\' = ρ U Γ', body: 'Martin Kutta and Nikolai Joukowski proved that ANY 2D body generating net fluid circulation <em>&Gamma;</em> experiences lift per unit span <em>L&prime; = &rho; U<sub>&infin;</sub> &Gamma;</em>—the exact mathematical foundation of wing lift!' },
        { kicker: 'Design Limits', title: 'Stagnation Merge & Tip Endplates', body: 'Real Flettner rotors fit wide circular endplates at the top to block tip vortex leakage, typically operating around spin ratio <em>&omega;R/U &approx; 2.5–3.5</em> for best thrust-to-power efficiency.' }
      ]
    },

    /* AE05 */
    {
      id: 'ae05', pill: 'NACA Camber', tag: 'Thin Airfoil Theory', appTag: 'NACA 4-Digit Airfoil & Center of Pressure',
      title: 'Thin Airfoil Camber & Center of Pressure Lab',
      short: 'Morph a NACA 4-digit cambered airfoil! Inspect zero-lift AoA (α_L0), aerodynamic center moment (C_m,ac), and why Center of Pressure travels with pitch.',
      subtitle: 'Shape camber height and location to generate positive lift even at 0° angle of attack—and track how Center of Pressure migrates along the chord.',
      appLabel: 'Cambered NACA Airfoil & Cp Arrows', schLabel: 'Aerodynamic Center Moment Schematic',
      legend: [['m%', 'Max Camber (% Chord)'], ['x_cp', 'Moving Center of Pressure'], ['x_ac', 'Fixed Quarter-Chord (0.25c)']],
      formula: 'C<sub>L</sub> = 2&pi;(&alpha; &minus; &alpha;<sub>L0</sub>) &nbsp;|&nbsp; x<sub>cp</sub>/c = 0.25 &minus; C<sub>m,ac</sub>/C<sub>L</sub>',
      theoryHint: 'NACA 2412 / 4412 Wing Selection · Fixed Aerodynamic Center · Pitching Moment',
      params: [
        { k: 'aoa', sym: 'α', label: 'Angle of Attack (α)', min: -6, max: 14, step: 0.5, def: 4, unit: '°' },
        { k: 'cam', sym: 'm%', label: 'Max Camber (m % chord)', min: 0, max: 8, step: 0.5, def: 4, unit: '%' },
        { k: 'pos', sym: 'p%', label: 'Camber Location (p % chord)', min: 20, max: 60, step: 5, def: 40, unit: '%' },
        { k: 'V', sym: 'V', label: 'Airspeed (V)', min: 20, max: 120, step: 5, def: 55, unit: 'm/s' },
        { k: 'c', sym: 'c', label: 'Chord Length (c)', min: 0.5, max: 3.0, step: 0.1, def: 1.5, unit: 'm' }
      ],
      presets: [
        { name: 'Symmetric NACA 0012', vals: { aoa: 4, cam: 0, pos: 40, V: 55, c: 1.5 } },
        { name: 'Classic NACA 4412', vals: { aoa: 4, cam: 4, pos: 40, V: 55, c: 1.5 } },
        { name: 'High-Camber Cruise', vals: { aoa: 2, cam: 6.5, pos: 45, V: 60, c: 1.5 } }
      ],
      compute(p, t) {
        const aL0 = -1.05 * p.cam; // deg approx thin airfoil
        const cl = 2 * Math.PI * ((p.aoa - aL0) * Math.PI / 180);
        const cmAc = -0.025 * p.cam * (p.pos / 40);
        const xcp = Math.abs(cl) > 0.08 ? Math.max(0.05, Math.min(0.95, 0.25 - cmAc / cl)) : 0.25;
        const lift = 0.5 * 1.225 * p.V * p.V * p.c * cl;
        const naca = `${Math.round(p.cam)}${Math.round(p.pos / 10)}12`;
        return {
          aL0, cl, cmAc, xcp, lift, naca,
          status: p.cam > 0 ? `NACA ${naca} | x_cp = ${(xcp * 100).toFixed(0)}%c` : 'Symmetric NACA 0012 (x_cp Fixed at 25%c)',
          tone: cl > 0.1 ? 'good' : 'blue',
          metrics: [
            ['Lift Coeff C_L', cl.toFixed(2)],
            ['Zero-Lift α_L0', aL0.toFixed(1) + '°'],
            ['Moment C_m,ac', cmAc.toFixed(3)],
            ['Center of Press', (xcp * 100).toFixed(1) + '% c']
          ],
          liveEq: `NACA ${naca} | C_L=${cl.toFixed(2)} | C_m,ac=${cmAc.toFixed(3)} → x_cp = ${(xcp*100).toFixed(1)}% chord`,
          insight: p.cam === 0
            ? `<strong>Symmetric Airfoil:</strong> With zero camber, C<sub>m,ac</sub> = 0 so Center of Pressure stays locked at 25% chord—used on tail stabilizers and aerobatic planes!`
            : `<strong>Camber Shifts Lift Up:</strong> ${p.cam}% camber shifts zero-lift angle to <strong>${aL0.toFixed(1)}&deg;</strong> and adds a nose-down pitching moment (C<sub>m,ac</sub> = ${cmAc.toFixed(3)}), causing x<sub>cp</sub> to travel forward toward 25%c as AoA rises!`,
          topPlot: {
            title: 'LIFT POLAR C_L(α) — Cambered vs Symmetric Baseline',
            xMin: -6, xMax: 14, yMin: -0.6, yMax: 2.2, xLabel: 'Angle of Attack α (°)', yLabel: 'C_L',
            curves: [
              { label: 'Symmetric', color: '#64748B', dashed: true, pts: sample(-6, 14, 40, a => 2 * Math.PI * (a * Math.PI / 180)) },
              { label: `NACA ${naca}`, color: '#38BDF8', pts: sample(-6, 14, 40, a => 2 * Math.PI * ((a - aL0) * Math.PI / 180)) }
            ],
            dot: { x: p.aoa, y: Math.max(-0.6, Math.min(2.2, cl)), color: '#34D399', label: `C_L=${cl.toFixed(2)}` }
          },
          botPlot: {
            title: 'CENTER OF PRESSURE TRAVEL x_cp/c vs AoA (Fixed AC = 0.25c)',
            xMin: 0, xMax: 14, yMin: 0.2, yMax: 0.7, xLabel: 'Angle of Attack α (°)', yLabel: 'x_cp / c',
            curves: [
              { label: 'Aero Center 0.25c', color: '#FBBF24', dashed: true, pts: [[0, 0.25], [14, 0.25]] },
              { label: 'x_cp(α)', color: '#34D399', pts: sample(0.5, 14, 45, a => { const cL = 2 * Math.PI * ((a - aL0) * Math.PI / 180); return Math.min(0.7, Math.max(0.2, 0.25 - cmAc / Math.max(0.1, cL))); }) }
            ],
            dot: { x: Math.max(0, p.aoa), y: Math.min(0.7, Math.max(0.2, xcp)), color: '#34D399', label: `x_cp=${(xcp * 100).toFixed(0)}%c` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`NACA ${r.naca} CAMBERED AIRFOIL`, 150, 22);
        gfx.drawFlowParticles(ctx, 18, 282, [110, 148, 210, 245], t, 0.25 + p.V / 220, 'rgba(56,189,248,0.45)');
        gfx.drawAirfoil(ctx, 150, 176, 176, p.aoa, p.cam / 100, '#38BDF8');
        // Mark fixed AC (25%) and moving x_cp
        const acX = 150 - 88 + 0.25 * 176;
        const cpX = 150 - 88 + r.xcp * 176;
        ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(acX, 176, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.arc(cpX, 176, 5.5, 0, Math.PI * 2); ctx.fill();
        if (r.cl > 0.05) gfx.drawArrow(ctx, cpX, 170, cpX, Math.max(58, 170 - r.cl * 46), '#34D399', 2.8);
        ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillStyle = '#FBBF24'; ctx.fillText('AC (25%)', acX, 206);
        ctx.fillStyle = '#34D399'; ctx.fillText(`CP (${(r.xcp * 100).toFixed(0)}%)`, cpX, 222);
        gfx.drawGaugeBox(ctx, `LIFT/SPAN = ${(r.lift / 1000).toFixed(2)} kN/m | C_m,ac = ${r.cmAc.toFixed(3)}`, `Zero-Lift α_L0 = ${r.aL0.toFixed(1)}° | Moving x_cp`, Math.min(1, Math.max(0, r.cl / 2)), '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Cambered Wings Need Horizontal Tails', title: 'Camber Lift Bonus vs Nose-Down Pitching Moment', body: 'Adding 2–4% camber (like the iconic Cessna NACA 2412) produces strong cruise lift at low AoA—but creates a constant nose-down pitching moment <em>C<sub>m,ac</sub> &lt; 0</em> that the horizontal tail must balance with slight downward force.' },
        { kicker: 'Governing Physics', title: 'Why Engineers Use the Quarter-Chord Aerodynamic Center', body: 'Because Center of Pressure shifts wildly as AoA changes, engineers reference forces at the <strong>Aerodynamic Center (0.25c)</strong> where pitching moment <em>C<sub>m,ac</sub></em> stays remarkably constant across subsonic angles of attack!' },
        { kicker: 'Airfoil Selection Rules', title: 'Matching Airfoil to Mission', body: 'Use symmetric airfoils (NACA 0012) for vertical tails and helicopter blades; use 2–4% camber for general aviation; use supercritical flat-top airfoils for Mach 0.82 airliners.' }
      ]
    },

    /* AE06 */
    {
      id: 'ae06', pill: 'Finite Wing 3D', tag: '3D Wing Aerodynamics', appTag: 'Prandtl Lifting-Line & Tip Vortices',
      title: 'Prandtl Lifting-Line Finite Wing & Downwash Lab',
      short: 'Compare rectangular, tapered, and elliptical wings! See how Aspect Ratio (AR) and Taper (λ) control Oswald efficiency (e), downwash, and induced drag.',
      subtitle: 'Discover why the Spitfire used an elliptical wing and why modern jets use tapered wings with washout twist to approach Prandtl\'s minimum induced drag.',
      appLabel: '3D Wing Planform & Vortex Wake', schLabel: 'Spanwise Lift & Downwash Schematic',
      legend: [['AR', 'Aspect Ratio b²/S'], ['e', 'Oswald Span Efficiency'], ['α_i', 'Induced Downwash Angle']],
      formula: 'C<sub>Di</sub> = C<sub>L</sub>&sup2; / (&pi;e&middot;AR) &nbsp;|&nbsp; &alpha;<sub>i</sub> = C<sub>L</sub> / (&pi;e&middot;AR)',
      theoryHint: 'Spitfire Elliptical Wing · Taper Ratio λ≈0.45 · Wingtip Vortices & Washout',
      params: [
        { k: 'ar', sym: 'AR', label: 'Aspect Ratio (AR)', min: 4, max: 20, step: 0.5, def: 8.5, unit: '' },
        { k: 'lam', sym: 'λ', label: 'Taper Ratio (c_tip / c_root)', min: 0.2, max: 1.0, step: 0.05, def: 0.45, unit: '' },
        { k: 'aoa', sym: 'α', label: 'Root Angle of Attack (α)', min: 1, max: 14, step: 0.5, def: 6, unit: '°' },
        { k: 'tw', sym: 'ε_t', label: 'Tip Washout Twist (ε_t)', min: -6, max: 2, step: 0.5, def: -2, unit: '°' },
        { k: 'V', sym: 'V', label: 'Cruise Airspeed (V)', min: 30, max: 180, step: 5, def: 75, unit: 'm/s' }
      ],
      presets: [
        { name: 'Optimal Taper (λ=0.45)', vals: { ar: 9.5, lam: 0.45, aoa: 6, tw: -2, V: 75 } },
        { name: 'Stubby Fighter (AR=4.5)', vals: { ar: 4.5, lam: 0.35, aoa: 8, tw: 0, V: 140 } },
        { name: 'Sailplane Glider (AR=18)', vals: { ar: 18, lam: 0.40, aoa: 5, tw: -2, V: 45 } }
      ],
      compute(p, t) {
        const e = Math.max(0.68, Math.min(0.99, 1.0 - 0.14 * Math.pow(p.lam - 0.42, 2) - 0.012 * Math.abs(p.tw + 1.5)));
        const a3d = (2 * Math.PI) / (1 + 2 / (e * p.ar));
        const cl = a3d * ((p.aoa + 0.35 * p.tw) * Math.PI / 180);
        const cdi = (cl * cl) / (Math.PI * e * p.ar);
        const alphaI = (cl / (Math.PI * e * p.ar)) * (180 / Math.PI);
        return {
          e, cl, cdi, alphaI,
          status: e > 0.94 ? `✓ Near-Elliptical Efficiency (e = ${e.toFixed(2)})` : `Span Efficiency e = ${e.toFixed(2)}`,
          tone: e > 0.94 ? 'good' : 'blue',
          metrics: [
            ['Oswald Eff (e)', e.toFixed(3)],
            ['3D Lift C_L', cl.toFixed(2)],
            ['Induced C_Di', (cdi * 1000).toFixed(1) + ' cts'],
            ['Downwash α_i', alphaI.toFixed(2) + '°']
          ],
          liveEq: `AR=${p.ar}, λ=${p.lam} → e=${e.toFixed(2)} | C_L=${cl.toFixed(2)}, C_Di=${cdi.toFixed(4)} | α_i=${alphaI.toFixed(2)}°`,
          insight: `<strong>3D Wing Physics:</strong> High pressure under the wing curls around the tips, tilting the lift vector backward by downwash <strong>${alphaI.toFixed(2)}&deg;</strong>! Optimal taper (&lambda; &approx; 0.42) mimics an elliptical lift curve with <strong>e = ${e.toFixed(2)}</strong>!`,
          topPlot: {
            title: 'SPANWISE LIFT DISTRIBUTION L(y) vs IDEAL ELLIPTICAL',
            xMin: -1, xMax: 1, yMin: 0, yMax: 1.3, xLabel: 'Span Station 2y / b', yLabel: 'Norm Lift',
            curves: [
              { label: 'Ideal Elliptical', color: '#FBBF24', dashed: true, pts: sample(-1, 1, 60, y => Math.sqrt(Math.max(0, 1 - y * y))) },
              { label: 'Actual Wing', color: '#38BDF8', pts: sample(-1, 1, 60, y => { const ell = Math.sqrt(Math.max(0, 1 - y * y)); const rect = (1 - (1 - p.lam) * Math.abs(y)); return Math.min(1.25, (0.65 * ell + 0.35 * rect) * (1 + (p.tw / 20) * Math.abs(y))); }) }
            ]
          },
          botPlot: {
            title: 'INDUCED DRAG PENALTY C_Di vs ASPECT RATIO',
            xMin: 4, xMax: 20, yMin: 0, yMax: 0.08, xLabel: 'Aspect Ratio (AR)', yLabel: 'C_Di',
            curves: [{ label: 'C_Di(AR)', color: '#FB7185', pts: sample(4, 20, 50, ar => Math.min(0.08, (cl * cl) / (Math.PI * e * ar))) }],
            dot: { x: p.ar, y: Math.min(0.08, cdi), color: '#34D399', label: `AR=${p.ar}, C_Di=${cdi.toFixed(3)}` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`3D WING PLANFORM (AR = ${p.ar}, λ = ${p.lam})`, 150, 22);
        const cx = 150, cy = 148, halfB = 46 + (p.ar / 20) * 68, cRoot = 54, cTip = cRoot * p.lam;
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy - cRoot / 2); ctx.lineTo(cx + halfB, cy - cTip / 2); ctx.lineTo(cx + halfB, cy + cTip / 2);
        ctx.lineTo(cx, cy + cRoot / 2); ctx.lineTo(cx - halfB, cy + cTip / 2); ctx.lineTo(cx - halfB, cy - cTip / 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Trailing counter-rotating wingtip vortices!
        const vR = Math.min(26, 8 + r.cdi * 380);
        [-1, 1].forEach(s => {
          const tx = cx + s * halfB;
          ctx.strokeStyle = 'rgba(251,113,133,0.65)'; ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let y = 0; y < 105; y += 4) {
            const xw = tx + Math.sin(y * 0.18 - t * 6 * s) * (vR * 0.35) * (y / 105);
            if (y === 0) ctx.moveTo(xw, cy + cTip / 2 + y); else ctx.lineTo(xw, cy + cTip / 2 + y);
          }
          ctx.stroke();
        });
        gfx.drawGaugeBox(ctx, `OSWALD SPAN EFFICIENCY e = ${r.e.toFixed(3)}`, `Downwash α_i = ${r.alphaI.toFixed(2)}° | C_Di = ${(r.cdi * 1000).toFixed(1)} cts`, r.e, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Tapered Wings Beat Rectangles & Ellipses', title: '98% Elliptical Efficiency at Half the Manufacturing Cost', body: 'While the WWII Spitfire\'s elliptical wing achieved ideal <em>e = 1.0</em>, compound curves are costly to build. A simple straight-tapered wing with <strong>&lambda; &approx; 0.40–0.45</strong> achieves 98–99% of elliptical efficiency—used on nearly every modern jet!' },
        { kicker: 'Governing Physics', title: 'Prandtl\'s Lifting-Line Downwash', body: 'Finite wings shed trailing tip vortices that induce downward velocity (downwash <em>&alpha;<sub>i</sub></em>) across the wing, tilting lift rearward into Induced Drag <em>C<sub>Di</sub> = C<sub>L</sub>&sup2;/(&pi;e&middot;AR)</em>.' },
        { kicker: 'Safety Rule', title: 'Why Designers Add Negative Twist (Washout)', body: 'Highly tapered wings tend to stall at the wingtips first (dangerous sudden roll!). Twisting tips down by 2–3&deg; ensures the wing root stalls first while ailerons stay effective.' }
      ]
    },

    /* AE07 */
    {
      id: 'ae07', pill: 'Flaps & Takeoff', tag: 'High-Lift Systems', appTag: 'Slats, Flaps & Runway Ground Roll',
      title: 'High-Lift Flaps, Slats & Takeoff Distance Lab',
      short: 'Deploy trailing-edge Fowler flaps and leading-edge slats! Watch C_L,max surge, stall speed plunge, and required runway takeoff roll shrink dramatically.',
      subtitle: 'Balance high-lift takeoff settings, aircraft weight, engine thrust, and runway headwind to clear obstacles safely within available runway length.',
      appLabel: 'Runway Takeoff Roll Visualizer', schLabel: 'High-Lift Wing Flap Schematic',
      legend: [['δ_f', 'Fowler Flap Deflection'], ['V_LOF', '1.1 × V_stall Liftoff'], ['S_g', 'Runway Ground Roll (m)']],
      formula: 'V<sub>s</sub> = &radic;(2W/&rho;SC<sub>Lmax</sub>) &nbsp;|&nbsp; S<sub>g</sub> &approx; 1.21W&sup2; / [g&rho;SC<sub>Lmax</sub>(T&minus;D)]',
      theoryHint: 'Fowler Slotted Flaps · Runway Balanced Field Length · Headwind Benefit',
      params: [
        { k: 'flap', sym: 'δ_f', label: 'Fowler Flap Setting (δ_f)', min: 0, max: 40, step: 5, def: 15, unit: '°' },
        { k: 'slat', sym: 'Slat', label: 'Leading-Edge Slats (0=Off, 1=On)', min: 0, max: 1, step: 1, def: 1, unit: '', fmt: v => v ? 'DEPLOYED' : 'RETRACTED' },
        { k: 'm', sym: 'm', label: 'Takeoff Mass (m)', min: 15, max: 85, step: 5, def: 55, unit: 'tons' },
        { k: 'T', sym: 'T', label: 'Engine Takeoff Thrust (T)', min: 80, max: 280, step: 10, def: 170, unit: 'kN' },
        { k: 'wind', sym: 'V_w', label: 'Runway Headwind (V_w)', min: -10, max: 25, step: 5, def: 5, unit: 'm/s' }
      ],
      presets: [
        { name: 'Optimal Takeoff (Flap 15°)', vals: { flap: 15, slat: 1, m: 55, T: 170, wind: 5 } },
        { name: 'Clean Wing (No Flaps!)', vals: { flap: 0, slat: 0, m: 55, T: 170, wind: 0 }, warn: true },
        { name: 'Heavy + Tailwind Hazard', vals: { flap: 10, slat: 1, m: 80, T: 150, wind: -10 }, warn: true }
      ],
      compute(p, t) {
        const clMax = 1.45 + 0.032 * p.flap + (p.slat ? 0.55 : 0) - (p.flap > 25 ? 0.008 * (p.flap - 25) : 0);
        const cdTo = 0.028 + 0.0016 * p.flap;
        const W = p.m * 1000 * 9.81, S = 122, rho = 1.225;
        const vStall = Math.sqrt((2 * W) / (rho * S * clMax));
        const vLof = 1.15 * vStall;
        const vGnd = Math.max(25, vLof - p.wind);
        const avgD = 0.5 * rho * Math.pow(0.7 * vLof, 2) * S * (cdTo + 0.04) + 0.02 * W;
        const netF = Math.max(15000, p.T * 1000 - avgD);
        const sg = (0.5 * (p.m * 1000) * vGnd * vGnd) / netF;
        const longRwy = sg > 2400;
        return {
          clMax, vStall, vLof, sg,
          status: longRwy ? `⚠ Runway Overrun Risk (${Math.round(sg)} m > 2400 m!)` : `✓ Safe Liftoff Roll (${Math.round(sg)} m)`,
          tone: longRwy ? 'warn' : 'good',
          metrics: [
            ['Max Lift C_Lmax', clMax.toFixed(2)],
            ['Stall Speed V_s', Math.round(vStall) + ' m/s'],
            ['Liftoff V_LOF', Math.round(vLof) + ' m/s'],
            ['Ground Roll S_g', Math.round(sg) + ' m']
          ],
          liveEq: `C_Lmax=${clMax.toFixed(2)} → V_LOF=${Math.round(vLof)} m/s | Ground Roll S_g = ${Math.round(sg)} m`,
          insight: longRwy
            ? `<strong>Runway Too Short!</strong> Ground roll (${Math.round(sg)} m) exceeds a standard 2,400 m runway! Deploy <strong>Flaps 15–20&deg; + Slats</strong> or takeoff into a headwind!`
            : `<strong>High-Lift Magic:</strong> Flaps (${p.flap}&deg;) + ${p.slat ? 'Slats' : 'No Slats'} lift C<sub>Lmax</sub> to <strong>${clMax.toFixed(2)}</strong>, letting the ${p.m}-ton jet rotate cleanly at <strong>${Math.round(vLof)} m/s</strong> in just ${Math.round(sg)} m!`,
          topPlot: {
            title: 'TAKEOFF RUNWAY ROLL S_g (m) vs FLAP DEFLECTION',
            xMin: 0, xMax: 40, yMin: 0, yMax: 3500, xLabel: 'Flap Deflection δ_f (°)', yLabel: 'Roll S_g (m)',
            shade: { y1: 2400, y2: 3500, color: 'rgba(244, 63, 94, 0.12)' },
            curves: [{
              label: 'Ground Roll S_g', color: '#38BDF8',
              pts: sample(0, 40, 40, f => {
                const c = 1.45 + 0.032 * f + (p.slat ? 0.55 : 0) - (f > 25 ? 0.008 * (f - 25) : 0);
                const vl = 1.15 * Math.sqrt((2 * W) / (rho * S * c));
                const vg = Math.max(25, vl - p.wind);
                const d = 0.5 * rho * Math.pow(0.7 * vl, 2) * S * (0.068 + 0.0016 * f) + 0.02 * W;
                return Math.min(3500, (0.5 * p.m * 1000 * vg * vg) / Math.max(15000, p.T * 1000 - d));
              })
            }],
            dot: { x: p.flap, y: Math.min(3500, sg), color: longRwy ? '#FB7185' : '#34D399', label: `${Math.round(sg)} m` }
          },
          botPlot: {
            title: 'LIFT CURVE SHIFT C_L(α) WITH HIGH-LIFT DEVICES',
            xMin: -4, xMax: 24, yMin: 0, yMax: 3.2, xLabel: 'Angle of Attack α (°)', yLabel: 'C_L',
            curves: [
              { label: 'Clean Wing', color: '#64748B', dashed: true, pts: sample(-4, 22, 40, a => a <= 14 ? Math.max(0, 0.1 * (a + 2)) : Math.max(0.5, 1.6 - 0.14 * (a - 14))) },
              { label: 'Flaps + Slats', color: '#34D399', pts: sample(-4, 24, 40, a => { const ast = 14 + (p.slat ? 6 : 0); return a <= ast ? Math.min(clMax, Math.max(0, 0.1 * (a + 2) + 0.026 * p.flap)) : Math.max(0.8, clMax - 0.12 * (a - ast)); }) }
            ]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('RUNWAY TAKEOFF & HIGH-LIFT PROFILE', 150, 22);
        // Wing cross-section showing extended slat & deflected Fowler flap
        gfx.drawAirfoil(ctx, 138, 126, 136, 5, 0.04, '#38BDF8');
        if (p.slat) {
          ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(68, 132, 16, Math.PI * 0.8, Math.PI * 1.35); ctx.stroke();
        }
        ctx.save(); ctx.translate(204, 120); ctx.rotate((p.flap * Math.PI) / 180);
        ctx.fillStyle = '#FBBF24'; ctx.fillRect(0, -4, 34, 8); ctx.restore();
        // Runway strip below with live accelerating jet!
        ctx.fillStyle = '#1E293B'; ctx.fillRect(20, 254, 260, 24);
        ctx.strokeStyle = '#FBBF24'; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(24, 266); ctx.lineTo(276, 266); ctx.stroke(); ctx.setLineDash([]);
        const lofFrac = Math.min(0.95, r.sg / 3000);
        const u = (t * 0.45) % 1;
        const jx = 28 + u * 244;
        const jy = u > lofFrac ? 248 - (u - lofFrac) * 110 : 248;
        ctx.fillStyle = r.sg > 2400 ? '#FB7185' : '#34D399';
        ctx.beginPath(); ctx.moveTo(jx + 16, jy); ctx.lineTo(jx - 10, jy - 6); ctx.lineTo(jx - 10, jy + 4); ctx.closePath(); ctx.fill();
        gfx.drawGaugeBox(ctx, `RUNWAY ROLL = ${Math.round(r.sg)} m (LIMIT 2400 m)`, `V_LOF = ${Math.round(r.vLof)} m/s | C_Lmax = ${r.clMax.toFixed(2)}`, r.sg / 3000, r.sg > 2400 ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Airliners Don\'t Use Full Flaps for Takeoff', title: 'Lift Gain vs Climb-Gradient Drag Penalty', body: 'Modest flap settings (10–20&deg;) boost <em>C<sub>L,max</sub></em> hugely with little drag, shortening takeoff roll. Full 40&deg; flaps create massive drag—ideal for steep slow landings, but dangerous if an engine fails during takeoff climb!' },
        { kicker: 'Governing Physics', title: 'Why Headwinds Are a Pilot\'s Best Friend', body: 'Ground roll scales with <em>(V<sub>LOF</sub> &minus; V<sub>wind</sub>)&sup2;</em>—just a 10 m/s headwind slashes required runway length by nearly 25%!' },
        { kicker: 'Certification Rule', title: 'Slats Delay Stall; Flaps Shift Lift Up', body: 'Trailing-edge Fowler flaps expand wing area and camber (raising <em>C<sub>L</sub></em> at every AoA), while leading-edge slats inject high-energy air through a slot to delay stall angle past 22&deg;!' }
      ]
    },

    /* AE08 */
    {
      id: 'ae08', pill: 'V–n Envelope', tag: 'Flight Structures', appTag: 'Aerospace Structural G-Limits & Gust Loads',
      title: 'V–n Flight Envelope & Gust Load Factor Lab',
      short: 'Navigate an aircraft inside its structural V–n maneuver & gust envelope! See aerodynamic stall boundary, maneuvering speed (V_A), and wing G-overload.',
      subtitle: 'Test airspeed, pull-up G-load, wing loading, and vertical storm gusts to understand why pilots slow down to V_A in severe turbulence.',
      appLabel: 'Flexing Wing & G-Load Meter', schLabel: 'Structural Margin Schematic',
      legend: [['n = L/W', 'Structural Load Factor (G)'], ['V_A', 'Corner / Maneuvering Speed'], ['V_D', 'Never-Exceed Dive Speed']],
      formula: 'n<sub>stall</sub> = &frac12;&rho;V&sup2;C<sub>Lmax</sub> / (W/S) &nbsp;|&nbsp; &Delta;n<sub>gust</sub> = &rho;V C<sub>L&alpha;</sub> K<sub>g</sub> U<sub>de</sub> / (2W/S)',
      theoryHint: 'FAR 25 (+2.5G) vs Fighter (+9G) · Turbulence Penetration V_A · Wing Spar Yield',
      params: [
        { k: 'V', sym: 'V', label: 'Airspeed (V)', min: 25, max: 180, step: 5, def: 95, unit: 'm/s' },
        { k: 'n', sym: 'n', label: 'Maneuver Load Factor (n)', min: -2.0, max: 6.5, step: 0.2, def: 2.0, unit: 'G' },
        { k: 'nmax', sym: 'n_lim', label: 'Positive Structural Limit', min: 2.5, max: 9.0, step: 0.5, def: 3.8, unit: 'G' },
        { k: 'ws', sym: 'W/S', label: 'Wing Loading (W/S)', min: 800, max: 4500, step: 100, def: 1800, unit: 'N/m²' },
        { k: 'gust', sym: 'U_de', label: 'Vertical Storm Gust (U_de)', min: 0, max: 20, step: 2, def: 6, unit: 'm/s' }
      ],
      presets: [
        { name: 'Utility Safe Cruise', vals: { V: 90, n: 1.0, nmax: 4.4, ws: 1800, gust: 4 } },
        { name: 'Corner Speed V_A Pull', vals: { V: 86, n: 3.8, nmax: 3.8, ws: 1800, gust: 0 } },
        { name: 'High-Speed Structural Overload!', vals: { V: 155, n: 4.8, nmax: 3.8, ws: 1800, gust: 14 }, warn: true }
      ],
      compute(p, t) {
        const rho = 1.225, clMax = 1.55, clMin = -1.0;
        const nStallPos = (0.5 * rho * p.V * p.V * clMax) / p.ws;
        const nStallNeg = (0.5 * rho * p.V * p.V * clMin) / p.ws;
        const vS1 = Math.sqrt((2 * p.ws) / (rho * clMax));
        const vA = vS1 * Math.sqrt(p.nmax);
        const dnGust = (rho * p.V * 5.2 * 0.72 * p.gust) / (2 * p.ws);
        const nEff = p.n + (p.n >= 0 ? dnGust : -dnGust);
        const overStruct = nEff > p.nmax || nEff < -p.nmax * 0.45;
        const stalled = p.n > nStallPos || p.n < nStallNeg;
        return {
          nStallPos, nStallNeg, vS1, vA, dnGust, nEff, overStruct, stalled,
          status: overStruct ? `⚠ STRUCTURAL OVERLOAD (${nEff.toFixed(1)}G > ${p.nmax}G!)` : (stalled ? '⚠ Aerodynamic Stall Boundary Exceeded!' : '✓ Inside Safe V–n Envelope'),
          tone: overStruct ? 'warn' : (stalled ? 'amber' : 'good'),
          metrics: [
            ['Effective Load', nEff.toFixed(2) + ' G'],
            ['Gust Spike Δn', '+' + dnGust.toFixed(2) + ' G'],
            ['Corner Speed V_A', Math.round(vA) + ' m/s'],
            ['1G Stall V_s1', Math.round(vS1) + ' m/s']
          ],
          liveEq: `V_s1=${Math.round(vS1)} m/s → V_A=V_s1√n=${Math.round(vA)} m/s | Total Load = ${nEff.toFixed(2)} G (Limit ${p.nmax} G)`,
          insight: overStruct
            ? `<strong>Wing Spar Yield Danger!</strong> Maneuver (${p.n}G) + gust (+${dnGust.toFixed(1)}G) hits <strong>${nEff.toFixed(1)}G</strong> past the ${p.nmax}G structural limit! Slow below <strong>V<sub>A</sub> = ${Math.round(vA)} m/s</strong> so the wing stalls safely before breaking!`
            : `<strong>Maneuvering Speed Rule:</strong> Below <strong>V<sub>A</sub> = ${Math.round(vA)} m/s</strong>, the wing stalls aerodynamically before reaching ${p.nmax}G—acting as a natural structural safety fuse in turbulence!`,
          topPlot: {
            title: 'V–n FLIGHT ENVELOPE (MANEUVER & GUST BOUNDARIES)',
            xMin: 0, xMax: 180, yMin: -3, yMax: 9.5, xLabel: 'Airspeed V (m/s)', yLabel: 'Load n (G)',
            shade: { y1: p.nmax, y2: 9.5, color: 'rgba(244, 63, 94, 0.14)' },
            curves: [
              { label: 'Pos Envelope', color: '#38BDF8', pts: sample(0, 170, 70, v => Math.min(p.nmax, (0.5 * rho * v * v * clMax) / p.ws)) },
              { label: 'Neg Envelope', color: '#38BDF8', pts: sample(0, 170, 70, v => Math.max(-p.nmax * 0.45, (0.5 * rho * v * v * clMin) / p.ws)) },
              { label: 'Gust Line (+U_de)', color: '#FBBF24', dashed: true, pts: sample(0, 170, 40, v => Math.min(9.5, 1 + (rho * v * 5.2 * 0.72 * p.gust) / (2 * p.ws))) }
            ],
            dot: { x: p.V, y: Math.max(-3, Math.min(9.5, nEff)), color: overStruct ? '#FB7185' : (stalled ? '#FBBF24' : '#34D399'), label: `(${p.V}, ${nEff.toFixed(1)}G)` }
          },
          scope: {
            title: 'LIVE WING-ROOT G-METER TELEMETRY (G)', yLabel: 'Load (G)', yMax: 10, unit: 'G',
            a: nEff + 0.18 * Math.sin(t * 4.5) * (p.gust > 0 ? 1.5 : 0.2), b: p.nmax, aLbl: 'Wing G', bLbl: 'Limit', aCol: overStruct ? '#FB7185' : '#34D399', bCol: '#FB7185'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('WING SPAR FLEX UNDER G-LOAD', 150, 22);
        const cx = 150, cy = 190, flex = Math.max(-38, Math.min(68, r.nEff * 12 + Math.sin(t * 5) * (p.gust * 0.4)));
        const col = r.overStruct ? '#FB7185' : (r.stalled ? '#FBBF24' : '#38BDF8');
        ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 114, cy - flex); ctx.quadraticCurveTo(cx - 50, cy - flex * 0.25, cx, cy);
        ctx.quadraticCurveTo(cx + 50, cy - flex * 0.25, cx + 114, cy - flex); ctx.stroke();
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy + 4, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.fillText(`${r.nEff.toFixed(1)}G`, cx, cy + 8);
        gfx.drawGaugeBox(ctx, `STRUCTURAL LOAD MARGIN (${r.nEff.toFixed(1)} / ${p.nmax} G)`, `Corner V_A = ${Math.round(r.vA)} m/s | Factor of Safety 1.5× Ult`, Math.abs(r.nEff) / p.nmax, col, 316);
      },
      theory: [
        { kicker: 'Certification Standards (FAR 23 & 25)', title: 'Commercial (+2.5G) vs Aerobatic (+6G) vs Fighter (+9G)', body: 'Airliners are built to +2.5G limit load (3.75G ultimate with 1.5&times; safety factor) to save structural weight, whereas fighters carry massive titanium wing boxes rated to +9G!' },
        { kicker: 'Governing Physics', title: 'Why V_A Scales With √Weight', body: 'Maneuvering speed <em>V<sub>A</sub> = V<sub>s1</sub>&radic;n<sub>lim</sub></em> drops when an aircraft is <em>lighter</em>! Flying lightly loaded means you must slow down even more in storms to protect the wings.' },
        { kicker: 'Pilot Safety Rule', title: 'Turbulence Penetration Speed', body: 'Never pull abrupt full control deflections above <em>V<sub>A</sub></em>, and note that gusts hit low-wing-loading (light) aircraft much harder than heavy jets!' }
      ]
    },

    /* AE09 */
    {
      id: 'ae09', pill: 'Turn & G-Load', tag: 'Maneuver Performance', appTag: 'Fighter Doghouse Turn & Bank Angle',
      title: 'Coordinated Turn, Bank Angle & Load Factor Lab',
      short: 'Bank an aircraft up to 80°! Watch load factor n = 1/cos(φ) soar, accelerated stall speed climb, and compute turn radius & turn rate live.',
      subtitle: 'Master coordinated turn mechanics—explaining why steep low-speed base-to-final turns cause stall accidents and how fighters maximize sustained turn rate.',
      appLabel: 'Banked Aircraft Turn Visualizer', schLabel: 'Centripetal Lift Vector Schematic',
      legend: [['φ', 'Bank Angle (°)'], ['n = 1/cosφ', 'Turn Load Factor'], ['R = V²/g tanφ', 'Turn Radius (m)']],
      formula: 'n = 1/cos&phi; &nbsp;|&nbsp; R = V&sup2; / (g&middot;tan&phi;) &nbsp;|&nbsp; &omega; = g&middot;tan&phi; / V',
      theoryHint: 'Fighter Energy-Maneuverability · Accelerated Stall Safety · ATC Standard Rate Turn',
      params: [
        { k: 'phi', sym: 'φ', label: 'Bank Angle (φ)', min: 5, max: 82, step: 1, def: 45, unit: '°' },
        { k: 'V', sym: 'V', label: 'Airspeed (V)', min: 35, max: 250, step: 5, def: 110, unit: 'm/s' },
        { k: 'vs1', sym: 'V_s1', label: '1G Level Stall Speed', min: 25, max: 80, step: 5, def: 45, unit: 'm/s' },
        { k: 'nlim', sym: 'n_max', label: 'Airframe G-Limit', min: 3.0, max: 9.0, step: 0.5, def: 6.0, unit: 'G' },
        { k: 'h', sym: 'h', label: 'Altitude (h)', min: 0, max: 10, step: 1, def: 2, unit: 'km' }
      ],
      presets: [
        { name: 'Airliner Gentle 25° Bank', vals: { phi: 25, V: 120, vs1: 55, nlim: 3.0, h: 3 } },
        { name: 'Fighter 6G Tight Turn', vals: { phi: 80, V: 190, vs1: 60, nlim: 7.5, h: 3 } },
        { name: 'Steep Low-Speed Stall!', vals: { phi: 68, V: 62, vs1: 48, nlim: 4.5, h: 0 }, warn: true }
      ],
      compute(p, t) {
        const rad = (p.phi * Math.PI) / 180;
        const n = 1 / Math.cos(rad);
        const R = (p.V * p.V) / (9.81 * Math.tan(rad));
        const omegaDeg = ((9.81 * Math.tan(rad)) / p.V) * (180 / Math.PI);
        const vStallTurn = p.vs1 * Math.sqrt(n);
        const stalled = p.V < vStallTurn;
        const overG = n > p.nlim;
        return {
          n, R, omegaDeg, vStallTurn, stalled, overG,
          status: stalled ? `⚠ ACCELERATED STALL! (V < ${Math.round(vStallTurn)} m/s)` : (overG ? `⚠ G-LIMIT EXCEEDED (${n.toFixed(1)}G)` : `✓ Coordinated Turn (${omegaDeg.toFixed(1)}°/s)`),
          tone: stalled || overG ? 'warn' : 'good',
          metrics: [
            ['Load Factor (n)', n.toFixed(2) + ' G'],
            ['Turn Radius (R)', Math.round(R) + ' m'],
            ['Turn Rate (ω)', omegaDeg.toFixed(1) + ' °/s'],
            ['Turn Stall V_st', Math.round(vStallTurn) + ' m/s']
          ],
          liveEq: `φ=${p.phi}° → n=${n.toFixed(2)}G | V_stall rises to ${Math.round(vStallTurn)} m/s | R=${Math.round(R)}m, ω=${omegaDeg.toFixed(1)}°/s`,
          insight: stalled
            ? `<strong>Accelerated Turn Stall!</strong> Banking ${p.phi}&deg; multiplies load factor to <strong>${n.toFixed(2)}G</strong>, raising stall speed from ${p.vs1} to <strong>${Math.round(vStallTurn)} m/s</strong>—faster than current speed ${p.V} m/s!`
            : `<strong>Banking Physics:</strong> At ${p.phi}&deg; bank, wings must produce <strong>${n.toFixed(2)}&times;</strong> aircraft weight so the horizontal component bends your flight path into a <strong>${Math.round(R)} m</strong> circle (${(360 / omegaDeg).toFixed(0)} s full 360&deg;)!`,
          topPlot: {
            title: 'LOAD FACTOR n(φ) = 1/cosφ & TURN STALL MULTIPLIER',
            xMin: 0, xMax: 84, yMin: 1, yMax: 9, xLabel: 'Bank Angle φ (°)', yLabel: 'Load n (G)',
            curves: [
              { label: 'Load Factor n', color: '#38BDF8', pts: sample(0, 83, 65, a => Math.min(9, 1 / Math.cos((a * Math.PI) / 180))) },
              { label: 'G-Limit', color: '#FB7185', dashed: true, pts: [[0, p.nlim], [84, p.nlim]] }
            ],
            dot: { x: p.phi, y: Math.min(9, n), color: stalled || overG ? '#FB7185' : '#34D399', label: `${n.toFixed(2)}G` }
          },
          botPlot: {
            title: 'TURN RATE ω (°/s) vs AIRSPEED (CORNER SPEED PEAK)',
            xMin: 35, xMax: 250, yMin: 0, yMax: 30, xLabel: 'Airspeed V (m/s)', yLabel: 'ω (°/s)',
            curves: [{
              label: 'Max Turn Rate', color: '#FBBF24',
              pts: sample(35, 250, 60, v => {
                const nAvail = Math.min(p.nlim, Math.pow(v / p.vs1, 2));
                if (nAvail <= 1.001) return 0;
                return Math.min(30, ((9.81 * Math.sqrt(nAvail * nAvail - 1)) / v) * (180 / Math.PI));
              })
            }],
            dot: { x: p.V, y: Math.min(30, omegaDeg), color: stalled ? '#FB7185' : '#34D399', label: `${omegaDeg.toFixed(1)}°/s` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`BANKED TURN (φ = ${p.phi}°, n = ${r.n.toFixed(2)}G)`, 150, 22);
        const cx = 150, cy = 182, rad = (p.phi * Math.PI) / 180;
        const col = r.stalled || r.overG ? '#FB7185' : '#38BDF8';
        // Weight vector straight down
        gfx.drawArrow(ctx, cx, cy, cx, cy + 56, '#94A3B8', 2.4);
        // Tilted Lift vector + centripetal horizontal component
        const lLen = Math.min(108, 46 * Math.min(2.4, r.n));
        const lx = cx + Math.sin(rad) * lLen, ly = cy - Math.cos(rad) * lLen;
        gfx.drawArrow(ctx, cx, cy, lx, ly, '#34D399', 2.8);
        gfx.drawArrow(ctx, cx, cy, lx, cy, '#FBBF24', 2.0);
        // Banked aircraft rear view
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rad);
        ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-78, 0); ctx.lineTo(78, 0); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -32); ctx.stroke();
        ctx.restore();
        gfx.drawGaugeBox(ctx, `TURN RATE ${r.omegaDeg.toFixed(1)}°/s | RADIUS ${Math.round(r.R)} m`, `Stall Speed in Turn: ${Math.round(r.vStallTurn)} m/s (1G: ${p.vs1})`, r.n / p.nlim, col, 316);
      },
      theory: [
        { kicker: 'Aviation Safety & Combat Tactics', title: 'Why Base-to-Final Overshoots Cause Steep-Turn Stalls', body: 'Banking past 60&deg; doubles G-load (2G) and jumps stall speed by +41%! Pilots who bank steeply at low traffic-pattern speed risk sudden wing drop with no altitude to recover.' },
        { kicker: 'Governing Physics', title: 'Centripetal Lift Tilting', body: 'Tilting Lift <em>L</em> by bank angle <em>&phi;</em> requires <em>L cos&phi; = W &rArr; n = 1/cos&phi;</em>, leaving horizontal force <em>L sin&phi; = W tan&phi; = mV&sup2;/R</em> to curve the trajectory!' },
        { kicker: 'Design & ATC Rules', title: 'Standard 3°/s Rate-1 Turn', body: 'Commercial airliners limit passenger bank to 25–30&deg; (1.15G), while fighters fight right at <strong>Corner Speed</strong>—the exact apex of the Doghouse Turn Rate plot!' }
      ]
    },

    /* AE10 */
    {
      id: 'ae10', pill: 'Breguet Range', tag: 'Mission Design', appTag: 'Payload-Range & Long-Haul Fuel Burn',
      title: 'Breguet Jet Range, Endurance & Payload Trade-Off Lab',
      short: 'Plan an intercontinental jet mission! Tune L/D, engine TSFC, fuel fraction, payload, and headwind using the exact Breguet Range equation.',
      subtitle: 'Understand why cutting airframe empty weight or improving engine efficiency by just 5% unlocks thousands of extra kilometers of nonstop range.',
      appLabel: 'Flight Route & Fuel Burn Gauge', schLabel: 'Payload–Range Diagram Schematic',
      legend: [['L/D', 'Cruise Aerodynamic Efficiency'], ['TSFC', 'Fuel Burn per Thrust-Hour'], ['W_i/W_f', 'Takeoff/Landing Mass Ratio']],
      formula: 'R = (V / g&middot;c<sub>t</sub>)&middot;(L/D)&middot;ln(W<sub>i</sub> / W<sub>f</sub>)',
      theoryHint: 'Boeing 777X / A350-ULR Missions · Payload-Range Trade · Jetstream Headwinds',
      params: [
        { k: 'ld', sym: 'L/D', label: 'Cruise Glide Ratio (L/D)', min: 10, max: 24, step: 0.5, def: 18.5, unit: '' },
        { k: 'tsfc', sym: 'c_t', label: 'Engine TSFC (mg/N·s)', min: 12, max: 28, step: 0.5, def: 16.5, unit: 'mg/Ns' },
        { k: 'fuel', sym: 'W_fuel', label: 'Fuel Mass Loaded', min: 10, max: 90, step: 2, def: 48, unit: 'tons' },
        { k: 'pay', sym: 'W_pay', label: 'Payload Mass (Pax/Cargo)', min: 5, max: 45, step: 2, def: 22, unit: 'tons' },
        { k: 'wind', sym: 'V_w', label: 'Jetstream Tailwind (+) / Head (-)', min: -40, max: 40, step: 5, def: 0, unit: 'm/s' }
      ],
      presets: [
        { name: 'A350 Ultra-Long Range', vals: { ld: 21.0, tsfc: 14.5, fuel: 76, pay: 20, wind: 10 } },
        { name: 'Regional Short-Haul', vals: { ld: 15.5, tsfc: 18.0, fuel: 18, pay: 16, wind: 0 } },
        { name: 'Strong Headwind Penalty', vals: { ld: 18.5, tsfc: 16.5, fuel: 48, pay: 24, wind: -35 }, warn: true }
      ],
      compute(p, t) {
        const wEmpty = 85, V = 240, g = 9.81;
        const wi = wEmpty + p.pay + p.fuel, wf = wEmpty + p.pay;
        const ctSI = p.tsfc * 1e-6; // kg/(N·s)
        const vGnd = Math.max(120, V + p.wind);
        const rangeKm = ((vGnd / (g * ctSI)) * p.ld * Math.log(wi / wf)) / 1000;
        const endurHr = ((1 / (g * ctSI)) * p.ld * Math.log(wi / wf)) / 3600;
        return {
          wi, wf, rangeKm, endurHr,
          status: rangeKm > 12000 ? '✓ Ultra-Long-Haul Capable (>12,000 km)' : `Mission Range: ${Math.round(rangeKm)} km`,
          tone: rangeKm > 8000 ? 'good' : (p.wind < -20 ? 'amber' : 'blue'),
          metrics: [
            ['Max Range (R)', Math.round(rangeKm) + ' km'],
            ['Endurance (E)', endurHr.toFixed(1) + ' hrs'],
            ['Fuel Fraction', ((p.fuel / wi) * 100).toFixed(1) + '%'],
            ['MTOW (W_i)', wi + ' tons']
          ],
          liveEq: `W_i/W_f = ${(wi/wf).toFixed(2)} | R = (${vGnd}/g·c_t)·${p.ld}·ln(${(wi/wf).toFixed(2)}) = ${Math.round(rangeKm)} km`,
          insight: `<strong>The Logarithmic Trap:</strong> Adding fuel increases takeoff weight W<sub>i</sub>—so doubling fuel gives <em>less</em> than double range due to <strong>ln(W<sub>i</sub>/W<sub>f</sub>)</strong>! Improving L/D or engine TSFC scales range linearly!`,
          topPlot: {
            title: 'BREGUET RANGE (km) vs FUEL LOADED (LOGARITHMIC DIMINISHING RETURN)',
            xMin: 10, xMax: 90, yMin: 0, yMax: 20000, xLabel: 'Fuel Loaded (tons)', yLabel: 'Range (km)',
            curves: [{ label: 'Range R(W_f)', color: '#38BDF8', pts: sample(10, 90, 50, f => Math.min(20000, ((vGnd / (g * ctSI)) * p.ld * Math.log((wEmpty + p.pay + f) / (wEmpty + p.pay))) / 1000)) }],
            dot: { x: p.fuel, y: Math.min(20000, rangeKm), color: '#34D399', label: `${Math.round(rangeKm)} km` }
          },
          botPlot: {
            title: 'PAYLOAD vs RANGE TRADE-OFF CURVE',
            xMin: 0, xMax: 20000, yMin: 0, yMax: 50, xLabel: 'Range (km)', yLabel: 'Payload (t)',
            curves: [{
              label: 'Payload Envelope', color: '#FBBF24',
              pts: sample(5, 45, 30, pay => {
                const fMax = Math.min(90, 185 - wEmpty - pay);
                const rk = ((vGnd / (g * ctSI)) * p.ld * Math.log((wEmpty + pay + Math.max(5, fMax)) / (wEmpty + pay))) / 1000;
                return [Math.min(20000, rk), pay];
              }).map(z => z[1])
            }],
            dot: { x: Math.min(20000, rangeKm), y: p.pay, color: '#34D399', label: `${p.pay}t` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('GREAT-CIRCLE MISSION & FUEL BURN', 150, 22);
        // Curved Earth horizon arc + flying jet dot
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(150, 380, 220, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
        const prog = (t * 0.22) % 1;
        const arcSpan = Math.min(0.46, (r.rangeKm / 18000) * 0.46);
        const a0 = Math.PI * 1.27, aCur = a0 + prog * arcSpan;
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.6; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(150, 380, 244, a0, a0 + arcSpan); ctx.stroke(); ctx.setLineDash([]);
        const jx = 150 + Math.cos(aCur) * 244, jy = 380 + Math.sin(aCur) * 244;
        ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.arc(jx, jy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.fillText(`${Math.round(r.rangeKm)} km  (${r.endurHr.toFixed(1)} hrs)`, 150, 108);
        gfx.drawGaugeBox(ctx, `LIVE FUEL REMAINING (${Math.round((1 - prog) * p.fuel)} / ${p.fuel} tons)`, `MTOW ${r.wi} t | Fuel Fraction ${((p.fuel / r.wi) * 100).toFixed(0)}%`, 1 - prog, '#FBBF24', 316);
      },
      theory: [
        { kicker: 'Why Composite Airliners Transformed Global Travel', title: 'The Three Multipliers of Nonstop Range', body: 'Breguet\'s equation shows three levers: <strong>Aerodynamics (L/D)</strong>, <strong>Propulsion (1/TSFC)</strong>, and <strong>Structures (ln W<sub>i</sub>/W<sub>f</sub>)</strong>. Carbon-fiber fuselages + geared turbofans boosted all three simultaneously—enabling 19-hour Singapore–New York flights!' },
        { kicker: 'Governing Physics', title: 'Why Jets Step-Climb as Fuel Burns', body: 'Burning 50 tons of jet fuel lightens the aircraft continuously, lowering optimal lift weight—so long-haul jets step-climb from FL330 → FL370 → FL410 to stay locked on peak <em>L/D</em>!' },
        { kicker: 'Flight Planning Rule', title: 'Fuel Tankering Penalty', body: 'Carrying extra unburned fuel costs ~3–4% of that fuel weight <em>per hour</em> just to haul it through the sky!' }
      ]
    },

    /* AE11 */
    {
      id: 'ae11', pill: 'Expansion Fan', tag: 'Supersonic Flow', appTag: 'Prandtl-Meyer Supersonic Expansion Waves',
      title: 'Prandtl–Meyer Supersonic Expansion Fan Lab',
      short: 'Turn supersonic flow around a convex corner! Compute exact Prandtl–Meyer function ν(M), fanning Mach wave boundaries, and isentropic acceleration.',
      subtitle: 'Unlike abrupt oblique shocks, supersonic flow expanding around a convex bend accelerates smoothly and isentropically through an infinite fan of Mach waves.',
      appLabel: 'Supersonic Convex Corner Fan', schLabel: 'Mach Angle Wave Fan Schematic',
      legend: [['ν(M)', 'Prandtl-Meyer Function (°)'], ['μ₁, μ₂', 'Leading/Trailing Mach Waves'], ['M₂ > M₁', 'Isentropic Acceleration']],
      formula: '&nu;(M<sub>2</sub>) = &nu;(M<sub>1</sub>) + &theta; &nbsp;|&nbsp; P<sub>2</sub>/P<sub>1</sub> = [(1+&frac12;(&gamma;&minus;1)M<sub>1</sub>&sup2;)/(1+&frac12;(&gamma;&minus;1)M<sub>2</sub>&sup2;)]<sup>&gamma;/(&gamma;&minus;1)</sup>',
      theoryHint: 'Supersonic Diamond Airfoils · Rocket Nozzle Contouring · Scramjet Expansion',
      params: [
        { k: 'M1', sym: 'M₁', label: 'Upstream Mach (M₁)', min: 1.1, max: 4.5, step: 0.1, def: 2.0, unit: '' },
        { k: 'th', sym: 'θ', label: 'Convex Turn Angle (θ)', min: 2, max: 40, step: 1, def: 15, unit: '°' },
        { k: 'g', sym: 'γ', label: 'Gas Ratio (γ)', min: 1.25, max: 1.67, step: 0.01, def: 1.40, unit: '' },
        { k: 'p1', sym: 'P₁', label: 'Upstream Pressure (P₁)', min: 20, max: 300, step: 10, def: 100, unit: 'kPa' },
        { k: 't1', sym: 'T₁', label: 'Upstream Temp (T₁)', min: 200, max: 600, step: 20, def: 300, unit: 'K' }
      ],
      presets: [
        { name: 'Supersonic Diamond Wing', vals: { M1: 2.0, th: 12, g: 1.40, p1: 100, t1: 300 } },
        { name: 'Hypersonic Expansion', vals: { M1: 3.5, th: 28, g: 1.40, p1: 150, t1: 400 } },
        { name: 'Sonic Throat Corner (M=1.1)', vals: { M1: 1.1, th: 20, g: 1.40, p1: 200, t1: 350 } }
      ],
      compute(p, t) {
        const nu1 = pmNu(p.M1, p.g);
        const nu2 = nu1 + p.th;
        const M2 = solvePM(nu2, p.g);
        const tr = (1 + 0.5 * (p.g - 1) * p.M1 * p.M1) / (1 + 0.5 * (p.g - 1) * M2 * M2);
        const pr = Math.pow(tr, p.g / (p.g - 1));
        const mu1 = (Math.asin(1 / p.M1) * 180) / Math.PI;
        const mu2 = (Math.asin(1 / M2) * 180) / Math.PI;
        return {
          nu1, nu2, M2, pr, tr, mu1, mu2,
          status: `✓ Isentropic Expansion: M ${p.M1.toFixed(1)} → M ${M2.toFixed(2)}`,
          tone: 'good',
          metrics: [
            ['Exit Mach (M₂)', 'M ' + M2.toFixed(2)],
            ['Pressure P₂', (p.p1 * pr).toFixed(1) + ' kPa'],
            ['Temp T₂', Math.round(p.t1 * tr) + ' K'],
            ['ν(M₁) → ν(M₂)', `${nu1.toFixed(1)}° → ${nu2.toFixed(1)}°`]
          ],
          liveEq: `ν(M₂) = ${nu1.toFixed(1)}° + ${p.th}° = ${nu2.toFixed(1)}° → M₂ = ${M2.toFixed(2)} | P₂/P₁ = ${pr.toFixed(3)}`,
          insight: `<strong>Zero-Loss Supersonic Acceleration:</strong> Turning away by ${p.th}&deg; expands Mach ${p.M1.toFixed(1)} smoothly up to <strong>Mach ${M2.toFixed(2)}</strong> while static pressure drops to <strong>${(pr * 100).toFixed(0)}%</strong> with 100% total pressure preserved!`,
          topPlot: {
            title: 'PRANDTL–MEYER FUNCTION ν(M) — SUPERSONIC TURNING ANGLE',
            xMin: 1, xMax: 6, yMin: 0, yMax: 90, xLabel: 'Mach Number (M)', yLabel: 'ν(M) (°)',
            curves: [{ label: `ν(M), γ=${p.g.toFixed(2)}`, color: '#38BDF8', pts: sample(1.01, 6, 65, m => pmNu(m, p.g)) }],
            dot: { x: Math.min(6, M2), y: Math.min(90, nu2), color: '#34D399', label: `M₂=${M2.toFixed(2)}` }
          },
          botPlot: {
            title: 'STATIC PRESSURE DROP P(θ)/P₁ ACROSS EXPANSION CORNER',
            xMin: 0, xMax: 40, yMin: 0, yMax: 1.0, xLabel: 'Turn Angle θ (°)', yLabel: 'P / P₁',
            curves: [{
              label: 'P₂/P₁', color: '#FBBF24',
              pts: sample(0, 40, 40, th => {
                const m = solvePM(nu1 + th, p.g);
                return Math.pow((1 + 0.5 * (p.g - 1) * p.M1 * p.M1) / (1 + 0.5 * (p.g - 1) * m * m), p.g / (p.g - 1));
              })
            }],
            dot: { x: p.th, y: pr, color: '#FBBF24', label: `${(pr * 100).toFixed(0)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('PRANDTL–MEYER EXPANSION FAN', 150, 22);
        const cx = 124, cy = 204, thR = (p.th * Math.PI) / 180;
        // Solid convex wall corner
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(cx, cy); ctx.lineTo(276, cy + Math.tan(thR) * 152); ctx.lineTo(276, 300); ctx.lineTo(20, 300); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Fan of 7 Mach expansion waves radiating from corner!
        const a1 = -(r.mu1 * Math.PI) / 180, a2 = -(r.mu2 * Math.PI) / 180 + thR;
        for (let k = 0; k <= 6; k++) {
          const ang = a1 + (k / 6) * (a2 - a1);
          ctx.strokeStyle = k === 0 || k === 6 ? '#FBBF24' : 'rgba(56,189,248,0.45)';
          ctx.lineWidth = k === 0 || k === 6 ? 2.2 : 1.3;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * 150, cy + Math.sin(ang) * 150); ctx.stroke();
        }
        gfx.drawFlowParticles(ctx, 24, cx, [120, 152, 182], t, 0.4 + p.M1 * 0.2, '#38BDF8');
        gfx.drawGaugeBox(ctx, `M₁ = ${p.M1.toFixed(1)} → M₂ = ${r.M2.toFixed(2)} (ISENTROPIC)`, `Pressure P₂ = ${(p.p1 * r.pr).toFixed(1)} kPa | Temp T₂ = ${Math.round(p.t1 * r.tr)} K`, Math.min(1, r.M2 / 6), '#34D399', 316);
      },
      theory: [
        { kicker: 'Supersonic Wing Lift & Rocket Bells', title: 'How Supersonic Airfoils Create Lift Without Stall', body: 'Shock-Expansion Theory combines Oblique Shocks on windward surfaces (high pressure) with <strong>Prandtl–Meyer Expansion Fans</strong> on leeward surfaces (low pressure) to compute exact supersonic wing lift and wave drag!' },
        { kicker: 'Governing Physics', title: 'Reversible Acceleration vs Irreversible Shocks', body: 'Because an expansion fan spreads across a continuous finite zone of infinitely weak Mach waves, entropy stays constant (<em>&Delta;s = 0</em>)—unlike compression shocks which always lose total pressure.' },
        { kicker: 'Rocket Nozzle Design', title: 'Method of Characteristics', body: 'Minimum-length bell nozzles (Method of Characteristics) are shaped directly by tracking Prandtl–Meyer expansion fans reflecting off the nozzle axis!' }
      ]
    },

    /* AE12 */
    {
      id: 'ae12', pill: 'Fanno Friction', tag: 'Compressible Ducts', appTag: 'Adiabatic Jet Pipe Friction Choking',
      title: 'Fanno Flow: Adiabatic Duct Friction & Choking Lab',
      short: 'Send subsonic OR supersonic flow down an insulated rough duct! Watch friction accelerate subsonic flow UP to Mach 1 and slow supersonic flow DOWN to Mach 1.',
      subtitle: 'Explore the counter-intuitive Fanno Law: friction ALWAYS drives Mach number toward 1.0—accelerating subsonic gas and decelerating supersonic gas!',
      appLabel: 'Insulated Jet-Pipe Friction Duct', schLabel: 'Fanno T–s Entropy Choking Loop',
      legend: [['fL/D', 'Friction Parameter'], ['M → 1', 'Sonic Friction Choking'], ['Δs > 0', 'Entropy Always Increases']],
      formula: '4fL*/D = (1&minus;M&sup2;)/(&gamma;M&sup2;) + ((&gamma;+1)/2&gamma;)&middot;ln[((&gamma;+1)M&sup2;)/(2+(&gamma;&minus;1)M&sup2;)]',
      theoryHint: 'Jet Tailpipes · Pneumatic Gas Pipelines · Supersonic Wind Tunnel Diffusers',
      params: [
        { k: 'M1', sym: 'M₁', label: 'Inlet Mach Number (M₁)', min: 0.2, max: 3.0, step: 0.05, def: 0.45, unit: '' },
        { k: 'f', sym: 'f', label: 'Darcy Friction Factor (4f)', min: 0.008, max: 0.05, step: 0.002, def: 0.020, unit: '' },
        { k: 'L', sym: 'L', label: 'Duct Length (L)', min: 1, max: 40, step: 1, def: 12, unit: 'm' },
        { k: 'D', sym: 'D', label: 'Duct Diameter (D)', min: 0.05, max: 0.40, step: 0.02, def: 0.15, unit: 'm' },
        { k: 'g', sym: 'γ', label: 'Gas Ratio (γ)', min: 1.25, max: 1.67, step: 0.01, def: 1.40, unit: '' }
      ],
      presets: [
        { name: 'Subsonic Acceleration (M₁=0.4)', vals: { M1: 0.40, f: 0.020, L: 12, D: 0.15, g: 1.40 } },
        { name: 'Supersonic Slowdown (M₁=2.4)', vals: { M1: 2.40, f: 0.016, L: 4, D: 0.20, g: 1.40 } },
        { name: 'Friction Choked Duct!', vals: { M1: 0.55, f: 0.030, L: 14, D: 0.12, g: 1.40 }, warn: true }
      ],
      compute(p, t) {
        const fStar = (M, g) => (1 - M * M) / (g * M * M) + ((g + 1) / (2 * g)) * Math.log(((g + 1) * M * M) / (2 + (g - 1) * M * M));
        const flD = (p.f * p.L) / p.D;
        const flMax = fStar(p.M1, p.g);
        const choked = flD >= flMax;
        let M2 = 1.0;
        if (!choked) {
          const target = flMax - flD;
          let lo = p.M1 < 1 ? p.M1 : 1.001, hi = p.M1 < 1 ? 0.999 : p.M1;
          for (let i = 0; i < 36; i++) {
            const mid = 0.5 * (lo + hi);
            if (p.M1 < 1) { if (fStar(mid, p.g) > target) lo = mid; else hi = mid; }
            else { if (fStar(mid, p.g) < target) lo = mid; else hi = mid; }
          }
          M2 = 0.5 * (lo + hi);
        }
        const Lmax = (flMax * p.D) / p.f;
        return {
          flD, flMax, choked, M2, Lmax,
          status: choked ? `⚠ FRICTION CHOKED! (L > L_max = ${Lmax.toFixed(1)} m)` : `✓ Exit Mach M₂ = ${M2.toFixed(2)} (${p.M1 < 1 ? 'Accelerating' : 'Decelerating'} → 1)`,
          tone: choked ? 'warn' : 'good',
          metrics: [
            ['Exit Mach (M₂)', choked ? '1.00 (Choked)' : 'M ' + M2.toFixed(2)],
            ['Duct fL/D', flD.toFixed(2)],
            ['Choke Limit L*', Lmax.toFixed(1) + ' m'],
            ['Flow Regime', p.M1 < 1 ? 'Subsonic ↑' : 'Supersonic ↓']
          ],
          liveEq: `fL/D = ${flD.toFixed(2)} vs Max ${flMax.toFixed(2)} (L*=${Lmax.toFixed(1)}m) → M₂ = ${M2.toFixed(2)}`,
          insight: choked
            ? `<strong>Duct Friction Choked!</strong> Length (${p.L} m) exceeds L* (${Lmax.toFixed(1)} m)—forcing ${p.M1 < 1 ? 'inlet mass flow to drop' : 'a violent normal shock inside the pipe'}!`
            : `<strong>The Fanno Paradox:</strong> Friction pushes entropy upward toward the nose of the Fanno T–s curve at M = 1.0—making ${p.M1 < 1 ? 'subsonic flow SPEED UP' : 'supersonic flow SLOW DOWN'} from M ${p.M1.toFixed(2)} to M ${M2.toFixed(2)}!`,
          topPlot: {
            title: 'FANNO CHOKING PARAMETER fL*/D vs MACH NUMBER',
            xMin: 0.2, xMax: 3.0, yMin: 0, yMax: 5.0, xLabel: 'Mach Number (M)', yLabel: '4fL*/D',
            curves: [{ label: 'fL*/D', color: '#38BDF8', pts: sample(0.25, 3.0, 75, m => Math.min(5, fStar(m, p.g))) }],
            dot: { x: p.M1, y: Math.min(5, flMax), color: choked ? '#FB7185' : '#34D399', label: `M₁=${p.M1.toFixed(2)}` }
          },
          scope: {
            title: 'LIVE DUCT MACH EVOLUTION — Inlet M₁ vs Exit M₂', yLabel: 'Mach', yMax: 3.2, unit: '',
            a: M2 + 0.02 * Math.sin(t * 2.5), b: p.M1, aLbl: 'Exit M₂', bLbl: 'Inlet M₁', aCol: choked ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('FANNO INSULATED FRICTION PIPE', 150, 22);
        const grad = ctx.createLinearGradient(24, 0, 276, 0);
        grad.addColorStop(0, p.M1 < 1 ? '#1E3A8A' : '#991B1B');
        grad.addColorStop(1, r.choked ? '#EF4444' : '#0284C7');
        ctx.fillStyle = grad; ctx.fillRect(24, 134, 252, 76);
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 3; ctx.strokeRect(24, 134, 252, 76);
        gfx.drawFlowParticles(ctx, 28, 272, [152, 172, 192], t, 0.25 + r.M2 * 0.35, '#E0F2FE');
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`M₁=${p.M1.toFixed(2)}`, 58, 124);
        ctx.fillText(`M₂=${r.M2.toFixed(2)}`, 242, 124);
        gfx.drawGaugeBox(ctx, `PIPE LENGTH ${p.L} m / CHOKE LIMIT ${r.Lmax.toFixed(1)} m`, `fL/D = ${r.flD.toFixed(2)} | Entropy Δs > 0 (Adiabatic)`, r.flD / Math.max(0.05, r.flMax), r.choked ? '#FB7185' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Why Long Jet Tailpipes & Gas Lines Choke', title: 'High-Speed Gas Duct Design', body: 'Jet-engine exhaust ducts, bleed-air manifolds, and natural-gas relief vents all suffer Fanno friction. Exceeding maximum pipe length <em>L*</em> chokes the exit at Mach 1 and cuts mass flow!' },
        { kicker: 'Governing Physics', title: '2nd Law of Thermodynamics Drives M → 1', body: 'In an insulated constant-area pipe, friction irreversibly raises entropy—which peaks at exact Mach 1.0 on the Fanno T–s curve! Thus subsonic flow accelerates to M = 1, while supersonic flow decelerates to M = 1.' },
        { kicker: 'Engineering Rule', title: 'Keep Supersonic Diffusers Short', body: 'Supersonic Fanno choking happens in astonishingly short distances (<em>4fL*/D &lt; 0.82</em> even at M = &infin;!)—so supersonic wind-tunnel ducts must stay short and mirror-smooth.' }
      ]
    },

    /* AE13 */
    {
      id: 'ae13', pill: 'Rayleigh Burn', tag: 'Combustion Flow', appTag: 'Jet Afterburner & Scramjet Heat Addition',
      title: 'Rayleigh Flow: Jet Afterburner Thermal Choking Lab',
      short: 'Inject intense combustion heat (q) into a constant-area jet afterburner or ramjet! Track exit Mach, total-pressure loss, and thermal choking limit.',
      subtitle: 'See why adding heat to a high-speed airstream always pushes flow toward Mach 1.0—and causes dangerous thermal choking in scramjets if over-fueled!',
      appLabel: 'Glowing Afterburner Combustor', schLabel: 'Rayleigh T–s Heat Addition Loop',
      legend: [['q', 'Combustion Heat (kJ/kg)'], ['q_max', 'Thermal Choking Limit'], ['P₀₂/P₀₁', 'Rayleigh Pressure Loss']],
      formula: 'T<sub>0</sub>/T<sub>0</sub>* = [2(&gamma;+1)M&sup2;(1+&frac12;(&gamma;&minus;1)M&sup2;)] / (1+&gamma;M&sup2;)&sup2;',
      theoryHint: 'Fighter Afterburners · Scramjet Thermal Choking · Ramjet Combustors',
      params: [
        { k: 'M1', sym: 'M₁', label: 'Combustor Inlet Mach (M₁)', min: 0.15, max: 2.8, step: 0.05, def: 0.35, unit: '' },
        { k: 'q', sym: 'q', label: 'Fuel Heat Added (q)', min: 50, max: 1800, step: 50, def: 650, unit: 'kJ/kg' },
        { k: 't01', sym: 'T₀₁', label: 'Inlet Total Temp (T₀₁)', min: 350, max: 1200, step: 25, def: 750, unit: 'K' },
        { k: 'g', sym: 'γ', label: 'Gas Ratio (γ)', min: 1.25, max: 1.45, step: 0.01, def: 1.35, unit: '' },
        { k: 'cp', sym: 'c_p', label: 'Specific Heat (c_p)', min: 1.00, max: 1.30, step: 0.02, def: 1.12, unit: 'kJ/kgK' }
      ],
      presets: [
        { name: 'Fighter Afterburner', vals: { M1: 0.32, q: 950, t01: 850, g: 1.33, cp: 1.15 } },
        { name: 'Supersonic Scramjet', vals: { M1: 2.40, q: 450, t01: 1000, g: 1.35, cp: 1.12 } },
        { name: 'Thermal Choking Unstart!', vals: { M1: 2.00, q: 1400, t01: 900, g: 1.35, cp: 1.12 }, warn: true }
      ],
      compute(p, t) {
        const rayT0 = (M, g) => (2 * (g + 1) * M * M * (1 + 0.5 * (g - 1) * M * M)) / Math.pow(1 + g * M * M, 2);
        const rayP0 = (M, g) => ((g + 1) / (1 + g * M * M)) * Math.pow((2 + (g - 1) * M * M) / (g + 1), g / (g - 1));
        const r1 = rayT0(p.M1, p.g);
        const t0Star = p.t01 / Math.max(0.01, r1);
        const qMax = p.cp * (t0Star - p.t01);
        const t02 = p.t01 + p.q / p.cp;
        const choked = p.q >= qMax;
        let M2 = 1.0;
        if (!choked) {
          const target = t02 / t0Star;
          let lo = p.M1 < 1 ? p.M1 : 1.001, hi = p.M1 < 1 ? 0.999 : p.M1;
          for (let i = 0; i < 36; i++) {
            const mid = 0.5 * (lo + hi);
            if (p.M1 < 1) { if (rayT0(mid, p.g) < target) lo = mid; else hi = mid; }
            else { if (rayT0(mid, p.g) > target) lo = mid; else hi = mid; }
          }
          M2 = 0.5 * (lo + hi);
        }
        const p0Ratio = rayP0(M2, p.g) / rayP0(p.M1, p.g);
        return {
          qMax, t02, choked, M2, p0Ratio,
          status: choked ? `⚠ THERMAL CHOKING! (q > q_max = ${Math.round(qMax)} kJ/kg)` : `✓ Burn Complete: M ${p.M1.toFixed(2)} → M ${M2.toFixed(2)}`,
          tone: choked ? 'warn' : 'good',
          metrics: [
            ['Exit Mach (M₂)', choked ? '1.00 (Choked)' : 'M ' + M2.toFixed(2)],
            ['Exit Temp T₀₂', Math.round(t02) + ' K'],
            ['Choke Limit q*', Math.round(qMax) + ' kJ/kg'],
            ['Stag. Press P₀₂/P₀₁', (p0Ratio * 100).toFixed(1) + '%']
          ],
          liveEq: `T₀₂=${Math.round(t02)}K | q=${p.q} vs q_max=${Math.round(qMax)} kJ/kg → M₂=${M2.toFixed(2)}, P₀ loss=${((1-p0Ratio)*100).toFixed(1)}%`,
          insight: choked
            ? `<strong>Thermal Choking Alert!</strong> Adding ${p.q} kJ/kg exceeds maximum heat q* (${Math.round(qMax)} kJ/kg)—causing supersonic scramjet unstart or surging the jet compressor!`
            : `<strong>Rayleigh Pressure Penalty:</strong> Combustion always causes fundamental stagnation pressure loss (<strong>${((1 - p0Ratio) * 100).toFixed(1)}%</strong> here) even with zero wall friction—that's why jet engines slow flow to M ≈ 0.25 before burning!`,
          topPlot: {
            title: 'RAYLEIGH TOTAL TEMP RATIO T₀/T₀* vs MACH NUMBER',
            xMin: 0.1, xMax: 3.0, yMin: 0, yMax: 1.05, xLabel: 'Mach Number (M)', yLabel: 'T₀ / T₀*',
            curves: [{ label: 'Rayleigh T₀/T₀*', color: '#FB7185', pts: sample(0.1, 3.0, 75, m => rayT0(m, p.g)) }],
            dot: { x: M2, y: Math.min(1, t02 / t0Star), color: choked ? '#FB7185' : '#FBBF24', label: `M₂=${M2.toFixed(2)}` }
          },
          scope: {
            title: 'LIVE COMBUSTOR THERMAL TELEMETRY — T₀₂ (K)', yLabel: 'Temp (K)', yMax: 2600, unit: 'K',
            a: t02 + 12 * Math.sin(t * 5), b: t0Star, aLbl: 'Exit T₀₂', bLbl: 'Choke T₀*', aCol: choked ? '#FB7185' : '#FBBF24', bCol: '#FB7185'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('JET AFTERBURNER / RAMJET COMBUSTOR', 150, 22);
        const fGrad = ctx.createLinearGradient(24, 0, 276, 0);
        fGrad.addColorStop(0, '#1E3A8A'); fGrad.addColorStop(0.35, '#F59E0B'); fGrad.addColorStop(1, r.choked ? '#EF4444' : '#F97316');
        ctx.fillStyle = fGrad; ctx.fillRect(24, 134, 252, 76);
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 3; ctx.strokeRect(24, 134, 252, 76);
        // Flameholder V-gutter
        ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(106, 152); ctx.lineTo(86, 172); ctx.lineTo(106, 192); ctx.stroke();
        gfx.drawFlowParticles(ctx, 28, 272, [152, 172, 192], t, 0.35 + r.M2 * 0.4, '#FEF08A');
        gfx.drawGaugeBox(ctx, `HEAT ADDED ${p.q} / ${Math.round(r.qMax)} kJ/kg LIMIT`, `Exit T₀₂ = ${Math.round(r.t02)} K | P₀ Recovery ${(r.p0Ratio * 100).toFixed(1)}%`, p.q / Math.max(50, r.qMax), r.choked ? '#FB7185' : '#FBBF24', 316);
      },
      theory: [
        { kicker: 'Why Jet Combustors Slow Air to Mach 0.2', title: 'Minimizing Rayleigh Total-Pressure Loss', body: 'Burning fuel at Mach 0.8 causes massive Rayleigh stagnation pressure losses! Every jet engine uses a diffuser to slow compressor air down to M &approx; 0.20–0.25 before fuel injection.' },
        { kicker: 'Governing Physics', title: 'Heat Addition Drives Both Subsonic & Supersonic Toward M = 1', body: 'Just like Fanno friction, adding heat raises entropy toward the Rayleigh peak at M = 1.0—accelerating subsonic afterburner gas while slowing supersonic scramjet air!' },
        { kicker: 'Hypersonic Rule', title: 'Scramjet Diverging Combustors', body: 'To prevent supersonic thermal choking ("inlet unstart"), Mach 6+ scramjets flare their combustor walls slightly outward as fuel burns!' }
      ]
    },

    /* AE14 */
    {
      id: 'ae14', pill: 'Turbojet Cycle', tag: 'Jet Propulsion', appTag: 'Brayton Cycle, Specific Thrust & TSFC',
      title: 'Turbojet Brayton Cycle & Specific Thrust Lab',
      short: 'Tune compressor pressure ratio (π_c), turbine inlet temperature (T_t4), and flight Mach! Track exact Specific Thrust, TSFC, and Brayton T–s cycle.',
      subtitle: 'Discover why modern jet engines chase extreme turbine temperatures (1800 K+) and why there is an optimal Compressor Pressure Ratio for maximum thrust.',
      appLabel: 'Turbojet Engine Cross-Section', schLabel: 'Brayton T–s Cycle Schematic',
      legend: [['π_c', 'Compressor Pressure Ratio'], ['T_t4', 'Turbine Inlet Temp (K)'], ['TSFC', 'Thrust Specific Fuel Burn']],
      formula: 'F/&#7745; = V<sub>e</sub> &minus; V<sub>0</sub> &nbsp;|&nbsp; &eta;<sub>th</sub> = 1 &minus; 1/&pi;<sub>c</sub><sup>(&gamma;&minus;1)/&gamma;</sup>',
      theoryHint: 'Single-Crystal Turbine Blades · Optimal π_c · Supersonic Fighter Turbojets',
      params: [
        { k: 'prc', sym: 'π_c', label: 'Compressor Pressure Ratio (π_c)', min: 4, max: 45, step: 1, def: 18, unit: ':1' },
        { k: 'tt4', sym: 'T_t4', label: 'Turbine Inlet Temp (T_t4)', min: 1100, max: 2000, step: 25, def: 1550, unit: 'K' },
        { k: 'M0', sym: 'M₀', label: 'Flight Mach Number (M₀)', min: 0.0, max: 2.2, step: 0.1, def: 0.8, unit: '' },
        { k: 'h', sym: 'h', label: 'Altitude (h)', min: 0, max: 14, step: 1, def: 9, unit: 'km' },
        { k: 'eta', sym: 'η_c', label: 'Component Efficiency (η)', min: 0.75, max: 0.96, step: 0.01, def: 0.88, unit: '' }
      ],
      presets: [
        { name: 'Classic Subsonic Turbojet', vals: { prc: 16, tt4: 1450, M0: 0.8, h: 9, eta: 0.88 } },
        { name: 'Mach 2.0 Fighter Cruise', vals: { prc: 14, tt4: 1850, M0: 2.0, h: 12, eta: 0.90 } },
        { name: 'Over-Compressed Low Thrust', vals: { prc: 42, tt4: 1250, M0: 0.8, h: 9, eta: 0.85 }, warn: true }
      ],
      compute(p, t) {
        const evalJet = (prc) => {
          const at = isa(p.h), g = 1.4, cp = 1005, qr = 43e6;
          const V0 = p.M0 * at.a;
          const tauR = 1 + 0.2 * p.M0 * p.M0;
          const tauC = 1 + (Math.pow(prc, 0.2857) - 1) / p.eta;
          const tauL = p.tt4 / at.T;
          const tauT = Math.max(0.25, 1 - (tauR / tauL) * (tauC - 1));
          const fFuel = Math.max(0.002, (cp * at.T * (tauL - tauR * tauC)) / qr);
          const term = Math.max(0, (tauL / (tauR * tauC)) * (tauR * tauC * tauT - 1));
          const Ve = at.a * Math.sqrt((2 / (g - 1)) * term);
          const specF = Math.max(0, (1 + fFuel) * Ve - V0);
          const tsfc = specF > 10 ? (fFuel / specF) * 1e6 : 99;
          return { specF, tsfc, Ve, V0, fFuel, T2: at.T * tauR, T3: at.T * tauR * tauC, T5: p.tt4 * tauT };
        };
        const r = evalJet(p.prc);
        return {
          ...r,
          status: r.specF < 150 ? '⚠ Low Net Thrust — Raise T_t4 or Lower π_c!' : `✓ Specific Thrust ${Math.round(r.specF)} N·s/kg`,
          tone: r.specF < 150 ? 'warn' : 'good',
          metrics: [
            ['Specific Thrust', Math.round(r.specF) + ' N·s/kg'],
            ['TSFC (Fuel)', r.tsfc.toFixed(1) + ' mg/Ns'],
            ['Exit Vel (V_e)', Math.round(r.Ve) + ' m/s'],
            ['Comp Exit T₃', Math.round(r.T3) + ' K']
          ],
          liveEq: `T₃=${Math.round(r.T3)}K → T₄=${p.tt4}K → V_e=${Math.round(r.Ve)} m/s | F/ṁ=${Math.round(r.specF)} N·s/kg`,
          insight: `<strong>Why Turbine Temp Is King:</strong> Raising T<sub>t4</sub> to ${p.tt4} K boosts exhaust velocity to <strong>${Math.round(r.Ve)} m/s</strong>! Notice that raising &pi;<sub>c</sub> too high leaves almost no temperature margin for fuel burning before hitting T<sub>t4</sub>!`,
          topPlot: {
            title: 'SPECIFIC THRUST (F/ṁ) vs COMPRESSOR PRESSURE RATIO π_c',
            xMin: 4, xMax: 45, yMin: 0, yMax: 1200, xLabel: 'Compressor Pressure Ratio (π_c)', yLabel: 'F/ṁ (N·s/kg)',
            curves: [{ label: `T_t4 = ${p.tt4} K`, color: '#38BDF8', pts: sample(4, 45, 50, pr => Math.min(1200, evalJet(pr).specF)) }],
            dot: { x: p.prc, y: Math.min(1200, r.specF), color: r.specF < 150 ? '#FB7185' : '#34D399', label: `${Math.round(r.specF)}` }
          },
          botPlot: {
            title: 'FUEL BURN TSFC (mg/N·s) vs COMPRESSOR RATIO π_c',
            xMin: 4, xMax: 45, yMin: 10, yMax: 60, xLabel: 'Pressure Ratio (π_c)', yLabel: 'TSFC',
            curves: [{ label: 'TSFC', color: '#FBBF24', pts: sample(4, 45, 50, pr => Math.min(60, evalJet(pr).tsfc)) }],
            dot: { x: p.prc, y: Math.min(60, r.tsfc), color: '#FBBF24', label: `${r.tsfc.toFixed(1)}` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('TURBOJET BRAYTON ENGINE CUTAWAY', 150, 22);
        // Outer nacelle
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(28, 130); ctx.lineTo(234, 136); ctx.lineTo(266, 152); ctx.lineTo(266, 192); ctx.lineTo(234, 208); ctx.lineTo(28, 214); ctx.closePath(); ctx.stroke();
        // Compressor (blue), Combustor (orange), Turbine (coral)
        ctx.fillStyle = 'rgba(56,189,248,0.35)'; ctx.fillRect(62, 136, 56, 72);
        ctx.fillStyle = 'rgba(249,115,22,0.55)'; ctx.fillRect(122, 138, 48, 68);
        ctx.fillStyle = 'rgba(244,63,94,0.45)'; ctx.fillRect(174, 140, 36, 64);
        // Spinning central shaft
        ctx.fillStyle = '#E2E8F0'; ctx.fillRect(58, 168, 158, 8);
        gfx.drawFlowParticles(ctx, 22, 282, [154, 172, 190], t, 0.4 + r.Ve / 1200, '#FEF08A');
        ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.fillStyle = '#E2E8F0';
        ctx.fillText('COMP', 90, 124); ctx.fillText('BURN', 146, 124); ctx.fillText('TURB', 192, 124);
        gfx.drawGaugeBox(ctx, `EXHAUST VELOCITY V_e = ${Math.round(r.Ve)} m/s`, `T₃=${Math.round(r.T3)}K → T₄=${p.tt4}K | TSFC ${r.tsfc.toFixed(1)} mg/Ns`, r.specF / 1100, '#FBBF24', 316);
      },
      theory: [
        { kicker: 'Materials Science at the Heart of Aviation', title: 'Single-Crystal Nickel Blades Running Above Their Melting Point!', body: 'Modern jet turbine blades operate in <strong>1,800–1,950 K</strong> gas—hotter than the melting point of nickel superalloy—surviving via microscopic internal film-cooling air passages and ceramic thermal barrier coatings!' },
        { kicker: 'Governing Physics', title: 'The Optimal Pressure Ratio Peak', body: 'Raising &pi;<sub>c</sub> improves thermal efficiency—but also heats compressor exit air <em>T<sub>3</sub></em>. Once <em>T<sub>3</sub></em> approaches turbine limit <em>T<sub>t4</sub></em>, almost no fuel can be burned and thrust collapses!' },
        { kicker: 'Propulsion Selection', title: 'Turbojets vs Turbofans', body: 'Pure turbojets excel above Mach 1.8 where high exhaust velocity is needed; subsonic airliners switch to high-bypass turbofans for half the TSFC!' }
      ]
    },

    /* AE15 */
    {
      id: 'ae15', pill: 'Turbofan BPR', tag: 'Airliner Propulsion', appTag: 'High-Bypass Geared Turbofan Efficiency',
      title: 'High-Bypass Turbofan & Propulsive Efficiency Lab',
      short: 'Compare low-bypass fighter fans (BPR=0.5) against giant airliner turbofans (BPR=12)! Watch propulsive efficiency surge and fuel burn drop by 45%.',
      subtitle: 'Understand the fundamental propulsion law: pushing a huge mass of air gently yields far better fuel efficiency than blasting a tiny jet at extreme speed!',
      appLabel: 'High-Bypass Turbofan Cutaway', schLabel: 'Bypass vs Core Momentum Schematic',
      legend: [['BPR', 'Bypass Mass Ratio ṁ_c/ṁ_h'], ['η_p', 'Propulsive Efficiency'], ['TSFC', 'Fuel Burn per Thrust']],
      formula: '&eta;<sub>p</sub> = 2 / (1 + V<sub>e</sub>/V<sub>0</sub>) &nbsp;|&nbsp; F = &#7745;<sub>h</sub>(V<sub>eh</sub>&minus;V<sub>0</sub>) + BPR&middot;&#7745;<sub>h</sub>(V<sub>ec</sub>&minus;V<sub>0</sub>)',
      theoryHint: 'GE9X / Pratt GTF (BPR 10–12) · Jet Noise Reduction · Propulsive Efficiency',
      params: [
        { k: 'bpr', sym: 'BPR', label: 'Bypass Ratio (BPR)', min: 0, max: 14, step: 0.5, def: 9.0, unit: ':1' },
        { k: 'M0', sym: 'M₀', label: 'Cruise Mach (M₀)', min: 0.4, max: 1.6, step: 0.05, def: 0.82, unit: '' },
        { k: 'prf', sym: 'π_f', label: 'Fan Pressure Ratio (π_f)', min: 1.25, max: 2.4, step: 0.05, def: 1.50, unit: ':1' },
        { k: 'tt4', sym: 'T_t4', label: 'Core Turbine Temp (T_t4)', min: 1300, max: 1900, step: 50, def: 1650, unit: 'K' },
        { k: 'h', sym: 'h', label: 'Cruise Altitude (h)', min: 4, max: 13, step: 1, def: 10, unit: 'km' }
      ],
      presets: [
        { name: 'Modern Airliner (BPR=10)', vals: { bpr: 10.0, M0: 0.82, prf: 1.45, tt4: 1700, h: 10 } },
        { name: 'Fighter Low-Bypass (BPR=0.5)', vals: { bpr: 0.5, M0: 1.40, prf: 2.20, tt4: 1850, h: 11 } },
        { name: 'Ultra-High Geared (BPR=12.5)', vals: { bpr: 12.5, M0: 0.80, prf: 1.38, tt4: 1750, h: 10 } }
      ],
      compute(p, t) {
        const evalFan = (bpr) => {
          const at = isa(p.h), V0 = p.M0 * at.a;
          const vFan = Math.sqrt(V0 * V0 + 2 * 1005 * at.T * (Math.pow(p.prf, 0.2857) - 1) * 1.15);
          const vCore = Math.max(V0 + 80, 680 + (p.tt4 - 1400) * 0.42 - bpr * 18);
          const fTotal = (vCore - V0) + bpr * Math.max(20, vFan - V0);
          const vEff = V0 + fTotal / (1 + bpr);
          const etaP = (2 * V0) / Math.max(10, V0 + vEff);
          const tsfc = Math.max(9, (34 / Math.max(0.25, etaP)) * (1 - 0.015 * Math.min(12, bpr)) * (0.65 + 0.15 * p.M0));
          const noiseDb = 112 - Math.min(24, bpr * 1.9);
          return { vFan, vCore, etaP, tsfc, noiseDb, fanFrac: (bpr * Math.max(20, vFan - V0)) / Math.max(1, fTotal) };
        };
        const r = evalFan(p.bpr);
        return {
          ...r,
          status: r.etaP > 0.78 ? `✓ Ultra-Efficient Airliner Fan (η_p = ${(r.etaP * 100).toFixed(0)}%)` : `Propulsive Eff η_p = ${(r.etaP * 100).toFixed(0)}%`,
          tone: r.etaP > 0.78 ? 'good' : 'blue',
          metrics: [
            ['Propulsive η_p', (r.etaP * 100).toFixed(1) + '%'],
            ['Cruise TSFC', r.tsfc.toFixed(1) + ' mg/Ns'],
            ['Fan Thrust Share', (r.fanFrac * 100).toFixed(0) + '%'],
            ['Jet Noise Index', Math.round(r.noiseDb) + ' dB']
          ],
          liveEq: `BPR=${p.bpr}:1 → Fan provides ${(r.fanFrac*100).toFixed(0)}% thrust | η_p=${(r.etaP*100).toFixed(1)}% | TSFC=${r.tsfc.toFixed(1)}`,
          insight: `<strong>Why Modern Jet Engines Are Huge:</strong> At BPR = <strong>${p.bpr}:1</strong>, the cool front fan generates <strong>${(r.fanFrac * 100).toFixed(0)}%</strong> of total thrust—pushing propulsive efficiency to <strong>${(r.etaP * 100).toFixed(1)}%</strong> and slashing jet exhaust noise!`,
          topPlot: {
            title: 'PROPULSIVE EFFICIENCY η_p (%) & TSFC vs BYPASS RATIO',
            xMin: 0, xMax: 14, yMin: 30, yMax: 100, xLabel: 'Bypass Ratio (BPR)', yLabel: 'η_p (%)',
            curves: [{ label: 'Propulsive η_p %', color: '#34D399', pts: sample(0, 14, 45, b => Math.min(99, evalFan(b).etaP * 100)) }],
            dot: { x: p.bpr, y: Math.min(99, r.etaP * 100), color: '#34D399', label: `${(r.etaP * 100).toFixed(1)}%` }
          },
          botPlot: {
            title: 'FUEL BURN TSFC (mg/N·s) DROP vs BYPASS RATIO',
            xMin: 0, xMax: 14, yMin: 10, yMax: 55, xLabel: 'Bypass Ratio (BPR)', yLabel: 'TSFC',
            curves: [{ label: 'TSFC', color: '#FBBF24', pts: sample(0, 14, 45, b => Math.min(55, evalFan(b).tsfc)) }],
            dot: { x: p.bpr, y: Math.min(55, r.tsfc), color: '#FBBF24', label: `${r.tsfc.toFixed(1)}` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`TURBOFAN CUTAWAY (BPR = ${p.bpr}:1)`, 150, 22);
        const outerH = 38 + (p.bpr / 14) * 58;
        ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(44, 174 - outerH, 168, outerH * 2, 12); ctx.fill(); ctx.stroke();
        // Hot inner core
        ctx.fillStyle = 'rgba(249,115,22,0.45)'; ctx.strokeStyle = '#F97316'; ctx.lineWidth = 2;
        ctx.fillRect(82, 152, 144, 44); ctx.strokeRect(82, 152, 144, 44);
        // Giant front fan blades
        ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(64, 174 - outerH + 4); ctx.lineTo(64, 174 + outerH - 4); ctx.stroke();
        gfx.drawFlowParticles(ctx, 20, 278, [174 - outerH * 0.65, 174 + outerH * 0.65], t, 0.45, '#38BDF8');
        gfx.drawFlowParticles(ctx, 84, 278, [166, 182], t, 0.75, '#FEF08A');
        gfx.drawGaugeBox(ctx, `FAN THRUST SHARE = ${(r.fanFrac * 100).toFixed(0)}% | NOISE ${Math.round(r.noiseDb)} dB`, `Propulsive η_p = ${(r.etaP * 100).toFixed(1)}% | TSFC ${r.tsfc.toFixed(1)} mg/Ns`, r.etaP, '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Airliner Nacelles Keep Growing Larger', title: 'From BPR 5 (1970s) to BPR 12 (Pratt GTF / GE9X)', body: 'Because kinetic energy wasted in the exhaust grows as <em>V<sub>e</sub>&sup2;</em> while thrust grows only as <em>V<sub>e</sub></em>, moving 10&times; more bypass air gently cuts fuel burn nearly in half and drops airport noise by &gt;20 dB (noise scales as <em>V<sub>e</sub><sup>8</sup></em>!).' },
        { kicker: 'Governing Physics', title: 'Gearboxes Unlock Ultra-High BPR', body: 'Large fans must spin slowly to keep blade tips subsonic, while turbines love spinning fast. Geared Turbofans (GTF) insert a 3:1 planetary gearbox so both spin at peak efficiency!' },
        { kicker: 'Design Limits', title: 'Nacelle Drag & Ground Clearance', body: 'Past BPR ~14–16, the giant nacelle\'s external drag and under-wing landing gear clearance limit further growth—motivating open-fan propfan concepts!' }
      ]
    },

    /* AE16 */
    {
      id: 'ae16', pill: 'Rocket Delta-V', tag: 'Space Propulsion', appTag: 'Tsiolkovsky Equation & Multi-Stage Launchers',
      title: 'Tsiolkovsky Rocket Equation & Multi-Stage Delta-V Lab',
      short: 'Design a 1, 2, or 3-stage orbital launch vehicle! Discover the "Tyranny of the Rocket Equation" and why staging is mandatory to reach Low Earth Orbit (9.3 km/s).',
      subtitle: 'Tune Specific Impulse (I_sp), structural mass fraction, payload, and number of stages to break through the 9.3 km/s LEO barrier.',
      appLabel: 'Multi-Stage Orbital Rocket', schLabel: 'Mass Fraction & Staging Breakdown',
      legend: [['I_sp', 'Engine Specific Impulse (s)'], ['ΔV', 'Total Velocity Budget (km/s)'], ['LEO', '9.3 km/s Orbit Threshold']],
      formula: '&Delta;V = &Sigma; I<sub>sp</sub>&middot;g<sub>0</sub>&middot;ln(m<sub>0,k</sub> / m<sub>f,k</sub>)',
      theoryHint: 'ISRO LVM3 & SpaceX Falcon 9 Staging · Cryogenic LH2 vs Kerosene · LEO 9.3 km/s',
      params: [
        { k: 'isp', sym: 'I_sp', label: 'Engine Specific Impulse (I_sp)', min: 240, max: 460, step: 10, def: 340, unit: 's' },
        { k: 'stg', sym: 'N_stg', label: 'Number of Rocket Stages', min: 1, max: 3, step: 1, def: 2, unit: 'stages' },
        { k: 'eps', sym: 'ε', label: 'Structural Tank Fraction (ε)', min: 0.05, max: 0.18, step: 0.01, def: 0.08, unit: '' },
        { k: 'pay', sym: 'm_p', label: 'Payload Mass (m_p)', min: 1, max: 25, step: 1, def: 8, unit: 'tons' },
        { k: 'prop', sym: 'm_prop', label: 'Total Propellant Loaded', min: 50, max: 500, step: 25, def: 275, unit: 'tons' }
      ],
      presets: [
        { name: '2-Stage LEO Launcher', vals: { isp: 340, stg: 2, eps: 0.08, pay: 8, prop: 300 } },
        { name: 'SSTO Reality Check (1 Stg)', vals: { isp: 350, stg: 1, eps: 0.10, pay: 8, prop: 300 }, warn: true },
        { name: '3-Stage Deep Space Cryo', vals: { isp: 440, stg: 3, eps: 0.07, pay: 6, prop: 350 } }
      ],
      compute(p, t) {
        const calcDv = (nStg, propTot) => {
          const g0 = 9.80665;
          let dv = 0;
          // Geometric stage sizing from upper down to lower
          const weights = nStg === 1 ? [1] : (nStg === 2 ? [0.22, 0.78] : [0.09, 0.25, 0.66]);
          let upperMass = p.pay;
          for (let i = 0; i < nStg; i++) {
            const mp = propTot * weights[i];
            const ms = mp * (p.eps / (1 - p.eps));
            const m0 = upperMass + mp + ms;
            const mf = upperMass + ms;
            dv += p.isp * g0 * Math.log(m0 / mf);
            upperMass = m0;
          }
          return { dvKm: dv / 1000, liftoffMass: upperMass };
        };
        const r = calcDv(p.stg, p.prop);
        const orbit = r.dvKm >= 9.3;
        return {
          ...r, orbit,
          status: r.dvKm >= 13.0 ? '✓ Deep Space / Lunar Injection Capable!' : (orbit ? '✓ Low Earth Orbit (LEO) Achieved!' : `⚠ Sub-Orbital (${r.dvKm.toFixed(2)} < 9.3 km/s LEO)`),
          tone: orbit ? 'good' : 'warn',
          metrics: [
            ['Total Delta-V', r.dvKm.toFixed(2) + ' km/s'],
            ['Exhaust Vel V_e', Math.round(p.isp * 9.81) + ' m/s'],
            ['Liftoff Mass', Math.round(r.liftoffMass) + ' tons'],
            ['Payload Ratio', ((p.pay / r.liftoffMass) * 100).toFixed(2) + '%']
          ],
          liveEq: `${p.stg}-Stage | I_sp=${p.isp}s → ΔV = ${r.dvKm.toFixed(2)} km/s (LEO needs 9.3 km/s)`,
          insight: orbit
            ? `<strong>Orbit Reached!</strong> Dropping dead empty fuel tanks across <strong>${p.stg} stages</strong> unlocks <strong>${r.dvKm.toFixed(2)} km/s</strong>—putting ${p.pay} tons into orbit (${((p.pay / r.liftoffMass) * 100).toFixed(1)}% of liftoff mass)!`
            : `<strong>Tyranny of the Rocket Equation!</strong> With ${p.stg} stage(s) and &epsilon;=${p.eps}, you only reach <strong>${r.dvKm.toFixed(2)} km/s</strong> (short of 9.3 km/s LEO). Add a 2nd stage or switch to higher-I<sub>sp</sub> Cryogenic engines!`,
          topPlot: {
            title: 'TOTAL DELTA-V (km/s) vs PROPELLANT MASS — LEO = 9.3 km/s',
            xMin: 50, xMax: 500, yMin: 0, yMax: 16, xLabel: 'Total Propellant (tons)', yLabel: 'ΔV (km/s)',
            shade: { y1: 9.3, y2: 16, color: 'rgba(52, 211, 153, 0.12)' },
            curves: [
              { label: '1 Stage', color: '#FB7185', dashed: true, pts: sample(50, 500, 45, m => Math.min(16, calcDv(1, m).dvKm)) },
              { label: `${p.stg} Stages`, color: '#38BDF8', pts: sample(50, 500, 45, m => Math.min(16, calcDv(p.stg, m).dvKm)) }
            ],
            dot: { x: p.prop, y: Math.min(16, r.dvKm), color: orbit ? '#34D399' : '#FB7185', label: `${r.dvKm.toFixed(2)} km/s` }
          },
          scope: {
            title: 'LIVE MISSION BUDGET — Achieved ΔV vs LEO 9.3 km/s', yLabel: 'km/s', yMax: 16, unit: '',
            a: r.dvKm + 0.08 * Math.sin(t * 2.5), b: 9.3, aLbl: 'Rocket ΔV', bLbl: 'LEO 9.3', aCol: orbit ? '#34D399' : '#FB7185', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${p.stg}-STAGE LAUNCH VEHICLE (ΔV = ${r.dvKm.toFixed(1)} km/s)`, 150, 22);
        const rx = 150, baseY = 266 - Math.sin(t * 6) * 2;
        // Rocket exhaust plume
        const fGrad = ctx.createLinearGradient(0, baseY, 0, baseY + 42);
        fGrad.addColorStop(0, '#FEF08A'); fGrad.addColorStop(0.5, '#F97316'); fGrad.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = fGrad; ctx.beginPath(); ctx.moveTo(rx - 14, baseY); ctx.lineTo(rx, baseY + 40 + Math.sin(t * 14) * 6); ctx.lineTo(rx + 14, baseY); ctx.closePath(); ctx.fill();
        // Stacked rocket stages
        const colors = ['#38BDF8', '#34D399', '#FBBF24'];
        let curY = baseY;
        const hTot = 178;
        for (let s = p.stg - 1; s >= 0; s--) {
          const sh = hTot / p.stg;
          ctx.fillStyle = colors[s] + '30'; ctx.strokeStyle = colors[s]; ctx.lineWidth = 2.2;
          ctx.fillRect(rx - 20, curY - sh, 40, sh - 3); ctx.strokeRect(rx - 20, curY - sh, 40, sh - 3);
          ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace';
          ctx.fillText(`STG ${p.stg - s}`, rx, curY - sh / 2 + 3);
          curY -= sh;
        }
        // Payload fairing nose cone
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(rx - 20, curY); ctx.quadraticCurveTo(rx, curY - 42, rx + 20, curY); ctx.closePath(); ctx.fill();
        gfx.drawGaugeBox(ctx, `MISSION REACH: ${r.dvKm >= 13 ? 'MOON / MARS' : (r.orbit ? 'LOW EARTH ORBIT' : 'SUB-ORBITAL')}`, `Payload ${p.pay}t / Liftoff ${Math.round(r.liftoffMass)}t (${((p.pay / r.liftoffMass) * 100).toFixed(1)}%)`, r.dvKm / 14, r.orbit ? '#34D399' : '#FB7185', 316);
      },
      theory: [
        { kicker: 'Why Every Orbital Rocket Drops Empty Stages', title: 'Beating the Exponential Mass Trap', body: 'To reach Low Earth Orbit requires ~9.3 km/s of &Delta;V (7.8 km/s orbital speed + 1.5 km/s gravity/drag loss). Carrying dead empty first-stage tanks all the way to orbit makes single-stage-to-orbit (SSTO) nearly impossible with chemical propellants!' },
        { kicker: 'Governing Physics', title: 'Tsiolkovsky\'s Logarithmic Law', body: 'Exhaust velocity <em>V<sub>e</sub> = I<sub>sp</sub>g<sub>0</sub></em> multiplies <em>ln(m<sub>0</sub>/m<sub>f</sub>)</em>. Cryogenic LH2/LOX (ISRO CE-20, 440s) excels on upper stages where every kilogram saved multiplies lower-stage mass!' },
        { kicker: 'Launch Vehicle Rule', title: 'Typical Payload Fraction Is Just 2–4%', body: 'Over 88–92% of a rocket sitting on the launchpad is pure propellant—payload is typically just 2–4% of liftoff mass!' }
      ]
    },

    /* AE17 */
    {
      id: 'ae17', pill: 'Hohmann Orbit', tag: 'Orbital Mechanics', appTag: 'Satellite Transfer Orbits & Kepler Laws',
      title: 'Hohmann Orbital Transfer & Kepler Velocity Lab',
      short: 'Transfer a satellite from Low Earth Orbit (LEO) to Geostationary Orbit (GEO)! Watch live two-burn ΔV₁ & ΔV₂ impulses along the elliptical transfer path.',
      subtitle: 'Compute circular orbital speed, exact Hohmann transfer ΔV burns, transfer flight time, and propellant mass needed around Earth, Moon, or Mars.',
      appLabel: 'Live Orbital Transfer Animation', schLabel: 'Vis-Viva Velocity & Energy Diagram',
      legend: [['ΔV₁', 'Perigee Injection Burn'], ['ΔV₂', 'Apogee Circularization Burn'], ['T_tr', 'Half-Ellipse Flight Time']],
      formula: 'v = &radic;(&mu;(2/r &minus; 1/a)) &nbsp;|&nbsp; &Delta;V<sub>tot</sub> = &Delta;V<sub>1</sub> + &Delta;V<sub>2</sub>',
      theoryHint: 'ISRO Chandrayaan / Mangalyaan Transfers · GEO Telecom Satellites · Vis-Viva Law',
      params: [
        { k: 'h1', sym: 'h₁', label: 'Parking Orbit Alt (h₁)', min: 200, max: 2000, step: 50, def: 400, unit: 'km' },
        { k: 'h2', sym: 'h₂', label: 'Target Orbit Alt (h₂)', min: 1000, max: 35786, step: 500, def: 20000, unit: 'km' },
        { k: 'isp', sym: 'I_sp', label: 'Thruster I_sp', min: 220, max: 450, step: 10, def: 320, unit: 's' },
        { k: 'm', sym: 'm_sat', label: 'Dry Satellite Mass', min: 200, max: 4000, step: 100, def: 1200, unit: 'kg' },
        { k: 'body', sym: 'Body', label: 'Central Body (1=Earth, 2=Mars)', min: 1, max: 2, step: 1, def: 1, unit: '', fmt: v => v === 1 ? 'Earth' : 'Mars' }
      ],
      presets: [
        { name: 'LEO → GEO (35,786 km)', vals: { h1: 400, h2: 35786, isp: 320, m: 1500, body: 1 } },
        { name: 'ISS → GPS Orbit (20,200 km)', vals: { h1: 400, h2: 20200, isp: 320, m: 1200, body: 1 } },
        { name: 'Mars High Orbit', vals: { h1: 300, h2: 17000, isp: 310, m: 900, body: 2 } }
      ],
      compute(p, t) {
        const mu = p.body === 1 ? 398600.4 : 42828.3; // km^3/s^2
        const Rp = p.body === 1 ? 6371 : 3389.5;
        const r1 = Rp + p.h1, r2 = Rp + Math.max(p.h1 + 200, p.h2);
        const a = 0.5 * (r1 + r2);
        const v1 = Math.sqrt(mu / r1), v2 = Math.sqrt(mu / r2);
        const vp = Math.sqrt(mu * (2 / r1 - 1 / a)), va = Math.sqrt(mu * (2 / r2 - 1 / a));
        const dv1 = vp - v1, dv2 = v2 - va, dvTot = dv1 + dv2;
        const tHrs = (Math.PI * Math.sqrt(Math.pow(a, 3) / mu)) / 3600;
        const mProp = p.m * (Math.exp((dvTot * 1000) / (p.isp * 9.81)) - 1);
        return {
          r1, r2, a, v1, v2, vp, va, dv1, dv2, dvTot, tHrs, mProp, Rp,
          status: `✓ Hohmann Transfer: ΔV = ${dvTot.toFixed(2)} km/s (${tHrs.toFixed(1)} hrs)`,
          tone: 'good',
          metrics: [
            ['Burn 1 (ΔV₁)', dv1.toFixed(2) + ' km/s'],
            ['Burn 2 (ΔV₂)', dv2.toFixed(2) + ' km/s'],
            ['Transfer Time', tHrs.toFixed(2) + ' hrs'],
            ['Fuel Needed', Math.round(mProp) + ' kg']
          ],
          liveEq: `v₁=${v1.toFixed(2)} → v_p=${vp.toFixed(2)} km/s | Total ΔV=${dvTot.toFixed(2)} km/s | Fuel=${Math.round(mProp)} kg`,
          insight: `<strong>Minimum-Energy Orbit Raising:</strong> Firing <strong>+${dv1.toFixed(2)} km/s</strong> at perigee coasts the satellite effortlessly up to apogee in <strong>${tHrs.toFixed(1)} hrs</strong>, where a second <strong>+${dv2.toFixed(2)} km/s</strong> burn circularizes the target orbit!`,
          topPlot: {
            title: 'TOTAL HOHMANN ΔV (km/s) vs TARGET ORBIT ALTITUDE',
            xMin: 1000, xMax: 36000, yMin: 0, yMax: 5.0, xLabel: 'Target Altitude h₂ (km)', yLabel: 'ΔV (km/s)',
            curves: [{
              label: 'Total ΔV', color: '#38BDF8',
              pts: sample(1000, 36000, 60, h => {
                const rr2 = Rp + h, aa = 0.5 * (r1 + rr2);
                return Math.min(5, (Math.sqrt(mu * (2 / r1 - 1 / aa)) - v1) + (Math.sqrt(mu / rr2) - Math.sqrt(mu * (2 / rr2 - 1 / aa))));
              })
            }],
            dot: { x: Math.min(36000, p.h2), y: Math.min(5, dvTot), color: '#34D399', label: `${dvTot.toFixed(2)} km/s` }
          },
          scope: {
            title: 'LIVE TRANSFER ORBIT SPEED v(t) (km/s — Vis-Viva)', yLabel: 'km/s', yMax: 12, unit: '',
            a: (() => { const ang = (t * 0.9) % Math.PI; const e = (r2 - r1) / (r2 + r1); const rr = (a * (1 - e * e)) / (1 + e * Math.cos(ang)); return Math.sqrt(mu * (2 / rr - 1 / a)); })(),
            b: v1, aLbl: 'Sat Speed', bLbl: 'LEO v₁', aCol: '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`HOHMANN TRANSFER (${p.body === 1 ? 'EARTH' : 'MARS'})`, 150, 22);
        const cx = 150, cy = 176, rIn = 34, rOut = 48 + (p.h2 / 36000) * 62;
        // Planet
        ctx.fillStyle = p.body === 1 ? '#1D4ED8' : '#C2410C';
        ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
        // Parking & target circles
        ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(52,211,153,0.5)';
        ctx.beginPath(); ctx.arc(cx, cy, rOut, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        // Elliptical Hohmann transfer arc (left perigee to right apogee)
        const rxE = (rIn + rOut) / 2, ryE = Math.sqrt(rIn * rOut), exC = cx + (rOut - rIn) / 2;
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(exC, cy, rxE, ryE, 0, Math.PI, Math.PI * 2); ctx.stroke();
        // Moving satellite along transfer ellipse!
        const ang = Math.PI + ((t * 0.85) % Math.PI);
        const sx = exC + Math.cos(ang) * rxE, sy = cy + Math.sin(ang) * ryE;
        ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2; ctx.stroke();
        gfx.drawGaugeBox(ctx, `ΔV₁ = ${r.dv1.toFixed(2)} + ΔV₂ = ${r.dv2.toFixed(2)} = ${r.dvTot.toFixed(2)} km/s`, `Coasting Time ${r.tHrs.toFixed(1)} hrs | Fuel ${Math.round(r.mProp)} kg`, r.dvTot / 4.5, '#FBBF24', 316);
      },
      theory: [
        { kicker: 'How Every Telecom Satellite Reaches GEO', title: 'ISRO GTO Launches & Apogee Kick Motors', body: 'Rockets inject telecom satellites into an elliptical Geostationary Transfer Orbit (GTO, 400 × 35,786 km). The satellite then fires its onboard Apogee Engine (+1.48 km/s) right at apogee to circularize over the equator!' },
        { kicker: 'Governing Physics', title: 'The Oberth Effect & Vis-Viva Energy', body: 'Burning propellant at high speed near perigee extracts maximum kinetic energy per kilogram of fuel (<strong>Oberth Effect</strong>)—the exact strategy used by ISRO\'s Chandrayaan and Mangalyaan missions!' },
        { kicker: 'Orbital Mechanics Rule', title: 'Higher Orbits Are Slower!', body: 'At 400 km LEO a satellite races at <strong>7.67 km/s</strong> (92 min orbit), whereas at 35,786 km GEO it cruises peacefully at <strong>3.07 km/s</strong> (24 hr orbit matching Earth\'s spin)!' }
      ]
    },

    /* AE18 */
    {
      id: 'ae18', pill: 'Wing Box Torsion', tag: 'Aircraft Structures', appTag: 'Bredt–Batho Thin-Walled Wing Torque Box',
      title: 'Thin-Walled Wing Box Torsion (Bredt–Batho) Lab',
      short: 'Twist a hollow thin-walled aircraft wing torque box! Compute closed-cell shear flow (q = T/2A_m), skin shear stress, and torsional twist rate live.',
      subtitle: 'See why hollow closed wing boxes are 100× stiffer in torsion than open C-channels—and why wing skin thickness & enclosed area A_m govern torsional rigidity.',
      appLabel: 'Hollow Wing Torque Box Cell', schLabel: 'Bredt–Batho Shear Flow Schematic',
      legend: [['q = T/2A_m', 'Constant Shear Flow (N/m)'], ['τ = q/t', 'Wing Skin Shear Stress'], ['θ/L', 'Twist Rate (°/m)']],
      formula: 'q = T / (2A<sub>m</sub>) &nbsp;|&nbsp; &tau; = T / (2A<sub>m</sub>t) &nbsp;|&nbsp; &theta;&prime; = T&middot;p / (4A<sub>m</sub>&sup2;Gt)',
      theoryHint: 'Closed-Cell Wing Spars · Riveted Aluminum Skins · Torsional Stiffness J',
      params: [
        { k: 'T', sym: 'T', label: 'Applied Wing Torque (T)', min: 5, max: 120, step: 5, def: 45, unit: 'kN·m' },
        { k: 'b', sym: 'b', label: 'Torque Box Width (b)', min: 0.3, max: 1.4, step: 0.05, def: 0.75, unit: 'm' },
        { k: 'h', sym: 'h', label: 'Spar Height (h)', min: 0.12, max: 0.50, step: 0.02, def: 0.24, unit: 'm' },
        { k: 't', sym: 't', label: 'Skin Thickness (t)', min: 1.0, max: 8.0, step: 0.5, def: 3.0, unit: 'mm' },
        { k: 'G', sym: 'G', label: 'Shear Modulus (G — Al=26 GPa)', min: 15, max: 80, step: 5, def: 26, unit: 'GPa' }
      ],
      presets: [
        { name: 'Aluminum Airliner Wing', vals: { T: 45, b: 0.75, h: 0.24, t: 3.0, G: 26 } },
        { name: 'Thin Fighter Wing (High τ)', vals: { T: 65, b: 0.65, h: 0.14, t: 2.5, G: 44 }, warn: true },
        { name: 'Thick Carbon Box', vals: { T: 60, b: 0.90, h: 0.30, t: 4.5, G: 35 } }
      ],
      compute(p, t) {
        const Am = p.b * p.h, perim = 2 * (p.b + p.h), tM = p.t / 1000;
        const qFlow = (p.T * 1000) / (2 * Am);
        const tauMpa = (qFlow / tM) / 1e6;
        const J = (4 * Am * Am * tM) / perim;
        const twistDegM = ((p.T * 1000) / (p.G * 1e9 * J)) * (180 / Math.PI);
        const fos = 160 / Math.max(1, tauMpa);
        return {
          Am, qFlow, tauMpa, J, twistDegM, fos,
          status: fos < 1.2 ? `⚠ Skin Shear Buckling Risk (${tauMpa.toFixed(0)} MPa!)` : `✓ Safe Wing Box (FoS = ${fos.toFixed(2)})`,
          tone: fos < 1.2 ? 'warn' : 'good',
          metrics: [
            ['Shear Stress τ', tauMpa.toFixed(1) + ' MPa'],
            ['Shear Flow (q)', (qFlow / 1000).toFixed(1) + ' kN/m'],
            ['Twist Rate θ\'', twistDegM.toFixed(2) + ' °/m'],
            ['Safety Factor', fos.toFixed(2)]
          ],
          liveEq: `A_m=${Am.toFixed(3)} m² | q=${(qFlow/1000).toFixed(1)} kN/m → τ=${tauMpa.toFixed(1)} MPa | θ'=${twistDegM.toFixed(2)} °/m`,
          insight: `<strong>Enclosed Area A<sub>m</sub> Rules Torsion:</strong> Torsional stiffness J = 4A<sub>m</sub>&sup2;t/p scales with <strong>A<sub>m</sub>&sup2;</strong>! Doubling wing thickness h cuts wing twist by 4&times;—that's why thin supersonic wings fight severe aeroelastic twist!`,
          topPlot: {
            title: 'SKIN SHEAR STRESS τ (MPa) vs SKIN THICKNESS t (mm)',
            xMin: 1, xMax: 8, yMin: 0, yMax: 250, xLabel: 'Skin Thickness t (mm)', yLabel: 'τ (MPa)',
            shade: { y1: 160, y2: 250, color: 'rgba(244, 63, 94, 0.12)' },
            curves: [{ label: 'Shear Stress τ', color: '#38BDF8', pts: sample(1, 8, 50, tm => Math.min(250, (qFlow / (tm / 1000)) / 1e6)) }],
            dot: { x: p.t, y: Math.min(250, tauMpa), color: fos < 1.2 ? '#FB7185' : '#34D399', label: `${tauMpa.toFixed(1)} MPa` }
          },
          botPlot: {
            title: 'TORSIONAL TWIST RATE (°/m) vs SPAR HEIGHT h (m)',
            xMin: 0.12, xMax: 0.50, yMin: 0, yMax: 5.0, xLabel: 'Spar Height h (m)', yLabel: 'θ\' (°/m)',
            curves: [{ label: 'Twist Rate', color: '#FBBF24', pts: sample(0.12, 0.50, 50, hh => { const a = p.b * hh, jj = (4 * a * a * tM) / (2 * (p.b + hh)); return Math.min(5, ((p.T * 1000) / (p.G * 1e9 * jj)) * (180 / Math.PI)); }) }],
            dot: { x: p.h, y: Math.min(5, twistDegM), color: '#FBBF24', label: `${twistDegM.toFixed(2)}°/m` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('CLOSED WING BOX CELL (BREDT–BATHO)', 150, 22);
        const cx = 150, cy = 176, bw = 80 + p.b * 82, bh = 38 + p.h * 150;
        const twistOsc = Math.sin(t * 2.5) * Math.min(0.24, r.twistDegM * 0.08);
        const col = r.fos < 1.2 ? '#FB7185' : '#38BDF8';
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(twistOsc);
        ctx.fillStyle = col + '18'; ctx.strokeStyle = col; ctx.lineWidth = 2.5 + p.t * 0.7;
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
        // Circulating shear flow arrows around closed perimeter
        gfx.drawArrow(ctx, -bw * 0.3, -bh / 2, bw * 0.3, -bh / 2, '#FBBF24', 2.4);
        gfx.drawArrow(ctx, bw * 0.3, bh / 2, -bw * 0.3, bh / 2, '#FBBF24', 2.4);
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(`A_m = ${r.Am.toFixed(3)} m²`, 0, 4);
        ctx.restore();
        gfx.drawGaugeBox(ctx, `SKIN SHEAR STRESS = ${r.tauMpa.toFixed(1)} MPa (ALLOW 160)`, `Twist Rate ${r.twistDegM.toFixed(2)} °/m | FoS = ${r.fos.toFixed(2)}`, r.tauMpa / 180, col, 316);
      },
      theory: [
        { kicker: 'Why Aircraft Wings Are Hollow Closed Boxes', title: '100× More Torsional Stiffness Than Open Slotted Beams', body: 'Cutting even a tiny lengthwise slit into a closed thin-walled wing box drops its torsional stiffness by over 100&times;! Every modern aircraft wing builds a sealed two-spar <strong>torque box</strong> (which doubles as the integral fuel tank!).' },
        { kicker: 'Governing Physics', title: 'Bredt–Batho Constant Shear Flow', body: 'In a single closed cell, shear flow <em>q = &tau;t = T/(2A<sub>m</sub>)</em> stays constant around the entire perimeter—meaning the thinnest wall segment always experiences the highest shear stress!' },
        { kicker: 'Structural Rule', title: 'Preventing Skin Shear Buckling', body: 'Thin aluminum wing skins buckle in diagonal tension-field wrinkles long before material yield—requiring closely spaced internal wing ribs and stringers.' }
      ]
    },

    /* AE19 */
    {
      id: 'ae19', pill: 'Wing Flutter', tag: 'Aeroelasticity', appTag: 'Aeroelastic Flutter & Torsional Divergence',
      title: 'Aircraft Wing Flutter & Divergence Speed Lab',
      short: 'Push airspeed toward the aeroelastic Flutter boundary (V_F)! Watch bending and torsion frequencies coalesce until aerodynamic energy feeds explosive self-excited oscillation.',
      subtitle: 'Tune wing torsional stiffness, bending stiffness, and CG–Elastic Axis offset to keep Flutter Speed (V_F) safely 15% above Dive Speed (V_D).',
      appLabel: 'Aeroelastic Wing Pitch–Plunge Rig', schLabel: 'V–g & V–ω Flutter Coalescence',
      legend: [['V_F', 'Critical Flutter Speed'], ['V_D', 'Torsional Divergence Speed'], ['x_α', 'CG Aft of Elastic Axis']],
      formula: 'V<sub>div</sub> = &radic;(2K<sub>&theta;</sub> / &rho;e&middot;S&middot;c&middot;C<sub>L&alpha;</sub>) &nbsp;|&nbsp; V<sub>F</sub> &lt; V<sub>div</sub> (Coupled)',
      theoryHint: 'FAR 25 1.15×V_D Flutter Margin · Mass Balancing Ailerons · Tacoma / Wing Flutter',
      params: [
        { k: 'V', sym: 'V', label: 'Airspeed (V)', min: 40, max: 280, step: 5, def: 130, unit: 'm/s' },
        { k: 'kt', sym: 'K_θ', label: 'Torsional Stiffness (K_θ)', min: 20, max: 140, step: 5, def: 70, unit: 'kN·m/rad' },
        { k: 'xa', sym: 'x_α', label: 'CG Aft of Elastic Axis (%c)', min: 0, max: 18, step: 1, def: 7, unit: '%c' },
        { k: 'z', sym: 'ζ_s', label: 'Structural Damping (ζ_s)', min: 0.01, max: 0.08, step: 0.005, def: 0.025, unit: '' },
        { k: 'h', sym: 'h', label: 'Altitude (h)', min: 0, max: 12, step: 1, def: 2, unit: 'km' }
      ],
      presets: [
        { name: 'Safe Sub-Flutter Cruise', vals: { V: 120, kt: 75, xa: 6, z: 0.03, h: 3 } },
        { name: 'Mass-Balanced High V_F', vals: { V: 190, kt: 95, xa: 1, z: 0.03, h: 4 } },
        { name: 'Violent Wing Flutter!', vals: { V: 215, kt: 55, xa: 12, z: 0.015, h: 0 }, warn: true }
      ],
      compute(p, t) {
        const at = isa(p.h);
        const vDiv = Math.sqrt((2 * p.kt * 1000) / (at.rho * 0.25 * 2.2 * 1.4 * 5.2));
        const vFlut = vDiv * (0.94 - 0.022 * p.xa) * (1 + p.z * 2.0);
        const ratio = p.V / vFlut;
        const gEff = ratio < 1 ? -(p.z + 0.06 * (1 - ratio * ratio)) : 0.14 * (ratio - 1);
        const flutter = p.V >= vFlut;
        return {
          vDiv, vFlut, ratio, gEff, flutter,
          status: flutter ? `⚠ FLUTTER INSTABILITY! (V > V_F = ${Math.round(vFlut)} m/s)` : `✓ Flutter Margin +${(((vFlut - p.V) / p.V) * 100).toFixed(0)}%`,
          tone: flutter ? 'warn' : (ratio > 0.85 ? 'amber' : 'good'),
          metrics: [
            ['Flutter Speed V_F', Math.round(vFlut) + ' m/s'],
            ['Divergence V_div', Math.round(vDiv) + ' m/s'],
            ['Aero Damping g', (gEff * 100).toFixed(1) + '%'],
            ['Speed Ratio V/V_F', ratio.toFixed(2)]
          ],
          liveEq: `V=${p.V} vs V_F=${Math.round(vFlut)} m/s (V_div=${Math.round(vDiv)}) | Net Damping g = ${(gEff*100).toFixed(1)}%`,
          insight: flutter
            ? `<strong>Explosive Aeroelastic Flutter!</strong> Above V<sub>F</sub> (${Math.round(vFlut)} m/s), bending and torsion frequencies coalesce and negative damping (g &gt; 0) pumps airflow energy into the wing every cycle! Shift CG forward (lower x<sub>&alpha;</sub>) or stiffen K<sub>&theta;</sub>!`
            : `<strong>Mass-Balancing Protects Wings:</strong> Moving CG closer to the Elastic Axis (lower x<sub>&alpha;</sub>) decouples bending from torsion, boosting Flutter Speed to <strong>${Math.round(vFlut)} m/s</strong>!`,
          topPlot: {
            title: 'V–g FLUTTER DAMPING DIAGRAM (CROSSING g = 0 → FLUTTER!)',
            xMin: 40, xMax: 280, yMin: -0.12, yMax: 0.12, xLabel: 'Airspeed V (m/s)', yLabel: 'Damping g',
            shade: { y1: 0, y2: 0.12, color: 'rgba(244, 63, 94, 0.14)' },
            curves: [{ label: 'Aero Damping g(V)', color: '#38BDF8', pts: sample(40, 280, 60, v => { const rr = v / vFlut; return Math.max(-0.12, Math.min(0.12, rr < 1 ? -(p.z + 0.06 * (1 - rr * rr)) : 0.14 * (rr - 1))); }) }],
            dot: { x: p.V, y: Math.max(-0.12, Math.min(0.12, gEff)), color: flutter ? '#FB7185' : '#34D399', label: `V_F=${Math.round(vFlut)}` }
          },
          scope: {
            title: 'LIVE WINGTIP FLUTTER SENSOR — Pitch θ(t) vs Plunge h(t)', yLabel: 'Amp', yMax: 30, unit: '',
            a: (flutter ? 26 : 12 * Math.exp(-0.35 * (t % 4))) * Math.sin(t * (flutter ? 9 : 5)),
            b: (flutter ? 22 : 9 * Math.exp(-0.35 * (t % 4))) * Math.sin(t * (flutter ? 9 : 5) - 1.1),
            aLbl: 'Twist θ', bLbl: 'Bend h', aCol: flutter ? '#FB7185' : '#38BDF8', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('2-DOF AEROELASTIC FLUTTER SECTION', 150, 22);
        const amp = r.flutter ? 1.0 : Math.max(0.08, 0.6 * Math.exp(-0.5 * (t % 4)));
        const plunge = Math.sin(t * (r.flutter ? 9 : 5)) * amp * 34;
        const twist = Math.sin(t * (r.flutter ? 9 : 5) - 1.0) * amp * 20;
        const cy = 182 + plunge;
        gfx.drawSpring(ctx, 130, 56, cy - 12, 6, 9, '#34D399');
        gfx.drawFlowParticles(ctx, 18, 282, [110, 182, 244], t, 0.3 + p.V / 220, 'rgba(56,189,248,0.45)');
        gfx.drawAirfoil(ctx, 150, cy, 146, twist, 0.03, r.flutter ? '#FB7185' : '#38BDF8');
        gfx.drawGaugeBox(ctx, `FLUTTER SPEED V_F = ${Math.round(r.vFlut)} m/s`, `Airspeed V = ${p.V} m/s (${(r.ratio * 100).toFixed(0)}% of V_F)`, r.ratio, r.flutter ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Flight-Test Engineers Fire Wingtip Impulse Thrusters', title: 'Flutter Clearance Testing (FAR 25.629)', body: 'Every new aircraft must prove flutter-free stability up to <strong>1.15 &times; Dive Speed (V<sub>D</sub>)</strong>—verified by exciting wing modes in flight and plotting damping <em>g</em> vs speed on real-time telemetry!' },
        { kicker: 'Governing Physics', title: 'Bending–Torsion Coalescence', body: 'As airspeed rises, aerodynamic pitching stiffness lowers the torsion frequency until it merges with wing bending—creating a 90&deg; phase shift that extracts energy straight from the airstream!' },
        { kicker: 'Design Cure', title: 'Lead Mass-Balance Weights Ahead of Hinge Line', body: 'Adding lead weights inside leading edges of wings and control surfaces shifts CG forward onto the Elastic Axis (<em>x<sub>&alpha;</sub> &rarr; 0</em>), boosting flutter speed dramatically!' }
      ]
    },

    /* AE20 */
    {
      id: 'ae20', pill: 'Propeller BEM', tag: 'Propeller Aerodynamics', appTag: 'Advance Ratio J & Constant-Speed Pitch',
      title: 'Propeller Blade Element Efficiency & Advance Ratio Lab',
      short: 'Vary aircraft speed, RPM, and variable blade pitch (β)! Map Thrust Coeff (C_T), Power Coeff (C_P), and Propulsive Efficiency η_p(J) across Advance Ratio J.',
      subtitle: 'Discover why fixed-pitch propellers lose efficiency at high cruise speed—and why constant-speed variable-pitch propellers dominate turboprops!',
      appLabel: 'Spinning Variable-Pitch Propeller', schLabel: 'Blade Velocity Triangle Schematic',
      legend: [['J = V/nD', 'Advance Ratio'], ['β', 'Blade Pitch Angle (75%R)'], ['η_p', 'Propeller Efficiency']],
      formula: 'J = V / (nD) &nbsp;|&nbsp; &eta;<sub>p</sub> = J&middot;(C<sub>T</sub> / C<sub>P</sub>)',
      theoryHint: 'ATR-72 / C-130 Variable-Pitch Props · Static Thrust vs Cruise · Helical Tip Mach',
      params: [
        { k: 'V', sym: 'V', label: 'Forward Airspeed (V)', min: 5, max: 160, step: 5, def: 75, unit: 'm/s' },
        { k: 'N', sym: 'N', label: 'Propeller Speed (RPM)', min: 1000, max: 2800, step: 50, def: 1900, unit: 'RPM' },
        { k: 'beta', sym: 'β', label: 'Blade Pitch Angle (β)', min: 15, max: 48, step: 1, def: 28, unit: '°' },
        { k: 'D', sym: 'D', label: 'Propeller Diameter (D)', min: 1.4, max: 3.8, step: 0.1, def: 2.4, unit: 'm' },
        { k: 'h', sym: 'h', label: 'Altitude (h)', min: 0, max: 8, step: 1, def: 2, unit: 'km' }
      ],
      presets: [
        { name: 'Fine Pitch Climb (β=20°)', vals: { V: 45, N: 2400, beta: 20, D: 2.4, h: 1 } },
        { name: 'Coarse Pitch Cruise (β=34°)', vals: { V: 115, N: 1800, beta: 34, D: 2.4, h: 5 } },
        { name: 'Windmilling Overspeed!', vals: { V: 145, N: 2200, beta: 18, D: 2.4, h: 2 }, warn: true }
      ],
      compute(p, t) {
        const evalProp = (J, beta) => {
          const jZero = 0.75 * Math.PI * Math.tan((beta * Math.PI) / 180);
          const ct = Math.max(-0.02, 0.11 * (1 - Math.pow(J / Math.max(0.4, jZero), 1.65)));
          const cp = Math.max(0.012, 0.018 + ct * (J * 0.96 + 0.18));
          const eta = ct > 0 ? Math.min(0.89, (J * ct) / cp) : 0;
          return { ct, cp, eta, jZero };
        };
        const at = isa(p.h), n = p.N / 60;
        const J = p.V / (n * p.D);
        const res = evalProp(J, p.beta);
        const T = res.ct * at.rho * n * n * Math.pow(p.D, 4);
        const P = res.cp * at.rho * Math.pow(n, 3) * Math.pow(p.D, 5);
        const tipM = Math.hypot(p.V, Math.PI * n * p.D) / at.a;
        const windmilling = res.ct <= 0;
        return {
          J, ...res, T, P, tipM, windmilling,
          status: windmilling ? '⚠ Windmilling Drag! Increase Blade Pitch β!' : (tipM > 0.90 ? `⚡ High Tip Mach (M_tip=${tipM.toFixed(2)})` : `✓ Peak Prop Efficiency η = ${(res.eta * 100).toFixed(0)}%`),
          tone: windmilling ? 'warn' : (res.eta > 0.78 ? 'good' : 'blue'),
          metrics: [
            ['Advance Ratio J', J.toFixed(2)],
            ['Efficiency (η_p)', (res.eta * 100).toFixed(1) + '%'],
            ['Prop Thrust (T)', (T / 1000).toFixed(2) + ' kN'],
            ['Helical Tip Mach', 'M ' + tipM.toFixed(2)]
          ],
          liveEq: `J=${J.toFixed(2)} | C_T=${res.ct.toFixed(3)}, C_P=${res.cp.toFixed(3)} → η_p=${(res.eta*100).toFixed(1)}% | T=${(T/1000).toFixed(2)} kN`,
          insight: windmilling
            ? `<strong>Propeller Windmilling!</strong> Advance ratio J (${J.toFixed(2)}) passed zero-thrust pitch (${res.jZero.toFixed(2)})—blades are creating braking drag instead of thrust! Coarsen <strong>Blade Pitch &beta;</strong>!`
            : `<strong>Variable-Pitch Advantage:</strong> Matching blade pitch (${p.beta}&deg;) to Advance Ratio J = ${J.toFixed(2)} achieves <strong>${(res.eta * 100).toFixed(1)}%</strong> propulsive efficiency with <strong>${(T / 1000).toFixed(2)} kN</strong> thrust!`,
          topPlot: {
            title: 'PROPELLER EFFICIENCY η_p(J) — FINE vs COARSE PITCH',
            xMin: 0, xMax: 2.6, yMin: 0, yMax: 100, xLabel: 'Advance Ratio J = V / (nD)', yLabel: 'η_p (%)',
            curves: [
              { label: 'Fine β=20°', color: '#64748B', dashed: true, pts: sample(0.05, 2.5, 60, j => evalProp(j, 20).eta * 100) },
              { label: `Active β=${p.beta}°`, color: '#34D399', pts: sample(0.05, 2.5, 60, j => evalProp(j, p.beta).eta * 100) }
            ],
            dot: { x: Math.min(2.5, J), y: res.eta * 100, color: windmilling ? '#FB7185' : '#34D399', label: `η=${(res.eta * 100).toFixed(0)}%` }
          },
          botPlot: {
            title: 'THRUST COEFFICIENT C_T(J) vs ADVANCE RATIO',
            xMin: 0, xMax: 2.6, yMin: 0, yMax: 0.14, xLabel: 'Advance Ratio (J)', yLabel: 'C_T',
            curves: [{ label: 'C_T(J)', color: '#38BDF8', pts: sample(0, 2.5, 50, j => Math.max(0, evalProp(j, p.beta).ct)) }],
            dot: { x: Math.min(2.5, J), y: Math.max(0, res.ct), color: '#38BDF8', label: `C_T=${res.ct.toFixed(3)}` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`VARIABLE-PITCH PROPELLER (β = ${p.beta}°)`, 150, 22);
        const cx = 150, cy = 176, rad = 52 + p.D * 14;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (1.2 + p.N / 900));
        for (let b = 0; b < 4; b++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = r.windmilling ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.32)';
          ctx.strokeStyle = r.windmilling ? '#FB7185' : '#38BDF8'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, -rad / 2, 7 + (p.beta / 48) * 6, rad / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        gfx.drawGaugeBox(ctx, `THRUST = ${(r.T / 1000).toFixed(2)} kN | POWER = ${(r.P / 1000).toFixed(0)} kW`, `J = ${r.J.toFixed(2)} | Tip Mach = ${r.tipM.toFixed(2)} | η = ${(r.eta * 100).toFixed(0)}%`, r.eta, r.windmilling ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Turboprops Beat Jets Below 650 km/h', title: 'Constant-Speed Governors & Blade Twist', body: 'Just like a car gearbox shifts gears as speed rises, a constant-speed propeller twists blades from fine pitch (20&deg; climb) to coarse pitch (40&deg; cruise) so efficiency stays at <strong>85–88%</strong> across the entire flight!' },
        { kicker: 'Governing Physics', title: 'Helical Tip Mach Limit', body: 'Blade tips trace a helix combining forward airspeed <em>V</em> and rotational speed <em>&pi;nD</em>. Once tip Mach exceeds ~0.90, shock waves form on blade tips—causing brutal noise and drag!' },
        { kicker: 'Design Rule', title: 'Why Blades Are Twisted Root-to-Tip', body: 'Because tangential speed <em>&omega;r</em> grows linearly with radius, propeller blades are pitched steeply near the hub and flatter at the tips to maintain uniform angle of attack along the entire blade!' }
      ]
    }
  ];

  window.registerCoreLabs('aero', AERO_LABS);
})();
