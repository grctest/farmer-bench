/** Round-50: perennial block removal salvage/NAV basis/haircut is published. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { perennialBlockView } from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r50-agent1]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';

function blockState(
  resaleValueCents: number,
  fullResaleValueCents: number,
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new TypeError('missing field');
  const { cropStand: _stand, ...bare } = field;
  void _stand;
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD_ID
        ? {
            ...bare,
            perennialBlock: {
              cropId: 'apple' as const,
              trainingSystem: 'open_center' as const,
              establishedYearIndex: base.clock.yearIndex - 3,
              establishedDay: 1,
              cropLoadPct: 65,
              yieldHistory: [],
            },
          }
        : candidate,
    ),
    structures: [
      ...base.structures.filter(
        (structure) => structure.id !== `PERENNIAL-${FIELD_ID}`,
      ),
      {
        id: `PERENNIAL-${FIELD_ID}`,
        name: 'Apple orchard block',
        capacity: 1,
        capacityUnit: 'ac',
        condition: 80,
        resaleValueCents,
        fullResaleValueCents,
      },
    ],
  };
}

describe('perennial block removal projection', () => {
  test('publishes salvage against the carried NAV basis and the haircut', () => {
    const state = blockState(1_800_000, 2_000_000);
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    if (field === undefined) throw new TypeError('missing field');
    const view = perennialBlockView(state, field);
    expect(view?.removal?.salvageValueCents).toBe(1_800_000);
    // The NAV basis is the value computeNav carries: the full-condition
    // basis less the condition write-down, which is the resale value here.
    expect(view?.removal?.navBasisCents).toBe(1_800_000);
    expect(view?.removal?.removalHaircutCents).toBe(0);
  });

  test('omits the removal block when the structure is missing', () => {
    const state = { ...blockState(1_800_000, 1_800_000), structures: [] };
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    if (field === undefined) throw new TypeError('missing field');
    expect(perennialBlockView(state, field)?.removal).toBeUndefined();
  });
});
