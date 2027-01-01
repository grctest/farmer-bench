/** sunflower_flowers entity-readiness regressions: SF-01..SF-05. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../../src/farmbench/engine/flower-contract.ts';
import {
  FLORIST_DEMAND_MIN_SHARE_PER_ACRE,
  floristDemandCapBunches,
  floristDirectChannelTerms,
} from '../../../src/farmbench/engine/flower-enterprise.ts';
import {
  evaluateFlowerQuality,
  flowerHarvestGrade,
  flowerPollinationStressPct,
} from '../../../src/farmbench/engine/flower-quality.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  FINAL_PLANTING_DAYS,
  finalPlantingCoverage,
} from '../../../src/farmbench/engine/timing-curves.ts';

const catalog = await loadCatalogBundle();
const floweringDay = runDayFromCalendarDate(7, 10);
const floweringClock = clockAtTick((floweringDay - 1) * PHASES_PER_DAY);

function sunflowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find(
    (item) => item.id === 'sunflower_flowers',
  );
  if (found === undefined) {
    throw new Error('missing sunflower_flowers catalog row');
  }
  return found;
}

function sunflowerWindows(): readonly FlowerCutWindow[] {
  return (sunflowerCrop().cutting?.windows ?? []) as readonly FlowerCutWindow[];
}

function sunflowerStand(): FarmState['fields'][number]['cropStand'] {
  const crop = sunflowerCrop();
  return {
    ...createCropStand({
      cropId: 'sunflower_flowers',
      baseTempC: crop.gdd.base_c,
      upperTempC: crop.gdd.upper_c,
      gddTarget: crop.gdd.to_maturity_c_days,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling.quantity,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 900,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 3,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
      flowerCutting: createFlowerCuttingState({
        expectedCutsPerYear: 3,
        windows: sunflowerWindows(),
        yearIndex: 0,
        day: 100,
      }),
    }),
    stage: 'flowering',
    gddAccrued: crop.gdd.to_maturity_c_days * 0.5,
    biologicalYieldPerAcre: 2_400,
  } as FarmState['fields'][number]['cropStand'];
}

function sunflowerState(acres = 1): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  return {
    ...base,
    clock: floweringClock,
    market: createMarketState(),
    fields: [
      {
        ...unzoned,
        acres,
        cropStand: sunflowerStand(),
        residueKgHa: 0,
      },
    ],
  };
}

describe('sunflower_flowers entity-readiness regressions', () => {
  test('SF-01 pollination lifts the florist grade within a bounded span', () => {
    const borderline = {
      cropId: 'sunflower_flowers',
      cumulativeQuality: 0.9,
    };
    // A well-pollinated bloom clears florist_a at a quality a hive-less stand
    // cannot reach; the modifier is symmetric around a neutral factor of 1.
    expect(flowerHarvestGrade({ ...borderline, pollinationFactor: 1.15 })).toBe(
      'florist_a',
    );
    expect(flowerHarvestGrade({ ...borderline, pollinationFactor: 0.85 })).toBe(
      'florist_b',
    );
    expect(flowerHarvestGrade(borderline)).toBe('florist_a');
    // The lift is bounded: factors outside the published band cannot exceed it.
    expect(flowerPollinationStressPct(3)).toBe(
      flowerPollinationStressPct(1.15),
    );
    expect(flowerPollinationStressPct(0.1)).toBe(
      flowerPollinationStressPct(0.85),
    );
    // Stem length and bloom fill move with the same bounded factor.
    const pollinated = evaluateFlowerQuality({
      ...borderline,
      pollinationFactor: 1.15,
    });
    const hiveLess = evaluateFlowerQuality({
      ...borderline,
      pollinationFactor: 0.85,
    });
    expect(pollinated.stemLengthCm).toBeGreaterThan(hiveLess.stemLengthCm);
  });

  test('SF-02 the field read publishes a flower stem/grade outlook', () => {
    const state = sunflowerState();
    const observation = buildObservation(state, { catalog });
    const fieldObs = observation.fields.find(
      (entry) => entry.id === state.fields[0]?.id,
    );
    const outlook = (
      fieldObs as
        | {
            readonly flowerOutlook?: {
              readonly cropId: string;
              readonly grade: string;
              readonly stemLengthCm: number;
              readonly bloomCount: number;
              readonly expectedCutsPerYear: number | null;
              readonly windows: readonly { readonly startRunDay: number }[];
              readonly nextEnablingTool: string;
            };
          }
        | undefined
    )?.flowerOutlook;
    expect(outlook).toBeDefined();
    expect(outlook?.cropId).toBe('sunflower_flowers');
    expect(outlook?.stemLengthCm).toBeGreaterThan(0);
    expect(outlook?.bloomCount).toBeGreaterThanOrEqual(1);
    expect(outlook?.expectedCutsPerYear).toBe(3);
    expect(outlook?.windows.length).toBe(3);
    expect(outlook?.windows[0]?.startRunDay).toBe(runDayFromCalendarDate(7, 5));
    expect(outlook?.nextEnablingTool).toBe(
      fieldObs?.flowerCutting?.enablingTool,
    );
    expect(outlook?.nextEnablingTool.length).toBeGreaterThan(0);
    // The outlook is advisory: the field read never mutates the state.
    expect(state.fields[0]?.cropStand?.stage).toBe('flowering');
  });

  test('SF-03 the florist demand band scales with producing acreage', () => {
    const oneAcre = sunflowerState(1);
    const cap = floristDemandCapBunches(oneAcre, 'sunflower_flowers');
    const channel = floristDirectChannelTerms();
    expect(cap).toBeGreaterThanOrEqual(
      Math.round(
        channel.dailyCapacityUnits * FLORIST_DEMAND_MIN_SHARE_PER_ACRE,
      ),
    );
    expect(cap).toBeLessThanOrEqual(channel.dailyCapacityUnits);
    // A 1-acre crop can settle far more than the old 480-bunch ceiling.
    expect(cap).toBeGreaterThan(480);
    // More acres never break the shared direct-channel daily cap.
    const fiveAcres = sunflowerState(5);
    expect(
      floristDemandCapBunches(fiveAcres, 'sunflower_flowers'),
    ).toBeLessThanOrEqual(channel.dailyCapacityUnits);
  });

  test('SF-04 the catalog display name matches the named entity', () => {
    expect(sunflowerCrop().name).toBe('Ornamental/sunflower cut flowers');
  });

  test('SF-05 sunflower_flowers has a published final planting day', () => {
    expect(FINAL_PLANTING_DAYS.sunflower_flowers).toBe(166);
    expect(finalPlantingCoverage('sunflower_flowers', 165)).toBe('covered');
    expect(finalPlantingCoverage('sunflower_flowers', 167)).toBe(
      'void_uninsured',
    );
  });
});
