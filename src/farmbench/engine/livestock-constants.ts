/** Housing capacity caps per species, kept dependency-free to break tick cycles. */

/** Housing capacity caps per species (head). Mirrors the buy-side caps in
 * tools/livestock/registry-livestock-sales.ts; duplicated (not imported) to
 * keep the engine/tools architecture boundary.
 */
export const HERD_HOUSING_CAPS: Readonly<Record<string, number>> = {
  layer: 1500,
  broiler: 2500,
  beef_cow_calf: 40,
  feedlot: 60,
  sheep: 80,
  swine: 100,
  dairy_cow: 40,
};
