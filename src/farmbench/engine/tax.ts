export interface TaxInputs {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly estimatedPaymentsCents: number;
}

export function taxableIncome(inputs: TaxInputs): number {
  return Math.max(0, inputs.incomeCents - inputs.deductionsCents);
}

export function estimatedTaxDue(inputs: TaxInputs, rateBps: number): number {
  return Math.round((taxableIncome(inputs) * rateBps) / 10000);
}

export function underpaymentPenalty(
  dueCents: number,
  paidCents: number,
  penaltyRateBps: number,
): number {
  const shortfall = Math.max(0, dueCents - paidCents);
  return Math.round((shortfall * penaltyRateBps) / 10000);
}

export function deferIncome(
  amountCents: number,
  fromYear: number,
  toYear: number,
): { amountCents: number; fromYear: number; toYear: number } {
  return { amountCents, fromYear, toYear };
}
