import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ImagePlus, Loader2, RefreshCw, Upload, X } from 'lucide-react';
import {
  NARRATIVE_POVS,
  NARRATIVE_STYLES,
  STARTER_SCENES,
} from '../data/starterScenes';
import type {
  NarrativePov,
  NarrativeStyle,
  StarterScene,
} from '../types/story';

interface ScenePanelProps {
  imageUrl: string | null;
  imageLabel: string;
  activeStarterId: string | null;
  style: NarrativeStyle;
  pov: NarrativePov;
  userNotes: string;
  isAnalyzing: boolean;
  onStyleChange: (style: NarrativeStyle) => void;
  onPovChange: (pov: NarrativePov) => void;
  onUserNotesChange: (notes: string) => void;
  onSelectFile: (file: File) => void;
  onSelectStarter: (scene: StarterScene) => void;
  onClearImage: () => void;
  onGenerate: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export function ScenePanel({
  imageUrl,
  imageLabel,
  activeStarterId,
  style,
  pov,
  userNotes,
  isAnalyzing,
  onStyleChange,
  onPovChange,
  onUserNotesChange,
  onSelectFile,
  onSelectStarter,
  onClearImage,
  onGenerate,
  fileInputRef,
}: ScenePanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const dragDepthRef = useRef(0);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImgFailed(false);
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current -= 1;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setImgFailed(false);
      onSelectFile(file);
    }
  };

  return (
    <section aria-label="Scene image and story controls" className="flex flex-col gap-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        onChange={handleFileChange}
        aria-label="Choose a scene photograph"
      />

      {/* Image Plate */}
      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border transition-colors ${
          isDragging
            ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
            : 'border-[#141619]/[0.1] bg-[#EAECEF]'
        }`}
      >
        {imageUrl && !imgFailed ? (
          <>
            <img
              src={imageUrl}
              alt={imageLabel || 'Uploaded scene photograph'}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pt-10 pb-3.5">
              <p className="truncate text-xs font-medium text-white/95">
                {imageLabel || 'Scene plate'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-1 text-xs font-medium text-[#141619] transition-colors hover:bg-white cursor-pointer whitespace-nowrap"
                  aria-label="Replace scene image"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImgFailed(false);
                    onClearImage();
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-black/55 text-white transition-colors hover:bg-black/80 cursor-pointer"
                  aria-label="Remove current image"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center transition-colors hover:bg-[#E3E6EB]/70 cursor-pointer"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#141619] shadow-sm">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#141619]">
                Drop a photograph or click to upload
              </p>
              <p className="text-xs text-[#525866]">
                PNG, JPG, WebP, or GIF · analyzed for mood, light, and world
              </p>
            </div>
          </button>
        )}

        {isDragging && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1D4ED8]/15 backdrop-blur-[1px]">
            <div className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] shadow-sm">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Release to load scene</span>
            </div>
          </div>
        )}
      </div>

      {/* Starter scenes row */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#525866]">
          <span className="font-medium text-[#141619]">Sample scenes</span>
          <span>Click any photograph to switch</span>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {STARTER_SCENES.map((scene) => {
            const isSelected = activeStarterId === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  setImgFailed(false);
                  onSelectStarter(scene);
                }}
                aria-label={`Use sample scene: ${scene.label}`}
                aria-pressed={isSelected}
                className={`group overflow-hidden rounded-lg border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20'
                    : 'border-[#141619]/[0.1] hover:border-[#141619]/30'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#E5E7EB]">
                  <img
                    src={scene.imageUrl}
                    alt={scene.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <p
                  className={`px-1.5 py-1.5 text-center text-[11px] font-medium whitespace-nowrap ${
                    isSelected ? 'bg-[#1D4ED8]/[0.06] text-[#1D4ED8]' : 'bg-white text-[#525866]'
                  }`}
                >
                  {scene.shortLabel}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Direction controls */}
      <div className="space-y-3 border-t border-[#141619]/[0.09] pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor="narrative-style"
              className="block text-xs font-medium text-[#525866]"
            >
              Prose style
            </label>
            <select
              id="narrative-style"
              value={style}
              onChange={(e) => onStyleChange(e.target.value as NarrativeStyle)}
              className="min-h-[40px] w-full rounded-lg border border-[#141619]/[0.12] bg-white px-3 text-sm text-[#141619] transition-colors hover:border-[#141619]/30"
            >
              {NARRATIVE_STYLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="narrative-pov"
              className="block text-xs font-medium text-[#525866]"
            >
              Point of view
            </label>
            <select
              id="narrative-pov"
              value={pov}
              onChange={(e) => onPovChange(e.target.value as NarrativePov)}
              className="min-h-[40px] w-full rounded-lg border border-[#141619]/[0.12] bg-white px-3 text-sm text-[#141619] transition-colors hover:border-[#141619]/30"
            >
              {NARRATIVE_POVS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="writer-notes"
            className="block text-xs font-medium text-[#525866]"
          >
            Writer’s cue (optional)
          </label>
          <input
            id="writer-notes"
            type="text"
            value={userNotes}
            maxLength={300}
            onChange={(e) => onUserNotesChange(e.target.value)}
            placeholder="e.g., someone is returning after ten years away"
            className="min-h-[40px] w-full rounded-lg border border-[#141619]/[0.12] bg-white px-3 text-sm text-[#141619] placeholder:text-[#8B919E] transition-colors hover:border-[#141619]/30"
          />
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={!imageUrl || isAnalyzing}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#141619] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2A2E35] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Reading scene &amp; drafting opening…</span>
            </>
          ) : (
            <span>Ghostwrite Opening</span>
          )}
        </button>
      </div>
    </section>
  );
}
