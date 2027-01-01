/**
 * Whole-field tillage strategy behind individual `till` passes: erosion, fuel
 * and seedbed effects follow the plan. The default (absent) strategy is
 * conventional with legacy multipliers, so standard runs stay byte-identical.
 */
import type { FieldState, TillageSystem } from './state/field-state.ts';

/** Published per-system multipliers for one tillage pass. */
export interface TillagePolicy {
  readonly label: string;
  readonly fuelMultiplier: number;
  readonly erosionMultiplier: number;
  readonly residueRetention: number;
  readonly compactionFactor: number;
}

/** Provisional, source-register-tracked tillage policy table. */
// @lat: [[crops#Crops and soil#Tillage strategy and field plans]]
export const TILLAGE_POLICIES: Readonly<Record<TillageSystem, TillagePolicy>> =
  {
    conventional: {
      label: 'Conventional',
      fuelMultiplier: 1,
      erosionMultiplier: 1,
      residueRetention: 0.5,
      compactionFactor: 1,
    },
    reduced: {
      label: 'Reduced tillage',
      fuelMultiplier: 0.7,
      erosionMultiplier: 0.7,
      residueRetention: 0.65,
      compactionFactor: 0.9,
    },
    strip_till: {
      label: 'Strip till',
      fuelMultiplier: 0.5,
      erosionMultiplier: 0.5,
      residueRetention: 0.75,
      compactionFactor: 0.8,
    },
    no_till: {
      label: 'No till',
      fuelMultiplier: 0.05,
      erosionMultiplier: 0.25,
      residueRetention: 0.9,
      compactionFactor: 0.7,
    },
    ridge: {
      label: 'Ridge till',
      fuelMultiplier: 0.8,
      erosionMultiplier: 0.6,
      residueRetention: 0.7,
      compactionFactor: 0.85,
    },
  };

/** True when a string names a published tillage system. */
export function isTillageSystem(value: string): value is TillageSystem {
  return Object.hasOwn(TILLAGE_POLICIES, value);
}

/** Returns the policy for a field, defaulting to legacy conventional. */
export function tillagePolicyFor(field: FieldState): TillagePolicy {
  return field.tillageSystem === undefined
    ? TILLAGE_POLICIES.conventional
    : (TILLAGE_POLICIES[field.tillageSystem] ?? TILLAGE_POLICIES.conventional);
}

/** Field operations each tillage system refuses. */
export const TILLAGE_FORBIDDEN_OPERATIONS: Readonly<
  Record<TillageSystem, readonly string[]>
> = {
  conventional: [],
  reduced: [],
  strip_till: ['till', 'plow'],
  no_till: ['till', 'plow'],
  ridge: ['plow'],
};

/** Reason a field operation conflicts with its published tillage policy. */
export function tillageConflictReason(
  field: FieldState,
  operation: string,
): string | undefined {
  const system = field.tillageSystem ?? 'conventional';
  if (!TILLAGE_FORBIDDEN_OPERATIONS[system]?.includes(operation)) {
    return undefined;
  }
  return `${system.toUpperCase()}_FORBIDS_${operation.toUpperCase()}`;
}

/** True when the field's published policy refuses the operation. */
export function tillageSystemForbids(
  field: FieldState,
  operation: string,
): boolean {
  return tillageConflictReason(field, operation) !== undefined;
}

/** Refuses a field operation that breaks the field's tillage policy. */
export function assertTillageSystem(
  field: FieldState,
  operation: string,
): void {
  const reason = tillageConflictReason(field, operation);
  if (reason !== undefined) {
    throw new TypeError(`${reason} on ${field.id}`);
  }
}

/** Fuel multiplier a field's policy applies to machine work. */
export function tillageFuelMultiplier(field: FieldState): number {
  return tillagePolicyFor(field).fuelMultiplier;
}

/** True when surface-residue systems stratify soil phosphorus. */
export function tillageStratifiesPhosphorus(field: FieldState): boolean {
  return tillagePolicyFor(field).residueRetention >= 0.75;
}

/** Baseline residue loss per tick at conventional retention (0.5). */
export const TILLAGE_RESIDUE_DECAY_PER_TICK = 0.01;

/**
 * Daily share of compaction relieved by soil biology under residue cover.
 * Purpose: departs from the per-pass `compactionFactor` (a pass survivor
 * multiplier, not a self-healing rate), so cover-protected systems relieve
 * compaction slightly faster without erasing it in one season. Applied per
 * settlement tick (4 per crop day).
 */
export const TILLAGE_COMPACTION_RELIEF_PER_DAY = 0.0008;

/** Settlement ticks per crop day for the daily relief share. */
const TILLAGE_SETTLEMENT_TICKS_PER_DAY = 4;

/** Policy-driven residue and compaction settled into a field each tick. */
export interface TillagePolicySettlement {
  readonly residueKgHa: number | undefined;
  readonly compaction: number | undefined;
}

/**
 * Settles the field's published tillage policy without a till pass. Fields
 * without a system keep their legacy values so standard runs stay identical;
 * higher residue retention slows loss and lower compaction factors ease the
 * compaction index gradually.
 */
export function tillagePolicySettlement(
  field: FieldState,
): TillagePolicySettlement {
  if (field.tillageSystem === undefined) {
    return { residueKgHa: field.residueKgHa, compaction: field.compaction };
  }
  const policy = tillagePolicyFor(field);
  const retentionLoss = 2 * (1 - policy.residueRetention);
  // Residue cover feeds the biology that heals compaction; the per-pass
  // compactionFactor is deliberately not used as a relief rate.
  const relief =
    1 -
    (TILLAGE_COMPACTION_RELIEF_PER_DAY * policy.residueRetention) /
      TILLAGE_SETTLEMENT_TICKS_PER_DAY;
  return {
    residueKgHa:
      field.residueKgHa === undefined
        ? undefined
        : Math.max(
            0,
            field.residueKgHa *
              (1 - TILLAGE_RESIDUE_DECAY_PER_TICK * retentionLoss),
          ),
    compaction:
      field.compaction === undefined
        ? undefined
        : Math.max(0, Math.min(1, field.compaction * relief)),
  };
}
