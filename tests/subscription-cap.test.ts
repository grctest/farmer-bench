import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import type { ActiveSubscription } from '../src/farmbench/engine/info-state.ts';
import {
  activeSubscriptions,
  createActiveSubscription,
} from '../src/farmbench/engine/info-subscriptions.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertSubscriptions } from '../src/farmbench/engine/state/invariants-community.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

interface Result {
  readonly code: string;
  readonly state: FarmState;
  readonly data: unknown;
}

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    clock: { ...state.clock, day: 100 },
    finance: { ...state.finance, cashCents: 100_000_000 },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): Result {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'subscription-cap' }) as Result;
}

function withRecords(
  state: FarmState,
  records: readonly ActiveSubscription[],
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        rumours: 0,
        ...(state.extendedSystems?.infoNetwork ?? {}),
        subscriptionRecords: records,
      },
    },
  };
}

function recordsOf(state: FarmState): readonly ActiveSubscription[] {
  return state.extendedSystems?.infoNetwork?.subscriptionRecords ?? [];
}

function record(
  id: string,
  state: FarmState,
  active: boolean,
): ActiveSubscription {
  const template = createActiveSubscription({
    subscriptionId: 'market_news',
    startedAt: state.clock,
  });
  return {
    ...template,
    subscriptionId: id,
    expiresYearIndex: active
      ? state.clock.yearIndex + 1
      : state.clock.yearIndex,
    expiresDay: active ? state.clock.day : 1,
  };
}

function series(
  prefix: string,
  count: number,
  state: FarmState,
  active: boolean,
): readonly ActiveSubscription[] {
  return Array.from({ length: count }, (_, index) =>
    record(`${prefix}_${index}`, state, active),
  );
}

describe('subscription cap', () => {
  // @lat: [[information-programs#Sensors and subscriptions]]
  test('expired records neither consume the cap nor survive a purchase', () => {
    const state = withRecords(base(), series('legacy', 20, base(), false));
    const result = invoke('subscribe', state, {
      subscriptionId: 'market_news',
    });
    expect(result.code).toBe('OK');
    expect(
      recordsOf(result.state).map((entry) => entry.subscriptionId),
    ).toEqual(['market_news']);
    expect(
      activeSubscriptions(recordsOf(result.state), result.state.clock),
    ).toHaveLength(1);
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });

  test('the catalog size is the cap: all four feeds fit and a duplicate is the only rejection', () => {
    let current = base();
    for (const id of [
      'market_news',
      'weather_premium',
      'agronomy_service',
      'advisory_desk',
    ]) {
      const result = invoke('subscribe', current, { subscriptionId: id });
      expect(result.code).toBe('OK');
      current = result.state;
    }
    expect(recordsOf(current)).toHaveLength(4);
    const cash = current.finance.cashCents;
    const duplicate = invoke('subscribe', current, {
      subscriptionId: 'market_news',
    });
    expect(duplicate.code).toBe('ALREADY_ACTIVE');
    expect(duplicate.state.finance.cashCents).toBe(cash);
    expect(recordsOf(duplicate.state)).toHaveLength(4);
  });

  test('read-time filtering still exposes only active records', () => {
    const state = withRecords(base(), [
      ...series('active', 3, base(), true),
      ...series('expired', 5, base(), false),
    ]);
    const active = activeSubscriptions(recordsOf(state), state.clock);
    expect(active.map((entry) => entry.subscriptionId)).toEqual([
      'active_0',
      'active_1',
      'active_2',
    ]);
    const result = invoke('get_subscriptions', state, {});
    const data = result.data as {
      subscriptions: readonly ActiveSubscription[];
      expired: readonly ActiveSubscription[];
    };
    expect(result.code).toBe('OK');
    expect(data.subscriptions).toHaveLength(3);
    expect(data.expired).toHaveLength(5);
    expect(recordsOf(state)).toHaveLength(8);
  });

  test('purchase pruning is deterministic for identical inputs', () => {
    const first = invoke(
      'subscribe',
      withRecords(base(), series('legacy', 9, base(), false)),
      { subscriptionId: 'weather_premium' },
    );
    const second = invoke(
      'subscribe',
      withRecords(base(), series('legacy', 9, base(), false)),
      { subscriptionId: 'weather_premium' },
    );
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    expect(recordsOf(first.state)).toEqual(recordsOf(second.state));
    expect(first.state.finance.cashCents).toBe(second.state.finance.cashCents);
  });
});

