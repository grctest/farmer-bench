/**
 * Forage enterprise: weather-driven hay making, storage and feed budgeting. The
 * seam is optional (unused runs keep their hashes), and baled lots mint ordinary
 * `hay` inventory so ration paths consume them without a parallel feed economy.
 */

import alfalfaCropCatalog from '../catalog/data/crops/alfalfa.json' with {
  type: 'json',
};
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import {
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import {
  canonicalForageInventoryLotId,
  canonicalForageLotId,
  uniqueNoticeId,
} from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import { acresToHectares } from '../core/units.ts';
import {
  balerCalibrationLossPct,
  baleSettingsQuantityFactor,
  calibrationOverdue,
} from './calibration.ts';
import type { SimClock } from './clock.ts';
import { harvestQualityOverlay } from './crop-quality.ts';
import { droughtActiveForState } from './events.ts';
import {
  FORAGE_STORAGE,
  FORAGE_STORAGE_CAPACITY_KG,
  FORAGE_TEST_TURNAROUND_DAYS,
  type ForageStorageId,
  forageMoistureSpoilageMultiplier,
  forageSafeMoistureMaxPct,
  isForageStorageId,
  WET_BALING_SEVERE_MOISTURE_PCT,
} from './forage-constants.ts';
import { foragePriceFactor } from './harvest.ts';
import {
  applyBaleGradeCap,
  baleMustinessGradeCap,
  estimateHayHarvestMoisturePct,
} from './harvest-moisture.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { HERD_HOUSING_CAPS } from './livestock-constants.ts';
import {
  dailyForageAllowanceKgPerHead,
  storedForageRationKgPerHead,
} from './livestock-nutrition.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from './livestock-reserves.ts';
import type { CropStand } from './phenology.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { NoticeState } from './state/record-state.ts';
import type { FarmState } from './state/types.ts';
import {
  consumeInventoryQuantity,
  siloHeatingRisk,
  storageCapacityAvailable,
} from './storage-logistics.ts';
import type { ForecastInterval } from './weather.ts';
import { dailyWeather, forecastWeatherWithConfidence } from './weather.ts';

/** Alfalfa handling profile that publishes the safe-storage and cut bands. */
const ALFALFA_HANDLING = grainHandlingCatalog.profiles.find(
  (profile) => profile.crop_id === 'alfalfa',
);
export const FORAGE_EMERGENCY_FEED_LOT_PREFIX = 'FORAGE-EMERGENCY-FEED-';
/** Largest safe head-day budget; resolved lazily to avoid a module-init cycle. */
function maxForageBudgetHeadDays(): number {
  return (
    Math.floor(
      Number.MAX_SAFE_INTEGER /
        (Math.max(
          ...Object.keys(HERD_HOUSING_CAPS).map(dailyForageAllowanceKgPerHead),
        ) *
          NOMINAL_FEED_VALUE_CENTS_PER_KG),
    ) - 1
  );
}

// @lat: [[crops#Crops and soil#Forage enterprise]]
/**
 * Published forage crops with provisional yield and quality bands. Only
 * plantable catalog ids are eligible; moisture bands come from the catalog
 * handling profile, never a work-order argument. `cover_mix` bands are
 * provisional estimates.
 */
export const FORAGE_CROPS = {
  alfalfa: {
    label: 'Alfalfa',
    targetMoisturePct: ALFALFA_HANDLING?.safe_storage_moisture_pct?.max ?? 18,
    safeMoistureBandPct: [
      ALFALFA_HANDLING?.safe_storage_moisture_pct?.min ?? 15,
      ALFALFA_HANDLING?.safe_storage_moisture_pct?.max ?? 18,
    ] as const,
    cutMoistureBandPct: [
      ALFALFA_HANDLING?.typical_harvest_moisture_pct?.min ?? 20,
      ALFALFA_HANDLING?.typical_harvest_moisture_pct?.max ?? 30,
    ] as const,
    baseQuality: 92,
    // Catalog 6 t/ac split across the four published cut months (1.5 t/ac),
    // converted to kg/ha per cut so the forage seam shares the graded yield basis.
    yieldKgHa: 3_707,
  },
  cover_mix: {
    label: 'Cover mix',
    targetMoisturePct: 18,
    safeMoistureBandPct: [15, 18] as const,
    cutMoistureBandPct: [20, 30] as const,
    baseQuality: 70,
    yieldKgHa: 4_000,
  },
} as const;

/** One forage crop id. */
export type ForageCropId = keyof typeof FORAGE_CROPS;

/** True when a string names a published forage crop. */
export function isForageCropId(value: string): value is ForageCropId {
  return Object.hasOwn(FORAGE_CROPS, value);
}

/**
 * Stands whose biomass uses the cover-mix handling profile. Only plantable
 * catalog crops belong here: `cover_mix` is the one catalog cover stand, so a
 * clover/vetch/cereal id could never match a real crop stand.
 */
const COVER_FORAGE_STANDS = new Set(['cover_mix']);

/** Catalog harvest calendar months per forage crop; empty means no month gate. */
const FORAGE_HARVEST_MONTHS: Readonly<Record<ForageCropId, readonly number[]>> =
  {
    alfalfa: (() => {
      const harvest = alfalfaCropCatalog.harvest as {
        readonly kind?: string;
        readonly months?: readonly number[];
      };
      return harvest.kind === 'months' && Array.isArray(harvest.months)
        ? [...harvest.months]
        : [];
    })(),
    cover_mix: [],
  };

/** Cuts permitted per crop year for a forage crop. */
function forageCutsPerYearForCrop(cropId: ForageCropId): number {
  if (cropId === 'alfalfa') {
    return Math.max(1, FORAGE_HARVEST_MONTHS.alfalfa.length);
  }
  return 1;
}

/** Cuts already taken on a field this crop year (all statuses). */
function forageCutsTakenThisYear(
  state: FarmState,
  fieldId: string,
  yearIndex: number,
): number {
  return (forageFor(state)?.fields ?? []).filter(
    (record) => record.fieldId === fieldId && record.cutYearIndex === yearIndex,
  ).length;
}

/**
 * Non-blocking harvest-calendar and stand-stage advisory for a forage cut. * Purpose: cutting a stand outside the catalog harvest months or while it is
 * still establishing is legal (hay is not gated like grain) but the agent
 * should see the timing risk before booking. Owner: engine/forage.
 */
export interface ForageHarvestAdvisory {
  readonly cropId: ForageCropId;
  readonly month: number;
  readonly harvestMonths: readonly number[];
  readonly inHarvestWindow: boolean;
  readonly stage: string | null;
  readonly stageAcceptable: boolean | null;
  readonly advisory: string | null;
}

export function forageHarvestAdvisory(
  state: FarmState,
  fieldId: string,
  cropId: ForageCropId,
): ForageHarvestAdvisory {
  const field = state.fields.find((item) => item.id === fieldId);
  const month = calendarDateFromRunDay(state.clock.day).month;
  const harvestMonths = FORAGE_HARVEST_MONTHS[cropId] ?? [];
  const inHarvestWindow =
    harvestMonths.length === 0 || harvestMonths.includes(month);
  const stage = field?.cropStand?.stage ?? null;
  const stageAcceptable =
    stage === null
      ? null
      : stage !== 'planted' && stage !== 'emergence' && stage !== 'vegetative';
  const notes: string[] = [];
  if (!inHarvestWindow) {
    notes.push(
      `month ${month} is outside the ${cropId} harvest months (${harvestMonths.join(', ')})`,
    );
  }
  if (stageAcceptable === false) {
    notes.push(`stand stage ${stage} is still establishing`);
  }
  return {
    cropId,
    month,
    harvestMonths,
    inHarvestWindow,
    stage,
    stageAcceptable,
    advisory: notes.length === 0 ? null : notes.join('; '),
  };
}

/** A forage profile must match a real forage stand or measured pasture biomass. */
function forageSourceMatches(
  stand: CropStand | undefined,
  cropId: ForageCropId,
): boolean {
  if (stand === undefined) return cropId === 'cover_mix';
  if (stand.stage === 'failed') return false;
  return cropId === 'alfalfa'
    ? stand.cropId === 'alfalfa'
    : COVER_FORAGE_STANDS.has(stand.cropId);
}

function forageStandYieldFraction(stand: CropStand): number {
  const maturityFraction =
    Number.isFinite(stand.gddAccrued) &&
    Number.isFinite(stand.gddTarget) &&
    stand.gddTarget > 0
      ? Math.max(0, Math.min(1, stand.gddAccrued / stand.gddTarget))
      : 0;
  const plantingFitness = Number.isFinite(stand.plantingFitness)
    ? Math.max(0, Math.min(1, stand.plantingFitness))
    : 0;
  return maturityFraction * plantingFitness;
}

export {
  FORAGE_STORAGE,
  FORAGE_STORAGE_CAPACITY_KG,
  type ForageStorageId,
  isForageStorageId,
};

/** Upper bound on the share of a combustion-risk lot lost in one Night. */
export const FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2;

/** Days between deterministic provenance quality steps for a damp lot. */
const FORAGE_DAMP_QUALITY_CADENCE_DAYS = 7;

/** Stored days after which a hay/silage lot raises an aging alert. */
export const FORAGE_AGING_ALERT_DAYS = 120;

/** Catalog severe-moisture gate above which baling risks combustion. */
export { WET_BALING_SEVERE_MOISTURE_PCT } from './forage-constants.ts';

/** Daily standing-forage share lost when a declared drought withers pasture. */
export const DROUGHT_WITHER_SHARE_PER_DAY = 0.02;

/** Standing grazed forage after a day of drought withering. */
export function witherGrazedForage(
  forageKgHa: number | undefined,
  drought: boolean,
): number {
  const standing = Math.max(0, forageKgHa ?? 0);
  if (!drought) return standing;
  return (
    Math.round(standing * (1 - DROUGHT_WITHER_SHARE_PER_DAY) * 1000) / 1000
  );
}

/**
 * Writes a bounded pasture acreage onto a field. Acres cannot exceed the
 * field's deeded area, so the grazing lever never invents land.
 */
export function setPastureAcres(
  state: FarmState,
  fieldId: string,
  acres: number,
): FarmState {
  const index = state.fields.findIndex((field) => field.id === fieldId);
  if (index < 0 || !Number.isFinite(acres) || acres < 0) return state;
  const bounded = Math.min(state.fields[index]?.acres ?? 0, acres);
  if (state.fields[index]?.pastureAcres === bounded) return state;
  return {
    ...state,
    fields: state.fields.map((field, fieldIndex) =>
      fieldIndex === index ? { ...field, pastureAcres: bounded } : field,
    ),
  };
}

/** Bounds on retained forage records. */
export const MAX_FORAGE_FIELDS = 24;
export const MAX_FORAGE_LOTS = 24;
// @lat: [[livestock-systems#Livestock systems#Forage test turnaround]]
export const MAX_FORAGE_TESTS = 24;

/** Lab cost and turnaround for a forage quality test. */
export const FORAGE_TEST_COST_CENTS = 800;
export { FORAGE_TEST_TURNAROUND_DAYS };

/** One field's current cutting/curing state. */
export interface ForageFieldRecord {
  readonly fieldId: string;
  readonly cropId: ForageCropId;
  readonly cutYearIndex: number;
  readonly cutDay: number;
  readonly cutAcres?: number | undefined;
  readonly cutYieldKgHa?: number | undefined;
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly rainHits: number;
  readonly status: 'curing' | 'ready' | 'baled';
}

/** One harvested forage lot with detailed provenance. */
export interface ForageLotRecord {
  readonly id: string;
  readonly inventoryLotId: string;
  readonly fieldId: string;
  readonly cropId: ForageCropId;
  readonly storageId: ForageStorageId;
  readonly harvestedYearIndex: number;
  readonly harvestedDay: number;
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly quantityKg: number;
  readonly valueCentsPerKg: number;
  readonly testedRfv?: number | undefined;
  readonly heatingRisk?: boolean | undefined;
  /** Nightly spontaneous-combustion draw probability, stamped at baling time. */
  readonly combustionRiskPct?: number | undefined;
  /** Applied early-cut/delay/rain pricing multiplier, kept for sale-side truth. */
  readonly foragePriceFactor?: number | undefined;
  /** Persisted baler bale size/density the lot was made with. */
  readonly baleSettings?: {
    readonly size?: 'round' | 'square';
    readonly densityKgPerM3?: number;
  };
  /**
   * Sub-kilogram spoilage carried between Nights so a small lot decays at the
   * published monthly rate instead of flooring to zero loss forever.
   */
  readonly spoilageRemainderKg?: number | undefined;
  readonly unsaleable?: boolean | undefined;
  readonly depleted: boolean;
}

/** One bounded lab test with a seeded turnaround. */
export interface ForageTestRecord {
  readonly id: string;
  readonly lotId: string;
  readonly orderedYearIndex: number;
  readonly orderedDay: number;
  readonly resultDay: number;
  readonly rfv?: number | undefined;
}

/** Agent-authored winter feed budget. */
export interface ForageBudgetRecord {
  readonly targetHeadDays: number;
  readonly note: string;
  readonly setYearIndex: number;
  readonly setDay: number;
}

/** Optional farm-level forage state. */
export interface ForageState {
  readonly fields: readonly ForageFieldRecord[];
  readonly lots: readonly ForageLotRecord[];
  readonly tests: readonly ForageTestRecord[];
  readonly lotSequence?: number | undefined;
  readonly testSequence?: number | undefined;
  readonly budget?: ForageBudgetRecord | undefined;
}

/** Augmentation: forage state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly forage?: ForageState;
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    /** Lab-derived relative feed value; never a caller-supplied price mark. */
    readonly testedRfv?: number;
  }
}

