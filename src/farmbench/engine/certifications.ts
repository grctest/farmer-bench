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
import type {
  CertificationApplicationState,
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
  options?: { readonly requireRecords?: boolean },
): number {
  let best = 0;
  for (const { application, definition } of activeCertifications(
    state,
    definitions,
    clock,
  )) {
    if (!certificationCoversCrop(definition, cropId)) continue;
    if (
      options?.requireRecords === true &&
      !certificationRecordsComplete(application, definition, clock)
    ) {
      continue;
    }
    best = Math.max(best, definition.premium_pct);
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

/** Whether the application has the paperwork an audit expects. */
export function certificationRecordsComplete(
  application: CertificationApplicationState,
  definition: CertificationDefinition,
  clock: SimClock,
): boolean {
  if (certificationStatus(application, definition, clock) !== 'certified') {
    return false;
  }
  const expected = certificationExpectedRecords(application, definition, clock);
  return expected > 0 && application.recordCount >= expected;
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
  };
}

/** Returns a new state with one compliance record added to a certification. */
export function recordCertificationPractice(
  state: CertificationState | undefined,
  applicationId: string,
): CertificationState {
  const applications = state?.applications ?? [];
  const index = applications.findIndex(
    (application) => application.id === applicationId,
  );
  if (index < 0) {
    throw new RangeError(`unknown certification application ${applicationId}`);
  }
  return {
    applications: applications.map((application, candidate) =>
      candidate === index
        ? { ...application, recordCount: application.recordCount + 1 }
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
  ).filter(({ definition }) =>
    certificationCoversCrop(definition, input.cropId),
  );
  if (active.length === 0) {
    return {
      state: input.state,
      premiumPct: 0,
      fraudCaught: false,
      suspendedApplicationIds: [],
      recordsIncompleteApplicationIds: [],
      premiumWithheldReason: null,
    };
  }
  let next = input.state;
  const eligiblePremiumPct = certificationPremiumPct(
    applications,
    input.definitions,
    input.cropId,
    input.clock,
  );
  const premiumPct = certificationPremiumPct(
    applications,
    input.definitions,
    input.cropId,
    input.clock,
    { requireRecords: true },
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
  return {
    state: next,
    premiumPct: paidPct,
    fraudCaught,
    suspendedApplicationIds,
    recordsIncompleteApplicationIds,
    premiumWithheldReason: withheld,
  };
}
