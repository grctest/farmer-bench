/** Validates and executes land lease actions against parcels and farm finances. */
import {
  cropShareSettlement,
  leaseRenewsAutomatically,
} from './lease-engine.ts';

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

/** Returns the latest day on which notice must be given to end the lease on time. */
export function leaseNoticeRequiredDay(): number {
  return 185;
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
  const renewalTermEndDay = termEndDay + 365;
  if (!Number.isSafeInteger(termEndDay) || termEndDay < 0) {
    throw new RangeError('term end day must be a non-negative safe integer');
  }
  return leaseNoticeRequiredDay() + (renewalTermEndDay - 365);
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
