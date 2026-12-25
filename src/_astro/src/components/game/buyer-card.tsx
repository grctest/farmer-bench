import { Badge } from '@/components/ui/badge';
import type {
  ContractTermsView,
  CounterpartyStandingView,
} from '@/game/desk-views';
import { money, titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Buyer card]]
const MUTED = 'text-muted-foreground';

export interface BuyerFact {
  readonly label: string;
  readonly value: string;
  readonly missing?: boolean;
}

function multiplier(value: number): string {
  return `×${Math.round(value * 100) / 100}`;
}

/** The same multiplier as a signed change, e.g. ×1.02 is +2%. */
function signedPercent(value: number): string {
  const pct = Math.round((value - 1) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

/**
 * Suspension label with the authority the engine reported. An unknown cause
 * stays unqualified rather than guessing band or list.
 */
export function buyerSuspension(
  buyer: CounterpartyStandingView,
): string | undefined {
  if (buyer.blacklisted !== true) return undefined;
  if (buyer.blacklistCause === 'list') return 'suspended · listed';
  if (buyer.blacklistCause === 'band') return 'suspended · score band';
  return 'suspended';
}

/**
 * Every buyer fact on one card, including the two the engine does not keep:
 * per-delivery outcomes and a payment record. Those render as "Not published"
 * with the reason instead of a reconstructed history.
 */
export function buyerFacts(
  buyer: CounterpartyStandingView,
  receivableCents?: number,
): BuyerFact[] {
  const delivery =
    buyer.deliveryStanding === undefined
      ? { label: 'Delivery standing', value: 'Not published', missing: true }
      : buyer.deliveryStanding === null
        ? { label: 'Delivery standing', value: 'No record' }
        : {
            label: 'Delivery standing',
            value: `${buyer.deliveryStanding}/100`,
          };
  const penalty =
    buyer.deliveryMissPenaltyCents === undefined
      ? {
          label: 'Delivery-miss penalty',
          value: 'Not published',
          missing: true,
        }
      : {
          label: 'Delivery-miss penalty',
          value:
            buyer.deliveryMissPenaltyCents === 0
              ? 'none'
              : money(buyer.deliveryMissPenaltyCents),
        };
  return [
    { label: 'Band', value: buyer.band },
    { label: 'Score', value: `${buyer.score}/100` },
    { label: 'Price terms', value: multiplier(buyer.priceMultiplier) },
    ...(buyer.termsMultiplier === undefined
      ? [{ label: 'Payment terms', value: 'Not published', missing: true }]
      : [
          {
            label: 'Payment terms',
            value: multiplier(buyer.termsMultiplier),
          },
        ]),
    ...(buyer.reputationScore === undefined
      ? []
      : [{ label: 'Reputation only', value: `${buyer.reputationScore}/100` }]),
    delivery,
    penalty,
    ...(receivableCents === undefined
      ? []
      : [
          {
            label: 'Outstanding receivable',
            value: money(receivableCents),
          },
        ]),
  ];
}

/** Outstanding receivable per buyer, summed from the published contract rows. */
export function receivablesByBuyer(
  book: ContractTermsView | undefined,
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const row of book?.receivables ?? []) {
    totals.set(row.buyer, (totals.get(row.buyer) ?? 0) + row.amountCents);
  }
  return totals;
}

/** Fields the buyer card would show but the engine never publishes. */
export const BUYER_UNPUBLISHED = [
  {
    field: 'Last-five delivery outcomes',
    reason:
      'the engine keeps a delivery-standing score, not per-delivery outcomes',
  },
  {
    field: 'Payment record',
    reason:
      'buyer payment history is not persisted; only outstanding receivables are published',
  },
] as const;

/** One buyer as both the Market and Neighbours desks read it. */
export function BuyerCard({
  buyer,
  receivableCents,
}: {
  buyer: CounterpartyStandingView;
  receivableCents?: number;
}) {
  const suspension = buyerSuspension(buyer);
  const facts = buyerFacts(buyer, receivableCents);
  return (
    <li
      className={`rounded border border-border/50 p-1.5 text-xs ${
        suspension === undefined ? '' : MUTED
      }`}
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium">
          {titleCase(buyer.counterpartyId.replaceAll('_', ' '))}
        </span>
        <Badge variant="outline">{buyer.band}</Badge>
        {suspension === undefined ? null : (
          <Badge variant="destructive">{suspension}</Badge>
        )}
        <span className={`ml-auto tabular-nums ${MUTED}`}>
          Price {signedPercent(buyer.priceMultiplier)}
        </span>
      </div>
      <details className="text-[10px] text-muted-foreground">
        <summary className="cursor-pointer">Buyer record</summary>
        <span className="font-mono">{buyer.counterpartyId}</span>
      </details>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 text-[11px]">
        {facts.map((fact) => (
          <div key={fact.label} className="contents">
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd
              className={`text-right tabular-nums ${
                fact.missing === true ? MUTED : ''
              }`}
            >
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
      <details className={`mt-1 text-[10px] ${MUTED}`}>
        <summary className="cursor-pointer">
          What the engine does not publish
        </summary>
        <p>
          {BUYER_UNPUBLISHED.map(
            (item) => `${item.field}: Not published (${item.reason}).`,
          ).join(' ')}
        </p>
      </details>
    </li>
  );
}
