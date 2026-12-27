/** Round-47b agent-2 sweep: advice-read value/unit projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { adviceTopicUnit } from '../../src/farmbench/engine/market-advice.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('advice read value and unit', () => {
  test('publishes value, error band and the topic unit for a live read', () => {
    expect(adviceTopicUnit('price')).toBe('cents/bu');
    expect(adviceTopicUnit('buyer_reputation')).toBe('score (0-100)');

    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: 10, phase: 'morning' as const, ticks: 36 },
      extendedSystems: {
        ...base.extendedSystems,
        infoNetwork: {
          ...(base.extendedSystems?.infoNetwork ?? {}),
          adviceReads: [
            {
              id: 'advice:test-1',
              sourceId: 'neighbour_coffee',
              topic: 'price',
              subjectId: 'corn',
              value: 512,
              errorBand: 18,
              observedAt: { yearIndex: 0, day: 9 },
              expiresAt: { yearIndex: 0, day: 12 },
            },
          ],
        },
      },
    };
    const observation = buildObservation(state as never, {});
    const info = (
      observation as {
        info?: {
          adviceReads?: readonly {
            value?: number;
            errorBand?: number;
            unit?: string;
          }[];
        };
      }
    ).info;
    const read = info?.adviceReads?.[0];
    expect(read?.value).toBe(512);
    expect(read?.errorBand).toBe(18);
    expect(read?.unit).toBe('cents/bu');
  });
});
