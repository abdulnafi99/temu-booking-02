import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  ExternalLink,
  Home,
  Lock,
  LogOut,
  MessageCircle,
  Search,
  Send,
  Store,
  Unlock,
  X,
} from 'lucide-react';
import {
  AppRoute,
  Booking,
  BookingStatus,
  BusinessSettings,
  PaymentMethod,
  SAAS_PRICING,
  SubPlanKey,
  SubscriptionPayment,
  TenantBusiness,
  WhatsAppLog,
  WhatsAppRule,
} from '../types/booking';
import { formatMalayDate, formatMalayDateShort, getOffsetDateISO } from '../utils/calendar';
import { getInitials, getPlanDisplayName, getTenantPlanInfo } from '../utils/saas';
import { buildWhatsAppLink, interpolateWhatsAppTemplate } from '../utils/whatsapp';
import { AppShell, ShellNavItem } from './AppShell';
import { FloatingNavItem } from './FloatingNav';

interface AdminConsoleProps {
  route: 'admin' | 'admin-bookings' | 'admin-whatsapp' | 'admin-biz';
  selectedBizId: string | null;
  onSelectBiz: (bizId: string) => void;
  onNavigate: (route: AppRoute) => void;
  tenants: TenantBusiness[];
  subPayments: SubscriptionPayment[];
  bookings: Booking[];
  whatsappRules: WhatsAppRule[];
  whatsappLogs: WhatsAppLog[];
  settings: BusinessSettings;
  onApproveSubPayment: (paymentId: string) => void;
  onRejectSubPayment: (paymentId: string) => void;
  onExtendTenant: (bizId: string, plan: SubPlanKey) => void;
  onToggleLockTenant: (bizId: string) => void;
  onVerifyDuitNow: (bookingId: string) => void;
  onMarkCounterPaid: (bookingId: string) => void;
  onUpdateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  onUpdateWhatsAppRule: (ruleId: string, updates: Partial<WhatsAppRule>) => void;
  onSendTestWhatsApp: (phone: string, recipientName: string) => void;
  onSwitchToBusiness: () => void;
  onLogout: () => void;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  route,
  selectedBizId,
  onSelectBiz,
  onNavigate,
  tenants,
  subPayments,
  bookings,
  whatsappRules,
  whatsappLogs,
  settings,
  onApproveSubPayment,
  onRejectSubPayment,
  onExtendTenant,
  onToggleLockTenant,
  onVerifyDuitNow,
  onMarkCounterPaid,
  onUpdateBookingStatus,
  onUpdateWhatsAppRule,
  onSendTestWhatsApp,
  onSwitchToBusiness,
  onLogout,
}) => {
  const todayISO = getOffsetDateISO(0);
  const [bizQuery, setBizQuery] = useState('');

  // Bookings filter
  const [bkQuery, setBkQuery] = useState('');
  const [bkStatus, setBkStatus] = useState<'all' | BookingStatus>('all');
  const [bkMethod, setBkMethod] = useState<'all' | PaymentMethod>('all');

  // WhatsApp rule editor
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [testPhone, setTestPhone] = useState('+60 12-498 3120');
  const [testRecipient, setTestRecipient] = useState('Aina Safiyah');

  const saasStats = useMemo(() => {
    const infoList = tenants.map((t) => ({ tenant: t, info: getTenantPlanInfo(t) }));
    const activePro = infoList.filter((x) => x.info.tier === 'pro');
    const expiringSoon = activePro.filter((x) => x.info.daysLeft <= 7);
    const trials = infoList.filter((x) => x.info.tier === 'trial');
    const free = infoList.filter((x) => x.info.tier === 'free');
    const paidWa = activePro.filter((x) => x.info.hasWaAddon && !x.info.waIsTrial);
    const mrr =
      activePro.length * SAAS_PRICING.proMonthly + paidWa.length * SAAS_PRICING.waAddonMonthly;
    const convPct = tenants.length ? Math.round((activePro.length / tenants.length) * 100) : 0;

    return {
      activeProCount: activePro.length,
      expiringSoonCount: expiringSoon.length,
      trialCount: trials.length,
      freeCount: free.length,
      paidWaCount: paidWa.length,
      mrr,
      convPct,
    };
  }, [tenants]);

  const pendingSubPayments = useMemo(
    () => subPayments.filter((p) => p.status === 'pending'),
    [subPayments]
  );

  const pendingQRBookingsCount = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.paymentMethod === 'duitnow_qr' &&
          b.paymentStatus === 'pending_verification' &&
          b.status !== 'cancelled'
      ).length,
    [bookings]
  );

  const filteredTenants = useMemo(() => {
    const q = bizQuery.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter((t) =>
      `${t.name} ${t.email} ${t.refCode} ${t.ownerName}`.toLowerCase().includes(q)
    );
  }, [tenants, bizQuery]);

  const selectedBiz = useMemo(
    () => tenants.find((t) => t.id === selectedBizId) || null,
    [tenants, selectedBizId]
  );

  const filteredBookings = useMemo(() => {
    const q = bkQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (bkStatus !== 'all' && b.status !== bkStatus) return false;
        if (bkMethod !== 'all' && b.paymentMethod !== bkMethod) return false;
        if (!q) return true;
        return `${b.customerName} ${b.referenceCode} ${b.serviceName} ${b.customerPhone}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => `${b.date} ${b.timeSlot}`.localeCompare(`${a.date} ${a.timeSlot}`));
  }, [bookings, bkQuery, bkStatus, bkMethod]);

  const reminderRule = whatsappRules.find((r) => r.trigger === 'reminder_24h');

  const sidebarItems: ShellNavItem[] = [
    { id: 'admin', label: 'Ringkasan SaaS', icon: Home, badgeCount: pendingSubPayments.length },
    {
      id: 'admin-bookings',
      label: 'Tempahan & QR',
      icon: ClipboardList,
      badgeCount: pendingQRBookingsCount,
    },
    { id: 'admin-whatsapp', label: 'Log WhatsApp', icon: MessageCircle },
    { id: 'switch-biz', label: 'Bisnes saya', icon: Store },
  ];

  const floatingItems: FloatingNavItem[] = [
    { id: 'admin', label: 'SaaS', icon: Home, badgeCount: pendingSubPayments.length },
    {
      id: 'admin-bookings',
      label: 'QR & Slot',
      icon: ClipboardList,
      badgeCount: pendingQRBookingsCount,
    },
    { id: 'admin-whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'switch-biz', label: 'User View', icon: Store },
  ];

  const handleSelectNav = (id: string) => {
    if (id === 'switch-biz') {
      onSwitchToBusiness();
      return;
    }
    onNavigate(id as AppRoute);
  };

  const pageHeader = {
    admin: { title: 'Ringkasan langganan', subtitle: formatMalayDate(todayISO) },
    'admin-biz': {
      title: selectedBiz?.name || 'Butiran pelanggan',
      subtitle: 'Pengurusan akaun bisnes SaaS',
    },
    'admin-bookings': {
      title: 'Tempahan & QR DuitNow',
      subtitle: 'Semakan bayaran & status slot',
    },
    'admin-whatsapp': {
      title: 'Pemantauan WhatsApp',
      subtitle: 'Peraturan & log real-time',
    },
  }[route];

  const tierTone = (tier: ReturnType<typeof getTenantPlanInfo>['tier'], daysLeft: number) => {
    if (tier === 'locked') return 'text-rose-700';
    if (tier === 'pro') return daysLeft <= 7 ? 'text-amber-700' : 'text-emerald-700';
    if (tier === 'trial') return 'text-[#8C6D1F]';
    return 'text-slate-500';
  };

  return (
    <AppShell
      brandSublabel="PANEL ADMIN"
      title={pageHeader.title}
      subtitle={pageHeader.subtitle}
      navItems={sidebarItems}
      floatingItems={floatingItems}
      activeId={route === 'admin-biz' ? 'admin' : route}
      onSelectNav={handleSelectNav}
      businessName="Admin TemuFlow"
      variant="admin"
      topAction={
        <button
          type="button"
          onClick={onSwitchToBusiness}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#C9A44C] px-3 py-1.5 text-xs font-extrabold text-[#142A1D] hover:bg-[#d5b35e] whitespace-nowrap cursor-pointer"
        >
          <Store className="h-3.5 w-3.5" />
          <span>User Dashboard</span>
        </button>
      }
      sidebarFooter={
        <div className="space-y-3">
          <p className="rounded-2xl border border-white/15 bg-white/8 p-3 text-[11px] leading-relaxed text-emerald-100/80">
            Admin memantau status langganan SaaS, kelulusan bayaran QR DuitNow &amp; sokongan
            operasi setiap bisnes.
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-semibold text-emerald-50/90 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Log keluar</span>
          </button>
        </div>
      }
    >
      <AnimatePresence mode="wait">
        {/* 1. ADMIN SAAS OVERVIEW (Exact structural mirror of MY VENDOR admin.js list()) */}
        {route === 'admin' && (
          <motion.div
            key="admin-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                Pantau MRR, akaun percubaan dan sahkan resit langganan QR DuitNow / TNG.
              </p>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={bizQuery}
                  onChange={(e) => setBizQuery(e.target.value)}
                  placeholder="Cari bisnes, emel atau kod"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white/85 pr-3.5 pl-10 text-xs text-slate-900 focus:border-[#173B2E] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* 4-Column SaaS KPI Strip */}
            <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-dark rounded-2xl p-5">
                <span className="text-xs font-medium text-[#E3CB8A]">Hasil bulanan (MRR)</span>
                <p className="mt-1.5 font-mono text-2xl font-extrabold text-white tabular-nums">
                  RM {saasStats.mrr.toFixed(0)}
                </p>
                <span className="mt-1 block text-[11px] text-emerald-100/75 font-mono tabular-nums">
                  {saasStats.activeProCount} Pro × RM{SAAS_PRICING.proMonthly} + {saasStats.paidWaCount} WA × RM{SAAS_PRICING.waAddonMonthly}
                </span>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <span className="text-xs text-slate-500">Pro berbayar</span>
                <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-950 tabular-nums">
                  {saasStats.activeProCount}
                </p>
                <span className="mt-1 block text-[11px] text-slate-500">
                  {saasStats.expiringSoonCount} tamat dalam 7 hari
                </span>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <span className="text-xs text-slate-500">Dalam percubaan</span>
                <p className="mt-1.5 font-mono text-2xl font-extrabold text-[#8C6D1F] tabular-nums">
                  {saasStats.trialCount}
                </p>
                <span className="mt-1 block text-[11px] text-slate-500">bakal pelanggan Pro</span>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <span className="text-xs text-slate-500">Pelan Percuma</span>
                <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-950 tabular-nums">
                  {saasStats.freeCount}
                </p>
                <span className="mt-1 block text-[11px] text-slate-500 tabular-nums">
                  daripada {tenants.length} berdaftar · {saasStats.convPct}% naik taraf
                </span>
              </div>
            </section>

            {/* 2fr : 1fr admin-grid (Pelanggan table + Bayaran menunggu queue) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              <section className="glass-panel overflow-hidden rounded-3xl lg:col-span-8">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-6 py-4">
                  <h2 className="font-display text-base font-bold text-slate-950">
                    Pelanggan SaaS
                  </h2>
                  <span className="text-xs text-slate-500">Tekan nama untuk butiran</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="bg-slate-900/[0.025] text-slate-500">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Bisnes</th>
                        <th className="px-4 py-3 font-semibold">Kod</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Pro hingga</th>
                        <th className="px-6 py-3 font-semibold text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/60">
                      {filteredTenants.map((t) => {
                        const info = getTenantPlanInfo(t);
                        return (
                          <tr key={t.id} className="hover:bg-white/60 transition-colors">
                            <td className="px-6 py-3.5">
                              <button
                                type="button"
                                onClick={() => onSelectBiz(t.id)}
                                className="text-left font-display font-bold text-[#173B2E] hover:underline cursor-pointer"
                              >
                                {t.name}
                              </button>
                              <p className="text-[11px] text-slate-500">{t.email}</p>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-slate-700 tabular-nums">
                              {t.refCode}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`font-semibold ${tierTone(info.tier, info.daysLeft)}`}>
                                {info.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-slate-600 tabular-nums">
                              {t.activeUntilISO ? formatMalayDateShort(t.activeUntilISO) : '—'}
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => onExtendTenant(t.id, 'pro')}
                                className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-[#173B2E] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                              >
                                +30h Pro
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredTenants.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                            Tiada bisnes sepadan dengan carian anda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Right Column: Pending Subscription Payments Queue */}
              <section className="glass-panel rounded-3xl p-6 lg:col-span-4">
                <div className="flex items-center justify-between gap-2 pb-3">
                  <h2 className="font-display text-base font-bold text-slate-950">
                    Bayaran menunggu
                  </h2>
                  <span className="font-mono text-xs font-bold text-[#ED2E67] tabular-nums">
                    {pendingSubPayments.length}
                  </span>
                </div>

                {pendingSubPayments.length === 0 ? (
                  <p className="border-t border-slate-200/70 pt-4 text-xs text-slate-500">
                    Tiada bayaran langganan menunggu pengesahan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/70 border-t border-slate-200/70">
                    {pendingSubPayments.map((p) => (
                      <div key={p.id} className="py-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectBiz(p.bizId)}
                              className="text-left font-display text-sm font-bold text-slate-950 hover:text-[#173B2E] hover:underline cursor-pointer"
                            >
                              {p.bizName}
                            </button>
                            <p className="text-xs text-slate-500">
                              {getPlanDisplayName(p.plan)} ·{' '}
                              {p.method === 'duitnow_qr' ? 'DuitNow QR' : "TNG eWallet"}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-extrabold text-[#173B2E] tabular-nums">
                            RM{p.amountRM}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                          Ruj: {p.ref} · {formatMalayDateShort(p.createdAtISO)}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onRejectSubPayment(p.id)}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Tolak</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onApproveSubPayment(p.id)}
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#173B2E] px-3 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer whitespace-nowrap"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Sahkan &amp; lanjut</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}

        {/* 2. TENANT DETAIL SCREEN (Exact structural mirror of MY VENDOR admin.js detail()) */}
        {route === 'admin-biz' && selectedBiz && (
          <motion.div
            key={`biz-${selectedBiz.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173B2E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Semua pelanggan</span>
            </button>

            {(() => {
              const info = getTenantPlanInfo(selectedBiz);
              const bizPays = subPayments.filter((p) => p.bizId === selectedBiz.id);
              const waReminderMsg = `Salam ${selectedBiz.ownerName}, ${
                selectedBiz.activeUntilISO
                  ? `langganan TemuFlow Pro untuk ${selectedBiz.name} aktif sehingga ${formatMalayDateShort(selectedBiz.activeUntilISO)}.`
                  : `${selectedBiz.name} kini di pelan ${info.label} TemuFlow.`
              } Naik taraf ke Pro RM${SAAS_PRICING.proMonthly}/bln (tambah WA Auto +RM${SAAS_PRICING.waAddonMonthly}) terus di aplikasi (Tetapan > Naik taraf). Terima kasih!`;

              return (
                <>
                  <div className="glass-panel flex flex-col gap-4 rounded-3xl p-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-4">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#173B2E] font-display text-lg font-extrabold text-[#E3CB8A]">
                        {getInitials(selectedBiz.name)}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2">
                          <h2 className="font-display text-xl font-extrabold text-slate-950">
                            {selectedBiz.name}
                          </h2>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className={`text-xs font-bold ${tierTone(info.tier, info.daysLeft)}`}>
                            {info.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                          Pro hingga {selectedBiz.activeUntilISO ? formatMalayDateShort(selectedBiz.activeUntilISO) : '—'} · WA Auto hingga {selectedBiz.waAddonUntilISO ? formatMalayDateShort(selectedBiz.waAddonUntilISO) : '—'} · Kod {selectedBiz.refCode}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onExtendTenant(selectedBiz.id, 'pro')}
                        className="min-h-[42px] rounded-xl bg-[#173B2E] px-3.5 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer whitespace-nowrap"
                      >
                        Beri Pro 30 hari
                      </button>
                      <button
                        type="button"
                        onClick={() => onExtendTenant(selectedBiz.id, 'wa_addon')}
                        className="min-h-[42px] rounded-xl bg-[#C9A44C] px-3.5 text-xs font-extrabold text-[#142A1D] hover:bg-[#d5b35e] cursor-pointer whitespace-nowrap"
                      >
                        Beri WA Auto 30 hari
                      </button>
                      <a
                        href={buildWhatsAppLink(selectedBiz.phone, waReminderMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Hantar peringatan</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onToggleLockTenant(selectedBiz.id)}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                      >
                        {selectedBiz.status === 'locked' ? (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Buka kunci</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Kunci akaun</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <section className="glass-panel rounded-3xl p-6 space-y-3">
                      <h3 className="font-display text-base font-bold text-slate-950">
                        Maklumat bisnes
                      </h3>
                      {[
                        ['Pemilik', selectedBiz.ownerName],
                        ['Emel', selectedBiz.email],
                        ['Telefon (WA)', selectedBiz.phone],
                        ['Lokasi', selectedBiz.branchLocation],
                        ['ID DuitNow', selectedBiz.duitNowMerchantId],
                        ['Didaftar', formatMalayDate(selectedBiz.createdAtISO)],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 text-xs">
                          <span className="text-slate-500">{k}</span>
                          <span className="text-right font-semibold text-slate-900">{v}</span>
                        </div>
                      ))}
                    </section>

                    <section className="glass-panel rounded-3xl p-6 space-y-4">
                      <h3 className="font-display text-base font-bold text-slate-950">
                        Penggunaan (kiraan sahaja)
                      </h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-2xl bg-slate-900/[0.035] p-4 text-center">
                          <span className="text-[11px] text-slate-500">Servis</span>
                          <p className="mt-1 font-mono text-2xl font-extrabold text-[#173B2E] tabular-nums">
                            {selectedBiz.stats.services}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-slate-900/[0.035] p-4 text-center">
                          <span className="text-[11px] text-slate-500">Tempahan</span>
                          <p className="mt-1 font-mono text-2xl font-extrabold text-[#173B2E] tabular-nums">
                            {selectedBiz.stats.bookingsMonth}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-slate-900/[0.035] p-4 text-center">
                          <span className="text-[11px] text-slate-500">WhatsApp</span>
                          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                            {selectedBiz.stats.whatsappSent}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">
                        Data peribadi pelanggan setiap bisnes kekal terasing mengikut ruang kerja
                        masing-masing.
                      </p>
                    </section>
                  </div>

                  <section className="glass-panel overflow-hidden rounded-3xl">
                    <div className="border-b border-slate-200/70 px-6 py-4">
                      <h3 className="font-display text-base font-bold text-slate-950">
                        Sejarah bayaran langganan
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[560px] text-left text-xs">
                        <thead className="bg-slate-900/[0.025] text-slate-500">
                          <tr>
                            <th className="px-6 py-3 font-semibold">Tarikh</th>
                            <th className="px-4 py-3 font-semibold">Pakej</th>
                            <th className="px-4 py-3 font-semibold">Kaedah</th>
                            <th className="px-4 py-3 font-semibold">Rujukan</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-6 py-3 font-semibold text-right">Jumlah</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60">
                          {bizPays.map((p) => (
                            <tr key={p.id}>
                              <td className="px-6 py-3.5 font-mono tabular-nums">
                                {formatMalayDateShort(p.createdAtISO)}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-900">
                                {getPlanDisplayName(p.plan)}
                              </td>
                              <td className="px-4 py-3.5 text-slate-600">
                                {p.method === 'duitnow_qr' ? 'DuitNow QR' : "TNG eWallet"}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-slate-700">{p.ref}</td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`font-semibold ${
                                    p.status === 'approved'
                                      ? 'text-emerald-700'
                                      : p.status === 'rejected'
                                      ? 'text-rose-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {p.status === 'approved'
                                    ? 'Disahkan'
                                    : p.status === 'rejected'
                                    ? 'Ditolak'
                                    : 'Menunggu'}
                                </span>
                              </td>
                              <td className="px-6 py-3.5 text-right font-mono font-bold tabular-nums">
                                RM {p.amountRM.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                          {bizPays.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                                Tiada rekod bayaran langganan lagi.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              );
            })()}
          </motion.div>
        )}

        {/* 3. ADMIN BOOKINGS & DUITNOW QR VERIFICATION */}
        {route === 'admin-bookings' && (
          <motion.div
            key="admin-bookings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={bkQuery}
                  onChange={(e) => setBkQuery(e.target.value)}
                  placeholder="Cari nama, kod, servis..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white/85 pr-3 pl-9 text-xs focus:border-[#173B2E] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-white bg-white/80 p-1">
                {[
                  { id: 'all' as const, label: 'Semua' },
                  { id: 'pending' as const, label: 'Menunggu QR' },
                  { id: 'confirmed' as const, label: 'Disahkan' },
                  { id: 'completed' as const, label: 'Selesai' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBkStatus(f.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      bkStatus === f.id ? 'bg-[#173B2E] text-white' : 'text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-white bg-white/80 p-1">
                {[
                  { id: 'all' as const, label: 'Semua' },
                  { id: 'duitnow_qr' as const, label: 'QR DuitNow' },
                  { id: 'pay_at_counter' as const, label: 'Kaunter' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBkMethod(m.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      bkMethod === m.id ? 'bg-[#C9A44C] text-[#142A1D]' : 'text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-panel overflow-hidden rounded-3xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="bg-slate-900/[0.025] text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Kod &amp; Slot</th>
                      <th className="px-4 py-3.5 font-semibold">Pelanggan</th>
                      <th className="px-4 py-3.5 font-semibold">Servis</th>
                      <th className="px-4 py-3.5 font-semibold">Kaedah</th>
                      <th className="px-4 py-3.5 font-semibold text-right">Jumlah</th>
                      <th className="px-5 py-3.5 font-semibold text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {filteredBookings.map((b) => {
                      const waText = reminderRule
                        ? interpolateWhatsAppTemplate(reminderRule.template, b, settings.businessName)
                        : `Peringatan tempahan ${b.referenceCode}`;
                      return (
                        <tr key={b.id} className="hover:bg-white/60">
                          <td className="px-5 py-3.5 font-mono tabular-nums">
                            <p className="font-bold text-slate-950">{b.referenceCode}</p>
                            <p className="text-[11px] text-slate-500">
                              {formatMalayDateShort(b.date)} · {b.timeSlot}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-slate-950">{b.customerName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{b.customerPhone}</p>
                          </td>
                          <td className="px-4 py-3.5 text-slate-800">{b.serviceName}</td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {b.paymentMethod === 'duitnow_qr' ? 'QR DuitNow' : 'Kaunter'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {b.paymentStatus === 'paid'
                                ? 'Dibayar'
                                : b.paymentStatus === 'pending_verification'
                                ? `Semak (${b.duitNowRef || 'QR'})`
                                : 'Belum bayar'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-[#173B2E] tabular-nums">
                            RM {b.priceRM.toFixed(2)}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              {b.paymentMethod === 'duitnow_qr' &&
                                b.paymentStatus === 'pending_verification' &&
                                b.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() => onVerifyDuitNow(b.id)}
                                    className="rounded-lg bg-[#ED2E67] px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
                                  >
                                    Sahkan QR
                                  </button>
                                )}
                              {b.paymentMethod === 'pay_at_counter' &&
                                b.paymentStatus !== 'paid' &&
                                b.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() => onMarkCounterPaid(b.id)}
                                    className="rounded-lg bg-[#173B2E] px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
                                  >
                                    Terima
                                  </button>
                                )}
                              {b.status === 'confirmed' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateBookingStatus(b.id, 'completed')}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                                >
                                  Selesai
                                </button>
                              )}
                              <a
                                href={buildWhatsAppLink(b.customerPhone, waText)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-600/30 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800"
                              >
                                WA
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* 4. ADMIN WHATSAPP LOGS & GLOBAL TEMPLATES */}
        {route === 'admin-whatsapp' && (
          <motion.div
            key="admin-wa"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <section className="glass-panel rounded-3xl p-6 space-y-4 lg:col-span-7">
              <h2 className="font-display text-base font-bold text-slate-950">
                Templat Automasi Global
              </h2>
              <div className="divide-y divide-slate-200/70">
                {whatsappRules.map((rule) => {
                  const isEdit = editingRuleId === rule.id;
                  return (
                    <div key={rule.id} className="py-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-950">{rule.title}</p>
                          <p className="text-xs text-slate-500">{rule.description}</p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingRuleId(isEdit ? null : rule.id)}
                            className="text-xs font-semibold text-[#173B2E] hover:underline cursor-pointer"
                          >
                            {isEdit ? 'Tutup' : 'Ubah'}
                          </button>
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) =>
                              onUpdateWhatsAppRule(rule.id, { enabled: e.target.checked })
                            }
                            className="h-4 w-4 accent-emerald-700 cursor-pointer"
                          />
                        </div>
                      </div>
                      {isEdit ? (
                        <textarea
                          rows={3}
                          value={rule.template}
                          onChange={(e) =>
                            onUpdateWhatsAppRule(rule.id, { template: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
                        />
                      ) : (
                        <p className="rounded-xl bg-slate-900/[0.03] px-3 py-2 text-xs text-slate-600">
                          {rule.template}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="space-y-5 lg:col-span-5">
              <section className="glass-panel rounded-3xl p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Hantar ujian WhatsApp
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    placeholder="Nama"
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
                  />
                  <input
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+60..."
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onSendTestWhatsApp(testPhone, testRecipient)}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 text-xs font-bold text-white cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Hantar Mesej Ujian</span>
                </button>
              </section>

              <section className="glass-panel rounded-3xl p-6">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Log penghantaran ({whatsappLogs.length})
                </h2>
                <div className="mt-3 max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
                  {whatsappLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-slate-200/70 bg-white/80 p-3 text-xs"
                    >
                      <div className="flex justify-between text-[11px]">
                        <span className="font-bold text-slate-900">{log.recipientName}</span>
                        <span className="font-mono text-emerald-700 tabular-nums">
                          {log.deliveryState} · {log.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{log.message}</p>
                      <a
                        href={buildWhatsAppLink(log.recipientPhone, log.message)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        <span>Buka WhatsApp</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
};
