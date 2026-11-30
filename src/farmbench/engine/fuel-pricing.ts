/** Pure yard-diesel pricing helpers, kept import-free so power and tool seams can price fuel without pulling in machinery. */

/** Bulk discount tiers for yard diesel deliveries (litres → rate). */
export const FUEL_BULK_DISCOUNT_TIERS = [
  { minLitres: 1000, discountRate: 0.05 },
  { minLitres: 500, discountRate: 0.02 },
] as const;

/** Delivered-diesel price and fee components (cents per litre). */
export const DIESEL_PRICE_CENTS_PER_L = 120;
/** Yard delivery fee cents per litre added to the diesel base. */
export const FUEL_DELIVERY_FEE_CENTS_PER_L = 15;

/** Discount rate (0..1) for a yard diesel delivery of the given size. */
export function fuelBulkDiscountRate(litres: number): number {
  if (!Number.isFinite(litres) || litres < 0) {
    throw new RangeError('delivery litres must be finite and non-negative');
  }
  for (const tier of FUEL_BULK_DISCOUNT_TIERS) {
    if (litres >= tier.minLitres) return tier.discountRate;
  }
  return 0;
}

// @lat: [[machinery-labor#Fuel and logistics]]
/**
 * Delivered-diesel cost in cents for a yard order after the bulk tier. The
 * per-litre base is the shared macro/shock-aware quote when a caller has one;
 * the published fallback keeps standalone callers on the legacy basis.
 */
export function fuelDeliveryCostCents(
  litres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
): number {
  if (!Number.isSafeInteger(litres) || litres < 0) {
    throw new RangeError('delivery litres must be a non-negative safe integer');
  }
  if (!Number.isFinite(dieselCentsPerL) || dieselCentsPerL < 0) {
    throw new RangeError('diesel price must be finite and non-negative');
  }
  const baseCentsPerL = Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL);
  const gross = litres * (baseCentsPerL + FUEL_DELIVERY_FEE_CENTS_PER_L);
  return gross - Math.round(gross * fuelBulkDiscountRate(litres));
}
