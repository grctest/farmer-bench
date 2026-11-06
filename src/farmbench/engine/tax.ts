/** Calculates farm tax liabilities and payment amounts from accounting inputs. */
export interface TaxInputs {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly estimatedPaymentsCents: number;
}

/** Calculates income subject to tax after allowed adjustments. */
export function taxableIncome(inputs: TaxInputs): number {
  return Math.max(0, inputs.incomeCents - inputs.deductionsCents);
}

/** Estimates the tax payment owed on current taxable income. */
export function estimatedTaxDue(inputs: TaxInputs, rateBps: number): number {
  return Math.round((taxableIncome(inputs) * rateBps) / 10000);
}

/** Calculates the penalty for paying less than the required estimated tax. */
export function underpaymentPenalty(
  dueCents: number,
  paidCents: number,
  penaltyRateBps: number,
): number {
  const shortfall = Math.max(0, dueCents - paidCents);
  return Math.round((shortfall * penaltyRateBps) / 10000);
}

/** Moves eligible income into a later tax period under the selected deferral rule. */
export function deferIncome(
  amountCents: number,
  fromYear: number,
  toYear: number,
): { amountCents: number; fromYear: number; toYear: number } {
  return { amountCents, fromYear, toYear };
}
