/* ============================================================================
 * kapushenoy.com/fem — Real 3D Solid HEX8 Brick FEA & 2D Portal Frame Engine
 * Implements genuine 8-Node Trilinear Hexahedron (HEX8) 3D Solid Finite Elements:
 *  - 2x2x2 = 8-Point Gauss Quadrature
 *  - Exact 3x3 Isoparametric Jacobian [J], 6x24 Strain-Displacement [B]
 *  - Exact 6x6 3D Hooke Elasticity [D](E, nu), 24x24 Local Stiffness [k^(e)]
 *  - 3D Von Mises Stress, Normal/Shear Components, & Boundary Face Extraction
 *  - 4 Real 3D Solid Mesh Experiments: Cantilever Block, Torsion Bar,
 *    3D L-Bracket, and 3D Hollow Aerospace Wing Torque Box
 *  - Plus 2D Rigid Portal Frame (3 DOFs/Node: u, v, theta)
 * ============================================================================ */

window.FEMSolver3D = (function () {
  'use strict';

  const Base = window.FEMSolver;
  const GP = 1 / Math.sqrt(3);
  const GAUSS_PTS = [
    [-GP, -GP, -GP], [GP, -GP, -GP], [GP, GP, -GP], [-GP, GP, -GP],
    [-GP, -GP, GP],  [GP, -GP, GP],  [GP, GP, GP],  [-GP, GP, GP]
  ];

  // Local natural corner signs for HEX8 nodes 0..7
  const HEX_SIGNS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
  ];

  // 6 quad faces of a HEX8 element (outward winding)
  const HEX_FACES = [
    [0, 3, 2, 1], // -z
    [4, 5, 6, 7], // +z
    [0, 1, 5, 4], // -y
    [3, 7, 6, 2], // +y
    [0, 4, 7, 3], // -x
    [1, 2, 6, 5]  // +x
  ];

  function zerosMat(n, m) {
    const cols = m === undefined ? n : m;
    const M = new Array(n);
    for (let i = 0; i < n; i++) M[i] = new Float64Array(cols);
    return M;
  }

  /* 6x6 3D Isotropic Elasticity Constitutive Matrix [D] */
  function buildD3D(E, nu) {
    const c = E / ((1 + nu) * (1 - 2 * nu));
    const a = c * (1 - nu);
    const b = c * nu;
    const g = E / (2 * (1 + nu));
    return [
      [a, b, b, 0, 0, 0],
      [b, a, b, 0, 0, 0],
      [b, b, a, 0, 0, 0],
      [0, 0, 0, g, 0, 0],
      [0, 0, 0, 0, g, 0],
      [0, 0, 0, 0, 0, g]
    ];
  }

  /* Shape function derivatives dN/d(xi,eta,zeta) at (xi, eta, zeta) */
  function hexDerivs(xi, eta, zeta) {
    const dN = new Array(8);
    for (let i = 0; i < 8; i++) {
      const [sx, sy, sz] = HEX_SIGNS[i];
      dN[i] = [
        0.125 * sx * (1 + sy * eta) * (1 + sz * zeta),
        0.125 * sy * (1 + sx * xi) * (1 + sz * zeta),
        0.125 * sz * (1 + sx * xi) * (1 + sy * eta)
      ];
    }
    return dN;
  }

  /* Invert 3x3 Jacobian matrix J */
  function inv3x3(J) {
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

  /* Compute 24x24 HEX8 element stiffness matrix [ke] & centroid [B0] */
  function hex8Stiffness(coords, D) {
    const ke = zerosMat(24);
    let vol = 0;
    for (let g = 0; g < 8; g++) {
      const [xi, eta, zeta] = GAUSS_PTS[g];
      const dN = hexDerivs(xi, eta, zeta);
      const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let k = 0; k < 8; k++) {
        for (let r = 0; r < 3; r++) {
          J[r][0] += dN[k][r] * coords[k][0];
          J[r][1] += dN[k][r] * coords[k][1];
          J[r][2] += dN[k][r] * coords[k][2];
        }
      }
      const invJ = inv3x3(J);
      if (!invJ) continue;
      const wDet = Math.abs(invJ.det); // Gauss weight = 1.0
      vol += wDet;

      // Build 6x24 [B]
      const B = zerosMat(6, 24);
      for (let k = 0; k < 8; k++) {
        const dNx = invJ.inv[0][0] * dN[k][0] + invJ.inv[0][1] * dN[k][1] + invJ.inv[0][2] * dN[k][2];
        const dNy = invJ.inv[1][0] * dN[k][0] + invJ.inv[1][1] * dN[k][1] + invJ.inv[1][2] * dN[k][2];
        const dNz = invJ.inv[2][0] * dN[k][0] + invJ.inv[2][1] * dN[k][1] + invJ.inv[2][2] * dN[k][2];
        const col = 3 * k;
        B[0][col] = dNx;
        B[1][col + 1] = dNy;
        B[2][col + 2] = dNz;
        B[3][col] = dNy;     B[3][col + 1] = dNx;
        B[4][col + 1] = dNz; B[4][col + 2] = dNy;
        B[5][col] = dNz;     B[5][col + 2] = dNx;
      }

      // DB = D * B (6x24)
      const DB = zerosMat(6, 24);
      for (let r = 0; r < 6; r++) {
        const Dr = D[r];
        for (let c = 0; c < 24; c++) {
          let sum = 0;
          for (let m = 0; m < 6; m++) if (Dr[m] !== 0 && B[m][c] !== 0) sum += Dr[m] * B[m][c];
          DB[r][c] = sum;
        }
      }

      // ke += wDet * B^T * DB
      for (let r = 0; r < 24; r++) {
        for (let c = r; c < 24; c++) {
          let sum = 0;
          for (let m = 0; m < 6; m++) if (B[m][r] !== 0 && DB[m][c] !== 0) sum += B[m][r] * DB[m][c];
          const v = wDet * sum;
          ke[r][c] += v;
          if (c !== r) ke[c][r] += v;
        }
      }
    }

    // Centroid [DB] at (0,0,0) for accurate element stress evaluation (superconvergent point!)
    const dN0 = hexDerivs(0, 0, 0);
    const J0 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let k = 0; k < 8; k++) {
      for (let r = 0; r < 3; r++) {
        J0[r][0] += dN0[k][r] * coords[k][0];
        J0[r][1] += dN0[k][r] * coords[k][1];
        J0[r][2] += dN0[k][r] * coords[k][2];
      }
    }
    const invJ0 = inv3x3(J0);
    const B0 = zerosMat(6, 24);
    if (invJ0) {
      for (let k = 0; k < 8; k++) {
        const dNx = invJ0.inv[0][0] * dN0[k][0] + invJ0.inv[0][1] * dN0[k][1] + invJ0.inv[0][2] * dN0[k][2];
        const dNy = invJ0.inv[1][0] * dN0[k][0] + invJ0.inv[1][1] * dN0[k][1] + invJ0.inv[1][2] * dN0[k][2];
        const dNz = invJ0.inv[2][0] * dN0[k][0] + invJ0.inv[2][1] * dN0[k][1] + invJ0.inv[2][2] * dN0[k][2];
        const col = 3 * k;
        B0[0][col] = dNx; B0[1][col + 1] = dNy; B0[2][col + 2] = dNz;
        B0[3][col] = dNy; B0[3][col + 1] = dNx;
        B0[4][col + 1] = dNz; B0[4][col + 2] = dNy;
        B0[5][col] = dNz; B0[5][col + 2] = dNx;
      }
    }
    const DB0 = zerosMat(6, 24);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 24; c++) {
        let sum = 0;
        for (let m = 0; m < 6; m++) sum += D[r][m] * B0[m][c];
        DB0[r][c] = sum;
      }
    }
    return { ke, DB0, vol };
  }

  /* Extract ONLY exterior surface quad faces (shared internal faces cancel out!) */
  function extractExteriorFaces(hexes) {
    const faceMap = new Map();
    hexes.forEach((hex, ei) => {
      HEX_FACES.forEach(local => {
        const quad = local.map(idx => hex[idx]);
        const key = quad.slice().sort((a, b) => a - b).join(',');
        if (faceMap.has(key)) {
          faceMap.delete(key); // Internal shared face
        } else {
          faceMap.set(key, { nodes: quad, elemIdx: ei });
        }
      });
    });
    return Array.from(faceMap.values());
  }

  /* Build Structured 3D HEX8 Solid Meshes for 4 Engineering Experiments */
  function buildSolid3D(kind, opts) {
    const nodes = [];
    const hexes = [];
    const grid = {};
    const getNode = (ix, iy, iz, x, y, z) => {
      const key = `${ix},${iy},${iz}`;
      if (key in grid) return grid[key];
      const id = nodes.length;
      nodes.push({ id, x, y, z, ix, iy, iz, fixX: false, fixY: false, fixZ: false, fx: 0, fy: 0, fz: 0 });
      grid[key] = id;
      return id;
    };

    let L = opts.L || 0.6, H = opts.H || 0.16, W = opts.W || 0.14;
    let nx = opts.nx || 5, ny = opts.ny || 2, nz = opts.nz || 2;

    if (kind === 'wingbox3d') {
      // Hollow rectangular wing torque box: 3x3 cross section with center (1,1) hollow!
      nx = opts.nx || 5; ny = 3; nz = 3;
      L = opts.L || 0.8; H = opts.H || 0.18; W = opts.W || 0.24;
    } else if (kind === 'lbracket3d') {
      nx = 4; ny = 4; nz = 2;
      L = 0.40; H = 0.36; W = 0.16;
    }

    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        for (let iz = 0; iz < nz; iz++) {
          if (kind === 'wingbox3d' && iy === 1 && iz === 1) continue; // Hollow box core!
          if (kind === 'lbracket3d' && ix >= 2 && iy >= 2) continue;   // 3D L-bracket cutout!

          const mk = (ax, ay, az) => {
            const x = (ax / nx) * L;
            const y = ((ay / ny) - 0.5) * H;
            const z = ((az / nz) - 0.5) * W;
            return getNode(ax, ay, az, x, y, z);
          };
          const n0 = mk(ix, iy, iz);
          const n1 = mk(ix + 1, iy, iz);
          const n2 = mk(ix + 1, iy + 1, iz);
          const n3 = mk(ix, iy + 1, iz);
          const n4 = mk(ix, iy, iz + 1);
          const n5 = mk(ix + 1, iy, iz + 1);
          const n6 = mk(ix + 1, iy + 1, iz + 1);
          const n7 = mk(ix, iy + 1, iz + 1);
          hexes.push([n0, n1, n2, n3, n4, n5, n6, n7]);
        }
      }
    }

    // Apply Boundary Conditions & 3D Loads
    if (kind === 'solid3d') {
      // 3D Solid Cantilever Block: Clamp x=0 face, apply transverse Fy + optional axial Fx on x=L face
      nodes.filter(n => n.ix === 0).forEach(n => { n.fixX = n.fixY = n.fixZ = true; });
      const tip = nodes.filter(n => n.ix === nx);
      const fyEach = -(opts.Fy_kN || 25) * 1000 / Math.max(1, tip.length);
      const fxEach = (opts.Fx_kN || 0) * 1000 / Math.max(1, tip.length);
      tip.forEach(n => { n.fy = fyEach; n.fx = fxEach; });
    } else if (kind === 'torsion3d') {
      // 3D Torsion Bar: Clamp x=0 face, apply pure twisting torque T around X-axis on x=L face!
      nodes.filter(n => n.ix === 0).forEach(n => { n.fixX = n.fixY = n.fixZ = true; });
      const tip = nodes.filter(n => n.ix === nx);
      const T_Nm = (opts.T_kNm || 6) * 1000;
      let sumR2 = 0;
      tip.forEach(n => { sumR2 += n.y * n.y + n.z * n.z; });
      if (sumR2 > 1e-12) {
        tip.forEach(n => {
          // Tangential force proportional to radius: F = (T / sumR2) * (-z_hat * y + y_hat * z) -> around +X
          const kT = T_Nm / sumR2;
          n.fy = -kT * n.z;
          n.fz = kT * n.y;
        });
      }
    } else if (kind === 'lbracket3d') {
      // 3D L-Bracket: Clamp top horizontal flange (iy === ny), load tip face (ix === nx) with Fy + off-axis Fz torsion!
      nodes.filter(n => n.iy === ny).forEach(n => { n.fixX = n.fixY = n.fixZ = true; });
      const tip = nodes.filter(n => n.ix === nx);
      const fyEach = -(opts.Fy_kN || 18) * 1000 / Math.max(1, tip.length);
      const fzEach = (opts.Fz_kN || 8) * 1000 / Math.max(1, tip.length);
      tip.forEach(n => { n.fy = fyEach; n.fz = fzEach; });
    } else if (kind === 'wingbox3d') {
      // 3D Hollow Aerospace Wing Torque Box: Clamp root (ix === 0), apply upward Lift +Y & Pitching Torque T_x at tip!
      nodes.filter(n => n.ix === 0).forEach(n => { n.fixX = n.fixY = n.fixZ = true; });
      const tip = nodes.filter(n => n.ix === nx);
      const liftEach = (opts.Lift_kN || 22) * 1000 / Math.max(1, tip.length);
      const T_Nm = (opts.Torque_kNm || 4) * 1000;
      let sumR2 = 0;
      tip.forEach(n => { sumR2 += n.y * n.y + n.z * n.z; });
      const kT = sumR2 > 1e-12 ? T_Nm / sumR2 : 0;
      tip.forEach(n => {
        n.fy = liftEach - kT * n.z;
        n.fz = kT * n.y;
      });
    }

    return { nodes, hexes, extFaces: extractExteriorFaces(hexes), L, H, W, nx, ny, nz };
  }

  /* Solve Any 3D Solid HEX8 Experiment */
  function solveSolid3D(kind, opts) {
    const t0 = performance.now();
    const mat = Base.MATERIALS[opts.mat || 'al6061'] || Base.MATERIALS.al6061;
    const mesh = buildSolid3D(kind, opts);
    const { nodes, hexes, extFaces } = mesh;
    const nNodes = nodes.length;
    const ndof = 3 * nNodes;

    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const fixed = {};
    for (let i = 0; i < nNodes; i++) {
      F[3 * i] = nodes[i].fx;
      F[3 * i + 1] = nodes[i].fy;
      F[3 * i + 2] = nodes[i].fz;
      if (nodes[i].fixX) fixed[3 * i] = 0;
      if (nodes[i].fixY) fixed[3 * i + 1] = 0;
      if (nodes[i].fixZ) fixed[3 * i + 2] = 0;
    }

    const D = buildD3D(mat.E, mat.nu);
    const elemMeta = [];
    let totalVol = 0;
    let sampleKe = null;

    for (let e = 0; e < hexes.length; e++) {
      const hex = hexes[e];
      const coords = hex.map(ni => [nodes[ni].x, nodes[ni].y, nodes[ni].z]);
      const { ke, DB0, vol } = hex8Stiffness(coords, D);
      if (e === 0) sampleKe = ke;
      totalVol += vol;
      const dofs = [];
      for (let k = 0; k < 8; k++) dofs.push(3 * hex[k], 3 * hex[k] + 1, 3 * hex[k] + 2);
      for (let r = 0; r < 24; r++) {
        const gr = dofs[r];
        const Kr = K[gr], ker = ke[r];
        for (let c = 0; c < 24; c++) Kr[dofs[c]] += ker[c];
      }
      elemMeta.push({ id: e + 1, hex, DB0, vol });
    }

    const sol = Base.solveConstrained(K, F, fixed);
    if (sol.singular) return { singular: true, mesh };

    // Evaluate 3D centroid stress tensor & 3D Von Mises per HEX8 brick + volume-weighted nodal average
    const nVM = new Float64Array(nNodes);
    const nSxx = new Float64Array(nNodes);
    const nTau = new Float64Array(nNodes);
    const nVol = new Float64Array(nNodes);
    const elemStress = [];
    let maxVM = 0, maxSxx = 0, maxTau = 0;

    for (let e = 0; e < elemMeta.length; e++) {
      const em = elemMeta[e];
      const ue = new Float64Array(24);
      for (let k = 0; k < 8; k++) {
        ue[3 * k] = sol.u[3 * em.hex[k]];
        ue[3 * k + 1] = sol.u[3 * em.hex[k] + 1];
        ue[3 * k + 2] = sol.u[3 * em.hex[k] + 2];
      }
      const sig = new Float64Array(6);
      for (let r = 0; r < 6; r++) {
        let sum = 0;
        for (let c = 0; c < 24; c++) sum += em.DB0[r][c] * ue[c];
        sig[r] = sum / 1e6; // MPa
      }
      const [sx, sy, sz, txy, tyz, tzx] = sig;
      const vm = Math.sqrt(Math.max(0, 0.5 * ((sx - sy) ** 2 + (sy - sz) ** 2 + (sz - sx) ** 2) + 3 * (txy * txy + tyz * tyz + tzx * tzx)));
      const tauMag = Math.hypot(txy, tyz, tzx);
      if (vm > maxVM) maxVM = vm;
      if (Math.abs(sx) > maxSxx) maxSxx = Math.abs(sx);
      if (tauMag > maxTau) maxTau = tauMag;

      elemStress.push({ id: em.id, sx, sy, sz, txy, tyz, tzx, vm, tauMag });
      em.hex.forEach(ni => {
        nVM[ni] += vm * em.vol;
        nSxx[ni] += sx * em.vol;
        nTau[ni] += tauMag * em.vol;
        nVol[ni] += em.vol;
      });
    }

    const nodalDispMm = new Array(nNodes);
    let maxDispMm = 0;
    for (let i = 0; i < nNodes; i++) {
      if (nVol[i] > 0) { nVM[i] /= nVol[i]; nSxx[i] /= nVol[i]; nTau[i] /= nVol[i]; }
      const d = Math.hypot(sol.u[3 * i], sol.u[3 * i + 1], sol.u[3 * i + 2]) * 1000;
      nodalDispMm[i] = d;
      if (d > maxDispMm) maxDispMm = d;
    }

    // Approximate tip twist angle (deg) for torsion/wingbox
    const tipNodes = nodes.filter(n => n.ix === mesh.nx && Math.hypot(n.y, n.z) > 1e-4);
    let sumTwist = 0;
    tipNodes.forEach(n => {
      const a0 = Math.atan2(n.z, n.y);
      const a1 = Math.atan2(n.z + sol.u[3 * n.id + 2], n.y + sol.u[3 * n.id + 1]);
      let da = a1 - a0;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      sumTwist += (da * 180) / Math.PI;
    });
    const twistDeg = tipNodes.length ? sumTwist / tipNodes.length : 0;
    const minFoS = maxVM > 1e-3 ? Math.min(99, (mat.Sy / 1e6) / maxVM) : 99;
    const massKg = totalVol * mat.rho;

    return {
      singular: false,
      solveMs: performance.now() - t0,
      mat, mesh, nodes, hexes, extFaces,
      nNodes, nElem: hexes.length, ndof,
      K, F, fixed, u: sol.u, R: sol.R, sampleKe,
      elemStress, nodalVM: Array.from(nVM), nodalSxx: Array.from(nSxx),
      nodalTau: Array.from(nTau), nodalDispMm,
      maxVM, maxSxx, maxTau, maxDispMm, twistDeg, minFoS, massKg
    };
  }

  /* ---------- 2D RIGID PORTAL FRAME SOLVER (3 DOFs/Node: u, v, theta) ---------- */
  function solveFrame2D(opts) {
    // 4-node portal frame: N1(0,0) fixed -> N2(0,H) -> N3(L,H) -> N4(L,0) fixed/pinned
    const L = opts.L || 5.0;
    const H = opts.H || 3.5;
    const E = (opts.E || 200) * 1e9;
    const A = (opts.A_cm2 || 35) * 1e-4;
    const I = (opts.I_cm4 || 2400) * 1e-8;
    const Fh = (opts.Fh_kN || 35) * 1e3; // Horizontal wind sway at knee N2
    const q = -(opts.q_kNm || 14) * 1e3; // Roof gravity UDL on girder N2-N3
    const fixBase = opts.fixBase !== false;

    const nodes = [
      { x: 0, y: 0 }, { x: 0, y: H }, { x: L, y: H }, { x: L, y: 0 }
    ];
    const members = [
      { id: 1, i: 0, j: 1, name: 'Left Column' },
      { id: 2, i: 1, j: 2, name: 'Roof Girder' },
      { id: 3, i: 2, j: 3, name: 'Right Column' }
    ];

    const ndof = 3 * nodes.length; // 12 DOFs
    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const elemMats = [];

    members.forEach(m => {
      const n1 = nodes[m.i], n2 = nodes[m.j];
      const dx = n2.x - n1.x, dy = n2.y - n1.y;
      const Lm = Math.hypot(dx, dy);
      const c = dx / Lm, s = dy / Lm;
      const ea = (E * A) / Lm;
      const ei = (E * I) / (Lm * Lm * Lm);
      const kl = [
        [ea, 0, 0, -ea, 0, 0],
        [0, 12 * ei, 6 * ei * Lm, 0, -12 * ei, 6 * ei * Lm],
        [0, 6 * ei * Lm, 4 * ei * Lm * Lm, 0, -6 * ei * Lm, 2 * ei * Lm * Lm],
        [-ea, 0, 0, ea, 0, 0],
        [0, -12 * ei, -6 * ei * Lm, 0, 12 * ei, -6 * ei * Lm],
        [0, 6 * ei * Lm, 2 * ei * Lm * Lm, 0, -6 * ei * Lm, 4 * ei * Lm * Lm]
      ];
      // 6x6 rotation T
      const T = [
        [c, s, 0, 0, 0, 0], [-s, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0],
        [0, 0, 0, c, s, 0], [0, 0, 0, -s, c, 0], [0, 0, 0, 0, 0, 1]
      ];
      // kg = T^T * kl * T
      const tmp = zerosMat(6);
      for (let r = 0; r < 6; r++) for (let col = 0; col < 6; col++) {
        let sum = 0; for (let k = 0; k < 6; k++) sum += kl[r][k] * T[k][col];
        tmp[r][col] = sum;
      }
      const kg = zerosMat(6);
      for (let r = 0; r < 6; r++) for (let col = 0; col < 6; col++) {
        let sum = 0; for (let k = 0; k < 6; k++) sum += T[k][r] * tmp[k][col];
        kg[r][col] = sum;
      }
      const dofs = [3 * m.i, 3 * m.i + 1, 3 * m.i + 2, 3 * m.j, 3 * m.j + 1, 3 * m.j + 2];
      for (let r = 0; r < 6; r++) for (let col = 0; col < 6; col++) K[dofs[r]][dofs[col]] += kg[r][col];
      elemMats.push({ id: m.id, name: m.name, Lm, c, s, kl, T, mat: kg, dofs });
    });

    // Wind sway at N2 (ux) + consistent roof UDL on Girder N2-N3
    F[3] += Fh;
    F[4] += (q * L) / 2;
    F[5] += (q * L * L) / 12;
    F[7] += (q * L) / 2;
    F[8] -= (q * L * L) / 12;

    const fixed = { 0: 0, 1: 0, 9: 0, 10: 0 };
    if (fixBase) { fixed[2] = 0; fixed[11] = 0; }

    const sol = Base.solveConstrained(K, F, fixed);

    // Recover local member end forces f_loc = kl * T * u_e
    const memberResults = elemMats.map((em, idx) => {
      const ue = em.dofs.map(d => sol.u[d]);
      const ul = new Float64Array(6);
      for (let r = 0; r < 6; r++) {
        let s = 0; for (let k = 0; k < 6; k++) s += em.T[r][k] * ue[k];
        ul[r] = s;
      }
      const fl = new Float64Array(6);
      for (let r = 0; r < 6; r++) {
        let s = 0; for (let k = 0; k < 6; k++) s += em.kl[r][k] * ul[k];
        fl[r] = s;
      }
      if (idx === 1) { // subtract fixed-end forces on roof girder
        fl[1] -= (q * L) / 2; fl[2] -= (q * L * L) / 12;
        fl[4] -= (q * L) / 2; fl[5] += (q * L * L) / 12;
      }
      const axialKN = -fl[0] / 1e3; // compression negative
      const maxMomentKNm = Math.max(Math.abs(fl[2]), Math.abs(fl[5])) / 1e3;
      return { id: em.id, name: em.name, L: em.Lm, axialKN, mStartKNm: fl[2] / 1e3, mEndKNm: fl[5] / 1e3, maxMomentKNm, ul };
    });

    const swayMm = Math.max(Math.abs(sol.u[3]), Math.abs(sol.u[6])) * 1000;
    const peakMoment = Math.max(...memberResults.map(m => m.maxMomentKNm));
    const maxAxial = Math.max(...memberResults.map(m => Math.abs(m.axialKN)));

    return {
      nodes, members, ndof, L, H, K, F, fixed, elemMats,
      u: sol.u, R: sol.R, singular: sol.singular,
      memberResults, swayMm, peakMoment, maxAxial
    };
  }

  return { solveSolid3D, solveFrame2D };
})();
