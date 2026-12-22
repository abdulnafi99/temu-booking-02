import { SAAS_PRICING, SubPlanKey, SubTier, TenantBusiness } from '../types/booking';
import { parseISODate } from './calendar';

export function downloadCSV(filename: string, rows: (string | number | undefined)[][]): void {
  const escapeCell = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = '\uFEFF' + rows.map((r) => r.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  const parts = (name || 'TF').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function getTenantPlanInfo(biz: TenantBusiness): {
  tier: SubTier;
  isPro: boolean;
  daysLeft: number;
  hasWaAddon: boolean;
  waIsTrial: boolean;
  label: string;
} {
  const now = new Date();
  const dayMs = 86400000;
  const daysBetween = (target: Date) => Math.max(0, Math.ceil((target.getTime() - now.getTime()) / dayMs));

  if (biz.status === 'locked') {
    return {
      tier: 'locked',
      isPro: false,
      daysLeft: 0,
      hasWaAddon: false,
      waIsTrial: false,
      label: 'Dikunci',
    };
  }

  const paidUntil = biz.activeUntilISO ? parseISODate(biz.activeUntilISO) : null;
  const waUntil = biz.waAddonUntilISO ? parseISODate(biz.waAddonUntilISO) : null;
  const created = parseISODate(biz.createdAtISO);
  const trialEnds = new Date(created.getTime() + SAAS_PRICING.trialDays * dayMs);

  if (paidUntil && paidUntil >= now) {
    const daysLeft = daysBetween(paidUntil);
    const hasPaidWa = !!(waUntil && waUntil >= now);
    return {
      tier: 'pro',
      isPro: true,
      daysLeft,
      hasWaAddon: hasPaidWa,
      waIsTrial: false,
      label:
        daysLeft <= 7
          ? `Pro${hasPaidWa ? ' + WA Auto' : ''} · tamat ${daysLeft} hari`
          : `Pro${hasPaidWa ? ' + WA Auto' : ''}`,
    };
  }

  if (trialEnds >= now) {
    const daysLeft = daysBetween(trialEnds);
    return {
      tier: 'trial',
      isPro: true,
      daysLeft,
      hasWaAddon: true,
      waIsTrial: true,
      label: `Percubaan Pro · ${daysLeft} hari`,
    };
  }

  return {
    tier: 'free',
    isPro: false,
    daysLeft: 0,
    hasWaAddon: false,
    waIsTrial: false,
    label: biz.activeUntilISO ? 'Percuma (Pro tamat)' : 'Percuma',
  };
}

export function getPlanDisplayName(plan: SubPlanKey): string {
  switch (plan) {
    case 'pro':
      return 'Pelan Pro';
    case 'wa_addon':
      return 'Add-on WhatsApp Auto';
    case 'pro_wa':
      return 'Pro + WhatsApp Auto';
  }
}

export function addDaysISO(baseISO: string | null, days: number): string {
  const now = new Date();
  const parsed = baseISO ? parseISODate(baseISO) : null;
  const start = parsed && parsed > now ? parsed : now;
  const next = new Date(start.getTime() + days * 86400000);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, '0');
  const d = String(next.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
