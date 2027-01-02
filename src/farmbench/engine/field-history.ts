/** Bounded field crop-history records used by rotation and carryover rules. */
import { groupBy, mapValues, sortBy, takeLast, uniqueBy, values } from 'remeda';
import {
  ROTATION_INTERVAL_YEARS,
  ROTATION_PATHOGEN_HOST_GROUPS,
} from './crop-quality.ts';
import type { FieldHistoryEntry, FieldState } from './state/types.ts';

export type StrictPolicy = 'advisory' | 'strict';

/** Bounded seasons kept in a field's crop-history store and per-zone series. */
export const MAX_FIELD_HISTORY_SEASONS = 4;

/**
 * Defensive floor of the rotation-acceptance penalty factor. Purpose: the
 * published terms (interval 0.12 max + consecutive 0.15 max) only ever reach
 * 0.73, so the floor binds only if those terms are retuned. Owner: field
 * history; Sync: the invariant and the planting responses read the same
 * `rotationAcceptance` result.
 */
export const ROTATION_ACCEPTANCE_PENALTY_FLOOR = 0.7;

/** Structured field history record exchanged between field history callers. */
export interface FieldHistoryRecord {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly yieldPerAcre?: number;
  /**
   * Banked cover-crop nitrogen credit (lb/ac) recorded at termination.
   * Purpose: keeps the cover-mix N credit out of the grain `yieldPerAcre`
   * slot, which is a harvest quantity. Owner: engine cover termination;
   * Sync: reads fall back to `yieldPerAcre` for legacy records.
   */
  readonly nitrogenCreditLbAc?: number;
}

/**
 * Writes a record keeping the most recent four seasons. The year key is
 * authoritative, so a double crop replaces that season instead of colliding with
 * the one-row-per-year invariant; `yieldPerAcre` is optional for plantings.
 */
export function withFieldHistory<
  T extends { readonly fieldHistory?: readonly FieldHistoryRecord[] },
>(
  field: T,
  cropId: string,
  yearIndex: number,
  yieldPerAcre?: number,
  nitrogenCreditLbAc?: number,
): T {
  const record: FieldHistoryRecord = {
    cropId,
    yearIndex,
    ...(yieldPerAcre === undefined ? {} : { yieldPerAcre }),
    ...(nitrogenCreditLbAc === undefined ? {} : { nitrogenCreditLbAc }),
  };
  const history: FieldHistoryRecord[] = [];
  let replaced = false;
  for (const entry of field.fieldHistory ?? []) {
    if (entry.yearIndex !== yearIndex) {
      history.push(entry);
      continue;
    }
    if (!replaced) {
      history.push(record);
      replaced = true;
    }
  }
  if (!replaced) history.push(record);
  return {
    ...field,
    fieldHistory: history.slice(-MAX_FIELD_HISTORY_SEASONS),
  };
}

/**
 * True when a crop-year already has a history row. Purpose: repeat-cut crops
 * append one record per cut, so rotation must not count each cut as a season.
 * Owner: engine/field-history; Sync: shared by field and zone-series guards
 * below, keyed on the same `(cropId, yearIndex)` pair as rotation helpers.
 */
export function hasHistoryRecordForCropYear(
  history:
    | readonly { readonly cropId: string; readonly yearIndex: number }[]
    | undefined,
  cropId: string,
  yearIndex: number,
): boolean {
  return (history ?? []).some(
    (record) => record.cropId === cropId && record.yearIndex === yearIndex,
  );
}

/**
 * Appends a field history row at most once per crop-year, so repeat calls from a
 * lifecycle agent cannot flood the bounded store; a different crop replaces that
 * season through the year-authoritative writer.
 */
export function withFieldHistoryOncePerCropYear<
  T extends { readonly fieldHistory?: readonly FieldHistoryRecord[] },
>(
  field: T,
  cropId: string,
  yearIndex: number,
  yieldPerAcre?: number,
  nitrogenCreditLbAc?: number,
): T {
  if (hasHistoryRecordForCropYear(field.fieldHistory, cropId, yearIndex)) {
    return field;
  }
  return withFieldHistory(
    field,
    cropId,
    yearIndex,
    yieldPerAcre,
    nitrogenCreditLbAc,
  );
}

