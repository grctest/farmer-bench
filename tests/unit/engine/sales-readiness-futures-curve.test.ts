/** Regression coverage for the futures-curve sales-readiness findings F-01..F-06. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createMarketState,
  exchangeFeeCents,
  futuresQuoteCents,
} from '../../../src/farmbench/engine/markets.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'sales-readiness-futures-curve';

async function setup() {
  const run = await createRun({ seed: SEED });
  return { session: createSession(run) };
}

describe('F-01 get_futures_curve schema', () => {
  test('accepts crop aliases and custom deliveryDays through the dispatcher', async () => {
    const { session } = await setup();
    const curve = await invokeTool(session, 'get_futures_curve', {
      cropId: 'corn',
      deliveryDays: [30, 90, 180],
    });
    expect(curve.code).toBe('OK');
    const quotes = (curve.data as { quotes: { deliveryDay: number }[] }).quotes;
    expect(quotes.map((row) => row.deliveryDay)).toEqual([30, 90, 180]);
  });

  test('still rejects an unknown argument', async () => {
    const { session } = await setup();
    const curve = await invokeTool(session, 'get_futures_curve', {
      crop_id: 'corn',
      foo: 1,
    });
    expect(curve.code).toBe('VALIDATION_ERROR');
  });
});

describe('F-06 get_futures_curve provenance', () => {
  test('reports deliveryYearIndex, daysToExpiry and carry per row', async () => {
    const { session } = await setup();
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          yearIndex: 0,
          day: 300,
          phase: 'morning',
          ticks: 299 * 4,
        },
      },
    };
    const curve = await invokeTool(session, 'get_futures_curve', {
      crop: 'corn',
      deliveryDays: [30],
    });
    expect(curve.code).toBe('OK');
    const row = (
      curve.data as {
        quotes: {
          deliveryDay: number;
          deliveryYearIndex: number;
          daysToExpiry: number;
          quoteCents: number;
          carryCentsPerBu: number;
        }[];
      }
    ).quotes[0];
    expect(row?.deliveryYearIndex).toBe(1);
    expect(row?.daysToExpiry).toBe(95);
    expect(row?.carryCentsPerBu).toBeGreaterThan(0);
    const buy = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 10,
      side: 'short',
      deliveryDay: 30,
    });
    expect(buy.code).toBe('OK');
    expect((buy.data as { entryPriceCents: number }).entryPriceCents).toBe(
      row?.quoteCents,
    );
  });
});

describe('F-05 buy_futures price echo', () => {
  test('echoes caller price aliases and still uses the engine quote', async () => {
    const { session } = await setup();
    const buy = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 5_000,
      side: 'short',
      deliveryDay: 90,
      priceCentsPerBu: 1,
      entryPriceCents: 1,
    });
    expect(buy.code).toBe('OK');
    const data = buy.data as {
      entryPriceCents: number;
      ignoredArgs?: string[];
    };
    expect(data.entryPriceCents).toBe(
      futuresQuoteCents(
        session.run.state.market ?? createMarketState(),
        'corn',
        90,
        session.run.state.clock.day,
        session.run.state.clock.yearIndex,
        0,
      ),
    );
    expect(data.ignoredArgs).toEqual(['priceCentsPerBu', 'entryPriceCents']);
  });
});

describe('F-03 expiry-aware futures fee', () => {
  test('a deferred contract pays the deferred band, a near one the near band', async () => {
    const { session } = await setup();
    const near = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 5_000,
      side: 'short',
      deliveryDay: 30,
    });
    const deferred = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 5_000,
      side: 'short',
      deliveryDay: 180,
    });
    expect(near.code).toBe('OK');
    expect(deferred.code).toBe('OK');
    const nearFee = (near.data as { feeCents: number }).feeCents;
    const deferredFee = (deferred.data as { feeCents: number }).feeCents;
    expect(deferredFee).toBeGreaterThan(nearFee);
    expect(deferredFee).toBe(
      exchangeFeeCents(
        (deferred.data as { notionalCents: number }).notionalCents,
        179,
      ),
    );
    assertLedgerBalanced(session.run.state.ledger);
  });
});

describe('F-04 roll transparency and direction', () => {
  test('a forward roll flags the spread as unrealized', async () => {
    const { session } = await setup();
    const opened = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 1_000,
      side: 'short',
      deliveryDay: 90,
    });
    const positionId = (opened.data as { id: string }).id;
    const rolled = await invokeTool(session, 'roll_futures', {
      positionId,
      deliveryDay: 180,
    });
    expect(rolled.code).toBe('OK');
    const data = rolled.data as {
      spreadCents: number;
      spreadSettled: boolean;
      unrealizedSpreadCents: number;
      pnlCents: number;
    };
    expect(data.spreadSettled).toBe(false);
    expect(data.unrealizedSpreadCents).toBe(data.spreadCents);
    expect(Math.abs(data.pnlCents)).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a backward roll is rejected', async () => {
    const { session } = await setup();
    const opened = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 1_000,
      side: 'short',
      deliveryDay: 120,
    });
    const positionId = (opened.data as { id: string }).id;
    for (const deliveryDay of [120, 90]) {
      const rolled = await invokeTool(session, 'roll_futures', {
        positionId,
        deliveryDay,
      });
      expect(rolled.code).toBe('VALIDATION_ERROR');
    }
  });
});

describe('F-02 observation discoverability', () => {
  test('publishes the curve, the book and the hedge lever', async () => {
    const { session } = await setup();
    const before = await invokeTool(session, 'get_observation', {});
    const beforeSales = (before.data as Record<string, unknown>)['sales'] as
      | Record<string, unknown>
      | undefined;
    expect(beforeSales?.['futuresCurve']).toBeDefined();
    const beforeOpps = ((before.data as Record<string, unknown>)[
      'opportunities'
    ] ?? []) as { id?: string }[];
    expect(beforeOpps.some((item) => item.id === 'hedge_futures')).toBe(true);

    const opened = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 1_000,
      side: 'short',
      deliveryDay: 90,
    });
    expect(opened.code).toBe('OK');
    const after = await invokeTool(session, 'get_observation', {});
    const afterSales = (after.data as Record<string, unknown>)['sales'] as
      | Record<string, unknown>
      | undefined;
    const marketPositions = afterSales?.['marketPositions'] as
      | { futures?: Record<string, unknown>[] }
      | undefined;
    expect(marketPositions?.futures?.[0]).toMatchObject({
      expiryDay: 90,
      expiryYearIndex: 0,
      enablingTool: 'close_position',
      rollEnablingTool: 'roll_futures',
    });
  });
});
