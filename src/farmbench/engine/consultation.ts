/**
 * Paid professional consultations with realistic reply latency.
 *
 * A specialist has a fee, a response delay, a reliability and an optional
 * bias. The reply is a noisy, bounded suggestion generated from the brief —
 * never hidden farm truth. With no consultation seam, every read is empty.
 */
// @lat: [[information-programs#Professional consultations]]
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { addInfoDays } from './info-state.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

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

/** Bounded number of retained consultations. */
export const MAX_CONSULTATIONS = 24;
/** Per-run cap on consults from one specialist (no free omniscience). */
export const MAX_CONSULTS_PER_SPECIALIST = 6;
/** Minimum free-text brief length for a useful answer. */
export const MIN_BRIEF_CHARS = 12;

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

/** Books a paid consult; the reply arrives after the specialist's lag. */
export function requestConsultation(
  state: FarmState,
  specialistId: string,
  topic: string,
  brief: string,
  clock: SimClock,
): ConsultationResult {
  if (!isSpecialistId(specialistId)) {
    return { ok: false, state, code: 'UNKNOWN_PRODUCT' };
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
  const trimmed = brief.trim();
  if (trimmed.length < MIN_BRIEF_CHARS) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const requests = consultationsFor(state);
  if (requests.length >= MAX_CONSULTATIONS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (
    requests.filter((item) => item.specialistId === specialistId).length >=
    MAX_CONSULTS_PER_SPECIALIST
  ) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const specialist = SPECIALISTS[specialistId];
  if (state.finance.cashCents < specialist.costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const arrival = addInfoDays(
    { yearIndex: clock.yearIndex, day: clock.day },
    specialist.lagDays,
  );
  // Brief quality rewards detail; it amplifies the specialist's accuracy.
  const briefQuality = Math.min(1, Math.max(0.5, 0.6 + trimmed.length / 200));
  const record: ConsultationRecord = {
    id: `CONSULT-${clock.yearIndex}-${clock.day}-${requests.length}`,
    specialistId,
    topic: topic as ConsultTopic,
    brief: trimmed.slice(0, 500),
    costCents: specialist.costCents,
    requestedYearIndex: clock.yearIndex,
    requestedDay: clock.day,
    arrivalYearIndex: arrival.yearIndex,
    arrivalDay: arrival.day,
    briefQuality,
    conflictOfInterest: specialist.conflict,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Consultation: ${specialist.label}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: specialist.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: specialist.costCents,
      },
    ],
  );
  return {
    ok: true,
    state: {
      ...withConsultations(state, [...requests, record]),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { id: record.id, costCents: specialist.costCents },
  };
}

/**
 * Resolves due replies on the `consult.reliability` stream. The suggestion
 * and confidence are noisy functions of the brief and the specialist's
 * published accuracy/bias — hidden farm truth is never published directly.
 */
export function advanceConsultationNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const requests = consultationsFor(state);
  if (requests.length === 0) return state;
  const now = clock.yearIndex * 365 + clock.day;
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
    const confidence = Math.max(
      0.3,
      Math.min(
        1,
        Math.round((skill - specialist.bias + (draw - 0.5) * 0.2) * 1000) /
          1000,
      ),
    );
    // A low-confidence or biased reply recommends verification; a high one
    // picks a concrete action from the closed vocabulary.
    const index = Math.floor(draw * CONSULT_SUGGESTIONS.length);
    const suggestion: ConsultSuggestion =
      confidence < 0.6 || specialist.conflict
        ? 'seek_second_opinion'
        : (CONSULT_SUGGESTIONS[index] ?? 'investigate');
    return { ...request, confidence, suggestion };
  });
  if (!changed) return state;
  const due = resolved.filter(
    (request) =>
      request.suggestion !== undefined &&
      requests.find((old) => old.id === request.id)?.suggestion === undefined,
  );
  return {
    ...withConsultations(state, resolved),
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
}

/** Outstanding and ready consultations for the agent. */
export function consultationAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const now = state.clock.yearIndex * 365 + state.clock.day;
  return consultationsFor(state)
    .filter((request) => request.suggestion === undefined)
    .map((request) => {
      const arrived =
        now >= request.arrivalYearIndex * 365 + request.arrivalDay;
      return {
        id: `consult:${request.id}`,
        kind: 'event' as const,
        message: arrived
          ? `Consult reply pending from ${request.specialistId}`
          : `Consult requested from ${request.specialistId}`,
        severity: arrived ? ('medium' as const) : ('low' as const),
      };
    });
}
