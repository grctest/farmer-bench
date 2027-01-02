/** Prices and settles exchange-traded options and structured-marketing positions. */
import type { OptionContractDefinition } from '../catalog/schemas.ts';
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  runDayFromCalendarDate,
} from '../core/calendar.ts';
import { createMarketState, marketCrop, marketPrice } from './markets.ts';
import { COUNTERPARTY, getReputationScore } from './reputation.ts';
import type { FarmState, OptionsPositionState } from './state/types.ts';

declare module './state/advanced-systems-state.ts' {
  interface OptionsPositionState {
    /** Persisted engine mark from the last nightly mark-to-market. */
    readonly markValueCents?: number;
    /** Engine underlying price used for the persisted mark. */
    readonly markPriceCents?: number;
    /** Crop-year index of the persisted mark. */
    readonly markYearIndex?: number;
    /** Crop-year day of the persisted mark. */
    readonly markDay?: number;
    /**
     * Per-unit time value paid at open (premium minus intrinsic). The nightly
     * mark decays this same base by sqrt(remaining / listedTerm), so the entry
     * mark equals the entry premium and the quote and mark share one model.
     */
    readonly entryTimeValueCentsPerUnit?: number;
  }
}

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
  /** Engine underlying close; when supplied the premium includes intrinsic and time value. */
  readonly underlyingPriceCents?: number;
  /** Volatility used for the time-value component. */
  readonly volatilityPct?: number;
  readonly standingScore?: number;
}

/** Structured option settlement exchanged between options callers. */
export interface OptionSettlement {
  readonly position: OptionsPositionState;
  readonly cashCents: number;
  readonly realizedCents: number;
  readonly reason: 'exercised' | 'expired' | 'closed';
}

/** Flat catalog premium used as the documented floor for a live quote. */
export function optionCatalogPremiumCentsPerUnit(
  contract: OptionContractDefinition,
  strikeCentsPerUnit: number,
): number {
  validateStrike(contract, strikeCentsPerUnit);
  return Math.max(
    1,
    Math.round((strikeCentsPerUnit * contract.premium_pct) / 100),
  );
}

/** Synthetic full term used when a quote caller supplies no listed term. */
export const DEFAULT_OPTION_QUOTE_TERM_DAYS = 364;

/**
 * Engine option quote: intrinsic value at the live underlying close plus the
 * remaining sqrt-of-time value, floored by the published catalog percentage.
 * Caller marks never enter; the underlying price must come from market state.
 */
export function quoteOptionPremiumCents(input: {
  readonly contract: OptionContractDefinition;
  readonly strikeCentsPerUnit: number;
  readonly underlyingPriceCents: number;
  readonly daysRemaining: number;
  readonly volatilityPct?: number;
  /**
   * Full listed term in days. The quote's sqrt-time value is evaluated against
   * this denominator so a position opened today carries its full time value
   * and decays toward zero at expiry. Defaults to the published quote term.
   */
  readonly termDays?: number;
  /** Counterparty reputation score; lower standing widens the premium. */
  readonly standingScore?: number;
}): number {
  const catalogFloor = optionCatalogPremiumCentsPerUnit(
    input.contract,
    input.strikeCentsPerUnit,
  );
  if (
    !Number.isFinite(input.underlyingPriceCents) ||
    input.underlyingPriceCents < 0
  ) {
    throw new RangeError('option underlying price must be finite non-negative');
  }
  if (!Number.isFinite(input.daysRemaining) || input.daysRemaining < 0) {
    throw new RangeError('option days remaining must be finite non-negative');
  }
  const intrinsic =
    input.contract.kind === 'call'
      ? Math.max(0, input.underlyingPriceCents - input.strikeCentsPerUnit)
      : Math.max(0, input.strikeCentsPerUnit - input.underlyingPriceCents);
  const volatility = input.volatilityPct ?? 20;
  // One sqrt-of-time model shared by the quote and the nightly mark: the
  // catalog floor is the time-value base and the contract's listed term is
  // the denominator. Evaluating at `termDays === daysRemaining` (the open
  // path) puts the position at full time value on day one.
  const termDays = Math.max(
    1,
    input.termDays ?? DEFAULT_OPTION_QUOTE_TERM_DAYS,
  );
  const timeShare = Math.sqrt(
    Math.min(1, Math.max(0, input.daysRemaining) / termDays),
  );
  const timeValue = Math.round(catalogFloor * (volatility / 100) * timeShare);
  const premiumCents = Math.max(
    catalogFloor,
    Math.round(intrinsic + timeValue),
  );
  return Math.max(
    1,
    Math.round(premiumCents * standingPriceFactor(input.standingScore)),
  );
}