/** Result of a forage action. */
export type ForageResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: Record<string, unknown> | undefined;
    };

/** Returns the forage seam, or undefined when unused. */
export function forageFor(state: FarmState): ForageState | undefined {
  return state.extendedSystems?.forage;
}

/**
 * Sale-block reason for a baled lot above the catalog severe-moisture band.
 * Hay-lot silo-heating refusal: a wet bale above 22% in warm holding refuses
 * at sale instead of only downgrading, sharing the grain/oilseed predicate.
 */
export function haySiloHeatingRisk(
  moisturePct: number | null | undefined,
  holdingHours: number,
): boolean {
  if (typeof moisturePct !== 'number' || !Number.isFinite(moisturePct)) {
    return false;
  }
  // Hay bales carry no temperature probe; the Night tick's warm-holding
  // assumption (25 C) applies, and above-22% bales refuse instead of only
  // downgrading. Shares the grain/oilseed predicate so notice and gate agree.
  return (
    moisturePct > WET_BALING_SEVERE_MOISTURE_PCT &&
    siloHeatingRisk(moisturePct, 25, holdingHours)
  );
}

export function forageLotSaleBlockReason(
  state: FarmState,
  inventoryLotId: string,
): string | null {
  const lot = forageFor(state)?.lots.find(
    (item) => item.inventoryLotId === inventoryLotId,
  );
  if (lot === undefined || lot.depleted) return null;
  const holdingHours =
    Math.max(
      0,
      (state.clock.yearIndex - lot.harvestedYearIndex) * 365 +
        state.clock.day -
        lot.harvestedDay,
    ) * 24;
  if (
    lot.unsaleable === true ||
    lot.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT ||
    haySiloHeatingRisk(lot.moisturePct, holdingHours)
  ) {
    return 'WET_BALING_COMBUSTION_RISK';
  }
  return null;
}

/** Whether this field's crop stand was already cut for forage this crop-year. */
export function forageFieldCutThisYear(
  state: FarmState,
  fieldId: string,
  cropStandId: string,
  yearIndex: number,
): boolean {
  return (
    forageFor(state)?.fields.some(
      (record) =>
        record.fieldId === fieldId &&
        record.cutYearIndex === yearIndex &&
        (record.cropId === cropStandId ||
          (record.cropId === 'cover_mix' &&
            COVER_FORAGE_STANDS.has(cropStandId))),
    ) ?? false
  );
}

/** Replaces the forage seam while keeping all other extended seams. */
function withForage(state: FarmState, forage: ForageState): FarmState {
  const current = forageFor(state);
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        ...forage,
        ...(forage.lotSequence === undefined &&
        current?.lotSequence !== undefined
          ? { lotSequence: current.lotSequence }
          : {}),
        ...(forage.testSequence === undefined &&
        current?.testSequence !== undefined
          ? { testSequence: current.testSequence }
          : {}),
      },
    },
  };
}

/** Posts a balanced cost to one expense account and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: string,
): FarmState {
  if (costCents <= 0) return state;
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

export interface ForageCuttableStand {
  readonly fieldId: string;
  readonly cropId: ForageCropId;
  readonly acres: number;
  readonly standingKgHa: number;
  readonly source: 'pasture' | 'stand';
  readonly enablingTool: 'manage_forage';
  readonly operation: 'mow_forage';
  readonly harvestWindow: ForageHarvestAdvisory;
}

/**
 * Fields a mow can legally start on right now. Purpose: the status read can
 * name the cover-mix/pasture route before any windrow exists, so an agent
 * without an alfalfa stand still sees a reachable cut. Owner: engine/forage.
 */
export function forageCuttableStands(
  state: FarmState,
): readonly ForageCuttableStand[] {
  const live = (forageFor(state)?.fields ?? []).filter(
    (record) => record.status !== 'baled',
  );
  const stands: ForageCuttableStand[] = [];
  for (const field of state.fields) {
    const stand = field.cropStand;
    let cropId: ForageCropId | null = null;
    let acres = 0;
    if (stand === undefined) {
      const pasture = field.pastureAcres ?? 0;
      if (
        pasture > 0 &&
        Number.isFinite(field.forageKgHa) &&
        (field.forageKgHa ?? 0) > 0
      ) {
        cropId = 'cover_mix';
        acres = pasture;
      }
    } else if (
      stand.stage !== 'failed' &&
      (stand.cropId === 'alfalfa' || COVER_FORAGE_STANDS.has(stand.cropId))
    ) {
      cropId = stand.cropId === 'alfalfa' ? 'alfalfa' : 'cover_mix';
      acres = field.acres;
    }
    if (cropId === null || acres <= 0) continue;
    if (
      forageCutsTakenThisYear(state, field.id, state.clock.yearIndex) >=
      forageCutsPerYearForCrop(cropId)
    ) {
      continue;
    }
    if (
      live.some(
        (record) =>
          record.fieldId === field.id ||
          (record.cutYearIndex === state.clock.yearIndex &&
            record.fieldId === field.id),
      )
    ) {
      continue;
    }
    stands.push({
      fieldId: field.id,
      cropId,
      acres,
      standingKgHa: Math.max(0, field.forageKgHa ?? 0),
      source: stand === undefined ? 'pasture' : 'stand',
      enablingTool: 'manage_forage',
      operation: 'mow_forage',
      harvestWindow: forageHarvestAdvisory(state, field.id, cropId),
    });
  }
  return stands;
}

/**
 * Clears a ruined windrow with no hay lot. Purpose: an over-rained windrow
 * currently can only be baled or abandoned; this gives the agent a resumable
 * disposal path that frees the field record without minting inventory.
 */
