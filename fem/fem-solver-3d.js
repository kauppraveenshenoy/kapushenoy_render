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

  /* Compute 24x24 HEX8 element stiffness matrix [ke] & centroid [B0], [DB0] */
  function hex8Stiffness(coords, D) {
    const ke = zerosMat(24);
    let vol = 0;
    let minDetJ = Infinity;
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
      if (!invJ) {
        minDetJ = 0;
        continue;
      }
      if (invJ.det < minDetJ) minDetJ = invJ.det;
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
    return { ke, B0, DB0, vol, minDetJ: minDetJ === Infinity ? 0 : minDetJ };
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

  /* Exact 3D Principal Stresses (sigma_1 >= sigma_2 >= sigma_3) from 6-component Cauchy tensor */
  function principalStresses3D(sx, sy, sz, txy, tyz, tzx) {
    const I1 = sx + sy + sz;
    const mean = I1 / 3;
    const dx = sx - mean, dy = sy - mean, dz = sz - mean;
    const J2 = 0.5 * (dx * dx + dy * dy + dz * dz) + txy * txy + tyz * tyz + tzx * tzx;
    if (J2 < 1e-12) return { s1: mean, s2: mean, s3: mean };
    const J3 = dx * (dy * dz - tyz * tyz) - txy * (txy * dz - tyz * tzx) + tzx * (txy * tyz - dy * tzx);
    const p = Math.sqrt(J2 / 3);
    const arg = Math.max(-1, Math.min(1, (J3 / 2) / Math.pow(J2 / 3, 1.5)));
    const theta = Math.acos(arg) / 3;
    const s1 = mean + 2 * p * Math.cos(theta);
    const s2 = mean + 2 * p * Math.cos(theta - (2 * Math.PI) / 3);
    const s3 = mean + 2 * p * Math.cos(theta + (2 * Math.PI) / 3);
    const arr = [s1, s2, s3].sort((a, b) => b - a);
    return { s1: arr[0], s2: arr[1], s3: arr[2] };
  }

  /* 4-Node Linear Tetrahedron (TET4) Exact 12x12 Stiffness & 6x12 [DB] */
  function tet4Stiffness(coords, D) {
    const [p0, p1, p2, p3] = coords;
    const J = [
      [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]],
      [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]],
      [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]]
    ];
    const invJ = inv3x3(J);
    if (!invJ) return { ke: zerosMat(12), B: zerosMat(6, 12), DB: zerosMat(6, 12), vol: 0, detJ: 0 };
    const vol = Math.abs(invJ.det) / 6;
    // Shape function gradients in physical space:
    // N1, N2, N3 correspond to rows of J^-1; N0 = 1 - N1 - N2 - N3
    const inv = invJ.inv;
    const g1 = [inv[0][0], inv[1][0], inv[2][0]];
    const g2 = [inv[0][1], inv[1][1], inv[2][1]];
    const g3 = [inv[0][2], inv[1][2], inv[2][2]];
    const g0 = [-(g1[0] + g2[0] + g3[0]), -(g1[1] + g2[1] + g3[1]), -(g1[2] + g2[2] + g3[2])];
    const grads = [g0, g1, g2, g3];

    const B = zerosMat(6, 12);
    for (let k = 0; k < 4; k++) {
      const [dNx, dNy, dNz] = grads[k];
      const col = 3 * k;
      B[0][col] = dNx;
      B[1][col + 1] = dNy;
      B[2][col + 2] = dNz;
      B[3][col] = dNy;     B[3][col + 1] = dNx;
      B[4][col + 1] = dNz; B[4][col + 2] = dNy;
      B[5][col] = dNz;     B[5][col + 2] = dNx;
    }

    const DB = zerosMat(6, 12);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 12; c++) {
        let sum = 0;
        for (let m = 0; m < 6; m++) if (D[r][m] !== 0 && B[m][c] !== 0) sum += D[r][m] * B[m][c];
        DB[r][c] = sum;
      }
    }

    const ke = zerosMat(12);
    for (let r = 0; r < 12; r++) {
      for (let c = r; c < 12; c++) {
        let sum = 0;
        for (let m = 0; m < 6; m++) if (B[m][r] !== 0 && DB[m][c] !== 0) sum += B[m][r] * DB[m][c];
        const v = vol * sum;
        ke[r][c] = v;
        ke[c][r] = v;
      }
    }
    return { ke, B, DB, vol, detJ: Math.abs(invJ.det) };
  }

  /* Conforming 5-Tet Subdivision Patterns (Parity-Alternating so Shared Diagonals Match!) */
  const TET_EVEN = [
    [0, 1, 2, 5], [0, 2, 3, 7], [0, 5, 7, 4], [2, 5, 7, 6], [0, 2, 5, 7]
  ];
  const TET_ODD = [
    [1, 2, 3, 6], [1, 3, 0, 4], [1, 6, 4, 5], [3, 6, 4, 7], [1, 3, 6, 4]
  ];
  const TET_FACES = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]];

  const FACE_DIRS = [
    { dir: '-z', local: [0, 3, 2, 1], normal: [0, 0, -1], d: [0, 0, -1] },
    { dir: '+z', local: [4, 5, 6, 7], normal: [0, 0,  1], d: [0, 0,  1] },
    { dir: '-y', local: [0, 1, 5, 4], normal: [0, -1, 0], d: [0, -1, 0] },
    { dir: '+y', local: [3, 7, 6, 2], normal: [0,  1, 0], d: [0,  1, 0] },
    { dir: '-x', local: [0, 4, 7, 3], normal: [-1, 0, 0], d: [-1, 0, 0] },
    { dir: '+x', local: [1, 2, 6, 5], normal: [ 1, 0, 0], d: [ 1, 0, 0] }
  ];

  /* Build General 3D Mesh (HEX8 or Conforming 5-TET4) from Active Voxels with Optional Spanwise Grading */
  function buildCustomMesh3D(opts) {
    const { voxels, nx, ny, nz, L, H, W, elemType } = opts;
    const biasX = Math.max(0.55, Math.min(2.2, opts.biasX || 1.0));
    const xCoord = (ix) => Math.pow(ix / nx, biasX) * L;
    const dxMin = Math.min(xCoord(1) - xCoord(0), xCoord(nx) - xCoord(nx - 1));
    const dxMax = Math.max(xCoord(1) - xCoord(0), xCoord(nx) - xCoord(nx - 1));
    const dx = L / nx, dy = H / ny, dz = W / nz;
    const nodes = [];
    const nodeGrid = {};
    const voxSet = new Set(voxels.map(v => `${v.ix},${v.iy},${v.iz}`));

    const getNode = (ix, iy, iz) => {
      const key = `${ix},${iy},${iz}`;
      if (key in nodeGrid) return nodeGrid[key];
      const id = nodes.length;
      nodes.push({
        id, ix, iy, iz,
        x: xCoord(ix),
        y: ((iy / ny) - 0.5) * H,
        z: ((iz / nz) - 0.5) * W,
        fixX: false, fixY: false, fixZ: false,
        fx: 0, fy: 0, fz: 0
      });
      nodeGrid[key] = id;
      return id;
    };

    const hexes = [];
    const elements = [];
    const voxelFaces = []; // Exterior quad faces of the 3D solid (used for interactive face selection & BCs)

    voxels.forEach((v, vi) => {
      const { ix, iy, iz } = v;
      const n0 = getNode(ix, iy, iz);
      const n1 = getNode(ix + 1, iy, iz);
      const n2 = getNode(ix + 1, iy + 1, iz);
      const n3 = getNode(ix, iy + 1, iz);
      const n4 = getNode(ix, iy, iz + 1);
      const n5 = getNode(ix + 1, iy, iz + 1);
      const n6 = getNode(ix + 1, iy + 1, iz + 1);
      const n7 = getNode(ix, iy + 1, iz + 1);
      const hex = [n0, n1, n2, n3, n4, n5, n6, n7];
      hexes.push({ hex, ix, iy, iz, vi });

      const cx = 0.5 * (xCoord(ix) + xCoord(ix + 1));
      const cy = (((iy + 0.5) / ny) - 0.5) * H;
      const cz = (((iz + 0.5) / nz) - 0.5) * W;

      if (elemType === 'tet4') {
        const pat = ((ix + iy + iz) & 1) === 0 ? TET_EVEN : TET_ODD;
        pat.forEach(tLoc => {
          const tn = tLoc.map(k => hex[k]);
          const tcx = (nodes[tn[0]].x + nodes[tn[1]].x + nodes[tn[2]].x + nodes[tn[3]].x) * 0.25;
          const tcy = (nodes[tn[0]].y + nodes[tn[1]].y + nodes[tn[2]].y + nodes[tn[3]].y) * 0.25;
          const tcz = (nodes[tn[0]].z + nodes[tn[1]].z + nodes[tn[2]].z + nodes[tn[3]].z) * 0.25;
          elements.push({ type: 'tet4', nodes: tn, ix, iy, iz, vi, cx: tcx, cy: tcy, cz: tcz });
        });
      } else {
        elements.push({ type: 'hex8', nodes: hex, ix, iy, iz, vi, cx, cy, cz });
      }

      // Track exterior voxel faces for CAD sculpting + Face BC painting
      const vDx = Math.max(1e-6, xCoord(ix + 1) - xCoord(ix));
      FACE_DIRS.forEach(fd => {
        const nbKey = `${ix + fd.d[0]},${iy + fd.d[1]},${iz + fd.d[2]}`;
        if (!voxSet.has(nbKey)) {
          const area = fd.dir.includes('x') ? dy * dz : (fd.dir.includes('y') ? vDx * dz : vDx * dy);
          const fNodes = fd.local.map(k => hex[k]);
          voxelFaces.push({
            faceKey: `${ix},${iy},${iz},${fd.dir}`,
            ix, iy, iz, vi, dir: fd.dir, normal: fd.normal, area, nodes: fNodes
          });
        }
      });
    });

    // Build renderable exterior surface faces (quads for HEX8, triangles for TET4)
    const surfFaces = [];
    if (elemType === 'tet4') {
      const fMap = new Map();
      elements.forEach((el, ei) => {
        TET_FACES.forEach(tf => {
          const tri = tf.map(k => el.nodes[k]);
          const key = tri.slice().sort((a, b) => a - b).join(',');
          if (fMap.has(key)) fMap.delete(key);
          else fMap.set(key, { nodes: tri, elemIdx: ei, ix: el.ix, iy: el.iy, iz: el.iz, cx: el.cx, cy: el.cy, cz: el.cz });
        });
      });
      fMap.forEach(val => surfFaces.push(val));
    } else {
      voxelFaces.forEach(vf => {
        surfFaces.push({
          nodes: vf.nodes, elemIdx: vf.vi, faceKey: vf.faceKey,
          ix: vf.ix, iy: vf.iy, iz: vf.iz, dir: vf.dir, normal: vf.normal, area: vf.area,
          cx: elements[vf.vi].cx, cy: elements[vf.vi].cy, cz: elements[vf.vi].cz
        });
      });
    }

    const maxEdge = Math.max(dxMax, dy, dz), minEdge = Math.max(1e-9, Math.min(dxMin, dy, dz));
    const maxAspectRatio = maxEdge / minEdge;

    return {
      nodes, hexes, elements, voxelFaces, surfFaces,
      nx, ny, nz, L, H, W, dx, dy, dz, dxMin, dxMax, biasX, elemType: elemType || 'hex8',
      maxAspectRatio
    };
  }

  /* Full Interactive 3D FEA Workbench Solver (HEX8 & TET4 + Custom Face BCs, Pressures, Torques & Gravity) */
  function solveCustomSolid3D(opts) {
    const t0 = performance.now();
    const mat = opts.mat || Base.MATERIALS.al6061;
    const mesh = opts.mesh || buildCustomMesh3D(opts);
    const { nodes, elements, voxelFaces, surfFaces, elemType } = mesh;
    const nNodes = nodes.length;
    const ndof = 3 * nNodes;

    // Reset nodal loads & constraints cleanly before applying user BCs
    for (let i = 0; i < nNodes; i++) {
      nodes[i].fixX = false; nodes[i].fixY = false; nodes[i].fixZ = false;
      nodes[i].fx = 0; nodes[i].fy = 0; nodes[i].fz = 0;
    }

    const faceMap = {};
    voxelFaces.forEach(vf => { faceMap[vf.faceKey] = vf; });

    // Apply user Face BCs & Loads: opts.faceBCs = { [faceKey]: { fix, rollerX, rollerY, rollerZ, force, pressure, torque } }
    const faceBCs = opts.faceBCs || {};
    const torqueNodes = new Set();
    let totalTorqueNm = 0;
    let torqueFaceCount = 0;

    Object.keys(faceBCs).forEach(fk => {
      const vf = faceMap[fk];
      const bc = faceBCs[fk];
      if (!vf || !bc) return;
      if (bc.fix) vf.nodes.forEach(ni => { nodes[ni].fixX = nodes[ni].fixY = nodes[ni].fixZ = true; });
      if (bc.rollerX) vf.nodes.forEach(ni => { nodes[ni].fixX = true; });
      if (bc.rollerY) vf.nodes.forEach(ni => { nodes[ni].fixY = true; });
      if (bc.rollerZ) vf.nodes.forEach(ni => { nodes[ni].fixZ = true; });
      if (bc.force) {
        const fx = (bc.force.fx || 0) * 1000 / 4;
        const fy = (bc.force.fy || 0) * 1000 / 4;
        const fz = (bc.force.fz || 0) * 1000 / 4;
        vf.nodes.forEach(ni => { nodes[ni].fx += fx; nodes[ni].fy += fy; nodes[ni].fz += fz; });
      }
      if (bc.pressure && Math.abs(bc.pressure) > 1e-6) {
        // Positive pressure pushes inward (-normal)
        const fMag = (bc.pressure * 1e6 * vf.area) / 4;
        vf.nodes.forEach(ni => {
          nodes[ni].fx -= vf.normal[0] * fMag;
          nodes[ni].fy -= vf.normal[1] * fMag;
          nodes[ni].fz -= vf.normal[2] * fMag;
        });
      }
      if (bc.torque && Math.abs(bc.torque) > 1e-6) {
        vf.nodes.forEach(ni => torqueNodes.add(ni));
        totalTorqueNm += bc.torque * 1000;
        torqueFaceCount++;
      }
    });

    if (torqueNodes.size > 0 && Math.abs(totalTorqueNm) > 1e-6) {
      const tArr = Array.from(torqueNodes);
      const meanT = totalTorqueNm / Math.max(1, torqueFaceCount); // user sets total torque per group
      let cy = 0, cz = 0;
      tArr.forEach(ni => { cy += nodes[ni].y; cz += nodes[ni].z; });
      cy /= tArr.length; cz /= tArr.length;
      let sumR2 = 0;
      tArr.forEach(ni => {
        const ry = nodes[ni].y - cy, rz = nodes[ni].z - cz;
        sumR2 += ry * ry + rz * rz;
      });
      if (sumR2 > 1e-12) {
        const kT = meanT / sumR2;
        tArr.forEach(ni => {
          const ry = nodes[ni].y - cy, rz = nodes[ni].z - cz;
          nodes[ni].fy -= kT * rz;
          nodes[ni].fz += kT * ry;
        });
      }
    }

    const D = buildD3D(mat.E, mat.nu);
    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const elemMeta = [];
    const elemVolumes = new Array(elements.length);
    let totalVol = 0, minDetJ = Infinity, sampleKe = null;
    const gravityG = opts.gravityG || 0;
    const gaussCount = elemType === 'tet4' ? 1 : 8;

    for (let e = 0; e < elements.length; e++) {
      const el = elements[e];
      const coords = el.nodes.map(ni => [nodes[ni].x, nodes[ni].y, nodes[ni].z]);
      let ke, B0, DB0, vol, detJ;
      if (elemType === 'tet4') {
        const r = tet4Stiffness(coords, D);
        ke = r.ke; B0 = r.B; DB0 = r.DB; vol = r.vol; detJ = r.detJ;
      } else {
        const r = hex8Stiffness(coords, D);
        ke = r.ke; B0 = r.B0; DB0 = r.DB0; vol = r.vol; detJ = r.minDetJ;
      }
      if (e === 0) sampleKe = ke;
      totalVol += vol;
      elemVolumes[e] = vol;
      if (detJ < minDetJ) minDetJ = detJ;

      const nCorner = el.nodes.length;
      const dofs = [];
      for (let k = 0; k < nCorner; k++) {
        dofs.push(3 * el.nodes[k], 3 * el.nodes[k] + 1, 3 * el.nodes[k] + 2);
      }
      const mDim = 3 * nCorner;
      for (let r = 0; r < mDim; r++) {
        const gr = dofs[r], Kr = K[gr], ker = ke[r];
        for (let c = 0; c < mDim; c++) Kr[dofs[c]] += ker[c];
      }

      // Consistent gravity body force (-Y)
      if (Math.abs(gravityG) > 1e-6) {
        const fGravEach = -(mat.rho * vol * 9.81 * gravityG) / nCorner;
        for (let k = 0; k < nCorner; k++) nodes[el.nodes[k]].fy += fGravEach;
      }

      elemMeta.push({ id: e + 1, nodes: el.nodes, B0, DB0, vol, cx: el.cx, cy: el.cy, cz: el.cz });
    }
    if (minDetJ === Infinity) minDetJ = 0;

    const fixed = {};
    let sumFx = 0, sumFy = 0, sumFz = 0;
    for (let i = 0; i < nNodes; i++) {
      F[3 * i] = nodes[i].fx;
      F[3 * i + 1] = nodes[i].fy;
      F[3 * i + 2] = nodes[i].fz;
      sumFx += nodes[i].fx; sumFy += nodes[i].fy; sumFz += nodes[i].fz;
      if (nodes[i].fixX) fixed[3 * i] = 0;
      if (nodes[i].fixY) fixed[3 * i + 1] = 0;
      if (nodes[i].fixZ) fixed[3 * i + 2] = 0;
    }

    const sol = Base.solveConstrained(K, F, fixed);
    if (sol.singular) {
      const solveTimeMs = performance.now() - t0;
      return {
        singular: true, mesh, mat, D, elemType, nNodes, nElem: elements.length, ndof,
        totalVol, massKg: totalVol * mat.rho, minDetJ, gaussCount,
        elemVolumes, elemStrains: [], strainEnergyJ: 0, eqResidualN: 0,
        maxElemIdx: 0, minElemIdx: 0,
        solveMs: solveTimeMs, solveTimeMs
      };
    }

    // Equilibrium reaction check & Total Elastic Strain Energy U = 0.5 * u^T * F
    let sumRx = 0, sumRy = 0, sumRz = 0;
    for (let i = 0; i < nNodes; i++) {
      sumRx += sol.R[3 * i];
      sumRy += sol.R[3 * i + 1];
      sumRz += sol.R[3 * i + 2];
    }
    const eqResidualN = Math.hypot(sumFx + sumRx, sumFy + sumRy, sumFz + sumRz);

    let uDotF = 0;
    for (let i = 0; i < ndof; i++) uDotF += sol.u[i] * F[i];
    const strainEnergyJ = Math.max(0, 0.5 * uDotF);

    const SyMPa = mat.Sy / 1e6;
    const nVM = new Float64Array(nNodes);
    const nSxx = new Float64Array(nNodes);
    const nSyy = new Float64Array(nNodes);
    const nSzz = new Float64Array(nNodes);
    const nTau = new Float64Array(nNodes);
    const nSig1 = new Float64Array(nNodes);
    const nVol = new Float64Array(nNodes);
    const elemStress = [];
    const elemStrains = [];
    let maxVM = 0, minVM = Infinity, maxSxx = 0, maxSyy = 0, maxSzz = 0, maxTau = 0, maxSig1 = -1e9, minSig1 = 1e9;
    let maxElemIdx = 0, minElemIdx = 0;

    for (let e = 0; e < elemMeta.length; e++) {
      const em = elemMeta[e];
      const nC = em.nodes.length;
      const ue = new Float64Array(3 * nC);
      for (let k = 0; k < nC; k++) {
        ue[3 * k] = sol.u[3 * em.nodes[k]];
        ue[3 * k + 1] = sol.u[3 * em.nodes[k] + 1];
        ue[3 * k + 2] = sol.u[3 * em.nodes[k] + 2];
      }
      const eps = new Float64Array(6);
      const sig = new Float64Array(6);
      for (let r = 0; r < 6; r++) {
        let sumE = 0, sumS = 0;
        for (let c = 0; c < 3 * nC; c++) {
          sumE += em.B0[r][c] * ue[c];
          sumS += em.DB0[r][c] * ue[c];
        }
        eps[r] = sumE;
        sig[r] = sumS / 1e6; // MPa
      }
      const strainVec = [eps[0], eps[1], eps[2], eps[3], eps[4], eps[5]];
      elemStrains.push(strainVec);

      const [sx, sy, sz, txy, tyz, tzx] = sig;
      const vm = Math.sqrt(Math.max(0, 0.5 * ((sx - sy) ** 2 + (sy - sz) ** 2 + (sz - sx) ** 2) + 3 * (txy * txy + tyz * tyz + tzx * tzx)));
      const tauMag = Math.hypot(txy, tyz, tzx);
      const pr = principalStresses3D(sx, sy, sz, txy, tyz, tzx);
      const fos = vm > 1e-3 ? Math.min(99, SyMPa / vm) : 99;

      if (vm > maxVM) { maxVM = vm; maxElemIdx = e; }
      if (vm < minVM) { minVM = vm; minElemIdx = e; }
      if (Math.abs(sx) > maxSxx) maxSxx = Math.abs(sx);
      if (Math.abs(sy) > maxSyy) maxSyy = Math.abs(sy);
      if (Math.abs(sz) > maxSzz) maxSzz = Math.abs(sz);
      if (tauMag > maxTau) maxTau = tauMag;
      if (pr.s1 > maxSig1) maxSig1 = pr.s1;
      if (pr.s1 < minSig1) minSig1 = pr.s1;

      elemStress.push({
        id: em.id, sx, sy, sz, txy, tyz, tzx, vm, tauMag,
        sig1: pr.s1, sig3: pr.s3, fos, cx: em.cx, cy: em.cy, cz: em.cz,
        vol: em.vol, strain: strainVec
      });
      em.nodes.forEach(ni => {
        nVM[ni] += vm * em.vol;
        nSxx[ni] += sx * em.vol;
        nSyy[ni] += sy * em.vol;
        nSzz[ni] += sz * em.vol;
        nTau[ni] += tauMag * em.vol;
        nSig1[ni] += pr.s1 * em.vol;
        nVol[ni] += em.vol;
      });
    }
    if (minVM === Infinity) minVM = 0;

    const nodalDispMm = new Array(nNodes);
    const nodalUyMm = new Array(nNodes);
    const nodalFoS = new Array(nNodes);
    let maxDispMm = 0, maxAbsUyMm = 0, maxDispNode = 0;

    for (let i = 0; i < nNodes; i++) {
      if (nVol[i] > 0) {
        nVM[i] /= nVol[i]; nSxx[i] /= nVol[i]; nSyy[i] /= nVol[i];
        nSzz[i] /= nVol[i]; nTau[i] /= nVol[i]; nSig1[i] /= nVol[i];
      }
      const d = Math.hypot(sol.u[3 * i], sol.u[3 * i + 1], sol.u[3 * i + 2]) * 1000;
      const uy = sol.u[3 * i + 1] * 1000;
      nodalDispMm[i] = d;
      nodalUyMm[i] = uy;
      nodalFoS[i] = nVM[i] > 1e-3 ? Math.min(12, SyMPa / nVM[i]) : 12;
      if (d > maxDispMm) { maxDispMm = d; maxDispNode = i; }
      if (Math.abs(uy) > maxAbsUyMm) maxAbsUyMm = Math.abs(uy);
    }

    const minFoS = maxVM > 1e-3 ? Math.min(99, SyMPa / maxVM) : 99;
    const massKg = totalVol * mat.rho;
    const solveTimeMs = performance.now() - t0;

    return {
      singular: false,
      solveMs: solveTimeMs,
      solveTimeMs,
      gaussCount,
      strainEnergyJ,
      eqResidualN,
      mat, D, mesh, nodes, elements, voxelFaces, surfFaces, elemType,
      nNodes, nElem: elements.length, ndof,
      K, F, fixed, u: sol.u, R: sol.R, sampleKe,
      elemStress, elemVolumes, elemStrains,
      nodalVM: Array.from(nVM), nodalSxx: Array.from(nSxx), nodalSyy: Array.from(nSyy),
      nodalSzz: Array.from(nSzz), nodalTau: Array.from(nTau), nodalSig1: Array.from(nSig1),
      nodalDispMm, nodalUyMm, nodalFoS,
      maxVM, minVM, maxSxx, maxSyy, maxSzz, maxTau, maxSig1, minSig1,
      maxDispMm, maxAbsUyMm, minFoS, massKg, totalVol, minDetJ,
      maxElemIdx, minElemIdx, maxDispNode,
      sumApplied: [sumFx, sumFy, sumFz],
      sumReactions: [sumRx, sumRy, sumRz]
    };
  }

  return { solveSolid3D, solveFrame2D, buildD3D, buildCustomMesh3D, solveCustomSolid3D, GAUSS_PTS, HEX_SIGNS };
})();