/** The recent crop sequence, oldest first (e.g. corn-soy-corn). */
export function cropHistorySequence(
  history: readonly FieldHistoryRecord[] | undefined,
): readonly string[] {
  return (history ?? []).map((record) => record.cropId);
}

// @lat: [[land-water#Land, leases, and water#Crop history and rotation]]
/** Years since the crop last appeared, or null on new ground. */
export function yearsSinceHistoryCrop(
  history: readonly FieldHistoryRecord[] | undefined,
  cropId: string,
  currentYearIndex: number,
): number | null {
  let lastYear: number | null = null;
  for (const record of history ?? []) {
    if (
      record.cropId === cropId &&
      (lastYear === null || record.yearIndex > lastYear)
    ) {
      lastYear = record.yearIndex;
    }
  }
  if (lastYear === null) return null;
  return Math.max(0, currentYearIndex - lastYear);
}

/** Acceptance result for planting a crop after the recorded rotation. */
export interface RotationAcceptance {
  readonly accepted: boolean;
  readonly yearsSince: number | null;
  readonly requiredIntervalYears: number;
  readonly consecutiveYears: number;
  readonly reasons: readonly string[];
  /** Multiplier applied to yield quality when the rotation is tight. */
  readonly penaltyFactor: number;
  readonly code?: 'ROTATION_REJECTED';
  readonly rejected?: boolean;
  readonly enablingTool?: string;
  readonly advice?: string;
  /** Crop year the crop may be planted again without a rotation refusal. */
  readonly waitUntilYearIndex?: number;
  /** A crop whose rotation interval is already satisfied on this field. */
  readonly alternativeCropId?: string;
}

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/**
 * Checks a planting against the crop's published rotation interval. Planting
 * too soon is allowed (agent free will) but carries a disease/weed penalty;
 * only impossible records return accepted=false.
 */
export function rotationAcceptance(input: {
  readonly history: readonly FieldHistoryRecord[] | undefined;
  readonly cropId: string;
  readonly currentYearIndex: number;
  readonly intervalYears?: number;
  readonly policy?: StrictPolicy;
}): RotationAcceptance {
  if (!Number.isInteger(input.currentYearIndex) || input.currentYearIndex < 0) {
    throw new RangeError('current year index must be a non-negative integer');
  }
  const requiredIntervalYears = Math.max(
    0,
    input.intervalYears ?? ROTATION_INTERVAL_YEARS[input.cropId] ?? 0,
  );
  const yearsSince = yearsSinceHistoryCrop(
    input.history,
    input.cropId,
    input.currentYearIndex,
  );
  let consecutiveYears = 0;
  const history = input.history ?? [];
  for (let index = history.length - 1; index >= 0; index -= 1) {
    if (history[index]?.cropId !== input.cropId) break;
    consecutiveYears += 1;
  }
  const reasons: string[] = [];
  if (yearsSince !== null && yearsSince < requiredIntervalYears) {
    reasons.push(
      `${input.cropId} should wait ${requiredIntervalYears} years; only ${yearsSince} elapsed`,
    );
  }
  if (consecutiveYears > 0) {
    reasons.push(
      `${input.cropId} on ${consecutiveYears + 1} consecutive seasons`,
    );
  }
  const intervalPenalty =
    yearsSince === null || requiredIntervalYears <= 0
      ? 0
      : Math.max(
          0,
          (requiredIntervalYears - yearsSince) / requiredIntervalYears,
        ) * 0.12;
  const consecutivePenalty = Math.min(0.15, consecutiveYears * 0.04);
  const acceptance: RotationAcceptance = {
    accepted: true,
    yearsSince,
    requiredIntervalYears,
    consecutiveYears,
    reasons,
    penaltyFactor: Math.max(
      ROTATION_ACCEPTANCE_PENALTY_FLOOR,
      1 - intervalPenalty - consecutivePenalty,
    ),
  };
  if (input.policy !== 'strict' || reasons.length === 0) return acceptance;
  const waitUntilYearIndex =
    yearsSince === null
      ? undefined
      : input.currentYearIndex +
        Math.max(0, requiredIntervalYears - yearsSince);
  const alternativeCropId = Object.keys(ROTATION_INTERVAL_YEARS).find(
    (candidate) => {
      if (candidate === input.cropId) return false;
      const interval = ROTATION_INTERVAL_YEARS[candidate] ?? 0;
      if (interval <= 0) return true;
      const since = yearsSinceHistoryCrop(
        input.history,
        candidate,
        input.currentYearIndex,
      );
      return since === null || since >= interval;
    },
  );
  return {
    ...acceptance,
    accepted: false,
    rejected: true,
    code: 'ROTATION_REJECTED',
    enablingTool: 'plant_field',
    advice: `rotate ${input.cropId} to another crop or wait for the published ${requiredIntervalYears}-year interval`,
    ...(waitUntilYearIndex === undefined ? {} : { waitUntilYearIndex }),
    ...(alternativeCropId === undefined ? {} : { alternativeCropId }),
  };
}

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
/** Crop diversity 0..1 across the bounded history; monoculture scores zero. */
export function rotationDiversityIndex(
  history: readonly FieldHistoryRecord[] | undefined,
  options?: { readonly emptyValue?: number },
): number | undefined {
  const records = history ?? [];
  if (records.length === 0) return options?.emptyValue;
  const distinct = new Set(records.map((record) => record.cropId)).size;
  return Math.max(
    0,
    Math.min(1, (distinct - 1) / Math.max(1, records.length - 1)),
  );
}

