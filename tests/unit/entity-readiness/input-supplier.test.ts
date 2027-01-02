/** Input-supplier entity readiness: standing credit, terms, quote view and negotiation settlement. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  cancelInputOrder,
  deliverDueInputOrders,
  supplierRequiresCashOnDelivery,
} from '../../../src/farmbench/engine/input-market.ts';
import {
  getInputSupplierReputationScore,
  recordInputSupplierStanding,
} from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

type ToolResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

const dataOf = (result: ToolResult): Record<string, unknown> =>
  result.data as Record<string, unknown>;

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  catalog: unknown,
  seed = 'input-supplier-test',
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed }) as ToolResult;
}

function funded(state: FarmState): FarmState {
  return {
    ...state,
    finance: { ...state.finance, cashCents: 10_000_000 },
  };
}

function morningClock(dueYearIndex: number, dueDay: number) {
  return clockAtTick(
    (dueYearIndex * 365 + dueDay - 1) * 4 + PHASES.indexOf('morning'),
  );
}

function withStanding(
  state: FarmState,
  supplierId: string,
  score: number,
): FarmState {
  return {
    ...state,
    reputation: {
      ...(state.reputation ?? { counterparties: {} }),
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [`input_supplier:${supplierId}`]: {
          score,
          defaults: 0,
          violations: 0,
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
          lastReason: 'test fixture',
        },
      },
    },
  };
}

describe('NEW-01 supplier standing is earned at delivery, not placement', () => {
  test('place-then-cancel leaves the supplier score unchanged', async () => {
    const run = await createRun({ seed: 'ins-new01-cancel' });
    const ordered = invoke(
      'order_input',
      funded(run.state),
      { product: 'fertilizer-n', quantity: 2500 },
      run.catalog,
    );
    expect(ordered.code).toBe('OK');
    const orderData = dataOf(ordered);
    expect(orderData['costCents'] as number).toBeGreaterThanOrEqual(100_000);
    expect(orderData['supplierStandingDelta']).toBe(0);
    expect(
      getInputSupplierReputationScore(ordered.state, 'coop_standard'),
    ).toBe(50);
    const cancelled = invoke(
      'cancel_input_order',
      ordered.state,
      { orderId: orderData['id'] },
      run.catalog,
    );
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['supplierStandingDelta']).toBe(0);
    expect(
      getInputSupplierReputationScore(cancelled.state, 'coop_standard'),
    ).toBe(50);
  });

  test('delivering a large order credits standing exactly once', async () => {
    const run = await createRun({ seed: 'ins-new01-deliver' });
    const ordered = invoke(
      'order_input',
      funded(run.state),
      { product: 'fertilizer-n', quantity: 2500 },
      run.catalog,
    );
    expect(ordered.code).toBe('OK');
    const scheduled = ordered.state.scheduled.find(
      (item) => item.kind === 'input_delivery',
    );
    if (scheduled === undefined) throw new Error('missing scheduled order');
    const morning: FarmState = {
      ...ordered.state,
      clock: morningClock(scheduled.dueYearIndex ?? 0, scheduled.dueDay ?? 1),
    };
    const delivered = deliverDueInputOrders(morning);
    expect(getInputSupplierReputationScore(delivered, 'coop_standard')).toBe(
      51,
    );
    // Re-running the morning delivery pass cannot credit the order twice.
    const redelivered = deliverDueInputOrders(delivered);
    expect(getInputSupplierReputationScore(redelivered, 'coop_standard')).toBe(
      51,
    );
  });

  test('a one-cent seed order settles with no standing change', async () => {
    const run = await createRun({ seed: 'ins-ssh02-cent' });
    const ordered = invoke(
      'order_input',
      funded(run.state),
      { product: 'seed-corn', quantity: 1 },
      run.catalog,
    );
    expect(ordered.code).toBe('OK');
    expect(dataOf(ordered)['supplierStandingDelta']).toBe(0);
    const scheduled = ordered.state.scheduled.find(
      (item) => item.kind === 'input_delivery',
    );
    if (scheduled === undefined) throw new Error('missing scheduled order');
    const delivered = deliverDueInputOrders({
      ...ordered.state,
      clock: morningClock(scheduled.dueYearIndex ?? 0, scheduled.dueDay ?? 1),
    });
    expect(getInputSupplierReputationScore(delivered, 'coop_standard')).toBe(
      50,
    );
  });
});

describe('INS-02 supplier keys stay independent', () => {
  test('a fresh supplier reads neutral even after another supplier was credited', async () => {
    const run = await createRun({ seed: 'ins-ins02-fresh' });
    const credited = recordInputSupplierStanding(
      run.state,
      10,
      'test order',
      'coop_standard',
    );
    expect(getInputSupplierReputationScore(credited, 'coop_standard')).toBe(60);
    expect(getInputSupplierReputationScore(credited, 'feed_mill')).toBe(50);
    expect(getInputSupplierReputationScore(credited)).toBe(50);
  });
});

describe('INS-01 the quote publishes the supplier standing view', () => {
  test('get_input_market names score, band and the next enabling tool', async () => {
    const run = await createRun({ seed: 'ins-ins01-quote' });
    const market = invoke('get_input_market', run.state, {}, run.catalog);
    expect(market.code).toBe('OK');
    const data = dataOf(market);
    const quotes = data['products'] as Record<string, unknown>[];
    const quote = quotes.find(
      (candidate) => candidate['productId'] === 'fertilizer-n',
    );
    if (quote === undefined) throw new Error('missing fertilizer quote');
    expect(quote['supplierStandingScore']).toBe(50);
    expect(quote['supplierStandingBand']).toBe('neutral');
    expect(quote['supplierStandingKey']).toBe('input_supplier:coop_standard');
    expect(quote['nextEnablingTool']).toBe('order_input');
    const standing = data['supplierStanding'] as Record<string, unknown>[];
    const coop = standing.find(
      (candidate) => candidate['supplierId'] === 'coop_standard',
    );
    if (coop === undefined) throw new Error('missing coop standing row');
    expect(coop['score']).toBe(50);
    expect(coop['band']).toBe('neutral');
    expect(coop['nextEnablingTool']).toBe('order_input');
  });

  test('the quote standing view follows a recorded standing change', async () => {
    const run = await createRun({ seed: 'ins-ins01-follow' });
    const upgraded = withStanding(run.state, 'coop_standard', 75);
    const market = invoke('get_input_market', upgraded, {}, run.catalog);
    const quotes = dataOf(market)['products'] as Record<string, unknown>[];
    const quote = quotes.find(
      (candidate) => candidate['productId'] === 'fertilizer-n',
    );
    expect(quote?.['supplierStandingScore']).toBe(75);
    expect(quote?.['supplierStandingBand']).toBe('good');
    expect(quote?.['supplierStandingPriceMultiplier']).toBe(0.975);
  });
});

describe('INS-03 standing moves the supplier credit term', () => {
  test('a low-standing supplier requires COD one rating band earlier', () => {
    expect(supplierRequiresCashOnDelivery('B', 'C', 50)).toBe(false);
    expect(supplierRequiresCashOnDelivery('B', 'C', 20)).toBe(true);
    expect(supplierRequiresCashOnDelivery('C', 'C', 50)).toBe(true);
  });

  test('a low-standing feed supplier refuses a B-rated credit order', async () => {
    const run = await createRun({ seed: 'ins-ins03-cod' });
    const low = withStanding(
      {
        ...funded(run.state),
        finance: { ...run.state.finance, cashCents: 100 },
      },
      'feed_mill',
      20,
    );
    const order = invoke(
      'order_input',
      low,
      { product: 'tmr-ration', quantity: 1000 },
      run.catalog,
    );
    expect(order.code).toBe('COD_REQUIRED');
    expect(dataOf(order)['codRequired']).toBe(true);
  });
});

describe('INS-04 low-standing STOCK_OUT names the standing driver', () => {
  test('a zero-standing supplier returns the standing band and enabling tool', async () => {
    const run = await createRun({ seed: 'ins-ins04-stockout' });
    const zero = withStanding(funded(run.state), 'coop_standard', 0);
    const attempted = invoke(
      'order_input',
      zero,
      { product: 'fertilizer-n', quantity: 1 },
      run.catalog,
    );
    expect(attempted.code).toBe('STOCK_OUT');
    const data = dataOf(attempted);
    expect(data['reason']).toBe('low_supplier_standing');
    expect(data['supplierStandingScore']).toBe(0);
    expect(data['supplierStandingBand']).toBe('blacklisted');
    expect(data['enablingTool']).toBe('get_input_market');
  });
});

describe('NEG-01 an accepted supplier negotiation settles into an input order', () => {
  test('settlement places the order at the agreed price and records the receipt', async () => {
    const run = await createRun({ seed: 'ins-neg01-settle' });
    const opened = invoke(
      'open_negotiation',
      funded(run.state),
      {
        profileId: 'neg-supplier-standard',
        subjectKind: 'input',
        subjectId: 'fertilizer-n',
      },
      run.catalog,
    );
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new Error('missing session');
    const fair = session.fairPriceCents ?? 0;
    expect(fair).toBeGreaterThan(0);
    const agreedPrice = Math.ceil(fair * 1.2);
    const accepted = invoke(
      'make_negotiation_offer',
      opened.state,
      {
        sessionId: session.id,
        priceCents: agreedPrice,
        quantity: 100,
        unit: 'lb',
      },
      run.catalog,
    );
    expect(accepted.code).toBe('ACCEPTED');
    const settled = invoke(
      'settle_negotiated_input',
      accepted.state,
      { sessionId: session.id },
      run.catalog,
    );
    expect(settled.code).toBe('OK');
    const data = dataOf(settled);
    expect(data['negotiatedPriceCents']).toBe(agreedPrice);
    expect(data['costCents']).toBe(agreedPrice * 100);
    expect(data['quantity']).toBe(100);
    expect(
      settled.state.negotiation?.sessions?.find((c) => c.id === session.id)
        ?.note,
    ).toBe('settled');
    expect(
      settled.state.scheduled.some((item) => item.kind === 'input_delivery'),
    ).toBe(true);
    const again = invoke(
      'settle_negotiated_input',
      settled.state,
      { sessionId: session.id },
      run.catalog,
    );
    expect(again.code).toBe('ALREADY_SETTLED');
  });

  test('an out-of-band agreed price is refused before any order posts', async () => {
    const run = await createRun({ seed: 'ins-neg01-band' });
    const opened = invoke(
      'open_negotiation',
      funded(run.state),
      {
        profileId: 'neg-supplier-standard',
        subjectKind: 'input',
        subjectId: 'fertilizer-n',
      },
      run.catalog,
    );
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new Error('missing session');
    const fair = session.fairPriceCents ?? 0;
    const accepted = invoke(
      'make_negotiation_offer',
      opened.state,
      {
        sessionId: session.id,
        priceCents: Math.ceil(fair * 3),
        quantity: 100,
        unit: 'lb',
      },
      run.catalog,
    );
    expect(accepted.code).toBe('ACCEPTED');
    const before = accepted.state.scheduled.length;
    const settled = invoke(
      'settle_negotiated_input',
      accepted.state,
      { sessionId: session.id },
      run.catalog,
    );
    expect(settled.code).toBe('PRICE_OUT_OF_BAND');
    expect(settled.state.scheduled.length).toBe(before);
  });

  test('a buyer session cannot settle as an input order', async () => {
    const run = await createRun({ seed: 'ins-neg01-kind' });
    const opened = invoke(
      'open_negotiation',
      funded(run.state),
      {
        profileId: 'neg-buyer-standard',
        subjectKind: 'input',
        subjectId: 'fertilizer-n',
      },
      run.catalog,
    );
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new Error('missing session');
    const refused = invoke(
      'settle_negotiated_input',
      opened.state,
      { sessionId: session.id },
      run.catalog,
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
  });
});

// Keep the direct helper import used so cancellation tests can cover the engine path.
describe('cancelInputOrder refuses an unknown order', () => {
  test('unknown order id is non-destructive', async () => {
    const run = await createRun({ seed: 'ins-cancel-unknown' });
    const result = cancelInputOrder(run.state, 'PO-NOPE');
    expect(result.code).toBe('UNKNOWN_ORDER');
    expect(result.state).toBe(run.state);
  });
});
