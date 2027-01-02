/** Prepaid subscription feeds: unexpired-term NAV residual and exact coverage readout. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

interface Result {
  readonly code: string;
  readonly state: FarmState;
  readonly data: unknown;
}

function base(): FarmState {
  const state = buildStartingState(catalog);
  // Fund through the ledger: `payCash` recomputes cash from the cash account,
  // so a bare `finance.cashCents` override would not survive a purchase.
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 1_000_000 },
    { accountId: 'owner_equity', direction: 'credit', amountCents: 1_000_000 },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): Result {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, {
    seed: 'prepaid-subscription-feeds',
  }) as Result;
}

function subscriptionRecord(state: FarmState, id: string) {
  return (state.extendedSystems?.infoNetwork?.subscriptionRecords ?? []).find(
    (record) => record.subscriptionId === id,
  );
}

function atDay(state: FarmState, yearIndex: number, day: number): FarmState {
  return {
    ...state,
    clock: clockAtTick((yearIndex * 365 + day - 1) * 4),
  };
}

interface SubscribePayload {
  readonly prepaidResidualCents?: number;
  readonly coveredSourceIds?: readonly string[];
  readonly uncoveredSourceIds?: readonly string[];
  readonly coverageNote?: string;
  readonly subscription?: { readonly coveredSourceIds?: readonly string[] };
}

interface ListingPayload {
  readonly prepaidResidualCents?: number;
  readonly coveredSourceIds?: readonly string[];
  readonly uncoveredSourceIds?: readonly string[];
  readonly catalogue?: readonly {
    readonly id: string;
    readonly coveredSourceIds?: readonly string[];
    readonly uncoveredSourceIds?: readonly string[];
  }[];
}

interface AdvicePayload {
  readonly costCents?: number;
  readonly subscriptionWaiver?: boolean;
  readonly observationFidelity?: number;
}

// @lat: [[information-programs#Information, programs, and insurance#Sensors and subscriptions]]
describe('prepaid subscription feeds: unexpired term asset (F-01)', () => {
  test('buying a feed on day 1 leaves 364 days of prepaid value on the balance sheet', () => {
    const state = base();
    const before = computeNav(state);
    const bought = invoke('subscribe', state, {
      subscriptionId: 'market_news',
    });
    expect(bought.code).toBe('OK');
    const data = bought.data as SubscribePayload;
    // 60,000c over a 365-day inclusive term; the purchase day consumes day 1.
    expect(data.prepaidResidualCents).toBe(59_836);
    const after = computeNav(bought.state);
    expect(after.prepaidExpenses - before.prepaidExpenses).toBe(59_836);
    // NAV falls by only the day-1 amortisation (164c), not the full 60,000c.
    expect(before.total - after.total).toBe(164);
    assertStateInvariants(bought.state);
  });

  test('at expiry the prepaid residual is zero and the feed no longer benefits advice', () => {
    const state = base();
    const before = computeNav(state);
    const bought = invoke('subscribe', state, {
      subscriptionId: 'market_news',
    });
    expect(bought.code).toBe('OK');
    const record = subscriptionRecord(bought.state, 'market_news');
    expect(record).toBeDefined();
    if (record === undefined) return;
    const expiryDay = atDay(
      bought.state,
      record.expiresYearIndex,
      record.expiresDay,
    );
    const listing = invoke('get_subscriptions', expiryDay, {});
    const data = listing.data as ListingPayload;
    expect(data.prepaidResidualCents).toBe(0);
    expect(computeNav(expiryDay).prepaidExpenses).toBe(before.prepaidExpenses);
    // Expired feed: no subscription benefit remains on the advice read.
    const advice = invoke(
      'get_advice',
      atDay(bought.state, record.expiresYearIndex, record.expiresDay + 1),
      {
        source: 'market_analyst',
        topic: 'price',
        crop_id: 'corn',
      },
    );
    expect(advice.code).toBe('OK');
    const adviceData = advice.data as AdvicePayload;
    expect(adviceData.costCents).toBe(50_000);
    expect(adviceData.subscriptionWaiver).toBe(false);
  });

  test('cancelling writes off the prepaid residual with no refund', () => {
    const state = base();
    const before = computeNav(state);
    const bought = invoke('subscribe', state, {
      subscriptionId: 'weather_premium',
    });
    expect(bought.code).toBe('OK');
    expect(computeNav(bought.state).prepaidExpenses).toBeGreaterThan(
      before.prepaidExpenses,
    );
    const cancelled = invoke('subscribe', bought.state, {
      action: 'cancel_subscription',
      subscriptionId: 'weather_premium',
    });
    expect(cancelled.code).toBe('OK');
    expect(cancelled.state.finance.cashCents).toBe(
      bought.state.finance.cashCents,
    );
    expect(computeNav(cancelled.state).prepaidExpenses).toBe(
      before.prepaidExpenses,
    );
    const listing = invoke('get_subscriptions', cancelled.state, {});
    expect((listing.data as ListingPayload).prepaidResidualCents).toBe(0);
  });
});

// @lat: [[information-programs#Information, programs, and insurance#Sensors and subscriptions]]
describe('prepaid subscription feeds: source-id coverage readout (F-02)', () => {
  test('the purchase readout names market_analyst as covered and every other published source as uncovered', () => {
    const state = base();
    const bought = invoke('subscribe', state, {
      subscriptionId: 'market_news',
    });
    expect(bought.code).toBe('OK');
    const data = bought.data as SubscribePayload;
    expect(data.coveredSourceIds).toEqual(['market_analyst']);
    expect(data.uncoveredSourceIds).toContain('crop_consultant');
    expect(data.uncoveredSourceIds).toContain('paid_weather_service');
    expect(data.uncoveredSourceIds).not.toContain('market_analyst');
    expect(data.coverageNote ?? '').toContain('market_analyst');
    expect(data.coverageNote ?? '').toContain('crop_consultant');

    const listing = invoke('get_subscriptions', bought.state, {});
    const listingData = listing.data as ListingPayload;
    expect(listingData.coveredSourceIds).toEqual(['market_analyst']);
    expect(listingData.uncoveredSourceIds).toContain('crop_consultant');
    const offer = (listingData.catalogue ?? []).find(
      (row) => row.id === 'market_news',
    );
    expect(offer?.coveredSourceIds).toEqual(['market_analyst']);
    expect(offer?.uncoveredSourceIds).toContain('crop_consultant');
  });

  test('an uncovered source keeps its published fee and error band', () => {
    const control = base();
    const controlAdvice = invoke('get_advice', control, {
      source: 'crop_consultant',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(controlAdvice.code).toBe('OK');
    const controlData = controlAdvice.data as AdvicePayload;

    const subscribed = invoke('subscribe', base(), {
      subscriptionId: 'market_news',
    });
    expect(subscribed.code).toBe('OK');
    const advice = invoke('get_advice', subscribed.state, {
      source: 'crop_consultant',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(advice.code).toBe('OK');
    const data = advice.data as AdvicePayload;
    expect(data.costCents).toBe(15_000);
    expect(data.subscriptionWaiver).toBe(false);
    expect(data.observationFidelity).toBe(controlData.observationFidelity);
  });
});
