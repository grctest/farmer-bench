/** Regression coverage for agent-readiness v6 mixed flower + oilseed farmer (MXF-01..MXF-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../../src/farmbench/core/calendar.ts';
import {
  cropPlanBudget,
  recordCropPlan,
} from '../../src/farmbench/engine/crop-plan.ts';
import { harvestQualityOverlay } from '../../src/farmbench/engine/crop-quality.ts';
import {
  harvestZone,
  zoneHarvestYieldPerAcre,
} from '../../src/farmbench/engine/crop-zones.ts';
import { dryGrainLot } from '../../src/farmbench/engine/drying.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createFlowerCuttingState,
  FLOWER_GRADES,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../src/farmbench/engine/flower-contract.ts';
import {
  FLOWER_BUNCH_ONLY_CODE,
  flowerLotMassPathRefusal,
} from '../../src/farmbench/engine/flower-enterprise.ts';
import { evaluateFlowerQuality } from '../../src/farmbench/engine/flower-quality.ts';
import {
  buildFlowerCoolerStructure,
  COOLER_FULL_CODE,
  FLOWER_COOLER_BUILD_SPEC,
  flowerCoolerCapacityGate,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { flowerCoolerAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import {
  type CropStand,
  createCropStand,
} from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);

function flowerCrop() {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

function flowerStand(
  state: FarmState,
  overrides: Record<string, unknown> = {},
): CropStand {
  const crop = flowerCrop();
  return {
    ...createCropStand({
      cropId: 'cut_flowers',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 6_000,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 650,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 4,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'flowering' as const,
    gddAccrued: 650,
    biologicalYieldPerAcre: 6_000,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
      windows: (crop.cutting?.windows ?? []) as readonly FlowerCutWindow[],
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    }),
    ...overrides,
  };
}

function withZonedFlower(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const stand = flowerStand(state);
  return {
    ...state,
    fields: [
      {
        ...field,
        acres: 1,
        zones: [
          {
            id: 'Z-01',
            acres: 0.5,
            standStatus: 'active' as const,
            cropId: 'cut_flowers',
            cropStand: stand,
          },
          {
            id: 'Z-02',
            acres: 0.5,
            standStatus: 'active' as const,
            cropId: 'cut_flowers',
            cropStand: stand,
          },
        ],
        zoneSoils: {},
        zoneHistories: {},
        fieldHistory: [],
      },
      ...state.fields.slice(1),
    ],
  };
}

function flowerLot(quantity = 100) {
  return {
    id: 'FL-MXF-LOT',
    productId: 'cut_flowers',
    quantity,
    unit: FLOWER_SALE_UNIT,
    valueCents: 10_000,
    grade: 'florist_a',
    storageQuality: { handlingClass: 'ornamental' },
  };
}

describe('MXF-01 flower NAV line', () => {
  test('a flower bunch lot moves into the dedicated flower NAV bucket', () => {
    const base = buildStartingState(catalog);
    expect(computeNav(base).flower ?? 0).toBe(0);
    const withFlower = {
      ...base,
      inventory: [...base.inventory, flowerLot(100)],
    };
    const before = computeNav(base);
    const after = computeNav(withFlower);
    expect(after.flower ?? 0).toBeGreaterThan(0);
    expect((after.flower ?? 0) - (before.flower ?? 0)).toBe(10_000);
  });
});

describe('MXF-02 bunch-denominated flower crop plan', () => {
  test('record_crop_plan accepts a flower plan priced in bunches through the dispatcher', async () => {
    const run = await createRun({ seed: 'mxf-crop-plan' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const result = await invokeTool(session, 'record_crop_plan', {
      fieldId,
      cropId: 'cut_flowers',
      plannedAcres: 10,
      unit: 'bunch',
      targetYieldBunchesPerAcre: 6_000,
      expectedPriceCentsPerBunch: 650,
      seedCostCentsPerAcre: 10_000,
      fertilizerCostCentsPerAcre: 2_000,
      chemicalCostCentsPerAcre: 1_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      plan: { unit?: string; targetYieldBunchesPerAcre?: number };
      budget: {
        unit: string;
        expectedRevenueCents: number;
        breakEvenCentsPerBunch?: number;
      };
    };
    expect(data.plan.unit).toBe('bunch');
    expect(data.plan.targetYieldBunchesPerAcre).toBe(6_000);
    expect(data.budget.unit).toBe('bunch');
    expect(data.budget.expectedRevenueCents).toBe(650 * 6_000 * 10);
    expect(data.budget.breakEvenCentsPerBunch).toBe(2);
  });

  test('a flower plan cannot be priced per bushel and a grain plan cannot be priced per bunch', () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]?.id ?? 'F-001';
    const rejectedFlowerPerBushel = recordCropPlan(
      base,
      {
        fieldId,
        cropId: 'cut_flowers',
        plannedAcres: 10,
        targetYieldBuPerAcre: 100,
        seedCostCentsPerAcre: 100,
        fertilizerCostCentsPerAcre: 100,
        chemicalCostCentsPerAcre: 100,
        expectedPriceCentsPerBu: 500,
      },
      base.clock,
    );
    expect(rejectedFlowerPerBushel).toMatchObject({
      ok: false,
      code: 'NON_BUSHEL_LOT',
    });
    const rejectedGrainPerBunch = recordCropPlan(
      base,
      {
        fieldId,
        cropId: 'sunflower',
        plannedAcres: 10,
        targetYieldBunchesPerAcre: 100,
        seedCostCentsPerAcre: 100,
        fertilizerCostCentsPerAcre: 100,
        chemicalCostCentsPerAcre: 100,
        expectedPriceCentsPerBunch: 500,
      },
      base.clock,
    );
    expect(rejectedGrainPerBunch).toMatchObject({
      ok: false,
      code: 'UNIT_MISMATCH',
    });
    const grain = recordCropPlan(
      base,
      {
        fieldId,
        cropId: 'sunflower',
        plannedAcres: 10,
        targetYieldBuPerAcre: 2_000,
        seedCostCentsPerAcre: 1_000,
        fertilizerCostCentsPerAcre: 1_000,
        chemicalCostCentsPerAcre: 1_000,
        expectedPriceCentsPerBu: 1_400,
      },
      base.clock,
    );
    expect(grain.ok).toBe(true);
    if (!grain.ok) throw new TypeError('grain plan failed');
    expect(cropPlanBudget(grain.plan).breakEvenCentsPerBu).toBe(2);
  });
});

describe('MXF-03 zoned flower lot namespace', () => {
  test('a zoned flower cut mints an FL- lot id', () => {
    const state = withZonedFlower(buildStartingState(catalog));
    const zones = state.fields[0]?.zones;
    if (zones === undefined) throw new Error('missing zones');
    const harvested = harvestZone(zones, {
      fieldId: state.fields[0]?.id ?? 'F-001',
      zoneId: 'Z-01',
      day: cutDay,
      yearIndex: 0,
      referencePriceCentsPerUnit: 650,
      flowerGrade: 'florist_a',
      flowerQuality: evaluateFlowerQuality({
        cropId: 'cut_flowers',
        cumulativeQuality: 1,
        floweringHotDays: 0,
      }),
    });
    expect(harvested.lot.id.startsWith('FL-')).toBe(true);
    expect(harvested.lot.id).toContain('-Z-01-');
  });

  test('an oilseed zoned harvest keeps the L- lot id', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const stand: CropStand = {
      ...createCropStand({
        cropId: 'sunflower',
        baseTempC: 8,
        upperTempC: 34,
        gddTarget: 1_400,
        plantingDay: 140,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 2_000,
        yieldUnit: 'lb',
      }),
      stage: 'mature',
      gddAccrued: 1_400,
      biologicalYieldPerAcre: 2_000,
    };
    const zones = [
      {
        id: 'Z-01',
        acres: 0.5,
        standStatus: 'active' as const,
        cropId: 'sunflower',
        cropStand: stand,
      },
    ];
    const harvested = harvestZone(zones as never, {
      fieldId: field.id,
      zoneId: 'Z-01',
      day: 300,
      yearIndex: 0,
      referencePriceCentsPerUnit: 25,
    });
    expect(harvested.lot.id.startsWith('L-')).toBe(true);
    expect(harvested.lot.id).toContain('-sunflower-');
  });
});

describe('MXF-04 get_market_offers direct flower channels', () => {
  test('flower offers list florist_direct and flower_cull with bunch capacity', async () => {
    const session = createSession(await createRun({ seed: 'mxf-offers' }));
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.code).toBe('OK');
    const data = offers.data as {
      forwardOffers: Array<Record<string, unknown>>;
    };
    const cutFlowers = data.forwardOffers.find(
      (row) => row['crop'] === 'cut_flowers',
    );
    expect(cutFlowers).toBeDefined();
    if (cutFlowers === undefined) throw new Error('missing cut_flowers offer');
    expect(cutFlowers['buyers']).toEqual(
      expect.arrayContaining(['florist_direct', 'flower_cull']),
    );
    const directChannels = cutFlowers['directChannels'] as Array<
      Record<string, unknown>
    >;
    expect(
      directChannels.find((row) => row['id'] === 'florist_direct'),
    ).toMatchObject({
      capacity: 2_400,
      saleUnit: 'bunch',
      enablingTool: 'sell_direct',
    });
    expect(
      directChannels.find((row) => row['id'] === 'flower_cull'),
    ).toMatchObject({ capacity: 900, saleUnit: 'bunch' });
    const sunflower = data.forwardOffers.find(
      (row) => row['crop'] === 'sunflower',
    );
    expect(sunflower?.['buyers']).not.toEqual(
      expect.arrayContaining(['oil_crush']),
    );
  });
});

describe('MXF-05 flower mass-path refusal helper callers', () => {
  test('drying a bunch lot returns FLOWER_BUNCH_ONLY and a pound lot passes the flower gate', () => {
    expect(() =>
      dryGrainLot(
        {
          id: 'FL-MXF-DRY',
          productId: 'cut_flowers',
          quantity: 100,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
          moisturePct: 20,
        } as never,
        15,
      ),
    ).toThrow(new RegExp(FLOWER_BUNCH_ONLY_CODE));
    const poundLot = {
      id: 'L-SUNFLOWER-OIL',
      productId: 'sunflower',
      quantity: 1_000,
      unit: 'lb',
      valueCents: 25_000,
    };
    expect(flowerLotMassPathRefusal(poundLot, 'dryGrainLot')).toBeNull();
  });
});

describe('MXF-06 flower cooler alerts point at sell_direct', () => {
  test('cooler-full gate and flower_unit alert both enable sell_direct', () => {
    const base = buildStartingState(catalog);
    const state = buildFlowerCoolerStructure(base, { clock: base.clock });
    const gate = flowerCoolerCapacityGate(
      {
        ...state,
        inventory: [...state.inventory, flowerLot(5_000)],
      },
      5_000,
      FLOWER_COOLER_BUILD_SPEC.id,
    );
    expect(gate.ok).toBe(false);
    if (gate.ok) throw new Error('expected cooler-full');
    expect(gate.code).toBe(COOLER_FULL_CODE);
    expect(gate.data.enablingTool).toBe('sell_direct');
    const alerts = flowerCoolerAlerts({
      ...state,
      inventory: [...state.inventory, flowerLot(10)],
    });
    const unitAlert = alerts.find((alert) =>
      alert.id.startsWith('flower_unit:'),
    );
    expect(unitAlert?.enablingTool).toBe('sell_direct');
  });
});

describe('MXF-07 detailedNavSync production wiring', () => {
  test('get_nav_breakdown returns the detailed breakdown components', async () => {
    const session = createSession(await createRun({ seed: 'mxf-nav' }));
    const result = await invokeTool(session, 'get_nav_breakdown', {
      section: 'all',
    });
    expect(result.code).toBe('OK');
    const components = (result.data as Record<string, unknown>)[
      'components'
    ] as Record<string, number>;
    expect(components).toBeDefined();
    expect(typeof components['flower']).toBe('number');
  });
});

describe('MXF-08 zoned flower yield efficiency parity', () => {
  test('a flower stand is not haircut by the combine efficiency while grain still is', () => {
    const state = buildStartingState(catalog);
    const flower = flowerStand(state, { floweringHotDays: 0 });
    const flowerYield = zoneHarvestYieldPerAcre(flower);
    expect(flowerYield.harvestedYieldPerAcre).toBe(
      flowerYield.biologicalYieldPerAcre,
    );
    const grain: CropStand = {
      ...createCropStand({
        cropId: 'sunflower',
        baseTempC: 8,
        upperTempC: 34,
        gddTarget: 1_400,
        plantingDay: 140,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 2_000,
        yieldUnit: 'lb',
      }),
      stage: 'mature',
      gddAccrued: 1_400,
      biologicalYieldPerAcre: 2_000,
    };
    const grainYield = zoneHarvestYieldPerAcre(grain);
    expect(grainYield.harvestedYieldPerAcre).toBeCloseTo(
      grainYield.biologicalYieldPerAcre * 0.97,
      3,
    );
  });
});

describe('MXF-09 flowering hot days reach the florist grade', () => {
  test('a hot flowering spell lowers the flower harvest grade', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const cool = harvestQualityOverlay({
      cropId: 'cut_flowers',
      stand: flowerStand(state, { floweringHotDays: 0 }),
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: cutDay,
    });
    const hot = harvestQualityOverlay({
      cropId: 'cut_flowers',
      stand: flowerStand(state, { floweringHotDays: 5 }),
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: cutDay,
    });
    const coolGrade = cool.grade ?? 'cull';
    const hotGrade = hot.grade ?? 'cull';
    expect(FLOWER_GRADES.indexOf(hotGrade as never)).toBeGreaterThan(
      FLOWER_GRADES.indexOf(coolGrade as never),
    );
  });
});
