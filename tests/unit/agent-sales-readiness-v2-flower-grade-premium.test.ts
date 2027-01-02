/** Regression tests for the flower-grade-premium readiness findings (63). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { FLOWER_SALE_UNIT } from '../../src/farmbench/engine/flower-contract.ts';
import { floristDemandCapBunches } from '../../src/farmbench/engine/flower-enterprise.ts';
import {
  lotGradeHoldQuarantineBlock,
  UNSOUND_LOT_GRADES,
} from '../../src/farmbench/engine/food-safety.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { settledLotPriceCents } from '../../src/farmbench/engine/market-sale-paths.ts';
import { createMarketState } from '../../src/farmbench/engine/markets.ts';
import { processHarvestLot } from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function flowerState(
  lots: readonly {
    id: string;
    grade?: string;
    quantity: number;
    productId?: string;
    unit?: string;
  }[],
): FarmState {
  const base = buildStartingState(catalog);
  const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
  return {
    ...cooled,
    market: createMarketState(),
    inventory: [
      ...cooled.inventory,
      ...lots.map((lot) => ({
        id:
          lot.grade === 'cull' || lot.grade === undefined
            ? lot.id
            : `${lot.id}-GRADED`,
        productId: lot.productId ?? 'cut_flowers',
        quantity: lot.quantity,
        unit: lot.unit ?? FLOWER_SALE_UNIT,
        ...(lot.grade === undefined ? {} : { grade: lot.grade }),
        valueCents: lot.quantity * 650,
        storageStructureId: 'flower_cooler',
        ...(lot.grade === 'cull' || lot.grade === undefined
          ? {}
          : {
              gradedAtYearIndex: base.clock.yearIndex,
              gradedAtDay: base.clock.day,
              gradedShelfLifeDays: 7,
              gradedSpoiled: false,
            }),
        storageQuality: {
          handlingClass: 'ornamental',
          ...(lot.grade === undefined
            ? {}
            : {
                flowerQuality: {
                  grade: lot.grade,
                  turgorPct: 92,
                  stemLengthCm: 60,
                  bloomCount: 5,
                  damagePct: 2,
                  initialVaseLifeDays: 7,
                  remainingVaseLifeDays: 7,
                },
              }),
        },
      })),
    ],
  };
}

function invoke(name: string, state: FarmState, args: unknown = {}) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog,
    seed: 'flower-grade-premium-readiness',
  });
}

function dataOf<T>(result: { readonly data: unknown }): T {
  return result.data as T;
}

describe('get_quality_schedule exposes the flower grade ladder and combined quote', () => {
  test('a florist_c lot quotes the standing-scaled, haircut bunch price before sale', () => {
    const state = flowerState([
      { id: 'FL-C', grade: 'florist_c', quantity: 100 },
    ]);
    const result = invoke('get_quality_schedule', state, {
      cropId: 'cut_flowers',
      lotId: 'FL-C-GRADED',
    });
    expect(result.code).toBe('OK');
    const data = dataOf<{
      enablingTool: string;
      flowerGradeOrder: readonly string[];
      flowerGradeLadder: readonly { grade: string; haircutPct: number }[];
      flowerQuote: {
        grade: string;
        gradeDiscountRate: number;
        buyerStanding: number;
        effectivePremiumPct: number;
        netQuoteCentsPerUnit: number;
        saleChannel: string;
        enablingTool: string;
      };
    }>(result);
    expect(data.enablingTool).toBe('sell_direct');
    expect(data.flowerGradeOrder).toEqual([
      'florist_a',
      'florist_b',
      'florist_c',
      'cull',
    ]);
    expect(data.flowerGradeLadder.map((row) => row.haircutPct)).toEqual([
      0, 8, 22, 65,
    ]);
    expect(data.flowerQuote.grade).toBe('florist_c');
    expect(data.flowerQuote.gradeDiscountRate).toBeCloseTo(0.22, 6);
    expect(data.flowerQuote.buyerStanding).toBe(50);
    expect(data.flowerQuote.effectivePremiumPct).toBe(9);
    expect(data.flowerQuote.netQuoteCentsPerUnit).toBe(553);
    expect(data.flowerQuote.saleChannel).toBe('florist_direct');
    expect(data.flowerQuote.enablingTool).toBe('sell_direct');
  });

  test('a grain crop keeps the capture enabling tool and publishes no flower ladder', () => {
    const state = buildStartingState(catalog);
    const result = invoke('get_quality_schedule', state, { cropId: 'corn' });
    const data = dataOf<{
      enablingTool: string;
      flowerGradeLadder?: unknown;
    }>(result);
    expect(data.enablingTool).toBe('sell_spot');
    expect(data.flowerGradeLadder).toBeUndefined();
  });
});

describe('settle_florist_demand matches the direct channel sale contract', () => {
  test('a pure florist_c settlement pays the premium, charges labour and raises standing', () => {
    const state = flowerState([
      { id: 'FL-C', grade: 'florist_c', quantity: 100 },
    ]);
    const result = invoke('settle_florist_demand', state, {
      cropId: 'cut_flowers',
      quantity: 50,
    });
    expect(result.code).toBe('OK');
    const data = dataOf<{
      revenueCents: number;
      labourCents: number;
      standing: number;
      nextStanding: number;
    }>(result);
    expect(data.revenueCents).toBe(50 * 553);
    expect(data.labourCents).toBe(3000);
    expect(data.standing).toBe(50);
    expect(data.nextStanding).toBe(51);
  });

  test('a sold-down lot keeps its earned grade once daily demand is exhausted', () => {
    const cap = floristDemandCapBunches(
      buildStartingState(catalog),
      'cut_flowers',
    );
    const state = flowerState([
      { id: 'FL-C', grade: 'florist_c', quantity: cap + 50 },
    ]);
    const settled = invoke('settle_florist_demand', state, {
      cropId: 'cut_flowers',
      quantity: cap,
    });
    expect(settled.code).toBe('OK');
    const leftover = settled.state.inventory.find(
      (lot) => lot.id === 'FL-C-GRADED',
    );
    expect(leftover?.quantity).toBe(50);
    // The live lot keeps the grade it earned; it is not relabelled cull just
    // because the day's demand was filled.
    expect(leftover?.grade).toBe('florist_c');
    const cullSale = invoke('sell_direct', settled.state, {
      channel: 'flower_cull',
      crop: 'cut_flowers',
      quantity: 50,
      lotId: 'FL-C-GRADED',
    });
    expect(cullSale.code).not.toBe('OK');
  });
});

describe('cull provenance is scoped to ornamental lots', () => {
  test('a cull flower lot sells on flower_cull while a food cull lot stays unsound', () => {
    const state = flowerState([{ id: 'FL-CULL', grade: 'cull', quantity: 50 }]);
    const sale = invoke('sell_direct', state, {
      channel: 'flower_cull',
      crop: 'cut_flowers',
      quantity: 10,
      lotId: 'FL-CULL',
    });
    expect(sale.code).toBe('OK');
    expect(
      dataOf<{ grade: string; priceCentsPerUnit: number }>(sale)
        .priceCentsPerUnit,
    ).toBe(159);
    // The shared unsound grade set still blocks human-consumption outlets.
    expect(UNSOUND_LOT_GRADES.has('cull')).toBe(true);
    expect(
      lotGradeHoldQuarantineBlock(
        {
          id: 'CORN-CULL',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          grade: 'cull',
        },
        state.clock,
      ),
    ).toEqual({ code: 'UNSOUND_LOT', enablingTool: 'dispose_refused_lot' });
  });

  test('a cull flower lot refused at florist_direct leaves state untouched', () => {
    const state = flowerState([
      { id: 'FL-CULL', grade: 'cull', quantity: 100 },
    ]);
    const result = invoke('sell_direct', state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 10,
      lotId: 'FL-CULL',
    });
    expect(result.code).toBe('UNACCEPTED_GRADE');
    const data = dataOf<{
      suggestedChannel?: string;
      enablingTool?: string;
    }>(result);
    expect(data.suggestedChannel).toBe('flower_cull');
    expect(data.enablingTool).toBe('sell_direct');
    expect(result.state).toBe(state);
  });
});

describe('caller grade and price attestations never settle a flower sale', () => {
  test('sell_direct echoes forged grade and price keys and prices the stored grade', () => {
    const state = flowerState([
      { id: 'FL-C', grade: 'florist_c', quantity: 100 },
    ]);
    const result = invoke('sell_direct', state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 50,
      lotId: 'FL-C-GRADED',
      grade: 'florist_a',
      premiumCents: 50000,
      priceCentsPerUnit: 99999,
    });
    expect(result.code).toBe('OK');
    const data = dataOf<{
      grade: string;
      priceCentsPerUnit: number;
      ignoredArgs?: readonly string[];
    }>(result);
    expect(data.grade).toBe('florist_c');
    expect(data.priceCentsPerUnit).toBe(553);
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['grade', 'premiumCents', 'priceCentsPerUnit']),
    );
  });

  test('settle_florist_demand rejects caller attestation keys at the boundary', () => {
    const tool = findTool('settle_florist_demand');
    if (tool === undefined) throw new Error('settle_florist_demand missing');
    const outcome = validateToolArgs(tool, {
      cropId: 'cut_flowers',
      quantity: 50,
      grade: 'florist_a',
      priceCents: 99999,
    });
    expect(outcome.ok).toBe(false);
  });
});

describe('post-harvest grading refuses an unsound flower lot', () => {
  test('grading a grade-less flower lot is refused as UNSOUND_LOT without minting a lot', () => {
    const state = flowerState([{ id: 'FL-U', quantity: 10 }]);
    const result = processHarvestLot(state, 'FL-U', 'hand', state.clock);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected the cull lot to be refused');
    expect(result.code).toBe('UNSOUND_LOT');
    expect(result.data?.['enablingTool']).toBe('dispose_flower_lot');
    expect(
      state.inventory.some(
        (lot) => lot.productId === 'cut_flowers' && lot.id !== 'FL-U',
      ),
    ).toBe(false);
  });
});

describe('lot value cap on the premium flower channel', () => {
  test('a low booked value does not cap the engine-derived premium quote', () => {
    const premium = settledLotPriceCents({
      quantity: 20,
      valueCents: 20 * 10,
      grade: 'florist_b',
      marketPriceCentsPerUnit: 709,
      bookValueIsCostBasisOnly: true,
    });
    expect(premium.priceCentsPerUnit).toBe(Math.round(709 * 0.92));
    // Without the premium-channel exemption the booked value remains a cap.
    const capped = settledLotPriceCents({
      quantity: 20,
      valueCents: 20 * 10,
      grade: 'florist_b',
      marketPriceCentsPerUnit: 709,
    });
    expect(capped.priceCentsPerUnit).toBe(10);
  });
});
