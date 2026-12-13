import type { ReceiptRow } from '@/components/common/game-ui';
import { money } from '@/lib/format';
import type { SaleableLotView } from './desk-views';

export interface SaleEstimate {
  readonly rows: readonly ReceiptRow[];
  readonly netCents: number;
  readonly grossCents: number;
  readonly haircutCentsPerUnit: number;
}

/** Frontend estimate from the engine's per-lot quote; never a settlement. */
export function estimateSale(lot: SaleableLotView): SaleEstimate {
  const base = lot.basePriceCentsPerUnit;
  const net = lot.netQuoteCentsPerUnit;
  const haircut = Math.max(0, base - net);
  const grossCents = Math.round(lot.quantity * base);
  const netCents = Math.round(lot.quantity * net);
  const rows: ReceiptRow[] = [
    { label: 'Quantity', value: `${lot.quantity} ${lot.unit}` },
    { label: 'Base price', value: `${money(base)}/${lot.unit}` },
    ...(haircut === 0
      ? []
      : [
          {
            label: 'Grade / standing haircut',
            value: `-${money(haircut)}/${lot.unit}`,
            kind: 'debit' as const,
          },
        ]),
    { label: 'Net quote', value: `${money(net)}/${lot.unit}` },
    {
      label: 'Gross estimate',
      value: money(grossCents),
      kind: 'credit' as const,
    },
  ];
  return {
    rows,
    netCents,
    grossCents,
    haircutCentsPerUnit: haircut,
  };
}
