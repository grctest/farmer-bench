// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
/**
 * Parcel buy/sell, rent/lease mechanics and grazing contracts. Buys close at
 * market value plus closing costs; sales report capital gains; crop-share
 * defaults to 50/50 yield and input splits. Hunting leases, conservation/utility
 * easements and water-quality trading credits are excluded and have no
 * representation here.
 */

/** Closing costs on parcel purchases, percent of market price. */
export const PARCEL_CLOSING_COST_PCT = 2;

export const LAND_MARK_APPRECIATION_PCT = 3;
export const LAND_MARK_MAX_YEARS = 10;
export const PARCEL_MAX_LTV_PCT = 80;

/** 50/50 crop-share split. */
export const CROP_SHARE_FIFTY_FIFTY_PCT = 50;

/** Practice and grain-bank premium band, cents per acre. */
export const PRACTICE_PREMIUM_CENTS_PER_ACRE = { min: 1000, max: 2000 };

/** Drainage-district assessment band on tiled parcels, cents per acre. */
export const DRAINAGE_ASSESSMENT_CENTS_PER_ACRE = { min: 500, max: 2500 };

/** Scenario-only seed-production premium band over base price, percent. */
export const SEED_PRODUCTION_PREMIUM_PCT = { min: 15, max: 25 };

/**
 * Annual land-value mark derived from the parcel's persisted book value and
 * elapsed years. The bounded index never lowers the book value and replaces the
 * former jump to a calibrated per-acre midpoint unrelated to recorded basis.
 */
export function revaluedLandQuoteCents(input: {
  readonly bookMarketValueCents: number;
  readonly acres: number;
  readonly yearIndex: number;
}): number {
  if (
    !Number.isSafeInteger(input.bookMarketValueCents) ||
    input.bookMarketValueCents <= 0
  ) {
    throw new RangeError('book market value must be a positive safe integer');
  }
  if (
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    !Number.isInteger(input.yearIndex) ||
    input.yearIndex < 0
  ) {
    throw new RangeError('revaluation needs positive acres and a valid year');
  }
  const years = Math.min(input.yearIndex, LAND_MARK_MAX_YEARS);
  const mark = Math.round(
    input.bookMarketValueCents *
      (1 + (LAND_MARK_APPRECIATION_PCT / 100) * years),
  );
  return Math.max(input.bookMarketValueCents, mark);
}

export function parcelMinimumDownPaymentCents(input: {
  readonly marketValueCents: number;
  readonly totalCents: number;
}): number {
  if (
    !Number.isSafeInteger(input.marketValueCents) ||
    input.marketValueCents <= 0 ||
    !Number.isSafeInteger(input.totalCents) ||
    input.totalCents <= 0
  ) {
    throw new RangeError('land value and price must be positive integers');
  }
  const maxLoanCents = Math.round(
    (input.marketValueCents * PARCEL_MAX_LTV_PCT) / 100,
  );
  return Math.max(
    0,
    Math.min(input.totalCents, input.totalCents - maxLoanCents),
  );
}

/** Closing costs in cents on a market-price purchase. */
export function parcelClosingCostsCents(priceCents: number): number {
  if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
    throw new RangeError('parcel price must be a non-negative safe integer');
  }
  return Math.round((priceCents * PARCEL_CLOSING_COST_PCT) / 100);
}

