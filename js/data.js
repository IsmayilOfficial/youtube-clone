export const HERO_STAGE_IMAGE = '/src/assets/images/hero_isitube_stage_1797011479115.jpg';

export const CATEGORIES = [
  'All',
  'Web Architecture',
  'Creative Tech',
  'Astrophysics',
  'Industrial Design',
  'Sound Engineering',
  'AI Systems',
  'Visual Storytelling'
];

export const CREATORS = [
  {
    id: 'creator-elena',
    name: 'Elena Vance',
    handle: '@elenavance',
    role: 'Systems & Frontend Architect',
    bio: 'Breaking down browser internals, resilient CSS architecture, and expressive web engineering.',
    subscribers: 84200,
    avatarUrl: '/src/assets/images/avatar_creator_lead_1797011480254.jpg',
    accent: '#8B5CF6',
    isEmerging: false
  },
  {
    id: 'creator-marcus',
    name: 'Marcus Koval',
    handle: '@kovalsound',
    role: 'Audio & DSP Engineer',
    bio: 'Exploring modular synthesis, Web Audio DSP, and tactile sound hardware.',
    subscribers: 11400,
    avatarUrl: null,
    accent: '#38BDF8',
    isEmerging: true
  },
  {
    id: 'creator-nina',
    name: 'Nina Ostrov',
    handle: '@ostrovcosmos',
    role: 'Astrophysics Visualizer',
    bio: 'Turning orbital dynamics, relativity, and telemetry datasets into clear visual intuition.',
    subscribers: 46800,
    avatarUrl: null,
    accent: '#6366F1',
    isEmerging: false
  },
  {
    id: 'creator-taro',
    name: 'Taro Sato',
    handle: '@tarocraft',
    role: 'Industrial & Spatial Designer',
    bio: 'Material studies, precision geometry, and calm hardware interfaces.',
    subscribers: 7850,
    avatarUrl: null,
    accent: '#A855F7',
    isEmerging: true
  },
  {
    id: 'creator-alina',
    name: 'Alina Volkova',
    handle: '@alinavisuals',
    role: 'Creative Technologist',
    bio: 'Interactive shaders, narrative motion systems, and experimental web tools.',
    subscribers: 12900,
    avatarUrl: null,
    accent: '#0EA5E9',
    isEmerging: true
  },
  {
    id: 'creator-devon',
    name: 'Devon Reid',
    handle: '@reidbuilds',
    role: 'Distributed Systems Educator',
    bio: 'Clear mental models for protocols, state sync, and local-first software.',
    subscribers: 29400,
    avatarUrl: null,
    accent: '#7C3AED',
    isEmerging: false
  }
];

