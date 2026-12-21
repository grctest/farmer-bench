import type { UnknownRecord } from 'type-fest';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Game logic#Honest formatting]]
export function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

/** Plain word for a 0-1 quality mean, always shown beside the number. */
export function qualityWord(quality: number): string {
  if (quality < 0.4) return 'poor';
  if (quality < 0.7) return 'fair';
  return 'good';
}

export function summaryOf(value: unknown): string {
  const record = asRecord(value);
  for (const key of ['message', 'title', 'summary', 'label', 'kind', 'id']) {
    const entry = record[key];
    if (typeof entry === 'string') return entry;
  }
  return JSON.stringify(record).slice(0, 160);
}

/** How a displayed number was obtained; every number on a desk carries one. */
export type ValueBasis =
  | 'settled'
  | 'preview'
  | 'measured'
  | 'estimated'
  | 'stale'
  | 'unavailable'
  /** Finite, but past the exact-integer range: the display cannot vouch it. */
  | 'unsafe';

/** A formatted value plus the basis a player should read it under. */
export interface HonestValue {
  readonly text: string;
  readonly basis: ValueBasis;
}

const BASIS_TAGS: Record<ValueBasis, string> = {
  settled: 'settled',
  preview: 'preview',
  measured: 'measured',
  estimated: 'est.',
  stale: 'stale',
  unavailable: 'n/a',
  unsafe: 'unsafe',
};

/** Short tag for a basis, for chips next to a number. */
export function basisTag(basis: ValueBasis): string {
  return BASIS_TAGS[basis];
}

const UNAVAILABLE: HonestValue = {
  text: 'Not published',
  basis: 'unavailable',
};

function isFiniteNumber(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value);
}

/**
 * A finite integer beyond 2^53 cannot round-trip through a display: the
 * formatted text may differ from the value it claims to show. Such a value
 * keeps its number but loses the caller's vouching basis.
 */
function safeBasis(value: number, basis: ValueBasis): ValueBasis {
  return Number.isInteger(value) && !Number.isSafeInteger(value)
    ? 'unsafe'
    : basis;
}

/** Money in cents, never `$NaN`: non-finite input is unavailable, not zero. */
export function formatMoney(
  cents: number | undefined,
  basis: ValueBasis = 'settled',
): HonestValue {
  if (!isFiniteNumber(cents)) return UNAVAILABLE;
  return { text: money(cents), basis: safeBasis(cents, basis) };
}

/** A quantity with its unit, never `NaN`: non-finite input is unavailable. */
export function formatQuantity(
  value: number | undefined,
  unit: string | undefined,
  basis: ValueBasis = 'measured',
): HonestValue {
  if (!isFiniteNumber(value)) return UNAVAILABLE;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(value);
  const safe = safeBasis(value, basis);
  if (unit === undefined) return { text: formatted, basis: safe };
  const text = unit === '%' ? `${formatted}%` : `${formatted} ${unit}`;
  return { text, basis: safe };
}

/** Age of a record in days; a missing age is unavailable, never "just now". */
export function formatAge(
  days: number | undefined,
  basis: ValueBasis = 'settled',
): HonestValue {
  if (!isFiniteNumber(days)) return UNAVAILABLE;
  if (days <= 0) return { text: 'Today', basis };
  return {
    text: days === 1 ? '1 day old' : `${Math.round(days)} days old`,
    basis,
  };
}
