/** Creates and settles specialty-crop contracts with quality and delivery terms. */
/** Calculates the payment due when a specialty-crop contract is settled. */
export function contractSettlementCents(
  quantity: number,
  priceCentsPerUnit: number,
  discountCents: number,
): number {
  return Math.max(0, quantity * priceCentsPerUnit - discountCents);
}

/** Determines the grade reduction caused by contamination. */
export function contaminationDowngrade(
  grade: string,
  contaminated: boolean,
): string {
  return contaminated ? `${grade}_downgraded` : grade;
}
