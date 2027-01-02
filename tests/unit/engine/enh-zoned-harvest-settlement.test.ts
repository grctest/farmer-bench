/** Enhanced audit: zoned harvest settles moisture/grade/export like the whole-field path. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyZoneDECommit,
  settleZonedHarvest,
} from '../../../src/farmbench/engine/crop-zone-commit.ts';
import {
  createFlowerCuttingState,
  type FlowerCutWindow,
} from '../../../src/farmbench/engine/flower-contract.ts';
import { buildFlowerCoolerStructure } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  type CropStand,
  createCropStand,
  type DailyQualityRecord,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  stoneBruiseDockagePct,
  stoneDockageSensitivityForCrop,
} from '../../../src/farmbench/engine/soil.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-zoned-harvest-settlement]]
const catalog = await loadCatalogBundle();

function standFor(
  cropId: string,
  overrides: Partial<CropStand> = {},
): CropStand {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  const gddTarget = crop?.gdd.to_maturity_c_days ?? 1_000;
  const yieldUnit = crop?.yield_ceiling?.unit.split('/')[0] ?? 'bu';
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop?.gdd.base_c ?? 0,
      gddTarget,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop?.yield_ceiling?.quantity ?? 50,
      yieldUnit,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop?.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: gddTarget,
    // createCropStand starts biomass at 0 and only the tick grows it; a mature
    // fixture stand must carry realized biomass or the harvest mints nothing.
    biologicalYieldPerAcre: crop?.yield_ceiling?.quantity ?? 50,
    ...overrides,
  };
}

function maturityRecord(day: number, growthGdd: number): DailyQualityRecord {
  return {
    day,
    yearIndex: 0,
    tickCount: 4,
    waterQuality: 1,
    nutrientQuality: 1,
    thermalQuality: 1,
    pestQuality: 1,
    physicalQuality: 1,
    managementQuality: 1,
    dailyQuality: 1,
    growthGdd,
  };
}

function combineMachine(): FarmState['machinery']['machines'][number] {
  return {
    machineId: 'M-COMBINE',
    equipmentId: 'combine_class7',
    condition: 100,
    engineHours: 0,
    resaleValueCents: 1_000_000,
  };
}

function zonedState(
  stand: CropStand,
  options: {
    readonly acres?: number;
    readonly machines?: FarmState['machinery']['machines'];
    /** Field drydown override; a high value models fast dry weather. */
    readonly drydownRatePctPerDay?: number;
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const acres = options.acres ?? 40;
  // A nutrient-rich zone soil makes the harvest export observable; the N split
  // keeps the nitrogen = nitrate + ammonium invariant intact.
  const zoneSoil = {
    ...field.soil,
    nitrogenKgHa: 120,
    nitrateNitrogenKgHa: 60,
    ammoniumNitrogenKgHa: 60,
    phosphorusKgHa: Math.max(40, field.soil.phosphorusKgHa ?? 0),
    potassiumKgHa: Math.max(120, field.soil.potassiumKgHa ?? 0),
  };
  return {
    ...base,
    fields: [
      {
        ...field,
        zones: [
          {
            id: 'Z-01',
            acres,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
        zoneSoils: { 'Z-01': zoneSoil },
        zoneHistories: {},
        fieldHistory: [],
        ...(options.drydownRatePctPerDay === undefined
          ? {}
          : {
              microclimate: {
                drydownRatePctPerDay: options.drydownRatePctPerDay,
              },
            }),
      },
    ],
    machinery: {
      ...base.machinery,
      machines: options.machines ?? [],
    },
  };
}

function harvestOrder(
  fieldId: string,
  cropId: string,
  acres: number,
  options: {
    readonly extra?: Record<string, unknown>;
    readonly machineId?: string | null;
  } = {},
): Parameters<typeof applyZoneDECommit>[1] {
  return {
    id: 'WO-ZONE-SETTLE',
    operation: 'harvest',
    fieldId,
    acres,
    zones: [{ id: 'Z-01', acres }],
    machineId: options.machineId ?? null,
    effectData: { kind: 'harvest_crop', cropId, ...(options.extra ?? {}) },
    status: 'complete',
  } as unknown as Parameters<typeof applyZoneDECommit>[1];
}

function harvest(
  state: FarmState,
  cropId: string,
  seed: string | undefined,
  options: {
    readonly extra?: Record<string, unknown>;
    readonly machineId?: string | null;
    readonly day?: number;
  } = {},
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing test field');
  return applyZoneDECommit(
    state,
    harvestOrder(field.id, cropId, 40, options),
    'Z-01',
    { ...state.clock, day: options.day ?? 280, yearIndex: 0 },
    catalog.crops,
    seed,
  );
}

function grainLot(state: FarmState, cropId: string) {
  const lot = [...state.inventory]
    .reverse()
    .find((candidate) => candidate.productId === cropId);
  if (lot === undefined) throw new Error(`missing ${cropId} lot`);
  return lot;
}

describe('F-00 zoned pumpkin harvest end to end', () => {
  test('harvest_field activates with a machine and the scheduler mints the zone lot', () => {
    const pumpkin = standFor('pumpkin');
    const base = zonedState(pumpkin, { machines: [combineMachine()] });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        day: 225,
        phase: 'morning',
        ticks: base.clock.yearIndex * 1460 + (225 - 1) * 4,
      },
      market: {
        ...base.market,
        contracts: [
          {
            id: 'FW-PUMPKIN',
            type: 'forward' as const,
            cropId: 'pumpkin',
            buyer: 'elevator-1',
            quantity: 1_000,
            unit: 'cwt',
            priceCentsPerUnit: 500,
            deliveryYearIndex: base.clock.yearIndex,
            deliveryDay: 300,
            status: 'open' as const,
            deliveredQuantity: 0,
            shortfallQuantity: 0,
            settlementCents: null,
          },
        ],
      },
    } as unknown as FarmState;
    const tool = findTool('harvest_field');
    if (tool === undefined) throw new Error('missing harvest_field');
    const booked = tool.invoke(
      state,
      {
        fieldId: field.id,
        zoneId: 'Z-01',
        machineId: 'M-COMBINE',
        operator: 'W-owner',
        frostOverride: true,
      },
      { catalog, seed: 'f00-zoned-pumpkin' },
    );
    expect(booked.code).toBe('OK');
    const order = booked.state.workOrders.find(
      (candidate) => candidate.fieldId === field.id,
    );
    expect(order?.status).toBe('active');
    expect(order?.machineId).toBe('M-COMBINE');
    expect(order?.zones?.map((zone) => zone.id)).toEqual(['Z-01']);

    const progressed = runScheduler(
      booked.state,
      400,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
      catalog.crops,
      'f00-zoned-pumpkin',
      catalog.equipment,
    );
    const minted = progressed.state.inventory.find(
      (lot) => lot.productId === 'pumpkin',
    );
    expect(minted?.quantity ?? 0).toBeGreaterThan(0);
    expect(
      progressed.state.workOrders.find((entry) => entry.id === order?.id)
        ?.status,
    ).toBe('complete');
    expect(() => assertStateInvariants(progressed.state)).not.toThrow();
  });
});

