/* ============================================================================
 * 20 CORE MECHANICAL ENGINEERING EXPERIMENTS (ME01 - ME20)
 * Solid Mechanics, Machine Design, Mechanisms, Thermodynamics, Heat Transfer
 * & Fluid Mechanics — 5 tunable parameters each, custom animated rigs, live
 * calibrated plots & synchronized scopes, and 3-card industry dossiers.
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

  const MECH_LABS = [
    /* ME01 */
    {
      id: 'me01', pill: 'Beam SFD & BMD', tag: 'Solid Mechanics', appTag: 'Bridge Girder Bending, SFD/BMD & Deflection',
      title: 'Beam Bending: Live SFD, BMD, Stress & Deflection Lab',
      short: 'Combine a moving point load (P) with uniform distributed load (w) across a steel girder! Inspect exact SFD, BMD, bending stress σ = My/I, and max deflection δ.',
      subtitle: 'Tune span, load position, distributed load, and beam depth (h) to witness why doubling beam height cuts bending stress 4× and deflection 8×!',
      appLabel: 'Deflecting Bridge Girder', schLabel: 'Reactions & Bending Stress Schematic',
      legend: [['SFD V(x)', 'Internal Shear Force'], ['BMD M(x)', 'Bending Moment (kN·m)'], ['σ = My/I', 'Max Fiber Bending Stress']],
      formula: '&sigma;<sub>max</sub> = M<sub>max</sub>(h/2) / (bh<sup>3</sup>/12) &nbsp;|&nbsp; &delta;<sub>max</sub> &prop; PL<sup>3</sup>/(48EI)',
      theoryHint: 'Steel Bridges · Crane Girders · Why I-Beams Put Flanges Far From Neutral Axis',
      params: [
        { k: 'P', sym: 'P', label: 'Point Load (P)', min: 10, max: 150, step: 5, def: 60, unit: 'kN' },
        { k: 'a', sym: 'a/L', label: 'Load Position (a / L)', min: 0.15, max: 0.85, step: 0.05, def: 0.50, unit: 'L' },
        { k: 'w', sym: 'w', label: 'Uniform Dist. Load (w)', min: 0, max: 30, step: 2, def: 8, unit: 'kN/m' },
        { k: 'L', sym: 'L', label: 'Beam Span (L)', min: 2, max: 10, step: 0.5, def: 6.0, unit: 'm' },
        { k: 'h', sym: 'h', label: 'Beam Depth (h, b=0.12m)', min: 150, max: 450, step: 10, def: 280, unit: 'mm' }
      ],
      presets: [
        { name: 'Mid-Span Crane Girder', vals: { P: 60, a: 0.50, w: 8, L: 6.0, h: 280 } },
        { name: 'Shallow Beam Yield!', vals: { P: 110, a: 0.50, w: 12, L: 7.0, h: 190 }, warn: true },
        { name: 'Deep Stiff Girder (400mm)', vals: { P: 90, a: 0.40, w: 10, L: 6.0, h: 400 } }
      ],
      compute(p, t) {
        const aM = p.a * p.L, bM = p.L - aM;
        const RA = p.P * (1 - p.a) + 0.5 * p.w * p.L;
        const RB = p.P * p.a + 0.5 * p.w * p.L;
        const evalV = (x) => RA - p.w * x - (x > aM ? p.P : 0);
        const evalM = (x) => RA * x - 0.5 * p.w * x * x - (x > aM ? p.P * (x - aM) : 0);
        let mMax = 0, xMax = aM;
        for (let i = 0; i <= 100; i++) {
          const xx = (i / 100) * p.L, mm = evalM(xx);
          if (mm > mMax) { mMax = mm; xMax = xx; }
        }
        const bSec = 0.12, hSec = p.h / 1000, I = (bSec * Math.pow(hSec, 3)) / 12, E = 200e9;
        const sigMpa = ((mMax * 1000) * (hSec / 2)) / I / 1e6;
        const defMm = (((p.P * 1000 * Math.pow(p.L, 3)) / (48 * E * I)) * (4 * p.a * (1 - p.a)) + (5 * p.w * 1000 * Math.pow(p.L, 4)) / (384 * E * I)) * 1000;
        const fos = 250 / Math.max(1, sigMpa);
        return {
          RA, RB, evalV, evalM, mMax, xMax, sigMpa, defMm, fos,
          status: fos < 1.2 ? `⚠ BEAM YIELDING! (σ = ${sigMpa.toFixed(0)} MPa > 250 MPa)` : `✓ Safe Girder (FoS = ${fos.toFixed(2)}, δ = ${defMm.toFixed(1)} mm)`,
          tone: fos < 1.2 ? 'warn' : 'good',
          metrics: [
            ['Max Moment M', mMax.toFixed(1) + ' kN·m'],
            ['Bending σ_max', sigMpa.toFixed(1) + ' MPa'],
            ['Max Deflect δ', defMm.toFixed(2) + ' mm'],
            ['Safety (250MPa)', fos.toFixed(2)]
          ],
          liveEq: `R_A=${RA.toFixed(1)}, R_B=${RB.toFixed(1)} kN | M_max=${mMax.toFixed(1)} kN·m → σ=${sigMpa.toFixed(1)} MPa, δ=${defMm.toFixed(2)} mm`,
          insight: fos < 1.2
            ? `<strong>Yield Alert!</strong> Peak bending stress (${sigMpa.toFixed(0)} MPa) approaches 250 MPa structural steel yield! Increase <strong>Beam Depth h</strong>—stiffness scales as <strong>h<sup>3</sup></strong>!`
            : `<strong>Why Beams Are Tall &amp; Thin:</strong> Second moment of area I = bh<sup>3</sup>/12 scales with the <em>cube</em> of height h—increasing depth by just 25% slashes deflection in half!`,
          topPlot: {
            title: 'BENDING MOMENT DIAGRAM M(x) (kN·m) ALONG SPAN',
            xMin: 0, xMax: p.L, yMin: 0, yMax: Math.max(50, Math.ceil(mMax * 1.25 / 20) * 20), xLabel: 'Span Position x (m)', yLabel: 'M (kN·m)',
            curves: [{ label: 'BMD M(x)', color: '#FBBF24', pts: sample(0, p.L, 70, evalM) }],
            dot: { x: xMax, y: mMax, color: fos < 1.2 ? '#FB7185' : '#34D399', label: `M_max=${mMax.toFixed(1)}` }
          },
          botPlot: {
            title: 'SHEAR FORCE DIAGRAM V(x) (kN) — JUMP = POINT LOAD P',
            xMin: 0, xMax: p.L, yMin: -Math.max(40, Math.ceil(Math.max(RA, RB) * 1.2 / 20) * 20), yMax: Math.max(40, Math.ceil(Math.max(RA, RB) * 1.2 / 20) * 20),
            xLabel: 'Span Position x (m)', yLabel: 'Shear V (kN)',
            curves: [{ label: 'SFD V(x)', color: '#38BDF8', pts: sample(0, p.L, 90, evalV) }]
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`SIMPLY SUPPORTED BEAM (L = ${p.L} m)`, 150, 22);
        const x0 = 32, x1 = 268, y0 = 186, bow = Math.min(46, r.defMm * 2.4 + Math.sin(t * 2.5) * 1.5);
        const col = r.fos < 1.2 ? '#FB7185' : '#FBBF24';
        // Pin & roller supports
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.moveTo(x0, y0 + 6); ctx.lineTo(x0 - 12, y0 + 26); ctx.lineTo(x0 + 12, y0 + 26); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(x1, y0 + 16, 10, 0, Math.PI * 2); ctx.fill();
        // Deflected beam body
        ctx.strokeStyle = col; ctx.lineWidth = 6 + (p.h / 450) * 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + p.a * (x1 - x0), y0 + bow * 1.6, x1, y0); ctx.stroke();
        // Point load arrow P + UDL arrows w
        const px = x0 + p.a * (x1 - x0);
        gfx.drawArrow(ctx, px, 74, px, y0 - 12 + bow * 0.6, '#FB7185', 3.2);
        ctx.fillStyle = '#FB7185'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`P=${p.P}kN`, px, 64);
        if (p.w > 0) {
          for (let i = 1; i <= 5; i++) {
            const ux = x0 + (i / 6) * (x1 - x0);
            gfx.drawArrow(ctx, ux, 118, ux, 148, 'rgba(56,189,248,0.65)', 1.5);
          }
        }
        gfx.drawGaugeBox(ctx, `BENDING STRESS = ${r.sigMpa.toFixed(1)} / 250 MPa YIELD`, `R_A=${r.RA.toFixed(0)}kN, R_B=${r.RB.toFixed(0)}kN | δ=${r.defMm.toFixed(2)}mm`, r.sigMpa / 250, col, 316);
      },
      theory: [
        { kicker: 'Foundation of Bridges, Cranes & Aircraft Spars', title: 'Why Peak Bending Always Occurs Where Shear Crosses Zero', body: 'Since <em>V = dM/dx</em>, maximum bending moment always occurs right where the Shear Force Diagram crosses zero—telling structural engineers the exact cross-section where flange reinforcement is mandatory!' },
        { kicker: 'Governing Physics', title: 'The h³ Stiffness Superpower', body: 'Moving material far from the neutral axis boosts <em>I = bh<sup>3</sup>/12</em> enormously—which is why I-beams and hollow box girders deliver huge bending resistance at a fraction of solid-bar weight!' },
        { kicker: 'Serviceability Rule', title: 'Deflection Limit L / 360', body: 'Even if stress is safe, building floors and precision machine beds limit deflection below <strong>L / 360</strong> so plaster doesn\'t crack and shafts stay aligned!' }
      ]
    },

    /* ME02 */
    {
      id: 'me02', pill: 'Mohr\'s Circle', tag: 'Stress Analysis', appTag: '2D Principal Stresses & Von Mises Yielding',
      title: 'Mohr\'s Circle, Principal Stresses & Von Mises Yield Lab',
      short: 'Rotate a 2D stress element through θ (0°–180°)! Watch normal & shear stress transform live around Mohr\'s Circle to uncover Principal Stresses σ₁, σ₂ and Von Mises yield margin.',
      subtitle: 'See why brittle cast iron fractures on the 45° principal tension plane under pure torsion while ductile steel yields along maximum shear planes!',
      appLabel: 'Rotating 2D Stress Element', schLabel: 'Principal Plane Orientation',
      legend: [['σ₁, σ₂', 'Principal Normal Stresses'], ['τ_max', 'Mohr Circle Radius R'], ['σ_vm', 'Von Mises Equivalent Stress']],
      formula: '&sigma;<sub>1,2</sub> = (&sigma;<sub>x</sub>+&sigma;<sub>y</sub>)/2 &plusmn; &radic;[((&sigma;<sub>x</sub>&minus;&sigma;<sub>y</sub>)/2)&sup2; + &tau;<sub>xy</sub>&sup2;]',
      theoryHint: 'FEA Von Mises Contours · Ductile vs Brittle Fracture · Pressure Vessel Biaxial Stress',
      params: [
        { k: 'sx', sym: 'σ_x', label: 'Normal Stress (σ_x)', min: -200, max: 250, step: 10, def: 120, unit: 'MPa' },
        { k: 'sy', sym: 'σ_y', label: 'Normal Stress (σ_y)', min: -200, max: 250, step: 10, def: -40, unit: 'MPa' },
        { k: 'txy', sym: 'τ_xy', label: 'Shear Stress (τ_xy)', min: -150, max: 150, step: 10, def: 60, unit: 'MPa' },
        { k: 'th', sym: 'θ', label: 'Element Rotation Angle (θ)', min: 0, max: 180, step: 5, def: 0, unit: '°' },
        { k: 'sy0', sym: 'S_y', label: 'Material Yield Strength (S_y)', min: 150, max: 500, step: 25, def: 250, unit: 'MPa' }
      ],
      presets: [
        { name: 'Pure Torsion (45° Principal)', vals: { sx: 0, sy: 0, txy: 100, th: 45, sy0: 250 } },
        { name: 'Biaxial Pressure Vessel', vals: { sx: 140, sy: 70, txy: 0, th: 0, sy0: 250 } },
        { name: 'Von Mises Yield Exceeded!', vals: { sx: 210, sy: -80, txy: 90, th: 20, sy0: 250 }, warn: true }
      ],
      compute(p, t) {
        const avg = 0.5 * (p.sx + p.sy);
        const R = Math.hypot(0.5 * (p.sx - p.sy), p.txy);
        const s1 = avg + R, s2 = avg - R;
        const vm = Math.sqrt(s1 * s1 - s1 * s2 + s2 * s2);
        const th2 = (2 * p.th * Math.PI) / 180;
        const sxp = avg + 0.5 * (p.sx - p.sy) * Math.cos(th2) + p.txy * Math.sin(th2);
        const txyp = -0.5 * (p.sx - p.sy) * Math.sin(th2) + p.txy * Math.cos(th2);
        const thP = (0.5 * Math.atan2(2 * p.txy, p.sx - p.sy) * 180) / Math.PI;
        const fos = p.sy0 / Math.max(1, vm);
        return {
          avg, R, s1, s2, vm, sxp, txyp, thP, fos,
          status: fos < 1.0 ? `⚠ VON MISES YIELDING! (σ_vm = ${vm.toFixed(0)} > ${p.sy0} MPa)` : `✓ Safe State (Von Mises FoS = ${fos.toFixed(2)})`,
          tone: fos < 1.0 ? 'warn' : 'good',
          metrics: [
            ['Principal σ₁ / σ₂', `${s1.toFixed(0)} / ${s2.toFixed(0)}`],
            ['Max Shear τ_max', R.toFixed(1) + ' MPa'],
            ['Von Mises σ_vm', vm.toFixed(1) + ' MPa'],
            ['Principal θ_p', thP.toFixed(1) + '°']
          ],
          liveEq: `Center=${avg.toFixed(0)}, R=τ_max=${R.toFixed(1)} MPa | σ₁=${s1.toFixed(0)}, σ₂=${s2.toFixed(0)} → σ_vm=${vm.toFixed(1)} MPa`,
          insight: fos < 1.0
            ? `<strong>Ductile Yield Triggered!</strong> Von Mises distortion energy stress (<strong>${vm.toFixed(0)} MPa</strong>) exceeds yield strength ${p.sy0} MPa! Notice how opposite-sign stresses (tension + compression) amplify shear R dramatically!`
            : `<strong>Plane Transformation:</strong> Rotating the element by <strong>${thP.toFixed(1)}&deg;</strong> eliminates shear completely, revealing peak principal tension <strong>${s1.toFixed(0)} MPa</strong>!`,
          topPlot: {
            title: 'MOHR\'S CIRCLE (τ vs σ) — DOUBLE-ANGLE 2θ ROTATION',
            xMin: -300, xMax: 350, yMin: -220, yMax: 220, xLabel: 'Normal Stress σ (MPa)', yLabel: 'Shear τ (MPa)',
            curves: [
              { label: 'Mohr Circle', color: '#38BDF8', pts: sample(0, 6.29, 72, a => [avg + R * Math.cos(a), R * Math.sin(a)]).map(z => z[1]) },
              { label: 'Diameter (2θ)', color: '#FBBF24', pts: [[sxp, txyp], [2 * avg - sxp, -txyp]] }
            ],
            dot: { x: sxp, y: txyp, color: fos < 1.0 ? '#FB7185' : '#34D399', label: `(σ=${sxp.toFixed(0)}, τ=${txyp.toFixed(0)})` }
          },
          botPlot: {
            title: 'STRESS TRANSFORMATION σ_x\'(θ) & τ_xy\'(θ) vs ANGLE θ',
            xMin: 0, xMax: 180, yMin: -250, yMax: 300, xLabel: 'Rotation Angle θ (°)', yLabel: 'MPa',
            curves: [
              { label: 'Normal σ\'', color: '#34D399', pts: sample(0, 180, 60, d => avg + 0.5 * (p.sx - p.sy) * Math.cos(2 * d * Math.PI / 180) + p.txy * Math.sin(2 * d * Math.PI / 180)) },
              { label: 'Shear τ\'', color: '#FBBF24', dashed: true, pts: sample(0, 180, 60, d => -0.5 * (p.sx - p.sy) * Math.sin(2 * d * Math.PI / 180) + p.txy * Math.cos(2 * d * Math.PI / 180)) }
            ],
            dot: { x: p.th, y: sxp, color: '#34D399', label: `${sxp.toFixed(0)} MPa` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`ROTATED 2D STRESS ELEMENT (θ = ${p.th}°)`, 150, 22);
        const cx = 150, cy = 176, col = r.fos < 1.0 ? '#FB7185' : '#38BDF8';
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((-p.th * Math.PI) / 180);
        ctx.fillStyle = col + '22'; ctx.strokeStyle = col; ctx.lineWidth = 2.6;
        ctx.fillRect(-44, -44, 88, 88); ctx.strokeRect(-44, -44, 88, 88);
        // Normal stress arrows on right/left faces
        if (Math.abs(r.sxp) > 5) {
          const dir = r.sxp > 0 ? 1 : -1;
          gfx.drawArrow(ctx, 44, 0, 44 + dir * Math.min(46, Math.abs(r.sxp) * 0.2), 0, '#34D399', 2.8);
          gfx.drawArrow(ctx, -44, 0, -44 - dir * Math.min(46, Math.abs(r.sxp) * 0.2), 0, '#34D399', 2.8);
        }
        if (Math.abs(r.txyp) > 5) {
          const dir = r.txyp > 0 ? -1 : 1;
          gfx.drawArrow(ctx, 52, 22, 52, 22 + dir * 44, '#FBBF24', 2.4);
        }
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`θ=${p.th}°`, 0, 4);
        ctx.restore();
        gfx.drawGaugeBox(ctx, `VON MISES σ_vm = ${r.vm.toFixed(1)} / ${p.sy0} MPa YIELD`, `σ₁=${r.s1.toFixed(0)}, σ₂=${r.s2.toFixed(0)} | τ_max=${r.R.toFixed(0)} MPa`, r.vm / p.sy0, col, 316);
      },
      theory: [
        { kicker: 'What Every Color Contour in ANSYS / SolidWorks FEA Shows', title: 'Von Mises Distortion Energy Criterion', body: 'When you run Finite Element Analysis on a bracket or crankshaft, the colorful stress map plots <strong>Von Mises equivalent stress</strong>—combining 3D normal &amp; shear stresses into one yield metric for ductile metals!' },
        { kicker: 'Governing Physics', title: 'Why Chalk Snaps at 45° When Twisted', body: 'Pure shear (&sigma;<sub>x</sub>=&sigma;<sub>y</sub>=0) creates Mohr\'s Circle centered at zero—meaning principal tension <em>&sigma;<sub>1</sub> = +&tau;</em> acts on exact 45&deg; planes, snapping brittle shafts along a 45&deg; helix!' },
        { kicker: 'Design Rule', title: 'Double-Angle Mapping', body: 'Rotating a physical plane by <em>&theta;</em> rotates the diameter on Mohr\'s Circle by <strong>2&theta;</strong>—so principal planes (90&deg; apart physically) sit 180&deg; apart on the circle!' }
      ]
    },

    /* ME03 */
    {
      id: 'me03', pill: 'Column Buckling', tag: 'Structural Stability', appTag: 'Euler Elastic Buckling vs Johnson Yielding',
      title: 'Euler Column Buckling & Slenderness Ratio Lab',
      short: 'Compress a tall structural steel column or landing gear strut! Switch end restraints (Pinned, Fixed–Fixed, Cantilever) to see critical buckling load jump up to 16×!',
      subtitle: 'Compare the Euler elastic hyperbola (P_cr = π²EI/(KL)²) against short-column compressive yielding—explaining why slender rods snap sideways long before steel yields.',
      appLabel: 'Buckling Steel Strut Visualizer', schLabel: 'Euler vs Yield Slenderness Map',
      legend: [['P_cr', 'Euler Critical Load'], ['K', 'End-Fixity Factor (0.5–2.0)'], ['KL/r', 'Slenderness Ratio']],
      formula: 'P<sub>cr</sub> = &pi;&sup2;EI / (KL)&sup2; &nbsp;|&nbsp; &sigma;<sub>cr</sub> = &pi;&sup2;E / (KL/r)&sup2;',
      theoryHint: 'Landing Gear Struts · Connecting Rods · Building Columns (AISC Design)',
      params: [
        { k: 'P', sym: 'P', label: 'Axial Compression Load (P)', min: 10, max: 300, step: 5, def: 90, unit: 'kN' },
        { k: 'L', sym: 'L', label: 'Column Length (L)', min: 0.8, max: 5.0, step: 0.2, def: 2.6, unit: 'm' },
        { k: 'd', sym: 'd', label: 'Solid Rod Diameter (d)', min: 25, max: 90, step: 5, def: 50, unit: 'mm' },
        { k: 'end', sym: 'End', label: 'Ends (1=Fix-Fix, 2=Pin, 3=Cant)', min: 1, max: 3, step: 1, def: 2, unit: '', fmt: v => ['Fixed-Fixed (K=0.5)', 'Pinned-Pinned (K=1.0)', 'Cantilever (K=2.0)'][v - 1] },
        { k: 'E', sym: 'E', label: 'Young\'s Modulus (E)', min: 70, max: 210, step: 10, def: 200, unit: 'GPa' }
      ],
      presets: [
        { name: 'Pinned-Pinned Safe', vals: { P: 70, L: 2.4, d: 50, end: 2, E: 200 } },
        { name: 'Euler Buckling Collapse!', vals: { P: 140, L: 3.2, d: 45, end: 2, E: 200 }, warn: true },
        { name: 'Fixed-Fixed 4× Stronger!', vals: { P: 140, L: 3.2, d: 45, end: 1, E: 200 } }
      ],
      compute(p, t) {
        const K = [0.5, 1.0, 2.0][p.end - 1];
        const dM = p.d / 1000, A = (Math.PI * dM * dM) / 4, I = (Math.PI * Math.pow(dM, 4)) / 64;
        const rGyr = dM / 4, slend = (K * p.L) / rGyr;
        const pCr = ((Math.PI * Math.PI * (p.E * 1e9) * I) / Math.pow(K * p.L, 2)) / 1000;
        const pYield = (250e6 * A) / 1000;
        const pCap = Math.min(pCr, pYield);
        const sigAct = (p.P * 1000) / A / 1e6;
        const sigCr = Math.min(250, ((Math.PI * Math.PI * (p.E * 1e9)) / (slend * slend)) / 1e6);
        const buckled = p.P >= pCap;
        return {
          K, slend, pCr, pYield, pCap, sigAct, sigCr, buckled,
          status: buckled ? `⚠ COLUMN BUCKLING! (P = ${p.P} > ${pCap.toFixed(0)} kN!)` : `✓ Stable Column (Margin ${(pCap / p.P).toFixed(2)}×)`,
          tone: buckled ? 'warn' : 'good',
          metrics: [
            ['Euler P_cr', pCr.toFixed(1) + ' kN'],
            ['Slenderness KL/r', slend.toFixed(0)],
            ['Actual Stress', sigAct.toFixed(1) + ' MPa'],
            ['Critical σ_cr', sigCr.toFixed(1) + ' MPa']
          ],
          liveEq: `KL/r = ${slend.toFixed(0)} | P_cr = ${pCr.toFixed(1)} kN (Yield ${pYield.toFixed(0)} kN) | Load = ${p.P} kN`,
          insight: buckled
            ? `<strong>Sudden Elastic Buckling!</strong> Even though axial stress (${sigAct.toFixed(0)} MPa) is well below steel yield (250 MPa), load exceeds Euler P<sub>cr</sub> (${pCr.toFixed(0)} kN)—snapping the column sideways! Clamp the ends (K=0.5) to multiply P<sub>cr</sub> by <strong>4&times;</strong>!`
            : `<strong>Stiffness—Not Strength—Governs Slender Columns:</strong> Notice yield strength S<sub>y</sub> doesn't even appear in Euler's formula—switching mild steel to exotic high-strength steel won't stop slender buckling unless you increase <em>E</em> or <em>I</em>!`,
          topPlot: {
            title: 'EULER BUCKLING STRESS σ_cr (MPa) vs SLENDERNESS KL/r',
            xMin: 20, xMax: 260, yMin: 0, yMax: 280, xLabel: 'Slenderness Ratio (KL / r)', yLabel: 'σ_cr (MPa)',
            shade: { y1: 250, y2: 280, color: 'rgba(244, 63, 94, 0.12)' },
            curves: [{ label: 'Allowable σ_cr', color: '#FBBF24', pts: sample(20, 260, 70, sr => Math.min(250, (Math.PI * Math.PI * p.E * 1000) / (sr * sr))) }],
            dot: { x: Math.min(260, Math.max(20, slend)), y: Math.min(280, sigAct), color: buckled ? '#FB7185' : '#34D399', label: `KL/r=${slend.toFixed(0)}` }
          },
          scope: {
            title: 'LIVE AXIAL LOAD vs CRITICAL CAPACITY (kN)', yLabel: 'kN', yMax: 320, unit: 'kN',
            a: p.P + (buckled ? 8 * Math.sin(t * 7) : 0), b: Math.min(315, pCap), aLbl: 'Load P', bLbl: 'Limit P_cr', aCol: buckled ? '#FB7185' : '#34D399', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`COLUMN BUCKLING (K = ${r.K})`, 150, 22);
        const cx = 150, yTop = 76, yBot = 282, bow = r.buckled ? 38 + Math.sin(t * 6) * 8 : (p.P / Math.max(1, r.pCap)) * 8;
        const col = r.buckled ? '#FB7185' : '#38BDF8';
        ctx.fillStyle = '#334155'; ctx.fillRect(82, yBot, 136, 16);
        // Column deflected shape based on end conditions
        ctx.strokeStyle = col; ctx.lineWidth = 6 + (p.d / 90) * 10; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40, yy = yTop + u * (yBot - yTop);
          const shape = p.end === 3 ? (1 - Math.cos((Math.PI / 2) * (1 - u))) : (p.end === 1 ? 0.5 * (1 - Math.cos(2 * Math.PI * u)) : Math.sin(Math.PI * u));
          const xx = cx + bow * shape;
          if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        gfx.drawArrow(ctx, cx, 36, cx, yTop - 4, '#FB7185', 3.2);
        ctx.fillStyle = '#FB7185'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`P = ${p.P} kN`, cx + 44, 52);
        gfx.drawGaugeBox(ctx, `LOAD ${p.P} / ${r.pCap.toFixed(0)} kN CAPACITY`, `Slenderness KL/r = ${r.slend.toFixed(0)} | Euler P_cr = ${r.pCr.toFixed(0)} kN`, p.P / Math.max(1, r.pCap), col, 316);
      },
      theory: [
        { kicker: 'Why Hollow Tubes Beat Solid Rods in Compression', title: 'Landing Gear, Rocket Interstages & Truss Struts', body: 'For the exact same steel weight, a hollow tube places metal far from the centerline—multiplying <em>I</em> and Euler buckling load <strong>3–5&times;</strong> higher than a solid rod!' },
        { kicker: 'Governing Physics', title: '16× Sensitivity to End Conditions', body: 'Switching a freestanding cantilever (<em>K = 2.0</em>) to Fixed–Fixed clamped ends (<em>K = 0.5</em>) changes <em>K&sup2;</em> by <strong>16&times;</strong>—boosting buckling resistance 16-fold without adding one gram of steel!' },
        { kicker: 'Design Standard', title: 'Mid-Span Bracing Cuts Effective Length in Half', body: 'Adding one lightweight lateral brace at mid-height cuts <em>L</em> in half—quadrupling buckling load (4&times;)!' }
      ]
    },

    /* ME04 */
    {
      id: 'me04', pill: 'Fatigue & K_t', tag: 'Fatigue & Fracture', appTag: 'Stress Concentration Hole & Goodman S–N Life',
      title: 'Stress Concentration (K_t) & Fatigue Goodman Life Lab',
      short: 'Pull a notched plate with a cyclic load! Watch stress-flow lines squeeze around the hole (K_t ≈ 3.0) and evaluate infinite-life safety on the Modified Goodman Diagram.',
      subtitle: 'Learn why 80%+ of mechanical failures happen from cyclic fatigue at sharp corners & bolt holes long below static yield strength!',
      appLabel: 'Stress-Flow Around Bolt Hole', schLabel: 'Goodman & S–N Fatigue Envelope',
      legend: [['K_t ≈ 3.0', 'Hole Stress Concentration'], ['σ_a, σ_m', 'Alternating & Mean Stress'], ['Goodman', 'Infinite-Life Boundary']],
      formula: '&sigma;<sub>max</sub> = K<sub>t</sub>&middot;&sigma;<sub>nom</sub> &nbsp;|&nbsp; (&sigma;<sub>a</sub>/S<sub>e</sub>) + (&sigma;<sub>m</sub>/S<sub>ut</sub>) = 1/n<sub>f</sub>',
      theoryHint: 'De Havilland Comet Square Windows · Shaft Fillets · Shot-Peening & Infinite Life',
      params: [
        { k: 'sa', sym: 'σ_a', label: 'Nominal Alternating Stress', min: 10, max: 180, step: 5, def: 55, unit: 'MPa' },
        { k: 'sm', sym: 'σ_m', label: 'Nominal Mean Stress', min: 0, max: 250, step: 10, def: 80, unit: 'MPa' },
        { k: 'dw', sym: 'd/W', label: 'Hole-to-Width Ratio (d/W)', min: 0.05, max: 0.50, step: 0.05, def: 0.20, unit: '' },
        { k: 'sut', sym: 'S_ut', label: 'Steel Ultimate Strength', min: 400, max: 1000, step: 50, def: 600, unit: 'MPa' },
        { k: 'q', sym: 'q', label: 'Notch Sensitivity (q)', min: 0.3, max: 1.0, step: 0.05, def: 0.80, unit: '' }
      ],
      presets: [
        { name: 'Infinite Life (>10⁷ cyc)', vals: { sa: 40, sm: 60, dw: 0.20, sut: 650, q: 0.80 } },
        { name: 'Finite Fatigue Crack!', vals: { sa: 95, sm: 120, dw: 0.25, sut: 600, q: 0.85 }, warn: true },
        { name: 'High-Strength Alloy Steel', vals: { sa: 85, sm: 100, dw: 0.20, sut: 950, q: 0.90 } }
      ],
      compute(p, t) {
        const kt = 3.0 - 3.13 * p.dw + 3.66 * p.dw * p.dw - 1.53 * Math.pow(p.dw, 3);
        const kf = 1 + p.q * (kt - 1);
        const se = 0.5 * p.sut * 0.72; // Marin surface/size factor
        const saLoc = kf * p.sa, smLoc = kf * p.sm;
        const goodInv = saLoc / se + smLoc / p.sut;
        const nf = 1 / Math.max(0.01, goodInv);
        const cycLog = nf >= 1 ? 7.5 : Math.max(3, 6.2 - 3.2 * (goodInv - 1));
        return {
          kt, kf, se, saLoc, smLoc, nf, cycLog,
          status: nf < 1.0 ? `⚠ FATIGUE FAILURE (~10^${cycLog.toFixed(1)} cycles!)` : `✓ Infinite Fatigue Life (Goodman n_f = ${nf.toFixed(2)})`,
          tone: nf < 1.0 ? 'warn' : 'good',
          metrics: [
            ['Stress Conc K_t', kt.toFixed(2) + '×'],
            ['Peak Local σ', (saLoc + smLoc).toFixed(0) + ' MPa'],
            ['Goodman FoS', nf.toFixed(2)],
            ['Est. Life N', nf >= 1 ? '∞ (>10⁷)' : '10^' + cycLog.toFixed(1)]
          ],
          liveEq: `K_t=${kt.toFixed(2)}, K_f=${kf.toFixed(2)} → Local σ_a=${saLoc.toFixed(0)}, σ_m=${smLoc.toFixed(0)} MPa | n_f=${nf.toFixed(2)}`,
          insight: nf < 1.0
            ? `<strong>Crack Initiation Ahead!</strong> The hole magnifies stress by <strong>K<sub>f</sub> = ${kf.toFixed(2)}&times;</strong>, pushing the operating point outside the Goodman line—predicting fatigue fracture in ~10<sup>${cycLog.toFixed(1)}</sup> cycles!`
            : `<strong>Safe Below Endurance Limit:</strong> Local cyclic stresses sit inside the green Goodman triangle (n<sub>f</sub> = ${nf.toFixed(2)})—the steel part can survive tens of millions of cycles without cracking!`,
          topPlot: {
            title: 'MODIFIED GOODMAN FATIGUE DIAGRAM (σ_a vs σ_m)',
            xMin: 0, xMax: p.sut * 1.05, yMin: 0, yMax: se * 1.4, xLabel: 'Local Mean Stress σ_m (MPa)', yLabel: 'Alt σ_a (MPa)',
            curves: [{ label: 'Goodman Line', color: '#34D399', pts: [[0, se], [p.sut, 0]] }],
            dot: { x: Math.min(p.sut * 1.05, smLoc), y: Math.min(se * 1.4, saLoc), color: nf < 1 ? '#FB7185' : '#34D399', label: `n_f=${nf.toFixed(2)}` }
          },
          scope: {
            title: 'LIVE CYCLIC NOTCH STRESS WAVEFORM σ(t) (MPa)', yLabel: 'MPa', yMax: Math.max(250, Math.ceil((saLoc + smLoc) * 1.2 / 50) * 50), unit: '',
            a: smLoc + saLoc * Math.sin(t * 4), b: p.sm + p.sa * Math.sin(t * 4), aLbl: 'Hole Peak', bLbl: 'Nominal', aCol: nf < 1 ? '#FB7185' : '#FBBF24', bCol: '#38BDF8'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`STRESS CONCENTRATION (K_t = ${r.kt.toFixed(2)}×)`, 150, 22);
        const cx = 150, cy = 176, hr = 14 + p.dw * 60;
        // Steel plate under cyclic tension
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
        ctx.fillRect(28, 102, 244, 148); ctx.strokeRect(28, 102, 244, 148);
        // Stress-flow streamlines squeezing tightly around hole!
        for (let k = -3; k <= 3; k++) {
          if (k === 0) continue;
          const y0 = cy + k * 21, sgn = k > 0 ? 1 : -1;
          ctx.strokeStyle = Math.abs(k) === 1 ? '#FB7185' : 'rgba(56,189,248,0.55)'; ctx.lineWidth = Math.abs(k) === 1 ? 2.4 : 1.5;
          ctx.beginPath(); ctx.moveTo(32, y0); ctx.quadraticCurveTo(cx, cy + sgn * (hr + Math.abs(k) * 12), 268, y0); ctx.stroke();
        }
        // Center hole + glowing red hot-spots at top/bottom edge!
        ctx.fillStyle = '#070E1D'; ctx.beginPath(); ctx.arc(cx, cy, hr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2; ctx.stroke();
        const glow = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.fillStyle = `rgba(251,113,133,${0.4 + glow * 0.55})`;
        ctx.beginPath(); ctx.arc(cx, cy - hr, 7, 0, Math.PI * 2); ctx.arc(cx, cy + hr, 7, 0, Math.PI * 2); ctx.fill();
        gfx.drawGaugeBox(ctx, `LOCAL PEAK = ${(r.saLoc + r.smLoc).toFixed(0)} MPa (${r.kf.toFixed(2)}× NOMINAL)`, `Goodman FoS = ${r.nf.toFixed(2)} | Endurance S_e = ${r.se.toFixed(0)} MPa`, 1 / Math.max(0.2, r.nf), r.nf < 1 ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Airplane Windows Are Oval—Never Square!', title: 'The 1954 De Havilland Comet Fatigue Lesson', body: 'Sharp square window corners had extreme stress concentration (<em>K<sub>t</sub> &gt; 5</em>), causing pressurized jet cabins to crack in mid-air after just 1,000 flights! Even a smooth round hole still multiplies local stress by <strong>3.0&times;</strong>!' },
        { kicker: 'Governing Physics', title: 'Why Tensile Mean Stress Hurts Fatigue Life', body: 'Tensile mean stress pulls microscopic cracks open every cycle—captured linearly by the <strong>Modified Goodman Line</strong> connecting Endurance Limit <em>S<sub>e</sub></em> to Ultimate Strength <em>S<sub>ut</sub></em>.' },
        { kicker: 'Manufacturing Cure', title: 'Generous Fillets & Shot Peening', body: 'Always blend shaft step changes with generous fillet radii, and use shot-peening to inject compressive residual surface stress that slams fatigue cracks shut!' }
      ]
    },

    /* ME05 */
    {
      id: 'me05', pill: 'Pressure Vessel', tag: 'Pressure Vessels', appTag: 'Thick-Walled Cylinder Lamé Hoop & Radial Stress',
      title: 'Thick-Walled Pressure Vessel (Lamé Stresses) Lab',
      short: 'Pressurize a hydraulic accumulator, cannon barrel, or CNG tank! Map exact radial σ_r(r) and hoop σ_θ(r) stresses across wall thickness—proving inner-bore stress always peaks first!',
      subtitle: 'Compare exact Lamé thick-walled theory against thin-walled approximation Pr/t as wall thickness grows.',
      appLabel: 'Pressurized Cylinder Stress Map', schLabel: 'Lamé Hoop & Radial Profile',
      legend: [['σ_θ (Hoop)', 'Peak Circumferential Tension'], ['σ_r (Radial)', 'Compressive −P_i at Bore'], ['r_o / r_i', 'Wall Radius Ratio']],
      formula: '&sigma;<sub>&theta;</sub>(r) = [P<sub>i</sub>r<sub>i</sub>&sup2; / (r<sub>o</sub>&sup2;&minus;r<sub>i</sub>&sup2;)]&middot;(1 + r<sub>o</sub>&sup2;/r&sup2;)',
      theoryHint: 'ASME BPVC Section VIII · Hydraulic Cylinders · Hydrogen 700 bar CNG Tanks',
      params: [
        { k: 'pi', sym: 'P_i', label: 'Internal Pressure (P_i)', min: 5, max: 140, step: 5, def: 45, unit: 'MPa' },
        { k: 'ri', sym: 'r_i', label: 'Inner Bore Radius (r_i)', min: 40, max: 200, step: 10, def: 100, unit: 'mm' },
        { k: 't', sym: 't', label: 'Wall Thickness (t)', min: 10, max: 100, step: 5, def: 30, unit: 'mm' },
        { k: 'po', sym: 'P_o', label: 'External Pressure (P_o)', min: 0, max: 40, step: 5, def: 0, unit: 'MPa' },
        { k: 'sy', sym: 'S_y', label: 'Vessel Yield Strength', min: 200, max: 700, step: 25, def: 350, unit: 'MPa' }
      ],
      presets: [
        { name: 'Hydraulic 45 MPa Cylinder', vals: { pi: 45, ri: 100, t: 30, po: 0, sy: 350 } },
        { name: '700 bar H₂ Tank (Thick Wall)', vals: { pi: 70, ri: 100, t: 45, po: 0, sy: 450 } },
        { name: 'Thin Wall Burst Danger!', vals: { pi: 80, ri: 140, t: 15, po: 0, sy: 350 }, warn: true }
      ],
      compute(p, t) {
        const ro = p.ri + p.t, k2 = (ro * ro) / (p.ri * p.ri);
        const den = ro * ro - p.ri * p.ri;
        const A = (p.pi * p.ri * p.ri - p.po * ro * ro) / den;
        const B = ((p.pi - p.po) * p.ri * p.ri * ro * ro) / den;
        const evalHoop = (r) => A + B / (r * r);
        const evalRad = (r) => A - B / (r * r);
        const sigHoopMax = evalHoop(p.ri);
        const sigThin = (p.pi * p.ri) / p.t;
        const vmMax = Math.sqrt(sigHoopMax * sigHoopMax - sigHoopMax * (-p.pi) + p.pi * p.pi);
        const fos = p.sy / Math.max(1, vmMax);
        return {
          ro, evalHoop, evalRad, sigHoopMax, sigThin, vmMax, fos,
          status: fos < 1.3 ? `⚠ BORE YIELD RISK (σ_vm=${vmMax.toFixed(0)} MPa, FoS=${fos.toFixed(2)})` : `✓ ASME Safe Vessel (FoS = ${fos.toFixed(2)})`,
          tone: fos < 1.3 ? 'warn' : 'good',
          metrics: [
            ['Peak Hoop σ_θ', sigHoopMax.toFixed(1) + ' MPa'],
            ['Thin-Wall Pr/t', sigThin.toFixed(1) + ' MPa'],
            ['Bore Von Mises', vmMax.toFixed(1) + ' MPa'],
            ['Safety Factor', fos.toFixed(2)]
          ],
          liveEq: `r_o/r_i=${(ro/p.ri).toFixed(2)} | Peak Bore σ_θ=${sigHoopMax.toFixed(1)} MPa (Outer ${evalHoop(ro).toFixed(1)} MPa) | FoS=${fos.toFixed(2)}`,
          insight: `<strong>Inner Bore Always Fails First!</strong> Hoop tension peaks right at the inner wall (<strong>${sigHoopMax.toFixed(1)} MPa</strong>) while radial compression hits &minus;${p.pi} MPa—explaining why pressurized pipes always split lengthwise!`,
          topPlot: {
            title: 'LAMÉ STRESS PROFILE ACROSS WALL THICKNESS (r_i → r_o)',
            xMin: p.ri, xMax: ro, yMin: -Math.max(40, p.pi * 1.2), yMax: Math.max(100, Math.ceil(sigHoopMax * 1.25 / 50) * 50),
            xLabel: 'Radius r (mm)', yLabel: 'Stress (MPa)',
            curves: [
              { label: 'Hoop σ_θ(r)', color: '#FB7185', pts: sample(p.ri, ro, 50, evalHoop) },
              { label: 'Radial σ_r(r)', color: '#38BDF8', dashed: true, pts: sample(p.ri, ro, 50, evalRad) }
            ],
            dot: { x: p.ri, y: sigHoopMax, color: fos < 1.3 ? '#FB7185' : '#FBBF24', label: `Peak ${sigHoopMax.toFixed(0)}MPa` }
          },
          botPlot: {
            title: 'PEAK HOOP STRESS σ_θ vs WALL THICKNESS t (DIMINISHING RETURNS!)',
            xMin: 10, xMax: 100, yMin: 0, yMax: Math.max(200, Math.ceil(sigHoopMax * 1.6 / 50) * 50), xLabel: 'Wall Thickness t (mm)', yLabel: 'Peak σ_θ (MPa)',
            curves: [{ label: 'Lamé Peak σ_θ', color: '#FBBF24', pts: sample(10, 100, 50, th => { const rO = p.ri + th; return Math.min(800, p.pi * (rO * rO + p.ri * p.ri) / (rO * rO - p.ri * p.ri)); }) }],
            dot: { x: p.t, y: Math.min(800, sigHoopMax), color: '#FBBF24', label: `${sigHoopMax.toFixed(0)}MPa` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('THICK-WALLED PRESSURE VESSEL SECTION', 150, 22);
        const cx = 150, cy = 176, rInPx = 38 + (p.ri / 200) * 26, rOutPx = Math.min(106, rInPx + 10 + (p.t / 100) * 44);
        // Radial gradient heat-map from high stress at bore (red/amber) to cool outer wall (blue)
        const wGrad = ctx.createRadialGradient(cx, cy, rInPx, cx, cy, rOutPx);
        wGrad.addColorStop(0, r.fos < 1.3 ? '#EF4444' : '#F59E0B'); wGrad.addColorStop(1, '#1D4ED8');
        ctx.fillStyle = wGrad; ctx.beginPath(); ctx.arc(cx, cy, rOutPx, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#070E1D'; ctx.beginPath(); ctx.arc(cx, cy, rInPx, 0, Math.PI * 2); ctx.fill();
        // Pulsing internal pressure arrows pushing outward
        const pulse = Math.sin(t * 4) * 3;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          gfx.drawArrow(ctx, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, cx + Math.cos(a) * (rInPx - 4 + pulse), cy + Math.sin(a) * (rInPx - 4 + pulse), '#38BDF8', 1.8);
        }
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`${p.pi} MPa`, cx, cy + 4);
        gfx.drawGaugeBox(ctx, `BORE VON MISES = ${r.vmMax.toFixed(0)} / ${p.sy} MPa`, `Hoop Max ${r.sigHoopMax.toFixed(0)} MPa | FoS = ${r.fos.toFixed(2)}`, r.vmMax / p.sy, r.fos < 1.3 ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Infinite Thickness Still Can\'t Hold P_i > S_y!', title: 'Lamé\'s Asymptote & Autofrettage', body: 'Even as outer radius <em>r<sub>o</sub> &rarr; &infin;</em>, inner bore hoop stress never drops below <em>+P<sub>i</sub></em>! Ultra-high-pressure fuel rails &amp; gun barrels use <strong>autofrettage</strong> (pre-yielding the bore) to lock in protective compressive stress!' },
        { kicker: 'Governing Physics', title: 'When to Switch From Thin-Wall to Lamé', body: 'Whenever wall thickness exceeds <strong>r<sub>i</sub> / 10</strong>, the thin-wall formula <em>Pr/t</em> under-predicts inner bore stress dangerously—use exact Lamé equations!' },
        { kicker: 'ASME Code Rule', title: 'Hoop Stress = 2 × Longitudinal Stress', body: 'Because hoop stress is twice axial stress, pressurized cylinders always tear axially along a seam—never cleanly across the middle!' }
      ]
    },

    /* ME06 */
    {
      id: 'me06', pill: 'Helical Spring', tag: 'Machine Design', appTag: 'Valve & Suspension Coil Spring Wahl Shear',
      title: 'Helical Compression Spring Design & Wahl Shear Lab',
      short: 'Compress a steel coil spring under axial load! Compute exact Spring Rate (k), Spring Index (C = D/d), Wahl curvature stress factor (K_w), and solid-height clash margin.',
      subtitle: 'See why wire diameter (d) has a massive d⁴ effect on stiffness and why tight coil indices (C < 4) cause dangerous inner-coil shear concentration!',
      appLabel: 'Compressing Steel Helical Spring', schLabel: 'Force–Deflection & Wahl Shear Map',
      legend: [['k = Gd⁴/(8D³N)', 'Spring Rate (N/mm)'], ['C = D/d', 'Spring Index (Target 5–10)'], ['K_w', 'Wahl Curvature Factor']],
      formula: 'k = Gd<sup>4</sup> / (8D<sup>3</sup>N<sub>a</sub>) &nbsp;|&nbsp; &tau;<sub>max</sub> = K<sub>w</sub>&middot;(8FD / &pi;d<sup>3</sup>)',
      theoryHint: 'Engine Valve Springs · Automotive Coilovers · Preventing Coil Clash & Surge',
      params: [
        { k: 'F', sym: 'F', label: 'Axial Compression Load (F)', min: 50, max: 1200, step: 25, def: 400, unit: 'N' },
        { k: 'd', sym: 'd', label: 'Wire Diameter (d)', min: 2.5, max: 10.0, step: 0.5, def: 5.0, unit: 'mm' },
        { k: 'D', sym: 'D', label: 'Mean Coil Diameter (D)', min: 20, max: 80, step: 2, def: 38, unit: 'mm' },
        { k: 'Na', sym: 'N_a', label: 'Active Coils (N_a)', min: 4, max: 16, step: 1, def: 8, unit: 'coils' },
        { k: 'G', sym: 'G', label: 'Shear Modulus (G — Steel=79)', min: 40, max: 85, step: 5, def: 79, unit: 'GPa' }
      ],
      presets: [
        { name: 'Optimal Valve Spring (C=7.6)', vals: { F: 400, d: 5.0, D: 38, Na: 8, G: 79 } },
        { name: 'Overstressed Thin Wire!', vals: { F: 650, d: 3.5, D: 42, Na: 8, G: 79 }, warn: true },
        { name: 'Heavy Suspension Coil', vals: { F: 1000, d: 8.0, D: 56, Na: 7, G: 79 } }
      ],
      compute(p, t) {
        const C = p.D / p.d;
        const Kw = (4 * C - 1) / Math.max(0.5, 4 * C - 4) + 0.615 / C;
        const kNmm = ((p.G * 1000) * Math.pow(p.d, 4)) / (8 * Math.pow(p.D, 3) * p.Na);
        const defMm = p.F / kNmm;
        const tauMpa = (Kw * 8 * p.F * p.D) / (Math.PI * Math.pow(p.d, 3));
        const allowTau = 620; // Music wire / Cr-V spring steel
        const fos = allowTau / Math.max(1, tauMpa);
        return {
          C, Kw, kNmm, defMm, tauMpa, fos,
          status: fos < 1.2 ? `⚠ SPRING YIELDING! (τ = ${tauMpa.toFixed(0)} MPa)` : (C < 4.5 ? '⚡ Tight Index C < 4.5 (High Curvature Stress)' : `✓ Safe Spring (k = ${kNmm.toFixed(1)} N/mm, FoS = ${fos.toFixed(2)})`),
          tone: fos < 1.2 ? 'warn' : (C < 4.5 ? 'amber' : 'good'),
          metrics: [
            ['Spring Rate k', kNmm.toFixed(2) + ' N/mm'],
            ['Compression δ', defMm.toFixed(1) + ' mm'],
            ['Wahl Shear τ', tauMpa.toFixed(0) + ' MPa'],
            ['Index C / K_w', `${C.toFixed(1)} / ${Kw.toFixed(2)}`]
          ],
          liveEq: `C=D/d=${C.toFixed(1)} (K_w=${Kw.toFixed(2)}) | k=${kNmm.toFixed(2)} N/mm → δ=${defMm.toFixed(1)}mm | τ=${tauMpa.toFixed(0)} MPa`,
          insight: `<strong>Springs Work in Torsion!</strong> Even though you push straight down on a coil spring, the wire actually experiences pure <strong>torsional shear</strong>—amplified on the inside edge by Wahl curvature factor <strong>K<sub>w</sub> = ${Kw.toFixed(2)}</strong>!`,
          topPlot: {
            title: 'WAHL SHEAR STRESS τ (MPa) vs WIRE DIAMETER d (mm)',
            xMin: 2.5, xMax: 10, yMin: 0, yMax: 900, xLabel: 'Wire Diameter d (mm)', yLabel: 'τ_max (MPa)',
            shade: { y1: 620, y2: 900, color: 'rgba(244, 63, 94, 0.12)' },
            curves: [{ label: 'Wahl Shear τ', color: '#FBBF24', pts: sample(2.5, 10, 55, dd => { const cc = p.D / dd; const kw = (4 * cc - 1) / Math.max(0.5, 4 * cc - 4) + 0.615 / cc; return Math.min(900, (kw * 8 * p.F * p.D) / (Math.PI * Math.pow(dd, 3))); }) }],
            dot: { x: p.d, y: Math.min(900, tauMpa), color: fos < 1.2 ? '#FB7185' : '#34D399', label: `${tauMpa.toFixed(0)} MPa` }
          },
          botPlot: {
            title: 'FORCE–DEFLECTION CURVE F(δ) (SLOPE = SPRING RATE k)',
            xMin: 0, xMax: Math.max(40, Math.ceil(defMm * 1.4 / 10) * 10), yMin: 0, yMax: 1300, xLabel: 'Compression δ (mm)', yLabel: 'Force F (N)',
            curves: [{ label: `k=${kNmm.toFixed(1)} N/mm`, color: '#38BDF8', pts: [[0, 0], [1250 / kNmm, 1250]] }],
            dot: { x: defMm, y: p.F, color: '#34D399', label: `${defMm.toFixed(1)}mm` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`HELICAL COIL SPRING (C = ${r.C.toFixed(1)})`, 150, 22);
        const baseY = 278, compPx = Math.min(110, r.defMm * 1.8 + Math.sin(t * 3) * 4), topY = 92 + compPx;
        const col = r.fos < 1.2 ? '#FB7185' : '#34D399';
        ctx.fillStyle = '#334155'; ctx.fillRect(66, baseY, 168, 16);
        gfx.drawSpring(ctx, 150, topY, baseY, Math.min(12, p.Na), 16 + (p.D / 80) * 26, col);
        ctx.fillStyle = '#475569'; ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
        ctx.fillRect(78, topY - 14, 144, 14); ctx.strokeRect(78, topY - 14, 144, 14);
        gfx.drawArrow(ctx, 150, 40, 150, topY - 18, '#FBBF24', 3);
        ctx.fillStyle = '#FBBF24'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.fillText(`F = ${p.F} N`, 206, 56);
        gfx.drawGaugeBox(ctx, `WAHL SHEAR = ${r.tauMpa.toFixed(0)} / 620 MPa | FoS = ${r.fos.toFixed(2)}`, `Rate k = ${r.kNmm.toFixed(2)} N/mm | Travel δ = ${r.defMm.toFixed(1)} mm`, r.tauMpa / 620, col, 316);
      },
      theory: [
        { kicker: 'Precision Spring Design (Shigley\'s Standard)', title: 'Why Optimal Spring Index Sits Between C = 5 and 10', body: 'Below <em>C = 4</em>, tight coil curvature makes wire hard to wind and spikes inner-fiber shear stress (high Wahl factor <em>K<sub>w</sub></em>). Above <em>C = 12</em>, coils tangle easily and buckle sideways!' },
        { kicker: 'Governing Physics', title: 'd⁴ Stiffness & d³ Strength Sensitivity', body: 'Adding just 1 mm to a 5 mm wire diameter increases stiffness by <strong>+107%</strong> and cuts shear stress by <strong>&minus;42%</strong>!' },
        { kicker: 'Dynamic Check', title: 'Preventing Engine Valve-Spring Surge', body: 'Keep the spring\'s lowest axial natural frequency <em>f<sub>n</sub> = (d/2&pi;D&sup2;N<sub>a</sub>)&radic;(G/2&rho;)</em> at least 12&times; above camshaft frequency to avoid deadly valve float!' }
      ]
    },

    /* ME07 */
    {
      id: 'me07', pill: 'Spur Gear Train', tag: 'Machine Design', appTag: 'Involute Spur Gears, Torque & Lewis Bending',
      title: 'Involute Spur Gear Train, Torque & Lewis Stress Lab',
      short: 'Mesh two counter-rotating involute spur gears! Compute exact gear ratio, torque multiplication, pitch-line velocity, and Lewis gear-tooth root bending stress.',
      subtitle: 'Tune teeth counts (Z₁, Z₂), module (m), input power, and RPM—spotting tooth undercut (<17 teeth) and tooth root fracture!',
      appLabel: 'Live Meshed Spur Gear Pair', schLabel: 'Torque & Pitch-Line Velocity Map',
      legend: [['i = Z₂/Z₁', 'Gear Reduction Ratio'], ['T₂ = i·η·T₁', 'Output Torque Multiplication'], ['σ_b', 'Lewis Tooth Root Stress']],
      formula: 'T<sub>2</sub> = &eta;(Z<sub>2</sub>/Z<sub>1</sub>)T<sub>1</sub> &nbsp;|&nbsp; v<sub>p</sub> = &pi;mZ<sub>1</sub>N<sub>1</sub>/60 &nbsp;|&nbsp; &sigma;<sub>b</sub> = F<sub>t</sub> / (b&middot;m&middot;Y)',
      theoryHint: 'EV Reduction Gearboxes · Wind Turbine Drives · AGMA Tooth Undercut Limit (Z≥17)',
      params: [
        { k: 'z1', sym: 'Z₁', label: 'Pinion Teeth (Z₁)', min: 12, max: 40, step: 1, def: 18, unit: 'teeth' },
        { k: 'z2', sym: 'Z₂', label: 'Driven Gear Teeth (Z₂)', min: 18, max: 72, step: 2, def: 48, unit: 'teeth' },
        { k: 'm', sym: 'm', label: 'Gear Module (m)', min: 1.5, max: 8.0, step: 0.5, def: 3.0, unit: 'mm' },
        { k: 'N1', sym: 'N₁', label: 'Pinion Input Speed (N₁)', min: 300, max: 3600, step: 100, def: 1500, unit: 'RPM' },
        { k: 'P', sym: 'P', label: 'Transmitted Power (P)', min: 2, max: 60, step: 2, def: 14, unit: 'kW' }
      ],
      presets: [
        { name: 'EV 3.5:1 Reduction', vals: { z1: 18, z2: 64, m: 3.5, N1: 3000, P: 28 } },
        { name: 'Undercut Warning (Z₁=13!)', vals: { z1: 13, z2: 46, m: 2.0, N1: 1500, P: 24 }, warn: true },
        { name: 'Heavy Industrial Drive', vals: { z1: 22, z2: 56, m: 5.0, N1: 1200, P: 45 } }
      ],
      compute(p, t) {
        const ratio = p.z2 / p.z1;
        const N2 = p.N1 / ratio;
        const d1Mm = p.m * p.z1, d2Mm = p.m * p.z2, cdMm = 0.5 * (d1Mm + d2Mm);
        const w1 = (p.N1 * 2 * Math.PI) / 60;
        const T1 = (p.P * 1000) / w1;
        const T2 = T1 * ratio * 0.98;
        const vp = (Math.PI * (d1Mm / 1000) * p.N1) / 60;
        const Ft = (p.P * 1000) / Math.max(0.2, vp);
        const bMm = 10 * p.m; // standard face width b = 10m
        const Y = 0.484 - 2.87 / p.z1; // Lewis form factor (20° full depth)
        const sigMpa = Ft / (bMm * p.m * Math.max(0.15, Y));
        const undercut = p.z1 < 17;
        const warn = undercut || sigMpa > 220;
        return {
          ratio, N2, d1Mm, d2Mm, cdMm, T1, T2, vp, Ft, sigMpa, undercut, warn,
          status: undercut ? `⚠ PINION UNDERCUT (Z₁=${p.z1} < 17 Teeth!)` : (sigMpa > 220 ? `⚠ HIGH TOOTH STRESS (${sigMpa.toFixed(0)} MPa!)` : `✓ Smooth Mesh (${ratio.toFixed(2)}:1, T₂=${T2.toFixed(0)} N·m)`),
          tone: warn ? 'warn' : 'good',
          metrics: [
            ['Gear Ratio i', ratio.toFixed(2) + ' : 1'],
            ['Output Speed N₂', Math.round(N2) + ' RPM'],
            ['Output Torque T₂', T2.toFixed(0) + ' N·m'],
            ['Lewis Stress σ_b', sigMpa.toFixed(0) + ' MPa']
          ],
          liveEq: `Center Dist=${cdMm.toFixed(0)}mm | F_t=${(Ft/1000).toFixed(2)}kN, v_p=${vp.toFixed(1)}m/s → σ_b=${sigMpa.toFixed(0)} MPa`,
          insight: undercut
            ? `<strong>Involute Undercut Risk!</strong> For standard 20&deg; pressure-angle gears, fewer than <strong>17 teeth</strong> weakens the tooth root during hobbing! Raise Z₁ &ge; 18 or use profile shift!`
            : `<strong>Torque Multiplication:</strong> Stepping ${p.N1} RPM down to ${Math.round(N2)} RPM boosts torque from ${T1.toFixed(0)} to <strong>${T2.toFixed(0)} N&middot;m</strong> with tangential tooth load ${(Ft / 1000).toFixed(2)} kN!`,
          topPlot: {
            title: 'LEWIS TOOTH ROOT BENDING STRESS σ_b (MPa) vs MODULE m',
            xMin: 1.5, xMax: 8.0, yMin: 0, yMax: 350, xLabel: 'Gear Module m (mm)', yLabel: 'σ_b (MPa)',
            shade: { y1: 220, y2: 350, color: 'rgba(244, 63, 94, 0.12)' },
            curves: [{ label: 'Lewis Stress σ_b', color: '#FBBF24', pts: sample(1.5, 8.0, 50, mm => { const v = (Math.PI * (mm * p.z1 / 1000) * p.N1) / 60; return Math.min(350, ((p.P * 1000) / v) / (10 * mm * mm * Math.max(0.15, Y))); }) }],
            dot: { x: p.m, y: Math.min(350, sigMpa), color: warn ? '#FB7185' : '#34D399', label: `${sigMpa.toFixed(0)} MPa` }
          },
          scope: {
            title: 'LIVE TORQUE MULTIPLICATION — Input T₁ vs Output T₂ (N·m)', yLabel: 'N·m', yMax: Math.max(200, Math.ceil(T2 * 1.25 / 50) * 50), unit: '',
            a: T2 + 3 * Math.sin(t * 4), b: T1, aLbl: 'Out T₂', bLbl: 'In T₁', aCol: '#34D399', bCol: '#38BDF8'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`MESHED SPUR GEARS (${r.ratio.toFixed(2)}:1 RATIO)`, 150, 22);
        const r1 = 24 + (p.z1 / 40) * 26, r2 = Math.min(72, r1 * Math.min(2.2, r.ratio * 0.72));
        const x1 = 150 - r2 * 0.55, x2 = x1 + r1 + r2 + 2, cy = 176;
        const a1 = t * (0.7 + p.N1 / 1800), a2 = -a1 / r.ratio;
        gfx.drawGear(ctx, x1, cy, r1, Math.min(18, p.z1), a1, r.warn ? '#FB7185' : '#38BDF8');
        gfx.drawGear(ctx, x2, cy, r2, Math.min(28, Math.round(p.z1 * (r2 / r1))), a2, '#FBBF24');
        ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillStyle = '#38BDF8'; ctx.fillText(`Z₁=${p.z1}`, x1, cy + r1 + 18);
        ctx.fillStyle = '#FBBF24'; ctx.fillText(`Z₂=${p.z2}`, x2, cy + r2 + 18);
        gfx.drawGaugeBox(ctx, `TOOTH ROOT STRESS = ${r.sigMpa.toFixed(0)} / 220 MPa`, `v_p = ${r.vp.toFixed(1)} m/s | F_t = ${(r.Ft / 1000).toFixed(2)} kN`, r.sigMpa / 240, r.warn ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why EVs Still Use Precision Single-Speed Gearboxes', title: 'High-RPM Compact Motors Need 9:1 Torque Boost', body: 'Electric motors spin smoothly at 14,000+ RPM with modest torque—a two-stage helical gear reduction multiplies wheel torque 9&times; at 97%+ efficiency!' },
        { kicker: 'Governing Physics', title: 'Why Involute Teeth Deliver Constant Velocity Ratio', body: 'Involute tooth profiles guarantee a straight line of action—keeping output speed rock-steady even if bearing wear changes center distance slightly!' },
        { kicker: 'AGMA Design Rule', title: 'The Magic 17-Tooth Minimum & Hunting Tooth', body: 'Keep <em>Z<sub>1</sub> &ge; 18</em> to prevent undercut, and choose co-prime tooth counts (e.g., 19 &amp; 48 instead of 16 &amp; 48) so wear spreads evenly across every tooth pair!' }
      ]
    },

    /* ME08 */
    {
      id: 'me08', pill: '4-Bar Linkage', tag: 'Kinematics & Mechanisms', appTag: 'Grashof Criterion & Coupler Path Synthesis',
      title: 'Four-Bar Linkage (Grashof) Kinematics & Coupler Lab',
      short: 'Animate a live 4-bar linkage! Test Grashof\'s Law (S + L ≤ P + Q) to switch between Crank-Rocker, Double-Crank, and Rocker-Rocker while tracing the coupler path & angular velocity.',
      subtitle: 'Powering windshield wipers, robot grippers, car suspensions, and oil pumpjacks—see how link lengths dictate continuous 360° crank rotation!',
      appLabel: 'Live Animated 4-Bar Mechanism', schLabel: 'Grashof Class & Velocity Ratio',
      legend: [['S + L ≤ P + Q', 'Grashof Continuous Crank'], ['θ₂ → θ₄', 'Crank-to-Rocker Motion'], ['μ', 'Transmission Angle (≥40°)']],
      formula: 'S + L &le; P + Q &nbsp;(Grashof) &nbsp;|&nbsp; &omega;<sub>4</sub>/&omega;<sub>2</sub> = f(&theta;<sub>2</sub>, L<sub>1..4</sub>)',
      theoryHint: 'Windshield Wipers · Double-Wishbone Suspensions · Robotics & Prosthetic Knees',
      params: [
        { k: 'L2', sym: 'L₂', label: 'Input Crank Length (L₂)', min: 20, max: 90, step: 2, def: 36, unit: 'mm' },
        { k: 'L3', sym: 'L₃', label: 'Coupler Link (L₃)', min: 50, max: 140, step: 2, def: 96, unit: 'mm' },
        { k: 'L4', sym: 'L₄', label: 'Output Rocker (L₄)', min: 40, max: 130, step: 2, def: 78, unit: 'mm' },
        { k: 'L1', sym: 'L₁', label: 'Fixed Ground Frame (L₁)', min: 60, max: 140, step: 2, def: 100, unit: 'mm' },
        { k: 'rpm', sym: 'N₂', label: 'Crank Input Speed', min: 15, max: 180, step: 15, def: 60, unit: 'RPM' }
      ],
      presets: [
        { name: 'Crank-Rocker (Wiper)', vals: { L1: 100, L2: 36, L3: 96, L4: 78, rpm: 60 } },
        { name: 'Double-Crank (Drag Link)', vals: { L1: 42, L2: 80, L3: 90, L4: 76, rpm: 60 } },
        { name: 'Non-Grashof Triple-Rocker!', vals: { L1: 100, L2: 64, L3: 68, L4: 70, rpm: 60 }, warn: true }
      ],
      compute(p, t) {
        const arr = [p.L1, p.L2, p.L3, p.L4].slice().sort((a, b) => a - b);
        const S = arr[0], P = arr[1], Q = arr[2], L = arr[3];
        const grashof = S + L <= P + Q;
        const type = !grashof ? 'Non-Grashof (Triple Rocker)' : (p.L2 === S ? 'Crank-Rocker (360°)' : (p.L1 === S ? 'Double-Crank (Drag)' : 'Double-Rocker'));
        const solve4Bar = (th2) => {
          const ax = p.L2 * Math.cos(th2), ay = p.L2 * Math.sin(th2);
          const dx = p.L1 - ax, dy = -ay, d = Math.hypot(dx, dy);
          const cosA = Math.max(-1, Math.min(1, (p.L3 * p.L3 + d * d - p.L4 * p.L4) / Math.max(1e-6, 2 * p.L3 * d)));
          const baseA = Math.atan2(dy, dx);
          const th3 = baseA + Math.acos(cosA);
          const bx = ax + p.L3 * Math.cos(th3), by = ay + p.L3 * Math.sin(th3);
          const th4 = Math.atan2(by, bx - p.L1);
          const cosMu = Math.max(-1, Math.min(1, (p.L3 * p.L3 + p.L4 * p.L4 - d * d) / (2 * p.L3 * p.L4)));
          const muDeg = (Math.acos(cosMu) * 180) / Math.PI;
          return { ax, ay, bx, by, th4Deg: (th4 * 180) / Math.PI, muDeg, valid: d <= p.L3 + p.L4 && d >= Math.abs(p.L3 - p.L4) };
        };
        const th2Now = grashof && (p.L2 === S || p.L1 === S) ? (t * (p.rpm / 35)) % (2 * Math.PI) : 0.8 + 0.6 * Math.sin(t * 1.8);
        const pose = solve4Bar(th2Now);
        const poseNext = solve4Bar(th2Now + 0.02);
        const wRatio = (poseNext.th4Deg - pose.th4Deg) / (0.02 * 180 / Math.PI);
        const muMin = Math.acos(Math.max(-1, Math.min(1, (p.L3 * p.L3 + p.L4 * p.L4 - Math.pow(p.L1 + p.L2, 2)) / (2 * p.L3 * p.L4)))) * 180 / Math.PI;
        return {
          grashof, type, pose, th2Now, wRatio, muMin, solve4Bar,
          status: !grashof ? '⚠ Non-Grashof — Cannot Rotate Full 360°!' : `✓ ${type} (μ_min = ${isNaN(muMin) ? 0 : muMin.toFixed(0)}°)`,
          tone: !grashof ? 'warn' : (muMin < 35 ? 'amber' : 'good'),
          metrics: [
            ['Grashof Class', grashof ? 'Grashof ✓' : 'Non-Grashof'],
            ['Rocker Angle θ₄', pose.th4Deg.toFixed(1) + '°'],
            ['Trans Angle μ', pose.muDeg.toFixed(1) + '°'],
            ['Vel Ratio ω₄/ω₂', wRatio.toFixed(2)]
          ],
          liveEq: `S+L=${S + L} vs P+Q=${P + Q} → ${type} | Live μ=${pose.muDeg.toFixed(1)}°, ω₄/ω₂=${wRatio.toFixed(2)}`,
          insight: !grashof
            ? `<strong>Grashof Violated (S+L &gt; P+Q):</strong> No link can complete a full 360&deg; turn—every link can only rock back and forth! Shorten crank <strong>L₂</strong> to restore continuous motor drive!`
            : `<strong>Smooth Continuous Drive:</strong> S+L (${S + L}) &le; P+Q (${P + Q}) lets the electric motor spin L₂ continuously while L₄ oscillates smoothly—keep transmission angle <strong>&mu; &ge; 40&deg;</strong> to prevent binding!`,
          topPlot: {
            title: 'OUTPUT ROCKER ANGLE θ₄ (°) vs CRANK ANGLE θ₂ (°)',
            xMin: 0, xMax: 360, yMin: 0, yMax: 180, xLabel: 'Crank Angle θ₂ (°)', yLabel: 'Rocker θ₄ (°)',
            curves: [{ label: 'θ₄(θ₂)', color: '#FBBF24', pts: sample(0, 360, 72, d => { const r = solve4Bar((d * Math.PI) / 180); return Math.max(0, Math.min(180, r.th4Deg)); }) }],
            dot: { x: ((th2Now * 180) / Math.PI + 360) % 360, y: Math.max(0, Math.min(180, pose.th4Deg)), color: '#34D399', label: `θ₄=${pose.th4Deg.toFixed(0)}°` }
          },
          scope: {
            title: 'LIVE MECHANISM TELEMETRY — Transmission Angle μ & Vel Ratio', yLabel: 'Value', yMax: 140, unit: '',
            a: pose.muDeg, b: 40, aLbl: 'Trans μ°', bLbl: 'Min 40°', aCol: pose.muDeg < 35 ? '#FB7185' : '#34D399', bCol: '#FB7185'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`4-BAR LINKAGE (${r.type.toUpperCase()})`, 150, 22);
        const sc = 1.28, ox = 86, oy = 228;
        const pO2 = [ox, oy], pO4 = [ox + p.L1 * sc, oy];
        const pA = [ox + r.pose.ax * sc, oy - r.pose.ay * sc];
        const pB = [ox + r.pose.bx * sc, oy - r.pose.by * sc];
        // Ground frame dashed
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pO2[0], pO2[1]); ctx.lineTo(pO4[0], pO4[1]); ctx.stroke(); ctx.setLineDash([]);
        // Crank L2 (cyan), Coupler L3 (gold), Rocker L4 (emerald)
        const drawBar = (a, b, col) => {
          ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        };
        drawBar(pO2, pA, '#38BDF8'); drawBar(pA, pB, '#FBBF24'); drawBar(pO4, pB, '#34D399');
        [pO2, pA, pB, pO4].forEach(pt => { ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(pt[0], pt[1], 5, 0, Math.PI * 2); ctx.fill(); });
        gfx.drawGaugeBox(ctx, `TRANSMISSION ANGLE μ = ${r.pose.muDeg.toFixed(1)}° (TARGET ≥ 40°)`, `Class: ${r.type}`, r.pose.muDeg / 90, r.grashof ? '#34D399' : '#FB7185', 316);
      },
      theory: [
        { kicker: 'The Most Versatile Mechanism in Mechanical Engineering', title: 'From Car Suspensions to Polycentric Prosthetic Knees', body: 'Four simple pin-jointed bars produce complex non-circular paths without gears or cams—powering double-wishbone F1 suspensions, windshield wipers, and walking linkages!' },
        { kicker: 'Governing Physics', title: 'Grashof\'s Inequality S + L ≤ P + Q', body: 'If Shortest + Longest link is less than or equal to the sum of the other two, the shortest link can spin a continuous 360&deg;—allowing direct rotary motor drive!' },
        { kicker: 'Mechanical Quality Rule', title: 'Transmission Angle μ Between 40° and 140°', body: 'If the angle between coupler and rocker drops below 35–40&deg;, huge pin friction forces cause the linkage to jam or chatter!' }
      ]
    },

    /* ME09 */
    {
      id: 'me09', pill: 'Slider-Crank', tag: 'Engine Kinematics', appTag: 'IC Engine Piston Velocity, Acceleration & Inertia',
      title: 'Slider-Crank IC Engine Piston Kinematics & Inertia Lab',
      short: 'Rev an IC engine crankshaft up to 8000 RPM! Watch exact piston acceleration & secondary 2× inertia forces explode with ω²—explaining why 4-cylinder engines vibrate at 2× RPM!',
      subtitle: 'Tune crank radius (r), connecting-rod length (L), RPM, and piston mass to inspect TDC/BDC peak inertia loads on the connecting rod.',
      appLabel: 'Live Reciprocating Engine Cylinder', schLabel: 'Primary vs Secondary Harmonic Inertia',
      legend: [['r / L', 'Crank-to-Rod Ratio (λ)'], ['a_p', 'Piston Accel rω²(cosθ+λcos2θ)'], ['F_i = m·a_p', 'Reciprocating Inertia Force']],
      formula: 'a<sub>p</sub>(&theta;) &approx; r&omega;&sup2;(cos&theta; + (r/L)cos2&theta;) &nbsp;|&nbsp; F<sub>inertia</sub> = m<sub>p</sub>&middot;a<sub>p</sub>',
      theoryHint: 'Formula 1 15,000 RPM Rods · 4-Cylinder Balance Shafts · Piston-Speed Limit (~25 m/s)',
      params: [
        { k: 'N', sym: 'RPM', label: 'Engine Crank Speed (N)', min: 600, max: 8000, step: 200, def: 3600, unit: 'RPM' },
        { k: 'r', sym: 'r', label: 'Crank Throw Radius (r)', min: 25, max: 60, step: 5, def: 45, unit: 'mm' },
        { k: 'L', sym: 'L', label: 'Connecting Rod Length (L)', min: 95, max: 220, step: 5, def: 145, unit: 'mm' },
        { k: 'mp', sym: 'm_p', label: 'Piston + Pin Mass (m_p)', min: 0.20, max: 1.20, step: 0.05, def: 0.45, unit: 'kg' },
        { k: 'pg', sym: 'P_g', label: 'Peak Gas Firing Pressure', min: 10, max: 90, step: 5, def: 50, unit: 'bar' }
      ],
      presets: [
        { name: 'Street Cruise (3000 RPM)', vals: { N: 3000, r: 45, L: 145, mp: 0.45, pg: 45 } },
        { name: 'F1 High-Rev Redline (8000!)', vals: { N: 8000, r: 40, L: 135, mp: 0.35, pg: 85 }, warn: true },
        { name: 'Long-Rod Smooth (L=210mm)', vals: { N: 4500, r: 45, L: 210, mp: 0.45, pg: 50 } }
      ],
      compute(p, t) {
        const w = (p.N * 2 * Math.PI) / 60, rM = p.r / 1000, lam = p.r / p.L;
        const evalV = (th) => -rM * w * (Math.sin(th) + 0.5 * lam * Math.sin(2 * th));
        const evalA = (th) => rM * w * w * (Math.cos(th) + lam * Math.cos(2 * th));
        const meanVp = (4 * rM * p.N) / 60;
        const aMax = rM * w * w * (1 + lam); // At TDC (θ=0)
        const fInKn = (p.mp * aMax) / 1000;
        const thNow = (t * (0.9 + p.N / 2200)) % (2 * Math.PI);
        const vpNow = evalV(thNow), apNow = evalA(thNow);
        const redline = meanVp > 22 || fInKn > 18;
        return {
          w, lam, meanVp, aMax, fInKn, thNow, vpNow, apNow, evalV, evalA, redline,
          status: redline ? `⚠ REDLINE INERTIA ALERT! (F_i = ${fInKn.toFixed(1)} kN, v_m = ${meanVp.toFixed(1)} m/s)` : `✓ Healthy Engine Revs (Mean Piston ${meanVp.toFixed(1)} m/s)`,
          tone: redline ? 'warn' : 'good',
          metrics: [
            ['Mean Piston Vel', meanVp.toFixed(1) + ' m/s'],
            ['TDC Peak Accel', (aMax / 9.81).toFixed(0) + ' G'],
            ['Inertia Force F_i', fInKn.toFixed(1) + ' kN'],
            ['2nd Harmonic r/L', (lam * 100).toFixed(0) + '%']
          ],
          liveEq: `λ=r/L=${lam.toFixed(2)} | TDC Accel = ${(aMax/9.81).toFixed(0)} G → Rod Pull F_i = ${fInKn.toFixed(1)} kN (∝ RPM²)`,
          insight: redline
            ? `<strong>Connecting Rod Tensile Limit!</strong> At ${p.N} RPM, the piston hits <strong>${(aMax / 9.81).toFixed(0)} G</strong> at TDC—yanking the con-rod bolts with <strong>${fInKn.toFixed(1)} kN</strong>! Titanium rods &amp; forged lightweight pistons are mandatory above 22 m/s!`
            : `<strong>Why 4-Cylinder Cars Need Balance Shafts:</strong> Finite rod ratio &lambda; = ${lam.toFixed(2)} creates a strong <strong>2&times; crank-speed</strong> secondary shaking term (cos 2&theta;)—smoothable by longer rods or dual 2&times; counter-rotating balance shafts!`,
          topPlot: {
            title: 'PISTON ACCELERATION a(θ) (G) — PRIMARY + 2× SECONDARY PEAK AT TDC',
            xMin: 0, xMax: 360, yMin: -Math.ceil((aMax / 9.81) * 1.15 / 100) * 100, yMax: Math.ceil((aMax / 9.81) * 1.15 / 100) * 100,
            xLabel: 'Crank Angle θ (°)', yLabel: 'Accel (G)',
            curves: [{ label: 'Total a(θ)', color: '#FB7185', pts: sample(0, 360, 72, d => evalA((d * Math.PI) / 180) / 9.81) }],
            dot: { x: (thNow * 180) / Math.PI, y: apNow / 9.81, color: '#FBBF24', label: `${(apNow / 9.81).toFixed(0)} G` }
          },
          scope: {
            title: 'LIVE PISTON VELOCITY v(t) (m/s) — ASYMMETRIC STROKE', yLabel: 'm/s', yMax: Math.max(15, Math.ceil(meanVp * 1.9)), unit: '',
            a: vpNow, b: meanVp, aLbl: 'Piston v(t)', bLbl: 'Mean v_p', aCol: '#38BDF8', bCol: '#34D399'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`IC ENGINE SLIDER-CRANK (${p.N} RPM)`, 150, 22);
        const cx = 150, cy = 228, rPx = 30 + (p.r / 60) * 16, lPx = Math.min(118, rPx * (p.L / p.r));
        const px = cx + rPx * Math.sin(r.thNow), py = cy - rPx * Math.cos(r.thNow);
        const dy = Math.sqrt(Math.max(10, lPx * lPx - (px - cx) * (px - cx)));
        const pistY = py - dy;
        // Cylinder walls
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 32, 46); ctx.lineTo(cx - 32, 166); ctx.moveTo(cx + 32, 46); ctx.lineTo(cx + 32, 166); ctx.stroke();
        // Crank circle + crank web + con-rod
        ctx.strokeStyle = 'rgba(148,163,184,0.3)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx, pistY); ctx.stroke();
        // Piston crown
        ctx.fillStyle = r.redline ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.28)'; ctx.strokeStyle = r.redline ? '#FB7185' : '#38BDF8'; ctx.lineWidth = 2.4;
        ctx.fillRect(cx - 28, pistY - 18, 56, 30); ctx.strokeRect(cx - 28, pistY - 18, 56, 30);
        gfx.drawGaugeBox(ctx, `TDC INERTIA PULL = ${r.fInKn.toFixed(1)} kN (${(r.aMax / 9.81).toFixed(0)} G)`, `Mean Piston Speed = ${r.meanVp.toFixed(1)} m/s (Limit ~25)`, r.meanVp / 26, r.redline ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Almost Every Race & Street Engine Tops Out at 25 m/s Mean Piston Speed', title: 'Inertia Force Kills High-Rev Engines Faster Than Combustion!', body: 'At 8,000+ RPM, tensile inertia force yanking the piston downward at Top Dead Center exceeds gas combustion pressure—putting massive fatigue loads on connecting-rod bolts!' },
        { kicker: 'Governing Physics', title: 'Asymmetric TDC vs BDC Acceleration', body: 'At TDC (&theta;=0&deg;), primary and secondary accelerations <em>add</em> (1 + &lambda;); at BDC (&theta;=180&deg;) they <em>subtract</em> (1 &minus; &lambda;)—giving peak acceleration at TDC!' },
        { kicker: 'Engine Design Rule', title: 'Optimal Rod-to-Stroke Ratio (L/2r ≈ 1.6–1.8)', body: 'Longer connecting rods reduce side-wall piston friction and 2&times; shaking, at the expense of a taller engine block.' }
      ]
    },

    /* ME10 */
    {
      id: 'me10', pill: 'Journal Bearing', tag: 'Tribology & Bearings', appTag: 'Hydrodynamic Oil Wedge & Stribeck Curve',
      title: 'Hydrodynamic Journal Bearing (Sommerfeld) Lab',
      short: 'Spin a heavy turbine shaft inside an oil-filled journal bearing! Watch the pressurized hydrodynamic oil wedge lift the steel shaft off the sleeve and map the Stribeck friction curve.',
      subtitle: 'Tune shaft RPM, radial load, oil viscosity, and bearing clearance to prevent metal-on-metal boundary contact (h_min < 5 µm)!',
      appLabel: 'Live Hydrodynamic Oil-Film Wedge', schLabel: 'Stribeck Friction Curve (μ vs S)',
      legend: [['S', 'Sommerfeld Number'], ['h_min', 'Minimum Oil Film (µm)'], ['Stribeck', 'Boundary → Hydrodynamic']],
      formula: 'S = (r/c)&sup2;&middot;(&mu;N<sub>s</sub> / P) &nbsp;|&nbsp; h<sub>min</sub> = c(1 &minus; &epsilon;)',
      theoryHint: 'Crankshaft Main Bearings · Steam Turbines · Why Cold-Start Wear Happens',
      params: [
        { k: 'N', sym: 'RPM', label: 'Shaft Speed (N)', min: 60, max: 3600, step: 60, def: 1500, unit: 'RPM' },
        { k: 'W', sym: 'W', label: 'Radial Shaft Load (W)', min: 1, max: 30, step: 1, def: 10, unit: 'kN' },
        { k: 'mu', sym: 'μ_oil', label: 'Oil Viscosity (cP / mPa·s)', min: 5, max: 100, step: 5, def: 35, unit: 'cP' },
        { k: 'c', sym: 'c', label: 'Radial Clearance (c)', min: 25, max: 120, step: 5, def: 50, unit: 'µm' },
        { k: 'D', sym: 'D', label: 'Journal Diameter (D=L)', min: 40, max: 120, step: 5, def: 70, unit: 'mm' }
      ],
      presets: [
        { name: 'Full Hydrodynamic Float', vals: { N: 1800, W: 10, mu: 35, c: 50, D: 70 } },
        { name: 'Cold-Start Boundary Rub!', vals: { N: 120, W: 22, mu: 15, c: 60, D: 70 }, warn: true },
        { name: 'High-Speed Turbine Oil', vals: { N: 3600, W: 14, mu: 25, c: 55, D: 80 } }
      ],
      compute(p, t) {
        const dM = p.D / 1000, rM = dM / 2, cM = p.c * 1e-6, ns = p.N / 60;
        const P = (p.W * 1000) / (dM * dM); // L = D square bearing
        const S = Math.pow(rM / cM, 2) * ((p.mu * 1e-3) * ns / Math.max(100, P));
        // Accurate Ocvirk/Raimondi-Boyd eccentricity fit
        const eps = 1 / (1 + Math.pow(S * 4.2, 0.58));
        const hMinUm = p.c * (1 - eps);
        const fCoeff = hMinUm < 6 ? 0.08 * (1 - hMinUm / 8) + 0.004 : (0.002 + 0.012 * Math.sqrt(S));
        const pLossW = fCoeff * (p.W * 1000) * (Math.PI * dM * ns);
        const rub = hMinUm < 6;
        return {
          S, eps, hMinUm, fCoeff, pLossW, rub,
          status: rub ? `⚠ METAL-ON-METAL RUB! (h_min = ${hMinUm.toFixed(1)} µm < 6 µm)` : `✓ Floating on ${hMinUm.toFixed(1)} µm Oil Film (μ_f=${fCoeff.toFixed(4)})`,
          tone: rub ? 'warn' : 'good',
          metrics: [
            ['Min Oil Film h', hMinUm.toFixed(1) + ' µm'],
            ['Sommerfeld S', S.toFixed(3)],
            ['Friction Coeff', fCoeff.toFixed(4)],
            ['Friction Heat', pLossW.toFixed(0) + ' W']
          ],
          liveEq: `S=${S.toFixed(3)} → Eccentricity ε=${eps.toFixed(2)}, h_min=${hMinUm.toFixed(1)} µm | Power Loss=${pLossW.toFixed(0)} W`,
          insight: rub
            ? `<strong>Boundary Lubrication Wear!</strong> Low speed or heavy load squeezed the oil wedge below <strong>6 &micro;m</strong>, allowing surface asperities to scrape—why 75% of engine wear occurs during startup!`
            : `<strong>Zero-Wear Hydrodynamic Float!</strong> Spinning drags viscous oil into a converging wedge, floating a ${p.W} kN shaft on a <strong>${hMinUm.toFixed(1)} &micro;m</strong> film with ultra-low friction (${fCoeff.toFixed(4)})!`,
          topPlot: {
            title: 'STRIBECK FRICTION CURVE μ_f vs SOMMERFELD NUMBER S',
            xMin: 0.005, xMax: 1.5, yMin: 0, yMax: 0.08, xLabel: 'Sommerfeld Number (S)', yLabel: 'Friction μ_f',
            shade: { x1: 0.005, x2: 0.08, color: 'rgba(244, 63, 94, 0.14)' },
            curves: [{ label: 'Stribeck μ_f(S)', color: '#FBBF24', pts: sample(0.01, 1.5, 70, s => { const e = 1 / (1 + Math.pow(s * 4.2, 0.58)); const h = p.c * (1 - e); return Math.min(0.08, h < 6 ? 0.075 * (1 - h / 7) + 0.004 : 0.002 + 0.012 * Math.sqrt(s)); }) }],
            dot: { x: Math.min(1.5, Math.max(0.01, S)), y: Math.min(0.08, fCoeff), color: rub ? '#FB7185' : '#34D399', label: `h=${hMinUm.toFixed(1)}µm` }
          },
          botPlot: {
            title: 'MINIMUM OIL FILM THICKNESS h_min (µm) vs SHAFT RPM',
            xMin: 60, xMax: 3600, yMin: 0, yMax: p.c, xLabel: 'Shaft Speed (RPM)', yLabel: 'h_min (µm)',
            curves: [{ label: 'h_min(RPM)', color: '#38BDF8', pts: sample(60, 3600, 50, n => { const ss = Math.pow(rM / cM, 2) * ((p.mu * 1e-3) * (n / 60) / Math.max(100, P)); return p.c * (1 - 1 / (1 + Math.pow(ss * 4.2, 0.58))); }) }],
            dot: { x: p.N, y: hMinUm, color: rub ? '#FB7185' : '#34D399', label: `${hMinUm.toFixed(1)}µm` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('HYDRODYNAMIC JOURNAL BEARING', 150, 22);
        const cx = 150, cy = 176, rBear = 76, rSh = 56;
        // Outer bronze sleeve + amber oil fill
        ctx.fillStyle = 'rgba(245, 158, 11, 0.28)'; ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx, cy, rBear, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Eccentric spinning steel shaft lifted by oil wedge!
        const off = r.eps * (rBear - rSh - 2);
        const attAng = Math.PI * 0.65;
        const sx = cx + Math.cos(attAng) * off, sy = cy + Math.sin(attAng) * off;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * (0.4 + p.N / 900));
        ctx.fillStyle = '#1E293B'; ctx.strokeStyle = r.rub ? '#FB7185' : '#38BDF8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, rSh, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-rSh + 6, 0); ctx.lineTo(rSh - 6, 0); ctx.stroke();
        ctx.restore();
        gfx.drawArrow(ctx, cx, 54, cx, 94, '#FB7185', 2.8);
        ctx.fillStyle = '#FB7185'; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.fillText(`W=${p.W}kN`, cx + 36, 70);
        gfx.drawGaugeBox(ctx, `OIL FILM THICKNESS h_min = ${r.hMinUm.toFixed(1)} µm (MIN 6 µm)`, `Sommerfeld S = ${r.S.toFixed(3)} | Friction Loss ${r.pLossW.toFixed(0)} W`, r.hMinUm / p.c, r.rub ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Car Engine Crankshafts Last 300,000+ km Without Ball Bearings', title: 'Infinite Fatigue Life on a Thin Film of Oil', body: 'Rolling ball bearings eventually pit from cyclic Hertzian contact stress. A <strong>hydrodynamic journal bearing</strong> has zero solid contact at speed—achieving virtually infinite fatigue life inside turbines and engines!' },
        { kicker: 'Governing Physics', title: 'The Stribeck Curve Regimes', body: 'At low Sommerfeld <em>S</em> (startup), asperities rub (Boundary); as speed builds, the oil wedge lifts the shaft into Mixed and then pure <strong>Hydrodynamic</strong> lubrication right at the Stribeck friction minimum!' },
        { kicker: 'Maintenance Rule', title: 'Why Oil Viscosity Grade (5W-30) Matters', body: 'Too-thin hot oil collapses <em>h<sub>min</sub></em> into metal wear; too-thick cold oil spikes viscous drag heat!' }
      ]
    },

    /* ME11 */
    {
      id: 'me11', pill: 'Otto vs Diesel', tag: 'Thermodynamics', appTag: '4-Stroke IC Engine P–V Indicator & Efficiency',
      title: 'Otto vs Diesel Thermodynamic Cycle & Efficiency Lab',
      short: 'Compare Petrol (Otto) vs Compression-Ignition (Diesel) P–V indicator diagrams! Tune Compression Ratio (r_c) and Cutoff Ratio (r_cut) to track thermal efficiency & MEP.',
      subtitle: 'See why high-compression Diesel engines (r_c = 18–22) beat petrol engines (r_c = 9–11) in real-world fuel economy despite the cutoff penalty!',
      appLabel: '4-Stroke Cylinder Indicator Rig', schLabel: 'P–V Cycle Work Area Comparison',
      legend: [['r_c = V₁/V₂', 'Compression Ratio'], ['r_cut', 'Diesel Cutoff Ratio'], ['η_th', 'Thermal Efficiency (%)']],
      formula: '&eta;<sub>Otto</sub> = 1 &minus; 1/r<sub>c</sub><sup>&gamma;&minus;1</sup> &nbsp;|&nbsp; &eta;<sub>Diesel</sub> = 1 &minus; (r<sub>cut</sub><sup>&gamma;</sup>&minus;1)/[&gamma;r<sub>c</sub><sup>&gamma;&minus;1</sup>(r<sub>cut</sub>&minus;1)]',
      theoryHint: 'Skyactiv High-Compression Petrol · Marine Heavy Diesels · Engine Knock Limit',
      params: [
        { k: 'rc', sym: 'r_c', label: 'Compression Ratio (r_c)', min: 6, max: 22, step: 0.5, def: 10.5, unit: ':1' },
        { k: 'mode', sym: 'Cycle', label: 'Cycle (1=Otto Petrol, 2=Diesel)', min: 1, max: 2, step: 1, def: 1, unit: '', fmt: v => v === 1 ? 'Otto (Petrol)' : 'Diesel' },
        { k: 'rcut', sym: 'r_cut', label: 'Diesel Cutoff Ratio (r_cut)', min: 1.2, max: 3.5, step: 0.1, def: 2.0, unit: '' },
        { k: 'qin', sym: 'q_in', label: 'Fuel Heat Added (q_in)', min: 600, max: 2200, step: 100, def: 1400, unit: 'kJ/kg' },
        { k: 'g', sym: 'γ', label: 'Air-Gas Ratio (γ)', min: 1.28, max: 1.40, step: 0.02, def: 1.36, unit: '' }
      ],
      presets: [
        { name: 'Modern Petrol (Otto 11:1)', vals: { rc: 11.0, mode: 1, rcut: 2.0, qin: 1400, g: 1.36 } },
        { name: 'Turbo Diesel (19:1)', vals: { rc: 19.0, mode: 2, rcut: 1.9, qin: 1300, g: 1.36 } },
        { name: 'Petrol Knock Risk (r_c=16!)', vals: { rc: 16.0, mode: 1, rcut: 2.0, qin: 1800, g: 1.38 }, warn: true }
      ],
      compute(p, t) {
        const isOtto = p.mode === 1;
        const etaOtto = (rc) => (1 - 1 / Math.pow(rc, p.g - 1)) * 100;
        const etaDies = (rc) => (1 - (Math.pow(p.rcut, p.g) - 1) / (p.g * Math.pow(rc, p.g - 1) * (p.rcut - 1))) * 100;
        const eta = isOtto ? etaOtto(p.rc) : etaDies(p.rc);
        const p1 = 100, T1 = 300; // kPa, K
        const T2 = T1 * Math.pow(p.rc, p.g - 1), P2 = p1 * Math.pow(p.rc, p.g);
        const cv = 0.718, cp = 1.005;
        const T3 = isOtto ? T2 + p.qin / cv : T2 * p.rcut;
        const P3 = isOtto ? P2 * (T3 / T2) : P2;
        const wNet = (eta / 100) * p.qin;
        const knock = isOtto && p.rc > 13.0;
        // Generate P-V normalized loop points (v from 1/rc to 1.0)
        const v2 = 1 / p.rc, v3 = isOtto ? v2 : Math.min(0.95, v2 * p.rcut);
        const pvLoop = [];
        for (let i = 0; i <= 20; i++) { const v = 1 - (i / 20) * (1 - v2); pvLoop.push([v, (p1 * Math.pow(1 / v, p.g)) / 1000]); }
        if (isOtto) pvLoop.push([v2, P3 / 1000]);
        else pvLoop.push([v3, P2 / 1000]);
        for (let i = 0; i <= 20; i++) { const v = v3 + (i / 20) * (1 - v3); pvLoop.push([v, (P3 * Math.pow(v3 / v, p.g)) / 1000]); }
        pvLoop.push([1, p1 / 1000]);
        return {
          isOtto, eta, T2, P2, T3, P3, wNet, knock, pvLoop, etaOtto, etaDies,
          status: knock ? `⚠ PETROL AUTO-IGNITION KNOCK! (T₂=${Math.round(T2)}K)` : `✓ ${isOtto ? 'Otto' : 'Diesel'} Thermal Eff = ${eta.toFixed(1)}%`,
          tone: knock ? 'warn' : 'good',
          metrics: [
            ['Thermal Eff η', eta.toFixed(1) + '%'],
            ['Net Work w_net', Math.round(wNet) + ' kJ/kg'],
            ['Peak Press P₃', (P3 / 1000).toFixed(1) + ' MPa'],
            ['Comp Temp T₂', Math.round(T2) + ' K']
          ],
          liveEq: `${isOtto ? 'Otto' : 'Diesel'} r_c=${p.rc}:1 → η_th=${eta.toFixed(1)}% | P₃=${(P3/1000).toFixed(1)} MPa, T₃=${Math.round(T3)} K`,
          insight: knock
            ? `<strong>Engine Knock Limit!</strong> Compressing a petrol-air mixture past r<sub>c</sub>=13 heats it to <strong>${Math.round(T2)} K</strong>—causing violent pre-ignition knock! Diesels compress <em>pure air</em> so they safely run r<sub>c</sub>=18–22!`
            : `<strong>P–V Loop Area = Net Work!</strong> Raising compression ratio r<sub>c</sub> expands gas further on the power stroke, extracting <strong>${Math.round(wNet)} kJ/kg</strong> (${eta.toFixed(1)}% efficiency)!`,
          topPlot: {
            title: 'INDICATOR P–V CYCLE DIAGRAM (ENCLOSED AREA = WORK)',
            xMin: 0, xMax: 1.05, yMin: 0, yMax: Math.max(6, Math.ceil((P3 / 1000) * 1.15)), xLabel: 'Normalized Cylinder Volume (V / V₁)', yLabel: 'P (MPa)',
            curves: [{ label: `${isOtto ? 'Otto' : 'Diesel'} Cycle`, color: '#FBBF24', pts: pvLoop }]
          },
          botPlot: {
            title: 'THERMAL EFFICIENCY η_th (%) vs COMPRESSION RATIO (OTTO vs DIESEL)',
            xMin: 6, xMax: 22, yMin: 40, yMax: 75, xLabel: 'Compression Ratio (r_c)', yLabel: 'η_th (%)',
            curves: [
              { label: 'Otto', color: '#38BDF8', pts: sample(6, 22, 40, etaOtto) },
              { label: `Diesel (r_cut=${p.rcut})`, color: '#34D399', dashed: true, pts: sample(6, 22, 40, etaDies) }
            ],
            dot: { x: p.rc, y: eta, color: knock ? '#FB7185' : '#FBBF24', label: `${eta.toFixed(1)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`4-STROKE ${r.isOtto ? 'OTTO' : 'DIESEL'} CYLINDER`, 150, 22);
        const stIdx = Math.floor((t * 1.1) % 4);
        const frac = (t * 1.1) % 1;
        const strokePos = stIdx % 2 === 0 ? frac : 1 - frac; // 0=TDC, 1=BDC
        const pY = 92 + strokePos * 126;
        const stCol = ['#38BDF8', '#FBBF24', '#FB7185', '#94A3B8'][stIdx];
        // Chamber glowing color by stroke!
        ctx.fillStyle = stCol + '38'; ctx.fillRect(92, 62, 116, pY - 62);
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 3; ctx.strokeRect(92, 62, 116, 200);
        // Piston
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2;
        ctx.fillRect(96, pY, 108, 36); ctx.strokeRect(96, pY, 108, 36);
        ctx.fillStyle = stCol; ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillText(['1. INTAKE', '2. COMPRESSION', '3. POWER!', '4. EXHAUST'][stIdx], 150, 52);
        gfx.drawGaugeBox(ctx, `THERMAL EFFICIENCY η_th = ${r.eta.toFixed(1)}%`, `Peak P₃ = ${(r.P3 / 1000).toFixed(1)} MPa | Net Work ${Math.round(r.wNet)} kJ/kg`, r.eta / 75, r.knock ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Diesel Engines Win Heavy Trucking & Ships', title: 'Same r_c Favors Otto—Real World Favors Diesel!', body: 'At identical compression ratio, Otto is slightly more efficient—but petrol knocks above r<sub>c</sub>=11, whereas Diesels run at r<sub>c</sub>=20+, achieving 45–50% brake efficiency in marine diesels!' },
        { kicker: 'Governing Physics', title: 'Compression Ratio Controls Expansion Work', body: 'Every point increase in r<sub>c</sub> boosts expansion ratio during the power stroke, extracting more work before hot exhaust blows out the tailpipe.' },
        { kicker: 'Modern Hybrid Trend', title: 'Atkinson-Cycle Hybrids (r_exp > r_comp)', body: 'Modern hybrid cars delay intake valve closing so expansion ratio stays 14:1 while effective compression stays knock-free at 10:1—hitting >41% real petrol efficiency!' }
      ]
    },

    /* ME12 */
    {
      id: 'me12', pill: 'Rankine Steam', tag: 'Power Plants', appTag: 'Thermal Power Station Rankine Superheat Cycle',
      title: 'Steam Rankine Power-Plant Cycle & Superheat Lab',
      short: 'Run a steam power station! Raise boiler pressure and superheat temperature (T₃) to boost Carnot-bounded thermal efficiency while keeping turbine exhaust steam dryness > 88%!',
      subtitle: 'See why every coal, nuclear, and concentrated-solar power plant superheats steam before entering the turbine blades!',
      appLabel: 'Steam Power-Plant Loop Animation', schLabel: 'T–s Steam Dome Superheat Cycle',
      legend: [['T₃', 'Boiler Superheat Temp (°C)'], ['x₄', 'Turbine Exhaust Quality (%)'], ['η_th', 'Plant Cycle Efficiency']],
      formula: '&eta;<sub>Rankine</sub> = (w<sub>turb</sub> &minus; w<sub>pump</sub>) / q<sub>boiler</sub>',
      theoryHint: 'Supercritical Thermal Plants (45% Eff) · Turbine Blade Water-Droplet Erosion · Condensers',
      params: [
        { k: 'pb', sym: 'P_b', label: 'Boiler Pressure (P_b)', min: 2, max: 20, step: 1, def: 10, unit: 'MPa' },
        { k: 't3', sym: 'T₃', label: 'Turbine Inlet Superheat (T₃)', min: 320, max: 620, step: 20, def: 520, unit: '°C' },
        { k: 'pc', sym: 'P_c', label: 'Condenser Vacuum (P_c)', min: 5, max: 60, step: 5, def: 10, unit: 'kPa' },
        { k: 'etat', sym: 'η_t', label: 'Turbine Isentropic Eff', min: 0.70, max: 0.94, step: 0.02, def: 0.86, unit: '' },
        { k: 'mdot', sym: 'ṁ', label: 'Steam Mass Flow (ṁ)', min: 20, max: 200, step: 10, def: 80, unit: 'kg/s' }
      ],
      presets: [
        { name: 'Superheated 540°C Plant', vals: { pb: 12, t3: 540, pc: 10, etat: 0.88, mdot: 80 } },
        { name: 'Wet Steam Blade Erosion!', vals: { pb: 14, t3: 340, pc: 8, etat: 0.85, mdot: 80 }, warn: true },
        { name: 'Ultra-Supercritical 600°C', vals: { pb: 18, t3: 600, pc: 8, etat: 0.90, mdot: 120 } }
      ],
      compute(p, t) {
        const tSatB = 180 + 18 * Math.sqrt(p.pb) * 2.1; // approx sat temp °C
        const tCond = 32 + 12 * Math.log(p.pc / 5);
        const h1 = 4.18 * tCond;
        const wPump = p.pb * 1.05; // kJ/kg
        const h3 = 2780 + 2.25 * Math.max(0, p.t3 - tSatB) - 10 * Math.max(0, p.pb - 10);
        const dhIdeal = (h3 - h1) * (1 - (tCond + 273) / (p.t3 + 273)) * 0.82;
        const wTurb = dhIdeal * p.etat;
        const qIn = Math.max(500, h3 - (h1 + wPump));
        const eta = ((wTurb - wPump) / qIn) * 100;
        const pMw = ((wTurb - wPump) * p.mdot) / 1000;
        const qual = Math.min(100, Math.max(72, 76 + (p.t3 - 320) * 0.075 - (p.pb - 5) * 0.65 + (1 - p.etat) * 18));
        const wet = qual < 88;
        return {
          tSatB, tCond, wTurb, qIn, eta, pMw, qual, wet,
          status: wet ? `⚠ WET EXHAUST EROSION! (Quality x₄ = ${qual.toFixed(1)}% < 88%)` : `✓ Dry Safe Turbine (${pMw.toFixed(0)} MW, η = ${eta.toFixed(1)}%)`,
          tone: wet ? 'warn' : 'good',
          metrics: [
            ['Net Output', pMw.toFixed(1) + ' MW'],
            ['Plant Eff η', eta.toFixed(1) + '%'],
            ['Exhaust Dryness', qual.toFixed(1) + '%'],
            ['Condenser Temp', tCond.toFixed(0) + ' °C']
          ],
          liveEq: `Boiler ${p.pb}MPa/${p.t3}°C → w_net=${(wTurb-wPump).toFixed(0)} kJ/kg | Power=${pMw.toFixed(1)} MW | x₄=${qual.toFixed(1)}%`,
          insight: wet
            ? `<strong>Turbine Blade Erosion Danger!</strong> Exhaust steam dryness (<strong>${qual.toFixed(1)}%</strong>) dropped below 88%—high-speed water droplets pit titanium LP blades like sandblasting! Raise <strong>Superheat T₃</strong>!`
            : `<strong>Superheat + Vacuum Magic:</strong> Lowering condenser pressure to ${p.pc} kPa vacuum drops heat-rejection temp to ${tCond.toFixed(0)}&deg;C—boosting plant output to <strong>${pMw.toFixed(1)} MW (${eta.toFixed(1)}%)</strong>!`,
          topPlot: {
            title: 'PLANT EFFICIENCY η (%) vs SUPERHEAT TEMP T₃ (°C)',
            xMin: 320, xMax: 620, yMin: 20, yMax: 50, xLabel: 'Superheat Temp T₃ (°C)', yLabel: 'η_th (%)',
            curves: [{ label: `P_b=${p.pb} MPa`, color: '#FBBF24', pts: sample(320, 620, 45, tt => { const h = 2780 + 2.25 * Math.max(0, tt - tSatB) - 10 * Math.max(0, p.pb - 10); const dh = (h - h1) * (1 - (tCond + 273) / (tt + 273)) * 0.82 * p.etat; return Math.min(50, ((dh - wPump) / Math.max(500, h - h1)) * 100); }) }],
            dot: { x: p.t3, y: eta, color: wet ? '#FB7185' : '#34D399', label: `${eta.toFixed(1)}%` }
          },
          botPlot: {
            title: 'TURBINE EXHAUST DRYNESS x₄ (%) — KEEP ABOVE 88% SAFE LINE!',
            xMin: 320, xMax: 620, yMin: 70, yMax: 100, xLabel: 'Superheat Temp T₃ (°C)', yLabel: 'Quality (%)',
            curves: [
              { label: '88% Safe Limit', color: '#FB7185', dashed: true, pts: [[320, 88], [620, 88]] },
              { label: 'Exhaust x₄', color: '#38BDF8', pts: sample(320, 620, 45, tt => Math.min(100, Math.max(72, 76 + (tt - 320) * 0.075 - (p.pb - 5) * 0.65 + (1 - p.etat) * 18))) }
            ],
            dot: { x: p.t3, y: qual, color: wet ? '#FB7185' : '#34D399', label: `${qual.toFixed(1)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('RANKINE STEAM POWER STATION', 150, 22);
        // 4-component steam loop: Boiler (left), Turbine (top), Condenser (right), Pump (bottom)
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.4; ctx.strokeRect(56, 86, 188, 166);
        // Boiler (orange)
        ctx.fillStyle = 'rgba(249,115,22,0.35)'; ctx.strokeStyle = '#F97316'; ctx.fillRect(32, 134, 48, 70); ctx.strokeRect(32, 134, 48, 70);
        // Turbine trapezoid (cyan)
        ctx.fillStyle = 'rgba(56,189,248,0.3)'; ctx.strokeStyle = r.wet ? '#FB7185' : '#38BDF8';
        ctx.beginPath(); ctx.moveTo(122, 68); ctx.lineTo(178, 56); ctx.lineTo(178, 116); ctx.lineTo(122, 104); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Condenser (blue) & Pump (green)
        ctx.fillStyle = 'rgba(14,165,233,0.3)'; ctx.strokeStyle = '#38BDF8'; ctx.fillRect(220, 134, 48, 70); ctx.strokeRect(220, 134, 48, 70);
        ctx.fillStyle = 'rgba(52,211,153,0.3)'; ctx.strokeStyle = '#34D399'; ctx.beginPath(); ctx.arc(150, 252, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        gfx.drawFlowParticles(ctx, 56, 244, [86], t, 0.45, '#FEF08A');
        gfx.drawFlowParticles(ctx, 244, 56, [252], t, 0.35, '#38BDF8');
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 8.5px JetBrains Mono, monospace';
        ctx.fillText('BOIL', 56, 172); ctx.fillText('TURB', 150, 90); ctx.fillText('COND', 244, 172); ctx.fillText('PUMP', 150, 255);
        gfx.drawGaugeBox(ctx, `GENERATOR OUTPUT = ${r.pMw.toFixed(1)} MW (η = ${r.eta.toFixed(1)}%)`, `Steam Quality x₄ = ${r.qual.toFixed(1)}% (Min 88%)`, r.eta / 50, r.wet ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Generating Over 70% of the World\'s Electricity', title: 'Why Pumping Liquid Water Beats Compressing Gas', body: 'Condensing steam back to liquid water before raising pressure cuts pump work to <1% of turbine work—unlike gas turbines where the compressor eats 50% of turbine power!' },
        { kicker: 'Governing Physics', title: 'Superheat & Reheat Protect Blades & Boost Carnot Limits', body: 'Raising average heat-addition temperature via 540–600&deg;C superheating raises efficiency while shifting turbine expansion rightward into the dry vapor zone!' },
        { kicker: 'Plant Rule', title: 'Cooling Towers Hold Condenser Vacuum', body: 'Condensers run at ~10 kPa vacuum (90% below atmospheric pressure!) so exhaust steam condenses around 45&deg;C—squeezing maximum work out of every ton of steam.' }
      ]
    },

    /* ME13 */
    {
      id: 'me13', pill: 'HVAC & COP', tag: 'Refrigeration', appTag: 'Vapor-Compression AC & Heat Pump COP',
      title: 'Vapor-Compression Refrigeration & Heat Pump COP Lab',
      short: 'Run an air-conditioner or EV heat pump! Compare real COP against the Carnot ceiling as evaporator & condenser temperatures widen—and track compressor power!',
      subtitle: 'Discover why an AC moves 3–5 kW of heat using just 1 kW of electricity (COP = 3–5), and why extreme summer heat makes AC bills skyrocket!',
      appLabel: 'AC Cooling & Heat-Rejection Loop', schLabel: 'Carnot vs Actual COP Curve',
      legend: [['COP = Q_L/W', 'Cooling Performance Ratio'], ['T_evap', 'Cold Indoor Coil (°C)'], ['T_cond', 'Hot Outdoor Coil (°C)']],
      formula: 'COP<sub>Carnot</sub> = T<sub>L</sub> / (T<sub>H</sub> &minus; T<sub>L</sub>) &nbsp;|&nbsp; COP<sub>real</sub> &approx; &eta;<sub>rel</sub>&middot;COP<sub>Carnot</sub>',
      theoryHint: 'Inverter Split ACs · EV Cabin Heat Pumps · Cold-Chain Data Center Chillers',
      params: [
        { k: 'te', sym: 'T_e', label: 'Evaporator Cold Temp (T_e)', min: -25, max: 15, step: 1, def: 4, unit: '°C' },
        { k: 'tc', sym: 'T_c', label: 'Condenser Outdoor Temp (T_c)', min: 25, max: 65, step: 1, def: 42, unit: '°C' },
        { k: 'ql', sym: 'Q_L', label: 'Cooling Capacity (Tons/kW)', min: 1, max: 20, step: 0.5, def: 5.0, unit: 'kW' },
        { k: 'etac', sym: 'η_c', label: 'Compressor Isentropic Eff', min: 0.55, max: 0.90, step: 0.05, def: 0.78, unit: '' },
        { k: 'sub', sym: 'ΔT_sub', label: 'Condenser Subcooling', min: 0, max: 12, step: 1, def: 4, unit: '°C' }
      ],
      presets: [
        { name: 'Efficient Split AC (4°C/40°C)', vals: { te: 4, tc: 40, ql: 5.0, etac: 0.80, sub: 5 } },
        { name: 'Deep Freezer (−22°C!)', vals: { te: -22, tc: 45, ql: 4.0, etac: 0.75, sub: 3 }, warn: true },
        { name: 'Extreme 55°C Heatwave AC', vals: { te: 4, tc: 58, ql: 6.0, etac: 0.78, sub: 2 }, warn: true }
      ],
      compute(p, t) {
        const TL = p.te + 273.15, TH = Math.max(TL + 10, p.tc + 273.15);
        const copCarnot = TL / (TH - TL);
        const copReal = copCarnot * p.etac * (0.66 + 0.008 * p.sub);
        const wComp = p.ql / copReal;
        const qHot = p.ql + wComp;
        const lowCop = copReal < 2.2;
        return {
          copCarnot, copReal, wComp, qHot, lowCop,
          status: lowCop ? `⚠ Low COP (${copReal.toFixed(2)}) — Heavy Compressor Draw!` : `✓ High Efficiency AC (COP = ${copReal.toFixed(2)}, ${wComp.toFixed(2)} kW in)`,
          tone: lowCop ? 'warn' : 'good',
          metrics: [
            ['Actual COP', copReal.toFixed(2)],
            ['Carnot Limit', copCarnot.toFixed(2)],
            ['Compressor W', wComp.toFixed(2) + ' kW'],
            ['Outdoor Heat Q_H', qHot.toFixed(2) + ' kW']
          ],
          liveEq: `ΔT=${(p.tc-p.te)}°C → Carnot=${copCarnot.toFixed(1)}, Real COP=${copReal.toFixed(2)} | ${wComp.toFixed(2)} kW moves ${p.ql} kW cold`,
          insight: `<strong>Heat-Lift Physics:</strong> Every 1&deg;C smaller temperature lift (T<sub>c</sub> &minus; T<sub>e</sub>) boosts COP ~2.5%! That's why dirty outdoor condenser coils raise T<sub>c</sub> and spike AC electricity bills!`,
          topPlot: {
            title: 'REFRIGERATION COP vs OUTDOOR CONDENSER TEMP T_c (°C)',
            xMin: 25, xMax: 65, yMin: 0, yMax: 10, xLabel: 'Outdoor Condenser Temp T_c (°C)', yLabel: 'COP',
            curves: [
              { label: 'Carnot Ceiling', color: '#64748B', dashed: true, pts: sample(25, 65, 40, tc => Math.min(10, TL / Math.max(10, tc + 273.15 - TL))) },
              { label: 'Actual COP', color: '#38BDF8', pts: sample(25, 65, 40, tc => Math.min(10, (TL / Math.max(10, tc + 273.15 - TL)) * p.etac * (0.66 + 0.008 * p.sub))) }
            ],
            dot: { x: p.tc, y: Math.min(10, copReal), color: lowCop ? '#FB7185' : '#34D399', label: `COP=${copReal.toFixed(2)}` }
          },
          scope: {
            title: 'LIVE ENERGY FLOW — Cooling Q_L vs Compressor Power W (kW)', yLabel: 'kW', yMax: Math.max(8, Math.ceil(qHot * 1.2)), unit: 'kW',
            a: p.ql + 0.08 * Math.sin(t * 2.5), b: wComp, aLbl: 'Cooling Q_L', bLbl: 'Elec W_in', aCol: '#38BDF8', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('VAPOR-COMPRESSION COOLING LOOP', 150, 22);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.4; ctx.strokeRect(56, 86, 188, 166);
        // Cold Evaporator (left cyan) & Hot Condenser (right coral)
        ctx.fillStyle = 'rgba(56,189,248,0.32)'; ctx.strokeStyle = '#38BDF8'; ctx.fillRect(32, 126, 48, 86); ctx.strokeRect(32, 126, 48, 86);
        ctx.fillStyle = 'rgba(244,63,94,0.32)'; ctx.strokeStyle = '#FB7185'; ctx.fillRect(220, 126, 48, 86); ctx.strokeRect(220, 126, 48, 86);
        // Compressor top & Expansion Valve bottom
        ctx.fillStyle = 'rgba(251,191,36,0.32)'; ctx.strokeStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(150, 86, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(136, 242); ctx.lineTo(164, 262); ctx.lineTo(164, 242); ctx.lineTo(136, 262); ctx.closePath(); ctx.fill();
        gfx.drawFlowParticles(ctx, 56, 244, [86], t, 0.45, '#FB7185');
        gfx.drawFlowParticles(ctx, 244, 56, [252], t, 0.45, '#38BDF8');
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 8.5px JetBrains Mono, monospace';
        ctx.fillText(`${p.te}°C`, 56, 172); ctx.fillText(`${p.tc}°C`, 244, 172); ctx.fillText('COMP', 150, 89);
        gfx.drawGaugeBox(ctx, `COOLING COP = ${r.copReal.toFixed(2)} (HEAT PUMP = ${(r.copReal + 1).toFixed(2)})`, `Elec In: ${r.wComp.toFixed(2)} kW → Rejects ${r.qHot.toFixed(2)} kW Hot`, r.copReal / 6, r.lowCop ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why EVs Use Heat Pumps Instead of Resistive Heaters', title: '300–400% Effective Heating Efficiency!', body: 'An electric toaster turns 1 kW of battery into 1 kW of heat (COP = 1). Reversing a vapor-compression AC into a <strong>Heat Pump</strong> moves 3–4 kW of warmth per kW—preserving winter EV driving range!' },
        { kicker: 'Governing Physics', title: 'Why Subcooling Boosts Efficiency', body: 'Cooling liquid refrigerant a few degrees below saturation before the expansion valve cuts flash-gas losses, increasing useful evaporator cooling effect!' },
        { kicker: 'HVAC Rule', title: 'Keep Outdoor Coils Clean & Shaded', body: 'Every 5&deg;C drop in outdoor condensing temperature slashes compressor electrical power by ~12–15%!' }
      ]
    },

    /* ME14 */
    {
      id: 'me14', pill: 'Wall Conduction', tag: 'Heat Transfer', appTag: 'Furnace Multi-Layer Insulation & Thermal Resistance',
      title: 'Composite Wall Conduction & Thermal Resistance Lab',
      short: 'Stack firebrick, fiberglass insulation, and steel casing! Map exact temperature drop across each thermal resistance R = L/(kA) + outside convection 1/(hA).',
      subtitle: 'See why a 40 mm layer of low-k ceramic insulation drops furnace skin temperature from 800°C down to touch-safe 55°C!',
      appLabel: 'Glowing Multi-Layer Furnace Wall', schLabel: 'Thermal Resistance Circuit Ladder',
      legend: [['q″ = ΔT/ΣR', 'Heat Flux (W/m²)'], ['R_cond = L/k', 'Wall Thermal Resistance'], ['T_surf', 'Touch-Safe Skin Temp']],
      formula: 'q&Prime; = (T<sub>hot</sub> &minus; T<sub>&infin;</sub>) / (L<sub>1</sub>/k<sub>1</sub> + L<sub>2</sub>/k<sub>2</sub> + 1/h<sub>o</sub>)',
      theoryHint: 'Industrial Furnaces · Building R-Value Insulation · Cryogenic LNG Tanks',
      params: [
        { k: 'th', sym: 'T_h', label: 'Hot Furnace Temp (T_h)', min: 100, max: 1000, step: 25, def: 650, unit: '°C' },
        { k: 'l2', sym: 'L_ins', label: 'Insulation Thickness (L₂)', min: 5, max: 150, step: 5, def: 50, unit: 'mm' },
        { k: 'k2', sym: 'k_ins', label: 'Insulation Conductivity (k₂)', min: 0.03, max: 0.40, step: 0.01, def: 0.06, unit: 'W/mK' },
        { k: 'k1', sym: 'k_brk', label: 'Firebrick Conductivity (k₁)', min: 0.4, max: 3.0, step: 0.2, def: 1.2, unit: 'W/mK' },
        { k: 'ho', sym: 'h_o', label: 'Outside Air Convection (h_o)', min: 5, max: 80, step: 5, def: 20, unit: 'W/m²K' }
      ],
      presets: [
        { name: 'Touch-Safe Furnace (<55°C)', vals: { th: 650, l2: 65, k2: 0.05, k1: 1.2, ho: 20 } },
        { name: 'Missing Insulation Burn!', vals: { th: 650, l2: 10, k2: 0.30, k1: 1.4, ho: 20 }, warn: true },
        { name: 'Aerogel Super-Insulator', vals: { th: 800, l2: 40, k2: 0.03, k1: 1.0, ho: 25 } }
      ],
      compute(p, t) {
        const l1 = 0.12, l2m = p.l2 / 1000, tamb = 25;
        const R1 = l1 / p.k1, R2 = l2m / p.k2, Ro = 1 / p.ho;
        const Rtot = R1 + R2 + Ro;
        const qFlux = (p.th - tamb) / Rtot;
        const tInt = p.th - qFlux * R1;
        const tSurf = tInt - qFlux * R2;
        const burn = tSurf > 60;
        return {
          l1, l2m, R1, R2, Ro, Rtot, qFlux, tInt, tSurf, burn,
          status: burn ? `⚠ BURN HAZARD! Outer Skin = ${tSurf.toFixed(0)}°C (> 60°C)` : `✓ OSHA Touch-Safe Skin (${tSurf.toFixed(1)}°C)`,
          tone: burn ? 'warn' : 'good',
          metrics: [
            ['Heat Flux q″', Math.round(qFlux) + ' W/m²'],
            ['Interface T_int', Math.round(tInt) + ' °C'],
            ['Outer Skin T_s', tSurf.toFixed(1) + ' °C'],
            ['Total R-Value', Rtot.toFixed(2) + ' m²K/W']
          ],
          liveEq: `R₁=${R1.toFixed(2)}, R₂=${R2.toFixed(2)}, R_o=${Ro.toFixed(2)} → q″=${Math.round(qFlux)} W/m², Skin=${tSurf.toFixed(1)}°C`,
          insight: burn
            ? `<strong>Unsafe Outer Skin (${tSurf.toFixed(0)}&deg;C)!</strong> Heat loss is ${Math.round(qFlux)} W/m&sup2; and workers risk severe burns! Thicken insulation <strong>L₂</strong> or use lower-k ceramic wool!`
            : `<strong>Thermal Resistance Wins:</strong> Insulation supplies <strong>${((R2 / Rtot) * 100).toFixed(0)}%</strong> of total thermal resistance, plummeting temperature from ${Math.round(tInt)}&deg;C down to touch-safe <strong>${tSurf.toFixed(1)}&deg;C</strong>!`,
          topPlot: {
            title: 'EXACT TEMPERATURE PROFILE T(x) ACROSS COMPOSITE WALL',
            xMin: 0, xMax: 120 + p.l2 + 30, yMin: 0, yMax: p.th * 1.05, xLabel: 'Wall Depth x (mm)', yLabel: 'Temp (°C)',
            curves: [{ label: 'Temp T(x)', color: '#FB7185', pts: [[0, p.th], [120, tInt], [120 + p.l2, tSurf], [120 + p.l2 + 30, tamb]] }],
            dot: { x: 120 + p.l2, y: tSurf, color: burn ? '#FB7185' : '#34D399', label: `Skin ${tSurf.toFixed(0)}°C` }
          },
          botPlot: {
            title: 'HEAT LOSS q″ (W/m²) vs INSULATION THICKNESS L₂ (mm)',
            xMin: 5, xMax: 150, yMin: 0, yMax: Math.max(1200, Math.ceil(qFlux * 1.5 / 200) * 200), xLabel: 'Insulation Thickness L₂ (mm)', yLabel: 'q″ (W/m²)',
            curves: [{ label: 'Heat Flux q″', color: '#FBBF24', pts: sample(5, 150, 50, mm => Math.min(4000, (p.th - tamb) / (R1 + (mm / 1000) / p.k2 + Ro))) }],
            dot: { x: p.l2, y: Math.min(4000, qFlux), color: '#FBBF24', label: `${Math.round(qFlux)} W/m²` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('MULTI-LAYER FURNACE WALL GRADIENT', 150, 22);
        const w1 = 96, w2 = 34 + (p.l2 / 150) * 76, x0 = 42, y0 = 78, h = 196;
        // Firebrick hot gradient
        const g1 = ctx.createLinearGradient(x0, 0, x0 + w1, 0);
        g1.addColorStop(0, '#EF4444'); g1.addColorStop(1, '#F97316');
        ctx.fillStyle = g1; ctx.fillRect(x0, y0, w1, h); ctx.strokeStyle = '#CBD5E1'; ctx.strokeRect(x0, y0, w1, h);
        // Insulation steep temperature drop gradient
        const g2 = ctx.createLinearGradient(x0 + w1, 0, x0 + w1 + w2, 0);
        g2.addColorStop(0, '#F59E0B'); g2.addColorStop(1, r.burn ? '#FB7185' : '#38BDF8');
        ctx.fillStyle = g2; ctx.fillRect(x0 + w1, y0, w2, h); ctx.strokeRect(x0 + w1, y0, w2, h);
        gfx.drawFlowParticles(ctx, x0 + 6, x0 + w1 + w2 + 24, [130, 176, 220], t, 0.15 + Math.min(0.6, r.qFlux / 2500), '#FEF08A');
        ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillText(`${p.th}°C`, x0 + 18, y0 - 8);
        ctx.fillText(`${Math.round(r.tInt)}°C`, x0 + w1, y0 - 8);
        ctx.fillText(`${r.tSurf.toFixed(0)}°C`, x0 + w1 + w2 + 8, y0 - 8);
        gfx.drawGaugeBox(ctx, `OUTER SKIN = ${r.tSurf.toFixed(1)}°C (OSHA LIMIT 60°C)`, `Heat Loss = ${Math.round(r.qFlux)} W/m² | Insul Share ${((r.R2 / r.Rtot) * 100).toFixed(0)}%`, r.tSurf / 120, r.burn ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Industrial Energy Conservation & Personnel Safety', title: 'OSHA 60°C Touch-Safe Rule & Boiler Efficiency', body: 'Every refinery steam pipe and foundry furnace must keep outer cladding below <strong>60&deg;C</strong> to prevent skin burns while saving millions in fuel losses!' },
        { kicker: 'Governing Physics', title: 'Ohm\'s Law for Heat: q = ΔT / ΣR_th', body: 'Thermal conduction obeys the exact same series-resistance addition as DC electricity—the layer with the lowest <em>k</em> (highest <em>L/k</em>) carries the steepest temperature drop!' },
        { kicker: 'Design Watch-Out', title: 'Critical Radius of Pipe Insulation', body: 'On very tiny thin wires or tubes, adding insulation increases outer surface area <em>2&pi;r</em>—which can actually <em>increase</em> heat loss until outer radius passes <em>r<sub>cr</sub> = k/h</em>!' }
      ]
    },

    /* ME15 */
    {
      id: 'me15', pill: 'Cooling Fins', tag: 'Heat Transfer', appTag: 'CPU / EV Inverter Extended Heat-Sink Fins',
      title: 'Extended Fin Heat Transfer & Efficiency (η_f) Lab',
      short: 'Cool a hot CPU or EV power inverter with extended metal fins! Compare Copper vs Aluminum vs Steel conductivity (k), forced fan convection (h), and diminishing returns of overly long fins.',
      subtitle: 'Map exact hyperbolic temperature decay T(x) = cosh(m(L−x))/cosh(mL) and fin efficiency η_f = tanh(mL)/(mL)!',
      appLabel: 'Thermal Color-Mapped Heat Sink', schLabel: 'Fin Parameter mL & Efficiency Curve',
      legend: [['m = √(hP/kA)', 'Fin Decay Parameter'], ['η_f = tanh(mL)/mL', 'Fin Thermal Efficiency'], ['q_fin', 'Dissipated Watts/Fin']],
      formula: '&eta;<sub>f</sub> = tanh(mL)/(mL) &nbsp;|&nbsp; m = &radic;(2h / kt) &nbsp;|&nbsp; q<sub>f</sub> = &eta;<sub>f</sub>hA<sub>f</sub>&Delta;T<sub>b</sub>',
      theoryHint: 'GPU Vapor-Chamber Heatsinks · Air-Cooled Motorcycle Cylinders · EV Inverters',
      params: [
        { k: 'L', sym: 'L', label: 'Fin Length (L)', min: 10, max: 100, step: 5, def: 45, unit: 'mm' },
        { k: 'k', sym: 'k', label: 'Fin Metal k (Cu=390, Al=205, St=45)', min: 30, max: 400, step: 15, def: 205, unit: 'W/mK' },
        { k: 'h', sym: 'h', label: 'Airflow Convection (h)', min: 10, max: 180, step: 10, def: 60, unit: 'W/m²K' },
        { k: 't', sym: 't', label: 'Fin Thickness (t)', min: 0.8, max: 5.0, step: 0.2, def: 2.0, unit: 'mm' },
        { k: 'tb', sym: 'T_b', label: 'Hot Base Temp (T_b, T_∞=25°C)', min: 50, max: 140, step: 5, def: 95, unit: '°C' }
      ],
      presets: [
        { name: 'Aluminum Forced-Air CPU', vals: { L: 45, k: 205, h: 70, t: 2.0, tb: 90 } },
        { name: 'Copper High-Flux Fin', vals: { L: 50, k: 390, h: 120, t: 2.0, tb: 95 } },
        { name: 'Long Steel Fin (Wasted Tip!)', vals: { L: 95, k: 45, h: 100, t: 1.4, tb: 95 }, warn: true }
      ],
      compute(p, t) {
        const Lm = p.L / 1000, tm = p.t / 1000, w = 0.05, tamb = 25;
        const m = Math.sqrt((2 * p.h) / (p.k * tm));
        const mL = m * Lm;
        const etaF = Math.tanh(mL) / Math.max(1e-4, mL);
        const qFin = etaF * p.h * (2 * w * Lm) * (p.tb - tamb);
        const tTip = tamb + (p.tb - tamb) / Math.cosh(mL);
        const effFin = (etaF * 2 * Lm) / tm; // Fin effectiveness ε_f
        const wasted = etaF < 0.55;
        return {
          m, mL, etaF, qFin, tTip, effFin, wasted, tamb,
          status: wasted ? `⚡ Tip Too Cold (η_f = ${(etaF * 100).toFixed(0)}%) — Shorten Fin or Use Al/Cu!` : `✓ Effective Fin (η_f = ${(etaF * 100).toFixed(0)}%, ${qFin.toFixed(1)} W/fin)`,
          tone: wasted ? 'amber' : 'good',
          metrics: [
            ['Fin Eff (η_f)', (etaF * 100).toFixed(1) + '%'],
            ['Heat / Fin', qFin.toFixed(2) + ' W'],
            ['Tip Temp T(L)', tTip.toFixed(1) + ' °C'],
            ['Effectiveness ε', effFin.toFixed(1) + '×']
          ],
          liveEq: `mL = ${mL.toFixed(2)} → η_f = tanh(mL)/mL = ${(etaF*100).toFixed(1)}% | T_tip = ${tTip.toFixed(1)}°C | q = ${qFin.toFixed(2)} W`,
          insight: wasted
            ? `<strong>Diminishing Fin Length!</strong> Because mL = ${mL.toFixed(2)} &gt; 2, the outer half of this fin is already near room temp (${tTip.toFixed(0)}&deg;C) and adds dead weight! Switch to Aluminum/Copper or shorten L!`
            : `<strong>Effective Extended Surface:</strong> This fin transfers <strong>${effFin.toFixed(1)}&times;</strong> more heat than the bare base footprint alone (${qFin.toFixed(2)} W per fin at ${(etaF * 100).toFixed(0)}% efficiency)!`,
          topPlot: {
            title: 'FIN TEMPERATURE DECAY T(x) (°C) FROM BASE TO TIP',
            xMin: 0, xMax: p.L, yMin: 20, yMax: p.tb + 5, xLabel: 'Distance from Base x (mm)', yLabel: 'Temp (°C)',
            curves: [{ label: 'T(x) Hyperbolic', color: '#FB7185', pts: sample(0, p.L, 55, xm => tamb + (p.tb - tamb) * (Math.cosh(m * (Lm - xm / 1000)) / Math.cosh(mL))) }],
            dot: { x: p.L, y: tTip, color: '#38BDF8', label: `Tip ${tTip.toFixed(0)}°C` }
          },
          botPlot: {
            title: 'FIN EFFICIENCY η_f (%) vs DIMENSIONLESS PARAMETER mL',
            xMin: 0.1, xMax: 4.5, yMin: 0, yMax: 100, xLabel: 'Fin Parameter (m·L)', yLabel: 'η_f (%)',
            curves: [{ label: 'tanh(mL)/mL', color: '#34D399', pts: sample(0.1, 4.5, 55, ml => (Math.tanh(ml) / ml) * 100) }],
            dot: { x: Math.min(4.5, mL), y: etaF * 100, color: wasted ? '#FBBF24' : '#34D399', label: `${(etaF * 100).toFixed(0)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('EXTENDED HEAT-SINK FIN ARRAY', 150, 22);
        const baseY = 266, finH = 44 + (p.L / 100) * 140;
        // Hot processor base plate
        ctx.fillStyle = '#EF4444'; ctx.fillRect(36, baseY, 228, 18);
        // 5 vertical thermal-gradient fins
        for (let i = 0; i < 5; i++) {
          const fx = 54 + i * 44, fw = 7 + p.t * 2.2;
          const fGrad = ctx.createLinearGradient(0, baseY, 0, baseY - finH);
          fGrad.addColorStop(0, '#EF4444'); fGrad.addColorStop(0.5, '#F59E0B'); fGrad.addColorStop(1, r.tTip < 42 ? '#38BDF8' : '#FBBF24');
          ctx.fillStyle = fGrad; ctx.fillRect(fx, baseY - finH, fw, finH);
        }
        gfx.drawFlowParticles(ctx, 22, 278, [120, 175, 225], t, 0.2 + p.h / 180, 'rgba(56,189,248,0.55)');
        gfx.drawGaugeBox(ctx, `FIN EFFICIENCY η_f = ${(r.etaF * 100).toFixed(1)}% (${r.qFin.toFixed(1)} W/FIN)`, `Base ${p.tb}°C → Tip ${r.tTip.toFixed(1)}°C | Effectiveness ${r.effFin.toFixed(1)}×`, r.etaF, r.wasted ? '#FBBF24' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why High-End GPU Coolers Use Thin Closely-Spaced Aluminum Fins', title: 'Maximizing Surface Area Without Wasting Metal', body: 'When fan airflow <em>h</em> is modest, heat-sink performance is limited by surface area. Thin Aluminum fins (<em>k = 205 W/mK</em>) multiply area 15&times; at low weight!' },
        { kicker: 'Governing Physics', title: 'Why Adding Fins Above mL ≈ 2.5 Gives Zero Extra Cooling', body: 'Since <em>tanh(2.5) = 0.987</em>, extending a fin past <em>mL &approx; 2.5</em> delivers less than 1.3% extra heat transfer—use many shorter fins instead of a few extra-long ones!' },
        { kicker: 'Design Rule', title: 'Always Put Fins on the Low-h (Air) Side!', body: 'In car radiators, water has huge <em>h</em> while air has tiny <em>h</em>—so fins belong exclusively on the air side!' }
      ]
    },

    /* ME16 */
    {
      id: 'me16', pill: 'Heat Exchanger', tag: 'Thermal Systems', appTag: 'Counter-Flow vs Parallel-Flow LMTD & ε–NTU',
      title: 'Counter-Flow vs Parallel-Flow Heat Exchanger Lab',
      short: 'Compare Parallel-Flow vs Counter-Flow industrial heat exchangers! Watch cold outlet temperature CROSS ABOVE hot outlet temperature in Counter-Flow—impossible in Parallel-Flow!',
      subtitle: 'Tune hot/cold inlet temps, heat capacity rates, and UA size to compute exact LMTD, NTU, and Thermal Effectiveness (ε).',
      appLabel: 'Twin-Pipe Counter/Parallel Exchanger', schLabel: 'Temperature Crossing T_h(x) vs T_c(x)',
      legend: [['Counter-Flow', 'Cold Outlet Can Exceed Hot Out!'], ['LMTD', 'Log-Mean Temp Difference'], ['ε = Q/Q_max', 'Thermal Effectiveness']],
      formula: 'Q = U&middot;A&middot;&Delta;T<sub>lm</sub> &nbsp;|&nbsp; NTU = UA / C<sub>min</sub>',
      theoryHint: 'Oil Coolers · Refinery Shell-and-Tube Exchangers · Jet Fuel-Oil Heat Exchangers',
      params: [
        { k: 'mode', sym: 'Flow', label: 'Flow (1=Counter, 2=Parallel)', min: 1, max: 2, step: 1, def: 1, unit: '', fmt: v => v === 1 ? 'Counter-Flow' : 'Parallel-Flow' },
        { k: 'ua', sym: 'UA', label: 'Exchanger Conductance (UA)', min: 0.5, max: 12.0, step: 0.5, def: 4.5, unit: 'kW/K' },
        { k: 'thi', sym: 'T_hi', label: 'Hot Inlet Temp (T_hi)', min: 60, max: 220, step: 5, def: 140, unit: '°C' },
        { k: 'tci', sym: 'T_ci', label: 'Cold Inlet Temp (T_ci)', min: 5, max: 60, step: 5, def: 20, unit: '°C' },
        { k: 'ch', sym: 'C_h', label: 'Hot Capacity Rate (C_h, C_c=3)', min: 1.0, max: 6.0, step: 0.5, def: 2.5, unit: 'kW/K' }
      ],
      presets: [
        { name: 'Counter-Flow Temp Cross!', vals: { mode: 1, ua: 6.0, thi: 140, tci: 20, ch: 2.5 } },
        { name: 'Parallel-Flow Ceiling', vals: { mode: 2, ua: 6.0, thi: 140, tci: 20, ch: 2.5 } },
        { name: 'Compact Oil Cooler', vals: { mode: 1, ua: 2.5, thi: 110, tci: 25, ch: 2.0 } }
      ],
      compute(p, t) {
        const cc = 3.0, cMin = Math.min(p.ch, cc), cMax = Math.max(p.ch, cc), cr = cMin / cMax;
        const ntu = p.ua / cMin;
        const isCounter = p.mode === 1;
        let eps;
        if (isCounter) {
          eps = Math.abs(1 - cr) < 0.01 ? ntu / (1 + ntu) : (1 - Math.exp(-ntu * (1 - cr))) / (1 - cr * Math.exp(-ntu * (1 - cr)));
        } else {
          eps = (1 - Math.exp(-ntu * (1 + cr))) / (1 + cr);
        }
        const qKw = eps * cMin * (p.thi - p.tci);
        const tho = p.thi - qKw / p.ch;
        const tco = p.tci + qKw / cc;
        const dt1 = isCounter ? (p.thi - tco) : (p.thi - p.tci);
        const dt2 = isCounter ? (tho - p.tci) : (tho - tco);
        const lmtd = Math.abs(dt1 - dt2) < 0.2 ? dt1 : (dt1 - dt2) / Math.log(Math.max(1.001, dt1 / Math.max(0.1, dt2)));
        const crossed = tco > tho;
        return {
          ntu, eps, qKw, tho, tco, lmtd, isCounter, crossed,
          status: crossed ? `✓ Counter-Flow Temp Crossing! (T_co ${tco.toFixed(0)}°C > T_ho ${tho.toFixed(0)}°C)` : `Effectiveness ε = ${(eps * 100).toFixed(1)}% (${qKw.toFixed(0)} kW)`,
          tone: crossed ? 'good' : (isCounter ? 'good' : 'amber'),
          metrics: [
            ['Heat Duty Q', qKw.toFixed(1) + ' kW'],
            ['Effectiveness ε', (eps * 100).toFixed(1) + '%'],
            ['Hot Out T_ho', tho.toFixed(1) + ' °C'],
            ['Cold Out T_co', tco.toFixed(1) + ' °C']
          ],
          liveEq: `NTU=${ntu.toFixed(2)}, ε=${(eps*100).toFixed(1)}% | LMTD=${lmtd.toFixed(1)}°C | Q=${qKw.toFixed(1)} kW`,
          insight: crossed
            ? `<strong>Counter-Flow Superpower!</strong> Cold outlet (<strong>${tco.toFixed(0)}&deg;C</strong>) actually rose <em>hotter</em> than hot outlet (<strong>${tho.toFixed(0)}&deg;C</strong>)—thermodynamically impossible in Parallel-Flow!`
            : (isCounter ? `<strong>Uniform Driving ΔT:</strong> Counter-flow keeps LMTD (${lmtd.toFixed(1)}&deg;C) higher across the whole pipe—achieving ${(eps * 100).toFixed(0)}% effectiveness!`
              : `<strong>Parallel-Flow Pinch Limit:</strong> Both streams converge toward the same equilibrium temp, capping maximum effectiveness well below Counter-Flow! Switch to <strong>Counter-Flow</strong> to watch Q jump!`),
          topPlot: {
            title: `AXIAL TEMP PROFILES T_h(x) & T_c(x) (${isCounter ? 'COUNTER-FLOW' : 'PARALLEL-FLOW'})`,
            xMin: 0, xMax: 1, yMin: 0, yMax: p.thi + 15, xLabel: 'Normalized Exchanger Length (x/L)', yLabel: 'Temp (°C)',
            curves: [
              { label: 'Hot Stream T_h', color: '#FB7185', pts: sample(0, 1, 40, u => p.thi - (p.thi - tho) * Math.pow(u, isCounter ? 0.92 : 0.65)) },
              { label: 'Cold Stream T_c', color: '#38BDF8', pts: sample(0, 1, 40, u => isCounter ? tco - (tco - p.tci) * Math.pow(u, 0.92) : p.tci + (tco - p.tci) * Math.pow(u, 0.65)) }
            ]
          },
          botPlot: {
            title: 'EFFECTIVENESS ε (%) vs NTU — COUNTER vs PARALLEL CEILING',
            xMin: 0, xMax: 5, yMin: 0, yMax: 100, xLabel: 'Number of Transfer Units (NTU)', yLabel: 'ε (%)',
            curves: [
              { label: 'Counter-Flow', color: '#34D399', pts: sample(0.05, 5, 50, n => (Math.abs(1 - cr) < 0.01 ? n / (1 + n) : (1 - Math.exp(-n * (1 - cr))) / (1 - cr * Math.exp(-n * (1 - cr)))) * 100) },
              { label: 'Parallel-Flow', color: '#FBBF24', dashed: true, pts: sample(0.05, 5, 50, n => ((1 - Math.exp(-n * (1 + cr))) / (1 + cr)) * 100) }
            ],
            dot: { x: Math.min(5, ntu), y: eps * 100, color: isCounter ? '#34D399' : '#FBBF24', label: `ε=${(eps * 100).toFixed(0)}%` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(r.isCounter ? 'COUNTER-FLOW DOUBLE PIPE' : 'PARALLEL-FLOW DOUBLE PIPE', 150, 22);
        // Outer cold shell & inner hot tube
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
        ctx.fillRect(28, 114, 244, 124); ctx.strokeRect(28, 114, 244, 124);
        ctx.fillStyle = 'rgba(244,63,94,0.38)'; ctx.strokeStyle = '#FB7185';
        ctx.fillRect(28, 152, 244, 48); ctx.strokeRect(28, 152, 244, 48);
        // Animated hot particles right → and cold particles ← (counter) or → (parallel)
        gfx.drawFlowParticles(ctx, 32, 268, [168, 184], t, 0.48, '#FEF08A');
        gfx.drawFlowParticles(ctx, 32, 268, [132, 220], r.isCounter ? -t : t, 0.42, '#38BDF8');
        ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillStyle = '#FB7185'; ctx.fillText(`${p.thi}°C →`, 52, 146); ctx.fillText(`→ ${r.tho.toFixed(0)}°C`, 244, 146);
        ctx.fillStyle = '#38BDF8'; ctx.fillText(r.isCounter ? `← ${r.tco.toFixed(0)}°C` : `${p.tci}°C →`, 56, 254);
        ctx.fillText(r.isCounter ? `← ${p.tci}°C` : `→ ${r.tco.toFixed(0)}°C`, 244, 254);
        gfx.drawGaugeBox(ctx, `HEAT TRANSFER Q = ${r.qKw.toFixed(1)} kW (ε = ${(r.eps * 100).toFixed(0)}%)`, `LMTD = ${r.lmtd.toFixed(1)}°C | NTU = ${r.ntu.toFixed(2)}`, r.eps, r.isCounter ? '#34D399' : '#FBBF24', 316);
      },
      theory: [
        { kicker: 'Every Refinery, Car Radiator & Gas Turbine Recuperator', title: 'Why Counter-Flow Is the Gold Standard', body: 'For the exact same steel surface area <em>A</em> and temperatures, Counter-Flow always yields a larger Log-Mean Temperature Difference (LMTD), smaller thermal stress, and up to 40% more heat recovery!' },
        { kicker: 'Governing Physics', title: 'The ε–NTU Method for Sizing Exchangers', body: 'When outlet temperatures aren\'t known yet, engineers use <em>NTU = UA/C<sub>min</sub></em> to predict effectiveness <em>&epsilon;</em> directly without iteration!' },
        { kicker: 'Plant Maintenance Rule', title: 'Fouling Factor R_f Degrades U Over Time', body: 'Mineral scale and oil sludge build thermal resistance on tube walls—industrial heat exchangers are routinely oversized by 15–25% for fouling!' }
      ]
    },

    /* ME17 */
    {
      id: 'me17', pill: 'Venturi & Cavitation', tag: 'Fluid Mechanics', appTag: 'Bernoulli Venturi Flowmeter & Cavitation Vapor',
      title: 'Bernoulli Venturi Meter & Cavitation Pressure Lab',
      short: 'Accelerate liquid through a converging-diverging Venturi throat! Measure pressure drop (ΔP) for flow metering—and trigger destructive Cavitation bubbles if throat pressure falls below vapor pressure!',
      subtitle: 'Watch Continuity (A₁V₁ = A₂V₂) and Bernoulli trade pressure for kinetic energy live on manometer columns!',
      appLabel: 'Venturi Pipe & Manometer Columns', schLabel: 'Axial Velocity & Pressure Profile',
      legend: [['V₂ = V₁(D₁/D₂)²', 'Continuity Acceleration'], ['P₂ = P₁−Δq', 'Bernoulli Throat Drop'], ['P₂ < P_vap', 'Cavitation Bubble Danger']],
      formula: 'P<sub>1</sub> + &frac12;&rho;V<sub>1</sub>&sup2; = P<sub>2</sub> + &frac12;&rho;V<sub>2</sub>&sup2; &nbsp;|&nbsp; Q = C<sub>d</sub>A<sub>2</sub>&radic;[2&Delta;P/(&rho;(1&minus;&beta;<sup>4</sup>))]',
      theoryHint: 'Industrial Flow Meters · Carburetors · Ship Propeller & Pump Cavitation Damage',
      params: [
        { k: 'v1', sym: 'V₁', label: 'Inlet Flow Velocity (V₁)', min: 1.0, max: 8.0, step: 0.2, def: 3.0, unit: 'm/s' },
        { k: 'beta', sym: 'D₂/D₁', label: 'Throat Diameter Ratio (β)', min: 0.30, max: 0.80, step: 0.05, def: 0.50, unit: '' },
        { k: 'p1', sym: 'P₁', label: 'Inlet Static Pressure (P₁)', min: 40, max: 350, step: 10, def: 150, unit: 'kPa' },
        { k: 'rho', sym: 'ρ', label: 'Fluid Density (Water=1000)', min: 700, max: 1400, step: 50, def: 1000, unit: 'kg/m³' },
        { k: 'd1', sym: 'D₁', label: 'Main Pipe Diameter (D₁)', min: 50, max: 250, step: 10, def: 120, unit: 'mm' }
      ],
      presets: [
        { name: 'Clean Water Flowmeter', vals: { v1: 3.0, beta: 0.50, p1: 160, rho: 1000, d1: 120 } },
        { name: 'Severe Throat Cavitation!', vals: { v1: 5.4, beta: 0.40, p1: 110, rho: 1000, d1: 120 }, warn: true },
        { name: 'High-Pressure Hydraulic', vals: { v1: 4.0, beta: 0.55, p1: 300, rho: 860, d1: 100 } }
      ],
      compute(p, t) {
        const v2 = p.v1 / (p.beta * p.beta);
        const dpKpa = (0.5 * p.rho * (v2 * v2 - p.v1 * p.v1)) / 1000;
        const p2Raw = p.p1 - dpKpa;
        const pVap = 3.2; // Water vapor pressure at 25°C (kPa abs)
        const cav = p2Raw <= pVap;
        const p2 = Math.max(pVap, p2Raw);
        const qLps = p.v1 * (Math.PI * Math.pow(p.d1 / 2000, 2)) * 1000;
        return {
          v2, dpKpa, p2, p2Raw, cav, qLps,
          status: cav ? '⚠ CAVITATION AT THROAT! (P₂ ≤ Vapor Pressure — Bubbles!)' : `✓ Clean Flow Q = ${qLps.toFixed(1)} L/s (ΔP = ${dpKpa.toFixed(1)} kPa)`,
          tone: cav ? 'warn' : 'good',
          metrics: [
            ['Throat Vel V₂', v2.toFixed(1) + ' m/s'],
            ['Throat Press P₂', p2.toFixed(1) + ' kPa'],
            ['Venturi ΔP', dpKpa.toFixed(1) + ' kPa'],
            ['Flow Rate Q', qLps.toFixed(1) + ' L/s']
          ],
          liveEq: `V₂ = V₁/β² = ${v2.toFixed(1)} m/s | ΔP = ½ρ(V₂²−V₁²) = ${dpKpa.toFixed(1)} kPa → P₂ = ${p2.toFixed(1)} kPa`,
          insight: cav
            ? `<strong>Destructive Cavitation Boiling!</strong> Rapid throat acceleration dropped static pressure down to vapor pressure (${pVap} kPa), boiling cold water into violent collapsing micro-bubbles that pit stainless steel!`
            : `<strong>Precision Metering:</strong> Measuring the differential pressure &Delta;P (${dpKpa.toFixed(1)} kPa) across the Venturi gives exact flow rate <strong>${qLps.toFixed(1)} L/s</strong> with &lt;5% permanent head loss!`,
          topPlot: {
            title: 'AXIAL STATIC PRESSURE P(x) (kPa) ALONG VENTURI PIPE',
            xMin: 0, xMax: 1, yMin: 0, yMax: Math.max(200, p.p1 * 1.15), xLabel: 'Normalized Pipe Length (x/L)', yLabel: 'Press (kPa)',
            shade: { y1: 0, y2: 12, color: 'rgba(244, 63, 94, 0.16)' },
            curves: [{ label: 'Pressure P(x)', color: cav ? '#FB7185' : '#38BDF8', pts: sample(0, 1, 60, u => { const bLoc = 1 - (1 - p.beta) * Math.exp(-Math.pow((u - 0.42) / 0.14, 2)); const vv = p.v1 / (bLoc * bLoc); return Math.max(pVap, p.p1 - (0.5 * p.rho * (vv * vv - p.v1 * p.v1)) / 1000 - (u > 0.45 ? 0.08 * dpKpa * (u - 0.45) : 0)); }) }],
            dot: { x: 0.42, y: p2, color: cav ? '#FB7185' : '#34D399', label: `P₂=${p2.toFixed(0)}kPa` }
          },
          botPlot: {
            title: 'AXIAL FLUID VELOCITY V(x) (m/s) — CONTINUITY SURGE',
            xMin: 0, xMax: 1, yMin: 0, yMax: Math.max(15, Math.ceil(v2 * 1.25 / 5) * 5), xLabel: 'Pipe Position (x/L)', yLabel: 'Vel (m/s)',
            curves: [{ label: 'Velocity V(x)', color: '#34D399', pts: sample(0, 1, 60, u => { const bLoc = 1 - (1 - p.beta) * Math.exp(-Math.pow((u - 0.42) / 0.14, 2)); return p.v1 / (bLoc * bLoc); }) }],
            dot: { x: 0.42, y: v2, color: '#34D399', label: `${v2.toFixed(1)} m/s` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('VENTURI PIPE & CAVITATION MONITOR', 150, 22);
        const cy = 204, r1 = 44, r2 = r1 * p.beta;
        ctx.fillStyle = r.cav ? 'rgba(244,63,94,0.22)' : 'rgba(56,189,248,0.24)';
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(22, cy - r1); ctx.lineTo(86, cy - r1); ctx.lineTo(132, cy - r2); ctx.lineTo(166, cy - r2); ctx.lineTo(222, cy - r1); ctx.lineTo(278, cy - r1);
        ctx.lineTo(278, cy + r1); ctx.lineTo(222, cy + r1); ctx.lineTo(166, cy + r2); ctx.lineTo(132, cy + r2); ctx.lineTo(86, cy + r1); ctx.lineTo(22, cy + r1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Manometer pressure columns above inlet & throat!
        const h1 = (p.p1 / 350) * 86, h2 = (r.p2 / 350) * 86;
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(58, cy - r1 - h1, 12, h1);
        ctx.fillStyle = r.cav ? '#FB7185' : '#34D399'; ctx.fillRect(143, cy - r2 - h2, 12, h2);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.4;
        ctx.strokeRect(58, cy - r1 - 90, 12, 90); ctx.strokeRect(143, cy - r2 - 90, 12, 90);
        gfx.drawFlowParticles(ctx, 26, 274, [cy - r2 * 0.4, cy + r2 * 0.4], t, 0.35 + r.v2 * 0.04, '#E0F2FE');
        if (r.cav) {
          for (let k = 0; k < 6; k++) {
            ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(140 + ((t * 40 + k * 14) % 44), cy + Math.sin(k * 2 + t * 8) * (r2 * 0.6), 3.2, 0, Math.PI * 2); ctx.stroke();
          }
        }
        gfx.drawGaugeBox(ctx, `THROAT P₂ = ${r.p2.toFixed(1)} kPa (VAPOR = 3.2 kPa)`, `V₁=${p.v1} → V₂=${r.v2.toFixed(1)} m/s | Flow ${r.qLps.toFixed(1)} L/s`, 1 - r.p2 / Math.max(10, p.p1), r.cav ? '#FB7185' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Flow Metering & Avoiding Cavitation Erosion', title: 'Why Venturis Beat Sharp Orifice Plates', body: 'A gradual 7&deg; diverging diffuser recovers ~90% of static pressure—saving huge pumping electricity compared to cheap sharp-edged orifice plates!' },
        { kicker: 'Governing Physics', title: 'Cavitation Shockwaves Hit 1,000+ MPa Locally!', body: 'When vapor bubbles sweep into the higher-pressure diverging section, they implode asymmetrically into microscopic liquid jets that chew holes straight through pump impellers and ship propellers!' },
        { kicker: 'Design Safeguard', title: 'Check NPSH Available > NPSH Required', body: 'Always maintain inlet static pressure comfortably above fluid vapor pressure + dynamic velocity head <em>&frac12;&rho;V<sub>2</sub>&sup2;</em>!' }
      ]
    },

    /* ME18 */
    {
      id: 'me18', pill: 'Pipe Moody Flow', tag: 'Internal Fluid Flow', appTag: 'Reynolds Number, Darcy-Weisbach & Moody Chart',
      title: 'Pipe Flow Moody Chart & Darcy–Weisbach Friction Lab',
      short: 'Push oil or water from Laminar (Re < 2300) into Turbulent pipe flow! Watch the velocity profile flatten from parabolic to 1/7th-power and compute exact pumping power loss.',
      subtitle: 'Tune velocity, pipe diameter (D), length, roughness (ε), and viscosity (ν) using the Haaland/Colebrook Moody equation!',
      appLabel: 'Laminar vs Turbulent Velocity Profile', schLabel: 'Moody Friction Factor & Head Loss',
      legend: [['Re = VD/ν', 'Reynolds Flow Regime'], ['f(Re, ε/D)', 'Darcy Friction Factor'], ['h_f', 'Darcy–Weisbach Head Loss']],
      formula: 'h<sub>f</sub> = f&middot;(L/D)&middot;(V&sup2;/2g) &nbsp;|&nbsp; f<sub>lam</sub> = 64/Re &nbsp;|&nbsp; P<sub>pump</sub> = &rho;gQh<sub>f</sub>',
      theoryHint: 'Trans-Continental Oil Pipelines · HVAC Ducts · Why Diameter D⁵ Rules Pump Power',
      params: [
        { k: 'V', sym: 'V', label: 'Mean Flow Velocity (V)', min: 0.1, max: 6.0, step: 0.1, def: 2.0, unit: 'm/s' },
        { k: 'D', sym: 'D', label: 'Pipe Inner Diameter (D)', min: 20, max: 300, step: 10, def: 100, unit: 'mm' },
        { k: 'eps', sym: 'ε', label: 'Wall Roughness (ε)', min: 0.002, max: 2.0, step: 0.05, def: 0.05, unit: 'mm' },
        { k: 'nu', sym: 'ν', label: 'Kinematic Viscosity (ν, Water=1)', min: 0.5, max: 80, step: 1, def: 1.0, unit: 'cSt' },
        { k: 'L', sym: 'L', label: 'Pipeline Length (L)', min: 10, max: 500, step: 10, def: 100, unit: 'm' }
      ],
      presets: [
        { name: 'Smooth Turbulent Water', vals: { V: 2.0, D: 100, eps: 0.045, nu: 1.0, L: 100 } },
        { name: 'Laminar Heavy Oil (Re<2300)', vals: { V: 0.8, D: 80, eps: 0.05, nu: 55, L: 100 } },
        { name: 'Rusty Old Cast-Iron Pipe!', vals: { V: 4.0, D: 80, eps: 1.5, nu: 1.0, L: 200 }, warn: true }
      ],
      compute(p, t) {
        const dM = p.D / 1000, nuSI = p.nu * 1e-6;
        const Re = (p.V * dM) / nuSI;
        const relR = (p.eps / 1000) / dM;
        const evalF = (re) => re < 2300 ? 64 / Math.max(10, re) : Math.pow(-1.8 * Math.log10(Math.pow(relR / 3.7, 1.11) + 6.9 / re), -2);
        const f = evalF(Re);
        const hf = f * (p.L / dM) * ((p.V * p.V) / (2 * 9.81));
        const Q = p.V * (Math.PI * dM * dM / 4);
        const pKw = (1000 * 9.81 * Q * hf) / 1000;
        const regime = Re < 2300 ? 'Laminar (Parabolic)' : (Re < 4000 ? 'Transitional' : 'Turbulent (Flat Core)');
        return {
          Re, relR, f, hf, Q, pKw, regime,
          status: Re < 2300 ? `Laminar Flow (Re = ${Math.round(Re)}, f = 64/Re)` : (hf > 35 ? `⚠ High Friction Loss (h_f = ${hf.toFixed(1)} m!)` : `✓ Turbulent Flow (f = ${f.toFixed(4)}, h_f = ${hf.toFixed(1)} m)`),
          tone: hf > 35 ? 'warn' : (Re < 2300 ? 'blue' : 'good'),
          metrics: [
            ['Reynolds (Re)', Re > 1e5 ? (Re / 1e5).toFixed(2) + '×10⁵' : Math.round(Re) + ''],
            ['Friction f', f.toFixed(4)],
            ['Head Loss h_f', hf.toFixed(2) + ' m'],
            ['Pump Power', pKw.toFixed(2) + ' kW']
          ],
          liveEq: `Re=${Math.round(Re)} (${regime}) | ε/D=${relR.toFixed(4)} → f=${f.toFixed(4)} | h_f=${hf.toFixed(1)}m (${pKw.toFixed(2)} kW)`,
          insight: `<strong>The D<sup>5</sup> Pipeline Law!</strong> For fixed flow rate Q, friction head loss scales inversely as <strong>1 / D<sup>5</sup></strong>! Increasing pipe diameter by just 20% slashes lifetime pumping electricity by <strong>60%</strong>!`,
          topPlot: {
            title: 'MOODY CHART — FRICTION FACTOR f vs log₁₀(Re)',
            xMin: 2.5, xMax: 6.5, yMin: 0.01, yMax: 0.08, xLabel: 'log₁₀ Reynolds Number (Re)', yLabel: 'Friction f',
            curves: [{ label: `ε/D=${relR.toFixed(4)}`, color: '#38BDF8', pts: sample(2.5, 6.5, 75, lg => Math.min(0.08, evalF(Math.pow(10, lg)))) }],
            dot: { x: Math.max(2.5, Math.min(6.5, Math.log10(Math.max(300, Re)))), y: Math.min(0.08, f), color: hf > 35 ? '#FB7185' : '#34D399', label: `f=${f.toFixed(3)}` }
          },
          botPlot: {
            title: 'FRICTION HEAD LOSS h_f (m) vs FLOW VELOCITY V (m/s)',
            xMin: 0.1, xMax: 6.0, yMin: 0, yMax: Math.max(25, Math.ceil(hf * 1.4 / 10) * 10), xLabel: 'Velocity V (m/s)', yLabel: 'h_f (m)',
            curves: [{ label: 'Head Loss h_f', color: '#FBBF24', pts: sample(0.2, 6.0, 50, v => { const r2 = (v * dM) / nuSI; return Math.min(200, evalF(r2) * (p.L / dM) * (v * v / 19.62)); }) }],
            dot: { x: p.V, y: Math.min(200, hf), color: '#FBBF24', label: `${hf.toFixed(1)} m` }
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`PIPE PROFILE: ${r.regime.toUpperCase()}`, 150, 22);
        const y0 = 114, h = 128, cy = y0 + h / 2;
        ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.fillRect(24, y0, 252, h);
        ctx.strokeStyle = p.eps > 0.5 ? '#FB7185' : '#94A3B8'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(24, y0); ctx.lineTo(276, y0); ctx.moveTo(24, y0 + h); ctx.lineTo(276, y0 + h); ctx.stroke();
        // Draw Laminar parabolic vs Turbulent 1/7th velocity vectors!
        const isLam = r.Re < 2300;
        for (let i = 1; i <= 7; i++) {
          const u = (i / 8) * 2 - 1; // -1..1
          const vProf = isLam ? (1 - u * u) : Math.pow(Math.max(0.01, 1 - Math.abs(u)), 1 / 7);
          const yy = cy + u * (h / 2 - 4);
          gfx.drawArrow(ctx, 74, yy, 74 + 20 + vProf * 118, yy, isLam ? '#34D399' : '#38BDF8', 2.2);
        }
        gfx.drawFlowParticles(ctx, 28, 272, [cy - 34, cy, cy + 34], t, 0.2 + p.V * 0.12, '#E0F2FE');
        gfx.drawGaugeBox(ctx, `HEAD LOSS h_f = ${r.hf.toFixed(1)} m | PUMP = ${r.pKw.toFixed(2)} kW`, `Re = ${Math.round(r.Re)} | Darcy f = ${r.f.toFixed(4)}`, Math.min(1, r.hf / 50), r.hf > 35 ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Why Water Mains Keep Velocity Near 1.5–2.5 m/s', title: 'Balancing Pipe Capital Cost vs 30-Year Electricity Cost', body: 'Pumping power scales with <em>V<sup>3</sup></em> (or <em>1/D<sup>5</sup></em>)! Sizing pipes slightly larger saves enormous electricity over a plant\'s 30-year operating life.' },
        { kicker: 'Governing Physics', title: 'Laminar (Parabolic) vs Turbulent (Blunt) Profiles', body: 'In laminar oil flow, roughness &epsilon; doesn\'t matter at all (<em>f = 64/Re</em>)! At high turbulent Reynolds numbers, wall roughness completely dominates friction factor!' },
        { kicker: 'Pipeline Rule', title: 'Watch for Corrosion Scaling Over Years', body: 'Old rusted steel pipes can triple friction factor <em>f</em> over 20 years—requiring regular pigging or epoxy lining!' }
      ]
    },

    /* ME19 */
    {
      id: 'me19', pill: 'Pump Operating Pt', tag: 'Turbomachinery', appTag: 'Centrifugal Pump H–Q Curve, Affinity Laws & BEP',
      title: 'Centrifugal Pump Curve, System Head & Affinity Lab',
      short: 'Control a variable-speed VFD centrifugal pump! Watch Pump H–Q intersect the Pipe System Curve live—demonstrating why VFD speed control saves 50%+ electricity over throttling valves!',
      subtitle: 'Apply the Pump Affinity Laws (Q ∝ N, H ∝ N², P ∝ N³) to track Best Efficiency Point (BEP) and shaft power in real time.',
      appLabel: 'Spinning Centrifugal Pump Impeller', schLabel: 'Pump H–Q vs System Curve Intersection',
      legend: [['H–Q Pump', 'Centrifugal Head Curve'], ['H_sys', 'Static + K·Q² Pipe Curve'], ['P ∝ N³', 'VFD Cube Law Savings']],
      formula: 'Q<sub>2</sub>/Q<sub>1</sub> = N<sub>2</sub>/N<sub>1</sub> &nbsp;|&nbsp; H<sub>2</sub>/H<sub>1</sub> = (N<sub>2</sub>/N<sub>1</sub>)&sup2; &nbsp;|&nbsp; P<sub>2</sub>/P<sub>1</sub> = (N<sub>2</sub>/N<sub>1</sub>)<sup>3</sup>',
      theoryHint: 'Industrial VFD Pumps · Best Efficiency Point (BEP) · HVAC Chilled-Water Loops',
      params: [
        { k: 'N', sym: 'RPM', label: 'VFD Impeller Speed (N)', min: 900, max: 3200, step: 50, def: 2400, unit: 'RPM' },
        { k: 'hst', sym: 'H_st', label: 'Static Elevation Lift (H_st)', min: 0, max: 45, step: 2, def: 14, unit: 'm' },
        { k: 'ksys', sym: 'K_sys', label: 'Pipe Friction / Valve Throttle', min: 0.01, max: 0.14, step: 0.005, def: 0.035, unit: 's²/L²' },
        { k: 'd2', sym: 'D₂', label: 'Impeller Diameter (D₂)', min: 140, max: 260, step: 10, def: 200, unit: 'mm' },
        { k: 'rho', sym: 'ρ', label: 'Fluid Density (Water=1000)', min: 750, max: 1300, step: 50, def: 1000, unit: 'kg/m³' }
      ],
      presets: [
        { name: 'Optimal BEP (2400 RPM)', vals: { N: 2400, hst: 14, ksys: 0.035, d2: 200, rho: 1000 } },
        { name: 'VFD Slow-Down (50% Power!)', vals: { N: 1850, hst: 10, ksys: 0.035, d2: 200, rho: 1000 } },
        { name: 'Dead-Head Valve Shutoff!', vals: { N: 2400, hst: 42, ksys: 0.13, d2: 180, rho: 1000 }, warn: true }
      ],
      compute(p, t) {
        const nr = p.N / 2400, dr = p.d2 / 200;
        const hShut = 48 * nr * nr * dr * dr;
        const qMax = 44 * nr * dr;
        const pumpH = (q) => Math.max(0, hShut * (1 - Math.pow(q / Math.max(1, qMax), 2)));
        const sysH = (q) => p.hst + p.ksys * q * q;
        // Exact analytical operating point where pumpH(Q) = sysH(Q)
        const deadhead = hShut <= p.hst;
        const qOp = deadhead ? 0 : Math.sqrt((hShut - p.hst) / (hShut / (qMax * qMax) + p.ksys));
        const hOp = sysH(qOp);
        const qBep = 0.66 * qMax;
        const eff = deadhead ? 0 : Math.max(0.18, 0.84 * (1 - Math.pow((qOp - qBep) / Math.max(5, qBep), 2)));
        const pKw = deadhead ? (0.4 * hShut * 0.08) : ((p.rho * 9.81 * (qOp / 1000) * hOp) / eff) / 1000;
        return {
          hShut, qMax, qOp, hOp, eff, pKw, deadhead, pumpH, sysH,
          status: deadhead ? '⚠ DEAD-HEADED! Pump Cannot Overcome Static Lift!' : `✓ Operating Point: ${qOp.toFixed(1)} L/s at ${hOp.toFixed(1)} m (η=${(eff * 100).toFixed(0)}%)`,
          tone: deadhead ? 'warn' : (eff > 0.72 ? 'good' : 'amber'),
          metrics: [
            ['Flow Rate Q', qOp.toFixed(1) + ' L/s'],
            ['Pump Head H', hOp.toFixed(1) + ' m'],
            ['Efficiency η', (eff * 100).toFixed(1) + '%'],
            ['Shaft Power', pKw.toFixed(2) + ' kW']
          ],
          liveEq: `H_shut=${hShut.toFixed(1)}m | Operating Q=${qOp.toFixed(1)} L/s, H=${hOp.toFixed(1)}m | Power=${pKw.toFixed(2)} kW (∝ N³)`,
          insight: deadhead
            ? `<strong>Zero-Flow Dead-Head!</strong> Shutoff head (${hShut.toFixed(1)} m) is below static lift (${p.hst} m)—the impeller churns hot water with zero output! Raise <strong>VFD RPM</strong> or impeller diameter!`
            : `<strong>VFD Cube-Law Energy Savings:</strong> Dropping RPM by 20% cuts flow by 20%—but slashes shaft electricity by nearly <strong>50%</strong> (0.8<sup>3</sup> = 0.51), beating wasteful throttling valves every time!`,
          topPlot: {
            title: 'PUMP H–Q CURVE vs PIPE SYSTEM CURVE (OPERATING POINT)',
            xMin: 0, xMax: 60, yMin: 0, yMax: Math.max(70, Math.ceil(hShut * 1.15 / 10) * 10), xLabel: 'Flow Rate Q (L/s)', yLabel: 'Head H (m)',
            curves: [
              { label: `Pump (${p.N} RPM)`, color: '#38BDF8', pts: sample(0, Math.min(60, qMax), 55, pumpH) },
              { label: 'Pipe System', color: '#FBBF24', dashed: true, pts: sample(0, 60, 55, q => Math.min(140, sysH(q))) }
            ],
            dot: { x: Math.min(60, qOp), y: Math.min(140, hOp), color: deadhead ? '#FB7185' : '#34D399', label: `(${qOp.toFixed(1)}, ${hOp.toFixed(0)}m)` }
          },
          scope: {
            title: 'LIVE PUMP TELEMETRY — Flow Q (L/s) vs Shaft Power (kW)', yLabel: 'Val', yMax: 60, unit: '',
            a: qOp + 0.3 * Math.sin(t * 3), b: pKw, aLbl: 'Flow L/s', bLbl: 'Power kW', aCol: '#38BDF8', bCol: '#FBBF24'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`CENTRIFUGAL IMPELLER (${p.N} RPM)`, 150, 22);
        const cx = 148, cy = 182, rad = 44 + (p.d2 / 260) * 24;
        // Volute spiral casing + top discharge pipe
        ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, rad + 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillRect(cx + rad - 10, 62, 22, cy - 62); ctx.strokeRect(cx + rad - 10, 62, 22, cy - 62);
        // Spinning curved backward-swept impeller vanes!
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (0.6 + p.N / 900));
        ctx.strokeStyle = r.deadhead ? '#FB7185' : '#38BDF8'; ctx.lineWidth = 3.2;
        for (let b = 0; b < 6; b++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(rad * 0.55, 14, rad, -4); ctx.stroke();
        }
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        gfx.drawGaugeBox(ctx, `FLOW = ${r.qOp.toFixed(1)} L/s @ ${r.hOp.toFixed(1)} m HEAD`, `Efficiency η = ${(r.eff * 100).toFixed(1)}% | Shaft ${r.pKw.toFixed(2)} kW`, r.eff, r.deadhead ? '#FB7185' : '#34D399', 316);
      },
      theory: [
        { kicker: 'Pumps Consume ~20% of Global Industrial Electricity!', title: 'Why VFD Speed Control Beats Throttling Valves', body: 'Throttling a discharge valve wastes pressure as heat—whereas slowing the motor with a Variable Frequency Drive (VFD) leverages the <strong>Affinity Cube Law (P &prop; N<sup>3</sup>)</strong> for massive energy savings!' },
        { kicker: 'Governing Physics', title: 'Stay Within 70–120% of Best Efficiency Point (BEP)', body: 'Operating far left or right of BEP creates violent hydraulic recirculation, radial shaft loads, and premature mechanical seal failure!' },
        { kicker: 'Maintenance Check', title: 'Impeller Trimming Fine-Tunes Oversized Pumps', body: 'Machining 10% off impeller outer diameter <em>D<sub>2</sub></em> permanently lowers head by ~19% and power by ~27% without buying a new pump!' }
      ]
    },

    /* ME20 */
    {
      id: 'me20', pill: 'Pelton Turbine', tag: 'Hydro-Turbomachinery', appTag: 'High-Head Pelton Impulse Hydro-Turbine',
      title: 'Pelton Impulse Hydro-Turbine Velocity Triangle Lab',
      short: 'Fire a high-pressure mountain water jet onto spinning Pelton splitter buckets! Discover why hydraulic efficiency hits its exact parabolic peak when bucket speed u = 0.5 · V₁!',
      subtitle: 'Tune hydro head (H), jet diameter, bucket deflection angle (β₂), and wheel speed ratio (u/V₁) to maximize megawatt hydroelectric output!',
      appLabel: 'Spinning Pelton Runner & Water Jet', schLabel: 'Bucket Velocity Triangle & η(u/V₁)',
      legend: [['V₁ = C_v√2gH', 'Nozzle Water Jet Speed'], ['u / V₁ = 0.5', 'Peak Efficiency Ratio'], ['β₂ ≈ 165°', 'Bucket Jet Deflection']],
      formula: 'P = &rho;Q&middot;u(V<sub>1</sub>&minus;u)(1&minus;k&middot;cos&beta;<sub>2</sub>) &nbsp;|&nbsp; &eta;<sub>max</sub> at u/V<sub>1</sub> = 0.5',
      theoryHint: 'Alpine & Himalayan High-Head Hydro Plants (H > 300 m) · Spear-Valve Jet Control',
      params: [
        { k: 'phi', sym: 'u/V₁', label: 'Bucket Speed Ratio (u / V₁)', min: 0.05, max: 0.95, step: 0.02, def: 0.48, unit: '' },
        { k: 'H', sym: 'H', label: 'Net Hydro Head (H)', min: 50, max: 800, step: 25, def: 350, unit: 'm' },
        { k: 'd', sym: 'd_jet', label: 'Water Jet Diameter (d)', min: 40, max: 200, step: 10, def: 100, unit: 'mm' },
        { k: 'b2', sym: 'β₂', label: 'Bucket Deflection Angle (β₂)', min: 120, max: 175, step: 5, def: 165, unit: '°' },
        { k: 'kb', sym: 'k_f', label: 'Bucket Friction Factor (k)', min: 0.70, max: 0.98, step: 0.02, def: 0.92, unit: '' }
      ],
      presets: [
        { name: 'Peak Hydro Efficiency (u/V₁=0.5)', vals: { phi: 0.48, H: 350, d: 100, b2: 165, kb: 0.92 } },
        { name: 'Stalled Runner (Max Torque!)', vals: { phi: 0.05, H: 350, d: 100, b2: 165, kb: 0.92 } },
        { name: 'Runaway Overspeed (u→V₁!)', vals: { phi: 0.92, H: 350, d: 100, b2: 165, kb: 0.92 }, warn: true }
      ],
      compute(p, t) {
        const cv = 0.98;
        const v1 = cv * Math.sqrt(2 * 9.81 * p.H);
        const u = p.phi * v1;
        const A = (Math.PI * Math.pow(p.d / 1000, 2)) / 4;
        const Q = A * v1;
        const b2Rad = (p.b2 * Math.PI) / 180;
        const deflFactor = 1 - p.kb * Math.cos(b2Rad);
        const forceKn = (1000 * Q * (v1 - u) * deflFactor) / 1000;
        const pMw = (forceKn * u) / 1000;
        const pHydMw = (1000 * 9.81 * Q * p.H) / 1e6;
        const eta = (pMw / Math.max(0.01, pHydMw)) * 100;
        const nearPeak = Math.abs(p.phi - 0.5) < 0.08;
        return {
          v1, u, Q, forceKn, pMw, pHydMw, eta, nearPeak, deflFactor,
          status: nearPeak ? `✓ Peak Hydro Efficiency (${eta.toFixed(1)}%, ${pMw.toFixed(2)} MW!)` : (p.phi > 0.8 ? '⚠ Runaway Speed — Near Zero Torque!' : `Hydraulic Efficiency ${eta.toFixed(1)}%`),
          tone: nearPeak ? 'good' : (p.phi > 0.8 ? 'warn' : 'blue'),
          metrics: [
            ['Jet Speed V₁', v1.toFixed(1) + ' m/s'],
            ['Hydro Power P', pMw.toFixed(2) + ' MW'],
            ['Hydraulic Eff η', eta.toFixed(1) + '%'],
            ['Bucket Force F', forceKn.toFixed(1) + ' kN']
          ],
          liveEq: `V₁=${v1.toFixed(1)}, u=${u.toFixed(1)} m/s | F=${forceKn.toFixed(1)} kN → P=${pMw.toFixed(2)} MW (η=${eta.toFixed(1)}%)`,
          insight: nearPeak
            ? `<strong>Exact Half-Speed Optimum!</strong> Running buckets at <strong>u = 0.5 V₁</strong> leaves the exiting water almost motionless—extracting <strong>${eta.toFixed(1)}%</strong> (${pMw.toFixed(2)} MW) of the mountain jet's kinetic energy!`
            : `<strong>Torque vs Power Trade-Off:</strong> Stalled buckets (u=0) feel maximum force but produce zero power (P=F&middot;u=0); runaway buckets (u=V₁) escape the jet and also produce zero power!`,
          topPlot: {
            title: 'HYDRAULIC EFFICIENCY PARABOLA η (%) vs SPEED RATIO u / V₁',
            xMin: 0, xMax: 1.0, yMin: 0, yMax: 100, xLabel: 'Bucket Speed Ratio (u / V₁)', yLabel: 'η (%)',
            curves: [{ label: `β₂ = ${p.b2}°`, color: '#38BDF8', pts: sample(0, 1, 60, ph => 2 * cv * cv * ph * (1 - ph) * deflFactor * 100) }],
            dot: { x: p.phi, y: eta, color: nearPeak ? '#34D399' : '#FBBF24', label: `η=${eta.toFixed(1)}%` }
          },
          scope: {
            title: 'LIVE GENERATOR OUTPUT — Shaft MW vs Hydraulic Input MW', yLabel: 'MW', yMax: Math.max(4, Math.ceil(pHydMw * 1.25)), unit: 'MW',
            a: pMw + 0.04 * Math.sin(t * 3), b: pHydMw, aLbl: 'Shaft MW', bLbl: 'Jet MW', aCol: '#34D399', bCol: '#38BDF8'
          }
        };
      },
      drawRig(ctx, p, r, t, mode, gfx) {
        ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`PELTON IMPULSE TURBINE (H = ${p.H} m)`, 150, 22);
        const cx = 166, cy = 166, rad = 64;
        // High-speed water jet nozzle striking bottom bucket tangentially!
        ctx.fillStyle = '#475569'; ctx.fillRect(18, cy + rad - 14, 48, 22);
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(66, cy + rad - 8, 96, 10);
        gfx.drawFlowParticles(ctx, 66, 166, [cy + rad - 3], t, 0.55 + r.v1 / 120, '#E0F2FE');
        // Spinning Pelton runner wheel + double-cupped buckets
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-t * (0.2 + p.phi * 2.8));
        ctx.fillStyle = 'rgba(251,191,36,0.18)'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, rad - 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let b = 0; b < 12; b++) {
          ctx.rotate(Math.PI / 6);
          ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(0, rad, 8, Math.PI, 0); ctx.fill();
        }
        ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        gfx.drawGaugeBox(ctx, `OUTPUT = ${r.pMw.toFixed(2)} MW | EFFICIENCY = ${r.eta.toFixed(1)}%`, `Jet ${r.v1.toFixed(0)} m/s | Bucket ${r.u.toFixed(0)} m/s | Force ${r.forceKn.toFixed(0)} kN`, r.eta / 100, r.nearPeak ? '#34D399' : '#38BDF8', 316);
      },
      theory: [
        { kicker: 'Powering Alpine & Himalayan Mega-Hydro Stations (>1000 m Head)', title: 'Why Pelton Buckets Deflect Water 165° — Not 180°!', body: 'Theoretical efficiency peaks at 180&deg; reversal, but exiting water would slam right into the back of the next bucket! Real Pelton splitters use <strong>165&deg;</strong> double-cups to deflect water cleanly sideways while balancing axial thrust to zero!' },
        { kicker: 'Governing Physics', title: 'Momentum Transfer Maxes Out at u = 0.5 V₁', body: 'Setting <em>dP/du = 0</em> on <em>P &prop; u(V<sub>1</sub>&minus;u)</em> gives exact peak at <em>u = V<sub>1</sub>/2</em>—achieving &gt;90% real hydraulic efficiency in modern multi-jet Pelton turbines!' },
        { kicker: 'Turbine Selection Rule', title: 'Pelton vs Francis vs Kaplan', body: 'Use <strong>Pelton</strong> for high head &amp; low flow (&gt;300 m), <strong>Francis</strong> for medium head (50–300 m), and <strong>Kaplan</strong> propeller turbines for low-head rivers (&lt;50 m)!' }
      ]
    }
  ];

  window.registerCoreLabs('mech', MECH_LABS);
})();