// @lat: [[finance#Finance and capital#Final finance parity pass]]
/**
 * Standing-driven premium spread. Neutral (50) is exactly 1.0; a blacklisted
 * broker pays up to 10% more and a top-rated one up to 10% less. The caller
 * cannot choose the score: the registry derives it from persisted reputation.
 */
export function standingPriceFactor(standingScore?: number): number {
  if (standingScore === undefined || !Number.isFinite(standingScore)) {
    return 1;
  }
  const score = Math.max(0, Math.min(100, standingScore));
  return Math.round((1 + (50 - score) / 500) * 1000) / 1000;
}

// @lat: [[enterprise-economics#Enterprise economics#Options and negotiation]]
/**
 * Option premium per underlying unit. The two-argument form keeps the published
 * catalog fallback; supplying the engine close and days-to-expiry adds
 * intrinsic and time value through `quoteOptionPremiumCents`.
 */
export function optionPremiumCentsPerUnit(
  contract: OptionContractDefinition,
  strikeCentsPerUnit: number,
  underlyingPriceCents?: number,
  daysRemaining?: number,
  volatilityPct?: number,
  standingScore?: number,
  termDays?: number,
): number {
  if (underlyingPriceCents === undefined || daysRemaining === undefined) {
    return Math.max(
      1,
      Math.round(
        optionCatalogPremiumCentsPerUnit(contract, strikeCentsPerUnit) *
          standingPriceFactor(standingScore),
      ),
    );
  }
  return quoteOptionPremiumCents({
    contract,
    strikeCentsPerUnit,
    underlyingPriceCents,
    daysRemaining,
    ...(volatilityPct === undefined ? {} : { volatilityPct }),
    ...(standingScore === undefined ? {} : { standingScore }),
    ...(termDays === undefined ? {} : { termDays }),
  });
}

