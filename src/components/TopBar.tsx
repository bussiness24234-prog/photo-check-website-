import { Upload } from 'lucide-react';

interface TopBarProps {
  onUploadClick: () => void;
  libraryCount: number;
}

export function TopBar({ onUploadClick, libraryCount }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#141619]/[0.08] bg-[#F6F7F9]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-5 md:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#studio"
          className="font-display text-2xl font-semibold tracking-tight text-[#141619] whitespace-nowrap shrink-0"
        >
          Folio
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-[#525866] sm:flex"
        >
          <a
            href="#studio"
            className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Studio
          </a>
          <a
            href="#atlas"
            className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Atlas
          </a>
          <a
            href="#library"
            className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            {libraryCount > 0 ? `Library (${libraryCount})` : 'Library'}
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#141619] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2A2E35] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Upload Image</span>
          </button>
        </div>
      </div>
    </header>
  );
}
