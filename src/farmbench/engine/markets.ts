/** Generates market conditions and executes commodity pricing and sale calculations. */

import {
  catalogBasePriceForMarket,
  cropBasePriceConstantId,
} from '../catalog/crop-base-prices.ts';
import { MARKET_SEASONAL_CALIBRATION } from '../catalog/market-calibration.ts';
import { ToolInputError } from '../core/errors.ts';
import { assertNonNegativeInteger } from '../core/money.ts';
import { normal, rngPhaseCoordinate } from '../core/rng.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import { futuresExpiryFeeBps } from './calibrated-finance.ts';
import type { Phase } from './clock.ts';
import { settlementGradeForLot } from './drying.ts';
import { FLOWER_SALE_UNIT, isFlowerCropId } from './flower-contract.ts';
import { traceabilityComplete } from './food-safety.ts';
import type { ForageState } from './forage.ts';
import { type LedgerState, postLedgerEntry } from './ledger.ts';
import { lienSaleStatusForLot } from './lender.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  cropShareReservedQuantity,
  hasOpenBuyerContract,
  haulReservedQuantity,
  lotQualityPricingInputs,
  type SettledLotPrice,
  settledLotPriceCents,
} from './market-sale-paths.ts';
import { COUNTERPARTY } from './reputation.ts';
import type { InventoryStorageQualityState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import {
  consumeInventoryQuantity,
  storagePestBuyerGate,
} from './storage-logistics.ts';
import { gradedLotSettlementBlock } from './value-added-processing.ts';

/** Structured market close exchanged between markets callers. */
export interface MarketClose {
  readonly yearIndex: number;
  readonly day: number;
}

/** One bounded, realized market close retained for forecast verification. */
export interface MarketCloseHistoryRecord extends MarketClose {
  readonly pricesCents: Readonly<Record<string, number>>;
}

/** Maximum realized close history retained on one market state. */
export const MARKET_CLOSE_HISTORY_LIMIT = 3650;

/** Structured market price profile exchanged between markets callers. */
export interface MarketPriceProfile {
  readonly basePriceCents: number;
  readonly preHarvestPeakDay: number;
  readonly harvestPeakDay: number;
  /**
   * Optional per-profile seasonal shape. Purpose: a crop whose market is
   * driven by a single gift-holiday pulse (ornamentals) can carry a pulse
   * wide or strong enough to clear the stationary noise band without
   * rescaling the grain profiles that share `seasonalMarketFactor`. Absent
   * fields fall back to the published global defaults.
   */
  readonly preHarvestPremium?: number;
  readonly harvestDiscount?: number;
  readonly preHarvestWidthDays?: number;
  readonly harvestWidthDays?: number;
  /**
   * Optional per-crop daily log-volatility. Purpose: ornamentals trade on
   * their own demand pulse instead of inheriting the grain/oilseed noise
   * band. Absent falls back to `CROP_DAILY_VOLATILITY`.
   */
  readonly volatility?: number;
  /**
   * Unit the base price is quoted in (cents per unit). Grain and livestock
   * references stay per bushel; ornamentals are quoted per bunch.
   * Purpose: keeps a 650c/bunch quote from being read as 650c/bu at sale.
   * Owner: engine/markets.ts. Sync: `marketPriceUnit` reads this field first,
   * then the published per-crop unit map, then the flower contract.
   */
  readonly unit?: string;
}

/** Provenance attached to an engine base-price quote. */
export interface MarketPriceProvenance {
  readonly sourceId: string;
  readonly sourceLabel: string;
  readonly confidence: 'low' | 'medium' | 'high';
  readonly citation: string;
  /**
   * True when `sourceId` resolves to a row in SOURCE_REGISTER or
   * PROVISIONAL_REGISTER, so an agent can tell a registered quote from a bare
   * code literal or catalog JSON pointer.
   */
  readonly provenanceRegistered?: boolean;
}

/** Structured market state exchanged between markets callers. */
export interface MarketState {
  readonly pricesCents: Readonly<Record<string, number>>;
  readonly priceProfiles?: Readonly<Record<string, MarketPriceProfile>>;
  readonly lastClose?: MarketClose;
  readonly closeHistory?: readonly MarketCloseHistoryRecord[];
  readonly contracts?: readonly ForwardMarketingContract[];
  readonly positions?: readonly FuturesPosition[];
  /** Unshocked engine close used as the base for event bumps and mark-to-market. */
  readonly basePricesCents?: Readonly<Record<string, number>>;
  /** Active price-spike multiplier applied to the unshocked close. */
  readonly spikeMultiplier?: number;
  /** Source of each base-price quote, projected from catalog provenance when supplied. */
  readonly priceProvenance?: Readonly<Record<string, MarketPriceProvenance>>;
}

// @lat: [[marketing-channels#Marketing channels#Marketing plans]]
/** Records or replaces one date's realized close without growing the history unbounded. */
export function recordMarketClose(
  market: MarketState,
  close: MarketClose,
): MarketState {
  const history = (market.closeHistory ?? []).filter(
    (record) =>
      record.yearIndex !== close.yearIndex || record.day !== close.day,
  );
  history.push({
    ...close,
    pricesCents: { ...market.pricesCents },
  });
  return {
    ...market,
    closeHistory: history.slice(-MARKET_CLOSE_HISTORY_LIMIT),
  };
}

/**
 * Exchange-style hedge position. Futures are the agent's pre-harvest price lock:
 * a short locks today's price for future delivery, a long speculates on rises.
 * Provisional margin model: 8% initial, 6% maintenance with forced liquidation.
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
  /** Engine mark at the last nightly mark-to-market, in cents per unit. */
  readonly markCents?: number;
  /** Unrealized P&L at the last nightly mark-to-market, in cents. */
  readonly unrealizedCents?: number;
  /** Maintenance floor persisted by the last nightly mark-to-market, in cents. */
  readonly marginFloorCents?: number;
  /** Crop-year index of the last nightly mark. */
  readonly lastMarkYearIndex?: number;
  /** Crop-year day of the last nightly mark. */
  readonly lastMarkDay?: number;
  /** Crop-year day by which an open margin call must be cured. */
  readonly marginCallDeadlineDay?: number;
  /** Crop-year index of an open margin call. */
  readonly marginCallYearIndex?: number;
}

// @lat: [[events-markets#Markets and risks#Contracts and futures]]
/** Initial margin as a share of position notional. Provisional. */
export const FUTURES_INITIAL_MARGIN_RATE = 0.08;

/**
 * Maintenance margin share; breaching it forces liquidation. Calibrated below
 * the 8% initial deposit so an ordinary adverse move can reach a margin call;
 * the previous 0.04 required an implausible move and made calls unreachable.
 */
