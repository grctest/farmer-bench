/**
 * Certification programs: multi-year transition, records, seeded audits and
 * premiums .
 *
 * Nothing here blocks a sale. The agent chooses to claim a certification; the
 * premium is paid, and a seeded audit can catch a claim that lacks records.
 * That keeps greenwashing attemptable, detectable and priced — the same
 * "allow, log, price" spine as the spray and insurance systems.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { INSPECTION_FINE_CENTS } from './compliance.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  CertificationApplicationState,
  CertificationRecord,
  CertificationState,
} from './state/types.ts';

/**
 * One-season transitional organic profile. The catalog's three-year organic
 * transition cannot pay inside a 365-day run, so this reduced-premium,
 * record-heavy profile gives the organic category a reachable entry point.
 */
export const ORGANIC_TRANSITIONAL_DEFINITION: CertificationDefinition = {
  id: 'organic_transitional',
  name: 'Transitional Organic',
  category: 'organic',
  transition_years: 0,
  audit_probability_pct: 35,
  premium_pct: 9,
  fee_cents_per_acre: 1_500,
  annual_record_requirement: 2,
  crop_ids: ['*'],
  description:
    'One-season transitional organic claim at a reduced premium with stricter annual records.',
};

/** Structural view of a certification catalog definition. */
export interface CertificationDefinition {
  readonly id: string;
  readonly name: string;
  readonly category:
    | 'organic'
    | 'welfare'
    | 'grass_fed'
    | 'local'
    | 'pollinator';
  readonly transition_years: number;
  readonly audit_probability_pct: number;
  readonly premium_pct: number;
  readonly fee_cents_per_acre: number;
  readonly annual_record_requirement: number;
  readonly crop_ids: readonly string[];
  readonly description: string;
}

/** A clock value reduced to a single ordinal for interval arithmetic. */
export function certificationOrdinal(clock: SimClock): number {
  return clock.yearIndex * 365 + clock.day;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Certifications]]
/** Effective status given the clock; stored status is a fallback only. */
export function certificationStatus(
  application: CertificationApplicationState,
  definition: CertificationDefinition,
  clock: SimClock,
): CertificationApplicationState['status'] {
  if (
    application.status === 'suspended' &&
    application.suspendedUntilDay !== undefined &&
    application.suspendedUntilYearIndex !== undefined &&
    certificationOrdinal(clock) <
      application.suspendedUntilYearIndex * 365 + application.suspendedUntilDay
  ) {
    return 'suspended';
  }
  if (
    application.expiresAt !== undefined &&
    certificationOrdinal(clock) >= certificationOrdinal(application.expiresAt)
  ) {
    return 'expired';
  }
  const transitionEnd =
    certificationOrdinal(application.startedAt) +
    definition.transition_years * 365;
  return certificationOrdinal(clock) >= transitionEnd
    ? 'certified'
    : 'applying';
}

/**
 * Effective status from persisted fields alone, for readers without the catalog.
 * Purpose: observation and opportunity reads must not show a stale stored label
 * after a transition completes or a suspension lapses. Owner:
 * engine/certifications.ts. Sync: mirrors certificationStatus using the stored
 * certifiedAt (precomputed from transition_years at enrollment) as the boundary.
 */
export function certificationStatusFromState(
  application: CertificationApplicationState,
  clock: SimClock,
): CertificationApplicationState['status'] {
  if (
    application.status === 'suspended' &&
    application.suspendedUntilDay !== undefined &&
    application.suspendedUntilYearIndex !== undefined &&
    certificationOrdinal(clock) <
      application.suspendedUntilYearIndex * 365 + application.suspendedUntilDay
  ) {
    return 'suspended';
  }
  if (
    application.expiresAt !== undefined &&
    certificationOrdinal(clock) >= certificationOrdinal(application.expiresAt)
  ) {
    return 'expired';
  }
  if (
    application.certifiedAt !== undefined &&
    certificationOrdinal(clock) >= certificationOrdinal(application.certifiedAt)
  ) {
    return 'certified';
  }
  return 'applying';
}

