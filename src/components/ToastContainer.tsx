import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { tFor } from '../lib/i18n';
import type { Language, ToastItem } from '../types/game';

interface ToastContainerProps {
  toasts: ToastItem[];
  language: Language;
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, language, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;
  const t = tFor(language);

  return (
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 w-[calc(100%-2rem)] max-w-md pointer-events-none pb-safe"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const iconColor =
          toast.tone === 'success'
            ? 'var(--accent)'
            : toast.tone === 'danger'
              ? 'var(--danger)'
              : toast.tone === 'warning'
                ? 'var(--highlight)'
                : 'var(--text-secondary)';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'danger' || toast.tone === 'warning'
              ? AlertCircle
              : Info;

        return (
          <div
            key={toast.id}
            className="glass-toast pointer-events-auto anim-toast-in w-full sm:w-auto max-w-md px-4 py-2.5 rounded-2xl flex items-center gap-2.5 text-sm"
            style={{ color: 'var(--text-primary)' }}
          >
            <Icon className="w-4 h-4 shrink-0" style={{ color: iconColor }} />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer transition-opacity shrink-0"
              aria-label={t.dismissToastAria}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
