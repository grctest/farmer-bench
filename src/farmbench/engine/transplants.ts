/**
 * Nursery-raised transplants.
 *
 * A nursery (or greenhouse) raises cells for a supported crop; transplanting
 * them into a field books a bounded establishment bonus that the normal
 * planting settlement consumes. No hidden stand state is minted here.
 */

import type { ClimateCatalog } from '../catalog/schemas.ts';
import { nextSequenceAfter } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { greenhouseDiseaseFactorForDay } from './greenhouse-climate.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { protectedCoverAcres } from './protected-cultivation.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import {
  type FieldWeatherProfile,
  fieldWeatherProfileForField,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';

/** Published transplant crops and provisional economics. */
// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
export const TRANSPLANT_CROPS = {
  pumpkin: {
    cropId: 'pumpkin',
    label: 'Pumpkin',
    daysToReady: 28,
    windowDays: 14,
    costPerCellCents: 3,
    establishmentBonusPct: 0.02,
    plantsPerAcre: 1_500,
  },
  dry_bean: {
    cropId: 'dry_bean',
    label: 'Dry bean',
    daysToReady: 21,
    windowDays: 10,
    costPerCellCents: 8,
    establishmentBonusPct: 0.015,
    plantsPerAcre: 5_000,
  },
  potato: {
    cropId: 'potato',
    label: 'Potato',
    daysToReady: 35,
    windowDays: 21,
    costPerCellCents: 4,
    establishmentBonusPct: 0.025,
    plantsPerAcre: 12_000,
  },
  sugar_beet: {
    cropId: 'sugar_beet',
    label: 'Sugar beet',
    daysToReady: 28,
    windowDays: 14,
    costPerCellCents: 3,
    establishmentBonusPct: 0.02,
    plantsPerAcre: 10_000,
  },
  cut_flowers: {
    cropId: 'cut_flowers',
    label: 'Cut flowers',
    daysToReady: 28,
    windowDays: 14,
    costPerCellCents: 12,
    establishmentBonusPct: 0.02,
    plantsPerAcre: 12_000,
  },
  sunflower_flowers: {
    cropId: 'sunflower_flowers',
    label: 'Sunflower flowers',
    daysToReady: 35,
    windowDays: 21,
    costPerCellCents: 15,
    establishmentBonusPct: 0.025,
    plantsPerAcre: 12_000,
  },
} as const;

/** One supported transplant crop. */
export type TransplantCrop = keyof typeof TRANSPLANT_CROPS;

/** One bounded transplant batch. */
export interface TransplantBatchState {
  readonly id: string;
  readonly fieldId: string;
  readonly cropId: TransplantCrop;
  readonly cells: number;
  readonly readyYearIndex: number;
  readonly readyDay: number;
  readonly readyThroughYearIndex: number;
  readonly readyThroughDay: number;
  readonly healthPct?: number;
}

declare module './state/field-state.ts' {
  interface FieldState {
    readonly transplantHealthPct?: number;
  }
}

/** Removes one-shot transplant establishment data from a field. */
export function clearTransplantFieldMarkers(
  state: FarmState,
  fieldId: string,
): FarmState {
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (
    field === undefined ||
    (field.transplantBonusPct === undefined &&
      field.transplantHealthPct === undefined)
  ) {
    return state;
  }
  const {
    transplantBonusPct: _bonus,
    transplantHealthPct: _health,
    ...clearedField
  } = field;
  void _bonus;
  void _health;
  const fields = [...state.fields];
  fields[index] = clearedField;
  return { ...state, fields };
}

/** Restores a batch and clears its one-shot effects when planting is abandoned. */
export function restoreTransplantBatchAfterAbandonedPlanting(
  state: FarmState,
  order: WorkOrderState,
): FarmState {
  const effectData = order.effectData;
  if (effectData?.kind !== 'plant_crop') return state;

  let restored = state;
  const snapshot = effectData.transplantBatchSnapshot;
  if (snapshot !== undefined) {
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const cropWasPlanted =
      field?.cropStand?.cropId === effectData.cropId &&
      field.cropStand.stage !== 'failed';
    const orderZoneIds = order.zones?.map((zone) => zone.id);
    const zoneCropWasPlanted = (field?.zones ?? []).some(
      (zone) =>
        (orderZoneIds === undefined || orderZoneIds.includes(zone.id)) &&
        zone.cropStand?.cropId === effectData.cropId &&
        zone.cropStand.stage !== 'failed',
    );
    const batches = state.extendedSystems?.transplants?.batches ?? [];
    if (
      !cropWasPlanted &&
      !zoneCropWasPlanted &&
      !batches.some((batch) => batch.id === snapshot.id)
    ) {
      const transplants = state.extendedSystems?.transplants ?? {
        batches: [],
      };
      restored = {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          transplants: {
            ...transplants,
            batches: [...transplants.batches, snapshot],
          },
        },
      };
    }
  }
  return clearTransplantFieldMarkers(restored, order.fieldId);
}

