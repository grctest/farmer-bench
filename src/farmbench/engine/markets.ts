/** Generates market conditions and executes commodity pricing and sale calculations. */
import { normal, rngPhaseCoordinate } from '../core/rng.ts';
import { postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Structured market close exchanged between markets callers. */
export interface MarketClose {
  readonly yearIndex: number;
  readonly day: number;
}

/** Structured market price profile exchanged between markets callers. */
export interface MarketPriceProfile {
  readonly basePriceCents: number;
  readonly preHarvestPeakDay: number;
  readonly harvestPeakDay: number;
}

/** Structured market state exchanged between markets callers. */
export interface MarketState {
  readonly pricesCents: Readonly<Record<string, number>>;
  readonly priceProfiles?: Readonly<Record<string, MarketPriceProfile>>;
  readonly lastClose?: MarketClose;
  readonly contracts?: readonly ForwardMarketingContract[];
  readonly positions?: readonly FuturesPosition[];
}

/**
 * Exchange-style hedge position. Futures are the agent's pre-harvest price lock:
 * a short locks today's price for future delivery, a long speculates on rises.
 * Provisional margin model: 8% initial, 4% maintenance with forced liquidation.
 */
export interface FuturesPosition {
  readonly id: string;
  readonly crop: string;
  readonly expiryDay: number;
  readonly expiryYearIndex: number;
  readonly quantityBu: number;
  readonly side: 'long' | 'short';
  readonly entryPriceCents: number;
  readonly marginCents: number;
}

// @lat: [[events-markets#Markets and risks#Contracts and futures]]
/** Initial margin as a share of position notional. Provisional. */
export const FUTURES_INITIAL_MARGIN_RATE = 0.08;

/** Maintenance margin share; breaching it forces liquidation. Provisional. */
export const FUTURES_MAINTENANCE_MARGIN_RATE = 0.04;

/** Named forward marketing contract type variant used across markets. */
export type ForwardMarketingContractType =
  | 'forward'
  | 'deferred_pay'
  | 'hta'
  | 'basis'
  | 'min_price';
/** Named contract delivery slot variant used across markets. */
export type ContractDeliverySlot = 'morning' | 'afternoon' | 'evening';
/** Returns the effective pricing variant of a contract, including state-valid HTA/basis/min-price terms. */
export function contractPricingType(
  contract: ForwardMarketingContract,
): ForwardMarketingContractType {
  return contract.pricingVariant ?? contract.type ?? 'forward';
}

/** Named forward marketing contract status variant used across markets. */
export type ForwardMarketingContractStatus =
  | 'open'
  | 'pending_payment'
  | 'settled'
  | 'defaulted';

/** Structured forward marketing contract exchanged between markets callers. */
export interface ForwardMarketingContract {
  readonly id: string;
  readonly type?: ForwardMarketingContractType;
  /** Pricing variant for HTA/basis/min-price terms; `type` stays `forward` in state so the contract invariant holds. */
  readonly pricingVariant?: ForwardMarketingContractType;
  readonly cropId: string;
  readonly buyer: string;
  readonly quantity: number;
  readonly unit: string;
  readonly priceCentsPerUnit: number;
  readonly deliveryYearIndex: number;
  readonly deliveryDay: number;
  readonly deliverySlot?: ContractDeliverySlot;
  readonly paymentYearIndex?: number;
  readonly paymentDay?: number;
  readonly status: ForwardMarketingContractStatus;
  readonly deliveredQuantity: number;
  readonly grossDeliveredQuantity?: number;
  readonly scaleShrinkQuantity?: number;
  readonly dryingFeeCents?: number;
  readonly receivableCents?: number;
  readonly shortfallQuantity: number;
  readonly settlementCents: number | null;
  /** Agreed basis (cents/unit over the delivery-day futures reference) for `basis` contracts. */
  readonly basisCentsPerUnit?: number;
  /** True once an HTA contract has been priced via `price_hta`. */
  readonly htaPriced?: boolean;
  /** Buyer receiving capacity for this contract (same unit as quantity). */
  readonly capacityBu?: number;
  /** Quality spec: lots wetter than this (moisture pct) are skipped at settle. */
  readonly maxMoisturePct?: number;
}

const BASE_PRICES_CENTS: Readonly<Record<string, number>> = {
  corn: 500,
  soybean: 1200,
  wheat: 600,
  oats: 350,
  barley: 450,
};

const DEFAULT_PRICE_PROFILES: Readonly<Record<string, MarketPriceProfile>> = {
  corn: {
    basePriceCents: BASE_PRICES_CENTS['corn'] ?? 500,
    preHarvestPeakDay: 150,
    harvestPeakDay: 225,
  },
  soybean: {
    basePriceCents: BASE_PRICES_CENTS['soybean'] ?? 1200,
    preHarvestPeakDay: 150,
    harvestPeakDay: 225,
  },
  wheat: {
    basePriceCents: BASE_PRICES_CENTS['wheat'] ?? 600,
    preHarvestPeakDay: 85,
    harvestPeakDay: 130,
  },
  oats: {
    basePriceCents: BASE_PRICES_CENTS['oats'] ?? 350,
    preHarvestPeakDay: 100,
    harvestPeakDay: 145,
  },
  barley: {
    basePriceCents: BASE_PRICES_CENTS['barley'] ?? 450,
    preHarvestPeakDay: 100,
    harvestPeakDay: 145,
  },
  sorghum: {
    basePriceCents: 500,
    preHarvestPeakDay: 175,
    harvestPeakDay: 240,
  },
  sunflower: {
    basePriceCents: 2_000,
    preHarvestPeakDay: 175,
    harvestPeakDay: 240,
  },
  canola: {
    basePriceCents: 1_800,
    preHarvestPeakDay: 150,
    harvestPeakDay: 215,
  },
  pumpkin: {
    basePriceCents: 1_500,
    preHarvestPeakDay: 220,
    harvestPeakDay: 270,
  },
  dry_bean: {
    basePriceCents: 3_000,
    preHarvestPeakDay: 175,
    harvestPeakDay: 235,
  },
  potato: {
    basePriceCents: 1_200,
    preHarvestPeakDay: 215,
    harvestPeakDay: 270,
  },
  sugar_beet: {
    basePriceCents: 600,
    preHarvestPeakDay: 220,
    harvestPeakDay: 275,
  },
  alfalfa: {
    basePriceCents: 15_000,
    preHarvestPeakDay: 150,
    harvestPeakDay: 200,
  },
};

const COMMON_DAILY_VOLATILITY = 0.006;
const CROP_DAILY_VOLATILITY = 0.012;
const DAILY_MEAN_REVERSION = 0.12;
const PRE_HARVEST_PREMIUM = 0.04;
const HARVEST_DISCOUNT = 0.1;

// @lat: [[events-markets#Markets and risks#Markets and prices]]
/** Initializes market state from the supplied inputs, applying required defaults. */
export function createMarketState(
  basePricesCents: Readonly<Record<string, number>> = {},
): MarketState {
  const priceProfiles: Record<string, MarketPriceProfile> = {
    ...DEFAULT_PRICE_PROFILES,
  };
  for (const [crop, basePriceCents] of Object.entries(basePricesCents)) {
    const key = marketCrop(crop);
    if (!Number.isSafeInteger(basePriceCents) || basePriceCents <= 0) {
      throw new RangeError(
        `market base price for ${crop} must be positive cents`,
      );
    }
    const profile =
      priceProfiles[key] ??
      ({
        basePriceCents,
        preHarvestPeakDay: 150,
        harvestPeakDay: 225,
      } satisfies MarketPriceProfile);
    priceProfiles[key] = { ...profile, basePriceCents };
  }
  return {
    pricesCents: Object.fromEntries(
      Object.entries(priceProfiles).map(([crop, profile]) => [
        crop,
        profile.basePriceCents,
      ]),
    ),
    priceProfiles,
  };
}

/** Returns the provisional seasonal reference factor for a commodity and crop-year day. */
export function seasonalMarketFactor(
  crop: string,
  day: number,
  profiles: Readonly<
    Record<string, MarketPriceProfile>
  > = DEFAULT_PRICE_PROFILES,
): number {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('market day must be an integer from 1 to 365');
  }
  const profile = profiles[marketCrop(crop)];
  if (profile === undefined) {
    throw new TypeError(`crop ${crop} has no market price profile`);
  }
  const preHarvestDistance = circularDayDistance(
    day,
    profile.preHarvestPeakDay,
  );
  const harvestDistance = circularDayDistance(day, profile.harvestPeakDay);
  const preHarvestPulse = Math.exp(-0.5 * (preHarvestDistance / 45) ** 2);
  const harvestPulse = Math.exp(-0.5 * (harvestDistance / 36) ** 2);
  return (
    1 + PRE_HARVEST_PREMIUM * preHarvestPulse - HARVEST_DISCOUNT * harvestPulse
  );
}

