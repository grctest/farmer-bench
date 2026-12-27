/** Round-63b agent-2 sweep: species growth rate / FCR projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('species growth rate', () => {
  test('publishes peak daily gain and feed conversion with the weights', () => {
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
            peakDailyGainKg?: number;
            feedConversionRatio?: number;
          };
        }[];
      }
    ).herds?.find((entry) => entry.id === herd.id);
    expect(row?.speciesWeights?.peakDailyGainKg).toBeGreaterThan(0);
    expect(row?.speciesWeights?.feedConversionRatio).toBeGreaterThan(0);
  });
});
