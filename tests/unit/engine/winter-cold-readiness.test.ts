/** Cold-winter environmental-readiness regressions (F-01/F-02/F-03). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  dailyFeedNeedKgPerHead,
  winterRationForHousing,
} from '../../../src/farmbench/engine/grazing.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { herdDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

describe('cold winter readiness', () => {
  test('confinement never implies a heated trough; cold uplift is published', () => {
    const unheated = winterRationForHousing({
      speciesId: 'beef_cow_calf',
      housing: 'confined',
      cropYearDay: 350,
      tMinC: -5,
    });
    expect(unheated.frozenWaterFraction).toBeGreaterThan(0);
    expect(unheated.coldUpliftPct).toBe(12);
    expect(unheated.upliftedFeedKgPerHeadDay).toBeCloseTo(22.4, 6);
    const heated = winterRationForHousing({
      speciesId: 'beef_cow_calf',
      housing: 'confined',
      cropYearDay: 350,
      tMinC: -5,
      waterHeated: true,
    });
    expect(heated.frozenWaterFraction).toBe(0);
    const layer = winterRationForHousing({
      speciesId: 'layer',
      housing: 'confined',
      cropYearDay: 350,
      tMinC: -5,
      baselineFeedKgPerHeadDay: 0.11,
    });
    expect(layer.coldUpliftPct).toBe(20);
    expect(layer.upliftedFeedKgPerHeadDay).toBeCloseTo(0.132, 6);
  });

  test('daily feed need switches to the winter ration and keeps the cold uplift', () => {
    const winter = dailyFeedNeedKgPerHead({
      speciesId: 'beef_cow_calf',
      cropYearDay: 350,
      tMinC: -5,
    });
    expect(winter.dailyKgPerHeadDay).toBeCloseTo(22.4, 6);
    const springFreeze = dailyFeedNeedKgPerHead({
      speciesId: 'beef_cow_calf',
      cropYearDay: 100,
      tMinC: -5,
    });
    expect(springFreeze.winterActive).toBe(false);
    expect(springFreeze.dailyKgPerHeadDay).toBeCloseTo(12 * 1.12, 6);
    const layerFreeze = dailyFeedNeedKgPerHead({
      speciesId: 'layer',
      cropYearDay: 100,
      tMinC: -5,
    });
    expect(layerFreeze.dailyKgPerHeadDay).toBeCloseTo(0.11 * 1.2, 6);
  });

  test('a heated barn herd fed to the winter ration does not starve; freeze persists', () => {
    const system = createLivestockSystem(catalog.animals);
    const clock = { yearIndex: 0, day: 350, phase: 'night' as const, ticks: 1 };
    const state = {
      ...base,
      clock,
      inventory: [
        ...base.inventory,
        {
          id: 'W-HAY',
          productId: 'hay',
          quantity: 10_000,
          unit: 'kg',
          valueCents: 180_000,
        },
        {
          id: 'W-SIL',
          productId: 'silage',
          quantity: 10_000,
          unit: 'kg',
          valueCents: 60_000,
        },
      ],
      livestock: [
        {
          id: 'H-COLD-FED',
          speciesId: 'beef_cow_calf',
          head: 10,
          valueCents: 1_500_000,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          waterReserveL: 2000,
          healthPct: 100,
          productUnits: 0,
          manureKg: 0,
          housing: 'confined' as const,
          shelterKind: 'barn' as const,
          waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
        },
        {
          id: 'H-OPEN-UNHEATED',
          speciesId: 'beef_cow_calf',
          head: 10,
          valueCents: 1_500_000,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          waterReserveL: 2000,
          healthPct: 100,
          productUnits: 0,
          manureKg: 0,
          housing: 'confined' as const,
        },
      ],
    };
    const next = system.run(state, {
      completedClock: clock,
      seed: 'winter-grazing-tick',
    }) as typeof base;
    const fed = next.livestock.find((herd) => herd.id === 'H-COLD-FED');
    expect(fed?.head).toBe(10);
    // F-01: not starved (a starved tick debits a full 2.5 health points).
    expect(fed?.healthPct ?? 0).toBeGreaterThan(99);
    const open = next.livestock.find((herd) => herd.id === 'H-OPEN-UNHEATED');
    expect(open?.waterQuality?.frozenFraction ?? 0).toBeGreaterThan(0);
  });

  test('the observation reports winter winter-ration cover days', () => {
    const clock = { yearIndex: 0, day: 350, phase: 'night' as const, ticks: 1 };
    const herd = {
      id: 'H-COVER',
      speciesId: 'beef_cow_calf',
      head: 10,
      feedReserveKg: 560,
      feedReserveValueCents: 16_800,
      waterReserveL: 2000,
      healthPct: 100,
      housing: 'confined' as const,
    };
    const state = { ...base, clock, livestock: [herd] };
    const projection = herdDecisionProjection(herd, state);
    // 560 kg / (22.4 kg/head/day * 10 head) = 2.5 days, not the flat 9.6.
    expect(projection.nutrition.feedDaysRemaining).toBeCloseTo(2.5, 1);
    expect(projection.nutrition.dailyFeedNeedKgPerDay).toBeCloseTo(22.4, 1);
  });
});
