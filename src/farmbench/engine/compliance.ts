/** Evaluates filing, licensing, label, and regulatory requirements for farm actions. */
import { clockAtTick } from './clock.ts';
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
  const filings = state.m7?.compliance?.annualNitrogenApplicationRecords ?? [];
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

export function filingPenaltyCents(
  daysLate: number,
  dailyPenaltyCents: number,
  capCents: number,
): number {
  return Math.min(capCents, Math.max(0, daysLate) * dailyPenaltyCents);
}

/** Provisional inspection fine (cents) by violation kind. */
export const INSPECTION_FINE_CENTS: Readonly<
  Record<
    | 'spray_label'
    | 'spray_drift'
    | 'spray_pollinator'
    | 'manure_window'
    | 'manure_frozen'
    | 'manure_runoff'
    | 'crp_planting',
    number
  >
> = {
  spray_label: 5000,
  spray_drift: 7500,
  spray_pollinator: 10000,
  manure_window: 10000,
  manure_frozen: 7500,
  manure_runoff: 5000,
  crp_planting: 25000,
};

/** Records a rule cut for later inspection. The act itself is never blocked. */
export function recordViolation(
  state: FarmState,
  violation: {
    readonly kind:
      | 'spray_label'
      | 'spray_drift'
      | 'spray_pollinator'
      | 'manure_window'
      | 'manure_frozen'
      | 'manure_runoff'
      | 'crp_planting';
    readonly fieldId?: string;
    readonly herdId?: string;
  },
): FarmState {
  const entry = {
    id: `VIOL-${state.clock.yearIndex}-${state.clock.day}-${(state.m7?.compliance?.violations ?? []).length + 1}`,
    ...violation,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    inspected: false,
  };
  return {
    ...state,
    m7: {
      ...state.m7,
      compliance: {
        filings: state.m7?.compliance?.filings ?? 0,
        ...state.m7?.compliance,
        violations: [...(state.m7?.compliance?.violations ?? []), entry],
      },
    },
  };
}