/** Transplant collection on extended state. */
export interface TransplantState {
  readonly batches: readonly TransplantBatchState[];
  /** Monotonic id high-water mark retained when expired batches are pruned. */
  readonly sequence?: number;
}

/** Upper bound on retained batches and cells per batch. */
export const MAX_TRANSPLANT_BATCHES = 12;
export const MAX_TRANSPLANT_CELLS = 5_000_000;
/** Bench density: plug cells one covered acre of nursery/greenhouse holds. */
export const TRANSPLANT_CELLS_PER_COVERED_ACRE = 100_000;

/**
 * Bench capacity for one field's covered footprint. Purpose: a transplant
 * batch cannot exceed the physical bench space the cover provides. Owner:
 * engine transplants. Sync: reads `protectedCoverAcres` so a larger cover
 * raises proportionally more cells.
 */
export function transplantBenchCapacityCells(
  field: FarmState['fields'][number],
): number {
  const coveredAcres = protectedCoverAcres(field);
  if (!Number.isFinite(coveredAcres) || coveredAcres <= 0) return 0;
  return Math.min(
    MAX_TRANSPLANT_CELLS,
    Math.floor(coveredAcres * TRANSPLANT_CELLS_PER_COVERED_ACRE),
  );
}
/**
 * Night minimum (°C) at or below which an unprotected nursery batch freezes
 * out. Published so the alert, forecast and nightly health pass share one
 * lethal threshold.
 */
export const TRANSPLANT_LETHAL_NIGHT_MIN_C = -5;
/** Health points lost per Night for each unit of greenhouse disease pressure. */
export const TRANSPLANT_DISEASE_HEALTH_LOSS_PER_PRESSURE = 1.5;
/** Daily recovery when a nursery's humidity no longer adds disease pressure. */
export const TRANSPLANT_HEALTH_RECOVERY_PER_NIGHT = 0.25;

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly transplants?: TransplantState;
  }
}

/** True when a crop has a published transplant profile. */
export function isTransplantCrop(value: string): value is TransplantCrop {
  return Object.hasOwn(TRANSPLANT_CROPS, value);
}

/** Published transplant population (plants/ac) for a supported crop. */
export function transplantTargetPlantsPerAcre(cropId: string): number | null {
  return isTransplantCrop(cropId)
    ? TRANSPLANT_CROPS[cropId].plantsPerAcre
    : null;
}

function batches(state: FarmState): readonly TransplantBatchState[] {
  return state.extendedSystems?.transplants?.batches ?? [];
}

function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Result of a transplant action. */
export type TransplantResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly batch?: TransplantBatchState;
      readonly costCents: number;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly enablingTool?: string;
      readonly reason?: string;
    };

export function transplantHealthPopulationFactor(batch: {
  readonly healthPct?: number | undefined;
}): number {
  const health = batch.healthPct ?? 100;
  if (!Number.isFinite(health) || health < 0) return 0;
  return Math.max(0, Math.min(1, health / 100));
}

