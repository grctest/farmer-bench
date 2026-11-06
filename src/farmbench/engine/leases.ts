/** Validates and executes land lease actions against parcels and farm finances. */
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

/** Checks whether the lease continues into another term under its renewal rules. */
export function leaseRenews(noticeGivenByDay: number | null): boolean {
  if (noticeGivenByDay === null) return true;
  return noticeGivenByDay > leaseNoticeRequiredDay();
}
