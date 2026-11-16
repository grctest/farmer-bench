/** Prices and settles exchange-traded options and structured-marketing positions. */
import type { OptionContractDefinition } from '../catalog/schemas.ts';
import type { OptionsPositionState } from './state/types.ts';

/** Structured option open input exchanged between options callers. */
export interface OptionOpenInput {
  readonly id: string;
  readonly contract: OptionContractDefinition;
  readonly side: 'long' | 'short';
  readonly quantity: number;
  readonly strikeCentsPerUnit: number;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly expiresYearIndex?: number;
  readonly expiresDay?: number;
}

/** Structured option settlement exchanged between options callers. */
export interface OptionSettlement {
  readonly position: OptionsPositionState;
  readonly cashCents: number;
  readonly realizedCents: number;
  readonly reason: 'exercised' | 'expired' | 'closed';
}

// @lat: [[enterprise-economics#Enterprise economics#Options and negotiation]]
/** Option premium per underlying unit from the published catalog percentage. */
export function optionPremiumCentsPerUnit(
  contract: OptionContractDefinition,
  strikeCentsPerUnit: number,
): number {
  validateStrike(contract, strikeCentsPerUnit);
  return Math.max(
    1,
    Math.round((strikeCentsPerUnit * contract.premium_pct) / 100),
  );
}

/** Total premium paid by a long or received by a short. */
export function optionPremiumTotalCents(
  contract: OptionContractDefinition,
  strikeCentsPerUnit: number,
  quantity: number,
): number {
  return (
    optionPremiumCentsPerUnit(contract, strikeCentsPerUnit) *
    requirePositiveQuantity(quantity)
  );
}

/** Margin held against a short option; long options post no margin beyond premium. */
export function optionMarginCents(input: {
  readonly contract: OptionContractDefinition;
  readonly side: 'long' | 'short';
  readonly strikeCentsPerUnit: number;
  readonly quantity: number;
}): number {
  if (input.side === 'long') return 0;
  validateStrike(input.contract, input.strikeCentsPerUnit);
  const quantity = requirePositiveQuantity(input.quantity);
  return Math.round(
    (input.strikeCentsPerUnit * quantity * input.contract.margin_pct) / 100,
  );
}

/** Validates and creates an open option position. */
export function openOptionPosition(
  input: OptionOpenInput,
): OptionsPositionState {
  const quantity = requirePositiveQuantity(input.quantity);
  const premiumCentsPerUnit = optionPremiumCentsPerUnit(
    input.contract,
    input.strikeCentsPerUnit,
  );
  const expiresYearIndex = input.expiresYearIndex ?? input.openedYearIndex;
  const expiresDay = input.expiresDay ?? input.contract.expiry_day;
  if (
    !isYear(input.openedYearIndex) ||
    !isDay(input.openedDay) ||
    !isYear(expiresYearIndex) ||
    !isDay(expiresDay)
  ) {
    throw new RangeError('option dates must be valid crop-year dates');
  }
  if (
    expiresYearIndex < input.openedYearIndex ||
    (expiresYearIndex === input.openedYearIndex && expiresDay < input.openedDay)
  ) {
    throw new RangeError('option expiry must not precede opening');
  }
  const marginCents = optionMarginCents({
    contract: input.contract,
    side: input.side,
    strikeCentsPerUnit: input.strikeCentsPerUnit,
    quantity,
  });
  return {
    id: input.id,
    contractId: input.contract.id,
    underlyingCropId: input.contract.underlying_crop_id,
    kind: input.contract.kind,
    side: input.side,
    quantity,
    unit: input.contract.unit,
    strikeCentsPerUnit: input.strikeCentsPerUnit,
    premiumCentsPerUnit,
    openedYearIndex: input.openedYearIndex,
    openedDay: input.openedDay,
    expiresYearIndex,
    expiresDay,
    status: 'open',
    ...(marginCents > 0 ? { marginCents } : {}),
  };
}

