/** Models input availability, supplier pricing, and purchases for farm supplies. */
import type { InputProduct, InputSupplierPolicy } from '../catalog/products.ts';
import { seedUnitsForSku } from '../catalog/seed-populations.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import { uniform } from '../core/rng.ts';
import { cropProtectionExpiryOrdinal } from './application-constraints.ts';
import type { CreditRating } from './credit.ts';
import { SUPPLIER_HOLD_PREFIX, supplierHoldOnRecord } from './credit.ts';
import type { StrictPolicy } from './field-history.ts';
import {
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  YARD_TANK_CAPACITY_L,
} from './fuel-pricing.ts';
import {
  inputSupplierSettlementKey,
  withSupplierSettlementStanding,
} from './input-supplier-standing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  type MarketPriceProvenance,
  marketPriceProvenance,
} from './markets.ts';
import { fertilizerExpiryDayForDelivery } from './nutrient-timing.ts';

export { inputSupplierSettlementKey };

import {
  DEFAULT_REPUTATION_SCORE,
  getInputSupplierReputationScore,
  inputSupplierReputationKey,
  recordInputSupplierStanding,
  reputationBand,
  reputationServiceFeeMultiplier,
} from './reputation.ts';
import {
  isApprovedSeedSku,
  refugeComplianceMet,
  SPECIALTY_PROGRAMME_TERMS,
  type SpecialtyIdentityRecord,
  seedOrderCancellationFeeCents,
} from './specialty-contracts.ts';
import type {
  SeedLotState,
  SeedStorageCondition,
} from './state/foundation-seams.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type {
  FarmState,
  ReputationState,
  ScheduledItemState,
  SupplyShockRecordState,
} from './state/types.ts';
import {
  activeSupplyShocks,
  rationedSupplyQuantity,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
  supplyShockSubstitutes,
} from './supply-shocks.ts';

/**
 * Provisional macro-coupling betas per input price index (pending external
 * review): each beta is the share of a 1% index move that passes into the input
 * quote. Fertilizer, chemical, feed and seed load on the corn commodity
 * reference; energy betas are zero until an energy ticker exists, so the
 * published energy leg never advertises a coefficient the engine cannot apply.
 */
export const MACRO_COUPLING_BETAS: Readonly<
  Record<string, { readonly commodity: number; readonly energy: number }>
> = {
  fertilizer: { commodity: 0.35, energy: 0 },
  chemical: { commodity: 0.2, energy: 0 },
  diesel: { commodity: 0.1, energy: 0 },
  feed: { commodity: 0.45, energy: 0 },
  seed: { commodity: 0.25, energy: 0 },
};

// @lat: [[marketing-channels#Marketing channels#Input market quote derivation#Product quote]]
/** Agent-facing decomposition of the macro terms applied to an input quote. */
export function macroCouplingReadout(priceIndexId: string | null): {
  readonly betaCommodity: number | null;
  readonly betaEnergy: number | null;
  readonly energyMovePct: number | null;
} {
  const betas =
    priceIndexId === null ? undefined : MACRO_COUPLING_BETAS[priceIndexId];
  return betas === undefined
    ? { betaCommodity: null, betaEnergy: null, energyMovePct: null }
    : {
        betaCommodity: betas.commodity,
        betaEnergy: betas.energy,
        energyMovePct: 0,
      };
}

/** Seeded supplier price-shock probability per order when the policy flags it. */
export const SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2;

/** Provisional supplier price-shock size (pct) when the seeded draw fires. */
export const SUPPLIER_PRICE_SHOCK_PCT = 25;

/** Seeded supplier strike probability per order when the policy flags exposure. */
export const SUPPLIER_STRIKE_PROBABILITY = 0.15;

/**
 * Commodity-leg co-move for input quotes: the corn reference price deviation
 * from its profile base, in percent. Corn is the benchmark row crop; the
 * energy leg has no on-farm ticker yet and prices at 0.
 */
export function commodityReferenceMovePct(
  marketPriceCents: number,
  profileBaseCents: number,
): number {
  if (
    !Number.isFinite(marketPriceCents) ||
    !Number.isFinite(profileBaseCents) ||
    profileBaseCents <= 0
  ) {
    return 0;
  }
  if (marketPriceCents <= 0) return 0;
  return ((marketPriceCents - profileBaseCents) / profileBaseCents) * 100;
}

/** Published baseline and move a reader can use to reproduce the coupling. */
export interface CommodityReference {
  readonly crop: string;
  readonly priceCents: number;
  readonly basePriceCents: number;
  readonly movePct: number;
  readonly basePriceProvenance: MarketPriceProvenance | null;
}

// @lat: [[marketing-channels#Marketing channels#Input market quote derivation#Product quote]]
/**
 * The commodity-reference block exposed on input quotes: the stored corn close,
 * the profile base the move was measured against, and that baseline's own
 * provenance (a low-confidence catalog estimate, not the FSA reference). Corn
 * is the benchmark row crop for every indexed input.
 */
