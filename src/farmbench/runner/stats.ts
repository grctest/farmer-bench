/**
 * Shared benchmark statistics: one median rule for every ranking surface. Odd
 * counts take the middle; even counts take the rounded mean of the two middle
 * values so the value stays integer cents. Every ranking surface must use these
 * helpers.
 */

/** Median of a non-empty sample (documented even-count rule, see above). */
export function median(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError('median requires at least one value');
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle] as number;
  }
  return Math.round(
    ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2,
  );
}

// @lat: [[runner-scripts#Scripted runs and runners#Delegation and detection]]
/**
 * Median terminal NAV across model runs.
 *
 * Odd counts take the middle; even counts take the rounded mean of the two
 * middles so the value stays integer cents. Owner: runner/stats.ts. Sync:
 * season/orchestration.ts medianNavByModel must call this helper.
 */
export function medianTerminalNavCents(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError('median needs at least one terminal NAV');
  }
  return median(values);
}