describe('zoned harvest settlement', () => {
  test('a wet zone harvest is docked more than a dry one and exports nutrients', () => {
    const seed = 'zone-settlement-moisture';
    const wetState = zonedState(standFor('corn', { qualityHistory: [] }));
    const dryState = zonedState(
      standFor('corn', {
        qualityHistory: [
          maturityRecord(
            130,
            catalog.crops.crops.find((c) => c.id === 'corn')?.gdd
              .to_maturity_c_days ?? 1_425,
          ),
        ],
      }),
      // A midsummer harvest with a strong field drydown; an autumn harvest
      // rewets faster than this model dries grain.
      { drydownRatePctPerDay: 5 },
    );
    const wetBefore = wetState.fields[0]?.zoneSoils?.['Z-01'];
    const wetAfter = harvest(wetState, 'corn', seed, { day: 150 });
    const dryAfter = harvest(dryState, 'corn', seed, { day: 150 });
    const wetLot = grainLot(wetAfter, 'corn');
    const dryLot = grainLot(dryAfter, 'corn');

    expect(wetLot.moisturePct).not.toBeNull();
    expect(dryLot.moisturePct).not.toBeNull();
    expect(wetLot.moisturePct as number).toBeGreaterThan(
      dryLot.moisturePct as number,
    );
    // Wet grain carries a wet-holding clock and a storage-quality record; the
    // dry lot does not.
    expect(wetLot.wetHoldingHours).toBe(0);
    expect(wetLot.wetHoldingLimitHours).toBe(24);
    // A dry lot carries no pending wet-holding hours (the field may be absent
    // or zero; both mean "not wet").
    expect(dryLot.wetHoldingHours ?? 0).toBe(0);
    expect(wetLot.storageQuality?.storability).toBeLessThan(1);
    // Grain always carries a storage-quality record; dry grain is at least as
    // storable as wet grain.
    expect(dryLot.storageQuality?.storability ?? 1).toBeGreaterThanOrEqual(
      wetLot.storageQuality?.storability ?? 1,
    );

    // Nutrient export is written back to the zone soil, not just the lot.
    const wetAfterSoil = wetAfter.fields[0]?.zoneSoils?.['Z-01'];
    expect(wetAfterSoil).toBeDefined();
    expect(wetAfterSoil?.nitrogenKgHa).toBeLessThan(
      wetBefore?.nitrogenKgHa ?? Number.POSITIVE_INFINITY,
    );
    expect(wetAfterSoil?.potassiumKgHa).toBeLessThan(
      wetBefore?.potassiumKgHa ?? Number.POSITIVE_INFINITY,
    );
  });

  test('a dry well-set corn zone keeps US No. 1 at the reference price', () => {
    const stand = standFor('corn', {
      qualityHistory: [
        maturityRecord(
          130,
          catalog.crops.crops.find((c) => c.id === 'corn')?.gdd
            .to_maturity_c_days ?? 1_425,
        ),
      ],
    });
    const after = harvest(
      zonedState(stand, { drydownRatePctPerDay: 5 }),
      'corn',
      'zone-settlement-dry',
      { day: 150 },
    );
    const lot = grainLot(after, 'corn');
    const reference = stand.valuation?.referencePriceCentsPerUnit ?? 0;
    expect(lot.grade).toBe('US No. 1');
    expect(lot.wetHoldingHours).toBeUndefined();
    expect(lot.sproutDamagePct).toBeUndefined();
    expect(lot.valueCents).toBe(lot.quantity * reference);
  });

  test('a mis-set combine prices rotor loss on the zone lot', () => {
    const seed = 'zone-settlement-combine';
    const wellSet = zonedState(standFor('corn', { qualityHistory: [] }), {
      machines: [combineMachine()],
    });
    const misSet = zonedState(standFor('corn', { qualityHistory: [] }), {
      machines: [combineMachine()],
    });
    const good = harvest(wellSet, 'corn', seed, { machineId: 'M-COMBINE' });
    const bad = harvest(misSet, 'corn', seed, {
      machineId: 'M-COMBINE',
      extra: { groundSpeedKph: 11 },
    });
    const goodLot = grainLot(good, 'corn');
    const badLot = grainLot(bad, 'corn');
    expect(badLot.quantity).toBeLessThan(goodLot.quantity);
    expect(badLot.harvestReport?.rotorLossPct ?? 0).toBeGreaterThan(
      goodLot.harvestReport?.rotorLossPct ?? 0,
    );
  });

  test('an oilseed zone lot stores its oilseed test-weight band', () => {
    const after = harvest(
      zonedState(standFor('sunflower', { qualityHistory: [] })),
      'sunflower',
      'zone-oilseed',
    );
    const lot = grainLot(after, 'sunflower');
    // Sunflower publishes a 28-32 lb/bu oilseed band; the old zone default was
    // a grain-like 54-60.
    expect(lot.testWeight ?? 0).toBeGreaterThanOrEqual(26);
    expect(lot.testWeight ?? 0).toBeLessThanOrEqual(32);
    expect(lot.testWeight ?? 0).toBeLessThan(54);
    expect(lot.grade).not.toBe('light test weight');
  });

  test('winter wheat mints straw and persists sprout/DON evidence', () => {
    const gdd =
      catalog.crops.crops.find((c) => c.id === 'winter_wheat')?.gdd
        .to_maturity_c_days ?? 1_650;
    const stand = standFor('winter_wheat', {
      qualityHistory: [maturityRecord(260, gdd)],
      infectionPressure: 0.8,
      leafWetnessHours: 20,
    });
    const after = harvest(zonedState(stand), 'winter_wheat', 'zone-straw');
    const lot = grainLot(after, 'winter_wheat');
    expect(
      after.inventory.some(
        (candidate) => candidate.productId === 'straw-bedding',
      ),
    ).toBe(true);
    expect(lot.sproutDamagePct ?? 0).toBeGreaterThan(0);
    expect(lot.donRiskPct).toBe(80);
    expect(lot.grade).not.toBe('US No. 1');
  });

  test('a zone-less field is returned untouched by the zoned commit', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const state: FarmState = {
      ...base,
      fields: [{ ...field, zones: [], zoneSoils: {} }],
    };
    expect(
      applyZoneDECommit(
        state,
        harvestOrder(field.id, 'corn', field.acres),
        'Z-01',
        state.clock,
        catalog.crops,
      ),
    ).toBe(state);
  });

  test('a wet canola zone prices pod shatter on top of the same delay loss', () => {
    const gdd =
      catalog.crops.crops.find((c) => c.id === 'canola')?.gdd
        .to_maturity_c_days ?? 1_100;
    const history = [maturityRecord(260, gdd)];
    const dry = grainLot(
      harvest(
        zonedState(standFor('canola', { qualityHistory: history })),
        'canola',
        'zone-shatter',
        { day: 275 },
      ),
      'canola',
    );
    const wet = grainLot(
      harvest(
        zonedState(
          standFor('canola', {
            qualityHistory: history,
            leafWetnessHours: 24,
          }),
        ),
        'canola',
        'zone-shatter',
        { day: 275 },
      ),
      'canola',
    );
    // Same day, same moisture: only the two wet nights differ, and each adds
    // 0.4% shatter exactly as the whole-field harvest prices it.
    expect(wet.quantity).toBeLessThan(dry.quantity);
  });

  test('a pecked sunflower zone carries bird damage into quantity and grade', () => {
    const gdd =
      catalog.crops.crops.find((c) => c.id === 'sunflower')?.gdd
        .to_maturity_c_days ?? 1_200;
    const history = [maturityRecord(260, gdd)];
    const settleSunflower = (birdDamagePct?: number) => {
      const stand = standFor('sunflower', {
        qualityHistory: history,
        ...(birdDamagePct === undefined ? {} : { birdDamagePct }),
      });
      const state = zonedState(stand);
      const field = state.fields[0];
      if (field === undefined) throw new Error('missing test field');
      const zone = field.zones?.[0];
      if (zone === undefined) throw new Error('missing test zone');
      return settleZonedHarvest({
        state,
        order: harvestOrder(field.id, 'sunflower', 40),
        field,
        zone,
        stand,
        crop: catalog.crops.crops.find((c) => c.id === 'sunflower'),
        acres: 40,
        referencePriceCentsPerUnit: 500,
        clock: { ...state.clock, day: 262, yearIndex: 0 },
        seed: 'zone-bird',
      });
    };
    const clean = settleSunflower();
    const pecked = settleSunflower(25);
    // 25% bird damage is a US No. 2 ceiling and a 25% quantity haircut, the
    // same evidence the whole-field harvest stamps on a sunflower lot.
    expect(pecked.gradeCeiling).toBe('US No. 2');
    expect(clean.gradeCeiling).not.toBe('US No. 2');
    expect(pecked.fieldLossPct).toBeGreaterThan(clean.fieldLossPct);
  });

  test('a frosted pumpkin zone is graded on the seeded fortnight of frost nights', () => {
    const seed = 'zone-pumpkin-frost';
    const frostNights = (day: number): number =>
      Array.from({ length: 14 }, (_, index) => {
        const d = ((((day - index - 1) % 365) + 365) % 365) + 1;
        return dailyWeather(seed, d).tMinC;
      }).filter((tMinC) => tMinC < -1).length;
    let frostyDay = 0;
    let mildDay = 0;
    for (let day = 1; day <= 365; day += 1) {
      if (frostyDay === 0 && frostNights(day) >= 5) frostyDay = day;
      if (mildDay === 0 && day > 120 && frostNights(day) === 0) mildDay = day;
    }
    if (frostyDay === 0 || mildDay === 0) {
      throw new Error('seeded weather has no frosty/mild window');
    }
    const stand = standFor('pumpkin', { qualityHistory: [] });
    const state = zonedState(stand);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing test field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new Error('missing test zone');
    const settleAt = (day: number) =>
      settleZonedHarvest({
        state,
        order: harvestOrder(field.id, 'pumpkin', 40),
        field,
        zone,
        stand,
        crop: catalog.crops.crops.find((c) => c.id === 'pumpkin'),
        acres: 40,
        referencePriceCentsPerUnit: 500,
        clock: { ...state.clock, day, yearIndex: 0 },
        seed,
      });
    // Each sub -1 C night is 4% fruit injury: a named B/C grade ceiling and
    // a value haircut. The frost-free window keeps the clean produce grade.
    const injury = Math.min(40, frostNights(frostyDay) * 4);
    expect(settleAt(frostyDay).gradeCeiling).toBe(injury >= 25 ? 'C' : 'B');
    expect(settleAt(mildDay).gradeCeiling).toBeNull();
    expect(settleAt(frostyDay).valueFactor).toBeLessThan(
      settleAt(mildDay).valueFactor,
    );
  });

  test('a flower zone keeps its ornamental overlay', () => {
    const flowerCrop = catalog.crops.crops.find((c) => c.id === 'cut_flowers');
    const windows = (flowerCrop?.cutting?.windows ??
      []) as readonly FlowerCutWindow[];
    const stand = standFor('cut_flowers', {
      stage: 'flowering',
      flowerCutting: createFlowerCuttingState({
        expectedCutsPerYear: flowerCrop?.cutting?.expected_cuts_per_year ?? 4,
        windows,
        yearIndex: 0,
        day: 160,
      }),
    });
    // Day 160 is inside the August cut window, so the zoned flower harvest is
    // ready; day 280 (the grain fixture day) is outside every window. The
    // zoned cut needs a serviceable bunch cooler, same as the whole-field cut.
    const zoned = zonedState(stand);
    const withCooler = buildFlowerCoolerStructure(zoned, {
      clock: zoned.clock,
    });
    const after = harvest(withCooler, 'cut_flowers', undefined, {
      day: 160,
    });
    const lot = grainLot(after, 'cut_flowers');
    expect(lot.moisturePct).toBeNull();
    expect(lot.testWeight).toBeNull();
    expect(lot.storageQuality?.handlingClass).toBe('ornamental');
    expect(lot.storageQuality?.flowerQuality).toBeDefined();
    expect(lot.sproutDamagePct).toBeUndefined();
  });
});

