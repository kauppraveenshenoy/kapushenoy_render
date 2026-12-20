/* ============================================================================
 * kapushenoy.com/fem — Client-Side Finite Element Method (FEM) Solver Engine
 * Real Matrix FEA in Pure JavaScript:
 *  1. Linear Algebra Core (Partial-Pivot Gauss + Cholesky + Cyclic Jacobi Eigen)
 *  2. Level 1: 1D Spring Assembly ([K]{u} = {F})
 *  3. Level 2: 1D Stepped/Tapered Bar (Linear 2-node & Quadratic 3-node + Thermal)
 *  4. Level 3: 2D Pin-Jointed Truss Solver (Arbitrary CAD Geometry & Buckling)
 *  5. Level 4: 2D Euler-Bernoulli Beam (Hermite Cubic + SFD/BMD/Elastica)
 *  6. Level 5: 2D Plane-Stress CST Continuum Mesher & Von Mises Contour Solver
 *  7. Level 6: Structural Modal FEM Eigen-Solver ([K]{phi} = w^2 [M]{phi})
 *  8. Level 7: 2D Steady-State Heat Transfer FEM (Conduction + Convection)
 * ============================================================================ */

window.FEMSolver = (function () {
  'use strict';

  /* ---------- Materials Library ---------- */
  const MATERIALS = {
    steel: { name: 'Structural Steel (A36)', E: 200e9, nu: 0.30, rho: 7850, Sy: 250e6, alpha: 12e-6, k: 50 },
    al6061: { name: 'Aerospace Aluminum 6061-T6', E: 69e9, nu: 0.33, rho: 2700, Sy: 276e6, alpha: 23.6e-6, k: 167 },
    ti64: { name: 'Titanium Ti-6Al-4V', E: 114e9, nu: 0.34, rho: 4430, Sy: 880e6, alpha: 8.6e-6, k: 6.7 },
    cfrp: { name: 'Carbon Composite (Quasi-Iso)', E: 140e9, nu: 0.28, rho: 1600, Sy: 600e6, alpha: 2.0e-6, k: 24 },
    copper: { name: 'Electrolytic Copper', E: 117e9, nu: 0.34, rho: 8960, Sy: 210e6, alpha: 16.5e-6, k: 390 }
  };

  /* ---------- 1. Dense Linear Algebra Core ---------- */
  function zerosMat(n, m) {
    const cols = m === undefined ? n : m;
    const M = new Array(n);
    for (let i = 0; i < n; i++) M[i] = new Float64Array(cols);
    return M;
  }

  function solveLinear(A_in, b_in) {
    const n = b_in.length;
    if (n === 0) return { x: [], singular: false };
    const A = new Array(n);
    const b = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      A[i] = new Float64Array(A_in[i]);
      b[i] = b_in[i];
    }

    for (let k = 0; k < n; k++) {
      // Partial pivoting
      let maxRow = k;
      let maxVal = Math.abs(A[k][k]);
      for (let i = k + 1; i < n; i++) {
        const v = Math.abs(A[i][k]);
        if (v > maxVal) { maxVal = v; maxRow = i; }
      }
      if (maxVal < 1e-13) return { x: new Float64Array(n), singular: true };
      if (maxRow !== k) {
        const tmp = A[k]; A[k] = A[maxRow]; A[maxRow] = tmp;
        const tb = b[k]; b[k] = b[maxRow]; b[maxRow] = tb;
      }
      const pivot = A[k][k];
      const Ak = A[k];
      for (let i = k + 1; i < n; i++) {
        const aik = A[i][k];
        if (Math.abs(aik) < 1e-18) continue;
        const factor = aik / pivot;
        A[i][k] = 0;
        const Ai = A[i];
        for (let j = k + 1; j < n; j++) {
          const akj = Ak[j];
          if (akj !== 0) Ai[j] -= factor * akj;
        }
        b[i] -= factor * b[k];
      }
    }

    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = b[i];
      const Ai = A[i];
      for (let j = i + 1; j < n; j++) sum -= Ai[j] * x[j];
      x[i] = sum / Ai[i];
      if (!isFinite(x[i])) return { x: new Float64Array(n), singular: true };
    }
    return { x: Array.from(x), singular: false };
  }

  /* Constrained FEA solver: partitions free vs fixed DOFs (supports non-zero Dirichlet!) */
  function solveConstrained(K, F, fixedMap) {
    const n = F.length;
    const free = [];
    for (let i = 0; i < n; i++) {
      if (!(i in fixedMap)) free.push(i);
    }
    const nf = free.length;
    const Kff = zerosMat(nf);
    const Ff = new Float64Array(nf);
    for (let r = 0; r < nf; r++) {
      const gi = free[r];
      let rhs = F[gi];
      for (let j = 0; j < n; j++) {
        if (j in fixedMap && fixedMap[j] !== 0) rhs -= K[gi][j] * fixedMap[j];
      }
      Ff[r] = rhs;
      for (let c = 0; c < nf; c++) {
        Kff[r][c] = K[gi][free[c]];
      }
    }

    const sol = solveLinear(Kff, Ff);
    if (sol.singular) {
      return { u: new Array(n).fill(0), R: new Array(n).fill(0), singular: true, freeCount: nf };
    }

    const u = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      if (i in fixedMap) u[i] = fixedMap[i];
    }
    for (let r = 0; r < nf; r++) u[free[r]] = sol.x[r];

    // Exact support reactions R = K*u - F
    const R = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let ku = 0;
      const Ki = K[i];
      for (let j = 0; j < n; j++) ku += Ki[j] * u[j];
      R[i] = ku - F[i];
    }

    return { u, R, singular: false, freeCount: nf };
  }

  /* Cholesky L*L^T for SPD matrix M */
  function cholesky(M) {
    const n = M.length;
    const L = zerosMat(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = M[i][j];
        for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
        if (i === j) {
          if (sum <= 1e-18) return null;
          L[i][j] = Math.sqrt(sum);
        } else {
          L[i][j] = sum / L[j][j];
        }
      }
    }
    return L;
  }

  /* Invert lower triangular L */
  function invertLower(L) {
    const n = L.length;
    const inv = zerosMat(n);
    for (let i = 0; i < n; i++) {
      inv[i][i] = 1 / L[i][i];
      for (let j = 0; j < i; j++) {
        let s = 0;
        for (let k = j; k < i; k++) s -= L[i][k] * inv[k][j];
        inv[i][j] = s / L[i][i];
      }
    }
    return inv;
  }

  /* Symmetric Jacobi Eigen-Solver (returns sorted ascending { values, vectors }) */
  function jacobiEigen(A_in, maxIter) {
    const n = A_in.length;
    const A = zerosMat(n);
    const V = zerosMat(n);
    for (let i = 0; i < n; i++) {
      V[i][i] = 1;
      for (let j = 0; j < n; j++) A[i][j] = 0.5 * (A_in[i][j] + A_in[j][i]);
    }
    const iters = maxIter || (n * n * 12);
    for (let it = 0; it < iters; it++) {
      let p = 0, q = 1, maxOff = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const v = Math.abs(A[i][j]);
          if (v > maxOff) { maxOff = v; p = i; q = j; }
        }
      }
      if (maxOff < 1e-11) break;
      const app = A[p][p], aqq = A[q][q], apq = A[p][q];
      const tau = (aqq - app) / (2 * apq);
      const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
      const c = 1 / Math.sqrt(1 + t * t);
      const s = t * c;
      A[p][p] = app - t * apq;
      A[q][q] = aqq + t * apq;
      A[p][q] = 0; A[q][p] = 0;
      for (let r = 0; r < n; r++) {
        if (r === p || r === q) continue;
        const arp = A[r][p], arq = A[r][q];
        A[r][p] = A[p][r] = c * arp - s * arq;
        A[r][q] = A[q][r] = s * arp + c * arq;
      }
      for (let r = 0; r < n; r++) {
        const vrp = V[r][p], vrq = V[r][q];
        V[r][p] = c * vrp - s * vrq;
        V[r][q] = s * vrp + c * vrq;
      }
    }
    const pairs = [];
    for (let i = 0; i < n; i++) {
      const vec = new Array(n);
      for (let r = 0; r < n; r++) vec[r] = V[r][i];
      pairs.push({ val: A[i][i], vec });
    }
    pairs.sort((a, b) => a.val - b.val);
    return { values: pairs.map(p => p.val), vectors: pairs.map(p => p.vec) };
  }

  /* ---------- 2. LEVEL 1: 1D SPRING SYSTEM ASSEMBLY ---------- */
  function solveSprings(opts) {
    // kVals: [k1, k2, k3, k4] (N/mm), forces: [F2, F3, F4, F5] (N), fixRight: bool
    const nElem = opts.kVals.length;
    const nNodes = nElem + 1;
    const K = zerosMat(nNodes);
    const F = new Array(nNodes).fill(0);
    const elemMats = [];

    for (let e = 0; e < nElem; e++) {
      const ke = opts.kVals[e]; // N/mm
      const loc = [[ke, -ke], [-ke, ke]];
      elemMats.push({ id: e + 1, nodes: [e + 1, e + 2], k: ke, mat: loc });
      K[e][e] += ke;
      K[e][e + 1] -= ke;
      K[e + 1][e] -= ke;
      K[e + 1][e + 1] += ke;
    }

    for (let i = 1; i < nNodes; i++) {
      F[i] = opts.forces[i - 1] || 0;
    }

    const fixed = { 0: 0 };
    if (opts.fixRight) fixed[nNodes - 1] = 0;

    const sol = solveConstrained(K, F, fixed);
    const elemForces = [];
    let strainEnergy = 0;
    for (let e = 0; e < nElem; e++) {
      const du = sol.u[e + 1] - sol.u[e];
      const fe = opts.kVals[e] * du;
      elemForces.push({ id: e + 1, k: opts.kVals[e], stretch: du, force: fe });
      strainEnergy += 0.5 * opts.kVals[e] * du * du; // N*mm = mJ
    }

    return {
      nNodes, nElem, K, F, fixed, elemMats,
      u: sol.u, R: sol.R, singular: sol.singular,
      elemForces, strainEnergy
    };
  }

  /* ---------- 3. LEVEL 2: 1D STEPPED/TAPERED BAR & SHAPE FUNCTIONS ---------- */
  function solveBar1D(opts) {
    // E (GPa), L (m), A1 (cm^2), A2 (cm^2), P (kN), q (kN/m), dT (°C), alpha (1e-6/°C), nElem, quadratic, fixRight
    const E = opts.E * 1e9;
    const L = opts.L;
    const A1 = opts.A1 * 1e-4;
    const A2 = opts.A2 * 1e-4;
    const P = opts.P * 1e3;
    const q = opts.q * 1e3;
    const dT = opts.dT;
    const alpha = (opts.alpha || 12) * 1e-6;
    const nElem = opts.nElem;
    const quad = !!opts.quadratic;

    const nNodes = quad ? (2 * nElem + 1) : (nElem + 1);
    const coords = new Array(nNodes);
    for (let i = 0; i < nNodes; i++) coords[i] = (L * i) / (nNodes - 1);

    const K = zerosMat(nNodes);
    const F = new Array(nNodes).fill(0);
    const elemMats = [];

    for (let e = 0; e < nElem; e++) {
      const xA = (L * e) / nElem;
      const xB = (L * (e + 1)) / nElem;
      const xm = 0.5 * (xA + xB);
      const Le = xB - xA;
      const Ae = A1 + (A2 - A1) * (xm / L);
      const EA = E * Ae;

      if (!quad) {
        const k = EA / Le;
        const n1 = e, n2 = e + 1;
        const loc = [[k, -k], [-k, k]];
        elemMats.push({ id: e + 1, nodes: [n1 + 1, n2 + 1], Ae, Le, mat: loc });
        K[n1][n1] += k; K[n1][n2] -= k;
        K[n2][n1] -= k; K[n2][n2] += k;
        // Body force q and Thermal load EA*alpha*dT
        const fTh = EA * alpha * dT;
        F[n1] += 0.5 * q * Le - fTh;
        F[n2] += 0.5 * q * Le + fTh;
      } else {
        const c = EA / (3 * Le);
        const n1 = 2 * e, n2 = 2 * e + 1, n3 = 2 * e + 2;
        const idx = [n1, n2, n3];
        const raw = [[7, -8, 1], [-8, 16, -8], [1, -8, 7]];
        const loc = raw.map(row => row.map(v => v * c));
        elemMats.push({ id: e + 1, nodes: [n1 + 1, n2 + 1, n3 + 1], Ae, Le, mat: loc });
        for (let r = 0; r < 3; r++) {
          for (let col = 0; col < 3; col++) K[idx[r]][idx[col]] += loc[r][col];
        }
        const fTh = EA * alpha * dT;
        F[n1] += (q * Le) / 6 - fTh;
        F[n2] += (4 * q * Le) / 6;
        F[n3] += (q * Le) / 6 + fTh;
      }
    }
    F[nNodes - 1] += P;

    const fixed = { 0: 0 };
    if (opts.fixRight) fixed[nNodes - 1] = 0;
    const sol = solveConstrained(K, F, fixed);

    // Compute element stresses (MPa)
    const elemResults = [];
    for (let e = 0; e < nElem; e++) {
      const xA = (L * e) / nElem;
      const xB = (L * (e + 1)) / nElem;
      const Le = xB - xA;
      const xm = 0.5 * (xA + xB);
      const Ae = A1 + (A2 - A1) * (xm / L);
      let strain;
      if (!quad) {
        strain = (sol.u[e + 1] - sol.u[e]) / Le;
      } else {
        // Midpoint strain for quadratic element = (u3 - u1) / Le
        strain = (sol.u[2 * e + 2] - sol.u[2 * e]) / Le;
      }
      const stressPa = E * (strain - alpha * dT);
      elemResults.push({
        id: e + 1, xA, xB, xm, Ae,
        strain, stressMPa: stressPa / 1e6,
        forceKN: (stressPa * Ae) / 1e3
      });
    }

    // High-resolution Exact reference (solved with 64-element fine mesh for exact taper + thermal + body comparison)
    const exactSamples = [];
    const nFine = 48;
    const fineK = zerosMat(nFine + 1);
    const fineF = new Array(nFine + 1).fill(0);
    for (let e = 0; e < nFine; e++) {
      const Le = L / nFine;
      const xm = (e + 0.5) * Le;
      const Ae = A1 + (A2 - A1) * (xm / L);
      const k = (E * Ae) / Le;
      fineK[e][e] += k; fineK[e][e + 1] -= k;
      fineK[e + 1][e] -= k; fineK[e + 1][e + 1] += k;
      const fTh = E * Ae * alpha * dT;
      fineF[e] += 0.5 * q * Le - fTh;
      fineF[e + 1] += 0.5 * q * Le + fTh;
    }
    fineF[nFine] += P;
    const fFixed = { 0: 0 };
    if (opts.fixRight) fFixed[nFine] = 0;
    const fSol = solveConstrained(fineK, fineF, fFixed);
    for (let i = 0; i <= nFine; i++) {
      const x = (L * i) / nFine;
      const eIdx = Math.min(nFine - 1, i);
      const str = (fSol.u[eIdx + 1] - fSol.u[eIdx]) / (L / nFine);
      exactSamples.push({ x, uMm: fSol.u[i] * 1000, stressMPa: (E * (str - alpha * dT)) / 1e6 });
    }

    const maxU = Math.max(...sol.u.map(v => Math.abs(v))) * 1000;
    const exactMaxU = Math.max(...exactSamples.map(s => Math.abs(s.uMm)));
    const errPct = exactMaxU > 1e-9 ? Math.abs((maxU - exactMaxU) / exactMaxU) * 100 : 0;

    return {
      nNodes, nElem, coords, quad, K, F, fixed, elemMats,
      u: sol.u, R: sol.R, singular: sol.singular,
      elemResults, exactSamples, maxU, exactMaxU, errPct
    };
  }

  /* ---------- 4. LEVEL 3: ARBITRARY 2D TRUSS FEA WORKBENCH ---------- */
  function solveTruss2D(nodes, elements, matKey) {
    const mat = MATERIALS[matKey] || MATERIALS.steel;
    const nNodes = nodes.length;
    const ndof = 2 * nNodes;
    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const fixed = {};

    for (let i = 0; i < nNodes; i++) {
      const nd = nodes[i];
      F[2 * i] = (nd.fx || 0) * 1e3;     // kN -> N
      F[2 * i + 1] = (nd.fy || 0) * 1e3; // kN -> N
      if (nd.fixX) fixed[2 * i] = 0;
      if (nd.fixY) fixed[2 * i + 1] = 0;
    }

    const elemMats = [];
    for (let e = 0; e < elements.length; e++) {
      const el = elements[e];
      const n1 = nodes[el.i], n2 = nodes[el.j];
      if (!n1 || !n2) continue;
      const dx = n2.x - n1.x, dy = n2.y - n1.y;
      const L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      const c = dx / L, s = dy / L;
      const A = (el.A_cm2 || 12) * 1e-4; // cm^2 -> m^2
      const E = mat.E;
      const k = (E * A) / L;
      const ke = [
        [c * c * k, c * s * k, -c * c * k, -c * s * k],
        [c * s * k, s * s * k, -c * s * k, -s * s * k],
        [-c * c * k, -c * s * k, c * c * k, c * s * k],
        [-c * s * k, -s * s * k, c * s * k, s * s * k]
      ];
      const dofs = [2 * el.i, 2 * el.i + 1, 2 * el.j, 2 * el.j + 1];
      elemMats.push({ id: e + 1, nodes: [el.i + 1, el.j + 1], L, c, s, A, mat: ke });
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) K[dofs[r]][dofs[col]] += ke[r][col];
      }
    }

    const sol = solveConstrained(K, F, fixed);
    const elemResults = [];
    let maxStress = 0, totalMass = 0, minFoS = 999;

    for (let e = 0; e < elements.length; e++) {
      const el = elements[e];
      const n1 = nodes[el.i], n2 = nodes[el.j];
      const dx = n2.x - n1.x, dy = n2.y - n1.y;
      const L = Math.hypot(dx, dy);
      const c = dx / L, s = dy / L;
      const A = (el.A_cm2 || 12) * 1e-4;
      const u1x = sol.u[2 * el.i], u1y = sol.u[2 * el.i + 1];
      const u2x = sol.u[2 * el.j], u2y = sol.u[2 * el.j + 1];
      const dL = (u2x - u1x) * c + (u2y - u1y) * s;
      const strain = dL / L;
      const stressPa = mat.E * strain;
      const stressMPa = stressPa / 1e6;
      const forceKN = (stressPa * A) / 1e3;
      // Circular hollow/solid approximate radius of gyration for Euler buckling check (I ≈ A^2 / (2*pi))
      const I_est = (A * A) / (2 * Math.PI);
      const PcrKN = (Math.PI * Math.PI * mat.E * I_est) / (L * L) / 1e3;
      const buckled = forceKN < 0 && Math.abs(forceKN) > PcrKN;
      const fos = Math.abs(stressPa) > 1e3 ? (mat.Sy / Math.abs(stressPa)) : 999;
      if (Math.abs(stressMPa) > maxStress) maxStress = Math.abs(stressMPa);
      if (fos < minFoS) minFoS = fos;
      totalMass += mat.rho * A * L;

      elemResults.push({
        id: e + 1, i: el.i, j: el.j, L, A_cm2: el.A_cm2 || 12,
        strain, stressMPa, forceKN, PcrKN, buckled, fos
      });
    }

    let maxDispMm = 0;
    for (let i = 0; i < nNodes; i++) {
      const d = Math.hypot(sol.u[2 * i], sol.u[2 * i + 1]) * 1000;
      if (d > maxDispMm) maxDispMm = d;
    }

    return {
      mat, nNodes, ndof, K, F, fixed, elemMats,
      u: sol.u, R: sol.R, singular: sol.singular,
      elemResults, maxStress, maxDispMm, minFoS, totalMass
    };
  }

  /* ---------- 5. LEVEL 4: 2D EULER-BERNOULLI BEAM (HERMITE CUBIC) ---------- */
  function solveBeam2D(opts) {
    // L (m), E (GPa), I_cm4 (cm^4), h_mm (mm), P_kN, xP_frac (0..1), q_kNm, nElem, bc ('ss'|'cant'|'fixed'|'prop')
    const L = opts.L;
    const E = opts.E * 1e9;
    const I = opts.I_cm4 * 1e-8; // cm^4 -> m^4
    const EI = E * I;
    const cHalf = (opts.h_mm * 1e-3) / 2;
    const P = -opts.P_kN * 1e3; // downward negative
    const q = -opts.q_kNm * 1e3;
    const nElem = opts.nElem;
    const nNodes = nElem + 1;
    const ndof = 2 * nNodes;
    const Le = L / nElem;

    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const elemMats = [];

    const kScale = EI / (Le * Le * Le);
    const locTemplate = [
      [12, 6 * Le, -12, 6 * Le],
      [6 * Le, 4 * Le * Le, -6 * Le, 2 * Le * Le],
      [-12, -6 * Le, 12, -6 * Le],
      [6 * Le, 2 * Le * Le, -6 * Le, 4 * Le * Le]
    ].map(r => r.map(v => v * kScale));

    for (let e = 0; e < nElem; e++) {
      const dofs = [2 * e, 2 * e + 1, 2 * (e + 1), 2 * (e + 1) + 1];
      elemMats.push({ id: e + 1, nodes: [e + 1, e + 2], Le, mat: locTemplate });
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) K[dofs[r]][dofs[col]] += locTemplate[r][col];
      }
      // Consistent nodal load vector for uniform load q
      F[dofs[0]] += (q * Le) / 2;
      F[dofs[1]] += (q * Le * Le) / 12;
      F[dofs[2]] += (q * Le) / 2;
      F[dofs[3]] -= (q * Le * Le) / 12;
    }

    // Apply point load P at xP = xP_frac * L via exact Hermite shape functions
    const xP = Math.max(0, Math.min(L, opts.xP_frac * L));
    const eP = Math.min(nElem - 1, Math.floor(xP / Le));
    const xi = (xP - eP * Le) / Le; // 0..1
    const N1 = 1 - 3 * xi * xi + 2 * xi * xi * xi;
    const N2 = Le * (xi - 2 * xi * xi + xi * xi * xi);
    const N3 = 3 * xi * xi - 2 * xi * xi * xi;
    const N4 = Le * (-xi * xi + xi * xi * xi);
    F[2 * eP] += P * N1;
    F[2 * eP + 1] += P * N2;
    F[2 * (eP + 1)] += P * N3;
    F[2 * (eP + 1) + 1] += P * N4;

    const fixed = {};
    if (opts.bc === 'cant') {
      fixed[0] = 0; fixed[1] = 0;
    } else if (opts.bc === 'ss') {
      fixed[0] = 0; fixed[2 * nElem] = 0;
    } else if (opts.bc === 'prop') {
      fixed[0] = 0; fixed[1] = 0; fixed[2 * nElem] = 0;
    } else { // fixed-fixed
      fixed[0] = 0; fixed[1] = 0; fixed[2 * nElem] = 0; fixed[2 * nElem + 1] = 0;
    }

    const sol = solveConstrained(K, F, fixed);

    // Sample smooth Hermite elastica, BMD M(x), and SFD V(x)
    const samples = [];
    let maxWmm = 0, maxMkNm = 0, maxVkN = 0;
    const sub = 8;
    for (let e = 0; e < nElem; e++) {
      const w1 = sol.u[2 * e], t1 = sol.u[2 * e + 1];
      const w2 = sol.u[2 * (e + 1)], t2 = sol.u[2 * (e + 1) + 1];
      for (let s = 0; s <= sub; s++) {
        if (e > 0 && s === 0) continue;
        const u = s / sub;
        const x = e * Le + u * Le;
        const h1 = 1 - 3 * u * u + 2 * u * u * u;
        const h2 = Le * (u - 2 * u * u + u * u * u);
        const h3 = 3 * u * u - 2 * u * u * u;
        const h4 = Le * (-u * u + u * u * u);
        const w = h1 * w1 + h2 * t1 + h3 * w2 + h4 * t2;

        // Second derivative w''(x) for Bending Moment M = EI * w''
        const d2h1 = (-6 + 12 * u) / (Le * Le);
        const d2h2 = (-4 + 6 * u) / Le;
        const d2h3 = (6 - 12 * u) / (Le * Le);
        const d2h4 = (-2 + 6 * u) / Le;
        const M_Nm = EI * (d2h1 * w1 + d2h2 * t1 + d2h3 * w2 + d2h4 * t2);

        // Third derivative w'''(x) for Shear Force V = EI * w'''
        const V_N = EI * ((12 / (Le * Le * Le)) * w1 + (6 / (Le * Le)) * t1 - (12 / (Le * Le * Le)) * w2 + (6 / (Le * Le)) * t2);

        const wMm = w * 1000;
        const MkNm = M_Nm / 1e3;
        const VkN = V_N / 1e3;
        if (Math.abs(wMm) > maxWmm) maxWmm = Math.abs(wMm);
        if (Math.abs(MkNm) > maxMkNm) maxMkNm = Math.abs(MkNm);
        if (Math.abs(VkN) > maxVkN) maxVkN = Math.abs(VkN);
        samples.push({ x, wMm, MkNm, VkN });
      }
    }

    const maxStressMPa = ((maxMkNm * 1e3) * cHalf / I) / 1e6;
    return {
      nNodes, nElem, ndof, L, Le, EI, K, F, fixed, elemMats,
      u: sol.u, R: sol.R, singular: sol.singular,
      samples, maxWmm, maxMkNm, maxVkN, maxStressMPa, xP
    };
  }

  /* ---------- 6. LEVEL 5: 2D PLANE STRESS CST MESH GENERATOR & SOLVER ---------- */
  function buildMesh2D(geom, density) {
    // density: 1 (Coarse), 2 (Medium), 3 (Fine)
    const nx = density === 1 ? 6 : (density === 2 ? 10 : 14);
    const ny = density === 1 ? 3 : (density === 2 ? 5 : 7);
    const L = 1.0, H = 0.5;
    const nodes = [];
    const tris = [];
    const gridIdx = {};

    const includeCell = (ix, iy) => {
      const cx = ((ix + 0.5) / nx) * L;
      const cy = ((iy + 0.5) / ny) * H;
      if (geom === 'hole') {
        // Plate with central cutout (hole radius 0.13 m)
        const d = Math.hypot(cx - 0.5 * L, cy - 0.5 * H);
        return d > 0.125;
      }
      if (geom === 'lbracket') {
        // L-shape: remove upper-right quadrant
        return !(cx > 0.42 * L && cy > 0.44 * H);
      }
      return true;
    };

    const getNode = (ix, iy) => {
      const key = ix + ',' + iy;
      if (key in gridIdx) return gridIdx[key];
      let x = (ix / nx) * L;
      let y = (iy / ny) * H;
      if (geom === 'taper') {
        // Tapered aerospace wing bracket
        const halfH = (H / 2) * (1 - 0.52 * (x / L));
        y = H / 2 + ((iy / ny) - 0.5) * 2 * halfH;
      }
      const id = nodes.length;
      nodes.push({ id, x, y, ix, iy, fixX: false, fixY: false, fx: 0, fy: 0 });
      gridIdx[key] = id;
      return id;
    };

    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        if (!includeCell(ix, iy)) continue;
        const n00 = getNode(ix, iy);
        const n10 = getNode(ix + 1, iy);
        const n11 = getNode(ix + 1, iy + 1);
        const n01 = getNode(ix, iy + 1);
        // Split quad along alternating diagonals for cleaner symmetric triangulation
        if ((ix + iy) % 2 === 0) {
          tris.push([n00, n10, n11]);
          tris.push([n00, n11, n01]);
        } else {
          tris.push([n00, n10, n01]);
          tris.push([n10, n11, n01]);
        }
      }
    }

    // Apply boundary conditions & loads per geometry
    if (geom === 'hole') {
      // Uniaxial Tension Plate: left fixed in X (center node fixed in Y too), right pulled in +X
      const leftNodes = nodes.filter(n => n.ix === 0);
      const rightNodes = nodes.filter(n => n.ix === nx);
      leftNodes.forEach(n => { n.fixX = true; });
      const midLeft = leftNodes[Math.floor(leftNodes.length / 2)];
      if (midLeft) midLeft.fixY = true;
      rightNodes.forEach(n => { n.loadSide = 'rightX'; });
    } else if (geom === 'lbracket') {
      // Top edge fixed, right tip pushed down
      nodes.filter(n => n.iy === ny).forEach(n => { n.fixX = true; n.fixY = true; });
      nodes.filter(n => n.ix === nx).forEach(n => { n.loadSide = 'tipY'; });
    } else {
      // Cantilever Deep Beam or Tapered Bracket: left edge clamped, right edge shear down
      nodes.filter(n => n.ix === 0).forEach(n => { n.fixX = true; n.fixY = true; });
      nodes.filter(n => n.ix === nx).forEach(n => { n.loadSide = 'tipY'; });
    }

    return { nodes, tris, L, H, nx, ny };
  }

  function solvePlaneStress2D(opts) {
    // geom ('cantilever'|'hole'|'taper'|'lbracket'), density (1..3), E (GPa), nu, t_mm, load_kN
    const mesh = buildMesh2D(opts.geom, opts.density);
    const { nodes, tris } = mesh;
    const E = opts.E * 1e9;
    const nu = opts.nu;
    const t = opts.t_mm * 1e-3;
    const totalLoadN = opts.load_kN * 1e3;

    // Distribute load across loaded edge nodes
    const loadNodes = nodes.filter(n => n.loadSide);
    const perNode = loadNodes.length ? totalLoadN / loadNodes.length : 0;
    loadNodes.forEach(n => {
      if (n.loadSide === 'rightX') n.fx = perNode;
      else n.fy = -perNode;
    });

    const nNodes = nodes.length;
    const ndof = 2 * nNodes;
    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const fixed = {};

    for (let i = 0; i < nNodes; i++) {
      F[2 * i] = nodes[i].fx;
      F[2 * i + 1] = nodes[i].fy;
      if (nodes[i].fixX) fixed[2 * i] = 0;
      if (nodes[i].fixY) fixed[2 * i + 1] = 0;
    }

    // Plane stress constitutive [D]
    const dCoef = E / (1 - nu * nu);
    const D = [
      [dCoef, dCoef * nu, 0],
      [dCoef * nu, dCoef, 0],
      [0, 0, dCoef * (1 - nu) / 2]
    ];

    const triMeta = [];
    for (let e = 0; e < tris.length; e++) {
      const [i, j, m] = tris[e];
      const xi = nodes[i].x, yi = nodes[i].y;
      const xj = nodes[j].x, yj = nodes[j].y;
      const xm = nodes[m].x, ym = nodes[m].y;
      const twoA = (xj - xi) * (ym - yi) - (xm - xi) * (yj - yi);
      const area = Math.abs(twoA) / 2;
      if (area < 1e-12) continue;
      const sgn = twoA >= 0 ? 1 : -1;
      const b1 = (yj - ym) * sgn, b2 = (ym - yi) * sgn, b3 = (yi - yj) * sgn;
      const c1 = (xm - xj) * sgn, c2 = (xi - xm) * sgn, c3 = (xj - xi) * sgn;
      const inv2A = 1 / (2 * area);

      const B = [
        [b1 * inv2A, 0, b2 * inv2A, 0, b3 * inv2A, 0],
        [0, c1 * inv2A, 0, c2 * inv2A, 0, c3 * inv2A],
        [c1 * inv2A, b1 * inv2A, c2 * inv2A, b2 * inv2A, c3 * inv2A, b3 * inv2A]
      ];

      // DB = D * B (3x6)
      const DB = [new Float64Array(6), new Float64Array(6), new Float64Array(6)];
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 6; col++) {
          DB[r][col] = D[r][0] * B[0][col] + D[r][1] * B[1][col] + D[r][2] * B[2][col];
        }
      }
      // ke = t * area * B^T * DB (6x6)
      const dofs = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1, 2 * m, 2 * m + 1];
      const ke = zerosMat(6);
      const scale = t * area;
      for (let r = 0; r < 6; r++) {
        for (let col = 0; col < 6; col++) {
          const v = scale * (B[0][r] * DB[0][col] + B[1][r] * DB[1][col] + B[2][r] * DB[2][col]);
          ke[r][col] = v;
          K[dofs[r]][dofs[col]] += v;
        }
      }
      triMeta.push({ id: e + 1, nodes: [i, j, m], area, B, DB, ke });
    }

    const sol = solveConstrained(K, F, fixed);

    // Compute element stresses & area-weighted nodal stress averaging
    const nodalVM = new Float64Array(nNodes);
    const nodalArea = new Float64Array(nNodes);
    const elemStress = [];
    let maxVM = 0, maxSxx = 0, maxDispMm = 0;

    for (let e = 0; e < triMeta.length; e++) {
      const tm = triMeta[e];
      const [i, j, m] = tm.nodes;
      const ue = [
        sol.u[2 * i], sol.u[2 * i + 1],
        sol.u[2 * j], sol.u[2 * j + 1],
        sol.u[2 * m], sol.u[2 * m + 1]
      ];
      let sxx = 0, syy = 0, txy = 0;
      for (let k = 0; k < 6; k++) {
        sxx += tm.DB[0][k] * ue[k];
        syy += tm.DB[1][k] * ue[k];
        txy += tm.DB[2][k] * ue[k];
      }
      sxx /= 1e6; syy /= 1e6; txy /= 1e6; // MPa
      const vm = Math.sqrt(Math.max(0, sxx * sxx - sxx * syy + syy * syy + 3 * txy * txy));
      if (vm > maxVM) maxVM = vm;
      if (Math.abs(sxx) > maxSxx) maxSxx = Math.abs(sxx);
      elemStress.push({ id: tm.id, nodes: tm.nodes, sxx, syy, txy, vm, area: tm.area });
      tm.nodes.forEach(ni => {
        nodalVM[ni] += vm * tm.area;
        nodalArea[ni] += tm.area;
      });
    }

    const nodalDispMm = new Array(nNodes);
    for (let i = 0; i < nNodes; i++) {
      nodalVM[i] = nodalArea[i] > 0 ? nodalVM[i] / nodalArea[i] : 0;
      const d = Math.hypot(sol.u[2 * i], sol.u[2 * i + 1]) * 1000;
      nodalDispMm[i] = d;
      if (d > maxDispMm) maxDispMm = d;
    }

    // Nominal reference stress for Kt estimate on hole plate
    const nomStressMPa = (totalLoadN / (mesh.H * t)) / 1e6;
    const ktEst = nomStressMPa > 1e-6 ? maxVM / nomStressMPa : 1;

    return {
      mesh, nodes, tris, nNodes, nElem: triMeta.length, ndof,
      K, F, fixed, u: sol.u, R: sol.R, singular: sol.singular,
      sampleKe: triMeta[0] ? triMeta[0].ke : null,
      elemStress, nodalVM: Array.from(nodalVM), nodalDispMm,
      maxVM, maxSxx, maxDispMm, nomStressMPa, ktEst
    };
  }

  /* ---------- 7. LEVEL 6: MODAL FEM EIGEN-SOLVER ([K]{phi} = w^2 [M]{phi}) ---------- */
  function solveModalBeam(opts) {
    // L (m), E (GPa), rho (kg/m^3), b_mm, h_mm, nElem (2..10), bc ('cant'|'ss'|'fixed')
    const L = opts.L;
    const E = opts.E * 1e9;
    const rho = opts.rho;
    const b = opts.b_mm * 1e-3;
    const h = opts.h_mm * 1e-3;
    const A = b * h;
    const I = (b * h * h * h) / 12;
    const EI = E * I;
    const nElem = Math.max(2, Math.min(10, opts.nElem));
    const nNodes = nElem + 1;
    const ndof = 2 * nNodes;
    const Le = L / nElem;

    const K = zerosMat(ndof);
    const M = zerosMat(ndof);
    const kS = EI / (Le * Le * Le);
    const mS = (rho * A * Le) / 420;

    const ke = [
      [12, 6 * Le, -12, 6 * Le],
      [6 * Le, 4 * Le * Le, -6 * Le, 2 * Le * Le],
      [-12, -6 * Le, 12, -6 * Le],
      [6 * Le, 2 * Le * Le, -6 * Le, 4 * Le * Le]
    ].map(r => r.map(v => v * kS));

    const me = [
      [156, 22 * Le, 54, -13 * Le],
      [22 * Le, 4 * Le * Le, 13 * Le, -3 * Le * Le],
      [54, 13 * Le, 156, -22 * Le],
      [-13 * Le, -3 * Le * Le, -22 * Le, 4 * Le * Le]
    ].map(r => r.map(v => v * mS));

    for (let e = 0; e < nElem; e++) {
      const dofs = [2 * e, 2 * e + 1, 2 * (e + 1), 2 * (e + 1) + 1];
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          K[dofs[r]][dofs[col]] += ke[r][col];
          M[dofs[r]][dofs[col]] += me[r][col];
        }
      }
    }

    const fixed = {};
    if (opts.bc === 'cant') { fixed[0] = 0; fixed[1] = 0; }
    else if (opts.bc === 'ss') { fixed[0] = 0; fixed[2 * nElem] = 0; }
    else { fixed[0] = 0; fixed[1] = 0; fixed[2 * nElem] = 0; fixed[2 * nElem + 1] = 0; }

    const free = [];
    for (let i = 0; i < ndof; i++) if (!(i in fixed)) free.push(i);
    const nf = free.length;

    const Kff = zerosMat(nf), Mff = zerosMat(nf);
    for (let r = 0; r < nf; r++) {
      for (let c = 0; c < nf; c++) {
        Kff[r][c] = K[free[r]][free[c]];
        Mff[r][c] = M[free[r]][free[c]];
      }
    }

    const Lc = cholesky(Mff);
    if (!Lc) return { singular: true, modes: [] };
    const Linv = invertLower(Lc);

    // Standard symmetric matrix S = Linv * Kff * Linv^T
    const tmp = zerosMat(nf);
    for (let i = 0; i < nf; i++) {
      for (let j = 0; j < nf; j++) {
        let s = 0;
        for (let k = 0; k < nf; k++) s += Linv[i][k] * Kff[k][j];
        tmp[i][j] = s;
      }
    }
    const S = zerosMat(nf);
    for (let i = 0; i < nf; i++) {
      for (let j = 0; j < nf; j++) {
        let s = 0;
        for (let k = 0; k < nf; k++) s += tmp[i][k] * Linv[j][k];
        S[i][j] = s;
      }
    }

    const eig = jacobiEigen(S);

    // Exact analytical beta*L constants for Euler-Bernoulli modes 1..4
    const betaMap = {
      cant: [1.875104, 4.694091, 7.854757, 10.995541],
      ss: [Math.PI, 2 * Math.PI, 3 * Math.PI, 4 * Math.PI],
      fixed: [4.730041, 7.853205, 10.995608, 14.137165]
    };
    const betas = betaMap[opts.bc] || betaMap.cant;

    const modes = [];
    const nShow = Math.min(4, nf);
    for (let m = 0; m < nShow; m++) {
      const lam = Math.max(0, eig.values[m]);
      const omega = Math.sqrt(lam);
      const freqHz = omega / (2 * Math.PI);
      const exactHz = ((betas[m] * betas[m]) / (2 * Math.PI * L * L)) * Math.sqrt(EI / (rho * A));
      const errPct = ((freqHz - exactHz) / exactHz) * 100;

      // Recover full eigenvector phi = Linv^T * y
      const y = eig.vectors[m];
      const phiFull = new Array(ndof).fill(0);
      for (let r = 0; r < nf; r++) {
        let s = 0;
        for (let k = 0; k < nf; k++) s += Linv[k][r] * y[k];
        phiFull[free[r]] = s;
      }
      // Normalize by max transverse deflection
      let maxW = 0;
      for (let i = 0; i < nNodes; i++) maxW = Math.max(maxW, Math.abs(phiFull[2 * i]));
      if (maxW > 1e-12) {
        for (let i = 0; i < ndof; i++) phiFull[i] /= maxW;
      }

      // Smooth Hermite curve of mode shape
      const curve = [];
      for (let e = 0; e < nElem; e++) {
        const w1 = phiFull[2 * e], t1 = phiFull[2 * e + 1];
        const w2 = phiFull[2 * (e + 1)], t2 = phiFull[2 * (e + 1) + 1];
        for (let s = 0; s <= 8; s++) {
          if (e > 0 && s === 0) continue;
          const u = s / 8;
          const x = (e + u) * Le;
          const w = (1 - 3 * u * u + 2 * u * u * u) * w1
            + Le * (u - 2 * u * u + u * u * u) * t1
            + (3 * u * u - 2 * u * u * u) * w2
            + Le * (-u * u + u * u * u) * t2;
          curve.push({ x, w });
        }
      }
      modes.push({ mode: m + 1, freqHz, exactHz, errPct, omega, phiFull, curve });
    }

    return { nNodes, nElem, ndof, L, Le, K, M, ke, me, fixed, singular: false, modes };
  }

  /* ---------- 8. LEVEL 7: 2D STEADY-STATE HEAT TRANSFER FEM ---------- */
  function solveThermal2D(opts) {
    // L (m), H (m), density (1..3), kMat (W/mK), Tbase (°C), hConv (W/m2K), Tinf (°C), qGen (kW/m3)
    const nx = opts.density === 1 ? 6 : (opts.density === 2 ? 10 : 14);
    const ny = opts.density === 1 ? 3 : (opts.density === 2 ? 5 : 7);
    const L = opts.L || 0.25, H = opts.H || 0.12;
    const kMat = opts.kMat;
    const hConv = opts.hConv;
    const Tinf = opts.Tinf;
    const qGen = opts.qGen * 1000; // W/m^3

    const nodes = [];
    const tris = [];
    const idx = (ix, iy) => iy * (nx + 1) + ix;
    for (let iy = 0; iy <= ny; iy++) {
      for (let ix = 0; ix <= nx; ix++) {
        nodes.push({ id: idx(ix, iy), x: (ix / nx) * L, y: (iy / ny) * H, ix, iy });
      }
    }
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const n00 = idx(ix, iy), n10 = idx(ix + 1, iy), n11 = idx(ix + 1, iy + 1), n01 = idx(ix, iy + 1);
        tris.push([n00, n10, n11], [n00, n11, n01]);
      }
    }

    const nNodes = nodes.length;
    const K = zerosMat(nNodes);
    const F = new Array(nNodes).fill(0);
    let sampleKe = null;

    // Assemble conduction stiffness & internal heat generation
    for (let e = 0; e < tris.length; e++) {
      const [i, j, m] = tris[e];
      const xi = nodes[i].x, yi = nodes[i].y;
      const xj = nodes[j].x, yj = nodes[j].y;
      const xm = nodes[m].x, ym = nodes[m].y;
      const area = Math.abs((xj - xi) * (ym - yi) - (xm - xi) * (yj - yi)) / 2;
      const b = [yj - ym, ym - yi, yi - yj];
      const c = [xm - xj, xi - xm, xj - xi];
      const coef = kMat / (4 * area);
      const ns = [i, j, m];
      const ke = zerosMat(3);
      for (let r = 0; r < 3; r++) {
        F[ns[r]] += (qGen * area) / 3;
        for (let col = 0; col < 3; col++) {
          const v = coef * (b[r] * b[col] + c[r] * c[col]);
          ke[r][col] = v;
          K[ns[r]][ns[col]] += v;
        }
      }
      if (e === 0) sampleKe = ke;
    }

    // Add Robin convection edges (top, bottom, right)
    const addConvEdge = (a, b) => {
      const Le = Math.hypot(nodes[b].x - nodes[a].x, nodes[b].y - nodes[a].y);
      const kc = (hConv * Le) / 6;
      K[a][a] += 2 * kc; K[a][b] += kc;
      K[b][a] += kc; K[b][b] += 2 * kc;
      const fc = (hConv * Tinf * Le) / 2;
      F[a] += fc; F[b] += fc;
    };
    for (let ix = 0; ix < nx; ix++) {
      addConvEdge(idx(ix, 0), idx(ix + 1, 0));
      addConvEdge(idx(ix, ny), idx(ix + 1, ny));
    }
    for (let iy = 0; iy < ny; iy++) {
      addConvEdge(idx(nx, iy), idx(nx, iy + 1));
    }

    // Heated left base Dirichlet T = Tbase
    const fixed = {};
    for (let iy = 0; iy <= ny; iy++) fixed[idx(0, iy)] = opts.Tbase;

    const sol = solveConstrained(K, F, fixed);
    const T = sol.u;
    const Tmin = Math.min(...T);
    const Tmax = Math.max(...T);
    const Ttip = T[idx(nx, Math.floor(ny / 2))];

    // Compute element heat flux vectors q = -k * grad(T)
    const elemFlux = [];
    let maxFlux = 0;
    for (let e = 0; e < tris.length; e++) {
      const [i, j, m] = tris[e];
      const xi = nodes[i].x, yi = nodes[i].y;
      const xj = nodes[j].x, yj = nodes[j].y;
      const xm = nodes[m].x, ym = nodes[m].y;
      const twoA = (xj - xi) * (ym - yi) - (xm - xi) * (yj - yi);
      const sgn = twoA >= 0 ? 1 : -1;
      const area = Math.abs(twoA) / 2;
      const b = [(yj - ym) * sgn, (ym - yi) * sgn, (yi - yj) * sgn];
      const c = [(xm - xj) * sgn, (xi - xm) * sgn, (xj - xi) * sgn];
      const dTdx = (b[0] * T[i] + b[1] * T[j] + b[2] * T[m]) / (2 * area);
      const dTdy = (c[0] * T[i] + c[1] * T[j] + c[2] * T[m]) / (2 * area);
      const qx = -kMat * dTdx, qy = -kMat * dTdy;
      const qMag = Math.hypot(qx, qy);
      if (qMag > maxFlux) maxFlux = qMag;
      elemFlux.push({
        cx: (xi + xj + xm) / 3, cy: (yi + yj + ym) / 3,
        qx, qy, qMag, tAvg: (T[i] + T[j] + T[m]) / 3
      });
    }

    // Total heat input at base (sum of positive reactions at Dirichlet base)
    let qBaseW = 0;
    for (let iy = 0; iy <= ny; iy++) qBaseW += sol.R[idx(0, iy)];

    return {
      nodes, tris, L, H, nx, ny, nNodes, nElem: tris.length,
      K, F, fixed, sampleKe, T, Tmin, Tmax, Ttip, elemFlux, maxFlux, qBaseW,
      singular: sol.singular
    };
  }

  /* ---------- 9. ARBITRARY CUSTOM 2D CAD MESH PLANE-STRESS / PLANE-STRAIN SOLVER ---------- */
  function solveCustom2DMesh(mesh, matObj, thicknessMm, opts) {
    // mesh: { nodes: [{x,y,fixX,fixY,fx,fy}] in mm, tris: [[i,j,m], ...] }
    // opts: { analysisMode?: 'plane_stress'|'plane_strain', gravity?: boolean, rho?: number, g?: number }
    const t0 = performance.now();
    const o = opts || {};
    const analysisMode = o.analysisMode === 'plane_strain' ? 'plane_strain' : 'plane_stress';
    const gravityOn = !!o.gravity;
    const rho = Number.isFinite(o.rho) ? o.rho : (matObj.rho || 7850);
    const gAccel = Number.isFinite(o.g) ? o.g : 9.81;

    const nodes = mesh.nodes;
    const tris = mesh.tris;
    const nNodes = nodes.length;
    const ndof = 2 * nNodes;
    const E = matObj.E;
    const nu = Math.min(0.495, Math.max(0.0, matObj.nu));
    const SyMPa = matObj.Sy / 1e6;
    const t = thicknessMm * 1e-3; // m

    if (nNodes < 3 || tris.length < 1) {
      return { singular: true, reason: 'Empty mesh — draw a 2D CAD shape and click Generate Mesh first!' };
    }

    const K = zerosMat(ndof);
    const F = new Array(ndof).fill(0);
    const fixed = {};
    let nFixX = 0, nFixY = 0;
    for (let i = 0; i < nNodes; i++) {
      F[2 * i] = nodes[i].fx || 0;     // N
      F[2 * i + 1] = nodes[i].fy || 0; // N
      if (nodes[i].fixX) { fixed[2 * i] = 0; nFixX++; }
      if (nodes[i].fixY) { fixed[2 * i + 1] = 0; nFixY++; }
    }
    if (nFixX === 0 || nFixY === 0 || (nFixX + nFixY) < 3) {
      return { singular: true, reason: 'Under-constrained CAD part! Place Fixed Support (Ux=Uy=0) on at least one edge (need >= 3 constrained DOFs to prevent rigid-body motion).' };
    }

    let D;
    if (analysisMode === 'plane_strain') {
      // Exact 2D Plane Strain constitutive matrix (epsilon_z = 0)
      const dCoef = E / ((1 + nu) * (1 - 2 * nu));
      D = [
        [dCoef * (1 - nu), dCoef * nu, 0],
        [dCoef * nu, dCoef * (1 - nu), 0],
        [0, 0, dCoef * (1 - 2 * nu) / 2]
      ];
    } else {
      // Exact 2D Plane Stress constitutive matrix (sigma_z = 0)
      const dCoef = E / (1 - nu * nu);
      D = [
        [dCoef, dCoef * nu, 0],
        [dCoef * nu, dCoef, 0],
        [0, 0, dCoef * (1 - nu) / 2]
      ];
    }

    const triMeta = [];
    const elemAreas = [];
    let sumAR = 0, maxAR = 1;
    let gravityLoadN = 0;

    for (let e = 0; e < tris.length; e++) {
      const [i, j, m] = tris[e];
      const xi = nodes[i].x * 1e-3, yi = nodes[i].y * 1e-3;
      const xj = nodes[j].x * 1e-3, yj = nodes[j].y * 1e-3;
      const xm = nodes[m].x * 1e-3, ym = nodes[m].y * 1e-3;
      const twoA = (xj - xi) * (ym - yi) - (xm - xi) * (yj - yi);
      const area = Math.abs(twoA) / 2;
      if (area < 1e-12) continue;

      // Aspect ratio metric = longest edge * perimeter / (4 * sqrt(3) * area)
      const e1 = Math.hypot(xj - xi, yj - yi);
      const e2 = Math.hypot(xm - xj, ym - yj);
      const e3 = Math.hypot(xi - xm, yi - ym);
      const ar = (Math.max(e1, e2, e3) * (e1 + e2 + e3)) / (4 * Math.sqrt(3) * area);
      sumAR += ar;
      if (ar > maxAR) maxAR = ar;

      const sgn = twoA >= 0 ? 1 : -1;
      const b1 = (yj - ym) * sgn, b2 = (ym - yi) * sgn, b3 = (yi - yj) * sgn;
      const c1 = (xm - xj) * sgn, c2 = (xi - xm) * sgn, c3 = (xj - xi) * sgn;
      const inv2A = 1 / (2 * area);

      const B = [
        [b1 * inv2A, 0, b2 * inv2A, 0, b3 * inv2A, 0],
        [0, c1 * inv2A, 0, c2 * inv2A, 0, c3 * inv2A],
        [c1 * inv2A, b1 * inv2A, c2 * inv2A, b2 * inv2A, c3 * inv2A, b3 * inv2A]
      ];
      const DB = [new Float64Array(6), new Float64Array(6), new Float64Array(6)];
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 6; col++) {
          DB[r][col] = D[r][0] * B[0][col] + D[r][1] * B[1][col] + D[r][2] * B[2][col];
        }
      }
      const dofs = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1, 2 * m, 2 * m + 1];
      const ke = e === 0 ? zerosMat(6) : null;
      const scale = t * area;
      for (let r = 0; r < 6; r++) {
        for (let col = 0; col < 6; col++) {
          const v = scale * (B[0][r] * DB[0][col] + B[1][r] * DB[1][col] + B[2][r] * DB[2][col]);
          if (ke) ke[r][col] = v;
          K[dofs[r]][dofs[col]] += v;
        }
      }

      // Consistent self-weight body force (-rho * g * Area * t / 3 in Y at each corner node)
      if (gravityOn) {
        const wEach = -(rho * gAccel * area * t) / 3;
        F[2 * i + 1] += wEach;
        F[2 * j + 1] += wEach;
        F[2 * m + 1] += wEach;
        gravityLoadN += 3 * wEach;
      }

      elemAreas.push(area);
      triMeta.push({ id: e + 1, nodes: [i, j, m], area, ar, B, DB, ke });
    }

    const sol = solveConstrained(K, F, fixed);
    if (sol.singular) {
      return { singular: true, reason: 'Singular Stiffness Matrix [K]! Check that your CAD part is one connected body and supports prevent rigid rotation.' };
    }

    const nArea = new Float64Array(nNodes);
    const nVM = new Float64Array(nNodes);
    const nSxx = new Float64Array(nNodes);
    const nSyy = new Float64Array(nNodes);
    const nSzz = new Float64Array(nNodes);
    const nTxy = new Float64Array(nNodes);
    const nSig1 = new Float64Array(nNodes);
    const elemStress = [];
    const elemStrains = [];

    let maxVM = 0, maxVMIdx = 0, minVM = Infinity, minElemIdx = 0;
    let maxSxx = 0, maxSyy = 0, maxTxy = 0, maxSig1 = 0;
    let totalMassKg = 0;

    for (let e = 0; e < triMeta.length; e++) {
      const tm = triMeta[e];
      const [i, j, m] = tm.nodes;
      const ue = [
        sol.u[2 * i], sol.u[2 * i + 1],
        sol.u[2 * j], sol.u[2 * j + 1],
        sol.u[2 * m], sol.u[2 * m + 1]
      ];
      let ex = 0, ey = 0, gxy = 0;
      let sxx = 0, syy = 0, txy = 0;
      for (let k = 0; k < 6; k++) {
        ex += tm.B[0][k] * ue[k];
        ey += tm.B[1][k] * ue[k];
        gxy += tm.B[2][k] * ue[k];
        sxx += tm.DB[0][k] * ue[k];
        syy += tm.DB[1][k] * ue[k];
        txy += tm.DB[2][k] * ue[k];
      }
      sxx /= 1e6; syy /= 1e6; txy /= 1e6; // MPa
      const szz = analysisMode === 'plane_strain' ? nu * (sxx + syy) : 0; // MPa
      // Full 3D Von Mises invariant (reduces identically to 2D formula when szz = 0)
      const vm = Math.sqrt(Math.max(
        0,
        0.5 * ((sxx - syy) * (sxx - syy) + (syy - szz) * (syy - szz) + (szz - sxx) * (szz - sxx)) + 3 * txy * txy
      ));
      const avg = 0.5 * (sxx + syy);
      const rad = Math.hypot(0.5 * (sxx - syy), txy);
      const sig1 = avg + rad;
      const sig2 = avg - rad;
      const fos = vm > 1e-3 ? Math.min(99, SyMPa / vm) : 99;

      totalMassKg += rho * t * tm.area;
      if (vm > maxVM) { maxVM = vm; maxVMIdx = e; }
      if (vm < minVM) { minVM = vm; minElemIdx = e; }
      if (Math.abs(sxx) > maxSxx) maxSxx = Math.abs(sxx);
      if (Math.abs(syy) > maxSyy) maxSyy = Math.abs(syy);
      if (Math.abs(txy) > maxTxy) maxTxy = Math.abs(txy);
      if (sig1 > maxSig1) maxSig1 = sig1;

      elemStrains.push([ex, ey, gxy]);
      elemStress.push({
        id: tm.id, nodes: tm.nodes,
        sxx, syy, szz, txy, vm, sig1, sig2, fos,
        area: tm.area, ar: tm.ar,
        ex, ey, gxy
      });
      tm.nodes.forEach(ni => {
        nVM[ni] += vm * tm.area;
        nSxx[ni] += sxx * tm.area;
        nSyy[ni] += syy * tm.area;
        nSzz[ni] += szz * tm.area;
        nTxy[ni] += txy * tm.area;
        nSig1[ni] += sig1 * tm.area;
        nArea[ni] += tm.area;
      });
    }

    const nodalDispMm = new Array(nNodes);
    const nodalFoS = new Array(nNodes);
    let maxDispMm = 0, maxDispNode = 0, minFoS = 99;
    let maxVMNode = 0, maxVMNodeVal = -1, minVMNode = 0, minVMNodeVal = 1e12;

    for (let i = 0; i < nNodes; i++) {
      if (nArea[i] > 0) {
        nVM[i] /= nArea[i]; nSxx[i] /= nArea[i]; nSyy[i] /= nArea[i];
        nSzz[i] /= nArea[i]; nTxy[i] /= nArea[i]; nSig1[i] /= nArea[i];
      }
      const d = Math.hypot(sol.u[2 * i], sol.u[2 * i + 1]) * 1000;
      nodalDispMm[i] = d;
      if (d > maxDispMm) { maxDispMm = d; maxDispNode = i; }
      if (nVM[i] > maxVMNodeVal) { maxVMNodeVal = nVM[i]; maxVMNode = i; }
      if (nVM[i] < minVMNodeVal) { minVMNodeVal = nVM[i]; minVMNode = i; }
      const f = nVM[i] > 1e-3 ? Math.min(99, SyMPa / nVM[i]) : 99;
      nodalFoS[i] = f;
      if (f < minFoS) minFoS = f;
    }

    // Total applied force, reaction force & equilibrium residual check + strain energy U = 0.5 * u^T * F
    let sumFx = 0, sumFy = 0, sumRx = 0, sumRy = 0;
    let uDotF = 0;
    for (let i = 0; i < nNodes; i++) {
      const fx = F[2 * i], fy = F[2 * i + 1];
      sumFx += fx;
      sumFy += fy;
      uDotF += sol.u[2 * i] * fx + sol.u[2 * i + 1] * fy;
      if (nodes[i].fixX) sumRx += sol.R[2 * i];
      if (nodes[i].fixY) sumRy += sol.R[2 * i + 1];
    }
    const strainEnergyJ = Math.max(0, 0.5 * uDotF);
    const eqResidualN = Math.hypot(sumFx + sumRx, sumFy + sumRy);
    const solveTimeMs = performance.now() - t0;

    return {
      singular: false,
      analysisMode,
      gravity: gravityOn,
      gravityLoadN,
      solveMs: solveTimeMs,
      solveTimeMs,
      nNodes, nElem: triMeta.length, ndof,
      avgAR: triMeta.length ? sumAR / triMeta.length : 1,
      maxAR,
      D, K, F, fixed, u: sol.u, R: sol.R,
      sampleKe: triMeta[0] ? triMeta[0].ke : null,
      elemStress,
      elemStrains,
      elemAreas,
      nodalVM: Array.from(nVM),
      nodalSxx: Array.from(nSxx),
      nodalSyy: Array.from(nSyy),
      nodalSzz: Array.from(nSzz),
      nodalTxy: Array.from(nTxy),
      nodalSig1: Array.from(nSig1),
      nodalDispMm,
      nodalFoS,
      maxVM, maxVMIdx, maxElemIdx: maxVMIdx, minElemIdx,
      maxVMNode, minVMNode,
      maxSxx, maxSyy, maxTxy, maxSig1,
      maxDispMm, maxDispNode, maxNodeIdx: maxDispNode, minFoS,
      totalMassKg,
      sumFx, sumFy, sumRx, sumRy, eqResidualN, strainEnergyJ,
      SyMPa
    };
  }

  return {
    MATERIALS,
    solveLinear,
    solveConstrained,
    solveSprings,
    solveBar1D,
    solveTruss2D,
    solveBeam2D,
    solvePlaneStress2D,
    solveModalBeam,
    solveThermal2D,
    solveCustom2DMesh
  };
})();