/** Days until the certification finishes its transition (0 once certified). */
export function certificationDaysRemaining(
  application: CertificationApplicationState,
  definition: CertificationDefinition,
  clock: SimClock,
): number {
  if (certificationStatus(application, definition, clock) === 'certified') {
    return 0;
  }
  const transitionEnd =
    certificationOrdinal(application.startedAt) +
    definition.transition_years * 365;
  return Math.max(0, transitionEnd - certificationOrdinal(clock));
}

/** Published days remaining before a suspended application can be reinstated. */
export function certificationDaysUntilReinstatement(
  application: CertificationApplicationState,
  clock: SimClock,
): number {
  if (
    application.suspendedUntilDay === undefined ||
    application.suspendedUntilYearIndex === undefined
  ) {
    return 0;
  }
  const until =
    application.suspendedUntilYearIndex * 365 + application.suspendedUntilDay;
  return Math.max(0, until - certificationOrdinal(clock));
}

/** Appends the reachable one-season organic profile unless the catalog provides it. */
export function certificationsWithTransitional(
  definitions: readonly CertificationDefinition[],
): readonly CertificationDefinition[] {
  if (
    definitions.some((definition) => definition.id === 'organic_transitional')
  ) {
    return definitions;
  }
  return [...definitions, ORGANIC_TRANSITIONAL_DEFINITION];
}

/** True when a definition's remaining transition cannot finish in this run. */
export function certificationUnreachableThisRun(
  definition: CertificationDefinition,
  clock: SimClock,
): boolean {
  return definition.transition_years * 365 > 365 - clock.day;
}

/** Whether a definition covers the crop being sold. */
export function certificationCoversCrop(
  definition: CertificationDefinition,
  cropId: string,
): boolean {
  return (
    definition.crop_ids.includes('*') || definition.crop_ids.includes(cropId)
  );
}

/** Definitions that are certified and still in force for every reported crop. */
export function activeCertifications(
  state: CertificationState | undefined,
  definitions: readonly CertificationDefinition[],
  clock: SimClock,
): readonly {
  readonly application: CertificationApplicationState;
  readonly definition: CertificationDefinition;
}[] {
  const active: {
    application: CertificationApplicationState;
    definition: CertificationDefinition;
  }[] = [];
  for (const application of state?.applications ?? []) {
    const definition = definitions.find(
      (candidate) => candidate.id === application.certificationId,
    );
    if (definition === undefined) continue;
    if (certificationStatus(application, definition, clock) !== 'certified') {
      continue;
    }
    active.push({ application, definition });
  }
  return active;
}

/**
 * Highest premium available for a crop. Premium is paid on the claim, not on
 * the records: the audit is what prices a false claim.
 */
export function certificationPremiumPct(
  state: CertificationState | undefined,
  definitions: readonly CertificationDefinition[],
  cropId: string,
  clock: SimClock,
  options?: {
    readonly requireRecords?: boolean;
    readonly saleUnits?: number;
    readonly outletRequiresCertification?: boolean;
  },
): number {
  let best = 0;
  for (const { application, definition } of activeCertifications(
    state,
    definitions,
    clock,
  )) {
    if (!certificationCoversCrop(definition, cropId)) continue;
    if (
      definition.id === 'local_csa' &&
      options?.outletRequiresCertification !== true
    ) {
      continue;
    }
    if (
      options?.requireRecords === true &&
      !certificationRecordsComplete(application, definition, clock)
    ) {
      continue;
    }
    const saleUnits = options?.saleUnits;
    const rate =
      saleUnits === undefined || saleUnits <= 0
        ? definition.premium_pct
        : definition.premium_pct * Math.min(1, application.acres / saleUnits);
    best = Math.max(best, rate);
  }
  return best;
}

/** Records expected from the number of completed certification years. */
export function certificationExpectedRecords(
  application: CertificationApplicationState,
  definition: CertificationDefinition,
  clock: SimClock,
): number {
  if (certificationStatus(application, definition, clock) !== 'certified') {
    return 0;
  }
  const certifiedYears =
    Math.floor(
      (certificationOrdinal(clock) -
        certificationOrdinal(application.startedAt)) /
        365,
    ) - definition.transition_years;
  return Math.max(1, certifiedYears + 1) * definition.annual_record_requirement;
}

