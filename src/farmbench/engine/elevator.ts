export interface ScaleTicket {
  readonly grossBu: number;
  readonly moisturePct: number;
  readonly testWeight: number;
  readonly discountCents: number;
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
