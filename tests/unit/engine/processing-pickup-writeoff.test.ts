/**
 * SL-01: a missed processor pickup cuts the scheduled receivable; the cut must
 * be written off against losses when the pickup settles, once per miss, so NAV
 * cannot keep pricing a receivable that will never be collected.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#processing pickup write-off]]
const catalog = await loadCatalogBundle();
const SEED = 'sl01-processing-writeoff';

function withProcessingItem(
  overrides: Record<string, unknown> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    scheduled: [
      ...base.scheduled,
      {
        id: 'PROC-SL01',
        dueDay: base.clock.day,
        dueYearIndex: base.clock.yearIndex,
        kind: 'processing',
        amountCents: 81_000,
        missedPickupCents: 19_000,
        pickupMissCount: 2,
        productId: 'sheep',
        quantity: 2,
        unit: 'head',
        ...overrides,
      },
    ],
  };
}

function night(state: FarmState): FarmState {
  const clock = { ...state.clock, phase: 'night' as const };
  return createMarketSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: SEED },
  ) as FarmState;
}

describe('SL-01 processing pickup write-off', () => {
  test('the shortfall is written off receivables against losses, once', () => {
    const state = withProcessingItem();
    const receivablesBefore = accountBalanceCents(
      state.ledger,
      'receivables',
    );
    const lossesBefore = accountBalanceCents(state.ledger, 'losses');
    const after = night(state);
    const writeOff = after.ledger.postings.find(
      (posting) => posting.onceKey === 'PROCESSING-MISSED-PICKUP:PROC-SL01:2',
    );
    expect(writeOff).toBeDefined();
    const loss = writeOff?.entries.find((entry) => entry.accountId === 'losses');
    const receivable = writeOff?.entries.find(
      (entry) => entry.accountId === 'receivables',
    );
    expect(loss).toMatchObject({ direction: 'debit', amountCents: 19_000 });
    expect(receivable).toMatchObject({
      direction: 'credit',
      amountCents: 19_000,
    });
    // The remaining 81,000c is collected into cash; only the cut is lost.
    expect(accountBalanceCents(after.ledger, 'receivables')).toBe(
      receivablesBefore - 19_000 - 81_000,
    );
    expect(accountBalanceCents(after.ledger, 'losses')).toBe(
      lossesBefore + 19_000,
    );
    expect(after.scheduled.some((item) => item.id === 'PROC-SL01')).toBe(false);
    // Replaying the same Night cannot post the write-off twice.
    const replay = night(after);
    expect(
      replay.ledger.postings.filter((posting) =>
        posting.onceKey?.startsWith('PROCESSING-MISSED-PICKUP:PROC-SL01:'),
      ).length,
    ).toBe(1);
  });

  test('a second miss is not swallowed by the first miss once-key', () => {
    const first = night(withProcessingItem({ pickupMissCount: 2 }));
    expect(
      first.ledger.postings.some(
        (posting) => posting.onceKey === 'PROCESSING-MISSED-PICKUP:PROC-SL01:2',
      ),
    ).toBe(true);
    // The next miss count on the same row posts under its own key instead of
    // being short-circuited by the earlier miss's journal entry.
    const second = night({
      ...withProcessingItem({ pickupMissCount: 3, missedPickupCents: 26_000 }),
      ledger: first.ledger,
    });
    expect(
      second.ledger.postings.some(
        (posting) => posting.onceKey === 'PROCESSING-MISSED-PICKUP:PROC-SL01:3',
      ),
    ).toBe(true);
  });
});
