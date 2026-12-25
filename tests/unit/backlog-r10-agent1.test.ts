/** Round-10 futures/option position projection: stamps, convergence, cure and worst case. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import { markFuturesToMarket } from '../../src/farmbench/engine/market-system.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { marketsToolEntries } from '../../src/farmbench/tools/registry/markets.ts';

// @lat: [[unit#Unit test suite#backlog-r10-agent1]]
function marketsTool(name: string) {
  const entry = marketsToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

async function openLongFutures(): Promise<FarmState> {
  const { state } = await createRun({ seed: 'r10-agent1' });
  const opened = marketsTool('buy_futures').invoke(state, {
    crop: 'corn',
    qty: 100,
    side: 'long',
    deliveryDay: 120,
  });
  expect(opened.code).toBe('OK');
  return opened.state;
}

describe('round-10 futures position honesty', () => {
  test('publishes the mark stamp, days to delivery, carry and worst-case floor exit', async () => {
    const marked = markFuturesToMarket(
      await openLongFutures(),
      (await openLongFutures()).clock,
    );
    const position = buildSalesObservationSlices(marked, false)
      ?.marketPositions?.futures?.[0];
    expect(position).toBeDefined();
    expect(position?.lastMarkYearIndex).toBe(marked.clock.yearIndex);
    expect(position?.lastMarkDay).toBe(marked.clock.day);
    expect(position?.daysToExpiry).toBe(
      (position?.expiryYearIndex ?? 0) * 365 +
        (position?.expiryDay ?? 0) -
        (marked.clock.yearIndex * 365 + marked.clock.day),
    );
    expect(position?.nightlyCarryCents).toBeGreaterThan(0);
    expect(position?.liquidationPriceCents).toBeLessThan(position?.markCents ?? 0);
    expect(position?.worstCaseLossCents).toBe(
      ((position?.entryPriceCents ?? 0) -
        (position?.liquidationPriceCents ?? 0)) *
        (position?.quantityBu ?? 0),
    );
  });

  test('publishes the cure countdown when a margin call is open', async () => {
    const opened = await openLongFutures();
    const day = opened.clock.day;
    const crashed = {
      ...opened,
      market: {
        ...(opened.market ?? { pricesCents: {} }),
        pricesCents: {
          ...(opened.market?.pricesCents ?? {}),
          corn: 300,
        },
        positions: (opened.market?.positions ?? []).map((position) => ({
          ...position,
          marginCallDeadlineDay: day + 3,
          marginCallYearIndex: opened.clock.yearIndex,
        })),
      },
    } as unknown as FarmState;
    const position = buildSalesObservationSlices(crashed, false)
      ?.marketPositions?.futures?.[0];
    expect(position?.marginCallRisk).toBe(true);
    expect(position?.marginCallDaysLeft).toBe(3);
    expect(position?.liquidationPriceCents).toBe(position?.markCents);
    expect(position?.worstCaseLossCents).toBeGreaterThan(0);
  });

  test('publishes option break-even, max loss, days to expiry and underlying price', async () => {
    const { state } = await createRun({ seed: 'r10-agent1' });
    const withOption = {
      ...state,
      options: {
        positions: [
          {
            id: 'OPT-R10-1',
            underlyingCropId: 'corn',
            kind: 'call' as const,
            side: 'long' as const,
            quantity: 10,
            unit: 'bu',
            strikeCentsPerUnit: 500,
            premiumCentsPerUnit: 20,
            openedYearIndex: state.clock.yearIndex,
            openedDay: state.clock.day,
            expiresYearIndex: state.clock.yearIndex,
            expiresDay: state.clock.day + 89,
            status: 'open' as const,
          },
        ],
      },
    } as unknown as FarmState;
    const option = buildSalesObservationSlices(withOption, false)
      ?.marketPositions?.options?.[0];
    expect(option).toBeDefined();
    expect(option?.breakEvenCentsPerUnit).toBe(520);
    expect(option?.maxLossCents).toBe(200);
    expect(option?.daysToExpiry).toBe(89);
    expect(option?.underlyingPriceCents).toBeGreaterThan(0);
  });
});