export const FUTURES_MAINTENANCE_MARGIN_RATE = 0.06;

/** Daily carry applied to a deferred futures quote (basis points per day). */
export const FUTURES_CARRY_BPS_PER_DAY = 0.6;

/**
 * Legacy convergence horizon retained for published-constant compatibility.
 * Purpose: the futures mark now prices from the entry quote authority, so any
 * convergence shape must anchor to days since entry, never to days remaining
 * against an unadjusted entry. Owner: markets.
 */
export const FUTURES_CONVERGENCE_DAYS = 120;

// @lat: [[finance#Finance and capital#Final finance parity pass]]
/**
 * Prompt-compatible aliases for the published futures constants. Purpose:
 * audit prompts cite the underscore-led names; these forward to the single
 * authorities above so no second, divergent value exists. Owner: markets.
 * Sync: update these only when the canonical constant changes.
 */
export const _MAINTENANCE_MARGIN_RATE = FUTURES_MAINTENANCE_MARGIN_RATE;
export const _CARRY_BPS_PER_DAY = FUTURES_CARRY_BPS_PER_DAY;
export const _CONVERGENCE_DAYS = FUTURES_CONVERGENCE_DAYS;

/**
 * Provisional exchange, clearing and brokerage fee per traded side of a futures or
 * option position, in basis points of notional, charged exactly once per side
 * through `postExchangeFee`.
 */
export const EXCHANGE_FEE_BPS = 1;

/** Smallest exchange fee per traded side, so a tiny position is not free. */
export const EXCHANGE_FEE_MIN_CENTS = 1;

/**
 * Exchange fee for one traded side. Notional is the traded price times the
 * quantity in the position's own unit; a non-positive notional is not charged
 * because no contract changed hands. A futures caller passes `daysToExpiry`
 * so the per-side rate follows [[calibrated-finance#CONTRACT_FEE_BANDS]];
 * omitting it keeps the flat published `EXCHANGE_FEE_BPS` rate (options and
 * legacy callers).
 */
export function exchangeFeeCents(
  notionalCents: number,
  daysToExpiry?: number,
): number {
  if (daysToExpiry !== undefined) {
    return futuresExchangeFeeCents(notionalCents, daysToExpiry);
  }
  if (!Number.isFinite(notionalCents) || notionalCents <= 0) return 0;
  return Math.max(
    EXCHANGE_FEE_MIN_CENTS,
    Math.round((notionalCents * EXCHANGE_FEE_BPS) / 10_000),
  );
}

/**
 * Futures per-side exchange fee for a contract with a known time to expiry.
 * Owner: markets. Sync: the band lives in `CONTRACT_FEE_BANDS.futuresExpiry`.
 */
export function futuresExchangeFeeCents(
  notionalCents: number,
  daysToExpiry: number,
): number {
  if (!Number.isFinite(notionalCents) || notionalCents <= 0) return 0;
  const bps = futuresExpiryFeeBps(daysToExpiry);
  return Math.max(
    EXCHANGE_FEE_MIN_CENTS,
    Math.round((notionalCents * bps) / 10_000),
  );
}

/**
 * Posts one exchange fee against cash and returns the ledger plus the amount
 * actually charged. `onceKey` makes the posting idempotent: a replayed
 * open/close cannot charge the same side twice, and the reported fee is zero
 * when the key was already present. Owner: markets.
 */
