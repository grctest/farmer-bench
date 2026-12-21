/**
 * Certification programs: multi-year transition, records, seeded audits and
 * premiums. Nothing here blocks a sale: a claim is attemptable, a seeded audit can
 * catch missing records, so greenwashing is detectable and priced.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { INSPECTION_FINE_CENTS } from './compliance.ts';
import { isForageCropId } from './forage.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { farmMeetsWelfareStandard } from './livestock-welfare.ts';
import { marketCrop } from './markets.ts';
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
  /** Livestock product ids covered by a livestock-product program, when the catalog lists them. */
  readonly product_ids?: readonly string[];
  readonly description: string;
}

// @lat: [[information-programs#Information, programs, and insurance#Programs]]
/** A clock value reduced to a single ordinal for interval arithmetic. */
export function certificationOrdinal(clock: SimClock): number {
  return clock.yearIndex * 365 + clock.day;
}

function clockFromCertificationOrdinal(
  ordinal: number,
  clock: SimClock,
): SimClock {
  return {
    ...clock,
    yearIndex: Math.floor((ordinal - 1) / 365),
    day: ((ordinal - 1) % 365) + 1,
  };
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

// @lat: [[environmental-systems#Environmental systems#Fail-closed gates and recovery]]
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

/**
 * Certification categories that scope livestock products rather than feed
 * crops. Their catalog `product_ids` are the animal products they cover, and
 * their `crop_ids` are feed crops that must never pay a product premium.
 */
function isLivestockProductCertification(
  definition: CertificationDefinition,
): boolean {
  return (
    definition.category === 'welfare' || definition.category === 'grass_fed'
  );
}

/**
 * Honest sentence about when a premium can first activate. A zero-transition
 * program is certified on application; an unreachable transition is
 * carryover-only and must not promise an in-year payoff.
 */
export function certificationActivationNote(
  definition: CertificationDefinition,
  clock: SimClock,
): string {
  const livestock = isLivestockProductCertification(definition);
  if (definition.transition_years === 0) {
    return livestock
      ? 'certified on application; the premium pays only at a processor outlet with complete records'
      : 'certified on application; the premium pays only on eligible sales';
  }
  if (certificationUnreachableThisRun(definition, clock)) {
    return `carryover only: the ${definition.transition_years}-year transition cannot finish in this run`;
  }
  return `premium after the ${definition.transition_years}-year transition completes`;
}

/**
 * Whether a definition covers the crop or livestock product being sold.
 * Purpose: one coverage authority for every sale path. Livestock-product
 * programs are animal-only - their feed-crop ids never pay a grain premium -
 * and their catalog `product_ids` scope the products they do cover.
 */
export function certificationCoversCrop(
  definition: CertificationDefinition,
  cropId: string,
): boolean {
  if ((definition.product_ids ?? []).includes(cropId)) return true;
  if (isLivestockProductCertification(definition)) return false;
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
    /** Catalog channel value when the outlet declares requires_certification. */
    readonly outletCertification?: string;
    /**
     * Whether the sale is at a commercial processor outlet. Livestock-product
     * premiums are withheld at donation, salvage, insurance and other
     * non-processor outlets.
     */
    readonly processorOutlet?: boolean;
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
      isLivestockProductCertification(definition) &&
      options?.processorOutlet === false
    ) {
      continue;
    }
    if (
      definition.id === 'local_csa' &&
      !certificationOutletMatches(
        definition,
        options?.outletCertification ?? options?.outletRequiresCertification,
      )
    ) {
      continue;
    }
    if (
      options?.requireRecords === true &&
      !certificationRecordsComplete(application, definition, clock)
    ) {
      continue;
    }
    // The published premium is a percentage of the sale price, never a ratio
    // of enrolled acres to one sale's raw unit count. Comparing acres with
    // bushels made a normal sale pay ~0 and rewarded chunking the same volume.
    // Cumulative eligibility is bounded in resolveCertificationSale instead.
    best = Math.max(best, definition.premium_pct);
  }
  return best;
}

/**
 * Published crop-year eligibility ceiling for a certification premium, in
 * sale units per enrolled acre. Purpose: bound the premium an application can
 * pay in a year so splitting one sale into many small sales cannot multiply it.
 * Owner: engine/certifications; sync: used only by resolveCertificationSale.
 */
