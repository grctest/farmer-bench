/** Round 104: perennial block plan separates book value and exit value. */
import { describe, expect, test } from 'bun:test';
import { blockPlan } from '../src/game/perennial-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r104-agent3-block-value-split]]
describe('perennial block value lines', () => {
  test('shows book value, exit value and the removal difference', () => {
    const plan = blockPlan(
      {
        id: 'F-1',
        kind: 'perennialBlock',
        fields: {
          cropId: 'apple',
          netBookValueCents: 5_000_000,
          removal_salvageValueCents: 3_500_000,
          removal_removalHaircutCents: 1_500_000,
        },
      },
      100,
    );
    const byLabel = new Map(plan.lines.map((line) => [line.label, line.value]));
    expect(byLabel.get('Book value')).toBe('$50,000.00');
    expect(byLabel.get('Exit value')).toBe('$35,000.00');
    expect(byLabel.get('Removal difference')).toBe('write-down $15,000.00');
  });
});
