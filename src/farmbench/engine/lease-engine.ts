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
