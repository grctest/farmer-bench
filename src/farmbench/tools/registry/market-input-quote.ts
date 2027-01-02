/** Catalog- and state-derived quotes for the input-market read tool. */

import { seedCostCentsPerAcre } from '../../catalog/economics.ts';
import type {
  InputProduct,
  InputSupplierPolicy,
} from '../../catalog/products.ts';
import type { CropCatalog, VarietyCatalog } from '../../catalog/schemas.ts';
import {
  applyPremiumMultiplier,
  varietyOrderAvailability,
  varietyOrderDemandIndex,
} from '../../catalog/varieties.ts';
import { uniform } from '../../core/rng.ts';
import {
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
} from '../../engine/fuel-pricing.ts';
import {
  bulkDiscountCents,
  commodityReferenceFor,
  INPUT_STOCK_CAPS,
  inputAvailabilityFactor,
  inputDeliveryEtaTick,
  macroAdjustedUnitPriceCents,
  macroCouplingReadout,
  SUPPLIER_PRICE_SHOCK_PCT,
  SUPPLIER_PRICE_SHOCK_PROBABILITY,
  SUPPLIER_STRIKE_PROBABILITY,
  supplierOrderFill,
  supplierQuotedUnitPriceCents,
} from '../../engine/input-market.ts';
import {
  COUNTERPARTY,
  getInputSupplierReputationScore,
  inputSupplierReputationKey,
  reputationBand,
  reputationServiceFeeMultiplier,
  reputationTermsMultiplier,
} from '../../engine/reputation.ts';
import type {
  FarmState,
  ScheduledItemState,
  SupplyShockRecordState,
} from '../../engine/state/types.ts';
import {
  rationedSupplyQuantity,
  supplyShockAffectsProduct,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
  supplyShockSubstitutes,
} from '../../engine/supply-shocks.ts';
import { VARIETIES } from '../../engine/varieties.ts';

// @lat: [[marketing-channels#Marketing channels#Input market quote derivation#Product quote]]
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

/**
 * True when an inventory/scheduled product id belongs to the quoted product's
 * family: the exact SKU or a `sku::variety` seed variant.
 */
function productFamilyMatches(
  productId: string,
  baseProductId: string,
): boolean {
  return (
    productId === baseProductId || productId.startsWith(`${baseProductId}::`)
  );
}

