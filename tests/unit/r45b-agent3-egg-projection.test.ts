/** Round 45b: layer eggs-per-hen and housing egg premium projection. */
import { describe, expect, test } from 'bun:test';
import { herdDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { createRun } from '../../src/farmbench/index.ts';

// @lat: [[unit#Unit test suite#r45b-agent3-egg-projection]]
const base = await createRun({ seed: 'r45b-egg-projection' });

const layerHerd = {
  id: 'H-LAYER-1',
  speciesId: 'layer',
  head: 100,
  valueCents: 0,
  housing: 'range' as const,
  housingId: 'HSG-RANGE',
  poultryCycle: {
    batches: [
      {
        id: 'B-LAY-1',
        kind: 'layers' as const,
        phase: 'laying' as const,
        eggsSet: 100,
        hatched: 100,
        birdCount: 100,
        photoperiodHours: 14,
        placementYearIndex: 0,
        placementDay: 1,
      },
    ],
    incubatorCapacityEggs: 500,
    moltCount: 0,
  },
} as const;

describe('layer egg projection', () => {
  test('publishes eggs per hen per day and the range premium', () => {
    const state = {
      ...base.state,
      clock: { ...base.state.clock, day: 200 },
      housings: [
        {
          id: 'HSG-RANGE',
          kind: 'freerange',
          capacityHead: 1500,
          condition: 100,
        },
      ],
      livestock: [layerHerd],
    } as unknown as typeof base.state;
    const decision = herdDecisionProjection(
      layerHerd as unknown as (typeof base.state.livestock)[number],
      state,
    );
    const eggLay = decision.eggLay as
      | {
          eggsPerHenPerDay?: number;
          eggPremiumMultiplier?: number;
          housingKind?: string;
          housingGradeLabel?: string;
          layMultiplier?: number;
        }
      | undefined;
    expect(eggLay?.layMultiplier).toBeGreaterThan(0);
    expect(eggLay?.eggsPerHenPerDay).toBeCloseTo(
      0.85 * (eggLay?.layMultiplier ?? 0),
      2,
    );
    expect(eggLay?.eggPremiumMultiplier).toBe(1.12);
    expect(eggLay?.housingKind).toBe('freerange');
    expect(eggLay?.housingGradeLabel).toBe('free-range premium');
  });
});
