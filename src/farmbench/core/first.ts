/** Small indexed-access helpers: fail loud instead of absorbing undefined.
 *
 * Purpose: central `first`/`firstOrThrow` so catalog parsing and engine code
 * never silently coerce a missing element into an empty-string or
 * zero default. Owner: core/first.ts.
 */

/** Returns the first element, or undefined for an empty array. */
export function first<T>(values: readonly T[]): T | undefined {
  return values[0];
}

// @lat: [[core-primitives#Core primitives#Numerics, errors, and fallbacks]]
/** Returns the first element or throws a RangeError naming the hole. */
export function firstOrThrow<T>(values: readonly T[], label: string): T {
  const value = values[0];
  if (value === undefined) {
    throw new RangeError(`${label} must have at least one entry`);
  }
  return value;
}
