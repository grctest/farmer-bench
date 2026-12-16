/** Harvest grade floors, root holding notices, tuber pollination and winter-wheat horizon regressions. */
import { describe, expect, test } from 'bun:test';
import { cropCalendarWindow } from '../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  pollinationFactor,
  pollinationSensitivity,
} from '../src/farmbench/engine/bees.ts';
import { initialClock } from '../src/farmbench/engine/clock.ts';
import {
  grainTestWeightBand,
  harvestGradeForCrop,
  rootHoldingAlerts,
  rootHoldingWindowStatus,
  UNPUBLISHED_HOLDING_WINDOW,
} from '../src/farmbench/engine/crop-quality.ts';
import { harvestGrade } from '../src/farmbench/engine/harvest.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { requiredHarvestHorizonDays } from '../src/farmbench/engine/run-config.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { SPECIALTY_PROGRAMME_TERMS } from '../src/farmbench/engine/specialty-contracts.ts';
import type { InventoryLotState } from '../src/farmbench/engine/state/types.ts';
import { createHarvestWorkOrder } from '../src/farmbench/tools/registry-work-order-harvest.ts';

// @lat: [[unit-root#Top-level tests#crop-harvest-quality]]
const bundle = await loadCatalogBundle();

describe('per-crop top-grade test-weight floor', () => {
  test('low-band crops reach US No. 1 at their band max and keep the light dock', () => {
    const oats = grainTestWeightBand('oats', 1);
    const sunflower = grainTestWeightBand('sunflower', 1);
    const sorghum = grainTestWeightBand('sorghum', 1);
    expect(oats.topGradeFloorLbPerBu).toBe(32);
    expect(sunflower.topGradeFloorLbPerBu).toBe(32);
    expect(sorghum.topGradeFloorLbPerBu).toBe(56);

    expect(
      harvestGrade(
        13,
        oats.topGradeFloorLbPerBu,
        15.5,
        oats.minTestWeightLbPerBu,
        oats.topGradeFloorLbPerBu,
      ),
    ).toBe('US No. 1');
    expect(
      harvestGrade(
        13,
        31,
        15.5,
        oats.minTestWeightLbPerBu,
        oats.topGradeFloorLbPerBu,
      ),
    ).toBe('US No. 2');
    expect(
      harvestGrade(
        13,
        29,
        15.5,
        oats.minTestWeightLbPerBu,
        oats.topGradeFloorLbPerBu,
      ),
    ).toBe('light test weight');

    expect(
      harvestGradeForCrop({
        cropId: 'oats',
        moisturePct: 13,
        testWeightLbPerBu: oats.topGradeFloorLbPerBu,
        gradeCeilingPct: 15.5,
        minTestWeightLbPerBu: oats.minTestWeightLbPerBu,
      }),
    ).toBe('US No. 1');
  });

  test('default grading and normal-weight crops keep the legacy 58 floor', () => {
    expect(harvestGrade(13, 58)).toBe('US No. 1');
    expect(harvestGrade(13, 57.9)).toBe('US No. 2');
    expect(grainTestWeightBand('corn', 1).topGradeFloorLbPerBu).toBe(56);
    expect(
      harvestGradeForCrop({
        cropId: 'soybean',
        moisturePct: 13,
        testWeightLbPerBu: 60,
        gradeCeilingPct: 15.5,
        minTestWeightLbPerBu: 58,
      }),
    ).toBe('US No. 1');
  });
});

describe('root holding-window disclosure', () => {
  test('a root lot without a catalog profile publishes UNPUBLISHED_HOLDING_WINDOW', () => {
    const lot = {
      id: 'L-ROOT-UNPUBLISHED',
      productId: 'sugar_beet_unpublished',
      quantity: 10,
      unit: 'cwt',
      valueCents: 10_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'sugar_beet_unpublished',
        handlingClass: 'root',
        storedYearIndex: 0,
        storedDay: 1,
      },
    } as unknown as InventoryLotState;
    const clock = { ...initialClock(), day: 60 };
    const status = rootHoldingWindowStatus(lot, clock);
    expect(status.unpublishedWindow).toBe(true);
    expect(status.code).toBe(UNPUBLISHED_HOLDING_WINDOW);
    const alerts = rootHoldingAlerts([lot], clock);
    expect(alerts[0]?.code).toBe(UNPUBLISHED_HOLDING_WINDOW);
    expect(alerts[0]?.enablingTool).toBe('sell_spot');

    const published = rootHoldingWindowStatus(
      { ...lot, productId: 'sugar_beet' },
      clock,
    );
    expect(published.unpublishedWindow).toBe(false);
    expect(published.code).toBeUndefined();
  });
});

