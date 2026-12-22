import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarCheck, CheckCircle2, MessageCircle, QrCode, X } from 'lucide-react';
import { LiveToast } from '../types/booking';

interface ToastStackProps {
  toasts: LiveToast[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      className="pointer-events-none fixed top-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.channel === 'whatsapp'
              ? MessageCircle
              : toast.channel === 'calendar'
              ? CalendarCheck
              : toast.channel === 'payment'
              ? QrCode
              : CheckCircle2;

          const iconTint =
            toast.channel === 'whatsapp'
              ? 'bg-emerald-50 text-emerald-700'
              : toast.channel === 'payment'
              ? 'bg-rose-50 text-[#ED2E67]'
              : 'bg-teal-50 text-teal-700';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="glass-dock pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5"
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconTint}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xs font-semibold text-slate-900">{toast.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