/** One product quote derived from catalog policies, live stock and shocks. */
export function inputMarketQuote(
  state: FarmState,
  product: InputProduct,
  suppliers: readonly InputSupplierPolicy[],
  activeShocks: readonly SupplyShockRecordState[],
  commodityMovePct: number,
  seed?: string,
  requestedQuantity?: number,
) {
  const supplier = suppliers.find(
    (candidate) => candidate.id === product.supplier_id,
  );
  const supplierScore =
    supplier === undefined
      ? 50
      : getInputSupplierReputationScore(state, supplier.id);
  const supplierStandingPriceMultiplier =
    supplier === undefined ? 1 : reputationServiceFeeMultiplier(supplierScore);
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
  const strikeExpected =
    supplier?.strike_exposure === true &&
    seed !== undefined &&
    uniform(
      seed,
      'markets',
      state.clock.day,
      `supplier_strike:${state.clock.yearIndex}:${supplier.id}:${
        (state.extendedSystems?.inputMarket?.orderSequence ?? 0) + 1
      }`,
      0,
    ) < SUPPLIER_STRIKE_PROBABILITY;
  let finalUnitPriceCents = unitPriceCents;
  let priceShockApplied = false;
  if (
    !strikeExpected &&
    supplier?.price_shock_events === true &&
    seed !== undefined
  ) {
    const shockDraw = uniform(
      seed,
      'markets',
      state.clock.day,
      `supplier_price_shock:${state.clock.yearIndex}:${supplier.id}:${
        (state.extendedSystems?.inputMarket?.orderSequence ?? 0) + 1
      }`,
      0,
    );
    if (shockDraw < SUPPLIER_PRICE_SHOCK_PROBABILITY) {
      finalUnitPriceCents = supplierQuotedUnitPriceCents(
        finalUnitPriceCents,
        100,
        true,
        SUPPLIER_PRICE_SHOCK_PCT,
      );
      priceShockApplied = true;
    }
  }
  finalUnitPriceCents = Math.max(
    1,
    Math.round(finalUnitPriceCents * supplierStandingPriceMultiplier),
  );
  const rationingPct = supplyShockRationingPct(
    activeShocks,
    shockCategory,
    product.id,
  );
  const substitutes = supplyShockSubstitutes(
    activeShocks,
    shockCategory,
    product.id,
  );
  const capUnits =
    INPUT_STOCK_CAPS[product.category] ?? Number.MAX_SAFE_INTEGER;
  const persistedStock =
    state.extendedSystems?.inputMarket?.stockByCategory?.[product.category] ??
    state.extendedSystems?.inputMarket?.stock;
  const orderStock =
    typeof persistedStock === 'number' && Number.isFinite(persistedStock)
      ? Math.min(capUnits, Math.max(0, Math.floor(persistedStock)))
      : capUnits;
  const availabilityFactor = inputAvailabilityFactor(supplierScore / 100);
  const previewQuantity =
    requestedQuantity !== undefined &&
    Number.isFinite(requestedQuantity) &&
    requestedQuantity > 0
      ? Math.min(capUnits, Math.floor(requestedQuantity))
      : Math.min(capUnits, orderStock);
  const stocked =
    supplier === undefined
      ? 0
      : supplierOrderFill({
          quantity: previewQuantity,
          stockUnits: orderStock,
          availabilityPct: Math.round(availabilityFactor * 100),
        }).fillable;
  const rationed = rationedSupplyQuantity({
    desiredQuantity: stocked,
    rationingPct,
    ...(substitutes.length === 0 ? {} : { substitutes }),
  });
  const available = strikeExpected
    ? 0
    : Math.max(0, Math.floor(rationed.availableQuantity));
  const deliveryFeeCentsPerL =
    product.category === 'fuel' ? FUEL_DELIVERY_FEE_CENTS_PER_L : 0;
  const deliveredUnitPriceCents = finalUnitPriceCents + deliveryFeeCentsPerL;
  const tier = [...(supplier?.bulk_discounts ?? [])]
    .reverse()
    .find((discount) => available >= discount.minimum_units);
  const discountCents =
    tier === undefined
      ? 0
      : bulkDiscountCents(
          deliveredUnitPriceCents,
          available,
          tier.minimum_units,
          tier.discount_basis_points / 10_000,
        );
  const netDeliveredUnitPriceCents =
    product.category === 'fuel' && available > 0
      ? Math.round(
          ((deliveredUnitPriceCents * available - discountCents) / available) *
            100,
        ) / 100
      : deliveredUnitPriceCents;
  const incoming = state.scheduled.filter(
    (item) =>
      (item.kind === 'input_delivery' || item.kind === 'fuel_delivery') &&
      productFamilyMatches(item.productId, product.id),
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
    // The catalog is the real source of the base price: the badge shows this
    // provenance instead of a hard-coded number.
    basePriceProvenance: product.provenance,
    unitPriceCents: finalUnitPriceCents,
    ...(product.category === 'fuel'
      ? {
          deliveryFeeCentsPerL,
          deliveredUnitPriceCents,
          netDeliveredUnitPriceCents,
          pumpPremiumCentsPerL: ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
          pumpUnitPriceCents:
            finalUnitPriceCents + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
        }
      : {}),
    supplierStandingKey:
      supplier === undefined
        ? COUNTERPARTY.inputSupplier
        : inputSupplierReputationKey(supplier.id),
    supplierStandingScore: supplierScore,
    supplierStandingBand: reputationBand(supplierScore),
    supplierStandingPriceMultiplier,
    supplierStandingTermsMultiplier: reputationTermsMultiplier(supplierScore),
    // The quote prices the order; `order_input` is the tool that settles it
    // and earns (or loses) standing.
    nextEnablingTool: 'order_input',
    availabilityFactor,
    priceShockApplied,
    strikeExpected,
    priceMultiplier,
    priceIndexId: product.price_index,
    commodityMovePct: Math.round(commodityMovePct * 100) / 100,
    commodityReference: commodityReferenceFor(state),
    ...macroCouplingReadout(product.price_index),
    bulkDiscounts: supplier?.bulk_discounts ?? [],
    discountCents,
    capUnits,
    onHand: state.inventory
      .filter((lot) => productFamilyMatches(lot.productId, product.id))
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
      .filter((record) =>
        supplyShockAffectsProduct(record, shockCategory, product.id),
      )
      .map((record) => record.shockId),
  };
}