/** Advances market prices by one simulation step while preserving its state rules. */
export function stepMarketPrices(
  state: MarketState,
  seed: string,
  day: number,
  phase: string,
  yearIndex = 0,
): MarketState {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('market day must be an integer from 1 to 365');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('market year index must be a non-negative integer');
  }
  if (phase !== 'evening') return state;
  if (state.lastClose?.yearIndex === yearIndex && state.lastClose.day === day) {
    return state;
  }

  const next: Record<string, number> = {};
  const commonShock = normal(
    seed,
    'markets',
    day,
    rngPhaseCoordinate(yearIndex, 'evening', 'market', 'crop-index'),
    0,
    0,
    COMMON_DAILY_VOLATILITY,
  );
  const innovationVariance =
    COMMON_DAILY_VOLATILITY ** 2 + CROP_DAILY_VOLATILITY ** 2;
  const stationaryVariance =
    innovationVariance / (1 - (1 - DAILY_MEAN_REVERSION) ** 2);

  for (const [crop, price] of Object.entries(state.pricesCents)) {
    const profile = state.priceProfiles?.[crop] ?? DEFAULT_PRICE_PROFILES[crop];
    if (profile === undefined) {
      next[crop] = price;
      continue;
    }
    const priorSeasonalFactor =
      state.lastClose === undefined
        ? 1
        : seasonalMarketFactor(crop, state.lastClose.day, state.priceProfiles);
    const priorTarget = profile.basePriceCents * priorSeasonalFactor;
    const priorDeviation = Math.log(price / priorTarget);
    const cropShock = normal(
      seed,
      'markets',
      day,
      rngPhaseCoordinate(yearIndex, 'evening', 'crop', crop),
      0,
      0,
      CROP_DAILY_VOLATILITY,
    );
    const deviation =
      (1 - DAILY_MEAN_REVERSION) * priorDeviation + commonShock + cropShock;
    const target =
      profile.basePriceCents *
      seasonalMarketFactor(crop, day, state.priceProfiles);
    next[crop] = Math.max(
      1,
      Math.round(target * Math.exp(deviation - stationaryVariance / 2)),
    );
  }
  return {
    ...state,
    pricesCents: next,
    lastClose: { yearIndex, day },
  };
}

