/**
 * Paid professional consultations with realistic reply latency.
 *
 * A specialist has a fee, a response delay, a reliability and an optional
 * bias. The reply is a noisy, bounded suggestion generated from the brief —
 * never hidden farm truth. With no consultation seam, every read is empty.
 */
import { match } from 'ts-pattern';
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { buildCashFlowReport } from './financial-report.ts';
import { adviceSource } from './info-network.ts';
import { addInfoDays, infoNotExpired } from './info-state.ts';
import { ownerDailyHourCeiling } from './labor.ts';
import {
  accountBalanceCents,
  ledgerPeriodStatus,
  postLedgerEntry,
} from './ledger.ts';
import { LENDER_FILED_DOC_PREFIX } from './lender.ts';
import {
  assessCopperRisk,
  copperSpeciesTolerance,
  mineralStatus,
} from './livestock-nutrition.ts';
import {
  assessFeedHazard,
  evaluateRation,
  SPECIES_RATIONS,
  TMR_COMPONENTS,
} from './livestock-ration.ts';
import { adviceOwnerHoursToday, chargeAdviceHours } from './market-advice.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  counterpartyReputationMultipliers,
  getReputationScore,
  reputationBand,
  reputationServiceFeeMultiplier,
  reputationTermsMultiplier,
} from './reputation.ts';
import type { FarmState } from './state/types.ts';
import {
  measuredTaxIncomeCents,
  prepaidTaxCents,
  taxElectionState,
  taxPrepaidCents,
  validateTaxElection,
} from './tax.ts';

// @lat: [[information-programs#Information, programs, and insurance#Professional consultations]]
/** Published specialists with provisional fee/latency/accuracy bands. */
export const SPECIALISTS = {
  vet: {
    label: 'Veterinarian',
    costCents: 25_000,
    lagDays: 2,
    accuracy: 0.9,
    bias: 0.04,
    conflict: false,
  },
  agronomist: {
    label: 'Crop consultant',
    costCents: 15_000,
    lagDays: 3,
    accuracy: 0.86,
    bias: 0.12,
    conflict: true,
  },
  nutritionist: {
    label: 'Nutritionist',
    costCents: 12_000,
    lagDays: 2,
    accuracy: 0.82,
    bias: 0.1,
    conflict: true,
  },
  accountant: {
    label: 'Accountant',
    costCents: 20_000,
    lagDays: 5,
    accuracy: 0.88,
    bias: 0.02,
    conflict: false,
  },
  lawyer: {
    label: 'Lawyer',
    costCents: 30_000,
    lagDays: 6,
    accuracy: 0.84,
    bias: 0.03,
    conflict: false,
  },
  union_rep: {
    label: 'Union representative',
    costCents: 5_000,
    lagDays: 1,
    accuracy: 0.8,
    bias: 0.06,
    conflict: false,
  },
} as const;

/** One specialist id. */
export type SpecialistId = keyof typeof SPECIALISTS;

/** True when a string names a published specialist. */
export function isSpecialistId(value: string): value is SpecialistId {
  return Object.hasOwn(SPECIALISTS, value);
}

// @lat: [[tools#Agent tools#Tool contracts and perception]]
/** Bounded number of retained consultations. */
export const MAX_CONSULTATIONS = 24;
/**
 * Per-year cap on consults from one specialist (no free omniscience).
 * Purpose: leaves second-year headroom so an annual engagement can repeat.
 * Owner: consultation domain. Sync: matches assertConsultationState's grouped cap.
 */
export const MAX_CONSULTS_PER_SPECIALIST = 6;
/** Minimum free-text brief length for a useful answer. */
export const MIN_BRIEF_CHARS = 12;
/** Maximum free-text brief length retained on a consult record. */
export const MAX_BRIEF_CHARS = 4000;
/** Days a paid reply remains usable as an input to a downstream gate. */
export const STALE_ADVICE_DAYS = 90;
/** Lead time for the observation warning before a contract review expires. */
export const CONTRACT_REVIEW_EXPIRY_WARNING_DAYS = 7;
/** Bounded window in which an identical brief counts as the same request. */
export const DUPLICATE_BRIEF_WINDOW_DAYS = STALE_ADVICE_DAYS;

/**
 * State-derived verdict on a reviewed contract.
 * Purpose: the persisted outcome a gate reads instead of a caller-supplied
 * label. Owner: consultation domain. Sync: derived from confidence and
 * suggestion at reply time; never accepted from tool arguments.
 */
export const CONTRACT_REVIEW_VERDICTS = [
  'clear',
  'downgraded',
  'blocked',
] as const;
/** One contract-review verdict. */
export type ContractReviewVerdict = (typeof CONTRACT_REVIEW_VERDICTS)[number];

/** Derives a contract-review verdict from a resolved reply's persisted draw. */
export function contractReviewVerdict(
  confidence: number | undefined,
  suggestion: ConsultSuggestion | undefined,
): ContractReviewVerdict {
  if (suggestion === 'seek_second_opinion' || (confidence ?? 1) < 0.6) {
    return 'blocked';
  }
  if ((confidence ?? 1) < 0.75) return 'downgraded';
  return 'clear';
}
/**
 * Minimum state-derived finance advice quality that earns a lender document key.
 * Purpose: a low-confidence accountant reply must not satisfy the projection gate.
 * Owner: consultation domain. Sync: file_lender_package verifies deliverable quality.
 */
export const MIN_PROJECTION_QUALITY = 0.5;

/**
 * Non-authoritative prefix for an accountant tax-return preview artifact.
 * Purpose: the agent reads the accountant's figures and still files through the
 * statutory `file_tax_return` authority. Owner: consultation domain.
 */
export const ACCOUNTANT_TAX_PREVIEW_PREFIX = 'accountant_tax_preview:';

/**
 * Non-authoritative prefix for an accountant depreciation-election suggestion.
 * Purpose: the agent applies it through `set_tax_election`; it never locks the
 * statutory election. Owner: consultation domain.
 */
export const ACCOUNTANT_ELECTION_RECOMMENDATION_PREFIX =
  'accountant_election_recommendation:';

/** Closed vocabulary of advice topics a specialist can address. */
export const CONSULT_TOPICS = [
  'health',
  'nutrition',
  'crop',
  'finance',
  'contract',
  'labour',
] as const;
/** One consultation topic. */
export type ConsultTopic = (typeof CONSULT_TOPICS)[number];

/**
 * Topics each specialist is qualified to advise on. A request outside a
 * specialist's scope is rejected rather than silently answered, so a paid
 * consultation is a real decision input rather than a cosmetic receipt.
 */
export const SPECIALIST_TOPICS: Readonly<
  Record<SpecialistId, readonly ConsultTopic[]>
> = {
  vet: ['health'],
  agronomist: ['crop'],
  nutritionist: ['nutrition'],
  accountant: ['finance'],
  lawyer: ['contract'],
  union_rep: ['labour'],
};

/** Bounded suggestions a reply can carry. */
export const CONSULT_SUGGESTIONS = [
  'investigate',
  'treat',
  'change_plan',
  'seek_second_opinion',
  'no_action',
] as const;
/** One suggestion. */
export type ConsultSuggestion = (typeof CONSULT_SUGGESTIONS)[number];

/**
 * Confident replies choose from these concrete actions. A conflicted
 * specialist's published bias tilts the draw toward the treatment end, so the
 * advertised accuracy/bias model changes the advice, not just its confidence.
 */
export const CONFIDENT_CONSULT_SUGGESTIONS = [
  'treat',
  'change_plan',
  'investigate',
  'no_action',
] as const satisfies readonly ConsultSuggestion[];

/** Kind of state-derived artifact a resolved finance consult produces. */
export type ConsultDeliverableKind =
  | 'cash_flow_projection'
  | 'tax_election'
  | 'tax_return_filing';

/**
 * Bounded cash-flow projection content attached to a resolved finance reply.
 * Purpose: lets the paid accounting advice be read instead of discarded after
 * choosing the suggestion. Owner: consultation domain. Sync: derived only from
 * the ledger at reply resolution, never from caller arguments.
 */
export interface ConsultationProjection {
  readonly beginningCashCents: number;
  readonly endingCashCents: number;
  readonly cashInCents: number;
  readonly cashOutCents: number;
  readonly netCents: number;
  readonly postingCount: number;
  readonly shortfallCents: number;
}

/**
 * A state-derived artifact attached to a resolved consultation reply.
 * Purpose: gives the accountant's fee a consumable output for the lender gate.
 * Owner: consultation domain. Sync: documentKey is the verified lender_doc key.
 */
export interface ConsultationDeliverable {
  readonly kind: ConsultDeliverableKind;
  readonly basisYearIndex: number;
  readonly basisDay: number;
  readonly documentKey: string;
  readonly quality: number;
  /** Bounded projection content; present only on a cash-flow projection. */
  readonly projection?: ConsultationProjection | undefined;
}

/**
 * State-derived facts the nutrition reply was grounded in.
 * Purpose: makes the 0.82/0.10 reliability model act on the target herd's
 * persisted ration and mineral state without publishing hidden truth. Owner:
 * consultation domain. Sync: written only by advanceConsultationNight from the
 * persisted herd, never from caller arguments.
 */
export interface NutritionAdvisoryBasis {
  readonly herdId: string;
  readonly rationComplete: boolean;
  readonly missingComponents: readonly string[];
  readonly mineralDeficient: boolean;
  readonly mineralInventoryKg: number;
  readonly copperSensitive: boolean;
}

/** One paid consultation request and its eventual reply. */
export interface ConsultationRecord {
  readonly id: string;
  readonly specialistId: SpecialistId;
  readonly topic: ConsultTopic;
  readonly brief: string;
  readonly costCents: number;
  /** Optional herd the request scopes the advice to. */
  readonly herdId?: string | undefined;
  readonly requestedYearIndex: number;
  readonly requestedDay: number;
  readonly arrivalYearIndex: number;
  readonly arrivalDay: number;
  readonly briefQuality: number;
  readonly confidence?: number | undefined;
  readonly suggestion?: ConsultSuggestion | undefined;
  readonly conflictOfInterest: boolean;
  /**
   * Durable disclosure that a conflicted specialist's advice was discounted.
   * Purpose: lets a disclosed-bias reply still be executable without hiding the
   * conflict from a downstream gate. Owner: consultation domain. Sync: written
   * from `SPECIALISTS[id].conflict` at reply time, never from tool arguments.
   */
  readonly conflictNoted?: boolean | undefined;
  /**
   * Pre-rewrite confident suggestion when a conflicted specialist's
   * `treat`/`change_plan` was converted to `seek_second_opinion`.
   * Purpose: lets a cleared second opinion surface the originally drawn
   * actionable intent instead of a dead-end verification hint. Owner:
   * consultation domain. Sync: written only by advanceConsultationNight.
   */
  readonly recommendedSuggestion?: ConsultSuggestion | undefined;
  /**
   * Optional field the brief scoped the advice to.
   * Purpose: scopes the conflict-verification spray hold to the field the
   * consult discussed; an unscoped record still holds every field. Owner:
   * consultation domain. Sync: accepted only from the request tool.
   */
  readonly fieldId?: string | undefined;
  /**
   * Idempotency stamp for a consumed nutritionist ration recommendation.
   * Purpose: a resolved reply can change a herd's ration/inventory value once,
   * so repeated apply calls cannot double-charge feed. Owner: consultation
   * domain. Sync: set only by applyNutritionistAdvice alongside the herd write.
   */
  readonly adviceApplied?: boolean | undefined;
  readonly requestKey?: string | undefined;
  readonly deliverable?: ConsultationDeliverable | undefined;
  readonly taxDeliverables?: readonly ConsultationDeliverable[] | undefined;
  /** First date on which this advice is stale; absent on legacy snapshots. */
  readonly expiresYearIndex?: number | undefined;
  /** Day-of-year counterpart of `expiresYearIndex`. */
  readonly expiresDay?: number | undefined;
  /** State-derived verdict for a resolved `contract` consult. */
  readonly contractReview?: ContractReviewVerdict | undefined;
  /** Second opinion reconciled from one or two persisted paid replies. */
  readonly secondOpinion?:
    | {
        readonly sourceId: string;
        readonly confidence: number;
        readonly cleared: boolean;
        readonly sourceIds?: readonly string[];
        readonly reconciled?: boolean;
        /** First day the free second-opinion read becomes effective. */
        readonly eligibleYearIndex?: number | undefined;
        readonly eligibleDay?: number | undefined;
      }
    | undefined;
  /**
   * State-derived basis for a nutrition reply. Purpose: lets an agent see what
   * persisted herd condition shaped the confidence/suggestion, and lets the
   * invariants check the record stayed inside the bounded model. Owner:
   * consultation domain. Sync: written only by advanceConsultationNight.
   */
  readonly advisoryBasis?: NutritionAdvisoryBasis | undefined;
}

