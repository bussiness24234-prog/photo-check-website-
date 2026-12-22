import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  Loader2,
  MapPin,
  Pause,
  PencilLine,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { VOICE_OPTIONS } from '../data/starterScenes';
import type {
  AnchoredPlace,
  NarrativePov,
  NarrativeStyle,
  StoryAnalysis,
  VoiceId,
} from '../types/story';
import {
  countWords,
  estimateNarrationSeconds,
  formatDuration,
} from '../utils/storyUtils';

interface ManuscriptSheetProps {
  analysis: StoryAnalysis | null;
  style: NarrativeStyle;
  pov: NarrativePov;
  voice: VoiceId;
  anchoredPlace: AnchoredPlace | null;
  isAnalyzing: boolean;
  isContinuing: boolean;
  isSavedCurrent: boolean;
  errorMessage: string | null;
  narrationState: 'idle' | 'loading' | 'playing' | 'paused';
  narrationError: string | null;
  audioCurrentTime: number;
  audioDuration: number;
  hasCachedAudio: boolean;
  onVoiceChange: (voice: VoiceId) => void;
  onDirectionChange: (direction: string) => void;
  onTitleChange: (title: string) => void;
  onOpeningChange: (text: string) => void;
  onClearAnchor: () => void;
  onReadAloud: () => void;
  onReplayAudio: () => void;
  onSeekAudio: (time: number) => void;
  onRegenerate: () => void;
  onContinue: () => void;
  onSaveDraft: () => void;
  onExportMarkdown: () => void;
  onDismissError: () => void;
  onJumpToAtlas: () => void;
}

