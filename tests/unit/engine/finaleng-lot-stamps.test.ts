/** Final engine acceptance: combine and forage lots persist their pricing stamps. */
import { describe, expect, test } from 'bun:test';
import {
  combineLossAppliedOnOrder,
  foragePriceFactor,
  harvestToInventory,
  hasCombineLossApplied,
} from '../../../src/farmbench/engine/harvest.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
const grainLot = {
  id: 'L-FINALENG',
  cropId: 'corn',
  harvestedQuantity: 100,
  unit: 'bu',
  valueCentsPerUnit: 460,
  basePriceCentsPerUnit: 460,
};

describe('finaleng combine and forage lot stamps', () => {
  test('combine loss is stamped once and readable from the order and lot', () => {
    const lot = harvestToInventory({ ...grainLot, combineLossApplied: true });
    expect(hasCombineLossApplied(lot)).toBe(true);
    expect(
      combineLossAppliedOnOrder({ effectData: { combineLossApplied: true } }),
    ).toBe(true);
    expect(combineLossAppliedOnOrder({})).toBe(false);
    const plain = harvestToInventory(grainLot);
    expect(hasCombineLossApplied(plain)).toBe(false);
    expect(plain.combineLossApplied).toBeUndefined();
  });

  test('forage pricing is captured on the lot instead of regraded at sale', () => {
    const lot = harvestToInventory({
      ...grainLot,
      forageUse: true,
      forageDaysDelayed: 0,
      forageRainedOn: false,
    });
    expect(lot.foragePriceFactor).toBe(1.08);
    expect(lot.valueCents).toBe(100 * Math.round(460 * 1.08));
    const plain = harvestToInventory(grainLot);
    expect(plain.foragePriceFactor).toBeUndefined();
    expect(plain.valueCents).toBe(100 * 460);
  });

  test('forage factor is bound to cut timing and rain truth', () => {
    expect(foragePriceFactor({ daysDelayed: 0, rainedOn: false })).toBe(1.08);
    expect(foragePriceFactor({ daysDelayed: 2, rainedOn: false })).toBe(0.97);
    expect(foragePriceFactor({ daysDelayed: 0, rainedOn: true })).toBe(0.918);
    expect(foragePriceFactor({ daysDelayed: -5, rainedOn: false })).toBe(1.08);
    expect(() =>
      foragePriceFactor({ daysDelayed: Number.NaN, rainedOn: false }),
    ).toThrow(RangeError);
  });
});
