/**
 * Companion cropping and cover-crop grazing: a field-level optional seam
 * records a companion crop and bounded grazing bouts. Grazing turns standing
 * forage into herd feed and manure nutrients; termination banks the cover's
 * nitrogen credit. Fields without the seam are untouched.
 */

import seedCatalog from '../catalog/data/products/seed.json' with {
  type: 'json',
};
import { acresToHectares } from '../core/units.ts';
import { fishPondForField } from './animal-enterprises.ts';
import type { SimClock } from './clock.ts';
import {
  COVER_MIX_NITROGEN_CREDIT_LB_AC,
  postCoverMixServiceCredit,
} from './cover-mix-credit.ts';
import { droughtActiveForState } from './events.ts';
import { withFieldHistoryOncePerCropYear } from './field-history.ts';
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
import { DAILY_FEED_KG_PER_HEAD } from './livestock-constants.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from './livestock-reserves.ts';
import { COVER_MIX_FULL_BIOMASS_KG_HA } from './phenology.ts';
import { applyNutrients, coverCropNitrogenCredit } from './soil.ts';
import type { CoverGrazingRecord, FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';
import { dailyWeather, weatherForStateRead } from './weather.ts';

// @lat: [[crops#Crops and soil#Intercropping and polyculture]]
declare module './state/field-state.ts' {
  interface CoverGrazingRecord {
    readonly residualCm?: number;
    readonly parasiteLoad?: number;
    readonly forageCeilingKgHa?: number;
    readonly overgrazed?: boolean;
    readonly restDays?: number;
  }
}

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
  // lb/ac), the only `interseed_allowed` crop: seedable via `plant_intercrop`
  // with its own catalog-derived N and biomass. Seed cost is provisional.
  cover_mix: {
    label: 'Cover crop mix (crimson clover / rye / radish)',
    // Mirrors `cover_mix.json#seed_cost_cents_ac`: 93 lb/ac blend at the
    // published 95 ¢/lb `seed-cover_mix` SKU, so the companion seam and the
    // `plant_field` seam price the same seed.
    seedCostCentsPerAcre: 8_835,
    competitionFactor: 0.6,
    nitrogenCreditKgHa: 43,
    forageKgHa: COVER_MIX_FULL_BIOMASS_KG_HA,
  },
} as const;

/** One companion crop id. */
export type IntercropId = keyof typeof INTERCROP_PROFILES;

/** Minimal catalog shape needed to price a companion seed product. */
export interface CompanionSeedPriceCatalog {
  readonly products: readonly {
    readonly id: string;
    readonly base_price: {
      readonly amount_cents: number;
      readonly unit: string;
    };
  }[];
}

/** Catalog product id for one companion seed id. */
export function companionSeedProductId(companionId: IntercropId): string {
  return `seed-${companionId}`;
}