/** Signed capital gain (positive) or loss (negative) in cents on a parcel sale. */
export function parcelCapitalGainSignedCents(
  salePriceCents: number,
  costBasisCents: number,
): number {
  if (!Number.isSafeInteger(salePriceCents) || salePriceCents < 0) {
    throw new RangeError('sale price must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(costBasisCents) || costBasisCents < 0) {
    throw new RangeError('cost basis must be a non-negative safe integer');
  }
  return salePriceCents - costBasisCents;
}

/** Taxable capital gain in cents on a parcel sale against its cost basis. */
export function parcelCapitalGainCents(
  salePriceCents: number,
  costBasisCents: number,
): number {
  return Math.max(
    0,
    parcelCapitalGainSignedCents(salePriceCents, costBasisCents),
  );
}

export interface ParcelSaleBasisInput {
  readonly marketValueCents?: number | undefined;
  readonly purchasePriceCentsPerAcre?: number | null | undefined;
  readonly acres: number;
}

export function parcelCostBasisCents(input: ParcelSaleBasisInput): number {
  const perAcre = input.purchasePriceCentsPerAcre;
  if (
    perAcre !== null &&
    perAcre !== undefined &&
    Number.isFinite(perAcre) &&
    perAcre > 0 &&
    Number.isFinite(input.acres) &&
    input.acres > 0
  ) {
    const priceCents = Math.round(perAcre * input.acres);
    if (Number.isSafeInteger(priceCents) && priceCents > 0) {
      return priceCents + parcelClosingCostsCents(priceCents);
    }
  }
  if (
    input.marketValueCents !== undefined &&
    Number.isSafeInteger(input.marketValueCents) &&
    input.marketValueCents > 0
  ) {
    return input.marketValueCents;
  }
  return NaN;
}

export function parcelSaleQuoteCents(input: ParcelSaleBasisInput): number {
  if (
    input.marketValueCents !== undefined &&
    Number.isSafeInteger(input.marketValueCents) &&
    input.marketValueCents > 0
  ) {
    return input.marketValueCents;
  }
  return parcelCostBasisCents(input);
}

export function parcelSaleNetCashCents(quoteCents: number): number {
  if (!Number.isSafeInteger(quoteCents) || quoteCents < 0) {
    throw new RangeError('sale quote must be a non-negative safe integer');
  }
  return quoteCents - parcelClosingCostsCents(quoteCents);
}

/**
 * Buyout quote for the one `starting_lease` parcel: its own published
 * `buyout_price_cents_per_acre` in the catalog (the engine quote adds closing
 * costs). A parcel with no local buyout basis is not for sale — another
 * parcel's listing price is never a substitute.
 */
export function startingLeaseBuyoutPricePerAcreCents(parcel: {
  readonly buyout_price_cents_per_acre?: number | null;
}): number | null {
  const quote = parcel.buyout_price_cents_per_acre;
  if (quote === null || quote === undefined) return null;
  if (!Number.isSafeInteger(quote) || quote <= 0) return null;
  return quote;
}

/**
 * Flexible cash lease rent: base rent plus a revenue bonus above a trigger.
 * Bonus equals the positive over-trigger gap times the bonus share percent.
 */
export function flexLeaseRentWithTriggerCents(input: {
  readonly baseRentCents: number;
  readonly revenueCents: number;
  readonly triggerCents: number;
  readonly bonusSharePct: number;
}): number {
  for (const [label, value] of [
    ['base rent', input.baseRentCents],
    ['revenue', input.revenueCents],
    ['trigger', input.triggerCents],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be a non-negative safe integer`);
    }
  }
  if (
    !Number.isFinite(input.bonusSharePct) ||
    input.bonusSharePct < 0 ||
    input.bonusSharePct > 100
  ) {
    throw new RangeError('bonus share must be within 0-100%');
  }
  const gap = Math.max(0, input.revenueCents - input.triggerCents);
  return input.baseRentCents + Math.round((gap * input.bonusSharePct) / 100);
}

/** 50/50 crop-share settlement splitting yield revenue and input costs. */
export function cropShareFiftyFiftyCents(input: {
  readonly revenueCents: number;
  readonly seedCents: number;
  readonly fertilizerCents: number;
  readonly chemicalCents: number;
  readonly dryingCents: number;
}): { readonly landlordCents: number; readonly tenantCents: number } {
  for (const [label, value] of [
    ['revenue', input.revenueCents],
    ['seed', input.seedCents],
    ['fertilizer', input.fertilizerCents],
    ['chemical', input.chemicalCents],
    ['drying', input.dryingCents],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be a non-negative safe integer`);
    }
  }
  const sharePct = CROP_SHARE_FIFTY_FIFTY_PCT / 100;
  const landlordCents = Math.round(
    input.revenueCents * sharePct -
      (input.seedCents +
        input.fertilizerCents +
        input.chemicalCents +
        input.dryingCents) *
        sharePct,
  );
  const tenantCents =
    input.revenueCents -
    (input.seedCents +
      input.fertilizerCents +
      input.chemicalCents +
      input.dryingCents) -
    landlordCents;
  return { landlordCents, tenantCents };
}