export interface RotationDiversityAdvisory {
  readonly fieldId: string;
  readonly seasons: number;
  readonly distinctCrops: number;
  readonly diversityIndex?: number;
  readonly basis: 'observed-history' | 'empty-history';
}

export function rotationDiversityAdvisory(
  field: Pick<FieldState, 'id' | 'fieldHistory'>,
): RotationDiversityAdvisory {
  const history = field.fieldHistory ?? [];
  const index = rotationDiversityIndex(history);
  return {
    fieldId: field.id,
    seasons: history.length,
    distinctCrops: new Set(history.map((record) => record.cropId)).size,
    ...(index === undefined ? {} : { diversityIndex: index }),
    basis: index === undefined ? 'empty-history' : 'observed-history',
  };
}

/**
 * Zone-keyed history store: keyed by `(fieldId, zoneId)`, bounded to four seasons,
 * with legacy field history the merge of the zone series. Pure store helpers only.
 */

/** Zone history key: `fieldId:zoneId`. */
export function zoneHistoryKey(fieldId: string, zoneId: string): string {
  if (fieldId.length === 0 || zoneId.length === 0) {
    throw new RangeError('field and zone ids must not be empty');
  }
  return `${fieldId}:${zoneId}`;
}

/** Per-(field, zone) bounded history series. */
export type ZonedHistoryStore = Readonly<
  Record<string, readonly FieldHistoryRecord[]>
>;

/** History for one zone; empty series when the zone has no records. */
export function historyForZone(
  store: ZonedHistoryStore | undefined,
  fieldId: string,
  zoneId: string,
): readonly FieldHistoryRecord[] {
  if (store === undefined) return [];
  return store[zoneHistoryKey(fieldId, zoneId)] ?? [];
}

/** History for one zone id within a field's `zoneHistories` map. */
export function historyForFieldZone(
  zoneHistories: FieldState['zoneHistories'],
  zoneId: string,
): readonly FieldHistoryEntry[] {
  if (zoneHistories === undefined) return [];
  return zoneHistories[zoneId] ?? [];
}

/**
 * Appends a record to one zone series, keeping the most recent four.
 * Pure; caller owns the store.
 */