export const VIDEOS = [
  {
    id: 'vid-web-arch',
    title: 'HTML Fundamentals: Semantic Document Architecture',
    description: 'Learn how browsers parse semantic HTML landmarks, build the accessibility tree, and structure scalable web interfaces from first principles.',
    creatorId: 'creator-elena',
    category: 'Web Architecture',
    durationSec: 465,
    views: 42800,
    likes: 3120,
    dislikes: 28,
    uploadedDaysAgo: 4,
    isEmergingCreator: false,
    visualTheme: 'architecture',
    thumbnailUrl: '/src/assets/images/thumb_web_architecture_1797011478288.jpg',
    tags: ['html', 'accessibility', 'semantics', 'web development'],
    chapters: [
      { time: 0, title: 'Why document structure precedes styling' },
      { time: 95, title: 'Landmarks, headings & screen-reader flow' },
      { time: 230, title: 'Interactive forms & native validation' },
      { time: 350, title: 'Building an accessible media card' }
    ],
    quiz: {
      question: 'Which HTML element defines the primary self-contained content area of a page for assistive technologies?',
      options: ['<div class="wrapper">', '<main>', '<section>', '<header>'],
      correctIndex: 1,
      explanation: 'The <main> landmark lets screen readers and keyboard users jump directly to the core content.'
    }
  },
  {
    id: 'vid-css-systems',
    title: 'CSS Fundamentals: Subgrid, Container Queries & Visual Rhythm',
    description: 'Master modern CSS layout geometry without brittle media-query hacks. Build fluid card grids that adapt to their container.',
    creatorId: 'creator-elena',
    category: 'Web Architecture',
    durationSec: 540,
    views: 31500,
    likes: 2640,
    dislikes: 19,
    uploadedDaysAgo: 9,
    isEmergingCreator: false,
    visualTheme: 'code',
    thumbnailUrl: null,
    tags: ['css', 'grid', 'responsive', 'design systems'],
    chapters: [
      { time: 0, title: 'The 60-30-10 spatial & color budget' },
      { time: 130, title: 'CSS Grid auto-fill & intrinsic sizing' },
      { time: 290, title: 'Container queries in component architecture' },
      { time: 420, title: 'Motion curves & prefers-reduced-motion' }
    ],
    quiz: {
      question: 'Which CSS properties are safe to animate purely on the GPU compositor without triggering layout reflow?',
      options: ['width and margin', 'top and left', 'transform and opacity', 'padding and height'],
      correctIndex: 2,
      explanation: 'Animating transform and opacity stays on the compositor thread, keeping interactions silky smooth.'
    }
  },
  {
    id: 'vid-js-basics',
    title: 'JavaScript Basics: State Machines, Events & Pure Modules',
    description: 'Write predictable interactive interfaces with vanilla ES modules, event delegation, and deterministic state stores.',
    creatorId: 'creator-devon',
    category: 'Web Architecture',
    durationSec: 610,
    views: 27900,
    likes: 2180,
    dislikes: 24,
    uploadedDaysAgo: 12,
    isEmergingCreator: false,
    visualTheme: 'systems',
    thumbnailUrl: null,
    tags: ['javascript', 'es modules', 'state', 'frontend'],
    chapters: [
      { time: 0, title: 'Separating data models from DOM rendering' },
      { time: 150, title: 'Pub/sub stores & localStorage persistence' },
      { time: 340, title: 'Event delegation for dynamic lists' },
      { time: 490, title: 'Error boundaries & empty state design' }
    ],
    quiz: {
      question: 'Why is event delegation on a parent container useful for dynamic lists?',
      options: [
        'It disables keyboard focus automatically',
        'It avoids re-binding listeners every time child items re-render',
        'It forces synchronous network requests',
        'It bypasses the browser event loop'
      ],
      correctIndex: 1,
      explanation: 'One listener on a stable parent handles clicks from dynamically rendered children efficiently.'
    }
  },
  {
    id: 'vid-frontend-projects',
    title: 'Frontend Projects: Shipping an Interactive Spatial Dashboard',
    description: 'Bring HTML, CSS, and modular JavaScript together to ship a complete multi-view application with keyboard shortcuts and offline resilience.',
    creatorId: 'creator-elena',
    category: 'Web Architecture',
    durationSec: 720,
    views: 19400,
    likes: 1890,
    dislikes: 11,
    uploadedDaysAgo: 6,
    isEmergingCreator: false,
    visualTheme: 'architecture',
    thumbnailUrl: null,
    tags: ['project', 'dashboard', 'javascript', 'architecture'],
    chapters: [
      { time: 0, title: 'Designing the component & router skeleton' },
      { time: 180, title: 'Building accessible modals & toast feedback' },
      { time: 410, title: 'Client-side search indexing & filtering' },
      { time: 580, title: 'Production polish & responsive audit' }
    ],
    quiz: {
      question: 'What should every asynchronous or data-driven view provide alongside its populated state?',
      options: [
        'Only a static spinner forever',
        'Loading, empty, and error states with clear recovery actions',
        'Raw JSON dumps in the footer',
        'Automatic modal popups on arrival'
      ],
      correctIndex: 1,
      explanation: 'Complete interfaces gracefully handle loading, empty, and error states so users are never stranded.'
    }
  },
  {
    id: 'vid-modular-synth',
    title: 'Harmonic Sculpting with Subtractive & FM Synthesis',
    description: 'Inside a hardware modular patch: shaping overtones, envelope modulation, and spatial delay feedback in real time.',
    creatorId: 'creator-marcus',
    category: 'Sound Engineering',
    durationSec: 490,
    views: 11200,
    likes: 1340,
    dislikes: 9,
    uploadedDaysAgo: 2,
    isEmergingCreator: true,
    visualTheme: 'synth',
    thumbnailUrl: '/src/assets/images/thumb_creative_synth_1797011479981.jpg',
    tags: ['synthesis', 'audio', 'modular', 'sound design'],
    chapters: [
      { time: 0, title: 'Oscillator waveforms & harmonic density' },
      { time: 125, title: 'Low-pass resonant filter sweeps' },
      { time: 265, title: 'Cross-modulating pitch with LFOs' },
      { time: 390, title: 'Stereo tape delay & room presence' }
    ],
    quiz: {
      question: 'What does increasing resonance on a low-pass filter emphasize?',
      options: [
        'All frequencies equally',
        'Frequencies right around the cutoff point',
        'Only sub-bass below 20 Hz',
        'Digital quantization noise'
      ],
      correctIndex: 1,
      explanation: 'Filter resonance boosts a narrow band at the cutoff frequency, creating classic vocal or acid sweeps.'
    }
  },
  {
    id: 'vid-orbital-mechanics',
    title: 'Lagrange Points & Three-Body Choreography Explained Visually',
    description: 'Why spacecraft park at L2 and how gravitational contour lines create stable islands in rotating frames of reference.',
    creatorId: 'creator-nina',
    category: 'Astrophysics',
    durationSec: 580,
    views: 68400,
    likes: 6420,
    dislikes: 41,
    uploadedDaysAgo: 7,
    isEmergingCreator: false,
    visualTheme: 'cosmos',
    thumbnailUrl: '/src/assets/images/thumb_cosmos_physics_1797011479273.jpg',
    tags: ['astrophysics', 'orbits', 'space', 'lagrange'],
    chapters: [
      { time: 0, title: 'Two-body intuition vs three-body chaos' },
      { time: 140, title: 'Rotating reference frames & effective potential' },
      { time: 310, title: 'Where L1 through L5 live in space' },
      { time: 455, title: 'Halo orbits around L2' }
    ],
    quiz: {
      question: 'Which Lagrange points are naturally stable (saddle-free) due to Coriolis forces in high mass-ratio systems?',
      options: ['L1 and L2', 'L3 only', 'L4 and L5', 'All five points'],
      correctIndex: 2,
      explanation: 'L4 and L5 form equilateral triangles and remain stable when the primary mass is sufficiently larger than the secondary.'
    }
  },
  {
    id: 'vid-anodized-geometry',
    title: 'Form Language: Designing Tactile Hardware Without Visual Noise',
    description: 'How industrial designers balance chamfer angles, anodized aluminum light reflection, and zero-label physical affordances.',
    creatorId: 'creator-taro',
    category: 'Industrial Design',
    durationSec: 415,
    views: 8400,
    likes: 960,
    dislikes: 7,
    uploadedDaysAgo: 3,
    isEmergingCreator: true,
    visualTheme: 'craft',
    thumbnailUrl: '/src/assets/images/thumb_design_craft_1797011479664.jpg',
    tags: ['industrial design', 'hardware', 'materials', 'minimalism'],
    chapters: [
      { time: 0, title: 'Light grazing across matte surfaces' },
      { time: 110, title: 'Chamfers as visual boundaries' },
      { time: 240, title: 'Tactile detents & blind usability' },
      { time: 340, title: 'Eliminating unnecessary surface text' }
    ]
  },
  {
    id: 'vid-local-first-sync',
    title: 'Building Multiplayer State Sync with WebSockets & Idempotent Events',
    description: 'A practical deep dive into server-authoritative watch rooms, optimistic UI updates, and avoiding sync loops.',
    creatorId: 'creator-devon',
    category: 'AI Systems',
    durationSec: 505,
    views: 22100,
    likes: 1940,
    dislikes: 15,
    uploadedDaysAgo: 5,
    isEmergingCreator: false,
    visualTheme: 'systems',
    thumbnailUrl: null,
    tags: ['websockets', 'realtime', 'architecture', 'multiplayer'],
    chapters: [
      { time: 0, title: 'Why timers cannot fake collaboration' },
      { time: 135, title: 'Server-authoritative room state' },
      { time: 295, title: 'Idempotency keys & reconnect safety' },
      { time: 415, title: 'Preventing echo loops on seek' }
    ]
  },
  {
    id: 'vid-kinetic-typography',
    title: '60-Second Concept: How Typography Sets Perceived Speed',
    description: 'Creator Mission entry: Explaining optical compensation, tabular figures, and rhythm in under a minute.',
    creatorId: 'creator-alina',
    category: 'Visual Storytelling',
    durationSec: 60,
    views: 9300,
    likes: 1120,
    dislikes: 8,
    uploadedDaysAgo: 1,
    isEmergingCreator: true,
    visualTheme: 'wave',
    thumbnailUrl: null,
    tags: ['typography', '60 seconds', 'design', 'mission'],
    chapters: [
      { time: 0, title: 'Optical weight in dark interfaces' },
      { time: 28, title: 'Tabular numbers for zero jitter' }
    ]
  },
  {
    id: 'vid-webaudio-visualizer',
    title: 'Coding a Real-Time FFT Oscilloscope in 80 Lines of JS',
    description: 'Using Web Audio AnalyserNode and HTML5 Canvas to render crisp phase-locked audio waveforms at 60fps.',
    creatorId: 'creator-marcus',
    category: 'Creative Tech',
    durationSec: 390,
    views: 6900,
    likes: 840,
    dislikes: 5,
    uploadedDaysAgo: 11,
    isEmergingCreator: true,
    visualTheme: 'wave',
    thumbnailUrl: null,
    tags: ['web audio', 'canvas', 'creative coding', 'fft'],
    chapters: [
      { time: 0, title: 'Connecting AudioContext & AnalyserNode' },
      { time: 120, title: 'Zero-crossing trigger stabilization' },
      { time: 260, title: 'Subtle phosphor glow on Canvas 2D' }
    ]
  },
  {
    id: 'vid-generative-shaders',
    title: 'Signed Distance Fields: Drawing Pure Math in Fragment Shaders',
    description: 'How simple distance functions generate smooth organic unions, lighting gradients, and anti-aliased geometry.',
    creatorId: 'creator-alina',
    category: 'Creative Tech',
    durationSec: 470,
    views: 14700,
    likes: 1650,
    dislikes: 12,
    uploadedDaysAgo: 15,
    isEmergingCreator: true,
    visualTheme: 'craft',
    thumbnailUrl: null,
    tags: ['shaders', 'sdf', 'math', 'graphics'],
    chapters: [
      { time: 0, title: 'What is a Signed Distance Field?' },
      { time: 145, title: 'Smooth minimum blending' },
      { time: 310, title: 'Raymarching soft shadows' }
    ]
  },
  {
    id: 'vid-memory-palace',
    title: 'Spaced Reflection: Why Revisiting Notes 6 Months Later Matters',
    description: 'Research on temporal self-dialogue, contextual anchors in video timestamps, and long-horizon creative synthesis.',
    creatorId: 'creator-nina',
    category: 'AI Systems',
    durationSec: 355,
    views: 18200,
    likes: 1710,
    dislikes: 14,
    uploadedDaysAgo: 18,
    isEmergingCreator: false,
    visualTheme: 'cosmos',
    thumbnailUrl: null,
    tags: ['learning', 'memory', 'notes', 'synthesis'],
    chapters: [
      { time: 0, title: 'The forgetting curve & creative rediscovery' },
      { time: 115, title: 'Anchor notes to exact video moments' },
      { time: 245, title: 'Designing future-you rituals' }
    ]
  }
];

