/* ============================================================================
 * kapushenoy.com/math — 12 Real-World Visual Mathematics Studios (v3)
 * Pedagogical Architecture (Make the Reader THINK):
 *   1. 4-Beat Invention Journey (Before it existed -> The Spark ->
 *      The Thought Process -> How It's Used Today)
 *   2. 3-Step Guided Real-World Walkthrough (auto-directs live physical twin)
 *   3. Dual-Reality Canvas: Real Engineering System <-> Living Color-Coded Formula
 *   4. Interactive "Pause & Think" Socratic Checkpoint (predict -> test -> reflect!)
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
      origin: {
        before: 'Before the 1660s, people could only calculate AVERAGE speed after a journey ended (e.g., 60 km ÷ 1 hour). Nobody knew how to define the exact speed of a falling stone or orbiting planet at ONE frozen instant — because at one frozen moment, distance moved is 0 and time elapsed is 0, giving the forbidden 0 ÷ 0.',
        spark: 'Galileo and Newton watched falling objects and curving planetary orbits and saw a contradiction: a cannonball clearly has a definite speed at every single instant — yet algebra broke down the moment you froze the clock.',
        process: 'Newton & Leibniz tried a clever mental pivot: NEVER set the time gap Δt straight to zero! Instead, measure speed over a tiny nonzero gap Δt, simplify the ratio algebraically so Δt cancels cleanly, and ask what single number the slope approaches as Δt shrinks infinitely close to zero.',
        today: 'That single thought process powers every car speedometer, police Doppler radar gun, aircraft climb-rate meter (dh/dt), structural strain gauge (du/dx), and PID braking controller.'
      },
      think: {
        question: 'Switch the trip profile to "Shuttle back & forth" and picture the car reaching the very highest crest right before reversing backward. At that exact turnaround instant, what MUST the dashboard speedometer read?',
        hint: 'Look at the slope of the distance curve right at the very top of a hill — is it tilting up, tilting down, or completely flat?',
        options: [
          { label: 'Maximum forward speed', ok: false, explain: 'Not quite! Before the crest it moves forward (+), and right after the crest it reverses (−). To switch from positive to negative smoothly, it must pass through something in between — test dragging t to the peak on "Shuttle" above!' },
          { label: 'Exactly 0.0 m/s (momentarily stopped)', ok: true, explain: 'Spot on! Right at any peak or valley, the tangent line goes perfectly flat (slope = 0). That simple observation is how engineers find maximum lift, minimum drag, and peak stress: set the derivative equal to zero!' },
          { label: 'Negative speed', ok: false, explain: 'Close — speed becomes negative right AFTER the crest while reversing. Right AT the exact turnaround instant, the car has neither forward nor backward motion yet. Try dragging t onto the crest above!' }
        ],
        deeper: 'Think deeper: Since slope = 0 happens at BOTH hilltops AND valley bottoms, how could an engineer tell a maximum apart from a minimum without looking at the graph? (Clue: look at how the slope ITSELF is changing!)'
      },
      stories: [
        {
          label: '1. Average speed (wide gap)',
          set: { fn: 'quad', x: 1.2, h: 1.4 },
          text: 'Between t = 1.2 s and t = 2.6 s (a wide 1.4 s gap), the car accelerates rapidly. The dashed amber secant only gives the coarse AVERAGE speed across that whole window — NOT the true speed at t = 1.2 s.'
        },
        {
          label: '2. Shrink gap Δt → 0',
          set: { fn: 'quad', x: 1.2, h: 0.02 },
          text: 'Now the two timing gates sit just 0.02 s apart! The secant snaps cleanly onto the curve as a TANGENT line — its slope now equals the car’s exact live speedometer reading.'
        },
        {
          label: '3. Reversing (slope < 0)',
          set: { fn: 'sin', x: 1.8, h: 0.02 },
          text: 'Switch to a stop-and-go shuttle trajectory: whenever the position curve slopes downward, the derivative turns NEGATIVE — telling you the vehicle is reversing backward!'
        }
      ],
      dragHint: 'Drag the blue pin t or teal pin t+Δt directly on the distance graph, or click the 3 walkthrough steps above.',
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
        says: 'Take how many meters the car moved (Δs) and divide by elapsed time (Δt). As Δt shrinks toward zero, average speed becomes instantaneous speedometer speed.',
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
      origin: {
        before: 'For two thousand years, people could only calculate areas and volumes of straight-edged shapes like rectangles, triangles, and boxes. Finding the volume of a curved wine barrel, total aerodynamic lift over a curved wing, or total fuel from a fluctuating valve required clumsy physical weighing or crude guesswork.',
        spark: 'Archimedes — and later Riemann and Leibniz — asked a bold question: what if EVERY curved shape is secretly just thousands of razor-thin ordinary rectangles standing side by side?',
        process: 'Slice a varying flow curve into N skinny time slivers Δt. During one tiny sliver, the flow barely changes, so Volume ≈ Flow × Δt. Adding all N slivers and letting N → ∞ eliminated the staircase error completely — and revealed the shock discovery that integration is the exact reverse of the derivative!',
        today: 'Integrating varying rates powers aircraft fuel totalizers, GPS-denied drone dead-reckoning (integrating acceleration twice into position), wing pressure-to-lift calculators, and EV battery range gauges.'
      },
      think: {
        question: 'On Story 3 ("Fill then drain"), the valve pumps fuel IN during the first 1.6 s, then reverses and pumps fuel OUT (coral area below zero). If you drag stop time b farther right into the coral zone, what happens to the net fuel in the tank?',
        hint: 'Think physically: if a pump sucks fuel BACK OUT of the wing tank, does total fuel inside increase or decrease?',
        options: [
          { label: 'Net fuel keeps increasing because area is always positive', ok: false, explain: 'Careful! In geometry a painted fence has positive area, but in physics a curve BELOW zero means negative flow (draining out!). Click Story 3 and watch the tank level drop as b moves right.' },
          { label: 'Net fuel drops as the coral negative slices subtract from the earlier blue slices', ok: true, explain: 'Exactly right! An integral tracks SIGNED accumulation. Positive flow fills the tank; negative flow drains it. If the blue and coral areas match in size, net change is literally 0.00 L!' },
          { label: 'The tank immediately empties to zero the moment flow turns negative', ok: false, explain: 'Not instantaneously — draining takes time! All the fuel pumped in earlier is still in the tank and drains out gradually slice by slice. Watch the live fuel tank on Story 3!' }
        ],
        deeper: 'Think deeper: If a car accelerates forward (+v) and then reverses home (−v), the signed integral of velocity gives net displacement (0 m). How would you modify the integrand to measure total odometer distance instead?'
      },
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
          label: '3. Negative flow = draining!',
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
      challenge: 'Click Story 3 ("Negative flow = draining!") and drag stop time b slowly rightward — find the exact time where net tank fuel drops back to zero!'
    },

    {
      id: 'taylor', num: '03', cat: 'calc',
      realApp: 'Real Application: Pendulum & Flight-Computer Chip',
      title: 'Taylor Series: How computers calculate sin(θ) using only + and ×',
      subtitle: 'See why small-angle physics uses sin(θ) ≈ θ, where that shortcut fails on a real pendulum, and how extra terms rescue accuracy.',
      origin: {
        before: 'Before Taylor and Madhava of Sangamagrama (Kerala, ~1400 CE!), engineers and navigators had NO way to compute sin(37°) or e^0.4 directly — they carried massive printed lookup books painstakingly calculated by hand using geometric chord halving.',
        spark: 'Madhava and Brook Taylor noticed something astonishing: if you zoom in closely on ANY smooth curve, it looks flat (a constant), then like a tilted line (x), then a gentle parabola (x²), then an S-bend (x³).',
        process: 'They asked: if we build a polynomial whose height, 1st slope, 2nd bend, and Nth bend at anchor point a all EXACTLY match the target function, how close will the curves stay? Dividing each nth derivative by n! kept earlier derivatives untouched — unlocking an exact recipe using ONLY + and ×!',
        today: 'Every microcontroller (including Arduino), scientific calculator, GPS orbital propagator, and linearized flight-control law (sin θ ≈ θ) relies on truncated Taylor/Chebyshev polynomials.'
      },
      think: {
        question: 'Look at the two swinging pendulums on Story 1 (N = 1, where the chip replaces sin(θ) with just θ). At wide angles like 75°, why does the teal chip pendulum swing slightly FASTER than the true gray pendulum?',
        hint: 'Check the graph on the right at θ = 1.3 rad (75°): is the straight teal line y = θ ABOVE or BELOW the true dashed curve sin(θ)?',
        options: [
          { label: 'Because θ is LARGER than sin(θ), so the chip overestimates the restoring gravity pull!', ok: true, explain: 'Brilliant reasoning! Since θ > sin(θ) for every nonzero angle, the linear shortcut pretends gravity pulls harder than it really does — making the linear pendulum tick faster than reality!' },
          { label: 'Because adding more terms slows down the computer CPU', ok: false, explain: 'Good engineering thought, but here both pendulums run in identical physics time — the drift comes strictly from the math error between the straight line θ and curved sin(θ). Compare N = 1 vs N = 7!' },
          { label: 'Because sin(θ) is always larger than θ', ok: false, explain: 'Check the plot on the right! The straight tangent line y = θ shoots straight UP above the curving sine wave, so θ > sin(θ). Adding −θ³/6 (N = 3) immediately bends it back down!' }
        ],
        deeper: 'Think deeper: Why did the degree-2 term (x²) have ZERO effect when approximating sin(x) at a = 0? (Hint: is sin(x) symmetric left-to-right like x², or antisymmetric like x and x³?)'
      },
      stories: [
        {
          label: '1. Small-angle shortcut (N = 1)',
          set: { fn: 'sin', n: 1, a: 0.0 },
          text: 'At N = 1, the teal line is literally sin(θ) ≈ θ! Notice it matches the real pendulum closely near 0° (small swing), but drifts visibly out of sync at wide 75° swings (coral error).'
        },
        {
          label: '2. Cubic correction (N = 3)',
          set: { fn: 'sin', n: 3, a: 0.0 },
          text: 'Subtracting just ONE extra term (−θ³/6) bends the straight line downward so it hugs the true sine curve all the way past ±90° — accurate enough for most robotics joints!'
        },
        {
          label: '3. Flight-grade precision (N = 9)',
          set: { fn: 'sin', n: 9, a: 0.0 },
          text: 'With 5 nonzero terms up to θ⁹/9!, the coral error ribbon disappears across an entire full swing cycle. Both pendulums stay locked in unison — just like an onboard flight chip!'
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
      origin: {
        before: 'Before matrices, solving systems of 5 or 50 linked engineering equations meant writing huge webs of variables and eliminating them one by one — and nobody realized those numbers were secretly describing geometric motion.',
        spark: 'Arthur Cayley (1858) and earlier Chinese & Japanese mathematicians (Nine Chapters, Seki Takakazu) noticed that the same pattern of multiplications kept repeating — and that a grid of coefficients actually transforms an entire coordinate sheet in one stroke.',
        process: 'Instead of tracking millions of individual points on an aluminum panel, simply record where the two unit edges î = (1,0) and ĵ = (0,1) land! Those two landing coordinates become the columns of matrix A, and the parallelogram area ad − bc (the determinant) instantly reveals whether area stretched, flipped backward, or collapsed to zero!',
        today: 'Every 3D CAD engine, video-game GPU, robot-arm kinematic chain, and Finite Element Jacobian mesh check relies on matrices and determinants.'
      },
      think: {
        question: 'Suppose you rotate the riveted aluminum wing panel by 45° cleanly without stretching or shrinking it. All 4 matrix numbers change from [1, 0 / 0, 1] to [0.71, −0.71 / 0.71, 0.71]. What MUST det(A) equal?',
        hint: 'Ask yourself what det(A) physically measures: did rotating a metal plate make the plate physically bigger, smaller, or mirror-flipped?',
        options: [
          { label: '0.00 (because the numbers cancel out)', ok: false, explain: 'Be careful with the minus sign! ad − bc = (0.71)(0.71) − (−0.71)(0.71) = 0.50 + 0.50! Even better, think physically: did rotating the plate crush its area to zero?' },
          { label: 'Exactly +1.00 (rotation preserves both area and orientation!)', ok: true, explain: 'Exactly! Rotating a rigid plate changes neither its physical area nor its left/right orientation — so EVERY pure rotation matrix has det(A) = +1.00! Click "Rotate 45°" above to verify!' },
          { label: '45.00 (the rotation angle)', ok: false, explain: 'Determinant measures the AREA MULTIPLIER, never the angle in degrees. Since a rigid rotation keeps the 1×1 plate at exact 1× area, det(A) stays +1.00!' }
        ],
        deeper: 'Think deeper: Why is it mathematically impossible to write an inverse matrix A⁻¹ that "un-crushes" a wing panel once det(A) = 0? (Hint: if 1,000 different points all got squashed onto the same single line, how could you know where each one came from?)'
      },
      stories: [
        {
          label: '1. Pure shear strain',
          set: { a: 1.0, b: 1.1, c: 0.0, d: 1.0 },
          text: 'The top edge of the aluminum wing panel slides sideways while height stays fixed. Notice det(A) = 1.00 — pure shear distorts shape WITHOUT changing panel area!'
        },
        {
          label: '2. Mirror flip (det < 0)',
          set: { a: -1.0, b: 0.2, c: 0.1, d: 1.0 },
          text: 'Drag ĵ across î and the aluminum panel literally flips inside-out (notice the "F" stencil flips backward!). A NEGATIVE determinant means orientation inverted — an illegal tangled element in FEM!'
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
      origin: {
        before: 'Before Euler and Cauchy, predicting how a multi-story building, spinning planet, or aircraft wing vibrates was an algebra nightmare: Floor 1 pulls on Floor 2 while Floor 2 simultaneously pulls back on Floor 1, creating tangled equations nobody could untangle cleanly.',
        spark: 'Euler (1750s) and Cauchy (1820s) noticed a surprising physical clue: if you push a coupled system in almost ANY direction it wobbles chaotically — EXCEPT along a few hidden "magic shapes" where every single mass suddenly moves in pure, effortless single-frequency harmony!',
        process: 'They reversed the question: instead of wrestling with messy motion, ask stiffness matrix K directly — "Which special displacement shapes v produce restoring forces K·v pointing straight back along the EXACT same shape v, merely scaled by one number λ?" Writing K·v = λ·v decoupled the entire building into independent single-frequency modes (v = shape, λ = ω²)!',
        today: 'Every earthquake-safe skyscraper, aircraft wing flutter test, jet-turbine blade Campbell diagram, quantum orbital, and Google PageRank algorithm runs on eigenvalues and eigenvectors.'
      },
      think: {
        question: 'Compare Mode 1 (both floors swaying together in-phase) vs Mode 2 (floors snapping in opposite directions) on our 2-story building. Why is Mode 2’s natural frequency f₂ ALWAYS much higher than Mode 1’s frequency f₁?',
        hint: 'Watch the amber upper-floor columns in Mode 1 vs Mode 2! In which mode do those columns bend and shear far more severely for the same floor motion?',
        options: [
          { label: 'Because in Mode 2 the upper columns bend violently in opposite directions, creating much higher effective stiffness (larger λ₂)!', ok: true, explain: 'Nailed it! Natural frequency scales with √(stiffness / mass) = √λ. In Mode 1, Floor 2 rides gently along with Floor 1 so the upper columns barely bend (low λ₁, slow sway). In Mode 2, they fight in opposite directions — creating huge restoring stiffness λ₂ and fast snapping!' },
          { label: 'Because Floor 2 becomes lighter during Mode 2', ok: false, explain: 'Both concrete floors have the exact same constant mass in both modes! The difference is purely how severely the columns deform — switch between Story 2 and Story 3 and watch the amber column bend!' },
          { label: 'Because earthquakes always shake faster at the top floor', ok: false, explain: 'Natural frequencies f₁ and f₂ are built-in properties of the building itself (determined purely by stiffness K and mass M), completely independent of the earthquake!' }
        ],
        deeper: 'Think deeper: If an earthquake shakes the ground at 0.33 Hz (matching f₁) vs 0.84 Hz (matching f₂), which floor’s columns are in greater danger of shearing apart first — and how could you shift f₁ away from the danger zone using k₁ or a Tuned Mass Damper?'
      },
      stories: [
        {
          label: '1. Random push (messy wobble)',
          set: { k1: 12, k2: 10, mode: 'mix' },
          text: 'Pull ONLY the top floor and release: this starting shape is NOT an eigenvector! Floor 1 and Floor 2 transfer energy back and forth chaotically, and on the right K·u twists OFF the line of u.'
        },
        {
          label: '2. Mode 1 (Eigenvector v₁ — In Phase)',
          set: { k1: 12, k2: 10, mode: 'm1' },
          text: 'THIS is Eigenvector v₁! Both floors sway LEFT and RIGHT together in pure smooth unison at the lowest natural frequency f₁ = √λ₁ / 2π. On the right, K·v₁ locks dead-straight onto v₁!'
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
        sees: 'Left: A real 2-story steel frame shaking in real time! Right: The exact same matrix K acting on push vector u — notice K·u locks dead-straight ONLY when you align u with Mode 1 or Mode 2.',
        bridge: 'Aircraft wing flutter, turbine blade Campbell diagrams, earthquake-safe buildings, and Google PageRank all depend on finding eigenvectors and eigenvalues.'
      },
      challenge: 'Click "Soft ground floor" (low k₁) and switch to Mode 1 — notice almost ALL the bending concentrates on the ground columns while the top story rides rigidly on top!'
    },

    {
      id: 'dot', num: '06', cat: 'linalg',
      realApp: 'Real Application: Tug Rope Pulling a Cargo Crate (Mechanical Work)',
      title: 'Dot Product: How much of your effort actually helps',
      subtitle: 'Pull a real cargo crate along a track at any angle and see useful forward pull versus wasted sideways force.',
      origin: {
        before: 'In 1800s physics, computing mechanical work, magnetic flux, or the angle between two 3D arrows meant decomposing every vector into messy right triangles and applying the tedious Law of Cosines over and over.',
        spark: 'Josiah Willard Gibbs and Oliver Heaviside noticed that nature constantly asks ONE question: "How much of vector A actually points along vector B?"',
        process: 'They defined a direct coordinate product aₓbₓ + aᵧbᵧ + a_zb_z. Because perpendicular axes cancel to zero (î·ĵ = 0) and aligned axes give 1 (î·î = 1), that tiny sum automatically equals |a||b|cos(θ) — giving exact shadow projection with ZERO trigonometry!',
        today: 'Mechanical work W = F·d, solar panel wattage vs sun angle, 3D video-game shading, aerodynamic drag projection, and AI semantic search embeddings all compute billions of dot products per second.'
      },
      think: {
        question: 'Suppose you pull the heavy cargo crate with maximum 4.0 N rope tension, but your rope points strictly sideways at 90° to the steel rails. How much useful mechanical work moves the crate forward?',
        hint: 'Drag the blue rope handle straight up to 90° and watch the amber forward shadow arrow and the rail track motion!',
        options: [
          { label: '8.0 Joules (4.0 N × 2.0 m)', ok: false, explain: 'That would only happen at 0° when 100% of your tension pulls straight along the rails! At 90°, none of your pull points forward.' },
          { label: 'Exactly 0.0 Joules — 100% of your effort grinds sideways against the rails!', ok: true, explain: 'Exactly! At 90°, cos(90°) = 0, so the forward shadow vanishes completely. Force without alignment produces ZERO mechanical work — which is also why Earth’s gravity does zero work on a satellite in a circular orbit!' },
          { label: '−4.0 Joules (negative braking work)', ok: false, explain: 'Negative work only happens PAST 90° (between 91° and 180°), when your rope actually pulls backward against the crate’s travel direction!' }
        ],
        deeper: 'Think deeper: If a satellite orbits Earth in a perfect circle, Earth’s gravity pulls strictly at 90° to the satellite’s velocity at every instant. Using the dot product, explain why a satellite needs ZERO fuel to maintain its speed forever!'
      },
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
        sees: 'Top shows the real cargo crate sliding along rails (watch its speed drop to dead zero at 90° and reverse past 90°!); bottom splits rope tension into Useful Pull (amber) vs Wasted Rail Force (coral).',
        bridge: 'Mechanical work W = F·d, solar panel wattage vs sun angle, aerodynamic lift/drag projection, and cosine similarity in AI search engines are all dot products.'
      },
      challenge: 'Set tension to maximum (4.0 N) and angle to 90° — watch the crate freeze completely because cos(90°) = 0!'
    },

    {
      id: 'euler', num: '07', cat: 'waves',
      realApp: 'Real Application: Spinning AC Power Generator & Wall-Socket Wave',
      title: "Euler's Formula: Why spinning rotors create sine waves",
      subtitle: 'Watch a real AC generator magnet spin inside copper coils and generate the exact alternating voltage wave via e^(iθ).',
      origin: {
        before: 'Before 1748, exponential growth (eˣ) and oscillating waves (cos θ, sin θ) lived in two totally separate worlds — and adding phase-shifted waves in AC circuits or vibrations required monstrous trigonometric sum-to-product identities.',
        spark: 'Leonhard Euler laid out the infinite Taylor series for eˣ, cos x, and sin x next to each other and noticed a breathtaking coincidence: they contained the EXACT SAME terms, differing only by alternating plus/minus signs!',
        process: 'He tried substituting an imaginary exponent x = iθ (where i² = −1, i³ = −i, i⁴ = +1). The alternating minus signs fell straight into place, uniting exponentials and circles in one equation: e^(iθ) = cos θ + i sin θ — turning trig calculus into simple rotation!',
        today: 'Every AC power grid (3-phase phasors), 5G/Wi-Fi radio modulator, radar phased array, and vibration Frequency Response Function (FRF) runs on Euler’s rotating phasors.'
      },
      think: {
        question: 'In AC electronics, multiplying a voltage phasor arrow by i (which equals e^(i·π/2)) shows up inside every inductor and capacitor equation. What does multiplying by i physically DO to the rotating arrow?',
        hint: 'Look at the generator circle when θ increases by π/2 (90°): does the arrow grow longer, or does it just rotate?',
        options: [
          { label: 'It doubles the voltage amplitude', ok: false, explain: 'Notice |e^(iθ)| is ALWAYS equal to 1! An imaginary exponent never stretches an arrow — it strictly rotates it.' },
          { label: 'It rotates the arrow 90° counterclockwise (a quarter-cycle phase shift!) without changing length', ok: true, explain: 'Spot on! Multiplying by i is pure 90° rotation — which is why inductors (+jωL) shift AC voltage 90° AHEAD of current, and capacitors (1/jωC) shift it 90° BEHIND!' },
          { label: 'It flips the arrow upside down by 180°', ok: false, explain: 'A 180° flip is multiplying by −1 = i² = e^(iπ)! A single factor of i is HALF of a 180° flip — exactly 90°!' }
        ],
        deeper: 'Think deeper: Since multiplying by i rotates 90°, doing it TWICE (i × i = i²) rotates 180° — landing straight on −1! Does i² = −1 suddenly feel completely logical rather than mysterious?'
      },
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
          label: '3. Phase flip — Euler’s Identity (θ = π)',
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
      origin: {
        before: 'Before 1807, mathematicians firmly believed that sharp-cornered shapes (like a rectangular digital pulse or triangular plucked string) could NEVER be built out of smooth, infinitely curvy sine waves — the Paris Academy even rejected Fourier’s first paper in disbelief!',
        spark: 'While studying how heat spreads around a cannon barrel and metal ring, Joseph Fourier realized sine waves were the ONLY shapes whose curvature stayed proportional to themselves — meaning heat equations became trivial if you wrote shapes as sums of sines.',
        process: 'Fourier discovered a "frequency filter" trick: multiply ANY messy repeating signal by a test frequency sin(nωt) and average over one cycle. Every non-matching frequency cancels cleanly to zero, leaving behind the EXACT amplitude Aₙ of harmonic n!',
        today: 'Fast Fourier Transforms (FFT) diagnose cracked jet-engine bearings before failure, compress MP3 audio and JPEG photos, power noise-canceling headphones, and reconstruct MRI brain scans.'
      },
      think: {
        question: 'Select Story 3 ("Faulty engine shaft"). On the time graph, the vibration just looks like one messy distorted wiggle — so why is the FFT bar chart below the #1 tool for aircraft maintenance engineers?',
        hint: 'Look at the two distinct bars popping up in the bottom FFT spectrum on Story 3: what hidden secrets do they separate?',
        options: [
          { label: 'Because FFT separates tangled vibrations into individual frequency spikes — immediately pinpointing 1ω shaft imbalance vs 3ω bearing/blade defect!', ok: true, explain: 'Exactly! Every rotating part (shaft, gear teeth, bearing balls, blades) knocks at its own exact RPM multiple. In time they mash together; in the Fourier spectrum every faulty part raises its own unmistakable flag!' },
          { label: 'Because FFT automatically fixes the mechanical vibration', ok: false, explain: 'FFT is a diagnostic X-ray, not a damper — it reveals WHICH exact component is vibrating so technicians balance or replace the right part!' },
          { label: 'Because time graphs cannot show how loud a vibration is', ok: false, explain: 'Time graphs DO show peak loudness, but they hide which frequency caused it. Knowing whether a knock happens at 1× RPM or 3× RPM tells you WHAT broke!' }
        ],
        deeper: 'Think deeper: Switch back to "Digital PWM" (Square wave) and slide K up to 15. Why do sharp digital edges require VERY high frequencies — and why do cheap audio cables or long wires round off sharp square pulses?'
      },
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
      origin: {
        before: 'Before Laplace and electrical pioneer Oliver Heaviside (1890s), tuning an aircraft autopilot or telephone amplifier meant re-solving painful differential calculus equations from scratch every time you changed a single feedback gain!',
        spark: 'Heaviside noticed something bold: Fourier’s pure sine waves couldn’t analyze circuits that GROW or DECAY over time — what if we probe systems with damped/growing spirals e^(σ+jω)t instead?',
        process: 'Multiplying by e^(−st) turned calculus derivatives (d/dt) into plain algebraic multiplication by s! Suddenly, the entire stability of a multi-loop flight controller reduced to checking ONE map: the roots ("poles") of the denominator on the complex s-plane!',
        today: 'Every quadcopter PID controller, SpaceX landing rocket thrust-vectoring autopilot, fighter-jet fly-by-wire computer, and cruise-control ECU is certified by proving all closed-loop poles sit safely in the Left Half Plane (σ < 0).'
      },
      think: {
        question: 'Suppose a quadcopter’s pole sits safely at σ = −0.8, ω = 2.0. Now you drag the pole straight UPWARD to σ = −0.8, ω = 9.0 (same negative σ, much higher ω). What happens to the flying drone?',
        hint: 'Remember the two separate jobs of s = σ + jω: horizontal σ controls decay/growth, while vertical ω controls wobble rate. Try dragging × straight up on the left map!',
        options: [
          { label: 'It flips upside down and crashes immediately', ok: false, explain: 'No crash! As long as σ stays strictly negative (left of the vertical axis), e^(−0.8t) ALWAYS shrinks gusts down to zero!' },
          { label: 'It still stabilizes at the exact same settling speed, but wobbles back and forth much faster!', ok: true, explain: 'Spot on! Keeping σ = −0.8 locks the exact same decay envelope e^(−0.8t), while raising ω from 2 to 9 simply speeds up the cos(ωt) ripples inside that shrinking envelope!' },
          { label: 'It stops oscillating completely and levels out with zero bounce', ok: false, explain: 'Zero oscillation happens when you drag ω DOWN to 0.0 (sitting straight on the horizontal real axis), not upward!' }
        ],
        deeper: 'Think deeper: Why do engineers leave a "stability margin" (putting poles well to the left of σ = 0 instead of right at σ = −0.05)? Think about what happens if a real drone carries extra payload or experiences battery sag!'
      },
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
      origin: {
        before: 'Early physics could analyze static bridges sitting motionless, or objects rolling at steady velocity — but nobody had a way to predict the future path of a vibrating car wheel when the forces pushing it depend on its OWN changing position and velocity!',
        spark: 'Isaac Newton discovered that nature never hands us the final formula for x(t) directly — nature only hands us a local rule tying acceleration x″ to current forces (F = ma).',
        process: 'Balancing spring push (−kx) and shock-absorber oil drag (−cx′) against inertia (mx″) gave mx″ + cx′ + kx = 0. Testing an exponential guess e^(rt) revealed one magic dimensionless ratio ζ = c / (2√mk) that classifies EVERY vibrating system in the universe!',
        today: 'Automobile suspensions, aircraft landing-gear oleo struts, door closers, earthquake base isolators, and Dr. Praveen’s semi-active MRE vibration dampers all tune ζ directly.'
      },
      think: {
        question: 'Your car suspension is tuned to optimal critical damping (ζ = 1.0) with just the driver inside. Now 4 heavy passengers climb in, raising corner mass m while coil k and shock c stay fixed. What happens to the ride?',
        hint: 'Look at ζ = c / (2√(m·k)): mass m sits in the DENOMINATOR! Try clicking "Optimal ζ = 1.0" above, then dragging Mass m higher!',
        options: [
          { label: 'ζ drops below 1.0 — the car becomes underdamped and starts bouncing after speed bumps!', ok: true, explain: 'Spot on! Heavier mass in the denominator shrinks ζ = c / (2√mk) below 1. That is the exact reason loaded trucks bounce more — and why smart luxury & defense vehicles use semi-active MR/MRE dampers that automatically raise c when load increases!' },
          { label: 'ζ rises above 1.0 — the suspension locks up stiffly', ok: false, explain: 'Check where m sits in ζ = c / (2√mk)! Because m is on the bottom, raising m makes ζ SMALLER, not larger. Test it right now by sliding Mass m up!' },
          { label: 'ζ stays 1.0 because damping only depends on shock-absorber oil', ok: false, explain: 'The raw damping constant c stays fixed, but critical damping requires matching c to 2√(mk) — so changing mass m changes ζ!' }
        ],
        deeper: 'Think deeper: Why do engineers rarely build car shocks with ζ = 3.0 (heavily overdamped) even though ζ = 3.0 guarantees zero bounce? (Hint: watch Story 3 and imagine hitting TWO speed bumps 1 second apart!)'
      },
      stories: [
        {
          label: '1. Broken shock absorber (c = 0.4)',
          set: { m: 1.2, c: 0.4, k: 16.0 },
          text: 'Almost no hydraulic damping (ζ ≈ 0.05): after hitting a speed bump, the car bobs up and down sickeningly for 6+ seconds because spring energy has nowhere to dissipate!'
        },
        {
          label: '2. Optimal critical damping (ζ = 1.0)',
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
      origin: {
        before: '1D calculus could optimize ONE knob easily (find where f′(x) = 0), but real mountains, heat fields, wing shapes, and AI networks depend on 2, 20, or billions of knobs simultaneously — leaving infinitely many compass directions to search!',
        spark: 'William Rowan Hamilton (1840s) and Gibbs realized you do NOT need to test all 360° compass headings on a hillside — measuring just TWO perpendicular slopes (East and North) secretly encodes the slope in EVERY direction!',
        process: 'Packing the two partial slopes into one vector ∇f = (∂f/∂x, ∂f/∂y) meant any step u changes elevation by the dot product ∇f · u. Since a dot product is maximized when two arrows align, stepping along +∇f is GUARANTEED to climb fastest — and stepping along −∇f descends fastest!',
        today: 'Every neural network (ChatGPT, vision models) trains by walking downhill along −∇Loss ("Gradient Descent"), while heat conduction (−k∇T), wind pressure (−∇P), and beacon-homing drones all follow gradients.'
      },
      think: {
        question: 'Suppose you stand on the hillside and walk strictly ALONG a single contour ring (staying at the exact same altitude so your height neither rises nor falls). What angle does your walking direction make with the amber gradient arrow ∇f?',
        hint: 'Remember: elevation change = ∇f · (walking step). If elevation change is ZERO, what angle gives a zero dot product?',
        options: [
          { label: '0° (same direction as ∇f)', ok: false, explain: 'Walking along +∇f climbs at the STEEPEST possible rate — your elevation changes fastest instead of staying level!' },
          { label: 'Exactly 90° perpendicular — zero elevation change means ∇f · step = 0!', ok: true, explain: 'Brilliant connection! Walking along a flat contour means zero altitude change, so ∇f · step = 0, forcing ∇f to always cut strictly at 90° across every contour ring! Check the amber arrow on the map above!' },
          { label: '180° opposite to ∇f', ok: false, explain: 'Walking 180° opposite (−∇f) drops downhill as steeply as possible (AI Gradient Descent)!' }
        ],
        deeper: 'Think deeper: On Story 1 ("Radio Peaks"), notice there are TWO different mountain peaks. If a drone only looks at its local gradient compass ∇f, can it ever guarantee it found the TALLEST peak on the entire map? (This is the famous "local optimum" trap in AI!)'
      },
      stories: [
        {
          label: '1. Find strongest radio peak (+∇f)',
          set: { surf: 'peaks', px: -0.2, py: -0.1, rollDir: 1 },
          text: 'Watch the search drone follow the amber gradient compass +∇f automatically: every step crosses contour lines at exactly 90° until it locks straight onto the summit (|∇f| = 0)!'
        },
        {
          label: '2. AI Gradient Descent (−∇f into valley)',
          set: { surf: 'bowl', px: -1.8, py: 1.5, rollDir: -1 },
          text: 'Reverse the arrow to −∇f (steepest descent): this is literally how neural networks and optimal flight controllers minimize error down into the bottom of a loss bowl!'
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
      origin: {
        before: 'In the 1700s, astronomers measuring the exact orbit of a newly spotted planet or comet got slightly different readings every night — and had no mathematical rule for combining noisy measurements or predicting how rare big errors really were.',
        spark: 'Abraham de Moivre (1733) and Carl Friedrich Gauss (1809) noticed an eerie pattern: whether you toss 100 coins, measure star angles, or machine steel shafts, adding dozens of tiny independent random nudges ALWAYS builds the exact same smooth bell shape!',
        process: 'Gauss worked backward: assuming the arithmetic average μ is the single best estimate of truth, he solved for the ONLY probability curve with that property — deriving (1/σ√2π)·e^(−(x−μ)²/2σ²), where total area is locked to 100% and spread σ sets exact defect odds!',
        today: 'Six Sigma aerospace manufacturing, GPS accuracy circles, sensor Kalman filters, wind-gust turbulence models, and clinical trials all depend on μ and σ.'
      },
      think: {
        question: 'Your CNC factory upgrades its spindle bearings, cutting random tool chatter σ in HALF (from 1.0 down to 0.5) while keeping mean μ centered. Because total probability area under the bell MUST stay 100%, what happens to the height of the center peak?',
        hint: 'Imagine squeezing a fixed ball of clay to HALF its width — does it get flatter or taller? Test Story 1 vs Story 2 above!',
        options: [
          { label: 'The peak drops shorter because errors are smaller', ok: false, explain: 'Remember: the bell height is PROBABILITY DENSITY (how tightly packed bearings are near the exact target 10.00 mm), NOT error size! When parts crowd closer to target, density shoots UP!' },
          { label: 'The peak DOUBLES in height — packing far more bearings tightly inside the green PASS zone!', ok: true, explain: 'Exactly right! Because Area = width × height must stay locked at 1.000 (100% of produced parts), cutting width σ in half forces peak height 1/(σ√2π) to DOUBLE — slashing factory scrap from 32% down to just 0.3%!' },
          { label: 'The peak height stays unchanged', ok: false, explain: 'If width halved while height stayed the same, total area would shrink to 50% — impossible because 100% of bearings must have SOME diameter!' }
        ],
        deeper: 'Think deeper: Look at Story 3 ("Mis-calibrated tool"). A technician has a super-precise machine (low σ = 0.6), yet scrap rate still explodes! Why must quality engineers monitor BOTH accuracy (mean μ) AND precision (spread σ)?'
      },
      stories: [
        {
          label: '1. Standard ±1σ gate (68% yield)',
          set: { mu: 0.0, sigma: 1.0, x1: -1.0, x2: 1.0 },
          text: 'If your quality gate sits only ±1σ wide around target 10.00 mm, nearly 32% of machined bearings fail inspection (coral tails)! Click "Run +50 bearings" to watch rejects pile up.'
        },
        {
          label: '2. Tight CNC precision (σ = 0.5)',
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
