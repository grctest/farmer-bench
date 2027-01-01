import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  findSource,
  SOURCE_REGISTER,
} from '../src/farmbench/catalog/source-register.ts';
import { advanceCompetitorArenaState } from '../src/farmbench/engine/competitor-arena.ts';
import { createRun, endPhase } from '../src/farmbench/engine/facade.ts';
import {
  FAST_BEARING_PERENNIAL_PROVISIONAL,
  harvestBlock,
  PERENNIAL_PROFILES,
  sellPerennialFruitLot,
} from '../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

const FIELD = 'F-001';
const CONSTANT_ID = FAST_BEARING_PERENNIAL_PROVISIONAL.constantId;
const catalog = await loadCatalogBundle();

function blockState(cropId: 'strawberry' | 'apple'): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  const { cropStand: _stand, ...bare } = field;
  void _stand;
  return {
    ...base,
    clock: { ...base.clock, day: 200 },
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD
        ? {
            ...bare,
            perennialBlock: {
              cropId,
              trainingSystem: 'open_center' as const,
              establishedYearIndex: base.clock.yearIndex,
              establishedDay: 1,
              cropLoadPct: PERENNIAL_PROFILES[cropId].targetCropLoadPct,
              yieldHistory: [],
            },
          }
        : candidate,
    ),
  };
}

function haircutPct(): number {
  const source = findSource(SOURCE_REGISTER, CONSTANT_ID);
  if (source === null || source.tolerancePct === null) {
    throw new TypeError('missing provisional calibration row');
  }
  return source.tolerancePct;
}

// @lat: [[crops#Orchard and perennial husbandry]]
describe('perennial provisional haircut', () => {
  test('the discount authority matches the registered constant', () => {
    expect(CONSTANT_ID).toBe('perennial-fast-bearing-yield-price');
    expect(findSource(SOURCE_REGISTER, CONSTANT_ID)?.confidence).toBe('low');
    expect(haircutPct()).toBe(50);
  });

  test('harvest discounts the provisional band and stamps the constant id', () => {
    const state = blockState('strawberry');
    const harvested = harvestBlock(
      state,
      FIELD,
      state.clock,
      'perennial-provisional',
    );
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) return;
    const data = harvested.data as Record<string, unknown>;
    expect(data['provisionalConstantId']).toBe(CONSTANT_ID);
    expect(data['provisionalHaircutPct']).toBe(haircutPct());
    const undiscounted = data['provisionalUnhaircutValueCents'] as number;
    expect(data['valueCents']).toBe(
      Math.max(1, Math.round(undiscounted * (1 - haircutPct() / 100))),
    );
    expect(data['valueCents']).toBeLessThan(undiscounted);
    const lot = harvested.state.inventory.find(
      (entry) => entry.id === data['lotId'],
    ) as
      | {
          readonly provisional?: boolean;
          readonly provisionalConstantId?: string;
          readonly provisionalHaircutPct?: number;
        }
      | undefined;
    expect(lot?.provisional).toBe(true);
    expect(lot?.provisionalConstantId).toBe(CONSTANT_ID);
    expect(lot?.provisionalHaircutPct).toBe(haircutPct());
  });

  test('sale settles the discounted value and exposes the haircut', () => {
    const state = blockState('strawberry');
    const harvested = harvestBlock(
      state,
      FIELD,
      state.clock,
      'perennial-provisional',
    );
    if (!harvested.ok) throw new TypeError('harvest failed');
    const lotId = harvested.data['lotId'] as string;
    const lot = harvested.state.inventory.find((entry) => entry.id === lotId);
    if (lot === undefined) throw new TypeError('missing lot');
    const sold = sellPerennialFruitLot(harvested.state, lotId, state.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(sold.data.revenueCents).toBe(lot.valueCents);
    expect(sold.data.priceCentsPerUnit).toBe(
      Math.round(lot.valueCents / lot.quantity),
    );
    expect(sold.data.provisional).toBe(true);
    expect(sold.data.provisionalConstantId).toBe(CONSTANT_ID);
    expect(sold.data.provisionalHaircutPct).toBe(haircutPct());
    expect(
      sold.state.finance.cashCents - harvested.state.finance.cashCents,
    ).toBe(lot.valueCents);
  });

  test('the tool surface passes the discount through harvest and sale', () => {
    const harvestTool = findTool('harvest_perennial_block');
    const saleTool = findTool('sell_perennial_fruit');
    if (harvestTool === undefined || saleTool === undefined) {
      throw new TypeError('missing perennial tools');
    }
    const state = blockState('strawberry');
    const harvested = harvestTool.invoke(
      state,
      { fieldId: FIELD },
      {
        seed: 'perennial-provisional',
        catalog,
      },
    );
    expect(harvested.code).toBe('OK');
    const data = harvested.data as Record<string, unknown>;
    expect(data['provisionalHaircutPct']).toBe(haircutPct());
    const sold = saleTool.invoke(harvested.state, {
      lotId: data['lotId'],
    });
    expect(sold.code).toBe('OK');
    expect(
      (sold.data as Record<string, unknown>)['provisionalConstantId'],
    ).toBe(CONSTANT_ID);
  });

  test('the bearing gate and calibrated crops are unchanged', () => {
    const juvenile = blockState('apple');
    expect(harvestBlock(juvenile, FIELD, juvenile.clock)).toEqual({
      ok: false,
      code: 'NOT_BEARING',
    });
    const bearingClock = { ...juvenile.clock, yearIndex: 4 };
    const harvested = harvestBlock(
      juvenile,
      FIELD,
      bearingClock,
      'perennial-provisional',
    );
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) return;
    const data = harvested.data as Record<string, unknown>;
    expect(data['provisional']).toBeUndefined();
    expect(data['provisionalHaircutPct']).toBeUndefined();
    const gradeFactor =
      data['grade'] === 'US No. 1'
        ? 1
        : data['grade'] === 'US No. 2'
          ? 0.85
          : 0.65;
    expect(data['valueCents']).toBe(
      Math.round(
        (data['quantityLb'] as number) *
          PERENNIAL_PROFILES.apple.priceCentsPerLb *
          gradeFactor,
      ),
    );
  });
});

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
describe('competitor arena production tick', () => {
  test('the production tick uses the named arena advance helper', async () => {
    const run = await createRun({ seed: 'perennial-arena' });
    if (run.catalog.competitors === undefined) {
      throw new TypeError('missing competitor catalog');
    }
    const advanced = advanceCompetitorArenaState(
      run.state,
      run.catalog.competitors,
      run.state.clock,
    );
    const ticked = endPhase(run);
    expect(
      (ticked.state.competitors?.competitors ?? []).map((row) => row.navCents),
    ).toEqual(
      (advanced.competitors?.competitors ?? []).map((row) => row.navCents),
    );
    expect(ticked.state.competitors?.lastUpdateDay).toBe(run.state.clock.day);
    const again = advanceCompetitorArenaState(
      ticked.state,
      run.catalog.competitors,
      ticked.state.clock,
    );
    expect(again.competitors?.lastUpdateDay).toBe(
      ticked.state.competitors?.lastUpdateDay,
    );
  });
});
