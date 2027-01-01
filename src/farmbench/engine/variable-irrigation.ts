/**
 * Variable-rate irrigation: bounded per-zone multipliers on a field.
 *
 * The record is data the agent provides from its own zone map. Settlement is
 * per zone: each zone receives its own share of an irrigation pass scaled by
 * its multiplier, so a clamped whole-field mean never hides a starved zone.
 */
import type { FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crops#Crops and soil#Precision imagery and decision support]]
/** Upper bound on zone entries in one VRI record. */
export const MAX_VRI_ZONES = 6;

/** One zone's share of a settled irrigation pass. */
export interface VriZoneSettlement {
  readonly zoneId: string;
  readonly factor: number;
  readonly appliedMm: number;
  readonly effectiveMm: number;
  readonly acres: number;
  readonly soilWaterMm?: number;
  readonly source?: 'manual' | 'imagery' | 'soil_test';
  readonly sourceRef?: string;
}

declare module './state/field-state.ts' {
  interface FieldState {
    readonly vriSettlement?: readonly VriZoneSettlement[];
  }
}

declare module './state/realism-contracts.ts' {
  interface ZoneState {
    readonly soilWaterMm?: number;
  }
}

/** Result of setting VRI rates. */
export type VriResult =
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string };

/** Zone ids from either the realism or management-zone seam. */
export function irrigationZoneIds(
  field: FieldState,
): Readonly<Record<string, number>> {
  const acres: Record<string, number> = {};
  if (field.managementZones !== undefined && field.managementZones.length > 0) {
    for (const zone of field.managementZones) acres[zone.id] = zone.acres;
  } else {
    for (const zone of field.zones ?? []) acres[zone.id] = zone.acres;
  }
  return acres;
}

/** Returns validated per-zone VRI factors keyed by zone id. */
export function variableIrrigationZoneFactors(
  field: FieldState,
): Readonly<Record<string, number>> {
  const known = irrigationZoneIds(field);
  const factors: Record<string, number> = {};
  for (const rate of field.variableIrrigation ?? []) {
    if (
      Number.isFinite(rate.factor) &&
      rate.factor >= 0.5 &&
      rate.factor <= 1.5 &&
      Object.hasOwn(known, rate.zoneId)
    ) {
      factors[rate.zoneId] = rate.factor;
    }
  }
  return factors;
}

/**
 * Whole-field scalar for legacy callers: acreage-weighted mean of the real
 * per-zone multipliers (1 when no record exists). Per-zone settlement is the
 * authoritative path; this exists only for callers that cannot read zones.
 */
export function variableIrrigationFactor(field: FieldState): number {
  const zones = irrigationZoneIds(field);
  const factors = variableIrrigationZoneFactors(field);
  const entries = Object.entries(factors);
  if (entries.length === 0) return 1;
  let weighted = 0;
  let acres = 0;
  for (const [zoneId, factor] of entries) {
    const zoneAcres = zones[zoneId] ?? 1;
    weighted += factor * zoneAcres;
    acres += zoneAcres;
  }
  const mean = acres > 0 ? weighted / acres : 1;
  return Math.max(0.5, Math.min(1.5, Math.round(mean * 1000) / 1000));
}

/**
 * Normalises a per-zone VRI settlement so the acreage-weighted effective
 * depth never exceeds the metered `appliedMm`. A 1.5 multiplier on every zone
 * can redistribute water inside the pass but cannot mint extra volume.
 */
export function normalizedIrrigationEffectiveMm(
  settlement: readonly VriZoneSettlement[],
  appliedMm: number,
  deliveryFactor: number,
): { readonly effectiveMm: number; readonly zoneDeliveryScale: number } {
  if (settlement.length === 0) {
    return { effectiveMm: appliedMm * deliveryFactor, zoneDeliveryScale: 1 };
  }
  const totalAcres = settlement.reduce((sum, zone) => sum + zone.acres, 0);
  const weightedMm =
    totalAcres > 0
      ? settlement.reduce(
          (sum, zone) => sum + zone.effectiveMm * zone.acres,
          0,
        ) / totalAcres
      : appliedMm;
  const rawEffectiveMm = weightedMm * deliveryFactor;
  const effectiveMm = Math.min(appliedMm, rawEffectiveMm);
  const zoneDeliveryScale =
    rawEffectiveMm > appliedMm && rawEffectiveMm > 0
      ? appliedMm / rawEffectiveMm
      : 1;
  return { effectiveMm, zoneDeliveryScale };
}