/** Optional farm-level consultation state. */
export interface ConsultationState {
  readonly requests: readonly ConsultationRecord[];
  /** Count of replies delivered after their promised arrival morning. */
  readonly lateReplies?: number | undefined;
}

/** Augmentation: consultations are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly consultations?: ConsultationState;
  }
}

/** Result of a consultation action. */
export type ConsultationResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/** Returns the consultation requests, empty when unused. */
export function consultationsFor(
  state: FarmState,
): readonly ConsultationRecord[] {
  return state.extendedSystems?.consultations?.requests ?? [];
}

/**
 * Requests booked in one farm year, the basis of the shared annual budget.
 * Purpose: the global consultation cap resets each year while records are
 * retained across years, so booking and readouts must count one window.
 * Owner: consultation domain. Sync: requestConsultation and the status readout.
 */
export function consultationsForYear(
  state: FarmState,
  yearIndex: number,
): readonly ConsultationRecord[] {
  return consultationsFor(state).filter(
    (request) => request.requestedYearIndex === yearIndex,
  );
}

/** Bounded annual consultation evidence for attempt manifests and audits. */
export interface ConsultationEvidenceSummary {
  /** Requests retained at settlement (bounded by MAX_CONSULTATIONS). */
  readonly requests: number;
  /** Replies resolved inside the run. */
  readonly resolved: number;
  /** Fees debited for the retained requests. */
  readonly feesCents: number;
  /** Retained requests per specialist. */
  readonly perSpecialist: Readonly<Record<string, number>>;
  /** Requests rejected because the shared or per-specialist cap was hit. */
  readonly capRejections: number;
  /** Replies whose resolution night fell after their promised arrival morning. */
  readonly lateReplies: number;
}

/**
 * Counts cap rejections from a session transcript.
 * Purpose: a rejected request leaves state untouched, so the annual cap
 * pressure is reconstructed from the recorded tool errors instead of mutating
 * state on a refused call. Owner: consultation domain. Sync: matches the
 * consultation tool names and the RECORD_CAP_EXCEEDED error code.
 */
export function consultationCapRejections(
  transcript: readonly {
    readonly toolCalls?: readonly string[];
    readonly errorCode?: string | null;
  }[],
): number {
  return transcript.filter(
    (entry) =>
      entry.errorCode === 'RECORD_CAP_EXCEEDED' &&
      (entry.toolCalls ?? []).some(
        (name) =>
          name === 'manage_consultation' ||
          name === 'request_consultation' ||
          name === 'consult_union_rep',
      ),
  ).length;
}

/**
 * Summarises the paid-consultation evidence recorded in one state.
 * Purpose: a completed run must be auditable for fees, resolutions, scope and
 * cap pressure without reading the whole retained record list. Owner:
 * consultation domain. Sync: derived only from persisted state; cap rejections
 * are counted from the transcript by the caller.
 */
export function consultationEvidenceSummary(
  state: FarmState,
  capRejections = 0,
): ConsultationEvidenceSummary {
  const requests = consultationsFor(state);
  const perSpecialist: Record<string, number> = {};
  let feesCents = 0;
  let resolved = 0;
  for (const request of requests) {
    perSpecialist[request.specialistId] =
      (perSpecialist[request.specialistId] ?? 0) + 1;
    feesCents += request.costCents;
    if (request.suggestion !== undefined) resolved += 1;
  }
  return {
    requests: requests.length,
    resolved,
    feesCents,
    perSpecialist,
    capRejections,
    lateReplies: state.extendedSystems?.consultations?.lateReplies ?? 0,
  };
}

/** Compact specialist roster published by observation before any booking. */
export interface ConsultationSpecialistSummary {
  readonly id: SpecialistId;
  readonly label: string;
  readonly costCents: number;
  readonly lagDays: number;
  readonly topics: readonly ConsultTopic[];
}

/** Lists every published specialist with its fee, lag and topic scope. */
function consultationSpecialists(): readonly ConsultationSpecialistSummary[] {
  return (Object.keys(SPECIALISTS) as SpecialistId[]).map((id) => {
    const specialist = SPECIALISTS[id];
    return {
      id,
      label: specialist.label,
      costCents: specialist.costCents,
      lagDays: specialist.lagDays,
      topics: SPECIALIST_TOPICS[id],
    };
  });
}

/**
 * Compact consultation block for the observation view.
 * Purpose: surfaces the specialist roster, fees, lags, topic scopes and budget
 * counters before the agent books its first request, without paying for the
 * full status payload. Owner: consultation domain. Sync: mirrors the status
 * action and the request caps.
 */
export interface ConsultationObservation {
  readonly specialists: readonly ConsultationSpecialistSummary[];
  readonly requestsUsed: number;
  readonly requestsMax: number;
  readonly perSpecialistUsed: Readonly<Record<string, number>>;
  readonly maxPerSpecialist: number;
  readonly enablingTool: 'manage_consultation';
}

/** Builds the compact observation block for the current year's budget. */
export function consultationObservation(
  state: FarmState,
): ConsultationObservation {
  const yearRequests = consultationsForYear(state, state.clock.yearIndex);
  const perSpecialistUsed: Record<string, number> = {};
  for (const request of yearRequests) {
    perSpecialistUsed[request.specialistId] =
      (perSpecialistUsed[request.specialistId] ?? 0) + 1;
  }
  return {
    specialists: consultationSpecialists(),
    requestsUsed: yearRequests.length,
    requestsMax: MAX_CONSULTATIONS,
    perSpecialistUsed,
    maxPerSpecialist: MAX_CONSULTS_PER_SPECIALIST,
    enablingTool: 'manage_consultation',
  };
}

/** Replaces the consultation seam while keeping all other extended seams. */
function withConsultations(
  state: FarmState,
  requests: readonly ConsultationRecord[],
  counters: {
    readonly lateReplies?: number | undefined;
  } = {},
): FarmState {
  const prior = state.extendedSystems?.consultations;
  const lateReplies = counters.lateReplies ?? prior?.lateReplies;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      consultations: {
        requests,
        ...(lateReplies === undefined ? {} : { lateReplies }),
      },
    },
  };
}

/**
 * Frees retention slots by retiring the least useful resolved requests: never an
 * unresolved one, preferring stale and consumed advice, keeping second-opinion
 * targets and delivered artifacts last.
 */
function pruneResolvedForRetention(
  requests: readonly ConsultationRecord[],
  clock: SimClock,
): readonly ConsultationRecord[] {
  const overflow = requests.length - MAX_CONSULTATIONS + 1;
  if (overflow <= 0) return requests;
  // The latest union-rep labour reply drives the payroll gate; retiring it
  // would silently clear a stale `ADVICE_EXPIRED` hold (stage 13 observation).
  const latestUnionId = requests
    .filter(
      (record) =>
        record.specialistId === 'union_rep' &&
        record.topic === 'labour' &&
        record.suggestion !== undefined,
    )
    .sort(
      (left, right) =>
        right.arrivalYearIndex * 365 +
        right.arrivalDay -
        (left.arrivalYearIndex * 365 + left.arrivalDay),
    )[0]?.id;
  const priority = (record: ConsultationRecord): number => {
    let score = consultationIsFresh(record, clock) ? 2 : 0;
    if (
      record.deliverable !== undefined ||
      (record.taxDeliverables?.length ?? 0) > 0
    ) {
      score += 1;
    }
    if (
      record.suggestion === 'seek_second_opinion' &&
      record.secondOpinion === undefined
    ) {
      score += 2;
    }
    if (record.id === latestUnionId) {
      score += 3;
    }
    return score;
  };
  const candidates = requests
    .filter((record) => record.suggestion !== undefined)
    .sort((left, right) => {
      const byPriority = priority(left) - priority(right);
      if (byPriority !== 0) return byPriority;
      const leftDay = left.requestedYearIndex * 365 + left.requestedDay;
      const rightDay = right.requestedYearIndex * 365 + right.requestedDay;
      if (leftDay !== rightDay) return leftDay - rightDay;
      return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
    });
  if (candidates.length < overflow) return requests;
  const retired = new Set(
    candidates.slice(0, overflow).map((record) => record.id),
  );
  return requests.filter((record) => !retired.has(record.id));
}

/** Maximum advice owner-hours a farm can spend in one day. */
const MAX_ADVICE_OWNER_HOURS_PER_DAY = ownerDailyHourCeiling();

/**
 * Contract terms a useful lawyer brief names. Purpose: grade what the brief
 * actually asks about instead of raw length alone (LAW-16). Owner: consultation
 * domain. Sync: only consulted for `topic === 'contract'`.
 */
const CONTRACT_BRIEF_SIGNALS: readonly RegExp[] = [
  /\bcontracts?\b/u,
  /\bclauses?\b/u,
  /\bterms?\b/u,
  /\bpayments?\b/u,
  /\bdelivery\b/u,
  /\bdeadlines?\b/u,
  /\bdates?\b/u,
  /\blien\b/u,
  /\bliabilit(?:y|ies)\b/u,
  /\bindemnit(?:y|ies)\b/u,
  /\bpenalt(?:y|ies)\b/u,
  /\bwarrant(?:y|ies)\b/u,
  /\bbreach\b/u,
  /\bobligations?\b/u,
  /\bsupply\b/u,
  /\bbuyers?\b/u,
  /\bprices?\b/u,
  /\bsettlement\b/u,
  /\bdisputes?\b/u,
  /\bnotices?\b/u,
  /\brenewal\b/u,
  /\baudits?\b/u,
  /\breview\b/u,
  /\bdocuments?\b/u,
];

/**
 * Grades a retained consultation brief. Purpose: a contract brief earns
 * quality from naming the clauses that matter, while a long irrelevant brief
 * cannot reach the same quality by length alone. Owner: consultation domain.
 * Sync: stays inside the invariant 0.5..1.0 band.
 */
export function briefQualityFor(topic: string, brief: string): number {
  if (topic !== 'contract') {
    return Math.min(1, Math.max(0.5, 0.6 + brief.length / 200));
  }
  const lengthComponent = Math.min(0.72, 0.52 + brief.length / 500);
  const signals = CONTRACT_BRIEF_SIGNALS.filter((pattern) =>
    pattern.test(brief),
  ).length;
  const signalComponent = Math.min(0.28, signals * 0.04);
  return Math.min(1, Math.max(0.5, lengthComponent + signalComponent));
}

/**
 * Specialists whose cash fee falls with their own counterparty standing.
 * Purpose: one map keeps the booking ledger, the status readout and the fee
 * computation on the same keys. Owner: consultation domain. Sync: every mapped
 * specialist must also write a reputation record on booking/settlement.
 */
const SPECIALIST_COUNTERPARTY: Readonly<Partial<Record<SpecialistId, string>>> =
  {
    vet: COUNTERPARTY.vet,
    agronomist: COUNTERPARTY.agronomist,
    nutritionist: COUNTERPARTY.nutritionist,
  };

/**
 * Effective fee a specialist charges at the current counterparty standing.
 * Purpose: standing-priced specialists (vet, agronomist/crop consultant,
 * nutritionist) scale their published fee by 0.95..1.05, so both the booking
 * ledger and the status readout must derive the same number. Owner:
 * consultation domain.
 */
export function consultationFeeCents(
  state: FarmState,
  specialistId: SpecialistId,
): number {
  const specialist = SPECIALISTS[specialistId];
  const counterparty = SPECIALIST_COUNTERPARTY[specialistId];
  const feeMultiplier =
    counterparty === undefined
      ? 1
      : reputationServiceFeeMultiplier(getReputationScore(state, counterparty));
  return Math.max(1, Math.round(specialist.costCents * feeMultiplier));
}

/**
 * True when the ledger would reject a posting for the current crop year.
 * Purpose: lets consultation handlers return a recoverable domain rejection
 * instead of letting `postLedgerEntry` throw at the tool boundary (URN-06).
 * Owner: consultation domain. Sync: mirrors `postLedgerEntry`'s year and
 * legacy tick watermark checks so the read can never disagree with the write.
 */
function ledgerRejectsPosting(state: FarmState, clock: SimClock): boolean {
  const status = ledgerPeriodStatus(state.ledger, clock.yearIndex);
  if (status.closed) return true;
  return (
    state.ledger.closed === true &&
    (state.ledger.closedAtTick === undefined ||
      clock.ticks <= state.ledger.closedAtTick)
  );
}

/** Domain rejection for a consultation action attempted in a sealed year. */
function periodClosedResult(
  state: FarmState,
  clock: SimClock,
): ConsultationResult | null {
  if (!ledgerRejectsPosting(state, clock)) return null;
  return {
    ok: false,
    state,
    code: 'PRECONDITION_FAILED',
    data: {
      reason: 'ledger period closed for this crop year',
      yearIndex: clock.yearIndex,
      enablingTool: 'get_balance_sheet',
    },
  };
}

