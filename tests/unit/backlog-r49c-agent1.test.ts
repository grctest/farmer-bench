/** Round-49c: field observations publish the stand's selected variety. */
import { describe, expect, test } from 'bun:test';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r49c-agent1]]
const base = await createRun({ seed: 'r49c-variety' });

function stateWithVariety(varietyId: string | undefined): FarmState {
  const state = base.state;
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 8,
      gddTarget: 1400,
      plantingDay: 121,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 10,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    ...(varietyId === undefined ? {} : { varietyId }),
  };
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id ? { ...candidate, cropStand: stand } : candidate,
    ),
  } as FarmState;
}

describe('field variety projection', () => {
  test('publishes the stand varietyId when one is selected', () => {
    const observation = buildObservation(stateWithVariety('corn_pioneer'), {
      navCents: 0,
      seed: 'r49c-variety',
    });
    expect(observation.fields[0]?.crop?.varietyId).toBe('corn_pioneer');
  });

  test('omits varietyId when the stand names no variety', () => {
    const observation = buildObservation(stateWithVariety(undefined), {
      navCents: 0,
      seed: 'r49c-variety',
    });
    expect(observation.fields[0]?.crop?.varietyId).toBeUndefined();
  });
});
