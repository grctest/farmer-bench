/** Pure yard-diesel pricing helpers, kept import-free so power and tool seams can price fuel without pulling in machinery. */
import type { Phase } from './clock.ts';
import {
  ignoredLotOutletArgs,
  type RefusedLotDisposal,
  refusedLotDisposal,
} from './food-safety.ts';
import {
  hasLedgerOnceKey,
  type LedgerState,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
/** Bulk discount tiers for yard diesel deliveries (litres → rate). */
export const FUEL_BULK_DISCOUNT_TIERS = [
  { minLitres: 1000, discountRate: 0.05 },
  { minLitres: 500, discountRate: 0.02 },
] as const;

/** Delivered-diesel price and fee components (cents per litre). */
export const DIESEL_PRICE_CENTS_PER_L = 120;
/** Yard delivery fee cents per litre added to the diesel base. */
export const FUEL_DELIVERY_FEE_CENTS_PER_L = 15;
/** Yard diesel tank capacity in litres. */
export const YARD_TANK_CAPACITY_L = 2000;
/** Shared elevator pump premium cents per litre. */
export const ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20;

/** One catalogue-visible adjustment row on a product (`quote_adjustments`). */
export interface FuelQuoteAdjustmentView {
  readonly id: string;
  readonly amount_cents: number;
}

/** One catalogue-visible supplier bulk tier (`bulk_discounts`). */
export interface FuelSupplierBulkTierView {
  readonly minimum_units: number;
  readonly discount_basis_points: number;
}

/** Catalogue rows the delivery fee, pump premium and tier ladder read from. */
export interface FuelPricingCatalogView {
  readonly quote_adjustments?: readonly FuelQuoteAdjustmentView[] | undefined;
  readonly bulk_discounts?: readonly FuelSupplierBulkTierView[] | undefined;
}

/** One yard-delivery bulk tier: litre threshold and discount rate 0..1. */
export interface FuelBulkDiscountTier {
  readonly minLitres: number;
  readonly discountRate: number;
}

/**
 * Delivery fee cents per litre from the diesel product's `quote_adjustments`
 * (`yard-delivery-fee`), falling back to the published 15 c/L constant when the
 * catalogue row is absent. Purpose: one authority for catalogue and code.
 */
export function fuelDeliveryFeeCentsPerL(
  product?: FuelPricingCatalogView | null,
): number {
  const row = product?.quote_adjustments?.find(
    (adjustment) => adjustment.id === 'yard-delivery-fee',
  );
  return row === undefined ? FUEL_DELIVERY_FEE_CENTS_PER_L : row.amount_cents;
}

/**
 * Elevator pump premium cents per litre from `quote_adjustments`
 * (`elevator-pump-surcharge`), falling back to the published 20 c/L constant.
 */
export function elevatorPumpPremiumCentsPerL(
  product?: FuelPricingCatalogView | null,
): number {
  const row = product?.quote_adjustments?.find(
    (adjustment) => adjustment.id === 'elevator-pump-surcharge',
  );
  return row === undefined
    ? ELEVATOR_PUMP_PREMIUM_CENTS_PER_L
    : row.amount_cents;
}

/**
 * Yard bulk discount ladder from the fuel supplier policy's `bulk_discounts`,
 * falling back to the published 500/1,000 L constants when the rows are absent.
 */
export function fuelBulkDiscountTiers(
  supplier?: FuelPricingCatalogView | null,
): readonly FuelBulkDiscountTier[] {
  const rows = supplier?.bulk_discounts;
  if (rows === undefined || rows.length === 0) return FUEL_BULK_DISCOUNT_TIERS;
  return rows
    .map((row) => ({
      minLitres: row.minimum_units,
      discountRate: row.discount_basis_points / 10_000,
    }))
    .sort((left, right) => right.minLitres - left.minLitres);
}

/**
 * Per-litre price for diesel burned while operating, never a delivered
 * purchase: the live quote only, with no delivery fee and no bulk tier.
 */
export function fuelBurnPriceCentsPerL(
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
): number {
  if (!Number.isFinite(dieselCentsPerL) || dieselCentsPerL < 0) {
    throw new RangeError('diesel price must be finite and non-negative');
  }
  return dieselCentsPerL;
}

/** Discount rate (0..1) for a yard diesel delivery of the given size. */
export function fuelBulkDiscountRate(
  litres: number,
  tiers: readonly FuelBulkDiscountTier[] = FUEL_BULK_DISCOUNT_TIERS,
): number {
  if (!Number.isFinite(litres) || litres < 0) {
    throw new RangeError('delivery litres must be finite and non-negative');
  }
  for (const tier of tiers) {
    if (litres >= tier.minLitres) return tier.discountRate;
  }
  return 0;
}

/** Live fee/tier configuration resolved from catalog rows (or the fallbacks). */
export interface FuelDeliveryPricingConfig {
  readonly deliveryFeeCentsPerL: number;
  readonly pumpPremiumCentsPerL: number;
  readonly bulkTiers: readonly FuelBulkDiscountTier[];
}

/** Resolves the delivery fee, pump premium and tier ladder from catalog rows. */
export function fuelDeliveryPricingConfig(
  product?: FuelPricingCatalogView | null,
  supplier?: FuelPricingCatalogView | null,
): FuelDeliveryPricingConfig {
  return {
    deliveryFeeCentsPerL: fuelDeliveryFeeCentsPerL(product),
    pumpPremiumCentsPerL: elevatorPumpPremiumCentsPerL(product),
    bulkTiers: fuelBulkDiscountTiers(supplier),
  };
}

/**
 * Delivered-diesel cost in cents for a yard order after the bulk tier. The
 * per-litre base is the shared macro/shock-aware quote when a caller has one;
 * the published fallback keeps standalone callers on the legacy basis. No
 * floor is applied so delivery and the burn quote always settle the same base.
 */
export function fuelDeliveryCostCents(
  litres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
  options: {
    readonly deliveryFeeCentsPerL?: number | undefined;
    readonly bulkTiers?: readonly FuelBulkDiscountTier[] | undefined;
  } = {},
): number {
  if (!Number.isFinite(litres) || litres < 0) {
    throw new RangeError('delivery litres must be finite and non-negative');
  }
  if (!Number.isFinite(dieselCentsPerL) || dieselCentsPerL < 0) {
    throw new RangeError('diesel price must be finite and non-negative');
  }
  const fee = options.deliveryFeeCentsPerL ?? FUEL_DELIVERY_FEE_CENTS_PER_L;
  if (!Number.isFinite(fee) || fee < 0) {
    throw new RangeError('delivery fee must be finite and non-negative');
  }
  const gross = litres * (dieselCentsPerL + fee);
  return Math.round(
    gross - Math.round(gross * fuelBulkDiscountRate(litres, options.bulkTiers)),
  );
}

/** Refusal code when a diesel lot's contamination/grade blocks an exit. */
export const FUEL_CONTAMINATED_CODE = 'FUEL_CONTAMINATED';
/** Refusal code when winter grade is required but the lot is summer. */
export const FUEL_GRADE_MISMATCH_CODE = 'FUEL_GRADE_MISMATCH';

/** Minimal diesel-lot view consumed by the fuel exit gates (no engine import). */
export interface FuelLotQualityView {
  readonly productId: string;
  readonly quantity: number;
  readonly valueCents: number;
  readonly fuelGrade?: 'summer' | 'winter';
  readonly fuelContaminationPct?: number;
  readonly fuelQualityStamp?: 'clean' | 'contaminated';
}

/** Outcome of the shared fuel-lot exit gate (sale/burn/collateral/hire/feed/insurance). */
export interface FuelLotGate {
  readonly allowed: boolean;
  readonly code?:
    | typeof FUEL_CONTAMINATED_CODE
    | typeof FUEL_GRADE_MISMATCH_CODE;
  readonly detail?: string;
}

/**
 * Contamination share 0..1 stamped on a diesel lot. Purpose: one clamp for
 * every exit gate so a tainted yard lot cannot be burned, sold, pledged,
 * hired out, diverted to feed or insured. Owner: fuel pricing; Sync: absent
 * means clean, values clamp to 0..1.
 */
export function fuelLotContaminationShare(
  lot: Pick<FuelLotQualityView, 'fuelContaminationPct' | 'fuelQualityStamp'>,
): number {
  if (lot.fuelQualityStamp === 'contaminated') {
    const share = lot.fuelContaminationPct ?? 1;
    return Math.max(0, Math.min(1, Number.isFinite(share) ? share : 1));
  }
  const share = lot.fuelContaminationPct ?? 0;
  return Math.max(0, Math.min(1, Number.isFinite(share) ? share : 0));
}

/**
 * Shared diesel-lot exit gate. Contaminated lots are refused on every exit
 * (sale, burn, collateral, custom hire, feed diversion, insurance); a winter
 * cold start additionally refuses summer fuel. Clean summer lots stay neutral.
 */
export function fuelLotExitGate(
  lot: FuelLotQualityView,
  options: { readonly requireWinter?: boolean } = {},
): FuelLotGate {
  if (lot.productId !== 'diesel') return { allowed: true };
  if (fuelLotContaminationShare(lot) > 0) {
    return {
      allowed: false,
      code: FUEL_CONTAMINATED_CODE,
      detail:
        'diesel lot is stamped contaminated; dispose or remediate before sale, burn, collateral, hire, feed diversion or insurance',
    };
  }
  if (options.requireWinter === true && lot.fuelGrade !== 'winter') {
    return {
      allowed: false,
      code: FUEL_GRADE_MISMATCH_CODE,
      detail: 'summer diesel cannot start a cold machine; refuel winter grade',
    };
  }
  return { allowed: true };
}

/**
 * Collateral value of a diesel lot. Purpose: a contaminated lot pledges zero
 * rather than its book value. Owner: fuel pricing; Sync: integer cents.
 */
export function fuelLotCollateralValueCents(lot: FuelLotQualityView): number {
  if (fuelLotContaminationShare(lot) > 0) return 0;
  return Math.max(0, Math.round(lot.valueCents));
}

/**
 * Every outlet that can consume a diesel lot. Purpose: F-12-11 closes the
 * helper-only gap by naming burn, collateral, custom hire, feed diversion and
 * insurance alongside sale, so each wired outlet reads one shared gate and no
 * caller grade label can pick a softer one. Owner: fuel pricing.
 */
export const FUEL_LOT_EXIT_OUTLETS = [
  'sale',
  'burn',
  'collateral',
  'custom_hire',
  'feed_diversion',
  'insurance',
] as const;

/** One diesel-consuming outlet. */
export type FuelLotOutlet = (typeof FUEL_LOT_EXIT_OUTLETS)[number];

/** Shared fuel-gate result including the zero-value fallback at a refusal. */
export interface FuelLotOutletGate extends FuelLotGate {
  readonly outlet: FuelLotOutlet;
  readonly disposal: RefusedLotDisposal | null;
  readonly ignoredArgs: readonly string[];
}

/**
 * Fuel exit gate for every diesel outlet: contamination refuses sale, burn,
 * collateral, custom hire, feed diversion and insurance through one
 * `refusedLotDisposal` fallback, and a summer grade refuses a winter burn. Caller
 * grade/price/buyer keys are ignored and echoed, never applied.
 */
export function fuelLotOutletGate(
  lot: FuelLotQualityView,
  outlet: FuelLotOutlet,
  overrides?: Record<string, unknown>,
  options: { readonly requireWinter?: boolean } = {},
): FuelLotOutletGate {
  const exit = fuelLotExitGate(lot, options);
  const ignoredArgs = ignoredLotOutletArgs(overrides);
  if (exit.allowed) {
    return { ...exit, outlet, disposal: null, ignoredArgs };
  }
  return {
    ...exit,
    outlet,
    disposal: refusedLotDisposal(
      {
        enablingTool:
          exit.code === FUEL_GRADE_MISMATCH_CODE ? 'refuel' : 'get_inventory',
      },
      ignoredArgs,
    ),
    ignoredArgs,
  };
}

/** Litres lost from the yard reserve when the fuel tank leaks at this condition. */
export function tankLeakLossLitres(condition: number): number {
  if (!Number.isFinite(condition)) {
    throw new RangeError('tank condition must be finite');
  }
  const clamped = Math.max(0, Math.min(100, condition));
  if (clamped >= 40) return 0;
  // A leaking tank always loses at least one litre: a sub-litre weep must not
  // round to zero and vanish from the priced settlement.
  return Math.max(1, Math.round((40 - clamped) * 2));
}

/** Priced containment for a tank leak (integer cents, 850c per litre). */
export function tankLeakContainmentCostCents(litres: number): number {
  if (!Number.isSafeInteger(litres) || litres < 0) {
    throw new RangeError('leak litres must be a non-negative safe integer');
  }
  return litres * 850;
}

/** Priced cleanup restoring the leaked quantity (integer cents, 1200c per litre). */
export function tankLeakCleanupCostCents(litres: number): number {
  if (!Number.isSafeInteger(litres) || litres < 0) {
    throw new RangeError('leak litres must be a non-negative safe integer');
  }
  return litres * 1200;
}

/**
 * Tank-leak settlement from `fuel_tank` condition. Purpose: a low-condition
 * tank bleeds reserve litres at a priced containment + cleanup; the cleanup
 * restores the leaked quantity but never clears the contamination stamp —
 * history persists until a remediation path clears it. Owner: fuel pricing;
 * Sync: all money is integer cents; litres are whole reserve litres.
 */
export function fuelTankLeakSettlement(condition: number): {
  readonly litresLost: number;
  readonly containmentCents: number;
  readonly cleanupCents: number;
  readonly restoredLitres: number;
} {
  const litresLost = tankLeakLossLitres(condition);
  return {
    litresLost,
    containmentCents: tankLeakContainmentCostCents(litresLost),
    cleanupCents: tankLeakCleanupCostCents(litresLost),
    restoredLitres: litresLost,
  };
}

/** Memo/once-key prefix for the priced legs of one yard-tank leak. */
export const FUEL_TANK_LEAK_ONCE_PREFIX = 'fuel-tank-leak';

/** Stable once-key for one tank's leak costs on one crop-year day. */
export function fuelTankLeakOnceKey(
  tankId: string,
  yearIndex: number,
  day: number,
): string {
  if (tankId.length === 0) {
    throw new RangeError('fuel tank id must not be empty');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('fuel tank leak year must be a non-negative integer');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('fuel tank leak day must be a crop-year day');
  }
  return `${FUEL_TANK_LEAK_ONCE_PREFIX}:${tankId}:${yearIndex}:${day}`;
}

/**
 * Posts both priced legs of a yard-tank leak (850c/L containment, 1,200c/L cleanup)
 * as one balanced posting keyed by tank, year and day, so replay and retry post once.
 * The cleanup restores litres but never clears a contamination mark.
 */
export function postFuelTankLeakCostOnce(
  ledger: LedgerState,
  clock: {
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: Phase;
    readonly ticks: number;
  },
  tankId: string,
  condition: number,
): {
  readonly ledger: LedgerState;
  readonly posted: boolean;
  readonly onceKey: string;
  readonly settlement: ReturnType<typeof fuelTankLeakSettlement>;
} {
  const settlement = fuelTankLeakSettlement(condition);
  const onceKey = fuelTankLeakOnceKey(tankId, clock.yearIndex, clock.day);
  const totalCents = settlement.containmentCents + settlement.cleanupCents;
  if (
    settlement.litresLost <= 0 ||
    !Number.isSafeInteger(totalCents) ||
    hasLedgerOnceKey(ledger, onceKey)
  ) {
    return { ledger, posted: false, onceKey, settlement };
  }
  const posted = postOnceKeyedLedgerEntry(
    ledger,
    { day: clock.day, phase: clock.phase, ticks: clock.ticks },
    `Yard fuel tank leak ${tankId}: ${settlement.litresLost} L containment + cleanup`,
    [
      {
        accountId: 'repairs',
        direction: 'debit',
        amountCents: settlement.containmentCents,
      },
      {
        accountId: 'fuel',
        direction: 'debit',
        amountCents: settlement.cleanupCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: totalCents },
    ],
    onceKey,
  );
  return { ...posted, onceKey, settlement };
}
