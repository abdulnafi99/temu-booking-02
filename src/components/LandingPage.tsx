import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  CalendarCheck,
  CalendarSync,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  MessageCircle,
  Plus,
  QrCode,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { AppRoute, SAAS_PRICING } from '../types/booking';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  onQuickAdmin: () => void;
}

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Dashboard jelas',
    desc: 'Kadar kehadiran, jumlah tempahan, hasil QR DuitNow dan bayaran kaunter dalam satu skrin.',
  },
  {
    icon: CalendarSync,
    title: 'Kalendar automatik',
    desc: 'Slot masa dikemas kini serta-merta, elak tempahan bertindih, dan jana fail .ICS & Google Calendar.',
  },
  {
    icon: MessageCircle,
    title: 'Notifikasi WhatsApp real-time',
    desc: 'Hantar pengesahan tempahan, resit QR dan peringatan 24 jam terus ke WhatsApp pelanggan.',
  },
  {
    icon: QrCode,
    title: 'QR DuitNow & Pay at Counter',
    desc: 'Sokong imbasan DuitNow QR nasional dengan pengesahan admin atau pas bayaran di kaunter.',
  },
  {
    icon: ShieldCheck,
    title: 'User & Admin Dashboard',
    desc: 'Ruang kerja khusus untuk pelanggan/bisnes serta konsol pentadbir SaaS untuk urus langganan.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Laporan & eksport CSV / PDF',
    desc: 'Prestasi servis, jadual harian, pecahan saluran bayaran dan muat turun laporan bulanan.',
  },
];

const FAQS = [
  {
    q: 'Perlu muat turun aplikasi dari Play Store atau App Store?',
    a: 'Tidak perlu. TemuFlow ialah Progressive Web App (PWA) yang berjalan terus dalam pelayar telefon atau komputer. Tekan "Pasang PWA" untuk membuka aplikasi dalam mod skrin penuh seperti aplikasi natif.',
  },
  {
    q: 'Bagaimana integrasi kalendar automatik berfungsi?',
    a: 'Setiap kali slot ditempah atau disekat oleh admin, kalendar pelanggan dikemas kini secara langsung. Pelanggan juga boleh memuat turun fail .ICS atau menambah terus ke Google Calendar dengan peringatan 2 jam sebelum sesi.',
  },
  {
    q: 'Bagaimana cara pelanggan membayar tempahan?',
    a: 'Pelanggan boleh memilih sama ada mengimbas kod QR DuitNow (MAE, CIMB OCTO, Touch ’n Go eWallet dan bank Malaysia) beserta nombor rujukan resit, atau memilih Bayar di Kaunter untuk mendapat kod kehadiran digital.',
  },
  {
    q: 'Apa jadi selepas 14 hari percubaan Pro tamat?',
    a: `Akaun anda diteruskan pada pelan Percuma tanpa sebarang caj automatik. Semua rekod tempahan kekal selamat. Naik taraf ke Pro (RM${SAAS_PRICING.proMonthly}/bulan) bila anda perlukan lebih daripada ${SAAS_PRICING.freeLimits.services} servis atau ${SAAS_PRICING.freeLimits.bookingsPerMonth} tempahan sebulan.`,
  },
  {
    q: 'Adakah data setiap bisnes diasingkan?',
    a: 'Ya. Setiap perniagaan mempunyai ruang kerja, katalog servis, jadual kalendar dan ID Merchant DuitNow tersendiri. Panel Admin SaaS memantau status langganan, kelulusan bayaran dan sokongan operasi.',
  },
];

