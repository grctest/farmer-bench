/** Final-pass acceptance regressions for the still-unaddressed advice findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { adviceObservation } from '../../src/farmbench/engine/info-network.ts';
import {
  advanceAdviceNight,
  adviceRequestId,
  adviceSaleDecision,
  adviceSalePriceMultiplier,
  adviceTopicTruth,
  MAX_DELIVERED_ADVICE_SIGNALS,
  type PriceSignal,
} from '../../src/farmbench/engine/market-advice.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#final-workers-advice]]
const SEED = 'final-workers-advice';

async function base(): Promise<FarmState> {
  const state = buildStartingState(await loadCatalogBundle());
  return {
    ...state,
    clock: clockAtTick(0),
    finance: { ...state.finance, cashCents: 10_000_000 },
    inventory: [
      ...state.inventory,
      {
        id: 'L-ADV-CORN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 500_000,
        storageStructureId: 'elevator',
      },
    ],
  };
}

function infoOf(state: FarmState) {
  return state.extendedSystems?.infoNetwork;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function night(state: FarmState, day: number): FarmState {
  return advanceAdviceNight(state, clockAtTick((day - 1) * 4));
}

describe('final-workers: captured fidelity survives Night delivery', () => {
  test('delivered error band uses the captured fidelity, not the default 1', async () => {
    const bought = invoke('get_advice', await base(), {
      source: 'market_analyst',
      topic: 'price',
    });
    const request = infoOf(bought.state)?.pendingAdviceRequests?.[0];
    if (request === undefined) throw new TypeError('no pending request');
    expect(request.fidelity).toBeLessThan(1);
    const delivered = night(bought.state, 2);
    const signal = infoOf(delivered)?.lastPriceSignal;
    if (signal === undefined) throw new TypeError('no delivered signal');
    const truth = adviceTopicTruth(delivered, request.topic).truth;
    const captured = adviceObservation(
      request.sourceId,
      truth,
      request.noise,
      request.fidelity,
    );
    const dropped = adviceObservation(request.sourceId, truth, request.noise);
    expect(signal.observation.errorBand).toBe(captured.errorBand);
    expect(signal.observation.errorBand).toBeLessThan(dropped.errorBand);
  });
});

describe('final-workers: delivered signals are keyed and bounded', () => {
  test('two concurrent reads resolve independently by signalRef', async () => {
    let state = await base();
    const first = invoke('get_advice', state, {
      source: 'market_analyst',
      topic: 'price',
    });
    state = first.state;
    const second = invoke('get_advice', state, {
      source: 'extension_bulletin',
      topic: 'basis',
    });
    expect(second.code).toBe('OK');
    const delivered = night(second.state, 4);
    const signals = Object.values(infoOf(delivered)?.deliveredSignals ?? {});
    expect(signals).toHaveLength(2);
    for (const signal of signals) {
      expect(
        adviceSaleDecision(delivered, signal.signalRef, {
          yearIndex: 0,
          day: 2,
        }),
      ).toMatchObject({ ok: true });
    }
  });

  test('oldest delivered signals are evicted at the published cap', async () => {
    const bought = invoke('get_advice', await base(), {
      source: 'market_analyst',
      topic: 'price',
    });
    const request =
      bought.state.extendedSystems?.infoNetwork?.pendingAdviceRequests?.[0];
    if (request === undefined) throw new TypeError('no pending request');
    const signal: PriceSignal = {
      id: 'delivered:seed',
      sourceId: request.sourceId,
      topic: 'price',
      signalRef: 'signal:seed',
      observation: adviceObservation(request.sourceId, 100, 0, 1),
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 20,
      costCents: 0,
      ownerHours: 0,
    };
    const deliveredSignals: Record<string, PriceSignal> = {};
    for (let index = 0; index < MAX_DELIVERED_ADVICE_SIGNALS; index += 1) {
      deliveredSignals[`signal:old:${index}`] = signal;
    }
    const seeded: FarmState = {
      ...bought.state,
      extendedSystems: {
        ...bought.state.extendedSystems,
        infoNetwork: {
          ...infoOf(bought.state),
          deliveredSignals,
        },
      } as NonNullable<FarmState['extendedSystems']>,
    };
    const delivered = night(seeded, 2);
    const retained = infoOf(delivered)?.deliveredSignals ?? {};
    expect(Object.keys(retained)).toHaveLength(MAX_DELIVERED_ADVICE_SIGNALS);
    expect(Object.keys(retained)).not.toContain('signal:old:0');
    expect(Object.keys(retained)).toContain(request.signalRef);
  });
});

describe('final-workers: a fresh signal has a bounded economic consequence', () => {
  test('sell_spot applies only the engine-owned capped multiplier', async () => {
    const state = await base();
    const plain = invoke('sell_spot', state, { crop: 'corn', quantity: 10 });
    expect(plain.code).toBe('OK');
    const ref = `signal:${adviceRequestId('market_analyst', 'price', state.clock)}`;
    const signal: PriceSignal = {
      id: `delivered:${ref}`,
      sourceId: 'market_analyst',
      topic: 'price',
      signalRef: ref,
      observation: adviceObservation('market_analyst', 1_000_000, 0, 1),
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 5,
      costCents: 0,
      ownerHours: 0,
    };
    const signalled: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...infoOf(state),
          deliveredSignals: { [ref]: signal },
        },
      } as NonNullable<FarmState['extendedSystems']>,
    };
    const guided = invoke('sell_spot', signalled, {
      crop: 'corn',
      quantity: 10,
      signalRef: ref,
    });
    expect(guided.code).toBe('OK');
    const baseline = Number(dataOf(plain)['effectivePriceCentsPerUnit']);
    const guidedPrice = Number(dataOf(guided)['effectivePriceCentsPerUnit']);
    const multiplier = Number(dataOf(guided)['advicePriceMultiplier']);
    expect(multiplier).toBeCloseTo(1.01, 6);
    expect(guidedPrice).toBe(Math.round(baseline * multiplier));
    expect(Number(dataOf(guided)['revenueCents'])).toBeGreaterThan(
      Number(dataOf(plain)['revenueCents']),
    );
    expect(dataOf(guided)['ignoredArgs']).toBeUndefined();
  });

  test('a non-price topic stays advisory and a forged ref is still refused', async () => {
    const state = await base();
    const ref = 'signal:forged';
    const signal: PriceSignal = {
      id: 'delivered:forged',
      sourceId: 'market_analyst',
      topic: 'basis',
      signalRef: ref,
      observation: adviceObservation('market_analyst', 1_000_000, 0, 1),
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 5,
      costCents: 0,
      ownerHours: 0,
    };
    expect(adviceSalePriceMultiplier(signal, 100)).toBe(1);
    expect(
      adviceSaleDecision(state, ref, { yearIndex: 0, day: 1 }),
    ).toMatchObject({ ok: false, code: 'UNKNOWN_ID' });
  });
});

describe('final-workers: the immediate advice read is provisional', () => {
  test('the returned observation is same-day, non-decision-usable, and schema-addressable', async () => {
    const bought = invoke('get_advice', await base(), {
      source: 'market_analyst',
      topic: 'price',
    });
    expect(bought.code).toBe('OK');
    const data = dataOf(bought);
    expect(data['decisionUsable']).toBe(false);
    expect(data['provisional']).toBe(true);
    expect(data['observedAt']).toEqual({ yearIndex: 0, day: 1 });
    // A lag-1 read bought on day 1 is due on day 2, and the Night close that
    // rolls into day 2 delivers it, so day 2 itself is the usable day.
    expect(data['decisionUsableAt']).toEqual({ yearIndex: 0, day: 2 });
    const tool = findTool('get_advice');
    const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.keys(properties)).toContain('adviceReadId');
    expect(Object.keys(properties)).toContain('read_id');
    expect(Object.keys(properties)).toContain('signalRef');
  });

  test('decisionUsableAt is the morning the due-day Night close rolls into', async () => {
    const bought = invoke('get_advice', await base(), {
      source: 'market_analyst',
      topic: 'price',
    });
    expect(bought.code).toBe('OK');
    const data = dataOf(bought);
    const ref = data['signalRef'] as string;
    const usableAt = data['decisionUsableAt'] as {
      yearIndex: number;
      day: number;
    };
    expect(usableAt).toEqual({ yearIndex: 0, day: 2 });
    // Day 2 morning, before any Night close: the lag-1 read is still pending.
    const day2 = { ...bought.state, clock: clockAtTick(4) };
    const beforeDelivery = invoke('get_advice', day2, { signalRef: ref });
    expect(beforeDelivery.code).toBe('UNKNOWN_ID');
    expect(dataOf(beforeDelivery)['dueAt']).toEqual({
      yearIndex: 0,
      day: 2,
    });
    // The Night close of day 1 rolls the clock into day 2 and delivers it, so
    // the advertised usable day is the first day it can actually be read.
    const delivered = advanceAdviceNight(day2, clockAtTick(4));
    const read = invoke('get_advice', delivered, { signalRef: ref });
    expect(read.code).toBe('OK');
    expect(
      delivered.extendedSystems?.infoNetwork?.deliveredSignals?.[ref],
    ).toBeDefined();
  });
});
