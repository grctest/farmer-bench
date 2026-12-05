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

/** Last calendar day to give termination notice for a one-year lease. */
export const LEASE_NOTICE_DAY = 185;

/** Scheduled-item kind for a pending crop-share/flex lease settlement. */
export const CROP_SHARE_SETTLEMENT_KIND = 'crop_share_settlement';

/** Returns the latest day on which notice must be given to end the lease on time. */
export function leaseNoticeRequiredDay(): number {
  return LEASE_NOTICE_DAY;
}

/** Returns the next lease term's notice deadline after a missed termination notice. */
export function missedNoticeRecurrenceDay(termEndDay: number): number {
  if (!Number.isSafeInteger(termEndDay) || termEndDay < 0) {
    throw new RangeError('term end day must be a non-negative safe integer');
  }
  return termEndDay <= 365 ? LEASE_NOTICE_DAY : termEndDay + LEASE_NOTICE_DAY;
}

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
