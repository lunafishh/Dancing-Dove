import {
  Download,
  Image as ImageIcon,
  Share,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type {
  KeyboardLayout,
  SettingsState,
  SettingsTab,
  ThemeMode,
  WallpaperInfo,
} from '../types/game';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: SettingsState;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  wallpaper: WallpaperInfo | null;
  onUploadWallpaper: (file: File) => void;
  onDeleteWallpaper: () => void;
  onResetScores: () => void;
  onResetAllData: () => void;
  bestScoreCount: number;
}

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'general', label: 'Général' },
  { id: 'data', label: 'Données' },
  { id: 'guide', label: 'Guide' },
];

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-checked={checked}
      onClick={() => onChange(!checked)}
      className="luna-switch"
    >
      <span className="luna-switch-thumb" />
    </button>
  );
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  theme,
  onToggleTheme,
  wallpaper,
  onUploadWallpaper,
  onDeleteWallpaper,
  onResetScores,
  onResetAllData,
  bestScoreCount,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('general');
  const [showIOSHint, setShowIOSHint] = useState(false);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col anim-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      style={{
        background: 'var(--glass-bg-strong)',
        backdropFilter: 'blur(32px) saturate(165%)',
        WebkitBackdropFilter: 'blur(32px) saturate(165%)',
      }}
    >
      {/* Sticky header with emerald-underlined tabs */}
      <header
        className="sticky top-0 z-10 pt-safe border-b shrink-0"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--glass-border)',
          backdropFilter: 'blur(24px) saturate(160%)',
        }}
      >
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="h-14 flex items-center justify-between gap-4">
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-semibold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Paramètres
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="glass-chip-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              aria-label="Fermer les paramètres"
              title="Fermer (Échap)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex items-center gap-6" aria-label="Sections des paramètres">
            {SETTINGS_TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className="relative py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full"
                      style={{ background: 'var(--accent-solid)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto luna-scroll pb-safe">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 flex flex-col min-h-full">
          <div className="flex-1 space-y-8">
            {tab === 'general' && (
              <>
                {/* Apparence & Fond d'écran */}
                <section className="space-y-4">
                  <h3
                    className="font-display text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Apparence
                  </h3>

                  <div
                    className="divide-y border-y"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div
                      className="py-4 flex items-center justify-between gap-4"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          Thème sombre
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          Basculer entre les palettes sombre (#0B0F17) et claire (#F3F6FA).
                        </div>
                      </div>
                      <Switch
                        checked={theme === 'dark'}
                        onChange={() => onToggleTheme()}
                        label="Activer le thème sombre"
                      />
                    </div>

                    <div
                      className="py-4 space-y-4"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                            Fond d’écran personnalisé
                          </div>
                          <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                            {wallpaper
                              ? `${wallpaper.name} · ${formatFileSize(wallpaper.size)}`
                              : 'Image ou GIF stocké localement dans IndexedDB.'}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            ref={wallpaperInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) onUploadWallpaper(file);
                              e.target.value = '';
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => wallpaperInputRef.current?.click()}
                            className="glass-chip-btn px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            {wallpaper ? (
                              <ImageIcon className="w-3.5 h-3.5" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            {wallpaper ? 'Changer' : 'Importer'}
                          </button>

                          {wallpaper && (
                            <button
                              type="button"
                              onClick={onDeleteWallpaper}
                              className="glass-chip-btn w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                              style={{ color: 'var(--danger)' }}
                              aria-label="Supprimer le fond d’écran"
                              title="Supprimer le fond d’écran"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {wallpaper && (
                        <div className="grid sm:grid-cols-2 gap-4 pt-1">
                          <label className="block space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span style={{ color: 'var(--text-secondary)' }}>Opacité</span>
                              <span
                                className="font-mono-tabular"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {Math.round(settings.wallpaperOpacity * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.05}
                              max={1}
                              step={0.01}
                              value={settings.wallpaperOpacity}
                              onChange={(e) =>
                                onUpdateSettings({ wallpaperOpacity: Number(e.target.value) })
                              }
                              className="luna-range"
                            />
                          </label>

                          <label className="block space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span style={{ color: 'var(--text-secondary)' }}>Flou</span>
                              <span
                                className="font-mono-tabular"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {settings.wallpaperBlur} px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={28}
                              step={1}
                              value={settings.wallpaperBlur}
                              onChange={(e) =>
                                onUpdateSettings({ wallpaperBlur: Number(e.target.value) })
                              }
                              className="luna-range"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* Audio & Gameplay */}
                <section className="space-y-4">
                  <h3
                    className="font-display text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Audio et jeu
                  </h3>

                  <div
                    className="divide-y border-y"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          Disposition clavier
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          Agencement affiché dans la vue Clavier (AZERTY ou QWERTY).
                        </div>
                      </div>
                      <div
                        className="p-1 rounded-xl border inline-flex items-center gap-1"
                        style={{
                          background: 'var(--glass-bg-subtle)',
                          borderColor: 'var(--glass-border)',
                        }}
                        role="radiogroup"
                        aria-label="Disposition clavier"
                      >
                        {(['azerty', 'qwerty'] as KeyboardLayout[]).map((layout) => {
                          const active = settings.keyboardLayout === layout;
                          return (
                            <button
                              key={layout}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => onUpdateSettings({ keyboardLayout: layout })}
                              className="px-3 py-1.5 rounded-lg font-mono-tabular text-xs font-medium uppercase whitespace-nowrap cursor-pointer transition-colors"
                              style={{
                                background: active ? 'var(--accent-solid)' : 'transparent',
                                color: active ? '#FFFFFF' : 'var(--text-secondary)',
                              }}
                            >
                              {layout}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className="py-4 flex items-center justify-between gap-4"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          Effets sonores
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          Clics de frappe et signal d’erreur synthétisés via Web Audio.
                        </div>
                      </div>
                      <Switch
                        checked={settings.sfxEnabled}
                        onChange={(v) => onUpdateSettings({ sfxEnabled: v })}
                        label="Activer les effets sonores"
                      />
                    </div>

                    <div
                      className="py-4 space-y-2"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span style={{ color: 'var(--text-primary)' }}>Volume des effets</span>
                        <span
                          className="font-mono-tabular text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {Math.round(settings.sfxVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={settings.sfxVolume}
                        onChange={(e) =>
                          onUpdateSettings({ sfxVolume: Number(e.target.value) })
                        }
                        className="luna-range"
                      />
                    </div>

                    <div
                      className="py-4 space-y-3"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                            Métronome
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            Impulsion rythmique régulière pendant les parties sans audio.
                          </div>
                        </div>
                        <Switch
                          checked={settings.metronomeEnabled}
                          onChange={(v) => onUpdateSettings({ metronomeEnabled: v })}
                          label="Activer le métronome"
                        />
                      </div>

                      {settings.metronomeEnabled && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between text-xs">
                            <span style={{ color: 'var(--text-secondary)' }}>Tempo</span>
                            <span
                              className="font-mono-tabular"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {settings.metronomeBpm} BPM
                            </span>
                          </div>
                          <input
                            type="range"
                            min={60}
                            max={180}
                            step={2}
                            value={settings.metronomeBpm}
                            onChange={(e) =>
                              onUpdateSettings({ metronomeBpm: Number(e.target.value) })
                            }
                            className="luna-range"
                          />
                        </div>
                      )}
                    </div>

                    <div
                      className="py-4 flex items-center justify-between gap-4"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          Guide de lumière
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          Une lueur fluide relie chaque lettre à la suivante pour guider le regard.
                        </div>
                      </div>
                      <Switch
                        checked={settings.showTimingGuide}
                        onChange={(v) => onUpdateSettings({ showTimingGuide: v })}
                        label="Afficher le guide de lumière"
                      />
                    </div>

                    <div
                      className="py-4 space-y-2"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <div className="flex items-center justify-between text-sm">
                        <div>
                          <div style={{ color: 'var(--text-primary)' }}>Compensation audio</div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            Décale l’évaluation des notes pour les casques sans fil.
                          </div>
                        </div>
                        <span
                          className="font-mono-tabular text-xs shrink-0"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {settings.audioOffsetMs > 0
                            ? `+${settings.audioOffsetMs}`
                            : settings.audioOffsetMs}{' '}
                          ms
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-200}
                        max={200}
                        step={5}
                        value={settings.audioOffsetMs}
                        onChange={(e) =>
                          onUpdateSettings({ audioOffsetMs: Number(e.target.value) })
                        }
                        className="luna-range"
                      />
                    </div>
                  </div>
                </section>

                {/* Application PWA */}
                <section className="space-y-4">
                  <h3
                    className="font-display text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Application
                  </h3>
                  <div
                    className="py-4 border-y flex flex-wrap items-center justify-between gap-4"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div>
                      <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        Installer Dancing Dove
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {isInstalled
                          ? 'Déjà installée en mode autonome sur cet appareil.'
                          : isInstallable
                            ? 'Ajoutez le jeu à votre écran d’accueil pour un accès hors ligne.'
                            : isIOS
                              ? 'Disponible via le menu Partager de Safari.'
                              : 'Installation disponible sur les navigateurs compatibles PWA.'}
                      </div>
                    </div>

                    {!isInstalled && isInstallable && (
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        style={{ background: 'var(--accent-solid)' }}
                      >
                        <Download className="w-3.5 h-3.5" />
                        Installer
                      </button>
                    )}

                    {!isInstalled && !isInstallable && isIOS && (
                      <button
                        type="button"
                        onClick={() => setShowIOSHint((v) => !v)}
                        className="glass-chip-btn px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <Share className="w-3.5 h-3.5" />
                        Installer sur iOS
                      </button>
                    )}
                  </div>

                  {showIOSHint && !isInstalled && isIOS && (
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      1. Touchez le bouton <strong>Partager</strong> dans la barre Safari.
                      <br />
                      2. Faites défiler puis sélectionnez <strong>Sur l’écran d’accueil</strong>.
                    </p>
                  )}
                </section>
              </>
            )}

            {tab === 'data' && (
              <section className="space-y-4">
                <h3
                  className="font-display text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Stockage local
                </h3>

                <div
                  className="divide-y border-y"
                  style={{ borderColor: 'var(--glass-border)' }}
                >
                  <div
                    className="py-4 flex items-center justify-between gap-4"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div>
                      <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        Meilleurs scores
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        <span className="font-mono-tabular">{bestScoreCount}</span>{' '}
                        {bestScoreCount > 1 ? 'records enregistrés' : 'record enregistré'} localement.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onResetScores}
                      disabled={bestScoreCount === 0}
                      className="glass-chip-btn px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-45 whitespace-nowrap"
                      style={{ color: 'var(--danger)' }}
                    >
                      Réinitialiser
                    </button>
                  </div>

                  <div
                    className="py-4 flex items-center justify-between gap-4"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div>
                      <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        Fond d’écran
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {wallpaper
                          ? `${wallpaper.name} · ${formatFileSize(wallpaper.size)}`
                          : 'Aucune image enregistrée.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onDeleteWallpaper}
                      disabled={!wallpaper}
                      className="glass-chip-btn px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-45 whitespace-nowrap"
                      style={{ color: 'var(--danger)' }}
                    >
                      Supprimer
                    </button>
                  </div>

                  <div
                    className="py-4 flex items-center justify-between gap-4"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div>
                      <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        Réinitialiser toutes les données
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Efface les réglages, les records, le brouillon d’éditeur et le fond d’écran.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onResetAllData}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                      style={{ background: 'var(--danger)' }}
                    >
                      Tout effacer
                    </button>
                  </div>
                </div>
              </section>
            )}

            {tab === 'guide' && (
              <div className="space-y-8">
                <section className="space-y-3">
                  <h3
                    className="font-display text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Fenêtres de précision
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Frappez la touche affichée lorsque l’anneau extérieur rejoint exactement le bord
                    du cercle. Les sessions se jouent uniquement au clavier.
                  </p>
                  <div
                    className="divide-y border-y text-sm"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    <div
                      className="py-3 flex items-center justify-between"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <span className="font-medium" style={{ color: 'var(--accent)' }}>
                        Parfait
                      </span>
                      <span className="font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
                        ≤ ±80 ms · 300 pts × multiplicateur
                      </span>
                    </div>
                    <div
                      className="py-3 flex items-center justify-between"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <span className="font-medium" style={{ color: 'var(--highlight)' }}>
                        Bien
                      </span>
                      <span className="font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
                        ≤ ±180 ms · 100 pts × multiplicateur
                      </span>
                    </div>
                    <div
                      className="py-3 flex items-center justify-between"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <span className="font-medium" style={{ color: 'var(--danger)' }}>
                        Raté
                      </span>
                      <span className="font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
                        &gt; ±180 ms, note expirée ou mauvaise touche
                      </span>
                    </div>
                    <div
                      className="py-3 flex items-center justify-between gap-4"
                      style={{ borderColor: 'var(--glass-border)' }}
                    >
                      <span className="font-medium" style={{ color: 'var(--highlight)' }}>
                        HOLD
                      </span>
                      <span className="font-mono-tabular text-xs text-right" style={{ color: 'var(--text-secondary)' }}>
                        Maintenez la touche jusqu’à la fin de l’anneau
                      </span>
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <h3
                    className="font-display text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Raccourcis clavier
                  </h3>
                  <div
                    className="divide-y border-y text-sm"
                    style={{ borderColor: 'var(--glass-border)' }}
                  >
                    {[
                      ['A–Z', 'Frapper une note en jeu ou placer une note dans l’éditeur'],
                      ['Échap', 'Mettre en pause ou fermer une fenêtre'],
                      ['Ctrl/Cmd + ,', 'Ouvrir ou fermer les paramètres'],
                      ['Espace', 'Lecture / Pause dans l’éditeur de carte'],
                      ['Entrée', 'Taper le rythme (note et position aléatoires) dans l’éditeur'],
                      ['H (maintenir)', 'Enregistrer une note HOLD (durée mesurée) dans l’éditeur'],
                      ['Retour arrière', 'Supprimer la note sélectionnée dans l’éditeur'],
                    ].map(([shortcut, desc]) => (
                      <div
                        key={shortcut}
                        className="py-3 flex items-center justify-between gap-4"
                        style={{ borderColor: 'var(--glass-border)' }}
                      >
                        <span
                          className="font-mono-tabular text-xs shrink-0"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {shortcut}
                        </span>
                        <span className="text-xs text-right" style={{ color: 'var(--text-secondary)' }}>
                          {desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="space-y-3">
                  <h3
                    className="font-display text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Format JSON des cartes
                  </h3>
                  <pre
                    className="font-mono-tabular text-xs p-4 rounded-2xl border overflow-x-auto leading-relaxed"
                    style={{
                      background: 'var(--glass-bg-subtle)',
                      borderColor: 'var(--glass-border)',
                      color: 'var(--text-secondary)',
                    }}
                  >{`{
  "title": "Cadence d’Émeraude",
  "bpm": 120,
  "approachTime": 1.25,
  "notes": [
    { "time": 1.5, "x": 0.35, "y": 0.45, "key": "D" },
    { "time": 2.0, "x": 0.65, "y": 0.55, "key": "K", "duration": 0.8 }
  ]
}`}</pre>
                </section>
              </div>
            )}
          </div>

          <footer className="pt-12 pb-2 text-center">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              v0.1 • made by lunafish
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