export const LEARNING_PATHS = [
  {
    id: 'path-web-dev',
    title: 'Learn Web Development',
    subtitle: 'From semantic HTML landmarks to shipping full interactive frontend applications.',
    estimatedHours: '4.5 hrs',
    level: 'Foundational to Intermediate',
    lessons: [
      {
        id: 'lesson-html',
        step: '01',
        title: 'HTML Fundamentals',
        videoId: 'vid-web-arch',
        summary: 'Semantic structure, landmarks, forms, and accessible document trees.'
      },
      {
        id: 'lesson-css',
        step: '02',
        title: 'CSS Fundamentals',
        videoId: 'vid-css-systems',
        summary: 'Grid systems, container queries, spacing math, and dark-mode contrast.'
      },
      {
        id: 'lesson-js',
        step: '03',
        title: 'JavaScript Basics',
        videoId: 'vid-js-basics',
        summary: 'ES modules, deterministic state management, events, and persistence.'
      },
      {
        id: 'lesson-projects',
        step: '04',
        title: 'Frontend Projects',
        videoId: 'vid-frontend-projects',
        summary: 'Composing views, search, keyboard accessibility, and polished UX.'
      }
    ]
  },
  {
    id: 'path-creative-sound',
    title: 'Creative Sound & Web Audio',
    subtitle: 'Bridge physical modular synthesis with browser-native DSP and live visualizers.',
    estimatedHours: '2.5 hrs',
    level: 'Intermediate',
    lessons: [
      {
        id: 'lesson-synth',
        step: '01',
        title: 'Harmonic Sculpting & Filters',
        videoId: 'vid-modular-synth',
        summary: 'Waveforms, cutoff resonance, and modulation routing.'
      },
      {
        id: 'lesson-fft',
        step: '02',
        title: 'Real-Time FFT Oscilloscope',
        videoId: 'vid-webaudio-visualizer',
        summary: 'Visualizing live waveforms on HTML5 Canvas.'
      },
      {
        id: 'lesson-shaders',
        step: '03',
        title: 'Audio-Reactive SDF Geometry',
        videoId: 'vid-generative-shaders',
        summary: 'Coupling mathematical shapes to harmonic envelopes.'
      }
    ]
  },
  {
    id: 'path-systems-cosmos',
    title: 'Systems & Cosmic Intuition',
    subtitle: 'Understand complex dynamic systems across orbital mechanics and distributed software.',
    estimatedHours: '3.0 hrs',
    level: 'Cross-Disciplinary',
    lessons: [
      {
        id: 'lesson-lagrange',
        step: '01',
        title: 'Orbital Dynamics & Lagrange Points',
        videoId: 'vid-orbital-mechanics',
        summary: 'Stability islands inside rotating gravitational fields.'
      },
      {
        id: 'lesson-sync',
        step: '02',
        title: 'Real-Time State Synchronization',
        videoId: 'vid-local-first-sync',
        summary: 'Authoritative state, delta messages, and conflict resolution.'
      },
      {
        id: 'lesson-memory',
        step: '03',
        title: 'Long-Horizon Memory Systems',
        videoId: 'vid-memory-palace',
        summary: 'Designing personal knowledge retention over 6+ month horizons.'
      }
    ]
  }
];

