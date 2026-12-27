/** Round-74 agent-2 sweep: harvest lot variety binding projected. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('saleable lot variety binding', () => {
  test('publishes the variety id carried by the stored lot', () => {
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
          varietyId: 'P1234',
        },
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = (
      observation as {
        sales?: {
          saleableLots?: readonly {
            lotId: string;
            varietyId?: string;
          }[];
        };
      }
    ).sales?.saleableLots?.find((entry) => entry.lotId === lot.id);
    expect(row?.varietyId).toBe('P1234');
  });
});
