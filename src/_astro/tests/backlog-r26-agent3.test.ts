import { describe, expect, test } from 'bun:test';
import { fieldHintFor } from '../src/game/action-fields.ts';
import { actionHint } from '../src/game/hints.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r26-agent3]]
describe('blank-day defaults on the market forms', () => {
  test('a blank delivery day says the position expires at the next Night', () => {
    const hint = fieldHintFor('buy_futures', 'deliveryDay');
    expect(hint?.blankBehavior).toContain('90 days ahead');
    expect(hint?.hint).toContain('expires');
  });

  test('a blank limit-order expiry says the order expires at the next Night', () => {
    const hint = fieldHintFor('place_limit_order', 'expiresDay');
    expect(hint?.blankBehavior).toContain('today');
    expect(hint?.hint).toContain('stops working');
  });
});

describe('hire-worker hint', () => {
  test('does not point at a wage-band surface that does not exist', () => {
    const hint = actionHint({ id: 'hire-worker', toolName: 'hire_worker' });
    expect(hint).toBeDefined();
    expect(hint ?? '').not.toContain('Check the wage band first');
    expect(hint ?? '').toContain('going band');
  });
});
