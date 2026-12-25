/* ============================================================================
 * kapushenoy.com/math — Living Math Studio v5 Curiosity Extension (Modules 13–24)
 * Runs right after math-curiosity.js and extends window.MathCuriosityData:
 *   - Updates LEVELS[0].label to 'All 24 real world labs'
 *   - Replaces ZERO_ORDER with the 24-lab progressive curiosity sequence
 *   - Adds complete BY_ID entries for all 12 new labs (Modules 13–24):
 *     cross, complex, bayes, markov, svd, conv, vectorfield, bode,
 *     resonance, bezier, linprog, montecarlo
 *   - Wraps evaluateMission(labId, params, computed, anim) to support all 24 labs
 * ============================================================================ */

(function () {
  'use strict';

  const C = window.MathCuriosityData;
  if (!C || !C.BY_ID) return;

  if (Array.isArray(C.LEVELS) && C.LEVELS[0]) {
    C.LEVELS[0].label = 'All 24 real world labs';
  }

  const NEW_ZERO_ORDER = [
    'deriv', 'integral', 'dot', 'bezier', 'bode', 'bayes', 'cross', 'eigen',
    'ode', 'resonance', 'euler', 'complex', 'taylor', 'matrix', 'markov', 'montecarlo',
    'conv', 'fourier', 'laplace', 'vectorfield', 'gradient', 'svd', 'linprog', 'gaussian'
  ];

  if (Array.isArray(C.ZERO_ORDER)) {
    C.ZERO_ORDER.splice(0, C.ZERO_ORDER.length, ...NEW_ZERO_ORDER);
  } else {
    C.ZERO_ORDER = NEW_ZERO_ORDER.slice();
  }

  const EXTRA_BY_ID = {
    cross: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'Why does a short wrench barely budge a tight jet engine bolt until you pull strictly sideways at 90°?',
      zeroSummary: 'Turning a stubborn bolt depends on both how far out along the wrench you grab and how squarely sideways you pull. The cross product measures that exact twisting punch and points a fresh arrow straight along the spin axis of the bolt.',
      proSummary: 'The 3D vector cross product τ = r × F produces an axial pseudovector orthogonal to both lever arm r and force F with magnitude |r||F|sin(θ) equal to the spanned parallelogram area. It governs rigid-body torque, satellite reaction-wheel angular momentum, Lorentz magnetic force q(v × B), and 3D CAD surface normals.',
      realCases: [
        {
          tag: 'Jet Engines',
          title: 'Calibrated turbine flange torque wrenches',
          place: 'Aircraft maintenance hangars',
          detail: 'Technicians keep handle pulls dead square at 90° so lever length times hand force delivers exact N·m bolt preload without stripping titanium casings.'
        },
        {
          tag: 'Spacecraft',
          title: 'Reaction wheel attitude slewing',
          place: 'Hubble & Earth-observation satellites',
          detail: 'Thrusters and magnetic torque rods generate τ = r × F and m × B cross-product moments to pivot telescopes across the sky with sub-arcsecond accuracy.'
        },
        {
          tag: '3D CAD',
          title: 'Triangle mesh outward surface normals',
          place: 'Aerospace CAD & CFD preprocessors',
          detail: 'Computes edge₁ × edge₂ on every faceted wing triangle to determine which side faces the airflow for pressure loads and realistic lighting.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5000,
          badge: 'Scene 1 · Angled 55° wrench pull',
          caption: 'Pulling at a sloppy angle wastes part of your strength pulling along the handle instead of twisting.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · 90° peak leverage',
          caption: 'Square up to 90° and sin(90°) = 1.00 maximizes the shaded parallelogram area and vertical torque arrow.'
        },
        {
          storyIdx: 2,
          durationMs: 5000,
          badge: 'Scene 3 · Inline 0° dead slip',
          caption: 'Pulling straight along the handle collapses the parallelogram flat, giving 0.0 N·m of rotation.'
        }
      ],
      mission: {
        title: 'Torque the engine bolt at peak 90° leverage',
        goal: 'Aim your wrench pull right onto 90° (±4°) so 100% of your effort twists the bolt, reaching at least 36 N·m of torque.',
        hint: 'Click Lock 90° max torque (or drag the force handle straight up to 90°) while keeping lever r ≥ 0.60 m and force F ≥ 60 N.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does pulling with 100 N straight along the wrench handle produce zero torque?',
          a: 'At 0°, your force arrow lies right on top of the lever arm, so the parallelogram area |r||F|sin(0°) collapses to zero. You are only tugging the bolt sideways against its threads instead of spinning it.',
          tryLabel: 'Pull 100 N straight inline at 0°',
          setParams: { rLen: 0.8, fMag: 100, deg: 0 },
          actionId: null
        },
        {
          q: 'Why does slipping a long breaker bar onto a wrench free a rusted bolt effortlessly?',
          a: 'Torque scales directly with lever length r. Doubling r from 0.50 m to 1.00 m delivers the exact same 50 N·m twist with half the arm muscle.',
          tryLabel: 'Test a 1.00 m breaker bar at 90°',
          setParams: { rLen: 1.0, fMag: 50, deg: 90 },
          actionId: null
        },
        {
          q: 'Why do pulling at 30° and pulling back at 150° create the exact same bolt torque?',
          a: 'Both angles tilt 30° away from the handle line, so sin(30°) = sin(150°) = 0.50 and both carve out identical parallelogram heights.',
          tryLabel: 'Compare symmetric 150° pull torque',
          setParams: { rLen: 0.7, fMag: 80, deg: 150 },
          actionId: null
        }
      ]
    },

    complex: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How does an airport radar sweep a razor-sharp beam across the entire sky without moving a single metal dish?',
      zeroSummary: 'Every wave carries two numbers at once: how loud it is and where it sits in its cycle. Multiplying two complex arrows stretches their lengths together and adds their angles in one clean step, letting engineers steer beams purely with numbers.',
      proSummary: 'In polar form z₁z₂ = (r₁r₂)e^(i(θ₁+θ₂)), complex multiplication unifies radial scaling with planar rotation while eliminating trigonometric addition formulas. Phased-array beamforming weights, 5G MIMO precoding, AC circuit impedances, and 2D rotor dynamics operate directly on complex phasors.',
      realCases: [
        {
          tag: 'Phased-Array Radar',
          title: 'Electronic beam steering without gimbals',
          place: 'Air traffic & weather radar',
          detail: 'Multiplies each antenna element by a calibrated complex phase weight e^(iΔθ) to sweep a focused beam across 120° in microseconds.'
        },
        {
          tag: 'Wireless 5G',
          title: 'Massive MIMO spatial beamforming',
          place: 'Cellular towers & Starlink terminals',
          detail: 'Aligns complex carrier amplitudes and phases across dozens of tiny patch antennas so radio energy peaks right on your moving phone or dish.'
        },
        {
          tag: 'Power Systems',
          title: 'Complex AC impedance analysis',
          place: 'Grid transformers & inverters',
          detail: 'Computes voltage V = I·Z by multiplying current and impedance phasors so phase lag and peak amplitude fall out together in one product.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Rotate and scale at once',
          caption: 'Multiplying z₁ and z₂ multiplies their lengths (r₁·r₂) while cleanly adding angles (a₁ + a₂).'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · Multiply by i (+90°)',
          caption: 'Setting z₂ = 1∠90° spins the radar beam a pure quarter turn with zero change in signal strength.'
        },
        {
          storyIdx: 2,
          durationMs: 5200,
          badge: 'Scene 3 · Multiply by −1 (+180°)',
          caption: 'Multiplying by 1∠180° flips phase completely opposite, forming the core of active wave cancellation.'
        }
      ],
      mission: {
        title: 'Steer the radar beam onto 180° phase lock',
        goal: 'Combine both complex arrows so the product beam z₁·z₂ locks onto 180° (±8°) with amplified gain r₁·r₂ ≥ 2.00.',
        hint: 'Drag z₁ or z₂ on the Argand plane (or scrub sliders) so angles a₁ + a₂ total 180° and radii multiply to 2.00 or higher.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does multiplying by imaginary unit i spin a signal 90° without making it louder?',
          a: 'On the complex plane, i sits at radius r₂ = 1.0 and angle a₂ = 90°. Multiplying length by 1.0 leaves strength untouched while adding 90° turns the arrow a clean quarter turn.',
          tryLabel: 'Apply a pure +90° turn via z₂ = i',
          setParams: { r1: 1.4, a1: 30, r2: 1.0, a2: 90 },
          actionId: null
        },
        {
          q: 'Why does (−1) × (−1) = +1 suddenly feel obvious on the complex plane?',
          a: 'Because −1 is simply a 180° half-turn! Doing two half-turns in a row rotates 180° + 180° = 360°, pointing the arrow right back onto +1.',
          tryLabel: 'Watch two 180° flips land on +1 (0°)',
          setParams: { r1: 1.0, a1: 180, r2: 1.0, a2: 180 },
          actionId: null
        },
        {
          q: 'How can an attenuator shrink signal amplitude while still advancing radar phase?',
          a: 'Set steering gain r₂ below 1.0 (like 0.5) with a positive phase angle a₂ = 120°. The product beam rotates forward cleanly while dropping to half strength.',
          tryLabel: 'Shrink echo by 0.5× while turning +120°',
          setParams: { r1: 1.8, a1: 45, r2: 0.5, a2: 120 },
          actionId: null
        }
      ]
    },

    bayes: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'If an aircraft crack detector is 95% accurate, why can a red alarm still be a false alarm two-thirds of the time?',
      zeroSummary: 'When real structural cracks are rare, almost every plane in the hangar is healthy, so even a small false-alarm rate triggers a big pile of bogus warnings. Bayes theorem compares true alarms against ALL alarms combined so you never get fooled by base-rate blindness.',
      proSummary: 'Bayes rule P(F|A) = P(A|F)P(F) / [P(A|F)P(F) + P(A|¬F)P(¬F)] updates prior fault prevalence using sensor sensitivity and false-positive rate. It underpins aviation nondestructive inspection, medical diagnostics, spam filtering, and recursive Bayesian sensor fusion in autonomous robots.',
      realCases: [
        {
          tag: 'Aviation Safety',
          title: 'Ultrasonic wing spar crack inspection',
          place: 'Commercial fleet MRO checks',
          detail: 'Combines fleet fatigue prior rates with probe false-positive specs to decide whether a single scan blip needs a secondary eddy-current verification.'
        },
        {
          tag: 'Autonomous Cars',
          title: 'Bayesian LiDAR & camera obstacle fusion',
          place: 'Self-driving perception stacks',
          detail: 'Updates obstacle probabilities frame by frame so one stray raindrop ghost in LiDAR does not trigger phantom emergency braking.'
        },
        {
          tag: 'Medicine',
          title: 'Rare-disease screening test interpretation',
          place: 'Clinical diagnostic labs',
          detail: 'Explains why low-prevalence population screens require ultra-low false positive rates plus confirmatory re-testing before treatment.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · The base-rate trap',
          caption: 'With 5% true faults and 10% false alarms, healthy jets outnumber cracked ones so amber false alarms swamp red hits.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Rare 2% fault shock',
          caption: 'Drop fault rarity to 2% and over 83% of cockpit warnings turn out to be false alarms!'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Precision 1% FPR fix',
          caption: 'Slashing false alarm rate to 1% shrinks the amber box dramatically and lifts alarm trust past 83%.'
        }
      ],
      mission: {
        title: 'Eliminate false alarms on a rare fault',
        goal: 'Keep fault prevalence rare (≤ 8%) and upgrade sensor accuracy until a cockpit alarm means at least 80% real fault probability P(Fault | Alarm).',
        hint: 'Leave prevalence near 5% and slash False Alarm Rate (FPR) down to 1% — or click Precision sensor (1% FPR).'
      },
      rabbitHoles: [
        {
          q: 'Wait... how can a "95% accurate" crack sensor still be wrong over 83% of the time?',
          a: 'On 100 planes with only 2 real cracks, 95% sensitivity catches 1.9 true cracks while a 10% false alarm rate flags 9.8 healthy planes. Nearly 5 out of 6 alarms are bogus!',
          tryLabel: 'Test a rare 2% fault at 10% FPR',
          setParams: { prev: 2, sens: 95, fpr: 10 },
          actionId: null
        },
        {
          q: 'Why does cutting False Alarm Rate from 10% to 1% help far more than raising sensitivity to 99%?',
          a: 'Healthy aircraft make up 95% of the fleet, so FPR multiplies a huge population while sensitivity multiplies the tiny 5% cracked slice. Cutting FPR crushes false alarms tenfold.',
          tryLabel: 'Slash FPR to 1% and watch trust soar',
          setParams: { prev: 5, sens: 95, fpr: 1 },
          actionId: null
        },
        {
          q: 'What happens to the exact same noisy sensor when real wear hits 30% of an aging fleet?',
          a: 'With 30 cracked planes instead of 5, true positives surge past false positives and posterior trust jumps above 80% without touching the hardware at all.',
          tryLabel: 'Raise fleet fault prevalence to 30%',
          setParams: { prev: 30, sens: 95, fpr: 10 },
          actionId: null
        }
      ]
    },

    markov: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How can a satellite tumbling randomly between power modes settle into rock-steady long-term odds?',
      zeroSummary: 'Even when solar eclipses and glitches kick a CubeSat randomly between Nominal, Low-Power, and Safe Mode every orbit, the average fraction of time spent in each mode locks onto one exact balance point. Remarkably, after enough orbits, the satellite completely forgets which state it started in.',
      proSummary: 'A discrete-time Markov chain evolves probability vector π(n+1) = π(n)P; for irreducible aperiodic chains, π(n) converges geometrically to the unique stationary eigenvector π* = π*P (λ = 1). Markov models govern spacecraft reliability budgets, wireless queueing, Google PageRank, and reinforcement learning MDPs.',
      realCases: [
        {
          tag: 'SmallSats',
          title: 'CubeSat orbital power & safe-mode budgets',
          place: 'Low-Earth-orbit constellations',
          detail: 'Models eclipse battery dips and radiation resets as state transitions to guarantee >85% mission science uptime before launch.'
        },
        {
          tag: 'Web Search',
          title: 'PageRank random-surfer equilibrium',
          place: 'Large-scale search engines',
          detail: 'Treats billions of hyperlinks as a giant Markov transition matrix whose stationary distribution ranks every webpage by equilibrium visit share.'
        },
        {
          tag: 'Telecom & AI',
          title: 'Wireless packet queues & MDP planning',
          place: '5G networks & robotics',
          detail: 'Predicts buffer overflow odds across fading radio channels and powers Markov Decision Processes inside autonomous planners.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Fresh orbital launch',
          caption: 'Starting 100% in Nominal mode, probability immediately begins leaking along random fault transitions.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Solar storm stress test',
          caption: 'Spike fault rate pDown above recovery pRec and equilibrium collapses out of Nominal into Safe Mode.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Fast recovery equilibrium',
          caption: 'Boost recovery pRec to 0.75 with low faults and the bars lock cleanly onto high-uptime steady state.'
        }
      ],
      mission: {
        title: 'Certify 80%+ CubeSat equilibrium uptime',
        goal: 'Advance to orbital equilibrium (steps ≥ 10) while tuning fault rate pDown and recovery pRec so Nominal stays ≥ 80% and Safe Mode stays ≤ 5%.',
        hint: 'Lower fault rate pDown to 0.10 or less, raise recovery pRec to 0.65+, and click Jump to equilibrium.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why do the probability bars stop changing even though the satellite still jumps randomly every orbit?',
          a: 'At equilibrium, individual CubeSats still glitch and recover constantly, yet the exact same share flows OUT of Nominal each orbit as flows back IN — creating dynamic balance.',
          tryLabel: 'Jump straight to 20-orbit equilibrium',
          setParams: { pDown: 0.25, pRec: 0.50, steps: 20, playing: false },
          actionId: null
        },
        {
          q: 'What happens during a severe solar flare when glitch probability outruns recovery?',
          a: 'When pDown = 0.55 overwhelms sluggish pRec = 0.20, probability pools heavily in Low-Power and Safe Mode until science operations stall.',
          tryLabel: 'Simulate a solar flare outage',
          setParams: { pDown: 0.55, pRec: 0.20, steps: 18, playing: false },
          actionId: null
        },
        {
          q: 'How do mission engineers achieve >90% uptime when space hardware can never be 100% glitch-free?',
          a: 'Fast autonomous rebooting! Pairing a low fault rate (pDown = 0.05) with brisk recovery (pRec = 0.75) pulls the stationary vector overwhelmingly into Nominal.',
          tryLabel: 'Test hardened high-recovery avionics',
          setParams: { pDown: 0.05, pRec: 0.75, steps: 15, playing: false },
          actionId: null
        }
      ]
    },

    svd: {
      level: 3,
      levelTag: 'Level 3 · Drones, AI & Systems',
      hookQuestion: 'How can a deep-space probe throw away 80% of an image and still beam home a razor-sharp picture?',
      zeroSummary: 'Every picture grid is secretly a stack of simple striped pattern layers ranked from boldest overall shape down to tiny random specks. Singular Value Decomposition peels those layers apart so a probe can transmit just the top 2 or 3 heavyweight layers and drop the rest.',
      proSummary: 'SVD factors any matrix A = UΣVᵀ into orthonormal singular modes ordered by decreasing singular values σ₁ ≥ σ₂ ≥ … ≥ 0; by the Eckart–Young theorem, truncating to rank k yields the optimal Frobenius-norm approximation. It powers satellite compression, low-rank denoising, recommender systems, PCA, and LLM LoRA adapters.',
      realCases: [
        {
          tag: 'Deep Space',
          title: 'Low-bandwidth planetary probe imagery',
          place: 'Mars & outer-planet orbiters',
          detail: 'Prioritizes dominant low-rank image modes over sluggish deep-space radio links so scientists receive clean structure before full pixels finish downloading.'
        },
        {
          tag: 'Artificial Intelligence',
          title: 'LoRA low-rank LLM fine-tuning',
          place: 'Modern foundation models',
          detail: 'Compresses massive weight updates ΔW into tiny rank-k SVD-style factor pairs, cutting GPU training memory by over 90%.'
        },
        {
          tag: 'Aerodynamics',
          title: 'Proper Orthogonal Decomposition (POD)',
          place: 'Turbulent wind-tunnel CFD',
          detail: 'Applies SVD across thousands of unsteady flow snapshots to extract the top 3 coherent vortex shedding modes driving wing buffeting.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Rank-1 rough silhouette',
          caption: 'A single outer product u₁σ₁v₁ᵀ captures only horizontal and vertical stripes — huge compression, coarse detail.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Sweet-spot low rank',
          caption: 'Just 2 to 3 singular layers lock in the core target geometry while trimming massive transmission overhead.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Noise-stripping superpower',
          caption: 'Random static spreads thinly across tail singular values, so keeping only the top layers cleans corrupted images automatically.'
        }
      ],
      mission: {
        title: 'Denoise a corrupted satellite downlink',
        goal: 'Inject deep-space radio static (Noise ≥ 20%) and keep SVD Rank k low (2 to 4) so truncation preserves the target while shedding static.',
        hint: 'Slide Sensor noise up to 20% or higher, and keep SVD Rank k between 2 and 4.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does a Rank-1 image always look like a woven plaid checkerboard?',
          a: 'A rank-1 matrix is literally one single column vector multiplied by one single row vector (u₁v₁ᵀ). Every row is forced to be a scaled copy of the exact same horizontal pattern!',
          tryLabel: 'Inspect a pure Rank-1 plaid layer',
          setParams: { img: 'grid', rank: 1, noise: 0 },
          actionId: null
        },
        {
          q: 'Why does adding 35% random static barely ruin a Rank-3 reconstruction?',
          a: 'Coherent shapes concentrate energy into the first few giant singular values σ₁..σ₃, while random noise scatters thinly across all tail values σ₄..σ₁₆ — truncating at k = 3 throws the static overboard!',
          tryLabel: 'Denoise 35% static on Ringed planet',
          setParams: { img: 'orbit', rank: 3, noise: 35 },
          actionId: null
        },
        {
          q: 'How fast do the extra detail layers stop making a visible difference?',
          a: 'Watch the singular spectrum bars plummet exponentially: after the first 3 or 4 modes, remaining layers contribute fractions of a percent.',
          tryLabel: 'Animate stacking layers Rank 1 → 8',
          setParams: { img: 'airfoil', rank: 1, noise: 0 },
          actionId: 'svdSweep'
        }
      ]
    },

    conv: {
      level: 3,
      levelTag: 'Level 3 · Drones, AI & Systems',
      hookQuestion: 'How does a shaky quadcopter erase violent motor chatter from its sensors without blinding its autopilot?',
      zeroSummary: 'Think of convolution as sliding a soft brush across a jittery sensor trace: at every moment, it blends nearby readings weighted by the brush shape. Sharp jitter spikes average out against their calm neighbors while true tilt maneuvers pass smoothly through.',
      proSummary: 'Linear time-invariant filtering computes the convolution integral (f * g)(t) = ∫ f(τ)g(t − τ) dτ, corresponding to frequency-domain multiplication F(ω)G(ω). It forms the backbone of drone IMU low-pass filters, audio reverb impulses, camera Gaussian blur, and 2D Convolutional Neural Networks.',
      realCases: [
        {
          tag: 'Drones & UAVs',
          title: 'IMU gyroscope & accelerometer smoothing',
          place: 'Autonomous flight controllers',
          detail: 'Convolves raw 4 kHz MEMS accelerometer data with finite impulse response kernels to strip propeller vibration before attitude estimation.'
        },
        {
          tag: 'Computer Vision',
          title: 'Convolutional Neural Network feature maps',
          place: 'Vision & medical AI models',
          detail: 'Slides hundreds of learned 2D filter kernels across camera images to detect edges, textures, runway markings, and tumor boundaries.'
        },
        {
          tag: 'Audio & Acoustics',
          title: 'Concert-hall convolution reverb',
          place: 'Studio DSP & flight simulators',
          detail: 'Convolves dry cockpit voice audio with a recorded room impulse response to recreate exact acoustic reflections in real time.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Sliding Gaussian brush',
          caption: 'As the bell kernel slides over the raw IMU trace, the shaded overlap integral traces a smooth flight curve.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · Razor-narrow pass-through',
          caption: 'Squeeze kernel width down to 0.25 and smoothing disappears — harsh propeller spikes punch right through.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Causal RC decay lag',
          caption: 'Real-time RC decay filters only look backward in time, erasing jitter cleanly at the cost of a small phase lag.'
        }
      ],
      mission: {
        title: 'Smooth out quadcopter propeller vibration',
        goal: 'Widen the filter kernel to at least 1.15 so rotor vibration spikes average away, and place sweep shift t inside the main signal pulse (−1.0 to +1.0).',
        hint: 'Click Wide smooth kernel (or drag Filter width to 1.15+) and let or drag shift t into the center pulse.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does an ultra-narrow kernel hand back the raw noisy signal untouched?',
          a: 'As width shrinks toward zero, the kernel approaches a Dirac delta impulse δ(t) that samples only a single instant with zero neighbor averaging — so f * δ = f!',
          tryLabel: 'Shrink to a razor-narrow 0.25 kernel',
          setParams: { kern: 'gauss', width: 0.25, shift: 0.0, playing: true },
          actionId: null
        },
        {
          q: 'Why does a Gaussian bell smooth cleaner than a flat Moving Average Box?',
          a: 'A box filter drops distant samples abruptly at its hard edges, leaving blocky kinks; a Gaussian tapers weights gracefully toward zero for silky curves.',
          tryLabel: 'Compare Moving avg box at width 1.20',
          setParams: { kern: 'box', width: 1.20, shift: 0.0, playing: true },
          actionId: null
        },
        {
          q: 'Why can a real flying drone never use a perfectly centered symmetric Gaussian in real time?',
          a: 'A centered bell peeks at future timestamps that have not happened yet! Live flight controllers use causal one-sided kernels like RC decay (exp) that weight only past samples.',
          tryLabel: 'Inspect causal RC decay filter lag',
          setParams: { kern: 'exp', width: 1.00, shift: 0.2, playing: true },
          actionId: null
        }
      ]
    },

    vectorfield: {
      level: 3,
      levelTag: 'Level 3 · Drones, AI & Systems',
      hookQuestion: 'How can one tiny floating pinwheel measure both exploding air jets and swirling wingtip tornadoes?',
      zeroSummary: 'Drop an imaginary microscopic paddlewheel into flowing air: if particles spread outward from that spot, Divergence is positive; if faster flow on one side twists the paddles around, Curl is nonzero. Those two simple local numbers separate expansion from spin anywhere in space.',
      proSummary: 'Divergence ∇·F = ∂Fₓ/∂x + ∂Fᵧ/∂y quantifies local net flux density per unit volume, while scalar 2D Curl (∇×F)_z = ∂Fᵧ/∂x − ∂Fₓ/∂y measures twice the local fluid vorticity. Together with Gauss and Stokes theorems, they write incompressible Navier–Stokes aerodynamics and Maxwell electromagnetism.',
      realCases: [
        {
          tag: 'Aerodynamics',
          title: 'Wingtip vortex wake turbulence',
          place: 'Airport runway separation rules',
          detail: 'High-curl trailing vortices shed off heavy airliner wingtips linger invisibly in the air, dictating safe takeoff intervals for smaller jets behind them.'
        },
        {
          tag: 'Electromagnetism',
          title: 'Maxwell equations for antennas & motors',
          place: 'RF & electric propulsion design',
          detail: 'Electric charges act as divergence sources (∇·E = ρ/ε₀) while changing magnetic fields generate curling electric loops (∇×E = −∂B/∂t).'
        },
        {
          tag: 'Meteorology',
          title: 'Cyclone vorticity & pressure convergence',
          place: 'Weather radar & forecasting',
          detail: 'Tracks negative horizontal wind divergence (air converging and rising into storms) alongside rotational curl to predict hurricane intensification.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Pure radial source (curl = 0)',
          caption: 'Air rushes straight outward with positive divergence, yet equal flow on both blades leaves the paddlewheel completely still.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Pure swirling vortex (div = 0)',
          caption: 'With zero expansion, circular airflow shears across the paddlewheel and spins it steadily with pure curl.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Combined tornado sink',
          caption: 'Negative divergence pulls particles inward while strong curl whips them into a tight inward spiral drain.'
        }
      ],
      mission: {
        title: 'Isolate a pure incompressible wingtip vortex',
        goal: 'Zero out Divergence ∇·F (|src| ≤ 0.10) while holding strong vortex rotation (|swirl| ≥ 1.20) so the paddlewheel spins cleanly with zero expansion.',
        hint: 'Click Pure vortex (div=0), or slide Source strength to 0.0 while keeping Swirl at 1.2 or higher.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does the paddlewheel refuse to spin inside a fast roaring jet source?',
          a: 'In a pure radial source (swirl = 0), streamlines push equally on the left and right paddles. Net twist cancels to zero, proving high flow speed does NOT imply nonzero curl!',
          tryLabel: 'Test a fast Pure Source with 0 curl',
          setParams: { src: 1.6, swirl: 0.0, px: 0.8, py: 0.5 },
          actionId: null
        },
        {
          q: 'What does negative Divergence physically look like inside a wind tunnel or drain?',
          a: 'When src < 0, arrows point inward and flow compresses into the center faster than it leaves, just like a vacuum intake or bathtub drain pulling fluid down.',
          tryLabel: 'Turn on a strong suction sink (src = −1.6)',
          setParams: { src: -1.6, swirl: 0.0, px: 0.9, py: 0.5 },
          actionId: null
        },
        {
          q: 'How does a hurricane pull air inward AND whip it into a spinning vortex at the same time?',
          a: 'Low eye pressure creates negative divergence (src = −1.0) while Earth rotation adds strong curl (swirl = +1.8), superposing straight into classic inward spiral arms.',
          tryLabel: 'Combine inward sink + hurricane swirl',
          setParams: { src: -1.0, swirl: 1.8, px: 0.7, py: 0.6 },
          actionId: null
        }
      ]
    },

    bode: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'How can one decibel chart show a quiet library whisper and a roaring jet afterburner on the same screen?',
      zeroSummary: 'Human ears and electronic filters span million-fold leaps in loudness and frequency that crush an ordinary linear graph into an unreadable corner. Logarithms and decibels turn every tenfold jump into one equal ruler step, revealing crisp straight-line filter slopes.',
      proSummary: 'Bode magnitude plots map logarithmic frequency log₁₀(f) against decibel gain 20·log₁₀|H(jω)|, turning multiplicative transfer-function cascades into additive piecewise-linear asymptotes with a −3.01 dB half-power corner at f = f_c and a −20 dB/decade single-pole roll-off.',
      realCases: [
        {
          tag: 'Acoustics',
          title: 'Jet engine runway noise certification',
          place: 'FAA & ICAO acoustic pads',
          detail: 'Measures sound pressure across a 10,000,000× power range on a clean 0–140 dB SPL scale where every +10 dB marks ten times the acoustic power.'
        },
        {
          tag: 'Audio & RF',
          title: 'Speaker crossover & anti-aliasing filters',
          place: 'Studio mixers & ADC front ends',
          detail: 'Places exact −3 dB cutoff knees so subwoofers play deep bass while high-frequency hiss rolls off cleanly at −20 dB per decade.'
        },
        {
          tag: 'Control Loops',
          title: 'Bode gain & phase stability margins',
          place: 'Flight control & robotics labs',
          detail: 'Inspects open-loop Bode curves to ensure actuators attenuate high-frequency sensor noise well before phase lag triggers unstable oscillation.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · −3 dB half-power corner',
          caption: 'On a Logarithmic Bode plot, every 10× jump spans equal width and the corner knee sits cleanly at −3.0 dB.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · −20 dB/decade straight slope',
          caption: 'Jump 10× above cutoff and the filter drops by a clean 20 dB, cutting output amplitude to one tenth.'
        },
        {
          storyIdx: 2,
          durationMs: 5200,
          badge: 'Scene 3 · Linear scale crushed!',
          caption: 'Switch to a linear axis and the entire low-frequency passband gets squashed into a skinny sliver against the left wall.'
        }
      ],
      mission: {
        title: 'Pinpoint the −3 dB half-power cutoff corner',
        goal: 'Keep the Logarithmic Bode axis active and tune probe frequency f straight onto cutoff f_c so gain lands on −3.0 dB (±0.5 dB, half power).',
        hint: 'Drag the frequency cursor onto the corner knee f = f_c (ratio 1.0×), or click Jump to −3 dB cutoff.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does switching to the Linear frequency axis ruin the whole filter view?',
          a: 'Between 10 Hz and 5,000 Hz, the entire bass and cutoff region (10–250 Hz) occupies less than 5% of a linear axis! A log axis gives every octave and decade equal visual room.',
          tryLabel: 'Compare the crushed Linear axis',
          setParams: { scale: 'lin', freq: 250, cutoff: 250 },
          actionId: null
        },
        {
          q: 'Why do engineers call −3 dB the "half-power" point instead of −50 dB?',
          a: 'Power gain in decibels is 10·log₁₀(P_out / P_in). Plugging in half power (0.5) gives 10·log₁₀(0.5) = −3.01 dB, where voltage amplitude sits at 1/√2 ≈ 0.707!',
          tryLabel: 'Lock onto exact −3.0 dB cutoff',
          setParams: { scale: 'log', freq: 250, cutoff: 250 },
          actionId: null
        },
        {
          q: 'Why does a curved filter turn into a ruler-straight −20 dB/decade line at high frequencies?',
          a: 'Once f >> f_c, the denominator √(1 + (f/f_c)²) simplifies to f/f_c, so −20·log₁₀(f/f_c) drops linearly by exactly 20 dB every time frequency multiplies by 10.',
          tryLabel: 'Jump 10× above cutoff (−20 dB)',
          setParams: { scale: 'log', freq: 2500, cutoff: 250 },
          actionId: null
        }
      ]
    },

    resonance: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How can gentle, rhythmic footfalls or light wind gusts tear a giant steel suspension bridge apart?',
      zeroSummary: 'Just like pushing a child on a playground swing right at the peak of every arc, tiny nudges timed to a structure natural rhythm pile up energy cycle after cycle. Without enough damping oil to drain that energy away, sway magnifies dramatically — while slightly mistimed pushes create slow throbbing beats.',
      proSummary: 'Under harmonic excitation, steady-state magnification M(r) = 1 / √[(1 − r²)² + (2ζr)²] with r = ω/ωₙ peaks near r = 1 at roughly 1/(2ζ), while near-resonant undamped forcing produces beating envelopes at |ω − ωₙ|/2. Structural engineers design tuned mass dampers, isolation mounts, and critical-speed clearance zones around M(r).',
      realCases: [
        {
          tag: 'Civil Bridges',
          title: 'Aeroelastic & pedestrian bridge damping',
          place: 'Tacoma Narrows & London Millennium Bridge',
          detail: 'Matched excitation rhythms amplified modest lateral forces into violent deck oscillations until engineers added tuned dampers to crush M(r).'
        },
        {
          tag: 'Aerospace',
          title: 'Twin-propeller synchrophaser beat control',
          place: 'Turboprop airliners',
          detail: 'Slightly mismatched left and right engine RPMs create loud cabin acoustic beats; synchrophasers lock exact shaft phase to quiet the fuselage.'
        },
        {
          tag: 'Optics & Precision',
          title: 'Vibration-isolated semiconductor tables',
          place: 'EUV lithography cleanrooms',
          detail: 'Tunes pneumatic table natural frequency ωₙ far below floor building noise (r >> √2) so high-frequency vibrations attenuate instead of amplify.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Acoustic beats (ω ≈ ωₙ)',
          caption: 'When driving speed sits slightly off natural frequency under low damping, pushes drift in and out of sync in throbbing beats.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Danger resonance peak (r = 1)',
          caption: 'Lock driving frequency dead onto ωₙ under light damping and every cycle pumps energy in, multiplying sway over eightfold!'
        },
        {
          storyIdx: 2,
          durationMs: 5200,
          badge: 'Scene 3 · Damper rescue (ζ = 0.46)',
          caption: 'Installing hydraulic dampers flattens the towering FRF spike right on resonance, bringing bridge sway safely under control.'
        }
      ],
      mission: {
        title: 'Excite the bridge resonance peak',
        goal: 'Match driving frequency ω to natural frequency ωₙ (ratio r within 0.94–1.06) under light damping so magnification gain shoots to at least 4.5×.',
        hint: 'Drag the frequency cursor onto the FRF peak at r = 1.00, or click Hit resonance (ω = ω_n) with damping ζ ≤ 0.11.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why do two twin engines running at almost identical RPM create a slow "wah-wah" throb?',
          a: 'When ω sits just beside ωₙ with tiny damping, the shaker pushes IN phase for several cycles (growing huge), then drifts OUT of phase (canceling sway back down) — creating classic acoustic beats.',
          tryLabel: 'Watch throbbing acoustic beats live',
          setParams: { wDrive: 1.85, wn: 2.0, zeta: 0.02 },
          actionId: null
        },
        {
          q: 'How does adding one viscous damper save a bridge even when wind stays locked on resonance?',
          a: 'At r = 1, peak magnification equals 1 / (2ζ). Raising damping ζ from 0.10 to 0.45 slashes peak sway from a dangerous 5.0× down to a calm 1.11×.',
          tryLabel: 'Deploy ζ = 0.45 damper right on resonance',
          setParams: { wDrive: 2.0, wn: 2.0, zeta: 0.45 },
          actionId: null
        },
        {
          q: 'Why does a washing machine rattle wildly while speeding up, then turn eerily smooth at full spin?',
          a: 'While ramping up, drum speed crosses r = 1 resonance! Once full spin climbs well past √2·ωₙ, inertia can no longer follow the rapid shaking and vibration isolation takes over.',
          tryLabel: 'Spin past resonance to isolation (ω = 3.8)',
          setParams: { wDrive: 3.8, wn: 2.0, zeta: 0.06 },
          actionId: null
        }
      ]
    },

    bezier: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'How do aircraft designers sculpt a silky curved wing or sports-car roofline using only four movable handles?',
      zeroSummary: 'Rather than typing messy high-degree equations, designers place two anchor endpoints and two floating magnet handles that tug the curve smoothly toward them. Behind the scenes, simple straight-line midpoints slide along connecting strings to trace a flawless, kink-free path.',
      proSummary: 'A cubic Bézier curve B(t) = Σ Bᵢ,₃(t)Pᵢ blends four control points through nonnegative Bernstein polynomials summing to 1, evaluated stably via De Casteljau recursive linear interpolation. Its convex-hull guarantee, endpoint tangency B′(0) = 3(P₁ − P₀), and smooth curvature drive CAD NURBS airfoils, CNC toolpaths, typography fonts, and CSS easing.',
      realCases: [
        {
          tag: 'Aerospace CAD',
          title: 'Parametric airfoil & fuselage lofting',
          place: 'Aircraft wind-tunnel & CAD suites',
          detail: 'Sculpts sleek wing upper camber surfaces with continuous curvature so boundary-layer airflow stays attached smoothly without drag spikes.'
        },
        {
          tag: 'Manufacturing',
          title: '5-axis CNC spline milling paths',
          place: 'Turbine blade & mold machining',
          detail: 'Converts cubic Bézier and NURBS splines into silky tool trajectories free of sudden acceleration jerks that scar finished metal.'
        },
        {
          tag: 'Typography & UI',
          title: 'Vector font outlines & motion curves',
          place: 'Every digital screen & browser',
          detail: 'Renders crisp letters like Geist at any zoom scale and drives natural cubic-bezier() acceleration curves across modern interfaces.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Cambered wing airfoil',
          caption: 'Lifting front handle P₁ high while easing P₂ down sculpts an aerodynamic wing arch traced live by De Casteljau lines.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · Midpoint blend freeze (t = 0.50)',
          caption: 'Freeze at t = 0.50 to see three straight segments cut recursively into two, then one exact tangent touching the curve.'
        },
        {
          storyIdx: 2,
          durationMs: 5200,
          badge: 'Scene 3 · Smooth S-curve robot path',
          caption: 'Pulling handles to opposite heights creates a graceful inflection S-curve with zero sharp corners.'
        }
      ],
      mission: {
        title: 'Sculpt a high-contrast S-curve spline',
        goal: 'Separate control handles P₁ and P₂ vertically by at least 0.65 (pulling one handle down to ≤ 0.25) to sculpt a bold cambered wing or S-curve transition.',
        hint: 'Drag handle P₂ downward near 0.10 while keeping P₁ high near 0.90 — or click S-curve robot path.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does the curve pull toward middle handles P₁ and P₂ without actually touching them?',
          a: 'At t = 0.50, the Bernstein weights give P₁ and P₂ 37.5% pull each while anchors P₀ and P₃ still hold 12.5% each. The curve stays cleanly inside the convex hull like a stretched elastic band!',
          tryLabel: 'Freeze midpoint weights at t = 0.50',
          setParams: { t: 0.50, c1y: 1.0, c2y: 0.9, playing: false },
          actionId: null
        },
        {
          q: 'Why does the launching nose of the curve always aim straight at handle P₁?',
          a: 'Near t = 0, handles P₂ and P₃ have almost zero influence, so the initial velocity vector equals 3(P₁ − P₀). That lets CAD engineers join wing panels seamlessly with zero kink!',
          tryLabel: 'Inspect launching tangent near t = 0.06',
          setParams: { t: 0.06, c1y: 1.0, c2y: 0.1, playing: false },
          actionId: null
        },
        {
          q: 'How do robot motion planners weave an S-curve lane change without jerking the wheels?',
          a: 'Placing P₁ high and P₂ low switches curvature smoothly from curving downward to curving upward through a gentle zero-curvature inflection point.',
          tryLabel: 'Trace a smooth CNC S-curve bend',
          setParams: { t: 0.50, c1y: 0.95, c2y: 0.05, playing: true },
          actionId: null
        }
      ]
    },

    linprog: {
      level: 3,
      levelTag: 'Level 3 · Drones, AI & Systems',
      hookQuestion: 'When a cargo airline faces millions of ways to pack a jumbo jet, why does the maximum profit ALWAYS hide at a sharp corner?',
      zeroSummary: 'Weight and cabin-volume ceilings fence off a flat polygon of legal cargo mixes. Sliding a straight profit ruler uphill across that fenced yard always hits its final legal point right on a crisp corner vertex — never stranded inside the middle.',
      proSummary: 'By the Fundamental Theorem of Linear Programming, maximizing a linear objective cᵀx over a bounded convex polytope Ax ≤ b attains its global optimum at an extreme vertex. Dantzig Simplex and interior-point solvers route global air-freight payloads, airline crew schedules, power-grid dispatch, and factory supply chains.',
      realCases: [
        {
          tag: 'Air Freight',
          title: 'Widebody cargo weight & volume packing',
          place: 'Global freight airlines',
          detail: 'Balances dense pallets against bulky containers under strict takeoff weight and fuselage volume budgets to maximize revenue per flight.'
        },
        {
          tag: 'Energy Grids',
          title: 'Economic power-plant dispatch',
          place: 'National electricity grids',
          detail: 'Solves large-scale linear programs every 5 minutes to meet city megawatt demand at lowest fuel cost within transmission-line limits.'
        },
        {
          tag: 'Logistics',
          title: 'Airline fleet & crew scheduling',
          place: 'Major hub-and-spoke carriers',
          detail: 'Optimizes thousands of flight legs, fuel stops, and legal pilot rest windows simultaneously to save hundreds of millions per year.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Mixed-cargo corner optimum',
          caption: 'The sliding dashed profit line touches its highest feasible value right where weight and volume walls intersect.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Tight takeoff weight limit',
          caption: 'Shrinking max weight shifts the red wall inward, sliding the optimal corner and shrinking maximum payload profit.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Pure high-value corner jump',
          caption: 'Raise container profit p_y steeply and the objective line tilts flat, snapping the best plan abruptly to 100% containers!'
        }
      ],
      mission: {
        title: 'Snap the optimal vertex to pure containers',
        goal: 'Tilt the profit objective by raising container value p_y (or lowering pallet value p_x) until the optimal corner jumps to 100% containers (optX = 0, optY > 0).',
        hint: 'Click High-value containers, or slide Container profit p_y up near 9.0 while keeping Pallet profit p_x low near 2.0.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why can the highest profit NEVER hide safely in the middle of the shaded feasible yard?',
          a: 'From any interior point, you still have spare weight and cabin volume to load one more profitable crate! Profit only stops climbing once you slam flush against the boundary walls and slide into a corner.',
          tryLabel: 'Inspect the mixed-cargo intersection corner',
          setParams: { maxW: 44, maxV: 40, px: 5.0, py: 4.0 },
          actionId: null
        },
        {
          q: 'Why does changing container price slightly do nothing for a while, then suddenly flip the whole cargo plan?',
          a: 'Until the profit line slope tilts past a constraint wall slope, the same corner stays optimal! Crossing that critical slope ratio causes the Simplex optimum to jump abruptly to a neighbor vertex.',
          tryLabel: 'Tilt profit line to trigger a corner jump',
          setParams: { maxW: 44, maxV: 40, px: 2.0, py: 9.5 },
          actionId: null
        },
        {
          q: 'What happens when a tight takeoff weight limit makes extra cabin volume completely redundant?',
          a: 'When maxW drops to 24 while volume stays huge at 56, the weight wall sits entirely below the volume wall — extra cabin space has zero marginal value ("zero shadow price").',
          tryLabel: 'Make cabin volume redundant (maxW = 24)',
          setParams: { maxW: 24, maxV: 56, px: 5.0, py: 4.0 },
          actionId: null
        }
      ]
    },

    montecarlo: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How can throwing thousands of blind random darts measure the exact value of π and certify a rocket landing?',
      zeroSummary: 'When a shape or real-world wind gust is too messy for neat textbook formulas, engineers let a computer run thousands of random trials and simply count how many hit the target. Early guesses bounce wildly with luck, yet by the Law of Large Numbers the running ratio locks smoothly onto the exact answer.',
      proSummary: 'Monte Carlo integration estimates intractable expectations via independent random draws with standard error decaying as O(1/√N) regardless of state-space dimension. Aerospace flight dynamics runs tens of thousands of Monte Carlo atmospheric re-entry and booster touchdown dispersion trajectories before every launch.',
      realCases: [
        {
          tag: 'Spaceflight',
          title: 'Booster drone-ship landing dispersion',
          place: 'Reusable orbital rockets',
          detail: 'Runs 10,000+ randomized wind, sensor-noise, and engine-thrust landing simulations to certify >99% touchdown odds inside the circular barge deck.'
        },
        {
          tag: 'Rendering & VFX',
          title: 'Monte Carlo ray-traced global lighting',
          place: 'Pixar films & photoreal GPUs',
          detail: 'Shoots millions of random light rays bouncing around virtual rooms to evaluate multi-bounce radiance integrals impossible to solve by hand.'
        },
        {
          tag: 'Nuclear & Finance',
          title: 'Neutron shielding & portfolio stress tests',
          place: 'Reactor physics & risk engineering',
          detail: 'Simulates random particle collisions inside reactor walls and correlated market shocks across thousands of uncertain future timelines.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Estimating π by uniform drops',
          caption: 'Pour random darts into the inscribed circle and watch 4 × (hits / drops) converge smoothly onto 3.14159.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Tight booster guidance',
          caption: 'Tighten dispersion spread down to 0.40 and green rocket touchdowns cluster safely inside the circular pad.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · High crosswind splash risk',
          caption: 'Under heavy crosswinds (spread 1.05) and a narrow barge (padR 0.55), coral misses surge outside the landing zone.'
        }
      ],
      mission: {
        title: 'Certify 90%+ booster pad landing rate',
        goal: 'Keep the landing pad realistic (padR ≤ 0.90), tighten guidance spread to ≤ 0.35, and log at least 200 landings with ≥ 90% touching down on the pad.',
        hint: 'Slide Guidance spread down to 0.35 or less, click Clear drops, then click Drop +200 landings.'
      },
      rabbitHoles: [
        {
          q: 'Wait... how can purely random uniform drops calculate an exact constant like π = 3.14159…?',
          a: 'A circle of radius 1 has area π while its enclosing 2×2 square has area 4. The exact odds a uniform dart lands inside the circle equal π/4, so 4 × (hits / drops) converges directly onto π!',
          tryLabel: 'Stream +200 uniform π-estimation drops',
          setParams: { spread: 1.0, padR: 1.0, playing: true },
          actionId: 'dropDarts'
        },
        {
          q: 'Why does cutting Monte Carlo error in HALF require FOUR times as many drops?',
          a: 'Random averaging noise shrinks as 1/√N, not 1/N! That square root means winning one extra decimal digit of π accuracy demands 100× more simulated drops.',
          tryLabel: 'Clear drops and watch noisy early convergence',
          setParams: { spread: 0.65, padR: 0.85, playing: true },
          actionId: 'clearDarts'
        },
        {
          q: 'How dramatically does cutting wind dispersion spread from 0.90 down to 0.30 improve booster recovery?',
          a: 'Pad hit odds depend exponentially on (padR / spread)². Cutting guidance spread to 0.30 pulls nearly every rocket touchdown safely inside the circular barge deck!',
          tryLabel: 'Test tight 0.30 precision guidance +200 drops',
          setParams: { spread: 0.30, padR: 0.85, playing: true },
          actionId: 'dropDarts'
        }
      ]
    }
  };

  Object.keys(EXTRA_BY_ID).forEach(function (id) {
    C.BY_ID[id] = EXTRA_BY_ID[id];
  });

  /* ---------- Pure Helpers for New Mission Evaluators ---------- */
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function num(val, fallback) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
    if (val == null) return fallback;
    const cleaned = String(val).replace(/\u2212/g, '-').replace(/,/g, '').trim();
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : fallback;
  }

  function evalMarkovFallback(pDown, pRec, steps) {
    const d = clamp(pDown, 0.01, 0.95);
    const r = clamp(pRec, 0.01, 0.95);
    let s0 = 1, s1 = 0, s2 = 0;
    const n = Math.max(0, Math.round(steps));
    for (let i = 0; i < n; i++) {
      const n0 = s0 * (1 - d) + s1 * r;
      const n1 = s0 * d + s1 * Math.max(0, 1 - r - d * 0.5) + s2 * r;
      const n2 = s1 * (d * 0.5) + s2 * (1 - r);
      const tot = n0 + n1 + n2 || 1;
      s0 = n0 / tot; s1 = n1 / tot; s2 = n2 / tot;
    }
    return { pNom: s0 * 100, pSafe: s2 * 100 };
  }

  function evalLinprogFallback(maxW, maxV, px, py) {
    const candidates = [
      [0, 0],
      [Math.min(maxW / 2, maxV / 3), 0],
      [0, Math.min(maxW / 3, maxV / 2)]
    ];
    const det = 2 * 2 - 3 * 3;
    const ix = (maxW * 2 - 3 * maxV) / det;
    const iy = (2 * maxV - maxW * 3) / det;
    if (ix >= 0 && iy >= 0) candidates.push([ix, iy]);
    let best = { x: 0, y: 0, z: -Infinity };
    for (let i = 0; i < candidates.length; i++) {
      const cx = candidates[i][0];
      const cy = candidates[i][1];
      if (2 * cx + 3 * cy <= maxW + 1e-6 && 3 * cx + 2 * cy <= maxV + 1e-6) {
        const z = px * cx + py * cy;
        if (z > best.z) best = { x: cx, y: cy, z };
      }
    }
    return best;
  }

  const baseEvaluateMission = typeof C.evaluateMission === 'function' ? C.evaluateMission : null;

  C.evaluateMission = function evaluateMissionAll24(labId, params, computed, anim) {
    const p = params || {};
    const c = computed || {};
    const a = anim || {};

    if (labId === 'cross') {
      const rLen = num(p.rLen, 0.6);
      const fMag = num(p.fMag, 60);
      const deg = num(p.deg, 55);
      const tauCalc = rLen * fMag * Math.sin((deg * Math.PI) / 180);
      const tau = num(c.tau, tauCalc);
      const angErr = Math.abs(deg - 90);
      const angOk = angErr <= 4.5;
      const tauOk = tau >= 35.5;
      const angScore = clamp(1 - angErr / 75, 0, 1);
      const tauScore = clamp(tau / 36, 0, 1);
      const solved = angOk && tauOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Peak 90° leverage delivers ${tau.toFixed(1)} N·m of bolt torque!`, solved: true };
      }
      if (angOk && !tauOk) {
        return { pct: Math.round(55 + tauScore * 40), status: `90° angle locked · boost lever r or force F to ≥ 36 N·m (now ${tau.toFixed(1)} N·m)`, solved: false };
      }
      return {
        pct: Math.round(angScore * 55 + tauScore * 35),
        status: `Angle ${Math.round(deg)}° (target 90°) · Torque ${tau.toFixed(1)} N·m (target ≥ 36 N·m)`,
        solved: false
      };
    }

    if (labId === 'complex') {
      const r1 = num(p.r1, 1.2);
      const a1 = num(p.a1, 35);
      const r2 = num(p.r2, 1.3);
      const a2 = num(p.a2, 55);
      const rProd = num(c.rProd, r1 * r2);
      const rawAng = num(c.aProd, (a1 + a2) % 360);
      const normAng = ((rawAng % 360) + 360) % 360;
      const angDiff = Math.abs(normAng - 180);
      const angOk = angDiff <= 8.5;
      const rOk = rProd >= 1.98;
      const angScore = clamp(1 - angDiff / 180, 0, 1);
      const rScore = clamp((rProd - 0.5) / 1.5, 0, 1);
      const solved = angOk && rOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Radar beam locked at ${Math.round(normAng)}° with ${rProd.toFixed(2)}× gain!`, solved: true };
      }
      if (angOk && !rOk) {
        return { pct: Math.round(58 + rScore * 38), status: `180° phase locked · raise r₁ or r₂ so gain ≥ 2.00× (now ${rProd.toFixed(2)}×)`, solved: false };
      }
      return {
        pct: Math.round(angScore * 55 + rScore * 38),
        status: `Beam angle ${Math.round(normAng)}° (target 180°) · Gain ${rProd.toFixed(2)}× (target ≥ 2.00×)`,
        solved: false
      };
    }

    if (labId === 'bayes') {
      const prev = num(p.prev, 5);
      const sens = num(p.sens, 95);
      const fpr = num(p.fpr, 10);
      const tp = (prev / 100) * (sens / 100);
      const fp = ((100 - prev) / 100) * (fpr / 100);
      const postCalc = (tp + fp) > 0 ? (tp / (tp + fp)) * 100 : 0;
      const post = num(c.post, postCalc);
      const rareOk = prev <= 8.5;
      const postOk = post >= 80.0;
      const postScore = clamp(post / 80, 0, 1);
      const solved = rareOk && postOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Alarm trust hits ${post.toFixed(1)}% on a rare ${Math.round(prev)}% fault!`, solved: true };
      }
      if (!rareOk) {
        return { pct: Math.round(postScore * 45), status: `Fault too common (prevalence ${Math.round(prev)}% > 8%) · keep it rare and cut FPR!`, solved: false };
      }
      return {
        pct: Math.round(12 + postScore * 82),
        status: `P(Fault | Alarm) = ${post.toFixed(1)}% (target ≥ 80%) · cut False Alarm Rate (FPR now ${Math.round(fpr)}%)`,
        solved: false
      };
    }

    if (labId === 'markov') {
      const pDown = num(p.pDown, 0.25);
      const pRec = num(p.pRec, 0.50);
      const steps = Math.round(num(p.steps, 0));
      const fb = evalMarkovFallback(pDown, pRec, steps);
      const pNom = num(c.pNom, fb.pNom);
      const pSafe = num(c.pSafe, fb.pSafe);
      const stepOk = steps >= 10;
      const nomOk = pNom >= 80.0;
      const safeOk = pSafe <= 5.5;
      const stepScore = clamp(steps / 10, 0, 1);
      const nomScore = clamp((pNom - 40) / 40, 0, 1);
      const solved = stepOk && nomOk && safeOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · CubeSat equilibrium certified at ${pNom.toFixed(1)}% Nominal (${pSafe.toFixed(1)}% Safe)!`, solved: true };
      }
      if (!stepOk) {
        return { pct: Math.round(stepScore * 45 + nomScore * 30), status: `Orbit step ${steps}/10 · tune pDown/pRec and click Jump to equilibrium`, solved: false };
      }
      return {
        pct: Math.round(35 + nomScore * 58),
        status: `Equilibrium Nominal ${pNom.toFixed(1)}% (target ≥ 80%) · Safe Mode ${pSafe.toFixed(1)}% (≤ 5%)`,
        solved: false
      };
    }

    if (labId === 'svd') {
      const rank = Math.round(num(p.rank, 2));
      const noise = num(p.noise, 0);
      const energy = num(c.energy, clamp(55 + rank * 6 - noise * 0.25, 30, 100));
      const saved = num(c.saved, clamp((1 - (rank * 33) / 256) * 100, 0, 95));
      const noiseOk = noise >= 20;
      const rankOk = rank >= 2 && rank <= 4;
      const noiseScore = clamp(noise / 20, 0, 1);
      const rankScore = rankOk ? 1 : clamp(1 - Math.min(Math.abs(rank - 2), Math.abs(rank - 4)) / 4, 0, 1);
      const solved = noiseOk && rankOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Rank-${rank} SVD denoises ${Math.round(noise)}% static (${energy.toFixed(0)}% energy, ${saved.toFixed(0)}% saved)!`, solved: true };
      }
      if (!noiseOk) {
        return { pct: Math.round(noiseScore * 45 + rankScore * 30), status: `Step 1: Inject deep-space static Noise ≥ 20% (now ${Math.round(noise)}%)`, solved: false };
      }
      return {
        pct: Math.round(50 + rankScore * 44),
        status: `Noise ${Math.round(noise)}% active · keep SVD Rank k between 2 and 4 (now k = ${rank})`,
        solved: false
      };
    }

    if (labId === 'conv') {
      const shift = num(p.shift, -0.6);
      const width = num(p.width, 0.65);
      const widthOk = width >= 1.15;
      const shiftOk = Math.abs(shift) <= 1.1;
      const widthScore = clamp((width - 0.25) / (1.15 - 0.25), 0, 1);
      const shiftScore = clamp(1 - Math.max(0, Math.abs(shift) - 1.1) / 2.0, 0, 1);
      const solved = widthOk && shiftOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Wide kernel (w = ${width.toFixed(2)}) erases IMU vibration spikes cleanly!`, solved: true };
      }
      if (!widthOk) {
        return { pct: Math.round(widthScore * 68 + shiftScore * 20), status: `Widen filter kernel to ≥ 1.15 (now ${width.toFixed(2)}) to smooth rotor spikes`, solved: false };
      }
      return {
        pct: Math.round(68 + shiftScore * 28),
        status: `Smooth kernel ready · sweep or drag shift t into center pulse (−1.0..+1.0, now ${shift.toFixed(2)})`,
        solved: false
      };
    }

    if (labId === 'vectorfield') {
      const src = num(p.src, 0.8);
      const swirl = num(p.swirl, 1.2);
      const divVal = num(c.divVal, 2 * src);
      const curlVal = num(c.curlVal, 2 * swirl);
      const divOk = Math.abs(src) <= 0.12;
      const curlOk = Math.abs(swirl) >= 1.15;
      const divScore = clamp(1 - Math.abs(src) / 1.5, 0, 1);
      const curlScore = clamp(Math.abs(swirl) / 1.2, 0, 1);
      const solved = divOk && curlOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Pure vortex locked (div = ${divVal.toFixed(2)}, curl = ${curlVal.toFixed(2)})!`, solved: true };
      }
      if (divOk && !curlOk) {
        return { pct: Math.round(52 + curlScore * 44), status: `Divergence zeroed · boost Swirl to ±1.2 or higher (now ${swirl.toFixed(1)})`, solved: false };
      }
      return {
        pct: Math.round(divScore * 55 + curlScore * 38),
        status: `Drive Source src → 0.0 (now ${src.toFixed(1)}) while keeping |Swirl| ≥ 1.2 (now ${swirl.toFixed(1)})`,
        solved: false
      };
    }

    if (labId === 'bode') {
      const scale = p.scale || 'log';
      const freq = num(p.freq, 500);
      const cutoff = Math.max(10, num(p.cutoff, 250));
      const ratioCalc = freq / cutoff;
      const gainCalc = -10 * Math.log10(1 + ratioCalc * ratioCalc);
      const gainDb = num(c.gainDb, gainCalc);
      const isLog = scale === 'log';
      const dbErr = Math.abs(gainDb - (-3.01));
      const dbOk = dbErr <= 0.55;
      const dbScore = clamp(1 - dbErr / 14, 0, 1);
      const solved = isLog && dbOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Locked onto −3 dB half-power cutoff (${gainDb.toFixed(1)} dB at ${Math.round(freq)} Hz)!`, solved: true };
      }
      if (!isLog) {
        return { pct: Math.round(dbScore * 45), status: 'Step 1: Switch Frequency axis back to Logarithmic (Bode)', solved: false };
      }
      return {
        pct: Math.round(12 + dbScore * 84),
        status: `Gain ${gainDb.toFixed(1)} dB (target −3.0 dB at f = f_c = ${Math.round(cutoff)} Hz)`,
        solved: false
      };
    }

    if (labId === 'resonance') {
      const wDrive = num(p.wDrive, 1.65);
      const wn = Math.max(0.2, num(p.wn, 2.0));
      const zeta = Math.max(0.01, num(p.zeta, 0.10));
      const rCalc = wDrive / wn;
      const ampCalc = 1 / Math.sqrt(Math.pow(1 - rCalc * rCalc, 2) + Math.pow(2 * zeta * rCalc, 2));
      const ratioR = num(c.ratioR, rCalc);
      const ampGain = num(c.ampGain, ampCalc);
      const rErr = Math.abs(ratioR - 1.0);
      const rOk = rErr <= 0.065;
      const ampOk = ampGain >= 4.45;
      const rScore = clamp(1 - rErr / 0.5, 0, 1);
      const ampScore = clamp((ampGain - 1.0) / 3.5, 0, 1);
      const solved = rOk && ampOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Resonance peak triggered (${ampGain.toFixed(2)}× gain at r = ${ratioR.toFixed(2)})!`, solved: true };
      }
      if (rOk && !ampOk) {
        return { pct: Math.round(55 + ampScore * 40), status: `On natural frequency (r = ${ratioR.toFixed(2)}) · lower damping ζ so gain ≥ 4.5× (now ${ampGain.toFixed(2)}×)`, solved: false };
      }
      return {
        pct: Math.round(rScore * 52 + ampScore * 42),
        status: `Ratio r = ${ratioR.toFixed(2)} (target 1.00) · Gain ${ampGain.toFixed(2)}× (target ≥ 4.5×)`,
        solved: false
      };
    }

    if (labId === 'bezier') {
      const c1y = num(p.c1y, 0.85);
      const c2y = num(p.c2y, 0.55);
      const span = Math.abs(c1y - c2y);
      const lowHandle = Math.min(c1y, c2y);
      const spanOk = span >= 0.64;
      const lowOk = lowHandle <= 0.26;
      const spanScore = clamp(span / 0.65, 0, 1);
      const lowScore = clamp((0.65 - lowHandle) / (0.65 - 0.25), 0, 1);
      const solved = spanOk && lowOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · High-contrast spline sculpted (handle spread ${span.toFixed(2)})!`, solved: true };
      }
      return {
        pct: Math.round(spanScore * 55 + lowScore * 40),
        status: `Handle height spread ${span.toFixed(2)} (target ≥ 0.65) · pull one handle down ≤ 0.25 (now ${lowHandle.toFixed(2)})`,
        solved: false
      };
    }

    if (labId === 'linprog') {
      const maxW = num(p.maxW, 44);
      const maxV = num(p.maxV, 40);
      const px = num(p.px, 5.0);
      const py = num(p.py, 4.0);
      const fb = evalLinprogFallback(maxW, maxV, px, py);
      const optX = num(c.optX, fb.x);
      const optY = num(c.optY, fb.y);
      const maxProfit = num(c.maxProfit, fb.z);
      const ratio = py / Math.max(0.1, px);
      const pureY = optX <= 0.15 && optY >= 1.0;
      const tiltScore = clamp((ratio - 0.8) / 1.4, 0, 1);
      const solved = pureY;

      if (solved) {
        return { pct: 100, status: `Mission solved · Optimum snapped to pure containers (0, ${optY.toFixed(1)}) for $${maxProfit.toFixed(0)}k!`, solved: true };
      }
      return {
        pct: Math.round(10 + tiltScore * 82),
        status: `Current optimum (${optX.toFixed(1)} pallets, ${optY.toFixed(1)} containers) · raise p_y or lower p_x to hit optX = 0`,
        solved: false
      };
    }

    if (labId === 'montecarlo') {
      const spread = num(p.spread, 0.65);
      const padR = num(p.padR, 0.85);
      const animDrops = Array.isArray(a.mcDrops) ? a.mcDrops.length : (Array.isArray(a.drops) ? a.drops.length : 0);
      const nDrops = Math.round(num(c.nDrops, animDrops));
      const fallbackHitPct = (1 - Math.exp(-(padR * padR) / (2 * Math.max(0.04, spread * spread)))) * 100;
      const hitPct = num(c.hitPct, nDrops > 0 ? fallbackHitPct : 0);

      const padOk = padR <= 0.92;
      const spreadOk = spread <= 0.36;
      const dropsOk = nDrops >= 200;
      const hitOk = hitPct >= 90.0;

      const spreadScore = clamp((0.85 - spread) / (0.85 - 0.35), 0, 1);
      const dropScore = clamp(nDrops / 200, 0, 1);
      const hitScore = clamp((hitPct - 45) / 45, 0, 1);
      const solved = padOk && spreadOk && dropsOk && hitOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · ${hitPct.toFixed(1)}% booster touchdown rate certified over ${nDrops} drops!`, solved: true };
      }
      if (!padOk) {
        return { pct: Math.round(spreadScore * 35), status: `Pad radius too wide (${padR.toFixed(2)} > 0.90) · tighten Guidance spread ≤ 0.35 instead`, solved: false };
      }
      if (!spreadOk) {
        return { pct: Math.round(spreadScore * 55 + dropScore * 20), status: `Tighten Guidance spread ≤ 0.35 (now ${spread.toFixed(2)}) then drop +200 landings`, solved: false };
      }
      if (!dropsOk) {
        return { pct: Math.round(50 + dropScore * 45), status: `Precision spread ready · log 200+ drops (now ${nDrops}/200, hit ${hitPct.toFixed(1)}%)`, solved: false };
      }
      return {
        pct: Math.round(55 + hitScore * 40),
        status: `Hit rate ${hitPct.toFixed(1)}% (target ≥ 90%) · click Clear drops then Drop +200 landings`,
        solved: false
      };
    }

    if (baseEvaluateMission) {
      return baseEvaluateMission(labId, params, computed, anim);
    }
    return { pct: 0, status: 'Explore the live controls above', solved: false };
  };

  window.MathCuriosityDataExtra = {
    IDS: Object.keys(EXTRA_BY_ID),
    ZERO_ORDER: NEW_ZERO_ORDER.slice(),
    BY_ID: EXTRA_BY_ID
  };
})();
