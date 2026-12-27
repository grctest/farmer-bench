/** Round-52 agent-2 sweep: drying batch planner engine fields. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('drying batch planner projection', () => {
  test('publishes bushels out, shrink, fuel litres and fuel cost for the lot', () => {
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
          quantity: 1000,
          moisturePct: 20,
        },
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = (
      observation as {
        storage?: {
          drying?: readonly {
            lotId: string;
            outputQuantityBu?: number;
            shrinkBushels?: number;
            fuelLitres?: number;
            fuelCostCents?: number;
          }[];
        };
      }
    ).storage?.drying?.find((entry) => entry.lotId === lot.id);
    expect(row?.outputQuantityBu).toBeDefined();
    expect(row?.shrinkBushels).toBeGreaterThan(0);
    expect(row?.fuelLitres).toBeGreaterThan(0);
    expect(row?.fuelCostCents).toBeGreaterThan(0);
  });
});
