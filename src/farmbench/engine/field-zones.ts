/** field zones: field zones — types, roll-ups, builder, history, loader/invariant validators.
 *
 * Scope: zones only. Contracts in `state/realism-contracts.ts` are read-only
 * (RFC to change); this module composes them without editing them. Grid truth
 * belongs to spatial simulation, per-pass coverage/progress to work-order coverage, per-zone planting
 * to per-zone cropping, presentation to reporting.
 */

import {
  withFieldZoneHistories,
  zoneHistoryContributionsFromZones,
  zoneHistoryKey,
} from './field-history.ts';
import type { SoilState } from './soil.ts';
import { buildManagementZones } from './soil-variable-rate.ts';
import { buildFieldGridRef } from './spatial/field-grid-ref.ts';
import type { ZoneState } from './state/realism-contracts.ts';
import type {
  FarmState,
  FieldHistoryEntry,
  FieldState,
} from './state/types.ts';

export type { ZoneState };
/** Structured zone soil exchanged between field zones callers. */
export interface ZoneSoil {
  readonly acres: number;
  readonly soil: SoilState;
}

/** Shared field zones min constant used across field zones calculations. */
export const FIELD_ZONES_MIN = 1;
// @lat: [[spatial-realism#Spatial realism#Field zones]]
/** Shared field zones max constant used across field zones calculations. */
export const FIELD_ZONES_MAX = 6;
/** Shared zone yield potential min constant used across field zones calculations. */
export const ZONE_YIELD_POTENTIAL_MIN = 0;
/** Shared zone yield potential max constant used across field zones calculations. */
export const ZONE_YIELD_POTENTIAL_MAX = 200;
// @lat: [[scheduler#Work scheduling#Work orders]]
/** Tolerance matching invariants-advanced-systems zone-acres checks. */
export const ZONE_ACRES_TOLERANCE = 0.01;

const DRAINAGE_CLASSES = new Set(['poor', 'moderate', 'good', 'excessive']);

/** Total zone acres (ignores non-finite/negative entries as zero). */
export function zoneAcresTotal(
  zones: readonly { readonly acres: number }[] | undefined,
): number {
  if (zones === undefined) return 0;
  let total = 0;
  for (const zone of zones) {
    if (Number.isFinite(zone.acres) && zone.acres > 0) total += zone.acres;
  }
  return total;
}