export function withZonedHistory(
  store: ZonedHistoryStore | undefined,
  fieldId: string,
  zoneId: string,
  cropId: string,
  yearIndex: number,
  yieldPerAcre?: number,
  nitrogenCreditLbAc?: number,
): ZonedHistoryStore {
  if (cropId.length === 0) {
    throw new RangeError('zone history entry needs a crop id');
  }
  if (!Number.isInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError(
      'zone history year index must be a non-negative integer',
    );
  }
  const key = zoneHistoryKey(fieldId, zoneId);
  const record: FieldHistoryEntry = {
    cropId,
    yearIndex,
    ...(yieldPerAcre === undefined ? {} : { yieldPerAcre }),
    ...(nitrogenCreditLbAc === undefined ? {} : { nitrogenCreditLbAc }),
  };
  const next = takeLast(
    sortBy(
      [
        ...(store?.[key] ?? []).filter(
          (entry) =>
            !(entry.cropId === cropId && entry.yearIndex === yearIndex),
        ),
        record,
      ],
      (entry) => entry.yearIndex,
    ),
    MAX_FIELD_HISTORY_SEASONS,
  );
  return { ...(store ?? {}), [key]: next };
}

/**
 * Legacy field-level merge of per-zone series: latest record per year wins,
 * bounded to the most recent four seasons.
 */
export function mergeZonedStoreToFieldHistory(
  store: ZonedHistoryStore | undefined,
  fieldId: string,
  zoneIds: readonly string[],
): FieldHistoryRecord[] {
  const series: FieldHistoryRecord[] = [];
  for (const zoneId of zoneIds) {
    series.push(...historyForZone(store, fieldId, zoneId));
  }
  const latest = new Map<number, FieldHistoryRecord>();
  for (const record of [...series].sort(
    (earlierRecord, laterRecord) =>
      earlierRecord.yearIndex - laterRecord.yearIndex,
  )) {
    latest.set(record.yearIndex, record);
  }
  return [...latest.values()]
    .sort(
      (earlierRecord, laterRecord) =>
        earlierRecord.yearIndex - laterRecord.yearIndex,
    )
    .slice(-MAX_FIELD_HISTORY_SEASONS);
}

/** Merges a field's `zoneHistories` map to legacy field history. */
export function mergeFieldZoneHistoriesToField(
  zoneHistories: FieldState['zoneHistories'],
): FieldHistoryEntry[] {
  const series: FieldHistoryEntry[] = [];
  for (const records of Object.values(zoneHistories ?? {})) {
    series.push(...records);
  }
  const latest = new Map<number, FieldHistoryEntry>();
  for (const record of [...series].sort(
    (earlierRecord, laterRecord) =>
      earlierRecord.yearIndex - laterRecord.yearIndex,
  )) {
    latest.set(record.yearIndex, record);
  }
  return [...latest.values()]
    .sort(
      (earlierRecord, laterRecord) =>
        earlierRecord.yearIndex - laterRecord.yearIndex,
    )
    .slice(-MAX_FIELD_HISTORY_SEASONS);
}

/**
 * Folds zoned history into the legacy field store so rotation helpers see a zoned
 * cover termination; deduped on (cropId, yearIndex) and bounded to four seasons.
 */
export function mergePriorCropHistoriesToField(
  zones: readonly {
    readonly priorCropHistory?: readonly FieldHistoryEntry[];
  }[],
  fieldHistory: readonly FieldHistoryEntry[] | undefined,
): FieldHistoryEntry[] {
  const existing = fieldHistory ?? [];
  const existingKeys = new Set(
    existing.map((entry) => `${entry.cropId}:${entry.yearIndex}`),
  );
  const zoneOnly = uniqueBy(
    zones.flatMap((zone) => zone.priorCropHistory ?? []),
    (entry) => `${entry.cropId}:${entry.yearIndex}`,
  ).filter((entry) => !existingKeys.has(`${entry.cropId}:${entry.yearIndex}`));
  // The field store is authoritative for a year it already carries: a stale
  // zone row for the same year must never roll it back to an earlier crop.
  const latestByYear: Record<number, FieldHistoryEntry> = mapValues(
    groupBy(zoneOnly, (record) => record.yearIndex),
    (records) => records.reduce((_, record) => record),
  );
  for (const entry of existing) latestByYear[entry.yearIndex] = entry;
  return takeLast(
    sortBy(values(latestByYear), (record) => record.yearIndex),
    MAX_FIELD_HISTORY_SEASONS,
  );
}

