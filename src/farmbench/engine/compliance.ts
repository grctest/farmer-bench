/** Evaluates filing, licensing, label, and regulatory requirements for farm actions. */
import { sortBy, uniqueBy } from 'remeda';
import { compareCodeUnits } from '../core/canonical.ts';
import { recordFallbackWarning } from '../core/fallback-warnings.ts';
import { toScaledInteger } from '../core/units.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  compliancePenaltyCents,
  evaluateComplianceFiling,
  scheduledComplianceDueDay,
} from './compliance-system.ts';
import { expireEcosystemRecordsForState } from './ecosystem-markets.ts';
import { isNitrogenFertilizerProductId } from './fertilizer.ts';
import { lotGradeHoldQuarantineBlock } from './food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  MMP_ANNUAL_FEE_CAP_CENTS,
  MMP_ANNUAL_FEE_CENTS_PER_AU,
  MMP_ANNUAL_FEE_MIN_CENTS,
  mmpCadenceWindow,
  mmpConstructionPermitRequired,
} from './manure-management.ts';
import { forceMajeureGranted } from './operational-rule-helpers.ts';
import { acreageReportDayFor, parseAcreageReportKey } from './programs.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  recordViolationReputation,
} from './reputation.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  ComplianceViolation,
  FarmState,
  FertilizerApplicationRecord,
} from './state/types.ts';

