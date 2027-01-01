/** Event-linked feed and grazing disaster aid with a 30-day notice clock. */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { claimNoticeMet } from './non-crop-insurance.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[information-programs#Information, programs, and insurance#Programs]]
/** Disaster-aid kinds supported by this module. */
export const DISASTER_AID_KINDS = ['feed', 'grazing'] as const;
/** Named disaster-aid kind variant used across disaster aid state. */
export type DisasterAidKind = (typeof DISASTER_AID_KINDS)[number];

/** Catalog event ids that can trigger feed or grazing aid. */
export const FORAGE_DISASTER_EVENTS = [
  'drought',
  'severe_drought',
  'flood',
  'winter_storm',
  'forage_failure',
  'heat_wave',
  'heat_dome',
  'cold_snap',
] as const;

/** Provisional per-acre payment rates (cents), awaiting source calibration. */
export const DISASTER_AID_RATES_CENTS: Readonly<
  Record<DisasterAidKind, number>
> = {
  feed: 12_000,
  grazing: 6_000,
};

/** Highest per-acre rate, used as the shared per-event recovery ceiling. */
export const DISASTER_AID_MAX_RATE_CENTS = Math.max(
  ...Object.values(DISASTER_AID_RATES_CENTS),
);

/** Provisional fund pools (cents) by aid kind. */
export const DISASTER_AID_POOLS_CENTS: Readonly<
  Record<DisasterAidKind, number>
> = {
  feed: 3_000_000,
  grazing: 1_500_000,
};

/** Notice window: a loss must be reported within 30 days. */
export const DISASTER_AID_NOTICE_DAYS = 30;

/** Semantic document ids accepted by the aid workflow. */
export const DISASTER_AID_DOCUMENT_IDS = [
  'feed_inventory',
  'pasture_records',
  'loss_evidence',
] as const;

/** Provisional reimbursement lag in days. */
export const DISASTER_AID_LAG_DAYS = 45;

/** Documents the aid program requires for every claim. */
export const REQUIRED_AID_DOCUMENTS: readonly string[] = [
  ...DISASTER_AID_DOCUMENT_IDS,
];

/** Player-readable name and the engine record that backs each aid document. */
export const DISASTER_AID_DOCUMENT_SOURCES: Readonly<
  Record<string, { readonly label: string; readonly source: string }>
> = {
  feed_inventory: {
    label: 'Feed inventory',
    source: 'feed and forage inventory lots',
  },
  pasture_records: {
    label: 'Pasture records',
    source: 'paddock rotation records',
  },
  loss_evidence: {
    label: 'Loss evidence',
    source: 'active disaster event record',
  },
};

/** Label and engine source for one aid document id, when one is published. */
export function aidDocumentSource(
  documentId: string,
): { readonly label: string; readonly source: string } | undefined {
  return DISASTER_AID_DOCUMENT_SOURCES[documentId];
}

/** A state-backed filing that anchors a claim to a real reported loss. */
export interface AidFiling {
  readonly eventId: string;
  readonly yearIndex: number;
  readonly lossDay: number;
  /** Day the filing was recorded; the notice clock runs from loss to filed. */
  readonly filedDay?: number;
  readonly acres: number;
  readonly documents: readonly string[];
}

type AidFilingState = FarmState & {
  readonly extendedSystems?: FarmState['extendedSystems'] & {
    readonly aidFilings?: readonly AidFiling[];
  };
};

/** Stable per-event key that prevents duplicate disaster claims in one year. */
export function disasterAidDedupeKey(
  eventId: string,
  yearIndex: number,
): string {
  return `disaster_aid:${encodeURIComponent(eventId)}:${yearIndex}`;
}

/** Reads the state-backed filings for an event, defensively. */
export function aidFilingFor(
  state: FarmState,
  eventId: string,
  yearIndex: number,
): AidFiling | undefined {
  const filings = (state as AidFilingState).extendedSystems?.aidFilings;
  return filings?.find(
    (filing) => filing.eventId === eventId && filing.yearIndex === yearIndex,
  );
}