/**
 * Records a harvest on a field, keyed by zone when `zoneId` names a zone in
 * `field.zones`. The zone series appends the record and `fieldHistory`
 * refreshes as the legacy merge of all zone series; without a zone id (or
 * on a zone-less legacy field) this degrades to `withFieldHistory`.
 */
export function withFieldAndZoneHistory<
  T extends Pick<FieldState, 'id' | 'fieldHistory' | 'zoneHistories' | 'zones'>,
>(
  field: T,
  cropId: string,
  yearIndex: number,
  yieldPerAcre?: number,
  zoneId?: string,
  nitrogenCreditLbAc?: number,
): T {
  const zoneKnown =
    zoneId !== undefined &&
    (field.zones ?? []).some((zone) => zone.id === zoneId);
  if (!zoneKnown || zoneId === undefined) {
    return withFieldHistory(
      field,
      cropId,
      yearIndex,
      yieldPerAcre,
      nitrogenCreditLbAc,
    );
  }
  const store = withZonedHistory(
    {
      [zoneHistoryKey(field.id, zoneId)]: historyForFieldZone(
        field.zoneHistories,
        zoneId,
      ),
    },
    field.id,
    zoneId,
    cropId,
    yearIndex,
    yieldPerAcre,
    nitrogenCreditLbAc,
  );
  const zoneHistories = {
    ...(field.zoneHistories ?? {}),
    [zoneId]: historyForZone(store, field.id, zoneId),
  };
  return {
    ...field,
    zoneHistories,
    fieldHistory: mergeFieldZoneHistoriesToField(zoneHistories),
  };
}

/**
 * Zone-aware once-per-crop-year guard. Purpose: a repeat cut on one zone must
 * not add a second history row for that crop-year to the zone series or the
 * merged field store. Owner: engine/field-history; Sync: reads the same zone
 * key as `withFieldAndZoneHistory` and delegates to it on a new crop-year.
 */
export function withFieldAndZoneHistoryOncePerCropYear<
  T extends Pick<FieldState, 'id' | 'fieldHistory' | 'zoneHistories' | 'zones'>,
>(
  field: T,
  cropId: string,
  yearIndex: number,
  yieldPerAcre?: number,
  zoneId?: string,
  nitrogenCreditLbAc?: number,
): T {
  const zoneKnown =
    zoneId !== undefined &&
    (field.zones ?? []).some((zone) => zone.id === zoneId);
  const history =
    zoneKnown && zoneId !== undefined
      ? historyForFieldZone(field.zoneHistories, zoneId)
      : field.fieldHistory;
  if (hasHistoryRecordForCropYear(history, cropId, yearIndex)) return field;
  return withFieldAndZoneHistory(
    field,
    cropId,
    yearIndex,
    yieldPerAcre,
    zoneId,
    nitrogenCreditLbAc,
  );
}

/**
 * Rotation penalty isolated to a single zone's series. Delegates to
 * `rotationAcceptance` (same thresholds); reads the zone store instead of
 * the field store.
 */
export function rotationPenaltyForZoneHistory(
  history: readonly FieldHistoryRecord[] | undefined,
  cropId: string,
  currentYearIndex: number,
): {
  readonly penaltyFactor: number;
  readonly consecutiveYears: number;
  readonly reasons: readonly string[];
} {
  const acceptance = rotationAcceptance({
    history,
    cropId,
    currentYearIndex,
  });
  return {
    penaltyFactor: acceptance.penaltyFactor,
    consecutiveYears: acceptance.consecutiveYears,
    reasons: acceptance.reasons,
  };
}

/**
 * Rotation penalty for one zone within a keyed store.
 *
 * @intentional-unwired advisory helper: the live zone path reads
 * `field.zoneHistories` through `rotationPenaltyForFieldZone`, so this
 * `fieldId:zoneId` keyed form stays as a pure helper for tests and legacy
 * store readers.
 */
export function rotationPenaltyForZonedStore(
  store: ZonedHistoryStore | undefined,
  fieldId: string,
  zoneId: string,
  cropId: string,
  currentYearIndex: number,
): {
  readonly penaltyFactor: number;
  readonly consecutiveYears: number;
  readonly reasons: readonly string[];
} {
  return rotationPenaltyForZoneHistory(
    historyForZone(store, fieldId, zoneId),
    cropId,
    currentYearIndex,
  );
}

