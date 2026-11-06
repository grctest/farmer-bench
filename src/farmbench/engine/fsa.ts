/** Calculates eligibility and payments for farm support programs and benefits. */
/** Calculates the payment due under the applicable farm-support program. */
export function fsaPaymentCents(
  baseAcres: number,
  paymentRateCentsPerAcre: number,
  enrolled: boolean,
): number {
  return enrolled ? baseAcres * paymentRateCentsPerAcre : 0;
}