/** Acre price from the catalog when published, else the provisional profile. */
export function companionSeedCostCentsPerAcre(
  companionId: IntercropId,
  catalog?: CompanionSeedPriceCatalog,
): number {
  const rows = catalog?.products ?? seedCatalog.products;
  const row = rows.find(
    (product) =>
      product.id === companionSeedProductId(companionId) &&
      product.base_price.unit === 'acre',
  );
  return (
    row?.base_price.amount_cents ??
    INTERCROP_PROFILES[companionId].seedCostCentsPerAcre
  );
}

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
        readonly nitrogenKgHa?: number;
        readonly residueKgHa?: number;
        readonly biomassKgHa?: number;
        readonly nitrateNitrogenKgHa?: number;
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
  fieldId?: string,
): FarmState {
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    memo,
    [
      { accountId, direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
    undefined,
    fieldId,
  );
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
  catalog?: CompanionSeedPriceCatalog,
): IntercropResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (fishPondForField(state, fieldId) !== undefined) {
    return { ok: false, code: 'FIELD_UNAVAILABLE' };
  }
  // A field carrying a perennial block is being managed as an orchard; a
  // companion crop cannot co-occupy it.
  if (field.perennialBlock !== undefined) {
    return {
      ok: false,
      code: 'FIELD_OCCUPIED',
      enablingTool: 'remove_perennial_block',
    };
  }
  // The companion seam is field work too: a companion cannot be interseeded
  // into an untrafficable field any more than a sole crop can.
  if (field.trafficable === false) {
    return {
      ok: false,
      code: 'FIELD_NOT_TRAFFICABLE',
      enablingTool: 'get_field_status',
    };
  }
  const profile = INTERCROP_PROFILES[companionId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (
    field.intercrop?.terminatedYearIndex === undefined &&
    field.intercrop !== undefined
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const seedCostCentsPerAcre = companionSeedCostCentsPerAcre(
    companionId,
    catalog,
  );
  const costCents = Math.max(1, Math.round(field.acres * seedCostCentsPerAcre));
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const fields = [...state.fields];
  const hasCoverStand = field.cropStand?.cropId === 'cover_mix';
  // A companion starts as seed, not standing forage: the agronomy tick ramps
  // its biomass from the field's own thermal time so early termination banks
  // little nitrogen and the service credit keys off real growth.
  const plantedForageKgHa = hasCoverStand ? (field.forageKgHa ?? 0) : 0;
  // Drop any persisted paddock ceiling from a previous companion so a
  // rye→clover replant grazes to the new profile ceiling, not the old one.
  const { coverGrazingPaddock: _stalePaddock, ...fieldWithoutPaddock } = field;
  void _stalePaddock;
  fields[index] = {
    ...fieldWithoutPaddock,
    intercrop: {
      companionId,
      plantedYearIndex: clock.yearIndex,
      plantedDay: clock.day,
      grazing: [],
    },
    forageKgHa: Math.round(plantedForageKgHa * 100) / 100,
  };
  const paid = pay(
    state,
    clock,
    costCents,
    `Companion crop: ${profile.label}`,
    'seed',
    field.id,
  );
  return {
    ok: true,
    state: { ...paid, fields },
    data: { fieldId, costCents },
  };
}

/**
 * Regime/year-aware weather for one crop-year day, matching the observation
 * and tick settlement path. Falls back to the base draw if climate state is
 * unavailable.
 */
function companionDayWeather(
  state: FarmState,
  yearIndex: number,
  day: number,
  seed: string,
) {
  return (
    weatherForStateRead({
      seed,
      climate: state.climate,
      yearIndex,
      day,
      ...(state.events === undefined ? {} : { events: state.events }),
    }) ?? dailyWeather(seed, day, 'normal', yearIndex)
  );
}

/**
 * Builds the rotational-grazing paddock view of a companion field, growing
 * resting forage day-by-day from the same weather/soil inputs the field uses.
 *
 * Growth is only applied to a companion seam; a whole-field cover_mix stand
 * grows from GDD in agronomy and must not be double-counted here.
 */
function coverPaddockFor(
  field: FieldState,
  state: FarmState,
  clock: SimClock,
  seed: string,
): PaddockState {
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
  const companionOwnsGrowth =
    field.intercrop !== undefined &&
    field.intercrop.terminatedYearIndex === undefined;
  if (last !== undefined && companionOwnsGrowth) {
    const elapsed =
      (clock.yearIndex - last.yearIndex) * 365 + clock.day - last.day;
    if (elapsed > 0) {
      const nitrogenKgHa =
        field.soil.nitrateNitrogenKgHa + field.soil.ammoniumNitrogenKgHa;
      const drought = droughtActiveForState(state, clock);
      const startOrdinal = last.yearIndex * 365 + last.day;
      for (let offset = 1; offset <= elapsed; offset += 1) {
        const ordinal = startOrdinal + offset;
        const dayYearIndex = Math.floor((ordinal - 1) / 365);
        const cropYearDay = ((ordinal - 1) % 365) + 1;
        const weather = companionDayWeather(
          state,
          dayYearIndex,
          cropYearDay,
          seed,
        );
        paddock = restPaddockGrowth(paddock, {
          days: 1,
          cropYearDay,
          rainMm: weather.precipMm,
          nitrogenKgHa,
          drought,
        }).paddock;
      }
    }
  }
  return paddock;
}

/** Bounded standing-forage read for a companion, including rest regrowth. */
export function companionStandingForageKgHa(
  field: FieldState,
  state: FarmState,
  clock: SimClock,
  seed = 'farmbench',
): number {
  if (
    field.intercrop === undefined ||
    field.intercrop.terminatedYearIndex !== undefined
  ) {
    return field.forageKgHa ?? 0;
  }
  return (
    Math.round(coverPaddockFor(field, state, clock, seed).forageKgHa * 100) /
    100
  );
}

/** Published per-companion N credit, composed from standing biomass. */
export function companionNitrogenCreditFor(
  companionId: IntercropId,
  biomassKgHa: number,
): number {
  const profile = INTERCROP_PROFILES[companionId];
  if (profile === undefined) return 0;
  const biomassCredit = coverCropNitrogenCredit(Math.max(0, biomassKgHa));
  return Math.min(profile.nitrogenCreditKgHa, biomassCredit);
}

/**
 * Persisted companion-termination window for the corn N recommendation path:
 * a quick-terminated cereal rye companion carries the immobilization penalty.
 */
export function intercropNitrogenRecommendationInput(
  field: FieldState,
  clock: SimClock,
): {
  readonly coverCropId?: string;
  readonly coverTerminationDaysBeforePlanting?: number;
} {
  if (
    field.lastIntercropTerminationYearIndex === undefined ||
    field.lastIntercropTerminationDay === undefined ||
    field.lastIntercropTerminationCompanionId === undefined
  ) {
    return {};
  }
  const days =
    (clock.yearIndex - field.lastIntercropTerminationYearIndex) * 365 +
    clock.day -
    field.lastIntercropTerminationDay;
  if (days < 0) return {};
  return {
    coverCropId: field.lastIntercropTerminationCompanionId,
    coverTerminationDaysBeforePlanting: days,
  };
}

/** Bounded companion projection shared by status/observation reads. */
export interface IntercropSummary {
  readonly companionId: string;
  readonly plantedYearIndex: number;
  readonly plantedDay: number;
  readonly ageDays: number;
  readonly forageKgHa: number;
  readonly restDays: number | null;
  readonly parasiteLoad: number;
  readonly nitrogenCreditKgHa: number;
  readonly terminationEligible: boolean;
  readonly qualityFactor: number;
}

/** Projects one companion field for status and observation reads. */
export function intercropSummaryFor(
  field: FieldState,
  state: FarmState,
  clock: SimClock,
  seed = 'farmbench',
): IntercropSummary | undefined {
  const intercrop = field.intercrop;
  if (intercrop === undefined) return undefined;
  const profile = INTERCROP_PROFILES[intercrop.companionId as IntercropId];
  const ageDays =
    (clock.yearIndex - intercrop.plantedYearIndex) * 365 +
    clock.day -
    intercrop.plantedDay;
  const lastGrazing = intercrop.grazing.at(-1);
  const restDays =
    lastGrazing === undefined
      ? null
      : (clock.yearIndex - lastGrazing.yearIndex) * 365 +
        clock.day -
        lastGrazing.day;
  return {
    companionId: intercrop.companionId,
    plantedYearIndex: intercrop.plantedYearIndex,
    plantedDay: intercrop.plantedDay,
    ageDays,
    forageKgHa: companionStandingForageKgHa(field, state, clock, seed),
    restDays,
    parasiteLoad: field.coverGrazingPaddock?.parasiteLoad ?? 0,
    nitrogenCreditKgHa: companionNitrogenCreditFor(
      intercrop.companionId as IntercropId,
      companionStandingForageKgHa(field, state, clock, seed),
    ),
    terminationEligible: coverTerminationReady(field, clock),
    qualityFactor: intercropFactor(field, clock),
  };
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
  const paddock = coverPaddockFor(field, state, clock, seed);
  const todayWeather = companionDayWeather(
    state,
    clock.yearIndex,
    clock.day,
    seed,
  );
  const rotation = checkRotation(paddock, {
    tMinC: todayWeather.tMinC,
  });
  if (!rotation.ok) return { ok: false, code: rotation.code };
  // Standing biomass includes rest regrowth computed above; the same value is
  // persisted on a successful graze.
  const available = paddock.forageKgHa;
  if (available <= MIN_COVER_FORAGE_KG_HA) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      enablingTool: 'get_intercrop_status',
      reason: `standing biomass below the ${MIN_COVER_FORAGE_KG_HA} kg/ha graze floor; early graze banks no N credit`,
    };
  }
  const areaHa = acresToHectares(field.acres);
  const availableTotalKg =
    (available - MIN_COVER_FORAGE_KG_HA) * Math.max(0, areaHa);
  const demandKg = FORAGE_KG_PER_HEAD_DAY * herd.head * days;
  const removedTotalKg = Math.min(demandKg, availableTotalKg);
  if (removedTotalKg <= 0) return { ok: false, code: 'PRECONDITION_FAILED' };
  if (grazing.length >= MAX_GRAZING_RECORDS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(1, Math.round(removedTotalKg * 0.4));
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const consumedKgHa = removedTotalKg / Math.max(1e-9, areaHa);
  const auPerHead = auPerHeadForSpecies(herd.speciesId);
  const graze = grazePaddock(paddock, {
    head: herd.head,
    auPerHead,
    dailyForageKgPerAu: removedTotalKg / (herd.head * auPerHead * days),
    days,
  });
  // Feed reserve cannot exceed what the herd eats over the bout: standing
  // forage above that is trampled, not banked feed.
  const dailyFeedKgPerHead =
    DAILY_FEED_KG_PER_HEAD[herd.speciesId] ?? FORAGE_KG_PER_HEAD_DAY;
  const intakeCapKg = dailyFeedKgPerHead * herd.head * days;
  const ingestedKg = Math.min(removedTotalKg, intakeCapKg);
  const intakeFraction =
    intakeCapKg > 0 ? Math.min(1, ingestedKg / intakeCapKg) : 0;
  const manureTotalKg =
    MANURE_KG_PER_HEAD_DAY * herd.head * days * intakeFraction;
  const manureKgHa = areaHa > 0 ? manureTotalKg / areaHa : 0;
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
  const feedValueCents = Math.round(
    ingestedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
  );
  const livestock = [...state.livestock];
  livestock[herdIndex] = {
    ...herd,
    feedReserveKg:
      Math.round(((herd.feedReserveKg ?? 0) + ingestedKg) * 100) / 100,
    feedReserveValueCents: Math.round(
      (herd.feedReserveValueCents ?? 0) + feedValueCents,
    ),
    manureKg: Math.round(((herd.manureKg ?? 0) + manureTotalKg) * 100) / 100,
  };
  const paid = pay(
    state,
    clock,
    costCents,
    `Cover grazing: ${fieldId}`,
    'labor',
    fieldId,
  );
  return {
    ok: true,
    state: { ...paid, fields, livestock },
    data: {
      fieldId,
      costCents,
      forageConsumedKgHa: record.forageConsumedKgHa,
      feedValueCents,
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
  if (field.intercropTerminatedYearIndex === clock.yearIndex) {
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
  // One credit authority: N in the standing companion biomass, capped at the
  // published per-species credit. Grazing the stand down lowers the bank.
  const nitrogenKgHa = companionNitrogenCreditFor(
    intercrop.companionId as IntercropId,
    biomassKgHa,
  );
  const nextSoil =
    nitrogenKgHa > 0
      ? applyNutrients(field.soil, { nitrogenKgHa })
      : field.soil;
  const residueKgHa = Math.round((field.residueKgHa ?? 0) + biomassKgHa * 0.6);
  const hasCoverStand = field.cropStand?.cropId === 'cover_mix';
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    soil: nextSoil,
    residueKgHa,
    ...(hasCoverStand ? {} : { forageKgHa: 0 }),
    intercrop: {
      ...intercrop,
      terminatedYearIndex: clock.yearIndex,
      terminatedDay: clock.day,
    },
    intercropTerminatedYearIndex: clock.yearIndex,
    lastIntercropTerminationYearIndex: clock.yearIndex,
    lastIntercropTerminationDay: clock.day,
    lastIntercropTerminationCompanionId: intercrop.companionId,
  };
  let next: FarmState = { ...state, fields };
  // The catalog `cover_mix` companion feeds the same rotation history and
  // biomass-gated soil-service credit as a whole-field stand, so the companion
  // seam is no longer a dead end after termination.
  if (intercrop.companionId === 'cover_mix') {
    const biomassFraction =
      COVER_MIX_FULL_BIOMASS_KG_HA > 0
        ? Math.max(0, Math.min(1, biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA))
        : 0;
    const updatedField = next.fields[index];
    if (updatedField !== undefined) {
      next.fields[index] = withFieldHistoryOncePerCropYear(
        updatedField,
        'cover_mix',
        clock.yearIndex,
        undefined,
        Math.round(COVER_MIX_NITROGEN_CREDIT_LB_AC * biomassFraction),
      );
    }
    next = postCoverMixServiceCredit(next, index, clock, biomassFraction);
  }
  return {
    ok: true,
    state: next,
    data: {
      fieldId,
      costCents: 0,
      nitrogenKgHa,
      residueKgHa,
      biomassKgHa,
      nitrateNitrogenKgHa: nextSoil.nitrateNitrogenKgHa,
    },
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
  if (field.intercropTerminatedYearIndex === clock.yearIndex) return false;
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
  // A companion only competes while a cash crop is in its early stages.
  const stage = field.cropStand?.stage;
  if (stage !== 'planted' && stage !== 'emergence' && stage !== 'vegetative') {
    return 1;
  }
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
  const hasRuminantHerd = state.livestock.some((herd) =>
    RUMINANT_SPECIES.has(herd.speciesId),
  );
  for (const field of state.fields) {
    const intercrop = field.intercrop;
    const activeIntercrop =
      intercrop !== undefined && intercrop.terminatedYearIndex === undefined
        ? intercrop
        : undefined;
    const coverStand =
      field.cropStand?.cropId === 'cover_mix' ? field.cropStand : undefined;
    if (activeIntercrop === undefined && coverStand === undefined) {
      // Eligible cash-crop field with no companion: advertise the tool while
      // the cash crop is early enough to interseed.
      const cashCropStage = field.cropStand?.stage;
      const interseedable =
        cashCropStage === 'planted' ||
        cashCropStage === 'emergence' ||
        cashCropStage === 'vegetative';
      const terminatedThisYear =
        field.intercropTerminatedYearIndex === state.clock.yearIndex;
      if (
        field.cropStand !== undefined &&
        field.cropStand.cropId !== 'cover_mix' &&
        interseedable &&
        !terminatedThisYear &&
        fishPondForField(state, field.id) === undefined
      ) {
        alerts.push({
          id: `intercrop:plant_ready:${field.id}`,
          kind: 'event' as const,
          message: `${field.id} has no companion crop; plant_intercrop can interseed clover, vetch or cereal rye`,
          severity: 'low' as const,
          enablingTool: 'plant_intercrop',
        });
      }
      continue;
    }
    alerts.push({
      id: `intercrop:${field.id}`,
      kind: 'event' as const,
      message: `Companion crop ${activeIntercrop?.companionId ?? 'cover_mix'} on ${field.id} still standing`,
      severity: 'low' as const,
      enablingTool:
        activeIntercrop !== undefined
          ? 'terminate_intercrop'
          : 'terminate_crop',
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
    } else if (!hasRuminantHerd) {
      if (state.livestock.length === 0) {
        alerts.push({
          id: `intercrop:no_herd:${field.id}`,
          kind: 'event' as const,
          message: `${field.id} has grazeable cover but no herd; acquire stock with buy_livestock before graze_cover_crop`,
          severity: 'medium' as const,
          enablingTool: 'buy_livestock',
        });
      }
    } else {
      alerts.push({
        id: `intercrop:graze_ready:${field.id}`,
        kind: 'event' as const,
        message: `${field.id} has grazeable cover and a ruminant herd; graze_cover_crop is available`,
        severity: 'low' as const,
        enablingTool: 'graze_cover_crop',
      });
    }
  }
  return alerts;
}