export const MISSIONS = [
  {
    id: 'mission-60s',
    title: 'Explain Something Complex in 60 Seconds',
    prompt: 'Distill a technical, scientific, or design concept into one crystal-clear 60-second visual explanation.',
    deadline: 'Ends Sunday · Week 49',
    reward: 'Featured Homepage Spotlight + Creator Badge',
    status: 'Active',
    submissions: [
      {
        id: 'sub-1',
        videoId: 'vid-kinetic-typography',
        creatorId: 'creator-alina',
        title: 'How Typography Sets Perceived Speed',
        summary: 'Visualizing optical dark-mode weight compensation and tabular numeral alignment in 60s.',
        votes: 148
      },
      {
        id: 'sub-2',
        videoId: 'vid-webaudio-visualizer',
        creatorId: 'creator-marcus',
        title: 'Zero-Crossing Triggers in 45 Seconds',
        summary: 'Why oscilloscopes jitter and how a single trigger condition freezes a waveform.',
        votes: 112
      }
    ]
  },
  {
    id: 'mission-nothing',
    title: 'Create Something From Nothing',
    prompt: 'Start from a blank canvas, raw oscillator, or empty aluminum block and document the creative arc.',
    deadline: 'Ends Dec 20 · Creative Sprint',
    reward: 'Studio Showcase + Community Critique Session',
    status: 'Active',
    submissions: [
      {
        id: 'sub-3',
        videoId: 'vid-anodized-geometry',
        creatorId: 'creator-taro',
        title: 'Sculpting Light Without Labels',
        summary: 'Milling dark chamfered geometry where surface angle replaces written instructions.',
        votes: 96
      }
    ]
  },
  {
    id: 'mission-skill',
    title: 'Teach One Useful Micro-Skill',
    prompt: 'Share one practical technique a viewer can apply immediately in their next project.',
    deadline: 'Completed · Week 48',
    reward: 'Archive Winner',
    status: 'Completed',
    winner: {
      creatorId: 'creator-elena',
      videoId: 'vid-css-systems',
      title: 'Container Queries for Resilient Component Grids',
      votes: 234
    },
    submissions: []
  }
];

