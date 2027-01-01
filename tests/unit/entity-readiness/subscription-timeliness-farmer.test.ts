/** Subscription timeliness farmer: orientation, coverage labels, read audit, lag and weather delivery. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Session for. */
async function sessionFor(seed: string) {
  return createSession(await createRun({ seed }));
}

/** Narrow an unknown tool result payload for assertions. */
function dataOf<T>(result: { readonly data?: unknown }): T {
  return (result.data ?? {}) as T;
}

interface SubscriptionOfferRow {
  readonly id?: string;
  readonly enablingTool?: string;
  readonly noiseMultiplier?: number;
  readonly expectedNoiseMultiplier?: number;
  readonly expectedSourceNoiseMultipliers?: Record<string, number>;
}

interface ObservationPayload {
  readonly info?: {
    readonly availableSubscriptions?: readonly SubscriptionOfferRow[];
    readonly expiredSubscriptionIds?: readonly string[];
    readonly adviceReads?: readonly {
      readonly sourceId: string;
      readonly chargedCostCents?: number;
      readonly deliveredLagDays?: number;
    }[];
  };
  readonly alerts?: readonly {
    readonly id: string;
    readonly message: string;
    readonly enablingTool?: string;
  }[];
  readonly catalogues?: {
    readonly subscriptionsEnablingTool?: string;
    readonly subscriptions?: readonly SubscriptionOfferRow[];
  };
}

interface SubscriptionRecordView {
  readonly subscriptionId: string;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  readonly cancelledAt?: { readonly yearIndex: number; readonly day: number };
}

interface ListingPayload {
  readonly subscriptions?: readonly SubscriptionRecordView[];
  readonly expired?: readonly SubscriptionRecordView[];
}

interface CataloguePayload {
  readonly catalogue?: {
    readonly subscriptions?: readonly SubscriptionOfferRow[];
  };
}

interface AdviceSourcesPayload {
  readonly sources?: readonly {
    readonly id: string;
    readonly coveredBySubscription?: boolean;
  }[];
}

interface AdvicePayload {
  readonly costCents?: number;
  readonly lagDays?: number;
  readonly subscriptionWaiver?: boolean;
  readonly observationFidelity?: number;
}