export const CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE = 200;

/** Persisted funds key for one application's premium-eligible units this year. */
export function certificationPremiumUnitsKey(
  applicationId: string,
  yearIndex: number,
): string {
  return `cert_premium_units:${applicationId}:${yearIndex}`;
}

/** Premium-eligible sale units already consumed by one application this year. */
export function certificationPremiumUnitsUsed(
  state: import('./state/types.ts').FarmState,
  applicationId: string,
  yearIndex: number,
): number {
  const used =
    state.programsState?.funds?.[
      certificationPremiumUnitsKey(applicationId, yearIndex)
    ] ?? 0;
  return Number.isFinite(used) && used > 0 ? Math.max(0, used) : 0;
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

export const POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15;

export function certificationLowDriftTicketRecorded(
  state: import('./state/types.ts').FarmState,
  coveredCrops: readonly string[],
): boolean {
  return state.workOrders.some((order) => {
    if (order.status !== 'complete' || order.effectData === undefined) {
      return false;
    }
    const effect = order.effectData;
    if (effect.kind !== 'spray_field') return false;
    if (
      effect.bufferM === undefined ||
      effect.bufferM < POLLINATOR_LOW_DRIFT_MIN_BUFFER_M ||
      effect.stopRule === undefined ||
      effect.readBack?.confirmed !== true
    ) {
      return false;
    }
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const cropId = field?.cropStand?.cropId;
    return cropId !== undefined && coveredCrops.includes(marketCrop(cropId));
  });
}

export function certificationHabitatWorkRecorded(
  state: import('./state/types.ts').FarmState,
  coveredCrops: readonly string[],
): boolean {
  const enrolled = (state.ecosystemMarkets?.records ?? []).some((record) => {
    if (
      record.status !== 'pending' &&
      record.status !== 'enrolled' &&
      record.status !== 'verified'
    ) {
      return false;
    }
    if (!record.practice.toLowerCase().includes('habitat')) return false;
    if (record.fieldId === undefined) return false;
    const field = state.fields.find(
      (candidate) => candidate.id === record.fieldId,
    );
    const cropId = field?.cropStand?.cropId;
    return cropId !== undefined && coveredCrops.includes(marketCrop(cropId));
  });
  if (enrolled) return true;
  return (state.extendedSystems?.operationsLog ?? []).some((entry) => {
    if (
      !entry.filedByAgent ||
      !entry.action.toLowerCase().includes('habitat')
    ) {
      return false;
    }
    const field = state.fields.find(
      (candidate) => candidate.id === entry.targetId,
    );
    const cropId = field?.cropStand?.cropId;
    return cropId !== undefined && coveredCrops.includes(marketCrop(cropId));
  });
}

// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/**
 * State-derived practice gate for enrolment: refuses a claim whose category has no
 * backing husbandry, grazing, habitat or commodity record, whatever the caller
 * answers. Keep the checks aligned with the catalog categories and crop ids.
 */
export function certificationPracticeReady(
  definition: CertificationDefinition,
  state: import('./state/types.ts').FarmState,
): { readonly ready: boolean; readonly reason: string | null } {
  const coveredCrops = definition.crop_ids.includes('*')
    ? Object.keys(state.programs.baseAcres)
    : definition.crop_ids;
  const hasCommodity =
    coveredCrops.some((crop) => (state.programs.baseAcres[crop] ?? 0) > 0) ||
    state.fields.some(
      (field) =>
        (field.cropStand !== undefined &&
          coveredCrops.includes(marketCrop(field.cropStand.cropId))) ||
        (field.fieldHistory ?? []).some((entry) =>
          coveredCrops.includes(marketCrop(entry.cropId)),
        ),
    );
  if (definition.category === 'welfare') {
    const herds = state.livestock;
    if (herds.length === 0 || !farmMeetsWelfareStandard(state)) {
      return {
        ready: false,
        reason:
          'welfare_certified requires herds that meet the welfare standard',
      };
    }
    // The herd is the commodity evidence for a livestock program; feed-crop
    // acreage is not a prerequisite.
    return { ready: true, reason: null };
  }
  if (definition.category === 'grass_fed') {
    const grazing =
      state.livestock.some((herd) => herd.housing === 'range') ||
      (state.extendedSystems?.forage?.fields.length ?? 0) > 0 ||
      state.fields.some(
        (field) =>
          field.cropStand !== undefined &&
          isForageCropId(marketCrop(field.cropStand.cropId)),
      );
    if (!grazing) {
      return {
        ready: false,
        reason: 'grass_fed requires recorded grazing or forage acreage',
      };
    }
    // Grazing or forage acreage is the commodity evidence for a pasture
    // claim; covered feed-crop acreage is not a prerequisite.
    return { ready: true, reason: null };
  }
  if (definition.category === 'pollinator') {
    const habitat = state.fields.some(
      (field) =>
        (field.cropStand !== undefined &&
          coveredCrops.includes(marketCrop(field.cropStand.cropId))) ||
        (field.fieldHistory ?? []).some((entry) =>
          coveredCrops.includes(marketCrop(entry.cropId)),
        ),
    );
    if (!habitat) {
      return {
        ready: false,
        reason:
          'pollinator_friendly requires recorded habitat or pollinator crop work',
      };
    }
    if (
      !certificationLowDriftTicketRecorded(state, coveredCrops) &&
      !certificationHabitatWorkRecorded(state, coveredCrops)
    ) {
      return {
        ready: false,
        reason:
          'pollinator_friendly requires a low-drift spray ticket or recorded habitat work on an eligible crop',
      };
    }
  }
  if (!hasCommodity) {
    return {
      ready: false,
      reason: 'certification requires acreage of an eligible crop',
    };
  }
  return { ready: true, reason: null };
}

/**
 * Corroborates a filed record against work already present in state.
 * Purpose: a dated field/herd reference must point at completed farm work and
 * may not claim a future day. Owner: certification domain. Sync: field work
 * is evidenced by field history or a completed work order; herd work is
 * evidenced by a dated husbandry procedure.
 */
export function certificationEvidenceCorroborated(
  state: import('./state/types.ts').FarmState,
  evidence: CertificationRecord,
): boolean {
  if (!certificationRecordHasEvidence(evidence)) return false;
  if (
    evidence.yearIndex > state.clock.yearIndex ||
    (evidence.yearIndex === state.clock.yearIndex &&
      evidence.day > state.clock.day)
  ) {
    return false;
  }
  if (evidence.herdId !== undefined && evidence.herdId.length > 0) {
    const herd = state.livestock.find(
      (candidate) => candidate.id === evidence.herdId,
    );
    return (
      herd !== undefined &&
      (herd.procedures ?? []).some(
        (procedure) =>
          procedure.yearIndex === evidence.yearIndex &&
          procedure.day === evidence.day,
      )
    );
  }
  const fieldId = evidence.fieldId;
  if (fieldId === undefined || fieldId.length === 0) return false;
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return false;
  // Field history records carry a crop id and year, never a day, so they cannot
  // corroborate a dated record; only a completed work order can.
  return state.workOrders.some(
    (order) =>
      order.fieldId === fieldId &&
      order.status === 'complete' &&
      order.dueDay === evidence.day &&
      order.dueYearIndex === evidence.yearIndex,
  );
}

/**
 * Whether an outlet's declared certification requirement matches this claim.
 * Purpose: catalog channels carry a certification id, not a bare presence flag;
 * a channel requiring a different program must never unlock this premium.
 * Owner: certification domain. Sync: compare against `definition.id`.
 */
export function certificationOutletMatches(
  definition: CertificationDefinition,
  outlet: string | boolean | undefined,
): boolean {
  if (outlet === undefined || outlet === false) return false;
  if (typeof outlet === 'string') return outlet === definition.id;
  return true;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Perception schemas and observation]]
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

