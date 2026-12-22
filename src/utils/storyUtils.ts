import type {
  AnchoredPlace,
  NarrativePov,
  NarrativeStyle,
  SavedDraft,
  StoryAnalysis,
  VoiceId,
} from '../types/story';

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateNarrationSeconds(text: string, wordsPerMinute = 148): number {
  const words = countWords(text);
  if (words === 0) return 0;
  const safeWpm = wordsPerMinute > 0 ? wordsPerMinute : 148;
  return Math.max(1, Math.round((words / safeWpm) * 60));
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCoordinates(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function parseDataUrl(
  dataUrl: string
): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2],
  };
}

export function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced) {
      try {
        return JSON.parse(fenced[1]) as T;
      } catch {
        return null;
      }
    }
    const braceStart = trimmed.indexOf('{');
    const braceEnd = trimmed.lastIndexOf('}');
    if (braceStart !== -1 && braceEnd > braceStart) {
      try {
        return JSON.parse(trimmed.slice(braceStart, braceEnd + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function sanitizeFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'folio-opening';
}

export function buildMarkdownExport(input: {
  title: string;
  mood: string;
  lighting: string;
  style: NarrativeStyle;
  pov: NarrativePov;
  openingParagraph: string;
  sensoryCues: string[];
  anchoredPlace?: AnchoredPlace | null;
}): string {
  const lines: string[] = [
    `# ${input.title.trim() || 'Untitled Opening'}`,
    '',
    `**Style:** ${input.style} · **Point of view:** ${input.pov} · **Mood:** ${input.mood}`,
    `**Lighting:** ${input.lighting}`,
  ];

  if (input.anchoredPlace) {
    lines.push(
      `**Setting Anchor:** ${input.anchoredPlace.name} — ${input.anchoredPlace.address} (${formatCoordinates(input.anchoredPlace.lat, input.anchoredPlace.lng)})`
    );
  }

  lines.push('', '---', '', input.openingParagraph.trim(), '');

  if (input.sensoryCues.length > 0) {
    lines.push('## Sensory Notes', '');
    for (const cue of input.sensoryCues) {
      lines.push(`- ${cue}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function createSavedDraft(input: {
  existingId?: string | null;
  analysis: StoryAnalysis;
  style: NarrativeStyle;
  pov: NarrativePov;
  voice: VoiceId;
  imageUrl: string;
  imageLabel: string;
  anchoredPlace: AnchoredPlace | null;
  now?: Date;
}): SavedDraft {
  const timestamp = (input.now ?? new Date()).toISOString();
  const id =
    input.existingId && input.existingId.trim()
      ? input.existingId
      : `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    title: input.analysis.title.trim() || 'Untitled Opening',
    mood: input.analysis.mood,
    lighting: input.analysis.lighting,
    atmosphereSummary: input.analysis.atmosphereSummary,
    sensoryCues: [...input.analysis.sensoryCues],
    openingParagraph: input.analysis.openingParagraph.trim(),
    style: input.style,
    pov: input.pov,
    voice: input.voice,
    narrationDirection: input.analysis.narrationDirection,
    settingSearchQuery: input.analysis.settingSearchQuery,
    imageUrl: input.imageUrl,
    imageLabel: input.imageLabel,
    anchoredPlace: input.anchoredPlace ? { ...input.anchoredPlace } : null,
    updatedAt: timestamp,
  };
}

export function upsertDraft(drafts: SavedDraft[], draft: SavedDraft): SavedDraft[] {
  const filtered = drafts.filter((item) => item.id !== draft.id);
  return [draft, ...filtered].slice(0, 24);
}

export function removeDraft(drafts: SavedDraft[], id: string): SavedDraft[] {
  return drafts.filter((item) => item.id !== id);
}

export function isQuotaError(error: unknown): boolean {
  if (!error) return false;
  const text =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? `${error.name} ${error.message}`
        : JSON.stringify(error);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError') ||
    /\b429\b/.test(text)
  );
}