export function discardForageWindrow(
  state: FarmState,
  fieldId: string,
): ForageResult {
  const current = forageFor(state);
  const index =
    current?.fields.findIndex(
      (item) => item.fieldId === fieldId && item.status !== 'baled',
    ) ?? -1;
  if (current === undefined || index < 0) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  return {
    ok: true,
    state: withForage(state, {
      fields: current.fields.filter((_, itemIndex) => itemIndex !== index),
      lots: current.lots,
      tests: current.tests,
      ...(current.budget === undefined ? {} : { budget: current.budget }),
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/** Starts a cut: standing forage becomes a curing windrow. */
export function forageCutBlockReason(
  state: FarmState,
  fieldId: string,
  cropId: string,
  acres: number,
  clock: SimClock,
): string | null {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return 'UNKNOWN_FIELD';
  if (!isForageCropId(cropId)) return 'UNKNOWN_PRODUCT';
  if (!Number.isFinite(acres) || acres <= 0) return 'VALIDATION_ERROR';
  const sourceAcres =
    field.cropStand === undefined ? (field.pastureAcres ?? 0) : field.acres;
  if (
    field.cropStand === undefined &&
    (!Number.isFinite(field.forageKgHa) || (field.forageKgHa ?? 0) <= 0)
  ) {
    return 'NO_FORAGE_STAND';
  }
  if (sourceAcres <= 0) return 'NO_FORAGE_STAND';
  if (acres > sourceAcres + 1e-9) return 'CAPACITY_EXCEEDED';
  if (!forageSourceMatches(field.cropStand, cropId)) {
    return 'NO_FORAGE_STAND';
  }
  if (
    field.cropStand !== undefined &&
    (!Number.isFinite(field.cropStand.cumulativeQuality) ||
      field.cropStand.cumulativeQuality <= 0 ||
      forageStandYieldFraction(field.cropStand) <= 0)
  ) {
    return 'NO_FORAGE_STAND';
  }
  const current = forageFor(state);
  const existingFields = current?.fields ?? [];
  if (
    forageCutsTakenThisYear(state, fieldId, clock.yearIndex) >=
    forageCutsPerYearForCrop(cropId)
  ) {
    return 'NO_FORAGE_STAND';
  }
  if (
    existingFields.some(
      (item) => item.fieldId === fieldId && item.status !== 'baled',
    )
  ) {
    return 'ALREADY_CONTAINED';
  }
  if (
    existingFields.filter((item) => item.status !== 'baled').length >=
    MAX_FORAGE_FIELDS
  ) {
    return 'RECORD_CAP_EXCEEDED';
  }
  return null;
}

/** Days of pre-cut weather the hay moisture model integrates. */
export const FORAGE_CUT_WEATHER_DAYS = 4;

/**
 * Projected baled mass (kg) for an upcoming mow: the same 0.85 recovery and
 * acres-to-hectares yield basis `baleForage` settles, read from the standing
 * stand. Purpose: storage capacity gates the mow order before a windrow is
 * ever created. Owner: engine/forage.
 */
export function forageProjectedMowBaleKg(
  state: FarmState,
  fieldId: string,
  cropId: ForageCropId,
  acres: number,
): number {
  if (!Number.isFinite(acres) || acres <= 0) return 0;
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return 0;
  const profile = FORAGE_CROPS[cropId];
  const cutYieldKgHa =
    field.cropStand === undefined
      ? Math.min(profile.yieldKgHa, Math.max(0, field.forageKgHa ?? 0))
      : profile.yieldKgHa * forageStandYieldFraction(field.cropStand);
  if (!Number.isFinite(cutYieldKgHa) || cutYieldKgHa <= 0) return 0;
  return Math.floor(acresToHectares(acres) * cutYieldKgHa * 0.85);
}

/**
 * Projected baled mass (kg) for an existing curing windrow on a rake order.
 * Purpose: the rake schedule reads the same storage gate as mowing.
 * Owner: engine/forage.
 */
export function forageProjectedWindrowBaleKg(
  windrow: Pick<ForageFieldRecord, 'cropId' | 'cutAcres' | 'cutYieldKgHa'>,
): number {
  const cutAcres = windrow.cutAcres ?? 0;
  const cutYieldKgHa =
    windrow.cutYieldKgHa ?? FORAGE_CROPS[windrow.cropId].yieldKgHa;
  if (
    !Number.isFinite(cutAcres) ||
    cutAcres <= 0 ||
    !Number.isFinite(cutYieldKgHa) ||
    cutYieldKgHa <= 0
  ) {
    return 0;
  }
  return Math.floor(acresToHectares(cutAcres) * cutYieldKgHa * 0.85);
}

/**
 * Weather-derived cut moisture inside the published cut band. Purpose: a cut
 * reads the last days of rain, heat and humidity instead of one day's RH, so
 * the advertised cut band is reachable and rain before the cut rewets it.
 * Owner: engine/forage. Sync: bands come from `FORAGE_CROPS`, the physics from
 * `estimateHayHarvestMoisturePct`.
 */
export function forageCutMoisturePct(
  seed: string,
  cutDay: number,
  cropId: ForageCropId,
): number {
  const profile = FORAGE_CROPS[cropId];
  const weatherDays = [];
  for (let back = FORAGE_CUT_WEATHER_DAYS - 1; back >= 0; back -= 1) {
    weatherDays.push(dailyWeather(seed, forageForecastDay(cutDay - back)));
  }
  return Math.round(
    estimateHayHarvestMoisturePct({
      idealMoisturePct: profile.safeMoistureBandPct[0],
      safeMoisturePct: profile.safeMoistureBandPct[1],
      typicalMoisturePct: profile.cutMoistureBandPct[1],
      weatherDays,
      relativeHumidityPct: weatherDays.map((day) => day.relativeHumidityPct),
    }),
  );
}

function beginForageCut(
  state: FarmState,
  fieldId: string,
  cropId: ForageCropId,
  acres: number,
  clock: SimClock,
  seed: string,
): ForageResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const blockReason = forageCutBlockReason(
    state,
    fieldId,
    cropId,
    acres,
    clock,
  );
  if (blockReason !== null) return { ok: false, state, code: blockReason };
  const current = forageFor(state);
  const existingFields = current?.fields ?? [];
  const fields = existingFields.filter((item) => item.status !== 'baled');
  const profile = FORAGE_CROPS[cropId];
  const standQuality = Math.max(
    0,
    Math.min(
      1,
      field.cropStand !== undefined &&
        Number.isFinite(field.cropStand.cumulativeQuality)
        ? field.cropStand.cumulativeQuality
        : 1,
    ),
  );
  const cutYieldKgHa =
    field.cropStand === undefined
      ? Math.min(profile.yieldKgHa, Math.max(0, field.forageKgHa ?? 0))
      : profile.yieldKgHa * forageStandYieldFraction(field.cropStand);
  if (cutYieldKgHa <= 0 || standQuality <= 0) {
    return { ok: false, state, code: 'NO_FORAGE_STAND' };
  }
  const moisturePct = forageCutMoisturePct(seed, clock.day, cropId);
  const record: ForageFieldRecord = {
    fieldId,
    cropId,
    cutYearIndex: clock.yearIndex,
    cutDay: clock.day,
    cutAcres: acres,
    cutYieldKgHa,
    moisturePct,
    qualityPct: Math.round(profile.baseQuality * standQuality),
    rainHits: 0,
    status: 'curing',
  };
  const sourceAcres =
    field.cropStand === undefined ? (field.pastureAcres ?? 0) : field.acres;
  const remainingForageKgHa =
    field.forageKgHa === undefined || sourceAcres <= 0
      ? undefined
      : Math.max(0, field.forageKgHa * Math.max(0, 1 - acres / sourceAcres));
  const grazedFields = state.fields.map((item) =>
    item.id === fieldId
      ? {
          ...item,
          ...(remainingForageKgHa === undefined
            ? {}
            : { forageKgHa: remainingForageKgHa }),
          lastForageCutYearIndex: clock.yearIndex,
          lastForageCutDay: clock.day,
        }
      : item,
  );
  return {
    ok: true,
    state: {
      ...withForage(state, {
        fields: [...fields, record],
        lots: current?.lots ?? [],
        tests: current?.tests ?? [],
        ...(current?.budget === undefined ? {} : { budget: current.budget }),
      }),
      fields: grazedFields,
    },
    data: { id: fieldId, costCents: 0 },
  };
}

/** Days of seed-based forecast a forage read publishes. */
export const FORAGE_FORECAST_HORIZON_DAYS = 7;

/** Wraps a crop-year day ordinal into 1..365 so a year-end read never throws. */
export function forageForecastDay(day: number): number {
  return (
    ((((day - 1) % DAYS_PER_CROP_YEAR) + DAYS_PER_CROP_YEAR) %
      DAYS_PER_CROP_YEAR) +
    1
  );
}

/** Confidence bands published beside one forecast day (central 80%). */
export interface ForageForecastConfidence {
  readonly tMaxC: ForecastInterval;
  readonly tMinC: ForecastInterval;
  readonly relativeHumidityPct: ForecastInterval;
  readonly precipMm: ForecastInterval;
}

/** One forecast day used to project a curing windrow. */
export interface ForageForecastDay {
  readonly day?: number;
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly relativeHumidityPct: number;
  readonly precipMm: number;
  readonly confidence?: ForageForecastConfidence;
}

/**
 * Bounded seed-based forage forecast. Purpose: one authority for the windrow
 * projection, the cut window and the pre-cut alerts so no caller can feed
 * exact future weather or an out-of-range day ordinal to `dailyWeather`.
 * Owner: engine/forage. Sync: every day is drawn through
 * `forecastWeatherWithConfidence`, so the published p10/p90 bands widen with
 * the forecast horizon instead of exposing the settlement weather.
 */
export function forageForecastDays(
  seed: string,
  clockDay: number,
  horizonDays: number = FORAGE_FORECAST_HORIZON_DAYS,
  climate?: FarmState['climate'],
  yearIndex = 0,
): readonly ForageForecastDay[] {
  const days: ForageForecastDay[] = [];
  for (let offset = 0; offset < horizonDays; offset += 1) {
    const targetDay = forageForecastDay(clockDay + offset);
    // The published forecast API prices a horizon of `targetDay - issuedDay`;
    // a wrapped year-end target keeps the widest horizon the calendar allows.
    const horizon = Math.min(offset, targetDay - 1);
    const forecast = forecastWeatherWithConfidence(
      seed,
      targetDay,
      horizon,
      targetDay - horizon,
      {
        ...(climate === undefined ? {} : { climate }),
        yearIndex,
      },
    );
    days.push({
      day: targetDay,
      tMaxC: forecast.point.tMaxC,
      tMinC: forecast.point.tMinC,
      relativeHumidityPct: forecast.point.relativeHumidityPct,
      precipMm: forecast.point.precipMm,
      confidence: {
        tMaxC: forecast.confidence.tMaxC,
        tMinC: forecast.confidence.tMinC,
        relativeHumidityPct: forecast.confidence.relativeHumidityPct,
        precipMm: forecast.confidence.precipMm,
      },
    });
  }
  return days;
}

/** Dry-optimistic and wet-pessimistic arms of a forecast confidence band. */
function forecastConfidenceArms(forecast: readonly ForageForecastDay[]): {
  readonly optimistic: readonly ForageForecastDay[];
  readonly pessimistic: readonly ForageForecastDay[];
} {
  const optimistic: ForageForecastDay[] = [];
  const pessimistic: ForageForecastDay[] = [];
  for (const day of forecast) {
    if (day.confidence === undefined) {
      optimistic.push(day);
      pessimistic.push(day);
      continue;
    }
    optimistic.push({
      ...day,
      tMaxC: day.confidence.tMaxC.p90,
      tMinC: day.confidence.tMinC.p90,
      relativeHumidityPct: day.confidence.relativeHumidityPct.p10,
      precipMm: day.confidence.precipMm.p10,
    });
    pessimistic.push({
      ...day,
      tMaxC: day.confidence.tMaxC.p10,
      tMinC: day.confidence.tMinC.p10,
      relativeHumidityPct: day.confidence.relativeHumidityPct.p90,
      precipMm: day.confidence.precipMm.p90,
    });
  }
  return { optimistic, pessimistic };
}

/** Drying a windrow gets on one day: the updater the Night cure and the cut window share. */
export function windrowDryingPctPerDay(weather: {
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly relativeHumidityPct: number;
}): number {
  return (
    Math.max(0, (weather.tMaxC + weather.tMinC) / 2 - 8) * 0.45 +
    (100 - weather.relativeHumidityPct) * 0.12
  );
}

/** One day of the curing model: the same drying, rain and quality step the Night pass runs. */
function cureWindrowDay(
  record: ForageFieldRecord,
  weather: ForageForecastDay,
): ForageFieldRecord {
  const drying = windrowDryingPctPerDay(weather);
  const rained = weather.precipMm > 1;
  const moisturePct = Math.round(
    Math.min(90, Math.max(12, record.moisturePct - drying + (rained ? 9 : 0))),
  );
  const rainHits = record.rainHits + (rained ? 1 : 0);
  const qualityPct = Math.max(
    35,
    Math.round(
      record.qualityPct - (rained ? 6 : 0) - (moisturePct > 30 ? 1 : 0),
    ),
  );
  const profile = FORAGE_CROPS[record.cropId];
  return {
    ...record,
    moisturePct,
    rainHits,
    qualityPct,
    status: moisturePct <= profile.safeMoistureBandPct[1] ? 'ready' : 'curing',
  };
}

/** Advances one curing windrow by a day of real weather. */
function advanceCuring(
  record: ForageFieldRecord,
  seed: string,
  day: number,
): ForageFieldRecord {
  return cureWindrowDay(record, dailyWeather(seed, day));
}

/** One windrow with its moisture band verdict and bale-window estimate. */
export interface ForageWindrowProjection {
  readonly fieldId: string;
  readonly cropId: ForageCropId;
  readonly status: ForageFieldRecord['status'];
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly rainHits: number;
  readonly cutDay: number;
  readonly cutAcres?: number;
  readonly daysCuring: number;
  readonly targetMoisturePct: number;
  readonly safeMoistureMinPct: number;
  readonly safeMoistureMaxPct: number;
  readonly cutMoistureMinPct: number;
  readonly cutMoistureMaxPct: number;
  readonly moistureBandReason: string;
  readonly cureAdvice: string;
  /** Estimated days to the safe bale band; null when not dry inside the forecast. */
  readonly daysToBaleWindow: number | null;
  /** Dry-optimistic and wet-pessimistic ends of the confidence band. */
  readonly daysToBaleWindowBest: number | null;
  readonly daysToBaleWindowWorst: number | null;
  readonly rainRiskDays: number;
  readonly rainRiskDaysBest: number;
  readonly rainRiskDaysWorst: number;
  readonly horizonDays: number;
}

/** First forecast day that reaches the crop's safe bale band. */
function daysToReadyInForecast(
  record: ForageFieldRecord,
  forecast: readonly ForageForecastDay[],
): number | null {
  if (record.status === 'ready') return 0;
  let probe = record;
  for (const [offset, day] of forecast.entries()) {
    probe = cureWindrowDay(probe, day);
    if (probe.status === 'ready') return offset + 1;
  }
  return null;
}

/**
 * Projects each windrow against the forecast. Purpose: one authority for the
 * moisture band verdict, cure advice and bale-window estimate shared by the
 * forage tool status and the dashboard observation. Owner: forage domain.
 */
export function projectForageWindrows(
  records: readonly ForageFieldRecord[],
  forecast: readonly ForageForecastDay[],
  todayOrdinal: number,
): readonly ForageWindrowProjection[] {
  const { optimistic, pessimistic } = forecastConfidenceArms(forecast);
  // A baled record is finished history, not a live windrow: every other
  // consumer filters it, so the shared projection must too.
  return records
    .filter((record) => record.status !== 'baled')
    .map((record) => {
      const profile = FORAGE_CROPS[record.cropId];
      const [bandMin, bandMax] = profile.safeMoistureBandPct;
      const moistureBandReason =
        record.moisturePct > bandMax
          ? `above the ${bandMin}-${bandMax}% safe band; keep curing`
          : record.moisturePct < bandMin
            ? `below the ${bandMin}-${bandMax}% safe band; over-dry`
            : `inside the ${bandMin}-${bandMax}% safe band`;
      const daysToBaleWindow = daysToReadyInForecast(record, forecast);
      return {
        fieldId: record.fieldId,
        cropId: record.cropId,
        status: record.status,
        moisturePct: record.moisturePct,
        qualityPct: record.qualityPct,
        rainHits: record.rainHits,
        cutDay: record.cutDay,
        ...(record.cutAcres === undefined ? {} : { cutAcres: record.cutAcres }),
        daysCuring: Math.max(
          0,
          todayOrdinal - (record.cutYearIndex * 365 + record.cutDay),
        ),
        targetMoisturePct: profile.targetMoisturePct,
        safeMoistureMinPct: bandMin,
        safeMoistureMaxPct: bandMax,
        cutMoistureMinPct: profile.cutMoistureBandPct[0],
        cutMoistureMaxPct: profile.cutMoistureBandPct[1],
        moistureBandReason,
        cureAdvice:
          record.status === 'ready'
            ? `ready to bale at ${record.moisturePct}% (safe band ${bandMin}-${bandMax}%)`
            : `cure to ${bandMin}-${bandMax}% (${moistureBandReason}); rain raises moisture and lowers quality`,
        daysToBaleWindow,
        daysToBaleWindowBest: daysToReadyInForecast(record, optimistic),
        daysToBaleWindowWorst: daysToReadyInForecast(record, pessimistic),
        rainRiskDays: forecast.filter((day) => day.precipMm > 1).length,
        rainRiskDaysBest: optimistic.filter((day) => day.precipMm > 1).length,
        rainRiskDaysWorst: pessimistic.filter((day) => day.precipMm > 1).length,
        horizonDays: forecast.length,
      };
    });
}

/** One live windrow's curing verdict for a single field, if it has one. */
export function forageWindrowProjectionForField(
  state: FarmState,
  fieldId: string,
  seed?: string,
): ForageWindrowProjection | undefined {
  const record = forageFor(state)?.fields.find(
    (candidate) =>
      candidate.fieldId === fieldId && candidate.status !== 'baled',
  );
  if (record === undefined) return undefined;
  const forecastSeed = seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
  const forecast = forageForecastDays(
    forecastSeed,
    state.clock.day,
    undefined,
    state.climate,
    state.clock.yearIndex,
  );
  return projectForageWindrows(
    [record],
    forecast,
    state.clock.yearIndex * 365 + state.clock.day,
  )[0];
}

/** Compact curing-window summary published beside the baling quote surface. */
export interface BalingCuringWindow {
  readonly windrows: readonly {
    readonly fieldId: string;
    readonly status: ForageFieldRecord['status'];
    readonly moisturePct: number;
    readonly qualityPct: number;
    readonly daysToBaleWindow: number | null;
    readonly rainRiskDays: number;
  }[];
  readonly earliestDaysToBaleWindow: number | null;
  readonly earliestSafeWeek: number | null;
  readonly rainRiskDays: number;
}

/**
 * Curing window for every live windrow on the farm.
 * Purpose: joins the baling capacity quote to the swath curing state so an
 * agent can see the earliest safe bookable week instead of reading both strips
 * separately. Owner: forage domain; Sync: uses the same projection as
 * `buildObservation.forage.windrows`.
 */
export function balingCuringWindowForState(
  state: FarmState,
  seed?: string,
): BalingCuringWindow {
  const forecastSeed = seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
  const forecast = forageForecastDays(
    forecastSeed,
    state.clock.day,
    undefined,
    state.climate,
    state.clock.yearIndex,
  );
  const projections = projectForageWindrows(
    forageFor(state)?.fields ?? [],
    forecast,
    state.clock.yearIndex * 365 + state.clock.day,
  );
  const days = projections
    .map((projection) => projection.daysToBaleWindow)
    .filter((value): value is number => value !== null);
  const earliestDaysToBaleWindow = days.length === 0 ? null : Math.min(...days);
  return {
    windrows: projections.map((projection) => ({
      fieldId: projection.fieldId,
      status: projection.status,
      moisturePct: projection.moisturePct,
      qualityPct: projection.qualityPct,
      daysToBaleWindow: projection.daysToBaleWindow,
      rainRiskDays: projection.rainRiskDays,
    })),
    earliestDaysToBaleWindow,
    earliestSafeWeek:
      earliestDaysToBaleWindow === null
        ? null
        : Math.floor((state.clock.day - 1 + earliestDaysToBaleWindow) / 7),
    rainRiskDays: projections.reduce(
      (max, projection) => Math.max(max, projection.rainRiskDays),
      0,
    ),
  };
}

/** One arm of the paired hay-weather counterfactual. */
export interface ForageWeatherOutcome {
  readonly id: 'hay_dry_cured' | 'hay_rained_on';
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly rainHits: number;
  readonly daysCured: number;
  readonly valueCentsPerKg: number;
}

/**
 * Paired `hay_dry_cured` vs `hay_rained_on` outcome for one windrow. Purpose:
 * prices the rain/humidity/heat lens through the real cure + bale-value chain
 * so the feed and cash delta of a dry cut window is published instead of
 * asserted. Owner: engine/forage. Sync: both arms run `cureWindrowDay` and
 * `forageBaleValueCentsPerKg`, the same updater and price the Night pass uses.
 */
export function forageWeatherCounterfactual(input: {
  readonly record: ForageFieldRecord;
  readonly dryForecast: readonly ForageForecastDay[];
  readonly rainedForecast: readonly ForageForecastDay[];
}): {
  readonly dry: ForageWeatherOutcome;
  readonly rained: ForageWeatherOutcome;
  readonly deltaValueCentsPerKg: number;
} {
  const run = (
    id: ForageWeatherOutcome['id'],
    forecast: readonly ForageForecastDay[],
  ): ForageWeatherOutcome => {
    let probe = input.record;
    let daysCured = 0;
    for (const [offset, day] of forecast.entries()) {
      probe = cureWindrowDay(probe, day);
      daysCured = offset + 1;
      if (probe.status === 'ready') break;
    }
    const profile = FORAGE_CROPS[probe.cropId];
    const salvage =
      probe.status !== 'ready' &&
      (probe.rainHits >= 2 || probe.qualityPct <= 60);
    const { valueCentsPerKg } = forageBaleValueCentsPerKg({
      moisturePct: probe.moisturePct,
      safeMoistureMaxPct: profile.safeMoistureBandPct[1],
      qualityPct: probe.qualityPct,
      rainHits: probe.rainHits,
      daysDelayed: daysCured,
      salvage,
    });
    return {
      id,
      moisturePct: probe.moisturePct,
      qualityPct: probe.qualityPct,
      rainHits: probe.rainHits,
      daysCured,
      valueCentsPerKg,
    };
  };
  const dry = run('hay_dry_cured', input.dryForecast);
  const rained = run('hay_rained_on', input.rainedForecast);
  return {
    dry,
    rained,
    deltaValueCentsPerKg: dry.valueCentsPerKg - rained.valueCentsPerKg,
  };
}

function applyForageBudgetClosure(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const closure = forageBudgetClosure(state);
  if (
    closure.coverShortfallHeadDays <= 0 ||
    closure.emergencyFeedKg <= 0 ||
    closure.emergencyFeedCostCents <= 0
  ) {
    return state;
  }
  const key = `${FORAGE_EMERGENCY_FEED_LOT_PREFIX}${clock.yearIndex}`;
  if (state.notices.some((notice) => notice.id === key)) return state;
  // Emergency feed is a cash purchase: never post a negative cash balance.
  // Leave the closure marker unwritten so a later Night can buy once funded.
  if (state.finance.cashCents < closure.emergencyFeedCostCents) {
    const unfundedKey = `${key}-UNFUNDED`;
    if (state.notices.some((notice) => notice.id === unfundedKey)) {
      return state;
    }
    return {
      ...state,
      notices: [
        ...state.notices,
        {
          id: unfundedKey,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FORAGE_FEED_PURCHASE_UNFUNDED',
          message:
            `Winter feed cover is ${closure.coverShortfallHeadDays} head-days short of budget, but the ` +
            `${closure.emergencyFeedCostCents}¢ emergency purchase exceeds cash (${Math.max(0, state.finance.cashCents)}¢); ` +
            'use borrow_operating_line or sell forage before the next Night',
          enablingTool: 'borrow_operating_line',
        },
      ],
    };
  }
  const inventoryLotId = uniqueNoticeId(`${key}-HAY`, [
    ...state.inventory,
    ...state.notices,
  ]);
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Emergency feed purchase Y${clock.yearIndex}`,
    [
      {
        accountId: 'inventory',
        direction: 'debit',
        amountCents: closure.emergencyFeedCostCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: closure.emergencyFeedCostCents,
      },
    ],
  );
  const emergencyLots: FarmState['inventory'][number][] = [];
  if (closure.emergencyHayKg > 0) {
    emergencyLots.push({
      id: inventoryLotId,
      productId: 'hay',
      quantity: closure.emergencyHayKg,
      unit: 'kg',
      valueCents: closure.emergencyHayKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
    });
  }
  if (closure.emergencySilageKg > 0) {
    emergencyLots.push({
      id: uniqueNoticeId(`${key}-SILAGE`, [
        ...state.inventory,
        ...emergencyLots,
      ]),
      productId: 'silage',
      quantity: closure.emergencySilageKg,
      unit: 'kg',
      valueCents: closure.emergencySilageKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
    });
  }
  const inventory = [...state.inventory, ...emergencyLots];
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    inventory,
    notices: [
      ...state.notices,
      {
        id: key,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'FORAGE_FEED_COVER_SHORTFALL',
        message:
          `Winter feed cover is ${closure.coverShortfallHeadDays} head-days short of budget; ` +
          `purchased ${closure.emergencyHayKg} kg of hay and ` +
          `${closure.emergencySilageKg} kg of silage for ` +
          `${closure.emergencyFeedCostCents}¢`,
      },
    ],
  };
}

/** Night pass: cures windrows, spoils stored lots and resolves lab results. */
export function advanceForageNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const current = forageFor(state);
  if (current === undefined) return state;
  const hasWork =
    current.fields.length > 0 ||
    current.lots.length > 0 ||
    current.tests.length > 0;
  if (!hasWork && current.budget === undefined) return state;
  const ordinal = clock.yearIndex * 365 + clock.day;
  const fields = current.fields.map((record) =>
    record.status === 'baled' ||
    record.cutYearIndex * 365 + record.cutDay === ordinal
      ? record
      : advanceCuring(record, seed, clock.day),
  );
  let inventory = state.inventory;
  let ledger = state.ledger;
  const combustionNotices: NoticeState[] = [];
  const lots = current.lots.map((lot) => {
    if (lot.depleted) return lot;
    const profile = FORAGE_STORAGE[lot.storageId];
    const roll = uniform(
      seed,
      'forage.spoilage',
      clock.day,
      `lot:${lot.id}`,
      0,
    );
    const moistureMultiplier = forageMoistureSpoilageMultiplier(
      lot.moisturePct,
      forageSafeMoistureMaxPct(lot.cropId),
    );
    const dailyLossRate =
      (profile.monthlyLossPct * moistureMultiplier) / 100 / 30;
    const held = inventory.find((item) => item.id === lot.inventoryLotId);
    const trackedKg = Math.min(
      Math.max(0, lot.quantityKg),
      Math.max(0, held?.quantity ?? 0),
    );
    const rawLossKg =
      trackedKg * dailyLossRate + (lot.spoilageRemainderKg ?? 0);
    const lossKg = Math.max(0, Math.min(trackedKg, Math.floor(rawLossKg)));
    // Carry the sub-kilogram remainder instead of flooring it away, so a
    // small lot still loses mass at the published monthly rate.
    const spoilageRemainderKg = Math.max(0, rawLossKg - lossKg);
    if (lossKg > 0 && held !== undefined) {
      inventory = consumeInventoryQuantity(inventory, held.id, lossKg);
      // Storage spoilage is a real inventory loss; post it like the
      // combustion branch so the ledger and the lot cannot diverge.
      const lossCents = Math.round(lossKg * lot.valueCentsPerKg);
      if (lossCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          clock,
          `Forage spoilage loss ${lot.id}`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: lossCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: lossCents,
            },
          ],
        );
      }
    }
    let remainingKg = Math.max(0, trackedKg - lossKg);
    // A wet bale carries a nightly spontaneous-combustion draw on its own
    // isolated stream. A hit consumes inventory and posts a balanced loss;
    // recovery is always actionable through manage_forage/sell_forage.
    const combustionRiskPct = lot.combustionRiskPct ?? 0;
    if (combustionRiskPct > 0 && remainingKg > 0) {
      const fireRoll = uniform(
        seed,
        'forage.combustion',
        clock.day,
        `lot:${lot.id}`,
        1,
      );
      if (fireRoll < combustionRiskPct / 100) {
        const heldNow = inventory.find(
          (item) => item.id === lot.inventoryLotId,
        );
        const share = Math.min(
          FORAGE_COMBUSTION_MAX_LOSS_SHARE,
          0.02 + combustionRiskPct / 400,
        );
        const burnedKg = Math.max(
          0,
          Math.min(
            Math.floor(remainingKg),
            Math.floor(heldNow?.quantity ?? 0),
            Math.floor(lot.quantityKg * share),
          ),
        );
        if (burnedKg > 0 && heldNow !== undefined) {
          inventory = consumeInventoryQuantity(inventory, heldNow.id, burnedKg);
          remainingKg -= burnedKg;
          const lossCents = Math.round(burnedKg * lot.valueCentsPerKg);
          if (lossCents > 0) {
            ledger = postLedgerEntry(
              ledger,
              clock,
              `Forage combustion loss ${lot.id}`,
              [
                {
                  accountId: 'losses',
                  direction: 'debit',
                  amountCents: lossCents,
                },
                {
                  accountId: 'inventory',
                  direction: 'credit',
                  amountCents: lossCents,
                },
              ],
            );
          }
          combustionNotices.push({
            id: uniqueNoticeId(
              `NOTICE-FORAGE-COMBUSTION-${clock.yearIndex}-${clock.day}-${lot.id}`,
              [...state.notices, ...combustionNotices],
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'FORAGE_COMBUSTION',
            enablingTool: 'manage_forage',
            message:
              `Wet bale lot ${lot.id} lost ${burnedKg} kg to spontaneous combustion; ` +
              'check manage_forage status and sell_forage to recover the remaining lot',
          });
        }
      }
    }
    const heating = lot.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT;
    // Provenance quality follows the moisture the lot was baled at: a lot
    // stored above its crop's safe band loses quality on a deterministic
    // weekly cadence, since the severe gate that used to drive this branch is
    // refused at baling. The storage-band roll still applies on top.
    const overSafeMoisture =
      lot.moisturePct > forageSafeMoistureMaxPct(lot.cropId);
    const dampQualityLoss =
      overSafeMoisture &&
      !heating &&
      ordinal % FORAGE_DAMP_QUALITY_CADENCE_DAYS === 0
        ? 2
        : 0;
    const qualityPct = Math.max(
      30,
      Math.round(
        lot.qualityPct -
          (roll < dailyLossRate ? 1 : 0) -
          (heating ? 2 : 0) -
          dampQualityLoss,
      ),
    );
    return {
      ...lot,
      quantityKg: remainingKg,
      qualityPct,
      spoilageRemainderKg,
      heatingRisk: heating,
      unsaleable: heating && qualityPct < 60,
      depleted: remainingKg <= 1e-9,
    };
  });
  const tests = current.tests.map((test) => {
    if (test.rfv !== undefined) return test;
    if (ordinal < test.resultDay) return test;
    const lot = current.lots.find((item) => item.id === test.lotId);
    const baseRfv = lot?.qualityPct ?? 80;
    const noise = uniform(seed, 'forage', clock.day, `test:${test.id}`, 0);
    return { ...test, rfv: Math.round(baseRfv + (noise - 0.5) * 16) };
  });
  const lotsWithResults = lots.map((lot) => {
    const resolved = tests.find(
      (test) => test.lotId === lot.id && test.rfv !== undefined,
    );
    const rfv = resolved?.rfv;
    if (rfv === undefined || rfv === lot.testedRfv) return lot;
    const rfvFactor = Math.max(0.6, Math.min(1.2, rfv / 100));
    // A later test replaces the prior factor: compounding on the already
    // revalued lot would let repeated tests inflate its value without bound.
    const priorFactor =
      lot.testedRfv === undefined
        ? 1
        : Math.max(0.6, Math.min(1.2, lot.testedRfv / 100));
    const baseValueCentsPerKg = lot.valueCentsPerKg / priorFactor;
    const valueCentsPerKg = Math.max(
      6,
      Math.round(baseValueCentsPerKg * rfvFactor),
    );
    const held = inventory.find((item) => item.id === lot.inventoryLotId);
    if (held !== undefined) {
      const revalued = Math.round(held.quantity * valueCentsPerKg);
      // The lab result is test-derived, never a caller mark. Publishing it on
      // the inventory lot is what lets sale paths scale realized price by RFV.
      inventory = inventory.map((item) =>
        item.id === held.id
          ? { ...item, valueCents: revalued, testedRfv: rfv }
          : item,
      );
    }
    return { ...lot, testedRfv: rfv, valueCentsPerKg };
  });
  const drought = droughtActiveForState(state, clock);
  const grazedFields = drought
    ? state.fields.map((field) =>
        (field.pastureAcres ?? 0) > 0
          ? { ...field, forageKgHa: witherGrazedForage(field.forageKgHa, true) }
          : field,
      )
    : state.fields;
  return applyForageBudgetClosure(
    withForage(
      {
        ...state,
        inventory,
        ledger,
        fields: grazedFields,
        notices: [...state.notices, ...combustionNotices],
      },
      {
        fields,
        lots: lotsWithResults.filter((lot) => !lot.depleted),
        tests: tests.filter((test) => test.rfv === undefined),
        ...(current.budget === undefined ? {} : { budget: current.budget }),
      },
    ),
    clock,
  );
}

/**
 * Bounded bale-quality multiplier from settled work-order truth.
 * Purpose: a worn machine and a partial pass must not mint the same premium
 * lot as a well-maintained full pass. Owner: engine/forage. Sync: the two
 * published floors keep the factor in 0.75..1 and never amplify quality;
 * callers without settlement context keep factor 1 so legacy paths are intact.
 */
export interface ForageWorkOrderQuality {
  readonly machineConditionPct?: number;
  readonly completedFraction?: number;
}

/** Bale-quality multiplier in [0.75, 1] from machine condition and coverage. */
export function forageBaleQualityFactor(
  quality?: ForageWorkOrderQuality,
): number {
  const bounded = (value: number | undefined, fallback: number): number =>
    value === undefined || !Number.isFinite(value)
      ? fallback
      : Math.max(0, Math.min(1, value));
  const condition = bounded(
    quality?.machineConditionPct === undefined
      ? undefined
      : quality.machineConditionPct / 100,
    1,
  );
  const completed = bounded(quality?.completedFraction, 1);
  const factor = (0.75 + 0.25 * condition) * (0.85 + 0.15 * completed);
  return Math.round(factor * 10_000) / 10_000;
}

/**
 * Baled-hay value per kg from state-derived moisture, quality and cut timing.
 * Purpose: the bale writer and the weather counterfactual price one authority.
 * Owner: engine/forage. Sync: base price matches the catalog baled-hay price
 * (18¢/kg); quality/moisture/salvage/delay only discount it.
 */
export function forageBaleValueCentsPerKg(input: {
  readonly moisturePct: number;
  readonly safeMoistureMaxPct: number;
  readonly qualityPct: number;
  readonly rainHits: number;
  readonly daysDelayed: number;
  readonly salvage: boolean;
  readonly qualityFactor?: number;
}): {
  readonly valueCentsPerKg: number;
  readonly pricingFactor: number;
  readonly windrowQualityFactor: number;
} {
  const basePrice = 18;
  const qualityFactor = input.qualityFactor ?? 1;
  const windrowQualityFactor =
    Math.max(0, Math.min(100, input.qualityPct * qualityFactor)) / 100;
  const moistureFactor =
    input.moisturePct <= input.safeMoistureMaxPct ? 1 : 0.75;
  const salvageFactor = input.salvage ? 0.5 : 1;
  const pricingFactor = foragePriceFactor({
    daysDelayed: Math.max(0, input.daysDelayed),
    rainedOn: input.rainHits > 0,
  });
  return {
    valueCentsPerKg: Math.max(
      6,
      Math.round(
        basePrice *
          windrowQualityFactor *
          moistureFactor *
          salvageFactor *
          pricingFactor,
      ),
    ),
    pricingFactor,
    windrowQualityFactor,
  };
}

/** Baled grade from a windrow's state-derived quality, for crops with no stand overlay. */
function forageWindrowGrade(qualityPct: number): string {
  return qualityPct >= 85
    ? 'US No. 1'
    : qualityPct >= 65
      ? 'US No. 2'
      : 'sample';
}

/** Bales one ready windrow into inventory and a provenance lot. */
export function baleForage(
  state: FarmState,
  fieldId: string,
  acres: number,
  storageId: ForageStorageId,
  clock: SimClock,
  _seed: string,
  qualityFactor = 1,
  baleSettings?: {
    readonly size?: 'round' | 'square';
    readonly densityKgPerM3?: number;
  },
): ForageResult {
  const current = forageFor(state);
  const index =
    current?.fields.findIndex((item) => item.fieldId === fieldId) ?? -1;
  const windrow = current?.fields[index];
  if (windrow === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (windrow.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT) {
    return { ok: false, state, code: 'WET_BALING_COMBUSTION_RISK' };
  }
  const profile = FORAGE_CROPS[windrow.cropId];
  // A damp windrow above the safe band but below the catalog severe gate is a
  // real decision: the agent may bale it and accept the state-derived nightly
  // combustion risk instead of losing the crop to forecast rain.
  const damp =
    windrow.moisturePct > profile.safeMoistureBandPct[1] &&
    windrow.moisturePct < WET_BALING_SEVERE_MOISTURE_PCT;
  const salvage =
    windrow.status !== 'ready' &&
    (windrow.rainHits >= 2 || windrow.qualityPct <= 60);
  if (windrow.status !== 'ready' && !salvage && !damp)
    return { ok: false, state, code: 'PREREQUISITE' };
  if (!isForageStorageId(storageId))
    return { ok: false, state, code: 'UNKNOWN_ID' };
  const activeLots = (current?.lots ?? []).filter((item) => !item.depleted);
  if (activeLots.length >= MAX_FORAGE_LOTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const storage = FORAGE_STORAGE[storageId];
  // Matches the catalog baled-hay price (18¢/kg); quality/moisture discount it.
  // The early-cut premium then prices the state-derived cut timing: a day-0
  // dry cut earns 1.08, a delayed cut loses 1.5%/day, and rain on the windrow
  // takes a further haircut. No caller-supplied economics enter this path.
  // Settlement quality is applied once to the windrow's state-derived quality
  // before both pricing and yield; it can only discount, never inflate.
  const settledQuality = Math.max(
    0,
    Math.min(100, windrow.qualityPct * Math.max(0, Math.min(1, qualityFactor))),
  );
  const windrowQualityFactor = settledQuality / 100;
  const daysDelayed = Math.max(
    0,
    clock.yearIndex * 365 +
      clock.day -
      (windrow.cutYearIndex * 365 + windrow.cutDay),
  );
  const { valueCentsPerKg, pricingFactor } = forageBaleValueCentsPerKg({
    moisturePct: windrow.moisturePct,
    safeMoistureMaxPct: profile.safeMoistureBandPct[1],
    qualityPct: windrow.qualityPct,
    rainHits: windrow.rainHits,
    daysDelayed,
    salvage,
    qualityFactor,
  });
  const cutAcres = windrow.cutAcres ?? acres;
  const cutYieldKgHa = windrow.cutYieldKgHa ?? profile.yieldKgHa;
  const quantityKg = Math.floor(
    acresToHectares(Math.max(0, cutAcres)) *
      cutYieldKgHa *
      0.85 *
      windrowQualityFactor *
      (salvage ? 0.7 : 1) *
      baleSettingsQuantityFactor(baleSettings),
  );
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    return { ok: false, state, code: 'NO_FORAGE_STAND' };
  }
  // Bale intake is capacity-gated, not just capped by record count. Occupancy
  // is derived from persisted lots for this storage kind, so a refusal leaves
  // the windrow ready for another destination with no cash or inventory move.
  const occupiedKgFor = (id: ForageStorageId): number =>
    (current?.lots ?? [])
      .filter((item) => item.storageId === id && !item.depleted)
      .reduce((sum, item) => sum + Math.max(0, item.quantityKg), 0);
  if (
    storageCapacityAvailable(
      occupiedKgFor(storageId),
      FORAGE_STORAGE_CAPACITY_KG[storageId],
    ) < quantityKg
  ) {
    const nextStorage = (Object.keys(FORAGE_STORAGE) as ForageStorageId[]).find(
      (id) =>
        id !== storageId &&
        storageCapacityAvailable(
          occupiedKgFor(id),
          FORAGE_STORAGE_CAPACITY_KG[id],
        ) >= quantityKg,
    );
    return {
      ok: false,
      state,
      code: 'STORAGE_FULL',
      data: {
        storageId,
        requiredKg: quantityKg,
        availableKg: storageCapacityAvailable(
          occupiedKgFor(storageId),
          FORAGE_STORAGE_CAPACITY_KG[storageId],
        ),
        ...(nextStorage === undefined
          ? { enablingTool: 'manage_forage', action: 'sell_forage' }
          : { nextStorage, enablingTool: 'manage_forage' }),
      },
    };
  }
  // Wet-but-not-severe bales carry a nightly combustion draw. The risk is
  // state-derived from the catalog safe-band ceiling, never a caller label.
  const combustionRiskPct =
    windrow.moisturePct > profile.safeMoistureBandPct[1]
      ? Math.min(
          100,
          Math.round(
            ((windrow.moisturePct - profile.safeMoistureBandPct[1]) /
              (WET_BALING_SEVERE_MOISTURE_PCT -
                profile.safeMoistureBandPct[1])) *
              100,
          ),
        )
      : 0;
  // One canonical id seam mints the row and its provenance record together;
  // neither path allocates a second id or a second inventory row.
  const sequence = current?.lotSequence ?? current?.lots.length ?? 0;
  const inventoryLotId = canonicalForageInventoryLotId(
    clock.yearIndex,
    clock.day,
    sequence,
  );
  // Every windrow comes from a published FORAGE_CROPS stand (alfalfa or cover
  // mix), so the bale loop mints hay only; silage is produced by
  // manage_pasture, never here. Keeping a corn_silage branch would advertise a
  // product this path can never make.
  const productId = 'hay';
  // The graded `harvest_crop` loop takes stand age and rain through
  // harvestQualityOverlay; the bale loop stamps that same state-derived grade on its
  // single hay row so sell_forage prices identical provenance. Windrow rain hits are the cut-side proxy for pre-cut rain damage (two hits saturate the 0..1 band); no extra row, cash move or NAV change is made.
  const curingDays = Math.max(
    0,
    clock.yearIndex * 365 +
      clock.day -
      (windrow.cutYearIndex * 365 + windrow.cutDay),
  );
  const mustinessCap = baleMustinessGradeCap(windrow.moisturePct, curingDays);
  const hayGrade =
    windrow.cropId === 'alfalfa' && field.cropStand !== undefined
      ? applyBaleGradeCap(
          harvestQualityOverlay({
            cropId: 'alfalfa',
            stand: field.cropStand,
            field,
            daysDelayed,
            yearIndex: clock.yearIndex,
            day: clock.day,
            harvestMoisturePct: windrow.moisturePct,
            rainDamagePct: Math.min(1, windrow.rainHits * 0.5),
          }).grade,
          mustinessCap,
        )
      : applyBaleGradeCap(forageWindrowGrade(windrow.qualityPct), mustinessCap);
  const lot: ForageLotRecord = {
    id: canonicalForageLotId(inventoryLotId),
    inventoryLotId,
    fieldId,
    cropId: windrow.cropId,
    storageId,
    harvestedYearIndex: clock.yearIndex,
    harvestedDay: clock.day,
    moisturePct: windrow.moisturePct,
    qualityPct: Math.round(settledQuality * 100) / 100,
    quantityKg,
    valueCentsPerKg,
    combustionRiskPct,
    foragePriceFactor: pricingFactor,
    ...(baleSettings === undefined ? {} : { baleSettings }),
    depleted: false,
  };
  const costCents = Math.round(quantityKg * storage.costCentsPerKg);
  const paid = pay(
    state,
    clock,
    costCents,
    `Forage storage: ${storageId}`,
    'storage',
  );
  const fields = [...(current?.fields ?? [])];
  fields[index] = { ...windrow, status: 'baled' };
  return {
    ok: true,
    state: {
      ...withForage(paid, {
        fields,
        lots: [...(current?.lots ?? []).filter((item) => !item.depleted), lot],
        tests: current?.tests ?? [],
        lotSequence: sequence + 1,
        ...(current?.budget === undefined ? {} : { budget: current.budget }),
      }),
      inventory: [
        ...paid.inventory,
        {
          id: inventoryLotId,
          productId,
          quantity: quantityKg,
          unit: 'kg',
          valueCents: quantityKg * valueCentsPerKg,
          ...(hayGrade === null ? {} : { grade: hayGrade }),
          foragePriceFactor: pricingFactor,
          storageQuality: {
            cropId: windrow.cropId,
            curingDays: Math.max(
              0,
              clock.yearIndex * 365 +
                clock.day -
                (windrow.cutYearIndex * 365 + windrow.cutDay),
            ),
            storability: qualityFactor,
            storageLossPct: storage.monthlyLossPct / 100,
            handlingClass: 'forage',
            moisturePct: windrow.moisturePct,
            storageId,
            nightlySpoilageOwned: true,
            sugarContentPct: 0,
            tarePct: 0,
            storedYearIndex: clock.yearIndex,
            storedDay: clock.day,
          },
        },
      ],
    },
    data: { id: lot.id, costCents },
  };
}

/**
 * Structured notice when a bale order cannot mint a lot: the windrow is retained
 * and the order is resumable, keeping `FORAGE_BALE_BLOCKED` for readers.
 */
export interface ForageBaleBlockedResult extends NoticeState {
  readonly blockedOrderId: string;
  readonly blockedCode: string;
  readonly resumable: true;
  readonly enablingTool?: string;
}

/** Notice carried when a bale order cannot mint a lot; the windrow is retained. */
export function forageBaleBlockedNotice(
  order: WorkOrderState,
  code: string,
  clock: SimClock,
  notices: readonly NoticeState[],
  detail?: string,
  enablingTool?: string,
): ForageBaleBlockedResult {
  return {
    id: uniqueNoticeId(
      `NOTICE-FORAGE-BALE-BLOCKED-${clock.yearIndex}-${clock.day}-${order.id}`,
      notices,
    ),
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'FORAGE_BALE_BLOCKED',
    blockedOrderId: order.id,
    blockedCode: code,
    resumable: true,
    ...(enablingTool === undefined ? {} : { enablingTool }),
    message:
      `Bale order ${order.id} blocked (${code}); windrow kept for rescheduling` +
      (detail === undefined ? '' : `; ${detail}`),
  };
}

/** True when a notice is a structured forage bale block for settlement. */
export function isForageBaleBlockedResult(
  notice: NoticeState,
): notice is ForageBaleBlockedResult {
  return (
    notice.code === 'FORAGE_BALE_BLOCKED' &&
    typeof (notice as ForageBaleBlockedResult).blockedOrderId === 'string' &&
    (notice as ForageBaleBlockedResult).resumable === true
  );
}

/** Days of forecast a cut-window verdict scores. */
export const FORAGE_CUT_WINDOW_DAYS = 3;

/** Nominal windrow moisture at cutting for the drying projection. */
const FORAGE_CUT_DRYING_START_MOISTURE_PCT = 30;

/** One forecast day the cut window reads; temperature and humidity are optional. */
export interface ForageCutWindowDay {
  readonly tMaxC?: number;
  readonly tMinC?: number;
  readonly relativeHumidityPct?: number;
  readonly precipMm: number;
}

function cutWindowDayHasDrying(day: ForageCutWindowDay): boolean {
  return (
    typeof day.tMaxC === 'number' &&
    Number.isFinite(day.tMaxC) &&
    typeof day.tMinC === 'number' &&
    Number.isFinite(day.tMinC) &&
    typeof day.relativeHumidityPct === 'number' &&
    Number.isFinite(day.relativeHumidityPct)
  );
}

/**
 * First forecast day a fresh cut reaches the safe bale band, using the same
 * updater `cureWindrowDay` runs. Null when the forecast never dries it or
 * carries no temperature/humidity to score.
 */
function cutWindowDaysToSafeBand(
  forecast: readonly ForageCutWindowDay[],
): number | null {
  let probe: ForageFieldRecord = {
    fieldId: 'cut-window',
    cropId: 'cover_mix',
    cutYearIndex: 0,
    cutDay: 0,
    moisturePct: FORAGE_CUT_DRYING_START_MOISTURE_PCT,
    qualityPct: 100,
    rainHits: 0,
    status: 'curing',
  };
  for (const [offset, day] of forecast.entries()) {
    if (!cutWindowDayHasDrying(day)) return null;
    probe = cureWindrowDay(probe, day as ForageForecastDay);
    if (probe.status === 'ready') return offset + 1;
  }
  return null;
}

/**
 * Cutting window verdict from rain *and* projected drying. Purpose: a dry
 * high-humidity winter forecast cannot dry hay, so the advice must not send
 * the agent into a window whose windrow can never reach the safe bale band.
 * Owner: engine/forage. Sync: uses the same drying step as `cureWindrowDay`
 * and `windrowDryingPctPerDay`.
 */
export function forageCutWindow(forecast: readonly ForageCutWindowDay[]): {
  readonly canCut: boolean;
  readonly detail: string;
  readonly rainRiskDays: number;
  readonly daysToSafeBand: number | null;
} {
  const window = forecast.slice(0, FORAGE_CUT_WINDOW_DAYS);
  const rainDays = window.filter((day) => day.precipMm > 1).length;
  const scored = window.every(cutWindowDayHasDrying);
  const daysToSafeBand = scored ? cutWindowDaysToSafeBand(forecast) : null;
  const dryable = !scored || daysToSafeBand !== null;
  const dryingMean =
    scored && window.length > 0
      ? Math.round(
          (window.reduce(
            (sum, day) =>
              sum + windrowDryingPctPerDay(day as ForageForecastDay),
            0,
          ) /
            window.length) *
            10,
        ) / 10
      : null;
  const detail =
    rainDays > 0
      ? `${rainDays} wet day(s) in the next three days; defer mowing`
      : !dryable
        ? `forecast drying (${dryingMean ?? 0}%/night) cannot reach the 15-18% safe band inside ${forecast.length} day(s); defer mowing`
        : 'next three days are dry enough to cut';
  return {
    canCut: rainDays === 0 && dryable,
    detail,
    rainRiskDays: rainDays,
    daysToSafeBand,
  };
}

/** Settles one forage work order into the opt-in seam. */
export function applyForageWorkOrderCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'forage_field' }
  >,
  clock: SimClock,
  seed: string,
  quality?: ForageWorkOrderQuality,
): FarmState {
  if (effectData.operation === 'mow_forage') {
    const blocked = (code: string): FarmState => ({
      ...state,
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-FORAGE-MOW-BLOCKED-${clock.yearIndex}-${clock.day}-${order.id}`,
            state.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FORAGE_MOW_BLOCKED',
          enablingTool: 'manage_forage',
          message:
            `Mow order ${order.id} left field ${order.fieldId} uncut (${code}); ` +
            'a mow completion can never silently mint nothing',
        },
      ],
    });
    if (!isForageCropId(effectData.cropId)) return blocked('UNKNOWN_PRODUCT');
    const cut = beginForageCut(
      state,
      order.fieldId,
      effectData.cropId,
      order.acres,
      clock,
      seed,
    );
    return cut.ok ? cut.state : blocked(cut.code);
  }
  const current = forageFor(state);
  const index = current?.fields.findIndex(
    (item) => item.fieldId === order.fieldId && item.status !== 'baled',
  );
  if (current === undefined || index === undefined || index < 0) return state;
  const windrow = current.fields[index];
  if (windrow === undefined) return state;
  if (effectData.operation === 'rake_forage') {
    const fields = [...current.fields];
    fields[index] = {
      ...windrow,
      qualityPct: Math.min(100, windrow.qualityPct + 2),
    };
    return withForage(state, {
      fields,
      lots: current.lots,
      tests: current.tests,
      ...(current.budget === undefined ? {} : { budget: current.budget }),
    });
  }
  const storageId = isForageStorageId(effectData.storageId ?? '')
    ? (effectData.storageId as ForageStorageId)
    : 'barn';
  const baler = state.machinery.machines.find(
    (machine) => machine.machineId === order.machineId,
  );
  const balerOverdue =
    baler !== undefined &&
    calibrationOverdue(
      'baler',
      baler.calibrationDays?.['baler'],
      clock.yearIndex * 365 + clock.day,
    );
  const baleQualityFactor =
    forageBaleQualityFactor(quality) *
    (1 - balerCalibrationLossPct(balerOverdue) / 100);
  const baled = baleForage(
    state,
    order.fieldId,
    order.acres,
    storageId,
    clock,
    seed,
    baleQualityFactor,
    baler?.configure?.baleSettings,
  );
  if (!baled.ok) {
    // A failed bale must never look like a complete zero-lot order.
    const detail =
      baled.data === undefined
        ? undefined
        : [
            baled.data['nextStorage'] === undefined
              ? undefined
              : `try storage ${String(baled.data['nextStorage'])}`,
            baled.data['action'] === undefined
              ? undefined
              : `then ${String(baled.data['action'])}`,
          ]
            .filter((part): part is string => part !== undefined)
            .join('; ') || undefined;
    const enablingTool =
      baled.data?.['enablingTool'] === undefined
        ? undefined
        : String(baled.data['enablingTool']);
    return {
      ...state,
      notices: [
        ...state.notices,
        forageBaleBlockedNotice(
          order,
          baled.code,
          clock,
          state.notices,
          detail,
          enablingTool,
        ),
      ],
    };
  }
  return baled.state;
}

