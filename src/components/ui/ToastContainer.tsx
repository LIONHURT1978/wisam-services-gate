import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 start-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          );
        const borderClass =
          t.type === 'success'
            ? 'border-emerald-200 dark:border-emerald-900/60'
            : t.type === 'error'
              ? 'border-rose-200 dark:border-rose-900/60'
              : 'border-slate-200 dark:border-slate-700';

        return (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 px-4 py-3 rounded-lg bg-white dark:bg-[#0F172A] border ${borderClass} shadow-lg text-sm text-slate-800 dark:text-slate-100`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-relaxed">{t.text}</p>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="إغلاق"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
