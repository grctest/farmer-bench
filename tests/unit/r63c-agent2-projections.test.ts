/** Round-63c agent-2 sweep: silo-heating gate thresholds on the storage lot. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('silo heating thresholds', () => {
  test('publishes the gate thresholds alongside the stored grain lot', () => {
    const base = buildStartingState(catalog);
    const lot = base.inventory[0];
    if (lot === undefined) throw new Error('missing starter lot');
    const state = {
      ...base,
      inventory: [
        {
          ...lot,
          productId: 'corn',
          unit: 'bu',
          quantity: 500,
          storageStructureId: 'grain_bin_hopper',
          moisturePct: 18,
        },
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = (
      observation as {
        storage?: {
          lots?: readonly {
            lotId: string;
            siloHeatingThresholds?: {
              moisturePctAbove: number;
              temperatureCAbove: number;
              holdingHoursAbove: number;
            };
          }[];
        };
      }
    ).storage?.lots?.find((entry) => entry.lotId === lot.id);
    expect(row?.siloHeatingThresholds?.moisturePctAbove).toBe(20);
    expect(row?.siloHeatingThresholds?.temperatureCAbove).toBe(20);
    expect(row?.siloHeatingThresholds?.holdingHoursAbove).toBe(24);
  });
});