export function ManuscriptSheet({
  analysis,
  style,
  pov,
  voice,
  anchoredPlace,
  isAnalyzing,
  isContinuing,
  isSavedCurrent,
  errorMessage,
  narrationState,
  narrationError,
  audioCurrentTime,
  audioDuration,
  hasCachedAudio,
  onVoiceChange,
  onDirectionChange,
  onTitleChange,
  onOpeningChange,
  onClearAnchor,
  onReadAloud,
  onReplayAudio,
  onSeekAudio,
  onRegenerate,
  onContinue,
  onSaveDraft,
  onExportMarkdown,
  onDismissError,
  onJumpToAtlas,
}: ManuscriptSheetProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const wordCount = analysis ? countWords(analysis.openingParagraph) : 0;
  const estSeconds = analysis ? estimateNarrationSeconds(analysis.openingParagraph) : 0;
  const displayDuration = audioDuration > 0 ? audioDuration : estSeconds;
  const paragraphs = analysis
    ? analysis.openingParagraph.split(/\n{2,}/).filter((p) => p.trim().length > 0)
    : [];

  const handleCopy = async () => {
    if (!analysis) return;
    const text = `${analysis.title}\n\n${analysis.openingParagraph}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable; silent ignore
    }
  };

  if (isAnalyzing) {
    return (
      <section
        aria-label="Manuscript sheet loading"
        aria-busy="true"
        className="flex min-h-[540px] flex-col justify-between rounded-xl border border-[#141619]/[0.09] bg-white p-7 md:p-10"
      >
        <div className="space-y-6">
          <div className="h-9 w-2/3 animate-pulse rounded-md bg-[#EAECEF]" />
          <div className="h-4 w-1/2 animate-pulse rounded-md bg-[#F0F2F5]" />
          <div className="space-y-3 pt-6">
            <div className="h-4 w-full animate-pulse rounded bg-[#F0F2F5]" />
            <div className="h-4 w-[96%] animate-pulse rounded bg-[#F0F2F5]" />
            <div className="h-4 w-[92%] animate-pulse rounded bg-[#F0F2F5]" />
            <div className="h-4 w-[84%] animate-pulse rounded bg-[#F0F2F5]" />
            <div className="h-4 w-[65%] animate-pulse rounded bg-[#F0F2F5]" />
          </div>
        </div>
        <p className="text-sm text-[#525866]">
          Analyzing mood, light, and sensory texture before drafting your opening paragraph…
        </p>
      </section>
    );
  }

  if (!analysis) {
    return (
      <section
        aria-label="Manuscript sheet empty state"
        className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-[#141619]/[0.09] bg-white px-8 py-16 text-center"
      >
        <h2 className="font-display text-2xl font-medium tracking-tight text-[#141619]">
          Your opening page awaits a scene
        </h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#525866]">
          Upload a photograph on the left—or choose one of the starter plates—and Folio will read its atmosphere and ghostwrite an opening paragraph ready to be read aloud.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Generated story manuscript"
      className="flex min-h-[520px] flex-col rounded-xl border border-[#141619]/[0.09] bg-white p-6 md:p-8"
    >
      {/* Inline error notice if generation failed */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="text-red-700 hover:text-red-950 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Title & unboxed metadata */}
      <div className="space-y-2.5 border-b border-[#141619]/[0.08] pb-4">
        <div className="flex items-start justify-between gap-4">
          {isEditing ? (
            <input
              type="text"
              value={analysis.title}
              onChange={(e) => onTitleChange(e.target.value)}
              aria-label="Edit story title"
              className="w-full rounded-md border border-[#141619]/[0.15] bg-[#F8F9FA] px-2.5 py-1 font-display text-3xl font-medium tracking-tight text-[#141619]"
            />
          ) : (
            <h2 className="font-display text-3xl font-medium tracking-tight text-[#141619] text-balance md:text-[2.15rem] md:leading-[1.15]">
              {analysis.title}
            </h2>
          )}
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#141619]/[0.12] px-3 py-1.5 text-xs font-medium text-[#141619] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEditing ? 'Done editing' : 'Edit'}</span>
          </button>
        </div>

        {/* Clean unboxed metadata separated by typographic dots */}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#525866] tabular-nums">
          <span>{analysis.mood}</span>
          <span aria-hidden="true">·</span>
          <span>{style}</span>
          <span aria-hidden="true">·</span>
          <span>{pov}</span>
          <span aria-hidden="true">·</span>
          <span>{wordCount} words</span>
          <span aria-hidden="true">·</span>
          <span>~{formatDuration(estSeconds)} read</span>
        </p>

        {/* Optional anchored real-world setting */}
        {anchoredPlace ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#1D4ED8]">
            <button
              type="button"
              onClick={onJumpToAtlas}
              className="inline-flex items-center gap-1.5 font-medium hover:underline cursor-pointer text-left"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Set near {anchoredPlace.name}</span>
            </button>
            <button
              type="button"
              onClick={onClearAnchor}
              className="text-[#525866] hover:text-[#141619] hover:underline cursor-pointer"
            >
              Clear anchor
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onJumpToAtlas}
            className="inline-flex items-start gap-1.5 pt-0.5 text-left text-xs font-medium text-[#525866] transition-colors hover:text-[#1D4ED8] cursor-pointer"
          >
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Explore matching real-world settings on the Atlas</span>
          </button>
        )}
      </div>

      {/* Opening Paragraph prose */}
      <div className="py-5">
        {isEditing ? (
          <textarea
            value={analysis.openingParagraph}
            onChange={(e) => onOpeningChange(e.target.value)}
            rows={7}
            aria-label="Edit opening paragraph"
            className="font-literary w-full rounded-lg border border-[#141619]/[0.15] bg-[#F8F9FA] p-4 text-[17.5px] leading-[1.72] text-[#141619]"
          />
        ) : (
          <div className="space-y-4 font-literary text-[17.5px] leading-[1.72] text-[#1A1D21] max-w-[65ch]">
            {paragraphs.map((para, idx) => (
              <p key={idx} className={idx === 0 ? 'literary-drop-cap' : undefined}>
                {para}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Secondary editorial actions */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-4 text-xs font-medium text-[#525866]">
        <button
          type="button"
          onClick={onContinue}
          disabled={isContinuing}
          className="inline-flex min-h-[34px] items-center gap-1.5 text-[#141619] transition-colors hover:text-[#1D4ED8] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {isContinuing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isContinuing ? 'Continuing…' : 'Continue paragraph'}</span>
        </button>

        <button
          type="button"
          onClick={onRegenerate}
          className="inline-flex min-h-[34px] items-center gap-1.5 transition-colors hover:text-[#141619] cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Rewrite opening</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[34px] items-center gap-1.5 transition-colors hover:text-[#141619] cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy text'}</span>
        </button>

        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex min-h-[34px] items-center gap-1.5 transition-colors hover:text-[#141619] cursor-pointer whitespace-nowrap"
        >
          <Bookmark
            className={`h-3.5 w-3.5 ${isSavedCurrent ? 'fill-[#1D4ED8] text-[#1D4ED8]' : ''}`}
            aria-hidden="true"
          />
          <span>{isSavedCurrent ? 'Saved to library' : 'Save draft'}</span>
        </button>

        <button
          type="button"
          onClick={onExportMarkdown}
          className="inline-flex min-h-[34px] items-center gap-1.5 transition-colors hover:text-[#141619] cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download .md</span>
        </button>
      </div>

      {/* Expressive Read Aloud narration surface */}
      <div className="space-y-4 rounded-xl bg-[#F6F7F9] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReadAloud}
              disabled={narrationState === 'loading'}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer whitespace-nowrap shrink-0"
            >
              {narrationState === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Preparing voice…</span>
                </>
              ) : narrationState === 'playing' ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : narrationState === 'paused' ? (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Read Aloud</span>
                </>
              )}
            </button>

            {hasCachedAudio && narrationState !== 'loading' && (
              <button
                type="button"
                onClick={onReplayAudio}
                aria-label="Replay narration from beginning"
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-[#141619]/[0.12] bg-white text-[#141619] transition-colors hover:bg-[#EAECEF] cursor-pointer shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {narrationState === 'playing' && (
              <div className="flex h-6 items-end gap-1" aria-hidden="true">
                {[0, 0.18, 0.32, 0.12, 0.26].map((delay, idx) => (
                  <span
                    key={idx}
                    className="audio-wave-bar h-5 w-[3px] rounded-full bg-[#1D4ED8]"
                    style={{ animationDelay: `${delay}s` }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="narrator-voice" className="text-xs font-medium text-[#525866] whitespace-nowrap">
              Voice
            </label>
            <select
              id="narrator-voice"
              value={voice}
              onChange={(e) => onVoiceChange(e.target.value as VoiceId)}
              className="min-h-[38px] rounded-lg border border-[#141619]/[0.12] bg-white px-2.5 text-xs font-medium text-[#141619]"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.descriptor}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrubber */}
        {(hasCachedAudio || narrationState === 'playing' || narrationState === 'paused') && (
          <div className="flex items-center gap-3">
            <span className="w-9 text-right text-xs text-[#525866] tabular-nums">
              {formatDuration(audioCurrentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, displayDuration)}
              step={0.1}
              value={Math.min(audioCurrentTime, Math.max(1, displayDuration))}
              onChange={(e) => onSeekAudio(Number(e.target.value))}
              aria-label="Narration playback position"
              className="h-1.5 flex-1 cursor-pointer accent-[#1D4ED8]"
            />
            <span className="w-9 text-xs text-[#525866] tabular-nums">
              {formatDuration(displayDuration)}
            </span>
          </div>
        )}

        {/* Voice delivery tone */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <label
            htmlFor="narration-direction"
            className="text-xs font-medium text-[#525866] whitespace-nowrap shrink-0"
          >
            Delivery tone
          </label>
          <input
            id="narration-direction"
            type="text"
            value={analysis.narrationDirection}
            onChange={(e) => onDirectionChange(e.target.value)}
            maxLength={220}
            className="min-h-[34px] w-full rounded-md border border-[#141619]/[0.1] bg-white px-2.5 text-xs text-[#141619]"
          />
        </div>

        {narrationError && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {narrationError}
          </p>
        )}
      </div>

      {/* Scene Reading: clean unboxed editorial analysis */}
      <div className="mt-6 space-y-3 border-t border-[#141619]/[0.08] pt-5">
        <h3 className="text-sm font-semibold text-[#141619]">Scene reading</h3>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#525866]">Atmosphere &amp; light</p>
            <p className="text-sm leading-relaxed text-[#1A1D21]">
              {analysis.atmosphereSummary}
            </p>
            <p className="text-xs text-[#525866]">{analysis.lighting}</p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#525866]">Sensory notes</p>
            <ul className="space-y-1.5 text-sm leading-relaxed text-[#1A1D21]">
              {analysis.sensoryCues.map((cue, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-[#8B919E]" aria-hidden="true">
                    —
                  </span>
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
