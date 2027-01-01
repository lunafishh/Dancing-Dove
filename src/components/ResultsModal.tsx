import { ArrowLeft, Home, RotateCcw } from 'lucide-react';
import { LOCALE_BY_LANG, tFor } from '../lib/i18n';
import type { Language, SessionResults } from '../types/game';

interface ResultsModalProps {
  results: SessionResults | null;
  language: Language;
  onReplay: () => void;
  onReturnToEditor: () => void;
  onReturnMenu: () => void;
}

export function ResultsModal({
  results,
  language,
  onReplay,
  onReturnToEditor,
  onReturnMenu,
}: ResultsModalProps) {
  if (!results) return null;
  const t = tFor(language);
  const locale = LOCALE_BY_LANG[language];

  const gradeColor =
    results.grade === 'S'
      ? 'var(--highlight)'
      : results.grade === 'A'
        ? 'var(--accent)'
        : results.grade === 'B'
          ? '#38BDF8'
          : results.grade === 'C'
            ? 'var(--text-secondary)'
            : 'var(--danger)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="results-modal-title"
    >
      <div className="fixed inset-0 bg-black/55 anim-fade-in" aria-hidden="true" />
      <div className="glass-modal relative z-10 w-full max-w-md rounded-2xl p-6 sm:p-7 anim-modal-in">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="results-modal-title"
              className="font-display text-xl font-semibold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.resultsHeading}
            </h2>
            <p
              className="mt-1 text-sm truncate"
              style={{ color: 'var(--text-secondary)' }}
            >
              {results.label}
              {results.isNewRecord ? t.newRecordSuffix : ''}
            </p>
          </div>

          <div
            className="font-display text-5xl font-bold leading-none shrink-0"
            style={{ color: gradeColor }}
            aria-label={t.gradeAria(results.grade)}
          >
            {results.grade}
          </div>
        </div>

        <div
          className="mt-6 py-4 border-y grid grid-cols-3 gap-4"
          style={{ borderColor: 'var(--glass-border)' }}
        >
          <div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.score}
            </div>
            <div
              className="mt-1 font-mono-tabular text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {results.score.toLocaleString(locale)}
            </div>
          </div>

          <div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.accuracy}
            </div>
            <div
              className="mt-1 font-mono-tabular text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {results.accuracy.toFixed(1)}%
            </div>
          </div>

          <div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.maxCombo}
            </div>
            <div
              className="mt-1 font-mono-tabular text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {results.maxCombo}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <div className="flex flex-col">
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.judgePerfect}
            </span>
            <span
              className="font-mono-tabular text-base font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              {results.perfectCount}
            </span>
          </div>

          <div className="flex flex-col text-center">
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.judgeGood}
            </span>
            <span
              className="font-mono-tabular text-base font-semibold"
              style={{ color: 'var(--highlight)' }}
            >
              {results.goodCount}
            </span>
          </div>

          <div className="flex flex-col text-right">
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.judgeMiss}
            </span>
            <span
              className="font-mono-tabular text-base font-semibold"
              style={{ color: 'var(--danger)' }}
            >
              {results.missCount}
            </span>
          </div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-transform duration-150 active:scale-[0.98]"
            style={{ background: 'var(--accent-solid)' }}
          >
            <RotateCcw className="w-4 h-4" />
            {t.replay}
          </button>

          {results.origin === 'editor' && (
            <button
              type="button"
              onClick={onReturnToEditor}
              className="glass-chip-btn flex-1 px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.backToEditor}
            </button>
          )}

          <button
            type="button"
            onClick={onReturnMenu}
            className="glass-chip-btn px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            {t.menu}
          </button>
        </div>
      </div>
    </div>
  );
}
