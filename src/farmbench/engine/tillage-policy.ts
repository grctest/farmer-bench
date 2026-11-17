/**
 * Whole-field tillage strategy.
 *
 * Individual `till` work orders already move compaction and residue. This
 * module records the strategy behind those passes so erosion, fuel and seedbed
 * effects follow the plan rather than being re-decided every pass. The default
 * (absent) strategy is conventional with legacy multipliers, so standard runs
 * stay byte-identical.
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
// @lat: [[crops#Crops and soil#Soil]]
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
      fuelMultiplier: 0,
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
