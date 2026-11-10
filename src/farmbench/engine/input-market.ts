/** Models input availability, supplier pricing, and purchases for farm supplies. */
import type { InputProduct, InputSupplierPolicy } from '../catalog/products.ts';
import type { CreditRating } from './credit.ts';
import { accountBalanceCents, post } from './ledger.ts';
import type {
  FarmState,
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

function requireNonNegativeAmount(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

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
  utility: 1_000_000,
};

/** Records an input purchase request for later delivery. */
export function placeInputOrder(
  state: FarmState,
  product: InputProduct,
  supplier: InputSupplierPolicy,
  quantity: number,
  options?: { readonly deliveryDay?: number },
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
  const cap = INPUT_STOCK_CAPS[product.category] ?? Number.MAX_SAFE_INTEGER;
  const stocked = Math.min(quantity, inputAvailability(cap, quantity, 1));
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
  const unitPriceCents = Math.round(
    product.base_price.amount_cents * priceMultiplier,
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
  const costCents = grossCostCents - discountCents;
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
    for (let i = 0; i < leadDays; i += 1) {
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
  };
  const ledger = post(state.ledger, state.clock, `Order input ${product.id}`, [
    {
      accountId: 'prepaid_expenses',
      direction: 'debit',
      amountCents: costCents,
    },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    state: {
      ...state,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ledger,
      scheduled: [...state.scheduled, scheduled],
    },
    code: fulfillable < quantity ? 'PARTIAL_FILL' : 'OK',
    data: {
      ...scheduled,
      etaTick: dueYearIndex * 1460 + (dueDay - 1) * 4,
      costCents,
      grossCostCents,
      discountCents,
      unitPriceCents,
      priceMultiplier,
      rationingPct,
      substituteUsed: rationed.substituteUsed,
      requestedQuantity: quantity,
      fulfilledQuantity: fulfillable,
    },
  };
}

/** Returns the morning tick at which a scheduled input delivery arrives. */
export function inputDeliveryEtaTick(
  dueYearIndex: number,
  dueDay: number,
): number {
  if (!Number.isSafeInteger(dueYearIndex) || dueYearIndex < 0) {
    throw new RangeError('due year index must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(dueDay) || dueDay < 1 || dueDay > 365) {
    throw new RangeError('due day must be between 1 and 365');
  }
  return dueYearIndex * 1460 + (dueDay - 1) * 4;
}

/** Delivers input orders whose scheduled arrival date has been reached. */
export function deliverDueInputOrders(state: FarmState): FarmState {
  if (state.clock.phase !== 'morning') {
    return state;
  }
  const dueOrders = state.scheduled.filter(
    (item) =>
      item.kind === 'input_delivery' &&
      item.dueYearIndex === state.clock.yearIndex &&
      item.dueDay === state.clock.day,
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
    const ledger = post(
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
        },
      ],
      ledger,
      scheduled: next.scheduled.filter((item) => item.id !== order.id),
    };
  }
  return next;
}
