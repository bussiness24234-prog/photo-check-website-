import { useCallback, useEffect, useRef, useState } from 'react';
import { LibraryShelf } from './components/LibraryShelf';
import { ManuscriptSheet } from './components/ManuscriptSheet';
import { ScenePanel } from './components/ScenePanel';
import { SettingAtlas } from './components/SettingAtlas';
import { TopBar } from './components/TopBar';
import { STARTER_SCENES } from './data/starterScenes';
import type {
  AnchoredPlace,
  NarrativePov,
  NarrativeStyle,
  SavedDraft,
  StarterScene,
  StoryAnalysis,
  VoiceId,
} from './types/story';
import {
  buildMarkdownExport,
  createSavedDraft,
  parseDataUrl,
  removeDraft,
  sanitizeFilename,
  upsertDraft,
} from './utils/storyUtils';

const STORAGE_KEY = 'folio.saved_drafts.v1';

function loadSavedDrafts(): SavedDraft[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedDraft[]) : [];
  } catch {
    return [];
  }
}

async function imageUrlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const parsed = parseDataUrl(url);
  if (parsed) return parsed;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not read the selected image file.');
  }
  const blob = await response.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not encode image data.'));
    reader.readAsDataURL(blob);
  });
  const encoded = parseDataUrl(dataUrl);
  if (!encoded) {
    throw new Error('Unsupported image format.');
  }
  return encoded;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export default function App() {
  const initialScene = STARTER_SCENES[0];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});

  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(initialScene.imageUrl);
  const [imageLabel, setImageLabel] = useState(initialScene.label);
  const [activeStarterId, setActiveStarterId] = useState<string | null>(initialScene.id);
  const [style, setStyle] = useState<NarrativeStyle>(initialScene.defaultStyle);
  const [pov, setPov] = useState<NarrativePov>(initialScene.defaultPov);
  const [userNotes, setUserNotes] = useState('');
  const [voice, setVoice] = useState<VoiceId>(initialScene.seedAnalysis.suggestedVoice);
  const [analysis, setAnalysis] = useState<StoryAnalysis | null>(initialScene.seedAnalysis);
  const [anchoredPlace, setAnchoredPlace] = useState<AnchoredPlace | null>(null);
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<SavedDraft[]>(() => loadSavedDrafts());
  const [isSavedCurrent, setIsSavedCurrent] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Audio playback state
  const [narrationState, setNarrationState] = useState<
    'idle' | 'loading' | 'playing' | 'paused'
  >('idle');
  const [narrationError, setNarrationError] = useState<string | null>(null);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);

  // Listen for runtime Google Maps quota events dispatched from main.tsx or SettingAtlas
  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Persist drafts to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      // Storage quota or unavailable; ignore gracefully
    }
  }, [drafts]);

  // Cleanup audio object URLs on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      for (const url of Object.values(audioCacheRef.current)) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const stopAndResetAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setNarrationState('idle');
    setAudioCurrentTime(0);
    setAudioDuration(0);
    setNarrationError(null);
  }, []);

  const currentNarrationKey = analysis
    ? `${voice}::${analysis.narrationDirection.trim()}::${analysis.openingParagraph.trim()}`
    : '';
  const hasCachedAudio =
    Boolean(currentNarrationKey) &&
    Boolean(audioCacheRef.current[currentNarrationKey]) &&
    activeAudioKey === currentNarrationKey;

  const analyzeScene = useCallback(
    async (options?: {
      targetImageUrl?: string;
      targetStyle?: NarrativeStyle;
      targetPov?: NarrativePov;
      targetAnchor?: AnchoredPlace | null;
    }) => {
      const targetUrl = options?.targetImageUrl ?? imageUrl;
      if (!targetUrl) return;

      const useStyle = options?.targetStyle ?? style;
      const usePov = options?.targetPov ?? pov;
      const useAnchor =
        options?.targetAnchor !== undefined ? options.targetAnchor : anchoredPlace;

      stopAndResetAudio();
      setIsAnalyzing(true);
      setErrorMessage(null);
      setIsSavedCurrent(false);

      try {
        const { base64, mimeType } = await imageUrlToBase64(targetUrl);
        const res = await fetch('/api/gemini/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            style: useStyle,
            pov: usePov,
            anchoredPlaceName: useAnchor ? `${useAnchor.name} (${useAnchor.address})` : '',
            userNotes,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not analyze this photograph.');
        }

        const nextAnalysis = data as StoryAnalysis;
        setAnalysis(nextAnalysis);
        setVoice(nextAnalysis.suggestedVoice);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Something went wrong while analyzing your scene.'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [anchoredPlace, imageUrl, pov, stopAndResetAudio, style, userNotes]
  );

  const handleSelectFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setErrorMessage('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        setImageUrl(dataUrl);
        setImageLabel(file.name);
        setActiveStarterId(null);
        setCurrentDraftId(null);
        setAnchoredPlace(null);
        setIsSavedCurrent(false);
        void analyzeScene({ targetImageUrl: dataUrl, targetAnchor: null });
      };
      reader.onerror = () => {
        setErrorMessage('Unable to read the uploaded file.');
      };
      reader.readAsDataURL(file);
    },
    [analyzeScene]
  );

  const handleSelectStarter = useCallback(
    (scene: StarterScene) => {
      stopAndResetAudio();
      setImageUrl(scene.imageUrl);
      setImageLabel(scene.label);
      setActiveStarterId(scene.id);
      setCurrentDraftId(null);
      setStyle(scene.defaultStyle);
      setPov(scene.defaultPov);
      setVoice(scene.seedAnalysis.suggestedVoice);
      setAnalysis(scene.seedAnalysis);
      setAnchoredPlace(null);
      setErrorMessage(null);
      setIsSavedCurrent(false);
    },
    [stopAndResetAudio]
  );

  const handleClearImage = useCallback(() => {
    stopAndResetAudio();
    setImageUrl(null);
    setImageLabel('');
    setActiveStarterId(null);
    setCurrentDraftId(null);
    setAnalysis(null);
    setAnchoredPlace(null);
    setErrorMessage(null);
    setIsSavedCurrent(false);
  }, [stopAndResetAudio]);

  const handleContinueParagraph = useCallback(async () => {
    if (!analysis) return;
    stopAndResetAudio();
    setIsContinuing(true);
    setErrorMessage(null);
    setIsSavedCurrent(false);

    try {
      const res = await fetch('/api/gemini/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentStory: analysis.openingParagraph,
          title: analysis.title,
          mood: analysis.mood,
          style,
          pov,
          anchoredPlaceName: anchoredPlace ? anchoredPlace.name : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not continue the story.');
      }
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              openingParagraph: `${prev.openingParagraph.trim()}\n\n${String(data.nextParagraph).trim()}`,
            }
          : prev
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate the next paragraph.'
      );
    } finally {
      setIsContinuing(false);
    }
  }, [analysis, anchoredPlace, pov, stopAndResetAudio, style]);

  const attachAudioListeners = useCallback((audio: HTMLAudioElement) => {
    audio.ontimeupdate = () => setAudioCurrentTime(audio.currentTime);
    audio.onloadedmetadata = () => setAudioDuration(audio.duration || 0);
    audio.onended = () => {
      setNarrationState('idle');
      setAudioCurrentTime(0);
    };
    audio.onerror = () => {
      setNarrationState('idle');
      setNarrationError('Audio playback could not start. Please try again.');
    };
  }, []);

  const handleReadAloud = useCallback(async () => {
    if (!analysis) return;
    setNarrationError(null);

    // Toggle pause / resume if active track matches
    if (activeAudioKey === currentNarrationKey && audioRef.current) {
      if (narrationState === 'playing') {
        audioRef.current.pause();
        setNarrationState('paused');
        return;
      }
      if (narrationState === 'paused') {
        await audioRef.current.play();
        setNarrationState('playing');
        return;
      }
    }

    // Check cache first
    const cachedUrl = audioCacheRef.current[currentNarrationKey];
    if (cachedUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      attachAudioListeners(audio);
      audio.src = cachedUrl;
      audio.currentTime = 0;
      setActiveAudioKey(currentNarrationKey);
      await audio.play();
      setNarrationState('playing');
      return;
    }

    // Synthesize expressive voice via server TTS route
    setNarrationState('loading');
    try {
      const res = await fetch('/api/gemini/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: analysis.openingParagraph,
          voice,
          direction: analysis.narrationDirection,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not synthesize narration audio.');
      }

      const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      audioCacheRef.current[currentNarrationKey] = blobUrl;

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      attachAudioListeners(audio);
      audio.src = blobUrl;
      audio.currentTime = 0;
      setActiveAudioKey(currentNarrationKey);
      await audio.play();
      setNarrationState('playing');
    } catch (err) {
      setNarrationState('idle');
      setNarrationError(
        err instanceof Error
          ? err.message
          : 'Unable to prepare expressive narration right now.'
      );
    }
  }, [
    activeAudioKey,
    analysis,
    attachAudioListeners,
    currentNarrationKey,
    narrationState,
    voice,
  ]);

  const handleReplayAudio = useCallback(async () => {
    if (!audioRef.current || activeAudioKey !== currentNarrationKey) return;
    audioRef.current.currentTime = 0;
    setAudioCurrentTime(0);
    await audioRef.current.play();
    setNarrationState('playing');
  }, [activeAudioKey, currentNarrationKey]);

  const handleSeekAudio = useCallback((time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setAudioCurrentTime(time);
  }, []);

  const handleSaveDraft = useCallback(() => {
    if (!analysis || !imageUrl) return;
    const draft = createSavedDraft({
      existingId: currentDraftId,
      analysis,
      style,
      pov,
      voice,
      imageUrl,
      imageLabel,
      anchoredPlace,
    });
    setCurrentDraftId(draft.id);
    setDrafts((prev) => upsertDraft(prev, draft));
    setIsSavedCurrent(true);
  }, [analysis, anchoredPlace, currentDraftId, imageLabel, imageUrl, pov, style, voice]);

  const triggerMarkdownDownload = useCallback(
    (payload: Parameters<typeof buildMarkdownExport>[0]) => {
      const markdown = buildMarkdownExport(payload);
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sanitizeFilename(payload.title)}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    []
  );

  const handleExportCurrent = useCallback(() => {
    if (!analysis) return;
    triggerMarkdownDownload({
      title: analysis.title,
      mood: analysis.mood,
      lighting: analysis.lighting,
      style,
      pov,
      openingParagraph: analysis.openingParagraph,
      sensoryCues: analysis.sensoryCues,
      anchoredPlace,
    });
  }, [analysis, anchoredPlace, pov, style, triggerMarkdownDownload]);

  const handleOpenDraft = useCallback(
    (draft: SavedDraft) => {
      stopAndResetAudio();
      setCurrentDraftId(draft.id);
      setImageUrl(draft.imageUrl);
      setImageLabel(draft.imageLabel);
      setActiveStarterId(null);
      setStyle(draft.style);
      setPov(draft.pov);
      setVoice(draft.voice);
      setAnchoredPlace(draft.anchoredPlace);
      setAnalysis({
        title: draft.title,
        mood: draft.mood,
        lighting: draft.lighting,
        atmosphereSummary: draft.atmosphereSummary,
        sensoryCues: draft.sensoryCues,
        openingParagraph: draft.openingParagraph,
        narrationDirection: draft.narrationDirection,
        suggestedVoice: draft.voice,
        settingSearchQuery: draft.settingSearchQuery,
      });
      setIsSavedCurrent(true);
      setErrorMessage(null);
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
    },
    [stopAndResetAudio]
  );

  const handleDeleteDraft = useCallback(
    (id: string) => {
      setDrafts((prev) => removeDraft(prev, id));
      if (currentDraftId === id) {
        setCurrentDraftId(null);
        setIsSavedCurrent(false);
      }
    },
    [currentDraftId]
  );

  const handleAnchorAndRewrite = useCallback(
    (place: AnchoredPlace) => {
      setAnchoredPlace(place);
      setIsSavedCurrent(false);
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
      void analyzeScene({ targetAnchor: place });
    },
    [analyzeScene]
  );

  const jumpToAtlas = useCallback(() => {
    document.getElementById('atlas')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#141619]">
      {/* Demo Key Case A runtime quota notice */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopBar
        onUploadClick={() => fileInputRef.current?.click()}
        libraryCount={drafts.length}
      />

      <main className="mx-auto max-w-[1320px] px-5 pb-20 pt-6 md:px-8 md:pt-8">
        {/* Compact editorial intro */}
        <section id="studio" className="scroll-mt-24">
          <div className="mb-6 max-w-2xl space-y-2">
            <h1 className="font-display text-3xl font-medium tracking-tight text-[#141619] text-balance sm:text-4xl md:text-[2.45rem] md:leading-[1.12]">
              Turn a single photograph into an opening page.
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#525866] md:text-[15px]">
              Upload any image to analyze its mood, lighting, and sensory texture, then ghostwrite a story opening and listen to it narrated aloud.
            </p>
          </div>

          {/* Primary two-column workbench */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 items-start">
            <div className="lg:col-span-5">
              <ScenePanel
                imageUrl={imageUrl}
                imageLabel={imageLabel}
                activeStarterId={activeStarterId}
                style={style}
                pov={pov}
                userNotes={userNotes}
                isAnalyzing={isAnalyzing}
                onStyleChange={(s) => {
                  setStyle(s);
                  setIsSavedCurrent(false);
                }}
                onPovChange={(p) => {
                  setPov(p);
                  setIsSavedCurrent(false);
                }}
                onUserNotesChange={setUserNotes}
                onSelectFile={handleSelectFile}
                onSelectStarter={handleSelectStarter}
                onClearImage={handleClearImage}
                onGenerate={() => void analyzeScene()}
                fileInputRef={fileInputRef}
              />
            </div>

            <div className="lg:col-span-7">
              <ManuscriptSheet
                analysis={analysis}
                style={style}
                pov={pov}
                voice={voice}
                anchoredPlace={anchoredPlace}
                isAnalyzing={isAnalyzing}
                isContinuing={isContinuing}
                isSavedCurrent={isSavedCurrent}
                errorMessage={errorMessage}
                narrationState={narrationState}
                narrationError={narrationError}
                audioCurrentTime={audioCurrentTime}
                audioDuration={audioDuration}
                hasCachedAudio={hasCachedAudio}
                onVoiceChange={(v) => {
                  setVoice(v);
                  setNarrationError(null);
                  if (narrationState === 'playing') {
                    audioRef.current?.pause();
                    setNarrationState('idle');
                  }
                }}
                onDirectionChange={(direction) => {
                  setAnalysis((prev) =>
                    prev ? { ...prev, narrationDirection: direction } : prev
                  );
                }}
                onTitleChange={(title) => {
                  setAnalysis((prev) => (prev ? { ...prev, title } : prev));
                  setIsSavedCurrent(false);
                }}
                onOpeningChange={(openingParagraph) => {
                  setAnalysis((prev) =>
                    prev ? { ...prev, openingParagraph } : prev
                  );
                  setIsSavedCurrent(false);
                }}
                onClearAnchor={() => setAnchoredPlace(null)}
                onReadAloud={() => void handleReadAloud()}
                onReplayAudio={() => void handleReplayAudio()}
                onSeekAudio={handleSeekAudio}
                onRegenerate={() => void analyzeScene()}
                onContinue={() => void handleContinueParagraph()}
                onSaveDraft={handleSaveDraft}
                onExportMarkdown={handleExportCurrent}
                onDismissError={() => setErrorMessage(null)}
                onJumpToAtlas={jumpToAtlas}
              />
            </div>
          </div>
        </section>

        {/* Interactive Google Maps Setting Atlas */}
        <div className="mt-16">
          <SettingAtlas
            suggestedQuery={
              analysis?.settingSearchQuery || initialScene.defaultSearchQuery
            }
            anchoredPlace={anchoredPlace}
            onAnchorPlace={(place) => {
              setAnchoredPlace(place);
              setIsSavedCurrent(false);
            }}
            onAnchorAndRewrite={handleAnchorAndRewrite}
          />
        </div>

        {/* Saved Library Shelf */}
        <div className="mt-16">
          <LibraryShelf
            drafts={drafts}
            onOpenDraft={handleOpenDraft}
            onDeleteDraft={handleDeleteDraft}
            onExportDraft={(draft) =>
              triggerMarkdownDownload({
                title: draft.title,
                mood: draft.mood,
                lighting: draft.lighting,
                style: draft.style,
                pov: draft.pov,
                openingParagraph: draft.openingParagraph,
                sensoryCues: draft.sensoryCues,
                anchoredPlace: draft.anchoredPlace,
              })
            }
          />
        </div>
      </main>

      <footer className="border-t border-[#141619]/[0.08] py-8">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-3 px-5 text-xs text-[#525866] sm:flex-row sm:items-center md:px-8">
          <p>Folio — Visual creative writing &amp; narration studio</p>
          <p>
            Maps data &amp; place search via{' '}
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[#141619]"
            >
              Google Maps Platform
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
