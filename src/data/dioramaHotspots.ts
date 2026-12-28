export interface ColorSwatch {
  label: string;
  hex: string;
}

export interface DioramaHotspot {
  id: string;
  shortLabel: string;
  title: string;
  jpTitle: string;
  tag: string;
  /** Prefixes of mesh/object names in dorohedoro_diorama_lowres.glb */
  prefixes: string[];
  /** Lines rendered live onto the glowing cyan Right Holographic Pane on hover */
  paneLines: string[];
  /** Description shown in the minimal inspection drawer on click */
  description: string;
  /** Camera position in Three.js Y-up space when focused */
  camPos: [number, number, number];
  /** OrbitControls target in Three.js Y-up space when focused */
  target: [number, number, number];
  /** Researched Dorohedoro color swatches for this character/prop */
  swatches: ColorSwatch[];
}

export const DEFAULT_RIGHT_PANE_LINES = [
  'Hover an object to',
  'see what it inspects.',
  'Click to zoom in.',
];

export const DIORAMA_HOTSPOTS: DioramaHotspot[] = [
  {
    id: 'nikaido',
    shortLabel: 'Nikaido',
    title: 'Nikaido & Horned Head',
    jpTitle: 'ニカイドウ',
    tag: 'CHARACTER • HUNGRY BUG OWNER',
    prefixes: ['Nikaido_', 'Horned_Head_'],
    paneLines: [
      'NIKAIDO',
      'Holding the horned',
      'snowman head.',
      'Click to inspect.',
    ],
    description:
      'Owner and head chef of the Hungry Bug gyoza diner. Bundled in a heavy utility winter parka with firewood strapped across her backpack, she raises a horned devil-style snowman head—only to watch Kaiman try to replace it with a giant snow gyoza.',
    camPos: [-2.8, 2.35, 4.35],
    target: [-0.88, 1.65, 0.1],
    swatches: [
      { label: 'Blonde Bob', hex: '#EBC460' },
      { label: 'Winter Parka', hex: '#D4B374' },
      { label: 'Olive Pack', hex: '#3B4439' },
      { label: 'Carrot Nose', hex: '#DF6820' },
    ],
  },
  {
    id: 'kaiman',
    shortLabel: 'Kaiman',
    title: 'Kaiman & Snow Gyoza',
    jpTitle: 'カイマン',
    tag: 'CHARACTER • GYOZA FANATIC',
    prefixes: ['Kaiman_', 'Giant_Snow_Gyoza'],
    paneLines: [
      'KAIMAN',
      'Lowering a giant',
      'pleated snow gyoza.',
      'Click to inspect.',
    ],
    description:
      'Wearing his iconic dark moss-olive military gas mask, spiky hair, bulky quilted puffer jacket, tactical rucksack, and streetwear high-tops, Kaiman insists on crowning their snowman with an oversized 11-pleat snow gyoza.',
    camPos: [2.1, 2.45, 4.45],
    target: [0.5, 1.75, 0.05],
    swatches: [
      { label: 'Gas Mask', hex: '#243022' },
      { label: 'Ash Puffer', hex: '#CDD4C8' },
      { label: 'Dark Pants', hex: '#1D1F23' },
      { label: 'Knee Pad', hex: '#887E66' },
    ],
  },
  {
    id: 'snowman',
    shortLabel: 'Snowman',
    title: 'Hungry Bug Snowman',
    jpTitle: '雪だるま',
    tag: 'CENTERPIECE • CH. 151',
    prefixes: ['Snowman_'],
    paneLines: [
      'HUNGRY BUG SNOWMAN',
      'Apron, serving ladle',
      '& metal spatula arms.',
      'Click to inspect.',
    ],
    description:
      'Dressed in Nikaido’s flour-dusted Hungry Bug kitchen apron complete with front pouch and dangling ties, armed with a brushed-steel ladle and wide turner spatula while waiting to see which head wins.',
    camPos: [-0.45, 1.85, 3.85],
    target: [0.0, 1.18, 0.25],
    swatches: [
      { label: 'Frost Snow', hex: '#F2F7FC' },
      { label: 'Ice Shadow', hex: '#9BB9D8' },
      { label: 'Canvas Apron', hex: '#E6DFD0' },
      { label: 'Steel Utensils', hex: '#B8C0C8' },
    ],
  },
  {
    id: 'kamakura',
    shortLabel: 'Kamakura',
    title: 'Snow Kamakura & Wok',
    jpTitle: 'かまくら',
    tag: 'SHELTER • WINTER CAMP',
    prefixes: ['Kamakura_'],
    paneLines: [
      'SNOW KAMAKURA',
      'Cozy snow hut with',
      'wok, stump & jar.',
      'Click to inspect.',
    ],
    description:
      'A carved Japanese snow dome glowing softly from within. Inside sits a rough cedar chopping stump topped with a seasoned cast-iron wok, a glass jar of sauce, and a twine-bound bundle of firewood.',
    camPos: [1.25, 1.75, 3.75],
    target: [1.45, 1.02, -0.2],
    swatches: [
      { label: 'Hearth Glow', hex: '#FF9B40' },
      { label: 'Cast Iron', hex: '#1F2227' },
      { label: 'Cedar Bark', hex: '#6A482F' },
      { label: 'Amber Sauce', hex: '#BA6620' },
    ],
  },
  {
    id: 'snowfort',
    shortLabel: 'Snow Fort',
    title: 'Snow Shovel & Brick Wall',
    jpTitle: '雪の壁',
    tag: 'ENVIRONMENT • LEFT FLANK',
    prefixes: ['Snow_Shovel_', 'Snow_Brick_'],
    paneLines: [
      'SNOW FORT & SHOVEL',
      'Rust-red scoop &',
      'hand-cut snow bricks.',
      'Click to inspect.',
    ],
    description:
      'An industrial rust-red snow shovel planted beside a half-built staggered wall of hand-cut snow blocks—adding Q Hayashida’s signature weathered utility contrast against the crisp blue-white drifts.',
    camPos: [-3.55, 2.0, 3.85],
    target: [-1.72, 1.15, -0.1],
    swatches: [
      { label: 'Rust Scoop', hex: '#963C32' },
      { label: 'Wood Shaft', hex: '#8C6B4B' },
      { label: 'Snow Bricks', hex: '#E6F0FA' },
      { label: 'Walnut Plinth', hex: '#2E1F16' },
    ],
  },
];

export function matchHotspotByObjectName(name: string): DioramaHotspot | null {
  for (const spot of DIORAMA_HOTSPOTS) {
    for (const prefix of spot.prefixes) {
      if (name.startsWith(prefix)) {
        return spot;
      }
    }
  }
  return null;
}
