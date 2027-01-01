/** Roll futures: the reported spread is the difference of the two engine quotes. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createMarketState,
  futuresMarkPriceCents,
  futuresQuoteCents,
} from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { advancedSystemsToolEntries } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-futures-roll]]
const SEED = 'enh-futures-roll';

/** Finds one ordered tool entry by name. */
function tool(entries: readonly OrderedToolDefinition[], name: string) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

/** State on a fixed day with one open short futures position. */
async function shortPosition(day: number, deliveryDay: number) {
  const run = await createRun({ seed: SEED });
  const state: FarmState = {
    ...run.state,
    market: createMarketState({ corn: 500 }),
    clock: { ...run.state.clock, yearIndex: 0, day },
  };
  const opened = tool(marketsToolEntries, 'buy_futures').invoke(state, {
    crop: 'corn',
    qty: 100,
    side: 'short',
    deliveryDay,
  });
  expect(opened.code).toBe('OK');
  const position = (opened.state.market?.positions ?? [])[0];
  if (position === undefined) throw new Error('futures not opened');
  return { market: opened.state.market ?? createMarketState(), position };
}

describe('futures roll marks', () => {
  test('rolling a short reports the two-quote spread and opens at the roll quote', async () => {
    const { market, position } = await shortPosition(30, 120);
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...run.state,
      market: { ...market, positions: [position] },
      clock: { ...run.state.clock, yearIndex: 0, day: 30 },
    };
    const rolled = tool(advancedSystemsToolEntries, 'roll_futures').invoke(
      state,
      { positionId: position.id, deliveryDay: 180 },
    );
    expect(rolled.code).toBe('OK');
    const data = rolled.data as {
      exitPriceCents: number;
      entryPriceCents: number;
      spreadCents: number;
      spreadSettled: boolean;
      unrealizedSpreadCents: number;
      feeCents: number;
      newPositionId: string;
    };
    const expectedExit = futuresMarkPriceCents(market, position, 0, 30);
    const expectedEntry = futuresQuoteCents(market, 'corn', 180, 30, 0, 0);
    expect(data.exitPriceCents).toBe(expectedExit);
    expect(data.entryPriceCents).toBe(expectedEntry);
    const direction = position.side === 'long' ? 1 : -1;
    expect(data.spreadCents).toBe(
      (expectedEntry - expectedExit) * position.quantityBu * direction,
    );
    expect(data.spreadSettled).toBe(false);
    expect(data.unrealizedSpreadCents).toBe(data.spreadCents);
    expect(data.feeCents).toBeGreaterThan(0);
    const newPosition = (rolled.state.market?.positions ?? []).find(
      (candidate) => candidate.id === data.newPositionId,
    );
    if (newPosition === undefined) throw new Error('rolled position missing');
    expect(newPosition.entryPriceCents).toBe(expectedEntry);
    expect(newPosition.markCents).toBeUndefined();
    expect(newPosition.unrealizedCents).toBeUndefined();
    assertLedgerBalanced(rolled.state.ledger);
  });

  test('rolling to the same or an earlier delivery day is rejected', async () => {
    const { market, position } = await shortPosition(30, 120);
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...run.state,
      market: { ...market, positions: [position] },
      clock: { ...run.state.clock, yearIndex: 0, day: 30 },
    };
    for (const deliveryDay of [120, 90]) {
      const rolled = tool(advancedSystemsToolEntries, 'roll_futures').invoke(
        state,
        { positionId: position.id, deliveryDay },
      );
      expect(rolled.code).toBe('VALIDATION_ERROR');
      expect(rolled.state.market?.positions).toHaveLength(1);
      assertLedgerBalanced(rolled.state.ledger);
    }
  });
});
