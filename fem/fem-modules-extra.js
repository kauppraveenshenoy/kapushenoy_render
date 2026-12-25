/* ============================================================================
 * kapushenoy.com/fem — Interactive FEM Engineering Modules (Mode 5)
 * Exports window.FEMExtraModules = { init(hostElOrId), redraw(), selectModule(id), _math }
 *
 * 4 High-Craft Interactive ANSYS-Grade FEM Theory Modules:
 *   1. Isoparametric Shape Functions & Jacobian Distortion Lab (2D Q4 / 3D HEX8)
 *   2. 3D Stress Tensor, 3D Mohr's Circles & Yield Surface Lab (Exact Cubic Eigen)
 *   3. Global Stiffness Matrix [K] Sparsity, Bandwidth & Solver Cost Lab (RCM)
 *   4. 3D Rigid-Body Modes (6 DOFs) & Singular [K] Boundary Condition Lab (3-2-1)
 *
 * Visual System: Geist + Geist Mono, flat B4 surfaces, full perimeter borders,
 * Day Mode & Obsidian Night Mode (#000000/#181818/#1F1F1F/#272727/#313131).
 * ============================================================================ */

(function (global) {
  'use strict';

  const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, sans-serif";
  const FONT_MONO = "'Geist Mono', ui-monospace, monospace";
  const GP = 1 / Math.sqrt(3);

  const Q4_GAUSS = [
    { label: 'G1', xi: -GP, eta: -GP },
    { label: 'G2', xi:  GP, eta: -GP },
    { label: 'G3', xi:  GP, eta:  GP },
    { label: 'G4', xi: -GP, eta:  GP }
  ];

  const HEX_SIGNS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
  ];
  const HEX_GAUSS = [
    [-GP, -GP, -GP], [GP, -GP, -GP], [GP, GP, -GP], [-GP, GP, -GP],
    [-GP, -GP,  GP], [GP, -GP,  GP], [GP, GP,  GP], [-GP, GP,  GP]
  ];
  const HEX_FACES = [
    [0, 3, 2, 1], [4, 5, 6, 7],
    [0, 1, 5, 4], [3, 7, 6, 2],
    [0, 4, 7, 3], [1, 2, 6, 5]
  ];
  const HEX_EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];

  /* ---------- Utilities & Theme Palette ---------- */
  function isDark() {
    try {
      return !!(global.document && global.document.documentElement &&
        global.document.documentElement.dataset &&
        global.document.documentElement.dataset.theme === 'dark');
    } catch (_) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function getPalette() {
    if (isDark()) {
      return {
        dark: true,
        bg: '#181818',
        well: '#000000',
        elevated: '#1F1F1F',
        interactive: '#272727',
        border: '#272727',
        borderStrong: '#313131',
        grid: 'rgba(255, 255, 255, 0.065)',
        axis: '#52525B',
        ink: '#F5F5F5',
        muted: '#A1A1AA',
        subtle: '#71717A',
        cobalt: '#60A5FA',
        cobaltSoft: 'rgba(96, 165, 250, 0.16)',
        teal: '#2DD4BF',
        tealSoft: 'rgba(45, 212, 191, 0.15)',
        emerald: '#34D399',
        emeraldSoft: 'rgba(52, 211, 153, 0.16)',
        amber: '#FBBF24',
        amberSoft: 'rgba(251, 191, 36, 0.16)',
        coral: '#FB7185',
        coralSoft: 'rgba(251, 113, 133, 0.22)',
        violet: '#A78BFA',
        wire: 'rgba(245, 245, 245, 0.60)',
        wireDim: 'rgba(161, 161, 170, 0.28)',
        ghost: 'rgba(161, 161, 170, 0.30)',
        onAccent: '#000000'
      };
    }
    return {
      dark: false,
      bg: '#FFFFFF',
      well: '#FAFAFA',
      elevated: '#F4F4F5',
      interactive: '#F4F4F5',
      border: '#E4E4E7',
      borderStrong: '#D4D4D8',
      grid: 'rgba(10, 10, 10, 0.065)',
      axis: '#A1A1AA',
      ink: '#0A0A0A',
      muted: '#52525B',
      subtle: '#71717A',
      cobalt: '#1D4ED8',
      cobaltSoft: 'rgba(29, 78, 216, 0.11)',
      teal: '#0D9488',
      tealSoft: 'rgba(13, 148, 136, 0.11)',
      emerald: '#059669',
      emeraldSoft: 'rgba(5, 150, 105, 0.12)',
      amber: '#D97706',
      amberSoft: 'rgba(217, 119, 6, 0.14)',
      coral: '#E11D48',
      coralSoft: 'rgba(225, 29, 72, 0.16)',
      violet: '#7C3AED',
      wire: 'rgba(10, 10, 10, 0.65)',
      wireDim: 'rgba(82, 82, 91, 0.28)',
      ghost: 'rgba(82, 82, 91, 0.28)',
      onAccent: '#FFFFFF'
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function setupCanvas(canvasEl, fallbackW, fallbackH) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function') return null;
    if (!canvasEl.__fmeBaseW) {
      canvasEl.__fmeBaseW = parseInt(canvasEl.getAttribute && canvasEl.getAttribute('width'), 10) || fallbackW || 560;
      canvasEl.__fmeBaseH = parseInt(canvasEl.getAttribute && canvasEl.getAttribute('height'), 10) || fallbackH || 340;
    }
    const baseW = canvasEl.__fmeBaseW;
    const baseH = canvasEl.__fmeBaseH;
    let cssW = baseW;
    let cssH = baseH;
    if (typeof canvasEl.getBoundingClientRect === 'function') {
      const rect = canvasEl.getBoundingClientRect();
      if (rect && rect.width > 40) {
        cssW = Math.round(rect.width);
        cssH = rect.height > 40 ? Math.round(rect.height) : Math.max(200, Math.round(cssW * (baseH / baseW)));
      }
    }
    const dpr = clamp(global.devicePixelRatio || 1, 1, 2.5);
    const tw = Math.max(1, Math.round(cssW * dpr));
    const th = Math.max(1, Math.round(cssH * dpr));
    if (canvasEl.width !== tw || canvasEl.height !== th) {
      canvasEl.width = tw;
      canvasEl.height = th;
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: cssW, h: cssH, dpr: dpr };
  }

  function fmtBytes(bytes) {
    if (!isFinite(bytes) || bytes < 0) return '0 B';
    if (bytes < 1024) return Math.round(bytes) + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function fmtOps(ops) {
    if (!isFinite(ops) || ops < 0) return '0';
    if (ops < 1e3) return Math.round(ops) + ' ops';
    if (ops < 1e6) return (ops / 1e3).toFixed(1) + 'k ops';
    if (ops < 1e9) return (ops / 1e6).toFixed(2) + 'M ops';
    return (ops / 1e9).toFixed(2) + 'G ops';
  }

  /* ============================================================================
   * PURE MATHEMATICAL KERNELS (Exported on _math for rigorous JSC verification)
   * ============================================================================ */

  /* --- Math Kernel 1: Q4 Isoparametric Mapping & Jacobian --- */
  function evalQ4(nodes, xi, eta) {
    const N = [
      0.25 * (1 - xi) * (1 - eta),
      0.25 * (1 + xi) * (1 - eta),
      0.25 * (1 + xi) * (1 + eta),
      0.25 * (1 - xi) * (1 + eta)
    ];
    const dNdXi = [
      -0.25 * (1 - eta),
       0.25 * (1 - eta),
       0.25 * (1 + eta),
      -0.25 * (1 + eta)
    ];
    const dNdEta = [
      -0.25 * (1 - xi),
      -0.25 * (1 + xi),
       0.25 * (1 + xi),
       0.25 * (1 - xi)
    ];
    let x = 0, y = 0;
    let j00 = 0, j01 = 0, j10 = 0, j11 = 0;
    for (let i = 0; i < 4; i++) {
      x += N[i] * nodes[i].x;
      y += N[i] * nodes[i].y;
      j00 += dNdXi[i] * nodes[i].x;
      j01 += dNdXi[i] * nodes[i].y;
      j10 += dNdEta[i] * nodes[i].x;
      j11 += dNdEta[i] * nodes[i].y;
    }
    const detJ = j00 * j11 - j01 * j10;
    return {
      x: x, y: y,
      N: N,
      sumN: N[0] + N[1] + N[2] + N[3],
      J: [[j00, j01], [j10, j11]],
      detJ: detJ
    };
  }

  function invertQ4Point(nodes, tx, ty) {
    let xi = 0, eta = 0;
    for (let iter = 0; iter < 10; iter++) {
      const ev = evalQ4(nodes, xi, eta);
      const rx = tx - ev.x;
      const ry = ty - ev.y;
      if (rx * rx + ry * ry < 1e-10) break;
      const det = ev.detJ;
      if (Math.abs(det) < 1e-10) break;
      // dx = J^T * d(xi, eta) -> dx = J00*dxi + J10*deta, dy = J01*dxi + J11*deta
      const dxi = (ev.J[1][1] * rx - ev.J[1][0] * ry) / det;
      const deta = (-ev.J[0][1] * rx + ev.J[0][0] * ry) / det;
      xi = clamp(xi + dxi, -1.25, 1.25);
      eta = clamp(eta + deta, -1.25, 1.25);
    }
    if (Math.abs(xi) <= 1.04 && Math.abs(eta) <= 1.04) {
      return { xi: clamp(xi, -1, 1), eta: clamp(eta, -1, 1), inside: true };
    }
    return { xi: clamp(xi, -1, 1), eta: clamp(eta, -1, 1), inside: false };
  }

  function evalQ4Diagnostics(nodes) {
    const gauss = Q4_GAUSS.map(function (g) {
      const ev = evalQ4(nodes, g.xi, g.eta);
      return { label: g.label, xi: g.xi, eta: g.eta, x: ev.x, y: ev.y, detJ: ev.detJ };
    });
    // Also sample corners so concave non-convex fold is always detected even near edges
    const cornerSamples = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    let minAll = Infinity, maxAll = -Infinity, minGauss = Infinity, maxGauss = -Infinity;
    for (let i = 0; i < gauss.length; i++) {
      if (gauss[i].detJ < minGauss) minGauss = gauss[i].detJ;
      if (gauss[i].detJ > maxGauss) maxGauss = gauss[i].detJ;
      if (gauss[i].detJ < minAll) minAll = gauss[i].detJ;
      if (gauss[i].detJ > maxAll) maxAll = gauss[i].detJ;
    }
    for (let i = 0; i < cornerSamples.length; i++) {
      const dj = evalQ4(nodes, cornerSamples[i][0], cornerSamples[i][1]).detJ;
      if (dj < minAll) minAll = dj;
      if (dj > maxAll) maxAll = dj;
    }
    const invalid = minGauss <= 1e-6 || minAll <= 1e-6;
    const ratio = (!invalid && minGauss > 1e-9) ? (maxGauss / minGauss) : Infinity;
    const area = gauss.reduce(function (acc, g) { return acc + g.detJ; }, 0);
    return { gauss: gauss, minGauss: minGauss, maxGauss: maxGauss, minAll: minAll, ratio: ratio, area: area, invalid: invalid };
  }

  function evalHex8DetJ(pts, xi, eta, zeta) {
    let j00 = 0, j01 = 0, j02 = 0;
    let j10 = 0, j11 = 0, j12 = 0;
    let j20 = 0, j21 = 0, j22 = 0;
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 8; k++) {
      const s = HEX_SIGNS[k];
      const N = 0.125 * (1 + s[0] * xi) * (1 + s[1] * eta) * (1 + s[2] * zeta);
      const dxi = 0.125 * s[0] * (1 + s[1] * eta) * (1 + s[2] * zeta);
      const deta = 0.125 * s[1] * (1 + s[0] * xi) * (1 + s[2] * zeta);
      const dzeta = 0.125 * s[2] * (1 + s[0] * xi) * (1 + s[1] * eta);
      const p = pts[k];
      x += N * p[0]; y += N * p[1]; z += N * p[2];
      j00 += dxi * p[0];   j01 += dxi * p[1];   j02 += dxi * p[2];
      j10 += deta * p[0];  j11 += deta * p[1];  j12 += deta * p[2];
      j20 += dzeta * p[0]; j21 += dzeta * p[1]; j22 += dzeta * p[2];
    }
    const detJ = j00 * (j11 * j22 - j12 * j21) -
                 j01 * (j10 * j22 - j12 * j20) +
                 j02 * (j10 * j21 - j11 * j20);
    return { x: x, y: y, z: z, detJ: detJ };
  }

  /* --- Math Kernel 2: Exact 3D Stress Tensor Cubic Eigenvalue Solver --- */
  function solvePrincipalStresses3D(sx, sy, sz, txy, tyz, tzx, Sy) {
    const q = (sx + sy + sz) / 3;
    const a = sx - q;
    const b = sy - q;
    const c = sz - q;
    const p2 = a * a + b * b + c * c + 2 * (txy * txy + tyz * tyz + tzx * tzx);
    let e1, e2, e3;
    if (p2 < 1e-18) {
      e1 = q; e2 = q; e3 = q;
    } else {
      const p = Math.sqrt(p2 / 6);
      const invP = 1 / p;
      const b00 = a * invP, b11 = b * invP, b22 = c * invP;
      const b01 = txy * invP, b12 = tyz * invP, b02 = tzx * invP;
      const detB = b00 * (b11 * b22 - b12 * b12) -
                   b01 * (b01 * b22 - b12 * b02) +
                   b02 * (b01 * b12 - b11 * b02);
      const r = clamp(0.5 * detB, -1, 1);
      const phi = (r >= 1 - 1e-12) ? 0 : ((r <= -1 + 1e-12) ? (Math.PI / 3) : (Math.acos(r) / 3));
      e1 = q + 2 * p * Math.cos(phi);
      e3 = q + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
      e2 = 3 * q - e1 - e3;
    }
    const sorted = [e1, e2, e3].sort(function (u, v) { return v - u; });
    const s1 = sorted[0], s2 = sorted[1], s3 = sorted[2];
    const vm = Math.sqrt(0.5 * ((s1 - s2) * (s1 - s2) + (s2 - s3) * (s2 - s3) + (s3 - s1) * (s3 - s1)));
    const trescaEq = s1 - s3;
    const tauMax = 0.5 * trescaEq;
    const mean = (s1 + s2 + s3) / 3;
    const syVal = Math.max(1, Sy || 276);
    const fosVM = vm > 1e-6 ? syVal / vm : 99.9;
    const fosTresca = trescaEq > 1e-6 ? syVal / trescaEq : 99.9;
    return {
      s1: s1, s2: s2, s3: s3,
      vm: vm,
      tauMax: tauMax,
      trescaEq: trescaEq,
      mean: mean,
      fosVM: fosVM,
      fosTresca: fosTresca,
      // Exact deviatoric 2D yield plane projection (s1 - s2, s3 - s2)
      projA: s1 - s2,
      projB: s3 - s2,
      yieldedVM: vm > syVal,
      yieldedTresca: trescaEq > syVal
    };
  }

  /* --- Math Kernel 3: [K] Sparsity Graph, RCM Optimal Ordering & Solver Costs --- */
  function buildSparsityAnalysis(dim, nx, ny, nz, orderMode) {
    const d = dim === '1D' ? 1 : (dim === '3D' ? 3 : 2);
    const ex = clamp(Math.round(nx || 5), 2, d === 1 ? 32 : (d === 2 ? 10 : 6));
    const ey = d >= 2 ? clamp(Math.round(ny || 4), 1, d === 2 ? 8 : 4) : 0;
    const ez = d === 3 ? clamp(Math.round(nz || 2), 1, 4) : 0;

    const sx = ex + 1;
    const sy = d >= 2 ? (ey + 1) : 1;
    const sz = d === 3 ? (ez + 1) : 1;
    const nodeCount = sx * sy * sz;
    const dofPerNode = d;
    const totalDofs = nodeCount * dofPerNode;

    function nid(ix, iy, iz) {
      return (iz * sy + iy) * sx + ix;
    }

    // Build element-induced nodal adjacency graph
    const adjSets = new Array(nodeCount);
    for (let i = 0; i < nodeCount; i++) {
      adjSets[i] = {};
      adjSets[i][i] = true;
    }

    function connectElem(eNodes) {
      for (let i = 0; i < eNodes.length; i++) {
        for (let j = 0; j < eNodes.length; j++) {
          adjSets[eNodes[i]][eNodes[j]] = true;
        }
      }
    }

    if (d === 1) {
      for (let ix = 0; ix < ex; ix++) connectElem([nid(ix, 0, 0), nid(ix + 1, 0, 0)]);
    } else if (d === 2) {
      for (let iy = 0; iy < ey; iy++) {
        for (let ix = 0; ix < ex; ix++) {
          connectElem([nid(ix, iy, 0), nid(ix + 1, iy, 0), nid(ix + 1, iy + 1, 0), nid(ix, iy + 1, 0)]);
        }
      }
    } else {
      for (let iz = 0; iz < ez; iz++) {
        for (let iy = 0; iy < ey; iy++) {
          for (let ix = 0; ix < ex; ix++) {
            connectElem([
              nid(ix, iy, iz), nid(ix + 1, iy, iz), nid(ix + 1, iy + 1, iz), nid(ix, iy + 1, iz),
              nid(ix, iy, iz + 1), nid(ix + 1, iy, iz + 1), nid(ix + 1, iy + 1, iz + 1), nid(ix, iy + 1, iz + 1)
            ]);
          }
        }
      }
    }

    const adj = adjSets.map(function (s) {
      return Object.keys(s).map(function (k) { return parseInt(k, 10); });
    });

    // Build node permutation: oldToNew[oldId] = newId
    const oldToNew = new Array(nodeCount);
    if (orderMode === 'random') {
      // Deterministic LCG seeded Fisher-Yates shuffle
      const arr = new Array(nodeCount);
      for (let i = 0; i < nodeCount; i++) arr[i] = i;
      let seed = (nodeCount * 1103515245 + 12345) >>> 0;
      for (let i = nodeCount - 1; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const j = seed % (i + 1);
        const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      for (let i = 0; i < nodeCount; i++) oldToNew[i] = arr[i];
    } else if (orderMode === 'banded') {
      // Multi-strategy bandwidth minimizer: compare Shortest-Cross-Section Axis Sweep vs Reverse Cuthill-McKee (RCM)
      function evalMaxDiff(perm) {
        let md = 0;
        for (let u = 0; u < nodeCount; u++) {
          const nu = perm[u], nbrs = adj[u];
          for (let k = 0; k < nbrs.length; k++) {
            const diff = Math.abs(nu - perm[nbrs[k]]);
            if (diff > md) md = diff;
          }
        }
        return md;
      }

      // Candidate A: Shortest-Axis-First grid sweep (theoretically optimal on rectangular grids)
      const dims = [
        { ax: 0, n: sx },
        { ax: 1, n: sy },
        { ax: 2, n: sz }
      ].sort(function (a, b) { return a.n - b.n; });
      const permAxis = new Array(nodeCount);
      let cursor = 0;
      const c = [0, 0, 0];
      for (c[dims[2].ax] = 0; c[dims[2].ax] < dims[2].n; c[dims[2].ax]++) {
        for (c[dims[1].ax] = 0; c[dims[1].ax] < dims[1].n; c[dims[1].ax]++) {
          for (c[dims[0].ax] = 0; c[dims[0].ax] < dims[0].n; c[dims[0].ax]++) {
            permAxis[nid(c[0], c[1], c[2])] = cursor++;
          }
        }
      }

      // Candidate B: Reverse Cuthill-McKee (RCM) BFS ordering
      const visited = new Array(nodeCount).fill(false);
      const order = [];
      for (let start = 0; start < nodeCount; start++) {
        if (visited[start]) continue;
        let root = start, minDeg = adj[start].length;
        for (let u = start + 1; u < nodeCount; u++) {
          if (!visited[u] && adj[u].length < minDeg) { minDeg = adj[u].length; root = u; }
        }
        const queue = [root];
        visited[root] = true;
        while (queue.length) {
          const u = queue.shift();
          order.push(u);
          const nbrs = adj[u].filter(function (v) { return !visited[v]; });
          nbrs.sort(function (a, b) { return adj[a].length - adj[b].length; });
          for (let k = 0; k < nbrs.length; k++) {
            if (!visited[nbrs[k]]) { visited[nbrs[k]] = true; queue.push(nbrs[k]); }
          }
        }
      }
      order.reverse();
      const permRcm = new Array(nodeCount);
      for (let newId = 0; newId < nodeCount; newId++) permRcm[order[newId]] = newId;

      const bestPerm = evalMaxDiff(permAxis) <= evalMaxDiff(permRcm) ? permAxis : permRcm;
      for (let i = 0; i < nodeCount; i++) oldToNew[i] = bestPerm[i];
    } else {
      // Natural Row-Major (deliberately ordered along X first, then Y, then Z)
      for (let i = 0; i < nodeCount; i++) oldToNew[i] = i;
    }

    // Collect nonzero node-block pairs in new ordering & exact DOF bandwidth
    const blockPairs = [];
    let nodeBlockNnz = 0;
    let maxNodeDiff = 0;
    for (let u = 0; u < nodeCount; u++) {
      const nu = oldToNew[u];
      const nbrs = adj[u];
      for (let k = 0; k < nbrs.length; k++) {
        const nv = oldToNew[nbrs[k]];
        blockPairs.push([nu, nv]);
        nodeBlockNnz++;
        const diff = Math.abs(nu - nv);
        if (diff > maxNodeDiff) maxNodeDiff = diff;
      }
    }

    const nnz = nodeBlockNnz * dofPerNode * dofPerNode;
    const totalEntries = totalDofs * totalDofs;
    const sparsityPct = totalEntries > 0 ? (1 - nnz / totalEntries) * 100 : 0;
    const halfBandwidth = Math.min(totalDofs, (maxNodeDiff + 1) * dofPerNode);

    const denseRAM = totalEntries * 8;
    const bandedRAM = totalDofs * halfBandwidth * 8;
    const csrRAM = nnz * 12 + (totalDofs + 1) * 4;

    const denseOps = (totalDofs * totalDofs * totalDofs) / 3;
    const choleskyBandedOps = Math.max(totalDofs, (totalDofs * halfBandwidth * halfBandwidth) / 2);
    const estPcgIters = Math.max(8, Math.round(2.6 * Math.pow(totalDofs, 0.36)));
    const pcgOps = estPcgIters * (2 * nnz + 10 * totalDofs);

    return {
      dim: dim,
      nx: ex, ny: ey, nz: ez,
      orderMode: orderMode,
      nodeCount: nodeCount,
      dofPerNode: dofPerNode,
      totalDofs: totalDofs,
      nnz: nnz,
      totalEntries: totalEntries,
      sparsityPct: sparsityPct,
      halfBandwidth: halfBandwidth,
      blockPairs: blockPairs,
      denseRAM: denseRAM,
      bandedRAM: bandedRAM,
      csrRAM: csrRAM,
      denseOps: denseOps,
      choleskyBandedOps: choleskyBandedOps,
      pcgOps: pcgOps,
      estPcgIters: estPcgIters
    };
  }

  /* --- Math Kernel 4: Exact 6-DOF Rigid-Body Constraint Rank & Nullspace --- */
  const RBM_CORNERS = [
    { id: 'A', label: 'Corner A (0,0,0)', pos: [-1, -1, -1], rel: [0, 0, 0] },
    { id: 'B', label: 'Corner B (+L,0,0)', pos: [ 1, -1, -1], rel: [2, 0, 0] },
    { id: 'C', label: 'Corner C (0,+L,0)', pos: [-1,  1, -1], rel: [0, 2, 0] }
  ];
  const RBM_MODE_NAMES = ['Tx', 'Ty', 'Tz', 'Rx', 'Ry', 'Rz'];

  function analyzeRigidBodyModes(bcState) {
    // Express rigid-body kinematics about Corner A datum (p_rel = p - p_A):
    // u(p) = [Tx, Ty, Tz] + [Rx, Ry, Rz] x p_rel -> exact 1-to-1 3-2-1 mode locking!
    const rows = [];
    for (let ci = 0; ci < RBM_CORNERS.length; ci++) {
      const c = RBM_CORNERS[ci];
      const p = c.rel;
      const cfg = (bcState && bcState[c.id]) || {};
      if (cfg.x) rows.push([1, 0, 0, 0,  p[2], -p[1]]);
      if (cfg.y) rows.push([0, 1, 0, -p[2], 0,  p[0]]);
      if (cfg.z) rows.push([0, 0, 1,  p[1], -p[0], 0]);
    }

    const m = rows.length;
    // Copy matrix for RREF
    const M = rows.map(function (r) { return r.slice(); });
    const pivotCols = [];
    let rIdx = 0;
    for (let col = 0; col < 6 && rIdx < m; col++) {
      let piv = rIdx, maxAbs = Math.abs(M[rIdx][col]);
      for (let i = rIdx + 1; i < m; i++) {
        const v = Math.abs(M[i][col]);
        if (v > maxAbs) { maxAbs = v; piv = i; }
      }
      if (maxAbs < 1e-9) continue;
      if (piv !== rIdx) {
        const tmp = M[rIdx]; M[rIdx] = M[piv]; M[piv] = tmp;
      }
      const pv = M[rIdx][col];
      for (let j = col; j < 6; j++) M[rIdx][j] /= pv;
      for (let i = 0; i < m; i++) {
        if (i === rIdx) continue;
        const fac = M[i][col];
        if (Math.abs(fac) < 1e-12) continue;
        for (let j = col; j < 6; j++) M[i][j] -= fac * M[rIdx][j];
      }
      pivotCols.push(col);
      rIdx++;
    }

    const rank = pivotCols.length;
    const rbmCount = 6 - rank;
    const redundantCount = m - rank;

    // Extract raw nullspace basis vectors (one per free column)
    const freeCols = [];
    for (let col = 0; col < 6; col++) {
      if (pivotCols.indexOf(col) === -1) freeCols.push(col);
    }
    const rawNull = freeCols.map(function (fc) {
      const v = [0, 0, 0, 0, 0, 0];
      v[fc] = 1;
      for (let i = 0; i < pivotCols.length; i++) {
        v[pivotCols[i]] = -M[i][fc];
      }
      return v;
    });

    // Gram-Schmidt orthonormalize nullspace basis
    const orthoNull = [];
    for (let k = 0; k < rawNull.length; k++) {
      const v = rawNull[k].slice();
      for (let j = 0; j < orthoNull.length; j++) {
        const u = orthoNull[j];
        let dot = 0;
        for (let d = 0; d < 6; d++) dot += v[d] * u[d];
        for (let d = 0; d < 6; d++) v[d] -= dot * u[d];
      }
      let norm = 0;
      for (let d = 0; d < 6; d++) norm += v[d] * v[d];
      norm = Math.sqrt(norm);
      if (norm > 1e-9) {
        for (let d = 0; d < 6; d++) v[d] /= norm;
        orthoNull.push(v);
      }
    }

    // For each canonical DOF (Tx, Ty, Tz, Rx, Ry, Rz), project onto nullspace
    const modeFree = [];
    const modeVectors = [];
    for (let d = 0; d < 6; d++) {
      const proj = [0, 0, 0, 0, 0, 0];
      for (let j = 0; j < orthoNull.length; j++) {
        const c = orthoNull[j][d];
        for (let k = 0; k < 6; k++) proj[k] += c * orthoNull[j][k];
      }
      let len = 0;
      for (let k = 0; k < 6; k++) len += proj[k] * proj[k];
      len = Math.sqrt(len);
      const isFree = len > 1e-5;
      modeFree.push(isFree);
      if (isFree) {
        for (let k = 0; k < 6; k++) proj[k] /= len;
      }
      modeVectors.push(proj);
    }

    let status = 'determinate';
    let headline = 'STATICALLY DETERMINATE (6 BCs · Stable!)';
    if (rbmCount > 0) {
      status = 'singular';
      headline = 'det[K] = 0 · SINGULAR (' + rbmCount + ' unconstrained rigid-body mode' + (rbmCount > 1 ? 's' : '') + ')';
    } else if (redundantCount > 0) {
      status = 'overconstrained';
      headline = 'OVER-CONSTRAINED (Thermal Locking Risk!)';
    }

    return {
      bcCount: m,
      rank: rank,
      rbmCount: rbmCount,
      redundantCount: redundantCount,
      nullBasis: orthoNull,
      modeFree: modeFree,
      modeVectors: modeVectors,
      status: status,
      headline: headline
    };
  }

  /* ============================================================================
   * STYLESHEET INJECTION (Strict Geist + Flat B4 + Day/Obsidian + 390px Mobile)
   * ============================================================================ */
  let stylesInjected = false;
  function ensureStyles() {
    if (stylesInjected || !global.document || !global.document.head) return;
    if (global.document.getElementById('fem-modules-extra-styles')) {
      stylesInjected = true;
      return;
    }
    const st = global.document.createElement('style');
    st.id = 'fem-modules-extra-styles';
    st.textContent = [
      '.fme-shell{font-family:var(--font-sans,' + FONT_SANS + ');color:var(--ink,#0A0A0A);display:flex;flex-direction:column;gap:16px;max-width:100%;min-width:0;box-sizing:border-box;}',
      '.fme-shell *{box-sizing:border-box;}',
      '.fme-header{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;}',
      '.fme-head-copy{display:flex;flex-direction:column;gap:4px;max-width:680px;}',
      '.fme-eyebrow{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--cobalt,#1D4ED8);}',
      '.fme-h2{font-size:24px;line-height:32px;font-weight:600;letter-spacing:-0.015em;margin:0;color:var(--ink,#0A0A0A);text-wrap:balance;}',
      '.fme-sub{font-size:14px;line-height:20px;color:var(--muted,#52525B);margin:0;text-wrap:pretty;}',
      '.fme-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:8px;border-radius:12px;background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));}',
      '.fme-tab{font-family:var(--font-sans,' + FONT_SANS + ');font-size:14px;line-height:20px;font-weight:600;padding:8px 14px;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface,#FFFFFF);color:var(--muted,#52525B);cursor:pointer;transition:background-color 300ms cubic-bezier(0.22,1,0.36,1),color 300ms cubic-bezier(0.22,1,0.36,1),border-color 300ms cubic-bezier(0.22,1,0.36,1),transform 200ms cubic-bezier(0.22,1,0.36,1);}',
      '.fme-tab:hover{color:var(--ink,#0A0A0A);border-color:var(--border-strong,rgba(0,0,0,0.16));}',
      '.fme-tab:active{transform:scale(0.98);}',
      '.fme-tab:focus-visible,.fme-btn:focus-visible,.fme-range:focus-visible{outline:2px solid var(--cobalt,#1D4ED8);outline-offset:2px;}',
      '.fme-tab.active{background:var(--cobalt,#1D4ED8);border-color:var(--cobalt,#1D4ED8);color:var(--surface,#FFFFFF);}',
      '.fme-panel{display:none;flex-direction:column;gap:16px;background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:12px;padding:16px;min-width:0;max-width:100%;}',
      '.fme-panel.active{display:flex;}',
      '.fme-panel-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--border,rgba(0,0,0,0.085));}',
      '.fme-panel-title{font-size:18px;line-height:28px;font-weight:600;color:var(--ink,#0A0A0A);margin:0;text-wrap:balance;}',
      '.fme-panel-desc{font-size:14px;line-height:20px;color:var(--muted,#52525B);margin:2px 0 0;text-wrap:pretty;}',
      '.fme-status{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface-elevated,#F4F4F5);color:var(--ink,#0A0A0A);display:inline-flex;align-items:center;gap:6px;max-width:100%;overflow-wrap:anywhere;}',
      '.fme-status.ok{background:var(--emerald,#059669);border-color:var(--emerald,#059669);color:var(--surface,#FFFFFF);}',
      '.fme-status.warn{background:var(--amber,#D97706);border-color:var(--amber,#D97706);color:var(--surface,#FFFFFF);}',
      '.fme-status.err{background:var(--coral,#E11D48);border-color:var(--coral,#E11D48);color:var(--surface,#FFFFFF);}',
      '.fme-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px;border-radius:8px;background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));}',
      '.fme-group{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;}',
      '.fme-label{font-size:12px;line-height:16px;font-weight:600;color:var(--muted,#52525B);white-space:nowrap;}',
      '.fme-btn{font-family:var(--font-sans,' + FONT_SANS + ');font-size:12px;line-height:16px;font-weight:600;padding:6px 10px;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface,#FFFFFF);color:var(--muted,#52525B);cursor:pointer;transition:background-color 300ms cubic-bezier(0.22,1,0.36,1),color 300ms cubic-bezier(0.22,1,0.36,1),border-color 300ms cubic-bezier(0.22,1,0.36,1),transform 200ms cubic-bezier(0.22,1,0.36,1);}',
      '.fme-btn:hover{color:var(--ink,#0A0A0A);border-color:var(--cobalt,#1D4ED8);}',
      '.fme-btn:active{transform:scale(0.98);}',
      '.fme-btn.active{background:var(--cobalt,#1D4ED8);border-color:var(--cobalt,#1D4ED8);color:var(--surface,#FFFFFF);}',
      '.fme-btn.is-emerald{background:var(--emerald,#059669);border-color:var(--emerald,#059669);color:var(--surface,#FFFFFF);}',
      '.fme-btn.is-coral{border-color:var(--coral,#E11D48);color:var(--coral,#E11D48);}',
      '.fme-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;}',
      '.fme-grid-main{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:16px;align-items:start;}',
      '.fme-box{background:var(--surface-elevated,#F4F4F5);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px;min-width:0;max-width:100%;}',
      '.fme-box-title{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:var(--subtle,#71717A);margin:0;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.fme-canvas{width:100%;max-width:100%;display:block;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface,#FFFFFF);touch-action:none;}',
      '.fme-canvas.ratio-wide{aspect-ratio:620/360;}',
      '.fme-canvas.ratio-sq{aspect-ratio:480/360;}',
      '.fme-canvas.ratio-mat{aspect-ratio:440/440;}',
      '.fme-canvas.is-drag{cursor:grab;}',
      '.fme-canvas.is-drag.is-grabbing{cursor:grabbing;}',
      '.fme-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:8px;}',
      '.fme-kpi{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.fme-kpi span{font-size:12px;line-height:16px;color:var(--muted,#52525B);font-weight:500;}',
      '.fme-kpi strong{font-family:var(--font-mono,' + FONT_MONO + ');font-size:14px;line-height:20px;font-weight:600;color:var(--ink,#0A0A0A);overflow-wrap:anywhere;}',
      '.fme-sliders{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:10px;}',
      '.fme-slider-card{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:4px;min-width:0;}',
      '.fme-slider-top{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:12px;line-height:16px;}',
      '.fme-slider-top span{font-weight:600;color:var(--muted,#52525B);}',
      '.fme-slider-top strong{font-family:var(--font-mono,' + FONT_MONO + ');font-weight:600;color:var(--ink,#0A0A0A);}',
      '.fme-range{width:100%;min-width:0;accent-color:var(--cobalt,#1D4ED8);cursor:pointer;}',
      '.fme-bars{display:flex;flex-direction:column;gap:6px;}',
      '.fme-bar-row{display:grid;grid-template-columns:56px minmax(0,1fr) 64px;align-items:center;gap:8px;font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;}',
      '.fme-bar-track{height:8px;border-radius:4px;background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));overflow:hidden;}',
      '.fme-bar-fill{height:100%;background:var(--cobalt,#1D4ED8);transition:width 180ms cubic-bezier(0.22,1,0.36,1);}',
      '.fme-bar-fill.is-teal{background:var(--teal,#0D9488);}',
      '.fme-bar-fill.is-emerald{background:var(--emerald,#059669);}',
      '.fme-bar-fill.is-amber{background:var(--amber,#D97706);}',
      '.fme-bar-fill.is-coral{background:var(--coral,#E11D48);}',
      '.fme-eq{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:18px;padding:10px 12px;border-radius:8px;background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));color:var(--ink,#0A0A0A);overflow-wrap:anywhere;}',
      '.fme-corner-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
      '.fme-corner-card{background:var(--surface,#FFFFFF);border:1px solid var(--border,rgba(0,0,0,0.085));border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.fme-corner-name{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;color:var(--ink,#0A0A0A);}',
      '.fme-dof-row{display:flex;flex-wrap:wrap;gap:6px;}',
      '.fme-mode-pills{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;}',
      '.fme-mode-pill{font-family:var(--font-mono,' + FONT_MONO + ');font-size:12px;line-height:16px;font-weight:600;padding:8px 4px;border-radius:8px;border:1px solid var(--border,rgba(0,0,0,0.085));background:var(--surface,#FFFFFF);color:var(--ink,#0A0A0A);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;transition:transform 200ms cubic-bezier(0.22,1,0.36,1),border-color 300ms cubic-bezier(0.22,1,0.36,1);}',
      '.fme-mode-pill small{font-size:10px;line-height:12px;font-weight:600;}',
      '.fme-mode-pill.is-free{border-color:var(--coral,#E11D48);color:var(--coral,#E11D48);}',
      '.fme-mode-pill.is-locked{border-color:var(--emerald,#059669);color:var(--emerald,#059669);opacity:0.85;}',
      '.fme-mode-pill.is-focus{background:var(--coral,#E11D48);color:var(--surface,#FFFFFF);}',
      '.fme-note{font-size:13px;line-height:19px;color:var(--muted,#52525B);margin:0;text-wrap:pretty;}',
      'html[data-theme="dark"] .fme-panel{background:#181818;border-color:#272727;}',
      'html[data-theme="dark"] .fme-tabs,html[data-theme="dark"] .fme-toolbar,html[data-theme="dark"] .fme-box{background:#1F1F1F;border-color:#272727;}',
      'html[data-theme="dark"] .fme-tab,html[data-theme="dark"] .fme-btn,html[data-theme="dark"] .fme-kpi,html[data-theme="dark"] .fme-slider-card,html[data-theme="dark"] .fme-eq,html[data-theme="dark"] .fme-corner-card,html[data-theme="dark"] .fme-mode-pill,html[data-theme="dark"] .fme-bar-track{background:#181818;border-color:#272727;color:#F5F5F5;}',
      'html[data-theme="dark"] .fme-tab:hover,html[data-theme="dark"] .fme-btn:hover{background:#272727;border-color:#313131;}',
      'html[data-theme="dark"] .fme-tab.active,html[data-theme="dark"] .fme-btn.active{background:#60A5FA;border-color:#60A5FA;color:#000000;}',
      'html[data-theme="dark"] .fme-btn.is-emerald,html[data-theme="dark"] .fme-status.ok{background:#34D399;border-color:#34D399;color:#000000;}',
      'html[data-theme="dark"] .fme-status.warn{background:#FBBF24;border-color:#FBBF24;color:#000000;}',
      'html[data-theme="dark"] .fme-status.err,html[data-theme="dark"] .fme-mode-pill.is-focus{background:#FB7185;border-color:#FB7185;color:#000000;}',
      'html[data-theme="dark"] .fme-canvas{background:#000000;border-color:#272727;}',
      '@media (max-width:960px){.fme-grid-2,.fme-grid-main{grid-template-columns:1fr;}.fme-corner-grid{grid-template-columns:1fr;}}',
      '@media (max-width:540px){.fme-panel{padding:12px;}.fme-h2{font-size:20px;line-height:28px;}.fme-tab{font-size:12px;line-height:16px;padding:6px 10px;}.fme-mode-pills{grid-template-columns:repeat(3,minmax(0,1fr));}}'
    ].join('\n');
    const head = global.document.head;
    if (head.firstChild) head.insertBefore(st, head.firstChild);
    else head.appendChild(st);
    stylesInjected = true;
  }

  /* ============================================================================
   * 3D Projection Helper (Shared by Module 1 HEX8 & Module 4 6-DOF Cube)
   * ============================================================================ */
  function project3DPoint(p, cx, cy, scale, cyaw, syaw, cpitch, spitch) {
    const x1 = p[0] * cyaw + p[2] * syaw;
    const z1 = -p[0] * syaw + p[2] * cyaw;
    const y2 = p[1] * cpitch - z1 * spitch;
    const z2 = p[1] * spitch + z1 * cpitch;
    const cam = 7.2;
    const persp = cam / (cam - z2);
    return { sx: cx + x1 * scale * persp, sy: cy - y2 * scale * persp, depth: z2 };
  }

  /* ============================================================================
   * MAIN MOUNT & CONTROLLER: init(hostElOrId)
   * ============================================================================ */
  let activeController = null;

  function init(hostElOrId) {
    if (!global.document) return null;
    const hostEl = typeof hostElOrId === 'string'
      ? global.document.getElementById(hostElOrId)
      : (hostElOrId || global.document.getElementById('femExtraModulesHost'));
    if (!hostEl) return null;

    ensureStyles();

    // Idempotent check: if already mounted on this host, simply redraw crisply
    if (hostEl.__fmeCtrl && hostEl.querySelector && hostEl.querySelector('.fme-shell')) {
      hostEl.__fmeCtrl.redraw();
      activeController = hostEl.__fmeCtrl;
      return hostEl.__fmeCtrl;
    }

    if (hostEl.__fmeCleanup) {
      try { hostEl.__fmeCleanup(); } catch (_) {}
      hostEl.__fmeCleanup = null;
    }

    let currentTab = 'jacobian';

    /* ------------------------------------------------------------------------
     * Build Full Declarative Shell Markup (4 Focused Tabbed Modules)
     * ------------------------------------------------------------------------ */
    hostEl.innerHTML =
      '<div class="fme-shell">' +
        '<div class="fme-header">' +
          '<div class="fme-head-copy">' +
            '<span class="fme-eyebrow">Interactive FEM Engineering Modules · Mode 5</span>' +
            '<h2 class="fme-h2">Four core finite element mechanics labs</h2>' +
            '<p class="fme-sub">Explore isoparametric Jacobian distortion, 3D principal stress yield envelopes, global [K] sparsity and bandwidth, and 3D 6 DOF rigid body boundary conditions in real time.</p>' +
          '</div>' +
        '</div>' +

        '<div class="fme-tabs" role="tablist" aria-label="Interactive FEM modules">' +
          '<button type="button" class="fme-tab active" role="tab" aria-selected="true" data-fme-tab="jacobian">1. Jacobian &amp; Shape Functions</button>' +
          '<button type="button" class="fme-tab" role="tab" aria-selected="false" data-fme-tab="mohr">2. 3D Mohr &amp; Yield Surface</button>' +
          '<button type="button" class="fme-tab" role="tab" aria-selected="false" data-fme-tab="sparsity">3. [K] Sparsity &amp; Bandwidth</button>' +
          '<button type="button" class="fme-tab" role="tab" aria-selected="false" data-fme-tab="rbm">4. 6 DOF Rigid Body &amp; BCs</button>' +
        '</div>' +

        /* ==================== MODULE 1: JACOBIAN ==================== */
        '<div class="fme-panel active" data-fme-panel="jacobian" role="tabpanel">' +
          '<div class="fme-panel-head">' +
            '<div>' +
              '<h3 class="fme-panel-title">Isoparametric Shape Functions &amp; Jacobian Distortion Lab</h3>' +
              '<p class="fme-panel-desc">Drag any corner node or move the (ξ, η) cursor probe to watch shape weights N₁..N₄ and Gauss point det[J] react live.</p>' +
            '</div>' +
            '<span id="fmeJacStatus" class="fme-status ok">VALID ELEMENT · ALL det[J] &gt; 0</span>' +
          '</div>' +

          '<div class="fme-toolbar">' +
            '<div class="fme-group">' +
              '<span class="fme-label">Element</span>' +
              '<button type="button" class="fme-btn active" data-jac-dim="q4">2D Q4 Quad</button>' +
              '<button type="button" class="fme-btn" data-jac-dim="hex8">3D HEX8 Brick</button>' +
            '</div>' +
            '<div class="fme-group">' +
              '<span class="fme-label">Presets</span>' +
              '<button type="button" class="fme-btn active" data-jac-preset="ideal">Ideal Square</button>' +
              '<button type="button" class="fme-btn" data-jac-preset="skewed">Skewed Parallelogram</button>' +
              '<button type="button" class="fme-btn" data-jac-preset="tapered">Tapered</button>' +
              '<button type="button" class="fme-btn is-coral" data-jac-preset="boomerang">Inverted Boomerang</button>' +
            '</div>' +
            '<div class="fme-group" id="fmeHexSliderWrap" style="display:none;flex:1 1 200px;">' +
              '<span class="fme-label">3D Distortion</span>' +
              '<input id="fmeHexDistort" class="fme-range" type="range" min="0" max="135" value="0">' +
              '<strong id="fmeHexDistortVal" class="fme-label">0%</strong>' +
            '</div>' +
          '</div>' +

          '<div class="fme-grid-main">' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span id="fmeJacCanvasTitle">Parent (ξ, η) -> Physical (x, y) Interactive Mapping</span><span id="fmeJacHint">Drag N1..N4 corners · hover probe</span></div>' +
              '<canvas id="fmeJacCanvas" class="fme-canvas ratio-wide is-drag" width="620" height="360" aria-label="Isoparametric Jacobian distortion canvas"></canvas>' +
            '</div>' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>Live Shape Functions N₁..N₄</span><span id="fmeJacProbeCoord">ξ = 0.00, η = 0.00</span></div>' +
              '<div id="fmeJacShapeBars" class="fme-bars"></div>' +
              '<div id="fmeJacSumEq" class="fme-eq">Σ Nᵢ(ξ, η) = 1.000 (Exact Partition of Unity)</div>' +
              '<div class="fme-box-title"><span>Gauss Point det[J] Diagnostics</span><span id="fmeJacRatioLbl">Ratio 1.00</span></div>' +
              '<div id="fmeJacGaussKpis" class="fme-kpis"></div>' +
              '<div id="fmeJacMatrixEq" class="fme-eq"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* ==================== MODULE 2: 3D MOHR & YIELD ==================== */
        '<div class="fme-panel" data-fme-panel="mohr" role="tabpanel">' +
          '<div class="fme-panel-head">' +
            '<div>' +
              '<h3 class="fme-panel-title">3D Stress Tensor, 3D Mohr\'s Circles &amp; Yield Surface Lab</h3>' +
              '<p class="fme-panel-desc">Adjust all 6 Cauchy stress components to solve exact 3D principal stresses σ₁ ≥ σ₂ ≥ σ₃ and compare Von Mises against Tresca yielding.</p>' +
            '</div>' +
            '<span id="fmeMohrStatus" class="fme-status ok">SAFE · ELASTIC REGIME</span>' +
          '</div>' +

          '<div class="fme-toolbar">' +
            '<div class="fme-group">' +
              '<span class="fme-label">Material</span>' +
              '<button type="button" class="fme-btn active" data-mohr-mat="al6061">Al 6061 (276 MPa)</button>' +
              '<button type="button" class="fme-btn" data-mohr-mat="ti64">Ti 6Al 4V (880 MPa)</button>' +
              '<button type="button" class="fme-btn" data-mohr-mat="steel4140">Steel 4140 (655 MPa)</button>' +
              '<button type="button" class="fme-btn" data-mohr-mat="castiron">Cast Iron (220 MPa)</button>' +
            '</div>' +
            '<div class="fme-group">' +
              '<span class="fme-label">State</span>' +
              '<button type="button" class="fme-btn" data-mohr-state="uniaxial">Uniaxial</button>' +
              '<button type="button" class="fme-btn" data-mohr-state="pureshear">Pure Shear</button>' +
              '<button type="button" class="fme-btn" data-mohr-state="biaxial">Biaxial</button>' +
              '<button type="button" class="fme-btn active" data-mohr-state="triaxial">3D Triaxial</button>' +
            '</div>' +
          '</div>' +

          '<div class="fme-sliders" id="fmeMohrSliders"></div>' +

          '<div class="fme-grid-2">' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>3D Mohr\'s Circles (σ vs τ)</span><span>Exact Cubic Eigenvalues</span></div>' +
              '<canvas id="fmeMohrCanvas" class="fme-canvas ratio-sq" width="480" height="360" aria-label="3D Mohr circles canvas"></canvas>' +
            '</div>' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>Von Mises Ellipse vs Tresca Hexagon</span><span>Deviatoric Plane (σ₁−σ₂, σ₃−σ₂)</span></div>' +
              '<canvas id="fmeYieldCanvas" class="fme-canvas ratio-sq" width="480" height="360" aria-label="Yield surface envelope canvas"></canvas>' +
            '</div>' +
          '</div>' +

          '<div id="fmeMohrKpis" class="fme-kpis"></div>' +
        '</div>' +

        /* ==================== MODULE 3: [K] SPARSITY ==================== */
        '<div class="fme-panel" data-fme-panel="sparsity" role="tabpanel">' +
          '<div class="fme-panel-head">' +
            '<div>' +
              '<h3 class="fme-panel-title">Global Stiffness Matrix [K] Sparsity, Bandwidth &amp; Solver Cost Lab</h3>' +
              '<p class="fme-panel-desc">Inspect why real FEA stiffness matrices are mostly zeros and how node numbering order controls half bandwidth, RAM, and factorization cost.</p>' +
            '</div>' +
            '<span id="fmeSpStatus" class="fme-status ok">94.0% ZEROS · SPARSE</span>' +
          '</div>' +

          '<div class="fme-toolbar">' +
            '<div class="fme-group">' +
              '<span class="fme-label">Dimension</span>' +
              '<button type="button" class="fme-btn" data-sp-dim="1D">1D Bar</button>' +
              '<button type="button" class="fme-btn active" data-sp-dim="2D">2D Mesh</button>' +
              '<button type="button" class="fme-btn" data-sp-dim="3D">3D Solid</button>' +
            '</div>' +
            '<div class="fme-group">' +
              '<span class="fme-label">Node Numbering</span>' +
              '<button type="button" class="fme-btn active" data-sp-order="natural">Natural Row Major</button>' +
              '<button type="button" class="fme-btn is-coral" data-sp-order="random">Random Scrambled</button>' +
              '<button type="button" class="fme-btn is-emerald" data-sp-order="banded">Banded Optimal (RCM)</button>' +
            '</div>' +
          '</div>' +

          '<div class="fme-sliders" id="fmeSpSliders"></div>' +

          '<div class="fme-grid-main">' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>Global [K] Nonzero Sparsity Pattern</span><span id="fmeSpMatrixMeta">60 × 60 DOFs</span></div>' +
              '<canvas id="fmeSpCanvas" class="fme-canvas ratio-mat" width="440" height="440" aria-label="Global stiffness matrix sparsity plot"></canvas>' +
            '</div>' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>Matrix Metrics &amp; Memory Footprint</span><span>Float64 (8 B)</span></div>' +
              '<div id="fmeSpKpis" class="fme-kpis"></div>' +
              '<div class="fme-box-title"><span>RAM &amp; Solver Operation Comparison</span><span>Direct vs Iterative</span></div>' +
              '<div id="fmeSpBars" class="fme-bars"></div>' +
              '<div id="fmeSpInsight" class="fme-eq"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* ==================== MODULE 4: 6-DOF RIGID BODY ==================== */
        '<div class="fme-panel" data-fme-panel="rbm" role="tabpanel">' +
          '<div class="fme-panel-head">' +
            '<div>' +
              '<h3 class="fme-panel-title">3D Rigid Body Modes (6 DOFs) &amp; Singular [K] Boundary Condition Lab</h3>' +
              '<p class="fme-panel-desc">Toggle Ux, Uy, Uz supports on Corners A, B, and C to remove all 6 rigid body motions without over constraining thermal expansion.</p>' +
            '</div>' +
            '<span id="fmeRbmStatus" class="fme-status err">det[K] = 0 · SINGULAR</span>' +
          '</div>' +

          '<div class="fme-toolbar">' +
            '<div class="fme-group">' +
              '<button type="button" class="fme-btn is-emerald" data-rbm-preset="321">Apply Minimum 3-2-1 Kinematic Supports</button>' +
              '<button type="button" class="fme-btn" data-rbm-preset="free">Clear All (Free Floating)</button>' +
              '<button type="button" class="fme-btn is-coral" data-rbm-preset="collinear">6 BC Collinear Trap (Singular!)</button>' +
              '<button type="button" class="fme-btn" data-rbm-preset="over">Over Constrain (All 9 Fixed)</button>' +
            '</div>' +
          '</div>' +

          '<div class="fme-grid-main">' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>Interactive 3D Rigid Body Diagnostics</span><span>Drag to orbit · live nullspace motion</span></div>' +
              '<canvas id="fmeRbmCanvas" class="fme-canvas ratio-wide is-drag" width="620" height="360" aria-label="3D rigid body modes cube canvas"></canvas>' +
            '</div>' +
            '<div class="fme-box">' +
              '<div class="fme-box-title"><span>Support Toggles (Corners A, B, C)</span><span id="fmeRbmCountLbl">0 BCs active</span></div>' +
              '<div id="fmeRbmCorners" class="fme-corner-grid"></div>' +
              '<div class="fme-box-title"><span>6 Canonical Rigid Body Modes</span><span>Click FREE mode to isolate</span></div>' +
              '<div id="fmeRbmModePills" class="fme-mode-pills"></div>' +
              '<div id="fmeRbmKpis" class="fme-kpis"></div>' +
              '<p id="fmeRbmNote" class="fme-note"></p>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    /* ========================================================================
     * MODULE 1 CONTROLLER: ISOPARAMETRIC JACOBIAN & SHAPE FUNCTIONS
     * ======================================================================== */
    const JAC_PRESETS = {
      ideal: [
        { x: -1.0, y: -1.0 },
        { x:  1.0, y: -1.0 },
        { x:  1.0, y:  1.0 },
        { x: -1.0, y:  1.0 }
      ],
      skewed: [
        { x: -1.30, y: -0.95 },
        { x:  0.65, y: -0.95 },
        { x:  1.35, y:  0.95 },
        { x: -0.60, y:  0.95 }
      ],
      tapered: [
        { x: -1.30, y: -1.05 },
        { x:  1.30, y: -1.05 },
        { x:  0.42, y:  1.05 },
        { x: -0.42, y:  1.05 }
      ],
      boomerang: [
        { x: -1.15, y: -1.05 },
        { x:  1.20, y: -1.00 },
        { x: -0.35, y: -0.32 },
        { x: -1.05, y:  1.15 }
      ]
    };

    const jacState = {
      mode: 'q4', // 'q4' | 'hex8'
      preset: 'ideal',
      nodes: JAC_PRESETS.ideal.map(function (p) { return { x: p.x, y: p.y }; }),
      probeXi: 0.25,
      probeEta: -0.15,
      dragNodeIdx: -1,
      dragProbe: false,
      hexDistort: 0,
      yaw: -0.58,
      pitch: 0.36,
      orbitDrag: false,
      lastX: 0,
      lastY: 0,
      parentBox: null,
      physMap: null
    };

    const jacCanvas = hostEl.querySelector('#fmeJacCanvas');
    const jacStatus = hostEl.querySelector('#fmeJacStatus');
    const jacShapeBars = hostEl.querySelector('#fmeJacShapeBars');
    const jacSumEq = hostEl.querySelector('#fmeJacSumEq');
    const jacProbeCoord = hostEl.querySelector('#fmeJacProbeCoord');
    const jacGaussKpis = hostEl.querySelector('#fmeJacGaussKpis');
    const jacMatrixEq = hostEl.querySelector('#fmeJacMatrixEq');
    const jacRatioLbl = hostEl.querySelector('#fmeJacRatioLbl');
    const jacCanvasTitle = hostEl.querySelector('#fmeJacCanvasTitle');
    const jacHint = hostEl.querySelector('#fmeJacHint');
    const hexSliderWrap = hostEl.querySelector('#fmeHexSliderWrap');
    const hexDistortRange = hostEl.querySelector('#fmeHexDistort');
    const hexDistortVal = hostEl.querySelector('#fmeHexDistortVal');

    function getHex8Corners() {
      const f = jacState.hexDistort / 100;
      const base = HEX_SIGNS.map(function (s) { return [s[0], s[1], s[2]]; });
      if (jacState.preset === 'skewed') {
        const sh = 0.65 + 0.45 * f;
        for (let i = 4; i < 8; i++) base[i][0] += sh;
      } else if (jacState.preset === 'tapered') {
        const tp = Math.max(0.28, 0.55 - 0.35 * f);
        for (let i = 4; i < 8; i++) { base[i][0] *= tp; base[i][1] *= tp; }
      } else if (jacState.preset === 'boomerang') {
        // Pull top corner 6 past the interior diagonal so det[J] < 0 at Gauss point
        const pull = 1.45 + 0.55 * f;
        base[6][0] -= pull * 1.45;
        base[6][1] -= pull * 1.25;
        base[6][2] -= pull * 1.15;
      } else if (f > 0) {
        // Progressive twist + corner fold controlled by slider
        const ang = f * 0.95;
        const c = Math.cos(ang), s = Math.sin(ang);
        for (let i = 4; i < 8; i++) {
          const x = base[i][0], y = base[i][1];
          base[i][0] = x * c - y * s;
          base[i][1] = x * s + y * c;
        }
        if (f > 0.75) {
          const k = (f - 0.75) * 3.4;
          base[6][0] -= k;
          base[6][1] -= k;
          base[6][2] -= k * 0.9;
        }
      }
      return base;
    }

    function updateJacobianReadouts(diagQ4, evProbe, hexDiag) {
      if (jacState.mode === 'q4') {
        if (jacStatus) {
          jacStatus.classList.remove('ok', 'warn', 'err');
          if (diagQ4.invalid) {
            jacStatus.classList.add('err');
            jacStatus.textContent = 'INVALID INVERTED MESH (det[J] <= 0)';
          } else if (diagQ4.ratio > 2.8) {
            jacStatus.classList.add('warn');
            jacStatus.textContent = 'DISTORTED ELEMENT · J RATIO ' + diagQ4.ratio.toFixed(2);
          } else {
            jacStatus.classList.add('ok');
            jacStatus.textContent = 'VALID ELEMENT · ALL det[J] > 0';
          }
        }
        if (jacProbeCoord) {
          jacProbeCoord.textContent = 'ξ = ' + jacState.probeXi.toFixed(2) + ', η = ' + jacState.probeEta.toFixed(2);
        }
        if (jacShapeBars) {
          const barColors = ['', 'is-teal', 'is-emerald', 'is-amber'];
          jacShapeBars.innerHTML = evProbe.N.map(function (val, idx) {
            const pct = clamp(val * 100, 0, 100);
            return '<div class="fme-bar-row">' +
              '<span>N' + (idx + 1) + '(ξ,η)</span>' +
              '<div class="fme-bar-track"><div class="fme-bar-fill ' + barColors[idx] + '" style="width:' + pct.toFixed(1) + '%"></div></div>' +
              '<strong style="text-align:right">' + val.toFixed(3) + '</strong>' +
            '</div>';
          }).join('');
        }
        if (jacSumEq) {
          jacSumEq.textContent = 'Σ Nᵢ = ' + evProbe.N.map(function (v) { return v.toFixed(3); }).join(' + ') + ' = ' + evProbe.sumN.toFixed(3);
        }
        if (jacRatioLbl) {
          jacRatioLbl.textContent = diagQ4.invalid ? 'INVERTED' : ('J_max/J_min = ' + diagQ4.ratio.toFixed(2));
        }
        if (jacGaussKpis) {
          jacGaussKpis.innerHTML = diagQ4.gauss.map(function (g) {
            const bad = g.detJ <= 1e-6;
            const colStyle = bad ? ' style="color:var(--coral,#E11D48)"' : ' style="color:var(--emerald,#059669)"';
            return '<div class="fme-kpi"><span>' + g.label + ' det[J]</span><strong' + colStyle + '>' + g.detJ.toFixed(3) + '</strong></div>';
          }).join('');
        }
        if (jacMatrixEq) {
          const J = evProbe.J;
          jacMatrixEq.textContent =
            '[J](ξ,η) = [[' + J[0][0].toFixed(2) + ', ' + J[0][1].toFixed(2) + '], [' + J[1][0].toFixed(2) + ', ' + J[1][1].toFixed(2) + ']]  ·  det[J] = ' + evProbe.detJ.toFixed(3) + '  ·  Area = ' + diagQ4.area.toFixed(2);
        }
      } else {
        // 3D HEX8 readouts
        if (jacStatus) {
          jacStatus.classList.remove('ok', 'warn', 'err');
          if (hexDiag.invalid) {
            jacStatus.classList.add('err');
            jacStatus.textContent = 'INVALID INVERTED MESH (det[J] <= 0)';
          } else if (hexDiag.ratio > 2.8) {
            jacStatus.classList.add('warn');
            jacStatus.textContent = 'DISTORTED 3D HEX8 · J RATIO ' + hexDiag.ratio.toFixed(2);
          } else {
            jacStatus.classList.add('ok');
            jacStatus.textContent = 'VALID 3D HEX8 · ALL 8 det[J] > 0';
          }
        }
        if (jacProbeCoord) jacProbeCoord.textContent = '3D Trilinear N₁..N₈ at (0, 0, 0)';
        if (jacShapeBars) {
          jacShapeBars.innerHTML =
            '<div class="fme-bar-row"><span>N₁..N₄</span><div class="fme-bar-track"><div class="fme-bar-fill" style="width:50%"></div></div><strong style="text-align:right">4 × 0.125</strong></div>' +
            '<div class="fme-bar-row"><span>N₅..N₈</span><div class="fme-bar-track"><div class="fme-bar-fill is-teal" style="width:50%"></div></div><strong style="text-align:right">4 × 0.125</strong></div>';
        }
        if (jacSumEq) {
          jacSumEq.textContent = 'Nᵢ(ξ,η,ζ) = ⅛(1+ξᵢξ)(1+ηᵢη)(1+ζᵢζ)  ·  Σ₈ Nᵢ = 1.000';
        }
        if (jacRatioLbl) {
          jacRatioLbl.textContent = hexDiag.invalid ? 'INVERTED' : ('J_max/J_min = ' + hexDiag.ratio.toFixed(2));
        }
        if (jacGaussKpis) {
          jacGaussKpis.innerHTML = hexDiag.gauss.slice(0, 8).map(function (g, idx) {
            const bad = g.detJ <= 1e-6;
            const colStyle = bad ? ' style="color:var(--coral,#E11D48)"' : ' style="color:var(--emerald,#059669)"';
            return '<div class="fme-kpi"><span>G' + (idx + 1) + ' det[J]</span><strong' + colStyle + '>' + g.detJ.toFixed(3) + '</strong></div>';
          }).join('');
        }
        if (jacMatrixEq) {
          jacMatrixEq.textContent = 'min det[J] = ' + hexDiag.minDet.toFixed(3) + '  ·  max det[J] = ' + hexDiag.maxDet.toFixed(3) + '  ·  Volume = ' + hexDiag.vol.toFixed(2);
        }
      }
    }

    function drawJacobianModule() {
      const setup = setupCanvas(jacCanvas, 620, 360);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();

      ctx.fillStyle = P.well;
      ctx.fillRect(0, 0, w, h);

      // Drafting grid
      ctx.strokeStyle = P.grid;
      ctx.lineWidth = 1;
      for (let gx = 24; gx < w; gx += 24) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 24; gy < h; gy += 24) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      if (jacState.mode === 'hex8') {
        const pts = getHex8Corners();
        const gauss = HEX_GAUSS.map(function (gp) { return evalHex8DetJ(pts, gp[0], gp[1], gp[2]); });
        let minDet = Infinity, maxDet = -Infinity, vol = 0;
        for (let i = 0; i < gauss.length; i++) {
          if (gauss[i].detJ < minDet) minDet = gauss[i].detJ;
          if (gauss[i].detJ > maxDet) maxDet = gauss[i].detJ;
          vol += gauss[i].detJ;
        }
        const invalid = minDet <= 1e-6;
        const ratio = (!invalid && minDet > 1e-9) ? maxDet / minDet : Infinity;

        const cyaw = Math.cos(jacState.yaw), syaw = Math.sin(jacState.yaw);
        const cpitch = Math.cos(jacState.pitch), spitch = Math.sin(jacState.pitch);
        const scale = Math.min(w, h) * 0.24;
        const cx = w * 0.50, cy = h * 0.52;
        const proj = function (p) { return project3DPoint(p, cx, cy, scale, cyaw, syaw, cpitch, spitch); };
        const pPts = pts.map(proj);

        // Sort 6 faces back-to-front
        const faces = HEX_FACES.map(function (f) {
          let depth = 0;
          const sp = f.map(function (k) { depth += pPts[k].depth; return pPts[k]; });
          return { depth: depth * 0.25, pts: sp };
        });
        faces.sort(function (a, b) { return a.depth - b.depth; });

        for (let i = 0; i < faces.length; i++) {
          const f = faces[i];
          ctx.beginPath();
          ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
          for (let k = 1; k < 4; k++) ctx.lineTo(f.pts[k].sx, f.pts[k].sy);
          ctx.closePath();
          ctx.fillStyle = invalid ? P.coralSoft : P.cobaltSoft;
          ctx.fill();
          ctx.strokeStyle = invalid ? P.coral : P.cobalt;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Draw all 8 internal 2x2x2 Gauss points sorted by depth
        const gProj = gauss.map(function (g, idx) {
          const sp = proj([g.x, g.y, g.z]);
          return { idx: idx, detJ: g.detJ, sx: sp.sx, sy: sp.sy, depth: sp.depth };
        });
        gProj.sort(function (a, b) { return a.depth - b.depth; });
        for (let i = 0; i < gProj.length; i++) {
          const g = gProj[i];
          const bad = g.detJ <= 1e-6;
          ctx.beginPath();
          ctx.arc(g.sx, g.sy, bad ? 6 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = bad ? P.coral : P.emerald;
          ctx.fill();
          ctx.strokeStyle = P.well;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = P.ink;
          ctx.font = '600 9px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('G' + (g.idx + 1) + ':' + g.detJ.toFixed(2), g.sx + 7, g.sy);
        }

        // Corner nodes
        for (let k = 0; k < 8; k++) {
          ctx.beginPath();
          ctx.arc(pPts[k].sx, pPts[k].sy, 4, 0, Math.PI * 2);
          ctx.fillStyle = P.bg;
          ctx.fill();
          ctx.strokeStyle = invalid ? P.coral : P.ink;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = P.muted;
          ctx.font = '600 9px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText('N' + (k + 1), pPts[k].sx, pPts[k].sy - 6);
        }

        if (invalid) {
          const bw = Math.min(w - 28, 320);
          roundRectPath(ctx, (w - bw) * 0.5, 12, bw, 28, 6);
          ctx.fillStyle = P.coral;
          ctx.fill();
          ctx.fillStyle = P.onAccent;
          ctx.font = '600 11px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('INVALID INVERTED MESH (det[J] <= 0)', w * 0.5, 26);
        }

        updateJacobianReadouts(null, null, { gauss: gauss, minDet: minDet, maxDet: maxDet, vol: vol, ratio: ratio, invalid: invalid });
        return;
      }

      /* --- 2D Q4 Split Canvas: Parent Natural Square (left) + Physical Quad (right) --- */
      const diag = evalQ4Diagnostics(jacState.nodes);
      const evProbe = evalQ4(jacState.nodes, jacState.probeXi, jacState.probeEta);

      const splitX = Math.round(w * 0.34);
      ctx.strokeStyle = P.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX + 0.5, 10);
      ctx.lineTo(splitX + 0.5, h - 10);
      ctx.stroke();

      // 1) Parent Space Square (xi, eta in [-1, 1])
      const pSize = Math.min(splitX - 44, h - 94);
      const pLeft = Math.round((splitX - pSize) * 0.5);
      const pTop = Math.round((h - pSize) * 0.52);
      jacState.parentBox = { left: pLeft, top: pTop, size: pSize };

      function natToScr(xi, eta) {
        return [
          pLeft + ((xi + 1) * 0.5) * pSize,
          pTop + ((1 - eta) * 0.5) * pSize
        ];
      }

      ctx.fillStyle = P.ink;
      ctx.font = '600 11px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Parent Space (ξ, η)', splitX * 0.5, 12);

      // Parent fill & iso-grid
      ctx.fillStyle = P.cobaltSoft;
      ctx.fillRect(pLeft, pTop, pSize, pSize);
      ctx.strokeStyle = P.wireDim;
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        const t = -1 + k * 0.5;
        const a = natToScr(t, -1), b = natToScr(t, 1);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        const c = natToScr(-1, t), d = natToScr(1, t);
        ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
      }
      ctx.strokeStyle = P.cobalt;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pLeft, pTop, pSize, pSize);

      // Parent Gauss points
      for (let i = 0; i < Q4_GAUSS.length; i++) {
        const g = Q4_GAUSS[i];
        const pt = natToScr(g.xi, g.eta);
        const bad = diag.gauss[i].detJ <= 1e-6;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 3.5, 0, Math.PI * 2);
        ctx.fillStyle = bad ? P.coral : P.emerald;
        ctx.fill();
      }

      // Parent probe crosshair
      const prNat = natToScr(jacState.probeXi, jacState.probeEta);
      ctx.strokeStyle = P.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(prNat[0], prNat[1], 6, 0, Math.PI * 2);
      ctx.fillStyle = P.amber;
      ctx.fill();
      ctx.strokeStyle = P.well;
      ctx.stroke();

      ctx.fillStyle = P.muted;
      ctx.font = '500 10px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('ξ ∈ [-1, 1] · η ∈ [-1, 1]', splitX * 0.5, h - 10);

      // 2) Physical Space Mapped Q4 Quad
      const rightW = w - splitX;
      const physScale = Math.min(rightW - 76, h - 88) * 0.31;
      const physCx = splitX + rightW * 0.50;
      const physCy = h * 0.53;
      jacState.physMap = { cx: physCx, cy: physCy, scale: physScale };

      function physToScr(wx, wy) {
        return [physCx + wx * physScale, physCy - wy * physScale];
      }

      ctx.fillStyle = P.ink;
      ctx.font = '600 11px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Physical Element (x, y) — Drag N1..N4', physCx, 12);

      // Per-cell Jacobian sign shading (10x10 isoparametric sub-cells show exact inverted fold in coral!)
      const SUB = 10;
      for (let iy = 0; iy < SUB; iy++) {
        const e0 = -1 + (2 * iy) / SUB;
        const e1 = -1 + (2 * (iy + 1)) / SUB;
        for (let ix = 0; ix < SUB; ix++) {
          const x0 = -1 + (2 * ix) / SUB;
          const x1 = -1 + (2 * (ix + 1)) / SUB;
          const mid = evalQ4(jacState.nodes, (x0 + x1) * 0.5, (e0 + e1) * 0.5);
          const p00 = evalQ4(jacState.nodes, x0, e0);
          const p10 = evalQ4(jacState.nodes, x1, e0);
          const p11 = evalQ4(jacState.nodes, x1, e1);
          const p01 = evalQ4(jacState.nodes, x0, e1);
          const s00 = physToScr(p00.x, p00.y);
          const s10 = physToScr(p10.x, p10.y);
          const s11 = physToScr(p11.x, p11.y);
          const s01 = physToScr(p01.x, p01.y);
          ctx.beginPath();
          ctx.moveTo(s00[0], s00[1]);
          ctx.lineTo(s10[0], s10[1]);
          ctx.lineTo(s11[0], s11[1]);
          ctx.lineTo(s01[0], s01[1]);
          ctx.closePath();
          ctx.fillStyle = mid.detJ <= 1e-6 ? P.coralSoft : (diag.invalid ? P.amberSoft : P.cobaltSoft);
          ctx.fill();
        }
      }

      // Iso-parametric mesh lines (xi = const, eta = const)
      ctx.strokeStyle = diag.invalid ? P.coral : P.wireDim;
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        const t = -1 + k * 0.5;
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const v = -1 + (2 * s) / 12;
          const pt = evalQ4(jacState.nodes, t, v);
          const sc = physToScr(pt.x, pt.y);
          if (s === 0) ctx.moveTo(sc[0], sc[1]); else ctx.lineTo(sc[0], sc[1]);
        }
        ctx.stroke();
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const v = -1 + (2 * s) / 12;
          const pt = evalQ4(jacState.nodes, v, t);
          const sc = physToScr(pt.x, pt.y);
          if (s === 0) ctx.moveTo(sc[0], sc[1]); else ctx.lineTo(sc[0], sc[1]);
        }
        ctx.stroke();
      }

      // Outer quad edges
      const cornerScr = jacState.nodes.map(function (n) { return physToScr(n.x, n.y); });
      ctx.beginPath();
      ctx.moveTo(cornerScr[0][0], cornerScr[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(cornerScr[i][0], cornerScr[i][1]);
      ctx.closePath();
      ctx.strokeStyle = diag.invalid ? P.coral : P.cobalt;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Draw 2x2 Gauss Points with live det[J] values
      for (let i = 0; i < diag.gauss.length; i++) {
        const g = diag.gauss[i];
        const gs = physToScr(g.x, g.y);
        const bad = g.detJ <= 1e-6;
        ctx.beginPath();
        ctx.arc(gs[0], gs[1], bad ? 5.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = bad ? P.coral : P.emerald;
        ctx.fill();
        ctx.strokeStyle = P.well;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = bad ? P.coral : P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(g.label + ':' + g.detJ.toFixed(2), gs[0], gs[1] - 6);
      }

      // Draw Jacobian tangent vectors (dr/dxi & dr/deta) at probe point
      const prPhys = physToScr(evProbe.x, evProbe.y);
      const vScale = 0.42;
      const tipXi = physToScr(evProbe.x + evProbe.J[0][0] * vScale, evProbe.y + evProbe.J[0][1] * vScale);
      const tipEta = physToScr(evProbe.x + evProbe.J[1][0] * vScale, evProbe.y + evProbe.J[1][1] * vScale);
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.coral;
      ctx.beginPath(); ctx.moveTo(prPhys[0], prPhys[1]); ctx.lineTo(tipXi[0], tipXi[1]); ctx.stroke();
      ctx.strokeStyle = P.teal;
      ctx.beginPath(); ctx.moveTo(prPhys[0], prPhys[1]); ctx.lineTo(tipEta[0], tipEta[1]); ctx.stroke();

      ctx.beginPath();
      ctx.arc(prPhys[0], prPhys[1], 5.5, 0, Math.PI * 2);
      ctx.fillStyle = P.amber;
      ctx.fill();
      ctx.strokeStyle = P.well;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draggable corner handles N1..N4
      for (let i = 0; i < 4; i++) {
        const sc = cornerScr[i];
        const active = jacState.dragNodeIdx === i;
        ctx.beginPath();
        ctx.arc(sc[0], sc[1], active ? 10 : 8.5, 0, Math.PI * 2);
        ctx.fillStyle = diag.invalid ? P.coral : P.cobalt;
        ctx.fill();
        ctx.strokeStyle = P.well;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = P.onAccent;
        ctx.font = '600 9px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('N' + (i + 1), sc[0], sc[1] + 0.5);
      }

      // Prominent red overlay banner when element inverts
      if (diag.invalid) {
        const bw = Math.min(rightW - 24, 300);
        const bx = splitX + (rightW - bw) * 0.5;
        const by = h - 38;
        roundRectPath(ctx, bx, by, bw, 26, 6);
        ctx.fillStyle = P.coral;
        ctx.fill();
        ctx.fillStyle = P.onAccent;
        ctx.font = '600 11px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('INVALID INVERTED MESH (det[J] <= 0)', bx + bw * 0.5, by + 13.5);
      }

      updateJacobianReadouts(diag, evProbe, null);
    }

    // Bind Module 1 controls
    const jacDimBtns = hostEl.querySelectorAll('[data-jac-dim]');
    jacDimBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        jacState.mode = btn.getAttribute('data-jac-dim') || 'q4';
        jacDimBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (hexSliderWrap) hexSliderWrap.style.display = jacState.mode === 'hex8' ? 'flex' : 'none';
        if (jacCanvasTitle) {
          jacCanvasTitle.textContent = jacState.mode === 'hex8'
            ? '3D HEX8 Isoparametric Brick (8 Internal Gauss Points)'
            : 'Parent (ξ, η) -> Physical (x, y) Interactive Mapping';
        }
        if (jacHint) {
          jacHint.textContent = jacState.mode === 'hex8' ? 'Drag to orbit 3D · slide distortion' : 'Drag N1..N4 corners · hover probe';
        }
        drawJacobianModule();
      });
    });

    const jacPresetBtns = hostEl.querySelectorAll('[data-jac-preset]');
    jacPresetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = btn.getAttribute('data-jac-preset') || 'ideal';
        jacState.preset = p;
        jacPresetBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (JAC_PRESETS[p]) {
          jacState.nodes = JAC_PRESETS[p].map(function (pt) { return { x: pt.x, y: pt.y }; });
        }
        drawJacobianModule();
      });
    });

    if (hexDistortRange) {
      hexDistortRange.addEventListener('input', function () {
        jacState.hexDistort = parseInt(hexDistortRange.value, 10) || 0;
        if (hexDistortVal) hexDistortVal.textContent = jacState.hexDistort + '%';
        drawJacobianModule();
      });
    }

    if (jacCanvas) {
      jacCanvas.addEventListener('pointerdown', function (ev) {
        const rect = jacCanvas.getBoundingClientRect();
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;

        if (jacState.mode === 'hex8') {
          jacState.orbitDrag = true;
          jacState.lastX = ev.clientX;
          jacState.lastY = ev.clientY;
          jacCanvas.classList.add('is-grabbing');
          if (jacCanvas.setPointerCapture) { try { jacCanvas.setPointerCapture(ev.pointerId); } catch (_) {} }
          return;
        }

        // Check corner nodes first
        if (jacState.physMap) {
          const pm = jacState.physMap;
          for (let i = 0; i < 4; i++) {
            const sx = pm.cx + jacState.nodes[i].x * pm.scale;
            const sy = pm.cy - jacState.nodes[i].y * pm.scale;
            if (Math.hypot(px - sx, py - sy) <= 18) {
              jacState.dragNodeIdx = i;
              jacCanvas.classList.add('is-grabbing');
              if (jacCanvas.setPointerCapture) { try { jacCanvas.setPointerCapture(ev.pointerId); } catch (_) {} }
              drawJacobianModule();
              return;
            }
          }
        }
        // Check parent natural box
        if (jacState.parentBox) {
          const pb = jacState.parentBox;
          if (px >= pb.left - 8 && px <= pb.left + pb.size + 8 && py >= pb.top - 8 && py <= pb.top + pb.size + 8) {
            jacState.dragProbe = true;
            jacState.probeXi = clamp(((px - pb.left) / pb.size) * 2 - 1, -1, 1);
            jacState.probeEta = clamp(1 - ((py - pb.top) / pb.size) * 2, -1, 1);
            drawJacobianModule();
          }
        }
      });

      jacCanvas.addEventListener('pointermove', function (ev) {
        const rect = jacCanvas.getBoundingClientRect();
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;

        if (jacState.mode === 'hex8') {
          if (!jacState.orbitDrag) return;
          jacState.yaw += (ev.clientX - jacState.lastX) * 0.009;
          jacState.pitch = clamp(jacState.pitch + (ev.clientY - jacState.lastY) * 0.009, -1.25, 1.25);
          jacState.lastX = ev.clientX;
          jacState.lastY = ev.clientY;
          drawJacobianModule();
          return;
        }

        if (jacState.dragNodeIdx >= 0 && jacState.physMap) {
          const pm = jacState.physMap;
          const wx = clamp((px - pm.cx) / pm.scale, -1.85, 1.85);
          const wy = clamp((pm.cy - py) / pm.scale, -1.65, 1.65);
          jacState.nodes[jacState.dragNodeIdx].x = wx;
          jacState.nodes[jacState.dragNodeIdx].y = wy;
          drawJacobianModule();
          return;
        }

        if (jacState.parentBox) {
          const pb = jacState.parentBox;
          if (jacState.dragProbe || (px >= pb.left && px <= pb.left + pb.size && py >= pb.top && py <= pb.top + pb.size)) {
            jacState.probeXi = clamp(((px - pb.left) / pb.size) * 2 - 1, -1, 1);
            jacState.probeEta = clamp(1 - ((py - pb.top) / pb.size) * 2, -1, 1);
            drawJacobianModule();
            return;
          }
        }

        // Hover probe inside physical quad via inverse isoparametric mapping
        if (jacState.physMap && px > rect.width * 0.36) {
          const pm = jacState.physMap;
          const wx = (px - pm.cx) / pm.scale;
          const wy = (pm.cy - py) / pm.scale;
          const inv = invertQ4Point(jacState.nodes, wx, wy);
          if (inv.inside) {
            jacState.probeXi = inv.xi;
            jacState.probeEta = inv.eta;
            drawJacobianModule();
          }
        }
      });

      const endJacDrag = function () {
        jacState.dragNodeIdx = -1;
        jacState.dragProbe = false;
        jacState.orbitDrag = false;
        jacCanvas.classList.remove('is-grabbing');
      };
      jacCanvas.addEventListener('pointerup', endJacDrag);
      jacCanvas.addEventListener('pointercancel', endJacDrag);
    }

    /* ========================================================================
     * MODULE 2 CONTROLLER: 3D MOHR'S CIRCLES & YIELD SURFACE
     * ======================================================================== */
    const MOHR_MATS = {
      al6061: { name: 'Al 6061 T6', Sy: 276 },
      ti64: { name: 'Ti 6Al 4V', Sy: 880 },
      steel4140: { name: 'Steel 4140', Sy: 655 },
      castiron: { name: 'Cast Iron', Sy: 220 }
    };
    const MOHR_STATES = {
      uniaxial:  { sx: 210, sy: 0,    sz: 0,   txy: 0,   tyz: 0,  tzx: 0   },
      pureshear: { sx: 0,   sy: 0,    sz: 0,   txy: 145, tyz: 0,  tzx: 0   },
      biaxial:   { sx: 185, sy: 120,  sz: 0,   txy: 40,  tyz: 0,  tzx: 0   },
      triaxial:  { sx: 180, sy: -40,  sz: 25,  txy: 65,  tyz: 20, tzx: -35 }
    };
    const mohrState = {
      sx: 180, sy: -40, sz: 25, txy: 65, tyz: 20, tzx: -35, Sy: 276
    };

    const mohrSliderSpec = [
      { key: 'sx',  label: 'σ_x',  min: -400, max: 400, step: 5 },
      { key: 'sy',  label: 'σ_y',  min: -400, max: 400, step: 5 },
      { key: 'sz',  label: 'σ_z',  min: -400, max: 400, step: 5 },
      { key: 'txy', label: 'τ_xy', min: -250, max: 250, step: 5 },
      { key: 'tyz', label: 'τ_yz', min: -250, max: 250, step: 5 },
      { key: 'tzx', label: 'τ_zx', min: -250, max: 250, step: 5 },
      { key: 'Sy',  label: 'Yield S_y', min: 100, max: 1000, step: 5 }
    ];

    const mohrSlidersHost = hostEl.querySelector('#fmeMohrSliders');
    const mohrCanvas = hostEl.querySelector('#fmeMohrCanvas');
    const yieldCanvas = hostEl.querySelector('#fmeYieldCanvas');
    const mohrKpis = hostEl.querySelector('#fmeMohrKpis');
    const mohrStatus = hostEl.querySelector('#fmeMohrStatus');
    const mohrInputs = {};
    const mohrValEls = {};

    if (mohrSlidersHost) {
      mohrSlidersHost.innerHTML = mohrSliderSpec.map(function (sp) {
        return '<div class="fme-slider-card">' +
          '<div class="fme-slider-top"><span>' + sp.label + '</span><strong data-mohr-val="' + sp.key + '">' + mohrState[sp.key] + ' MPa</strong></div>' +
          '<input class="fme-range" type="range" data-mohr-in="' + sp.key + '" min="' + sp.min + '" max="' + sp.max + '" step="' + sp.step + '" value="' + mohrState[sp.key] + '">' +
        '</div>';
      }).join('');
      mohrSliderSpec.forEach(function (sp) {
        const inp = mohrSlidersHost.querySelector('[data-mohr-in="' + sp.key + '"]');
        const val = mohrSlidersHost.querySelector('[data-mohr-val="' + sp.key + '"]');
        mohrInputs[sp.key] = inp;
        mohrValEls[sp.key] = val;
        if (inp) {
          inp.addEventListener('input', function () {
            mohrState[sp.key] = parseFloat(inp.value) || 0;
            if (val) val.textContent = mohrState[sp.key] + ' MPa';
            drawMohrModule();
          });
        }
      });
    }

    function syncMohrSliders() {
      mohrSliderSpec.forEach(function (sp) {
        if (mohrInputs[sp.key]) mohrInputs[sp.key].value = String(mohrState[sp.key]);
        if (mohrValEls[sp.key]) mohrValEls[sp.key].textContent = mohrState[sp.key] + ' MPa';
      });
    }

    const mohrMatBtns = hostEl.querySelectorAll('[data-mohr-mat]');
    mohrMatBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const k = btn.getAttribute('data-mohr-mat');
        if (!MOHR_MATS[k]) return;
        mohrMatBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        mohrState.Sy = MOHR_MATS[k].Sy;
        syncMohrSliders();
        drawMohrModule();
      });
    });

    const mohrStateBtns = hostEl.querySelectorAll('[data-mohr-state]');
    mohrStateBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const k = btn.getAttribute('data-mohr-state');
        if (!MOHR_STATES[k]) return;
        mohrStateBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        Object.keys(MOHR_STATES[k]).forEach(function (f) { mohrState[f] = MOHR_STATES[k][f]; });
        syncMohrSliders();
        drawMohrModule();
      });
    });

    function drawMohrModule() {
      const res = solvePrincipalStresses3D(
        mohrState.sx, mohrState.sy, mohrState.sz,
        mohrState.txy, mohrState.tyz, mohrState.tzx,
        mohrState.Sy
      );
      const P = getPalette();

      // Update status & KPIs
      if (mohrStatus) {
        mohrStatus.classList.remove('ok', 'warn', 'err');
        if (res.yieldedVM) {
          mohrStatus.classList.add('err');
          mohrStatus.textContent = 'YIELDED · σ_vm (' + res.vm.toFixed(1) + ') > S_y (' + mohrState.Sy + ' MPa)';
        } else if (res.yieldedTresca) {
          mohrStatus.classList.add('warn');
          mohrStatus.textContent = 'TRESCA EXCEEDED · VON MISES SAFE (FoS ' + res.fosVM.toFixed(2) + '×)';
        } else {
          mohrStatus.classList.add('ok');
          mohrStatus.textContent = 'ELASTIC SAFE · FoS ' + (res.fosVM > 50 ? '>50×' : res.fosVM.toFixed(2) + '×');
        }
      }

      if (mohrKpis) {
        mohrKpis.innerHTML =
          '<div class="fme-kpi"><span>Principal σ₁ / σ₂ / σ₃</span><strong>' + res.s1.toFixed(1) + ' / ' + res.s2.toFixed(1) + ' / ' + res.s3.toFixed(1) + '</strong></div>' +
          '<div class="fme-kpi"><span>Von Mises σ_vm</span><strong>' + res.vm.toFixed(1) + ' MPa</strong></div>' +
          '<div class="fme-kpi"><span>Tresca τ_max</span><strong>' + res.tauMax.toFixed(1) + ' MPa</strong></div>' +
          '<div class="fme-kpi"><span>Hydrostatic σ_m</span><strong>' + res.mean.toFixed(1) + ' MPa</strong></div>' +
          '<div class="fme-kpi"><span>Safety Factor (VM / Tr)</span><strong>' +
            (res.fosVM > 50 ? '>50' : res.fosVM.toFixed(2)) + '× / ' +
            (res.fosTresca > 50 ? '>50' : res.fosTresca.toFixed(2)) + '×</strong></div>';
      }

      /* --- Left Canvas: 3D Mohr's Circles --- */
      const sM = setupCanvas(mohrCanvas, 480, 360);
      if (sM) {
        const ctx = sM.ctx, w = sM.w, h = sM.h;
        ctx.fillStyle = P.well;
        ctx.fillRect(0, 0, w, h);

        const padL = 44, padR = 22, padT = 26, padB = 34;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const cMid = 0.5 * (res.s1 + res.s3);
        const rMax = Math.max(30, 0.5 * (res.s1 - res.s3));
        const halfSpanX = Math.max(rMax * 1.38, mohrState.Sy * 0.58, Math.abs(res.s1 - cMid) * 1.35);
        const scale = Math.min(plotW / (2 * halfSpanX), plotH / (2 * Math.max(rMax * 1.35, mohrState.Sy * 0.56)));
        const ox = padL + plotW * 0.5 - cMid * scale;
        const oy = padT + plotH * 0.5;
        const xOf = function (sig) { return ox + sig * scale; };
        const yOf = function (tau) { return oy - tau * scale; };

        // Subtle coordinate grid
        ctx.strokeStyle = P.grid;
        ctx.lineWidth = 1;
        const stepMPa = halfSpanX > 300 ? 100 : (halfSpanX > 120 ? 50 : 25);
        const minTick = Math.floor((cMid - plotW / (2 * scale)) / stepMPa) * stepMPa;
        const maxTick = Math.ceil((cMid + plotW / (2 * scale)) / stepMPa) * stepMPa;
        ctx.font = '500 9px ' + FONT_MONO;
        for (let t = minTick; t <= maxTick; t += stepMPa) {
          const xx = xOf(t);
          if (xx < padL || xx > w - padR) continue;
          ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, h - padB); ctx.stroke();
          ctx.fillStyle = P.subtle;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(String(t), xx, h - padB + 6);
        }

        // Main axes (sigma horizontal, tau vertical at sigma = 0)
        ctx.strokeStyle = P.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(padL, oy); ctx.lineTo(w - padR, oy); ctx.stroke();
        const x0 = xOf(0);
        if (x0 >= padL && x0 <= w - padR) {
          ctx.beginPath(); ctx.moveTo(x0, padT); ctx.lineTo(x0, h - padB); ctx.stroke();
        }

        // Tresca yield limits tau = +- Sy / 2
        const tauLim = mohrState.Sy * 0.5;
        const yLimTop = yOf(tauLim), yLimBot = yOf(-tauLim);
        ctx.save();
        ctx.strokeStyle = P.coral;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        if (yLimTop >= padT && yLimTop <= h - padB) {
          ctx.beginPath(); ctx.moveTo(padL, yLimTop); ctx.lineTo(w - padR, yLimTop); ctx.stroke();
          ctx.fillStyle = P.coral;
          ctx.font = '600 9px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText('+Sy/2 = ' + tauLim.toFixed(0), w - padR - 4, yLimTop - 3);
        }
        if (yLimBot >= padT && yLimBot <= h - padB) {
          ctx.beginPath(); ctx.moveTo(padL, yLimBot); ctx.lineTo(w - padR, yLimBot); ctx.stroke();
        }
        ctx.restore();

        // Outer circle (s1, s3) shaded region minus two inner circles (evenodd)
        const c13 = 0.5 * (res.s1 + res.s3), r13 = Math.max(1, 0.5 * (res.s1 - res.s3) * scale);
        const c12 = 0.5 * (res.s1 + res.s2), r12 = Math.max(0.5, 0.5 * (res.s1 - res.s2) * scale);
        const c23 = 0.5 * (res.s2 + res.s3), r23 = Math.max(0.5, 0.5 * (res.s2 - res.s3) * scale);

        ctx.save();
        ctx.beginPath();
        ctx.arc(xOf(c13), oy, r13, 0, Math.PI * 2);
        ctx.moveTo(xOf(c12) + r12, oy);
        ctx.arc(xOf(c12), oy, r12, 0, Math.PI * 2, true);
        ctx.moveTo(xOf(c23) + r23, oy);
        ctx.arc(xOf(c23), oy, r23, 0, Math.PI * 2, true);
        ctx.fillStyle = P.cobaltSoft;
        ctx.fill('evenodd');
        ctx.restore();

        // Stroke the 3 Mohr circles
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = P.cobalt;
        ctx.beginPath(); ctx.arc(xOf(c13), oy, r13, 0, Math.PI * 2); ctx.stroke();

        ctx.lineWidth = 1.8;
        ctx.strokeStyle = P.teal;
        ctx.beginPath(); ctx.arc(xOf(c12), oy, r12, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = P.amber;
        ctx.beginPath(); ctx.arc(xOf(c23), oy, r23, 0, Math.PI * 2); ctx.stroke();

        // Principal stress points & labels
        const pMarks = [
          { lbl: 'σ₁', v: res.s1, dy: 16 },
          { lbl: 'σ₂', v: res.s2, dy: -14 },
          { lbl: 'σ₃', v: res.s3, dy: 16 }
        ];
        for (let i = 0; i < pMarks.length; i++) {
          const pm = pMarks[i];
          const px = xOf(pm.v);
          ctx.beginPath();
          ctx.arc(px, oy, 4, 0, Math.PI * 2);
          ctx.fillStyle = P.ink;
          ctx.fill();
          ctx.fillStyle = P.ink;
          ctx.font = '600 10px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = pm.dy > 0 ? 'top' : 'bottom';
          ctx.fillText(pm.lbl + ' ' + pm.v.toFixed(0), px, oy + pm.dy * 0.5);
        }

        // Max shear callout at outer circle apex
        const apexX = xOf(c13), apexY = oy - r13;
        ctx.save();
        ctx.strokeStyle = P.cobalt;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(apexX, oy); ctx.lineTo(apexX, apexY); ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(apexX, apexY, 4, 0, Math.PI * 2);
        ctx.fillStyle = P.cobalt;
        ctx.fill();
        ctx.fillStyle = P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('τ_max = ' + res.tauMax.toFixed(1) + ' MPa', apexX, Math.max(padT + 10, apexY - 6));

        // Axis labels
        ctx.fillStyle = P.muted;
        ctx.font = '600 10px ' + FONT_SANS;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Normal Stress σ (MPa)', w - padR, h - 4);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Shear τ (MPa)', 10, 8);
      }

      /* --- Right Canvas: Von Mises Ellipse vs Tresca Hexagon Yield Surface --- */
      const sY = setupCanvas(yieldCanvas, 480, 360);
      if (sY) {
        const ctx = sY.ctx, w = sY.w, h = sY.h;
        ctx.fillStyle = P.well;
        ctx.fillRect(0, 0, w, h);

        const Sy = mohrState.Sy;
        const maxCoord = Math.max(Sy * 1.38, Math.abs(res.projA) * 1.22, Math.abs(res.projB) * 1.22);
        const pad = 34;
        const scale = Math.min(w - pad * 2, h - pad * 2) / (2 * maxCoord);
        const cx = w * 0.5, cy = h * 0.51;
        const xOf = function (v) { return cx + v * scale; };
        const yOf = function (v) { return cy - v * scale; };

        // Subtle axes
        ctx.strokeStyle = P.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pad, cy); ctx.lineTo(w - pad, cy);
        ctx.moveTo(cx, pad); ctx.lineTo(cx, h - pad);
        ctx.stroke();

        // Von Mises Ellipse: a^2 - a*b + b^2 = Sy^2
        // Parametrize with principal axes u = (a+b)/sqrt(2), v = (a-b)/sqrt(2):
        // u^2/(2*Sy^2) + v^2/(2*Sy^2/3) = 1 -> semi-axes sqrt(2)*Sy along 45 deg, sqrt(2/3)*Sy along -45 deg
        ctx.beginPath();
        const STEPS = 120;
        for (let i = 0; i <= STEPS; i++) {
          const th = (i / STEPS) * Math.PI * 2;
          const u = Math.SQRT2 * Sy * Math.cos(th);
          const v = Math.sqrt(2 / 3) * Sy * Math.sin(th);
          const a = (u + v) * Math.SQRT1_2;
          const b = (u - v) * Math.SQRT1_2;
          const sx = xOf(a), sy = yOf(b);
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = P.cobaltSoft;
        ctx.fill();
        ctx.strokeStyle = P.cobalt;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Tresca Hexagon vertices: (Sy,0), (Sy,Sy), (0,Sy), (-Sy,0), (-Sy,-Sy), (0,-Sy)
        const hexVerts = [
          [Sy, 0], [Sy, Sy], [0, Sy], [-Sy, 0], [-Sy, -Sy], [0, -Sy]
        ];
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < hexVerts.length; i++) {
          const sx = xOf(hexVerts[i][0]), sy = yOf(hexVerts[i][1]);
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.strokeStyle = P.teal;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.restore();

        // Operating point (exact deviatoric projection: projA = s1 - s2, projB = s3 - s2)
        const opX = xOf(res.projA), opY = yOf(res.projB);
        ctx.strokeStyle = P.wireDim;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(opX, opY); ctx.stroke();

        const ptCol = res.yieldedVM ? P.coral : (res.yieldedTresca ? P.amber : P.emerald);
        ctx.beginPath();
        ctx.arc(opX, opY, 6, 0, Math.PI * 2);
        ctx.fillStyle = ptCol;
        ctx.fill();
        ctx.strokeStyle = P.well;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = opX > cx ? 'left' : 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('State (' + res.projA.toFixed(0) + ', ' + res.projB.toFixed(0) + ')', opX + (opX > cx ? 9 : -9), opY);

        // Clean corner legend
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = P.cobalt;
        ctx.fillText('— Von Mises (Sy = ' + Sy + ' MPa)', 12, 10);
        ctx.fillStyle = P.teal;
        ctx.fillText('-- Tresca Hexagon (conservative)', 12, 24);

        ctx.fillStyle = P.muted;
        ctx.font = '600 10px ' + FONT_SANS;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('σ₁ − σ₂ (MPa)', w - 12, h - 6);
        ctx.textAlign = 'left';
        ctx.fillText('σ₃ − σ₂', cx + 6, pad + 8);
      }
    }

    /* ========================================================================
     * MODULE 3 CONTROLLER: [K] SPARSITY, BANDWIDTH & SOLVER COST
     * ======================================================================== */
    const spState = {
      dim: '2D',
      nx: 6,
      ny: 4,
      nz: 2,
      order: 'natural'
    };

    const spSlidersHost = hostEl.querySelector('#fmeSpSliders');
    const spCanvas = hostEl.querySelector('#fmeSpCanvas');
    const spStatus = hostEl.querySelector('#fmeSpStatus');
    const spMatrixMeta = hostEl.querySelector('#fmeSpMatrixMeta');
    const spKpis = hostEl.querySelector('#fmeSpKpis');
    const spBars = hostEl.querySelector('#fmeSpBars');
    const spInsight = hostEl.querySelector('#fmeSpInsight');

    function rebuildSparsitySliders() {
      if (!spSlidersHost) return;
      const defs = [
        { key: 'nx', label: 'Grid Nx', min: 2, max: spState.dim === '1D' ? 30 : (spState.dim === '2D' ? 10 : 6), show: true },
        { key: 'ny', label: 'Grid Ny', min: 1, max: spState.dim === '2D' ? 8 : 4, show: spState.dim !== '1D' },
        { key: 'nz', label: 'Grid Nz', min: 1, max: 4, show: spState.dim === '3D' }
      ];
      spSlidersHost.innerHTML = defs.filter(function (d) { return d.show; }).map(function (d) {
        const v = clamp(spState[d.key], d.min, d.max);
        spState[d.key] = v;
        return '<div class="fme-slider-card">' +
          '<div class="fme-slider-top"><span>' + d.label + '</span><strong data-sp-val="' + d.key + '">' + v + ' elems</strong></div>' +
          '<input class="fme-range" type="range" data-sp-in="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="1" value="' + v + '">' +
        '</div>';
      }).join('');
      defs.forEach(function (d) {
        if (!d.show) return;
        const inp = spSlidersHost.querySelector('[data-sp-in="' + d.key + '"]');
        const val = spSlidersHost.querySelector('[data-sp-val="' + d.key + '"]');
        if (inp) {
          inp.addEventListener('input', function () {
            spState[d.key] = parseInt(inp.value, 10) || d.min;
            if (val) val.textContent = spState[d.key] + ' elems';
            drawSparsityModule();
          });
        }
      });
    }

    const spDimBtns = hostEl.querySelectorAll('[data-sp-dim]');
    spDimBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        spState.dim = btn.getAttribute('data-sp-dim') || '2D';
        spDimBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (spState.dim === '1D') { spState.nx = 18; }
        else if (spState.dim === '2D') { spState.nx = 6; spState.ny = 4; }
        else { spState.nx = 4; spState.ny = 3; spState.nz = 2; }
        rebuildSparsitySliders();
        drawSparsityModule();
      });
    });

    const spOrderBtns = hostEl.querySelectorAll('[data-sp-order]');
    spOrderBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        spState.order = btn.getAttribute('data-sp-order') || 'natural';
        spOrderBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        drawSparsityModule();
      });
    });

    function drawSparsityModule() {
      const sp = buildSparsityAnalysis(spState.dim, spState.nx, spState.ny, spState.nz, spState.order);
      const P = getPalette();

      if (spStatus) {
        spStatus.classList.remove('ok', 'warn', 'err');
        const bwRatio = sp.halfBandwidth / Math.max(1, sp.totalDofs);
        if (spState.order === 'random' || bwRatio > 0.60) spStatus.classList.add('err');
        else if (bwRatio > 0.32) spStatus.classList.add('warn');
        else spStatus.classList.add('ok');
        spStatus.textContent = sp.sparsityPct.toFixed(1) + '% ZEROS · HALF BW ' + sp.halfBandwidth + ' / ' + sp.totalDofs;
      }

      if (spMatrixMeta) {
        spMatrixMeta.textContent = sp.totalDofs + ' × ' + sp.totalDofs + ' DOFs (' + sp.nnz.toLocaleString() + ' nonzeros)';
      }

      if (spKpis) {
        spKpis.innerHTML =
          '<div class="fme-kpi"><span>Total DOFs (N)</span><strong>' + sp.totalDofs + '</strong></div>' +
          '<div class="fme-kpi"><span>Half Bandwidth (b)</span><strong>' + sp.halfBandwidth + ' DOFs</strong></div>' +
          '<div class="fme-kpi"><span>Sparsity (% zeros)</span><strong>' + sp.sparsityPct.toFixed(1) + '%</strong></div>' +
          '<div class="fme-kpi"><span>Dense vs Banded RAM</span><strong>' + fmtBytes(sp.denseRAM) + ' -> ' + fmtBytes(sp.bandedRAM) + '</strong></div>' +
          '<div class="fme-kpi"><span>Banded Cholesky</span><strong>' + fmtOps(sp.choleskyBandedOps) + '</strong></div>' +
          '<div class="fme-kpi"><span>Iterative PCG (~' + sp.estPcgIters + ' it)</span><strong>' + fmtOps(sp.pcgOps) + '</strong></div>';
      }

      if (spBars) {
        const maxRam = Math.max(1, sp.denseRAM);
        const maxOp = Math.max(1, sp.denseOps, sp.choleskyBandedOps, sp.pcgOps);
        const rows = [
          { lbl: 'Dense', pct: 100, val: fmtBytes(sp.denseRAM), cls: 'is-coral' },
          { lbl: 'Banded', pct: (sp.bandedRAM / maxRam) * 100, val: fmtBytes(sp.bandedRAM), cls: '' },
          { lbl: 'CSR', pct: (sp.csrRAM / maxRam) * 100, val: fmtBytes(sp.csrRAM), cls: 'is-emerald' },
          { lbl: 'Chol', pct: (sp.choleskyBandedOps / maxOp) * 100, val: fmtOps(sp.choleskyBandedOps), cls: 'is-amber' },
          { lbl: 'PCG', pct: (sp.pcgOps / maxOp) * 100, val: fmtOps(sp.pcgOps), cls: 'is-teal' }
        ];
        spBars.innerHTML = rows.map(function (r) {
          return '<div class="fme-bar-row">' +
            '<span>' + r.lbl + '</span>' +
            '<div class="fme-bar-track"><div class="fme-bar-fill ' + r.cls + '" style="width:' + clamp(r.pct, 2, 100).toFixed(1) + '%"></div></div>' +
            '<strong style="text-align:right">' + r.val + '</strong>' +
          '</div>';
        }).join('');
      }

      if (spInsight) {
        const savings = (1 - sp.bandedRAM / Math.max(1, sp.denseRAM)) * 100;
        spInsight.textContent = spState.order === 'random'
          ? 'Random node numbering destroys locality: half bandwidth explodes to ' + sp.halfBandwidth + ' DOFs, increasing Banded Cholesky cost by O(b²) even though the exact same ' + sp.nnz + ' nonzero entries exist!'
          : (spState.order === 'banded'
              ? 'Reverse Cuthill-McKee (RCM) compresses couplings tight around the main diagonal (b = ' + sp.halfBandwidth + '), cutting banded RAM by ' + savings.toFixed(0) + '% vs dense storage.'
              : 'Natural row major numbering spans ' + sp.halfBandwidth + ' DOFs across each row wrap. Compare against Banded Optimal (RCM) or Random Scrambled to watch the shaded band shrink or explode.');
      }

      /* --- High-DPI Global [K] Matrix Plot --- */
      const setup = setupCanvas(spCanvas, 440, 440);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      ctx.fillStyle = P.well;
      ctx.fillRect(0, 0, w, h);

      const padL = 36, padT = 26, padR = 16, padB = 28;
      const side = Math.max(120, Math.min(w - padL - padR, h - padT - padB));
      const ox = padL + Math.round((w - padL - padR - side) * 0.5);
      const oy = padT + Math.round((h - padT - padB - side) * 0.5);

      // Matrix frame
      ctx.fillStyle = P.bg;
      ctx.fillRect(ox, oy, side, side);

      // Shaded Half-Bandwidth Envelope |i - j| <= halfBandwidth
      const bwPx = clamp((sp.halfBandwidth / Math.max(1, sp.totalDofs)) * side, 2, side);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, side, side);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + bwPx, oy);
      ctx.lineTo(ox + side, oy + side - bwPx);
      ctx.lineTo(ox + side, oy + side);
      ctx.lineTo(ox + side - bwPx, oy + side);
      ctx.lineTo(ox, oy + bwPx);
      ctx.closePath();
      ctx.fillStyle = spState.order === 'random' ? P.coralSoft : (spState.order === 'banded' ? P.emeraldSoft : P.cobaltSoft);
      ctx.fill();

      // Main diagonal reference
      ctx.strokeStyle = P.wireDim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + side, oy + side);
      ctx.stroke();

      // Plot every nonzero nodal coupling block
      const cell = side / sp.nodeCount;
      const dotSize = Math.max(1.8, Math.min(cell * 0.86, 11));
      const padCell = (cell - dotSize) * 0.5;
      for (let i = 0; i < sp.blockPairs.length; i++) {
        const pair = sp.blockPairs[i];
        const r = pair[0], c = pair[1];
        const x = ox + c * cell + padCell;
        const y = oy + r * cell + padCell;
        if (r === c) ctx.fillStyle = P.emerald;
        else if (spState.order === 'random' && Math.abs(r - c) > sp.nodeCount * 0.45) ctx.fillStyle = P.coral;
        else ctx.fillStyle = P.cobalt;
        ctx.fillRect(x, y, dotSize, dotSize);
      }
      ctx.restore();

      ctx.strokeStyle = P.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(ox + 0.5, oy + 0.5, side - 1, side - 1);

      // Axis indices
      ctx.fillStyle = P.muted;
      ctx.font = '600 10px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Col j = 1', ox, oy - 6);
      ctx.textAlign = 'right';
      ctx.fillText('N = ' + sp.totalDofs, ox + side, oy - 6);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('1', ox - 6, oy);
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(sp.totalDofs), ox - 6, oy + side);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = P.ink;
      ctx.fillText('Shaded Envelope: Half Bandwidth b = ' + sp.halfBandwidth + ' DOFs', ox + side * 0.5, oy + side + 8);
    }

    /* ========================================================================
     * MODULE 4 CONTROLLER: 6-DOF RIGID-BODY MODES & SINGULAR [K] LAB
     * ======================================================================== */
    const rbmState = {
      bc: {
        A: { x: true,  y: true,  z: true  },
        B: { x: false, y: false, z: false },
        C: { x: false, y: false, z: false }
      },
      focusMode: -1, // -1 = auto animate all free modes, 0..5 = isolate specific canonical mode
      yaw: -0.62,
      pitch: 0.36,
      dragging: false,
      lastX: 0,
      lastY: 0,
      phase: 0
    };

    const rbmCanvas = hostEl.querySelector('#fmeRbmCanvas');
    const rbmStatus = hostEl.querySelector('#fmeRbmStatus');
    const rbmCornersHost = hostEl.querySelector('#fmeRbmCorners');
    const rbmModePillsHost = hostEl.querySelector('#fmeRbmModePills');
    const rbmKpis = hostEl.querySelector('#fmeRbmKpis');
    const rbmNote = hostEl.querySelector('#fmeRbmNote');
    const rbmCountLbl = hostEl.querySelector('#fmeRbmCountLbl');

    function renderRbmControlsAndDiag() {
      const diag = analyzeRigidBodyModes(rbmState.bc);
      if (rbmState.focusMode >= 0 && !diag.modeFree[rbmState.focusMode]) {
        rbmState.focusMode = -1;
      }

      if (rbmStatus) {
        rbmStatus.classList.remove('ok', 'warn', 'err');
        if (diag.status === 'singular') rbmStatus.classList.add('err');
        else if (diag.status === 'overconstrained') rbmStatus.classList.add('warn');
        else rbmStatus.classList.add('ok');
        rbmStatus.textContent = diag.headline;
      }

      if (rbmCountLbl) rbmCountLbl.textContent = diag.bcCount + ' BCs active · Rank ' + diag.rank + ' / 6';

      if (rbmCornersHost) {
        rbmCornersHost.innerHTML = RBM_CORNERS.map(function (c) {
          const cfg = rbmState.bc[c.id];
          return '<div class="fme-corner-card">' +
            '<span class="fme-corner-name">' + c.label + '</span>' +
            '<div class="fme-dof-row">' +
              ['x', 'y', 'z'].map(function (ax) {
                const on = !!cfg[ax];
                return '<button type="button" class="fme-btn' + (on ? ' active' : '') + '" data-rbm-bc="' + c.id + ':' + ax + '" aria-pressed="' + (on ? 'true' : 'false') + '">U' + ax + '</button>';
              }).join('') +
            '</div>' +
          '</div>';
        }).join('');

        rbmCornersHost.querySelectorAll('[data-rbm-bc]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const parts = btn.getAttribute('data-rbm-bc').split(':');
            rbmState.bc[parts[0]][parts[1]] = !rbmState.bc[parts[0]][parts[1]];
            renderRbmControlsAndDiag();
            drawRbmCanvas();
          });
        });
      }

      if (rbmModePillsHost) {
        rbmModePillsHost.innerHTML = RBM_MODE_NAMES.map(function (nm, idx) {
          const free = diag.modeFree[idx];
          const focused = rbmState.focusMode === idx;
          const cls = free ? (focused ? 'is-free is-focus' : 'is-free') : 'is-locked';
          return '<button type="button" class="fme-mode-pill ' + cls + '" data-rbm-mode="' + idx + '">' +
            '<span>' + nm + '</span><small>' + (free ? 'FREE' : 'LOCKED') + '</small>' +
          '</button>';
        }).join('');

        rbmModePillsHost.querySelectorAll('[data-rbm-mode]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const idx = parseInt(btn.getAttribute('data-rbm-mode'), 10);
            const cur = analyzeRigidBodyModes(rbmState.bc);
            if (!cur.modeFree[idx]) return;
            rbmState.focusMode = rbmState.focusMode === idx ? -1 : idx;
            renderRbmControlsAndDiag();
            drawRbmCanvas();
          });
        });
      }

      if (rbmKpis) {
        rbmKpis.innerHTML =
          '<div class="fme-kpi"><span>Constraint Rank</span><strong>' + diag.rank + ' / 6</strong></div>' +
          '<div class="fme-kpi"><span>Free RBMs</span><strong>' + diag.rbmCount + '</strong></div>' +
          '<div class="fme-kpi"><span>Redundant BCs</span><strong>' + diag.redundantCount + '</strong></div>' +
          '<div class="fme-kpi"><span>Matrix [K]</span><strong>' + (diag.rbmCount > 0 ? 'SINGULAR' : 'INVERTIBLE') + '</strong></div>';
      }

      if (rbmNote) {
        if (diag.status === 'singular') {
          const freeNames = RBM_MODE_NAMES.filter(function (_, i) { return diag.modeFree[i]; }).join(', ');
          rbmNote.textContent = 'Solver Pivot Error: A 3D solid has 6 rigid body motions (3 translations + 3 rotations). Because ' + freeNames + ' remain unconstrained, [K] has zero eigenvalues (det[K] = 0) and cannot be inverted.';
        } else if (diag.status === 'overconstrained') {
          rbmNote.textContent = 'All 6 rigid body modes are arrested (invertible [K]), but ' + diag.redundantCount + ' redundant constraint' + (diag.redundantCount > 1 ? 's' : '') + ' lock natural thermal expansion or Poisson contraction between supports, inducing artificial reaction stress.';
        } else {
          rbmNote.textContent = 'Exact 3-2-1 kinematic support: 6 independent constraints eliminate all 6 rigid body modes while allowing free thermal expansion with zero artificial locking.';
        }
      }
    }

    const rbmPresetBtns = hostEl.querySelectorAll('[data-rbm-preset]');
    rbmPresetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = btn.getAttribute('data-rbm-preset');
        rbmState.focusMode = -1;
        if (p === '321') {
          rbmState.bc = {
            A: { x: true,  y: true,  z: true  },
            B: { x: false, y: true,  z: true  },
            C: { x: false, y: false, z: true  }
          };
        } else if (p === 'free') {
          rbmState.bc = {
            A: { x: false, y: false, z: false },
            B: { x: false, y: false, z: false },
            C: { x: false, y: false, z: false }
          };
        } else if (p === 'collinear') {
          rbmState.bc = {
            A: { x: true,  y: true,  z: true  },
            B: { x: true,  y: true,  z: true  },
            C: { x: false, y: false, z: false }
          };
        } else if (p === 'over') {
          rbmState.bc = {
            A: { x: true,  y: true,  z: true  },
            B: { x: true,  y: true,  z: true  },
            C: { x: true,  y: true,  z: true  }
          };
        }
        renderRbmControlsAndDiag();
        drawRbmCanvas();
      });
    });

    function drawRbmCanvas() {
      const setup = setupCanvas(rbmCanvas, 620, 360);
      if (!setup) return;
      const ctx = setup.ctx, w = setup.w, h = setup.h;
      const P = getPalette();
      const diag = analyzeRigidBodyModes(rbmState.bc);

      ctx.fillStyle = P.well;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = P.grid;
      ctx.lineWidth = 1;
      for (let gx = 26; gx < w; gx += 26) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 26; gy < h; gy += 26) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      const cyaw = Math.cos(rbmState.yaw), syaw = Math.sin(rbmState.yaw);
      const cpitch = Math.cos(rbmState.pitch), spitch = Math.sin(rbmState.pitch);
      const scale = Math.min(w, h) * 0.25;
      const cx = w * 0.50, cy = h * 0.51;
      const proj = function (p) { return project3DPoint(p, cx, cy, scale, cyaw, syaw, cpitch, spitch); };

      // 1) Undeformed ghost cube wireframe
      const ghostPts = HEX_SIGNS.map(function (s) { return proj(s); });
      ctx.save();
      ctx.strokeStyle = P.ghost;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.1;
      for (let e = 0; e < HEX_EDGES.length; e++) {
        const a = ghostPts[HEX_EDGES[e][0]], b = ghostPts[HEX_EDGES[e][1]];
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }
      ctx.restore();

      // 2) Compute live rigid-body displacement vector v = [Tx, Ty, Tz, Rx, Ry, Rz]
      const amp = prefersReducedMotion() ? 0.55 : Math.sin(rbmState.phase);
      const motion = [0, 0, 0, 0, 0, 0];
      let activeMotionLabel = 'All 6 RBMs Locked';
      if (diag.rbmCount > 0) {
        let vec = null;
        if (rbmState.focusMode >= 0 && diag.modeFree[rbmState.focusMode]) {
          vec = diag.modeVectors[rbmState.focusMode];
          activeMotionLabel = 'Animating Free Mode: ' + RBM_MODE_NAMES[rbmState.focusMode];
        } else if (diag.nullBasis.length) {
          // Cycle smoothly across nullspace basis modes
          const idx = Math.floor((rbmState.phase / (Math.PI * 2)) % diag.nullBasis.length);
          vec = diag.nullBasis[Math.abs(idx) % diag.nullBasis.length];
          const freeNames = RBM_MODE_NAMES.filter(function (_, i) { return diag.modeFree[i]; }).join(', ');
          activeMotionLabel = 'Free Nullspace Motion (' + freeNames + ')';
        }
        if (vec) {
          for (let d = 0; d < 6; d++) {
            motion[d] = vec[d] * amp * (d < 3 ? 0.32 : 0.18);
          }
        }
      } else if (diag.status === 'overconstrained') {
        activeMotionLabel = 'Thermal Expansion Blocked by ' + diag.redundantCount + ' Redundant BC' + (diag.redundantCount > 1 ? 's' : '');
      }

      // Transform cube corners using datum A = (-1,-1,-1) so pinned supports stay fixed during rotation!
      const thermalPulse = diag.status === 'overconstrained' ? (0.055 * (0.5 + 0.5 * amp)) : 0;
      const datumA = RBM_CORNERS[0].pos;
      const movedPts = HEX_SIGNS.map(function (p) {
        const dx = p[0] - datumA[0];
        const dy = p[1] - datumA[1];
        const dz = p[2] - datumA[2];
        const ux = motion[0] + motion[4] * dz - motion[5] * dy;
        const uy = motion[1] - motion[3] * dz + motion[5] * dx;
        const uz = motion[2] + motion[3] * dy - motion[4] * dx;
        const rx = p[0] + ux + (p[2] > 0 ? p[0] * thermalPulse : 0);
        const ry = p[1] + uy + (p[2] > 0 ? p[1] * thermalPulse : 0);
        const rz = p[2] + uz + (p[2] > 0 ? thermalPulse * 1.4 : 0);
        return [rx, ry, rz];
      });
      const mProj = movedPts.map(proj);

      // Draw cube faces sorted back-to-front
      const fillCol = diag.status === 'singular'
        ? P.coralSoft
        : (diag.status === 'overconstrained' ? P.amberSoft : P.emeraldSoft);
      const edgeCol = diag.status === 'singular'
        ? P.coral
        : (diag.status === 'overconstrained' ? P.amber : P.emerald);

      const faces = HEX_FACES.map(function (f) {
        let depth = 0;
        const pts = f.map(function (k) { depth += mProj[k].depth; return mProj[k]; });
        return { depth: depth * 0.25, pts: pts };
      });
      faces.sort(function (a, b) { return a.depth - b.depth; });

      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.beginPath();
        ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
        for (let k = 1; k < 4; k++) ctx.lineTo(f.pts[k].sx, f.pts[k].sy);
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = edgeCol;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }

      // Draw Corners A (node 0), B (node 1), C (node 3) and active constraint pins
      const cornerNodeMap = [
        { id: 'A', nodeIdx: 0, p: [-1, -1, -1] },
        { id: 'B', nodeIdx: 1, p: [ 1, -1, -1] },
        { id: 'C', nodeIdx: 3, p: [-1,  1, -1] }
      ];
      for (let i = 0; i < cornerNodeMap.length; i++) {
        const cm = cornerNodeMap[i];
        const cfg = rbmState.bc[cm.id];
        const pW = movedPts[cm.nodeIdx];
        const sp = proj(pW);
        const lockedAxes = [];

        // Draw crisp colored axis restraint struts
        if (cfg.x) {
          lockedAxes.push('Ux');
          const t = proj([pW[0] - 0.42, pW[1], pW[2]]);
          ctx.strokeStyle = P.coral; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(sp.sx, sp.sy); ctx.lineTo(t.sx, t.sy); ctx.stroke();
        }
        if (cfg.y) {
          lockedAxes.push('Uy');
          const t = proj([pW[0], pW[1] - 0.42, pW[2]]);
          ctx.strokeStyle = P.emerald; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(sp.sx, sp.sy); ctx.lineTo(t.sx, t.sy); ctx.stroke();
        }
        if (cfg.z) {
          lockedAxes.push('Uz');
          const t = proj([pW[0], pW[1], pW[2] - 0.42]);
          ctx.strokeStyle = P.cobalt; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(sp.sx, sp.sy); ctx.lineTo(t.sx, t.sy); ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(sp.sx, sp.sy, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = lockedAxes.length ? P.cobalt : P.elevated;
        ctx.fill();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = lockedAxes.length ? P.onAccent : P.ink;
        ctx.font = '600 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cm.id, sp.sx, sp.sy + 0.5);

        if (lockedAxes.length) {
          ctx.fillStyle = P.ink;
          ctx.font = '600 9px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(lockedAxes.join(','), sp.sx, sp.sy + 10);
        }
      }

      // Orientation Triad bottom-left
      const tox = 34, toy = h - 30, tLen = 18;
      [
        { v: [1, 0, 0], col: P.coral, lbl: 'X' },
        { v: [0, 1, 0], col: P.emerald, lbl: 'Y' },
        { v: [0, 0, 1], col: P.cobalt, lbl: 'Z' }
      ].forEach(function (ax) {
        const x1 = ax.v[0] * cyaw + ax.v[2] * syaw;
        const z1 = -ax.v[0] * syaw + ax.v[2] * cyaw;
        const y2 = ax.v[1] * cpitch - z1 * spitch;
        ctx.strokeStyle = ax.col; ctx.fillStyle = ax.col; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tox, toy); ctx.lineTo(tox + x1 * tLen, toy - y2 * tLen); ctx.stroke();
        ctx.font = '600 9px ' + FONT_MONO;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ax.lbl, tox + x1 * (tLen + 8), toy - y2 * (tLen + 8));
      });

      // Top status pill inside canvas
      ctx.font = '600 10px ' + FONT_MONO;
      const bw = Math.min(w - 24, ctx.measureText(activeMotionLabel).width + 20);
      roundRectPath(ctx, 12, 12, bw, 24, 6);
      ctx.fillStyle = P.bg;
      ctx.fill();
      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = edgeCol;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeMotionLabel, 22, 24.5);
    }

    if (rbmCanvas) {
      rbmCanvas.addEventListener('pointerdown', function (ev) {
        rbmState.dragging = true;
        rbmState.lastX = ev.clientX;
        rbmState.lastY = ev.clientY;
        rbmCanvas.classList.add('is-grabbing');
        if (rbmCanvas.setPointerCapture) { try { rbmCanvas.setPointerCapture(ev.pointerId); } catch (_) {} }
      });
      rbmCanvas.addEventListener('pointermove', function (ev) {
        if (!rbmState.dragging) return;
        rbmState.yaw += (ev.clientX - rbmState.lastX) * 0.009;
        rbmState.pitch = clamp(rbmState.pitch + (ev.clientY - rbmState.lastY) * 0.009, -1.25, 1.25);
        rbmState.lastX = ev.clientX;
        rbmState.lastY = ev.clientY;
        drawRbmCanvas();
      });
      const endRbmDrag = function () {
        rbmState.dragging = false;
        rbmCanvas.classList.remove('is-grabbing');
      };
      rbmCanvas.addEventListener('pointerup', endRbmDrag);
      rbmCanvas.addEventListener('pointercancel', endRbmDrag);
    }

    /* ========================================================================
     * TAB NAVIGATION, REDRAW, THEME LISTENER & 60FPS RBM ANIMATION
     * ======================================================================== */
    const tabBtns = hostEl.querySelectorAll('[data-fme-tab]');
    const panels = hostEl.querySelectorAll('[data-fme-panel]');

    function drawActive() {
      if (currentTab === 'jacobian') drawJacobianModule();
      else if (currentTab === 'mohr') drawMohrModule();
      else if (currentTab === 'sparsity') drawSparsityModule();
      else if (currentTab === 'rbm') drawRbmCanvas();
    }

    function selectModule(tabId) {
      if (!tabId) return;
      currentTab = tabId;
      tabBtns.forEach(function (b) {
        const act = b.getAttribute('data-fme-tab') === tabId;
        b.classList.toggle('active', act);
        b.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('active', p.getAttribute('data-fme-panel') === tabId);
      });
      drawActive();
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectModule(btn.getAttribute('data-fme-tab'));
      });
    });

    // Theme & window resize reactivity
    const onTheme = function () { drawActive(); };
    let resizeRaf = 0;
    const onResize = function () {
      if (resizeRaf) return;
      if (typeof global.requestAnimationFrame === 'function') {
        resizeRaf = global.requestAnimationFrame(function () {
          resizeRaf = 0;
          if (hostEl.isConnected) drawActive();
        });
      } else if (hostEl.isConnected) {
        drawActive();
      }
    };
    if (global.addEventListener) {
      global.addEventListener('ks-theme-change', onTheme);
      global.addEventListener('resize', onResize);
    }

    // ResizeObserver for crisp redraws when Mode 5 opens or viewport resizes
    let ro = null;
    if (typeof global.ResizeObserver === 'function') {
      try {
        ro = new global.ResizeObserver(function () {
          if (!hostEl.isConnected) return;
          const r = hostEl.getBoundingClientRect();
          if (r && r.width > 40) drawActive();
        });
        ro.observe(hostEl);
      } catch (_) {}
    }

    // Gentle 60fps animation loop for Module 4 Rigid-Body Motions
    let rafId = 0;
    let lastTs = 0;
    function tick(ts) {
      rafId = global.requestAnimationFrame(tick);
      if (!hostEl.isConnected) {
        global.cancelAnimationFrame(rafId);
        return;
      }
      if (currentTab !== 'rbm' || prefersReducedMotion()) return;
      if (global.document && global.document.hidden) return;
      const r = rbmCanvas && rbmCanvas.getBoundingClientRect();
      if (!r || r.width < 40 || r.bottom < 0 || r.top > (global.innerHeight || 1000)) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      rbmState.phase += dt * 2.2;
      drawRbmCanvas();
    }

    // Initial renders
    rebuildSparsitySliders();
    renderRbmControlsAndDiag();
    drawJacobianModule();
    drawMohrModule();
    drawSparsityModule();
    drawRbmCanvas();

    if (typeof global.requestAnimationFrame === 'function') {
      rafId = global.requestAnimationFrame(tick);
    }

    hostEl.__fmeCleanup = function () {
      if (rafId && global.cancelAnimationFrame) global.cancelAnimationFrame(rafId);
      if (resizeRaf && global.cancelAnimationFrame) global.cancelAnimationFrame(resizeRaf);
      if (ro && ro.disconnect) ro.disconnect();
      if (global.removeEventListener) {
        global.removeEventListener('ks-theme-change', onTheme);
        global.removeEventListener('resize', onResize);
      }
    };

    const ctrl = {
      redraw: drawActive,
      selectModule: selectModule,
      destroy: hostEl.__fmeCleanup
    };
    hostEl.__fmeCtrl = ctrl;
    activeController = ctrl;
    return ctrl;
  }

  global.FEMExtraModules = {
    init: init,
    redraw: function () { if (activeController) activeController.redraw(); },
    selectModule: function (id) { if (activeController) activeController.selectModule(id); },
    _math: {
      evalQ4: evalQ4,
      invertQ4Point: invertQ4Point,
      evalQ4Diagnostics: evalQ4Diagnostics,
      evalHex8DetJ: evalHex8DetJ,
      solvePrincipalStresses3D: solvePrincipalStresses3D,
      buildSparsityAnalysis: buildSparsityAnalysis,
      analyzeRigidBodyModes: analyzeRigidBodyModes
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