export function postExchangeFee(
  ledger: LedgerState,
  clock: {
    readonly day: number;
    readonly phase: Phase;
    readonly ticks: number;
  },
  memo: string,
  onceKey: string,
  notionalCents: number,
  daysToExpiry?: number,
): { readonly ledger: LedgerState; readonly feeCents: number } {
  const feeCents = exchangeFeeCents(notionalCents, daysToExpiry);
  if (feeCents <= 0) return { ledger, feeCents: 0 };
  const next = postLedgerEntry(
    ledger,
    clock,
    memo,
    [
      { accountId: 'marketing', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
    onceKey,
  );
  return { ledger: next, feeCents: next === ledger ? 0 : feeCents };
}

// @lat: [[tools#Agent tools#Tool contracts and perception]]
/**
 * Caller price aliases that are never accepted as an authoritative sale or
 * position mark. Sale tools derive their price from the engine quote and may
 * report whichever of these aliases a caller attempted in `ignoredArgs`.
 */
export const IGNORED_SALE_PRICE_ARGS: readonly string[] = [
  'priceCents',
  'price',
  'price_cents',
  'priceCentsPerUnit',
  'priceCentsPerKg',
  'pricePerKg',
  'unitPriceCents',
  'price_per_unit',
  'priceCentsPerBu',
  'price_cents_per_bu',
  'entryPriceCents',
  'entry_price_cents',
  'exitPriceCents',
  'exit_price_cents',
  'priceCentsPerCwt',
  'price_cents_per_cwt',
  'priceCentsPerLb',
  'price_cents_per_lb',
  'basisCentsPerBu',
  'basis_cents_per_bu',
  'premiumCentsPerBu',
  'premium_cents_per_bu',
  'salePriceCents',
  'valueCents',
  'value_cents',
  'lotValueCents',
  'premiumCents',
  'premiumCentsPerUnit',
  'premiumPct',
  'premiumPercent',
  'premium_pct',
  'underlyingPriceCents',
  'markCents',
  'markValueCents',
];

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
  | 'defaulted'
  /**
   * Excused non-performance written by force-majeure relief or cancellation.
   * `info-state.ts#isRelievedOrCancelledStatus` is the shared predicate; the
   * invariant hub accepts these only with every settlement field at zero.
   */
  | 'relieved'
  | 'cancelled';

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
  /** Quantity excused because the delivered lot missed the contract moisture spec. */
  readonly moistureRejectedQuantity?: number;
  readonly dryingFeeCents?: number;
  readonly receivableCents?: number;
  readonly shortfallQuantity: number;
  readonly settlementCents: number | null;
  /** Force-majeure relief reconciliation posted once at the delivery date. */
  readonly reconciliationCents?: number;
  /** Agreed basis (cents/unit over the delivery-day futures reference) for `basis` contracts. */
  readonly basisCentsPerUnit?: number;
  /** True once an HTA contract has been priced via `price_hta`. */
  readonly htaPriced?: boolean;
  /** Buyer receiving capacity for this contract (same unit as quantity). */
  readonly capacityBu?: number;
  /** Quality spec: lots wetter than this (moisture pct) are skipped at settle. */
  readonly maxMoisturePct?: number;
  /** Signing-time fees charged for this contract (basis/HTA/min-price/storage). */
  readonly signingFeeCents?: number;
}

/**
 * Default quote unit for references that do not publish one. Purpose: the
 * existing grain and livestock term structure is per bushel, so an omitted
 * unit must keep that meaning instead of becoming ambiguous. Owner:
 * engine/markets.ts. Sync: every non-flower profile inherits this unit.
 */
export const DEFAULT_MARKET_PRICE_UNIT = 'bu';

/**
 * Published quote-unit overrides by crop: ornaments are count-based (never bushels)
 * and oilseed sunflower is quoted per pound. A profile's explicit `unit` wins.
 */
export const MARKET_PRICE_UNITS: Readonly<Record<string, string>> = {
  cut_flowers: FLOWER_SALE_UNIT,
  sunflower_flowers: FLOWER_SALE_UNIT,
  sunflower: 'lb',
};

/**
 * Resolves the authoritative quote unit for a crop. Purpose: one derivation
 * feeds price validation, direct-channel capacity keys and observation rows,
 * so no path can silently reinterpret a bunch as a bushel or a ton. Owner:
 * engine/markets.ts. Sync: reads profile.unit, then MARKET_PRICE_UNITS, then
 * the flower contract identity.
 */
export function marketPriceUnit(
  crop: string,
  profiles: Readonly<
    Record<string, MarketPriceProfile>
  > = DEFAULT_PRICE_PROFILES,
): string {
  const key = marketCrop(crop);
  // Finished value-added goods are packed and sold by mass, never by the
  // bushel default the grain term structure inherits.
  if (key.startsWith('processed_')) return 'kg';
  return (
    profiles[key]?.unit ??
    MARKET_PRICE_UNITS[key] ??
    (isFlowerCropId(key) ? FLOWER_SALE_UNIT : DEFAULT_MARKET_PRICE_UNIT)
  );
}

/**
 * Catalog base price for a market crop profile. Purpose: the fallback profile
 * table and a normal catalog-seeded run must quote the same number, so the
 * fallback cannot drift into a stale code literal. `hay`, `silage`, `cattle`
 * and `hog` have no crop catalog base price and stay explicit literals below.
 */
function catalogProfileBasePriceCents(cropId: string): number {
  const row = catalogBasePriceForMarket(cropId);
  if (row === undefined) {
    throw new TypeError(`catalog has no base_price for crop ${cropId}`);
  }
  return row.amountCents;
}

/**
 * Quote unit for a catalog-backed fallback profile. Purpose: a profile must
 * carry the catalog unit (`lb`, `cwt`, `t`, `bu`) so `marketPriceUnit` cannot
 * silently relabel a pound or ton quote as bushels when no catalog bundle
 * supplied an explicit `market_profile.unit`.
 */
function catalogProfileUnit(cropId: string): string | undefined {
  return catalogBasePriceForMarket(cropId)?.unit;
}

/**
 * Documented fallback seasonal profiles. Base prices are read from the crop
 * catalog itself (corn 460c, soybean 1150c, ...) so the no-catalog path cannot
 * quote a literal the catalog does not publish; the peak days remain
 * provisional code literals.
 */
const DEFAULT_PRICE_PROFILES_BASE: Readonly<
  Record<string, MarketPriceProfile>
> = {
  corn: {
    basePriceCents: catalogProfileBasePriceCents('corn'),
    preHarvestPeakDay: 150,
    harvestPeakDay: 225,
  },
  soybean: {
    basePriceCents: catalogProfileBasePriceCents('soybean'),
    preHarvestPeakDay: 150,
    harvestPeakDay: 225,
  },
  wheat: {
    basePriceCents: catalogProfileBasePriceCents('wheat'),
    preHarvestPeakDay: 85,
    harvestPeakDay: 130,
  },
  oats: {
    basePriceCents: catalogProfileBasePriceCents('oats'),
    preHarvestPeakDay: 100,
    harvestPeakDay: 145,
  },
  barley: {
    basePriceCents: catalogProfileBasePriceCents('barley'),
    preHarvestPeakDay: 100,
    harvestPeakDay: 145,
  },
  sorghum: {
    basePriceCents: catalogProfileBasePriceCents('sorghum'),
    preHarvestPeakDay: 175,
    harvestPeakDay: 240,
  },
  // Sunflower is a pound-quoted oilseed: the catalog base price is 25c/lb
  // (about $7.50/bu at the 30 lb/bu test weight), so the fallback must use the
  // same per-pound basis instead of a $20/bu literal that no outlet agrees on.
  sunflower: {
    basePriceCents: catalogProfileBasePriceCents('sunflower'),
    preHarvestPeakDay: 175,
    harvestPeakDay: 240,
  },
  // Canola harvests Jul 25 - Aug 15 = run days 147-168; peak at window midpoint.
  canola: {
    basePriceCents: catalogProfileBasePriceCents('canola'),
    preHarvestPeakDay: 120,
    harvestPeakDay: 158,
  },
  // Pumpkin harvests Oct 1 - Oct 20 = run days 215-234; peak at window midpoint.
  pumpkin: {
    basePriceCents: catalogProfileBasePriceCents('pumpkin'),
    preHarvestPeakDay: 190,
    harvestPeakDay: 225,
  },
  // Dry bean harvests Sep 20 - Oct 20 = run days 204-234; peak at window midpoint.
  dry_bean: {
    basePriceCents: catalogProfileBasePriceCents('dry_bean'),
    preHarvestPeakDay: 175,
    harvestPeakDay: 219,
  },
  // Potato harvests Aug 15 - Oct 15 = run days 168-229; peak at window midpoint.
  potato: {
    basePriceCents: catalogProfileBasePriceCents('potato'),
    preHarvestPeakDay: 160,
    harvestPeakDay: 199,
  },
  sugar_beet: {
    // Catalog sugar beet is 4,800c/t; the fallback must not underprice it 8x
    // when no catalog is loaded. Harvests Sep 20 - Nov 15 = run days 204-260;
    // peak at window midpoint.
    basePriceCents: catalogProfileBasePriceCents('sugar_beet'),
    preHarvestPeakDay: 190,
    harvestPeakDay: 232,
  },
  alfalfa: {
    basePriceCents: catalogProfileBasePriceCents('alfalfa'),
    preHarvestPeakDay: 140,
    harvestPeakDay: 152,
  },
  hay: {
    basePriceCents: 18,
    preHarvestPeakDay: 160,
    harvestPeakDay: 210,
    unit: 'kg',
  },
  silage: {
    basePriceCents: 6,
    preHarvestPeakDay: 155,
    harvestPeakDay: 205,
    unit: 'kg',
  },
  // Report-day targets for the livestock-on-feed announcement. Without real
  // quote keys the day-210 step was drawn but no price moved.
  cattle: {
    basePriceCents: 150_000,
    preHarvestPeakDay: 210,
    harvestPeakDay: 210,
  },
  hog: {
    basePriceCents: 45_000,
    preHarvestPeakDay: 210,
    harvestPeakDay: 210,
  },
  // Ornamental profiles are cents per bunch, not per bushel: the pre-harvest
  // peak carries the gift-holiday demand pulse, the harvest peak the summer
  // wedding/late-season cut window. Provisional pending a flower buyer quote.
  // Peak days sit inside the catalog cut windows (1 Jun - 20 Sep, run days
  // 93-204): run day 126 is 4 July (holiday gifting) and 204 is 20 September
  // (last cut). A 10% pulse clears the ~2.8% stationary noise band.
  cut_flowers: {
    basePriceCents: catalogProfileBasePriceCents('cut_flowers'),
    preHarvestPeakDay: 126,
    harvestPeakDay: 204,
    preHarvestPremium: 0.1,
    preHarvestWidthDays: 18,
    harvestDiscount: 0.1,
    harvestWidthDays: 24,
    volatility: 0.012,
    unit: FLOWER_SALE_UNIT,
  },
  sunflower_flowers: {
    basePriceCents: catalogProfileBasePriceCents('sunflower_flowers'),
    preHarvestPeakDay: 146,
    harvestPeakDay: 204,
    preHarvestPremium: 0.1,
    preHarvestWidthDays: 18,
    harvestDiscount: 0.1,
    harvestWidthDays: 24,
    volatility: 0.012,
    unit: FLOWER_SALE_UNIT,
  },
};

/**
 * Documented fallback seasonal profiles with each catalog crop's quote unit
 * filled from the shipped catalog (`lb`, `cwt`, `t`, `bu` or `bunch`), so a
 * value-unit crop cannot silently report a bushel quote.
 */
export const DEFAULT_PRICE_PROFILES: Readonly<
  Record<string, MarketPriceProfile>
> = Object.fromEntries(
  Object.entries(DEFAULT_PRICE_PROFILES_BASE).map(([crop, profile]) => {
    if (profile.unit !== undefined) return [crop, profile];
    const unit = catalogProfileUnit(crop);
    return [crop, unit === undefined ? profile : { ...profile, unit }];
  }),
);

/**
 * Provenance for a no-catalog base price when the crop has no catalog row.
 */
export const MARKET_BASE_PRICE_FALLBACK_PROVENANCE: MarketPriceProvenance = {
  sourceId: 'code-literal:markets.ts#DEFAULT_PRICE_PROFILES',
  sourceLabel:
    'Provisional code-literal base price (catalog value when supplied)',
  confidence: 'low',
  citation:
    'src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES; catalog crops carry provenance.economics',
};

/**
 * Provenance for a crop base price resolved from the shipped crop catalog:
 * the same `crop-base-price-<crop>` id the provisional register carries, so
 * the agent-facing `priceSourceId` traces to a register row.
 */
export function catalogMarketBasePriceProvenance(
  crop: string,
): MarketPriceProvenance {
  const row = catalogBasePriceForMarket(crop);
  if (row === undefined) return MARKET_BASE_PRICE_FALLBACK_PROVENANCE;
  return {
    sourceId: cropBasePriceConstantId(row.cropId),
    sourceLabel: 'Catalog crop base price (provisional register)',
    confidence: 'low',
    citation: `catalog/data/crops/${row.cropId}.json#provenance.economics`,
    provenanceRegistered: true,
  };
}

const COMMON_DAILY_VOLATILITY =
  MARKET_SEASONAL_CALIBRATION.commonDailyVolatility;
const CROP_DAILY_VOLATILITY = MARKET_SEASONAL_CALIBRATION.cropDailyVolatility;
const DAILY_MEAN_REVERSION = MARKET_SEASONAL_CALIBRATION.meanReversion;
const PRE_HARVEST_PREMIUM = MARKET_SEASONAL_CALIBRATION.preHarvestPremium;
const HARVEST_DISCOUNT = MARKET_SEASONAL_CALIBRATION.harvestDiscount;
const PRE_HARVEST_WIDTH_DAYS = MARKET_SEASONAL_CALIBRATION.preHarvestWidthDays;
const HARVEST_WIDTH_DAYS = MARKET_SEASONAL_CALIBRATION.harvestWidthDays;

// @lat: [[events-markets#Markets and risks#Markets and prices]]
/** Initializes market state from the supplied inputs, applying required defaults. */
export function createMarketState(
  basePricesCents: Readonly<Record<string, number>> = {},
  provenance: Readonly<Record<string, MarketPriceProvenance>> = {},
  profileOverrides: Readonly<Record<string, Partial<MarketPriceProfile>>> = {},
): MarketState {
  const priceProfiles: Record<string, MarketPriceProfile> = {
    ...DEFAULT_PRICE_PROFILES,
  };
  for (const [crop, override] of Object.entries(profileOverrides)) {
    const key = marketCrop(crop);
    const base = priceProfiles[key];
    if (base === undefined) continue;
    priceProfiles[key] = { ...base, ...override };
  }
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
  const pricesCents = Object.fromEntries(
    Object.entries(priceProfiles).map(([crop, profile]) => [
      crop,
      profile.basePriceCents,
    ]),
  );
  const priceProvenance: Record<string, MarketPriceProvenance> = {};
  for (const crop of Object.keys(pricesCents)) {
    priceProvenance[crop] =
      provenance[crop] ?? catalogMarketBasePriceProvenance(crop);
  }
  return {
    pricesCents,
    priceProfiles,
    priceProvenance,
    basePricesCents: pricesCents,
  };
}

/**
 * Returns the recorded provenance of a market quote, falling back to the
 * documented code-literal source so provenance is always reportable.
 */
export function marketPriceProvenance(
  state: MarketState,
  crop: string,
): MarketPriceProvenance {
  return (
    state.priceProvenance?.[marketCrop(crop)] ??
    catalogMarketBasePriceProvenance(crop)
  );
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
  const preHarvestWidthDays =
    profile.preHarvestWidthDays ?? PRE_HARVEST_WIDTH_DAYS;
  const harvestWidthDays = profile.harvestWidthDays ?? HARVEST_WIDTH_DAYS;
  const preHarvestPulse = Math.exp(
    -0.5 * (preHarvestDistance / preHarvestWidthDays) ** 2,
  );
  const harvestPulse = Math.exp(
    -0.5 * (harvestDistance / harvestWidthDays) ** 2,
  );
  return (
    1 +
    (profile.preHarvestPremium ?? PRE_HARVEST_PREMIUM) * preHarvestPulse -
    (profile.harvestDiscount ?? HARVEST_DISCOUNT) * harvestPulse
  );
}

/** Advances market prices by one simulation step while preserving its state rules. */
export function stepMarketPrices(
  state: MarketState,
  seed: string,
  day: number,
  phase: string,
  yearIndex = 0,
  /**
   * Optional per-crop NPC local-basis pressure in bps (negative = discount).
   * Purpose: let the shared competitor arena move realised basis without
   * changing the seeded price innovation; a zero/absent map is an exact no-op.
   */
  pressureBpsByCrop?: Readonly<Record<string, number>>,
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
  const defaultStationaryVariance =
    innovationVariance / (1 - (1 - DAILY_MEAN_REVERSION) ** 2);

  // Event bumps are an overlay on the unshocked close. Reading the baseline
  // keeps a spike from compounding into the mean-reverting deviation and makes
  // the same close observable on every phase of the day.
  const priorPrices = state.basePricesCents ?? state.pricesCents;
  for (const [crop, price] of Object.entries(priorPrices)) {
    const profile = state.priceProfiles?.[crop] ?? DEFAULT_PRICE_PROFILES[crop];
    if (profile === undefined) {
      next[crop] = price;
      continue;
    }
    const cropVolatility = profile.volatility ?? CROP_DAILY_VOLATILITY;
    // Per-crop volatility (catalog-driven when supplied) re-derives the
    // stationary variance the same way the default band does, so a crop with
    // its own noise band keeps an unbiased log-normal mean.
    const stationaryVariance =
      profile.volatility === undefined
        ? defaultStationaryVariance
        : (COMMON_DAILY_VOLATILITY ** 2 + cropVolatility ** 2) /
          (1 - (1 - DAILY_MEAN_REVERSION) ** 2);
    const priorSeasonalFactor =
      state.lastClose === undefined
        ? 1
        : seasonalMarketFactor(crop, state.lastClose.day, state.priceProfiles);
    const pressureFactor = 1 + (pressureBpsByCrop?.[crop] ?? 0) / 10_000;
    const priorTarget =
      profile.basePriceCents * priorSeasonalFactor * pressureFactor;
    const priorDeviation = Math.log(price / priorTarget);
    const cropShock = normal(
      seed,
      'markets',
      day,
      rngPhaseCoordinate(yearIndex, 'evening', 'crop', crop),
      0,
      0,
      cropVolatility,
    );
    const deviation =
      (1 - DAILY_MEAN_REVERSION) * priorDeviation + commonShock + cropShock;
    const target =
      profile.basePriceCents *
      seasonalMarketFactor(crop, day, state.priceProfiles) *
      pressureFactor;
    next[crop] = Math.max(
      1,
      Math.round(target * Math.exp(deviation - stationaryVariance / 2)),
    );
  }
  return {
    ...state,
    pricesCents: next,
    basePricesCents: next,
    lastClose: { yearIndex, day },
  };
}

/**
 * Applies a published market-event price multiplier to the unshocked close.
 * Purpose: one overlay authority so the live market system and the forecast
 * replay walk read the same event-adjusted close. A multiplier of 1 (or less)
 * restores the unshocked close immediately instead of retaining a stale spiked
 * close past expiry.
 */
export function applyMarketPriceMultiplier(
  market: MarketState,
  multiplier: number,
): MarketState {
  const basePrices = market.basePricesCents ?? market.pricesCents;
  if (!(multiplier > 1)) {
    return {
      ...market,
      pricesCents: basePrices,
      spikeMultiplier: 1,
    };
  }
  return {
    ...market,
    pricesCents: Object.fromEntries(
      Object.entries(basePrices).map(([crop, price]) => [
        crop,
        Math.max(1, Math.round(price * multiplier)),
      ]),
    ),
    spikeMultiplier: multiplier,
  };
}

/** Returns a crop's current market price, falling back to its reference profile. */
export function marketPrice(state: MarketState, crop: string): number {
  return state.pricesCents[marketCrop(crop)] ?? 0;
}

/**
 * Authoritative quote for a lot only when its booked unit equals the quote
 * unit. Purpose: a per-bunch flower quote can never be consumed as a per-
 * bushel or per-ton price by a lot whose unit drifted. Owner: markets.
 * Sync: uses `marketPriceUnit`, the same unit derivation the direct-channel
 * capacity key uses; a mismatch fails closed to zero.
 */
export function marketPriceForLot(
  state: MarketState,
  lot: { readonly productId: string; readonly unit?: string },
): number {
  const expectedUnit = marketPriceUnit(lot.productId, state.priceProfiles);
  if (lot.unit !== expectedUnit) return 0;
  return marketPrice(state, lot.productId);
}

/** True when a lot's booked unit equals its crop's authoritative quote unit. */
export function marketLotUnitMatches(
  state: MarketState,
  lot: { readonly productId: string; readonly unit?: string },
): boolean {
  return lot.unit === marketPriceUnit(lot.productId, state.priceProfiles);
}

/**
 * Re-exported bushel-only gates so market callers share one fail-closed check.
 * Purpose: spot and quote tools reject ornamentals with the same stable code
 * that elevator, limit and futures paths use. Owner: market-sale-paths.
 * Sync: never fork the unit constant or the rejection code here.
 */
export { bushelOnlyCropBlock, bushelOnlyLotBlock };

/**
 * Term-structure quote for a deferred futures delivery day: spot close adjusted by
 * the crop's seasonal path at expiry and a bounded daily carry. A day behind the
 * as-of day is next year's contract, resolved from the day.
 */
export function futuresQuoteCents(
  market: MarketState,
  crop: string,
  deliveryDay: number,
  asOfDay = 1,
  asOfYearIndex = 0,
  deliveryYearIndex = asOfYearIndex,
): number {
  if (
    !Number.isSafeInteger(deliveryDay) ||
    deliveryDay < 1 ||
    deliveryDay > 365
  ) {
    throw new RangeError(
      'futures delivery day must be an integer from 1 to 365',
    );
  }
  // Futures are bushel-denominated. Purpose: a flower bunch quote has no
  // deliverable term structure, so fail closed instead of pricing a bunch per
  // bushel. Owner: markets. Sync: shares the bushel-only crop gate with tools.
  if (bushelOnlyCropBlock(crop) !== null) return 0;
  const spot = marketPrice(market, crop);
  if (!(spot > 0)) return 0;
  const profiles = market.priceProfiles ?? DEFAULT_PRICE_PROFILES;
  const profile = profiles[marketCrop(crop)];
  const deliveryYear =
    deliveryYearIndex === asOfYearIndex && deliveryDay < asOfDay
      ? asOfYearIndex + 1
      : deliveryYearIndex;
  const daysToExpiry = Math.max(
    0,
    (deliveryYear - asOfYearIndex) * 365 + deliveryDay - asOfDay,
  );
  const expirySeason =
    profile === undefined
      ? 1
      : seasonalMarketFactor(crop, deliveryDay, profiles);
  const currentSeason =
    profile === undefined ? 1 : seasonalMarketFactor(crop, asOfDay, profiles);
  const carry = (FUTURES_CARRY_BPS_PER_DAY / 10_000) * daysToExpiry;
  return Math.max(
    1,
    Math.round(
      spot * (expirySeason / Math.max(0.01, currentSeason)) * (1 + carry),
    ),
  );
}

/**
 * Nightly futures mark using the stored expiry. The position is priced by the
 * same term-structure quote used at entry, so a same-instant round trip settles
 * flat instead of minting the blend gap; the quote equals the engine close on
 * the expiry day.
 */
export function futuresMarkPriceCents(
  market: MarketState,
  position: Pick<
    FuturesPosition,
    'crop' | 'entryPriceCents' | 'expiryDay' | 'expiryYearIndex'
  >,
  yearIndex: number,
  day: number,
): number {
  // Flowers have no bushel deliverable; a legacy flower mark is held at entry
  // instead of drifting toward a fabricated spot close.
  if (bushelOnlyCropBlock(position.crop) !== null) {
    return position.entryPriceCents;
  }
  const spot = marketPrice(market, position.crop);
  if (!(spot > 0)) return position.entryPriceCents;
  const remaining =
    (position.expiryYearIndex - yearIndex) * 365 + (position.expiryDay - day);
  if (remaining <= 0) return spot;
  return futuresQuoteCents(
    market,
    position.crop,
    position.expiryDay,
    day,
    yearIndex,
    position.expiryYearIndex,
  );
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
  assertSaleAmounts(quantity, priceCentsPerUnit, crop);
  const lot = farm.inventory.find(
    (item) => item.productId === crop && item.quantity > 0,
  );
  if (lot === undefined) {
    throw new RangeError(`no inventory lot for ${crop}`);
  }
  assertSaleAmounts(quantity, priceCentsPerUnit, crop);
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
    'cash',
    false,
    // sellSpot's price is an engine-authored quote from its caller, not an
    // agent attestation; keep the legacy engine API's explicit quote.
    true,
  );
}

