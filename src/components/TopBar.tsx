import type { ViewMode } from '../types';

interface TopBarProps {
  view: ViewMode;
  onNavigate: (view: ViewMode) => void;
}

export function TopBar({ view, onNavigate }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#fcf9f6]/95 backdrop-blur-sm border-b border-[#e7ddd2] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="font-serif text-2xl sm:text-[26px] font-semibold tracking-[0.14em] text-[#342923] whitespace-nowrap shrink-0 hover:text-[#9f6369] transition-colors"
        >
          SILEVA STORE
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6b5b51]">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className={`whitespace-nowrap shrink-0 pb-0.5 border-b transition-colors ${
              view === 'welcome'
                ? 'text-[#342923] border-[#b28c54]'
                : 'border-transparent hover:text-[#342923] hover:border-[#d8c8b8]'
            }`}
          >
            Inicio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('interview')}
            className={`whitespace-nowrap shrink-0 pb-0.5 border-b transition-colors ${
              view === 'interview' || view === 'preview'
                ? 'text-[#342923] border-[#b28c54]'
                : 'border-transparent hover:text-[#342923] hover:border-[#d8c8b8]'
            }`}
          >
            Entrevista
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 pb-0.5 border-b transition-colors ${
              view === 'admin'
                ? 'text-[#342923] border-[#b28c54]'
                : 'border-transparent hover:text-[#342923] hover:border-[#d8c8b8]'
            }`}
          >
            Administrar
          </button>
        </nav>

        {/* Zone 3: Primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(view === 'interview' ? 'admin' : 'interview')}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#b87c82] rounded-xl hover:bg-[#9f6369] transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            {view === 'interview' ? 'Panel Admin' : 'Realizar Entrevista'}
          </button>
        </div>
      </div>
    </header>
  );
}
