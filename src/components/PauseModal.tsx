import { Play, RotateCcw, ArrowLeft } from 'lucide-react';
import { tFor } from '../lib/i18n';
import type { Language, SessionOrigin } from '../types/game';

interface PauseModalProps {
  open: boolean;
  origin: SessionOrigin;
  language: Language;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function PauseModal({
  open,
  origin,
  language,
  onResume,
  onRestart,
  onExit,
}: PauseModalProps) {
  if (!open) return null;
  const t = tFor(language);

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
            {t.pauseHeading}
          </h2>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.pauseSubtitle}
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
            {t.resume}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="glass-chip-btn w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {t.restart}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="glass-chip-btn w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            {origin === 'editor' ? t.backToEditor : t.quitSession}
          </button>
        </div>
      </div>
    </div>
  );
}