const INDUSTRIES = [
  'Klinik & Estetik',
  'Salon & Barbershop',
  'Spa & Wellness',
  'Fisioterapi',
  'Studio Foto & Sewa',
  'Konsultan & Tutor',
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, onQuickAdmin }) => {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single brand wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-lg font-extrabold tracking-tight text-[#173B2E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            TemuFlow
          </button>

          {/* Zone 2: Clean single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => scrollTo('fungsi')}
              className="transition-colors hover:text-[#173B2E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fungsi
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="transition-colors hover:text-[#173B2E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Harga
            </button>
            <button
              type="button"
              onClick={() => scrollTo('soalan')}
              className="transition-colors hover:text-[#173B2E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Soalan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="transition-colors hover:text-[#173B2E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log masuk
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="min-h-[40px] rounded-xl bg-[#C9A44C] px-4 py-2 text-xs font-bold text-[#142A1D] shadow-sm transition-all hover:bg-[#d4b25e] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Daftar percuma
            </button>
          </div>
        </div>
      </header>

      {/* Deep Forest Atmospheric Hero + Phone Dashboard Mockup (mirroring MY VENDOR) */}
      <section className="forest-hero relative overflow-hidden py-14 text-white sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 0.9, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <p className="text-xs font-semibold tracking-wide text-[#E3CB8A]">
              Sistem tempahan janji temu SaaS · PWA
            </p>
            <h1
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]"
              style={{ textWrap: 'balance' }}
            >
              Urus setiap janji temu dan bayaran pelanggan tanpa serabut.
            </h1>
            <p className="mt-4 font-display text-sm font-semibold text-[#E3CB8A] sm:text-base">
              Book Smarter. Sync Calendar. Notify on WhatsApp.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/80 sm:text-base">
              Untuk klinik, salon, spa, studio dan konsultan. Integrasi kalendar automatik,
              notifikasi real-time WhatsApp, serta pembayaran QR DuitNow atau Bayar di Kaunter —
              terus dari telefon.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="min-h-[50px] rounded-2xl bg-[#C9A44C] px-6 py-3 text-sm font-extrabold text-[#142A1D] shadow-lg shadow-black/20 transition-all hover:bg-[#d8b765] active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                Mula percuma — {SAAS_PRICING.trialDays} hari Pro
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="min-h-[50px] rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/15 active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                Log masuk
              </button>
              <button
                type="button"
                onClick={onQuickAdmin}
                className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl border border-[#E3CB8A]/35 bg-[#0F2920]/70 px-4 py-3 text-sm font-semibold text-[#E3CB8A] backdrop-blur-md transition-all hover:bg-[#0F2920] whitespace-nowrap cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Admin Dashboard</span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-emerald-100/70">
              <span>Tiada kad kredit · Tiada caj automatik</span>
              <span aria-hidden="true">·</span>
              <PWAInstallButton compact />
            </div>
          </motion.div>

          {/* Realistic Floating Glass Phone Preview (Exact structural nod to MY VENDOR lp-phone) */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 0.9, 0.3, 1] }}
            className="mx-auto w-full max-w-[340px] lg:col-span-5"
            aria-label="Pratonton paparan aplikasi TemuFlow"
          >
            <div className="rounded-[34px] border border-white/25 bg-white/10 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl">
              <div className="rounded-[26px] bg-[#F1F4F2] p-4 text-slate-900">
                {/* Mini Phone Header */}
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C9A44C] font-display text-xs font-extrabold text-[#173B2E]">
                    TF
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[#173B2E]">
                      TemuFlow Studio
                    </p>
                    <p className="text-[11px] text-slate-500">Dashboard · Hari Ini</p>
                  </div>
                </div>

                {/* Mini Hero Metric Card */}
                <div className="mt-3.5 rounded-2xl border border-white bg-white/85 p-3.5 shadow-sm">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Kadar kehadiran bulan ini</span>
                    <span className="font-mono font-semibold text-[#173B2E] tabular-nums">
                      4 servis
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-3xl font-extrabold text-[#173B2E] tabular-nums">
                    89%
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full w-[89%] rounded-full bg-[#173B2E]" />
                  </div>
                </div>

                {/* Mini 2x2 KPI Grid */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-white p-2.5 shadow-xs">
                    <p className="text-[10px] text-slate-500">Tempahan</p>
                    <p className="font-mono text-base font-bold text-slate-950 tabular-nums">128</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 shadow-xs">
                    <p className="text-[10px] text-slate-500">Disahkan</p>
                    <p className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                      114
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 shadow-xs">
                    <p className="text-[10px] text-slate-500">Bayar Kaunter</p>
                    <p className="font-mono text-base font-bold text-slate-950 tabular-nums">
                      RM 840
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#173B2E] p-2.5 text-white shadow-xs">
                    <p className="text-[10px] text-[#E3CB8A]">QR DuitNow</p>
                    <p className="font-mono text-base font-bold tabular-nums">RM 2,640</p>
                  </div>
                </div>

                {/* Mini Gold Action CTA */}
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#C9A44C] py-2.5 text-xs font-extrabold text-[#173B2E] transition-colors hover:bg-[#d5b35e] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                  <span>Tempah Slot Baru</span>
                </button>

                {/* Mini Recent Rows */}
                <div className="mt-3 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                    <span className="font-medium text-slate-800">11:00 · Hafizuddin</span>
                    <span className="font-semibold text-[#ED2E67]">Semak QR</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                    <span className="font-medium text-slate-800">14:00 · Aina Safiyah</span>
                    <span className="font-semibold text-emerald-700">Disahkan · WA</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Masih urus janji temu guna buku &amp; DM WhatsApp?
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Bila pelanggan semakin ramai, catatan manual cepat menyebabkan slot bertindih dan
              pelanggan lupa hadir.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                quote: '"Jam 2 petang tadi sudah ada orang tempah ke belum?"',
                body: 'Mesej tempahan bertaburan di WhatsApp, Instagram DM dan nota kertas hingga berlaku double-booking.',
              },
              {
                quote: '"Pelanggan ini sudah bayar QR DuitNow atau bayar di kaunter?"',
                body: 'Resit tangkap layar susah dijejak tanpa kod rujukan tempahan yang tersusun dan semakan admin.',
              },
              {
                quote: '"Kenapa ramai lupa datang sesi hari ini?"',
                body: 'Tanpa fail kalendar automatik dan peringatan WhatsApp, kadar ketidakhadiran (no-show) merugikan slot masa anda.',
              },
            ].map((item) => (
              <div key={item.quote} className="glass-panel rounded-3xl p-6">
                <p className="font-display text-base font-bold leading-snug text-[#173B2E]">
                  {item.quote}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Daily Flow Section */}
      <section className="border-y border-slate-200/70 bg-white/45 py-16 backdrop-blur-sm sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Tiga langkah setiap hari
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Direka mengikut aliran kerja sebenar klinik, salon, spa dan studio moden di Malaysia.
            </p>
          </div>

          <ol className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Pilih servis & slot kalendar',
                desc: 'Pelanggan lihat slot kosong secara langsung yang disegerakkan dengan sekatan kalendar admin.',
              },
              {
                num: '02',
                title: 'Bayar QR DuitNow atau di kaunter',
                desc: 'Imbas kod QR DuitNow dengan nombor rujukan automatik, atau kunci slot untuk bayaran tunai/kad di kaunter.',
              },
              {
                num: '03',
                title: 'Kalendar & WhatsApp automatik',
                desc: 'Fail .ICS dijana serta-merta dan notifikasi pengesahan dihantar terus ke WhatsApp pelanggan secara real-time.',
              },
            ].map((step) => (
              <li key={step.num} className="glass-panel rounded-3xl p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#173B2E] font-mono text-sm font-bold text-[#E3CB8A] tabular-nums">
                  {step.num}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6-Feature Grid + Formula Callout */}
      <section id="fungsi" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Semua yang anda perlukan
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Tanpa spreadsheet. Tanpa balas slot secara manual satu persatu.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="glass-panel rounded-3xl p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173B2E]/8 text-[#173B2E]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-950">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Highlight Formula Banner (mirroring MY VENDOR lp-formula) */}
          <div className="glass-dark mt-8 rounded-3xl p-6 sm:p-8">
            <p className="text-xs font-bold tracking-wide text-[#E3CB8A]">
              Aliran pengiraan jelas
            </p>
            <p className="mt-2 font-display text-lg font-medium leading-relaxed text-white sm:text-xl">
              <strong className="font-extrabold">Hasil disahkan</strong> = Transaksi{' '}
              <span className="underline decoration-[#C9A44C] underline-offset-4">QR DuitNow</span>{' '}
              disahkan admin + Bayaran selesai di{' '}
              <span className="underline decoration-[#C9A44C] underline-offset-4">kaunter</span>
            </p>
            <p className="mt-2 text-xs text-emerald-100/75 sm:text-sm">
              Setiap slot dibatalkan dibuka semula secara automatik supaya tiada masa terbuang.
            </p>
          </div>
        </div>
      </section>

      {/* Clean Unboxed "Sesuai untuk" strip (respecting zero-pill discipline) */}
      <section className="border-y border-slate-200/70 bg-white/45 py-10 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-center">
          <h2 className="font-display text-base font-bold text-slate-950 whitespace-nowrap">
            Sesuai untuk
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-medium text-slate-700">
            {INDUSTRIES.map((ind, idx) => (
              <React.Fragment key={ind}>
                <span>{ind}</span>
                {idx < INDUSTRIES.length - 1 && (
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* 2-Tier SaaS Pricing Section */}
      <section id="harga" className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Harga yang mudah &amp; telus
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Mula percuma. Naik taraf bila jumlah tempahan anda berkembang.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 md:items-stretch">
            {/* Free Plan */}
            <div className="glass-panel flex flex-col justify-between rounded-3xl p-7">
              <div>
                <p className="font-display text-sm font-bold text-slate-600">
                  Untuk bisnes baru bermula
                </p>
                <h3 className="mt-1 font-display text-xl font-extrabold text-slate-950">Percuma</h3>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-extrabold text-slate-950 tabular-nums">
                    RM0
                  </span>
                  <span className="text-sm text-slate-500">selamanya</span>
                </div>

                <ul className="mt-6 space-y-3 border-t border-slate-200/70 pt-6 text-sm text-slate-700">
                  {[
                    { text: `Sehingga ${SAAS_PRICING.freeLimits.services} servis aktif`, on: true },
                    {
                      text: `Sehingga ${SAAS_PRICING.freeLimits.bookingsPerMonth} tempahan sebulan`,
                      on: true,
                    },
                    { text: 'Kalendar automatik & eksport .ICS', on: true },
                    { text: 'Bayar di Kaunter & QR DuitNow asas', on: true },
                    { text: 'Pautan resit WhatsApp manual', on: true },
                    { text: 'Laporan bulan lepas & eksport CSV / PDF', on: false },
                    { text: 'Add-on WhatsApp Auto-Blast real-time', on: false },
                  ].map((item) => (
                    <li
                      key={item.text}
                      className={`flex items-start gap-2.5 ${item.on ? '' : 'text-slate-400'}`}
                    >
                      {item.on ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={2.5} />
                      ) : (
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="mt-8 w-full min-h-[48px] rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#173B2E] transition-colors hover:bg-slate-50 cursor-pointer"
              >
                Daftar percuma
              </button>
            </div>

            {/* Pro Plan */}
            <div className="glass-dark flex flex-col justify-between rounded-3xl p-7">
              <div>
                <p className="font-display text-sm font-bold text-[#E3CB8A]">
                  {SAAS_PRICING.trialDays} hari percubaan percuma · Untuk operasi berkembang
                </p>
                <h3 className="mt-1 font-display text-xl font-extrabold text-white">Pro</h3>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-extrabold text-white tabular-nums">
                    RM{SAAS_PRICING.proMonthly}
                  </span>
                  <span className="text-sm text-emerald-100/75">sebulan</span>
                </div>

                <ul className="mt-6 space-y-3 border-t border-white/15 pt-6 text-sm text-emerald-50">
                  {[
                    'Servis, pakar & tempahan tanpa had',
                    'Pengesahan resit QR DuitNow terus di dashboard',
                    'Laporan bulanan + eksport CSV & cetak PDF',
                    'Resit & kalendar berjenama studio anda sendiri',
                    'Senarai peringatan harian & kawalan sekatan slot',
                    `Add-on WhatsApp Auto (+RM${SAAS_PRICING.waAddonMonthly}/bln) — real-time blast`,
                  ].map((text) => (
                    <li key={text} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E3CB8A]" strokeWidth={2.5} />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="w-full min-h-[48px] rounded-2xl bg-[#C9A44C] px-5 py-3 text-sm font-extrabold text-[#142A1D] transition-colors hover:bg-[#d8b765] cursor-pointer"
                >
                  Cuba Pro {SAAS_PRICING.trialDays} hari percuma
                </button>
                <p className="text-center text-xs text-emerald-100/70">
                  Bayar melalui QR DuitNow atau Touch &apos;n Go eWallet
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="soalan" className="border-t border-slate-200/70 bg-white/45 py-16 backdrop-blur-sm sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Soalan lazim
          </h2>

          <div className="mt-8 space-y-3">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="glass-panel group rounded-2xl p-5 open:bg-white/95 transition-colors"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-bold text-slate-950 sm:text-base">
                  <span>{faq.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="forest-hero py-16 text-center text-white sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E3CB8A]">
            <CalendarCheck className="h-4 w-4" />
            <span>Sedia dalam 1 minit</span>
          </div>
          <h2
            className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Berhenti balas slot secara manual. Automasi janji temu hari ini.
          </h2>
          <p className="mt-3 text-sm text-emerald-100/80 sm:text-base">
            {SAAS_PRICING.trialDays} hari Pro percuma, kemudian kekal Percuma atau naik taraf RM
            {SAAS_PRICING.proMonthly} sebulan.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="min-h-[50px] rounded-2xl bg-[#C9A44C] px-7 py-3 text-sm font-extrabold text-[#142A1D] hover:bg-[#d8b765] cursor-pointer whitespace-nowrap"
            >
              Daftar percuma sekarang
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[50px] rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer whitespace-nowrap"
            >
              Log masuk demo
            </button>
          </div>
        </div>
      </section>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200/80 bg-white/80 py-8 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-[#173B2E]" />
            <span className="font-display text-sm font-extrabold text-[#173B2E]">TemuFlow</span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} Sistem tempahan &amp; janji temu SaaS</span>
          </div>
          <div className="flex items-center gap-5 font-medium text-[#173B2E]">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:underline cursor-pointer"
            >
              Log masuk
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:underline cursor-pointer"
            >
              Daftar
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login-admin')}
              className="hover:underline cursor-pointer"
            >
              Panel Admin
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
