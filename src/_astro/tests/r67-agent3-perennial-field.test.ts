/** Round 67: perennial-block crop fallback on the farm board field tile. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { buildFarmView } from '../src/game/view-model.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r67-agent3-perennial-field]]
function farmContext(fields: readonly unknown[]): TurnContext {
  return {
    session: {
      day: 12,
      yearIndex: 1,
      horizonDays: 365,
      phase: 'day',
      roundsLeft: 2,
    },
    finance: { cashCents: 100_000, debtCents: 0 },
    weather: { today: null },
    fields,
    herds: [],
    housings: [],
  } as unknown as TurnContext;
}

describe('perennial field tiles', () => {
  test('reads the nested perennialBlock crop instead of drawing fallow', () => {
    const view = buildFarmView(
      farmContext([
        {
          fieldId: 'F-VINE',
          perennialBlock: { cropId: 'vineyard', ageYears: 3 },
        },
      ]),
    );
    expect(view?.fields[0]?.crop).toBe('vineyard');
  });
});
