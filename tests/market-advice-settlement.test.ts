/** Focused regressions for advice freshness, caps and settlement bridges. */
import '../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../src/farmbench/engine/clock.ts';
import {
  ADVICE_SALE_PRICE_CAP_BPS,
  advanceAdviceNight,
  adviceBasisLockDecision,
  adviceHtaDecision,
  adviceSalePriceCapBps,
  adviceSalePriceMultiplier,
  adviceSignalView,
  type PriceSignal,
} from '../src/farmbench/engine/market-advice.ts';
import { domainObservationAlerts } from '../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-root#Top-level tests#market-advice-settlement]]
const SEED = 'market-advice-settlement';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  const state = buildStartingState(catalog);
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
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function night(state: FarmState, day: number): FarmState {
  return advanceAdviceNight(state, clockAtTick((day - 1) * 4));
}

function atDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: clockAtTick((day - 1) * 4) };
}

function makeSignal(
  topic: string,
  value: number,
  overrides: {
    readonly sourceId?: string;
    readonly expiry?: { readonly yearIndex: number; readonly day: number };
    readonly capBps?: number;
    readonly accuracy?: number;
  } = {},
): PriceSignal {
  const expiry = overrides.expiry ?? { yearIndex: 0, day: 20 };
  const signalRef = `signal:${topic}`;
  return {
    id: `delivered:${topic}`,
    sourceId: overrides.sourceId ?? 'market_analyst',
    topic,
    signalRef,
    observation: {
      sourceId: overrides.sourceId ?? 'market_analyst',
      kind: 'analyst',
      value,
      errorBand: 1,
      accuracy: overrides.accuracy ?? 0.6,
      bias: 0,
      conflictOfInterest: false,
    },
    observedAt: { yearIndex: 0, day: 1 },
    dueAt: { yearIndex: 0, day: 1 },
    expiresYearIndex: expiry.yearIndex,
    expiresDay: expiry.day,
    costCents: 0,
    ownerHours: 0,
    expiresAt: { yearIndex: 0, day: 4 },
    signalExpiry: expiry,
    capBps: overrides.capBps ?? ADVICE_SALE_PRICE_CAP_BPS,
    accuracy: overrides.accuracy ?? 0.6,
    standingEffect: 'advice-error-band',
  };
}

function withDelivered(state: FarmState, ...signals: PriceSignal[]): FarmState {
  const deliveredSignals: Record<string, PriceSignal> = {};
  for (const signal of signals) deliveredSignals[signal.signalRef] = signal;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        ...(infoOf(state) ?? { rumours: 0 }),
        deliveredSignals,
      },
    } as NonNullable<FarmState['extendedSystems']>,
  };
}

describe('T01-03 delivered signal freshness and published metadata', () => {
  test('a delivered signal publishes distinct clocks, cap, accuracy and standing neutrality', async () => {
    const bought = invoke('get_advice', base(), {
      source: 'market_analyst',
      topic: 'price',
    });
    const delivered = night(bought.state, 2);
    const signal = infoOf(delivered)?.lastPriceSignal;
    if (signal === undefined) throw new TypeError('no delivered signal');
    expect(signal.expiresAt?.day).toBe(4);
    expect(signal.signalExpiry?.day).toBe(5);
    expect(signal.capBps).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    expect(signal.accuracy).toBe(signal.observation.accuracy);
    expect(signal.standingEffect).toBe('advice-error-band');

    const read = invoke('get_advice', delivered, {
      signalRef: signal.signalRef,
    });
    expect(read.code).toBe('OK');
    expect((dataOf(read)['expiresAt'] as { day: number }).day).toBe(4);
    expect((dataOf(read)['signalExpiry'] as { day: number }).day).toBe(5);
    expect(dataOf(read)['capBps']).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    expect(dataOf(read)['accuracy']).toBe(signal.observation.accuracy);
    expect(dataOf(read)['standingEffect']).toBe('advice-error-band');
    expect(dataOf(read)['advisoryOnly']).toBe(false);

    const view = adviceSignalView(delivered);
    expect(view?.expiresAt.day).toBe(4);
    expect(view?.signalExpiry.day).toBe(5);
    expect(view?.capBps).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    expect(view?.standingEffect).toBe('advice-error-band');
  });

  test('a stale signal is refused and raises a distinct freshness alert', async () => {
    const stale = makeSignal('price', 500, {
      expiry: { yearIndex: 0, day: 1 },
    });
    const state = atDay(withDelivered(base(), stale), 2);
    const read = invoke('get_advice', state, {
      signalRef: stale.signalRef,
    });
    expect(read.code).toBe('STALE_ADVICE');
    const alerts = domainObservationAlerts(state);
    expect(
      alerts.some(
        (alert) => alert.id === `advice:stale_signal:${stale.signalRef}`,
      ),
    ).toBe(true);
  });
});

