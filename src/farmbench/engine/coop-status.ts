/**
 * Single derived co-op status view shared by the observation block and the
 * `get_coop_status` tool, so the two readers cannot disagree on patronage due,
 * delivery volume, standing, cooldown or pre-delivery premium eligibility.
 */
import { getBuyerStanding } from './buyer-standing.ts';
import {
  COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
  COOP_PREMIUM_NEIGHBOUR_BAND,
} from './community.ts';
import {
  COOP_CALL_DEFERRAL_CAP,
  COOP_DELIVERY_BUYER_ID,
  COOP_EQUITY_HAIRCUT_PCT,
  COOP_REJOIN_COOLDOWN_DAYS,
  coopCallDeferrals,
  coopDaysSinceDeparture,
  coopEquityValueCents,
} from './coop.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  coopMembershipActive,
  coopPatronageCents,
} from './coop-system.ts';
import type { FarmState } from './state/types.ts';

/**
 * The one scheduled co-op capital call a member is being asked to answer, with
 * the deferral count already spent against it. Purpose: an agent can see the
 * amount, the due date and the remaining chances without reading the raw
 * scheduled row. Owner: co-op status.
 */
export interface CoopOutstandingCallView {
  readonly callId: string;
  readonly amountCents: number;
  readonly dueDay: number;
  readonly dueYearIndex: number;
  readonly deferrals: number;
  readonly deferralCap: number;
}

/** Reads the outstanding call from state, or undefined when none is open. */
export function coopOutstandingCallView(
  state: FarmState,
): CoopOutstandingCallView | undefined {
  const item = state.scheduled.find(
    (candidate) =>
      candidate.kind === COOP_CAPITAL_CALL_KIND &&
      (candidate.amountCents ?? 0) > 0,
  );
  if (item === undefined) return undefined;
  return {
    callId: item.id,
    amountCents: item.amountCents ?? 0,
    dueDay: item.dueDay,
    dueYearIndex: item.dueYearIndex ?? state.clock.yearIndex,
    deferrals: coopCallDeferrals(state, item.id),
    deferralCap: COOP_CALL_DEFERRAL_CAP,
  };
}

/** Derived co-op member view; never includes caller-supplied values. */
export interface CoopStatusView {
  readonly active: boolean;
  readonly equityCents: number;
  readonly valueCents: number;
  readonly haircutPct: number;
  readonly membershipShares: number;
  readonly cashPatronageCents: number;
  readonly capitalCallCents: number;
  readonly lastPatronageYearIndex?: number;
  readonly patronageDueCents: number;
  readonly deliveredBushels: number;
  readonly patronizedBushels: number;
  readonly standing: number;
  readonly band: string;
  readonly communityTermsMultiplier: number;
  readonly cooldownDaysRemaining: number;
  readonly premiumEligible: boolean;
  readonly premiumThresholdBand: string;
  readonly premiumThresholdStanding: number;
  readonly outstandingCall?: CoopOutstandingCallView;
  readonly leftYearIndex?: number;
  readonly leftDay?: number;
  readonly failedYearIndex?: number;
}

/** Builds the derived co-op view, or undefined for a farm with no seam. */
export function coopStatusView(state: FarmState): CoopStatusView | undefined {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return undefined;
  const coopStanding = getBuyerStanding(state, COOP_DELIVERY_BUYER_ID);
  const outstandingCall = coopOutstandingCallView(state);
  const sinceDeparture = coopDaysSinceDeparture(state);
  const equityCents = Math.max(0, Math.round(coop.equityCents ?? 0));
  const deliveredBushels = Math.max(0, coop.deliveredBushels ?? 0);
  const patronizedBushels = Math.max(0, coop.patronizedBushels ?? 0);
  return {
    active: coopMembershipActive(state),
    equityCents,
    valueCents: coopEquityValueCents(equityCents, COOP_EQUITY_HAIRCUT_PCT),
    haircutPct: COOP_EQUITY_HAIRCUT_PCT,
    membershipShares: coop.membershipShares ?? 0,
    cashPatronageCents: coop.cashPatronageCents ?? 0,
    capitalCallCents: coop.capitalCallCents ?? 0,
    ...(coop.lastPatronageYearIndex === undefined
      ? {}
      : { lastPatronageYearIndex: coop.lastPatronageYearIndex }),
    patronageDueCents: coopPatronageCents(
      Math.max(0, deliveredBushels - patronizedBushels),
    ),
    deliveredBushels,
    patronizedBushels,
    standing: coopStanding.score,
    band: coopStanding.band,
    communityTermsMultiplier: coopStanding.termsMultiplier,
    cooldownDaysRemaining:
      sinceDeparture === null
        ? 0
        : Math.max(0, COOP_REJOIN_COOLDOWN_DAYS - sinceDeparture),
    // The delivery premium is earned at the one standing authority the
    // deliver_to_coop result checks, so the pre-sale read cannot promise a
    // premium the sale refuses, and a missed booking reaches this gate.
    premiumEligible: coopStanding.score >= COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
    premiumThresholdBand: COOP_PREMIUM_NEIGHBOUR_BAND,
    premiumThresholdStanding: COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
    ...(outstandingCall === undefined
      ? {}
      : { outstandingCall: outstandingCall }),
    ...(coop.leftYearIndex === undefined
      ? {}
      : { leftYearIndex: coop.leftYearIndex }),
    ...(coop.leftDay === undefined ? {} : { leftDay: coop.leftDay }),
    ...(coop.failedYearIndex === undefined
      ? {}
      : { failedYearIndex: coop.failedYearIndex }),
  };
}
