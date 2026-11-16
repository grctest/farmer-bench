/** Market tools. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#market tools]]
describe('market tools', () => {
  test('uses the selected buyer delivery slot for deferred-payment contracts', async () => {
    const run = await createRun({ seed: 'deferred-payment-tool' });
    const session = createSession(run);
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.data).toMatchObject({
      forwardOffers: expect.arrayContaining([
        expect.objectContaining({
          crop: 'corn',
          buyers: ['spot_elevator', 'coop_contract'],
          deliverySlotsByBuyer: {
            spot_elevator: ['morning', 'afternoon'],
            coop_contract: ['morning'],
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
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
