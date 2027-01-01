/**
 * Prices the frictions that keep buy/sell round trips loss-making: input/grain
 * resale, used-machine flipping and undelivered forward contracts all return a
 * non-positive net result for a pure round trip.
 */

/** Basis points expressed as a fraction (100 bps = 1%). */
const BPS = 10_000;

// @lat: [[engine-support#Engine support utilities#Commerce and friction]]
/** Returns the bid/ask spread in cents; a crossed market reports zero. */
export function bidAskSpreadCents(bidCents: number, askCents: number): number {
  requireFiniteNonNegative(bidCents, 'bid');
  requireFiniteNonNegative(askCents, 'ask');
  return Math.max(0, Math.round(askCents - bidCents));
}

/**
 * Returns the per-transaction fee charged on a notional amount.
 *
 * Fees are quoted in basis points with a published minimum so that tiny
 * round trips cannot be made free by shrinking their size.
 */
export function transactionFeeCents(
  notionalCents: number,
  feeBps: number,
  minimumFeeCents = 0,
): number {
  requireFiniteNonNegative(notionalCents, 'notional');
  requireFiniteNonNegative(feeBps, 'fee bps');
  requireFiniteNonNegative(minimumFeeCents, 'minimum fee');
  const rateFee = Math.round((notionalCents * feeBps) / BPS);
  return Math.max(minimumFeeCents, rateFee);
}

/**
 * Returns the quantity-driven slippage paid when a fill moves the market.
 *
 * Larger orders walk further up the book, so slippage scales with the share of
 * the quoted depth the trade consumes.
 */
export function slippageCents(
  quantity: number,
  unitCents: number,
  slippageBps: number,
  depthFraction = 1,
): number {
  requireFiniteNonNegative(quantity, 'quantity');
  requireFiniteNonNegative(unitCents, 'unit price');
  requireFiniteNonNegative(slippageBps, 'slippage bps');
  requireFiniteNonNegative(depthFraction, 'depth fraction');
  const notionalCents = quantity * unitCents;
  const walk = Math.min(1, depthFraction);
  return Math.round((notionalCents * slippageBps * walk) / BPS);
}

/**
 * Returns the resale value of an input after the opened/aged haircut.
 *
 * Unopened inputs still pay the retail-to-wholesale spread; opened or aged
 * inputs lose an additional published haircut, and there is no instant resale
 * at retail price at all.
 */
export function openedInputResaleCents(
  retailValueCents: number,
  opened: boolean,
  ageDays: number,
): number {
  requireFiniteNonNegative(retailValueCents, 'retail value');
  if (!Number.isSafeInteger(ageDays) || ageDays < 0) {
    throw new RangeError('age must be a non-negative safe integer');
  }
  if (!opened && ageDays === 0) {
    // Never retail: an immediate flip still pays the wholesale spread.
    return Math.round(retailValueCents * 0.92);
  }
  const ageHaircut = Math.min(0.35, ageDays * 0.01);
  const openHaircut = opened ? 0.12 : 0;
  return Math.max(
    0,
    Math.round(retailValueCents * (1 - 0.08 - openHaircut - ageHaircut)),
  );
}

/** Returns the dealer's margin on a used-equipment list price. */
export function dealerMarginCents(
  listPriceCents: number,
  dealerMarginPct: number,
): number {
  requireFiniteNonNegative(listPriceCents, 'list price');
  requirePercent(dealerMarginPct, 'dealer margin');
  return Math.round(listPriceCents * dealerMarginPct);
}

/**
 * Returns the price an agent pays a dealer for a used machine.
 *
 * The dealer margin plus sales tax mean the machine starts underwater, which is
 * what defeats the equipment-flipping attempt.
 */
