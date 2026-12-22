import { BookOpen, Download, MapPin, Trash2 } from 'lucide-react';
import type { SavedDraft } from '../types/story';
import { countWords } from '../utils/storyUtils';

interface LibraryShelfProps {
  drafts: SavedDraft[];
  onOpenDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onExportDraft: (draft: SavedDraft) => void;
}

export function LibraryShelf({
  drafts,
  onOpenDraft,
  onDeleteDraft,
  onExportDraft,
}: LibraryShelfProps) {
  return (
    <section
      id="library"
      aria-labelledby="library-heading"
      className="scroll-mt-20 border-t border-[#141619]/[0.09] pt-14"
    >
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <div className="space-y-1">
          <h2
            id="library-heading"
            className="font-display text-2xl font-medium tracking-tight text-[#141619] md:text-3xl"
          >
            Saved Library
          </h2>
          <p className="text-sm text-[#525866]">
            Openings saved in this browser so you can return, edit, or narrate them anytime.
          </p>
        </div>
        {drafts.length > 0 && (
          <span className="text-xs font-medium text-[#525866] tabular-nums whitespace-nowrap">
            {drafts.length} {drafts.length === 1 ? 'opening' : 'openings'}
          </span>
        )}
      </div>

      {drafts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#141619]/[0.09] bg-white px-6 py-14 text-center">
          <BookOpen className="h-6 w-6 text-[#6B7280]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#141619]">
            No saved openings yet
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#525866]">
            Click “Save draft” inside the manuscript sheet to keep a favorite opening paragraph and its scene photograph here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {drafts.map((draft) => (
            <article
              key={draft.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#141619]/[0.09] bg-white"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAECEF]">
                <img
                  src={draft.imageUrl}
                  alt={draft.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-lg font-medium leading-snug text-[#141619]">
                  {draft.title}
                </h3>
                <p className="mt-1 text-xs text-[#525866] tabular-nums">
                  {draft.mood} · {draft.style} · {countWords(draft.openingParagraph)} words
                </p>
                {draft.anchoredPlace && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-[#1D4ED8]">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{draft.anchoredPlace.name}</span>
                  </p>
                )}
                <p className="mt-3 mb-5 line-clamp-3 font-literary text-sm leading-relaxed text-[#374151]">
                  {draft.openingParagraph}
                </p>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#141619]/[0.07] pt-4">
                  <button
                    type="button"
                    onClick={() => onOpenDraft(draft)}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    aria-label={`Open saved draft "${draft.title}"`}
                  >
                    Open in studio
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onExportDraft(draft)}
                      aria-label={`Download "${draft.title}" as markdown`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#525866] transition-colors hover:bg-[#F6F7F9] hover:text-[#141619] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(draft.id)}
                      aria-label={`Delete saved draft "${draft.title}"`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#525866] transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
