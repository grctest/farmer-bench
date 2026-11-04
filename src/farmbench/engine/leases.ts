export interface LeaseTerms {
  readonly acres: number;
  readonly annualRentCentsPerAcre: number;
  readonly installmentDays: readonly [number, number];
}

export function leaseInstallments(
  terms: LeaseTerms,
): readonly [number, number] {
  const annual = terms.acres * terms.annualRentCentsPerAcre;
  if (annual % 2 !== 0) {
    throw new RangeError('lease rent must split into two equal payments');
  }
  return [annual / 2, annual / 2];
}

export function leaseNoticeRequiredDay(): number {
  return 185;
}

export function leaseRenews(noticeGivenByDay: number | null): boolean {
  if (noticeGivenByDay === null) return true;
  return noticeGivenByDay > leaseNoticeRequiredDay();
}