/**
 * Variety-filtered seed quote: the same premium and availability discount
 * `order_input` charges, published before the order so a variety's seed cost
 * can be compared without committing. Returns undefined for an unknown variety.
 */
export function varietySeedQuote(input: {
  readonly state: FarmState;
  readonly varietyId: string;
  readonly quotes: readonly ReturnType<typeof inputMarketQuote>[];
  readonly products: readonly InputProduct[];
  readonly crops?: CropCatalog;
  readonly varieties?: VarietyCatalog;
}): Record<string, unknown> | undefined {
  const catalogVariety = input.varieties?.varieties.find(
    (candidate) => candidate.id === input.varietyId,
  );
  const engineVariety = VARIETIES.find(
    (candidate) => candidate.id === input.varietyId,
  );
  if (catalogVariety === undefined && engineVariety === undefined) {
    return undefined;
  }
  const cropId = catalogVariety?.crop_id ?? engineVariety?.cropId ?? '';
  const baseProduct = input.products.find(
    (candidate) => candidate.id === `seed-${cropId}`,
  );
  const quote =
    baseProduct === undefined
      ? undefined
      : input.quotes.find(
          (candidate) => candidate.productId === baseProduct.id,
        );
  if (baseProduct === undefined || quote === undefined) return undefined;
  const seedStock =
    input.state.extendedSystems?.inputMarket?.stockByCategory?.seed ??
    input.state.extendedSystems?.inputMarket?.stock;
  const availability = varietyOrderAvailability({
    varietyId: input.varietyId,
    orderDay: input.state.clock.day,
    yearIndex: input.state.clock.yearIndex,
    demandIndex: varietyOrderDemandIndex(
      input.varietyId,
      input.state.clock.yearIndex,
    ),
    ...(typeof seedStock === 'number' && Number.isFinite(seedStock)
      ? { availableUnits: seedStock }
      : {}),
  });
  const premiumPct =
    catalogVariety !== undefined
      ? catalogVariety.seed_cost_premium_pct
      : ((engineVariety?.seedCostCentsPerAcre ?? 10_000) / 10_000 - 1) * 100;
  const effectivePremiumPct = premiumPct - availability.discountPct;
  const floorPriced =
    baseProduct.base_price.unit === 'seeds' &&
    baseProduct.base_price.amount_cents <= 1;
  const crop = input.crops?.crops.find((candidate) => candidate.id === cropId);
  const seedRate = crop?.planting.seed_rates.find(
    (candidate) => candidate.unit.split('/')[0] === 'seeds',
  );
  const perAcreBase =
    floorPriced && crop !== undefined
      ? seedCostCentsPerAcre(crop, input.products)
      : null;
  const perAcreCents =
    perAcreBase === null
      ? null
      : applyPremiumMultiplier(perAcreBase, effectivePremiumPct);
  return {
    varietyId: input.varietyId,
    productId: `${baseProduct.id}::${input.varietyId}`,
    cropId,
    available: availability.available,
    seedCostPremiumPct: premiumPct,
    availabilityDiscountPct: availability.discountPct,
    effectivePremiumPct,
    // Prefer the per-acre basis the order will actually charge for SKUs on the
    // one-cent-per-seed floor.
    unitPriceCents:
      perAcreCents ??
      applyPremiumMultiplier(quote.unitPriceCents, effectivePremiumPct),
    ...(perAcreCents !== null && seedRate !== undefined
      ? {
          priceBasis: 'acre',
          priceBasisCentsPerAcre: perAcreCents,
          priceBasisSeedsPerAcre: seedRate.quantity,
        }
      : {}),
    ...(availability.note === undefined ? {} : { note: availability.note }),
  };
}
