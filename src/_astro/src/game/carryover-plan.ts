import { asRecord } from './format.ts';

// @lat: [[operator-dashboard#Web client#Game logic#Carryover rows]]
export type CarryoverKind = 'money' | 'count' | 'state' | 'other';

export interface CarryoverRow {
  readonly label: string;
  readonly value: string | number;
  readonly kind: CarryoverKind;
}

export interface CarryoverGroup {
  readonly kind: CarryoverKind;
  readonly rows: readonly CarryoverRow[];
}

export interface CarryoverSide {
  readonly cashCents?: number;
  readonly debtCents?: number;
  readonly navCents?: number;
}

export interface CarryoverDeltaLine {
  readonly label: string;
  readonly closingCents?: number;
  readonly openingCents?: number;
  readonly deltaCents?: number;
}

export interface CarryoverDelta {
  readonly lines: readonly CarryoverDeltaLine[];
  readonly note: string;
}

export const MAX_CARRYOVER_ROWS = 40;

export const CARRYOVER_KINDS: readonly CarryoverKind[] = [
  'money',
  'count',
  'state',
  'other',
];

export const CARRYOVER_DELTA_NOTE =
  'Deltas are opening minus closing; the carryover rows explain them, not a UI guess.';

const MONEY_KEY =
  /cents|amount|money|value|price|cost|revenue|balance|nav|debt|cash/i;
const STATE_KEY =
  /status|state|open|closed|active|paused|window|flag|released|pending|overdue|hold/i;
const SUBJECT_KEYS = [
  'id',
  'kind',
  'lotId',
  'workerId',
  'machineId',
  'fieldId',
  'name',
  'label',
] as const;
const MAX_DEPTH = 6;

const DELTA_LINES: readonly {
  readonly label: string;
  readonly key: keyof CarryoverSide;
}[] = [
  { label: 'Cash', key: 'cashCents' },
  { label: 'Debt', key: 'debtCents' },
  { label: 'NAV', key: 'navCents' },
];

function labelFor(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

function kindFor(key: string, value: unknown): CarryoverKind {
  if (typeof value === 'number') {
    return MONEY_KEY.test(key) ? 'money' : 'count';
  }
  if (typeof value === 'boolean') return 'state';
  if (typeof value === 'string') {
    return STATE_KEY.test(key) ? 'state' : 'other';
  }
  return 'other';
}

function shownValue(value: unknown): string | number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'string') return value.length > 0 ? value : undefined;
  return undefined;
}

function subjectOf(
  entry: Record<string, unknown>,
  index: number,
): { readonly label: string; readonly key?: string } {
  for (const key of SUBJECT_KEYS) {
    const value = entry[key];
    if (typeof value === 'string' && value.length > 0) {
      return { label: value, key };
    }
  }
  return { label: `#${index + 1}` };
}

function pushScalar(
  rows: CarryoverRow[],
  parts: readonly string[],
  value: unknown,
): void {
  if (rows.length >= MAX_CARRYOVER_ROWS) return;
  const shown = shownValue(value);
  if (shown === undefined) return;
  const label = parts.join(' · ');
  const key = parts.at(-1) ?? label;
  rows.push({ label, value: shown, kind: kindFor(key, value) });
}

function pushValue(
  rows: CarryoverRow[],
  value: unknown,
  parts: readonly string[],
  depth: number,
): void {
  if (rows.length >= MAX_CARRYOVER_ROWS || depth > MAX_DEPTH) return;
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      const record = asRecord(entry);
      const subject = subjectOf(record, index);
      if (typeof entry === 'object' && entry !== null) {
        for (const [key, child] of Object.entries(record)) {
          if (key === subject.key) continue;
          pushValue(
            rows,
            child,
            [...parts, subject.label, labelFor(key)],
            depth + 1,
          );
        }
      } else {
        pushValue(rows, entry, [...parts, subject.label], depth + 1);
      }
    });
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      pushValue(rows, child, [...parts, labelFor(key)], depth + 1);
    }
    return;
  }
  pushScalar(rows, parts, value);
}

/**
 * Flattens the bounded desks.carryover record into at most 40 labelled rows.
 * Nested arrays are keyed by their id/kind so every row keeps a readable path,
 * and absent or non-finite values are dropped rather than shown as blanks.
 */
export function carryoverRows(raw: unknown): CarryoverRow[] {
  const rows: CarryoverRow[] = [];
  for (const [key, value] of Object.entries(asRecord(raw))) {
    pushValue(rows, value, [labelFor(key)], 1);
  }
  return rows;
}

/** Groups rows under the fixed kind order money, count, state, other. */
export function carryoverGroups(
  rows: readonly CarryoverRow[],
): CarryoverGroup[] {
  const buckets = new Map<CarryoverKind, CarryoverRow[]>();
  for (const row of rows) {
    buckets.set(row.kind, [...(buckets.get(row.kind) ?? []), row]);
  }
  return CARRYOVER_KINDS.filter((kind) => buckets.has(kind)).map((kind) => ({
    kind,
    rows: buckets.get(kind) ?? [],
  }));
}

/**
 * One line per balance only when closing and opening are both reported. A
 * delta is opening minus closing; with one side missing there is no line,
 * because the difference would be a UI guess.
 */
export function carryoverDelta(
  closing: CarryoverSide,
  opening: CarryoverSide,
): CarryoverDelta {
  const lines: CarryoverDeltaLine[] = [];
  for (const { label, key } of DELTA_LINES) {
    const closingCents = closing[key];
    const openingCents = opening[key];
    if (closingCents === undefined || openingCents === undefined) continue;
    if (!Number.isFinite(closingCents) || !Number.isFinite(openingCents)) {
      continue;
    }
    lines.push({
      label,
      closingCents,
      openingCents,
      deltaCents: openingCents - closingCents,
    });
  }
  return { lines, note: CARRYOVER_DELTA_NOTE };
}
