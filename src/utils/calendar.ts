import { Booking } from '../types/booking';

export const STANDARD_TIME_SLOTS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
];

const MALAY_DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MALAY_DAYS_SHORT = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const MALAY_MONTHS = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogo',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];
const MALAY_MONTHS_FULL = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toISODate(d);
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatMalayDate(iso: string): string {
  const d = parseISODate(iso);
  return `${MALAY_DAYS[d.getDay()]}, ${d.getDate()} ${MALAY_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatMalayDateShort(iso: string): string {
  const d = parseISODate(iso);
  return `${d.getDate()} ${MALAY_MONTHS[d.getMonth()]}`;
}

export function formatMalayMonthYear(year: number, monthIndex: number): string {
  return `${MALAY_MONTHS_FULL[monthIndex]} ${year}`;
}

export function getDayShortLabel(iso: string): string {
  const d = parseISODate(iso);
  return MALAY_DAYS_SHORT[d.getDay()];
}

export function getUpcomingDates(count = 14): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    result.push(getOffsetDateISO(i));
  }
  return result;
}

export function getMonthCalendarDays(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  // Start week on Monday (0 = Mon ... 6 = Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= lastDay.getDate(); day++) {
    cells.push(toISODate(new Date(year, monthIndex, day)));
  }
  return cells;
}

function formatICSDateTime(dateISO: string, timeHHMM: string, addMinutes = 0): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const dt = new Date(y, m - 1, d, hh, mm + addMinutes);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

export function downloadICSFile(booking: Booking, businessName: string, location: string): void {
  const dtStart = formatICSDateTime(booking.date, booking.timeSlot, 0);
  const dtEnd = formatICSDateTime(booking.date, booking.timeSlot, booking.durationMinutes);
  const paymentLabel =
    booking.paymentMethod === 'duitnow_qr' ? 'QR DuitNow' : 'Bayar di Kaunter';

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TemuFlow SaaS//Booking Calendar//MS',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.referenceCode}@temuflow.my`,
    `DTSTAMP:${dtStart}Z`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${booking.serviceName} — ${businessName}`,
    `DESCRIPTION:Kod Tempahan: ${booking.referenceCode}\\nPakar: ${booking.specialistName}\\nPembayaran: ${paymentLabel} (RM ${booking.priceRM.toFixed(2)})\\nNota: ${booking.notes || '-'}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:Peringatan janji temu ${booking.serviceName} dalam 2 jam.`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TemuFlow-${booking.referenceCode}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildGoogleCalendarUrl(
  booking: Booking,
  businessName: string,
  location: string
): string {
  const dtStart = formatICSDateTime(booking.date, booking.timeSlot, 0);
  const dtEnd = formatICSDateTime(booking.date, booking.timeSlot, booking.durationMinutes);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${booking.serviceName} — ${businessName}`,
    dates: `${dtStart}/${dtEnd}`,
    details: `Kod Tempahan: ${booking.referenceCode}\nPakar: ${booking.specialistName}\nJumlah: RM ${booking.priceRM.toFixed(2)}`,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
