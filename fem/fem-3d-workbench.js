/* ============================================================================
 * kapushenoy.com/fem — ANSYS-Style Full 3D Solid FEA Workbench (Pre -> Post)
 * Gives students complete end-to-end control over the 3D FEM pipeline:
 *  Stage 1: 3D Geometry (20 Editable 3D Parts + Dimensions + Carve/Extrude Voxels)
 *  Stage 2: Engineering Data (5 Alloys + Custom E, nu, Sy, rho + Live 6x6 [D])
 *  Stage 3: 3D Mesh (HEX8 Bricks vs Conforming 5-TET4 + Nx/Ny/Nz + Biasing)
 *  Stage 4: Setup (Click 3D Faces for Fixed/Roller/Force/Pressure/Torque + Gravity)
 *  Stage 5: Solution & Post-Processing (9 Contour Fields, X-Ray Cut Plane,
 *           Live 3D Mesh Theory Lens: Explode 0-42%, 3D Nodes & DOF Triads,
 *           Exact 8 Internal 2x2x2 Gauss Points, Mesh Quality View, Click-to-Inspect
 *           3D Element Card, Auto MAX/MIN Probes, 0->100% Load Ramp, Centerline Path
 *           Stress Graph, 3D Convergence Study, Solver Console & CSV/JSON Export)
 * ============================================================================ */

