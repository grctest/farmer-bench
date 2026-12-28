/** Round-369c agent-2 sweep: subscriptions carry a freshness chip from their published days left. */
import { describe, expect, test } from 'bun:test';
import { subscriptionFreshness } from '../src/game/sensor-plan.ts';

describe('subscription freshness', () => {
  test('bands a subscription as fresh, expiring, expired or unknown', () => {
    expect(
      subscriptionFreshness({ id: 's1', active: true, daysLeft: 30 }),
    ).toBe('fresh');
    expect(
      subscriptionFreshness({ id: 's2', active: true, daysLeft: 5 }),
    ).toBe('expiring');
    expect(
      subscriptionFreshness({ id: 's3', active: false, daysLeft: 5 }),
    ).toBe('expired');
    expect(subscriptionFreshness({ id: 's4', active: true })).toBe('unknown');
  });
});