/** Records a state-backed aid filing (bounded to 24 entries). */
export function recordAidFiling(
  state: FarmState,
  filing: AidFiling,
): FarmState {
  const extended = (state as AidFilingState).extendedSystems;
  const existing = extended?.aidFilings ?? [];
  const recorded: AidFiling = {
    ...filing,
    filedDay: filing.filedDay ?? state.clock.day,
  };
  const prior = existing.find(
    (entry) =>
      entry.eventId === recorded.eventId &&
      entry.yearIndex === recorded.yearIndex,
  );
  let next: AidFiling = recorded;
  if (prior !== undefined) {
    // A paid claim fixes the recorded loss and filing days; later re-filings
    // can never rewrite evidence the settlement already priced.
    if (
      (state.programsState?.applications ?? []).includes(
        disasterAidDedupeKey(recorded.eventId, recorded.yearIndex),
      )
    ) {
      return state;
    }
    const priorFiledDay =
      prior.filedDay ?? recorded.filedDay ?? state.clock.day;
    const earliestFiledDay = Math.min(
      priorFiledDay,
      recorded.filedDay ?? state.clock.day,
    );
    if (earliestFiledDay - recorded.lossDay < priorFiledDay - prior.lossDay) {
      return state;
    }
    next = { ...recorded, filedDay: earliestFiledDay };
  }
  const filings = [
    ...existing.filter(
      (entry) =>
        !(entry.eventId === next.eventId && entry.yearIndex === next.yearIndex),
    ),
    next,
  ].slice(-24);
  return {
    ...state,
    extendedSystems: { ...(extended ?? {}), aidFilings: filings },
  } as FarmState;
}

/** Maximum acres that exist on the farm, derived from field state. */
export function farmAcreageForAid(state: FarmState): number {
  // `pastureAcres` is a subset of a grazing field's area, not extra land: the
  // aid cap is the larger of the two, never their sum.
  return state.fields.reduce(
    (total, field) =>
      total + Math.max(0, field.acres ?? 0, field.pastureAcres ?? 0),
    0,
  );
}

function eventCoversLossDay(
  state: FarmState,
  eventId: string,
  day: number,
  yearIndex: number,
): boolean {
  const event = state.events.find(
    (candidate) =>
      candidate.eventId === eventId && candidate.yearIndex === yearIndex,
  );
  if (
    event === undefined ||
    !(FORAGE_DISASTER_EVENTS as readonly string[]).includes(eventId)
  ) {
    return false;
  }
  const tick = state.clock.ticks - (state.clock.day - day) * PHASES_PER_DAY;
  const dayStart =
    tick - (((tick % PHASES_PER_DAY) + PHASES_PER_DAY) % PHASES_PER_DAY);
  return (
    event.startTick <= dayStart + PHASES_PER_DAY - 1 &&
    event.expiresAtTick >= dayStart
  );
}

/** True when a qualifying event covers the claimed loss day. */
export function disasterEventActiveOnDay(
  state: FarmState,
  eventId: string,
  day: number,
): boolean {
  return eventCoversLossDay(state, eventId, day, state.clock.yearIndex);
}

/** Persisted key for total disaster recovery on one event and year. */
export function disasterRecoveryKey(
  eventId: string,
  _fieldId: string | undefined,
  yearIndex: number,
): string {
  return `disaster_recovery:${encodeURIComponent(eventId)}:farm:${yearIndex}`;
}

export function insuredRecoveryCentsForEvent(
  state: FarmState,
  eventId: string,
  fieldId: string | undefined,
  yearIndex: number,
): number {
  let total = 0;
  for (const policy of state.insurance?.policies ?? []) {
    if (
      policy.settledYear !== yearIndex ||
      policy.claimYearIndex !== yearIndex
    ) {
      continue;
    }
    const settled = policy.settledCents ?? 0;
    if (!Number.isSafeInteger(settled) || settled <= 0) continue;
    if (fieldId !== undefined && !policy.fields.includes(fieldId)) continue;
    if (
      policy.claimLossDay === undefined ||
      !eventCoversLossDay(state, eventId, policy.claimLossDay, yearIndex)
    ) {
      continue;
    }
    total += settled;
  }
  return total;
}

