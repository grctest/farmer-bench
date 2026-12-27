/** Round 106: perennial block plan adds a Year N of M maturity timeline. */
import { describe, expect, test } from 'bun:test';
import { blockPlan } from '../src/game/perennial-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r106-agent3-block-maturity]]
describe('perennial maturity timeline', () => {
  test('renders the current age against the bearing age', () => {
    const plan = blockPlan(
      {
        id: 'F-1',
        kind: 'perennialBlock',
        fields: {
          cropId: 'apple',
          ageYears: 2,
          yearsToBearing: 2,
        },
      },
      100,
    );
    expect(
      plan.lines.find((line) => line.label === 'Maturity timeline')?.value,
    ).toBe('Year 2 of 4');
  });
});
