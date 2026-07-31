import { appConfig } from '@/config/app';

/** BGMS-2026-0001 */
export function formatClaimCode(counter: number): string {
  const { prefix, year, padding } = appConfig.claimCode;
  return `${prefix}-${year}-${String(counter).padStart(padding, '0')}`;
}

/** Collision-resistant id with a fallback for older / non-secure contexts. */
export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** "26 Jul 2026, 14:03" */
export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Trim, collapse inner whitespace, cap length. */
export function cleanName(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, 60);
}
