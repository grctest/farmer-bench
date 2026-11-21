/**
 * Companion cropping and cover-crop grazing.
 *
 * A field-level optional seam records a companion crop and bounded grazing
 * bouts. Grazing turns standing forage into herd feed and manure nutrients;
 * termination banks the cover's nitrogen credit. Fields without the seam are
 * untouched.
 */

import { acresToHectares } from '../core/units.ts';
import type { SimClock } from './clock.ts';
import { PADDOCK_REST_DAYS_REQUIRED, RESIDUAL_MIN_CM } from './grazing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { applyNutrients } from './soil.ts';
import type { CoverGrazingRecord, FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crops#Intercropping and polyculture]]
/** Published companion/cover profiles with provisional competition bands. */
export const INTERCROP_PROFILES = {
  clover: {
    label: 'Red clover companion',
    seedCostCentsPerAcre: 3_200,
    competitionFactor: 0.93,
    nitrogenCreditKgHa: 55,
    forageKgHa: 2_400,
  },
  vetch: {
    label: 'Hairy vetch cover',
    seedCostCentsPerAcre: 2_600,
    competitionFactor: 0.95,
    nitrogenCreditKgHa: 70,
    forageKgHa: 2_100,
  },
  cereal_rye: {
    label: 'Cereal rye cover',
    seedCostCentsPerAcre: 1_900,
    competitionFactor: 0.97,
    nitrogenCreditKgHa: 25,
    forageKgHa: 3_000,
  },
} as const;

/** One companion crop id. */
export type IntercropId = keyof typeof INTERCROP_PROFILES;

/** Upper bound on retained grazing bouts per field. */
export const MAX_GRAZING_RECORDS = 8;

/** Minimum stand age in days before a companion crop may be terminated. */
export const INTERCROP_MIN_TERMINATION_AGE_DAYS = 30;

/** forageKgHa consumed per head per grazing day. */
export const FORAGE_KG_PER_HEAD_DAY = 25;

/** manureKgHa returned per head per grazing day. */
export const MANURE_KG_PER_HEAD_DAY = 12;

/** True when a string names a published companion crop. */
export function isIntercropId(value: string): value is IntercropId {
  return Object.hasOwn(INTERCROP_PROFILES, value);
}

/** Result of an intercropping action. */
export type IntercropResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly fieldId: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly code: string };

/** Posts a cost and returns a state with the given ledger balance. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: 'seed' | 'labor',
): FarmState {
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId, direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Plants one companion crop on a field. */
export function plantIntercrop(
  state: FarmState,
  fieldId: string,
  companionId: IntercropId,
  clock: SimClock,
): IntercropResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = INTERCROP_PROFILES[companionId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (
    field.intercrop?.terminatedYearIndex === undefined &&
    field.intercrop !== undefined
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.seedCostCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    intercrop: {
      companionId,
      plantedYearIndex: clock.yearIndex,
      plantedDay: clock.day,
      grazing: [],
    },
    forageKgHa:
      Math.round(((field.forageKgHa ?? 0) + profile.forageKgHa) * 100) / 100,
  };
  const paid = pay(
    state,
    clock,
    costCents,
    `Companion crop: ${profile.label}`,
    'seed',
  );
  return {
    ok: true,
    state: { ...paid, fields },
    data: { fieldId, costCents },
  };
}

