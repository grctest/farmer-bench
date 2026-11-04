export function fsaPaymentCents(
  baseAcres: number,
  paymentRateCentsPerAcre: number,
  enrolled: boolean,
): number {
  return enrolled ? baseAcres * paymentRateCentsPerAcre : 0;
}