export const BEYOND_TOPICS = [
  {
    id: 'topic-acoustics',
    title: 'Architectural Acoustics & Cathedral Reverb',
    teaser: 'How stone geometry shapes human voice resonance over 4-second decay tails.',
    videoId: 'vid-modular-synth'
  },
  {
    id: 'topic-orbital',
    title: 'Why Space Telescopes Orbit Nothing at L2',
    teaser: 'Gravitational saddle points that keep satellites thermally shielded forever.',
    videoId: 'vid-orbital-mechanics'
  },
  {
    id: 'topic-tactile',
    title: 'Zero-Text Industrial Interfaces',
    teaser: 'Designing physical hardware controls understood purely by silhouette and detent.',
    videoId: 'vid-anodized-geometry'
  },
  {
    id: 'topic-sdf',
    title: 'Geometry Written Only With Distance Equations',
    teaser: 'Replacing polygon meshes with pure mathematical distance fields.',
    videoId: 'vid-generative-shaders'
  }
];

export const INITIAL_DISCUSSIONS = [
  {
    id: 'disc-1',
    topic: 'Local-first software vs cloud-synced workspaces',
    author: 'Devon Reid',
    replies: [
      { id: 'dr-1', author: 'Elena Vance', text: 'Instant local reads with background sync removes 90% of loading spinners.', time: '2h ago' },
      { id: 'dr-2', author: 'Taro Sato', text: 'Agreed — offline-first makes creative tools feel like physical instruments.', time: '1h ago' }
    ]
  },
  {
    id: 'disc-2',
    topic: 'What is the best 60-second explanation you have ever watched?',
    author: 'Alina Volkova',
    replies: [
      { id: 'dr-3', author: 'Marcus Koval', text: 'A single animation showing Fourier epicycles drawing a portrait.', time: '4h ago' }
    ]
  }
];
