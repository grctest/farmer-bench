/** Round-159 agent-2 sweep: apiaryHives reads holdCountdown and treatment source. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { apiaryHives } from '../src/game/apiary-plan.ts';

describe('apiary hold and treatment source', () => {
  test('exposes the hold countdown and treatment start tick', () => {
    const context = {
      desks: {
        apiary: {
          hives: [
            {
              colonyId: 'COL-1',
              healthPct: 85,
              population: 20_000,
              honeyKg: 12,
              miteLevel: 0.4,
              withdrawalActive: true,
              inBloom: false,
              miteDynamics: {
                treatmentWindowOpen: false,
                withdrawalUntilTick: 140,
                treatmentStartedAtTick: 80,
              },
              holdCountdown: { holdUntilTick: 140, ticksRemaining: 40 },
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const [hive] = apiaryHives(context);
    expect(hive?.hold).toEqual({ holdUntilTick: 140, ticksRemaining: 40 });
    expect(hive?.mite?.treatmentStartedAtTick).toBe(80);
  });
});
