/** Bounded per-field/crop-year harvest summaries that survive the year boundary.
 * Additive optional state keyed `fieldId:cropId:yearIndex`, retained four seasons,
 * and never a second authority for grade, price or cash.
 */

import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { worstGrade } from './grade-discounts.ts';
import type { FarmState, HarvestSummaryRecord } from './state/types.ts';

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
/** Harvest summaries retained per farm: the most recent four crop years. */
export const HARVEST_SUMMARY_RETENTION_YEARS = 4;

/** Canonical idempotency key for one field/crop-year summary. */
function harvestSummaryKey(record: {
  readonly fieldId: string;
  readonly cropId: string;
  readonly yearIndex: number;
}): string {
  return `${record.fieldId}:${record.cropId}:${record.yearIndex}`;
}

/** Settlement values one harvest completion contributes to its summary. */
export interface HarvestSummaryInput {
  readonly fieldId: string;
  readonly cropId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly orderId: string;
  readonly acres: number;
  readonly bushels: number;
  readonly quantity: number;
  readonly unit: string;
  readonly moisturePct: number | null;
  readonly grade: string | null;
  readonly testWeightLbPerBu?: number | null;
  readonly revenueCents: number;
  readonly costCents: number;
  /** Cumulative crusting emergence-loss share (0..1), when known. */
  readonly crustingLossShare?: number;
  /** Settled combine-starvation loss share (percent) from the cart assignment. */
  readonly starvationLossPct?: number;
  /** Harvest-exported nutrients (kg/ha) for the year-over-year balance. */
  readonly nutrientExportKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
  /** Nutrients returned to the soil pool rather than exported. */
  readonly nutrientReturnedKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
}

function compareHarvestSummaries(
  left: HarvestSummaryRecord,
  right: HarvestSummaryRecord,
): number {
  if (left.yearIndex !== right.yearIndex)
    return left.yearIndex - right.yearIndex;
  if (left.fieldId !== right.fieldId)
    return left.fieldId < right.fieldId ? -1 : 1;
  if (left.cropId !== right.cropId) return left.cropId < right.cropId ? -1 : 1;
  return left.day - right.day;
}

function mergeHarvestSummary(
  prior: HarvestSummaryRecord,
  input: HarvestSummaryInput,
): HarvestSummaryRecord {
  const revenueCents = prior.revenueCents + input.revenueCents;
  const costCents = prior.costCents + input.costCents;
  const testWeight =
    input.testWeightLbPerBu ?? prior.testWeightLbPerBu ?? undefined;
  const crustingLossShare = input.crustingLossShare ?? prior.crustingLossShare;
  const starvationLossPct = input.starvationLossPct ?? prior.starvationLossPct;
  const sumNutrients = (
    priorValue:
      | {
          readonly nitrogenKgHa: number;
          readonly phosphorusKgHa: number;
          readonly potassiumKgHa: number;
        }
      | undefined,
    nextValue:
      | {
          readonly nitrogenKgHa: number;
          readonly phosphorusKgHa: number;
          readonly potassiumKgHa: number;
        }
      | undefined,
  ) =>
    priorValue === undefined && nextValue === undefined
      ? undefined
      : {
          nitrogenKgHa:
            (priorValue?.nitrogenKgHa ?? 0) + (nextValue?.nitrogenKgHa ?? 0),
          phosphorusKgHa:
            (priorValue?.phosphorusKgHa ?? 0) +
            (nextValue?.phosphorusKgHa ?? 0),
          potassiumKgHa:
            (priorValue?.potassiumKgHa ?? 0) + (nextValue?.potassiumKgHa ?? 0),
        };
  const nutrientExportKgHa = sumNutrients(
    prior.nutrientExportKgHa,
    input.nutrientExportKgHa,
  );
  const nutrientReturnedKgHa = sumNutrients(
    prior.nutrientReturnedKgHa,
    input.nutrientReturnedKgHa,
  );
  return {
    ...prior,
    ...(nutrientExportKgHa === undefined ? {} : { nutrientExportKgHa }),
    ...(nutrientReturnedKgHa === undefined ? {} : { nutrientReturnedKgHa }),
    day: Math.max(prior.day, input.day),
    bushels: prior.bushels + input.bushels,
    quantity: prior.quantity + input.quantity,
    unit: input.unit,
    moisturePct: input.moisturePct,
    grade: worstGrade([prior.grade, input.grade]),
    ...(testWeight === undefined ? {} : { testWeightLbPerBu: testWeight }),
    ...(crustingLossShare === undefined ? {} : { crustingLossShare }),
    ...(starvationLossPct === undefined ? {} : { starvationLossPct }),
    revenueCents,
    costCents,
    netCents: revenueCents - costCents,
    completions: prior.completions + 1,
    lastOrderId: input.orderId,
  };
}

/**
 * Writes one summary per field/crop-year, idempotently: an exact replay returns
 * the input reference unchanged, a repeat cut or zoned pass aggregates into the
 * existing row, retention keeps four years, and order stays canonical.
 */
