export function inputAvailability(
  stock: number,
  requested: number,
  reputation: number,
): number {
  const available = Math.min(stock, requested);
  return Math.max(0, Math.round(available * (0.8 + 0.2 * reputation)));
}

export function bulkDiscountCents(
  unitPriceCents: number,
  quantity: number,
  threshold: number,
  discountRate: number,
): number {
  if (quantity < threshold) return 0;
  return Math.round(unitPriceCents * quantity * discountRate);
}