const CERTIFICATION_AUDIT_PHASE = 'night';

/**
 * Whether the single seeded audit for this application-year fires. The draw
 * coordinate deliberately excludes the day: `audit_probability_pct` is an
 * annual chance, not a daily hazard re-rolled on every sale or packet.
 */
export function certificationAuditFires(
  seed: string,
  applicationId: string,
  definition: CertificationDefinition,
  clock: SimClock,
): boolean {
  const draw = uniform(
    seed,
    'events',
    clock.yearIndex,
    rngPhaseCoordinate(
      clock.yearIndex,
      CERTIFICATION_AUDIT_PHASE,
      'certification',
      applicationId,
    ),
    0,
  );
  return draw < definition.audit_probability_pct / 100;
}

/** Marker recording one seeded nightly audit for an application in a crop year. */
export function certificationNightAuditKey(
  applicationId: string,
  yearIndex: number,
): string {
  return `certification_audited:${applicationId}:${yearIndex}`;
}

/**
 * One yearly audit outcome marker shared by the Night, sale and packet paths.
 * Recording the outcome (not just that an audit happened) means a later sale
 * cannot re-roll a missed or caught draw for the same application-year.
 */
export function certificationAuditOutcomeKey(
  applicationId: string,
  yearIndex: number,
  fired: boolean,
): string {
  return `${certificationNightAuditKey(applicationId, yearIndex)}:${fired ? 'fired' : 'skipped'}`;
}