describe('subscription terms are catalog-owned', () => {
  test('a caller cannot set the fidelity multiplier', () => {
    const state = base();
    const result = invoke('subscribe', state, {
      subscriptionId: 'market_news',
      noiseMultiplier: 0.01,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('the purchase result reports the persisted expiry', () => {
    const state = base();
    const result = invoke('subscribe', state, {
      subscriptionId: 'market_news',
    });
    expect(result.code).toBe('OK');
    const persisted = recordsOf(result.state)[0];
    expect(persisted).toBeDefined();
    expect(result.data).toMatchObject({
      expiresAt: {
        yearIndex: persisted?.expiresYearIndex,
        day: persisted?.expiresDay,
      },
    });
  });
});

describe('subscription record invariant', () => {
  test('a record whose terms were forged is rejected', () => {
    const state = withRecords(base(), [
      {
        ...createActiveSubscription({
          subscriptionId: 'market_news',
          startedAt: base().clock,
        }),
        noiseMultiplier: 0.01,
      },
    ]);
    expect(() => assertSubscriptions(state)).toThrow(
      /does not match the catalog/,
    );
  });

  test('a record extended past its catalog term is rejected', () => {
    const purchased = createActiveSubscription({
      subscriptionId: 'market_news',
      startedAt: base().clock,
    });
    const extended = {
      ...purchased,
      expiresYearIndex: purchased.expiresYearIndex + 1,
    };
    expect(() => assertSubscriptions(withRecords(base(), [extended]))).toThrow(
      /does not match the catalog/,
    );
  });

  test('a record whose startedAt was moved earlier is rejected', () => {
    const purchased = createActiveSubscription({
      subscriptionId: 'market_news',
      startedAt: base().clock,
    });
    const moved = {
      ...purchased,
      startedAt: { yearIndex: 0, day: 1 },
    };
    expect(() => assertSubscriptions(withRecords(base(), [moved]))).toThrow(
      /does not match the catalog/,
    );
  });

  test('a freshly created record validates cleanly', () => {
    const state = withRecords(base(), [
      createActiveSubscription({
        subscriptionId: 'market_news',
        startedAt: base().clock,
      }),
    ]);
    expect(() => assertSubscriptions(state)).not.toThrow();
  });
});

describe('subscription cancellation', () => {
  test('cancelling ends coverage the same day and restores the catalog fee', () => {
    const bought = invoke('subscribe', base(), {
      subscriptionId: 'market_news',
    });
    expect(bought.code).toBe('OK');
    const cancelled = invoke('subscribe', bought.state, {
      action: 'cancel_subscription',
      subscriptionId: 'market_news',
    });
    expect(cancelled.code).toBe('OK');
    expect(cancelled.state.finance.cashCents).toBe(
      bought.state.finance.cashCents,
    );
    expect(() => assertSubscriptions(cancelled.state)).not.toThrow();
    const listing = invoke('get_subscriptions', cancelled.state, {});
    expect(
      (listing.data as { subscriptions: readonly ActiveSubscription[] })
        .subscriptions,
    ).toHaveLength(0);
    const advice = invoke('get_advice', cancelled.state, {
      source: 'market_analyst',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(advice.code).toBe('OK');
    expect(
      (advice.data as { costCents: number; subscriptionWaiver: boolean })
        .costCents,
    ).toBe(50_000);
    expect(
      (advice.data as { subscriptionWaiver: boolean }).subscriptionWaiver,
    ).toBe(false);
  });

  test('cancelling an already-expired record fails with PRECONDITION_FAILED', () => {
    const state = withRecords(base(), [...series('legacy', 1, base(), false)]);
    const result = invoke('subscribe', state, {
      action: 'cancel_subscription',
      subscriptionId: 'legacy_0',
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(state);
  });
});
