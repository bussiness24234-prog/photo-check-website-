export type NarrativeStyle =
  | 'Literary'
  | 'Noir'
  | 'Gothic'
  | 'Speculative'
  | 'Lyrical'
  | 'Minimalist';

export type NarrativePov =
  | 'First person'
  | 'Third person limited'
  | 'Second person';

export type VoiceId = 'Charon' | 'Kore' | 'Zephyr' | 'Fenrir' | 'Puck';

export interface VoiceOption {
  id: VoiceId;
  label: string;
  descriptor: string;
}

export interface StarterScene {
  id: string;
  label: string;
  shortLabel: string;
  imageUrl: string;
  alt: string;
  defaultStyle: NarrativeStyle;
  defaultPov: NarrativePov;
  defaultSearchQuery: string;
  seedAnalysis: StoryAnalysis;
}

export interface StoryAnalysis {
  title: string;
  mood: string;
  lighting: string;
  atmosphereSummary: string;
  sensoryCues: string[];
  openingParagraph: string;
  narrationDirection: string;
  suggestedVoice: VoiceId;
  settingSearchQuery: string;
}

export interface AnchoredPlace {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  googleMapsUri?: string;
}

export interface SavedDraft {
  id: string;
  title: string;
  mood: string;
  lighting: string;
  atmosphereSummary: string;
  sensoryCues: string[];
  openingParagraph: string;
  style: NarrativeStyle;
  pov: NarrativePov;
  voice: VoiceId;
  narrationDirection: string;
  settingSearchQuery: string;
  imageUrl: string;
  imageLabel: string;
  anchoredPlace: AnchoredPlace | null;
  updatedAt: string;
}