/** Unworked remainder: field acres minus zone acres, floored at zero. */
export function headlandAcres(
  fieldAcres: number,
  zones: readonly { readonly acres: number }[] | undefined,
): number {
  if (!Number.isFinite(fieldAcres) || fieldAcres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  return Math.max(0, fieldAcres - zoneAcresTotal(zones));
}

/**
 * Shared loader + invariant validator for realism `field.zones`.
 * Mirrors `assertRealismContracts` zone checks so catalog/scenario loading and
 * per-tick invariants agree. Throws TypeError on the first violation.
 */
export function assertFieldZones(
  fieldId: string,
  fieldAcres: number,
  zones: readonly ZoneState[] | undefined,
): void {
  if (zones === undefined) return;
  if (
    !Array.isArray(zones) ||
    zones.length < FIELD_ZONES_MIN ||
    zones.length > FIELD_ZONES_MAX
  ) {
    throw new TypeError(
      `field ${fieldId} zones must list ${FIELD_ZONES_MIN}..${FIELD_ZONES_MAX}`,
    );
  }
  if (!Number.isFinite(fieldAcres) || fieldAcres <= 0) {
    throw new TypeError(`field ${fieldId} has invalid acres for zone check`);
  }
  const ids = new Set<string>();
  let acres = 0;
  for (const zone of zones) {
    if (
      typeof zone.id !== 'string' ||
      zone.id.length === 0 ||
      ids.has(zone.id) ||
      !Number.isFinite(zone.acres) ||
      zone.acres <= 0 ||
      (zone.slopePct !== undefined &&
        !(
          Number.isFinite(zone.slopePct) &&
          zone.slopePct >= 0 &&
          zone.slopePct <= 100
        )) ||
      (zone.drainageClass !== undefined &&
        !DRAINAGE_CLASSES.has(zone.drainageClass)) ||
      (zone.yieldPotentialPct !== undefined &&
        !(
          Number.isFinite(zone.yieldPotentialPct) &&
          zone.yieldPotentialPct >= ZONE_YIELD_POTENTIAL_MIN &&
          zone.yieldPotentialPct <= ZONE_YIELD_POTENTIAL_MAX
        )) ||
      (zone.parentZoneId !== undefined &&
        (typeof zone.parentZoneId !== 'string' ||
          zone.parentZoneId.length === 0)) ||
      (zone.weedSeedbank !== undefined &&
        !(
          Number.isFinite(zone.weedSeedbank) &&
          zone.weedSeedbank >= 0 &&
          zone.weedSeedbank <= 1
        )) ||
      (zone.sprayDamage !== undefined &&
        !(
          Number.isFinite(zone.sprayDamage) &&
          zone.sprayDamage >= 0 &&
          zone.sprayDamage <= 1
        )) ||
      (zone.pestLevel !== undefined &&
        !(
          Number.isFinite(zone.pestLevel) &&
          zone.pestLevel >= 0 &&
          zone.pestLevel <= 1
        )) ||
      (zone.diseaseLevel !== undefined &&
        !(
          Number.isFinite(zone.diseaseLevel) &&
          zone.diseaseLevel >= 0 &&
          zone.diseaseLevel <= 1
        )) ||
      ((zone.lastScoutedYearIndex !== undefined ||
        zone.lastScoutedDay !== undefined) &&
        !(
          Number.isSafeInteger(zone.lastScoutedYearIndex) &&
          (zone.lastScoutedYearIndex as number) >= 0 &&
          Number.isSafeInteger(zone.lastScoutedDay) &&
          (zone.lastScoutedDay as number) >= 1 &&
          (zone.lastScoutedDay as number) <= 365
        )) ||
      (zone.progress !== undefined &&
        (typeof zone.progress !== 'object' ||
          Object.values(zone.progress as Readonly<Record<string, number>>).some(
            (value: unknown) =>
              typeof value !== 'number' ||
              !Number.isFinite(value) ||
              value < 0 ||
              value > 100,
          )))
    ) {
      throw new TypeError(
        `field ${fieldId} zone ${(zone as ZoneState).id} is invalid`,
      );
    }
    ids.add(zone.id);
    acres += zone.acres;
  }
  if (acres > fieldAcres + ZONE_ACRES_TOLERANCE) {
    throw new TypeError(
      `field ${fieldId} realism zone acres exceed field acres`,
    );
  }
}

/** Acres-weighted yield factor; 1-zone at 100 (or absent) is exactly legacy 1. */
export function fieldZonesYieldFactor(
  zones:
    | readonly { readonly acres: number; readonly yieldPotentialPct?: number }[]
    | undefined,
): number {
  if (zones === undefined || zones.length === 0) return 1;
  let weighted = 0;
  let totalAcres = 0;
  for (const zone of zones) {
    if (!Number.isFinite(zone.acres) || zone.acres <= 0) continue;
    const pct = zone.yieldPotentialPct ?? 100;
    weighted += (Math.max(0, Math.min(200, pct)) / 100) * zone.acres;
    totalAcres += zone.acres;
  }
  return totalAcres <= 0 ? 1 : weighted / totalAcres;
}

/**
 * Acres-weighted mean soil for a set of zone soils.
 * Numeric pools average; texture follows the largest zone (first on ties) so a
 * 1-zone roll-up is exactly the zone soil (legacy-identical).
 */
export function rollupSoilWeighted(entries: readonly ZoneSoil[]): SoilState {
  if (entries.length === 0) {
    throw new RangeError('at least one zone soil is required for roll-up');
  }
  let total = 0;
  for (const entry of entries) {
    if (!Number.isFinite(entry.acres) || entry.acres <= 0) {
      throw new RangeError('zone soil acres must be finite and positive');
    }
    total += entry.acres;
  }
  if (total <= 0) throw new RangeError('zone soil acres must sum positive');
  // 1-zone fast path: legacy-identical, no floating-point drift.
  if (entries.length === 1) return { ...(entries[0] as ZoneSoil).soil };
  const mean = (pick: (soil: SoilState) => number): number =>
    entries.reduce((sum, entry) => sum + pick(entry.soil) * entry.acres, 0) /
    total;
  let texture = entries[0]?.soil.texture;
  let best = -Infinity;
  for (const entry of entries) {
    if (entry.acres > best) {
      best = entry.acres;
      texture = entry.soil.texture;
    }
  }
  if (texture === undefined)
    throw new RangeError('zone soils are missing texture');
  return {
    texture,
    organicMatterPct: mean((s) => s.organicMatterPct),
    waterMm: mean((s) => s.waterMm),
    fieldCapacityMm: mean((s) => s.fieldCapacityMm),
    wiltingPointMm: mean((s) => s.wiltingPointMm),
    temperatureC: mean((s) => s.temperatureC),
    nitrogenKgHa: mean((s) => s.nitrogenKgHa),
    activeOrganicNitrogenKgHa: mean((s) => s.activeOrganicNitrogenKgHa),
    nitrateNitrogenKgHa: mean((s) => s.nitrateNitrogenKgHa),
    ammoniumNitrogenKgHa: mean((s) => s.ammoniumNitrogenKgHa),
    bulkDensityGcm3: mean((s) => s.bulkDensityGcm3),
    saturation: mean((s) => s.saturation),
    phosphorusKgHa: mean((s) => s.phosphorusKgHa),
    potassiumKgHa: mean((s) => s.potassiumKgHa),
    ph: mean((s) => s.ph),
  };
}

/** Structured zone scalar rollup exchanged between field zones callers. */
export interface ZoneScalarRollup {
  readonly weedSeedbank: number | null;
  readonly sprayDamage: number | null;
  readonly pestLevel: number | null;
  readonly diseaseLevel: number | null;
  /** Per-operation acres-weighted completion 0..100. */
  readonly progress: Readonly<Record<string, number>>;
}

/** Acres-weighted roll-up of optional zone scalars and per-operation progress. */
export function rollupZoneScalars(
  zones: readonly ZoneState[],
): ZoneScalarRollup {
  const total = zoneAcresTotal(zones);
  const weighted = (
    pick: (zone: ZoneState) => number | undefined,
  ): number | null => {
    let sum = 0;
    let acres = 0;
    for (const zone of zones) {
      const value = pick(zone);
      if (value === undefined) continue;
      if (!Number.isFinite(value)) continue;
      sum += value * zone.acres;
      acres += zone.acres;
    }
    return acres <= 0 ? null : sum / acres;
  };
  const operations = new Set<string>();
  for (const zone of zones) {
    for (const key of Object.keys(zone.progress ?? {})) operations.add(key);
  }
  const progress: Record<string, number> = {};
  for (const op of operations) {
    let sum = 0;
    let acres = 0;
    for (const zone of zones) {
      const value = zone.progress?.[op];
      if (value === undefined || !Number.isFinite(value)) continue;
      sum += value * zone.acres;
      acres += zone.acres;
    }
    if (acres > 0) progress[op] = sum / acres;
  }
  void total;
  return {
    weedSeedbank: weighted((z) => z.weedSeedbank),
    sprayDamage: weighted((z) => z.sprayDamage),
    pestLevel: weighted((z) => z.pestLevel),
    diseaseLevel: weighted((z) => z.diseaseLevel),
    progress,
  };
}

/** Structured zone sample exchanged between field zones callers. */
export interface ZoneSample {
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly organicMatterPct?: number;
  readonly id?: string;
  readonly xM?: number;
  readonly yM?: number;
}

/**
 * Samples → zones builder. Reuses the quantile splitter from
 * `soil-variable-rate.ts` (sorted on P, equal-acre groups) and maps the result
 * onto the frozen `ZoneState` contract. Acres are equal shares corrected so
 * the sum never exceeds the field (remainder is headland).
 */
export function buildFieldZonesFromSamples(input: {
  readonly acres: number;
  readonly samples: readonly ZoneSample[];
  readonly maxZones?: number;
  readonly soilClass?: string;
  readonly yieldPotentialFor?: (zone: {
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
    readonly ph: number;
    readonly organicMatterPct: number;
  }) => number;
}): ZoneState[] {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  const built = buildManagementZones({
    acres: input.acres,
    samples: input.samples.map((sample) => ({ ...sample })),
    maxZones: input.maxZones ?? 3,
  });
  const count = built.length;
  const share = Math.floor((input.acres / count) * 1000) / 1000;
  return built.map((zone, index) => {
    const last = index === count - 1;
    const acres = last
      ? Math.round((input.acres - share * (count - 1)) * 1000) / 1000
      : share;
    const yieldPotentialPct = Math.max(
      0,
      Math.min(
        200,
        Math.round(
          (input.yieldPotentialFor?.({
            phosphorusKgHa: zone.phosphorusKgHa,
            potassiumKgHa: zone.potassiumKgHa,
            ph: zone.ph,
            organicMatterPct: zone.organicMatterPct,
          }) ?? Math.max(70, Math.min(120, 75 + zone.phosphorusKgHa * 0.6))) *
            100,
        ) / 100,
      ),
    );
    return {
      id: `Z-${String(index + 1).padStart(2, '0')}`,
      acres,
      ...(input.soilClass === undefined ? {} : { soilClass: input.soilClass }),
      yieldPotentialPct,
    } satisfies ZoneState;
  });
}

/** Structured zone plan spec exchanged between field zones callers. */
export interface ZonePlanSpec {
  readonly id: string;
  readonly acres: number;
  readonly soilClass?: string;
  readonly slopePct?: number;
  readonly drainageClass?: 'poor' | 'moderate' | 'good' | 'excessive';
  readonly yieldPotentialPct?: number;
  readonly cropId?: string;
}

/**
 * Template/plan → zones builder. Promotes catalog `management-zones` template
 * fields (drainage_class, slope_pct, soil class) into per-field `ZoneState`
 * inputs with loader-grade validation (1..6 zones, sum <= field acres,
 * yieldPotential 0..200).
 */
export function buildFieldZonesFromPlan(input: {
  readonly fieldAcres: number;
  readonly zones: readonly ZonePlanSpec[];
}): ZoneState[] {
  const zones: ZoneState[] = input.zones.map((spec) => ({
    id: spec.id,
    acres: spec.acres,
    ...(spec.soilClass === undefined ? {} : { soilClass: spec.soilClass }),
    ...(spec.slopePct === undefined ? {} : { slopePct: spec.slopePct }),
    ...(spec.drainageClass === undefined
      ? {}
      : { drainageClass: spec.drainageClass }),
    ...(spec.yieldPotentialPct === undefined
      ? {}
      : { yieldPotentialPct: spec.yieldPotentialPct }),
    ...(spec.cropId === undefined ? {} : { cropId: spec.cropId }),
  }));
  assertFieldZones('planned-field', input.fieldAcres, zones);
  return zones;
}

/** Zone-scoped history entry keyed by (field, zone). */
export interface ZonedHistoryEntry extends FieldHistoryEntry {
  readonly zoneId: string;
}

/** Zone history key. */
export { zoneHistoryKey };

/**
 * Appends a zone history record, keeping only the most recent four seasons for
 * that (field implicit, zone) series. Pure; caller owns the per-zone store.
 */
export function appendZonedHistory(
  history: readonly ZonedHistoryEntry[] | undefined,
  entry: ZonedHistoryEntry,
): ZonedHistoryEntry[] {
  if (entry.zoneId.length === 0 || entry.cropId.length === 0) {
    throw new RangeError('zone history entry needs zone and crop ids');
  }
  if (!Number.isInteger(entry.yearIndex) || entry.yearIndex < 0) {
    throw new RangeError(
      'zone history year index must be a non-negative integer',
    );
  }
  return [...(history ?? []), entry].slice(-4);
}

/**
 * Legacy field-level merge of per-zone histories: latest record per
 * crop-year wins the yield figure, bounded to the most recent four seasons.
 */
export function mergeZonedHistoryToField(
  history: readonly ZonedHistoryEntry[],
): FieldHistoryEntry[] {
  const latest = new Map<number, ZonedHistoryEntry>();
  for (const record of [...history].sort(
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
    .slice(-4)
    .map((record) => ({
      cropId: record.cropId,
      yearIndex: record.yearIndex,
      ...(record.yieldPerAcre === undefined
        ? {}
        : { yieldPerAcre: record.yieldPerAcre }),
    }));
}

// @lat: [[land-water#Land, leases, and water#Crop history and rotation]]
/** Atomically commits sampled or planned zones to one field: the single writer
 * for `zones`, `zoneSoils` and `zoneHistories`, so a rejected plan cannot leave
 * a half-updated field. Acres must fit the field; each zone soil starts as a
 * copy of the field mean. */
export function createFieldZones(
  state: FarmState,
  fieldId: string,
  input: {
    readonly samples?: readonly ZoneSample[];
    readonly plan?: readonly ZonePlanSpec[];
    readonly maxZones?: number;
  },
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) {
    throw new TypeError(`unknown field ${fieldId} for zone commit`);
  }
  const hasSamples = input.samples !== undefined;
  const hasPlan = input.plan !== undefined;
  if (hasSamples === hasPlan) {
    throw new TypeError('zone commit needs exactly one of samples or plan');
  }
  const existingZones = field.zones ?? [];
  if (existingZones.length > 0) {
    const blockingStand = existingZones.find(
      (zone) =>
        zone.cropStand !== undefined &&
        zone.standStatus !== 'terminated' &&
        zone.standStatus !== 'fallow',
    );
    if (blockingStand !== undefined) {
      throw new TypeError(
        `cannot redefine zones on ${field.id}: zone ${blockingStand.id} has an active ${blockingStand.cropStand?.cropId ?? 'crop'} stand`,
      );
    }
    const blockingOrder = state.workOrders.find(
      (order) =>
        order.fieldId === field.id &&
        order.zones !== undefined &&
        order.zones.length > 0 &&
        order.status !== 'complete' &&
        order.status !== 'cancelled' &&
        order.status !== 'failed',
    );
    if (blockingOrder !== undefined) {
      throw new TypeError(
        `cannot redefine zones on ${field.id}: work order ${blockingOrder.id} is ${blockingOrder.status}`,
      );
    }
    const existingZoneIds = new Set(existingZones.map((zone) => zone.id));
    const blockingLot = state.inventory.find(
      (lot) =>
        typeof lot.zoneId === 'string' &&
        existingZoneIds.has(lot.zoneId) &&
        (lot.fieldId === undefined || lot.fieldId === field.id),
    );
    if (blockingLot !== undefined) {
      throw new TypeError(
        `cannot redefine zones on ${field.id}: inventory lot ${blockingLot.id} references zone ${blockingLot.zoneId}`,
      );
    }
  }
  const zones = hasSamples
    ? buildFieldZonesFromSamples({
        acres: field.acres,
        samples: input.samples ?? [],
        ...(input.maxZones === undefined ? {} : { maxZones: input.maxZones }),
        soilClass: field.soilClass,
      })
    : buildFieldZonesFromPlan({
        fieldAcres: field.acres,
        zones: input.plan ?? [],
      });
  assertFieldZones(field.id, field.acres, zones);
  const described = describeFieldZones({
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id ? { ...candidate, zones } : candidate,
    ),
  }).fields.find((candidate) => candidate.fieldId === field.id);
  if (described === undefined || described.zoneCount !== zones.length) {
    throw new TypeError(`zone commit reader disagreed for ${field.id}`);
  }
  const mirrored = withFieldZoneHistories(
    field,
    zoneHistoryContributionsFromZones(
      (field.zones ?? []) as readonly {
        readonly id: string;
        readonly priorCropHistory?: readonly FieldHistoryEntry[] | undefined;
      }[],
    ),
  );
  const zoneHistories: Record<string, readonly FieldHistoryEntry[]> = {};
  const zoneSoils: Record<string, FieldState['soil']> = {};
  for (const zone of zones) {
    zoneHistories[zone.id] =
      field.zoneHistories?.[zone.id] ?? mirrored.zoneHistories?.[zone.id] ?? [];
    zoneSoils[zone.id] = field.zoneSoils?.[zone.id]
      ? { ...field.zoneSoils[zone.id] }
      : { ...field.soil };
  }
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            zones,
            zoneHistories,
            zoneSoils,
            gridRef:
              candidate.gridRef ??
              buildFieldGridRef({
                fieldId: candidate.id,
                widthM: candidate.widthM,
                lengthM: candidate.lengthM,
              }),
          }
        : candidate,
    ),
  };
}

/** Reader view of the real `get_zones` tool (no hidden state). */
export function describeFieldZones(
  state: FarmState,
  fieldId?: string,
): {
  readonly fields: readonly {
    readonly fieldId: string;
    readonly fieldAcres: number;
    readonly headlandAcres: number;
    readonly zoneCount: number;
    readonly yieldFactor: number;
    readonly scalars: ZoneScalarRollup;
    readonly zones: readonly (ZoneState & { readonly sharePct: number })[];
  }[];
} {
  const fields = (
    fieldId === undefined
      ? state.fields
      : state.fields.filter((field) => field.id === fieldId)
  ).map((field) => {
    const zones = (field.zones ?? []) as readonly ZoneState[];
    return {
      fieldId: field.id,
      fieldAcres: field.acres,
      headlandAcres: headlandAcres(field.acres, zones),
      zoneCount: zones.length,
      yieldFactor: fieldZonesYieldFactor(zones),
      scalars: rollupZoneScalars(zones),
      zones: zones.map((zone) => ({
        ...zone,
        sharePct:
          field.acres > 0
            ? Math.round((zone.acres / field.acres) * 1000) / 10
            : 0,
      })),
    };
  });
  return { fields };
}