window.FEMWorkbench3D = (function () {
  'use strict';

  const Base = window.FEMSolver;
  const S3 = window.FEMSolver3D;

  const GP = 1 / Math.sqrt(3);
  const GAUSS_8 = (S3 && S3.GAUSS_PTS) || [
    [-GP, -GP, -GP], [GP, -GP, -GP], [GP, GP, -GP], [-GP, GP, -GP],
    [-GP, -GP,  GP], [GP, -GP,  GP], [GP, GP,  GP], [-GP, GP,  GP]
  ];
  const HEX_SIGNS = (S3 && S3.HEX_SIGNS) || [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
  ];
  const HEX_EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  const TET_EDGES = [
    [0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]
  ];
  const HEX_FACE_LOCALS = [
    [0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4],
    [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]
  ];
  const TET_FACE_LOCALS = [
    [0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]
  ];

  function isDarkTheme() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- ANSYS Structural Rainbow & Inverted FoS Colormap ---------- */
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

  /* ---------- Element Quality Colormap (0.0 Poor Red -> 1.0 Ideal Emerald) ---------- */
  function qualityColor(q) {
    const v = Math.max(0, Math.min(1, q));
    const stops = [
      [225, 29, 72],   // 0.0 Poor
      [249, 115, 22],  // 0.25 Low
      [234, 179, 8],   // 0.50 Fair
      [34, 197, 94],   // 0.75 Good
      [16, 185, 129]   // 1.00 Ideal
    ];
    const idx = v * (stops.length - 1);
    const i0 = Math.min(stops.length - 2, Math.floor(idx));
    const f = idx - i0;
    const a = stops[i0], b = stops[i0 + 1];
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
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

  function fmtVol(volM3) {
    const cm3 = volM3 * 1e6;
    if (cm3 >= 1) return `${cm3.toFixed(2)} cm³`;
    return `${(volM3 * 1e9).toFixed(1)} mm³`;
  }

  const MAT_TINTS = {
    al6061: '#64748B',
    steel: '#475569',
    ti64: '#6366F1',
    cfrp: '#334155',
    copper: '#B45309'
  };

  /* ---------- 20 Editable 3D Engineering Geometries ---------- */
  function makeVoxels(preset, nx, ny, nz) {
    const vox = [];
    const midY = Math.floor(ny / 2);
    const midZ = Math.floor(nz / 2);
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        for (let iz = 0; iz < nz; iz++) {
          if (preset === 'wingbox' || preset === 'hollowTube' || preset === 'pressurePipe') {
            if (ny >= 3 && nz >= 3 && iy > 0 && iy < ny - 1 && iz > 0 && iz < nz - 1) continue;
          } else if (preset === 'lbracket') {
            const cutX = Math.max(1, Math.floor(nx * 0.45));
            const cutY = Math.max(1, Math.floor(ny * 0.45));
            if (ix >= cutX && iy >= cutY) continue;
          } else if (preset === 'ibeam') {
            const isFlange = iy === 0 || iy === ny - 1;
            const isWeb = iz === midZ;
            if (!isFlange && !isWeb) continue;
          } else if (preset === 'platehole') {
            const mx = (nx - 1) / 2, my = (ny - 1) / 2;
            if (Math.abs(ix - mx) < 0.85 && Math.abs(iy - my) < 0.85 && nx >= 4 && ny >= 3) continue;
          } else if (preset === 'cchannel') {
            const isFlange = iy === 0 || iy === ny - 1;
            const isBackWeb = iz === 0;
            if (!isFlange && !isBackWeb) continue;
          } else if (preset === 'tbeam') {
            const isTopFlange = iy === ny - 1;
            const isWeb = iz === midZ;
            if (!isTopFlange && !isWeb) continue;
          } else if (preset === 'steppedShaft') {
            const stepX = Math.max(2, Math.floor(nx * 0.45));
            if (ix >= stepX && ny >= 3 && nz >= 3) {
              if (iy !== midY || iz !== midZ) continue;
            }
          } else if (preset === 'bridgeArch') {
            const isTopDeck = iy === ny - 1;
            const isPier = ix === 0 || ix === nx - 1;
            if (!isTopDeck && !isPier) continue;
          } else if (preset === 'uClevis') {
            const splitX = Math.max(1, Math.floor(nx * 0.38));
            if (ix >= splitX && nz >= 3 && iz > 0 && iz < nz - 1) continue;
          } else if (preset === 'turbineBlade') {
            // 3D Tapered Jet Turbine Blade: full dovetail root at ix=0, tapering thickness (Y) & chord (Z) toward tip
            if (ix > 0) {
              const nearRoot = ix < Math.ceil(nx * 0.5);
              const nearTip = ix >= Math.ceil(nx * 0.65);
              const inY = nearRoot ? (Math.abs(iy - midY) <= 1 && iy <= midY) : (iy === midY);
              const inZ = nearTip && nz >= 3 ? (iz < nz - 1) : true;
              if (!inY || !inZ) continue;
            }
          } else if (preset === 'landingGear') {
            // 3D Aircraft Landing Gear Fork: upper oleo column -> fork crown -> twin vertical legs -> forward axle shoes
            const strutMaxX = Math.min(nx - 1, Math.max(0, Math.floor(nx * 0.5)));
            if (iy === ny - 1) {
              if (ix > strutMaxX) continue;
              if (nz >= 3 && iz !== midZ) continue;
            } else if (iy === ny - 2) {
              if (ix > strutMaxX) continue;
            } else if (iy > 0) {
              if (ix > strutMaxX) continue;
              if (nz >= 3 && iz > 0 && iz < nz - 1) continue;
            } else {
              // Bottom trailing-link wheel axle shoes on both fork legs
              if (nz >= 3 && iz > 0 && iz < nz - 1) continue;
            }
          } else if (preset === 'engineMount') {
            // 3D Stepped/Triangulated Engine Pylon Bracket tapering from rear bulkhead (-X) to forward thrust lug (+X)
            const fracX = ix / Math.max(1, nx - 1);
            const maxIy = ix === 0 ? (ny - 1) : Math.max(1, Math.round((ny - 1) * (1 - 0.68 * fracX)));
            if (iy > maxIy) continue;
            if (nx >= 5 && ny >= 4 && nz >= 3 && ix === 1 && iy === 1 && iz === midZ) continue;
          } else if (preset === 'craneHook') {
            // 3D Forged Crane C-Hook: top suspension arm, thick back spine, bottom lifting saddle & upturned hook bill
            const topArmMaxX = Math.max(1, Math.floor(nx * 0.6));
            const isSpine = ix === 0;
            const isTopArm = iy === ny - 1 && ix <= topArmMaxX;
            const isSaddle = iy === 0;
            const isBill = ny >= 4 && ix === nx - 1 && iy === 1;
            if (!isSpine && !isTopArm && !isSaddle && !isBill) continue;
          } else if (preset === 'spaceFrame') {
            // 3D Hollow Space-Frame Chassis Bay: 12 perimeter structural edge members (4 columns + 8 rails)
            const onX = ix === 0 || ix === nx - 1;
            const onY = iy === 0 || iy === ny - 1;
            const onZ = iz === 0 || iz === nz - 1;
            if ((onX ? 1 : 0) + (onY ? 1 : 0) + (onZ ? 1 : 0) < 2) continue;
          } else if (preset === 'ribbedPlate') {
            // 3D Stiffened Fuselage Bulkhead: continuous bottom skin (iy=0) + intersecting orthogonal 3D ribs (iy>=1)
            if (iy > 0) {
              const isLongRib = iz === midZ;
              const isTransRib = ix === 0 || ix === nx - 1 || ix === Math.floor(nx / 2);
              if (!isLongRib && !isTransRib) continue;
            }
          } else if (preset === 'gearTooth') {
            // 3D Spur Gear Root Tooth: solid gear rim (iy=0) + symmetric trapezoidal tapered tooth (iy>=1)
            if (iy > 0) {
              const center = (nx - 1) * 0.5;
              const fracY = iy / Math.max(1, ny - 1);
              const halfSpan = Math.max(0.55, (nx * 0.36) * (1 - 0.65 * fracY));
              if (Math.abs(ix - center) > halfSpan) continue;
            }
          }
          vox.push({ ix, iy, iz });
        }
      }
    }
    return vox;
  }

  const PRESET_CATS = [
    { id: 'all', label: 'All 20' },
    { id: 'aerospace', label: 'Aerospace' },
    { id: 'beams', label: 'Beams & Shafts' },
    { id: 'machinery', label: 'Brackets & Machinery' }
  ];

  const PRESETS_3D = {
    wingbox: {
      name: '3D Hollow Wing Torque Box',
      short: 'Wing Box',
      cat: 'aerospace',
      matKey: 'al6061',
      L_mm: 800, H_mm: 180, W_mm: 240,
      nx: 5, ny: 3, nz: 3,
      cam: { yaw: 0.68, pitch: 0.28 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fEach = tipFaces.length ? 24 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: 0, fy: fEach, fz: 0 }, torque: 4.5 };
        });
        return bcs;
      }
    },
    lbracket: {
      name: '3D Aerospace L-Bracket',
      short: 'L-Bracket',
      cat: 'aerospace',
      matKey: 'ti64',
      L_mm: 400, H_mm: 360, W_mm: 160,
      nx: 4, ny: 4, nz: 2,
      cam: { yaw: -0.52, pitch: 0.30 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fyEach = tipFaces.length ? -20 / tipFaces.length : 0;
        const fzEach = tipFaces.length ? 8 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '+y' && vf.iy === ny - 1) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: 0, fy: fyEach, fz: fzEach } };
        });
        return bcs;
      }
    },
    block: {
      name: '3D Solid Cantilever Spar',
      short: 'Solid Spar',
      cat: 'beams',
      matKey: 'al6061',
      L_mm: 600, H_mm: 160, W_mm: 140,
      nx: 5, ny: 2, nz: 2,
      cam: { yaw: 0.58, pitch: 0.34 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fyEach = tipFaces.length ? -28 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: 0, fy: fyEach, fz: 0 } };
        });
        return bcs;
      }
    },
    torsion: {
      name: '3D Torsion Drive Shaft',
      short: 'Torsion Shaft',
      cat: 'beams',
      matKey: 'steel',
      L_mm: 650, H_mm: 140, W_mm: 140,
      nx: 5, ny: 2, nz: 2,
      cam: { yaw: 0.56, pitch: 0.32 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { torque: 8.0 };
        });
        return bcs;
      }
    },
    ibeam: {
      name: '3D Structural I-Beam Girder',
      short: 'I-Beam',
      cat: 'beams',
      matKey: 'steel',
      L_mm: 900, H_mm: 240, W_mm: 180,
      nx: 5, ny: 3, nz: 3,
      cam: { yaw: 0.64, pitch: 0.30 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+y' && vf.iy === ny - 1) bcs[vf.faceKey] = { pressure: 1.2 };
        });
        return bcs;
      }
    },
    platehole: {
      name: '3D Thick Block w/ Through-Hole',
      short: 'Block w/ Hole',
      cat: 'machinery',
      matKey: 'al6061',
      L_mm: 520, H_mm: 280, W_mm: 100,
      nx: 5, ny: 3, nz: 2,
      cam: { yaw: 0.42, pitch: 0.24 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fxEach = tipFaces.length ? 85 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: fxEach, fy: 0, fz: 0 } };
        });
        return bcs;
      }
    },
    cchannel: {
      name: '3D Open C-Channel Beam',
      short: 'C-Channel',
      cat: 'beams',
      matKey: 'steel',
      L_mm: 860, H_mm: 220, W_mm: 160,
      nx: 5, ny: 3, nz: 3,
      cam: { yaw: 0.72, pitch: 0.30 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fyEach = tipFaces.length ? -22 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: 0, fy: fyEach, fz: 0 } };
        });
        return bcs;
      }
    },
    tbeam: {
      name: '3D T-Section Ribbed Stiffener',
      short: 'T-Stiffener',
      cat: 'aerospace',
      matKey: 'al6061',
      L_mm: 820, H_mm: 210, W_mm: 220,
      nx: 5, ny: 3, nz: 3,
      cam: { yaw: 0.62, pitch: 0.34 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+y' && vf.iy === ny - 1) bcs[vf.faceKey] = { pressure: 0.9 };
        });
        return bcs;
      }
    },
    steppedShaft: {
      name: '3D Stepped Shoulder Drive Shaft',
      short: 'Stepped Shaft',
      cat: 'beams',
      matKey: 'steel',
      L_mm: 720, H_mm: 210, W_mm: 210,
      nx: 5, ny: 3, nz: 3,
      cam: { yaw: 0.56, pitch: 0.30 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fyEach = tipFaces.length ? -16 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: 0, fy: fyEach, fz: 0 }, torque: 5.0 };
        });
        return bcs;
      }
    },
    bridgeArch: {
      name: '3D Portal Arch Bridge Deck',
      short: 'Arch Bridge',
      cat: 'beams',
      matKey: 'steel',
      L_mm: 960, H_mm: 320, W_mm: 220,
      nx: 5, ny: 3, nz: 2,
      cam: { yaw: 0.48, pitch: 0.28 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        voxelFaces.forEach(vf => {
          if (vf.dir === '-y' && vf.iy === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+y' && vf.iy === ny - 1) bcs[vf.faceKey] = { pressure: 1.5 };
        });
        return bcs;
      }
    },
    uClevis: {
      name: '3D Forked Clevis Yoke (Twin Prongs)',
      short: 'Clevis Yoke',
      cat: 'machinery',
      matKey: 'ti64',
      L_mm: 520, H_mm: 160, W_mm: 240,
      nx: 5, ny: 2, nz: 3,
      cam: { yaw: 0.66, pitch: 0.36 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fxEach = tipFaces.length ? 42 / tipFaces.length : 0;
        const fyEach = tipFaces.length ? -14 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: fxEach, fy: fyEach, fz: 0 } };
        });
        return bcs;
      }
    },
    hollowTube: {
      name: '3D Hollow Torsion Drive Tube',
      short: 'Hollow Tube',
      cat: 'beams',
      matKey: 'cfrp',
      L_mm: 780, H_mm: 180, W_mm: 180,
      nx: 5, ny: 3, nz: 3,
      cam: { yaw: 0.62, pitch: 0.28 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { torque: 12.0 };
        });
        return bcs;
      }
    },
    turbineBlade: {
      name: '3D Jet Turbine Blade',
      short: 'Turbine Blade',
      cat: 'aerospace',
      matKey: 'ti64',
      L_mm: 480, H_mm: 120, W_mm: 180,
      nx: 6, ny: 3, nz: 3,
      cam: { yaw: 0.62, pitch: 0.30 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const tipFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fxEach = tipFaces.length ? 160 / tipFaces.length : 0;
        const fyEach = tipFaces.length ? 48 / tipFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: fxEach, fy: fyEach, fz: 0 }, torque: 5.5 };
          if (vf.dir === '-y' && vf.ix >= 1) bcs[vf.faceKey] = { pressure: 1.5 };
        });
        return bcs;
      }
    },
    landingGear: {
      name: '3D Aircraft Landing Gear Fork',
      short: 'Landing Gear',
      cat: 'aerospace',
      matKey: 'ti64',
      L_mm: 320, H_mm: 520, W_mm: 280,
      nx: 3, ny: 5, nz: 3,
      cam: { yaw: 0.58, pitch: 0.24 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        const axleFaces = voxelFaces.filter(vf => vf.dir === '-y' && vf.iy === 0);
        const fxEach = axleFaces.length ? -75 / axleFaces.length : 0;
        const fyEach = axleFaces.length ? 220 / axleFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '+y' && vf.iy === ny - 1) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '-y' && vf.iy === 0) bcs[vf.faceKey] = { force: { fx: fxEach, fy: fyEach, fz: 0 } };
        });
        return bcs;
      }
    },
    pressurePipe: {
      name: '3D Thick Pressure Vessel Pipe',
      short: 'Pressure Pipe',
      cat: 'machinery',
      matKey: 'steel',
      L_mm: 560, H_mm: 240, W_mm: 240,
      nx: 4, ny: 3, nz: 3,
      cam: { yaw: 0.66, pitch: 0.30 },
      defaultBCs(voxelFaces, nx, ny, nz) {
        const bcs = {};
        const endFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fxEach = endFaces.length ? 160 / endFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          else if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: fxEach, fy: 0, fz: 0 } };
          else if (
            (vf.dir === '-y' && vf.iy > 0) ||
            (vf.dir === '+y' && vf.iy < ny - 1) ||
            (vf.dir === '-z' && vf.iz > 0) ||
            (vf.dir === '+z' && vf.iz < nz - 1)
          ) {
            // Internal bore walls: positive pressure pushes radially outward (-normal)!
            bcs[vf.faceKey] = { pressure: 45.0 };
          }
        });
        return bcs;
      }
    },
    engineMount: {
      name: '3D Engine Pylon Bracket',
      short: 'Engine Mount',
      cat: 'aerospace',
      matKey: 'ti64',
      L_mm: 540, H_mm: 300, W_mm: 180,
      nx: 5, ny: 4, nz: 2,
      cam: { yaw: 0.54, pitch: 0.26 },
      defaultBCs(voxelFaces, nx) {
        const bcs = {};
        const lugFaces = voxelFaces.filter(vf => vf.dir === '+x' && vf.ix === nx - 1);
        const fxEach = lugFaces.length ? 65 / lugFaces.length : 0;
        const fyEach = lugFaces.length ? -120 / lugFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-x' && vf.ix === 0) bcs[vf.faceKey] = { fix: true };
          if (vf.dir === '+x' && vf.ix === nx - 1) bcs[vf.faceKey] = { force: { fx: fxEach, fy: fyEach, fz: 0 }, torque: 16.0 };
        });
        return bcs;
      }
    },
    craneHook: {
      name: '3D Forged Crane Hook',
      short: 'Crane Hook',
      cat: 'machinery',
      matKey: 'steel',
      L_mm: 340, H_mm: 460, W_mm: 140,
      nx: 4, ny: 5, nz: 2,
      cam: { yaw: 0.36, pitch: 0.22 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        let saddleFaces = voxelFaces.filter(vf => vf.dir === '+y' && vf.iy === 0 && vf.ix >= 1 && vf.ix < nx - 1);
        if (!saddleFaces.length) saddleFaces = voxelFaces.filter(vf => vf.dir === '+y' && vf.iy === 0);
        const fyEach = saddleFaces.length ? -195 / saddleFaces.length : 0;
        const saddleKeys = new Set(saddleFaces.map(f => f.faceKey));
        voxelFaces.forEach(vf => {
          if (vf.dir === '+y' && vf.iy === ny - 1) bcs[vf.faceKey] = { fix: true };
          if (saddleKeys.has(vf.faceKey)) bcs[vf.faceKey] = { force: { fx: 0, fy: fyEach, fz: 0 } };
        });
        return bcs;
      }
    },
    spaceFrame: {
      name: '3D Space-Frame Chassis Bay',
      short: 'Space Frame',
      cat: 'machinery',
      matKey: 'al6061',
      L_mm: 640, H_mm: 360, W_mm: 360,
      nx: 4, ny: 3, nz: 3,
      cam: { yaw: 0.66, pitch: 0.28 },
      defaultBCs(voxelFaces, nx, ny, nz) {
        const bcs = {};
        const topFaces = voxelFaces.filter(vf => vf.dir === '+y' && vf.iy === ny - 1);
        const fyEach = topFaces.length ? -220 / topFaces.length : 0;
        const fzEach = topFaces.length ? 110 / topFaces.length : 0;
        voxelFaces.forEach(vf => {
          if (vf.dir === '-y' && vf.iy === 0 && (vf.ix === 0 || vf.ix === nx - 1) && (vf.iz === 0 || vf.iz === nz - 1)) {
            bcs[vf.faceKey] = { fix: true };
          }
          if (vf.dir === '+y' && vf.iy === ny - 1) {
            bcs[vf.faceKey] = { force: { fx: 0, fy: fyEach, fz: fzEach } };
          }
        });
        return bcs;
      }
    },
    ribbedPlate: {
      name: '3D Stiffened Fuselage Bulkhead',
      short: 'Ribbed Bulkhead',
      cat: 'aerospace',
      matKey: 'al6061',
      L_mm: 680, H_mm: 160, W_mm: 520,
      nx: 5, ny: 2, nz: 3,
      cam: { yaw: 0.60, pitch: 0.48 },
      defaultBCs(voxelFaces, nx, ny, nz) {
        const bcs = {};
        voxelFaces.forEach(vf => {
          const isPerim = vf.iy === 0 && (
            (vf.dir === '-x' && vf.ix === 0) ||
            (vf.dir === '+x' && vf.ix === nx - 1) ||
            (vf.dir === '-z' && vf.iz === 0) ||
            (vf.dir === '+z' && vf.iz === nz - 1)
          );
          if (isPerim) bcs[vf.faceKey] = { fix: true };
          else if (vf.dir === '-y' && vf.iy === 0) bcs[vf.faceKey] = { pressure: 4.8 };
        });
        return bcs;
      }
    },
    gearTooth: {
      name: '3D Spur Gear Root Tooth',
      short: 'Gear Tooth',
      cat: 'machinery',
      matKey: 'steel',
      L_mm: 240, H_mm: 280, W_mm: 180,
      nx: 5, ny: 4, nz: 2,
      cam: { yaw: 0.44, pitch: 0.24 },
      defaultBCs(voxelFaces, nx, ny) {
        const bcs = {};
        const flankMinY = Math.max(1, ny - 2);
        const flankFaces = voxelFaces.filter(vf => vf.dir === '-x' && vf.iy >= flankMinY);
        const fxEach = flankFaces.length ? 180 / flankFaces.length : 0;
        const fyEach = flankFaces.length ? -65 / flankFaces.length : 0;
        const flankKeys = new Set(flankFaces.map(f => f.faceKey));
        voxelFaces.forEach(vf => {
          const isRimFix = vf.iy === 0 && (
            vf.dir === '-y' ||
            (vf.dir === '-x' && vf.ix === 0) ||
            (vf.dir === '+x' && vf.ix === nx - 1)
          );
          if (isRimFix) bcs[vf.faceKey] = { fix: true };
          if (flankKeys.has(vf.faceKey)) bcs[vf.faceKey] = { force: { fx: fxEach, fy: fyEach, fz: 0 } };
        });
        return bcs;
      }
    }
  };

  /* ---------- Workbench 3D State ---------- */
  const wb3 = {
    stage: 'results', // 'cad' | 'material' | 'mesh' | 'setup' | 'results'
    preset: 'wingbox',
    presetCat: 'all', // 'all' | 'aerospace' | 'beams' | 'machinery'
    L_mm: 800, H_mm: 180, W_mm: 240,
    nx: 5, ny: 3, nz: 3,
    biasX: 1.0,
    voxels: [],
    undoStack: [],
    cadTool: 'carve',
    // Stage 2: Engineering Data
    matKey: 'al6061',
    E_GPa: 69,
    nu: 0.33,
    Sy_MPa: 276,
    rho: 2700,
    // Stage 3: Mesh
    elemType: 'hex8', // 'hex8' | 'tet4'
    explode: 0.0,     // 0.0 .. 0.42
    // Stage 4: Setup
    bcTool: 'fix',
    selectScope: 'plane',
    forceVec: { fx: 0, fy: -25, fz: 0 },
    pressureMPa: 2.0,
    torqueKNm: 6.0,
    gravityG: 0,
    faceBCs: {},
    // ANSYS Project Schematic Dependency Flags
    meshDirty: false,
    solDirty: false,
    // Mesh, Quality & Solution
    mesh: null,
    meshQuality: null,
    solution: null,
    convPoints: [],
    consoleLogs: [],
    consoleSummary: null,
    // Stage 5: Post-Processing & Live 3D Mesh Theory Lens
    field: 'vm',
    defScale: 1.0,
    scaleMode: 'auto', // 'true' | 'auto' | '10x' | '30x'
    clipX: 100,
    showWire: true,
    showGhost: false,
    showFlags: true,
    showNodesDOF: false,
    showGauss: false,
    showQuality: false,
    animOn: !prefersReducedMotion(),
    t: 0,
    // 3D Camera & Interactive Picking
    cam: { yaw: 0.68, pitch: 0.28, zoom: 1.0, dragging: false, lx: 0, ly: 0, downX: 0, downY: 0, moved: 0 },
    lastRenderedFaces: [],
    hoverFace: null,
    selectedElemIdx: null,
    lastTheoryKey: ''
  };

  function getActiveMat() {
    const base = Base.MATERIALS[wb3.matKey] || Base.MATERIALS.al6061;
    return {
      name: base.name,
      E: wb3.E_GPa * 1e9,
      nu: wb3.nu,
      rho: wb3.rho,
      Sy: wb3.Sy_MPa * 1e6
    };
  }

  /* ---------- 3D Mesh Quality Calculator (uses FEMMeshTheory or clean fallback) ---------- */
  function computeQualitySafe(mesh) {
    if (!mesh || !mesh.elements || !mesh.elements.length) return null;
    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.compute3DMeshQuality === 'function') {
      try {
        return window.FEMMeshTheory.compute3DMeshQuality(mesh);
      } catch (_) { /* fallback below */ }
    }
    const nodes = mesh.nodes;
    const perElem = [];
    const bins = [0, 0, 0, 0, 0];
    let minAR = Infinity, maxAR = 0, sumAR = 0, sumSkew = 0, sumQ = 0, minQ = 1;

    mesh.elements.forEach((el, idx) => {
      const nIdx = el.nodes || el;
      const isTet = el.type === 'tet4' || nIdx.length === 4;
      const edges = isTet ? TET_EDGES : HEX_EDGES;
      let minE = Infinity, maxE = 0;
      edges.forEach(([a, b]) => {
        const na = nodes[nIdx[a]], nb = nodes[nIdx[b]];
        if (!na || !nb) return;
        const d = Math.hypot(nb.x - na.x, nb.y - na.y, nb.z - na.z);
        if (d < minE) minE = d;
        if (d > maxE) maxE = d;
      });
      const ar = minE > 1e-12 ? maxE / minE : 10;
      const skew = Math.max(0, Math.min(0.99, (ar - 1) / (ar + 1.8) + (isTet ? 0.14 : 0)));
      const q = Math.max(0.05, Math.min(1.0, (1 / Math.max(1, Math.pow(ar, 0.55))) * (1 - 0.35 * skew)));
      let vol = 0;
      if (isTet) {
        const p0 = nodes[nIdx[0]], p1 = nodes[nIdx[1]], p2 = nodes[nIdx[2]], p3 = nodes[nIdx[3]];
        const ax = p1.x - p0.x, ay = p1.y - p0.y, az = p1.z - p0.z;
        const bx = p2.x - p0.x, by = p2.y - p0.y, bz = p2.z - p0.z;
        const cx = p3.x - p0.x, cy = p3.y - p0.y, cz = p3.z - p0.z;
        vol = Math.abs(ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      } else {
        const p0 = nodes[nIdx[0]], p1 = nodes[nIdx[1]], p3 = nodes[nIdx[3]], p4 = nodes[nIdx[4]];
        vol = Math.abs(p1.x - p0.x) * Math.abs(p3.y - p0.y) * Math.abs(p4.z - p0.z);
      }
      if (ar < minAR) minAR = ar;
      if (ar > maxAR) maxAR = ar;
      sumAR += ar; sumSkew += skew; sumQ += q;
      if (q < minQ) minQ = q;
      const bi = Math.min(4, Math.floor(q * 5));
      bins[bi]++;
      perElem.push({
        id: idx + 1, type: isTet ? 'TET4' : 'HEX8',
        volume: vol, aspectRatio: ar, skewness: skew, quality: q, minDetJPositive: vol > 1e-14
      });
    });

    const n = Math.max(1, perElem.length);
    const avgQuality = sumQ / n;
    const verdict = avgQuality >= 0.68 && maxAR <= 4.5 ? 'Good' : (avgQuality >= 0.45 ? 'Acceptable' : 'Poor');
    return {
      perElem,
      minAR: minAR === Infinity ? 1 : minAR,
      avgAR: sumAR / n,
      maxAR,
      avgSkew: sumSkew / n,
      avgQuality,
      minQuality: minQ,
      elemCount: perElem.length,
      nodeCount: nodes.length,
      dofCount: nodes.length * 3,
      elemTypeSummary: mesh.elemType === 'tet4' ? 'TET4 Tetrahedron' : 'HEX8 Brick',
      bins,
      verdict
    };
  }

  /* ---------- Exact 3D Gauss Integration Point Projection Helper ---------- */
  function getElementGaussPoints3D(el, corners) {
    if (el.type === 'tet4' || corners.length === 4) {
      return [{
        x: (corners[0].x + corners[1].x + corners[2].x + corners[3].x) * 0.25,
        y: (corners[0].y + corners[1].y + corners[2].y + corners[3].y) * 0.25,
        z: (corners[0].z + corners[1].z + corners[2].z + corners[3].z) * 0.25
      }];
    }
    const pts = [];
    for (let g = 0; g < 8; g++) {
      const [xi, eta, zeta] = GAUSS_8[g];
      let gx = 0, gy = 0, gz = 0;
      for (let k = 0; k < 8; k++) {
        const [sx, sy, sz] = HEX_SIGNS[k];
        const N = 0.125 * (1 + sx * xi) * (1 + sy * eta) * (1 + sz * zeta);
        gx += N * corners[k].x;
        gy += N * corners[k].y;
        gz += N * corners[k].z;
      }
      pts.push({ x: gx, y: gy, z: gz });
    }
    return pts;
  }

  /* ---------- Rebuild 3D Mesh from Voxels ---------- */
  function rebuildMesh(applyPresetBCs, opts) {
    const o = opts || {};
    if (!wb3.voxels.length) {
      wb3.voxels = [{ ix: 0, iy: 0, iz: 0 }];
    }
    wb3.mesh = S3.buildCustomMesh3D({
      voxels: wb3.voxels,
      nx: wb3.nx, ny: wb3.ny, nz: wb3.nz,
      L: wb3.L_mm / 1000, H: wb3.H_mm / 1000, W: wb3.W_mm / 1000,
      biasX: wb3.biasX,
      elemType: wb3.elemType
    });
    wb3.meshQuality = computeQualitySafe(wb3.mesh);

    if (applyPresetBCs) {
      const pr = PRESETS_3D[wb3.preset];
      wb3.faceBCs = pr ? pr.defaultBCs(wb3.mesh.voxelFaces, wb3.nx, wb3.ny, wb3.nz) : {};
    } else {
      const valid = new Set(wb3.mesh.voxelFaces.map(vf => vf.faceKey));
      Object.keys(wb3.faceBCs).forEach(k => { if (!valid.has(k)) delete wb3.faceBCs[k]; });
    }

    if (wb3.selectedElemIdx !== null && wb3.selectedElemIdx >= wb3.mesh.elements.length) {
      wb3.selectedElemIdx = null;
    }
    wb3.solution = null;
    if (o.markMeshDirty !== undefined) wb3.meshDirty = !!o.markMeshDirty;
    if (o.markSolDirty !== undefined) wb3.solDirty = !!o.markSolDirty;
    else wb3.solDirty = true;
    wb3.lastTheoryKey = '';
  }

  /* ---------- Build ANSYS 3D Solver Console Log ---------- */
  function buildSolverConsoleData(sol, extraLines) {
    const now = new Date();
    const ts = `[${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}]`;
    const mat = getActiveMat();
    const q = wb3.meshQuality;

    if (!sol) {
      return {
        lines: [
          { time: ts, stage: 'PRE-PROC', msg: `Ready: ${PRESETS_3D[wb3.preset]?.name || wb3.preset} (${wb3.L_mm}×${wb3.H_mm}×${wb3.W_mm} mm)`, status: '' },
          { time: ts, stage: 'UPDATE', msg: 'Upstream changes detected — click SOLVE 3D SOLID FEA to update solution.', status: 'warn' }
        ],
        summary: {
          dofs: wb3.mesh ? wb3.mesh.nodes.length * 3 : 0,
          solveTimeMs: 0,
          eqResidualN: 0,
          strainEnergyJ: 0,
          singular: false
        }
      };
    }

    if (sol.singular) {
      return {
        lines: [
          { time: ts, stage: 'GEOMETRY', msg: `3D Part: ${PRESETS_3D[wb3.preset]?.name || wb3.preset} | Mass = ${sol.massKg.toFixed(2)} kg`, status: '' },
          { time: ts, stage: '3D MESH', msg: `${sol.nElem} ${sol.elemType.toUpperCase()} elems | ${sol.nNodes} nodes | DOFs = 3×${sol.nNodes} = ${sol.ndof}`, status: '' },
          { time: ts, stage: 'ERROR', msg: 'Singular stiffness matrix [K] — insufficient 3D supports (>= 6 DOFs required to remove rigid-body modes).', status: 'err' }
        ],
        summary: {
          dofs: sol.ndof,
          solveTimeMs: sol.solveTimeMs || sol.solveMs || 0,
          eqResidualN: NaN,
          strainEnergyJ: 0,
          singular: true
        }
      };
    }

    const elemLabel = sol.elemType === 'tet4' ? 'TET4 Linear Tetrahedron (4-Node, 12×12 [k])' : 'HEX8 Trilinear Brick (8-Node, 24×24 [k])';
    const gaussLabel = sol.elemType === 'tet4' ? '1-pt Exact Volume Integration (1 Gauss pt/elem)' : '2×2×2 Full Gauss-Legendre Quadrature (8 Gauss pts/elem)';
    const fixedDofCount = Object.keys(sol.fixed || {}).length;
    const freeDofCount = sol.ndof - fixedDofCount;
    const sumF = sol.sumApplied || [0, 0, 0];
    const sumR = sol.sumReactions || [0, 0, 0];
    const eqRes = typeof sol.eqResidualN === 'number' ? sol.eqResidualN : Math.hypot(sumF[0] + sumR[0], sumF[1] + sumR[1], sumF[2] + sumR[2]);
    const uEnergy = typeof sol.strainEnergyJ === 'number' ? sol.strainEnergyJ : 0;
    const solveMs = typeof sol.solveTimeMs === 'number' ? sol.solveTimeMs : sol.solveMs;

    const lines = [
      { time: ts, stage: 'GEOMETRY', msg: `${PRESETS_3D[wb3.preset]?.name || wb3.preset} (${wb3.L_mm}×${wb3.H_mm}×${wb3.W_mm} mm) | Vol = ${(sol.totalVol * 1e6).toFixed(1)} cm³ | Mass = ${sol.massKg.toFixed(2)} kg`, status: '' },
      { time: ts, stage: 'MATERIAL', msg: `${mat.name} | 6×6 3D Hooke [D]: E = ${wb3.E_GPa} GPa, ν = ${wb3.nu.toFixed(2)}, Sy = ${wb3.Sy_MPa} MPa`, status: '' },
      { time: ts, stage: '3D MESH', msg: `${elemLabel} | ${sol.nElem} elems, ${sol.nNodes} nodes | DOFs = 3×N = ${sol.ndof}`, status: '' },
      { time: ts, stage: 'GAUSS PTS', msg: `${gaussLabel} | Total Integration Pts = ${sol.nElem * (sol.gaussCount || 8)}`, status: '' },
      { time: ts, stage: 'JACOBIAN', msg: `Positive det[J] Check: min det[J] = ${sol.minDetJ.toExponential(2)} ${sol.minDetJ > 0 ? '> 0 PASS ✓' : '<= 0 FAIL ✗'}${q ? ` | Avg Quality = ${q.avgQuality.toFixed(2)} (${q.verdict})` : ''}`, status: sol.minDetJ > 0 ? 'ok' : 'err' },
      { time: ts, stage: 'ASSEMBLY', msg: `Global [K] (${sol.ndof}×${sol.ndof}) assembled | Fixed DOFs = ${fixedDofCount} | Free DOFs = ${freeDofCount}`, status: '' },
      { time: ts, stage: 'SOLVER', msg: `Direct Partial-Pivot Elimination converged in ${solveMs.toFixed(2)} ms`, status: 'ok' },
      { time: ts, stage: 'EQUILIB', msg: `ΣF = [${(sumF[0] / 1e3).toFixed(2)}, ${(sumF[1] / 1e3).toFixed(2)}, ${(sumF[2] / 1e3).toFixed(2)}] kN | ΣR = [${(sumR[0] / 1e3).toFixed(2)}, ${(sumR[1] / 1e3).toFixed(2)}, ${(sumR[2] / 1e3).toFixed(2)}] kN | ||ΣF+ΣR|| = ${eqRes < 1e-3 ? eqRes.toExponential(2) : eqRes.toFixed(3)} N ✓`, status: 'ok' },
      { time: ts, stage: 'ENERGY', msg: `Total Elastic Strain Energy U = ½{u}ᵀ{F} = ${fmtNum(uEnergy)} J | Peak σ_vm = ${sol.maxVM.toFixed(2)} MPa (E#${sol.maxElemIdx + 1}) | Max |u| = ${sol.maxDispMm.toFixed(3)} mm | Min FoS = ${sol.minFoS >= 99 ? '>99×' : sol.minFoS.toFixed(2) + '×'}`, status: sol.minFoS < 1.0 ? 'warn' : 'ok' }
    ];
    if (extraLines && extraLines.length) {
      extraLines.forEach(item => {
        if (typeof item === 'string') lines.push({ time: ts, stage: 'CONVERGE', msg: item, status: 'ok' });
        else lines.push({ time: ts, ...item });
      });
    }

    return {
      lines,
      summary: {
        dofs: sol.ndof,
        elems: sol.nElem,
        solveTimeMs: solveMs,
        eqResidualN: eqRes,
        strainEnergyJ: uEnergy,
        minDetJ: sol.minDetJ,
        singular: false
      }
    };
  }

  function renderSolverConsoleHost() {
    const el = document.getElementById('wb3ConsoleBody');
    if (!el) return;
    const logs = wb3.consoleLogs || [];
    const summary = wb3.consoleSummary || {};
    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderSolverConsole === 'function') {
      try {
        window.FEMMeshTheory.renderSolverConsole(el, logs, summary);
        return;
      } catch (_) { /* fallback below */ }
    }
    const text = logs.map(l => (typeof l === 'string' ? l : `${l.time || ''} ${l.stage || ''}: ${l.msg || ''}`)).join('\n');
    el.innerHTML = `<div class="solver-console"><pre style="margin:0;font-family:var(--font-mono,monospace);font-size:12px;line-height:1.55;white-space:pre-wrap;">${text}</pre></div>`;
  }

  /* ---------- 3D Centerline Path Stress Extraction (Root x=0 -> Tip x=L) ---------- */
  function computeCenterlinePath3D(sol) {
    if (!sol || sol.singular || !sol.mesh || !sol.mesh.nodes.length) return [];
    const mesh = sol.mesh;
    const nodes = mesh.nodes;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    nodes.forEach(n => {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.z < minZ) minZ = n.z;
      if (n.z > maxZ) maxZ = n.z;
    });
    const zMid = 0.5 * (minZ + maxZ);

    // Group nodes by X-plane index ix
    const byIx = new Map();
    nodes.forEach(n => {
      if (!byIx.has(n.ix)) byIx.set(n.ix, []);
      byIx.get(n.ix).push(n);
    });

    const planes = [];
    byIx.forEach((arr, ix) => {
      const xVal = arr[0].x;
      // Pick centerline-nearest Z slice nodes for clean longitudinal profile
      let minZDist = Infinity;
      arr.forEach(n => { const d = Math.abs(n.z - zMid); if (d < minZDist) minZDist = d; });
      const centerSlice = arr.filter(n => Math.abs(n.z - zMid) <= minZDist + 1e-4);
      const useSet = centerSlice.length ? centerSlice : arr;

      let vmPeak = 0, dispSum = 0;
      useSet.forEach(n => {
        const vm = sol.nodalVM[n.id] || 0;
        if (vm > vmPeak) vmPeak = vm;
      });
      arr.forEach(n => { dispSum += sol.nodalDispMm[n.id] || 0; });
      planes.push({
        ix,
        s: (xVal - minX) * 1000, // mm from root
        vm: vmPeak,
        disp: dispSum / Math.max(1, arr.length)
      });
    });

    planes.sort((a, b) => a.s - b.s);
    if (planes.length < 2) return planes;

    // Resample smoothly into 24 stations along the 3D X-axis centerline
    const totalS = Math.max(1e-3, (maxX - minX) * 1000);
    const samples = [];
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * totalS;
      let seg = 0;
      while (seg < planes.length - 2 && planes[seg + 1].s < s) seg++;
      const p0 = planes[seg], p1 = planes[seg + 1];
      const denom = Math.max(1e-6, p1.s - p0.s);
      const frac = Math.max(0, Math.min(1, (s - p0.s) / denom));
      samples.push({
        s,
        vm: p0.vm + (p1.vm - p0.vm) * frac,
        disp: p0.disp + (p1.disp - p0.disp) * frac
      });
    }
    return samples;
  }

  /* ---------- Render All 3D Analytics Charts (Quality, Convergence, Path, Console) ---------- */
  function renderAnalyticsCharts() {
    const MT = window.FEMMeshTheory;
    const qualC = document.getElementById('wb3QualCanvas');
    if (qualC && MT && typeof MT.renderQualityHistogram === 'function') {
      MT.renderQualityHistogram(qualC, wb3.meshQuality);
    }

    const convC = document.getElementById('wb3ConvCanvas');
    if (convC && MT && typeof MT.renderConvergenceChart === 'function') {
      MT.renderConvergenceChart(convC, wb3.convPoints, {
        title: `3D ${wb3.elemType.toUpperCase()} h-Refinement Convergence`,
        dim: '3D'
      });
    }

    const pathC = document.getElementById('wb3PathCanvas');
    if (pathC && MT && typeof MT.renderPathStressChart === 'function') {
      const samples = (wb3.solution && !wb3.solution.singular) ? computeCenterlinePath3D(wb3.solution) : [];
      MT.renderPathStressChart(pathC, samples, {
        title: '3D X-Axis Centerline Stress & Deflection (Root x=0 → Tip x=L)',
        dim: '3D'
      });
    }

    renderSolverConsoleHost();
  }

  /* ---------- Live "Inside This 3D Element" Theory Card (#wb3ElementTheory) ---------- */
  function updateElementTheoryCard(force) {
    const host = document.getElementById('wb3ElementTheory');
    if (!host) return;

    const mesh = wb3.mesh;
    const sol = wb3.solution && !wb3.solution.singular ? wb3.solution : null;
    const hoverIdx = (wb3.hoverFace && typeof wb3.hoverFace.elemIdx === 'number') ? wb3.hoverFace.elemIdx : null;
    const activeIdx = wb3.selectedElemIdx !== null ? wb3.selectedElemIdx : (wb3.stage !== 'cad' && wb3.stage !== 'setup' ? hoverIdx : null);

    const key = `${activeIdx}|${sol ? sol.nElem : 'nosol'}|${wb3.elemType}|${wb3.selectedElemIdx !== null ? 'pin' : 'hov'}`;
    if (!force && key === wb3.lastTheoryKey) return;
    wb3.lastTheoryKey = key;

    if (activeIdx === null || !mesh || !mesh.elements[activeIdx]) {
      if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderElementTheoryCard === 'function') {
        window.FEMMeshTheory.renderElementTheoryCard(host, null);
      } else {
        host.innerHTML = `<div class="mt-card"><p style="margin:0;font-size:0.84rem;color:var(--muted);">Hover or click any 3D element in the viewport above to inspect its exact nodes, 3D DOFs (u<sub>x</sub>, u<sub>y</sub>, u<sub>z</sub>), 8 internal Gauss points, volume, aspect ratio, and full 6-component Cauchy stress tensor.</p></div>`;
      }
      return;
    }

    const el = mesh.elements[activeIdx];
    const isTet = el.type === 'tet4' || el.nodes.length === 4;
    const qElem = wb3.meshQuality && wb3.meshQuality.perElem ? wb3.meshQuality.perElem[activeIdx] : null;
    const volM3 = (sol && sol.elemVolumes && sol.elemVolumes[activeIdx] != null)
      ? sol.elemVolumes[activeIdx]
      : (qElem ? qElem.volume : 0);
    const es = sol && sol.elemStress ? sol.elemStress[activeIdx] : null;
    const eps = sol && sol.elemStrains ? sol.elemStrains[activeIdx] : null;

    const strainLines = eps ? [
      `ε_xx = ${(eps[0] * 1e6).toFixed(1)} µε   ε_yy = ${(eps[1] * 1e6).toFixed(1)} µε   ε_zz = ${(eps[2] * 1e6).toFixed(1)} µε`,
      `γ_xy = ${(eps[3] * 1e6).toFixed(1)} µε   γ_yz = ${(eps[4] * 1e6).toFixed(1)} µε   γ_zx = ${(eps[5] * 1e6).toFixed(1)} µε`
    ] : ['Solve 3D FEA to evaluate 6-component 3D strain {ε} = [B]{u_e}'];

    const stressLines = es ? [
      `σ_x = ${es.sx.toFixed(2)} MPa   σ_y = ${es.sy.toFixed(2)} MPa   σ_z = ${es.sz.toFixed(2)} MPa`,
      `τ_xy = ${es.txy.toFixed(2)} MPa   τ_yz = ${es.tyz.toFixed(2)} MPa   τ_zx = ${es.tzx.toFixed(2)} MPa`
    ] : ['Solve 3D FEA to evaluate full 6-component 3D Cauchy tensor {σ} = [D][B]{u_e}'];

    const outOfPlaneMag = es ? Math.max(Math.abs(es.sz), Math.abs(es.tyz), Math.abs(es.tzx)) : 0;
    const whyInsight = es
      ? `3D Solid ${isTet ? 'TET4' : 'HEX8'} element #${activeIdx + 1} captures full triaxial & out-of-plane stresses (σ_z = ${es.sz.toFixed(2)} MPa, τ_yz = ${es.tyz.toFixed(2)} MPa, τ_zx = ${es.tzx.toFixed(2)} MPa; max out-of-plane = ${outOfPlaneMag.toFixed(2)} MPa) plus through-thickness warping and 3D torsion shear that 2D plane-stress meshes (σ_z = τ_yz = τ_zx = 0) completely ignore.${isTet ? ' Linear TET4 uses 1 constant-strain point (tends to stiffen in bending).' : ' HEX8 integrates stiffness across 2×2×2 = 8 internal Gauss points for smooth 3D bending & twist.'}`
      : `Each 3D ${isTet ? 'TET4 tetrahedron (4 nodes × 3 = 12 DOFs)' : 'HEX8 brick (8 nodes × 3 = 24 DOFs)'} carries full u_x, u_y, u_z nodal motion across X, Y, and Z, capturing 3D Poisson thickness contraction, torsional shear, and triaxial stress states impossible in a 2D surface mesh.`;

    const info = {
      dim: '3D',
      elemId: activeIdx + 1,
      elemType: isTet ? 'TET4 Tetrahedron' : 'HEX8 Brick',
      analysisLabel: wb3.selectedElemIdx !== null ? '3D Solid Elasticity · Pinned' : '3D Solid Elasticity · Live Probe',
      nodeIds: el.nodes.slice(),
      dofPerNode: 3,
      dofLabels: 'u_x, u_y, u_z',
      gaussCount: isTet ? 1 : 8,
      areaOrVolLabel: 'Volume',
      areaOrVolVal: fmtVol(volM3),
      aspectRatio: qElem ? qElem.aspectRatio : (mesh.maxAspectRatio || 1),
      skewness: qElem ? qElem.skewness : 0,
      strainLines,
      stressLines,
      vmStressMPa: es ? es.vm : null,
      fos: es ? es.fos : null,
      shapeFormula: isTet
        ? 'N_i(x,y,z) = L_i (Linear Volume Coords) · [k^(e)]_12×12 = V [B]ᵀ[D][B]'
        : 'N_i(ξ,η,ζ) = ⅛(1+ξ_iξ)(1+η_iη)(1+ζ_iζ) · [k^(e)]_24×24 = Σ₈ [B]ᵀ[D][B] det[J]',
      whyInsight
    };

    if (window.FEMMeshTheory && typeof window.FEMMeshTheory.renderElementTheoryCard === 'function') {
      window.FEMMeshTheory.renderElementTheoryCard(host, info);
    } else {
      host.innerHTML = `<div class="mt-card">
        <div class="mt-head"><strong>3D ${info.elemType} #${info.elemId}</strong> · Nodes [${info.nodeIds.map(n => 'N' + n).join(', ')}] · ${info.gaussCount} Gauss pt${info.gaussCount > 1 ? 's' : ''} · Vol ${info.areaOrVolVal}</div>
        <div class="mt-eq">${stressLines.join('<br>')}</div>
        <div class="mt-insight">${whyInsight}</div>
      </div>`;
    }
  }

  /* ---------- Live 3D Mesh Theory Lens Toolbar (#wb3TheoryToolbar) ---------- */
  function renderTheoryToolbar() {
    const host = document.getElementById('wb3TheoryToolbar');
    if (!host) return;
    const gaussLbl = wb3.elemType === 'tet4' ? '1-Pt Gauss (TET4)' : '8 Gauss Points';

    // Update in-place if already mounted so dragging sliders never loses pointer focus
    if (host.dataset.mounted === '1') {
      const expInput = document.getElementById('wb3ToolbarExplode');
      const expVal = document.getElementById('wb3ToolbarExpVal');
      if (expInput && Math.abs(parseFloat(expInput.value) - wb3.explode) > 1e-4) expInput.value = String(wb3.explode);
      if (expVal) expVal.textContent = `${Math.round(wb3.explode * 100)}%`;

      const setPill = (id, active, text) => {
        const b = document.getElementById(id);
        if (!b) return;
        b.classList.toggle('active', !!active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (text !== undefined) b.textContent = text;
      };
      setPill('wb3BtnNodes', wb3.showNodesDOF);
      setPill('wb3BtnGauss', wb3.showGauss, gaussLbl);
      setPill('wb3BtnQual', wb3.showQuality);
      setPill('wb3BtnProbes', wb3.showFlags);
      setPill('wb3BtnGhost', wb3.showGhost);
      setPill('wb3BtnAnim', wb3.animOn, wb3.animOn ? 'Animate: ON' : 'Animate Load');
      ['true', 'auto', '10x', '30x'].forEach(sm => {
        setPill('wb3Scale_' + sm, wb3.scaleMode === sm);
      });
      return;
    }

    host.dataset.mounted = '1';
    host.innerHTML = `
      <label class="ft-slider" title="Explode 3D elements radially from part centroid to see stacked internal X-Y-Z bricks/tets">
        <span>Explode 3D</span>
        <input type="range" id="wb3ToolbarExplode" min="0" max="0.42" step="0.02" value="${wb3.explode}" oninput="FEMWorkbench3D.setExplode(this.value)">
        <code id="wb3ToolbarExpVal">${Math.round(wb3.explode * 100)}%</code>
      </label>
      <button type="button" class="ft-pill ${wb3.showNodesDOF ? 'active' : ''}" id="wb3BtnNodes" aria-pressed="${wb3.showNodesDOF}" title="Show 3D mesh nodes and RGB DOF triads (u_x, u_y, u_z)" onclick="FEMWorkbench3D.toggleTheoryFlag('showNodesDOF')">3D Nodes &amp; DOFs</button>
      <button type="button" class="ft-pill ${wb3.showGauss ? 'active' : ''}" id="wb3BtnGauss" aria-pressed="${wb3.showGauss}" title="Project exact 2×2×2 = 8 internal Gauss quadrature points inside HEX8 bricks (or centroid in TET4)" onclick="FEMWorkbench3D.toggleTheoryFlag('showGauss')">${gaussLbl}</button>
      <button type="button" class="ft-pill ${wb3.showQuality ? 'active' : ''}" id="wb3BtnQual" aria-pressed="${wb3.showQuality}" title="Color every 3D element by Aspect Ratio &amp; Mesh Quality" onclick="FEMWorkbench3D.toggleTheoryFlag('showQuality')">Mesh Quality</button>
      <button type="button" class="ft-pill ${wb3.showFlags ? 'active' : ''}" id="wb3BtnProbes" aria-pressed="${wb3.showFlags}" title="Toggle 3D MAX and MIN stress callout flags" onclick="FEMWorkbench3D.toggleTheoryFlag('showFlags')">Max/Min Probes</button>
      <button type="button" class="ft-pill ${wb3.showGhost ? 'active' : ''}" id="wb3BtnGhost" aria-pressed="${wb3.showGhost}" title="Show undeformed 3D wireframe ghost overlay" onclick="FEMWorkbench3D.toggleTheoryFlag('showGhost')">Wireframe Ghost</button>
      <button type="button" class="ft-pill ${wb3.animOn ? 'active' : ''}" id="wb3BtnAnim" aria-pressed="${wb3.animOn}" title="Animate elastic load ramp from 0% to 100%" onclick="FEMWorkbench3D.toggleAnim()">${wb3.animOn ? 'Animate: ON' : 'Animate Load'}</button>
      <span class="ft-scale-group" role="group" aria-label="Deformation Scale">
        <button type="button" class="ft-pill ${wb3.scaleMode === 'true' ? 'active' : ''}" id="wb3Scale_true" onclick="FEMWorkbench3D.setScaleMode('true')">True 1&times;</button>
        <button type="button" class="ft-pill ${wb3.scaleMode === 'auto' ? 'active' : ''}" id="wb3Scale_auto" onclick="FEMWorkbench3D.setScaleMode('auto')">Auto</button>
        <button type="button" class="ft-pill ${wb3.scaleMode === '10x' ? 'active' : ''}" id="wb3Scale_10x" onclick="FEMWorkbench3D.setScaleMode('10x')">10&times;</button>
        <button type="button" class="ft-pill ${wb3.scaleMode === '30x' ? 'active' : ''}" id="wb3Scale_30x" onclick="FEMWorkbench3D.setScaleMode('30x')">30&times;</button>
      </span>`;
  }

  /* ---------- Run Real 3D Solid FEA Solve ---------- */
  function solve3D() {
    if (!wb3.mesh || wb3.meshDirty) rebuildMesh(false, { markMeshDirty: false, markSolDirty: false });
    wb3.solution = S3.solveCustomSolid3D({
      mesh: wb3.mesh,
      mat: getActiveMat(),
      faceBCs: wb3.faceBCs,
      gravityG: wb3.gravityG
    });
    wb3.meshDirty = false;
    wb3.solDirty = false;
    wb3.stage = 'results';
    wb3.lastTheoryKey = '';

    const consoleData = buildSolverConsoleData(wb3.solution);
    wb3.consoleLogs = consoleData.lines;
    wb3.consoleSummary = consoleData.summary;

    refreshUI();
  }

  /* ---------- 1-Click 3D Mesh Convergence Study (Coarse -> Medium -> Fine) ---------- */
  function getConvergenceLevels(preset) {
    if (['wingbox', 'hollowTube', 'ibeam', 'cchannel', 'tbeam', 'steppedShaft'].includes(preset)) {
      return [
        { label: 'Coarse', nx: 3, ny: 3, nz: 3 },
        { label: 'Medium', nx: 5, ny: 3, nz: 3 },
        { label: 'Fine',   nx: 7, ny: 3, nz: 3 }
      ];
    }
    if (preset === 'turbineBlade') {
      return [
        { label: 'Coarse', nx: 4, ny: 3, nz: 3 },
        { label: 'Medium', nx: 6, ny: 3, nz: 3 },
        { label: 'Fine',   nx: 7, ny: 3, nz: 3 }
      ];
    }
    if (preset === 'landingGear') {
      return [
        { label: 'Coarse', nx: 3, ny: 4, nz: 3 },
        { label: 'Medium', nx: 3, ny: 5, nz: 3 },
        { label: 'Fine',   nx: 4, ny: 6, nz: 3 }
      ];
    }
    if (preset === 'pressurePipe') {
      return [
        { label: 'Coarse', nx: 3, ny: 3, nz: 3 },
        { label: 'Medium', nx: 4, ny: 3, nz: 3 },
        { label: 'Fine',   nx: 6, ny: 3, nz: 3 }
      ];
    }
    if (preset === 'engineMount') {
      return [
        { label: 'Coarse', nx: 4, ny: 3, nz: 2 },
        { label: 'Medium', nx: 5, ny: 4, nz: 2 },
        { label: 'Fine',   nx: 7, ny: 4, nz: 2 }
      ];
    }
    if (preset === 'craneHook') {
      return [
        { label: 'Coarse', nx: 3, ny: 4, nz: 2 },
        { label: 'Medium', nx: 4, ny: 5, nz: 2 },
        { label: 'Fine',   nx: 5, ny: 6, nz: 2 }
      ];
    }
    if (preset === 'spaceFrame') {
      return [
        { label: 'Coarse', nx: 3, ny: 3, nz: 3 },
        { label: 'Medium', nx: 4, ny: 3, nz: 3 },
        { label: 'Fine',   nx: 5, ny: 4, nz: 3 }
      ];
    }
    if (preset === 'ribbedPlate') {
      return [
        { label: 'Coarse', nx: 4, ny: 2, nz: 3 },
        { label: 'Medium', nx: 5, ny: 2, nz: 3 },
        { label: 'Fine',   nx: 7, ny: 2, nz: 3 }
      ];
    }
    if (preset === 'gearTooth') {
      return [
        { label: 'Coarse', nx: 3, ny: 3, nz: 2 },
        { label: 'Medium', nx: 5, ny: 4, nz: 2 },
        { label: 'Fine',   nx: 7, ny: 4, nz: 2 }
      ];
    }
    if (preset === 'lbracket') {
      return [
        { label: 'Coarse', nx: 3, ny: 3, nz: 2 },
        { label: 'Medium', nx: 4, ny: 4, nz: 2 },
        { label: 'Fine',   nx: 6, ny: 5, nz: 2 }
      ];
    }
    if (preset === 'platehole' || preset === 'bridgeArch') {
      return [
        { label: 'Coarse', nx: 4, ny: 3, nz: 2 },
        { label: 'Medium', nx: 5, ny: 3, nz: 2 },
        { label: 'Fine',   nx: 7, ny: 4, nz: 2 }
      ];
    }
    if (preset === 'uClevis') {
      return [
        { label: 'Coarse', nx: 3, ny: 2, nz: 3 },
        { label: 'Medium', nx: 5, ny: 2, nz: 3 },
        { label: 'Fine',   nx: 7, ny: 3, nz: 3 }
      ];
    }
    return [
      { label: 'Coarse', nx: 3, ny: 2, nz: 2 },
      { label: 'Medium', nx: 5, ny: 3, nz: 2 },
      { label: 'Fine',   nx: 7, ny: 3, nz: 3 }
    ];
  }

  function runConvergence3D() {
    const tSweep0 = performance.now();
    const pr = PRESETS_3D[wb3.preset];
    if (!pr) return [];
    const levels = getConvergenceLevels(wb3.preset);
    const mat = getActiveMat();
    const points = [];
    const convLogLines = [];

    levels.forEach(lvl => {
      const vox = makeVoxels(wb3.preset, lvl.nx, lvl.ny, lvl.nz);
      const m = S3.buildCustomMesh3D({
        voxels: vox,
        nx: lvl.nx, ny: lvl.ny, nz: lvl.nz,
        L: wb3.L_mm / 1000, H: wb3.H_mm / 1000, W: wb3.W_mm / 1000,
        biasX: wb3.biasX,
        elemType: wb3.elemType
      });
      const bcs = pr.defaultBCs(m.voxelFaces, lvl.nx, lvl.ny, lvl.nz);
      const sol = S3.solveCustomSolid3D({
        mesh: m,
        mat,
        faceBCs: bcs,
        gravityG: wb3.gravityG
      });
      if (!sol.singular) {
        points.push({
          label: `${lvl.label} (${lvl.nx}×${lvl.ny}×${lvl.nz})`,
          elems: sol.nElem,
          dofs: sol.ndof,
          vmMax: sol.maxVM,
          dispMax: sol.maxDispMm,
          solveMs: sol.solveTimeMs
        });
        convLogLines.push({
          stage: 'CONVERGE',
          msg: `${lvl.label} ${lvl.nx}×${lvl.ny}×${lvl.nz} -> ${sol.nElem} ${wb3.elemType.toUpperCase()} (${sol.ndof} DOFs) | σ_vm = ${sol.maxVM.toFixed(2)} MPa | |u| = ${sol.maxDispMm.toFixed(3)} mm (${sol.solveTimeMs.toFixed(1)} ms)`,
          status: ''
        });
      }
    });

    wb3.convPoints = points;
    const totalMs = performance.now() - tSweep0;
    if (points.length >= 2) {
      const prev = points[points.length - 2], last = points[points.length - 1];
      const deltaPct = prev.vmMax > 1e-6 ? Math.abs((last.vmMax - prev.vmMax) / prev.vmMax) * 100 : 0;
      convLogLines.push({
        stage: 'CONVERGE',
        msg: `3D Sweep finished in ${totalMs.toFixed(1)} ms | Fine vs Medium Δσ_vm = ${deltaPct.toFixed(2)}% (${deltaPct < 2 ? 'CONVERGED ✓' : 'CONVERGING'})`,
        status: deltaPct < 2 ? 'ok' : 'warn'
      });
    }

    const consoleData = buildSolverConsoleData(wb3.solution, convLogLines);
    wb3.consoleLogs = consoleData.lines;
    wb3.consoleSummary = consoleData.summary;

    // Ensure convergence drawer is open if collapsed
    const convCanvas = document.getElementById('wb3ConvCanvas');
    const drawer = convCanvas ? convCanvas.closest('details') : null;
    if (drawer && !drawer.open) drawer.open = true;

    renderAnalyticsCharts();
    return points;
  }

  function loadPreset(key) {
    const pr = PRESETS_3D[key];
    if (!pr) return;
    wb3.preset = key;
    wb3.L_mm = pr.L_mm; wb3.H_mm = pr.H_mm; wb3.W_mm = pr.W_mm;
    wb3.nx = pr.nx; wb3.ny = pr.ny; wb3.nz = pr.nz;
    wb3.biasX = 1.0;
    wb3.voxels = makeVoxels(key, wb3.nx, wb3.ny, wb3.nz);
    wb3.undoStack = [];
    wb3.cam.yaw = pr.cam.yaw; wb3.cam.pitch = pr.cam.pitch; wb3.cam.zoom = 1.0;
    wb3.clipX = 100; wb3.explode = 0; wb3.gravityG = 0;
    wb3.selectedElemIdx = null;
    wb3.convPoints = [];
    setMaterial(pr.matKey, true);
    rebuildMesh(true, { markMeshDirty: false, markSolDirty: false });
    solve3D();
  }

  function setMaterial(key, silent) {
    const m = Base.MATERIALS[key];
    if (!m) return;
    wb3.matKey = key;
    wb3.E_GPa = m.E / 1e9;
    wb3.nu = m.nu;
    wb3.Sy_MPa = m.Sy / 1e6;
    wb3.rho = m.rho;
    wb3.solution = null;
    wb3.solDirty = true;
    if (!silent) {
      const cd = buildSolverConsoleData(null);
      wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
      refreshUI();
    }
  }

  /* ---------- Coplanar CAD Face Group Finder ---------- */
  function getCoplanarFaces(seedFace) {
    if (!wb3.mesh || !seedFace) return [];
    if (wb3.selectScope === 'single') return [seedFace];
    return wb3.mesh.voxelFaces.filter(vf => {
      if (vf.dir !== seedFace.dir) return false;
      if (seedFace.dir === '-x' || seedFace.dir === '+x') return vf.ix === seedFace.ix;
      if (seedFace.dir === '-y' || seedFace.dir === '+y') return vf.iy === seedFace.iy;
      return vf.iz === seedFace.iz;
    });
  }

  /* ---------- Apply Active BC / Load to Selected Face(s) ---------- */
  function applyBCToFaces(faces) {
    if (!faces || !faces.length) return;
    const tool = wb3.bcTool;
    faces.forEach(vf => {
      const k = vf.faceKey;
      if (tool === 'clear') {
        delete wb3.faceBCs[k];
        return;
      }
      const cur = wb3.faceBCs[k] ? { ...wb3.faceBCs[k] } : {};
      if (tool === 'fix') { cur.fix = true; delete cur.rollerX; delete cur.rollerY; delete cur.rollerZ; }
      else if (tool === 'rollerX') { cur.rollerX = true; delete cur.fix; }
      else if (tool === 'rollerY') { cur.rollerY = true; delete cur.fix; }
      else if (tool === 'rollerZ') { cur.rollerZ = true; delete cur.fix; }
      else if (tool === 'force') {
        cur.force = {
          fx: wb3.forceVec.fx / faces.length,
          fy: wb3.forceVec.fy / faces.length,
          fz: wb3.forceVec.fz / faces.length
        };
      } else if (tool === 'pressure') {
        cur.pressure = wb3.pressureMPa;
      } else if (tool === 'torque') {
        cur.torque = wb3.torqueKNm;
      }
      wb3.faceBCs[k] = cur;
    });
    wb3.solution = null;
    wb3.solDirty = true;
    const cd = buildSolverConsoleData(null);
    wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
    refreshUI();
  }

  function applyQuickFace(side) {
    if (!wb3.mesh) return;
    const vfs = wb3.mesh.voxelFaces;
    let group = [];
    if (side === '-x') {
      const minIx = Math.min(...vfs.filter(f => f.dir === '-x').map(f => f.ix));
      group = vfs.filter(f => f.dir === '-x' && f.ix === minIx);
    } else if (side === '+x') {
      const maxIx = Math.max(...vfs.filter(f => f.dir === '+x').map(f => f.ix));
      group = vfs.filter(f => f.dir === '+x' && f.ix === maxIx);
    } else if (side === '+y') {
      const maxIy = Math.max(...vfs.filter(f => f.dir === '+y').map(f => f.iy));
      group = vfs.filter(f => f.dir === '+y' && f.iy === maxIy);
    } else if (side === '-y') {
      const minIy = Math.min(...vfs.filter(f => f.dir === '-y').map(f => f.iy));
      group = vfs.filter(f => f.dir === '-y' && f.iy === minIy);
    } else if (side === '+z') {
      const maxIz = Math.max(...vfs.filter(f => f.dir === '+z').map(f => f.iz));
      group = vfs.filter(f => f.dir === '+z' && f.iz === maxIz);
    } else if (side === '-z') {
      const minIz = Math.min(...vfs.filter(f => f.dir === '-z').map(f => f.iz));
      group = vfs.filter(f => f.dir === '-z' && f.iz === minIz);
    }
    applyBCToFaces(group);
  }

  /* ---------- UI Refresh: Project Outline Tree, 4 Metrics, Toolbar, Inspector & Diagnostics ---------- */
  function refreshUI() {
    document.querySelectorAll('#mode-workbench3d .tree-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.stage === wb3.stage);
    });

    const m = wb3.mesh;
    const sol = wb3.solution;
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    const setBadge = (id, t, state) => {
      const e = document.getElementById(id);
      if (!e) return;
      e.textContent = t;
      if (state === 'ok') e.className = 'tree-badge ok';
      else if (state === 'dirty') e.className = 'tree-badge warn dirty';
      else if (state === 'err') e.className = 'tree-badge err';
      else e.className = 'tree-badge pend';
    };

    const bcKeys = Object.keys(wb3.faceBCs);
    const fixFaces = bcKeys.filter(k => wb3.faceBCs[k].fix || wb3.faceBCs[k].rollerX || wb3.faceBCs[k].rollerY || wb3.faceBCs[k].rollerZ).length;
    const loadFaces = bcKeys.filter(k => wb3.faceBCs[k].force || wb3.faceBCs[k].pressure || wb3.faceBCs[k].torque).length;

    setBadge('tb3Cad', `${wb3.voxels.length} Cells`, wb3.voxels.length > 0 ? 'ok' : 'pend');
    setBadge('tb3Mat', `${wb3.E_GPa} GPa`, 'ok');
    if (wb3.meshDirty) {
      setBadge('tb3Mesh', '⚡ Update', 'dirty');
    } else {
      setBadge('tb3Mesh', m ? `${m.elements.length} ${wb3.elemType.toUpperCase()}` : 'Build', m ? 'ok' : 'pend');
    }
    setBadge('tb3Setup', `${fixFaces} Fix · ${loadFaces + (wb3.gravityG ? 1 : 0)} Load`, (fixFaces > 0 && (loadFaces > 0 || wb3.gravityG > 0)) ? 'ok' : 'pend');
    if (sol && sol.singular) {
      setBadge('tb3Sol', 'Singular!', 'err');
    } else if (wb3.solDirty || !sol) {
      setBadge('tb3Sol', '⚡ Update', 'dirty');
    } else {
      setBadge('tb3Sol', 'Solved ✓', 'ok');
    }

    const stEl = document.getElementById('wb3Status');
    if (sol && !sol.singular && !wb3.solDirty) {
      if (stEl) {
        stEl.textContent = `✓ Solved 3D ${sol.elemType.toUpperCase()} (${sol.nElem} Elems · ${sol.ndof} DOFs) in ${(sol.solveTimeMs || sol.solveMs).toFixed(1)} ms`;
        stEl.style.color = sol.minFoS < 1.0 ? 'var(--red)' : 'var(--green)';
      }
      setTxt('wb3ML_0', 'Peak Von Mises σ_vm'); setTxt('wb3MV_0', sol.maxVM.toFixed(1) + ' MPa');
      setTxt('wb3ML_1', 'Max 3D Disp |u|'); setTxt('wb3MV_1', sol.maxDispMm.toFixed(2) + ' mm');
      setTxt('wb3ML_2', 'Min Safety Factor'); setTxt('wb3MV_2', sol.minFoS >= 99 ? '>99×' : sol.minFoS.toFixed(2) + '×');
      setTxt('wb3ML_3', '3D Mass / Max σ₁'); setTxt('wb3MV_3', `${sol.massKg.toFixed(1)} kg · ${sol.maxSig1.toFixed(1)} MPa`);
    } else if (sol && sol.singular) {
      if (stEl) { stEl.textContent = '⚠ SINGULAR 3D [K] — Add Fixed Supports in Step 4!'; stEl.style.color = 'var(--red)'; }
      setTxt('wb3MV_0', 'Singular!'); setTxt('wb3MV_1', 'Unconstrained'); setTxt('wb3MV_2', 'Fix ≥ 6 DOFs'); setTxt('wb3MV_3', `${sol.ndof} DOFs`);
    } else {
      if (stEl) { stEl.textContent = `⚡ Update Needed (${wb3.stage.toUpperCase()}) — Click SOLVE 3D SOLID FEA`; stEl.style.color = 'var(--amber)'; }
      setTxt('wb3ML_0', '3D Solid Cells'); setTxt('wb3MV_0', `${wb3.voxels.length} Voxels`);
      setTxt('wb3ML_1', '3D Mesh Elements'); setTxt('wb3MV_1', m ? `${m.elements.length} ${wb3.elemType.toUpperCase()}` : '—');
      setTxt('wb3ML_2', 'Nodes / 3D DOFs'); setTxt('wb3MV_2', m ? `${m.nodes.length} · ${m.nodes.length * 3}` : '—');
      setTxt('wb3ML_3', 'Max Aspect Ratio'); setTxt('wb3MV_3', m ? m.maxAspectRatio.toFixed(2) : '—');
    }

    renderTheoryToolbar();
    renderInspector();
    renderDiagnosticsDrawer();
    renderAnalyticsCharts();
    updateElementTheoryCard(true);
  }

  /* ---------- Stage-Specific Right Inspector Panel ---------- */
  function renderInspector() {
    const el = document.getElementById('wb3Inspector');
    if (!el) return;
    const st = wb3.stage;

    if (st === 'cad') {
      const allKeys = Object.keys(PRESETS_3D);
      const filteredKeys = wb3.presetCat === 'all'
        ? allKeys
        : allKeys.filter(k => PRESETS_3D[k].cat === wb3.presetCat);
      const presetOpts = allKeys.map((k, idx) =>
        `<option value="${k}" ${wb3.preset === k ? 'selected' : ''}>${String(idx + 1).padStart(2, '0')}. ${PRESETS_3D[k].name}</option>`
      ).join('');
      const catBtns = PRESET_CATS.map(c =>
        `<button type="button" class="ft-pill ${wb3.presetCat === c.id ? 'active' : ''}" data-wb3-cat="${c.id}" aria-pressed="${wb3.presetCat === c.id}" onclick="FEMWorkbench3D.setPresetCat('${c.id}')">${c.label}</button>`
      ).join('');
      const presetBtns = filteredKeys.map(k =>
        `<button type="button" class="mini-pill ${wb3.preset === k ? 'active' : ''}" data-wb3-preset="${k}" onclick="FEMWorkbench3D.loadPreset('${k}')">${PRESETS_3D[k].short || k}</button>`
      ).join('');
      el.innerHTML = `
        <div class="fem-sub-lbl">1. Select Editable 3D CAD Part (${allKeys.length} Models)</div>
        <select class="fem-select" id="wb3PresetSelect" style="margin-bottom:8px;" onchange="FEMWorkbench3D.loadPreset(this.value)">${presetOpts}</select>
        <div class="mini-pill-row" id="wb3CatFilters" role="group" aria-label="3D Part Category Filter" style="margin-bottom:8px;">${catBtns}</div>
        <div class="mini-pill-row" id="wb3PresetPills" style="margin-bottom:10px;">${presetBtns}</div>
        <div class="fem-sub-lbl">2. Interactive 3D Solid Sculpting</div>
        <div class="cad-tool-grid" style="margin-bottom:10px;">
          <button class="btn ${wb3.cadTool === 'carve' ? 'primary' : ''}" onclick="FEMWorkbench3D.setCadTool('carve')">&#8722; Carve 3D Brick</button>
          <button class="btn ${wb3.cadTool === 'add' ? 'primary' : ''}" onclick="FEMWorkbench3D.setCadTool('add')">&#43; Extrude 3D Brick</button>
        </div>
        <div class="control-group">
          <div class="control-top"><span>Length L (X)</span><code id="wb3_L">${wb3.L_mm} mm</code></div>
          <input type="range" min="200" max="1200" step="20" value="${wb3.L_mm}" oninput="FEMWorkbench3D.setDim('L_mm', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Height H (Y)</span><code id="wb3_H">${wb3.H_mm} mm</code></div>
          <input type="range" min="80" max="500" step="10" value="${wb3.H_mm}" oninput="FEMWorkbench3D.setDim('H_mm', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Width / Depth W (Z)</span><code id="wb3_W">${wb3.W_mm} mm</code></div>
          <input type="range" min="80" max="400" step="10" value="${wb3.W_mm}" oninput="FEMWorkbench3D.setDim('W_mm', this.value)">
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px;">
          <button class="btn" onclick="FEMWorkbench3D.undoCad()">&#8630; Undo Sculpt</button>
          <button class="btn" onclick="FEMWorkbench3D.resetCad()">Reset Shape</button>
          <button class="btn primary" onclick="FEMWorkbench3D.goStage('material')">Next: Material &rarr;</button>
        </div>
        <div class="fem-cad-tip"><strong>Preprocessor CAD Tip:</strong> Drag to orbit the 3D part; <strong>Click any face</strong> to Carve a cutout pocket or Extrude a new solid rib!</div>`;
    } else if (st === 'material') {
      const opts = Object.keys(Base.MATERIALS).map(k =>
        `<option value="${k}" ${wb3.matKey === k ? 'selected' : ''}>${Base.MATERIALS[k].name}</option>`
      ).join('');
      const G_GPa = wb3.E_GPa / (2 * (1 + wb3.nu));
      const Kb_GPa = wb3.E_GPa / (3 * (1 - 2 * wb3.nu));
      el.innerHTML = `
        <div class="fem-sub-lbl">Material Preset Library</div>
        <select class="fem-select" style="margin-bottom:10px;" onchange="FEMWorkbench3D.setMaterial(this.value)">${opts}</select>
        <div class="control-group">
          <div class="control-top"><span>Young's Modulus (E)</span><code id="wb3_E">${wb3.E_GPa} GPa</code></div>
          <input type="range" min="20" max="240" step="1" value="${wb3.E_GPa}" oninput="FEMWorkbench3D.setMatProp('E_GPa', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Poisson's Ratio (&nu;)</span><code id="wb3_nu">${wb3.nu.toFixed(2)}</code></div>
          <input type="range" min="0.10" max="0.44" step="0.01" value="${wb3.nu}" oninput="FEMWorkbench3D.setMatProp('nu', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Yield Strength (S<sub>y</sub>)</span><code id="wb3_Sy">${wb3.Sy_MPa} MPa</code></div>
          <input type="range" min="80" max="1000" step="10" value="${wb3.Sy_MPa}" oninput="FEMWorkbench3D.setMatProp('Sy_MPa', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Density (&rho;)</span><code id="wb3_rho">${wb3.rho} kg/m³</code></div>
          <input type="range" min="1200" max="9000" step="50" value="${wb3.rho}" oninput="FEMWorkbench3D.setMatProp('rho', this.value)">
        </div>
        <div class="mat-props">
          <div><span>Shear Modulus G</span><strong>${G_GPa.toFixed(1)} GPa</strong></div>
          <div><span>Bulk Modulus K<sub>b</sub></span><strong>${Kb_GPa.toFixed(1)} GPa</strong></div>
          <div><span>Constitutive Law</span><strong>3D 6&times;6 Isotropic [D]</strong></div>
        </div>
        <div style="margin-top:10px;display:flex;justify-content:flex-end;">
          <button class="btn primary" onclick="FEMWorkbench3D.goStage('mesh')">Next: 3D Mesh &rarr;</button>
        </div>`;
    } else if (st === 'mesh') {
      const m = wb3.mesh;
      const q = wb3.meshQuality;
      const nN = m ? m.nodes.length : 0;
      const nE = m ? m.elements.length : 0;
      const dxMm = Math.round(wb3.L_mm / wb3.nx);
      const dyMm = Math.round(wb3.H_mm / wb3.ny);
      const dzMm = Math.round(wb3.W_mm / wb3.nz);
      el.innerHTML = `
        <div class="fem-sub-lbl">3D Finite Element Formulation</div>
        <div class="cad-tool-grid" style="margin-bottom:9px;">
          <button class="btn ${wb3.elemType === 'hex8' ? 'primary' : ''}" onclick="FEMWorkbench3D.setElemType('hex8')">HEX8 Brick (8-Node)</button>
          <button class="btn ${wb3.elemType === 'tet4' ? 'primary' : ''}" onclick="FEMWorkbench3D.setElemType('tet4')">TET4 Tet (5-Tet/Cell)</button>
        </div>
        <div class="fem-sub-lbl">Quick 3D Mesh Sizing Presets</div>
        <div class="mini-pill-row" style="margin-bottom:9px;">
          <button class="mini-pill" onclick="FEMWorkbench3D.setMeshSizingPreset('coarse')">Coarse</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.setMeshSizingPreset('balanced')">Balanced</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.setMeshSizingPreset('fineSpan')">Fine Span</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.setMeshSizingPreset('fineSec')">Fine Section</button>
        </div>
        <div class="control-group">
          <div class="control-top"><span>Span Divisions (N<sub>x</sub>)</span><code>${wb3.nx} (~${dxMm} mm)</code></div>
          <input type="range" min="2" max="7" step="1" value="${wb3.nx}" oninput="FEMWorkbench3D.setGrid('nx', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Height Divisions (N<sub>y</sub>)</span><code>${wb3.ny} (${dyMm} mm)</code></div>
          <input type="range" min="2" max="6" step="1" value="${wb3.ny}" oninput="FEMWorkbench3D.setGrid('ny', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Depth Divisions (N<sub>z</sub>)</span><code>${wb3.nz} (${dzMm} mm)</code></div>
          <input type="range" min="2" max="4" step="1" value="${wb3.nz}" oninput="FEMWorkbench3D.setGrid('nz', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Spanwise Mesh Biasing / Grading</span><code>${wb3.biasX.toFixed(2)} ${wb3.biasX > 1.05 ? '(Root Fine)' : (wb3.biasX < 0.95 ? '(Tip Fine)' : '(Uniform)')}</code></div>
          <input type="range" min="0.65" max="2.0" step="0.05" value="${wb3.biasX}" oninput="FEMWorkbench3D.setBiasX(this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>Explode 3D Elements</span><code id="wb3_exp">${Math.round(wb3.explode * 100)}%</code></div>
          <input type="range" id="wb3InspExplode" min="0" max="0.42" step="0.02" value="${wb3.explode}" oninput="FEMWorkbench3D.setExplode(this.value)">
        </div>
        <div class="mat-props">
          <div><span>Element Type</span><strong>${wb3.elemType === 'hex8' ? 'HEX8 (24×24 [k] · 8 Gauss)' : 'TET4 (12×12 [k] · 1 Gauss)'}</strong></div>
          <div><span>3D Elements / Nodes</span><strong>${nE} Elems / ${nN} Nodes</strong></div>
          <div><span>Total 3D DOFs</span><strong>${nN * 3} (u<sub>x</sub>, u<sub>y</sub>, u<sub>z</sub>)</strong></div>
          <div><span>Quality / Max AR</span><strong style="color:${m && m.maxAspectRatio > 5 ? 'var(--red)' : 'var(--green)'};">${q ? q.verdict + ' · ' : ''}${m ? m.maxAspectRatio.toFixed(2) : '—'}</strong></div>
        </div>
        <div class="cad-tool-grid" style="margin-top:10px;">
          <button class="btn" onclick="FEMWorkbench3D.goStage('setup')">Next: BCs &rarr;</button>
          <button class="btn primary" onclick="FEMWorkbench3D.solve3D()">&#9889; Mesh &amp; Solve</button>
        </div>
        <div class="fem-cad-tip">Increase <strong>Spanwise Biasing (&gt; 1.0)</strong> to pack finer 3D elements near the clamped root stress concentration without adding extra DOFs!</div>`;
    } else if (st === 'setup') {
      el.innerHTML = `
        <div class="fem-sub-lbl">1. Click-to-Assign 3D Face Tool</div>
        <div class="cad-tool-grid" style="margin-bottom:8px;">
          <button class="btn ${wb3.bcTool === 'fix' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('fix')">&#9632; Fixed (Ux,Uy,Uz)</button>
          <button class="btn ${wb3.bcTool === 'rollerY' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('rollerY')">&#9650; Roller (Uy=0)</button>
          <button class="btn ${wb3.bcTool === 'rollerX' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('rollerX')">&#9654; Roller (Ux=0)</button>
          <button class="btn ${wb3.bcTool === 'rollerZ' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('rollerZ')">&#9679; Symm (Uz=0)</button>
          <button class="btn ${wb3.bcTool === 'force' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('force')">&#10148; 3D Force (kN)</button>
          <button class="btn ${wb3.bcTool === 'pressure' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('pressure')">&#8659; Pressure (MPa)</button>
          <button class="btn ${wb3.bcTool === 'torque' ? 'primary' : ''}" onclick="FEMWorkbench3D.setBCTool('torque')">&#8635; Torque T<sub>x</sub></button>
          <button class="btn ${wb3.bcTool === 'clear' ? 'primary' : ''}" style="${wb3.bcTool === 'clear' ? '' : 'border-color:var(--red);color:var(--red);'}" onclick="FEMWorkbench3D.setBCTool('clear')">Erase Face BC</button>
        </div>
        <div class="fem-sub-lbl">Face Selection Scope</div>
        <div class="mini-pill-row" style="margin-bottom:9px;">
          <button class="mini-pill ${wb3.selectScope === 'plane' ? 'active' : ''}" onclick="FEMWorkbench3D.setScope('plane')">Entire CAD Face</button>
          <button class="mini-pill ${wb3.selectScope === 'single' ? 'active' : ''}" onclick="FEMWorkbench3D.setScope('single')">Single Element Face</button>
        </div>
        ${wb3.bcTool === 'force' ? `
          <div class="control-group"><div class="control-top"><span>Force F<sub>x</sub></span><code>${wb3.forceVec.fx} kN</code></div><input type="range" min="-80" max="80" step="5" value="${wb3.forceVec.fx}" oninput="FEMWorkbench3D.setForceComp('fx',this.value)"></div>
          <div class="control-group"><div class="control-top"><span>Force F<sub>y</sub></span><code>${wb3.forceVec.fy} kN</code></div><input type="range" min="-80" max="80" step="5" value="${wb3.forceVec.fy}" oninput="FEMWorkbench3D.setForceComp('fy',this.value)"></div>
          <div class="control-group"><div class="control-top"><span>Force F<sub>z</sub></span><code>${wb3.forceVec.fz} kN</code></div><input type="range" min="-80" max="80" step="5" value="${wb3.forceVec.fz}" oninput="FEMWorkbench3D.setForceComp('fz',this.value)"></div>
        ` : ''}
        ${wb3.bcTool === 'pressure' ? `
          <div class="control-group"><div class="control-top"><span>Surface Pressure (MPa)</span><code>${wb3.pressureMPa.toFixed(1)} MPa</code></div><input type="range" min="-10" max="10" step="0.5" value="${wb3.pressureMPa}" oninput="FEMWorkbench3D.setLoadVal('pressureMPa',this.value)"></div>
        ` : ''}
        ${wb3.bcTool === 'torque' ? `
          <div class="control-group"><div class="control-top"><span>Twisting Torque T<sub>x</sub></span><code>${wb3.torqueKNm} kN·m</code></div><input type="range" min="-20" max="20" step="1" value="${wb3.torqueKNm}" oninput="FEMWorkbench3D.setLoadVal('torqueKNm',this.value)"></div>
        ` : ''}
        <div class="fem-sub-lbl">Quick-Apply Active Tool to Whole Side</div>
        <div class="mini-pill-row" style="margin-bottom:9px;">
          <button class="mini-pill" onclick="FEMWorkbench3D.applyQuickFace('-x')">Left (-X)</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.applyQuickFace('+x')">Right (+X)</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.applyQuickFace('+y')">Top (+Y)</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.applyQuickFace('-y')">Bottom (-Y)</button>
        </div>
        <div class="control-group">
          <div class="control-top"><span>Self-Weight Gravity (-Y)</span><code>${wb3.gravityG.toFixed(1)} g</code></div>
          <input type="range" min="0" max="5" step="0.5" value="${wb3.gravityG}" oninput="FEMWorkbench3D.setLoadVal('gravityG',this.value)">
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:6px;">
          <button class="btn" onclick="FEMWorkbench3D.clearAllBCs()">Clear All BCs</button>
          <button class="btn" onclick="FEMWorkbench3D.restorePresetBCs()">Default BCs</button>
          <button class="btn primary" onclick="FEMWorkbench3D.solve3D()">&#9889; Solve 3D Now</button>
        </div>`;
    } else {
      const fields = [
        ['vm', 'Von Mises σ_vm'], ['disp', 'Total Disp |u|'], ['sig1', 'Max Principal σ₁'],
        ['fos', 'Safety Factor FoS'], ['sxx', 'Axial σ_xx'], ['syy', 'Vertical σ_yy'],
        ['szz', 'Depth σ_zz'], ['tau', '3D Shear |τ|'], ['uy', 'Vertical Disp u_y']
      ];
      el.innerHTML = `
        <div class="fem-sub-lbl">3D Contour Result Field</div>
        <div class="mini-pill-row" style="margin-bottom:10px;">
          ${fields.map(([k, lbl]) => `<button class="mini-pill ${wb3.field === k && !wb3.showQuality ? 'active' : ''}" onclick="FEMWorkbench3D.setField('${k}')">${lbl}</button>`).join('')}
        </div>
        <div class="control-group">
          <div class="control-top"><span>Deformation Exaggeration</span><code id="wb3_def">${wb3.scaleMode === 'auto' ? wb3.defScale.toFixed(1) + '× (Auto)' : wb3.scaleMode.toUpperCase()}</code></div>
          <input type="range" min="0" max="3.0" step="0.1" value="${wb3.defScale}" oninput="FEMWorkbench3D.setPost('defScale', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>3D X-Ray Section Cut (Clip X)</span><code id="wb3_clip">${wb3.clipX}%</code></div>
          <input type="range" min="25" max="100" step="5" value="${wb3.clipX}" oninput="FEMWorkbench3D.setPost('clipX', this.value)">
        </div>
        <div class="fem-sub-lbl">Camera Orientation Presets</div>
        <div class="mini-pill-row" style="margin-bottom:9px;">
          <button class="mini-pill" onclick="FEMWorkbench3D.setView('iso')">Isometric</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.setView('front')">Front (XY)</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.setView('top')">Top (XZ)</button>
          <button class="mini-pill" onclick="FEMWorkbench3D.setView('side')">Side (YZ)</button>
        </div>
        <label class="fem-check"><input type="checkbox" ${wb3.showWire ? 'checked' : ''} onchange="FEMWorkbench3D.setFlag('showWire',this.checked)"> Show 3D Element Wireframe</label>
        <label class="fem-check"><input type="checkbox" ${wb3.showGhost ? 'checked' : ''} onchange="FEMWorkbench3D.setFlag('showGhost',this.checked)"> Show Undeformed Ghost Outline</label>
        <label class="fem-check"><input type="checkbox" ${wb3.showFlags ? 'checked' : ''} onchange="FEMWorkbench3D.setFlag('showFlags',this.checked)"> Show MAX / MIN 3D Callouts</label>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn" onclick="FEMWorkbench3D.toggleAnim()">${wb3.animOn ? '&#9208; Pause' : '&#9654; Animate'}</button>
          <button class="btn primary" onclick="FEMWorkbench3D.exportCSV()">&#8681; Export CSV</button>
          <button class="btn" onclick="FEMWorkbench3D.exportJSON()">&#8681; Export JSON</button>
        </div>
        <div class="fem-cad-tip"><strong>3D Theory Lens Tip:</strong> <strong>Click any 3D brick or tet</strong> to pin its connectivity, 8 internal Gauss points &amp; 6-component Cauchy tensor below — or drag <strong>Explode 3D</strong> to see inside the solid volume!</div>`;
    }
  }

  /* ---------- Collapsible 3D Diagnostics, Equilibrium & Matrix Inspector Drawer ---------- */
  function renderDiagnosticsDrawer() {
    const el = document.getElementById('wb3DiagBody');
    if (!el) return;
    const sol = wb3.solution;
    if (!sol || sol.singular) {
      el.innerHTML = `<p style="color:var(--muted);font-size:0.84rem;margin:0;">Run <strong>&#9889; SOLVE 3D FEA</strong> to inspect the exact 3D reaction equilibrium balance (&Sigma;F vs &Sigma;R), element stiffness matrix [k<sup>(1)</sup>], and peak-stress 6-component tensor table.</p>`;
      return;
    }

    const eqRow = (axis, f, r) => {
      const err = Math.abs(f + r);
      return `<tr><td><b>${axis}</b></td><td>${(f / 1000).toFixed(2)} kN</td><td>${(r / 1000).toFixed(2)} kN</td><td style="color:var(--green);font-weight:700;">${err < 1e-3 ? '0.000 N ✓' : fmtNum(err) + ' N'}</td></tr>`;
    };

    const top = sol.elemStress.slice().sort((a, b) => b.vm - a.vm).slice(0, 8);
    let matHtml = '';
    if (sol.sampleKe) {
      const cap = Math.min(8, sol.sampleKe.length);
      matHtml = `<div class="mat-card"><div class="mat-title">Element 1 Local Stiffness [k⁽¹⁾] (${sol.sampleKe.length}×${sol.sampleKe.length}, top ${cap}×${cap})</div><div class="mat-scroll"><table class="mat-tbl"><thead><tr><th></th>${Array.from({ length: cap }, (_, i) => `<th>${i + 1}</th>`).join('')}</tr></thead><tbody>`;
      for (let i = 0; i < cap; i++) {
        matHtml += `<tr><th>${i + 1}</th>`;
        for (let j = 0; j < cap; j++) {
          const v = sol.sampleKe[i][j];
          matHtml += `<td>${v === 0 ? '0' : fmtNum(v)}</td>`;
        }
        matHtml += '</tr>';
      }
      matHtml += '</tbody></table></div></div>';
    }

    el.innerHTML = `
      <div class="mat-grid">
        <div class="mat-card">
          <div class="mat-title">3D Static Equilibrium Verification (&Sigma;F<sub>applied</sub> + &Sigma;R<sub>support</sub> = 0)</div>
          <div class="mat-scroll">
            <table class="mat-tbl res-tbl">
              <thead><tr><th>Axis</th><th>Applied &Sigma;F</th><th>Support Reaction &Sigma;R</th><th>Residual Error</th></tr></thead>
              <tbody>
                ${eqRow('X-Axis', sol.sumApplied[0], sol.sumReactions[0])}
                ${eqRow('Y-Axis', sol.sumApplied[1], sol.sumReactions[1])}
                ${eqRow('Z-Axis', sol.sumApplied[2], sol.sumReactions[2])}
              </tbody>
            </table>
          </div>
          <div style="margin-top:8px;font-size:0.76rem;color:var(--muted);">
            Mesh: <strong>${sol.nElem} ${sol.elemType.toUpperCase()}</strong> &middot; Nodes: <strong>${sol.nNodes}</strong> &middot; DOFs: <strong>${sol.ndof}</strong> &middot; Strain Energy U: <strong>${fmtNum(sol.strainEnergyJ || 0)} J</strong> &middot; Min det[J]: <strong>${sol.minDetJ.toExponential(2)} &gt; 0 &#10003;</strong>
          </div>
        </div>
        ${matHtml}
      </div>
      <div class="mat-card" style="margin-top:12px;">
        <div class="mat-title">Top 8 Peak-Stress 3D Elements — Full 6-Component Cauchy Tensor &amp; Max Principal &sigma;<sub>1</sub> (MPa)</div>
        <div class="mat-scroll">
          <table class="mat-tbl res-tbl">
            <thead><tr><th>Elem #</th><th>&sigma;<sub>xx</sub></th><th>&sigma;<sub>yy</sub></th><th>&sigma;<sub>zz</sub></th><th>|&tau;<sub>3D</sub>|</th><th>Principal &sigma;<sub>1</sub></th><th>Von Mises &sigma;<sub>vm</sub></th><th>FoS</th></tr></thead>
            <tbody>
              ${top.map(e => `<tr>
                <td>E${e.id}</td><td>${e.sx.toFixed(1)}</td><td>${e.sy.toFixed(1)}</td><td>${e.sz.toFixed(1)}</td>
                <td>${e.tauMag.toFixed(1)}</td><td>${e.sig1.toFixed(1)}</td>
                <td style="font-weight:700;color:${e.fos < 1.2 ? 'var(--red)' : 'var(--cobalt)'};">${e.vm.toFixed(1)} MPa</td>
                <td>${e.fos >= 99 ? '>99×' : e.fos.toFixed(2) + '×'}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- 2D Point-in-Polygon Hit Test for Interactive 3D Face Picking ---------- */
  function pointInScreenPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].sx, yi = pts[i].sy, xj = pts[j].sx, yj = pts[j].sy;
      if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  /* ---------- Theme-Aware Colorbar Renderer ---------- */
  function drawColorbar(ctx, x, y, w, h, minVal, maxVal, unit, invert, isDark, useQualScale) {
    for (let i = 0; i < h; i++) {
      const t = 1 - i / h;
      ctx.fillStyle = useQualScale ? qualityColor(t) : contourColor(t, invert);
      ctx.fillRect(x, y + i, w, 2);
    }
    ctx.strokeStyle = isDark ? '#313131' : 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = isDark ? '#F5F5F5' : '#0F172A';
    ctx.font = '600 9.5px "Geist Mono", "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    for (let k = 0; k <= 4; k++) {
      const val = maxVal - (k / 4) * (maxVal - minVal);
      ctx.fillText(val.toFixed(Math.abs(maxVal) < 10 ? 2 : 1), x + w + 6, y + (k / 4) * h + 3);
    }
    ctx.fillStyle = isDark ? '#A1A1AA' : '#475569';
    ctx.font = '700 9px "Geist", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit, x + w / 2, y - 8);
  }

  /* ---------- Helper: Draw 3D Callout Badge ---------- */
  function drawCalloutTag(ctx, px, py, text, accentColor, isDark, w, offsetY) {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = isDark ? '#F5F5F5' : '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.font = '700 9.5px "Geist Mono", "JetBrains Mono", monospace';
    const tw = ctx.measureText(text).width + 14;
    const bx = Math.min(w - tw - 96, Math.max(12, px + 11));
    const by = Math.max(36, Math.min(440, py + (offsetY || -26)));

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by + 10); ctx.stroke();

    ctx.fillStyle = isDark ? 'rgba(24,24,24,0.95)' : 'rgba(255,255,255,0.96)';
    ctx.fillRect(bx, by, tw, 20);
    ctx.strokeRect(bx, by, tw, 20);
    ctx.fillStyle = isDark ? '#F5F5F5' : '#0F172A';
    ctx.textAlign = 'left';
    ctx.fillText(text, bx + 7, by + 13.5);
  }

  /* ---------- Helper: Draw RGB 3D DOF Triad (u_x, u_y, u_z) at Projected Point ---------- */
  function drawDOFTriadAt(ctx, origin3D, project, len, isDark, showLabels) {
    const p0 = project(origin3D.x, origin3D.y, origin3D.z);
    const axes = [
      { v: [len, 0, 0], c: isDark ? '#FB7185' : '#E11D48', lbl: 'u_x' },
      { v: [0, len, 0], c: isDark ? '#34D399' : '#059669', lbl: 'u_y' },
      { v: [0, 0, len], c: isDark ? '#38BDF8' : '#1D4ED8', lbl: 'u_z' }
    ];
    axes.forEach(a => {
      const p1 = project(origin3D.x + a.v[0], origin3D.y + a.v[1], origin3D.z + a.v[2]);
      drawArrow3D(ctx, p0.sx, p0.sy, p1.sx, p1.sy, a.c, 2.0, 6.5);
      if (showLabels) {
        ctx.fillStyle = a.c;
        ctx.font = '700 9.5px "Geist Mono", "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(a.lbl, p1.sx + (p1.sx >= p0.sx ? 9 : -9), p1.sy + (p1.sy >= p0.sy ? 9 : -5));
      }
    });
  }

  /* ---------- Main 60 FPS 3D Graphics Viewport Renderer ---------- */
  function draw() {
    const c = document.getElementById('wb3Canvas');
    if (!c || document.hidden) return;
    const sec = document.getElementById('mode-workbench3d');
    if (sec && !sec.classList.contains('active')) return;

    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const isDark = isDarkTheme();

    // Flat B4 Engineering Backdrop (Day Mode crisp drafting slate vs Obsidian Night Mode #121214)
    ctx.fillStyle = isDark ? '#121214' : '#F4F5F7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 28; x < w; x += 28) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 28; y < h; y += 28) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    const mesh = wb3.mesh;
    if (!mesh || !mesh.nodes.length) return;
    const sol = wb3.solution && !wb3.solution.singular ? wb3.solution : null;
    const isResults = wb3.stage === 'results' && !!sol;

    // 0% -> 100% smooth elastic load ramp (respects prefers-reduced-motion)
    const canAnim = wb3.animOn && isResults && !prefersReducedMotion();
    if (canAnim) wb3.t += 0.028;
    const loadRamp = canAnim ? (0.5 - 0.5 * Math.cos(wb3.t * 1.55)) : 1.0;

    // Bounding center & radius
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    mesh.nodes.forEach(n => {
      if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
      if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
    });
    const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
    const rad = Math.max(0.05, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5);

    const cosY = Math.cos(wb3.cam.yaw), sinY = Math.sin(wb3.cam.yaw);
    const cosP = Math.cos(wb3.cam.pitch), sinP = Math.sin(wb3.cam.pitch);
    const cxPx = w * 0.46, cyPx = h * 0.53;
    const fovScale = Math.min(w - 170, h - 90) * 0.58 * wb3.cam.zoom / rad;

    const project = (x, y, z) => {
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const x1 = dx * cosY - dz * sinY;
      const z1 = dx * sinY + dz * cosY;
      const y2 = dy * cosP - z1 * sinP;
      const z2 = dy * sinP + z1 * cosP;
      const persp = 3.8 / Math.max(1.2, 3.8 - z2 / (rad * 2.4));
      return { sx: cxPx + x1 * fovScale * persp, sy: cyPx - y2 * fovScale * persp, z: z2, vx: x1, vy: y2 };
    };

    const maxD = sol ? Math.max(1e-7, sol.maxDispMm / 1000) : 1;
    let baseScale = 0;
    if (isResults) {
      if (wb3.scaleMode === 'true') baseScale = 1.0;
      else if (wb3.scaleMode === '10x') baseScale = 10.0;
      else if (wb3.scaleMode === '30x') baseScale = 30.0;
      else baseScale = ((rad * 0.22) / maxD) * wb3.defScale;
    }
    const defVis = isResults ? baseScale * loadRamp : 0;

    // Undeformed ghost wireframe (available whenever toggled ON in Results or with Explode)
    if (wb3.showGhost && (isResults || wb3.explode > 0.001)) {
      ctx.strokeStyle = isDark ? 'rgba(245,245,245,0.22)' : 'rgba(15,23,42,0.24)';
      ctx.lineWidth = 0.85;
      ctx.setLineDash([3, 3]);
      mesh.voxelFaces.forEach(vf => {
        const pts = vf.nodes.map(ni => project(mesh.nodes[ni].x, mesh.nodes[ni].y, mesh.nodes[ni].z));
        ctx.beginPath();
        pts.forEach((p, k) => { if (k === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy); });
        ctx.closePath(); ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    // Active contour field metadata (or Mesh Quality View override!)
    let nodalVals = null, minVal = 0, maxVal = 1, unit = 'MPa', invertCol = false, fieldTitle = '';
    if (wb3.showQuality) {
      fieldTitle = '3D ELEMENT MESH QUALITY (0.0 POOR → 1.0 IDEAL)';
      minVal = 0; maxVal = 1; unit = 'QUAL';
    } else if (isResults) {
      const fMap = {
        vm: ['VON MISES STRESS σ_vm', sol.nodalVM, 0, Math.max(1, sol.maxVM), 'MPa', false],
        disp: ['TOTAL 3D DEFORMATION |u|', sol.nodalDispMm, 0, Math.max(0.001, sol.maxDispMm), 'mm', false],
        sig1: ['MAX PRINCIPAL STRESS σ₁', sol.nodalSig1, Math.min(0, sol.minSig1), Math.max(1, sol.maxSig1), 'MPa', false],
        fos: ['SAFETY FACTOR (Sy / σ_vm)', sol.nodalFoS, 0.5, 10, 'FoS', true],
        sxx: ['AXIAL STRESS σ_xx', sol.nodalSxx, -Math.max(1, sol.maxSxx), Math.max(1, sol.maxSxx), 'MPa', false],
        syy: ['VERTICAL STRESS σ_yy', sol.nodalSyy, -Math.max(1, sol.maxSyy), Math.max(1, sol.maxSyy), 'MPa', false],
        szz: ['DEPTH STRESS σ_zz', sol.nodalSzz, -Math.max(1, sol.maxSzz), Math.max(1, sol.maxSzz), 'MPa', false],
        tau: ['3D SHEAR MAGNITUDE |τ|', sol.nodalTau, 0, Math.max(1, sol.maxTau), 'MPa', false],
        uy: ['VERTICAL DISP u_y', sol.nodalUyMm, -Math.max(0.001, sol.maxAbsUyMm), Math.max(0.001, sol.maxAbsUyMm), 'mm', false]
      };
      [fieldTitle, nodalVals, minVal, maxVal, unit, invertCol] = fMap[wb3.field] || fMap.vm;
    }

    // Build visible face list — Explode 3D works in ALL stages (0..42%)!
    const useExplode = wb3.explode > 0.001;
    const useClip = isResults && wb3.clipX < 99.5;
    const xCutoff = minX + (maxX - minX) * (wb3.clipX / 100);

    // Map sorted node-set -> voxelFace so CAD/Setup picking still works even when exploded
    const vfLookup = new Map();
    if (wb3.stage === 'cad' || wb3.stage === 'setup') {
      mesh.voxelFaces.forEach(vf => {
        vfLookup.set(vf.nodes.slice().sort((a, b) => a - b).join(','), vf);
      });
    }

    let sourceFaces = [];
    if (useExplode || useClip) {
      const fMap = new Map();
      mesh.elements.forEach((el, ei) => {
        if (useClip && el.cx > xCutoff) return;
        const locals = el.type === 'tet4' ? TET_FACE_LOCALS : HEX_FACE_LOCALS;
        locals.forEach(loc => {
          const fn = loc.map(k => el.nodes[k]);
          if (useExplode) {
            const vf = vfLookup.size ? vfLookup.get(fn.slice().sort((a, b) => a - b).join(',')) : null;
            sourceFaces.push({
              nodes: fn, elemIdx: ei, cx: el.cx, cy: el.cy, cz: el.cz,
              faceKey: vf ? vf.faceKey : undefined, vf: vf || undefined
            });
          } else {
            const key = fn.slice().sort((a, b) => a - b).join(',');
            if (fMap.has(key)) fMap.delete(key);
            else fMap.set(key, { nodes: fn, elemIdx: ei, cx: el.cx, cy: el.cy, cz: el.cz });
          }
        });
      });
      if (!useExplode) fMap.forEach(v => sourceFaces.push(v));
    } else if (wb3.stage === 'cad' || wb3.stage === 'setup') {
      sourceFaces = mesh.voxelFaces.map(vf => {
        const el = mesh.elements[vf.vi] || mesh.elements[0];
        return { nodes: vf.nodes, elemIdx: vf.vi, faceKey: vf.faceKey, vf, cx: el ? el.cx : cx, cy: el ? el.cy : cy, cz: el ? el.cz : cz };
      });
    } else {
      sourceFaces = mesh.surfFaces;
    }

    // Hover coplanar group set (for Stage 4 setup & Stage 1 CAD preview)
    const hoverGroupSet = new Set();
    if (wb3.hoverFace && wb3.hoverFace.vf) {
      if (wb3.stage === 'setup') {
        getCoplanarFaces(wb3.hoverFace.vf).forEach(f => hoverGroupSet.add(f.faceKey));
      } else if (wb3.stage === 'cad') {
        hoverGroupSet.add(wb3.hoverFace.vf.faceKey);
      }
    }

    const expFactor = useExplode ? wb3.explode : 0;
    const elemDeformedCorners = (el) => {
      const ex = expFactor ? (el.cx - cx) * expFactor : 0;
      const ey = expFactor ? (el.cy - cy) * expFactor : 0;
      const ez = expFactor ? (el.cz - cz) * expFactor : 0;
      return el.nodes.map(ni => {
        const n = mesh.nodes[ni];
        return {
          ni,
          x: n.x + (isResults ? sol.u[3 * ni] * defVis : 0) + ex,
          y: n.y + (isResults ? sol.u[3 * ni + 1] * defVis : 0) + ey,
          z: n.z + (isResults ? sol.u[3 * ni + 2] * defVis : 0) + ez
        };
      });
    };

    const renderList = sourceFaces.map(sf => {
      const ex = expFactor ? (sf.cx - cx) * expFactor : 0;
      const ey = expFactor ? (sf.cy - cy) * expFactor : 0;
      const ez = expFactor ? (sf.cz - cz) * expFactor : 0;
      const pts = sf.nodes.map(ni => {
        const n = mesh.nodes[ni];
        const ux = isResults ? sol.u[3 * ni] * defVis : 0;
        const uy = isResults ? sol.u[3 * ni + 1] * defVis : 0;
        const uz = isResults ? sol.u[3 * ni + 2] * defVis : 0;
        return project(n.x + ux + ex, n.y + uy + ey, n.z + uz + ez);
      });
      let zAvg = 0;
      pts.forEach(p => { zAvg += p.z; });
      zAvg /= pts.length;

      const ax = pts[1].vx - pts[0].vx, ay = pts[1].vy - pts[0].vy, az = pts[1].z - pts[0].z;
      const bx = pts[2].vx - pts[0].vx, by = pts[2].vy - pts[0].vy, bz = pts[2].z - pts[0].z;
      const nxv = ay * bz - az * by, nyv = az * bx - ax * bz, nzv = ax * by - ay * bx;
      const nLen = Math.hypot(nxv, nyv, nzv) || 1;
      const dot = Math.abs((nxv * -0.35 + nyv * 0.55 + nzv * 0.76) / nLen);

      let val = 0;
      if (isResults && nodalVals) {
        sf.nodes.forEach(ni => { val += nodalVals[ni]; });
        val /= sf.nodes.length;
      }
      return { sf, pts, zAvg, val, shade: 0.72 + 0.28 * dot };
    });

    renderList.sort((a, b) => a.zAvg - b.zAvg);
    wb3.lastRenderedFaces = renderList;

    const inspectedIdx = wb3.selectedElemIdx !== null
      ? wb3.selectedElemIdx
      : ((wb3.stage !== 'cad' && wb3.stage !== 'setup' && wb3.hoverFace) ? wb3.hoverFace.elemIdx : null);

    const span = Math.max(1e-9, maxVal - minVal);
    const matFill = MAT_TINTS[wb3.matKey] || '#64748B';
    const qualPerElem = wb3.meshQuality && wb3.meshQuality.perElem ? wb3.meshQuality.perElem : null;

    // Make faces slightly translucent when Gauss Points lens is ON so internal 2x2x2 Gauss cubes shine through!
    const faceAlpha = wb3.showGauss ? 0.56 : 1.0;

    for (let i = 0; i < renderList.length; i++) {
      const r = renderList[i];
      const sf = r.sf;
      let fill = '#3B82F6';
      if (wb3.showQuality && qualPerElem && qualPerElem[sf.elemIdx]) {
        fill = qualityColor(qualPerElem[sf.elemIdx].quality);
      } else if (isResults) {
        fill = contourColor((r.val - minVal) / span, invertCol);
      } else if (wb3.stage === 'material') {
        fill = matFill;
      } else if (wb3.stage === 'mesh') {
        fill = wb3.elemType === 'tet4' ? '#0D9488' : '#2563EB';
      } else if (wb3.stage === 'setup') {
        const bc = sf.faceKey ? wb3.faceBCs[sf.faceKey] : null;
        if (bc && bc.fix) fill = '#D97706';
        else if (bc && (bc.rollerX || bc.rollerY || bc.rollerZ)) fill = '#059669';
        else if (bc && (bc.force || bc.pressure || bc.torque)) fill = '#E11D48';
        else fill = isDark ? '#3F3F46' : '#64748B';
      } else {
        fill = '#0284C7';
      }

      const isSelectedEl = inspectedIdx !== null && sf.elemIdx === inspectedIdx;
      const isHovered = (sf.faceKey && hoverGroupSet.has(sf.faceKey)) || isSelectedEl;

      ctx.save();
      ctx.globalAlpha = isSelectedEl && (wb3.showGauss || wb3.selectedElemIdx !== null) ? 0.42 : faceAlpha;
      ctx.fillStyle = fill;
      ctx.beginPath();
      r.pts.forEach((p, k) => { if (k === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.fill();

      if (r.shade < 0.96) {
        ctx.fillStyle = `rgba(10,14,26,${((1 - r.shade) * (isDark ? 0.90 : 0.62)).toFixed(2)})`;
        ctx.fill();
      }
      if (isHovered) {
        ctx.fillStyle = wb3.stage === 'cad' && wb3.cadTool === 'carve'
          ? 'rgba(244,63,94,0.42)'
          : (isDark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.34)');
        ctx.fill();
      }
      ctx.restore();

      const wireDefault = isDark
        ? ((wb3.showWire || wb3.stage === 'mesh') ? 'rgba(0,0,0,0.72)' : 'rgba(0,0,0,0.22)')
        : ((wb3.showWire || wb3.stage === 'mesh') ? 'rgba(15,23,42,0.58)' : 'rgba(15,23,42,0.18)');
      ctx.strokeStyle = isHovered ? (isDark ? '#F8FAFC' : '#0F172A') : wireDefault;
      ctx.lineWidth = isHovered ? 2.0 : ((wb3.showWire || wb3.stage === 'mesh') ? 1.0 : 0.55);
      ctx.stroke();
    }

    // Global 8 Gauss Points Overlay when "Show 8 Gauss Points" toggle is ON
    if (wb3.showGauss) {
      const maxElemsDraw = Math.min(mesh.elements.length, 160);
      for (let ei = 0; ei < maxElemsDraw; ei++) {
        const el = mesh.elements[ei];
        if (useClip && el.cx > xCutoff) continue;
        const corners = elemDeformedCorners(el);
        const gPts = getElementGaussPoints3D(el, corners);
        const isFocus = ei === inspectedIdx;
        gPts.forEach(gp => {
          const pg = project(gp.x, gp.y, gp.z);
          ctx.fillStyle = isFocus ? '#FACC15' : '#F59E0B';
          ctx.strokeStyle = isDark ? '#000000' : '#FFFFFF';
          ctx.lineWidth = isFocus ? 1.4 : 0.8;
          ctx.beginPath();
          ctx.arc(pg.sx, pg.sy, isFocus ? 3.8 : 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
    }

    // Global 3D Nodes & DOF Triads Overlay when "3D Nodes & DOFs" toggle is ON
    if (wb3.showNodesDOF) {
      const drawnNodes = new Set();
      mesh.elements.forEach(el => {
        if (useClip && el.cx > xCutoff) return;
        const corners = elemDeformedCorners(el);
        corners.forEach(co => {
          if (drawnNodes.has(co.ni)) return;
          drawnNodes.add(co.ni);
          const p = project(co.x, co.y, co.z);
          ctx.fillStyle = isDark ? '#E4E4E7' : '#0F172A';
          ctx.strokeStyle = isDark ? '#000000' : '#FFFFFF';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      });
      // Draw crisp RGB 3D DOF Triads (u_x, u_y, u_z) at key structural nodes (max disp tip + root corner)
      const dofLen = rad * 0.22;
      const tipNodeIdx = sol ? sol.maxDispNode : (mesh.nodes.length - 1);
      const tipN = mesh.nodes[tipNodeIdx];
      if (tipN) {
        const tipPos = {
          x: tipN.x + (isResults ? sol.u[3 * tipNodeIdx] * defVis : 0),
          y: tipN.y + (isResults ? sol.u[3 * tipNodeIdx + 1] * defVis : 0),
          z: tipN.z + (isResults ? sol.u[3 * tipNodeIdx + 2] * defVis : 0)
        };
        drawDOFTriadAt(ctx, tipPos, project, dofLen, isDark, true);
      }
      // Label a compact subset of corner nodes so viewport remains ultra-readable
      const stride = Math.max(1, Math.ceil(mesh.nodes.length / 18));
      ctx.font = '600 8.5px "Geist Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      for (let i = 0; i < mesh.nodes.length; i += stride) {
        const n = mesh.nodes[i];
        if (useClip && n.x > xCutoff) continue;
        const p = project(
          n.x + (isResults ? sol.u[3 * i] * defVis : 0),
          n.y + (isResults ? sol.u[3 * i + 1] * defVis : 0),
          n.z + (isResults ? sol.u[3 * i + 2] * defVis : 0)
        );
        ctx.fillStyle = isDark ? 'rgba(245,245,245,0.78)' : 'rgba(15,23,42,0.78)';
        ctx.fillText(`N${i}`, p.sx + 4, p.sy - 3);
      }
    }

    // Inspected / Selected 3D Element Deep X-Ray Overlay (Bright Wireframe + Node IDs + RGB DOF Triad + 8 Internal Gauss Points!)
    if (inspectedIdx !== null && mesh.elements[inspectedIdx]) {
      const el = mesh.elements[inspectedIdx];
      const corners = elemDeformedCorners(el);
      const projCorners = corners.map(co => ({ ...co, p: project(co.x, co.y, co.z) }));
      const edges = el.type === 'tet4' ? TET_EDGES : HEX_EDGES;

      // 1. Bright full-3D wireframe edges
      ctx.save();
      ctx.strokeStyle = isDark ? '#38BDF8' : '#1D4ED8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      edges.forEach(([a, b]) => {
        if (!projCorners[a] || !projCorners[b]) return;
        ctx.moveTo(projCorners[a].p.sx, projCorners[a].p.sy);
        ctx.lineTo(projCorners[b].p.sx, projCorners[b].p.sy);
      });
      ctx.stroke();

      // 2. Exact 8 Internal 2x2x2 Gauss Integration Points (or 1 TET4 Centroid)
      const gPts = getElementGaussPoints3D(el, corners);
      const projG = gPts.map(gp => project(gp.x, gp.y, gp.z));
      if (projG.length === 8) {
        // Draw dashed inner 2x2x2 Gauss lattice cube so 3D interior depth is crystal clear!
        ctx.strokeStyle = isDark ? 'rgba(251,191,36,0.65)' : 'rgba(217,119,6,0.72)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        HEX_EDGES.forEach(([a, b]) => {
          ctx.moveTo(projG[a].sx, projG[a].sy);
          ctx.lineTo(projG[b].sx, projG[b].sy);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }
      projG.forEach(pg => {
        ctx.fillStyle = isDark ? '#FBBF24' : '#D97706';
        ctx.strokeStyle = isDark ? '#000000' : '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(pg.sx, pg.sy, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath(); ctx.arc(pg.sx - 1, pg.sy - 1, 1.3, 0, Math.PI * 2); ctx.fill();
      });

      // 3. Numbered Corner Nodes
      projCorners.forEach((pc, localIdx) => {
        ctx.fillStyle = localIdx === 0 ? '#F43F5E' : (isDark ? '#F8FAFC' : '#0F172A');
        ctx.strokeStyle = isDark ? '#000000' : '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(pc.p.sx, pc.p.sy, 4.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.font = '700 9px "Geist Mono", "JetBrains Mono", monospace';
        ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
        ctx.textAlign = 'left';
        ctx.fillText(`N${pc.ni}`, pc.p.sx + 5, pc.p.sy - 4);
      });

      // 4. RGB 3D DOF Triad (u_x, u_y, u_z) on Lead Corner Node
      if (corners[0]) {
        drawDOFTriadAt(ctx, corners[0], project, rad * 0.24, isDark, true);
      }
      ctx.restore();
    }

    // Draw 3D BC Pins & Force / Pressure / Torque Vectors in Setup & Results stages
    if (wb3.stage === 'setup' || isResults) {
      mesh.voxelFaces.forEach(vf => {
        const bc = wb3.faceBCs[vf.faceKey];
        if (!bc) return;
        const el = mesh.elements[vf.vi];
        const ex = (expFactor && el) ? (el.cx - cx) * expFactor : 0;
        const ey = (expFactor && el) ? (el.cy - cy) * expFactor : 0;
        const ez = (expFactor && el) ? (el.cz - cz) * expFactor : 0;
        let fx = 0, fy = 0, fz = 0;
        vf.nodes.forEach(ni => {
          const n = mesh.nodes[ni];
          fx += n.x + (isResults ? sol.u[3 * ni] * defVis : 0) + ex;
          fy += n.y + (isResults ? sol.u[3 * ni + 1] * defVis : 0) + ey;
          fz += n.z + (isResults ? sol.u[3 * ni + 2] * defVis : 0) + ez;
        });
        fx /= 4; fy /= 4; fz /= 4;
        const p0 = project(fx, fy, fz);

        if (bc.fix || bc.rollerX || bc.rollerY || bc.rollerZ) {
          ctx.fillStyle = bc.fix ? '#FBBF24' : '#34D399';
          ctx.strokeStyle = isDark ? '#000000' : '#0F172A';
          ctx.lineWidth = 1.2;
          ctx.fillRect(p0.sx - 4, p0.sy - 4, 8, 8);
          ctx.strokeRect(p0.sx - 4, p0.sy - 4, 8, 8);
        }
        if (bc.force) {
          const mag = Math.hypot(bc.force.fx, bc.force.fy, bc.force.fz);
          if (mag > 1e-4) {
            const len = rad * 0.28;
            const p1 = project(fx + (bc.force.fx / mag) * len, fy + (bc.force.fy / mag) * len, fz + (bc.force.fz / mag) * len);
            drawArrow3D(ctx, p0.sx, p0.sy, p1.sx, p1.sy, isDark ? '#FB7185' : '#E11D48');
          }
        }
        if (bc.pressure && Math.abs(bc.pressure) > 1e-4) {
          const sgn = bc.pressure > 0 ? 1 : -1;
          const len = rad * 0.24;
          const pOut = project(fx + vf.normal[0] * len * sgn, fy + vf.normal[1] * len * sgn, fz + vf.normal[2] * len * sgn);
          drawArrow3D(ctx, pOut.sx, pOut.sy, p0.sx, p0.sy, isDark ? '#38BDF8' : '#0284C7');
        }
        if (bc.torque && Math.abs(bc.torque) > 1e-4) {
          const sgn = bc.torque > 0 ? 1 : -1;
          const ry = fy - cy, rz = fz - cz, rLen = Math.hypot(ry, rz) || 1;
          const len = rad * 0.24;
          const p1 = project(fx, fy - (rz / rLen) * len * sgn, fz + (ry / rLen) * len * sgn);
          drawArrow3D(ctx, p0.sx, p0.sy, p1.sx, p1.sy, isDark ? '#C084FC' : '#7C3AED');
        }
      });
    }

    // Auto MAX & MIN 3D Callout Flags (Results Stage)
    if (isResults && wb3.showFlags && sol.elemStress[sol.maxElemIdx]) {
      const elemCentroidPos = (idx) => {
        const el = mesh.elements[idx];
        if (!el) return null;
        const corners = elemDeformedCorners(el);
        let sx = 0, sy = 0, sz = 0;
        corners.forEach(co => { sx += co.x; sy += co.y; sz += co.z; });
        const inv = 1 / Math.max(1, corners.length);
        return project(sx * inv, sy * inv, sz * inv);
      };

      const me = sol.elemStress[sol.maxElemIdx];
      const pm = elemCentroidPos(sol.maxElemIdx) || project(me.cx, me.cy, me.cz);
      drawCalloutTag(ctx, pm.sx, pm.sy, `MAX σ_vm: ${me.vm.toFixed(1)} MPa (E${me.id})`, isDark ? '#FB7185' : '#E11D48', isDark, w, -28);

      const minIdx = typeof sol.minElemIdx === 'number' ? sol.minElemIdx : -1;
      if (minIdx >= 0 && minIdx !== sol.maxElemIdx && sol.elemStress[minIdx]) {
        const mn = sol.elemStress[minIdx];
        const pn = elemCentroidPos(minIdx) || project(mn.cx, mn.cy, mn.cz);
        const sepY = Math.abs(pn.sy - pm.sy) < 28 ? 14 : -26;
        drawCalloutTag(ctx, pn.sx, pn.sy, `MIN σ_vm: ${mn.vm.toFixed(1)} MPa (E${mn.id})`, isDark ? '#34D399' : '#059669', isDark, w, sepY);
      }
    }

    // Live 3D Hover / Selected Probe HUD (Results Stage)
    const hudIdx = (wb3.hoverFace && typeof wb3.hoverFace.elemIdx === 'number') ? wb3.hoverFace.elemIdx : wb3.selectedElemIdx;
    if (isResults && hudIdx !== null && sol.elemStress[hudIdx]) {
      const he = sol.elemStress[hudIdx];
      const hx = 16, hy = 38;
      ctx.fillStyle = isDark ? 'rgba(24,24,24,0.95)' : 'rgba(255,255,255,0.96)';
      ctx.strokeStyle = isDark ? '#60A5FA' : '#1D4ED8';
      ctx.lineWidth = 1.2;
      ctx.fillRect(hx, hy, 236, 76); ctx.strokeRect(hx, hy, 236, 76);
      ctx.fillStyle = isDark ? '#60A5FA' : '#1D4ED8';
      ctx.font = '700 9.5px "Geist Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${wb3.selectedElemIdx === hudIdx ? 'PINNED' : 'PROBE'} · ${sol.elemType.toUpperCase()} ELEM #${he.id} (${sol.gaussCount || 8}-pt)`, hx + 9, hy + 15);
      ctx.fillStyle = isDark ? '#F5F5F5' : '#0F172A';
      ctx.font = '600 9px "Geist Mono", "JetBrains Mono", monospace';
      ctx.fillText(`σ_vm: ${he.vm.toFixed(1)} MPa   σ₁: ${he.sig1.toFixed(1)} MPa`, hx + 9, hy + 32);
      ctx.fillText(`σ_x:${he.sx.toFixed(1)}  σ_y:${he.sy.toFixed(1)}  σ_z:${he.sz.toFixed(1)}`, hx + 9, hy + 48);
      ctx.fillStyle = he.fos < 1.2 ? (isDark ? '#FB7185' : '#E11D48') : (isDark ? '#34D399' : '#059669');
      ctx.fillText(`FoS: ${he.fos >= 99 ? '>99×' : he.fos.toFixed(2) + '×'}   |τ_3D|: ${he.tauMag.toFixed(1)} MPa`, hx + 9, hy + 64);
    }

    // Top Header Banner inside 3D Viewport
    const scaleTag = isResults ? ` · SCALE ${wb3.scaleMode === 'true' ? '1×' : (wb3.scaleMode === 'auto' ? Math.round(baseScale) + '×' : wb3.scaleMode.toUpperCase())}` : '';
    const loadTag = canAnim ? ` · LOAD ${Math.round(loadRamp * 100)}%` : '';
    const stageTitles = {
      cad: `STAGE 1 · 3D CAD PREPROCESSOR (${wb3.L_mm}×${wb3.H_mm}×${wb3.W_mm} mm) · CLICK FACE TO ${wb3.cadTool === 'carve' ? 'CARVE' : 'EXTRUDE'}`,
      material: `STAGE 2 · ENGINEERING DATA · ${getActiveMat().name.toUpperCase()} (E=${wb3.E_GPa} GPa, ν=${wb3.nu.toFixed(2)})`,
      mesh: `STAGE 3 · 3D MESH GENERATOR · ${mesh.elements.length} ${wb3.elemType.toUpperCase()} ELEMENTS (${mesh.nodes.length * 3} DOFs)`,
      setup: `STAGE 4 · 3D BOUNDARY CONDITIONS & LOADS · ACTIVE TOOL: ${wb3.bcTool.toUpperCase()} (${wb3.selectScope.toUpperCase()})`,
      results: `STAGE 5 · 3D POST-PROCESSOR · ${fieldTitle}${scaleTag}${loadTag}${useClip ? ` · CUT X=${wb3.clipX}%` : ''}`
    };
    ctx.fillStyle = isDark ? '#F5F5F5' : '#0F172A';
    ctx.font = '700 10.5px "Geist", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(wb3.showQuality ? `3D MESH QUALITY LENS · ${mesh.elements.length} ${wb3.elemType.toUpperCase()} (${wb3.meshQuality ? wb3.meshQuality.verdict.toUpperCase() : ''})` : (stageTitles[wb3.stage] || ''), 16, 22);

    // Rotating 3D XYZ Triad Gizmo
    const tx = 48, ty = h - 46, tLen = 25;
    [
      { v: [1, 0, 0], c: isDark ? '#FB7185' : '#E11D48', l: 'X' },
      { v: [0, 1, 0], c: isDark ? '#34D399' : '#059669', l: 'Y' },
      { v: [0, 0, 1], c: isDark ? '#38BDF8' : '#1D4ED8', l: 'Z' }
    ].forEach(a => {
      const x1 = a.v[0] * cosY - a.v[2] * sinY;
      const z1 = a.v[0] * sinY + a.v[2] * cosY;
      const y2 = a.v[1] * cosP - z1 * sinP;
      ctx.strokeStyle = a.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + x1 * tLen, ty - y2 * tLen); ctx.stroke();
      ctx.fillStyle = a.c; ctx.font = '700 9px "Geist Mono", "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(a.l, tx + x1 * (tLen + 9), ty - y2 * (tLen + 9) + 3);
    });

    ctx.fillStyle = isDark ? '#A1A1AA' : '#475569';
    ctx.font = '600 9px "Geist Mono", "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ORBIT · SCROLL TO ZOOM · CLICK ELEMENT TO INSPECT 3D NODES, DOFs & 8 GAUSS PTS', 90, h - 14);

    if (isResults || wb3.showQuality) {
      drawColorbar(ctx, w - 76, 54, 16, 320, minVal, maxVal, unit, invertCol, isDark, wb3.showQuality);
    }
  }

  function drawArrow3D(ctx, x0, y0, x1, y1, color, width, headLen) {
    const hl = headLen || 7.5;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 2.2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const ang = Math.atan2(y1 - y0, x1 - x0);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - hl * Math.cos(ang - 0.45), y1 - hl * Math.sin(ang - 0.45));
    ctx.lineTo(x1 - hl * Math.cos(ang + 0.45), y1 - hl * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
  }

  /* ---------- Interactive Orbit, Zoom & 3D Face / Element Picking Events ---------- */
  function bindCanvas() {
    const c = document.getElementById('wb3Canvas');
    if (!c || c._wb3Bound) return;
    c._wb3Bound = true;

    const toCanvasXY = (e) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
    };

    const pickFrontFace = (px, py) => {
      const list = wb3.lastRenderedFaces;
      for (let i = list.length - 1; i >= 0; i--) {
        if (pointInScreenPoly(px, py, list[i].pts)) return list[i].sf;
      }
      return null;
    };

    c.addEventListener('mousedown', (e) => {
      wb3.cam.dragging = true;
      wb3.cam.lx = e.clientX; wb3.cam.ly = e.clientY;
      wb3.cam.downX = e.clientX; wb3.cam.downY = e.clientY;
      wb3.cam.moved = 0;
    });

    window.addEventListener('mouseup', (e) => {
      if (!wb3.cam.dragging) return;
      wb3.cam.dragging = false;
      if (wb3.cam.moved <= 5) {
        const [px, py] = toCanvasXY(e);
        if (px >= 0 && px <= c.width && py >= 0 && py <= c.height) {
          handleFaceClick(pickFrontFace(px, py));
        }
      }
    });

    c.addEventListener('mousemove', (e) => {
      if (wb3.cam.dragging) {
        const dx = e.clientX - wb3.cam.lx, dy = e.clientY - wb3.cam.ly;
        wb3.cam.moved += Math.hypot(dx, dy);
        wb3.cam.yaw += dx * 0.011;
        wb3.cam.pitch = Math.max(-1.25, Math.min(1.25, wb3.cam.pitch + dy * 0.011));
        wb3.cam.lx = e.clientX; wb3.cam.ly = e.clientY;
        return;
      }
      const [px, py] = toCanvasXY(e);
      const picked = pickFrontFace(px, py);
      wb3.hoverFace = picked;
      if (wb3.selectedElemIdx === null && wb3.stage !== 'cad' && wb3.stage !== 'setup') {
        updateElementTheoryCard(false);
      }
    });

    c.addEventListener('mouseleave', () => {
      wb3.hoverFace = null;
      if (wb3.selectedElemIdx === null) updateElementTheoryCard(false);
    });

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.09;
      wb3.cam.zoom = Math.max(0.65, Math.min(2.1, wb3.cam.zoom * factor));
    }, { passive: false });

    // Theme switch & viewport visibility/resize live redraw for canvas + analytics charts
    window.addEventListener('ks-theme-change', () => {
      renderAnalyticsCharts();
      draw();
    });
    window.addEventListener('resize', () => {
      const sec = document.getElementById('mode-workbench3d');
      if (sec && sec.classList.contains('active')) {
        renderAnalyticsCharts();
        draw();
      }
    });
  }

  function handleFaceClick(sf) {
    if (!sf) {
      if (wb3.stage !== 'cad' && wb3.stage !== 'setup' && wb3.selectedElemIdx !== null) {
        wb3.selectedElemIdx = null;
        updateElementTheoryCard(true);
        draw();
      }
      return;
    }

    if (wb3.stage === 'cad') {
      if (!sf.vf) return;
      const vf = sf.vf;
      wb3.undoStack.push(JSON.stringify({ voxels: wb3.voxels, nx: wb3.nx, ny: wb3.ny, nz: wb3.nz }));
      if (wb3.undoStack.length > 20) wb3.undoStack.shift();

      if (wb3.cadTool === 'carve') {
        if (wb3.voxels.length > 1) {
          wb3.voxels = wb3.voxels.filter(v => !(v.ix === vf.ix && v.iy === vf.iy && v.iz === vf.iz));
          rebuildMesh(false, { markMeshDirty: true, markSolDirty: true });
          const cd = buildSolverConsoleData(null);
          wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
          refreshUI();
        }
      } else if (wb3.cadTool === 'add') {
        const nxNew = vf.ix + vf.normal[0];
        const nyNew = vf.iy + vf.normal[1];
        const nzNew = vf.iz + vf.normal[2];
        if (nxNew >= 0 && nxNew < wb3.nx + 1 && nyNew >= 0 && nyNew < wb3.ny + 1 && nzNew >= 0 && nzNew < wb3.nz + 1) {
          const exists = wb3.voxels.some(v => v.ix === nxNew && v.iy === nyNew && v.iz === nzNew);
          if (!exists && wb3.voxels.length < 75) {
            wb3.voxels.push({ ix: nxNew, iy: nyNew, iz: nzNew });
            if (nxNew >= wb3.nx) wb3.nx = nxNew + 1;
            if (nyNew >= wb3.ny) wb3.ny = nyNew + 1;
            if (nzNew >= wb3.nz) wb3.nz = nzNew + 1;
            rebuildMesh(false, { markMeshDirty: true, markSolDirty: true });
            const cd = buildSolverConsoleData(null);
            wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
            refreshUI();
          }
        }
      }
    } else if (wb3.stage === 'setup') {
      if (!sf.vf) return;
      applyBCToFaces(getCoplanarFaces(sf.vf));
    } else if (typeof sf.elemIdx === 'number') {
      // Results, Mesh, or Material stage: pin & inspect this exact 3D element!
      wb3.selectedElemIdx = sf.elemIdx;
      updateElementTheoryCard(true);
      draw();
    }
  }

  /* ---------- Export 3D CSV & JSON Reports ---------- */
  function exportCSV() {
    const sol = wb3.solution;
    if (!sol || sol.singular) return;
    const rows = [
      ['3D Solid FEA Report', 'kapushenoy.com/fem', `Preset: ${wb3.preset}`, `Elem: ${sol.elemType.toUpperCase()}`],
      ['Elem #', 'sigma_xx (MPa)', 'sigma_yy (MPa)', 'sigma_zz (MPa)', 'tau_xy', 'tau_yz', 'tau_zx', 'Principal_1 (MPa)', 'Von_Mises (MPa)', 'FoS']
    ];
    sol.elemStress.forEach(e => {
      rows.push([e.id, e.sx.toFixed(2), e.sy.toFixed(2), e.sz.toFixed(2), e.txy.toFixed(2), e.tyz.toFixed(2), e.tzx.toFixed(2), e.sig1.toFixed(2), e.vm.toFixed(2), e.fos.toFixed(2)]);
    });
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kapushenoy_3d_fea_${wb3.preset}_${sol.elemType}.csv`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function exportJSON() {
    const sol = wb3.solution;
    if (!sol || sol.singular) return;
    const report = {
      studio: 'kapushenoy.com/fem — ANSYS-Style 3D Solid FEA Workbench',
      exportedAt: new Date().toISOString(),
      geometry: {
        preset: wb3.preset,
        name: PRESETS_3D[wb3.preset]?.name || wb3.preset,
        dimensionsMm: { L: wb3.L_mm, H: wb3.H_mm, W: wb3.W_mm },
        grid: { nx: wb3.nx, ny: wb3.ny, nz: wb3.nz, biasX: wb3.biasX },
        voxels: wb3.voxels.length
      },
      material: getActiveMat(),
      meshQuality: wb3.meshQuality ? {
        verdict: wb3.meshQuality.verdict,
        avgQuality: wb3.meshQuality.avgQuality,
        minAR: wb3.meshQuality.minAR,
        avgAR: wb3.meshQuality.avgAR,
        maxAR: wb3.meshQuality.maxAR,
        avgSkew: wb3.meshQuality.avgSkew
      } : null,
      solverDiagnostics: {
        elemType: sol.elemType.toUpperCase(),
        nElem: sol.nElem,
        nNodes: sol.nNodes,
        ndof: sol.ndof,
        gaussCountPerElem: sol.gaussCount,
        solveTimeMs: sol.solveTimeMs,
        strainEnergyJ: sol.strainEnergyJ,
        eqResidualN: sol.eqResidualN,
        minDetJ: sol.minDetJ,
        sumAppliedN: sol.sumApplied,
        sumReactionsN: sol.sumReactions
      },
      summary: {
        maxVonMisesMPa: sol.maxVM,
        maxPrincipal1MPa: sol.maxSig1,
        maxDispMm: sol.maxDispMm,
        minFoS: sol.minFoS,
        massKg: sol.massKg,
        maxElemId: sol.maxElemIdx + 1,
        minElemId: (sol.minElemIdx || 0) + 1
      },
      elementStressMPa: sol.elemStress,
      elementStrains: sol.elemStrains,
      elementVolumesM3: sol.elemVolumes,
      convergenceStudy: wb3.convPoints
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kapushenoy_3d_fea_${wb3.preset}_${sol.elemType}.json`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function init() {
    bindCanvas();
    loadPreset('wingbox');
    (function loop() {
      draw();
      requestAnimationFrame(loop);
    })();
  }

  return {
    init, loadPreset, solve3D, runConvergence3D, exportCSV, exportJSON, applyQuickFace,
    redrawAnalytics: renderAnalyticsCharts,
    goStage(s) { wb3.stage = s; refreshUI(); },
    setCadTool(t) { wb3.cadTool = t; refreshUI(); },
    setDim(k, v) {
      wb3[k] = parseFloat(v);
      rebuildMesh(false, { markMeshDirty: true, markSolDirty: true });
      const cd = buildSolverConsoleData(null);
      wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
      refreshUI();
    },
    undoCad() {
      if (!wb3.undoStack.length) return;
      const prev = JSON.parse(wb3.undoStack.pop());
      wb3.voxels = prev.voxels; wb3.nx = prev.nx; wb3.ny = prev.ny; wb3.nz = prev.nz;
      rebuildMesh(false, { markMeshDirty: true, markSolDirty: true });
      refreshUI();
    },
    resetCad() {
      wb3.voxels = makeVoxels(wb3.preset, wb3.nx, wb3.ny, wb3.nz);
      rebuildMesh(true, { markMeshDirty: true, markSolDirty: true });
      refreshUI();
    },
    setMaterial(k) { setMaterial(k, false); },
    setMatProp(k, v) {
      wb3[k] = parseFloat(v);
      wb3.solution = null;
      wb3.solDirty = true;
      const cd = buildSolverConsoleData(null);
      wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
      refreshUI();
    },
    setElemType(t) {
      wb3.elemType = t;
      wb3.convPoints = [];
      rebuildMesh(false, { markMeshDirty: true, markSolDirty: true });
      const cd = buildSolverConsoleData(null);
      wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
      refreshUI();
    },
    setGrid(axis, v) {
      wb3[axis] = Math.round(parseFloat(v));
      while ((wb3.nx + 1) * (wb3.ny + 1) * (wb3.nz + 1) > 150) {
        if (axis !== 'nx' && wb3.nx > 2) wb3.nx--;
        else if (axis !== 'ny' && wb3.ny > 2) wb3.ny--;
        else if (axis !== 'nz' && wb3.nz > 2) wb3.nz--;
        else break;
      }
      wb3.voxels = makeVoxels(wb3.preset, wb3.nx, wb3.ny, wb3.nz);
      rebuildMesh(true, { markMeshDirty: true, markSolDirty: true });
      const cd = buildSolverConsoleData(null);
      wb3.consoleLogs = cd.lines; wb3.consoleSummary = cd.summary;
      refreshUI();
    },
    setBiasX(v) {
      wb3.biasX = parseFloat(v);
      rebuildMesh(false, { markMeshDirty: true, markSolDirty: true });
      refreshUI();
    },
    setMeshSizingPreset(mode) {
      const need3 = ['wingbox', 'hollowTube', 'ibeam', 'cchannel', 'tbeam', 'steppedShaft', 'turbineBlade', 'landingGear', 'pressurePipe', 'spaceFrame'].includes(wb3.preset);
      const minYZ = need3 ? 3 : 2;
      const minY = wb3.preset === 'craneHook' || wb3.preset === 'landingGear' ? 4 : minYZ;
      const minZ = wb3.preset === 'ribbedPlate' ? 3 : minYZ;
      if (mode === 'coarse') { wb3.nx = 3; wb3.ny = minY; wb3.nz = minZ; wb3.biasX = 1.0; }
      else if (mode === 'balanced') { wb3.nx = 5; wb3.ny = minY; wb3.nz = minZ; wb3.biasX = 1.0; }
      else if (mode === 'fineSpan') { wb3.nx = 7; wb3.ny = minY; wb3.nz = need3 ? 3 : minZ; wb3.biasX = 1.45; }
      else if (mode === 'fineSec') { wb3.nx = 4; wb3.ny = Math.max(4, minY); wb3.nz = 3; wb3.biasX = 1.0; }
      while ((wb3.nx + 1) * (wb3.ny + 1) * (wb3.nz + 1) > 150) {
        if (wb3.nx > 3) wb3.nx--;
        else if (wb3.nz > minZ) wb3.nz--;
        else if (wb3.ny > minY) wb3.ny--;
        else break;
      }
      wb3.voxels = makeVoxels(wb3.preset, wb3.nx, wb3.ny, wb3.nz);
      rebuildMesh(true, { markMeshDirty: true, markSolDirty: true });
      refreshUI();
    },
    setPresetCat(cat) {
      wb3.presetCat = cat || 'all';
      renderInspector();
    },
    getPresetKeys() {
      return Object.keys(PRESETS_3D);
    },
    setExplode(v) {
      wb3.explode = Math.max(0, Math.min(0.42, parseFloat(v) || 0));
      const pct = `${Math.round(wb3.explode * 100)}%`;
      const tbInp = document.getElementById('wb3ToolbarExplode');
      const tbVal = document.getElementById('wb3ToolbarExpVal');
      const inspInp = document.getElementById('wb3InspExplode');
      const inspVal = document.getElementById('wb3_exp');
      if (tbInp && Math.abs(parseFloat(tbInp.value) - wb3.explode) > 1e-4) tbInp.value = String(wb3.explode);
      if (tbVal) tbVal.textContent = pct;
      if (inspInp && Math.abs(parseFloat(inspInp.value) - wb3.explode) > 1e-4) inspInp.value = String(wb3.explode);
      if (inspVal) inspVal.textContent = pct;
      draw();
    },
    toggleTheoryFlag(k) {
      wb3[k] = !wb3[k];
      renderTheoryToolbar();
      renderInspector();
      draw();
    },
    setScaleMode(mode) {
      wb3.scaleMode = mode;
      renderTheoryToolbar();
      renderInspector();
      draw();
    },
    inspectElement(idx) {
      wb3.selectedElemIdx = (typeof idx === 'number' && wb3.mesh && wb3.mesh.elements[idx]) ? idx : null;
      updateElementTheoryCard(true);
      draw();
    },
    setBCTool(t) { wb3.bcTool = t; refreshUI(); },
    setScope(s) { wb3.selectScope = s; refreshUI(); },
    setForceComp(c, v) { wb3.forceVec[c] = parseFloat(v); refreshUI(); },
    setLoadVal(k, v) { wb3[k] = parseFloat(v); wb3.solution = null; wb3.solDirty = true; refreshUI(); },
    clearAllBCs() { wb3.faceBCs = {}; wb3.gravityG = 0; wb3.solution = null; wb3.solDirty = true; refreshUI(); },
    restorePresetBCs() {
      const pr = PRESETS_3D[wb3.preset];
      if (pr && wb3.mesh) wb3.faceBCs = pr.defaultBCs(wb3.mesh.voxelFaces, wb3.nx, wb3.ny, wb3.nz);
      wb3.solution = null; wb3.solDirty = true; refreshUI();
    },
    setField(f) { wb3.field = f; wb3.showQuality = false; refreshUI(); },
    setPost(k, v) {
      wb3[k] = parseFloat(v);
      if (k === 'defScale') {
        wb3.scaleMode = 'auto';
        const el = document.getElementById('wb3_def');
        if (el) el.textContent = `${wb3.defScale.toFixed(1)}× (Auto)`;
        renderTheoryToolbar();
      } else if (k === 'clipX') {
        const el = document.getElementById('wb3_clip');
        if (el) el.textContent = `${wb3.clipX}%`;
      }
      draw();
    },
    setFlag(k, v) { wb3[k] = !!v; renderTheoryToolbar(); renderInspector(); draw(); },
    toggleAnim() { wb3.animOn = !wb3.animOn; renderTheoryToolbar(); renderInspector(); draw(); },
    setView(v) {
      if (v === 'iso') { wb3.cam.yaw = 0.65; wb3.cam.pitch = 0.32; wb3.cam.zoom = 1.0; }
      else if (v === 'front') { wb3.cam.yaw = 0; wb3.cam.pitch = 0; wb3.cam.zoom = 1.0; }
      else if (v === 'top') { wb3.cam.yaw = 0; wb3.cam.pitch = 1.24; wb3.cam.zoom = 1.0; }
      else if (v === 'side') { wb3.cam.yaw = Math.PI / 2; wb3.cam.pitch = 0; wb3.cam.zoom = 1.0; }
      draw();
    }
  };
})();
