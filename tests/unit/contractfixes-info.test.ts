/** Deduped acceptance regressions for advice, weather and tool-code fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  adviceObservation,
  PUBLISHED_ADVICE_SOURCES,
} from '../../src/farmbench/engine/info-network.ts';
import { activeSubscriptions } from '../../src/farmbench/engine/info-subscriptions.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { isKnownToolCode } from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit#Unit test suite#contractfixes-info]]
const SEED = 'contractfixes-info';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withWeatherPremium(state: FarmState): FarmState {
  const result = invoke('subscribe', state, {
    subscriptionId: 'weather_premium',
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function withStation(state: FarmState): FarmState {
  const result = invoke('buy_sensor', state, {
    sensorId: 'farm_weather_station',
  });
  expect(result.code).toBe('OK');
  return result.state;
}

describe('contractfixes: paid weather forecast', () => {
  test('topic=weather returns a seeded forecast, never a cash balance', async () => {
    const state = await base();
    const result = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const forecast = data['forecast'] as {
      readonly point: { readonly tMinC: number; readonly tMaxC: number };
      readonly confidence: {
        readonly tMinC: {
          readonly p10: number;
          readonly p50: number;
          readonly p90: number;
        };
      };
    };
    expect(Number.isFinite(forecast.point.tMinC)).toBe(true);
    expect(forecast.confidence.tMinC.p10).toBeLessThanOrEqual(
      forecast.confidence.tMinC.p50,
    );
    expect(forecast.confidence.tMinC.p50).toBeLessThanOrEqual(
      forecast.confidence.tMinC.p90,
    );
    expect(data['observation']).toBeDefined();
    expect(String(JSON.stringify(data))).not.toContain(
      String(state.finance.cashCents / 100),
    );
    assertStateInvariants(result.state);
  });

  test('purchased fidelity narrows the published forecast band', async () => {
    const state = await base();
    const plain = dataOf(
      invoke('get_advice', state, {
        source: 'paid_weather_service',
        topic: 'weather',
      }),
    );
    const upgraded = withStation(withWeatherPremium(state));
    const precise = dataOf(
      invoke('get_advice', upgraded, {
        source: 'paid_weather_service',
        topic: 'weather',
      }),
    );
    const width = (value: unknown): number => {
      const interval = (
        value as {
          confidence: { tMinC: { p10: number; p90: number } };
        }
      ).confidence.tMinC;
      return interval.p90 - interval.p10;
    };
    expect(width(precise['forecast'])).toBeLessThan(width(plain['forecast']));
    expect(
      activeSubscriptions(
        upgraded.extendedSystems?.infoNetwork?.subscriptionRecords,
        upgraded.clock,
      ).some((entry) => entry.subscriptionId === 'weather_premium'),
    ).toBe(true);
  });

  test('an unsupported topic is rejected before a fee is charged', async () => {
    const state = await base();
    const result = invoke('get_advice', state, {
      source: 'market_analyst',
      topic: 'unknown_contract_fix_topic',
    });
    expect(result.code).toBe('INVALID_TOPIC');
    expect(result.state).toBe(state);
  });
});

describe('contractfixes: registered result codes', () => {
  test('every handler-level rejection code is registered', () => {
    for (const code of [
      'INVALID_TOPIC',
      'DUPLICATE_ADVICE_REQUEST',
      'ADVISORY_ONLY',
      'UNKNOWN_COLLATERAL',
      'PAYOFF_REQUIRED',
      'POLLINATION_WINDOW_ELAPSED',
      'WORK_ORDER_NOT_COMPLETE',
      'WITHDRAWAL_ACTIVE',
      'ALREADY_TESTED',
    ]) {
      expect(isKnownToolCode(code)).toBe(true);
    }
  });
});

describe('contractfixes: advice precision and persistence', () => {
  test('fidelity scales the published advice error band', () => {
    const source = PUBLISHED_ADVICE_SOURCES.find(
      (entry) => entry.id === 'paid_weather_service',
    );
    expect(source).toBeDefined();
    const wide = adviceObservation('market_analyst', 100, 0.1, 1);
    const tight = adviceObservation('market_analyst', 100, 0.1, 0.5);
    expect(tight.errorBand).toBeLessThan(wide.errorBand);
  });

  test('a paid read persists a bounded, dated advice read', async () => {
    const state = await base();
    const result = invoke('get_advice', state, {
      source: 'market_analyst',
      topic: 'price',
      subject: 'corn',
    });
    expect(result.code).toBe('OK');
    const reads = result.state.extendedSystems?.infoNetwork?.adviceReads ?? [];
    expect(reads.length).toBeGreaterThan(0);
    expect(reads[0]?.expiresAt.yearIndex).toBeGreaterThanOrEqual(0);
    expect(reads[0]?.expiresAt.day).toBeGreaterThanOrEqual(1);
    assertStateInvariants(result.state);
  });
});
