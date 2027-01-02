/**
 * Managed orchard and vineyard blocks.
 *
 * Blocks are optional field records with code-level profiles: orchard crop ids
 * are not in the annual crop catalog, so blocks never enter catalog-validated
 * planting paths. Fields without a block return a neutral quality factor.
 */
import { findSource, SOURCE_REGISTER } from '../catalog/source-register.ts';
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { fishPondForField } from './animal-enterprises.ts';
import {
  forageWeatherFactor,
  HIVE_POPULATION_REFERENCE,
  pollinationFactor,
  pollinationSensitivity,
} from './bees.ts';
import { nightChillHoursForSoilTemp } from './chill-photoperiod.ts';
import type { SimClock } from './clock.ts';
import { clockAtTick } from './clock.ts';
import {
  beeHazardYieldFactor,
  perennialBlockHealthFactor,
  ROTATION_PATHOGEN_HOST_GROUPS,
  rotationPathogenPressure,
} from './crop-quality.ts';
import { worstGrade } from './grade-discounts.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { lienSaleGuard } from './lender.ts';
import { bushelOnlyLotBlock } from './market-sale-paths.ts';
import { PERENNIAL_BLOOM_WINDOWS } from './pollination-crops.ts';
import { isInsecticideProduct } from './spray-product-mode.ts';
import { pollinatorNoticeActive } from './sprayer-hygiene.ts';
import type {
  FieldHistoryEntry,
  FieldState,
  PerennialBlockState,
} from './state/field-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';
import { structureCarriedNavCents } from './structure-nav-basis.ts';
import { FROST_HARDINESS_PROVISIONAL_CROP_IDS } from './water-rights.ts';
import {
  fieldWeatherProfileForField,
  frostHardinessForRunDay,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';

declare module './state/field-state.ts' {
  interface PerennialYieldRecord {
    /** Advisory caller observations never enter the biennial yield factor. */
    readonly advisory?: boolean;
    /**
     * Explicit unharvested-year marker. Excluded from the biennial mean and
     * slot exactly like an advisory observation, so a skipped harvest leaves
     * history instead of a phantom penalty.
     */
    readonly skipped?: boolean;
  }
  interface PerennialBlockState {
    /**
     * Persisted frost/winter injury 0..100. Written by
     * `recordBlockWinterInjury` with no ledger move, consumed by
     * `perennialBlockFactor`, cleared by the paid `pruneBlock` recovery pass.
     */
    readonly frostInjuryPct?: number;
    /** Crop year the injury stamp was written. */
    readonly lastFrostInjuryYearIndex?: number;
    /**
     * Persisted stand disease pressure 0..100. Drags `perennialBlockFactor`
     * through the published health factor; a clean block has no stamp and is
     * exactly neutral. Removal + replant is the priced exit.
     */
    readonly diseasePressurePct?: number;
    /** Crop year the disease stamp was written. */
    readonly lastDiseaseYearIndex?: number;
    /**
     * Start year of the dormant season of the last paid prune. A wrap-around
     * dormancy window spans New Year, so the calendar year of the prune is not
     * a season identity: a prune on day 355 and one on day 10 belong to the
     * same season. Persisted so the once-per-season guard survives a year
     * boundary.
     */
    readonly lastPruneSeasonStartYear?: number;
    /**
     * Planted block area in acres. A block may occupy part of a field so the
     * establishment cost scales with the agent's available capital; absent on
     * legacy records and then the whole field is planted.
     */
    readonly acres?: number;
    /** Chilling hours accumulated in the current dormant season. */
    readonly chillHoursAccumulated?: number;
    /** Start year of the dormant season the chill hours belong to. */
    readonly chillSeasonStartYear?: number;
  }
  interface FieldHistoryEntry {
    /**
     * Orchard-block inoculum carried into the next stand, consumed by
     * `orchardReplantSuccessorPressure` at establishment.
     */
    readonly diseasePressurePct?: number;
  }
  interface FieldState {
    /**
     * Crop year of the last perennial harvest on this field. Persisted
     * independently of the block instance so removing and re-establishing a
     * block cannot reset the once-per-year harvest guard.
     */
    readonly lastPerennialHarvestYearIndex?: number;
    /**
     * Crop year of the last perennial block removal. Persisted so a block
     * cannot be re-established on the same field in the year it was removed.
     */
    readonly lastPerennialRemovalYearIndex?: number;
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    /** Provisional first-year yield/price basis, never a calibrated quote. */
    readonly provisional?: boolean;
    /** Provisional-register constant behind the lot's estimate. */
    readonly provisionalConstantId?: string;
    readonly provisionalHaircutPct?: number;
    readonly provisionalUnhaircutValueCents?: number;
  }
}

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Block profiles and paid care]]
/**
 * Scored run horizon in crop years. Derived from the same 365-day calendar the
 * payback alert has always used, so the bearing gate and the horizon cannot
 * drift apart.
 */
export const PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365);

/** Scored horizon in crop years for one run, from the run config (default one year). */
export function perennialRunHorizonYears(state: FarmState): number {
  const days = state.runConfig?.runHorizonDays ?? DAYS_PER_CROP_YEAR;
  return Math.max(1, Math.ceil(days / DAYS_PER_CROP_YEAR));
}

/**
 * True when the block's first bearing crop year falls inside the run horizon.
 * Purpose: remaining-years comparison under-counts by one (`yearsToBearing=1`
 * is still outside a 365-day run); compare absolute bearing years instead.
 */
export function perennialBearsWithinHorizon(
  block: Pick<PerennialBlockState, 'establishedYearIndex'>,
  profile: { readonly bearingAgeYears: number },
  horizonYears: number,
  currentYearIndex = 0,
): boolean {
  const bearingYearIndex =
    block.establishedYearIndex + profile.bearingAgeYears - 1;
  return bearingYearIndex <= currentYearIndex + horizonYears - 1;
}

/** Published perennial profiles with provisional management bands. */
export const PERENNIAL_PROFILES = {
  apple: {
    label: 'Apple orchard',
    chillHours: 900,
    dormantStartDay: 350,
    dormantEndDay: 70,
    bloomStartDay: PERENNIAL_BLOOM_WINDOWS.apple.startDay,
    bloomEndDay: PERENNIAL_BLOOM_WINDOWS.apple.endDay,
    thinStartDay: 100,
    thinEndDay: 160,
    bearingAgeYears: 4,
    biennialStrength: 0.18,
    targetCropLoadPct: 65,
    establishmentCostCentsPerAcre: 1_800_000,
    pruneCostCentsPerAcre: 24_000,
    thinCostCentsPerAcre: 32_000,
    yieldLbPerAcreAtBearing: 20_000,
    priceCentsPerLb: 45,
  },
  grape: {
    label: 'Vineyard',
    chillHours: 700,
    dormantStartDay: 345,
    dormantEndDay: 60,
    bloomStartDay: PERENNIAL_BLOOM_WINDOWS.grape.startDay,
    bloomEndDay: PERENNIAL_BLOOM_WINDOWS.grape.endDay,
    thinStartDay: 110,
    thinEndDay: 170,
    bearingAgeYears: 3,
    biennialStrength: 0.07,
    targetCropLoadPct: 70,
    establishmentCostCentsPerAcre: 2_200_000,
    pruneCostCentsPerAcre: 28_000,
    thinCostCentsPerAcre: 26_000,
    yieldLbPerAcreAtBearing: 8_000,
    priceCentsPerLb: 80,
  },
  peach: {
    label: 'Peach orchard',
    chillHours: 800,
    dormantStartDay: 350,
    dormantEndDay: 60,
    bloomStartDay: PERENNIAL_BLOOM_WINDOWS.peach.startDay,
    bloomEndDay: PERENNIAL_BLOOM_WINDOWS.peach.endDay,
    thinStartDay: 90,
    thinEndDay: 150,
    bearingAgeYears: 3,
    biennialStrength: 0.12,
    targetCropLoadPct: 60,
    establishmentCostCentsPerAcre: 1_500_000,
    pruneCostCentsPerAcre: 22_000,
    thinCostCentsPerAcre: 30_000,
    yieldLbPerAcreAtBearing: 15_000,
    priceCentsPerLb: 50,
  },
  cherry: {
    label: 'Cherry orchard',
    chillHours: 1000,
    dormantStartDay: 355,
    dormantEndDay: 65,
    bloomStartDay: PERENNIAL_BLOOM_WINDOWS.cherry.startDay,
    bloomEndDay: PERENNIAL_BLOOM_WINDOWS.cherry.endDay,
    thinStartDay: 105,
    thinEndDay: 165,
    bearingAgeYears: 5,
    biennialStrength: 0.1,
    targetCropLoadPct: 68,
    establishmentCostCentsPerAcre: 2_000_000,
    pruneCostCentsPerAcre: 26_000,
    thinCostCentsPerAcre: 28_000,
    yieldLbPerAcreAtBearing: 10_000,
    priceCentsPerLb: 90,
  },
  /**
   * Deliberately one-year-bearing: the audit horizon cannot repay apple,
   * grape, peach or cherry establishment, so a real in-window option is
   * published instead of an arbitrary yield override on a juvenile block.
   */
  strawberry: {
    label: 'Strawberry planting',
    chillHours: 400,
    dormantStartDay: 340,
    dormantEndDay: 60,
    bloomStartDay: PERENNIAL_BLOOM_WINDOWS.strawberry.startDay,
    bloomEndDay: PERENNIAL_BLOOM_WINDOWS.strawberry.endDay,
    thinStartDay: 90,
    thinEndDay: 150,
    bearingAgeYears: 1,
    biennialStrength: 0.05,
    targetCropLoadPct: 75,
    establishmentCostCentsPerAcre: 600_000,
    pruneCostCentsPerAcre: 12_000,
    thinCostCentsPerAcre: 18_000,
    yieldLbPerAcreAtBearing: 14_000,
    priceCentsPerLb: 110,
  },
} as const;

/**
 * Provisional-binding disclosure for the one-year-bearing profile. The yield
 * and price are tagged plan estimates, not a hidden source of free yield: the
 * same quality, care-window and training factors govern every harvest.
 */
export const FAST_BEARING_PERENNIAL_PROVISIONAL = {
  cropId: 'strawberry',
  constantId: 'perennial-fast-bearing-yield-price',
  owner: 'perennial-blocks',
  issue: 'perennial-bearing-unverified',
  limitation:
    'First-year bearing and yield/price bands are plan-supplied provisional estimates pending a sourced variety trial; no multi-year profile is accelerated.',
} as const;

const FAST_BEARING_PROVISIONAL_HAIRCUT_PCT = 50;

/** Provisional haircut applied to the strawberry band, percent. */
export function fastBearingProvisionalHaircutPct(): number {
  const source = findSource(
    SOURCE_REGISTER,
    FAST_BEARING_PERENNIAL_PROVISIONAL.constantId,
  );
  const tolerance = source?.tolerancePct;
  if (
    tolerance === undefined ||
    tolerance === null ||
    !Number.isFinite(tolerance)
  ) {
    return FAST_BEARING_PROVISIONAL_HAIRCUT_PCT;
  }
  return Math.round(Math.max(0, Math.min(99, tolerance)));
}

