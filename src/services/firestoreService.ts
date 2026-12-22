import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BlockedSlot,
  Booking,
  BookingStatus,
  BusinessSettings,
  PaymentMethod,
  PaymentStatus,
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
  INITIAL_BLOCKED_SLOTS,
  INITIAL_BOOKINGS,
  INITIAL_SERVICES,
  INITIAL_WHATSAPP_RULES,
} from '../data/initialData';
import { getOffsetDateISO } from '../utils/calendar';

// ---------- Sanitization helpers aligned verbatim with firebase-blueprint.json ----------

const ID_RE = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_SLOT_RE = /^[0-2][0-9]:[0-5][0-9]$/;

function clampStr(val: string | undefined | null, max: number, fallback = ''): string {
  const clean = (val ?? fallback).toString().trim();
  return clean.slice(0, max);
}

function clampNonEmpty(val: string | undefined | null, max: number, fallback: string): string {
  const clean = clampStr(val, max);
  return clean.length > 0 ? clean : fallback.slice(0, max);
}

function safeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (cleaned.length > 0 && ID_RE.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

function safeISODate(raw: string | null | undefined, allowEmpty = false): string {
  const clean = (raw ?? '').trim();
  if (allowEmpty && clean === '') return '';
  if (ISO_DATE_RE.test(clean)) return clean;
  return allowEmpty ? '' : getOffsetDateISO(0);
}

function safeTimeSlot(raw: string | undefined, fallback = '09:00'): string {
  const clean = (raw ?? '').trim();
  return TIME_SLOT_RE.test(clean) ? clean : fallback;
}

function safeUrl(raw: string | undefined): string {
  const clean = clampStr(raw, 300);
  if (
    clean === '' ||
    clean.startsWith('https://') ||
    clean.startsWith('/src/assets/images/') ||
    clean.startsWith('/assets/')
  ) {
    return clean;
  }
  return '';
}

function safeInt(val: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(val) ? val : min);
  return Math.min(max, Math.max(min, n));
}

function safeNum(val: number, min: number, max: number): number {
  const n = Number.isFinite(val) ? val : min;
  return Math.min(max, Math.max(min, n));
}

function safeEmail(raw: string | undefined | null, fallback = 'pengguna@temuflow.my'): string {
  const clean = clampStr(raw, 160);
  return clean.length >= 3 ? clean : fallback;
}

function safePlanAmount(plan: SubPlanKey): number {
  if (plan === 'pro') return SAAS_PRICING.proMonthly;
  if (plan === 'wa_addon') return SAAS_PRICING.waAddonMonthly;
  return SAAS_PRICING.proMonthly + SAAS_PRICING.waAddonMonthly;
}

// ---------- Document Mappers (Firestore -> App Types) ----------

