/** Nutrient and manure plan/record state.
 *
 * Purpose: owns NMP filings, fertilizer records, and manure plans.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type { SimClock } from '../clock.ts';

// @lat: [[state-seams#State seams#Manure and advanced systems]]
export interface NutrientManagementFieldPlan {
  readonly fieldId: string;
  readonly plannedNitrogenRateLbAc: number;
}

/** Structured nutrient management plan filing exchanged between types callers. */
export interface NutrientManagementPlanFiling {
  readonly id: string;
  readonly cropYearIndex: number;
  readonly filedAt: SimClock;
  readonly fieldPlans: readonly NutrientManagementFieldPlan[];
  readonly feeCents: number;
  readonly thresholdEnforcement: 'disabled' | 'unconfigured' | 'enforced';
  readonly annualRecordDeadlineEnforcement: 'unconfigured';
}

/** Structured fertilizer application record exchanged between types callers. */
export interface FertilizerApplicationRecord {
  readonly workOrderId: string;
  readonly completedTick: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
  readonly fieldId: string;
  readonly productId: string;
  readonly rateLbPerAcre: number;
  readonly acres: number;
  readonly quantityLb: number;
  /** Gross applied quantity in lb (same as quantityLb; explicit alias). */
  readonly quantityAppliedLb?: number;
  /** Composed N retention factor applied at settlement (1 = full credit). */
  readonly nitrogenRetentionFactor?: number;
  /** N actually credited to the soil after retention (lb). */
  readonly quantityCreditedLb?: number;
}

/** Structured annual nitrogen application record filing exchanged between types callers. */
export interface AnnualNitrogenApplicationRecordFiling {
  readonly id: string;
  readonly cropYearIndex: number;
  readonly revision: number;
  readonly filedAt: SimClock;
  readonly applications: readonly FertilizerApplicationRecord[];
  readonly annualRecordDeadlineEnforcement: 'unconfigured';
}

// @lat: [[environmental-systems#Environmental systems#Manure management]]
/** Structured manure application record exchanged between types callers. */
export interface ManureApplicationRecord {
  readonly id: string;
  readonly appliedAt: SimClock;
  readonly herdId: string;
  readonly speciesId: string;
  readonly fieldId: string;
  readonly manureProfileId: string;
  readonly manureKg: number;
  readonly acres: number;
  readonly applicationMethod:
    | 'immediate_incorporation'
    | 'incorporated_within_1_to_4_days'
    | 'surface_broadcast';
  readonly totalNitrogenLb: number;
  readonly yearOneAvailableNitrogenLb: number;
  readonly volatilizedNitrogenLb: number;
  readonly appliedNitrogenLb: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly appliedNitrogenLbPerAcre: number;
  readonly phosphorusP2o5LbPerAcre: number;
  readonly potassiumK2oLbPerAcre: number;
  /** Share of nutrients actually available after runoff/winter losses (1 = full). */
  readonly efficacyFactor?: number;
  /** Setback check result: true when a stream/well/house setback was breached. */
  readonly setbackBreach?: boolean;
  readonly setbackWarnings?: readonly string[];
  readonly evidenceStatus: 'provisional';
}

/** Structured manure facility instance state exchanged between types callers. */
export interface ManureFacilityInstanceState {
  readonly instanceId: string;
  readonly facilityId: string;
}

/** Structured manure management plan filing exchanged between types callers. */
export interface ManureManagementPlanFiling {
  readonly id: string;
  readonly kind: 'initial' | 'annual_update';
  readonly filedAt: SimClock;
  readonly coveredCropYearIndices: readonly number[];
  readonly animalUnitCapacity: number;
  readonly facilityInstanceIds: readonly string[];
  readonly manureApplicationRecordIds: readonly string[];
  readonly feeCents: number;
  readonly recordsRetainedThroughYearIndex: number;
  readonly submissionStatus: 'simulation_recorded_unverified';
}

/** Structured manure management plan state exchanged between types callers. */
export interface ManureManagementPlanState {
  readonly initialFiledAt?: SimClock;
  readonly initialFeePaid: boolean;
  readonly anniversaryMonth: number | null;
  readonly anniversaryDayOfCropYear?: number;
  readonly lastAnnualFeePaidYearIndex?: number;
  readonly filings?: readonly ManureManagementPlanFiling[];
}