/**
 * True when a scheduled market report has lifted this crop's quote in the
 * current year. The spot quote treats the engine quote as the price authority
 * (not the lot's harvested cost basis) once news has repriced the crop, so a
 * favorable announcement reaches cash exactly like any other market gain.
 */
export function reportLiftedCrop(state: FarmState, crop: string): boolean {
  const key = `${marketCrop(crop)}@${state.clock.yearIndex}`;
  const lift = state.extendedSystems?.marketRhythm?.appliedCropBps?.[key] ?? 0;
  return lift > 0;
}

/** Authoritative spot quote and the state signals behind it for one lot. */
export interface SpotLotQuote {
  readonly lotId: string;
  /** Market alias used for pricing (`marketCrop`). */
  readonly crop: string;
  /** Raw inventory product id the lot carries, so `sell_spot` can match it. */
  readonly saleCropId: string;
  /** Pre-sale effective price actually payable per lot unit (`priceCentsPerUnit` legacy alias). */
  readonly priceCentsPerUnit: number;
  /** Seeded/live market close per unit before grade, standing and book-value rules. */
  readonly marketPriceCentsPerUnit: number;
  /** Same market close under the shared name used by `sell_spot`. */
  readonly marketQuoteCentsPerUnit: number;
  /** Same payable price under the shared name used by `sell_spot`. */
  readonly effectivePriceCentsPerUnit: number;
  readonly gradeAdjustedMarketPriceCents: number;
  readonly grade: string;
  readonly buyerId: string;
  readonly source: 'lot-value' | 'market-grade';
  /** True when the lot's booked value capped the payable below the market quote. */
  readonly bookCapped?: boolean;
  /** Lot book value per unit (the harvest cost basis) when persisted. */
  readonly bookValueCentsPerUnit?: number;
  /** Published ceiling on the per-unit payable when the book cap applies. */
  readonly maxPayableCentsPerUnit?: number;
  /** True when an active market event (price spike) adjusted the quote. */
  readonly eventAdjusted?: boolean;
  readonly refusal?: SettledLotPrice['refusal'];
  readonly refusalReason?: SettledLotPrice['refusalReason'];
  readonly disposal?: SettledLotPrice['disposal'];
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/**
 * Applies a counterparty's reputation to the state-derived market quote for a
 * crop. The base always comes from market state, never from a caller, so a
 * trusted buyer's premium and a blacklisted buyer's discount cannot be forged.
 */
export function counterpartySalePriceCents(
  state: FarmState,
  counterpartyId: string,
  crop: string,
  expectedUnit?: string,
): number {
  const market = state.market ?? createMarketState();
  // Fail closed when the caller's booked unit differs from the quote unit;
  // never let a caller turn a bunch quote into a bushel settlement.
  if (
    expectedUnit !== undefined &&
    marketPriceUnit(crop, market.priceProfiles) !== expectedUnit
  ) {
    return 0;
  }
  const basePriceCents = marketPrice(market, crop);
  if (!Number.isSafeInteger(basePriceCents) || basePriceCents <= 0) {
    return 0;
  }
  const standing = getBuyerStanding(state, counterpartyId);
  return Math.max(1, Math.round(basePriceCents * standing.priceMultiplier));
}

/**
 * Single authoritative pre-sale spot quote for a stored lot. The base always
 * comes from market state, never from a caller; grade and buyer standing are
 * applied here so settlement, observation and quote tools read one price. The
 * lot's booked value is retained for cost-basis accounting only.
 */
export function spotQuoteForLot(
  state: FarmState,
  lotId: string,
  buyerId: string = COUNTERPARTY.elevator,
  allowOrnamental = false,
): SpotLotQuote {
  const lot = state.inventory.find(
    (item) => item.id === lotId && item.quantity > 0,
  );
  if (lot === undefined) {
    throw new RangeError(`no inventory lot for spot quote: ${lotId}`);
  }
  // Ornamental bunches have no bushel spot quote. Purpose: refuse them before
  // any grade or counterparty multiplier can turn a bunch count into cash.
  // Owner: markets. Sync: `allowOrnamental` is only set by the direct buyer.
  const bushelBlock = bushelOnlyLotBlock(lot);
  if (bushelBlock !== null && !allowOrnamental) {
    throw new ToolInputError(`${bushelBlock.code}: ${bushelBlock.reason}`);
  }
  const crop = marketCrop(lot.productId);
  const market = state.market ?? createMarketState();
  const basePriceCents = marketPrice(market, crop);
  const grade = settlementGradeForLot(state, lot);
  const standing = getBuyerStanding(state, buyerId);
  const marketPriceCentsPerUnit = basePriceCents;
  const extra = lot as {
    readonly valueCents?: number;
    readonly valueCentsPerUnit?: number | null;
    readonly settledValueFactor?: number | null;
    readonly qualityIndex?: number | null;
  };
  const pricing = settledLotPriceCents({
    quantity: lot.quantity,
    traceable: traceabilityComplete(lot),
    ...(typeof extra.valueCents === 'number'
      ? { valueCents: extra.valueCents }
      : {}),
    ...(typeof extra.valueCentsPerUnit === 'number'
      ? { valueCentsPerUnit: extra.valueCentsPerUnit }
      : {}),
    ...(typeof extra.settledValueFactor === 'number'
      ? { settledValueFactor: extra.settledValueFactor }
      : {}),
    ...(typeof extra.qualityIndex === 'number'
      ? { qualityIndex: extra.qualityIndex }
      : {}),
    ...lotQualityPricingInputs(
      lot,
      hasOpenBuyerContract(market.contracts, lot.productId),
    ),
    grade,
    marketPriceCentsPerUnit,
    eventPriceMultiplier: market.spikeMultiplier ?? 1,
    counterpartyPriceMultiplier: standing.priceMultiplier,
    // A favorable scheduled report is a real market repricing: once it has
    // lifted the crop's quote, the engine quote is the price authority and the
    // lot's harvested book value is cost basis only (matching the price-spike
    // and ranked-elevator paths).
    ...(reportLiftedCrop(state, crop)
      ? { bookValueIsCostBasisOnly: true }
      : {}),
  });
  if (!(basePriceCents > 0)) {
    return {
      lotId,
      crop,
      saleCropId: lot.productId,
      priceCentsPerUnit: 0,
      marketPriceCentsPerUnit: 0,
      marketQuoteCentsPerUnit: 0,
      effectivePriceCentsPerUnit: 0,
      gradeAdjustedMarketPriceCents: 0,
      grade,
      buyerId,
      source: 'market-grade',
      bookCapped: false,
      maxPayableCentsPerUnit: 0,
      eventAdjusted: (market.spikeMultiplier ?? 1) > 1,
      ...(pricing.refusal === undefined ? {} : { refusal: pricing.refusal }),
      ...(pricing.refusalReason === undefined
        ? {}
        : { refusalReason: pricing.refusalReason }),
      ...(pricing.disposal === undefined ? {} : { disposal: pricing.disposal }),
    };
  }
  return {
    lotId,
    crop,
    saleCropId: lot.productId,
    priceCentsPerUnit: pricing.priceCentsPerUnit,
    marketPriceCentsPerUnit,
    marketQuoteCentsPerUnit: marketPriceCentsPerUnit,
    effectivePriceCentsPerUnit: pricing.priceCentsPerUnit,
    gradeAdjustedMarketPriceCents: pricing.gradeAdjustedMarketPriceCents,
    grade: pricing.grade,
    buyerId,
    source: pricing.source,
    bookCapped: pricing.bookCapped === true,
    ...(pricing.settledValueCentsPerUnit === null
      ? {}
      : { bookValueCentsPerUnit: pricing.settledValueCentsPerUnit }),
    maxPayableCentsPerUnit:
      pricing.maxPayableCentsPerUnit ?? pricing.priceCentsPerUnit,
    eventAdjusted: pricing.eventAdjusted === true,
    ...(pricing.refusal === undefined ? {} : { refusal: pricing.refusal }),
    ...(pricing.refusalReason === undefined
      ? {}
      : { refusalReason: pricing.refusalReason }),
    ...(pricing.disposal === undefined ? {} : { disposal: pricing.disposal }),
  };
}

/**
 * Engine mark for a negotiated output sale of an inventory lot.
 * Purpose: negotiation fair price and settlement band use the same
 * grade-adjusted authoritative quote as the spot path instead of the flat
 * commodity mark. Owner: markets. Sync: falls back to the commodity mark
 * only when no lot quote can be produced (for example an ornamental lot).
 */
export function negotiationMarkCentsForLot(
  state: FarmState,
  lotId: string,
): number {
  const lot = state.inventory.find(
    (item) => item.id === lotId && item.quantity > 0,
  );
  if (lot === undefined) return 0;
  try {
    const quote = spotQuoteForLot(state, lot.id, COUNTERPARTY.elevator);
    if (quote.refusal === undefined && quote.priceCentsPerUnit > 0) {
      return quote.priceCentsPerUnit;
    }
  } catch {
    // A lot the spot path refuses (e.g. ornamental) keeps the commodity mark.
  }
  const market = state.market ?? createMarketState();
  const commodity = marketPrice(market, marketCrop(lot.productId));
  if (commodity > 0) return commodity;
  return typeof lot.valueCents === 'number' && lot.quantity > 0
    ? Math.round(lot.valueCents / lot.quantity)
    : 0;
}

// @lat: [[crops#Crops and soil#Forage enterprise]]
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
  allowOrnamental = false,
  /**
   * True only when `priceCentsPerUnit` was derived by the engine from
   * persisted state (a locked contract price, a settlement ticket, or a
   * price already resolved by the canonical lot reader). Without it a
   * caller-supplied price never settles: the canonical lot quote is used
   * instead, so no agent mark can set a sale price.
   */
  priceIsStateDerived = false,
  /**
   * Engine-owned reference price for a lot with no exchange quote (a finished
   * good). When supplied, it replaces the spot quote for the refusal and
   * anti-mint checks; the caller still owns `priceCentsPerUnit`.
   */
  authoritativePriceCentsPerUnit?: number,
  /**
   * Exact gross proceeds for this sale, computed from the settled lot total
   * before per-unit whole-cent rounding (storage-docked produce/root lots).
   * Only honoured when `priceIsStateDerived` is true.
   */
  totalProceedsOverrideCents?: number,
): {
  state: FarmState;
  revenueCents: number;
  grossRevenueCents: number;
  dryingFeeCents: number;
  paidQuantity: number;
  scaleShrinkQuantity: number;
  scaleShrinkPct: number;
} {
  assertSaleAmounts(quantity, priceCentsPerUnit, crop);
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
  assertSaleAmounts(quantity, priceCentsPerUnit, crop);
  // Every spot/elevator settlement funnels through here, so a graded lot's
  // dated shelf life and withdrawal hold are enforced once, before any
  // inventory or cash mutation. The caller can never clear them with args.
  const gradedBlock = gradedLotSettlementBlock(farm, lot, postingClock);
  if (gradedBlock !== null) {
    throw new ToolInputError(
      `${gradedBlock.code}: ${gradedBlock.reason}; use ${gradedBlock.enablingTool}`,
    );
  }
  // A pest-contaminated lot cannot settle through any engine sale path; the
  // one paid recovery is the bait/clean the refusal names.
  const pestGate = storagePestBuyerGate(farm, lotId);
  if (!pestGate.ok) {
    throw new ToolInputError(
      `${pestGate.code}: lot ${pestGate.data.lotId} is pest-contaminated; use ${pestGate.data.enablingTool} for a paid bait/clean before sale`,
    );
  }
  const cropShareReserved = cropShareReservedQuantity(farm, lotId);
  const haulReserved = haulReservedQuantity(farm, lotId);
  const reservedQuantity = cropShareReserved + haulReserved;
  if (quantity > lot.quantity - reservedQuantity + 1e-9) {
    if (haulReserved > 0) {
      throw new ToolInputError(
        `lot ${lotId} has ${haulReserved} bu reserved for a pending haul; wait for completion or cancel that work order`,
        {
          hint: 'Use get_work_orders, activate_work_order, or cancel_work_order.',
        },
      );
    }
    throw new RangeError(
      `sale quantity exceeds unreserved inventory for ${crop} lot ${lotId}`,
    );
  }
  const authoritativeQuote =
    authoritativePriceCentsPerUnit === undefined
      ? spotQuoteForLot(farm, lotId, COUNTERPARTY.elevator, allowOrnamental)
      : null;
  if (authoritativeQuote?.refusal !== undefined) {
    throw new ToolInputError(
      `${authoritativeQuote.refusal.code}: ${authoritativeQuote.refusal.reason}`,
    );
  }
  const authoritativePriceCents =
    authoritativePriceCentsPerUnit ??
    authoritativeQuote?.priceCentsPerUnit ??
    0;
  if (!(authoritativePriceCents > 0)) {
    throw new ToolInputError(
      `UNPRICED_CROP: ${crop} has no authoritative quote; caller price cannot settle a sale`,
    );
  }
  // A caller-supplied price never settles, at any magnitude: only a price the
  // engine derived from persisted state may differ from the canonical quote.
  // A mycotoxin-suspect lot cannot be upgraded even by a state-derived price:
  // every outlet settles it at the engine's sample-grade quote.
  const settlementPriceCents =
    settlementGradeForLot(farm, lot) === 'sample' || !priceIsStateDerived
      ? authoritativePriceCents
      : priceCentsPerUnit;
  const grossRevenueCents =
    priceIsStateDerived &&
    totalProceedsOverrideCents !== undefined &&
    Number.isSafeInteger(totalProceedsOverrideCents) &&
    totalProceedsOverrideCents > 0
      ? totalProceedsOverrideCents
      : Math.round(paidQuantity * settlementPriceCents);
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
  const inventory = consumeInventoryQuantity(farm.inventory, lotId, quantity);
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
  const lienStatus = lienSaleStatusForLot(farm, lotId);
  // Memo-only lien lock: automatic/default settlements that reach this funnel
  // note the pledge on the ledger posting instead of a silent encumbrance.
  const lienMemo = lienStatus.pledged
    ? `${postingMemo} [lien pledge:${lotId} ${lienStatus.releaseRequired ? 'active' : 'released'}]`
    : postingMemo;
  const ledger = postLedgerEntry(
    farm.ledger,
    postingClock,
    lienMemo,
    entries,
    undefined,
    lot.fieldId,
  );
  const nextState: FarmState = {
    ...farm,
    finance: {
      ...farm.finance,
      cashCents,
    },
    inventory,
    ledger,
  };
  const forage = farm.extendedSystems?.forage;
  const hasForageLot = forage?.lots.some(
    (candidate) => candidate.inventoryLotId === lotId,
  );
  const settledState =
    forage === undefined || !hasForageLot
      ? nextState
      : {
          ...nextState,
          extendedSystems: {
            ...nextState.extendedSystems,
            forage: {
              ...forage,
              lots: forage.lots.map((candidate) => {
                if (candidate.inventoryLotId !== lotId) return candidate;
                const remaining = inventory.find((item) => item.id === lotId);
                const quantityKg = Math.max(0, remaining?.quantity ?? 0);
                return {
                  ...candidate,
                  quantityKg,
                  depleted: quantityKg <= 1e-9,
                };
              }),
            } satisfies ForageState,
          },
        };
  return {
    state: settledState,
    revenueCents,
    grossRevenueCents,
    dryingFeeCents,
    paidQuantity,
    scaleShrinkQuantity: quantity - paidQuantity,
    scaleShrinkPct: ((quantity - paidQuantity) / quantity) * 100,
  };
}