// @lat: [[crops#Crops and soil#Tillage strategy and field plans]]
/** Raises a batch of seedlings in a nursery or greenhouse. */
export function raiseTransplants(
  state: FarmState,
  fieldId: string,
  cropId: TransplantCrop,
  cells: number,
  clock: SimClock,
  healthPct?: number,
): TransplantResult {
  const profile = TRANSPLANT_CROPS[cropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_CROP' };
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (
    field.protectedStructure?.kind !== 'nursery' &&
    field.protectedStructure?.kind !== 'greenhouse'
  ) {
    return {
      ok: false,
      code: 'TRANSPLANT_REQUIRES_NURSERY',
      enablingTool: 'build_protected_structure',
    };
  }
  if (
    !Number.isSafeInteger(cells) ||
    cells < 1 ||
    cells > MAX_TRANSPLANT_CELLS
  ) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  const benchCapacityCells = transplantBenchCapacityCells(field);
  if (cells > benchCapacityCells) {
    return {
      ok: false,
      code: 'BENCH_CAPACITY_EXCEEDED',
      reason: `batch of ${cells} cells exceeds the ${benchCapacityCells}-cell bench for ${protectedCoverAcres(field)} covered acre(s)`,
    };
  }
  const resolvedHealthPct = healthPct ?? 100;
  if (
    !Number.isFinite(resolvedHealthPct) ||
    resolvedHealthPct < 0 ||
    resolvedHealthPct > 100
  ) {
    return { ok: false, code: 'INVALID_HEALTH' };
  }
  const transplants = state.extendedSystems?.transplants;
  const allExisting = transplants?.batches ?? [];
  const now = absoluteDay(clock.yearIndex, clock.day);
  const existing = allExisting.filter(
    (batch) =>
      now <= absoluteDay(batch.readyThroughYearIndex, batch.readyThroughDay),
  );
  const existingIds = new Set(allExisting.map((batch) => batch.id));
  const reservedBatchCount = state.workOrders.filter((order) => {
    const effectData = order.effectData;
    if (
      effectData?.kind !== 'plant_crop' ||
      effectData.transplantBatchSnapshot === undefined ||
      existingIds.has(effectData.transplantBatchSnapshot.id)
    ) {
      return false;
    }
    return (
      (order.status !== 'complete' &&
        order.status !== 'cancelled' &&
        order.status !== 'failed') ||
      order.settlementFailedReason !== undefined
    );
  }).length;
  if (existing.length + reservedBatchCount >= MAX_TRANSPLANT_BATCHES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = cells * profile.costPerCellCents;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const readyAbsolute =
    absoluteDay(clock.yearIndex, clock.day) + profile.daysToReady;
  const readyYearIndex = Math.floor((readyAbsolute - 1) / 365);
  const readyDay = readyAbsolute - readyYearIndex * 365;
  const throughAbsolute = readyAbsolute + profile.windowDays;
  const readyThroughYearIndex = Math.floor((throughAbsolute - 1) / 365);
  const readyThroughDay = throughAbsolute - readyThroughYearIndex * 365;
  const sequence = nextSequenceAfter(
    `TRANS-${clock.yearIndex}`,
    allExisting,
    transplants?.sequence,
  );
  const batch: TransplantBatchState = {
    id: `TRANS-${clock.yearIndex}-${sequence}`,
    fieldId,
    cropId,
    cells,
    readyYearIndex,
    readyDay,
    readyThroughYearIndex,
    readyThroughDay,
    healthPct: resolvedHealthPct,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Transplant raising: ${profile.label}`,
    [
      { accountId: 'seed', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    batch,
    costCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        transplants: { batches: [...existing, batch], sequence },
      },
    },
  };
}

function weatherFactorForNightMin(nightMinC: number): number {
  if (nightMinC <= TRANSPLANT_LETHAL_NIGHT_MIN_C) return 0;
  if (nightMinC <= 0) return 0.9;
  if (nightMinC <= 5) return 0.95;
  return 1;
}

/** Climate/field inputs that keep the nursery estimate on the live weather path. */
export interface TransplantWeatherContext {
  readonly climate?: FarmState['climate'];
  readonly climateCatalog?: ClimateCatalog;
  readonly fieldId?: string;
  readonly fieldProfile?: FieldWeatherProfile;
}

/** Resolves the same live weather a hand-off sees for one field. */
export function transplantWeatherContextForField(
  state: FarmState,
  fieldId: string,
): TransplantWeatherContext {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  return {
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    fieldId,
    ...(field === undefined
      ? {}
      : { fieldProfile: fieldWeatherProfileForField(field) }),
  };
}

function transplantNightMinC(
  seed: string,
  day: number,
  yearIndex: number,
  context: TransplantWeatherContext | undefined,
): number {
  if (context?.fieldId !== undefined) {
    return weatherForField({
      seed,
      ...(context.climate === undefined ? {} : { climate: context.climate }),
      ...(context.climateCatalog === undefined
        ? {}
        : { climateCatalog: context.climateCatalog }),
      yearIndex,
      day,
      fieldId: context.fieldId,
      ...(context.fieldProfile === undefined
        ? {}
        : { profile: context.fieldProfile }),
    }).tMinC;
  }
  return weatherForRunDay({
    seed,
    ...(context?.climate === undefined ? {} : { climate: context.climate }),
    ...(context?.climateCatalog === undefined
      ? {}
      : { climateCatalog: context.climateCatalog }),
    yearIndex,
    day,
  }).tMinC;
}

/** Live-weather establishment factor; capacity and expiry windows are untouched. */
export function transplantWeatherFactor(
  seed: string,
  day: number,
  yearIndex = 0,
  context?: TransplantWeatherContext,
): number {
  return transplantEstablishmentPreview({}, seed, day, yearIndex, context)
    .weatherFactor;
}

/** Establishment inputs for one batch before hand-off: batch health, the seeded night-cold factor and the night minimum they were read from. A batch card and the hand-off settlement show one number from one formula, so the preview can never disagree with what is banked; the UI only renders its published fields. */
export interface TransplantEstablishmentPreview {
  readonly healthFactor: number;
  readonly weatherFactor: number;
  readonly effectiveFactor: number;
  /** Seeded night minimum behind the weather factor, °C. */
  readonly nightMinC: number;
}

export function transplantEstablishmentPreview(
  batch: { readonly healthPct?: number | undefined },
  seed: string,
  day: number,
  yearIndex = 0,
  context?: TransplantWeatherContext,
): TransplantEstablishmentPreview {
  const healthFactor = transplantHealthPopulationFactor(batch);
  const nightMinC = transplantNightMinC(seed, day, yearIndex, context);
  const weatherFactor = weatherFactorForNightMin(nightMinC);
  return {
    healthFactor,
    weatherFactor,
    effectiveFactor: healthFactor * weatherFactor,
    nightMinC,
  };
}

/** Published nights in a batch's hand-off window comparison. */
export const TRANSPLANT_WINDOW_FORECAST_DAYS = 6;

/** One night of the seeded hand-off window, from the same cold authority. */
export interface TransplantNightForecast {
  readonly dayOffset: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly nightMinC: number;
  readonly weatherFactor: number;
  readonly effectiveFactor: number;
}

/**
 * Bounded night-by-night establishment estimate for one batch, starting
 * tonight. Purpose: the hand-off card can compare tonight with a warmer night
 * without re-deriving the weather factor in the UI.
 * Owner: engine/transplants.ts. Sync: `transplantEstablishmentPreview`.
 */
export function transplantNightForecast(
  batch: { readonly healthPct?: number | undefined },
  seed: string,
  yearIndex: number,
  day: number,
  horizon = TRANSPLANT_WINDOW_FORECAST_DAYS,
  context?: TransplantWeatherContext,
): readonly TransplantNightForecast[] {
  const start = absoluteDay(yearIndex, day);
  const nights = Math.max(
    0,
    Math.min(horizon, TRANSPLANT_WINDOW_FORECAST_DAYS),
  );
  const forecast: TransplantNightForecast[] = [];
  for (let dayOffset = 0; dayOffset <= nights; dayOffset += 1) {
    const absolute = start + dayOffset;
    const nightYearIndex = Math.floor((absolute - 1) / 365);
    const nightDay = absolute - nightYearIndex * 365;
    const preview = transplantEstablishmentPreview(
      batch,
      seed,
      nightDay,
      nightYearIndex,
      context,
    );
    forecast.push({
      dayOffset,
      yearIndex: nightYearIndex,
      day: nightDay,
      nightMinC: preview.nightMinC,
      weatherFactor: preview.weatherFactor,
      effectiveFactor: preview.effectiveFactor,
    });
  }
  return forecast;
}

/** Consumes a ready batch, banking its establishment bonus on the field. */
export function useTransplantBatch(
  state: FarmState,
  fieldId: string,
  batchId: string,
  clock: SimClock,
  seed = 'farmbench',
  climateCatalog?: ClimateCatalog,
): TransplantResult {
  const transplants = state.extendedSystems?.transplants;
  const batch = batches(state).find((entry) => entry.id === batchId);
  if (batch === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if ((batch.healthPct ?? 100) <= 0) {
    return {
      ok: false,
      code: 'TRANSPLANT_UNHEALTHY',
      enablingTool: 'manage_greenhouse action=climate',
    };
  }
  const now = absoluteDay(clock.yearIndex, clock.day);
  if (now < absoluteDay(batch.readyYearIndex, batch.readyDay)) {
    return {
      ok: false,
      code: 'TRANSPLANT_NOT_READY',
      enablingTool: 'manage_greenhouse action=climate',
    };
  }
  if (now > absoluteDay(batch.readyThroughYearIndex, batch.readyThroughDay)) {
    return {
      ok: false,
      code: 'TRANSPLANT_EXPIRED',
      enablingTool: 'raise_transplants',
    };
  }
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const replantableStand =
    field.cropStand === undefined ||
    field.cropStand.stage === 'failed' ||
    field.cropStand.replantRecommended === true;
  if (!replantableStand || field.energyUse !== undefined) {
    return { ok: false, code: 'FIELD_OCCUPIED' };
  }
  const profile = TRANSPLANT_CROPS[batch.cropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_CROP' };
  const preview = transplantEstablishmentPreview(
    batch,
    seed,
    clock.day,
    clock.yearIndex,
    {
      ...transplantWeatherContextForField(state, fieldId),
      ...(climateCatalog === undefined ? {} : { climateCatalog }),
    },
  );
  if (preview.effectiveFactor <= 0) {
    return {
      ok: false,
      code: 'TRANSPLANT_WEATHER_KILLED',
      enablingTool: 'raise_transplants',
    };
  }
  const effectiveHealthFactor = preview.effectiveFactor;
  const {
    transplantHealthPct: _previousHealth,
    establishmentBonusPct: _previousEstablishmentBonus,
    ...fieldWithoutHealth
  } = field;
  void _previousHealth;
  void _previousEstablishmentBonus;
  const fields = [...state.fields];
  fields[index] = {
    ...fieldWithoutHealth,
    // A banked transplant bonus supersedes any earlier field-level bonus so a
    // prior crop's persisted `establishmentBonusPct: 0` cannot mask it.
    establishmentBonusPct: 0,
    transplantBonusPct: Math.max(
      field.transplantBonusPct ?? 0,
      Math.round(
        profile.establishmentBonusPct * 10_000 * effectiveHealthFactor,
      ) / 10_000,
    ),
    ...(effectiveHealthFactor === 1
      ? {}
      : { transplantHealthPct: effectiveHealthFactor * 100 }),
  };
  return {
    ok: true,
    costCents: 0,
    state: {
      ...state,
      fields,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...transplants,
          batches: batches(state).filter((entry) => entry.id !== batchId),
        },
      },
    },
  };
}

/** Advances nursery-batch health from the greenhouse conditions used overnight. */
export function advanceTransplantNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const transplants = state.extendedSystems?.transplants;
  if (transplants === undefined || transplants.batches.length === 0) {
    return state;
  }
  let changed = false;
  const nextBatches = transplants.batches.map((batch) => {
    const field = state.fields.find(
      (candidate) => candidate.id === batch.fieldId,
    );
    const climate = field?.greenhouseClimate;
    const health = batch.healthPct ?? 100;
    if (health <= 0) return batch;
    const weather = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    // A lethal night freezes the batch out before any disease pressure runs.
    if (weather.tMinC <= TRANSPLANT_LETHAL_NIGHT_MIN_C) {
      changed = true;
      return { ...batch, healthPct: 0 };
    }
    if (climate === undefined) return batch;
    const diseasePressure = Math.max(
      0,
      greenhouseDiseaseFactorForDay(seed, clock.day, climate, weather) - 1,
    );
    const delta =
      diseasePressure > 0
        ? -diseasePressure * TRANSPLANT_DISEASE_HEALTH_LOSS_PER_PRESSURE
        : TRANSPLANT_HEALTH_RECOVERY_PER_NIGHT;
    const healthPct = Math.max(
      0,
      Math.min(100, Math.round((health + delta) * 100) / 100),
    );
    if (healthPct === health) return batch;
    changed = true;
    return { ...batch, healthPct };
  });
  if (!changed) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      transplants: { ...transplants, batches: nextBatches },
    },
  };
}

/** Alerts for transplant batches that are near or past their planting window. */
export function transplantAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
}[] {
  const now = absoluteDay(state.clock.yearIndex, state.clock.day);
  return batches(state)
    .filter((batch) => {
      const readyDay = absoluteDay(batch.readyYearIndex, batch.readyDay);
      return now >= readyDay - 3 || (batch.healthPct ?? 100) < 90;
    })
    .map((batch) => {
      const ready = absoluteDay(batch.readyYearIndex, batch.readyDay);
      const through = absoluteDay(
        batch.readyThroughYearIndex,
        batch.readyThroughDay,
      );
      const expired = now > through;
      const readyNow = now >= ready && !expired;
      const healthPct = batch.healthPct ?? 100;
      const healthConcern = healthPct < 90;
      const dead = !expired && healthPct <= 0;
      const enablingTool =
        expired || dead
          ? 'raise_transplants'
          : healthConcern && !readyNow
            ? 'manage_greenhouse action=climate'
            : readyNow
              ? 'plant_transplants'
              : 'manage_greenhouse action=status';
      return {
        id: `transplant:${batch.id}`,
        kind: 'event' as const,
        message: expired
          ? `Transplant batch ${batch.id} (${batch.cropId}) is past its planting window; call raise_transplants`
          : dead
            ? `Transplant batch ${batch.id} (${batch.cropId}) has died (0% health); call raise_transplants`
            : healthConcern
              ? `Transplant batch ${batch.id} (${batch.cropId}) health is ${healthPct}%; manage nursery humidity${readyNow ? ' or plant now' : ''}`
              : readyNow
                ? `Transplant batch ${batch.id} (${batch.cropId}) is ready for ${through - now} more day(s); call plant_transplants`
                : `Transplant batch ${batch.id} (${batch.cropId}) will be ready in ${ready - now} day(s); monitor nursery conditions`,
        severity:
          expired || dead || healthPct < 60
            ? 'high'
            : healthConcern
              ? 'medium'
              : 'low',
        requires: enablingTool,
        enablingTool,
      };
    });
}
