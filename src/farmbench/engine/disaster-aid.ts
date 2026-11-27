/** Event-linked feed and grazing disaster aid with a 30-day notice clock. */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { claimNoticeMet } from './non-crop-insurance.ts';
import type { FarmState } from './state/types.ts';

/** Disaster-aid kinds supported by this module. */
export const DISASTER_AID_KINDS = ['feed', 'grazing'] as const;
/** Named disaster-aid kind variant used across disaster aid state. */
export type DisasterAidKind = (typeof DISASTER_AID_KINDS)[number];

/** Catalog event ids that can trigger feed or grazing aid. */
export const FORAGE_DISASTER_EVENTS = [
  'drought',
  'flood',
  'winter_storm',
  'forage_failure',
  'heat_wave',
  'cold_snap',
] as const;

/** Provisional per-acre payment rates (cents), awaiting source calibration. */
export const DISASTER_AID_RATES_CENTS: Readonly<
  Record<DisasterAidKind, number>
> = {
  feed: 12_000,
  grazing: 6_000,
};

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

/** A state-backed filing that anchors a claim to a real reported loss. */
export interface AidFiling {
  readonly eventId: string;
  readonly yearIndex: number;
  readonly lossDay: number;
  readonly acres: number;
  readonly documents: readonly string[];
}

type AidFilingState = FarmState & {
  readonly extendedSystems?: FarmState['extendedSystems'] & {
    readonly aidFilings?: readonly AidFiling[];
  };
};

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
  const filings = [
    ...existing.filter(
      (entry) =>
        !(
          entry.eventId === filing.eventId &&
          entry.yearIndex === filing.yearIndex
        ),
    ),
    filing,
  ].slice(-24);
  return {
    ...state,
    extendedSystems: { ...(extended ?? {}), aidFilings: filings },
  } as FarmState;
}

/** Maximum acres that exist on the farm, derived from field state. */
export function farmAcreageForAid(state: FarmState): number {
  return state.fields.reduce(
    (total, field) =>
      total +
      Math.max(0, field.acres ?? 0) +
      Math.max(0, field.pastureAcres ?? 0),
    0,
  );
}

/** Structured input for a feed or grazing disaster-aid claim. */
export interface DisasterAidInput {
  readonly kind: DisasterAidKind;
  readonly eventId: string;
  readonly lossDay: number;
  readonly reportedDay: number;
  readonly acres: number;
  readonly maxAcres?: number;
  readonly filedDocuments: readonly string[];
  readonly requiredDocuments: readonly string[];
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
    | 'FUNDS_EXHAUSTED';
  readonly paymentCents: number;
  readonly poolRemainingCents: number;
  readonly dueDay: number;
}

// @lat: [[information-programs#Programs]]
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
  const event = state.events.find(
    (candidate) =>
      candidate.eventId === input.eventId &&
      candidate.yearIndex === state.clock.yearIndex,
  );
  const lossTick =
    state.clock.ticks - (state.clock.day - input.lossDay) * PHASES_PER_DAY;
  const lossDayStart =
    lossTick -
    (((lossTick % PHASES_PER_DAY) + PHASES_PER_DAY) % PHASES_PER_DAY);
  const lossDayEnd = lossDayStart + PHASES_PER_DAY - 1;
  const active =
    event !== undefined &&
    event.startTick <= lossDayEnd &&
    event.expiresAtTick >= lossDayStart;
  if (
    !active ||
    !(FORAGE_DISASTER_EVENTS as readonly string[]).includes(input.eventId)
  ) {
    return {
      eligible: false,
      code: 'UNLINKED_EVENT',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  if (
    !claimNoticeMet(input.lossDay, input.reportedDay, DISASTER_AID_NOTICE_DAYS)
  ) {
    return {
      eligible: false,
      code: 'LATE_NOTICE',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  const unknown = input.filedDocuments.filter(
    (documentId) =>
      !(DISASTER_AID_DOCUMENT_IDS as readonly string[]).includes(documentId),
  );
  const missing = input.requiredDocuments.filter(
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
  const filing = aidFilingFor(state, input.eventId, state.clock.yearIndex);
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
  const requested = Math.round(
    input.acres * DISASTER_AID_RATES_CENTS[input.kind],
  );
  const paymentCents = Math.min(requested, Math.max(0, poolRemainingCents));
  if (paymentCents <= 0) {
    return {
      eligible: false,
      code: 'FUNDS_EXHAUSTED',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  return {
    eligible: true,
    code: 'OK',
    paymentCents,
    poolRemainingCents: poolRemainingCents - paymentCents,
    dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS),
  };
}