export function commodityReferenceFor(state: FarmState): CommodityReference {
  const market = state.market;
  const priceCents = market?.pricesCents['corn'] ?? 0;
  const basePriceCents = market?.priceProfiles?.['corn']?.basePriceCents ?? 0;
  return {
    crop: 'corn',
    priceCents,
    basePriceCents,
    movePct:
      Math.round(commodityReferenceMovePct(priceCents, basePriceCents) * 100) /
      100,
    basePriceProvenance:
      market === undefined ? null : marketPriceProvenance(market, 'corn'),
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
/**
 * Macro-adjusted unit price: the base quote scaled by the input index's
 * commodity and energy betas. Null/unknown indices pass through unchanged.
 */
export function macroAdjustedUnitPriceCents(
  baseUnitPriceCents: number,
  priceIndexId: string | null,
  commodityMovePct: number,
  energyMovePct = 0,
): number {
  requireSafeCents(baseUnitPriceCents, 'base unit price');
  if (!Number.isFinite(commodityMovePct) || !Number.isFinite(energyMovePct)) {
    throw new RangeError('macro moves must be finite percentages');
  }
  if (priceIndexId === null) return baseUnitPriceCents;
  const betas = MACRO_COUPLING_BETAS[priceIndexId];
  if (betas === undefined) return baseUnitPriceCents;
  const adjusted = Math.round(
    baseUnitPriceCents *
      (1 +
        (betas.commodity * commodityMovePct + betas.energy * energyMovePct) /
          100),
  );
  if (!Number.isSafeInteger(adjusted) || adjusted < 0) {
    throw new RangeError('macro-adjusted unit price exceeds the safe range');
  }
  return Math.max(1, adjusted);
}

/** Order-level fill against a supplier stock position. */
export function supplierOrderFill(input: {
  readonly quantity: number;
  /** Supplier stock units on hand; undefined prices the uncapped path. */
  readonly stockUnits?: number;
  readonly availabilityPct?: number;
}): {
  readonly fillable: number;
  readonly code: 'OK' | 'PARTIAL_FILL' | 'STOCK_OUT';
} {
  requireNonNegativeAmount(input.quantity, 'requested quantity');
  const stock =
    input.stockUnits === undefined ? Number.MAX_SAFE_INTEGER : input.stockUnits;
  requireNonNegativeAmount(stock, 'supplier stock');
  const availability = input.availabilityPct ?? 100;
  if (
    !Number.isFinite(availability) ||
    availability < 0 ||
    availability > 100
  ) {
    throw new RangeError(
      'supplier availability must be a percentage from 0 to 100',
    );
  }
  const capped = Math.min(stock, input.quantity);
  const fillable = Math.max(0, Math.floor((capped * availability) / 100));
  if (fillable <= 0) return { fillable: 0, code: 'STOCK_OUT' };
  if (fillable < input.quantity) return { fillable, code: 'PARTIAL_FILL' };
  return { fillable, code: 'OK' };
}

/**
 * Supplier-standing availability factor. Neutral standing (50/100) fills the
 * requested quantity; lower standing can withhold up to 20% of the order.
 */
export function inputAvailabilityFactor(reputation: number): number {
  if (!Number.isFinite(reputation)) return 0;
  const normalized = Math.max(0, Math.min(1, reputation));
  return Math.min(1, 0.8 + 0.4 * normalized);
}

// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/** Determines whether the requested farm input is available for purchase. */
export function inputAvailability(
  stock: number,
  requested: number,
  reputation: number,
): number {
  return supplierOrderFill({
    quantity: requested,
    stockUnits: stock,
    availabilityPct: Math.round(inputAvailabilityFactor(reputation) * 100),
  }).fillable;
}

/** Reduces a requested quantity by published stock-out and disruption effects. */
export function supplierConstrainedQuantity(
  stock: number,
  requested: number,
  availabilityPct: number,
): number {
  requireNonNegativeAmount(stock, 'supplier stock');
  requireNonNegativeAmount(requested, 'requested quantity');
  if (
    !Number.isFinite(availabilityPct) ||
    availabilityPct < 0 ||
    availabilityPct > 100
  ) {
    throw new RangeError(
      'supplier availability must be a percentage from 0 to 100',
    );
  }
  return Math.max(
    0,
    Math.floor(Math.min(stock, requested) * (availabilityPct / 100)),
  );
}

/** Quotes a supplier unit price after the published index and shock effects. */
export function supplierQuotedUnitPriceCents(
  baseUnitPriceCents: number,
  priceIndexPct: number,
  priceShockActive: boolean,
  priceShockPct: number,
): number {
  requireSafeCents(baseUnitPriceCents, 'base unit price');
  if (!Number.isFinite(priceIndexPct) || priceIndexPct <= 0) {
    throw new RangeError('price index must be a finite positive percentage');
  }
  if (!Number.isFinite(priceShockPct) || priceShockPct < 0) {
    throw new RangeError('price shock must be finite and non-negative');
  }
  const quoted = Math.round(
    baseUnitPriceCents *
      (priceIndexPct / 100) *
      (priceShockActive ? 1 + priceShockPct / 100 : 1),
  );
  if (!Number.isSafeInteger(quoted) || quoted < 0) {
    throw new RangeError('quoted unit price exceeds the safe integer range');
  }
  return quoted;
}

/**
 * Supplier standing floor below which the credit window tightens: a supplier
 * whose record sits in the watch/blacklisted bands asks for cash on delivery
 * from B-rated farms, not only from C/D.
 */
export const SUPPLIER_COD_STANDING_FLOOR = 35;

/** Requires cash on delivery once a supplier's published rating floor is reached. */
export function supplierRequiresCashOnDelivery(
  rating: CreditRating,
  cashOnDeliveryBelowRating: 'C' | null,
  supplierStandingScore: number = DEFAULT_REPUTATION_SCORE,
): boolean {
  if (cashOnDeliveryBelowRating === null) {
    return false;
  }
  if (
    Number.isFinite(supplierStandingScore) &&
    supplierStandingScore < SUPPLIER_COD_STANDING_FLOOR
  ) {
    // A weak supplier standing record tightens the credit term one band up.
    return rating === 'B' || rating === 'C' || rating === 'D';
  }
  return rating === 'C' || rating === 'D';
}

/** Require non negative amount. */
function requireNonNegativeAmount(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/** Require safe cents. */
function requireSafeCents(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be non-negative whole cents`);
  }
}

/** Calculates the discount applied to a qualifying bulk input order. */
export function bulkDiscountCents(
  unitPriceCents: number,
  quantity: number,
  threshold: number,
  discountRate: number,
): number {
  if (quantity < threshold) return 0;
  return Math.round(unitPriceCents * quantity * discountRate);
}

/**
 * Provisional per-product availability caps (sale units) for supplier
 * stock-outs. Caps sit far above routine orders so only bulk forward buys can
 * trigger a seeded partial fill; calibration is open.
 */
export const INPUT_STOCK_CAPS: Readonly<Record<string, number>> = {
  seed: 20_000_000,
  fertilizer: 1_000_000,
  crop_protection: 50_000,
  feed: 500_000,
  fuel: 50_000,
  bee_supply: 10_000,
  bedding: 100_000,
  soil_amendment: 500,
  livestock: 10_000,
};

/** Seed-lot identity options for a seed order. */
export interface SeedLotOrderOptions {
  /** Farm-saved bin-run seed: uncertified, shed-stored, cleaning-cost priced. */
  readonly savedSeed?: boolean;
  readonly germinationPct?: number;
  readonly vigor?: number;
  readonly purity?: number;
  readonly storageCondition?: SeedStorageCondition;
  readonly harvestYear?: number;
  /** False marks patented-trait seed saved for replanting (licence breach at planting). */
  readonly traitLicensed?: boolean;
  /** Stamp a current germination test on the lot (required for saved seed vigour). */
  readonly germTested?: boolean;
  /**
   * Whether the SKU is patented-trait/hybrid seed. `false` marks a non-trait
   * saved-seed lot with no licence requirement (`traitLicensed` stays undefined)
   * instead of triggering the trait-licence gate.
   */
  readonly traitSeed?: boolean;
  /**
   * Seed-applied biological treatment: paid once on this order and carried on
   * the minted seed lot, so planting records the field amendment without a
   * second charge.
   */
  readonly seedTreatment?: boolean;
}

/**
 * Per-acre seed-treatment charge for a seed order. Purpose: the treatment is
 * bought with the seed at the catalog acre price and spread over the seed units
 * the order delivers, so the same per-acre economics as `apply_soil_amendment`
 * reach the prepaid planting path. Owner: the input market; Sync: the crop
 * catalog seeding rate supplies `unitsPerAcre`.
 */
export interface SeedTreatmentCharge {
  readonly centsPerAcre: number;
  readonly unitsPerAcre: number;
}

/** Farm-saved cleaning-cost share of the dealer list price (provisional). */
export const SAVED_SEED_PRICE_SHARE = 0.3;

/**
 * Seed-order deposit share: the non-refundable portion of a seed order,
 * calibrated to the published restocking fee so the deposit and the
 * cancellation fee are one number, not two. Charged inside the prepaid
 * order total; forfeited when the order is cancelled.
 */
export const SEED_ORDER_DEPOSIT_PCT = 0.1;

/** Non-refundable deposit inside a seed order total (0 for other inputs). */
export function seedOrderDepositCents(
  orderCostCents: number,
  category: string,
): number {
  requireSafeCents(orderCostCents, 'order cost');
  if (category !== 'seed') return 0;
  return Math.max(1, Math.round(orderCostCents * SEED_ORDER_DEPOSIT_PCT));
}

// @lat: [[tools#Agent tools#Tool contracts and perception]]
/**
 * Refuge gate for trait seed orders: the planted refuge share must meet
 * the stewardship rule. With `policy: 'strict'` it delegates to the
 * fail-closed `refugeOrderGate`, which refuses a shortfall (`REFUGE_REQUIRED`
 * / `REFUGE_SHORTFALL`) at both order time and planting activation instead of
 * only reporting a caller number.
 */
export function seedOrderRefugeCheck(input: {
  readonly refugeAcres?: number;
  readonly totalAcres?: number;
  readonly requiredPct?: number;
  readonly policy?: StrictPolicy;
  readonly state?: FarmState;
  readonly productId?: string;
}): {
  readonly checked: boolean;
  readonly compliant: boolean | null;
  readonly code?: 'OK' | 'REFUGE_REQUIRED' | 'REFUGE_SHORTFALL';
  readonly enablingTool?: string;
  readonly ignoredArgs?: readonly string[];
  readonly requiredRefugePct?: number;
} {
  if (
    input.policy === 'strict' &&
    input.state !== undefined &&
    input.productId !== undefined
  ) {
    const gate = refugeOrderGate(input.state, input.productId, {
      ...(input.refugeAcres === undefined
        ? {}
        : { refugeAcres: input.refugeAcres }),
      ...(input.totalAcres === undefined
        ? {}
        : { refugeTotalAcres: input.totalAcres }),
    });
    const data = gate.data as {
      readonly enablingTool?: string;
      readonly requiredRefugePct?: number;
      readonly ignoredArgs?: readonly string[];
    };
    return {
      checked: true,
      compliant: gate.code === 'OK',
      code: gate.code,
      ...(data.enablingTool === undefined
        ? {}
        : { enablingTool: data.enablingTool }),
      ...(data.requiredRefugePct === undefined
        ? {}
        : { requiredRefugePct: data.requiredRefugePct }),
      ...(data.ignoredArgs === undefined
        ? {}
        : { ignoredArgs: data.ignoredArgs }),
    };
  }
  if (input.refugeAcres === undefined || input.totalAcres === undefined) {
    return { checked: false, compliant: null };
  }
  const required = input.requiredPct ?? 0.2;
  return {
    checked: true,
    compliant: refugeComplianceMet(
      input.refugeAcres,
      input.totalAcres,
      required,
    ),
  };
}

/**
 * Cancels a scheduled input order: refunds the prepaid total less the
 * seed restocking fee (the deposit share; other categories refund in full),
 * removes the schedule item, and files a cancellation notice.
 */
export function cancelInputOrder(
  state: FarmState,
  orderId: string,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const order = state.scheduled.find((item) => item.id === orderId);
  if (order === undefined || order.kind !== 'input_delivery') {
    return {
      state,
      code: 'UNKNOWN_ORDER',
      data: { orderId, reason: 'no scheduled input delivery with this id' },
    };
  }
  const amount = order.amountCents ?? 0;
  if (!Number.isSafeInteger(amount) || amount < 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { orderId, reason: 'scheduled order amount is invalid' },
    };
  }
  const seedOrder =
    order.productId !== undefined && isSeedProductId(order.productId);
  const feeCents = seedOrder ? seedOrderCancellationFeeCents(amount, true) : 0;
  const refundCents = Math.max(0, amount - feeCents);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Cancel input order ${orderId}`,
    [
      ...(refundCents > 0
        ? [
            {
              accountId: 'cash',
              direction: 'debit' as const,
              amountCents: refundCents,
            },
          ]
        : []),
      ...(feeCents > 0
        ? [
            {
              accountId: 'marketing',
              direction: 'debit' as const,
              amountCents: feeCents,
            },
          ]
        : []),
      {
        accountId: 'prepaid_expenses',
        direction: 'credit' as const,
        amountCents: amount,
      },
    ],
  );
  const cancelMarker = `input_supplier_cancelled:${orderId}`;
  const applications = state.programsState?.applications ?? [];
  // An undelivered order never earned supplier standing (credit happens at
  // delivery), so cancelling it must not dock a score it never gained.
  const settledMarker = inputSupplierSettlementKey(orderId);
  const docked =
    applications.includes(cancelMarker) || !applications.includes(settledMarker)
      ? 0
      : -1;
  const supplierId = order.supplierId;
  const standingState =
    docked === 0
      ? state
      : (() => {
          const written = recordInputSupplierStanding(
            state,
            docked,
            `input order cancelled: ${orderId}`,
            supplierId,
          );
          return {
            ...written,
            reputation: {
              ...state.reputation,
              ...written.reputation,
            } as ReputationState,
          };
        })();
  return {
    state: {
      ...standingState,
      ledger,
      finance: {
        ...standingState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      programsState: {
        applications:
          docked === 0 ? applications : [...applications, cancelMarker],
        funds: state.programsState?.funds ?? {},
      },
      scheduled: state.scheduled.filter((item) => item.id !== orderId),
      notices: [
        ...state.notices,
        {
          id: `NOTICE-INPUT-CANCEL-${orderId}`,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'INPUT_ORDER_CANCELLED',
          message: `Input order ${orderId} cancelled; refund ${refundCents}c${feeCents > 0 ? ` (restocking fee ${feeCents}c)` : ''}`,
        },
      ],
    },
    code: 'OK',
    data: {
      orderId,
      refundCents,
      feeCents,
      depositForfeitedCents: feeCents,
      supplierStandingDelta: docked,
    },
  };
}

/**
 * Whether a product id is a seed SKU. Seed orders mint named lots and carry
 * the deposit/restocking economics; everything else refunds in full.
 */
export function isSeedProductId(productId: string): boolean {
  return (
    productId.startsWith('seed-') ||
    productId.startsWith('plug-') ||
    productId === 'seed' ||
    productId.endsWith('_seed')
  );
}
/**
 * Clears a saved-seed licence breach. A relicensing action must be taken
 * explicitly: saved seed defaults to `traitLicensed: false`, and the returned
 * lot is a new record so callers cannot mutate persisted state in place.
 */
export function relicenseSeedLot(seedLot: SeedLotState): SeedLotState {
  return { ...seedLot, traitLicensed: true };
}

/**
 * Mints the named seed lot carried by a seed order. Certified dealer seed
 * defaults to tested, climate-controlled quality; farm-saved seed defaults
 * to untested bin-run quality and earns the 0.8 establishment factor until a
 * germination test is stamped. Returns a VALIDATION_ERROR message, if any.
 */
export function mintOrderedSeedLot(
  orderId: string,
  clock: { readonly yearIndex: number; readonly day: number },
  options?: SeedLotOrderOptions,
): { readonly seedLot?: SeedLotState; readonly error?: string } {
  const saved = options?.savedSeed === true;
  if (!saved && options?.germinationPct !== undefined) {
    return {
      error:
        'certified dealer seed germination is catalog-derived; callers cannot supply germinationPct',
    };
  }
  const germination = saved ? 75 : (options?.germinationPct ?? 96);
  if (!Number.isFinite(germination) || germination < 0 || germination > 100) {
    return { error: 'germinationPct must be within 0..100' };
  }
  const vigor = saved ? 0.8 : (options?.vigor ?? 0.92);
  if (!Number.isFinite(vigor) || vigor < 0 || vigor > 1) {
    return { error: 'vigor must be within 0..1' };
  }
  // Farm-saved seed integrity is never a caller attestation: purity stays at
  // the saved-bin default and the trait licence can only be cleared by
  // relicense_seed, so a cheap saved lot cannot pass the identity gates.
  const purity = saved ? 0.95 : (options?.purity ?? 0.99);
  if (!Number.isFinite(purity) || purity < 0 || purity > 1) {
    return { error: 'purity must be within 0..1' };
  }
  const storage =
    options?.storageCondition ??
    (saved ? 'ambient_shed' : 'climate_controlled');
  if (
    storage !== 'climate_controlled' &&
    storage !== 'ambient_shed' &&
    storage !== 'uncontrolled'
  ) {
    return {
      error:
        'storageCondition must be climate_controlled, ambient_shed or uncontrolled',
    };
  }
  const harvestYear = options?.harvestYear ?? clock.yearIndex;
  if (!Number.isSafeInteger(harvestYear) || harvestYear < 0) {
    return { error: 'harvestYear must be a non-negative safe integer' };
  }
  const traitLicensed = saved
    ? options?.traitSeed === false
      ? undefined
      : false
    : (options?.traitLicensed ?? true);
  if (traitLicensed !== undefined && typeof traitLicensed !== 'boolean') {
    return { error: 'traitLicensed must be boolean' };
  }
  return {
    seedLot: {
      lotKey: orderId,
      germinationPct: germination,
      vigor,
      purity,
      harvestYear,
      storageCondition: storage,
      certified: !saved,
      ...(options?.seedTreatment === true
        ? { seedTreatment: true as const }
        : {}),
      ...(traitLicensed === undefined ? {} : { traitLicensed }),
      ...(options?.germTested === true || !saved
        ? { germTestYearIndex: clock.yearIndex, germTestDay: clock.day }
        : {}),
    },
  };
}

/** Records an input purchase request for later delivery. */
export function placeInputOrder(
  state: FarmState,
  product: InputProduct,
  supplier: InputSupplierPolicy,
  quantity: number,
  options?: {
    readonly deliveryDay?: number;
    /** Supplier stock units on hand for order-level stock-outs. */
    readonly supplierStockUnits?: number;
    /** Run seed for the seeded strike/shock draws (tool passes context seed). */
    readonly seed?: string;
    /** Planted refuge acres attested with a trait seed order. */
    readonly refugeAcres?: number;
    /** Total planted acres for the refuge share. */
    readonly refugeTotalAcres?: number;
    /** Variety seed-cost premium applied to the order value (percent). */
    readonly orderValuePremiumPct?: number;
    /** Replay key so a duplicate call returns the original order instead of a second debit. */
    readonly idempotencyKey?: string;
    /**
     * Seed-applied biological treatment charge: the catalog per-acre price and
     * the seeding rate that converts delivered seed units to acres.
     */
    readonly seedTreatmentCharge?: SeedTreatmentCharge;
    /**
     * Published per-acre seed-cost basis for SKUs listed on the one-cent
     * per-seed floor. When present the order is quoted per acre of seed rate
     * (`centsPerAcre`) instead of per seed, so the ledger debit equals the
     * catalog economics indicator for the same area.
     */
    readonly seedPriceBasis?: {
      readonly centsPerAcre: number;
      readonly seedsPerAcre: number;
    };
  } & SeedLotOrderOptions,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantity, reason: 'quantity must be a positive safe integer' },
    };
  }
  if (!supplier.product_categories.includes(product.category)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        supplierId: supplier.id,
        productId: product.id,
        reason: 'supplier does not offer this product category',
      },
    };
  }
  // Replay guard: the same idempotency key returns the scheduled order already
  // placed instead of minting a second PO id and a second prepaid debit.
  const idempotencyKey =
    typeof options?.idempotencyKey === 'string' &&
    options.idempotencyKey.trim().length > 0
      ? options.idempotencyKey.trim()
      : undefined;
  if (idempotencyKey !== undefined) {
    const replay =
      state.extendedSystems?.inputMarket?.idempotencyKeys?.[idempotencyKey];
    if (replay !== undefined) {
      return {
        state,
        code: 'OK',
        data: { ...replay, idempotentReplay: true },
      };
    }
  }
  // Farm-saved seed is refused for SKUs that do not allow saving (flowers and
  // plug trays): only a certified dealer order is available for those crops.
  if (options?.savedSeed === true && product.saved_seed_allowed === false) {
    return {
      state,
      code: 'SAVED_SEED_NOT_ELIGIBLE',
      data: {
        productId: product.id,
        reason:
          'farm-saved seed is not eligible for this SKU; order certified dealer seed',
        enablingTool: 'order_input',
      },
    };
  }
  const applications = state.programsState?.applications ?? [];
  if (supplierHoldOnRecord(applications, supplier.id)) {
    return {
      state,
      code: 'SUPPLIER_HOLD',
      data: {
        supplierId: supplier.id,
        supplierHold: `${SUPPLIER_HOLD_PREFIX}:${supplier.id}`,
        enablingTool: 'clear_supplier_hold',
      },
    };
  }
  let refugeProgrammeId: string | undefined;
  if (product.category === 'seed') {
    const refugeGate = refugeOrderGate(state, product.id, {
      ...(options?.refugeAcres === undefined
        ? {}
        : { refugeAcres: options.refugeAcres }),
      ...(options?.refugeTotalAcres === undefined
        ? {}
        : { refugeTotalAcres: options.refugeTotalAcres }),
    });
    if (refugeGate.code !== 'OK') {
      return {
        state,
        code: refugeGate.code,
        data: {
          productId: product.id,
          ...(refugeGate.data as Record<string, unknown>),
        },
      };
    }
    const gateData = refugeGate.data as Record<string, unknown> | undefined;
    if (typeof gateData?.['programmeId'] === 'string') {
      refugeProgrammeId = gateData['programmeId'];
    }
  }
  const leadDays =
    supplier.delivery === 'next_morning'
      ? 1
      : supplier.delivery === 'weekly_slot'
        ? 7
        : 3;

  // Floor-priced seed SKUs (one cent per seed) are quoted on the published
  // per-acre seed-cost basis instead: whole-cent per-seed pricing cannot
  // represent a sub-cent seed, and the per-acre basis is the same authority
  // the catalog economics indicator publishes. Orders without a basis keep
  // the listed unit price.
  const seedPriceBasis = options?.seedPriceBasis;
  // A floor-priced seed SKU quoted per acre needs at least one whole cent of
  // acre value; a sub-acre order (e.g. a single seed) keeps the listed
  // per-seed price instead of rounding the order total to zero.
  const effectiveSeedPriceBasis =
    seedPriceBasis === undefined ||
    seedPriceBasis.seedsPerAcre <= 0 ||
    Math.round(
      (seedPriceBasis.centsPerAcre * quantity) / seedPriceBasis.seedsPerAcre,
    ) > 0
      ? seedPriceBasis
      : undefined;
  const listUnitPriceCents =
    effectiveSeedPriceBasis === undefined
      ? product.base_price.amount_cents
      : effectiveSeedPriceBasis.centsPerAcre;
  const priceQuantityScale =
    effectiveSeedPriceBasis === undefined ||
    effectiveSeedPriceBasis.seedsPerAcre <= 0
      ? 1
      : 1 / effectiveSeedPriceBasis.seedsPerAcre;
  const provisionalGross = Math.round(
    listUnitPriceCents * quantity * priceQuantityScale,
  );
  if (!Number.isSafeInteger(provisionalGross) || provisionalGross <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantity, unitPriceCents: listUnitPriceCents },
    };
  }
  const tier = [...supplier.bulk_discounts]
    .reverse()
    .find((discount) => quantity >= discount.minimum_units);
  // Seeded stock-out: orders above the provisional cap are partially filled.
  // An explicit supplier stock position caps the order first (order-level
  // stock-outs beyond the category caps).
  const cap = INPUT_STOCK_CAPS[product.category] ?? Number.MAX_SAFE_INTEGER;
  const persistedStock =
    state.extendedSystems?.inputMarket?.stockByCategory?.[product.category] ??
    state.extendedSystems?.inputMarket?.stock;
  const orderStock =
    typeof persistedStock === 'number' && Number.isFinite(persistedStock)
      ? Math.min(cap, Math.max(0, Math.floor(persistedStock)))
      : cap;
  const ignoredArgs =
    options?.supplierStockUnits === undefined ? [] : ['supplierStockUnits'];
  // The supplier's persisted standing is the availability authority. Neutral
  // standing fills the whole order; low standing withholds up to 20%.
  const supplierKey = inputSupplierReputationKey(supplier.id);
  const supplierScore = getInputSupplierReputationScore(state, supplier.id);
  const availabilityFactor = inputAvailabilityFactor(supplierScore / 100);
  const supplierStandingPriceMultiplier =
    reputationServiceFeeMultiplier(supplierScore);
  const stocked = supplierOrderFill({
    quantity,
    stockUnits: orderStock,
    availabilityPct: Math.round(availabilityFactor * 100),
  }).fillable;
  if (stocked <= 0) {
    // A zero fill driven by the standing availability factor is distinct from
    // a genuine stock-out: name the standing band and an enabling tool so the
    // agent knows the order was withheld, not out of stock.
    const standingDriven = orderStock > 0;
    return {
      state,
      code: 'STOCK_OUT',
      data: standingDriven
        ? {
            productId: product.id,
            supplierId: supplier.id,
            reason: 'low_supplier_standing',
            supplierStandingScore: supplierScore,
            supplierStandingBand: reputationBand(supplierScore),
            supplierStandingAvailabilityFactor: availabilityFactor,
            enablingTool: 'get_input_market',
          }
        : {
            productId: product.id,
            reason: 'supplier reports no available stock',
          },
    };
  }
  // Per-order draw sequence: a supplier strike or price shock keys on the
  // order attempt, not the supplier-day, so a second order on the same day
  // gets a fresh draw instead of inheriting the poisoned outcome.
  const orderAttempt =
    (state.extendedSystems?.inputMarket?.orderSequence ?? 0) + 1;
  const withOrderSequence = (nextState: FarmState): FarmState => {
    const seam = nextState.extendedSystems?.inputMarket;
    return {
      ...nextState,
      extendedSystems: {
        ...nextState.extendedSystems,
        inputMarket: {
          stock: seam?.stock ?? Number.MAX_SAFE_INTEGER,
          reputation: seam?.reputation ?? supplierScore,
          ...(seam?.stockByCategory === undefined
            ? {}
            : { stockByCategory: seam.stockByCategory }),
          orderSequence: orderAttempt,
        },
      },
    };
  };
  // Seeded strike: an exposed supplier may walk out entirely. The draw rides
  // the markets stream so the same seed and attempt always strike the same
  // order.
  if (supplier.strike_exposure === true && options?.seed !== undefined) {
    const strikeDraw = uniform(
      options.seed,
      'markets',
      state.clock.day,
      `supplier_strike:${state.clock.yearIndex}:${supplier.id}:${orderAttempt}`,
      0,
    );
    if (strikeDraw < SUPPLIER_STRIKE_PROBABILITY) {
      return {
        state: withOrderSequence(state),
        code: 'STOCK_OUT',
        data: {
          productId: product.id,
          supplierId: supplier.id,
          strike: true,
          reason: 'supplier strike halts deliveries for this order',
        },
      };
    }
  }
  const activeShocks = activeSupplyShocks(state.supplyShocks?.records, {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  const shockCategory = product.category as SupplyShockRecordState['category'];
  const rationingPct = supplyShockRationingPct(
    activeShocks,
    shockCategory,
    product.id,
    { yearIndex: state.clock.yearIndex, day: state.clock.day },
  );
  const substitutes = supplyShockSubstitutes(
    activeShocks,
    shockCategory,
    product.id,
  );
  const rationed = rationedSupplyQuantity({
    desiredQuantity: stocked,
    rationingPct,
    ...(substitutes.length === 0 ? {} : { substitutes }),
  });
  const fulfillable = Math.max(0, Math.floor(rationed.availableQuantity));
  if (fulfillable <= 0) {
    return {
      state,
      code: 'STOCK_OUT',
      data: {
        productId: product.id,
        reason: 'supplier reports no available stock after shock rationing',
        rationingPct,
      },
    };
  }
  const deliveryFeeCentsPerL =
    product.category === 'fuel' ? FUEL_DELIVERY_FEE_CENTS_PER_L : 0;
  if (product.category === 'fuel') {
    const onHandL = state.inventory
      .filter((lot) => lot.productId === 'diesel')
      .reduce((total, lot) => total + lot.quantity, 0);
    const incomingL = state.scheduled
      .filter(
        (item) =>
          item.productId === 'diesel' &&
          (item.kind === 'fuel_delivery' || item.kind === 'input_delivery'),
      )
      .reduce((total, item) => total + (item.quantity ?? 0), 0);
    if (onHandL + incomingL + fulfillable > YARD_TANK_CAPACITY_L + 1e-9) {
      return {
        state,
        code: 'TANK_CAPACITY',
        data: {
          capacityL: YARD_TANK_CAPACITY_L,
          onHandL,
          incomingL,
          requestedL: fulfillable,
          enablingTool: 'refuel',
        },
      };
    }
  }
  const priceMultiplier = supplyShockPriceMultiplier(
    activeShocks,
    shockCategory,
    product.id,
  );
  const shockQuotedCents = Math.round(listUnitPriceCents * priceMultiplier);
  // Macro-index coupling: the commodity leg co-moves the indexed quote with
  // the corn reference deviation; the energy leg prices at 0 because there is
  // no energy ticker. Unindexed products pass through unchanged.
  const marketRef = state.market;
  const commodityMove =
    marketRef === undefined
      ? 0
      : commodityReferenceMovePct(
          marketRef.pricesCents['corn'] ?? 0,
          marketRef.priceProfiles?.['corn']?.basePriceCents ?? 0,
        );
  const macroQuotedCents = macroAdjustedUnitPriceCents(
    shockQuotedCents,
    product.price_index ?? null,
    commodityMove,
  );
  // Seeded supplier price shock: flagged policies re-quote upward when the
  // draw fires, through the same index/shock quoter as the list price.
  let unitPriceCents = macroQuotedCents;
  let priceShockApplied = false;
  if (supplier.price_shock_events === true && options?.seed !== undefined) {
    const shockDraw = uniform(
      options.seed,
      'markets',
      state.clock.day,
      `supplier_price_shock:${state.clock.yearIndex}:${supplier.id}:${orderAttempt}`,
      0,
    );
    if (shockDraw < SUPPLIER_PRICE_SHOCK_PROBABILITY) {
      unitPriceCents = supplierQuotedUnitPriceCents(
        macroQuotedCents,
        100,
        true,
        SUPPLIER_PRICE_SHOCK_PCT,
      );
      priceShockApplied = true;
    }
  }
  // Better supplier standing lowers the quote; a weak record raises it. The
  // multiplier is state-derived and neutral (50) leaves published prices intact.
  unitPriceCents = Math.max(
    1,
    Math.round(unitPriceCents * supplierStandingPriceMultiplier),
  );
  const deliveredUnitPriceCents = unitPriceCents + deliveryFeeCentsPerL;
  const priceQuantity = fulfillable * priceQuantityScale;
  const discountCents =
    tier === undefined || fulfillable < tier.minimum_units
      ? 0
      : bulkDiscountCents(
          deliveredUnitPriceCents,
          priceQuantity,
          tier.minimum_units * priceQuantityScale,
          tier.discount_basis_points / 10_000,
        );
  const grossCostCents = Math.round(deliveredUnitPriceCents * priceQuantity);
  if (!Number.isSafeInteger(grossCostCents) || grossCostCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantity, unitPriceCents },
    };
  }
  // Variety premium rides the order value, not the integer-cent unit price:
  // a 1-cent seed unit would round a percentage premium back to 1 cent.
  const orderValuePremiumPct = options?.orderValuePremiumPct ?? 0;
  if (!Number.isFinite(orderValuePremiumPct)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { orderValuePremiumPct },
    };
  }
  const premiumAdjustedGrossCents =
    orderValuePremiumPct === 0
      ? grossCostCents
      : Math.max(
          1,
          Math.round(grossCostCents * (1 + orderValuePremiumPct / 100)),
        );
  // farm-saved seed skips the dealer bag and pays a provisional
  // cleaning-cost share of list instead. The share applies to gross (not the
  // integer-cents unit floor) so the cheap-seed gamble is real: lower upfront
  // cost against untested establishment risk at planting.
  const savedSeedOrder =
    product.category === 'seed' && options?.savedSeed === true;
  const savedGrossCents = savedSeedOrder
    ? Math.max(
        1,
        Math.round(premiumAdjustedGrossCents * SAVED_SEED_PRICE_SHARE),
      )
    : premiumAdjustedGrossCents;
  const costCents = savedSeedOrder
    ? savedGrossCents
    : premiumAdjustedGrossCents - discountCents;
  if (!Number.isSafeInteger(costCents) || costCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { costCents, reason: 'order cost must be positive and safe' },
    };
  }
  // A seed-applied biological rides the seed order at the catalog acre price,
  // charged once here over the acres the delivered seed covers. Planting then
  // records the field amendment from the lot flag without a second charge.
  const seedTreatmentCharge =
    options?.seedTreatmentCharge === undefined || product.category !== 'seed'
      ? undefined
      : options.seedTreatmentCharge;
  const seedTreatmentCents =
    seedTreatmentCharge === undefined ||
    !Number.isFinite(seedTreatmentCharge.centsPerAcre) ||
    !Number.isFinite(seedTreatmentCharge.unitsPerAcre) ||
    seedTreatmentCharge.unitsPerAcre <= 0
      ? 0
      : Math.max(
          1,
          Math.round(
            (fulfillable / seedTreatmentCharge.unitsPerAcre) *
              seedTreatmentCharge.centsPerAcre,
          ),
        );
  const orderCents = costCents + seedTreatmentCents;
  if (state.finance.cashCents < orderCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: orderCents,
        availableCents: state.finance.cashCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }

  const orderId = `PO-${String(state.ledger.postings.length + 1).padStart(6, '0')}`;
  const inventoryLotId = `L-${orderId}`;
  // seed orders mint a named lot (germination/vigor/purity/
  // storage/age) so bin-run vs certified seed is auditable at planting.
  let orderedSeedLot: SeedLotState | undefined;
  let seedIdentity: SpecialtyIdentityRecord | undefined;
  if (product.category === 'seed') {
    const minted = mintOrderedSeedLot(inventoryLotId, state.clock, {
      ...(options ?? {}),
      traitSeed: product.trait_seed === true,
    });
    if (minted.error !== undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: minted.error },
      };
    }
    orderedSeedLot = minted.seedLot;
    seedIdentity = {
      ...(refugeProgrammeId === undefined
        ? {}
        : { programmeId: refugeProgrammeId }),
      approvedSkuId: product.id,
      ...(options?.refugeAcres === undefined
        ? {}
        : { refugeAcres: options.refugeAcres }),
      ...(options?.refugeTotalAcres === undefined
        ? {}
        : { refugeTotalAcres: options.refugeTotalAcres }),
      stewardshipAuditPassed: orderedSeedLot?.traitLicensed !== false,
    };
  }
  // Forward-buy: an explicit future delivery day schedules the lot then.
  // Otherwise the supplier lead time applies from today.
  let dueYearIndex = state.clock.yearIndex;
  let dueDay = state.clock.day;
  const forwardDay = options?.deliveryDay;
  if (forwardDay !== undefined) {
    if (!Number.isInteger(forwardDay) || forwardDay < 1 || forwardDay > 365) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { deliveryDay: forwardDay },
      };
    }
    // Forward dates must land in the future: same or earlier days roll over.
    dueDay = forwardDay;
    dueYearIndex =
      forwardDay > state.clock.day
        ? state.clock.yearIndex
        : state.clock.yearIndex + 1;
  } else {
    for (let leadDayOffset = 0; leadDayOffset < leadDays; leadDayOffset += 1) {
      dueDay += 1;
      if (dueDay > 365) {
        dueDay = 1;
        dueYearIndex += 1;
      }
    }
  }
  const scheduled: ScheduledItemState = {
    id: orderId,
    dueDay,
    dueYearIndex,
    kind: 'input_delivery',
    amountCents: orderCents,
    productId: product.id,
    quantity: fulfillable,
    unit: product.base_price.unit,
    inventoryLotId,
    supplierId: supplier.id,
    ...(orderedSeedLot === undefined ? {} : { seedLot: orderedSeedLot }),
    ...(seedIdentity === undefined ? {} : { specialtyIdentity: seedIdentity }),
  };
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Order input ${product.id}`,
    [
      {
        accountId: 'prepaid_expenses',
        direction: 'debit',
        amountCents: orderCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: orderCents },
    ],
  );
  const refugeRequirement =
    product.category === 'seed'
      ? refugeRequirementForSeedProduct(state, product.id)
      : undefined;
  const refuge =
    product.category === 'seed'
      ? seedOrderRefugeCheck({
          ...(refugeRequirement === undefined
            ? {}
            : {
                policy: 'strict' as const,
                state,
                productId: product.id,
              }),
          ...(options?.refugeAcres === undefined
            ? {}
            : { refugeAcres: options.refugeAcres }),
          ...(options?.refugeTotalAcres === undefined
            ? {}
            : { totalAcres: options.refugeTotalAcres }),
        })
      : { checked: false, compliant: null as boolean | null };
  const refugeShort =
    product.category === 'seed' && refuge.checked && refuge.compliant === false;
  const resultState = refugeShort
    ? {
        ...state,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        ledger,
        scheduled: [...state.scheduled, scheduled],
        notices: [
          ...state.notices,
          {
            id: `NOTICE-REFUGE-${orderId}`,
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: 'SEED_REFUGE_SHORTFALL',
            message: `Trait seed order ${orderId} attests insufficient refuge; planting-side block applies at planting`,
          },
        ],
      }
    : {
        ...state,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        ledger,
        scheduled: [...state.scheduled, scheduled],
      };
  const remainingStock = Math.max(0, orderStock - fulfillable);
  const stockSeam = state.extendedSystems?.inputMarket;
  const withStockState: FarmState = {
    ...resultState,
    extendedSystems: {
      ...resultState.extendedSystems,
      inputMarket: {
        stock: stockSeam?.stock ?? Number.MAX_SAFE_INTEGER,
        reputation: stockSeam?.reputation ?? supplierScore,
        stockByCategory: {
          ...(stockSeam?.stockByCategory ?? {}),
          [product.category]: remainingStock,
        },
        orderSequence: orderAttempt,
        ...(idempotencyKey === undefined
          ? {}
          : {
              idempotencyKeys: {
                ...(stockSeam?.idempotencyKeys ?? {}),
                [idempotencyKey]: {
                  id: orderId,
                  orderId,
                  productId: product.id,
                  quantity: fulfillable,
                  costCents: orderCents,
                  depositCents: seedOrderDepositCents(
                    orderCents,
                    product.category,
                  ),
                  dueYearIndex,
                  dueDay,
                },
              },
            }),
      },
    },
  };
  const settledCode = fulfillable < quantity ? 'PARTIAL_FILL' : 'OK';
  // Standing is credited at delivery (`deliverDueInputOrders`), not at
  // placement, so a place-then-cancel cycle cannot mint supplier standing.
  const supplierSettlement = { state: withStockState, delta: 0 };
  return {
    state: supplierSettlement.state,
    code: settledCode,
    data: {
      ...scheduled,
      supplierStandingKey: supplierKey,
      supplierStandingScore: supplierScore,
      supplierStandingPriceMultiplier,
      supplierStandingAvailabilityFactor: availabilityFactor,
      supplierStandingDelta: supplierSettlement.delta,
      etaTick:
        dueYearIndex * TICKS_PER_CROP_YEAR + (dueDay - 1) * PHASES_PER_DAY,
      costCents: orderCents,
      ...(seedTreatmentCents === 0 ? {} : { seedTreatmentCents }),
      grossCostCents: savedSeedOrder
        ? savedGrossCents
        : premiumAdjustedGrossCents,
      discountCents: savedSeedOrder ? 0 : discountCents,
      ...(orderValuePremiumPct === 0
        ? {}
        : {
            orderValuePremiumPct,
            varietyPremiumCents: premiumAdjustedGrossCents - grossCostCents,
          }),
      unitPriceCents,
      ...(effectiveSeedPriceBasis === undefined
        ? {}
        : {
            priceBasis: 'acre' as const,
            priceBasisCentsPerAcre: deliveredUnitPriceCents,
            priceBasisSeedsPerAcre: effectiveSeedPriceBasis.seedsPerAcre,
          }),
      ...(deliveryFeeCentsPerL > 0
        ? {
            deliveryFeeCentsPerL,
            deliveredUnitPriceCents,
          }
        : {}),
      priceMultiplier,
      // Quote readout: the commodity move, applied index terms, and whether
      // the seeded supplier shock fired on this order.
      priceIndexId: product.price_index ?? null,
      commodityMovePct: Math.round(commodityMove * 100) / 100,
      commodityReference: commodityReferenceFor(state),
      ...macroCouplingReadout(product.price_index ?? null),
      priceShockApplied,
      // Seed-order deposit: the non-refundable share inside the prepaid
      // total, forfeited on cancellation.
      depositCents: seedOrderDepositCents(orderCents, product.category),
      // Refuge attestation for trait seed: checked and reported from the
      // state-backed gate so a compliant order discloses required/compliant.
      refugeChecked: refuge.checked,
      refugeCompliant: refuge.compliant,
      ...(refugeRequirement === undefined ? {} : { refugeRequired: true }),
      ...('code' in refuge && refuge.code !== undefined
        ? { refugeCode: refuge.code }
        : {}),
      ...('requiredRefugePct' in refuge &&
      refuge.requiredRefugePct !== undefined
        ? { refugeRequiredPct: refuge.requiredRefugePct }
        : {}),
      rationingPct,
      substituteUsed: rationed.substituteUsed,
      ...(substitutes.length === 0 ? {} : { substitutes }),
      requestedQuantity: quantity,
      fulfilledQuantity: fulfillable,
      supplierStockUnits: orderStock,
      ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
    },
  };
}

// @lat: [[marketing-channels#Marketing channels#Input market quote derivation#Scheduled input ETA]]
/** Returns the morning tick at which a scheduled input delivery arrives. */
export function inputDeliveryEtaTick(
  dueYearIndex: number,
  dueDay: number,
): number {
  if (!Number.isSafeInteger(dueYearIndex) || dueYearIndex < 0) {
    throw new RangeError('due year index must be a non-negative safe integer');
  }
  if (
    !Number.isSafeInteger(dueDay) ||
    dueDay < 1 ||
    dueDay > DAYS_PER_CROP_YEAR
  ) {
    throw new RangeError(`due day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
  }
  return dueYearIndex * TICKS_PER_CROP_YEAR + (dueDay - 1) * PHASES_PER_DAY;
}