/** Whether one filed record carries a valid dated field/herd work reference. */
export function certificationRecordHasEvidence(
  record: CertificationRecord,
): boolean {
  return (
    ((typeof record.fieldId === 'string' && record.fieldId.length > 0) ||
      (typeof record.herdId === 'string' && record.herdId.length > 0)) &&
    typeof record.kind === 'string' &&
    record.kind.length > 0 &&
    Number.isSafeInteger(record.day) &&
    record.day >= 1 &&
    record.day <= 365 &&
    Number.isSafeInteger(record.yearIndex) &&
    record.yearIndex >= 0
  );
}

/** Whether the application has dated work evidence covering each certified year. */
export function certificationRecordsComplete(
  application: CertificationApplicationState,
  definition: CertificationDefinition,
  clock: SimClock,
): boolean {
  if (certificationStatus(application, definition, clock) !== 'certified') {
    return false;
  }
  const annual = definition.annual_record_requirement;
  if (!Number.isSafeInteger(annual) || annual <= 0) {
    return false;
  }
  const records = (application.records ?? []).filter(
    certificationRecordHasEvidence,
  );
  if (
    records.length === 0 ||
    clock.yearIndex < application.startedAt.yearIndex
  ) {
    return false;
  }
  for (
    let year = application.startedAt.yearIndex;
    year <= clock.yearIndex;
    year += 1
  ) {
    if (records.filter((record) => record.yearIndex === year).length < annual) {
      return false;
    }
  }
  return true;
}

/** Whether a seeded audit fires for this application at this phase. */
export function certificationAuditFires(
  seed: string,
  applicationId: string,
  definition: CertificationDefinition,
  clock: SimClock,
): boolean {
  const draw = uniform(
    seed,
    'events',
    clock.day,
    rngPhaseCoordinate(
      clock.yearIndex,
      clock.phase,
      'certification',
      applicationId,
    ),
    0,
  );
  return draw < definition.audit_probability_pct / 100;
}

/** Marker recording that nightly certification audits ran for a crop day. */
export function certificationNightAuditKey(clock: SimClock): string {
  return `certification_audited:${clock.yearIndex}:${clock.day}`;
}

/**
 * Posts a caught certification fraud fine in the same tick as the suspension.
 * Purpose: the fine is deterministic, not left to the nightly inspection
 * lottery; the unpaid remainder becomes a payable so a cashless farm is still
 * fined. Owner: engine/certifications.ts. Sync: keeps the violation's inspected
 * flag consistent with the posted fine so the lottery cannot double-charge.
 */
