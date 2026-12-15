import type { EntityRecordView } from '@/api/types.ts';

// @lat: [[operator-dashboard#Web client#Game logic#Ticket reconciliation]]
export interface TicketReconciliation {
  readonly netCents: number;
  readonly postedCents: number;
  readonly differenceCents: number;
  readonly matches: boolean;
  readonly postedTo?: string;
}

type Scalar = string | number | boolean;
type Fields = Readonly<Record<string, Scalar>>;

function numberIn(
  fields: Fields,
  pattern: RegExp,
  exclude?: RegExp,
): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (!pattern.test(key) || (exclude?.test(key) ?? false)) continue;
    const number = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(number)) return number;
  }
  return undefined;
}

function textIn(fields: Fields, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (pattern.test(key) && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

/**
 * Compares the ticket's itemized net with the amount actually posted. A
 * mismatch is shown side by side rather than silently accepted.
 */
export function reconcileTicket(
  record: EntityRecordView,
): TicketReconciliation | undefined {
  const fields = record.fields ?? {};
  const postedTo = textIn(
    fields,
    /posted.?to|cash.?or.?receivable|destination|payment.?method|paid.?to/i,
  );
  const netCents = numberIn(fields, /^net|netCents|netProceeds|netAmount/i);
  const postedCents = numberIn(
    fields,
    /paid|posted|settled.?amount|receivable|credited/i,
    /status|pct|percent/i,
  );
  if (netCents === undefined || postedCents === undefined) {
    return postedTo === undefined
      ? undefined
      : {
          netCents: 0,
          postedCents: 0,
          differenceCents: 0,
          matches: true,
          postedTo,
        };
  }
  const differenceCents = postedCents - netCents;
  return {
    netCents,
    postedCents,
    differenceCents,
    matches: Math.abs(differenceCents) <= 1,
    ...(postedTo === undefined ? {} : { postedTo }),
  };
}
