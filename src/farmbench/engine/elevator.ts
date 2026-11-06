export interface ScaleTicket {
  readonly grossBu: number;
  readonly moisturePct: number;
  readonly testWeight: number;
  readonly discountCents: number;
}

export const PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8;

/** Charges the provisional flat elevator drying fee above the commercial gate. */
export function elevatorDryingFeeCents(
  quantityBu: number,
  moisturePct: number,
  dryingGatePct: number,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('elevator bushels must be finite and non-negative');
  }
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  if (moisturePct <= dryingGatePct) return 0;
  const feeCents = Math.round(
    quantityBu * PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU,
  );
  if (!Number.isSafeInteger(feeCents)) {
    throw new RangeError('elevator drying fee exceeds safe cents');
  }
  return feeCents;
}

export function elevatorSettlementCents(
  quantityBu: number,
  priceCentsPerBu: number,
  discountCents: number,
  dryingCents: number,
): number {
  return Math.max(
    0,
    quantityBu * priceCentsPerBu - discountCents - dryingCents,
  );
}

export function gradeDiscountCents(
  grade: string,
  discountTable: Readonly<Record<string, number>>,
): number {
  return discountTable[grade] ?? 0;
}