describe('tuber pollination has no hidden boosted multiplier', () => {
  test('potato publishes no pollination effect and settles a neutral factor', () => {
    const potato = bundle.crops.crops.find((crop) => crop.id === 'potato');
    expect(potato?.pollination_effect).toBeNull();
    expect(pollinationSensitivity('potato')).toBe(0);
    expect(
      pollinationFactor({
        cropId: 'potato',
        effectiveHives: 100,
        acres: 1,
        forageWeather: 1,
      }),
    ).toBe(1);
    expect(pollinationSensitivity('canola')).toBe(0.5);
  });
});

describe('winter-wheat harvest horizon', () => {
  function wheatState(yearIndex: number, day: number) {
    const base = buildStartingState(bundle);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 250,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 80,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 600,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    return {
      ...base,
      clock: { ...base.clock, yearIndex, day },
      workOrders: [],
      fields: [
        {
          ...field,
          trafficable: true,
          cropStand: {
            ...stand,
            stage: 'mature' as const,
            gddAccrued: 1000,
            cumulativeQuality: 0.8,
            dailyQuality: 0.8,
            biologicalYieldPerAcre: 80,
          },
        },
        ...base.fields.slice(1),
      ],
    };
  }

  test('publishes a 730-day requirement and refuses the 365-day run', () => {
    expect(requiredHarvestHorizonDays('winter_wheat')).toBe(730);
    const wheat = bundle.crops.crops.find((crop) => crop.id === 'winter_wheat');
    if (wheat?.harvest.kind !== 'date_range') {
      throw new Error('missing winter-wheat harvest window');
    }
    const window = cropCalendarWindow(
      wheat.harvest.window,
      wheat.harvest.year_offset,
    );
    const day = window.startDay + 1;
    const short = createHarvestWorkOrder(
      wheatState(0, day),
      { fieldId: buildStartingState(bundle).fields[0]?.id },
      { catalog: bundle },
    );
    expect(short.code).toBe('OUTSIDE_HARVEST_WINDOW');
    expect(
      (short.data as { requiredHorizonDays?: number }).requiredHorizonDays,
    ).toBe(730);
  });

  test('a long horizon reaches the published harvest window', () => {
    const wheat = bundle.crops.crops.find((crop) => crop.id === 'winter_wheat');
    if (wheat?.harvest.kind !== 'date_range') {
      throw new Error('missing winter-wheat harvest window');
    }
    const window = cropCalendarWindow(
      wheat.harvest.window,
      wheat.harvest.year_offset,
    );
    const fieldId = buildStartingState(bundle).fields[0]?.id;
    const days = [window.startDay, window.startDay + 1, window.endDay - 365];
    for (const day of days) {
      const long = createHarvestWorkOrder(
        wheatState(1, day),
        { fieldId },
        { catalog: bundle },
      );
      expect(long.code).not.toBe('OUTSIDE_HARVEST_WINDOW');
    }
  });
});

describe('food-grade dry bean programme', () => {
  test('a contract-gated dry bean has a published food-grade programme', () => {
    const programme = SPECIALTY_PROGRAMME_TERMS.find(
      (entry) => entry.programmeId === 'food_grade_dry_bean',
    );
    expect(programme).toBeDefined();
    expect(programme?.allowedCropIds).toContain('dry_bean');
    expect(programme?.premiumCentsPerBu).toBeGreaterThan(0);
    expect(programme?.documents).toContain('grade_certificate');
    expect(programme?.obligations.length).toBeGreaterThan(0);
    expect(programme?.traps.length).toBeGreaterThan(0);
  });
});
