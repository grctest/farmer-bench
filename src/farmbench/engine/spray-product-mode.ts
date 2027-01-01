/** Published mode-of-action classes for the catalog crop-protection products. */
export const PRODUCT_MODE = {
  'herbicide-broadleaf': 'broadleaf',
  'herbicide-grass': 'grass',
  'insecticide-generic': 'insecticide',
  'fungicide-generic': 'fungicide',
  'fungicide-blight': 'fungicide',
} as const;

/** Mode of action of one product id, when published. */
export function productMode(productId: string): string | undefined {
  return PRODUCT_MODE[productId as keyof typeof PRODUCT_MODE];
}

/**
 * True when a crop-protection product is an insecticide, the class the bee
 * hazard prices. Purpose: keep contract spray evidence and harvest bee-hazard
 * classification aligned. Owner: spray product mode; Sync: known product ids
 * resolve through PRODUCT_MODE; unpublished test ids fall back to the name.
 */
export function isInsecticideProduct(productId: string): boolean {
  const mode = productMode(productId);
  if (mode !== undefined) return mode === 'insecticide';
  return productId.toLowerCase().includes('insecticide');
}
