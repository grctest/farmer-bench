/** Models input availability, supplier pricing, and purchases for farm supplies. */
import type { InputProduct, InputSupplierPolicy } from '../catalog/products.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import { uniform } from '../core/rng.ts';
import type { CreditRating } from './credit.ts';
import type { StrictPolicy } from './field-history.ts';
import {
  inputSupplierSettlementKey,
  withSupplierSettlementStanding,
} from './input-supplier-standing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';

export { inputSupplierSettlementKey };

import {
  getInputSupplierReputationScore,
  inputSupplierReputationKey,
  recordInputSupplierStanding,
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
 * quote. Fertilizer loads on commodity and energy, diesel on energy, feed on
 * commodity. Coefficients are provisional and explicit.
 */
export const MACRO_COUPLING_BETAS: Readonly<
  Record<string, { readonly commodity: number; readonly energy: number }>
> = {
  fertilizer: { commodity: 0.35, energy: 0.25 },
  chemical: { commodity: 0.2, energy: 0.15 },
  diesel: { commodity: 0.1, energy: 0.6 },
  feed: { commodity: 0.45, energy: 0.05 },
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
 * energy leg has no on-farm ticker yet and prices at 0 (Lane A follow-up).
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

// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/** Determines whether the requested farm input is available for purchase. */
export function inputAvailability(
  stock: number,
  requested: number,
  reputation: number,
): number {
  const available = Math.min(stock, requested);
  return Math.max(0, Math.round(available * (0.8 + 0.2 * reputation)));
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

/** Requires cash on delivery once a supplier's published rating floor is reached. */
export function supplierRequiresCashOnDelivery(
  rating: CreditRating,
  cashOnDeliveryBelowRating: 'C' | null,
): boolean {
  if (cashOnDeliveryBelowRating === null) {
    return false;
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
 * Refuge check for trait seed orders: the planted refuge share must meet
 * the stewardship rule. Order-side only — it checks and reports; the
 * planting-side block is owned by planting activation (chunk 23).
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
  const docked = applications.includes(cancelMarker) ? 0 : -1;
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
  const germination = options?.germinationPct ?? (saved ? 75 : 92);
  if (!Number.isFinite(germination) || germination < 0 || germination > 100) {
    return { error: 'germinationPct must be within 0..100' };
  }
  const vigor = options?.vigor ?? (saved ? 0.8 : 0.92);
  if (!Number.isFinite(vigor) || vigor < 0 || vigor > 1) {
    return { error: 'vigor must be within 0..1' };
  }
  const purity = options?.purity ?? (saved ? 0.95 : 0.99);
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
  const traitLicensed = options?.traitLicensed ?? !saved;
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
  }
  const leadDays =
    supplier.delivery === 'next_morning'
      ? 1
      : supplier.delivery === 'weekly_slot'
        ? 7
        : 3;

  const provisionalGross = product.base_price.amount_cents * quantity;
  if (!Number.isSafeInteger(provisionalGross) || provisionalGross <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantity, unitPriceCents: product.base_price.amount_cents },
    };
  }
  const tier = [...supplier.bulk_discounts]
    .reverse()
    .find((discount) => quantity >= discount.minimum_units);
  // Seeded stock-out: orders above the provisional cap are partially filled.
  // An explicit supplier stock position caps the order first (order-level
  // stock-outs beyond the category caps).
  const cap = INPUT_STOCK_CAPS[product.category] ?? Number.MAX_SAFE_INTEGER;
  const persistedStock = state.extendedSystems?.inputMarket?.stock;
  const orderStock =
    typeof persistedStock === 'number' && Number.isFinite(persistedStock)
      ? Math.min(cap, Math.max(0, Math.floor(persistedStock)))
      : cap;
  const ignoredArgs =
    options?.supplierStockUnits === undefined ? [] : ['supplierStockUnits'];
  // The supplier's persisted standing is the availability authority: a neutral
  // record yields the published 0.9 factor, never the hard-coded full 1.0.
  const supplierKey = inputSupplierReputationKey(supplier.id);
  const supplierScore = getInputSupplierReputationScore(state, supplier.id);
  const supplierStandingFactor = supplierScore / 100;
  const supplierStandingPriceMultiplier =
    reputationServiceFeeMultiplier(supplierScore);
  const stocked = Math.min(
    quantity,
    inputAvailability(orderStock, quantity, supplierStandingFactor),
  );
  if (stocked <= 0) {
    return {
      state,
      code: 'STOCK_OUT',
      data: {
        productId: product.id,
        reason: 'supplier reports no available stock',
      },
    };
  }
  // Seeded strike: an exposed supplier may walk out entirely. The draw rides
  // the markets stream so the same seed always strikes the same order.
  if (supplier.strike_exposure === true && options?.seed !== undefined) {
    const strikeDraw = uniform(
      options.seed,
      'markets',
      state.clock.day,
      `supplier_strike:${state.clock.yearIndex}:${supplier.id}`,
      0,
    );
    if (strikeDraw < SUPPLIER_STRIKE_PROBABILITY) {
      return {
        state,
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
  const rationingPct = supplyShockRationingPct(activeShocks, shockCategory);
  const substitutes = supplyShockSubstitutes(activeShocks, shockCategory);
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
  const priceMultiplier = supplyShockPriceMultiplier(
    activeShocks,
    shockCategory,
    product.id,
  );
  const shockQuotedCents = Math.round(
    product.base_price.amount_cents * priceMultiplier,
  );
  // Macro-index coupling: the commodity leg co-moves the indexed quote with
  // the corn reference deviation (energy leg prices at 0 pending the energy
  // ticker — Lane A). Unindexed products pass through unchanged.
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
      `supplier_price_shock:${state.clock.yearIndex}:${supplier.id}`,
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
  const discountCents =
    tier === undefined || fulfillable < tier.minimum_units
      ? 0
      : bulkDiscountCents(
          unitPriceCents,
          fulfillable,
          tier.minimum_units,
          tier.discount_basis_points / 10_000,
        );
  const grossCostCents = unitPriceCents * fulfillable;
  if (!Number.isSafeInteger(grossCostCents) || grossCostCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantity, unitPriceCents },
    };
  }
  // farm-saved seed skips the dealer bag and pays a provisional
  // cleaning-cost share of list instead. The share applies to gross (not the
  // integer-cents unit floor) so the cheap-seed gamble is real: lower upfront
  // cost against untested establishment risk at planting.
  const savedSeedOrder =
    product.category === 'seed' && options?.savedSeed === true;
  const savedGrossCents = savedSeedOrder
    ? Math.max(1, Math.round(grossCostCents * SAVED_SEED_PRICE_SHARE))
    : grossCostCents;
  const costCents = savedSeedOrder
    ? savedGrossCents
    : grossCostCents - discountCents;
  if (!Number.isSafeInteger(costCents) || costCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { costCents, reason: 'order cost must be positive and safe' },
    };
  }
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: costCents,
        availableCents: state.finance.cashCents,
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
    const minted = mintOrderedSeedLot(inventoryLotId, state.clock, options);
    if (minted.error !== undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: minted.error },
      };
    }
    orderedSeedLot = minted.seedLot;
    seedIdentity = {
      approvedSkuId: product.id,
      ...(options?.refugeAcres === undefined
        ? {}
        : { refugeAcres: options.refugeAcres }),
      ...(options?.refugeTotalAcres === undefined
        ? {}
        : { refugeTotalAcres: options.refugeTotalAcres }),
      stewardshipAuditPassed:
        (options?.traitLicensed ?? !savedSeedOrder) !== false,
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
    amountCents: costCents,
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
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const refuge =
    product.category === 'seed'
      ? seedOrderRefugeCheck({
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
  const settledCode = fulfillable < quantity ? 'PARTIAL_FILL' : 'OK';
  const supplierSettlement =
    settledCode === 'OK' || settledCode === 'PARTIAL_FILL'
      ? withSupplierSettlementStanding(
          resultState,
          orderId,
          costCents,
          supplier.id,
        )
      : { state: resultState, delta: 0 };
  return {
    state: supplierSettlement.state,
    code: settledCode,
    data: {
      ...scheduled,
      supplierStandingKey: supplierKey,
      supplierStandingScore: supplierScore,
      supplierStandingPriceMultiplier,
      supplierStandingDelta: supplierSettlement.delta,
      etaTick:
        dueYearIndex * TICKS_PER_CROP_YEAR + (dueDay - 1) * PHASES_PER_DAY,
      costCents,
      grossCostCents: savedSeedOrder ? savedGrossCents : grossCostCents,
      discountCents: savedSeedOrder ? 0 : discountCents,
      unitPriceCents,
      priceMultiplier,
      // Quote readout: the commodity move, applied index terms, and whether
      // the seeded supplier shock fired on this order.
      priceIndexId: product.price_index ?? null,
      commodityMovePct: Math.round(commodityMove * 100) / 100,
      ...macroCouplingReadout(product.price_index ?? null),
      priceShockApplied,
      // Seed-order deposit: the non-refundable share inside the prepaid
      // total, forfeited on cancellation.
      depositCents: seedOrderDepositCents(costCents, product.category),
      // Refuge attestation for trait seed: checked and reported here;
      // the planting-side block is owned by planting activation (chunk 23).
      refugeChecked: refuge.checked,
      refugeCompliant: refuge.compliant,
      rationingPct,
      substituteUsed: rationed.substituteUsed,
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
      throw new TypeError(
        `input delivery inventory lot already exists: ${order.inventoryLotId}`,
      );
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
  }
  return next;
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

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly inputMarketSeedConsumption?: {
      readonly workOrderIds: readonly string[];
    };
  }
}

// @lat: [[marketing-channels#Marketing channels#Input market read extras#In-transit exposure and refuge terms]]
/** Published refuge share and enabling tool for refuge-requiring programmes. Sync: specialty-contracts.REFUGE_REQUIRED_PCT; literal avoids an initialization cycle. */
export const REQUIRED_REFUGE_PCT = 0.2;
export const REFUGE_ENABLING_TOOL = 'order_input' as const;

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

/** Largest refuge acreage persisted on a lot, field or scheduled delivery. */
function persistedRefugeAcres(
  state: FarmState,
  productId: string,
): { acres?: number; totalAcres?: number } {
  const identities = [
    ...state.inventory
      .filter((lot) => lot.productId === productId)
      .map((lot) => lot.specialtyIdentity),
    ...state.scheduled
      .filter((item) => item.productId === productId)
      .map((item) => item.specialtyIdentity),
    ...state.fields.map((field) => field.specialtyIdentity),
  ].filter((identity) => identity !== undefined);
  let acres: number | undefined;
  let totalAcres: number | undefined;
  for (const identity of identities) {
    if (
      typeof identity.refugeAcres === 'number' &&
      Number.isFinite(identity.refugeAcres) &&
      identity.refugeAcres >= 0 &&
      (acres === undefined || identity.refugeAcres > acres)
    ) {
      acres = identity.refugeAcres;
    }
    if (
      typeof identity.refugeTotalAcres === 'number' &&
      Number.isFinite(identity.refugeTotalAcres) &&
      identity.refugeTotalAcres > 0 &&
      (totalAcres === undefined || identity.refugeTotalAcres > totalAcres)
    ) {
      totalAcres = identity.refugeTotalAcres;
    }
  }
  return {
    ...(acres === undefined ? {} : { acres }),
    ...(totalAcres === undefined ? {} : { totalAcres }),
  };
}

/**
 * Fail-closed refuge gate: a refuge-requiring programme cannot order or
 * settle seed until refuge acres are persisted through `order_input` and meet
 * the published share.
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
  const persisted = persistedRefugeAcres(state, productId);
  const persistedIdentity =
    persisted.acres !== undefined || persisted.totalAcres !== undefined;
  const useAttestation = !persistedIdentity;
  const acres = persistedIdentity ? persisted.acres : attested?.refugeAcres;
  const total = persistedIdentity
    ? persisted.totalAcres
    : attested?.refugeTotalAcres;
  const ignoredArgs = [
    ...(!persistedIdentity || attested?.refugeAcres === undefined
      ? []
      : ['refugeAcres']),
    ...(!persistedIdentity || attested?.refugeTotalAcres === undefined
      ? []
      : ['refugeTotalAcres']),
  ];
  const common = {
    ...requirement,
    productId,
    refugeAcres: acres,
    refugeTotalAcres: total,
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
          'persist refuge acres with order_input before ordering this seed',
      },
    };
  }
  const compliant = refugeComplianceMet(
    acres,
    total,
    requirement.requiredRefugePct,
  );
  return compliant
    ? {
        code: 'OK',
        data: {
          ...common,
          required: true,
          compliant,
          ...(useAttestation ? { persistedViaAttestation: true } : {}),
        },
      }
    : {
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

/** Real seed lots that match an active plant order. */
function seedLotsForPlantOrder(
  state: FarmState,
  request: SeedPlantOrderRequest,
): readonly InventoryLotState[] {
  const productId = seedProductIdForCrop(request.cropId);
  const unit = (request.seedUnit ?? '').replace(/\/ac$/, '');
  return state.inventory.filter((lot) => {
    if (request.seedLotId !== undefined) return lot.id === request.seedLotId;
    if (unit.length > 0 && lot.unit.replace(/\/ac$/, '') !== unit) return false;
    if (lot.productId === productId) return true;
    if (!lot.productId.startsWith(`${productId}::`)) return false;
    const lotVariety = lot.productId.slice(`${productId}::`.length);
    return request.varietyId === undefined || lotVariety === request.varietyId;
  });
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
      : lots.reduce((total, lot) => total + lot.quantity, 0),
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
      readonly code: 'VALIDATION_ERROR' | 'INSUFFICIENT_INVENTORY';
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
  const inventory = state.inventory
    .map((lot) => {
      if (!takenIds.has(lot.id) || remaining <= 1e-9) return lot;
      const take = Math.min(lot.quantity, remaining);
      const value =
        lot.quantity <= 1e-9
          ? 0
          : Math.round((lot.valueCents * take) / lot.quantity);
      valueCents += value;
      remaining -= take;
      return {
        ...lot,
        quantity: Math.max(0, lot.quantity - take),
        valueCents: Math.max(0, lot.valueCents - value),
      };
    })
    .filter((lot) => lot.quantity > 1e-9);
  return {
    state: {
      ...state,
      inventory,
      extendedSystems: {
        ...state.extendedSystems,
        inputMarketSeedConsumption: {
          workOrderIds: [...consumedIds, request.workOrderId],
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
      enablingTool: REFUGE_ENABLING_TOOL,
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
