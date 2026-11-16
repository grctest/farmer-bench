/** Shared lease primitives with no engine dependencies, kept cycle-free. */

/** Structured lease terms exchanged between lease callers. */
export interface LeaseTerms {
  readonly acres: number;
  readonly annualRentCentsPerAcre: number;
  readonly installmentDays: readonly [number, number];
}

/** Builds the dated payment schedule for a lease. */
export function leaseInstallments(
  terms: LeaseTerms,
): readonly [number, number] {
  const annual = terms.acres * terms.annualRentCentsPerAcre;
  if (annual % 2 !== 0) {
    throw new RangeError('lease rent must split into two equal payments');
  }
  return [annual / 2, annual / 2];
}

/** Landlord standing delta: tenants in good standing renew on better terms. */
export function landlordStandingDelta(
  paidOnTime: boolean,
  fulfilledLeaseObligations: boolean,
): -1 | 0 | 1 {
  if (paidOnTime && fulfilledLeaseObligations) return 1;
  if (paidOnTime || fulfilledLeaseObligations) return 0;
  return -1;
}
