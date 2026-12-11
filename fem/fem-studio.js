/* ============================================================================
 * kapushenoy.com/fem — Interactive FEM Academy & FEA Workbench Studio
 * Renders all 7 progressive FEM levels on high-DPI dark-slate canvases with:
 *  - ANSYS-style rainbow/viridis contour colorbars & deformed mesh overlays
 *  - Interactive Click-to-Build 2D Truss CAD Editor (Nodes, Members, Supports, Loads)
 *  - Glass-Box Matrix Inspector (Local [k^(e)], Global [K], {F}, {u}, Reactions)
 *  - Live 60 FPS Load-Ramp & Modal Vibration Animation
 *  - One-click CSV Lab Report Export & JSON Model Save/Load
 * ============================================================================ */

window.FEMStudio = (function () {
  'use strict';

  const S = window.FEMSolver;
  const isSolid3D = (lv) => lv === 'solid3d' || lv === 'torsion3d' || lv === 'lbracket3d' || lv === 'wingbox3d';

  /* ---------- ANSYS-Style Rainbow / Thermal Color Map ---------- */
  function femColor(t, palette) {
    const v = Math.max(0, Math.min(1, t));
    if (palette === 'thermal') {
      // Deep indigo -> magenta -> amber -> white-hot yellow
      const stops = [
        [15, 23, 82], [59, 130, 246], [16, 185, 129], [245, 158, 11], [239, 68, 68], [254, 240, 138]
      ];
      const idx = v * (stops.length - 1);
      const i0 = Math.min(stops.length - 2, Math.floor(idx));
      const f = idx - i0;
      const c0 = stops[i0], c1 = stops[i0 + 1];
      return `rgb(${Math.round(c0[0] + (c1[0] - c0[0]) * f)},${Math.round(c0[1] + (c1[1] - c0[1]) * f)},${Math.round(c0[2] + (c1[2] - c0[2]) * f)})`;
    }
    // Classic FEA Structural Rainbow: Deep Blue -> Cyan -> Green -> Yellow -> Red
    const stops = [
      [30, 64, 175], [14, 165, 233], [16, 185, 129], [250, 204, 21], [249, 115, 22], [225, 29, 72]
    ];
    const idx = v * (stops.length - 1);
    const i0 = Math.min(stops.length - 2, Math.floor(idx));
    const f = idx - i0;
    const c0 = stops[i0], c1 = stops[i0 + 1];
    return `rgb(${Math.round(c0[0] + (c1[0] - c0[0]) * f)},${Math.round(c0[1] + (c1[1] - c0[1]) * f)},${Math.round(c0[2] + (c1[2] - c0[2]) * f)})`;
  }

  function fmtNum(v) {
    if (!isFinite(v)) return '0';
    const a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 1e6 || (a > 0 && a < 1e-2)) return v.toExponential(2);
    if (a >= 100) return v.toFixed(1);
    if (a >= 10) return v.toFixed(2);
    return v.toFixed(3);
  }

  /* ---------- Preset 2D Truss Models for Interactive CAD Workbench ---------- */
  const TRUSS_PRESETS = {
    pratt: {
      name: 'Pratt Bridge Truss (6 Nodes · 9 Members)',
      nodes: [
        { x: 0, y: 0, fixX: true, fixY: true, fx: 0, fy: 0 },
        { x: 2, y: 0, fixX: false, fixY: false, fx: 0, fy: -45 },
        { x: 4, y: 0, fixX: false, fixY: false, fx: 0, fy: -60 },
        { x: 6, y: 0, fixX: false, fixY: true, fx: 0, fy: 0 },
        { x: 2, y: 2, fixX: false, fixY: false, fx: 0, fy: 0 },
        { x: 4, y: 2, fixX: false, fixY: false, fx: 0, fy: 0 }
      ],
      elements: [
        { i: 0, j: 1, A_cm2: 14 }, { i: 1, j: 2, A_cm2: 14 }, { i: 2, j: 3, A_cm2: 14 },
        { i: 0, j: 4, A_cm2: 14 }, { i: 4, j: 5, A_cm2: 14 }, { i: 5, j: 3, A_cm2: 14 },
        { i: 1, j: 4, A_cm2: 12 }, { i: 2, j: 5, A_cm2: 12 }, { i: 1, j: 5, A_cm2: 12 }
      ]
    },
    crane: {
      name: 'Cantilever Crane Boom (5 Nodes · 7 Members)',
      nodes: [
        { x: 0, y: 0, fixX: true, fixY: true, fx: 0, fy: 0 },
        { x: 0, y: 2, fixX: true, fixY: true, fx: 0, fy: 0 },
        { x: 2, y: 0.4, fixX: false, fixY: false, fx: 0, fy: -20 },
        { x: 2, y: 1.8, fixX: false, fixY: false, fx: 0, fy: 0 },
        { x: 4.2, y: 1.0, fixX: false, fixY: false, fx: 0, fy: -55 }
      ],
      elements: [
        { i: 0, j: 2, A_cm2: 14 }, { i: 1, j: 3, A_cm2: 14 }, { i: 2, j: 3, A_cm2: 12 },
        { i: 0, j: 3, A_cm2: 12 }, { i: 2, j: 4, A_cm2: 14 }, { i: 3, j: 4, A_cm2: 14 },
        { i: 1, j: 2, A_cm2: 10 }
      ]
    },
    warren: {
      name: 'Warren Roof Truss (7 Nodes · 11 Members)',
      nodes: [
        { x: 0, y: 0, fixX: true, fixY: true, fx: 0, fy: 0 },
        { x: 2, y: 0, fixX: false, fixY: false, fx: 0, fy: -30 },
        { x: 4, y: 0, fixX: false, fixY: false, fx: 0, fy: -40 },
        { x: 6, y: 0, fixX: false, fixY: true, fx: 0, fy: 0 },
        { x: 1, y: 1.7, fixX: false, fixY: false, fx: 0, fy: -15 },
        { x: 3, y: 1.7, fixX: false, fixY: false, fx: 0, fy: -25 },
        { x: 5, y: 1.7, fixX: false, fixY: false, fx: 0, fy: -15 }
      ],
      elements: [
        { i: 0, j: 1, A_cm2: 12 }, { i: 1, j: 2, A_cm2: 12 }, { i: 2, j: 3, A_cm2: 12 },
        { i: 4, j: 5, A_cm2: 12 }, { i: 5, j: 6, A_cm2: 12 },
        { i: 0, j: 4, A_cm2: 12 }, { i: 4, j: 1, A_cm2: 12 }, { i: 1, j: 5, A_cm2: 12 },
        { i: 5, j: 2, A_cm2: 12 }, { i: 2, j: 6, A_cm2: 12 }, { i: 6, j: 3, A_cm2: 12 }
      ]
    },
    textbook3: {
      name: 'Classic 3-Bar Textbook Truss (4 Nodes)',
      nodes: [
        { x: 0, y: 0, fixX: true, fixY: true, fx: 0, fy: 0 },
        { x: 3, y: 0, fixX: false, fixY: true, fx: 0, fy: 0 },
        { x: 1.5, y: 2.2, fixX: false, fixY: false, fx: 30, fy: -50 },
        { x: 4.5, y: 2.2, fixX: false, fixY: false, fx: 0, fy: -35 }
      ],
      elements: [
        { i: 0, j: 1, A_cm2: 10 }, { i: 0, j: 2, A_cm2: 10 },
        { i: 1, j: 2, A_cm2: 10 }, { i: 1, j: 3, A_cm2: 10 }, { i: 2, j: 3, A_cm2: 10 }
      ]
    }
  };

  /* ---------- Studio State ---------- */
  const state = {
    level: 'springs',
    animOn: true,
    t: 0,
    scale: 1.0,
    showDeformed: true,
    showMesh: true,
    hoverInfo: null,
    lastResult: null,
    // Level 1: Springs
    springs: { k1: 120, k2: 200, k3: 150, F2: 400, F3: 250, F4: 600, fixRight: false },
    // Level 2: 1D Bar
    bar: { E: 200, L: 2.0, A1: 24, A2: 10, P: 80, q: 20, dT: 40, alpha: 12, nElem: 4, quadratic: false, fixRight: false },
    // Level 3: 2D Truss Workbench
    truss: {
      preset: 'pratt',
      mat: 'steel',
      area: 14,
      loadScale: 1.0,
      tool: 'select', // 'select' | 'addNode' | 'addMember' | 'toggleSupport' | 'applyLoad' | 'delete'
      pendingNode: -1,
      selectedNode: -1,
      nodes: JSON.parse(JSON.stringify(TRUSS_PRESETS.pratt.nodes)),
      elements: JSON.parse(JSON.stringify(TRUSS_PRESETS.pratt.elements))
    },
    // Level 4: 2D Beam
    beam: { L: 4.0, E: 200, I_cm4: 1800, h_mm: 200, P_kN: 25, xP_frac: 0.65, q_kNm: 8, nElem: 6, bc: 'ss' },
    // Level 5: 2D Plane Stress
    plate: { geom: 'hole', density: 2, E: 200, nu: 0.30, t_mm: 10, load_kN: 120, field: 'vm' },
    // Level 6: Modal Beam
    modal: { L: 1.2, E: 69, rho: 2700, b_mm: 40, h_mm: 8, nElem: 6, bc: 'cant', activeMode: 0 },
    // Level 7: Thermal 2D
    thermal: { L: 0.24, H: 0.12, density: 2, kMat: 167, Tbase: 180, hConv: 45, Tinf: 25, qGen: 0 },
    // Level 8: 3D Solid Cantilever Block (HEX8)
    solid3d: { mat: 'al6061', nx: 5, ny: 2, nz: 2, Fy_kN: 25, Fx_kN: 0, field: 'vm' },
    // Level 9: 3D Torsion Bar (HEX8)
    torsion3d: { mat: 'steel', nx: 5, ny: 2, nz: 2, T_kNm: 6, field: 'tau' },
    // Level 10: 3D Aerospace L-Bracket (HEX8)
    lbracket3d: { mat: 'ti64', Fy_kN: 18, Fz_kN: 8, field: 'vm' },
    // Level 11: 3D Hollow Aerospace Wing Torque Box (HEX8)
    wingbox3d: { mat: 'al6061', nx: 5, Lift_kN: 22, Torque_kNm: 4, field: 'vm' },
    // Level 12: 2D Rigid Portal Frame (3 DOFs/Node)
    frame2d: { L: 5.0, H: 3.5, Fh_kN: 35, q_kNm: 14, I_cm4: 2400, fixBase: true },
    // Interactive 3D Orbit Camera for Levels 8-11
    cam3d: { yaw: 0.58, pitch: 0.34, dragging: false, lx: 0, ly: 0 }
  };

  /* ---------- Level Metadata (Progressive Curriculum Ladder) ---------- */
  const LEVELS = {
    springs: {
      num: 'Level 01',
      title: '1D Spring Elements & Direct Stiffness Assembly',
      subtitle: 'Master the bedrock of every FEA software: discretizing into nodes & elements, forming [k^(e)], assembling the Global Stiffness Matrix [K], applying boundary conditions, and solving [K]{u} = {F}.',
      formula: '[k<sup>(e)</sup>] = k<sub>e</sub> [ 1 &minus;1 ; &minus;1 1 ] &nbsp;|&nbsp; [K]{u} = {F} &nbsp;|&nbsp; U = &frac12;{u}<sup>T</sup>[K]{u}',
      theory: [
        { k: 'Step 1 · Discretization', t: 'Why Engineers Break Continua into Elements', b: 'Real aircraft wings and engine blocks have infinite degrees of freedom. FEM divides them into finite nodes linked by simple algebraic stiffness matrices [k<sup>(e)</sup>] that computers solve in milliseconds!' },
        { k: 'Step 2 · Global Assembly', t: 'Direct Stiffness Superposition at Shared Nodes', b: 'Wherever Element 1 and Element 2 meet at Node 2, their stiffnesses literally ADD: <em>K<sub>22</sub> = k<sub>1</sub> + k<sub>2</sub></em>. Watch the color-coded matrix below update live!' },
        { k: 'Step 3 · Boundary Conditions', t: 'Why Unconstrained [K] Is Always Singular', b: 'Without pinning at least one node (u<sub>1</sub> = 0), the whole system can drift rigidly through space (det[K] = 0). Applying supports removes rigid-body modes and makes [K] invertible!' }
      ]
    },
    bar: {
      num: 'Level 02',
      title: '1D Tapered Bar, Shape Functions & Thermal Stress',
      subtitle: 'Step from discrete springs to continuous elasticity! Compare 2-node Linear vs. 3-node Quadratic Shape Functions N_i(ξ), watch h-refinement converge toward the exact curve, and test constrained thermal expansion.',
      formula: 'u(&xi;) = &Sigma; N<sub>i</sub>(&xi;)u<sub>i</sub> &nbsp;|&nbsp; &epsilon; = [B]{u} &nbsp;|&nbsp; {F<sub>th</sub>} = EA&alpha;&Delta;T [&minus;1, +1]<sup>T</sup>',
      theory: [
        { k: 'Shape Functions N_i(ξ)', t: 'Interpolating Inside an Element', b: 'Linear elements interpolate displacement as a straight line (giving stair-stepped constant stress per element). Quadratic 3-node elements allow linear stress variation—slashing error dramatically!' },
        { k: 'Mesh Convergence (h vs p)', t: 'How FEA Analysts Verify Accuracy', b: 'Try switching from N=2 to N=8 elements (h-refinement) or toggling Quadratic (p-refinement) on a tapered bar and watch the FEM displacement error drop below 0.1%!' },
        { k: 'Thermal FEM Rule', t: 'Why Rail Tracks & Bridges Buckle in Summer', b: 'Toggle "Fix Right Wall" with &Delta;T = +60&deg;C: even with P = 0 external force, constrained thermal strain creates massive compressive stress <em>&sigma; = &minus;E&alpha;&Delta;T</em>!' }
      ]
    },
    truss: {
      num: 'Level 03 · Software Workbench',
      title: 'Interactive 2D Truss FEA CAD & Matrix Solver',
      subtitle: 'Build, edit, and solve real 2D pin-jointed structures right in your browser! Click directly on the canvas to add nodes, connect members, toggle Pin/Roller supports, apply kN loads, and check yield & Euler buckling.',
      formula: '[k<sub>global</sub>] = (EA/L) [ c&sup2; cs &minus;c&sup2; &minus;cs ; cs s&sup2; &minus;cs &minus;s&sup2; ; &hellip; ] &nbsp;|&nbsp; &sigma;<sub>e</sub> = E&middot;&Delta;L/L',
      theory: [
        { k: 'Coordinate Transformation', t: 'Rotating Local Bars into Global X–Y Space', b: 'Each inclined truss member has local axial stiffness along its axis; multiplying <em>[T]<sup>T</sup>[k<sub>loc</sub>][T]</em> projects stiffness cleanly into global horizontal &amp; vertical DOFs (u<sub>x</sub>, u<sub>y</sub>).' },
        { k: 'Mechanism Detection', t: 'What "Singular [K]" Means in Real FEA', b: 'Try deleting a support or diagonal brace: if the structure can collapse like a hinge linkage, Gaussian elimination catches a zero pivot immediately—just like ANSYS warning of unconstrained DOF!' },
        { k: 'Design Checks', t: 'Tension Yielding vs. Compression Euler Buckling', b: 'Slender compression struts (coral/red) often buckle far below material yield strength! Watch both Factor of Safety and buckling flags update live as you switch Steel, Aluminum, Titanium, or CFRP.' }
      ]
    },
    beam: {
      num: 'Level 04',
      title: '2D Euler–Bernoulli Beam FEA (Hermite Cubic Elements)',
      subtitle: 'Model bending stiffness using 2 DOFs per node (deflection w & rotation θ)! Inspect consistent nodal loads for UDL, exact Hermite elastica curves, Shear Force (SFD), and Bending Moment (BMD).',
      formula: '[k<sup>(e)</sup>] = (EI/L<sub>e</sub><sup>3</sup>) [ 12 6L &minus;12 6L ; 6L 4L&sup2; &minus;6L 2L&sup2; ; &hellip; ] &nbsp;|&nbsp; M = EI&middot;w&Prime;',
      theory: [
        { k: 'C¹ Continuity Requirement', t: 'Why Beams Need Cubic Hermite Shape Functions', b: 'Because bending strain depends on curvature (<em>w&Prime;</em>), both deflection <em>w</em> and slope <em>&theta; = dw/dx</em> must stay continuous across nodes—requiring 4 cubic Hermite polynomials per element!' },
        { k: 'Work-Equivalent Loads', t: 'Consistent Nodal Moments (qL²/12)', b: 'Distributing a uniform load q onto beam nodes creates BOTH vertical forces (qL/2) AND fixed-end nodal moments (&plusmn;qL&sup2;/12) derived directly from virtual work!' },
        { k: 'Aerospace Application', t: 'Wing Spar & Fuselage Bending Analysis', b: 'Aircraft wing spars are discretized into tapered Euler–Bernoulli beam elements to size flange bending stresses <em>&sigma; = Mc/I</em> and tip deflection under 2.5g maneuver loads.' }
      ]
    },
    plate: {
      num: 'Level 05 · 2D Continuum FEA',
      title: '2D Plane-Stress CST Mesh & Von Mises Stress Contour Solver',
      subtitle: 'Run a genuine 2D triangular finite-element continuum mesh right in your browser! Visualize stress concentration around a plate hole (K_t ≈ 3), re-entrant L-bracket corners, and aerospace wing lugs.',
      formula: '[k<sup>(e)</sup>] = t&middot;A&middot;[B]<sup>T</sup>[D][B] &nbsp;|&nbsp; &sigma;<sub>vm</sub> = &radic;(&sigma;<sub>x</sub>&sup2; &minus; &sigma;<sub>x</sub>&sigma;<sub>y</sub> + &sigma;<sub>y</sub>&sup2; + 3&tau;<sub>xy</sub>&sup2;)',
      theory: [
        { k: 'Constant Strain Triangles (CST)', t: 'How 2D Solid Meshes Compute Stress', b: 'Every triangle maps nodal displacements {u<sub>x</sub>, u<sub>y</sub>} to 3 strains via [B] and multiplies by the Plane-Stress constitutive matrix [D](E, &nu;) to get &sigma;<sub>xx</sub>, &sigma;<sub>yy</sub>, &tau;<sub>xy</sub>, and Von Mises stress!' },
        { k: 'Stress Concentration & Mesh Density', t: 'Why Coarse Meshes Under-Predict Peak Stress', b: 'Select "Plate with Central Hole" and step Mesh Density from Coarse &rarr; Medium &rarr; Fine: watch peak Von Mises stress sharpen around the hole edge as K<sub>t</sub> climbs toward the theoretical 3.0!' },
        { k: 'Singularity Lesson', t: 'Why Sharp Re-Entrant Corners Need Fillets', b: 'Switch to "L-Bracket" and refine the mesh: stress spikes relentlessly at the sharp 90&deg; inner corner—teaching students why real aerospace brackets ALWAYS use smooth fillet radii!' }
      ]
    },
    modal: {
      num: 'Level 06 · Dynamic FEM',
      title: 'Structural Modal Analysis Eigen-Solver ([K]{φ} = ω²[M]{φ})',
      subtitle: 'Assemble both Global Stiffness [K] and Consistent Mass [M] matrices to extract real natural frequencies (Hz) and live animated vibration mode shapes (Modes 1–4)—directly comparing FEM against analytical beam theory!',
      formula: '([K] &minus; &omega;<sub>n</sub>&sup2;[M]){&phi;<sub>n</sub>} = {0} &nbsp;|&nbsp; f<sub>n</sub> = &omega;<sub>n</sub> / 2&pi; &nbsp;|&nbsp; [m<sup>(e)</sup>] = (&rho;AL<sub>e</sub>/420)[156 &hellip;]',
      theory: [
        { k: 'Consistent Mass Matrix [M]', t: 'Why FEM Frequencies Converge from Above', b: 'Consistent mass integrates kinetic energy using the exact Hermite shape functions. Because finite meshes restrict deformation freedom slightly, FEM natural frequencies always approach exact values from slightly above!' },
        { k: 'Mesh Rule for Higher Modes', t: 'Why Mode 3 Needs More Elements Than Mode 1', b: 'Watch Mode 3 &amp; Mode 4 error percentages with N=2 elements vs N=8 elements: capturing higher spatial curvature accurately requires at least 4–6 elements per vibration half-wavelength!' },
        { k: 'Bridge to Experimental EMA', t: 'FEM Model Updating at NITK & Aerospace Labs', b: 'Engineers pair this exact FEM eigen-solver with Impact Hammer modal testing (Lab VB07) to correlate simulated vs. measured natural frequencies and avoid catastrophic resonance!' }
      ]
    },
    thermal: {
      num: 'Level 07 · Multi-Physics FEM',
      title: '2D Steady-State Heat Transfer FEM (Conduction + Convection)',
      subtitle: 'Prove that FEM is a universal PDE engine beyond mechanics! Solve Laplace/Poisson heat conduction with convective boundary cooling on a 2D metallic cooling fin with live isotherms and heat-flux vectors.',
      formula: '([K<sub>cond</sub>] + [K<sub>conv</sub>]){T} = {Q<sub>gen</sub>} + {Q<sub>conv</sub>} &nbsp;|&nbsp; q&Prime; = &minus;k&nabla;T',
      theory: [
        { k: 'Same Algebra, Different Physics', t: 'Stiffness [K] Becomes Thermal Conductance [K_th]', b: 'Compare the scalar thermal matrix <em>(k/4A)(b<sub>i</sub>b<sub>j</sub> + c<sub>i</sub>c<sub>j</sub>)</em> to structural stiffness: Nodal Temperature T replaces Displacement u, and Heat Flow Q replaces Force F!' },
        { k: 'Dirichlet vs. Robin BCs', t: 'Fixed Base Temp vs. Convective Air Cooling', b: 'The heated left wall enforces fixed temperature T<sub>base</sub> (Dirichlet BC), while exposed fin surfaces add convective stiffness <em>h&middot;L<sub>e</sub>/6</em> directly into [K<sub>th</sub>]!' },
        { k: 'Biot Number & Fin Selection', t: 'Aluminum vs. Titanium Heat Dissipation', b: 'Switch thermal conductivity k from Aluminum (167 W/m&middot;K) down to Titanium (7 W/m&middot;K): watch temperature plummet rapidly near the base as the tip becomes thermally useless!' }
      ]
    },
    solid3d: {
      num: 'Level 08 · 3D Solid Mesh FEA',
      title: '3D Solid Cantilever Block (HEX8 8-Node Brick Mesh)',
      subtitle: 'Step into true 3D continuum Finite Element Analysis! Every brick has 8 nodes &times; 3 DOFs (u_x, u_y, u_z) = 24&times;24 stiffness integrated via 2&times;2&times;2 Gauss quadrature. Drag the viewport to orbit the 3D mesh in real time!',
      formula: '[k<sup>(e)</sup>]<sub>24&times;24</sub> = &Sigma;<sub>g=1..8</sub> [B(&xi;<sub>g</sub>)]<sup>T</sup>[D]<sub>6&times;6</sub>[B(&xi;<sub>g</sub>)] det[J] &nbsp;|&nbsp; &sigma; = {&sigma;<sub>x</sub>,&sigma;<sub>y</sub>,&sigma;<sub>z</sub>,&tau;<sub>xy</sub>,&tau;<sub>yz</sub>,&tau;<sub>zx</sub>}<sup>T</sup>',
      theory: [
        { k: 'Why 24×24 per Brick?', t: '8 Corner Nodes × 3 Translational DOFs Each', b: 'Unlike 2D plates (2 DOFs/node), every 3D solid node moves in X, Y, and Z. A single HEX8 brick therefore creates a <strong>24&times;24</strong> stiffness matrix integrated at 8 interior Gauss points (&plusmn;1/&radic;3).' },
        { k: '3D Poisson Anticlastic Effect', t: 'Lateral Bulging & Compression in True 3D', b: 'Because the 6&times;6 constitutive matrix [D](E, &nu;) couples all 3 normal strains, pulling the top surface into tension simultaneously narrows it sideways while the compressed bottom bulges outward!' },
        { k: 'Shear Locking Warning', t: 'Why Coarse Linear Bricks Look Too Stiff', b: 'Try increasing span divisions N<sub>x</sub> from 3 to 6: linear HEX8 bricks exhibit slight bending shear-locking when coarse, so ANSYS recommends at least 2–3 bricks through thickness or HEX20 quadratic bricks!' }
      ]
    },
    torsion3d: {
      num: 'Level 09 · 3D Solid Torsion FEA',
      title: '3D Solid Shaft Under Pure Torsion (HEX8 3D Twist)',
      subtitle: 'Apply a pure twisting torque T_x to the free face of a 3D HEX8 solid shaft! Watch the 3D solid twist helically around X while Saint-Venant shear stress peaks on the outer faces and vanishes along the neutral core.',
      formula: '&tau; = &radic;(&tau;<sub>xy</sub>&sup2; + &tau;<sub>yz</sub>&sup2; + &tau;<sub>zx</sub>&sup2;) &nbsp;|&nbsp; &theta;<sub>twist</sub> = T&middot;L / (G&middot;J) &nbsp;|&nbsp; G = E / 2(1+&nu;)',
      theory: [
        { k: '3D Shear Tensor in Action', t: 'Pure Torsion Activates τ_xy and τ_zx', b: 'Under pure twist around the X-axis, axial stress &sigma;<sub>xx</sub> stays near zero while transverse shear components &tau;<sub>xy</sub> and &tau;<sub>zx</sub> carry 100% of the applied torque!' },
        { k: 'Non-Circular Warping', t: 'Why Square Shafts Peak at Face Midpoints', b: 'Unlike round shafts, square/rectangular 3D bars warp out-of-plane under torsion! Peak shear stress occurs at the midpoint of the widest outer flat face, while the sharp corners actually carry zero shear!' },
        { k: 'Drive Shaft & Rotor Sizing', t: 'Why Hollow Tubes Beat Solid Rods in Torsion', b: 'Because the center core of a solid bar carries almost zero shear stress, aerospace tail-rotor shafts and helicopter drive tubes hollow out the center—saving massive weight with minimal stiffness loss!' }
      ]
    },
    lbracket3d: {
      num: 'Level 10 · 3D Multi-Axis Stress',
      title: '3D Aerospace L-Bracket (Combined Bending + Off-Axis Torsion)',
      subtitle: 'Analyze a realistic 3D machined aerospace bracket clamped at its top mounting flange and loaded with simultaneous vertical shear (F_y) and lateral off-axis force (F_z) that induces 3D combined bending + twist!',
      formula: '&sigma;<sub>vm</sub> = &radic;[ &frac12;((&sigma;<sub>x</sub>&minus;&sigma;<sub>y</sub>)&sup2;+(&sigma;<sub>y</sub>&minus;&sigma;<sub>z</sub>)&sup2;+(&sigma;<sub>z</sub>&minus;&sigma;<sub>x</sub>)&sup2;) + 3(&tau;<sub>xy</sub>&sup2;+&tau;<sub>yz</sub>&sup2;+&tau;<sub>zx</sub>&sup2;) ]',
      theory: [
        { k: 'Combined 3D Stress State', t: 'Why 2D Plane Stress Fails on Off-Axis Loads', b: 'Add sideways force F<sub>z</sub> &gt; 0 and orbit the 3D bracket: the horizontal arm simultaneously bends downward AND twists laterally—a genuinely 3D 6-component stress tensor impossible to capture in 2D!' },
        { k: 'Inner Corner Hotspot', t: '3D Stress Concentration & Fillet Design', b: 'Notice the bright red Von Mises hotspot locked right at the interior 90&deg; junction! In real CNC aerospace brackets, engineers add generous fillet radii here to slash peak &sigma;<sub>vm</sub> by 40–60%.' },
        { k: 'Material Trade-Off', t: 'Titanium Ti-6Al-4V vs. Al-6061-T6 vs. Steel', b: 'Switch between Aluminum, Structural Steel, and Aerospace Titanium: compare Safety Factor (S<sub>y</sub>/&sigma;<sub>vm</sub>) against total bracket mass (kg) for strength-to-weight optimization!' }
      ]
    },
    wingbox3d: {
      num: 'Level 11 · 3D Aerospace Structure',
      title: '3D Hollow Aerospace Wing Torque Box (HEX8 Thin-Walled Box)',
      subtitle: 'Solve a genuine 3D hollow aircraft wing spar-and-skin torque box (40 HEX8 solid bricks, 288 DOFs) under upward aerodynamic Lift (+Y) and nose-down Pitching Torque (T_x). Orbit to peer inside the hollow core!',
      formula: 'Lift (+Y) &rarr; Spar Bending &sigma;<sub>xx</sub> &nbsp;|&nbsp; Pitching Torque T<sub>x</sub> &rarr; Closed-Cell Bredt Shear Flow q = T / (2A<sub>enc</sub>)',
      theory: [
        { k: 'Why Wings Are Hollow Boxes', t: 'Maximum Bending I & Torsional J per Kilogram', b: 'Placing solid material along the outer skins and front/rear spars while leaving the center hollow maximizes both area moment of inertia <em>I</em> (lift bending) and enclosed area <em>A<sub>enc</sub></em> (flutter-resisting torsional stiffness)!' },
        { k: 'Combined Lift + Pitching Moment', t: 'Aerodynamic Center vs. Elastic Axis', b: 'Drag Pitching Torque T<sub>x</sub> up while keeping Lift active: watch the 3D box simultaneously bend upward AND twist along its span—the exact coupling that drives aeroelastic wing divergence &amp; flutter!' },
        { k: 'True 3D Solid vs. Shell Trade-off', t: '288 DOFs Solved Live in Your Browser', b: 'This hollow wing box assembles a real 288&times;288 global 3D stiffness matrix [K] from 40 HEX8 elements in under 25 milliseconds—giving students instant ANSYS-grade 3D feedback!' }
      ]
    },
    frame2d: {
      num: 'Level 12 · 2D Structural Frame FEA',
      title: '2D Rigid Portal Frame (3 DOFs/Node: u, v, θ — Wind + Gravity)',
      subtitle: 'Unite 2D Truss axial stiffness (EA/L) and Euler–Bernoulli Beam bending stiffness (EI/L³) into a 6&times;6 rotated Frame Element! Test horizontal wind sidesway, roof gravity UDL, and Fixed vs. Pinned column bases.',
      formula: '[k<sub>frame</sub>]<sub>6&times;6</sub> = [T]<sup>T</sup> ( [k<sub>axial</sub>] &oplus; [k<sub>beam</sub>] ) [T] &nbsp;|&nbsp; 3 DOFs/Node: {u<sub>x</sub>, u<sub>y</sub>, &theta;<sub>z</sub>}',
      theory: [
        { k: 'Rigid 90° Frame Knees', t: 'Why Moment Transfers Around Corners', b: 'Unlike pin-jointed trusses (Level 3), rigid portal frame joints enforce identical rotation &theta;<sub>z</sub> across both the column and roof girder—so the 90&deg; knee angles stay locked at 90&deg; even as the building sways!' },
        { k: 'Fixed vs. Pinned Base', t: 'Watch Sidesway Drop 3× When Bases Are Clamped', b: 'Toggle "Fixed Column Bases" off (Pinned) and on (Fixed): clamping base rotations (&theta;<sub>1</sub> = &theta;<sub>4</sub> = 0) dramatically cuts horizontal wind sway while shifting peak bending moments down to the foundation!' },
        { k: 'Superposition of Loads', t: 'Wind Sidesway + Roof Gravity UDL', b: 'Roof gravity alone creates symmetric hogging moments at both knees; adding horizontal wind force breaks symmetry, amplifying the leeward knee bending moment—a classic structural &amp; hangar design check!' }
      ]
    }
  };

  /* ---------- Canvas Geometry Helper for Interactive 2D Truss ---------- */
  function getTrussViewport(w, h, nodes) {
    let minX = 0, maxX = 6, minY = 0, maxY = 3;
    if (nodes.length) {
      minX = Math.min(...nodes.map(n => n.x)) - 0.8;
      maxX = Math.max(...nodes.map(n => n.x)) + 0.8;
      minY = Math.min(...nodes.map(n => n.y)) - 0.8;
      maxY = Math.max(...nodes.map(n => n.y)) + 0.8;
    }
    const spanX = Math.max(3, maxX - minX);
    const spanY = Math.max(2.2, maxY - minY);
    const padL = 62, padR = 96, padT = 46, padB = 54;
    const availW = w - padL - padR, availH = h - padT - padB;
    const sc = Math.min(availW / spanX, availH / spanY);
    const ox = padL + (availW - spanX * sc) / 2 - minX * sc;
    const oy = padT + (availH + spanY * sc) / 2 + minY * sc;
    return {
      toPx: (x, y) => [ox + x * sc, oy - y * sc],
      toWorld: (px, py) => [(px - ox) / sc, (oy - py) / sc],
      sc
    };
  }

  /* ---------- Solve Current Level ---------- */
  function solveCurrent() {
    const lv = state.level;
    let res = null;
    if (lv === 'springs') {
      const sp = state.springs;
      res = S.solveSprings({ kVals: [sp.k1, sp.k2, sp.k3], forces: [sp.F2, sp.F3, sp.F4], fixRight: sp.fixRight });
    } else if (lv === 'bar') {
      res = S.solveBar1D(state.bar);
    } else if (lv === 'truss') {
      const tr = state.truss;
      const scaledNodes = tr.nodes.map(n => ({ ...n, fx: n.fx * tr.loadScale, fy: n.fy * tr.loadScale }));
      const scaledElems = tr.elements.map(e => ({ ...e, A_cm2: tr.area }));
      res = S.solveTruss2D(scaledNodes, scaledElems, tr.mat);
    } else if (lv === 'beam') {
      res = S.solveBeam2D(state.beam);
    } else if (lv === 'plate') {
      res = S.solvePlaneStress2D(state.plate);
    } else if (lv === 'modal') {
      res = S.solveModalBeam(state.modal);
    } else if (lv === 'thermal') {
      res = S.solveThermal2D(state.thermal);
    } else if (isSolid3D(lv) && window.FEMSolver3D) {
      res = window.FEMSolver3D.solveSolid3D(lv, state[lv]);
    } else if (lv === 'frame2d' && window.FEMSolver3D) {
      res = window.FEMSolver3D.solveFrame2D(state.frame2d);
    }
    state.lastResult = res;
    updateMetricsAndInspector();
  }

  /* ---------- Build Dynamic Controls Panel per Level ---------- */
  function slider(id, label, min, max, step, val, unit, onCh) {
    return `
      <div class="control-group">
        <div class="control-top"><span>${label}</span><code id="lbl_${id}">${val} ${unit}</code></div>
        <input type="range" id="sl_${id}" min="${min}" max="${max}" step="${step}" value="${val}" oninput="FEMStudio.onSlider('${id}', this.value, '${unit}')">
      </div>`;
  }

  function renderControls() {
    const box = document.getElementById('femControls');
    const toolbar = document.getElementById('femToolbar');
    const lv = state.level;
    const meta = LEVELS[lv];
    document.getElementById('femEyebrow').innerHTML = `${meta.num} &middot; Finite Element Method Academy &amp; Live Solver`;
    document.getElementById('femTitle').textContent = meta.title;
    document.getElementById('femSubtitle').textContent = meta.subtitle;
    document.getElementById('femFormulaStatic').innerHTML = meta.formula;

    // 3-card learning theory drawer
    const tg = document.getElementById('femTheoryGrid');
    if (tg) {
      tg.innerHTML = meta.theory.map((c, idx) => `
        <div class="theory-card ${idx === 0 ? 'ind' : (idx === 2 ? 'rule' : '')}">
          <div class="theory-kicker">${c.k}</div>
          <h4>${c.t}</h4>
          <p>${c.b}</p>
        </div>`).join('');
    }

    if (lv === 'springs') {
      const sp = state.springs;
      toolbar.innerHTML = `
        <button class="btn primary" onclick="FEMStudio.springPreset('series')">Free-End Chain</button>
        <button class="btn" onclick="FEMStudio.springPreset('fixed2')">Fixed Both Ends</button>
        <button class="btn" onclick="FEMStudio.springPreset('stiff')">Stiff Root k₁=400</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML =
        slider('sp_k1', 'Spring 1 Stiffness (k₁)', 40, 400, 10, sp.k1, 'N/mm') +
        slider('sp_k2', 'Spring 2 Stiffness (k₂)', 40, 400, 10, sp.k2, 'N/mm') +
        slider('sp_k3', 'Spring 3 Stiffness (k₃)', 40, 400, 10, sp.k3, 'N/mm') +
        slider('sp_F2', 'Force at Node 2 (F₂)', -600, 800, 25, sp.F2, 'N') +
        slider('sp_F3', 'Force at Node 3 (F₃)', -600, 800, 25, sp.F3, 'N') +
        slider('sp_F4', 'Force at Node 4 (F₄)', -600, 1000, 25, sp.F4, 'N') +
        `<label class="fem-check"><input type="checkbox" ${sp.fixRight ? 'checked' : ''} onchange="FEMStudio.setFlag('springs','fixRight',this.checked)"> Fix Right Wall (u₄ = 0, Statically Indeterminate)</label>`;
    } else if (lv === 'bar') {
      const b = state.bar;
      toolbar.innerHTML = `
        <button class="btn primary" onclick="FEMStudio.barPreset('taper')">Tapered Bar (h-Conv)</button>
        <button class="btn" onclick="FEMStudio.barPreset('quad')">Quadratic 3-Node (p-Ref)</button>
        <button class="btn" onclick="FEMStudio.barPreset('thermal')" style="border-color:#F4B9BA;color:var(--red);">Constrained Thermal Wall!</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML =
        slider('bar_nElem', 'Mesh Elements (N)', 1, 12, 1, b.nElem, 'elems') +
        slider('bar_P', 'Tip Axial Force (P)', -150, 200, 10, b.P, 'kN') +
        slider('bar_dT', 'Temperature Change (ΔT)', -40, 120, 5, b.dT, '°C') +
        slider('bar_A1', 'Root Area (A₁)', 6, 40, 2, b.A1, 'cm²') +
        slider('bar_A2', 'Tip Area (A₂)', 4, 40, 2, b.A2, 'cm²') +
        slider('bar_q', 'Body / Self-Weight (q)', 0, 80, 5, b.q, 'kN/m') +
        `<div style="display:flex;flex-direction:column;gap:7px;margin-top:6px;">
          <label class="fem-check"><input type="checkbox" ${b.quadratic ? 'checked' : ''} onchange="FEMStudio.setFlag('bar','quadratic',this.checked)"> Use Quadratic 3-Node Elements (p-Refinement)</label>
          <label class="fem-check"><input type="checkbox" ${b.fixRight ? 'checked' : ''} onchange="FEMStudio.setFlag('bar','fixRight',this.checked)"> Clamp Right End (u(L) = 0 — Thermal Stress!)</label>
        </div>`;
    } else if (lv === 'truss') {
      const tr = state.truss;
      toolbar.innerHTML = `
        <button class="btn ${tr.tool === 'select' ? 'primary' : ''}" onclick="FEMStudio.setTrussTool('select')">Select / Inspect</button>
        <button class="btn ${tr.tool === 'addNode' ? 'primary' : ''}" onclick="FEMStudio.setTrussTool('addNode')">+ Add Node</button>
        <button class="btn ${tr.tool === 'addMember' ? 'primary' : ''}" onclick="FEMStudio.setTrussTool('addMember')">+ Draw Member</button>
        <button class="btn ${tr.tool === 'toggleSupport' ? 'primary' : ''}" onclick="FEMStudio.setTrussTool('toggleSupport')">Support (Pin/Roll)</button>
        <button class="btn ${tr.tool === 'applyLoad' ? 'primary' : ''}" onclick="FEMStudio.setTrussTool('applyLoad')">± Load (-25 kN)</button>
        <button class="btn ${tr.tool === 'delete' ? 'primary' : ''}" style="${tr.tool === 'delete' ? '' : 'border-color:#F4B9BA;color:var(--red);'}" onclick="FEMStudio.setTrussTool('delete')">Delete</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
        <button class="btn" onclick="FEMStudio.exportJSON()">Save JSON</button>`;
      const presetBtns = Object.keys(TRUSS_PRESETS).map(k =>
        `<button class="mini-pill ${tr.preset === k ? 'active' : ''}" onclick="FEMStudio.loadTrussPreset('${k}')">${k === 'pratt' ? 'Pratt Bridge' : k === 'crane' ? 'Crane Boom' : k === 'warren' ? 'Warren Roof' : '3-Bar Classic'}</button>`
      ).join('');
      const matOpts = Object.keys(S.MATERIALS).map(k =>
        `<option value="${k}" ${tr.mat === k ? 'selected' : ''}>${S.MATERIALS[k].name} (E=${S.MATERIALS[k].E / 1e9} GPa)</option>`
      ).join('');
      box.innerHTML = `
        <div class="fem-sub-lbl">Load Structure Preset</div>
        <div class="mini-pill-row">${presetBtns}</div>
        <div class="control-group" style="margin-top:10px;">
          <div class="control-top"><span>Material</span><code>Sy = ${S.MATERIALS[tr.mat].Sy / 1e6} MPa</code></div>
          <select class="fem-select" onchange="FEMStudio.setTrussMat(this.value)">${matOpts}</select>
        </div>
        ${slider('tr_area', 'Member Section Area (A)', 4, 40, 1, tr.area, 'cm²')}
        ${slider('tr_load', 'Global Load Multiplier', 0.2, 3.0, 0.1, tr.loadScale, '×')}
        ${slider('fem_scale', 'Deformation Visual Scale', 0, 3.0, 0.2, state.scale, '×')}
        <div class="fem-cad-tip" id="trussToolHint"></div>`;
      updateTrussHint();
    } else if (lv === 'beam') {
      const bm = state.beam;
      toolbar.innerHTML = `
        <button class="btn ${bm.bc === 'ss' ? 'primary' : ''}" onclick="FEMStudio.setBeamBC('ss')">Simply Supported</button>
        <button class="btn ${bm.bc === 'cant' ? 'primary' : ''}" onclick="FEMStudio.setBeamBC('cant')">Cantilever Spar</button>
        <button class="btn ${bm.bc === 'prop' ? 'primary' : ''}" onclick="FEMStudio.setBeamBC('prop')">Propped Cantilever</button>
        <button class="btn ${bm.bc === 'fixed' ? 'primary' : ''}" onclick="FEMStudio.setBeamBC('fixed')">Fixed-Fixed</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML =
        slider('bm_nElem', 'Hermite Beam Elements (N)', 1, 12, 1, bm.nElem, 'elems') +
        slider('bm_P', 'Point Load (P)', 0, 80, 5, bm.P_kN, 'kN') +
        slider('bm_xP', 'Point Load Position (x/L)', 0.1, 1.0, 0.05, bm.xP_frac, 'L') +
        slider('bm_q', 'Uniform Load UDL (q)', 0, 30, 2, bm.q_kNm, 'kN/m') +
        slider('bm_L', 'Span Length (L)', 2.0, 8.0, 0.5, bm.L, 'm') +
        slider('bm_I', 'Moment of Inertia (I)', 400, 6000, 200, bm.I_cm4, 'cm⁴');
    } else if (lv === 'plate') {
      const pl = state.plate;
      toolbar.innerHTML = `
        <button class="btn ${pl.geom === 'hole' ? 'primary' : ''}" onclick="FEMStudio.setPlateGeom('hole')">Plate w/ Hole (K_t)</button>
        <button class="btn ${pl.geom === 'cantilever' ? 'primary' : ''}" onclick="FEMStudio.setPlateGeom('cantilever')">Cantilever Deep Beam</button>
        <button class="btn ${pl.geom === 'taper' ? 'primary' : ''}" onclick="FEMStudio.setPlateGeom('taper')">Tapered Wing Lug</button>
        <button class="btn ${pl.geom === 'lbracket' ? 'primary' : ''}" onclick="FEMStudio.setPlateGeom('lbracket')">L-Bracket Corner</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML = `
        <div class="fem-sub-lbl">Contour Field Display</div>
        <div class="mini-pill-row" style="margin-bottom:10px;">
          <button class="mini-pill ${pl.field === 'vm' ? 'active' : ''}" onclick="FEMStudio.setPlateField('vm')">Von Mises σ_vm</button>
          <button class="mini-pill ${pl.field === 'sxx' ? 'active' : ''}" onclick="FEMStudio.setPlateField('sxx')">Axial σ_xx</button>
          <button class="mini-pill ${pl.field === 'disp' ? 'active' : ''}" onclick="FEMStudio.setPlateField('disp')">Displacement |u|</button>
        </div>` +
        slider('pl_density', 'Mesh Refinement (1=Coarse..3=Fine)', 1, 3, 1, pl.density, pl.density === 1 ? '(Coarse)' : pl.density === 2 ? '(Medium)' : '(Fine)') +
        slider('pl_load', 'Applied Edge Load (P)', 20, 300, 10, pl.load_kN, 'kN') +
        slider('pl_E', "Young's Modulus (E)", 50, 220, 10, pl.E, 'GPa') +
        slider('pl_nu', "Poisson's Ratio (ν)", 0.15, 0.45, 0.03, pl.nu, '') +
        slider('pl_t', 'Plate Thickness (t)', 4, 25, 1, pl.t_mm, 'mm') +
        `<label class="fem-check"><input type="checkbox" ${state.showMesh ? 'checked' : ''} onchange="FEMStudio.setGlobalFlag('showMesh',this.checked)"> Show Triangular Element Wireframe</label>`;
    } else if (lv === 'modal') {
      const md = state.modal;
      toolbar.innerHTML = `
        <button class="btn ${md.bc === 'cant' ? 'primary' : ''}" onclick="FEMStudio.setModalBC('cant')">Cantilever Wing</button>
        <button class="btn ${md.bc === 'ss' ? 'primary' : ''}" onclick="FEMStudio.setModalBC('ss')">Simply Supported</button>
        <button class="btn ${md.bc === 'fixed' ? 'primary' : ''}" onclick="FEMStudio.setModalBC('fixed')">Fixed-Fixed Beam</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML = `
        <div class="fem-sub-lbl">Active Animated Vibration Mode</div>
        <div class="mini-pill-row" style="margin-bottom:10px;">
          ${[0, 1, 2, 3].map(m => `<button class="mini-pill ${md.activeMode === m ? 'active' : ''}" onclick="FEMStudio.setActiveMode(${m})">Mode ${m + 1}</button>`).join('')}
        </div>` +
        slider('md_nElem', 'FEM Beam Elements (N)', 2, 10, 1, md.nElem, 'elems') +
        slider('md_L', 'Beam Length (L)', 0.5, 3.0, 0.1, md.L, 'm') +
        slider('md_h', 'Beam Thickness (h)', 3, 25, 1, md.h_mm, 'mm') +
        slider('md_E', "Young's Modulus (E)", 50, 220, 5, md.E, 'GPa') +
        slider('md_rho', 'Density (ρ)', 1600, 8000, 100, md.rho, 'kg/m³');
    } else if (lv === 'thermal') {
      const th = state.thermal;
      toolbar.innerHTML = `
        <button class="btn primary" onclick="FEMStudio.thermalPreset('al')">Aluminum Fin (k=167)</button>
        <button class="btn" onclick="FEMStudio.thermalPreset('cu')">Copper Sink (k=390)</button>
        <button class="btn" onclick="FEMStudio.thermalPreset('ti')">Titanium Blade (k=7)</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML =
        slider('th_density', '2D Mesh Density (1..3)', 1, 3, 1, th.density, th.density === 1 ? '(Coarse)' : th.density === 2 ? '(Medium)' : '(Fine)') +
        slider('th_k', 'Conductivity (k)', 7, 390, 5, th.kMat, 'W/m·K') +
        slider('th_Tbase', 'Heated Base Temp (T_base)', 60, 400, 10, th.Tbase, '°C') +
        slider('th_h', 'Convection Coeff (h)', 5, 180, 5, th.hConv, 'W/m²K') +
        slider('th_qGen', 'Internal Heat Gen (q‴)', 0, 600, 25, th.qGen, 'kW/m³');
    } else if (isSolid3D(lv)) {
      const cfg = state[lv];
      const matOpts = Object.keys(S.MATERIALS).map(k =>
        `<option value="${k}" ${cfg.mat === k ? 'selected' : ''}>${S.MATERIALS[k].name} (E=${S.MATERIALS[k].E / 1e9} GPa)</option>`
      ).join('');
      toolbar.innerHTML = `
        <button class="btn ${cfg.field === 'vm' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('vm')">Von Mises σ_vm</button>
        <button class="btn ${cfg.field === 'sxx' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('sxx')">Axial σ_xx</button>
        <button class="btn ${cfg.field === 'tau' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('tau')">3D Shear |τ|</button>
        <button class="btn ${cfg.field === 'disp' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('disp')">3D Disp |u|</button>
        <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset 3D View</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>`;
      let specificSliders = '';
      if (lv === 'solid3d') {
        specificSliders =
          slider('s3_nx', 'Spanwise HEX8 Bricks (N_x)', 3, 6, 1, cfg.nx, 'bricks') +
          slider('s3_Fy', 'Vertical Tip Shear Load (F_y)', 5, 80, 5, cfg.Fy_kN, 'kN') +
          slider('s3_Fx', 'Axial Tip Pull / Push (F_x)', -40, 60, 5, cfg.Fx_kN, 'kN');
      } else if (lv === 'torsion3d') {
        specificSliders =
          slider('t3_nx', 'Spanwise HEX8 Bricks (N_x)', 3, 6, 1, cfg.nx, 'bricks') +
          slider('t3_T', 'Applied Twisting Torque (T_x)', 1, 20, 1, cfg.T_kNm, 'kN·m');
      } else if (lv === 'lbracket3d') {
        specificSliders =
          slider('lb_Fy', 'Vertical Tip Load (F_y)', 4, 50, 2, cfg.Fy_kN, 'kN') +
          slider('lb_Fz', 'Off-Axis Lateral Force (F_z — Twist!)', -25, 25, 1, cfg.Fz_kN, 'kN');
      } else if (lv === 'wingbox3d') {
        specificSliders =
          slider('wb3_nx', 'Spanwise Hollow Bays (N_x)', 3, 6, 1, cfg.nx, 'bays') +
          slider('wb3_L', 'Aerodynamic Lift Force (+Y)', 5, 60, 5, cfg.Lift_kN, 'kN') +
          slider('wb3_T', 'Pitching Torque (T_x)', -10, 14, 1, cfg.Torque_kNm, 'kN·m');
      }
      box.innerHTML = `
        <div class="control-group">
          <div class="control-top"><span>3D Solid Material</span><code>Sy = ${S.MATERIALS[cfg.mat].Sy / 1e6} MPa</code></div>
          <select class="fem-select" onchange="FEMStudio.setSolid3DMat(this.value)">${matOpts}</select>
        </div>
        ${specificSliders}
        ${slider('fem_scale', '3D Deformation Exaggeration', 0, 2.5, 0.1, state.scale, '×')}
        <label class="fem-check"><input type="checkbox" ${state.showMesh ? 'checked' : ''} onchange="FEMStudio.setGlobalFlag('showMesh',this.checked)"> Show HEX8 3D Brick Wireframe</label>
        <div class="fem-cad-tip">Tip: Click &amp; drag directly on the 3D viewport to orbit around the HEX8 mesh!</div>`;
    } else if (lv === 'frame2d') {
      const fr = state.frame2d;
      toolbar.innerHTML = `
        <button class="btn ${fr.fixBase ? 'primary' : ''}" onclick="FEMStudio.setFrameBase(true)">Fixed Column Bases</button>
        <button class="btn ${!fr.fixBase ? 'primary' : ''}" onclick="FEMStudio.setFrameBase(false)">Pinned Column Bases</button>
        <button class="btn" onclick="FEMStudio.framePreset('wind')">Storm Wind Only</button>
        <button class="btn" onclick="FEMStudio.framePreset('combo')">Wind + Roof UDL</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; Export CSV</button>`;
      box.innerHTML =
        slider('fr_Fh', 'Horizontal Wind Load (F_h)', 0, 90, 5, fr.Fh_kN, 'kN') +
        slider('fr_q', 'Roof Gravity UDL (q)', 0, 40, 2, fr.q_kNm, 'kN/m') +
        slider('fr_L', 'Portal Span Width (L)', 3.0, 9.0, 0.5, fr.L, 'm') +
        slider('fr_H', 'Column Height (H)', 2.5, 6.0, 0.5, fr.H, 'm') +
        slider('fr_I', 'Section Inertia (I)', 800, 6000, 200, fr.I_cm4, 'cm⁴') +
        `<label class="fem-check"><input type="checkbox" ${fr.fixBase ? 'checked' : ''} onchange="FEMStudio.setFrameBase(this.checked)"> Clamp Column Foundations (&theta;₁ = &theta;₄ = 0)</label>`;
    }
  }

  function updateTrussHint() {
    const el = document.getElementById('trussToolHint');
    if (!el) return;
    const msgs = {
      select: 'Hover any truss bar to inspect exact axial force, stress (MPa), and Euler buckling safety.',
      addNode: 'Click anywhere on the grid canvas to place a new pin joint node!',
      addMember: state.truss.pendingNode >= 0
        ? `Node #${state.truss.pendingNode + 1} selected — click a second node to connect a truss member!`
        : 'Click a start node, then click an end node to draw a new truss member.',
      toggleSupport: 'Click any node to cycle support: Free → Pin (Ux=Uy=0) → Roller-Y (Uy=0) → Roller-X (Ux=0).',
      applyLoad: 'Click any node to cycle downward load: 0 → −25 → −50 → −100 kN.',
      delete: 'Click a member (or node) on the canvas to delete it and see if [K] stays stable!'
    };
    el.textContent = msgs[state.truss.tool] || '';
  }

  /* ---------- Update 4 Metrics, Live Status & Glass-Box Matrix Inspector ---------- */
  function updateMetricsAndInspector() {
    const res = state.lastResult;
    const lv = state.level;
    const setM = (idx, lbl, val) => {
      const l = document.getElementById('fmL_' + idx);
      const v = document.getElementById('fmV_' + idx);
      if (l) l.innerHTML = lbl;
      if (v) v.textContent = val;
    };
    const stEl = document.getElementById('femStatus');
    const eqEl = document.getElementById('femLiveEq');
    const insEl = document.getElementById('femInsight');

    if (!res) return;

    if (res.singular) {
      stEl.textContent = '⚠ SINGULAR [K] — Unstable Mechanism! Add Support or Brace';
      stEl.style.color = 'var(--red)';
      setM(0, 'Matrix [K]', 'Singular!');
      setM(1, 'DOF Status', 'Unconstrained');
      setM(2, 'Max Disp', '∞');
      setM(3, 'Fix', 'Add Pin/Brace');
      eqEl.textContent = 'det([K_ff]) = 0 → Rigid-body mechanism detected during Gaussian elimination!';
      insEl.className = 'callout warn';
      insEl.innerHTML = '<strong>Mechanism Detected!</strong> Your structure can move without deforming any element. Add a Pin/Roller support or diagonal bracing member so [K<sub>ff</sub>] becomes invertible!';
      renderMatrixInspector(res);
      return;
    }

    if (lv === 'springs') {
      const maxU = Math.max(...res.u.map(v => Math.abs(v)));
      const maxF = Math.max(...res.elemForces.map(e => Math.abs(e.force)));
      stEl.textContent = `✓ Solved 4×4 Global [K] · ${Object.keys(res.fixed).length} Wall Constraint(s)`;
      stEl.style.color = 'var(--green)';
      setM(0, 'Max Disp |u|', maxU.toFixed(2) + ' mm');
      setM(1, 'Peak Spring Force', maxF.toFixed(0) + ' N');
      setM(2, 'Wall Reaction R₁', res.R[0].toFixed(0) + ' N');
      setM(3, 'Strain Energy U', res.strainEnergy.toFixed(1) + ' mJ');
      eqEl.textContent = `u = [${res.u.map(x => x.toFixed(2)).join(', ')}] mm | R₁ = ${res.R[0].toFixed(0)} N`;
      insEl.className = 'callout good';
      insEl.innerHTML = `<strong>Direct Stiffness Verification:</strong> Sum of wall reactions (${(res.R[0] + (state.springs.fixRight ? res.R[res.nNodes - 1] : 0)).toFixed(0)} N) balances applied nodal loads (${(state.springs.F2 + state.springs.F3 + state.springs.F4).toFixed(0)} N) to exact equilibrium!`;
    } else if (lv === 'bar') {
      const maxS = Math.max(...res.elemResults.map(e => Math.abs(e.stressMPa)));
      stEl.textContent = `✓ ${res.nElem} ${res.quad ? 'Quadratic' : 'Linear'} Elem (${res.nNodes} Nodes) · Err ${res.errPct.toFixed(2)}%`;
      stEl.style.color = res.errPct < 1.5 ? 'var(--green)' : 'var(--amber)';
      setM(0, 'Max Disp u_max', res.maxU.toFixed(3) + ' mm');
      setM(1, 'Peak Axial Stress', maxS.toFixed(1) + ' MPa');
      setM(2, 'Exact vs FEM Err', res.errPct.toFixed(2) + '%');
      setM(3, 'Root Reaction R₁', (res.R[0] / 1000).toFixed(1) + ' kN');
      eqEl.textContent = `DOF=${res.nNodes} | u_tip=${(res.u[res.nNodes - 1] * 1000).toFixed(3)} mm | Exact=${res.exactMaxU.toFixed(3)} mm`;
      insEl.className = state.bar.fixRight && Math.abs(state.bar.dT) > 30 ? 'callout warn' : 'callout good';
      insEl.innerHTML = state.bar.fixRight && Math.abs(state.bar.dT) > 30
        ? `<strong>Constrained Thermal Stress!</strong> Blocking thermal expansion (&Delta;T = ${state.bar.dT}&deg;C) locks in <strong>${maxS.toFixed(1)} MPa</strong> internal axial stress even without external load!`
        : `<strong>Convergence Insight:</strong> ${res.quad ? 'Quadratic 3-node elements' : 'Linear 2-node elements'} with N=${res.nElem} achieve <strong>${res.errPct.toFixed(2)}%</strong> displacement error against the exact continuous bar!`;
    } else if (lv === 'truss') {
      const anyBuck = res.elemResults.some(e => e.buckled);
      const yieldFail = res.minFoS < 1.0;
      stEl.textContent = yieldFail ? `⚠ YIELD EXCEEDED (FoS = ${res.minFoS.toFixed(2)}!)` : (anyBuck ? '⚠ COMPRESSION BUCKLING WARNING!' : `✓ Solved ${res.ndof} DOFs · Min FoS = ${res.minFoS > 99 ? '>99' : res.minFoS.toFixed(2)}`);
      stEl.style.color = (yieldFail || anyBuck) ? 'var(--red)' : 'var(--green)';
      setM(0, 'Max Disp |u|', res.maxDispMm.toFixed(2) + ' mm');
      setM(1, 'Peak Axial Stress', res.maxStress.toFixed(1) + ' MPa');
      setM(2, 'Min Yield FoS', res.minFoS > 99 ? '>99×' : res.minFoS.toFixed(2) + '×');
      setM(3, 'Truss Mass', res.totalMass.toFixed(1) + ' kg');
      eqEl.textContent = `${res.nNodes} Nodes · ${res.elemResults.length} Bars · ${res.ndof}×${res.ndof} Global [K] · ${res.mat.name}`;
      insEl.className = (yieldFail || anyBuck) ? 'callout warn' : 'callout good';
      insEl.innerHTML = yieldFail
        ? `<strong>Yield Stress Exceeded!</strong> Peak member stress (<strong>${res.maxStress.toFixed(1)} MPa</strong>) surpasses ${res.mat.name} yield (${res.mat.Sy / 1e6} MPa). Increase cross-section Area A or upgrade to Titanium/CFRP!`
        : (anyBuck ? `<strong>Euler Compression Buckling!</strong> One or more red compression members exceed their critical buckling load P<sub>cr</sub>—increase cross-section Area A or shorten member span!`
          : `<strong>Glass-Box Truss Solver:</strong> Blue/Cyan bars carry Tension (+), Coral/Red bars carry Compression (&minus;). Switch tools above to click-edit nodes, supports, or members live!`);
    } else if (lv === 'beam') {
      stEl.textContent = `✓ ${res.nElem} Hermite Beam Elements (${res.ndof} DOFs: w, θ)`;
      stEl.style.color = res.maxStressMPa > 200 ? 'var(--red)' : 'var(--green)';
      setM(0, 'Max Deflection', res.maxWmm.toFixed(2) + ' mm');
      setM(1, 'Peak Moment |M|', res.maxMkNm.toFixed(1) + ' kN·m');
      setM(2, 'Peak Shear |V|', res.maxVkN.toFixed(1) + ' kN');
      setM(3, 'Bending Stress', res.maxStressMPa.toFixed(1) + ' MPa');
      eqEl.textContent = `EI = ${(res.EI / 1e6).toFixed(2)} MN·m² | N=${res.nElem} Hermite Elements | Max σ = Mc/I = ${res.maxStressMPa.toFixed(1)} MPa`;
      insEl.className = res.maxStressMPa > 200 ? 'callout warn' : 'callout good';
      insEl.innerHTML = `<strong>Exact Cubic Elastica:</strong> Even with N=2 elements, Hermite cubic shape functions match exact Euler–Bernoulli beam deflection under point loads and UDL! Watch bending moment invert at clamped supports.`;
    } else if (lv === 'plate') {
      stEl.textContent = `✓ Solved 2D CST Mesh: ${res.nNodes} Nodes · ${res.nElem} Triangles (${res.ndof} DOFs)`;
      stEl.style.color = 'var(--green)';
      setM(0, 'Peak Von Mises', res.maxVM.toFixed(1) + ' MPa');
      setM(1, 'Max Disp |u|', res.maxDispMm.toFixed(3) + ' mm');
      setM(2, 'Mesh Size', `${res.nElem} Tris`);
      setM(3, state.plate.geom === 'hole' ? 'Est. Hole K_t' : 'System DOFs', state.plate.geom === 'hole' ? res.ktEst.toFixed(2) + '×' : `${res.ndof} DOFs`);
      eqEl.textContent = `Plane Stress [D](E=${state.plate.E}GPa, ν=${state.plate.nu}) | ${res.ndof}×${res.ndof} Global [K] solved live in JS`;
      insEl.className = 'callout good';
      insEl.innerHTML = state.plate.geom === 'hole'
        ? `<strong>Stress Concentration Around Hole:</strong> Peak Von Mises stress reaches <strong>${res.maxVM.toFixed(1)} MPa</strong> (<strong>K<sub>t</sub> ≈ ${res.ktEst.toFixed(2)}×</strong> nominal ${res.nomStressMPa.toFixed(1)} MPa). Increase Mesh Density (1 &rarr; 3) to see peak stress converge sharply!`
        : `<strong>2D Continuum Plane-Stress Solution:</strong> Real triangular CST stiffness matrices assembled across ${res.nElem} elements. Notice peak Von Mises stress concentrates at the root / inner re-entrant corner!`;
    } else if (lv === 'modal') {
      const m = res.modes[state.modal.activeMode] || res.modes[0];
      stEl.textContent = `✓ Eigen-Solved ${res.ndof} DOFs · Mode ${m.mode}: f = ${m.freqHz.toFixed(2)} Hz`;
      stEl.style.color = 'var(--green)';
      setM(0, `Mode ${m.mode} FEM Freq`, m.freqHz.toFixed(2) + ' Hz');
      setM(1, `Analytical Exact`, m.exactHz.toFixed(2) + ' Hz');
      setM(2, 'FEM Freq Error', '+' + Math.abs(m.errPct).toFixed(2) + '%');
      setM(3, 'Modes 1–3 (Hz)', res.modes.slice(0, 3).map(x => x.freqHz.toFixed(0)).join(' / '));
      eqEl.textContent = `[K]{φ} = ω²[M]{φ} via Cholesky + Jacobi | ω_${m.mode} = ${m.omega.toFixed(1)} rad/s`;
      insEl.className = Math.abs(m.errPct) > 4 ? 'callout warn' : 'callout good';
      insEl.innerHTML = `<strong>Rayleigh-Ritz Upper Bound Proof:</strong> FEM natural frequency (<strong>${m.freqHz.toFixed(2)} Hz</strong>) converges from slightly above exact Euler–Bernoulli theory (<strong>${m.exactHz.toFixed(2)} Hz</strong>). Increase N elements to crush Mode 3–4 discretization error!`;
    } else if (lv === 'thermal') {
      stEl.textContent = `✓ Solved 2D Thermal Mesh: ${res.nNodes} Nodes · ${res.nElem} Triangles`;
      stEl.style.color = 'var(--green)';
      setM(0, 'Max Temp T_max', res.Tmax.toFixed(1) + ' °C');
      setM(1, 'Fin Tip Temp', res.Ttip.toFixed(1) + ' °C');
      setM(2, 'Peak Heat Flux', (res.maxFlux / 1000).toFixed(1) + ' kW/m²');
      setM(3, 'Base Heat Flow', Math.abs(res.qBaseW).toFixed(0) + ' W/m');
      eqEl.textContent = `([K_cond] + [K_conv]){T} = {Q} | k=${state.thermal.kMat} W/m·K, h=${state.thermal.hConv} W/m²K`;
      insEl.className = 'callout good';
      insEl.innerHTML = `<strong>Universal PDE Engine:</strong> The exact same triangular mesh and matrix solver used for structural stress solves 2D steady-state heat conduction + convective cooling—showing isotherms and Fourier heat-flux arrows (q&Prime; = &minus;k&nabla;T)!`;
    } else if (isSolid3D(lv)) {
      const fail = res.minFoS < 1.0;
      stEl.textContent = fail
        ? `⚠ 3D YIELD EXCEEDED (FoS = ${res.minFoS.toFixed(2)}) · ${res.nElem} HEX8 Bricks`
        : `✓ Solved 3D HEX8 Mesh: ${res.nElem} Bricks · ${res.ndof} DOFs in ${res.solveMs.toFixed(1)} ms`;
      stEl.style.color = fail ? 'var(--red)' : 'var(--green)';
      if (lv === 'torsion3d') {
        setM(0, 'Peak 3D Shear |τ|', res.maxTau.toFixed(1) + ' MPa');
        setM(1, 'Tip Twist Angle', res.twistDeg.toFixed(2) + '°');
        setM(2, 'Peak Von Mises', res.maxVM.toFixed(1) + ' MPa');
        setM(3, 'Safety Factor', res.minFoS >= 99 ? '>99×' : res.minFoS.toFixed(2) + '×');
        eqEl.textContent = `HEX8 3D Torsion · ${res.nNodes} Nodes · ${res.ndof} DOFs · Mass ${res.massKg.toFixed(1)} kg · ${res.mat.name}`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = `<strong>Saint-Venant 3D Torsion:</strong> Pure torque twists the free face by <strong>${Math.abs(res.twistDeg).toFixed(2)}&deg;</strong>. Notice outer face shear reaches <strong>${res.maxTau.toFixed(1)} MPa</strong> while axial stress &sigma;<sub>xx</sub> stays minimal — orbit the 3D shaft to inspect all four warped faces!`;
      } else if (lv === 'wingbox3d') {
        setM(0, 'Peak Von Mises', res.maxVM.toFixed(1) + ' MPa');
        setM(1, 'Max 3D Disp |u|', res.maxDispMm.toFixed(2) + ' mm');
        setM(2, 'Wing Tip Twist', res.twistDeg.toFixed(2) + '°');
        setM(3, 'Box Mass / FoS', `${res.massKg.toFixed(1)} kg · ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(1)}×`);
        eqEl.textContent = `3D Hollow Wing Box: ${res.nElem} HEX8 Bricks · ${res.ndof}×${res.ndof} Global [K] · Solved in ${res.solveMs.toFixed(1)} ms`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = `<strong>3D Hollow Aerospace Torque Box:</strong> Combining Lift (+${state.wingbox3d.Lift_kN} kN) with Pitching Torque (${state.wingbox3d.Torque_kNm} kN&middot;m) creates <strong>${res.maxDispMm.toFixed(2)} mm</strong> bending + <strong>${res.twistDeg.toFixed(2)}&deg;</strong> twist across a <strong>${res.massKg.toFixed(1)} kg</strong> hollow shell. Drag to look right down the hollow core!`;
      } else {
        setM(0, 'Peak Von Mises', res.maxVM.toFixed(1) + ' MPa');
        setM(1, 'Max 3D Disp |u|', res.maxDispMm.toFixed(2) + ' mm');
        setM(2, 'Min Safety Factor', res.minFoS >= 99 ? '>99×' : res.minFoS.toFixed(2) + '×');
        setM(3, 'HEX8 Mesh / Mass', `${res.nElem} Bricks · ${res.massKg.toFixed(1)} kg`);
        eqEl.textContent = `HEX8 8-Pt Gauss · ${res.nNodes} Nodes · ${res.ndof}×${res.ndof} Global [K] · Peak |τ|=${res.maxTau.toFixed(1)} MPa`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = lv === 'lbracket3d'
          ? `<strong>3D Multi-Axis L-Bracket:</strong> Simultaneous vertical load (${state.lbracket3d.Fy_kN} kN) and off-axis twist (${state.lbracket3d.Fz_kN} kN) drives a 3D peak Von Mises hotspot of <strong>${res.maxVM.toFixed(1)} MPa</strong> right at the inner 90&deg; elbow (FoS = ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(2)}&times;).`
          : `<strong>True 3D Solid Continuum:</strong> Solved ${res.ndof} coupled 3D equations (u<sub>x</sub>, u<sub>y</sub>, u<sub>z</sub>) across ${res.nElem} HEX8 solid bricks in <strong>${res.solveMs.toFixed(1)} ms</strong>! Expand the Glass-Box inspector below to see the exact 24&times;24 HEX8 local stiffness matrix.`;
      }
    } else if (lv === 'frame2d') {
      stEl.textContent = `✓ Solved 12-DOF Rigid Portal Frame (${state.frame2d.fixBase ? 'Fixed' : 'Pinned'} Bases)`;
      stEl.style.color = 'var(--green)';
      setM(0, 'Knee Sidesway Δx', res.swayMm.toFixed(2) + ' mm');
      setM(1, 'Peak Moment |M|', res.peakMoment.toFixed(1) + ' kN·m');
      setM(2, 'Max Column Axial', res.maxAxial.toFixed(1) + ' kN');
      setM(3, 'Base Condition', state.frame2d.fixBase ? 'Fixed (6 BCs)' : 'Pinned (4 BCs)');
      eqEl.textContent = `12×12 Global Frame [K] (u, v, θ) | Sway=${res.swayMm.toFixed(2)} mm | Knee M_max=${res.peakMoment.toFixed(1)} kN·m`;
      insEl.className = 'callout good';
      insEl.innerHTML = `<strong>Rigid Knee Continuity:</strong> Both 90&deg; portal knees rotate together as rigid welded corners. Toggle between <strong>Fixed</strong> and <strong>Pinned</strong> bases above to see horizontal wind sidesway drop dramatically when foundation rotations are clamped!`;
    }

    renderMatrixInspector(res);
  }

  /* ---------- Glass-Box Matrix Inspector (Local [k^(e)], Global [K], Results Table) ---------- */
  function renderMatrixTable(mat, title, fixedMap, maxDim) {
    const n = mat.length;
    const cap = Math.min(n, maxDim || 10);
    let maxAbs = 1e-12;
    for (let i = 0; i < cap; i++) {
      for (let j = 0; j < cap; j++) maxAbs = Math.max(maxAbs, Math.abs(mat[i][j]));
    }
    let html = `<div class="mat-card"><div class="mat-title">${title}${n > cap ? ` (top ${cap}×${cap} of ${n}×${n})` : ` (${n}×${n})`}</div><div class="mat-scroll"><table class="mat-tbl"><thead><tr><th></th>`;
    for (let j = 0; j < cap; j++) {
      const fx = fixedMap && (j in fixedMap);
      html += `<th class="${fx ? 'dof-fix' : ''}">${j + 1}${fx ? '*' : ''}</th>`;
    }
    html += '</tr></thead><tbody>';
    for (let i = 0; i < cap; i++) {
      const fx = fixedMap && (i in fixedMap);
      html += `<tr><th class="${fx ? 'dof-fix' : ''}">${i + 1}${fx ? '*' : ''}</th>`;
      for (let j = 0; j < cap; j++) {
        const v = mat[i][j];
        const intensity = Math.min(1, Math.abs(v) / maxAbs);
        const bg = v === 0 ? '' : (v > 0 ? `rgba(29,78,216,${(intensity * 0.24).toFixed(2)})` : `rgba(225,29,72,${(intensity * 0.22).toFixed(2)})`);
        html += `<td style="background:${bg};color:${v === 0 ? '#94A3B8' : '#0F172A'}">${v === 0 ? '0' : fmtNum(v)}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderMatrixInspector(res) {
    const el = document.getElementById('femMatrixBody');
    if (!el || !res) return;
    const lv = state.level;
    let html = '<div class="mat-grid">';

    // 1. Sample Local Element Matrix [k^(1)]
    const kLoc = res.elemMats ? res.elemMats[0]?.mat : (res.sampleKe || res.ke);
    if (kLoc) {
      const kTitle = isSolid3D(lv) ? 'HEX8 Brick 1 Local Stiffness [k⁽¹⁾] (24×24)' : 'Element 1 Local Stiffness [k⁽¹⁾]';
      html += renderMatrixTable(kLoc, kTitle, null, isSolid3D(lv) ? 8 : 6);
    }
    // 2. Global Assembled Matrix [K] (starred rows/cols = Dirichlet constrained DOFs)
    if (res.K) {
      html += renderMatrixTable(res.K, 'Assembled Global Matrix [K] (* = Constrained DOF)', res.fixed, 10);
    }
    html += '</div>';

    // 3. Detailed Nodal / Element Results Table
    if (lv === 'truss' && res.elemResults) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Element Stress, Axial Force &amp; Euler Buckling Table</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Bar</th><th>Nodes</th><th>Length (m)</th><th>Axial Force (kN)</th><th>Stress (MPa)</th><th>FoS (Yield)</th><th>Status</th></tr></thead><tbody>` +
        res.elemResults.map(e => `<tr>
          <td>E${e.id}</td><td>${e.i + 1}–${e.j + 1}</td><td>${e.L.toFixed(2)}</td>
          <td style="color:${e.forceKN >= 0 ? '#1D4ED8' : '#E11D48'};font-weight:700;">${e.forceKN >= 0 ? '+' : ''}${e.forceKN.toFixed(1)}</td>
          <td>${e.stressMPa.toFixed(1)}</td>
          <td>${e.fos > 99 ? '>99' : e.fos.toFixed(2)}</td>
          <td>${e.buckled ? '⚠ Buckled' : (e.fos < 1 ? '⚠ Yield' : (e.forceKN >= 0 ? 'Tension' : 'Compression'))}</td>
        </tr>`).join('') + '</tbody></table></div></div>';
    } else if (isSolid3D(lv) && res.elemStress) {
      const top = res.elemStress.slice().sort((a, b) => b.vm - a.vm).slice(0, 10);
      const SyMPa = res.mat.Sy / 1e6;
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Top 10 Peak-Stress 3D HEX8 Solid Elements (6-Component Stress Tensor in MPa)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>HEX8 #</th><th>σ_xx</th><th>σ_yy</th><th>σ_zz</th><th>|τ_3D|</th><th>Von Mises σ_vm</th><th>Safety Factor</th></tr></thead><tbody>` +
        top.map(e => {
          const fos = e.vm > 1e-3 ? SyMPa / e.vm : 99;
          return `<tr>
            <td>H${e.id}</td><td>${e.sx.toFixed(1)}</td><td>${e.sy.toFixed(1)}</td><td>${e.sz.toFixed(1)}</td>
            <td>${e.tauMag.toFixed(1)}</td><td style="font-weight:700;color:${fos < 1.2 ? '#E11D48' : '#1D4ED8'};">${e.vm.toFixed(1)} MPa</td>
            <td>${fos >= 99 ? '>99×' : fos.toFixed(2) + '×'}</td>
          </tr>`;
        }).join('') + '</tbody></table></div></div>';
    } else if (lv === 'frame2d' && res.memberResults) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">2D Portal Frame Member Forces &amp; Knee Bending Moments</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Member</th><th>Length (m)</th><th>Axial Force (kN)</th><th>M_start (kN·m)</th><th>M_end (kN·m)</th><th>Peak |M| (kN·m)</th></tr></thead><tbody>` +
        res.memberResults.map(m => `<tr>
          <td><b>${m.name}</b></td><td>${m.L.toFixed(2)}</td>
          <td style="color:${m.axialKN >= 0 ? '#1D4ED8' : '#E11D48'};font-weight:700;">${m.axialKN >= 0 ? '+' : ''}${m.axialKN.toFixed(1)}</td>
          <td>${m.mStartKNm.toFixed(1)}</td><td>${m.mEndKNm.toFixed(1)}</td><td><b>${m.maxMomentKNm.toFixed(1)}</b></td>
        </tr>`).join('') + '</tbody></table></div></div>';
    } else if (lv === 'modal' && res.modes) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">FEM Eigen-Frequencies vs Exact Euler–Bernoulli Theory</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Mode</th><th>FEM Freq (Hz)</th><th>Exact Freq (Hz)</th><th>Error (%)</th><th>Circular ω (rad/s)</th></tr></thead><tbody>` +
        res.modes.map(m => `<tr><td>Mode ${m.mode}</td><td><b>${m.freqHz.toFixed(2)}</b></td><td>${m.exactHz.toFixed(2)}</td><td>${m.errPct >= 0 ? '+' : ''}${m.errPct.toFixed(2)}%</td><td>${m.omega.toFixed(1)}</td></tr>`).join('') +
        '</tbody></table></div></div>';
    } else if (res.u) {
      const cap = Math.min(res.u.length, 12);
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Solved Nodal Vector {u} &amp; Reactions {R} (First ${cap} DOFs)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>DOF</th><th>Constraint</th><th>Applied {F}</th><th>Solved {u}</th><th>Reaction {R}</th></tr></thead><tbody>`;
      for (let i = 0; i < cap; i++) {
        const isFix = i in (res.fixed || {});
        html += `<tr><td>DOF ${i + 1}</td><td>${isFix ? 'Fixed' : 'Free'}</td><td>${fmtNum(res.F[i])}</td><td><b>${fmtNum(res.u[i])}</b></td><td>${isFix ? fmtNum(res.R[i]) : '0'}</td></tr>`;
      }
      html += '</tbody></table></div></div>';
    }
    el.innerHTML = html;
  }

  /* ---------- Colorbar Renderer ---------- */
  function drawColorbar(ctx, x, y, w, h, minVal, maxVal, unit, palette) {
    for (let i = 0; i < h; i++) {
      const frac = 1 - i / h;
      ctx.fillStyle = femColor(frac, palette);
      ctx.fillRect(x, y + i, w, 2);
    }
    ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    for (let k = 0; k <= 4; k++) {
      const val = maxVal - (k / 4) * (maxVal - minVal);
      ctx.fillText(val.toFixed(maxVal < 10 ? 2 : 1), x + w + 6, y + (k / 4) * h + 3);
    }
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 9px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(unit, x + w / 2, y - 8);
  }

  /* ---------- Canvas Backdrop ---------- */
  function drawBackdrop(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#070E1D');
    g.addColorStop(0.55, '#0D172B');
    g.addColorStop(1, '#081020');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148,163,184,0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 24; x < w; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 24; y < h; y += 24) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  }

  /* ---------- Render Active Level onto 760×430 High-DPI Canvas ---------- */
  function drawFrame() {
    const c = document.getElementById('femCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    drawBackdrop(ctx, w, h);

    if (state.animOn) state.t += 0.032;
    const pulse = state.animOn ? (0.55 + 0.45 * Math.sin(state.t * 1.8)) : 1.0;
    const res = state.lastResult;
    if (!res) return;

    const lv = state.level;

    if (lv === 'springs') drawSprings(ctx, w, h, res, pulse);
    else if (lv === 'bar') drawBar1D(ctx, w, h, res, pulse);
    else if (lv === 'truss') drawTruss2D(ctx, w, h, res, pulse);
    else if (lv === 'beam') drawBeam2D(ctx, w, h, res, pulse);
    else if (lv === 'plate') drawPlate2D(ctx, w, h, res, pulse);
    else if (lv === 'modal') drawModalBeam(ctx, w, h, res);
    else if (lv === 'thermal') drawThermal2D(ctx, w, h, res);
    else if (isSolid3D(lv)) drawSolid3D(ctx, w, h, res, pulse);
    else if (lv === 'frame2d') drawFrame2D(ctx, w, h, res, pulse);
  }

  /* --- Draw Level 1: 1D Springs --- */
  function drawSprings(ctx, w, h, res, pulse) {
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 11px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('1D DISCRETE SPRING CHAIN — LIVE NODAL DISPLACEMENT & FORCE EQUILIBRIUM', w / 2, 24);

    const baseXs = [90, 260, 430, 600];
    const maxU = Math.max(1, ...res.u.map(v => Math.abs(v)));
    const visScale = Math.min(42 / maxU, 10) * pulse;
    const cy = 195;

    // Left wall
    ctx.fillStyle = '#334155'; ctx.fillRect(62, cy - 68, 28, 136);
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(90, cy - 68); ctx.lineTo(90, cy + 68); ctx.stroke();
    // Optional Right wall
    if (state.springs.fixRight) {
      ctx.fillStyle = '#334155'; ctx.fillRect(600, cy - 68, 28, 136);
      ctx.beginPath(); ctx.moveTo(600, cy - 68); ctx.lineTo(600, cy + 68); ctx.stroke();
    }

    const xs = baseXs.map((bx, i) => bx + res.u[i] * visScale);
    const maxF = Math.max(10, ...res.elemForces.map(e => Math.abs(e.force)));

    // Draw zig-zag springs colored by tension/compression force
    for (let e = 0; e < res.nElem; e++) {
      const x1 = xs[e], x2 = xs[e + 1];
      const ef = res.elemForces[e];
      const col = ef.force >= 0 ? '#38BDF8' : '#FB7185';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6 + (Math.abs(ef.force) / maxF) * 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, cy);
      const coils = 9, span = x2 - x1;
      for (let k = 1; k < coils; k++) {
        const px = x1 + (span * k) / coils;
        const py = cy + (k % 2 === 0 ? -18 : 18);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x2, cy);
      ctx.stroke();

      // Element label & internal force
      const mx = (x1 + x2) / 2;
      ctx.fillStyle = '#F8FAFC'; ctx.font = '700 10.5px JetBrains Mono, monospace';
      ctx.fillText(`E${e + 1}: k=${ef.k} N/mm`, mx, cy - 32);
      ctx.fillStyle = col;
      ctx.fillText(`f=${ef.force >= 0 ? '+' : ''}${ef.force.toFixed(0)} N`, mx, cy + 44);
    }

    // Draw nodes, ghost reference lines, and force arrows
    for (let i = 0; i < res.nNodes; i++) {
      // Undeformed ghost vertical tick
      ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(baseXs[i], cy - 52); ctx.lineTo(baseXs[i], cy + 62); ctx.stroke();
      ctx.setLineDash([]);

      // Node circle
      ctx.fillStyle = (i in res.fixed) ? '#FBBF24' : '#34D399';
      ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(xs[i], cy, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.font = '800 10px JetBrains Mono, monospace';
      ctx.fillText(String(i + 1), xs[i], cy + 3.5);

      ctx.fillStyle = '#34D399'; ctx.font = '700 10px JetBrains Mono, monospace';
      ctx.fillText(`u${i + 1}=${res.u[i].toFixed(2)}mm`, xs[i], cy + 78);

      // Applied force arrow
      if (Math.abs(res.F[i]) > 1) {
        const dir = res.F[i] > 0 ? 1 : -1;
        const len = 28 + Math.min(44, Math.abs(res.F[i]) / 18);
        ctx.strokeStyle = '#FBBF24'; ctx.fillStyle = '#FBBF24'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(xs[i], cy - 76); ctx.lineTo(xs[i] + dir * len, cy - 76); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xs[i] + dir * len, cy - 76);
        ctx.lineTo(xs[i] + dir * (len - 8), cy - 82); ctx.lineTo(xs[i] + dir * (len - 8), cy - 70); ctx.closePath(); ctx.fill();
        ctx.font = '700 9.5px JetBrains Mono, monospace';
        ctx.fillText(`F${i + 1}=${res.F[i]}N`, xs[i] + dir * (len / 2), cy - 88);
      }
    }

    // Bottom Strain Energy Bar
    ctx.fillStyle = 'rgba(15,23,42,0.75)'; ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
    ctx.fillRect(62, 336, w - 124, 58); ctx.strokeRect(62, 336, w - 124, 58);
    ctx.fillStyle = '#E2E8F0'; ctx.font = '700 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`REACTIONS: R₁ = ${res.R[0].toFixed(0)} N${state.springs.fixRight ? ` | R₄ = ${res.R[3].toFixed(0)} N` : ''}   ·   STORED ENERGY U = ${res.strainEnergy.toFixed(1)} mJ`, w / 2, 370);
  }

  /* --- Draw Level 2: 1D Tapered Bar & Convergence Plot --- */
  function drawBar1D(ctx, w, h, res, pulse) {
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('1D CONTINUUM BAR — ELEMENT STRESS HEATMAP & EXACT vs FEM CONVERGENCE', w / 2, 22);

    const b = state.bar;
    const x0 = 66, barW = 540, cy = 112;
    const maxS = Math.max(1, ...res.elemResults.map(e => Math.abs(e.stressMPa)));

    // Clamped left wall
    ctx.fillStyle = '#334155'; ctx.fillRect(x0 - 20, cy - 54, 20, 108);
    if (b.fixRight) ctx.fillRect(x0 + barW, cy - 54, 20, 108);

    // Draw discrete tapered elements colored by axial stress
    const maxA = Math.max(b.A1, b.A2, 10);
    for (let e = 0; e < res.nElem; e++) {
      const er = res.elemResults[e];
      const px1 = x0 + (er.xA / b.L) * barW;
      const px2 = x0 + (er.xB / b.L) * barW;
      const h1 = 16 + ((b.A1 + (b.A2 - b.A1) * (er.xA / b.L)) / maxA) * 34;
      const h2 = 16 + ((b.A1 + (b.A2 - b.A1) * (er.xB / b.L)) / maxA) * 34;
      const tCol = 0.5 + 0.5 * (er.stressMPa / maxS);
      ctx.fillStyle = femColor(tCol);
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px1, cy - h1); ctx.lineTo(px2, cy - h2);
      ctx.lineTo(px2, cy + h2); ctx.lineTo(px1, cy + h1); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (res.nElem <= 8) {
        ctx.fillStyle = '#0F172A'; ctx.font = '800 9.5px JetBrains Mono, monospace';
        ctx.fillText(`${er.stressMPa.toFixed(0)}`, (px1 + px2) / 2, cy + 3);
      }
    }
    // Draw nodes
    for (let i = 0; i < res.nNodes; i++) {
      const nx = x0 + (res.coords[i] / b.L) * barW;
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(nx, cy, 4, 0, Math.PI * 2); ctx.fill();
    }
    drawColorbar(ctx, 646, 56, 16, 120, -maxS, maxS, 'σ (MPa)');

    // Bottom Left Plot: Exact vs FEM Displacement u(x)
    const drawMiniPlot = (gx, gy, gw, gh, title, yLabel, exactPts, femPts, col) => {
      ctx.fillStyle = 'rgba(10,18,35,0.85)'; ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
      ctx.fillRect(gx, gy, gw, gh); ctx.strokeRect(gx, gy, gw, gh);
      ctx.fillStyle = '#CBD5E1'; ctx.font = '700 9.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(title, gx + 8, gy - 6);

      const allY = exactPts.map(p => p[1]).concat(femPts.map(p => p[1]));
      let yMin = Math.min(0, ...allY), yMax = Math.max(0.01, ...allY);
      const pad = (yMax - yMin) * 0.14 || 0.1;
      yMin -= pad; yMax += pad;
      const toX = x => gx + 12 + (x / b.L) * (gw - 24);
      const toY = y => gy + gh - 12 - ((y - yMin) / (yMax - yMin)) * (gh - 24);

      // Exact dashed curve
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
      ctx.beginPath();
      exactPts.forEach((p, i) => { if (i === 0) ctx.moveTo(toX(p[0]), toY(p[1])); else ctx.lineTo(toX(p[0]), toY(p[1])); });
      ctx.stroke(); ctx.setLineDash([]);

      // FEM glowing curve
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 8;
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      ctx.beginPath();
      femPts.forEach((p, i) => { if (i === 0) ctx.moveTo(toX(p[0]), toY(p[1])); else ctx.lineTo(toX(p[0]), toY(p[1])); });
      ctx.stroke(); ctx.restore();

      ctx.fillStyle = '#94A3B8'; ctx.font = '600 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText(`${yMax.toFixed(1)} ${yLabel}`, gx + gw - 6, gy + 13);
      ctx.fillText(`${yMin.toFixed(1)}`, gx + gw - 6, gy + gh - 5);
    };

    const uFem = res.coords.map((x, i) => [x, res.u[i] * 1000 * pulse]);
    const uExact = res.exactSamples.map(s => [s.x, s.uMm * pulse]);
    drawMiniPlot(46, 224, 318, 178, 'DISPLACEMENT u(x): FEM (CYAN) vs EXACT (DASHED)', 'mm', uExact, uFem, '#38BDF8');

    // Step-wise element stress vs exact continuous stress
    const sFem = [];
    res.elemResults.forEach(er => { sFem.push([er.xA, er.stressMPa], [er.xB, er.stressMPa]); });
    const sExact = res.exactSamples.map(s => [s.x, s.stressMPa]);
    drawMiniPlot(396, 224, 318, 178, 'AXIAL STRESS σ(x): ELEMENT STEPS vs EXACT', 'MPa', sExact, sFem, '#FBBF24');
  }

  /* --- Draw Level 3: Interactive 2D Truss Software Workbench --- */
  function drawTruss2D(ctx, w, h, res, pulse) {
    const tr = state.truss;
    const nodes = tr.nodes;
    const vp = getTrussViewport(w, h, nodes);

    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`2D TRUSS FEA WORKBENCH · ${tr.nodes.length} NODES · ${tr.elements.length} MEMBERS · TOOL: ${tr.tool.toUpperCase()}`, 18, 22);

    const maxD = Math.max(1e-6, res.maxDispMm / 1000);
    const autoMag = res.singular ? 0 : (0.36 / maxD) * state.scale * pulse;
    const maxS = Math.max(1, res.maxStress);

    // 1. Undeformed ghost wireframe
    if (state.showDeformed && !res.singular) {
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      tr.elements.forEach(el => {
        const a = vp.toPx(nodes[el.i].x, nodes[el.i].y);
        const b = vp.toPx(nodes[el.j].x, nodes[el.j].y);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    // 2. Deformed stress-colored members
    res.elemResults.forEach((er, idx) => {
      const n1 = nodes[er.i], n2 = nodes[er.j];
      const u1x = res.u[2 * er.i] * autoMag, u1y = res.u[2 * er.i + 1] * autoMag;
      const u2x = res.u[2 * er.j] * autoMag, u2y = res.u[2 * er.j + 1] * autoMag;
      const p1 = vp.toPx(n1.x + u1x, n1.y + u1y);
      const p2 = vp.toPx(n2.x + u2x, n2.y + u2y);
      const isHover = state.hoverInfo && state.hoverInfo.type === 'elem' && state.hoverInfo.idx === idx;
      const col = er.buckled ? '#F43F5E' : femColor(0.5 + 0.5 * (er.stressMPa / maxS));
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = isHover ? 8.5 : (4.5 + (Math.abs(er.stressMPa) / maxS) * 2.5);
      ctx.lineCap = 'round';
      if (isHover) { ctx.shadowColor = col; ctx.shadowBlur = 14; }
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      ctx.restore();

      // Member force badge at midpoint
      const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
      ctx.fillStyle = 'rgba(7,14,29,0.78)';
      ctx.fillRect(mx - 24, my - 8, 48, 15);
      ctx.fillStyle = er.forceKN >= 0 ? '#7DD3FC' : '#FDA4AF';
      ctx.font = '700 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${er.forceKN >= 0 ? '+' : ''}${er.forceKN.toFixed(0)}kN`, mx, my + 2.5);
    });

    // 3. Draw supports, applied loads, and nodes
    nodes.forEach((n, i) => {
      const ux = res.singular ? 0 : res.u[2 * i] * autoMag;
      const uy = res.singular ? 0 : res.u[2 * i + 1] * autoMag;
      const p0 = vp.toPx(n.x, n.y);
      const p = vp.toPx(n.x + ux, n.y + uy);

      // Support triangle / roller symbol
      if (n.fixX || n.fixY) {
        ctx.fillStyle = n.fixX && n.fixY ? '#FBBF24' : '#34D399';
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1] + 7); ctx.lineTo(p0[0] - 11, p0[1] + 22); ctx.lineTo(p0[0] + 11, p0[1] + 22);
        ctx.closePath(); ctx.fill();
        if (!(n.fixX && n.fixY)) {
          ctx.beginPath(); ctx.arc(p0[0] - 6, p0[1] + 26, 3, 0, Math.PI * 2); ctx.arc(p0[0] + 6, p0[1] + 26, 3, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Applied force arrow
      const fx = n.fx * tr.loadScale, fy = n.fy * tr.loadScale;
      if (Math.hypot(fx, fy) > 0.5) {
        const ang = Math.atan2(-fy, fx);
        const len = 34;
        ctx.strokeStyle = '#FBBF24'; ctx.fillStyle = '#FBBF24'; ctx.lineWidth = 2.6;
        const sx = p[0] - Math.cos(ang) * len, sy = p[1] - Math.sin(ang) * len;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(p[0] - Math.cos(ang) * 9, p[1] - Math.sin(ang) * 9); ctx.stroke();
        ctx.font = '700 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(`${Math.hypot(fx, fy).toFixed(0)}kN`, sx, sy - 6);
      }

      // Node dot
      const isPend = tr.pendingNode === i;
      ctx.fillStyle = isPend ? '#FBBF24' : '#F8FAFC';
      ctx.strokeStyle = isPend ? '#F59E0B' : '#0EA5E9';
      ctx.lineWidth = isPend ? 3 : 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], isPend ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.font = '800 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), p[0], p[1] + 3);
    });

    drawColorbar(ctx, w - 68, 52, 15, 290, -maxS, maxS, 'σ (MPa)');
    ctx.fillStyle = '#94A3B8'; ctx.font = '600 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('Blue = Tension (+) · Red = Compression (−)', 18, h - 14);
  }

  /* --- Draw Level 4: 2D Euler-Bernoulli Beam --- */
  function drawBeam2D(ctx, w, h, res, pulse) {
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HERMITE CUBIC BEAM FEA — DEFORMED ELASTICA, BENDING MOMENT (BMD) & SHEAR (SFD)', w / 2, 22);

    const x0 = 64, bw = 632, yBeam = 122;
    const toX = x => x0 + (x / res.L) * bw;

    // Undeformed reference beam
    ctx.strokeStyle = 'rgba(148,163,184,0.32)'; ctx.lineWidth = 4; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(x0, yBeam); ctx.lineTo(x0 + bw, yBeam); ctx.stroke(); ctx.setLineDash([]);

    // Deformed smooth Hermite elastica
    const maxW = Math.max(0.01, res.maxWmm);
    const wScale = (48 / maxW) * pulse;
    ctx.save(); ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 10;
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4;
    ctx.beginPath();
    res.samples.forEach((s, i) => {
      const px = toX(s.x), py = yBeam - s.wMm * wScale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.restore();

    // Beam element nodes
    for (let i = 0; i < res.nNodes; i++) {
      const nx = toX((res.L * i) / res.nElem);
      const ny = yBeam - res.u[2 * i] * 1000 * wScale;
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(nx, ny, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Point load arrow
    if (state.beam.P_kN > 0) {
      const xp = toX(res.xP);
      ctx.strokeStyle = '#FB7185'; ctx.fillStyle = '#FB7185'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(xp, yBeam - 58); ctx.lineTo(xp, yBeam - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xp, yBeam - 6); ctx.lineTo(xp - 6, yBeam - 18); ctx.lineTo(xp + 6, yBeam - 18); ctx.closePath(); ctx.fill();
      ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`P=${state.beam.P_kN} kN`, xp, yBeam - 64);
    }

    // Bottom Left: Bending Moment Diagram (BMD)
    const drawDiagram = (gx, gy, gw, gh, title, vals, col, unit) => {
      ctx.fillStyle = 'rgba(10,18,35,0.85)'; ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
      ctx.fillRect(gx, gy, gw, gh); ctx.strokeRect(gx, gy, gw, gh);
      ctx.fillStyle = '#CBD5E1'; ctx.font = '700 9.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(title, gx + 6, gy - 6);
      const maxV = Math.max(0.5, ...vals.map(v => Math.abs(v[1])));
      const midY = gy + gh / 2;
      ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.beginPath(); ctx.moveTo(gx + 8, midY); ctx.lineTo(gx + gw - 8, midY); ctx.stroke();
      ctx.fillStyle = col + '33'; ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(gx + 10, midY);
      vals.forEach(p => {
        const px = gx + 10 + (p[0] / res.L) * (gw - 20);
        const py = midY - (p[1] / maxV) * (gh * 0.40);
        ctx.lineTo(px, py);
      });
      ctx.lineTo(gx + gw - 10, midY); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText(`Peak: ±${maxV.toFixed(1)} ${unit}`, gx + gw - 8, gy + 14);
    };

    drawDiagram(48, 224, 316, 176, 'BENDING MOMENT DIAGRAM M(x) = EI·w″', res.samples.map(s => [s.x, s.MkNm]), '#FBBF24', 'kN·m');
    drawDiagram(396, 224, 316, 176, 'SHEAR FORCE DIAGRAM V(x) = EI·w‴', res.samples.map(s => [s.x, s.VkN]), '#34D399', 'kN');
  }

  /* --- Draw Level 5: 2D Plane-Stress CST Continuum Mesh & Von Mises Contour --- */
  function drawPlate2D(ctx, w, h, res, pulse) {
    const pl = state.plate;
    const fldName = pl.field === 'vm' ? 'VON MISES STRESS (MPa)' : (pl.field === 'sxx' ? 'AXIAL STRESS σ_xx (MPa)' : 'DISPLACEMENT |u| (mm)');
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`2D PLANE-STRESS CST FEA · ${fldName} · ${res.nElem} TRIANGLES`, 18, 22);

    const padL = 62, padR = 112, padT = 56, padB = 56;
    const sc = Math.min((w - padL - padR) / res.mesh.L, (h - padT - padB) / res.mesh.H);
    const ox = padL + ((w - padL - padR) - res.mesh.L * sc) / 2;
    const oy = padT + ((h - padT - padB) + res.mesh.H * sc) / 2;
    const maxD = Math.max(1e-6, res.maxDispMm / 1000);
    const defScale = (0.045 / maxD) * pulse;

    const pt = (ni) => {
      const n = res.nodes[ni];
      return [ox + (n.x + res.u[2 * ni] * defScale) * sc, oy - (n.y + res.u[2 * ni + 1] * defScale) * sc];
    };

    const maxVal = pl.field === 'vm' ? Math.max(1, res.maxVM)
      : (pl.field === 'sxx' ? Math.max(1, res.maxSxx) : Math.max(0.001, res.maxDispMm));
    const minVal = pl.field === 'sxx' ? -maxVal : 0;

    // Fill each triangle with exact FEA color
    for (let e = 0; e < res.elemStress.length; e++) {
      const es = res.elemStress[e];
      const [i, j, m] = es.nodes;
      const p1 = pt(i), p2 = pt(j), p3 = pt(m);
      let val;
      if (pl.field === 'vm') val = (res.nodalVM[i] + res.nodalVM[j] + res.nodalVM[m]) / 3;
      else if (pl.field === 'sxx') val = es.sxx;
      else val = (res.nodalDispMm[i] + res.nodalDispMm[j] + res.nodalDispMm[m]) / 3;
      const norm = (val - minVal) / Math.max(1e-9, maxVal - minVal);
      ctx.fillStyle = femColor(norm);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath();
      ctx.fill();
      if (state.showMesh) {
        ctx.strokeStyle = 'rgba(15,23,42,0.42)'; ctx.lineWidth = 0.85; ctx.stroke();
      }
    }

    // Highlight fixed boundary & load edge arrows
    res.nodes.forEach((n, i) => {
      const p = pt(i);
      if (n.fixX || n.fixY) {
        ctx.fillStyle = '#FBBF24'; ctx.fillRect(p[0] - 4, p[1] - 4, 8, 8);
      }
      if (n.loadSide) {
        ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 2;
        if (n.loadSide === 'rightX') {
          ctx.beginPath(); ctx.moveTo(p[0] + 4, p[1]); ctx.lineTo(p[0] + 22, p[1]); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(p[0], p[1] - 20); ctx.lineTo(p[0], p[1] - 4); ctx.stroke();
        }
      }
    });

    drawColorbar(ctx, w - 74, 58, 16, 290, minVal, maxVal, pl.field === 'disp' ? 'mm' : 'MPa');
  }

  /* --- Draw Level 6: Modal Beam Eigen-Solver --- */
  function drawModalBeam(ctx, w, h, res) {
    const md = state.modal;
    const m = res.modes[md.activeMode] || res.modes[0];
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`DYNAMIC MODAL FEM · MODE ${m.mode}: f_FEM = ${m.freqHz.toFixed(2)} Hz vs EXACT = ${m.exactHz.toFixed(2)} Hz`, w / 2, 24);

    const x0 = 72, bw = 616, cy = 195;
    const osc = state.animOn ? Math.sin(state.t * (2.0 + md.activeMode * 0.95)) : 1.0;
    const amp = 78;

    // Undeformed dashed centerline
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x0 + bw, cy); ctx.stroke(); ctx.setLineDash([]);

    // Clamped / Pinned ends
    ctx.fillStyle = '#334155';
    if (md.bc === 'cant' || md.bc === 'fixed') ctx.fillRect(x0 - 18, cy - 58, 18, 116);
    if (md.bc === 'fixed') ctx.fillRect(x0 + bw, cy - 58, 18, 116);

    // Ghost +/- envelope
    [1, -1].forEach(sgn => {
      ctx.strokeStyle = 'rgba(56,189,248,0.20)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      m.curve.forEach((p, i) => {
        const px = x0 + (p.x / res.L) * bw, py = cy - sgn * p.w * amp;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    // Live vibrating mode shape with phosphor glow
    ctx.save(); ctx.shadowColor = '#34D399'; ctx.shadowBlur = 12;
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4.2;
    ctx.beginPath();
    m.curve.forEach((p, i) => {
      const px = x0 + (p.x / res.L) * bw, py = cy - osc * p.w * amp;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.restore();

    // FEM Nodes & Zero-Crossing Vibration Nodes
    for (let i = 0; i < res.nNodes; i++) {
      const nx = x0 + (i / res.nElem) * bw;
      const ny = cy - osc * m.phiFull[2 * i] * amp;
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(nx, ny, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // Bottom Frequency Bar Chart comparing Modes 1..4 FEM vs Exact
    const gy = 324, gh = 78;
    ctx.fillStyle = 'rgba(10,18,35,0.82)'; ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
    ctx.fillRect(72, gy, bw, gh); ctx.strokeRect(72, gy, bw, gh);
    res.modes.forEach((mo, idx) => {
      const bx = 112 + idx * 145;
      ctx.fillStyle = idx === md.activeMode ? '#34D399' : '#94A3B8';
      ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`MODE ${mo.mode}`, bx, gy + 20);
      ctx.fillStyle = '#F8FAFC'; ctx.font = '800 13px JetBrains Mono, monospace';
      ctx.fillText(`${mo.freqHz.toFixed(1)} Hz`, bx, gy + 42);
      ctx.fillStyle = Math.abs(mo.errPct) < 2 ? '#34D399' : '#FBBF24'; ctx.font = '600 9px JetBrains Mono, monospace';
      ctx.fillText(`Exact ${mo.exactHz.toFixed(1)} (${mo.errPct >= 0 ? '+' : ''}${mo.errPct.toFixed(1)}%)`, bx, gy + 62);
    });
  }

  /* --- Draw Level 7: 2D Thermal Conduction + Convection FEM --- */
  function drawThermal2D(ctx, w, h, res) {
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`2D STEADY-STATE THERMAL FEM · ISOTHERM CONTOUR & HEAT FLUX VECTORS (q″ = −k∇T)`, 18, 22);

    const padL = 68, padR = 112, padT = 56, padB = 56;
    const sc = Math.min((w - padL - padR) / res.L, (h - padT - padB) / res.H);
    const ox = padL + ((w - padL - padR) - res.L * sc) / 2;
    const oy = padT + ((h - padT - padB) + res.H * sc) / 2;
    const pt = (ni) => [ox + res.nodes[ni].x * sc, oy - res.nodes[ni].y * sc];
    const spanT = Math.max(1, res.Tmax - res.Tmin);

    for (let e = 0; e < res.tris.length; e++) {
      const [i, j, m] = res.tris[e];
      const p1 = pt(i), p2 = pt(j), p3 = pt(m);
      const tAvg = (res.T[i] + res.T[j] + res.T[m]) / 3;
      ctx.fillStyle = femColor((tAvg - res.Tmin) / spanT, 'thermal');
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.22)'; ctx.lineWidth = 0.6; ctx.stroke();
    }

    // Draw Fourier heat flux vectors
    const step = res.tris.length > 120 ? 3 : 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 1.4;
    for (let e = 0; e < res.elemFlux.length; e += step) {
      const ef = res.elemFlux[e];
      if (ef.qMag < res.maxFlux * 0.05) continue;
      const cx = ox + ef.cx * sc, cy = oy - ef.cy * sc;
      const len = 8 + (ef.qMag / Math.max(1, res.maxFlux)) * 18;
      const ang = Math.atan2(-ef.qy, ef.qx);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); ctx.stroke();
    }

    // Heated left wall bar
    ctx.fillStyle = '#EF4444'; ctx.fillRect(ox - 10, oy - res.H * sc, 10, res.H * sc);
    ctx.fillStyle = '#FCA5A5'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${state.thermal.Tbase}°C`, ox - 28, oy - (res.H * sc) / 2);

    drawColorbar(ctx, w - 74, 58, 16, 290, res.Tmin, res.Tmax, 'T (°C)', 'thermal');
  }

  /* --- Draw Levels 8–11: Real 3D HEX8 Solid Mesh Interactive Orbit Viewport --- */
  function drawSolid3D(ctx, w, h, res, pulse) {
    const lv = state.level;
    const cfg = state[lv];
    const fldMap = {
      vm: ['VON MISES STRESS σ_vm (MPa)', res.nodalVM, 0, Math.max(1, res.maxVM), 'MPa'],
      sxx: ['AXIAL STRESS σ_xx (MPa)', res.nodalSxx, -Math.max(1, res.maxSxx), Math.max(1, res.maxSxx), 'MPa'],
      tau: ['3D SHEAR MAGNITUDE |τ| (MPa)', res.nodalTau, 0, Math.max(1, res.maxTau), 'MPa'],
      disp: ['TOTAL 3D DISPLACEMENT |u| (mm)', res.nodalDispMm, 0, Math.max(0.001, res.maxDispMm), 'mm']
    };
    const [fldLabel, nodalVals, minVal, maxVal, unit] = fldMap[cfg.field] || fldMap.vm;

    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`3D HEX8 SOLID FEA · ${fldLabel} · ${res.nElem} BRICKS (${res.ndof} DOFs)`, 18, 22);

    // Compute bounding box center & radius of undeformed 3D solid
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    res.nodes.forEach(n => {
      if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
      if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
    });
    const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
    const rad = Math.max(0.05, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5);

    const maxD = Math.max(1e-7, res.maxDispMm / 1000);
    const visScale = ((rad * 0.22) / maxD) * state.scale * pulse;

    const cosY = Math.cos(state.cam3d.yaw), sinY = Math.sin(state.cam3d.yaw);
    const cosP = Math.cos(state.cam3d.pitch), sinP = Math.sin(state.cam3d.pitch);
    const cxPx = w * 0.46, cyPx = h * 0.53;
    const fovScale = Math.min(w - 170, h - 92) * 0.56 / rad;

    const project = (x, y, z) => {
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const x1 = dx * cosY - dz * sinY;
      const z1 = dx * sinY + dz * cosY;
      const y2 = dy * cosP - z1 * sinP;
      const z2 = dy * sinP + z1 * cosP;
      const persp = 3.6 / Math.max(1.2, 3.6 - z2 / (rad * 2.4));
      return { sx: cxPx + x1 * fovScale * persp, sy: cyPx - y2 * fovScale * persp, z: z2, vx: x1, vy: y2 };
    };

    // Project deformed 3D nodes
    const proj = res.nodes.map((n, i) => project(
      n.x + res.u[3 * i] * visScale,
      n.y + res.u[3 * i + 1] * visScale,
      n.z + res.u[3 * i + 2] * visScale
    ));

    // Build exterior quad face list and painter-sort back-to-front
    const faces = res.extFaces.map(f => {
      const pts = f.nodes.map(ni => proj[ni]);
      const zAvg = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
      const val = (nodalVals[f.nodes[0]] + nodalVals[f.nodes[1]] + nodalVals[f.nodes[2]] + nodalVals[f.nodes[3]]) * 0.25;
      // 3D face normal in camera space for crisp Lambert shading
      const ax = pts[1].vx - pts[0].vx, ay = pts[1].vy - pts[0].vy, az = pts[1].z - pts[0].z;
      const bx = pts[2].vx - pts[0].vx, by = pts[2].vy - pts[0].vy, bz = pts[2].z - pts[0].z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      // Light from top-left-front
      const dot = Math.abs((nx * -0.35 + ny * 0.55 + nz * 0.76) / nLen);
      return { pts, zAvg, val, shade: 0.76 + 0.24 * dot };
    });
    faces.sort((a, b) => a.zAvg - b.zAvg);

    const span = Math.max(1e-9, maxVal - minVal);
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const norm = (f.val - minVal) / span;
      ctx.fillStyle = femColor(norm);
      ctx.beginPath();
      ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
      ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
      ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
      ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
      ctx.closePath();
      ctx.fill();
      // Subtle 3D shading overlay to separate orthogonal faces visually
      if (f.shade < 0.96) {
        ctx.fillStyle = `rgba(7,14,29,${((1 - f.shade) * 0.95).toFixed(2)})`;
        ctx.fill();
      }
      ctx.strokeStyle = state.showMesh ? 'rgba(15,23,42,0.68)' : 'rgba(15,23,42,0.20)';
      ctx.lineWidth = state.showMesh ? 1.15 : 0.55;
      ctx.stroke();
    }

    // Highlight clamped 3D support nodes & applied 3D load arrows
    res.nodes.forEach((n, i) => {
      const p = proj[i];
      if (n.fixX || n.fixY || n.fixZ) {
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1;
        ctx.fillRect(p.sx - 3.5, p.sy - 3.5, 7, 7);
        ctx.strokeRect(p.sx - 3.5, p.sy - 3.5, 7, 7);
      }
      const fMag = Math.hypot(n.fx, n.fy, n.fz);
      if (fMag > 1) {
        const sLen = rad * 0.28;
        const dx = (n.fx / fMag) * sLen, dy = (n.fy / fMag) * sLen, dz = (n.fz / fMag) * sLen;
        const pTip = project(
          n.x + res.u[3 * i] * visScale + dx,
          n.y + res.u[3 * i + 1] * visScale + dy,
          n.z + res.u[3 * i + 2] * visScale + dz
        );
        ctx.strokeStyle = '#FB7185'; ctx.fillStyle = '#FB7185'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(pTip.sx, pTip.sy); ctx.stroke();
        const ang = Math.atan2(pTip.sy - p.sy, pTip.sx - p.sx);
        ctx.beginPath();
        ctx.moveTo(pTip.sx, pTip.sy);
        ctx.lineTo(pTip.sx - 7 * Math.cos(ang - 0.45), pTip.sy - 7 * Math.sin(ang - 0.45));
        ctx.lineTo(pTip.sx - 7 * Math.cos(ang + 0.45), pTip.sy - 7 * Math.sin(ang + 0.45));
        ctx.closePath(); ctx.fill();
      }
    });

    // Rotating 3D XYZ Orientation Triad (bottom-left)
    const tx = 52, ty = h - 46, tLen = 26;
    const axes = [
      { v: [1, 0, 0], c: '#FB7185', l: 'X' },
      { v: [0, 1, 0], c: '#34D399', l: 'Y' },
      { v: [0, 0, 1], c: '#38BDF8', l: 'Z' }
    ];
    axes.forEach(a => {
      const x1 = a.v[0] * cosY - a.v[2] * sinY;
      const z1 = a.v[0] * sinY + a.v[2] * cosY;
      const y2 = a.v[1] * cosP - z1 * sinP;
      ctx.strokeStyle = a.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + x1 * tLen, ty - y2 * tLen); ctx.stroke();
      ctx.fillStyle = a.c; ctx.font = '800 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(a.l, tx + x1 * (tLen + 9), ty - y2 * (tLen + 9) + 3);
    });

    // Legend footer & vertical colorbar
    ctx.fillStyle = '#94A3B8'; ctx.font = '600 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ORBIT 3D MESH · Gold Squares = Fixed Support · Coral Arrows = 3D Loads', 96, h - 14);
    drawColorbar(ctx, w - 74, 56, 16, 290, minVal, maxVal, unit);
  }

  /* --- Draw Level 12: 2D Rigid Portal Frame (3 DOFs/Node: u, v, theta) --- */
  function drawFrame2D(ctx, w, h, res, pulse) {
    const fr = state.frame2d;
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('2D RIGID PORTAL FRAME (3 DOFs/NODE: u, v, θ) — WIND SIDESWAY + ROOF UDL ELASTICA', w / 2, 22);

    const padL = 104, padR = 104, padT = 84, padB = 72;
    const sc = Math.min((w - padL - padR) / res.L, (h - padT - padB) / res.H);
    const ox = padL + ((w - padL - padR) - res.L * sc) * 0.5;
    const oy = padT + (h - padT - padB);
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    // Ground beam line
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ox - 54, oy); ctx.lineTo(ox + res.L * sc + 54, oy); ctx.stroke();

    // Undeformed dashed portal outline
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath();
    res.nodes.forEach((n, i) => {
      const p = toPx(n.x, n.y);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    });
    ctx.stroke(); ctx.setLineDash([]);

    // Exaggeration factor so sway & roof sag are visually clear
    const maxSwayM = Math.max(1e-5, res.swayMm / 1000);
    const mag = Math.min(260, (res.L * 0.11) / maxSwayM) * pulse;

    // Draw smooth Hermite cubic deformed curve for each of the 3 frame members
    const cols = ['#38BDF8', '#FBBF24', '#34D399'];
    res.elemMats.forEach((em, idx) => {
      const m = res.members[idx];
      const n1 = res.nodes[m.i], n2 = res.nodes[m.j];
      const ul = res.memberResults[idx].ul;
      const Lm = em.Lm;
      ctx.save(); ctx.shadowColor = cols[idx]; ctx.shadowBlur = 10;
      ctx.strokeStyle = cols[idx]; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
      ctx.beginPath();
      const segs = 28;
      for (let s = 0; s <= segs; s++) {
        const xi = s / segs;
        // Linear axial interpolation + cubic Hermite transverse deflection
        const uLoc = (1 - xi) * ul[0] + xi * ul[3];
        const H1 = 1 - 3 * xi * xi + 2 * xi * xi * xi;
        const H2 = Lm * (xi - 2 * xi * xi + xi * xi * xi);
        const H3 = 3 * xi * xi - 2 * xi * xi * xi;
        const H4 = Lm * (-xi * xi + xi * xi * xi);
        const vLoc = H1 * ul[1] + H2 * ul[2] + H3 * ul[4] + H4 * ul[5];
        const gx = n1.x + em.c * (xi * Lm) + (em.c * uLoc - em.s * vLoc) * mag;
        const gy = n1.y + em.s * (xi * Lm) + (em.s * uLoc + em.c * vLoc) * mag;
        const p = toPx(gx, gy);
        if (s === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke(); ctx.restore();
    });

    // Draw Fixed or Pinned column base symbols at N1 and N4
    [0, 3].forEach(ni => {
      const p = toPx(res.nodes[ni].x, res.nodes[ni].y);
      if (fr.fixBase) {
        ctx.fillStyle = '#FBBF24'; ctx.fillRect(p[0] - 18, p[1], 36, 12);
        ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.5; ctx.strokeRect(p[0] - 18, p[1], 36, 12);
      } else {
        ctx.fillStyle = '#34D399';
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 14, p[1] + 18); ctx.lineTo(p[0] + 14, p[1] + 18); ctx.closePath(); ctx.fill();
      }
    });

    // Draw Horizontal Wind Arrow at Left Knee (N2)
    const pK2 = toPx(res.nodes[1].x + res.u[3] * mag, res.nodes[1].y + res.u[4] * mag);
    const pK3 = toPx(res.nodes[2].x + res.u[6] * mag, res.nodes[2].y + res.u[7] * mag);
    if (fr.Fh_kN > 0) {
      ctx.strokeStyle = '#FB7185'; ctx.fillStyle = '#FB7185'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pK2[0] - 66, pK2[1]); ctx.lineTo(pK2[0] - 12, pK2[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pK2[0] - 8, pK2[1]); ctx.lineTo(pK2[0] - 20, pK2[1] - 7); ctx.lineTo(pK2[0] - 20, pK2[1] + 7); ctx.closePath(); ctx.fill();
      ctx.font = '800 10px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText(`Wind ${fr.Fh_kN} kN`, pK2[0] - 16, pK2[1] - 12);
    }

    // Draw Distributed Roof Gravity UDL Arrows along Girder N2-N3
    if (fr.q_kNm > 0) {
      const p0L = toPx(0, res.H), p0R = toPx(res.L, res.H);
      ctx.strokeStyle = '#FBBF24'; ctx.fillStyle = '#FBBF24'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(p0L[0], p0L[1] - 34); ctx.lineTo(p0R[0], p0R[1] - 34); ctx.stroke();
      for (let k = 0; k <= 6; k++) {
        const ax = p0L[0] + (k / 6) * (p0R[0] - p0L[0]);
        ctx.beginPath(); ctx.moveTo(ax, p0L[1] - 34); ctx.lineTo(ax, p0L[1] - 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ax, p0L[1] - 8); ctx.lineTo(ax - 4, p0L[1] - 16); ctx.lineTo(ax + 4, p0L[1] - 16); ctx.closePath(); ctx.fill();
      }
      ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Roof UDL q = ${fr.q_kNm} kN/m`, (p0L[0] + p0R[0]) / 2, p0L[1] - 42);
    }

    // Node circles & labels
    res.nodes.forEach((n, i) => {
      const p = toPx(n.x + res.u[3 * i] * mag, n.y + res.u[3 * i + 1] * mag);
      ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.font = '800 8.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), p[0], p[1] + 3);
    });

    // Member Peak Moment & Axial Badges
    const mr = res.memberResults;
    const badge = (x, y, line1, line2, col) => {
      ctx.fillStyle = 'rgba(7,14,29,0.86)'; ctx.strokeStyle = col; ctx.lineWidth = 1.2;
      ctx.fillRect(x - 62, y - 18, 124, 34); ctx.strokeRect(x - 62, y - 18, 124, 34);
      ctx.fillStyle = col; ctx.font = '700 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(line1, x, y - 4);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(line2, x, y + 10);
    };
    const pMidL = toPx(0, res.H * 0.48), pMidR = toPx(res.L, res.H * 0.48), pMidT = toPx(res.L * 0.5, res.H);
    badge(pMidL[0] - 42, pMidL[1], `L-Col |M|=${mr[0].maxMomentKNm.toFixed(1)}`, `N=${mr[0].axialKN.toFixed(1)} kN`, '#38BDF8');
    badge(pMidT[0], pMidT[1] + 34, `Girder |M|=${mr[1].maxMomentKNm.toFixed(1)}`, `Sway Δx=${res.swayMm.toFixed(2)} mm`, '#FBBF24');
    badge(pMidR[0] + 42, pMidR[1], `R-Col |M|=${mr[2].maxMomentKNm.toFixed(1)}`, `N=${mr[2].axialKN.toFixed(1)} kN`, '#34D399');

    ctx.fillStyle = '#94A3B8'; ctx.font = '600 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Base Mode: ${fr.fixBase ? 'FIXED CLAMPED (θ₁ = θ₄ = 0)' : 'PINNED HINGED (Free Base Rotation)'}  ·  90° Welded Rigid Knees Stay 90°`, w / 2, h - 16);
  }

  /* ---------- Interactive Canvas Click & Hover Handler (2D Truss CAD!) ---------- */
  function bindCanvasEvents() {
    const c = document.getElementById('femCanvas');
    if (!c || c._femBound) return;
    c._femBound = true;

    const getCanvasXY = (e) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
    };

    c.addEventListener('mousedown', (e) => {
      if (isSolid3D(state.level)) {
        state.cam3d.dragging = true;
        state.cam3d.lx = e.clientX;
        state.cam3d.ly = e.clientY;
      }
    });
    window.addEventListener('mouseup', () => { state.cam3d.dragging = false; });

    c.addEventListener('mousemove', (e) => {
      if (isSolid3D(state.level) && state.cam3d.dragging) {
        state.cam3d.yaw += (e.clientX - state.cam3d.lx) * 0.011;
        state.cam3d.pitch = Math.max(-1.25, Math.min(1.25, state.cam3d.pitch + (e.clientY - state.cam3d.ly) * 0.011));
        state.cam3d.lx = e.clientX;
        state.cam3d.ly = e.clientY;
        return;
      }
      if (state.level !== 'truss' || !state.lastResult) { state.hoverInfo = null; return; }
      const [mx, my] = getCanvasXY(e);
      const vp = getTrussViewport(c.width, c.height, state.truss.nodes);
      let best = -1, bestD = 14;
      state.truss.elements.forEach((el, idx) => {
        const a = vp.toPx(state.truss.nodes[el.i].x, state.truss.nodes[el.i].y);
        const b = vp.toPx(state.truss.nodes[el.j].x, state.truss.nodes[el.j].y);
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        const u = l2 > 0 ? Math.max(0, Math.min(1, ((mx - a[0]) * dx + (my - a[1]) * dy) / l2)) : 0;
        const d = Math.hypot(mx - (a[0] + u * dx), my - (a[1] + u * dy));
        if (d < bestD) { bestD = d; best = idx; }
      });
      state.hoverInfo = best >= 0 ? { type: 'elem', idx: best } : null;
    });

    c.addEventListener('click', (e) => {
      if (state.level !== 'truss') return;
      const [mx, my] = getCanvasXY(e);
      const tr = state.truss;
      const vp = getTrussViewport(c.width, c.height, tr.nodes);

      // Find nearest node
      let hitNode = -1, bestND = 18;
      tr.nodes.forEach((n, i) => {
        const p = vp.toPx(n.x, n.y);
        const d = Math.hypot(mx - p[0], my - p[1]);
        if (d < bestND) { bestND = d; hitNode = i; }
      });

      if (tr.tool === 'addNode') {
        const [wx, wy] = vp.toWorld(mx, my);
        const gx = Math.round(wx * 2) / 2;
        const gy = Math.round(wy * 2) / 2;
        tr.nodes.push({ x: gx, y: gy, fixX: false, fixY: false, fx: 0, fy: 0 });
        solveCurrent();
      } else if (tr.tool === 'addMember' && hitNode >= 0) {
        if (tr.pendingNode < 0) {
          tr.pendingNode = hitNode;
        } else if (tr.pendingNode !== hitNode) {
          const exists = tr.elements.some(el => (el.i === tr.pendingNode && el.j === hitNode) || (el.i === hitNode && el.j === tr.pendingNode));
          if (!exists) tr.elements.push({ i: tr.pendingNode, j: hitNode, A_cm2: tr.area });
          tr.pendingNode = -1;
          solveCurrent();
        } else {
          tr.pendingNode = -1;
        }
        updateTrussHint();
      } else if (tr.tool === 'toggleSupport' && hitNode >= 0) {
        const n = tr.nodes[hitNode];
        if (!n.fixX && !n.fixY) { n.fixX = true; n.fixY = true; }
        else if (n.fixX && n.fixY) { n.fixX = false; n.fixY = true; }
        else if (!n.fixX && n.fixY) { n.fixX = true; n.fixY = false; }
        else { n.fixX = false; n.fixY = false; }
        solveCurrent();
      } else if (tr.tool === 'applyLoad' && hitNode >= 0) {
        const n = tr.nodes[hitNode];
        const cycle = [0, -25, -50, -100];
        const idx = cycle.findIndex(v => Math.abs(v - n.fy) < 2);
        n.fy = cycle[(idx + 1) % cycle.length];
        solveCurrent();
      } else if (tr.tool === 'delete') {
        if (state.hoverInfo && state.hoverInfo.type === 'elem' && tr.elements.length > 1) {
          tr.elements.splice(state.hoverInfo.idx, 1);
          state.hoverInfo = null;
          solveCurrent();
        } else if (hitNode >= 0 && tr.nodes.length > 3) {
          tr.elements = tr.elements.filter(el => el.i !== hitNode && el.j !== hitNode)
            .map(el => ({ ...el, i: el.i > hitNode ? el.i - 1 : el.i, j: el.j > hitNode ? el.j - 1 : el.j }));
          tr.nodes.splice(hitNode, 1);
          solveCurrent();
        }
      }
    });
  }

  /* ---------- Public Studio API ---------- */
  function selectLevel(lv) {
    if (!LEVELS[lv]) return;
    state.level = lv;
    state.truss.pendingNode = -1;
    if (lv === 'lbracket3d') { state.cam3d.yaw = -0.52; state.cam3d.pitch = 0.30; }
    else if (lv === 'wingbox3d') { state.cam3d.yaw = 0.68; state.cam3d.pitch = 0.28; }
    else if (isSolid3D(lv)) { state.cam3d.yaw = 0.58; state.cam3d.pitch = 0.34; }
    document.querySelectorAll('.fem-tab').forEach(b => b.classList.toggle('active', b.dataset.lv === lv));
    renderControls();
    solveCurrent();
    syncFemTabGlide();
  }

  function syncFemTabGlide() {
    const wrap = document.getElementById('femTabs');
    const glide = document.getElementById('femTabGlide');
    const act = wrap ? wrap.querySelector('.fem-tab.active') : null;
    if (!wrap || !glide || !act) return;
    wrap.classList.add('glide-on');
    glide.style.opacity = '1';
    glide.style.width = act.offsetWidth + 'px';
    glide.style.height = act.offsetHeight + 'px';
    glide.style.transform = `translate3d(${act.offsetLeft}px, ${act.offsetTop}px, 0)`;
  }

  function onSlider(id, val, unit) {
    const num = parseFloat(val);
    const lbl = document.getElementById('lbl_' + id);
    if (lbl) {
      if (id === 'pl_density' || id === 'th_density') {
        lbl.textContent = num === 1 ? '1 (Coarse)' : (num === 2 ? '2 (Medium)' : '3 (Fine)');
      } else {
        lbl.textContent = `${num} ${unit}`;
      }
    }
    const map = {
      sp_k1: () => state.springs.k1 = num,
      sp_k2: () => state.springs.k2 = num,
      sp_k3: () => state.springs.k3 = num,
      sp_F2: () => state.springs.F2 = num,
      sp_F3: () => state.springs.F3 = num,
      sp_F4: () => state.springs.F4 = num,
      bar_nElem: () => state.bar.nElem = Math.round(num),
      bar_P: () => state.bar.P = num,
      bar_dT: () => state.bar.dT = num,
      bar_A1: () => state.bar.A1 = num,
      bar_A2: () => state.bar.A2 = num,
      bar_q: () => state.bar.q = num,
      tr_area: () => state.truss.area = num,
      tr_load: () => state.truss.loadScale = num,
      fem_scale: () => state.scale = num,
      bm_nElem: () => state.beam.nElem = Math.round(num),
      bm_P: () => state.beam.P_kN = num,
      bm_xP: () => state.beam.xP_frac = num,
      bm_q: () => state.beam.q_kNm = num,
      bm_L: () => state.beam.L = num,
      bm_I: () => state.beam.I_cm4 = num,
      pl_density: () => state.plate.density = Math.round(num),
      pl_load: () => state.plate.load_kN = num,
      pl_E: () => state.plate.E = num,
      pl_nu: () => state.plate.nu = num,
      pl_t: () => state.plate.t_mm = num,
      md_nElem: () => state.modal.nElem = Math.round(num),
      md_L: () => state.modal.L = num,
      md_h: () => state.modal.h_mm = num,
      md_E: () => state.modal.E = num,
      md_rho: () => state.modal.rho = num,
      th_density: () => state.thermal.density = Math.round(num),
      th_k: () => state.thermal.kMat = num,
      th_Tbase: () => state.thermal.Tbase = num,
      th_h: () => state.thermal.hConv = num,
      th_qGen: () => state.thermal.qGen = num,
      s3_nx: () => state.solid3d.nx = Math.round(num),
      s3_Fy: () => state.solid3d.Fy_kN = num,
      s3_Fx: () => state.solid3d.Fx_kN = num,
      t3_nx: () => state.torsion3d.nx = Math.round(num),
      t3_T: () => state.torsion3d.T_kNm = num,
      lb_Fy: () => state.lbracket3d.Fy_kN = num,
      lb_Fz: () => state.lbracket3d.Fz_kN = num,
      wb3_nx: () => state.wingbox3d.nx = Math.round(num),
      wb3_L: () => state.wingbox3d.Lift_kN = num,
      wb3_T: () => state.wingbox3d.Torque_kNm = num,
      fr_Fh: () => state.frame2d.Fh_kN = num,
      fr_q: () => state.frame2d.q_kNm = num,
      fr_L: () => state.frame2d.L = num,
      fr_H: () => state.frame2d.H = num,
      fr_I: () => state.frame2d.I_cm4 = num
    };
    if (map[id]) map[id]();
    solveCurrent();
  }

  function exportCSV() {
    const res = state.lastResult;
    if (!res) return;
    let rows = [['FEM Studio Report', 'kapushenoy.com/fem', 'Level: ' + state.level]];
    if (state.level === 'truss' && res.elemResults) {
      rows.push(['Element', 'Node i', 'Node j', 'Length (m)', 'Force (kN)', 'Stress (MPa)', 'FoS']);
      res.elemResults.forEach(e => rows.push([e.id, e.i + 1, e.j + 1, e.L.toFixed(3), e.forceKN.toFixed(2), e.stressMPa.toFixed(2), e.fos.toFixed(2)]));
    } else if (isSolid3D(state.level) && res.elemStress) {
      rows.push(['HEX8 #', 'sigma_xx (MPa)', 'sigma_yy (MPa)', 'sigma_zz (MPa)', 'tau_mag (MPa)', 'Von Mises (MPa)']);
      res.elemStress.forEach(e => rows.push([e.id, e.sx.toFixed(2), e.sy.toFixed(2), e.sz.toFixed(2), e.tauMag.toFixed(2), e.vm.toFixed(2)]));
    } else if (state.level === 'frame2d' && res.memberResults) {
      rows.push(['Member', 'Length (m)', 'Axial (kN)', 'M_start (kN*m)', 'M_end (kN*m)', 'Peak |M| (kN*m)']);
      res.memberResults.forEach(m => rows.push([m.name, m.L.toFixed(2), m.axialKN.toFixed(2), m.mStartKNm.toFixed(2), m.mEndKNm.toFixed(2), m.maxMomentKNm.toFixed(2)]));
    } else if (state.level === 'modal' && res.modes) {
      rows.push(['Mode', 'FEM Freq (Hz)', 'Exact Freq (Hz)', 'Error (%)']);
      res.modes.forEach(m => rows.push([m.mode, m.freqHz.toFixed(3), m.exactHz.toFixed(3), m.errPct.toFixed(2)]));
    } else if (res.u) {
      rows.push(['DOF', 'Applied F', 'Solved u', 'Reaction R']);
      res.u.forEach((v, i) => rows.push([i + 1, res.F[i], v, res.R[i]]));
    }
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kapushenoy_fem_${state.level}_report.csv`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function exportJSON() {
    const data = JSON.stringify({ nodes: state.truss.nodes, elements: state.truss.elements, mat: state.truss.mat, area: state.truss.area }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'truss_model_kapushenoy.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function init() {
    bindCanvasEvents();
    selectLevel('springs');
    window.addEventListener('resize', syncFemTabGlide);
    (function loop() {
      drawFrame();
      requestAnimationFrame(loop);
    })();
  }

  return {
    init, selectLevel, onSlider, exportCSV, exportJSON,
    setFlag(ns, k, v) { state[ns][k] = v; solveCurrent(); },
    setGlobalFlag(k, v) { state[k] = v; },
    toggleAnim() {
      state.animOn = !state.animOn;
      const b = document.getElementById('btnFemAnim');
      if (b) b.innerHTML = state.animOn ? '&#9208; Pause Motion' : '&#9654; Play Motion';
    },
    springPreset(p) {
      if (p === 'series') Object.assign(state.springs, { k1: 120, k2: 200, k3: 150, F2: 400, F3: 250, F4: 600, fixRight: false });
      if (p === 'fixed2') Object.assign(state.springs, { k1: 150, k2: 150, k3: 150, F2: 500, F3: -200, F4: 0, fixRight: true });
      if (p === 'stiff') Object.assign(state.springs, { k1: 400, k2: 160, k3: 90, F2: 200, F3: 400, F4: 700, fixRight: false });
      renderControls(); solveCurrent();
    },
    barPreset(p) {
      if (p === 'taper') Object.assign(state.bar, { nElem: 4, P: 80, dT: 0, A1: 28, A2: 8, q: 25, quadratic: false, fixRight: false });
      if (p === 'quad') Object.assign(state.bar, { nElem: 3, P: 80, dT: 0, A1: 28, A2: 8, q: 25, quadratic: true, fixRight: false });
      if (p === 'thermal') Object.assign(state.bar, { nElem: 4, P: 0, dT: 80, A1: 20, A2: 20, q: 0, quadratic: false, fixRight: true });
      renderControls(); solveCurrent();
    },
    setTrussTool(t) { state.truss.tool = t; state.truss.pendingNode = -1; renderControls(); },
    setTrussMat(m) { state.truss.mat = m; renderControls(); solveCurrent(); },
    loadTrussPreset(k) {
      const pr = TRUSS_PRESETS[k];
      if (!pr) return;
      state.truss.preset = k;
      state.truss.nodes = JSON.parse(JSON.stringify(pr.nodes));
      state.truss.elements = JSON.parse(JSON.stringify(pr.elements));
      state.truss.pendingNode = -1;
      renderControls(); solveCurrent();
    },
    setBeamBC(bc) { state.beam.bc = bc; renderControls(); solveCurrent(); },
    setPlateGeom(g) { state.plate.geom = g; renderControls(); solveCurrent(); },
    setPlateField(f) { state.plate.field = f; renderControls(); solveCurrent(); },
    setModalBC(bc) { state.modal.bc = bc; renderControls(); solveCurrent(); },
    setActiveMode(m) { state.modal.activeMode = m; renderControls(); solveCurrent(); },
    thermalPreset(p) {
      if (p === 'al') Object.assign(state.thermal, { kMat: 167, Tbase: 180, hConv: 45, qGen: 0 });
      if (p === 'cu') Object.assign(state.thermal, { kMat: 390, Tbase: 180, hConv: 45, qGen: 0 });
      if (p === 'ti') Object.assign(state.thermal, { kMat: 7, Tbase: 260, hConv: 60, qGen: 0 });
      renderControls(); solveCurrent();
    },
    setSolid3DField(f) {
      if (isSolid3D(state.level)) { state[state.level].field = f; renderControls(); }
    },
    setSolid3DMat(m) {
      if (isSolid3D(state.level)) { state[state.level].mat = m; renderControls(); solveCurrent(); }
    },
    resetCam3D() {
      if (state.level === 'lbracket3d') { state.cam3d.yaw = -0.52; state.cam3d.pitch = 0.30; }
      else if (state.level === 'wingbox3d') { state.cam3d.yaw = 0.68; state.cam3d.pitch = 0.28; }
      else { state.cam3d.yaw = 0.58; state.cam3d.pitch = 0.34; }
    },
    setFrameBase(fix) { state.frame2d.fixBase = !!fix; renderControls(); solveCurrent(); },
    framePreset(p) {
      if (p === 'wind') Object.assign(state.frame2d, { Fh_kN: 60, q_kNm: 0 });
      if (p === 'combo') Object.assign(state.frame2d, { Fh_kN: 35, q_kNm: 18 });
      renderControls(); solveCurrent();
    }
  };
})();
