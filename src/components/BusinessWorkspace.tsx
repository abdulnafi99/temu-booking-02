import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BarChart3,
  Briefcase,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Home,
  LogOut,
  MessageCircle,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Store,
  Unlock,
  X,
} from 'lucide-react';
import {
  AppRoute,
  BlockedSlot,
  Booking,
  BusinessSettings,
  PaymentMethod,
  SAAS_PRICING,
  ServiceItem,
  SubPlanKey,
  SubscriptionPayment,
  TenantBusiness,
  UserProfile,
  WhatsAppLog,
  WhatsAppRule,
} from '../types/booking';
import {
  STANDARD_TIME_SLOTS,
  buildGoogleCalendarUrl,
  downloadICSFile,
  formatMalayDate,
  formatMalayDateShort,
  formatMalayMonthYear,
  getDayShortLabel,
  getMonthCalendarDays,
  getOffsetDateISO,
  getUpcomingDates,
} from '../utils/calendar';
import { buildWhatsAppLink, interpolateWhatsAppTemplate } from '../utils/whatsapp';
import { downloadCSV, getInitials, getPlanDisplayName, getTenantPlanInfo } from '../utils/saas';
import { AppShell, ShellNavItem } from './AppShell';
import { FloatingNavItem } from './FloatingNav';
import { DuitNowQRCard } from './DuitNowQRCard';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

export type WorkspaceTab =
  | 'dashboard'
  | 'tempah'
  | 'kalendar'
  | 'servis'
  | 'laporan'
  | 'whatsapp'
  | 'tetapan'
  | 'langganan';

interface BusinessWorkspaceProps {
  activeTab: WorkspaceTab;
  onNavigate: (route: AppRoute) => void;
  currentTenant: TenantBusiness;
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  services: ServiceItem[];
  bookings: Booking[];
  blockedSlots: BlockedSlot[];
  settings: BusinessSettings;
  whatsappRules: WhatsAppRule[];
  whatsappLogs: WhatsAppLog[];
  subPayments: SubscriptionPayment[];
  onCreateBooking: (input: {
    service: ServiceItem;
    date: string;
    timeSlot: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    paymentMethod: PaymentMethod;
    duitNowRef?: string;
    notes?: string;
    calendarSynced: boolean;
    whatsappAutoNotify: boolean;
  }) => Booking;
  onVerifyDuitNow: (bookingId: string) => void;
  onMarkCounterPaid: (bookingId: string) => void;
  onCancelBooking: (bookingId: string) => void;
  onRescheduleBooking: (bookingId: string, newDate: string, newTimeSlot: string) => void;
  onToggleBlockSlot: (date: string, timeSlot: string, reason?: string) => void;
  onAddService: (service: Omit<ServiceItem, 'id'>) => void;
  onToggleServiceActive: (serviceId: string) => void;
  onUpdateWhatsAppRule: (ruleId: string, updates: Partial<WhatsAppRule>) => void;
  onSendTestWhatsApp: (phone: string, recipientName: string) => void;
  onTriggerWhatsAppReminder: (booking: Booking) => void;
  onUpdateSettings: (settings: BusinessSettings) => void;
  onSubmitSubPayment: (plan: SubPlanKey, method: 'duitnow_qr' | 'tng_ewallet', ref: string) => void;
  onSwitchToAdmin: () => void;
  onLogout: () => void;
}

