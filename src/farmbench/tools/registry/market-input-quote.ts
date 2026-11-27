/** Catalog- and state-derived quotes for the input-market read tool. */

import type {
  InputProduct,
  InputSupplierPolicy,
} from '../../catalog/products.ts';
import {
  bulkDiscountCents,
  INPUT_STOCK_CAPS,
  inputDeliveryEtaTick,
  macroAdjustedUnitPriceCents,
  supplierOrderFill,
} from '../../engine/input-market.ts';
import type {
  FarmState,
  ScheduledItemState,
  SupplyShockRecordState,
} from '../../engine/state/types.ts';
import {
  rationedSupplyQuantity,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
  supplyShockSubstitutes,
} from '../../engine/supply-shocks.ts';

function scheduledInputEta(
  item: ScheduledItemState,
  yearIndex: number,
): {
  readonly etaDay: number;
  readonly etaYearIndex: number;
  readonly etaTick: number;
} | null {
  const dueYearIndex = item.dueYearIndex ?? yearIndex;
  const dueDay = item.dueDay;
  if (
    !Number.isSafeInteger(dueYearIndex) ||
    dueYearIndex < 0 ||
    !Number.isSafeInteger(dueDay) ||
    dueDay < 1 ||
    dueDay > 365
  ) {
    return null;
  }
  return {
    etaDay: dueDay,
    etaYearIndex: dueYearIndex,
    etaTick: inputDeliveryEtaTick(dueYearIndex, dueDay),
  };
}

// @lat: [[marketing-channels#Input market quote derivation#Product quote]]
/** One product quote derived from catalog policies, live stock and shocks. */
export function inputMarketQuote(
  state: FarmState,
  product: InputProduct,
  suppliers: readonly InputSupplierPolicy[],
  activeShocks: readonly SupplyShockRecordState[],
  commodityMovePct: number,
) {
  const supplier = suppliers.find(
    (candidate) => candidate.id === product.supplier_id,
  );
  const shockCategory = product.category as SupplyShockRecordState['category'];
  const priceMultiplier = supplyShockPriceMultiplier(
    activeShocks,
    shockCategory,
    product.id,
  );
  const shockQuotedCents = Math.round(
    product.base_price.amount_cents * priceMultiplier,
  );
  const unitPriceCents = macroAdjustedUnitPriceCents(
    shockQuotedCents,
    product.price_index,
    commodityMovePct,
  );
  const rationingPct = supplyShockRationingPct(activeShocks, shockCategory);
  const substitutes = supplyShockSubstitutes(activeShocks, shockCategory);
  const capUnits =
    INPUT_STOCK_CAPS[product.category] ?? Number.MAX_SAFE_INTEGER;
  const fill = supplierOrderFill({ quantity: capUnits });
  const rationed = rationedSupplyQuantity({
    desiredQuantity: fill.fillable,
    rationingPct,
    ...(substitutes.length === 0 ? {} : { substitutes }),
  });
  const available = Math.max(0, Math.floor(rationed.availableQuantity));
  const tier = [...(supplier?.bulk_discounts ?? [])]
    .reverse()
    .find((discount) => available >= discount.minimum_units);
  const discountCents =
    tier === undefined
      ? 0
      : bulkDiscountCents(
          unitPriceCents,
          available,
          tier.minimum_units,
          tier.discount_basis_points / 10_000,
        );
  const incoming = state.scheduled.filter(
    (item) => item.kind === 'input_delivery' && item.productId === product.id,
  );
  const eta = incoming
    .map((item) => scheduledInputEta(item, state.clock.yearIndex))
    .filter(
      (candidate): candidate is NonNullable<typeof candidate> =>
        candidate !== null,
    )
    .sort((a, b) => a.etaTick - b.etaTick)[0];
  return {
    productId: product.id,
    name: product.name,
    category: product.category,
    unit: product.base_price.unit,
    supplierId: supplier?.id ?? product.supplier_id,
    delivery: supplier?.delivery ?? 'unspecified',
    basePriceCents: product.base_price.amount_cents,
    unitPriceCents,
    priceMultiplier,
    commodityMovePct: Math.round(commodityMovePct * 100) / 100,
    bulkDiscounts: supplier?.bulk_discounts ?? [],
    discountCents,
    capUnits,
    onHand: state.inventory
      .filter((lot) => lot.productId === product.id)
      .reduce((total, lot) => total + lot.quantity, 0),
    inTransit: incoming.reduce(
      (total, item) => total + (item.quantity ?? 0),
      0,
    ),
    etaDay: eta?.etaDay ?? null,
    etaYearIndex: eta?.etaYearIndex ?? null,
    etaTick: eta?.etaTick ?? null,
    available,
    rationingPct,
    substitutes,
    strikeExposure: supplier?.strike_exposure ?? null,
    priceShockEvents: supplier?.price_shock_events ?? null,
    shockIds: activeShocks
      .filter((record) => record.category === shockCategory)
      .map((record) => record.shockId),
  };
}
