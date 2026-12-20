/* ============================================================================
 * kapushenoy.com/math — Zero to Mastery Curiosity Dataset & Live Mission Engine
 * Exports window.MathCuriosityData:
 *   - LEVELS: difficulty filter pills (all / zero / mid / pro)
 *   - ZERO_ORDER: recommended beginner to mastery progression across all 12 labs
 *   - BY_ID: curiosity hooks, zero/pro summaries, 3 real-world cases, 3 cinema
 *            story beats, 1 live engineering mission, and 3 interactive rabbit
 *            holes per lab (100% synced with math-data.js & math-engine.js)
 *   - evaluateMission(labId, params, computed, anim): pure live mission evaluator
 * ============================================================================ */

window.MathCuriosityData = (function () {
  'use strict';

  const LEVELS = [
    { id: 'all',  label: 'All 12 real world labs' },
    { id: 'zero', label: 'Start from Zero (Level 1)' },
    { id: 'mid',  label: 'Forces & Waves (Level 2)' },
    { id: 'pro',  label: 'Drones, AI & QC (Level 3)' }
  ];

  const ZERO_ORDER = [
    'deriv', 'integral', 'dot', 'eigen',
    'ode', 'euler', 'taylor', 'matrix',
    'fourier', 'laplace', 'gradient', 'gaussian'
  ];

  const BY_ID = {
    deriv: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'How can a speedometer read your exact speed inside a single frozen millisecond?',
      zeroSummary: 'If you freeze a car in a photograph, it moved zero meters in zero seconds, so ordinary division breaks down. Instead, we measure distance across a tiny time window and squeeze that gap until average speed locks onto exact instant speed.',
      proSummary: 'The derivative extracts the instantaneous tangent operator df/dt = lim(Δt→0) [f(t+Δt) − f(t)]/Δt from any smooth trajectory. Control engineers rely on it for velocity state estimation, PID derivative braking, and structural strain rate telemetry.',
      realCases: [
        {
          tag: 'Traffic Radar',
          title: 'Police Doppler speed gun',
          place: 'Highway patrol',
          detail: 'Measures frequency shift between reflected microwave pulses milliseconds apart to compute instant vehicle velocity rather than coarse trip average.'
        },
        {
          tag: 'Aviation',
          title: 'Vertical climb rate indicator',
          place: 'Cockpit avionics',
          detail: 'Differentiates static outside air pressure with respect to time (dh/dt) so pilots see exact climb or descent rates in feet per minute.'
        },
        {
          tag: 'Crash Safety',
          title: 'Airbag deceleration trigger',
          place: 'Automotive safety ECU',
          detail: 'Samples accelerometer data thousands of times per second and deploys airbags only when the velocity derivative crosses an impact threshold.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Wide timing gates',
          caption: 'With gates 1.4 s apart, the dashed line only measures coarse average speed across the gap.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Shrink the gap',
          caption: 'Squeeze Δt down to 0.02 s and the line snaps tangent to the curve, matching the exact speedometer.'
        },
        {
          storyIdx: 2,
          durationMs: 5200,
          badge: 'Scene 3 · Reversing backward',
          caption: 'Whenever the distance curve slopes downhill, the derivative turns negative and the car drives in reverse.'
        }
      ],
      mission: {
        title: 'Freeze the shuttle at the hilltop',
        goal: 'Switch Trip profile to Shuttle back & forth, shrink timing gap Δt to 0.06 s or less, and place time t right on the crest where speed hits 0.0 m/s.',
        hint: 'Pick Shuttle back & forth, click Animate Δt → 0, then drag the blue pin t onto the peak near t = 1.37 s.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why is average speed misleading even across a short 1.4 second window?',
          a: 'While a car accelerates, it moves slowly at the start of the gap and much faster at the end. Dividing total distance by 1.4 s blends slow and fast together, overstating your true speed at the start gate.',
          tryLabel: 'Compare wide 1.4 s gap vs true speed',
          setParams: { fn: 'quad', x: 0.8, h: 1.4 },
          actionId: null
        },
        {
          q: 'What happens when a vehicle cruises gently and then surges forward?',
          a: 'On the Cruise & surge trip, the distance curve briefly flattens around t = 2.0 s before bending sharply upward. Watch the tangent slope settle to a steady minimum cruise speed and then climb again.',
          tryLabel: 'Inspect the Cruise & surge inflection',
          setParams: { fn: 'cubic', x: 2.0, h: 0.02 },
          actionId: null
        },
        {
          q: 'How can speed turn negative if time never runs backward?',
          a: 'Time always advances to the right, while negative speed simply means your milepost position is shrinking. On the shuttle track, every downhill section of the curve corresponds to reverse motion.',
          tryLabel: 'Watch negative reverse velocity live',
          setParams: { fn: 'sin', x: 2.4, h: 0.02 },
          actionId: null
        }
      ]
    },

    integral: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'How does an airliner know exact liters inside its wing tank when pump flow constantly shifts?',
      zeroSummary: 'When a fuel valve opens and closes smoothly, multiplying one fixed rate by total time gives the wrong answer. Instead, we chop time into dozens of thin slivers, add the tiny puddles from each sliver, and watch staircase error vanish.',
      proSummary: 'The definite Riemann integral accumulates continuously varying flux across an interval as Δt → 0, yielding exact signed net change via the Fundamental Theorem of Calculus. It powers inertial dead reckoning, wing pressure lift integration, and EV battery coulomb counting.',
      realCases: [
        {
          tag: 'Aerospace',
          title: 'Wing tank fuel totalizer',
          place: 'Airbus & Boeing fuel systems',
          detail: 'Integrates turbine flowmeter readings hundreds of times per second to track exact kilograms of Jet A remaining across climbs and burns.'
        },
        {
          tag: 'Electric Vehicles',
          title: 'Battery charge coulomb counter',
          place: 'EV battery management',
          detail: 'Integrates pack current I(t) over time, adding amp hours during regenerative braking and subtracting under acceleration for accurate range estimates.'
        },
        {
          tag: 'Aerodynamics',
          title: 'Airfoil pressure to total lift',
          place: 'Wind tunnel testing',
          detail: 'Sums pressure taps spaced along upper and lower wing surfaces to calculate the exact total upward lift supporting the aircraft.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Coarse 4 slice gauge',
          caption: 'Sampling flow once per second creates blocky stairsteps that overshoot curves and skew the gauge.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Smooth 60 slice sensor',
          caption: 'Chopping the same four seconds into 60 thin slices wipes out the stairstep gap to under 0.1% error.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Negative flow drains',
          caption: 'When flow drops below zero, coral slices subtract liters straight back out of the wing tank.'
        }
      ],
      mission: {
        title: 'Meter an exact 2.0 L high resolution fill',
        goal: 'Drag start pin a or stop pin b until NET FUEL sits at 2.0 L (±0.25 L), and raise sensor slices N to at least 40 for precision metering.',
        hint: 'Drag stop pin b leftward until NET FUEL reads near 2.00 L (around b = 0.9 s on the default pump), then slide Time slices N to 40+ or click Animate N → 70.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why do Midpoint rectangles beat Left rectangles so easily?',
          a: 'Left slices stick out above falling curves and lag below rising curves. Sampling the middle of each bar balances slight overshoot on one side against undershoot on the other.',
          tryLabel: 'Compare coarse Left bars at N = 6',
          setParams: { rule: 'left', a: 0.0, b: 4.0, n: 6 },
          actionId: null
        },
        {
          q: 'Why do engineers often pick Trapezoid slices over flat bars?',
          a: 'A trapezoid connects neighboring sensor samples with a slanted roof instead of a flat step, hugging smooth curves tightly with far fewer sensor points.',
          tryLabel: 'Switch to Trapezoid slices at N = 8',
          setParams: { rule: 'trap', a: 0.0, b: 4.0, n: 8 },
          actionId: null
        },
        {
          q: 'What happens when a pump reverses flow mid cycle?',
          a: 'Whenever the flow curve dips below zero, liquid leaves the tank instead of entering. Signed integration subtracts those coral regions automatically to give true remaining fuel.',
          tryLabel: 'Cycle flow profile and inspect slices',
          setParams: { rule: 'mid', a: 0.0, b: 4.2, n: 40 },
          actionId: 'cycleFn'
        }
      ]
    },

    dot: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'Why can you pull a heavy crate with all your strength and still move it zero inches?',
      zeroSummary: 'Raw muscle alone does not move a cargo crate along rails; only the part of your pull pointing along the track actually helps. The dot product casts a shadow of your rope onto the track to separate useful forward effort from wasted sideways pull.',
      proSummary: 'The Euclidean inner product a·b = |a||b|cos(θ) = Σ aᵢbᵢ measures directional alignment and orthogonality without trigonometric overhead. Mechanical work W = F·d, GPU surface lighting, radar matched filters, and AI transformer attention heads compute trillions of dot products every second.',
      realCases: [
        {
          tag: 'Clean Energy',
          title: 'Solar farm sun angle wattage',
          place: 'Utility solar arrays',
          detail: 'Captured sunlight equals the dot product of sun rays and panel normal; tracking the sun toward 0° alignment maximizes daily megawatt output.'
        },
        {
          tag: 'Artificial Intelligence',
          title: 'Semantic search and AI embeddings',
          place: 'Modern LLM retrieval',
          detail: 'Encodes sentences as high dimensional vectors whose dot product ranks meaning similarity instantly across millions of documents.'
        },
        {
          tag: '3D Graphics',
          title: 'Real time surface shading',
          place: 'CAD & game GPUs',
          detail: 'Computes pixel brightness across millions of triangles by taking the dot product between each surface normal and incoming light vector.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5000,
          badge: 'Scene 1 · Angled 35° pull',
          caption: 'Pulling at 35° sends 82% of your rope tension forward along the rails while the rest grinds sideways.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · 90° dead lock',
          caption: 'Pull straight sideways at 90° and the forward shadow vanishes completely: zero mechanical work.'
        },
        {
          storyIdx: 2,
          durationMs: 5200,
          badge: 'Scene 3 · 145° braking drag',
          caption: 'Past 90°, the dot product flips negative because your tension now opposes motion like a brake.'
        }
      ],
      mission: {
        title: 'Prove zero work under heavy tension',
        goal: 'Crank rope tension |F| to at least 3.5 N while aiming angle θ right onto 90° (±2°) so the crate freezes with 0.00 J of useful work.',
        hint: 'Click Set 90° (Zero work) or drag the blue rope straight up, then slide Rope tension |F| to 3.5 N or higher.'
      },
      rabbitHoles: [
        {
          q: 'Wait... at what angle does 100% of my effort move the crate with zero waste?',
          a: 'At 0°, your rope lines up dead straight with the steel rails so cos(0°) = 1. Every single Newton goes into forward work and the coral sideways rail load disappears.',
          tryLabel: 'Pull straight along the rails at 0°',
          setParams: { fMag: 3.5, deg: 0 },
          actionId: null
        },
        {
          q: 'At what angle is exactly half of my rope tension moving the crate forward?',
          a: 'At 60°, cos(60°) = 0.50! Exactly half of your tension pushes forward along the track while 86.6% slams sideways into the rails.',
          tryLabel: 'Test the 60° half alignment angle',
          setParams: { fMag: 4.0, deg: 60 },
          actionId: null
        },
        {
          q: 'How do electric vehicles use negative dot product to recharge batteries?',
          a: 'Regenerative braking applies torque at 180° opposite wheel travel (cos = −1). Negative mechanical work pulls kinetic energy out of the chassis and stores it back in the battery.',
          tryLabel: 'Apply full 180° reverse braking',
          setParams: { fMag: 3.6, deg: 180 },
          actionId: null
        }
      ]
    },

    eigen: {
      level: 1,
      levelTag: 'Start Here · Zero Math',
      hookQuestion: 'Why does a skyscraper hide two natural dance shapes that earthquakes love to amplify?',
      zeroSummary: 'Shove a multi story building randomly and its floors wobble chaotically as they tug on each other. Yet every structure hides special shapes called eigenvectors where every floor sways in pure harmony, with each rhythm speed fixed by its eigenvalue.',
      proSummary: 'Solving the structural eigenproblem K·v = λ·M·v decouples tangled multi degree of freedom dynamics into orthogonal normal modes vibrating at ωᵢ = √λᵢ. Modal analysis governs skyscraper seismic retrofits, wing aeroelastic flutter clearance, jet turbine Campbell diagrams, and PCA.',
      realCases: [
        {
          tag: 'Skyscrapers',
          title: 'Tuned mass damper wind control',
          place: 'Taipei 101 · Taiwan',
          detail: 'A 660 metric ton golden steel pendulum tuned to the tower primary eigenmode swings out of phase to cut typhoon sway by 40%.'
        },
        {
          tag: 'Aerospace',
          title: 'Wing bending torsion flutter testing',
          place: 'Boeing & Airbus flight tests',
          detail: 'Flight test engineers track coupled wing eigenvalues across airspeed to ensure bending and twisting modes never merge into destructive flutter.'
        },
        {
          tag: 'Civil Bridges',
          title: 'Pedestrian lateral resonance retrofit',
          place: 'Millennium Bridge · London',
          detail: 'Synchronized walking steps excited a hidden 1 Hz sideways eigenmode on opening day, resolved by installing 89 tuned dampers.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Random push wobble',
          caption: 'Pulling only the top floor mixes both modes together, so restoring force K·u twists off u.'
        },
        {
          storyIdx: 1,
          durationMs: 5600,
          badge: 'Scene 2 · Mode 1 in phase sway',
          caption: 'In Eigenvector v₁, both floors sway left and right in smooth unison as K·v₁ locks dead onto v₁.'
        },
        {
          storyIdx: 2,
          durationMs: 5600,
          badge: 'Scene 3 · Mode 2 anti phase snap',
          caption: 'In Eigenvector v₂, floors snap in opposite directions, bending upper columns sharply at higher frequency.'
        }
      ],
      mission: {
        title: 'Earthquake retrofit above 0.42 Hz',
        goal: 'Suppose ground tremors threaten our default 0.33 Hz sway! Stiffen columns k₁ and k₂ to push fundamental frequency f₁ to 0.42 Hz or higher while locked in a pure mode.',
        hint: 'Slide ground stiffness k₁ and upper stiffness k₂ higher (or click Stiff frame) while keeping Mode 1 or Mode 2 active.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why do open soft ground floor garages fail first during earthquakes?',
          a: 'When ground columns have far lower stiffness k₁ than upper walls k₂, Eigenvector v₁ concentrates nearly all bending in the bottom columns while upper floors ride rigidly like a heavy block.',
          tryLabel: 'Simulate a soft ground floor frame',
          setParams: { k1: 5, k2: 20, mode: 'm1' },
          actionId: null
        },
        {
          q: 'What happens if wind pushes only the roof instead of matching a pure mode?',
          a: 'Pulling only Floor 2 excites a blend of Mode 1 and Mode 2 simultaneously. Because f₁ and f₂ tick at different tempos, energy sloshes back and forth in chaotic beating wobble.',
          tryLabel: 'Watch mixed mode chaotic wobble',
          setParams: { k1: 12, k2: 10, mode: 'mix' },
          actionId: null
        },
        {
          q: 'Can Mode 1 ever vibrate faster than Mode 2?',
          a: 'Never in a standard spring mass building! Anti phase snapping always bends upper columns far more steeply than gentle in phase sway, so λ₂ always stays strictly larger than λ₁.',
          tryLabel: 'Compare stiff frame Mode 2 frequency',
          setParams: { k1: 22, k2: 22, mode: 'm2' },
          actionId: null
        }
      ]
    },

    ode: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How does a car shock absorber soak up a speed bump in one clean drop with zero bounce?',
      zeroSummary: 'A steel coil spring cushions a pothole impact, while thick hydraulic oil inside the shock converts bounce motion into harmless warmth. Tuning spring force, oil drag, and vehicle weight hits one exact sweet spot where the cabin settles flat fastest without bobbing.',
      proSummary: 'The second order linear differential equation mx″ + cx′ + kx = 0 classifies all damped harmonic systems through damping ratio ζ = c/(2√mk). Suspensions, aircraft oleo landing gear, seismic isolators, and semi active magnetorheological elastomer dampers continuously optimize ζ.',
      realCases: [
        {
          tag: 'Automotive',
          title: 'Active electronic ride damping',
          place: 'Modern luxury & EV chassis',
          detail: 'Modulates shock valve resistance hundreds of times per second so ζ stays optimal whether driving alone or hauling five passengers and luggage.'
        },
        {
          tag: 'Aviation',
          title: 'Oleo pneumatic landing gear struts',
          place: 'Commercial airliners',
          detail: 'Forces hydraulic fluid through calibrated orifices on touchdown to dissipate huge sink energy without bouncing the jet back off the runway.'
        },
        {
          tag: 'Smart Materials',
          title: 'Semi active MRE vibration dampers',
          place: 'Aerospace & defense research',
          detail: 'Applies controlled magnetic fields to shift elastomer stiffness k and damping c live in milliseconds to suppress structural resonance.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Blown shock bounce',
          caption: 'With almost no hydraulic drag (c = 0.4), spring energy stays trapped and the cabin bobs for seconds.'
        },
        {
          storyIdx: 1,
          durationMs: 5600,
          badge: 'Scene 2 · Critical sweet spot',
          caption: 'At exactly ζ = 1.00, the shock swallows the speed bump and returns dead flat with zero bounce.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Over stiff sluggish ride',
          caption: 'Too much oil drag prevents bounce, yet leaves the wheel creeping slowly back before the next pothole.'
        }
      ],
      mission: {
        title: 'Retune shocks for a loaded vehicle',
        goal: 'Load chassis mass m up to 2.0 kg or heavier, then tune shock damping c until damping ratio ζ hits optimal critical comfort (0.94 to 1.06).',
        hint: 'Slide Vehicle corner mass m to 2.0+, then slide Shock damping c up (or click Optimal ζ = 1.0) until ζ reads 1.00.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does a car keep hopping forever when shock oil leaks out?',
          a: 'A coil spring only trades bounce height into speed and back again without removing energy. Setting damping c = 0 turns every bump into endless undamped oscillation.',
          tryLabel: 'Drain all shock oil (c = 0) and hit bump',
          setParams: { m: 1.2, c: 0.0, k: 16.0 },
          actionId: 'pluck'
        },
        {
          q: 'Why do loaded vans bounce more over speed bumps than empty ones?',
          a: 'Mass sits inside the denominator of ζ = c/(2√mk). Adding heavy cargo lowers ζ below 1.0, turning a crisp empty ride into an underdamped bouncy ride.',
          tryLabel: 'Load m = 3.2 cargo onto fixed shock',
          setParams: { m: 3.2, c: 6.0, k: 16.0 },
          actionId: 'pluck'
        },
        {
          q: 'Why do race cars pair ultra stiff springs k with heavy damping c?',
          a: 'Higher stiffness k speeds up natural recovery √(k/m) so tires regain road grip rapidly over track curbs, while matching c keeps ζ right near 1.0.',
          tryLabel: 'Test track coil k = 28 with matched shock',
          setParams: { m: 1.2, c: 11.6, k: 28.0 },
          actionId: 'pluck'
        }
      ]
    },

    euler: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How does a spinning magnet inside a power station turn circle motion into wall outlet electricity?',
      zeroSummary: 'Watch the vertical height of a spinning generator magnet and it naturally draws a smooth rising and falling wave. Euler built one compact spinning arrow e^(iθ) that tracks both horizontal and vertical shadows simultaneously without messy trig formulas.',
      proSummary: 'Euler formula e^(iθ) = cos θ + i sin θ unites exponential algebra with planar rotation, turning phase shifts and derivatives into simple complex multiplication. Three phase power grids, 5G IQ radios, phased array radars, and vibration FRFs operate natively in phasor space.',
      realCases: [
        {
          tag: 'Power Grid',
          title: 'Three phase AC turbine generators',
          place: 'Hydro & utility stations',
          detail: 'Three stator windings spaced 120° apart transform one spinning magnet into three balanced phasors delivering smooth continuous city power.'
        },
        {
          tag: 'Wireless',
          title: '5G and Wi Fi IQ radio modulation',
          place: 'Cellular & router chips',
          detail: 'Packs high speed data streams directly into the amplitude r and phase angle θ of a rapidly rotating complex carrier phasor.'
        },
        {
          tag: 'Radar',
          title: 'Phased array electronic beam steering',
          place: 'Aviation & weather radar',
          detail: 'Applies tiny complex phase shifts e^(iΔθ) across antenna arrays to sweep a beam across the sky in microseconds with no moving dish.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Spinning AC generator',
          caption: 'As the rotor magnet spins inside the copper stator, its vertical shadow drives the glowing AC wave.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · Peak bulb brightness',
          caption: 'Pointing straight upward at θ = π/2 sends vertical sine voltage to peak output and brightest glow.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · 180° Euler Identity',
          caption: 'Rotating half a turn to θ = π flips a unit arrow straight onto −1, explaining e^(iπ) + 1 = 0.'
        }
      ],
      mission: {
        title: 'Unlock Euler Identity at −1',
        goal: 'Pause or grab the rotor, set unit voltage r = 1.00 V (±0.08), and park angle θ at an exact half turn π = 3.14 rad so the phasor lands on −1.',
        hint: 'Drag the violet rotor handle straight left to 180°, or click Half turn θ = π.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does multiplying by i turn an arrow 90° instead of making it longer?',
          a: 'Because i sits at length 1 and angle 90° (e^(iπ/2)). Multiplying complex arrows adds angles and multiplies lengths, so multiplying by i strictly gives a clean quarter turn.',
          tryLabel: 'Park rotor straight up at +i (90°)',
          setParams: { r: 1.0, theta: 1.571, playing: false },
          actionId: null
        },
        {
          q: 'Why does AC wall power actually drop to zero voltage twice every single spin?',
          a: 'At 0° and 180°, the magnet points purely horizontal so its vertical sine voltage passes through 0.00 V. Grids spin at 50 or 60 Hz, flipping too fast for human eyes to catch flicker.',
          tryLabel: 'Freeze right on a 0.00 V zero crossing',
          setParams: { r: 1.2, theta: 0.0, playing: false },
          actionId: null
        },
        {
          q: 'What changes physically when you raise Peak Voltage r up to 1.4 V?',
          a: 'Radius r widens the rotor orbit without changing rotation rate, lifting oscilloscope wave crests taller and making the bulb burn brighter.',
          tryLabel: 'Boost peak voltage amplitude to 1.4 V',
          setParams: { r: 1.4, theta: 1.2, playing: true },
          actionId: null
        }
      ]
    },

    taylor: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How does a tiny silicon chip calculate sin(37°) when processors only know plus and times?',
      zeroSummary: 'Microchips cannot draw circles or flip through paper trig books in nanoseconds, so they swap curved functions for short stacks of powers made purely from addition and multiplication. Matching height, tilt, and bend at one anchor point makes the shortcut hug reality across wide swings.',
      proSummary: 'Taylor theorem builds the unique degree N osculating polynomial matching the first N derivatives at operating point a with bounded remainder. Embedded math firmware, aircraft autopilot trim linearization, and orbital propagators depend directly on controlled Taylor truncation.',
      realCases: [
        {
          tag: 'Spaceflight',
          title: 'Apollo guidance computer trig routines',
          place: 'NASA Lunar Module',
          detail: 'Computed orbital navigation sines and cosines inside tiny core rope memory using ultra compact truncated polynomial expansions.'
        },
        {
          tag: 'Flight Control',
          title: 'Autopilot cruise trim linearization',
          place: 'Airliner & UAV autopilots',
          detail: 'Applies a degree 1 Taylor expansion to nonlinear aerodynamic drag and lift around cruise trim so fast linear feedback stabilizes the jet.'
        },
        {
          tag: 'Optics',
          title: 'Lens aberration cubic corrections',
          place: 'Camera & telescope optics',
          detail: 'Starts with small angle sin(θ) ≈ θ for centered rays and adds the −θ³/6 cubic term to calculate and correct spherical lens blur.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Linear shortcut drift',
          caption: 'At N = 1 (sin θ ≈ θ), the chip overestimates gravity at wide angles so its pendulum ticks too fast.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · One cubic bend',
          caption: 'Subtracting just −θ³/6 curves the line back onto true sin(θ) all the way past ±90°.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Flight grade unison',
          caption: 'At degree N = 9, the coral error ribbon vanishes and both pendulums swing locked together.'
        }
      ],
      mission: {
        title: 'Synchronize the flight chip pendulum',
        goal: 'Keep anchor angle a near 0.0 and raise polynomial power N until 90° chip error drops below 0.005 so both pendulums swing in dead sync.',
        hint: 'Slide Highest power N up to 5 or higher with anchor a near 0.0, or click Animate adding terms.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why did raising N from 1 to 2 not change the sin(θ) curve at all?',
          a: 'Because sin(θ) flips upside down on the left while θ² bends identically upward on both sides, its second derivative at zero equals 0. Only odd powers contribute at a = 0!',
          tryLabel: 'Jump to first real bend at N = 3',
          setParams: { fn: 'sin', n: 3, a: 0.0 },
          actionId: null
        },
        {
          q: 'What happens if you slide the amber anchor point a away from zero?',
          a: 'The polynomial hugs reality tightest right around anchor a. Autopilot engineers center a directly on their cruise angle so a tiny degree 2 or 3 polynomial stays razor accurate.',
          tryLabel: 'Re anchor polynomial at a = 1.5 rad',
          setParams: { fn: 'sin', n: 3, a: 1.5 },
          actionId: null
        },
        {
          q: 'Does the exact same power recipe approximate exponential growth eˣ?',
          a: 'Yes! Because every derivative of eˣ equals eˣ itself, its Taylor series becomes 1 + x + x²/2! + x³/3! + ... and matches smooth growth effortlessly.',
          tryLabel: 'Watch eˣ hug reality at N = 5',
          setParams: { fn: 'exp', n: 5, a: 0.0 },
          actionId: null
        }
      ]
    },

    matrix: {
      level: 2,
      levelTag: 'Level 2 · Forces & Waves',
      hookQuestion: 'How can four ordinary numbers in a grid stretch, rotate, or crush an entire aircraft wing panel?',
      zeroSummary: 'Rather than tracking millions of points on a sheet of aluminum, a 2×2 matrix records only where the bottom edge and left edge land. One quick number called the determinant tells you immediately if area grew, flipped inside out, or collapsed flat.',
      proSummary: 'A matrix A ∈ ℝ²ˣ² represents a linear map via transformed basis columns î and ĵ, while det(A) = ad − bc encodes signed Jacobian area scaling and invertibility. CAD geometry engines, GPU shaders, robotic Jacobians, and FEM element validators rely directly on matrix determinants.',
      realCases: [
        {
          tag: 'Finite Elements',
          title: 'Mesh element Jacobian validation',
          place: 'ANSYS & Abaqus solvers',
          detail: 'Evaluates det(J) across millions of structural mesh elements; any element with det(J) ≤ 0 folded inside out and stops invalid stress runs.'
        },
        {
          tag: 'Robotics',
          title: 'Robot arm kinematic singularity',
          place: 'Industrial assembly robots',
          detail: 'When a joint velocity Jacobian hits det(J) = 0, the wrist loses mobility along one direction so planners route smoothly around it.'
        },
        {
          tag: '3D Graphics',
          title: 'Real time GPU geometry transforms',
          place: 'CAD & animation engines',
          detail: 'Chains rotation, shear, scaling, and camera perspective into single matrix multiplications updating millions of vertices every frame.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Pure shear strain',
          caption: 'Sliding the top edge sideways skews the metal panel sharply while keeping area locked at 1.00×.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Mirror flip det < 0',
          caption: 'Dragging one edge past the other turns the panel inside out: stencil F mirrors and det turns negative.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Crushed flat det = 0',
          caption: 'Lining both edges on top of each other flattens area to zero, destroying invertibility permanently.'
        }
      ],
      mission: {
        title: 'Deform the panel with zero area change',
        goal: 'Shear or rotate the wing panel away from an upright square (|b| + |c| ≥ 0.35) while holding Area Ratio det(A) right at +1.00 (±0.10).',
        hint: 'Click Rotate 45° or Shear, or drag the teal î and coral ĵ handles until det(A) reads 1.00×.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why can pure shear slant a metal plate dramatically while leaving area at 1.00×?',
          a: 'Imagine nudging a deck of cards sideways: the profile tilts steeply, yet base width times perpendicular height never changes, so area stays untouched.',
          tryLabel: 'Push panel into steep shear',
          setParams: { a: 1.0, b: 1.6, c: 0.0, d: 1.0 },
          actionId: 'morphMatrix'
        },
        {
          q: 'Why does a negative determinant trigger an instant error in aerospace simulation?',
          a: 'Negative area means the finite element folded straight through itself like an inverted glove, creating physically impossible negative volume and corrupted stresses.',
          tryLabel: 'Mirror flip the stenciled F backward',
          setParams: { a: -1.1, b: 0.15, c: 0.1, d: 1.0 },
          actionId: 'morphMatrix'
        },
        {
          q: 'Why is there no inverse matrix once det(A) hits zero?',
          a: 'Crushing a 2D sheet onto a single 1D line piles infinitely many points onto identical spots. Once collapsed, no unique rule can reconstruct where each point started.',
          tryLabel: 'Crush panel flat onto one line',
          setParams: { a: 1.4, b: 0.7, c: 0.8, d: 0.4 },
          actionId: 'morphMatrix'
        }
      ]
    },

    fourier: {
      level: 3,
      levelTag: 'Level 3 · Drones & AI',
      hookQuestion: 'How can one casing sensor hear a single cracked bearing inside a roaring jet engine?',
      zeroSummary: 'Even the gnarliest jagged buzz is secretly a musical chord built by stacking smooth spinning sine waves at clean speed multiples. Unpacking that tangled signal into separate frequency bars exposes every spinning part fingerprint right away.',
      proSummary: 'Fourier analysis projects signals onto an orthogonal complex harmonic basis, converting dense time domain waveforms into sparse frequency spectra via the FFT. It powers predictive turbomachinery diagnostics, active noise cancellation, OFDM wireless links, MP3/JPEG compression, and MRI imaging.',
      realCases: [
        {
          tag: 'Jet Engines',
          title: 'Predictive turbine bearing FFT',
          place: 'Commercial aviation MRO',
          detail: 'Streams casing vibration spectra to isolate 1× shaft imbalance and 3× blade or bearing spikes weeks before hardware wear turns hazardous.'
        },
        {
          tag: 'Audio Tech',
          title: 'Active noise canceling headsets',
          place: 'Aviation & consumer audio',
          detail: 'Decomposes steady cabin drone into dominant low frequency tones and injects an exact inverted wave to silence noise at the ear.'
        },
        {
          tag: 'Medical Imaging',
          title: 'MRI k space image reconstruction',
          place: 'Hospital radiology suites',
          detail: 'MRI coils sample radio echoes directly in 2D Fourier frequency space and apply an inverse FFT to build sharp anatomical cross sections.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5000,
          badge: 'Scene 1 · Pure single tone',
          caption: 'With K = 1 spinning circle, you get a clean tuning fork sine wave and one lone FFT bar.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Building digital pulses',
          caption: 'Stacking 9 odd harmonics folds smooth circles into flat top square pulses on the scope.'
        },
        {
          storyIdx: 2,
          durationMs: 5600,
          badge: 'Scene 3 · Faulty rotor X ray',
          caption: 'The time wave looks tangled, yet the FFT chart exposes exact 1ω imbalance plus a 3ω bearing defect.'
        }
      ],
      mission: {
        title: 'Run high speed turbine fault diagnosis',
        goal: 'Switch Signal type to Faulty Rotor, keep K ≥ 2 harmonics active to reveal both 1ω and 3ω fault bars, and rev shaft speed ω to 1.5 or higher.',
        hint: 'Click Faulty Rotor under Signal type, ensure Stacked harmonics K ≥ 2, and slide Shaft frequency ω to 1.5+.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why do sharp digital edges still show tiny ringing horns even at K = 15?',
          a: 'That famous ripple beside vertical cliffs is the Gibbs phenomenon! Smooth sine waves can hug a sharp jump closely, yet a tiny 9% ear always hugs the corner for any finite stack.',
          tryLabel: 'Max out Digital PWM to K = 15 circles',
          setParams: { wave: 'square', k: 15, speed: 0.9, playing: true },
          actionId: null
        },
        {
          q: 'Why does a bowed violin sound brighter than a flute playing the same note?',
          a: 'A violin string sticks and slips in a sawtooth wave carrying BOTH even and odd harmonics (1ω, 2ω, 3ω, 4ω...), packing far richer overtone bars into the spectrum.',
          tryLabel: 'Inspect Violin Bow rich overtones',
          setParams: { wave: 'saw', k: 10, speed: 1.0, playing: true },
          actionId: null
        },
        {
          q: 'Why does a Triangle wave look nearly finished with only 3 circles?',
          a: 'Because a triangle bends smoothly without sudden vertical jumps, its harmonic radii shrink rapidly as 1/n², so extra high harmonics are barely visible.',
          tryLabel: 'Watch fast Triangle convergence at K = 3',
          setParams: { wave: 'tri', k: 3, speed: 1.0, playing: true },
          actionId: null
        }
      ]
    },

    laplace: {
      level: 3,
      levelTag: 'Level 3 · Drones & AI',
      hookQuestion: 'How does a flight controller prove a drone will self level instead of flipping out of control?',
      zeroSummary: 'One single cross on a flat map predicts a quadcopter entire reaction to wind gusts. Keep that cross on the left half and every tilt fades safely back to level; let it drift right of center and corrections snowball straight into a crash.',
      proSummary: 'The Laplace transform maps linear time invariant differential dynamics into transfer function poles s = σ + jω governing impulse responses e^(σt)cos(ωt). Guaranteeing every closed loop pole stays in the open Left Half Plane with robust damping margin certifies aerospace autopilots.',
      realCases: [
        {
          tag: 'Spaceflight',
          title: 'Reusable booster landing autopilot',
          place: 'Orbital vertical landings',
          detail: 'Gimbaled rocket engines continuously hold inherently unstable booster poles safely inside the Left Half Plane down to touchdown.'
        },
        {
          tag: 'Drones',
          title: 'Quadcopter PID attitude stability',
          place: 'Autonomous UAV flight stacks',
          detail: 'Places closed loop pitch and roll poles to damp sudden wind gusts quickly without motor buzz or wild overshoot.'
        },
        {
          tag: 'Fighter Jets',
          title: 'Fly by wire relaxed stability',
          place: 'Agile supersonic aircraft',
          detail: 'Naturally agile airframes sit in the unstable Right Half Plane until high speed flight computers pull closed loop poles safely left.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Safe Left Half hover',
          caption: 'With σ = −0.8 in the emerald safe zone, wind gusts shrink swiftly and the drone locks level.'
        },
        {
          storyIdx: 1,
          durationMs: 5200,
          badge: 'Scene 2 · Knife edge boundary',
          caption: 'Right on σ = 0, damping vanishes so the quadcopter rocks back and forth endlessly.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Right Half flip crash',
          caption: 'Crossing into coral σ > 0 makes every motor correction overshoot harder until the drone flips.'
        }
      ],
      mission: {
        title: 'Level the drone with zero wobble',
        goal: 'Move the pole × cleanly onto the negative real axis: strong decay σ ≤ −0.90 and zero oscillation ω ≤ 0.2 so the drone settles with no bounce.',
        hint: 'Drag the × pole down onto the horizontal center axis left of −0.9, or click No bounce (ω=0).'
      },
      rabbitHoles: [
        {
          q: 'Wait... what changes if we drag the pole straight UP while keeping σ negative?',
          a: 'Horizontal σ sets decay speed while vertical ω sets wobble rate. Dragging straight up keeps the exact same settling time yet makes the quadcopter flutter back and forth much faster.',
          tryLabel: 'Test rapid flutter at ω = 9.0',
          setParams: { sigma: -0.75, omega: 9.0 },
          actionId: null
        },
        {
          q: 'Why not shove σ all the way to −2.0 on every real flight controller?',
          a: 'Ultra fast decay demands massive instantaneous motor thrust, which saturates propellers, drains battery current, and amplifies noisy gyroscope readings.',
          tryLabel: 'Watch aggressive decay at σ = −2.0',
          setParams: { sigma: -2.0, omega: 2.0 },
          actionId: null
        },
        {
          q: 'How bad is it if a pole drifts just barely past zero to σ = +0.2?',
          a: 'Even a tiny positive σ forces exponential growth e^(+0.2t). The wobble looks harmless for one second, then grows relentlessly until motors saturate.',
          tryLabel: 'Watch creeping instability at σ = +0.2',
          setParams: { sigma: 0.2, omega: 4.0 },
          actionId: null
        }
      ]
    },

    gradient: {
      level: 3,
      levelTag: 'Level 3 · Drones & AI',
      hookQuestion: 'How does an AI model with billions of weights know which exact direction shrinks error fastest?',
      zeroSummary: 'You never need to test all 360 compass headings on a foggy hillside to find the steepest path. Measuring just the East slope and North slope builds one compass arrow called the gradient that always points straight uphill, or straight downhill when reversed.',
      proSummary: 'The gradient vector ∇f = (∂f/∂x, ∂f/∂y) maximizes directional derivative Dᵤf = ∇f·u and cuts orthogonally across every level contour. Backpropagation evaluates −∇Loss to train deep neural networks, while heat conduction (−k∇T) and wind pressure (−∇P) obey physical spatial gradients.',
      realCases: [
        {
          tag: 'Deep Learning',
          title: 'Neural network gradient descent',
          place: 'Frontier AI training runs',
          detail: 'Computes −∇Loss across billions of weights each training step to walk steadily downhill toward sharper language and vision predictions.'
        },
        {
          tag: 'Thermal Design',
          title: 'Heat flux across chips and nozzles',
          place: 'Aerospace & silicon cooling',
          detail: 'Fourier heat conduction q = −k∇T drives thermal energy straight down the temperature gradient perpendicular to isothermal contours.'
        },
        {
          tag: 'Autonomous Robotics',
          title: 'Emergency radio beacon homing',
          place: 'Search & rescue drones',
          detail: 'Samples signal strength differences in East and North directions to climb +∇S directly onto a transmitter without GPS.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5400,
          badge: 'Scene 1 · Climbing +∇f to summit',
          caption: 'The search drone follows +∇f at 90° across every contour ring until steepness hits zero at the peak.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · AI descent (−∇f)',
          caption: 'Flip the arrow to −∇f and the drone walks straight into the minimum error valley of an AI loss bowl.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Saddle pass ambush',
          caption: 'A mountain pass curves upward sideways yet downward ahead, creating a classic optimization trap.'
        }
      ],
      mission: {
        title: 'Escape the local trap to reach Peak 1',
        goal: 'On Radio Peaks, starting near center pulls the drone onto shorter Peak 2! Position the drone Northeast so it locks onto taller global Peak 1 (steepness ≤ 0.45).',
        hint: 'Keep Radio Peaks active, drag the drone into the upper right area near (0.5, 0.4), and click Fly uphill (+∇f).'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does the amber gradient arrow ALWAYS cross contour rings at 90°?',
          a: 'Walking along a flat contour ring changes altitude by zero, forcing ∇f · step = 0. Whenever a dot product equals zero, the two arrows must stand strictly perpendicular!',
          tryLabel: 'Inspect 90° contour angle on AI Bowl',
          setParams: { surf: 'bowl', px: 1.3, py: 0.9, rollDir: 0 },
          actionId: null
        },
        {
          q: 'Why can an AI optimizer get stuck on a smaller local peak instead of the best solution?',
          a: 'The gradient is purely a local compass! Starting slightly Southwest climbs straight onto shorter Peak 2 and stops where slope hits zero, unaware of taller Peak 1 nearby.',
          tryLabel: 'Watch drone climb into local Peak 2',
          setParams: { surf: 'peaks', px: -0.5, py: -0.35 },
          actionId: 'rollUp'
        },
        {
          q: 'Why are saddle passes such a headache in deep learning?',
          a: 'Right at the center of a saddle, both East and North slopes vanish even though it is neither a true peak nor a valley, stalling naive optimizers until noise nudges them down.',
          tryLabel: 'Roll down from a Saddle Pass crest',
          setParams: { surf: 'saddle', px: 0.05, py: 0.35 },
          actionId: 'rollDown'
        }
      ]
    },

    gaussian: {
      level: 3,
      levelTag: 'Level 3 · Drones & AI',
      hookQuestion: 'Why do millions of factory bearings, measurements, and test scores pile into the exact same bell?',
      zeroSummary: 'Whenever dozens of tiny random nudges like vibration, heat, and metal grain add up, most cancel near the center while rare streaks create thin outer tails. Cutting machine chatter squeezes the bell taller inside your quality gate, slashing factory scrap.',
      proSummary: 'By the Central Limit Theorem, aggregated independent perturbations converge to the normal distribution N(μ, σ²) where mean μ sets calibration accuracy and spread σ sets precision. Six Sigma process capability, Kalman sensor fusion, and extreme gust load ratings directly control Gaussian tail probabilities.',
      realCases: [
        {
          tag: 'Manufacturing',
          title: 'Six Sigma CNC aerospace machining',
          place: 'Precision turbine factories',
          detail: 'Cuts machining spread σ until six standard deviations fit inside customer spec limits, yielding under 3.4 defects per million parts.'
        },
        {
          tag: 'Navigation',
          title: 'GPS Kalman filter sensor fusion',
          place: 'Phones & autonomous vehicles',
          detail: 'Represents noisy GPS and wheel encoder readings as Gaussian bells and fuses them to lock onto your true highway lane.'
        },
        {
          tag: 'Wind Engineering',
          title: 'Extreme gust structural load codes',
          place: 'Bridges & aircraft wings',
          detail: 'Quantifies rare 4σ and 5σ storm gusts so critical structures survive decades of unpredictable weather safely.'
        }
      ],
      cinema: [
        {
          storyIdx: 0,
          durationMs: 5200,
          badge: 'Scene 1 · Wide ±1σ scrap leak',
          caption: 'With wide chatter σ = 1.0 inside ±1.0 gates, nearly 32% of machined bearings fall into coral scrap tails.'
        },
        {
          storyIdx: 1,
          durationMs: 5400,
          badge: 'Scene 2 · Three Sigma precision',
          caption: 'Halving chatter σ squeezes the bell tall and narrow inside the gates, lifting pass yield to 99.7%.'
        },
        {
          storyIdx: 2,
          durationMs: 5400,
          badge: 'Scene 3 · Calibration drift alert',
          caption: 'Even an ultra precise spindle produces heavy scrap if its zero calibration μ drifts off target.'
        }
      ],
      mission: {
        title: 'Certify a 99%+ precision CNC batch',
        goal: 'Keep strict customer gates (USL − LSL ≤ 3.1), center μ, lower chatter σ until Pass Yield hits 99.0%+, and inspect at least 50 bearings!',
        hint: 'Keep LSL = −1.5 and USL = +1.5 (width 3.0), center μ near 0.0, lower Tool chatter σ to 0.55 or less, and click Run +50 bearings.'
      },
      rabbitHoles: [
        {
          q: 'Wait... why does cutting chatter σ in half make the bell peak shoot TWICE as tall?',
          a: 'Because 100% of bearings must have some diameter, total area under the curve stays locked at 1.0. Squeezing width in half forces peak density upward to preserve total area!',
          tryLabel: 'Squeeze to σ = 0.35 and run +50 parts',
          setParams: { mu: 0.0, sigma: 0.35, x1: -1.5, x2: 1.5 },
          actionId: 'dropSamples'
        },
        {
          q: 'How can an expensive, super precise machine still create mountains of scrap?',
          a: 'Low σ only packs bearings tightly together, not necessarily on target! If zero calibration μ drifts sideways, a razor sharp bell dumps parts straight outside the upper gate.',
          tryLabel: 'See tight σ = 0.45 ruined by μ = +1.4',
          setParams: { mu: 1.4, sigma: 0.45, x1: -1.5, x2: 1.5 },
          actionId: 'dropSamples'
        },
        {
          q: 'Why does a 50 part factory test still look slightly bumpy compared to the smooth curve?',
          a: 'Small random samples always fluctuate slightly from luck. Run several batches of +50 bearings and watch the green histogram settle smoothly onto the exact bell curve!',
          tryLabel: 'Drop +50 bearings on standard ±1σ bell',
          setParams: { mu: 0.0, sigma: 1.0, x1: -1.0, x2: 1.0 },
          actionId: 'dropSamples'
        }
      ]
    }
  };

  /* ---------- Pure Math Helpers (Mirroring math-engine.js Fallbacks) ---------- */
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function num(val, fallback) {
    const n = typeof val === 'number' ? val : parseFloat(String(val == null ? '' : val));
    return Number.isFinite(n) ? n : fallback;
  }

  function erfApprox(x) {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  }

  function evalCarFallback(kind, t) {
    if (kind === 'sin') return { s: 10 + 7.5 * Math.sin(t * 1.15), v: 7.5 * 1.15 * Math.cos(t * 1.15) };
    if (kind === 'cubic') return { s: 2 + 2.5 * t + 0.32 * Math.pow(t - 2, 3) + 2.56, v: 2.5 + 0.96 * Math.pow(t - 2, 2) };
    return { s: 1.25 * t * t, v: 2.5 * t };
  }

  function evalIntegralFallback(fnIdx, a, b) {
    const idx = ((fnIdx || 0) % 3 + 3) % 3;
    const F = idx === 0
      ? (x) => 1.8 * x - Math.cos(x * 1.1)
      : idx === 1
        ? (x) => 0.4 * x + 0.325 * x * x
        : (x) => (2.2 / 0.95) * Math.sin(x * 0.95);
    return F(b) - F(a);
  }

  function evalTaylorErrFallback(fn, N, a) {
    const deriv = (k, x) => {
      if (fn === 'exp') return Math.exp(x) * 0.45;
      const m = k % 4;
      if (fn === 'cos') return m === 0 ? Math.cos(x) : m === 1 ? -Math.sin(x) : m === 2 ? -Math.cos(x) : Math.sin(x);
      return m === 0 ? Math.sin(x) : m === 1 ? Math.cos(x) : m === 2 ? -Math.sin(x) : -Math.cos(x);
    };
    const x = Math.PI / 2;
    let fact = 1;
    let sum = 0;
    for (let k = 0; k <= N; k++) {
      if (k > 1) fact *= k;
      sum += (deriv(k, a) / fact) * Math.pow(x - a, k);
    }
    return Math.abs(deriv(0, x) - sum);
  }

  function evalGradMagFallback(surf, x, y) {
    if (surf === 'bowl') return Math.hypot(0.5 * x, 0.5 * y);
    if (surf === 'saddle') return Math.hypot(0.7 * x, -0.7 * y);
    const e1 = Math.exp(-((x - 1.0) * (x - 1.0) + (y - 0.8) * (y - 0.8)) * 0.9);
    const e2 = Math.exp(-((x + 1.0) * (x + 1.0) + (y + 0.7) * (y + 0.7)) * 0.85);
    const e3 = Math.exp(-((x + 0.5) * (x + 0.5) + (y - 1.1) * (y - 1.1)) * 1.2);
    const gx = 1.6 * e1 * (-1.8 * (x - 1.0)) + 1.25 * e2 * (-1.7 * (x + 1.0)) - 1.1 * e3 * (-2.4 * (x + 0.5));
    const gy = 1.6 * e1 * (-1.8 * (y - 0.8)) + 1.25 * e2 * (-1.7 * (y + 0.7)) - 1.1 * e3 * (-2.4 * (y - 1.1));
    return Math.hypot(gx, gy);
  }

  /* ---------- Live Pure Mission Evaluator Across All 12 Labs ---------- */
  function evaluateMission(labId, params, computed, anim) {
    const p = params || {};
    const c = computed || {};
    const a = anim || {};

    if (labId === 'deriv') {
      const fn = p.fn || 'quad';
      const x = num(p.x, 1.2);
      const h = num(p.h, 1.2);
      const t2 = clamp(x + h, 0.05, 4.4);
      const dt = Math.max(0.01, t2 - x);
      const c1 = evalCarFallback(fn, x);
      const c2 = evalCarFallback(fn, t2);
      const fallbackSlope = dt <= 0.03 ? c1.v : (c2.s - c1.s) / dt;
      const slope = num(c.slope, fallbackSlope);

      const isSin = fn === 'sin';
      const isInstant = h <= 0.08;
      const absV = Math.abs(slope);
      const gapScore = clamp((1.2 - h) / (1.2 - 0.06), 0, 1);
      const speedScore = clamp((4.5 - absV) / (4.5 - 0.45), 0, 1);
      const solved = isSin && isInstant && absV <= 0.45;

      if (solved) {
        return { pct: 100, status: `Mission solved · Instant speed locked at ${slope.toFixed(2)} m/s on the crest!`, solved: true };
      }
      if (!isSin) {
        return { pct: Math.round(gapScore * 30), status: 'Step 1: Switch Trip profile to Shuttle back & forth', solved: false };
      }
      if (!isInstant) {
        return { pct: Math.round(30 + gapScore * 40), status: `Shrink timing gap Δt down to 0.06 s (now ${h.toFixed(2)} s)`, solved: false };
      }
      return {
        pct: Math.round(70 + speedScore * 28),
        status: `Slide time t onto the hilltop · speed now ${slope.toFixed(2)} m/s (target 0.0)`,
        solved: false
      };
    }

    if (labId === 'integral') {
      const lo = Math.min(num(p.a, 0.0), num(p.b, 3.6));
      const hi = Math.max(num(p.a, 0.0), num(p.b, 3.6));
      const n = Math.round(num(p.n, 10));
      const exact = num(c.exact, evalIntegralFallback(a.intFnIdx, lo, hi));
      const volErr = Math.abs(exact - 2.0);
      const volOk = volErr <= 0.25;
      const nOk = n >= 40;
      const volScore = clamp(1 - volErr / 6.5, 0, 1);
      const nScore = clamp((n - 2) / 38, 0, 1);
      const solved = volOk && nOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Exact ${exact.toFixed(2)} L metered with ${n} slices!`, solved: true };
      }
      if (volOk && !nOk) {
        return { pct: Math.round(55 + nScore * 42), status: `Volume on target (${exact.toFixed(2)} L) · boost N to 40+ (now ${n})`, solved: false };
      }
      if (!volOk && nOk) {
        return { pct: Math.round(45 + volScore * 50), status: `Sensor ready (N=${n}) · adjust a or b to 2.0 L (now ${exact.toFixed(2)} L)`, solved: false };
      }
      return {
        pct: Math.round(volScore * 50 + nScore * 45),
        status: `Net fuel ${exact.toFixed(2)} L (target 2.0 L) · slices N = ${n} / 40`,
        solved: false
      };
    }

    if (labId === 'dot') {
      const fMag = num(p.fMag, 2.8);
      const deg = num(p.deg, 35);
      const work = num(c.dot, fMag * Math.cos((deg * Math.PI) / 180) * 2.0);
      const angErr = Math.abs(deg - 90);
      const angOk = angErr <= 2.5;
      const forceOk = fMag >= 3.5;
      const angScore = clamp(1 - angErr / 90, 0, 1);
      const forceScore = clamp((fMag - 0.5) / 3.0, 0, 1);
      const solved = angOk && forceOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · ${fMag.toFixed(1)} N sideways tension gives ${Math.abs(work).toFixed(2)} J work!`, solved: true };
      }
      if (angOk && !forceOk) {
        return { pct: Math.round(60 + forceScore * 38), status: `90° lock reached · raise tension |F| to 3.5 N+ (now ${fMag.toFixed(1)} N)`, solved: false };
      }
      return {
        pct: Math.round(angScore * 60 + forceScore * 35),
        status: `Angle ${Math.round(deg)}° (target 90°) · Tension ${fMag.toFixed(1)} N (target ≥ 3.5 N)`,
        solved: false
      };
    }

    if (labId === 'eigen') {
      const k1 = num(p.k1, 12);
      const k2 = num(p.k2, 10);
      const A11 = k1 + k2, A12 = -k2, A21 = -k2, A22 = k2;
      const tr = A11 + A22;
      const det = A11 * A22 - A12 * A21;
      const sq = Math.sqrt(Math.max(0, tr * tr - 4 * det));
      const lam1 = (tr - sq) / 2;
      const f1Calc = Math.sqrt(Math.max(0.1, lam1)) / (2 * Math.PI);
      const f1 = num(c.f1, f1Calc);

      let pure = false;
      if (p.mode === 'm1' || p.mode === 'm2') {
        pure = true;
      } else if (p.mode !== 'mix') {
        const ux0 = num(p.ux, 0.55);
        const uy0 = num(p.uy, 0.84);
        const uLen = Math.hypot(ux0, uy0) || 1;
        const ux = ux0 / uLen, uy = uy0 / uLen;
        const fvx = A11 * ux + A12 * uy;
        const fvy = A21 * ux + A22 * uy;
        const cross = Math.abs(ux * fvy - uy * fvx) / (Math.hypot(fvx, fvy) || 1);
        pure = cross < 0.08;
      }

      const freqOk = f1 >= 0.42;
      const freqScore = clamp((f1 - 0.20) / (0.42 - 0.20), 0, 1);
      const solved = pure && freqOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Frame retrofitted to f₁ = ${f1.toFixed(2)} Hz in a pure eigenmode!`, solved: true };
      }
      if (freqOk && !pure) {
        return { pct: 75, status: `f₁ = ${f1.toFixed(2)} Hz is safe · now lock Mode 1, Mode 2, or align push u`, solved: false };
      }
      return {
        pct: Math.round((pure ? 20 : 0) + freqScore * 75),
        status: `Fundamental f₁ = ${f1.toFixed(2)} Hz · stiffen k₁ & k₂ toward 0.42 Hz`,
        solved: false
      };
    }

    if (labId === 'ode') {
      const m = num(p.m, 1.2);
      const cVal = num(p.c, 1.2);
      const k = num(p.k, 16.0);
      const zetaCalc = cVal / (2 * Math.sqrt(Math.max(0.01, m * k)));
      const zeta = num(c.zeta, zetaCalc);
      const massOk = m >= 2.0;
      const zetaErr = Math.abs(zeta - 1.0);
      const zetaOk = zetaErr <= 0.06;
      const massScore = clamp((m - 0.5) / 1.5, 0, 1);
      const zetaScore = clamp(1 - zetaErr / 1.0, 0, 1);
      const solved = massOk && zetaOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Loaded car (m=${m.toFixed(1)}) tuned to critical ζ = ${zeta.toFixed(2)}!`, solved: true };
      }
      if (!massOk) {
        return { pct: Math.round(massScore * 45 + zetaScore * 30), status: `Load mass m ≥ 2.0 (now ${m.toFixed(1)}) · current ζ = ${zeta.toFixed(2)}`, solved: false };
      }
      return {
        pct: Math.round(45 + zetaScore * 52),
        status: `Car loaded (m=${m.toFixed(1)}) · tune damping c to ζ = 1.00 (now ${zeta.toFixed(2)})`,
        solved: false
      };
    }

    if (labId === 'euler') {
      const r = num(p.r, 1.0);
      const theta = num(p.theta, 0.785);
      const playing = Boolean(p.playing);
      const normTheta = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const angDiff = Math.abs(normTheta - Math.PI);
      const rDiff = Math.abs(r - 1.0);
      const angOk = angDiff <= 0.08;
      const rOk = rDiff <= 0.08;
      const angScore = clamp(1 - angDiff / Math.PI, 0, 1);
      const rScore = clamp(1 - rDiff / 0.6, 0, 1);
      const solved = !playing && angOk && rOk;

      if (solved) {
        return { pct: 100, status: 'Mission solved · Parked cleanly at e^(iπ) = −1 + 0i!', solved: true };
      }
      if (playing) {
        return { pct: Math.round(angScore * 40 + rScore * 20), status: 'Rotor spinning · grab arm, scrub θ, or click Half turn θ = π', solved: false };
      }
      if (!rOk) {
        return { pct: Math.round(angScore * 60 + rScore * 35), status: `Set Peak Voltage r = 1.00 V (now ${r.toFixed(2)} V) and θ = 3.14 rad`, solved: false };
      }
      return {
        pct: Math.round(25 + angScore * 72),
        status: `Rotate shaft θ to π = 3.14 rad (now ${normTheta.toFixed(2)} rad)`,
        solved: false
      };
    }

    if (labId === 'taylor') {
      const fn = p.fn || 'sin';
      const n = Math.round(num(p.n, 1));
      const aVal = num(p.a, 0.0);
      const err = num(c.err, evalTaylorErrFallback(fn, n, aVal));
      const aOk = Math.abs(aVal) <= 0.4;
      const nOk = n >= 5;
      const errOk = err < 0.005;
      const nScore = clamp(n / 5, 0, 1);
      const errScore = clamp(1 - Math.min(err, 0.6) / 0.6, 0, 1);
      const solved = aOk && nOk && errOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Degree N=${n} locks both pendulums (90° err ${err.toFixed(4)})!`, solved: true };
      }
      if (!aOk) {
        return { pct: Math.round(nScore * 55), status: `Bring anchor a back near 0.0 (now ${aVal.toFixed(1)}) and raise N ≥ 5`, solved: false };
      }
      return {
        pct: Math.round(nScore * 55 + errScore * 40),
        status: `Degree N = ${n} · 90° chip error ${err.toFixed(4)} (target < 0.005)`,
        solved: false
      };
    }

    if (labId === 'matrix') {
      const aVal = num(p.a, 1.5);
      const bVal = num(p.b, 0.5);
      const cVal = num(p.c, 0.2);
      const dVal = num(p.d, 1.15);
      const det = num(c.det, aVal * dVal - bVal * cVal);
      const deform = Math.abs(bVal) + Math.abs(cVal);
      const detErr = Math.abs(det - 1.0);
      const detOk = detErr <= 0.10;
      const defOk = deform >= 0.35;
      const detScore = clamp(1 - detErr / 1.5, 0, 1);
      const defScore = clamp(deform / 0.35, 0, 1);
      const solved = detOk && defOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Panel deformed while preserving exact Area Ratio ${det.toFixed(2)}×!`, solved: true };
      }
      if (detOk && !defOk) {
        return { pct: Math.round(50 + defScore * 45), status: 'Area is 1.00× · now shear or rotate the panel away from a plain square', solved: false };
      }
      return {
        pct: Math.round(defScore * 30 + detScore * 66),
        status: `Area Ratio det(A) = ${det.toFixed(2)}× (target +1.00× under shear or rotation)`,
        solved: false
      };
    }

    if (labId === 'fourier') {
      const wave = p.wave || 'square';
      const k = Math.round(num(p.k, 5));
      const speed = num(p.speed, 1.0);
      const isDual = wave === 'dual';
      const kOk = k >= 2;
      const speedOk = speed >= 1.5;
      const speedScore = clamp((speed - 0.3) / 1.2, 0, 1);
      const solved = isDual && kOk && speedOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · 1ω imbalance & 3ω bearing fault exposed at ω = ${speed.toFixed(1)}!`, solved: true };
      }
      if (!isDual) {
        return { pct: Math.round(speedScore * 30), status: 'Step 1: Switch Signal type to Faulty Rotor', solved: false };
      }
      if (!kOk) {
        return { pct: 50, status: 'Raise Stacked harmonics K ≥ 2 so both 1ω and 3ω spikes appear', solved: false };
      }
      return {
        pct: Math.round(55 + speedScore * 42),
        status: `Faulty Rotor active · rev Shaft frequency ω to 1.5+ (now ${speed.toFixed(1)})`,
        solved: false
      };
    }

    if (labId === 'laplace') {
      const sigma = num(p.sigma, -0.75);
      const omega = num(p.omega, 4.5);
      const sigOk = sigma <= -0.90;
      const omgOk = omega <= 0.25;
      const sigScore = clamp((0.5 - sigma) / 1.4, 0, 1);
      const omgScore = clamp(1 - omega / 6.0, 0, 1);
      const solved = sigOk && omgOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · Pole locked on negative real axis (σ=${sigma.toFixed(2)}, ω=${omega.toFixed(1)})!`, solved: true };
      }
      if (sigma > 0.05) {
        return { pct: 5, status: `${c.regime || 'UNSTABLE CRASH!'} · drag pole × left past σ = −0.90`, solved: false };
      }
      if (sigOk && !omgOk) {
        return { pct: Math.round(50 + omgScore * 47), status: `Decay σ safe · drop wobble ω down to 0.0 (now ${omega.toFixed(1)})`, solved: false };
      }
      if (!sigOk && omgOk) {
        return { pct: Math.round(50 + sigScore * 47), status: `Zero wobble achieved · move σ left to −0.90 (now ${sigma.toFixed(2)})`, solved: false };
      }
      return {
        pct: Math.round(sigScore * 48 + omgScore * 45),
        status: `Move pole left (σ=${sigma.toFixed(2)} → −0.9) and down (ω=${omega.toFixed(1)} → 0.0)`,
        solved: false
      };
    }

    if (labId === 'gradient') {
      const surf = p.surf || 'peaks';
      const px = num(p.px, -0.4);
      const py = num(p.py, -0.3);
      const gmag = num(c.gmag, evalGradMagFallback(surf, px, py));
      const d1 = Math.hypot(px - 1.05, py - 0.78);
      const d2 = Math.hypot(px + 1.0, py + 0.7);
      const isPeaks = surf === 'peaks';
      const nearP1 = d1 <= 0.30;
      const flat = gmag <= 0.45;
      const distScore = clamp(1 - d1 / 2.6, 0, 1);
      const solved = isPeaks && nearP1 && flat;

      if (solved) {
        return { pct: 100, status: `Mission solved · Drone locked onto global Peak 1 (steepness ${gmag.toFixed(2)})!`, solved: true };
      }
      if (!isPeaks) {
        return { pct: 10, status: 'Step 1: Switch Terrain to Radio Peaks to locate global Peak 1', solved: false };
      }
      if (d2 < 0.45) {
        return { pct: 35, status: 'Local Peak 2 trap! Drag drone Northeast to reach taller Peak 1', solved: false };
      }
      return {
        pct: Math.round(15 + distScore * 80),
        status: `Distance to Peak 1: ${d1.toFixed(2)} · drag NE and click Fly uphill (+∇f)`,
        solved: false
      };
    }

    if (labId === 'gaussian') {
      const mu = num(p.mu, 0.0);
      const sigma = Math.max(0.05, num(p.sigma, 0.9));
      const x1 = Math.min(num(p.x1, -1.5), num(p.x2, 1.5));
      const x2 = Math.max(num(p.x1, -1.5), num(p.x2, 1.5));
      const width = x2 - x1;
      const cdf = (x) => 0.5 * (1 + erfApprox((x - mu) / (sigma * Math.SQRT2)));
      const fallbackYield = (cdf(x2) - cdf(x1)) * 100;
      const yieldPct = num(c.prob, fallbackYield);
      const nSamp = Array.isArray(a.samples) ? a.samples.length : 0;

      const widthOk = width <= 3.15;
      const yieldOk = yieldPct >= 99.0;
      const sampOk = nSamp >= 50;
      const yieldScore = clamp((yieldPct - 65) / 34, 0, 1);
      const sampScore = clamp(nSamp / 50, 0, 1);
      const solved = widthOk && yieldOk && sampOk;

      if (solved) {
        return { pct: 100, status: `Mission solved · ${yieldPct.toFixed(1)}% yield certified across ${nSamp} inspected bearings!`, solved: true };
      }
      if (!widthOk) {
        return { pct: Math.round(sampScore * 30), status: `Spec gate too wide (${width.toFixed(1)} > 3.1) · keep strict limits and cut chatter σ`, solved: false };
      }
      if (yieldOk && !sampOk) {
        return { pct: Math.round(70 + sampScore * 28), status: `Yield ${yieldPct.toFixed(1)}% ready · click Run +50 bearings to certify (${nSamp}/50)`, solved: false };
      }
      return {
        pct: Math.round(yieldScore * 68 + sampScore * 25),
        status: `Yield ${yieldPct.toFixed(1)}% (target 99.0%+) · inspected ${nSamp}/50 bearings`,
        solved: false
      };
    }

    return { pct: 0, status: 'Explore the live controls above', solved: false };
  }

  return { LEVELS, ZERO_ORDER, BY_ID, evaluateMission };
})();
