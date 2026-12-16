/** NEW-01: one sheep clip yields exactly one saleable wool outcome. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { shearWool } from '../../../src/farmbench/engine/animal-enterprises.ts';
import { applyWoolClip } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-sheep-shear]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-sheep-shear';
const HERD_ID = 'H-SHEAR';
const CLIP = { grade: 'A', priceCentsPerLb: 113 } as const;

/** Starting state on a deterministic mid-year clock. */
function baseState(): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, yearIndex: 2, day: 100 } };
}

/** Adds one sheep herd with the given overrides. */
function withSheep(
  state: FarmState,
  patch: Partial<HerdState> = {},
): FarmState {
  const herd: HerdState = {
    id: HERD_ID,
    speciesId: 'sheep',
    head: 10,
    valueCents: 250_000,
    healthPct: 95,
    ...patch,
  };
  return { ...state, livestock: [...state.livestock, herd] };
}

/** Every wool lot currently in inventory. */
function woolLots(state: FarmState) {
  return state.inventory.filter((lot) => lot.productId === 'wool');
}

/** Invokes the real collect action for wool on the fixture herd. */
function collectWool(state: FarmState) {
  const tool = findTool('manage_livestock');
  if (tool === undefined) throw new Error('missing manage_livestock tool');
  return tool.invoke(
    state,
    { action: 'collect', herdId: HERD_ID, product: 'wool' },
    { catalog, seed: SEED },
  );
}

/** Invokes the real husbandry shear task on the fixture herd. */
function husbandryShear(state: FarmState) {
  const tool = findTool('husbandry_task');
  if (tool === undefined) throw new Error('missing husbandry_task tool');
  return tool.invoke(
    state,
    { herdId: HERD_ID, task: 'shear' },
    { catalog, seed: SEED },
  );
}

describe('sheep clip produces one wool asset', () => {
  test('shearing mints one lot and consumes the bucket', () => {
    const state = withSheep(baseState(), {
      productUnits: 12,
      productUnitsByProductId: { wool: 12 },
    });
    const before = woolLots(state);
    const result = applyWoolClip(state, HERD_ID, state.clock, CLIP);
    expect(result.code).toBe('OK');
    expect(result.woolLb).toBe(80);
    expect(result.lotId).toBe('WOOL-2-H-SHEAR');
    expect(result.grade).toBe('A');
    expect(result.valueCents).toBe(80 * 113);

    const after = woolLots(result.state);
    expect(after).toHaveLength(before.length + 1);
    expect(after[after.length - 1]).toMatchObject({
      id: 'WOOL-2-H-SHEAR',
      productId: 'wool',
      quantity: 80,
      unit: 'lb',
      valueCents: 80 * 113,
      grade: 'A',
    });

    const herd = result.state.livestock.find(
      (candidate) => candidate.id === HERD_ID,
    );
    expect(herd?.woolLastShearYearIndex).toBe(2);
    expect(herd?.productUnits ?? 0).toBe(0);
    expect(herd?.productUnitsByProductId?.['wool'] ?? 0).toBe(0);

    // The clip is already a lot: collecting must not mint a second one.
    const collected = collectWool(result.state);
    expect(collected.code).toBe('INSUFFICIENT_INVENTORY');
    expect(woolLots(collected.state)).toHaveLength(after.length);
  });

  test('a repeated shear in the same cycle adds nothing', () => {
    const state = withSheep(baseState());
    const first = applyWoolClip(state, HERD_ID, state.clock, CLIP);
    expect(first.code).toBe('OK');
    const lotsAfterFirst = woolLots(first.state).length;

    // Nightly accrual may refill the bucket between calls; the persisted
    // guard must still reject the replay and leave that accrual untouched.
    const refilled: FarmState = {
      ...first.state,
      livestock: first.state.livestock.map((herd) =>
        herd.id === HERD_ID
          ? { ...herd, productUnits: 5, productUnitsByProductId: { wool: 5 } }
          : herd,
      ),
    };
    const second = applyWoolClip(refilled, HERD_ID, state.clock, CLIP);
    expect(second.code).toBe('ALREADY_SHEARED');
    expect(second.woolLb).toBe(0);
    expect(second.state).toBe(refilled);
    expect(woolLots(second.state)).toHaveLength(lotsAfterFirst);
    const herd = second.state.livestock.find(
      (candidate) => candidate.id === HERD_ID,
    );
    expect(herd?.productUnits).toBe(5);
    expect(herd?.productUnitsByProductId?.['wool']).toBe(5);
  });

  test('a pre-existing year lot blocks the replay', () => {
    const base = withSheep(baseState());
    const legacy: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'WOOL-2-H-SHEAR',
          productId: 'wool',
          quantity: 80,
          unit: 'lb',
          valueCents: 80 * 113,
          grade: 'A',
        },
      ],
    };
    const replay = applyWoolClip(legacy, HERD_ID, legacy.clock, CLIP);
    expect(replay.code).toBe('ALREADY_SHEARED');
    expect(woolLots(replay.state)).toHaveLength(woolLots(legacy).length);
  });

  test('unshorn flocks still collect nightly accrual once', () => {
    const state = withSheep(baseState(), {
      productUnits: 12,
      productUnitsByProductId: { wool: 12 },
    });
    const collected = collectWool(state);
    expect(collected.code).toBe('OK');
    expect(woolLots(collected.state)).toHaveLength(woolLots(state).length + 1);
    const herd = collected.state.livestock.find(
      (candidate) => candidate.id === HERD_ID,
    );
    expect(herd?.productUnits ?? 0).toBe(0);
    expect(collectWool(collected.state).code).toBe('INSUFFICIENT_INVENTORY');
  });
});

describe('both shear producers share one clip authority', () => {
  test('husbandry shear mints one lot and leaves nothing to collect', () => {
    const state = withSheep(baseState());
    const before = woolLots(state);
    const shorn = husbandryShear(state);
    expect(shorn.code).toBe('OK');
    expect((shorn.data as { woolLb?: number }).woolLb).toBe(80);
    const after = woolLots(shorn.state);
    expect(after).toHaveLength(before.length + 1);
    expect(after[after.length - 1]?.id).toBe('WOOL-2-H-SHEAR');
    const herd = shorn.state.livestock.find(
      (candidate) => candidate.id === HERD_ID,
    );
    expect(herd?.woolLastShearYearIndex).toBe(2);
    expect(collectWool(shorn.state).code).toBe('INSUFFICIENT_INVENTORY');

    const again = husbandryShear(shorn.state);
    expect((again.data as { woolLb?: number }).woolLb).toBeUndefined();
    expect(woolLots(again.state)).toHaveLength(after.length);
  });

  test('shear_wool mints one lot and leaves nothing to collect', () => {
    const state = withSheep(baseState());
    const before = woolLots(state);
    const shorn = shearWool(state, HERD_ID, state.clock);
    expect(shorn.ok).toBe(true);
    if (!shorn.ok) return;
    expect(shorn.quantity).toBe(80);
    expect(woolLots(shorn.state)).toHaveLength(before.length + 1);
    expect(collectWool(shorn.state).code).toBe('INSUFFICIENT_INVENTORY');

    const again = shearWool(shorn.state, HERD_ID, state.clock);
    expect(again.ok).toBe(false);
    if (again.ok) return;
    expect(again.code).toBe('ALREADY_SHEARED');
  });
});