/**
 * Settles one irrigation pass across the field's zones. The pass applies its
 * full depth to every zone; a zone's VRI factor changes only the effective mm
 * that reaches the root zone, so a neutral zone is never under-watered while
 * the whole pass is still charged. Zones without a factor read as neutral 1.
 */
export function settleVariableIrrigation(
  field: FieldState,
  appliedMm: number,
): readonly VriZoneSettlement[] {
  if (!Number.isFinite(appliedMm) || appliedMm < 0) {
    throw new RangeError(
      'applied irrigation mm must be finite and non-negative',
    );
  }
  const zones = irrigationZoneIds(field);
  const factors = variableIrrigationZoneFactors(field);
  const provenance = new Map(
    (field.variableIrrigation ?? []).map((rate) => [
      rate.zoneId,
      rate as {
        readonly source?: 'manual' | 'imagery' | 'soil_test';
        readonly sourceRef?: string;
      },
    ]),
  );
  const ids = Object.keys(zones);
  if (ids.length === 0) return [];
  return ids.map((zoneId) => {
    const zoneAcres = zones[zoneId] ?? 0;
    const factor = factors[zoneId] ?? 1;
    const origin = provenance.get(zoneId);
    return {
      zoneId,
      factor,
      appliedMm: Math.round(appliedMm * 1000) / 1000,
      effectiveMm: Math.round(appliedMm * factor * 1000) / 1000,
      acres: zoneAcres,
      ...(origin?.source === undefined ? {} : { source: origin.source }),
      ...(origin?.sourceRef === undefined
        ? {}
        : { sourceRef: origin.sourceRef }),
    };
  });
}

/** Writes a per-zone irrigation settlement onto a field seam. */
export function withIrrigationSettlement(
  field: FieldState,
  settlement: readonly VriZoneSettlement[],
): FieldState {
  return { ...field, vriSettlement: settlement } as FieldState;
}

/** Stores bounded per-zone irrigation multipliers for a field. */
export function setVariableIrrigation(
  state: FarmState,
  fieldId: string,
  rates: readonly {
    readonly zoneId: string;
    readonly factor: number;
    readonly source?: 'manual' | 'imagery' | 'soil_test';
    readonly sourceRef?: string;
  }[],
  provenance?: {
    readonly source?: 'manual' | 'imagery' | 'soil_test';
    readonly sourceRef?: string;
  },
): VriResult {
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (rates.length === 0 || rates.length > MAX_VRI_ZONES) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const known = irrigationZoneIds(field);
  if (
    new Set(rates.map((rate) => rate.zoneId)).size !== rates.length ||
    rates.some(
      (rate) =>
        !Number.isFinite(rate.factor) ||
        rate.factor < 0.5 ||
        rate.factor > 1.5 ||
        !Object.hasOwn(known, rate.zoneId),
    )
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const fields = [...state.fields];
  const source = provenance?.source ?? 'manual';
  const next = {
    ...field,
    variableIrrigation: rates.map((rate) => ({
      zoneId: rate.zoneId,
      factor: rate.factor,
      source: rate.source ?? source,
      ...(rate.sourceRef !== undefined
        ? { sourceRef: rate.sourceRef }
        : provenance?.sourceRef !== undefined
          ? { sourceRef: provenance.sourceRef }
          : {}),
    })),
  };
  delete (next as { vriSettlement?: unknown }).vriSettlement;
  fields[index] = next;
  return { ok: true, state: { ...state, fields } };
}
