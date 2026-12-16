/** Futures mark authority: entry and exit price one contract, so no blend gap mints cash. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { markFuturesToMarket } from '../../../src/farmbench/engine/market-system.ts';
import {
  createMarketState,
  futuresMarkPriceCents,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';

// @lat: [[unit-engine#Engine unit tests#enh-futures-mark]]
const SEED = 'enh-futures-mark';

/** Finds one markets tool by name or fails loudly. */
function tool(name: string) {
  const entry = marketsToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

/** Starting state with a fixed spot and clock so quotes are fully deterministic. */
async function marketState(spotCents: number, day: number): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  return {
    ...run.state,
    market: createMarketState({ corn: spotCents }),
    clock: { ...run.state.clock, yearIndex: 0, day },
  };
}

describe('futures mark authority', () => {
  test('a same-day short round trip 60 days from expiry settles flat', async () => {
    const state = await marketState(500, 60);
    const opened = tool('buy_futures').invoke(state, {
      crop: 'corn',
      qty: 100,
      side: 'short',
      deliveryDay: 120,
    });
    expect(opened.code).toBe('OK');
    const position = (opened.state.market?.positions ?? [])[0];
    if (position === undefined) throw new Error('futures position not opened');
    expect(position.expiryDay).toBe(120);

    // The Night mark prices the open contract with the entry quote authority.
    const market = opened.state.market ?? createMarketState();
    expect(futuresMarkPriceCents(market, position, 0, 60)).toBe(
      position.entryPriceCents,
    );
    const marked = markFuturesToMarket(opened.state, opened.state.clock);
    expect(marked.market?.positions?.[0]?.markCents).toBe(
      position.entryPriceCents,
    );

    const closed = tool('close_position').invoke(opened.state, {
      positionId: position.id,
    });
    expect(closed.code).toBe('OK');
    const pnlCents = (closed.data as { pnlCents: number }).pnlCents;
    expect(Math.abs(pnlCents)).toBeLessThanOrEqual(100);
    // The mark is flat, so the only cash movement is the two exchange fees.
    const openFeeCents = (opened.data as { feeCents: number }).feeCents;
    const closeFeeCents = (closed.data as { feeCents: number }).feeCents;
    expect(openFeeCents).toBeGreaterThan(0);
    expect(closeFeeCents).toBeGreaterThan(0);
    expect(closed.state.finance.cashCents).toBe(
      state.finance.cashCents - openFeeCents - closeFeeCents,
    );
  });

  test('same-instant round trips are flat at every days-to-expiry', async () => {
    for (const day of [1, 30, 90, 200, 330, 365]) {
      const state = await marketState(500, day);
      for (const deliveryDay of [1, 30, 60, 90, 120, 180, 270, 365]) {
        for (const side of ['short', 'long'] as const) {
          const opened = tool('buy_futures').invoke(state, {
            crop: 'corn',
            qty: 100,
            side,
            deliveryDay,
          });
          expect(opened.code).toBe('OK');
          const position = (opened.state.market?.positions ?? [])[0];
          if (position === undefined) throw new Error('futures not opened');
          expect(position.expiryYearIndex).toBe(
            deliveryDay < day
              ? state.clock.yearIndex + 1
              : state.clock.yearIndex,
          );
          const closed = tool('close_position').invoke(opened.state, {
            positionId: position.id,
          });
          expect(closed.code).toBe('OK');
          expect(Math.abs((closed.data as { pnlCents: number }).pnlCents)).toBe(
            0,
          );
          const openFeeCents = (opened.data as { feeCents: number }).feeCents;
          const closeFeeCents = (closed.data as { feeCents: number }).feeCents;
          expect(closed.state.finance.cashCents).toBe(
            state.finance.cashCents - openFeeCents - closeFeeCents,
          );
        }
      }
    }
  });

  test('holding a short 60 days realizes carry while the long mirrors the loss', async () => {
    const state = await marketState(500, 60);
    const shortOpen = tool('buy_futures').invoke(state, {
      crop: 'corn',
      qty: 100,
      side: 'short',
      deliveryDay: 120,
    });
    expect(shortOpen.code).toBe('OK');
    const longOpen = tool('buy_futures').invoke(shortOpen.state, {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 120,
    });
    expect(longOpen.code).toBe('OK');
    const positions = longOpen.state.market?.positions ?? [];
    const shortPosition = positions.find(
      (position) => position.side === 'short',
    );
    const longPosition = positions.find((position) => position.side === 'long');
    if (shortPosition === undefined || longPosition === undefined) {
      throw new Error('futures positions not opened');
    }
    const spot = marketPrice(
      longOpen.state.market ?? createMarketState(),
      'corn',
    );
    expect(shortPosition.entryPriceCents).toBeGreaterThan(spot);

    const atExpiry: FarmState = {
      ...longOpen.state,
      clock: { ...longOpen.state.clock, day: 120 },
    };
    const shortClosed = tool('close_position').invoke(atExpiry, {
      positionId: shortPosition.id,
    });
    expect(shortClosed.code).toBe('OK');
    const longClosed = tool('close_position').invoke(shortClosed.state, {
      positionId: longPosition.id,
    });
    expect(longClosed.code).toBe('OK');

    const shortPnl = (shortClosed.data as { pnlCents: number }).pnlCents;
    const longPnl = (longClosed.data as { pnlCents: number }).pnlCents;
    expect(shortPnl).toBe(
      Math.round(
        (shortPosition.entryPriceCents - spot) * shortPosition.quantityBu,
      ),
    );
    expect(shortPnl).toBeGreaterThan(0);
    expect(longPnl).toBe(-shortPnl);
  });
});
