/** Round-143 agent-2 sweep: per-field drydown series on the harvest explain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function cornState() {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starter field');
  const stand = createCropStand({
    cropId: 'corn',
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
  });
  return {
    ...base,
    fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
  };
}

describe('field drydown series', () => {
  test('publishes today moisture, equilibrium, safe band and a series', () => {
    const observation = buildObservation(cornState() as never, {});
    const drydown = (
      observation.fields[0] as
        | {
            explain?: {
              drydown?: {
                todayMoisturePct: number;
                equilibriumPct: number;
                drydownPctPerDay?: number;
                safeStorageMinPct?: number;
                safeStorageMaxPct?: number;
                series: readonly {
                  dayOffset: number;
                  moisturePct: number;
                }[];
              };
            };
          }
        | undefined
    )?.explain?.drydown;
    expect(drydown).toBeDefined();
    expect(typeof drydown?.todayMoisturePct).toBe('number');
    expect(typeof drydown?.equilibriumPct).toBe('number');
    expect(drydown?.safeStorageMaxPct).toBeGreaterThan(0);
    expect(drydown?.series.length).toBe(8);
    expect(drydown?.series[0]?.dayOffset).toBe(0);
    expect(drydown?.series[7]?.dayOffset).toBe(7);
  });

  test('omits the drydown series without a planted stand', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation(base, {});
    const drydown = (
      observation.fields[0] as
        | { explain?: { drydown?: unknown } }
        | undefined
    )?.explain?.drydown;
    expect(drydown).toBeUndefined();
  });
});
