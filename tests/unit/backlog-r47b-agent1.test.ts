/** Round-47b: apiary drift geometry publishes today's wind. */
import { describe, expect, test } from 'bun:test';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r47b-agent1]]
const base = await createRun({ seed: 'r47b-apiary-wind' });

describe('apiary drift geometry wind', () => {
  test('publishes wind speed and direction beside the exposure factor', () => {
    const state = {
      ...base.state,
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 90,
            population: 20_000,
            honeyKg: 12,
            miteLevel: 0.1,
          },
          valueCents: 50_000,
          placement: 'spray_adjacent',
        },
      ],
    } as unknown as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r47b-apiary-wind',
    });
    const drift = observation.apiary?.[0]?.driftGeometry;
    expect(drift).toBeDefined();
    expect(typeof drift?.windMs).toBe('number');
    expect(typeof drift?.windDirectionDeg).toBe('number');
    expect(drift?.exposureFactor).toBeGreaterThanOrEqual(0);
  });
});
