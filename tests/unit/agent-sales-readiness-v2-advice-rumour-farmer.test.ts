/** Sales-readiness v2 regressions for the advice-rumour-price-signal farmer. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  boundSalesSlices,
  type SalesSliceDraft,
} from '../../src/farmbench/engine/observe-views-slices.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#agent-sales-readiness-v2-advice-rumour-farmer]]
const base = await createRun({ seed: '1' });

const adviceSignal = {
  sourceId: 'market_analyst',
  kind: 'analyst',
  accuracy: 0.6,
  bias: 0.1,
  conflictOfInterest: false,
  topic: 'price',
  value: 454.54,
  errorBand: 170.5,
  observedDay: 2,
  expiresDay: 5,
  capBps: 100,
  standingEffect: 'advice-error-band',
  signalRef: 'signal:advice:market_analyst:price:0:1:corn',
};

describe('advice-rumour-price-signal farmer', () => {
  test('delivered advice signal survives the sales slice budget', () => {
    const bigForecastPad = 'x'.repeat(12_000);
    const draft = {
      marketing: {
        planStatus: 'active',
        targets: 1,
        adviceSignal,
        forecasts: [{ id: bigForecastPad, topic: 'price', subjectId: 'corn' }],
        enablingTool: 'sell_spot',
      },
      gradeDiscountLadder: [{ label: 'y'.repeat(2_000) }],
      saleableLots: [],
    } as unknown as SalesSliceDraft;
    const bounded = boundSalesSlices(draft);
    expect(bounded?.marketing?.adviceSignal?.signalRef).toBe(
      adviceSignal.signalRef,
    );
    expect(bounded?.marketing?.enablingTool).toBe('sell_spot');
    expect(bounded?.marketing?.forecasts?.length ?? 0).toBeLessThanOrEqual(2);
  });

  test('a delivered fresh signal is discoverable in observation.info and alerts', () => {
    const signal = {
      id: 'delivered:req-1',
      sourceId: 'market_analyst',
      topic: 'price',
      signalRef: adviceSignal.signalRef,
      observation: {
        sourceId: 'market_analyst',
        kind: 'analyst',
        value: 454.54,
        errorBand: 170.5,
        accuracy: 0.6,
        bias: 0.1,
        conflictOfInterest: false,
      },
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 5,
      costCents: 50_000,
      ownerHours: 0.25,
      capBps: 100,
      subjectId: 'corn',
    };
    const state = {
      ...base.state,
      extendedSystems: {
        ...(base.state.extendedSystems ?? {}),
        infoNetwork: {
          ...(base.state.extendedSystems?.infoNetwork ?? {}),
          deliveredSignals: { [adviceSignal.signalRef]: signal },
        },
      },
    } as unknown as FarmState;
    const observation = buildObservation(state, { navCents: 0 });
    const delivered = observation.info?.deliveredSignals ?? [];
    expect(delivered.length).toBe(1);
    expect(delivered[0]?.signalRef).toBe(adviceSignal.signalRef);
    expect(delivered[0]?.enablingTool).toBe('sell_spot');
    expect(delivered[0]?.value).toBe(454.54);
    expect(delivered[0]?.capBps).toBe(100);
    expect(
      observation.alerts.some(
        (alert) =>
          alert.id === `advice:signal_ready:${adviceSignal.signalRef}` &&
          alert.enablingTool === 'sell_spot',
      ),
    ).toBe(true);
  });

  test('a fresh run publishes the advice source table in observation.info', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const observation = await invokeTool(session, 'get_observation');
    expect(observation.code).toBe('OK');
    const data = observation.data as {
      readonly info?: {
        readonly adviceSources?: readonly unknown[];
        readonly pendingAdvice?: readonly unknown[];
      };
    };
    expect(data.info?.adviceSources).toHaveLength(8);
    expect(data.info?.pendingAdvice).toEqual([]);
  });
});