/** Intrinsic value of an option at the given underlying price. */
export function optionIntrinsicValueCents(
  position: Pick<
    OptionsPositionState,
    'kind' | 'side' | 'quantity' | 'strikeCentsPerUnit'
  >,
  underlyingPriceCents: number,
): number {
  if (!Number.isFinite(underlyingPriceCents) || underlyingPriceCents < 0) {
    throw new RangeError('underlying price must be finite and non-negative');
  }
  const spread =
    position.kind === 'call'
      ? Math.max(0, underlyingPriceCents - position.strikeCentsPerUnit)
      : Math.max(0, position.strikeCentsPerUnit - underlyingPriceCents);
  const exposure =
    position.side === 'long' ? position.quantity : -position.quantity;
  return Math.round(spread * exposure);
}

/** Simple remaining-time value used for mark-to-market, never negative. */
export function optionTimeValueCents(
  position: Pick<
    OptionsPositionState,
    | 'premiumCentsPerUnit'
    | 'quantity'
    | 'side'
    | 'expiresYearIndex'
    | 'expiresDay'
    | 'openedYearIndex'
    | 'openedDay'
  >,
  yearIndex: number,
  day: number,
  volatilityPct = 20,
): number {
  const totalDays = Math.max(
    1,
    (position.expiresYearIndex - position.openedYearIndex) * 365 +
      (position.expiresDay - position.openedDay),
  );
  const remaining = Math.max(
    0,
    (position.expiresYearIndex - yearIndex) * 365 + (position.expiresDay - day),
  );
  const timeShare = Math.sqrt(remaining / totalDays);
  const sign = position.side === 'long' ? 1 : -1;
  return Math.round(
    position.premiumCentsPerUnit *
      position.quantity *
      timeShare *
      (volatilityPct / 100) *
      sign,
  );
}

/** Mark value of a position, signed for long or short exposure. */
export function optionMarkValueCents(
  position: OptionsPositionState,
  underlyingPriceCents: number,
  yearIndex: number,
  day: number,
): number {
  return (
    optionIntrinsicValueCents(position, underlyingPriceCents) +
    optionTimeValueCents(position, yearIndex, day)
  );
}

/** True when the option has positive intrinsic value at the given price. */
export function optionInTheMoney(
  position: Pick<OptionsPositionState, 'kind' | 'strikeCentsPerUnit'>,
  underlyingPriceCents: number,
): boolean {
  return position.kind === 'call'
    ? underlyingPriceCents > position.strikeCentsPerUnit
    : underlyingPriceCents < position.strikeCentsPerUnit;
}

/** Returns true when a rational holder would exercise a long option. */
export function shouldExerciseOption(
  position: Pick<OptionsPositionState, 'kind' | 'side' | 'strikeCentsPerUnit'>,
  underlyingPriceCents: number,
): boolean {
  if (position.side !== 'long') return false;
  return position.kind === 'call'
    ? underlyingPriceCents > position.strikeCentsPerUnit
    : underlyingPriceCents < position.strikeCentsPerUnit;
}

/** Settles a position at expiry or by exercise; cash and realized are signed. */
export function settleOptionPosition(input: {
  readonly position: OptionsPositionState;
  readonly underlyingPriceCents: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly exercise?: boolean;
}): OptionSettlement {
  const { position } = input;
  if (position.status !== 'open') {
    return {
      position,
      cashCents: 0,
      realizedCents: position.realizedCents ?? 0,
      reason: position.status === 'exercised' ? 'exercised' : 'expired',
    };
  }
  const exercise =
    input.exercise ??
    shouldExerciseOption(position, input.underlyingPriceCents);
  const premiumTotalCents = position.premiumCentsPerUnit * position.quantity;
  const intrinsic = optionIntrinsicValueCents(
    position,
    input.underlyingPriceCents,
  );
  if (exercise) {
    const cashCents =
      position.side === 'long' ? intrinsic : intrinsic + premiumTotalCents;
    return {
      position: {
        ...position,
        status: 'exercised',
        realizedCents: cashCents,
      },
      cashCents,
      realizedCents: cashCents,
      reason: 'exercised',
    };
  }
  const cashCents =
    position.side === 'long' ? -premiumTotalCents : premiumTotalCents;
  return {
    position: {
      ...position,
      status: 'expired',
      realizedCents: cashCents,
    },
    cashCents,
    realizedCents: cashCents,
    reason: 'expired',
  };
}

