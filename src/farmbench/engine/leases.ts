/** Validates and executes land lease actions against parcels and farm finances. */
import {
  cropShareSettlement,
  leaseRenewsAutomatically,
} from './lease-engine.ts';

export {
  type LeaseTerms,
  landlordStandingDelta,
  leaseInstallments,
  leaseNoticeRequiredDay,
  leaseNoticeTermYearIndex,
  missedNoticeRecurrenceDay,
} from './lease-shared.ts';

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
