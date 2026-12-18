import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FISH_CENTS_PER_LB,
  FISH_GRADE_MULTIPLIER,
  fishLotConsumptionBlock,
  sellFish,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

function withLot(
  grade: string,
  overrides: Record<string, unknown> = {},
): FarmState {
  const price = Math.round(
    FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER[grade] ?? 1),
  );
  return {
    ...base,
    inventory: [
      {
        id: `FISH-GRADE-${grade}`,
        productId: 'fish',
        quantity: 10,
        unit: 'lb',
        valueCents: 10 * price,
        grade,
        ...overrides,
      },
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#fish grade C outlet]]
describe('fish grade C outlet', () => {
  test('grade C is saleable at the published discount instead of refused', () => {
    const state = withLot('C');
    const lot = state.inventory[0];
    if (lot === undefined) throw new Error('missing fish lot');
    expect(fishLotConsumptionBlock(lot, state.clock)).toBeNull();
    const sold = sellFish(state, 10, state.clock);
    if (!sold.ok) throw new Error(`grade C refused: ${sold.code}`);
    const cPrice = Math.round(
      FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER['C'] ?? 1),
    );
    expect(sold.revenueCents).toBe(10 * cPrice);
  });

  test('grade A keeps its premium above grade C', () => {
    const a = withLot('A');
    const c = withLot('C');
    const soldA = sellFish(a, 10, a.clock);
    const soldC = sellFish(c, 10, c.clock);
    if (!soldA.ok || !soldC.ok) throw new Error('fish sale refused');
    expect(soldA.revenueCents).toBeGreaterThan(soldC.revenueCents);
  });

  test('an unsound grade C lot is still refused', () => {
    const state = withLot('C', { quarantined: true });
    const lot = state.inventory[0];
    if (lot === undefined) throw new Error('missing fish lot');
    expect(fishLotConsumptionBlock(lot, state.clock)?.code).toBe('UNSOUND_LOT');
    expect(sellFish(state, 10, state.clock)).toMatchObject({
      ok: false,
      code: 'UNSOUND_LOT',
    });
  });

  test('the grade discount table is disclosed by the pond status tool', () => {
    const tool = findTool('get_fish_pond_status');
    if (tool === undefined) throw new Error('get_fish_pond_status missing');
    const result = tool.invoke(base, {}, { catalog });
    const economics = (result.data as Record<string, unknown>)[
      'economics'
    ] as Record<string, unknown>;
    expect(economics['gradeMultipliers']).toEqual(FISH_GRADE_MULTIPLIER);
  });
});