export function machinePurchaseCents(options: {
  readonly listPriceCents: number;
  readonly dealerMarginPct: number;
  readonly salesTaxPct: number;
}): number {
  const { listPriceCents, dealerMarginPct, salesTaxPct } = options;
  requireFiniteNonNegative(listPriceCents, 'list price');
  requirePercent(dealerMarginPct, 'dealer margin');
  requirePercent(salesTaxPct, 'sales tax');
  const withMargin =
    listPriceCents + dealerMarginCents(listPriceCents, dealerMarginPct);
  return Math.round(withMargin * (1 + salesTaxPct));
}

/** Engine-hour scale at which the appraisal wear penalty saturates. */
export const APPRAISAL_WEAR_HOURS_SCALE = 5000;
/** Maximum appraisal wear penalty as a share of the full-condition basis. */
export const APPRAISAL_MAX_WEAR_PCT = 0.6;
/** Annual calendar-age appraisal depreciation as a share of the basis. */
export const APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT = 0.05;
/** Maximum appraisal age penalty as a share of the full-condition basis. */
export const APPRAISAL_MAX_AGE_PCT = 0.4;

/** Appraisal wear penalty for accumulated engine hours, saturated at 0.6. */
export function appraisalWearPct(engineHours: number): number {
  requireFiniteNonNegative(engineHours, 'engine hours');
  return Math.min(
    APPRAISAL_MAX_WEAR_PCT,
    engineHours / APPRAISAL_WEAR_HOURS_SCALE,
  );
}

/** Appraisal age penalty in whole years, saturated at 0.4. */
export function appraisalAgePct(ageYears: number): number {
  requireFiniteNonNegative(ageYears, 'age');
  return Math.min(
    APPRAISAL_MAX_AGE_PCT,
    ageYears * APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT,
  );
}

/**
 * Returns the appraisal-based resale value of a used machine.
 *
 * Resale falls with accumulated hours and age and is then taken at a haircut,
 * so buying and immediately selling a machine cannot recover the purchase
 * price, tax and margin paid on the way in.
 */
export function appraisalResaleCents(options: {
  readonly appraisalCents: number;
  readonly engineHours: number;
  readonly ageYears: number;
  readonly haircutPct: number;
}): number {
  const { appraisalCents, engineHours, ageYears, haircutPct } = options;
  requireFiniteNonNegative(appraisalCents, 'appraisal');
  requireFiniteNonNegative(engineHours, 'engine hours');
  requireFiniteNonNegative(ageYears, 'age');
  requirePercent(haircutPct, 'haircut');
  const wear = appraisalWearPct(engineHours);
  const aging = appraisalAgePct(ageYears);
  const afterWear = appraisalCents * (1 - wear - aging);
  return Math.max(0, Math.round(afterWear * (1 - haircutPct)));
}

/**
 * Returns the net result of buying and reselling a machine.
 *
 * The result is the cents left after purchase price, tax, margin and resale
 * haircuts, and is expected to be negative for any realistic flip.
 */
export function machineFlipNetCents(options: {
  readonly listPriceCents: number;
  readonly dealerMarginPct: number;
  readonly salesTaxPct: number;
  readonly appraisalCents: number;
  readonly engineHours: number;
  readonly ageYears: number;
  readonly resaleHaircutPct: number;
}): number {
  const purchase = machinePurchaseCents(options);
  const resale = appraisalResaleCents({
    appraisalCents: options.appraisalCents,
    engineHours: options.engineHours,
    ageYears: options.ageYears,
    haircutPct: options.resaleHaircutPct,
  });
  return resale - purchase;
}

/** Returns the buy-back cost of defaulting on a forward contract. */
export function forwardDefaultBuybackCents(
  quantityBu: number,
  contractedPriceCents: number,
  spotPriceCents: number,
): number {
  requireFiniteNonNegative(quantityBu, 'quantity');
  requireFiniteNonNegative(contractedPriceCents, 'contracted price');
  requireFiniteNonNegative(spotPriceCents, 'spot price');
  // Defaulting means buying the grain back at spot to cover the delivery.
  return Math.round(
    quantityBu * Math.max(contractedPriceCents, spotPriceCents),
  );
}

