/** Provides safe integer money arithmetic, exact rounding, allocation, and formatting. */
declare const moneyBrand: unique symbol;

// @lat: [[core-primitives#Core primitives#Money and rounding]]
/**
 * Branded money amount held as integer cents.
 *
 * Purpose: keeps cash type-distinct from physical quantities (bushels, kg,
 * hours) so ledger, finance, market and scoring callers cannot pass a
 * quantity where money is expected. Owner: core/money.ts.
 * Sync: construct only through moneyFromCents; values must be safe integers
 * in cents, and splits/prorations must use this module's half-even helpers.
 */
export type Money = number & { readonly [moneyBrand]: 'Money' };

/** Validates integer cents and brands them so callers distinguish money from quantities. */
export function moneyFromCents(cents: number): Money {
  return assertSafeInteger(cents, 'cents') as Money;
}

/** Validates persisted integer quantities before they enter simulation state. */
export function assertSafeInteger(value: number, name = 'value'): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer`);
  }
  return value === 0 ? 0 : value;
}

/**
 * Validates a non-negative integer physical quantity before it is written into
 * farm state. Money may be signed; inventory, herd head counts and contract
 * deliveries may not, and canonical state rejects fractional quantities.
 */
export function assertNonNegativeInteger(
  value: number,
  name = 'quantity',
): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer`);
  }
  return value;
}

/** Adds two safe integers and checks the result for overflow. */
export function addSafeIntegers(
  left: number,
  right: number,
  name = 'sum',
): number {
  assertSafeInteger(left, 'left operand');
  assertSafeInteger(right, 'right operand');
  return assertSafeInteger(left + right, name);
}

/** Rounds an exact rational value to the nearest integer using ties-to-even. */
export function roundHalfEvenRatio(
  numerator: bigint,
  denominator: bigint,
): bigint {
  if (denominator === 0n) {
    throw new RangeError('denominator must not be zero');
  }

  const sign = numerator < 0n !== denominator < 0n ? -1n : 1n;
  const absoluteNumerator = numerator < 0n ? -numerator : numerator;
  const absoluteDenominator = denominator < 0n ? -denominator : denominator;
  const quotient = absoluteNumerator / absoluteDenominator;
  const remainder = absoluteNumerator % absoluteDenominator;
  const doubledRemainder = remainder * 2n;

  if (doubledRemainder < absoluteDenominator) {
    return sign * quotient;
  }
  if (doubledRemainder > absoluteDenominator) {
    return sign * (quotient + 1n);
  }
  return sign * (quotient % 2n === 0n ? quotient : quotient + 1n);
}

/** Applies an integer ratio with exact intermediate arithmetic and half-even rounding. */
export function applyRatioHalfEven(
  value: number,
  numerator: number,
  denominator: number,
  name = 'result',
): number {
  assertSafeInteger(value, 'value');
  assertSafeInteger(numerator, 'numerator');
  assertSafeInteger(denominator, 'denominator');
  return assertSafeInteger(
    Number(
      roundHalfEvenRatio(
        BigInt(value) * BigInt(numerator),
        BigInt(denominator),
      ),
    ),
    name,
  );
}

/** Allocates signed cents by largest remainder so the per-recipient total is exact. */
export function allocateMoney(
  total: Money,
  weights: readonly number[],
): Money[] {
  assertSafeInteger(total, 'total cents');
  if (weights.length === 0) {
    throw new RangeError('money allocation requires at least one weight');
  }

  const safeWeights = weights.map((weight, index) =>
    assertSafeInteger(weight, `weight ${index}`),
  );
  if (safeWeights.some((weight) => weight < 0)) {
    throw new RangeError('money allocation weights must not be negative');
  }
  const totalWeight = safeWeights.reduce(
    (sum, weight) => sum + BigInt(weight),
    0n,
  );
  if (totalWeight === 0n) {
    throw new RangeError('money allocation requires a positive total weight');
  }

  const sign = total < 0 ? -1n : 1n;
  const absoluteTotal = BigInt(total) * sign;
  const shares = safeWeights.map(
    (weight) => (absoluteTotal * BigInt(weight)) / totalWeight,
  );
  const remainders = safeWeights.map(
    (weight) => (absoluteTotal * BigInt(weight)) % totalWeight,
  );
  const remainingCents =
    absoluteTotal - shares.reduce((sum, share) => sum + share, 0n);
  // Largest-remainder order: descending fractional remainder, ties broken by
  // recipient index so repeated runs (and parallel shards) agree exactly.
  const priority = safeWeights
    .map((_, index) => index)
    .sort((left, right) => {
      const leftRemainder = remainders[left];
      const rightRemainder = remainders[right];
      if (leftRemainder === undefined || rightRemainder === undefined) {
        throw new RangeError('money allocation produced a missing remainder');
      }
      if (leftRemainder !== rightRemainder) {
        return leftRemainder > rightRemainder ? -1 : 1;
      }
      return left - right;
    });

  for (let index = 0; BigInt(index) < remainingCents; index += 1) {
    const recipient = priority[index];
    if (recipient === undefined || shares[recipient] === undefined) {
      throw new RangeError(
        'money allocation could not distribute remaining cents',
      );
    }
    shares[recipient] += 1n;
  }
  return shares.map((share) => moneyFromCents(Number(share * sign)));
}

/** Formats integer cents as USD without converting through floating point. */
export function formatCents(cents: number): string {
  assertSafeInteger(cents, 'cents');
  const amount = BigInt(cents);
  const sign = amount < 0n ? '-' : '';
  const absolute = amount < 0n ? -amount : amount;
  const dollars = absolute / 100n;
  const remainder = (absolute % 100n).toString().padStart(2, '0');
  return `${sign}$${dollars}.${remainder}`;
}
