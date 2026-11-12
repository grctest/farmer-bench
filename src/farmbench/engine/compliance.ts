/** Evaluates filing, licensing, label, and regulatory requirements for farm actions. */
import { clockAtTick, type SimClock } from './clock.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  compliancePenaltyCents,
  evaluateComplianceFiling,
  scheduledComplianceDueDay,
} from './compliance-system.ts';
import { isNitrogenFertilizerProductId } from './fertilizer.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { forceMajeureGranted } from './operational-rule-helpers.ts';
import { recordViolationReputation } from './reputation.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  FarmState,
  FertilizerApplicationRecord,
} from './state/types.ts';

/** Calculates the penalty incurred for filing after the deadline. */
export const SYNTHETIC_NMP_FILING_FEE_CENTS = 0;
/** Shared legacy nmp filing fee cents constant used across compliance calculations. */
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

/** Prefix recording a filed compliance report day in programsState.applications. */
export const COMPLIANCE_FILED_PREFIX = 'filed:';

/** Prefix recording a compliance application day for dynamic filings. */
export const COMPLIANCE_APPLIED_PREFIX = 'applied:';

/** Marker recording a Night-posted compliance penalty for a filing and year. */
export function compliancePenalizedKey(
  filingId: string,
  yearIndex: number,
): string {
  return `compliance_penalized:${filingId}:${yearIndex}`;
}

/** Latest filed day recorded for a compliance filing id, or null when unfiled. */
export function complianceFiledDay(
  applications: readonly string[],
  filingId: string,
): number | null {
  let latest: number | null = null;
  for (const application of applications) {
    if (!application.startsWith(COMPLIANCE_FILED_PREFIX)) continue;
    const parts = application.split(':');
    if (parts.length !== 3 || parts[1] !== filingId) continue;
    const day = Number(parts[2]);
    if (
      Number.isSafeInteger(day) &&
      day >= 1 &&
      day <= 365 &&
      (latest === null || day > latest)
    ) {
      latest = day;
    }
  }
  return latest;
}

/** Latest application day recorded for a dynamic filing id, if any. */
export function complianceAppliedDay(
  applications: readonly string[],
  filingId: string,
): number | null {
  let latest: number | null = null;
  for (const application of applications) {
    if (!application.startsWith(COMPLIANCE_APPLIED_PREFIX)) continue;
    const parts = application.split(':');
    if (parts.length !== 3 || parts[1] !== filingId) continue;
    const day = Number(parts[2]);
    if (
      Number.isSafeInteger(day) &&
      day >= 1 &&
      day <= 365 &&
      (latest === null || day > latest)
    ) {
      latest = day;
    }
  }
  return latest;
}

/** Replaces the applications list while preserving the funds seam. */
function withApplications(
  state: FarmState,
  applications: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/**
 * Compliance Night sweeper: filed-but-late reports auto-post their
 * penaltyCents plus a reputation hit through recordViolationReputation.
 * Granted force majeure extends the deadline (dueDay += window) and waives
 * the penalty. Unfiled requirements are never penalized here. Property-tax
 * installments stay owned by the property-tax Night path.
 */
export function sweepComplianceFilings(
  state: FarmState,
  clock: SimClock,
  forceMajeureGrantedNight: boolean,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  if (applications.length === 0) return state;
  let next = state;
  const apps = [...applications];
  let appsChanged = false;
  for (const requirement of COMPLIANCE_FILING_REQUIREMENTS) {
    if (
      requirement.id === 'property_tax_installment_1' ||
      requirement.id === 'property_tax_installment_2'
    ) {
      continue;
    }
    const filedDay = complianceFiledDay(apps, requirement.id);
    if (filedDay === null) continue;
    let dueDay: number;
    try {
      dueDay = scheduledComplianceDueDay(requirement, {
        filedDay,
        ...(requirement.dueDaysAfterApplication === undefined
          ? {}
          : {
              applicationDay:
                complianceAppliedDay(apps, requirement.id) ?? filedDay,
            }),
      });
    } catch {
      continue;
    }
    const penalizedKey = compliancePenalizedKey(
      requirement.id,
      clock.yearIndex,
    );
    if (apps.includes(penalizedKey)) continue;
    const evaluation = evaluateComplianceFiling(
      requirement,
      { filedDay },
      clock.day,
    );
    if (evaluation.state === 'on_time' || evaluation.penaltyCents <= 0) {
      continue;
    }
    if (forceMajeureGrantedNight) {
      apps.push(penalizedKey);
      appsChanged = true;
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-COMPLIANCE-WAIVED-${requirement.id}-${clock.yearIndex}`,
            day: clock.day,
            phase: clock.phase,
            code: 'COMPLIANCE_WAIVED',
            message: `${requirement.name} penalty waived (due day ${dueDay} extended under force majeure)`,
          },
        ],
      };
      continue;
    }
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Compliance penalty: ${requirement.id}`,
      [
        {
          accountId: 'fines',
          direction: 'debit',
          amountCents: evaluation.penaltyCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: evaluation.penaltyCents,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COMPLIANCE-PENALTY-${requirement.id}-${clock.yearIndex}`,
          day: clock.day,
          phase: clock.phase,
          code: 'COMPLIANCE_PENALTY',
          message: `${requirement.name} filed late (${evaluation.daysLate}d); penalty ${evaluation.penaltyCents}c`,
        },
      ],
    };
    next = recordViolationReputation(
      next,
      requirement.id,
      evaluation.penaltyCents >= requirement.penaltyCapCents,
    );
    apps.push(penalizedKey);
    appsChanged = true;
  }
  return appsChanged ? withApplications(next, apps) : next;
}

/** Reports whether the Night force-majeure waiver is active for a state. */
export function nightForceMajeureGranted(state: FarmState): boolean {
  return (
    state.forceMajeure !== undefined &&
    forceMajeureGranted(
      state.forceMajeure.zeroTicks,
      state.forceMajeure.windowTicks,
      state.forceMajeure.filed,
    )
  );
}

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