/** Books a paid consult; the reply arrives after the specialist's lag. */
export function requestConsultation(
  state: FarmState,
  specialistId: string,
  topic: string,
  brief: string,
  clock: SimClock,
  requestKey?: string,
  fieldId?: string,
  herdId?: string,
): ConsultationResult {
  if (!isSpecialistId(specialistId)) {
    return {
      ok: false,
      state,
      code: 'UNKNOWN_SPECIALIST',
      data: { specialistId },
    };
  }
  if (!(CONSULT_TOPICS as readonly string[]).includes(topic)) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (!(SPECIALIST_TOPICS[specialistId] as readonly string[]).includes(topic)) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'topic',
        reason: 'topic outside specialist scope',
        specialistId,
        topic,
      },
    };
  }
  if (
    (topic === 'health' || topic === 'nutrition') &&
    state.livestock.length === 0
  ) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'topic',
        reason: `${topic} consult requires livestock`,
        specialistId,
        topic,
      },
    };
  }
  const trimmed = brief.trim();
  if (trimmed.length < MIN_BRIEF_CHARS) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const scopedHerdId = herdId?.trim();
  if (
    scopedHerdId !== undefined &&
    scopedHerdId.length > 0 &&
    !state.livestock.some((herd) => herd.id === scopedHerdId)
  ) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'herdId',
        reason: 'unknown herd',
        herdId: scopedHerdId,
        availableHerdIds: state.livestock.map((herd) => herd.id),
        specialistId,
      },
    };
  }
  // A single-herd farm has an unambiguous target: persist it so the reply and
  // the apply step cannot silently drift to another herd later.
  const targetHerdId =
    scopedHerdId !== undefined && scopedHerdId.length > 0
      ? scopedHerdId
      : (topic === 'health' || topic === 'nutrition') &&
          state.livestock.length === 1
        ? state.livestock[0]?.id
        : undefined;
  if (trimmed.length > MAX_BRIEF_CHARS) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'brief',
        reason: `brief exceeds the ${MAX_BRIEF_CHARS}-character limit`,
        length: trimmed.length,
        maxLength: MAX_BRIEF_CHARS,
        specialistId,
      },
    };
  }
  const storedBrief = trimmed;
  const requests = consultationsFor(state);
  if (
    requestKey !== undefined &&
    requests.some((item) => item.requestKey === requestKey)
  ) {
    return {
      ok: false,
      state,
      code: 'DUPLICATE_CONSULT',
      data: { requestKey, specialistId },
    };
  }
  const requestedAbsolute = clock.yearIndex * 365 + clock.day;
  const duplicate = requests.find((item) => {
    if (
      item.specialistId !== specialistId ||
      item.topic !== topic ||
      item.brief !== storedBrief ||
      item.herdId !== targetHerdId
    ) {
      return false;
    }
    const delta =
      requestedAbsolute - (item.requestedYearIndex * 365 + item.requestedDay);
    if (!(delta >= 0 && delta <= DUPLICATE_BRIEF_WINDOW_DAYS)) {
      return false;
    }
    // A low-quality reply, an applied advice, a conflict-resolved reply or an
    // expired reply is a recoverable dead end: allow the agent to re-ask the
    // same brief rather than locking it out for the full duplicate window.
    const lowQuality =
      item.deliverable !== undefined &&
      item.deliverable.quality < MIN_PROJECTION_QUALITY;
    const resolved =
      item.adviceApplied === true || item.secondOpinion?.cleared === true;
    const expired = !consultationIsFresh(item, clock);
    return !(
      lowQuality ||
      resolved ||
      expired ||
      item.suggestion === 'seek_second_opinion'
    );
  });
  if (duplicate !== undefined) {
    const retryAbsolute =
      duplicate.requestedYearIndex * 365 +
      duplicate.requestedDay +
      DUPLICATE_BRIEF_WINDOW_DAYS +
      1;
    return {
      ok: false,
      state,
      code: 'DUPLICATE_CONSULT',
      data: {
        id: duplicate.id,
        existingId: duplicate.id,
        specialistId,
        topic,
        windowDays: DUPLICATE_BRIEF_WINDOW_DAYS,
        retryYearIndex: Math.floor((retryAbsolute - 1) / 365),
        retryDay: ((retryAbsolute - 1) % 365) + 1,
        reason:
          'an identical brief is already on record within the duplicate window',
      },
    };
  }
  // The shared cap is an annual budget: records retained from earlier years
  // must not consume this year's allowance.
  const capRejected = (
    cap: 'year' | 'specialist' | 'retained',
    used: number,
    max: number,
  ): ConsultationResult => ({
    ok: false,
    state,
    code: 'RECORD_CAP_EXCEEDED',
    data: { cap, specialistId, used, max },
  });
  const yearRequests = requests.filter(
    (item) => item.requestedYearIndex === clock.yearIndex,
  );
  if (yearRequests.length >= MAX_CONSULTATIONS) {
    return capRejected('year', yearRequests.length, MAX_CONSULTATIONS);
  }
  const specialistYearRequests = yearRequests.filter(
    (item) => item.specialistId === specialistId,
  ).length;
  if (specialistYearRequests >= MAX_CONSULTS_PER_SPECIALIST) {
    return capRejected(
      'specialist',
      specialistYearRequests,
      MAX_CONSULTS_PER_SPECIALIST,
    );
  }
  const specialist = SPECIALISTS[specialistId];
  // Persisted specialist standing, never a caller argument, prices the booking.
  // Neutral (50) standing is exactly 1.0 for both the vet and the nutritionist.
  const feeCents = consultationFeeCents(state, specialistId);
  if (state.finance.cashCents < feeCents) {
    return {
      ok: false,
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: feeCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const arrival = addInfoDays(
    { yearIndex: clock.yearIndex, day: clock.day },
    specialist.lagDays,
  );
  if (arrival.yearIndex > clock.yearIndex) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'arrivalYearIndex',
        reason: 'reply would fall outside the 365-day run horizon',
        arrivalYearIndex: arrival.yearIndex,
        arrivalDay: arrival.day,
      },
    };
  }
  // Brief quality rewards detail with a bounded discount: skill is
  // accuracy * briefQuality, so a longer brief never exceeds published accuracy.
  // Grade only the retained text so a 5,000-character brief cannot buy quality
  // the stored record does not keep (NUT-L7). A contract brief also earns
  // quality for naming the terms a lawyer actually reviews (LAW-16).
  const briefQuality = briefQualityFor(topic, storedBrief);
  const expiry = addInfoDays(arrival, STALE_ADVICE_DAYS);
  const retained = pruneResolvedForRetention(requests, clock);
  if (retained.length >= MAX_CONSULTATIONS) {
    return capRejected('retained', retained.length, MAX_CONSULTATIONS);
  }
  const idPrefix = `CONSULT-${clock.yearIndex}-${clock.day}-`;
  const usedIds = new Set(retained.map((item) => item.id));
  let idSuffix = retained.length;
  while (usedIds.has(`${idPrefix}${idSuffix}`)) idSuffix += 1;
  const scopedFieldId = fieldId?.trim();
  const record: ConsultationRecord = {
    id: `${idPrefix}${idSuffix}`,
    specialistId,
    topic: topic as ConsultTopic,
    brief: storedBrief,
    costCents: feeCents,
    requestedYearIndex: clock.yearIndex,
    requestedDay: clock.day,
    arrivalYearIndex: arrival.yearIndex,
    arrivalDay: arrival.day,
    briefQuality,
    conflictOfInterest: specialist.conflict,
    ...(scopedFieldId === undefined || scopedFieldId.length === 0
      ? {}
      : { fieldId: scopedFieldId }),
    ...(targetHerdId === undefined ? {} : { herdId: targetHerdId }),
    ...(requestKey === undefined ? {} : { requestKey }),
    expiresYearIndex: expiry.yearIndex,
    expiresDay: expiry.day,
  };
  const closedResult = periodClosedResult(state, clock);
  if (closedResult !== null) return closedResult;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Consultation: ${specialist.label}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: feeCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: feeCents,
      },
    ],
  );
  let booked: FarmState = {
    ...withConsultations(state, [...retained, record]),
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  if (specialistId === 'vet') {
    booked = adjustReputation(
      booked,
      COUNTERPARTY.vet,
      1,
      'consultation booked',
      clock,
    );
  }
  if (specialistId === 'agronomist') {
    booked = adjustReputation(
      adjustReputation(
        booked,
        COUNTERPARTY.agronomist,
        1,
        'consultation booked',
        clock,
      ),
      COUNTERPARTY.cropConsultant,
      1,
      'consultation booked',
      clock,
    );
  }
  if (specialistId === 'nutritionist') {
    booked = adjustReputation(
      booked,
      COUNTERPARTY.nutritionist,
      1,
      'consultation booked',
      clock,
    );
  }
  return {
    ok: true,
    state: booked,
    data: { id: record.id, costCents: feeCents },
  };
}

/**
 * Resolves due replies on the `consult.reliability` stream: confidence and
 * second-opinion choice are advisory, never checked against hidden herd truth,
 * and a paid reply cannot publish ground truth. Vet standing scales confidence.
 */