export const BusinessWorkspace: React.FC<BusinessWorkspaceProps> = ({
  activeTab,
  onNavigate,
  currentTenant,
  profile,
  onUpdateProfile,
  services,
  bookings,
  blockedSlots,
  settings,
  whatsappRules,
  whatsappLogs,
  subPayments,
  onCreateBooking,
  onVerifyDuitNow,
  onMarkCounterPaid,
  onCancelBooking,
  onRescheduleBooking,
  onToggleBlockSlot,
  onAddService,
  onToggleServiceActive,
  onUpdateWhatsAppRule,
  onSendTestWhatsApp,
  onTriggerWhatsAppReminder,
  onUpdateSettings,
  onSubmitSubPayment,
  onSwitchToAdmin,
  onLogout,
}) => {
  const todayISO = getOffsetDateISO(0);
  const planInfo = useMemo(() => getTenantPlanInfo(currentTenant), [currentTenant]);
  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  // Dashboard filters
  const [filterServiceId, setFilterServiceId] = useState<string>('');
  const [calMonthDate] = useState(() => new Date());

  // Booking wizard state
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(activeServices[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('duitnow_qr');
  const [duitNowRefInput, setDuitNowRefInput] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [autoSyncCalendar, setAutoSyncCalendar] = useState(profile.autoExportICS);
  const [autoNotifyWA, setAutoNotifyWA] = useState(true);
  const [customerName, setCustomerName] = useState(profile.name);
  const [customerPhone, setCustomerPhone] = useState(profile.phone);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Calendar & Appointment inspection
  const [calYear, setCalYear] = useState(calMonthDate.getFullYear());
  const [calMonth, setCalMonth] = useState(calMonthDate.getMonth());
  const [selectedCalDate, setSelectedCalDate] = useState(todayISO);
  const [listFilter, setListFilter] = useState<'upcoming' | 'completed' | 'cancelled' | 'all'>('all');
  const [inspectBookingId, setInspectBookingId] = useState<string | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(getOffsetDateISO(1));
  const [rescheduleSlot, setRescheduleSlot] = useState('');

  // Service creation modal
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvCat, setNewSrvCat] = useState('Konsultasi');
  const [newSrvDur, setNewSrvDur] = useState('60');
  const [newSrvPrice, setNewSrvPrice] = useState('150');
  const [newSrvSpec, setNewSrvSpec] = useState('Dr. Hana Nadira');
  const [newSrvDesc, setNewSrvDesc] = useState('');

  // WhatsApp rule editor
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [testPhone, setTestPhone] = useState(profile.phone);
  const [testRecipient, setTestRecipient] = useState(profile.name);

  // Settings edit modal
  const [showEditBizModal, setShowEditBizModal] = useState(false);
  const [bizDraft, setBizDraft] = useState<BusinessSettings>(settings);
  const [profileDraft, setProfileDraft] = useState<UserProfile>(profile);

  // Subscribe (Langganan) state
  const [chosenPlan, setChosenPlan] = useState<SubPlanKey>('pro');
  const [subPayMethod, setSubPayMethod] = useState<'duitnow_qr' | 'tng_ewallet'>('duitnow_qr');
  const [subPayRef, setSubPayRef] = useState('');
  const [subPayError, setSubPayError] = useState('');

  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const calendarCells = useMemo(() => getMonthCalendarDays(calYear, calMonth), [calYear, calMonth]);

  const filteredDashboardBookings = useMemo(() => {
    if (!filterServiceId) return bookings;
    return bookings.filter((b) => b.serviceId === filterServiceId);
  }, [bookings, filterServiceId]);

  // Dashboard metrics mirroring MY VENDOR
  const dashStats = useMemo(() => {
    const list = filteredDashboardBookings;
    const total = list.length;
    const confirmed = list.filter((b) => b.status === 'confirmed').length;
    const pending = list.filter((b) => b.status === 'pending').length;
    const completed = list.filter((b) => b.status === 'completed').length;
    const cancelled = list.filter((b) => b.status === 'cancelled').length;
    const nonCancelled = total - cancelled;
    const attendanceRate = total > 0 ? Math.round((nonCancelled / total) * 100) : 0;

    const qrPaid = list
      .filter((b) => b.status !== 'cancelled' && b.paymentMethod === 'duitnow_qr' && b.paymentStatus === 'paid')
      .reduce((s, b) => s + b.priceRM, 0);
    const counterPaid = list
      .filter((b) => b.status !== 'cancelled' && b.paymentMethod === 'pay_at_counter' && b.paymentStatus === 'paid')
      .reduce((s, b) => s + b.priceRM, 0);
    const totalPaid = qrPaid + counterPaid;
    const pendingAmount = list
      .filter((b) => b.status !== 'cancelled' && b.paymentStatus !== 'paid')
      .reduce((s, b) => s + b.priceRM, 0);
    const pendingQRCount = list.filter(
      (b) => b.status !== 'cancelled' && b.paymentMethod === 'duitnow_qr' && b.paymentStatus === 'pending_verification'
    ).length;
    const cancelledValue = list
      .filter((b) => b.status === 'cancelled')
      .reduce((s, b) => s + b.priceRM, 0);

    return {
      total,
      confirmed,
      pending,
      completed,
      cancelled,
      nonCancelled,
      attendanceRate,
      qrPaid,
      counterPaid,
      totalPaid,
      pendingAmount,
      pendingQRCount,
      cancelledValue,
    };
  }, [filteredDashboardBookings]);

  // Vertical 14-day daily chart (last 7 days + next 7 days)
  const dailyBars = useMemo(() => {
    const days: { iso: string; dayLabel: string; count: number; revenue: number; isToday: boolean }[] = [];
    for (let offset = -6; offset <= 7; offset++) {
      const iso = getOffsetDateISO(offset);
      const dayList = filteredDashboardBookings.filter((b) => b.date === iso && b.status !== 'cancelled');
      days.push({
        iso,
        dayLabel: iso.split('-')[2],
        count: dayList.length,
        revenue: dayList.reduce((s, b) => s + b.priceRM, 0),
        isToday: offset === 0,
      });
    }
    const maxRev = Math.max(...days.map((d) => d.revenue), 200);
    return { days, maxRev };
  }, [filteredDashboardBookings]);

  // Horizontal bar chart per service (mirroring MY VENDOR vendorChart hbars)
  const servicePerformance = useMemo(() => {
    const rows = services.map((srv) => {
      const sBookings = bookings.filter((b) => b.serviceId === srv.id && b.status !== 'cancelled');
      const rev = sBookings.reduce((s, b) => s + b.priceRM, 0);
      return {
        id: srv.id,
        name: srv.name,
        category: srv.category,
        count: sBookings.length,
        revenue: rev,
      };
    });
    rows.sort((a, b) => b.revenue - a.revenue);
    const maxRev = Math.max(...rows.map((r) => r.revenue), 1);
    const totalRev = rows.reduce((s, r) => s + r.revenue, 0) || 1;
    return { rows, maxRev, totalRev };
  }, [services, bookings]);

  const actionItemsToday = useMemo(() => {
    const pendingQR = bookings.filter(
      (b) => b.status !== 'cancelled' && b.paymentMethod === 'duitnow_qr' && b.paymentStatus === 'pending_verification'
    );
    const counterDue = bookings.filter(
      (b) => b.status !== 'cancelled' && b.date === todayISO && b.paymentMethod === 'pay_at_counter' && b.paymentStatus !== 'paid'
    );
    return { pendingQR, counterDue };
  }, [bookings, todayISO]);

  const recentBookings = useMemo(
    () =>
      [...filteredDashboardBookings]
        .sort((a, b) => `${b.date} ${b.timeSlot}`.localeCompare(`${a.date} ${a.timeSlot}`))
        .slice(0, 6),
    [filteredDashboardBookings]
  );

  const selectedService = useMemo(
    () => activeServices.find((s) => s.id === selectedServiceId) || activeServices[0],
    [activeServices, selectedServiceId]
  );

  const draftReferenceCode = useMemo(() => {
    const cleanDate = selectedDate.replace(/-/g, '').slice(4);
    const cleanTime = (selectedTimeSlot || '1000').replace(':', '');
    return `TF-${cleanDate}-${cleanTime}`;
  }, [selectedDate, selectedTimeSlot]);

  const getSlotStatus = (dateISO: string, slot: string): 'available' | 'booked' | 'blocked' => {
    if (blockedSlots.some((bl) => bl.date === dateISO && bl.timeSlot === slot)) return 'blocked';
    if (bookings.some((b) => b.date === dateISO && b.timeSlot === slot && b.status !== 'cancelled')) {
      return 'booked';
    }
    return 'available';
  };

  const bookingCreatedRule = useMemo(
    () => whatsappRules.find((r) => r.trigger === 'booking_created'),
    [whatsappRules]
  );

  const previewWAMessage = useMemo(() => {
    if (!selectedService || !bookingCreatedRule) return '';
    const sample: Booking = {
      id: 'preview',
      referenceCode: draftReferenceCode,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      specialistName: selectedService.specialistName,
      customerName: customerName || profile.name,
      customerPhone: customerPhone || profile.phone,
      customerEmail: profile.email,
      date: selectedDate,
      timeSlot: selectedTimeSlot || '10:00',
      durationMinutes: selectedService.durationMinutes,
      priceRM: selectedService.priceRM,
      paymentMethod,
      paymentStatus: paymentMethod === 'duitnow_qr' ? 'pending_verification' : 'pay_at_counter',
      status: paymentMethod === 'duitnow_qr' ? 'pending' : 'confirmed',
      calendarSynced: autoSyncCalendar,
      whatsappAutoNotify: autoNotifyWA,
      createdAt: 'Sekarang',
    };
    return interpolateWhatsAppTemplate(bookingCreatedRule.template, sample, settings.businessName);
  }, [
    selectedService,
    bookingCreatedRule,
    draftReferenceCode,
    customerName,
    customerPhone,
    profile.name,
    profile.phone,
    profile.email,
    selectedDate,
    selectedTimeSlot,
    paymentMethod,
    autoSyncCalendar,
    autoNotifyWA,
    settings.businessName,
  ]);

  const inspectedBooking = useMemo(
    () => bookings.find((b) => b.id === inspectBookingId) || null,
    [bookings, inspectBookingId]
  );

  const filteredCalendarList = useMemo(() => {
    const sorted = [...bookings].sort((a, b) =>
      `${b.date} ${b.timeSlot}`.localeCompare(`${a.date} ${a.timeSlot}`)
    );
    if (listFilter === 'upcoming') {
      return sorted.filter((b) => b.status === 'confirmed' || b.status === 'pending');
    }
    if (listFilter === 'completed') return sorted.filter((b) => b.status === 'completed');
    if (listFilter === 'cancelled') return sorted.filter((b) => b.status === 'cancelled');
    return sorted;
  }, [bookings, listFilter]);

  const mySubPayments = useMemo(
    () => subPayments.filter((p) => p.bizId === currentTenant.id),
    [subPayments, currentTenant.id]
  );
  const myPendingSub = mySubPayments.find((p) => p.status === 'pending');

  const getStatusLabel = (status: Booking['status']) => {
    switch (status) {
      case 'confirmed':
        return { text: 'Disahkan', cls: 'text-emerald-700' };
      case 'pending':
        return { text: 'Semak QR', cls: 'text-[#ED2E67]' };
      case 'completed':
        return { text: 'Selesai', cls: 'text-slate-600' };
      case 'cancelled':
        return { text: 'Batal', cls: 'text-rose-700' };
    }
  };

  const handleConfirmBooking = () => {
    if (!selectedService || !selectedTimeSlot) return;
    const created = onCreateBooking({
      service: selectedService,
      date: selectedDate,
      timeSlot: selectedTimeSlot,
      customerName: customerName.trim() || profile.name,
      customerPhone: customerPhone.trim() || profile.phone,
      customerEmail: profile.email,
      paymentMethod,
      duitNowRef:
        paymentMethod === 'duitnow_qr'
          ? duitNowRefInput.trim() || `DNQR-${Math.floor(1000000 + Math.random() * 9000000)}`
          : undefined,
      notes: bookingNotes.trim() || undefined,
      calendarSynced: autoSyncCalendar,
      whatsappAutoNotify: autoNotifyWA,
    });
    if (autoSyncCalendar) {
      downloadICSFile(created, settings.businessName, settings.branchLocation);
    }
    setConfirmedBooking(created);
    setBookingNotes('');
    setDuitNowRefInput('');
  };

  const handleExportBookingsCSV = () => {
    downloadCSV(`temuflow-tempahan-${todayISO}.csv`, [
      ['Kod', 'Tarikh', 'Masa', 'Pelanggan', 'Telefon', 'Servis', 'Pakar', 'Kaedah', 'Status Bayaran', 'Status', 'Jumlah (RM)'],
      ...bookings.map((b) => [
        b.referenceCode,
        b.date,
        b.timeSlot,
        b.customerName,
        b.customerPhone,
        b.serviceName,
        b.specialistName,
        b.paymentMethod === 'duitnow_qr' ? 'QR DuitNow' : 'Bayar di Kaunter',
        b.paymentStatus === 'paid' ? 'Dibayar' : b.paymentStatus === 'pending_verification' ? 'Menunggu Semakan' : 'Belum Dibayar',
        getStatusLabel(b.status).text,
        b.priceRM.toFixed(2),
      ]),
    ]);
  };

  const handleCreateServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvName.trim()) return;
    onAddService({
      name: newSrvName.trim(),
      category: newSrvCat.trim() || 'Umum',
      durationMinutes: Number(newSrvDur) || 60,
      priceRM: Number(newSrvPrice) || 100,
      specialistName: newSrvSpec.trim() || 'Pakar Studio',
      specialistRole: 'Pakar Bertauliah',
      description: newSrvDesc.trim() || 'Servis janji temu tersedia untuk tempahan atas talian.',
      active: true,
    });
    setNewSrvName('');
    setNewSrvDesc('');
    setShowAddServiceModal(false);
  };

  const handleSaveBizEdit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(bizDraft);
    onUpdateProfile(profileDraft);
    setCustomerName(profileDraft.name);
    setCustomerPhone(profileDraft.phone);
    setShowEditBizModal(false);
  };

  const handleSubmitUpgrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subPayRef.trim()) {
      setSubPayError('Sila masukkan nombor rujukan bayaran anda.');
      return;
    }
    setSubPayError('');
    onSubmitSubPayment(chosenPlan, subPayMethod, subPayRef.trim());
    setSubPayRef('');
  };

  const sidebarItems: ShellNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'tempah', label: 'Tempah Slot', icon: CalendarPlus },
    { id: 'kalendar', label: 'Kalendar', icon: Calendar, badgeCount: dashStats.pendingQRCount },
    { id: 'servis', label: 'Servis', icon: Briefcase },
    { id: 'laporan', label: 'Laporan', icon: BarChart3 },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'tetapan', label: 'Tetapan', icon: Settings },
  ];

  // Clean 5-item smooth floating bottom dock for rapid touch & desktop navigation
  const floatingItems: FloatingNavItem[] = [
    { id: 'dashboard', label: 'Utama', icon: Home },
    { id: 'tempah', label: 'Tempah', icon: CalendarPlus },
    { id: 'kalendar', label: 'Kalendar', icon: Calendar, badgeCount: dashStats.pendingQRCount },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'laporan', label: 'Laporan', icon: BarChart3 },
  ];

  const pageMeta: Record<WorkspaceTab, { title: string; subtitle: string }> = {
    dashboard: { title: settings.businessName, subtitle: 'Dashboard' },
    tempah: { title: 'Tempah Janji Temu', subtitle: 'Kalendar automatik & pembayaran' },
    kalendar: { title: 'Kalendar & Jadual', subtitle: 'Kawalan slot masa langsung' },
    servis: { title: 'Katalog Servis', subtitle: `${activeServices.length} servis aktif` },
    laporan: { title: 'Laporan', subtitle: formatMalayMonthYear(calMonthDate.getFullYear(), calMonthDate.getMonth()) },
    whatsapp: { title: 'Notifikasi WhatsApp', subtitle: 'Automasi & log real-time' },
    tetapan: { title: 'Tetapan', subtitle: 'Profil, pelan & DuitNow QR' },
    langganan: { title: 'Naik Taraf Pro', subtitle: 'Bayar melalui QR DuitNow / TNG' },
  };

  const banner =
    planInfo.tier === 'locked' ? (
      <div className="bg-rose-800 px-4 py-2 text-center text-xs font-semibold text-white">
        Akaun anda dikunci oleh admin. Hubungi pentadbir TemuFlow.
      </div>
    ) : planInfo.tier === 'trial' ? (
      <button
        type="button"
        onClick={() => onNavigate('langganan')}
        className="flex w-full items-center justify-center gap-2 bg-[#E3CB8A] px-4 py-2 text-xs font-bold text-[#142A1D] transition-colors hover:bg-[#ecd79d] cursor-pointer"
      >
        <span>
          Percubaan Pro: {planInfo.daysLeft} hari lagi · Klik untuk naik taraf (RM
          {SAAS_PRICING.proMonthly}/bln) →
        </span>
      </button>
    ) : planInfo.tier === 'free' ? (
      <button
        type="button"
        onClick={() => onNavigate('langganan')}
        className="flex w-full items-center justify-center gap-2 bg-[#ECEFE9] px-4 py-2 text-xs font-semibold text-[#173B2E] border-b border-slate-200 hover:bg-[#e2e7df] cursor-pointer"
      >
        <span>
          Pelan Percuma ({activeServices.length}/{SAAS_PRICING.freeLimits.services} servis) · Naik
          taraf ke Pro tanpa had →
        </span>
      </button>
    ) : null;

  const chosenPlanAmount =
    chosenPlan === 'pro'
      ? SAAS_PRICING.proMonthly
      : chosenPlan === 'wa_addon'
      ? SAAS_PRICING.waAddonMonthly
      : SAAS_PRICING.proMonthly + SAAS_PRICING.waAddonMonthly;

  return (
    <AppShell
      title={pageMeta[activeTab].title}
      subtitle={pageMeta[activeTab].subtitle}
      navItems={sidebarItems}
      floatingItems={floatingItems}
      activeId={activeTab === 'langganan' ? 'tetapan' : activeTab}
      onSelectNav={(id) => onNavigate(id as AppRoute)}
      businessName={settings.businessName}
      onAvatarClick={() => onNavigate('tetapan')}
      banner={banner}
      topAction={
        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E3CB8A]/40 bg-[#0F2920] px-3 py-1.5 text-xs font-bold text-[#E3CB8A] transition-colors hover:bg-black/40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Admin</span>
        </button>
      }
      variant="user"
    >
      <AnimatePresence mode="wait">
        {/* 1. DASHBOARD (Exact structural mirror of MY VENDOR dashboard.js) */}
        {activeTab === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 0.9, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Compact Filter Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-xl border border-slate-200/90 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-700 backdrop-blur-md">
                {formatMalayMonthYear(calMonthDate.getFullYear(), calMonthDate.getMonth())}
              </div>
              <select
                value={filterServiceId}
                onChange={(e) => setFilterServiceId(e.target.value)}
                aria-label="Tapis ikut servis"
                className="min-h-[38px] rounded-xl border border-slate-200/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-800 backdrop-blur-md focus:border-[#173B2E] focus:outline-none cursor-pointer"
              >
                <option value="">Semua servis ({services.length})</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Hero Glass Rate Card (mirrors .glass.hero-card) */}
            <section className="glass-panel rounded-3xl p-6">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-medium">
                  Kadar kehadiran · {formatMalayMonthYear(calMonthDate.getFullYear(), calMonthDate.getMonth())}
                </span>
                <span className="font-mono font-semibold text-[#173B2E] tabular-nums">
                  {activeServices.length} servis aktif
                </span>
              </div>
              <div className="mt-2 font-mono text-4xl font-extrabold tracking-tight text-[#173B2E] sm:text-5xl tabular-nums">
                {dashStats.attendanceRate}%
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${dashStats.attendanceRate}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 0.9, 0.3, 1] }}
                  className="h-full rounded-full bg-[#173B2E]"
                />
              </div>
              <p className="mt-2.5 text-xs text-slate-600 tabular-nums">
                {dashStats.nonCancelled} daripada {dashStats.total} janji temu kekal aktif / hadir (
                {dashStats.cancelled} dibatalkan)
              </p>
            </section>

            {/* 4-Column Stat Tile Grid + 2-Col Featured Tiles (mirrors .stats) */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="glass-panel rounded-2xl p-4">
                <span className="text-xs text-slate-500">Jumlah tempahan</span>
                <p className="mt-1 font-mono text-2xl font-extrabold text-slate-950 tabular-nums">
                  {dashStats.total}
                </p>
                <span className="text-[11px] text-slate-500">sesi direkodkan</span>
              </div>
              <div className="glass-panel rounded-2xl p-4">
                <span className="text-xs text-slate-500">Disahkan &amp; selesai</span>
                <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {dashStats.confirmed + dashStats.completed}
                </p>
                <span className="text-[11px] text-slate-500">
                  {dashStats.completed} sudah selesai
                </span>
              </div>
              <div className="glass-panel rounded-2xl p-4">
                <span className="text-xs text-slate-500">Semakan QR DuitNow</span>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[#ED2E67] tabular-nums">
                  {dashStats.pendingQRCount}
                </p>
                <span className="text-[11px] text-slate-500">menunggu sahkan</span>
              </div>
              <div className="glass-panel rounded-2xl p-4">
                <span className="text-xs text-slate-500">Dibatalkan</span>
                <p className="mt-1 font-mono text-2xl font-extrabold text-slate-700 tabular-nums">
                  {dashStats.cancelled}
                </p>
                <span className="text-[11px] text-slate-500">slot dibuka semula</span>
              </div>

              <div className="glass-panel rounded-2xl p-4">
                <span className="text-xs text-slate-500">Hasil QR DuitNow</span>
                <p className="mt-1 font-mono text-xl font-extrabold text-slate-950 tabular-nums">
                  RM {dashStats.qrPaid.toFixed(0)}
                </p>
                <span className="text-[11px] text-slate-500">sudah disahkan</span>
              </div>
              <div className="glass-panel rounded-2xl p-4">
                <span className="text-xs text-slate-500">Bayar di kaunter</span>
                <p className="mt-1 font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                  RM {dashStats.counterPaid.toFixed(0)}
                </p>
                <span className="text-[11px] text-slate-500">tunai / kad selesai</span>
              </div>

              {/* Featured Gold Highlight Card (WhatsApp Live) */}
              <button
                type="button"
                onClick={() => onNavigate('whatsapp')}
                className="col-span-2 rounded-2xl border border-[#C9A44C]/45 bg-[#E3CB8A]/40 p-4 text-left backdrop-blur-md transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#173B2E]">
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Notifikasi WhatsApp real-time</span>
                  </span>
                  <span>Buka log →</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[#142A1D] tabular-nums">
                  {whatsappLogs.length} mesej
                </p>
                <span className="text-[11px] text-[#173B2E]/80">
                  {whatsappRules.filter((r) => r.enabled).length} peraturan automasi aktif
                </span>
              </button>

              {/* Featured Dark Forest Card (Pending Payment) */}
              <div className="glass-dark col-span-2 rounded-2xl p-4 lg:col-span-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <span className="text-xs font-medium text-[#E3CB8A]">
                    Menunggu bayaran / pengesahan (semua masa)
                  </span>
                  <p className="mt-0.5 font-mono text-2xl font-extrabold text-white tabular-nums">
                    RM {dashStats.pendingAmount.toFixed(2)}
                  </p>
                </div>
                <p className="text-xs text-emerald-100/80 tabular-nums">
                  Jumlah hasil sudah diterima: <strong className="font-mono text-white">RM {dashStats.totalPaid.toFixed(2)}</strong>
                </p>
              </div>
            </section>

            {/* Primary Gold Action Button (exact MY VENDOR pattern) */}
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                setWizardStep(1);
                onNavigate('tempah');
              }}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#C9A44C] px-6 py-3.5 font-display text-base font-extrabold text-[#142A1D] shadow-lg shadow-[#C9A44C]/25 transition-all hover:bg-[#d5b35e] active:scale-[0.99] cursor-pointer"
            >
              <Plus className="h-5 w-5" strokeWidth={2.5} />
              <span>Tempah Janji Temu Baru</span>
            </button>

            {/* Charts Row: Daily Vertical Bars + Horizontal Service Performance */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <section className="glass-panel rounded-3xl p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-950">
                    Tempahan harian (14 hari)
                  </h2>
                  <span className="text-xs text-slate-500">Termasuk minggu hadapan</span>
                </div>

                <div
                  className="mt-5 flex h-40 items-end gap-1.5"
                  role="img"
                  aria-label="Carta tempahan harian 14 hari"
                >
                  {dailyBars.days.map((d) => {
                    const heightPct = d.revenue > 0 ? Math.max(14, Math.round((d.revenue / dailyBars.maxRev) * 100)) : 5;
                    return (
                      <div
                        key={d.iso}
                        title={`${formatMalayDateShort(d.iso)}: ${d.count} sesi (RM ${d.revenue})`}
                        className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <motion.span
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{ duration: 0.5, ease: [0.22, 0.9, 0.3, 1] }}
                          style={{ height: `${heightPct}%`, transformOrigin: 'bottom' }}
                          className={`w-full rounded-t-lg transition-colors ${
                            d.isToday
                              ? 'bg-[#C9A44C]'
                              : d.count > 0
                              ? 'bg-[#173B2E]'
                              : 'bg-slate-200/80'
                          }`}
                        />
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            d.isToday ? 'font-bold text-[#173B2E]' : 'text-slate-400'
                          }`}
                        >
                          {d.dayLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="glass-panel rounded-3xl p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-950">
                    Hasil ikut servis
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('servis')}
                    className="text-xs font-semibold text-[#173B2E] hover:underline cursor-pointer"
                  >
                    Lihat semua
                  </button>
                </div>

                <div className="mt-4 space-y-3.5">
                  {servicePerformance.rows.map((row, idx) => {
                    const widthPct = Math.max(4, Math.round((row.revenue / servicePerformance.maxRev) * 100));
                    const sharePct = Math.round((row.revenue / servicePerformance.totalRev) * 100);
                    return (
                      <div key={row.id}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-slate-900">{row.name}</span>
                          <span className="font-mono font-bold text-slate-950 tabular-nums shrink-0">
                            RM {row.revenue.toFixed(0)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/75">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${widthPct}%` }}
                            transition={{ duration: 0.6, delay: idx * 0.06, ease: [0.22, 0.9, 0.3, 1] }}
                            className={`h-full rounded-full ${
                              idx === 0 ? 'bg-[#C9A44C]' : 'bg-[#173B2E]'
                            }`}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                          {row.count} tempahan · {sharePct}% daripada jumlah
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Perlu Tindakan Hari Ini (exact MY VENDOR remindersBlock pattern) */}
            {(actionItemsToday.pendingQR.length > 0 || actionItemsToday.counterDue.length > 0) && (
              <section className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Perlu tindakan hari ini
                </h2>
                <div className="glass-panel divide-y divide-slate-200/70 overflow-hidden rounded-3xl">
                  {actionItemsToday.pendingQR.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <QrCode className="h-5 w-5 shrink-0 text-[#ED2E67]" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-950">
                            Sahkan QR DuitNow: {b.customerName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {b.duitNowRef || b.referenceCode} · RM {b.priceRM.toFixed(2)} · {b.timeSlot}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onVerifyDuitNow(b.id)}
                        className="min-h-[38px] rounded-xl bg-[#ED2E67] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#d6245a] cursor-pointer whitespace-nowrap"
                      >
                        Sahkan QR
                      </button>
                    </div>
                  ))}
                  {actionItemsToday.counterDue.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Store className="h-5 w-5 shrink-0 text-[#173B2E]" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-950">
                            Bayar di kaunter: {b.customerName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {b.referenceCode} · Jam {b.timeSlot} · RM {b.priceRM.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onMarkCounterPaid(b.id)}
                        className="min-h-[38px] rounded-xl bg-[#173B2E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer whitespace-nowrap"
                      >
                        Terima Bayaran
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recent Appointments List (mirrors MY VENDOR Hantaran terkini) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Janji temu terkini
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('kalendar')}
                  className="text-xs font-semibold text-[#173B2E] hover:underline cursor-pointer"
                >
                  Lihat kalendar
                </button>
              </div>
              <div className="glass-panel divide-y divide-slate-200/70 overflow-hidden rounded-3xl">
                {recentBookings.map((b) => {
                  const st = getStatusLabel(b.status);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setInspectBookingId(b.id);
                        setIsRescheduling(false);
                        setRescheduleDate(b.date);
                        setRescheduleSlot('');
                      }}
                      className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-white/75 cursor-pointer"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#173B2E]/10 font-display text-xs font-bold text-[#173B2E]">
                        {getInitials(b.customerName)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-950">
                          {b.customerName}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {b.referenceCode} · {b.serviceName} · {formatMalayDateShort(b.date)} ({b.timeSlot})
                        </span>
                      </span>
                      <span className="text-right shrink-0">
                        <span className="block font-mono text-xs font-bold text-slate-950 tabular-nums">
                          RM {b.priceRM.toFixed(0)}
                        </span>
                        <span className={`block text-[11px] font-semibold ${st.cls}`}>
                          {st.text}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </motion.div>
        )}

        {/* 2. TEMPAH SLOT (3-Step Booking Wizard with DuitNow QR & Pay at Counter) */}
        {activeTab === 'tempah' && (
          <motion.div
            key="tempah"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {confirmedBooking ? (
              <div className="glass-panel rounded-3xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-5">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                        Tempahan Berjaya · {confirmedBooking.referenceCode}
                      </p>
                      <h2 className="font-display text-xl font-extrabold text-slate-950">
                        {confirmedBooking.serviceName}
                      </h2>
                    </div>
                  </div>
                  <p className="font-mono text-xl font-extrabold text-[#173B2E] tabular-nums">
                    RM {confirmedBooking.priceRM.toFixed(2)}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-7">
                    <div className="grid grid-cols-2 gap-4 text-sm border-b border-slate-200/70 pb-4">
                      <div>
                        <p className="text-xs text-slate-500">Pelanggan</p>
                        <p className="mt-1 font-bold text-slate-950">{confirmedBooking.customerName}</p>
                        <p className="font-mono text-xs text-slate-500">{confirmedBooking.customerPhone}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Tarikh &amp; Masa</p>
                        <p className="mt-1 font-bold text-slate-950">
                          {formatMalayDate(confirmedBooking.date)}
                        </p>
                        <p className="font-mono text-xs font-semibold text-[#173B2E] tabular-nums">
                          {confirmedBooking.timeSlot} ({confirmedBooking.durationMinutes} minit)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          downloadICSFile(confirmedBooking, settings.businessName, settings.branchLocation)
                        }
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <CalendarCheck className="h-4 w-4 text-[#173B2E]" />
                        <span>Muat Turun .ICS</span>
                      </button>
                      <a
                        href={buildGoogleCalendarUrl(
                          confirmedBooking,
                          settings.businessName,
                          settings.branchLocation
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-4 w-4 text-slate-600" />
                        <span>Google Calendar</span>
                      </a>
                      <a
                        href={buildWhatsAppLink(
                          confirmedBooking.customerPhone,
                          bookingCreatedRule
                            ? interpolateWhatsAppTemplate(
                                bookingCreatedRule.template,
                                confirmedBooking,
                                settings.businessName
                              )
                            : `Tempahan ${confirmedBooking.referenceCode} direkodkan.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Hantar Resit WhatsApp</span>
                      </a>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmedBooking(null);
                          setWizardStep(1);
                          setSelectedTimeSlot('');
                          onNavigate('kalendar');
                        }}
                        className="min-h-[44px] rounded-xl bg-[#173B2E] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer"
                      >
                        Lihat dalam Kalendar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmedBooking(null);
                          setWizardStep(1);
                          setSelectedTimeSlot('');
                        }}
                        className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Tempah Slot Lain
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    {confirmedBooking.paymentMethod === 'duitnow_qr' ? (
                      <DuitNowQRCard
                        merchantName={settings.duitNowMerchantName}
                        merchantId={settings.duitNowMerchantId}
                        amountRM={confirmedBooking.priceRM}
                        referenceCode={confirmedBooking.referenceCode}
                        compact
                      />
                    ) : (
                      <div className="glass-dark rounded-2xl p-6 text-center">
                        <Store className="mx-auto h-8 w-8 text-[#E3CB8A]" />
                        <p className="mt-3 text-xs font-semibold text-[#E3CB8A]">
                          Pas Bayar di Kaunter
                        </p>
                        <p className="mt-1 font-mono text-2xl font-extrabold tracking-wider text-white tabular-nums">
                          {confirmedBooking.referenceCode}
                        </p>
                        <p className="mt-2 font-mono text-xs text-emerald-100/80 tabular-nums">
                          Jumlah perlu dibayar: RM {confirmedBooking.priceRM.toFixed(2)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="glass-panel flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p className="text-xs font-medium text-slate-600">
                    Slot disegerakkan secara automatik bersama kalendar induk.
                  </p>
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start sm:self-auto">
                    {[
                      { s: 1 as const, label: '01. Servis' },
                      { s: 2 as const, label: '02. Kalendar' },
                      { s: 3 as const, label: '03. Bayaran & WA' },
                    ].map((st) => (
                      <button
                        key={st.s}
                        type="button"
                        onClick={() => {
                          if (st.s === 3 && !selectedTimeSlot) return;
                          setWizardStep(st.s);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          wizardStep === st.s
                            ? 'bg-[#173B2E] text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {wizardStep === 1 && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {activeServices.map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          setSelectedServiceId(srv.id);
                          setWizardStep(2);
                        }}
                        className={`glass-panel flex items-stretch gap-4 rounded-3xl p-4 text-left transition-all hover:bg-white cursor-pointer ${
                          srv.id === selectedService?.id ? 'ring-2 ring-[#173B2E]' : ''
                        }`}
                      >
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
                          <SafeImage
                            src={srv.imageUrl}
                            alt={srv.name}
                            fallbackTitle={srv.category}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <p className="text-xs text-slate-500">
                              {srv.category} · {srv.durationMinutes} min · {srv.specialistName}
                            </p>
                            <h3 className="mt-1 font-display text-sm font-bold text-slate-950">
                              {srv.name}
                            </h3>
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="font-mono text-sm font-extrabold text-[#173B2E] tabular-nums">
                              RM {srv.priceRM.toFixed(2)}
                            </span>
                            <span className="text-xs font-semibold text-slate-600">Pilih →</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {wizardStep === 2 && selectedService && (
                  <div className="glass-panel rounded-3xl p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-4">
                      <div>
                        <p className="text-xs text-slate-500">Servis dipilih</p>
                        <h2 className="font-display text-lg font-extrabold text-slate-950">
                          {selectedService.name}
                        </h2>
                        <p className="text-xs text-slate-600">
                          {selectedService.specialistName} · {selectedService.durationMinutes}m ·{' '}
                          <span className="font-mono font-bold tabular-nums">
                            RM {selectedService.priceRM.toFixed(2)}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="text-xs font-bold text-[#173B2E] hover:underline cursor-pointer"
                      >
                        Tukar servis
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-display text-sm font-bold text-slate-950">
                          Pilih tarikh
                        </span>
                        <span className="text-slate-500">{formatMalayDate(selectedDate)}</span>
                      </div>
                      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                        {upcomingDates.map((iso) => {
                          const active = iso === selectedDate;
                          const avail = STANDARD_TIME_SLOTS.filter(
                            (sl) => getSlotStatus(iso, sl) === 'available'
                          ).length;
                          return (
                            <button
                              key={iso}
                              type="button"
                              onClick={() => {
                                setSelectedDate(iso);
                                setSelectedTimeSlot('');
                              }}
                              className={`flex min-w-[74px] flex-col items-center rounded-2xl border px-3 py-3 shrink-0 transition-all cursor-pointer ${
                                active
                                  ? 'border-[#173B2E] bg-[#173B2E] text-white'
                                  : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-white'
                              }`}
                            >
                              <span
                                className={`text-[11px] ${
                                  active ? 'text-[#E3CB8A]' : 'text-slate-500'
                                }`}
                              >
                                {getDayShortLabel(iso)}
                              </span>
                              <span className="font-mono text-lg font-extrabold tabular-nums">
                                {iso.split('-')[2]}
                              </span>
                              <span
                                className={`font-mono text-[10px] tabular-nums ${
                                  active ? 'text-emerald-100' : 'text-slate-400'
                                }`}
                              >
                                {avail} slot
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="font-display text-sm font-bold text-slate-950">
                        Slot masa tersedia
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                        {STANDARD_TIME_SLOTS.map((slot) => {
                          const st = getSlotStatus(selectedDate, slot);
                          const disabled = st !== 'available';
                          const picked = selectedTimeSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={disabled}
                              onClick={() => setSelectedTimeSlot(slot)}
                              className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border font-mono tabular-nums transition-all ${
                                disabled
                                  ? 'cursor-not-allowed border-slate-200/70 bg-slate-100 text-slate-400 line-through'
                                  : picked
                                  ? 'cursor-pointer border-[#173B2E] bg-[#173B2E] text-white'
                                  : 'cursor-pointer border-slate-200 bg-white text-slate-900 hover:border-[#173B2E]'
                              }`}
                            >
                              <span className="text-sm font-bold">{slot}</span>
                              <span
                                className={`font-sans text-[10px] ${
                                  disabled
                                    ? 'text-slate-400'
                                    : picked
                                    ? 'text-[#E3CB8A]'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {st === 'available' ? 'Kosong' : st === 'blocked' ? 'Disekat' : 'Penuh'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200/70 pt-4">
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Kembali
                      </button>
                      <button
                        type="button"
                        disabled={!selectedTimeSlot}
                        onClick={() => setWizardStep(3)}
                        className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${
                          selectedTimeSlot
                            ? 'bg-[#C9A44C] text-[#142A1D] hover:bg-[#d5b35e] cursor-pointer'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <span>Terus ke bayaran</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {wizardStep === 3 && selectedService && (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="glass-panel rounded-3xl p-6 space-y-5 lg:col-span-7">
                      <div>
                        <h2 className="font-display text-lg font-extrabold text-slate-950">
                          Maklumat pelanggan &amp; pembayaran
                        </h2>
                        <p className="text-xs text-slate-500">
                          {selectedService.name} · {formatMalayDate(selectedDate)} ·{' '}
                          <span className="font-mono font-bold text-[#173B2E] tabular-nums">
                            {selectedTimeSlot}
                          </span>
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Nama pelanggan
                          </label>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#173B2E] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            No. WhatsApp (+60)
                          </label>
                          <input
                            type="tel"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm focus:border-[#173B2E] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Nota tambahan (pilihan)
                        </label>
                        <input
                          type="text"
                          value={bookingNotes}
                          onChange={(e) => setBookingNotes(e.target.value)}
                          placeholder="cth. permintaan khas atau alahan"
                          className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#173B2E] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('duitnow_qr')}
                          className={`flex items-start gap-3 rounded-2xl border p-4 text-left cursor-pointer transition-all ${
                            paymentMethod === 'duitnow_qr'
                              ? 'border-[#ED2E67] bg-[#ED2E67]/[0.06] ring-1 ring-[#ED2E67]/30'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#ED2E67]" />
                          <div>
                            <p className="font-display text-sm font-bold text-slate-950">
                              QR DuitNow
                            </p>
                            <p className="text-xs text-slate-500">Imbas segera &amp; isi rujukan</p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('pay_at_counter')}
                          className={`flex items-start gap-3 rounded-2xl border p-4 text-left cursor-pointer transition-all ${
                            paymentMethod === 'pay_at_counter'
                              ? 'border-[#173B2E] bg-[#173B2E]/[0.06] ring-1 ring-[#173B2E]/30'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#173B2E]" />
                          <div>
                            <p className="font-display text-sm font-bold text-slate-950">
                              Bayar di Kaunter
                            </p>
                            <p className="text-xs text-slate-500">Tunai / kad semasa hadir</p>
                          </div>
                        </button>
                      </div>

                      {paymentMethod === 'duitnow_qr' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            No. Rujukan Resit DuitNow (pilihan)
                          </label>
                          <input
                            type="text"
                            value={duitNowRefInput}
                            onChange={(e) => setDuitNowRefInput(e.target.value)}
                            placeholder="cth. DNQR-8841209"
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm focus:border-[#ED2E67] focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="space-y-2.5 border-t border-slate-200/70 pt-4 text-xs">
                        <label className="flex items-center justify-between gap-3 cursor-pointer">
                          <span className="font-semibold text-slate-800">
                            Auto-muat turun fail kalendar (.ICS)
                          </span>
                          <input
                            type="checkbox"
                            checked={autoSyncCalendar}
                            onChange={(e) => setAutoSyncCalendar(e.target.checked)}
                            className="h-4 w-4 accent-[#173B2E] cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-3 cursor-pointer">
                          <span className="font-semibold text-slate-800">
                            Hantar notifikasi WhatsApp real-time
                          </span>
                          <input
                            type="checkbox"
                            checked={autoNotifyWA}
                            onChange={(e) => setAutoNotifyWA(e.target.checked)}
                            className="h-4 w-4 accent-emerald-700 cursor-pointer"
                          />
                        </label>
                      </div>

                      {autoNotifyWA && previewWAMessage && (
                        <div className="rounded-2xl border border-emerald-600/20 bg-emerald-50/70 p-3.5 text-xs text-slate-700">
                          <p className="font-semibold text-emerald-800">Pratonton WhatsApp:</p>
                          <p className="mt-1 leading-relaxed">{previewWAMessage}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setWizardStep(2)}
                          className="min-h-[46px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          Kembali
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmBooking}
                          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#C9A44C] px-5 py-2.5 text-sm font-extrabold text-[#142A1D] hover:bg-[#d5b35e] cursor-pointer whitespace-nowrap"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                          <span>
                            {paymentMethod === 'duitnow_qr'
                              ? 'Sahkan Bayaran QR'
                              : 'Sahkan Tempahan'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      {paymentMethod === 'duitnow_qr' ? (
                        <DuitNowQRCard
                          merchantName={settings.duitNowMerchantName}
                          merchantId={settings.duitNowMerchantId}
                          amountRM={selectedService.priceRM}
                          referenceCode={draftReferenceCode}
                        />
                      ) : (
                        <div className="glass-dark rounded-3xl p-6 space-y-4">
                          <p className="text-xs font-bold text-[#E3CB8A]">BAYAR DI KAUNTER</p>
                          <h3 className="font-display text-lg font-extrabold text-white">
                            {selectedService.name}
                          </h3>
                          <div className="space-y-2 border-y border-white/15 py-4 text-xs text-emerald-50">
                            <div className="flex justify-between">
                              <span className="text-emerald-100/70">Tarikh</span>
                              <span className="font-semibold">{formatMalayDate(selectedDate)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-emerald-100/70">Masa</span>
                              <span className="font-mono font-bold tabular-nums">{selectedTimeSlot}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-emerald-100/70">Jumlah</span>
                              <span className="font-mono text-base font-extrabold text-[#E3CB8A] tabular-nums">
                                RM {selectedService.priceRM.toFixed(2)}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-emerald-100/75">
                            Slot dikunci serta-merta. Bayaran dibuat di kaunter {settings.branchLocation}.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* 3. KALENDAR & JADUAL */}
        {activeTab === 'kalendar' && (
          <motion.div
            key="kalendar"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section className="glass-panel rounded-3xl p-6 lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-950">
                    {formatMalayMonthYear(calYear, calMonth)}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 0) {
                          setCalYear((y) => y - 1);
                          setCalMonth(11);
                        } else setCalMonth((m) => m - 1);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
                      aria-label="Bulan sebelum"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 11) {
                          setCalYear((y) => y + 1);
                          setCalMonth(0);
                        } else setCalMonth((m) => m + 1);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
                      aria-label="Bulan seterus"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500">
                  {['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1.5">
                  {calendarCells.map((iso, idx) => {
                    if (!iso) return <div key={`e-${idx}`} className="h-14" />;
                    const selected = iso === selectedCalDate;
                    const isToday = iso === todayISO;
                    const count = bookings.filter((b) => b.date === iso && b.status !== 'cancelled').length;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedCalDate(iso)}
                        className={`flex h-14 flex-col items-center justify-between rounded-xl border p-1.5 transition-all cursor-pointer ${
                          selected
                            ? 'border-[#173B2E] bg-[#173B2E] text-white'
                            : isToday
                            ? 'border-[#C9A44C] bg-[#E3CB8A]/25 text-slate-950'
                            : 'border-slate-200/70 bg-white/70 text-slate-800 hover:bg-white'
                        }`}
                      >
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {Number(iso.split('-')[2])}
                        </span>
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            selected ? 'text-[#E3CB8A]' : 'text-slate-500'
                          }`}
                        >
                          {count > 0 ? `${count} sesi` : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="glass-panel rounded-3xl p-6 lg:col-span-5">
                <p className="text-xs font-semibold text-[#173B2E]">Kawalan slot automatik</p>
                <h2 className="mt-0.5 font-display text-base font-extrabold text-slate-950">
                  {formatMalayDate(selectedCalDate)}
                </h2>
                <div className="mt-4 divide-y divide-slate-200/60">
                  {STANDARD_TIME_SLOTS.map((slot) => {
                    const bk = bookings.find(
                      (b) => b.date === selectedCalDate && b.timeSlot === slot && b.status !== 'cancelled'
                    );
                    const blk = blockedSlots.find(
                      (bl) => bl.date === selectedCalDate && bl.timeSlot === slot
                    );
                    return (
                      <div key={slot} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs font-bold text-slate-950 tabular-nums w-11 shrink-0">
                            {slot}
                          </span>
                          <div className="min-w-0">
                            {bk ? (
                              <button
                                type="button"
                                onClick={() => setInspectBookingId(bk.id)}
                                className="text-left hover:underline cursor-pointer"
                              >
                                <p className="truncate text-xs font-bold text-[#173B2E]">
                                  {bk.customerName}
                                </p>
                                <p className="truncate text-[11px] text-slate-500">{bk.serviceName}</p>
                              </button>
                            ) : blk ? (
                              <p className="text-xs font-semibold text-rose-700">
                                Disekat · {blk.reason}
                              </p>
                            ) : (
                              <p className="text-xs text-emerald-700">Kosong</p>
                            )}
                          </div>
                        </div>
                        {!bk && (
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBlockSlot(selectedCalDate, slot, blk ? undefined : 'Slot disekat')
                            }
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                          >
                            {blk ? (
                              <>
                                <Unlock className="h-3 w-3 text-[#173B2E]" />
                                <span>Buka</span>
                              </>
                            ) : (
                              <>
                                <Ban className="h-3 w-3 text-rose-600" />
                                <span>Sekat</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Filterable Full Booking List */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Senarai semua tempahan
                </h2>
                <div className="flex items-center gap-1 rounded-xl border border-white bg-white/80 p-1">
                  {[
                    { id: 'all' as const, label: 'Semua' },
                    { id: 'upcoming' as const, label: 'Aktif' },
                    { id: 'completed' as const, label: 'Selesai' },
                    { id: 'cancelled' as const, label: 'Batal' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setListFilter(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        listFilter === f.id
                          ? 'bg-[#173B2E] text-white'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-panel divide-y divide-slate-200/70 overflow-hidden rounded-3xl">
                {filteredCalendarList.map((b) => {
                  const st = getStatusLabel(b.status);
                  return (
                    <div
                      key={b.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-700 tabular-nums">
                            {b.referenceCode}
                          </span>{' '}
                          · {formatMalayDateShort(b.date)} ({b.timeSlot}) ·{' '}
                          <span className={`font-semibold ${st.cls}`}>{st.text}</span>
                        </p>
                        <p className="mt-0.5 font-display text-sm font-bold text-slate-950">
                          {b.customerName} — {b.serviceName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {b.paymentMethod === 'duitnow_qr' ? 'QR DuitNow' : 'Bayar di Kaunter'} ·{' '}
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            RM {b.priceRM.toFixed(2)}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            downloadICSFile(b, settings.businessName, settings.branchLocation)
                          }
                          className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          .ICS
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectBookingId(b.id);
                            setIsRescheduling(false);
                            setRescheduleDate(b.date);
                            setRescheduleSlot('');
                          }}
                          className="min-h-[38px] rounded-xl bg-[#173B2E] px-3.5 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer"
                        >
                          Urus &amp; Resit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </motion.div>
        )}

        {/* 4. SERVIS CATALOG */}
        {activeTab === 'servis' && (
          <motion.div
            key="servis"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Urus senarai servis, harga (RM), tempoh sesi dan pakar bertugas.
              </p>
              <button
                type="button"
                onClick={() => setShowAddServiceModal(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C9A44C] px-4 py-2 text-xs font-extrabold text-[#142A1D] hover:bg-[#d5b35e] cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                <span>Tambah Servis</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((srv) => (
                <article key={srv.id} className="glass-panel flex flex-col overflow-hidden rounded-3xl">
                  <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                    <SafeImage
                      src={srv.imageUrl}
                      alt={srv.name}
                      fallbackTitle={srv.category}
                      className={`h-full w-full object-cover ${srv.active ? '' : 'opacity-45 grayscale'}`}
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs text-slate-500">
                        {srv.category} · {srv.durationMinutes} min · {srv.specialistName}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-950">
                        {srv.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {srv.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-4">
                      <span className="font-mono text-base font-extrabold text-[#173B2E] tabular-nums">
                        RM {srv.priceRM.toFixed(0)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleServiceActive(srv.id)}
                          className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {srv.active ? 'Nyahaktif' : 'Aktifkan'}
                        </button>
                        {srv.active && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedServiceId(srv.id);
                              setConfirmedBooking(null);
                              setWizardStep(2);
                              onNavigate('tempah');
                            }}
                            className="min-h-[36px] rounded-xl bg-[#173B2E] px-3 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer"
                          >
                            Tempah
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </motion.div>
        )}

        {/* 5. LAPORAN (Mirrors MY VENDOR reports.js with dark summary card + print/CSV) */}
        {activeTab === 'laporan' && (
          <motion.div
            key="laporan"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Penyata ringkas hasil QR DuitNow, bayaran kaunter &amp; kadar kehadiran.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportBookingsCSV}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#173B2E] hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Eksport CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#173B2E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F2920] cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / PDF</span>
                </button>
              </div>
            </div>

            {/* Dark P&L Summary Card */}
            <section className="glass-dark rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#E3CB8A]">
                  Ringkasan hasil · {formatMalayMonthYear(calMonthDate.getFullYear(), calMonthDate.getMonth())}
                </span>
                <span className="font-mono text-emerald-100/80 tabular-nums">
                  {dashStats.nonCancelled} aktif / {dashStats.total} tempahan
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-100/80">Bayaran QR DuitNow (disahkan)</span>
                <strong className="font-mono tabular-nums">RM {dashStats.qrPaid.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-100/80">Bayaran di Kaunter (selesai)</span>
                <strong className="font-mono tabular-nums">RM {dashStats.counterPaid.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-100/80">Menunggu bayaran / semakan QR</span>
                <strong className="font-mono text-[#E3CB8A] tabular-nums">
                  RM {dashStats.pendingAmount.toFixed(2)}
                </strong>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-100/80">Nilai tempahan dibatalkan</span>
                <strong className="font-mono text-[#F2B8A8] tabular-nums">
                  −RM {dashStats.cancelledValue.toFixed(2)}
                </strong>
              </div>
              <hr className="border-white/15" />
              <div className="flex items-baseline justify-between pt-1">
                <span className="font-display text-base font-bold text-white">
                  Jumlah hasil diterima
                </span>
                <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
                  RM {dashStats.totalPaid.toFixed(2)}
                </span>
              </div>
            </section>

            {/* Service Breakdown Table */}
            <section className="glass-panel overflow-hidden rounded-3xl">
              <div className="border-b border-slate-200/70 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Prestasi mengikut servis
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="bg-slate-900/[0.025] text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Servis</th>
                      <th className="px-4 py-3 font-semibold">Kategori</th>
                      <th className="px-4 py-3 font-semibold text-right">Sesi</th>
                      <th className="px-6 py-3 font-semibold text-right">Nilai (RM)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {servicePerformance.rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-6 py-3.5 font-semibold text-slate-950">{r.name}</td>
                        <td className="px-4 py-3.5 text-slate-600">{r.category}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums">{r.count}</td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold text-[#173B2E] tabular-nums">
                          RM {r.revenue.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </motion.div>
        )}

        {/* 6. WHATSAPP AUTOMATION HUB */}
        {activeTab === 'whatsapp' && (
          <motion.div
            key="whatsapp"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <section className="glass-panel rounded-3xl p-6 space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-950">
                  Peraturan Notifikasi Real-Time
                </h2>
                <p className="text-xs text-slate-500">
                  Penghantar: <span className="font-mono font-semibold text-slate-800">{settings.whatsappSender}</span> · Tag: {'{nama}'}, {'{kod}'}, {'{servis}'}, {'{tarikh}'}, {'{masa}'}, {'{jumlah}'}
                </p>
              </div>
              <div className="divide-y divide-slate-200/70">
                {whatsappRules.map((rule) => {
                  const isEdit = editingRuleId === rule.id;
                  return (
                    <div key={rule.id} className="py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-sm font-bold text-slate-950">{rule.title}</p>
                          <p className="text-xs text-slate-500">{rule.description}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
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
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed focus:border-[#173B2E] focus:outline-none"
                        />
                      ) : (
                        <p className="rounded-xl bg-slate-900/[0.03] px-3.5 py-2.5 text-xs text-slate-600">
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
                  Uji penghantaran WhatsApp
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    placeholder="Nama penerima"
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs focus:border-[#173B2E] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+60 12..."
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs focus:border-[#173B2E] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onSendTestWhatsApp(testPhone, testRecipient)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Hantar Mesej Ujian</span>
                </button>
              </section>

              <section className="glass-panel rounded-3xl p-6">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <h2 className="font-display text-base font-bold text-slate-950">Log terkini</h2>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {whatsappLogs.length} rekod
                  </span>
                </div>
                <div className="mt-3 max-h-[360px] space-y-3 overflow-y-auto pr-1">
                  {whatsappLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-slate-200/70 bg-white/80 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-900">{log.recipientName}</span>
                        <span className="font-mono text-emerald-700 tabular-nums">
                          {log.deliveryState} · {log.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-slate-600">{log.message}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono tabular-nums">{log.recipientPhone}</span>
                        <a
                          href={buildWhatsAppLink(log.recipientPhone, log.message)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          Buka WA →
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        )}

        {/* 7. TETAPAN (Exact structural mirror of MY VENDOR settings.js) */}
        {activeTab === 'tetapan' && (
          <motion.div
            key="tetapan"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="mx-auto max-w-2xl space-y-5"
          >
            {/* Business Profile Card */}
            <section className="glass-panel flex items-center gap-4 rounded-3xl p-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#C9A44C] font-display text-lg font-extrabold text-[#142A1D]">
                {getInitials(settings.businessName)}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-base font-extrabold text-slate-950">
                  {settings.businessName}
                </h2>
                <p className="truncate text-xs text-slate-500">
                  {settings.email} · {profile.phone}
                </p>
                <p className="truncate text-xs text-slate-500">{settings.branchLocation}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBizDraft(settings);
                  setProfileDraft(profile);
                  setShowEditBizModal(true);
                }}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#173B2E] hover:bg-slate-50 cursor-pointer shrink-0"
              >
                Edit
              </button>
            </section>

            {/* Dark Subscription Card (exact mirror of MY VENDOR subCard) */}
            <section className="glass-dark rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold tracking-wider text-[#E3CB8A]">PELAN ANDA</span>
                <span className="font-semibold text-white">{planInfo.label}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-3xl font-extrabold text-white tabular-nums">
                  {planInfo.tier === 'free' ? 'Percuma' : `RM ${SAAS_PRICING.proMonthly}`}
                </span>
                <span className="text-xs text-emerald-100/75">
                  {planInfo.tier === 'trial'
                    ? 'percuma semasa percubaan'
                    : planInfo.tier === 'free'
                    ? 'dengan had asas'
                    : 'sebulan'}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#C9A44C]"
                  style={{
                    width: `${
                      planInfo.tier === 'pro'
                        ? Math.min(100, Math.round((planInfo.daysLeft / 30) * 100))
                        : planInfo.tier === 'trial'
                        ? Math.round((planInfo.daysLeft / SAAS_PRICING.trialDays) * 100)
                        : 40
                    }%`,
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setChosenPlan('pro');
                  onNavigate('langganan');
                }}
                className="min-h-[46px] w-full rounded-xl bg-[#C9A44C] px-4 py-2.5 text-sm font-extrabold text-[#142A1D] hover:bg-[#d5b35e] cursor-pointer"
              >
                {planInfo.tier === 'pro'
                  ? `Bayar RM${SAAS_PRICING.proMonthly} untuk bulan depan`
                  : 'Naik taraf ke Pro'}
              </button>

              {/* Add-on WhatsApp Auto Row */}
              <button
                type="button"
                onClick={() => {
                  setChosenPlan('pro_wa');
                  onNavigate('langganan');
                }}
                className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-white/8 p-3.5 text-left transition-colors hover:bg-white/12 cursor-pointer"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3CB8A] text-[#142A1D]">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-white">
                    Add-on WhatsApp Auto-Blast
                  </span>
                  <span className="block text-xs text-emerald-100/75">
                    {planInfo.hasWaAddon
                      ? planInfo.waIsTrial
                        ? `Termasuk dalam percubaan · ${planInfo.daysLeft} hari lagi`
                        : `Aktif · ${planInfo.daysLeft} hari lagi`
                      : `Belum aktif · +RM${SAAS_PRICING.waAddonMonthly} sebulan`}
                  </span>
                </span>
                <span className="text-xs font-bold text-[#E3CB8A]">
                  {planInfo.hasWaAddon ? 'Aktif' : 'Tambah →'}
                </span>
              </button>
            </section>

            {/* Clean Action List */}
            <section className="glass-panel divide-y divide-slate-200/70 overflow-hidden rounded-3xl text-sm">
              <button
                type="button"
                onClick={() => {
                  setBizDraft(settings);
                  setProfileDraft(profile);
                  setShowEditBizModal(true);
                }}
                className="flex min-h-[54px] w-full items-center gap-3.5 px-5 text-left hover:bg-white/70 cursor-pointer"
              >
                <QrCode className="h-5 w-5 text-[#ED2E67]" />
                <span className="flex-1 font-semibold text-slate-900">QR DuitNow Merchant</span>
                <span className="font-mono text-xs text-slate-500">{settings.duitNowMerchantId}</span>
              </button>
              <button
                type="button"
                onClick={handleExportBookingsCSV}
                className="flex min-h-[54px] w-full items-center gap-3.5 px-5 text-left hover:bg-white/70 cursor-pointer"
              >
                <FileText className="h-5 w-5 text-[#173B2E]" />
                <span className="flex-1 font-semibold text-slate-900">Eksport data tempahan</span>
                <span className="text-xs text-slate-500">CSV</span>
              </button>
              <div className="flex min-h-[54px] items-center justify-between gap-3 px-5">
                <span className="font-semibold text-slate-900">Pasang aplikasi PWA</span>
                <PWAInstallButton compact />
              </div>
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="flex min-h-[54px] w-full items-center gap-3.5 px-5 text-left hover:bg-white/70 cursor-pointer"
              >
                <ShieldCheck className="h-5 w-5 text-[#173B2E]" />
                <span className="flex-1 font-semibold text-slate-900">Panel Admin SaaS</span>
                <span className="text-xs text-slate-500">Buka →</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex min-h-[54px] w-full items-center gap-3.5 px-5 text-left text-rose-700 hover:bg-rose-50/60 cursor-pointer"
              >
                <LogOut className="h-5 w-5" />
                <span className="flex-1 font-semibold">Log keluar</span>
              </button>
            </section>

            <p className="text-center font-mono text-xs text-slate-500">
              Kod rujukan bisnes: {settings.refCode}
            </p>
          </motion.div>
        )}

        {/* 8. LANGGANAN / SUBSCRIBE (Mirrors MY VENDOR subscribe screen) */}
        {activeTab === 'langganan' && (
          <motion.div
            key="langganan"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="mx-auto max-w-4xl space-y-5"
          >
            <button
              type="button"
              onClick={() => onNavigate('tetapan')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173B2E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Tetapan</span>
            </button>

            {myPendingSub && (
              <div className="rounded-2xl border border-[#C9A44C] bg-[#E3CB8A]/35 p-4 text-xs text-[#142A1D]">
                <strong>Bayaran menunggu pengesahan admin:</strong>{' '}
                {getPlanDisplayName(myPendingSub.plan)} · RM {myPendingSub.amountRM.toFixed(2)} ·
                Ruj: <span className="font-mono font-bold">{myPendingSub.ref}</span>. Anda boleh
                buka <strong>Admin Dashboard</strong> untuk meluluskannya serta-merta!
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSubmitUpgrade}
                className="glass-panel rounded-3xl p-6 space-y-5 lg:col-span-7"
              >
                <div>
                  <h2 className="font-display text-xl font-extrabold text-slate-950">
                    Pilih Pakej Langganan SaaS
                  </h2>
                  <p className="text-xs text-slate-500">
                    Imbas QR DuitNow di sebelah dan hantar no. rujukan untuk pengesahan admin.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      key: 'pro' as const,
                      title: 'Pelan Pro (30 hari)',
                      desc: 'Servis & tempahan tanpa had, laporan CSV/PDF, QR DuitNow',
                      price: SAAS_PRICING.proMonthly,
                    },
                    {
                      key: 'pro_wa' as const,
                      title: 'Pro + Add-on WhatsApp Auto (30 hari)',
                      desc: 'Semua ciri Pro + notifikasi & peringatan WhatsApp automatik',
                      price: SAAS_PRICING.proMonthly + SAAS_PRICING.waAddonMonthly,
                    },
                    {
                      key: 'wa_addon' as const,
                      title: 'Add-on WhatsApp Auto sahaja (30 hari)',
                      desc: 'Tambahan untuk akaun Pro sedia ada',
                      price: SAAS_PRICING.waAddonMonthly,
                    },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setChosenPlan(opt.key)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left cursor-pointer transition-all ${
                        chosenPlan === opt.key
                          ? 'border-[#173B2E] bg-[#173B2E]/[0.06] ring-1 ring-[#173B2E]/30'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-slate-950">{opt.title}</p>
                        <p className="text-xs text-slate-500">{opt.desc}</p>
                      </div>
                      <span className="font-mono text-base font-extrabold text-[#173B2E] tabular-nums shrink-0">
                        RM{opt.price}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSubPayMethod('duitnow_qr')}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                      subPayMethod === 'duitnow_qr'
                        ? 'border-[#ED2E67] bg-[#ED2E67]/10 text-[#BE185D]'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    DuitNow QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubPayMethod('tng_ewallet')}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                      subPayMethod === 'tng_ewallet'
                        ? 'border-[#173B2E] bg-[#173B2E]/10 text-[#173B2E]'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Touch &apos;n Go eWallet
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    No. Rujukan Transaksi
                  </label>
                  <input
                    type="text"
                    value={subPayRef}
                    onChange={(e) => setSubPayRef(e.target.value)}
                    placeholder="cth. DN-SUB-992811"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm focus:border-[#173B2E] focus:outline-none"
                  />
                  {subPayError && <p className="mt-1 text-xs text-rose-700">{subPayError}</p>}
                </div>

                <button
                  type="submit"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#173B2E] text-sm font-bold text-white hover:bg-[#0F2920] cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Hantar Bukti Bayaran (RM {chosenPlanAmount})</span>
                </button>
              </form>

              <div className="lg:col-span-5">
                <DuitNowQRCard
                  merchantName="TEMUFLOW SAAS MALAYSIA"
                  merchantId="DN-SAAS-100988"
                  amountRM={chosenPlanAmount}
                  referenceCode={settings.refCode}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INSPECT / RESCHEDULE / QR MODAL */}
      {inspectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {inspectedBooking.referenceCode} · {getStatusLabel(inspectedBooking.status).text}
                </p>
                <h3 className="mt-0.5 font-display text-lg font-extrabold text-slate-950">
                  {inspectedBooking.serviceName}
                </h3>
                <p className="text-xs text-slate-600">
                  {inspectedBooking.customerName} · {inspectedBooking.customerPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectBookingId(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-2 text-slate-700">
                  <Clock className="h-4 w-4 text-[#173B2E]" />
                  {formatMalayDate(inspectedBooking.date)} ·{' '}
                  <strong className="font-mono tabular-nums">{inspectedBooking.timeSlot}</strong>
                </span>
                <span className="font-mono font-extrabold text-[#173B2E] tabular-nums">
                  RM {inspectedBooking.priceRM.toFixed(2)}
                </span>
              </div>

              {inspectedBooking.paymentMethod === 'duitnow_qr' && !isRescheduling && (
                <DuitNowQRCard
                  merchantName={settings.duitNowMerchantName}
                  merchantId={settings.duitNowMerchantId}
                  amountRM={inspectedBooking.priceRM}
                  referenceCode={inspectedBooking.referenceCode}
                  compact
                />
              )}

              {isRescheduling && (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-bold text-slate-900">Pilih tarikh &amp; masa baharu</p>
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                    {upcomingDates.slice(0, 7).map((iso) => (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => {
                          setRescheduleDate(iso);
                          setRescheduleSlot('');
                        }}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          rescheduleDate === iso
                            ? 'bg-[#173B2E] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {formatMalayDateShort(iso)}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {STANDARD_TIME_SLOTS.map((sl) => {
                      const avail = getSlotStatus(rescheduleDate, sl) === 'available';
                      return (
                        <button
                          key={sl}
                          type="button"
                          disabled={!avail}
                          onClick={() => setRescheduleSlot(sl)}
                          className={`rounded-xl py-2 font-mono text-xs font-bold tabular-nums ${
                            !avail
                              ? 'bg-slate-100 text-slate-400 line-through cursor-not-allowed'
                              : rescheduleSlot === sl
                              ? 'bg-[#173B2E] text-white cursor-pointer'
                              : 'border border-slate-200 bg-white text-slate-800 cursor-pointer'
                          }`}
                        >
                          {sl}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRescheduling(false)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={!rescheduleSlot}
                      onClick={() => {
                        if (!rescheduleSlot) return;
                        onRescheduleBooking(inspectedBooking.id, rescheduleDate, rescheduleSlot);
                        setIsRescheduling(false);
                      }}
                      className="rounded-xl bg-[#173B2E] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {inspectedBooking.paymentMethod === 'duitnow_qr' &&
                  inspectedBooking.paymentStatus === 'pending_verification' &&
                  inspectedBooking.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => onVerifyDuitNow(inspectedBooking.id)}
                      className="min-h-[42px] flex-1 rounded-xl bg-[#ED2E67] px-3 text-xs font-bold text-white hover:bg-[#d6245a] cursor-pointer"
                    >
                      Sahkan QR DuitNow
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() =>
                    downloadICSFile(inspectedBooking, settings.businessName, settings.branchLocation)
                  }
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <CalendarCheck className="h-4 w-4 text-[#173B2E]" />
                  <span>.ICS</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerWhatsAppReminder(inspectedBooking)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-bold text-white cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </button>
              </div>

              {(inspectedBooking.status === 'confirmed' || inspectedBooking.status === 'pending') && (
                <div className="flex items-center justify-between border-t border-slate-200/70 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsRescheduling((p) => !p)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173B2E] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Jadual semula</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCancelBooking(inspectedBooking.id);
                      setInspectBookingId(null);
                    }}
                    className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                  >
                    Batalkan tempahan
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD SERVICE MODAL */}
      {showAddServiceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateServiceSubmit}
            className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-slate-950">
                Tambah servis baharu
              </h3>
              <button
                type="button"
                onClick={() => setShowAddServiceModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newSrvName}
              onChange={(e) => setNewSrvName(e.target.value)}
              placeholder="Nama servis"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newSrvCat}
                onChange={(e) => setNewSrvCat(e.target.value)}
                placeholder="Kategori"
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
              />
              <input
                type="number"
                value={newSrvDur}
                onChange={(e) => setNewSrvDur(e.target.value)}
                placeholder="Minit"
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs"
              />
              <input
                type="number"
                value={newSrvPrice}
                onChange={(e) => setNewSrvPrice(e.target.value)}
                placeholder="RM"
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs"
              />
            </div>
            <input
              type="text"
              value={newSrvSpec}
              onChange={(e) => setNewSrvSpec(e.target.value)}
              placeholder="Nama pakar bertugas"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
            />
            <textarea
              rows={2}
              value={newSrvDesc}
              onChange={(e) => setNewSrvDesc(e.target.value)}
              placeholder="Penerangan ringkas"
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddServiceModal(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-xl bg-[#173B2E] text-xs font-bold text-white cursor-pointer"
              >
                Simpan servis
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT BUSINESS PROFILE & DUITNOW MODAL */}
      {showEditBizModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveBizEdit}
            className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-slate-950">
                Edit profil bisnes &amp; DuitNow
              </h3>
              <button
                type="button"
                onClick={() => setShowEditBizModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Nama bisnes</label>
              <input
                type="text"
                value={bizDraft.businessName}
                onChange={(e) => setBizDraft({ ...bizDraft, businessName: e.target.value })}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Lokasi cawangan</label>
              <input
                type="text"
                value={bizDraft.branchLocation}
                onChange={(e) => setBizDraft({ ...bizDraft, branchLocation: e.target.value })}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-slate-700">Nama pemilik</label>
                <input
                  type="text"
                  value={profileDraft.name}
                  onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">No. WhatsApp</label>
                <input
                  type="tel"
                  value={profileDraft.phone}
                  onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-slate-700">Merchant DuitNow</label>
                <input
                  type="text"
                  value={bizDraft.duitNowMerchantName}
                  onChange={(e) => setBizDraft({ ...bizDraft, duitNowMerchantName: e.target.value })}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">ID DuitNow</label>
                <input
                  type="text"
                  value={bizDraft.duitNowMerchantId}
                  onChange={(e) => setBizDraft({ ...bizDraft, duitNowMerchantId: e.target.value })}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEditBizModal(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-xl bg-[#173B2E] text-xs font-bold text-white cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
};
