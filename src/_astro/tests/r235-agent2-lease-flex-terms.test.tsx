/** Round-235 agent-2 sweep: lease plan prints the published flex trigger and share terms. */
import { describe, expect, test } from 'bun:test';
import { leasePlan } from '../src/game/lease-plan.ts';

describe('lease flex terms line', () => {
  test('prints the flex trigger and share as a terms line', () => {
    const plan = leasePlan({
      lease: {
        id: 'L-1',
        kind: 'lease',
        fields: { flexTriggerPriceCents: 50_000, flexSharePct: 25 },
      },
    });
    const flex = plan.lines.find((line) => line.label === 'Flex terms');
    expect(flex).toBeDefined();
    expect(flex?.value).toContain('$500.00');
    expect(flex?.value).toContain('25');
  });
});
