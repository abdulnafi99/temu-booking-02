import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleTrigger = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTrigger}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 font-semibold text-[#173B2E] backdrop-blur-md transition-all hover:border-[#C9A44C] hover:bg-white active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs min-h-[38px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="h-4 w-4 text-[#173B2E] shrink-0" />
        <span>{isIOS ? 'Pasang di iOS' : 'Pasang PWA'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="pwa-guide-title"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  Pasang TemuFlow sebagai Aplikasi
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Akses tempahan lebih pantas dengan mod skrin penuh dan sokongan luar talian.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                aria-label="Tutup panduan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 text-sm text-slate-700">
              {isIOS ? (
                <>
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 font-mono text-xs font-semibold text-teal-800">
                      1
                    </span>
                    <p>
                      Tekan ikon <strong className="inline-flex items-center gap-1 font-semibold text-slate-900">Kongsi <Share className="inline h-3.5 w-3.5" /></strong> pada bar bawah Safari.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 font-mono text-xs font-semibold text-teal-800">
                      2
                    </span>
                    <p>
                      Tatal ke bawah dan pilih <strong className="font-semibold text-slate-900">Tambah ke Skrin Utama (Add to Home Screen)</strong>.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 font-mono text-xs font-semibold text-teal-800">
                      1
                    </span>
                    <p>
                      Klik ikon <strong className="inline-flex items-center gap-1 font-semibold text-slate-900"><Smartphone className="inline h-3.5 w-3.5" /> Pasang Aplikasi</strong> di bar alamat pelayar (Chrome / Edge).
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 font-mono text-xs font-semibold text-teal-800">
                      2
                    </span>
                    <p>
                      Atau buka menu pelayar (⋮) dan pilih <strong className="font-semibold text-slate-900">Pasang aplikasi / Add to Home screen</strong>.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 min-h-[44px] cursor-pointer"
            >
              Faham
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50/95 px-4 py-2 text-xs font-medium text-amber-900 shadow-lg backdrop-blur-md">
      <WifiOff className="h-4 w-4 text-amber-700 shrink-0" />
      <span>Mod Luar Talian — Data cache tempatan sedang digunakan</span>
    </div>
  );
};
