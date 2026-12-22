import { Booking } from '../types/booking';
import { formatMalayDate } from './calendar';

export function normalizeMYPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('60')) return digits;
  if (digits.startsWith('0')) return `60${digits.slice(1)}`;
  return `60${digits}`;
}

export function interpolateWhatsAppTemplate(
  template: string,
  booking: Booking,
  businessName: string
): string {
  const paymentLabel =
    booking.paymentMethod === 'duitnow_qr'
      ? booking.paymentStatus === 'paid'
        ? 'QR DuitNow (Disahkan)'
        : 'QR DuitNow (Menunggu Pengesahan)'
      : 'Bayar di Kaunter';

  return template
    .replace(/\{nama\}/g, booking.customerName)
    .replace(/\{kod\}/g, booking.referenceCode)
    .replace(/\{servis\}/g, booking.serviceName)
    .replace(/\{pakar\}/g, booking.specialistName)
    .replace(/\{tarikh\}/g, formatMalayDate(booking.date))
    .replace(/\{masa\}/g, booking.timeSlot)
    .replace(/\{jumlah\}/g, `RM ${booking.priceRM.toFixed(2)}`)
    .replace(/\{bayaran\}/g, paymentLabel)
    .replace(/\{bisnes\}/g, businessName);
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizeMYPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatTimeNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
