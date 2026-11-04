export function contractSettlementCents(
  quantity: number,
  priceCentsPerUnit: number,
  discountCents: number,
): number {
  return Math.max(0, quantity * priceCentsPerUnit - discountCents);
}

export function contaminationDowngrade(
  grade: string,
  contaminated: boolean,
): string {
  return contaminated ? `${grade}_downgraded` : grade;
}