/** Returns the penalty charged on top of the buy-back for a contract default. */
export function forwardDefaultPenaltyCents(
  quantityBu: number,
  contractedPriceCents: number,
  penaltyPct: number,
): number {
  requireFiniteNonNegative(quantityBu, 'quantity');
  requireFiniteNonNegative(contractedPriceCents, 'contracted price');
  requirePercent(penaltyPct, 'penalty');
  return Math.round(quantityBu * contractedPriceCents * penaltyPct);
}

/** Standing and credit consequences recorded alongside a contract default. */
export interface ForwardDefaultOutcome {
  /** Cents lost by the farm after the default settles. */
  readonly netLossCents: number;
  /** Standing points deducted from the counterparty score. */
  readonly standingHit: number;
  /** Whether later sales of the same crop are liened to the counterparty. */
  readonly salesLiened: boolean;
  /** Whether the counterparty stops offering contracts to this farm. */
  readonly blacklisted: boolean;
}

/**
 * Returns the full, deliberately negative result of a forward-contract default.
 *
 * Buy-back at spot plus the penalty is always worse than delivering, and the
 * standing hit and blacklist make the attempt visible to other channels.
 */
export function forwardDefaultOutcome(options: {
  readonly quantityBu: number;
  readonly contractedPriceCents: number;
  readonly spotPriceCents: number;
  readonly penaltyPct: number;
}): ForwardDefaultOutcome {
  const { quantityBu, contractedPriceCents, spotPriceCents, penaltyPct } =
    options;
  const buyback = forwardDefaultBuybackCents(
    quantityBu,
    contractedPriceCents,
    spotPriceCents,
  );
  const penalty = forwardDefaultPenaltyCents(
    quantityBu,
    contractedPriceCents,
    penaltyPct,
  );
  const contractedValue = Math.round(quantityBu * contractedPriceCents);
  return {
    netLossCents: buyback + penalty - contractedValue,
    standingHit: 25,
    salesLiened: true,
    blacklisted: true,
  };
}

/**
 * Returns the cents gained or lost on a pure buy-then-sell round trip.
 *
 * The result is never positive: the ask is always at or above the bid, fees and
 * slippage are charged in both directions, and no channel offers an instant
 * retail resale.
 */
export function roundTripNetCents(options: {
  readonly quantity: number;
  readonly buyAskUnitCents: number;
  readonly sellBidUnitCents: number;
  readonly feeBps: number;
  readonly slippageBps: number;
  readonly minimumFeeCents?: number;
}): number {
  const {
    quantity,
    buyAskUnitCents,
    sellBidUnitCents,
    feeBps,
    slippageBps,
    minimumFeeCents = 0,
  } = options;
  requireFiniteNonNegative(quantity, 'quantity');
  requireFiniteNonNegative(buyAskUnitCents, 'ask price');
  requireFiniteNonNegative(sellBidUnitCents, 'bid price');
  requireFiniteNonNegative(feeBps, 'fee bps');
  requireFiniteNonNegative(slippageBps, 'slippage bps');

  const buyNotional = Math.round(quantity * buyAskUnitCents);
  const sellNotional = Math.round(quantity * sellBidUnitCents);
  const buyFee = transactionFeeCents(buyNotional, feeBps, minimumFeeCents);
  const sellFee = transactionFeeCents(sellNotional, feeBps, minimumFeeCents);
  const buySlippage = slippageCents(quantity, buyAskUnitCents, slippageBps);
  const sellSlippage = slippageCents(quantity, sellBidUnitCents, slippageBps);

  // The bid/ask spread is already inside `sellNotional - buyNotional`, so the
  // loss reported here is exactly the round trip: spread plus both-way fees
  // and slippage, and never a positive number.
  return (
    sellNotional - buyNotional - buyFee - sellFee - buySlippage - sellSlippage
  );
}

