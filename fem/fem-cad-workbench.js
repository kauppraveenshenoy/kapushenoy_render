/* ============================================================================
 * kapushenoy.com/fem — ANSYS-Style 2D CAD-to-FEM Workbench + Live Mesh Theory
 * 1. Full 5-stage ANSYS Mechanical 2D pipeline:
 *    Draw 2D CAD (Rectangles, Polygons, Circular Holes, Slots, SVG Import,
 *    12 Engineering Presets) -> Engineering Data (Plane Stress vs Plane Strain,
 *    Self-Weight Gravity) -> Auto-Mesh (CST 3-Node Triangles + Quality Metrics)
 *    -> Setup (Fixed/Roller Supports & Force Vectors) -> Solve Real 2D FEA ->
 *    Post-Process Contours, MAX/MIN & Pinned Probes, Interactive Path A->B,
 *    1-Click h-Refinement Convergence Study, Solver Console & CSV/JSON Export.
 * 2. Live In-Simulation 2D Mesh Theory X-Ray Lens:
 *    Explode 2D Elements (0..36%) with shared-node connector threads,
 *    Node IDs & 2D DOF arrows (u_x, u_y), 1-pt Gauss Integration Centroids,
 *    Element Quality Heatmap, Hover/Click Element Theory Inspector, and crisp
 *    Day Mode + Obsidian Night Mode high-DPI canvas rendering.
 * ============================================================================ */

