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
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { LENDER_FILED_DOC_PREFIX } from './lender.ts';
import { assessCopperRisk } from './livestock-nutrition.ts';
import {
  assessFeedHazard,
  evaluateRation,
  SPECIES_RATIONS,
  TMR_COMPONENTS,
} from './livestock-ration.ts';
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
  TAX_ELECTION_PREFIX,
  TAX_FILED_PREFIX,
  taxElectionState,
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
}

/** One paid consultation request and its eventual reply. */
export interface ConsultationRecord {
  readonly id: string;
  readonly specialistId: SpecialistId;
  readonly topic: ConsultTopic;
  readonly brief: string;
  readonly costCents: number;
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
      }
    | undefined;
}

/** Optional farm-level consultation state. */
export interface ConsultationState {
  readonly requests: readonly ConsultationRecord[];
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

/** Replaces the consultation seam while keeping all other extended seams. */
function withConsultations(
  state: FarmState,
  requests: readonly ConsultationRecord[],
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, consultations: { requests } },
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

/** Books a paid consult; the reply arrives after the specialist's lag. */
export function requestConsultation(
  state: FarmState,
  specialistId: string,
  topic: string,
  brief: string,
  clock: SimClock,
  requestKey?: string,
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
      item.brief !== storedBrief
    ) {
      return false;
    }
    const delta =
      requestedAbsolute - (item.requestedYearIndex * 365 + item.requestedDay);
    return delta >= 0 && delta <= DUPLICATE_BRIEF_WINDOW_DAYS;
  });
  if (duplicate !== undefined) {
    return {
      ok: false,
      state,
      code: 'DUPLICATE_CONSULT',
      data: { id: duplicate.id, specialistId, topic },
    };
  }
  // The shared cap is an annual budget: records retained from earlier years
  // must not consume this year's allowance.
  const yearRequests = requests.filter(
    (item) => item.requestedYearIndex === clock.yearIndex,
  );
  if (yearRequests.length >= MAX_CONSULTATIONS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (
    yearRequests.filter((item) => item.specialistId === specialistId).length >=
    MAX_CONSULTS_PER_SPECIALIST
  ) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const specialist = SPECIALISTS[specialistId];
  // Persisted specialist standing, never a caller argument, prices the booking.
  // Neutral (50) standing is exactly 1.0 for both the vet and the nutritionist.
  const feeMultiplier =
    specialistId === 'vet'
      ? reputationServiceFeeMultiplier(
          getReputationScore(state, COUNTERPARTY.vet),
        )
      : specialistId === 'nutritionist'
        ? reputationServiceFeeMultiplier(
            getReputationScore(state, COUNTERPARTY.nutritionist),
          )
        : 1;
  const feeCents = Math.max(
    1,
    Math.round(specialist.costCents * feeMultiplier),
  );
  if (state.finance.cashCents < feeCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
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
  // the stored record does not keep (NUT-L7).
  const briefQuality = Math.min(
    1,
    Math.max(0.5, 0.6 + storedBrief.length / 200),
  );
  const expiry = addInfoDays(arrival, STALE_ADVICE_DAYS);
  const retained = pruneResolvedForRetention(requests, clock);
  if (retained.length >= MAX_CONSULTATIONS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const idPrefix = `CONSULT-${clock.yearIndex}-${clock.day}-`;
  const usedIds = new Set(retained.map((item) => item.id));
  let idSuffix = retained.length;
  while (usedIds.has(`${idPrefix}${idSuffix}`)) idSuffix += 1;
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
    ...(requestKey === undefined ? {} : { requestKey }),
    expiresYearIndex: expiry.yearIndex,
    expiresDay: expiry.day,
  };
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
  const now = clock.yearIndex * 365 + clock.day;
  const vetTerms = reputationTermsMultiplier(
    getReputationScore(state, COUNTERPARTY.vet),
  );
  let changed = false;
  const resolved = requests.map((request) => {
    if (
      request.suggestion !== undefined ||
      now < request.arrivalYearIndex * 365 + request.arrivalDay
    ) {
      return request;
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
    const confidence = Math.max(
      0.3,
      Math.min(
        1,
        Math.round(
          (skill - specialist.bias + (draw - 0.5) * 0.2) * terms * 1000,
        ) / 1000,
      ),
    );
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
      deliverable = {
        kind: 'cash_flow_projection',
        basisYearIndex: state.clock.yearIndex,
        basisDay: state.clock.day,
        documentKey: `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:${request.id}`,
        quality,
      };
      if (quality >= MIN_PROJECTION_QUALITY) {
        const yearIndex = state.clock.yearIndex;
        const incomeCents = measuredTaxIncomeCents(state);
        const deductionsCents =
          election.prepaidInputCapCents +
          election.depreciationCents +
          election.expensingDeductionCents;
        const prepaidApplied = Math.min(incomeCents, deductionsCents);
        taxDeliverables = [
          {
            kind: 'tax_election',
            basisYearIndex: yearIndex,
            basisDay: state.clock.day,
            documentKey: `${TAX_ELECTION_PREFIX}${yearIndex}:${election.assetClass}`,
            quality,
          },
          {
            kind: 'tax_return_filing',
            basisYearIndex: yearIndex,
            basisDay: state.clock.day,
            documentKey: `${TAX_FILED_PREFIX}${yearIndex}:${incomeCents}:${deductionsCents}:${prepaidApplied}`,
            quality,
          },
        ];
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
    if (
      specialist.conflict &&
      (request.topic === 'crop' || request.topic === 'nutrition') &&
      (suggestion === 'treat' || suggestion === 'change_plan')
    ) {
      suggestion = 'seek_second_opinion';
    }
    return {
      ...request,
      confidence,
      suggestion,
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
  const taxKeys = due.flatMap((request) =>
    (request.taxDeliverables ?? []).map((item) => item.documentKey),
  );
  const addedTaxKeys = taxKeys.filter(
    (key) =>
      !existingApplications.includes(key) && !addedProjectionKeys.includes(key),
  );
  const addedDocumentKeys = [...addedProjectionKeys, ...addedTaxKeys];
  let settled: FarmState = {
    ...withConsultations(state, resolved),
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
  if (
    record.conflictOfInterest === true &&
    record.secondOpinion?.cleared !== true
  ) {
    return {
      ok: false,
      state,
      code: 'SECOND_OPINION_REQUIRED',
      data: {
        id: consultationId,
        enablingTool: 'manage_consultation action=resolve_second_opinion',
      },
    };
  }
  const confidence = record.confidence ?? 0;
  const takeKg = Math.max(1, Math.min(8, Math.round(confidence * 8)));
  const planChange =
    confidence >= 0.6 &&
    (record.suggestion === 'change_plan' || record.suggestion === 'treat');
  const herd =
    state.livestock.find((candidate) => candidate.speciesId === 'dairy_cow') ??
    state.livestock[0];
  if (herd === undefined) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'no herd to receive the ration' },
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
  const selectedLots: (typeof feedLots)[number][] = [];
  for (const component of requiredComponents) {
    const lot = feedLots.find(
      (candidate) =>
        candidate.productId === component &&
        !selectedLots.some((chosen) => chosen.id === candidate.id),
    );
    if (lot !== undefined) selectedLots.push(lot);
  }
  // Bounded on-card top-up lots for species whose card has a single line or
  // whose complete card is satisfied; never a cross-species or forbidden SKU.
  const lotCap = Math.max(4, requiredComponents.length + 2);
  for (const lot of feedLots) {
    if (selectedLots.length >= lotCap) break;
    if (selectedLots.some((chosen) => chosen.id === lot.id)) continue;
    if (!onRationCard.has(lot.productId)) continue;
    if (forbidden.some((component) => component === lot.productId)) continue;
    selectedLots.push(lot);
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
  let copperChecked = false;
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
    if (lot.productId !== 'mineral-mix' && lot.productId !== 'sheep-mineral') {
      continue;
    }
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
          note: risk.note,
          enablingTool: 'assess_copper_risk',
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
  if (!planChange) {
    return {
      ok: true,
      state,
      data: {
        consultationId,
        herdId: herd.id,
        suggestion: record.suggestion,
        confidence,
        rationId: null,
        components: [],
        feedValueCents: 0,
        copperChecked,
        enablingTool: consultEnablingTool(record),
      },
    };
  }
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
  const rationId = `RATION-${record.id}-${record.suggestion}`;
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
          minerals: {
            ...(candidate.minerals ?? {}),
            lastSupplementedYearIndex: state.clock.yearIndex,
            lastSupplementedDay: state.clock.day,
            // Deficiency flags clear only when the mineral tick actually has
            // supply; applying advice no longer erases them for free (NUT-M1).
          },
        }
      : candidate,
  );
  return {
    ok: true,
    state: markApplied({ ...state, inventory, livestock }),
    data: {
      consultationId,
      herdId: herd.id,
      suggestion: record.suggestion,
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
 * Purpose: keeps `resolve_second_opinion` a working recovery path for every
 * specialist that can emit `seek_second_opinion`, not only crop and nutrition.
 * Owner: consultation domain. Sync: mirrors SPECIALIST_TOPICS.
 */
const SECOND_OPINION_TOPICS: Readonly<
  Partial<Record<SpecialistId, ConsultTopic>>
> = {
  vet: 'health',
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
    SECOND_OPINION_TOPICS[target.specialistId] !== target.topic ||
    target.suggestion === undefined ||
    // A cleared opinion is final; an uncleared one may be re-resolved so a
    // weak second reply cannot permanently lock the consult (NUT-M4).
    target.secondOpinion?.cleared === true
  ) {
    return { ok: false, state, code: 'PRECONDITION_FAILED', data: { id } };
  }
  const source = adviceSource('extension_bulletin');
  let secondOpinion: NonNullable<ConsultationRecord['secondOpinion']>;
  if (secondId !== undefined && secondId !== id) {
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
        data: { id, secondId },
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
    const draw = uniform(
      seed,
      'consult.reliability',
      clock.day,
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
    secondOpinion = {
      sourceId: source.id,
      confidence,
      cleared: !source.sellsRecommendation && confidence >= clearanceBar,
    };
  }
  return {
    ok: true,
    state: withConsultations(
      state,
      requests.map((request) =>
        request.id === id ? { ...request, secondOpinion } : request,
      ),
    ),
    data: { id, costCents: 0 },
  };
}

/**
 * Next enabling tool a consult points the agent toward.
 * Purpose: turns a paid advisory request or reply into an actionable next step
 * without publishing hidden truth; health advice routes to the vet procedure,
 * nutrition advice routes to its ration/feed actions, and crop suggestions name
 * the real gated tool that must still be invoked.
 * Owner: consultation domain. Sync: must name a registered tool/action.
 */
export function consultEnablingTool(request: ConsultationRecord): string {
  if (request.topic === 'health') return 'manage_livestock action=call_vet';
  if (request.topic === 'nutrition') {
    // A paid nutrition reply is consumed by the ration/mineral actions, never
    // by a crop tool. Naming a spray/plan tool strands the advice until it
    // expires (NUT-H1). Both actions are registered and state-derived.
    return match(request.suggestion)
      .with(undefined, () => 'manage_consultation action=status')
      .with('treat', () => 'manage_consultation action=apply_advice')
      .with('change_plan', () => 'manage_consultation action=apply_advice')
      .with('investigate', () => 'manage_livestock action=feed')
      .with(
        'seek_second_opinion',
        () => 'manage_consultation action=resolve_second_opinion',
      )
      .with('no_action', () => 'none')
      .otherwise(() => 'manage_consultation action=status');
  }
  return match(request.suggestion)
    .with(undefined, () => 'manage_consultation action=status')
    .with('treat', () => 'spray_field')
    .with('change_plan', () => 'record_crop_plan')
    .with('investigate', () => 'scout_field')
    .with(
      'seek_second_opinion',
      () => 'manage_consultation action=resolve_second_opinion',
    )
    .with('no_action', () => 'none')
    .otherwise(() => 'manage_consultation action=status');
}

/**
 * Whether a resolved reply is still fresh enough to gate a decision.
 * Purpose: keeps stale advice out of downstream gates and names the rebooking
 * tool. Owner: consultation domain. Sync: legacy records without an expiry
 * stay fresh so older snapshots remain valid.
 */
export function consultationIsFresh(
  request: ConsultationRecord,
  current: { readonly yearIndex: number; readonly day: number },
): boolean {
  if (
    request.expiresYearIndex === undefined ||
    request.expiresDay === undefined
  ) {
    return true;
  }
  return infoNotExpired(
    {
      expiresYearIndex: request.expiresYearIndex,
      expiresDay: request.expiresDay,
    },
    current,
  );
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
 * Latest resolved union-rep labour advice with its state-derived freshness.
 * Purpose: gives a paid labour consult one authority for wage gates and readouts.
 * Owner: consultation domain. Sync: derived only from persisted records and the
 * run clock; legacy records without an expiry stay fresh for snapshot safety.
 */
export function unionRepLabourAdvice(state: FarmState):
  | {
      readonly id: string;
      readonly confidence: number;
      readonly suggestion: ConsultSuggestion;
      readonly stale: boolean;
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
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const arrival = {
    yearIndex: latest.arrivalYearIndex,
    day: latest.arrivalDay,
  };
  const expires =
    latest.expiresYearIndex === undefined || latest.expiresDay === undefined
      ? addInfoDays(arrival, STALE_ADVICE_DAYS)
      : { yearIndex: latest.expiresYearIndex, day: latest.expiresDay };
  return {
    id: latest.id,
    confidence: latest.confidence ?? 0,
    suggestion: latest.suggestion,
    stale: now >= expires.yearIndex * 365 + expires.day,
  };
}

/**
 * Wage decision gate derived from the latest union-rep labour advice.
 * Purpose: converts a poor or stale paid reply into a real payroll block instead
 * of a stored label, without touching any caller-supplied wage amount.
 * Owner: consultation domain. Sync: absent advice is neutral; every block names
 * the rebooking tool `manage_consultation`.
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
  if (advice.suggestion === 'seek_second_opinion' || advice.confidence < 0.6) {
    return {
      code: 'BELOW_ACTION_THRESHOLD',
      enablingTool: 'manage_consultation',
      reason: `union-rep advice ${advice.id} advises verification before setting wages`,
      consultId: advice.id,
    };
  }
  return null;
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
  return {
    id: latest.id,
    verdict:
      latest.contractReview ??
      contractReviewVerdict(latest.confidence, latest.suggestion),
    stale: !consultationIsFresh(latest, state.clock),
  };
}

/**
 * Sale/contract gate derived from the latest paid contract review.
 * Purpose: makes a poor legal draw change a real outcome instead of only a
 * stored string. Owner: consultation domain. Sync: absent advice is neutral;
 * stale advice and a blocked verdict both name `manage_consultation`.
 */
export function contractReviewBlock(state: FarmState): {
  readonly code: 'CONTRACT_REVIEW_REQUIRED' | 'CONSULT_STALE';
  readonly enablingTool: 'manage_consultation';
  readonly reason: string;
} | null {
  const review = contractReviewFor(state);
  if (review === undefined) return null;
  if (review.stale) {
    return {
      code: 'CONSULT_STALE',
      enablingTool: 'manage_consultation',
      reason: `contract review ${review.id} is stale; rebook before relying on it`,
    };
  }
  if (review.verdict === 'blocked') {
    return {
      code: 'CONTRACT_REVIEW_REQUIRED',
      enablingTool: 'manage_consultation',
      reason: `contract review ${review.id} advises verification before settling`,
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
      }
    | undefined;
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
          },
        }),
  });
  const pending = requests
    .filter((request) => request.suggestion === undefined)
    .map((request): ConsultationAlert => {
      const arrived =
        now >= request.arrivalYearIndex * 365 + request.arrivalDay;
      const enablingTool = consultEnablingTool(request);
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
      const enablingTool = consultEnablingTool(request);
      return {
        id: `consult:${request.id}:advice`,
        kind: 'event',
        message: `${request.specialistId} consult ${request.id} advises ${request.suggestion}; enabling tool ${enablingTool}${request.conflictOfInterest ? ' (conflict disclosed)' : ''}`,
        severity: 'medium',
        enablingTool,
        suggestion: request.suggestion,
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
  return [...pending, ...advice, ...expired];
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
    data: { id, costCents: refundable ? feeCents : 0 },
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

/** State-derived agronomist standing, band and multipliers for agent readouts. */
export function cropConsultantStanding(state: FarmState): {
  readonly score: number;
  readonly band: string;
  readonly price: number;
  readonly terms: number;
} {
  const score = getReputationScore(state, COUNTERPARTY.agronomist);
  return {
    ...counterpartyReputationMultipliers(state, COUNTERPARTY.agronomist),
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
          applications.includes(request.deliverable.documentKey),
      )
      .map((request) => request.deliverable?.documentKey)
      .filter((key): key is string => key !== undefined),
  );
}

/** Resolves a caller-supplied projection artifact id against persisted truth. */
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
    // A prior year's projection cannot satisfy this year's package (LEND-13).
    request.deliverable.basisYearIndex !== state.clock.yearIndex
  ) {
    return null;
  }
  return { consultId, quality: request.deliverable.quality };
}