/** Grazes standing cover forage into a herd's feed reserve. */
export function grazeCoverCrop(
  state: FarmState,
  fieldId: string,
  herdId: string,
  days: number,
  clock: SimClock,
): IntercropResult {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const intercrop = field.intercrop;
  if (intercrop === undefined || intercrop.terminatedYearIndex !== undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const last = intercrop.grazing.at(-1);
  if (last !== undefined) {
    const since =
      (clock.yearIndex - last.yearIndex) * 365 + clock.day - last.day;
    if (since < PADDOCK_REST_DAYS_REQUIRED) {
      return { ok: false, code: 'PRECONDITION_FAILED' };
    }
  }
  const herdIndex = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[herdIndex];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const available = field.forageKgHa ?? 0;
  if (available <= RESIDUAL_MIN_CM * 100) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const consumedKgHa = Math.min(
    available - RESIDUAL_MIN_CM * 100,
    FORAGE_KG_PER_HEAD_DAY * herd.head * days,
  );
  if (consumedKgHa <= 0) return { ok: false, code: 'PRECONDITION_FAILED' };
  if (intercrop.grazing.length >= MAX_GRAZING_RECORDS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(1, Math.round(consumedKgHa * 0.4));
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const manureKgHa = MANURE_KG_PER_HEAD_DAY * herd.head * days;
  const record: CoverGrazingRecord = {
    id: `GRAZE-${fieldId}-${clock.yearIndex}-${clock.day}-${intercrop.grazing.length + 1}`,
    herdId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    forageConsumedKgHa: Math.round(consumedKgHa),
    manureKgHa: Math.round(manureKgHa),
  };
  const areaHa = acresToHectares(field.acres);
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    soil: applyNutrients(field.soil, {
      nitrogenKgHa: Math.round(manureKgHa * 0.02 * 100) / 100,
    }),
    forageKgHa: Math.round((available - consumedKgHa) * 100) / 100,
    intercrop: { ...intercrop, grazing: [...intercrop.grazing, record] },
  };
  const livestock = [...state.livestock];
  livestock[herdIndex] = {
    ...herd,
    feedReserveKg:
      Math.round(((herd.feedReserveKg ?? 0) + consumedKgHa * areaHa) * 100) /
      100,
  };
  const paid = pay(
    state,
    clock,
    costCents,
    `Cover grazing: ${fieldId}`,
    'labor',
  );
  return {
    ok: true,
    state: { ...paid, fields, livestock },
    data: { fieldId, costCents },
  };
}

/** Terminates the companion crop and banks its nitrogen credit. */
export function terminateIntercrop(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): IntercropResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const intercrop = field?.intercrop;
  if (field === undefined || intercrop === undefined) {
    return { ok: false, code: 'UNKNOWN_FIELD' };
  }
  if (intercrop.terminatedYearIndex !== undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const age =
    (clock.yearIndex - intercrop.plantedYearIndex) * 365 +
    clock.day -
    intercrop.plantedDay;
  if (age < INTERCROP_MIN_TERMINATION_AGE_DAYS) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const profile = INTERCROP_PROFILES[intercrop.companionId as IntercropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const biomassKgHa = field.forageKgHa ?? 0;
  // The published per-species credit is the priced benefit; bank it through
  // applyNutrients (and therefore the nutrient-pool flux invariant), not a flat
  // fraction of standing biomass.
  const nitrogenKgHa = profile.nitrogenCreditKgHa;
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    soil:
      nitrogenKgHa > 0
        ? applyNutrients(field.soil, { nitrogenKgHa })
        : field.soil,
    residueKgHa: Math.round((field.residueKgHa ?? 0) + biomassKgHa * 0.6),
    forageKgHa: 0,
    intercrop: {
      ...intercrop,
      terminatedYearIndex: clock.yearIndex,
      terminatedDay: clock.day,
    },
  };
  return {
    ok: true,
    state: { ...state, fields },
    data: { fieldId, costCents: 0 },
  };
}

/** Crop-quality multiplier from an active companion crop (1 when none). */
export function intercropFactor(field: FieldState, clock: SimClock): number {
  const intercrop = field.intercrop;
  if (intercrop === undefined || intercrop.terminatedYearIndex !== undefined) {
    return 1;
  }
  const profile = INTERCROP_PROFILES[intercrop.companionId as IntercropId];
  if (profile === undefined) return 1;
  const age =
    (clock.yearIndex - intercrop.plantedYearIndex) * 365 +
    clock.day -
    intercrop.plantedDay;
  const competition = age <= 60 ? profile.competitionFactor : 1;
  return Math.round(competition * 1000) / 1000;
}

/** Agent-visible alerts for unterminated companion crops needing grazing. */
export function intercropAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  return state.fields
    .filter(
      (field) =>
        field.intercrop !== undefined &&
        field.intercrop.terminatedYearIndex === undefined,
    )
    .map((field) => ({
      id: `intercrop:${field.id}`,
      kind: 'event' as const,
      message: `Companion crop ${field.intercrop?.companionId} on ${field.id} still standing`,
      severity: 'low' as const,
    }));
}
