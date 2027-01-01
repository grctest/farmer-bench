/** Price-like argument names that finished-good sales never honour. */
export const FINISHED_GOOD_PRICE_ARGS: ReadonlySet<string> = new Set([
  'price',
  'priceCents',
  'price_cents',
  'priceCentsPerKg',
  'pricePerKg',
  'unitPriceCents',
]);
