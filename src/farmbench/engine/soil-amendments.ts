/**
 * Organic and biological soil amendments.
 *
 * Amendments are paid, bounded field records with slow or conditional effects.
 * Fields without records return neutral factors, so standard runs are unchanged.
 */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { AmendmentRecord, FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crops#Soil amendments and biologicals]]
/** Published amendment profiles with provisional efficacy bands. */
export const AMENDMENT_PROFILES = {
  compost: {
    id: 'compost',
    name: 'Finished compost',
    costCentsPerAcre: 4200,
    uptakeFactor: 1.04,
    waterHoldingUplift: 0.08,
    nitrogenCreditKgHa: 18,
    persistenceDays: 365,
  },
  biochar: {
    id: 'biochar',
    name: 'Biochar',
    costCentsPerAcre: 9800,
    uptakeFactor: 1.07,
    waterHoldingUplift: 0.12,
    nitrogenCreditKgHa: 0,
    persistenceDays: 730,
  },
  mycorrhizal_inoculant: {
    id: 'mycorrhizal_inoculant',
    name: 'Mycorrhizal inoculant',
    costCentsPerAcre: 2600,
    uptakeFactor: 1.12,
    waterHoldingUplift: 0,
    nitrogenCreditKgHa: 0,
    persistenceDays: 120,
  },
  seed_treatment: {
    id: 'seed_treatment',
    name: 'Seed-applied biological treatment',
    costCentsPerAcre: 1500,
    uptakeFactor: 1.05,
    waterHoldingUplift: 0,
    nitrogenCreditKgHa: 0,
    persistenceDays: 60,
  },
} as const;

/** One amendment id. */
export type AmendmentId = keyof typeof AMENDMENT_PROFILES;

/** Upper bound on retained amendment records per field. */
export const MAX_AMENDMENTS_PER_FIELD = 6;

/** Largest combined uptake multiplier from amendments. */
export const MAX_AMENDMENT_UPTAKE_FACTOR = 1.2;

/** True when a string names a published amendment. */
export function isAmendmentId(value: string): value is AmendmentId {
  return Object.hasOwn(AMENDMENT_PROFILES, value);
}

/** Result of an amendment purchase. */
export type AmendmentResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly fieldId: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly code: string };

/** Dated record carrying the crop year in which its capped window ends. */
type PersistentAmendmentRecord = AmendmentRecord & {
  readonly untilYearIndex?: number;
};

/** True while an application is inside its persistence window. */
function isActive(record: PersistentAmendmentRecord, clock: SimClock): boolean {
  if (clock.yearIndex < record.appliedYearIndex) return false;
  if (
    record.untilYearIndex !== undefined &&
    clock.yearIndex > record.untilYearIndex
  ) {
    return false;
  }
  // `untilDay` is an absolute day in the applied-year frame, capped at the
  // persisted invariant limit of 730, so it can span into a later year.
  const start = record.appliedYearIndex * 365 + record.appliedDay;
  const end = record.appliedYearIndex * 365 + record.untilDay;
  const now = clock.yearIndex * 365 + clock.day;
  return now >= start && now <= end;
}

/** Buys and records one soil amendment on a field. */
export function applySoilAmendment(
  state: FarmState,
  fieldId: string,
  amendmentId: AmendmentId,
  clock: SimClock,
): AmendmentResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = AMENDMENT_PROFILES[amendmentId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const records = field.amendments ?? [];
  if (records.length >= MAX_AMENDMENTS_PER_FIELD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.costCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // Cap the absolute expiry day at the persisted invariant limit (730) and
  // record the expiry year so multi-year products survive the year boundary.
  const untilDay = Math.min(730, clock.day + profile.persistenceDays);
  const record: PersistentAmendmentRecord = {
    id: `AM-${clock.yearIndex}-${clock.day}-${records.length + 1}`,
    amendmentId,
    appliedYearIndex: clock.yearIndex,
    appliedDay: clock.day,
    untilDay,
    untilYearIndex: clock.yearIndex + Math.floor((untilDay - 1) / 365),
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Soil amendment: ${profile.name}`,
    [
      {
        accountId: 'fertilizer',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const fields = [...state.fields];
  fields[index] = { ...field, amendments: [...records, record] };
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { fieldId, costCents },
  };
}

/** Crop-uptake multiplier from active amendments (1 when none). */
export function amendmentUptakeFactor(
  field: FieldState,
  clock: SimClock,
): number {
  let factor = 1;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) factor *= profile.uptakeFactor;
  }
  return (
    Math.round(Math.min(MAX_AMENDMENT_UPTAKE_FACTOR, factor) * 1000) / 1000
  );
}

/** Water-holding multiplier from active amendments (1 when none). */
export function amendmentWaterFactor(
  field: FieldState,
  clock: SimClock,
): number {
  let uplift = 0;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) uplift += profile.waterHoldingUplift;
  }
  return Math.round((1 + Math.min(0.3, uplift)) * 1000) / 1000;
}

/** Slow-release nitrogen credit in kg/ha from active amendments. */
export function amendmentNitrogenCredit(
  field: FieldState,
  clock: SimClock,
): number {
  let credit = 0;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) credit += profile.nitrogenCreditKgHa;
  }
  return credit;
}
