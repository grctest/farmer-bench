/** Validates and executes land lease actions against parcels and farm finances. */
import {
  cropShareSettlement,
  LEASE_NOTICE_DAY,
  leaseRenewsAutomatically,
} from './lease-engine.ts';

export {
  type LeaseTerms,
  landlordStandingDelta,
  leaseInstallments,
} from './lease-shared.ts';

/** Returns the latest day on which notice must be given to end the lease on time. */
export function leaseNoticeRequiredDay(): number {
  return LEASE_NOTICE_DAY;
}

// @lat: [[land-water#Land, leases, and water#Leases]]
/**
 * Checks whether the lease continues into another term under its renewal
 * rules. Canonical wrapper over lease-engine's leaseRenewsAutomatically;
 * behaviour is identical (null or late notice renews).
 */
export function leaseRenews(noticeGivenByDay: number | null): boolean {
  return leaseRenewsAutomatically(noticeGivenByDay);
}

/**
 * Settles a crop-share lease: the landlord keeps the published share of
 * revenue. Canonical wrapper over lease-engine's cropShareSettlement with
 * zero input cost; validation and rounding behaviour are unchanged.
 */
export function cropShareSettlementCents(
  grossRevenueCents: number,
  landlordSharePct: number,
): { landlordCents: number; tenantCents: number } {
  if (!Number.isFinite(grossRevenueCents) || grossRevenueCents < 0) {
    throw new RangeError('revenue must be finite and non-negative');
  }
  if (
    !Number.isFinite(landlordSharePct) ||
    landlordSharePct <= 0 ||
    landlordSharePct >= 100
  ) {
    throw new RangeError('landlord share must be within (0, 100)');
  }
  return cropShareSettlement(grossRevenueCents, landlordSharePct / 100, 0);
}

/** Returns the next lease term's notice deadline after a missed termination notice. */
export function missedNoticeRecurrenceDay(termEndDay: number): number {
  if (!Number.isSafeInteger(termEndDay) || termEndDay < 0) {
    throw new RangeError('term end day must be a non-negative safe integer');
  }
  return termEndDay <= 365 ? LEASE_NOTICE_DAY : termEndDay + LEASE_NOTICE_DAY;
}
