import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { ToastNotice } from '../types';
import { SEVERITY_META } from '../utils/format';

interface ToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
  onInspectAlert?: (alertId: string) => void;
}

export function ToastStack({ toasts, onDismiss, onInspectAlert }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const meta = SEVERITY_META[toast.severity];
        const Icon =
          toast.severity === 'critical'
            ? ShieldAlert
            : toast.severity === 'warning'
              ? AlertTriangle
              : toast.title.toLowerCase().includes('berhasil') ||
                  toast.title.toLowerCase().includes('dipulihkan') ||
                  toast.title.toLowerCase().includes('tersimpan')
                ? CheckCircle2
                : Info;

        return (
          <div
            key={toast.id}
            role={toast.severity === 'critical' ? 'alert' : 'status'}
            className={`rounded-lg border p-3.5 shadow-sm transition-all duration-150 ${meta.surfaceClass}`}
          >
            <div className="flex items-start gap-2.5">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.textClass}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[12px] font-semibold ${meta.textClass}`}>
                    {meta.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDismiss(toast.id)}
                    className="rounded p-0.5 text-slate-500 hover:bg-white/70 hover:text-slate-900"
                    aria-label="Tutup notifikasi"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-0.5 text-[13px] font-semibold text-slate-900 leading-snug">
                  {toast.title}
                </p>
                <p className="mt-0.5 text-[12px] text-slate-700 leading-relaxed">{toast.message}</p>
                {toast.alertId && onInspectAlert && (
                  <button
                    type="button"
                    onClick={() => {
                      onInspectAlert(toast.alertId!);
                      onDismiss(toast.id);
                    }}
                    className="mt-2 text-[12px] font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Lihat di Alert & Alarm
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
