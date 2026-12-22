export type AppRoute =
  | 'home'
  | 'login'
  | 'login-admin'
  | 'register'
  | 'forgot'
  | 'dashboard'
  | 'tempah'
  | 'kalendar'
  | 'servis'
  | 'laporan'
  | 'whatsapp'
  | 'tetapan'
  | 'langganan'
  | 'admin'
  | 'admin-bookings'
  | 'admin-whatsapp'
  | 'admin-biz';

export type PaymentMethod = 'duitnow_qr' | 'pay_at_counter';

export type PaymentStatus = 'paid' | 'pending_verification' | 'pay_at_counter';

export type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

export type SubTier = 'trial' | 'pro' | 'free' | 'locked';

export type SubPlanKey = 'pro' | 'wa_addon' | 'pro_wa';

export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  durationMinutes: number;
  priceRM: number;
  description: string;
  specialistName: string;
  specialistRole: string;
  imageUrl?: string;
  active: boolean;
}

export interface Booking {
  id: string;
  referenceCode: string;
  serviceId: string;
  serviceName: string;
  specialistName: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  durationMinutes: number;
  priceRM: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  notes?: string;
  calendarSynced: boolean;
  whatsappAutoNotify: boolean;
  duitNowRef?: string;
  createdAt: string;
}

export interface WhatsAppLog {
  id: string;
  bookingRef: string;
  recipientName: string;
  recipientPhone: string;
  triggerType: 'booking_created' | 'payment_verified' | 'reminder_24h' | 'status_updated' | 'manual_test';
  message: string;
  timestamp: string;
  deliveryState: 'Terkirim' | 'Dibaca' | 'Beratur';
}

export interface WhatsAppRule {
  id: string;
  title: string;
  description: string;
  trigger: WhatsAppLog['triggerType'];
  enabled: boolean;
  template: string;
}

export interface BlockedSlot {
  id: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  reason: string;
}

export interface TenantBusiness {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  branchLocation: string;
  refCode: string;
  status: 'active' | 'locked';
  createdAtISO: string;
  activeUntilISO: string | null; // Pro expiry
  waAddonUntilISO: string | null; // WhatsApp auto-blast add-on expiry
  duitNowMerchantName: string;
  duitNowMerchantId: string;
  stats: {
    services: number;
    bookingsMonth: number;
    whatsappSent: number;
  };
}

export interface SubscriptionPayment {
  id: string;
  bizId: string;
  bizName: string;
  plan: SubPlanKey;
  amountRM: number;
  method: 'duitnow_qr' | 'tng_ewallet';
  ref: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAtISO: string;
}

export interface BusinessSettings {
  businessName: string;
  ownerName: string;
  email: string;
  branchLocation: string;
  whatsappSender: string;
  duitNowMerchantName: string;
  duitNowMerchantId: string;
  autoCalendarSync: boolean;
  openHour: string;
  closeHour: string;
  refCode: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  whatsappReminder24h: boolean;
  whatsappReminder2h: boolean;
  autoExportICS: boolean;
}

export interface LiveToast {
  id: string;
  title: string;
  subtitle: string;
  channel: 'whatsapp' | 'calendar' | 'payment' | 'system';
}

export const SAAS_PRICING = {
  proMonthly: 29,
  waAddonMonthly: 15,
  trialDays: 14,
  freeLimits: {
    services: 3,
    bookingsPerMonth: 30,
  },
} as const;