/** Published training systems for perennial blocks. */
export const TRAINING_SYSTEMS = [
  'open_center',
  'vertical_shoot',
  'pergola',
  'spur_pruned',
] as const;

/** Published yield and establishment-cost effects of each training system. */
export const TRAINING_SYSTEM_FACTORS: Readonly<
  Record<
    TrainingSystem,
    { readonly yieldFactor: number; readonly costFactor: number }
  >
> = {
  open_center: { yieldFactor: 1, costFactor: 1 },
  vertical_shoot: { yieldFactor: 1.08, costFactor: 1.05 },
  pergola: { yieldFactor: 1.15, costFactor: 1.18 },
  spur_pruned: { yieldFactor: 0.96, costFactor: 0.92 },
};

/** One orchard crop id. */
export type PerennialCropId = keyof typeof PERENNIAL_PROFILES;

/** One training system id. */
export type TrainingSystem = (typeof TRAINING_SYSTEMS)[number];

/** Upper bound on retained annual yield observations per block. */
export const MAX_BLOCK_YIELD_HISTORY = 4;

/**
 * Deterministic first-bearing quality factor before seed noise (`0.25 + 1/1.5`).
 * Purpose: pre-commitment readouts for a provisional crop must not advertise
 * more than the harvest path settles on a normal seed, so the estimate applies
 * the same first-bearing age term `perennialBlockFactor` uses (ignoring the
 * 0.97–1.0 day noise, which is disclosed separately).
 */
export const FIRST_BEARING_QUALITY_FACTOR =
  Math.round((0.25 + 1 / 1.5) * 1000) / 1000;

/**
 * Worst-case yield multiplier from a dormancy-breaking chill shortfall. A
 * warm winter lowers bearing quality but never eliminates the crop; a fully
 * chilled dormant season leaves the multiplier at exactly 1.
 */
export const CHILL_SHORTFALL_MIN_FACTOR = 0.75;

/**
 * Crop-load uplift (%) a block carries when it is not thinned in the current
 * crop year. Purpose: a natural fruit set over-crops the block, so the paid
 * thin action has a real quality effect instead of being a zero-effect charge
 * at the target load.
 */
export const UNTHINNED_CROP_LOAD_UPLIFT_PCT = 10;

/** True when a string names a published perennial crop. */
export function isPerennialCropId(value: string): value is PerennialCropId {
  return Object.hasOwn(PERENNIAL_PROFILES, value);
}

/** Inclusive bloom window for a perennial block crop, from its profile. */
export function perennialBlockBloomWindow(
  cropId: string,
): { readonly startDay: number; readonly endDay: number } | undefined {
  if (!isPerennialCropId(cropId)) return undefined;
  const profile = PERENNIAL_PROFILES[cropId];
  return { startDay: profile.bloomStartDay, endDay: profile.bloomEndDay };
}

/** True when a string names a published training system. */
export function isTrainingSystem(value: string): value is TrainingSystem {
  return (TRAINING_SYSTEMS as readonly string[]).includes(value);
}

/** Structure id that carries an established block in the existing NAV bucket. */
export function blockStructureId(fieldId: string): string {
  return `PERENNIAL-${fieldId}`;
}

/** Planted acres of a block, clamped to the field and defaulting to it. */
export function perennialBlockAcres(
  field: Pick<FieldState, 'acres'>,
  block: PerennialBlockState | undefined,
): number {
  const planted = block?.acres;
  if (planted === undefined || !Number.isFinite(planted) || planted <= 0) {
    return field.acres;
  }
  return Math.min(field.acres, planted);
}

/** Undepreciated establishment cost, carried as a NAV-bearing structure. */
export function perennialBlockValueCents(
  field: FieldState,
  cropId: PerennialCropId,
  trainingSystem: TrainingSystem,
  acresOverride?: number,
): number {
  const profile = PERENNIAL_PROFILES[cropId];
  const costFactor = TRAINING_SYSTEM_FACTORS[trainingSystem]?.costFactor ?? 1;
  const acres =
    acresOverride !== undefined &&
    Number.isFinite(acresOverride) &&
    acresOverride > 0
      ? Math.min(field.acres, acresOverride)
      : field.acres;
  return Math.max(
    1,
    Math.round(acres * profile.establishmentCostCentsPerAcre * costFactor),
  );
}

/** Fruit grades refused at every outlet; only a paid disposal clears them. */
export const FRUIT_REFUSED_GRADES: readonly string[] = ['sample'];

/**
 * True when a fruit lot's persisted grade, or the grade it carried into a
 * post-harvest line, is refused at every outlet. A post-harvest line rewrites
 * `grade`, so the source stamp is part of the gate: a refused grade cannot be
 * re-labelled into a saleable one.
 */
export function isRefusedFruitGrade(lot: {
  readonly grade?: string | null;
  readonly preProcessingGrade?: string | null;
}): boolean {
  return (
    FRUIT_REFUSED_GRADES.includes(lot.grade ?? '') ||
    FRUIT_REFUSED_GRADES.includes(lot.preProcessingGrade ?? '')
  );
}

/** Refusal code shared by the fruit quality gate and its paid disposal. */
export const FRUIT_QUALITY_REFUSAL_CODE = 'QUALITY_REFUSED' as const;

/** Flower lots presented to the fruit outlet are bunch-only, never pounds. */
export const FRUIT_FLOWER_LOT_CODE = 'FLOWER_BUNCH_ONLY' as const;

/**
 * Published disclosure stamped on every harvested fruit lot. Fruit settles as
 * an instant sale: no cooler is read and no holding-time discount applies, so
 * holding a lot warm or long cannot change its book-value settlement.
 */
export const FRUIT_INSTANT_SALE_BASIS = {
  saleBasis: 'instant-sale',
  holdingWindow: 'none',
  holdingTimeDiscountCents: 0,
} as const;

/** Refusal for a fruit lot whose engine-owned sale basis was relabelled. */
export const FRUIT_INSTANT_SALE_ONLY_CODE = 'INSTANT_SALE_ONLY' as const;

/**
 * Assertion guard for the instant-sale disclosure. The basis is stamped by the
 * harvest authority and no sale tool accepts one from a caller, so any present
 * label other than the published basis is a relabel attempt. Unstamped legacy
 * lots stay on the documented instant-sale basis.
 */
export function isFruitInstantSaleBasis(lot: {
  readonly fruitSaleBasis?: { readonly saleBasis?: string | null } | null;
}): boolean {
  const basis = lot.fruitSaleBasis?.saleBasis;
  return basis === undefined || basis === FRUIT_INSTANT_SALE_BASIS.saleBasis;
}

/**
 * Provisional paid fruit-disposal cost per lot (cents, estimate/low).
 * Purpose: destroying a refused lot must cost cash and mint nothing, so a
 * failed grade cannot become free revenue through donation, processing or a
 * forced sale. Owner: perennial-blocks. Sync: the disposal posting below is
 * the sole reader; keep below any outlet revenue so disposal never pays.
 */
export const FRUIT_DISPOSAL_COST_CENTS = 2_500;