/** Returns a crop's current market price, falling back to its reference profile. */
export function marketPrice(state: MarketState, crop: string): number {
  return state.pricesCents[marketCrop(crop)] ?? 0;
}

/** Maps crop names to the commodity key used by market profiles. */
export function marketCrop(cropId: string): string {
  if (cropId === 'corn_early') return 'corn';
  if (cropId === 'winter_wheat') return 'wheat';
  return cropId;
}

/** Sells crop at the current spot price and records the resulting proceeds. */
export function sellSpot(
  farm: FarmState,
  crop: string,
  quantity: number,
  priceCentsPerUnit: number,
  postingClock = farm.clock,
  dryingFeeCents = 0,
  paidQuantity = quantity,
  postingMemo = `Spot sale: ${crop}`,
): {
  state: FarmState;
  revenueCents: number;
  grossRevenueCents: number;
  dryingFeeCents: number;
  paidQuantity: number;
  scaleShrinkQuantity: number;
  scaleShrinkPct: number;
} {
  assertSaleAmounts(quantity, priceCentsPerUnit);
  const lot = farm.inventory.find(
    (item) => item.productId === crop && item.quantity > 0,
  );
  if (lot === undefined) {
    throw new RangeError(`no inventory lot for ${crop}`);
  }
  return sellSpotLot(
    farm,
    lot.id,
    crop,
    quantity,
    priceCentsPerUnit,
    postingClock,
    dryingFeeCents,
    paidQuantity,
    postingMemo,
  );
}