/**
 * Delivers input orders whose scheduled arrival date has been reached.
 * Orders missed by a skipped Morning tick are caught up (due on or before
 * today) with a revised-ETA notice rather than stranded in the schedule.
 */
export function deliverDueInputOrders(state: FarmState): FarmState {
  if (state.clock.phase !== 'morning') {
    return state;
  }
  const today = state.clock.yearIndex * 365 + state.clock.day;
  const dueOrders = state.scheduled.filter(
    (item) =>
      item.kind === 'input_delivery' &&
      (item.dueYearIndex ?? state.clock.yearIndex) * 365 +
        (item.dueDay ?? state.clock.day) <=
        today,
  );
  let next = state;
  for (const order of dueOrders) {
    if (
      order.amountCents === null ||
      order.productId === undefined ||
      order.quantity === undefined ||
      order.unit === undefined ||
      order.inventoryLotId === undefined
    ) {
      throw new TypeError(`scheduled input delivery ${order.id} is incomplete`);
    }
    if (next.inventory.some((lot) => lot.id === order.inventoryLotId)) {
      // Duplicate replay protection: the lot already arrived on an earlier
      // Morning pass, so drop the scheduled row without minting a second lot
      // or double-crediting prepaid expenses, and disclose the dedupe.
      next = {
        ...next,
        scheduled: next.scheduled.filter((item) => item.id !== order.id),
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INPUT-DUPLICATE-${order.id}`,
            day: next.clock.day,
            yearIndex: next.clock.yearIndex,
            phase: next.clock.phase,
            code: 'INPUT_DELIVERY_DUPLICATE',
            message: `Input order ${order.id} was already delivered; removed the duplicate schedule row`,
          },
        ],
      };
      continue;
    }
    const ledger = postLedgerEntry(
      next.ledger,
      next.clock,
      `Receive input order ${order.id}`,
      [
        {
          accountId: 'inventory',
          direction: 'debit',
          amountCents: order.amountCents,
        },
        {
          accountId: 'prepaid_expenses',
          direction: 'credit',
          amountCents: order.amountCents,
        },
      ],
    );
    const dueAbsolute =
      (order.dueYearIndex ?? next.clock.yearIndex) * 365 +
      (order.dueDay ?? next.clock.day);
    const daysLate = today - dueAbsolute;
    // A delivered crop-protection lot carries its label shelf life as an
    // absolute expiry ordinal, so the booking gate compares a clock fact
    // instead of a lot-id substring.
    const shelfLifeExpiresOrdinal = cropProtectionExpiryOrdinal(
      order.productId,
      today,
    );
    // A delivered fertilizer lot carries its shelf-life day so the booking
    // gate reads persisted state (`productExpiryDay`), never a caller flag.
    const productExpiryDay = fertilizerExpiryDayForDelivery(
      order.productId,
      next.clock.day,
    );
    next = {
      ...next,
      inventory: [
        ...next.inventory,
        {
          id: order.inventoryLotId,
          productId: order.productId,
          quantity: order.quantity,
          unit: order.unit,
          valueCents: order.amountCents,
          ...(shelfLifeExpiresOrdinal === undefined
            ? {}
            : { shelfLifeExpiresOrdinal }),
          ...(productExpiryDay === undefined ? {} : { productExpiryDay }),
          // Delivered diesel lands in the yard tank stamped summer-grade so
          // the refuel draw gate accepts what `order_input` delivered.
          ...(order.productId === 'diesel'
            ? {
                storageStructureId: 'fuel_tank',
                fuelGrade: 'summer' as const,
              }
            : {}),
          ...(order.seedLot === undefined ? {} : { seedLot: order.seedLot }),
          ...(order.specialtyIdentity === undefined
            ? {}
            : { specialtyIdentity: order.specialtyIdentity }),
        },
      ],
      ledger,
      scheduled: next.scheduled.filter((item) => item.id !== order.id),
      ...(daysLate > 0
        ? {
            notices: [
              ...next.notices,
              {
                id: `NOTICE-INPUT-LATE-${order.id}`,
                day: next.clock.day,
                yearIndex: next.clock.yearIndex,
                phase: next.clock.phase,
                code: 'INPUT_DELIVERY_LATE',
                message: `Input order ${order.id} delivered ${daysLate} day(s) past its ETA`,
              },
            ],
          }
        : {}),
    };
    // Supplier standing is earned when the prepaid order actually settles:
    // the dated marker makes a re-delivered order unable to double-credit.
    next = withSupplierSettlementStanding(
      next,
      order.id,
      order.amountCents,
      order.supplierId,
    ).state;
  }
  return next;
}

/** Fraction of each category cap replenished each morning on the stock seam. */
export const INPUT_MARKET_STOCK_RECHARGE_RATE = 0.05;

/** Replenishes the bounded supplier stock seam after prior orders depleted it. */
export function rechargeInputMarketStock(state: FarmState): FarmState {
  const seam = state.extendedSystems?.inputMarket;
  if (seam?.stockByCategory === undefined) return state;
  const categories = Object.keys(seam.stockByCategory);
  if (categories.length === 0) return state;
  const nextByCategory: Record<string, number> = {};
  for (const category of categories) {
    const cap = INPUT_STOCK_CAPS[category] ?? Number.MAX_SAFE_INTEGER;
    const current = seam.stockByCategory[category] ?? cap;
    const recharge = Math.max(
      1,
      Math.ceil(cap * INPUT_MARKET_STOCK_RECHARGE_RATE),
    );
    nextByCategory[category] = Math.min(cap, current + recharge);
  }
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      inputMarket: {
        ...seam,
        stockByCategory: nextByCategory,
      },
    },
  };
}

/**
 * In-transit input exposure: prepaid cents tied up in scheduled input
 * deliveries not yet in inventory. The delivery lag parks cash in prepaid
 * expenses; this is the balance-sheet side of that lag.
 */
export function inputOrdersInTransitCents(state: FarmState): number {
  return state.scheduled
    .filter((item) => item.kind === 'input_delivery')
    .reduce((total, item) => total + (item.amountCents ?? 0), 0);
}

/**
 * One consumed seed lot fragment retained so a cancel at zero progress can
 * restore the exact lot quantity and book value that was drawn.
 */
export interface SeedConsumptionLotRecord {
  readonly lot: InventoryLotState;
  readonly quantity: number;
  readonly valueCents: number;
}

/**
 * Seed settlement record for one planting work order. Purpose: reversing a
 * cancel before any field effect needs the lot fragments and value already
 * charged, not a re-read of the depleted inventory. Owner: input market.
 */
export interface SeedConsumptionSettlementRecord {
  readonly workOrderId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly valueCents: number;
  readonly lots: readonly SeedConsumptionLotRecord[];
  readonly creditAccount: 'inventory' | 'cash';
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly inputMarketSeedConsumption?: {
      readonly workOrderIds: readonly string[];
      readonly settlements?: readonly SeedConsumptionSettlementRecord[];
    };
  }
}

// @lat: [[marketing-channels#Marketing channels#Input market read extras#In-transit exposure and refuge terms]]
/** Published refuge share and enabling tool for refuge-requiring programmes. Sync: specialty-contracts.REFUGE_REQUIRED_PCT; literal avoids an initialization cycle. */
export const REQUIRED_REFUGE_PCT = 0.2;
export const REFUGE_ENABLING_TOOL = 'order_input' as const;
/** Enabling tool for seed inventory shortfalls (distinct from refuge terms). */
export const SEED_ENABLING_TOOL = 'order_input' as const;

/** Whether a programme's published document list carries a refuge record. */
function programmeRequiresRefuge(documents: readonly string[]): boolean {
  return documents.some((document) => /refuge/i.test(document));
}

/** The active signed refuge requirement for a seed product, if any. */
export function refugeRequirementForSeedProduct(
  state: FarmState,
  productId: string,
):
  | {
      readonly programmeId: string;
      readonly contractId: string;
      readonly requiredRefugePct: number;
      readonly enablingTool: 'order_input';
    }
  | undefined {
  const contracts =
    state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [];
  for (const contract of contracts) {
    if (contract.status !== 'signed') continue;
    const terms = SPECIALTY_PROGRAMME_TERMS.find(
      (candidate) => candidate.programmeId === contract.programmeId,
    );
    if (terms === undefined) continue;
    if (
      !programmeRequiresRefuge(contract.documents) &&
      !programmeRequiresRefuge(terms.documents)
    ) {
      continue;
    }
    if (
      terms.approvedSkuIds.length > 0 &&
      !isApprovedSeedSku(contract.programmeId, productId)
    ) {
      continue;
    }
    return {
      programmeId: contract.programmeId,
      contractId: contract.id,
      requiredRefugePct: REQUIRED_REFUGE_PCT,
      enablingTool: REFUGE_ENABLING_TOOL,
    };
  }
  return undefined;
}

/**
 * Planted refuge cover: real field stands whose crop is not the seed
 * product's host crop. A caller cannot manufacture these acres by attesting
 * numbers on order_input; a refuge field has to be planted first.
 */
export function plantedRefugeAcresForProduct(
  state: FarmState,
  productId: string,
): { readonly refugeAcres: number; readonly hostAcres: number } {
  const base = productId.replace(/^seed-/, '').split('::')[0] ?? '';
  const hostCrops = new Set(
    base === 'corn' || base === 'corn_early' ? ['corn', 'corn_early'] : [base],
  );
  let refugeAcres = 0;
  let hostAcres = 0;
  for (const field of state.fields) {
    const stand = field.cropStand;
    const livePlant = state.workOrders.find(
      (order) =>
        order.effectData?.kind === 'plant_crop' &&
        order.fieldId === field.id &&
        order.status !== 'complete' &&
        order.status !== 'cancelled' &&
        order.status !== 'failed',
    );
    const cropId =
      stand !== undefined && stand.stage !== 'failed'
        ? stand.cropId
        : livePlant?.effectData?.kind === 'plant_crop'
          ? livePlant.effectData.cropId
          : undefined;
    if (cropId === undefined) continue;
    if (hostCrops.has(cropId)) hostAcres += field.acres;
    else refugeAcres += field.acres;
  }
  return { refugeAcres, hostAcres };
}

/**
 * The single best persisted refuge record for a programme: only complete
 * `{refugeAcres, refugeTotalAcres}` pairs count, and the pair is never
 * synthesised from the largest acreage and the largest total of two
 * different records.
 */
function persistedRefugeAcres(
  state: FarmState,
  productId: string,
  programmeId?: string,
): { acres?: number; totalAcres?: number } {
  const identities = [
    ...state.inventory
      .filter((lot) => lot.productId === productId)
      .map((lot) => lot.specialtyIdentity),
    ...state.scheduled
      .filter((item) => item.productId === productId)
      .map((item) => item.specialtyIdentity),
    ...state.fields.map((field) => field.specialtyIdentity),
  ].filter(
    (identity) =>
      identity !== undefined &&
      (programmeId === undefined ||
        identity.programmeId === undefined ||
        identity.programmeId === programmeId),
  );
  let best: { acres: number; totalAcres: number; ratio: number } | undefined;
  for (const identity of identities) {
    if (
      typeof identity.refugeAcres !== 'number' ||
      !Number.isFinite(identity.refugeAcres) ||
      identity.refugeAcres < 0 ||
      typeof identity.refugeTotalAcres !== 'number' ||
      !Number.isFinite(identity.refugeTotalAcres) ||
      identity.refugeTotalAcres <= 0
    ) {
      continue;
    }
    const ratio = identity.refugeAcres / identity.refugeTotalAcres;
    if (best === undefined || ratio > best.ratio) {
      best = {
        acres: identity.refugeAcres,
        totalAcres: identity.refugeTotalAcres,
        ratio,
      };
    }
  }
  return best === undefined
    ? {}
    : { acres: best.acres, totalAcres: best.totalAcres };
}

/**
 * Fail-closed refuge gate: a refuge-requiring programme cannot order or
 * settle seed unless the current order's complete attestation (or refuge
 * acreage persisted for the same programme) meets the published share.
 */
export function refugeOrderGate(
  state: FarmState,
  productId: string,
  attested?: {
    readonly refugeAcres?: number;
    readonly refugeTotalAcres?: number;
  },
): {
  readonly code: 'OK' | 'REFUGE_REQUIRED' | 'REFUGE_SHORTFALL';
  readonly data: unknown;
} {
  const requirement = refugeRequirementForSeedProduct(state, productId);
  if (requirement === undefined) {
    return { code: 'OK', data: { productId, required: false } };
  }
  const attestedAcres = attested?.refugeAcres;
  const attestedTotal = attested?.refugeTotalAcres;
  // A complete attestation on this order is the order's own refuge evidence and
  // is evaluated directly so a stale, larger persisted value cannot admit a
  // later short attestation. Without a complete attestation the gate falls back
  // to refuge acreage persisted for this programme only.
  const hasCompleteAttestation =
    attestedAcres !== undefined && attestedTotal !== undefined;
  const planted = plantedRefugeAcresForProduct(state, productId);
  const persisted = hasCompleteAttestation
    ? {}
    : persistedRefugeAcres(state, productId, requirement.programmeId);
  const acres = hasCompleteAttestation ? attestedAcres : persisted.acres;
  const total = hasCompleteAttestation ? attestedTotal : persisted.totalAcres;
  const ignoredArgs = hasCompleteAttestation
    ? []
    : [
        ...(attestedAcres === undefined ? [] : ['refugeAcres']),
        ...(attestedTotal === undefined ? [] : ['refugeTotalAcres']),
      ];
  const common = {
    ...requirement,
    productId,
    refugeAcres: acres,
    refugeTotalAcres: total,
    plantedRefugeAcres: planted.refugeAcres,
    refugeSource: hasCompleteAttestation ? 'attested' : 'persisted',
    ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
  };
  if (
    acres === undefined ||
    total === undefined ||
    !Number.isFinite(acres) ||
    !Number.isFinite(total) ||
    acres < 0 ||
    total <= 0
  ) {
    return {
      code: 'REFUGE_REQUIRED',
      data: {
        ...common,
        reason:
          'attest refuge acres (refugeAcres and refugeTotalAcres) with order_input before ordering this seed',
      },
    };
  }
  const compliant = refugeComplianceMet(
    acres,
    total,
    requirement.requiredRefugePct,
  );
  if (!compliant) {
    return {
      code: 'REFUGE_SHORTFALL',
      data: {
        ...common,
        compliant,
        requiredRefugePct: requirement.requiredRefugePct,
        enablingTool: REFUGE_ENABLING_TOOL,
        reason: 'refuge acres are below the programme requirement',
      },
    };
  }
  // A compliant-looking attestation is not evidence by itself: the refuge
  // acres must exist as a planted non-host stand. Caller numbers with no
  // planted cover behind them are ignored and echoed back.
  if (hasCompleteAttestation && attestedAcres > planted.refugeAcres + 1e-9) {
    return {
      code: 'REFUGE_REQUIRED',
      data: {
        ...common,
        refugeSource: 'unbacked_attestation',
        ignoredArgs: ['refugeAcres', 'refugeTotalAcres'],
        reason:
          'no planted refuge field covers the attested refuge acres; plant a non-host refuge crop first',
      },
    };
  }
  return {
    code: 'OK',
    data: {
      ...common,
      required: true,
      compliant,
    },
  };
}

/** Seed inventory request for an active plant work order. */
export interface SeedPlantOrderRequest {
  readonly workOrderId: string;
  readonly cropId: string;
  readonly seedUnits: number;
  readonly seedLotId?: string;
  readonly seedUnit?: string;
  readonly varietyId?: string;
}

export interface SeedInventoryConsumptionData {
  readonly workOrderId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly valueCents: number;
  readonly seedSource: 'inventory';
}

export type SeedInventoryConsumptionResult =
  | {
      readonly state: FarmState;
      readonly code: 'OK';
      readonly data: SeedInventoryConsumptionData;
    }
  | {
      readonly state: FarmState;
      readonly code: 'ALREADY_CONSUMED';
      readonly data: {
        readonly workOrderId: string;
        readonly productId: string;
      };
    }
  | {
      readonly state: FarmState;
      readonly code: 'VALIDATION_ERROR' | 'INSUFFICIENT_INVENTORY';
      readonly data: unknown;
    };

/** Catalog seed product id for a crop. */
function seedProductIdForCrop(cropId: string): string {
  return `seed-${cropId}`;
}

/** Catalog plug product id for a crop. */
export function plugProductIdForCrop(cropId: string): string {
  return `plug-${cropId}`;
}

/**
 * Whether a product id is a seed or plug SKU for the crop (varieties ride the
 * seed SKU suffix). Near-miss ids such as `seed-sunflower` never match
 * `sunflower_flowers`, so oilseed cannot alias a flower crop.
 */
export function seedProductMatchesCrop(
  productId: string,
  cropId: string,
): boolean {
  const seedId = seedProductIdForCrop(cropId);
  return (
    productId === seedId ||
    productId.startsWith(`${seedId}::`) ||
    productId === plugProductIdForCrop(cropId)
  );
}

/** Real seed lots that match an active plant order. */
function seedLotsForPlantOrder(
  state: FarmState,
  request: SeedPlantOrderRequest,
): readonly InventoryLotState[] {
  const productId = seedProductIdForCrop(request.cropId);
  const plugProductId = plugProductIdForCrop(request.cropId);
  const unit = (request.seedUnit ?? '').replace(/\/ac$/, '');
  return state.inventory.filter((lot) => {
    if (request.seedLotId !== undefined) {
      // A named lot must still belong to the crop's seed or plug SKU; an
      // explicit id alone cannot alias another crop's seed.
      return (
        lot.id === request.seedLotId &&
        seedProductMatchesCrop(lot.productId, request.cropId)
      );
    }
    if (lot.productId === plugProductId) return true;
    if (unit.length > 0 && lot.unit.replace(/\/ac$/, '') !== unit) return false;
    if (lot.productId === productId) return true;
    if (!lot.productId.startsWith(`${productId}::`)) return false;
    const lotVariety = lot.productId.slice(`${productId}::`.length);
    return request.varietyId === undefined || lotVariety === request.varietyId;
  });
}

/** Encodes a seeded input order quantity in seed-equivalent units. */
function seedEquivalentUnits(lot: InventoryLotState, lotUnits: number): number {
  return seedUnitsForSku(lot.productId, lotUnits);
}

/**
 * Converts a seed-equivalent required quantity into the lot's own unit for a
 * plug-focused draw; seed SKUs are 1:1 so this is a no-op for seeds.
 */
function lotUnitsForSeedRequirement(
  lot: InventoryLotState,
  seedRequirement: number,
): number {
  const perUnit =
    lot.quantity <= 1e-9
      ? 1
      : seedEquivalentUnits(lot, lot.quantity) / lot.quantity;
  return perUnit > 0 ? seedRequirement / perUnit : seedRequirement;
}

/** Real seed quantity on hand for an active plant order. */
function seedInventoryForPlantOrder(
  state: FarmState,
  request: SeedPlantOrderRequest,
): {
  readonly lots: readonly InventoryLotState[];
  readonly productId: string;
  readonly availableQuantity: number;
} {
  const lots = seedLotsForPlantOrder(state, request);
  const consumedIds =
    state.extendedSystems?.inputMarketSeedConsumption?.workOrderIds ?? [];
  const consumed = consumedIds.includes(request.workOrderId);
  return {
    lots,
    productId: seedProductIdForCrop(request.cropId),
    availableQuantity: consumed
      ? 0
      : lots.reduce(
          (total, lot) => total + seedEquivalentUnits(lot, lot.quantity),
          0,
        ),
  };
}

/**
 * Published seed availability for a crop/unit so a readout can disclose the
 * same on-hand quantity `requireSeedInventoryForPlantOrder` gates on before an
 * agent calls `plant_field`. Owner: input market; Sync: shares the order
 * inventory authority.
 */
export function seedAvailabilityForCrop(
  state: FarmState,
  request: {
    readonly cropId: string;
    readonly seedUnit?: string;
    readonly seedLotId?: string;
    readonly varietyId?: string;
  },
): {
  readonly productId: string;
  readonly availableQuantity: number;
} {
  const supply = seedInventoryForPlantOrder(state, {
    workOrderId: `observe-seed-availability-${request.cropId}`,
    cropId: request.cropId,
    seedUnits: 0,
    ...(request.seedUnit === undefined ? {} : { seedUnit: request.seedUnit }),
    ...(request.seedLotId === undefined
      ? {}
      : { seedLotId: request.seedLotId }),
    ...(request.varietyId === undefined
      ? {}
      : { varietyId: request.varietyId }),
  });
  return {
    productId: supply.productId,
    availableQuantity: supply.availableQuantity,
  };
}

/**
 * Gate an active plant order on real seed inventory. No provisional cost
 * estimate can stand in for seed the farm does not hold.
 */
export function requireSeedInventoryForPlantOrder(
  state: FarmState,
  request: SeedPlantOrderRequest,
):
  | {
      readonly state: FarmState;
      readonly ok: true;
      readonly code: 'OK';
      readonly data: {
        readonly workOrderId: string;
        readonly productId: string;
        readonly requiredQuantity: number;
        readonly availableQuantity: number;
      };
    }
  | {
      readonly state: FarmState;
      readonly ok: false;
      readonly code:
        | 'VALIDATION_ERROR'
        | 'INSUFFICIENT_INVENTORY'
        | 'LICENSE_REQUIRED';
      readonly data: unknown;
    } {
  if (
    !Number.isFinite(request.seedUnits) ||
    request.seedUnits <= 0 ||
    !Number.isSafeInteger(request.seedUnits) ||
    request.cropId.length === 0
  ) {
    return {
      state,
      ok: false,
      code: 'VALIDATION_ERROR',
      data: {
        workOrderId: request.workOrderId,
        seedUnits: request.seedUnits,
        reason: 'seedUnits must be a whole-number quantity',
      },
    };
  }
  const supply = seedInventoryForPlantOrder(state, request);
  // Saving patented trait seed is a licence breach for every matched lot, not
  // only an explicitly named one: an auto-selected unlicensed lot must not be
  // consumed silently.
  const unlicensed = supply.lots.find(
    (lot) => lot.seedLot?.traitLicensed === false,
  );
  if (unlicensed !== undefined) {
    return {
      state,
      ok: false,
      code: 'LICENSE_REQUIRED',
      data: {
        workOrderId: request.workOrderId,
        seedLotId: unlicensed.id,
        productId: supply.productId,
        reason: 'saving patented trait seed is a licence breach',
        enablingTool: 'relicense_seed',
      },
    };
  }
  if (supply.availableQuantity + 1e-9 < request.seedUnits) {
    return {
      state,
      ok: false,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        workOrderId: request.workOrderId,
        productId: supply.productId,
        requiredQuantity: request.seedUnits,
        availableQuantity: supply.availableQuantity,
        enablingTool: 'order_input',
      },
    };
  }
  return {
    state,
    ok: true,
    code: 'OK',
    data: {
      workOrderId: request.workOrderId,
      productId: supply.productId,
      requiredQuantity: request.seedUnits,
      availableQuantity: supply.availableQuantity,
    },
  };
}

/**
 * Consume the gated seed once. The work-order id is persisted on the input
 * market seam so a retry or a second activation cannot consume the same seed.
 */
export function consumeSeedInventoryForPlantOrder(
  state: FarmState,
  request: SeedPlantOrderRequest,
): SeedInventoryConsumptionResult {
  // Idempotency first: replaying the same work order reports the persisted
  // consumption even when the remaining lot can no longer cover a second draw.
  const consumedIds =
    state.extendedSystems?.inputMarketSeedConsumption?.workOrderIds ?? [];
  if (consumedIds.includes(request.workOrderId)) {
    return {
      state,
      code: 'ALREADY_CONSUMED',
      data: {
        workOrderId: request.workOrderId,
        productId: seedProductIdForCrop(request.cropId),
      },
    };
  }
  const gated = requireSeedInventoryForPlantOrder(state, request);
  if (!gated.ok) return { state, code: gated.code, data: gated.data };
  const lots = seedLotsForPlantOrder(state, request);
  const takenIds = new Set(lots.map((lot) => lot.id));
  let remaining = request.seedUnits;
  let valueCents = 0;
  const takenLots: SeedConsumptionLotRecord[] = [];
  const inventory = state.inventory
    .map((lot) => {
      if (!takenIds.has(lot.id) || remaining <= 1e-9) return lot;
      const take = Math.min(
        lot.quantity,
        lotUnitsForSeedRequirement(lot, remaining),
      );
      const value =
        lot.quantity <= 1e-9
          ? 0
          : Math.round((lot.valueCents * take) / lot.quantity);
      valueCents += value;
      remaining -= seedEquivalentUnits(lot, take);
      takenLots.push({ lot, quantity: take, valueCents: value });
      return {
        ...lot,
        quantity: Math.max(0, lot.quantity - take),
        valueCents: Math.max(0, lot.valueCents - value),
      };
    })
    .filter((lot) => lot.quantity > 1e-9);
  const priorSettlements =
    state.extendedSystems?.inputMarketSeedConsumption?.settlements ?? [];
  const settlement: SeedConsumptionSettlementRecord = {
    workOrderId: request.workOrderId,
    productId: seedProductIdForCrop(request.cropId),
    quantity: request.seedUnits,
    valueCents,
    lots: takenLots,
    creditAccount: 'inventory',
  };
  return {
    state: {
      ...state,
      inventory,
      extendedSystems: {
        ...state.extendedSystems,
        inputMarketSeedConsumption: {
          workOrderIds: [...consumedIds, request.workOrderId],
          settlements: [...priorSettlements, settlement],
        },
      },
    },
    code: 'OK',
    data: {
      workOrderId: request.workOrderId,
      productId: seedProductIdForCrop(request.cropId),
      quantity: request.seedUnits,
      valueCents,
      seedSource: 'inventory',
    },
  };
}

/**
 * Reverses a planting seed settlement when the order is cancelled before any
 * field effect lands. Restores the exact consumed lot fragments and posts the
 * balanced reversing entry, then clears the work-order id so a later bind can
 * consume seed again.
 */
export function reverseSeedSettlementForWorkOrder(
  state: FarmState,
  workOrderId: string,
): {
  readonly state: FarmState;
  readonly reversed: boolean;
  readonly valueCents: number;
} {
  const order = state.workOrders.find(
    (candidate) => candidate.id === workOrderId,
  );
  if (order === undefined || order.effectData?.kind !== 'plant_crop') {
    return { state, reversed: false, valueCents: 0 };
  }
  const effect = order.effectData;
  if (effect.seedSettled !== true) {
    return { state, reversed: false, valueCents: 0 };
  }
  // Only an order that has not worked the field yet gets the seed back; a
  // partially worked order keeps the consumed seed (no partial refunds).
  if (order.progressPct > 0 || (order.lastProgressHours ?? 0) > 0) {
    return { state, reversed: false, valueCents: 0 };
  }
  const seam = state.extendedSystems?.inputMarketSeedConsumption;
  const settlement = seam?.settlements?.find(
    (candidate) => candidate.workOrderId === workOrderId,
  );
  const reversalMemo = `Seed settlement reversed (work order ${workOrderId})`;
  const alreadyPosted = state.ledger.postings.some(
    (posting) => posting.memo === reversalMemo,
  );
  let inventory = state.inventory;
  let valueCents = settlement?.valueCents ?? 0;
  let creditAccount: 'inventory' | 'cash' =
    settlement?.creditAccount ?? 'inventory';
  if (settlement !== undefined && settlement.lots.length > 0) {
    for (const fragment of settlement.lots) {
      const existingIndex = inventory.findIndex(
        (lot) => lot.id === fragment.lot.id,
      );
      if (existingIndex >= 0) {
        inventory = inventory.map((lot, index) =>
          index === existingIndex
            ? {
                ...lot,
                quantity: lot.quantity + fragment.quantity,
                valueCents: lot.valueCents + fragment.valueCents,
              }
            : lot,
        );
      } else {
        inventory = [
          ...inventory,
          {
            ...fragment.lot,
            quantity: fragment.quantity,
            valueCents: fragment.valueCents,
          },
        ];
      }
    }
  } else {
    // Legacy states recorded only the work-order id: recreate a seed lot from
    // the order's own booking snapshot so the farm is not left short.
    valueCents = Math.max(0, effect.seedExpenseCents ?? 0);
    creditAccount =
      effect.seedInventoryRequired === true ? 'inventory' : 'cash';
    if (effect.seedInventoryRequired !== false) {
      inventory = [
        ...inventory,
        {
          id: effect.seedLotId ?? `seed-reversal-${workOrderId}`,
          productId: seedProductIdForCrop(effect.cropId),
          quantity: effect.seedUnits,
          unit: effect.seedUnit,
          valueCents,
          ...(effect.seedLotId === undefined
            ? {}
            : { seedLotId: effect.seedLotId }),
        },
      ];
    }
  }
  const ledger =
    !alreadyPosted && valueCents > 0
      ? postLedgerEntry(state.ledger, state.clock, reversalMemo, [
          {
            accountId: creditAccount === 'inventory' ? 'inventory' : 'cash',
            direction: 'debit',
            amountCents: valueCents,
          },
          {
            accountId: 'seed',
            direction: 'credit',
            amountCents: valueCents,
          },
        ])
      : state.ledger;
  const remainingIds = (seam?.workOrderIds ?? []).filter(
    (id) => id !== workOrderId,
  );
  const remainingSettlements = (seam?.settlements ?? []).filter(
    (candidate) => candidate.workOrderId !== workOrderId,
  );
  return {
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      workOrders: state.workOrders.map((candidate) =>
        candidate.id === workOrderId &&
        candidate.effectData?.kind === 'plant_crop'
          ? {
              ...candidate,
              effectData: { ...candidate.effectData, seedSettled: false },
            }
          : candidate,
      ),
      extendedSystems: {
        ...state.extendedSystems,
        inputMarketSeedConsumption: {
          workOrderIds: remainingIds,
          ...(remainingSettlements.length === 0
            ? {}
            : { settlements: remainingSettlements }),
        },
      },
    },
    reversed: true,
    valueCents,
  };
}

/** Reverses any seed settlement on cancelled/failed orders at zero progress. */
export function reverseCancelledSeedSettlements(state: FarmState): FarmState {
  let next = state;
  for (const order of state.workOrders) {
    if (order.status !== 'cancelled' && order.status !== 'failed') continue;
    const result = reverseSeedSettlementForWorkOrder(next, order.id);
    next = result.state;
  }
  return next;
}

/** One shortage alert raised for an active plant order with no real seed. */
export interface InputSeedShortageAlert {
  readonly id: string;
  readonly code: 'SEED_INVENTORY_SHORTAGE';
  readonly workOrderId: string;
  readonly productId: string;
  readonly requiredQuantity: number;
  readonly availableQuantity: number;
  readonly enablingTool: 'order_input';
  readonly message: string;
}

/** Observation-ready input market view shared by reads and alerts. */
export interface InputMarketObservation {
  readonly inputOrdersInTransitCents: number;
  readonly scheduledInputOrders: number;
  readonly seedShortageAlerts: readonly InputSeedShortageAlert[];
}

// @lat: [[marketing-channels#Marketing channels#Input market read extras]]
/**
 * Builds the input-market slice for Observation: prepaid in-transit cash and
 * one enabling alert per active plant order short of real seed inventory.
 */
export function inputMarketObservation(
  state: FarmState,
): InputMarketObservation {
  const seedShortageAlerts: InputSeedShortageAlert[] = [];
  for (const order of state.workOrders) {
    if (order.operation !== 'plant' || order.status !== 'active') continue;
    const effect =
      order.effectData?.kind === 'plant_crop' ? order.effectData : undefined;
    // Seed is charged when the order is dispatched; an order whose seed
    // already settled has no inventory need to alert about.
    if (effect === undefined || effect.seedSettled === true) continue;
    const gated = requireSeedInventoryForPlantOrder(state, {
      workOrderId: order.id,
      cropId: effect.cropId,
      seedUnits: effect.seedUnits,
      ...(effect.seedLotId === undefined
        ? {}
        : { seedLotId: effect.seedLotId }),
      ...(effect.varietyId === undefined
        ? {}
        : { varietyId: effect.varietyId }),
      seedUnit: effect.seedUnit,
    });
    if (gated.code !== 'INSUFFICIENT_INVENTORY') continue;
    const data = gated.data as {
      readonly productId: string;
      readonly requiredQuantity: number;
      readonly availableQuantity: number;
    };
    seedShortageAlerts.push({
      id: `SEED-SHORTAGE-${order.id}`,
      code: 'SEED_INVENTORY_SHORTAGE',
      workOrderId: order.id,
      productId: data.productId,
      requiredQuantity: data.requiredQuantity,
      availableQuantity: data.availableQuantity,
      enablingTool: SEED_ENABLING_TOOL,
      message: `Active plant order ${order.id} needs ${String(data.requiredQuantity)} ${data.productId}; only ${String(data.availableQuantity)} on hand. Order seed before planting.`,
    });
  }
  return {
    inputOrdersInTransitCents: inputOrdersInTransitCents(state),
    scheduledInputOrders: state.scheduled.filter(
      (item) => item.kind === 'input_delivery',
    ).length,
    seedShortageAlerts,
  };
}
