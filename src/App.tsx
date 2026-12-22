import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { ArrowLeft, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import {
  AppRoute,
  BlockedSlot,
  Booking,
  BookingStatus,
  BusinessSettings,
  LiveToast,
  PaymentMethod,
  SAAS_PRICING,
  ServiceItem,
  SubPlanKey,
  SubscriptionPayment,
  TenantBusiness,
  UserProfile,
  WhatsAppLog,
  WhatsAppRule,
} from './types/booking';
import { INITIAL_SETTINGS, INITIAL_USER_PROFILE } from './data/initialData';
import { formatMalayDateShort, getOffsetDateISO } from './utils/calendar';
import { formatTimeNow, interpolateWhatsAppTemplate } from './utils/whatsapp';
import { addDaysISO, getPlanDisplayName } from './utils/saas';
import { LandingPage } from './components/LandingPage';
import { AuthPages } from './components/AuthPages';
import { BusinessWorkspace, WorkspaceTab } from './components/BusinessWorkspace';
import { AdminConsole } from './components/AdminConsole';
import { ToastStack } from './components/ToastStack';
import { OfflineIndicator } from './components/PWAInstallButton';
import { useFirebase } from './components/FirebaseProvider';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  addBlockedSlotDoc,
  adminExtendBusinessDoc,
  adminReviewSubPaymentDoc,
  adminToggleLockBusinessDoc,
  BusinessDocData,
  createBookingDoc,
  createServiceDoc,
  createSubPaymentDoc,
  createWhatsAppLogDoc,
  deleteBlockedSlotDoc,
  ensureWorkspaceExists,
  mapBlockedSlotDoc,
  mapBookingDoc,
  mapBusinessDocToSettings,
  mapBusinessDocToTenant,
  mapServiceDoc,
  mapSubPaymentDoc,
  mapUserDoc,
  mapWhatsAppLogDoc,
  mapWhatsAppRuleDoc,
  StarterBusinessMeta,
  toggleServiceActiveDoc,
  updateBookingDoc,
  updateBusinessSettingsDoc,
  updateUserProfileDoc,
  updateWhatsAppRuleDoc,
} from './services/firestoreService';

