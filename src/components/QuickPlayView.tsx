import { Play, Star } from 'lucide-react';
import { DIFFICULTY_PRESETS } from '../lib/charts';
import { LOCALE_BY_LANG, tFor } from '../lib/i18n';
import type {
  BestScoreRecord,
  Difficulty,
  KeyboardLayout,
  SettingsState,
} from '../types/game';

interface QuickPlayViewProps {
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  bestScores: Record<string, BestScoreRecord>;
  settings: SettingsState;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onStart: () => void;
  onOpenMaps: () => void;
}

const DIFF_META: Record<
  Difficulty,
  { stars: number; accent: string }
> = {
  facile: { stars: 2, accent: '#22C55E' },
  normal: { stars: 4, accent: '#F59E0B' },
  difficile: { stars: 6, accent: '#EC4899' },
};

const ORDER: Difficulty[] = ['facile', 'normal', 'difficile'];

export function QuickPlayView({
  difficulty,
  onChangeDifficulty,
  bestScores,
  settings,
  onUpdateSettings,
  onStart,
  onOpenMaps,
}: QuickPlayViewProps) {
  const t = tFor(settings.language);
  const locale = LOCALE_BY_LANG[settings.language];
  const meta = DIFF_META[difficulty];
  const diffCopy = t.difficulties[difficulty];
  const record = bestScores[`quick:${difficulty}`];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col gap-8">
      {/* Bold osu! / Geometry Dash arcade hero */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2
            className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight uppercase"
            style={{ color: 'var(--text-primary)' }}
          >
            Dancing Dove
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            {t.quickPlaySubtitle(settings.keyboardLayout.toUpperCase())}
          </p>
        </div>

        {/* Keyboard Layout selector */}
        <div
          className="p-1 rounded-xl border inline-flex items-center gap-1"
          style={{
            background: 'var(--glass-bg)',
            borderColor: 'var(--glass-border-strong)',
          }}
          role="radiogroup"
          aria-label={t.keyboardLayoutAria}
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
                className="px-3.5 py-1.5 rounded-lg font-mono-tabular text-xs font-bold uppercase whitespace-nowrap cursor-pointer transition-colors"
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

      {/* Geometry Dash style beveled difficulty cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" role="radiogroup" aria-label={t.difficultyAria}>
        {ORDER.map((id) => {
          const p = DIFFICULTY_PRESETS[id];
          const dm = DIFF_META[id];
          const copy = t.difficulties[id];
          const active = difficulty === id;
          const rec = bestScores[`quick:${id}`];

          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChangeDifficulty(id)}
              className="osu-song-card text-left rounded-2xl p-4 border cursor-pointer flex flex-col gap-3"
              style={{
                background: active
                  ? `linear-gradient(135deg, ${dm.accent}2B 0%, var(--glass-bg-strong) 72%)`
                  : 'var(--glass-bg)',
                borderColor: active ? dm.accent : 'var(--glass-border)',
                borderTopWidth: 4,
                borderTopColor: dm.accent,
                boxShadow: active ? `0 10px 26px ${dm.accent}28` : 'none',
                transform: active ? 'translateY(-2px)' : 'none',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-display text-lg font-extrabold uppercase tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {copy.label}
                </span>
                {rec && (
                  <span
                    className="font-display text-xs font-extrabold px-2 py-0.5 rounded-md"
                    style={{
                      background: `${dm.accent}26`,
                      color: dm.accent,
                    }}
                  >
                    {rec.grade}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-0.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${i < dm.stars ? 'fill-current' : 'opacity-20'}`}
                    style={{ color: i < dm.stars ? dm.accent : 'var(--text-secondary)' }}
                  />
                ))}
              </div>

              <div
                className="font-mono-tabular text-[11px] flex items-center justify-between"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>{p.spawnInterval.toFixed(2)} s</span>
                <span>{p.approachTime.toFixed(1)} s {t.approachSuffix}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected difficulty launch bar */}
      <div
        className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-5"
        style={{
          borderColor: 'var(--glass-border-strong)',
          borderLeft: `5px solid ${meta.accent}`,
        }}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className="font-display text-base font-bold uppercase"
              style={{ color: 'var(--text-primary)' }}
            >
              {diffCopy.label} · {diffCopy.tag}
            </span>
            <span className="font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
              {difficulty === 'facile' ? 'A–L · E R I O' : 'A–Z'}
            </span>
          </div>
          <div className="font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
            {record
              ? t.quickPlayRecord(
                  record.score.toLocaleString(locale),
                  record.accuracy.toFixed(1),
                  record.grade
                )
              : t.quickPlayHint}
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="gd-bevel-btn px-8 py-3.5 rounded-2xl text-sm font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
          style={{
            background: `linear-gradient(145deg, #4ADE80 0%, #16A34A 70%, #15803D 100%)`,
          }}
        >
          <Play className="w-5 h-5 fill-current" />
          {t.play}
        </button>
      </div>

      {/* Shortcut back to custom / imported maps */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onOpenMaps}
          className="glass-chip-btn px-4 h-10 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          {t.openMapSelect}
        </button>
      </div>
    </div>
  );
}