/** True when an open position has reached or passed its expiry date. */
export function optionExpired(
  position: Pick<OptionsPositionState, 'expiresYearIndex' | 'expiresDay'>,
  yearIndex: number,
  day: number,
): boolean {
  return (
    yearIndex > position.expiresYearIndex ||
    (yearIndex === position.expiresYearIndex && day >= position.expiresDay)
  );
}

/** Structured option settlement cash flow exchanged between options callers. */
export interface OptionSettlementCashFlow {
  /** Cash posted against the marketing result at settlement. */
  readonly settlementCashDeltaCents: number;
  /** Short-option margin returned to cash when the position closes. */
  readonly marginReleaseCents: number;
  /** Total change to the cash account from settlement. */
  readonly totalCashDeltaCents: number;
}

/**
 * Converts a settlement into incremental cash. The premium and short margin
 * were already posted when the position opened, so expiry returns no premium
 * a second time and exercise only exchanges intrinsic value plus margin.
 */
export function optionSettlementCashFlowCents(
  position: OptionsPositionState,
  settlement: OptionSettlement,
): OptionSettlementCashFlow {
  const premiumTotalCents = position.premiumCentsPerUnit * position.quantity;
  const settlementCashDeltaCents =
    settlement.reason === 'expired'
      ? 0
      : position.side === 'long'
        ? settlement.cashCents
        : settlement.cashCents - premiumTotalCents;
  const marginReleaseCents =
    position.side === 'short' ? (position.marginCents ?? 0) : 0;
  return {
    settlementCashDeltaCents,
    marginReleaseCents,
    totalCashDeltaCents: settlementCashDeltaCents + marginReleaseCents,
  };
}

/** Recomputes the maintenance-margin shortfall on a short option position. */
export function optionMarginCallCents(input: {
  readonly position: OptionsPositionState;
  readonly underlyingPriceCents: number;
  readonly maintenancePct: number;
}): number {
  const { position } = input;
  if (position.side !== 'short' || position.status !== 'open') return 0;
  if (
    !Number.isFinite(input.maintenancePct) ||
    input.maintenancePct < 0 ||
    input.maintenancePct > 100
  ) {
    throw new RangeError('maintenance percentage must be in [0, 100]');
  }
  const required = Math.round(
    (input.underlyingPriceCents * position.quantity * input.maintenancePct) /
      100,
  );
  return Math.max(0, required - (position.marginCents ?? 0));
}

/** Cash payoff of a minimum-price or deferred structured-marketing contract. */
export function structuredMarketingPayoffCents(input: {
  readonly quantity: number;
  readonly floorPriceCentsPerUnit: number;
  readonly finalPriceCentsPerUnit: number;
  readonly premiumCentsPerUnit?: number;
}): number {
  const quantity = requirePositiveQuantity(input.quantity);
  const price = Math.max(
    input.floorPriceCentsPerUnit,
    input.finalPriceCentsPerUnit,
  );
  return Math.round(quantity * (price + (input.premiumCentsPerUnit ?? 0)));
}

function validateStrike(
  contract: OptionContractDefinition,
  strikeCentsPerUnit: number,
): void {
  if (
    !Number.isSafeInteger(strikeCentsPerUnit) ||
    strikeCentsPerUnit < contract.min_strike_cents ||
    strikeCentsPerUnit > contract.max_strike_cents
  ) {
    throw new RangeError(
      `strike must be a whole number of cents between ${contract.min_strike_cents} and ${contract.max_strike_cents}`,
    );
  }
}

/** Require positive quantity. */
function requirePositiveQuantity(quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('option quantity must be positive');
  }
  return quantity;
}

/** Is year. */
function isYear(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Is day. */
function isDay(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= 365;
}