/** Resolves the one audit decision for an application-year, persisting it once. */
export function certificationAuditDecision(
  state: import('./state/types.ts').FarmState,
  seed: string,
  application: CertificationApplicationState,
  definition: CertificationDefinition,
  clock: SimClock,
): {
  readonly fired: boolean;
  readonly marker: string;
  readonly stamp: boolean;
} {
  const applications = state.programsState?.applications ?? [];
  const firedKey = certificationAuditOutcomeKey(
    application.id,
    clock.yearIndex,
    true,
  );
  const skippedKey = certificationAuditOutcomeKey(
    application.id,
    clock.yearIndex,
    false,
  );
  if (applications.includes(firedKey)) {
    return { fired: true, marker: firedKey, stamp: false };
  }
  if (applications.includes(skippedKey)) {
    return { fired: false, marker: skippedKey, stamp: false };
  }
  const fired = certificationAuditFires(
    seed,
    application.id,
    definition,
    clock,
  );
  return { fired, marker: fired ? firedKey : skippedKey, stamp: true };
}

/** Stamps one resolved audit outcome marker into a state transition. */
export function withCertificationAuditMarker(
  state: import('./state/types.ts').FarmState,
  marker: string,
): import('./state/types.ts').FarmState {
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(marker)) return state;
  return {
    ...state,
    programsState: {
      applications: [...applications, marker],
      funds: state.programsState?.funds ?? {},
    },
  };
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
  /** Claims whose seeded draw missed; recorded so a skip is not a pass. */
  readonly skippedAuditApplicationIds: readonly string[];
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
  const applications = input.state.programsState?.applications ?? [];
  const active = activeCertifications(
    input.state.extendedSystems?.certifications,
    input.definitions,
    input.clock,
  );
  let next = input.state;
  const auditedApplicationIds: string[] = [];
  const suspendedApplicationIds: string[] = [];
  const skippedAuditApplicationIds: string[] = [];
  const yearlyMarkers: string[] = [];
  for (const { application, definition } of active) {
    if (certificationRecordsComplete(application, definition, input.clock)) {
      continue;
    }
    const marker = certificationNightAuditKey(
      application.id,
      input.clock.yearIndex,
    );
    if (applications.includes(marker) || yearlyMarkers.includes(marker)) {
      continue;
    }
    yearlyMarkers.push(marker);
    auditedApplicationIds.push(application.id);
    const decision = certificationAuditDecision(
      next,
      input.seed,
      application,
      definition,
      input.clock,
    );
    yearlyMarkers.push(decision.marker);
    const drawFires = decision.fired;
    const auditedApplications = (
      next.extendedSystems?.certifications?.applications ?? []
    ).map((candidate) =>
      candidate.id === application.id
        ? {
            ...candidate,
            lastAuditYearIndex: input.clock.yearIndex,
            // A clean draw with complete records is the only genuine pass.
            lastAuditPassed: false,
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
    if (!drawFires) {
      skippedAuditApplicationIds.push(application.id);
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
  const skippedMarkers = skippedAuditApplicationIds.map(
    (id) =>
      `cert_audit_skipped:${id}:${input.clock.yearIndex}:${input.clock.day}`,
  );
  return {
    state: {
      ...next,
      programsState: {
        applications: [...applications, ...yearlyMarkers, ...skippedMarkers],
        funds: next.programsState?.funds ?? {},
      },
    },
    auditedApplicationIds,
    suspendedApplicationIds,
    skippedAuditApplicationIds,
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
          certifiedAt: clockFromCertificationOrdinal(
            certifiedOrdinal,
            input.clock,
          ),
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
  const untilClock = clockFromCertificationOrdinal(suspendUntil, clock);
  const applications = state?.applications ?? [];
  return {
    applications: applications.map((application) =>
      application.id === applicationId
        ? {
            ...application,
            status: 'suspended',
            lastAuditYearIndex: clock.yearIndex,
            lastAuditPassed: false,
            suspendedUntilDay: untilClock.day,
            suspendedUntilYearIndex: untilClock.yearIndex,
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
  /** Published basis for the acreage proration, for sale-result auditability. */
  readonly prorationBasis: string;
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
  /** Catalog value of the outlet's requires_certification flag, when known. */
  readonly outletCertification?: string;
  /** Whether the sale is at a commercial processor outlet. */
  readonly processorOutlet?: boolean;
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
      isLivestockProductCertification(definition) &&
      input.processorOutlet === false
    ) {
      return false;
    }
    if (
      definition.id === 'local_csa' &&
      !certificationOutletMatches(
        definition,
        input.outletCertification ?? input.outletRequiresCertification,
      )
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
  const livestockOnly =
    active.length > 0 &&
    active.every(({ definition }) =>
      isLivestockProductCertification(definition),
    );
  const prorationBasis = livestockOnly
    ? 'full published premium (livestock product premium is not volume-capped)'
    : saleUnits === null || saleUnits <= 0
      ? 'full published premium (no sale volume supplied)'
      : `full published premium, bounded by a cumulative ${CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE} units/acre/year eligibility ledger`;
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
      prorationBasis,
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
      ...(input.outletCertification === undefined
        ? {}
        : { outletCertification: input.outletCertification }),
      ...(input.outletRequiresCertification === true
        ? { outletRequiresCertification: true }
        : {}),
      ...(input.processorOutlet === undefined
        ? {}
        : { processorOutlet: input.processorOutlet }),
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
      ...(input.outletCertification === undefined
        ? {}
        : { outletCertification: input.outletCertification }),
      ...(input.outletRequiresCertification === true
        ? { outletRequiresCertification: true }
        : {}),
      ...(input.processorOutlet === undefined
        ? {}
        : { processorOutlet: input.processorOutlet }),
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
    const decision = certificationAuditDecision(
      next,
      input.seed,
      application,
      definition,
      input.clock,
    );
    if (decision.stamp) {
      next = withCertificationAuditMarker(next, decision.marker);
    }
    if (!decision.fired) {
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
  const basePaidPct = fraudCaught ? 0 : premiumPct;
  const withheld =
    eligiblePremiumPct > 0 &&
    basePaidPct === 0 &&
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
  // Cumulative per-application, per-crop-year eligibility. A single large sale
  // and the same volume split into many small sales now pay the same bounded
  // premium because both draw from one persisted unit ledger.
  let paidPct = basePaidPct;
  const capApplication = active.reduce((best, candidate) =>
    candidate.application.acres > best.application.acres ? candidate : best,
  );
  if (saleUnits !== null && saleUnits > 0 && basePaidPct > 0) {
    const capUnits =
      capApplication.application.acres *
      CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE;
    const used = certificationPremiumUnitsUsed(
      input.state,
      capApplication.application.id,
      input.clock.yearIndex,
    );
    const remainingUnits = Math.max(0, capUnits - used);
    const eligibleUnits = Math.min(saleUnits, remainingUnits);
    paidPct = basePaidPct * (eligibleUnits / saleUnits);
    const key = certificationPremiumUnitsKey(
      capApplication.application.id,
      input.clock.yearIndex,
    );
    next = {
      ...next,
      programsState: {
        applications: next.programsState?.applications ?? [],
        funds: {
          ...(next.programsState?.funds ?? {}),
          [key]: used + eligibleUnits,
        },
      },
    };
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
    prorationBasis,
  };
}
