/** Round-52b agent-2 sweep: species growth weights on the herd observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('species growth weights', () => {
  test('publishes wean and market weights on the herd observation', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('missing starter herd');
    const state = {
      ...base,
      livestock: [{ ...herd, speciesId: 'swine' }, ...base.livestock.slice(1)],
    };
    const observation = buildObservation(state as never, {});
    const row = (
      observation as {
        herds?: readonly {
          id: string;
          speciesWeights?: {
            weanWeightKg?: number;
            marketWeightKg?: number;
            daysToMarket?: number;
          };
        }[];
      }
    ).herds?.find((entry) => entry.id === herd.id);
    expect(row?.speciesWeights?.weanWeightKg).toBe(7);
    expect(row?.speciesWeights?.marketWeightKg).toBe(140);
    expect(row?.speciesWeights?.daysToMarket).toBe(120);
  });
});
