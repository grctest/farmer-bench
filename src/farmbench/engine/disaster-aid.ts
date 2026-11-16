/** Event-linked feed and grazing disaster aid with a 30-day notice clock. */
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

/** Provisional reimbursement lag in days. */
export const DISASTER_AID_LAG_DAYS = 45;

/** Structured input for a feed or grazing disaster-aid claim. */
export interface DisasterAidInput {
  readonly kind: DisasterAidKind;
  readonly eventId: string;
  readonly lossDay: number;
  readonly reportedDay: number;
  readonly acres: number;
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
    | 'INVALID_ACRES';
  readonly paymentCents: number;
  readonly poolRemainingCents: number;
  readonly dueDay: number;
}

/** Checks event linkage, the 30-day notice clock, documents and acres. */
export function evaluateDisasterAid(
  state: FarmState,
  input: DisasterAidInput,
  poolRemainingCents: number,
): DisasterAidDecision {
  const event = state.events.find(
    (candidate) =>
      candidate.eventId === input.eventId &&
      candidate.yearIndex === state.clock.yearIndex,
  );
  if (
    event === undefined ||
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
  const missing = input.requiredDocuments.filter(
    (documentId) => !input.filedDocuments.includes(documentId),
  );
  if (missing.length > 0) {
    return {
      eligible: false,
      code: 'MISSING_DOCUMENT',
      paymentCents: 0,
      poolRemainingCents,
      dueDay: input.reportedDay,
    };
  }
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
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
  return {
    eligible: paymentCents > 0,
    code: 'OK',
    paymentCents,
    poolRemainingCents: poolRemainingCents - paymentCents,
    dueDay: input.reportedDay + DISASTER_AID_LAG_DAYS,
  };
}