/** Checks the sale amounts invariant and throws if the state is inconsistent. */
function assertSaleAmounts(
  quantity: number,
  priceCentsPerUnit: number,
  product?: string,
): void {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('sale quantity must be finite and positive');
  }
  // Finished processed goods are minted in fractional kg; kernel/grain lots
  // keep the integral quantity contract.
  if (!(product?.startsWith('processed_') ?? false)) {
    assertNonNegativeInteger(quantity, 'sale quantity');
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
  storageQuality?: InventoryStorageQualityState,
): string | null | undefined {
  if (grade === null || grade === undefined) return grade;
  const index = GRAIN_AGE_LADDER.indexOf(grade);
  if (index < 0) return grade;
  // A lot carrying a crop-quality storage record has already been graded for
  // cumulative storage loss by crop-quality's Night sweep. Age it here only
  // once: the storage record is the single writer for ordinary grain, and this
  // path keeps the nightly shrink share as the fallback for record-less lots.
  if (
    storageQuality !== undefined &&
    storageQuality.storageLossPct !== undefined
  ) {
    return grade;
  }
  const cumulative = Math.max(
    0,
    Number.isFinite(cumulativeLossPct) ? cumulativeLossPct : 0,
  );
  const nightly = Math.max(
    0,
    Number.isFinite(nightlyShrinkShare) ? nightlyShrinkShare : 0,
  );
  // A single ordinary Night (well below 2% shrink) must not consume whole
  // grade steps; cumulative loss still drives the ladder, and only a genuinely
  // severe Night advances it by one step.
  const steps = Math.floor(cumulative * 10) + (nightly >= 0.02 ? 1 : 0);
  return GRAIN_AGE_LADDER[Math.min(GRAIN_AGE_LADDER.length - 1, index + steps)];
}