export function upsertHarvestSummary(
  records: readonly HarvestSummaryRecord[],
  input: HarvestSummaryInput,
): readonly HarvestSummaryRecord[] {
  const key = harvestSummaryKey(input);
  const index = records.findIndex(
    (record) => harvestSummaryKey(record) === key,
  );
  let next: readonly HarvestSummaryRecord[];
  if (index >= 0) {
    const prior = records[index];
    if (prior === undefined || prior.lastOrderId === input.orderId) {
      return records;
    }
    next = records.map((record, position) =>
      position === index ? mergeHarvestSummary(prior, input) : record,
    );
  } else {
    next = [
      ...records,
      {
        fieldId: input.fieldId,
        cropId: input.cropId,
        yearIndex: input.yearIndex,
        day: input.day,
        acres: input.acres,
        bushels: input.bushels,
        quantity: input.quantity,
        unit: input.unit,
        moisturePct: input.moisturePct,
        grade: input.grade,
        ...(input.testWeightLbPerBu === undefined ||
        input.testWeightLbPerBu === null
          ? {}
          : { testWeightLbPerBu: input.testWeightLbPerBu }),
        ...(input.crustingLossShare === undefined
          ? {}
          : { crustingLossShare: input.crustingLossShare }),
        ...(input.nutrientExportKgHa === undefined
          ? {}
          : { nutrientExportKgHa: input.nutrientExportKgHa }),
        ...(input.nutrientReturnedKgHa === undefined
          ? {}
          : { nutrientReturnedKgHa: input.nutrientReturnedKgHa }),
        ...(input.starvationLossPct === undefined
          ? {}
          : { starvationLossPct: input.starvationLossPct }),
        revenueCents: input.revenueCents,
        costCents: input.costCents,
        netCents: input.revenueCents - input.costCents,
        completions: 1,
        lastOrderId: input.orderId,
      },
    ];
  }
  const years = [...new Set(next.map((record) => record.yearIndex))].sort(
    (left, right) => left - right,
  );
  const cutoff =
    years.length > HARVEST_SUMMARY_RETENTION_YEARS
      ? years[years.length - HARVEST_SUMMARY_RETENTION_YEARS]
      : undefined;
  return (
    cutoff === undefined
      ? [...next]
      : next.filter((record) => record.yearIndex >= cutoff)
  ).sort(compareHarvestSummaries);
}

/**
 * Validates the harvest summary seam at every phase boundary: four-year bound,
 * unique keys, ascending years, real field reference, in-year harvest day and
 * finite non-negative quantities with reconciling money.
 */
export function assertHarvestSummaryState(state: FarmState): void {
  const records = state.harvestSummaries ?? [];
  const fieldIds = new Set(state.fields.map((field) => field.id));
  const keys = new Set<string>();
  const years = new Set<number>();
  let previousYear = -1;
  for (const record of records) {
    const key = harvestSummaryKey(record);
    if (keys.has(key)) {
      throw new TypeError(`harvest summary ${key} is duplicated`);
    }
    keys.add(key);
    if (record.fieldId.length === 0 || !fieldIds.has(record.fieldId)) {
      throw new TypeError(`harvest summary ${key} names an unknown field`);
    }
    if (record.cropId.length === 0) {
      throw new TypeError(`harvest summary ${key} has an empty crop id`);
    }
    if (
      !Number.isSafeInteger(record.yearIndex) ||
      record.yearIndex < 0 ||
      record.yearIndex < previousYear ||
      record.yearIndex > state.clock.yearIndex
    ) {
      throw new TypeError(`harvest summary ${key} has an invalid year`);
    }
    previousYear = record.yearIndex;
    if (
      !Number.isSafeInteger(record.day) ||
      record.day < 1 ||
      record.day > DAYS_PER_CROP_YEAR
    ) {
      throw new TypeError(`harvest summary ${key} has an invalid day`);
    }
    if (!Number.isFinite(record.acres) || record.acres <= 0) {
      throw new TypeError(`harvest summary ${key} has invalid acres`);
    }
    if (!Number.isFinite(record.bushels) || record.bushels < 0) {
      throw new TypeError(`harvest summary ${key} has negative bushels`);
    }
    if (!Number.isFinite(record.quantity) || record.quantity < 0) {
      throw new TypeError(`harvest summary ${key} has a negative quantity`);
    }
    if (record.unit.length === 0) {
      throw new TypeError(`harvest summary ${key} has an empty unit`);
    }
    if (
      record.moisturePct !== null &&
      (!Number.isFinite(record.moisturePct) ||
        record.moisturePct < 0 ||
        record.moisturePct > 100)
    ) {
      throw new TypeError(`harvest summary ${key} has invalid moisture`);
    }
    if (record.grade !== null && record.grade.length === 0) {
      throw new TypeError(`harvest summary ${key} has an empty grade`);
    }
    if (
      record.testWeightLbPerBu !== undefined &&
      record.testWeightLbPerBu !== null &&
      (!Number.isFinite(record.testWeightLbPerBu) ||
        record.testWeightLbPerBu < 0)
    ) {
      throw new TypeError(`harvest summary ${key} has invalid test weight`);
    }
    if (
      record.crustingLossShare !== undefined &&
      (!Number.isFinite(record.crustingLossShare) ||
        record.crustingLossShare < 0 ||
        record.crustingLossShare > 1)
    ) {
      throw new TypeError(`harvest summary ${key} has invalid crusting share`);
    }
    if (
      !Number.isSafeInteger(record.revenueCents) ||
      record.revenueCents < 0 ||
      !Number.isSafeInteger(record.costCents) ||
      record.costCents < 0
    ) {
      throw new TypeError(`harvest summary ${key} has invalid money`);
    }
    if (
      !Number.isSafeInteger(record.netCents) ||
      record.netCents !== record.revenueCents - record.costCents
    ) {
      throw new TypeError(`harvest summary ${key} has inconsistent net cents`);
    }
    if (!Number.isSafeInteger(record.completions) || record.completions < 1) {
      throw new TypeError(`harvest summary ${key} has invalid completions`);
    }
    if (record.lastOrderId.length === 0) {
      throw new TypeError(`harvest summary ${key} has an empty order id`);
    }
    years.add(record.yearIndex);
  }
  if (years.size > HARVEST_SUMMARY_RETENTION_YEARS) {
    throw new TypeError(
      `harvest summaries exceed the ${HARVEST_SUMMARY_RETENTION_YEARS}-year retention`,
    );
  }
}
