/** Round-49c agent-2 sweep: tile-blowout detail projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { repairTileBlowout } from '../../src/farmbench/engine/tile-drainage.ts';

const catalog = await loadCatalogBundle();

describe('tile blowout detail', () => {
  test('forwards the storm detail from the field drainage', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          drainage: {
            acres: field.acres,
            tileInstalled: true,
            tile: null,
            wetSpotFraction: 0.1,
            waterwayFraction: 0.1,
            tileBlowout: true,
            tileBlowoutDetail: {
              cause: 'storm',
              drainageCoefficientBeforeMmPerDay: 10,
              drainageCoefficientAfterMmPerDay: 1.5,
              wetSpotFraction: 0.1,
              repairCostCents: 50_000,
              yearIndex: 0,
              day: 12,
            },
          },
        },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          tileBlowoutDetail?: {
            cause: string;
            drainageCoefficientBeforeMmPerDay: number;
            drainageCoefficientAfterMmPerDay: number;
            repairCostCents: number;
          };
        }
      | undefined;
    expect(row?.tileBlowoutDetail?.cause).toBe('storm');
    expect(row?.tileBlowoutDetail?.drainageCoefficientBeforeMmPerDay).toBe(10);
    expect(row?.tileBlowoutDetail?.drainageCoefficientAfterMmPerDay).toBe(1.5);
    expect(row?.tileBlowoutDetail?.repairCostCents).toBe(50_000);
  });

  test('repair clears the blowout detail', () => {
    const repaired = repairTileBlowout({
      acres: 10,
      tileInstalled: true,
      tile: null,
      wetSpotFraction: 0.1,
      waterwayFraction: 0.1,
      tileBlowout: true,
      tileBlowoutDetail: {
        cause: 'storm',
        drainageCoefficientBeforeMmPerDay: 10,
        drainageCoefficientAfterMmPerDay: 1.5,
        wetSpotFraction: 0.1,
        repairCostCents: 50_000,
        yearIndex: 0,
        day: 12,
      },
    });
    expect(repaired.tileBlowout).toBe(false);
    expect(repaired.tileBlowoutDetail).toBeUndefined();
  });
});
