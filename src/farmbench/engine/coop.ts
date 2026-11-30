/**
 * Cooperative and processor equity: patronage, membership and failure.
 *
 * Elevators and co-ops pay patronage as part cash (taxable when received) and
 * part allocated equity that is retired years later. Equity is illiquid and
 * enters NAV at a published haircut, a co-op can call capital, and a failure
 * event loses the equity while unpaid grain checks stay exposed.
 */

import type { FarmState } from './state/types.ts';

// @lat: [[community-welfare#Community and welfare#Cooperatives]]
/** Share of a patronage distribution paid in cash rather than as equity. */
export const PATRONAGE_CASH_PCT = 0.5;

/** Published NAV haircut applied to illiquid co-op equity. */
export const COOP_EQUITY_HAIRCUT_PCT = 0.15;

/** Membership share price charged when a co-op contract is signed. */
export const COOP_MEMBERSHIP_SHARE_CENTS = 100_000;

/** Published provisional patronage rate paid per delivered bushel. */
export const COOP_PATRONAGE_CENTS_PER_BU = 5;

/** Buyer id whose standing reflects co-op delivery reliability. */
export const COOP_DELIVERY_BUYER_ID = 'coop_contract';

/** Neighbour id used as the single co-op standing authority. Provisional. */
export const COOP_NEIGHBOUR_ID = 'neighbour-coop';

/** Published share of standing equity called by an engine-issued co-op notice. Provisional. */
export const COOP_CAPITAL_CALL_PCT = 0.1;

/** Crop-year day on which the co-op issues its annual capital call. Provisional. */
export const COOP_CAPITAL_CALL_ISSUE_DAY = 30;

/** Published notice period, in days, before an engine-issued call is due. Provisional. */
export const COOP_CAPITAL_CALL_NOTICE_DAYS = 14;

/** Deferrals allowed before an unpaid call becomes a published default. */
export const COOP_CALL_DEFERRAL_CAP = 3;

// @lat: [[community-welfare#Community and welfare#Cooperatives]]
export const COOP_CALL_DEFERRALS_KEY_PREFIX = 'coop_call_deferrals:';

/** Standing points lost on a co-op call default. Provisional. */
export const COOP_CALL_DEFAULT_STANDING_PENALTY = 10;

/** Share of standing equity forfeited on a co-op call default. Provisional. */
export const COOP_CALL_DEFAULT_EQUITY_PCT = 0.05;

/** Standing points lost when a member leaves the co-op. Provisional. */
export const COOP_DEPARTURE_STANDING_PENALTY = 5;

/** Days before a departing member may rejoin the co-op. Provisional. */
export const COOP_REJOIN_COOLDOWN_DAYS = 30;

/** Standing points lost when the co-op fails. Provisional. */
export const COOP_FAILURE_STANDING_PENALTY = 15;

/** A patronage distribution split into its cash and equity parts. */
export interface PatronageSplit {
  readonly cashCents: number;
  readonly equityCents: number;
  readonly totalCents: number;
}

/**
 * Splits a patronage distribution: the cash part is taxable when received and
 * the equity part is retired years later, so the two are always reported
 * separately.
 */
export function patronageSplitCents(
  totalCents: number,
  cashPct: number = PATRONAGE_CASH_PCT,
): PatronageSplit {
  if (!Number.isFinite(totalCents) || totalCents < 0) {
    throw new RangeError('patronage total must be finite and non-negative');
  }
  if (!Number.isFinite(cashPct) || cashPct < 0 || cashPct > 1) {
    throw new RangeError('cash share must be in [0, 1]');
  }
  const cashCents = Math.round(totalCents * cashPct);
  return {
    cashCents,
    equityCents: Math.round(totalCents) - cashCents,
    totalCents: Math.round(totalCents),
  };
}

/** Patronage earned on delivered volume at the published rate. */
export function patronageCents(
  quantity: number,
  rateCentsPerUnit: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('quantity must be finite and non-negative');
  }
  if (!Number.isFinite(rateCentsPerUnit) || rateCentsPerUnit < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  return Math.round(quantity * rateCentsPerUnit);
}

/** Retained margin deducted per bushel or ton to fund the co-op. */
export function retainedMarginCents(
  quantity: number,
  retainedCentsPerUnit: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('quantity must be finite and non-negative');
  }
  if (!Number.isFinite(retainedCentsPerUnit) || retainedCentsPerUnit < 0) {
    throw new RangeError('retained amount must be finite and non-negative');
  }
  return Math.round(quantity * retainedCentsPerUnit);
}

