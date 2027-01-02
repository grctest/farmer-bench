/** Regression tests for the flower-holiday-demand readiness findings (64). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../../src/farmbench/core/calendar.ts';
import { advanceStoredCropQuality } from '../../src/farmbench/engine/crop-quality.ts';
import { FLOWER_SALE_UNIT } from '../../src/farmbench/engine/flower-contract.ts';
import {
  floristDemandCapBunches,
  settleFloristDemand,
} from '../../src/farmbench/engine/flower-enterprise.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { MARKET_REPORTS } from '../../src/farmbench/engine/market-rhythm.ts';
import {
  DEFAULT_PRICE_PROFILES,
  seasonalMarketFactor,
} from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function flowerState(quantity: number, graded = true): FarmState {
  const base = buildStartingState(catalog);
  const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
  return {
    ...cooled,
    inventory: [
      ...cooled.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      {
        id: graded ? 'FL-HOLIDAY-GRADED' : 'FL-HOLIDAY',
        productId: 'cut_flowers',
        quantity,
        unit: FLOWER_SALE_UNIT,
        valueCents: quantity * 650,
        grade: 'florist_a',
        ...(graded
          ? {
              gradedAtYearIndex: base.clock.yearIndex,
              gradedAtDay: base.clock.day,
              gradedShelfLifeDays: 7,
              gradedSpoiled: false,
            }
          : {}),
        storageStructureId: 'flower_cooler',
        storageQuality: {
          handlingClass: 'ornamental',
          storedYearIndex: base.clock.yearIndex,
          storedDay: base.clock.day,
          flowerQuality: {
            grade: 'florist_a',
            turgorPct: 95,
            stemLengthCm: 55,
            bloomCount: 5,
            damagePct: 5,
            initialVaseLifeDays: 7,
            remainingVaseLifeDays: 7,
          },
        },
      },
    ],
  };
}

function invoke(name: string, state: FarmState, args: unknown = {}) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, { catalog });
}

describe('F2 — a partial demand settlement retains the leftover grade and scales its value', () => {
  test('selling 50 of 300 bunches keeps 250 florist_a bunches at scaled book value', () => {
    const state = flowerState(300);
    const settled = invoke('settle_florist_demand', state, {
      cropId: 'cut_flowers',
      quantity: 50,
    });
    expect(settled.code).toBe('OK');
    const leftover = settled.state.inventory.find(
      (lot) => lot.id === 'FL-HOLIDAY-GRADED',
    );
    expect(leftover?.quantity).toBe(250);
    expect(leftover?.grade).toBe('florist_a');
    expect(leftover?.valueCents).toBe(162_500);
    expect((settled.data as { culledBunches: number }).culledBunches).toBe(0);
  });
});

describe('F3/F8 — the catalog flower profile puts a visible pulse inside the cut window', () => {
  test('cut_flowers peak day sits inside the June-September cut window', () => {
    const profile = DEFAULT_PRICE_PROFILES['cut_flowers'];
    const windowStart = runDayFromCalendarDate(6, 1);
    const windowEnd = runDayFromCalendarDate(9, 20);
    expect(profile?.preHarvestPeakDay).toBeGreaterThanOrEqual(windowStart);
    expect(profile?.preHarvestPeakDay).toBeLessThanOrEqual(windowEnd);
    expect(profile?.harvestPeakDay).toBeGreaterThanOrEqual(windowStart);
    expect(profile?.harvestPeakDay).toBeLessThanOrEqual(windowEnd);
    const peakDay = profile?.preHarvestPeakDay ?? 0;
    expect(seasonalMarketFactor('cut_flowers', peakDay)).toBeGreaterThan(1.08);
  });

  test('the live state profile is catalog-backed and carries per-crop volatility', () => {
    const state = buildStartingState(catalog);
    const profile = state.market?.priceProfiles?.['cut_flowers'];
    expect(profile?.volatility).toBe(0.012);
    expect(profile?.preHarvestPeakDay).toBe(126);
    expect(profile?.harvestPeakDay).toBe(204);
    expect(state.market?.priceProvenance?.['cut_flowers']?.sourceId).toBe(
      'crop-base-price-cut_flowers',
    );
  });

  test('a flower market report row exists in the report rhythm', () => {
    expect(
      MARKET_REPORTS.some(
        (report) =>
          report.crops.includes('cut_flowers') &&
          report.crops.includes('sunflower_flowers'),
      ),
    ).toBe(true);
  });
});

describe('F9 — a vase-life downgrade writes the grade haircut into book value', () => {
  test('a 30-night decay to cull writes the cull haircut into valueCents', () => {
    const base = flowerState(300, false);
    const held = invoke('manage_storage', base, {
      action: 'hold_flowers',
      lotId: 'FL-HOLIDAY',
    });
    expect(held.code).toBe('OK');
    let clock = held.state.clock;
    let inventory = held.state.inventory;
    for (let night = 0; night < 30; night += 1) {
      clock = {
        ...clock,
        day: clock.day + 1,
        phase: 'night' as const,
      };
      inventory = [
        ...advanceStoredCropQuality(inventory, clock, held.state.structures, {
          ...held.state,
          clock,
        }),
      ];
    }
    const decayed = inventory.find((lot) => lot.id === 'FL-HOLIDAY');
    expect(decayed?.grade).toBe('cull');
    expect(decayed?.quantity).toBeGreaterThan(0);
    const perBunch = (decayed?.valueCents ?? 0) / (decayed?.quantity ?? 1);
    expect(perBunch).toBeGreaterThan(220);
    expect(perBunch).toBeLessThan(235);
  });
});

describe('F4 — florist demand headroom is scoped to the crop day', () => {
  test('a second day carries its own headroom and can settle again', () => {
    const state = flowerState(300);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const first = settleFloristDemand(state, 'cut_flowers', 50);
    expect(first.ok).toBe(true);
    expect(first.data.headroomBunches).toBe(cap - 50);
    const nextDay: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: first.state.clock.day + 1 },
    };
    const second = settleFloristDemand(nextDay, 'cut_flowers', 50);
    expect(second.ok).toBe(true);
  });
});