/**
 * Pasture or grazing lease in cents: per-acre pricing when acres are given,
 * per-AUM pricing when animal-unit-months are given (exactly one basis).
 */
export function grazingLeaseCents(input: {
  readonly acres?: number;
  readonly rateCentsPerAcre?: number;
  readonly animalUnitMonths?: number;
  readonly rateCentsPerAum?: number;
}): number {
  const byAcre =
    input.acres !== undefined || input.rateCentsPerAcre !== undefined;
  const byAum =
    input.animalUnitMonths !== undefined || input.rateCentsPerAum !== undefined;
  if (byAcre === byAum) {
    throw new RangeError('grazing leases price by acres or by AUM, not both');
  }
  if (byAcre) {
    if (
      input.acres === undefined ||
      !Number.isFinite(input.acres) ||
      input.acres <= 0 ||
      input.rateCentsPerAcre === undefined ||
      !Number.isSafeInteger(input.rateCentsPerAcre) ||
      input.rateCentsPerAcre < 0
    ) {
      throw new RangeError('per-acre grazing needs positive acres and a rate');
    }
    return Math.round(input.acres * input.rateCentsPerAcre);
  }
  if (
    input.animalUnitMonths === undefined ||
    !Number.isFinite(input.animalUnitMonths) ||
    input.animalUnitMonths <= 0 ||
    input.rateCentsPerAum === undefined ||
    !Number.isSafeInteger(input.rateCentsPerAum) ||
    input.rateCentsPerAum < 0
  ) {
    throw new RangeError('per-AUM grazing needs positive AUM and a rate');
  }
  return Math.round(input.animalUnitMonths * input.rateCentsPerAum);
}

/** Drainage-district assessment in cents for tiled acres at a band rate. */
export function drainageAssessmentCents(
  tiledAcres: number,
  rateCentsPerAcre: number = Math.round(
    (DRAINAGE_ASSESSMENT_CENTS_PER_ACRE.min +
      DRAINAGE_ASSESSMENT_CENTS_PER_ACRE.max) /
      2,
  ),
): number {
  if (!Number.isFinite(tiledAcres) || tiledAcres < 0) {
    throw new RangeError('tiled acres must be finite and non-negative');
  }
  if (
    !Number.isSafeInteger(rateCentsPerAcre) ||
    rateCentsPerAcre < DRAINAGE_ASSESSMENT_CENTS_PER_ACRE.min ||
    rateCentsPerAcre > DRAINAGE_ASSESSMENT_CENTS_PER_ACRE.max
  ) {
    throw new RangeError('assessment rate must be within $5-$25/ac');
  }
  return Math.round(tiledAcres * rateCentsPerAcre);
}

/**
 * Scenario-only seed-production contract price: base plus the band-midpoint
 * 20% premium. Production contracts carry isolation, detasseling and harvest
 * rules via the scenario and are not standard catalog mechanics.
 */
export function seedProductionContractCents(baseCents: number): number {
  if (!Number.isSafeInteger(baseCents) || baseCents < 0) {
    throw new RangeError('base price must be a non-negative safe integer');
  }
  const midpointPct =
    (SEED_PRODUCTION_PREMIUM_PCT.min + SEED_PRODUCTION_PREMIUM_PCT.max) / 2;
  return Math.round(baseCents * (1 + midpointPct / 100));
}

/** Practice premium for verified no-till or cover crops, midpoint $15/ac. */
export function practicePremiumCentsPerAcre(): number {
  return Math.round(
    (PRACTICE_PREMIUM_CENTS_PER_ACRE.min +
      PRACTICE_PREMIUM_CENTS_PER_ACRE.max) /
      2,
  );
}
