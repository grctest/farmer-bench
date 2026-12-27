/** Round-78 agent-2 sweep: wind cap rationale for spray stop. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('spray wind gate', () => {
  test('publishes the crop wind cap, current wind and headroom', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: createCropStand({
            cropId: 'potato',
            baseTempC: 10,
            gddTarget: 1425,
            plantingDay: 60,
            plantingYear: 0,
            populationFactor: 1,
            seedQuality: 1,
            soilClassMultiplier: 1,
            plantingFitness: 1,
            yieldPotentialPerAcre: 200,
            yieldUnit: 'bu',
            valuation: {
              kind: 'annual',
              referencePriceCentsPerUnit: 460,
              harvestCostCentsPerUnit: 92,
              expectedCutsPerYear: 1,
              standLifeYears: 1,
              establishmentCostCentsPerAcre: 0,
            },
          }),
        },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          sprayStop?: {
            windGate?: {
              capMs: number;
              nowMs: number;
              headroomMs: number;
              exceeded: boolean;
            };
          };
        }
      | undefined;
    expect(row?.sprayStop?.windGate?.capMs).toBeGreaterThan(0);
    expect(typeof row?.sprayStop?.windGate?.nowMs).toBe('number');
    expect(typeof row?.sprayStop?.windGate?.headroomMs).toBe('number');
  });
});