export interface BusinessDocData {
  ownerId: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  branchLocation: string;
  refCode: string;
  status: 'active' | 'locked';
  createdAtISO: string;
  activeUntilISO: string;
  waAddonUntilISO: string;
  duitNowMerchantName: string;
  duitNowMerchantId: string;
  whatsappSender: string;
  autoCalendarSync: boolean;
  openHour: string;
  closeHour: string;
  statsServices: number;
  statsBookingsMonth: number;
  statsWhatsappSent: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function mapBusinessDocToTenant(id: string, d: BusinessDocData): TenantBusiness {
  return {
    id,
    name: d.name || 'TemuFlow Workspace',
    ownerName: d.ownerName || 'Pemilik Bisnes',
    email: d.email || '',
    phone: d.phone || '',
    branchLocation: d.branchLocation || 'Kuala Lumpur, Malaysia',
    refCode: d.refCode || 'TF-BIZ-001',
    status: d.status === 'locked' ? 'locked' : 'active',
    createdAtISO: d.createdAtISO || getOffsetDateISO(0),
    activeUntilISO: d.activeUntilISO || null,
    waAddonUntilISO: d.waAddonUntilISO || null,
    duitNowMerchantName: d.duitNowMerchantName || (d.name || 'TEMUFLOW').toUpperCase(),
    duitNowMerchantId: d.duitNowMerchantId || 'DN-MY-0000000',
    stats: {
      services: d.statsServices ?? 0,
      bookingsMonth: d.statsBookingsMonth ?? 0,
      whatsappSent: d.statsWhatsappSent ?? 0,
    },
  };
}

export function mapBusinessDocToSettings(d: BusinessDocData): BusinessSettings {
  return {
    businessName: d.name || 'TemuFlow Studio & Wellness',
    ownerName: d.ownerName || 'Pemilik Bisnes',
    email: d.email || '',
    branchLocation: d.branchLocation || 'Kuala Lumpur, Malaysia',
    whatsappSender: d.whatsappSender || d.phone || '+60 11-2840 9900',
    duitNowMerchantName: d.duitNowMerchantName || (d.name || 'TEMUFLOW').toUpperCase(),
    duitNowMerchantId: d.duitNowMerchantId || 'DN-MY-0000000',
    autoCalendarSync: d.autoCalendarSync ?? true,
    openHour: safeTimeSlot(d.openHour, '09:00'),
    closeHour: safeTimeSlot(d.closeHour, '18:00'),
    refCode: d.refCode || 'TF-BIZ-001',
  };
}

export function mapServiceDoc(id: string, d: Record<string, unknown>): ServiceItem {
  return {
    id,
    name: String(d.name ?? ''),
    category: String(d.category ?? 'Umum'),
    durationMinutes: Number(d.durationMinutes ?? 60),
    priceRM: Number(d.priceRM ?? 0),
    description: String(d.description ?? ''),
    specialistName: String(d.specialistName ?? 'Pakar'),
    specialistRole: String(d.specialistRole ?? ''),
    imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
    active: Boolean(d.active ?? true),
  };
}

export function mapBookingDoc(id: string, d: Record<string, unknown>): Booking {
  return {
    id,
    referenceCode: String(d.referenceCode ?? id),
    serviceId: String(d.serviceId ?? ''),
    serviceName: String(d.serviceName ?? ''),
    specialistName: String(d.specialistName ?? ''),
    customerName: String(d.customerName ?? ''),
    customerPhone: String(d.customerPhone ?? ''),
    customerEmail: String(d.customerEmail ?? ''),
    date: String(d.date ?? getOffsetDateISO(0)),
    timeSlot: String(d.timeSlot ?? '09:00'),
    durationMinutes: Number(d.durationMinutes ?? 60),
    priceRM: Number(d.priceRM ?? 0),
    paymentMethod: (d.paymentMethod as PaymentMethod) || 'pay_at_counter',
    paymentStatus: (d.paymentStatus as PaymentStatus) || 'pay_at_counter',
    status: (d.status as BookingStatus) || 'pending',
    notes: typeof d.notes === 'string' ? d.notes : undefined,
    calendarSynced: Boolean(d.calendarSynced ?? true),
    whatsappAutoNotify: Boolean(d.whatsappAutoNotify ?? true),
    duitNowRef: typeof d.duitNowRef === 'string' ? d.duitNowRef : undefined,
    createdAt: String(d.createdAtText ?? ''),
  };
}

export function mapBlockedSlotDoc(id: string, d: Record<string, unknown>): BlockedSlot {
  return {
    id,
    date: String(d.date ?? getOffsetDateISO(0)),
    timeSlot: String(d.timeSlot ?? '12:00'),
    reason: String(d.reason ?? 'Disekat admin'),
  };
}

export function mapWhatsAppRuleDoc(id: string, d: Record<string, unknown>): WhatsAppRule {
  return {
    id,
    title: String(d.title ?? ''),
    description: String(d.description ?? ''),
    trigger: (d.trigger as WhatsAppRule['trigger']) || 'booking_created',
    enabled: Boolean(d.enabled ?? true),
    template: String(d.template ?? ''),
  };
}

export function mapWhatsAppLogDoc(id: string, d: Record<string, unknown>): WhatsAppLog {
  return {
    id,
    bookingRef: String(d.bookingRef ?? ''),
    recipientName: String(d.recipientName ?? ''),
    recipientPhone: String(d.recipientPhone ?? ''),
    triggerType: (d.triggerType as WhatsAppLog['triggerType']) || 'booking_created',
    message: String(d.message ?? ''),
    timestamp: String(d.timestampText ?? ''),
    deliveryState: (d.deliveryState as WhatsAppLog['deliveryState']) || 'Terkirim',
  };
}

export function mapSubPaymentDoc(id: string, d: Record<string, unknown>): SubscriptionPayment {
  return {
    id,
    bizId: String(d.bizId ?? ''),
    bizName: String(d.bizName ?? ''),
    plan: (d.plan as SubPlanKey) || 'pro',
    amountRM: Number(d.amountRM ?? SAAS_PRICING.proMonthly),
    method: (d.method as SubscriptionPayment['method']) || 'duitnow_qr',
    ref: String(d.ref ?? ''),
    status: (d.status as SubscriptionPayment['status']) || 'pending',
    createdAtISO: String(d.createdAtISO ?? getOffsetDateISO(0)),
  };
}

export function mapUserDoc(d: Record<string, unknown>): UserProfile {
  return {
    name: String(d.name ?? 'Pemilik Bisnes'),
    email: String(d.email ?? ''),
    phone: String(d.phone ?? ''),
    whatsappReminder24h: Boolean(d.whatsappReminder24h ?? true),
    whatsappReminder2h: Boolean(d.whatsappReminder2h ?? true),
    autoExportICS: Boolean(d.autoExportICS ?? true),
  };
}

// ---------- Guarded One-Time Starter Workspace Provisioning (<= 10 docs) ----------

export interface StarterBusinessMeta {
  businessName?: string;
  ownerName?: string;
  phone?: string;
  email?: string;
}

export async function ensureWorkspaceExists(
  user: User,
  customMeta?: StarterBusinessMeta
): Promise<{ created: boolean; bizId: string }> {
  const uid = user.uid;
  const bizPath = `businesses/${uid}`;
  const userPath = `users/${uid}`;

  try {
    const bizSnap = await getDoc(doc(db, 'businesses', uid));
    if (bizSnap.exists()) {
      return { created: false, bizId: uid };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, bizPath);
  }

  // Create strictly <= 10 starter documents in a single atomic batch:
  // 1 user + 1 business + 3 services + 2 bookings + 2 WA rules + 1 blocked slot = 10 docs.
  const ownerName = clampNonEmpty(
    customMeta?.ownerName || user.displayName,
    120,
    'Pemilik Bisnes'
  );
  const businessName = clampNonEmpty(
    customMeta?.businessName,
    120,
    `${ownerName} Studio & Wellness`
  );
  const email = safeEmail(customMeta?.email || user.email);
  const phone = clampStr(customMeta?.phone || '+60 12-000 0000', 32);
  const refCode = safeId(`TF-${uid.slice(0, 6).toUpperCase()}`, 'TF-BIZ').slice(0, 32);

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'users', uid), {
      ownerId: uid,
      name: ownerName,
      email,
      phone,
      whatsappReminder24h: true,
      whatsappReminder2h: true,
      autoExportICS: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'businesses', uid), {
      ownerId: uid,
      name: businessName,
      ownerName,
      email,
      phone,
      branchLocation: 'Bangsar South, Kuala Lumpur',
      refCode,
      status: 'active',
      createdAtISO: getOffsetDateISO(0),
      activeUntilISO: '',
      waAddonUntilISO: '',
      duitNowMerchantName: clampStr(businessName.toUpperCase(), 120, 'TEMUFLOW STUDIO'),
      duitNowMerchantId: `DN-MY-${Math.floor(1000000 + Math.random() * 8999999)}`,
      whatsappSender: phone,
      autoCalendarSync: true,
      openHour: '09:00',
      closeHour: '18:00',
      statsServices: 3,
      statsBookingsMonth: 2,
      statsWhatsappSent: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    INITIAL_SERVICES.slice(0, 3).forEach((s) => {
      batch.set(doc(db, 'businesses', uid, 'services', s.id), {
        ownerId: uid,
        name: clampNonEmpty(s.name, 140, 'Servis'),
        category: clampNonEmpty(s.category, 60, 'Umum'),
        durationMinutes: safeInt(s.durationMinutes, 5, 720),
        priceRM: safeNum(s.priceRM, 0, 100000),
        description: clampStr(s.description, 500),
        specialistName: clampNonEmpty(s.specialistName, 120, 'Pakar'),
        specialistRole: clampStr(s.specialistRole, 120),
        imageUrl: safeUrl(s.imageUrl),
        active: Boolean(s.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    INITIAL_BOOKINGS.slice(0, 2).forEach((b) => {
      batch.set(doc(db, 'businesses', uid, 'bookings', b.id), {
        ownerId: uid,
        referenceCode: safeId(b.referenceCode, 'TF'),
        serviceId: safeId(b.serviceId, 'srv'),
        serviceName: clampNonEmpty(b.serviceName, 140, 'Servis'),
        specialistName: clampNonEmpty(b.specialistName, 120, 'Pakar'),
        customerName: clampNonEmpty(b.customerName, 120, 'Pelanggan'),
        customerPhone: clampNonEmpty(b.customerPhone, 32, '+6012000000'),
        customerEmail: clampStr(b.customerEmail, 160),
        date: safeISODate(b.date),
        timeSlot: safeTimeSlot(b.timeSlot, '10:00'),
        durationMinutes: safeInt(b.durationMinutes, 5, 720),
        priceRM: safeNum(b.priceRM, 0, 100000),
        paymentMethod: b.paymentMethod,
        paymentStatus: b.paymentStatus,
        status: b.status,
        notes: clampStr(b.notes, 500),
        calendarSynced: Boolean(b.calendarSynced),
        whatsappAutoNotify: Boolean(b.whatsappAutoNotify),
        duitNowRef: clampStr(b.duitNowRef, 64),
        createdAtText: clampStr(b.createdAt, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    INITIAL_WHATSAPP_RULES.slice(0, 2).forEach((r) => {
      batch.set(doc(db, 'businesses', uid, 'whatsappRules', r.id), {
        ownerId: uid,
        title: clampNonEmpty(r.title, 120, 'Peraturan WhatsApp'),
        description: clampStr(r.description, 300),
        trigger: r.trigger,
        enabled: Boolean(r.enabled),
        template: clampNonEmpty(r.template, 1000, 'Kemaskini tempahan {kod}.'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const firstBlock = INITIAL_BLOCKED_SLOTS[0];
    batch.set(doc(db, 'businesses', uid, 'blockedSlots', firstBlock.id), {
      ownerId: uid,
      date: safeISODate(firstBlock.date),
      timeSlot: safeTimeSlot(firstBlock.timeSlot, '12:00'),
      reason: clampStr(firstBlock.reason, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { created: true, bizId: uid };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} & ${bizPath}`);
  }
}

// ---------- User Profile ----------

export async function updateUserProfileDoc(uid: string, profile: UserProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: clampNonEmpty(profile.name, 120, 'Pemilik Bisnes'),
      email: safeEmail(profile.email),
      phone: clampStr(profile.phone, 32),
      whatsappReminder24h: Boolean(profile.whatsappReminder24h),
      whatsappReminder2h: Boolean(profile.whatsappReminder2h),
      autoExportICS: Boolean(profile.autoExportICS),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Business Settings ----------

export async function updateBusinessSettingsDoc(
  bizId: string,
  settings: BusinessSettings
): Promise<void> {
  const path = `businesses/${bizId}`;
  try {
    await updateDoc(doc(db, 'businesses', bizId), {
      name: clampNonEmpty(settings.businessName, 120, 'TemuFlow Studio'),
      ownerName: clampNonEmpty(settings.ownerName, 120, 'Pemilik Bisnes'),
      email: safeEmail(settings.email),
      branchLocation: clampStr(settings.branchLocation, 200),
      whatsappSender: clampStr(settings.whatsappSender, 32),
      duitNowMerchantName: clampStr(settings.duitNowMerchantName, 120),
      duitNowMerchantId: clampStr(settings.duitNowMerchantId, 64),
      autoCalendarSync: Boolean(settings.autoCalendarSync),
      openHour: safeTimeSlot(settings.openHour, '09:00'),
      closeHour: safeTimeSlot(settings.closeHour, '18:00'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Admin Business Actions ----------

export async function adminExtendBusinessDoc(
  bizId: string,
  nextProISO: string | null,
  nextWaISO: string | null
): Promise<void> {
  const path = `businesses/${bizId}`;
  try {
    await updateDoc(doc(db, 'businesses', bizId), {
      status: 'active',
      activeUntilISO: safeISODate(nextProISO, true),
      waAddonUntilISO: safeISODate(nextWaISO, true),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminToggleLockBusinessDoc(
  bizId: string,
  nextStatus: 'active' | 'locked'
): Promise<void> {
  const path = `businesses/${bizId}`;
  try {
    await updateDoc(doc(db, 'businesses', bizId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Services ----------

export async function createServiceDoc(
  bizId: string,
  ownerId: string,
  service: Omit<ServiceItem, 'id'>
): Promise<string> {
  const id = safeId(`srv-${Date.now()}`, 'srv');
  const path = `businesses/${bizId}/services/${id}`;
  try {
    await setDoc(doc(db, 'businesses', bizId, 'services', id), {
      ownerId,
      name: clampNonEmpty(service.name, 140, 'Servis Baharu'),
      category: clampNonEmpty(service.category, 60, 'Umum'),
      durationMinutes: safeInt(service.durationMinutes, 5, 720),
      priceRM: safeNum(service.priceRM, 0, 100000),
      description: clampStr(service.description, 500),
      specialistName: clampNonEmpty(service.specialistName, 120, 'Pakar'),
      specialistRole: clampStr(service.specialistRole, 120),
      imageUrl: safeUrl(service.imageUrl),
      active: Boolean(service.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'businesses', bizId), {
      statsServices: increment(1),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleServiceActiveDoc(
  bizId: string,
  serviceId: string,
  nextActive: boolean
): Promise<void> {
  const path = `businesses/${bizId}/services/${serviceId}`;
  try {
    await updateDoc(doc(db, 'businesses', bizId, 'services', serviceId), {
      active: Boolean(nextActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Bookings ----------

export async function createBookingDoc(
  bizId: string,
  ownerId: string,
  booking: Booking
): Promise<string> {
  const id = safeId(booking.id, 'bk');
  const path = `businesses/${bizId}/bookings/${id}`;
  try {
    await setDoc(doc(db, 'businesses', bizId, 'bookings', id), {
      ownerId,
      referenceCode: safeId(booking.referenceCode, 'TF').slice(0, 40),
      serviceId: safeId(booking.serviceId, 'srv'),
      serviceName: clampNonEmpty(booking.serviceName, 140, 'Servis'),
      specialistName: clampNonEmpty(booking.specialistName, 120, 'Pakar'),
      customerName: clampNonEmpty(booking.customerName, 120, 'Pelanggan'),
      customerPhone: clampNonEmpty(booking.customerPhone, 32, '+6012000000'),
      customerEmail: clampStr(booking.customerEmail, 160),
      date: safeISODate(booking.date),
      timeSlot: safeTimeSlot(booking.timeSlot, '10:00'),
      durationMinutes: safeInt(booking.durationMinutes, 5, 720),
      priceRM: safeNum(booking.priceRM, 0, 100000),
      paymentMethod: booking.paymentMethod,
      paymentStatus: booking.paymentStatus,
      status: booking.status,
      notes: clampStr(booking.notes, 500),
      calendarSynced: Boolean(booking.calendarSynced),
      whatsappAutoNotify: Boolean(booking.whatsappAutoNotify),
      duitNowRef: clampStr(booking.duitNowRef, 64),
      createdAtText: clampStr(booking.createdAt, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'businesses', bizId), {
      statsBookingsMonth: increment(1),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookingDoc(
  bizId: string,
  bookingId: string,
  patch: Partial<
    Pick<
      Booking,
      'date' | 'timeSlot' | 'paymentStatus' | 'status' | 'notes' | 'calendarSynced' | 'whatsappAutoNotify' | 'duitNowRef'
    >
  >
): Promise<void> {
  const path = `businesses/${bizId}/bookings/${bookingId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.date !== undefined) payload.date = safeISODate(patch.date);
  if (patch.timeSlot !== undefined) payload.timeSlot = safeTimeSlot(patch.timeSlot);
  if (patch.paymentStatus !== undefined) payload.paymentStatus = patch.paymentStatus;
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.notes !== undefined) payload.notes = clampStr(patch.notes, 500);
  if (patch.calendarSynced !== undefined) payload.calendarSynced = Boolean(patch.calendarSynced);
  if (patch.whatsappAutoNotify !== undefined) {
    payload.whatsappAutoNotify = Boolean(patch.whatsappAutoNotify);
  }
  if (patch.duitNowRef !== undefined) payload.duitNowRef = clampStr(patch.duitNowRef, 64);

  try {
    await updateDoc(doc(db, 'businesses', bizId, 'bookings', bookingId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Blocked Slots ----------

export async function addBlockedSlotDoc(
  bizId: string,
  ownerId: string,
  date: string,
  timeSlot: string,
  reason: string
): Promise<string> {
  const id = safeId(`blk-${Date.now()}`, 'blk');
  const path = `businesses/${bizId}/blockedSlots/${id}`;
  try {
    await setDoc(doc(db, 'businesses', bizId, 'blockedSlots', id), {
      ownerId,
      date: safeISODate(date),
      timeSlot: safeTimeSlot(timeSlot),
      reason: clampStr(reason || 'Disekat admin', 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBlockedSlotDoc(bizId: string, slotId: string): Promise<void> {
  const path = `businesses/${bizId}/blockedSlots/${slotId}`;
  try {
    await deleteDoc(doc(db, 'businesses', bizId, 'blockedSlots', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- WhatsApp Rules & Immutable Logs ----------

export async function updateWhatsAppRuleDoc(
  bizId: string,
  ruleId: string,
  updates: Partial<Pick<WhatsAppRule, 'title' | 'description' | 'enabled' | 'template'>>
): Promise<void> {
  const path = `businesses/${bizId}/whatsappRules/${ruleId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = clampNonEmpty(updates.title, 120, 'Peraturan');
  if (updates.description !== undefined) payload.description = clampStr(updates.description, 300);
  if (updates.enabled !== undefined) payload.enabled = Boolean(updates.enabled);
  if (updates.template !== undefined) {
    payload.template = clampNonEmpty(updates.template, 1000, 'Kemaskini tempahan.');
  }
  try {
    await updateDoc(doc(db, 'businesses', bizId, 'whatsappRules', ruleId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createWhatsAppLogDoc(
  bizId: string,
  ownerId: string,
  entry: WhatsAppLog,
  incrementBizCounter = true
): Promise<string> {
  const id = safeId(entry.id, 'log');
  const path = `businesses/${bizId}/whatsappLogs/${id}`;
  try {
    await setDoc(doc(db, 'businesses', bizId, 'whatsappLogs', id), {
      ownerId,
      bookingRef: clampStr(entry.bookingRef, 40),
      recipientName: clampNonEmpty(entry.recipientName, 120, 'Pelanggan'),
      recipientPhone: clampStr(entry.recipientPhone, 32),
      triggerType: entry.triggerType,
      message: clampNonEmpty(entry.message, 1200, 'Notifikasi WhatsApp.'),
      timestampText: clampStr(entry.timestamp, 20),
      deliveryState: entry.deliveryState,
      createdAt: serverTimestamp(),
    });
    if (incrementBizCounter) {
      await updateDoc(doc(db, 'businesses', bizId), {
        statsWhatsappSent: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Subscription Payments ----------

export async function createSubPaymentDoc(
  ownerId: string,
  bizId: string,
  bizName: string,
  plan: SubPlanKey,
  method: 'duitnow_qr' | 'tng_ewallet',
  ref: string
): Promise<string> {
  const id = safeId(`sub-${Date.now()}`, 'sub');
  const path = `subPayments/${id}`;
  const cleanRef = clampNonEmpty(ref, 64, 'REF000');
  if (cleanRef.length < 3) {
    throw new Error('No. rujukan mesti sekurang-kurangnya 3 aksara.');
  }
  try {
    await setDoc(doc(db, 'subPayments', id), {
      ownerId,
      bizId: safeId(bizId, 'biz'),
      bizName: clampNonEmpty(bizName, 120, 'Bisnes'),
      plan,
      amountRM: safePlanAmount(plan),
      method,
      ref: cleanRef,
      status: 'pending',
      createdAtISO: getOffsetDateISO(0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminReviewSubPaymentDoc(
  paymentId: string,
  nextStatus: 'approved' | 'rejected'
): Promise<void> {
  const path = `subPayments/${paymentId}`;
  try {
    await updateDoc(doc(db, 'subPayments', paymentId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