/** Rotation penalty for one zone within a field's `zoneHistories` map. */
export function rotationPenaltyForFieldZone(
  field: Pick<FieldState, 'fieldHistory' | 'zoneHistories' | 'zones'>,
  zoneId: string,
  cropId: string,
  currentYearIndex: number,
): {
  readonly penaltyFactor: number;
  readonly consecutiveYears: number;
  readonly reasons: readonly string[];
} {
  const zoned = historyForFieldZone(field.zoneHistories, zoneId);
  // Zoned fields isolate per zone (empty series = new ground); zone-less
  // legacy fields read the field store.
  const hasZones = (field.zones ?? []).length > 0;
  const history = hasZones ? zoned : field.fieldHistory;
  return rotationPenaltyForZoneHistory(history, cropId, currentYearIndex);
}

/**
 * Acre-weighted zone-aware rotation penalty used by field-level quality
 * settlement. Zone-less standard fields return 1, so legacy hashes are frozen.
 */
export function zonedRotationPenaltyFactor(
  field: Pick<FieldState, 'acres' | 'fieldHistory' | 'zoneHistories' | 'zones'>,
  cropId: string,
  currentYearIndex: number,
): number {
  const zones = field.zones ?? [];
  if (zones.length === 0) return 1;
  let weightedPenalty = 0;
  let totalAcres = 0;
  for (const zone of zones) {
    if (!Number.isFinite(zone.acres) || zone.acres <= 0) continue;
    const penalty = rotationPenaltyForFieldZone(
      field,
      zone.id,
      cropId,
      currentYearIndex,
    ).penaltyFactor;
    weightedPenalty += penalty * zone.acres;
    totalAcres += zone.acres;
  }
  return totalAcres <= 0
    ? 1
    : Math.round((weightedPenalty / totalAcres) * 1000) / 1000;
}

/** A zone's bounded crop-history series mirrored into a field at harvest. */
export interface ZoneHistoryContribution {
  readonly zoneId: string;
  readonly history: readonly FieldHistoryEntry[] | undefined;
}

export function zoneHistoryContributionsFromZones(
  zones: readonly {
    readonly id: string;
    readonly priorCropHistory?: readonly FieldHistoryEntry[] | undefined;
  }[],
): readonly ZoneHistoryContribution[] {
  return zones.flatMap((zone) =>
    (zone.priorCropHistory?.length ?? 0) > 0
      ? [
          {
            zoneId: zone.id,
            history: zone.priorCropHistory,
          },
        ]
      : [],
  );
}

/**
 * Mirrors per-zone harvest histories into `field.zoneHistories` and refreshes
 * the legacy field merge. This makes the per-zone rotation store live for
 * `zonedRotationPenaltyFactor` on realism fields; zone-less fields are left
 * untouched so their legacy hashes stay frozen.
 */
export function withFieldZoneHistories<
  T extends Pick<FieldState, 'id' | 'fieldHistory' | 'zoneHistories' | 'zones'>,
>(field: T, contributions: readonly ZoneHistoryContribution[]): T {
  const zones = field.zones ?? [];
  if (zones.length === 0) return field;
  let mirrored: T = field;
  for (const contribution of contributions) {
    if (
      contribution.zoneId.length === 0 ||
      !zones.some((zone) => zone.id === contribution.zoneId)
    ) {
      continue;
    }
    // Replace this zone's series with the bounded, deduped contribution, then
    // refresh the legacy field merge through the shared zone-history writer.
    const cleared: T = {
      ...mirrored,
      zoneHistories: {
        ...(mirrored.zoneHistories ?? {}),
        [contribution.zoneId]: [],
      },
      fieldHistory: mergeFieldZoneHistoriesToField({
        ...(mirrored.zoneHistories ?? {}),
        [contribution.zoneId]: [],
      }),
    };
    const deduped = uniqueBy(
      sortBy(contribution.history ?? [], (entry) => entry.yearIndex),
      (entry) => `${entry.cropId}:${entry.yearIndex}`,
    );
    let next = cleared;
    for (const entry of deduped) {
      next = withFieldAndZoneHistory(
        next,
        entry.cropId,
        entry.yearIndex,
        entry.yieldPerAcre,
        contribution.zoneId,
        entry.nitrogenCreditLbAc,
      );
    }
    mirrored = next;
  }
  return mirrored;
}