export {
  LEGACY_NMP_FILING_FEE_CENTS,
  SYNTHETIC_NMP_FILING_FEE_CENTS,
} from './compliance-constants.ts';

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
      const rawQuantityLb = order.acres * order.effectData.rateLbPerAcre;
      if (!Number.isFinite(rawQuantityLb) || rawQuantityLb <= 0) {
        throw new TypeError(
          `completed fertilizer work order ${order.id} has an invalid quantity`,
        );
      }
      const quantityLb = toScaledInteger(
        rawQuantityLb,
        1,
        `fertilizer work order ${order.id} quantityLb`,
      );
      if (quantityLb === 0) {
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
        compareCodeUnits(left.workOrderId, right.workOrderId),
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

// @lat: [[information-programs#Information, programs, and insurance#Programs]]
/** Stable year-scoped marker for an annual acreage-compliance filing. */
export function complianceFiledKey(
  filingId: string,
  yearIndex: number,
  filedDay: number,
): string {
  if (filingId.trim().length === 0) {
    throw new RangeError('compliance filing id must not be blank');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('compliance filing year must be non-negative');
  }
  if (!Number.isSafeInteger(filedDay) || filedDay < 1 || filedDay > 365) {
    throw new RangeError('compliance filing day must be in 1..365');
  }
  return `${COMPLIANCE_FILED_PREFIX}${filingId}:${yearIndex}:${filedDay}`;
}

/** Marker recording a Night-posted compliance penalty for a filing and year. */
export function compliancePenalizedKey(
  filingId: string,
  yearIndex: number,
): string {
  return `compliance_penalized:${filingId}:${yearIndex}`;
}

/** Marker recording that an unfiled requirement was evaluated for a crop year. */
export function complianceMissingKey(
  filingId: string,
  yearIndex: number,
): string {
  return `missing:${filingId}:${yearIndex}`;
}

/** Filed day for a requirement; acreage reports are scoped to one crop year. */
export function complianceFiledDay(
  applications: readonly string[],
  filingId: string,
  yearIndex?: number,
): number | null {
  let latest: number | null = null;
  const recordAcreageDay = (day: number) => {
    if (latest === null || day < latest) latest = day;
  };
  for (const application of applications) {
    if (!application.startsWith(COMPLIANCE_FILED_PREFIX)) continue;
    const parts = application.split(':');
    if (filingId === 'acreage_report' && yearIndex !== undefined) {
      if (parts.length === 4 && parts[1] === filingId) {
        const markedYearIndex = Number(parts[2]);
        const day = Number(parts[3]);
        if (
          markedYearIndex === yearIndex &&
          Number.isSafeInteger(day) &&
          day >= 1 &&
          day <= 365
        ) {
          recordAcreageDay(day);
        }
        continue;
      }
      if (parts.length === 3 && parts[1] === filingId && yearIndex === 0) {
        const day = Number(parts[2]);
        if (Number.isSafeInteger(day) && day >= 1 && day <= 365) {
          recordAcreageDay(day);
        }
      }
      continue;
    }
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
  if (filingId === 'acreage_report' && yearIndex !== undefined) {
    const defaultDueDay = COMPLIANCE_FILING_REQUIREMENTS.find(
      (requirement) => requirement.id === filingId,
    )?.dueDay;
    for (const application of applications) {
      const report = parseAcreageReportKey(application);
      if (report === null || report.yearIndex !== yearIndex) continue;
      const day =
        report.filedDay ??
        acreageReportDayFor(applications, yearIndex, report.crop) ??
        defaultDueDay;
      if (
        day !== undefined &&
        Number.isSafeInteger(day) &&
        day >= 1 &&
        day <= 365
      ) {
        recordAcreageDay(day);
      }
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
 * Reads the cumulative charge recorded for one unfiled requirement. A legacy
 * bare `missing:<id>:<year>` marker means the old one-shot post, while the
 * suffixed form stores the amount already charged so the sweep can post only
 * the delta.
 */
function missingChargeState(
  applications: readonly string[],
  missingBase: string,
): { readonly legacy: boolean; readonly charged: number } {
  let legacy = false;
  let charged = 0;
  for (const application of applications) {
    if (application === missingBase) {
      legacy = true;
      continue;
    }
    if (!application.startsWith(`${missingBase}:`)) continue;
    const value = Number(application.slice(missingBase.length + 1));
    if (Number.isSafeInteger(value) && value > charged) charged = value;
  }
  return { legacy, charged };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Compliance filings]]
// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/**
 * Compliance Night sweeper: filed-but-late reports post the unpaid part of their
 * penaltyCents plus one reputation hit; never-filed fixed-deadline requirements
 * accrue penalty night by night up to the cap and are marked
 * `missing:<id>:<year>:<charged>` so only the delta is ever posted. Force majeure
 * extends the deadline and waives the penalty; property-tax installments stay
 * owned by the property-tax Night path.
 */
export function sweepComplianceFilings(
  state: FarmState,
  clock: SimClock,
  forceMajeureGrantedNight: boolean,
): FarmState {
  const swept = expireEcosystemRecordsForState(
    recordSprayStopBreachViolations(state),
    clock,
  );
  const applications = swept.programsState?.applications ?? [];
  let next = swept;
  const apps = [...applications];
  let appsChanged = false;
  if (!Number.isSafeInteger(clock.day) || clock.day < 1 || clock.day > 365) {
    return swept;
  }
  for (const requirement of COMPLIANCE_FILING_REQUIREMENTS) {
    if (
      requirement.id === 'property_tax_installment_1' ||
      requirement.id === 'property_tax_installment_2'
    ) {
      continue;
    }
    const filedDay = complianceFiledDay(apps, requirement.id, clock.yearIndex);
    const missing = filedDay === null;
    if (missing && requirement.dueDay === undefined) continue;
    const missingBase = complianceMissingKey(requirement.id, clock.yearIndex);
    const penalizedMarker = compliancePenalizedKey(
      requirement.id,
      clock.yearIndex,
    );
    const priorMissing = missingChargeState(apps, missingBase);
    if (!missing && apps.includes(penalizedMarker)) continue;
    // A legacy bare missing marker recorded one capped post; keep its
    // one-shot behaviour instead of re-opening old saves.
    if (missing && priorMissing.legacy && priorMissing.charged === 0) continue;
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
    } catch (error) {
      recordFallbackWarning({
        code: 'COMPLIANCE_DUE_DAY_FALLBACK',
        source: 'engine/compliance.ts',
        message: error instanceof Error ? error.message : String(error),
      });
      continue;
    }
    if (missing && clock.day <= dueDay) continue;
    const evaluation = evaluateComplianceFiling(
      requirement,
      { filedDay },
      clock.day,
    );
    if (
      evaluation.state === 'on_time' ||
      evaluation.state === 'upcoming' ||
      evaluation.penaltyCents <= 0
    ) {
      if (missing && priorMissing.charged === 0) {
        apps.push(missingBase);
        appsChanged = true;
      }
      continue;
    }
    if (forceMajeureGrantedNight) {
      const waivedMarker = missing ? missingBase : penalizedMarker;
      if (!apps.includes(waivedMarker)) {
        apps.push(waivedMarker);
        appsChanged = true;
      }
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-COMPLIANCE-${missing ? 'MISSING-' : ''}WAIVED-${requirement.id}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'COMPLIANCE_WAIVED',
            message: `${requirement.name} penalty waived (due day ${dueDay} extended under force majeure)`,
          },
        ],
      };
      continue;
    }
    // Never filing must not be cheaper than filing late: the target is the
    // penalty for the current lateness and only the unpaid delta is posted, so
    // an unfiled requirement keeps accruing to the cap night by night and a
    // later filing is credited for what was already charged on the same year.
    const alreadyCharged = priorMissing.charged;
    const targetPenaltyCents = evaluation.penaltyCents;
    const deltaCents = Math.max(0, targetPenaltyCents - alreadyCharged);
    if (deltaCents <= 0) {
      // Keep the cumulative marker and close a late filing out.
      if (!missing && !apps.includes(penalizedMarker)) {
        apps.push(penalizedMarker);
        appsChanged = true;
      }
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
          amountCents: deltaCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: deltaCents,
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
          id: `NOTICE-COMPLIANCE-${missing ? 'MISSING-' : ''}PENALTY-${requirement.id}-${clock.yearIndex}-${targetPenaltyCents}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COMPLIANCE_PENALTY',
          message: `${requirement.name} ${missing ? 'not filed' : 'filed late'} (${evaluation.daysLate}d); penalty ${deltaCents}c (cumulative ${targetPenaltyCents}c)`,
        },
      ],
    };
    // Single authority: one filing miss posts one regulator hit, on the first
    // charged night only. The schedule row's `reputationDelta` is reported to
    // readers but is not applied a second time on top of the violation hit.
    if (alreadyCharged === 0) {
      next = recordViolationReputation(
        next,
        requirement.id,
        targetPenaltyCents >= requirement.penaltyCapCents,
      );
    }
    // One cumulative marker replaces the earlier partial charge.
    const kept = apps.filter(
      (entry) => entry !== missingBase && !entry.startsWith(`${missingBase}:`),
    );
    kept.push(`${missingBase}:${targetPenaltyCents}`);
    if (!missing) kept.push(penalizedMarker);
    apps.length = 0;
    apps.push(...kept);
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

/** Marker recording a completed filing audit for a crop year. */
export function complianceAuditedKey(yearIndex: number): string {
  return `compliance_audited:${yearIndex}`;
}

/** First crop day the annual filing audit may run. */
export const FILING_AUDIT_DAY = 330;

/**
 * Annual filing audit (day 330+): re-verifies the submitted nitrogen
 * application snapshot against current history. A drifted or superseded
 * snapshot posts the schedule's own 30-day penalty as an audit finding;
 * a matching snapshot (including an empty snapshot with no history) passes
 * with a notice. Runs once per year and is a no-op with no snapshot.
 */
export function auditComplianceFilings(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.day < FILING_AUDIT_DAY) return state;
  const auditedKey = complianceAuditedKey(clock.yearIndex);
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(auditedKey)) return state;
  const latest = latestAnnualNitrogenApplicationFiling(state, clock.yearIndex);
  if (latest === null) return state;
  const history = nitrogenApplicationsForYear(state, clock.yearIndex);
  // An honest empty snapshot with an empty history is a match, not a finding.
  const matches = applicationRecordMatchesHistory(latest, history);
  const apps = [...applications, auditedKey];
  if (matches) {
    return {
      ...withApplications(state, apps),
      notices: [
        ...state.notices,
        {
          id: `NOTICE-COMPLIANCE-AUDIT-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COMPLIANCE_AUDIT_PASSED',
          message: `Filing audit passed: nitrogen snapshot ${latest.id} matches history`,
        },
      ],
    };
  }
  const requirement = COMPLIANCE_FILING_REQUIREMENTS.find(
    (candidate) => candidate.id === 'application_records',
  );
  const penaltyCents =
    requirement === undefined
      ? 0
      : compliancePenaltyCents(
          30,
          requirement.dailyPenaltyCents,
          requirement.penaltyCapCents,
        );
  let next =
    penaltyCents > 0
      ? {
          ...state,
          ledger: postLedgerEntry(
            state.ledger,
            clock,
            'Compliance audit finding: application_records',
            [
              {
                accountId: 'fines',
                direction: 'debit',
                amountCents: penaltyCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: penaltyCents,
              },
            ],
          ),
        }
      : { ...state };
  next = {
    ...next,
    finance: {
      ...next.finance,
      cashCents: accountBalanceCents(next.ledger, 'cash'),
    },
    notices: [
      ...next.notices,
      {
        id: `NOTICE-COMPLIANCE-AUDIT-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'COMPLIANCE_AUDIT_FINDING',
        message: `Filing audit finding: nitrogen snapshot ${latest.id} no longer matches history; penalty ${penaltyCents}c`,
      },
    ],
  };
  next = recordViolationReputation(next, 'application_records', true);
  return withApplications(next, apps);
}

/** Grace days after the anniversary before an unpaid MMP update is late. */
export const MMP_ANNUAL_UPDATE_GRACE_DAYS = 30;

/** MMP late penalty as a share of the provisional annual fee. */
export const MMP_LATE_PENALTY_PCT = 0.1;

/** Cap on the MMP annual-update late penalty. */
export const MMP_LATE_PENALTY_CAP_CENTS = 45_000;

/** AU capacity that triggers construction-review enforcement. */
export const CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000;

/** Provisional one-time penalty when construction review is overdue. */
export const CONSTRUCTION_REVIEW_PENALTY_CENTS = 25_000;

/** Marker recording a Night-posted MMP late penalty for a crop year. */
export const MMP_PENALTY_PREFIX = 'mmp_penalized:';

/** Prefix for construction-review records: construction_review:<year>:passed. */
export const CONSTRUCTION_REVIEW_PREFIX = 'construction_review:';

/** Marker recording that construction review was checked for a crop year. */
export function constructionReviewCheckedKey(yearIndex: number): string {
  return `construction_review_checked:${yearIndex}`;
}

/** Marker recording a passed construction review for a crop year. */
export function constructionReviewPassedKey(yearIndex: number): string {
  return `${CONSTRUCTION_REVIEW_PREFIX}${yearIndex}:passed`;
}

/** Marker recording the one-time construction-review overdue penalty. */
export const CONSTRUCTION_REVIEW_PENALIZED_KEY =
  'construction_review_penalized';

/** Reports whether any construction review was ever recorded as passed. */
export function constructionReviewPassed(
  applications: readonly string[],
): boolean {
  return applications.some(
    (entry) =>
      entry.startsWith(CONSTRUCTION_REVIEW_PREFIX) && entry.endsWith(':passed'),
  );
}

/** Records a passed construction review for a crop year (writer for the Night check). */
export function recordConstructionReview(
  applications: readonly string[],
  yearIndex: number,
): string[] {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('construction review year must be non-negative');
  }
  const key = constructionReviewPassedKey(yearIndex);
  if (applications.includes(key)) return [...applications];
  return [...applications, key];
}

/**
 * Night MMP enforcement: an unpaid annual update past its anniversary grace
 * posts a provisional late penalty, and a large confinement without a
 * recorded construction review is flagged (penalized once). Reads only the
 * recorded plan seam, so runs without catalog access.
 */
export function sweepMmpDeadlines(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  if (
    plan === undefined ||
    plan.initialFiledAt === undefined ||
    plan.anniversaryDayOfCropYear === undefined
  ) {
    return state;
  }
  const window = mmpCadenceWindow(plan, clock, MMP_ANNUAL_UPDATE_GRACE_DAYS);
  let next = state;
  const apps = [...(state.programsState?.applications ?? [])];
  let appsChanged = false;
  const paidThrough = plan?.lastAnnualFeePaidYearIndex;
  for (const dueYear of window.overdueYears) {
    if (paidThrough !== undefined && dueYear <= paidThrough) continue;
    const penaltyKey = `${MMP_PENALTY_PREFIX}${dueYear}`;
    if (apps.includes(penaltyKey)) continue;
    const capacity =
      plan.filings?.[plan.filings.length - 1]?.animalUnitCapacity ?? 0;
    if (!(capacity > 0)) continue;
    const fee = Math.min(
      MMP_ANNUAL_FEE_CAP_CENTS,
      Math.max(
        MMP_ANNUAL_FEE_MIN_CENTS,
        Math.round(capacity * MMP_ANNUAL_FEE_CENTS_PER_AU),
      ),
    );
    const penalty = Math.min(
      MMP_LATE_PENALTY_CAP_CENTS,
      Math.round(fee * MMP_LATE_PENALTY_PCT),
    );
    if (penalty > 0) {
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        `MMP annual update late (${dueYear})`,
        [
          {
            accountId: 'fines',
            direction: 'debit',
            amountCents: penalty,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: penalty,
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
            id: `NOTICE-MMP-LATE-${dueYear}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'MMP_ANNUAL_UPDATE_LATE',
            message: `MMP annual update for ${dueYear} is past its anniversary grace; penalty ${penalty}c`,
          },
        ],
      };
      next = adjustReputation(
        next,
        COUNTERPARTY.regulator,
        -2,
        'mmp annual update late',
      );
    }
    apps.push(penaltyKey);
    appsChanged = true;
  }
  const latestCapacity =
    plan?.filings?.[plan.filings.length - 1]?.animalUnitCapacity ?? 0;
  if (mmpConstructionPermitRequired(latestCapacity)) {
    const checkedKey = constructionReviewCheckedKey(clock.yearIndex);
    if (!apps.includes(checkedKey)) {
      apps.push(checkedKey);
      appsChanged = true;
      if (!constructionReviewPassed(apps)) {
        const initialAbs =
          plan.initialFiledAt.yearIndex * 365 + (plan.initialFiledAt.day - 1);
        const nowAbs = clock.yearIndex * 365 + (clock.day - 1);
        if (nowAbs >= initialAbs + 90) {
          if (!apps.includes(CONSTRUCTION_REVIEW_PENALIZED_KEY)) {
            const ledger = postLedgerEntry(
              next.ledger,
              clock,
              'Construction review overdue',
              [
                {
                  accountId: 'fines',
                  direction: 'debit',
                  amountCents: CONSTRUCTION_REVIEW_PENALTY_CENTS,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: CONSTRUCTION_REVIEW_PENALTY_CENTS,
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
                  id: `NOTICE-CONSTRUCTION-REVIEW-OVERDUE-${clock.yearIndex}`,
                  day: clock.day,
                  yearIndex: clock.yearIndex,
                  phase: clock.phase,
                  code: 'CONSTRUCTION_REVIEW_OVERDUE',
                  message: `Construction review is overdue for ${latestCapacity} AU capacity; penalty ${CONSTRUCTION_REVIEW_PENALTY_CENTS}c`,
                },
              ],
            };
            apps.push(CONSTRUCTION_REVIEW_PENALIZED_KEY);
          }
        } else {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-CONSTRUCTION-REVIEW-${clock.yearIndex}`,
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'CONSTRUCTION_REVIEW_REQUIRED',
                message: `Construction review is required for ${latestCapacity} AU capacity`,
              },
            ],
          };
        }
      }
    }
  }
  return appsChanged ? withApplications(next, apps) : next;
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
  | 'avian_evasion'
  | 'spray_stop_breach'
  | 'loader_overload'
  | 'loader_tip'
  | 'utility_strike';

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
  spray_stop_breach: 6000,
  loader_overload: 8000,
  loader_tip: 15000,
  utility_strike: 20000,
};

/** Priced liability (cents) attached to a loader incident at inspection. */
export function loaderLiabilityCents(
  kind: 'loader_overload' | 'loader_tip' | 'utility_strike',
): number {
  return INSPECTION_FINE_CENTS[kind];
}

/**
 * Loader-violation writer. Purpose: the tip/rollover/utility-strike hazard
 * roll records one violation for the inspection lottery; liability follows the
 * published fine table. Owner: engine/compliance; Sync: thin wrapper over
 * `recordViolation`, no new economics.
 */
export function recordLoaderViolation(
  state: FarmState,
  violation: {
    readonly kind: 'loader_overload' | 'loader_tip' | 'utility_strike';
    readonly fieldId?: string;
    readonly yearIndex?: number;
    readonly day?: number;
  },
): FarmState {
  return recordViolation(state, violation);
}

/** Notice code the crop-spray settlement emits on a worked-through cutoff. */
export const SPRAY_STOP_BREACH_NOTICE_CODE = 'SPRAY_STOP_BREACH';

/** Extracts the sprayed field id from a spray-stop breach notice message. */
function sprayStopBreachFieldId(message: string): string | undefined {
  return message.match(/ on (\S+)\s*$/)?.[1];
}

/**
 * Feeds spray-stop breaches recorded by the crop settlement into the
 * inspection lottery. One violation per field and day keeps repeat passes
 * from double-fining the same breach.
 */
export function recordSprayStopBreachViolations(state: FarmState): FarmState {
  const existing = new Set(
    (state.extendedSystems?.compliance?.violations ?? [])
      .filter((entry) => (entry.kind as string) === 'spray_stop_breach')
      .map((entry) => `${entry.day}:${entry.fieldId ?? ''}`),
  );
  let next = state;
  for (const notice of state.notices) {
    if (notice.code !== SPRAY_STOP_BREACH_NOTICE_CODE) continue;
    const fieldId = sprayStopBreachFieldId(notice.message);
    const key = `${notice.day}:${fieldId ?? ''}`;
    if (existing.has(key)) continue;
    existing.add(key);
    next = recordViolation(next, {
      kind: 'spray_stop_breach',
      ...(fieldId === undefined ? {} : { fieldId }),
      yearIndex: notice.yearIndex ?? state.clock.yearIndex,
      day: notice.day,
    });
  }
  return next;
}

/** One active compliance requirement read from an engine record. */
export interface ComplianceRequirement {
  readonly kind: string;
  readonly dueDay: number;
  readonly status: string;
  readonly enablingTool: string;
  readonly evidenceRequired: string;
  /** Engine record the requirement was read from. */
  readonly recordId: string;
}

/**
 * Active compliance requirements from persisted engine records: filing
 * deadlines, uninspected violations, certification applications, MMP
 * cadence, labour obligations and food-safety lot holds. This invents no
 * regulation: each row names the record it was read from and disappears
 * when that record is completed.
 */
export function complianceRequirements(
  state: FarmState,
): readonly ComplianceRequirement[] {
  const clock = state.clock;
  const applications = state.programsState?.applications ?? [];
  const requirements: ComplianceRequirement[] = [];

  for (const requirement of COMPLIANCE_FILING_REQUIREMENTS) {
    if (
      requirement.id === 'property_tax_installment_1' ||
      requirement.id === 'property_tax_installment_2'
    ) {
      continue;
    }
    const filedDay = complianceFiledDay(
      applications,
      requirement.id,
      clock.yearIndex,
    );
    if (filedDay !== null) continue;
    const applicationDay = complianceAppliedDay(applications, requirement.id);
    if (requirement.dueDay === undefined && applicationDay === null) continue;
    let dueDay: number;
    try {
      dueDay = scheduledComplianceDueDay(requirement, {
        filedDay,
        ...(applicationDay === null ? {} : { applicationDay }),
      });
    } catch {
      continue;
    }
    requirements.push({
      kind: `filing:${requirement.id}`,
      dueDay,
      status: clock.day > dueDay ? 'overdue' : 'due',
      enablingTool: 'file_report',
      evidenceRequired: `${requirement.name} filed`,
      recordId: requirement.id,
    });
  }

  for (const violation of state.extendedSystems?.compliance?.violations ?? []) {
    if (violation.inspected) continue;
    requirements.push({
      kind: `inspection:${violation.kind}`,
      dueDay: violation.day,
      status: 'awaiting_inspection',
      enablingTool: 'get_notices',
      evidenceRequired: `inspection outcome for ${violation.id}`,
      recordId: violation.id,
    });
  }

  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    requirements.push({
      kind: `certification:${application.certificationId}`,
      dueDay:
        application.suspendedUntilDay ??
        application.expiresAt?.day ??
        application.startedAt.day,
      status: application.status,
      enablingTool:
        application.status === 'suspended'
          ? 'reinstate_certification'
          : application.status === 'certified'
            ? 'log_certification_record'
            : 'apply_certification',
      evidenceRequired: `${application.certificationId} records for audit`,
      recordId: application.id,
    });
  }

  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  if (
    plan?.initialFiledAt !== undefined &&
    plan.anniversaryDayOfCropYear !== undefined
  ) {
    const window = mmpCadenceWindow(plan, clock, MMP_ANNUAL_UPDATE_GRACE_DAYS);
    const paidThrough = plan.lastAnnualFeePaidYearIndex;
    for (const dueYear of window.dueYears) {
      if (paidThrough !== undefined && dueYear <= paidThrough) continue;
      requirements.push({
        kind: 'mmp:annual_update',
        dueDay: plan.anniversaryDayOfCropYear,
        status: window.overdueYears.includes(dueYear) ? 'overdue' : 'due',
        enablingTool: 'file_report',
        evidenceRequired: `annual MMP update for year ${dueYear}`,
        recordId: `mmp:${dueYear}`,
      });
    }
  }

  for (const obligation of state.extendedSystems?.labourCompliance
    ?.obligations ?? []) {
    requirements.push({
      kind: `labour:${obligation.filingId}`,
      dueDay: obligation.dueDay,
      status: obligation.chargedCents > 0 ? 'charged' : 'overdue',
      enablingTool: 'file_labour_compliance',
      evidenceRequired: `${obligation.filingId} employment filing`,
      recordId: `${obligation.filingId}:${obligation.yearIndex}`,
    });
  }

  for (const lot of state.inventory) {
    const block = lotGradeHoldQuarantineBlock(lot, clock);
    if (block === null) continue;
    requirements.push({
      kind: `food_safety:${block.code}`,
      dueDay: clock.day,
      status: 'blocked',
      enablingTool: block.enablingTool,
      evidenceRequired: `lot ${lot.id} cleared of ${block.code}`,
      recordId: lot.id,
    });
  }

  for (const herd of state.livestock) {
    for (const treatment of herd.treatments ?? []) {
      const until = treatment.startedTick + treatment.withdrawalTicks;
      if (until <= clock.ticks) continue;
      requirements.push({
        kind: 'food_safety:withdrawal',
        dueDay: clockAtTick(until).day,
        status: 'withdrawal',
        enablingTool: 'get_herd_health_status',
        evidenceRequired: `withdrawal for ${treatment.product} on ${herd.id}`,
        recordId: treatment.id,
      });
    }
  }

  const deduped: ComplianceRequirement[] = uniqueBy(
    requirements,
    (requirement) => `${requirement.kind}:${requirement.recordId}`,
  );
  return sortBy(
    deduped,
    (requirement) => requirement.dueDay,
    (requirement) => requirement.kind,
  );
}

/** Records a rule cut for later inspection. The act itself is never blocked. */
export function recordViolation(
  state: FarmState,
  violation: {
    readonly kind: ViolationKind;
    readonly fieldId?: string;
    readonly herdId?: string;
    readonly yearIndex?: number;
    readonly day?: number;
  },
): FarmState {
  const yearIndex = violation.yearIndex ?? state.clock.yearIndex;
  const day = violation.day ?? state.clock.day;
  const entry = {
    ...violation,
    id: `VIOL-${yearIndex}-${day}-${(state.extendedSystems?.compliance?.violations ?? []).length + 1}`,
    kind: violation.kind as ComplianceViolation['kind'],
    yearIndex,
    day,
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
