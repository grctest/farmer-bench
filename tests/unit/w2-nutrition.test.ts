import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  assessCopperPoisoning,
  assessCopperRisk,
  COPPER_RISK_BANDS,
} from '../../src/farmbench/engine/livestock-nutrition.ts';
import {
  gainPerKgFeed,
  herdRationStatus,
} from '../../src/farmbench/engine/livestock-ration.ts';
import {
  conditionTrendIsFalling,
  herdDetailNutritionStatus,
  nutritionShareAlerts,
  publishedCoverDays,
  publishedGrazingDaysAvailable,
  publishedReserveStatus,
  reserveAlerts,
  UNBOUNDED_DAYS_SENTINEL,
} from '../../src/farmbench/engine/livestock-reserves.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#w2-nutrition]]
const catalog = await loadCatalogBundle();
const baseState = buildStartingState(catalog);

function stateWith(herd: {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly feedReserveKg?: number;
  readonly feedReserveValueCents?: number;
  readonly waterReserveL?: number;
  readonly conditionScoreHistory?: readonly number[];
}): FarmState {
  return { ...baseState, livestock: [herd as HerdState] };
}

describe('w2 nutrition regressions', () => {
  test('low feed cover triggers a reserve alert; covered herds do not', () => {
    const low = stateWith({
      id: 'H-LOW',
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 5,
      feedReserveValueCents: 150,
      waterReserveL: 1000,
    });
    const alerts = reserveAlerts(low, {
      feedAlertDays: 3,
      tMinC: 10,
      dailyFeedKgPerHead: 5,
      dailyWaterLPerHead: 30,
    });
    const feedAlert = alerts.find((alert) => alert.id === 'reserve:feed:H-LOW');
    expect(feedAlert).toBeDefined();
    expect(feedAlert?.severity).toBe('high');
    expect(feedAlert?.kind).toBe('event');
    expect(feedAlert?.enablingTool).toBe('manage_livestock');
    expect((feedAlert as { action?: string } | undefined)?.action).toBe('feed');

    const covered = stateWith({
      id: 'H-OK',
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 1000,
      feedReserveValueCents: 30_000,
      waterReserveL: 2_000,
    });
    expect(
      reserveAlerts(covered, {
        feedAlertDays: 3,
        tMinC: 10,
        dailyFeedKgPerHead: 5,
        dailyWaterLPerHead: 30,
      }),
    ).toEqual([]);
  });

  test('frozen water and falling condition raise their own reserve alerts', () => {
    const state = stateWith({
      id: 'H-COLD',
      speciesId: 'sheep',
      head: 10,
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 500,
      conditionScoreHistory: [4, 3.5, 3, 2.5],
    });
    expect(conditionTrendIsFalling([4, 3.5, 3, 2.5])).toBe(true);
    expect(conditionTrendIsFalling([2, 3, 4])).toBe(false);
    const alerts = reserveAlerts(state, {
      tMinC: -10,
      dailyFeedKgPerHead: 5,
      dailyWaterLPerHead: 30,
    });
    const ids = alerts.map((alert) => alert.id);
    expect(ids).toContain('reserve:water-frozen:H-COLD');
    expect(ids).toContain('reserve:condition:H-COLD');
  });

  test('copper risk is a provisional bounded band consistent with the poisoning assessment', () => {
    const toxic = assessCopperRisk({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 10,
      head: 20,
    });
    expect(toxic.provisional).toBe(true);
    expect(toxic.poisoned).toBe(true);
    expect(toxic.band).toBe('severe');
    expect(COPPER_RISK_BANDS).toContain(toxic.band);
    expect(toxic.recommendedProductId).toBe('sheep-mineral');

    const low = assessCopperRisk({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 1,
      head: 100,
    });
    expect(low.band).toBe('low');
    const noDose = assessCopperRisk({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 10,
      head: 0,
    });
    expect(COPPER_RISK_BANDS).toContain(noDose.band);
    expect(noDose.severity).toBeGreaterThanOrEqual(0);
    expect(noDose.severity).toBeLessThanOrEqual(1);

    for (const clean of [
      assessCopperRisk({
        speciesId: 'sheep',
        productId: 'sheep-mineral',
        quantityKg: 10,
        head: 20,
      }),
      assessCopperRisk({
        speciesId: 'swine',
        productId: 'mineral-mix',
        quantityKg: 10,
        head: 20,
      }),
    ]) {
      expect(clean.band).toBe('none');
      expect(clean.poisoned).toBe(false);
      expect(clean.provisional).toBe(true);
      expect(clean.recommendedProductId).toBeNull();
    }

    const poisoning = assessCopperPoisoning({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 10,
      head: 20,
    });
    expect(poisoning.poisoned).toBe(true);
    expect(poisoning.severity).toBe(1);
    expect(poisoning.withdrawalDays).toBe(28);
    expect(poisoning.outcomeTag).toBe('COPPER_TOXICITY');
  });

  test('cover days and grazing days are published through the status helpers', () => {
    expect(publishedCoverDays(100, 10)).toBe(10);
    expect(publishedCoverDays(100, 0)).toBe(UNBOUNDED_DAYS_SENTINEL);

    const status = publishedReserveStatus({
      feedReserveKg: 100,
      feedReserveValueCents: 3000,
      waterReserveL: 1000,
      tMinC: 10,
      dailyFeedKg: 10,
      dailyWaterL: 50,
      head: 5,
      pasture: { acres: 10, forageKgHa: 1000, growthStage: 'peak' },
      utilizationPct: 50,
      dailyForageKgPerAu: 10,
      animalUnitPerHead: 1,
    });
    expect(status.feedDaysRemaining).toBe(2);
    expect(status.waterDaysRemaining).toBe(4);
    expect(status.grazingDaysAvailable).toBe(40.5);
    expect(
      publishedGrazingDaysAvailable(
        { acres: 10, forageKgHa: 1000, growthStage: 'peak' },
        { head: 0, animalUnitPerHead: 1, dailyForageKgPerAu: 10 },
      ),
    ).toBe(UNBOUNDED_DAYS_SENTINEL);
  });

  test('herd ration status publishes completeness and per-herd cover days', () => {
    const status = herdRationStatus({
      herdId: 'H-DAIRY',
      speciesId: 'dairy_cow',
      fedComponents: ['tmr-ration'],
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 1000,
      tMinC: 10,
      dailyFeedKg: 20,
      dailyWaterL: 50,
      head: 5,
      cumulativeGainKg: 40,
      cumulativeFeedKg: 200,
    });
    expect(status.rationComplete).toBe(true);
    expect(status.feedDaysRemaining).toBe(5);
    expect(status.waterDaysRemaining).toBe(4);
    expect(status.gainPerKgFeed).toBe(0.2);
    expect(gainPerKgFeed(10, 0)).toBe(0);

    const incomplete = herdRationStatus({
      herdId: 'H-SWINE',
      speciesId: 'swine',
      fedComponents: ['cattle-grain'],
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 1000,
      tMinC: 10,
      dailyFeedKg: 20,
      dailyWaterL: 50,
      head: 5,
    });
    expect(incomplete.rationComplete).toBe(false);
    expect(incomplete.completeness).toBeLessThan(1);
  });

  test('herd-detail nutrition derives the worst tier and affected head count', () => {
    const status = herdDetailNutritionStatus({
      herdId: 'H-1',
      needs: [
        { id: 'A', feedNeed: 10, waterNeed: 10 },
        { id: 'B', feedNeed: 10, waterNeed: 10 },
        { id: 'C', feedNeed: 10, waterNeed: 10 },
      ],
      usableFeed: 10,
      usableWater: 25,
    });
    expect(status.worstHunger).toBe('starving');
    expect(status.worstThirst).toBe('thirsty');
    expect(status.hungryHeads).toBe(3);
    expect(status.thirstyHeads).toBe(3);
    expect(status.affectedHead).toBe(3);
    expect(status.feedShortfall).toBe(true);
    expect(status.waterShortfall).toBe(true);

    const alerts = nutritionShareAlerts(status);
    expect(alerts.map((alert) => alert.id)).toEqual([
      'nutrition:feed-share:H-1',
      'nutrition:water-share:H-1',
    ]);
    expect(alerts[0]?.severity).toBe('high');
    expect(alerts[1]?.severity).toBe('medium');

    const fed = herdDetailNutritionStatus({
      herdId: 'H-2',
      needs: [{ id: 'A', feedNeed: 10, waterNeed: 10 }],
      usableFeed: 10,
      usableWater: 10,
    });
    expect(fed.worstHunger).toBe('ok');
    expect(fed.worstThirst).toBe('ok');
    expect(fed.affectedHead).toBe(0);
    expect(nutritionShareAlerts(fed)).toEqual([]);
  });

  test('winter ration heats water only from persisted herd or water-ops seams', () => {
    const tool = findTool('get_winter_ration');
    if (tool === undefined) throw new Error('missing get_winter_ration');
    const base = stateWith({
      id: 'H-RATION',
      speciesId: 'sheep',
      head: 20,
      feedReserveKg: 100,
      feedReserveValueCents: 3000,
      waterReserveL: 100,
    });
    const read = (state: FarmState) => {
      const result = tool.invoke(
        state,
        { herdId: 'H-RATION', tMinC: -8 },
        { catalog, seed: 'w2-ration' },
      );
      expect(result.code).toBe('OK');
      return result.data as {
        waterHeated: boolean;
        ration: { frozenWaterFraction: number };
      };
    };
    const unheated = read(base);
    expect(unheated.waterHeated).toBe(false);
    expect(unheated.ration.frozenWaterFraction).toBeGreaterThan(0);

    const herdHeated: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-RATION'
          ? {
              ...herd,
              waterQuality: {
                qualityScore: 1,
                frozenFraction: 0,
                heated: true,
              },
            }
          : herd,
      ),
    };
    const byHerd = read(herdHeated);
    expect(byHerd.waterHeated).toBe(true);
    expect(byHerd.ration.frozenWaterFraction).toBe(0);

    const waterOpsHeated: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        waterOps: {
          frostArms: [],
          troughChecks: [],
          heatedTroughs: ['H-RATION'],
        },
      },
    };
    const byOps = read(waterOpsHeated);
    expect(byOps.waterHeated).toBe(true);
    expect(byOps.ration.frozenWaterFraction).toBe(0);
  });
});