function parseHashRoute(): { route: AppRoute; bizId: string | null } {
  const clean = window.location.hash.replace(/^#\/?/, '');
  const parts = clean.split('/').filter(Boolean);
  if (!parts.length || parts[0] === 'home') return { route: 'home', bizId: null };
  if (parts[0] === 'login' && parts[1] === 'admin') return { route: 'login-admin', bizId: null };
  if (parts[0] === 'admin' && parts[1] === 'biz' && parts[2]) {
    return { route: 'admin-biz', bizId: parts[2] };
  }
  if (parts[0] === 'admin' && parts[1] === 'bookings') {
    return { route: 'admin-bookings', bizId: null };
  }
  if (parts[0] === 'admin' && parts[1] === 'whatsapp') {
    return { route: 'admin-whatsapp', bizId: null };
  }
  const valid: AppRoute[] = [
    'home',
    'login',
    'login-admin',
    'register',
    'forgot',
    'dashboard',
    'tempah',
    'kalendar',
    'servis',
    'laporan',
    'whatsapp',
    'tetapan',
    'langganan',
    'admin',
    'admin-bookings',
    'admin-whatsapp',
  ];
  const candidate = parts[0] as AppRoute;
  return valid.includes(candidate) ? { route: candidate, bizId: null } : { route: 'home', bizId: null };
}

function routeToHash(route: AppRoute, bizId?: string | null): string {
  if (route === 'home') return '#/';
  if (route === 'login-admin') return '#/login/admin';
  if (route === 'admin-biz' && bizId) return `#/admin/biz/${bizId}`;
  if (route === 'admin-bookings') return '#/admin/bookings';
  if (route === 'admin-whatsapp') return '#/admin/whatsapp';
  return `#/${route}`;
}

const WORKSPACE_ROUTES: WorkspaceTab[] = [
  'dashboard',
  'tempah',
  'kalendar',
  'servis',
  'laporan',
  'whatsapp',
  'tetapan',
  'langganan',
];

function makeFallbackTenant(uid: string, email: string, name: string): TenantBusiness {
  return {
    id: uid,
    name: `${name} Studio & Wellness`,
    ownerName: name,
    email,
    phone: '',
    branchLocation: 'Kuala Lumpur, Malaysia',
    refCode: `TF-${uid.slice(0, 6).toUpperCase()}`,
    status: 'active',
    createdAtISO: getOffsetDateISO(0),
    activeUntilISO: null,
    waAddonUntilISO: null,
    duitNowMerchantName: `${name} STUDIO`.toUpperCase(),
    duitNowMerchantId: 'DN-MY-0000000',
    stats: { services: 0, bookingsMonth: 0, whatsappSent: 0 },
  };
}

export function App() {
  const { user, authReady, isAdmin, signOutUser } = useFirebase();
  const initialParsed = useMemo(() => parseHashRoute(), []);

  const [route, setRoute] = useState<AppRoute>(initialParsed.route);
  const [selectedBizId, setSelectedBizId] = useState<string | null>(initialParsed.bizId);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [whatsappRules, setWhatsappRules] = useState<WhatsAppRule[]>([]);
  const [whatsappLogs, setWhatsappLogs] = useState<WhatsAppLog[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(INITIAL_SETTINGS);
  const [userProfile, setUserProfile] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [ownTenant, setOwnTenant] = useState<TenantBusiness | null>(null);
  const [adminTenants, setAdminTenants] = useState<TenantBusiness[]>([]);
  const [subPayments, setSubPayments] = useState<SubscriptionPayment[]>([]);

  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [toasts, setToasts] = useState<LiveToast[]>([]);

  const ensuredUidRef = useRef<string | null>(null);
  const uid = user?.uid ?? null;

  // Surface structured Firestore async errors cleanly to ErrorBoundary
  if (fatalError) {
    throw fatalError;
  }

  const captureFirestoreError = useCallback(
    (error: unknown, operationType: OperationType, path: string | null) => {
      try {
        handleFirestoreError(error, operationType, path);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
    []
  );

  // Hash router sync
  useEffect(() => {
    const onHash = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setSelectedBizId(parsed.bizId);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: AppRoute, bizId?: string | null) => {
    const targetHash = routeToHash(next, bizId);
    setRoute(next);
    if (bizId !== undefined) setSelectedBizId(bizId);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const pushToast = useCallback(
    (title: string, subtitle: string, channel: LiveToast['channel'] = 'system') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, title, subtitle, channel }, ...prev].slice(0, 3));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Clear local caches on sign-out; ensure workspace exists once on sign-in
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      ensuredUidRef.current = null;
      setWorkspaceReady(false);
      setBookings([]);
      setServices([]);
      setBlockedSlots([]);
      setWhatsappRules([]);
      setWhatsappLogs([]);
      setOwnTenant(null);
      setAdminTenants([]);
      setSubPayments([]);
      return;
    }

    if (ensuredUidRef.current === user.uid) {
      setWorkspaceReady(true);
      return;
    }

    let cancelled = false;
    setWorkspaceReady(false);
    ensureWorkspaceExists(user)
      .then(() => {
        if (!cancelled) {
          ensuredUidRef.current = user.uid;
          setWorkspaceReady(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Real-time Firestore listeners (strictly gated on authReady && uid && workspaceReady)
  useEffect(() => {
    if (!authReady || !uid || !workspaceReady) return;

    const unsubs: (() => void)[] = [];

    // 1. Private user profile
    const userPath = `users/${uid}`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            setUserProfile(mapUserDoc(snap.data() as Record<string, unknown>));
          }
        },
        (error) => captureFirestoreError(error, OperationType.GET, userPath)
      )
    );

    // 2. Owner's business doc
    const bizPath = `businesses/${uid}`;
    unsubs.push(
      onSnapshot(
        doc(db, 'businesses', uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as BusinessDocData;
            setOwnTenant(mapBusinessDocToTenant(snap.id, data));
            setSettings(mapBusinessDocToSettings(data));
          }
        },
        (error) => captureFirestoreError(error, OperationType.GET, bizPath)
      )
    );

    // 3. Services (bounded)
    const servicesPath = `businesses/${uid}/services`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businesses', uid, 'services'), limit(50)),
        (snap) => {
          const rows = snap.docs.map((d) =>
            mapServiceDoc(d.id, d.data() as Record<string, unknown>)
          );
          setServices(rows);
        },
        (error) => captureFirestoreError(error, OperationType.LIST, servicesPath)
      )
    );

    // 4. Bookings (bounded)
    const bookingsPath = `businesses/${uid}/bookings`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businesses', uid, 'bookings'), limit(100)),
        (snap) => {
          const rows = snap.docs
            .map((d) => mapBookingDoc(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => `${b.date} ${b.timeSlot}`.localeCompare(`${a.date} ${a.timeSlot}`));
          setBookings(rows);
        },
        (error) => captureFirestoreError(error, OperationType.LIST, bookingsPath)
      )
    );

    // 5. Blocked slots (bounded)
    const blockedPath = `businesses/${uid}/blockedSlots`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businesses', uid, 'blockedSlots'), limit(50)),
        (snap) => {
          setBlockedSlots(
            snap.docs.map((d) => mapBlockedSlotDoc(d.id, d.data() as Record<string, unknown>))
          );
        },
        (error) => captureFirestoreError(error, OperationType.LIST, blockedPath)
      )
    );

    // 6. WhatsApp rules (bounded)
    const waRulesPath = `businesses/${uid}/whatsappRules`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businesses', uid, 'whatsappRules'), limit(20)),
        (snap) => {
          setWhatsappRules(
            snap.docs.map((d) => mapWhatsAppRuleDoc(d.id, d.data() as Record<string, unknown>))
          );
        },
        (error) => captureFirestoreError(error, OperationType.LIST, waRulesPath)
      )
    );

    // 7. WhatsApp logs (bounded)
    const waLogsPath = `businesses/${uid}/whatsappLogs`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businesses', uid, 'whatsappLogs'), limit(50)),
        (snap) => {
          const rows = snap.docs
            .map((d) => mapWhatsAppLogDoc(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.id.localeCompare(a.id));
          setWhatsappLogs(rows);
        },
        (error) => captureFirestoreError(error, OperationType.LIST, waLogsPath)
      )
    );

    // 8. Subscription payments (admin sees all, owner sees own scoped by ownerId)
    const subPath = 'subPayments';
    const subQuery = isAdmin
      ? query(collection(db, 'subPayments'), limit(50))
      : query(collection(db, 'subPayments'), where('ownerId', '==', uid), limit(50));
    unsubs.push(
      onSnapshot(
        subQuery,
        (snap) => {
          const rows = snap.docs
            .map((d) => mapSubPaymentDoc(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO));
          setSubPayments(rows);
        },
        (error) => captureFirestoreError(error, OperationType.LIST, subPath)
      )
    );

    // 9. Admin SaaS directory of all registered businesses (bounded)
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'businesses'), limit(50)),
          (snap) => {
            const rows = snap.docs.map((d) =>
              mapBusinessDocToTenant(d.id, d.data() as BusinessDocData)
            );
            setAdminTenants(rows);
          },
          (error) => captureFirestoreError(error, OperationType.LIST, 'businesses')
        )
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, isAdmin, workspaceReady, captureFirestoreError]);

  const currentTenant = useMemo(() => {
    if (ownTenant) return ownTenant;
    if (user) {
      return makeFallbackTenant(
        user.uid,
        user.email || '',
        user.displayName || 'Pemilik Bisnes'
      );
    }
    return makeFallbackTenant('guest', 'tetamu@temuflow.my', 'TemuFlow Studio');
  }, [ownTenant, user]);

  const tenants = useMemo(() => {
    if (isAdmin && adminTenants.length > 0) return adminTenants;
    return ownTenant ? [ownTenant] : [];
  }, [isAdmin, adminTenants, ownTenant]);

  // Action error helper (non-fatal toast for validation, ErrorBoundary for permission/quota)
  const runMutation = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('operationType')) {
        setFatalError(error instanceof Error ? error : new Error(msg));
      } else {
        pushToast('Gagal menyimpan perubahan', msg, 'system');
      }
    }
  };

  // Auth navigation callbacks
  const handleGoogleSuccessUser = async (signedInUser: User, customMeta?: StarterBusinessMeta) => {
    if (customMeta && ensuredUidRef.current !== signedInUser.uid) {
      ensuredUidRef.current = signedInUser.uid;
      await runMutation(async () => {
        await ensureWorkspaceExists(signedInUser, customMeta);
        setWorkspaceReady(true);
      });
    }
    navigate('dashboard');
    pushToast('Log masuk berjaya', 'Papan pemuka anda kini disegerakkan dengan Firestore.', 'system');
  };

  const handleGoogleSuccessAdmin = async () => {
    navigate('admin');
    pushToast('Panel Admin SaaS', 'Menyemak status akses pentadbir...', 'system');
  };

  const handleLogout = async () => {
    await signOutUser();
    navigate('home');
    pushToast('Berjaya log keluar', 'Sesi anda telah ditamatkan dengan selamat.', 'system');
  };

  // WhatsApp dispatcher writing immutable log to Firestore
  const dispatchWhatsAppNotification = (
    booking: Booking,
    triggerType: WhatsAppLog['triggerType'],
    customMessage?: string
  ) => {
    if (!uid) return;
    const rule = whatsappRules.find((r) => r.trigger === triggerType);
    if (rule && !rule.enabled && !customMessage) return;

    const message =
      customMessage ||
      (rule
        ? interpolateWhatsAppTemplate(rule.template, booking, settings.businessName)
        : `Kemaskini tempahan ${booking.referenceCode} di ${settings.businessName}.`);

    const entry: WhatsAppLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      bookingRef: booking.referenceCode,
      recipientName: booking.customerName,
      recipientPhone: booking.customerPhone,
      triggerType,
      message,
      timestamp: formatTimeNow(),
      deliveryState: 'Terkirim',
    };

    void runMutation(async () => {
      await createWhatsAppLogDoc(uid, uid, entry, true);
    });

    pushToast(
      `WhatsApp Dihantar · ${booking.customerName}`,
      `Notifikasi ${booking.referenceCode} dihantar ke ${booking.customerPhone}.`,
      'whatsapp'
    );
  };

  // Booking handlers
  const handleCreateBooking = (input: {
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
  }): Booking => {
    const cleanDate = input.date.replace(/-/g, '').slice(4);
    const referenceCode = `TF-${cleanDate}-${Math.floor(100 + Math.random() * 899)}`;

    const created: Booking = {
      id: `bk-${Date.now()}`,
      referenceCode,
      serviceId: input.service.id,
      serviceName: input.service.name,
      specialistName: input.service.specialistName,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      date: input.date,
      timeSlot: input.timeSlot,
      durationMinutes: input.service.durationMinutes,
      priceRM: input.service.priceRM,
      paymentMethod: input.paymentMethod,
      paymentStatus:
        input.paymentMethod === 'duitnow_qr' ? 'pending_verification' : 'pay_at_counter',
      status: input.paymentMethod === 'duitnow_qr' ? 'pending' : 'confirmed',
      notes: input.notes,
      calendarSynced: input.calendarSynced,
      whatsappAutoNotify: input.whatsappAutoNotify,
      duitNowRef: input.duitNowRef,
      createdAt: formatTimeNow(),
    };

    if (uid) {
      void runMutation(async () => {
        await createBookingDoc(uid, uid, created);
      });
    }

    if (input.calendarSynced) {
      pushToast(
        'Kalendar Automatik Disegerak',
        `Fail .ICS untuk ${formatMalayDateShort(input.date)} (${input.timeSlot}) dijana.`,
        'calendar'
      );
    }
    if (input.whatsappAutoNotify) {
      dispatchWhatsAppNotification(created, 'booking_created');
    }
    return created;
  };

  const handleVerifyDuitNow = (bookingId: string) => {
    if (!uid) return;
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status === 'cancelled') return;
    const updated: Booking = { ...target, paymentStatus: 'paid', status: 'confirmed' };
    void runMutation(async () => {
      await updateBookingDoc(uid, bookingId, { paymentStatus: 'paid', status: 'confirmed' });
    });
    pushToast(
      'QR DuitNow Disahkan',
      `Bayaran RM ${updated.priceRM.toFixed(2)} (${updated.referenceCode}) disahkan.`,
      'payment'
    );
    dispatchWhatsAppNotification(updated, 'payment_verified');
  };

  const handleMarkCounterPaid = (bookingId: string) => {
    if (!uid) return;
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status === 'cancelled') return;
    void runMutation(async () => {
      await updateBookingDoc(uid, bookingId, { paymentStatus: 'paid', status: 'completed' });
    });
    pushToast(
      'Bayaran Kaunter Diterima',
      `${target.referenceCode} (RM ${target.priceRM.toFixed(2)}) selesai.`,
      'payment'
    );
  };

  const handleUpdateBookingStatus = (bookingId: string, status: BookingStatus) => {
    if (!uid) return;
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status === 'cancelled') return;
    const updated: Booking = { ...target, status };
    void runMutation(async () => {
      await updateBookingDoc(uid, bookingId, { status });
    });
    dispatchWhatsAppNotification(updated, 'status_updated');
  };

  const handleRescheduleBooking = (bookingId: string, newDate: string, newTimeSlot: string) => {
    if (!uid) return;
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status === 'cancelled') return;
    const updated: Booking = { ...target, date: newDate, timeSlot: newTimeSlot };
    void runMutation(async () => {
      await updateBookingDoc(uid, bookingId, { date: newDate, timeSlot: newTimeSlot });
    });
    pushToast(
      'Jadual Dikemaskini',
      `Slot baharu: ${formatMalayDateShort(newDate)} jam ${newTimeSlot}.`,
      'calendar'
    );
    dispatchWhatsAppNotification(updated, 'status_updated');
  };

  const handleToggleBlockSlot = (date: string, timeSlot: string, reason?: string) => {
    if (!uid) return;
    const exists = blockedSlots.find((bl) => bl.date === date && bl.timeSlot === timeSlot);
    if (exists) {
      void runMutation(async () => {
        await deleteBlockedSlotDoc(uid, exists.id);
      });
      pushToast('Slot Dibuka', `Slot ${timeSlot} (${formatMalayDateShort(date)}) tersedia semula.`, 'calendar');
    } else {
      void runMutation(async () => {
        await addBlockedSlotDoc(uid, uid, date, timeSlot, reason || 'Disekat admin');
      });
      pushToast('Slot Disekat', `Slot ${timeSlot} (${formatMalayDateShort(date)}) ditutup.`, 'calendar');
    }
  };

  const handleAddService = (service: Omit<ServiceItem, 'id'>) => {
    if (!uid) return;
    void runMutation(async () => {
      await createServiceDoc(uid, uid, service);
    });
    pushToast('Servis Ditambah', `${service.name} aktif dalam katalog.`, 'system');
  };

  const handleToggleServiceActive = (serviceId: string) => {
    if (!uid) return;
    const target = services.find((s) => s.id === serviceId);
    if (!target) return;
    void runMutation(async () => {
      await toggleServiceActiveDoc(uid, serviceId, !target.active);
    });
  };

  const handleUpdateWhatsAppRule = (ruleId: string, updates: Partial<WhatsAppRule>) => {
    if (!uid) return;
    void runMutation(async () => {
      await updateWhatsAppRuleDoc(uid, ruleId, {
        title: updates.title,
        description: updates.description,
        enabled: updates.enabled,
        template: updates.template,
      });
    });
  };

  const handleSendTestWhatsApp = (phone: string, recipientName: string) => {
    if (!uid) return;
    const logEntry: WhatsAppLog = {
      id: `log-test-${Date.now()}`,
      bookingRef: 'UJIAN-LIVE',
      recipientName: recipientName || 'Pelanggan Ujian',
      recipientPhone: phone || '+60 12-498 3120',
      triggerType: 'manual_test',
      message: `Mesej ujian real-time dari ${settings.businessName}. Sambungan automasi notifikasi WhatsApp aktif.`,
      timestamp: formatTimeNow(),
      deliveryState: 'Terkirim',
    };
    void runMutation(async () => {
      await createWhatsAppLogDoc(uid, uid, logEntry, false);
    });
    pushToast('Mesej Ujian Dihantar', `Dihantar kepada ${logEntry.recipientName}.`, 'whatsapp');
  };

  const handleUpdateSettings = (nextSettings: BusinessSettings) => {
    if (!uid) return;
    void runMutation(async () => {
      await updateBusinessSettingsDoc(uid, nextSettings);
    });
    pushToast('Tetapan disimpan', 'Profil bisnes & ID DuitNow dikemaskini.', 'system');
  };

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    if (!uid) return;
    void runMutation(async () => {
      await updateUserProfileDoc(uid, nextProfile);
    });
    pushToast('Profil dikemaskini', 'Keutamaan notifikasi anda telah disimpan.', 'system');
  };

  // SaaS Subscription & Admin Tenant handlers
  const handleSubmitSubPayment = (
    plan: SubPlanKey,
    method: 'duitnow_qr' | 'tng_ewallet',
    ref: string
  ) => {
    if (!uid) return;
    void runMutation(async () => {
      await createSubPaymentDoc(uid, currentTenant.id, currentTenant.name, plan, method, ref);
      pushToast(
        'Bukti bayaran dihantar',
        `${getPlanDisplayName(plan)} (Ruj: ${ref}) menunggu pengesahan di Admin Dashboard.`,
        'payment'
      );
    });
  };

  const handleExtendTenant = (bizId: string, plan: SubPlanKey) => {
    const target = tenants.find((t) => t.id === bizId);
    if (!target) return;

    const includePro = plan === 'pro' || plan === 'pro_wa';
    const includeWa = plan === 'wa_addon' || plan === 'pro_wa';
    const nextPro = includePro ? addDaysISO(target.activeUntilISO, 30) : target.activeUntilISO;
    const nextWa = includeWa ? addDaysISO(target.waAddonUntilISO, 30) : target.waAddonUntilISO;

    void runMutation(async () => {
      await adminExtendBusinessDoc(bizId, nextPro, nextWa);
      pushToast(
        'Langganan dilanjutkan',
        `${target.name}: ${getPlanDisplayName(plan)} +30 hari aktif.`,
        'payment'
      );
    });
  };

  const handleApproveSubPayment = (paymentId: string) => {
    const pay = subPayments.find((p) => p.id === paymentId);
    if (!pay || pay.status !== 'pending') return;
    void runMutation(async () => {
      await adminReviewSubPaymentDoc(paymentId, 'approved');
      handleExtendTenant(pay.bizId, pay.plan);
    });
  };

  const handleRejectSubPayment = (paymentId: string) => {
    const pay = subPayments.find((p) => p.id === paymentId);
    if (!pay || pay.status !== 'pending') return;
    void runMutation(async () => {
      await adminReviewSubPaymentDoc(paymentId, 'rejected');
      pushToast('Bayaran ditolak', `Rujukan ${pay.ref} (${pay.bizName}) ditolak.`, 'system');
    });
  };

  const handleToggleLockTenant = (bizId: string) => {
    const target = tenants.find((t) => t.id === bizId);
    if (!target) return;
    const nextStatus = target.status === 'locked' ? 'active' : 'locked';
    void runMutation(async () => {
      await adminToggleLockBusinessDoc(bizId, nextStatus);
      pushToast(
        nextStatus === 'locked' ? 'Akaun dikunci' : 'Kunci dibuka',
        `${target.name} kini ${nextStatus === 'locked' ? 'dikunci' : 'aktif semula'}.`,
        'system'
      );
    });
  };

  const isWorkspaceRoute = (WORKSPACE_ROUTES as string[]).includes(route);
  const isAdminRoute =
    route === 'admin' ||
    route === 'admin-bookings' ||
    route === 'admin-whatsapp' ||
    route === 'admin-biz';
  const isAuthRoute =
    route === 'login' ||
    route === 'login-admin' ||
    route === 'register' ||
    route === 'forgot';

  // Wait for auth check on protected routes so we don't flash login or read before authReady
  if ((isWorkspaceRoute || isAdminRoute) && (!authReady || (user && !workspaceReady))) {
    return (
      <div className="glass-canvas min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel rounded-3xl px-8 py-7 flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#173B2E]" />
          <p className="text-sm font-semibold text-slate-800">Menyambung ke Firebase Firestore...</p>
          <p className="text-xs text-slate-500">
            {SAAS_PRICING.trialDays} hari percubaan Pro · Penyegerakan masa nyata aktif
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-canvas min-h-screen text-slate-900">
      <OfflineIndicator />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {route === 'home' && (
        <LandingPage
          onNavigate={(r) => navigate(r)}
          onQuickAdmin={() => navigate(user && isAdmin ? 'admin' : 'login-admin')}
        />
      )}

      {(isAuthRoute ||
        (isWorkspaceRoute && !user) ||
        (isAdminRoute && !user)) && (
        <AuthPages
          mode={isAdminRoute ? 'login-admin' : isAuthRoute ? route : 'login'}
          onNavigate={(r) => navigate(r)}
          onGoogleSuccessUser={handleGoogleSuccessUser}
          onGoogleSuccessAdmin={handleGoogleSuccessAdmin}
        />
      )}

      {isWorkspaceRoute && user && workspaceReady && (
        <BusinessWorkspace
          activeTab={route as WorkspaceTab}
          onNavigate={(r) => navigate(r)}
          currentTenant={currentTenant}
          profile={userProfile}
          onUpdateProfile={handleUpdateProfile}
          services={services}
          bookings={bookings}
          blockedSlots={blockedSlots}
          settings={settings}
          whatsappRules={whatsappRules}
          whatsappLogs={whatsappLogs}
          subPayments={subPayments}
          onCreateBooking={handleCreateBooking}
          onVerifyDuitNow={handleVerifyDuitNow}
          onMarkCounterPaid={handleMarkCounterPaid}
          onCancelBooking={(id) => handleUpdateBookingStatus(id, 'cancelled')}
          onRescheduleBooking={handleRescheduleBooking}
          onToggleBlockSlot={handleToggleBlockSlot}
          onAddService={handleAddService}
          onToggleServiceActive={handleToggleServiceActive}
          onUpdateWhatsAppRule={handleUpdateWhatsAppRule}
          onSendTestWhatsApp={handleSendTestWhatsApp}
          onTriggerWhatsAppReminder={(bk) => dispatchWhatsAppNotification(bk, 'reminder_24h')}
          onUpdateSettings={handleUpdateSettings}
          onSubmitSubPayment={handleSubmitSubPayment}
          onSwitchToAdmin={() => navigate('admin')}
          onLogout={handleLogout}
        />
      )}

      {isAdminRoute && user && !isAdmin && (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-extrabold text-slate-950">
              Akses Admin Diperlukan
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Akaun <span className="font-mono text-xs font-semibold">{user.email}</span> tidak
              didaftarkan sebagai pentadbir SaaS. Log masuk menggunakan akaun pentadbir berdaftar (
              <span className="font-mono text-xs">{BOOTSTRAPPED_ADMIN_EMAIL}</span>) untuk membuka
              Panel Admin.
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#173B2E] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F2920] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke Papan Pemuka Bisnes</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Keluar &amp; Tukar Akaun</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isAdminRoute && user && workspaceReady && isAdmin && (
        <AdminConsole
          route={route}
          selectedBizId={selectedBizId || tenants[0]?.id || null}
          onSelectBiz={(bizId) => navigate('admin-biz', bizId)}
          onNavigate={(r) => navigate(r)}
          tenants={tenants}
          subPayments={subPayments}
          bookings={bookings}
          whatsappRules={whatsappRules}
          whatsappLogs={whatsappLogs}
          settings={settings}
          onApproveSubPayment={handleApproveSubPayment}
          onRejectSubPayment={handleRejectSubPayment}
          onExtendTenant={handleExtendTenant}
          onToggleLockTenant={handleToggleLockTenant}
          onVerifyDuitNow={handleVerifyDuitNow}
          onMarkCounterPaid={handleMarkCounterPaid}
          onUpdateBookingStatus={handleUpdateBookingStatus}
          onUpdateWhatsAppRule={handleUpdateWhatsAppRule}
          onSendTestWhatsApp={handleSendTestWhatsApp}
          onSwitchToBusiness={() => navigate('dashboard')}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

export default App;
