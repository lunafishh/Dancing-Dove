import { Play, RotateCcw, ArrowLeft } from 'lucide-react';
import type { SessionOrigin } from '../types/game';

interface PauseModalProps {
  open: boolean;
  origin: SessionOrigin;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function PauseModal({
  open,
  origin,
  onResume,
  onRestart,
  onExit,
}: PauseModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/55 anim-fade-in"
        onClick={onResume}
        aria-hidden="true"
      />
      <div className="glass-modal relative z-10 w-full max-w-sm rounded-2xl p-6 anim-modal-in">
        <div className="text-center">
          <h2
            id="pause-modal-title"
            className="font-display text-xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Session en pause
          </h2>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Appuyez sur Échap pour reprendre immédiatement.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-transform duration-150 active:scale-[0.98]"
            style={{ background: 'var(--accent-solid)' }}
          >
            <Play className="w-4 h-4 fill-current" />
            Reprendre
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="glass-chip-btn w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Recommencer
          </button>

          <button
            type="button"
            onClick={onExit}
            className="glass-chip-btn w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            {origin === 'editor' ? 'Retour à l’éditeur' : 'Quitter la session'}
          </button>
        </div>
      </div>
    </div>
  );
}