describe('F-04-12 zoned rock and stone consequences', () => {
  test('a zoned harvest on stony ground docks like the whole-field path and posts the rock repair', () => {
    const baseState = zonedState(standFor('dry_bean'), {
      machines: [combineMachine()],
    });
    const clean: FarmState = {
      ...baseState,
      fields: baseState.fields.map((field) => ({ ...field, stoneLoad: 0 })),
    };
    const stony: FarmState = {
      ...baseState,
      fields: baseState.fields.map((field) => ({ ...field, stoneLoad: 2 })),
    };
    const cashBefore = stony.finance.cashCents;
    const cleanHarvested = harvest(clean, 'dry_bean', 'zoned-rock', {
      machineId: 'M-COMBINE',
    });
    const stonyHarvested = harvest(stony, 'dry_bean', 'zoned-rock', {
      machineId: 'M-COMBINE',
    });
    const cleanLot = grainLot(cleanHarvested, 'dry_bean');
    const stonyLot = grainLot(stonyHarvested, 'dry_bean');
    const expectedDockage =
      stoneBruiseDockagePct(2) * stoneDockageSensitivityForCrop('dry_bean');
    expect(expectedDockage).toBeGreaterThan(0);
    // One settlement channel: quantity is unchanged and the stone dockage is
    // applied once through the value factor, matching the whole-field path.
    expect(stonyLot.quantity / cleanLot.quantity).toBeCloseTo(1, 3);
    const cleanValue = cleanLot.valueCents / cleanLot.quantity;
    const stonyValue = stonyLot.valueCents / stonyLot.quantity;
    expect(stonyValue / cleanValue).toBeCloseTo(1 - expectedDockage, 1);
    expect(
      stonyHarvested.ledger.postings.filter((posting) =>
        posting.memo.includes('Rock ingestion repair'),
      ),
    ).toHaveLength(1);
    const combine = stonyHarvested.machinery.machines.find(
      (machine) => machine.machineId === 'M-COMBINE',
    );
    expect(combine?.outOfService).toBe(true);
    expect(combine?.partsStatus).toBe('ordered');
    expect(stonyHarvested.finance.cashCents).toBeLessThan(cashBefore);
  });
});
