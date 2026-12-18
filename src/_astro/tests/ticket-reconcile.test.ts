import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import { reconcileTicket } from '../src/game/ticket-reconcile.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#ticket-reconcile]]
const record = (
  fields: Record<string, string | number | boolean>,
): EntityRecordView => ({ kind: 'ticket', id: 'T-1', fields });

describe('ticket reconciliation', () => {
  test('matches an identical net and posted amount', () => {
    const result = reconcileTicket(
      record({
        netCents: 50_000,
        postedCents: 50_000,
        postedTo: 'cash',
      }),
    );
    expect(result?.matches).toBe(true);
    expect(result?.differenceCents).toBe(0);
    expect(result?.postedTo).toBe('cash');
  });

  test('flags a mismatch with the two numbers', () => {
    const result = reconcileTicket(
      record({ netCents: 50_000, paidCents: 48_500 }),
    );
    expect(result?.matches).toBe(false);
    expect(result?.differenceCents).toBe(-1_500);
  });

  test('ignores status text and returns nothing without amounts', () => {
    expect(
      reconcileTicket(record({ netStatus: 'open', paidStatus: 'pending' })),
    ).toBeUndefined();
  });

  test('surfaces only the posting destination when amounts are absent', () => {
    const result = reconcileTicket(record({ paymentMethod: 'receivable' }));
    expect(result?.postedTo).toBe('receivable');
    expect(result?.matches).toBeUndefined();
    expect(result?.netCents).toBeUndefined();
    expect(result?.postedCents).toBeUndefined();
  });
});
