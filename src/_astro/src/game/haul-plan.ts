import type { ReceiptRow } from '@/components/common/game-ui';
import { money } from '@/lib/format';
import type { SaleableLotView } from './desk-views';

export type DeliveryStage = 'schedule' | 'haul' | 'settle' | 'done' | 'unknown';

/** Which link of Book → Haul → Settle comes next for a delivery row. */
export function deliveryStage(status: string | undefined): DeliveryStage {
  if (status === undefined) return 'unknown';
  if (/settled|paid|closed|complete/i.test(status)) return 'done';
  if (/haul|deliver|truck|in.?transit|received/i.test(status)) return 'settle';
  if (/book|schedul|reserv|confirm/i.test(status)) return 'haul';
  return 'unknown';
}

export const DELIVERY_ACTION: Record<
  Exclude<DeliveryStage, 'unknown' | 'done'>,
  string
> = {
  schedule: 'schedule-delivery',
  haul: 'haul-load',
  settle: 'settle-elevator',
};

export interface HaulEstimate {
  readonly rows: readonly ReceiptRow[];
  readonly netCents: number;
  readonly dryingOffer?: string;
}

/**
 * Estimate-only ticket: quantity x net quote minus the published handling fee.
 * Drying is offered as the engine's own moisture dock, never an invented rate.
 */
export function haulEstimate(input: {
  readonly lot: SaleableLotView;
  readonly quantity?: number;
  readonly handlingCentsPerBu?: number;
}): HaulEstimate {
  const quantity = input.quantity ?? input.lot.quantity;
  const grossCents = Math.round(quantity * input.lot.netQuoteCentsPerUnit);
  const handlingCents =
    input.handlingCentsPerBu === undefined
      ? undefined
      : Math.round(quantity * input.handlingCentsPerBu);
  const netCents = grossCents - (handlingCents ?? 0);
  const rows: ReceiptRow[] = [
    { label: 'Quantity', value: `${quantity} ${input.lot.unit}` },
    {
      label: 'Net quote',
      value: `${money(input.lot.netQuoteCentsPerUnit)}/${input.lot.unit}`,
    },
    { label: 'Gross estimate', value: money(grossCents), kind: 'credit' },
    ...(handlingCents === undefined
      ? []
      : [
          {
            label: 'Handling',
            value: `-${money(handlingCents)}`,
            kind: 'debit' as const,
          },
        ]),
  ];
  const dryingOffer =
    input.lot.moistureDiscountCents === undefined ||
    input.lot.moistureDiscountCents === null
      ? undefined
      : `Dry first: the ticket docks ${money(input.lot.moistureDiscountCents)} for moisture.`;
  return {
    rows,
    netCents,
    ...(dryingOffer === undefined ? {} : { dryingOffer }),
  };
}
