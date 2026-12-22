import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarSync,
  Loader2,
  MessageCircle,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { AppRoute, SAAS_PRICING } from '../types/booking';
import { ASSETS } from '../data/initialData';
import { SafeImage } from './SafeImage';
import { User } from 'firebase/auth';
import { useFirebase } from './FirebaseProvider';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';

interface AuthPagesProps {
  mode: 'login' | 'login-admin' | 'register' | 'forgot';
  onNavigate: (route: AppRoute) => void;
  onGoogleSuccessUser: (
    signedInUser: User,
    customMeta?: {
      businessName?: string;
      ownerName?: string;
      phone?: string;
    }
  ) => Promise<void>;
  onGoogleSuccessAdmin: () => Promise<void>;
}

const GoogleGlyph: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthPages: React.FC<AuthPagesProps> = ({
  mode,
  onNavigate,
  onGoogleSuccessUser,
  onGoogleSuccessAdmin,
}) => {
  const { signInWithGoogle, authLoading, authError, clearAuthError, user } = useFirebase();

  // Optional onboarding details when registering a new business with Google
  const [bizName, setBizName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [agree, setAgree] = useState(true);
  const [localError, setLocalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const busy = authLoading || submitting;
  const activeError = localError || authError;

  const heroCopy = {
    login: {
      title: 'Selamat kembali',
      sub: 'Book Smarter. Sync Calendar. Notify on WhatsApp.',
    },
    'login-admin': {
      title: 'Panel Admin SaaS',
      sub: 'Log masuk dengan akaun Google pentadbir untuk urus bisnes, kelulusan bayaran QR DuitNow dan langganan TemuFlow.',
    },
    register: {
      title: 'Daftar bisnes anda',
      sub: `Percuma untuk mula · ${SAAS_PRICING.trialDays} hari Pro percuma · Pro RM${SAAS_PRICING.proMonthly} sebulan`,
    },
    forgot: {
      title: 'Bantuan Akses Akaun',
      sub: 'TemuFlow menggunakan log masuk Google yang selamat — anda tidak perlu ingat kata laluan berasingan.',
    },
  }[mode];

  const handleUserGoogleSignIn = async () => {
    setLocalError('');
    clearAuthError();
    if (mode === 'register' && !agree) {
      setLocalError('Sila tanda persetujuan terma perkhidmatan.');
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = user || (await signInWithGoogle());
      if (!signedIn) return;
      await onGoogleSuccessUser(
        signedIn,
        mode === 'register'
          ? {
              businessName: bizName.trim() || undefined,
              ownerName: ownerName.trim() || undefined,
              phone: phone.trim() || undefined,
            }
          : undefined
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    setLocalError('');
    clearAuthError();
    setSubmitting(true);
    try {
      const signedIn = user || (await signInWithGoogle());
      if (!signedIn) return;
      await onGoogleSuccessAdmin();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Deep Forest Hero Column */}
      <aside className="forest-hero relative flex flex-col justify-between overflow-hidden px-6 py-10 text-white sm:px-12 lg:w-[48%] lg:px-16 lg:py-14">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-extrabold tracking-tight text-white hover:text-[#E3CB8A] transition-colors cursor-pointer"
          >
            TemuFlow
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-100/80 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Laman utama</span>
          </button>
        </div>

        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 0.9, 0.3, 1] }}
          className="relative z-10 my-10 lg:my-0"
        >
          <h1
            className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            {heroCopy.title}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-emerald-100/80 sm:text-base">
            {heroCopy.sub}
          </p>

          <ul className="mt-8 hidden space-y-3.5 text-sm text-emerald-50/90 lg:block">
            <li className="flex items-center gap-3">
              <CalendarSync className="h-4 w-4 shrink-0 text-[#E3CB8A]" />
              <span>Kalendar automatik elak slot bertindih &amp; jana .ICS</span>
            </li>
            <li className="flex items-center gap-3">
              <MessageCircle className="h-4 w-4 shrink-0 text-[#E3CB8A]" />
              <span>Notifikasi pengesahan &amp; peringatan WhatsApp real-time</span>
            </li>
            <li className="flex items-center gap-3">
              <QrCode className="h-4 w-4 shrink-0 text-[#E3CB8A]" />
              <span>Pembayaran QR DuitNow &amp; Bayar di Kaunter tersedia</span>
            </li>
          </ul>
        </motion.div>

        <div className="relative z-10 hidden overflow-hidden rounded-2xl border border-white/15 lg:block">
          <SafeImage
            src={ASSETS.loginHero}
            alt="Ruang studio moden TemuFlow"
            fallbackTitle="TemuFlow Studio & Wellness"
            className="h-44 w-full object-cover opacity-90"
          />
        </div>
      </aside>

      {/* Right Glassmorphic Auth Card Column */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8 lg:px-14">
        <motion.div
          key={`card-${mode}`}
          initial={{ opacity: 0, y: 14, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 0.9, 0.3, 1] }}
          className="glass-panel w-full max-w-md rounded-3xl p-6 sm:p-8"
        >
          {mode === 'login' && (
            <>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950">
                Log masuk akaun bisnes
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Gunakan akaun Google anda untuk mengakses papan pemuka tempahan, kalendar, resit QR
                DuitNow dan notifikasi WhatsApp secara segerak di awan.
              </p>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUserGoogleSignIn}
                  className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition-all hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#173B2E]" />
                  ) : (
                    <GoogleGlyph />
                  )}
                  <span>
                    {user ? `Masuk sebagai ${user.displayName || user.email}` : 'Log Masuk dengan Google'}
                  </span>
                </button>

                {activeError && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {activeError}
                  </p>
                )}

                <p className="text-[11px] leading-relaxed text-slate-500">
                  Data tempahan anda disimpan dengan selamat dalam Firebase Firestore. Log masuk emel
                  &amp; kata laluan tidak diaktifkan secara lalai; anda boleh mengaktifkannya dalam
                  Firebase Console jika diperlukan.
                </p>
              </div>

              {/* Dedicated prominent Admin Dashboard button directly on Login Page */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200/90" />
                <span className="text-[11px] font-medium text-slate-400">atau pentadbir</span>
                <div className="h-px flex-1 bg-slate-200/90" />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleAdminGoogleSignIn}
                className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#C9A44C]/60 bg-[#C9A44C]/18 px-4 py-2.5 text-sm font-bold text-[#173B2E] transition-all hover:bg-[#C9A44C]/28 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#173B2E]" />
                  <span>Admin Dashboard</span>
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          {mode === 'login-admin' && (
            <>
              <p className="text-xs font-bold tracking-wide text-[#C9A44C]">
                Akses Pentadbir SaaS
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-950">
                Log masuk admin
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Sila log masuk dengan akaun Google pentadbir yang disahkan untuk mengurus semua
                bisnes, langganan dan pengesahan bayaran SaaS.
              </p>

              <div className="mt-5 rounded-xl border border-[#C9A44C]/40 bg-[#C9A44C]/10 p-3.5 text-xs text-slate-700">
                <div className="font-semibold text-[#173B2E]">Akaun Pentadbir Berdaftar</div>
                <div className="mt-1 font-mono text-[11px] text-slate-600">
                  {BOOTSTRAPPED_ADMIN_EMAIL}
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAdminGoogleSignIn}
                  className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-[#173B2E] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#173B2E]/20 transition-all hover:bg-[#0F2920] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-[#E3CB8A]" />
                  )}
                  <span>Log Masuk Admin dengan Google</span>
                </button>

                {activeError && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {activeError}
                  </p>
                )}
              </div>
            </>
          )}

          {mode === 'register' && (
            <>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950">
                Cipta akaun bisnes
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Isi maklumat ringkas bisnes anda (pilihan), kemudian daftar menggunakan Google untuk
                {` ${SAAS_PRICING.trialDays} `}hari percubaan Pro.
              </p>

              <div className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Nama bisnes</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={bizName}
                    onChange={(e) => setBizName(e.target.value)}
                    placeholder="cth. Klinik Seri Estetik"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm text-slate-900 focus:border-[#173B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Nama pemilik</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Nama penuh"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm text-slate-900 focus:border-[#173B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    No. telefon (WhatsApp)
                  </label>
                  <input
                    type="tel"
                    maxLength={32}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01X-XXX XXXX"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 font-mono text-sm text-slate-900 focus:border-[#173B2E] focus:outline-none"
                  />
                </div>
                <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#173B2E] cursor-pointer"
                  />
                  <span>Saya setuju dengan Terma Perkhidmatan dan Polisi Privasi TemuFlow</span>
                </label>

                {activeError && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {activeError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUserGoogleSignIn}
                  className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl bg-[#173B2E] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F2920] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <GoogleGlyph className="h-5 w-5 rounded-full bg-white p-0.5" />
                  )}
                  <span>Daftar percuma dengan Google</span>
                </button>
              </div>
            </>
          )}

          {mode === 'forgot' && (
            <>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950">
                Pemulihan Akaun Google
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Oleh sebab TemuFlow menggunakan log masuk Google rasmi, sila gunakan halaman
                pemulihan akaun Google jika anda terlupa kata laluan Google anda.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="mt-6 min-h-[48px] w-full rounded-xl bg-[#173B2E] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F2920] cursor-pointer"
              >
                Kembali ke Log Masuk Google
              </button>
            </>
          )}
        </motion.div>

        {/* Auth Footer Links */}
        <div className="mt-6 flex flex-col items-center gap-2 text-xs text-slate-600">
          {mode === 'login' && (
            <>
              <span>
                Belum ada akaun?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="font-bold text-[#173B2E] hover:underline cursor-pointer"
                >
                  Daftar sekarang
                </button>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('login-admin')}
                className="inline-flex items-center gap-1.5 text-slate-500 hover:text-[#173B2E] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Halaman log masuk admin</span>
              </button>
            </>
          )}
          {mode === 'login-admin' && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#173B2E] hover:underline cursor-pointer"
            >
              ← Log masuk peniaga / pelanggan
            </button>
          )}
          {mode === 'register' && (
            <span>
              Sudah ada akaun?{' '}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-bold text-[#173B2E] hover:underline cursor-pointer"
              >
                Log masuk
              </button>
            </span>
          )}
          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#173B2E] hover:underline cursor-pointer"
            >
              ← Kembali ke log masuk
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
