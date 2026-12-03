import { DueInfo, Tenant } from '../types';

export const INCOME_CATEGORIES = [
  'Sewa Kamar',
  'Denda / Biaya Tambahan',
  'Deposit',
  'Pemasukan Lain',
] as const;

export const EXPENSE_CATEGORIES = [
  'Listrik / Token',
  'Air / PDAM',
  'Internet / Wi-Fi',
  'Kebersihan',
  'Perbaikan / Maintenance',
  'Perlengkapan',
  'Pengeluaran Lain',
] as const;

export const DEFAULT_WA_TEMPLATE = `Halo Kak {nama_penyewa},

Ini pengingat pembayaran sewa kamar *{nomor_kamar}* di *{nama_kos}*.

Rincian Tagihan:
- Status: {status_tagihan}
- Jatuh Tempo: {tanggal_jatuh_tempo}
- Nominal Sewa: {nominal}

Pembayaran dapat dilakukan melalui:
{info_pembayaran}

Mohon konfirmasi bukti transfer jika sudah melakukan pembayaran ya Kak. Terima kasih!`;

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatRupiah(amount: number, withPrefix = true): string {
  const abs = Math.round(Math.abs(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  const sign = amount < 0 ? '-' : '';
  return withPrefix ? `${sign}Rp ${formatted}` : `${sign}${formatted}`;
}

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    const str = Number.isInteger(val) ? val.toString() : val.toFixed(1).replace('.', ',');
    return `${sign}Rp ${str} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return `${sign}Rp ${abs}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(iso: string): Date {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseLocalDate(iso);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function addMonthsISO(iso: string, months: number): string {
  const dt = parseLocalDate(iso);
  const originalDay = dt.getDate();
  dt.setDate(1);
  dt.setMonth(dt.getMonth() + months);
  const maxDayInMonth = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(originalDay, maxDayInMonth));
  return toISODate(dt);
}

export function diffDays(fromISO: string, toISO: string): number {
  const from = parseLocalDate(fromISO);
  const to = parseLocalDate(toISO);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function formatDateID(iso: string, shortMonth = false): string {
  if (!iso) return '-';
  const dt = parseLocalDate(iso);
  const day = String(dt.getDate()).padStart(2, '0');
  const monthName = shortMonth
    ? MONTHS_SHORT_ID[dt.getMonth()]
    : MONTHS_ID[dt.getMonth()];
  return `${day} ${monthName} ${dt.getFullYear()}`;
}

export function getMonthKey(iso: string): string {
  return iso.slice(0, 7); // YYYY-MM
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function formatMonthLabelID(monthKey: string, short = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${short ? MONTHS_SHORT_ID[m - 1] : MONTHS_ID[m - 1]} ${y}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Normalizes Indonesian phone numbers to 628xxx format for WhatsApp links.
 * Examples:
 * - "0812-3456-7890" -> "6281234567890"
 * - "+62 812 3456 7890" -> "6281234567890"
 * - "81234567890" -> "6281234567890"
 */
export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function formatPhoneDisplay(normalized: string): string {
  if (!normalized) return '-';
  const clean = normalized.replace(/\D/g, '');
  if (clean.startsWith('62') && clean.length >= 10) {
    const rest = clean.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`.replace(/-$/, '');
  }
  return clean;
}

export function computeTenantDueInfo(tenant: Tenant, todayISO = getTodayISO()): DueInfo {
  const daysRemaining = diffDays(todayISO, tenant.nextDueDate);

  if (daysRemaining < 0) {
    const overdueDays = Math.abs(daysRemaining);
    return {
      urgency: 'terlambat',
      daysRemaining,
      shortLabel: `Lewat ${overdueDays} hari`,
      detailLabel: `Terlambat ${overdueDays} hari dari jatuh tempo`,
      isUrgent: true,
      needsPaymentAction: true,
    };
  }

  if (daysRemaining === 0) {
    return {
      urgency: 'hari_ini',
      daysRemaining: 0,
      shortLabel: 'Jatuh Tempo Hari Ini',
      detailLabel: 'Jatuh tempo pembayaran hari ini',
      isUrgent: true,
      needsPaymentAction: true,
    };
  }

  if (daysRemaining <= 3) {
    return {
      urgency: 'menjelang',
      daysRemaining,
      shortLabel: `H-${daysRemaining} (${daysRemaining} hari lagi)`,
      detailLabel: `Jatuh tempo dalam ${daysRemaining} hari`,
      isUrgent: true,
      needsPaymentAction: true,
    };
  }

  if (tenant.paymentStatus === 'Jatuh Tempo') {
    return {
      urgency: 'hari_ini',
      daysRemaining,
      shortLabel: `Jatuh Tempo · Sisa ${daysRemaining} hari`,
      detailLabel: `Status ditandai jatuh tempo`,
      isUrgent: true,
      needsPaymentAction: true,
    };
  }

  if (tenant.paymentStatus === 'Belum Bayar') {
    return {
      urgency: 'belum_lunas',
      daysRemaining,
      shortLabel: `Belum Bayar · Sisa ${daysRemaining} hari`,
      detailLabel: `Belum lunas, sisa ${daysRemaining} hari menuju jatuh tempo`,
      isUrgent: false,
      needsPaymentAction: true,
    };
  }

  return {
    urgency: 'lunas',
    daysRemaining,
    shortLabel: `Lunas · Sisa ${daysRemaining} hari`,
    detailLabel: `Sewa aktif, sisa ${daysRemaining} hari menuju siklus berikutnya`,
    isUrgent: false,
    needsPaymentAction: false,
  };
}

export function renderReminderMessage(params: {
  template: string;
  tenantName: string;
  roomNumber: string;
  amount: number;
  dueDateISO: string;
  kosName: string;
  paymentInfo: string;
  dueStatusText: string;
}): string {
  const {
    template,
    tenantName,
    roomNumber,
    amount,
    dueDateISO,
    kosName,
    paymentInfo,
    dueStatusText,
  } = params;

  return template
    .replace(/\{nama_penyewa\}/g, tenantName)
    .replace(/\{nomor_kamar\}/g, roomNumber)
    .replace(/\{nominal\}/g, formatRupiah(amount))
    .replace(/\{tanggal_jatuh_tempo\}/g, formatDateID(dueDateISO))
    .replace(/\{nama_kos\}/g, kosName)
    .replace(/\{info_pembayaran\}/g, paymentInfo || '-')
    .replace(/\{status_tagihan\}/g, dueStatusText);
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const normalized = normalizeWhatsAppNumber(phone);
  if (!normalized) return '#';
  if (!message) return `https://wa.me/${normalized}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