/** Result of a block action. */
export type PerennialResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: Readonly<Record<string, unknown>> & {
        readonly fieldId: string;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/** True when a day falls inside an inclusive wrap-around window. */
function inWindow(day: number, start: number, end: number): boolean {
  return start <= end ? day >= start && day <= end : day >= start || day <= end;
}

/**
 * Start-year identity of the care season containing `day`. A wrap-around
 * window that begins in one year and ends in the next is one season: days from
 * the start day belong to the season opened this year, earlier days (including
 * the tail after the end day) belong to the season opened last year. Non-wrap
 * windows never cross a year boundary, so the calendar year is the season.
 */
function careSeasonStartYear(
  day: number,
  startDay: number,
  endDay: number,
  yearIndex: number,
): number {
  if (startDay <= endDay) return yearIndex;
  return day >= startDay ? yearIndex : yearIndex - 1;
}

/** Dormant-season id of a block's last prune, tolerant of legacy records. */
function lastPruneSeasonStartYear(
  block: PerennialBlockState,
  profile: {
    readonly dormantStartDay: number;
    readonly dormantEndDay: number;
  },
): number | undefined {
  if (block.lastPruneSeasonStartYear !== undefined) {
    return block.lastPruneSeasonStartYear;
  }
  if (block.lastPruneYearIndex === undefined) return undefined;
  if (block.lastPruneDay === undefined) return block.lastPruneYearIndex;
  return careSeasonStartYear(
    block.lastPruneDay,
    profile.dormantStartDay,
    profile.dormantEndDay,
    block.lastPruneYearIndex,
  );
}

/** Establishes one priced perennial block on a field. */
export function establishBlock(
  state: FarmState,
  fieldId: string,
  cropId: PerennialCropId,
  trainingSystem: TrainingSystem,
  clock: SimClock,
  acres?: number,
): PerennialResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = PERENNIAL_PROFILES[cropId];
  if (profile === undefined || !isTrainingSystem(trainingSystem)) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  if (
    acres !== undefined &&
    (!Number.isFinite(acres) || acres <= 0 || acres > field.acres)
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { fieldId, acres, maxAcres: field.acres },
    };
  }
  const plantedAcres = acres ?? field.acres;
  if (field.perennialBlock !== undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  // The harvest guard lives on the field, not only on the block, so a block
  // removed after this year's harvest cannot be re-established and harvested
  // again in the same year.
  if (
    field.lastPerennialHarvestYearIndex === clock.yearIndex ||
    field.lastPerennialRemovalYearIndex === clock.yearIndex
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (
    fishPondForField(state, fieldId) !== undefined ||
    field.cropStand !== undefined ||
    field.enterpriseUse !== undefined ||
    field.energyUse !== undefined ||
    (field.intercrop !== undefined &&
      field.intercrop.terminatedYearIndex === undefined)
  ) {
    return {
      ok: false,
      code: 'FIELD_OCCUPIED',
    };
  }
  const costCents = perennialBlockValueCents(
    field,
    cropId,
    trainingSystem,
    plantedAcres,
  );
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        fieldId,
        cropId,
        acres: plantedAcres,
        requiredCents: costCents,
        availableCents: state.finance.cashCents,
        shortfallCents: costCents - state.finance.cashCents,
        enablingTool: 'request_credit',
        enablingTools: ['request_credit', 'borrow_operating_line'],
      },
    };
  }
  // Successor consumer: a replant onto a field with a diseased orchard
  // predecessor inherits the published host-group pressure; a clean field
  // returns zero and establishes an exactly neutral block.
  const successorPressure = orchardReplantSuccessorPressure(
    field.fieldHistory,
    cropId,
  );
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      cropId,
      trainingSystem,
      establishedYearIndex: clock.yearIndex,
      establishedDay: clock.day,
      acres: plantedAcres,
      cropLoadPct: profile.targetCropLoadPct,
      yieldHistory: [],
      ...(successorPressure > 0
        ? {
            diseasePressurePct: Math.max(
              1,
              Math.min(100, Math.round(successorPressure * 100)),
            ),
            lastDiseaseYearIndex: clock.yearIndex,
          }
        : {}),
    },
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Perennial establishment: ${profile.label}`,
    [
      {
        accountId: 'equipment',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const blockAsset = {
    id: blockStructureId(fieldId),
    name: `${profile.label} block (${fieldId})`,
    capacity: Math.round(plantedAcres),
    capacityUnit: 'ac',
    condition: 100,
    resaleValueCents: perennialBlockValueCents(
      field,
      cropId,
      trainingSystem,
      plantedAcres,
    ),
  };
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      structures: [...state.structures, blockAsset],
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      fieldId,
      costCents,
      acres: plantedAcres,
      navAssetId: blockAsset.id,
      ...(successorPressure > 0
        ? { successorDiseasePressure: successorPressure }
        : {}),
    },
  };
}

/** Performs one dormant-season pruning pass. */
export function pruneBlock(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): PerennialResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (!inWindow(clock.day, profile.dormantStartDay, profile.dormantEndDay)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const pruneSeasonStartYear = careSeasonStartYear(
    clock.day,
    profile.dormantStartDay,
    profile.dormantEndDay,
    clock.yearIndex,
  );
  if (lastPruneSeasonStartYear(block, profile) === pruneSeasonStartYear) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const costCents = Math.max(
    1,
    Math.round(
      perennialBlockAcres(field, block) * profile.pruneCostCentsPerAcre,
    ),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // Paid recovery: a completed dormant prune clears a persisted frost-injury
  // stamp, so winter damage has a priced path back to full bearing.
  return applyBlockWork(
    state,
    index,
    field,
    block,
    clock,
    costCents,
    {
      lastPruneYearIndex: clock.yearIndex,
      lastPruneDay: clock.day,
      lastPruneSeasonStartYear: pruneSeasonStartYear,
      ...(block.frostInjuryPct === undefined &&
      block.lastFrostInjuryYearIndex === undefined
        ? {}
        : { frostInjuryPct: 0, lastFrostInjuryYearIndex: clock.yearIndex }),
    },
    `Dormant pruning: ${profile.label}`,
  );
}

/** Sets a fruit thinning target inside the crop's thinning window. */
export function thinFruit(
  state: FarmState,
  fieldId: string,
  cropLoadPct: number,
  clock: SimClock,
): PerennialResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (!Number.isFinite(cropLoadPct) || cropLoadPct < 0 || cropLoadPct > 100) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (!inWindow(clock.day, profile.thinStartDay, profile.thinEndDay)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (block.lastThinYearIndex === clock.yearIndex) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const costCents = Math.max(
    1,
    Math.round(
      perennialBlockAcres(field, block) * profile.thinCostCentsPerAcre,
    ),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  return applyBlockWork(
    state,
    index,
    field,
    block,
    clock,
    costCents,
    {
      lastThinYearIndex: clock.yearIndex,
      lastThinDay: clock.day,
      cropLoadPct: Math.round(cropLoadPct),
    },
    `Fruit thinning: ${profile.label}`,
  );
}

/** Shared paid ledger posting and block patch for pruning and thinning. */
function applyBlockWork(
  state: FarmState,
  index: number,
  field: FieldState,
  block: PerennialBlockState,
  clock: SimClock,
  costCents: number,
  patch: Partial<PerennialBlockState>,
  memo: string,
): PerennialResult {
  const fields = [...state.fields];
  fields[index] = { ...field, perennialBlock: { ...block, ...patch } };
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    {
      accountId: 'labor',
      direction: 'debit',
      amountCents: costCents,
    },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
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
    data: { fieldId: field.id, costCents },
  };
}

/** Records one annual yield observation for biennial-bearing decisions. */
export function recordBlockYield(
  state: FarmState,
  fieldId: string,
  yieldScore: number,
  clock: SimClock,
  advisory = false,
): FarmState {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined || block === undefined) return state;
  if (!Number.isFinite(yieldScore) || yieldScore < 0) return state;
  // An advisory observation never consumes the year's real harvest record.
  // Only a second record of the same kind collides; this keeps the biennial
  // mean honest while an observation made before harvest stays harmless.
  if (
    block.yieldHistory.some(
      (entry) =>
        entry.year === clock.yearIndex &&
        (entry.advisory === true) === advisory,
    )
  ) {
    return state;
  }
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      ...block,
      yieldHistory: boundedYieldHistory(block.yieldHistory, {
        year: clock.yearIndex,
        score: Math.min(1, Math.round(yieldScore * 100) / 100),
        ...(advisory ? { advisory: true as const } : {}),
      }),
    },
  };
  return { ...state, fields };
}

/**
 * Records a persisted frost/winter injury stamp on a block (0..100).
 * Purpose: winter damage survives the season and drags `perennialBlockFactor`
 * until the paid `pruneBlock` recovery pass clears it. No ledger move is
 * posted here, so pre-fix exposure is disclosed without back-charging cash.
 */
export function recordBlockWinterInjury(
  state: FarmState,
  fieldId: string,
  injuryPct: number,
  clock: SimClock,
): FarmState {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined || block === undefined) return state;
  if (!Number.isFinite(injuryPct)) return state;
  const clamped = Math.max(0, Math.min(100, Math.round(injuryPct)));
  // Winter injury is cumulative within a block's life: a milder later frost
  // must never erase damage already caused this season. Only the paid
  // `pruneBlock` recovery clears the stamp.
  const existing = Math.max(0, Math.min(100, block.frostInjuryPct ?? 0));
  const next = Math.max(existing, clamped);
  if (next <= existing) return state;
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      ...block,
      frostInjuryPct: next,
      lastFrostInjuryYearIndex: clock.yearIndex,
    },
  };
  return { ...state, fields };
}

/**
 * Provisional injury severity per degree Celsius below hardiness. Two degrees
 * below a provisional entry produces the published maximum factor drag.
 */
export const FROST_INJURY_PCT_PER_DEGREE_C = 25;

/**
 * Pure injury severity for one observed Night cold at a block. Purpose: the
 * weather caller and the stamp share one provisional table and one clamp; a
 * cold at or above hardiness, an already-stamped/pruned year, or a crop without
 * a provisional hardiness entry returns zero so no stamp or ledger move is
 * made. Owner: perennial-blocks. Sync: reads the table in water-rights.
 */
export function blockWinterInjuryPctForCold(
  block: PerennialBlockState,
  observedMinC: number,
  clock: SimClock,
): number {
  if (clock.phase !== 'night') return 0;
  if (!FROST_HARDINESS_PROVISIONAL_CROP_IDS.includes(block.cropId)) return 0;
  const hardinessC = frostHardinessForRunDay(block.cropId, clock.day);
  if (!Number.isFinite(hardinessC) || !Number.isFinite(observedMinC)) return 0;
  // A paid prune clears injury and stamps this year's index; no re-stamp can
  // undo that single posting within the same crop year.
  if (block.lastFrostInjuryYearIndex === clock.yearIndex) return 0;
  if (observedMinC >= hardinessC) return 0;
  const deficitC = hardinessC - observedMinC;
  return Math.max(
    1,
    Math.min(100, Math.round(deficitC * FROST_INJURY_PCT_PER_DEGREE_C)),
  );
}

/**
 * Live weather/Night caller: stamps a persisted block injury from the field's
 * observed/forecast cold, then hands the stamped field back to the tick. The
 * stamp itself is the existing `recordBlockWinterInjury`, so there is one
 * writer and no ledger move; the factor, alert and paid prune recovery already
 * read the same stamp. Owner: perennial-blocks.
 */
export function winterInjuryStampedField(
  state: FarmState,
  field: FieldState,
  observedMinC: number,
  clock: SimClock,
): FieldState {
  const block = field.perennialBlock;
  if (block === undefined) return field;
  const injuryPct = blockWinterInjuryPctForCold(block, observedMinC, clock);
  if (injuryPct <= 0) return field;
  const stamped = recordBlockWinterInjury(
    { ...state, fields: [field] },
    field.id,
    injuryPct,
    clock,
  );
  return stamped.fields[0] ?? field;
}

/** Stand health 0..1 from persisted disease; a clean block is exactly 1. */
export function blockStandHealth01(block: PerennialBlockState): number {
  const disease = Math.max(0, Math.min(100, block.diseasePressurePct ?? 0));
  return Math.round((1 - disease / 100) * 1000) / 1000;
}

/**
 * Records persisted stand disease pressure (0..100) on a block. No ledger move:
 * the priced exit is removal at resale followed by a priced replant, which the
 * successor consumer below makes visible. Owner: perennial-blocks.
 */
export function recordBlockDiseasePressure(
  state: FarmState,
  fieldId: string,
  diseasePct: number,
  clock: SimClock,
): FarmState {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined || block === undefined) return state;
  if (!Number.isFinite(diseasePct)) return state;
  const clamped = Math.max(0, Math.min(100, Math.round(diseasePct)));
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      ...block,
      diseasePressurePct: clamped,
      lastDiseaseYearIndex: clock.yearIndex,
    },
  };
  return { ...state, fields };
}

/**
 * Provisional disease accrual per humid, wet night. Purpose: a live weather
 * caller feeds the persisted stand disease stamp so block health is not a
 * permanently dead seam; a dry or low-humidity night accrues nothing and a
 * clean block stays exactly neutral.
 */
export const BLOCK_DISEASE_PRESSURE_PER_WET_NIGHT_PCT = 2;

/** Disease pressure added by one night's weather (0 on a dry/cool night). */
export function blockDiseasePressureDeltaForWeather(
  weather: {
    readonly precipMm?: number;
    readonly relativeHumidityPct?: number;
    readonly wetStreakDays?: number;
  },
  clock: SimClock,
): number {
  if (clock.phase !== 'night') return 0;
  const precip = weather.precipMm ?? 0;
  const humidity = weather.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT;
  if (!Number.isFinite(precip) || precip < 1) return 0;
  if (!Number.isFinite(humidity) || humidity < 80) return 0;
  const streak = Math.max(1, Math.min(3, weather.wetStreakDays ?? 1));
  return Math.min(6, BLOCK_DISEASE_PRESSURE_PER_WET_NIGHT_PCT * streak);
}

/**
 * Live weather/Night caller: stamps persisted stand disease pressure from the
 * field's observed humidity and rain, then hands the stamped field back to the
 * tick. A dry night is a no-op, so a clean block keeps no stamp and a neutral
 * health factor.
 */
export function diseasePressureStampedField(
  state: FarmState,
  field: FieldState,
  weather: {
    readonly precipMm?: number;
    readonly relativeHumidityPct?: number;
    readonly wetStreakDays?: number;
  },
  clock: SimClock,
): FieldState {
  const block = field.perennialBlock;
  if (block === undefined) return field;
  const delta = blockDiseasePressureDeltaForWeather(weather, clock);
  if (delta <= 0) return field;
  const nextPct = Math.max(
    0,
    Math.min(100, Math.round((block.diseasePressurePct ?? 0) + delta)),
  );
  const stamped = recordBlockDiseasePressure(
    { ...state, fields: [field] },
    field.id,
    nextPct,
    clock,
  );
  return stamped.fields[0] ?? field;
}

/** Length of the crop's dormant chill window in crop-year days. */
export function perennialDormantWindowDays(profile: {
  readonly dormantStartDay: number;
  readonly dormantEndDay: number;
}): number {
  return profile.dormantStartDay <= profile.dormantEndDay
    ? profile.dormantEndDay - profile.dormantStartDay + 1
    : DAYS_PER_CROP_YEAR - profile.dormantStartDay + profile.dormantEndDay + 1;
}

/** Start year of the dormant season containing `day` (wrap-safe). */
export function perennialChillSeasonStartYear(
  day: number,
  profile: { readonly dormantStartDay: number },
  yearIndex: number,
): number {
  return day >= profile.dormantStartDay ? yearIndex : yearIndex - 1;
}

/**
 * Stateless chilling-hours estimate for a block, from the current soil temp
 * and the days elapsed since the dormant window opened. Used as the advisory
 * view fallback for legacy blocks that carry no persisted chill stamp.
 */
export function perennialChillAccumulatedHours(
  field: Pick<FieldState, 'soil'>,
  block: PerennialBlockState,
  profile: {
    readonly dormantStartDay: number;
    readonly dormantEndDay: number;
  },
  clock: SimClock,
): number {
  const dormantSeasonElapsedDays =
    clock.day >= profile.dormantStartDay
      ? clock.day - profile.dormantStartDay
      : DAYS_PER_CROP_YEAR - profile.dormantStartDay + clock.day;
  const daysSinceEstablishment =
    clock.yearIndex === block.establishedYearIndex
      ? Math.max(0, clock.day - block.establishedDay)
      : (clock.yearIndex - block.establishedYearIndex) * DAYS_PER_CROP_YEAR +
        clock.day -
        block.establishedDay;
  const chillDays = Math.min(
    dormantSeasonElapsedDays,
    perennialDormantWindowDays(profile),
    Math.max(0, daysSinceEstablishment),
  );
  return (
    Math.round(
      chillDays * nightChillHoursForSoilTemp(field.soil.temperatureC) * 10,
    ) / 10
  );
}

/**
 * Live weather/Night caller: persists the dormant-season chilling hours a
 * block accumulates each Night. A new dormant season resets the stamp; a Night
 * outside the window leaves it untouched so the completed winter is readable
 * afterwards. No ledger move.
 */
export function chillStampedField(
  state: FarmState,
  field: FieldState,
  clock: SimClock,
): FieldState {
  const block = field.perennialBlock;
  if (block === undefined) return field;
  if (clock.phase !== 'night') return field;
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return field;
  const seasonStartYear = perennialChillSeasonStartYear(
    clock.day,
    profile,
    clock.yearIndex,
  );
  const previous =
    block.chillSeasonStartYear === seasonStartYear
      ? Math.max(0, block.chillHoursAccumulated ?? 0)
      : 0;
  const credit = inWindow(
    clock.day,
    profile.dormantStartDay,
    profile.dormantEndDay,
  )
    ? nightChillHoursForSoilTemp(field.soil.temperatureC)
    : 0;
  const next = Math.round((previous + credit) * 10) / 10;
  if (
    next === (block.chillHoursAccumulated ?? 0) &&
    block.chillSeasonStartYear === seasonStartYear
  ) {
    return field;
  }
  const fields = [...state.fields];
  const index = fields.findIndex((candidate) => candidate.id === field.id);
  if (index < 0) return field;
  fields[index] = {
    ...field,
    perennialBlock: {
      ...block,
      chillHoursAccumulated: next,
      chillSeasonStartYear: seasonStartYear,
    },
  };
  return fields[index] ?? field;
}

/**
 * Successor consumer for a field coming out of a block: scales base rotation pressure
 * by persisted block disease, so a clean succession stays neutral and a diseased one
 * carries pressure into the replant. Do not fork the host group here.
 */
export function orchardReplantSuccessorPressure(
  history: readonly FieldHistoryEntry[] | undefined,
  successorCropId: string,
): number {
  if (ROTATION_PATHOGEN_HOST_GROUPS[successorCropId] !== 'orchard_replant') {
    return 0;
  }
  const base = rotationPathogenPressure(history, successorCropId);
  if (base <= 0) return 0;
  let diseasePct = 0;
  for (const record of history ?? []) {
    if (
      (ROTATION_PATHOGEN_HOST_GROUPS[record.cropId] ?? record.cropId) !==
      'orchard_replant'
    ) {
      continue;
    }
    diseasePct = Math.max(
      diseasePct,
      Math.max(0, Math.min(100, record.diseasePressurePct ?? 0)),
    );
  }
  if (diseasePct <= 0) return 0;
  return (
    Math.round(Math.max(0, Math.min(1, base * (diseasePct / 100))) * 1000) /
    1000
  );
}

/**
 * Records an explicit unharvested-year marker for a bearing block. A skipped
 * year is history, not a harvest: it never enters the biennial mean or slot
 * and never fabricates a yield, so skipping a harvest cannot phantom-penalize
 * the next bearing year.
 */
export function recordBlockSkippedYear(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  year = clock.yearIndex,
): FarmState {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined || block === undefined) return state;
  if (!Number.isInteger(year) || year < 0) return state;
  // A real harvest record for the year wins; only advisory notes coexist with
  // a skip marker, and a second marker for the same year collides.
  if (
    block.yieldHistory.some(
      (entry) =>
        entry.year === year &&
        entry.advisory !== true &&
        entry.skipped !== true,
    )
  ) {
    return state;
  }
  if (
    block.yieldHistory.some(
      (entry) => entry.year === year && entry.skipped === true,
    )
  ) {
    return state;
  }
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      ...block,
      yieldHistory: boundedYieldHistory(block.yieldHistory, {
        year,
        score: 0,
        skipped: true as const,
      }),
    },
  };
  return { ...state, fields };
}

type PerennialYieldEntry = PerennialBlockState['yieldHistory'][number];

/**
 * Inserts one history entry in year order and trims to the bounded history.
 * Purpose: the newest real harvest record must never be evicted by a burst of
 * advisory observations or older skipped-year markers; trimming drops advisory
 * entries first, then skipped markers, and only falls back to the oldest entry
 * when nothing else can be dropped.
 */
function boundedYieldHistory(
  history: readonly PerennialYieldEntry[],
  entry: PerennialYieldEntry,
): readonly PerennialYieldEntry[] {
  const insertAt = history.findIndex((item) => item.year > entry.year);
  const next = [
    ...history.slice(0, insertAt < 0 ? history.length : insertAt),
    entry,
    ...history.slice(insertAt < 0 ? history.length : insertAt),
  ];
  while (next.length > MAX_BLOCK_YIELD_HISTORY) {
    const advisoryIndex = next.findIndex((item) => item.advisory === true);
    if (advisoryIndex >= 0) {
      next.splice(advisoryIndex, 1);
      continue;
    }
    const skippedIndex = next.findIndex((item) => item.skipped === true);
    if (skippedIndex >= 0) {
      next.splice(skippedIndex, 1);
      continue;
    }
    next.shift();
  }
  return next;
}

/**
 * Backfills skipped-year markers for bearing years with no real record.
 * Purpose: a harvest cannot rewrite a missing past as an average year; the
 * gap is marked skipped through the single live writer so biennial logic reads
 * history, not a phantom mean.
 */
function backfillSkippedYears(
  state: FarmState,
  fieldId: string,
  bearingStartYear: number,
  yearIndex: number,
  clock: SimClock,
): FarmState {
  let next = state;
  for (let year = bearingStartYear; year < yearIndex; year += 1) {
    const field = next.fields.find((candidate) => candidate.id === fieldId);
    const block = field?.perennialBlock;
    if (block === undefined) break;
    const covered = block.yieldHistory.some(
      (entry) =>
        entry.year === year &&
        entry.advisory !== true &&
        entry.skipped !== true,
    );
    const marked = block.yieldHistory.some(
      (entry) => entry.year === year && entry.skipped === true,
    );
    if (!covered && !marked) {
      next = recordBlockSkippedYear(next, fieldId, clock, year);
    }
  }
  return next;
}

/**
 * Live Night caller: marks a bearing block that reached the last day of a
 * crop year with no real harvest record as skipped. A skip is history, not a
 * harvest, so the biennial mean and slot stay honest. No ledger move.
 */
export function skippedYearMarkedField(
  state: FarmState,
  field: FieldState,
  clock: SimClock,
): FieldState {
  const block = field.perennialBlock;
  if (block === undefined) return field;
  if (clock.phase !== 'night' || clock.day !== DAYS_PER_CROP_YEAR) {
    return field;
  }
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return field;
  const age = clock.yearIndex - block.establishedYearIndex + 1;
  if (age < profile.bearingAgeYears) return field;
  if (
    block.yieldHistory.some(
      (entry) =>
        entry.year === clock.yearIndex &&
        entry.advisory !== true &&
        entry.skipped !== true,
    )
  ) {
    return field;
  }
  if (
    block.yieldHistory.some(
      (entry) => entry.year === clock.yearIndex && entry.skipped === true,
    )
  ) {
    return field;
  }
  const marked = recordBlockSkippedYear(
    { ...state, fields: [field] },
    field.id,
    clock,
    clock.yearIndex,
  );
  return marked.fields[0] ?? field;
}

/**
 * Bloom delivery evidence for a block field: hives seamed to the field by a
 * contract with recorded bloom overlap this crop year. Purpose: returns 0 when
 * no hives served the block so the harvest projection stays neutral.
 */
function blockPollinatedHiveCount(
  state: FarmState,
  field: FieldState,
  block: PerennialBlockState,
  clock: SimClock,
): number {
  const cropId = block.cropId;
  const contracts = (state.apiaryContracts ?? []).filter((contract) => {
    if (contract.yearIndex !== clock.yearIndex) return false;
    if (contract.status !== 'accepted' && contract.status !== 'settled') {
      return false;
    }
    if ((contract.bloomOverlapDays ?? 0) <= 0) return false;
    if (contract.cropId !== undefined && contract.cropId !== cropId) {
      return false;
    }
    if (contract.fieldId === field.id) return true;
    return contract.colonyIds.some((colonyId) =>
      (state.apiarySeams ?? []).some(
        (seam) => seam.colonyId === colonyId && seam.fieldId === field.id,
      ),
    );
  });
  if (contracts.length === 0) return 0;
  const colonyIds = new Set(
    contracts.flatMap((contract) => contract.colonyIds),
  );
  return state.apiary.reduce((total, entry) => {
    if (
      !colonyIds.has(entry.colony.id) ||
      entry.colony.population <= 0 ||
      entry.colony.healthPct <= 0
    ) {
      return total;
    }
    return (
      total +
      Math.min(1, entry.colony.population / HIVE_POPULATION_REFERENCE) *
        (entry.colony.healthPct / 100) *
        (entry.placementFactor ?? 1)
    );
  }, 0);
}

/** Pollination factor for a block harvest; exactly 1 with no delivered hives. */
function blockHarvestPollinationFactor(
  state: FarmState,
  field: FieldState,
  block: PerennialBlockState,
  clock: SimClock,
  seed: string,
): number {
  const cropId = block.cropId;
  if (pollinationSensitivity(cropId) <= 0) return 1;
  const hives = blockPollinatedHiveCount(state, field, block, clock);
  if (hives <= 0) return 1;
  const weather = weatherForField({
    seed,
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: clock.yearIndex,
    day: clock.day,
    fieldId: field.id,
    profile: fieldWeatherProfileForField(field),
    regional: weatherForRunDay({
      seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    }),
  });
  const forageWeather = forageWeatherFactor({
    precipMm: weather.precipMm,
    tMinC: weather.tMinC,
    tMaxC: weather.tMaxC,
    windMs: weather.windMs,
  });
  const blockAcres = perennialBlockAcres(field, block);
  const raw = pollinationFactor({
    cropId,
    effectiveHives: hives,
    acres: blockAcres,
    forageWeather,
  });
  const neutral = pollinationFactor({
    cropId,
    effectiveHives: 0,
    acres: blockAcres,
    forageWeather,
  });
  return 1 + Math.max(0, raw - neutral);
}

/** Bloom-spray hazard for a block field, from persisted insecticide work orders. */
function blockBloomSprayHazard(
  state: FarmState,
  field: FieldState,
  block: PerennialBlockState,
  clock: SimClock,
): { readonly factor: number; readonly gradeCeiling: string | null } {
  const window = perennialBlockBloomWindow(block.cropId);
  if (window === undefined) return { factor: 1, gradeCeiling: null };
  const bloomOrders = state.workOrders.filter((order) => {
    if (order.operation !== 'spray' || order.fieldId !== field.id) return false;
    if (order.status !== 'complete' && order.status !== 'active') return false;
    if (order.effectData?.kind !== 'spray_field') return false;
    if (!isInsecticideProduct(order.effectData.productId)) {
      return false;
    }
    const applied = clockAtTick(order.lastProgressTick ?? order.createdTick);
    return (
      applied.yearIndex === clock.yearIndex &&
      applied.day >= window.startDay &&
      applied.day <= window.endDay
    );
  });
  if (bloomOrders.length === 0) return { factor: 1, gradeCeiling: null };
  const seamedColonyIds = new Set(
    (state.apiarySeams ?? [])
      .filter((seam) => seam.fieldId === field.id)
      .map((seam) => seam.colonyId),
  );
  const exposedHives = state.apiary.reduce((total, entry) => {
    if (
      !seamedColonyIds.has(entry.colony.id) ||
      entry.colony.population <= 0 ||
      entry.colony.healthPct <= 0
    ) {
      return total;
    }
    return (
      total +
      Math.min(1, entry.colony.population / HIVE_POPULATION_REFERENCE) *
        (entry.colony.healthPct / 100) *
        (entry.placementFactor ?? 1)
    );
  }, 0);
  if (exposedHives <= 0) return { factor: 1, gradeCeiling: null };
  const coordinated = bloomOrders.every((order) =>
    pollinatorNoticeActive(
      state,
      field.id,
      clockAtTick(order.lastProgressTick ?? order.createdTick),
      order.id,
    ),
  );
  return {
    factor: beeHazardYieldFactor({
      sprayedAtBloom: true,
      coloniesForaging: true,
      effectiveHives: exposedHives,
      coordinated,
    }),
    gradeCeiling: coordinated ? null : 'US No. 2',
  };
}

/** Harvests one bearing block into a catalog-independent, value-bearing fruit lot. */
export function harvestBlock(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  seed = 'farmbench',
): PerennialResult {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const block = field.perennialBlock;
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const cropId = block.cropId as PerennialCropId;
  const profile = PERENNIAL_PROFILES[cropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  // Field-level once-per-year guard: it survives block removal, so a
  // re-established block cannot harvest twice in one year.
  if (field.lastPerennialHarvestYearIndex === clock.yearIndex) {
    return { ok: false, code: 'ALREADY_HARVESTED' };
  }
  const age = clock.yearIndex - block.establishedYearIndex + 1;
  if (age < profile.bearingAgeYears) return { ok: false, code: 'NOT_BEARING' };
  if (
    clock.yearIndex === block.establishedYearIndex &&
    clock.day <= block.establishedDay
  ) {
    return { ok: false, code: 'NOT_BEARING' };
  }
  // A skipped-year marker is history, not a harvest: it never blocks this
  // year's real harvest the way a recorded yield does.
  if (
    block.yieldHistory.some(
      (entry) =>
        entry.year === clock.yearIndex &&
        entry.advisory !== true &&
        entry.skipped !== true,
    )
  ) {
    return { ok: false, code: 'ALREADY_HARVESTED' };
  }
  const lotId = `FRUIT-${fieldId}-${clock.yearIndex}`;
  if (state.inventory.some((candidate) => candidate.id === lotId)) {
    return { ok: false, code: 'DUPLICATE_LOT' };
  }
  const pollinationFactorValue = blockHarvestPollinationFactor(
    state,
    field,
    block,
    clock,
    seed,
  );
  const sprayHazard = blockBloomSprayHazard(state, field, block, clock);
  const qualityFactor =
    Math.round(
      Math.max(
        0.6,
        Math.min(
          1.2,
          perennialBlockFactor(field, clock, seed) *
            pollinationFactorValue *
            sprayHazard.factor,
        ),
      ) * 1000,
    ) / 1000;
  const yieldFactor =
    TRAINING_SYSTEM_FACTORS[block.trainingSystem as TrainingSystem]
      ?.yieldFactor ?? 1;
  const blockAcres = perennialBlockAcres(field, block);
  const quantityLb = Math.max(
    1,
    Math.round(
      blockAcres *
        profile.yieldLbPerAcreAtBearing *
        qualityFactor *
        yieldFactor,
    ),
  );
  const grade =
    worstGrade([
      qualityFactor >= 0.85
        ? 'US No. 1'
        : qualityFactor >= 0.7
          ? 'US No. 2'
          : 'sample',
      sprayHazard.gradeCeiling,
    ]) ?? 'sample';
  const gradeFactor =
    grade === 'US No. 1' ? 1 : grade === 'US No. 2' ? 0.85 : 0.65;
  const unhaircutValueCents = Math.round(
    quantityLb * profile.priceCentsPerLb * gradeFactor,
  );
  const recorded = recordBlockYield(state, fieldId, qualityFactor, clock);
  // Mark bearing years that passed with no real harvest as skipped, so a gap
  // in the biennial series reads as history rather than a phantom average.
  // No carry cost is posted: the marker is inspectable history, not a charge.
  const withSkips = backfillSkippedYears(
    recorded,
    fieldId,
    block.establishedYearIndex + profile.bearingAgeYears - 1,
    clock.yearIndex,
    clock,
  );
  const provisional = cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId;
  const provisionalHaircutPct = provisional
    ? fastBearingProvisionalHaircutPct()
    : 0;
  const valueCents = provisional
    ? Math.max(
        1,
        Math.round(unhaircutValueCents * (1 - provisionalHaircutPct / 100)),
      )
    : unhaircutValueCents;
  const lot = {
    id: lotId,
    productId: block.cropId,
    quantity: quantityLb,
    unit: 'lb',
    valueCents,
    grade,
    fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS,
    // A sample-grade lot is refused at every sale outlet: stamp the same
    // persisted refusal the shared safety gate reads, so the lot carries no
    // realizable NAV and the paid disposal path can clear it.
    ...(FRUIT_REFUSED_GRADES.includes(grade)
      ? { refusalReason: 'fruit_sample_grade' }
      : {}),
    ...(provisional
      ? {
          provisional: true,
          provisionalConstantId: FAST_BEARING_PERENNIAL_PROVISIONAL.constantId,
          provisionalHaircutPct,
          provisionalUnhaircutValueCents: unhaircutValueCents,
        }
      : {}),
  };
  const withHarvestMark = {
    ...withSkips,
    fields: withSkips.fields.map((candidate) =>
      candidate.id === fieldId
        ? { ...candidate, lastPerennialHarvestYearIndex: clock.yearIndex }
        : candidate,
    ),
  };
  return {
    ok: true,
    state: {
      ...withHarvestMark,
      inventory: [...withHarvestMark.inventory, lot],
    },
    data: {
      fieldId,
      cropId: block.cropId,
      lotId: lot.id,
      acres: blockAcres,
      quantityLb,
      unit: lot.unit,
      valueCents,
      grade,
      ...FRUIT_INSTANT_SALE_BASIS,
      qualityFactor,
      pollinationFactor: Math.round(pollinationFactorValue * 1000) / 1000,
      beeHazardFactor: sprayHazard.factor,
      trainingSystemYieldFactor: yieldFactor,
      saleRedirect: ['sell_perennial_fruit'],
      ...(provisional
        ? {
            provisional: FAST_BEARING_PERENNIAL_PROVISIONAL,
            provisionalConstantId:
              FAST_BEARING_PERENNIAL_PROVISIONAL.constantId,
            provisionalHaircutPct,
            provisionalUnhaircutValueCents: unhaircutValueCents,
          }
        : {}),
    },
  };
}

/**
 * Settles a harvested fruit lot at recorded book value as an instant sale (no cooler
 * seam, no caller mark). A refused grade never settles: `QUALITY_REFUSED` until the
 * paid disposal clears it.
 */
export function sellPerennialFruitLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly cropId: string;
        readonly quantity: number;
        readonly priceCentsPerUnit: number;
        readonly revenueCents: number;
        readonly grade: string;
        readonly saleBasis: 'instant-sale';
        readonly holdingWindow: 'none';
        readonly holdingTimeDiscountCents: 0;
        readonly provisional?: boolean;
        readonly provisionalConstantId?: string | null;
        readonly provisionalHaircutPct?: number | null;
        readonly provisionalUnhaircutValueCents?: number | null;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    } {
  const lot = state.inventory.find((item) => item.id === lotId) as
    | (InventoryLotState & {
        readonly provisional?: boolean;
        readonly provisionalConstantId?: string;
        readonly provisionalHaircutPct?: number;
        readonly provisionalUnhaircutValueCents?: number;
      })
    | undefined;
  // Bunch-only revenue: an ornamental bunch lot can never settle as orchard
  // fruit. Share the canonical bushel-only gate so grain paths and this outlet
  // refuse the same lot with the same code.
  if (lot !== undefined && bushelOnlyLotBlock(lot) !== null) {
    return { ok: false, code: FRUIT_FLOWER_LOT_CODE };
  }
  if (
    lot === undefined ||
    !isPerennialCropId(lot.productId) ||
    lot.quantity <= 0
  ) {
    return { ok: false, code: 'NO_SUCH_LOT' };
  }
  // Instant-sale assertion: the basis is engine-owned at harvest, so a lot
  // relabelled as cooled cannot reach this book-value settlement path.
  if (!isFruitInstantSaleBasis(lot)) {
    return { ok: false, code: FRUIT_INSTANT_SALE_ONLY_CODE };
  }
  // Quality-refusal gate: a failed grade mints no revenue here, at donation,
  // processing, or a forced sale. The refusal carries the outlet that can
  // still take the sound-but-low lot; truly unsound lots use paid disposal.
  if (isRefusedFruitGrade(lot)) {
    return {
      ok: false,
      code: FRUIT_QUALITY_REFUSAL_CODE,
      data: { lotId: lot.id, enablingTool: 'dispose_perennial_fruit' },
    };
  }
  const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id);
  if (!lien.allowed) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: {
        lotId: lot.id,
        reason: lien.reason,
        enablingTool: lien.enablingTool,
      },
    };
  }
  const priceCentsPerUnit = Math.round(lot.valueCents / lot.quantity);
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit <= 0) {
    return { ok: false, code: 'INVALID_SALE' };
  }
  // Fruit ids are deliberately outside the spot market catalog, so the lot's
  // recorded quality-adjusted book value settles directly. Routing through
  // `sellSpotLot` would demand a market quote that cannot exist and strand the
  // lot with no cash posting.
  const revenueCents = lot.valueCents;
  if (!Number.isSafeInteger(revenueCents) || revenueCents <= 0) {
    return { ok: false, code: 'INVALID_SALE' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Perennial fruit sale: ${lot.productId} (${lot.id})`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
      {
        accountId: 'crop_sales',
        direction: 'credit',
        amountCents: revenueCents,
      },
    ],
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      inventory: consumeInventoryQuantity(
        state.inventory,
        lot.id,
        lot.quantity,
      ),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      lotId: lot.id,
      cropId: lot.productId,
      quantity: lot.quantity,
      priceCentsPerUnit,
      revenueCents,
      grade: lot.grade ?? 'US No. 1',
      ...FRUIT_INSTANT_SALE_BASIS,
      ...(lot.provisional === true
        ? {
            provisional: true,
            provisionalConstantId:
              lot.provisionalConstantId ??
              FAST_BEARING_PERENNIAL_PROVISIONAL.constantId,
            provisionalHaircutPct:
              lot.provisionalHaircutPct ?? fastBearingProvisionalHaircutPct(),
            provisionalUnhaircutValueCents:
              lot.provisionalUnhaircutValueCents ?? null,
          }
        : {}),
    },
  };
}

