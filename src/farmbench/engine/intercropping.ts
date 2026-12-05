/**
 * Companion cropping and cover-crop grazing.
 *
 * A field-level optional seam records a companion crop and bounded grazing
 * bouts. Grazing turns standing forage into herd feed and manure nutrients;
 * termination banks the cover's nitrogen credit. Fields without the seam are
 * untouched.
 */

import { acresToHectares } from '../core/units.ts';
import { fishPondForField } from './animal-enterprises.ts';
import type { SimClock } from './clock.ts';
import {
  checkRotation,
  grazePaddock,
  PADDOCK_REST_DAYS_REQUIRED,
  type PaddockState,
  RESIDUAL_AFTER_GRAZE_CM,
  restPaddockGrowth,
} from './grazing.ts';
import { auPerHeadForSpecies } from './housing-grazing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from './livestock-reserves.ts';
import { COVER_MIX_FULL_BIOMASS_KG_HA } from './phenology.ts';
import { applyNutrients } from './soil.ts';
import type { CoverGrazingRecord, FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';
import { dailyWeather } from './weather.ts';

declare module './state/field-state.ts' {
  interface CoverGrazingRecord {
    readonly residualCm?: number;
    readonly parasiteLoad?: number;
    readonly forageCeilingKgHa?: number;
    readonly overgrazed?: boolean;
    readonly restDays?: number;
  }
}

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
  oats_nurse: {
    label: 'Oats nurse crop',
    seedCostCentsPerAcre: 2_200,
    competitionFactor: 0.9,
    nitrogenCreditKgHa: 20,
    forageKgHa: 1_800,
  },
  // Interseed seam for the catalog `cover_mix` (rye 70 / clover 16 / radish 7
  // lb/ac). Purpose: makes the only `interseed_allowed` crop seedable through
  // `plant_intercrop` with its own catalog-derived N and biomass rather than
  // a sole-crop drill. Owner: engine/intercropping. Sync: nitrogen/biomass and
  // stand fraction mirror cover_mix.json; seed cost is provisional estimate/low
  // pending a sourced seed-lot price (M2-14/M2-20).
  cover_mix: {
    label: 'Cover crop mix (crimson clover / rye / radish)',
    seedCostCentsPerAcre: 4_600,
    competitionFactor: 0.6,
    nitrogenCreditKgHa: 43,
    forageKgHa: COVER_MIX_FULL_BIOMASS_KG_HA,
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

/** Minimum standing cover forage left after a graze, in kg/ha. Sync: 8 cm residual × 100 (grazing.RESIDUAL_MIN_CM); literal avoids a top-level cycle. */
export const MIN_COVER_FORAGE_KG_HA = 800;

/** Species that can graze standing cover. */
export const RUMINANT_SPECIES: ReadonlySet<string> = new Set([
  'beef_cow_calf',
  'dairy_cow',
  'feedlot',
  'sheep',
]);

/** True when a string names a published companion crop. */
export function isIntercropId(value: string): value is IntercropId {
  return Object.hasOwn(INTERCROP_PROFILES, value);
}

/** Result of an intercropping action. */
export type IntercropResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly fieldId: string;
        readonly costCents: number;
        readonly forageConsumedKgHa?: number;
        readonly feedValueCents?: number;
        readonly overgrazed?: boolean;
        readonly parasiteLoad?: number | undefined;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      /** Registered tool that resolves the refusal, when one exists. */
      readonly enablingTool?: string;
      readonly reason?: string;
    };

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
  if (fishPondForField(state, fieldId) !== undefined) {
    return { ok: false, code: 'FIELD_UNAVAILABLE' };
  }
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

/** Builds the rotational-grazing paddock view of a companion field. */
function coverPaddockFor(field: FieldState, clock: SimClock): PaddockState {
  const forageKgHa = field.forageKgHa ?? 0;
  const profile =
    INTERCROP_PROFILES[field.intercrop?.companionId as IntercropId];
  const ceilingMax =
    field.coverGrazingPaddock?.forageCeilingMaxKgHa ??
    Math.max(1, profile?.forageKgHa ?? forageKgHa);
  let paddock: PaddockState = {
    id: `COVER-${field.id}`,
    acres: field.acres,
    forageKgHa,
    forageCeilingMaxKgHa: ceilingMax,
    forageCeilingKgHa:
      field.coverGrazingPaddock?.forageCeilingKgHa ?? ceilingMax,
    restDays: field.coverGrazingPaddock?.restDays ?? PADDOCK_REST_DAYS_REQUIRED,
    residualCm:
      field.coverGrazingPaddock?.residualCm ?? RESIDUAL_AFTER_GRAZE_CM,
    parasiteLoad: field.coverGrazingPaddock?.parasiteLoad ?? 0,
    fenceOk: field.coverGrazingPaddock?.fenceOk ?? true,
    waterHeated: field.coverGrazingPaddock?.waterHeated ?? false,
  };
  const last =
    field.intercrop?.grazing.at(-1) ?? field.coverGrazingHistory?.at(-1);
  if (last !== undefined) {
    const elapsed =
      (clock.yearIndex - last.yearIndex) * 365 + clock.day - last.day;
    if (elapsed > 0) {
      paddock = restPaddockGrowth(paddock, {
        days: elapsed,
        cropYearDay: clock.day,
        rainMm: 0,
        nitrogenKgHa: 0,
      }).paddock;
    }
  }
  return paddock;
}

/** Grazes standing cover forage into a herd's feed reserve. */
export function grazeCoverCrop(
  state: FarmState,
  fieldId: string,
  herdId: string,
  days: number,
  clock: SimClock,
  seed = 'farmbench',
): IntercropResult {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const intercrop = field.intercrop;
  const coverStand =
    field.cropStand?.cropId === 'cover_mix' ? field.cropStand : undefined;
  // A whole-field cover_mix stand is a valid grazing source even without a
  // companion intercrop seam; its standing biomass is the shared forage truth.
  if (
    (intercrop === undefined || intercrop.terminatedYearIndex !== undefined) &&
    coverStand === undefined
  ) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      enablingTool: 'plant_intercrop',
      reason: 'no standing cover or companion crop to graze; no N credit',
    };
  }
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const grazing = intercrop?.grazing ?? field.coverGrazingHistory ?? [];
  const last = grazing.at(-1);
  if (last !== undefined) {
    const since =
      (clock.yearIndex - last.yearIndex) * 365 + clock.day - last.day;
    if (since < PADDOCK_REST_DAYS_REQUIRED) {
      return {
        ok: false,
        code: 'PRECONDITION_FAILED',
        enablingTool: 'get_intercrop_status',
        reason: `paddock rest interval not met (${since}/${PADDOCK_REST_DAYS_REQUIRED} days)`,
      };
    }
  }
  const herdIndex = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[herdIndex];
  if (herd === undefined)
    return {
      ok: false,
      code: 'UNKNOWN_HERD',
      enablingTool: 'buy_livestock',
      reason: 'grazing needs a herd; no N credit without one',
    };
  if (!Number.isSafeInteger(herd.head) || herd.head < 1) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      enablingTool: 'buy_livestock',
      reason: 'herd has no head to graze; no N credit',
    };
  }
  if (!RUMINANT_SPECIES.has(herd.speciesId)) {
    return { ok: false, code: 'UNSUPPORTED_SPECIES' };
  }
  const paddock = coverPaddockFor(field, clock);
  const rotation = checkRotation(paddock, {
    tMinC: dailyWeather(seed, clock.day).tMinC,
  });
  if (!rotation.ok) return { ok: false, code: rotation.code };
  const available = field.forageKgHa ?? 0;
  if (available <= MIN_COVER_FORAGE_KG_HA) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      enablingTool: 'get_intercrop_status',
      reason: `standing biomass below the ${MIN_COVER_FORAGE_KG_HA} kg/ha graze floor; early graze banks no N credit`,
    };
  }
  const consumedKgHa = Math.min(
    available - MIN_COVER_FORAGE_KG_HA,
    FORAGE_KG_PER_HEAD_DAY * herd.head * days,
  );
  if (consumedKgHa <= 0) return { ok: false, code: 'PRECONDITION_FAILED' };
  if (grazing.length >= MAX_GRAZING_RECORDS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(1, Math.round(consumedKgHa * 0.4));
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const areaHa = acresToHectares(field.acres);
  const auPerHead = auPerHeadForSpecies(herd.speciesId);
  const graze = grazePaddock(paddock, {
    head: herd.head,
    auPerHead,
    dailyForageKgPerAu:
      Math.round(
        (consumedKgHa * areaHa * 100) / (herd.head * auPerHead * days),
      ) / 100,
    days,
  });
  const requestedForageKgHa = FORAGE_KG_PER_HEAD_DAY * herd.head * days;
  const forageIntakeFraction = Math.min(
    1,
    consumedKgHa / requestedForageKgHa,
  );
  const manureKgHa =
    MANURE_KG_PER_HEAD_DAY * herd.head * days * forageIntakeFraction;
  const record: CoverGrazingRecord = {
    id: `GRAZE-${fieldId}-${clock.yearIndex}-${clock.day}-${grazing.length + 1}`,
    herdId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    forageConsumedKgHa: Math.round(consumedKgHa),
    manureKgHa: Math.round(manureKgHa),
    residualCm: Math.round(graze.paddock.residualCm * 100) / 100,
    parasiteLoad: Math.round(graze.paddock.parasiteLoad * 1000) / 1000,
    forageCeilingKgHa: Math.round(graze.paddock.forageCeilingKgHa * 100) / 100,
    overgrazed: graze.overgrazed,
    restDays: 0,
  };
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    soil: applyNutrients(field.soil, {
      nitrogenKgHa: Math.round(manureKgHa * 0.02 * 100) / 100,
    }),
    forageKgHa: Math.round(graze.paddock.forageKgHa * 100) / 100,
    coverGrazingPaddock: graze.paddock,
    ...(intercrop === undefined
      ? { coverGrazingHistory: [...grazing, record] }
      : {
          intercrop: {
            ...intercrop,
            grazing: [...intercrop.grazing, record],
          },
        }),
  } as FieldState;
  const addedFeedKg = consumedKgHa * areaHa;
  const livestock = [...state.livestock];
  livestock[herdIndex] = {
    ...herd,
    feedReserveKg:
      Math.round(((herd.feedReserveKg ?? 0) + addedFeedKg) * 100) / 100,
    feedReserveValueCents: Math.round(
      (herd.feedReserveValueCents ?? 0) +
        addedFeedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
    ),
    manureKg:
      Math.round(((herd.manureKg ?? 0) + manureKgHa * areaHa) * 100) / 100,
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
    data: {
      fieldId,
      costCents,
      forageConsumedKgHa: record.forageConsumedKgHa,
      feedValueCents: Math.round(addedFeedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG),
      overgrazed: graze.overgrazed,
      parasiteLoad: record.parasiteLoad,
    },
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

/** True when a standing companion is old enough to terminate. */
export function coverTerminationReady(
  field: FieldState,
  clock: SimClock,
): boolean {
  const intercrop = field.intercrop;
  if (intercrop === undefined || intercrop.terminatedYearIndex !== undefined) {
    return false;
  }
  const age =
    (clock.yearIndex - intercrop.plantedYearIndex) * 365 +
    clock.day -
    intercrop.plantedDay;
  return age >= INTERCROP_MIN_TERMINATION_AGE_DAYS;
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
  readonly enablingTool?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool?: string;
  }[] = [];
  for (const field of state.fields) {
    const intercrop = field.intercrop;
    const coverStand =
      field.cropStand?.cropId === 'cover_mix' ? field.cropStand : undefined;
    if (
      (intercrop === undefined ||
        intercrop.terminatedYearIndex !== undefined) &&
      coverStand === undefined
    ) {
      continue;
    }
    alerts.push({
      id: `intercrop:${field.id}`,
      kind: 'event' as const,
      message: `Companion crop ${field.intercrop?.companionId ?? 'cover_mix'} on ${field.id} still standing`,
      severity: 'low' as const,
      enablingTool: 'terminate_intercrop',
    });
    // Graze precondition: standing biomass below the floor or no herd means
    // an early/herdless graze is refused with no N credit, so say so upfront.
    if ((field.forageKgHa ?? 0) <= MIN_COVER_FORAGE_KG_HA) {
      alerts.push({
        id: `intercrop:graze_floor:${field.id}`,
        kind: 'event' as const,
        message: `${field.id} cover is below the ${MIN_COVER_FORAGE_KG_HA} kg/ha graze floor; wait for regrowth before graze_cover_crop`,
        severity: 'medium' as const,
        enablingTool: 'get_intercrop_status',
      });
    } else if (state.livestock.length === 0) {
      alerts.push({
        id: `intercrop:no_herd:${field.id}`,
        kind: 'event' as const,
        message: `${field.id} has grazeable cover but no herd; acquire stock with buy_livestock before graze_cover_crop`,
        severity: 'medium' as const,
        enablingTool: 'buy_livestock',
      });
    }
  }
  return alerts;
}