/**
 * Initial 0..1 stand quality carried into a planting from prior harvest
 * history. Zoned fields with mirrored zone histories use the acre-weighted
 * zone penalty; legacy fields use the field-level rotation acceptance.
 */
/**
 * Acceptance-derived rotation factor for a field at planting. Purpose: keep the
 * `rotationAcceptance` verdict as the single acceptance seam; the legume +2%
 * successor credit (owned by `refinedRotationQualityFactor`) is not repeated
 * here, so a clean seedbed cannot clip it away.
 */
export function plantingRotationQuality(
  field: Pick<FieldState, 'acres' | 'fieldHistory' | 'zoneHistories' | 'zones'>,
  cropId: string,
  yearIndex: number,
): number {
  if (
    (field.zones ?? []).length > 0 &&
    Object.keys(field.zoneHistories ?? {}).length > 0
  ) {
    return zonedRotationPenaltyFactor(field, cropId, yearIndex);
  }
  return rotationAcceptance({
    history: field.fieldHistory,
    cropId,
    currentYearIndex: yearIndex,
  }).penaltyFactor;
}

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
/**
 * Crop-year rollover markers carried in the bounded field-history seam.
 * A planting row without a harvest yield is the persisted evidence that the
 * stand was left standing across the year boundary; no hidden state is read.
 * Owner: engine/field-history; Sync: every marker is derived from the same
 * `(cropId, yearIndex)` key used by rotation and `withFieldHistory`.
 */
export const UNHARVESTED_HISTORY_MARKERS: Readonly<Record<string, string>> =
  Object.freeze({
    pumpkin: 'unharvested_pumpkin',
    dry_bean: 'unharvested_dry_bean',
    canola: 'unharvested_canola',
    // `corn_early` is a management variant of corn, not a separate pathogen
    // host (both sit in the `corn_row_crop` host group), so its unharvested
    // carry-over is published under its own id and prices the same
    // bounded fitness haircut for a successor corn, corn_early or other
    // host-group crop.
    corn_early: 'unharvested_corn_early',
  });

/** Named unharvested marker for a crop, or undefined when none is published. */
export function unharvestedHistoryMarkerForCrop(
  cropId: string,
): string | undefined {
  return UNHARVESTED_HISTORY_MARKERS[cropId];
}

/**
 * True when a prior crop-year still holds an unharvested planting row for the
 * crop. A zero yield is a harvest, so only a missing yield marks a carry.
 */
export function hasUnharvestedHistoryMarker(
  history: readonly FieldHistoryEntry[] | undefined,
  cropId: string,
  currentYearIndex: number,
): boolean {
  return (history ?? []).some(
    (record) =>
      record.cropId === cropId &&
      record.yearIndex < currentYearIndex &&
      record.yieldPerAcre === undefined,
  );
}

/**
 * Writes the persisted carry-over marker for a marked crop: a planting-season
 * history row with no harvest yield. Idempotent per `(cropId, yearIndex)`, and a
 * no-op for crops without a published marker, so legacy fields stay identical.
 * The harvest path replaces this row with a yielded one, clearing the marker.
 */
export function withUnharvestedCarryoverMarker<
  T extends { readonly fieldHistory?: readonly FieldHistoryRecord[] },
>(field: T, cropId: string, yearIndex: number): T {
  if (unharvestedHistoryMarkerForCrop(cropId) === undefined) return field;
  if (hasHistoryRecordForCropYear(field.fieldHistory, cropId, yearIndex)) {
    return field;
  }
  return withFieldHistory(field, cropId, yearIndex);
}

