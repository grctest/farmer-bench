/** Round-47c agent-2 sweep: stones dockage on the saleable-lot observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('saleable lot stone dockage', () => {
  test('publishes stone dockage share and percent from the harvest report', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      inventory: base.inventory.map((lot, index) =>
        index === 0
          ? {
              ...lot,
              harvestReport: { ...(lot.harvestReport ?? {}), stoneLoad: 2 },
            }
          : lot,
      ),
    };
    const observation = buildObservation(state as never, {});
    const lots = (
      observation as {
        sales?: {
          saleableLots?: readonly {
            stoneLoad?: number | null;
            stoneDockageShare?: number | null;
            stoneDockagePct?: number | null;
          }[];
        };
      }
    ).sales?.saleableLots;
    const lot = lots?.find((row) => row.stoneLoad === 2);
    expect(lot).toBeDefined();
    expect(lot?.stoneDockageShare).toBeCloseTo(0.08);
    expect(lot?.stoneDockagePct).toBeCloseTo(8);
  });
});
