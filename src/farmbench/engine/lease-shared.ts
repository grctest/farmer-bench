/** Shared lease primitives with no engine dependencies, kept cycle-free. */

/**
 * Default named lessor shipped in the community catalog.
 * Purpose: gives landlord-facing tools a concrete counterparty id instead of
 * only the abstract reputation key.
 * Owner: lease-shared.ts (identifier); the catalog row lives in
 * catalog/data/community/landlords.json.
 * Sync: must match that catalog row's `id` and the scenario reputation seed.
 */
export const NAMED_LANDLORD_ID = 'landlord-hansen';

/** Structured lease terms exchanged between lease callers. */
export interface LeaseTerms {
  readonly acres: number;
  readonly annualRentCentsPerAcre: number;
  readonly installmentDays: readonly [number, number];
}

// @lat: [[land-water#Leases]]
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
