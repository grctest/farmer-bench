/** Defines lease agreements and calculates their active terms and obligations. */
export interface LeaseAgreement {
  readonly leaseId: string;
  readonly acres: number;
  readonly annualRentCents: number;
  readonly installments: readonly [number, number];
  readonly noticeDay: number;
  readonly renewalDay: number;
  readonly terminated: boolean;
}

/** Creates a land-lease record from the negotiated lease terms. */
export function createLeaseAgreement(input: {
  leaseId: string;
  acres: number;
  annualRentCentsPerAcre: number;
}): LeaseAgreement {
  const annualRentCents = input.acres * input.annualRentCentsPerAcre;
  const installments: [number, number] =
    annualRentCents % 2 === 0
      ? [annualRentCents / 2, annualRentCents / 2]
      : [Math.floor(annualRentCents / 2), Math.ceil(annualRentCents / 2)];
  return {
    leaseId: input.leaseId,
    acres: input.acres,
    annualRentCents,
    installments,
    noticeDay: 185,
    renewalDay: 185,
    terminated: false,
  };
}

/** Checks whether the notice given ends a lease on the requested date. */
export function leaseTerminatedByNotice(noticeDay: number | null): boolean {
  return noticeDay !== null && noticeDay <= 185;
}

/** Term bounds for a one-year lease running Days 1 through 365. */
export const LEASE_TERM_LENGTH_DAYS = 365;

/** First calendar day of a lease term. */
export const LEASE_TERM_START_DAY = 1;

/** Last calendar day of a one-year lease term. */
export const LEASE_TERM_END_DAY = 365;

export interface LeaseTermWindow {
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
}

export interface LeaseRightsWindow extends LeaseTermWindow {
  /** Possession and crop rights persist through the end of the contracted term. */
  readonly possessionThroughTerm: boolean;
  /** True when the tenancy continues into the following contracted term. */
  readonly continuesNextTerm: boolean;
}

/** Returns the contracted term bounds for one crop year. */
export function leaseTermWindow(yearIndex: number): LeaseTermWindow {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError(
      'lease year index must be a non-negative safe integer',
    );
  }
  return {
    yearIndex,
    startDay: LEASE_TERM_START_DAY,
    endDay: LEASE_TERM_END_DAY,
  };
}

/** Returns future termination-notice days, preserving the annual notice right. */
export function leaseNoticeSchedule(yearCount: number): readonly number[] {
  if (!Number.isSafeInteger(yearCount) || yearCount < 1 || yearCount > 101) {
    throw new RangeError('lease notice schedule must cover 1 to 101 terms');
  }
  return Array.from({ length: yearCount }, () => 185);
}

/** Preserves contracted possession and crop rights through the current term. */
export function leaseRightsForTerm(
  agreement: LeaseAgreement,
  yearIndex: number,
  noticeDay: number | null,
): LeaseRightsWindow {
  if (noticeDay !== null) {
    assertCropDay(noticeDay, 'termination notice day');
  }
  const window = leaseTermWindow(yearIndex);
  const possessionThroughTerm = !agreement.terminated;
  const timelyTermination =
    noticeDay !== null && noticeDay <= agreement.noticeDay;
  return {
    ...window,
    possessionThroughTerm,
    continuesNextTerm: possessionThroughTerm && !timelyTermination,
  };
}

/** Returns the rent installment scheduled for a calendar day, or zero otherwise. */
export function leaseRentDueToday(
  agreement: LeaseAgreement,
  currentDay: number,
  installmentDays: readonly [number, number] = [1, 215],
): number {
  assertCropDay(currentDay, 'current day');
  const [firstAmount, secondAmount] = agreement.installments;
  const [firstDay, secondDay] = validatedInstallmentDays(installmentDays);
  assertRentCents(firstAmount, 'first installment');
  assertRentCents(secondAmount, 'second installment');
  if (currentDay === firstDay) return firstAmount;
  if (currentDay === secondDay) return secondAmount;
  return 0;
}

/**
 * Values only unpaid installments in the current contracted term.
 * Future automatic renewals are excluded until the renewal actually occurs.
 */
export function remainingContractedLeaseRentCents(
  agreement: LeaseAgreement,
  currentDay: number,
  paidInstallments: readonly [boolean, boolean],
  installmentDays: readonly [number, number] = [1, 215],
): number {
  assertCropDay(currentDay, 'current day');
  const [firstPaid, secondPaid] = paidInstallments;
  if (typeof firstPaid !== 'boolean' || typeof secondPaid !== 'boolean') {
    throw new RangeError('installment payment flags must be booleans');
  }
  const [firstAmount, secondAmount] = agreement.installments;
  const [firstDay, secondDay] = validatedInstallmentDays(installmentDays);
  assertRentCents(firstAmount, 'first installment');
  assertRentCents(secondAmount, 'second installment');
  assertRentCents(firstDay, 'first installment day');
  assertRentCents(secondDay, 'second installment day');
  return (firstPaid ? 0 : firstAmount) + (secondPaid ? 0 : secondAmount);
}

function assertCropDay(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 365) {
    throw new RangeError(`${label} must be an integer from 1 to 365`);
  }
}

function assertRentCents(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be non-negative whole cents`);
  }
}

function validatedInstallmentDays(
  days: readonly [number, number],
): readonly [number, number] {
  const [firstDay, secondDay] = days;
  if (
    !Number.isSafeInteger(firstDay) ||
    firstDay === undefined ||
    firstDay < 1 ||
    firstDay > 365 ||
    !Number.isSafeInteger(secondDay) ||
    secondDay === undefined ||
    secondDay < 1 ||
    secondDay > 365
  ) {
    throw new RangeError('installment days must be integers from 1 to 365');
  }
  return [firstDay, secondDay];
}

/** Calculates the crop-share payment owed under a lease agreement. */
export function cropShareSettlement(
  grainRevenueCents: number,
  landlordSharePct: number,
  inputCostCents: number,
): { landlordCents: number; tenantCents: number } {
  const landlordCents = Math.round(grainRevenueCents * landlordSharePct);
  const tenantCents = grainRevenueCents - landlordCents - inputCostCents;
  return { landlordCents, tenantCents };
}

/** Reports whether a lease renews because no timely termination notice was given. */
export function leaseRenewsAutomatically(noticeDay: number | null): boolean {
  return noticeDay === null || noticeDay > 185;
}

export const leaseAutoRenews = leaseRenewsAutomatically;

/** Rent multiplier a landlord offers from the tenant's reputation score. */
export function leaseRentMultiplier(landlordScore: number): number {
  if (!Number.isFinite(landlordScore)) return 1;
  const score = Math.max(0, Math.min(100, landlordScore));
  return Math.round((1.05 - score / 1000) * 1000) / 1000;
}

/**
 * Renewal terms offered against a landlord reputation score. A hostile
 * relationship can refuse renewal; a trusted tenant receives a small discount.
 */
export function leaseRenewalTerms(
  agreement: LeaseAgreement,
  landlordScore: number,
  noticeDay: number | null = null,
): {
  readonly renews: boolean;
  readonly annualRentCents: number;
  readonly discountPct: number;
} {
  const renews =
    !agreement.terminated &&
    leaseRenewsAutomatically(noticeDay) &&
    landlordScore >= 15;
  const multiplier = leaseRentMultiplier(landlordScore);
  return {
    renews,
    annualRentCents: Math.round(agreement.annualRentCents * multiplier),
    discountPct: Math.round((1 - multiplier) * 1000) / 10,
  };
}
