/** Supplies finite-number validation, deterministic rounding, and compensated summation. */
/** Rejects non-finite arithmetic inputs and normalizes negative zero. */
export function assertFiniteNumber(value: number, name = 'value'): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
  return Object.is(value, -0) ? 0 : value;
}

// @lat: [[core-primitives#Core primitives#Numerics, errors, and fallbacks]]
/** Rounds a finite binary64 value to an integer, resolving exact ties to even. */
export function roundHalfEven(value: number, name = 'value'): number {
  assertFiniteNumber(value, name);
  const lower = Math.floor(value);
  const fraction = value - lower;
  const rounded =
    fraction < 0.5
      ? lower
      : fraction > 0.5
        ? lower + 1
        : lower % 2 === 0
          ? lower
          : lower + 1;
  if (!Number.isSafeInteger(rounded)) {
    throw new RangeError(`${name} rounds outside the safe integer range`);
  }
  return rounded === 0 ? 0 : rounded;
}

/** Sums finite inputs with Neumaier compensation to reduce accumulated rounding error. */
export function compensatedSum(values: Iterable<number>): number {
  let sum = 0;
  let correction = 0;
  for (const value of values) {
    assertFiniteNumber(value, 'summand');
    const next = sum + value;
    if (!Number.isFinite(next)) {
      throw new RangeError('sum overflowed the finite number range');
    }
    correction +=
      Math.abs(sum) >= Math.abs(value)
        ? sum - next + value
        : value - next + sum;
    if (!Number.isFinite(correction)) {
      throw new RangeError(
        'sum compensation overflowed the finite number range',
      );
    }
    sum = next;
  }
  return assertFiniteNumber(sum + correction, 'sum');
}
