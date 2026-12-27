/** Round-35 animals desk sweep: copper dose stamp count is published. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { herdDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('copper dose stamp count', () => {
  test('publishes the dose stamp count against the cap', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('missing starter herd');
    const state = {
      ...base,
      livestock: base.livestock.map((candidate) =>
        candidate.id === herd.id
          ? {
              ...candidate,
              copperDoseStamps: ['lot-1:0-1', 'lot-2:0-2'],
            }
          : candidate,
      ),
    };
    const row = herdDecisionProjection(state.livestock[0] ?? herd, state);
    expect(row.mineral.copper.doseStamps).toBe(2);
    expect(row.mineral.copper.doseStampCap).toBe(16);
  });
});
