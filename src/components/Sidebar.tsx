import { Moon, Settings, Sun, X } from 'lucide-react';
import type { PlayTab, ThemeMode } from '../types/game';

interface SidebarProps {
  activeTab: PlayTab;
  onTabChange: (tab: PlayTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  disabled?: boolean;
}

const TABS: Array<{ id: PlayTab; label: string }> = [
  { id: 'quick', label: 'Rapide' },
  { id: 'custom', label: 'Perso' },
  { id: 'editor', label: 'Éditeur' },
];

export function Sidebar({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
  disabled = false,
}: SidebarProps) {
  const handleSelect = (tab: PlayTab) => {
    if (disabled) return;
    onTabChange(tab);
    onCloseMobile();
  };

  const content = (
    <aside
      className="glass-sidebar flex flex-col justify-between w-72 h-full pt-safe pb-safe pl-safe shrink-0"
      aria-label="Navigation principale"
    >
      {/* Top: App name only + theme toggle + mobile close */}
      <div className="p-5 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0"
            style={{ color: 'var(--text-primary)' }}
          >
            Dancing Dove
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              aria-label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
              title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              className="glass-chip-btn lg:hidden w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented pill tabs: Rapide / Perso / Éditeur */}
        <nav
          aria-label="Modes de jeu"
          className="p-1 rounded-full border flex items-center gap-1"
          style={{
            background: 'var(--glass-bg-subtle)',
            borderColor: 'var(--glass-border)',
          }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={disabled}
                onClick={() => handleSelect(tab.id)}
                className="flex-1 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 disabled:opacity-50"
                style={{
                  background: isActive ? 'var(--accent-solid)' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                  boxShadow: isActive ? '0 2px 10px rgba(34, 197, 94, 0.28)' : 'none',
                }}
                aria-current={isActive ? 'page' : undefined}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Minimal footer with ONLY gear icon for Settings */}
      <div
        className="px-5 py-4 border-t flex items-center justify-start"
        style={{ borderColor: 'var(--glass-border)' }}
      >
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSettings();
          }}
          className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
          aria-label="Paramètres"
          title="Paramètres (Ctrl+,)"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <div className="hidden lg:flex h-full shrink-0 z-20">{content}</div>

      {/* Mobile sliding drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/50 anim-fade-in"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full anim-drawer-in">{content}</div>
        </div>
      )}
    </>
  );
}
