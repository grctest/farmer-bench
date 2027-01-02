/** Market tools. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { adviceObservation } from '../../../src/farmbench/engine/info-network.ts';
import {
  advanceAdviceNight,
  type PriceSignal,
} from '../../../src/farmbench/engine/market-advice.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function withDeliveredSignal(state: FarmState, signal: PriceSignal): FarmState {
  const extendedSystems = state.extendedSystems;
  const infoNetwork = extendedSystems?.infoNetwork;
  if (extendedSystems === undefined || infoNetwork === undefined) {
    throw new TypeError('starting state has no information network');
  }
  return {
    ...state,
    extendedSystems: {
      ...extendedSystems,
      infoNetwork: {
        ...infoNetwork,
        deliveredSignals: {
          ...infoNetwork.deliveredSignals,
          [signal.signalRef]: signal,
        },
      },
    },
  };
}

function basisSignal(
  signalRef: string,
  topic: PriceSignal['topic'],
  subjectId = 'corn',
): PriceSignal {
  return {
    id: `delivered:${signalRef}`,
    sourceId: 'extension_bulletin',
    topic,
    signalRef,
    subjectId,
    observation: adviceObservation('extension_bulletin', 10, 0, 1),
    observedAt: { yearIndex: 0, day: 1 },
    dueAt: { yearIndex: 0, day: 1 },
    expiresYearIndex: 0,
    expiresDay: 5,
    costCents: 0,
    ownerHours: 0,
  };
}

// @lat: [[unit-runner#Runner unit tests#market tools]]
describe('market tools', () => {
  test('market advice requests and delivered signals retain their crop subject', async () => {
    const run = await createRun({ seed: 'crop-scoped-market-advice' });
    const session = createSession(run);
    const corn = await invokeTool(session, 'get_advice', {
      source: 'extension_bulletin',
      topic: 'basis',
      crop_id: 'corn',
    });
    const soybean = await invokeTool(session, 'get_advice', {
      source: 'extension_bulletin',
      topic: 'basis',
      crop_id: 'soybean',
    });

    expect(corn.code).toBe('OK');
    expect(soybean.code).toBe('OK');
    expect(soybean.data).toMatchObject({ subjectId: 'soybean' });
    const pending =
      session.run.state.extendedSystems?.infoNetwork?.pendingAdviceRequests ??
      [];
    expect(pending.map((request) => request.subjectId)).toEqual([
      'corn',
      'soybean',
    ]);
    const soybeanRequest = pending.find(
      (request) => request.subjectId === 'soybean',
    );
    if (soybeanRequest === undefined) {
      throw new TypeError('soybean advice request was not staged');
    }
    const dueTick =
      soybeanRequest.dueAt.yearIndex * 365 * 4 +
      (soybeanRequest.dueAt.day - 1) * 4;
    const delivered = advanceAdviceNight(
      session.run.state,
      clockAtTick(dueTick),
    );
    expect(
      delivered.extendedSystems?.infoNetwork?.deliveredSignals?.[
        soybeanRequest.signalRef
      ],
    ).toMatchObject({ topic: 'basis', subjectId: 'soybean' });
  });

  test('uses the selected buyer delivery slot for deferred-payment contracts', async () => {
    const run = await createRun({ seed: 'deferred-payment-tool' });
    const session = createSession(run);
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.data).toMatchObject({
      forwardOffers: expect.arrayContaining([
        expect.objectContaining({
          crop: 'corn',
          buyers: [
            'spot_elevator',
            'coop_contract',
            'feed_mill',
            'export_terminal',
          ],
          deliverySlotsByBuyer: {
            spot_elevator: ['morning', 'afternoon'],
            coop_contract: ['morning'],
            feed_mill: ['morning', 'afternoon'],
            export_terminal: ['morning', 'afternoon'],
          },
        }),
      ]),
    });
    const result = await invokeTool(session, 'sign_marketing_contract', {
      type: 'deferred_pay',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
      paymentDay: 35,
      deliverySlot: 'afternoon',
    });

    expect(result.code).toBe('OK');
    expect(session.run.state.market?.contracts?.[0]).toMatchObject({
      type: 'deferred_pay',
      status: 'open',
      paymentDay: 35,
      deliverySlot: 'afternoon',
    });
  });

  test('defaults to the first buyer slot and rejects unsupported slots', async () => {
    const defaultRun = await createRun({ seed: 'default-market-slot' });
    const defaultSession = createSession(defaultRun);
    const defaultResult = await invokeTool(
      defaultSession,
      'sign_marketing_contract',
      {
        crop: 'corn',
        qty: 1,
        buyer: 'spot_elevator',
        deliveryDay: 30,
      },
    );
    expect(defaultResult.code).toBe('OK');
    expect(defaultSession.run.state.market?.contracts?.[0]?.deliverySlot).toBe(
      'morning',
    );

    const invalidRun = await createRun({ seed: 'invalid-market-slot' });
    const invalidSession = createSession(invalidRun);
    const invalidResult = await invokeTool(
      invalidSession,
      'sign_marketing_contract',
      {
        crop: 'corn',
        qty: 1,
        buyer: 'spot_elevator',
        deliveryDay: 30,
        deliverySlot: 'night',
      },
    );
    expect(invalidResult.code).toBe('VALIDATION_ERROR');
  });

  test('basis contracts can lock a delivered basis signal', async () => {
    const run = await createRun({ seed: 'basis-advice-contract' });
    const signalRef = 'signal:basis-contract';
    const state = withDeliveredSignal(
      run.state,
      basisSignal(signalRef, 'basis'),
    );
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'sign_marketing_contract', {
      type: 'basis',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
      signalRef,
    });

    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      signalRef,
      basisSignalAppliedValue: expect.any(Number),
      basisSignalAccuracy: expect.any(Number),
      basisSignalCapBps: expect.any(Number),
    });
    const appliedBasis = Number(
      (result.data as Record<string, unknown>)['basisSignalAppliedValue'],
    );
    expect(session.run.state.market?.contracts?.[0]).toMatchObject({
      pricingVariant: 'basis',
      basisCentsPerUnit: appliedBasis,
    });
  });

  test('basis contract rejects a wrong-topic signal before changing state', async () => {
    const run = await createRun({ seed: 'basis-advice-wrong-topic' });
    const signalRef = 'signal:wrong-topic';
    const state = withDeliveredSignal(
      run.state,
      basisSignal(signalRef, 'price'),
    );
    const session = createSession({ ...run, state });
    const contractsBefore = session.run.state.market?.contracts;
    const result = await invokeTool(session, 'sign_marketing_contract', {
      type: 'basis',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
      signalRef,
    });

    expect(result.code).toBe('WRONG_TOPIC');
    expect(session.run.state.market?.contracts).toEqual(contractsBefore);
  });

  test('basis contract rejects a signal grounded in a different crop', async () => {
    const run = await createRun({ seed: 'basis-advice-wrong-crop' });
    const signalRef = 'signal:wrong-crop-basis';
    const state = withDeliveredSignal(
      run.state,
      basisSignal(signalRef, 'basis', 'soybean'),
    );
    const session = createSession({ ...run, state });
    const contractsBefore = session.run.state.market?.contracts;
    const result = await invokeTool(session, 'sign_marketing_contract', {
      type: 'basis',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
      signalRef,
    });

    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data).toMatchObject({
      rejectionCode: 'ADVICE_SUBJECT_MISMATCH',
    });
    expect(session.run.state.market?.contracts).toEqual(contractsBefore);
  });

  test('HTA pricing rejects a signal grounded in a different crop', async () => {
    const run = await createRun({ seed: 'hta-advice-wrong-crop' });
    const signingSession = createSession(run);
    const signed = await invokeTool(signingSession, 'sign_marketing_contract', {
      type: 'hta',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
    });
    expect(signed.code).toBe('OK');
    const contractId = String((signed.data as Record<string, unknown>)['id']);
    const signalRef = 'signal:wrong-crop-hta';
    const state = withDeliveredSignal(
      signingSession.run.state,
      basisSignal(signalRef, 'hta', 'soybean'),
    );
    const session = createSession({ ...run, state });
    const contractsBefore = session.run.state.market?.contracts;
    const result = await invokeTool(session, 'price_hta', {
      contractId,
      signalRef,
    });

    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data).toMatchObject({
      rejectionCode: 'ADVICE_SUBJECT_MISMATCH',
    });
    expect(session.run.state.market?.contracts).toEqual(contractsBefore);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