// @lat: [[information-programs#Information, programs, and insurance#Sensors and subscriptions]]
describe('subscription timeliness farmer', () => {
  test('a fresh observation exposes the subscription catalogue and subscribe tool', async () => {
    const session = await sessionFor('1');
    const observation = await invokeTool(session, 'get_observation');
    expect(observation.code).toBe('OK');
    const data = dataOf<ObservationPayload>(observation);
    const offers = data.info?.availableSubscriptions ?? [];
    expect(offers.length).toBe(4);
    for (const offer of offers) {
      expect(offer.enablingTool).toBe('subscribe');
    }
    expect(data.catalogues?.subscriptionsEnablingTool).toBe('subscribe');
    expect(data.catalogues?.subscriptions?.length).toBe(4);
    for (const offer of data.catalogues?.subscriptions ?? []) {
      expect(offer.enablingTool).toBe('subscribe');
    }
    const network = dataOf<CataloguePayload>(
      await invokeTool(session, 'get_info_network'),
    );
    expect(
      (network.catalogue?.subscriptions ?? []).every(
        (offer) => offer.enablingTool === 'subscribe',
      ),
    ).toBe(true);
    const listing = dataOf<CataloguePayload>(
      await invokeTool(session, 'get_subscriptions'),
    );
    expect(
      (listing.catalogue?.subscriptions ?? []).every(
        (offer) => offer.enablingTool === 'subscribe',
      ),
    ).toBe(true);
  });

  test('free sources are not reported as subscription-covered', async () => {
    const session = await sessionFor('1');
    const listing = dataOf<AdviceSourcesPayload>(
      await invokeTool(session, 'get_advice', {}),
    );
    for (const sourceId of [
      'neighbour_coffee',
      'extension_bulletin',
      'farm_lender',
      'equipment_dealer',
    ]) {
      const source = (listing.sources ?? []).find(
        (entry) => entry.id === sourceId,
      );
      expect(source?.coveredBySubscription).toBe(false);
    }
    await invokeTool(session, 'subscribe', { subscriptionId: 'advisory_desk' });
    const covered = dataOf<AdviceSourcesPayload>(
      await invokeTool(session, 'get_advice', {}),
    );
    const lender = (covered.sources ?? []).find(
      (entry) => entry.id === 'farm_lender',
    );
    expect(lender?.coveredBySubscription).toBe(true);
  });

  test('a retained read keeps its charged cost and lag after a later subscription', async () => {
    const session = await sessionFor('1');
    const ask = await invokeTool(session, 'get_advice', {
      source: 'market_analyst',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(ask.code).toBe('OK');
    const askData = dataOf<AdvicePayload>(ask);
    expect(askData.costCents).toBe(50_000);
    expect(askData.lagDays).toBe(1);
    await invokeTool(session, 'subscribe', { subscriptionId: 'market_news' });
    const observation = dataOf<ObservationPayload>(
      await invokeTool(session, 'get_observation'),
    );
    const read = (observation.info?.adviceReads ?? []).find(
      (entry) => entry.sourceId === 'market_analyst',
    );
    expect(read?.chargedCostCents).toBe(50_000);
    expect(read?.deliveredLagDays).toBe(1);
  });

  test('the advisory desk shortens the lender lag it covers', async () => {
    const control = await sessionFor('1');
    const before = await invokeTool(control, 'get_advice', {
      source: 'farm_lender',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(before.code).toBe('OK');
    expect(dataOf<AdvicePayload>(before).lagDays).toBe(2);
    const subscribed = await sessionFor('1');
    const bought = await invokeTool(subscribed, 'subscribe', {
      subscriptionId: 'advisory_desk',
    });
    expect(bought.code).toBe('OK');
    const after = await invokeTool(subscribed, 'get_advice', {
      source: 'farm_lender',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(after.code).toBe('OK');
    expect(dataOf<AdvicePayload>(after).lagDays).toBe(1);
  });

  test('weather advice is accepted, satisfies invariants and weather_premium tightens it', async () => {
    const control = await sessionFor('1');
    const plain = await invokeTool(control, 'get_advice', {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(plain.code).toBe('OK');
    const plainData = dataOf<AdvicePayload>(plain);
    expect(plainData.costCents).toBe(2_000);
    assertStateInvariants(control.run.state);
    const premium = await sessionFor('1');
    const bought = await invokeTool(premium, 'subscribe', {
      subscriptionId: 'weather_premium',
    });
    expect(bought.code).toBe('OK');
    const paid = await invokeTool(premium, 'get_advice', {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(paid.code).toBe('OK');
    const paidData = dataOf<AdvicePayload>(paid);
    expect(paidData.costCents).toBe(0);
    expect(paidData.subscriptionWaiver).toBe(true);
    expect(paidData.observationFidelity).toBeLessThan(
      plainData.observationFidelity as number,
    );
    assertStateInvariants(premium.run.state);
  });

  test('an expired feed appears in the expired list, the observation and one subscribe alert', async () => {
    const session = await sessionFor('1');
    const bought = await invokeTool(session, 'subscribe', {
      subscriptionId: 'weather_premium',
    });
    expect(bought.code).toBe('OK');
    const record =
      session.run.state.extendedSystems?.infoNetwork?.subscriptionRecords?.find(
        (entry) => entry.subscriptionId === 'weather_premium',
      );
    expect(record).toBeDefined();
    if (record === undefined) return;
    const dayAfter =
      record.expiresDay < 365
        ? { yearIndex: record.expiresYearIndex, day: record.expiresDay + 1 }
        : { yearIndex: record.expiresYearIndex + 1, day: 1 };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((dayAfter.yearIndex * 365 + dayAfter.day - 1) * 4),
      },
    };
    const listing = dataOf<ListingPayload>(
      await invokeTool(session, 'get_subscriptions', {}),
    );
    expect(listing.subscriptions).toHaveLength(0);
    expect(
      (listing.expired ?? []).map((entry) => entry.subscriptionId),
    ).toEqual(['weather_premium']);
    const observation = dataOf<ObservationPayload>(
      await invokeTool(session, 'get_observation', {}),
    );
    expect(observation.info?.expiredSubscriptionIds).toContain(
      'weather_premium',
    );
    const expiryAlert = (observation.alerts ?? []).find(
      (alert) => alert.id === 'subscription:expired:weather_premium',
    );
    expect(expiryAlert?.enablingTool).toBe('subscribe');
    expect(expiryAlert?.message).toContain('subscribe');
  });

  test('a feed expiring today is still active and raises no expiry alert', async () => {
    const session = await sessionFor('1');
    const bought = await invokeTool(session, 'subscribe', {
      subscriptionId: 'weather_premium',
    });
    expect(bought.code).toBe('OK');
    const record =
      session.run.state.extendedSystems?.infoNetwork?.subscriptionRecords?.find(
        (entry) => entry.subscriptionId === 'weather_premium',
      );
    expect(record).toBeDefined();
    if (record === undefined) return;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(
          (record.expiresYearIndex * 365 + record.expiresDay - 1) * 4,
        ),
      },
    };
    const listing = dataOf<ListingPayload>(
      await invokeTool(session, 'get_subscriptions', {}),
    );
    expect(listing.subscriptions).toHaveLength(1);
    expect(listing.expired).toHaveLength(0);
    const observation = dataOf<ObservationPayload>(
      await invokeTool(session, 'get_observation', {}),
    );
    expect(observation.info?.expiredSubscriptionIds).toEqual([]);
    expect(
      (observation.alerts ?? []).some(
        (alert) => alert.id === 'subscription:expired:weather_premium',
      ),
    ).toBe(false);
  });

  test('subscription offer projections are coverage-scoped, not combined noise', async () => {
    const plain = await sessionFor('1');
    const plainObservation = dataOf<ObservationPayload>(
      await invokeTool(plain, 'get_observation', {}),
    );
    for (const offer of plainObservation.info?.availableSubscriptions ?? []) {
      expect(offer.expectedNoiseMultiplier).toBe(offer.noiseMultiplier);
    }
    const session = await sessionFor('1');
    await invokeTool(session, 'subscribe', {
      subscriptionId: 'weather_premium',
    });
    const observation = dataOf<ObservationPayload>(
      await invokeTool(session, 'get_observation', {}),
    );
    const market = (observation.info?.availableSubscriptions ?? []).find(
      (offer) => offer.id === 'market_news',
    );
    expect(market?.expectedNoiseMultiplier).toBe(0.65);
    expect(market?.expectedSourceNoiseMultipliers?.['market_analyst']).toBe(
      0.65,
    );
  });

  test('advisory_desk advertises lag and fidelity, not a vacuous fee waiver', async () => {
    const session = await sessionFor('1');
    const listing = dataOf<{
      catalogue?: readonly {
        id: string;
        description?: string;
        coveredSourceIds?: readonly string[];
      }[];
    }>(await invokeTool(session, 'get_subscriptions', {}));
    const desk = (listing.catalogue ?? []).find(
      (offer) => offer.id === 'advisory_desk',
    );
    expect(desk?.coveredSourceIds).toEqual(['farm_lender', 'equipment_dealer']);
    expect(desk?.description ?? '').not.toMatch(/waive/i);
  });
});
