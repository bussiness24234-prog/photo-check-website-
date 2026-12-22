import type {
  NarrativePov,
  NarrativeStyle,
  StarterScene,
  VoiceOption,
} from '../types/story';

export const NARRATIVE_STYLES: NarrativeStyle[] = [
  'Literary',
  'Noir',
  'Gothic',
  'Speculative',
  'Lyrical',
  'Minimalist',
];

export const NARRATIVE_POVS: NarrativePov[] = [
  'Third person limited',
  'First person',
  'Second person',
];

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'Charon', label: 'Charon', descriptor: 'Deep, measured' },
  { id: 'Kore', label: 'Kore', descriptor: 'Warm, poised' },
  { id: 'Zephyr', label: 'Zephyr', descriptor: 'Soft, reflective' },
  { id: 'Fenrir', label: 'Fenrir', descriptor: 'Bold, dramatic' },
  { id: 'Puck', label: 'Puck', descriptor: 'Crisp, intimate' },
];

export const STARTER_SCENES: StarterScene[] = [
  {
    id: 'lighthouse',
    label: 'Coastal Lighthouse',
    shortLabel: 'Lighthouse',
    imageUrl: '/src/assets/images/scene_lighthouse_fog_1797935050408.jpg',
    alt: 'A solitary stone lighthouse on dark sea cliffs surrounded by drifting coastal fog at blue hour.',
    defaultStyle: 'Literary',
    defaultPov: 'Third person limited',
    defaultSearchQuery: 'historic Scottish cliff lighthouse',
    seedAnalysis: {
      title: 'The Salt Keeper’s Watch',
      mood: 'Melancholic, brisk, expectant',
      lighting: 'Blue-hour dusk pierced by one steady amber beam',
      atmosphereSummary:
        'Salt mist presses inland across wet basalt while the lantern holds a narrow truce between sea and dark. The scene carries the quiet vigilance of a place long accustomed to waiting.',
      sensoryCues: [
        'Low rhythmic swell knocking against submerged slate',
        'Damp peat, kelp, and faint kerosene warmth at the doorway',
        'Fine sea spray stiffening wool coat cuffs',
      ],
      openingParagraph:
        'The fog arrived before the tide turned, erasing the headland mile by mile until only the tower’s stone ribs remained above the slate water. Inside the watch room, Arthur trimmed the wick a quarter-turn lower than the ledger instructed; the mail boat had not sounded its horn since Tuesday, and he had begun to think the bright amber sweep belonged more to memory than to any captain searching for shelter. Still, when the brass gear clicked past north, a faint second light seemed to answer from somewhere beneath the cliff wall—steady, unhurried, and far too close to the rocks.',
      narrationDirection:
        'Quiet, reflective literary narrator with unhurried pacing and subtle tension on the final clause',
      suggestedVoice: 'Charon',
      settingSearchQuery: 'historic Scottish cliff lighthouse',
    },
  },
  {
    id: 'kyoto-alley',
    label: 'Lantern Alley',
    shortLabel: 'Alleyway',
    imageUrl: '/src/assets/images/scene_kyoto_alley_1797935051828.jpg',
    alt: 'A narrow rain-slicked wooden alleyway in historic Kyoto after dusk, lit by warm paper lanterns.',
    defaultStyle: 'Noir',
    defaultPov: 'First person',
    defaultSearchQuery: 'historic lantern alley Kyoto',
    seedAnalysis: {
      title: 'After the Last Umbrella',
      mood: 'Hushed, nostalgic, watchful',
      lighting: 'Warm paper lanterns mirrored against indigo wet stone',
      atmosphereSummary:
        'Rain has rinsed the lane empty, turning dark cedar walls and cobbles into quiet mirrors. An unattended umbrella hints at someone who stepped inside only moments before.',
      sensoryCues: [
        'Dripping cedar eaves ticking into stone drainage channels',
        'Wet cypress wood, incense ash, and cool night air',
        'Smooth rain-polished cobbles humming softly underfoot',
      ],
      openingParagraph:
        'By the time I reached the bend, every shutter along the lane had been drawn tight except for the paper lamp beneath the third eaves. My coat still held the heat of the station crowd, though here the only witness was a blue umbrella leaned carefully against the cedar slats, beaded with rain as if its owner meant to return before the puddles settled. I had come carrying a letter addressed to a man who no longer answered at this door, yet the alley smelled faintly of roasted tea and fresh cedar—and from somewhere behind the lattice, a latch slid back an inch.',
      narrationDirection:
        'Intimate, low-voiced nocturnal storytelling with gentle pauses between sensory phrases',
      suggestedVoice: 'Kore',
      settingSearchQuery: 'historic lantern alley Kyoto',
    },
  },
  {
    id: 'observatory',
    label: 'High-Desert Dome',
    shortLabel: 'Observatory',
    imageUrl: '/src/assets/images/scene_desert_observatory_1797935051629.jpg',
    alt: 'A weathered whitewashed astronomical observatory dome on a high-desert plateau at twilight.',
    defaultStyle: 'Speculative',
    defaultPov: 'Third person limited',
    defaultSearchQuery: 'desert astronomical observatory',
    seedAnalysis: {
      title: 'Hours Before Meridian',
      mood: 'Solitary, austere, quietly wonderstruck',
      lighting: 'Fading rose-violet horizon opposite one warm open doorway',
      atmosphereSummary:
        'Thin mountain air and peeling iron give the ridge an outpost stillness. The open slit in the dome turns the entire plateau into a listening post aimed at an empty sky.',
      sensoryCues: [
        'Fine gravel crunching in a dry, cooling evening wind',
        'Crushed sagebrush and warm dust lifting off the limestone',
        'Steel door hinges ticking as the temperature drops',
      ],
      openingParagraph:
        'Nobody bothered to repaint the dome after the university stopped sending graduate crews up the switchbacks, so rust had traced the shape of an old coastline across its steel ribs. At dusk, when the last ridge turned the color of bruised plums, Nadia propped the iron door open and waited for the air inside to match the desert outside. Her notebook already held eleven nights of the same drifting coordinate—nothing bright enough for the catalogs, nothing erratic enough for weather—just a patient pulse returning every forty-two minutes from a patch of sky that insisted nothing was there.',
      narrationDirection:
        'Composed, curious, slightly hushed speculative narrator evoking vast open night air',
      suggestedVoice: 'Zephyr',
      settingSearchQuery: 'desert astronomical observatory',
    },
  },
  {
    id: 'greenhouse',
    label: 'Glass Conservatory',
    shortLabel: 'Conservatory',
    imageUrl: '/src/assets/images/scene_greenhouse_morning_1797935052840.jpg',
    alt: 'An overgrown Victorian glasshouse conservatory in morning light with an open notebook and teacup.',
    defaultStyle: 'Gothic',
    defaultPov: 'Second person',
    defaultSearchQuery: 'Victorian botanical glasshouse',
    seedAnalysis: {
      title: 'Notes Left Under Glass',
      mood: 'Serene, uncanny, overgrown',
      lighting: 'Diffused pale morning light filtered through beaded condensation',
      atmosphereSummary:
        'Iron arches struggle gently beneath decades of fern and vine, sealing a humid pocket of stillness from the outside season. An open ledger and teacup imply a morning interrupted.',
      sensoryCues: [
        'Occasional heavy droplets slapping broad fern leaves',
        'Warm damp loam, bruised ivy, and cooling bergamot tea',
        'Sweating glass and rust-pitted wrought iron beneath the wrist',
      ],
      openingParagraph:
        'You push the iron door just far enough to slip inside, and the outside morning vanishes behind a wall of warm earth and old glass. Condensation runs down the arched panes in slow grey seams, turning the orchard beyond into smeared watercolor. Someone has left a leather ledger pinned open by a fountain pen on the wrought-iron table beside a cup of tea no longer steaming, its porcelain rim dusted with pale pollen. At the center of the page, in narrow slanted ink, a single line stops mid-sentence—warning you not to trust what blooms before the frost breaks.',
      narrationDirection:
        'Poised, slightly mysterious literary voice with crisp diction and lingering suspense',
      suggestedVoice: 'Puck',
      settingSearchQuery: 'Victorian botanical glasshouse',
    },
  },
];