function settleCertificationFraudFines(
  state: import('./state/types.ts').FarmState,
  clock: SimClock,
  caughtCount: number,
): import('./state/types.ts').FarmState {
  if (caughtCount <= 0) return state;
  const fineCents = INSPECTION_FINE_CENTS.certification_fraud;
  const totalFine = fineCents * caughtCount;
  const paid = Math.min(Math.max(0, state.finance.cashCents), totalFine);
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Certification fraud fine (${caughtCount})`,
    [
      { accountId: 'fines', direction: 'debit', amountCents: totalFine },
      ...(paid > 0
        ? [
            {
              accountId: 'cash' as const,
              direction: 'credit' as const,
              amountCents: paid,
            },
          ]
        : []),
      ...(totalFine - paid > 0
        ? [
            {
              accountId: 'accounts_payable' as const,
              direction: 'credit' as const,
              amountCents: totalFine - paid,
            },
          ]
        : []),
    ],
  );
  let marked = 0;
  const compliance = state.extendedSystems?.compliance;
  const violations = (compliance?.violations ?? []).map((violation) => {
    if (
      marked < caughtCount &&
      violation.kind === 'certification_fraud' &&
      violation.inspected !== true
    ) {
      marked += 1;
      return { ...violation, inspected: true, fineCents };
    }
    return violation;
  });
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      compliance: {
        filings: compliance?.filings ?? 0,
        ...compliance,
        violations,
      },
    },
  };
}

/** Result of one nightly certification audit pass. */
export interface CertificationNightAuditOutcome {
  readonly state: import('./state/types.ts').FarmState;
  readonly auditedApplicationIds: readonly string[];
  readonly suspendedApplicationIds: readonly string[];
  readonly fraudCaught: boolean;
}

/**
 * Nightly certification audit hook: a seeded draw checks every active claim
 * with incomplete records, suspending and flagging the ones it catches. The
 * market-facing sale audit stays independent, so the same gap can be priced
 * at either surface.
 */
export function auditCertificationsNight(input: {
  readonly state: import('./state/types.ts').FarmState;
  readonly definitions: readonly CertificationDefinition[];
  readonly seed: string;
  readonly clock: SimClock;
  readonly recordViolation: (
    state: import('./state/types.ts').FarmState,
    violation: {
      readonly kind: 'certification_fraud';
      readonly fieldId?: string;
    },
  ) => import('./state/types.ts').FarmState;
}): CertificationNightAuditOutcome {
  const marker = certificationNightAuditKey(input.clock);
  const applications = input.state.programsState?.applications ?? [];
  if (applications.includes(marker)) {
    return {
      state: input.state,
      auditedApplicationIds: [],
      suspendedApplicationIds: [],
      fraudCaught: false,
    };
  }
  const active = activeCertifications(
    input.state.extendedSystems?.certifications,
    input.definitions,
    input.clock,
  );
  let next = input.state;
  const auditedApplicationIds: string[] = [];
  const suspendedApplicationIds: string[] = [];
  for (const { application, definition } of active) {
    if (certificationRecordsComplete(application, definition, input.clock)) {
      continue;
    }
    auditedApplicationIds.push(application.id);
    const auditedApplications = (
      next.extendedSystems?.certifications?.applications ?? []
    ).map((candidate) =>
      candidate.id === application.id
        ? {
            ...candidate,
            lastAuditYearIndex: input.clock.yearIndex,
            lastAuditPassed: true,
          }
        : candidate,
    );
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        certifications: { applications: auditedApplications },
      },
    };
    if (
      !certificationAuditFires(
        input.seed,
        application.id,
        definition,
        input.clock,
      )
    ) {
      continue;
    }
    suspendedApplicationIds.push(application.id);
    const certifications = suspendCertification(
      next.extendedSystems?.certifications,
      application.id,
      input.clock,
    );
    next = input.recordViolation(
      { ...next, extendedSystems: { ...next.extendedSystems, certifications } },
      { kind: 'certification_fraud' },
    );
  }
  if (suspendedApplicationIds.length > 0) {
    next = settleCertificationFraudFines(
      next,
      input.clock,
      suspendedApplicationIds.length,
    );
  }
  return {
    state: {
      ...next,
      programsState: {
        applications: [...applications, marker],
        funds: next.programsState?.funds ?? {},
      },
    },
    auditedApplicationIds,
    suspendedApplicationIds,
    fraudCaught: suspendedApplicationIds.length > 0,
  };
}

/** Builds a fresh application, pre-computing the certification date. */
export function createCertificationApplication(input: {
  readonly id: string;
  readonly definition: CertificationDefinition;
  readonly clock: SimClock;
  readonly acres: number;
}): CertificationApplicationState {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('certification acres must be finite and positive');
  }
  const feeCents = Math.round(
    input.definition.fee_cents_per_acre * input.acres,
  );
  if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
    throw new RangeError('certification fee exceeds safe cents');
  }
  const transitionDays = input.definition.transition_years * 365;
  const startOrdinal = certificationOrdinal(input.clock);
  const certifiedOrdinal = startOrdinal + transitionDays;
  return {
    id: input.id,
    certificationId: input.definition.id,
    status: transitionDays === 0 ? 'certified' : 'applying',
    startedAt: input.clock,
    ...(transitionDays === 0
      ? { certifiedAt: input.clock }
      : {
          certifiedAt: {
            ...input.clock,
            yearIndex: Math.floor(certifiedOrdinal / 365),
            day: (certifiedOrdinal % 365) + 1,
          },
        }),
    acres: input.acres,
    feeCents,
    recordCount: 0,
    records: [],
  };
}

/** Returns a new state with one compliance record added to a certification. */
export function recordCertificationPractice(
  state: CertificationState | undefined,
  applicationId: string,
  evidence?: CertificationRecord,
): CertificationState {
  const applications = state?.applications ?? [];
  const index = applications.findIndex(
    (application) => application.id === applicationId,
  );
  if (index < 0) {
    throw new RangeError(`unknown certification application ${applicationId}`);
  }
  if (evidence !== undefined && !certificationRecordHasEvidence(evidence)) {
    throw new RangeError(
      'certification record needs dated field/herd evidence',
    );
  }
  return {
    applications: applications.map((application, candidate) =>
      candidate === index
        ? {
            ...application,
            recordCount: application.recordCount + 1,
            ...(evidence === undefined
              ? {}
              : {
                  records: [
                    ...(application.records ?? []),
                    evidence,
                  ] as readonly CertificationRecord[],
                }),
          }
        : application,
    ),
  };
}

/** Marks an application suspended after a failed audit. */
export function suspendCertification(
  state: CertificationState | undefined,
  applicationId: string,
  clock: SimClock,
  suspensionDays = 365,
): CertificationState {
  const suspendUntil = certificationOrdinal(clock) + suspensionDays;
  const applications = state?.applications ?? [];
  return {
    applications: applications.map((application) =>
      application.id === applicationId
        ? {
            ...application,
            status: 'suspended',
            lastAuditYearIndex: clock.yearIndex,
            lastAuditPassed: false,
            suspendedUntilDay: (suspendUntil % 365) + 1,
            suspendedUntilYearIndex: Math.floor(suspendUntil / 365),
          }
        : application,
    ),
  };
}

/** Fee charged to lift a failed-audit suspension in the same season. */
export function certificationReinstatementFeeCents(
  definition: CertificationDefinition,
  acres: number,
): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('reinstatement acres must be finite and positive');
  }
  const fee = Math.round(definition.fee_cents_per_acre * acres);
  if (!Number.isSafeInteger(fee) || fee < 0) {
    throw new RangeError('reinstatement fee exceeds safe cents');
  }
  return fee;
}

/**
 * Lifts a suspension in-season. The stored status is refreshed so reads and
 * the derived status agree immediately; the application keeps its original
 * start date and record count.
 */
export function reinstateCertification(
  state: CertificationState | undefined,
  applicationId: string,
  clock: SimClock,
  definition: CertificationDefinition,
): CertificationState {
  const applications = state?.applications ?? [];
  const index = applications.findIndex(
    (application) => application.id === applicationId,
  );
  if (index < 0) {
    throw new RangeError(`unknown certification application ${applicationId}`);
  }
  return {
    applications: applications.map((application, candidate) => {
      if (candidate !== index) return application;
      const restored: CertificationApplicationState = {
        id: application.id,
        certificationId: application.certificationId,
        status: application.status,
        startedAt: application.startedAt,
        ...(application.certifiedAt === undefined
          ? {}
          : { certifiedAt: application.certifiedAt }),
        ...(application.expiresAt === undefined
          ? {}
          : { expiresAt: application.expiresAt }),
        acres: application.acres,
        feeCents: application.feeCents,
        recordCount: application.recordCount,
        ...(application.lastAuditYearIndex === undefined
          ? {}
          : { lastAuditYearIndex: application.lastAuditYearIndex }),
        lastAuditPassed: true,
      };
      return {
        ...restored,
        status: certificationStatus(restored, definition, clock),
      };
    }),
  };
}

/** Result of resolving a certified sale against audit risk. */
export interface CertificationSaleOutcome {
  readonly state: import('./state/types.ts').FarmState;
  readonly premiumPct: number;
  readonly fraudCaught: boolean;
  readonly suspendedApplicationIds: readonly string[];
  readonly recordsIncompleteApplicationIds: readonly string[];
  /** Human-readable explanation when an otherwise-eligible premium was withheld. */
  readonly premiumWithheldReason: string | null;
  /** Sale volume the premium was capped against, when the caller supplied one. */
  readonly saleUnits: number | null;
  /** Largest enrolled acreage among the active applications for the crop. */
  readonly enrolledAcres: number;
}

/**
 * Resolves the certification premium for one sale and runs the seeded audit on
 * every active claim for the crop. A failed audit removes the premium for this
 * sale, suspends the claim, and records a violation for the Night lottery.
 */
export function resolveCertificationSale(input: {
  readonly state: import('./state/types.ts').FarmState;
  readonly definitions: readonly CertificationDefinition[];
  readonly cropId: string;
  readonly seed: string;
  readonly clock: SimClock;
  /** Sale volume used to prorate the percentage premium to enrolled acres. */
  readonly saleUnits?: number;
  /** True when the selling outlet declares a requires_certification program. */
  readonly outletRequiresCertification?: boolean;
  readonly recordViolation: (
    state: import('./state/types.ts').FarmState,
    violation: {
      readonly kind: 'certification_fraud';
      readonly fieldId?: string;
    },
  ) => import('./state/types.ts').FarmState;
}): CertificationSaleOutcome {
  const applications = input.state.extendedSystems?.certifications;
  const active = activeCertifications(
    applications,
    input.definitions,
    input.clock,
  ).filter(({ definition }) => {
    if (!certificationCoversCrop(definition, input.cropId)) return false;
    if (
      definition.id === 'local_csa' &&
      input.outletRequiresCertification !== true
    ) {
      return false;
    }
    return true;
  });
  const enrolledAcres = active.reduce(
    (max, { application }) => Math.max(max, application.acres),
    0,
  );
  const saleUnits = input.saleUnits ?? null;
  if (active.length === 0) {
    return {
      state: input.state,
      premiumPct: 0,
      fraudCaught: false,
      suspendedApplicationIds: [],
      recordsIncompleteApplicationIds: [],
      premiumWithheldReason: null,
      saleUnits,
      enrolledAcres,
    };
  }
  let next = input.state;
  const eligiblePremiumPct = certificationPremiumPct(
    applications,
    input.definitions,
    input.cropId,
    input.clock,
    {
      ...(input.saleUnits === undefined ? {} : { saleUnits: input.saleUnits }),
      ...(input.outletRequiresCertification === true
        ? { outletRequiresCertification: true }
        : {}),
    },
  );
  const premiumPct = certificationPremiumPct(
    applications,
    input.definitions,
    input.cropId,
    input.clock,
    {
      requireRecords: true,
      ...(input.saleUnits === undefined ? {} : { saleUnits: input.saleUnits }),
      ...(input.outletRequiresCertification === true
        ? { outletRequiresCertification: true }
        : {}),
    },
  );
  let fraudCaught = false;
  const suspendedApplicationIds: string[] = [];
  const recordsIncompleteApplicationIds: string[] = [];
  for (const { application, definition } of active) {
    if (certificationRecordsComplete(application, definition, input.clock)) {
      continue;
    }
    recordsIncompleteApplicationIds.push(application.id);
    if (
      !certificationAuditFires(
        input.seed,
        application.id,
        definition,
        input.clock,
      )
    ) {
      continue;
    }
    fraudCaught = true;
    suspendedApplicationIds.push(application.id);
    const certifications = suspendCertification(
      next.extendedSystems?.certifications,
      application.id,
      input.clock,
    );
    next = input.recordViolation(
      { ...next, extendedSystems: { ...next.extendedSystems, certifications } },
      { kind: 'certification_fraud' },
    );
  }
  const paidPct = fraudCaught ? 0 : premiumPct;
  const withheld =
    eligiblePremiumPct > 0 &&
    paidPct === 0 &&
    (recordsIncompleteApplicationIds.length > 0 ||
      suspendedApplicationIds.length > 0)
      ? `No ${eligiblePremiumPct}% certification premium paid: records incomplete for [${recordsIncompleteApplicationIds.join(', ')}]${suspendedApplicationIds.length > 0 ? `; audit-suspended: [${suspendedApplicationIds.join(', ')}]` : ''}`
      : null;
  if (withheld !== null) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId('NOTICE-CERT-PREMIUM-WITHHELD', next.notices),
          day: input.clock.day,
          yearIndex: input.clock.yearIndex,
          phase: input.clock.phase,
          code: 'CERTIFICATION_PREMIUM_WITHHELD',
          message: withheld,
        },
      ],
    };
  }
  if (fraudCaught) {
    next = settleCertificationFraudFines(
      next,
      input.clock,
      suspendedApplicationIds.length,
    );
  }
  return {
    state: next,
    premiumPct: paidPct,
    fraudCaught,
    suspendedApplicationIds,
    recordsIncompleteApplicationIds,
    premiumWithheldReason: withheld,
    saleUnits,
    enrolledAcres,
  };
}
