/** Futures curve read: the displayed curve prices the same contract year the buy tool trades. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { quotesToolEntries } from '../../../src/farmbench/tools/registry/quotes.ts';

// @lat: [[unit-engine#Engine unit tests#enh-futures-curve]]
const SEED = 'enh-futures-curve';

/** Finds one ordered tool entry by name. */
function tool(entries: typeof marketsToolEntries, name: string) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

describe('futures curve year authority', () => {
  test('curve quotes match the buy quote across the year boundary', async () => {
    const run = await createRun({ seed: SEED });
    const deliveryDays = [1, 30, 60, 90, 120, 180, 270, 365];
    for (const day of [1, 100, 200, 330]) {
      const state = {
        ...run.state,
        market: createMarketState({ corn: 500 }),
        clock: { ...run.state.clock, yearIndex: 0, day },
      };
      const curve = tool(quotesToolEntries, 'get_futures_curve').invoke(state, {
        crop: 'corn',
        deliveryDays,
      });
      expect(curve.code).toBe('OK');
      const rows = (
        curve.data as { quotes: { deliveryDay: number; quoteCents: number }[] }
      ).quotes;
      expect(rows).toHaveLength(deliveryDays.length);
      for (const row of rows) {
        const opened = tool(marketsToolEntries, 'buy_futures').invoke(state, {
          crop: 'corn',
          qty: 100,
          side: 'short',
          deliveryDay: row.deliveryDay,
        });
        expect(opened.code).toBe('OK');
        const entryPriceCents = (opened.data as { entryPriceCents: number })
          .entryPriceCents;
        expect(row.quoteCents).toBe(entryPriceCents);
      }
    }
  });
});
