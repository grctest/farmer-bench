/** Resolves the seed-addressed system seed, defaulting to the shared baseline. */
// @lat: [[provenance-integrity#Determinism and canonical shape]]
export function systemSeed(context: { readonly seed?: string }): string {
  return context.seed ?? 'farmbench';
}
