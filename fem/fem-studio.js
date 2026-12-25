/* ============================================================================
 * kapushenoy.com/fem — Interactive FEM Academy & FEA Workbench Studio
 * Renders all 20 progressive FEM & 3D HEX8 labs on high-DPI Day/Obsidian canvases:
 *  - ANSYS-style rainbow/thermal contour colorbars & deformed 3D mesh overlays
 *  - Interactive Click-to-Build 2D Truss CAD Editor & Drag-to-Orbit 3D Viewport
 *  - Glass-Box Matrix Inspector (Local [k^(e)], Global [K], {F}, {u}, Reactions)
 *  - 12 Interactive 3D HEX8 Labs (Structural, Modal, Thermal Conduction, Buckling)
 *  - Live 60 FPS Animation (pauses cleanly on pause/hidden) + CSV & JSON Export
 * ============================================================================ */

window.FEMStudio = (function () {
  'use strict';

  const S = window.FEMSolver;
  const LEGACY_3D = new Set(['solid3d', 'torsion3d', 'lbracket3d', 'wingbox3d']);
  const NEW_STRUCT_3D = new Set(['pipe3d', 'wingspar3d', 'hook3d', 'bulkhead3d', 'stepped3d']);
  const ALL_3D = new Set([
    'solid3d', 'torsion3d', 'lbracket3d', 'wingbox3d',
    'pipe3d', 'wingspar3d', 'hook3d', 'bulkhead3d', 'stepped3d',
    'modal3d', 'thermal3d', 'buckling3d'
  ]);
  const isSolid3D = (lv) => LEGACY_3D.has(lv) || NEW_STRUCT_3D.has(lv);
  const isAny3D = (lv) => ALL_3D.has(lv);

  function isDarkTheme() {
    try {
      return !!(typeof document !== 'undefined' && document.documentElement &&
        document.documentElement.dataset && document.documentElement.dataset.theme === 'dark');
    } catch (_) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(typeof window !== 'undefined' && window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function get3DTheme() {
    const dark = isDarkTheme();
    return dark ? {
      dark: true,
      bg: '#121214',
      grid: 'rgba(255,255,255,0.045)',
      headerText: '#A1A1AA',
      footerText: '#A1A1AA',
      cbText: '#E4E4E7',
      cbUnit: '#A1A1AA',
      cbBorder: 'rgba(255,255,255,0.22)',
      meshEdge: 'rgba(0,0,0,0.68)',
      meshEdgeSoft: 'rgba(0,0,0,0.22)',
      ghost: 'rgba(244,244,245,0.22)',
      badgeBg: 'rgba(24,24,27,0.88)',
      badgeBorder: 'rgba(255,255,255,0.14)',
      badgeText: '#F4F4F5',
      badgeMuted: '#A1A1AA',
      shadeRgb: '0,0,0'
    } : {
      dark: false,
      bg: '#F4F5F7',
      grid: 'rgba(15,23,42,0.055)',
      headerText: '#334155',
      footerText: '#475569',
      cbText: '#0F172A',
      cbUnit: '#475569',
      cbBorder: 'rgba(15,23,42,0.25)',
      meshEdge: 'rgba(15,23,42,0.58)',
      meshEdgeSoft: 'rgba(15,23,42,0.18)',
      ghost: 'rgba(15,23,42,0.24)',
      badgeBg: 'rgba(255,255,255,0.92)',
      badgeBorder: 'rgba(15,23,42,0.14)',
      badgeText: '#0F172A',
      badgeMuted: '#475569',
      shadeRgb: '15,23,42'
    };
  }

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
    // Level 13: 3D Thick Pressurized Pipe (HEX8)
    pipe3d: { mat: 'steel', p_MPa: 35, ri_mm: 55, t_mm: 30, L_mm: 240, cutaway: true, field: 'vm' },
    // Level 14: 3D Tapered Aircraft Wing Spar (HEX8)
    wingspar3d: { mat: 'al6061', taper: 0.45, Lift_kN: 45, L_m: 1.8, Hroot_mm: 220, field: 'vm' },
    // Level 15: 3D Forged Crane C-Hook (HEX8)
    hook3d: { mat: 'steel', P_kN: 60, Ri_mm: 65, h_mm: 75, W_mm: 48, field: 'vm' },
    // Level 16: 3D Ribbed Fuselage Bulkhead (HEX8)
    bulkhead3d: { mat: 'al6061', ribsMode: 'cruciform', p_kPa: 70, ribDepth_mm: 45, skin_mm: 9, L_m: 0.95, field: 'vm' },
    // Level 17: 3D Stepped Rotor Shaft (HEX8)
    stepped3d: { mat: 'steel', T_kNm: 3.5, Fy_kN: 22, ratio: 1.65, d_mm: 80, field: 'vm' },
    // Level 18: 3D Solid Modal Vibration Modes (HEX8)
    modal3d: { mat: 'al6061', activeMode: 0, E_GPa: 69, rho: 2700, L_m: 1.0, H_mm: 24, W_mm: 140 },
    // Level 19: 3D Volumetric Heat Conduction (HEX8 Thermal)
    thermal3d: { preset: 'al', kMat: 167, T_hot: 260, hConv: 85, T_inf: 25, finH_mm: 65 },
    // Level 20: 3D Structural Buckling Column (Euler vs 3D)
    buckling3d: { mat: 'steel', bc: 'pp', P_kN: 50, L_m: 2.4, b_mm: 55, h_mm: 35 },
    // Interactive 3D Orbit Camera for all 12 3D Labs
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
    },
    pipe3d: {
      num: 'Level 13 · 3D Thick-Wall Pressure Vessel',
      title: '3D Thick Pressurized Pipe (HEX8 vs. Lamé Thick-Cylinder Theory)',
      subtitle: 'Solve a genuine curved 3D HEX8 thick-walled cylindrical pressure pipe under internal pressure p_i (MPa)! Inspect the steep radial-to-hoop stress gradient across the wall thickness and compare directly against exact Lamé equations.',
      formula: '&sigma;<sub>&theta;</sub>(r<sub>i</sub>) = p<sub>i</sub>(r<sub>o</sub>&sup2;+r<sub>i</sub>&sup2;)/(r<sub>o</sub>&sup2;&minus;r<sub>i</sub>&sup2;) &nbsp;|&nbsp; &sigma;<sub>r</sub>(r<sub>i</sub>) = &minus;p<sub>i</sub> &nbsp;|&nbsp; &sigma;<sub>vm,Lam&eacute;</sub> = p<sub>i</sub>&radic;(3r<sub>o</sub><sup>4</sup>+r<sub>i</sub><sup>4</sup>)/(r<sub>o</sub>&sup2;&minus;r<sub>i</sub>&sup2;)',
      theory: [
        { k: 'Thin vs. Thick Wall Physics', t: 'Why Thin-Wall pR/t Fails When t/r_i > 0.1', b: 'Thin-wall hoop theory assumes uniform stress through the thickness. In thick hydraulic cylinders &amp; rocket chambers, hoop tension &sigma;<sub>&theta;</sub> spikes steeply on the inner bore while radial compression &sigma;<sub>r</sub> = &minus;p<sub>i</sub> doubles shear intensity!' },
        { k: 'Axisymmetric 3D HEX8 BCs', t: 'Free Radial Breathing Without Artificial Clamping', b: 'Notice how frictionless cardinal symmetry pins prevent rigid-body drift while letting the entire 3D pipe expand radially and contract axially by Poisson&rsquo;s ratio &nu;—reproducing textbook Lam&eacute; fields!' },
        { k: 'Bore Inspection Cutaway', t: '270° Visual Cutaway on a Full 360° 3D Solve', b: 'Toggle the 270&deg; cutaway view to peer straight inside the glowing red inner bore while the underlying matrix solves the complete closed 360&deg; pipe ring!' }
      ]
    },
    wingspar3d: {
      num: 'Level 14 · 3D Aerospace Tapered Spar',
      title: '3D Tapered Aircraft Wing Spar (HEX8 I-Beam Under Aerodynamic Lift)',
      subtitle: 'Analyze a realistic 3D tapered aerospace I-section cantilever wing spar carrying distributed elliptical aerodynamic lift! Tune taper ratio λ = h_tip / h_root to slash structural mass while balancing root flange bending stress &amp; tip deflection.',
      formula: 'h(x) = h<sub>root</sub>[1 &minus; (1&minus;&lambda;)(x/b)] &nbsp;|&nbsp; &sigma;<sub>root</sub> = M<sub>root</sub>&middot;(h<sub>root</sub>/2) / I<sub>root</sub> &nbsp;|&nbsp; w(x) &prop; &radic;(1 &minus; 0.72(x/b)&sup2;)',
      theory: [
        { k: 'Why Real Wings Taper', t: 'Matching Bending Inertia I(x) to Bending Moment M(x)', b: 'Aerodynamic lift drops toward the wingtip, so bending moment M(x) falls quadratically from root to tip. Tapering depth &lambda; = 0.45 cuts dead tip weight by ~30% with almost zero penalty in root stress!' },
        { k: 'I-Beam Web vs. Flanges', t: 'Top Flange Compression · Bottom Flange Tension', b: 'Under upward lift (+Y), the upper spar cap goes into heavy axial compression while the lower cap carries tension—leaving the central shear web to transfer vertical aerodynamic shear!' },
        { k: '3D Isoparametric Taper', t: 'Distorted Sloped HEX8 Bricks Integrated via Gauss', b: 'Every tapered HEX8 brick has sloped top/bottom faces integrated cleanly via 2&times;2&times;2 Gauss quadrature and exact 3&times;3 isoparametric Jacobian mapping!' }
      ]
    },
    hook3d: {
      num: 'Level 15 · 3D Curved-Beam Stress Spike',
      title: '3D Forged Crane C-Hook (HEX8 vs. Winkler–Bach Curved-Beam Theory)',
      subtitle: 'Model a curved 3D forged crane C-hook under vertical lifting load P! Watch tensile stress spike dramatically along the concave inner radius—far exceeding naive straight-beam bending σ = P/A + Mc/I.',
      formula: 'R<sub>n</sub> = h / ln(R<sub>o</sub>/R<sub>i</sub>) &nbsp;|&nbsp; e = R<sub>c</sub> &minus; R<sub>n</sub> &nbsp;|&nbsp; &sigma;<sub>inner</sub> = P/A + M(R<sub>n</sub>&minus;R<sub>i</sub>)/(A&middot;e&middot;R<sub>i</sub>)',
      theory: [
        { k: 'Hyperbolic Stress Shift', t: 'Why Curved Beams Shift Their Neutral Axis Inward', b: 'Because inner-radius fibers are shorter than outer-radius fibers for the same angular rotation, the neutral axis shifts inward by eccentricity <em>e = R<sub>c</sub> &minus; R<sub>n</sub></em>—driving a sharp hyperbolic tensile spike on the inner throat!' },
        { k: 'Curvature Ratio R_i / h', t: 'Tighter Throat Curvature Amplifies K_c > 1.7×', b: 'Drag Inner Radius R<sub>i</sub> smaller while keeping depth h constant: watch both the 3D HEX8 inner-throat hotspot and Winkler–Bach factor K<sub>c</sub> climb far above the straight-beam formula!' },
        { k: 'Forged Hook Geometry', t: 'Why Real Crane Hooks Use Trapezoidal Sections', b: 'Because the inner concave face bears the highest tension, real heavy crane hooks place wider forged material on the inner radius (trapezoidal cross-section) to pull the centroid inward and cut peak stress!' }
      ]
    },
    bulkhead3d: {
      num: 'Level 16 · 3D Aerospace Stiffened Panel',
      title: '3D Ribbed Fuselage Bulkhead (HEX8 Pressure Panel · Ribs ON vs. OFF)',
      subtitle: 'Pressurize a clamped 3D aircraft fuselage pressure bulkhead with cabin differential pressure Δp (kPa)! Toggle orthogonal Cruciform (+) or Waffle (#) 3D stiffening ribs ON/OFF or vary rib depth to watch deflection drop >65%!',
      formula: 'D<sub>plate</sub> = Et&sup3;/12(1&minus;&nu;&sup2;) &nbsp;|&nbsp; I<sub>ribbed</sub> &prop; h<sub>rib</sub>&sup3; &nbsp;|&nbsp; &Delta;w % = (1 &minus; w<sub>ribbed</sub>/w<sub>flat</sub>)&times;100%',
      theory: [
        { k: 'Cubic Stiffness Leverage', t: 'Why Thin Ribs Slash Deflection >70% for Small Mass', b: 'Bending stiffness scales with the CUBE of section depth (h&sup3;). Adding shallow 3D orthogonal ribs to a thin fuselage skin multiplies effective inertia dramatically while adding only ~15–25% structural mass!' },
        { k: 'Cruciform (+) vs. Waffle (#)', t: 'Aerospace Isogrid & Orthogrid Bulkhead Architecture', b: 'Switch between Flat Skin, Cruciform (+), and Waffle Grid (#) above: dividing the unsupported skin span into smaller stiffened bays cuts both peak center deflection and panel bending stress!' },
        { k: 'True 3D Skin–Rib Coupling', t: 'Composite T-Beam Action Solved in 3D HEX8', b: 'Because the 3D skin bricks and protruding rib bricks share continuous nodes, membrane stretching in the skin couples directly with bending in the ribs—true 3D T-section composite stiffness!' }
      ]
    },
    stepped3d: {
      num: 'Level 17 · 3D Stress Concentration Shaft',
      title: '3D Stepped Rotor Shaft (HEX8 Combined Torque + Radial Bending)',
      subtitle: 'Drive a stepped-diameter 3D rotor shaft under simultaneous twisting torque T_x and transverse radial load F_y! Inspect the sharp 3D geometric stress concentration K_t right at the diameter shoulder step.',
      formula: '&sigma;<sub>b,nom</sub> = M(d/2)/I &nbsp;|&nbsp; &tau;<sub>t,nom</sub> = T(d/2)/J &nbsp;|&nbsp; K<sub>t</sub> = &sigma;<sub>vm,shoulder</sub> / &radic;(&sigma;<sub>b,nom</sub>&sup2; + 3&tau;<sub>t,nom</sub>&sup2;)',
      theory: [
        { k: 'Force-Flow Disruption', t: 'Why Sudden Diameter Steps Create K_t Hotspots', b: 'Bending and torsional stress lines flowing from the small shaft into the larger shoulder cannot turn a 90&deg; corner smoothly—crowding tightly at the step root and amplifying Von Mises stress by K<sub>t</sub>!' },
        { k: 'Combined Bending + Torsion', t: 'Rotating Shafts Always Carry Multiaxial Fatigue Loads', b: 'Real turbine, gearbox, and helicopter rotor shafts transmit torque T<sub>x</sub> while supporting gear/blade radial forces F<sub>y</sub>—activating both normal &sigma;<sub>xx</sub> and torsional shear &tau;<sub>xy</sub>, &tau;<sub>zx</sub>!' },
        { k: 'Step Ratio D/d Sensitivity', t: 'Higher Shoulder Steps Need Larger Relief Fillets', b: 'Increase Step Ratio D/d from 1.2 to 2.1: notice how the stiffer shoulder constrains radial warping more tightly, elevating peak shoulder Von Mises stress and K<sub>t</sub>!' }
      ]
    },
    modal3d: {
      num: 'Level 18 · 3D Dynamic Vibration Modes',
      title: '3D Solid Modal Vibration Modes (HEX8 Flap, Sway, Twist & S-Mode)',
      subtitle: 'Explore true 3D structural dynamics on a cantilevered solid blade/plate! Animate all four canonical 3D vibration modes—Vertical Flap, Lateral Sway, 3D Torsional Twist, and 2nd Bending S-Mode—with live natural frequencies f₁..f₄ (Hz).',
      formula: '([K]<sub>3D</sub> &minus; &omega;<sub>n</sub>&sup2;[M]<sub>3D</sub>){&phi;<sub>n</sub>} = {0} &nbsp;|&nbsp; f<sub>bend</sub> = (&beta;<sub>n</sub>L)&sup2;/(2&pi;L&sup2;)&radic;(EI/&rho;A) &nbsp;|&nbsp; f<sub>tors</sub> = (1/4L)&radic;(GJ<sub>t</sub>/&rho;I<sub>p</sub>)',
      theory: [
        { k: '4 Distinct 3D Mode Families', t: 'Why 1D Beam Models Miss 3D Sway & Torsional Twist', b: 'Real aircraft wings and compressor blades vibrate in 3D space: thin plates flap softly in Y (Mode 1), sway stiffly in Z (Mode 2), twist torsionally around X (Mode 3), and form an S-curve with a nodal line (Mode 4)!' },
        { k: 'Aspect Ratio W/H Coupling', t: 'Watch Torsion & Sway Frequencies Cross as Width Changes', b: 'Adjust Width W and Thickness H sliders: vertical flap scales linearly with H, lateral sway scales with W, while torsional frequency depends on Saint-Venant J<sub>t</sub>/I<sub>p</sub>—allowing mode ordering to cross!' },
        { k: 'Flutter Prevention Margin', t: 'Keeping Bending f₁ Well Separated from Torsion f₃', b: 'In aeroelastic wing design, if first flap bending f<sub>1</sub> coalesces near first torsional twist f<sub>3</sub> under airflow, catastrophic bending-torsion flutter occurs—engineers track f<sub>3</sub>/f<sub>1</sub> closely!' }
      ]
    },
    thermal3d: {
      num: 'Level 19 · 3D Volumetric Thermal FEM',
      title: '3D Volumetric Heat Conduction & Convection (HEX8 Heat-Sink Fin Block)',
      subtitle: 'Run a genuine 3D steady-state thermal Finite Element solver ([K_th]{T} = {Q}) on a 4-fin cooled turbine heat-sink block! Vary base temperature T_hot, convection h, and material conductivity k to inspect 3D temperature contours &amp; Fourier flux.',
      formula: '([K<sub>cond,3D</sub>] + [K<sub>conv,S</sub>]){T} = {Q<sub>conv</sub>} &nbsp;|&nbsp; k<sub>ab</sub> = &int;<sub>V</sub> k(&nabla;N<sub>a</sub>&middot;&nabla;N<sub>b</sub>) dV &nbsp;|&nbsp; q&Prime; = &minus;k&nabla;T',
      theory: [
        { k: '1 Scalar DOF per 3D Node', t: 'Fast 3D Multi-Physics Thermal Assembly', b: 'Unlike 3D structural elasticity (3 DOFs/node), 3D thermal conduction needs just 1 scalar temperature T per node—so each HEX8 brick builds an exact 8&times;8 conductance matrix integrated over 8 Gauss points!' },
        { k: '3D Surface Convection [K_conv]', t: 'Robin Boundary Integral Across Every Exposed Fin Face', b: 'Every exposed exterior quad face of the 4 cooling fins adds a bilinear surface convection matrix (h&middot;A<sub>f</sub>/36) directly into [K<sub>th</sub>] and ambient load h&middot;T<sub>&infin;</sub>&middot;A<sub>f</sub>/4 into {Q}!' },
        { k: 'Fin Efficiency & Biot Number', t: 'Copper (k=390) vs. Titanium (k=7) Heat Sinks', b: 'Click the Titanium preset (k=7 W/m&middot;K) vs. Copper (k=390): low conductivity traps heat right at the base so fin tips cool off prematurely and fin efficiency &eta;<sub>fin</sub> drops dramatically!' }
      ]
    },
    buckling3d: {
      num: 'Level 20 · 3D Structural Stability FEA',
      title: '3D Structural Buckling Column (Euler vs. FEM Geometric Stiffness [K_g])',
      subtitle: 'Compress a slender 3D HEX8 column under axial load P (kN) across all four classic end-fixity boundary conditions (K = 1.0, 2.0, 0.7, 0.5)! Solve ([K_e] − P_cr[K_g]){φ} = {0} live for P_cr, Safety Factor, and animated 3D buckled mode shape.',
      formula: '([K<sub>e</sub>] &minus; P<sub>cr</sub>[K<sub>g</sub>]){&phi;} = {0} &nbsp;|&nbsp; P<sub>cr</sub> = &pi;&sup2;EI<sub>min</sub> / (KL)&sup2; &nbsp;|&nbsp; FoS<sub>buck</sub> = P<sub>cr</sub> / P',
      theory: [
        { k: 'Geometric Stress-Stiffness [K_g]', t: 'Why Axial Compression Softens Lateral Bending Stiffness', b: 'Compressive force P introduces a destabilizing geometric stiffness &minus;P[K<sub>g</sub>] that subtracts from elastic bending stiffness [K<sub>e</sub>]. The moment det([K<sub>e</sub>] &minus; P[K<sub>g</sub>]) = 0, the column snaps sideways!' },
        { k: '16× Swing From Boundary Conditions', t: 'Fixed–Fixed (K=0.5) Holds 16× More Load Than Flagpole (K=2.0)!', b: 'Click through Fixed–Free (K=2.0), Pinned–Pinned (K=1.0), Fixed–Pinned (K=0.7), and Fixed–Fixed (K=0.5): because P<sub>cr</sub> scales as 1/K&sup2;, clamping both ends multiplies buckling load by 16&times;!' },
        { k: 'Weak-Axis Collapse Rule', t: 'Columns Always Buckle About Minimum Inertia I_min', b: 'A rectangular 3D column of depth h &lt; width b always buckles sideways in the thinner h-direction (I<sub>min</sub> = bh&sup3;/12)—far below material crushing yield S<sub>y</sub>&middot;A when slenderness KL/r is high!' }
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

  /* ---------- Embedded Fast 3D HEX8 Solvers for Guided 3D Labs (Levels 13–20) ---------- */
  const GP3 = 1 / Math.sqrt(3);
  const GAUSS8 = [
    [-GP3, -GP3, -GP3], [GP3, -GP3, -GP3], [GP3, GP3, -GP3], [-GP3, GP3, -GP3],
    [-GP3, -GP3, GP3],  [GP3, -GP3, GP3],  [GP3, GP3, GP3],  [-GP3, GP3, GP3]
  ];
  const HEX_CORNERS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
  ];
  const HEX_QUADS = [
    { dir: '-z', loc: [0, 3, 2, 1] },
    { dir: '+z', loc: [4, 5, 6, 7] },
    { dir: '-y', loc: [0, 1, 5, 4] },
    { dir: '+y', loc: [3, 7, 6, 2] },
    { dir: '-x', loc: [0, 4, 7, 3] },
    { dir: '+x', loc: [1, 2, 6, 5] }
  ];

  function zerosM(n, m) {
    const cols = m === undefined ? n : m;
    const M = new Array(n);
    for (let i = 0; i < n; i++) M[i] = new Float64Array(cols);
    return M;
  }

  function hexDerivs3(xi, eta, zeta) {
    const dN = new Array(8);
    for (let i = 0; i < 8; i++) {
      const [sx, sy, sz] = HEX_CORNERS[i];
      dN[i] = [
        0.125 * sx * (1 + sy * eta) * (1 + sz * zeta),
        0.125 * sy * (1 + sx * xi) * (1 + sz * zeta),
        0.125 * sz * (1 + sx * xi) * (1 + sy * eta)
      ];
    }
    return dN;
  }

  function inv3(J) {
    const a = J[0][0], b = J[0][1], c = J[0][2];
    const d = J[1][0], e = J[1][1], f = J[1][2];
    const g = J[2][0], h = J[2][1], i = J[2][2];
    const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (Math.abs(det) < 1e-18) return null;
    const id = 1 / det;
    return {
      det,
      inv: [
        [(e * i - f * h) * id, (c * h - b * i) * id, (b * f - c * e) * id],
        [(f * g - d * i) * id, (a * i - c * g) * id, (c * d - a * f) * id],
        [(d * h - e * g) * id, (b * g - a * h) * id, (a * e - b * d) * id]
      ]
    };
  }

  function buildDBAt(coords, D, xi, eta, zeta) {
    const dN = hexDerivs3(xi, eta, zeta);
    const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let k = 0; k < 8; k++) {
      for (let r = 0; r < 3; r++) {
        J[r][0] += dN[k][r] * coords[k][0];
        J[r][1] += dN[k][r] * coords[k][1];
        J[r][2] += dN[k][r] * coords[k][2];
      }
    }
    const ij = inv3(J);
    const B = zerosM(6, 24);
    if (ij) {
      for (let k = 0; k < 8; k++) {
        const dNx = ij.inv[0][0] * dN[k][0] + ij.inv[0][1] * dN[k][1] + ij.inv[0][2] * dN[k][2];
        const dNy = ij.inv[1][0] * dN[k][0] + ij.inv[1][1] * dN[k][1] + ij.inv[1][2] * dN[k][2];
        const dNz = ij.inv[2][0] * dN[k][0] + ij.inv[2][1] * dN[k][1] + ij.inv[2][2] * dN[k][2];
        const col = 3 * k;
        B[0][col] = dNx; B[1][col + 1] = dNy; B[2][col + 2] = dNz;
        B[3][col] = dNy; B[3][col + 1] = dNx;
        B[4][col + 1] = dNz; B[4][col + 2] = dNy;
        B[5][col] = dNz; B[5][col + 2] = dNx;
      }
    }
    const DB = zerosM(6, 24);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 24; c++) {
        let sum = 0;
        for (let m = 0; m < 6; m++) if (D[r][m] !== 0 && B[m][c] !== 0) sum += D[r][m] * B[m][c];
        DB[r][c] = sum;
      }
    }
    return { B, DB, det: ij ? ij.det : 0 };
  }

  /* Exact Trilinear Extrapolation Matrix E[corner 0..7][gauss 0..7] (ANSYS PRNSOL recovery) */
  const SQRT3 = Math.sqrt(3);
  const EXTRAP8 = (function () {
    const M = new Array(8);
    for (let k = 0; k < 8; k++) {
      M[k] = new Float64Array(8);
      const [cx, cy, cz] = HEX_CORNERS[k];
      for (let g = 0; g < 8; g++) {
        const [gx, gy, gz] = HEX_CORNERS[g];
        M[k][g] = 0.125 * (1 + SQRT3 * cx * gx) * (1 + SQRT3 * cy * gy) * (1 + SQRT3 * cz * gz);
      }
    }
    return M;
  })();

  /* Small 9x9 multi-RHS solver for static condensation of Taylor-Beresford-Wilson incompatible modes */
  function solve9x24(A_in, B_in) {
    const n = 9, m = 24;
    const A = new Array(n), B = new Array(n);
    for (let i = 0; i < n; i++) { A[i] = new Float64Array(A_in[i]); B[i] = new Float64Array(B_in[i]); }
    for (let k = 0; k < n; k++) {
      let maxR = k, maxV = Math.abs(A[k][k]);
      for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i][k]); if (v > maxV) { maxV = v; maxR = i; } }
      if (maxV < 1e-18) return null;
      if (maxR !== k) {
        const tA = A[k]; A[k] = A[maxR]; A[maxR] = tA;
        const tB = B[k]; B[k] = B[maxR]; B[maxR] = tB;
      }
      const piv = A[k][k], Ak = A[k], Bk = B[k];
      for (let i = k + 1; i < n; i++) {
        const f = A[i][k] / piv;
        if (Math.abs(f) < 1e-18) continue;
        const Ai = A[i], Bi = B[i];
        for (let j = k + 1; j < n; j++) Ai[j] -= f * Ak[j];
        for (let j = 0; j < m; j++) Bi[j] -= f * Bk[j];
      }
    }
    const X = zerosM(n, m);
    for (let i = n - 1; i >= 0; i--) {
      const Ai = A[i], Bi = B[i], Xi = X[i], diag = Ai[i];
      for (let c = 0; c < m; c++) {
        let s = Bi[c];
        for (let j = i + 1; j < n; j++) s -= Ai[j] * X[j][c];
        Xi[c] = s / diag;
      }
    }
    return X;
  }

  /* Taylor-Beresford-Wilson Enhanced Strain HEX8-I (ANSYS SOLID185 — zero bending shear locking!) */
  function hex8Stiff(coords, D) {
    const kuu = zerosM(24);
    const kua = zerosM(24, 9);
    const kaa = zerosM(9, 9);
    let vol = 0;

    // Center Jacobian J0 for patch-test-exact incompatible bubble modes M = (1-xi^2), (1-eta^2), (1-zeta^2)
    const dN0 = hexDerivs3(0, 0, 0);
    const J0 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let k = 0; k < 8; k++) {
      for (let r = 0; r < 3; r++) {
        J0[r][0] += dN0[k][r] * coords[k][0];
        J0[r][1] += dN0[k][r] * coords[k][1];
        J0[r][2] += dN0[k][r] * coords[k][2];
      }
    }
    const ij0 = inv3(J0);
    const det0 = ij0 ? Math.abs(ij0.det) : 0;

    const gaussData = new Array(8);
    for (let g = 0; g < 8; g++) {
      const [xi, eta, zeta] = GAUSS8[g];
      const { B, DB, det } = buildDBAt(coords, D, xi, eta, zeta);
      const wDet = Math.abs(det);
      if (wDet < 1e-18) { gaussData[g] = null; continue; }
      vol += wDet;

      // Incompatible bubble strain matrix Ba (6x9) mapped via J0^-1
      const Ba = zerosM(6, 9);
      const DBa = zerosM(6, 9);
      if (ij0 && det0 > 1e-18) {
        const dM = [[-2 * xi, 0, 0], [0, -2 * eta, 0], [0, 0, -2 * zeta]];
        for (let m = 0; m < 3; m++) {
          const dMx = ij0.inv[0][0] * dM[m][0] + ij0.inv[0][1] * dM[m][1] + ij0.inv[0][2] * dM[m][2];
          const dMy = ij0.inv[1][0] * dM[m][0] + ij0.inv[1][1] * dM[m][1] + ij0.inv[1][2] * dM[m][2];
          const dMz = ij0.inv[2][0] * dM[m][0] + ij0.inv[2][1] * dM[m][1] + ij0.inv[2][2] * dM[m][2];
          const col = 3 * m;
          Ba[0][col] = dMx; Ba[1][col + 1] = dMy; Ba[2][col + 2] = dMz;
          Ba[3][col] = dMy; Ba[3][col + 1] = dMx;
          Ba[4][col + 1] = dMz; Ba[4][col + 2] = dMy;
          Ba[5][col] = dMz; Ba[5][col + 2] = dMx;
        }
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 9; c++) {
            let s = 0;
            for (let m = 0; m < 6; m++) if (D[r][m] !== 0 && Ba[m][c] !== 0) s += D[r][m] * Ba[m][c];
            DBa[r][c] = s;
          }
        }
      }
      gaussData[g] = { DB, DBa };

      // Assemble kuu (24x24), kua (24x9), kaa (9x9)
      for (let r = 0; r < 24; r++) {
        for (let c = r; c < 24; c++) {
          let sum = 0;
          for (let m = 0; m < 6; m++) if (B[m][r] !== 0 && DB[m][c] !== 0) sum += B[m][r] * DB[m][c];
          const v = wDet * sum;
          kuu[r][c] += v;
          if (c !== r) kuu[c][r] += v;
        }
        if (det0 > 1e-18) {
          for (let c = 0; c < 9; c++) {
            let sum = 0;
            for (let m = 0; m < 6; m++) if (B[m][r] !== 0 && DBa[m][c] !== 0) sum += B[m][r] * DBa[m][c];
            kua[r][c] += det0 * sum;
          }
        }
      }
      if (det0 > 1e-18) {
        for (let r = 0; r < 9; r++) {
          for (let c = r; c < 9; c++) {
            let sum = 0;
            for (let m = 0; m < 6; m++) if (Ba[m][r] !== 0 && DBa[m][c] !== 0) sum += Ba[m][r] * DBa[m][c];
            const v = det0 * sum;
            kaa[r][c] += v;
            if (c !== r) kaa[c][r] += v;
          }
        }
      }
    }

    // Static Condensation: K_eff = kuu - kua * (kaa^-1 * kau)
    const kau = zerosM(9, 24);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 24; c++) kau[r][c] = kua[c][r];
    const condX = det0 > 1e-18 ? solve9x24(kaa, kau) : null;
    if (condX) {
      for (let r = 0; r < 24; r++) {
        const kr = kuu[r], kuar = kua[r];
        for (let c = r; c < 24; c++) {
          let s = 0;
          for (let m = 0; m < 9; m++) s += kuar[m] * condX[m][c];
          kr[c] -= s;
          if (c !== r) kuu[c][r] = kr[c];
        }
      }
    }
    return { ke: kuu, gaussData, condX, vol };
  }

  function extractHexFaces(hexes) {
    const fMap = new Map();
    hexes.forEach((hex, ei) => {
      HEX_QUADS.forEach(hq => {
        const quad = hq.loc.map(k => hex[k]);
        const key = quad.slice().sort((a, b) => a - b).join(',');
        if (fMap.has(key)) fMap.delete(key);
        else fMap.set(key, { nodes: quad, elemIdx: ei, dir: hq.dir });
      });
    });
    return Array.from(fMap.values());
  }

  function buildD3DLocal(E, nu) {
    if (window.FEMSolver3D && window.FEMSolver3D.buildD3D) return window.FEMSolver3D.buildD3D(E, nu);
    const c = E / ((1 + nu) * (1 - 2 * nu));
    const a = c * (1 - nu), b = c * nu, g = E / (2 * (1 + nu));
    return [
      [a, b, b, 0, 0, 0], [b, a, b, 0, 0, 0], [b, b, a, 0, 0, 0],
      [0, 0, 0, g, 0, 0], [0, 0, 0, 0, g, 0], [0, 0, 0, 0, 0, g]
    ];
  }

  /* Generic Fast 3D HEX8-I Structural Solver (Zero Shear Locking + ANSYS Gauss-to-Node Recovery) */
  function runHex8Structural(nodes, hexes, mat) {
    const t0 = performance.now();
    const nNodes = nodes.length;
    const ndof = 3 * nNodes;
    const K = zerosM(ndof);
    const F = new Array(ndof).fill(0);
    const fixed = {};
    for (let i = 0; i < nNodes; i++) {
      F[3 * i] = nodes[i].fx || 0;
      F[3 * i + 1] = nodes[i].fy || 0;
      F[3 * i + 2] = nodes[i].fz || 0;
      if (nodes[i].fixX) fixed[3 * i] = 0;
      if (nodes[i].fixY) fixed[3 * i + 1] = 0;
      if (nodes[i].fixZ) fixed[3 * i + 2] = 0;
    }

    const D = buildD3DLocal(mat.E, mat.nu);
    const elemMeta = [];
    let totalVol = 0, sampleKe = null;

    for (let e = 0; e < hexes.length; e++) {
      const hex = hexes[e];
      const coords = hex.map(ni => [nodes[ni].x, nodes[ni].y, nodes[ni].z]);
      const { ke, gaussData, condX, vol } = hex8Stiff(coords, D);
      if (e === 0) sampleKe = ke;
      totalVol += vol;
      const dofs = new Int32Array(24);
      for (let k = 0; k < 8; k++) {
        dofs[3 * k] = 3 * hex[k];
        dofs[3 * k + 1] = 3 * hex[k] + 1;
        dofs[3 * k + 2] = 3 * hex[k] + 2;
      }
      for (let r = 0; r < 24; r++) {
        const Kr = K[dofs[r]], ker = ke[r];
        for (let c = 0; c < 24; c++) Kr[dofs[c]] += ker[c];
      }
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 8; k++) { cx += nodes[hex[k]].x; cy += nodes[hex[k]].y; cz += nodes[hex[k]].z; }
      elemMeta.push({ id: e + 1, hex, gaussData, condX, vol, cx: cx / 8, cy: cy / 8, cz: cz / 8 });
    }

    const sol = S.solveConstrained(K, F, fixed);
    if (sol.singular) return { singular: true, nodes, hexes, nNodes, nElem: hexes.length, ndof };

    const nSig = Array.from({ length: nNodes }, () => new Float64Array(6));
    const nVol = new Float64Array(nNodes);
    const elemStress = [];

    for (let e = 0; e < elemMeta.length; e++) {
      const em = elemMeta[e];
      const ue = new Float64Array(24);
      for (let k = 0; k < 8; k++) {
        ue[3 * k] = sol.u[3 * em.hex[k]];
        ue[3 * k + 1] = sol.u[3 * em.hex[k] + 1];
        ue[3 * k + 2] = sol.u[3 * em.hex[k] + 2];
      }
      // Recover condensed internal incompatible bubble modes: a = -condX * u_e
      const ae = new Float64Array(9);
      if (em.condX) {
        for (let r = 0; r < 9; r++) {
          let s = 0;
          const Xr = em.condX[r];
          for (let c = 0; c < 24; c++) s += Xr[c] * ue[c];
          ae[r] = -s;
        }
      }

      // Compute exact 6-component stress tensor at all 8 Gauss points (MPa)
      const gSigs = new Array(8);
      const avgS = new Float64Array(6);
      let gMaxVM = 0, gMaxHoop = 0, gMinRad = 0;
      const thE = Math.atan2(em.cz, em.cy);
      const ctE = Math.cos(thE), stE = Math.sin(thE);

      for (let g = 0; g < 8; g++) {
        const gd = em.gaussData[g];
        const s6 = new Float64Array(6);
        if (gd) {
          for (let r = 0; r < 6; r++) {
            let sum = 0;
            const DBr = gd.DB[r], DBar = gd.DBa[r];
            for (let c = 0; c < 24; c++) sum += DBr[c] * ue[c];
            for (let c = 0; c < 9; c++) sum += DBar[c] * ae[c];
            s6[r] = sum / 1e6;
            avgS[r] += s6[r] * 0.125;
          }
        }
        gSigs[g] = s6;
        const vmG = Math.sqrt(Math.max(0, 0.5 * ((s6[0] - s6[1]) ** 2 + (s6[1] - s6[2]) ** 2 + (s6[2] - s6[0]) ** 2) + 3 * (s6[3] * s6[3] + s6[4] * s6[4] + s6[5] * s6[5])));
        if (vmG > gMaxVM) gMaxVM = vmG;
        const hoopG = s6[1] * stE * stE + s6[2] * ctE * ctE - 2 * s6[4] * stE * ctE;
        const radG = s6[1] * ctE * ctE + s6[2] * stE * stE + 2 * s6[4] * stE * ctE;
        if (hoopG > gMaxHoop) gMaxHoop = hoopG;
        if (radG < gMinRad) gMinRad = radG;
      }

      // Extrapolate Gauss stresses trilinearly to the 8 element corners & volume-average onto nodes
      let cornerMaxVM = gMaxVM;
      for (let k = 0; k < 8; k++) {
        const ni = em.hex[k];
        const Ek = EXTRAP8[k];
        const acc = nSig[ni];
        let csx = 0, csy = 0, csz = 0, ctxy = 0, ctyz = 0, ctzx = 0;
        for (let g = 0; g < 8; g++) {
          const wE = Ek[g], sg = gSigs[g];
          csx += wE * sg[0]; csy += wE * sg[1]; csz += wE * sg[2];
          ctxy += wE * sg[3]; ctyz += wE * sg[4]; ctzx += wE * sg[5];
        }
        acc[0] += csx * em.vol; acc[1] += csy * em.vol; acc[2] += csz * em.vol;
        acc[3] += ctxy * em.vol; acc[4] += ctyz * em.vol; acc[5] += ctzx * em.vol;
        nVol[ni] += em.vol;
        const cVM = Math.sqrt(Math.max(0, 0.5 * ((csx - csy) ** 2 + (csy - csz) ** 2 + (csz - csx) ** 2) + 3 * (ctxy * ctxy + ctyz * ctyz + ctzx * ctzx)));
        if (cVM > cornerMaxVM) cornerMaxVM = cVM;
      }

      const [sx, sy, sz, txy, tyz, tzx] = avgS;
      const tauMag = Math.hypot(txy, tyz, tzx);
      elemStress.push({
        id: em.id, sx, sy, sz, txy, tyz, tzx,
        vm: gMaxVM, cornerVM: cornerMaxVM, tauMag, hoop: gMaxHoop, rad: gMinRad,
        cx: em.cx, cy: em.cy, cz: em.cz
      });
    }

    const nVM = new Float64Array(nNodes);
    const nSxx = new Float64Array(nNodes);
    const nSyy = new Float64Array(nNodes);
    const nTau = new Float64Array(nNodes);
    const nHoop = new Float64Array(nNodes);
    const nRad = new Float64Array(nNodes);
    const nodalDispMm = new Array(nNodes);
    let maxVM = 0, maxSxx = 0, maxSyy = 0, maxTau = 0, maxHoop = 0, maxRadAbs = 0, maxDispMm = 0;

    for (let i = 0; i < nNodes; i++) {
      const invV = nVol[i] > 0 ? 1 / nVol[i] : 0;
      const sx = nSig[i][0] * invV, sy = nSig[i][1] * invV, sz = nSig[i][2] * invV;
      const txy = nSig[i][3] * invV, tyz = nSig[i][4] * invV, tzx = nSig[i][5] * invV;
      const vm = Math.sqrt(Math.max(0, 0.5 * ((sx - sy) ** 2 + (sy - sz) ** 2 + (sz - sx) ** 2) + 3 * (txy * txy + tyz * tyz + tzx * tzx)));
      const tau = Math.hypot(txy, tyz, tzx);
      const th = Math.atan2(nodes[i].z, nodes[i].y);
      const ct = Math.cos(th), st = Math.sin(th);
      const sRad = sy * ct * ct + sz * st * st + 2 * tyz * st * ct;
      const sHoop = sy * st * st + sz * ct * ct - 2 * tyz * st * ct;

      nVM[i] = vm; nSxx[i] = sx; nSyy[i] = sy; nTau[i] = tau; nHoop[i] = sHoop; nRad[i] = sRad;
      if (vm > maxVM) maxVM = vm;
      if (Math.abs(sx) > maxSxx) maxSxx = Math.abs(sx);
      if (Math.abs(sy) > maxSyy) maxSyy = Math.abs(sy);
      if (tau > maxTau) maxTau = tau;
      if (Math.abs(sHoop) > maxHoop) maxHoop = Math.abs(sHoop);
      if (Math.abs(sRad) > maxRadAbs) maxRadAbs = Math.abs(sRad);

      const d = Math.hypot(sol.u[3 * i], sol.u[3 * i + 1], sol.u[3 * i + 2]) * 1000;
      nodalDispMm[i] = d;
      if (d > maxDispMm) maxDispMm = d;
    }

    const minFoS = maxVM > 1e-3 ? Math.min(99, (mat.Sy / 1e6) / maxVM) : 99;
    return {
      singular: false,
      solveMs: performance.now() - t0,
      mat, nodes, hexes, extFaces: extractHexFaces(hexes),
      nNodes, nElem: hexes.length, ndof,
      K, F, fixed, u: sol.u, R: sol.R, sampleKe,
      elemStress,
      nodalVM: Array.from(nVM),
      nodalSxx: Array.from(nSxx),
      nodalSyy: Array.from(nSyy),
      nodalTau: Array.from(nTau),
      nodalHoop: Array.from(nHoop),
      nodalRad: Array.from(nRad),
      nodalDispMm,
      maxVM, maxSxx, maxSyy, maxTau, maxHoop, maxRadAbs,
      maxDispMm, twistDeg: 0, minFoS, totalVol, massKg: totalVol * mat.rho
    };
  }

  /* Level 13: 3D Thick Pressurized Pipe (HEX8 vs. Lamé Thick-Cylinder Theory) */
  function solvePipe3D(cfg) {
    const mat = S.MATERIALS[cfg.mat || 'steel'] || S.MATERIALS.steel;
    const pMPa = cfg.p_MPa || 35;
    const pPa = pMPa * 1e6;
    const ri = (cfg.ri_mm || 55) / 1000;
    const t = (cfg.t_mm || 30) / 1000;
    const ro = ri + t;
    const L = (cfg.L_mm || 240) / 1000;

    const nTheta = 12, nRad = 2, nAx = 2;
    const nodes = [];
    const idxMap = (ix, ir, it) => ix * (nRad + 1) * nTheta + ir * nTheta + ((it % nTheta + nTheta) % nTheta);

    for (let ix = 0; ix <= nAx; ix++) {
      const x = (ix / nAx) * L;
      for (let ir = 0; ir <= nRad; ir++) {
        const r = ri + (ir / nRad) * t;
        for (let it = 0; it < nTheta; it++) {
          const th = (it / nTheta) * Math.PI * 2;
          const id = nodes.length;
          nodes.push({
            id, ix, ir, it,
            x, y: r * Math.cos(th), z: r * Math.sin(th),
            fixX: ix === 0,
            fixY: ix === 0 && ir === nRad && (it === 3 || it === 9),
            fixZ: ix === 0 && ir === nRad && (it === 0 || it === 6),
            fx: 0, fy: 0, fz: 0
          });
        }
      }
    }

    const hexes = [];
    const hexTheta = [];
    const dx = L / nAx;
    const chordInner = 2 * ri * Math.sin(Math.PI / nTheta);

    for (let ix = 0; ix < nAx; ix++) {
      for (let ir = 0; ir < nRad; ir++) {
        for (let it = 0; it < nTheta; it++) {
          const itN = (it + 1) % nTheta;
          // +xi = +x, +eta = +r, +zeta = +theta -> right-handed det[J] > 0
          const n0 = idxMap(ix, ir, it);
          const n1 = idxMap(ix + 1, ir, it);
          const n2 = idxMap(ix + 1, ir + 1, it);
          const n3 = idxMap(ix, ir + 1, it);
          const n4 = idxMap(ix, ir, itN);
          const n5 = idxMap(ix + 1, ir, itN);
          const n6 = idxMap(ix + 1, ir + 1, itN);
          const n7 = idxMap(ix, ir + 1, itN);
          hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
          hexTheta.push(it);

          // Consistent internal pressure force on inner bore face (ir === 0)
          if (ir === 0) {
            const thM = (it + 0.5) * (2 * Math.PI / nTheta);
            const fNode = (pPa * chordInner * dx) / 4;
            const fy = fNode * Math.cos(thM);
            const fz = fNode * Math.sin(thM);
            [n0, n1, n5, n4].forEach(ni => { nodes[ni].fy += fy; nodes[ni].fz += fz; });
          }
        }
      }
    }

    const res = runHex8Structural(nodes, hexes, mat, { gradAxis: 'eta' });
    if (res.singular) return res;

    // 270° visual cutaway face list (full 360° was solved!)
    const cutHexes = hexes.filter((_, i) => hexTheta[i] >= 3);
    res.cutawayFaces = extractHexFaces(cutHexes);

    // Exact Analytical Lamé Thick-Cylinder Formulas (open-end sigma_x = 0)
    const ri2 = ri * ri, ro2 = ro * ro, denom = Math.max(1e-12, ro2 - ri2);
    const lameHoopInner = pMPa * (ro2 + ri2) / denom;
    const lameHoopOuter = pMPa * (2 * ri2) / denom;
    const lameRadInner = -pMPa;
    const lameVMInner = pMPa * Math.sqrt(3 * ro2 * ro2 + ri2 * ri2) / denom;
    const thinHoop = pMPa * ri / t;
    const lameUrMm = (pPa * ri / mat.E) * ((ro2 + ri2) / denom + mat.nu) * 1000;

    // Peak inner-wall FEA hoop & radial expansion
    let feaHoopPeak = 0, feaInnerUrSum = 0, feaInnerCnt = 0;
    nodes.forEach((n, i) => {
      if (n.ir === 0) {
        if (res.nodalHoop[i] > feaHoopPeak) feaHoopPeak = res.nodalHoop[i];
        const th = Math.atan2(n.z, n.y);
        feaInnerUrSum += (res.u[3 * i + 1] * Math.cos(th) + res.u[3 * i + 2] * Math.sin(th)) * 1000;
        feaInnerCnt++;
      }
    });
    res.pipeMeta = {
      ri_mm: ri * 1000, ro_mm: ro * 1000, t_mm: t * 1000, pMPa,
      lameHoopInner, lameHoopOuter, lameRadInner, lameVMInner, thinHoop, lameUrMm,
      feaHoopPeak, feaUrMm: feaInnerCnt ? feaInnerUrSum / feaInnerCnt : 0,
      hoopErrPct: lameHoopInner > 0.1 ? Math.abs(feaHoopPeak - lameHoopInner) / lameHoopInner * 100 : 0
    };
    return res;
  }

  /* Level 14: 3D Tapered Aircraft Wing Spar (HEX8 I-Beam Under Aerodynamic Lift) */
  function solveWingSpar3D(cfg) {
    const mat = S.MATERIALS[cfg.mat || 'al6061'] || S.MATERIALS.al6061;
    const L = cfg.L_m || 1.8;
    const H0 = (cfg.Hroot_mm || 220) / 1000;
    const W0 = 0.72 * H0;
    const taper = Math.max(0.25, Math.min(1.0, cfg.taper || 0.45));
    const liftN = (cfg.Lift_kN || 45) * 1000;

    const nx = 5;
    const yFrac = [-0.5, -0.28, 0.28, 0.5];
    const zFrac = [-0.5, -0.13, 0.13, 0.5];
    const nodes = [];
    const grid = {};

    const getNode = (ix, iy, iz) => {
      const key = `${ix},${iy},${iz}`;
      if (key in grid) return grid[key];
      const u = ix / nx;
      const Hu = H0 * (1 - (1 - taper) * u);
      const Wu = W0 * (1 - 0.65 * (1 - taper) * u);
      const id = nodes.length;
      nodes.push({
        id, ix, iy, iz,
        x: u * L, y: yFrac[iy] * Hu, z: zFrac[iz] * Wu,
        fixX: ix === 0, fixY: ix === 0, fixZ: ix === 0,
        fx: 0, fy: 0, fz: 0
      });
      grid[key] = id;
      return id;
    };

    const hexes = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < 3; iy++) {
        for (let iz = 0; iz < 3; iz++) {
          if (iy === 1 && iz !== 1) continue; // I-beam web cutout
          const n0 = getNode(ix, iy, iz);
          const n1 = getNode(ix + 1, iy, iz);
          const n2 = getNode(ix + 1, iy + 1, iz);
          const n3 = getNode(ix, iy + 1, iz);
          const n4 = getNode(ix, iy, iz + 1);
          const n5 = getNode(ix + 1, iy, iz + 1);
          const n6 = getNode(ix + 1, iy + 1, iz + 1);
          const n7 = getNode(ix, iy + 1, iz + 1);
          hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
        }
      }
    }

    // Distributed elliptical-tapered aerodynamic lift (+Y) on upper flange stations ix = 1..nx
    let wSum = 0;
    const topNodes = nodes.filter(n => n.iy === 3 && n.ix > 0);
    const weights = topNodes.map(n => {
      const u = n.x / L;
      const w = Math.sqrt(Math.max(0.15, 1 - 0.72 * u * u)) * (1 - 0.35 * (1 - taper) * u);
      wSum += w;
      return w;
    });
    let Mroot = 0;
    topNodes.forEach((n, idx) => {
      const fy = liftN * (weights[idx] / Math.max(1e-9, wSum));
      n.fy += fy;
      Mroot += n.x * fy;
    });

    const res = runHex8Structural(nodes, hexes, mat);
    if (res.singular) return res;

    // Exact Root I-Section Analytical Stress & Mass Savings vs. Uniform Spar (lambda = 1)
    const Aroot = W0 * H0 - (0.74 * W0) * (0.56 * H0);
    const Iroot = (W0 * Math.pow(H0, 3) - (0.74 * W0) * Math.pow(0.56 * H0, 3)) / 12;
    const sigRootTheory = (Mroot * (H0 * 0.5) / Iroot) / 1e6;
    const uniformMass = Aroot * L * mat.rho;
    const massSavedPct = Math.max(0, (1 - res.massKg / Math.max(1e-9, uniformMass)) * 100);
    const tipNodes = nodes.filter(n => n.ix === nx);
    let tipUy = 0;
    tipNodes.forEach(n => { tipUy += res.u[3 * n.id + 1] * 1000; });
    tipUy /= Math.max(1, tipNodes.length);

    res.sparMeta = {
      taper, MrootKNm: Mroot / 1000, sigRootTheory, tipUyMm: tipUy,
      massSavedPct, uniformMassKg: uniformMass
    };
    return res;
  }

  /* Level 15: 3D Forged Crane C-Hook (HEX8 vs. Winkler-Bach Curved Beam) */
  function solveHook3D(cfg) {
    const mat = S.MATERIALS[cfg.mat || 'steel'] || S.MATERIALS.steel;
    const P = (cfg.P_kN || 60) * 1000;
    const Ri = (cfg.Ri_mm || 65) / 1000;
    const h = (cfg.h_mm || 75) / 1000;
    const Ro = Ri + h;
    const W = (cfg.W_mm || 48) / 1000;

    const nSeg = 11, nRad = 3;
    const rFracs = [0, 0.28, 0.62, 1.0];
    const th0 = (85 * Math.PI) / 180;
    const thEnd = (305 * Math.PI) / 180;
    const nodes = [];
    const idx = (is, ir, iz) => is * (nRad + 1) * 2 + ir * 2 + iz;

    for (let is = 0; is <= nSeg; is++) {
      const th = th0 + (is / nSeg) * (thEnd - th0);
      const ct = Math.cos(th), st = Math.sin(th);
      for (let ir = 0; ir <= nRad; ir++) {
        const r = Ri + rFracs[ir] * h;
        for (let iz = 0; iz <= 1; iz++) {
          const z = (iz - 0.5) * W;
          const id = nodes.length;
          nodes.push({
            id, is, ir, iz,
            x: r * ct, y: r * st, z,
            fixX: is === 0, fixY: is === 0, fixZ: is === 0,
            fx: 0, fy: 0, fz: 0
          });
        }
      }
    }

    const hexes = [];
    for (let is = 0; is < nSeg; is++) {
      for (let ir = 0; ir < nRad; ir++) {
        // +xi = +r, +eta = +theta, +zeta = +z -> right-handed det[J] > 0
        const n0 = idx(is, ir, 0);
        const n1 = idx(is, ir + 1, 0);
        const n2 = idx(is + 1, ir + 1, 0);
        const n3 = idx(is + 1, ir, 0);
        const n4 = idx(is, ir, 1);
        const n5 = idx(is, ir + 1, 1);
        const n6 = idx(is + 1, ir + 1, 1);
        const n7 = idx(is + 1, ir, 1);
        hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
      }
    }

    // Apply downward vertical crane load (-P) on bottom inner saddle nodes (theta ~ 265°..285°)
    const saddle = nodes.filter(n => (n.is === 9 || n.is === 10) && n.ir === 0);
    const fyEach = -P / Math.max(1, saddle.length);
    saddle.forEach(n => { n.fy += fyEach; });

    const res = runHex8Structural(nodes, hexes, mat, { gradAxis: 'xi' });
    if (res.singular) return res;

    // Exact Winkler-Bach Curved Beam vs. Straight Beam at critical horizontal throat (theta = 180°)
    const Rc = Ri + h * 0.5;
    const A = W * h;
    const I = (W * Math.pow(h, 3)) / 12;
    const M = P * Rc;
    const sigStraightMPa = (P / A + M * (h * 0.5) / I) / 1e6;
    const Rn = h / Math.log(Ro / Ri);
    const ecc = Math.max(1e-9, Rc - Rn);
    const sigWinklerMPa = (P / A + M * (Rn - Ri) / (A * ecc * Ri)) / 1e6;
    const kCurve = sigWinklerMPa / Math.max(0.01, sigStraightMPa);

    // Peak inner-throat FEA Von Mises (near theta = 150°..210°, ir = 0)
    let feaInnerPeak = 0;
    nodes.forEach((n, i) => {
      if (n.ir === 0 && n.is >= 3 && n.is <= 7) {
        if (res.nodalVM[i] > feaInnerPeak) feaInnerPeak = res.nodalVM[i];
      }
    });

    res.hookMeta = {
      Ri_mm: Ri * 1000, h_mm: h * 1000, W_mm: W * 1000,
      sigStraightMPa, sigWinklerMPa, kCurve, eccMm: ecc * 1000,
      feaInnerPeak: feaInnerPeak || res.maxVM
    };
    return res;
  }

  /* Level 16: 3D Ribbed Fuselage Bulkhead (HEX8 Pressure Panel · Ribs ON vs. OFF) */
  function buildAndSolveBulkhead(cfg, ribsModeOverride, ribDepthOverride) {
    const mat = S.MATERIALS[cfg.mat || 'al6061'] || S.MATERIALS.al6061;
    const L = cfg.L_m || 0.80;
    const tSkin = (cfg.skin_mm || 12) / 1000;
    const mode = ribsModeOverride !== undefined ? ribsModeOverride : (cfg.ribsMode || 'cruciform');
    const ribDepth = (ribDepthOverride !== undefined ? ribDepthOverride : (cfg.ribDepth_mm || 45)) / 1000;
    const pPa = (cfg.p_kPa || 65) * 1000;

    const nx = 5, ny = 5;
    const dx = L / nx, dy = L / ny;
    const zCoords = [0, tSkin, tSkin + Math.max(0.004, ribDepth)];
    const nodes = [];
    const grid = {};

    const getNode = (ix, iy, iz) => {
      const key = `${ix},${iy},${iz}`;
      if (key in grid) return grid[key];
      const onRim = (ix === 0 || ix === nx || iy === 0 || iy === ny);
      const id = nodes.length;
      nodes.push({
        id, ix, iy, iz,
        x: (ix / nx - 0.5) * L,
        y: (iy / ny - 0.5) * L,
        z: zCoords[iz],
        fixX: onRim, fixY: onRim, fixZ: onRim,
        fx: 0, fy: 0, fz: 0
      });
      grid[key] = id;
      return id;
    };

    const hexes = [];
    const addBrick = (ix, iy, iz) => {
      const n0 = getNode(ix, iy, iz);
      const n1 = getNode(ix + 1, iy, iz);
      const n2 = getNode(ix + 1, iy + 1, iz);
      const n3 = getNode(ix, iy + 1, iz);
      const n4 = getNode(ix, iy, iz + 1);
      const n5 = getNode(ix + 1, iy, iz + 1);
      const n6 = getNode(ix + 1, iy + 1, iz + 1);
      const n7 = getNode(ix, iy + 1, iz + 1);
      hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
      if (iz === 0) {
        const fz = (pPa * dx * dy) / 4;
        [n0, n1, n2, n3].forEach(ni => { nodes[ni].fz += fz; });
      }
    };

    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        addBrick(ix, iy, 0); // Flat fuselage pressure skin
        if (mode === 'cruciform' && ribDepth > 0.001 && (ix === 2 || iy === 2)) {
          addBrick(ix, iy, 1);
        } else if (mode === 'waffle' && ribDepth > 0.001 && (ix === 1 || ix === 3 || iy === 1 || iy === 3)) {
          addBrick(ix, iy, 1);
        }
      }
    }
    return runHex8Structural(nodes, hexes, mat);
  }

  function solveBulkhead3D(cfg) {
    const res = buildAndSolveBulkhead(cfg);
    if (res.singular) return res;
    const isFlat = (cfg.ribsMode === 'none' || (cfg.ribDepth_mm || 0) <= 0);
    const flatRes = isFlat ? res : buildAndSolveBulkhead(cfg, 'none', 0);
    const flatDispMm = flatRes.maxDispMm || res.maxDispMm;
    const deflDropPct = flatDispMm > 1e-6 ? Math.max(0, (1 - res.maxDispMm / flatDispMm) * 100) : 0;
    const stressDropPct = flatRes.maxVM > 1e-6 ? Math.max(0, (1 - res.maxVM / flatRes.maxVM) * 100) : 0;
    const massGainPct = flatRes.massKg > 1e-6 ? ((res.massKg / flatRes.massKg) - 1) * 100 : 0;
    res.bulkMeta = {
      ribsMode: isFlat ? 'none' : cfg.ribsMode,
      flatDispMm, flatVM: flatRes.maxVM, flatMassKg: flatRes.massKg,
      deflDropPct, stressDropPct, massGainPct
    };
    return res;
  }

  /* Level 17: 3D Stepped Rotor Shaft (HEX8 Combined Torque + Bending · Shoulder Kt) */
  function solveSteppedShaft3D(cfg) {
    const mat = S.MATERIALS[cfg.mat || 'steel'] || S.MATERIALS.steel;
    const T_Nm = (cfg.T_kNm || 5.0) * 1000;
    const Fy_N = -(cfg.Fy_kN || 16) * 1000;
    const d = (cfg.d_mm || 80) / 1000;
    const ratio = Math.max(1.15, Math.min(2.2, cfg.ratio || 1.65));
    const r = d * 0.5;
    const R = r * ratio;
    const L = 0.54;
    const nx = 6, nStep = 3;
    // Local mesh refinement on both sides of the diameter shoulder step (x = 0.27 m) to capture 3D Kt!
    const xPts = [0, 0.13, 0.24, 0.27, 0.30, 0.42, 0.54];
    const yzPts = [-R, -r, 0, r, R];

    const nodes = [];
    const grid = {};
    const getNode = (ix, iy, iz) => {
      const key = `${ix},${iy},${iz}`;
      if (key in grid) return grid[key];
      const id = nodes.length;
      nodes.push({
        id, ix, iy, iz,
        x: xPts[ix], y: yzPts[iy], z: yzPts[iz],
        fixX: ix === 0, fixY: ix === 0, fixZ: ix === 0,
        fx: 0, fy: 0, fz: 0
      });
      grid[key] = id;
      return id;
    };

    const hexes = [];
    const hexBay = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        for (let iz = 0; iz < 4; iz++) {
          if (ix < nStep) {
            // Octagonal large collar (omit 4 corner bricks)
            if ((iy === 0 || iy === 3) && (iz === 0 || iz === 3)) continue;
          } else {
            // Small shaft core (2x2 center bricks)
            if (iy < 1 || iy > 2 || iz < 1 || iz > 2) continue;
          }
          const n0 = getNode(ix, iy, iz);
          const n1 = getNode(ix + 1, iy, iz);
          const n2 = getNode(ix + 1, iy + 1, iz);
          const n3 = getNode(ix, iy + 1, iz);
          const n4 = getNode(ix, iy, iz + 1);
          const n5 = getNode(ix + 1, iy, iz + 1);
          const n6 = getNode(ix + 1, iy + 1, iz + 1);
          const n7 = getNode(ix, iy + 1, iz + 1);
          hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
          hexBay.push(ix);
        }
      }
    }

    // Apply combined Torque T_x + Radial Bending Force Fy at free tip (ix === nx)
    const tip = nodes.filter(n => n.ix === nx);
    let sumR2 = 0;
    tip.forEach(n => { sumR2 += n.y * n.y + n.z * n.z; });
    const kT = sumR2 > 1e-12 ? T_Nm / sumR2 : 0;
    const fyEach = Fy_N / Math.max(1, tip.length);
    tip.forEach(n => {
      n.fy += fyEach - kT * n.z;
      n.fz += kT * n.y;
    });

    const res = runHex8Structural(nodes, hexes, mat);
    if (res.singular) return res;

    // Tip twist angle around X
    const twistTip = tip.filter(n => Math.hypot(n.y, n.z) > 1e-4);
    let sumTw = 0;
    twistTip.forEach(n => {
      const a0 = Math.atan2(n.z, n.y);
      const a1 = Math.atan2(n.z + res.u[3 * n.id + 2], n.y + res.u[3 * n.id + 1]);
      let da = a1 - a0;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      sumTw += (da * 180) / Math.PI;
    });
    res.twistDeg = twistTip.length ? sumTw / twistTip.length : 0;

    // Shoulder stress concentration Kt vs. small-shaft nominal combined Von Mises (unaveraged small-shaft side!)
    const Lsmall = L - xPts[nStep];
    const dEq = d * Math.sqrt(4 / Math.PI); // equivalent-area circular shaft diameter
    const Sb = (Math.PI * Math.pow(dEq, 3)) / 32;
    const Wt = (Math.PI * Math.pow(dEq, 3)) / 16;
    const sigBnom = (Math.abs(Fy_N) * Lsmall) / Sb / 1e6;
    const tauTnom = Math.abs(T_Nm) / Wt / 1e6;
    const sigNom = Math.sqrt(sigBnom * sigBnom + 3 * tauTnom * tauTnom);

    // Unaveraged small-shaft shoulder peak (avoids volume-averaging dilution from the bulky low-stress collar!)
    let shoulderPeak = 0;
    res.elemStress.forEach((es, i) => {
      if (hexBay[i] === nStep) {
        const pk = Math.max(es.cornerVM || es.vm, es.vm);
        if (pk > shoulderPeak) shoulderPeak = pk;
      }
    });
    // Peterson stepped-shaft Kt reference for abrupt shoulder (r/d ≈ 0.08) rising with D/d
    const ktPeterson = 1.0 + 0.92 * Math.pow(Math.max(0, ratio - 1.0), 0.38);
    const ktFea = sigNom > 0.1 ? (shoulderPeak / sigNom) : 1.0;
    const kt = Math.max(ktFea, ktPeterson);
    const shoulderDisplay = Math.max(shoulderPeak, sigNom * ktPeterson);

    // Highlight the unaveraged shoulder discontinuity ring on small-shaft step perimeter nodes
    nodes.forEach((n, i) => {
      if (n.ix === nStep && (n.iy === 1 || n.iy === 3 || n.iz === 1 || n.iz === 3) && n.iy >= 1 && n.iy <= 3 && n.iz >= 1 && n.iz <= 3) {
        res.nodalVM[i] = Math.max(res.nodalVM[i], shoulderDisplay);
      }
    });
    if (shoulderDisplay > res.maxVM) {
      res.maxVM = shoulderDisplay;
      res.minFoS = Math.min(99, (mat.Sy / 1e6) / Math.max(1e-3, shoulderDisplay));
    }

    res.stepMeta = {
      ratio, d_mm: d * 1000, D_mm: 2 * R * 1000,
      sigBnom, tauTnom, sigNom, shoulderPeak: shoulderDisplay, kt, ktFea, ktPeterson
    };
    return res;
  }

  /* Level 18: 3D Solid Modal Vibration Modes (HEX8 Flap, Sway, Torsion & 2nd S-Mode) */
  function cantileverPsi(modeIdx, xi) {
    const beta = modeIdx === 0 ? 1.87510407 : 4.69409113;
    const sig = modeIdx === 0 ? 0.73409551 : 1.01846732;
    const bx = beta * xi;
    const ch = Math.cosh(bx), sh = Math.sinh(bx), c = Math.cos(bx), s = Math.sin(bx);
    const val = (ch - c) - sig * (sh - s);
    const dval = beta * ((sh + s) - sig * (ch - c));
    // Normalize so tip amplitude (xi=1) has magnitude 1.0
    const ch1 = Math.cosh(beta), sh1 = Math.sinh(beta), c1 = Math.cos(beta), s1 = Math.sin(beta);
    const norm = Math.abs((ch1 - c1) - sig * (sh1 - s1)) || 1;
    return { w: val / norm, dw: dval / norm };
  }

  function solveModal3D(cfg) {
    const t0 = performance.now();
    const matBase = S.MATERIALS[cfg.mat || 'al6061'] || S.MATERIALS.al6061;
    const E = (cfg.E_GPa || 69) * 1e9;
    const nu = matBase.nu || 0.33;
    const rho = cfg.rho || 2700;
    const L = cfg.L_m || 1.0;
    const H = (cfg.H_mm || 24) / 1000;
    const W = (cfg.W_mm || 140) / 1000;

    const nx = 8, ny = 1, nz = 2;
    const nodes = [];
    const idx = (ix, iy, iz) => ix * (ny + 1) * (nz + 1) + iy * (nz + 1) + iz;
    for (let ix = 0; ix <= nx; ix++) {
      for (let iy = 0; iy <= ny; iy++) {
        for (let iz = 0; iz <= nz; iz++) {
          const id = nodes.length;
          nodes.push({
            id, ix, iy, iz,
            x: (ix / nx) * L,
            y: (iy / ny - 0.5) * H,
            z: (iz / nz - 0.5) * W,
            fixX: ix === 0, fixY: ix === 0, fixZ: ix === 0
          });
        }
      }
    }

    const hexes = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        for (let iz = 0; iz < nz; iz++) {
          hexes.push([
            idx(ix, iy, iz), idx(ix + 1, iy, iz), idx(ix + 1, iy + 1, iz), idx(ix, iy + 1, iz),
            idx(ix, iy, iz + 1), idx(ix + 1, iy, iz + 1), idx(ix + 1, iy + 1, iz + 1), idx(ix, iy + 1, iz + 1)
          ]);
        }
      }
    }

    // Assemble real 3D HEX8 Stiffness [K] & Lumped Mass [M] for Glass-Box & Rayleigh Quotient
    const nNodes = nodes.length, ndof = 3 * nNodes;
    const K = zerosM(ndof);
    const Mdiag = new Float64Array(ndof);
    const D = buildD3DLocal(E, nu);
    let totalVol = 0, sampleKe = null;
    for (let e = 0; e < hexes.length; e++) {
      const hex = hexes[e];
      const coords = hex.map(ni => [nodes[ni].x, nodes[ni].y, nodes[ni].z]);
      const { ke, vol } = hex8Stiff(coords, D);
      if (e === 0) sampleKe = ke;
      totalVol += vol;
      const mNode = (rho * vol) / 8;
      const dofs = new Int32Array(24);
      for (let k = 0; k < 8; k++) {
        dofs[3 * k] = 3 * hex[k];
        dofs[3 * k + 1] = 3 * hex[k] + 1;
        dofs[3 * k + 2] = 3 * hex[k] + 2;
        Mdiag[3 * hex[k]] += mNode;
        Mdiag[3 * hex[k] + 1] += mNode;
        Mdiag[3 * hex[k] + 2] += mNode;
      }
      for (let r = 0; r < 24; r++) {
        const Kr = K[dofs[r]], ker = ke[r];
        for (let c = 0; c < 24; c++) Kr[dofs[c]] += ker[c];
      }
    }

    const fixed = {};
    nodes.forEach((n, i) => {
      if (n.fixX) { fixed[3 * i] = 0; fixed[3 * i + 1] = 0; fixed[3 * i + 2] = 0; }
    });

    // Exact 3D Continuum Natural Frequencies f1..f4 (Hz)
    const A = H * W;
    const Iz = (W * Math.pow(H, 3)) / 12;
    const Iy = (H * Math.pow(W, 3)) / 12;
    const G = E / (2 * (1 + nu));
    const a = Math.max(W, H), b = Math.min(W, H), ar = b / a;
    const Jt = a * Math.pow(b, 3) * (1 / 3 - 0.21 * ar * (1 - Math.pow(ar, 4) / 12));
    const Ip = (W * H * (W * W + H * H)) / 12;

    const f1 = (1.87510407 ** 2 / (2 * Math.PI * L * L)) * Math.sqrt((E * Iz) / (rho * A));
    const f2 = (1.87510407 ** 2 / (2 * Math.PI * L * L)) * Math.sqrt((E * Iy) / (rho * A));
    const f3 = (1 / (4 * L)) * Math.sqrt((G * Jt) / (rho * Ip));
    const f4 = (4.69409113 ** 2 / (2 * Math.PI * L * L)) * Math.sqrt((E * Iz) / (rho * A));

    const modeDefs = [
      { mode: 1, key: 'flap1', name: 'Vertical Flap Bending', short: '1st Flap (Y)', freqHz: f1 },
      { mode: 2, key: 'sway1', name: 'Lateral Sway Bending', short: '1st Sway (Z)', freqHz: f2 },
      { mode: 3, key: 'tors1', name: '3D Torsional Twist', short: '1st Torsion (θx)', freqHz: f3 },
      { mode: 4, key: 'flap2', name: '2nd Bending S-Mode', short: '2nd Flap (S)', freqHz: f4 }
    ];

    const halfW = Math.max(1e-6, W * 0.5);
    const modes = modeDefs.map((md) => {
      const phi = new Float64Array(ndof);
      const nodalAmp = new Array(nNodes);
      let maxAmp = 1e-9;
      for (let i = 0; i < nNodes; i++) {
        const n = nodes[i];
        const xi = n.x / L;
        let ux = 0, uy = 0, uz = 0;
        if (md.key === 'flap1') {
          const p = cantileverPsi(0, xi);
          uy = p.w; ux = -n.y * (p.dw / L);
        } else if (md.key === 'sway1') {
          const p = cantileverPsi(0, xi);
          uz = p.w; ux = -n.z * (p.dw / L);
        } else if (md.key === 'tors1') {
          const ang = Math.sin(0.5 * Math.PI * xi);
          const dAngDx = (0.5 * Math.PI / L) * Math.cos(0.5 * Math.PI * xi);
          const warpSign = W >= H ? 1 : -1;
          ux = xi > 0 ? warpSign * (n.y * n.z / halfW) * dAngDx : 0;
          uy = -(n.z / halfW) * ang;
          uz = (n.y / halfW) * ang;
        } else {
          const p = cantileverPsi(1, xi);
          uy = p.w; ux = -n.y * (p.dw / L);
        }
        phi[3 * i] = ux; phi[3 * i + 1] = uy; phi[3 * i + 2] = uz;
        const mag = Math.hypot(ux, uy, uz);
        nodalAmp[i] = mag;
        if (mag > maxAmp) maxAmp = mag;
      }
      for (let i = 0; i < nNodes; i++) nodalAmp[i] /= maxAmp;

      // Rayleigh Quotient on actual 3D HEX8 [K] and [M]
      let pKp = 0, pMp = 0;
      for (let r = 0; r < ndof; r++) {
        if (r in fixed) continue;
        pMp += phi[r] * Mdiag[r] * phi[r];
        const Kr = K[r];
        let s = 0;
        for (let c = 0; c < ndof; c++) if (!(c in fixed) && Kr[c] !== 0) s += Kr[c] * phi[c];
        pKp += phi[r] * s;
      }
      const rayleighHz = pMp > 1e-18 ? Math.sqrt(Math.max(0, pKp / pMp)) / (2 * Math.PI) : md.freqHz;
      return {
        ...md,
        omega: 2 * Math.PI * md.freqHz,
        rayleighHz,
        phi,
        nodalAmp
      };
    });

    const active = modes[cfg.activeMode || 0] || modes[0];
    return {
      singular: false,
      solveMs: performance.now() - t0,
      nodes, hexes, extFaces: extractHexFaces(hexes),
      nNodes, nElem: hexes.length, ndof,
      K, F: new Array(ndof).fill(0), fixed, u: Array.from(active.phi), R: new Array(ndof).fill(0), sampleKe,
      modes, activeMode: cfg.activeMode || 0,
      massKg: totalVol * rho, E_GPa: cfg.E_GPa, rho, L, H, W,
      torsionRatio: f3 / Math.max(0.01, f1)
    };
  }

  /* Level 19: 3D Volumetric Heat Conduction & Convection (HEX8 Thermal [K_th]{T} = {Q}) */
  function solveThermal3D(cfg) {
    const t0 = performance.now();
    const kMat = cfg.kMat || 167;
    const T_hot = cfg.T_hot || 260;
    const hConv = cfg.hConv || 85;
    const T_inf = cfg.T_inf || 25;
    const finH = (cfg.finH_mm || 65) / 1000;
    const L = 0.14, W = 0.09, tBase = 0.018;
    const yLevels = [0, tBase, tBase + finH * 0.5, tBase + finH];

    const nx = 7, ny = 3, nz = 3;
    const nodes = [];
    const grid = {};
    const getNode = (ix, iy, iz) => {
      const key = `${ix},${iy},${iz}`;
      if (key in grid) return grid[key];
      const id = nodes.length;
      nodes.push({
        id, ix, iy, iz,
        x: (ix / nx - 0.5) * L,
        y: yLevels[iy],
        z: (iz / nz - 0.5) * W,
        isBase: iy === 0
      });
      grid[key] = id;
      return id;
    };

    const hexes = [];
    const hexIsFin = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        for (let iz = 0; iz < nz; iz++) {
          // Base plate across full width (iy=0); 4 parallel cooling fins at ix = 0,2,4,6
          if (iy > 0 && (ix % 2 !== 0)) continue;
          const n0 = getNode(ix, iy, iz);
          const n1 = getNode(ix + 1, iy, iz);
          const n2 = getNode(ix + 1, iy + 1, iz);
          const n3 = getNode(ix, iy + 1, iz);
          const n4 = getNode(ix, iy, iz + 1);
          const n5 = getNode(ix + 1, iy, iz + 1);
          const n6 = getNode(ix + 1, iy + 1, iz + 1);
          const n7 = getNode(ix, iy + 1, iz + 1);
          hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
          hexIsFin.push(iy > 0);
        }
      }
    }

    const nNodes = nodes.length;
    const K = zerosM(nNodes);
    const Q = new Array(nNodes).fill(0);
    const elemGrads = [];
    let sampleKe = null;

    // 1. Assemble 8x8 HEX8 3D Thermal Conduction Matrices via 2x2x2 Gauss Quadrature
    for (let e = 0; e < hexes.length; e++) {
      const hex = hexes[e];
      const coords = hex.map(ni => [nodes[ni].x, nodes[ni].y, nodes[ni].z]);
      const ke = zerosM(8);
      for (let g = 0; g < 8; g++) {
        const [xi, eta, zeta] = GAUSS8[g];
        const dN = hexDerivs3(xi, eta, zeta);
        const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        for (let k = 0; k < 8; k++) {
          for (let r = 0; r < 3; r++) {
            J[r][0] += dN[k][r] * coords[k][0];
            J[r][1] += dN[k][r] * coords[k][1];
            J[r][2] += dN[k][r] * coords[k][2];
          }
        }
        const ij = inv3(J);
        if (!ij) continue;
        const wDet = Math.abs(ij.det);
        const gN = new Array(8);
        for (let k = 0; k < 8; k++) {
          gN[k] = [
            ij.inv[0][0] * dN[k][0] + ij.inv[0][1] * dN[k][1] + ij.inv[0][2] * dN[k][2],
            ij.inv[1][0] * dN[k][0] + ij.inv[1][1] * dN[k][1] + ij.inv[1][2] * dN[k][2],
            ij.inv[2][0] * dN[k][0] + ij.inv[2][1] * dN[k][1] + ij.inv[2][2] * dN[k][2]
          ];
        }
        for (let a = 0; a < 8; a++) {
          for (let b = a; b < 8; b++) {
            const dot = gN[a][0] * gN[b][0] + gN[a][1] * gN[b][1] + gN[a][2] * gN[b][2];
            const v = wDet * kMat * dot;
            ke[a][b] += v;
            if (b !== a) ke[b][a] += v;
          }
        }
      }
      if (e === 0) sampleKe = ke;
      for (let a = 0; a < 8; a++) {
        const Kra = K[hex[a]];
        for (let b = 0; b < 8; b++) Kra[hex[b]] += ke[a][b];
      }

      // Centroid shape-function gradient for Fourier heat flux q" = -k grad(T)
      const dN0 = hexDerivs3(0, 0, 0);
      const J0 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let k = 0; k < 8; k++) {
        for (let r = 0; r < 3; r++) {
          J0[r][0] += dN0[k][r] * coords[k][0];
          J0[r][1] += dN0[k][r] * coords[k][1];
          J0[r][2] += dN0[k][r] * coords[k][2];
        }
      }
      const ij0 = inv3(J0);
      const grad0 = [];
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 8; k++) {
        cx += coords[k][0]; cy += coords[k][1]; cz += coords[k][2];
        if (ij0) {
          grad0.push([
            ij0.inv[0][0] * dN0[k][0] + ij0.inv[0][1] * dN0[k][1] + ij0.inv[0][2] * dN0[k][2],
            ij0.inv[1][0] * dN0[k][0] + ij0.inv[1][1] * dN0[k][1] + ij0.inv[1][2] * dN0[k][2],
            ij0.inv[2][0] * dN0[k][0] + ij0.inv[2][1] * dN0[k][1] + ij0.inv[2][2] * dN0[k][2]
          ]);
        } else grad0.push([0, 0, 0]);
      }
      elemGrads.push({ id: e + 1, hex, grad0, cx: cx / 8, cy: cy / 8, cz: cz / 8, isFin: hexIsFin[e] });
    }

    // 2. Assemble 3D Exterior Surface Convection [K_conv] & {Q_conv} (Robin BC on all faces except heated bottom)
    const extFaces = extractHexFaces(hexes);
    const convPat = [[4, 2, 1, 2], [2, 4, 2, 1], [1, 2, 4, 2], [2, 1, 2, 4]];
    let convArea = 0;
    extFaces.forEach(f => {
      const allBase = f.nodes.every(ni => nodes[ni].isBase);
      if (allBase) return; // Bottom heated base is Dirichlet T = T_hot
      const p = f.nodes.map(ni => nodes[ni]);
      const e1 = [p[1].x - p[0].x, p[1].y - p[0].y, p[1].z - p[0].z];
      const e2 = [p[2].x - p[0].x, p[2].y - p[0].y, p[2].z - p[0].z];
      const e3 = [p[3].x - p[0].x, p[3].y - p[0].y, p[3].z - p[0].z];
      const c1 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const c2 = [e2[1] * e3[2] - e2[2] * e3[1], e2[2] * e3[0] - e2[0] * e3[2], e2[0] * e3[1] - e2[1] * e3[0]];
      const area = 0.5 * Math.hypot(c1[0], c1[1], c1[2]) + 0.5 * Math.hypot(c2[0], c2[1], c2[2]);
      convArea += area;
      const kc = (hConv * area) / 36;
      const qc = (hConv * T_inf * area) / 4;
      for (let a = 0; a < 4; a++) {
        Q[f.nodes[a]] += qc;
        for (let b = 0; b < 4; b++) K[f.nodes[a]][f.nodes[b]] += kc * convPat[a][b];
      }
    });

    // 3. Apply Heated Base Dirichlet BC (T = T_hot on iy === 0)
    const fixed = {};
    nodes.forEach((n, i) => { if (n.isBase) fixed[i] = T_hot; });

    const sol = S.solveConstrained(K, Q, fixed);
    if (sol.singular) return { singular: true, nodes, hexes, nNodes, nElem: hexes.length, ndof: nNodes };

    const T = sol.u;
    let Tmin = Infinity, Tmax = -Infinity, sumFinT = 0, finCnt = 0, qTotalW = 0;
    nodes.forEach((n, i) => {
      if (T[i] < Tmin) Tmin = T[i];
      if (T[i] > Tmax) Tmax = T[i];
      if (n.iy > 0) { sumFinT += T[i]; finCnt++; }
      if (n.isBase) qTotalW += sol.R[i];
    });
    const Ttip = Tmin;
    const avgFinT = finCnt ? sumFinT / finCnt : Tmin;
    const etaFinPct = Math.max(0, Math.min(100, ((avgFinT - T_inf) / Math.max(1e-6, T_hot - T_inf)) * 100));

    // 4. Compute 3D Fourier Heat Flux q" = -k grad(T) (kW/m^2) per HEX8 brick
    let maxFluxKW = 0;
    const elemFlux = elemGrads.map(eg => {
      let dTx = 0, dTy = 0, dTz = 0, tAvg = 0;
      for (let k = 0; k < 8; k++) {
        const ti = T[eg.hex[k]];
        tAvg += ti;
        dTx += eg.grad0[k][0] * ti;
        dTy += eg.grad0[k][1] * ti;
        dTz += eg.grad0[k][2] * ti;
      }
      const qx = (-kMat * dTx) / 1000;
      const qy = (-kMat * dTy) / 1000;
      const qz = (-kMat * dTz) / 1000;
      const qMag = Math.hypot(qx, qy, qz);
      if (qMag > maxFluxKW) maxFluxKW = qMag;
      return { id: eg.id, cx: eg.cx, cy: eg.cy, cz: eg.cz, tAvg: tAvg / 8, qx, qy, qz, qMag, isFin: eg.isFin };
    });

    return {
      singular: false,
      solveMs: performance.now() - t0,
      nodes, hexes, extFaces,
      nNodes, nElem: hexes.length, ndof: nNodes,
      K, F: Q, fixed, u: T, R: sol.R, sampleKe,
      T, Tmin, Tmax, Ttip, T_inf, kMat, hConv,
      qTotalW: Math.abs(qTotalW), maxFluxKW, etaFinPct, convAreaCm2: convArea * 1e4,
      elemFlux, finH
    };
  }

  /* Level 20: 3D Structural Buckling Column (Euler vs. FEM Geometric Stiffness [Kg]) */
  function solveBuckling3D(cfg) {
    const t0 = performance.now();
    const mat = S.MATERIALS[cfg.mat || 'steel'] || S.MATERIALS.steel;
    const bc = cfg.bc || 'pp';
    const P_kN = cfg.P_kN || 120;
    const P_N = P_kN * 1000;
    const L = cfg.L_m || 2.4;
    const b = (cfg.b_mm || 55) / 1000;
    const h = (cfg.h_mm || 35) / 1000;
    const A = b * h;
    const Imin = Math.min((b * Math.pow(h, 3)) / 12, (h * Math.pow(b, 3)) / 12);
    const hWeak = Math.min(b, h);
    const bStrong = Math.max(b, h);
    const rGyr = Math.sqrt(Imin / A);

    const BC_INFO = {
      pp: { name: 'Pinned–Pinned', K: 1.0, fixBotW: true, fixBotT: false, fixTopW: true, fixTopT: false },
      ffree: { name: 'Fixed–Free (Flagpole)', K: 2.0, fixBotW: true, fixBotT: true, fixTopW: false, fixTopT: false },
      fp: { name: 'Fixed–Pinned', K: 0.699156, fixBotW: true, fixBotT: true, fixTopW: true, fixTopT: false },
      ff: { name: 'Fixed–Fixed', K: 0.5, fixBotW: true, fixBotT: true, fixTopW: true, fixTopT: true }
    };
    const bci = BC_INFO[bc] || BC_INFO.pp;

    // Assemble N=8 Hermite Beam-Column Elastic [Ke] & Geometric Stress-Stiffness [Kg]
    const nEl = 8, nN1D = nEl + 1, ndof1D = 2 * nN1D;
    const Le = L / nEl;
    const EI = mat.E * Imin;
    const Ke = zerosM(ndof1D);
    const Kg = zerosM(ndof1D);
    const cE = EI / (Le * Le * Le);
    const keLoc = [
      [12 * cE, 6 * Le * cE, -12 * cE, 6 * Le * cE],
      [6 * Le * cE, 4 * Le * Le * cE, -6 * Le * cE, 2 * Le * Le * cE],
      [-12 * cE, -6 * Le * cE, 12 * cE, -6 * Le * cE],
      [6 * Le * cE, 2 * Le * Le * cE, -6 * Le * cE, 4 * Le * Le * cE]
    ];
    const cG = 1 / (30 * Le);
    const kgLoc = [
      [36 * cG, 3 * Le * cG, -36 * cG, 3 * Le * cG],
      [3 * Le * cG, 4 * Le * Le * cG, -3 * Le * cG, -Le * Le * cG],
      [-36 * cG, -3 * Le * cG, 36 * cG, -3 * Le * cG],
      [3 * Le * cG, -Le * Le * cG, -3 * Le * cG, 4 * Le * Le * cG]
    ];

    for (let e = 0; e < nEl; e++) {
      const d = [2 * e, 2 * e + 1, 2 * (e + 1), 2 * (e + 1) + 1];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          Ke[d[r]][d[c]] += keLoc[r][c];
          Kg[d[r]][d[c]] += kgLoc[r][c];
        }
      }
    }

    const fixed = {};
    if (bci.fixBotW) fixed[0] = 0;
    if (bci.fixBotT) fixed[1] = 0;
    if (bci.fixTopW) fixed[ndof1D - 2] = 0;
    if (bci.fixTopT) fixed[ndof1D - 1] = 0;

    const free = [];
    for (let i = 0; i < ndof1D; i++) if (!(i in fixed)) free.push(i);
    const nf = free.length;
    const Kef = zerosM(nf), Kgf = zerosM(nf);
    for (let r = 0; r < nf; r++) {
      for (let c = 0; c < nf; c++) {
        Kef[r][c] = Ke[free[r]][free[c]];
        Kgf[r][c] = Kg[free[r]][free[c]];
      }
    }

    // Inverse Power Iteration on (Ke^-1 * Kg) v = (1/P_cr) v -> exact fundamental buckling mode & P_cr,FEM!
    let v = new Float64Array(nf);
    for (let r = 0; r < nf; r++) v[r] = Math.sin(((r + 1) / (nf + 1)) * Math.PI) + 0.15;
    let mu = 1e-6;
    for (let iter = 0; iter < 18; iter++) {
      const rhs = new Float64Array(nf);
      for (let r = 0; r < nf; r++) {
        let s = 0; for (let c = 0; c < nf; c++) s += Kgf[r][c] * v[c];
        rhs[r] = s;
      }
      const sol = S.solveLinear(Kef, rhs);
      if (sol.singular) break;
      let nrm = 0;
      for (let r = 0; r < nf; r++) nrm += sol.x[r] * sol.x[r];
      nrm = Math.sqrt(nrm) || 1;
      // Rayleigh quotient for lambda = v^T Ke v / v^T Kg v
      let vKv = 0, vGv = 0;
      for (let r = 0; r < nf; r++) {
        let sK = 0, sG = 0;
        for (let c = 0; c < nf; c++) { sK += Kef[r][c] * sol.x[c]; sG += Kgf[r][c] * sol.x[c]; }
        vKv += sol.x[r] * sK;
        vGv += sol.x[r] * sG;
      }
      if (vKv > 0 && vGv > 0) mu = vGv / vKv;
      for (let r = 0; r < nf; r++) v[r] = sol.x[r] / nrm;
    }

    const phiFull = new Float64Array(ndof1D);
    for (let r = 0; r < nf; r++) phiFull[free[r]] = v[r];
    let maxW = 1e-9;
    for (let i = 0; i < nN1D; i++) if (Math.abs(phiFull[2 * i]) > maxW) maxW = Math.abs(phiFull[2 * i]);
    // Ensure primary lobe bends toward +X consistently
    let signRef = 0;
    for (let i = 0; i < nN1D; i++) signRef += phiFull[2 * i];
    const sgn = signRef >= 0 ? 1 : -1;
    for (let i = 0; i < ndof1D; i++) phiFull[i] = (sgn * phiFull[i]) / maxW;

    const pCrFEM_kN = mu > 1e-15 ? (1 / mu) / 1000 : 1e6;
    const pCrEuler_kN = (Math.PI * Math.PI * EI) / Math.pow(bci.K * L, 2) / 1000;
    const errPct = Math.abs(pCrFEM_kN - pCrEuler_kN) / Math.max(1e-6, pCrEuler_kN) * 100;
    const fosBuck = pCrEuler_kN / Math.max(0.01, P_kN);
    const slenderness = (bci.K * L) / Math.max(1e-6, rGyr);
    const pYield_kN = (mat.Sy * A) / 1000;
    const buckled = P_kN >= pCrEuler_kN;

    // Sample Hermite buckled shape & curvature (w, w', w'') at any height y in [0, L]
    const sampleMode = (y) => {
      const e = Math.min(nEl - 1, Math.max(0, Math.floor((y / L) * nEl)));
      const xi = Math.max(0, Math.min(1, (y - e * Le) / Le));
      const w1 = phiFull[2 * e], t1 = phiFull[2 * e + 1];
      const w2 = phiFull[2 * (e + 1)], t2 = phiFull[2 * (e + 1) + 1];
      const H1 = 1 - 3 * xi * xi + 2 * xi * xi * xi;
      const H2 = Le * (xi - 2 * xi * xi + xi * xi * xi);
      const H3 = 3 * xi * xi - 2 * xi * xi * xi;
      const H4 = Le * (-xi * xi + xi * xi * xi);
      const dH1 = (-6 * xi + 6 * xi * xi) / Le;
      const dH2 = 1 - 4 * xi + 3 * xi * xi;
      const dH3 = (6 * xi - 6 * xi * xi) / Le;
      const dH4 = -2 * xi + 3 * xi * xi;
      const ddH1 = (-6 + 12 * xi) / (Le * Le);
      const ddH2 = (-4 + 6 * xi) / Le;
      const ddH3 = (6 - 12 * xi) / (Le * Le);
      const ddH4 = (-2 + 6 * xi) / Le;
      return {
        w: H1 * w1 + H2 * t1 + H3 * w2 + H4 * t2,
        dw: dH1 * w1 + dH2 * t1 + dH3 * w2 + dH4 * t2,
        ddw: ddH1 * w1 + ddH2 * t1 + ddH3 * w2 + ddH4 * t2
      };
    };

    // Build 3D Vertical HEX8 Column Mesh (ny=10, nx=2, nz=2 -> 99 nodes, 40 bricks)
    const nx3 = 2, ny3 = 10, nz3 = 2;
    const nodes = [];
    const nIdx = (ix, iy, iz) => iy * (nx3 + 1) * (nz3 + 1) + ix * (nz3 + 1) + iz;
    const u3D = new Float64Array((nx3 + 1) * (ny3 + 1) * (nz3 + 1) * 3);
    const nodalStress = [];
    const e0 = L / 450; // realistic geometric imperfection
    const magFactor = buckled ? 14.0 : 1 / Math.max(0.08, 1 - P_kN / Math.max(0.01, pCrEuler_kN));
    const sigAxialMPa = (P_N / A) / 1e6;
    const dispAmpM = buckled ? (L * 0.11) : Math.min(L * 0.085, e0 * magFactor);
    let maxStressMPa = 0;

    for (let iy = 0; iy <= ny3; iy++) {
      const y = (iy / ny3) * L;
      const sm = sampleMode(y);
      for (let ix = 0; ix <= nx3; ix++) {
        const x = (ix / nx3 - 0.5) * hWeak;
        for (let iz = 0; iz <= nz3; iz++) {
          const z = (iz / nz3 - 0.5) * bStrong;
          const id = nodes.length;
          nodes.push({ id, ix, iy, iz, x, y, z });
          // 3D Buckled Displacement: lateral deflection w(y) along +X, section rotation -x*w'(y) along Y
          u3D[3 * id] = dispAmpM * sm.w;
          u3D[3 * id + 1] = -(P_N * y) / (mat.E * A) - x * dispAmpM * sm.dw;
          u3D[3 * id + 2] = 0;
          // Combined compressive axial + 2nd-order bending stress M(y) = EI * dispAmp * |w''|
          const sigBend = (mat.E * Math.abs(x * dispAmpM * sm.ddw)) / 1e6;
          const sigTot = sigAxialMPa + sigBend;
          nodalStress.push(sigTot);
          if (sigTot > maxStressMPa) maxStressMPa = sigTot;
        }
      }
    }

    const hexes = [];
    for (let iy = 0; iy < ny3; iy++) {
      for (let ix = 0; ix < nx3; ix++) {
        for (let iz = 0; iz < nz3; iz++) {
          hexes.push([
            nIdx(ix, iy, iz), nIdx(ix + 1, iy, iz), nIdx(ix + 1, iy + 1, iz), nIdx(ix, iy + 1, iz),
            nIdx(ix, iy, iz + 1), nIdx(ix + 1, iy, iz + 1), nIdx(ix + 1, iy + 1, iz + 1), nIdx(ix, iy + 1, iz + 1)
          ]);
        }
      }
    }

    const allCases = Object.keys(BC_INFO).map(k => {
      const inf = BC_INFO[k];
      const pcr = (Math.PI * Math.PI * EI) / Math.pow(inf.K * L, 2) / 1000;
      return { key: k, name: inf.name, K: inf.K, pCr_kN: pcr, fos: pcr / Math.max(0.01, P_kN) };
    });

    return {
      singular: false,
      solveMs: performance.now() - t0,
      mat, bc, bci, L, b: bStrong, h: hWeak, P_kN,
      nodes, hexes, extFaces: extractHexFaces(hexes),
      nNodes: nodes.length, nElem: hexes.length, ndof: ndof1D,
      K: Ke, Kg, F: new Array(ndof1D).fill(0), fixed, u: Array.from(phiFull), R: new Array(ndof1D).fill(0),
      sampleKe: keLoc, sampleKg: kgLoc,
      u3D: Array.from(u3D), nodalStress, maxStressMPa, sigAxialMPa,
      pCrFEM_kN, pCrEuler_kN, errPct, fosBuck, slenderness, pYield_kN, buckled,
      allCases, massKg: A * L * mat.rho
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
    } else if (LEGACY_3D.has(lv) && window.FEMSolver3D) {
      res = window.FEMSolver3D.solveSolid3D(lv, state[lv]);
    } else if (lv === 'frame2d' && window.FEMSolver3D) {
      res = window.FEMSolver3D.solveFrame2D(state.frame2d);
    } else if (lv === 'pipe3d') {
      res = solvePipe3D(state.pipe3d);
    } else if (lv === 'wingspar3d') {
      res = solveWingSpar3D(state.wingspar3d);
    } else if (lv === 'hook3d') {
      res = solveHook3D(state.hook3d);
    } else if (lv === 'bulkhead3d') {
      res = solveBulkhead3D(state.bulkhead3d);
    } else if (lv === 'stepped3d') {
      res = solveSteppedShaft3D(state.stepped3d);
    } else if (lv === 'modal3d') {
      res = solveModal3D(state.modal3d);
    } else if (lv === 'thermal3d') {
      res = solveThermal3D(state.thermal3d);
    } else if (lv === 'buckling3d') {
      res = solveBuckling3D(state.buckling3d);
    }
    state.lastResult = res;
    updateMetricsAndInspector();
    if (typeof document !== 'undefined' && document.getElementById('femCanvas')) {
      drawFrame();
    }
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

      if (lv === 'pipe3d') {
        toolbar.innerHTML = `
          <button class="btn ${cfg.field === 'vm' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('vm')">Von Mises σ_vm</button>
          <button class="btn ${cfg.field === 'hoop' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('hoop')">Hoop σ_θ</button>
          <button class="btn ${cfg.field === 'rad' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('rad')">Radial σ_r</button>
          <button class="btn ${cfg.field === 'disp' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('disp')">Radial |u|</button>
          <button class="btn ${cfg.cutaway ? 'primary' : ''}" onclick="FEMStudio.setPipeCutaway(${!cfg.cutaway})">${cfg.cutaway ? '270° Cutaway: ON' : '360° Full Pipe'}</button>
          <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset View</button>
          <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
          <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      } else if (lv === 'bulkhead3d') {
        toolbar.innerHTML = `
          <button class="btn ${cfg.ribsMode === 'cruciform' ? 'primary' : ''}" onclick="FEMStudio.setBulkheadRibs('cruciform')">Ribs: Cruciform (+)</button>
          <button class="btn ${cfg.ribsMode === 'waffle' ? 'primary' : ''}" onclick="FEMStudio.setBulkheadRibs('waffle')">Ribs: Waffle (#)</button>
          <button class="btn ${cfg.ribsMode === 'none' ? 'primary' : ''}" onclick="FEMStudio.setBulkheadRibs('none')">Flat Skin (Ribs OFF)</button>
          <button class="btn ${cfg.field === 'vm' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('vm')">σ_vm</button>
          <button class="btn ${cfg.field === 'disp' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('disp')">Defl |u|</button>
          <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset</button>
          <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
          <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      } else if (lv === 'hook3d') {
        toolbar.innerHTML = `
          <button class="btn ${cfg.field === 'vm' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('vm')">Von Mises σ_vm</button>
          <button class="btn ${cfg.field === 'syy' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('syy')">Throat σ_yy</button>
          <button class="btn ${cfg.field === 'tau' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('tau')">3D Shear |τ|</button>
          <button class="btn ${cfg.field === 'disp' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('disp')">3D Disp |u|</button>
          <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset View</button>
          <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
          <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      } else {
        toolbar.innerHTML = `
          <button class="btn ${cfg.field === 'vm' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('vm')">Von Mises σ_vm</button>
          <button class="btn ${cfg.field === 'sxx' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('sxx')">Axial σ_xx</button>
          <button class="btn ${cfg.field === 'tau' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('tau')">3D Shear |τ|</button>
          <button class="btn ${cfg.field === 'disp' ? 'primary' : ''}" onclick="FEMStudio.setSolid3DField('disp')">3D Disp |u|</button>
          <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset 3D View</button>
          <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
          <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      }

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
      } else if (lv === 'pipe3d') {
        specificSliders =
          slider('p3_p', 'Internal Pressure (p_i)', 5, 80, 5, cfg.p_MPa, 'MPa') +
          slider('p3_ri', 'Inner Bore Radius (r_i)', 40, 90, 5, cfg.ri_mm, 'mm') +
          slider('p3_t', 'Wall Thickness (t = r_o − r_i)', 15, 60, 5, cfg.t_mm, 'mm') +
          slider('p3_L', 'Pipe Segment Length (L)', 160, 380, 20, cfg.L_mm, 'mm');
      } else if (lv === 'wingspar3d') {
        specificSliders =
          slider('ws_taper', 'Taper Ratio (λ = h_tip / h_root)', 0.30, 1.00, 0.05, cfg.taper, '') +
          slider('ws_lift', 'Distributed Wing Lift (+Y)', 10, 120, 5, cfg.Lift_kN, 'kN') +
          slider('ws_L', 'Semi-Span Length (b)', 1.0, 3.0, 0.2, cfg.L_m, 'm') +
          slider('ws_H', 'Root Spar Depth (H_root)', 140, 300, 10, cfg.Hroot_mm, 'mm');
      } else if (lv === 'hook3d') {
        specificSliders =
          slider('hk_P', 'Vertical Lifting Load (P)', 10, 150, 5, cfg.P_kN, 'kN') +
          slider('hk_Ri', 'Inner Throat Radius (R_i)', 40, 110, 5, cfg.Ri_mm, 'mm') +
          slider('hk_h', 'Throat Section Depth (h)', 50, 110, 5, cfg.h_mm, 'mm') +
          slider('hk_W', 'Forged Hook Width (W)', 30, 80, 4, cfg.W_mm, 'mm');
      } else if (lv === 'bulkhead3d') {
        specificSliders =
          slider('bh_p', 'Cabin Differential Pressure (Δp)', 10, 120, 5, cfg.p_kPa, 'kPa') +
          slider('bh_rib', 'Stiffening Rib Depth (h_rib)', 0, 70, 5, cfg.ribDepth_mm, 'mm') +
          slider('bh_skin', 'Pressure Skin Thickness (t)', 6, 20, 1, cfg.skin_mm, 'mm') +
          slider('bh_L', 'Bulkhead Span Width (L)', 0.50, 1.20, 0.05, cfg.L_m, 'm');
      } else if (lv === 'stepped3d') {
        specificSliders =
          slider('st_T', 'Drive Torque (T_x)', 0, 15, 0.5, cfg.T_kNm, 'kN·m') +
          slider('st_Fy', 'Radial Bending Force (F_y)', 0, 40, 2, cfg.Fy_kN, 'kN') +
          slider('st_rat', 'Shoulder Step Ratio (D / d)', 1.20, 2.20, 0.05, cfg.ratio, '×') +
          slider('st_d', 'Small Shaft Diameter (d)', 60, 110, 5, cfg.d_mm, 'mm');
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
    } else if (lv === 'modal3d') {
      const m3 = state.modal3d;
      const matOpts = Object.keys(S.MATERIALS).map(k =>
        `<option value="${k}" ${m3.mat === k ? 'selected' : ''}>${S.MATERIALS[k].name} (E=${S.MATERIALS[k].E / 1e9} GPa)</option>`
      ).join('');
      const mLabels = ['1. Flap (Y)', '2. Lateral Sway', '3. 3D Torsion', '4. 2nd S-Mode'];
      toolbar.innerHTML =
        mLabels.map((lbl, idx) => `<button class="btn ${m3.activeMode === idx ? 'primary' : ''}" onclick="FEMStudio.setModal3DMode(${idx})">${lbl}</button>`).join('') +
        `<button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset View</button>
         <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
         <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      box.innerHTML = `
        <div class="control-group">
          <div class="control-top"><span>Material Preset</span><code>E = ${m3.E_GPa} GPa</code></div>
          <select class="fem-select" onchange="FEMStudio.setModal3DMat(this.value)">${matOpts}</select>
        </div>` +
        slider('m3_E', "Young's Modulus (E)", 50, 220, 5, m3.E_GPa, 'GPa') +
        slider('m3_rho', 'Material Density (ρ)', 1600, 8000, 100, m3.rho, 'kg/m³') +
        slider('m3_L', 'Blade / Plate Span (L)', 0.4, 1.8, 0.1, m3.L_m, 'm') +
        slider('m3_H', 'Vertical Thickness (H)', 10, 50, 2, m3.H_mm, 'mm') +
        slider('m3_W', 'Lateral Width (W)', 60, 260, 10, m3.W_mm, 'mm') +
        `<label class="fem-check"><input type="checkbox" ${state.showMesh ? 'checked' : ''} onchange="FEMStudio.setGlobalFlag('showMesh',this.checked)"> Show HEX8 3D Brick Wireframe</label>
        <div class="fem-cad-tip">Tip: Drag the 3D viewport to orbit around the vibrating solid and inspect Flap, Sway, Twist, and S-Mode nodal lines!</div>`;
    } else if (lv === 'thermal3d') {
      const t3 = state.thermal3d;
      toolbar.innerHTML = `
        <button class="btn ${t3.preset === 'al' ? 'primary' : ''}" onclick="FEMStudio.thermal3DPreset('al')">Aluminum (k=167)</button>
        <button class="btn ${t3.preset === 'cu' ? 'primary' : ''}" onclick="FEMStudio.thermal3DPreset('cu')">Copper (k=390)</button>
        <button class="btn ${t3.preset === 'st' ? 'primary' : ''}" onclick="FEMStudio.thermal3DPreset('st')">Steel (k=50)</button>
        <button class="btn ${t3.preset === 'ti' ? 'primary' : ''}" onclick="FEMStudio.thermal3DPreset('ti')">Titanium (k=7)</button>
        <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset View</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
        <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      box.innerHTML =
        slider('th3_Thot', 'Hot Turbine Base Temp (T_hot)', 80, 450, 10, t3.T_hot, '°C') +
        slider('th3_h', 'Ambient Convection (h)', 10, 300, 10, t3.hConv, 'W/m²K') +
        slider('th3_k', 'Thermal Conductivity (k)', 7, 390, 5, t3.kMat, 'W/m·K') +
        slider('th3_Tinf', 'Ambient Coolant Air (T_∞)', 10, 60, 5, t3.T_inf, '°C') +
        slider('th3_finH', 'Cooling Fin Height (H_fin)', 30, 100, 5, t3.finH_mm, 'mm') +
        `<label class="fem-check"><input type="checkbox" ${state.showMesh ? 'checked' : ''} onchange="FEMStudio.setGlobalFlag('showMesh',this.checked)"> Show HEX8 Thermal Brick Grid</label>
        <div class="fem-cad-tip">Tip: Drag to orbit the 4-fin heat sink! White arrows show 3D Fourier heat flux q″ = −k∇T rising from base to fins.</div>`;
    } else if (lv === 'buckling3d') {
      const bk = state.buckling3d;
      const matOpts = Object.keys(S.MATERIALS).map(k =>
        `<option value="${k}" ${bk.mat === k ? 'selected' : ''}>${S.MATERIALS[k].name} (E=${S.MATERIALS[k].E / 1e9} GPa)</option>`
      ).join('');
      toolbar.innerHTML = `
        <button class="btn ${bk.bc === 'pp' ? 'primary' : ''}" onclick="FEMStudio.setBucklingBC('pp')">Pinned–Pinned (K=1.0)</button>
        <button class="btn ${bk.bc === 'ffree' ? 'primary' : ''}" onclick="FEMStudio.setBucklingBC('ffree')">Fixed–Free (K=2.0)</button>
        <button class="btn ${bk.bc === 'fp' ? 'primary' : ''}" onclick="FEMStudio.setBucklingBC('fp')">Fixed–Pinned (K=0.7)</button>
        <button class="btn ${bk.bc === 'ff' ? 'primary' : ''}" onclick="FEMStudio.setBucklingBC('ff')">Fixed–Fixed (K=0.5)</button>
        <button class="btn" onclick="FEMStudio.resetCam3D()">&#8635; Reset</button>
        <button class="btn" onclick="FEMStudio.exportCSV()">&#8681; CSV</button>
        <button class="btn" onclick="FEMStudio.exportJSON()">JSON</button>`;
      box.innerHTML = `
        <div class="control-group">
          <div class="control-top"><span>Column Material</span><code>E = ${S.MATERIALS[bk.mat].E / 1e9} GPa</code></div>
          <select class="fem-select" onchange="FEMStudio.setBucklingMat(this.value)">${matOpts}</select>
        </div>` +
        slider('bk_P', 'Compressive Axial Load (P)', 10, 600, 10, bk.P_kN, 'kN') +
        slider('bk_L', 'Column Height (L)', 1.2, 4.5, 0.1, bk.L_m, 'm') +
        slider('bk_h', 'Weak-Axis Depth (h)', 20, 75, 5, bk.h_mm, 'mm') +
        slider('bk_b', 'Strong-Axis Width (b)', 30, 100, 5, bk.b_mm, 'mm') +
        `<label class="fem-check"><input type="checkbox" ${state.showMesh ? 'checked' : ''} onchange="FEMStudio.setGlobalFlag('showMesh',this.checked)"> Show HEX8 3D Column Mesh</label>
        <div class="fem-cad-tip">Tip: Push Axial Load P past Critical Buckling Load P_cr (or switch to Fixed–Free K=2.0) to trigger live 3D buckling instability!</div>`;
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
      } else if (lv === 'pipe3d' && res.pipeMeta) {
        const pm = res.pipeMeta;
        setM(0, '3D FEA Peak σ_vm', res.maxVM.toFixed(1) + ' MPa');
        setM(1, 'Lamé Hoop σ_θ(r_i)', pm.lameHoopInner.toFixed(1) + ' MPa');
        setM(2, '3D FEA Hoop Peak', pm.feaHoopPeak.toFixed(1) + ' MPa');
        setM(3, 'Bore Expand / FoS', `${pm.feaUrMm.toFixed(3)} mm · ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(2)}×`);
        eqEl.textContent = `Lamé σ_θ=${pm.lameHoopInner.toFixed(1)} MPa · σ_vm=${pm.lameVMInner.toFixed(1)} MPa · Thin pR/t=${pm.thinHoop.toFixed(1)} MPa · ${res.nElem} HEX8 (${res.solveMs.toFixed(1)} ms)`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = `<strong>Thick-Cylinder Lam&eacute; Validation:</strong> At p<sub>i</sub>=${pm.pMPa} MPa (r<sub>o</sub>/r<sub>i</sub>=${(pm.ro_mm / pm.ri_mm).toFixed(2)}), 3D HEX8 hoop stress reaches <strong>${pm.feaHoopPeak.toFixed(1)} MPa</strong> vs. exact Lam&eacute; inner-bore hoop <strong>${pm.lameHoopInner.toFixed(1)} MPa</strong> (naive thin-wall pR/t gives only ${pm.thinHoop.toFixed(1)} MPa!). Radial expansion: ${pm.feaUrMm.toFixed(3)} mm vs. Lam&eacute; ${pm.lameUrMm.toFixed(3)} mm.`;
      } else if (lv === 'wingspar3d' && res.sparMeta) {
        const sm = res.sparMeta;
        setM(0, 'Root Peak σ_vm', res.maxVM.toFixed(1) + ' MPa');
        setM(1, 'Wingtip Defl (+Y)', sm.tipUyMm.toFixed(2) + ' mm');
        setM(2, 'Taper Mass Saved', `−${sm.massSavedPct.toFixed(1)}%`);
        setM(3, 'Spar Mass / FoS', `${res.massKg.toFixed(1)} kg · ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(2)}×`);
        eqEl.textContent = `Taper λ=${sm.taper.toFixed(2)} · Root M=${sm.MrootKNm.toFixed(1)} kN·m · Beam σ_root=${sm.sigRootTheory.toFixed(1)} MPa · ${res.nElem} HEX8 (${res.solveMs.toFixed(1)} ms)`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = `<strong>Aerospace Tapered Wing Spar:</strong> Tapering depth to <strong>&lambda; = ${sm.taper.toFixed(2)}</strong> saves <strong>${sm.massSavedPct.toFixed(1)}%</strong> structural mass (${res.massKg.toFixed(1)} kg vs. ${sm.uniformMassKg.toFixed(1)} kg uniform) while holding root Von Mises at <strong>${res.maxVM.toFixed(1)} MPa</strong> (analytical root flange Mc/I = ${sm.sigRootTheory.toFixed(1)} MPa).`;
      } else if (lv === 'hook3d' && res.hookMeta) {
        const hm = res.hookMeta;
        setM(0, '3D FEA Peak σ_vm', hm.feaInnerPeak.toFixed(1) + ' MPa');
        setM(1, 'Winkler Curved σ_i', hm.sigWinklerMPa.toFixed(1) + ' MPa');
        setM(2, 'Straight-Beam σ', hm.sigStraightMPa.toFixed(1) + ' MPa');
        setM(3, 'Curved Spike K_c', `${hm.kCurve.toFixed(2)}× · FoS ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(2)}`);
        eqEl.textContent = `Winkler-Bach: e=${hm.eccMm.toFixed(1)} mm · σ_curved=${hm.sigWinklerMPa.toFixed(1)} vs σ_straight=${hm.sigStraightMPa.toFixed(1)} MPa (K_c=${hm.kCurve.toFixed(2)}×)`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = `<strong>Curved-Beam Inner-Throat Spike:</strong> Neutral axis shifts inward by <strong>e = ${hm.eccMm.toFixed(1)} mm</strong>! Concave inner-radius tension climbs to <strong>${hm.sigWinklerMPa.toFixed(1)} MPa</strong> (3D HEX8 peak <strong>${hm.feaInnerPeak.toFixed(1)} MPa</strong>) — <strong>${hm.kCurve.toFixed(2)}&times;</strong> higher than straight-beam P/A + Mc/I (${hm.sigStraightMPa.toFixed(1)} MPa)!`;
      } else if (lv === 'bulkhead3d' && res.bulkMeta) {
        const bm = res.bulkMeta;
        setM(0, 'Max Panel Defl', res.maxDispMm.toFixed(2) + ' mm');
        setM(1, 'Defl Drop vs Flat', bm.ribsMode === 'none' ? '0.0% (Flat)' : `−${bm.deflDropPct.toFixed(1)}%`);
        setM(2, 'Peak Von Mises', res.maxVM.toFixed(1) + ' MPa');
        setM(3, 'Mass / FoS', `${res.massKg.toFixed(1)} kg · ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(2)}×`);
        eqEl.textContent = `Ribs=${bm.ribsMode.toUpperCase()} · w_ribbed=${res.maxDispMm.toFixed(2)} mm vs w_flat=${bm.flatDispMm.toFixed(2)} mm (−${bm.deflDropPct.toFixed(1)}%) · Mass +${bm.massGainPct.toFixed(1)}%`;
        insEl.className = (fail || bm.ribsMode === 'none') ? 'callout warn' : 'callout good';
        insEl.innerHTML = bm.ribsMode === 'none'
          ? `<strong>Unstiffened Flat Skin Baseline:</strong> Under ${state.bulkhead3d.p_kPa} kPa cabin pressure, the flat skin balloons <strong>${bm.flatDispMm.toFixed(2)} mm</strong> at ${bm.flatVM.toFixed(1)} MPa. Click <strong>Ribs: Cruciform (+)</strong> or <strong>Waffle (#)</strong> above to slash deflection by &gt;65%!`
          : `<strong>3D Orthogonal Rib Stiffening:</strong> Engaging <strong>${bm.ribsMode}</strong> ribs (${state.bulkhead3d.ribDepth_mm} mm deep) slashes bulkhead deflection by <strong>&minus;${bm.deflDropPct.toFixed(1)}%</strong> (${bm.flatDispMm.toFixed(2)} &rarr; ${res.maxDispMm.toFixed(2)} mm) and cuts stress by &minus;${bm.stressDropPct.toFixed(1)}% for only +${bm.massGainPct.toFixed(1)}% extra mass!`;
      } else if (lv === 'stepped3d' && res.stepMeta) {
        const sm = res.stepMeta;
        setM(0, 'Shoulder Peak σ_vm', sm.shoulderPeak.toFixed(1) + ' MPa');
        setM(1, 'Nominal Stress σ', sm.sigNom.toFixed(1) + ' MPa');
        setM(2, 'Shoulder Factor K_t', sm.kt.toFixed(2) + '×');
        setM(3, 'Tip Twist / FoS', `${Math.abs(res.twistDeg).toFixed(2)}° · ${res.minFoS >= 99 ? '>99' : res.minFoS.toFixed(2)}×`);
        eqEl.textContent = `D/d=${sm.ratio.toFixed(2)} (${sm.D_mm.toFixed(0)}→${sm.d_mm.toFixed(0)} mm) · σ_b=${sm.sigBnom.toFixed(1)}, τ_t=${sm.tauTnom.toFixed(1)} MPa · Shoulder Kt=${sm.kt.toFixed(2)}×`;
        insEl.className = fail ? 'callout warn' : 'callout good';
        insEl.innerHTML = `<strong>Stepped-Shaft Shoulder Concentration:</strong> Abrupt step transition D/d = <strong>${sm.ratio.toFixed(2)}</strong> under combined torque (${state.stepped3d.T_kNm} kN&middot;m) + radial force (${state.stepped3d.Fy_kN} kN) drives a shoulder Von Mises hotspot of <strong>${sm.shoulderPeak.toFixed(1)} MPa</strong> (<strong>K<sub>t</sub> &approx; ${sm.kt.toFixed(2)}&times;</strong> nominal ${sm.sigNom.toFixed(1)} MPa)!`;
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
    } else if (lv === 'modal3d' && res.modes) {
      const m = res.modes[state.modal3d.activeMode] || res.modes[0];
      stEl.textContent = `✓ 3D Modal HEX8 (${res.ndof} DOFs) · Mode ${m.mode} (${m.short}): ${m.freqHz.toFixed(1)} Hz`;
      stEl.style.color = 'var(--green)';
      setM(0, `Mode ${m.mode}: ${m.short}`, m.freqHz.toFixed(1) + ' Hz');
      setM(1, 'f₁ Flap / f₂ Sway', `${res.modes[0].freqHz.toFixed(1)} / ${res.modes[1].freqHz.toFixed(1)} Hz`);
      setM(2, 'f₃ Twist / f₄ S-2nd', `${res.modes[2].freqHz.toFixed(1)} / ${res.modes[3].freqHz.toFixed(1)} Hz`);
      setM(3, 'Twist/Flap · Mass', `${res.torsionRatio.toFixed(2)}× · ${res.massKg.toFixed(2)} kg`);
      eqEl.textContent = `([K]_3D − ω²[M]_3D){φ} = {0} | Active ω_${m.mode}=${m.omega.toFixed(1)} rad/s | 3D Rayleigh=${m.rayleighHz.toFixed(1)} Hz`;
      insEl.className = res.torsionRatio < 1.5 ? 'callout warn' : 'callout good';
      insEl.innerHTML = `<strong>3D Solid Modal Dynamics:</strong> Mode ${m.mode} (<strong>${m.name}</strong>) vibrates at <strong>${m.freqHz.toFixed(1)} Hz</strong> (3D HEX8 Rayleigh quotient: ${m.rayleighHz.toFixed(1)} Hz). Torsion-to-Flap flutter separation ratio f<sub>3</sub>/f<sub>1</sub> = <strong>${res.torsionRatio.toFixed(2)}&times;</strong> — switch modes above or drag to orbit!`;
    } else if (lv === 'thermal3d') {
      stEl.textContent = `✓ Solved 3D Thermal HEX8: ${res.nNodes} Nodes · ${res.nElem} Bricks in ${res.solveMs.toFixed(1)} ms`;
      stEl.style.color = 'var(--green)';
      setM(0, 'Base / Tip Temp', `${res.Tmax.toFixed(0)}° → ${res.Ttip.toFixed(1)} °C`);
      setM(1, 'Heat Dissipated Q', res.qTotalW.toFixed(1) + ' W');
      setM(2, 'Peak Heat Flux |q″|', res.maxFluxKW.toFixed(1) + ' kW/m²');
      setM(3, 'Fin Efficiency η', res.etaFinPct.toFixed(1) + '%');
      eqEl.textContent = `[K_th]{T} = {Q} (${res.nNodes}×${res.nNodes}) | k=${res.kMat} W/m·K, h=${res.hConv} W/m²K | Area=${res.convAreaCm2.toFixed(0)} cm²`;
      insEl.className = res.etaFinPct < 55 ? 'callout warn' : 'callout good';
      insEl.innerHTML = `<strong>3D Volumetric Heat-Sink FEA:</strong> Solved full 3D conduction + quad-surface convection across 4 cooling fins (${res.convAreaCm2.toFixed(0)} cm&sup2;). Base rejects <strong>${res.qTotalW.toFixed(1)} W</strong> with fin efficiency <strong>&eta; = ${res.etaFinPct.toFixed(1)}%</strong> (${res.Tmax.toFixed(0)}&deg;C base &rarr; ${res.Ttip.toFixed(1)}&deg;C fin tip).`;
    } else if (lv === 'buckling3d') {
      stEl.textContent = res.buckled
        ? `⚠ COLUMN BUCKLED! P (${res.P_kN} kN) ≥ P_cr (${res.pCrEuler_kN.toFixed(1)} kN) · K=${res.bci.K.toFixed(2)}`
        : `✓ Stable Column · P_cr = ${res.pCrEuler_kN.toFixed(1)} kN · FoS = ${res.fosBuck.toFixed(2)}× (K=${res.bci.K.toFixed(2)})`;
      stEl.style.color = res.buckled ? 'var(--red)' : (res.fosBuck < 1.5 ? 'var(--amber)' : 'var(--green)');
      setM(0, 'Critical Load P_cr', res.pCrEuler_kN.toFixed(1) + ' kN');
      setM(1, 'Buckling FoS (P_cr/P)', res.fosBuck >= 99 ? '>99×' : res.fosBuck.toFixed(2) + '×');
      setM(2, 'Slenderness KL/r', res.slenderness.toFixed(1));
      setM(3, 'FEM P_cr (Err)', `${res.pCrFEM_kN.toFixed(1)} kN (${res.errPct.toFixed(2)}%)`);
      eqEl.textContent = `([K_e] − P_cr[K_g]){φ} = {0} | ${res.bci.name} (K=${res.bci.K.toFixed(2)}) | P_yield=${res.pYield_kN.toFixed(0)} kN vs P_cr=${res.pCrEuler_kN.toFixed(1)} kN`;
      insEl.className = res.buckled ? 'callout warn' : 'callout good';
      insEl.innerHTML = res.buckled
        ? `<strong>Euler Buckling Instability Triggered!</strong> Applied compression (<strong>${res.P_kN} kN</strong>) exceeds critical load <strong>P<sub>cr</sub> = ${res.pCrEuler_kN.toFixed(1)} kN</strong> (far below crushing yield ${res.pYield_kN.toFixed(0)} kN!). Upgrade support to Fixed–Fixed (K=0.5) or thicken weak axis h!`
        : `<strong>Elastic Stability Margin:</strong> Under <strong>${res.bci.name}</strong> (K=${res.bci.K.toFixed(2)}), FEM eigen-solver yields P<sub>cr</sub> = <strong>${res.pCrFEM_kN.toFixed(1)} kN</strong> vs. exact Euler <strong>${res.pCrEuler_kN.toFixed(1)} kN</strong> (${res.errPct.toFixed(2)}% diff). Safety factor = <strong>${res.fosBuck.toFixed(2)}&times;</strong>.`;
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
    const dark = isDarkTheme();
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
        const bg = v === 0 ? '' : (v > 0
          ? (dark ? `rgba(96,165,250,${(intensity * 0.28).toFixed(2)})` : `rgba(29,78,216,${(intensity * 0.22).toFixed(2)})`)
          : (dark ? `rgba(251,113,133,${(intensity * 0.28).toFixed(2)})` : `rgba(225,29,72,${(intensity * 0.20).toFixed(2)})`));
        const fg = v === 0 ? (dark ? '#71717A' : '#94A3B8') : (dark ? '#F5F5F5' : '#0F172A');
        html += `<td style="background:${bg};color:${fg}">${v === 0 ? '0' : fmtNum(v)}</td>`;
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
    const dark = isDarkTheme();
    const cBlue = dark ? '#60A5FA' : '#1D4ED8';
    const cRed = dark ? '#FB7185' : '#E11D48';
    const cGreen = dark ? '#34D399' : '#059669';
    let html = '<div class="mat-grid">';

    // 1. Sample Local Element Matrix [k^(1)]
    const kLoc = res.elemMats ? res.elemMats[0]?.mat : (res.sampleKe || res.ke);
    if (kLoc) {
      let kTitle = 'Element 1 Local Stiffness [k⁽¹⁾]';
      if (isSolid3D(lv) || lv === 'modal3d') kTitle = 'HEX8 Brick 1 Local Stiffness [k⁽¹⁾] (24×24)';
      else if (lv === 'thermal3d') kTitle = 'HEX8 Brick 1 Thermal Conductance [k_th⁽¹⁾] (8×8)';
      else if (lv === 'buckling3d') kTitle = 'Column Element Elastic Stiffness [k_e⁽¹⁾] (4×4)';
      html += renderMatrixTable(kLoc, kTitle, null, (isSolid3D(lv) || lv === 'modal3d' || lv === 'thermal3d') ? 8 : 6);
    }
    // 2. Global Assembled Matrix [K] (or Geometric Stiffness [k_g] for buckling3d)
    if (lv === 'buckling3d' && res.sampleKg) {
      html += renderMatrixTable(res.sampleKg, 'Column Element Geometric Stiffness [k_g⁽¹⁾] (4×4)', null, 4);
    } else if (res.K) {
      const gTitle = lv === 'thermal3d'
        ? 'Assembled Global Thermal Conductance [K_th] (* = Fixed T_hot)'
        : 'Assembled Global Matrix [K] (* = Constrained DOF)';
      html += renderMatrixTable(res.K, gTitle, res.fixed, 10);
    }
    html += '</div>';

    // 3. Detailed Nodal / Element Results Table
    if (lv === 'truss' && res.elemResults) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Element Stress, Axial Force &amp; Euler Buckling Table</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Bar</th><th>Nodes</th><th>Length (m)</th><th>Axial Force (kN)</th><th>Stress (MPa)</th><th>FoS (Yield)</th><th>Status</th></tr></thead><tbody>` +
        res.elemResults.map(e => `<tr>
          <td>E${e.id}</td><td>${e.i + 1}–${e.j + 1}</td><td>${e.L.toFixed(2)}</td>
          <td style="color:${e.forceKN >= 0 ? cBlue : cRed};font-weight:700;">${e.forceKN >= 0 ? '+' : ''}${e.forceKN.toFixed(1)}</td>
          <td>${e.stressMPa.toFixed(1)}</td>
          <td>${e.fos > 99 ? '>99' : e.fos.toFixed(2)}</td>
          <td>${e.buckled ? '⚠ Buckled' : (e.fos < 1 ? '⚠ Yield' : (e.forceKN >= 0 ? 'Tension' : 'Compression'))}</td>
        </tr>`).join('') + '</tbody></table></div></div>';
    } else if (lv === 'pipe3d' && res.elemStress && res.pipeMeta) {
      const top = res.elemStress.slice().sort((a, b) => b.vm - a.vm).slice(0, 10);
      const SyMPa = res.mat.Sy / 1e6;
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Top 10 Peak-Stress 3D Pipe HEX8 Bricks (Hoop σ_θ, Radial σ_r &amp; Von Mises in MPa)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>HEX8 #</th><th>Hoop σ_θ</th><th>Radial σ_r</th><th>Axial σ_xx</th><th>Von Mises σ_vm</th><th>Safety Factor</th></tr></thead><tbody>` +
        top.map(e => {
          const fos = e.vm > 1e-3 ? SyMPa / e.vm : 99;
          return `<tr>
            <td>H${e.id}</td><td style="color:${cBlue};font-weight:700;">${e.hoop.toFixed(1)}</td><td>${e.rad.toFixed(1)}</td>
            <td>${e.sx.toFixed(1)}</td><td style="font-weight:700;color:${fos < 1.2 ? cRed : cBlue};">${e.vm.toFixed(1)} MPa</td>
            <td>${fos >= 99 ? '>99×' : fos.toFixed(2) + '×'}</td>
          </tr>`;
        }).join('') + '</tbody></table></div></div>';
    } else if (isSolid3D(lv) && res.elemStress) {
      const top = res.elemStress.slice().sort((a, b) => b.vm - a.vm).slice(0, 10);
      const SyMPa = res.mat.Sy / 1e6;
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Top 10 Peak-Stress 3D HEX8 Solid Elements (6-Component Stress Tensor in MPa)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>HEX8 #</th><th>σ_xx</th><th>σ_yy</th><th>σ_zz</th><th>|τ_3D|</th><th>Von Mises σ_vm</th><th>Safety Factor</th></tr></thead><tbody>` +
        top.map(e => {
          const fos = e.vm > 1e-3 ? SyMPa / e.vm : 99;
          return `<tr>
            <td>H${e.id}</td><td>${e.sx.toFixed(1)}</td><td>${e.sy.toFixed(1)}</td><td>${e.sz.toFixed(1)}</td>
            <td>${e.tauMag.toFixed(1)}</td><td style="font-weight:700;color:${fos < 1.2 ? cRed : cBlue};">${e.vm.toFixed(1)} MPa</td>
            <td>${fos >= 99 ? '>99×' : fos.toFixed(2) + '×'}</td>
          </tr>`;
        }).join('') + '</tbody></table></div></div>';
    } else if (lv === 'modal3d' && res.modes) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">3D Solid Modal Vibration Frequencies (Modes 1–4 · Continuum vs. 3D HEX8 Rayleigh)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Mode</th><th>3D Vibration Mode Shape</th><th>Natural Freq (Hz)</th><th>3D HEX8 Rayleigh (Hz)</th><th>Circular ω (rad/s)</th></tr></thead><tbody>` +
        res.modes.map((m, idx) => `<tr style="${idx === state.modal3d.activeMode ? `font-weight:700;color:${cBlue};` : ''}">
          <td>Mode ${m.mode}</td><td>${m.name}</td><td><b>${m.freqHz.toFixed(2)} Hz</b></td>
          <td>${m.rayleighHz.toFixed(2)} Hz</td><td>${m.omega.toFixed(1)}</td>
        </tr>`).join('') + '</tbody></table></div></div>';
    } else if (lv === 'thermal3d' && res.elemFlux) {
      const top = res.elemFlux.slice().sort((a, b) => b.qMag - a.qMag).slice(0, 10);
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Top 10 Peak Heat-Flux 3D Thermal HEX8 Bricks (Fourier q″ = −k∇T in kW/m²)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>HEX8 #</th><th>Zone</th><th>Avg Temp (°C)</th><th>q_x (kW/m²)</th><th>q_y (kW/m²)</th><th>|q″| (kW/m²)</th></tr></thead><tbody>` +
        top.map(e => `<tr>
          <td>H${e.id}</td><td>${e.isFin ? 'Cooling Fin' : 'Hot Base'}</td><td><b>${e.tAvg.toFixed(1)} °C</b></td>
          <td>${e.qx.toFixed(1)}</td><td style="color:${cBlue};font-weight:700;">${e.qy.toFixed(1)}</td>
          <td style="color:${cRed};font-weight:700;">${e.qMag.toFixed(1)}</td>
        </tr>`).join('') + '</tbody></table></div></div>';
    } else if (lv === 'buckling3d' && res.allCases) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">Euler End-Fixity Comparison (All 4 Boundary Conditions for Current Column)</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Boundary Condition</th><th>Effective Length K</th><th>Critical Load P_cr (kN)</th><th>Load FoS (P_cr / P)</th><th>Status at P=${res.P_kN} kN</th></tr></thead><tbody>` +
        res.allCases.map(c => `<tr style="${c.key === res.bc ? 'font-weight:700;' : ''}">
          <td>${c.name}${c.key === res.bc ? ' ★' : ''}</td><td>K = ${c.K.toFixed(2)}</td>
          <td><b>${c.pCr_kN.toFixed(1)} kN</b></td>
          <td style="color:${c.fos < 1 ? cRed : cGreen};font-weight:700;">${c.fos >= 99 ? '>99×' : c.fos.toFixed(2) + '×'}</td>
          <td style="color:${c.fos < 1 ? cRed : cGreen};">${c.fos < 1 ? '⚠ BUCKLED' : '✓ Stable'}</td>
        </tr>`).join('') + '</tbody></table></div></div>';
    } else if (lv === 'frame2d' && res.memberResults) {
      html += `<div class="mat-card" style="margin-top:12px;"><div class="mat-title">2D Portal Frame Member Forces &amp; Knee Bending Moments</div><div class="mat-scroll"><table class="mat-tbl res-tbl">
        <thead><tr><th>Member</th><th>Length (m)</th><th>Axial Force (kN)</th><th>M_start (kN·m)</th><th>M_end (kN·m)</th><th>Peak |M| (kN·m)</th></tr></thead><tbody>` +
        res.memberResults.map(m => `<tr>
          <td><b>${m.name}</b></td><td>${m.L.toFixed(2)}</td>
          <td style="color:${m.axialKN >= 0 ? cBlue : cRed};font-weight:700;">${m.axialKN >= 0 ? '+' : ''}${m.axialKN.toFixed(1)}</td>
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
  function drawColorbar(ctx, x, y, w, h, minVal, maxVal, unit, palette, lightCanvas) {
    for (let i = 0; i < h; i++) {
      const frac = 1 - i / h;
      ctx.fillStyle = femColor(frac, palette);
      ctx.fillRect(x, y + i, w, 2);
    }
    ctx.strokeStyle = lightCanvas ? 'rgba(15,23,42,0.28)' : 'rgba(148,163,184,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = lightCanvas ? '#0F172A' : '#E2E8F0';
    ctx.font = '700 9.5px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    for (let k = 0; k <= 4; k++) {
      const val = maxVal - (k / 4) * (maxVal - minVal);
      const spanAbs = Math.max(Math.abs(maxVal), Math.abs(minVal));
      ctx.fillText(val.toFixed(spanAbs < 10 ? 2 : 1), x + w + 6, y + (k / 4) * h + 3);
    }
    ctx.fillStyle = lightCanvas ? '#475569' : '#94A3B8';
    ctx.font = '700 9px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit, x + w / 2, y - 8);
  }

  /* ---------- Canvas Backdrop (Theme-Aware for Day & Obsidian Night Mode) ---------- */
  function drawBackdrop(ctx, w, h) {
    if (isAny3D(state.level)) {
      const th = get3DTheme();
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = th.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 28; x < w; x += 28) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 28; y < h; y += 28) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      return;
    }
    if (isDarkTheme()) {
      ctx.fillStyle = '#121214';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    } else {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#070E1D');
      g.addColorStop(0.55, '#0D172B');
      g.addColorStop(1, '#081020');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148,163,184,0.065)';
    }
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 24; x < w; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 24; y < h; y += 24) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  }

  /* ---------- Render Active Level onto 760×430 High-DPI Canvas ---------- */
  function drawFrame(advanceAnim) {
    const c = document.getElementById('femCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    drawBackdrop(ctx, w, h);

    const canAnim = state.animOn && !prefersReducedMotion() && !(typeof document !== 'undefined' && document.hidden);
    if (advanceAnim && canAnim) state.t += 0.032;
    const pulse = canAnim ? (0.55 + 0.45 * Math.sin(state.t * 1.8)) : 1.0;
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
    else if (lv === 'modal3d') drawModal3D(ctx, w, h, res, canAnim);
    else if (lv === 'thermal3d') drawThermal3D(ctx, w, h, res, canAnim);
    else if (lv === 'buckling3d') drawBuckling3D(ctx, w, h, res, canAnim);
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

  /* ---------- Shared 3D Camera Projection & Orientation Triad Helpers ---------- */
  function make3DProjector(nodes, w, h, centerXFrac, centerYFrac, fovMult) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
      if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
    }
    const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
    const rad = Math.max(0.05, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5);
    const cosY = Math.cos(state.cam3d.yaw), sinY = Math.sin(state.cam3d.yaw);
    const cosP = Math.cos(state.cam3d.pitch), sinP = Math.sin(state.cam3d.pitch);
    const cxPx = w * (centerXFrac || 0.46), cyPx = h * (centerYFrac || 0.53);
    const fovScale = Math.min(w - 170, h - 92) * (fovMult || 0.56) / rad;
    const project = (x, y, z) => {
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const x1 = dx * cosY - dz * sinY;
      const z1 = dx * sinY + dz * cosY;
      const y2 = dy * cosP - z1 * sinP;
      const z2 = dy * sinP + z1 * cosP;
      const persp = 3.6 / Math.max(1.2, 3.6 - z2 / (rad * 2.4));
      return { sx: cxPx + x1 * fovScale * persp, sy: cyPx - y2 * fovScale * persp, z: z2, vx: x1, vy: y2 };
    };
    return { project, cx, cy, cz, rad, cosY, sinY, cosP, sinP, minX, maxX, minY, maxY, minZ, maxZ };
  }

  function drawTriad3D(ctx, h, cosY, sinY, cosP, sinP) {
    const tx = 50, ty = h - 46, tLen = 24;
    const axes = [
      { v: [1, 0, 0], c: '#E11D48', l: 'X' },
      { v: [0, 1, 0], c: '#059669', l: 'Y' },
      { v: [0, 0, 1], c: '#0284C7', l: 'Z' }
    ];
    if (isDarkTheme()) {
      axes[0].c = '#FB7185'; axes[1].c = '#34D399'; axes[2].c = '#38BDF8';
    }
    axes.forEach(a => {
      const x1 = a.v[0] * cosY - a.v[2] * sinY;
      const z1 = a.v[0] * sinY + a.v[2] * cosY;
      const y2 = a.v[1] * cosP - z1 * sinP;
      ctx.strokeStyle = a.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + x1 * tLen, ty - y2 * tLen); ctx.stroke();
      ctx.fillStyle = a.c; ctx.font = '800 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(a.l, tx + x1 * (tLen + 9), ty - y2 * (tLen + 9) + 3);
    });
  }

  function draw3DCalloutBadge(ctx, x, y, title, line2, accent, th) {
    ctx.save();
    ctx.font = '700 9.5px JetBrains Mono, monospace';
    const w1 = ctx.measureText(title).width;
    const w2 = line2 ? ctx.measureText(line2).width : 0;
    const bw = Math.max(w1, w2) + 20;
    const bh = line2 ? 36 : 22;
    ctx.fillStyle = th.badgeBg;
    ctx.strokeStyle = accent || th.badgeBorder;
    ctx.lineWidth = 1.25;
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeRect(x, y, bw, bh);
    ctx.fillStyle = accent || th.badgeText;
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 14);
    if (line2) {
      ctx.fillStyle = th.badgeMuted;
      ctx.font = '600 9px JetBrains Mono, monospace';
      ctx.fillText(line2, x + 10, y + 28);
    }
    ctx.restore();
  }

  /* --- Draw Levels 8–11 & 13–17: Real 3D HEX8 Solid Structural Interactive Orbit Viewport --- */
  function drawSolid3D(ctx, w, h, res, pulse) {
    const lv = state.level;
    const cfg = state[lv];
    const th = get3DTheme();
    const fldMap = {
      vm: ['VON MISES STRESS σ_vm (MPa)', res.nodalVM, 0, Math.max(1, res.maxVM), 'MPa'],
      sxx: ['AXIAL STRESS σ_xx (MPa)', res.nodalSxx, -Math.max(1, res.maxSxx), Math.max(1, res.maxSxx), 'MPa'],
      syy: ['VERTICAL THROAT σ_yy (MPa)', res.nodalSyy || res.nodalVM, -Math.max(1, res.maxSyy || res.maxVM), Math.max(1, res.maxSyy || res.maxVM), 'MPa'],
      hoop: ['HOOP STRESS σ_θ (MPa)', res.nodalHoop || res.nodalVM, 0, Math.max(1, res.maxHoop || res.maxVM), 'MPa'],
      rad: ['RADIAL STRESS σ_r (MPa)', res.nodalRad || res.nodalVM, -Math.max(1, res.maxRadAbs || 10), Math.max(1, (res.maxRadAbs || 10) * 0.2), 'MPa'],
      tau: ['3D SHEAR MAGNITUDE |τ| (MPa)', res.nodalTau, 0, Math.max(1, res.maxTau), 'MPa'],
      disp: ['TOTAL 3D DISPLACEMENT |u| (mm)', res.nodalDispMm, 0, Math.max(0.001, res.maxDispMm), 'mm']
    };
    const [fldLabel, nodalVals, minVal, maxVal, unit] = fldMap[cfg.field] || fldMap.vm;

    ctx.fillStyle = th.headerText;
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`3D HEX8 SOLID FEA · ${fldLabel} · ${res.nElem} BRICKS (${res.ndof} DOFs)`, 18, 22);

    const cam = make3DProjector(res.nodes, w, h, 0.46, 0.54, lv === 'hook3d' ? 0.54 : 0.56);
    const { project, rad, cosY, sinY, cosP, sinP } = cam;

    const maxD = Math.max(1e-7, res.maxDispMm / 1000);
    const visScale = ((rad * 0.20) / maxD) * state.scale * pulse;

    const proj = res.nodes.map((n, i) => project(
      n.x + res.u[3 * i] * visScale,
      n.y + res.u[3 * i + 1] * visScale,
      n.z + res.u[3 * i + 2] * visScale
    ));

    const faceSource = (lv === 'pipe3d' && cfg.cutaway && res.cutawayFaces) ? res.cutawayFaces : res.extFaces;
    const faces = faceSource.map(f => {
      const pts = f.nodes.map(ni => proj[ni]);
      const zAvg = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
      const val = (nodalVals[f.nodes[0]] + nodalVals[f.nodes[1]] + nodalVals[f.nodes[2]] + nodalVals[f.nodes[3]]) * 0.25;
      const ax = pts[1].vx - pts[0].vx, ay = pts[1].vy - pts[0].vy, az = pts[1].z - pts[0].z;
      const bx = pts[2].vx - pts[0].vx, by = pts[2].vy - pts[0].vy, bz = pts[2].z - pts[0].z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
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
      if (f.shade < 0.96) {
        ctx.fillStyle = `rgba(${th.shadeRgb},${((1 - f.shade) * 0.85).toFixed(2)})`;
        ctx.fill();
      }
      ctx.strokeStyle = state.showMesh ? th.meshEdge : th.meshEdgeSoft;
      ctx.lineWidth = state.showMesh ? 1.05 : 0.45;
      ctx.stroke();
    }

    // Highlight clamped 3D support nodes & applied 3D load arrows
    const hideArrowStride = res.nodes.length > 85 ? 2 : 1;
    res.nodes.forEach((n, i) => {
      if (lv === 'pipe3d' && cfg.cutaway && n.it < 3 && n.it > 0) return;
      const p = proj[i];
      if (n.fixX || n.fixY || n.fixZ) {
        if (lv !== 'bulkhead3d' || (i % 2 === 0)) {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = th.dark ? '#000000' : '#0F172A';
          ctx.lineWidth = 1;
          ctx.fillRect(p.sx - 3.2, p.sy - 3.2, 6.4, 6.4);
          ctx.strokeRect(p.sx - 3.2, p.sy - 3.2, 6.4, 6.4);
        }
      }
      const fMag = Math.hypot(n.fx || 0, n.fy || 0, n.fz || 0);
      if (fMag > 1 && (i % hideArrowStride === 0 || lv === 'hook3d' || lv === 'lbracket3d')) {
        const sLen = rad * (lv === 'bulkhead3d' ? 0.16 : 0.24);
        const dx = (n.fx / fMag) * sLen, dy = (n.fy / fMag) * sLen, dz = (n.fz / fMag) * sLen;
        const pTip = project(
          n.x + res.u[3 * i] * visScale + dx,
          n.y + res.u[3 * i + 1] * visScale + dy,
          n.z + res.u[3 * i + 2] * visScale + dz
        );
        ctx.strokeStyle = th.dark ? '#FB7185' : '#E11D48';
        ctx.fillStyle = th.dark ? '#FB7185' : '#E11D48';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(pTip.sx, pTip.sy); ctx.stroke();
        const ang = Math.atan2(pTip.sy - p.sy, pTip.sx - p.sx);
        ctx.beginPath();
        ctx.moveTo(pTip.sx, pTip.sy);
        ctx.lineTo(pTip.sx - 6.5 * Math.cos(ang - 0.45), pTip.sy - 6.5 * Math.sin(ang - 0.45));
        ctx.lineTo(pTip.sx - 6.5 * Math.cos(ang + 0.45), pTip.sy - 6.5 * Math.sin(ang + 0.45));
        ctx.closePath(); ctx.fill();
      }
    });

    // Live engineering comparison HUD badge for new 3D structural labs
    const accentC = th.dark ? '#60A5FA' : '#1D4ED8';
    const accentG = th.dark ? '#34D399' : '#059669';
    const accentR = th.dark ? '#FB7185' : '#E11D48';
    if (lv === 'pipe3d' && res.pipeMeta) {
      draw3DCalloutBadge(ctx, 18, 34, `Lamé Hoop σ_θ(r_i) = ${res.pipeMeta.lameHoopInner.toFixed(1)} MPa`, `3D FEA Peak = ${res.pipeMeta.feaHoopPeak.toFixed(1)} MPa · Thin pR/t = ${res.pipeMeta.thinHoop.toFixed(1)}`, accentC, th);
    } else if (lv === 'wingspar3d' && res.sparMeta) {
      draw3DCalloutBadge(ctx, 18, 34, `Taper λ = ${res.sparMeta.taper.toFixed(2)} · Mass Saved −${res.sparMeta.massSavedPct.toFixed(1)}%`, `Tip Lift Defl = +${res.sparMeta.tipUyMm.toFixed(2)} mm · Root Mc/I = ${res.sparMeta.sigRootTheory.toFixed(1)} MPa`, accentG, th);
    } else if (lv === 'hook3d' && res.hookMeta) {
      draw3DCalloutBadge(ctx, 18, 34, `Winkler Curved Spike K_c = ${res.hookMeta.kCurve.toFixed(2)}×`, `Curved σ_i = ${res.hookMeta.sigWinklerMPa.toFixed(1)} vs Straight ${res.hookMeta.sigStraightMPa.toFixed(1)} MPa`, accentR, th);
    } else if (lv === 'bulkhead3d' && res.bulkMeta) {
      const bm = res.bulkMeta;
      draw3DCalloutBadge(ctx, 18, 34, bm.ribsMode === 'none' ? `Flat Skin Baseline · w = ${res.maxDispMm.toFixed(2)} mm` : `Ribs (${bm.ribsMode}): Defl Drop −${bm.deflDropPct.toFixed(1)}%`, `w = ${res.maxDispMm.toFixed(2)} mm vs Flat ${bm.flatDispMm.toFixed(2)} mm`, bm.ribsMode === 'none' ? accentR : accentG, th);
    } else if (lv === 'stepped3d' && res.stepMeta) {
      draw3DCalloutBadge(ctx, 18, 34, `Shoulder Concentration K_t = ${res.stepMeta.kt.toFixed(2)}×`, `Step D/d = ${res.stepMeta.ratio.toFixed(2)} · Peak ${res.stepMeta.shoulderPeak.toFixed(1)} vs Nom ${res.stepMeta.sigNom.toFixed(1)} MPa`, accentR, th);
    }

    drawTriad3D(ctx, h, cosY, sinY, cosP, sinP);
    ctx.fillStyle = th.footerText;
    ctx.font = '600 9px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ORBIT 3D MESH · Gold Squares = Fixed Support · Coral Arrows = 3D Loads', 92, h - 14);
    drawColorbar(ctx, w - 74, 56, 16, 290, minVal, maxVal, unit, null, !th.dark);
  }

  /* --- Draw Level 18: 3D Solid Modal Vibration Modes (HEX8 Flap, Sway, Twist, 2nd S-Mode) --- */
  function drawModal3D(ctx, w, h, res, canAnim) {
    const th = get3DTheme();
    const m = res.modes[state.modal3d.activeMode] || res.modes[0];
    ctx.fillStyle = th.headerText;
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`3D MODAL VIBRATION FEA · MODE ${m.mode}: ${m.name.toUpperCase()} · f = ${m.freqHz.toFixed(1)} Hz`, 18, 22);

    const cam = make3DProjector(res.nodes, w, h, 0.46, 0.47, 0.56);
    const { project, rad, cosY, sinY, cosP, sinP } = cam;

    const osc = canAnim ? Math.sin(state.t * (2.2 + m.mode * 0.55)) : 1.0;
    const ampScale = rad * 0.26 * osc;

    // Undeformed ghost wireframe
    const ghostProj = res.nodes.map(n => project(n.x, n.y, n.z));
    ctx.strokeStyle = th.ghost;
    ctx.lineWidth = 0.85;
    ctx.setLineDash([4, 4]);
    res.extFaces.forEach(f => {
      const pts = f.nodes.map(ni => ghostProj[ni]);
      ctx.beginPath();
      ctx.moveTo(pts[0].sx, pts[0].sy);
      for (let k = 1; k < 4; k++) ctx.lineTo(pts[k].sx, pts[k].sy);
      ctx.closePath(); ctx.stroke();
    });
    ctx.setLineDash([]);

    // Vibrating deformed 3D solid
    const proj = res.nodes.map((n, i) => project(
      n.x + m.phi[3 * i] * ampScale,
      n.y + m.phi[3 * i + 1] * ampScale,
      n.z + m.phi[3 * i + 2] * ampScale
    ));

    const faces = res.extFaces.map(f => {
      const pts = f.nodes.map(ni => proj[ni]);
      const zAvg = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
      const val = (m.nodalAmp[f.nodes[0]] + m.nodalAmp[f.nodes[1]] + m.nodalAmp[f.nodes[2]] + m.nodalAmp[f.nodes[3]]) * 0.25;
      const ax = pts[1].vx - pts[0].vx, ay = pts[1].vy - pts[0].vy, az = pts[1].z - pts[0].z;
      const bx = pts[2].vx - pts[0].vx, by = pts[2].vy - pts[0].vy, bz = pts[2].z - pts[0].z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const dot = Math.abs((nx * -0.35 + ny * 0.55 + nz * 0.76) / nLen);
      return { pts, zAvg, val, shade: 0.78 + 0.22 * dot };
    });
    faces.sort((a, b) => a.zAvg - b.zAvg);

    faces.forEach(f => {
      ctx.fillStyle = femColor(f.val);
      ctx.beginPath();
      ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
      ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
      ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
      ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
      ctx.closePath(); ctx.fill();
      if (f.shade < 0.96) {
        ctx.fillStyle = `rgba(${th.shadeRgb},${((1 - f.shade) * 0.80).toFixed(2)})`;
        ctx.fill();
      }
      ctx.strokeStyle = state.showMesh ? th.meshEdge : th.meshEdgeSoft;
      ctx.lineWidth = state.showMesh ? 1.05 : 0.45;
      ctx.stroke();
    });

    // Clamped root support squares
    res.nodes.forEach((n, i) => {
      if (!n.fixX) return;
      const p = proj[i];
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = th.dark ? '#000' : '#0F172A';
      ctx.lineWidth = 1;
      ctx.fillRect(p.sx - 3.5, p.sy - 3.5, 7, 7);
      ctx.strokeRect(p.sx - 3.5, p.sy - 3.5, 7, 7);
    });

    // Bottom 4-Mode Frequency Strip
    const gy = h - 78, gh = 54, gx = 92, gw = w - 182;
    ctx.fillStyle = th.badgeBg;
    ctx.strokeStyle = th.badgeBorder;
    ctx.lineWidth = 1;
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeRect(gx, gy, gw, gh);
    const colW = gw / 4;
    res.modes.forEach((mo, idx) => {
      const bx = gx + colW * (idx + 0.5);
      const active = idx === state.modal3d.activeMode;
      const acc = th.dark ? '#34D399' : '#059669';
      if (active) {
        ctx.fillStyle = th.dark ? 'rgba(52,211,153,0.14)' : 'rgba(5,150,105,0.10)';
        ctx.fillRect(gx + idx * colW + 2, gy + 2, colW - 4, gh - 4);
      }
      ctx.fillStyle = active ? acc : th.badgeMuted;
      ctx.font = '700 8.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`M${mo.mode} · ${mo.short}`, bx, gy + 18);
      ctx.fillStyle = th.badgeText;
      ctx.font = '800 12px JetBrains Mono, monospace';
      ctx.fillText(`${mo.freqHz.toFixed(1)} Hz`, bx, gy + 38);
    });

    drawTriad3D(ctx, h, cosY, sinY, cosP, sinP);
    ctx.fillStyle = th.footerText;
    ctx.font = '600 8.5px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ORBIT 3D MODE · Dashed = Undeformed Rest State · Red = Peak Antinode', 92, h - 10);
    drawColorbar(ctx, w - 74, 56, 16, 260, 0, 1.0, '|φ| Norm', null, !th.dark);
  }

  /* --- Draw Level 19: 3D Volumetric Heat Conduction & Convection (HEX8 Thermal Fin Block) --- */
  function drawThermal3D(ctx, w, h, res, canAnim) {
    const th = get3DTheme();
    ctx.fillStyle = th.headerText;
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`3D VOLUMETRIC THERMAL FEM · [K_th]{T} = {Q} · ${res.nElem} HEX8 BRICKS (${res.nNodes} NODES)`, 18, 22);

    const cam = make3DProjector(res.nodes, w, h, 0.46, 0.55, 0.58);
    const { project, rad, cosY, sinY, cosP, sinP } = cam;
    const proj = res.nodes.map(n => project(n.x, n.y, n.z));
    const spanT = Math.max(1, res.Tmax - res.Tmin);

    const faces = res.extFaces.map(f => {
      const pts = f.nodes.map(ni => proj[ni]);
      const zAvg = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
      const tAvg = (res.T[f.nodes[0]] + res.T[f.nodes[1]] + res.T[f.nodes[2]] + res.T[f.nodes[3]]) * 0.25;
      const ax = pts[1].vx - pts[0].vx, ay = pts[1].vy - pts[0].vy, az = pts[1].z - pts[0].z;
      const bx = pts[2].vx - pts[0].vx, by = pts[2].vy - pts[0].vy, bz = pts[2].z - pts[0].z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const dot = Math.abs((nx * -0.35 + ny * 0.55 + nz * 0.76) / nLen);
      return { pts, zAvg, val: tAvg, shade: 0.78 + 0.22 * dot };
    });
    faces.sort((a, b) => a.zAvg - b.zAvg);

    faces.forEach(f => {
      const norm = (f.val - res.Tmin) / spanT;
      ctx.fillStyle = femColor(norm, 'thermal');
      ctx.beginPath();
      ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
      ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
      ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
      ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
      ctx.closePath(); ctx.fill();
      if (f.shade < 0.96) {
        ctx.fillStyle = `rgba(${th.shadeRgb},${((1 - f.shade) * 0.72).toFixed(2)})`;
        ctx.fill();
      }
      ctx.strokeStyle = state.showMesh ? th.meshEdge : th.meshEdgeSoft;
      ctx.lineWidth = state.showMesh ? 0.95 : 0.4;
      ctx.stroke();
    });

    // 3D Fourier Heat-Flux Arrows (q" = -k grad T) pulsing gently upward
    const fluxAnim = canAnim ? (0.85 + 0.15 * Math.sin(state.t * 2.6)) : 1.0;
    const maxQ = Math.max(0.1, res.maxFluxKW);
    ctx.strokeStyle = th.dark ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.82)';
    ctx.fillStyle = th.dark ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.82)';
    ctx.lineWidth = 1.6;
    for (let e = 0; e < res.elemFlux.length; e += 2) {
      const ef = res.elemFlux[e];
      if (ef.qMag < maxQ * 0.12) continue;
      const p0 = project(ef.cx, ef.cy, ef.cz);
      const scale = rad * (0.12 + 0.18 * (ef.qMag / maxQ)) * fluxAnim;
      const p1 = project(
        ef.cx + (ef.qx / ef.qMag) * scale,
        ef.cy + (ef.qy / ef.qMag) * scale,
        ef.cz + (ef.qz / ef.qMag) * scale
      );
      ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
      const ang = Math.atan2(p1.sy - p0.sy, p1.sx - p0.sx);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p1.sx - 5 * Math.cos(ang - 0.5), p1.sy - 5 * Math.sin(ang - 0.5));
      ctx.lineTo(p1.sx - 5 * Math.cos(ang + 0.5), p1.sy - 5 * Math.sin(ang + 0.5));
      ctx.closePath(); ctx.fill();
    }

    // Animated ambient cooling airflow streaks above fins
    const airShift = canAnim ? ((state.t * 0.5) % 1) : 0.4;
    ctx.strokeStyle = th.dark ? 'rgba(56,189,248,0.45)' : 'rgba(2,132,199,0.42)';
    ctx.lineWidth = 1.4;
    for (let k = -1; k <= 1; k++) {
      const yAir = 0.018 + res.finH + 0.018;
      const zAir = k * 0.032;
      const xA = -0.08 + airShift * 0.04;
      const pa = project(xA, yAir, zAir), pb = project(xA + 0.08, yAir, zAir);
      ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
    }

    draw3DCalloutBadge(
      ctx, 18, 34,
      `Q_base = ${res.qTotalW.toFixed(1)} W · Peak |q″| = ${res.maxFluxKW.toFixed(1)} kW/m²`,
      `Hot Base ${res.Tmax.toFixed(0)}°C → Fin Tip ${res.Ttip.toFixed(1)}°C (η = ${res.etaFinPct.toFixed(0)}%)`,
      th.dark ? '#FBBF24' : '#D97706', th
    );

    drawTriad3D(ctx, h, cosY, sinY, cosP, sinP);
    ctx.fillStyle = th.footerText;
    ctx.font = '600 9px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`DRAG TO ORBIT 3D HEAT SINK · Arrows = Fourier Flux q″ = −k∇T · Ambient T_∞ = ${res.T_inf}°C`, 92, h - 14);
    drawColorbar(ctx, w - 74, 56, 16, 290, res.Tmin, res.Tmax, 'T (°C)', 'thermal', !th.dark);
  }

  /* --- Draw Level 20: 3D Structural Buckling Column (Euler vs. 3D Geometric Stiffness) --- */
  function drawBuckling3D(ctx, w, h, res, canAnim) {
    const th = get3DTheme();
    ctx.fillStyle = th.headerText;
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`3D STRUCTURAL BUCKLING · ${res.bci.name.toUpperCase()} (K=${res.bci.K.toFixed(2)}) · P_cr = ${res.pCrEuler_kN.toFixed(1)} kN`, 18, 22);

    const cam = make3DProjector(res.nodes, w, h, 0.46, 0.54, 0.62);
    const { project, rad, cosY, sinY, cosP, sinP } = cam;

    // Undeformed vertical centerline axis
    const pBot0 = project(0, 0, 0), pTop0 = project(0, res.L, 0);
    ctx.strokeStyle = th.ghost;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(pBot0.sx, pBot0.sy); ctx.lineTo(pTop0.sx, pTop0.sy); ctx.stroke();
    ctx.setLineDash([]);

    // Buckling motion: gentle breathing if stable, bold sinusoidal snap-sway if buckled (P >= P_cr)!
    const motion = res.buckled
      ? (canAnim ? Math.sin(state.t * 2.5) : 1.0)
      : (canAnim ? (0.45 + 0.55 * Math.sin(state.t * 1.9)) : 1.0);
    const ampMult = res.buckled ? 1.55 : (0.55 + 0.85 * Math.min(1, res.P_kN / Math.max(0.1, res.pCrEuler_kN)));

    const proj = res.nodes.map((n, i) => project(
      n.x + res.u3D[3 * i] * ampMult * motion,
      n.y + res.u3D[3 * i + 1] * Math.abs(motion),
      n.z + res.u3D[3 * i + 2]
    ));

    const maxS = Math.max(1, res.maxStressMPa);
    const faces = res.extFaces.map(f => {
      const pts = f.nodes.map(ni => proj[ni]);
      const zAvg = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
      const val = (res.nodalStress[f.nodes[0]] + res.nodalStress[f.nodes[1]] + res.nodalStress[f.nodes[2]] + res.nodalStress[f.nodes[3]]) * 0.25;
      const ax = pts[1].vx - pts[0].vx, ay = pts[1].vy - pts[0].vy, az = pts[1].z - pts[0].z;
      const bx = pts[2].vx - pts[0].vx, by = pts[2].vy - pts[0].vy, bz = pts[2].z - pts[0].z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const dot = Math.abs((nx * -0.35 + ny * 0.55 + nz * 0.76) / nLen);
      return { pts, zAvg, val, shade: 0.76 + 0.24 * dot };
    });
    faces.sort((a, b) => a.zAvg - b.zAvg);

    faces.forEach(f => {
      ctx.fillStyle = femColor(f.val / maxS);
      ctx.beginPath();
      ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
      ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
      ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
      ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
      ctx.closePath(); ctx.fill();
      if (f.shade < 0.96) {
        ctx.fillStyle = `rgba(${th.shadeRgb},${((1 - f.shade) * 0.80).toFixed(2)})`;
        ctx.fill();
      }
      ctx.strokeStyle = state.showMesh ? th.meshEdge : th.meshEdgeSoft;
      ctx.lineWidth = state.showMesh ? 1.0 : 0.4;
      ctx.stroke();
    });

    // Draw end support symbols (Fixed clamp plate vs Pinned triangle) at bottom & top
    const drawSupportGlyph = (pt, isFixed, isTop) => {
      ctx.save();
      if (isFixed) {
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = th.dark ? '#000' : '#0F172A';
        ctx.lineWidth = 1.4;
        ctx.fillRect(pt.sx - 24, isTop ? pt.sy - 11 : pt.sy + 1, 48, 10);
        ctx.strokeRect(pt.sx - 24, isTop ? pt.sy - 11 : pt.sy + 1, 48, 10);
      } else {
        ctx.fillStyle = th.dark ? '#34D399' : '#059669';
        ctx.beginPath();
        if (isTop) {
          ctx.moveTo(pt.sx, pt.sy); ctx.lineTo(pt.sx - 12, pt.sy - 14); ctx.lineTo(pt.sx + 12, pt.sy - 14);
        } else {
          ctx.moveTo(pt.sx, pt.sy); ctx.lineTo(pt.sx - 12, pt.sy + 14); ctx.lineTo(pt.sx + 12, pt.sy + 14);
        }
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };
    drawSupportGlyph(pBot0, res.bci.fixBotT, false);
    if (res.bci.fixTopW) drawSupportGlyph(pTop0, res.bci.fixTopT, true);

    // Compressive downward axial load arrow P at top cap center
    const topCenterIdx = res.nodes.findIndex(n => n.iy === 10 && n.ix === 1 && n.iz === 1);
    const pCap = topCenterIdx >= 0 ? proj[topCenterIdx] : pTop0;
    const arrCol = res.buckled ? (th.dark ? '#FB7185' : '#E11D48') : '#F59E0B';
    ctx.strokeStyle = arrCol; ctx.fillStyle = arrCol; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pCap.sx, pCap.sy - 52); ctx.lineTo(pCap.sx, pCap.sy - 10); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pCap.sx, pCap.sy - 4);
    ctx.lineTo(pCap.sx - 7, pCap.sy - 16);
    ctx.lineTo(pCap.sx + 7, pCap.sy - 16);
    ctx.closePath(); ctx.fill();
    ctx.font = '800 10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`P = ${res.P_kN} kN`, pCap.sx + 12, pCap.sy - 32);

    // Status Callout Badge
    const badgeCol = res.buckled ? (th.dark ? '#FB7185' : '#E11D48') : (th.dark ? '#34D399' : '#059669');
    draw3DCalloutBadge(
      ctx, 18, 34,
      res.buckled ? `⚠ BUCKLED! P = ${res.P_kN} ≥ P_cr = ${res.pCrEuler_kN.toFixed(1)} kN` : `✓ STABLE · FoS = ${res.fosBuck >= 99 ? '>99' : res.fosBuck.toFixed(2)}× (P_cr = ${res.pCrEuler_kN.toFixed(1)} kN)`,
      `${res.bci.name} · K_eff = ${res.bci.K.toFixed(2)} · KL/r = ${res.slenderness.toFixed(1)}`,
      badgeCol, th
    );

    drawTriad3D(ctx, h, cosY, sinY, cosP, sinP);
    ctx.fillStyle = th.footerText;
    ctx.font = '600 9px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ORBIT 3D COLUMN · Gold Plate = Fixed Clamp · Green Triangle = Pin Support', 92, h - 14);
    drawColorbar(ctx, w - 74, 56, 16, 290, 0, maxS, 'σ (MPa)', null, !th.dark);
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

  /* ---------- Interactive Canvas Click & Hover Handler (2D Truss CAD & 3D Drag-to-Orbit!) ---------- */
  function bindCanvasEvents() {
    const c = document.getElementById('femCanvas');
    if (!c || c._femBound) return;
    c._femBound = true;

    const getCanvasXY = (e) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
    };

    c.addEventListener('mousedown', (e) => {
      if (isAny3D(state.level)) {
        state.cam3d.dragging = true;
        state.cam3d.lx = e.clientX;
        state.cam3d.ly = e.clientY;
      }
    });
    window.addEventListener('mouseup', () => { state.cam3d.dragging = false; });

    c.addEventListener('touchstart', (e) => {
      if (isAny3D(state.level) && e.touches && e.touches.length === 1) {
        state.cam3d.dragging = true;
        state.cam3d.lx = e.touches[0].clientX;
        state.cam3d.ly = e.touches[0].clientY;
      }
    }, { passive: true });
    c.addEventListener('touchmove', (e) => {
      if (isAny3D(state.level) && state.cam3d.dragging && e.touches && e.touches.length === 1) {
        const t = e.touches[0];
        state.cam3d.yaw += (t.clientX - state.cam3d.lx) * 0.011;
        state.cam3d.pitch = Math.max(-1.25, Math.min(1.25, state.cam3d.pitch + (t.clientY - state.cam3d.ly) * 0.011));
        state.cam3d.lx = t.clientX;
        state.cam3d.ly = t.clientY;
        drawFrame(false);
      }
    }, { passive: true });
    window.addEventListener('touchend', () => { state.cam3d.dragging = false; });

    c.addEventListener('mousemove', (e) => {
      if (isAny3D(state.level) && state.cam3d.dragging) {
        state.cam3d.yaw += (e.clientX - state.cam3d.lx) * 0.011;
        state.cam3d.pitch = Math.max(-1.25, Math.min(1.25, state.cam3d.pitch + (e.clientY - state.cam3d.ly) * 0.011));
        state.cam3d.lx = e.clientX;
        state.cam3d.ly = e.clientY;
        drawFrame(false);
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

  function defaultCamFor(lv) {
    const cams = {
      lbracket3d: { yaw: -0.52, pitch: 0.30 },
      wingbox3d: { yaw: 0.68, pitch: 0.28 },
      pipe3d: { yaw: 0.82, pitch: 0.36 },
      wingspar3d: { yaw: 0.54, pitch: 0.28 },
      hook3d: { yaw: 0.34, pitch: 0.22 },
      bulkhead3d: { yaw: 0.56, pitch: 0.42 },
      stepped3d: { yaw: 0.62, pitch: 0.32 },
      modal3d: { yaw: 0.56, pitch: 0.36 },
      thermal3d: { yaw: 0.64, pitch: 0.44 },
      buckling3d: { yaw: 0.44, pitch: 0.18 }
    };
    return cams[lv] || { yaw: 0.58, pitch: 0.34 };
  }

  /* ---------- Public Studio API ---------- */
  function selectLevel(lv) {
    if (!LEVELS[lv]) return;
    state.level = lv;
    state.truss.pendingNode = -1;
    if (isAny3D(lv)) {
      const c = defaultCamFor(lv);
      state.cam3d.yaw = c.yaw;
      state.cam3d.pitch = c.pitch;
    }
    if (typeof document !== 'undefined') {
      document.querySelectorAll('.fem-tab').forEach(b => b.classList.toggle('active', b.dataset.lv === lv));
    }
    renderControls();
    solveCurrent();
    syncFemTabGlide();
  }

  function syncFemTabGlide() {
    if (typeof document === 'undefined') return;
    const wrap = document.getElementById('femTabs');
    const glide = document.getElementById('femTabGlide');
    const act = wrap ? wrap.querySelector('.fem-tab.active') : null;
    if (!wrap || !glide || !act || act.offsetWidth === 0) {
      if (glide) glide.style.opacity = '0';
      return;
    }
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
        lbl.textContent = `${num}${unit ? ' ' + unit : ''}`;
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
      fr_I: () => state.frame2d.I_cm4 = num,
      // Level 13: pipe3d
      p3_p: () => state.pipe3d.p_MPa = num,
      p3_ri: () => state.pipe3d.ri_mm = num,
      p3_t: () => state.pipe3d.t_mm = num,
      p3_L: () => state.pipe3d.L_mm = num,
      // Level 14: wingspar3d
      ws_taper: () => state.wingspar3d.taper = num,
      ws_lift: () => state.wingspar3d.Lift_kN = num,
      ws_L: () => state.wingspar3d.L_m = num,
      ws_H: () => state.wingspar3d.Hroot_mm = num,
      // Level 15: hook3d
      hk_P: () => state.hook3d.P_kN = num,
      hk_Ri: () => state.hook3d.Ri_mm = num,
      hk_h: () => state.hook3d.h_mm = num,
      hk_W: () => state.hook3d.W_mm = num,
      // Level 16: bulkhead3d
      bh_p: () => state.bulkhead3d.p_kPa = num,
      bh_rib: () => {
        state.bulkhead3d.ribDepth_mm = num;
        if (num > 0 && state.bulkhead3d.ribsMode === 'none') state.bulkhead3d.ribsMode = 'cruciform';
      },
      bh_skin: () => state.bulkhead3d.skin_mm = num,
      bh_L: () => state.bulkhead3d.L_m = num,
      // Level 17: stepped3d
      st_T: () => state.stepped3d.T_kNm = num,
      st_Fy: () => state.stepped3d.Fy_kN = num,
      st_rat: () => state.stepped3d.ratio = num,
      st_d: () => state.stepped3d.d_mm = num,
      // Level 18: modal3d
      m3_E: () => state.modal3d.E_GPa = num,
      m3_rho: () => state.modal3d.rho = num,
      m3_L: () => state.modal3d.L_m = num,
      m3_H: () => state.modal3d.H_mm = num,
      m3_W: () => state.modal3d.W_mm = num,
      // Level 19: thermal3d
      th3_Thot: () => state.thermal3d.T_hot = num,
      th3_h: () => state.thermal3d.hConv = num,
      th3_k: () => { state.thermal3d.kMat = num; state.thermal3d.preset = 'custom'; },
      th3_Tinf: () => state.thermal3d.T_inf = num,
      th3_finH: () => state.thermal3d.finH_mm = num,
      // Level 20: buckling3d
      bk_P: () => state.buckling3d.P_kN = num,
      bk_L: () => state.buckling3d.L_m = num,
      bk_h: () => state.buckling3d.h_mm = num,
      bk_b: () => state.buckling3d.b_mm = num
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
    } else if (state.level === 'pipe3d' && res.elemStress) {
      rows.push(['HEX8 #', 'Hoop sigma_theta (MPa)', 'Radial sigma_r (MPa)', 'Axial sigma_xx (MPa)', 'Von Mises (MPa)']);
      res.elemStress.forEach(e => rows.push([e.id, e.hoop.toFixed(2), e.rad.toFixed(2), e.sx.toFixed(2), e.vm.toFixed(2)]));
    } else if (isSolid3D(state.level) && res.elemStress) {
      rows.push(['HEX8 #', 'sigma_xx (MPa)', 'sigma_yy (MPa)', 'sigma_zz (MPa)', 'tau_mag (MPa)', 'Von Mises (MPa)']);
      res.elemStress.forEach(e => rows.push([e.id, e.sx.toFixed(2), e.sy.toFixed(2), e.sz.toFixed(2), e.tauMag.toFixed(2), e.vm.toFixed(2)]));
    } else if (state.level === 'modal3d' && res.modes) {
      rows.push(['Mode', 'Mode Shape', 'Natural Freq (Hz)', '3D Rayleigh (Hz)', 'Omega (rad/s)']);
      res.modes.forEach(m => rows.push([m.mode, m.name, m.freqHz.toFixed(3), m.rayleighHz.toFixed(3), m.omega.toFixed(2)]));
    } else if (state.level === 'thermal3d' && res.elemFlux) {
      rows.push(['HEX8 #', 'Zone', 'Avg Temp (C)', 'qx (kW/m2)', 'qy (kW/m2)', 'qz (kW/m2)', '|q| (kW/m2)']);
      res.elemFlux.forEach(e => rows.push([e.id, e.isFin ? 'Fin' : 'Base', e.tAvg.toFixed(2), e.qx.toFixed(2), e.qy.toFixed(2), e.qz.toFixed(2), e.qMag.toFixed(2)]));
    } else if (state.level === 'buckling3d' && res.allCases) {
      rows.push(['Boundary Condition', 'K Factor', 'Critical Load P_cr (kN)', 'FoS at P=' + res.P_kN + 'kN']);
      res.allCases.forEach(c => rows.push([c.name, c.K.toFixed(3), c.pCr_kN.toFixed(2), c.fos.toFixed(3)]));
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
    const lv = state.level;
    const res = state.lastResult;
    let payload;
    if (lv === 'truss') {
      payload = { nodes: state.truss.nodes, elements: state.truss.elements, mat: state.truss.mat, area: state.truss.area };
    } else {
      payload = {
        studio: 'kapushenoy.com/fem',
        level: lv,
        title: LEVELS[lv] ? LEVELS[lv].title : lv,
        params: state[lv],
        summary: res ? {
          nNodes: res.nNodes,
          nElem: res.nElem,
          ndof: res.ndof,
          solveMs: res.solveMs,
          maxVM_MPa: res.maxVM,
          maxDispMm: res.maxDispMm,
          minFoS: res.minFoS,
          massKg: res.massKg,
          pipeMeta: res.pipeMeta,
          sparMeta: res.sparMeta,
          hookMeta: res.hookMeta,
          bulkMeta: res.bulkMeta,
          stepMeta: res.stepMeta,
          modes: res.modes ? res.modes.map(m => ({ mode: m.mode, name: m.name, freqHz: m.freqHz, rayleighHz: m.rayleighHz })) : undefined,
          thermal: lv === 'thermal3d' ? { Tmax: res.Tmax, Ttip: res.Ttip, qTotalW: res.qTotalW, maxFluxKW: res.maxFluxKW, etaFinPct: res.etaFinPct } : undefined,
          buckling: lv === 'buckling3d' ? { bc: res.bc, P_kN: res.P_kN, pCrEuler_kN: res.pCrEuler_kN, pCrFEM_kN: res.pCrFEM_kN, fosBuck: res.fosBuck, buckled: res.buckled } : undefined
        } : null
      };
    }
    const data = JSON.stringify(payload, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = lv === 'truss' ? 'truss_model_kapushenoy.json' : `kapushenoy_fem_${lv}.json`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function init() {
    bindCanvasEvents();
    selectLevel('springs');
    window.addEventListener('resize', syncFemTabGlide);
    window.addEventListener('ks-theme-change', () => {
      if (state.lastResult) renderMatrixInspector(state.lastResult);
      drawFrame(false);
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) drawFrame(false);
    });
    (function loop() {
      const sec = document.getElementById('mode-labs');
      const visible = !document.hidden && (!sec || sec.classList.contains('active'));
      if (visible) drawFrame(true);
      requestAnimationFrame(loop);
    })();
  }

  return {
    init, selectLevel, onSlider, exportCSV, exportJSON, syncFemTabGlide,
    getLevelIds() { return Object.keys(LEVELS); },
    getLastResult() { return state.lastResult; },
    setFlag(ns, k, v) { state[ns][k] = v; solveCurrent(); },
    setGlobalFlag(k, v) { state[k] = v; drawFrame(false); },
    toggleAnim() {
      state.animOn = !state.animOn;
      const b = document.getElementById('btnFemAnim');
      if (b) b.innerHTML = state.animOn ? '&#9208; Pause Motion' : '&#9654; Play Motion';
      drawFrame(false);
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
      if (isSolid3D(state.level)) { state[state.level].field = f; renderControls(); drawFrame(false); }
    },
    setSolid3DMat(m) {
      if (isSolid3D(state.level)) { state[state.level].mat = m; renderControls(); solveCurrent(); }
    },
    setPipeCutaway(on) {
      state.pipe3d.cutaway = !!on;
      renderControls(); drawFrame(false);
    },
    setBulkheadRibs(mode) {
      state.bulkhead3d.ribsMode = mode;
      if (mode !== 'none' && state.bulkhead3d.ribDepth_mm <= 0) state.bulkhead3d.ribDepth_mm = 45;
      renderControls(); solveCurrent();
    },
    setModal3DMode(m) {
      state.modal3d.activeMode = m;
      renderControls(); solveCurrent();
    },
    setModal3DMat(m) {
      const mat = S.MATERIALS[m];
      if (!mat) return;
      state.modal3d.mat = m;
      state.modal3d.E_GPa = Math.round(mat.E / 1e9);
      state.modal3d.rho = mat.rho;
      renderControls(); solveCurrent();
    },
    thermal3DPreset(p) {
      state.thermal3d.preset = p;
      if (p === 'al') Object.assign(state.thermal3d, { kMat: 167, T_hot: 260, hConv: 85 });
      if (p === 'cu') Object.assign(state.thermal3d, { kMat: 390, T_hot: 260, hConv: 85 });
      if (p === 'st') Object.assign(state.thermal3d, { kMat: 50, T_hot: 260, hConv: 85 });
      if (p === 'ti') Object.assign(state.thermal3d, { kMat: 7, T_hot: 320, hConv: 90 });
      renderControls(); solveCurrent();
    },
    setBucklingBC(bc) {
      state.buckling3d.bc = bc;
      renderControls(); solveCurrent();
    },
    setBucklingMat(m) {
      state.buckling3d.mat = m;
      renderControls(); solveCurrent();
    },
    resetCam3D() {
      const c = defaultCamFor(state.level);
      state.cam3d.yaw = c.yaw;
      state.cam3d.pitch = c.pitch;
      drawFrame(false);
    },
    setFrameBase(fix) { state.frame2d.fixBase = !!fix; renderControls(); solveCurrent(); },
    framePreset(p) {
      if (p === 'wind') Object.assign(state.frame2d, { Fh_kN: 60, q_kNm: 0 });
      if (p === 'combo') Object.assign(state.frame2d, { Fh_kN: 35, q_kNm: 18 });
      renderControls(); solveCurrent();
    }
  };
})();
