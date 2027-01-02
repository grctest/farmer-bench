/** cut_flowers entity-readiness regressions: CF-01..CF-15. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  absoluteRunDay,
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  applyFlowerHarvestCompletion,
  findMaturityOrdinal,
  flowerPreCutRainDamagePct,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  ROTATION_INTERVAL_YEARS,
  rotationPathogenPressure,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
  flowerCutRefusalReason,
} from '../../../src/farmbench/engine/flower-contract.ts';
import {
  FLORIST_DEMAND_MIN_SHARE_PER_ACRE,
  floristDemandCapBunches,
  floristDirectChannelTerms,
  flowerDemandHeadroom,
  flowerEnterpriseBudget,
  settleFloristDemand,
} from '../../../src/farmbench/engine/flower-enterprise.ts';
import { evaluateFlowerQuality } from '../../../src/farmbench/engine/flower-quality.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
  flowerCutNextEnablingTool,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { flowerCutWindowAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  advanceCropStandTick,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  FINAL_PLANTING_DAYS,
  finalPlantingCoverage,
} from '../../../src/farmbench/engine/timing-curves.ts';

const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);
const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);
const workerId = 'W-ER';

function flowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

function flowerWindows(): readonly FlowerCutWindow[] {
  return (flowerCrop().cutting?.windows ?? []) as readonly FlowerCutWindow[];
}

function makeStand(
  options: {
    readonly yieldPotentialPerAcre?: number;
    readonly gddAccrued?: number;
    readonly stage?: 'flowering' | 'vegetative' | 'planted';
    readonly cutsThisYear?: number;
  } = {},
) {
  const potential = options.yieldPotentialPerAcre ?? 2_400;
  return {
    ...createCropStand({
      cropId: 'cut_flowers',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: potential,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 650,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 4,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
      flowerCutting: {
        ...createFlowerCuttingState({
          expectedCutsPerYear: 4,
          windows: flowerWindows(),
          yearIndex: 0,
          day: 1,
        }),
        cutsThisYear: options.cutsThisYear ?? 0,
      },
    }),
    stage: options.stage ?? 'flowering',
    gddAccrued: options.gddAccrued ?? 325,
    biologicalYieldPerAcre: potential,
  };
}

function crewedWorkers() {
  return Array.from({ length: 4 }, (_, index) => ({
    id: index === 0 ? workerId : `${workerId}-${index + 1}`,
    role: 'flower_cutter',
    skill: 0.7,
    hourlyWageCents: 2_000,
    shiftHours: 12,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  }));
}

function baseState(stand = makeStand()): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  const crew = crewedWorkers();
  return {
    ...base,
    clock: cutClock,
    market: createMarketState(),
    fields: [{ ...unzoned, acres: 1, cropStand: stand, residueKgHa: 0 }],
    labour: { workers: crew, wagesPayableCents: 0 },
    workerSeams: crew.map((worker) => ({
      workerId: worker.id,
      specialty: 'flower_cutter',
      specialtySkill: 0.7,
    })) as never,
    extendedSystems: {
      ...base.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
      },
    },
  };
}

function withCooler(state: FarmState): FarmState {
  return buildFlowerCoolerStructure(state, { clock: state.clock });
}

function withFlowerLot(
  state: FarmState,
  quantity: number,
  grade = 'florist_a',
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      {
        id: 'FL-ER-GRADED',
        productId: 'cut_flowers',
        quantity,
        unit: FLOWER_SALE_UNIT,
        valueCents: quantity * 650,
        grade,
        gradedAtYearIndex: state.clock.yearIndex,
        gradedAtDay: state.clock.day,
        gradedShelfLifeDays: 7,
        gradedSpoiled: false,
        storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
      },
    ],
  };
}

function cutOrder(state: FarmState, id = 'WO-ER-CUT') {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...createWorkOrder({
      id,
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      plan: planOperation(
        { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 12, speedKmh: 10, baseEfficiency: 0.95 },
      ),
      createdTick: state.clock.ticks,
      effectData: {
        kind: 'harvest_crop',
        cropId: 'cut_flowers',
        headerId: 'flower_cutter',
      },
    }),
    operatorId: workerId,
  };
}

function nightTick(
  stand: ReturnType<typeof makeStand>,
  day: number,
  gdd: number,
) {
  return advanceCropStandTick(stand as never, {
    day,
    yearIndex: 0,
    phase: 'night' as const,
    gdd,
    quality: {
      waterQuality: 1,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 1,
      managementQuality: 1,
      sensitivities: stand.sensitivities,
    },
  });
}

describe('cut_flowers entity-readiness regressions', () => {
  test('CF-01 florist demand headroom is scoped to the crop day', () => {
    const state = baseState();
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const channel = floristDirectChannelTerms();
    expect(cap).toBeGreaterThanOrEqual(
      Math.round(
        channel.dailyCapacityUnits * FLORIST_DEMAND_MIN_SHARE_PER_ACRE,
      ),
    );
    expect(cap).toBeLessThanOrEqual(channel.dailyCapacityUnits);
    const nextDay: FarmState = {
      ...state,
      clock: { ...state.clock, day: state.clock.day + 1 },
    };
    expect(
      floristDemandCapBunches(nextDay, 'cut_flowers'),
    ).toBeGreaterThanOrEqual(120);
    // A fresh day carries its own full headroom after a sale on the prior day.
    const settled = settleFloristDemand(
      withFlowerLot(withCooler(state), cap + 5),
      'cut_flowers',
      5,
    );
    expect(settled.ok).toBe(true);
    const nextAfterSale: FarmState = {
      ...settled.state,
      clock: { ...settled.state.clock, day: settled.state.clock.day + 1 },
    };
    expect(
      flowerDemandHeadroom(nextAfterSale, 'cut_flowers')?.settledBunches,
    ).toBe(0);
  });

  test('CF-02 a coolable cut is capped to cooler room and overflow is reported', () => {
    const state = withCooler(
      baseState(makeStand({ yieldPotentialPerAcre: 3_000 })),
    );
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const out = applyFlowerHarvestCompletion(
      state,
      cutOrder(state),
      field,
      0,
      flowerCrop(),
      state.clock,
    );
    const lots = out.inventory.filter((lot) => lot.productId === 'cut_flowers');
    expect(lots).toHaveLength(1);
    expect(lots[0]?.quantity).toBeLessThanOrEqual(
      FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    );
    expect(out.notices.some((notice) => notice.code === 'COOLER_FULL')).toBe(
      true,
    );

    // A cooler with no room refuses the cut outright and mints no lot.
    const full = withFlowerLot(
      withCooler(baseState()),
      FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    );
    const fullField = full.fields[0];
    if (fullField === undefined) throw new Error('missing field');
    const refused = applyFlowerHarvestCompletion(
      full,
      cutOrder(full),
      fullField,
      0,
      flowerCrop(),
      full.clock,
    );
    expect(
      refused.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(1);
    expect(
      refused.notices.some((notice) => notice.code === 'COOLER_FULL'),
    ).toBe(true);
  });

  test('CF-03 rain damage lowers the florist grade and is derived from weather', () => {
    const dry = evaluateFlowerQuality({
      cropId: 'cut_flowers',
      cumulativeQuality: 1,
      rainDamagePct: 0,
    });
    const wet = evaluateFlowerQuality({
      cropId: 'cut_flowers',
      cumulativeQuality: 1,
      rainDamagePct: 25,
    });
    expect(dry.grade).toBe('florist_a');
    expect(wet.grade).toBe('florist_b');

    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let sawRain = false;
    let sawDry = false;
    for (let day = 1; day <= 365; day += 1) {
      const pct = flowerPreCutRainDamagePct(state, field, {
        yearIndex: 0,
        day,
      });
      expect(pct).toBeGreaterThanOrEqual(0);
      expect(pct).toBeLessThanOrEqual(1);
      if (pct > 0) sawRain = true;
      if (pct === 0) sawDry = true;
    }
    expect(sawRain).toBe(true);
    expect(sawDry).toBe(true);
  });

  test('CF-04 the flower late-cut clock starts at flowering onset', () => {
    const stand = {
      ...makeStand({ gddAccrued: 320 }),
      gddTarget: 650,
      qualityHistory: [
        { yearIndex: 0, day: 10, growthGdd: 200 },
        { yearIndex: 0, day: 20, growthGdd: 150 },
      ] as never,
    };
    expect(findMaturityOrdinal(stand as never)).toBe(absoluteRunDay(0, 20));

    const { flowerCutting: _removed, ...grain } = stand;
    expect(
      findMaturityOrdinal({
        ...grain,
        qualityHistory: [
          { yearIndex: 0, day: 10, growthGdd: 200 },
          { yearIndex: 0, day: 20, growthGdd: 150 },
          { yearIndex: 0, day: 40, growthGdd: 300 },
        ] as never,
      } as never),
    ).toBe(absoluteRunDay(0, 40));
  });

  test('CF-05 a partial florist settlement keeps the leftover grade', () => {
    const base = withFlowerLot(withCooler(baseState()), 500);
    const cap = floristDemandCapBunches(base, 'cut_flowers');
    const sold = settleFloristDemand(base, 'cut_flowers', Math.min(10, cap));
    expect(sold.ok).toBe(true);
    const leftover = sold.state.inventory.find((lot) => lot.id === 'FL-ER-GRADED');
    expect(leftover?.grade).toBe('florist_a');
    expect(leftover?.quantity).toBe(500 - Math.min(10, cap));
  });

  test('CF-06/CF-07/CF-13 catalog, planting deadline and rotation interval', () => {
    expect(flowerCrop().name).toBe('Cut flowers — repeat-cut bouquet flowers');
    expect(FINAL_PLANTING_DAYS.cut_flowers).toBe(140);
    expect(finalPlantingCoverage('cut_flowers', 139)).toBe('covered');
    expect(finalPlantingCoverage('cut_flowers', 141)).toBe('void_uninsured');
    expect(ROTATION_INTERVAL_YEARS.cut_flowers).toBe(2);
    expect(
      rotationPathogenPressure(
        [{ cropId: 'cut_flowers', yearIndex: 0 }] as never,
        'cut_flowers',
      ),
    ).toBeGreaterThan(0);
  });

  test('CF-08 predicted flowering resets from the cut day', () => {
    const state = withCooler(baseState());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const out = applyFlowerHarvestCompletion(
      state,
      cutOrder(state),
      field,
      0,
      flowerCrop(),
      state.clock,
    );
    const nextStand = out.fields[0]?.cropStand;
    expect(nextStand?.flowerCutting?.cycleStartDay).toBe(cutDay);
    expect(nextStand?.predictedFloweringDay).toBeGreaterThan(cutDay);
  });

  test('CF-09 gddToNextCut reaches zero at the flowering crossing', () => {
    const state = baseState(makeStand({ gddAccrued: 325 }));
    const observation = buildObservation(state, { catalog });
    const fieldObs = observation.fields.find(
      (entry) => entry.id === state.fields[0]?.id,
    );
    expect(fieldObs?.flowerCutting?.gddToNextCut).toBe(0);
    // Before flowering the same readout is strictly positive.
    const before = baseState(makeStand({ gddAccrued: 200 }));
    const beforeObs = buildObservation(before, { catalog });
    const beforeField = beforeObs.fields.find(
      (entry) => entry.id === before.fields[0]?.id,
    );
    expect(beforeField?.flowerCutting?.gddToNextCut).toBeGreaterThan(0);
  });

  test('CF-10 harvest refusal distinguishes stage, window and exhausted cycle', () => {
    const windows = flowerWindows();
    expect(
      flowerCutRefusalReason({
        stage: 'vegetative',
        cutsThisYear: 0,
        expectedCutsPerYear: 4,
        day: cutDay,
        windows,
      }),
    ).toEqual({ reason: 'STAGE' });
    const outside = flowerCutRefusalReason({
      stage: 'flowering',
      cutsThisYear: 0,
      expectedCutsPerYear: 4,
      day: 10,
      windows,
    });
    expect(outside?.reason).toBe('OUTSIDE_CUT_WINDOW');
    expect(
      (outside as { readonly nextWindowDay?: number } | undefined)
        ?.nextWindowDay,
    ).toBeGreaterThan(10);
    expect(
      flowerCutRefusalReason({
        stage: 'flowering',
        cutsThisYear: 4,
        expectedCutsPerYear: 4,
        day: cutDay,
        windows,
      }),
    ).toEqual({ reason: 'CUT_CYCLE_EXHAUSTED' });
    expect(
      flowerCutRefusalReason({
        stage: 'flowering',
        cutsThisYear: 0,
        expectedCutsPerYear: 4,
        day: cutDay,
        windows,
      }),
    ).toBeUndefined();
  });

  test('CF-11 a flower stand reaches its per-cut potential at flowering', () => {
    let flower = makeStand({
      yieldPotentialPerAcre: 3_000,
      stage: 'planted',
      gddAccrued: 0,
    });
    flower = { ...flower, biologicalYieldPerAcre: 0 } as never;
    let grainStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 650,
        plantingDay: 1,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 3_000,
        yieldUnit: 'bu',
      }),
      biologicalYieldPerAcre: 0,
      stage: 'vegetative' as const,
    };
    for (let day = 1; day <= 28; day += 1) {
      flower = nightTick(flower, day, 12) as never;
      grainStand = nightTick(grainStand as never, day, 12) as never;
    }
    expect(flower.biologicalYieldPerAcre).toBeGreaterThan(2_900);
    expect(grainStand.biologicalYieldPerAcre).toBeLessThan(1_700);
  });

  test('CF-12 the enterprise budget includes seed, fertiliser and machinery costs', () => {
    const state = baseState();
    const fieldId = state.fields[0]?.id ?? '';
    const withPostings: FarmState = {
      ...state,
      workOrders: [
        ...state.workOrders,
        {
          id: 'WO-ER-FERT',
          fieldId,
          operation: 'fertilize',
          status: 'complete',
        } as never,
      ],
      ledger: {
        ...state.ledger,
        postings: [
          ...state.ledger.postings,
          {
            id: 'P-ER-SEED',
            day: state.clock.day,
            phase: state.clock.phase,
            tick: state.clock.ticks,
            memo: 'Crop seed use cut_flowers (WO-ER-PLANT)',
            entries: [
              { accountId: 'seed', direction: 'debit', amountCents: 360_000 },
            ],
          },
          {
            id: 'P-ER-FERT',
            day: state.clock.day,
            phase: state.clock.phase,
            tick: state.clock.ticks,
            memo: 'Apply urea (WO-ER-FERT)',
            entries: [
              {
                accountId: 'fertilizer',
                direction: 'debit',
                amountCents: 12_000,
              },
            ],
          },
        ],
      },
    };
    const budget = flowerEnterpriseBudget(
      withPostings,
      'cut_flowers',
      state.clock.yearIndex,
    );
    expect(budget).not.toBeNull();
    expect(budget?.seedCents).toBe(360_000);
    expect(budget?.fertilizerCents).toBe(12_000);
    expect(
      budget?.costStack.reduce((total, line) => total + line.amountCents, 0),
    ).toBe(budget?.costCents);
  });

  test('CF-14 readouts and alerts name the next enabling tool', () => {
    const noCooler = baseState();
    const field = noCooler.fields[0];
    if (field === undefined || field.cropStand === undefined) {
      throw new Error('missing field');
    }
    expect(
      flowerCutNextEnablingTool(noCooler, field.cropStand, cutDay, 0),
    ).toBe('build_structure');
    const cooled = withCooler(noCooler);
    const cooledStand = cooled.fields[0]?.cropStand;
    if (cooledStand === undefined) throw new Error('missing cooled stand');
    expect(flowerCutNextEnablingTool(cooled, cooledStand, cutDay, 0)).toBe(
      'harvest_field',
    );

    const openAlerts = flowerCutWindowAlerts(noCooler);
    expect(openAlerts.some((alert) => alert.id.includes(':open'))).toBe(true);

    const waiting: FarmState = {
      ...noCooler,
      clock: { ...noCooler.clock, day: 10 },
    };
    const waitingAlerts = flowerCutWindowAlerts(waiting);
    expect(waitingAlerts.some((alert) => alert.id.includes(':waiting'))).toBe(
      true,
    );
  });

  test('CF-15 projected flowering uses the flowering fraction for flowers only', () => {
    const flower = makeStand();
    expect(flower.predictedFloweringDay).toBe(1 + Math.round((650 * 0.5) / 12));
    const grain = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 3_000,
      yieldUnit: 'bu',
    });
    expect(grain.predictedFloweringDay).toBe(1 + Math.round((650 * 0.6) / 12));
  });
});
