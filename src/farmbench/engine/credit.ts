/** Represents credit decisions and evaluates financing eligibility for farm actions. */
export interface CreditDecision {
  readonly approved: boolean;
  readonly product: string;
  readonly amountCents: number;
  readonly lagDays: number;
}

/** Determines whether requested credit satisfies the lender?s underwriting rules. */
export function creditDecision(
  rating: 'A' | 'B' | 'C',
  amountCents: number,
  requestedProduct: string,
): CreditDecision {
  if (rating === 'C' && requestedProduct === 'government_direct') {
    return {
      approved: false,
      product: 'government_guaranteed',
      amountCents,
      lagDays: 14,
    };
  }
  return {
    approved: true,
    product: requestedProduct,
    amountCents,
    lagDays: rating === 'A' ? 3 : 7,
  };
}