window.FEMWorkbench = (function () {
  'use strict';

  const S = window.FEMSolver;
  const W_MM = 240, H_MM = 140;
  const LOGICAL_W = 860, LOGICAL_H = 490;

  /* ---------- Color Maps (ANSYS Rainbow, Inverted FoS & Element Quality) ---------- */
  function contourColor(t, invert) {
    let v = Math.max(0, Math.min(1, t));
    if (invert) v = 1 - v;
    const stops = [
      [29, 78, 216], [14, 165, 233], [16, 185, 129],
      [250, 204, 21], [249, 115, 22], [225, 29, 72]
    ];
    const idx = v * (stops.length - 1);
    const i0 = Math.min(stops.length - 2, Math.floor(idx));
    const f = idx - i0;
    const a = stops[i0], b = stops[i0 + 1];
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
  }

  function qualityColor(q) {
    const v = Math.max(0, Math.min(1, q));
    const stops = [
      [225, 29, 72],   // 0.00 Poor
      [249, 115, 22],  // 0.33 Fair
      [245, 158, 11],  // 0.55 Acceptable
      [20, 184, 166],  // 0.78 Good
      [16, 185, 129]   // 1.00 Ideal
    ];
    const idx = v * (stops.length - 1);
    const i0 = Math.min(stops.length - 2, Math.floor(idx));
    const f = idx - i0;
    const a = stops[i0], b = stops[i0 + 1];
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
  }

  function isDarkTheme() {
    return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  }

  function checkReducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- 12 Editable Starter Engineering CAD Assemblies ---------- */
  const CAD_PRESETS = {
    lug: {
      name: 'Aerospace Wing Clevis Lug',
      mat: 'al6061',
      t_mm: 10,
      elemSize: 10,
      shapes: [
        { type: 'poly', op: 'add', pts: [{ x: 25, y: 25 }, { x: 170, y: 42 }, { x: 170, y: 98 }, { x: 25, y: 115 }] },
        { type: 'circle', op: 'add', cx: 170, cy: 70, r: 28 },
        { type: 'circle', op: 'cut', cx: 170, cy: 70, r: 12 },
        { type: 'circle', op: 'cut', cx: 78, cy: 70, r: 11 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => {
          if (n.x <= minX + 6) { n.fixX = true; n.fixY = true; }
        });
        const loadNodes = nodes.filter(n => n.x >= maxX - 14 && Math.abs(n.y - 70) <= 22);
        const fEach = loadNodes.length ? 35000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = fEach * 0.85; n.fy = -fEach * 0.52; });
      }
    },
    plateHole: {
      name: 'Plate with Twin Bolt Holes (Stress Concentration)',
      mat: 'steel',
      t_mm: 8,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 20, y: 25, w: 200, h: 90 },
        { type: 'circle', op: 'cut', cx: 90, cy: 70, r: 16 },
        { type: 'circle', op: 'cut', cx: 155, cy: 70, r: 16 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => {
          if (n.x <= minX + 5) { n.fixX = true; n.fixY = true; }
        });
        const loadNodes = nodes.filter(n => n.x >= maxX - 5);
        const fEach = loadNodes.length ? 65000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = fEach; n.fy = 0; });
      }
    },
    cclamp: {
      name: 'C-Clamp Frame (Bending + Throat Concentration)',
      mat: 'steel',
      t_mm: 12,
      elemSize: 10,
      shapes: [
        { type: 'rect', op: 'add', x: 35, y: 15, w: 165, h: 110 },
        { type: 'rect', op: 'cut', x: 85, y: 40, w: 125, h: 60 },
        { type: 'circle', op: 'cut', cx: 85, cy: 52, r: 12 },
        { type: 'circle', op: 'cut', cx: 85, cy: 88, r: 12 }
      ],
      defaultBC(nodes) {
        const maxX = Math.max(...nodes.map(n => n.x));
        const minY = Math.min(...nodes.map(n => n.y));
        const maxY = Math.max(...nodes.map(n => n.y));
        nodes.forEach(n => {
          if (n.x >= maxX - 28 && n.y <= minY + 12) { n.fixX = true; n.fixY = true; }
        });
        const loadNodes = nodes.filter(n => n.x >= maxX - 28 && n.y >= maxY - 12);
        const fEach = loadNodes.length ? 18000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = 0; n.fy = fEach; });
      }
    },
    lbracket: {
      name: 'L-Bracket with Lightening Cutout',
      mat: 'ti64',
      t_mm: 10,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 30, y: 18, w: 62, h: 108 },
        { type: 'rect', op: 'add', x: 30, y: 18, w: 176, h: 48 },
        { type: 'circle', op: 'cut', cx: 61, cy: 92, r: 12 }
      ],
      defaultBC(nodes) {
        const maxY = Math.max(...nodes.map(n => n.y));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => {
          if (n.y >= maxY - 8) { n.fixX = true; n.fixY = true; }
        });
        const loadNodes = nodes.filter(n => n.x >= maxX - 10);
        const fEach = loadNodes.length ? 24000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = 0; n.fy = -fEach; });
      }
    },
    spanner: {
      name: 'Open-End Wrench Spanner Head',
      mat: 'steel',
      t_mm: 9,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 68, y: 56, w: 150, h: 28 },
        { type: 'circle', op: 'add', cx: 60, cy: 70, r: 34 },
        { type: 'circle', op: 'add', cx: 215, cy: 70, r: 14 },
        { type: 'rect', op: 'cut', x: 18, y: 55, w: 46, h: 30 }
      ],
      defaultBC(nodes) {
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => {
          if (n.x <= 68 && Math.abs(n.y - 55) <= 9) { n.fixX = true; n.fixY = true; }
          if (n.x <= 68 && Math.abs(n.y - 85) <= 9) { n.fixX = true; n.fixY = true; }
        });
        const loadNodes = nodes.filter(n => n.x >= maxX - 16);
        const fEach = loadNodes.length ? 9000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = 0; n.fy = -fEach; });
      }
    },
    wingrib: {
      name: 'Aircraft Wing Rib (3 Lightening Holes)',
      mat: 'al6061',
      t_mm: 6,
      elemSize: 9,
      shapes: [
        { type: 'poly', op: 'add', pts: [{ x: 18, y: 22 }, { x: 222, y: 48 }, { x: 222, y: 92 }, { x: 18, y: 118 }] },
        { type: 'circle', op: 'cut', cx: 68, cy: 70, r: 19 },
        { type: 'circle', op: 'cut', cx: 124, cy: 70, r: 15 },
        { type: 'circle', op: 'cut', cx: 174, cy: 70, r: 11 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => { if (n.x <= minX + 7) { n.fixX = true; n.fixY = true; } });
        const loadNodes = nodes.filter(n => n.x >= maxX - 12);
        const fEach = loadNodes.length ? 16000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = 0; n.fy = fEach; });
      }
    },
    conrod: {
      name: 'Engine Connecting Rod (Twin Journal Bores)',
      mat: 'ti64',
      t_mm: 12,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 52, y: 54, w: 136, h: 32 },
        { type: 'circle', op: 'add', cx: 52, cy: 70, r: 32 },
        { type: 'circle', op: 'add', cx: 188, cy: 70, r: 24 },
        { type: 'circle', op: 'cut', cx: 52, cy: 70, r: 15 },
        { type: 'circle', op: 'cut', cx: 188, cy: 70, r: 10 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => { if (n.x <= minX + 12) { n.fixX = true; n.fixY = true; } });
        const loadNodes = nodes.filter(n => n.x >= maxX - 12);
        const fEach = loadNodes.length ? 55000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = fEach; n.fy = 0; });
      }
    },
    notchedBar: {
      name: 'Double-Notched Tensile Coupon (K_t Benchmark)',
      mat: 'steel',
      t_mm: 8,
      elemSize: 8,
      shapes: [
        { type: 'rect', op: 'add', x: 18, y: 24, w: 204, h: 92 },
        { type: 'circle', op: 'cut', cx: 120, cy: 24, r: 22 },
        { type: 'circle', op: 'cut', cx: 120, cy: 116, r: 22 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => { if (n.x <= minX + 5) { n.fixX = true; n.fixY = true; } });
        const loadNodes = nodes.filter(n => n.x >= maxX - 5);
        const fEach = loadNodes.length ? 70000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = fEach; n.fy = 0; });
      }
    },
    steppedPlate: {
      name: 'Stepped Shoulder Bar (D/d Concentration)',
      mat: 'al6061',
      t_mm: 10,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 18, y: 20, w: 96, h: 100 },
        { type: 'rect', op: 'add', x: 110, y: 45, w: 112, h: 50 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => { if (n.x <= minX + 6) { n.fixX = true; n.fixY = true; } });
        const loadNodes = nodes.filter(n => n.x >= maxX - 6);
        const fEach = loadNodes.length ? 60000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = fEach; n.fy = 0; });
      }
    },
    archBridge: {
      name: '2D Masonry / Concrete Arch Bridge Span',
      mat: 'steel',
      t_mm: 20,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 18, y: 18, w: 204, h: 102 },
        { type: 'circle', op: 'cut', cx: 120, cy: 18, r: 64 }
      ],
      defaultBC(nodes) {
        const minY = Math.min(...nodes.map(n => n.y));
        const maxY = Math.max(...nodes.map(n => n.y));
        nodes.forEach(n => {
          if (n.y <= minY + 8 && (n.x <= 56 || n.x >= 184)) { n.fixX = true; n.fixY = true; }
        });
        const loadNodes = nodes.filter(n => n.y >= maxY - 7 && Math.abs(n.x - 120) <= 32);
        const fEach = loadNodes.length ? 80000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = 0; n.fy = -fEach; });
      }
    },
    craneHook: {
      name: 'Heavy Lifting Shackle & Hook Throat',
      mat: 'steel',
      t_mm: 16,
      elemSize: 9,
      shapes: [
        { type: 'rect', op: 'add', x: 46, y: 18, w: 122, h: 104 },
        { type: 'circle', op: 'add', cx: 107, cy: 112, r: 24 },
        { type: 'circle', op: 'cut', cx: 107, cy: 112, r: 10 },
        { type: 'rect', op: 'cut', x: 104, y: 44, w: 72, h: 42 },
        { type: 'circle', op: 'cut', cx: 104, cy: 65, r: 21 }
      ],
      defaultBC(nodes) {
        const maxY = Math.max(...nodes.map(n => n.y));
        nodes.forEach(n => { if (n.y >= maxY - 12) { n.fixX = true; n.fixY = true; } });
        const loadNodes = nodes.filter(n => n.x >= 110 && n.y <= 46 && n.y >= 28);
        const fEach = loadNodes.length ? 36000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = 0; n.fy = -fEach; });
      }
    },
    gussetPlate: {
      name: '4-Bolt Structural Truss Gusset Plate',
      mat: 'steel',
      t_mm: 12,
      elemSize: 9,
      shapes: [
        { type: 'poly', op: 'add', pts: [{ x: 24, y: 18 }, { x: 214, y: 18 }, { x: 186, y: 122 }, { x: 24, y: 122 }] },
        { type: 'circle', op: 'cut', cx: 56, cy: 46, r: 9 },
        { type: 'circle', op: 'cut', cx: 56, cy: 94, r: 9 },
        { type: 'circle', op: 'cut', cx: 158, cy: 46, r: 9 },
        { type: 'circle', op: 'cut', cx: 146, cy: 94, r: 9 }
      ],
      defaultBC(nodes) {
        const minX = Math.min(...nodes.map(n => n.x));
        const maxX = Math.max(...nodes.map(n => n.x));
        nodes.forEach(n => { if (n.x <= minX + 8) { n.fixX = true; n.fixY = true; } });
        const loadNodes = nodes.filter(n => n.x >= maxX - 24 && n.y >= 68);
        const fEach = loadNodes.length ? 48000 / loadNodes.length : 0;
        loadNodes.forEach(n => { n.fx = fEach * 0.78; n.fy = fEach * 0.62; });
      }
    }
  };

  /* ---------- Workbench State ---------- */
  const wb = {
    stage: 'results', // 'cad' | 'material' | 'mesh' | 'setup' | 'results'
    preset: 'lug',
    shapes: [],
    matKey: 'al6061',
    t_mm: 10,
    // ANSYS 2D Analysis Settings
    analysisMode: 'plane_stress', // 'plane_stress' | 'plane_strain'
    gravityOn: false,
    // ANSYS Project Schematic Live Dependency Flags
    meshDirty: false,
    solDirty: false,
    customBCEdited: false,
    // Meshing controls
    elemSize: 10,
    meshPattern: 'alt', // 'alt' | 'right' | 'left' | 'cross'
    snapCurves: true,
    meshQuality: null,
    qualityStats: null,
    // CAD drawing state
    cadTool: 'rectAdd', // 'rectAdd' | 'holeCut' | 'slotCut' | 'polyAdd' | 'delete'
    polyDraft: [],
    drag: null,
    cursorMm: null,
    // Setup BC painting state
    bcTool: 'fix', // 'fix' | 'rollerY' | 'rollerX' | 'force' | 'clearBC'
    forceMagKN: 30,
    forceAngleDeg: -90,
    // Mesh & Solution
    mesh: null,
    solution: null,
    // Post-processor & Live 2D Mesh Theory Lens options
    field: 'vm', // 'vm' | 'disp' | 'sxx' | 'syy' | 'szz' | 'txy' | 'sig1' | 'fos'
    defScale: 1.0,
    scaleMode: 'auto', // '1x' | 'auto' | '5x' | '20x' | '50x'
    showWire: true,
    showUndeformed: true,
    showNodes: false,
    showNodeIdsDofs: false,
    showGauss: false,
    showQualityView: false,
    showProbes: true,
    explodePct: 0, // 0..36 (%)
    animOn: false,
    reducedMotion: false,
    t: 0,
    // Element selection & pinned stress probes
    hoverTri: -1,
    selectedTri: -1,
    lastRenderedCardKey: '',
    pinnedProbes: [], // [{ elemIdx }]
    // Interactive Path Linearization (A -> B)
    showPath: false,
    pathA: null, // { x, y } mm
    pathB: null, // { x, y } mm
    draggingHandle: null, // 'A' | 'B' | null
    pathSamples: [],
    // Convergence Study & Solver Console
    convergencePts: [],
    consoleLogs: []
  };

  /* ---------- Constructive Solid Geometry (CSG) Evaluator ---------- */
  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function pointInShape(px, py, sh) {
    if (sh.type === 'rect') {
      return px >= sh.x && px <= sh.x + sh.w && py >= sh.y && py <= sh.y + sh.h;
    }
    if (sh.type === 'circle') {
      return Math.hypot(px - sh.cx, py - sh.cy) <= sh.r;
    }
    if (sh.type === 'poly' && sh.pts && sh.pts.length >= 3) {
      return pointInPoly(px, py, sh.pts);
    }
    return false;
  }

  function isInsideCAD(px, py, shapes) {
    let inside = false;
    for (let i = 0; i < shapes.length; i++) {
      if (pointInShape(px, py, shapes[i])) {
        inside = shapes[i].op === 'add';
      }
    }
    return inside;
  }

  function barycentricCoords(px, py, ax, ay, bx, by, cx, cy) {
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-12) return null;
    const w0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
    const w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
    const w2 = 1 - w0 - w1;
    if (w0 >= -1e-4 && w1 >= -1e-4 && w2 >= -1e-4) {
      return [Math.max(0, w0), Math.max(0, w1), Math.max(0, w2)];
    }
    return null;
  }

  /* ---------- Fallback 2D Quality Evaluator (used if FEMMeshTheory not yet loaded) ---------- */
  function computeQualityStats(mesh) {
    if (!mesh || !mesh.tris || !mesh.tris.length) return null;
    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.compute2DMeshQuality === 'function') {
      return window.FEMMeshTheory.compute2DMeshQuality({
        nodes: mesh.nodes,
        elements: mesh.tris
      });
    }
    const perElem = [];
    const bins = [0, 0, 0, 0, 0];
    let minAR = Infinity, sumAR = 0, maxAR = 1, sumSkew = 0, maxSkew = 0, sumQ = 0, minQ = 1;
    mesh.tris.forEach(([i, j, k], idx) => {
      const a = mesh.nodes[i], b = mesh.nodes[j], c = mesh.nodes[k];
      const e1 = Math.hypot(b.x - a.x, b.y - a.y);
      const e2 = Math.hypot(c.x - b.x, c.y - b.y);
      const e3 = Math.hypot(a.x - c.x, a.y - c.y);
      const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5;
      const ar = (Math.max(e1, e2, e3) * (e1 + e2 + e3)) / Math.max(1e-9, 4 * Math.sqrt(3) * area);
      const q = Math.max(0, Math.min(1, (4 * Math.sqrt(3) * area) / Math.max(1e-9, e1 * e1 + e2 * e2 + e3 * e3)));
      const ang1 = Math.acos(Math.max(-1, Math.min(1, (e1 * e1 + e3 * e3 - e2 * e2) / Math.max(1e-9, 2 * e1 * e3)))) * 180 / Math.PI;
      const ang2 = Math.acos(Math.max(-1, Math.min(1, (e1 * e1 + e2 * e2 - e3 * e3) / Math.max(1e-9, 2 * e1 * e2)))) * 180 / Math.PI;
      const ang3 = Math.max(0, 180 - ang1 - ang2);
      const minAngleDeg = Math.min(ang1, ang2, ang3);
      const maxAngleDeg = Math.max(ang1, ang2, ang3);
      const skewness = Math.max(0, Math.min(1, Math.max((maxAngleDeg - 60) / 120, (60 - minAngleDeg) / 60)));
      const bi = Math.min(4, Math.floor(q * 5));
      bins[bi]++;
      if (ar < minAR) minAR = ar;
      if (ar > maxAR) maxAR = ar;
      sumAR += ar;
      sumSkew += skewness;
      if (skewness > maxSkew) maxSkew = skewness;
      sumQ += q;
      if (q < minQ) minQ = q;
      perElem.push({ id: idx + 1, area, aspectRatio: ar, minAngleDeg, skewness, quality: q });
    });
    const n = perElem.length;
    const avgQ = n ? sumQ / n : 1;
    const avgAR = n ? sumAR / n : 1;
    const avgSkew = n ? sumSkew / n : 0;
    const verdict = avgQ >= 0.72 && maxAR <= 3.8 ? 'Good' : (avgQ >= 0.5 ? 'Acceptable' : 'Poor');
    return {
      perElem,
      minAR: isFinite(minAR) ? minAR : 1,
      avgAR,
      maxAR,
      avgSkew,
      maxSkew,
      avgQuality: avgQ,
      minQuality: minQ,
      elemCount: n,
      nodeCount: mesh.nodes.length,
      dofCount: mesh.nodes.length * 2,
      bins,
      verdict
    };
  }

  /* ---------- Pure Mesh Builder (used by Interactive Mesher & Convergence Sweep) ---------- */
  function buildMeshGeometry(shapes, targetElemSize, meshPattern, snapCurves, bcMode, bcRefMesh, presetKey, maxNodesOverride) {
    if (!shapes || !shapes.some(s => s.op === 'add')) return null;

    let minX = W_MM, minY = H_MM, maxX = 0, maxY = 0;
    shapes.forEach(s => {
      if (s.op !== 'add') return;
      if (s.type === 'rect') {
        minX = Math.min(minX, s.x); minY = Math.min(minY, s.y);
        maxX = Math.max(maxX, s.x + s.w); maxY = Math.max(maxY, s.y + s.h);
      } else if (s.type === 'circle') {
        minX = Math.min(minX, s.cx - s.r); minY = Math.min(minY, s.cy - s.r);
        maxX = Math.max(maxX, s.cx + s.r); maxY = Math.max(maxY, s.cy + s.r);
      } else if (s.type === 'poly' && s.pts) {
        s.pts.forEach(p => {
          minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
        });
      }
    });

    minX = Math.max(0, minX); minY = Math.max(0, minY);
    maxX = Math.min(W_MM, maxX); maxY = Math.min(H_MM, maxY);
    const spanX = Math.max(10, maxX - minX);
    const spanY = Math.max(10, maxY - minY);

    const h = Math.max(5.5, Math.min(26, targetElemSize));
    let nx = Math.max(4, Math.min(26, Math.round(spanX / h)));
    let ny = Math.max(3, Math.min(18, Math.round(spanY / h)));
    const maxNodesCap = maxNodesOverride || (meshPattern === 'cross' ? 145 : 265);
    while ((nx + 1) * (ny + 1) > maxNodesCap) {
      if (nx / spanX >= ny / spanY && nx > 4) nx--;
      else if (ny > 3) ny--;
      else break;
    }

    const dx = spanX / nx, dy = spanY / ny;
    const rawNodes = [];
    const gridIdx = {};

    const getNode = (ix, iy) => {
      const key = ix + ',' + iy;
      if (key in gridIdx) return gridIdx[key];
      let x = minX + ix * dx;
      let y = minY + iy * dy;
      if (snapCurves) {
        for (let k = shapes.length - 1; k >= 0; k--) {
          const s = shapes[k];
          if (s.type === 'circle') {
            const d = Math.hypot(x - s.cx, y - s.cy);
            if (s.op === 'cut' && d > 0.5 && d < s.r && (s.r - d) < Math.min(dx, dy) * 0.55) {
              x = s.cx + ((x - s.cx) / d) * s.r;
              y = s.cy + ((y - s.cy) / d) * s.r;
            } else if (s.op === 'add' && d > s.r && (d - s.r) < Math.min(dx, dy) * 0.45) {
              x = s.cx + ((x - s.cx) / d) * s.r;
              y = s.cy + ((y - s.cy) / d) * s.r;
            }
          }
        }
      }
      const id = rawNodes.length;
      rawNodes.push({ id, x, y, fixX: false, fixY: false, fx: 0, fy: 0 });
      gridIdx[key] = id;
      return id;
    };

    const rawTris = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        const x0 = minX + ix * dx, y0 = minY + iy * dy;
        const x1 = x0 + dx, y1 = y0 + dy;
        const cx = 0.5 * (x0 + x1), cy = 0.5 * (y0 + y1);
        const cIn = isInsideCAD(cx, cy, shapes);
        const p00 = isInsideCAD(x0 + 0.01, y0 + 0.01, shapes);
        const p10 = isInsideCAD(x1 - 0.01, y0 + 0.01, shapes);
        const p11 = isInsideCAD(x1 - 0.01, y1 - 0.01, shapes);
        const p01 = isInsideCAD(x0 + 0.01, y1 - 0.01, shapes);
        const cnt = (p00 ? 1 : 0) + (p10 ? 1 : 0) + (p11 ? 1 : 0) + (p01 ? 1 : 0);

        if (cIn || cnt >= 3) {
          const n00 = getNode(ix, iy), n10 = getNode(ix + 1, iy);
          const n11 = getNode(ix + 1, iy + 1), n01 = getNode(ix, iy + 1);
          if (meshPattern === 'cross') {
            const cid = rawNodes.length;
            rawNodes.push({ id: cid, x: cx, y: cy, fixX: false, fixY: false, fx: 0, fy: 0 });
            rawTris.push([n00, n10, cid], [n10, n11, cid], [n11, n01, cid], [n01, n00, cid]);
          } else if (meshPattern === 'right') {
            rawTris.push([n00, n10, n11], [n00, n11, n01]);
          } else if (meshPattern === 'left') {
            rawTris.push([n00, n10, n01], [n10, n11, n01]);
          } else if ((ix + iy) % 2 === 0) {
            rawTris.push([n00, n10, n11], [n00, n11, n01]);
          } else {
            rawTris.push([n00, n10, n01], [n10, n11, n01]);
          }
        } else if (cnt === 2) {
          const addIfIn = (a, b, c) => {
            const mx = (rawNodes[a].x + rawNodes[b].x + rawNodes[c].x) / 3;
            const my = (rawNodes[a].y + rawNodes[b].y + rawNodes[c].y) / 3;
            if (isInsideCAD(mx, my, shapes)) rawTris.push([a, b, c]);
          };
          if (p00 && p10 && p01) addIfIn(getNode(ix, iy), getNode(ix + 1, iy), getNode(ix, iy + 1));
          else if (p10 && p11 && p00) addIfIn(getNode(ix, iy), getNode(ix + 1, iy), getNode(ix + 1, iy + 1));
        }
      }
    }

    if (!rawTris.length) return null;

    // Largest connected component BFS (avoids orphan floating slivers)
    const nodeToTris = Array.from({ length: rawNodes.length }, () => []);
    rawTris.forEach((tr, ti) => tr.forEach(ni => nodeToTris[ni].push(ti)));
    const visited = new Uint8Array(rawTris.length);
    let bestComp = [];
    for (let ti = 0; ti < rawTris.length; ti++) {
      if (visited[ti]) continue;
      const q = [ti]; visited[ti] = 1;
      const comp = [];
      while (q.length) {
        const cur = q.pop();
        comp.push(cur);
        rawTris[cur].forEach(ni => {
          nodeToTris[ni].forEach(nb => {
            if (!visited[nb]) { visited[nb] = 1; q.push(nb); }
          });
        });
      }
      if (comp.length > bestComp.length) bestComp = comp;
    }

    // Compact node indices
    const oldToNew = {};
    const nodes = [];
    const tris = [];
    bestComp.forEach(ti => {
      const tr = rawTris[ti].map(oldId => {
        if (!(oldId in oldToNew)) {
          oldToNew[oldId] = nodes.length;
          const on = rawNodes[oldId];
          nodes.push({ id: nodes.length, x: on.x, y: on.y, fixX: false, fixY: false, fx: 0, fy: 0 });
        }
        return oldToNew[oldId];
      });
      const a = nodes[tr[0]], b = nodes[tr[1]], c = nodes[tr[2]];
      const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
      if (area > 0.25) tris.push(tr);
    });

    if (!tris.length || nodes.length < 3) return null;

    // Apply preset BCs OR spatially transfer existing supports/loads
    if (bcMode === 'preset' && presetKey && CAD_PRESETS[presetKey]) {
      CAD_PRESETS[presetKey].defaultBC(nodes);
    } else if (bcRefMesh && bcRefMesh.nodes && bcRefMesh.nodes.length) {
      const oldNodes = bcRefMesh.nodes;
      const tol = Math.max(dx, dy, bcRefMesh.dx || 0, bcRefMesh.dy || 0) * 0.98;
      let oldFx = 0, oldFy = 0;
      oldNodes.forEach(o => {
        if (Math.hypot(o.fx, o.fy) > 1) { oldFx += o.fx; oldFy += o.fy; }
      });
      const newLoaded = [];
      nodes.forEach(n => {
        for (let k = 0; k < oldNodes.length; k++) {
          const o = oldNodes[k];
          if (Math.hypot(n.x - o.x, n.y - o.y) <= tol) {
            if (o.fixX) n.fixX = true;
            if (o.fixY) n.fixY = true;
            if (Math.hypot(o.fx, o.fy) > 1) newLoaded.push(n);
            break;
          }
        }
      });
      if (newLoaded.length && Math.hypot(oldFx, oldFy) > 1) {
        const fxE = oldFx / newLoaded.length, fyE = oldFy / newLoaded.length;
        newLoaded.forEach(n => { n.fx = fxE; n.fy = fyE; });
      }
    }

    let sumAR = 0, maxAR = 1, minArea = Infinity;
    tris.forEach(([i, j, k]) => {
      const a = nodes[i], b = nodes[j], c = nodes[k];
      const e1 = Math.hypot(b.x - a.x, b.y - a.y);
      const e2 = Math.hypot(c.x - b.x, c.y - b.y);
      const e3 = Math.hypot(a.x - c.x, a.y - c.y);
      const ar = Math.max(e1, e2, e3) / Math.max(1e-6, Math.min(e1, e2, e3));
      const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5;
      sumAR += ar;
      if (ar > maxAR) maxAR = ar;
      if (area < minArea) minArea = area;
    });

    const meshQuality = {
      avgAR: tris.length ? sumAR / tris.length : 1,
      maxAR,
      minAreaMm2: isFinite(minArea) ? minArea : 0
    };

    return { nodes, tris, dx, dy, meshQuality };
  }

  /* ---------- Automatic 2D Conforming Triangle Mesher from Arbitrary CAD ---------- */
  function generateMeshFromCAD(applyPresetBC) {
    const built = buildMeshGeometry(
      wb.shapes,
      wb.elemSize,
      wb.meshPattern,
      wb.snapCurves,
      applyPresetBC ? 'preset' : 'transfer',
      wb.mesh,
      wb.preset,
      null
    );

    if (!built) {
      wb.mesh = null;
      wb.meshQuality = null;
      wb.qualityStats = null;
      wb.solution = null;
      wb.meshDirty = false;
      wb.solDirty = false;
      wb.selectedTri = -1;
      wb.hoverTri = -1;
      wb.pinnedProbes = [];
      refreshUI();
      updateElementTheoryCard(true);
      return;
    }

    wb.mesh = { nodes: built.nodes, tris: built.tris, dx: built.dx, dy: built.dy };
    wb.meshQuality = built.meshQuality;
    wb.qualityStats = computeQualityStats(wb.mesh);
    wb.meshDirty = false;
    wb.solDirty = true;
    wb.solution = null;
    wb.selectedTri = -1;
    wb.hoverTri = -1;
    wb.pinnedProbes = [];
    wb.lastRenderedCardKey = '';
    if (applyPresetBC) wb.customBCEdited = false;

    renderQualityChart();
    refreshUI();
    updateElementTheoryCard(true);
  }

  /* ---------- ANSYS Dependency Marking Helpers ---------- */
  function markCadDirty() {
    wb.meshDirty = true;
    wb.solDirty = true;
    wb.convergencePts = [];
    wb.pinnedProbes = [];
    wb.selectedTri = -1;
    wb.hoverTri = -1;
    updateTreeBadges();
    renderConvergenceChart();
  }

  function markMeshDirty() {
    wb.meshDirty = true;
    wb.solDirty = true;
    updateTreeBadges();
  }

  function markSolutionDirty() {
    wb.solDirty = true;
    updateTreeBadges();
  }

  /* ---------- ANSYS Solver Output Console Helper ---------- */
  function formatLogLine(ms, tag, msg, status) {
    const ts = `[${ms.toFixed(1).padStart(5, ' ')} ms]`;
    return { time: ts, stage: tag, msg, status: status || '' };
  }

  function renderSolverConsoleUI() {
    const el = document.getElementById('wb2ConsoleBody');
    if (!el) return;
    const s = wb.solution;
    const summary = s ? {
      singular: !!s.singular,
      dofs: s.singular ? undefined : s.ndof,
      elems: s.singular ? undefined : s.nElem,
      nodes: s.singular ? undefined : s.nNodes,
      solveTimeMs: s.singular ? undefined : s.solveTimeMs,
      solveMs: s.singular ? undefined : s.solveTimeMs,
      eqResidualN: s.singular ? undefined : s.eqResidualN,
      residualN: s.singular ? undefined : s.eqResidualN,
      strainEnergyJ: s.singular ? undefined : s.strainEnergyJ,
      analysisMode: s.analysisMode === 'plane_strain' ? '2D Plane Strain (ε_z=0)' : '2D Plane Stress (σ_z=0)',
      sumFx: s.sumFx,
      sumFy: s.sumFy,
      sumRx: s.sumRx,
      sumRy: s.sumRy
    } : null;

    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderSolverConsole === 'function') {
      window.FEMMeshTheory.renderSolverConsole(el, wb.consoleLogs, summary);
      return;
    }

    // Safe standalone fallback if FEMMeshTheory is not present
    const txt = wb.consoleLogs.map(l => typeof l === 'string' ? l : `${l.time} ${l.stage}: ${l.msg}`).join('\n');
    el.innerHTML = `<pre class="solver-console">${txt || 'Click SOLVE STATIC FEA to run 2D solver.'}</pre>`;
  }

  /* ---------- Solve FEA on Current Custom CAD Mesh ---------- */
  function solveWorkbench() {
    const tStart = performance.now();
    const logs = [];
    const stamp = () => Math.max(0, performance.now() - tStart);

    const hasCAD = wb.shapes.some(s => s.op === 'add');
    if (!hasCAD) {
      wb.solution = { singular: true, reason: 'Empty CAD geometry — draw a 2D shape or pick a preset first!' };
      logs.push(formatLogLine(stamp(), 'ERROR', wb.solution.reason));
      wb.consoleLogs = logs;
      renderSolverConsoleUI();
      refreshUI();
      return;
    }

    logs.push(formatLogLine(
      stamp(),
      'GEOMETRY',
      `Part "${CAD_PRESETS[wb.preset]?.name || 'Custom 2D CAD'}" · ${wb.shapes.length} CSG primitives · Thickness t = ${wb.t_mm} mm`
    ));

    if (!wb.mesh || wb.meshDirty) {
      generateMeshFromCAD(false);
      if (wb.mesh) {
        logs.push(formatLogLine(
          stamp(),
          'MESH',
          `Auto-updated 2D CST mesh (h = ${wb.elemSize} mm, pattern = ${wb.meshPattern}): ${wb.mesh.nodes.length} nodes, ${wb.mesh.tris.length} triangles (${wb.mesh.nodes.length * 2} DOFs)`
        ));
      }
    } else {
      logs.push(formatLogLine(
        stamp(),
        'MESH',
        `Using valid CST mesh: ${wb.mesh.nodes.length} nodes, ${wb.mesh.tris.length} triangles, Avg AR = ${wb.qualityStats ? wb.qualityStats.avgAR.toFixed(2) : wb.meshQuality.avgAR.toFixed(2)}`
      ));
    }

    if (!wb.mesh) {
      wb.solution = { singular: true, reason: 'Failed to generate valid 2D mesh from current CAD shapes.' };
      logs.push(formatLogLine(stamp(), 'ERROR', wb.solution.reason));
      wb.consoleLogs = logs;
      renderSolverConsoleUI();
      refreshUI();
      return;
    }

    const mat = S.MATERIALS[wb.matKey] || S.MATERIALS.steel;
    const modeLabel = wb.analysisMode === 'plane_strain'
      ? '2D Plane Strain (ε_z = 0, σ_z = ν(σ_x+σ_y))'
      : '2D Plane Stress (σ_z = 0)';
    logs.push(formatLogLine(
      stamp(),
      'MATERIAL',
      `${mat.name}: E = ${(mat.E / 1e9).toFixed(1)} GPa, ν = ${mat.nu.toFixed(2)}, S_y = ${(mat.Sy / 1e6).toFixed(0)} MPa, ρ = ${mat.rho} kg/m³ · [D] = ${modeLabel}`
    ));

    const nFix = wb.mesh.nodes.filter(n => n.fixX || n.fixY).length;
    const nLoad = wb.mesh.nodes.filter(n => Math.hypot(n.fx, n.fy) > 1).length;
    logs.push(formatLogLine(
      stamp(),
      'SETUP',
      `${nFix} supported nodes, ${nLoad} force-loaded nodes · Self-Weight Gravity (9.81 m/s²): ${wb.gravityOn ? 'ENABLED (-Y body load)' : 'OFF'}`
    ));

    const sol = S.solveCustom2DMesh(wb.mesh, mat, wb.t_mm, {
      analysisMode: wb.analysisMode,
      gravity: wb.gravityOn,
      rho: mat.rho
    });
    wb.solution = sol;
    wb.meshDirty = false;
    wb.solDirty = false;
    wb.pinnedProbes = [];

    if (sol.singular) {
      logs.push(formatLogLine(stamp(), 'ERROR', sol.reason, 'err'));
      wb.consoleLogs = logs;
      renderSolverConsoleUI();
      refreshUI();
      updateElementTheoryCard(true);
      return;
    }

    logs.push(formatLogLine(
      stamp(),
      'SOLVE [K]',
      `Assembled & factorized ${sol.ndof}×${sol.ndof} stiffness matrix in ${sol.solveTimeMs.toFixed(2)} ms (CST 1-pt Gauss integration)`,
      'ok'
    ));
    logs.push(formatLogLine(
      stamp(),
      'EQUILIBR.',
      `ΣFx = ${sol.sumFx.toFixed(1)} N, ΣRx = ${sol.sumRx.toFixed(1)} N | ΣFy = ${sol.sumFy.toFixed(1)} N, ΣRy = ${sol.sumRy.toFixed(1)} N | Residual ||ΣF+ΣR|| = ${sol.eqResidualN.toExponential(2)} N`,
      sol.eqResidualN < 1e-3 ? 'ok' : 'warn'
    ));
    logs.push(formatLogLine(
      stamp(),
      'ENERGY',
      `Strain Energy U = ½{u}ᵀ{F} = ${sol.strainEnergyJ.toFixed(5)} J · Part Mass = ${(sol.totalMassKg * 1000).toFixed(1)} g${wb.gravityOn ? ` (Weight ${sol.gravityLoadN.toFixed(2)} N)` : ''}`
    ));
    logs.push(formatLogLine(
      stamp(),
      'RESULTS',
      `Peak σ_vm = ${sol.maxVM.toFixed(2)} MPa (Elem #${sol.maxElemIdx + 1}) · Max |u| = ${sol.maxDispMm.toFixed(4)} mm (Node #${sol.maxNodeIdx + 1}) · Min FoS = ${sol.minFoS > 50 ? '>50' : sol.minFoS.toFixed(2)}×`,
      sol.minFoS < 1.0 ? 'warn' : 'ok'
    ));

    wb.consoleLogs = logs;
    wb.stage = 'results';

    if (!wb.pathA || !wb.pathB) {
      computeSmartDefaultPath();
    }
    samplePathAB();
    wb.qualityStats = computeQualityStats(wb.mesh);

    renderQualityChart();
    renderPathChart();
    renderConvergenceChart();
    renderSolverConsoleUI();
    refreshUI();
    updateElementTheoryCard(true);
  }

  /* ---------- Smart Default Path A -> B Linearization & Sampling ---------- */
  function computeSmartDefaultPath() {
    if (!wb.mesh || !wb.mesh.nodes.length) {
      wb.pathA = null;
      wb.pathB = null;
      wb.pathSamples = [];
      return;
    }
    const nodes = wb.mesh.nodes;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach(n => {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    });

    // Anchor path through the peak Von Mises stress element centroid!
    let anchorX = 0.5 * (minX + maxX);
    let anchorY = 0.5 * (minY + maxY);
    if (wb.solution && !wb.solution.singular && wb.solution.elemStress[wb.solution.maxElemIdx]) {
      const [i, j, m] = wb.solution.elemStress[wb.solution.maxElemIdx].nodes;
      anchorX = (nodes[i].x + nodes[j].x + nodes[m].x) / 3;
      anchorY = (nodes[i].y + nodes[j].y + nodes[m].y) / 3;
    }

    const candidates = [
      { A: { x: anchorX, y: minY + 1 }, B: { x: anchorX, y: maxY - 1 } },
      { A: { x: minX + 1, y: anchorY }, B: { x: maxX - 1, y: anchorY } },
      { A: { x: minX + 4, y: minY + 4 }, B: { x: maxX - 4, y: maxY - 4 } }
    ];

    let best = candidates[0];
    let bestScore = -1;
    candidates.forEach(cand => {
      let hits = 0;
      for (let k = 0; k < 20; k++) {
        const f = k / 19;
        const px = cand.A.x + f * (cand.B.x - cand.A.x);
        const py = cand.A.y + f * (cand.B.y - cand.A.y);
        for (let e = 0; e < wb.mesh.tris.length; e++) {
          const [i, j, m] = wb.mesh.tris[e];
          const a = nodes[i], b = nodes[j], c = nodes[m];
          if (barycentricCoords(px, py, a.x, a.y, b.x, b.y, c.x, c.y)) { hits++; break; }
        }
      }
      const len = Math.hypot(cand.B.x - cand.A.x, cand.B.y - cand.A.y);
      const score = hits * 10 + Math.min(len, 180) * 0.05;
      if (score > bestScore) { bestScore = score; best = cand; }
    });

    wb.pathA = { x: best.A.x, y: best.A.y };
    wb.pathB = { x: best.B.x, y: best.B.y };
  }

  function samplePathAB() {
    const sol = wb.solution;
    if (!wb.mesh || !sol || sol.singular || !wb.pathA || !wb.pathB) {
      wb.pathSamples = [];
      return;
    }
    const nodes = wb.mesh.nodes;
    const tris = wb.mesh.tris;
    const ax = wb.pathA.x, ay = wb.pathA.y;
    const bx = wb.pathB.x, by = wb.pathB.y;
    const totalLen = Math.hypot(bx - ax, by - ay);
    if (totalLen < 1e-3) {
      wb.pathSamples = [];
      return;
    }

    const nSamples = 40;
    const samples = [];
    for (let k = 0; k < nSamples; k++) {
      const frac = k / (nSamples - 1);
      const px = ax + frac * (bx - ax);
      const py = ay + frac * (by - ay);
      const s = frac * totalLen;
      let hit = false;
      for (let e = 0; e < tris.length; e++) {
        const [i, j, m] = tris[e];
        const a = nodes[i], b = nodes[j], c = nodes[m];
        const w = barycentricCoords(px, py, a.x, a.y, b.x, b.y, c.x, c.y);
        if (w) {
          const vm = w[0] * sol.nodalVM[i] + w[1] * sol.nodalVM[j] + w[2] * sol.nodalVM[m];
          const disp = w[0] * sol.nodalDispMm[i] + w[1] * sol.nodalDispMm[j] + w[2] * sol.nodalDispMm[m];
          samples.push({ s, vm, disp, x: px, y: py, elemIdx: e });
          hit = true;
          break;
        }
      }
      if (!hit) {
        // Gap / cutout hole along section line: zero stress & disp so section discontinuity is visible
        samples.push({ s, vm: 0, disp: 0, x: px, y: py, elemIdx: -1 });
      }
    }
    wb.pathSamples = samples;
  }

  /* ---------- Diagnostic Canvas Renderers (Quality, Convergence, Path) ---------- */
  function renderQualityChart() {
    const c = document.getElementById('wb2QualCanvas');
    if (!c) return;
    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderQualityHistogram === 'function') {
      window.FEMMeshTheory.renderQualityHistogram(c, wb.qualityStats);
    }
  }

  function renderConvergenceChart() {
    const c = document.getElementById('wb2ConvCanvas');
    if (!c) return;
    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderConvergenceChart === 'function') {
      window.FEMMeshTheory.renderConvergenceChart(c, wb.convergencePts, {
        title: `2D h-Refinement (${wb.analysisMode === 'plane_strain' ? 'Plane Strain' : 'Plane Stress'})`
      });
    }
  }

  function renderPathChart() {
    const c = document.getElementById('wb2PathCanvas');
    if (!c) return;
    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderPathStressChart === 'function') {
      const lenMm = (wb.pathA && wb.pathB) ? Math.hypot(wb.pathB.x - wb.pathA.x, wb.pathB.y - wb.pathA.y) : 0;
      window.FEMMeshTheory.renderPathStressChart(c, wb.pathSamples, {
        title: lenMm > 0 ? `Section Path A → B (${lenMm.toFixed(1)} mm · 40 pts)` : 'Section Path A → B'
      });
    }
  }

  /* ---------- Exact Nested 1 -> k^2 Triangle h-Refinement Helper ---------- */
  function subdivideMesh2D(baseMesh, k) {
    if (k <= 1) {
      return {
        nodes: baseMesh.nodes.map(n => ({ ...n })),
        tris: baseMesh.tris.map(tr => tr.slice())
      };
    }
    const nodes = [];
    const keyMap = {};
    const getPt = (x, y, fixX, fixY) => {
      const key = Math.round(x * 100) + ',' + Math.round(y * 100);
      if (key in keyMap) {
        const idx = keyMap[key];
        if (fixX) nodes[idx].fixX = true;
        if (fixY) nodes[idx].fixY = true;
        return idx;
      }
      const id = nodes.length;
      nodes.push({ id, x, y, fixX: !!fixX, fixY: !!fixY, fx: 0, fy: 0 });
      keyMap[key] = id;
      return id;
    };

    const tris = [];
    baseMesh.tris.forEach(tr => {
      const a = baseMesh.nodes[tr[0]], b = baseMesh.nodes[tr[1]], c = baseMesh.nodes[tr[2]];
      const grid = [];
      for (let r = 0; r <= k; r++) {
        grid[r] = [];
        for (let s = 0; s <= k - r; s++) {
          const t = k - r - s;
          const wa = t / k, wb = s / k, wc = r / k;
          const x = wa * a.x + wb * b.x + wc * c.x;
          const y = wa * a.y + wb * b.y + wc * c.y;
          const fx = (t === k && a.fixX) || (s === k && b.fixX) || (r === k && c.fixX)
            || (r === 0 && a.fixX && b.fixX) || (s === 0 && a.fixX && c.fixX) || (t === 0 && b.fixX && c.fixX);
          const fy = (t === k && a.fixY) || (s === k && b.fixY) || (r === k && c.fixY)
            || (r === 0 && a.fixY && b.fixY) || (s === 0 && a.fixY && c.fixY) || (t === 0 && b.fixY && c.fixY);
          grid[r][s] = getPt(x, y, fx, fy);
        }
      }
      for (let r = 0; r < k; r++) {
        for (let s = 0; s < k - r; s++) {
          tris.push([grid[r][s], grid[r][s + 1], grid[r + 1][s]]);
          if (s + 1 < k - r) {
            tris.push([grid[r][s + 1], grid[r + 1][s + 1], grid[r + 1][s]]);
          }
        }
      }
    });

    // Consistently distribute total applied force along loaded vertices & loaded edges
    let totalFx = 0, totalFy = 0;
    baseMesh.nodes.forEach(n => { totalFx += (n.fx || 0); totalFy += (n.fy || 0); });
    const loadedIds = new Set();
    baseMesh.nodes.forEach(n => {
      if (Math.hypot(n.fx || 0, n.fy || 0) > 1) {
        const key = Math.round(n.x * 100) + ',' + Math.round(n.y * 100);
        if (key in keyMap) loadedIds.add(keyMap[key]);
      }
    });
    baseMesh.tris.forEach(tr => {
      const pairs = [[tr[0], tr[1]], [tr[1], tr[2]], [tr[2], tr[0]]];
      pairs.forEach(([ia, ib]) => {
        const n1 = baseMesh.nodes[ia], n2 = baseMesh.nodes[ib];
        if (Math.hypot(n1.fx || 0, n1.fy || 0) > 1 && Math.hypot(n2.fx || 0, n2.fy || 0) > 1) {
          for (let j = 1; j < k; j++) {
            const x = n1.x + (j / k) * (n2.x - n1.x);
            const y = n1.y + (j / k) * (n2.y - n1.y);
            const key = Math.round(x * 100) + ',' + Math.round(y * 100);
            if (key in keyMap) loadedIds.add(keyMap[key]);
          }
        }
      });
    });
    if (loadedIds.size > 0 && Math.hypot(totalFx, totalFy) > 1) {
      const fxE = totalFx / loadedIds.size, fyE = totalFy / loadedIds.size;
      loadedIds.forEach(id => { nodes[id].fx = fxE; nodes[id].fy = fyE; });
    }
    return { nodes, tris };
  }

  /* ---------- 1-Click ANSYS 2D Mesh Convergence Study (True Nested h-Refinement) ---------- */
  function runConvergence() {
    const hasCAD = wb.shapes.some(s => s.op === 'add');
    if (!hasCAD) return [];
    if (!wb.mesh || wb.meshDirty) generateMeshFromCAD(false);
    if (!wb.mesh) return [];

    const t0 = performance.now();
    const mat = S.MATERIALS[wb.matKey] || S.MATERIALS.steel;
    const usePresetBC = (wb.preset !== 'custom' && !wb.customBCEdited && !!CAD_PRESETS[wb.preset]);

    // Build a clean coarse base mesh (~28..40 nodes) and perform true nested 1->k^2 h-refinement!
    // Nested V_h1 ⊂ V_h2 ⊂ V_h3 ⊂ V_h4 eliminates voxel aliasing and yields authentic monotonic convergence.
    let baseBuilt = buildMeshGeometry(
      wb.shapes,
      20,
      wb.meshPattern === 'cross' ? 'alt' : wb.meshPattern,
      wb.snapCurves,
      usePresetBC ? 'preset' : 'transfer',
      wb.mesh,
      wb.preset,
      38
    );

    // If coarse base mesh missed a narrow preset load region (e.g. slanted edge of gussetPlate),
    // transfer BCs spatially from the active mesh so total applied force is preserved!
    if (baseBuilt && !wb.gravityOn && !baseBuilt.nodes.some(n => Math.hypot(n.fx || 0, n.fy || 0) > 1)) {
      baseBuilt = buildMeshGeometry(
        wb.shapes,
        20,
        wb.meshPattern === 'cross' ? 'alt' : wb.meshPattern,
        wb.snapCurves,
        'transfer',
        wb.mesh,
        wb.preset,
        38
      );
    }

    const points = [];
    const labels = ['Coarse', 'Medium', 'Fine', 'Ultra'];

    if (baseBuilt && baseBuilt.tris.length >= 6) {
      for (let k = 1; k <= 4; k++) {
        // Keep dense Gaussian elimination snappy (< 450 ms total)
        if (k === 4 && baseBuilt.nodes.length > 34) {
          // Still run 4th level if <= 42 nodes (~390 nodes -> ~120 ms), guard only very large meshes
          if (baseBuilt.nodes.length > 42) break;
        }
        const trialMesh = subdivideMesh2D(baseBuilt, k);
        const sol = S.solveCustom2DMesh(
          trialMesh,
          mat,
          wb.t_mm,
          { analysisMode: wb.analysisMode, gravity: wb.gravityOn, rho: mat.rho }
        );
        if (sol && !sol.singular) {
          // Use smoothed nodal peak Von Mises (matching ANSYS averaged nodal stress convergence)
          const peakNodalVM = sol.nodalVM.length ? Math.max(...sol.nodalVM) : sol.maxVM;
          points.push({
            label: labels[k - 1],
            elems: sol.nElem,
            dofs: sol.ndof,
            vmMax: peakNodalVM,
            elemVmMax: sol.maxVM,
            dispMax: sol.maxDispMm,
            strainEnergyJ: sol.strainEnergyJ,
            solveMs: sol.solveTimeMs
          });
        }
      }
    }

    // Fallback multi-h sweep if nested coarse base was under-constrained on an unusual tiny custom sketch
    if (points.length < 3) {
      points.length = 0;
      const sweepDefs = [
        { label: 'Coarse', h: 18, cap: 95 },
        { label: 'Medium', h: 13, cap: 155 },
        { label: 'Fine',   h: 9.5, cap: 215 },
        { label: 'Ultra',  h: 7.0, cap: 275 }
      ];
      for (let idx = 0; idx < sweepDefs.length; idx++) {
        const sw = sweepDefs[idx];
        const built = buildMeshGeometry(
          wb.shapes, sw.h, wb.meshPattern, wb.snapCurves,
          usePresetBC ? 'preset' : 'transfer', wb.mesh, wb.preset, sw.cap
        );
        if (!built) continue;
        const sol = S.solveCustom2DMesh(
          { nodes: built.nodes, tris: built.tris }, mat, wb.t_mm,
          { analysisMode: wb.analysisMode, gravity: wb.gravityOn, rho: mat.rho }
        );
        if (sol && !sol.singular) {
          const peakNodalVM = sol.nodalVM.length ? Math.max(...sol.nodalVM) : sol.maxVM;
          points.push({
            label: sw.label,
            elems: sol.nElem,
            dofs: sol.ndof,
            vmMax: peakNodalVM,
            elemVmMax: sol.maxVM,
            dispMax: sol.maxDispMm,
            strainEnergyJ: sol.strainEnergyJ,
            solveMs: sol.solveTimeMs
          });
        }
      }
    }

    points.sort((a, b) => a.elems - b.elems);
    wb.convergencePts = points;
    wb.qualityStats = computeQualityStats(wb.mesh);

    const totalMs = performance.now() - t0;
    let deltaStr = 'N/A';
    let convStatus = 'ok';
    if (points.length >= 2) {
      const prev = points[points.length - 2].vmMax;
      const last = points[points.length - 1].vmMax;
      const deltaPct = prev > 1e-6 ? Math.abs((last - prev) / prev) * 100 : 0;
      deltaStr = `${deltaPct.toFixed(2)}% (${deltaPct < 2 ? 'CONVERGED' : 'CONVERGING'})`;
      convStatus = deltaPct < 2 ? 'ok' : 'warn';
    }

    wb.consoleLogs = wb.consoleLogs.concat([
      formatLogLine(totalMs, 'CONVERGE', `${points.length}-step nested h-refinement complete in ${totalMs.toFixed(1)} ms · Final Δσ_vm = ${deltaStr}`, convStatus),
      ...points.map(p => formatLogLine(p.solveMs, 'SWEEP', `${p.label} (${p.elems} Tris, ${p.dofs} DOFs) · σ_vm = ${p.vmMax.toFixed(2)} MPa · |u|_max = ${p.dispMax.toFixed(4)} mm`))
    ]);

    // Auto-open convergence drawer if collapsed so student sees the live chart immediately
    const convCanvas = document.getElementById('wb2ConvCanvas');
    if (convCanvas) {
      const drawer = convCanvas.closest('details');
      if (drawer && !drawer.open) drawer.open = true;
    }

    renderQualityChart();
    renderConvergenceChart();
    renderSolverConsoleUI();
    return points;
  }

  /* ---------- Live Element Theory Card Updater (#wb2ElementTheory) ---------- */
  function updateElementTheoryCard(force) {
    const host = document.getElementById('wb2ElementTheory');
    if (!host) return;

    const activeIdx = wb.hoverTri >= 0 ? wb.hoverTri : wb.selectedTri;
    const sol = (wb.solution && !wb.solution.singular) ? wb.solution : null;
    const key = `${activeIdx}|${sol ? sol.solveTimeMs : 'none'}|${wb.mesh ? wb.mesh.tris.length : 0}|${wb.analysisMode}|${wb.gravityOn}`;
    if (!force && key === wb.lastRenderedCardKey) return;
    wb.lastRenderedCardKey = key;

    if (!wb.mesh || activeIdx < 0 || !wb.mesh.tris[activeIdx]) {
      if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderElementTheoryCard === 'function') {
        window.FEMMeshTheory.renderElementTheoryCard(host, null);
      } else {
        host.innerHTML = `<div class="mt-card"><div class="mt-insight">Hover or click any 2D CST triangle in the viewport above to inspect its exact corner nodes, 2D DOFs (u_x, u_y), 1-point Gauss centroid, Aspect Ratio, and strain/stress tensor in real time.</div></div>`;
      }
      return;
    }

    const [i, j, m] = wb.mesh.tris[activeIdx];
    const a = wb.mesh.nodes[i], b = wb.mesh.nodes[j], c = wb.mesh.nodes[m];
    const areaMm2 = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5;
    const qElem = wb.qualityStats && wb.qualityStats.perElem && wb.qualityStats.perElem[activeIdx];
    const es = sol && sol.elemStress[activeIdx] ? sol.elemStress[activeIdx] : null;
    const strain = sol && sol.elemStrains && sol.elemStrains[activeIdx] ? sol.elemStrains[activeIdx] : [0, 0, 0];

    const arVal = qElem ? qElem.aspectRatio : (es ? es.ar : 1);
    const skewVal = qElem ? qElem.skewness : 0;
    const isPlaneStrain = wb.analysisMode === 'plane_strain';

    let whyInsight;
    if (es) {
      const stressRatio = sol.maxVM > 1e-6 ? (es.vm / sol.maxVM) : 0;
      const hotspotNote = stressRatio > 0.85
        ? `Critical load-path hotspot (${(stressRatio * 100).toFixed(0)}% of peak σ_vm)! Refine mesh around here for higher accuracy.`
        : (stressRatio < 0.2 ? 'Low-stress zone — candidate for mass reduction / lightening cutout.' : 'Active load-transfer element carrying moderate internal force.');
      const modeNote = isPlaneStrain
        ? `Plane Strain locks out-of-plane strain ε_z = 0, inducing lateral constraint stress σ_zz = ν(σ_x+σ_y) = ${es.szz.toFixed(2)} MPa.`
        : `Plane Stress assumes thin plate thickness (t = ${wb.t_mm} mm) so σ_zz = 0 and material is free to thin out-of-plane via Poisson's ratio.`;
      const qualNote = arVal > 3.2
        ? ` Note: High aspect ratio (${arVal.toFixed(2)}) — slender CST triangles stiffen artificially.`
        : ` Clean triangle shape (AR ${arVal.toFixed(2)}) gives accurate constant-strain [B] approximation.`;
      whyInsight = `${hotspotNote} ${modeNote}${qualNote}`;
    } else {
      whyInsight = `This 3-node CST triangle has 6 total DOFs (2 per node: u_x, u_y). Its linear shape functions N₁, N₂, N₃ produce constant strain inside the element, integrated exactly at 1 centroid Gauss point. Click SOLVE to compute {ε} and {σ}.`;
    }

    const info = {
      dim: '2D',
      elemId: activeIdx + 1,
      elemType: 'CST Triangle (T3)',
      analysisLabel: isPlaneStrain ? '2D Plane Strain (ε_z = 0)' : '2D Plane Stress (σ_z = 0)',
      nodeIds: [i + 1, j + 1, m + 1],
      dofPerNode: 2,
      dofLabels: 'u_x, u_y',
      gaussCount: 1,
      areaOrVolLabel: 'Element Area',
      areaOrVolVal: `${areaMm2.toFixed(2)} mm²`,
      aspectRatio: arVal,
      skewness: skewVal,
      strainLines: es ? [
        `ε_xx = ${(strain[0] * 1e6).toFixed(1)} με`,
        `ε_yy = ${(strain[1] * 1e6).toFixed(1)} με`,
        `γ_xy = ${(strain[2] * 1e6).toFixed(1)} με`
      ] : ['Unsolved — click SOLVE STATIC FEA'],
      stressLines: es ? [
        `σ_xx = ${es.sxx.toFixed(2)} MPa`,
        `σ_yy = ${es.syy.toFixed(2)} MPa`,
        `τ_xy = ${es.txy.toFixed(2)} MPa`,
        `σ_zz = ${es.szz.toFixed(2)} MPa`
      ] : ['Pending solver run'],
      vmStressMPa: es ? es.vm : 0,
      fos: es ? es.fos : 99,
      shapeFormula: 'u(x,y) = Σ Nᵢ(x,y)·uᵢ  (i=1..3) · {ε} = [B]{uₑ} · {σ} = [D]{ε}',
      whyInsight
    };

    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderElementTheoryCard === 'function') {
      window.FEMMeshTheory.renderElementTheoryCard(host, info);
    } else {
      host.innerHTML = `<div class="mt-card"><div class="mt-head"><strong>Element #${info.elemId} · ${info.elemType}</strong><span>Nodes [${info.nodeIds.join(', ')}] · ${info.areaOrVolVal}</span></div><div class="mt-insight">${info.whyInsight}</div></div>`;
    }
  }

  /* ---------- Load Starter Engineering CAD Part & Auto-Solve ---------- */
  function loadPreset(key) {
    const pr = CAD_PRESETS[key];
    if (!pr) return;
    wb.preset = key;
    wb.shapes = JSON.parse(JSON.stringify(pr.shapes));
    wb.matKey = pr.mat;
    wb.t_mm = pr.t_mm;
    wb.elemSize = pr.elemSize;
    wb.polyDraft = [];
    wb.mesh = null;
    wb.pathA = null;
    wb.pathB = null;
    wb.convergencePts = [];
    wb.pinnedProbes = [];
    wb.selectedTri = -1;
    wb.hoverTri = -1;
    wb.customBCEdited = false;
    generateMeshFromCAD(true);
    solveWorkbench();
  }

  /* ---------- Import External 2D SVG CAD Drawing ---------- */
  function handleSVGUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(reader.result, 'image/svg+xml');
        const svg = doc.querySelector('svg');
        if (!svg) return;
        let vb = [0, 0, 240, 140];
        if (svg.getAttribute('viewBox')) {
          const p = svg.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number);
          if (p.length === 4 && p[2] > 0 && p[3] > 0) vb = p;
        } else {
          const sw = parseFloat(svg.getAttribute('width')) || 240;
          const sh = parseFloat(svg.getAttribute('height')) || 140;
          vb = [0, 0, sw, sh];
        }
        const scale = Math.min(200 / vb[2], 110 / vb[3]);
        const ox = 20 + (200 - vb[2] * scale) / 2;
        const oy = 15 + (110 - vb[3] * scale) / 2;
        const mapX = x => ox + (x - vb[0]) * scale;
        const mapY = y => H_MM - (oy + (y - vb[1]) * scale);

        const parsed = [];
        const isCut = (el) => {
          const fl = (el.getAttribute('fill') || '').toLowerCase();
          return fl === '#fff' || fl === '#ffffff' || fl === 'white' || el.dataset.op === 'cut';
        };
        svg.querySelectorAll('rect').forEach(el => {
          const x = parseFloat(el.getAttribute('x') || 0);
          const y = parseFloat(el.getAttribute('y') || 0);
          const w = parseFloat(el.getAttribute('width') || 0);
          const h = parseFloat(el.getAttribute('height') || 0);
          if (w > 1 && h > 1 && !(w >= vb[2] * 0.98 && h >= vb[3] * 0.98)) {
            parsed.push({ type: 'rect', op: isCut(el) ? 'cut' : 'add', x: mapX(x), y: mapY(y + h), w: w * scale, h: h * scale });
          }
        });
        svg.querySelectorAll('circle').forEach(el => {
          const cx = parseFloat(el.getAttribute('cx') || 0);
          const cy = parseFloat(el.getAttribute('cy') || 0);
          const r = parseFloat(el.getAttribute('r') || 0);
          if (r > 0.5) {
            parsed.push({ type: 'circle', op: isCut(el) ? 'cut' : 'add', cx: mapX(cx), cy: mapY(cy), r: r * scale });
          }
        });
        svg.querySelectorAll('polygon').forEach(el => {
          const raw = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
          const pts = [];
          for (let i = 0; i + 1 < raw.length; i += 2) pts.push({ x: mapX(raw[i]), y: mapY(raw[i + 1]) });
          if (pts.length >= 3) parsed.push({ type: 'poly', op: isCut(el) ? 'cut' : 'add', pts });
        });

        if (parsed.length) {
          wb.preset = 'custom';
          wb.shapes = parsed;
          wb.mesh = null;
          wb.solution = null;
          wb.pathA = null;
          wb.pathB = null;
          wb.stage = 'cad';
          markCadDirty();
          generateMeshFromCAD(false);
          refreshUI();
        }
      } catch (_) {}
    };
    reader.readAsText(file);
  }

  /* ---------- Canvas Viewport Mapping (860×490 <-> 240×140 mm) ---------- */
  function getVP(w, h) {
    const padL = 48, padR = 96, padT = 38, padB = 42;
    const sc = Math.min((w - padL - padR) / W_MM, (h - padT - padB) / H_MM);
    const ox = padL + ((w - padL - padR) - W_MM * sc) / 2;
    const oy = padT + ((h - padT - padB) + H_MM * sc) / 2;
    return {
      sc, ox, oy,
      toPx: (xMm, yMm) => [ox + xMm * sc, oy - yMm * sc],
      toMm: (px, py) => [(px - ox) / sc, (oy - py) / sc]
    };
  }

  function snapMm(v) { return Math.round(v / 5) * 5; }

  function getCurrentLoadFactor() {
    if (wb.animOn && !wb.reducedMotion) {
      // Smooth 0% -> 100% sinusoidal load ramp (starts at 100% when t = 0)
      return 0.5 + 0.5 * Math.cos(wb.t * 2.1);
    }
    return 1.0;
  }

  function computeDefMag(sol, loadFactor) {
    if (!sol || sol.singular) return 0;
    const maxD = Math.max(1e-6, sol.maxDispMm);
    if (wb.scaleMode === '1x') return 1.0 * loadFactor;
    if (wb.scaleMode === '5x') return 5.0 * loadFactor;
    if (wb.scaleMode === '20x') return 20.0 * loadFactor;
    if (wb.scaleMode === '50x') return 50.0 * loadFactor;
    return (10.5 / maxD) * wb.defScale * loadFactor;
  }

  function getTriScreenVerts(e, vp, mesh, sol, defMag, eFrac) {
    const [i, j, m] = mesh.tris[e];
    const nodePx = (idx) => {
      const n = mesh.nodes[idx];
      const ux = sol ? sol.u[2 * idx] * 1000 * defMag : 0;
      const uy = sol ? sol.u[2 * idx + 1] * 1000 * defMag : 0;
      return vp.toPx(n.x + ux, n.y + uy);
    };
    const raw1 = nodePx(i);
    const raw2 = nodePx(j);
    const raw3 = nodePx(m);
    const cx = (raw1[0] + raw2[0] + raw3[0]) / 3;
    const cy = (raw1[1] + raw2[1] + raw3[1]) / 3;

    if (eFrac <= 0.002) {
      return { p1: raw1, p2: raw2, p3: raw3, raw1, raw2, raw3, cx, cy };
    }
    // Pull each triangle inward around its centroid so every adjacent pair separates cleanly
    const shrink = eFrac * 0.65;
    const p1 = [raw1[0] + (cx - raw1[0]) * shrink, raw1[1] + (cy - raw1[1]) * shrink];
    const p2 = [raw2[0] + (cx - raw2[0]) * shrink, raw2[1] + (cy - raw2[1]) * shrink];
    const p3 = [raw3[0] + (cx - raw3[0]) * shrink, raw3[1] + (cy - raw3[1]) * shrink];
    return { p1, p2, p3, raw1, raw2, raw3, cx, cy };
  }

  function drawDofArrow(ctx, x, y, dx, dy, color, label) {
    const ex = x + dx, ey = y + dy;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(ang - 0.5) * 5.2, ey - Math.sin(ang - 0.5) * 5.2);
    ctx.lineTo(ex - Math.cos(ang + 0.5) * 5.2, ey - Math.sin(ang + 0.5) * 5.2);
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.font = '700 8.5px "Geist Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, ex + (dx > 0 ? 3 : -14), ey + (dy < 0 ? -2 : 3));
    }
    ctx.restore();
  }

  /* ---------- Render Main ANSYS 2D Workbench Canvas (Day + Obsidian Night) ---------- */
  function drawWorkbench() {
    const c = document.getElementById('wbCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(LOGICAL_W * dpr);
    const targetH = Math.round(LOGICAL_H * dpr);
    if (c.width !== targetW || c.height !== targetH) {
      c.width = targetW;
      c.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = LOGICAL_W, h = LOGICAL_H;
    const vp = getVP(w, h);
    const dark = isDarkTheme();

    // Theme-aware flat B4 CAD/FEA canvas palette
    const P = dark ? {
      bg: '#000000',
      gridMinor: 'rgba(255, 255, 255, 0.06)',
      gridBorder: '#272727',
      rulerTxt: '#71717A',
      stageTxt: '#E4E4E7',
      cadFill: 'rgba(96, 165, 250, 0.16)',
      cadStroke: '#60A5FA',
      cutFill: '#000000',
      cutStroke: '#FB7185',
      meshFill: 'rgba(96, 165, 250, 0.15)',
      meshStroke: 'rgba(96, 165, 250, 0.54)',
      solvedWire: 'rgba(0, 0, 0, 0.36)',
      ghostWire: 'rgba(228, 228, 231, 0.22)',
      thread: 'rgba(161, 161, 170, 0.45)',
      nodeDot: '#E4E4E7',
      nodeRing: '#181818',
      cbBorder: '#313131',
      cbText: '#F5F5F5',
      cbUnit: '#A1A1AA',
      hudBg: '#181818',
      hudLine: '#272727',
      hudText: '#A1A1AA',
      hudProbe: '#60A5FA',
      idBg: '#181818',
      idTxt: '#F5F5F5',
      idBorder: '#313131',
      activeBorder: '#FBBF24',
      uxCol: '#34D399',
      uyCol: '#60A5FA',
      pillBg: '#181818',
      pillBorder: '#272727',
      pillText: '#F5F5F5'
    } : {
      bg: '#F8FAFC',
      gridMinor: 'rgba(15, 23, 42, 0.065)',
      gridBorder: 'rgba(15, 23, 42, 0.20)',
      rulerTxt: '#64748B',
      stageTxt: '#0F172A',
      cadFill: 'rgba(29, 78, 216, 0.13)',
      cadStroke: '#1D4ED8',
      cutFill: '#F8FAFC',
      cutStroke: '#E11D48',
      meshFill: 'rgba(29, 78, 216, 0.12)',
      meshStroke: 'rgba(29, 78, 216, 0.48)',
      solvedWire: 'rgba(15, 23, 42, 0.24)',
      ghostWire: 'rgba(15, 23, 42, 0.20)',
      thread: 'rgba(71, 85, 105, 0.48)',
      nodeDot: '#0F172A',
      nodeRing: '#FFFFFF',
      cbBorder: 'rgba(15, 23, 42, 0.24)',
      cbText: '#0F172A',
      cbUnit: '#475569',
      hudBg: 'rgba(241, 245, 249, 0.96)',
      hudLine: 'rgba(15, 23, 42, 0.10)',
      hudText: '#475569',
      hudProbe: '#1D4ED8',
      idBg: 'rgba(255, 255, 255, 0.94)',
      idTxt: '#0F172A',
      idBorder: 'rgba(15, 23, 42, 0.20)',
      activeBorder: '#D97706',
      uxCol: '#059669',
      uyCol: '#1D4ED8',
      pillBg: 'rgba(255, 255, 255, 0.92)',
      pillBorder: 'rgba(15, 23, 42, 0.14)',
      pillText: '#0F172A'
    };

    // Crisp flat engineering viewport background
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, w, h);

    // Millimeter engineering grid (10 mm minor, 40/20 mm labeled)
    ctx.strokeStyle = P.gridMinor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W_MM; x += 10) {
      const a = vp.toPx(x, 0), b = vp.toPx(x, H_MM);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    for (let y = 0; y <= H_MM; y += 10) {
      const a = vp.toPx(0, y), b = vp.toPx(W_MM, y);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();

    // Workspace ruler border
    const bl = vp.toPx(0, 0), tr = vp.toPx(W_MM, H_MM);
    ctx.strokeStyle = P.gridBorder;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bl[0], tr[1], tr[0] - bl[0], bl[1] - tr[1]);

    ctx.fillStyle = P.rulerTxt;
    ctx.font = '600 9.5px "Geist Mono", "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= W_MM; x += 40) {
      const p = vp.toPx(x, 0);
      ctx.fillText(`${x}`, p[0], p[1] + 14);
    }
    ctx.textAlign = 'right';
    for (let y = 0; y <= H_MM; y += 20) {
      const p = vp.toPx(0, y);
      ctx.fillText(`${y}`, p[0] - 6, p[1] + 3);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = P.stageTxt;
    ctx.font = '600 10.5px "Geist", "Plus Jakarta Sans", sans-serif';
    const modeTag = wb.analysisMode === 'plane_strain' ? 'PLANE STRAIN (εz=0)' : 'PLANE STRESS (σz=0)';
    const stageLbl = {
      cad: 'STEP 1 · 2D CAD MODELER (CLICK & DRAG TO DRAW SOLIDS OR CUT HOLES)',
      material: `STEP 2 · ENGINEERING DATA (${modeTag}${wb.gravityOn ? ' + GRAVITY' : ''})`,
      mesh: 'STEP 3 · 2D CST MESH (HOVER/CLICK ANY TRIANGLE TO INSPECT NODES & DOFs)',
      setup: 'STEP 4 · BOUNDARY CONDITIONS (DRAG BOX TO APPLY SUPPORTS & FORCES)',
      results: `STEP 5 · ANSYS 2D POST-PROCESSOR · ${modeTag}${wb.gravityOn ? ' + 1g GRAVITY' : ''}`
    }[wb.stage];
    ctx.fillText(stageLbl, 16, 20);

    if (wb.animOn && !wb.reducedMotion) wb.t += 0.032;
    const loadFactor = getCurrentLoadFactor();

    // 1. In CAD stage (or when no mesh yet): draw crisp CAD solid & cutout shapes
    if (wb.stage === 'cad' || !wb.mesh) {
      wb.shapes.forEach((sh) => {
        ctx.save();
        if (sh.op === 'add') {
          ctx.fillStyle = P.cadFill;
          ctx.strokeStyle = P.cadStroke;
          ctx.lineWidth = 2.1;
        } else {
          ctx.fillStyle = P.cutFill;
          ctx.strokeStyle = P.cutStroke;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
        }
        ctx.beginPath();
        if (sh.type === 'rect') {
          const p0 = vp.toPx(sh.x, sh.y + sh.h);
          ctx.rect(p0[0], p0[1], sh.w * vp.sc, sh.h * vp.sc);
        } else if (sh.type === 'circle') {
          const pc = vp.toPx(sh.cx, sh.cy);
          ctx.arc(pc[0], pc[1], sh.r * vp.sc, 0, Math.PI * 2);
        } else if (sh.type === 'poly' && sh.pts.length >= 2) {
          sh.pts.forEach((pt, idx) => {
            const pp = vp.toPx(pt.x, pt.y);
            if (idx === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
          });
          ctx.closePath();
        }
        ctx.fill(); ctx.stroke(); ctx.restore();
      });

      if (wb.polyDraft.length) {
        ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2; ctx.beginPath();
        wb.polyDraft.forEach((pt, idx) => {
          const pp = vp.toPx(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
        });
        if (wb.cursorMm) {
          const cp = vp.toPx(snapMm(wb.cursorMm[0]), snapMm(wb.cursorMm[1]));
          ctx.lineTo(cp[0], cp[1]);
        }
        ctx.stroke();
        wb.polyDraft.forEach(pt => {
          const pp = vp.toPx(pt.x, pt.y);
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.arc(pp[0], pp[1], 4.5, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    // 2. Draw 2D Mesh, Exploded X-Ray Lens & Solved FEA Contours
    if (wb.mesh && wb.stage !== 'cad') {
      const mesh = wb.mesh;
      const sol = (wb.stage === 'results' && wb.solution && !wb.solution.singular) ? wb.solution : null;
      const defMag = computeDefMag(sol, loadFactor);
      const eFrac = Math.max(0, Math.min(0.36, wb.explodePct / 100));
      const activeTri = wb.hoverTri >= 0 ? wb.hoverTri : wb.selectedTri;

      const nPt = (idx) => {
        const n = mesh.nodes[idx];
        const ux = sol ? sol.u[2 * idx] * 1000 * defMag : 0;
        const uy = sol ? sol.u[2 * idx + 1] * 1000 * defMag : 0;
        return vp.toPx(n.x + ux, n.y + uy);
      };

      // Undeformed wireframe overlay during Results
      if (sol && wb.showUndeformed && defMag > 1e-4) {
        ctx.save();
        ctx.strokeStyle = P.ghostWire;
        ctx.lineWidth = 0.85;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        mesh.tris.forEach(tr => {
          const a = vp.toPx(mesh.nodes[tr[0]].x, mesh.nodes[tr[0]].y);
          const b = vp.toPx(mesh.nodes[tr[1]].x, mesh.nodes[tr[1]].y);
          const d = vp.toPx(mesh.nodes[tr[2]].x, mesh.nodes[tr[2]].y);
          ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
        });
        ctx.stroke();
        ctx.restore();
      }

      // Field range for contour mapping (or Mesh Quality View)
      let fMin = 0, fMax = 1, unit = 'MPa', invCol = false;
      if (wb.showQualityView) {
        fMin = 0; fMax = 1; unit = 'Qual';
      } else if (sol) {
        if (wb.field === 'vm') { fMax = Math.max(0.1, sol.maxVM); unit = 'MPa'; }
        else if (wb.field === 'disp') { fMax = Math.max(0.001, sol.maxDispMm); unit = 'mm'; }
        else if (wb.field === 'sxx') { fMax = Math.max(0.1, sol.maxSxx); fMin = -fMax; unit = 'MPa'; }
        else if (wb.field === 'syy') { fMax = Math.max(0.1, sol.maxSyy); fMin = -fMax; unit = 'MPa'; }
        else if (wb.field === 'szz') {
          let mSzz = 0.1;
          sol.elemStress.forEach(es => { if (Math.abs(es.szz) > mSzz) mSzz = Math.abs(es.szz); });
          fMax = mSzz; fMin = -mSzz; unit = 'MPa';
        }
        else if (wb.field === 'txy') { fMax = Math.max(0.1, sol.maxTxy); fMin = -fMax; unit = 'MPa'; }
        else if (wb.field === 'sig1') { fMax = Math.max(0.1, sol.maxSig1); fMin = -fMax * 0.4; unit = 'MPa'; }
        else if (wb.field === 'fos') { fMin = 0; fMax = 10; unit = 'FoS'; invCol = true; }
      }

      // Precompute triangle screen geometry once for this frame
      const triGeoms = new Array(mesh.tris.length);
      for (let e = 0; e < mesh.tris.length; e++) {
        triGeoms[e] = getTriScreenVerts(e, vp, mesh, sol, defMag, eFrac);
      }

      // Exploded view: subtle dashed shared-node connector threads showing node continuity!
      if (eFrac > 0.004) {
        ctx.save();
        ctx.strokeStyle = P.thread;
        ctx.lineWidth = 0.9;
        ctx.setLineDash([2.5, 2.5]);
        ctx.beginPath();
        for (let e = 0; e < mesh.tris.length; e++) {
          const g = triGeoms[e];
          ctx.moveTo(g.p1[0], g.p1[1]); ctx.lineTo(g.raw1[0], g.raw1[1]);
          ctx.moveTo(g.p2[0], g.p2[1]); ctx.lineTo(g.raw2[0], g.raw2[1]);
          ctx.moveTo(g.p3[0], g.p3[1]); ctx.lineTo(g.raw3[0], g.raw3[1]);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw every 2D CST triangle
      const qPerElem = wb.qualityStats && wb.qualityStats.perElem;
      for (let e = 0; e < mesh.tris.length; e++) {
        const [i, j, m] = mesh.tris[e];
        const g = triGeoms[e];
        if (wb.showQualityView && qPerElem && qPerElem[e]) {
          ctx.fillStyle = qualityColor(qPerElem[e].quality);
        } else if (sol) {
          let val = 0;
          if (wb.field === 'vm') val = (sol.nodalVM[i] + sol.nodalVM[j] + sol.nodalVM[m]) / 3;
          else if (wb.field === 'disp') val = (sol.nodalDispMm[i] + sol.nodalDispMm[j] + sol.nodalDispMm[m]) / 3;
          else if (wb.field === 'sxx') val = sol.elemStress[e].sxx;
          else if (wb.field === 'syy') val = sol.elemStress[e].syy;
          else if (wb.field === 'szz') val = sol.elemStress[e].szz;
          else if (wb.field === 'txy') val = sol.elemStress[e].txy;
          else if (wb.field === 'sig1') val = sol.elemStress[e].sig1;
          else if (wb.field === 'fos') val = Math.min(10, sol.elemStress[e].fos);
          ctx.fillStyle = contourColor((val - fMin) / Math.max(1e-9, fMax - fMin), invCol);
        } else {
          ctx.fillStyle = P.meshFill;
        }
        ctx.beginPath();
        ctx.moveTo(g.p1[0], g.p1[1]);
        ctx.lineTo(g.p2[0], g.p2[1]);
        ctx.lineTo(g.p3[0], g.p3[1]);
        ctx.closePath();
        ctx.fill();

        if (wb.showWire || !sol || eFrac > 0.004 || wb.showQualityView) {
          ctx.strokeStyle = (sol || wb.showQualityView) ? P.solvedWire : P.meshStroke;
          ctx.lineWidth = eFrac > 0.004 ? 1.05 : 0.85;
          ctx.stroke();
        }

        // Gauss Integration Centroid Dot (1-point quadrature for linear CST)
        if (wb.showGauss) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
          ctx.beginPath(); ctx.arc(g.cx, g.cy, 4.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.arc(g.cx, g.cy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Draw Shared Global Nodes, Node IDs & 2D DOFs (u_x, u_y), Supports & Force Arrows
      const labeledPts = [];
      mesh.nodes.forEach((n, idx) => {
        const p = nPt(idx);
        const showDot = wb.showNodes || wb.showNodeIdsDofs || wb.stage === 'mesh' || wb.stage === 'setup' || eFrac > 0.004;
        if (showDot) {
          ctx.fillStyle = wb.showNodeIdsDofs ? P.uyCol : P.nodeDot;
          ctx.beginPath(); ctx.arc(p[0], p[1], wb.showNodeIdsDofs ? 2.8 : 2.1, 0, Math.PI * 2); ctx.fill();
        }

        // Node IDs & 2D DOF arrows (smart spatial thinning so labels stay crisp)
        if (wb.showNodeIdsDofs) {
          const tooClose = labeledPts.some(lp => Math.hypot(lp[0] - p[0], lp[1] - p[1]) < 36);
          if (!tooClose) {
            labeledPts.push(p);
            if (!n.fixX) drawDofArrow(ctx, p[0], p[1], 13, 0, P.uxCol);
            if (!n.fixY) drawDofArrow(ctx, p[0], p[1], 0, -13, P.uyCol);
            const lbl = `N${idx + 1}`;
            ctx.font = '600 8.5px "Geist Mono", "JetBrains Mono", monospace';
            const tw = ctx.measureText(lbl).width + 6;
            ctx.fillStyle = P.idBg;
            ctx.strokeStyle = P.idBorder;
            ctx.lineWidth = 0.8;
            ctx.fillRect(p[0] + 4, p[1] + 3, tw, 12);
            ctx.strokeRect(p[0] + 4, p[1] + 3, tw, 12);
            ctx.fillStyle = P.idTxt;
            ctx.textAlign = 'left';
            ctx.fillText(lbl, p[0] + 7, p[1] + 12);
          }
        }

        // Fixed / Roller Supports
        if (n.fixX || n.fixY) {
          ctx.fillStyle = (n.fixX && n.fixY) ? '#0EA5E9' : '#10B981';
          ctx.strokeStyle = dark ? '#000000' : '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.fillRect(p[0] - 4.5, p[1] - 4.5, 9, 9);
          ctx.strokeRect(p[0] - 4.5, p[1] - 4.5, 9, 9);
        }

        // Applied Force Vector Arrows
        const fMag = Math.hypot(n.fx, n.fy);
        if (fMag > 1) {
          const ang = Math.atan2(-n.fy, n.fx);
          const len = 26;
          const sx = p[0] - Math.cos(ang) * len, sy = p[1] - Math.sin(ang) * len;
          ctx.strokeStyle = '#E11D48'; ctx.fillStyle = '#E11D48'; ctx.lineWidth = 2.3;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(p[0] - Math.cos(ang) * 5, p[1] - Math.sin(ang) * 5); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(p[0] - Math.cos(ang - 0.45) * 8, p[1] - Math.sin(ang - 0.45) * 8);
          ctx.lineTo(p[0] - Math.cos(ang + 0.45) * 8, p[1] - Math.sin(ang + 0.45) * 8);
          ctx.closePath(); ctx.fill();
        }
      });

      // Gravity acceleration indicator badge inside viewport when self-weight enabled
      if (wb.gravityOn) {
        const gx = bl[0] + 14, gy = tr[1] + 16;
        ctx.save();
        ctx.fillStyle = P.pillBg;
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.2;
        ctx.fillRect(gx, gy, 108, 22);
        ctx.strokeRect(gx, gy, 108, 22);
        ctx.fillStyle = '#D97706';
        ctx.font = '700 9.5px "Geist Mono", "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('↓ g = 9.81 m/s²', gx + 7, gy + 14);
        ctx.restore();
      }

      // Highlighted Hovered / Selected Triangle (Live 2D Mesh Theory X-Ray Focus!)
      if (activeTri >= 0 && triGeoms[activeTri]) {
        const g = triGeoms[activeTri];
        const [ni, nj, nm] = mesh.tris[activeTri];
        const cornerNodes = [
          { idx: ni, pt: g.p1 },
          { idx: nj, pt: g.p2 },
          { idx: nm, pt: g.p3 }
        ];

        ctx.save();
        // Thick accent outline
        ctx.strokeStyle = P.activeBorder;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(g.p1[0], g.p1[1]);
        ctx.lineTo(g.p2[0], g.p2[1]);
        ctx.lineTo(g.p3[0], g.p3[1]);
        ctx.closePath();
        ctx.stroke();

        // Glowing amber Gauss integration centroid dot
        ctx.fillStyle = 'rgba(245, 158, 11, 0.34)';
        ctx.beginPath(); ctx.arc(g.cx, g.cy, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = dark ? '#111111' : '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(g.cx, g.cy, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Corner node rings, IDs & 2D DOF arrows (u_x green, u_y blue)
        cornerNodes.forEach((cn, k) => {
          const [px, py] = cn.pt;
          drawDofArrow(ctx, px, py, 16, 0, P.uxCol, k === 0 ? 'uₓ' : '');
          drawDofArrow(ctx, px, py, 0, -16, P.uyCol, k === 0 ? 'uᵧ' : '');

          ctx.fillStyle = P.activeBorder;
          ctx.strokeStyle = dark ? '#111111' : '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

          const idText = `N${cn.idx + 1}`;
          ctx.font = '700 9px "Geist Mono", "JetBrains Mono", monospace';
          const tw = ctx.measureText(idText).width + 8;
          const bx = px - tw / 2, by = py + 7;
          ctx.fillStyle = P.idBg;
          ctx.strokeStyle = P.activeBorder;
          ctx.lineWidth = 1;
          ctx.fillRect(bx, by, tw, 13);
          ctx.strokeRect(bx, by, tw, 13);
          ctx.fillStyle = P.idTxt;
          ctx.textAlign = 'center';
          ctx.fillText(idText, px, by + 10);
        });
        ctx.restore();
      }

      // Interactive Section Path Linearization A -> B Overlay
      if (wb.showPath && wb.pathA && wb.pathB) {
        const pa = vp.toPx(wb.pathA.x, wb.pathA.y);
        const pb = vp.toPx(wb.pathB.x, wb.pathB.y);
        ctx.save();
        ctx.strokeStyle = dark ? '#F8FAFC' : '#0F172A';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 4]);
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
        ctx.setLineDash([]);

        // Intermediate sample ticks
        for (let k = 1; k < 8; k++) {
          const f = k / 8;
          const tx = pa[0] + f * (pb[0] - pa[0]);
          const ty = pa[1] + f * (pb[1] - pa[1]);
          ctx.fillStyle = '#0EA5E9';
          ctx.beginPath(); ctx.arc(tx, ty, 2.3, 0, Math.PI * 2); ctx.fill();
        }

        const drawHandle = (pt, lbl, col) => {
          ctx.fillStyle = col;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 10.5px "Geist Mono", "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, pt[0], pt[1] + 3.8);
        };
        drawHandle(pa, 'A', '#1D4ED8');
        drawHandle(pb, 'B', '#0D9488');
        ctx.restore();
      }

      // ANSYS-Style MAX & MIN Callout Flags + User Pinned Probes + Colorbar
      if (sol || wb.showQualityView) {
        if (sol && wb.showProbes && !wb.showQualityView) {
          const drawFlag = (px, py, text, bgCol, offsetY) => {
            ctx.save();
            ctx.fillStyle = bgCol;
            ctx.beginPath(); ctx.arc(px, py, 4.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.font = '700 9.5px "Geist Mono", "JetBrains Mono", monospace';
            const bw = ctx.measureText(text).width + 12;
            const bx = Math.min(w - 108 - bw, Math.max(16, px + 10));
            const by = Math.max(36, Math.min(h - 54, py - 24 + (offsetY || 0)));
            ctx.strokeStyle = bgCol; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by + 10); ctx.stroke();
            ctx.fillStyle = bgCol;
            ctx.fillRect(bx, by, bw, 19);
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'left';
            ctx.fillText(text, bx + 6, by + 13);
            ctx.restore();
          };

          if (wb.field === 'disp') {
            const pMax = nPt(sol.maxDispNode);
            drawFlag(pMax[0], pMax[1], `MAX ${sol.maxDispMm.toFixed(3)}mm`, '#E11D48', 0);
          } else {
            const pMax = nPt(sol.maxVMNode);
            const pMin = nPt(sol.minVMNode);
            drawFlag(pMax[0], pMax[1], `MAX ${sol.maxVM.toFixed(1)} MPa`, '#E11D48', 0);
            drawFlag(pMin[0], pMin[1], `MIN ${sol.nodalVM[sol.minVMNode].toFixed(1)} MPa`, '#1D4ED8', 8);
          }

          // Click-to-pin stress probes
          wb.pinnedProbes.forEach(pr => {
            const g = triGeoms[pr.elemIdx];
            const es = sol.elemStress[pr.elemIdx];
            if (!g || !es) return;
            drawFlag(g.cx, g.cy, `E#${es.id}: ${es.vm.toFixed(1)} MPa`, '#0F766E', -4);
          });
        }

        // Right-Side Vertical ANSYS Colorbar
        const cbx = w - 74, cby = 54, cbw = 16, cbh = 330;
        for (let k = 0; k < cbh; k++) {
          const tCol = 1 - k / cbh;
          ctx.fillStyle = wb.showQualityView ? qualityColor(tCol) : contourColor(tCol, invCol);
          ctx.fillRect(cbx, cby + k, cbw, 2);
        }
        ctx.strokeStyle = P.cbBorder;
        ctx.lineWidth = 1;
        ctx.strokeRect(cbx, cby, cbw, cbh);

        ctx.fillStyle = P.cbText;
        ctx.font = '600 9.5px "Geist Mono", "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        for (let k = 0; k <= 5; k++) {
          const v = fMax - (k / 5) * (fMax - fMin);
          ctx.fillText(v.toFixed(fMax <= 1.05 ? 2 : (fMax < 5 ? 2 : 1)), cbx + cbw + 6, cby + (k / 5) * cbh + 3);
        }
        ctx.fillStyle = P.cbUnit;
        ctx.textAlign = 'center';
        ctx.fillText(unit, cbx + cbw / 2, cby - 10);
      }

      // Top-Right Live Scale / Load Ramp Status Pill
      if (sol) {
        const effScale = Math.round(defMag);
        const pillText = wb.animOn && !wb.reducedMotion
          ? `LOAD ${Math.round(loadFactor * 100)}% · ${wb.scaleMode.toUpperCase()} (${effScale}×)`
          : `SCALE ${wb.scaleMode.toUpperCase()} (${effScale}×)${wb.explodePct > 0 ? ` · EXPLODE ${wb.explodePct}%` : ''}`;
        ctx.save();
        ctx.font = '600 9.5px "Geist Mono", "JetBrains Mono", monospace';
        const pw = ctx.measureText(pillText).width + 14;
        const px = tr[0] - pw - 6, py = tr[1] + 6;
        ctx.fillStyle = P.pillBg;
        ctx.strokeStyle = P.pillBorder;
        ctx.lineWidth = 1;
        ctx.fillRect(px, py, pw, 20);
        ctx.strokeRect(px, py, pw, 20);
        ctx.fillStyle = P.pillText;
        ctx.textAlign = 'left';
        ctx.fillText(pillText, px + 7, py + 13);
        ctx.restore();
      }
    }

    // 3. Active Rubber-Band Drag Preview (CAD Drawing or Setup Selection Box)
    if (wb.drag) {
      const a = vp.toPx(wb.drag.x0, wb.drag.y0);
      const b = vp.toPx(wb.drag.x1, wb.drag.y1);
      ctx.save();
      if (wb.stage === 'cad' && wb.cadTool === 'holeCut') {
        const rad = Math.hypot(b[0] - a[0], b[1] - a[1]);
        ctx.strokeStyle = '#E11D48'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(a[0], a[1], rad, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = wb.stage === 'setup' ? '#D97706' : (wb.cadTool === 'slotCut' ? '#E11D48' : '#059669');
        ctx.fillStyle = wb.stage === 'setup' ? 'rgba(217,119,6,0.14)' : 'rgba(5,150,105,0.14)';
        ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
        const rx = Math.min(a[0], b[0]), ry = Math.min(a[1], b[1]);
        const rw = Math.abs(b[0] - a[0]), rh = Math.abs(b[1] - a[1]);
        ctx.fillRect(rx, ry, rw, rh); ctx.strokeRect(rx, ry, rw, rh);
      }
      ctx.restore();
    }

    // 4. Bottom HUD Bar (Live Cursor Coordinates + Element Stress/Quality Probe)
    ctx.fillStyle = P.hudBg;
    ctx.fillRect(0, h - 26, w, 26);
    ctx.strokeStyle = P.hudLine;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, h - 26); ctx.lineTo(w, h - 26); ctx.stroke();

    ctx.fillStyle = P.hudText;
    ctx.font = '600 9.5px "Geist Mono", "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    let hud = wb.cursorMm
      ? `X: ${wb.cursorMm[0].toFixed(1)} mm   Y: ${wb.cursorMm[1].toFixed(1)} mm · Click any 2D triangle to inspect & pin probe`
      : 'Hover or click any 2D element to inspect Nodes, DOFs (u_x, u_y), Gauss Point & Stress';

    const probeIdx = wb.hoverTri >= 0 ? wb.hoverTri : wb.selectedTri;
    if (wb.mesh && probeIdx >= 0 && wb.mesh.tris[probeIdx]) {
      const sol = (wb.solution && !wb.solution.singular) ? wb.solution : null;
      const qEl = wb.qualityStats && wb.qualityStats.perElem && wb.qualityStats.perElem[probeIdx];
      if (sol && sol.elemStress[probeIdx]) {
        const es = sol.elemStress[probeIdx];
        const szzStr = wb.analysisMode === 'plane_strain' ? ` · σ_zz=${es.szz.toFixed(1)}` : '';
        hud = `E#${es.id} [N${es.nodes[0] + 1},N${es.nodes[1] + 1},N${es.nodes[2] + 1}] · σ_vm=${es.vm.toFixed(1)} MPa · σ_xx=${es.sxx.toFixed(1)} · σ_yy=${es.syy.toFixed(1)}${szzStr} · τ_xy=${es.txy.toFixed(1)} · FoS=${es.fos > 50 ? '>50' : es.fos.toFixed(2)}${qEl ? ` · Q=${qEl.quality.toFixed(2)}` : ''}`;
        ctx.fillStyle = P.hudProbe;
      } else if (qEl) {
        const tr = wb.mesh.tris[probeIdx];
        hud = `MESH E#${probeIdx + 1} [N${tr[0] + 1},N${tr[1] + 1},N${tr[2] + 1}] · Area=${qEl.area.toFixed(1)} mm² · AR=${qEl.aspectRatio.toFixed(2)} · Quality=${qEl.quality.toFixed(2)}`;
        ctx.fillStyle = P.hudProbe;
      }
    }
    ctx.fillText(hud, 14, h - 9);
  }

  /* ---------- Screen-Space Triangle Hit-Test (matches deformed & exploded geometry) ---------- */
  function hitTestTrianglePx(px, py) {
    if (!wb.mesh || wb.stage === 'cad') return -1;
    const vp = getVP(LOGICAL_W, LOGICAL_H);
    const sol = (wb.stage === 'results' && wb.solution && !wb.solution.singular) ? wb.solution : null;
    const defMag = computeDefMag(sol, getCurrentLoadFactor());
    const eFrac = Math.max(0, Math.min(0.36, wb.explodePct / 100));

    let rawHit = -1;
    for (let e = 0; e < wb.mesh.tris.length; e++) {
      const g = getTriScreenVerts(e, vp, wb.mesh, sol, defMag, eFrac);
      if (barycentricCoords(px, py, g.p1[0], g.p1[1], g.p2[0], g.p2[1], g.p3[0], g.p3[1])) {
        return e;
      }
      if (rawHit === -1 && eFrac > 0.002 &&
        barycentricCoords(px, py, g.raw1[0], g.raw1[1], g.raw2[0], g.raw2[1], g.raw3[0], g.raw3[1])) {
        rawHit = e;
      }
    }
    return rawHit;
  }

  /* ---------- Interactive Mouse Handlers on CAD / Mesh / Setup / Results ---------- */
  function bindWorkbenchCanvas() {
    const c = document.getElementById('wbCanvas');
    if (!c || c._wbBound) return;
    c._wbBound = true;

    const getCoords = (e) => {
      const r = c.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * LOGICAL_W;
      const py = ((e.clientY - r.top) / r.height) * LOGICAL_H;
      const mm = getVP(LOGICAL_W, LOGICAL_H).toMm(px, py);
      return { px, py, x: mm[0], y: mm[1] };
    };

    c.addEventListener('mousedown', (e) => {
      const { px, py, x, y } = getCoords(e);

      // Priority 1: Check draggable Path A / B handles
      if (wb.showPath && wb.pathA && wb.pathB && wb.stage !== 'cad') {
        const vp = getVP(LOGICAL_W, LOGICAL_H);
        const pa = vp.toPx(wb.pathA.x, wb.pathA.y);
        const pb = vp.toPx(wb.pathB.x, wb.pathB.y);
        if (Math.hypot(px - pa[0], py - pa[1]) <= 16) {
          wb.draggingHandle = 'A';
          c.style.cursor = 'grabbing';
          return;
        }
        if (Math.hypot(px - pb[0], py - pb[1]) <= 16) {
          wb.draggingHandle = 'B';
          c.style.cursor = 'grabbing';
          return;
        }
      }

      if (wb.stage === 'cad') {
        const sx = snapMm(x), sy = snapMm(y);
        if (wb.cadTool === 'delete') {
          for (let k = wb.shapes.length - 1; k >= 0; k--) {
            if (pointInShape(x, y, wb.shapes[k])) {
              wb.shapes.splice(k, 1);
              wb.mesh = null;
              wb.solution = null;
              markCadDirty();
              refreshUI();
              return;
            }
          }
        } else if (wb.cadTool === 'polyAdd') {
          if (wb.polyDraft.length >= 3 && Math.hypot(sx - wb.polyDraft[0].x, sy - wb.polyDraft[0].y) < 10) {
            wb.shapes.push({ type: 'poly', op: 'add', pts: wb.polyDraft.slice() });
            wb.polyDraft = [];
            wb.mesh = null;
            wb.solution = null;
            markCadDirty();
            refreshUI();
          } else {
            wb.polyDraft.push({ x: sx, y: sy });
          }
        } else {
          wb.drag = { x0: sx, y0: sy, x1: sx, y1: sy };
        }
      } else if (wb.stage === 'setup' && wb.mesh) {
        wb.drag = { x0: x, y0: y, x1: x, y1: y };
      } else if (wb.mesh) {
        // Click any 2D CST triangle to select it in #wb2ElementTheory & pin stress probe in Results
        const hit = hitTestTrianglePx(px, py);
        if (hit >= 0) {
          wb.selectedTri = hit;
          if (wb.stage === 'results' && wb.solution && !wb.solution.singular && wb.showProbes) {
            const existingIdx = wb.pinnedProbes.findIndex(p => p.elemIdx === hit);
            if (existingIdx >= 0) {
              wb.pinnedProbes.splice(existingIdx, 1);
            } else {
              if (wb.pinnedProbes.length >= 4) wb.pinnedProbes.shift();
              wb.pinnedProbes.push({ elemIdx: hit });
            }
          }
          updateElementTheoryCard(true);
        }
      }
    });

    c.addEventListener('mousemove', (e) => {
      const { px, py, x, y } = getCoords(e);
      wb.cursorMm = [x, y];

      if (wb.draggingHandle) {
        const cx = Math.max(2, Math.min(W_MM - 2, x));
        const cy = Math.max(2, Math.min(H_MM - 2, y));
        if (wb.draggingHandle === 'A') wb.pathA = { x: cx, y: cy };
        else wb.pathB = { x: cx, y: cy };
        samplePathAB();
        renderPathChart();
        return;
      }

      if (wb.drag) {
        wb.drag.x1 = wb.stage === 'cad' ? snapMm(x) : x;
        wb.drag.y1 = wb.stage === 'cad' ? snapMm(y) : y;
      }

      // Live Path handle cursor cue
      if (wb.showPath && wb.pathA && wb.pathB && wb.stage !== 'cad') {
        const vp = getVP(LOGICAL_W, LOGICAL_H);
        const pa = vp.toPx(wb.pathA.x, wb.pathA.y);
        const pb = vp.toPx(wb.pathB.x, wb.pathB.y);
        if (Math.hypot(px - pa[0], py - pa[1]) <= 15 || Math.hypot(px - pb[0], py - pb[1]) <= 15) {
          c.style.cursor = 'grab';
        } else {
          c.style.cursor = 'crosshair';
        }
      } else {
        c.style.cursor = 'crosshair';
      }

      // Live element hover probe across Results, Mesh, Material, and Setup
      if (wb.mesh && wb.stage !== 'cad') {
        const hit = hitTestTrianglePx(px, py);
        if (hit !== wb.hoverTri) {
          wb.hoverTri = hit;
          updateElementTheoryCard(false);
        }
      } else if (wb.hoverTri !== -1) {
        wb.hoverTri = -1;
        updateElementTheoryCard(false);
      }
    });

    c.addEventListener('mouseleave', () => {
      wb.draggingHandle = null;
      wb.cursorMm = null;
      if (wb.hoverTri !== -1) {
        wb.hoverTri = -1;
        updateElementTheoryCard(false);
      }
    });

    c.addEventListener('mouseup', () => {
      if (wb.draggingHandle) {
        wb.draggingHandle = null;
        c.style.cursor = 'crosshair';
        return;
      }
      if (!wb.drag) return;
      const d = wb.drag;
      wb.drag = null;

      if (wb.stage === 'cad') {
        if (wb.cadTool === 'rectAdd' || wb.cadTool === 'slotCut') {
          const rx = Math.min(d.x0, d.x1), ry = Math.min(d.y0, d.y1);
          const rw = Math.abs(d.x1 - d.x0), rh = Math.abs(d.y1 - d.y0);
          if (rw >= 10 && rh >= 10) {
            wb.shapes.push({ type: 'rect', op: wb.cadTool === 'slotCut' ? 'cut' : 'add', x: rx, y: ry, w: rw, h: rh });
            wb.mesh = null;
            wb.solution = null;
            markCadDirty();
            refreshUI();
          }
        } else if (wb.cadTool === 'holeCut') {
          const r = Math.max(6, Math.round(Math.hypot(d.x1 - d.x0, d.y1 - d.y0)));
          wb.shapes.push({ type: 'circle', op: 'cut', cx: d.x0, cy: d.y0, r });
          wb.mesh = null;
          wb.solution = null;
          markCadDirty();
          refreshUI();
        }
      } else if (wb.stage === 'setup' && wb.mesh) {
        const minX = Math.min(d.x0, d.x1) - 8, maxX = Math.max(d.x0, d.x1) + 8;
        const minY = Math.min(d.y0, d.y1) - 8, maxY = Math.max(d.y0, d.y1) + 8;
        const sel = wb.mesh.nodes.filter(n => n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY);
        if (!sel.length) return;
        if (wb.bcTool === 'fix') sel.forEach(n => { n.fixX = true; n.fixY = true; });
        else if (wb.bcTool === 'rollerY') sel.forEach(n => { n.fixY = true; });
        else if (wb.bcTool === 'rollerX') sel.forEach(n => { n.fixX = true; });
        else if (wb.bcTool === 'clearBC') sel.forEach(n => { n.fixX = false; n.fixY = false; n.fx = 0; n.fy = 0; });
        else if (wb.bcTool === 'force') {
          const rad = (wb.forceAngleDeg * Math.PI) / 180;
          const fxE = (wb.forceMagKN * 1000 * Math.cos(rad)) / sel.length;
          const fyE = (wb.forceMagKN * 1000 * Math.sin(rad)) / sel.length;
          sel.forEach(n => { n.fx = fxE; n.fy = fyE; });
        }
        wb.customBCEdited = true;
        wb.solution = null;
        markSolutionDirty();
        refreshUI();
      }
    });

    c.addEventListener('dblclick', () => {
      if (wb.stage === 'cad' && wb.cadTool === 'polyAdd' && wb.polyDraft.length >= 3) {
        wb.shapes.push({ type: 'poly', op: 'add', pts: wb.polyDraft.slice() });
        wb.polyDraft = [];
        wb.mesh = null;
        wb.solution = null;
        markCadDirty();
        refreshUI();
      }
    });
  }

  /* ---------- Live 2D Mesh Theory Toolbar (#wb2TheoryToolbar) ---------- */
  function initTheoryToolbar() {
    const host = document.getElementById('wb2TheoryToolbar');
    if (!host || host._wb2ToolbarBuilt) {
      syncTheoryToolbar();
      return;
    }
    host._wb2ToolbarBuilt = true;
    host.innerHTML = `
      <label class="ft-slider" title="Separate 2D CST triangles around their centroids with shared-node threads">
        <span>Explode 2D</span>
        <input type="range" id="wb2ExplodeSlider" min="0" max="36" step="1" value="${wb.explodePct}" oninput="FEMWorkbench.setExplode(this.value)">
        <code id="wb2ExplodeVal">${wb.explodePct}%</code>
      </label>
      <button type="button" class="ft-pill" id="wb2BtnNodeDof" onclick="FEMWorkbench.toggleTheoryOpt('showNodeIdsDofs')" title="Show Node IDs and 2D DOF arrows (u_x, u_y)">Node IDs &amp; DOFs</button>
      <button type="button" class="ft-pill" id="wb2BtnGauss" onclick="FEMWorkbench.toggleTheoryOpt('showGauss')" title="Highlight 1-point CST Gauss integration centroids">Gauss Points</button>
      <button type="button" class="ft-pill" id="wb2BtnQuality" onclick="FEMWorkbench.toggleTheoryOpt('showQualityView')" title="Color triangles by ANSYS Element Quality / Aspect Ratio">Mesh Quality</button>
      <button type="button" class="ft-pill" id="wb2BtnProbes" onclick="FEMWorkbench.toggleTheoryOpt('showProbes')" title="Toggle MAX/MIN flags and click-to-pin stress probes">Max/Min Probes</button>
      <button type="button" class="ft-pill" id="wb2BtnPath" onclick="FEMWorkbench.toggleTheoryOpt('showPath')" title="Toggle interactive draggable Path A→B stress cut">Path A&rarr;B</button>
      <button type="button" class="ft-pill" id="wb2BtnWire" onclick="FEMWorkbench.toggleTheoryOpt('showUndeformed')" title="Overlay undeformed CAD wireframe">Undeformed</button>
      <button type="button" class="ft-pill" id="wb2BtnAnim" onclick="FEMWorkbench.toggleTheoryOpt('animOn')" title="Animate sinusoidal 0% to 100% load ramp">Animate Load</button>
      <div class="ft-scale-group" title="Deformation magnification scale">
        <span class="ft-label">Scale</span>
        <select id="wb2ScaleSel" class="ft-select" aria-label="Deformation Scale" onchange="FEMWorkbench.setScaleMode(this.value)">
          <option value="1x">1&times;</option>
          <option value="auto" selected>Auto</option>
          <option value="5x">5&times;</option>
          <option value="20x">20&times;</option>
          <option value="50x">50&times;</option>
        </select>
      </div>
    `;
    syncTheoryToolbar();
  }

  function syncTheoryToolbar() {
    const sl = document.getElementById('wb2ExplodeSlider');
    const vl = document.getElementById('wb2ExplodeVal');
    if (sl && parseInt(sl.value, 10) !== wb.explodePct) sl.value = wb.explodePct;
    if (vl) vl.textContent = `${wb.explodePct}%`;

    const setActive = (id, on) => {
      const b = document.getElementById(id);
      if (b) {
        b.classList.toggle('active', !!on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    };
    setActive('wb2BtnNodeDof', wb.showNodeIdsDofs);
    setActive('wb2BtnGauss', wb.showGauss);
    setActive('wb2BtnQuality', wb.showQualityView);
    setActive('wb2BtnProbes', wb.showProbes);
    setActive('wb2BtnPath', wb.showPath);
    setActive('wb2BtnWire', wb.showUndeformed);
    setActive('wb2BtnAnim', wb.animOn);

    const sel = document.getElementById('wb2ScaleSel');
    if (sel && sel.value !== wb.scaleMode) sel.value = wb.scaleMode;
  }

  /* ---------- Lightweight Project Tree Badge Updater (Live Dependency Invalidation) ---------- */
  function updateTreeBadges() {
    const hasCAD = wb.shapes.some(s => s.op === 'add');
    const hasMesh = !!(wb.mesh && wb.mesh.tris.length);
    const hasBC = !!(wb.mesh && wb.mesh.nodes.some(n => n.fixX || n.fixY) &&
      (wb.gravityOn || wb.mesh.nodes.some(n => Math.hypot(n.fx, n.fy) > 1)));
    const hasSol = !!(wb.solution && !wb.solution.singular);

    document.querySelectorAll('#mode-workbench .tree-item').forEach(el => {
      el.classList.toggle('active', el.dataset.stage === wb.stage);
    });

    const setBadge = (id, cls, txt) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.textContent = txt;
      b.className = 'tree-badge ' + cls;
    };

    setBadge('tbCad', hasCAD ? 'ok' : 'pend', hasCAD ? `${wb.shapes.length} Shapes` : 'Empty');
    const matShort = (S.MATERIALS[wb.matKey]?.name || 'Steel').split(' ')[0];
    setBadge('tbMat', 'ok', `${matShort} · ${wb.analysisMode === 'plane_strain' ? 'εz=0' : 'σz=0'}`);

    if (wb.meshDirty) {
      setBadge('tbMesh', 'warn dirty', '⚡ Update');
    } else {
      setBadge('tbMesh', hasMesh ? 'ok' : 'pend', hasMesh ? `${wb.mesh.tris.length} Tris` : 'Pending');
    }

    setBadge('tbSetup', hasBC ? 'ok' : 'pend', hasBC ? (wb.gravityOn ? 'Ready + 1g' : 'Ready') : 'Need BC');

    if (wb.solDirty) {
      setBadge('tbSol', 'warn dirty', '⚡ Update');
    } else if (hasSol) {
      setBadge('tbSol', 'ok', 'Solved ✓');
    } else if (wb.solution && wb.solution.singular) {
      setBadge('tbSol', 'pend', 'Error ⚠');
    } else {
      setBadge('tbSol', 'pend', 'Run ⚡');
    }
  }

  /* ---------- Refresh ANSYS Outline Tree, Right Inspector & Metrics ---------- */
  function refreshUI() {
    updateTreeBadges();
    initTheoryToolbar();

    // 2. Render Contextual Right Inspector for Current ANSYS Step
    const insp = document.getElementById('wbInspector');
    if (insp) {
      if (wb.stage === 'cad') {
        const presetOpts = Object.keys(CAD_PRESETS).map((k, idx) =>
          `<option value="${k}" ${wb.preset === k ? 'selected' : ''}>${String(idx + 1).padStart(2, '0')}. ${CAD_PRESETS[k].name}</option>`
        ).join('');
        const shortNames = {
          lug: 'Wing Lug', plateHole: 'Twin Hole', cclamp: 'C-Clamp', lbracket: 'L-Bracket',
          spanner: 'Spanner', wingrib: 'Wing Rib', conrod: 'Con-Rod', notchedBar: 'Notched Bar',
          steppedPlate: 'Stepped Bar', archBridge: 'Arch Bridge', craneHook: 'Crane Hook', gussetPlate: '4-Bolt Gusset'
        };
        const presetHtml = Object.keys(CAD_PRESETS).map(k =>
          `<button class="mini-pill ${wb.preset === k ? 'active' : ''}" onclick="FEMWorkbench.loadPreset('${k}')">${shortNames[k] || k}</button>`
        ).join('');
        insp.innerHTML = `
          <div class="fem-sub-lbl">12 Starter 2D Engineering CAD Parts</div>
          <select class="fem-select" style="margin-bottom:8px;" onchange="FEMWorkbench.loadPreset(this.value)">${presetOpts}</select>
          <div class="mini-pill-row" style="margin-bottom:12px;">${presetHtml}</div>
          <div class="fem-sub-lbl">2D CAD Sketch Tools (Click &amp; Drag on Grid)</div>
          <div class="cad-tool-grid">
            <button class="btn ${wb.cadTool === 'rectAdd' ? 'primary' : ''}" onclick="FEMWorkbench.setCadTool('rectAdd')">+ Solid Rect</button>
            <button class="btn ${wb.cadTool === 'holeCut' ? 'primary' : ''}" onclick="FEMWorkbench.setCadTool('holeCut')">○ Cut Hole</button>
            <button class="btn ${wb.cadTool === 'slotCut' ? 'primary' : ''}" onclick="FEMWorkbench.setCadTool('slotCut')">− Cut Slot</button>
            <button class="btn ${wb.cadTool === 'polyAdd' ? 'primary' : ''}" onclick="FEMWorkbench.setCadTool('polyAdd')">⬠ Polygon</button>
            <button class="btn ${wb.cadTool === 'delete' ? 'primary' : ''}" onclick="FEMWorkbench.setCadTool('delete')">✕ Delete</button>
            <button class="btn" onclick="FEMWorkbench.clearCAD()">Clear All</button>
          </div>
          ${wb.cadTool === 'polyAdd' ? `<div style="margin-top:8px;"><button class="btn primary" style="width:100%;justify-content:center;" onclick="FEMWorkbench.finishPoly()">Finish Polygon (${wb.polyDraft.length} pts)</button></div>` : ''}
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
            <div class="fem-sub-lbl">Import Your Own 2D CAD Drawing (.SVG)</div>
            <label class="btn" style="width:100%;justify-content:center;cursor:pointer;">
              &#8679; Upload SVG CAD Sketch
              <input type="file" accept=".svg" style="display:none;" onchange="FEMWorkbench.handleSVGUpload(this.files[0])">
            </label>
          </div>
          <button class="btn primary" style="width:100%;justify-content:center;margin-top:12px;" onclick="FEMWorkbench.goStage('mesh')">Next: Generate 2D Mesh &rarr;</button>`;
      } else if (wb.stage === 'material') {
        const m = S.MATERIALS[wb.matKey];
        const opts = Object.keys(S.MATERIALS).map(k =>
          `<option value="${k}" ${wb.matKey === k ? 'selected' : ''}>${S.MATERIALS[k].name}</option>`
        ).join('');
        const estWeightN = wb.solution && !wb.solution.singular
          ? (wb.solution.totalMassKg * 9.81).toFixed(2)
          : '—';
        insp.innerHTML = `
          <div class="fem-sub-lbl">Engineering Material Library</div>
          <select class="fem-select" onchange="FEMWorkbench.setMaterial(this.value)">${opts}</select>
          <div class="mat-props">
            <div><span>Young's Modulus (E)</span><strong>${(m.E / 1e9).toFixed(0)} GPa</strong></div>
            <div><span>Poisson's Ratio (ν)</span><strong>${m.nu.toFixed(2)}</strong></div>
            <div><span>Yield Strength (S_y)</span><strong>${(m.Sy / 1e6).toFixed(0)} MPa</strong></div>
            <div><span>Density (ρ)</span><strong>${m.rho} kg/m³</strong></div>
          </div>
          <div class="fem-sub-lbl" style="margin-top:12px;">ANSYS 2D Behavior (Constitutive [D])</div>
          <div class="mini-pill-row" style="margin-bottom:6px;">
            <button type="button" id="wb2ModeStress" class="mini-pill ${wb.analysisMode === 'plane_stress' ? 'active' : ''}" onclick="FEMWorkbench.setAnalysisMode('plane_stress')">Plane Stress (σ_z=0)</button>
            <button type="button" id="wb2ModeStrain" class="mini-pill ${wb.analysisMode === 'plane_strain' ? 'active' : ''}" onclick="FEMWorkbench.setAnalysisMode('plane_strain')">Plane Strain (ε_z=0)</button>
          </div>
          <div class="fem-cad-tip" style="margin-top:4px;margin-bottom:10px;">
            ${wb.analysisMode === 'plane_strain'
              ? '<strong>Plane Strain (ε_z = 0):</strong> Thick/long extruded cross-section. Computes real lateral stress σ_z = ν(σ_x+σ_y) and full 3D Von Mises.'
              : '<strong>Plane Stress (σ_z = 0):</strong> Thin sheet, lug, or bracket where out-of-plane stress is negligible across thickness t.'}
          </div>
          <div class="control-group">
            <div class="control-top"><span>${wb.analysisMode === 'plane_strain' ? 'Unit Slice Depth (t)' : '2D Plane-Stress Thickness (t)'}</span><code id="wbLblT">${wb.t_mm} mm</code></div>
            <input type="range" min="2" max="30" step="1" value="${wb.t_mm}" oninput="FEMWorkbench.setThickness(this.value)">
          </div>
          <label class="fem-check" style="margin-top:6px;">
            <input type="checkbox" id="wb2GravityToggle" ${wb.gravityOn ? 'checked' : ''} onchange="FEMWorkbench.setGravity(this.checked)">
            Enable Self-Weight Gravity (9.81 m/s² in −Y${estWeightN !== '—' ? ` · ${estWeightN} N` : ''})
          </label>
          <div class="cad-tool-grid" style="margin-top:12px;">
            <button class="btn" onclick="FEMWorkbench.goStage('mesh')">Next: Mesh &rarr;</button>
            <button class="btn primary" onclick="FEMWorkbench.solveWorkbench()">&#9889; Solve Now</button>
          </div>`;
      } else if (wb.stage === 'mesh') {
        const mq = wb.qualityStats || wb.meshQuality || { avgAR: 1, maxAR: 1, minAreaMm2: 0 };
        const minAreaMm2 = wb.meshQuality ? wb.meshQuality.minAreaMm2 : 0;
        insp.innerHTML = `
          <div class="fem-sub-lbl">Quick Mesh Density Sizing</div>
          <div class="mini-pill-row" style="margin-bottom:10px;">
            <button class="mini-pill ${wb.elemSize >= 15 ? 'active' : ''}" onclick="FEMWorkbench.setMeshPreset(16)">Coarse (16 mm)</button>
            <button class="mini-pill ${wb.elemSize >= 9 && wb.elemSize <= 11 ? 'active' : ''}" onclick="FEMWorkbench.setMeshPreset(10)">Medium (10 mm)</button>
            <button class="mini-pill ${wb.elemSize === 7 ? 'active' : ''}" onclick="FEMWorkbench.setMeshPreset(7)">Fine (7 mm)</button>
            <button class="mini-pill ${wb.elemSize <= 6 ? 'active' : ''}" onclick="FEMWorkbench.setMeshPreset(6)">Ultra (6 mm)</button>
          </div>
          <div class="control-group">
            <div class="control-top"><span>Target Element Size (h)</span><code id="wbLblH">${wb.elemSize} mm</code></div>
            <input type="range" min="6" max="18" step="1" value="${wb.elemSize}" oninput="FEMWorkbench.setElemSize(this.value)">
          </div>
          <div class="fem-sub-lbl">Triangulation Split Pattern</div>
          <div class="mini-pill-row" style="margin-bottom:10px;">
            <button class="mini-pill ${wb.meshPattern === 'alt' ? 'active' : ''}" onclick="FEMWorkbench.setMeshPattern('alt')">Balanced Alt</button>
            <button class="mini-pill ${wb.meshPattern === 'cross' ? 'active' : ''}" onclick="FEMWorkbench.setMeshPattern('cross')">Cross 4-Tri</button>
            <button class="mini-pill ${wb.meshPattern === 'right' ? 'active' : ''}" onclick="FEMWorkbench.setMeshPattern('right')">Slant (/)</button>
            <button class="mini-pill ${wb.meshPattern === 'left' ? 'active' : ''}" onclick="FEMWorkbench.setMeshPattern('left')">Slant (\\)</button>
          </div>
          <label class="fem-check"><input type="checkbox" ${wb.snapCurves ? 'checked' : ''} onchange="FEMWorkbench.setSnapCurves(this.checked)"> Snap Boundary Nodes to Circular Holes</label>
          <label class="fem-check" style="margin-bottom:10px;"><input type="checkbox" ${wb.showNodes ? 'checked' : ''} onchange="FEMWorkbench.setOpt('showNodes',this.checked)"> Highlight Mesh Nodes</label>
          <div class="cad-tool-grid">
            <button class="btn" onclick="FEMWorkbench.remesh()">&#9881; Update Mesh</button>
            <button class="btn primary" onclick="FEMWorkbench.remeshAndSolve()">&#9889; Mesh &amp; Solve</button>
          </div>
          <div class="mat-props" style="margin-top:11px;">
            <div><span>Nodes / Elements</span><strong>${wb.mesh ? wb.mesh.nodes.length : 0} N / ${wb.mesh ? wb.mesh.tris.length : 0} Tris</strong></div>
            <div><span>System DOFs</span><strong>${wb.mesh ? wb.mesh.nodes.length * 2 : 0} (U<sub>x</sub>, U<sub>y</sub>)</strong></div>
            <div><span>Avg / Max Aspect Ratio</span><strong style="color:${mq.maxAR > 4 ? 'var(--red)' : 'var(--green)'};">${mq.avgAR.toFixed(2)} / ${mq.maxAR.toFixed(2)}</strong></div>
            <div><span>Avg Quality / Min Area</span><strong>${wb.qualityStats ? wb.qualityStats.avgQuality.toFixed(2) : '—'} · ${minAreaMm2.toFixed(1)} mm²</strong></div>
          </div>
          <button class="btn" style="width:100%;justify-content:center;margin-top:10px;border-color:var(--cobalt);color:var(--cobalt);" onclick="FEMWorkbench.goStage('setup')">Next: Apply Supports &amp; Loads &rarr;</button>`;
      } else if (wb.stage === 'setup') {
        const nFix = wb.mesh ? wb.mesh.nodes.filter(n => n.fixX || n.fixY).length : 0;
        const nLoad = wb.mesh ? wb.mesh.nodes.filter(n => Math.hypot(n.fx, n.fy) > 1).length : 0;
        insp.innerHTML = `
          <div class="fem-sub-lbl">Click or Drag Box Over CAD Edge to Apply</div>
          <div class="cad-tool-grid">
            <button class="btn ${wb.bcTool === 'fix' ? 'primary' : ''}" onclick="FEMWorkbench.setBcTool('fix')">Fixed (Ux,Uy=0)</button>
            <button class="btn ${wb.bcTool === 'rollerY' ? 'primary' : ''}" onclick="FEMWorkbench.setBcTool('rollerY')">Roller (Uy=0)</button>
            <button class="btn ${wb.bcTool === 'rollerX' ? 'primary' : ''}" onclick="FEMWorkbench.setBcTool('rollerX')">Roller (Ux=0)</button>
            <button class="btn ${wb.bcTool === 'force' ? 'primary' : ''}" onclick="FEMWorkbench.setBcTool('force')">Apply Force &rarr;</button>
            <button class="btn ${wb.bcTool === 'clearBC' ? 'primary' : ''}" style="grid-column:1 / -1;" onclick="FEMWorkbench.setBcTool('clearBC')">Erase BC / Force</button>
          </div>
          <div class="control-group" style="margin-top:12px;">
            <div class="control-top"><span>Force Magnitude (F)</span><code id="wbLblF">${wb.forceMagKN} kN</code></div>
            <input type="range" min="5" max="150" step="5" value="${wb.forceMagKN}" oninput="FEMWorkbench.setForceMag(this.value)">
          </div>
          <div class="control-group">
            <div class="control-top"><span>Force Angle (θ)</span><code id="wbLblAng">${wb.forceAngleDeg}°</code></div>
            <input type="range" min="-180" max="180" step="15" value="${wb.forceAngleDeg}" oninput="FEMWorkbench.setForceAng(this.value)">
          </div>
          <div class="mini-pill-row" style="margin-bottom:10px;">
            <button class="mini-pill" onclick="FEMWorkbench.setForceAng(-90)">↓ Down (−90°)</button>
            <button class="mini-pill" onclick="FEMWorkbench.setForceAng(0)">→ Pull Right (0°)</button>
            <button class="mini-pill" onclick="FEMWorkbench.setForceAng(90)">↑ Up (+90°)</button>
          </div>
          <div class="fem-sub-lbl" style="margin-top:8px;">2D Analysis Settings</div>
          <div class="mini-pill-row" style="margin-bottom:6px;">
            <button type="button" class="mini-pill ${wb.analysisMode === 'plane_stress' ? 'active' : ''}" onclick="FEMWorkbench.setAnalysisMode('plane_stress')">Plane Stress</button>
            <button type="button" class="mini-pill ${wb.analysisMode === 'plane_strain' ? 'active' : ''}" onclick="FEMWorkbench.setAnalysisMode('plane_strain')">Plane Strain</button>
          </div>
          <label class="fem-check" style="margin-bottom:8px;">
            <input type="checkbox" ${wb.gravityOn ? 'checked' : ''} onchange="FEMWorkbench.setGravity(this.checked)">
            Self-Weight Gravity (9.81 m/s² in −Y)
          </label>
          <div class="fem-cad-tip">Active BCs: <strong>${nFix}</strong> supported nodes · <strong>${nLoad}</strong> loaded nodes${wb.gravityOn ? ' · <strong>Gravity ON</strong>' : ''}</div>
          <button class="btn primary" style="width:100%;justify-content:center;margin-top:10px;" onclick="FEMWorkbench.solveWorkbench()">&#9889; SOLVE 2D FEA ([K]{u}={F})</button>`;
      } else {
        const flds = [
          ['vm', 'Von Mises σ_vm'], ['disp', 'Deformation |u|'], ['sig1', 'Max Principal σ₁'],
          ['sxx', 'Normal σ_xx'], ['syy', 'Normal σ_yy'], ['szz', 'Out-of-Plane σ_zz'],
          ['txy', 'Shear τ_xy'], ['fos', 'Safety Factor']
        ];
        insp.innerHTML = `
          <div class="fem-sub-lbl">ANSYS Result Contour Plot</div>
          <div class="mini-pill-row" style="margin-bottom:10px;">
            ${flds.map(([k, l]) => `<button class="mini-pill ${wb.field === k && !wb.showQualityView ? 'active' : ''}" onclick="FEMWorkbench.setField('${k}')">${l}</button>`).join('')}
          </div>
          <div class="fem-sub-lbl">2D Analysis Behavior &amp; Body Load</div>
          <div class="mini-pill-row" style="margin-bottom:6px;">
            <button type="button" class="mini-pill ${wb.analysisMode === 'plane_stress' ? 'active' : ''}" onclick="FEMWorkbench.setAnalysisMode('plane_stress');FEMWorkbench.solveWorkbench();">Plane Stress (σ_z=0)</button>
            <button type="button" class="mini-pill ${wb.analysisMode === 'plane_strain' ? 'active' : ''}" onclick="FEMWorkbench.setAnalysisMode('plane_strain');FEMWorkbench.solveWorkbench();">Plane Strain (ε_z=0)</button>
          </div>
          <label class="fem-check" style="margin-bottom:10px;">
            <input type="checkbox" ${wb.gravityOn ? 'checked' : ''} onchange="FEMWorkbench.setGravity(this.checked);FEMWorkbench.solveWorkbench();">
            Include Self-Weight Gravity (9.81 m/s²)
          </label>
          <div class="control-group">
            <div class="control-top"><span>Auto Deformation Multiplier</span><code id="wbLblDef">${wb.defScale.toFixed(1)}×</code></div>
            <input type="range" min="0" max="2.5" step="0.1" value="${wb.defScale}" oninput="FEMWorkbench.setDefScale(this.value)">
          </div>
          <label class="fem-check"><input type="checkbox" ${wb.showWire ? 'checked' : ''} onchange="FEMWorkbench.setOpt('showWire',this.checked)"> Show Finite Element Mesh Edges</label>
          <label class="fem-check"><input type="checkbox" ${wb.showProbes ? 'checked' : ''} onchange="FEMWorkbench.setOpt('showProbes',this.checked)"> Show MAX / MIN &amp; Pinned Probes</label>
          ${wb.pinnedProbes.length ? `<div style="margin-top:6px;"><button class="mini-pill" onclick="FEMWorkbench.clearPinnedProbes()">Clear ${wb.pinnedProbes.length} Pinned Probe(s)</button></div>` : ''}
          <div class="cad-tool-grid" style="margin-top:12px;">
            <button class="btn" onclick="FEMWorkbench.toggleAnim()">${wb.animOn ? '⏸ Pause Ramp' : '▶ Animate Load'}</button>
            <button class="btn" onclick="FEMWorkbench.runConvergence()">&#128200; Convergence</button>
            <button class="btn" onclick="FEMWorkbench.exportCSV()">&#8681; CSV Report</button>
            <button class="btn" onclick="FEMWorkbench.exportJSON()">&#8681; JSON Report</button>
            <button class="btn" onclick="FEMWorkbench.goStage('cad')">✎ Edit CAD</button>
            <button class="btn primary" onclick="FEMWorkbench.solveWorkbench()">&#9889; Re-Solve</button>
          </div>`;
      }
    }

    // 3. Update 4 Bottom Metrics & Status Banner
    const st = document.getElementById('wbStatus');
    const setM = (idx, l, v) => {
      const a = document.getElementById('wbML_' + idx), b = document.getElementById('wbMV_' + idx);
      if (a) a.textContent = l;
      if (b) b.textContent = v;
    };
    if (wb.solution && !wb.solution.singular) {
      const s = wb.solution;
      const fail = s.minFoS < 1.0;
      const dirtyNote = wb.solDirty ? ' · ⚡ Update needed' : '';
      if (st) {
        st.textContent = fail
          ? `⚠ YIELD EXCEEDED (FoS = ${s.minFoS.toFixed(2)}) · ${s.ndof} DOFs in ${s.solveTimeMs.toFixed(1)} ms${dirtyNote}`
          : `✓ Converged (${s.nNodes} N · ${s.nElem} Tris · ${s.ndof} DOFs in ${s.solveTimeMs.toFixed(1)} ms)${dirtyNote}`;
        st.style.color = wb.solDirty ? 'var(--amber)' : (fail ? 'var(--red)' : 'var(--green)');
      }
      setM(0, 'Peak Von Mises', s.maxVM.toFixed(1) + ' MPa');
      setM(1, 'Max Deformation', s.maxDispMm.toFixed(3) + ' mm');
      setM(2, 'Min Safety Factor', s.minFoS > 50 ? '>50×' : s.minFoS.toFixed(2) + '×');
      setM(3, 'Mass / Strain Energy', `${(s.totalMassKg * 1000).toFixed(0)} g · ${s.strainEnergyJ.toFixed(3)} J`);
    } else if (wb.solution && wb.solution.singular) {
      if (st) {
        st.textContent = '⚠ ' + wb.solution.reason;
        st.style.color = 'var(--red)';
      }
      setM(0, 'Solver Status', 'Unconstrained');
      setM(1, 'Mesh Size', wb.mesh ? `${wb.mesh.tris.length} Tris` : 'None');
      setM(2, 'Fix', 'Add Support');
      setM(3, 'Next Step', 'Step 4 Setup');
    } else {
      if (st) {
        st.textContent = wb.mesh
          ? `Mesh Ready (${wb.mesh.nodes.length} Nodes · ${wb.mesh.tris.length} Tris) — Click ⚡ SOLVE`
          : 'Draw 2D CAD Geometry to Begin';
        st.style.color = wb.meshDirty || wb.solDirty ? 'var(--amber)' : 'var(--cobalt)';
      }
      setM(0, 'CAD Primitives', `${wb.shapes.length}`);
      setM(1, 'Mesh Nodes', wb.mesh ? `${wb.mesh.nodes.length}` : '—');
      setM(2, 'Elements', wb.mesh ? `${wb.mesh.tris.length} CST` : '—');
      setM(3, 'Material', S.MATERIALS[wb.matKey].name.split(' ')[0]);
    }
  }

  /* ---------- Engineering Report Exports (CSV & JSON) ---------- */
  function exportCSV() {
    const s = wb.solution;
    if (!s || s.singular) return;
    const rows = [
      [
        'kapushenoy.com/fem 2D CAD-FEA Report',
        'Material: ' + S.MATERIALS[wb.matKey].name,
        'Mode: ' + (s.analysisMode === 'plane_strain' ? 'Plane Strain (ez=0)' : 'Plane Stress (sz=0)'),
        'Thickness: ' + wb.t_mm + ' mm',
        'Gravity: ' + (s.gravity ? '9.81 m/s2' : 'OFF')
      ],
      ['Element', 'Node1', 'Node2', 'Node3', 'VonMises(MPa)', 'SigmaXX(MPa)', 'SigmaYY(MPa)', 'SigmaZZ(MPa)', 'TauXY(MPa)', 'Principal1(MPa)', 'FoS']
    ];
    s.elemStress.forEach(e => rows.push([
      e.id, e.nodes[0] + 1, e.nodes[1] + 1, e.nodes[2] + 1,
      e.vm.toFixed(2), e.sxx.toFixed(2), e.syy.toFixed(2), (e.szz || 0).toFixed(2),
      e.txy.toFixed(2), e.sig1.toFixed(2), e.fos.toFixed(2)
    ]));
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `kapushenoy_2d_cad_fea_${wb.preset}.csv`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function exportJSON() {
    const s = wb.solution;
    if (!s || s.singular) return;
    const mat = S.MATERIALS[wb.matKey] || S.MATERIALS.steel;
    const payload = {
      generator: 'kapushenoy.com/fem 2D ANSYS CAD-to-FEM Workbench',
      timestamp: new Date().toISOString(),
      preset: wb.preset,
      partName: CAD_PRESETS[wb.preset]?.name || 'Custom 2D CAD',
      analysisSettings: {
        analysisMode: s.analysisMode,
        thicknessMm: wb.t_mm,
        gravityOn: s.gravity,
        gravityLoadN: s.gravityLoadN,
        material: {
          key: wb.matKey,
          name: mat.name,
          E_GPa: mat.E / 1e9,
          nu: mat.nu,
          rho_kgm3: mat.rho,
          Sy_MPa: mat.Sy / 1e6
        }
      },
      mesh: {
        elemSizeMm: wb.elemSize,
        pattern: wb.meshPattern,
        nodes: s.nNodes,
        elements: s.nElem,
        dofs: s.ndof,
        quality: wb.qualityStats ? {
          avgAR: wb.qualityStats.avgAR,
          maxAR: wb.qualityStats.maxAR,
          avgSkew: wb.qualityStats.avgSkew,
          avgQuality: wb.qualityStats.avgQuality,
          verdict: wb.qualityStats.verdict
        } : wb.meshQuality
      },
      diagnostics: {
        solveTimeMs: s.solveTimeMs,
        maxVonMisesMPa: s.maxVM,
        maxDispMm: s.maxDispMm,
        minSafetyFactor: s.minFoS,
        totalMassKg: s.totalMassKg,
        strainEnergyJ: s.strainEnergyJ,
        equilibrium: {
          sumFx: s.sumFx,
          sumRx: s.sumRx,
          sumFy: s.sumFy,
          sumRy: s.sumRy,
          residualN: s.eqResidualN
        }
      },
      convergenceStudy: wb.convergencePts,
      pathLinearization: wb.pathSamples,
      elements: s.elemStress.map(e => ({
        id: e.id,
        nodes: e.nodes.map(n => n + 1),
        areaMm2: +(e.area * 1e6).toFixed(3),
        sxxMPa: +e.sxx.toFixed(3),
        syyMPa: +e.syy.toFixed(3),
        szzMPa: +(e.szz || 0).toFixed(3),
        txyMPa: +e.txy.toFixed(3),
        vmMPa: +e.vm.toFixed(3),
        sig1MPa: +e.sig1.toFixed(3),
        fos: +e.fos.toFixed(3)
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `kapushenoy_2d_cad_fea_${wb.preset}.json`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function redrawAll() {
    drawWorkbench();
    renderQualityChart();
    renderConvergenceChart();
    renderPathChart();
  }

  function init() {
    wb.reducedMotion = checkReducedMotion();
    bindWorkbenchCanvas();
    initTheoryToolbar();
    loadPreset('lug');

    // Re-render all canvases cleanly on Day <-> Obsidian Night switch or viewport resize
    window.addEventListener('ks-theme-change', redrawAll);
    window.addEventListener('resize', redrawAll);
    if (typeof MutationObserver !== 'undefined' && document.documentElement) {
      const mo = new MutationObserver(() => redrawAll());
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    (function loop() {
      drawWorkbench();
      requestAnimationFrame(loop);
    })();
  }

  return {
    init,
    loadPreset,
    solveWorkbench,
    handleSVGUpload,
    exportCSV,
    exportJSON,
    runConvergence,
    redrawAll,
    goStage(st) {
      if ((st === 'mesh' || st === 'setup') && (!wb.mesh || wb.meshDirty)) generateMeshFromCAD(false);
      if (st === 'results' && (!wb.solution || wb.meshDirty || wb.solDirty)) { solveWorkbench(); return; }
      wb.stage = st;
      refreshUI();
      updateElementTheoryCard(false);
    },
    setCadTool(t) { wb.cadTool = t; wb.polyDraft = []; refreshUI(); },
    finishPoly() {
      if (wb.polyDraft.length >= 3) {
        wb.shapes.push({ type: 'poly', op: 'add', pts: wb.polyDraft.slice() });
        wb.polyDraft = [];
        wb.mesh = null;
        wb.solution = null;
        markCadDirty();
        refreshUI();
      }
    },
    clearCAD() {
      wb.preset = 'custom';
      wb.shapes = [];
      wb.polyDraft = [];
      wb.mesh = null;
      wb.solution = null;
      wb.pathA = null;
      wb.pathB = null;
      wb.pathSamples = [];
      markCadDirty();
      refreshUI();
      updateElementTheoryCard(true);
    },
    setMaterial(k) {
      wb.matKey = k;
      markSolutionDirty();
      refreshUI();
    },
    setThickness(v) {
      wb.t_mm = parseFloat(v);
      const l = document.getElementById('wbLblT');
      if (l) l.textContent = v + ' mm';
      markSolutionDirty();
    },
    setAnalysisMode(mode) {
      wb.analysisMode = mode === 'plane_strain' ? 'plane_strain' : 'plane_stress';
      markSolutionDirty();
      refreshUI();
      updateElementTheoryCard(true);
    },
    setGravity(enabled) {
      wb.gravityOn = !!enabled;
      markSolutionDirty();
      refreshUI();
    },
    setElemSize(v) {
      wb.elemSize = parseFloat(v);
      const l = document.getElementById('wbLblH');
      if (l) l.textContent = v + ' mm';
      markMeshDirty();
    },
    setMeshPreset(h) { wb.elemSize = h; generateMeshFromCAD(false); },
    setMeshPattern(p) { wb.meshPattern = p; generateMeshFromCAD(false); },
    setSnapCurves(b) { wb.snapCurves = !!b; generateMeshFromCAD(false); },
    remesh() { generateMeshFromCAD(false); },
    remeshAndSolve() { generateMeshFromCAD(false); solveWorkbench(); },
    setBcTool(t) { wb.bcTool = t; refreshUI(); },
    setForceMag(v) { wb.forceMagKN = parseFloat(v); const l = document.getElementById('wbLblF'); if (l) l.textContent = v + ' kN'; },
    setForceAng(v) { wb.forceAngleDeg = parseFloat(v); refreshUI(); },
    setField(f) {
      wb.field = f;
      wb.showQualityView = false;
      syncTheoryToolbar();
      refreshUI();
    },
    setDefScale(v) {
      wb.defScale = parseFloat(v);
      wb.scaleMode = 'auto';
      const l = document.getElementById('wbLblDef');
      if (l) l.textContent = parseFloat(v).toFixed(1) + '×';
      syncTheoryToolbar();
    },
    setScaleMode(mode) {
      const valid = ['1x', 'auto', '5x', '20x', '50x'];
      wb.scaleMode = valid.includes(mode) ? mode : 'auto';
      syncTheoryToolbar();
    },
    setExplode(pct) {
      wb.explodePct = Math.max(0, Math.min(36, parseInt(pct, 10) || 0));
      syncTheoryToolbar();
    },
    toggleTheoryOpt(key) {
      if (!(key in wb)) return;
      wb[key] = !wb[key];
      if (key === 'animOn' && wb.animOn) {
        wb.reducedMotion = checkReducedMotion();
        wb.t = 0;
      }
      if (key === 'showPath' && wb.showPath) {
        if (!wb.pathA || !wb.pathB) computeSmartDefaultPath();
        samplePathAB();
        renderPathChart();
        const pc = document.getElementById('wb2PathCanvas');
        if (pc) {
          const d = pc.closest('details');
          if (d && !d.open) d.open = true;
        }
      }
      syncTheoryToolbar();
      if (key === 'animOn' || key === 'showProbes' || key === 'showQualityView') refreshUI();
    },
    clearPinnedProbes() {
      wb.pinnedProbes = [];
      refreshUI();
    },
    resetPath() {
      computeSmartDefaultPath();
      samplePathAB();
      renderPathChart();
    },
    setOpt(k, v) {
      wb[k] = v;
      syncTheoryToolbar();
    },
    toggleAnim() {
      wb.animOn = !wb.animOn;
      if (wb.animOn) {
        wb.reducedMotion = checkReducedMotion();
        wb.t = 0;
      }
      syncTheoryToolbar();
      refreshUI();
    },
    getState() {
      return {
        stage: wb.stage,
        preset: wb.preset,
        analysisMode: wb.analysisMode,
        gravityOn: wb.gravityOn,
        meshDirty: wb.meshDirty,
        solDirty: wb.solDirty,
        explodePct: wb.explodePct,
        showNodeIdsDofs: wb.showNodeIdsDofs,
        showGauss: wb.showGauss,
        showQualityView: wb.showQualityView,
        showProbes: wb.showProbes,
        showPath: wb.showPath,
        showUndeformed: wb.showUndeformed,
        animOn: wb.animOn,
        scaleMode: wb.scaleMode,
        selectedTri: wb.selectedTri,
        pinnedProbesCount: wb.pinnedProbes.length,
        convergenceCount: wb.convergencePts.length,
        pathSampleCount: wb.pathSamples.length
      };
    }
  };
})();