/** Orders a paid lab test; the result lands after a seeded turnaround. */
export function testForageLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
): ForageResult {
  const current = forageFor(state);
  if (current === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (!current.lots.some((lot) => lot.id === lotId)) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  const lot = current.lots.find((item) => item.id === lotId);
  const held =
    lot === undefined
      ? undefined
      : state.inventory.find((item) => item.id === lot.inventoryLotId);
  if (lot === undefined || lot.depleted || (held?.quantity ?? 0) <= 0) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  const pendingTests = current.tests.filter((test) => test.rfv === undefined);
  if (pendingTests.length >= MAX_FORAGE_TESTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < FORAGE_TEST_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const sequence = current.testSequence ?? current.tests.length;
  const id = `FORAGE-TEST-${clock.yearIndex}-${clock.day}-${sequence}`;
  const resultDay =
    clock.yearIndex * 365 + clock.day + FORAGE_TEST_TURNAROUND_DAYS;
  const record: ForageTestRecord = {
    id,
    lotId,
    orderedYearIndex: clock.yearIndex,
    orderedDay: clock.day,
    resultDay,
  };
  const paid = pay(
    state,
    clock,
    FORAGE_TEST_COST_CENTS,
    `Forage test: ${lotId}`,
    'laboratory',
  );
  return {
    ok: true,
    state: withForage(paid, {
      fields: current.fields,
      lots: current.lots,
      tests: [...pendingTests, record],
      testSequence: sequence + 1,
      ...(current.budget === undefined ? {} : { budget: current.budget }),
    }),
    data: { id, costCents: FORAGE_TEST_COST_CENTS },
  };
}

/** Records an agent-authored winter feed budget. */
export function setForageBudget(
  state: FarmState,
  targetHeadDays: number,
  note: string,
  clock: SimClock,
): ForageResult {
  const current = forageFor(state);
  const budgetHeadDays = Math.floor(targetHeadDays);
  const maxHeadDays = maxForageBudgetHeadDays();
  if (
    !Number.isFinite(targetHeadDays) ||
    targetHeadDays < 0 ||
    !Number.isSafeInteger(budgetHeadDays) ||
    budgetHeadDays > maxHeadDays
  ) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        targetHeadDays,
        maximumHeadDays: maxHeadDays,
      },
    };
  }
  const next = withForage(state, {
    fields: current?.fields ?? [],
    lots: current?.lots ?? [],
    tests: current?.tests ?? [],
    budget: {
      targetHeadDays: budgetHeadDays,
      note: note.slice(0, 500),
      setYearIndex: clock.yearIndex,
      setDay: clock.day,
    },
  });
  const closure = forageBudgetClosure(next);
  if (
    !Number.isSafeInteger(closure.emergencyFeedKg) ||
    !Number.isSafeInteger(closure.emergencyFeedCostCents)
  ) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        targetHeadDays,
        reason: 'budget exceeds safe feed quantity or ledger value',
      },
    };
  }
  return {
    ok: true,
    state: next,
    data: { id: 'forage-budget', costCents: 0 },
  };
}

