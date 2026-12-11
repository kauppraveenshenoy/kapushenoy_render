/* ============================================================================
 * kapushenoy.com/fem — Interactive 20-Element 0D/1D/2D/3D Finite Element Library
 * Features:
 *  - 20 Industry-Standard FEA Elements (0D, 1D, 2D, 3D, Special/Multi-Physics)
 *  - Color-coded Corner Nodes (Green) vs Extra Mid-Side / Center Nodes (Coral)
 *  - Gold Gauss Quadrature Points & Live Animated Curvature/Deformation Modes
 *  - Explains Importance of Every Element + Exact Impact of Extra Nodes & Modes!
 * ============================================================================ */

window.FEMElementGuide = (function () {
  'use strict';

  /* Helper: subdivide edge midpoints automatically for quadratic elements */
  function midPt(a, b) { return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]; }

  // Base corner coordinates
  const HEX_CORNERS = [
    [-0.76, -0.76, -0.76], [0.76, -0.76, -0.76], [0.76, 0.76, -0.76], [-0.76, 0.76, -0.76],
    [-0.76, -0.76,  0.76], [0.76, -0.76,  0.76], [0.76, 0.76,  0.76], [-0.76, 0.76,  0.76]
  ];
  const HEX_EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  const HEX_FACES = [
    [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
    [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]
  ];
  const HEX_MIDS = HEX_EDGES.map(([a, b]) => midPt(HEX_CORNERS[a], HEX_CORNERS[b]));
  const HEX_FACE_CENTERS = [
    [0, 0, -0.76], [0, 0, 0.76], [0, -0.76, 0], [0, 0.76, 0], [0.76, 0, 0], [-0.76, 0, 0]
  ];

  const TET_CORNERS = [
    [0, 1.05, 0], [-0.95, -0.62, 0.66], [0.95, -0.62, 0.66], [0, -0.62, -0.95]
  ];
  const TET_EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
  const TET_FACES = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]];
  const TET_MIDS = TET_EDGES.map(([a, b]) => midPt(TET_CORNERS[a], TET_CORNERS[b]));

  const QUAD_CORNERS = [[-0.95, -0.72, 0], [0.95, -0.72, 0], [0.95, 0.72, 0], [-0.95, 0.72, 0]];
  const QUAD_EDGES = [[0, 1], [1, 2], [2, 3], [3, 0]];
  const QUAD_MIDS = QUAD_EDGES.map(([a, b]) => midPt(QUAD_CORNERS[a], QUAD_CORNERS[b]));

  const TRI_CORNERS = [[-1.02, -0.75, 0], [1.02, -0.75, 0], [0, 0.96, 0]];
  const TRI_EDGES = [[0, 1], [1, 2], [2, 0]];
  const TRI_MIDS = TRI_EDGES.map(([a, b]) => midPt(TRI_CORNERS[a], TRI_CORNERS[b]));

  const WEDGE_CORNERS = [
    [-0.88, -0.68, -0.75], [0.88, -0.68, -0.75], [0, 0.85, -0.75],
    [-0.88, -0.68,  0.75], [0.88, -0.68,  0.75], [0, 0.85,  0.75]
  ];
  const WEDGE_EDGES = [
    [0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]
  ];
  const WEDGE_FACES = [
    [0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]
  ];

  const PYRAM_CORNERS = [
    [-0.88, -0.62, -0.88], [0.88, -0.62, -0.88], [0.88, -0.62, 0.88], [-0.88, -0.62, 0.88],
    [0, 1.02, 0]
  ];
  const PYRAM_EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]];
  const PYRAM_FACES = [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]];

  /* ---------- Complete 20-Element Finite Element Library ---------- */
  const ELEMENTS = {
    mass0d: {
      cat: '0d1d', short: '0D Point Mass', badge: '1 Node · MASS21',
      dim: '0D Concentrated Element', name: '0D Point Mass & Rotary Inertia (MASS21 · 1 Node)',
      nodesCount: 1, cornerCount: 1, dofsPerNode: '3 (Trans) or 6 (+Rot Inertia)', totalDofs: '3–6 DOFs',
      order: 'Discrete Lumped Mass', gauss: 'N/A (Lumped at Node)',
      importance: 'Captures heavy non-structural components (engines, fuel pods, avionics, passengers) in modal & shock simulations without meshing thousands of irrelevant internal bolts.',
      extraMode: 'Adding 3 rotational inertia DOFs (I_xx, I_yy, I_zz) unlocks pitching, rolling, and yawing vibration modes—critical for wing-mounted jet engines and Tuned Mass Dampers!',
      when: 'Use whenever an attached mass affects inertia/natural frequencies but its own internal stress is not being analyzed.',
      ansys: 'Jet engine pylons, satellite payloads, car battery packs, Tuned Mass Dampers (TMD).',
      nodes: [[0, 0, 0]], edges: [], faces: [], gPts: [], style: 'mass'
    },
    spring1d: {
      cat: '0d1d', short: '1D Spring-Damper', badge: '2 Nodes · COMBIN14',
      dim: '1D Discrete Element', name: '1D Spring–Damper Element (COMBIN14 · 2 Nodes)',
      nodesCount: 2, cornerCount: 2, dofsPerNode: '1 (Axial or Torsional)', totalDofs: '2 DOFs',
      order: 'Exact Discrete k & c', gauss: 'Exact Algebraic',
      importance: 'The foundational building block of every FEA matrix [k] = k[1 -1; -1 1]. Models compliant joints, rubber bushings, bearings, and shock absorbers directly.',
      extraMode: 'Adding a parallel viscous damper (c) introduces complex damped eigenmodes; chaining N springs in series unlocks N distinct axial vibration modes!',
      when: 'Use for elastic supports, vehicle suspensions, foundation soil stiffness, and bearing compliance.',
      ansys: 'Automotive suspension struts, base-isolated buildings, rotor-bearing mounts, MRE isolators.',
      nodes: [[-1.18, 0, 0], [1.18, 0, 0]], edges: [[0, 1]], faces: [], gPts: [[0, 0, 0]], style: 'spring'
    },
    bar1d: {
      cat: '0d1d', short: '1D Linear Bar', badge: '2 Nodes · LINK180',
      dim: '1D Line Element', name: '1D Linear Bar / Truss (LINK180 · 2 Nodes)',
      nodesCount: 2, cornerCount: 2, dofsPerNode: '1 (1D) / 3 (3D u_x,u_y,u_z)', totalDofs: '2–6 DOFs',
      order: 'Linear (C⁰ · Constant Strain)', gauss: '1 Gauss Point',
      importance: 'Ultra-fast axial member for pin-jointed structures where Length ≫ thickness and members carry pure tension/compression with zero bending moment.',
      extraMode: 'With only 2 end nodes, displacement is strictly linear so strain & stress stay CONSTANT inside each bar—you need many elements to capture tapered bars or body weight.',
      when: 'Use for pin-jointed trusses, space frames, landing gear drag braces, and guy cables.',
      ansys: 'Steel bridge trusses, transmission towers, crane booms, spacecraft truss booms.',
      nodes: [[-1.2, 0, 0], [1.2, 0, 0]], edges: [[0, 1]], faces: [], gPts: [[0, 0, 0]], bendable: false
    },
    bar3n: {
      cat: '0d1d', short: '1D Quad Bar (+1 Node)', badge: '3 Nodes · Quadratic',
      dim: '1D Higher-Order Element', name: '1D Quadratic Bar (3 Nodes · +1 Mid-Node!)',
      nodesCount: 3, cornerCount: 2, dofsPerNode: '1 (1D) / 3 (3D)', totalDofs: '3–9 DOFs',
      order: 'Quadratic (Parabolic u, Linear σ)', gauss: '2 Gauss Points',
      importance: 'Demonstrates p-refinement in its purest form: adding a single mid-node turns stair-stepped constant stress into smooth linearly varying stress!',
      extraMode: 'ADDING 1 EXTRA MID-NODE upgrades shape functions from linear (N₁,N₂) to quadratic (1−ξ²), unlocking a quadratic axial stretch mode & slashing tapered-bar error 10×!',
      when: 'Use on tapered bars, centrifugal rotating blades, or bars under heavy self-weight body loads.',
      ansys: 'Rotating turbine/helicopter blade root tension, tapered aerospace tie rods.',
      nodes: [[-1.2, 0, 0], [1.2, 0, 0], [0, 0, 0]], edges: [[0, 2], [2, 1]], faces: [], gPts: [[-0.69, 0, 0], [0.69, 0, 0]], quadratic: true
    },
    beam1d: {
      cat: '0d1d', short: '1D Euler Beam', badge: '2 Nodes · BEAM188',
      dim: '1D Structural Element', name: '1D Euler–Bernoulli Beam (BEAM188 · 2 Nodes)',
      nodesCount: 2, cornerCount: 2, dofsPerNode: '2 (w, θ) · 3D: 6 DOFs', totalDofs: '4 (2D) / 12 (3D)',
      order: 'Cubic Hermite (C¹ Slope)', gauss: '2 Gauss Points',
      importance: 'Models transverse bending, shear force (SFD), bending moment (BMD), and torsion in slender beams at 1/1000th the cost of 3D solid meshes.',
      extraMode: 'Adding rotational slope DOF (θ = dw/dx) at each node elevates displacement to a CUBIC curve—capturing exact point-load bending and S-shaped higher vibration modes!',
      when: 'Use for slender structural members (Length / Depth > 10) carrying bending & torsional loads.',
      ansys: 'Aircraft wing spars, shafts, building portal frames, railway bridges, robot arms.',
      nodes: [[-1.2, 0, 0], [1.2, 0, 0]], edges: [[0, 1]], faces: [], gPts: [[-0.69, 0, 0], [0.69, 0, 0]], showRot: true, quadratic: true
    },
    beam3n: {
      cat: '0d1d', short: '1D Quad Beam (+1 Node)', badge: '3 Nodes · BEAM189',
      dim: '1D Higher-Order Beam', name: '1D Quadratic Timoshenko Beam (BEAM189 · 3 Nodes)',
      nodesCount: 3, cornerCount: 2, dofsPerNode: '6 (u,v,w,θ_x,θ_y,θ_z)', totalDofs: '18 DOFs (3D)',
      order: 'Quadratic w/ Shear Deformation', gauss: '2 Reduced Gauss Pts',
      importance: 'Accounts for transverse shear deformation (ignored by Euler–Bernoulli) and models curved arches/pipes accurately via its mid-node.',
      extraMode: 'ADDING 1 EXTRA MID-NODE eliminates shear locking in thick short beams (L/h < 8) and lets a single element curve cleanly along circular pipe bends or arched ribs!',
      when: 'Use for thick stubby beams, curved arches, composite spars, and high-frequency shaft modal analysis.',
      ansys: 'Curved fuselage frames, thick helicopter rotor hubs, heavy industrial crane girders.',
      nodes: [[-1.2, 0, 0], [1.2, 0, 0], [0, 0, 0]], edges: [[0, 2], [2, 1]], faces: [], gPts: [[-0.69, 0, 0], [0.69, 0, 0]], showRot: true, quadratic: true
    },
    tri2d: {
      cat: '2d', short: '2D Triangle (T3)', badge: '3 Nodes · CST',
      dim: '2D Surface Element', name: '2D Linear Triangle CST (PLANE182 · 3 Nodes)',
      nodesCount: 3, cornerCount: 3, dofsPerNode: '2 (u_x, u_y)', totalDofs: '6 DOFs',
      order: 'Linear (Constant Strain)', gauss: '1 Centroid Point',
      importance: 'The universal workhorse of automatic 2D meshing—can fill ANY arbitrary CAD polygon with bolt holes and cutouts cleanly in milliseconds.',
      extraMode: 'With only 3 corner nodes, stress is CONSTANT across the entire triangle (stair-stepped contours) and behaves overly stiff in bending—require fine meshes near holes!',
      when: 'Use for quick conceptual 2D stress maps, thermal conduction fins, and automatic complex-shape meshing.',
      ansys: '2D gusset plates, heat-transfer cooling fins, conceptual bracket topology studies.',
      nodes: TRI_CORNERS, edges: TRI_EDGES, faces: [[0, 1, 2]], gPts: [[0, -0.18, 0]]
    },
    tri6: {
      cat: '2d', short: '2D Quad Tri (T6 · +3N)', badge: '6 Nodes · LST',
      dim: '2D Higher-Order Surface', name: '2D Quadratic Triangle LST (PLANE183 · 6 Nodes)',
      nodesCount: 6, cornerCount: 3, dofsPerNode: '2 (u_x, u_y)', totalDofs: '12 DOFs',
      order: 'Quadratic (Linear Strain)', gauss: '3 Gauss Points',
      importance: 'Linear Strain Triangle (LST) solves CST stiffness locking while keeping automatic triangular meshing freedom around circular holes & fillets.',
      extraMode: 'ADDING 3 MID-SIDE NODES unlocks parabolic curved edges and linearly varying stress inside EVERY triangle—slashing hole stress concentration error from ~25% down to < 2%!',
      when: 'Use whenever you auto-mesh a 2D part with circular fillets/holes and need accurate peak Von Mises stress.',
      ansys: 'Machined aerospace lugs, notched fracture specimens, curved 2D wing ribs.',
      nodes: TRI_CORNERS.concat(TRI_MIDS), edges: TRI_EDGES, faces: [[0, 1, 2]],
      gPts: [[-0.34, -0.46, 0], [0.34, -0.46, 0], [0, 0.39, 0]], quadratic: true
    },
    quad2d: {
      cat: '2d', short: '2D Bilinear Quad (Q4)', badge: '4 Nodes · PLANE182',
      dim: '2D Surface Element', name: '2D Bilinear Quadrilateral (Q4 · 4 Nodes)',
      nodesCount: 4, cornerCount: 4, dofsPerNode: '2 (Plane) / 6 (Shell)', totalDofs: '8–24 DOFs',
      order: 'Bilinear (Isoparametric)', gauss: '2×2 = 4 Gauss Points',
      importance: 'Produces far smoother stress contours than T3 triangles with half the element count; forms the basis of structured 2D plate & shell meshing.',
      extraMode: 'Compared to T3, adding the 4th corner unlocks the bilinear (ξ·η) deformation mode! Watch out: reduced 1-pt integration triggers zero-energy "hourglass" modes.',
      when: 'Use for structured flat plates, sheet-metal brackets, and thin-walled beams where quad grids fit cleanly.',
      ansys: 'Automotive floor pans, pressure vessel walls, aircraft panel buckling analysis.',
      nodes: QUAD_CORNERS, edges: QUAD_EDGES, faces: [[0, 1, 2, 3]],
      gPts: [[-0.55, -0.42, 0], [0.55, -0.42, 0], [0.55, 0.42, 0], [-0.55, 0.42, 0]]
    },
    quad8: {
      cat: '2d', short: '2D Quad (Q8 · +4N)', badge: '8 Nodes · Serendipity',
      dim: '2D Higher-Order Surface', name: '2D Quadratic Serendipity Quad (Q8 · 8 Nodes)',
      nodesCount: 8, cornerCount: 4, dofsPerNode: '2 (Plane) / 6 (Shell)', totalDofs: '16–48 DOFs',
      order: 'Quadratic (Curved Edges)', gauss: '3×3 = 9 (or 2×2) Pts',
      importance: 'The gold-standard 2D continuum element in ANSYS (PLANE183) & Abaqus (CPS8)—virtually eliminates shear locking in bending and conforms to smooth arcs!',
      extraMode: 'ADDING 4 MID-SIDE NODES allows all four edges to bend into pure parabolic curves, unlocking pure bending curvature modes with ZERO parasitic shear locking!',
      when: 'Use for high-precision 2D bending, curved stress-concentration fillets, and crack-tip quarter-point meshes.',
      ansys: 'Fracture mechanics J-integral studies, turbine blade root dovetails, bolted flanges.',
      nodes: QUAD_CORNERS.concat(QUAD_MIDS), edges: QUAD_EDGES, faces: [[0, 1, 2, 3]],
      gPts: [[-0.68, -0.52, 0], [0, -0.52, 0], [0.68, -0.52, 0], [-0.68, 0, 0], [0, 0, 0], [0.68, 0, 0], [-0.68, 0.52, 0], [0, 0.52, 0], [0.68, 0.52, 0]],
      quadratic: true
    },
    quad9: {
      cat: '2d', short: '2D Lagrange (Q9 · +5N)', badge: '9 Nodes · Bubble Mode',
      dim: '2D Full Biquadratic', name: '2D Biquadratic Lagrange Quad (Q9 · 9 Nodes)',
      nodesCount: 9, cornerCount: 4, dofsPerNode: '2 (Plane) / 6 (Shell)', totalDofs: '18–54 DOFs',
      order: 'Complete Biquadratic (ξ²η²)', gauss: '3×3 = 9 Gauss Points',
      importance: 'Completes the quadratic polynomial space by adding a central interior "bubble" node—even more robust than Q8 on highly distorted curved meshes!',
      extraMode: 'ADDING THE 9th CENTER NODE unlocks the interior bubble mode (1−ξ²)(1−η²), stabilizing distorted elements and eliminating hourglass instability completely!',
      when: 'Use in curved shell buckling, fluid–structure interaction (FSI), and nonlinear large-deformation membranes.',
      ansys: 'Thin composite rocket fairings, pneumatic membranes, CFD-coupled airfoil panels.',
      nodes: QUAD_CORNERS.concat(QUAD_MIDS, [[0, 0, 0]]), edges: QUAD_EDGES, faces: [[0, 1, 2, 3]],
      gPts: [[-0.68, -0.52, 0], [0, -0.52, 0], [0.68, -0.52, 0], [-0.68, 0, 0], [0, 0, 0], [0.68, 0, 0], [-0.68, 0.52, 0], [0, 0.52, 0], [0.68, 0.52, 0]],
      quadratic: true
    },
    shell4: {
      cat: '2d', short: '2D 3D-Space Shell', badge: '4 Nodes · 6 DOFs/N',
      dim: '2D Surface in 3D Space', name: '3D Structural Shell Element (SHELL181 · 4 Nodes)',
      nodesCount: 4, cornerCount: 4, dofsPerNode: '6 (u_x,u_y,u_z,θ_x,θ_y,θ_z)', totalDofs: '24 DOFs',
      order: 'Membrane + Mindlin Bending', gauss: '2×2 × Layered Thru-t',
      importance: 'Models thin-walled 3D structures (aircraft skins, car bodies, ship hulls) as 2D mid-surfaces—100× faster than 3D bricks while capturing exact out-of-plane bending & buckling!',
      extraMode: 'Giving each 2D node 6 DOFs (3 translations + 3 rotations) plus multi-layer thickness integration unlocks out-of-plane plate bending, twisting, and composite ply delamination modes!',
      when: 'ALWAYS pick Shell elements over 3D solids when wall thickness t < 1/10 of span (wings, fuselages, tanks).',
      ansys: 'Aircraft fuselage skins, CFRP layered composite wings, automotive crashworthiness.',
      nodes: [[-0.95, -0.65, -0.22], [0.95, -0.65, 0.22], [0.95, 0.65, -0.22], [-0.95, 0.65, 0.22]],
      edges: QUAD_EDGES, faces: [[0, 1, 2, 3]],
      gPts: [[-0.48, -0.32, 0], [0.48, -0.32, 0], [0.48, 0.32, 0], [-0.48, 0.32, 0]],
      showRot: true, quadratic: true
    },
    tet3d: {
      cat: '3d', short: '3D Linear Tet (TET4)', badge: '4 Nodes · SOLID185',
      dim: '3D Solid Element', name: '3D Linear Tetrahedron (TET4 · 4 Nodes)',
      nodesCount: 4, cornerCount: 4, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '12 DOFs',
      order: 'Linear (Constant 3D Strain)', gauss: '1 Centroid Point',
      importance: 'The simplest 3D volume element—automatically meshes ANY complex 3D CAD solid (castings, bones, brackets) with zero manual slicing.',
      extraMode: 'CRITICAL WARNING: Because TET4 has only 4 corner nodes, strain is constant inside each tetrahedron—causing severe "volumetric & shear locking" (under-predicts bending deflection by 30–60% unless ultra-fine!).',
      when: 'Use for fast preliminary 3D topology checks or thermal solids; upgrade to TET10 for final structural stress!',
      ansys: 'Rapid 3D CAD thermal conduction, preliminary geometry checks, our 3D Workbench TET4 mode.',
      nodes: TET_CORNERS, edges: TET_EDGES, faces: TET_FACES, gPts: [[0, -0.20, 0.08]]
    },
    tet10: {
      cat: '3d', short: '3D Quad Tet (TET10·+6N)', badge: '10 Nodes · SOLID187',
      dim: '3D Higher-Order Solid', name: '3D Quadratic Tetrahedron (TET10 / SOLID187 · 10 Nodes)',
      nodesCount: 10, cornerCount: 4, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '30 DOFs',
      order: 'Quadratic (Curved Faces)', gauss: '4 Interior Gauss Pts',
      importance: 'THE #1 default 3D structural element in ANSYS Mechanical & SolidWorks Simulation! Combines effortless automatic 3D CAD meshing with high-accuracy curved-edge stress resolution.',
      extraMode: 'ADDING 6 MID-EDGE NODES jumps DOFs from 12 → 30 per tet, completely curing TET4 bending locking and fitting curved 3D fillets/bolt holes with parabolic faces!',
      when: 'Default choice for complex 3D CNC machined parts, castings, and organic geometries with curved fillets.',
      ansys: 'Jet turbine blades, landing gear forgings, CNC aerospace brackets, orthopedic implants.',
      nodes: TET_CORNERS.concat(TET_MIDS), edges: TET_EDGES, faces: TET_FACES,
      gPts: [[0, 0.25, 0.04], [-0.35, -0.35, 0.28], [0.35, -0.35, 0.28], [0, -0.35, -0.38]],
      quadratic: true
    },
    pyramid5: {
      cat: '3d', short: '3D Pyramid (PYRAM5)', badge: '5 Nodes · Transition',
      dim: '3D Transition Element', name: '3D Pyramid Element (PYRAM5 / PYRAM13 · 5 Nodes)',
      nodesCount: 5, cornerCount: 5, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '15 DOFs (39 w/ Mids)',
      order: 'Hybrid Quad-to-Tri Base', gauss: '5 Gauss Points',
      importance: 'The indispensable 3D "glue" element! Its square base mates perfectly to HEX8 brick faces while its 4 triangular sides mate seamlessly to TET4/TET10 tetrahedra.',
      extraMode: 'Adding 8 mid-edge nodes (PYRAM13) lets quadratic HEX20 bricks transition smoothly into quadratic TET10 regions with ZERO hanging nodes or stress discontinuity!',
      when: 'Use automatically in hybrid Hex-Dominant 3D meshes where structured hex blocks meet complex tet-meshed bosses.',
      ansys: 'Hybrid Hex-Tet engine blocks, aerospace wing-to-fuselage junction meshes.',
      nodes: PYRAM_CORNERS, edges: PYRAM_EDGES, faces: PYRAM_FACES,
      gPts: [[-0.36, -0.25, -0.36], [0.36, -0.25, -0.36], [0.36, -0.25, 0.36], [-0.36, -0.25, 0.36], [0, 0.38, 0]]
    },
    wedge6: {
      cat: '3d', short: '3D Wedge / Prism (W6)', badge: '6 Nodes · Swept',
      dim: '3D Swept Solid Element', name: '3D Triangular Prism / Wedge (WEDGE6 · 6 Nodes)',
      nodesCount: 6, cornerCount: 6, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '18 DOFs (45 for W15)',
      order: 'Linear Tri × Linear Extrude', gauss: '6 Gauss Points',
      importance: 'Created by sweeping a 2D triangular mesh through a 3rd dimension—crucial for thin wall boundary-layer inflation meshes and triangular shaft centers!',
      extraMode: 'Upgrading WEDGE6 → WEDGE15 (+9 mid-edge nodes) enables smooth quadratic bending along the swept direction and accurate curved cylindrical wall resolution.',
      when: 'Use in swept/extruded 3D parts, CFD boundary-layer prism stacks, and thin ribbed solid shells.',
      ansys: 'Airfoil CFD boundary-layer inflation meshes, extruded aluminum spars, turbine root sweeps.',
      nodes: WEDGE_CORNERS, edges: WEDGE_EDGES, faces: WEDGE_FACES,
      gPts: [[-0.3, -0.22, -0.43], [0.3, -0.22, -0.43], [0, 0.35, -0.43], [-0.3, -0.22, 0.43], [0.3, -0.22, 0.43], [0, 0.35, 0.43]]
    },
    hex3d: {
      cat: '3d', short: '3D Brick (HEX8)', badge: '8 Nodes · SOLID185',
      dim: '3D Solid Gold Standard', name: '3D Linear Hexahedron Brick (HEX8 · 8 Nodes)',
      nodesCount: 8, cornerCount: 8, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '24 DOFs',
      order: 'Trilinear (2×2×2 Gauss)', gauss: '8 Gauss Points',
      importance: 'Our 3D FEA Workbench workhorse! Delivers higher accuracy per DOF than tetrahedra, clean structured layers through thickness, and fast banded stiffness matrices.',
      extraMode: 'With 8 corner nodes, full 2×2×2 integration avoids hourglass modes but shows mild bending shear locking if only 1 brick thick—use ≥ 2 bricks through thickness or upgrade to HEX20!',
      when: 'Use for sweepable 3D blocks, beams, shafts, hollow wing torque boxes, and contact interfaces.',
      ansys: 'Hollow aerospace wing boxes, bolted flanges, gear teeth contact, MRE elastomer pads.',
      nodes: HEX_CORNERS, edges: HEX_EDGES, faces: HEX_FACES,
      gPts: [
        [-0.44, -0.44, -0.44], [0.44, -0.44, -0.44], [0.44, 0.44, -0.44], [-0.44, 0.44, -0.44],
        [-0.44, -0.44,  0.44], [0.44, -0.44,  0.44], [0.44, 0.44,  0.44], [-0.44, 0.44,  0.44]
      ]
    },
    hex20: {
      cat: '3d', short: '3D Quad Brick (H20·+12N)', badge: '20 Nodes · SOLID186',
      dim: '3D Higher-Order Solid', name: '3D Quadratic Serendipity Brick (HEX20 · 20 Nodes)',
      nodesCount: 20, cornerCount: 8, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '60 DOFs',
      order: 'Quadratic (Curved 3D Edges)', gauss: '2×2×2 or 3×3×3 Pts',
      importance: 'The ultimate precision element in structural mechanics! Achieves near-exact 3D bending & torsion stress even with just ONE element through thickness.',
      extraMode: 'ADDING 12 MID-EDGE NODES boosts DOFs from 24 → 60 per brick, unlocking pure 3D parabolic bending & twisting deformation modes with zero shear locking!',
      when: 'Use for high-stakes stress certification, curved pressure vessels, rotating discs, and nonlinear plasticity.',
      ansys: 'Jet engine turbine discs, nuclear pressure nozzles, precision aerospace clevis pins.',
      nodes: HEX_CORNERS.concat(HEX_MIDS), edges: HEX_EDGES, faces: HEX_FACES,
      gPts: [
        [-0.44, -0.44, -0.44], [0.44, -0.44, -0.44], [0.44, 0.44, -0.44], [-0.44, 0.44, -0.44],
        [-0.44, -0.44,  0.44], [0.44, -0.44,  0.44], [0.44, 0.44,  0.44], [-0.44, 0.44,  0.44]
      ],
      quadratic: true
    },
    hex27: {
      cat: 'special', short: '3D Lagrange (H27·+19N)', badge: '27 Nodes · Bubble',
      dim: '3D Complete Triquadratic', name: '3D Triquadratic Lagrange Brick (HEX27 · 27 Nodes)',
      nodesCount: 27, cornerCount: 8, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '81 DOFs',
      order: 'Complete Triquadratic', gauss: '3×3×3 = 27 Gauss Pts',
      importance: 'Adds 6 face-center nodes + 1 interior center bubble node on top of HEX20—the highest-fidelity brick for large-strain rubber, MRE elastomers, and contact!',
      extraMode: 'ADDING 7 FACE/CENTER BUBBLE NODES unlocks complete internal quadratic modes (1−ξ²)(1−η²)(1−ζ²)—giving uniform contact pressure distribution and immunity to distortion!',
      when: 'Use for hyperelastic elastomers (MRE vibration isolators), 3D curved contact, and benchmark verification.',
      ansys: 'Magnetorheological elastomer (MRE) pads, tire rubber contact, acoustic-structural cavities.',
      nodes: HEX_CORNERS.concat(HEX_MIDS, HEX_FACE_CENTERS, [[0, 0, 0]]), edges: HEX_EDGES, faces: HEX_FACES,
      gPts: [[0, 0, 0], [-0.55, 0, 0], [0.55, 0, 0], [0, -0.55, 0], [0, 0.55, 0], [0, 0, -0.55], [0, 0, 0.55]],
      quadratic: true
    },
    axisym4: {
      cat: 'special', short: '2D Axisymmetric (360°)', badge: '4 Nodes · r-z Ring',
      dim: 'Special 360° Solid of Revolution', name: 'Axisymmetric Solid Ring Element (PLANE182-AXI · 4 Nodes)',
      nodesCount: 4, cornerCount: 4, dofsPerNode: '2 (u_r, u_z) → 4 Stresses', totalDofs: '8 DOFs (Full 3D Ring!)',
      order: 'Bilinear + Hoop Strain u_r/r', gauss: '2×2 = 4 Gauss Points',
      importance: 'A mathematical superpower: models a full 360° 3D cylinder, rocket nozzle, or flywheel using ONLY a 2D cross-section—delivering true 3D hoop stress σ_θ 100× faster!',
      extraMode: 'Unlike regular 2D Plane Stress, Axisymmetric elements add the circumferential hoop strain ε_θ = u_r / r, capturing radial expansion & burst pressure modes accurately!',
      when: 'Use whenever geometry, material, AND loading are symmetric about a central Z-axis.',
      ansys: 'Rocket motor casings, jet engine discs, pressure vessels, flanged pipe couplings, flywheels.',
      nodes: [[0.38, -0.72, 0], [1.18, -0.72, 0], [1.18, 0.72, 0], [0.38, 0.72, 0]],
      edges: QUAD_EDGES, faces: [[0, 1, 2, 3]],
      gPts: [[0.62, -0.40, 0], [0.94, -0.40, 0], [0.94, 0.40, 0], [0.62, 0.40, 0]],
      style: 'axisym'
    }
  };

  let curKey = 'hex20';
  let curCat = 'all';
  let animBend = true;
  let yaw = 0.58, pitch = 0.36, t = 0;
  let dragging = false, lastX = 0, lastY = 0;

  function renderSelector() {
    const wrap = document.getElementById('egSelector');
    if (!wrap) return;
    const keys = Object.keys(ELEMENTS).filter(k => curCat === 'all' || ELEMENTS[k].cat === curCat);
    wrap.innerHTML = keys.map(k => {
      const el = ELEMENTS[k];
      const isQuad = el.nodesCount > el.cornerCount;
      return `<button class="eg-btn ${k === curKey ? 'active' : ''}" data-el="${k}" onclick="FEMElementGuide.selectElem('${k}')">${el.short}<small>${el.badge}${isQuad ? ' ★' : ''}</small></button>`;
    }).join('');
    document.querySelectorAll('.eg-cat-pill').forEach(b => b.classList.toggle('active', b.dataset.cat === curCat));
  }

  function setCategory(cat) {
    curCat = cat;
    const keys = Object.keys(ELEMENTS).filter(k => curCat === 'all' || ELEMENTS[k].cat === curCat);
    if (keys.length && !keys.includes(curKey)) curKey = keys[0];
    renderSelector();
    selectElem(curKey);
  }

  function toggleDeformAnim() {
    animBend = !animBend;
    const b = document.getElementById('btnEgAnim');
    if (b) b.innerHTML = animBend ? '&#9208; Pause Mode Anim' : '&#9654; Animate Bending Mode';
  }

  function selectElem(key) {
    if (!ELEMENTS[key]) return;
    curKey = key;
    document.querySelectorAll('#egSelector .eg-btn').forEach(b => b.classList.toggle('active', b.dataset.el === key));
    const el = ELEMENTS[key];
    const extraCount = el.nodesCount - el.cornerCount;
    const info = document.getElementById('egInfo');
    if (info) {
      info.innerHTML = `
        <div class="eyebrow" style="margin-bottom:4px;">${el.dim}</div>
        <h3 style="font-family:'Newsreader',serif;font-size:1.32rem;margin-bottom:10px;">${el.name}</h3>
        <div class="mat-props">
          <div><span>Nodes per Element</span><strong>${el.nodesCount} Total (${el.cornerCount} Corner${extraCount > 0 ? ` + ${extraCount} Extra` : ''})</strong></div>
          <div><span>DOFs per Node</span><strong>${el.dofsPerNode}</strong></div>
          <div><span>Element Stiffness Size</span><strong>${el.totalDofs}</strong></div>
          <div><span>Interpolation / Gauss</span><strong>${el.order} &middot; ${el.gauss}</strong></div>
        </div>
        <div class="callout good" style="margin-top:10px;"><strong>Why This Element Matters:</strong> ${el.importance}</div>
        <div class="callout warn" style="margin-top:8px;background:#FFF7ED;border-left-color:#D97706;color:#78350F;"><strong>Effect of Extra Nodes / Deformation Modes:</strong> ${el.extraMode}</div>
        <div class="callout" style="margin-top:8px;"><strong>When to Pick &amp; ANSYS Uses:</strong> ${el.when} <em>Examples:</em> ${el.ansys}</div>`;
    }
  }

  function deformPt(pt, el, phase) {
    if (!animBend || el.style === 'mass') return pt;
    const x = pt[0], y = pt[1], z = pt[2];
    const amp = 0.24 * Math.sin(phase);
    if (el.style === 'spring') {
      return [x * (1 + 0.16 * Math.sin(phase)), y, z];
    }
    if (el.style === 'axisym') {
      return [x + 0.12 * Math.sin(phase) * (1 - 0.3 * y * y), y, z];
    }
    if (el.quadratic) {
      // Smooth parabolic bending curvature mode unlocked by mid-side / higher-order nodes!
      const dy = amp * (1 - 0.85 * x * x);
      const dx = -0.14 * amp * x * y;
      return [x + dx, y + dy, z];
    }
    // Linear elements deform with straight edges (shearing/tilting without curving!)
    return [x + 0.14 * amp * y, y + 0.12 * amp * x, z];
  }

  function proj(pt, cx, cy, sc) {
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = pt[0] * cyaw - pt[2] * syaw;
    const z1 = pt[0] * syaw + pt[2] * cyaw;
    const y2 = pt[1] * cp - z1 * sp;
    const z2 = pt[1] * sp + z1 * cp;
    const persp = 4.4 / Math.max(1.2, 4.4 - z2);
    return [cx + x1 * sc * persp, cy - y2 * sc * persp, z2];
  }

  function draw3D() {
    const c = document.getElementById('egCanvas');
    if (!c) return;
    const sec = document.getElementById('mode-guide');
    if (sec && !sec.classList.contains('active')) return;

    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    if (!dragging) yaw += 0.007;
    if (animBend) t += 0.045;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#070E1D'); bg.addColorStop(1, '#0E1B33');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    const el = ELEMENTS[curKey];
    const cx = w / 2, cy = h / 2 + 6, sc = 108;
    const defNodes = el.nodes.map(n => deformPt(n, el, t));
    const pts = defNodes.map(n => proj(n, cx, cy, sc));

    // Special Axisymmetric Centerline + Revolved Ghost Rings
    if (el.style === 'axisym') {
      const topA = proj([0, 1.15, 0], cx, cy, sc), botA = proj([0, -1.15, 0], cx, cy, sc);
      ctx.strokeStyle = '#FBBF24'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(topA[0], topA[1]); ctx.lineTo(botA[0], botA[1]); ctx.stroke();
      ctx.setLineDash([]);
      // Dashed 360-degree revolution rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)'; ctx.lineWidth = 1.3;
      [0.38, 1.18].forEach(r => {
        [-0.72, 0.72].forEach(yy => {
          ctx.beginPath();
          for (let k = 0; k <= 32; k++) {
            const a = (k / 32) * Math.PI * 2;
            const pr = proj([r * Math.cos(a), yy, r * Math.sin(a)], cx, cy, sc);
            if (k === 0) ctx.moveTo(pr[0], pr[1]); else ctx.lineTo(pr[0], pr[1]);
          }
          ctx.stroke();
        });
      });
    }

    // Special 0D Point Mass Glowing Sphere + 3 Inertia Rings
    if (el.style === 'mass') {
      const p0 = pts[0];
      const pulseR = 26 + 4 * Math.sin(t * 2);
      ctx.save(); ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 20;
      ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(p0[0], p0[1], pulseR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ['#FB7185', '#34D399', '#38BDF8'].forEach((col, axis) => {
        ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.beginPath();
        for (let k = 0; k <= 28; k++) {
          const a = (k / 28) * Math.PI * 2;
          const r = 0.65;
          const pt = axis === 0 ? [0, r * Math.cos(a), r * Math.sin(a)] : (axis === 1 ? [r * Math.cos(a), 0, r * Math.sin(a)] : [r * Math.cos(a), r * Math.sin(a), 0]);
          const pr = proj(pt, cx, cy, sc);
          if (k === 0) ctx.moveTo(pr[0], pr[1]); else ctx.lineTo(pr[0], pr[1]);
        }
        ctx.stroke();
      });
    }

    // Translucent 3D Faces
    if (el.faces.length) {
      const sorted = el.faces.map(f => ({
        f, z: f.reduce((s, idx) => s + pts[idx][2], 0) / f.length
      })).sort((a, b) => a.z - b.z);
      sorted.forEach(({ f }) => {
        ctx.fillStyle = el.quadratic ? 'rgba(244, 63, 94, 0.14)' : 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        f.forEach((idx, i) => { if (i === 0) ctx.moveTo(pts[idx][0], pts[idx][1]); else ctx.lineTo(pts[idx][0], pts[idx][1]); });
        ctx.closePath(); ctx.fill();
      });
    }

    // Glowing Element Edges (curved parabolic interpolation for quadratic elements!)
    ctx.save();
    ctx.shadowColor = el.quadratic ? '#FB7185' : '#38BDF8';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = el.quadratic ? '#FDA4AF' : '#38BDF8';
    ctx.lineWidth = el.faces.length ? 2.4 : 4.0;
    if (el.style === 'spring') {
      // Draw zig-zag coil between node 0 and node 1
      const a = defNodes[0], b = defNodes[1];
      ctx.beginPath();
      const pStart = proj(a, cx, cy, sc);
      ctx.moveTo(pStart[0], pStart[1]);
      for (let k = 1; k < 12; k++) {
        const u = k / 12;
        const px = a[0] + (b[0] - a[0]) * u;
        const py = (k % 2 === 0 ? -0.24 : 0.24);
        const pz = (k % 2 === 0 ? 0.12 : -0.12);
        const pp = proj([px, py, pz], cx, cy, sc);
        ctx.lineTo(pp[0], pp[1]);
      }
      const pEnd = proj(b, cx, cy, sc);
      ctx.lineTo(pEnd[0], pEnd[1]);
      ctx.stroke();
    } else {
      el.edges.forEach(([ia, ib]) => {
        ctx.beginPath();
        const segs = el.quadratic ? 10 : 1;
        const na = el.nodes[ia], nb = el.nodes[ib];
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const interp = [na[0] + (nb[0] - na[0]) * u, na[1] + (nb[1] - na[1]) * u, na[2] + (nb[2] - na[2]) * u];
          const pp = proj(deformPt(interp, el, t), cx, cy, sc);
          if (s === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
        }
        ctx.stroke();
      });
    }
    ctx.restore();

    // Gauss Integration Points (Gold Dots)
    el.gPts.forEach(gp => {
      const p = proj(deformPt(gp, el, t), cx, cy, sc);
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath(); ctx.arc(p[0], p[1], 3.8, 0, Math.PI * 2); ctx.fill();
    });

    // Draw Nodes (Green = Corner Nodes, Coral/Rose = Extra Mid-Side / Face / Center Nodes!)
    const nodeR = el.nodesCount >= 20 ? 7.5 : (el.nodesCount >= 10 ? 8.5 : 10.5);
    pts.forEach((p, idx) => {
      const isExtra = idx >= el.cornerCount;
      ctx.fillStyle = isExtra ? '#FB7185' : '#34D399';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = isExtra ? 1.6 : 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], nodeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (el.nodesCount <= 12) {
        ctx.fillStyle = '#0F172A'; ctx.font = '800 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(String(idx + 1), p[0], p[1] + 3);
      }
    });

    // Header & Legend Bar
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ROTATE · GREEN = CORNER NODES · CORAL = EXTRA MID/CENTER NODES · GOLD = GAUSS PTS', 12, 20);
    ctx.fillStyle = el.quadratic ? '#FDA4AF' : '#38BDF8';
    const modeNote = el.quadratic ? 'CURVED QUADRATIC BENDING MODE ACTIVE' : 'STRAIGHT-EDGE LINEAR DEFORMATION MODE';
    ctx.fillText(`${el.short.toUpperCase()} (${el.nodesCount} NODES)  ·  ${animBend ? modeNote : 'STATIC VIEW'}`, 12, h - 12);
  }

  function init() {
    const c = document.getElementById('egCanvas');
    if (c && !c._egBound) {
      c._egBound = true;
      c.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
      window.addEventListener('mousemove', e => {
        if (!dragging) return;
        yaw += (e.clientX - lastX) * 0.012;
        pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - lastY) * 0.012));
        lastX = e.clientX; lastY = e.clientY;
      });
      window.addEventListener('mouseup', () => { dragging = false; });
    }
    renderSelector();
    selectElem('hex20');
    (function loop() {
      draw3D();
      requestAnimationFrame(loop);
    })();
  }

  return { init, selectElem, setCategory, toggleDeformAnim, count: Object.keys(ELEMENTS).length };
})();