export function advanceConsultationNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const requests = consultationsFor(state);
  if (requests.length === 0) return state;
  // The Night system runs with the day that is ending, so a night resolves for
  // the morning that follows: day + 1. A reply promised for `arrivalDay` is
  // therefore readable on day `arrivalDay` morning, after `lagDays` nights.
  const deliveryDay = clock.yearIndex * 365 + clock.day + 1;
  const vetTerms = reputationTermsMultiplier(
    getReputationScore(state, COUNTERPARTY.vet),
  );
  let changed = false;
  let late = state.extendedSystems?.consultations?.lateReplies ?? 0;
  const resolved = requests.map((request) => {
    if (
      request.suggestion !== undefined ||
      deliveryDay < request.arrivalYearIndex * 365 + request.arrivalDay
    ) {
      return request;
    }
    if (deliveryDay > request.arrivalYearIndex * 365 + request.arrivalDay) {
      late += 1;
    }
    changed = true;
    const specialist = SPECIALISTS[request.specialistId];
    const draw = uniform(
      seed,
      'consult.reliability',
      clock.day,
      `reply:${request.id}`,
      0,
    );
    const skill = specialist.accuracy * request.briefQuality;
    const terms = request.specialistId === 'vet' ? vetTerms : 1;
    // Published bias is a penalty only for conflicted specialists: a
    // no-conflict professional's realised confidence matches its published
    // accuracy instead of being silently discounted (LAW-15).
    const biasPenalty = specialist.conflict ? specialist.bias : 0;
    let confidence = Math.max(
      0.3,
      Math.min(
        1,
        Math.round((skill - biasPenalty + (draw - 0.5) * 0.2) * terms * 1000) /
          1000,
      ),
    );
    // Ground the nutrition reply in the persisted herd it can actually change.
    // A measured ration or mineral shortfall shifts realised confidence inside
    // the published model band and prefers a plan change, without publishing
    // hidden truth.
    let advisoryBasis: NutritionAdvisoryBasis | undefined;
    const scopedHerd =
      request.herdId === undefined
        ? state.livestock.length === 1
          ? state.livestock[0]
          : undefined
        : state.livestock.find((herd) => herd.id === request.herdId);
    if (request.topic === 'nutrition' && scopedHerd !== undefined) {
      const components = scopedHerd.feedLot?.components ?? [];
      const completeness = evaluateRation(
        scopedHerd.speciesId,
        components,
        scopedHerd.daysSinceBirth,
        scopedHerd.speciesId === 'dairy_cow' ? components : undefined,
      );
      const minerals = mineralStatus(scopedHerd, clock);
      advisoryBasis = {
        herdId: scopedHerd.id,
        rationComplete: completeness.complete,
        missingComponents: completeness.missing,
        mineralDeficient: minerals.deficient,
        mineralInventoryKg: Math.round(minerals.inventoryKg * 1000) / 1000,
        copperSensitive: copperSpeciesTolerance(scopedHerd.speciesId).sensitive,
      };
      const stateBoost =
        (completeness.complete ? 0 : 0.02) + (minerals.deficient ? 0.01 : 0);
      if (stateBoost > 0) {
        confidence = Math.min(
          0.82,
          Math.round((confidence + stateBoost) * 1000) / 1000,
        );
      }
    }
    // Low confidence recommends verification. Published bias shifts the draw
    // of a confident reply toward treatment/plan actions; conflict is disclosed
    // on the record rather than vetoing every answer from a conflicted source.
    const biasShift = specialist.conflict ? specialist.bias : 0;
    const actionDraw = Math.min(0.999, Math.max(0, draw - biasShift));
    const index = Math.floor(actionDraw * CONFIDENT_CONSULT_SUGGESTIONS.length);
    let suggestion: ConsultSuggestion =
      confidence < 0.6
        ? 'seek_second_opinion'
        : (CONFIDENT_CONSULT_SUGGESTIONS[index] ?? 'investigate');
    if (
      advisoryBasis !== undefined &&
      confidence >= 0.6 &&
      (!advisoryBasis.rationComplete || advisoryBasis.mineralDeficient)
    ) {
      suggestion = 'change_plan';
    }
    let deliverable: ConsultationDeliverable | undefined;
    let taxDeliverables: readonly ConsultationDeliverable[] | undefined;
    if (request.specialistId === 'accountant' && request.topic === 'finance') {
      const election = taxElectionState(state);
      const cashFlow = buildCashFlowReport(state.ledger);
      const grounding = Math.min(
        1,
        0.6 +
          (election.eligibleSpendCents > 0 ? 0.15 : 0) +
          (cashFlow.postingCount > 0 ? 0.15 : 0) +
          (state.inventory.length > 0 ? 0.1 : 0),
      );
      const quality = Math.round(confidence * grounding * 1000) / 1000;
      const endingCashCents = accountBalanceCents(state.ledger, 'cash');
      const beginningCashCents = endingCashCents - cashFlow.netCents;
      deliverable = {
        kind: 'cash_flow_projection',
        basisYearIndex: state.clock.yearIndex,
        basisDay: state.clock.day,
        documentKey: `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:${request.id}`,
        quality,
        projection: {
          beginningCashCents,
          endingCashCents,
          cashInCents: cashFlow.cashInCents,
          cashOutCents: cashFlow.cashOutCents,
          netCents: cashFlow.netCents,
          postingCount: cashFlow.postingCount,
          shortfallCents: Math.max(0, -endingCashCents),
        },
      };
      if (quality >= MIN_PROJECTION_QUALITY) {
        const yearIndex = state.clock.yearIndex;
        const incomeCents = measuredTaxIncomeCents(state);
        const deductionsCents =
          election.prepaidInputCapCents +
          election.depreciationCents +
          election.expensingDeductionCents;
        const prepaidApplied = prepaidTaxCents(
          incomeCents,
          taxPrepaidCents(state),
        );
        const previews: ConsultationDeliverable[] = [];
        // An election recommendation is only meaningful when recorded first-year
        // basis exists and the asset class passes the calibrated validator.
        if (
          election.eligibleSpendCents > 0 &&
          validateTaxElection(state, { assetClass: election.assetClass }).ok
        ) {
          previews.push({
            kind: 'tax_election',
            basisYearIndex: yearIndex,
            basisDay: state.clock.day,
            documentKey: `${ACCOUNTANT_ELECTION_RECOMMENDATION_PREFIX}${yearIndex}:${election.assetClass}`,
            quality,
          });
        }
        previews.push({
          kind: 'tax_return_filing',
          basisYearIndex: yearIndex,
          basisDay: state.clock.day,
          documentKey: `${ACCOUNTANT_TAX_PREVIEW_PREFIX}${yearIndex}:${incomeCents}:${deductionsCents}:${prepaidApplied}`,
          quality,
        });
        taxDeliverables = previews;
      }
      suggestion =
        quality < 0.6
          ? 'seek_second_opinion'
          : cashFlow.netCents >= 0
            ? 'no_action'
            : 'change_plan';
    }
    // A declared conflict of interest discounts a confident product/plan
    // recommendation for every advice domain that can emit one, not only crop
    // (NUT-H3). The conflict is still disclosed on the record via
    // `conflictNoted`; the recovery path is the registered second-opinion tool.
    let recommendedSuggestion: ConsultSuggestion | undefined;
    if (
      specialist.conflict &&
      (request.topic === 'crop' || request.topic === 'nutrition') &&
      (suggestion === 'treat' || suggestion === 'change_plan')
    ) {
      recommendedSuggestion = suggestion;
      suggestion = 'seek_second_opinion';
    }
    return {
      ...request,
      confidence,
      suggestion,
      ...(recommendedSuggestion === undefined ? {} : { recommendedSuggestion }),
      ...(advisoryBasis === undefined ? {} : { advisoryBasis }),
      ...(specialist.conflict ? { conflictNoted: true } : {}),
      ...(deliverable === undefined ? {} : { deliverable }),
      ...(taxDeliverables === undefined ? {} : { taxDeliverables }),
      ...(request.topic === 'contract'
        ? { contractReview: contractReviewVerdict(confidence, suggestion) }
        : {}),
    };
  });
  if (!changed) return state;
  const due = resolved.filter(
    (request) =>
      request.suggestion !== undefined &&
      requests.find((old) => old.id === request.id)?.suggestion === undefined,
  );
  const existingApplications = state.programsState?.applications ?? [];
  const projectionKeys = due
    .filter(
      (request) =>
        request.deliverable !== undefined &&
        request.deliverable.quality >= MIN_PROJECTION_QUALITY,
    )
    .map((request) => request.deliverable?.documentKey)
    .filter((key): key is string => key !== undefined);
  const addedProjectionKeys = projectionKeys.filter(
    (key) => !existingApplications.includes(key),
  );
  // Tax previews and election recommendations stay on the consultation record
  // only: they are non-authoritative and must never satisfy the statutory
  // `tax_filed:`/`tax_election:` application markers.
  const addedDocumentKeys = addedProjectionKeys;
  let settled: FarmState = {
    ...withConsultations(state, resolved, {
      lateReplies: late > 0 ? late : undefined,
    }),
    ...(addedDocumentKeys.length > 0
      ? {
          programsState: {
            applications: [...existingApplications, ...addedDocumentKeys],
            funds: state.programsState?.funds ?? {},
          },
        }
      : {}),
    notices: [
      ...state.notices,
      ...due.map((request) => ({
        id: `NOTICE-CONSULT-${request.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'CONSULT_REPLY_READY',
        message: `${request.specialistId} replied to ${request.id}`,
      })),
    ],
  };
  const deltas = new Map<string, number>();
  const addDelta = (counterparty: string, delta: number): void => {
    deltas.set(counterparty, (deltas.get(counterparty) ?? 0) + delta);
  };
  for (const request of due) {
    const delta = request.suggestion === 'seek_second_opinion' ? -1 : 1;
    if (request.specialistId === 'vet') {
      addDelta(COUNTERPARTY.vet, delta);
    }
    if (request.specialistId === 'agronomist') {
      addDelta(COUNTERPARTY.agronomist, delta);
      addDelta(COUNTERPARTY.cropConsultant, delta);
    }
    if (request.specialistId === 'nutritionist') {
      addDelta(COUNTERPARTY.nutritionist, delta);
    }
  }
  for (const [counterparty, delta] of deltas) {
    settled = adjustReputation(
      settled,
      counterparty,
      delta,
      'consultation settled',
      clock,
    );
  }
  return settled;
}

/**
 * Result of consuming a resolved nutritionist ration recommendation.
 * Purpose: carries the state-derived ration decision to callers and regression
 * tests. Owner: consultation domain. Sync: feed value comes only from backed
 * inventory lots and the herd write is guarded by `adviceApplied`.
 */
export type AdviceApplicationResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly consultationId: string;
        readonly herdId: string;
        readonly suggestion: ConsultSuggestion;
        readonly confidence: number;
        readonly rationId: string | null;
        readonly components: readonly string[];
        readonly feedValueCents: number;
        readonly copperChecked: boolean;
        readonly enablingTool?: string;
      };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/** Feed SKUs a nutritionist ration may legitimately draw from inventory. */
const RATION_FEED_PRODUCT_IDS: ReadonlySet<string> = new Set([
  'cattle-grain',
  'layer-ration',
  'soy-meal',
  'mineral-mix',
  'sheep-mineral',
  'tmr-ration',
  'hay',
  'silage',
  'fodder-roots',
  'broiler-starter',
  'broiler-grower',
  'broiler-finisher',
]);

// @lat: [[scheduler#Work scheduling#Contractor service contracts]]
/**
 * Applies one resolved nutritionist reply to a real herd ration: components, ration
 * id and feed cost come from the persisted reply and backed lots, never tool
 * arguments, and copper is gated before any write.
 */
export function applyNutritionistAdvice(
  state: FarmState,
  consultationId: string,
  options: {
    readonly herdId?: string;
    readonly mineralProductId?: string;
  } = {},
): AdviceApplicationResult {
  const requests = consultationsFor(state);
  const record = requests.find((item) => item.id === consultationId);
  if (record === undefined) {
    return {
      ok: false,
      state,
      code: 'NOT_FOUND',
      data: { id: consultationId },
    };
  }
  if (
    record.specialistId !== 'nutritionist' ||
    record.topic !== 'nutrition' ||
    record.suggestion === undefined
  ) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        id: consultationId,
        reason: 'no resolved nutritionist nutrition reply',
      },
    };
  }
  if (record.adviceApplied === true) {
    return {
      ok: false,
      state,
      code: 'PRECONDITION_FAILED',
      data: { id: consultationId },
    };
  }
  if (!consultationIsFresh(record, state.clock)) {
    return {
      ok: false,
      state,
      code: 'ADVICE_EXPIRED',
      data: {
        id: consultationId,
        enablingTool: 'manage_consultation action=request',
      },
    };
  }
  const confidence = record.confidence ?? 0;
  const takeKg = Math.max(1, Math.min(8, Math.round(confidence * 8)));
  const effectiveSuggestion = effectiveConsultSuggestion(record, state.clock);
  // A conflict-held actionable reply still knows its intended action: it is
  // gated behind the second opinion, not treated as a no-op (NUTR-01/NUTR-07).
  const intendedSuggestion =
    record.suggestion === 'seek_second_opinion' &&
    record.recommendedSuggestion !== undefined
      ? record.recommendedSuggestion
      : effectiveSuggestion;
  const planChange =
    confidence >= 0.6 &&
    (intendedSuggestion === 'change_plan' || intendedSuggestion === 'treat');
  const explicitHerdId =
    options.herdId !== undefined && options.herdId.trim().length > 0
      ? options.herdId.trim()
      : record.herdId;
  const candidateHerd =
    explicitHerdId !== undefined
      ? state.livestock.find((candidate) => candidate.id === explicitHerdId)
      : state.livestock.length === 1
        ? state.livestock[0]
        : undefined;
  // A non-actionable reply is a no-op regardless of inventory, hazard or
  // conflict state: return the next enabling tool instead of a misleading
  // rejection (NUTR-07).
  if (!planChange) {
    return {
      ok: true,
      state,
      data: {
        consultationId,
        herdId: candidateHerd?.id ?? '',
        suggestion: effectiveSuggestion ?? record.suggestion,
        confidence,
        rationId: null,
        components: [],
        feedValueCents: 0,
        copperChecked: false,
        enablingTool: consultEnablingTool(record, state.clock),
      },
    };
  }
  if (
    record.conflictOfInterest === true &&
    !secondOpinionClearedAt(record, state.clock)
  ) {
    return {
      ok: false,
      state,
      code: 'SECOND_OPINION_REQUIRED',
      data: {
        id: consultationId,
        enablingTool:
          record.secondOpinion?.cleared === true
            ? 'advance_one_day'
            : 'manage_consultation action=resolve_second_opinion',
      },
    };
  }
  const herd = candidateHerd;
  if (herd === undefined) {
    if (explicitHerdId !== undefined) {
      return {
        ok: false,
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'herdId',
          reason: 'unknown herd',
          herdId: explicitHerdId,
          availableHerdIds: state.livestock.map((entry) => entry.id),
          enablingTool: 'manage_consultation action=status',
        },
      };
    }
    if (state.livestock.length === 0) {
      return {
        ok: false,
        state,
        code: 'VALIDATION_ERROR',
        data: {
          reason: 'no herd to receive the ration',
          enablingTool: 'manage_consultation action=status',
        },
      };
    }
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'herdId',
        reason:
          'multiple herds: pass herdId to choose the target herd for the advice',
        availableHerdIds: state.livestock.map((entry) => entry.id),
        enablingTool: 'manage_consultation action=status',
      },
    };
  }
  const feedLots = state.inventory.filter(
    (lot) =>
      lot.unit === 'kg' &&
      lot.quantity > 0 &&
      RATION_FEED_PRODUCT_IDS.has(lot.productId),
  );
  if (feedLots.length === 0) {
    return {
      ok: false,
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { reason: 'no backed feed lot for the ration' },
    };
  }
  const requestedMineralId =
    options.mineralProductId !== undefined &&
    options.mineralProductId.trim().length > 0
      ? options.mineralProductId.trim()
      : undefined;
  let requestedMineralLot: (typeof feedLots)[number] | undefined;
  if (requestedMineralId !== undefined) {
    if (
      !RATION_FEED_PRODUCT_IDS.has(requestedMineralId) ||
      !(
        requestedMineralId === 'mineral-mix' ||
        requestedMineralId === 'sheep-mineral'
      )
    ) {
      return {
        ok: false,
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'mineralProductId',
          reason: 'unsupported mineral product',
          mineralProductId: requestedMineralId,
        },
      };
    }
    requestedMineralLot = feedLots.find(
      (lot) => lot.productId === requestedMineralId,
    );
    if (requestedMineralLot === undefined) {
      return {
        ok: false,
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: {
          reason: 'requested mineral product is not in stock',
          mineralProductId: requestedMineralId,
        },
      };
    }
  }
  // Build the component set from the species' published ration card, not from
  // an arbitrary two-lot slice. A dairy ration drawn from fewer than the four
  // TMR components (or a bare `tmr-ration` label) could never be complete, so
  // the paid advice always degraded the herd it claimed to improve (NUT-H2).
  const rationSpec = SPECIES_RATIONS[herd.speciesId];
  const requiredComponents: readonly string[] =
    herd.speciesId === 'dairy_cow'
      ? TMR_COMPONENTS
      : (rationSpec?.required ?? []);
  const forbidden = rationSpec?.forbidden ?? [];
  const onRationCard = new Set<string>([
    ...requiredComponents,
    ...(rationSpec?.required ?? []),
    ...(rationSpec?.substitutes ?? []),
  ]);
  const isMineralProduct = (productId: string): boolean =>
    productId === 'mineral-mix' || productId === 'sheep-mineral';
  const selectedLots: (typeof feedLots)[number][] = [];
  for (const component of requiredComponents) {
    // An explicitly requested mineral product replaces the card mineral for
    // the copper gate below, including a forbidden product (NUTR-04).
    if (requestedMineralLot !== undefined && isMineralProduct(component)) {
      continue;
    }
    const lot = feedLots.find(
      (candidate) =>
        candidate.productId === component &&
        !selectedLots.some((chosen) => chosen.id === candidate.id),
    );
    if (lot !== undefined) selectedLots.push(lot);
  }
  if (requestedMineralLot !== undefined) {
    if (!selectedLots.some((chosen) => chosen.id === requestedMineralLot?.id)) {
      selectedLots.push(requestedMineralLot);
    }
  }
  // Bounded on-card top-up lots for species whose card has a single line or
  // whose complete card is satisfied; never a cross-species or forbidden SKU
  // unless the caller named that mineral product explicitly for the copper gate.
  const lotCap = Math.max(4, requiredComponents.length + 2);
  for (const lot of feedLots) {
    if (selectedLots.length >= lotCap) break;
    if (selectedLots.some((chosen) => chosen.id === lot.id)) continue;
    if (!onRationCard.has(lot.productId)) continue;
    if (forbidden.some((component) => component === lot.productId)) continue;
    selectedLots.push(lot);
  }
  // Copper safety is checked before completeness/hazard so a caller-named
  // copper-unsafe mineral returns the specific COPPER_RISK gate rather than a
  // generic incomplete-ration refusal (NUTR-04).
  let copperChecked = false;
  for (const lot of selectedLots) {
    if (!isMineralProduct(lot.productId)) continue;
    copperChecked = true;
    const risk = assessCopperRisk({
      speciesId: herd.speciesId,
      productId: lot.productId,
      // Assess the dose the ration would actually draw (up to 8 kg), not a
      // fixed 1 kg sample that understated a larger take (NUT-L6).
      quantityKg: Math.min(takeKg, Math.max(1, Math.floor(lot.quantity))),
      head: Math.max(1, herd.head),
    });
    if (risk.poisoned) {
      return {
        ok: false,
        state,
        code: 'COPPER_RISK',
        data: {
          id: consultationId,
          lotId: lot.id,
          band: risk.band,
          recommendedProductId: risk.recommendedProductId,
          note: risk.note,
          enablingTool: 'assess_copper_risk',
        },
      };
    }
  }
  const components = selectedLots.map((lot) => lot.productId);
  const completeness = evaluateRation(
    herd.speciesId,
    components,
    herd.daysSinceBirth,
    herd.speciesId === 'dairy_cow' ? components : undefined,
  );
  if (!completeness.complete) {
    // Mirror the feed tool: a refusal is a registered `PRECONDITION_FAILED`
    // with the domain code carried in `data`, and nothing is mutated.
    return {
      ok: false,
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        rejectionCode: completeness.code ?? 'RATION_INCOMPLETE',
        consultationId,
        herdId: herd.id,
        missingComponents: completeness.missing,
        outputMultiplier: completeness.outputMultiplier,
        enablingTool: 'manage_livestock action=feed',
      },
    };
  }
  // The same feed-hazard authority the feed tool uses gates every component.
  // The consult path is a managed transition (`abruptSwitch: false`), so it
  // never stamps a fresh acidosis window; `rationSwitchPenalty` still reads any
  // earlier abrupt switch from the herd seam.
  for (const lot of selectedLots) {
    const hazard = assessFeedHazard({
      speciesId: herd.speciesId,
      productId: lot.productId,
      moldRisk: 'none',
      abruptSwitch: false,
    });
    if (
      hazard.code === 'MYCOTOXIN_RISK' ||
      hazard.code === 'COPPER_TOXICITY' ||
      hazard.code === 'SPECIES_CROSS_USE'
    ) {
      return {
        ok: false,
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          rejectionCode: 'FEED_HAZARD_REFUSED',
          consultationId,
          herdId: herd.id,
          lotId: lot.id,
          hazard: hazard.code,
          hazardNote: hazard.note,
          enablingTool: 'manage_livestock action=manage_feed_safety',
        },
      };
    }
  }
  const markApplied = (next: FarmState): FarmState =>
    withConsultations(
      next,
      requests.map((item) =>
        item.id === consultationId ? { ...item, adviceApplied: true } : item,
      ),
    );
  const takeByLot = new Map<string, number>();
  let totalKg = 0;
  let feedValueCents = 0;
  for (const lot of selectedLots) {
    const take = Math.min(takeKg, Math.floor(lot.quantity));
    if (take < 1) continue;
    takeByLot.set(lot.id, take);
    totalKg += take;
    feedValueCents +=
      lot.quantity <= take
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
  }
  if (totalKg <= 0) {
    return {
      ok: false,
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { reason: 'feed lots cannot cover a whole kilogram' },
    };
  }
  const inventory = state.inventory
    .map((lot) => {
      const take = takeByLot.get(lot.id) ?? 0;
      if (take < 1) return lot;
      const valueTaken =
        lot.quantity <= take
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
      return {
        ...lot,
        quantity: Math.round((lot.quantity - take) * 100) / 100,
        valueCents: Math.max(0, lot.valueCents - valueTaken),
      };
    })
    .filter((lot) => lot.quantity > 1e-9);
  // Re-check completeness against what was actually drawn: a lot that cannot
  // cover a whole kilogram must not leave a half-written ration on the herd.
  const appliedComponents = selectedLots
    .filter((lot) => (takeByLot.get(lot.id) ?? 0) >= 1)
    .map((lot) => lot.productId);
  const appliedCompleteness = evaluateRation(
    herd.speciesId,
    appliedComponents,
    herd.daysSinceBirth,
    herd.speciesId === 'dairy_cow' ? appliedComponents : undefined,
  );
  if (!appliedCompleteness.complete) {
    return {
      ok: false,
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        rejectionCode: 'RATION_INCOMPLETE',
        consultationId,
        herdId: herd.id,
        missingComponents: appliedCompleteness.missing,
        enablingTool: 'manage_livestock action=feed',
      },
    };
  }
  // Mineral advice reaches the mineral cover/flag subsystem only when a
  // mineral lot was actually drawn: add its kg to the herd reserve and stamp
  // the supplement; never create an empty minerals seam (NUTR-02).
  const drawnMineralLots = selectedLots.filter(
    (lot) =>
      isMineralProduct(lot.productId) && (takeByLot.get(lot.id) ?? 0) >= 1,
  );
  const drawnMineralKg = drawnMineralLots.reduce(
    (sum, lot) => sum + (takeByLot.get(lot.id) ?? 0),
    0,
  );
  const rationId = `RATION-${record.id}-${effectiveSuggestion}`;
  // No fresh abrupt ration-change stamp: this consult path is a managed
  // transition, so `rationSwitchPenalty` only sees any earlier abrupt switch
  // already persisted on the herd feedLot seam (NUT-H2).
  const livestock = state.livestock.map((candidate) =>
    candidate.id === herd.id
      ? {
          ...candidate,
          feedReserveKg:
            Math.round(((candidate.feedReserveKg ?? 0) + totalKg) * 100) / 100,
          feedReserveValueCents:
            (candidate.feedReserveValueCents ?? 0) + feedValueCents,
          feedLot: {
            ...(candidate.feedLot ?? {}),
            rationId,
            feedLotId:
              selectedLots.find((lot) => (takeByLot.get(lot.id) ?? 0) >= 1)
                ?.id ?? '',
            components: appliedComponents,
          },
          ...(drawnMineralLots.length === 0
            ? {}
            : {
                minerals: {
                  ...(candidate.minerals ?? {}),
                  inventoryKg:
                    Math.round(
                      ((candidate.minerals?.inventoryKg ?? 0) +
                        drawnMineralKg) *
                        1000,
                    ) / 1000,
                  lastSupplementedYearIndex: state.clock.yearIndex,
                  lastSupplementedDay: state.clock.day,
                  lastProductId:
                    drawnMineralLots[0]?.productId ??
                    candidate.minerals?.lastProductId,
                  // Deficiency flags clear only when the mineral tick actually
                  // has supply; applying advice no longer erases them for free
                  // (NUT-M1).
                },
              }),
        }
      : candidate,
  );
  return {
    ok: true,
    state: markApplied({ ...state, inventory, livestock }),
    data: {
      consultationId,
      herdId: herd.id,
      suggestion: effectiveSuggestion ?? record.suggestion,
      confidence,
      rationId,
      components: appliedComponents,
      feedValueCents,
      copperChecked,
    },
  };
}

/**
 * Topic each specialist's second opinion can review.
 * Purpose: lists only the specialists whose cleared second opinion has a live
 * consumer downstream, so the tool never reports a cleared hold that lifts
 * nothing. `vet` is excluded: a health reply gates no decision, so its real
 * recovery is a paid rebooking. Owner: consultation domain. Sync: mirrors
 * SPECIALIST_TOPICS for the supported specialists.
 */
const SECOND_OPINION_TOPICS: Readonly<
  Partial<Record<SpecialistId, ConsultTopic>>
> = {
  agronomist: 'crop',
  nutritionist: 'nutrition',
  accountant: 'finance',
  lawyer: 'contract',
  union_rep: 'labour',
};

/**
 * Resolves a consult's second opinion from persisted paid replies, giving a
 * conflict-verification hold a bounded recovery instead of a permanent lockout.
 * Confidence and clearance never come from caller arguments.
 */
export function resolveSecondOpinion(
  state: FarmState,
  id: string,
  clock: SimClock,
  seed: string,
  secondId?: string,
): ConsultationResult {
  const requests = consultationsFor(state);
  const target = requests.find((request) => request.id === id);
  if (target === undefined) {
    return { ok: false, state, code: 'NOT_FOUND', data: { id } };
  }
  if (
    SECOND_OPINION_TOPICS[target.specialistId] === undefined &&
    target.suggestion === 'seek_second_opinion'
  ) {
    return {
      ok: false,
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        id,
        specialistId: target.specialistId,
        reason: `a ${target.specialistId} reply has no second-opinion consumer; rebook for a fresh reply instead`,
        enablingTool: 'manage_consultation action=request',
      },
    };
  }
  if (
    SECOND_OPINION_TOPICS[target.specialistId] !== target.topic ||
    target.suggestion === undefined ||
    // A cleared opinion is final; an uncleared one may be re-resolved so a
    // weak second reply cannot permanently lock the consult (NUT-M4).
    target.secondOpinion?.cleared === true
  ) {
    return { ok: false, state, code: 'PRECONDITION_FAILED', data: { id } };
  }
  const source = adviceSource('extension_bulletin');
  if (secondId !== undefined && secondId === id) {
    return {
      ok: false,
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        id,
        secondId,
        reason: 'a consult cannot corroborate itself; name another consult',
        enablingTool: 'manage_consultation action=request',
      },
    };
  }
  const freeRead = secondId === undefined;
  if (freeRead) {
    const workedHoursToday = adviceOwnerHoursToday(state);
    if (workedHoursToday + source.ownerHours > MAX_ADVICE_OWNER_HOURS_PER_DAY) {
      return {
        ok: false,
        state,
        code: 'NO_OPERATOR',
        data: {
          id,
          workedHoursToday,
          requestedHours: source.ownerHours,
          limitHours: MAX_ADVICE_OWNER_HOURS_PER_DAY,
        },
      };
    }
  }
  let secondOpinion: NonNullable<ConsultationRecord['secondOpinion']>;
  if (secondId !== undefined) {
    const second = requests.find((request) => request.id === secondId);
    if (
      second === undefined ||
      second.suggestion === undefined ||
      second.topic !== target.topic
    ) {
      return {
        ok: false,
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          id,
          secondId,
          reason:
            'second reply must exist, be answered and cover the same topic',
          enablingTool: 'manage_consultation action=request',
        },
      };
    }
    // A second reply corroborates a hold only when its author has no conflict
    // to disclose and the reply is still inside its freshness window. A
    // conflicted specialist cannot clear its own conflict hold, and an expired
    // reply from a previous season is no second opinion (F111-05). The real
    // recovery for a conflicted hold is the non-selling extension-bulletin
    // read below.
    if (
      SPECIALISTS[second.specialistId].conflict ||
      !consultationIsFresh(second, clock)
    ) {
      return {
        ok: false,
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          id,
          secondId,
          reason: SPECIALISTS[second.specialistId].conflict
            ? `second reply ${second.id} is from a conflicted specialist and cannot corroborate the hold`
            : `second reply ${second.id} is stale; a fresh reply or a paid rebooking is required`,
          enablingTool: SPECIALISTS[second.specialistId].conflict
            ? 'manage_consultation action=resolve_second_opinion'
            : 'manage_consultation action=request',
        },
      };
    }
    const actionable = (
      suggestion: ConsultSuggestion | undefined,
      replyConfidence: number | undefined,
    ): boolean =>
      suggestion !== undefined &&
      suggestion !== 'seek_second_opinion' &&
      (replyConfidence ?? 0) >= 0.6;
    const conflictHeld =
      target.suggestion === 'seek_second_opinion' &&
      (target.confidence ?? 0) >= 0.6;
    const confidence =
      Math.round(
        Math.min(target.confidence ?? 0, second.confidence ?? 0) * 1000,
      ) / 1000;
    const cleared =
      !source.sellsRecommendation &&
      (actionable(target.suggestion, target.confidence) || conflictHeld) &&
      actionable(second.suggestion, second.confidence);
    secondOpinion = {
      sourceId: source.id,
      confidence,
      cleared,
      sourceIds: [id, secondId],
      reconciled: true,
    };
  } else {
    // Key the draw on the request (not the clock day) so a failed free read
    // cannot be re-rolled daily for free; only a new paid second consult or a
    // fresh booking changes the outcome.
    const draw = uniform(
      seed,
      'consult.reliability',
      target.requestedDay,
      `second:${id}`,
      0,
    );
    const confidence = Math.max(
      0.3,
      Math.min(
        1,
        Math.round(
          (source.accuracy - source.bias + (draw - 0.5) * 0.1) * 1000,
        ) / 1000,
      ),
    );
    // A single free extension read must not clear a conflict gate as a
    // formality: it clears only when its realized confidence meets the
    // source's own expected accuracy (accuracy - bias), so it can fail
    // (NUT-M3). A reconciled paid second consult remains the reliable path.
    const clearanceBar = Math.max(0.6, source.accuracy - source.bias);
    // The free bulletin read has a published delivery lag: stamp the day the
    // clearance becomes effective instead of clearing instantly.
    const eligible = addInfoDays(
      { yearIndex: clock.yearIndex, day: clock.day },
      source.lagDays,
    );
    secondOpinion = {
      sourceId: source.id,
      confidence,
      cleared: !source.sellsRecommendation && confidence >= clearanceBar,
      eligibleYearIndex: eligible.yearIndex,
      eligibleDay: eligible.day,
    };
  }
  // The free bulletin read costs the published owner hours, matching the
  // `get_advice` attention seam; an exhausted day is refused above.
  const settledState = freeRead
    ? chargeAdviceHours(state, source.ownerHours)
    : state;
  if (
    secondOpinion.cleared &&
    target.specialistId === 'accountant' &&
    target.topic === 'finance' &&
    target.deliverable !== undefined &&
    target.deliverable.quality < MIN_PROJECTION_QUALITY
  ) {
    const improvedQuality = Math.min(
      1,
      Math.max(target.deliverable.quality, secondOpinion.confidence),
    );
    if (improvedQuality >= MIN_PROJECTION_QUALITY) {
      const projection = target.deliverable;
      const netCents = projection.projection?.netCents ?? 0;
      const upgradedSuggestion: ConsultSuggestion =
        improvedQuality < 0.6
          ? 'seek_second_opinion'
          : netCents >= 0
            ? 'no_action'
            : 'change_plan';
      const revised: ConsultationRecord = {
        ...target,
        suggestion: upgradedSuggestion,
        deliverable: { ...projection, quality: improvedQuality },
        secondOpinion,
      };
      const remaining = requests.map((request) =>
        request.id === id ? revised : request,
      );
      const applications = settledState.programsState?.applications ?? [];
      const key = projection.documentKey;
      const next: FarmState = applications.includes(key)
        ? withConsultations(settledState, remaining)
        : {
            ...withConsultations(settledState, remaining),
            programsState: {
              applications: [...applications, key],
              funds: settledState.programsState?.funds ?? {},
            },
          };
      return { ok: true, state: next, data: { id, costCents: 0 } };
    }
  }
  return {
    ok: true,
    state: withConsultations(
      settledState,
      requests.map((request) => {
        if (request.id !== id) return request;
        const restored =
          secondOpinion.cleared &&
          request.suggestion === 'seek_second_opinion' &&
          request.recommendedSuggestion !== undefined
            ? request.recommendedSuggestion
            : request.suggestion;
        return {
          ...request,
          secondOpinion,
          ...(restored === request.suggestion ? {} : { suggestion: restored }),
        };
      }),
    ),
    data: { id, costCents: 0 },
  };
}

/**
 * Whether a consult's conflict verification is actually cleared at the given
 * clock. Purpose: a free extension-bulletin second opinion carries a delivery
 * lag, so `cleared` only takes effect on its eligible day. Owner: consultation
 * domain. Sync: legacy records without an eligible day clear immediately.
 */
export function secondOpinionClearedAt(
  request: Pick<ConsultationRecord, 'secondOpinion'>,
  current: { readonly yearIndex: number; readonly day: number },
): boolean {
  const opinion = request.secondOpinion;
  if (opinion === undefined || opinion.cleared !== true) return false;
  if (
    opinion.eligibleYearIndex === undefined ||
    opinion.eligibleDay === undefined
  ) {
    return true;
  }
  return (
    current.yearIndex * 365 + current.day >=
    opinion.eligibleYearIndex * 365 + opinion.eligibleDay
  );
}

/**
 * Effective suggestion a resolved reply now carries.
 * Purpose: a conflicted `treat`/`change_plan` is held as
 * `seek_second_opinion`; once the second opinion is cleared the pre-rewrite
 * intent (persisted in `recommendedSuggestion`) becomes executable instead of
 * remaining a dead-end hint (NUTR-01). Owner: consultation domain.
 */
export function effectiveConsultSuggestion(
  request: Pick<
    ConsultationRecord,
    'suggestion' | 'recommendedSuggestion' | 'secondOpinion'
  >,
  current?: { readonly yearIndex: number; readonly day: number },
): ConsultSuggestion | undefined {
  if (
    request.suggestion !== 'seek_second_opinion' ||
    request.recommendedSuggestion === undefined
  ) {
    return request.suggestion;
  }
  const cleared =
    current === undefined
      ? request.secondOpinion?.cleared === true
      : secondOpinionClearedAt(request, current);
  return cleared ? request.recommendedSuggestion : request.suggestion;
}

/**
 * Next enabling tool a consult points the agent toward.
 * Purpose: turns a paid advisory request or reply into an actionable next step
 * without publishing hidden truth; health advice routes to the vet procedure,
 * nutrition advice routes to its ration/feed actions, and crop suggestions name
 * the real gated tool that must still be invoked.
 * Owner: consultation domain. Sync: must name a registered tool/action.
 */
export function consultEnablingTool(
  request: ConsultationRecord,
  current?: { readonly yearIndex: number; readonly day: number },
): string {
  const secondOpinion = 'manage_consultation action=resolve_second_opinion';
  switch (request.topic) {
    case 'health':
      // A health reply gates no downstream decision, so a low-confidence reply
      // is recovered by a paid rebooking rather than by a second-opinion tool
      // that would report a clearance nothing consumes (F111-09). Every other
      // suggestion still names its real recovery path instead of a blanket
      // paid vet call (VETR-03).
      return match(effectiveConsultSuggestion(request, current))
        .with(undefined, () => 'manage_consultation action=status')
        .with('treat', () => 'manage_livestock action=call_vet')
        .with('change_plan', () => 'schedule_health_programme')
        .with('investigate', () => 'get_herd_health_status')
        .with('seek_second_opinion', () => 'manage_consultation action=request')
        .with('no_action', () => 'none')
        .otherwise(() => 'manage_consultation action=status');
    case 'nutrition': {
      // A paid nutrition reply is consumed by the ration/mineral actions, never
      // by a crop tool. Naming a spray/plan tool strands the advice until it
      // expires (NUT-H1). Both actions are registered and state-derived.
      const cleared =
        current === undefined
          ? request.secondOpinion?.cleared === true
          : secondOpinionClearedAt(request, current);
      if (
        request.secondOpinion?.cleared === true &&
        current !== undefined &&
        !cleared
      ) {
        return 'advance_one_day';
      }
      return match(effectiveConsultSuggestion(request, current))
        .with(undefined, () => 'manage_consultation action=status')
        .with('treat', () => 'manage_consultation action=apply_advice')
        .with('change_plan', () => 'manage_consultation action=apply_advice')
        .with('investigate', () => 'manage_livestock action=feed')
        .with('seek_second_opinion', () => secondOpinion)
        .with('no_action', () => 'none')
        .otherwise(() => 'manage_consultation action=status');
    }
    case 'contract':
      // A lawyer reply is consumed by the contract/legal readouts, never by a
      // crop tool. A blocked or low-confidence review still names the
      // second-opinion recovery path, and a cleared second opinion points at
      // the reviewed contract readout (LAW-11).
      if (
        request.suggestion === 'seek_second_opinion' &&
        (current === undefined
          ? request.secondOpinion?.cleared === true
          : secondOpinionClearedAt(request, current))
      ) {
        return 'get_contract_terms';
      }
      return match(request.suggestion)
        .with(undefined, () => 'manage_consultation action=status')
        .with('treat', () => 'get_contract_terms')
        .with('change_plan', () => 'get_contract_terms')
        .with('investigate', () => 'get_contract_settlement')
        .with('seek_second_opinion', () => secondOpinion)
        .with('no_action', () => 'none')
        .otherwise(() => 'manage_consultation action=status');
    case 'finance': {
      // An accountant's paid deliverable is consumed by the lender package
      // gate and the statutory tax tools, never by a crop tool. A pending
      // request points at status; a quality-passing resolved reply points at
      // the package; a weak reply names the rebooking recovery.
      if (request.suggestion === undefined) {
        return 'manage_consultation action=status';
      }
      if (request.suggestion === 'seek_second_opinion') {
        const cleared =
          current === undefined
            ? request.secondOpinion?.cleared === true
            : secondOpinionClearedAt(request, current);
        if (
          request.secondOpinion?.cleared === true &&
          current !== undefined &&
          !cleared
        ) {
          return 'advance_one_day';
        }
        return cleared
          ? request.deliverable !== undefined &&
            request.deliverable.quality >= MIN_PROJECTION_QUALITY
            ? 'file_lender_package'
            : 'manage_consultation action=request'
          : secondOpinion;
      }
      const quality = request.deliverable?.quality;
      if (
        request.deliverable !== undefined &&
        quality !== undefined &&
        quality >= MIN_PROJECTION_QUALITY
      ) {
        return 'file_lender_package';
      }
      return 'manage_consultation action=request';
    }
    case 'labour': {
      // A union-rep reply gates payroll; its next step is the payroll action or
      // the labour-compliance readout, never a crop tool. A cleared second
      // opinion lifts the hold and points back at the payroll action (URN-01,
      // URN-03).
      const cleared =
        current === undefined
          ? request.secondOpinion?.cleared === true
          : secondOpinionClearedAt(request, current);
      if (
        request.secondOpinion?.cleared === true &&
        current !== undefined &&
        !cleared
      ) {
        return 'advance_one_day';
      }
      return match(effectiveConsultSuggestion(request, current))
        .with(undefined, () => 'manage_consultation action=status')
        .with('treat', () => 'pay_payroll')
        .with('change_plan', () => 'pay_payroll')
        .with('investigate', () => 'get_labour_compliance_status')
        .with('seek_second_opinion', () =>
          cleared ? 'pay_payroll' : secondOpinion,
        )
        .with('no_action', () => 'none')
        .otherwise(() => 'manage_consultation action=status');
    }
    case 'crop': {
      const cleared =
        current === undefined
          ? request.secondOpinion?.cleared === true
          : secondOpinionClearedAt(request, current);
      if (
        request.secondOpinion?.cleared === true &&
        current !== undefined &&
        !cleared
      ) {
        // The free bulletin reads still have their published delivery lag.
        return 'advance_one_day';
      }
      if (cleared) {
        return match(request.recommendedSuggestion)
          .with('change_plan', () => 'record_crop_plan')
          .with('investigate', () => 'scout_field')
          .with('no_action', () => 'none')
          .otherwise(() => 'spray_field');
      }
      return match(request.suggestion)
        .with(undefined, () => 'manage_consultation action=status')
        .with('treat', () => 'spray_field')
        .with('change_plan', () => 'record_crop_plan')
        .with('investigate', () => 'scout_field')
        .with('seek_second_opinion', () => secondOpinion)
        .with('no_action', () => 'none')
        .otherwise(() => 'manage_consultation action=status');
    }
    default:
      return 'manage_consultation action=status';
  }
}

/**
 * Whether a resolved reply is still fresh enough to gate a decision.
 * Purpose: keeps stale advice out of downstream gates and names the rebooking
 * tool. Owner: consultation domain. Sync: a legacy record without expiry
 * stamps synthesises `arrival + STALE_ADVICE_DAYS` so every readout (alerts,
 * payroll block, contract review) agrees on when it goes stale (URN-07).
 */
export function consultationIsFresh(
  request: ConsultationRecord,
  current: { readonly yearIndex: number; readonly day: number },
): boolean {
  const expiry =
    request.expiresYearIndex === undefined || request.expiresDay === undefined
      ? (() => {
          const legacy = addInfoDays(
            { yearIndex: request.arrivalYearIndex, day: request.arrivalDay },
            STALE_ADVICE_DAYS,
          );
          return {
            expiresYearIndex: legacy.yearIndex,
            expiresDay: legacy.day,
          };
        })()
      : {
          expiresYearIndex: request.expiresYearIndex,
          expiresDay: request.expiresDay,
        };
  return infoNotExpired(expiry, current);
}

/**
 * Whether a stored consultation reply is still fresh at the supplied clock.
 * Purpose: lets gates and readouts ask about one reply by id without reaching
 * into the record shape. Owner: consultation domain. Sync: delegates entirely
 * to `consultationIsFresh`, so legacy snapshots stay fresh.
 */
export function consultationAdviceFresh(
  state: FarmState,
  id: string,
  clock: { readonly yearIndex: number; readonly day: number },
): boolean {
  const request = consultationsFor(state).find((item) => item.id === id);
  return request === undefined ? false : consultationIsFresh(request, clock);
}

/**
 * Days of payroll-deadline grace negotiated by a fresh, confident union review.
 * Purpose: gives the paid labour consult a real positive outcome (a labour
 * term the farmer can plan around) instead of only the adverse-reply payroll
 * block (URN-02). Owner: consultation domain. Sync: read by the Night payroll
 * aging pass in labor-system.ts.
 */
export const UNION_PAYROLL_GRACE_DAYS = 2;

/**
 * Latest resolved union-rep labour advice with its state-derived freshness.
 * Purpose: gives a paid labour consult one authority for wage gates and
 * readouts. Owner: consultation domain. Sync: derived only from persisted
 * records and the run clock; delegates freshness to `consultationIsFresh` so
 * legacy records cannot disagree across readouts (URN-07).
 */
export function unionRepLabourAdvice(state: FarmState):
  | {
      readonly id: string;
      readonly confidence: number;
      readonly suggestion: ConsultSuggestion;
      readonly stale: boolean;
      readonly cleared: boolean;
      /** True when the reply still requires a cleared second opinion. */
      readonly verificationRequired: boolean;
    }
  | undefined {
  const latest = consultationsFor(state)
    .filter(
      (request) =>
        request.specialistId === 'union_rep' &&
        request.topic === 'labour' &&
        request.suggestion !== undefined,
    )
    .sort(
      (left, right) =>
        right.arrivalYearIndex * 365 +
        right.arrivalDay -
        (left.arrivalYearIndex * 365 + left.arrivalDay),
    )[0];
  if (latest === undefined || latest.suggestion === undefined) return undefined;
  const stale = !consultationIsFresh(latest, state.clock);
  const cleared = secondOpinionClearedAt(latest, state.clock);
  const suggestion =
    effectiveConsultSuggestion(latest, state.clock) ?? latest.suggestion;
  return {
    id: latest.id,
    confidence: latest.confidence ?? 0,
    suggestion,
    stale,
    cleared,
    verificationRequired:
      !cleared &&
      (suggestion === 'seek_second_opinion' || (latest.confidence ?? 0) < 0.6),
  };
}

/**
 * Wage decision gate derived from the latest union-rep labour advice.
 * Purpose: converts a poor or stale paid reply into a real payroll block instead
 * of a stored label, without touching any caller-supplied wage amount. A
 * cleared second opinion lifts the block (URN-03). Owner: consultation domain.
 * Sync: absent advice is neutral; every block names `manage_consultation`.
 */
export function unionRepLabourBlock(state: FarmState): {
  readonly code: 'ADVICE_EXPIRED' | 'BELOW_ACTION_THRESHOLD';
  readonly enablingTool: 'manage_consultation';
  readonly reason: string;
  readonly consultId: string;
} | null {
  const advice = unionRepLabourAdvice(state);
  if (advice === undefined) return null;
  if (advice.stale) {
    return {
      code: 'ADVICE_EXPIRED',
      enablingTool: 'manage_consultation',
      reason: `union-rep advice ${advice.id} is stale; rebook before setting wages`,
      consultId: advice.id,
    };
  }
  if (advice.verificationRequired) {
    return {
      code: 'BELOW_ACTION_THRESHOLD',
      enablingTool: 'manage_consultation',
      reason: `union-rep advice ${advice.id} advises verification before setting wages`,
      consultId: advice.id,
    };
  }
  return null;
}

/**
 * Payroll-deadline grace negotiated by a fresh, confident union review.
 * Purpose: the paid labour consult's positive consumer — a clean review pushes
 * the late-payroll penalty window out by `UNION_PAYROLL_GRACE_DAYS`; a stale
 * or verification-advising reply grants none. Owner: consultation domain.
 * Sync: `labor-system.ts` subtracts it from `payrollOverdueDays`.
 */
export function unionRepPayrollGraceDays(state: FarmState): number {
  const advice = unionRepLabourAdvice(state);
  if (advice === undefined || advice.stale) return 0;
  if (advice.verificationRequired) return 0;
  return UNION_PAYROLL_GRACE_DAYS;
}

/** Latest resolved contract-review advice, including its freshness. */
export function contractReviewFor(state: FarmState):
  | {
      readonly id: string;
      readonly verdict: ContractReviewVerdict;
      readonly stale: boolean;
    }
  | undefined {
  const latest = consultationsFor(state)
    .filter(
      (request) =>
        request.topic === 'contract' && request.suggestion !== undefined,
    )
    .sort(
      (left, right) =>
        right.arrivalYearIndex * 365 +
        right.arrivalDay -
        (left.arrivalYearIndex * 365 + left.arrivalDay),
    )[0];
  if (latest === undefined) return undefined;
  // A cleared second opinion resolves the blocked review rather than leaving
  // the persisted label in force (LAW-10).
  const verdict: ContractReviewVerdict = secondOpinionClearedAt(
    latest,
    state.clock,
  )
    ? 'clear'
    : (latest.contractReview ??
      contractReviewVerdict(latest.confidence, latest.suggestion));
  return {
    id: latest.id,
    verdict,
    stale: !consultationIsFresh(latest, state.clock),
  };
}

/**
 * Published contract-term value of a fresh clear lawyer review.
 * Purpose: turns the paid consultation into a positive economic choice instead
 * of only a downside risk. Owner: consultation domain. Sync: marketing
 * contract pricing reads these constants.
 */
export const CLEAR_CONTRACT_REVIEW_PREMIUM_BPS = 100;
/** Share of the published signing fee still charged under a clear review. */
export const CLEAR_CONTRACT_REVIEW_FEE_MULTIPLIER = 0.5;

/** True when the latest contract review is fresh and clear. */
export function contractReviewActive(state: FarmState): boolean {
  const review = contractReviewFor(state);
  return review !== undefined && !review.stale && review.verdict === 'clear';
}

export type ContractReviewBlockCode =
  | 'LEGAL_CONTRACT_REVIEW_BLOCKED'
  | 'LEGAL_CONTRACT_REVIEW_DOWNGRADED';

/**
 * Sale/contract gate derived from the latest paid contract review.
 * Purpose: makes a poor legal draw change a real outcome instead of only a
 * stored string. Owner: consultation domain. Sync: absent advice is neutral;
 * a stale review warns through observation instead of blocking forever, and
 * strict contract channels can refuse a `downgraded` review too.
 */
export function contractReviewBlock(
  state: FarmState,
  options: { readonly denyDowngraded?: boolean } = {},
): {
  readonly code: ContractReviewBlockCode;
  readonly enablingTool: 'manage_consultation';
  readonly reason: string;
} | null {
  const review = contractReviewFor(state);
  if (review === undefined) return null;
  // Stale advice no longer hard-blocks a sale: a one-time purchase must not
  // become a perpetual liability (LAW-08). Expiry is surfaced by alerts.
  if (review.stale) return null;
  if (review.verdict === 'blocked') {
    return {
      code: 'LEGAL_CONTRACT_REVIEW_BLOCKED',
      enablingTool: 'manage_consultation',
      reason: `contract review ${review.id} advises verification before settling`,
    };
  }
  if (review.verdict === 'downgraded' && options.denyDowngraded === true) {
    return {
      code: 'LEGAL_CONTRACT_REVIEW_DOWNGRADED',
      enablingTool: 'manage_consultation',
      reason: `contract review ${review.id} found qualified terms; verify before signing a binding contract`,
    };
  }
  return null;
}

/** One observation alert for a pending or ready paid consultation. */
export interface ConsultationAlert {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
  readonly deadlineDay?: number;
  /** Published specialist face, so the reply card never parses the message. */
  readonly specialistId: SpecialistId;
  readonly specialistLabel: string;
  readonly topic: ConsultTopic;
  /** Where the reply is in its lifecycle; the card shows the matching state. */
  readonly replyState: 'pending' | 'ready' | 'expired';
  readonly arrivalDay: number;
  readonly arrivalYearIndex: number;
  readonly briefQuality: number;
  readonly conflictOfInterest: boolean;
  readonly costCents: number;
  /** Requests booked in the current year against the shared annual budget. */
  readonly used: number;
  readonly max: number;
  /** Current-year requests from this specialist. */
  readonly perSpecialist: number;
  readonly maxPerSpecialist: number;
  /** All retained requests, published separately from the annual budget. */
  readonly lifetimeUsed: number;
  readonly suggestion?: string | undefined;
  readonly confidence?: number | undefined;
  /** First stale day for a resolved reply, when the engine stamps one. */
  readonly expiresDay?: number | undefined;
  /** Reconciled second-opinion state, when the record carries one. */
  readonly secondOpinion?:
    | {
        readonly sourceIds: readonly string[];
        readonly cleared: boolean;
        readonly confidence: number;
        readonly reconciled: boolean;
        readonly eligibleYearIndex?: number | undefined;
        readonly eligibleDay?: number | undefined;
      }
    | undefined;
  /** Field the brief scoped the consult to, when the caller supplied one. */
  readonly fieldId?: string | undefined;
  /** Herd the brief scoped the advice to, when known. */
  readonly herdId?: string | undefined;
  /** State-derived basis for a resolved nutrition reply. */
  readonly advisoryBasis?: NutritionAdvisoryBasis | undefined;
  /** Resolved deliverable content (projection figures) for a ready reply. */
  readonly deliverable?: ConsultationDeliverable | undefined;
}

/** Outstanding and ready consultations for the agent. */
export function consultationAlerts(
  state: FarmState,
): readonly ConsultationAlert[] {
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const requests = consultationsFor(state);
  const yearRequests = requests.filter(
    (request) => request.requestedYearIndex === state.clock.yearIndex,
  );
  const perSpecialist = (id: string): number =>
    yearRequests.filter((request) => request.specialistId === id).length;
  const shared = (request: ConsultationRecord) => ({
    specialistId: request.specialistId,
    specialistLabel: SPECIALISTS[request.specialistId].label,
    topic: request.topic,
    arrivalDay: request.arrivalDay,
    arrivalYearIndex: request.arrivalYearIndex,
    briefQuality: request.briefQuality,
    conflictOfInterest: request.conflictOfInterest,
    costCents: request.costCents,
    used: yearRequests.length,
    max: MAX_CONSULTATIONS,
    perSpecialist: perSpecialist(request.specialistId),
    maxPerSpecialist: MAX_CONSULTS_PER_SPECIALIST,
    lifetimeUsed: requests.length,
    deadlineDay: request.arrivalDay,
    ...(request.expiresDay === undefined
      ? {}
      : { expiresDay: request.expiresDay }),
    ...(request.fieldId === undefined ? {} : { fieldId: request.fieldId }),
    ...(request.herdId === undefined ? {} : { herdId: request.herdId }),
    ...(request.advisoryBasis === undefined
      ? {}
      : { advisoryBasis: request.advisoryBasis }),
    ...(request.secondOpinion === undefined
      ? {}
      : {
          secondOpinion: {
            sourceIds: request.secondOpinion.sourceIds ?? [
              request.secondOpinion.sourceId,
            ],
            cleared: request.secondOpinion.cleared,
            confidence: request.secondOpinion.confidence,
            reconciled: request.secondOpinion.reconciled === true,
            ...(request.secondOpinion.eligibleYearIndex === undefined
              ? {}
              : {
                  eligibleYearIndex: request.secondOpinion.eligibleYearIndex,
                }),
            ...(request.secondOpinion.eligibleDay === undefined
              ? {}
              : { eligibleDay: request.secondOpinion.eligibleDay }),
          },
        }),
    ...(request.deliverable === undefined
      ? {}
      : { deliverable: request.deliverable }),
  });
  const pending = requests
    .filter((request) => request.suggestion === undefined)
    .map((request): ConsultationAlert => {
      const arrived =
        now >= request.arrivalYearIndex * 365 + request.arrivalDay;
      const enablingTool = consultEnablingTool(request, state.clock);
      return {
        id: `consult:${request.id}`,
        kind: 'event',
        message: arrived
          ? `Consult reply pending from ${request.specialistId} (reply day ${request.arrivalDay}); use ${enablingTool}`
          : `Consult requested from ${request.specialistId}; reply day ${request.arrivalDay}, brief quality ${request.briefQuality}`,
        severity: arrived ? 'medium' : 'low',
        enablingTool,
        replyState: 'pending',
        ...shared(request),
      };
    });
  const advice = requests
    .filter(
      (request) =>
        request.suggestion !== undefined &&
        consultationIsFresh(request, state.clock),
    )
    .map((request): ConsultationAlert => {
      const enablingTool = consultEnablingTool(request, state.clock);
      const cleared = secondOpinionClearedAt(request, state.clock);
      const effectiveSuggestion = effectiveConsultSuggestion(
        request,
        state.clock,
      );
      return {
        id: `consult:${request.id}:advice`,
        kind: 'event',
        message: cleared
          ? `${request.specialistId} consult ${request.id}: verification cleared; proceed with ${enablingTool}${request.conflictOfInterest ? ' (conflict disclosed)' : ''}`
          : `${request.specialistId} consult ${request.id} advises ${effectiveSuggestion ?? request.suggestion}; enabling tool ${enablingTool}${request.conflictOfInterest ? ' (conflict disclosed)' : ''}`,
        severity: 'medium',
        enablingTool,
        suggestion: effectiveSuggestion,
        confidence: request.confidence,
        replyState: 'ready',
        ...shared(request),
      };
    });
  const expired = requests
    .filter(
      (request) =>
        request.suggestion !== undefined &&
        !consultationIsFresh(request, state.clock),
    )
    .map(
      (request): ConsultationAlert => ({
        id: `consult:${request.id}:expired`,
        kind: 'event',
        message: `CONSULT_REPLY_EXPIRED: ${request.specialistId} advice ${request.id} is stale; rebook before relying on it`,
        severity: 'medium',
        enablingTool: 'manage_consultation action=request',
        replyState: 'expired',
        ...shared(request),
      }),
    );
  const contractAlerts: ConsultationAlert[] = [];
  const review = contractReviewFor(state);
  if (review !== undefined && !review.stale) {
    const record = requests.find((item) => item.id === review.id);
    if (record !== undefined) {
      if (review.verdict === 'blocked') {
        contractAlerts.push({
          id: `consult:${review.id}:contract-blocked`,
          kind: 'event',
          message: `LEGAL_CONTRACT_REVIEW_BLOCKED: lawyer review ${review.id} advises verification; use manage_consultation action=request to rebook before a gated sale`,
          severity: 'high',
          enablingTool: 'manage_consultation action=request',
          replyState: 'ready',
          ...shared(record),
        });
      }
      if (
        record.expiresYearIndex !== undefined &&
        record.expiresDay !== undefined
      ) {
        const daysLeft =
          record.expiresYearIndex * 365 + record.expiresDay - now;
        if (daysLeft >= 0 && daysLeft <= CONTRACT_REVIEW_EXPIRY_WARNING_DAYS) {
          contractAlerts.push({
            id: `consult:${review.id}:expiring`,
            kind: 'event',
            message: `CONTRACT_REVIEW_EXPIRING: lawyer review ${review.id} expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}; rebook with manage_consultation action=request`,
            severity: 'low',
            enablingTool: 'manage_consultation action=request',
            deadlineDay: record.expiresDay,
            replyState: 'ready',
            ...shared(record),
          });
        }
      }
    }
  }
  return [...pending, ...advice, ...expired, ...contractAlerts];
}

/**
 * Cancels one unreplied consult by id.
 * Purpose: gives a booked-but-unused engagement a recovery path before arrival.
 * Owner: consultation domain. Sync: a cancel before the reply arrives refunds
 * the fee for every specialist; once the reply is due the work is forfeited.
 */
export function cancelConsultation(
  state: FarmState,
  id: string,
): ConsultationResult {
  const requests = consultationsFor(state);
  const target = requests.find((request) => request.id === id);
  if (target === undefined) {
    return { ok: false, state, code: 'NOT_FOUND', data: { id } };
  }
  if (target.suggestion !== undefined) {
    return { ok: false, state, code: 'PRECONDITION_FAILED', data: { id } };
  }
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const arrived = now >= target.arrivalYearIndex * 365 + target.arrivalDay;
  const refundable = !arrived && target.costCents > 0;
  const feeCents = target.costCents;
  const label = SPECIALISTS[target.specialistId].label;
  const closedResult = periodClosedResult(state, state.clock);
  if (closedResult !== null) return closedResult;
  const ledger =
    feeCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Consultation cancel ${refundable ? 'refund' : 'forfeiture'}: ${label}`,
          refundable
            ? [
                {
                  accountId: 'professional_fees',
                  direction: 'credit',
                  amountCents: feeCents,
                },
                {
                  accountId: 'cash',
                  direction: 'debit',
                  amountCents: feeCents,
                },
              ]
            : [
                {
                  accountId: 'losses',
                  direction: 'debit',
                  amountCents: feeCents,
                },
                {
                  accountId: 'professional_fees',
                  direction: 'credit',
                  amountCents: feeCents,
                },
              ],
        )
      : state.ledger;
  let cancelled: FarmState = {
    ...withConsultations(
      state,
      requests.filter((request) => request.id !== id),
    ),
    ...(ledger !== state.ledger
      ? {
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : {}),
    notices: [
      ...state.notices,
      {
        id: `NOTICE-CONSULT-CANCEL-${id}`,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'CONSULTATION_CANCELLED',
        message: `Consultation ${id} cancelled; ${refundable ? `refund ${feeCents}c` : `fee ${feeCents}c forfeited`}`,
      },
    ],
  };
  const reversalReason = 'consultation cancelled';
  if (target.specialistId === 'vet') {
    cancelled = adjustReputation(
      cancelled,
      COUNTERPARTY.vet,
      -1,
      reversalReason,
      state.clock,
    );
  }
  if (target.specialistId === 'agronomist') {
    cancelled = adjustReputation(
      cancelled,
      COUNTERPARTY.agronomist,
      -1,
      reversalReason,
      state.clock,
    );
    cancelled = adjustReputation(
      cancelled,
      COUNTERPARTY.cropConsultant,
      -1,
      reversalReason,
      state.clock,
    );
  }
  if (target.specialistId === 'nutritionist') {
    cancelled = adjustReputation(
      cancelled,
      COUNTERPARTY.nutritionist,
      -1,
      reversalReason,
      state.clock,
    );
  }
  return {
    ok: true,
    state: cancelled,
    data: {
      id,
      costCents: refundable ? feeCents : 0,
      refundCents: refundable ? feeCents : 0,
      forfeitedCents: refundable ? 0 : feeCents,
      refunded: refundable,
    },
  };
}

/** State-derived vet standing and price/terms multipliers for agent readouts. */
export function vetConsultStanding(state: FarmState): {
  readonly score: number;
  readonly price: number;
  readonly terms: number;
} {
  return counterpartyReputationMultipliers(state, COUNTERPARTY.vet);
}

/** State-derived nutritionist standing, band and multipliers for agent readouts. */
export function nutritionistConsultStanding(state: FarmState): {
  readonly score: number;
  readonly band: string;
  readonly price: number;
  readonly terms: number;
} {
  const score = getReputationScore(state, COUNTERPARTY.nutritionist);
  return {
    ...counterpartyReputationMultipliers(state, COUNTERPARTY.nutritionist),
    band: reputationBand(score),
  };
}

/**
 * State-derived agronomist standing and band for agent readouts.
 * Purpose: the crop consultant fee is scaled by agronomist standing through
 * `consultationFeeCents`; this readout publishes the score and band only, with
 * the effective fee surfaced through the specialist roster. Owner: consultation
 * domain. Sync: reads COUNTERPARTY.agronomist; the info-source readout consumes
 * COUNTERPARTY.cropConsultant through advisorStandingReport.
 */
export function cropConsultantStanding(state: FarmState): {
  readonly score: number;
  readonly band: string;
} {
  const score = getReputationScore(state, COUNTERPARTY.agronomist);
  return {
    score,
    band: reputationBand(score),
  };
}

/**
 * Projection document keys backed by resolved, quality-passing accountant replies.
 * Purpose: the lender gate must never accept a caller-named projection marker.
 * Owner: consultation domain. Sync: derived from ConsultationRecord.deliverable.
 */
export function verifiedProjectionDocumentKeys(
  state: FarmState,
): ReadonlySet<string> {
  const applications = state.programsState?.applications ?? [];
  return new Set(
    consultationsFor(state)
      .filter(
        (request) =>
          request.specialistId === 'accountant' &&
          request.topic === 'finance' &&
          request.suggestion !== undefined &&
          request.deliverable?.kind === 'cash_flow_projection' &&
          request.deliverable.quality >= MIN_PROJECTION_QUALITY &&
          // Stale advice (older than STALE_ADVICE_DAYS) cannot gate a decision.
          consultationIsFresh(request, state.clock) &&
          // A prior year's projection cannot satisfy this year's package.
          request.deliverable.basisYearIndex === state.clock.yearIndex &&
          applications.includes(request.deliverable.documentKey),
      )
      .map((request) => request.deliverable?.documentKey)
      .filter((key): key is string => key !== undefined),
  );
}

/**
 * Resolves a caller-supplied projection artifact id against persisted truth.
 * Purpose: admits only a fresh, quality-passing, current-year reply — the same
 * conditions `verifiedProjectionDocumentKeys` publishes to the lender readout.
 */
export function resolveProjectionArtifact(
  state: FarmState,
  artifactId: string,
): { readonly consultId: string; readonly quality: number } | null {
  const prefix = `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:`;
  if (!artifactId.startsWith(prefix)) return null;
  const consultId = artifactId.slice(prefix.length);
  if (consultId.length === 0) return null;
  const request = consultationsFor(state).find((item) => item.id === consultId);
  if (
    request === undefined ||
    request.specialistId !== 'accountant' ||
    request.topic !== 'finance' ||
    request.suggestion === undefined ||
    request.deliverable?.kind !== 'cash_flow_projection' ||
    request.deliverable.documentKey !== artifactId ||
    request.deliverable.quality < MIN_PROJECTION_QUALITY ||
    !consultationIsFresh(request, state.clock) ||
    // A prior year's projection cannot satisfy this year's package (LEND-13).
    request.deliverable.basisYearIndex !== state.clock.yearIndex
  ) {
    return null;
  }
  return { consultId, quality: request.deliverable.quality };
}