/** Total head across all herds, for the feed-cover view. */
export function herdHeadCount(state: FarmState): number {
  return state.livestock.reduce((sum, herd) => sum + Math.max(0, herd.head), 0);
}

/** Home-grown feed still in the inventory lots, in kilograms. */
export function availableForageKg(state: FarmState): number {
  const seam = forageFor(state);
  if (seam === undefined) return 0;
  return seam.lots
    .filter((lot) => !lot.depleted)
    .reduce((sum, lot) => {
      const held = state.inventory.find(
        (item) => item.id === lot.inventoryLotId,
      );
      return sum + Math.max(0, held?.quantity ?? 0);
    }, 0);
}

/**
 * Reconciles every live provenance lot to its backing inventory row.
 * Purpose: ration draws and other consumption paths mutate the ordinary row
 * without touching the provenance record, so the one seam is restored before
 * the next Night close instead of lags until then. Owner: engine/forage.
 * Sync: a sold row that is already gone is left alone.
 */
export function syncForageProvenance(state: FarmState): FarmState {
  const current = forageFor(state);
  if (current === undefined) return state;
  let changed = false;
  const lots = current.lots.map((lot) => {
    if (lot.depleted) return lot;
    const row = state.inventory.find((item) => item.id === lot.inventoryLotId);
    if (row === undefined) return lot;
    const quantityKg = Math.max(0, Math.floor(row.quantity));
    if (quantityKg === lot.quantityKg) return lot;
    changed = true;
    return { ...lot, quantityKg, depleted: quantityKg <= 1e-9 };
  });
  if (!changed) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: { ...current, lots } satisfies ForageState,
    },
  };
}