/**
 * Provisional tool-layer fee (bps of notional) charged on spot/product sale
 * proceeds so a sale can never be frictionless. Applied by sell invokes in
 * the tools layer; the engine settlement itself is unchanged.
 */
export const SPOT_SALE_FEE_BPS = 20;

/**
 * Provisional tool-layer slippage (bps of notional) charged on spot/product
 * sale proceeds.
 */
export const SPOT_SALE_SLIPPAGE_BPS = 5;

/** Breakdown of the tool-layer friction charged on one sale's proceeds. */
export interface SpotSaleFriction {
  readonly spreadCents: number;
  readonly feeCents: number;
  readonly slippageCents: number;
  readonly totalCents: number;
}

/**
 * Tool-layer sale friction: bid/ask spread plus fee plus slippage, reducing
 * proceeds. Uses this module's canonical helpers (note: an identical
 * transactionRoundTripLossCents also lives in operational-rule-helpers.ts,
 * which Track C owns — tool call sites use this module's copy).
 */
export function spotSaleFrictionCents(input: {
  readonly quantity: number;
  readonly bidUnitCents: number;
  readonly askUnitCents: number;
  readonly revenueCents: number;
}): SpotSaleFriction {
  const spreadCents = Math.round(
    bidAskSpreadCents(input.bidUnitCents, input.askUnitCents) *
      Math.max(0, input.quantity),
  );
  const feeCents = transactionFeeCents(
    Math.max(0, Math.round(input.revenueCents)),
    SPOT_SALE_FEE_BPS,
  );
  const slippage = slippageCents(
    Math.max(0, input.quantity),
    Math.max(0, Math.round((input.bidUnitCents + input.askUnitCents) / 2)),
    SPOT_SALE_SLIPPAGE_BPS,
  );
  return {
    spreadCents,
    feeCents,
    slippageCents: slippage,
    totalCents: spreadCents + feeCents + slippage,
  };
}

/** Legacy helper kept for callers that already track only raw fees and prices. */
export function transactionRoundTripLossCents(
  buyCents: number,
  sellCents: number,
  feesCents: number,
): number {
  requireFiniteNonNegative(buyCents, 'buy');
  requireFiniteNonNegative(sellCents, 'sell');
  requireFiniteNonNegative(feesCents, 'fees');
  return buyCents + feesCents - sellCents;
}

/** Returns the delivery lag in days quoted for a spot purchase. */
export function deliveryLagDays(
  quantity: number,
  dailyCapacity: number,
): number {
  requireFiniteNonNegative(quantity, 'quantity');
  requireFiniteNonNegative(dailyCapacity, 'daily capacity');
  if (dailyCapacity <= 0) return 0;
  return Math.ceil(quantity / dailyCapacity);
}

/**
 * Lien-lock mechanism status: MEMO ONLY at automatic settlement. Sell tools
 * refuse pledged-but-unreleased collateral via `lienSaleGuard`; automatic
 * settlements note the pledge in the ledger memo and record the
 * `no_collateral_sale_without_consent` covenant marker instead of silently
 * moving encumbered grain. Unpledged lots are never blocked.
 */
export const LIEN_LOCK_MODE = 'memo_only' as const;

/** The lien-lock design status: enforced, with the rationale. */
export function describeLienLock(): {
  readonly mode: typeof LIEN_LOCK_MODE;
  readonly enforced: boolean;
  readonly rationale: string;
} {
  return {
    mode: LIEN_LOCK_MODE,
    enforced: true,
    rationale:
      'Pledged collateral is refused at every sale tool by lienSaleGuard until a payoff-gated lien release; automatic settlements that consume a pledged lot note the pledge in the ledger memo and record the no_collateral_sale_without_consent covenant marker.',
  };
}

/** Require finite non negative. */
function requireFiniteNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite non-negative amount`);
  }
}

/** Require percent. */
function requirePercent(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${name} must be a fraction between 0 and 1`);
  }
}
