import { ArrowLeft, Home, RotateCcw } from 'lucide-react';
import type { SessionResults } from '../types/game';

interface ResultsModalProps {
  results: SessionResults | null;
  onReplay: () => void;
  onReturnToEditor: () => void;
  onReturnMenu: () => void;
}

export function ResultsModal({
  results,
  onReplay,
  onReturnToEditor,
  onReturnMenu,
}: ResultsModalProps) {
  if (!results) return null;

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
              Session terminée
            </h2>
            <p
              className="mt-1 text-sm truncate"
              style={{ color: 'var(--text-secondary)' }}
            >
              {results.label}
              {results.isNewRecord ? ' · Nouveau record' : ''}
            </p>
          </div>

          <div
            className="font-display text-5xl font-bold leading-none shrink-0"
            style={{ color: gradeColor }}
            aria-label={`Note ${results.grade}`}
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
              Score
            </div>
            <div
              className="mt-1 font-mono-tabular text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {results.score.toLocaleString('fr-FR')}
            </div>
          </div>

          <div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Précision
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
              Combo max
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
              Parfait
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
              Bien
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
              Raté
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
            Rejouer
          </button>

          {results.origin === 'editor' && (
            <button
              type="button"
              onClick={onReturnToEditor}
              className="glass-chip-btn flex-1 px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour à l’éditeur
            </button>
          )}

          <button
            type="button"
            onClick={onReturnMenu}
            className="glass-chip-btn px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}
