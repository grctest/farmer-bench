/** Malting N guidance publishes the protein surface and a real seed-lot germination. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#malting-n-guidance]]
describe('malting N guidance', () => {
  test('returns the response surface, rate band and derived germination', async () => {
    const run = await createRun({ seed: 'malting-n-guidance' });
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        inventory: [
          ...run.state.inventory,
          {
            id: 'LOT-SEED-BARLEY',
            productId: 'barley',
            quantity: 100,
            unit: 'bu',
            valueCents: 1000,
            seedLot: {
              lotKey: 'SEED-BARLEY-1',
              germinationPct: 96,
              vigor: 0.92,
              storageCondition: 'climate_controlled',
            },
          },
        ],
      },
    });
    const guidance = await invokeTool(session, 'get_malting_n_guidance', {
      fieldId,
      nitrogenTiming: 'side_dress',
      seedLotId: 'LOT-SEED-BARLEY',
    });
    expect(guidance.code).toBe('OK');
    const data = guidance.data as {
      targetProteinPct: number[];
      responseSurface: { nitrogenRateLbAc: number; proteinPct: number }[];
      rateBandLbAc: { min: number; max: number } | null;
      timingUplifts: Record<string, number>;
      germinationPct: number | null;
    };
    expect(data.targetProteinPct).toEqual([9, 12.5]);
    expect(data.responseSurface.length).toBe(11);
    expect(data.rateBandLbAc).not.toBeNull();
    expect(data.rateBandLbAc?.max).toBeGreaterThan(data.rateBandLbAc?.min ?? 0);
    expect(data.timingUplifts['top_dress']).toBe(1.6);
    expect(data.germinationPct).toBe(96);
  });
});
