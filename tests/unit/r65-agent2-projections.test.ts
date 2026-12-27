/** Round-65 agent-2 sweep: water-right observation slice. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('water rights observation', () => {
  test('publishes right limits, use and expiry with remaining allocation', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      water: {
        ...(base.water ?? {}),
        rights: [
          {
            id: 'WR-1',
            sourceType: 'well',
            acres: 80,
            annualLimitMl: 50,
            usedMl: 10,
            expiresYearIndex: 3,
          },
        ],
      },
    };
    const observation = buildObservation(state as never, {});
    const right = (
      observation as {
        waterRights?: readonly {
          id: string;
          annualLimitMl: number;
          usedMl: number;
          remainingMl: number;
          expiresYearIndex?: number;
        }[];
      }
    ).waterRights?.find((entry) => entry.id === 'WR-1');
    expect(right?.annualLimitMl).toBe(50);
    expect(right?.usedMl).toBe(10);
    expect(right?.remainingMl).toBe(40);
    expect(right?.expiresYearIndex).toBe(3);
  });
});