/**
 * Per-storage-kind occupancy and headroom in kilograms, from the same lot
 * derivation the bale intake gate uses. Publish this in `manage_forage status`
 * so a bale decision can see headroom before the refusal.
 */
export function forageStorageStatus(state: FarmState): readonly {
  readonly storageId: ForageStorageId;
  readonly capacityKg: number;
  readonly occupiedKg: number;
  readonly availableKg: number;
}[] {
  const seam = forageFor(state);
  const lots = seam?.lots ?? [];
  return (Object.keys(FORAGE_STORAGE) as ForageStorageId[]).map((storageId) => {
    const occupiedKg = lots
      .filter((item) => item.storageId === storageId && !item.depleted)
      .reduce((sum, item) => sum + Math.max(0, item.quantityKg), 0);
    const capacityKg = FORAGE_STORAGE_CAPACITY_KG[storageId];
    return {
      storageId,
      capacityKg,
      occupiedKg,
      availableKg: storageCapacityAvailable(occupiedKg, capacityKg),
    };
  });
}

/** Days of home-grown feed cover at the current herd species/head mix. */
export function forageCoverDays(state: FarmState): number {
  const dailyNeed = winterStoredForageDemand(state).totalKgPerDay;
  if (dailyNeed <= 0) return 0;
  return Math.round((availableForageKg(state) / dailyNeed) * 10) / 10;
}

