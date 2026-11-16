/** Phase 2 §G housing: matrix published, capacity/fence gates, invariants. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  getHousingGuide,
  HOUSING_GUIDE_MATRIX,
  restPaddock,
} from '../../../src/farmbench/engine/housing.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function layerHerd(id: string, head: number): HerdState {
  return {
    id,
    speciesId: 'layer',
    head,
    valueCents: head * 800,
    healthPct: 95,
    housing: 'confined' as const,
  };
}

// @lat: [[unit-engine#Engine unit tests#housing guide matrix]]
describe('housing guide matrix', () => {
  test('six kinds published, all provisional estimates flagged M13-10', () => {
    const guide = getHousingGuide();
    expect(guide.rows).toHaveLength(6);
    for (const row of guide.rows) {
      expect(row.provenance.basis).toBe('estimate');
      expect(row.provenance.review).toBe('M13-10');
    }
    expect(guide.provenance).toEqual({ basis: 'estimate', review: 'M13-10' });
  });

  test('free-range vs indoor layers diverge observably', () => {
    const range = HOUSING_GUIDE_MATRIX.freerange;
    const indoor = HOUSING_GUIDE_MATRIX.confinement;
    // Same species, different economics: premium + health + welfare vs
    // predation + feed; indoor pays ventilation and outbreak mortality.
    expect(range.eggPremiumMultiplier).toBeGreaterThan(
      indoor.eggPremiumMultiplier,
    );
    expect(range.predationTakeSharePerNight).toBeGreaterThan(0);
    expect(indoor.predationTakeSharePerNight).toBe(0);
    expect(range.feedMultiplier).toBeGreaterThan(indoor.feedMultiplier);
    expect(indoor.housingCostCentsPerHeadDay).toBeGreaterThan(0);
    expect(range.housingCostCentsPerHeadDay).toBe(0);
    expect(indoor.diseaseMortalityPerDay).toBeGreaterThan(
      range.diseaseMortalityPerDay,
    );
    expect(range.welfareHousingPoints).toBeGreaterThan(
      indoor.welfareHousingPoints,
    );
  });

  test('get_herd_guide tool publishes the matrix', () => {
    const tool = findTool('get_herd_guide');
    expect(tool).toBeDefined();
    const state = buildStartingState(catalog);
    const result = tool?.invoke(state, { action: 'get_herd_guide' });
    expect(result?.code).toBe('OK');
    const data = result?.data as { rows: readonly unknown[] };
    expect(data.rows).toHaveLength(6);
  });
});

// @lat: [[unit-engine#Engine unit tests#housing tools validate capacity]]
describe('housing tools validate capacity', () => {
  test('create_housing + move_herd; overflow fails HOUSING_FULL', () => {
    const create = findTool('create_housing');
    const move = findTool('move_herd');
    expect(create).toBeDefined();
    expect(move).toBeDefined();
    let state: FarmState = {
      ...buildStartingState(catalog),
      livestock: [layerHerd('H-001', 60), layerHerd('H-002', 60)],
    };
    const created = create?.invoke(state, {
      housingId: 'HSG-RANGE',
      kind: 'freerange',
      capacityHead: 60,
      condition: 90,
    });
    expect(created?.code).toBe('OK');
    state = created?.state ?? state;
    const first = move?.invoke(state, {
      herdId: 'H-001',
      housingId: 'HSG-RANGE',
    });
    expect(first?.code).toBe('OK');
    state = first?.state ?? state;
    const second = move?.invoke(state, {
      herdId: 'H-002',
      housingId: 'HSG-RANGE',
    });
    expect(second?.code).toBe('HOUSING_FULL');
    expect(
      second?.state.livestock.find((herd) => herd.id === 'H-002')?.housingId,
    ).toBeUndefined();
  });

  test('broken fence fails FENCE_DOWN; repair unblocks the move', () => {
    const move = findTool('move_herd');
    const fence = findTool('fence_check');
    const base: FarmState = {
      ...buildStartingState(catalog),
      livestock: [layerHerd('H-001', 60)],
      housings: [
        { id: 'HSG-PAST', kind: 'pasture', capacityHead: 100, condition: 80 },
      ],
      paddocks: [
        {
          id: 'PAD-1',
          acres: 10,
          forageKgHa: 2000,
          restDays: 21,
          fenceOk: false,
        },
      ],
    };
    const blocked = move?.invoke(base, {
      herdId: 'H-001',
      housingId: 'HSG-PAST',
      paddockId: 'PAD-1',
    });
    expect(blocked?.code).toBe('FENCE_DOWN');
    const check = fence?.invoke(base, { paddockId: 'PAD-1' });
    expect(check?.code).toBe('FENCE_DOWN');
    const repaired = fence?.invoke(base, { paddockId: 'PAD-1', repair: true });
    expect(repaired?.code).toBe('OK');
    const state = repaired?.state ?? base;
    const moved = move?.invoke(state, {
      herdId: 'H-001',
      housingId: 'HSG-PAST',
      paddockId: 'PAD-1',
    });
    expect(moved?.code).toBe('OK');
  });

  test('rotate_pasture rests the vacated paddock and resets the destination', () => {
    const rotate = findTool('rotate_pasture');
    const state: FarmState = {
      ...buildStartingState(catalog),
      livestock: [layerHerd('H-001', 20)],
      housings: [
        { id: 'HSG-PAST', kind: 'pasture', capacityHead: 100, condition: 80 },
      ],
      paddocks: [
        {
          id: 'PAD-1',
          acres: 10,
          forageKgHa: 2000,
          restDays: 0,
          fenceOk: true,
          parasiteLoad: 0.4,
        },
        {
          id: 'PAD-2',
          acres: 10,
          forageKgHa: 2500,
          restDays: 30,
          fenceOk: true,
          parasiteLoad: 0.1,
        },
      ],
    };
    const result = rotate?.invoke(state, {
      herdId: 'H-001',
      housingId: 'HSG-PAST',
      fromPaddockId: 'PAD-1',
      toPaddockId: 'PAD-2',
    });
    expect(result?.code).toBe('OK');
    const next = result?.state;
    expect(
      next?.paddocks?.find((paddock) => paddock.id === 'PAD-2')?.restDays,
    ).toBe(0);
    // The vacated paddock rests through grazing's richer restPaddock: the
    // clock advances 7 days, parasites decay exponentially (0.4 * 0.95^7)
    // instead of the old linear dock, residual regrows, and standing cover
    // is preserved (housing carries no ceiling to grow beyond).
    const vacated = next?.paddocks?.find((paddock) => paddock.id === 'PAD-1');
    expect(vacated?.restDays).toBe(7);
    expect(vacated?.parasiteLoad ?? 1).toBeLessThan(0.4);
    expect(vacated?.parasiteLoad ?? 0).toBeGreaterThan(0.05);
    expect(vacated?.parasiteLoad).toBeCloseTo(0.4 * 0.95 ** 7, 3);
    expect(vacated?.residualCm).toBeCloseTo(14, 6);
    expect(vacated?.forageKgHa).toBe(2000);
  });
});

// @lat: [[unit-engine#Engine unit tests#housing invariants]]
describe('housing invariants', () => {
  test('valid housing state passes; legacy state without housing passes', () => {
    const base = buildStartingState(catalog);
    expect(() => assertStateInvariants(base)).not.toThrow();
    const housed: FarmState = {
      ...base,
      livestock: [{ ...layerHerd('H-001', 60), housingId: 'HSG-1' }],
      housings: [
        { id: 'HSG-1', kind: 'confinement', capacityHead: 100, condition: 80 },
      ],
    };
    expect(() => assertStateInvariants(housed)).not.toThrow();
  });

  test('duplicate ids, unknown refs and over-capacity throw', () => {
    const base = buildStartingState(catalog);
    const dup: FarmState = {
      ...base,
      housings: [
        { id: 'HSG-1', kind: 'pen', capacityHead: 10, condition: 80 },
        { id: 'HSG-1', kind: 'pen', capacityHead: 10, condition: 80 },
      ],
    };
    expect(() => assertStateInvariants(dup)).toThrow();
    const unknown: FarmState = {
      ...base,
      livestock: [{ ...layerHerd('H-001', 10), housingId: 'NOPE' }],
      housings: [
        { id: 'HSG-1', kind: 'pen', capacityHead: 100, condition: 80 },
      ],
    };
    expect(() => assertStateInvariants(unknown)).toThrow();
    const over: FarmState = {
      ...base,
      livestock: [{ ...layerHerd('H-001', 60), housingId: 'HSG-1' }],
      housings: [{ id: 'HSG-1', kind: 'pen', capacityHead: 10, condition: 80 }],
    };
    expect(() => assertStateInvariants(over)).toThrow();
  });

  test('rotation rest decays parasite and regrows forage', () => {
    const rested = restPaddock(
      {
        id: 'PAD-1',
        acres: 5,
        forageKgHa: 1000,
        restDays: 0,
        parasiteLoad: 0.5,
      },
      7,
      200,
    );
    expect(rested.restDays).toBe(7);
    expect(rested.parasiteLoad ?? 1).toBeLessThan(0.5);
    expect(rested.forageKgHa).toBe(1200);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(HOUSING_GUIDE_MATRIX).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(getHousingGuide).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(restPaddock).not.toBeAny();
