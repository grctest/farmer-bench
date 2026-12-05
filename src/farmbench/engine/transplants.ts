/**
 * Nursery-raised transplants.
 *
 * A nursery (or greenhouse) raises cells for a supported crop; transplanting
 * them into a field books a bounded establishment bonus that the normal
 * planting settlement consumes. No hidden stand state is minted here.
 */
import { nextSequenceAfter } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import { dailyWeather } from './weather.ts';

/** Published transplant crops and provisional economics. */
// @lat: [[crops#Crops and soil#Crop development]]
export const TRANSPLANT_CROPS = {
  pumpkin: {
    cropId: 'pumpkin',
    label: 'Pumpkin',
    daysToReady: 28,
    windowDays: 14,
    costPerCellCents: 12,
    establishmentBonusPct: 0.02,
  },
  dry_bean: {
    cropId: 'dry_bean',
    label: 'Dry bean',
    daysToReady: 21,
    windowDays: 10,
    costPerCellCents: 8,
    establishmentBonusPct: 0.015,
  },
  potato: {
    cropId: 'potato',
    label: 'Potato',
    daysToReady: 35,
    windowDays: 21,
    costPerCellCents: 15,
    establishmentBonusPct: 0.025,
  },
  sugar_beet: {
    cropId: 'sugar_beet',
    label: 'Sugar beet',
    daysToReady: 28,
    windowDays: 14,
    costPerCellCents: 10,
    establishmentBonusPct: 0.02,
  },
  cut_flowers: {
    cropId: 'cut_flowers',
    label: 'Cut flowers',
    daysToReady: 28,
    windowDays: 14,
    costPerCellCents: 12,
    establishmentBonusPct: 0.02,
  },
  sunflower_flowers: {
    cropId: 'sunflower_flowers',
    label: 'Sunflower flowers',
    daysToReady: 35,
    windowDays: 21,
    costPerCellCents: 15,
    establishmentBonusPct: 0.025,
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

/** Transplant collection on extended state. */
export interface TransplantState {
  readonly batches: readonly TransplantBatchState[];
  /** Monotonic id high-water mark retained when expired batches are pruned. */
  readonly sequence?: number;
}

/** Upper bound on retained batches and cells per batch. */
export const MAX_TRANSPLANT_BATCHES = 12;
export const MAX_TRANSPLANT_CELLS = 20_000;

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
    };

export function transplantHealthPopulationFactor(batch: {
  readonly healthPct?: number | undefined;
}): number {
  const health = batch.healthPct ?? 100;
  if (!Number.isFinite(health) || health < 0) return 0;
  return Math.max(0, Math.min(1, health / 100));
}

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
      enablingTool: 'manage_greenhouse action=enable',
    };
  }
  if (
    !Number.isSafeInteger(cells) ||
    cells < 1 ||
    cells > MAX_TRANSPLANT_CELLS
  ) {
    return { ok: false, code: 'INVALID_QUANTITY' };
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
  if (existing.length >= MAX_TRANSPLANT_BATCHES) {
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

/** Live-weather establishment factor; capacity and expiry windows are untouched. */
export function transplantWeatherFactor(seed: string, day: number): number {
  const weather = dailyWeather(seed, day);
  if (weather.tMinC <= 0) return 0.9;
  if (weather.tMinC <= 5) return 0.95;
  return 1;
}

/** Consumes a ready batch, banking its establishment bonus on the field. */
export function useTransplantBatch(
  state: FarmState,
  fieldId: string,
  batchId: string,
  clock: SimClock,
  seed = 'farmbench',
): TransplantResult {
  const transplants = state.extendedSystems?.transplants;
  const batch = batches(state).find(
    (entry) => entry.id === batchId && entry.fieldId === fieldId,
  );
  if (batch === undefined) return { ok: false, code: 'UNKNOWN_ID' };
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
  if (field.cropStand !== undefined || field.energyUse !== undefined) {
    return { ok: false, code: 'FIELD_OCCUPIED' };
  }
  const profile = TRANSPLANT_CROPS[batch.cropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_CROP' };
  const healthFactor = transplantHealthPopulationFactor(batch);
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    transplantBonusPct: Math.max(
      field.transplantBonusPct ?? 0,
      Math.round(
        profile.establishmentBonusPct *
          100 *
          healthFactor *
          transplantWeatherFactor(seed, clock.day),
      ) / 100,
    ),
    ...(healthFactor === 1 ? {} : { transplantHealthPct: batch.healthPct }),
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
    .filter(
      (batch) => now >= absoluteDay(batch.readyYearIndex, batch.readyDay) - 3,
    )
    .map((batch) => {
      const through = absoluteDay(
        batch.readyThroughYearIndex,
        batch.readyThroughDay,
      );
      const expired = now > through;
      return {
        id: `transplant:${batch.id}`,
        kind: 'event' as const,
        message: expired
          ? `Transplant batch ${batch.id} (${batch.cropId}) is past its planting window; call raise_transplants`
          : `Transplant batch ${batch.id} (${batch.cropId}) is ready for ${through - now} more day(s); call plant_transplants`,
        severity: (expired ? 'high' : 'low') as 'high' | 'low',
        requires: expired ? 'raise_transplants' : 'plant_transplants',
        enablingTool: expired ? 'raise_transplants' : 'plant_transplants',
      };
    });
}