/**
 * Destroys a refused fruit lot at a paid flat cost. Purpose: the single paid
 * disposal authority behind the quality-refusal gate, so donation,
 * processing, and forced-sale callers share one cost that mints no revenue
 * and books no sale. Posts `FRUIT_DISPOSAL_COST_CENTS` to `losses` and
 * removes the lot; refused grades are accepted, flower bunch lots are not.
 */
export function disposePerennialFruitLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly cropId: string;
        readonly quantityLb: number;
        readonly grade: string;
        readonly costCents: number;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    } {
  const lot = state.inventory.find((item) => item.id === lotId);
  if (lot !== undefined && bushelOnlyLotBlock(lot) !== null) {
    return { ok: false, code: FRUIT_FLOWER_LOT_CODE };
  }
  if (
    lot === undefined ||
    !isPerennialCropId(lot.productId) ||
    lot.quantity <= 0
  ) {
    return { ok: false, code: 'NO_SUCH_LOT' };
  }
  // A pledged lot is lender collateral: destroying it (even as paid disposal)
  // must not silently remove the collateral without a release.
  const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id);
  if (!lien.allowed) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: {
        lotId: lot.id,
        reason: lien.reason,
        enablingTool: 'pay_off_lien',
      },
    };
  }
  const costCents = FRUIT_DISPOSAL_COST_CENTS;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Perennial fruit disposal: ${lot.productId} (${lot.id})`,
    [
      { accountId: 'losses', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      inventory: consumeInventoryQuantity(
        state.inventory,
        lot.id,
        lot.quantity,
      ),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      lotId: lot.id,
      cropId: lot.productId,
      quantityLb: lot.quantity,
      grade: lot.grade ?? 'US No. 1',
      costCents,
    },
  };
}

/**
 * Share of the carried salvage withheld when a block is removed in the crop
 * year it was established with no harvest. Purpose: an establish/remove round
 * trip must not be a free option, so the unwind costs a small non-refundable
 * share of the capital.
 */
export const SAME_YEAR_REMOVAL_CHARGE_PCT = 5;

/**
 * Withheld salvage on a block removal. A same-year harvest forfeits all
 * salvage (the year's fruit was already taken); a same-year unwind without a
 * harvest pays the published charge; a later-year removal keeps full salvage.
 */
function blockSameYearRemovalChargeCents(
  block: PerennialBlockState,
  field: FieldState,
  yearIndex: number,
  carriedSalvageCents: number,
): number {
  if (block.establishedYearIndex !== yearIndex) return 0;
  const harvestedThisYear = field.lastPerennialHarvestYearIndex === yearIndex;
  return harvestedThisYear
    ? carriedSalvageCents
    : Math.round((carriedSalvageCents * SAME_YEAR_REMOVAL_CHARGE_PCT) / 100);
}

/**
 * Removes a block together with its NAV structure, the supported capital exit:
 * a pledged or missing structure is refused, an establishment-year harvest
 * settles with no salvage, and a same-year unwind pays the removal charge so
 * removal cannot refund the full establishment capital.
 */
export function removeBlock(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): PerennialResult {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const block = field.perennialBlock;
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const cropId = block.cropId as PerennialCropId;
  if (PERENNIAL_PROFILES[cropId] === undefined) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  const structureId = blockStructureId(fieldId);
  const structure = state.structures.find(
    (candidate) => candidate.id === structureId,
  );
  // A block without its NAV structure cannot be settled: posting a zero amount
  // is rejected by the ledger and would surface as a harness throw.
  if (structure === undefined) {
    return {
      ok: false,
      code: 'UNKNOWN_STRUCTURE',
      data: { fieldId, structureId },
    };
  }
  // The structure is the block's collateral; cashing it out without a lender
  // release is the same covenant sale every other outlet refuses.
  const lien = lienSaleGuard(
    state.programsState?.applications ?? [],
    structureId,
  );
  if (!lien.allowed) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: {
        fieldId,
        structureId,
        reason: lien.reason,
        enablingTool: 'pay_off_lien',
      },
    };
  }
  // Salvage tracks the NAV actually carried: the structure's resale value has
  // already been written down by nightly wear. Crediting the undepreciated
  // establishment cost would mint cash above the removed asset basis.
  const carriedSalvageCents = Math.max(0, structure.resaleValueCents);
  // The NAV basis is the value `computeNav` actually carries (full basis less
  // the condition write-down), so a storm-damaged block cannot report a
  // haircut that includes the damage twice.
  const navBasisCents = structureCarriedNavCents(structure);
  const sameYearRemovalChargeCents = blockSameYearRemovalChargeCents(
    block,
    field,
    clock.yearIndex,
    carriedSalvageCents,
  );
  const salvageValueCents = carriedSalvageCents - sameYearRemovalChargeCents;
  const removedDiseasePct = Math.max(
    0,
    Math.min(100, block.diseasePressurePct ?? 0),
  );
  const fields = state.fields.map((candidate) => {
    if (candidate.id !== fieldId) return candidate;
    const { perennialBlock: _removed, ...rest } = candidate;
    void _removed;
    // The priced exit leaves a bounded history row so a replant can price the
    // orchard_replant host-group pressure; a clean block records zero and keeps
    // the successor exactly neutral. No extra posting: salvage is the one exit.
    const history = [
      ...(candidate.fieldHistory ?? []),
      {
        cropId: block.cropId,
        yearIndex: clock.yearIndex,
        yieldPerAcre: 0,
        diseasePressurePct: removedDiseasePct,
      },
    ].slice(-4);
    return {
      ...rest,
      fieldHistory: history,
      lastPerennialRemovalYearIndex: clock.yearIndex,
    };
  });
  const ledger =
    salvageValueCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Perennial block removal: ${block.cropId} on ${fieldId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: salvageValueCents,
            },
            {
              accountId: 'equipment',
              direction: 'credit',
              amountCents: salvageValueCents,
            },
          ],
        )
      : state.ledger;
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      structures: state.structures.filter(
        (candidate) => candidate.id !== structureId,
      ),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      fieldId,
      cropId,
      salvageValueCents,
      salvageBasis: 'structure-resale',
      navBasisCents,
      removalHaircutCents: Math.max(0, navBasisCents - salvageValueCents),
      sameYearRemovalChargeCents,
      removedStructureId: structureId,
      removedDiseasePct,
    },
  };
}

/** Whole-field quality multiplier from perennial management (1 when absent). */
export function perennialBlockFactor(
  field: FieldState,
  clock: SimClock,
  seed: string,
): number {
  const block = field.perennialBlock;
  if (block === undefined) return 1;
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return 1;
  const age = Math.max(1, clock.yearIndex - block.establishedYearIndex + 1);
  let factor = 0.25 + age / (profile.bearingAgeYears * 1.5);
  const pruneSeason = careSeasonStartYear(
    clock.day,
    profile.dormantStartDay,
    profile.dormantEndDay,
    clock.yearIndex,
  );
  if (lastPruneSeasonStartYear(block, profile) !== pruneSeason) factor *= 0.85;
  const thinnedThisYear = block.lastThinYearIndex === clock.yearIndex;
  const storedLoad = block.cropLoadPct ?? profile.targetCropLoadPct;
  const load = thinnedThisYear
    ? storedLoad
    : Math.max(
        storedLoad,
        profile.targetCropLoadPct + UNTHINNED_CROP_LOAD_UPLIFT_PCT,
      );
  if (load > profile.targetCropLoadPct) {
    factor *= 1 - Math.min(0.25, (load - profile.targetCropLoadPct) * 0.005);
  }
  // Persisted winter injury drags bearing until the paid prune recovery
  // clears it. Skipped years are history, never the biennial mean or slot.
  const frostInjuryPct = Math.max(0, Math.min(100, block.frostInjuryPct ?? 0));
  if (frostInjuryPct > 0) {
    factor *= 1 - Math.min(0.5, frostInjuryPct / 100);
  }
  // Persisted stand disease drags bearing through the published health factor;
  // no disease stamp means health 1 and an exactly neutral multiplier.
  factor *= perennialBlockHealthFactor(blockStandHealth01(block));
  // Dormancy-breaking chill: once a full dormant season has closed after the
  // block was established, persisted chilling hours below the profile
  // requirement lower the factor (a warm winter is a real yield risk). A fully
  // chilled winter and a legacy block without a chill stamp are neutral.
  const chillSeasonStartYear = perennialChillSeasonStartYear(
    clock.day,
    profile,
    clock.yearIndex,
  );
  const dormantSeasonElapsedDays =
    clock.day >= profile.dormantStartDay
      ? clock.day - profile.dormantStartDay
      : DAYS_PER_CROP_YEAR - profile.dormantStartDay + clock.day;
  const establishedOrdinal =
    block.establishedYearIndex * DAYS_PER_CROP_YEAR + block.establishedDay;
  const chillSeasonStartOrdinal =
    chillSeasonStartYear * DAYS_PER_CROP_YEAR + profile.dormantStartDay;
  const chillSeasonClosed =
    dormantSeasonElapsedDays >= perennialDormantWindowDays(profile);
  const chillHours =
    block.chillSeasonStartYear === chillSeasonStartYear
      ? block.chillHoursAccumulated
      : undefined;
  if (
    profile.chillHours > 0 &&
    chillSeasonClosed &&
    establishedOrdinal <= chillSeasonStartOrdinal &&
    chillHours !== undefined
  ) {
    const chillRatio = Math.min(
      1,
      Math.max(0, chillHours) / profile.chillHours,
    );
    factor *= Math.max(CHILL_SHORTFALL_MIN_FACTOR, chillRatio);
  }
  const history = block.yieldHistory.filter(
    (entry) => entry.advisory !== true && entry.skipped !== true,
  );
  if (profile.biennialStrength > 0 && history.length >= 2) {
    const last = history.at(-1)?.score ?? 0;
    const mean =
      history.reduce((sum, entry) => sum + entry.score, 0) / history.length;
    if (last > mean) factor *= 1 - profile.biennialStrength;
  }
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    'night',
    'perennial',
    field.id,
  );
  const noise = uniform(seed, 'agronomy.yield_noise', clock.day, phase, 0);
  factor *= 0.97 + noise * 0.03;
  return Math.round(Math.max(0.6, Math.min(1.2, factor)) * 1000) / 1000;
}

/**
 * Compact block view for field status and observations. Purpose: a pure block
 * field has no annual crop stand, so age/crop load must be disclosed from the
 * block seam itself. Owner: perennial-blocks. Sync: age and years-to-bearing
 * use the same clock arithmetic as `get_perennial_status`; no block means no
 * view.
 */
export function perennialBlockView(
  state: FarmState,
  field: FieldState,
):
  | {
      readonly cropId: PerennialCropId;
      readonly ageYears: number;
      readonly yearsToBearing: number;
      /** Planted block area in acres (defaults to the whole field). */
      readonly blockAcres: number;
      /** Crop-year index in which the block first bears (`est + bearingAge - 1`). */
      readonly bearingYearIndex: number;
      readonly trainingSystem: string;
      /** Yield multiplier published for the block's training system. */
      readonly trainingSystemYieldFactor: number;
      readonly cropLoadPct: number;
      /** Engine target the thin decision is scored against. */
      readonly targetCropLoadPct: number;
      /** Published dormancy-breaking chill requirement for this crop profile. */
      readonly chillRequiredHours: number;
      /** Chilling hours accumulated in the current dormant season. */
      readonly chillAccumulatedHours: number;
      /** True only once the engine's harvest bearing gate would admit a crop. */
      readonly bearing: boolean;
      /** Undepreciated establishment cost carried as a NAV-bearing asset, cents. */
      readonly netBookValueCents: number;
      /** Resale value of the block's `PERENNIAL-<fieldId>` NAV structure, cents. */
      readonly structureValueCents: number;
      /** True when the bearing year, yield and price are plan estimates. */
      readonly provisional?: boolean;
      /** Constant id of the provisional estimate, for the disclosure text. */
      readonly provisionalConstantId?: string;
      /** Haircut the engine applies to the provisional value, percent. */
      readonly provisionalHaircutPct?: number;
      /** Plain-language limitation of the provisional profile. */
      readonly provisionalLimitation?: string;
      readonly standHealthPct: number;
      readonly diseasePressurePct: number;
      /** Persisted frost/winter injury 0..100. */
      readonly frostInjuryPct: number;
      readonly lastPruneYearIndex: number | null;
      readonly lastThinYearIndex: number | null;
      readonly nextTool: string;
      readonly nextHarvestYearIndex: number;
      /** Scored run horizon in crop years, from the shared calendar. */
      readonly horizonYears: number;
      /** Whether the run horizon reaches the first bearing year. */
      readonly bearsWithinHorizon: boolean;
      /** Biennial over-crop penalty, percent of the following year's yield. */
      readonly biennialStrengthPct: number;
      /** Dormant prune window, inclusive crop-year days. */
      readonly pruneStartDay: number;
      readonly pruneEndDay: number;
      /** True while today falls inside the dormant prune window. */
      readonly pruneWindowOpen: boolean;
      /** First day the next prune window is open; null while it is open now. */
      readonly pruneNextOpenDay: number | null;
      /** Crop-year index the next prune window opens in. */
      readonly pruneNextOpenYearIndex: number;
      /** True until the block has been pruned for the current dormant season. */
      readonly pruneDue: boolean;
      /** Fruit-thinning window, inclusive crop-year days. */
      readonly thinStartDay: number;
      readonly thinEndDay: number;
      /** True while today falls inside the fruit-thinning window. */
      readonly thinWindowOpen: boolean;
      /** First day the next thin window is open; null while it is open now. */
      readonly thinNextOpenDay: number | null;
      /** Crop-year index the next thin window opens in. */
      readonly thinNextOpenYearIndex: number;
      /** True until the block has been thinned for the current crop year. */
      readonly thinDue: boolean;
      /** Per-acre establishment cost from the crop profile, cents. */
      readonly establishmentCostCentsPerAcre: number;
      /** Bearing-year gross revenue per acre at profile yield and price, cents. */
      readonly bearingGrossRevenueCentsPerAcre: number;
      /** Per-acre annual care cost (prune + thin) from the crop profile, cents. */
      readonly annualCareCostCentsPerAcre: number;
      /** Bearing-year gross revenue per acre less annual care, cents. */
      readonly bearingNetRevenueCentsPerAcre: number;
      /**
       * Crop years from establishment to repay the establishment cost: the
       * juvenile years before first bearing plus ceil(establishment / (bearing
       * gross - annual care)). A block cannot repay on gross alone.
       */
      readonly paybackYears: number;
      /** Whether payback lands after the scored run horizon. */
      readonly paybackBeyondHorizon: boolean;
      /** Salvage, NAV basis and haircut a block removal would settle. */
      readonly removal?: PerennialBlockRemovalPreview;
    }
  | undefined {
  const block = field.perennialBlock;
  if (block === undefined) return undefined;
  const cropId = block.cropId as PerennialCropId;
  const profile = PERENNIAL_PROFILES[cropId];
  if (profile === undefined) return undefined;
  const ageYears = state.clock.yearIndex - block.establishedYearIndex + 1;
  const lastPrune = block.lastPruneYearIndex;
  const lastThin = block.lastThinYearIndex;
  const yearsToBearing = Math.max(0, profile.bearingAgeYears - ageYears);
  const horizonYears = perennialRunHorizonYears(state);
  const bearingYearIndex =
    block.establishedYearIndex + profile.bearingAgeYears - 1;
  const bearsWithinHorizon = perennialBearsWithinHorizon(
    block,
    profile,
    horizonYears,
    state.clock.yearIndex,
  );
  // Mirror harvestBlock's gate: a block established this crop year cannot be
  // harvested until the establishment day has passed, even at bearing age.
  const bearing =
    yearsToBearing === 0 &&
    !(
      state.clock.yearIndex === block.establishedYearIndex &&
      state.clock.day <= block.establishedDay
    );
  // Current dormant-season chill: prefer the persisted Night-accumulated
  // stamp and fall back to the stateless estimate for legacy blocks.
  const chillSeasonStartYear = perennialChillSeasonStartYear(
    state.clock.day,
    profile,
    state.clock.yearIndex,
  );
  const chillAccumulatedHours =
    block.chillSeasonStartYear === chillSeasonStartYear &&
    block.chillHoursAccumulated !== undefined
      ? Math.round(Math.max(0, block.chillHoursAccumulated) * 10) / 10
      : perennialChillAccumulatedHours(field, block, profile, state.clock);
  const trainingSystem = isTrainingSystem(block.trainingSystem)
    ? block.trainingSystem
    : 'open_center';
  const blockAcres = perennialBlockAcres(field, block);
  const netBookValueCents = perennialBlockValueCents(
    field,
    cropId,
    trainingSystem,
    blockAcres,
  );
  const blockStructure = state.structures.find(
    (candidate) => candidate.id === blockStructureId(field.id),
  );
  const structureValueCents =
    blockStructure !== undefined &&
    Number.isFinite(blockStructure.resaleValueCents)
      ? blockStructure.resaleValueCents
      : netBookValueCents;
  const estimateHaircutPct =
    cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
      ? fastBearingProvisionalHaircutPct()
      : 0;
  const estimateQualityFactor =
    cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
      ? FIRST_BEARING_QUALITY_FACTOR
      : 1;
  // The bearing readout is the value the harvest path can actually settle: a
  // provisional crop is discounted by its published haircut and the
  // deterministic first-bearing age factor. Calibrated profiles are 1/1.
  const bearingGrossRevenueCentsPerAcre = Math.round(
    profile.yieldLbPerAcreAtBearing *
      profile.priceCentsPerLb *
      estimateQualityFactor *
      (1 - estimateHaircutPct / 100),
  );
  // Payback is measured in crop years from establishment and prices the
  // annual prune + thin care against each bearing year: gross revenue alone
  // understates the real break-even by the juvenile years and the care cost.
  const annualCareCostCentsPerAcre = Math.round(
    profile.pruneCostCentsPerAcre + profile.thinCostCentsPerAcre,
  );
  const bearingNetRevenueCentsPerAcre = Math.max(
    0,
    bearingGrossRevenueCentsPerAcre - annualCareCostCentsPerAcre,
  );
  const juvenileYears = Math.max(0, profile.bearingAgeYears - 1);
  const paybackYears =
    bearingNetRevenueCentsPerAcre > 0
      ? juvenileYears +
        Math.ceil(
          profile.establishmentCostCentsPerAcre / bearingNetRevenueCentsPerAcre,
        )
      : horizonYears + 1;
  const paybackBeyondHorizon = paybackYears > horizonYears;
  const harvestedThisYear = block.yieldHistory.some(
    (entry) =>
      entry.year === state.clock.yearIndex &&
      entry.advisory !== true &&
      entry.skipped !== true,
  );
  const day = state.clock.day;
  const yearIndex = state.clock.yearIndex;
  const pruneWindowOpen = inWindow(
    day,
    profile.dormantStartDay,
    profile.dormantEndDay,
  );
  const pruneNext = nextWindowOpen(
    day,
    profile.dormantStartDay,
    profile.dormantEndDay,
    yearIndex,
  );
  const thinWindowOpen = inWindow(
    day,
    profile.thinStartDay,
    profile.thinEndDay,
  );
  const thinNext = nextWindowOpen(
    day,
    profile.thinStartDay,
    profile.thinEndDay,
    yearIndex,
  );
  const pruneDue =
    lastPruneSeasonStartYear(block, profile) !==
    careSeasonStartYear(
      day,
      profile.dormantStartDay,
      profile.dormantEndDay,
      yearIndex,
    );
  const thinDue = lastThin !== yearIndex;
  const removal = perennialBlockRemovalPreview(state, field);
  return {
    cropId,
    ageYears,
    yearsToBearing,
    blockAcres,
    bearingYearIndex,
    trainingSystem: block.trainingSystem,
    trainingSystemYieldFactor:
      TRAINING_SYSTEM_FACTORS[trainingSystem]?.yieldFactor ?? 1,
    horizonYears,
    bearsWithinHorizon,
    biennialStrengthPct: Math.round(profile.biennialStrength * 100),
    pruneStartDay: profile.dormantStartDay,
    pruneEndDay: profile.dormantEndDay,
    pruneWindowOpen,
    pruneNextOpenDay: pruneWindowOpen ? null : pruneNext.nextOpenDay,
    pruneNextOpenYearIndex: pruneNext.nextOpenYearIndex,
    pruneDue,
    thinStartDay: profile.thinStartDay,
    thinEndDay: profile.thinEndDay,
    thinWindowOpen,
    thinNextOpenDay: thinWindowOpen ? null : thinNext.nextOpenDay,
    thinNextOpenYearIndex: thinNext.nextOpenYearIndex,
    thinDue,
    establishmentCostCentsPerAcre: profile.establishmentCostCentsPerAcre,
    bearingGrossRevenueCentsPerAcre,
    annualCareCostCentsPerAcre,
    bearingNetRevenueCentsPerAcre,
    paybackYears,
    paybackBeyondHorizon,
    cropLoadPct: block.cropLoadPct ?? profile.targetCropLoadPct,
    targetCropLoadPct: profile.targetCropLoadPct,
    chillRequiredHours: profile.chillHours,
    chillAccumulatedHours,
    bearing,
    netBookValueCents,
    structureValueCents,
    ...(cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
      ? {
          provisional: true,
          provisionalConstantId: FAST_BEARING_PERENNIAL_PROVISIONAL.constantId,
          provisionalHaircutPct: fastBearingProvisionalHaircutPct(),
          provisionalLimitation: FAST_BEARING_PERENNIAL_PROVISIONAL.limitation,
        }
      : {}),
    standHealthPct: Math.round(blockStandHealth01(block) * 100),
    diseasePressurePct: Math.max(
      0,
      Math.min(100, block.diseasePressurePct ?? 0),
    ),
    frostInjuryPct: Math.max(0, Math.min(100, block.frostInjuryPct ?? 0)),
    lastPruneYearIndex: lastPrune ?? null,
    lastThinYearIndex: lastThin ?? null,
    // A juvenile block cannot harvest, so it is told to advance the clock
    // instead of being sent to a guaranteed NOT_BEARING rejection.
    nextTool:
      lastPruneSeasonStartYear(block, profile) !==
      careSeasonStartYear(
        state.clock.day,
        profile.dormantStartDay,
        profile.dormantEndDay,
        state.clock.yearIndex,
      )
        ? 'prune_perennial_block'
        : lastThin !== state.clock.yearIndex
          ? 'thin_perennial_fruit'
          : bearing && !harvestedThisYear
            ? 'harvest_perennial_block'
            : 'advance_one_day',
    nextHarvestYearIndex: bearing
      ? harvestedThisYear
        ? state.clock.yearIndex + 1
        : state.clock.yearIndex
      : block.establishedYearIndex + profile.bearingAgeYears - 1,
    ...(removal === undefined ? {} : { removal }),
  };
}

/** Salvage, NAV basis and haircut a block removal would settle, from state. */
export interface PerennialBlockRemovalPreview {
  readonly structureId: string;
  readonly salvageValueCents: number;
  readonly salvageBasis: 'structure-resale';
  readonly navBasisCents: number;
  readonly removalHaircutCents: number;
  readonly sameYearRemovalChargeCents: number;
}

export function perennialBlockRemovalPreview(
  state: FarmState,
  field: FieldState,
): PerennialBlockRemovalPreview | undefined {
  const block = field.perennialBlock;
  if (block === undefined) return undefined;
  const structureId = blockStructureId(field.id);
  const structure = state.structures.find(
    (candidate) => candidate.id === structureId,
  );
  if (structure === undefined) return undefined;
  const carriedSalvageCents = Math.max(0, structure.resaleValueCents);
  const navBasisCents = structureCarriedNavCents(structure);
  const sameYearRemovalChargeCents = blockSameYearRemovalChargeCents(
    block,
    field,
    state.clock.yearIndex,
    carriedSalvageCents,
  );
  const salvageValueCents = carriedSalvageCents - sameYearRemovalChargeCents;
  return {
    structureId,
    salvageValueCents,
    salvageBasis: 'structure-resale',
    navBasisCents,
    removalHaircutCents: Math.max(0, navBasisCents - salvageValueCents),
    sameYearRemovalChargeCents,
  };
}

/**
 * Live quality factor for a pure block field. Purpose: `agronomy.ts` can only
 * reach `perennialBlockFactor` through an annual crop stand, which a dedicated
 * block never has; this wrapper makes the care/load/biennial factor observable
 * and is the single settlement consumer in `harvestBlock`. Owner:
 * perennial-blocks. Sync: returns exactly 1 when the field has no block.
 */
export function perennialQualityFactorForField(
  state: FarmState,
  field: FieldState,
  seed = 'farmbench',
): number {
  if (field.perennialBlock === undefined) return 1;
  return perennialBlockFactor(field, state.clock, seed);
}

/**
 * Days past the end of an inclusive wrap-around window, zero while inside it
 * or before it opens. A day before a plain window's start is not late.
 */
function daysPastWindow(day: number, start: number, end: number): number {
  if (start <= end) return day > end ? day - end : 0;
  return day > end && day < start ? day - end : 0;
}

/**
 * Late days for an unperformed care action: zero while the window is open or
 * before it opens, and zero when the window closed before the block existed
 * (a freshly established block cannot be overdue for an earlier season).
 */
function blockLateDays(
  day: number,
  start: number,
  end: number,
  block: PerennialBlockState,
  yearIndex: number,
): number {
  const raw = daysPastWindow(day, start, end);
  if (raw <= 0) return 0;
  const closeOrdinal = yearIndex * DAYS_PER_CROP_YEAR + end;
  const establishedOrdinal =
    block.establishedYearIndex * DAYS_PER_CROP_YEAR + block.establishedDay;
  return establishedOrdinal > closeOrdinal ? 0 : raw;
}

/**
 * Next opening of a care window. A day before a plain window's start, or
 * between the end and start of a wrap window, reopens later in the same year;
 * only a plain window that has fully passed reopens next year.
 */
function nextWindowOpen(
  day: number,
  startDay: number,
  endDay: number,
  yearIndex: number,
): { readonly nextOpenDay: number; readonly nextOpenYearIndex: number } {
  // While the window is open today, the next opening is today: reporting the
  // start day reads as "closed" to an agent inside an open window.
  if (inWindow(day, startDay, endDay)) {
    return { nextOpenDay: day, nextOpenYearIndex: yearIndex };
  }
  const fullyPassed = startDay <= endDay && day > endDay;
  return {
    nextOpenDay: startDay,
    nextOpenYearIndex: fullyPassed ? yearIndex + 1 : yearIndex,
  };
}

/** Agent-visible alerts for overdue perennial work. */
export function perennialBlockAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly expectedWindow: {
    readonly startDay: number;
    readonly endDay: number;
  };
  readonly nextOpenDay: number;
  readonly nextOpenYearIndex: number;
  readonly enablingTool: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    expectedWindow: { readonly startDay: number; readonly endDay: number };
    nextOpenDay: number;
    nextOpenYearIndex: number;
    enablingTool: string;
  }[] = [];
  const day = state.clock.day;
  const yearIndex = state.clock.yearIndex;
  for (const field of state.fields) {
    const block = field.perennialBlock;
    if (block === undefined) continue;
    const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
    if (profile === undefined) continue;
    if (
      lastPruneSeasonStartYear(block, profile) !==
      careSeasonStartYear(
        day,
        profile.dormantStartDay,
        profile.dormantEndDay,
        yearIndex,
      )
    ) {
      const startDay = profile.dormantStartDay;
      const endDay = profile.dormantEndDay;
      const late = blockLateDays(day, startDay, endDay, block, yearIndex);
      const next = nextWindowOpen(day, startDay, endDay, yearIndex);
      alerts.push({
        id: `perennial:prune:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} needs dormant pruning (days ${startDay}-${endDay})${late > 0 ? `; ${late} day(s) late` : ''}`,
        severity: late > 30 ? 'high' : 'medium',
        expectedWindow: { startDay, endDay },
        nextOpenDay: next.nextOpenDay,
        nextOpenYearIndex: next.nextOpenYearIndex,
        enablingTool: 'prune_perennial_block',
      });
    }
    if (block.lastThinYearIndex !== yearIndex) {
      const startDay = profile.thinStartDay;
      const endDay = profile.thinEndDay;
      const late = blockLateDays(day, startDay, endDay, block, yearIndex);
      const next = nextWindowOpen(day, startDay, endDay, yearIndex);
      alerts.push({
        id: `perennial:thin:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} needs fruit thinning (days ${startDay}-${endDay})${late > 0 ? `; ${late} day(s) late` : ''}`,
        severity: late > 0 ? 'medium' : 'low',
        expectedWindow: { startDay, endDay },
        nextOpenDay: next.nextOpenDay,
        nextOpenYearIndex: next.nextOpenYearIndex,
        enablingTool: 'thin_perennial_fruit',
      });
    }
    // Winter-injury alert: persisted damage drags bearing until the paid
    // dormant-prune recovery clears it; removal is the block-level exit.
    const injuryPct = Math.max(0, Math.min(100, block.frostInjuryPct ?? 0));
    if (injuryPct > 0) {
      const next = nextWindowOpen(
        day,
        profile.dormantStartDay,
        profile.dormantEndDay,
        yearIndex,
      );
      alerts.push({
        id: `perennial:frost:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} carries ${injuryPct}% winter injury; prune to recover or remove the block`,
        severity: injuryPct >= 50 ? 'high' : 'medium',
        expectedWindow: {
          startDay: profile.dormantStartDay,
          endDay: profile.dormantEndDay,
        },
        nextOpenDay: next.nextOpenDay,
        nextOpenYearIndex: next.nextOpenYearIndex,
        enablingTool: 'prune_perennial_block',
      });
    }
    // Disease alert: persisted stand disease drags bearing and carries into a
    // replant through the orchard_replant host group. The priced exit is paid
    // removal at resale followed by a priced replant; clean blocks are silent.
    const diseasePct = Math.max(
      0,
      Math.min(100, block.diseasePressurePct ?? 0),
    );
    if (diseasePct > 0) {
      alerts.push({
        id: `perennial:disease:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} carries ${diseasePct}% stand disease; remove at resale and replant to clear orchard_replant pressure`,
        severity: diseasePct >= 50 ? 'high' : 'medium',
        expectedWindow: { startDay: 1, endDay: 365 },
        nextOpenDay: day,
        nextOpenYearIndex: yearIndex,
        enablingTool: 'remove_perennial_block',
      });
    }
    // Unharvested-year alert: a bearing block with no real harvest record this
    // year needs a harvest, or the gap is marked skipped at the next harvest.
    const isBearingAge =
      yearIndex - block.establishedYearIndex + 1 >= profile.bearingAgeYears;
    const harvestedThisYear = block.yieldHistory.some(
      (entry) =>
        entry.year === yearIndex &&
        entry.advisory !== true &&
        entry.skipped !== true,
    );
    if (isBearingAge && !harvestedThisYear && day > profile.thinEndDay) {
      alerts.push({
        id: `perennial:harvest:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} has no harvest recorded for year ${yearIndex}; harvest the block before the season closes`,
        severity: 'medium',
        expectedWindow: { startDay: profile.thinEndDay, endDay: 365 },
        nextOpenDay: profile.thinEndDay,
        nextOpenYearIndex: yearIndex,
        enablingTool: 'harvest_perennial_block',
      });
    }
  }
  return alerts;
}