/**
 * Days of feed cover counted over all usable hay/silage inventory. Purpose:
 * `forageCoverDays` reads only seam provenance lots, so an emergency purchase
 * or pasture cut hay is invisible to it; the budget closure counts every
 * hay/silage inventory lot, and this readout shares that basis. Owner:
 * engine/forage. Sync: same ration-state per-head demand as `forageCoverDays`,
 * same inventory pool as `forageBudgetClosure`.
 */
export function forageInventoryCoverDays(state: FarmState): number {
  const dailyNeed = winterStoredForageDemand(state).totalKgPerDay;
  if (dailyNeed <= 0) return 0;
  const storedKg =
    availableStoredForageKg(state, 'hay') +
    availableStoredForageKg(state, 'silage');
  return Math.round((storedKg / dailyNeed) * 10) / 10;
}

function availableStoredForageKg(
  state: FarmState,
  productId: 'hay' | 'silage',
): number {
  return state.inventory.reduce(
    (sum, lot) =>
      lot.productId === productId && lot.unit === 'kg'
        ? sum + Math.max(0, lot.quantity)
        : sum,
    0,
  );
}

function winterStoredForageDemand(state: FarmState): {
  readonly eligibleHead: number;
  readonly hayKgPerHeadDay: number;
  readonly silageKgPerHeadDay: number;
  readonly totalKgPerDay: number;
  readonly basis: string;
} {
  let eligibleHead = 0;
  let hayKgPerDay = 0;
  let silageKgPerDay = 0;
  const basisParts = new Set<string>();
  for (const herd of state.livestock) {
    const head = Math.max(0, herd.head);
    if (head === 0) continue;
    const ration = storedForageRationKgPerHead(herd);
    if (ration.hayKgPerHeadDay + ration.silageKgPerHeadDay <= 0) continue;
    const hayNeed = head * ration.hayKgPerHeadDay;
    const silageNeed = head * ration.silageKgPerHeadDay;
    const totalNeed = hayNeed + silageNeed;
    // A persisted feed reserve already covers part of the herd's stored-forage
    // demand; only the uncovered share is an emergency shortfall against stock.
    const reserveKg = Math.max(0, herd.feedReserveKg ?? 0);
    const covered = Math.min(totalNeed, reserveKg);
    const share = totalNeed > 0 ? covered / totalNeed : 0;
    eligibleHead += head;
    hayKgPerDay += hayNeed * (1 - share);
    silageKgPerDay += silageNeed * (1 - share);
    basisParts.add(ration.basis);
  }
  return {
    eligibleHead,
    hayKgPerHeadDay: eligibleHead > 0 ? hayKgPerDay / eligibleHead : 0,
    silageKgPerHeadDay: eligibleHead > 0 ? silageKgPerDay / eligibleHead : 0,
    totalKgPerDay: hayKgPerDay + silageKgPerDay,
    basis:
      basisParts.size > 0
        ? [...basisParts].sort().join('; ')
        : 'no stored-forage demand',
  };
}

