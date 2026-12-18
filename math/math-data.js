/* ============================================================================
 * kapushenoy.com/math — 12 Interactive "Formula = Living Geometry" Modules
 * Each module links every formula symbol (color, hover highlight, inline scrub)
 * directly to a real-time 2D geometric canvas and an engineering bridge.
 * ============================================================================ */

window.MathLabsData = (function () {
  'use strict';

  const CATEGORIES = [
    { id: 'all',     label: 'All 12 modules' },
    { id: 'calc',    label: 'Calculus & Change' },
    { id: 'linalg',  label: 'Linear Algebra' },
    { id: 'waves',   label: 'Waves & Transforms' },
    { id: 'vectors', label: 'ODE, Vectors & Stats' }
  ];

  /* Token helper builders:
   * - op(text)           : neutral punctuation / operator
   * - sym(text,hl,col,tip): hoverable color-coded symbol
   * - scrub(key,hl,col,tip,fmt): inline drag-to-scrub numeric value inside formula
   * - out(key,hl,col,tip) : live computed value updated at 60 FPS inside formula
   */
  const op = (t) => ({ k: 'op', t });
  const sym = (t, hl, col, tip) => ({ k: 'sym', t, hl, col, tip });
  const scrub = (key, hl, col, tip, prefix = '', suffix = '') => ({ k: 'scrub', key, hl, col, tip, prefix, suffix });
  const out = (key, hl, col, tip) => ({ k: 'out', key, hl, col, tip });

  const LABS = [
    {
      id: 'deriv', num: '01', cat: 'calc',
      title: 'Derivative as instant slope',
      subtitle: 'Shrink the step gap h toward zero and watch a secant line snap into instantaneous velocity.',
      dragHint: 'Drag the amber dot x or cyan dot x+h directly on the curve, or drag any underlined number in the formula.',
      defaults: { fn: 'quad', x: 1.0, h: 1.2 },
      params: [
        { key: 'x', label: 'Anchor position x', min: -2.4, max: 2.4, step: 0.05, col: 'amber' },
        { key: 'h', label: 'Step gap h', min: -1.8, max: 1.8, step: 0.02, col: 'teal' }
      ],
      modes: { key: 'fn', label: 'Curve', items: [
        { v: 'quad', l: 'x²' }, { v: 'sin', l: 'sin(x)' }, { v: 'cubic', l: '0.25x³ − x' }
      ]},
      actions: [
        { id: 'shrinkH', label: 'Animate h → 0' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym("f′(x)", 'slope', 'amber', 'Instantaneous slope of the tangent line right at anchor point x.'),
        op('≈ ('),
        out('dy', 'dy', 'violet', 'Vertical rise Δy = f(x + h) − f(x): how far the curve climbed across gap h.'),
        op(') / ('),
        scrub('h', 'h', 'teal', 'Horizontal run h. Drag left or right right here to shrink the gap toward zero!'),
        op(') ='),
        out('slope', 'slope', 'amber', 'Live slope ratio Δy / h. Compare with the exact derivative below as h shrinks.'),
        op('  at x ='),
        scrub('x', 'x', 'blue', 'Anchor point x where you are measuring the steepness of the curve.')
      ],
      views: {
        says: 'Subtract the new height from the starting height, then divide by the horizontal gap h. As h shrinks toward zero, the average slope over an interval becomes the exact slope at one single point.',
        sees: 'The purple vertical arrow is the rise, the teal horizontal bar is the run, and the amber line connects the two pins. Notice the lower graph plotting the derivative curve and how your slope locks directly onto it.',
        bridge: 'Velocity is the derivative of position, acceleration is the derivative of velocity, and structural strain is the spatial derivative of displacement in every FEM solver.'
      },
      challenge: 'Click "Animate h → 0" and compare the amber secant slope with the exact tangent value on the speedometer dial.'
    },

    {
      id: 'integral', num: '02', cat: 'calc',
      title: 'Integral as accumulated area',
      subtitle: 'Add up narrow height times width rectangles until jagged blocks melt into exact continuous area.',
      dragHint: 'Drag the blue bound pin a or teal bound pin b directly along the horizontal axis.',
      defaults: { fn: 'sinShift', rule: 'mid', a: -1.0, b: 2.2, n: 10 },
      params: [
        { key: 'n', label: 'Number of slices N', min: 2, max: 100, step: 1, col: 'violet' },
        { key: 'a', label: 'Lower bound a', min: -3.0, max: 2.6, step: 0.1, col: 'blue' },
        { key: 'b', label: 'Upper bound b', min: -2.6, max: 3.0, step: 0.1, col: 'teal' }
      ],
      modes: { key: 'rule', label: 'Rule', items: [
        { v: 'left', l: 'Left' }, { v: 'mid', l: 'Midpoint' }, { v: 'right', l: 'Right' }, { v: 'trap', l: 'Trapezoid' }
      ]},
      actions: [
        { id: 'cycleFn', label: 'Switch curve' },
        { id: 'refineN', label: 'Animate N → 80' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('∑', 'sum', 'amber', 'Sum of all N rectangular slices stacked side by side between a and b.'),
        sym('f(xᵢ)', 'fx', 'blue', 'Height of each individual rectangle, sampled from the curve.'),
        op('·'),
        out('dx', 'dx', 'teal', 'Width Δx = (b − a) / N of every single slice. Thinner slices reduce error!'),
        op('='),
        out('approx', 'sum', 'amber', 'Total approximate area computed by summing all N slices.'),
        op('  |  Exact ='),
        out('exact', 'exact', 'emerald', 'True analytical definite integral ∫ f(x) dx from a to b.')
      ],
      views: {
        says: 'An integral is simply a smart sum of infinitely many ultra thin rectangles. Each slice contributes area equal to height f(x) multiplied by tiny width dx.',
        sees: 'Increase N and watch the staircase overhang vanish while the approximation error bar drops toward zero. Regions below the axis shade coral because signed area counts negative.',
        bridge: 'Integrating velocity gives total distance flown, integrating pressure over a wing gives total lift force, and integrating electrical current gives total battery charge.'
      },
      challenge: 'Switch curves until part of the curve dips below zero, then drag b across the zero crossing to watch positive and negative area cancel.'
    },

    {
      id: 'taylor', num: '03', cat: 'calc',
      title: 'Taylor series polynomial sculpting',
      subtitle: 'Watch a simple polynomial bend term by term to match curved functions around any center point.',
      dragHint: 'Drag the amber expansion center a along the curve, and step degree N upward to watch each new term hug the target.',
      defaults: { fn: 'sin', n: 3, a: 0.0 },
      params: [
        { key: 'n', label: 'Polynomial degree N', min: 0, max: 11, step: 1, col: 'teal' },
        { key: 'a', label: 'Center point a', min: -2.0, max: 2.0, step: 0.1, col: 'amber' }
      ],
      modes: { key: 'fn', label: 'Target', items: [
        { v: 'sin', l: 'sin(x)' }, { v: 'cos', l: 'cos(x)' }, { v: 'exp', l: 'eˣ' }
      ]},
      actions: [
        { id: 'buildTaylor', label: 'Animate build' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('P', 'poly', 'teal', 'The polynomial approximation curve drawn in teal.'),
        op('('),
        scrub('n', 'poly', 'teal', 'Highest polynomial power N. Drag to add or remove terms live!'),
        op(') centered at a ='),
        scrub('a', 'a', 'amber', 'Expansion center a where value, slope, and curvature match the exact curve.'),
        op('  |  Error at x=2:'),
        out('err', 'err', 'coral', 'Shaded coral vertical gap between the exact curve and your polynomial at x = 2.')
      ],
      views: {
        says: 'If two curves share the exact same height, slope, curvature, and higher derivatives at point a, they stay nearly identical nearby. Each term divided by n! tunes one order of curvature.',
        sees: 'At N = 0 you only get a flat line. At N = 1 you match the tangent line. Every added power pulls the teal polynomial snugly onto the target curve and shrinks the coral error ribbon.',
        bridge: 'Linearizing sin(θ) ≈ θ (N = 1) turns nonlinear pendulum and flight dynamics into clean solvable equations, and calculators compute sin, cos, and exp using Taylor polynomials.'
      },
      challenge: 'Set target to sin(x) at a = 0 and step from N = 1 to N = 9 to see how far outward the polynomial stays exact.'
    },

    {
      id: 'matrix', num: '04', cat: 'linalg',
      title: 'Matrix transform & determinant area',
      subtitle: 'A 2 by 2 matrix is not a box of numbers — it is where the two unit arrows land, and det(A) is the glowing area.',
      dragHint: 'Drag the teal î arrow tip or coral ĵ arrow tip directly anywhere on the grid!',
      defaults: { a: 1.6, b: 0.6, c: 0.2, d: 1.2 },
      params: [
        { key: 'a', label: 'î x component (a)', min: -2.4, max: 2.4, step: 0.05, col: 'teal' },
        { key: 'c', label: 'î y component (c)', min: -2.4, max: 2.4, step: 0.05, col: 'teal' },
        { key: 'b', label: 'ĵ x component (b)', min: -2.4, max: 2.4, step: 0.05, col: 'coral' },
        { key: 'd', label: 'ĵ y component (d)', min: -2.4, max: 2.4, step: 0.05, col: 'coral' }
      ],
      actions: [
        { id: 'presetRot', label: 'Rotate 45°' },
        { id: 'presetShear', label: 'Shear' },
        { id: 'presetFlip', label: 'Reflect' },
        { id: 'presetZero', label: 'Collapse det=0' },
        { id: 'morphMatrix', label: 'Replay morph' }
      ],
      formula: [
        sym('det(A)', 'det', 'amber', 'Signed area scaling factor of the glowing parallelogram. Zero means space collapsed flat!'),
        op('= ('),
        scrub('a', 'ihat', 'teal', 'Horizontal landing coordinate of basis vector î.'),
        op('·'),
        scrub('d', 'jhat', 'coral', 'Vertical landing coordinate of basis vector ĵ.'),
        op(') − ('),
        scrub('b', 'jhat', 'coral', 'Horizontal landing coordinate of basis vector ĵ.'),
        op('·'),
        scrub('c', 'ihat', 'teal', 'Vertical landing coordinate of basis vector î.'),
        op(') ='),
        out('det', 'det', 'amber', 'Exact area of the transformed unit square. Negative means orientation flipped inside out!')
      ],
      views: {
        says: 'The first column [a, c] tells you where î moves; the second column [b, d] tells you where ĵ moves. Every grid line stays straight, parallel, and evenly spaced.',
        sees: 'The glowing parallelogram is what happened to the original 1 by 1 unit square. Its exact area equals |ad − bc|. When ĵ crosses to the clockwise side of î, orientation flips and det(A) turns negative.',
        bridge: 'In FEM, the Jacobian determinant det(J) checks whether every distorted mesh element still has positive valid volume. In robotics, rotation matrices have det = +1 because they preserve size and handedness.'
      },
      challenge: 'Drag ĵ right on top of î so both point along one line. Watch det(A) hit 0.00 — proving the matrix has no inverse!'
    },

    {
      id: 'eigen', num: '05', cat: 'linalg',
      title: 'Eigenvectors & invariant axes',
      subtitle: 'Almost every vector gets knocked off its line by a matrix. Eigenvectors are the rare directions that only stretch.',
      dragHint: 'Drag the white probe vector u around the circle until its transformed image A·u snaps onto the exact same line!',
      defaults: { a: 2.0, b: 0.6, c: 0.6, d: 1.1, ux: 0.9, uy: -0.45 },
      params: [
        { key: 'a', label: 'a₁₁', min: -2.2, max: 2.4, step: 0.1, col: 'blue' },
        { key: 'b', label: 'a₁₂', min: -2.0, max: 2.0, step: 0.1, col: 'blue' },
        { key: 'c', label: 'a₂₁', min: -2.0, max: 2.0, step: 0.1, col: 'blue' },
        { key: 'd', label: 'a₂₂', min: -2.2, max: 2.4, step: 0.1, col: 'blue' }
      ],
      actions: [
        { id: 'eigSym', label: '2-DOF mode' },
        { id: 'eigShear', label: 'Shear' },
        { id: 'eigRot', label: 'Pure rotation' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('A', 'mat', 'blue', 'The 2 by 2 linear transformation matrix acting on every vector.'),
        op('·'),
        sym('v', 'v', 'teal', 'Eigenvector: a special direction that stays on its exact dashed span line.'),
        op('='),
        sym('λ', 'lam', 'amber', 'Eigenvalue: the pure stretch or shrink factor along that invariant axis.'),
        op('·'),
        sym('v', 'v', 'teal', 'Same direction as input v, merely scaled by λ.'),
        op('  |  λ ='),
        out('lams', 'lam', 'amber', 'Live computed eigenvalues of matrix A.')
      ],
      views: {
        says: 'Usually multiplying a vector by matrix A rotates and stretches it. An eigenvector v satisfies A·v = λ·v: matrix multiplication simplifies to multiplying by one ordinary scalar λ.',
        sees: 'Spin your white probe vector u around the origin. Nearly everywhere, u and its transformed arrow A·u split apart at an angle. When u aligns with a teal or amber dashed line, they lock cleanly together.',
        bridge: 'In mechanical vibrations and aerospace flutter, eigenvalues give the squared natural frequencies ωₙ² and eigenvectors give the exact vibration mode shapes of the wing or rotor!'
      },
      challenge: 'Click "Pure rotation" and discover why a 2D rotation matrix has no real eigenvectors — then switch back to "2-DOF mode" and align u with λ₁.'
    },

    {
      id: 'dot', num: '06', cat: 'linalg',
      title: 'Dot product as shadow projection',
      subtitle: 'Measure how much two arrows cooperate by shining a perpendicular light from one onto the other.',
      dragHint: 'Drag either the blue vector a or teal vector b directly on the canvas to spin their angle θ.',
      defaults: { ax: 2.2, ay: 1.4, bx: 2.4, by: 0.2 },
      params: [
        { key: 'ax', label: 'a_x', min: -3.0, max: 3.0, step: 0.1, col: 'blue' },
        { key: 'ay', label: 'a_y', min: -3.0, max: 3.0, step: 0.1, col: 'blue' },
        { key: 'bx', label: 'b_x', min: -3.0, max: 3.0, step: 0.1, col: 'teal' },
        { key: 'by', label: 'b_y', min: -3.0, max: 3.0, step: 0.1, col: 'teal' }
      ],
      actions: [
        { id: 'dotPerp', label: 'Make 90°' },
        { id: 'dotOpp', label: 'Opposite 180°' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('a', 'a', 'blue', 'First vector a (think applied force F). Drag its tip on the canvas!'),
        op('·'),
        sym('b', 'b', 'teal', 'Second vector b (think displacement path d).'),
        op('='),
        out('dot', 'proj', 'amber', 'Signed dot product = |a|·|b|·cos(θ) = a_x b_x + a_y b_y.'),
        op('  |  θ ='),
        out('theta', 'theta', 'violet', 'Angle between a and b. At 90°, the shadow shrinks to zero!'),
        op('  |  aₓbₓ+aᵧbᵧ ='),
        out('alg', 'proj', 'amber', 'Coordinate multiplication yields the exact same number as shadow projection.')
      ],
      views: {
        says: 'Drop a perpendicular shadow of vector a onto vector b, then multiply that shadow length by the length of b. Same direction gives positive; perpendicular gives zero; opposing gives negative.',
        sees: 'Watch the dashed projection line cast a glowing amber shadow onto b. Beneath the canvas, the block shows the physical work done by force a pulling along path b.',
        bridge: 'Mechanical work W = F · d, solar panel brightness (sun vector · surface normal), aerodynamic drag component, and AI embedding similarity all compute dot products.'
      },
      challenge: 'Drag vector a until it is strictly perpendicular to b (90°). Notice the shadow disappears and zero mechanical work is done!'
    },

    {
      id: 'euler', num: '07', cat: 'waves',
      title: "Euler's formula & circular motion",
      subtitle: 'Watch a spinning complex phasor simultaneously cast a cosine shadow and unroll a live sine wave.',
      dragHint: 'Drag the glowing point around the circle on the left, or press Play spin.',
      defaults: { r: 1.0, theta: 0.785, playing: true },
      params: [
        { key: 'theta', label: 'Angle θ (rad)', min: 0, max: 6.283, step: 0.02, col: 'violet' },
        { key: 'r', label: 'Radius r', min: 0.4, max: 1.4, step: 0.05, col: 'blue' }
      ],
      actions: [
        { id: 'togglePlay', label: 'Pause / Play' },
        { id: 'eulerPi', label: 'Jump to θ = π' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        scrub('r', 'r', 'blue', 'Radius r (amplitude) of the rotating phasor arm.'),
        op('· e^(i ·'),
        scrub('theta', 'theta', 'violet', 'Sweep angle θ in radians. Drag to spin the arm around the circle!'),
        op(') ='),
        out('cosVal', 'cos', 'teal', 'Real part r·cos(θ): horizontal shadow along the real axis.'),
        op('+ i ('),
        out('sinVal', 'sin', 'amber', 'Imaginary part r·sin(θ): vertical shadow unrolling into the sine wave on the right!'),
        op(')')
      ],
      views: {
        says: 'Raising e to an imaginary angle iθ does not grow bigger — it rotates around the unit circle by θ radians. The real axis reads cosine; the vertical imaginary axis reads sine.',
        sees: 'As the radius arm spins counterclockwise, follow the amber horizontal beam sliding straight across to trace a smooth sine wave, while the teal base segment traces cosine.',
        bridge: 'AC circuits, phasor analysis, RF antennas, quantum wavefunctions, and frequency response functions (FRFs) replace messy trig identities with effortless rotating exponentials.'
      },
      challenge: 'Click "Jump to θ = π" to witness Euler’s Identity e^(iπ) + 1 = 0 landing straight on −1 + 0i!'
    },

    {
      id: 'fourier', num: '08', cat: 'waves',
      title: 'Fourier series & spinning epicycles',
      subtitle: 'Stack pure rotating circles end to end and watch them draw sharp square waves and complex signals.',
      dragHint: 'Slide harmonics K upward from 1 to 15 and watch the epicycles sharpen the wave and light up the FFT bars below.',
      defaults: { wave: 'square', k: 5, speed: 1.0, playing: true },
      params: [
        { key: 'k', label: 'Harmonics K', min: 1, max: 15, step: 1, col: 'teal' },
        { key: 'speed', label: 'Spin speed ω', min: 0.2, max: 2.2, step: 0.1, col: 'violet' }
      ],
      modes: { key: 'wave', label: 'Waveform', items: [
        { v: 'square', l: 'Square' }, { v: 'saw', l: 'Sawtooth' }, { v: 'tri', l: 'Triangle' }, { v: 'dual', l: '2-Mode' }
      ]},
      actions: [
        { id: 'togglePlay', label: 'Pause / Play' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('f(t)', 'sum', 'amber', 'Final combined waveform traced by the tip of the outermost spinning arm.'),
        op('= ∑ (k = 1..'),
        scrub('k', 'sum', 'teal', 'Number of stacked harmonic circles. More harmonics capture sharper corners!'),
        op(')'),
        sym('Aₙ', 'amp', 'blue', 'Radius of each circle (height of its bar in the FFT spectrum below).'),
        op('· sin(n ·'),
        scrub('speed', 'freq', 'violet', 'Base angular spin frequency ω of the fundamental circle.'),
        op('t)')
      ],
      views: {
        says: 'Any repeating vibration, sound, or digital pulse can be built by adding together pure sine waves spinning at integer multiples of a base frequency, each weighted by amplitude Aₙ.',
        sees: 'Each smaller circle rides on the tip of the previous one, spinning faster. The bottom bar chart reveals the exact frequency fingerprint (FFT spectrum) hiding inside the time signal.',
        bridge: 'When an accelerometer measures a vibrating turbine blade or aircraft wing, the FFT immediately reveals which exact harmonic frequencies are exciting resonance or bearing faults.'
      },
      challenge: 'Select "Square" and slide K from 1 up to 15. Notice the tiny sharp ripple near the vertical jump — the famous Gibbs phenomenon!'
    },

    {
      id: 'laplace', num: '09', cat: 'waves',
      title: 'Laplace s plane & damped waves',
      subtitle: 'Drag the pole across the complex s plane to instantly flip a system between stable decay and runaway blowup.',
      dragHint: 'Drag the glowing × pole directly across the left s plane canvas! Left = stable, middle = resonance, right = unstable.',
      defaults: { sigma: -0.65, omega: 4.5 },
      params: [
        { key: 'sigma', label: 'Real part σ (decay/growth)', min: -2.0, max: 1.4, step: 0.05, col: 'emerald' },
        { key: 'omega', label: 'Imaginary part ω (freq)', min: 0.0, max: 10.0, step: 0.2, col: 'blue' }
      ],
      actions: [
        { id: 'lapStable', label: 'Stable decay' },
        { id: 'lapCrit', label: 'Pure real (ω=0)' },
        { id: 'lapMargin', label: 'Neutral (σ=0)' },
        { id: 'lapUnstable', label: 'Unstable (σ>0)' }
      ],
      formula: [
        sym('y(t)', 'wave', 'amber', 'Resulting time response plotted in the upper right panel.'),
        op('= e^('),
        scrub('sigma', 'sigma', 'emerald', 'Real part σ sets the exponential envelope e^(σt). Negative decays; positive blows up!'),
        op('t) · cos('),
        scrub('omega', 'omega', 'blue', 'Imaginary part ω sets the oscillation frequency. Higher up means faster ripples!'),
        op('t)  |  '),
        out('regime', 'sigma', 'emerald', 'Current stability status determined purely by the sign of σ.')
      ],
      views: {
        says: 'A complex Laplace pole s = σ + jω packs two behaviors into one point: horizontal position σ controls whether energy shrinks or explodes, and vertical height ω controls how fast it vibrates.',
        sees: 'Left half plane poles produce shrinking spirals and calm decaying waves. Crossing the vertical jω axis into the right half plane flips the envelope outward into runaway instability.',
        bridge: 'Every autopilot, drone PID flight controller, and semi active MRE vibration isolator is designed by placing closed loop poles cleanly inside the stable left half of the s plane.'
      },
      challenge: 'Drag the pole slowly from left to right right across σ = 0 and watch the spiral in the bottom right flip from shrinking to exploding.'
    },

    {
      id: 'ode', num: '10', cat: 'vectors',
      title: 'Differential equation spring damper',
      subtitle: 'See Newton’s three competing forces balance to zero live as mass, damping, and stiffness reshape motion.',
      dragHint: 'Scrub m, c, or k directly inside the equation and click Pluck mass to release from rest.',
      defaults: { m: 1.2, c: 0.9, k: 14.0 },
      params: [
        { key: 'm', label: 'Mass m (kg)', min: 0.4, max: 4.0, step: 0.1, col: 'blue' },
        { key: 'c', label: 'Damping c (N·s/m)', min: 0.0, max: 14.0, step: 0.2, col: 'amber' },
        { key: 'k', label: 'Stiffness k (N/m)', min: 2.0, max: 32.0, step: 0.5, col: 'teal' }
      ],
      actions: [
        { id: 'pluck', label: 'Pluck mass' },
        { id: 'odeCrit', label: 'Critical ζ = 1' },
        { id: 'odeZero', label: 'Undamped c = 0' }
      ],
      formula: [
        scrub('m', 'm', 'blue', 'Mass m resists acceleration (inertia). Heavier mass slows oscillation frequency.'),
        op('· x″ +'),
        scrub('c', 'c', 'amber', 'Damping c dissipates velocity into heat. Raises damping ratio ζ.'),
        op('· x′ +'),
        scrub('k', 'k', 'teal', 'Spring stiffness k pulls the block back toward equilibrium.'),
        op('· x = 0  |  ζ ='),
        out('zeta', 'c', 'amber', 'Damping ratio ζ = c / (2√(mk)). Critical damping happens at exactly ζ = 1.00!')
      ],
      views: {
        says: 'A differential equation states a live law of force balance: at every instant, inertial push, viscous drag, and spring restoring pull must cancel to zero.',
        sees: 'Watch the three colored force arrows dance on the sliding block while the top graph draws x(t) and the bottom phase portrait plots position against velocity spiraling into rest.',
        bridge: 'Car suspension, tuned mass dampers in skyscrapers, aircraft landing gear, and MRE torsional isolators all obey this single canonical second order equation.'
      },
      challenge: 'Click "Critical ζ = 1" and then pluck the mass — watch it return to zero as fast as physically possible with zero overshoot.'
    },

    {
      id: 'gradient', num: '11', cat: 'vectors',
      title: 'Gradient & steepest climb',
      subtitle: 'Move a compass across a 2D elevation map and watch the gradient arrow always point perpendicular to contours.',
      dragHint: 'Drag the glowing ball across the contour map, or click Roll uphill / Roll downhill to watch it climb automatically!',
      defaults: { surf: 'peaks', px: -0.9, py: -0.6, rollDir: 0 },
      params: [
        { key: 'px', label: 'Position x', min: -2.2, max: 2.2, step: 0.05, col: 'coral' },
        { key: 'py', label: 'Position y', min: -2.2, max: 2.2, step: 0.05, col: 'teal' }
      ],
      modes: { key: 'surf', label: 'Surface', items: [
        { v: 'peaks', l: 'Twin peaks' }, { v: 'bowl', l: 'Bowl' }, { v: 'saddle', l: 'Saddle' }
      ]},
      actions: [
        { id: 'rollUp', label: 'Roll uphill (+∇f)' },
        { id: 'rollDown', label: 'Roll downhill (−∇f)' },
        { id: 'rollStop', label: 'Stop' }
      ],
      formula: [
        sym('∇f(x,y)', 'grad', 'amber', 'Resultant gradient vector: always points straight up the steepest possible slope!'),
        op('= ('),
        out('gx', 'dx', 'coral', 'Partial slope ∂f/∂x holding y fixed (matches the upper right X slice tangent).'),
        op(','),
        out('gy', 'dy', 'teal', 'Partial slope ∂f/∂y holding x fixed (matches the lower right Y slice tangent).'),
        op(')  |  |∇f| ='),
        out('gmag', 'grad', 'amber', 'Steepness magnitude. Drops to 0.00 at every hilltop, valley floor, or saddle center!')
      ],
      views: {
        says: 'Measure the slope heading purely east (∂f/∂x) and purely north (∂f/∂y). Combining those two slopes into one vector ∇f guarantees you point directly uphill along the fastest climb.',
        sees: 'On the contour map, bright golden contours are high peaks and dark contours are valleys. The amber gradient arrow is always strictly at 90° to the contour line passing through your ball.',
        bridge: 'Heat flows down the temperature gradient, fluid accelerates down the pressure gradient, and machine learning trains neural networks by walking downhill along −∇Loss (gradient descent).'
      },
      challenge: 'Switch to "Saddle" and click "Roll uphill" vs "Roll downhill" from near the center — watch how sensitive the path is!'
    },

    {
      id: 'gaussian', num: '12', cat: 'vectors',
      title: 'Gaussian bell curve & probability',
      subtitle: 'Slide mean μ and spread σ while total area stays locked at 1.000, or drop random samples to see the bell emerge.',
      dragHint: 'Drag the two teal probability bound pins x₁ and x₂ along the axis, or drop 50 random samples!',
      defaults: { mu: 0.0, sigma: 1.0, x1: -1.0, x2: 1.0, bands: true },
      params: [
        { key: 'mu', label: 'Mean μ (center)', min: -2.0, max: 2.0, step: 0.1, col: 'blue' },
        { key: 'sigma', label: 'Std dev σ (spread)', min: 0.4, max: 2.0, step: 0.05, col: 'amber' },
        { key: 'x1', label: 'Left bound x₁', min: -3.8, max: 3.6, step: 0.1, col: 'teal' },
        { key: 'x2', label: 'Right bound x₂', min: -3.6, max: 3.8, step: 0.1, col: 'teal' }
      ],
      actions: [
        { id: 'dropSamples', label: 'Drop +50 samples' },
        { id: 'clearSamples', label: 'Clear histogram' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('P(', 'prob', 'teal', 'Shaded probability area between x₁ and x₂.'),
        scrub('x1', 'prob', 'teal', 'Left cutoff x₁.'),
        op('≤ X ≤'),
        scrub('x2', 'prob', 'teal', 'Right cutoff x₂.'),
        op(') ='),
        out('prob', 'prob', 'teal', 'Exact percentage chance a random measurement lands inside the shaded zone.'),
        op('  |  μ ='),
        scrub('mu', 'mu', 'blue', 'Mean μ slides the entire bell curve center left or right.'),
        op('  σ ='),
        scrub('sigma', 'sigma', 'amber', 'Standard deviation σ widens and flattens the bell while keeping total area = 1.')
      ],
      views: {
        says: 'A probability curve works like a fixed amount of clay (total area = 1). Shifting μ slides the pile; shrinking σ squeezes it narrower and taller; widening σ flattens it outward.',
        sees: 'Shaded teal area is the exact probability of landing between x₁ and x₂. Clicking "Drop +50 samples" simulates noisy sensor measurements stacking right underneath the ideal bell curve.',
        bridge: 'Sensor noise filtering (Kalman filters), machining tolerance analysis (Six Sigma quality), wind gust turbulence models, and lab measurement error bars all rely on the Gaussian distribution.'
      },
      challenge: 'Click "Drop +50 samples" five times to watch 250 random dots naturally converge onto the exact bell curve!'
    }
  ];

  return { CATEGORIES, LABS };
})();
