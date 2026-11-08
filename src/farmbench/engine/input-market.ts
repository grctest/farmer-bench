/** Models input availability, supplier pricing, and purchases for farm supplies. */
import type { InputProduct, InputSupplierPolicy } from '../catalog/products.ts';
import type { CreditRating } from './credit.ts';
import { accountBalanceCents, post } from './ledger.ts';
import type { FarmState, ScheduledItemState } from './state/types.ts';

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

/** Records an input purchase request for later delivery. */
export function placeInputOrder(
  state: FarmState,
  product: InputProduct,
  supplier: InputSupplierPolicy,
  quantity: number,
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
  if (supplier.delivery !== 'next_morning') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        supplierId: supplier.id,
        delivery: supplier.delivery,
        reason: 'supplier delivery timing is not supported',
      },
    };
  }
  if (
    supplier.pricing_mode !== 'daily_reference' &&
    supplier.pricing_mode !== 'fixed_published'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        supplierId: supplier.id,
        pricingMode: supplier.pricing_mode,
        reason: 'supplier pricing mode has no deterministic catalog quote',
      },
    };
  }

  const grossCostCents = product.base_price.amount_cents * quantity;
  if (!Number.isSafeInteger(grossCostCents) || grossCostCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantity, unitPriceCents: product.base_price.amount_cents },
    };
  }
  const tier = [...supplier.bulk_discounts]
    .reverse()
    .find((discount) => quantity >= discount.minimum_units);
  const discountCents =
    tier === undefined
      ? 0
      : bulkDiscountCents(
          product.base_price.amount_cents,
          quantity,
          tier.minimum_units,
          tier.discount_basis_points / 10_000,
        );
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
  const dueYearIndex =
    state.clock.day === 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex;
  const dueDay = state.clock.day === 365 ? 1 : state.clock.day + 1;
  const scheduled: ScheduledItemState = {
    id: orderId,
    dueDay,
    dueYearIndex,
    kind: 'input_delivery',
    amountCents: costCents,
    productId: product.id,
    quantity,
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
    code: 'OK',
    data: {
      ...scheduled,
      etaTick: dueYearIndex * 1460 + (dueDay - 1) * 4,
      costCents,
      grossCostCents,
      discountCents,
      unitPriceCents: product.base_price.amount_cents,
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
