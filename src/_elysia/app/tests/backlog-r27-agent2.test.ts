/** Round-27 engine projections: night-close settlement rows pass through the mapper. */
import { describe, expect, test } from 'bun:test';
import { nightCloseView } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r27-agent2]]
describe('nightCloseView settlement rows', () => {
  test('keeps recognised categories and drops unknown ones', () => {
    const view = nightCloseView({
      day: 12,
      settlementRows: [
        {
          postingId: 'P-1',
          category: 'insurance',
          memo: 'Crop insurance premium',
          paidCents: 15_000,
          onceKey: 'settlement:insurance:0',
        },
        {
          postingId: 'P-2',
          category: 'bogus',
          memo: 'Nope',
          paidCents: 1,
        },
      ],
    });
    expect(view?.settlementRows?.length).toBe(1);
    expect(view?.settlementRows?.[0]?.postingId).toBe('P-1');
    expect(view?.settlementRows?.[0]?.category).toBe('insurance');
  });
});

test('night close orderChanges pass through with recognised kinds only', () => {
  const view = nightCloseView({
    day: 12,
    orderChanges: [
      { orderId: 'WO-1', kind: 'auto-resumed' },
      { orderId: 'WO-2', kind: 'priority-bump', detail: '1 bump(s) applied' },
      { orderId: 'WO-3', kind: 'bogus-kind' },
    ],
  });
  expect(view?.orderChanges?.length).toBe(2);
  expect(view?.orderChanges?.[1]?.detail).toBe('1 bump(s) applied');
});
