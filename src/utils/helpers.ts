import { Language, OrderStatus } from '../types';

export const JORDAN_CITIES: { ar: string; en: string }[] = [
  { ar: 'عمّان', en: 'Amman' },
  { ar: 'إربد', en: 'Irbid' },
  { ar: 'الزرقاء', en: 'Zarqa' },
  { ar: 'العقبة', en: 'Aqaba' },
  { ar: 'السلط', en: 'Salt' },
  { ar: 'مادبا', en: 'Madaba' },
  { ar: 'الكرك', en: 'Karak' },
  { ar: 'جرش', en: 'Jerash' },
  { ar: 'عجلون', en: 'Ajloun' },
  { ar: 'المفرق', en: 'Mafraq' },
  { ar: 'معان', en: 'Maan' },
  { ar: 'الطفيلة', en: 'Tafilah' },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, { ar: string; en: string; color: string }> = {
  new: { ar: 'جديد', en: 'New', color: 'text-[#1E4D5C]' },
  confirmed: { ar: 'مؤكد', en: 'Confirmed', color: 'text-[#0F4C3A]' },
  preparing: { ar: 'قيد التجهيز', en: 'Preparing', color: 'text-[#8B6F3E]' },
  shipped: { ar: 'تم الشحن', en: 'Shipped', color: 'text-[#1E4D5C]' },
  completed: { ar: 'مكتمل', en: 'Completed', color: 'text-[#0F4C3A]' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', color: 'text-[#9B2C2C]' },
};

export function t(lang: Language, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}

export function formatPriceJOD(amount: number, lang: Language): string {
  const formatted = amount.toFixed(2);
  return lang === 'ar' ? `${formatted} د.أ` : `${formatted} JOD`;
}

export function formatDate(value: unknown, lang: Language): string {
  if (!value) return '';
  let date: Date;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else {
    return '';
  }
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatTime(value: unknown, lang: Language): string {
  if (!value) return '';
  let date: Date;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  } else {
    return '';
  }
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function slugify(text: string): string {
  const clean = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (clean.length >= 2) return clean.slice(0, 64);
  return `store-${Math.random().toString(36).slice(2, 8)}`;
}

export function safeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildWhatsappUrl(phone: string | undefined, message: string): string {
  const digits = (phone || '962790001001').replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isValidImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function calcDiscountPercent(price: number, discountPrice?: number): number {
  if (!discountPrice || discountPrice >= price || price <= 0) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}