/** Total premium paid by a long or received by a short. */
export function optionPremiumTotalCents(
  contract: OptionContractDefinition,
  strikeCentsPerUnit: number,
  quantity: number,
  underlyingPriceCents?: number,
  daysRemaining?: number,
  volatilityPct?: number,
  standingScore?: number,
): number {
  return (
    optionPremiumCentsPerUnit(
      contract,
      strikeCentsPerUnit,
      underlyingPriceCents,
      daysRemaining,
      volatilityPct,
      standingScore,
    ) * quantity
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

/** Listed expiry series of an option contract on a given run date. */
export interface OptionExpirySeries {
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
}

/**
 * Resolves the contract's listed expiry. The catalog publishes only an expiry
 * month/day, so the series is that date in the crop year containing the run
 * date, rolled forward one year once this year's expiry has passed. Expiry is
 * therefore an engine term, never a caller term.
 */
export function optionContractExpirySeries(
  contract: OptionContractDefinition,
  yearIndex: number,
  day: number,
): OptionExpirySeries {
  const expiresDay = runDayFromCalendarDate(
    contract.expiry_month,
    contract.expiry_day,
  );
  return expiresDay >= day
    ? { expiresYearIndex: yearIndex, expiresDay }
    : { expiresYearIndex: yearIndex + 1, expiresDay };
}

/**
 * Validates and creates an open option position. A requested expiry may
 * shorten the term but never extend it past the contract's listed series, so
 * the premium is always priced from engine terms.
 */
export function openOptionPosition(
  input: OptionOpenInput,
): OptionsPositionState {
  const quantity = requirePositiveQuantity(input.quantity);
  if (!isYear(input.openedYearIndex) || !isDay(input.openedDay)) {
    throw new RangeError('option dates must be valid crop-year dates');
  }
  const series = optionContractExpirySeries(
    input.contract,
    input.openedYearIndex,
    input.openedDay,
  );
  const requestedYearIndex = input.expiresYearIndex ?? series.expiresYearIndex;
  const requestedDay = input.expiresDay ?? series.expiresDay;
  if (!isYear(requestedYearIndex) || !isDay(requestedDay)) {
    throw new RangeError('option dates must be valid crop-year dates');
  }
  const openedOrdinal = absoluteRunDay(input.openedYearIndex, input.openedDay);
  const requestedOrdinal = absoluteRunDay(requestedYearIndex, requestedDay);
  if (requestedOrdinal < openedOrdinal) {
    throw new RangeError('option expiry must not precede opening');
  }
  const seriesOrdinal = absoluteRunDay(
    series.expiresYearIndex,
    series.expiresDay,
  );
  const expiresOrdinal = Math.min(requestedOrdinal, seriesOrdinal);
  const expiresYearIndex = Math.floor(expiresOrdinal / DAYS_PER_CROP_YEAR);
  const expiresDay = expiresOrdinal - expiresYearIndex * DAYS_PER_CROP_YEAR + 1;
  const daysRemaining = expiresOrdinal - openedOrdinal;
  const premiumCentsPerUnit = optionPremiumCentsPerUnit(
    input.contract,
    input.strikeCentsPerUnit,
    input.underlyingPriceCents,
    daysRemaining,
    input.volatilityPct,
    input.standingScore,
    daysRemaining,
  );
  // Store the entry time value (paid premium minus intrinsic) so the mark
  // decays the same base the quote charged. Without an engine close the
  // position keeps the legacy catalog-floor time model.
  const entryIntrinsicPerUnit =
    input.underlyingPriceCents === undefined
      ? undefined
      : input.contract.kind === 'call'
        ? Math.max(0, input.underlyingPriceCents - input.strikeCentsPerUnit)
        : Math.max(0, input.strikeCentsPerUnit - input.underlyingPriceCents);
  const entryTimeValueCentsPerUnit =
    entryIntrinsicPerUnit === undefined
      ? undefined
      : Math.max(0, premiumCentsPerUnit - Math.round(entryIntrinsicPerUnit));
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
    ...(entryTimeValueCentsPerUnit === undefined
      ? {}
      : { entryTimeValueCentsPerUnit }),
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

/**
 * Remaining-time value used for mark-to-market, never negative. A position
 * opened from an engine close carries its entry time value per unit and decays
 * that base by sqrt(remaining / listedTerm); a legacy position without the
 * stored base keeps the catalog premium times the volatility share.
 */
export function optionTimeValueCents(
  position: Pick<
    OptionsPositionState,
    | 'premiumCentsPerUnit'
    | 'entryTimeValueCentsPerUnit'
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
  const baseCentsPerUnit =
    position.entryTimeValueCentsPerUnit ??
    position.premiumCentsPerUnit * (volatilityPct / 100);
  return Math.round(baseCentsPerUnit * position.quantity * timeShare * sign);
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

/**
 * Option-specific maintenance margin share of underlying notional. Set above
 * the 15–18% posted margin so a modest adverse underlying move can trigger a
 * real margin call through `optionMarginCallCents`.
 */
export const OPTION_MAINTENANCE_MARGIN_RATE = 0.2;

/** Nights granted to cure an option margin call before forced liquidation. */
export const OPTION_MARGIN_CURE_DAYS = 3;
/** Registered tool that deposits cash margin to cure a call. */
export const OPTION_MARGIN_ENABLING_TOOL = 'deposit_futures_margin';

/** Maintenance percentage passed to the option margin-call helper. */
export function optionMaintenanceMarginPct(): number {
  return OPTION_MAINTENANCE_MARGIN_RATE * 100;
}

/**
 * Persisted nightly mark record for an option position, derived solely from
 * the engine close and the calendar.
 */
export function optionNightMark(input: {
  readonly position: OptionsPositionState;
  readonly underlyingPriceCents: number;
  readonly yearIndex: number;
  readonly day: number;
}): Pick<
  OptionsPositionState,
  'markValueCents' | 'markPriceCents' | 'markYearIndex' | 'markDay'
> {
  return {
    markValueCents: optionMarkValueCents(
      input.position,
      input.underlyingPriceCents,
      input.yearIndex,
      input.day,
    ),
    markPriceCents: input.underlyingPriceCents,
    markYearIndex: input.yearIndex,
    markDay: input.day,
  };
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
    // Realized is lifetime P&L. A long paid its premium at open, so exercise
    // nets that cost against the intrinsic received; the expired branch below
    // already reports the full premium loss. The short figure stays the cash
    // amount (premium received plus intrinsic paid).
    const realizedCents =
      position.side === 'long' ? intrinsic - premiumTotalCents : cashCents;
    return {
      position: {
        ...position,
        status: 'exercised',
        realizedCents,
        marginCents: 0,
      },
      cashCents,
      realizedCents,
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
      marginCents: 0,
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

/**
 * Engine underlying close shared by the manual `settle_option` path and the
 * Night auto-settlement. A missing market price falls back to the strike, so
 * the option settles at-the-money in both paths instead of one paying the
 * full strike and the other nothing.
 */
export function optionSettlementUnderlyingCents(
  state: FarmState,
  position: Pick<
    OptionsPositionState,
    'underlyingCropId' | 'strikeCentsPerUnit'
  >,
): number {
  return (
    marketPrice(
      state.market ?? createMarketState(),
      position.underlyingCropId,
    ) || position.strikeCentsPerUnit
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
  if (position.status !== 'open' || settlement.cashCents === 0) {
    return {
      settlementCashDeltaCents: 0,
      marginReleaseCents: 0,
      totalCashDeltaCents: 0,
    };
  }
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

/**
 * Maintenance margin required for a short option position. The exposure basis
 * is the strike plus the option's intrinsic value, which is direction-correct
 * for both kinds: a short call's requirement grows as the underlying rises
 * above the strike, and a short put's grows as the underlying falls below it.
 */
export function optionMaintenanceRequiredCents(input: {
  readonly position: Pick<
    OptionsPositionState,
    'kind' | 'side' | 'quantity' | 'strikeCentsPerUnit'
  >;
  readonly underlyingPriceCents: number;
  readonly maintenancePct: number;
}): number {
  const { position } = input;
  if (position.side !== 'short') return 0;
  if (
    !Number.isFinite(input.underlyingPriceCents) ||
    input.underlyingPriceCents < 0
  ) {
    throw new RangeError('underlying price must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.maintenancePct) ||
    input.maintenancePct < 0 ||
    input.maintenancePct > 100
  ) {
    throw new RangeError('maintenance percentage must be in [0, 100]');
  }
  const intrinsicPerUnit =
    position.kind === 'call'
      ? Math.max(0, input.underlyingPriceCents - position.strikeCentsPerUnit)
      : Math.max(0, position.strikeCentsPerUnit - input.underlyingPriceCents);
  const basisCentsPerUnit = position.strikeCentsPerUnit + intrinsicPerUnit;
  return Math.round(
    (basisCentsPerUnit * position.quantity * input.maintenancePct) / 100,
  );
}

/**
 * Standing-aware maintenance floor for a short option position. The published
 * rate is the baseline; a poor broker standing widens the floor, mirroring
 * `futuresMaintenanceFloorCents`. One authority shared by the nightly margin
 * pass, forced liquidation and the `get_options` read, so the published call
 * equals the charged call. Neutral (50) is exactly the baseline floor.
 */
export function optionMaintenanceFloorCents(
  state: FarmState,
  position: Pick<
    OptionsPositionState,
    'kind' | 'side' | 'quantity' | 'strikeCentsPerUnit'
  >,
  underlyingPriceCents: number,
  maintenancePct = optionMaintenanceMarginPct(),
): number {
  const base = optionMaintenanceRequiredCents({
    position,
    underlyingPriceCents,
    maintenancePct,
  });
  if (base === 0) return 0;
  const score = getReputationScore(state, COUNTERPARTY.processor);
  return Math.round(base * standingPriceFactor(score));
}

/** Recomputes the maintenance-margin shortfall on a short option position. */
export function optionMarginCallCents(input: {
  readonly position: OptionsPositionState;
  readonly underlyingPriceCents: number;
  readonly maintenancePct: number;
  /** Counterparty reputation score; lower standing widens the required floor. */
  readonly standingScore?: number;
}): number {
  const { position } = input;
  if (position.side !== 'short' || position.status !== 'open') return 0;
  const base = optionMaintenanceRequiredCents(input);
  const required =
    base === 0
      ? 0
      : Math.round(base * standingPriceFactor(input.standingScore));
  return Math.max(0, required - (position.marginCents ?? 0));
}

/** Persisted physical grain and open-contract exposure for one crop. */
export interface OptionHedgeExposure {
  readonly cropId: string;
  readonly inventoryQuantity: number;
  readonly openContractQuantity: number;
  readonly eligibleQuantity: number;
}

/**
 * Derives the hedgeable bushel exposure for a crop from persisted state only:
 * unpriced grain inventory plus open forward-contract quantity. Caller values
 * never enter, so an option cannot claim coverage the farm does not own.
 */
export function optionHedgeExposure(
  state: FarmState,
  cropId: string,
): OptionHedgeExposure {
  const crop = marketCrop(cropId);
  let inventoryQuantity = 0;
  for (const lot of state.inventory ?? []) {
    if (marketCrop(lot.productId) !== crop) continue;
    if (lot.unit !== 'bu') continue;
    inventoryQuantity += Math.max(0, lot.quantity);
  }
  let openContractQuantity = 0;
  for (const contract of state.market?.contracts ?? []) {
    if (contract.status !== 'open') continue;
    if (marketCrop(contract.cropId) !== crop) continue;
    if (contract.unit !== 'bu') continue;
    openContractQuantity += Math.max(
      0,
      contract.quantity - contract.deliveredQuantity,
    );
  }
  return {
    cropId,
    inventoryQuantity,
    openContractQuantity,
    eligibleQuantity: inventoryQuantity + openContractQuantity,
  };
}

/** Hedge coverage decision for one proposed option position. */
export interface OptionHedgeCoverage extends OptionHedgeExposure {
  /** Open long calls of the same underlying that can cover a short call. */
  readonly longCallCoverageQuantity: number;
  readonly hedgeSide: boolean;
  readonly requiredQuantity: number;
  readonly covered: boolean;
}

/**
 * Hedge-side options (short call / long put) are limited to persisted physical
 * exposure plus open long-call coverage. Bullish positions are unrestricted.
 */
export function optionHedgeCoverage(
  state: FarmState,
  contract: OptionContractDefinition,
  side: 'long' | 'short',
  quantity: number,
): OptionHedgeCoverage {
  const exposure = optionHedgeExposure(state, contract.underlying_crop_id);
  const crop = marketCrop(contract.underlying_crop_id);
  const longCallCoverageQuantity =
    contract.kind === 'call' && side === 'short'
      ? (state.options?.positions ?? [])
          .filter(
            (position) =>
              position.status === 'open' &&
              position.side === 'long' &&
              position.kind === 'call' &&
              marketCrop(position.underlyingCropId) === crop,
          )
          .reduce((total, position) => total + position.quantity, 0)
      : 0;
  const hedgeSide =
    (contract.kind === 'call' && side === 'short') ||
    (contract.kind === 'put' && side === 'long');
  const eligibleQuantity = exposure.eligibleQuantity + longCallCoverageQuantity;
  return {
    ...exposure,
    longCallCoverageQuantity,
    eligibleQuantity,
    hedgeSide,
    requiredQuantity: hedgeSide ? quantity : 0,
    covered: !hedgeSide || quantity <= eligibleQuantity + 1e-8,
  };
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
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new RangeError('option quantity must be a positive safe integer');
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
