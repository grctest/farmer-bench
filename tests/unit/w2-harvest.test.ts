// biome-ignore-all assist/source/organizeImports: facade import order avoids a module-init cycle
/** Wave-2 harvest regressions: header mismatch, rock trap, drydown and calibrated planting. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runDayFromJanDayOfYear } from '../../src/farmbench/core/calendar.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import {
  calibratedDrydownRatePctPerDay,
  estimateCalibratedHarvestMoisturePct,
  harvestDrydownRegime,
} from '../../src/farmbench/engine/harvest-moisture.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingYieldFactor,
  plantingDateYieldFactor,
} from '../../src/farmbench/engine/timing-curves.ts';
import type { DailyWeather } from '../../src/farmbench/engine/weather.ts';

// @lat: [[unit#Unit test suite#w2-harvest]]
const catalog = await loadCatalogBundle();

function orderFor(
  field: FarmState['fields'][number],
  operation: 'plant' | 'harvest',
  cropId: string,
  _day: number,
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id: `WO-W2-${operation.toUpperCase()}`,
    operation,
    fieldId: field.id,
    acres: field.acres,
    machineId:
      extra['machineId'] === undefined ? null : (extra['machineId'] as string),
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: (operation === 'plant'
      ? {
          kind: 'plant_crop',
          cropId,
          seedUnits: (extra['seedUnits'] as number | undefined) ?? 0,
          seedUnit: (extra['seedUnit'] as string | undefined) ?? 'seeds/ac',
          populationFactor: 1,
        }
      : {
          kind: 'harvest_crop',
          cropId,
          ...extra,
        }) as WorkOrderEffectData,
  };
}

async function matureState(
  cropId: string,
  seed: string,
  stoneLoad: number,
): Promise<{
  state: FarmState;
  field: FarmState['fields'][number];
  clock: FarmState['clock'];
}> {
  const run = await createRun({ seed });
  const base = run.state.fields[0];
  if (base === undefined) throw new Error('missing field');
  const plantClock = { ...run.state.clock, day: 121 };
  const planted = applyCropWorkOrderCompletion(
    { ...run.state, clock: plantClock },
    orderFor(base, 'plant', cropId, 121, {
      seedUnits: 33_500 * base.acres,
      seedUnit: 'seeds/ac',
    }),
    catalog.crops,
    plantClock,
  );
  const plantedField = planted.fields[0];
  if (plantedField?.cropStand === undefined)
    throw new Error('no planted stand');
  const yieldUnit = plantedField.cropStand.yieldUnit;
  const state: FarmState = {
    ...planted,
    fields: [
      {
        ...plantedField,
        stoneLoad,
        cropStand: {
          ...createCropStand({
            cropId,
            baseTempC: 8,
            gddTarget: 1400,
            plantingDay: 121,
            plantingYear: 0,
            populationFactor: 1,
            seedQuality: 1,
            soilClassMultiplier: 1,
            plantingFitness: 1,
            yieldPotentialPerAcre: 200,
            yieldUnit,
            valuation: {
              kind: 'annual',
              referencePriceCentsPerUnit: 460,
              harvestCostCentsPerUnit: 10,
              expectedCutsPerYear: 1,
              standLifeYears: 1,
              establishmentCostCentsPerAcre: 0,
            },
          }),
          stage: 'mature',
          cumulativeQuality: 0.9,
          biologicalYieldPerAcre: 180,
          soilNutrientUptakeKgHa: {
            nitrogenKgHa: 400,
            phosphorusKgHa: 120,
            potassiumKgHa: 500,
          },
        },
      },
    ],
  };
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing mature field');
  return { state, field, clock: { ...plantClock, day: 250 } };
}

function harvestState(
  scenario: Awaited<ReturnType<typeof matureState>>,
  extra: Record<string, unknown> = {},
  rockTrapEngaged?: boolean,
): FarmState {
  return applyCropWorkOrderCompletion(
    scenario.state,
    orderFor(scenario.field, 'harvest', 'corn', 250, extra),
    catalog.crops,
    scenario.clock,
    undefined,
    undefined,
    rockTrapEngaged,
  );
}

function weatherDay(
  day: number,
  relativeHumidityPct: number,
  precipMm = 0,
): DailyWeather {
  return {
    day,
    tMinC: 22,
    tMaxC: 28,
    precipMm,
    et0Mm: 4,
    solarMj: 20,
    windMs: 2,
    windDirectionDeg: 180,
    relativeHumidityPct,
  };
}

describe('W2 harvest regressions', () => {
  test('N-01 a header/crop mismatch docks the lot instead of rejecting it', async () => {
    const cleanScenario = await matureState('corn', 'w2-header-mismatch', 0);
    const mismatchScenario = await matureState('corn', 'w2-header-mismatch', 0);
    const clean = harvestState(cleanScenario).inventory.at(-1);
    const mismatched = harvestState(mismatchScenario, {
      headerMismatch: true,
    }).inventory.at(-1);
    expect(clean).toBeDefined();
    expect(mismatched).toBeDefined();
    expect(mismatched?.quantity).toBeLessThan(clean?.quantity ?? 0);
    expect(mismatched?.valueCents).toBeLessThan(clean?.valueCents ?? 0);
    expect((mismatched?.quantity ?? 0) / (clean?.quantity ?? 1)).toBeCloseTo(
      0.82,
      1,
    );
  });

  test('N-02 a rock trap protects the machine and the ledger', async () => {
    const scenario = await matureState('corn', 'w2-rock-trap', 2);
    const combine: MachineState = {
      machineId: 'w2-combine',
      condition: 0.9,
      engineHours: 100,
      resaleValueCents: 100_000,
      rockTrap: { engaged: false },
    };
    const equipped: FarmState = {
      ...scenario.state,
      machinery: { machines: [combine] },
    };
    const runHarvest = (trapEngaged: boolean) =>
      applyCropWorkOrderCompletion(
        equipped,
        orderFor(scenario.field, 'harvest', 'corn', 250, {
          machineId: combine.machineId,
        }),
        catalog.crops,
        scenario.clock,
        undefined,
        undefined,
        trapEngaged,
      );
    const open = runHarvest(false);
    const trapped = runHarvest(true);
    expect(open.machinery.machines[0]?.readyTick).toBe(
      scenario.clock.ticks + 8,
    );
    expect(trapped.machinery.machines[0]?.readyTick).toBeUndefined();
    const damage = open.ledger.postings.find((posting) =>
      posting.memo.includes('Rock ingestion repair'),
    );
    expect(damage?.entries[0]?.amountCents).toBe(25_000);
    expect(
      trapped.ledger.postings.some((posting) =>
        posting.memo.includes('Rock ingestion repair'),
      ),
    ).toBe(false);
    expect(
      open.inventory.at(-1)?.harvestReport?.rockIngestionDowntimeDays,
    ).toBe(2);
    expect(
      trapped.inventory.at(-1)?.harvestReport?.rockIngestionDowntimeDays,
    ).toBeUndefined();
  });

  test('D-02 calibrated corn drydown and soybean EMC drive field moisture', () => {
    const days = Array.from({ length: 10 }, (_, index) =>
      weatherDay(index + 1, 30),
    );
    const humid = days.map((day) => day.relativeHumidityPct);
    const regime = harvestDrydownRegime(days, humid);
    expect(regime).not.toBeNull();
    const rate = calibratedDrydownRatePctPerDay(
      'corn',
      regime?.meanTemperatureC ?? 0,
      regime?.meanVpdKpa ?? 0,
    );
    expect(rate).toBeGreaterThan(0.6);
    const input = {
      cropId: 'corn',
      baseDrydownRatePctPerDay: 0.15,
      maturityMoisturePct: 32,
      rewetPctPerMm: 0.4,
      baseTemperatureC: 10,
      weatherDays: days,
      relativeHumidityPct: humid,
    };
    const baseline = estimateCalibratedHarvestMoisturePct(input);
    const calibrated = estimateCalibratedHarvestMoisturePct({
      ...input,
      calibratedDrydownRatePctPerDay: rate,
    });
    const overridden = estimateCalibratedHarvestMoisturePct({
      ...input,
      calibratedDrydownRatePctPerDay: rate,
      drydownRateOverridePctPerDay: 0.05,
    });
    expect(calibrated).toBeLessThan(baseline);
    expect(overridden).toBeGreaterThan(calibrated);

    const soybeanInput = {
      cropId: 'soybean',
      baseDrydownRatePctPerDay: 1.25,
      maturityMoisturePct: 27.5,
      rewetPctPerMm: 0.8,
      baseTemperatureC: 10,
      weatherDays: Array.from({ length: 3 }, (_, index) =>
        weatherDay(index + 1, 25),
      ),
      relativeHumidityPct: [25, 25, 25],
    };
    const lowRh = estimateCalibratedHarvestMoisturePct(soybeanInput);
    const humidSoybean = estimateCalibratedHarvestMoisturePct({
      ...soybeanInput,
      weatherDays: soybeanInput.weatherDays.map((_day, index) =>
        weatherDay(index + 1, 80),
      ),
      relativeHumidityPct: [80, 80, 80],
    });
    expect(lowRh).toBeLessThanOrEqual(13);
    expect(lowRh).toBeLessThan(humidSoybean);
  });

  test('PW-01 whole-field settlement uses the calibrated planting factor', async () => {
    const run = await createRun({ seed: 'w2-calibrated-planting' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plant = (janDay: number) => {
      const clock = { ...run.state.clock, day: runDayFromJanDayOfYear(janDay) };
      return (
        applyCropWorkOrderCompletion(
          { ...run.state, clock },
          orderFor(field, 'plant', 'corn', clock.day, {
            seedUnits: 33_500 * field.acres,
            seedUnit: 'seeds/ac',
          }),
          catalog.crops,
          clock,
        ).fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0
      );
    };
    const early = plant(100);
    const late = plant(145);
    const calibratedRatio =
      calibratedPlantingYieldFactor('corn', 145) /
      calibratedPlantingYieldFactor('corn', 100);
    const legacyRatio =
      plantingDateYieldFactor('corn', 145) /
      plantingDateYieldFactor('corn', 100);
    expect(calibratedRatio).toBeGreaterThan(legacyRatio);
    expect(late / early).toBeCloseTo(calibratedRatio, 2);
  });
});
