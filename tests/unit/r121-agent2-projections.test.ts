/** Round-121 agent-2 sweep: disaster aid pool capacity and used cents. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { disasterRecoveryView } from '../../src/farmbench/engine/disaster-recovery-view.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('disaster aid pool capacity', () => {
  test('publishes capacity and used cents from the published pool', () => {
    const base = buildStartingState(catalog);
    const view = disasterRecoveryView(base);
    const feed = view.aid.find((entry) => entry.kind === 'feed');
    expect(feed?.poolCapacityCents).toBe(3_000_000);
    expect(feed?.poolUsedCents).toBe(
      3_000_000 - (feed?.poolRemainingCents ?? 0),
    );
  });

  test('derives used cents from a drawn-down pool', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      programsState: {
        ...(base.programsState ?? {}),
        funds: {
          ...(base.programsState?.funds ?? {}),
          feed_disaster: 2_000_000,
        },
      },
    };
    const view = disasterRecoveryView(state as never);
    const feed = view.aid.find((entry) => entry.kind === 'feed');
    expect(feed?.poolRemainingCents).toBe(2_000_000);
    expect(feed?.poolCapacityCents).toBe(3_000_000);
    expect(feed?.poolUsedCents).toBe(1_000_000);
  });
});
