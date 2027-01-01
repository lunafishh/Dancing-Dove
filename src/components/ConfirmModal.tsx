import { useEffect } from 'react';
import { tFor } from '../lib/i18n';
import type { ConfirmDialogConfig, Language } from '../types/game';

interface ConfirmModalProps {
  config: ConfirmDialogConfig | null;
  language: Language;
  onCancel: () => void;
}

export function ConfirmModal({ config, language, onCancel }: ConfirmModalProps) {
  useEffect(() => {
    if (!config) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [config, onCancel]);

  if (!config) return null;
  const t = tFor(language);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/55 anim-fade-in"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="glass-modal relative z-10 w-full max-w-sm rounded-2xl p-6 anim-modal-in">
        <h2
          id="confirm-modal-title"
          className="font-display text-lg font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {config.title}
        </h2>
        <p
          className="mt-2 text-sm leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          {config.message}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="glass-chip-btn px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            {config.cancelLabel ?? t.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              config.onConfirm();
              onCancel();
            }}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white whitespace-nowrap cursor-pointer transition-transform duration-150 active:scale-95"
            style={{
              background: config.destructive ? 'var(--danger)' : 'var(--accent-solid)',
            }}
          >
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
