/** Resolves the seed-addressed system seed, defaulting to the shared baseline. */
export function systemSeed(context: { readonly seed?: string }): string {
  return context.seed ?? 'farmbench';
}
