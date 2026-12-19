/* ============================================================================
 * kapushenoy.com/math — 12 Real-World Visual Mathematics Studios (v2)
 * Every module teaches FROM SCRATCH:
 *   1. "What is this in plain English?" (zero jargon prerequisite)
 *   2. "Why was this invented?" (the real problem it solves)
 *   3. 3 Interactive Guided Story Steps (auto-configures the live scene & narrates)
 *   4. Dual-Reality Canvas: Real Physical System <-> Live Linked Formula & Graph
 * ============================================================================ */

window.MathLabsData = (function () {
  'use strict';

  const CATEGORIES = [
    { id: 'all',     label: 'All 12 real world labs' },
    { id: 'calc',    label: 'Calculus & Motion' },
    { id: 'linalg',  label: 'Matrices & Modes' },
    { id: 'waves',   label: 'AC, FFT & Drones' },
    { id: 'vectors', label: 'Suspension, AI & QC' }
  ];

  const op = (t) => ({ k: 'op', t });
  const sym = (t, hl, col, tip) => ({ k: 'sym', t, hl, col, tip });
  const scrub = (key, hl, col, tip, prefix = '', suffix = '') => ({ k: 'scrub', key, hl, col, tip, prefix, suffix });
  const out = (key, hl, col, tip) => ({ k: 'out', key, hl, col, tip });

  const LABS = [
    {
      id: 'deriv', num: '01', cat: 'calc',
      realApp: 'Real Application: Car Speedometer & Radar Gun',
      title: 'Derivative: What your speedometer actually measures',
      subtitle: 'Connect a moving car on a highway directly to the distance curve and watch average trip speed shrink into instant speed.',
      whatIsIt: 'A derivative answers one simple question: "How fast is something changing at THIS exact frozen millisecond?" On a highway, distance tells you where the car is, while the derivative is what the dashboard speedometer needle points to right now.',
      whyInvented: 'You normally need TWO times to compute speed (distance ÷ time). Newton and Leibniz invented the derivative to measure exact speed at ONE single instant — without dividing zero by zero.',
      stories: [
        {
          label: '1. Average speed (wide gap)',
          set: { fn: 'quad', x: 1.2, h: 1.4 },
          text: 'Between t = 1.2 s and t = 2.6 s (a wide 1.4 s gap), the car accelerates rapidly. The dashed amber secant only gives the coarse AVERAGE speed across that whole window — NOT the true speed at t = 1.2 s.'
        },
        {
          label: '2. Shrink gap h → 0',
          set: { fn: 'quad', x: 1.2, h: 0.02 },
          text: 'Now the two timing gates sit just 0.02 s apart! The secant snaps cleanly onto the curve as a TANGENT line — its slope now equals the car’s exact live speedometer reading.'
        },
        {
          label: '3. Braking & reversing (slope < 0)',
          set: { fn: 'sin', x: 1.8, h: 0.02 },
          text: 'Switch to a stop-and-go wave trajectory: whenever the position curve slopes downward, the derivative turns NEGATIVE — telling you the vehicle is reversing backward!'
        }
      ],
      dragHint: 'Drag the blue pin t or teal pin t+h directly on the distance graph, or click the 3 story steps above.',
      defaults: { fn: 'quad', x: 1.2, h: 1.2 },
      params: [
        { key: 'x', label: 'Instant time t (s)', min: 0.2, max: 3.6, step: 0.05, col: 'blue' },
        { key: 'h', label: 'Timing gate gap Δt (s)', min: 0.02, max: 1.6, step: 0.02, col: 'teal' }
      ],
      modes: { key: 'fn', label: 'Trip profile', items: [
        { v: 'quad', l: 'Accelerating car' }, { v: 'sin', l: 'Shuttle back & forth' }, { v: 'cubic', l: 'Cruise & surge' }
      ]},
      actions: [
        { id: 'shrinkH', label: 'Animate Δt → 0' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Speed v(t)', 'slope', 'amber', 'Instantaneous velocity — the exact reading on the car’s dashboard speedometer.'),
        op('≈ ('),
        out('dy', 'dy', 'violet', 'Distance covered Δs (meters) between the two highway timing gates.'),
        op('m ) / ('),
        scrub('h', 'h', 'teal', 'Time gap Δt between gates. Scrub down toward 0.02 s to lock onto true instant speed!'),
        op('s ) ='),
        out('slope', 'slope', 'amber', 'Measured speed right now. Watch the speedometer needle match this number!'),
        op(' m/s  at t ='),
        scrub('x', 'x', 'blue', 'Current moment in time along the trip.')
      ],
      views: {
        says: 'Take how many meters the car moved (Δs) and divide by the elapsed time (Δt). As Δt shrinks toward zero, average speed becomes instantaneous speedometer speed.',
        sees: 'Top shows the real car driving past highway mileposts with its live speedometer; bottom shows the exact same moment as the slope of the distance curve.',
        bridge: 'Radar speed guns, aircraft climb-rate indicators (dh/dt), structural strain gauges (du/dx), and PID derivative braking controllers all compute live derivatives.'
      },
      challenge: 'Drag Δt down to 0.02 s, then drag time t across the crest of the "Shuttle" trip — watch the speedometer hit 0.0 m/s right at the turnaround point!'
    },

    {
      id: 'integral', num: '02', cat: 'calc',
      realApp: 'Real Application: Aircraft Wing Fuel Tank Meter',
      title: 'Integral: How flow rate fills a fuel tank',
      subtitle: 'Watch a varying fuel pump fill (or drain) a real aircraft wing tank slice by slice until jagged blocks become exact liters.',
      whatIsIt: 'An integral is simply "smart total accumulation." If a pump’s flow speed keeps changing every second, you cannot just multiply one speed by total time — you slice time into tiny slivers, find the liters added in each sliver, and add them all up.',
      whyInvented: 'Real engines, wings, and batteries never stay at one constant rate. Integration lets engineers compute exact total fuel, total aerodynamic lift over a curved wing, or total distance traveled from a continuously changing sensor.',
      stories: [
        {
          label: '1. Coarse estimate (4 slices)',
          set: { fnIdx: 0, rule: 'mid', a: 0.0, b: 4.0, n: 4 },
          text: 'Measuring fuel flow only once every 1.0 second creates chunky rectangles that overshoot and undershoot the smooth valve curve — causing visible error in the fuel gauge.'
        },
        {
          label: '2. Smooth sensor (60 slices)',
          set: { fnIdx: 0, rule: 'mid', a: 0.0, b: 4.0, n: 60 },
          text: 'Sampling 60 tiny slices makes every stairstep vanish! The summed rectangle areas now match the exact liters inside the aircraft wing tank to under 0.1% error.'
        },
        {
          label: '3. Negative flow = draining tank!',
          set: { fnIdx: 2, rule: 'mid', a: 0.0, b: 4.2, n: 28 },
          text: 'When the flow rate drops below zero (coral area), fuel is PUMPING OUT instead of in! An integral automatically subtracts negative slices to give true net volume.'
        }
      ],
      dragHint: 'Drag start time a or stop time b directly on the flow-rate chart to see the fuel tank fill or empty live.',
      defaults: { rule: 'mid', a: 0.0, b: 3.6, n: 10 },
      params: [
        { key: 'n', label: 'Time slices N', min: 2, max: 80, step: 1, col: 'violet' },
        { key: 'a', label: 'Pump start a (s)', min: 0.0, max: 4.6, step: 0.1, col: 'blue' },
        { key: 'b', label: 'Pump stop b (s)', min: 0.4, max: 5.0, step: 0.1, col: 'teal' }
      ],
      modes: { key: 'rule', label: 'Slice rule', items: [
        { v: 'left', l: 'Left' }, { v: 'mid', l: 'Midpoint' }, { v: 'right', l: 'Right' }, { v: 'trap', l: 'Trapezoid' }
      ]},
      actions: [
        { id: 'cycleFn', label: 'Switch flow profile' },
        { id: 'refineN', label: 'Animate N → 70' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Tank Liters', 'sum', 'amber', 'Total accumulated fuel pumped into the tank between time a and time b.'),
        op('≈ ∑'),
        sym('Flow(tᵢ)', 'fx', 'blue', 'Pump flow rate in Liters/sec during slice i (height of each bar).'),
        op('·'),
        out('dx', 'dx', 'teal', 'Duration Δt of each thin time slice (width of each bar).'),
        op('='),
        out('approx', 'sum', 'amber', 'Summed slice volume in Liters.'),
        op(' L  |  Exact ='),
        out('exact', 'exact', 'emerald', 'True continuous integral volume in Liters.')
      ],
      views: {
        says: 'Multiply each instant’s flow rate (L/s) by a tiny time slice (s) to get a few milliliters, then sum every slice from start time a to stop time b.',
        sees: 'On the left, the physical fuel tank fills live to match the exact shaded blue area on the right (and drains whenever coral negative flow appears).',
        bridge: 'Integrating accelerometer readings gives velocity & position in GPS-denied drones; integrating pressure around an airfoil gives total lift; integrating battery current tracks state-of-charge (mAh).'
      },
      challenge: 'Click Story 3 ("Negative flow = draining tank!") and drag stop time b slowly rightward — find the exact time where net tank fuel drops back to zero!'
    },

    {
      id: 'taylor', num: '03', cat: 'calc',
      realApp: 'Real Application: Pendulum & Flight-Computer Chip',
      title: 'Taylor Series: How computers calculate sin(θ) using only + and ×',
      subtitle: 'See why small-angle physics uses sin(θ) ≈ θ, where that shortcut fails on a real pendulum, and how extra terms rescue accuracy.',
      whatIsIt: 'Microcontrollers and calculators only know how to add and multiply — they do not have a magical "sin" button built from physics. A Taylor series builds any smooth curve using a stack of simple powers (x, x², x³...) tuned to match height, slope, and bend at one anchor angle.',
      whyInvented: 'Engineers linearize messy nonlinear equations (like sin(θ) ≈ θ for aircraft pitch or pendulums) so they can solve them by hand — and add higher powers whenever accuracy over big angles matters.',
      stories: [
        {
          label: '1. Small-angle shortcut (N = 1)',
          set: { fn: 'sin', n: 1, a: 0.0 },
          text: 'At N = 1, the teal line is literally sin(θ) ≈ θ! Notice it matches the real pendulum closely near 0° (small swing), but drifts wildly away at wide angles like 90° (coral error).'
        },
        {
          label: '2. Cubic correction (N = 3)',
          set: { fn: 'sin', n: 3, a: 0.0 },
          text: 'Subtracting just ONE extra term (−θ³/6) bends the straight line downward so it hugs the true sine curve all the way past ±90° — accurate enough for most robotics joints!'
        },
        {
          label: '3. Flight-grade precision (N = 9)',
          set: { fn: 'sin', n: 9, a: 0.0 },
          text: 'With 5 nonzero terms up to θ⁹/9!, the coral error ribbon disappears across an entire full swing cycle. This is literally how embedded math libraries evaluate sin() on an Arduino!'
        }
      ],
      dragHint: 'Drag the amber anchor point a along the curve, or step polynomial degree N up and down.',
      defaults: { fn: 'sin', n: 1, a: 0.0 },
      params: [
        { key: 'n', label: 'Highest power N', min: 0, max: 11, step: 1, col: 'teal' },
        { key: 'a', label: 'Anchor angle a (rad)', min: -2.0, max: 2.0, step: 0.1, col: 'amber' }
      ],
      modes: { key: 'fn', label: 'Function', items: [
        { v: 'sin', l: 'Pendulum sin(θ)' }, { v: 'cos', l: 'Height cos(θ)' }, { v: 'exp', l: 'Growth eˣ' }
      ]},
      actions: [
        { id: 'buildTaylor', label: 'Animate adding terms' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Chip P', 'poly', 'teal', 'Polynomial approximation computed using ONLY addition and multiplication.'),
        op('(N='),
        scrub('n', 'poly', 'teal', 'Highest polynomial power N. Drag upward to watch each new power hug the real curve!'),
        op(') around a ='),
        scrub('a', 'a', 'amber', 'Operating point a where value, slope, and curvature match exactly.'),
        op('  |  Error at 90°:'),
        out('err', 'err', 'coral', 'Real physical prediction error at θ = π/2 (90°) between true pendulum and chip shortcut.')
      ],
      views: {
        says: 'Start with the exact height at anchor a, add the exact slope (degree 1), add the exact bend (degree 2), and keep refining higher bends divided by n!.',
        sees: 'Left compares a REAL pendulum swinging with exact physics vs the chip’s N-degree approximation; right shows the exact angle range where the shortcut stays valid.',
        bridge: 'Every autopilot linearizes nonlinear aircraft aerodynamics around cruise trim (N = 1 Taylor expansion), and every microcontroller CPU computes trig/log functions via short Taylor/Chebyshev polynomials.'
      },
      challenge: 'Compare the two pendulums on the left at N = 1 (notice they drift out of sync!) versus N = 7 (they swing in dead-lock unison!).'
    },

    {
      id: 'matrix', num: '04', cat: 'linalg',
      realApp: 'Real Application: Aerospace Wing Panel Deformation & CAD',
      title: 'Matrix & Determinant: How space stretches, shears, or collapses',
      subtitle: 'Stop seeing a 2×2 matrix as 4 dry numbers — watch it physically stretch, shear, mirror, or crush a real riveted wing skin panel!',
      whatIsIt: 'A 2×2 matrix is a machine that reshapes 2D space. Its first column tells you where the horizontal edge (î) lands; its second column tells you where the vertical edge (ĵ) lands. The DETERMINANT det(A) is simply the new area of a 1×1 sheet panel after deformation.',
      whyInvented: 'In CAD graphics, robotics, and Finite Element Analysis (FEM), we need one compact rule to rotate, shear, or strain thousands of mesh points simultaneously — and one instant check (det(A)) to know whether a shape was inverted or crushed flat.',
      stories: [
        {
          label: '1. Pure shear strain',
          set: { a: 1.0, b: 1.1, c: 0.0, d: 1.0 },
          text: 'The top edge of the aluminum wing panel slides sideways while height stays fixed. Notice det(A) = 1.00 — pure shear distorts shape WITHOUT changing panel area!'
        },
        {
          label: '2. Mirror flip (det < 0)',
          set: { a: -1.0, b: 0.2, c: 0.1, d: 1.0 },
          text: 'Drag ĵ across î and the aluminum panel literally flips inside-out (notice the "R" stencil flips backward!). A NEGATIVE determinant means orientation inverted — an illegal tangled element in FEM!'
        },
        {
          label: '3. Crushed flat (det = 0)',
          set: { a: 1.4, b: 0.7, c: 0.8, d: 0.4 },
          text: 'Both edges now lie on the exact same line, crushing the 2D panel into a 1D sliver with area = 0.00! Because information was flattened, you can NEVER invert a matrix with det(A) = 0.'
        }
      ],
      dragHint: 'Drag the teal edge arrow î or coral edge arrow ĵ directly on the sheet-metal panel to deform it live!',
      defaults: { a: 1.5, b: 0.5, c: 0.2, d: 1.15 },
      params: [
        { key: 'a', label: 'Horizontal edge î_x (a)', min: -2.2, max: 2.2, step: 0.05, col: 'teal' },
        { key: 'c', label: 'Horizontal edge î_y (c)', min: -2.2, max: 2.2, step: 0.05, col: 'teal' },
        { key: 'b', label: 'Vertical edge ĵ_x (b)', min: -2.2, max: 2.2, step: 0.05, col: 'coral' },
        { key: 'd', label: 'Vertical edge ĵ_y (d)', min: -2.2, max: 2.2, step: 0.05, col: 'coral' }
      ],
      actions: [
        { id: 'presetRot', label: 'Rotate 45°' },
        { id: 'presetShear', label: 'Shear' },
        { id: 'presetFlip', label: 'Mirror flip' },
        { id: 'presetZero', label: 'Crush det=0' },
        { id: 'morphMatrix', label: 'Replay morph' }
      ],
      formula: [
        sym('Area Ratio det(A)', 'det', 'amber', 'Exact factor by which panel area multiplied. < 0 means mirror-flipped; 0 means crushed flat!'),
        op('= ('),
        scrub('a', 'ihat', 'teal', 'Horizontal component of bottom panel edge î.'),
        op('·'),
        scrub('d', 'jhat', 'coral', 'Vertical component of left panel edge ĵ.'),
        op(') − ('),
        scrub('b', 'jhat', 'coral', 'Horizontal tilt (shear) of left panel edge ĵ.'),
        op('·'),
        scrub('c', 'ihat', 'teal', 'Vertical lift of bottom panel edge î.'),
        op(') ='),
        out('det', 'det', 'amber', 'Live panel area multiplier. Negative = inverted element!')
      ],
      views: {
        says: 'Each column of a matrix simply records the new coordinates of the original 1×1 unit edges. The formula ad − bc computes the signed area of the resulting parallelogram.',
        sees: 'Watch the stenciled aircraft wing panel stretch, shear, rotate, mirror-flip ("F" turns backward when det < 0!), or flatten into a line at det = 0.',
        bridge: 'Every FEM solver checks the Jacobian determinant det(J) on every mesh element — if det(J) ≤ 0, the element folded inside-out and the simulation stops to prevent garbage stresses.'
      },
      challenge: 'Click "Rotate 45°" and inspect det(A): even though all four matrix entries changed to 0.71 / −0.71, why does det(A) stay exactly 1.00?'
    },

    {
      id: 'eigen', num: '05', cat: 'linalg',
      realApp: 'Real Application: 2-Story Building Earthquake & Vibration Modes',
      title: 'Eigenvalues & Eigenvectors: The natural dance shapes of a building',
      subtitle: 'Finally understand what eigenvalues ARE — watch a real 2-story building lock into its two clean natural resonance modes!',
      whatIsIt: 'Push a 2-story building arbitrarily and the floors wobble in messy chaos. An EIGENVECTOR (v) is one of the rare "natural dance shapes" where every floor moves in pure synchronized harmony. Its EIGENVALUE (λ) is the stiffness-to-mass ratio — literally giving the squared natural frequency ω² of that dance!',
      whyInvented: 'Instead of solving tangled coupled equations for bridges, skyscrapers, and aircraft wings, eigenvectors split complex vibration into clean independent single-frequency modes so engineers can avoid catastrophic resonance.',
      stories: [
        {
          label: '1. Random push (messy wobble)',
          set: { k1: 12, k2: 10, mode: 'mix' },
          text: 'Pull ONLY the top floor and release: this starting shape is NOT an eigenvector! Floor 1 and Floor 2 transfer energy back and forth chaotically, and on the right A·u twists OFF the line of u.'
        },
        {
          label: '2. Mode 1 (Eigenvector v₁ — In Phase)',
          set: { k1: 12, k2: 10, mode: 'm1' },
          text: 'THIS is Eigenvector v₁! Both floors sway LEFT and RIGHT together in pure smooth unison at the lowest natural frequency f₁ = √λ₁ / 2π. On the right, A·v₁ locks dead-straight onto v₁!'
        },
        {
          label: '3. Mode 2 (Eigenvector v₂ — Anti Phase)',
          set: { k1: 12, k2: 10, mode: 'm2' },
          text: 'THIS is Eigenvector v₂! Floor 1 and Floor 2 snap in EXACT OPPOSITE directions at the higher natural frequency f₂ = √λ₂ / 2π — creating maximum shear stress in the upper columns!'
        }
      ],
      dragHint: 'Click Mode 1 / Mode 2 / Random push above — or drag the white push vector u on the right matrix plane until it locks onto an eigenvector!',
      defaults: { k1: 12, k2: 10, mode: 'm1', ux: 0.55, uy: 0.84 },
      params: [
        { key: 'k1', label: 'Ground-floor stiffness k₁', min: 4, max: 24, step: 1, col: 'teal' },
        { key: 'k2', label: 'Upper-floor stiffness k₂', min: 4, max: 24, step: 1, col: 'amber' }
      ],
      modes: { key: 'mode', label: 'Excitation shape', items: [
        { v: 'm1', l: 'Mode 1 (Eigenvector v₁)' }, { v: 'm2', l: 'Mode 2 (Eigenvector v₂)' }, { v: 'mix', l: 'Random Push (Mixed)' }
      ]},
      actions: [
        { id: 'eigSoft', label: 'Soft ground floor' },
        { id: 'eigStiff', label: 'Stiff frame' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('K', 'mat', 'blue', 'Stiffness matrix K = [[k₁+k₂, −k₂], [−k₂, k₂]] linking Floor 1 and Floor 2 forces.'),
        op('·'),
        sym('v', 'v', 'teal', 'Eigenvector v = floor displacement ratio [x₁, x₂] that vibrates in pure rhythm!'),
        op('='),
        sym('λ (= ω²)', 'lam', 'amber', 'Eigenvalue λ equals squared natural frequency ω². Bigger λ = faster shaking!'),
        op('·'),
        sym('v', 'v', 'teal', 'Exact same floor shape v — zero twisting!'),
        op('  |  f₁ ='),
        out('f1', 'v', 'teal', 'Mode 1 natural frequency in Hz (in-phase gentle sway).'),
        op('Hz   f₂ ='),
        out('f2', 'lam', 'amber', 'Mode 2 natural frequency in Hz (anti-phase rapid snapping).'),
        op('Hz')
      ],
      views: {
        says: 'Multiplying a floor displacement vector by stiffness matrix K computes the spring restoring forces. Only when the floors sit in an EIGENVECTOR shape do those forces pull straight back along the exact same shape (K·v = λ·v).',
        sees: 'Left: A real 2-story steel frame shaking in real time! Right: The exact same matrix K acting on push vector u — notice A·u locks dead-straight ONLY when you align u with Mode 1 or Mode 2.',
        bridge: 'Aircraft wing flutter, turbine blade Campbell diagrams, earthquake-safe buildings, and Google PageRank all depend on finding eigenvectors and eigenvalues.'
      },
      challenge: 'Click "Soft ground floor" (low k₁) and switch to Mode 1 — notice almost ALL the bending concentrates on the ground columns while the top story rides rigidly on top!'
    },

    {
      id: 'dot', num: '06', cat: 'linalg',
      realApp: 'Real Application: Tug Rope Pulling a Cargo Crate (Mechanical Work)',
      title: 'Dot Product: How much of your effort actually helps',
      subtitle: 'Pull a real cargo crate along a track at any angle and see useful forward pull versus wasted sideways force.',
      whatIsIt: 'The dot product measures TEAMWORK between two directions. If you pull a cargo crate with a rope at an angle, only the forward shadow of your force moves the crate — the sideways pull just grinds against the rails and does zero useful work.',
      whyInvented: 'Whenever a force, wind gust, or light ray hits a surface at an angle, physics only cares about the aligned component. The dot product computes that exact aligned contribution in one multiplication.',
      stories: [
        {
          label: '1. Pulling at 35° (partially aligned)',
          set: { fMag: 3.0, deg: 35 },
          text: 'Pulling forward at 35° puts 82% of your rope tension into moving the crate forward (amber useful force), while 57% pulls sideways against the rail (wasted).'
        },
        {
          label: '2. Pulling at 90° (zero work!)',
          set: { fMag: 3.0, deg: 90 },
          text: 'Pull strictly perpendicular (90°) to the rails! Even at maximum muscle tension, the forward shadow vanishes to 0.00 N — the crate refuses to move and Mechanical Work = 0.0 J!'
        },
        {
          label: '3. Pulling backward (145° = braking!)',
          set: { fMag: 3.0, deg: 145 },
          text: 'Pull behind 90° and the dot product turns NEGATIVE — your rope is now fighting motion (like aerodynamic drag or disc brakes extracting kinetic energy!).'
        }
      ],
      dragHint: 'Drag the blue rope-force handle F directly around the cargo crate to change pull angle θ and strength live!',
      defaults: { fMag: 2.8, deg: 35 },
      params: [
        { key: 'deg', label: 'Rope pull angle θ (°)', min: 0, max: 180, step: 1, col: 'violet' },
        { key: 'fMag', label: 'Rope tension |F| (N)', min: 0.5, max: 4.0, step: 0.1, col: 'blue' }
      ],
      actions: [
        { id: 'dotPerp', label: 'Set 90° (Zero work)' },
        { id: 'dotOpp', label: 'Set 180° (Brake)' },
        { id: 'reset', label: 'Reset 35°' }
      ],
      formula: [
        sym('Work W', 'proj', 'amber', 'Useful mechanical energy delivered along the 2.0 m track: W = F · d.'),
        op('='),
        scrub('fMag', 'a', 'blue', 'Total rope tension magnitude |F| in Newtons.'),
        op('N · 2.0m · cos('),
        scrub('deg', 'theta', 'violet', 'Angle θ between your rope and the track rails. Scrub to 90° to see work vanish!'),
        op('°) ='),
        out('dot', 'proj', 'amber', 'Exact useful Work in Joules (+ accelerates, 0 does nothing, − brakes).'),
        op(' J  |  Useful F∥ ='),
        out('fpar', 'proj', 'teal', 'Forward shadow component |F|·cos(θ) actually pulling the crate!')
      ],
      views: {
        says: 'Drop a perpendicular shadow from Force F onto Track direction d. Multiply that useful forward pull by track length d to get exact Work done.',
        sees: 'Top shows the real cargo crate sliding along rails (watch its speed drop to dead zero at 90° and reverse past 90°!); bottom splits the rope tension into Useful Pull (amber) vs Wasted Rail Force (coral).',
        bridge: 'Mechanical work W = F·d, solar panel wattage vs sun angle, aerodynamic lift/drag projection, and cosine similarity in AI search engines are all dot products.'
      },
      challenge: 'Set tension to maximum (4.0 N) and angle to 90° — watch the crate freeze completely because cos(90°) = 0!'
    },

    {
      id: 'euler', num: '07', cat: 'waves',
      realApp: 'Real Application: Spinning AC Power Generator & Wall-Socket Wave',
      title: "Euler's Formula: Why spinning rotors create sine waves",
      subtitle: 'Watch a real AC generator magnet spin inside copper coils and generate the exact alternating voltage wave via e^(iθ).',
      whatIsIt: 'Euler’s formula e^(iθ) = cos(θ) + i·sin(θ) says something magical: raising e to an imaginary angle simply ROTATES an arrow around a circle. Watching that spinning arrow strictly from the side produces a perfect AC sine wave!',
      whyInvented: 'Multiplying and differentiating sine waves in AC circuits and vibration analysis causes huge trigonometric headaches. Using rotating exponentials e^(iωt) turns calculus into simple multiplication.',
      stories: [
        {
          label: '1. Live AC generator spin',
          set: { r: 1.0, theta: 0.78, playing: true },
          text: 'As the North/South magnet rotor spins smoothly around the stator coil, its vertical magnetic projection traces the glowing amber AC sine voltage flowing to the light bulb!'
        },
        {
          label: '2. Peak voltage (θ = 90° = π/2)',
          set: { r: 1.2, theta: 1.571, playing: false },
          text: 'When the rotor points straight up (θ = π/2), the imaginary sine component hits maximum +1.20 V and the light bulb glows brightest while cosine is 0.00.'
        },
        {
          label: '3. Phase inversion — Euler’s Identity (θ = π)',
          set: { r: 1.0, theta: 3.1416, playing: false },
          text: 'Spin half a turn (180° = π radians): the rotor points directly to −1 on the real axis! That is why e^(iπ) + 1 = 0 — half a spin flips polarity completely backward.'
        }
      ],
      dragHint: 'Grab and spin the generator rotor arm directly on the left, or press Play / Pause.',
      defaults: { r: 1.0, theta: 0.785, playing: true },
      params: [
        { key: 'theta', label: 'Rotor angle θ (rad)', min: 0, max: 6.283, step: 0.02, col: 'violet' },
        { key: 'r', label: 'Peak Voltage r (V)', min: 0.4, max: 1.4, step: 0.05, col: 'blue' }
      ],
      actions: [
        { id: 'togglePlay', label: 'Pause / Play rotor' },
        { id: 'eulerPi', label: 'Half turn θ = π' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        scrub('r', 'r', 'blue', 'Peak amplitude (voltage) r of the spinning generator rotor.'),
        op('· e^(i ·'),
        scrub('theta', 'theta', 'violet', 'Rotor shaft angle θ in radians. Scrub to turn the generator by hand!'),
        op(') ='),
        out('cosVal', 'cos', 'teal', 'Horizontal component r·cos(θ) along the real axis (in-phase voltage).'),
        op('+ i ('),
        out('sinVal', 'sin', 'amber', 'Vertical component r·sin(θ) — directly generating the glowing AC voltage wave!'),
        op(')')
      ],
      views: {
        says: 'One compact spinning arrow r·e^(iθ) tracks both horizontal (cosine) and vertical (sine) position at the same time — no clunky trig identities needed.',
        sees: 'Left: A spinning AC alternator magnet inside copper coils; Right: The live AC oscilloscope waveform and voltage glow pulsing in exact sync with the rotor height.',
        bridge: 'Power-grid 3-phase generators (120° apart), RF radio phase modulation, radar beamforming, and vibration Frequency Response Functions all run on Euler’s phasor math.'
      },
      challenge: 'Click "Half turn θ = π" to see why Euler’s famous identity e^(iπ) + 1 = 0 simply says: "rotate a 1-unit arrow 180° and you land at −1."'
    },

    {
      id: 'fourier', num: '08', cat: 'waves',
      realApp: 'Real Application: Vibration FFT Fault Diagnosis & Audio Synthesis',
      title: 'Fourier Series: Unpacking a complex vibration into pure tones',
      subtitle: 'See how ANY jagged digital clock signal or vibrating turbine waveform is really just a chord of pure spinning sine frequencies.',
      whatIsIt: 'Just as a musical chord is built by pressing several pure piano keys together, Fourier discovered that ANY repeating signal — a sharp digital square wave, a voice, or a rattling jet engine — is a sum of pure spinning sine waves at 1×, 2×, 3×... frequencies.',
      whyInvented: 'In raw time plots, a cracked gear tooth or loose bearing hides inside messy noise. Splitting the signal into its Fourier spectrum (FFT) immediately exposes a bright diagnostic spike at the exact faulty RPM multiple!',
      stories: [
        {
          label: '1. Pure 1st harmonic (K = 1)',
          set: { wave: 'square', k: 1, speed: 1.0, playing: true },
          text: 'With only K = 1 spinning circle, you just get a single smooth sine wave — like a pure tuning fork with zero overtones.'
        },
        {
          label: '2. Digital square wave (K = 9)',
          set: { wave: 'square', k: 9, speed: 1.0, playing: true },
          text: 'Stacking odd harmonics (1ω, 3ω, 5ω, 7ω...) sharpens the smooth wave into crisp flat-top digital 5V pulses! Notice the FFT bar chart below shows ONLY odd frequency spikes.'
        },
        {
          label: '3. Faulty engine shaft (2-Mode fault)',
          set: { wave: 'dual', k: 4, speed: 1.1, playing: true },
          text: 'The time wave looks distorted and weird — but glance at the FFT diagnostic bars below! Two distinct spikes immediately reveal main shaft imbalance (1ω) PLUS a 3× blade-pass defect (3ω)!'
        }
      ],
      dragHint: 'Adjust Harmonics K and switch waveforms to watch spinning epicycles sculpt the signal and change the FFT diagnostic spikes below.',
      defaults: { wave: 'square', k: 5, speed: 1.0, playing: true },
      params: [
        { key: 'k', label: 'Stacked harmonics K', min: 1, max: 15, step: 1, col: 'teal' },
        { key: 'speed', label: 'Shaft frequency ω', min: 0.3, max: 2.0, step: 0.1, col: 'violet' }
      ],
      modes: { key: 'wave', label: 'Signal type', items: [
        { v: 'square', l: 'Digital PWM' }, { v: 'saw', l: 'Violin Bow' }, { v: 'tri', l: 'Triangle' }, { v: 'dual', l: 'Faulty Rotor' }
      ]},
      actions: [
        { id: 'togglePlay', label: 'Pause / Play' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Signal f(t)', 'sum', 'amber', 'Measured combined time waveform traced by the tip of the final spinning arm.'),
        op('= ∑ (k = 1..'),
        scrub('k', 'sum', 'teal', 'Number of pure sine harmonics stacked together. More terms = sharper corners!'),
        op(')'),
        sym('Aₙ', 'amp', 'blue', 'Strength of harmonic n — equals both circle radius and FFT bar height below.'),
        op('· sin(n ·'),
        scrub('speed', 'freq', 'violet', 'Fundamental shaft rotation speed ω.'),
        op('t)')
      ],
      views: {
        says: 'Every repeating signal can be written as a recipe: how much 1× base wave + how much 2× wave + how much 3× wave... each drawn as a smaller, faster circle riding on the previous tip.',
        sees: 'Top-left: Spinning harmonic circles; Top-right: The combined signal vs target; Bottom: Live FFT spectrum analyzer revealing the hidden frequency fingerprint.',
        bridge: 'Predictive maintenance in aircraft engines, noise-canceling headphones, MP3/JPEG compression, and MRI medical scanners all rely on Fourier transforms.'
      },
      challenge: 'Switch to "Faulty Rotor" — notice how messy the time wave looks, yet the FFT spectrum below instantly pinpoints the exact 1ω and 3ω fault frequencies!'
    },

    {
      id: 'laplace', num: '09', cat: 'waves',
      realApp: 'Real Application: Quadcopter Drone Flight-Controller Stability',
      title: 'Laplace s-Plane: Where a drone flies smooth vs flips out of control',
      subtitle: 'Drag the pole across the complex s-plane and watch a REAL quadcopter stabilize, wobble forever, or violently crash!',
      whatIsIt: 'Every feedback controller (like a drone autopilot) has a secret "personality coordinate" called a Laplace pole s = σ + jω. Its LEFT/RIGHT position (σ) decides whether disturbances die out or explode; its UP/DOWN height (ω) decides how fast the drone oscillates.',
      whyInvented: 'Instead of simulating thousands of test flights hoping a drone won’t crash, control engineers check ONE map (the s-plane): if every pole sits in the emerald LEFT half (σ < 0), the aircraft is mathematically guaranteed to stabilize!',
      stories: [
        {
          label: '1. Well-tuned drone (Left Half σ < 0)',
          set: { sigma: -0.8, omega: 4.2 },
          text: 'Pole sits safely in the emerald Left Half Plane (σ = −0.8): after a wind gust tilts the quadcopter, its motors rapidly damp the wobble and lock smoothly back to level flight!'
        },
        {
          label: '2. Zero damping (On jω Axis σ = 0)',
          set: { sigma: 0.0, omega: 5.0 },
          text: 'Pole sits right on the amber vertical boundary (σ = 0): the wind gust never dies out — the quadcopter rocks back and forth endlessly with zero damping!'
        },
        {
          label: '3. Bad PID gain (Right Half σ > 0 — CRASH!)',
          set: { sigma: 0.45, omega: 5.0 },
          text: 'Pole crosses into the coral Right Half Plane (σ > 0): every correction overshoots HARDER than the last — the quadcopter violently oscillates out of control!'
        }
      ],
      dragHint: 'Drag the glowing × pole directly across the left s-plane stability map and watch the live quadcopter react instantaneously!',
      defaults: { sigma: -0.75, omega: 4.5 },
      params: [
        { key: 'sigma', label: 'Decay / Growth σ (Left=Safe, Right=Crash)', min: -2.0, max: 1.0, step: 0.05, col: 'emerald' },
        { key: 'omega', label: 'Wobble frequency ω (rad/s)', min: 0.0, max: 10.0, step: 0.2, col: 'blue' }
      ],
      actions: [
        { id: 'lapStable', label: 'Safe hover (σ<0)' },
        { id: 'lapCrit', label: 'No bounce (ω=0)' },
        { id: 'lapMargin', label: 'Endless wobble (σ=0)' },
        { id: 'lapUnstable', label: 'Flip crash (σ>0)' }
      ],
      formula: [
        sym('Drone Tilt θ(t)', 'wave', 'amber', 'Live quadcopter pitch angle following a wind gust.'),
        op('= e^('),
        scrub('sigma', 'sigma', 'emerald', 'Real coordinate σ: Negative shrinks gusts to zero; Positive makes gusts explode!'),
        op('t) · cos('),
        scrub('omega', 'omega', 'blue', 'Imaginary coordinate ω: Controls how rapidly the drone rocks back and forth.'),
        op('t)  |  '),
        out('regime', 'sigma', 'emerald', 'Instant flight stability verdict determined purely by σ.')
      ],
      views: {
        says: 'One point s = σ + jω encodes the entire transient behavior of a system: e^(σt) is the envelope (shrink or explode) and cos(ωt) is the oscillation rate.',
        sees: 'Left: The s-plane map with draggable pole ×; Top-right: A LIVE tilting quadcopter experiencing a wind gust; Bottom-right: Its pitch angle trace θ(t) over time.',
        bridge: 'Rocket thrust-vectoring autopilots, fighter jet fly-by-wire systems, active vehicle suspensions, and cruise control are all verified using Laplace s-plane pole placement.'
      },
      challenge: 'Click "No bounce (ω = 0)" so the pole sits straight on the negative real axis — watch the quadcopter recover smoothly with ZERO wobble!'
    },

    {
      id: 'ode', num: '10', cat: 'vectors',
      realApp: 'Real Application: Car Suspension & Shock Absorber Over a Speed Bump',
      title: 'Differential Equation: Designing a comfortable car shock absorber',
      subtitle: 'Tune real car mass m, shock-absorber oil damping c, and coil spring k to eliminate bounce after hitting a speed bump!',
      whatIsIt: 'A differential equation is simply Newton’s F = ma written as a live tug-of-war between three forces: the coil spring tries to snap the car back (k·x), the hydraulic shock absorber resists fast motion (c·x′), and the heavy car chassis resists sudden acceleration (m·x″).',
      whyInvented: 'You cannot guess a car’s future path from one number — you only know the FORCES pushing on it right now. Solving the differential equation reveals the entire future ride comfort curve from those local forces.',
      stories: [
        {
          label: '1. Broken shock absorber (c = 0.2)',
          set: { m: 1.2, c: 0.4, k: 16.0 },
          text: 'Almost no hydraulic damping (ζ ≈ 0.05): after hitting a speed bump, the car bobs up and down sickeningly for 6+ seconds because the spring energy has nowhere to dissipate!'
        },
        {
          label: '2. Sports-tuned critical damping (ζ = 1.0)',
          set: { m: 1.2, c: 8.8, k: 16.0 },
          text: 'At exactly c = 2√(mk) (ζ = 1.00), the shock absorber eats the bump in ONE crisp drop and settles dead-flat in under 1 second with ZERO secondary bounce!'
        },
        {
          label: '3. Over-stiff sluggish shock (ζ > 1.8)',
          set: { m: 1.2, c: 16.0, k: 10.0 },
          text: 'Too much damping makes the shock oil sluggish — the car won’t bounce, but it creeps painfully slowly back to ride height and feels harsh over consecutive potholes.'
        }
      ],
      dragHint: 'Tune Mass m, Shock Damping c, and Spring Stiffness k, then click "Hit speed bump!" to test cabin ride comfort live.',
      defaults: { m: 1.2, c: 1.2, k: 16.0 },
      params: [
        { key: 'm', label: 'Vehicle corner mass m', min: 0.5, max: 3.5, step: 0.1, col: 'blue' },
        { key: 'c', label: 'Shock-absorber damping c', min: 0.0, max: 18.0, step: 0.2, col: 'amber' },
        { key: 'k', label: 'Coil spring stiffness k', min: 4.0, max: 30.0, step: 0.5, col: 'teal' }
      ],
      actions: [
        { id: 'pluck', label: 'Hit speed bump!' },
        { id: 'odeCrit', label: 'Optimal ζ = 1.0' },
        { id: 'odeZero', label: 'Broken shock (c=0)' }
      ],
      formula: [
        scrub('m', 'm', 'blue', 'Chassis mass m: heavier car bounces more slowly (lower natural frequency).'),
        op('· x″ +'),
        scrub('c', 'c', 'amber', 'Hydraulic shock damping c: converts bounce energy into heat inside shock oil.'),
        op('· x′ +'),
        scrub('k', 'k', 'teal', 'Coil spring stiffness k: stronger spring snaps the chassis back faster.'),
        op('· x = 0  |  ζ ='),
        out('zeta', 'c', 'amber', 'Damping ratio ζ = c / (2√mk). Under 1 bounces; exactly 1 settles fastest without bounce!')
      ],
      views: {
        says: 'At every millisecond, three physical forces sum to zero: Chassis Inertia (mx″) + Shock Drag (cx′) + Spring Push (kx) = 0. The dimensionless number ζ tells you the ride regime instantly.',
        sees: 'Left: A live car wheel, coil spring, and hydraulic shock absorber absorbing a bump with real-time force arrows; Right: Cabin bounce curve x(t) and velocity phase portrait.',
        bridge: 'Automobile suspensions, aircraft landing gear oleo struts, seismic base isolators, and Dr. Praveen’s MRE semi-active dampers all optimize ζ in real time.'
      },
      challenge: 'Click "Optimal ζ = 1.0" then raise Mass m (loading 4 heavy passengers in the car) — notice ζ drops below 1 and bounce returns! That’s why luxury cars use active adaptive dampers.'
    },

    {
      id: 'gradient', num: '11', cat: 'vectors',
      realApp: 'Real Application: Autonomous Search Drone & AI Gradient Descent',
      title: 'Gradient (∇f): The compass that finds peaks or trains AI',
      subtitle: 'Pilot an autonomous drone searching for the strongest beacon peak — or walk downhill along −∇f to minimize AI error!',
      whatIsIt: 'Imagine standing blindfolded on a foggy mountain trying to reach the summit (or the lowest valley). Measure the slope purely East (∂f/∂x) and purely North (∂f/∂y): combining them gives the GRADIENT arrow ∇f — a magical compass pointing strictly up the steepest climb!',
      whyInvented: 'Modern AI models have millions of dials to tune, and aerospace engineers optimize wing shapes across dozens of variables. Following −∇f ("Gradient Descent") automatically walks downhill to the lowest-error solution without guessing blindly.',
      stories: [
        {
          label: '1. Find strongest radio peak (+∇f)',
          set: { surf: 'peaks', px: -0.2, py: -0.1, rollDir: 1 },
          text: 'Watch the search drone follow the amber gradient compass +∇f automatically: every step crosses contour lines at exactly 90° until it locks straight onto the summit (|∇f| = 0)!'
        },
        {
          label: '2. AI Gradient Descent (−∇f into valley)',
          set: { surf: 'bowl', px: -1.8, py: 1.5, rollDir: -1 },
          text: 'Reverse the arrow to −∇f (steepest descent): this is literally how ChatGPT, vision models, and optimal flight controllers minimize loss down into the bottom of an error bowl!'
        },
        {
          label: '3. Trapped at a Saddle Point!',
          set: { surf: 'saddle', px: 0.15, py: 0.9, rollDir: -1 },
          text: 'A mountain pass curves UP left/right but DOWN front/back. Notice the two slice graphs on the right show opposite curvatures — a famous headache in deep learning optimization!'
        }
      ],
      dragHint: 'Drag the drone anywhere across the terrain map, then click "Fly uphill (+∇f)" or "AI descent (−∇f)".',
      defaults: { surf: 'peaks', px: -0.4, py: -0.3, rollDir: 0 },
      params: [
        { key: 'px', label: 'East coordinate x', min: -2.2, max: 2.2, step: 0.05, col: 'coral' },
        { key: 'py', label: 'North coordinate y', min: -2.2, max: 2.2, step: 0.05, col: 'teal' }
      ],
      modes: { key: 'surf', label: 'Terrain / Loss', items: [
        { v: 'peaks', l: 'Radio Peaks' }, { v: 'bowl', l: 'AI Loss Bowl' }, { v: 'saddle', l: 'Saddle Pass' }
      ]},
      actions: [
        { id: 'rollUp', label: 'Fly uphill (+∇f)' },
        { id: 'rollDown', label: 'AI descent (−∇f)' },
        { id: 'rollStop', label: 'Hover' }
      ],
      formula: [
        sym('Compass ∇f', 'grad', 'amber', 'Steepest-climb compass vector — always strictly perpendicular to the elevation contour ring!'),
        op('= ('),
        out('gx', 'dx', 'coral', 'East-West slope ∂f/∂x (matches the coral X-slice curve on top right).'),
        op(','),
        out('gy', 'dy', 'teal', 'North-South slope ∂f/∂y (matches the teal Y-slice curve on bottom right).'),
        op(')  |  Steepness ='),
        out('gmag', 'grad', 'amber', 'How steep the ground is right here. Drops to 0.00 right at the peak or valley floor!')
      ],
      views: {
        says: 'Take the 1D slope heading East (∂f/∂x) and the 1D slope heading North (∂f/∂y). Together they form the single 2D arrow ∇f pointing in the exact steepest uphill direction.',
        sees: 'Left: Real elevation/signal contour map with live drone & gradient compass; Right: The exact East and North cross-section hill slices passing right under the drone.',
        bridge: 'Neural network training (backpropagation + gradient descent), heat conduction (q = −k∇T), wind blowing down pressure gradients (−∇P), and autonomous beacon homing all follow ∇f.'
      },
      challenge: 'Switch to "Radio Peaks", drag the drone to two different sides of the valley, and click "Fly uphill (+∇f)" — see how starting position decides WHICH local peak you find!'
    },

    {
      id: 'gaussian', num: '12', cat: 'vectors',
      realApp: 'Real Application: CNC Factory Bearing Quality Control (Six Sigma)',
      title: 'Gaussian Curve: Why factory tolerances control defect rates',
      subtitle: 'Watch real CNC-machined steel bearings pass through a laser caliper and sort into PASS vs SCRAP bins as you tune precision σ!',
      whatIsIt: 'No real machine cuts every part to the exact same micron — tiny vibrations, heat, and tool wear add up randomly. Whenever many small random errors combine, measurements naturally pile into the Gaussian Bell Curve: μ is the machine’s target setting, and σ measures how sloppy or precise the machine is.',
      whyInvented: 'Factory and aerospace engineers cannot inspect every part forever — the Gaussian curve predicts the exact % of parts that will pass quality limits (68% within ±1σ, 95% within ±2σ, 99.7% within ±3σ) before running a million-part production batch!',
      stories: [
        {
          label: '1. Standard ±1σ tolerance (68% yield)',
          set: { mu: 0.0, sigma: 1.0, x1: -1.0, x2: 1.0 },
          text: 'If your quality gate sits only ±1σ wide around target 10.00 mm, nearly 32% of machined bearings fail inspection (coral tails)! Click "Run +50 parts" to watch rejects pile up.'
        },
        {
          label: '2. Tight CNC precision (low σ = 0.5)',
          set: { mu: 0.0, sigma: 0.5, x1: -1.5, x2: 1.5 },
          text: 'Upgrading bearings and cutting vibration halves σ to 0.5! Notice the bell squeezes tall and narrow inside the green quality gates — Pass Yield leaps to 99.7% (Three Sigma)!'
        },
        {
          label: '3. Mis-calibrated tool (shifted μ = +1.1)',
          set: { mu: 1.1, sigma: 0.6, x1: -1.5, x2: 1.5 },
          text: 'Even a super-precise machine fails if its zero-offset drifts (μ = +1.1)! The whole bell slides past the upper spec limit — instantly alerting technicians to re-zero the cutter.'
        }
      ],
      dragHint: 'Drag the teal Lower Spec (LSL) and Upper Spec (USL) pins directly along the gauge, and click "Run +50 bearings"!',
      defaults: { mu: 0.0, sigma: 0.9, x1: -1.5, x2: 1.5 },
      params: [
        { key: 'mu', label: 'Machine calibration offset μ', min: -1.8, max: 1.8, step: 0.1, col: 'blue' },
        { key: 'sigma', label: 'Tool chatter / spread σ', min: 0.35, max: 1.8, step: 0.05, col: 'amber' },
        { key: 'x1', label: 'Lower Spec Limit (LSL)', min: -3.5, max: 2.5, step: 0.1, col: 'teal' },
        { key: 'x2', label: 'Upper Spec Limit (USL)', min: -2.5, max: 3.5, step: 0.1, col: 'teal' }
      ],
      actions: [
        { id: 'dropSamples', label: 'Run +50 bearings' },
        { id: 'clearSamples', label: 'Clear batch' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Pass Yield', 'prob', 'teal', 'Exact percentage of factory bearings passing between Lower & Upper Spec Limits.'),
        op('= P('),
        scrub('x1', 'prob', 'teal', 'Lower Spec Limit (too small -> scrap).'),
        op('≤ err ≤'),
        scrub('x2', 'prob', 'teal', 'Upper Spec Limit (too large -> scrap).'),
        op(') ='),
        out('prob', 'prob', 'teal', 'Predicted quality pass rate — compare with actual inspected parts below!'),
        op('  |  μ ='),
        scrub('mu', 'mu', 'blue', 'Mean offset μ: machine calibration center.'),
        op('  σ ='),
        scrub('sigma', 'sigma', 'amber', 'Standard deviation σ: lower σ means tighter, higher-precision machining!')
      ],
      views: {
        says: 'Total probability under the bell is always locked at 100%. The shaded area between your Lower and Upper spec limits directly predicts your manufacturing pass rate.',
        sees: 'Top shows a live CNC laser inspection station sorting bearings into PASS (emerald) and SCRAP (coral) bins; bottom plots the theoretical bell curve right over your real measured batch histogram!',
        bridge: 'Six Sigma aerospace manufacturing, GPS position accuracy circles, sensor Kalman filtering, and lab error bars all rely on μ and σ.'
      },
      challenge: 'Run 150 bearings, then tighten σ from 0.90 down to 0.45 and compare the Scrap Rate drop!'
    }
  ];

  return { CATEGORIES, LABS };
})();
