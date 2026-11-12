/** Evaluates filing, licensing, label, and regulatory requirements for farm actions. */
import { clockAtTick } from './clock.ts';
import { compliancePenaltyCents } from './compliance-system.ts';
import { isNitrogenFertilizerProductId } from './fertilizer.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  FarmState,
  FertilizerApplicationRecord,
} from './state/types.ts';

/** Calculates the penalty incurred for filing after the deadline. */
export const SYNTHETIC_NMP_FILING_FEE_CENTS = 0;
export const LEGACY_NMP_FILING_FEE_CENTS = 8_000;

/** Returns completed nutrient-basis fertilizer applications in canonical order. */
export function completedFertilizerApplications(
  state: FarmState,
): FertilizerApplicationRecord[] {
  return state.workOrders
    .filter(
      (order) =>
        order.operation === 'fertilize' &&
        order.status === 'complete' &&
        order.effectData?.kind === 'fertilize_soil',
    )
    .map((order) => {
      if (order.effectData?.kind !== 'fertilize_soil') {
        throw new TypeError(
          `fertilizer work order ${order.id} has no application data`,
        );
      }
      if (order.lastProgressTick === null) {
        throw new TypeError(
          `completed fertilizer work order ${order.id} has no application tick`,
        );
      }
      const appliedAt = clockAtTick(order.lastProgressTick);
      const quantityLb = order.acres * order.effectData.rateLbPerAcre;
      if (!Number.isFinite(quantityLb) || quantityLb <= 0) {
        throw new TypeError(
          `completed fertilizer work order ${order.id} has an invalid quantity`,
        );
      }
      return {
        workOrderId: order.id,
        completedTick: order.lastProgressTick,
        yearIndex: appliedAt.yearIndex,
        day: appliedAt.day,
        phase: appliedAt.phase,
        fieldId: order.fieldId,
        productId: order.effectData.productId,
        rateLbPerAcre: order.effectData.rateLbPerAcre,
        acres: order.acres,
        quantityLb,
      };
    })
    .sort(
      (left, right) =>
        left.completedTick - right.completedTick ||
        left.workOrderId.localeCompare(right.workOrderId),
    );
}

/** Returns completed nitrogen applications for one crop year. */
export function nitrogenApplicationsForYear(
  state: FarmState,
  cropYearIndex: number,
): FertilizerApplicationRecord[] {
  return completedFertilizerApplications(state).filter(
    (application) =>
      application.yearIndex === cropYearIndex &&
      isNitrogenFertilizerProductId(application.productId),
  );
}

/** Finds the latest submitted annual nitrogen record for a crop year. */
export function latestAnnualNitrogenApplicationFiling(
  state: FarmState,
  cropYearIndex: number,
): AnnualNitrogenApplicationRecordFiling | null {
  const filings =
    state.extendedSystems?.compliance?.annualNitrogenApplicationRecords ?? [];
  return filings
    .filter((filing) => filing.cropYearIndex === cropYearIndex)
    .reduce<AnnualNitrogenApplicationRecordFiling | null>(
      (latest, filing) =>
        latest === null || filing.revision > latest.revision ? filing : latest,
      null,
    );
}

/** Compares a submitted annual record with the current nitrogen history. */
export function applicationRecordMatchesHistory(
  filing: AnnualNitrogenApplicationRecordFiling,
  applications: readonly FertilizerApplicationRecord[],
): boolean {
  return (
    filing.applications.length === applications.length &&
    filing.applications.every((application, index) => {
      const current = applications[index];
      return (
        current !== undefined &&
        application.workOrderId === current.workOrderId &&
        application.completedTick === current.completedTick &&
        application.yearIndex === current.yearIndex &&
        application.day === current.day &&
        application.phase === current.phase &&
        application.fieldId === current.fieldId &&
        application.productId === current.productId &&
        application.rateLbPerAcre === current.rateLbPerAcre &&
        application.acres === current.acres &&
        application.quantityLb === current.quantityLb
      );
    })
  );
}

/** Filing penalty cents. Single-sourced via compliance-system to avoid drift. */
export const filingPenaltyCents = compliancePenaltyCents;

/** Every rule cut the inspection lottery can price. */
export type ViolationKind =
  | 'spray_label'
  | 'spray_drift'
  | 'spray_pollinator'
  | 'spray_inversion'
  | 'spray_rainfast'
  | 'spray_temperature'
  | 'spray_buffer'
  | 'spray_rup'
  | 'spray_stage'
  | 'spray_plant_back'
  | 'spray_annual_rate'
  | 'manure_window'
  | 'manure_frozen'
  | 'manure_runoff'
  | 'irrigation_allocation'
  | 'crp_planting'
  | 'certification_fraud'
  | 'residue_test'
  | 'welfare'
  | 'community_complaint'
  | 'avian_evasion';

/** Provisional inspection fine (cents) by violation kind. */
export const INSPECTION_FINE_CENTS: Readonly<Record<ViolationKind, number>> = {
  spray_label: 5000,
  spray_drift: 7500,
  spray_pollinator: 10000,
  spray_inversion: 7500,
  spray_rainfast: 4000,
  spray_temperature: 4000,
  spray_buffer: 8000,
  spray_rup: 12000,
  spray_stage: 6000,
  spray_plant_back: 8000,
  spray_annual_rate: 6000,
  manure_window: 10000,
  manure_frozen: 7500,
  manure_runoff: 5000,
  irrigation_allocation: 7500,
  crp_planting: 25000,
  certification_fraud: 50000,
  residue_test: 30000,
  welfare: 20000,
  community_complaint: 5000,
  avian_evasion: 25000,
};

/** Records a rule cut for later inspection. The act itself is never blocked. */
export function recordViolation(
  state: FarmState,
  violation: {
    readonly kind: ViolationKind;
    readonly fieldId?: string;
    readonly herdId?: string;
  },
): FarmState {
  const entry = {
    id: `VIOL-${state.clock.yearIndex}-${state.clock.day}-${(state.extendedSystems?.compliance?.violations ?? []).length + 1}`,
    ...violation,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    inspected: false,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      compliance: {
        filings: state.extendedSystems?.compliance?.filings ?? 0,
        ...state.extendedSystems?.compliance,
        violations: [
          ...(state.extendedSystems?.compliance?.violations ?? []),
          entry,
        ],
      },
    },
  };
}
