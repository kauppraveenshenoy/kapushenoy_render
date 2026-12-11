/* ============================================================================
 * kapushenoy.com/fem — ANSYS-Style Full 3D Solid FEA Workbench (Pre -> Post)
 * Gives students complete end-to-end control over the 3D FEM pipeline:
 *  Stage 1: 3D Geometry (6 Editable 3D Parts + Dimensions + Add/Carve 3D Voxels)
 *  Stage 2: Engineering Data (5 Alloys + Custom E, nu, Sy, rho + Live 6x6 [D])
 *  Stage 3: 3D Mesh (HEX8 Bricks vs Conforming 5-TET4 + Nx/Ny/Nz + Explode View)
 *  Stage 4: Setup (Click 3D Faces for Fixed/Roller/Force/Pressure/Torque + Gravity)
 *  Stage 5: Solution & Post-Processing (9 Contour Fields, X-Ray Cut Plane,
 *           MAX/MIN Flags, Live Hover Probe, Equilibrium Check & CSV Export)
 * ============================================================================ */

window.FEMWorkbench3D = (function () {
  'use strict';

  const Base = window.FEMSolver;
  const S3 = window.FEMSolver3D;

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

  function fmtNum(v) {
    if (!isFinite(v)) return '0';
    const a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 1e6 || (a > 0 && a < 1e-2)) return v.toExponential(2);
    if (a >= 100) return v.toFixed(1);
    if (a >= 10) return v.toFixed(2);
    return v.toFixed(3);
  }

  const MAT_TINTS = {
    al6061: '#64748B',
    steel: '#475569',
    ti64: '#6366F1',
    cfrp: '#334155',
    copper: '#B45309'
  };

  /* ---------- 12 Editable 3D Engineering Geometries ---------- */
  function makeVoxels(preset, nx, ny, nz) {
    const vox = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        for (let iz = 0; iz < nz; iz++) {
          if (preset === 'wingbox' || preset === 'hollowTube') {
            // Hollow thin-walled closed box/tube: skip interior core cells
            if (ny >= 3 && nz >= 3 && iy > 0 && iy < ny - 1 && iz > 0 && iz < nz - 1) continue;
          } else if (preset === 'lbracket') {
            // 3D L-Bracket cutout in upper-right quadrant
            const cutX = Math.max(1, Math.floor(nx * 0.45));
            const cutY = Math.max(1, Math.floor(ny * 0.45));
            if (ix >= cutX && iy >= cutY) continue;
          } else if (preset === 'ibeam') {
            // 3D I-Beam girder: top & bottom flanges + thin central web
            const midZ = Math.floor(nz / 2);
            const isFlange = iy === 0 || iy === ny - 1;
            const isWeb = iz === midZ;
            if (!isFlange && !isWeb) continue;
          } else if (preset === 'platehole') {
            // 3D Block with central through-hole along Z!
            const mx = (nx - 1) / 2, my = (ny - 1) / 2;
            if (Math.abs(ix - mx) < 0.85 && Math.abs(iy - my) < 0.85 && nx >= 4 && ny >= 3) continue;
          } else if (preset === 'cchannel') {
            // 3D Open C-Channel: top & bottom flanges + back vertical web (iz === 0)
            const isFlange = iy === 0 || iy === ny - 1;
            const isBackWeb = iz === 0;
            if (!isFlange && !isBackWeb) continue;
          } else if (preset === 'tbeam') {
            // 3D T-Section Ribbed Stiffener: wide top skin flange + central vertical web
            const midZ = Math.floor(nz / 2);
            const isTopFlange = iy === ny - 1;
            const isWeb = iz === midZ;
            if (!isTopFlange && !isWeb) continue;
          } else if (preset === 'steppedShaft') {
            // 3D Stepped Drive Shaft: full thick root hub for ix < half, slender center shaft for ix >= half
            const stepX = Math.max(2, Math.floor(nx * 0.45));
            if (ix >= stepX && ny >= 3 && nz >= 3) {
              const midY = Math.floor(ny / 2), midZ = Math.floor(nz / 2);
              if (iy !== midY || iz !== midZ) continue;
            }
          } else if (preset === 'bridgeArch') {
            // 3D Portal Arch Bridge: left & right vertical piers + continuous top deck, open central archway
            const isTopDeck = iy === ny - 1;
            const isPier = ix === 0 || ix === nx - 1;
            if (!isTopDeck && !isPier) continue;
          } else if (preset === 'uClevis') {
            // 3D Forked Clevis Yoke: solid base block splitting into 2 parallel outer prongs along Z
            const splitX = Math.max(1, Math.floor(nx * 0.38));
            if (ix >= splitX && nz >= 3 && iz > 0 && iz < nz - 1) continue;
          }
          vox.push({ ix, iy, iz });
        }
      }
    }
    return vox;
  }

  const PRESETS_3D = {
    wingbox: {
      name: '3D Hollow Wing Torque Box',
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
    }
  };

  /* ---------- Workbench 3D State ---------- */
  const wb3 = {
    stage: 'results', // 'cad' | 'material' | 'mesh' | 'setup' | 'results'
    preset: 'wingbox',
    L_mm: 800, H_mm: 180, W_mm: 240,
    nx: 5, ny: 3, nz: 3,
    biasX: 1.0, // Spanwise mesh grading: 1.0 = uniform, >1 = root-clustered!
    voxels: [],
    undoStack: [],
    cadTool: 'carve', // 'carve' | 'add'
    // Stage 2: Engineering Data (supports custom slider overrides!)
    matKey: 'al6061',
    E_GPa: 69,
    nu: 0.33,
    Sy_MPa: 276,
    rho: 2700,
    // Stage 3: Mesh
    elemType: 'hex8', // 'hex8' | 'tet4'
    explode: 0.0,
    // Stage 4: Setup (BCs & Loads)
    bcTool: 'fix', // 'fix' | 'rollerX' | 'rollerY' | 'rollerZ' | 'force' | 'pressure' | 'torque' | 'clear'
    selectScope: 'plane', // 'plane' (coplanar CAD face) | 'single' (1 element face)
    forceVec: { fx: 0, fy: -25, fz: 0 }, // total kN for clicked group
    pressureMPa: 2.0,
    torqueKNm: 6.0,
    gravityG: 0,
    faceBCs: {},
    // Mesh & Solution
    mesh: null,
    solution: null,
    // Stage 5: Post-Processing
    field: 'vm', // 'vm' | 'disp' | 'sig1' | 'fos' | 'sxx' | 'syy' | 'szz' | 'tau' | 'uy'
    defScale: 1.0,
    clipX: 100, // 20..100 % X-Ray section cut plane!
    showWire: true,
    showGhost: false,
    showFlags: true,
    animOn: true,
    t: 0,
    // 3D Camera & Interactive Picking
    cam: { yaw: 0.68, pitch: 0.28, zoom: 1.0, dragging: false, lx: 0, ly: 0, downX: 0, downY: 0, moved: 0 },
    lastRenderedFaces: [], // Hit-test cache of projected screen polygons (sorted front-to-back)
    hoverFace: null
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

  /* ---------- Rebuild 3D Mesh from Voxels ---------- */
  function rebuildMesh(applyPresetBCs) {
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

    if (applyPresetBCs) {
      const pr = PRESETS_3D[wb3.preset];
      wb3.faceBCs = pr ? pr.defaultBCs(wb3.mesh.voxelFaces, wb3.nx, wb3.ny, wb3.nz) : {};
    } else {
      // Prune stale faceBCs that no longer exist on exterior
      const valid = new Set(wb3.mesh.voxelFaces.map(vf => vf.faceKey));
      Object.keys(wb3.faceBCs).forEach(k => { if (!valid.has(k)) delete wb3.faceBCs[k]; });
    }
    wb3.solution = null;
  }

  /* ---------- Run Real 3D Solid FEA Solve ---------- */
  function solve3D() {
    if (!wb3.mesh) rebuildMesh(false);
    wb3.solution = S3.solveCustomSolid3D({
      mesh: wb3.mesh,
      mat: getActiveMat(),
      faceBCs: wb3.faceBCs,
      gravityG: wb3.gravityG
    });
    wb3.stage = 'results';
    refreshUI();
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
    setMaterial(pr.matKey, true);
    rebuildMesh(true);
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
    if (!silent) refreshUI();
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

  /* ---------- UI Refresh: Project Outline Tree, 4 Metrics, Inspector & Diagnostics ---------- */
  function refreshUI() {
    document.querySelectorAll('#mode-workbench3d .tree-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.stage === wb3.stage);
    });

    const m = wb3.mesh;
    const sol = wb3.solution;
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    const setBadge = (id, t, ok) => {
      const e = document.getElementById(id);
      if (!e) return;
      e.textContent = t;
      e.className = 'tree-badge ' + (ok ? 'ok' : 'pend');
    };

    const bcKeys = Object.keys(wb3.faceBCs);
    const fixFaces = bcKeys.filter(k => wb3.faceBCs[k].fix || wb3.faceBCs[k].rollerX || wb3.faceBCs[k].rollerY || wb3.faceBCs[k].rollerZ).length;
    const loadFaces = bcKeys.filter(k => wb3.faceBCs[k].force || wb3.faceBCs[k].pressure || wb3.faceBCs[k].torque).length;

    setBadge('tb3Cad', `${wb3.voxels.length} Cells`, wb3.voxels.length > 0);
    setBadge('tb3Mat', `${wb3.E_GPa} GPa`, true);
    setBadge('tb3Mesh', m ? `${m.elements.length} ${wb3.elemType.toUpperCase()}` : 'Build', !!m);
    setBadge('tb3Setup', `${fixFaces} Fix · ${loadFaces + (wb3.gravityG ? 1 : 0)} Load`, fixFaces > 0 && (loadFaces > 0 || wb3.gravityG > 0));
    setBadge('tb3Sol', sol && !sol.singular ? 'Solved ✓' : (sol && sol.singular ? 'Singular!' : 'Click Solve'), !!(sol && !sol.singular));

    const stEl = document.getElementById('wb3Status');
    if (sol && !sol.singular) {
      if (stEl) {
        stEl.textContent = `✓ Solved 3D ${sol.elemType.toUpperCase()} (${sol.nElem} Elems · ${sol.ndof} DOFs) in ${sol.solveMs.toFixed(1)} ms`;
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
      if (stEl) { stEl.textContent = `Pre-Processing Stage: ${wb3.stage.toUpperCase()} — Click SOLVE 3D FEA when ready`; stEl.style.color = 'var(--cobalt)'; }
      setTxt('wb3ML_0', '3D Solid Cells'); setTxt('wb3MV_0', `${wb3.voxels.length} Voxels`);
      setTxt('wb3ML_1', '3D Mesh Elements'); setTxt('wb3MV_1', m ? `${m.elements.length} ${wb3.elemType.toUpperCase()}` : '—');
      setTxt('wb3ML_2', 'Nodes / 3D DOFs'); setTxt('wb3MV_2', m ? `${m.nodes.length} · ${m.nodes.length * 3}` : '—');
      setTxt('wb3ML_3', 'Max Aspect Ratio'); setTxt('wb3MV_3', m ? m.maxAspectRatio.toFixed(2) : '—');
    }

    renderInspector();
    renderDiagnosticsDrawer();
  }

  /* ---------- Stage-Specific Right Inspector Panel ---------- */
  function renderInspector() {
    const el = document.getElementById('wb3Inspector');
    if (!el) return;
    const st = wb3.stage;

    if (st === 'cad') {
      const presetOpts = Object.keys(PRESETS_3D).map((k, idx) =>
        `<option value="${k}" ${wb3.preset === k ? 'selected' : ''}>${String(idx + 1).padStart(2, '0')}. ${PRESETS_3D[k].name}</option>`
      ).join('');
      const short3D = {
        wingbox: 'Wing Box', lbracket: 'L-Bracket', block: 'Solid Spar', torsion: 'Torsion Shaft',
        ibeam: 'I-Beam', platehole: 'Block w/ Hole', cchannel: 'C-Channel', tbeam: 'T-Stiffener',
        steppedShaft: 'Stepped Shaft', bridgeArch: 'Arch Bridge', uClevis: 'Clevis Yoke', hollowTube: 'Hollow Tube'
      };
      const presetBtns = Object.keys(PRESETS_3D).map(k =>
        `<button class="mini-pill ${wb3.preset === k ? 'active' : ''}" onclick="FEMWorkbench3D.loadPreset('${k}')">${short3D[k] || k}</button>`
      ).join('');
      el.innerHTML = `
        <div class="fem-sub-lbl">1. Select Editable 3D CAD Part (12 Models)</div>
        <select class="fem-select" style="margin-bottom:8px;" onchange="FEMWorkbench3D.loadPreset(this.value)">${presetOpts}</select>
        <div class="mini-pill-row" style="margin-bottom:10px;">${presetBtns}</div>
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
          <input type="range" min="2" max="4" step="1" value="${wb3.ny}" oninput="FEMWorkbench3D.setGrid('ny', this.value)">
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
          <div class="control-top"><span>Explode 3D Elements</span><code>${Math.round(wb3.explode * 100)}%</code></div>
          <input type="range" min="0" max="0.35" step="0.02" value="${wb3.explode}" oninput="FEMWorkbench3D.setExplode(this.value)">
        </div>
        <div class="mat-props">
          <div><span>Element Type</span><strong>${wb3.elemType === 'hex8' ? 'HEX8 (24×24 [k])' : 'TET4 (12×12 [k])'}</strong></div>
          <div><span>3D Elements / Nodes</span><strong>${nE} Elems / ${nN} Nodes</strong></div>
          <div><span>Total 3D DOFs</span><strong>${nN * 3} (u<sub>x</sub>, u<sub>y</sub>, u<sub>z</sub>)</strong></div>
          <div><span>Max Aspect Ratio</span><strong style="color:${m && m.maxAspectRatio > 5 ? 'var(--red)' : 'var(--green)'};">${m ? m.maxAspectRatio.toFixed(2) : '—'}</strong></div>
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
          <button class="btn ${wb3.bcTool === 'clear' ? 'primary' : ''}" style="${wb3.bcTool === 'clear' ? '' : 'border-color:#F4B9BA;color:var(--red);'}" onclick="FEMWorkbench3D.setBCTool('clear')">Erase Face BC</button>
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
          ${fields.map(([k, lbl]) => `<button class="mini-pill ${wb3.field === k ? 'active' : ''}" onclick="FEMWorkbench3D.setField('${k}')">${lbl}</button>`).join('')}
        </div>
        <div class="control-group">
          <div class="control-top"><span>Deformation Exaggeration</span><code>${wb3.defScale.toFixed(1)}×</code></div>
          <input type="range" min="0" max="3.0" step="0.1" value="${wb3.defScale}" oninput="FEMWorkbench3D.setPost('defScale', this.value)">
        </div>
        <div class="control-group">
          <div class="control-top"><span>3D X-Ray Section Cut (Clip X)</span><code>${wb3.clipX}%</code></div>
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
        <label class="fem-check"><input type="checkbox" ${wb3.showFlags ? 'checked' : ''} onchange="FEMWorkbench3D.setFlag('showFlags',this.checked)"> Show MAX Stress 3D Callout</label>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn" onclick="FEMWorkbench3D.toggleAnim()">${wb3.animOn ? '&#9208; Pause' : '&#9654; Animate'}</button>
          <button class="btn primary" onclick="FEMWorkbench3D.exportCSV()">&#8681; Export 3D CSV</button>
        </div>
        <div class="fem-cad-tip"><strong>Post-Processor Tip:</strong> Hover any 3D face to inspect its live 6-component stress tensor, or drag <strong>X-Ray Section Cut</strong> to slice inside the solid!</div>`;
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
            Mesh: <strong>${sol.nElem} ${sol.elemType.toUpperCase()}</strong> &middot; Nodes: <strong>${sol.nNodes}</strong> &middot; DOFs: <strong>${sol.ndof}</strong> &middot; Min det[J]: <strong>${sol.minDetJ.toExponential(2)} &gt; 0 &#10003;</strong>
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
                <td style="font-weight:700;color:${e.fos < 1.2 ? '#E11D48' : '#1D4ED8'};">${e.vm.toFixed(1)} MPa</td>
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

  /* ---------- Colorbar Renderer ---------- */
  function drawColorbar(ctx, x, y, w, h, minVal, maxVal, unit, invert) {
    for (let i = 0; i < h; i++) {
      ctx.fillStyle = contourColor(1 - i / h, invert);
      ctx.fillRect(x, y + i, w, 2);
    }
    ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#E2E8F0'; ctx.font = '700 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    for (let k = 0; k <= 4; k++) {
      const val = maxVal - (k / 4) * (maxVal - minVal);
      ctx.fillText(val.toFixed(Math.abs(maxVal) < 10 ? 2 : 1), x + w + 6, y + (k / 4) * h + 3);
    }
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 9px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(unit, x + w / 2, y - 8);
  }

  /* ---------- Main 60 FPS 3D Graphics Viewport Renderer ---------- */
  function draw() {
    const c = document.getElementById('wb3Canvas');
    if (!c) return;
    // Skip expensive redraws if Mode 2 isn't active
    const sec = document.getElementById('mode-workbench3d');
    if (sec && !sec.classList.contains('active')) return;

    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;

    // Dark-slate engineering backdrop
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#070E1D'); g.addColorStop(0.55, '#0D172B'); g.addColorStop(1, '#081020');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 28; x < w; x += 28) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 28; y < h; y += 28) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    const mesh = wb3.mesh;
    if (!mesh || !mesh.nodes.length) return;
    const sol = wb3.solution && !wb3.solution.singular ? wb3.solution : null;
    const isResults = wb3.stage === 'results' && !!sol;

    if (wb3.animOn && isResults) wb3.t += 0.032;
    const pulse = (wb3.animOn && isResults) ? (0.55 + 0.45 * Math.sin(wb3.t * 1.8)) : 1.0;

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
    const defVis = isResults ? ((rad * 0.22) / maxD) * wb3.defScale * pulse : 0;

    // Undeformed ghost wireframe (optional in Results stage)
    if (isResults && wb3.showGhost) {
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 0.8;
      mesh.voxelFaces.forEach(vf => {
        const pts = vf.nodes.map(ni => project(mesh.nodes[ni].x, mesh.nodes[ni].y, mesh.nodes[ni].z));
        ctx.beginPath();
        pts.forEach((p, k) => { if (k === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy); });
        ctx.closePath(); ctx.stroke();
      });
    }

    // Determine active contour field metadata
    let nodalVals = null, minVal = 0, maxVal = 1, unit = 'MPa', invertCol = false, fieldTitle = '';
    if (isResults) {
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

    // Build visible face list (supports Stage 3 Exploded View + Stage 5 X-Ray Cut Plane!)
    const useExplode = wb3.stage === 'mesh' && wb3.explode > 0.001;
    const useClip = isResults && wb3.clipX < 99.5;
    const xCutoff = minX + (maxX - minX) * (wb3.clipX / 100);

    let sourceFaces = [];
    if (useExplode || useClip) {
      // Dynamically extract exterior faces of all visible elements (revealing interior faces cleanly!)
      const fMap = new Map();
      const hexFaceLocals = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]];
      const tetFaceLocals = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]];
      mesh.elements.forEach((el, ei) => {
        if (useClip && el.cx > xCutoff) return;
        const locals = el.type === 'tet4' ? tetFaceLocals : hexFaceLocals;
        locals.forEach(loc => {
          const fn = loc.map(k => el.nodes[k]);
          if (useExplode) {
            sourceFaces.push({ nodes: fn, elemIdx: ei, cx: el.cx, cy: el.cy, cz: el.cz });
          } else {
            const key = fn.slice().sort((a, b) => a - b).join(',');
            if (fMap.has(key)) fMap.delete(key);
            else fMap.set(key, { nodes: fn, elemIdx: ei, cx: el.cx, cy: el.cy, cz: el.cz });
          }
        });
      });
      if (!useExplode) fMap.forEach(v => sourceFaces.push(v));
    } else if (wb3.stage === 'cad' || wb3.stage === 'setup') {
      // Show crisp exterior voxel faces for CAD sculpting & BC Face picking!
      sourceFaces = mesh.voxelFaces.map(vf => ({
        nodes: vf.nodes, elemIdx: vf.vi, faceKey: vf.faceKey, vf
      }));
    } else {
      sourceFaces = mesh.surfFaces;
    }

    // Hover coplanar group set (for Stage 4 setup preview)
    const hoverGroupSet = new Set();
    if (wb3.hoverFace && wb3.hoverFace.vf) {
      if (wb3.stage === 'setup') {
        getCoplanarFaces(wb3.hoverFace.vf).forEach(f => hoverGroupSet.add(f.faceKey));
      } else if (wb3.stage === 'cad') {
        hoverGroupSet.add(wb3.hoverFace.vf.faceKey);
      }
    }

    const expFactor = useExplode ? wb3.explode : 0;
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
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const dot = Math.abs((nx * -0.35 + ny * 0.55 + nz * 0.76) / nLen);

      let val = 0;
      if (isResults && nodalVals) {
        sf.nodes.forEach(ni => { val += nodalVals[ni]; });
        val /= sf.nodes.length;
      }
      return { sf, pts, zAvg, val, shade: 0.72 + 0.28 * dot };
    });

    renderList.sort((a, b) => a.zAvg - b.zAvg);
    wb3.lastRenderedFaces = renderList; // Save for mouse picking (reverse order = front-most first!)

    const span = Math.max(1e-9, maxVal - minVal);
    const matFill = MAT_TINTS[wb3.matKey] || '#64748B';

    for (let i = 0; i < renderList.length; i++) {
      const r = renderList[i];
      const sf = r.sf;
      let fill = '#3B82F6';
      if (isResults) {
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
        else fill = '#475569';
      } else {
        fill = '#38BDF8'; // CAD solid blue
      }

      const isHovered = (sf.faceKey && hoverGroupSet.has(sf.faceKey)) || (isResults && wb3.hoverFace && wb3.hoverFace.elemIdx === sf.elemIdx);

      ctx.fillStyle = fill;
      ctx.beginPath();
      r.pts.forEach((p, k) => { if (k === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.fill();

      if (r.shade < 0.96) {
        ctx.fillStyle = `rgba(7,14,29,${((1 - r.shade) * 0.95).toFixed(2)})`;
        ctx.fill();
      }
      if (isHovered) {
        ctx.fillStyle = wb3.stage === 'cad' && wb3.cadTool === 'carve' ? 'rgba(244,63,94,0.42)' : 'rgba(255,255,255,0.28)';
        ctx.fill();
      }

      ctx.strokeStyle = isHovered ? '#F8FAFC' : ((wb3.showWire || wb3.stage === 'mesh') ? 'rgba(15,23,42,0.72)' : 'rgba(15,23,42,0.20)');
      ctx.lineWidth = isHovered ? 2.1 : ((wb3.showWire || wb3.stage === 'mesh') ? 1.1 : 0.55);
      ctx.stroke();
    }

    // Draw 3D BC Pins & Force / Pressure / Torque Vectors in Setup & Results stages!
    if (wb3.stage === 'setup' || isResults) {
      mesh.voxelFaces.forEach(vf => {
        const bc = wb3.faceBCs[vf.faceKey];
        if (!bc) return;
        // Face center in deformed/undeformed space
        let fx = 0, fy = 0, fz = 0;
        vf.nodes.forEach(ni => {
          const n = mesh.nodes[ni];
          fx += n.x + (isResults ? sol.u[3 * ni] * defVis : 0);
          fy += n.y + (isResults ? sol.u[3 * ni + 1] * defVis : 0);
          fz += n.z + (isResults ? sol.u[3 * ni + 2] * defVis : 0);
        });
        fx /= 4; fy /= 4; fz /= 4;
        const p0 = project(fx, fy, fz);

        if (bc.fix || bc.rollerX || bc.rollerY || bc.rollerZ) {
          ctx.fillStyle = bc.fix ? '#FBBF24' : '#34D399';
          ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.2;
          ctx.fillRect(p0.sx - 4, p0.sy - 4, 8, 8);
          ctx.strokeRect(p0.sx - 4, p0.sy - 4, 8, 8);
        }
        if (bc.force) {
          const mag = Math.hypot(bc.force.fx, bc.force.fy, bc.force.fz);
          if (mag > 1e-4) {
            const len = rad * 0.28;
            const p1 = project(fx + (bc.force.fx / mag) * len, fy + (bc.force.fy / mag) * len, fz + (bc.force.fz / mag) * len);
            drawArrow3D(ctx, p0.sx, p0.sy, p1.sx, p1.sy, '#FB7185');
          }
        }
        if (bc.pressure && Math.abs(bc.pressure) > 1e-4) {
          const sgn = bc.pressure > 0 ? 1 : -1;
          const len = rad * 0.24;
          const pOut = project(fx + vf.normal[0] * len * sgn, fy + vf.normal[1] * len * sgn, fz + vf.normal[2] * len * sgn);
          drawArrow3D(ctx, pOut.sx, pOut.sy, p0.sx, p0.sy, '#38BDF8');
        }
        if (bc.torque && Math.abs(bc.torque) > 1e-4) {
          const sgn = bc.torque > 0 ? 1 : -1;
          const ry = fy - cy, rz = fz - cz, rLen = Math.hypot(ry, rz) || 1;
          const len = rad * 0.24;
          const p1 = project(fx, fy - (rz / rLen) * len * sgn, fz + (ry / rLen) * len * sgn);
          drawArrow3D(ctx, p0.sx, p0.sy, p1.sx, p1.sy, '#C084FC');
        }
      });
    }

    // MAX Von Mises 3D Callout Tag (Results Stage)
    if (isResults && wb3.showFlags && sol.elemStress[sol.maxElemIdx]) {
      const me = sol.elemStress[sol.maxElemIdx];
      const pm = project(me.cx, me.cy, me.cz);
      ctx.fillStyle = 'rgba(225,29,72,0.92)'; ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(pm.sx, pm.sy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const tag = `MAX σ_vm: ${me.vm.toFixed(1)} MPa`;
      ctx.font = '800 9.5px JetBrains Mono, monospace';
      const tw = ctx.measureText(tag).width + 12;
      const bx = Math.min(w - tw - 95, Math.max(12, pm.sx + 10));
      const by = Math.max(36, pm.sy - 26);
      ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#FB7185'; ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, tw, 20); ctx.strokeRect(bx, by, tw, 20);
      ctx.fillStyle = '#FDA4AF'; ctx.textAlign = 'left';
      ctx.fillText(tag, bx + 6, by + 13);
    }

    // Live 3D Hover Probe HUD (Results Stage)
    if (isResults && wb3.hoverFace && sol.elemStress[wb3.hoverFace.elemIdx]) {
      const he = sol.elemStress[wb3.hoverFace.elemIdx];
      const hx = 16, hy = 38;
      ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.2;
      ctx.fillRect(hx, hy, 224, 72); ctx.strokeRect(hx, hy, 224, 72);
      ctx.fillStyle = '#38BDF8'; ctx.font = '800 9.5px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText(`PROBE · ${sol.elemType.toUpperCase()} ELEM #${he.id}`, hx + 9, hy + 15);
      ctx.fillStyle = '#F8FAFC'; ctx.font = '700 9px JetBrains Mono, monospace';
      ctx.fillText(`σ_vm: ${he.vm.toFixed(1)} MPa   σ₁: ${he.sig1.toFixed(1)} MPa`, hx + 9, hy + 32);
      ctx.fillText(`σ_xx: ${he.sx.toFixed(1)}  σ_yy: ${he.sy.toFixed(1)}  |τ|: ${he.tauMag.toFixed(1)}`, hx + 9, hy + 48);
      ctx.fillStyle = he.fos < 1.2 ? '#FB7185' : '#34D399';
      ctx.fillText(`Safety Factor: ${he.fos >= 99 ? '>99×' : he.fos.toFixed(2) + '×'}`, hx + 9, hy + 64);
    }

    // Top Header Banner inside 3D Viewport
    const stageTitles = {
      cad: `STAGE 1 · 3D CAD PREPROCESSOR (${wb3.L_mm}×${wb3.H_mm}×${wb3.W_mm} mm) · CLICK FACE TO ${wb3.cadTool === 'carve' ? 'CARVE' : 'EXTRUDE'}`,
      material: `STAGE 2 · ENGINEERING DATA · ${getActiveMat().name.toUpperCase()} (E=${wb3.E_GPa} GPa, ν=${wb3.nu.toFixed(2)})`,
      mesh: `STAGE 3 · 3D MESH GENERATOR · ${mesh.elements.length} ${wb3.elemType.toUpperCase()} ELEMENTS (${mesh.nodes.length * 3} DOFs)`,
      setup: `STAGE 4 · 3D BOUNDARY CONDITIONS & LOADS · ACTIVE TOOL: ${wb3.bcTool.toUpperCase()} (${wb3.selectScope.toUpperCase()})`,
      results: `STAGE 5 · 3D POST-PROCESSOR · ${fieldTitle}${useClip ? ` · CUT X=${wb3.clipX}%` : ''}`
    };
    ctx.fillStyle = '#CBD5E1'; ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(stageTitles[wb3.stage] || '', 16, 22);

    // Rotating 3D XYZ Triad Gizmo
    const tx = 48, ty = h - 46, tLen = 25;
    [{ v: [1, 0, 0], c: '#FB7185', l: 'X' }, { v: [0, 1, 0], c: '#34D399', l: 'Y' }, { v: [0, 0, 1], c: '#38BDF8', l: 'Z' }].forEach(a => {
      const x1 = a.v[0] * cosY - a.v[2] * sinY;
      const z1 = a.v[0] * sinY + a.v[2] * cosY;
      const y2 = a.v[1] * cosP - z1 * sinP;
      ctx.strokeStyle = a.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + x1 * tLen, ty - y2 * tLen); ctx.stroke();
      ctx.fillStyle = a.c; ctx.font = '800 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(a.l, tx + x1 * (tLen + 9), ty - y2 * (tLen + 9) + 3);
    });

    ctx.fillStyle = '#94A3B8'; ctx.font = '600 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('DRAG TO ORBIT · SCROLL TO ZOOM · CLICK FACE TO EDIT / APPLY BCs', 90, h - 14);

    if (isResults) {
      drawColorbar(ctx, w - 76, 54, 16, 320, minVal, maxVal, unit, invertCol);
    }
  }

  function drawArrow3D(ctx, x0, y0, x1, y1, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const ang = Math.atan2(y1 - y0, x1 - x0);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - 7.5 * Math.cos(ang - 0.45), y1 - 7.5 * Math.sin(ang - 0.45));
    ctx.lineTo(x1 - 7.5 * Math.cos(ang + 0.45), y1 - 7.5 * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
  }

  /* ---------- Interactive Orbit, Zoom & 3D Face Picking Events ---------- */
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
      wb3.hoverFace = pickFrontFace(px, py);
    });

    c.addEventListener('mouseleave', () => { wb3.hoverFace = null; });

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.09;
      wb3.cam.zoom = Math.max(0.65, Math.min(2.1, wb3.cam.zoom * factor));
    }, { passive: false });
  }

  function handleFaceClick(sf) {
    if (!sf || !sf.vf) return;
    if (wb3.stage === 'cad') {
      const vf = sf.vf;
      wb3.undoStack.push(JSON.stringify({ voxels: wb3.voxels, nx: wb3.nx, ny: wb3.ny, nz: wb3.nz }));
      if (wb3.undoStack.length > 20) wb3.undoStack.shift();

      if (wb3.cadTool === 'carve') {
        if (wb3.voxels.length > 1) {
          wb3.voxels = wb3.voxels.filter(v => !(v.ix === vf.ix && v.iy === vf.iy && v.iz === vf.iz));
          rebuildMesh(false);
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
            rebuildMesh(false);
            refreshUI();
          }
        }
      }
    } else if (wb3.stage === 'setup') {
      applyBCToFaces(getCoplanarFaces(sf.vf));
    }
  }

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

  function init() {
    bindCanvas();
    loadPreset('wingbox');
    (function loop() {
      draw();
      requestAnimationFrame(loop);
    })();
  }

  return {
    init, loadPreset, solve3D, exportCSV, applyQuickFace,
    goStage(s) { wb3.stage = s; refreshUI(); },
    setCadTool(t) { wb3.cadTool = t; refreshUI(); },
    setDim(k, v) {
      wb3[k] = parseFloat(v);
      rebuildMesh(false);
      refreshUI();
    },
    undoCad() {
      if (!wb3.undoStack.length) return;
      const prev = JSON.parse(wb3.undoStack.pop());
      wb3.voxels = prev.voxels; wb3.nx = prev.nx; wb3.ny = prev.ny; wb3.nz = prev.nz;
      rebuildMesh(false); refreshUI();
    },
    resetCad() {
      wb3.voxels = makeVoxels(wb3.preset, wb3.nx, wb3.ny, wb3.nz);
      rebuildMesh(true); refreshUI();
    },
    setMaterial(k) { setMaterial(k, false); },
    setMatProp(k, v) { wb3[k] = parseFloat(v); wb3.solution = null; refreshUI(); },
    setElemType(t) { wb3.elemType = t; rebuildMesh(false); refreshUI(); },
    setGrid(axis, v) {
      wb3[axis] = Math.round(parseFloat(v));
      // Keep node count safely capped for responsive browser solving (< 50ms)
      while ((wb3.nx + 1) * (wb3.ny + 1) * (wb3.nz + 1) > 150) {
        if (axis !== 'nx' && wb3.nx > 2) wb3.nx--;
        else if (axis !== 'ny' && wb3.ny > 2) wb3.ny--;
        else if (axis !== 'nz' && wb3.nz > 2) wb3.nz--;
        else break;
      }
      wb3.voxels = makeVoxels(wb3.preset, wb3.nx, wb3.ny, wb3.nz);
      rebuildMesh(true);
      refreshUI();
    },
    setBiasX(v) {
      wb3.biasX = parseFloat(v);
      rebuildMesh(false);
      refreshUI();
    },
    setMeshSizingPreset(mode) {
      const need3 = ['wingbox', 'hollowTube', 'ibeam', 'cchannel', 'tbeam', 'steppedShaft'].includes(wb3.preset);
      const minYZ = need3 ? 3 : 2;
      if (mode === 'coarse') { wb3.nx = 3; wb3.ny = minYZ; wb3.nz = minYZ; wb3.biasX = 1.0; }
      else if (mode === 'balanced') { wb3.nx = 5; wb3.ny = minYZ; wb3.nz = minYZ; wb3.biasX = 1.0; }
      else if (mode === 'fineSpan') { wb3.nx = 7; wb3.ny = minYZ; wb3.nz = need3 ? 3 : 2; wb3.biasX = 1.45; }
      else if (mode === 'fineSec') { wb3.nx = 4; wb3.ny = 4; wb3.nz = 3; wb3.biasX = 1.0; }
      while ((wb3.nx + 1) * (wb3.ny + 1) * (wb3.nz + 1) > 150) {
        if (wb3.nx > 3) wb3.nx--;
        else if (wb3.nz > minYZ) wb3.nz--;
        else if (wb3.ny > minYZ) wb3.ny--;
        else break;
      }
      wb3.voxels = makeVoxels(wb3.preset, wb3.nx, wb3.ny, wb3.nz);
      rebuildMesh(true);
      refreshUI();
    },
    setExplode(v) { wb3.explode = parseFloat(v); refreshUI(); },
    setBCTool(t) { wb3.bcTool = t; refreshUI(); },
    setScope(s) { wb3.selectScope = s; refreshUI(); },
    setForceComp(c, v) { wb3.forceVec[c] = parseFloat(v); refreshUI(); },
    setLoadVal(k, v) { wb3[k] = parseFloat(v); wb3.solution = null; refreshUI(); },
    clearAllBCs() { wb3.faceBCs = {}; wb3.gravityG = 0; wb3.solution = null; refreshUI(); },
    restorePresetBCs() {
      const pr = PRESETS_3D[wb3.preset];
      if (pr && wb3.mesh) wb3.faceBCs = pr.defaultBCs(wb3.mesh.voxelFaces, wb3.nx, wb3.ny, wb3.nz);
      wb3.solution = null; refreshUI();
    },
    setField(f) { wb3.field = f; refreshUI(); },
    setPost(k, v) { wb3[k] = parseFloat(v); refreshUI(); },
    setFlag(k, v) { wb3[k] = !!v; refreshUI(); },
    toggleAnim() { wb3.animOn = !wb3.animOn; refreshUI(); },
    setView(v) {
      if (v === 'iso') { wb3.cam.yaw = 0.65; wb3.cam.pitch = 0.32; wb3.cam.zoom = 1.0; }
      else if (v === 'front') { wb3.cam.yaw = 0; wb3.cam.pitch = 0; wb3.cam.zoom = 1.0; }
      else if (v === 'top') { wb3.cam.yaw = 0; wb3.cam.pitch = 1.24; wb3.cam.zoom = 1.0; }
      else if (v === 'side') { wb3.cam.yaw = Math.PI / 2; wb3.cam.pitch = 0; wb3.cam.zoom = 1.0; }
    }
  };
})();
