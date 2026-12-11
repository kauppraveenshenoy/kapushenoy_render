/* ============================================================================
 * kapushenoy.com/fem — ANSYS-Style 2D CAD-to-FEM Workbench + 1D/2D/3D Academy
 * 1. FEMWorkbench: Draw 2D CAD parts (Rectangles, Polygons, Circular Holes,
 *    Slots, SVG Import) -> Assign Material -> Auto-Mesh (CST Triangles) ->
 *    Paint Fixed/Roller Supports & Force Vectors on CAD Edges -> Solve Real
 *    2D Plane-Stress FEA -> Post-Process Contours, MAX/MIN Tags & Live Probe!
 * 2. FEMElementGuide: Interactive rotating 3D Canvas showcasing 1D, 2D & 3D
 *    Finite Elements, Nodes, DOFs, Gauss Points & Mesh Quality!
 * ============================================================================ */

window.FEMWorkbench = (function () {
  'use strict';

  const S = window.FEMSolver;
  const W_MM = 240, H_MM = 140;

  /* ---------- Color Map (ANSYS Rainbow & Inverted Safety Factor) ---------- */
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

  /* ---------- 5 Editable Starter Engineering CAD Assemblies ---------- */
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
    elemSize: 10,
    meshPattern: 'alt', // 'alt' | 'right' | 'left' | 'cross'
    snapCurves: true,
    meshQuality: null,
    // CAD drawing state
    cadTool: 'rectAdd', // 'rectAdd' | 'holeCut' | 'slotCut' | 'polyAdd' | 'delete'
    polyDraft: [],
    drag: null,
    cursorMm: null,
    // Setup BC painting state
    bcTool: 'fix', // 'fix' | 'rollerY' | 'rollerX' | 'force' | 'clearBC'
    forceMagKN: 30,
    forceAngleDeg: -90, // -90 = downward, 0 = right, 90 = up
    // Mesh & Solution
    mesh: null,
    solution: null,
    // Post-processor options
    field: 'vm', // 'vm' | 'disp' | 'sxx' | 'syy' | 'txy' | 'sig1' | 'fos'
    defScale: 1.0,
    showWire: true,
    showNodes: false,
    showProbes: true,
    animOn: true,
    t: 0,
    hoverTri: -1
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

  /* ---------- Automatic 2D Conforming Triangle Mesher from Arbitrary CAD ---------- */
  function generateMeshFromCAD(applyPresetBC) {
    const shapes = wb.shapes;
    if (!shapes.some(s => s.op === 'add')) {
      wb.mesh = null;
      wb.solution = null;
      refreshUI();
      return;
    }

    // Bounding box of add shapes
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

    // Clamp grid count to keep browser solve ultra-snappy (<55 ms)
    let h = Math.max(6, Math.min(20, wb.elemSize));
    let nx = Math.max(4, Math.min(24, Math.round(spanX / h)));
    let ny = Math.max(3, Math.min(16, Math.round(spanY / h)));
    const maxNodesCap = wb.meshPattern === 'cross' ? 145 : 265;
    while ((nx + 1) * (ny + 1) > maxNodesCap) {
      nx = Math.max(4, nx - 1);
      ny = Math.max(3, ny - 1);
    }

    const dx = spanX / nx, dy = spanY / ny;
    const rawNodes = [];
    const gridIdx = {};

    const getNode = (ix, iy) => {
      const key = ix + ',' + iy;
      if (key in gridIdx) return gridIdx[key];
      let x = minX + ix * dx;
      let y = minY + iy * dy;
      // Gently snap nodes just inside a circular hole onto the exact hole rim for smoother circular holes!
      if (wb.snapCurves) {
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
          if (wb.meshPattern === 'cross') {
            const cid = rawNodes.length;
            rawNodes.push({ id: cid, x: cx, y: cy, fixX: false, fixY: false, fx: 0, fy: 0 });
            rawTris.push([n00, n10, cid], [n10, n11, cid], [n11, n01, cid], [n01, n00, cid]);
          } else if (wb.meshPattern === 'right') {
            rawTris.push([n00, n10, n11], [n00, n11, n01]);
          } else if (wb.meshPattern === 'left') {
            rawTris.push([n00, n10, n01], [n10, n11, n01]);
          } else if ((ix + iy) % 2 === 0) {
            rawTris.push([n00, n10, n11], [n00, n11, n01]);
          } else {
            rawTris.push([n00, n10, n01], [n10, n11, n01]);
          }
        } else if (cnt === 2) {
          // Include a single conforming corner triangle along diagonal edges!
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

    if (!rawTris.length) {
      wb.mesh = null; wb.solution = null; refreshUI(); return;
    }

    // Keep largest connected component of triangles (edge-connected or vertex-connected)
    // Vertex-connected BFS avoids tiny floating orphan slivers that cause singular [K]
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

    // Compact node indices for largest connected component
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
      // Guard against zero-area degenerate triangles
      const a = nodes[tr[0]], b = nodes[tr[1]], c = nodes[tr[2]];
      const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
      if (area > 0.25) tris.push(tr);
    });

    // Preserve previous supports/loads spatially if re-meshing, OR apply preset BCs
    if (applyPresetBC && CAD_PRESETS[wb.preset]) {
      CAD_PRESETS[wb.preset].defaultBC(nodes);
    } else if (wb.mesh && wb.mesh.nodes.length) {
      const oldNodes = wb.mesh.nodes;
      const tol = Math.max(dx, dy) * 0.95;
      let oldFx = 0, oldFy = 0;
      const hadLoadOld = oldNodes.filter(o => Math.hypot(o.fx, o.fy) > 1);
      hadLoadOld.forEach(o => { oldFx += o.fx; oldFy += o.fy; });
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

    // Compute live 2D mesh quality diagnostics (Aspect Ratio & Min Area)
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
    wb.meshQuality = {
      avgAR: tris.length ? sumAR / tris.length : 1,
      maxAR,
      minAreaMm2: isFinite(minArea) ? minArea : 0
    };

    wb.mesh = { nodes, tris, dx, dy };
    wb.solution = null;
    refreshUI();
  }

  /* ---------- Solve FEA on Current Custom CAD Mesh ---------- */
  function solveWorkbench() {
    if (!wb.mesh) generateMeshFromCAD(false);
    if (!wb.mesh) return;
    const mat = S.MATERIALS[wb.matKey] || S.MATERIALS.steel;
    wb.solution = S.solveCustom2DMesh(wb.mesh, mat, wb.t_mm);
    wb.stage = 'results';
    refreshUI();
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
          wb.stage = 'cad';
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

  /* ---------- Render Main ANSYS Workbench Canvas ---------- */
  function drawWorkbench() {
    const c = document.getElementById('wbCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const vp = getVP(w, h);

    // Dark engineering CAD/FEA backdrop
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#070E1D'); bg.addColorStop(0.6, '#0C162A'); bg.addColorStop(1, '#071020');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    // Millimeter engineering grid (10 mm minor, 20 mm labeled)
    ctx.strokeStyle = 'rgba(148,163,184,0.08)'; ctx.lineWidth = 1;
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
    ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 1.2;
    ctx.strokeRect(bl[0], tr[1], tr[0] - bl[0], bl[1] - tr[1]);
    ctx.fillStyle = '#64748B'; ctx.font = '600 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    for (let x = 0; x <= W_MM; x += 40) {
      const p = vp.toPx(x, 0); ctx.fillText(`${x}`, p[0], p[1] + 14);
    }
    ctx.textAlign = 'right';
    for (let y = 0; y <= H_MM; y += 20) {
      const p = vp.toPx(0, y); ctx.fillText(`${y}`, p[0] - 6, p[1] + 3);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10px Plus Jakarta Sans, sans-serif';
    const stageLbl = {
      cad: 'STEP 1 · 2D CAD MODELER (CLICK & DRAG TO DRAW SOLIDS OR CUT HOLES)',
      material: 'STEP 2 · ENGINEERING MATERIAL ASSIGNMENT',
      mesh: 'STEP 3 · 2D FINITE ELEMENT MESH (CST 3-NODE TRIANGLES)',
      setup: 'STEP 4 · BOUNDARY CONDITIONS (CLICK OR DRAG BOX TO APPLY SUPPORTS & FORCES)',
      results: 'STEP 5 · ANSYS-STYLE FEA POST-PROCESSOR (HOVER ANY ELEMENT TO PROBE STRESS)'
    }[wb.stage];
    ctx.fillText(stageLbl, 16, 20);

    if (wb.animOn) wb.t += 0.03;
    const pulse = wb.animOn ? (0.55 + 0.45 * Math.sin(wb.t * 1.8)) : 1.0;

    // 1. In CAD stage (or when no mesh yet): draw crisp CAD solid & cutout shapes
    if (wb.stage === 'cad' || !wb.mesh) {
      wb.shapes.forEach((sh) => {
        ctx.save();
        if (sh.op === 'add') {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.2;
        } else {
          ctx.fillStyle = '#091122';
          ctx.strokeStyle = '#FB7185';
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
          sh.pts.forEach((pt, i) => {
            const pp = vp.toPx(pt.x, pt.y);
            if (i === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
          });
          ctx.closePath();
        }
        ctx.fill(); ctx.stroke(); ctx.restore();
      });

      // Draft polygon vertices
      if (wb.polyDraft.length) {
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2; ctx.beginPath();
        wb.polyDraft.forEach((pt, i) => {
          const pp = vp.toPx(pt.x, pt.y);
          if (i === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
        });
        if (wb.cursorMm) {
          const cp = vp.toPx(snapMm(wb.cursorMm[0]), snapMm(wb.cursorMm[1]));
          ctx.lineTo(cp[0], cp[1]);
        }
        ctx.stroke();
        wb.polyDraft.forEach(pt => {
          const pp = vp.toPx(pt.x, pt.y);
          ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(pp[0], pp[1], 4.5, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    // 2. Draw Mesh or Solved FEA Contours!
    if (wb.mesh && wb.stage !== 'cad') {
      const mesh = wb.mesh;
      const sol = (wb.stage === 'results' && wb.solution && !wb.solution.singular) ? wb.solution : null;
      const maxD = sol ? Math.max(1e-6, sol.maxDispMm) : 1;
      const defMag = sol ? (10.5 / maxD) * wb.defScale * pulse : 0; // mm visual magnification

      const nPt = (i) => {
        const n = mesh.nodes[i];
        const ux = sol ? sol.u[2 * i] * 1000 * defMag : 0;
        const uy = sol ? sol.u[2 * i + 1] * 1000 * defMag : 0;
        return vp.toPx(n.x + ux, n.y + uy);
      };

      // Undeformed ghost outline during Results
      if (sol && wb.defScale > 0.05) {
        ctx.strokeStyle = 'rgba(148,163,184,0.16)'; ctx.lineWidth = 0.8;
        mesh.tris.forEach(tr => {
          const a = vp.toPx(mesh.nodes[tr[0]].x, mesh.nodes[tr[0]].y);
          const b = vp.toPx(mesh.nodes[tr[1]].x, mesh.nodes[tr[1]].y);
          const d = vp.toPx(mesh.nodes[tr[2]].x, mesh.nodes[tr[2]].y);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.stroke();
        });
      }

      // Field range for contour mapping
      let fMin = 0, fMax = 1, unit = 'MPa', invCol = false;
      if (sol) {
        if (wb.field === 'vm') { fMax = Math.max(0.1, sol.maxVM); unit = 'MPa'; }
        else if (wb.field === 'disp') { fMax = Math.max(0.001, sol.maxDispMm); unit = 'mm'; }
        else if (wb.field === 'sxx') { fMax = Math.max(0.1, sol.maxSxx); fMin = -fMax; unit = 'MPa'; }
        else if (wb.field === 'syy') { fMax = Math.max(0.1, sol.maxSyy); fMin = -fMax; unit = 'MPa'; }
        else if (wb.field === 'txy') { fMax = Math.max(0.1, sol.maxTxy); fMin = -fMax; unit = 'MPa'; }
        else if (wb.field === 'sig1') { fMax = Math.max(0.1, sol.maxSig1); fMin = -fMax * 0.4; unit = 'MPa'; }
        else if (wb.field === 'fos') { fMin = 0; fMax = 10; unit = 'FoS'; invCol = true; }
      }

      // Draw triangles
      for (let e = 0; e < mesh.tris.length; e++) {
        const [i, j, m] = mesh.tris[e];
        const p1 = nPt(i), p2 = nPt(j), p3 = nPt(m);
        if (sol) {
          let val = 0;
          if (wb.field === 'vm') val = (sol.nodalVM[i] + sol.nodalVM[j] + sol.nodalVM[m]) / 3;
          else if (wb.field === 'disp') val = (sol.nodalDispMm[i] + sol.nodalDispMm[j] + sol.nodalDispMm[m]) / 3;
          else if (wb.field === 'sxx') val = sol.elemStress[e].sxx;
          else if (wb.field === 'syy') val = sol.elemStress[e].syy;
          else if (wb.field === 'txy') val = sol.elemStress[e].txy;
          else if (wb.field === 'sig1') val = sol.elemStress[e].sig1;
          else if (wb.field === 'fos') val = Math.min(10, sol.elemStress[e].fos);
          ctx.fillStyle = contourColor((val - fMin) / Math.max(1e-9, fMax - fMin), invCol);
        } else {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        }
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath();
        ctx.fill();
        if (wb.showWire || !sol) {
          ctx.strokeStyle = e === wb.hoverTri ? '#FFFFFF' : (sol ? 'rgba(15,23,42,0.34)' : 'rgba(56,189,248,0.58)');
          ctx.lineWidth = e === wb.hoverTri ? 2.2 : 0.85;
          ctx.stroke();
        }
      }

      // Draw Nodes, Fixed/Roller Supports, and Force Vector Arrows
      mesh.nodes.forEach((n, i) => {
        const p = nPt(i);
        if (wb.showNodes || wb.stage === 'mesh' || wb.stage === 'setup') {
          ctx.fillStyle = '#CBD5E1';
          ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2); ctx.fill();
        }
        if (n.fixX || n.fixY) {
          ctx.fillStyle = (n.fixX && n.fixY) ? '#38BDF8' : '#34D399';
          ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1;
          ctx.fillRect(p[0] - 4.5, p[1] - 4.5, 9, 9);
          ctx.strokeRect(p[0] - 4.5, p[1] - 4.5, 9, 9);
        }
        const fMag = Math.hypot(n.fx, n.fy);
        if (fMag > 1) {
          const ang = Math.atan2(-n.fy, n.fx);
          const len = 26;
          const sx = p[0] - Math.cos(ang) * len, sy = p[1] - Math.sin(ang) * len;
          ctx.strokeStyle = '#FB7185'; ctx.fillStyle = '#FB7185'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(p[0] - Math.cos(ang) * 5, p[1] - Math.sin(ang) * 5); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(p[0] - Math.cos(ang - 0.45) * 8, p[1] - Math.sin(ang - 0.45) * 8);
          ctx.lineTo(p[0] - Math.cos(ang + 0.45) * 8, p[1] - Math.sin(ang + 0.45) * 8);
          ctx.closePath(); ctx.fill();
        }
      });

      // ANSYS-Style MAX & MIN Callout Flags + Vertical Colorbar
      if (sol) {
        if (wb.showProbes) {
          const drawFlag = (nodeIdx, text, bgCol) => {
            const p = nPt(nodeIdx);
            ctx.fillStyle = bgCol;
            ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
            const bx = Math.min(w - 190, Math.max(20, p[0] + 10));
            const by = Math.max(36, p[1] - 24);
            ctx.fillStyle = bgCol;
            ctx.fillRect(bx, by, 98, 19);
            ctx.fillStyle = '#FFFFFF'; ctx.font = '800 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
            ctx.fillText(text, bx + 5, by + 13);
          };
          if (wb.field === 'disp') {
            drawFlag(sol.maxDispNode, `MAX ${sol.maxDispMm.toFixed(3)}mm`, '#E11D48');
          } else {
            drawFlag(sol.maxVMNode, `MAX ${sol.maxVM.toFixed(1)}MPa`, '#E11D48');
            drawFlag(sol.minVMNode, `MIN ${sol.nodalVM[sol.minVMNode].toFixed(1)}MPa`, '#1D4ED8');
          }
        }

        // Colorbar
        const cbx = w - 74, cby = 54, cbw = 16, cbh = 330;
        for (let k = 0; k < cbh; k++) {
          ctx.fillStyle = contourColor(1 - k / cbh, invCol);
          ctx.fillRect(cbx, cby + k, cbw, 2);
        }
        ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(cbx, cby, cbw, cbh);
        ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
        for (let k = 0; k <= 5; k++) {
          const v = fMax - (k / 5) * (fMax - fMin);
          ctx.fillText(v.toFixed(fMax < 5 ? 2 : 1), cbx + cbw + 6, cby + (k / 5) * cbh + 3);
        }
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
        ctx.fillText(unit, cbx + cbw / 2, cby - 10);
      }
    }

    // 3. Active Rubber-Band Drag Preview (CAD Drawing or Setup Selection Box)
    if (wb.drag) {
      const a = vp.toPx(wb.drag.x0, wb.drag.y0);
      const b = vp.toPx(wb.drag.x1, wb.drag.y1);
      ctx.save();
      if (wb.stage === 'cad' && wb.cadTool === 'holeCut') {
        const rad = Math.hypot(b[0] - a[0], b[1] - a[1]);
        ctx.strokeStyle = '#FB7185'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(a[0], a[1], rad, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = wb.stage === 'setup' ? '#FBBF24' : (wb.cadTool === 'slotCut' ? '#FB7185' : '#34D399');
        ctx.fillStyle = wb.stage === 'setup' ? 'rgba(251,191,36,0.14)' : 'rgba(52,211,153,0.14)';
        ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
        const rx = Math.min(a[0], b[0]), ry = Math.min(a[1], b[1]);
        const rw = Math.abs(b[0] - a[0]), rh = Math.abs(b[1] - a[1]);
        ctx.fillRect(rx, ry, rw, rh); ctx.strokeRect(rx, ry, rw, rh);
      }
      ctx.restore();
    }

    // 4. Bottom HUD Bar (Live Cursor Coordinates + Element Stress Probe!)
    ctx.fillStyle = 'rgba(7,14,29,0.88)';
    ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = '#94A3B8'; ctx.font = '600 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    let hud = wb.cursorMm ? `X: ${wb.cursorMm[0].toFixed(1)} mm   Y: ${wb.cursorMm[1].toFixed(1)} mm` : 'Move pointer over viewport to draw CAD or probe stress';
    if (wb.stage === 'results' && wb.solution && !wb.solution.singular && wb.hoverTri >= 0 && wb.solution.elemStress[wb.hoverTri]) {
      const es = wb.solution.elemStress[wb.hoverTri];
      hud = `PROBE E#${es.id} · σ_vm = ${es.vm.toFixed(1)} MPa · σ_xx = ${es.sxx.toFixed(1)} · σ_yy = ${es.syy.toFixed(1)} · τ_xy = ${es.txy.toFixed(1)} · σ₁ = ${es.sig1.toFixed(1)} MPa · FoS = ${es.fos > 50 ? '>50' : es.fos.toFixed(2)}`;
      ctx.fillStyle = '#38BDF8';
    }
    ctx.fillText(hud, 14, h - 9);
  }

  /* ---------- Interactive Mouse Handlers on CAD / Mesh / Setup / Results ---------- */
  function bindWorkbenchCanvas() {
    const c = document.getElementById('wbCanvas');
    if (!c || c._wbBound) return;
    c._wbBound = true;

    const getMm = (e) => {
      const r = c.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * c.width;
      const py = ((e.clientY - r.top) / r.height) * c.height;
      return getVP(c.width, c.height).toMm(px, py);
    };

    c.addEventListener('mousedown', (e) => {
      const [x, y] = getMm(e);
      if (wb.stage === 'cad') {
        const sx = snapMm(x), sy = snapMm(y);
        if (wb.cadTool === 'delete') {
          for (let k = wb.shapes.length - 1; k >= 0; k--) {
            if (pointInShape(x, y, wb.shapes[k])) {
              wb.shapes.splice(k, 1);
              wb.mesh = null; wb.solution = null; refreshUI();
              return;
            }
          }
        } else if (wb.cadTool === 'polyAdd') {
          if (wb.polyDraft.length >= 3 && Math.hypot(sx - wb.polyDraft[0].x, sy - wb.polyDraft[0].y) < 10) {
            wb.shapes.push({ type: 'poly', op: 'add', pts: wb.polyDraft.slice() });
            wb.polyDraft = []; wb.mesh = null; wb.solution = null; refreshUI();
          } else {
            wb.polyDraft.push({ x: sx, y: sy });
          }
        } else {
          wb.drag = { x0: sx, y0: sy, x1: sx, y1: sy };
        }
      } else if (wb.stage === 'setup' && wb.mesh) {
        wb.drag = { x0: x, y0: y, x1: x, y1: y };
      }
    });

    c.addEventListener('mousemove', (e) => {
      const [x, y] = getMm(e);
      wb.cursorMm = [x, y];
      if (wb.drag) {
        wb.drag.x1 = wb.stage === 'cad' ? snapMm(x) : x;
        wb.drag.y1 = wb.stage === 'cad' ? snapMm(y) : y;
      }
      // Live element hover probe in Results stage
      if (wb.stage === 'results' && wb.mesh && wb.solution && !wb.solution.singular) {
        let hit = -1;
        for (let t = 0; t < wb.mesh.tris.length; t++) {
          const [i, j, m] = wb.mesh.tris[t];
          const a = wb.mesh.nodes[i], b = wb.mesh.nodes[j], d = wb.mesh.nodes[m];
          if (pointInPoly(x, y, [a, b, d])) { hit = t; break; }
        }
        wb.hoverTri = hit;
      } else {
        wb.hoverTri = -1;
      }
    });

    c.addEventListener('mouseup', () => {
      if (!wb.drag) return;
      const d = wb.drag;
      wb.drag = null;

      if (wb.stage === 'cad') {
        if (wb.cadTool === 'rectAdd' || wb.cadTool === 'slotCut') {
          const rx = Math.min(d.x0, d.x1), ry = Math.min(d.y0, d.y1);
          const rw = Math.abs(d.x1 - d.x0), rh = Math.abs(d.y1 - d.y0);
          if (rw >= 10 && rh >= 10) {
            wb.shapes.push({ type: 'rect', op: wb.cadTool === 'slotCut' ? 'cut' : 'add', x: rx, y: ry, w: rw, h: rh });
            wb.mesh = null; wb.solution = null; refreshUI();
          }
        } else if (wb.cadTool === 'holeCut') {
          const r = Math.max(6, Math.round(Math.hypot(d.x1 - d.x0, d.y1 - d.y0)));
          wb.shapes.push({ type: 'circle', op: 'cut', cx: d.x0, cy: d.y0, r });
          wb.mesh = null; wb.solution = null; refreshUI();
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
        wb.solution = null;
        refreshUI();
      }
    });

    c.addEventListener('dblclick', () => {
      if (wb.stage === 'cad' && wb.cadTool === 'polyAdd' && wb.polyDraft.length >= 3) {
        wb.shapes.push({ type: 'poly', op: 'add', pts: wb.polyDraft.slice() });
        wb.polyDraft = []; wb.mesh = null; wb.solution = null; refreshUI();
      }
    });
  }

  /* ---------- Refresh ANSYS Outline Tree, Right Inspector & Metrics ---------- */
  function refreshUI() {
    // 1. Update Left Project Tree Status Badges
    const hasCAD = wb.shapes.some(s => s.op === 'add');
    const hasMesh = !!(wb.mesh && wb.mesh.tris.length);
    const hasBC = !!(wb.mesh && wb.mesh.nodes.some(n => n.fixX || n.fixY) && wb.mesh.nodes.some(n => Math.hypot(n.fx, n.fy) > 1));
    const hasSol = !!(wb.solution && !wb.solution.singular);

    document.querySelectorAll('#mode-workbench .tree-item').forEach(el => {
      el.classList.toggle('active', el.dataset.stage === wb.stage);
    });
    const setBadge = (id, ok, txt) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.textContent = txt;
      b.className = 'tree-badge ' + (ok ? 'ok' : 'pend');
    };
    setBadge('tbCad', hasCAD, hasCAD ? `${wb.shapes.length} Shapes` : 'Empty');
    setBadge('tbMat', true, S.MATERIALS[wb.matKey].name.split(' ')[0]);
    setBadge('tbMesh', hasMesh, hasMesh ? `${wb.mesh.tris.length} Tris` : 'Pending');
    setBadge('tbSetup', hasBC, hasBC ? 'Ready' : 'Need BC');
    setBadge('tbSol', hasSol, hasSol ? 'Solved ✓' : (wb.solution?.singular ? 'Error ⚠' : 'Run ⚡'));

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
        insp.innerHTML = `
          <div class="fem-sub-lbl">Engineering Material Library</div>
          <select class="fem-select" onchange="FEMWorkbench.setMaterial(this.value)">${opts}</select>
          <div class="mat-props">
            <div><span>Young's Modulus (E)</span><strong>${(m.E / 1e9).toFixed(0)} GPa</strong></div>
            <div><span>Poisson's Ratio (ν)</span><strong>${m.nu.toFixed(2)}</strong></div>
            <div><span>Yield Strength (S_y)</span><strong>${(m.Sy / 1e6).toFixed(0)} MPa</strong></div>
            <div><span>Density (ρ)</span><strong>${m.rho} kg/m³</strong></div>
          </div>
          <div class="control-group" style="margin-top:12px;">
            <div class="control-top"><span>2D Plane-Stress Thickness (t)</span><code id="wbLblT">${wb.t_mm} mm</code></div>
            <input type="range" min="2" max="30" step="1" value="${wb.t_mm}" oninput="FEMWorkbench.setThickness(this.value)">
          </div>
          <button class="btn primary" style="width:100%;justify-content:center;margin-top:8px;" onclick="FEMWorkbench.goStage('mesh')">Next: Generate Mesh &rarr;</button>`;
      } else if (wb.stage === 'mesh') {
        const mq = wb.meshQuality || { avgAR: 1, maxAR: 1, minAreaMm2: 0 };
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
            <div><span>Min Element Area</span><strong>${mq.minAreaMm2.toFixed(1)} mm²</strong></div>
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
            <button class="btn ${wb.bcTool === 'force' ? 'primary' : ''}" onclick="FEMWorkbench.setBcTool('force')">Apply Force →</button>
            <button class="btn ${wb.bcTool === 'clearBC' ? 'primary' : ''}" onclick="FEMWorkbench.setBcTool('clearBC')">Erase BC/Load</button>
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
          <div class="fem-cad-tip">Active BCs: <strong>${nFix}</strong> supported nodes · <strong>${nLoad}</strong> loaded nodes</div>
          <button class="btn primary" style="width:100%;justify-content:center;margin-top:10px;" onclick="FEMWorkbench.solveWorkbench()">&#9889; SOLVE 2D FEA ([K]{u}={F})</button>`;
      } else {
        const flds = [
          ['vm', 'Von Mises σ_vm'], ['disp', 'Deformation |u|'], ['sig1', 'Max Principal σ₁'],
          ['sxx', 'Normal σ_xx'], ['syy', 'Normal σ_yy'], ['txy', 'Shear τ_xy'], ['fos', 'Safety Factor']
        ];
        insp.innerHTML = `
          <div class="fem-sub-lbl">ANSYS Result Contour Plot</div>
          <div class="mini-pill-row" style="margin-bottom:12px;">
            ${flds.map(([k, l]) => `<button class="mini-pill ${wb.field === k ? 'active' : ''}" onclick="FEMWorkbench.setField('${k}')">${l}</button>`).join('')}
          </div>
          <div class="control-group">
            <div class="control-top"><span>Deformation Exaggeration</span><code id="wbLblDef">${wb.defScale.toFixed(1)}×</code></div>
            <input type="range" min="0" max="2.5" step="0.1" value="${wb.defScale}" oninput="FEMWorkbench.setDefScale(this.value)">
          </div>
          <label class="fem-check"><input type="checkbox" ${wb.showWire ? 'checked' : ''} onchange="FEMWorkbench.setOpt('showWire',this.checked)"> Show Finite Element Mesh Edges</label>
          <label class="fem-check"><input type="checkbox" ${wb.showProbes ? 'checked' : ''} onchange="FEMWorkbench.setOpt('showProbes',this.checked)"> Show MAX / MIN Callout Flags</label>
          <div class="cad-tool-grid" style="margin-top:12px;">
            <button class="btn" onclick="FEMWorkbench.toggleAnim()">${wb.animOn ? '⏸ Pause' : '▶ Animate'}</button>
            <button class="btn" onclick="FEMWorkbench.exportCSV()">&#8681; CSV Report</button>
            <button class="btn" onclick="FEMWorkbench.goStage('cad')">✎ Edit CAD</button>
            <button class="btn primary" onclick="FEMWorkbench.solveWorkbench()">&#9889; Re-Solve</button>
          </div>`;
      }
    }

    // 3. Update 4 Bottom Metrics & Status Banner
    const st = document.getElementById('wbStatus');
    const setM = (i, l, v) => {
      const a = document.getElementById('wbML_' + i), b = document.getElementById('wbMV_' + i);
      if (a) a.textContent = l;
      if (b) b.textContent = v;
    };
    if (wb.solution && !wb.solution.singular) {
      const s = wb.solution;
      const fail = s.minFoS < 1.0;
      st.textContent = fail
        ? `⚠ YIELD EXCEEDED (FoS = ${s.minFoS.toFixed(2)}) · Solved ${s.ndof} DOFs in ${s.solveMs.toFixed(1)} ms`
        : `✓ Converged (${s.nNodes} Nodes · ${s.nElem} Tris · ${s.ndof} DOFs in ${s.solveMs.toFixed(1)} ms)`;
      st.style.color = fail ? 'var(--red)' : 'var(--green)';
      setM(0, 'Peak Von Mises', s.maxVM.toFixed(1) + ' MPa');
      setM(1, 'Max Deformation', s.maxDispMm.toFixed(3) + ' mm');
      setM(2, 'Min Safety Factor', s.minFoS > 50 ? '>50×' : s.minFoS.toFixed(2) + '×');
      setM(3, 'Part Mass / AR', `${(s.totalMassKg * 1000).toFixed(0)} g · AR ${s.avgAR.toFixed(2)}`);
    } else if (wb.solution && wb.solution.singular) {
      st.textContent = '⚠ ' + wb.solution.reason;
      st.style.color = 'var(--red)';
      setM(0, 'Solver Status', 'Unconstrained');
      setM(1, 'Mesh Size', wb.mesh ? `${wb.mesh.tris.length} Tris` : 'None');
      setM(2, 'Fix', 'Add Support');
      setM(3, 'Next Step', 'Step 4 Setup');
    } else {
      st.textContent = wb.mesh ? `Mesh Ready (${wb.mesh.nodes.length} Nodes · ${wb.mesh.tris.length} Tris) — Click ⚡ SOLVE` : 'Draw 2D CAD Geometry to Begin';
      st.style.color = 'var(--cobalt)';
      setM(0, 'CAD Primitives', `${wb.shapes.length}`);
      setM(1, 'Mesh Nodes', wb.mesh ? `${wb.mesh.nodes.length}` : '—');
      setM(2, 'Elements', wb.mesh ? `${wb.mesh.tris.length} CST` : '—');
      setM(3, 'Material', S.MATERIALS[wb.matKey].name.split(' ')[0]);
    }
  }

  function exportCSV() {
    const s = wb.solution;
    if (!s || s.singular) return;
    const rows = [
      ['kapushenoy.com/fem 2D CAD-FEA Report', 'Material: ' + S.MATERIALS[wb.matKey].name, 'Thickness: ' + wb.t_mm + ' mm'],
      ['Element', 'Node1', 'Node2', 'Node3', 'VonMises(MPa)', 'SigmaXX(MPa)', 'SigmaYY(MPa)', 'TauXY(MPa)', 'Principal1(MPa)', 'FoS']
    ];
    s.elemStress.forEach(e => rows.push([
      e.id, e.nodes[0] + 1, e.nodes[1] + 1, e.nodes[2] + 1,
      e.vm.toFixed(2), e.sxx.toFixed(2), e.syy.toFixed(2), e.txy.toFixed(2), e.sig1.toFixed(2), e.fos.toFixed(2)
    ]));
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `kapushenoy_2d_cad_fea_${wb.preset}.csv`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function init() {
    bindWorkbenchCanvas();
    loadPreset('lug');
    (function loop() {
      drawWorkbench();
      requestAnimationFrame(loop);
    })();
  }

  return {
    init, loadPreset, solveWorkbench, handleSVGUpload, exportCSV,
    goStage(st) {
      if ((st === 'mesh' || st === 'setup') && !wb.mesh) generateMeshFromCAD(false);
      if (st === 'results' && !wb.solution) { solveWorkbench(); return; }
      wb.stage = st; refreshUI();
    },
    setCadTool(t) { wb.cadTool = t; wb.polyDraft = []; refreshUI(); },
    finishPoly() {
      if (wb.polyDraft.length >= 3) {
        wb.shapes.push({ type: 'poly', op: 'add', pts: wb.polyDraft.slice() });
        wb.polyDraft = []; wb.mesh = null; wb.solution = null; refreshUI();
      }
    },
    clearCAD() { wb.preset = 'custom'; wb.shapes = []; wb.polyDraft = []; wb.mesh = null; wb.solution = null; refreshUI(); },
    setMaterial(k) { wb.matKey = k; wb.solution = null; refreshUI(); },
    setThickness(v) { wb.t_mm = parseFloat(v); const l = document.getElementById('wbLblT'); if (l) l.textContent = v + ' mm'; wb.solution = null; },
    setElemSize(v) { wb.elemSize = parseFloat(v); const l = document.getElementById('wbLblH'); if (l) l.textContent = v + ' mm'; },
    setMeshPreset(h) { wb.elemSize = h; generateMeshFromCAD(false); },
    setMeshPattern(p) { wb.meshPattern = p; generateMeshFromCAD(false); },
    setSnapCurves(b) { wb.snapCurves = !!b; generateMeshFromCAD(false); },
    remesh() { generateMeshFromCAD(false); },
    remeshAndSolve() { generateMeshFromCAD(false); solveWorkbench(); },
    setBcTool(t) { wb.bcTool = t; refreshUI(); },
    setForceMag(v) { wb.forceMagKN = parseFloat(v); const l = document.getElementById('wbLblF'); if (l) l.textContent = v + ' kN'; },
    setForceAng(v) { wb.forceAngleDeg = parseFloat(v); refreshUI(); },
    setField(f) { wb.field = f; refreshUI(); },
    setDefScale(v) { wb.defScale = parseFloat(v); const l = document.getElementById('wbLblDef'); if (l) l.textContent = parseFloat(v).toFixed(1) + '×'; },
    setOpt(k, v) { wb[k] = v; },
    toggleAnim() { wb.animOn = !wb.animOn; refreshUI(); }
  };
})();

/* ============================================================================
 * INTERACTIVE 1D · 2D · 3D FINITE ELEMENT & MESH FUNDAMENTALS ACADEMY
 * Rotating 3D Wireframe/Solid Element Renderer (Drag to Rotate!)
 * ============================================================================ */
window.FEMElementGuide = (function () {
  'use strict';

  const ELEMENTS = {
    bar1d: {
      dim: '1D Line Element', name: '1D Bar / Truss (LINK180 · 2 Nodes)',
      nodesCount: 2, dofsPerNode: '1 (u_x) or 2D (u_x, u_y)', totalDofs: '2–4',
      order: 'Linear (C⁰)', gauss: '1 Gauss Point',
      when: 'Use when 1 dimension (Length) is much larger than width & thickness (L ≫ b, h) and the member carries ONLY axial tension/compression.',
      ansys: 'Steel bridge trusses, space frames, landing gear struts, guy cables.',
      nodes: [[-1.2, 0, 0], [1.2, 0, 0]],
      edges: [[0, 1]],
      faces: [],
      gPts: [[0, 0, 0]]
    },
    beam1d: {
      dim: '1D Structural Element', name: '1D Euler–Bernoulli Beam (BEAM188 · 2 Nodes)',
      nodesCount: 2, dofsPerNode: '2 (w, θ_z) · 3D: 6 DOFs', totalDofs: '4 (2D) / 12 (3D)',
      order: 'Cubic Hermite (C¹)', gauss: '2 Gauss Points',
      when: 'Use for slender structural members carrying transverse bending moments, shear forces, and torsion.',
      ansys: 'Aircraft wing spars, shafts, building girders, chassis rails.',
      nodes: [[-1.2, 0, 0], [1.2, 0, 0]],
      edges: [[0, 1]],
      faces: [],
      gPts: [[-0.69, 0, 0], [0.69, 0, 0]],
      showRot: true
    },
    tri2d: {
      dim: '2D Surface Element', name: '2D Triangle CST (PLANE182 · 3 Nodes)',
      nodesCount: 3, dofsPerNode: '2 (u_x, u_y)', totalDofs: '6 DOFs',
      order: 'Linear (Constant Strain)', gauss: '1 Centroid Point',
      when: 'Use for thin flat plates (t ≪ L, W) or curved shells! Triangles auto-mesh ANY complex 2D CAD drawing with holes effortlessly.',
      ansys: 'Gusset plates, aircraft wing ribs, sheet-metal brackets, fuselage skins.',
      nodes: [[-1.0, -0.75, 0], [1.05, -0.75, 0], [0.05, 0.95, 0]],
      edges: [[0, 1], [1, 2], [2, 0]],
      faces: [[0, 1, 2]],
      gPts: [[0.03, -0.18, 0]]
    },
    quad2d: {
      dim: '2D Surface Element', name: '2D Bilinear Quad (Q4 / SHELL181 · 4 Nodes)',
      nodesCount: 4, dofsPerNode: '2 (Plane) / 6 (Shell)', totalDofs: '8–24 DOFs',
      order: 'Bilinear (Isoparametric)', gauss: '2×2 = 4 Gauss Points',
      when: 'Preferred over triangles in bending & high-accuracy stress regions—gives smoother stress gradients with fewer elements.',
      ansys: 'Automotive body panels, pressure vessel shells, composite wing skins.',
      nodes: [[-0.95, -0.75, 0], [0.95, -0.75, 0], [0.95, 0.75, 0], [-0.95, 0.75, 0]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
      faces: [[0, 1, 2, 3]],
      gPts: [[-0.55, -0.43, 0], [0.55, -0.43, 0], [0.55, 0.43, 0], [-0.55, 0.43, 0]]
    },
    tet3d: {
      dim: '3D Solid Element', name: '3D Tetrahedron (SOLID185 / TET4 · 4 Nodes)',
      nodesCount: 4, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '12 DOFs (30 for TET10)',
      order: 'Linear (TET4) / Quad (TET10)', gauss: '1 (TET4) / 4 (TET10)',
      when: 'Use when all 3 dimensions (X, Y, Z) are comparable and stress varies through thickness! Auto-meshes ANY complex 3D CAD solid (STEP/IGES).',
      ansys: 'Cast engine blocks, jet turbine blades, landing gear forgings, CNC mounts.',
      nodes: [[0, 1.05, 0], [-0.95, -0.65, 0.65], [0.95, -0.65, 0.65], [0, -0.65, -0.95]],
      edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]],
      faces: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]],
      gPts: [[0, -0.22, 0.08]]
    },
    hex3d: {
      dim: '3D Solid Element', name: '3D Hexahedron Brick (SOLID186 / HEX8 · 8 Nodes)',
      nodesCount: 8, dofsPerNode: '3 (u_x, u_y, u_z)', totalDofs: '24 DOFs (60 for HEX20)',
      order: 'Trilinear (HEX8) / Quad (HEX20)', gauss: '2×2×2 = 8 Gauss Points',
      when: 'Gold standard of 3D FEA! Delivers superior stress accuracy and lower element count than tetrahedra on sweepable 3D geometries.',
      ansys: 'Gear teeth contact, turbine discs, bolted flanges, MRE elastomer pads.',
      nodes: [
        [-0.78, -0.78, -0.78], [0.78, -0.78, -0.78], [0.78, 0.78, -0.78], [-0.78, 0.78, -0.78],
        [-0.78, -0.78, 0.78], [0.78, -0.78, 0.78], [0.78, 0.78, 0.78], [-0.78, 0.78, 0.78]
      ],
      edges: [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7]
      ],
      faces: [
        [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
        [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]
      ],
      gPts: [
        [-0.45, -0.45, -0.45], [0.45, -0.45, -0.45], [0.45, 0.45, -0.45], [-0.45, 0.45, -0.45],
        [-0.45, -0.45, 0.45], [0.45, -0.45, 0.45], [0.45, 0.45, 0.45], [-0.45, 0.45, 0.45]
      ]
    }
  };

  let curKey = 'hex3d';
  let yaw = 0.55, pitch = 0.38;
  let dragging = false, lastX = 0, lastY = 0;

  function selectElem(key) {
    if (!ELEMENTS[key]) return;
    curKey = key;
    document.querySelectorAll('.eg-btn').forEach(b => b.classList.toggle('active', b.dataset.el === key));
    const el = ELEMENTS[key];
    const info = document.getElementById('egInfo');
    if (info) {
      info.innerHTML = `
        <div class="eyebrow" style="margin-bottom:4px;">${el.dim}</div>
        <h3 style="font-family:'Newsreader',serif;font-size:1.35rem;margin-bottom:10px;">${el.name}</h3>
        <div class="mat-props">
          <div><span>Nodes per Element</span><strong>${el.nodesCount} Nodes</strong></div>
          <div><span>DOFs per Node</span><strong>${el.dofsPerNode}</strong></div>
          <div><span>Element Stiffness Size</span><strong>${el.totalDofs}</strong></div>
          <div><span>Interpolation / Gauss</span><strong>${el.order} · ${el.gauss}</strong></div>
        </div>
        <div class="callout good" style="margin-top:12px;"><strong>When to Pick This Element:</strong> ${el.when}</div>
        <div class="callout" style="margin-top:8px;"><strong>Real ANSYS / Industry Applications:</strong> ${el.ansys}</div>`;
    }
  }

  function proj(pt, cx, cy, sc) {
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = pt[0] * cyaw - pt[2] * syaw;
    const z1 = pt[0] * syaw + pt[2] * cyaw;
    const y2 = pt[1] * cp - z1 * sp;
    const z2 = pt[1] * sp + z1 * cp;
    const persp = 4.2 / (4.2 - z2);
    return [cx + x1 * sc * persp, cy - y2 * sc * persp, z2];
  }

  function draw3D() {
    const c = document.getElementById('egCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    if (!dragging) yaw += 0.008;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#070E1D'); bg.addColorStop(1, '#0E1B33');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    const el = ELEMENTS[curKey];
    const cx = w / 2, cy = h / 2 + 8, sc = 112;
    const pts = el.nodes.map(n => proj(n, cx, cy, sc));

    // Depth-sorted translucent 3D faces
    if (el.faces.length) {
      const sorted = el.faces.map(f => ({
        f, z: f.reduce((s, idx) => s + pts[idx][2], 0) / f.length
      })).sort((a, b) => a.z - b.z);
      sorted.forEach(({ f }) => {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        f.forEach((idx, i) => { if (i === 0) ctx.moveTo(pts[idx][0], pts[idx][1]); else ctx.lineTo(pts[idx][0], pts[idx][1]); });
        ctx.closePath(); ctx.fill();
      });
    }

    // Crisp glowing element edges
    ctx.save(); ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 10;
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = el.faces.length ? 2.4 : 4.2;
    el.edges.forEach(([a, b]) => {
      ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
    });
    ctx.restore();

    // Gauss Integration Points (gold diamonds)
    el.gPts.forEach(gp => {
      const p = proj(gp, cx, cy, sc);
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, Math.PI * 2); ctx.fill();
    });

    // Numbered Nodes
    pts.forEach((p, idx) => {
      ctx.fillStyle = '#34D399'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.font = '800 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), p[0], p[1] + 3.5);
    });

    // Legend caption
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ROTATE 3D ELEMENT · GREEN = NODES · GOLD = GAUSS POINTS', 14, 22);
    ctx.fillStyle = '#38BDF8'; ctx.fillText(`${el.dim.toUpperCase()} — ${el.nodesCount} NODES`, 14, h - 14);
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
    selectElem('hex3d');
    (function loop() {
      draw3D();
      requestAnimationFrame(loop);
    })();
  }

  return { init, selectElem };
})();
