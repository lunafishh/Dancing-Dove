import { Menu, Volume2, VolumeX } from 'lucide-react';
import type { ReactNode } from 'react';

interface HeaderProps {
  title: string;
  onOpenMenu: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  rightActions?: ReactNode;
}

export function Header({
  title,
  onOpenMenu,
  sfxEnabled,
  onToggleSfx,
  rightActions,
}: HeaderProps) {
  return (
    <header className="glass-header pt-safe shrink-0 z-10">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            className="glass-chip-btn lg:hidden w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Ouvrir le menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <h1
            className="font-display text-base sm:text-lg font-semibold tracking-tight truncate whitespace-nowrap"
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightActions}
          <button
            type="button"
            onClick={onToggleSfx}
            className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={sfxEnabled ? 'Couper les effets sonores' : 'Activer les effets sonores'}
            title={sfxEnabled ? 'Couper les effets sonores' : 'Activer les effets sonores'}
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