/** All named unharvested markers present in a field's history. */
export function unharvestedHistoryMarkers(
  history: readonly FieldHistoryEntry[] | undefined,
  currentYearIndex: number,
): readonly string[] {
  return Object.entries(UNHARVESTED_HISTORY_MARKERS)
    .filter(([cropId]) =>
      hasUnharvestedHistoryMarker(history, cropId, currentYearIndex),
    )
    .map(([, marker]) => marker)
    .sort();
}

/** Per relevant unharvested marker, the bounded stand-fitness haircut. */
export const UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER = 0.06;

/** Hard floor of the combined unharvested-carryover fitness factor. */
export const UNHARVESTED_CARRYOVER_FITNESS_FLOOR = 0.82;

/**
 * Next-year planting-fitness factor for a prior unharvested stand left on the
 * field. A successor on the same crop, or on a crop sharing the marked crop's
 * published pathogen host group, inherits bounded pathogen/weed/residue
 * pressure through the existing fitness path. No matching marker returns
 * exactly 1, so legacy fields without markers stay bit-identical.
 */
export function unharvestedCarryoverFitnessFactor(
  history: readonly FieldHistoryEntry[] | undefined,
  cropId: string,
  currentYearIndex: number,
): number {
  const hostGroup = ROTATION_PATHOGEN_HOST_GROUPS[cropId];
  let relevantMarkers = 0;
  for (const markedCropId of Object.keys(UNHARVESTED_HISTORY_MARKERS)) {
    if (markedCropId !== cropId) {
      if (hostGroup === undefined) continue;
      if (
        (ROTATION_PATHOGEN_HOST_GROUPS[markedCropId] ?? markedCropId) !==
        hostGroup
      ) {
        continue;
      }
    }
    if (hasUnharvestedHistoryMarker(history, markedCropId, currentYearIndex)) {
      relevantMarkers += 1;
    }
  }
  if (relevantMarkers === 0) return 1;
  return Math.min(
    1,
    Math.max(
      UNHARVESTED_CARRYOVER_FITNESS_FLOOR,
      Math.round(
        (1 - relevantMarkers * UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER) *
          10_000,
      ) / 10_000,
    ),
  );
}

/**
 * Root crops whose harvested field carries a mandatory next-season plow duty.
 * Mirrors `PLOW_REQUIRED_AFTER_CROPS` without importing the settlement module.
 */
export const PLOW_OBLIGATION_HISTORY_MARKERS: Readonly<Record<string, string>> =
  Object.freeze({
    potato: 'potato_plow_due',
    sugar_beet: 'sugar_beet_plow_due',
  });

/** Named plow marker for a root crop, or undefined when none is published. */
export function plowObligationMarkerForCrop(
  cropId: string,
): string | undefined {
  return PLOW_OBLIGATION_HISTORY_MARKERS[cropId];
}

/**
 * A still-open next-season plow obligation derived from the latest harvested
 * root-crop season in field history. The caller's `plowRequiredNext` seam is
 * the authority for whether the inversion pass was actually booked; this
 * helper only attributes the obligation to its crop and year.
 */
export function plowObligationFromHistory(
  history: readonly FieldHistoryEntry[] | undefined,
  currentYearIndex: number,
  plowRequiredNext: boolean | undefined,
): {
  readonly marker: string;
  readonly cropId: string;
  readonly yearIndex: number;
} | null {
  if (plowRequiredNext !== true) return null;
  for (let index = (history ?? []).length - 1; index >= 0; index -= 1) {
    const record = history?.[index];
    if (record === undefined || record.yearIndex >= currentYearIndex) continue;
    const marker = plowObligationMarkerForCrop(record.cropId);
    if (marker === undefined || record.yieldPerAcre === undefined) continue;
    return { marker, cropId: record.cropId, yearIndex: record.yearIndex };
  }
  return null;
}

/** True when a follower planting is gated by an outstanding plow duty. */
export function followerPlantingBlockedByPlow(
  history: readonly FieldHistoryEntry[] | undefined,
  currentYearIndex: number,
  plowRequiredNext: boolean | undefined,
): boolean {
  return (
    plowObligationFromHistory(history, currentYearIndex, plowRequiredNext) !==
    null
  );
}
