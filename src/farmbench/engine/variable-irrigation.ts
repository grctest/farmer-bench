/**
 * Variable-rate irrigation: bounded per-zone multipliers on a field.
 *
 * The record is data the agent provides from its own zone map; irrigation
 * settlement uses the mean multiplier to scale effective water without
 * inventing zone-level soil truth.
 */
import type { FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

/** Upper bound on zone entries in one VRI record. */
export const MAX_VRI_ZONES = 6;

/** Result of setting VRI rates. */
export type VriResult =
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string };

/** Mean multiplier used by irrigation settlement; 1 when no record exists. */
export function variableIrrigationFactor(field: FieldState): number {
  const rates = field.variableIrrigation ?? [];
  if (rates.length === 0) return 1;
  const mean =
    rates.reduce((total, rate) => total + rate.factor, 0) / rates.length;
  return Math.max(0.5, Math.min(1.5, Math.round(mean * 1000) / 1000));
}

/** Stores bounded per-zone irrigation multipliers for a field. */
export function setVariableIrrigation(
  state: FarmState,
  fieldId: string,
  rates: readonly { readonly zoneId: string; readonly factor: number }[],
): VriResult {
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (rates.length === 0 || rates.length > MAX_VRI_ZONES) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const knownZones = new Set(
    (field.managementZones ?? []).map((zone) => zone.id),
  );
  if (
    rates.some(
      (rate) =>
        !Number.isFinite(rate.factor) ||
        rate.factor < 0.5 ||
        rate.factor > 1.5 ||
        !knownZones.has(rate.zoneId),
    )
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const fields = [...state.fields];
  fields[index] = { ...field, variableIrrigation: rates };
  return { ok: true, state: { ...state, fields } };
}