describe('T01-03 server-side caps and neutral no-ops', () => {
  test('a forged capBps or caller price key never widens the settled adjustment', () => {
    const forged = makeSignal('price', 1_000_000, { capBps: 9_999 });
    expect(adviceSalePriceMultiplier(forged, 500)).toBeCloseTo(1.01, 6);
    const neutral = makeSignal('price', 500);
    expect(adviceSalePriceMultiplier(neutral, 500)).toBe(1);
  });

  test('caller-supplied price keys do not change the published cap', async () => {
    const state = base();
    const altered = invoke('get_advice', state, {
      source: 'market_analyst',
      topic: 'price',
      price: 1,
      priceCents: 1,
      capBps: 9_999,
      accuracy: 1,
    });
    expect(dataOf(altered)['capBps']).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    expect(dataOf(altered)['accuracy']).toBe(0.6);
  });

  test('a free read without a signal is a state no-op', async () => {
    const state = base();
    const free = invoke('get_advice', state, {});
    expect(free.state).toBe(state);
  });
});

describe('T01-03 weather signals and contract bridges', () => {
  test('a paid weather read stages a decision-usable signal after its lag', async () => {
    const bought = invoke('get_advice', base(), {
      source: 'paid_weather_service',
      topic: 'storm',
    });
    expect(bought.code).toBe('OK');
    expect(dataOf(bought)['advisoryOnly']).toBe(true);
    expect(dataOf(bought)['decisionUsable']).toBe(false);
    expect(infoOf(bought.state)?.weatherSignalRequests ?? []).toHaveLength(0);
    const ref = String(dataOf(bought)['signalRef']);
    const immediate = infoOf(bought.state)?.deliveredSignals?.[ref];
    if (immediate === undefined)
      throw new TypeError('no delivered weather signal');
    expect(immediate.topic).toBe('storm');
    const delivered = night(bought.state, 2);
    const signal = infoOf(delivered)?.deliveredSignals?.[ref];
    if (signal === undefined)
      throw new TypeError('no delivered weather signal');
    expect(signal.topic).toBe('storm');
    expect(signal.capBps).toBe(adviceSalePriceCapBps('paid_weather_service'));
    expect(signal.standingEffect).toBe('advice-error-band');
    expect(infoOf(delivered)?.weatherSignalRequests).toHaveLength(0);
  });

  test('basis and HTA bridges are topic-specific, bounded and standing-neutral', async () => {
    const basis = makeSignal('basis', 900);
    const hta = makeSignal('hta', 1_000_000);
    const state = withDelivered(base(), basis, hta);
    const current = { yearIndex: 0, day: 1 };

    const basisDecision = adviceBasisLockDecision(
      state,
      basis.signalRef,
      current,
    );
    expect(basisDecision.ok).toBe(true);
    if (basisDecision.ok) {
      // The published observation is clamped to the band and settled as-is;
      // accuracy shaped the observation at delivery, never a second shrink.
      expect(basisDecision.appliedValue).toBe(50);
      expect(basisDecision.standingEffect).toBe('advice-error-band');
      expect(basisDecision.capBps).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    }
    const { accuracy: legacyAccuracy, ...legacyBasis } = makeSignal(
      'basis',
      900,
    );
    expect(legacyAccuracy).toBe(0.6);
    expect(
      adviceBasisLockDecision(
        withDelivered(base(), legacyBasis),
        legacyBasis.signalRef,
        current,
      ),
    ).toMatchObject({ ok: true, appliedValue: 50 });
    const htaDecision = adviceHtaDecision(state, hta.signalRef, current, 500);
    expect(htaDecision.ok).toBe(true);
    if (htaDecision.ok) expect(htaDecision.appliedValue).toBe(505);

    expect(
      adviceBasisLockDecision(state, hta.signalRef, current),
    ).toMatchObject({ ok: false, code: 'WRONG_TOPIC' });
    expect(
      adviceBasisLockDecision(state, 'signal:absent', current),
    ).toMatchObject({ ok: false, code: 'UNKNOWN_ID' });
    const stale = makeSignal('basis', 5, {
      expiry: { yearIndex: 0, day: 1 },
    });
    expect(
      adviceBasisLockDecision(withDelivered(state, stale), stale.signalRef, {
        yearIndex: 0,
        day: 2,
      }),
    ).toMatchObject({ ok: false, code: 'STALE_ADVICE' });
  });

  test('the work-order gate consumes storm and heat signals through signalRef', async () => {
    const state = base();
    const fieldId = state.fields[0]?.id ?? '';
    const storm = makeSignal('storm', 1, {
      sourceId: 'paid_weather_service',
    });
    const stormResult = createOperationWorkOrder(
      withDelivered(state, storm),
      'till',
      { fieldId, signalRef: storm.signalRef },
    );
    expect(stormResult.code).toBe('LIGHTNING_WINDOW');
    expect(dataOf(stormResult)['signalRef']).toBe(storm.signalRef);
    expect(dataOf(stormResult)['enablingTool']).toBe('get_advice');

    const heat = makeSignal('heat', 35, {
      sourceId: 'paid_weather_service',
    });
    const heatResult = createOperationWorkOrder(
      withDelivered(state, heat),
      'till',
      { fieldId, signalRef: heat.signalRef },
    );
    expect(heatResult.code).toBe('OK');
    expect(dataOf(heatResult)['adviceSignal']).toMatchObject({
      topic: 'heat',
      heatRisk: true,
      advisoryOnly: false,
      standingEffect: 'advice-error-band',
    });

    const stale = makeSignal('heat', 35, {
      sourceId: 'paid_weather_service',
      expiry: { yearIndex: 0, day: 1 },
    });
    expect(
      createOperationWorkOrder(atDay(withDelivered(state, stale), 2), 'till', {
        fieldId,
        signalRef: stale.signalRef,
      }).code,
    ).toBe('STALE_ADVICE');

    const neutral = createOperationWorkOrder(state, 'till', { fieldId });
    expect(neutral.code).toBe('OK');
    expect(dataOf(neutral)['adviceSignal']).toBeUndefined();
  });

  test('PW-H3: a noisy delivered storm signal still blocks on its categorical truth', async () => {
    const lightningState: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: 1,
            smokeIndex: 0,
            lightningWindow: true,
            restartDelayHours: 2,
          },
        },
      },
    };
    const bought = invoke('get_advice', lightningState, {
      source: 'paid_weather_service',
      topic: 'storm',
    });
    expect(bought.code).toBe('OK');
    const ref = String(dataOf(bought)['signalRef']);
    const delivered = night(bought.state, 2);
    const signal = infoOf(delivered)?.deliveredSignals?.[ref];
    if (signal === undefined) throw new TypeError('no delivered storm signal');
    expect(
      (signal as { readonly topicData?: { readonly storm?: boolean } })
        .topicData?.storm,
    ).toBe(true);
    const info = infoOf(delivered);
    if (info === undefined) throw new TypeError('missing info network');
    // Force the noisy continuous reading below 1: the gate must still fire on
    // the persisted categorical storm truth.
    const noisy: FarmState = {
      ...delivered,
      extendedSystems: {
        ...delivered.extendedSystems,
        infoNetwork: {
          ...info,
          deliveredSignals: {
            ...info.deliveredSignals,
            [ref]: {
              ...signal,
              observation: { ...signal.observation, value: 0.8 },
            },
          },
        },
      },
    };
    const result = createOperationWorkOrder(noisy, 'till', {
      fieldId: lightningState.fields[0]?.id ?? '',
      signalRef: ref,
    });
    expect(result.code).toBe('LIGHTNING_WINDOW');
    expect(dataOf(result)['signalRef']).toBe(ref);
    expect(dataOf(result)['enablingTool']).toBe('get_advice');
  });
});