export interface ForageBudgetClosure {
  readonly coverShortfallHeadDays: number;
  readonly targetHeadDays: number;
  readonly coverHeadDays: number;
  readonly emergencyFeedKg: number;
  readonly emergencyHayKg: number;
  readonly emergencySilageKg: number;
  readonly emergencyFeedCostCents: number;
  readonly feedPriceCentsPerKg: number;
  readonly rationBasis: string;
  readonly basis: string;
}

export function forageBudgetClosure(state: FarmState): ForageBudgetClosure {
  const budget = forageFor(state)?.budget;
  if (budget === undefined) {
    return {
      coverShortfallHeadDays: 0,
      targetHeadDays: 0,
      coverHeadDays: 0,
      emergencyFeedKg: 0,
      emergencyHayKg: 0,
      emergencySilageKg: 0,
      emergencyFeedCostCents: 0,
      feedPriceCentsPerKg: NOMINAL_FEED_VALUE_CENTS_PER_KG,
      rationBasis: 'no winter feed budget',
      basis: 'no winter feed budget',
    };
  }
  const demand = winterStoredForageDemand(state);
  const targetHeadDays = Math.max(0, budget.targetHeadDays);
  if (demand.eligibleHead <= 0) {
    return {
      coverShortfallHeadDays: 0,
      targetHeadDays,
      coverHeadDays: 0,
      emergencyFeedKg: 0,
      emergencyHayKg: 0,
      emergencySilageKg: 0,
      emergencyFeedCostCents: 0,
      feedPriceCentsPerKg: NOMINAL_FEED_VALUE_CENTS_PER_KG,
      rationBasis: demand.basis,
      basis: `no livestock winter hay or silage demand (${demand.basis})`,
    };
  }
  const availableHayKg = availableStoredForageKg(state, 'hay');
  const availableSilageKg = availableStoredForageKg(state, 'silage');
  const hayCoverHeadDays =
    demand.hayKgPerHeadDay > 0
      ? availableHayKg / demand.hayKgPerHeadDay
      : Number.POSITIVE_INFINITY;
  const silageCoverHeadDays =
    demand.silageKgPerHeadDay > 0
      ? availableSilageKg / demand.silageKgPerHeadDay
      : Number.POSITIVE_INFINITY;
  const coverHeadDays = Math.min(hayCoverHeadDays, silageCoverHeadDays);
  const coverShortfallHeadDays =
    Math.round(Math.max(0, targetHeadDays - coverHeadDays) * 10) / 10;
  const emergencyHayKg = Math.ceil(
    Math.max(
      0,
      targetHeadDays * demand.hayKgPerHeadDay - availableHayKg - 1e-9,
    ),
  );
  const emergencySilageKg = Math.ceil(
    Math.max(
      0,
      targetHeadDays * demand.silageKgPerHeadDay - availableSilageKg - 1e-9,
    ),
  );
  const emergencyFeedKg = emergencyHayKg + emergencySilageKg;
  return {
    coverShortfallHeadDays,
    targetHeadDays,
    coverHeadDays: Math.round(coverHeadDays * 10) / 10,
    emergencyFeedKg,
    emergencyHayKg,
    emergencySilageKg,
    emergencyFeedCostCents: emergencyFeedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
    feedPriceCentsPerKg: NOMINAL_FEED_VALUE_CENTS_PER_KG,
    rationBasis: demand.basis,
    basis: `winter budget head-days versus usable hay/silage stock (ration basis: ${demand.basis})`,
  };
}

/** Pending work and low cover for the agent. */
export function forageAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
}[] {
  const current = forageFor(state);
  if (current === undefined) return [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool?: string;
  }[] = [];
  const seed = state.runConfig?.weatherSeed ?? 'farmbench';
  const forecast = forageForecastDays(
    seed,
    state.clock.day,
    undefined,
    state.climate,
    state.clock.yearIndex,
  );
  const cutWindow = forageCutWindow(forecast);
  for (const field of current.fields) {
    // A baled record is finished history: its rain/ready alerts would fire
    // forever after the windrow is retired.
    if (field.status === 'baled') continue;
    if (field.status === 'ready') {
      alerts.push({
        id: `forage:ready:${field.fieldId}`,
        kind: 'event',
        message: `Forage ready to bale on ${field.fieldId}`,
        severity: 'medium',
        enablingTool: 'manage_forage',
      });
      if (cutWindow.rainRiskDays > 0) {
        alerts.push({
          id: `forage:rain-deadline:${field.fieldId}`,
          kind: 'event',
          message:
            `Ready windrow on ${field.fieldId} faces ${cutWindow.rainRiskDays} wet day(s) in the next three days; ` +
            'bale before the rain resets the cure',
          severity: 'high',
          enablingTool: 'manage_forage',
        });
      }
    }
    if (
      field.status === 'curing' &&
      daysToReadyInForecast(field, forecast) === null
    ) {
      alerts.push({
        id: `forage:cure-stalled:${field.fieldId}`,
        kind: 'event',
        message:
          `Windrow on ${field.fieldId} cannot reach the safe bale band in the next ${forecast.length} day(s); ` +
          'the forecast drying is too weak to cure it',
        severity: 'high',
        enablingTool: 'manage_forage',
      });
    }
    if (field.rainHits > 0) {
      alerts.push({
        id: `forage:rain:${field.fieldId}`,
        kind: 'event',
        message: `Rain hit the windrow on ${field.fieldId}`,
        severity: 'low',
        enablingTool: 'manage_forage',
      });
    }
  }
  const cuttable = forageCuttableStands(state);
  if (cuttable.length > 0 && !cutWindow.canCut) {
    alerts.push({
      id: 'forage:cut-window',
      kind: 'event',
      message: `Cut window closed on ${cuttable[0]?.fieldId ?? 'the ready stand'}: ${cutWindow.detail}`,
      severity: 'medium',
      enablingTool: 'manage_forage',
    });
  }
  const today = state.clock.yearIndex * 365 + state.clock.day;
  for (const lot of current.lots) {
    if (lot.depleted) continue;
    if ((lot.combustionRiskPct ?? 0) > 0) {
      alerts.push({
        id: `forage:combustion:${lot.id}`,
        kind: 'event',
        message:
          `Bale lot ${lot.id} carries ${lot.combustionRiskPct}% nightly combustion risk; ` +
          'inspect with manage_forage status or sell_forage to recover value',
        severity: 'high',
        enablingTool: 'manage_forage',
      });
    }
    // Aging warning: stored hay keeps losing feed value every month and a
    // heating lot is the spontaneous-combustion precursor, so name both the
    // lot and the recovery tool before the loss is discovered at a weigh-in.
    const storedDays =
      today - (lot.harvestedYearIndex * 365 + lot.harvestedDay);
    if (storedDays >= FORAGE_AGING_ALERT_DAYS || lot.heatingRisk === true) {
      alerts.push({
        id: `forage:aging:${lot.id}`,
        kind: 'event',
        message:
          `Bale lot ${lot.id} (${Math.round(lot.quantityKg)} kg at ${lot.moisturePct}% moisture) ` +
          `has been stored ${storedDays} day(s)${lot.heatingRisk === true ? ' and is heating' : ''}; ` +
          'monthly storage loss keeps reducing it - sell_forage or manage_forage to inspect',
        severity: lot.heatingRisk === true ? 'high' : 'medium',
        enablingTool: 'sell_forage',
      });
    }
  }
  const budget = current.budget;
  const closure = forageBudgetClosure(state);
  if (budget !== undefined && closure.emergencyFeedKg > 0) {
    alerts.push({
      id: 'forage:cover',
      kind: 'event',
      message: `Usable hay/silage stock is below the winter feed budget (ration basis: ${closure.rationBasis})`,
      severity: 'high',
      enablingTool: 'manage_forage',
    });
  }
  return alerts;
}