/** Capital call assessed against a member's standing equity. */
export function capitalCallCents(equityCents: number, callPct: number): number {
  if (!Number.isFinite(equityCents) || equityCents < 0) {
    throw new RangeError('equity must be finite and non-negative');
  }
  if (!Number.isFinite(callPct) || callPct < 0 || callPct > 1) {
    throw new RangeError('call share must be in [0, 1]');
  }
  return Math.round(equityCents * callPct);
}

/**
 * Values the member's remaining equity in the cooperative at the published
 * illiquidity haircut; it enters NAV on that basis, not at face value.
 */
export function coopEquityValueCents(
  equityCents: number,
  haircutPct: number = COOP_EQUITY_HAIRCUT_PCT,
): number {
  if (!Number.isFinite(equityCents) || equityCents < 0) {
    throw new RangeError('equity must be finite and non-negative');
  }
  if (!Number.isFinite(haircutPct) || haircutPct < 0 || haircutPct >= 1) {
    throw new RangeError('haircut must be in [0, 1)');
  }
  return Math.max(0, Math.round(equityCents * (1 - haircutPct)));
}

/** Single authority for the member's haircut-valued co-op equity. */
export function coopEquityFromState(state: FarmState): {
  readonly equityCents: number;
  readonly valueCents: number;
  readonly haircutPct: number;
  readonly shares: number;
} {
  const equityCents = Math.max(
    0,
    Math.round(state.extendedSystems?.coop?.equityCents ?? 0),
  );
  return {
    equityCents,
    valueCents: coopEquityValueCents(equityCents),
    haircutPct: COOP_EQUITY_HAIRCUT_PCT,
    shares: state.extendedSystems?.coop?.membershipShares ?? 0,
  };
}

/** Membership share purchased with a contract that requires co-op shares. */
export function membershipShareCents(requiredShares: number): number {
  if (!Number.isSafeInteger(requiredShares) || requiredShares < 0) {
    throw new RangeError('share count must be a non-negative safe integer');
  }
  return requiredShares * COOP_MEMBERSHIP_SHARE_CENTS;
}

/** Result of withdrawing from a cooperative. */
export interface CoopDeparture {
  readonly forfeitedEquityCents: number;
  readonly retainedEquityCents: number;
}

/** Leaving a co-op costs the member its allocated equity. */
export function coopDeparture(equityCents: number): CoopDeparture {
  if (!Number.isFinite(equityCents) || equityCents < 0) {
    throw new RangeError('equity must be finite and non-negative');
  }
  return {
    forfeitedEquityCents: Math.round(equityCents),
    retainedEquityCents: 0,
  };
}

/**
 * Whole crop-year days since a recorded departure, or null for a member who
 * has never left. Purpose: gates re-entry on elapsed state time, never on a
 * caller-supplied date. Owner: co-op membership seam. Sync: uses the same
 * 365-day year as the clock; a future-dated departure is treated as day zero.
 */
export function coopDaysSinceDeparture(state: FarmState): number | null {
  const coop = state.extendedSystems?.coop;
  if (coop?.leftYearIndex === undefined || coop.leftDay === undefined) {
    return null;
  }
  const elapsed =
    (state.clock.yearIndex - coop.leftYearIndex) * 365 +
    (state.clock.day - coop.leftDay);
  return Math.max(0, Math.floor(elapsed));
}

// @lat: [[community-welfare#Community and welfare#Cooperatives]]
export function coopCallDeferrals(state: FarmState, itemId: string): number {
  const count =
    state.programsState?.funds?.[
      `${COOP_CALL_DEFERRALS_KEY_PREFIX}${itemId}`
    ] ?? 0;
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

/** Exposure after a co-op or elevator failure event. */
export interface CoopFailureExposure {
  readonly equityLostCents: number;
  readonly unpaidCheckExposedCents: number;
  readonly totalExposureCents: number;
}

/**
 * A co-op failure loses allocated equity and leaves unpaid grain checks
 * exposed, so both legs of the exposure are reported.
 */
export function coopFailureExposure(input: {
  readonly equityCents: number;
  readonly unpaidCheckCents: number;
}): CoopFailureExposure {
  const equityLostCents = Math.round(input.equityCents);
  const unpaidCheckExposedCents = Math.round(input.unpaidCheckCents);
  for (const [name, value] of Object.entries(input)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be finite and non-negative`);
    }
  }
  return {
    equityLostCents,
    unpaidCheckExposedCents,
    totalExposureCents: equityLostCents + unpaidCheckExposedCents,
  };
}
