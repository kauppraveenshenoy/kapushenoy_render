/* ============================================================================
 * kapushenoy.com/math — Living Math Studio v5 Expansion Pack (Modules 13–24)
 * Doubles Living Math Studio from 12 to 24 Real-World Visual Mathematics Labs.
 * Appends Modules 13–24 directly onto window.MathLabsData.LABS and exports
 * window.MathLabsDataExtra = { LABS, IDS }.
 * ============================================================================ */

window.MathLabsDataExtra = (function () {
  'use strict';

  const op = (t) => ({ k: 'op', t });
  const sym = (t, hl, col, tip) => ({ k: 'sym', t, hl, col, tip });
  const scrub = (key, hl, col, tip, prefix = '', suffix = '') => ({ k: 'scrub', key, hl, col, tip, prefix, suffix });
  const out = (key, hl, col, tip) => ({ k: 'out', key, hl, col, tip });

  const EXTRA_LABS = [
    {
      id: 'cross', num: '13', cat: 'linalg',
      realApp: 'Real Application: Aircraft Engine Torque Wrench',
      title: 'Cross Product (r × F): Why pulling perpendicular turns a bolt hardest',
      subtitle: 'Pull a calibrated torque wrench at any angle on a turbine flange bolt and watch the 3D twisting torque axis rise, peak at 90°, and vanish inline.',
      origin: {
        before: 'Before the 1840s, mechanics could compute lever torque in flat 2D diagrams, but tracking 3D twisting forces on spinning gyroscopes, ship rudders, or magnetic wires required sprawling systems of component equations that broke whenever you rotated your coordinate axes.',
        spark: 'William Rowan Hamilton (inventing quaternions in 1843) and Hermann Grassmann (1844) noticed that two vectors in a plane naturally define an oriented parallelogram — and in 3D space, there is ONE unique direction perpendicular to that plane to represent the axis of spin!',
        process: 'Josiah Willard Gibbs extracted Hamilton’s vector part into the modern cross product r × F: its length equals the parallelogram area |r||F|sin(θ) (capturing strictly the perpendicular twisting force!), while its direction points along the bolt’s spin axis via the right-hand rule — turning 3D twisting into a single arrow.',
        today: 'Jet-engine flange torque calibration, spacecraft reaction wheels, robotic arm joint torques, electromagnetic Lorentz force (q v × B), and 3D CAD surface-normal shaders all compute cross products.'
      },
      think: {
        question: 'You are tightening a stubborn jet-engine casing bolt with 60 N of pull on a 0.60 m wrench. Compare pulling cleanly at 90° versus pulling at 30° (or 150°). By how much does your twisting torque drop at 30°?',
        hint: 'Check sin(90°) versus sin(30°): how much of your pull acts sideways across the wrench handle versus uselessly tugging straight along the steel shaft?',
        options: [
          { label: 'It drops to exactly HALF (50% torque) because sin(30°) = 0.50!', ok: true, explain: 'Spot on! At 90°, sin(90°) = 1.00 delivers the full 36.0 N·m. At 30° (or 150°), sin(30°) = 0.50 cuts torque straight in half to 18.0 N·m — the other 87% of your muscle just yanks sideways on the socket without turning the bolt!' },
          { label: 'It drops to one-third (33% torque) because 30° is one-third of 90°', ok: false, explain: 'Careful — torque follows sin(θ), which curves upward rather than scaling linearly! At 30°, sin(30°) is 0.50 (a full half!), not 0.33. Drag the pull angle from 90° down to 30° above to verify!' },
          { label: 'Torque stays the same because handle length and pull force did not change', ok: false, explain: 'Angle matters enormously! Pulling inline at 0° gives ZERO torque no matter how hard you tug. Click "Pull inline (0°)" above to watch the parallelogram collapse flat!' }
        ],
        deeper: 'Think deeper: Why does a mechanic slip a longer "cheater bar" pipe over a wrench to loosen a seized bolt — and why does reversing the order from r × F to F × r flip the torque vector straight into the bolt instead of out of it?'
      },
      stories: [
        {
          label: '1. Angled pull (55° — partial twist)',
          set: { rLen: 0.6, fMag: 60, deg: 55 },
          text: 'Pulling at 55° delivers 82% of peak leverage (29.5 N·m): the shaded parallelogram on the right measures the exact torque |r||F|sin(θ), while the inline component wastes effort tugging along the wrench shaft.'
        },
        {
          label: '2. Perpendicular lock (90° — peak torque!)',
          set: { rLen: 0.85, fMag: 80, deg: 90 },
          text: 'Swing to a crisp 90° with a longer 0.85 m wrench and sin(90°) hits 1.00! The parallelogram opens into a full rectangle and the vertical torque axis vector τ surges up to 68.0 N·m!'
        },
        {
          label: '3. Pulling inline (0° — zero twist!)',
          set: { rLen: 0.6, fMag: 90, deg: 0 },
          text: 'Pull straight outward along the wrench handle (θ = 0°): even at 90 N of muscle, sin(0°) = 0 collapses the parallelogram to zero area and the turbine bolt refuses to budge (τ = 0.0 N·m)!'
        }
      ],
      dragHint: 'Drag the blue pull-force handle F around the wrench tip to change angle θ and force |F| live, or adjust lever arm |r|.',
      defaults: { rLen: 0.6, fMag: 60, deg: 55 },
      params: [
        { key: 'rLen', label: 'Wrench lever arm |r| (m)', min: 0.2, max: 1.0, step: 0.05, col: 'teal' },
        { key: 'fMag', label: 'Pull force |F| (N)', min: 10, max: 100, step: 5, col: 'blue' },
        { key: 'deg', label: 'Pull angle θ (°)', min: 0, max: 180, step: 5, col: 'violet' }
      ],
      actions: [
        { id: 'crossPerp', label: 'Lock 90° max torque' },
        { id: 'crossZero', label: 'Pull inline (0°)' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Torque |τ|', 'tau', 'amber', 'Magnitude of the 3D cross product r × F pointing straight along the bolt spin axis.'),
        op('= |r × F| ='),
        scrub('rLen', 'r', 'teal', 'Distance |r| from the bolt center to your grip on the wrench handle (meters).'),
        op('m ·'),
        scrub('fMag', 'f', 'blue', 'Total pull force |F| applied at the wrench grip (Newtons).'),
        op('N · sin('),
        scrub('deg', 'theta', 'violet', 'Angle θ between lever arm r and pull force F. Peaks at 90° and vanishes at 0° or 180°!'),
        op('°) ='),
        out('tau', 'tau', 'amber', 'Resulting twisting torque in N·m — equal to the 3D parallelogram area!'),
        op(' N·m')
      ],
      views: {
        says: 'Multiply lever length |r|, pull force |F|, and sin(θ) to capture strictly the perpendicular twisting share of your pull. The resulting vector points perpendicular to both arrows along the spin axis.',
        sees: 'Left shows the real hex aircraft engine bolt and torque wrench reacting to your pull; right projects the 3D parallelogram area |r||F|sin(θ) and the vertical torque vector τ rising along the bolt axis.',
        bridge: 'Aircraft turbine bolt calibration, spacecraft reaction-wheel attitude control, robotic joint torques (τ = r × F), magnetic Lorentz forces (F = qv × B), and 3D graphics surface normals all rely on cross products.'
      },
      challenge: 'Drag the force handle to lock θ at 90° and extend the wrench to 0.90 m at 80 N — watch torque climb past 70 N·m, then click "Pull inline (0°)" and watch it collapse to zero!'
    },

    {
      id: 'complex', num: '14', cat: 'waves',
      realApp: 'Real Application: Phased-Array Radar Beam Steering',
      title: 'Complex Multiplication: Rotating and scaling signals in one step',
      subtitle: 'Steer a solid-state phased-array radar beam with zero moving motors by multiplying complex signal arrows to add phases and scale amplitudes.',
      origin: {
        before: 'For centuries, "imaginary" numbers like √(−1) were dismissed as meaningless algebra ghosts — and engineers computing cascaded rotations or phase shifts in optics, acoustics, and AC antennas had to wrestle with painful nested sin(α + β) and cos(α + β) trig expansions.',
        spark: 'Caspar Wessel (1799), Jean-Robert Argand (1806), and Carl Friedrich Gauss gave a + bi a physical home on a 2D map — revealing that complex numbers are not "fake" at all, they are 2D arrows with a length r and a rotation angle θ!',
        process: 'Writing two signals in polar form z₁ = r₁e^(iθ₁) and z₂ = r₂e^(iθ₂) collapsed multiplication into one breathtaking geometric rule: z₁·z₂ = (r₁r₂)e^(i(θ₁+θ₂)) — MULTIPLY lengths and ADD angles in a single algebraic step!',
        today: 'Electronic-steering radar arrays (AESA fighter jets, Starlink flat dishes), 5G MIMO beamforming, medical ultrasound scanners, quantum gate rotations, and 2D game physics all steer waves via complex multiplication.'
      },
      think: {
        question: 'A radar signal starts as z₁ with amplitude 1.2 and phase angle 35°. You pass it through a pure phase-shifter chip represented by z₂ = 1.0 ∠ 90° (which is literally the imaginary unit i!). What happens to the output arrow z₁·z₂?',
        hint: 'Remember the two-part polar rule: multiply the two lengths (1.2 × 1.0) and ADD the two angles (35° + 90°)! Try clicking "Multiply by i (+90°)" above.',
        options: [
          { label: 'Its amplitude doubles to 2.4 while its angle stays at 35°', ok: false, explain: 'Since |i| = 1.0, multiplying by i scales length by 1.0× (unchanged!). Instead, its 90° phase angle adds directly onto the existing angle.' },
          { label: 'Its amplitude stays 1.2, while its phase rotates smoothly by +90° to 125°!', ok: true, explain: 'Exactly right! Because |z₂| = 1.0 and ∠z₂ = 90°, multiplying by i preserves signal amplitude (1.2 × 1.0 = 1.2) while rotating the wavefront angle cleanly by +90° (35° + 90° = 125°)!' },
          { label: 'Its amplitude drops to zero because real and imaginary parts cancel', ok: false, explain: 'The product of two nonzero complex numbers is NEVER zero! Multiplying by i is a rigid 90° counterclockwise rotation on the Argand plane — test "Multiply by i (+90°)" above!' }
        ],
        deeper: 'Think deeper: If multiplying by z₂ = 1 ∠ 90° rotates a radar phase by +90°, what complex number z₂ would UNDO that rotation and bring the beam straight back to its original angle?'
      },
      stories: [
        {
          label: '1. Scale & steer (35° + 55° = 90°)',
          set: { r1: 1.2, a1: 35, r2: 1.3, a2: 55 },
          text: 'Multiplying z₁ (length 1.2 at 35°) by z₂ (length 1.3 at 55°) scales length to 1.56 and adds angles straight to 90° — steering the phased-array radar beam upward without moving a single hinge!'
        },
        {
          label: '2. Pure quarter-turn (× i = +90°)',
          set: { r1: 1.4, a1: 30, r2: 1.0, a2: 90 },
          text: 'Set z₂ to unit length at 90° (literally i): signal amplitude stays locked at 1.40 while the phase rotates exactly +90° to 120° — the core operation inside every quadrature RF phase shifter.'
        },
        {
          label: '3. Phase inversion (× −1 = +180°)',
          set: { r1: 1.3, a1: 45, r2: 1.0, a2: 180 },
          text: 'Multiply by −1 (length 1.0 at 180°): the radar beam flips completely opposite to 225°, showing why negative numbers are simply 180° half-turn rotations on the complex plane!'
        }
      ],
      dragHint: 'Drag arrow tips z₁ (blue) or z₂ (teal) directly on the Argand plane to watch the amber product z₁·z₂ and radar wavefront steer live!',
      defaults: { r1: 1.2, a1: 35, r2: 1.3, a2: 55 },
      params: [
        { key: 'r1', label: 'Signal |z₁| amplitude', min: 0.5, max: 2.0, step: 0.1, col: 'blue' },
        { key: 'a1', label: 'Signal angle θ₁ (°)', min: 0, max: 360, step: 5, col: 'blue' },
        { key: 'r2', label: 'Shifter |z₂| gain', min: 0.5, max: 2.0, step: 0.1, col: 'teal' },
        { key: 'a2', label: 'Phase shift θ₂ (°)', min: 0, max: 360, step: 5, col: 'teal' }
      ],
      actions: [
        { id: 'complexNinety', label: 'Multiply by i (+90°)' },
        { id: 'complexFlip', label: 'Multiply by −1 (+180°)' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('z₁·z₂', 'prod', 'amber', 'Output radar phasor after applying phase-shifter z₂ to base signal z₁.'),
        op('= ('),
        scrub('r1', 'z1', 'blue', 'Amplitude |z₁| of the input radar carrier signal.'),
        op('·'),
        scrub('r2', 'z2', 'teal', 'Gain multiplier |z₂| applied by the RF phase shifter.'),
        op(') ∠ ('),
        scrub('a1', 'z1', 'blue', 'Starting phase angle θ₁ in degrees.'),
        op('° +'),
        scrub('a2', 'z2', 'teal', 'Added phase rotation θ₂ in degrees.'),
        op('°) ='),
        out('rProd', 'prod', 'amber', 'Resulting product amplitude |z₁|·|z₂|.'),
        op('∠'),
        out('aProd', 'prod', 'violet', 'Resulting steered beam angle (θ₁ + θ₂) mod 360°.'),
        op('°')
      ],
      views: {
        says: 'Complex multiplication skips messy trig identities completely: multiply the two arrow lengths together (r₁·r₂) and add the two angles together (θ₁ + θ₂).',
        sees: 'Left shows a live phased-array radar dish steering its animated wavefront at angle θ₁ + θ₂; right maps z₁, z₂, and their amber product z₁·z₂ with angle-addition arcs on the Argand plane.',
        bridge: 'Starlink flat-panel satellite dishes, AESA fighter radars, 5G beamforming towers, medical ultrasound arrays, and quantum logic gates all steer waves using complex multiplication.'
      },
      challenge: 'Click "Multiply by i (+90°)", then drag z₁ anywhere around the circle — notice z₁·z₂ ALWAYS stays locked at a crisp 90° right angle ahead of z₁!'
    },

    {
      id: 'bayes', num: '15', cat: 'vectors',
      realApp: 'Real Application: Aircraft Sensor Fault & Crack Detection',
      title: "Bayes' Theorem: Why a rare fault triggers mostly false alarms",
      subtitle: 'Inspect a 100-aircraft fleet with a 95%-accurate crack sensor and discover why most red cockpit alarms are actually false positives when faults are rare.',
      origin: {
        before: 'Before the 1760s, probability could only calculate FORWARD ("if a coin is fair, what are the odds of 7 heads?"). Scientists had NO disciplined rule for reasoning BACKWARD from a noisy clue ("the alarm rang — what are the true odds the turbine blade is actually cracked?").',
        spark: 'Reverend Thomas Bayes (1763) and Pierre-Simon Laplace independently spotted a shocking blind spot in human intuition: people fixate on sensor accuracy (95%!) and completely overlook the BASE RATE — how rare the fault was before the alarm ever rang!',
        process: 'Counting a concrete 100-aircraft fleet reveals the formula immediately: out of every aircraft that triggers an alarm (True Positives + False Positives), ONLY the fraction TP / (TP + FP) actually has a fault — yielding P(Fault | Alarm) = P(Alarm | Fault)·P(Fault) / P(Alarm).',
        today: 'Aircraft engine health monitoring, autonomous-vehicle LiDAR/radar fusion, medical screening tests, spam filters, and Bayesian robot localization all update beliefs using Bayes’ theorem.'
      },
      think: {
        question: 'On our default fleet (5% true crack prevalence, 95% sensor sensitivity, 10% false-alarm rate), a turbine sensor flashes RED. Most people intuitively guess "around 95% chance of a real crack!" What is the ACTUAL probability of a real crack?',
        hint: 'Count the 100-aircraft grid above: out of 5 truly cracked engines about 4.8 sound the alarm, while out of 95 healthy engines 10% (9.5 engines!) ALSO trigger false alarms!',
        options: [
          { label: 'Around 95%, matching the sensor’s advertised detection accuracy', ok: false, explain: 'That is the classic "Base-Rate Fallacy"! 95% is P(Alarm | Fault), NOT P(Fault | Alarm). Because 95 healthy planes vastly outnumber 5 faulty planes, a 10% false-alarm rate creates 9.5 false alarms versus only 4.8 real detections!' },
          { label: 'Around 85%, subtracting the 10% false-alarm rate from 95%', ok: false, explain: 'You cannot simply subtract 10% from 95% because those two percentages apply to DIFFERENT sized populations (5 faulty planes vs 95 healthy planes)! Check the proportional Bayes block below the fleet grid.' },
          { label: 'Only about 33% — roughly 2 out of every 3 alarms are FALSE alarms!', ok: true, explain: 'Spot on! 4.75 true positives divided by (4.75 + 9.50) = 14.25 total alarms equals just 33.3%! That is why aviation engineers obsess over crushing false-positive rate (FPR) before deploying rare-fault alerts!' }
        ],
        deeper: 'Think deeper: Click "Precision sensor (1% FPR)" versus raising sensitivity from 95% to 99%. When a fault is rare (2–5%), why does slashing False Positive Rate by 10× boost alarm trustworthiness dramatically MORE than boosting sensitivity?'
      },
      stories: [
        {
          label: '1. Rare fault trap (5% prev, 10% FPR)',
          set: { prev: 5, sens: 95, fpr: 10 },
          text: 'Even with a 95%-sensitive crack detector, 95 healthy jets generate ~9.5 amber false alarms against just ~4.8 coral true detections — so a red alert is only 33% likely to be a real crack!'
        },
        {
          label: '2. Ultra-rare fault (2% prev — alarm fatigue!)',
          set: { prev: 2, sens: 95, fpr: 10 },
          text: 'Drop real fault prevalence to 2%: now 98 healthy jets spawn ~9.8 false alarms versus only ~1.9 true cracks, collapsing alarm reliability to 16% and causing dangerous technician alarm fatigue!'
        },
        {
          label: '3. Precision sensor rescue (1% FPR)',
          set: { prev: 5, sens: 95, fpr: 1 },
          text: 'Upgrade the inspection algorithm to slash false-positive rate from 10% down to 1%: amber false alarms plummet to under 1 plane, catapulting P(Fault | Alarm) from 33% straight up to 83%!'
        }
      ],
      dragHint: 'Tune Fault Prevalence, Sensor Sensitivity, and False-Alarm Rate to watch the 100-aircraft fleet and Bayes area rectangle rebalance instantaneously!',
      defaults: { prev: 5, sens: 95, fpr: 10 },
      params: [
        { key: 'prev', label: 'True fault prevalence (%)', min: 1, max: 40, step: 1, col: 'coral' },
        { key: 'sens', label: 'Sensor sensitivity (%)', min: 60, max: 99, step: 1, col: 'emerald' },
        { key: 'fpr', label: 'False-alarm rate FPR (%)', min: 1, max: 30, step: 1, col: 'amber' }
      ],
      actions: [
        { id: 'bayesRare', label: 'Rare fault (2%)' },
        { id: 'bayesSharp', label: 'Precision sensor (1% FPR)' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('P(Fault | Alarm)', 'post', 'coral', 'Posterior probability that a plane ACTUALLY has a crack given the sensor alarmed.'),
        op('= TP ('),
        out('truePos', 'tp', 'coral', 'Expected True Positives per 100 aircraft = Prevalence × Sensitivity.'),
        op(') / [ TP + FP ('),
        out('falsePos', 'fp', 'amber', 'Expected False Positives per 100 aircraft = Healthy × False-Alarm Rate.'),
        op(') ] ='),
        out('post', 'post', 'emerald', 'True reliability of a cockpit red alert (%) — watch how strongly FPR drives this!'),
        op('%  |  Prev ='),
        scrub('prev', 'prev', 'coral', 'Base rate: percentage of aircraft in the fleet carrying a real crack.'),
        op('%  Sens ='),
        scrub('sens', 'sens', 'emerald', 'Probability the sensor catches a real crack when present.'),
        op('%  FPR ='),
        scrub('fpr', 'fpr', 'amber', 'Probability the sensor cries wolf on a completely healthy aircraft.'),
        op('%')
      ],
      views: {
        says: 'Bayes’ rule simply asks: out of EVERY alarm that rang (true detections + false alarms), what share came from genuine faults? Base rate matters just as much as sensor accuracy.',
        sees: 'Top displays a 100-aircraft fleet colored by true detections (coral), false alarms (amber), missed cracks (violet), and quiet healthy jets; bottom splits the proportional Bayes area block proving TP / (TP + FP).',
        bridge: 'Jet-engine anomaly detection, autonomous-car radar/LiDAR fusion, medical cancer screenings, email spam filters, and Bayesian robot localization all weigh base rates against noisy sensor evidence.'
      },
      challenge: 'Click "Rare fault (2%)", then tune ONLY the False-Alarm Rate slider until a red cockpit alarm becomes at least 75% trustworthy!'
    },

    {
      id: 'markov', num: '16', cat: 'vectors',
      realApp: 'Real Application: CubeSat Orbital Power States',
      title: 'Markov Chains: How random transitions lock onto equilibrium',
      subtitle: 'Watch a CubeSat’s random solar-eclipse transitions between Nominal, Low-Power, and Safe Mode converge step-by-step onto a rock-steady equilibrium.',
      origin: {
        before: 'Early probability theory could only handle completely independent coin flips where past and present had zero connection — leaving scientists unable to model weather, molecular collisions, language, or satellite fault states where tomorrow’s odds depend on today’s state.',
        spark: 'In 1906, Russian mathematician Andrey Markov proved that even when events depend on the PREVIOUS state (like vowels following consonants in Pushkin’s poetry!), long-run averages STILL obey clean predictable laws — by chaining transition odds into a matrix!',
        process: 'Packing all state-to-state jump probabilities into a transition matrix P turns n future orbits into repeated multiplication π(n) = π(0)·Pⁿ. Amazingly, as n grows, memory of the starting state washes away and probabilities lock onto the unique equilibrium π*·P = π*!',
        today: 'Spacecraft mission reliability, Google PageRank web surfing, GPS Hidden-Markov navigation, AI language-model sampling, weather models, and factory queuing lines all run on Markov chains.'
      },
      think: {
        question: 'Suppose Satellite A starts 100% healthy in Nominal power (Step 0), while Satellite B starts 100% stuck in Safe Mode after a radiation glitch. After 25 orbits with identical transition rates (p_down = 0.25, p_rec = 0.50), how do their final state probabilities compare?',
        hint: 'Look at the stationary equilibrium equation π*·P = π*: does it even CONTAIN the starting state π(0)?',
        options: [
          { label: 'Satellite A stays permanently healthier than Satellite B forever', ok: false, explain: 'Surprising fact: because every power mode can reach every other mode, initial conditions decay exponentially with every orbit! After ~15–20 orbits, both CubeSats settle onto the EXACT same equilibrium odds.' },
          { label: 'They converge to the EXACT same equilibrium probabilities — the chain forgets where it started!', ok: true, explain: 'Spot on! In any connected (ergodic) Markov chain, the long-run equilibrium depends ONLY on the transition rates (p_down and p_rec), never on the initial state! Watch the probability bars lock onto the dashed equilibrium lines above.' },
          { label: 'Probabilities oscillate wildly forever and never settle', ok: false, explain: 'Click "Jump to equilibrium" above: because self-transitions continuously mix the states, the probability bars converge smoothly straight onto the dashed stationary targets!' }
        ],
        deeper: 'Think deeper: In Module 05 (Eigenvalues), we met special vectors left unchanged in direction by a matrix (A·v = λ·v). Explain why a Markov chain’s stationary equilibrium π* is literally the eigenvector of transition matrix P with eigenvalue λ = 1!'
      },
      stories: [
        {
          label: '1. Launch orbit (Step 0 → stepping live)',
          set: { pDown: 0.25, pRec: 0.50, steps: 0, playing: true },
          text: 'At orbit 0 the CubeSat starts in Nominal power. Watch glowing probability packets stream across the 3 power states each orbit as the live bars race toward the dashed equilibrium lines!'
        },
        {
          label: '2. Solar storm degradation (high p_down)',
          set: { pDown: 0.55, pRec: 0.25, steps: 18, playing: false },
          text: 'Raise eclipse/storm drop risk to 0.55 while slowing recovery to 0.25: the CubeSat spends the vast majority of its mission trapped in Low-Power and protective Safe Mode!'
        },
        {
          label: '3. Fast autonomous recovery (high p_rec)',
          set: { pDown: 0.15, pRec: 0.75, steps: 20, playing: false },
          text: 'Upgrade onboard battery recovery to 0.75 and cut drop risk to 0.15: even when brief faults happen, the stationary equilibrium locks Nominal uptime solidly above 80%!'
        }
      ],
      dragHint: 'Click "Step +1 orbit" or "Jump to equilibrium", and tune degrade rate p_down and recovery rate p_rec to shift steady-state satellite uptime!',
      defaults: { pDown: 0.25, pRec: 0.50, steps: 0, playing: true },
      params: [
        { key: 'pDown', label: 'Degrade probability p_down', min: 0.05, max: 0.60, step: 0.05, col: 'coral' },
        { key: 'pRec', label: 'Recovery probability p_rec', min: 0.10, max: 0.80, step: 0.05, col: 'emerald' },
        { key: 'steps', label: 'Elapsed orbits n', min: 0, max: 30, step: 1, col: 'blue' }
      ],
      actions: [
        { id: 'stepMarkov', label: 'Step +1 orbit' },
        { id: 'steadyMarkov', label: 'Jump to equilibrium' },
        { id: 'togglePlay', label: 'Play / Pause' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('π(n)', 'state', 'blue', 'Probability distribution across [Nominal, Low-Power, Safe Mode] after n orbits.'),
        op('= π(0) · P^('),
        scrub('steps', 'steps', 'blue', 'Number of orbital transition steps n elapsed.'),
        op(')  |  p_down ='),
        scrub('pDown', 'pDown', 'coral', 'Per-orbit probability of dropping down a power tier.'),
        op(' p_rec ='),
        scrub('pRec', 'pRec', 'emerald', 'Per-orbit probability of recovering upward to a healthier tier.'),
        op('  →  Nom ='),
        out('pNom', 'nom', 'emerald', 'Current probability (%) of operating in full Nominal power mode.'),
        op('%  Safe ='),
        out('pSafe', 'safe', 'coral', 'Current probability (%) of being stuck in protective Safe Mode.'),
        op('%')
      ],
      views: {
        says: 'Each orbit multiplies the current probability distribution by transition matrix P. Repeating π(n) = π(0)·Pⁿ washes out the initial state until inflow equals outflow at equilibrium.',
        sees: 'Left animates the 3-node CubeSat power state machine with flowing probability packets along transition arrows; right tracks live probability bars converging onto dashed equilibrium targets.',
        bridge: 'Spacecraft availability modeling, Google PageRank link-surfing, speech/navigation Hidden Markov Models, queuing networks, and MCMC scientific samplers all run on Markov chains.'
      },
      challenge: 'Click "Jump to equilibrium", keep p_down = 0.25, and tune recovery rate p_rec until Nominal satellite uptime climbs above 65% while Safe Mode stays below 10%!'
    },

    {
      id: 'svd', num: '17', cat: 'linalg',
      realApp: 'Real Application: Deep-Space Satellite Image Compression',
      title: 'Singular Value Decomposition (SVD): Keeping 95% of a picture in 2 layers',
      subtitle: 'Peel a live 16×16 satellite image into ranked rank-1 layers and discover how deep-space probes transmit crisp pictures using a fraction of the bytes.',
      origin: {
        before: 'Eigenvalues only work on square, well-behaved matrices — leaving engineers with NO universal way to factor rectangular real-world data tables like satellite camera frames, wind-tunnel pressure grids, or user-rating tables into dominant patterns.',
        spark: 'Eugenio Beltrami (1873) and Camille Jordan (1874) discovered a universal geometric truth: EVERY matrix A — even rectangular or non-symmetric — simply rotates input space (Vᵀ), stretches along perpendicular principal axes (Σ), and rotates output space (U)!',
        process: 'Writing A = UΣVᵀ = σ₁u₁v₁ᵀ + σ₂u₂v₂ᵀ + … splits ANY image into a stack of simple rank-1 plaid layers ordered from largest singular value σ₁ to smallest σᵣ. Dropping tiny tail layers throws away redundancy and noise while preserving nearly 100% of visual energy (∑σᵢ²)!',
        today: 'Deep-space satellite telemetry compression, facial recognition ("Eigenfaces"), fluid-dynamics Proper Orthogonal Decomposition (POD), recommender engines, and Low-Rank Adaptation (LoRA) fine-tuning of modern AI models all run on SVD.'
      },
      think: {
        question: 'Add 35% sensor static (Noise = 35) to the "Airfoil radar" satellite target, then compare Rank k = 2 versus Rank k = 8 (keeping every singular value). Why can keeping FEWER layers (k = 2) actually produce a CLEANER picture than keeping all 8?',
        hint: 'Inspect the singular value bar chart σ₁..σ₈ on the right when noise rises: does coherent wing geometry pack into the first 2 giant bars, or spread evenly across the tiny tail bars σ₄..σ₈?',
        options: [
          { label: 'Coherent shapes concentrate in the giant top singular values σ₁, σ₂ — while random static spreads thinly across small tail bars that truncation discards!', ok: true, explain: 'Spot on! Structured image geometry is low-rank (captured by σ₁ and σ₂), whereas uncorrelated static spreads across ALL singular values. Truncating to rank 2 simultaneously compresses the downlink AND acts as an automatic mathematical denoiser!' },
          { label: 'Keeping fewer layers always makes every image sharper', ok: false, explain: 'Careful! On a NOISE-FREE image, dropping rank does soften fine details slightly — the magical denoising bonus happens specifically because random static hides inside the tiny tail singular values!' },
          { label: 'SVD is mathematically unable to represent random noise at any rank', ok: false, explain: 'Full-rank SVD reproduces an image — noise and all — with 100% fidelity! It only removes noise when YOU truncate the small tail singular values.' }
        ],
        deeper: 'Think deeper: Why does a simple horizontal/vertical "City runway" grid need even fewer rank-1 layers than a diagonal "Ringed planet" to capture 95% of its image energy?'
      },
      stories: [
        {
          label: '1. Rank-1 skeleton (1 layer only)',
          set: { img: 'airfoil', rank: 1, noise: 0 },
          text: 'With ONLY a single rank-1 layer (σ₁u₁v₁ᵀ), SVD already nails the gross brightness and wing silhouette of the radar target while slashing transmitted data!'
        },
        {
          label: '2. Compression sweet spot (Rank 2)',
          set: { img: 'airfoil', rank: 2, noise: 0 },
          text: 'Adding just ONE extra layer (rank k = 2) captures the dominant airfoil geometry while discarding tiny tail singular values — saving huge deep-space radio bandwidth!'
        },
        {
          label: '3. Denoising a noisy downlink',
          set: { img: 'orbit', rank: 2, noise: 35 },
          text: 'Crank camera static to 35% on the Ringed Planet target: keeping only the top 2 singular layers strips away most random speckling because pure noise lives in the tiny dropped tail bars!'
        }
      ],
      dragHint: 'Slide Kept Rank k from 1 to 8, switch satellite targets, or raise Noise to watch genuine SVD compress and denoise in real time!',
      defaults: { img: 'airfoil', rank: 2, noise: 0 },
      params: [
        { key: 'rank', label: 'Kept SVD layers (rank k)', min: 1, max: 8, step: 1, col: 'teal' },
        { key: 'noise', label: 'Sensor noise level (%)', min: 0, max: 40, step: 5, col: 'coral' }
      ],
      modes: { key: 'img', label: 'Satellite target', items: [
        { v: 'airfoil', l: 'Airfoil radar' }, { v: 'orbit', l: 'Ringed planet' }, { v: 'grid', l: 'City runway' }
      ]},
      actions: [
        { id: 'svdSweep', label: 'Animate rank 1 → 8' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('A ≈ ∑ σᵢ uᵢ vᵢᵀ', 'svd', 'blue', 'Rank-k SVD reconstruction summing the top k principal structural layers.'),
        op('(k = 1..'),
        scrub('rank', 'rank', 'teal', 'Number of top singular layers k kept in the satellite transmission.'),
        op(')  |  Energy ='),
        out('energy', 'energy', 'emerald', 'Percentage of total image energy (∑σᵢ²) preserved by these k layers.'),
        op('%  Saved ='),
        out('saved', 'saved', 'amber', 'Data bandwidth savings (%) compared to transmitting every raw pixel.'),
        op('%  |  Noise ='),
        scrub('noise', 'noise', 'coral', 'Simulated deep-space sensor static injected before SVD compression.'),
        op('%')
      ],
      views: {
        says: 'Factor any data matrix A into UΣVᵀ, rank its structural layers σ₁ ≥ σ₂ ≥ … from strongest pattern to weakest, and keep only the top k layers to compress bandwidth and filter out noise.',
        sees: 'Left compares the live rank-k SVD reconstruction against the original 16×16 satellite target; right plots the singular value spectrum σ₁..σ₈ highlighting kept energy and bandwidth savings.',
        bridge: 'Deep-space probe telemetry, aerodynamic POD reduced-order models, medical MRI denoising, recommender systems, and AI LoRA low-rank weight adapters all compress matrices with SVD.'
      },
      challenge: 'Switch to "Ringed planet", set Noise to 35%, and compare Rank k = 2 vs Rank k = 8 — see why keeping fewer layers yields a cleaner image than keeping noisy tail modes!'
    },

    {
      id: 'conv', num: '18', cat: 'waves',
      realApp: 'Real Application: Drone IMU Accelerometer Smoothing',
      title: 'Convolution (f * g): How digital filters erase vibration spikes',
      subtitle: 'Slide a weighted smoothing kernel across a noisy quadcopter IMU vibration trace and watch sharp rotor spikes melt into clean flight telemetry.',
      origin: {
        before: 'Early mechanical and radio engineers could calculate how a spring or circuit responded to a SINGLE sharp tap (impulse), yet predicting its output for an arbitrary bumpy flight signal meant solving a brand-new differential equation from scratch every single time!',
        spark: 'Duhamel (1833), Heaviside, and linear-systems pioneers realized ANY continuous signal f(t) is simply an endless row of tiny scaled impulses — so knowing a filter’s response g(t) to ONE kick unlocks its response to EVERY signal in the universe!',
        process: 'Flip the kernel g(−τ) so past echoes trail behind the present, slide it to time t, multiply point-by-point against the raw sensor trace f(τ), and integrate the shaded overlap: (f * g)(t) = ∫ f(τ)·g(t − τ) dτ — a running weighted average across nearby samples!',
        today: 'Drone IMU vibration filters, studio audio reverb and noise cancellation, camera blur and edge detection, Convolutional Neural Networks (CNNs) for computer vision, and seismic echo imaging all compute convolutions.'
      },
      think: {
        question: 'Your drone’s propellers buzz with nasty high-frequency vibration spikes, so you crank Kernel Width all the way up to 1.50 ("Wide smooth kernel"). Buzz disappears — what engineering TRADE-OFF immediately appears on the smoothed curve?',
        hint: 'Toggle between "Narrow kernel" and "Wide smooth kernel" above and compare how steeply the smoothed trace follows sudden real maneuvers!',
        options: [
          { label: 'Zero trade-off — wider smoothing kernels are always strictly better for flight control', ok: false, explain: 'If only! Averaging over a very wide window crushes motor chatter, but it ALSO smears and delays real pilot maneuvers — making an agile drone feel sluggish or laggy!' },
          { label: 'Real sharp maneuvers get blurred/smeared and delayed (lag) along with the vibration!', ok: true, explain: 'Spot on! That is the fundamental filter trade-off in all of engineering: a wide kernel erases high-frequency noise aggressively, but averages away rapid real motions and adds response lag!' },
          { label: 'The smoothed output becomes twice as spiky as the raw accelerometer', ok: false, explain: 'A normalized smoothing kernel (whose area equals 1) ALWAYS attenuates sharp high-frequency spikes — never amplifies them! Compare "Narrow kernel" and "Wide smooth kernel" above.' }
        ],
        deeper: 'Think deeper: Switch the filter kernel from "Gaussian bell" (symmetric) to "RC decay" (causal one-sided). Why can a real-time flying drone ONLY run a causal kernel looking strictly into the past, whereas an offline flight log or photo editor can use a symmetric Gaussian?'
      },
      stories: [
        {
          label: '1. Sliding Gaussian smoother',
          set: { kern: 'gauss', shift: -0.6, width: 0.65, playing: true },
          text: 'Watch the smooth Gaussian bell sweep across the vibrating IMU signal: at every shift t, the shaded overlap area produces ONE clean point on the smoothed flight trace (f * g)(t)!'
        },
        {
          label: '2. Narrow kernel (fast but noisy)',
          set: { kern: 'gauss', shift: 0.4, width: 0.25, playing: false },
          text: 'Shrink kernel width to 0.25: the filter hugs sharp climbs with minimal lag, yet allows high-frequency rotor buzz to bleed right through into the flight controller.'
        },
        {
          label: '3. Causal RC low-pass filter',
          set: { kern: 'exp', shift: 0.8, width: 0.90, playing: false },
          text: 'Switch to the exponential RC decay kernel — this is literally how a physical resistor-capacitor circuit weights recent milliseconds heavily and fades older vibration smoothly away!'
        }
      ],
      dragHint: 'Drag the teal time-shift handle t directly on the bottom convolution chart to inspect the overlap integral at any instant, or press Play / Pause.',
      defaults: { kern: 'gauss', shift: -0.6, width: 0.65, playing: true },
      params: [
        { key: 'shift', label: 'Filter position t', min: -3.0, max: 3.0, step: 0.05, col: 'teal' },
        { key: 'width', label: 'Kernel width W', min: 0.25, max: 1.60, step: 0.05, col: 'amber' }
      ],
      modes: { key: 'kern', label: 'Filter kernel', items: [
        { v: 'box', l: 'Moving avg box' }, { v: 'gauss', l: 'Gaussian bell' }, { v: 'exp', l: 'RC decay' }
      ]},
      actions: [
        { id: 'togglePlay', label: 'Play / Pause sweep' },
        { id: 'convSharp', label: 'Narrow kernel' },
        { id: 'convSmooth', label: 'Wide smooth kernel' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('(f * g)(t)', 'conv', 'emerald', 'Smoothed quadcopter IMU output evaluated at current filter shift t.'),
        op('= ∫ f(τ) · g('),
        scrub('shift', 'shift', 'teal', 'Current filter center time t where the flipped kernel sits.'),
        op('− τ ; W ='),
        scrub('width', 'width', 'amber', 'Smoothing window width: wider erases more buzz but blurs fast maneuvers.'),
        op(') dτ ='),
        out('convVal', 'conv', 'emerald', 'Exact weighted overlap integral value at time t.')
      ],
      views: {
        says: 'Flip the kernel g, slide it to time t, multiply against the noisy raw trace f, and integrate the shaded overlap area — producing a smooth running weighted average.',
        sees: 'Top compares the spiky raw quadcopter IMU signal against the clean smoothed flight path; bottom shows the sliding kernel g(t−τ), shaded overlap area, and live traced convolution output.',
        bridge: 'Quadcopter IMU gyro filters, camera Gaussian blur & edge detectors, studio concert-hall reverb, and every Convolutional Neural Network (CNN) vision layer compute convolutions.'
      },
      challenge: 'Pause the sweep, switch between "Moving avg box", "Gaussian bell", and "RC decay" at width 0.90, and drag t across a vibration spike to compare how each kernel smooths it!'
    },

    {
      id: 'vectorfield', num: '19', cat: 'calc',
      realApp: 'Real Application: Airflow Sources & Wingtip Vortices',
      title: 'Divergence & Curl: Measuring fluid expansion and local spin',
      subtitle: 'Drop a microscopic paddlewheel probe into an animated wind tunnel to feel pure outward expansion (Divergence) versus pure wingtip swirl (Curl)!',
      origin: {
        before: 'Before the mid-1800s, fluid flows, electric fields, and magnetic forces were described as giant webs of separate x, y, z partial derivatives — making it nearly impossible to tell at a glance whether a field was expanding outward or swirling in loops.',
        spark: 'James Clerk Maxwell (1871) and Oliver Heaviside saw that EVERY 3D flow around a point breaks cleanly into just TWO physical actions: how much fluid pours OUT of a tiny bubble, and how fast a tiny pinwheel SPINS inside it!',
        process: 'Summing axial stretches gave Divergence (∇·F = ∂Fₓ/∂x + ∂Fᵧ/∂y), while subtracting cross-shears gave Curl ((∇×F)z = ∂Fᵧ/∂x − ∂Fₓ/∂y). Suddenly Maxwell’s 20 tangled electromagnetism equations collapsed into 4 crystal-clear vector-calculus laws!',
        today: 'Aircraft wingtip vortex CFD simulations, hurricane vorticity forecasting, electric-charge & magnetic-motor design (Maxwell’s equations), and incompressible Navier-Stokes solvers all compute ∇·F and ∇×F at every cell.'
      },
      think: {
        question: 'Click "Pure source (curl=0)" so air blasts radially outward from the nozzle in straight spokes. If you drop a tiny frictionless paddlewheel probe anywhere in this expanding airflow, what happens to the paddlewheel?',
        hint: 'Compare the wind hitting the left and right blades of the little paddlewheel when air rushes strictly straight outward radially — does one side get pushed harder than the other?',
        options: [
          { label: 'It spins furiously because fast air is blowing past the blades', ok: false, explain: 'Fast wind does NOT automatically create spin! In a symmetric radial burst, air pushes equally on both sides of the paddlewheel so turning torques cancel completely to ZERO — curl = 0!' },
          { label: 'It does NOT spin at all (Curl = 0) — it only senses outward expansion (Divergence > 0)!', ok: true, explain: 'Spot on! Divergence and Curl are completely independent properties of a flow field. A pure source has strong positive divergence (∇·F > 0) yet ZERO local rotation (∇×F = 0) — watch the still paddlewheel on "Pure source"!' },
          { label: 'It spins backward (negative curl)', ok: false, explain: 'Backward spin requires clockwise vortex swirl (negative swirl strength). Compare "Pure source (curl=0)" against "Pure vortex (div=0)" above!' }
        ],
        deeper: 'Think deeper: In incompressible flow (like water or low-speed air around a wing), fluid can neither magically appear nor vanish inside empty space — what must ∇·v equal everywhere inside the wind tunnel, and why can strong wingtip vortices (huge Curl!) still exist?'
      },
      stories: [
        {
          label: '1. Pure outward source (div > 0, curl = 0)',
          set: { src: 1.6, swirl: 0.0, px: 0.6, py: 0.4 },
          text: 'Air expands straight outward from the pressurized nozzle: the Divergence gauge shoots positive while the micro-paddlewheel refuses to spin because Curl = 0.00!'
        },
        {
          label: '2. Pure wingtip vortex (div = 0, curl > 0)',
          set: { src: 0.0, swirl: 1.8, px: 0.6, py: 0.4 },
          text: 'Pure circular swirl creates zero net expansion (Divergence = 0.00 — incompressible flow!) while spinning the micro-paddlewheel rapidly with strong positive Curl!'
        },
        {
          label: '3. Spiral drain sink (div < 0, curl < 0)',
          set: { src: -1.3, swirl: -1.4, px: 0.7, py: 0.5 },
          text: 'Combine negative divergence (suction sink pulling air inward) with clockwise swirl: particles spiral smoothly down the drain while both gauges flip negative!'
        }
      ],
      dragHint: 'Drag the glowing micro-paddlewheel probe anywhere across the animated wind tunnel, or tune Source/Sink and Vortex Swirl sliders!',
      defaults: { src: 0.8, swirl: 1.2, px: 0.6, py: 0.4 },
      params: [
        { key: 'src', label: 'Source / Sink strength', min: -2.0, max: 2.0, step: 0.1, col: 'teal' },
        { key: 'swirl', label: 'Vortex swirl strength', min: -2.0, max: 2.0, step: 0.1, col: 'violet' },
        { key: 'px', label: 'Probe East position x', min: -1.8, max: 1.8, step: 0.1, col: 'blue' },
        { key: 'py', label: 'Probe North position y', min: -1.4, max: 1.4, step: 0.1, col: 'amber' }
      ],
      actions: [
        { id: 'vfPureDiv', label: 'Pure source (curl=0)' },
        { id: 'vfPureCurl', label: 'Pure vortex (div=0)' },
        { id: 'vfSink', label: 'Suction sink (div<0)' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Div ∇·F', 'div', 'teal', 'Local expansion rate ∂Fₓ/∂x + ∂Fᵧ/∂y: >0 source, <0 sink, 0 incompressible.'),
        op('='),
        out('divVal', 'div', 'teal', 'Measured divergence at the probe (pulses the probe expansion ring).'),
        op('  |  Curl (∇×F)z ='),
        out('curlVal', 'curl', 'violet', 'Measured local spin ∂Fᵧ/∂x − ∂Fₓ/∂y (drives paddlewheel RPM).'),
        op('  |  src ='),
        scrub('src', 'div', 'teal', 'Controls outward source (+) or inward suction sink (−).'),
        op(' swirl ='),
        scrub('swirl', 'curl', 'violet', 'Controls counterclockwise (+) or clockwise (−) vortex spin.')
      ],
      views: {
        says: 'Divergence (∇·F) sums how fast arrows spread apart outward; Curl (∇×F) measures how strongly arrows twist around a point. Together they describe every fluid and electromagnetic field.',
        sees: 'Left animates 60fps wind-tunnel streamlines, drifting flow particles, and a draggable paddlewheel probe that physically spins with Curl and pulses with Divergence; right displays live Divergence and Curl gauges.',
        bridge: 'Wingtip vortex drag analysis, weather cyclone vorticity, electric-field Gauss’s law (∇·E = ρ/ε₀), magnetic induction (∇×E = −∂B/∂t), and CFD Navier-Stokes solvers are built on divergence and curl.'
      },
      challenge: 'Click "Pure vortex (div=0)" and drag the paddlewheel probe to three different spots — notice the wheel spins at steady Curl everywhere while Divergence stays locked at 0.00!'
    },

    {
      id: 'bode', num: '20', cat: 'waves',
      realApp: 'Real Application: Jet Engine Decibels & Audio Low-Pass Filter',
      title: 'Logarithms & Decibels: Turning 10,000× ratios into clean lines',
      subtitle: 'See why human ears and Bode plots use logarithmic scales — turning crushed 10–5000 Hz audio & jet-noise spans into razor-straight −20 dB/decade slopes.',
      origin: {
        before: 'Human hearing spans a trillion-to-one sound intensity range (from a whisper to a jet afterburner), and filters work across 10 Hz to 10,000,000 Hz. Plotting them on ordinary linear graph paper crushes the entire low-frequency band into an unreadable 1-pixel sliver!',
        spark: 'John Napier (1614) invented logarithms to turn brutal multiplication into effortless addition — and in the 1930s, Bell Labs engineer Hendrik Bode applied log scales to BOTH frequency and decibels (20·log₁₀|H|), uncovering a stunning graphical shortcut!',
        process: 'Because log(a·b) = log(a) + log(b) and log(f⁻¹) = −log(f), multiplying cascaded filter gains becomes simple vertical ADDITION in dB, and curved 1/√(1 + (f/fc)²) roll-offs straighten into clean cornered rulers dropping at exactly −20 dB per 10× frequency decade!',
        today: 'Audio equalizers, jet-engine acoustic certification (dB SPL), earthquake Richter scales, optical brightness magnitudes, and every aerospace/robotics Bode stability check rely on logarithms and decibels.'
      },
      think: {
        question: 'Click "Jump to −3 dB cutoff" (where frequency f equals cutoff f_c), then click "Jump 10x above cutoff" (f = 10·f_c). On a first-order low-pass filter, approximately how much does the output signal drop when frequency climbs 10× above cutoff?',
        hint: 'Remember the −20 dB/decade rule! What linear amplitude ratio corresponds to −20 dB inside 20·log₁₀(ratio)?',
        options: [
          { label: 'It drops by about −20 dB (signal amplitude shrinks to ~1/10th, or 0.10×)!', ok: true, explain: 'Spot on! Since 20·log₁₀(1/10) = −20 dB, every 10× jump in frequency (one "decade") past cutoff cuts signal amplitude by another factor of 10 — creating that iconic straight −20 dB/decade slope on the Bode log plot!' },
          { label: 'It drops to literally zero (−∞ dB) the instant frequency passes cutoff', ok: false, explain: 'Real physical filters never fall off a vertical cliff! At the cutoff frequency itself, amplitude is still 0.707× (−3 dB, half power), and above cutoff it rolls off smoothly at −20 dB per 10× decade.' },
          { label: 'It stays fixed at −3 dB no matter how high frequency rises', ok: false, explain: '−3 dB is the drop RIGHT AT the cutoff corner (f = f_c). Go 10× higher and amplitude falls to 0.10× (−20 dB); go 100× higher and it plunges to 0.01× (−40 dB)!' }
        ],
        deeper: 'Think deeper: Toggle the Frequency Axis from "Logarithmic (Bode)" to "Linear (crushed!)". Why does the entire 10 Hz – 500 Hz bass & cutoff region get squashed against the left wall on a linear chart — and why do musical piano keys double frequency every octave (a logarithmic scale!)?'
      },
      stories: [
        {
          label: '1. The −3 dB corner (f = f_c)',
          set: { scale: 'log', freq: 250, cutoff: 250 },
          text: 'Right at the cutoff frequency (250 Hz), the filter passes 70.7% of amplitude (exactly 50% of power = −3.0 dB) — the universal "knee" where engineers draw straight-line Bode asymptotes!'
        },
        {
          label: '2. One decade higher (−20 dB roll-off)',
          set: { scale: 'log', freq: 2500, cutoff: 250 },
          text: 'Jump 10× higher to 2500 Hz: amplitude plunges to 0.10× (−20.0 dB)! Notice on the logarithmic Bode plot that the entire drop forms a clean straight ramp of −20 dB per decade.'
        },
        {
          label: '3. Linear axis disaster (crushed!)',
          set: { scale: 'lin', freq: 250, cutoff: 250 },
          text: 'Toggle to a Linear frequency axis: the entire 10–250 Hz low-frequency band gets crushed into a tiny 5% sliver on the far left — instantly proving why audio and control engineers live on log plots!'
        }
      ],
      dragHint: 'Drag the frequency cursor f directly along the Bode magnitude plot, toggle Logarithmic vs Linear axis, and tune cutoff f_c!',
      defaults: { scale: 'log', freq: 500, cutoff: 250 },
      params: [
        { key: 'freq', label: 'Test frequency f (Hz)', min: 10, max: 5000, step: 10, col: 'blue' },
        { key: 'cutoff', label: 'Filter cutoff f_c (Hz)', min: 50, max: 1500, step: 50, col: 'amber' }
      ],
      modes: { key: 'scale', label: 'Frequency axis', items: [
        { v: 'log', l: 'Logarithmic (Bode)' }, { v: 'lin', l: 'Linear (crushed!)' }
      ]},
      actions: [
        { id: 'bodeCut', label: 'Jump to −3 dB cutoff' },
        { id: 'bodeDecade', label: 'Jump 10x above cutoff' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Gain (dB)', 'gain', 'emerald', 'Decibel magnitude 20·log₁₀|H(f)| turning wide multiplicative ratios into clean additive steps.'),
        op('= 20·log₁₀('),
        out('ratioX', 'ratio', 'teal', 'Linear output-to-input amplitude ratio |H(f)| = 1 / √(1 + (f/fc)²).'),
        op('× ) ='),
        out('gainDb', 'gain', 'emerald', 'Filter gain in decibels (0 dB = unity, −3 dB = half power, −20 dB = 0.1× amplitude).'),
        op(' dB  |  f ='),
        scrub('freq', 'freq', 'blue', 'Current test frequency in Hz.'),
        op('Hz  f_c ='),
        scrub('cutoff', 'cutoff', 'amber', 'Filter −3 dB corner frequency in Hz.'),
        op('Hz')
      ],
      views: {
        says: 'Decibels apply 20·log₁₀ to turn gigantic ratios (0.001× to 1000×) into compact additive steps, while a log frequency axis gives every 10× decade equal visual space.',
        sees: 'Top animates the attenuated acoustic/jet sound wave and glowing dB SPL meter; bottom plots the interactive Bode Magnitude curve with draggable frequency cursor, −3 dB corner, and −20 dB/decade guide.',
        bridge: 'Jet-engine acoustic certification (dB SPL), studio audio equalizers, RF antenna link budgets, Richter earthquake scales, and closed-loop autopilot Bode gain/phase stability margins all run on logarithms.'
      },
      challenge: 'Click "Jump to −3 dB cutoff", note the amplitude ratio (0.71×), then click "Jump 10x above cutoff" to confirm the −20 dB drop — then switch to Linear mode to see why engineers refuse linear axes!'
    },

    {
      id: 'resonance', num: '21', cat: 'waves',
      realApp: 'Real Application: Suspension Bridge Sway & Engine Beats',
      title: 'Forced Resonance & Beats: Why gentle rhythmic pushes shatter bridges',
      subtitle: 'Drive a suspension bridge deck with a small rotating shaker and watch calm beats explode into violent sway the instant ω_drive matches ω_n!',
      origin: {
        before: 'Early builders assumed a bridge or turbine shaft only breaks if a single brute static load exceeds its material strength — leaving engineers stunned when tiny rhythmic footsteps or steady crosswind gusts snapped massive steel structures!',
        spark: 'Galileo (watching pendulums and heavy church bells) and later Lord Rayleigh realized timing beats raw force: tiny pushes arriving IN SYNC with a structure’s natural rhythm pump energy in every cycle without ever fighting its motion!',
        process: 'Solving x″ + 2ζωₙx′ + ωₙ²x = F₀cos(ωt) gave the universal Magnification Factor M(r) = 1 / √((1 − r²)² + (2ζr)²), where r = ω/ωₙ. Right at r = 1, stiffness and inertia CANCEL COMPLETELY (1 − r² = 0), leaving ONLY tiny damping 1/(2ζ) to restrain destruction!',
        today: 'London Millennium Bridge dampers, Taipei 101’s 660-ton tuned mass damper, MRI magnetic resonance imaging, radio-tuner circuits, and jet-engine blade flutter certification all manage resonance peaks and beats.'
      },
      think: {
        question: 'Right at exact resonance (r = ω / ω_n = 1.00), stiffness and inertia cancel completely so magnification equals 1 / (2ζ). If a bridge has light steel damping ζ = 0.05 (giving 10× amplification!) and engineers install hydraulic dampers raising ζ to 0.50, how much does the dangerous resonance peak shrink?',
        hint: 'Look at M_peak = 1 / (2ζ): you increased damping ζ by 10× (from 0.05 to 0.50). What happens to 1 / (2ζ)?',
        options: [
          { label: 'The bridge shakes even harder because dampers add extra mass', ok: false, explain: 'Hydraulic dampers convert kinetic vibration into harmless heat every stroke! Click "Add damper (ζ = 0.45)" above to watch the glowing coral resonance spike collapse immediately.' },
          { label: 'Damping only shifts natural frequency without shrinking peak height', ok: false, explain: 'Damping barely shifts the peak frequency — its #1 engineering mission is crushing the vertical peak height 1/(2ζ) right at resonance!' },
          { label: 'The resonance peak shrinks by 10× — from a violent 10.0× sway straight down to a safe 1.0×!', ok: true, explain: 'Spot on! At resonance, damping is the ONLY thing draining input energy each cycle, so peak sway scales inversely as 1/(2ζ). Raising ζ by 10× slashes bridge sway by 10× — test "Hit resonance" then "Add damper (ζ = 0.45)" above!' }
        ],
        deeper: 'Think deeper: Click "Demo acoustic beats" (where ω_drive sits just shy of ω_n with very low damping). Why does the waveform swell loud, fade nearly silent, and swell loud again instead of staying steady — and how do musicians tune two guitar strings using this exact beat rhythm?'
      },
      stories: [
        {
          label: '1. Acoustic beats (ω near ω_n)',
          set: { wDrive: 1.80, wn: 2.0, zeta: 0.02 },
          text: 'Drive just slightly off the natural frequency (1.80 vs 2.00) with ultra-low damping: the shaker drifts in and out of phase with the bridge, creating dramatic rhythmic swelling BEATS!'
        },
        {
          label: '2. Direct resonance hit (ω = ω_n!)',
          set: { wDrive: 2.00, wn: 2.0, zeta: 0.06 },
          text: 'Lock drive frequency straight onto ω_n = 2.00 (ratio r = 1.00): stiffness and inertia cancel completely and the tiny shaker amplifies deck sway by over 8× into the red danger zone!'
        },
        {
          label: '3. Tuned damper rescue (ζ = 0.46)',
          set: { wDrive: 2.00, wn: 2.0, zeta: 0.46 },
          text: 'Keep the exact same resonant shaking (r = 1.00) but engage hydraulic dampers (ζ = 0.46): the terrifying FRF mountain flattens cleanly and bridge sway drops to a calm, safe ripple!'
        }
      ],
      dragHint: 'Drag the frequency marker ω directly along the bottom-right FRF resonance curve, or click "Demo acoustic beats" and "Hit resonance"!',
      defaults: { wDrive: 1.65, wn: 2.0, zeta: 0.10 },
      params: [
        { key: 'wDrive', label: 'Shaker drive freq ω (rad/s)', min: 0.4, max: 4.0, step: 0.05, col: 'blue' },
        { key: 'wn', label: 'Bridge natural freq ω_n (rad/s)', min: 1.2, max: 3.2, step: 0.1, col: 'teal' },
        { key: 'zeta', label: 'Structural damping ζ', min: 0.02, max: 0.60, step: 0.02, col: 'amber' }
      ],
      actions: [
        { id: 'resBeats', label: 'Demo acoustic beats' },
        { id: 'resPeak', label: 'Hit resonance (ω = ω_n)' },
        { id: 'resDamp', label: 'Add damper (ζ = 0.45)' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Gain M(r)', 'gain', 'coral', 'Steady-state amplitude magnification factor — explodes near r = 1 when ζ is tiny!'),
        op('= 1 / √[(1 − r²)² + (2·'),
        scrub('zeta', 'zeta', 'amber', 'Damping ratio ζ: right at resonance (r = 1), peak gain equals 1 / (2ζ)!'),
        op('· r)²] ='),
        out('ampGain', 'gain', 'coral', 'Live vibration amplification factor (× static deflection).'),
        op('×  |  r = ω/ω_n ='),
        scrub('wDrive', 'wDrive', 'blue', 'External shaker driving frequency ω (rad/s).'),
        op('/'),
        scrub('wn', 'wn', 'teal', 'Bridge natural resonance frequency ω_n (rad/s).'),
        op('='),
        out('ratioR', 'ratio', 'violet', 'Frequency ratio r = ω / ω_n. Danger peaks right at r = 1.00!')
      ],
      views: {
        says: 'When drive frequency ω matches natural frequency ω_n (r = 1), spring stiffness and mass inertia cancel completely — leaving only damping ζ to cap peak amplitude at 1/(2ζ).',
        sees: 'Top animates a real suspension bridge deck driven by a rotating eccentric shaker; bottom pairs the live beating/resonant time wave with the Frequency Response magnification mountain M(r).',
        bridge: 'Suspension-bridge tuned mass dampers (Millennium Bridge, Taipei 101), jet-engine blade Campbell diagrams, automotive NVH isolation, guitar tuning beats, and MRI RF coils all harness or tame resonance.'
      },
      challenge: 'Click "Hit resonance (ω = ω_n)" to watch the bridge sway violently, then slide damping ζ upward until Gain M(r) drops safely below 1.5×!'
    },

    {
      id: 'bezier', num: '22', cat: 'calc',
      realApp: 'Real Application: Aircraft Airfoil CAD & CNC Spline Paths',
      title: 'Bézier Curves: How 4 control handles sculpt smooth wings',
      subtitle: 'Drag two control handles to sculpt an aircraft airfoil or CNC robot path and watch De Casteljau’s straight-line blending trace flawless curvature.',
      origin: {
        before: 'Before the 1960s, car bodies and aircraft fuselages were drafted by hand on massive lofting floors using flexible wooden strips ("splines") pinned down by heavy lead weights — impossible to send digitally to early CNC milling machines!',
        spark: 'Independently at competing French automakers, Paul de Casteljau (Citroën, 1959) and Pierre Bézier (Renault, 1962) cracked the secret: instead of forcing a brittle polynomial through every point, let floating "magnet handles" pull a straight segment into a silky curve!',
        process: 'De Casteljau’s algorithm repeats ONE elementary move: pick fraction t along each control leg, connect those dots, pick fraction t again, and repeat once more! Algebraically that nested linear interpolation expands into Bernstein basis weights B(t) = (1−t)³P₀ + 3(1−t)²tP₁ + 3(1−t)t²P₂ + t³P₃!',
        today: 'Every CAD wing and car fuselage (CATIA, SolidWorks, Rhino), TrueType/OpenType font glyph, SVG illustration, CSS animation easing curve, and smooth CNC/autonomous-vehicle path runs on Bézier curves and B-splines.'
      },
      think: {
        question: 'Look at how the smooth airfoil curve leaves the leading-edge anchor P₀ on the left and arrives at trailing-edge anchor P₃ on the right. Which exact direction does the curve ALWAYS point at the starting instant t = 0?',
        hint: 'Watch the very first straight control leg connecting P₀ to control handle C₁ as you drag handle C₁ up and down!',
        options: [
          { label: 'Straight toward control handle C₁ — the leg P₀→C₁ is ALWAYS tangent to the curve at start!', ok: true, explain: 'Spot on! Taking the derivative at t = 0 gives B′(0) = 3(C₁ − P₀), meaning the curve launches strictly along the P₀→C₁ handle! That simple tangency guarantee lets CAD engineers stitch adjacent wing panels together with zero sharp crease!' },
          { label: 'Always perfectly horizontal regardless of where C₁ sits', ok: false, explain: 'Drag handle C₁ high up or down low — watch the curve launch steeply straight toward C₁! It is only horizontal when C₁ sits at the exact same height as P₀.' },
          { label: 'Straight toward the final endpoint P₃', ok: false, explain: 'At t = 0, handle C₁ pulls with full initial slope weight while C₂ and P₃ have zero initial slope influence — so the curve always launches directly toward C₁ first!' }
        ],
        deeper: 'Think deeper: Notice the 4 Bernstein weight curves B₀(t)..B₃(t) on the bottom right ALWAYS sum to 1.00 at every t. Why does that guarantee the entire Bézier wing stays strictly trapped inside the "convex hull" rubber band stretched around its 4 control points?'
      },
      stories: [
        {
          label: '1. Cambered aircraft airfoil',
          set: { t: 0.42, c1y: 0.90, c2y: 0.50, playing: true },
          text: 'Raising front handle C₁ high and tapering rear handle C₂ sculpts a classic lifting wing upper surface! Watch the nested De Casteljau straight bars smoothly pivot around the glowing CNC tracer.'
        },
        {
          label: '2. Midpoint construction freeze (t = 0.50)',
          set: { t: 0.50, c1y: 0.85, c2y: 0.55, playing: false },
          text: 'Freeze at t = 0.50: every nested construction bar splits dead at its midpoint, and the Bernstein basis chart shows middle handles C₁ and C₂ contributing their peak 37.5% weight each!'
        },
        {
          label: '3. S-curve robot / CNC spline',
          set: { t: 0.56, c1y: 0.95, c2y: 0.05, playing: true },
          text: 'Pull handle C₁ high (0.95) and drop handle C₂ low (0.05): the smooth cubic inflects effortlessly into an S-bend lane change with continuous curvature so a CNC cutter or rover never jerks!'
        }
      ],
      dragHint: 'Drag control handles C₁ (teal) or C₂ (coral) directly on the airfoil canvas to sculpt curvature live, or scrub tracer parameter t!',
      defaults: { t: 0.42, c1y: 0.85, c2y: 0.55, playing: true },
      params: [
        { key: 't', label: 'Curve parameter t (0 → 1)', min: 0.00, max: 1.00, step: 0.02, col: 'amber' },
        { key: 'c1y', label: 'Front handle height C₁y', min: 0.1, max: 1.0, step: 0.05, col: 'teal' },
        { key: 'c2y', label: 'Rear handle height C₂y', min: 0.0, max: 0.9, step: 0.05, col: 'coral' }
      ],
      actions: [
        { id: 'togglePlay', label: 'Play / Pause tracer' },
        { id: 'bezAirfoil', label: 'Cambered airfoil' },
        { id: 'bezScurve', label: 'S-curve robot path' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('B(t)', 'curve', 'blue', 'Cubic Bézier point (x, y) blended smoothly from 4 control handles via Bernstein weights.'),
        op('at t ='),
        scrub('t', 't', 'amber', 'Progress fraction t from 0 (leading edge) to 1 (trailing edge).'),
        op(' | C₁y='),
        scrub('c1y', 'c1', 'teal', 'Height of front control magnet handle C₁ pulling leading-edge camber.'),
        op(' C₂y='),
        scrub('c2y', 'c2', 'coral', 'Height of rear control magnet handle C₂ shaping trailing-edge taper.'),
        op(' → ('),
        out('bx', 'curve', 'blue', 'Horizontal chord position Bₓ(t) along the wing (0..1).'),
        op(','),
        out('by', 'curve', 'emerald', 'Vertical camber elevation Bᵧ(t) of the wing surface.'),
        op(')  κ ='),
        out('curv', 'curv', 'violet', 'Local geometric curvature κ(t): tighter bends give higher κ!')
      ],
      views: {
        says: 'A cubic Bézier curve blends 4 control points using smooth Bernstein weights (1−t)³, 3(1−t)²t, 3(1−t)t², t³ — identically constructed by repeating simple straight-line cuts (De Casteljau).',
        sees: 'Top-left draws the draggable control polygon, recursive De Casteljau construction lines, and animated CNC/airfoil tracer with velocity tangent; bottom-right plots the 4 Bernstein blending weights at t.',
        bridge: 'Aircraft airfoil CAD lofting, automotive body surfacing, CNC G-code spline toolpaths, autonomous-car lane-change trajectories, and every digital font glyph on your screen are built from Bézier curves.'
      },
      challenge: 'Click "S-curve robot path" and pause near t = 0.64 — watch curvature κ pass smoothly through zero right at the inflection bend where the curve flips from concave-down to concave-up!'
    },

    {
      id: 'linprog', num: '23', cat: 'vectors',
      realApp: 'Real Application: Cargo Airline Payload & Profit Optimizer',
      title: 'Linear Programming: Why the best answer always hides at a corner',
      subtitle: 'Pack pallets and containers into a cargo freighter under strict weight and volume limits — and watch the sliding profit ruler lock onto an exact polygon corner!',
      origin: {
        before: 'During World War II and early industrial logistics, scheduling thousands of cargo flights, refinery blends, or factory shifts under competing weight, budget, and fuel limits relied on slow trial-and-error guesswork that wasted massive capacity.',
        spark: 'Leonid Kantorovich (1939) and George Dantzig (1947, inventing the Simplex Algorithm) noticed a stunning geometric shortcut: every linear constraint slices space with a flat fence, carving a convex polygon — and a flat profit plane ALWAYS hits its maximum at a SHARP CORNER!',
        process: 'Instead of testing infinitely many interior cargo mixes (x, y), Dantzig’s Simplex method hops straight from one polygon vertex to a better neighboring vertex along the boundary edges until no neighbor raises profit — solving million-variable airline schedules in milliseconds!',
        today: 'Airline crew and cargo scheduling, national electricity-grid dispatch, Amazon warehouse routing, rocket propellant staging, and supply-chain manufacturing optimization all run on linear programming.'
      },
      think: {
        question: 'Look at the shaded feasible cargo polygon on the right and the dashed profit ruler sliding outward as profit rises. Could a strictly interior cargo mix (sitting inside the polygon, touching NEITHER the Weight fence NOR the Volume fence) EVER earn more profit than the winning corner?',
        hint: 'If your cargo aircraft still has unused Weight AND unused Volume sitting empty in the bay, what happens to total revenue when you load one more pallet or container?',
        options: [
          { label: 'Yes — a balanced 50/50 mix in the middle usually beats the extreme corners', ok: false, explain: 'Because profit is a flat tilted plane (pₓ·x + pᵧ·y) with zero hump in the middle, leaving spare weight AND spare volume unused always leaves money on the floor! Slide pₓ and pᵧ above and watch the gold star jump strictly from corner to corner!' },
          { label: 'Never — as long as cargo earns positive profit, you can always slide the ruler farther out until a corner stops you!', ok: true, explain: 'Spot on! That is the Fundamental Theorem of Linear Programming: every interior point has leftover room to push farther in the profit direction, guaranteeing the true optimum ALWAYS rests at an extreme corner vertex!' },
          { label: 'Only when the weight limit is tighter than the volume limit', ok: false, explain: 'No matter how you move the weight or volume fences, the optimal mix STILL lands on a boundary corner (either an axis corner or the intersection vertex where both fences meet)!' }
        ],
        deeper: 'Think deeper: Slide Container profit p_y slowly upward from 4.0 to 10.0 while keeping Weight and Volume limits fixed. Notice the optimal cargo load does NOT drift smoothly — it stays frozen at the intersection corner and then SUDDENLY JUMPS to the pure-container corner! Why does tilting the profit ruler trigger sudden corner jumps?'
      },
      stories: [
        {
          label: '1. Balanced corner optimum',
          set: { maxW: 44, maxV: 40, px: 5.0, py: 4.0 },
          text: 'With balanced pallet ($5k) and container ($4k) profits, the sliding iso-profit ruler stops squarely at the intersection corner where BOTH Weight and Volume hit 100% capacity!'
        },
        {
          label: '2. Tight weight limit shifts fence',
          set: { maxW: 26, maxV: 52, px: 5.0, py: 4.0 },
          text: 'Restrict maximum takeoff weight to 26 tons (hot high-altitude runway!): the teal Weight fence slides inward, shrinking the feasible polygon and forcing a lighter cargo mix.'
        },
        {
          label: '3. High-value containers jump corners!',
          set: { maxW: 44, maxV: 40, px: 2.5, py: 9.0 },
          text: 'Boost container profit to $9.0k vs $2.5k for pallets: the dashed iso-profit line tilts steeper and SNAPS off the shared intersection vertex straight onto the pure-container corner!'
        }
      ],
      dragHint: 'Tune Max Weight, Max Volume, and Unit Profits pₓ / pᵧ to watch the feasible polygon reshape and the optimal corner star jump live!',
      defaults: { maxW: 44, maxV: 40, px: 5.0, py: 4.0 },
      params: [
        { key: 'maxW', label: 'Max takeoff weight W (tons)', min: 20, max: 60, step: 2, col: 'teal' },
        { key: 'maxV', label: 'Max cargo bay volume V (m³)', min: 20, max: 60, step: 2, col: 'blue' },
        { key: 'px', label: 'Pallet profit pₓ ($k)', min: 1, max: 10, step: 0.5, col: 'amber' },
        { key: 'py', label: 'Container profit pᵧ ($k)', min: 1, max: 10, step: 0.5, col: 'coral' }
      ],
      actions: [
        { id: 'lpWeightTight', label: 'Tight weight limit' },
        { id: 'lpHighY', label: 'High-value containers' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('Max Profit Z*', 'profit', 'emerald', 'Highest achievable revenue ($k) across all feasible pallet and container mixes.'),
        op('='),
        scrub('px', 'px', 'amber', 'Revenue ($k) earned per cargo pallet x.'),
        op('·'),
        out('optX', 'opt', 'amber', 'Optimal number of pallets x* at the winning polygon corner.'),
        op('+'),
        scrub('py', 'py', 'coral', 'Revenue ($k) earned per cargo container y.'),
        op('·'),
        out('optY', 'opt', 'coral', 'Optimal number of containers y* at the winning polygon corner.'),
        op('= $'),
        out('maxProfit', 'profit', 'emerald', 'Total optimal freight revenue ($k) achieved at the glowing corner vertex!'),
        op('k  |  W≤'),
        scrub('maxW', 'w', 'teal', 'Maximum aircraft payload weight budget (tons).'),
        op(' V≤'),
        scrub('maxV', 'v', 'blue', 'Maximum cargo bay volume budget (m³).')
      ],
      views: {
        says: 'Every engineering limit (weight, volume, non-negativity) slices off a flat half-plane. Because linear profit climbs evenly in one direction, the optimal mix ALWAYS hides at a sharp polygon corner.',
        sees: 'Left packs the exact winning pallet + container load into the cargo bay with live Weight & Volume bars; right draws the feasible polygon, constraint fences, and sliding iso-profit line locking onto the winning corner.',
        bridge: 'Commercial airline cargo & crew scheduling, national electricity-grid dispatch, refinery blending, Amazon logistics routing, and structural plastic-limit collapse analysis all run on Linear Programming.'
      },
      challenge: 'Start at default, then slowly raise Container profit pᵧ until the optimal corner star jumps completely off the shared intersection vertex onto pure containers (x* = 0)!'
    },

    {
      id: 'montecarlo', num: '24', cat: 'vectors',
      realApp: 'Real Application: Reusable Rocket Landing Dispersion & Estimating π',
      title: 'Monte Carlo Simulation: Solving impossible geometry with random drops',
      subtitle: 'Stream hundreds of simulated rocket landings onto an ocean drone-ship pad — measuring landing reliability AND estimating π = 3.14159 purely by random chance!',
      origin: {
        before: 'When a system has dozens of tangled variables — like wind-gust rocket landings, nuclear neutron cascades, or 50-dimensional financial portfolios — exact closed-form integrals become completely impossible to solve by hand or regular grids!',
        spark: 'In 1946, while recovering from illness and playing solitaire, mathematician Stanislaw Ulam wondered if running thousands of random trials on the brand-new ENIAC computer could solve impossible probabilities faster than pure algebra — and John von Neumann codenamed the method "Monte Carlo" after Monaco’s famous casino!',
        process: 'Throw N random samples across a known region and simply count what fraction lands inside the target (Hits / N). For a unit circle inside a 2×2 square, Area_circle / Area_square = π / 4, so 4 × (Hits / N) converges straight onto π with error shrinking as 1 / √N regardless of dimension!',
        today: 'SpaceX and NASA Mars landing dispersion ellipses, Pixar photorealistic ray-traced lighting, nuclear reactor shielding, financial risk stress-testing, and AlphaGo Monte Carlo Tree Search all run billions of random simulations.'
      },
      think: {
        question: 'You drop 100 simulated landings and your π estimate is off by about ±0.16. Because Monte Carlo sampling error shrinks as 1 / √N, how many total drops N do you need to make your estimate 10× MORE accurate (cutting error down to ±0.016)?',
        hint: 'Solve 1 / √N = 1/10 of your starting error: to make √N grow 10× bigger, how many times larger must N itself become?',
        options: [
          { label: '1,000 drops (10× as many samples)', ok: false, explain: 'Watch the convergence curve on the right — going from 100 to 1,000 drops only shrinks noise by √10 ≈ 3.16×, not 10×! Random sampling noise averages out slower than linearly.' },
          { label: '200 drops (doubling samples cuts error by 10×)', ok: false, explain: 'Doubling N only shrinks sampling noise by √2 ≈ 1.41× (about a 29% reduction). Click "Drop +200 landings" several times and watch how the convergence curve tightens gradually onto 3.14159!' },
          { label: '10,000 drops (100× as many samples!) because error shrinks as 1 / √N', ok: true, explain: 'Spot on! Because √100 = 10, cutting Monte Carlo uncertainty by 10× costs 100× as many simulated landings! That 1/√N rate is slower than 1D calculus — yet in 40-dimensional Mars landing dispersion where grids need 10⁴⁰ points, Monte Carlo wins effortlessly!' }
        ],
        deeper: 'Think deeper: If 1/√N convergence is relatively slow in 1D or 2D, why do aerospace engineers STILL rely on Monte Carlo to simulate 10,000 virtual Mars lander touchdowns across 40 simultaneous uncertainties (wind shear, air density, mass, thrust, sensor bias)?'
      },
      stories: [
        {
          label: '1. Estimating π by uniform drops',
          set: { spread: 1.00, padR: 1.00, playing: true },
          text: 'Set dispersion to cover the full 2×2 square around a unit pad (R = 1.00): the hit fraction equals π/4 ≈ 78.5%, so 4 × (Hits / N) locks steadily onto 3.14159 on the right convergence chart!'
        },
        {
          label: '2. Tight guidance rocket landing',
          set: { spread: 0.40, padR: 0.85, playing: true },
          text: 'Tighten wind/guidance dispersion to 0.40 on a 0.85 pad: nearly every booster touchdown clusters inside the emerald drone-ship bullseye, pushing landing reliability above 95%!'
        },
        {
          label: '3. High crosswind dispersion risk',
          set: { spread: 1.05, padR: 0.55, playing: true },
          text: 'Shrink the ocean barge pad to 0.55 under fierce 1.05 crosswind dispersion: coral splashdowns scatter outside the deck, exposing mission risk long before launching real hardware!'
        }
      ],
      dragHint: 'Click "Drop +200 landings" to accelerate convergence, or tune Landing Dispersion and Pad Radius to watch reliability and the π curve update live!',
      defaults: { spread: 0.65, padR: 0.85, playing: true },
      params: [
        { key: 'spread', label: 'Landing dispersion spread', min: 0.25, max: 1.10, step: 0.05, col: 'coral' },
        { key: 'padR', label: 'Drone-ship pad radius R', min: 0.40, max: 1.00, step: 0.05, col: 'emerald' }
      ],
      actions: [
        { id: 'dropDarts', label: 'Drop +200 landings' },
        { id: 'togglePlay', label: 'Auto-stream On/Off' },
        { id: 'clearDarts', label: 'Clear drops' },
        { id: 'reset', label: 'Reset' }
      ],
      formula: [
        sym('π̂ ≈ 4·Hits/N', 'pi', 'amber', 'Monte Carlo geometric estimate of π from uniform square-vs-circle dart drops.'),
        op('='),
        out('piEst', 'pi', 'amber', 'Running Monte Carlo π estimate converging toward 3.14159 as N grows.'),
        op(' | Pad Hit ='),
        out('hitPct', 'hit', 'emerald', 'Percentage of simulated booster landings touching down safely inside pad radius R.'),
        op('%  (N ='),
        out('nDrops', 'n', 'blue', 'Total simulated landings dropped in this Monte Carlo run.'),
        op(')  |  Spread ='),
        scrub('spread', 'spread', 'coral', 'Wind & guidance landing dispersion spread.'),
        op(' R ='),
        scrub('padR', 'pad', 'emerald', 'Target circular drone-ship landing pad radius R.')
      ],
      views: {
        says: 'Instead of solving impossible multidimensional integrals analytically, generate N random trials and measure the hit ratio. Accuracy tightens predictably as 1/√N.',
        sees: 'Left streams emerald (safe pad) and coral (ocean miss) booster touchdowns onto a circular drone ship inside its dispersion zone; right tracks the running π estimate converging onto dashed 3.14159.',
        bridge: 'Reusable rocket landing dispersion studies, Mars atmospheric entry risk analysis, Pixar Monte Carlo ray tracing, nuclear neutron transport, and financial stress-testing all rely on Monte Carlo simulation.'
      },
      challenge: 'Click Story 1 ("Estimating π by uniform drops") and hit "Drop +200 landings" five times — watch the convergence trace tighten within 0.05 of 3.14159!'
    }
  ];

  // Append Modules 13–24 onto window.MathLabsData.LABS (idempotent guard)
  if (typeof window !== 'undefined' && window.MathLabsData && Array.isArray(window.MathLabsData.LABS)) {
    const existingIds = new Set(window.MathLabsData.LABS.map(l => l.id));
    EXTRA_LABS.forEach(lab => {
      if (!existingIds.has(lab.id)) {
        window.MathLabsData.LABS.push(lab);
        existingIds.add(lab.id);
      }
    });
    if (Array.isArray(window.MathLabsData.CATEGORIES) &&
        window.MathLabsData.CATEGORIES[0] &&
        window.MathLabsData.CATEGORIES[0].id === 'all') {
      window.MathLabsData.CATEGORIES[0].label = `All ${window.MathLabsData.LABS.length} real world labs`;
    }
  }

  return {
    LABS: EXTRA_LABS,
    IDS: EXTRA_LABS.map(l => l.id)
  };
})();