/** Sells a stored lot at spot, applying its grade and quantity adjustments. */
export function sellSpotLot(
  farm: FarmState,
  lotId: string,
  crop: string,
  quantity: number,
  priceCentsPerUnit: number,
  postingClock = farm.clock,
  dryingFeeCents = 0,
  paidQuantity = quantity,
  postingMemo = `Spot sale: ${crop}`,
  settlementAccount: 'cash' | 'receivables' = 'cash',
): {
  state: FarmState;
  revenueCents: number;
  grossRevenueCents: number;
  dryingFeeCents: number;
  paidQuantity: number;
  scaleShrinkQuantity: number;
  scaleShrinkPct: number;
} {
  assertSaleAmounts(quantity, priceCentsPerUnit);
  if (!Number.isSafeInteger(dryingFeeCents) || dryingFeeCents < 0) {
    throw new RangeError('drying fee must be non-negative whole cents');
  }
  if (
    !Number.isFinite(paidQuantity) ||
    paidQuantity <= 0 ||
    paidQuantity > quantity
  ) {
    throw new RangeError(
      'paid sale quantity must be positive and no greater than delivered quantity',
    );
  }
  const lotIndex = farm.inventory.findIndex((lot) => lot.id === lotId);
  const lot = farm.inventory[lotIndex];
  if (
    lot === undefined ||
    lot.productId !== crop ||
    lot.quantity <= 0 ||
    lot.quantity < quantity
  ) {
    throw new RangeError(`insufficient ${crop} inventory`);
  }
  const grossRevenueCents = Math.round(paidQuantity * priceCentsPerUnit);
  if (!Number.isSafeInteger(grossRevenueCents) || grossRevenueCents <= 0) {
    throw new RangeError('sale proceeds must be positive safe cents');
  }
  const revenueCents = grossRevenueCents - dryingFeeCents;
  if (settlementAccount === 'receivables' && revenueCents < 0) {
    throw new RangeError('deferred sale fees cannot exceed gross proceeds');
  }
  const cashCents =
    farm.finance.cashCents + (settlementAccount === 'cash' ? revenueCents : 0);
  if (!Number.isSafeInteger(cashCents)) {
    throw new RangeError('sale proceeds exceed the safe cash balance');
  }
  const inventoryValueReduction =
    quantity === lot.quantity
      ? lot.valueCents
      : Math.round((lot.valueCents * quantity) / lot.quantity);
  const inventory = farm.inventory.map((item, index) =>
    index === lotIndex
      ? {
          ...item,
          quantity: item.quantity - quantity,
          valueCents: Math.max(0, item.valueCents - inventoryValueReduction),
        }
      : item,
  );
  const proceedsAccount = settlementAccount === 'cash' ? 'cash' : 'receivables';
  const entries = [
    ...(revenueCents > 0
      ? [
          {
            accountId: proceedsAccount,
            direction: 'debit' as const,
            amountCents: revenueCents,
          },
        ]
      : revenueCents < 0
        ? [
            {
              accountId: proceedsAccount,
              direction: 'credit' as const,
              amountCents: -revenueCents,
            },
          ]
        : []),
    ...(dryingFeeCents > 0
      ? [
          {
            accountId: 'storage',
            direction: 'debit' as const,
            amountCents: dryingFeeCents,
          },
        ]
      : []),
    {
      accountId: 'crop_sales',
      direction: 'credit' as const,
      amountCents: grossRevenueCents,
    },
  ];
  const ledger = postLedgerEntry(
    farm.ledger,
    postingClock,
    postingMemo,
    entries,
  );
  return {
    state: {
      ...farm,
      finance: {
        ...farm.finance,
        cashCents,
      },
      inventory,
      ledger,
    },
    revenueCents,
    grossRevenueCents,
    dryingFeeCents,
    paidQuantity,
    scaleShrinkQuantity: quantity - paidQuantity,
    scaleShrinkPct: ((quantity - paidQuantity) / quantity) * 100,
  };
}

/** Checks the sale amounts invariant and throws if the state is inconsistent. */
function assertSaleAmounts(quantity: number, priceCentsPerUnit: number): void {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('sale quantity must be positive');
  }
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit <= 0) {
    throw new RangeError('sale price must be positive whole cents');
  }
}

/** Measures the shortest distance between two days across the crop-year boundary. */
function circularDayDistance(left: number, right: number): number {
  const difference = Math.abs(left - right);
  return Math.min(difference, 365 - difference);
}

/** Applies storage shrink to the current farm state. */
export function applyStorageShrink(
  quantity: number,
  shrinkRate: number,
): number {
  return Math.max(0, Math.round(quantity * (1 - shrinkRate)));
}

/** Grain grade ladder used when Night shrink ages a stored lot. */
const GRAIN_AGE_LADDER: readonly string[] = [
  'US No. 1',
  'US No. 2',
  'US No. 3',
  'feed',
];

/**
 * Ages a stored grain grade from cumulative storage loss and tonight's shrink.
 * Only recognized US-number grades move; specialty grades are left untouched so
 * malting/identity-preserved lots keep their contract designation.
 */
export function grainGradeAfterAging(
  grade: string | null | undefined,
  cumulativeLossPct: number,
  nightlyShrinkShare: number,
): string | null | undefined {
  if (grade === null || grade === undefined) return grade;
  const index = GRAIN_AGE_LADDER.indexOf(grade);
  if (index < 0) return grade;
  const cumulative = Math.max(
    0,
    Number.isFinite(cumulativeLossPct) ? cumulativeLossPct : 0,
  );
  const nightly = Math.max(
    0,
    Number.isFinite(nightlyShrinkShare) ? nightlyShrinkShare : 0,
  );
  const steps = Math.floor(cumulative * 10 + nightly * 1000);
  return GRAIN_AGE_LADDER[Math.min(GRAIN_AGE_LADDER.length - 1, index + steps)];
}
