export type SalePath =
  | 'spot'
  | 'limit'
  | 'futures'
  | 'forward'
  | 'hta'
  | 'basis'
  | 'min_price'
  | 'deferred_pay';

export function salePathSettlementCents(
  quantity: number,
  priceCentsPerUnit: number,
  basisCents: number,
  discountCents: number,
): number {
  return Math.max(
    0,
    quantity * (priceCentsPerUnit + basisCents) - discountCents,
  );
}

export function deferredPaymentDay(
  deliveryDay: number,
  deferralDays: number,
): number {
  return deliveryDay + deferralDays;
}
