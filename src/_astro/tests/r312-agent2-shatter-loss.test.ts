/** Round-312 agent-2 sweep: harvest readiness names the grain-set shatter loss. */
import { describe, expect, test } from 'bun:test';
import { harvestReadiness } from '../src/game/crop-plan.ts';

describe('harvest readiness shatter loss', () => {
  test('publishes the shatter-loss share from the explain block', () => {
    const readiness = harvestReadiness({
      explain: {
        yieldLimiters: [
          {
            factor: 'shatter-loss',
            magnitudePct: 4.5,
            source: 'crop-completion-harvest.ts#harvestShatterFactor',
          },
        ],
      },
    });
    expect(readiness.shatterLossPct).toBe(4.5);
    expect(
      readiness.reasons.some((reason) => reason.startsWith('Grain-set shatter')),
    ).toBe(true);
  });

  test('stays absent when no shatter limiter is published', () => {
    const readiness = harvestReadiness({
      explain: { yieldLimiters: [] },
    });
    expect(readiness.shatterLossPct).toBeUndefined();
  });
});
