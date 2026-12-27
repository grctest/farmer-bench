import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { stateProbeAudit } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

describe('stateProbeAudit', () => {
  test('a healthy starting state passes every probe', () => {
    const rows = stateProbeAudit(base);
    expect(rows.map((row) => row.family)).toEqual([
      'unbalanced',
      'post-close',
      'uniqueness',
    ]);
    expect(rows.every((row) => row.ok)).toBe(true);
  });

  test('a ledger posting whose debits and credits differ fails the probe', () => {
    const posting = {
      id: 'POST-UNBALANCED',
      day: base.clock.day,
      phase: base.clock.phase,
      tick: base.clock.ticks,
      memo: 'unbalanced probe',
      entries: [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'revenue', direction: 'credit', amountCents: 90 },
      ],
    } as FarmState['ledger']['postings'][number];
    const state = {
      ...base,
      ledger: { ...base.ledger, postings: [...base.ledger.postings, posting] },
    };
    const row = stateProbeAudit(state).find(
      (entry) => entry.family === 'unbalanced',
    );
    expect(row?.ok).toBe(false);
    expect(row?.detail).toContain('unbalanced');
  });

  test('a closed ledger with a later posting fails the post-close probe', () => {
    const posting = {
      id: 'POST-LATE',
      day: base.clock.day,
      phase: base.clock.phase,
      tick: base.clock.ticks + 1,
      memo: 'after the close',
      entries: [],
    } as FarmState['ledger']['postings'][number];
    const state = {
      ...base,
      ledger: {
        ...base.ledger,
        closed: true,
        closedAtTick: base.clock.ticks,
        postings: [...base.ledger.postings, posting],
      },
    };
    const row = stateProbeAudit(state).find(
      (entry) => entry.family === 'post-close',
    );
    expect(row?.ok).toBe(false);
    expect(row?.detail).toContain('closed watermark');
  });
});
