/** Round-47b: apiary drift readout carries the wind it was read against. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { apiaryHives } from '../src/game/apiary-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r47b-agent1]]
describe('apiary drift geometry wind', () => {
  test('reads wind speed and direction from the published drift geometry', () => {
    const [hive] = apiaryHives({
      session: { day: 100, yearIndex: 1 },
      weather: { today: null },
      fields: [],
      records: [],
      desks: {
        apiary: [
          {
            colonyId: 'B-001',
            driftGeometry: {
              placement: 'spray_adjacent',
              nearestTargetDistanceKm: 2,
              exposureFactor: 0.4,
              windMs: 4.5,
              windDirectionDeg: 270,
              basis: 'spray-adjacent siting',
              enablingTool: 'manage_bees',
            },
          },
        ],
      },
    } as unknown as TurnContext);
    expect(hive?.drift?.windMs).toBe(4.5);
    expect(hive?.drift?.windDirectionDeg).toBe(270);
  });

  test('leaves absent wind undefined instead of zero', () => {
    const [hive] = apiaryHives({
      session: { day: 100, yearIndex: 1 },
      weather: { today: null },
      fields: [],
      records: [],
      desks: {
        apiary: [
          {
            colonyId: 'B-001',
            driftGeometry: {
              placement: 'yard',
              nearestTargetDistanceKm: null,
              exposureFactor: 0,
              basis: 'stock-proof siting',
              enablingTool: 'manage_bees',
            },
          },
        ],
      },
    } as unknown as TurnContext);
    expect(hive?.drift?.windMs).toBeUndefined();
  });
});