function storedAidRecoveryCents(state: FarmState, recoveryKey: string): number {
  const value = state.programsState?.funds?.[recoveryKey];
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

/** Prior aid and indemnity cents recovered on one event, field and year. */
export function disasterRecoveryPaidCents(
  state: FarmState,
  eventId: string,
  fieldId: string | undefined,
  yearIndex: number,
): number {
  return (
    storedAidRecoveryCents(
      state,
      disasterRecoveryKey(eventId, fieldId, yearIndex),
    ) + insuredRecoveryCentsForEvent(state, eventId, fieldId, yearIndex)
  );
}

export function disasterRecoveryCapCents(acres: number): number {
  return Math.round(acres * DISASTER_AID_MAX_RATE_CENTS);
}

export function aidRequiredDocuments(kind: DisasterAidKind): readonly string[] {
  return [
    kind === 'feed' ? 'feed_inventory' : 'pasture_records',
    'loss_evidence',
  ];
}

export function disasterAidPoolRemaining(
  state: FarmState,
  kind: DisasterAidKind,
): number {
  const value = state.programsState?.funds?.[`${kind}_disaster`];
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : DISASTER_AID_POOLS_CENTS[kind];
}

export interface DisasterAidStatusRow {
  readonly eventId: string;
  readonly documents: readonly string[];
  readonly requiredDocuments: readonly string[];
  readonly acres: number;
  readonly lossDay: number;
  readonly maxAcres: number;
  readonly poolRemainingCents: number;
  readonly priorRecoveryCents: number;
  readonly recoveryCapCents: number;
  readonly daysToNoticeDeadline: number;
  readonly claimed: boolean;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
export function disasterAidStatus(
  state: FarmState,
  kind: DisasterAidKind,
): {
  readonly kind: DisasterAidKind;
  readonly events: readonly DisasterAidStatusRow[];
  readonly poolRemainingCents: number;
  readonly requiredDocuments: readonly string[];
  readonly maxAcres: number;
  readonly enablingTool: 'file_disaster_aid_documents';
} {
  const yearIndex = state.clock.yearIndex;
  const requiredDocuments = aidRequiredDocuments(kind);
  const poolRemainingCents = disasterAidPoolRemaining(state, kind);
  const maxAcres = farmAcreageForAid(state);
  const applications = state.programsState?.applications ?? [];
  const events = state.events.flatMap((event) => {
    if (event.yearIndex !== yearIndex) {
      return [];
    }
    // The filed loss day, not the readout day, decides whether the event
    // window covers the loss — the same anchor evaluateDisasterAid uses.
    const filing = aidFilingFor(state, event.eventId, yearIndex);
    if (
      filing === undefined ||
      requiredDocuments.some((document) => !filing.documents.includes(document))
    ) {
      return [];
    }
    if (!disasterEventActiveOnDay(state, event.eventId, filing.lossDay)) {
      return [];
    }
    const encodedEvent = encodeURIComponent(event.eventId);
    return [
      {
        eventId: event.eventId,
        documents: filing.documents,
        requiredDocuments,
        acres: filing.acres,
        lossDay: filing.lossDay,
        maxAcres,
        poolRemainingCents,
        priorRecoveryCents: disasterRecoveryPaidCents(
          state,
          event.eventId,
          undefined,
          yearIndex,
        ),
        recoveryCapCents: disasterRecoveryCapCents(filing.acres),
        daysToNoticeDeadline: Math.max(
          0,
          DISASTER_AID_NOTICE_DAYS - (state.clock.day - filing.lossDay),
        ),
        claimed: applications.some(
          (application) =>
            application.startsWith('disaster_aid:') &&
            application.includes(`:${encodedEvent}:`),
        ),
      },
    ];
  });
  return {
    kind,
    events,
    poolRemainingCents,
    requiredDocuments,
    maxAcres,
    enablingTool: 'file_disaster_aid_documents',
  };
}

/** Structured input for a feed or grazing disaster-aid claim. */
export interface DisasterAidInput {
  readonly kind: DisasterAidKind;
  readonly eventId: string;
  readonly lossDay: number;
  readonly reportedDay: number;
  readonly acres: number;
  readonly maxAcres?: number;
  readonly fieldId?: string | undefined;
  readonly filedDocuments: readonly string[];
  /** Ignored: the required set is derived from `kind`, never trusted from callers. */
  readonly requiredDocuments?: readonly string[];
}

/** Eligibility result for a disaster-aid claim. */
export interface DisasterAidDecision {
  readonly eligible: boolean;
  readonly code:
    | 'OK'
    | 'UNLINKED_EVENT'
    | 'LATE_NOTICE'
    | 'MISSING_DOCUMENT'
    | 'UNVERIFIED_DOCUMENT'
    | 'INVALID_ACRES'
    | 'INVALID_LOSS'
    | 'NO_FILING'
    | 'RECOVERY_CAP_EXCEEDED'
    | 'FUNDS_EXHAUSTED';
  readonly paymentCents: number;
  readonly poolRemainingCents: number;
  readonly dueDay: number;
  /** Persisted day the claim was filed; the notice window is measured to it. */
  readonly filedDay?: number;
  readonly recoveryKey?: string;
  readonly priorRecoveryCents?: number;
  readonly recoveryCapCents?: number;
}

/** Checks event linkage, the 30-day notice clock, documents and acres. */
export function evaluateDisasterAid(
  state: FarmState,
  input: DisasterAidInput,
  poolRemainingCents: number,
): DisasterAidDecision {
  for (const day of [input.lossDay, input.reportedDay]) {
    if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
      throw new RangeError('disaster-aid days must be integers from 1 to 365');
    }
  }
  // The state-backed filing owns the loss day and the day it was filed; the
  // request only supplies hints. The notice window is measured from the
  // persisted loss to the persisted filing day, never from caller days.
  const filing = aidFilingFor(state, input.eventId, state.clock.yearIndex);
  const lossDay = filing?.lossDay ?? input.lossDay;
  const filedDay = filing?.filedDay ?? input.reportedDay;
  if (!Number.isSafeInteger(lossDay) || lossDay < 1 || lossDay > 365) {
    throw new RangeError('disaster-aid days must be integers from 1 to 365');
  }
  if (filing !== undefined && lossDay > state.clock.day) {
    throw new RangeError('the loss day cannot be later than the clock');
  }
  if (!disasterEventActiveOnDay(state, input.eventId, lossDay)) {
    return {
      eligible: false,
      code: 'UNLINKED_EVENT',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  if (!claimNoticeMet(lossDay, filedDay, DISASTER_AID_NOTICE_DAYS)) {
    return {
      eligible: false,
      code: 'LATE_NOTICE',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
      filedDay,
    };
  }
  const unknown = input.filedDocuments.filter(
    (documentId) =>
      !(DISASTER_AID_DOCUMENT_IDS as readonly string[]).includes(documentId),
  );
  // The aid kind owns the required document set. A caller-supplied
  // `requiredDocuments` list is a hint that must never shrink the gate, so a
  // direct engine call cannot self-attest an incomplete filing into payment.
  const requiredDocuments = aidRequiredDocuments(input.kind);
  const missing = requiredDocuments.filter(
    (documentId) => !input.filedDocuments.includes(documentId),
  );
  if (unknown.length > 0 || missing.length > 0) {
    return {
      eligible: false,
      code: 'MISSING_DOCUMENT',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  // A filed claim must agree with the state-backed record: caller-supplied
  // documents, loss day and acres are hints, never the source of truth.
  if (filing !== undefined) {
    const unfiled = filing.documents.filter(
      (documentId) => !input.filedDocuments.includes(documentId),
    );
    const added = input.filedDocuments.filter(
      (documentId) => !filing.documents.includes(documentId),
    );
    if (unfiled.length > 0 || added.length > 0) {
      return {
        eligible: false,
        code: 'UNVERIFIED_DOCUMENT',
        paymentCents: 0,
        poolRemainingCents,
        dueDay: input.reportedDay,
      };
    }
    if (
      filing.lossDay !== input.lossDay ||
      input.acres !== filing.acres ||
      input.acres > farmAcreageForAid(state)
    ) {
      return {
        eligible: false,
        code: 'INVALID_LOSS',
        paymentCents: 0,
        poolRemainingCents,
        dueDay: input.reportedDay,
      };
    }
  }
  if (
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    (input.maxAcres !== undefined && input.acres > input.maxAcres) ||
    input.acres > farmAcreageForAid(state)
  ) {
    return {
      eligible: false,
      code: 'INVALID_ACRES',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  if (filing === undefined) {
    return {
      eligible: false,
      code: 'NO_FILING',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  const recoveryKey = disasterRecoveryKey(
    input.eventId,
    undefined,
    state.clock.yearIndex,
  );
  const priorAidCents = storedAidRecoveryCents(state, recoveryKey);
  const priorRecoveryCents = disasterRecoveryPaidCents(
    state,
    input.eventId,
    undefined,
    state.clock.yearIndex,
  );
  const recoveryCapCents = disasterRecoveryCapCents(input.acres);
  const remainingRecovery = Math.max(0, recoveryCapCents - priorRecoveryCents);
  if (remainingRecovery <= 0) {
    return {
      eligible: false,
      code: 'RECOVERY_CAP_EXCEEDED',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
      recoveryKey,
      priorRecoveryCents: priorAidCents,
      recoveryCapCents,
    };
  }
  const requested = Math.round(
    input.acres * DISASTER_AID_RATES_CENTS[input.kind],
  );
  const paymentCents = Math.min(
    requested,
    Math.max(0, poolRemainingCents),
    remainingRecovery,
  );
  if (paymentCents <= 0) {
    return {
      eligible: false,
      code: 'FUNDS_EXHAUSTED',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
      recoveryKey,
      priorRecoveryCents: priorAidCents,
      recoveryCapCents,
    };
  }
  return {
    eligible: true,
    code: 'OK',
    paymentCents,
    poolRemainingCents: poolRemainingCents - paymentCents,
    dueDay: input.reportedDay + DISASTER_AID_LAG_DAYS,
    filedDay,
    recoveryKey,
    priorRecoveryCents: priorAidCents,
    recoveryCapCents,
  };
}
