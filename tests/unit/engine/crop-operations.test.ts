/** Perennial crop lifecycle. */

import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { poundsPerAcreToKilogramsPerHectare } from '../../../src/farmbench/core/units.ts';
import { complaintStandingDelta } from '../../../src/farmbench/engine/community.ts';
import {
  advanceFieldCrop,
  applyCropWorkOrderCompletion,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  applySprayDriftComplaints,
  sprayComplaintMagnitude,
  sprayDriftExposureFromGeometry,
  sprayPassGeometry,
} from '../../../src/farmbench/engine/crop-interventions.ts';
import {
  advanceCrustLossAccumulator,
  applyFieldOperationCompletion,
  CRUST_MAX_NIGHT_LOSS_PCT,
  crustIncidentView,
  crustLossAccumulatorFor,
  sprayDecisionWeather,
} from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  applyNutrients,
  createSoil,
  updateSoilWithFlux,
} from '../../../src/farmbench/engine/soil.ts';
import type {
  FarmState,
  NeighbourState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#perennial crop lifecycle]]
describe('perennial crop lifecycle', () => {
  test('keeps an alfalfa stand after a cut and records only that cut in inventory', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'alfalfa-cut-lifecycle', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const soilUptakeKgHa = {
      nitrogenKgHa: 60,
      phosphorusKgHa: 15,
      potassiumKgHa: 70,
    };
    const soilAfterUptake = applyNutrientFlux(
      applyNutrients(field.soil, {
        nitrogenKgHa: 100,
        phosphorusKgHa: 100,
        potassiumKgHa: 100,
      }),
      { applied: {}, cropUptake: soilUptakeKgHa, losses: {} },
    );
    const cropStand = {
      ...createCropStand({
        cropId: 'alfalfa',
        baseTempC: 5,
        gddTarget: 1_000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 1.5,
        yieldUnit: 't',
        valuation: {
          kind: 'perennial' as const,
          referencePriceCentsPerUnit: 20_000,
          harvestCostCentsPerUnit: 4_000,
          expectedCutsPerYear: 4,
          standLifeYears: 4,
          establishmentCostCentsPerAcre: 60_000,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1_000,
      cumulativeQuality: 0.8,
      biologicalYieldPerAcre: 1.2,
      soilNutrientUptakeKgHa: soilUptakeKgHa,
    };
    const state = {
      ...run.state,
      fields: [{ ...field, soil: soilAfterUptake, cropStand }],
    };
    const order: WorkOrderState = {
      id: 'WO-ALFALFA-CUT',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'alfalfa' },
    };

    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...state.clock, phase: 'afternoon' },
    );

    expect(harvested.inventory.at(-1)).toMatchObject({
      productId: 'alfalfa',
      quantity: 48,
      unit: 't',
      moisturePct: null,
    });
    expect(harvested.fields[0]?.cropStand).toMatchObject({
      cropId: 'alfalfa',
      stage: 'planted',
      gddAccrued: 0,
      cumulativeQuality: 1,
    });
  });

  test('records a provisional crop-profile moisture estimate for grain harvest', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'corn-harvest-moisture', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_444,
        plantingDay: 90,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 450,
          harvestCostCentsPerUnit: 90,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1_444,
    };
    const state = {
      ...run.state,
      fields: [{ ...field, cropStand }],
    };
    const order: WorkOrderState = {
      id: 'WO-CORN-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    };

    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...state.clock, phase: 'afternoon' },
      catalog.grainHandling,
    );

    expect(harvested.inventory.at(-1)).toMatchObject({
      productId: 'corn',
      moisturePct: 24,
    });
  });

  test('estimates grain moisture from weather after physiological maturity', async () => {
    const catalog = await loadCatalogBundle();
    const seed = 'corn-post-maturity-moisture';
    const run = await createRun({ seed, catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_444,
        plantingDay: 90,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
      }),
      stage: 'mature' as const,
      gddAccrued: 1_444,
      qualityHistory: [
        {
          day: 180,
          yearIndex: 0,
          tickCount: 4,
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          dailyQuality: 1,
          growthGdd: 1_444,
        },
      ],
    };
    const state = {
      ...run.state,
      fields: [{ ...field, cropStand }],
    };
    const order: WorkOrderState = {
      id: 'WO-CORN-WEATHER-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    };
    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...state.clock, day: 185, phase: 'afternoon' },
      catalog.grainHandling,
      seed,
    );

    expect(harvested.inventory.at(-1)?.moisturePct).toBe(35);
  });

  test('retires a perennial stand after its four-year life', async () => {
    const run = await createRun({ seed: 'alfalfa-stand-expiration' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = createCropStand({
      cropId: 'alfalfa',
      baseTempC: 5,
      gddTarget: 1_000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 1.5,
      yieldUnit: 't',
      valuation: {
        kind: 'perennial',
        referencePriceCentsPerUnit: 20_000,
        harvestCostCentsPerUnit: 4_000,
        expectedCutsPerYear: 4,
        standLifeYears: 4,
        establishmentCostCentsPerAcre: 60_000,
      },
    });

    const retired = advanceFieldCrop(
      { ...field, cropStand },
      {
        day: 365,
        yearIndex: 3,
        phase: 'night',
        gdd: 0,
        waterQuality: 1,
      },
    );

    expect(retired).not.toHaveProperty('cropStand');
  });

  test('applies partial-area fertilizer, expenses inventory, and exposes wet-soil N loss', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'fertilizer-work-order' });
    const openingField = run.state.fields[0];
    if (openingField === undefined) throw new Error('missing starting field');
    const field = {
      ...openingField,
      soilClass: 'clay',
      soil: createSoil('clay'),
    };
    const inventoryValueCents = 5_500;
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Receive fertilizer',
      [
        {
          accountId: 'inventory',
          direction: 'debit',
          amountCents: inventoryValueCents,
        },
        {
          accountId: 'owner_equity',
          direction: 'credit',
          amountCents: inventoryValueCents,
        },
      ],
    );
    const state = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id ? field : candidate,
      ),
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-FERTILIZER-SEED',
          productId: 'fertilizer-n',
          quantity: 100,
          unit: 'lb',
          valueCents: inventoryValueCents,
        },
      ],
      ledger,
    };
    const order: WorkOrderState = {
      id: 'WO-FERTILIZER',
      operation: 'fertilize',
      fieldId: field.id,
      acres: 10,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'fertilize_soil',
        productId: 'fertilizer-n',
        rateLbPerAcre: 10,
      },
    };

    const applied = applyCropWorkOrderCompletion(state, order, catalog.crops, {
      ...state.clock,
      phase: 'afternoon',
    });

    expect(applied.fields[0]?.soil.nitrogenKgHa).toBeCloseTo(
      field.soil.nitrogenKgHa +
        poundsPerAcreToKilogramsPerHectare(10 * (10 / field.acres)),
    );
    expect(
      applied.inventory.some((lot) => lot.id === 'L-FERTILIZER-SEED'),
    ).toBe(false);
    const appliedField = applied.fields[0];
    if (appliedField === undefined) throw new Error('missing applied field');
    const wetUpdate = { precipMm: 100, et0Mm: 0, airTempC: 20 };
    const untreatedWetSoil = updateSoilWithFlux(
      { ...field.soil, waterMm: field.soil.fieldCapacityMm },
      wetUpdate,
    );
    const treatedWetSoil = updateSoilWithFlux(
      {
        ...appliedField.soil,
        waterMm: appliedField.soil.fieldCapacityMm,
      },
      wetUpdate,
    );
    expect(
      treatedWetSoil.nitrogenProcessFlux.denitrificationKgHa,
    ).toBeGreaterThan(untreatedWetSoil.nitrogenProcessFlux.denitrificationKgHa);
    expect(treatedWetSoil.nitrogenProcessFlux.leachingKgHa).toBeGreaterThan(
      untreatedWetSoil.nitrogenProcessFlux.leachingKgHa,
    );
    const fertilizerPosting = applied.ledger.postings.at(-1);
    expect(fertilizerPosting?.entries).toEqual([
      {
        accountId: 'fertilizer',
        direction: 'debit',
        amountCents: inventoryValueCents,
      },
      {
        accountId: 'inventory',
        direction: 'credit',
        amountCents: inventoryValueCents,
      },
    ]);
    assertLedgerBalanced(applied.ledger);
  });
});

describe('E16 spray drift settlement', () => {
  const bearings = {
    north: 0,
    east: 90,
    south: 180,
    west: 270,
  } as const;
  type Compass = keyof typeof bearings;
  const angularDelta = (left: number, right: number): number => {
    const raw = Math.abs(((left - right) % 360) + 360) % 360;
    return raw > 180 ? 360 - raw : raw;
  };

  test('gates a drift complaint on geometry, graduates standing, and idempotently keys it', async () => {
    const run = await createRun({ seed: 'e16-drift-settlement' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const day = 120;
    const sprayedField = {
      ...field,
      cropStand: { ...field.cropStand, cropId: 'corn' },
    } as FarmState['fields'][number];
    let scenario:
      | {
          readonly seed: string;
          readonly order: WorkOrderState;
          readonly neighbour: NeighbourState;
          readonly state: FarmState;
        }
      | undefined;

    for (let index = 1; index <= 40 && scenario === undefined; index += 1) {
      const seed = String(index);
      const geometry = sprayPassGeometry({
        seed,
        fieldId: field.id,
        day,
        baseBufferM: 0,
      });
      const bearing = (Object.keys(bearings) as Compass[]).reduce(
        (best, candidate) =>
          angularDelta(bearings[candidate], geometry.windDirectionDeg) <
          angularDelta(bearings[best], geometry.windDirectionDeg)
            ? candidate
            : best,
        'north' as Compass,
      );
      const distanceKm = (geometry.bufferM + 300) / 1000;
      const neighbour: NeighbourState = {
        id: 'N-E16',
        name: 'E16 neighbour',
        kind: 'beekeeper',
        acres: 50,
        distanceKm,
        bearing,
        sensitiveCrop: false,
        waterBody: false,
        standing: 80,
        complaints: 0,
      };
      const state: FarmState = {
        ...run.state,
        neighbours: [neighbour],
        clock: { ...run.state.clock, day },
      };
      const order: WorkOrderState = {
        id: `WO-E16-${seed}`,
        operation: 'spray',
        fieldId: field.id,
        acres: field.acres,
        machineId: null,
        operatorId: null,
        priority: 0,
        createdTick: state.clock.ticks,
        dueDay: null,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 0,
        startedTick: state.clock.ticks,
        lastProgressTick: null,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: {
          kind: 'spray_field',
          productId: 'herbicide-broadleaf',
          rateLPerAcre: 1,
        },
      };
      const effectData = {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        bufferM: 0,
      } as Parameters<typeof applySprayDriftComplaints>[3];
      const next = applySprayDriftComplaints(
        state,
        order,
        sprayedField,
        effectData,
        state.clock,
        seed,
        1,
      );
      if (
        next.notices.some(
          (notice) =>
            notice.code === 'SPRAY_DRIFT_COMPLAINT' &&
            notice.neighbourId === neighbour.id,
        )
      ) {
        scenario = { seed, order, neighbour, state };
      }
    }
    expect(scenario).toBeDefined();
    if (scenario === undefined) return;
    const { seed, order, neighbour, state } = scenario;
    const geometry = sprayPassGeometry({
      seed,
      fieldId: field.id,
      day,
      baseBufferM: 0,
    });
    const bearingRad = (bearings[neighbour.bearing] * Math.PI) / 180;
    const distanceM = neighbour.distanceKm * 1000;
    const exposure = sprayDriftExposureFromGeometry({
      geometry,
      targetM: {
        xM: geometry.sourceM.xM + Math.sin(bearingRad) * distanceM,
        yM: geometry.sourceM.yM + Math.cos(bearingRad) * distanceM,
      },
    });
    const effectData = {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      bufferM: 0,
    } as Parameters<typeof applySprayDriftComplaints>[3];
    const first = applySprayDriftComplaints(
      state,
      order,
      sprayedField,
      effectData,
      state.clock,
      seed,
      1,
    );
    const noticeId = `NOTICE-SPRAY-DRIFT-${order.id}-${neighbour.id}`;
    expect(
      first.notices.filter((notice) => notice.id === noticeId),
    ).toHaveLength(1);
    const standingAfter =
      first.neighbours?.find((candidate) => candidate.id === neighbour.id)
        ?.standing ?? neighbour.standing;
    const magnitude = sprayComplaintMagnitude(exposure);
    expect(standingAfter).toBe(
      neighbour.standing + complaintStandingDelta('drift', magnitude),
    );
    const replay = applySprayDriftComplaints(
      first,
      order,
      sprayedField,
      effectData,
      state.clock,
      seed,
      1,
    );
    expect(
      replay.notices.filter((notice) => notice.id === noticeId),
    ).toHaveLength(1);
    expect(
      replay.neighbours?.find((candidate) => candidate.id === neighbour.id)
        ?.standing,
    ).toBe(standingAfter);
  });
});

// @lat: [[crop-operations#Crop operations#Operation handlers]]
describe('crust loss posting', () => {
  function standWithCrust(
    overrides: Partial<CropStand> & Record<string, unknown> = {},
  ): CropStand {
    return {
      cropId: 'corn',
      plantingYear: 0,
      plantingDay: 100,
      stage: 'planted',
      yieldPotentialPerAcre: 180,
      ...overrides,
    } as unknown as CropStand;
  }

  test('publishes persisted lossPosted/lastLossDay in the incident view', () => {
    const stand = standWithCrust({
      crustLossPct: 12,
      crustRain48hMm: 9,
      crustLossPosted: true,
      crustLastLossDay: 137,
      crustLastLossYearIndex: 1,
    });
    const view = crustIncidentView(crustLossAccumulatorFor(stand));
    expect(view.lossPosted).toBe(true);
    expect(view.lastLossDay).toBe(137);
    expect(view.lastLossYearIndex).toBe(1);
    expect(view.lossCount).toBeGreaterThanOrEqual(1);
  });

  test('bounds one night of posted loss with the explicit cap', () => {
    const accumulator = crustLossAccumulatorFor(
      standWithCrust({ crustLossPct: 20, crustRain48hMm: 10 }),
    );
    const advanced = advanceCrustLossAccumulator(accumulator, {
      day: 140,
      yearIndex: 0,
      tick: 12,
      rainMm: 1000,
      breaksCrust: false,
    });
    expect(advanced.lossPct - accumulator.lossPct).toBe(
      CRUST_MAX_NIGHT_LOSS_PCT,
    );
    expect(advanced.lossPct).toBe(25);
    const view = crustIncidentView(advanced);
    expect(view.lossPosted).toBe(true);
    expect(view.lastLossDay).toBe(140);
  });

  test('replaying the same tick does not accrue another loss', () => {
    const input = {
      day: 140,
      yearIndex: 0,
      tick: 12,
      rainMm: 10,
      breaksCrust: false,
    };
    const first = advanceCrustLossAccumulator(
      crustLossAccumulatorFor(standWithCrust({ crustLossPct: 10 })),
      input,
    );
    const replayed = advanceCrustLossAccumulator(first, input);
    expect(replayed).toEqual(first);
    expect(crustIncidentView(replayed).lossCount).toBe(
      crustIncidentView(first).lossCount,
    );
  });

  test('a roll completion clamps recovery when prior loss is near total', () => {
    const stand = standWithCrust({
      crustLossPct: 99.9,
      crustRain48hMm: 12,
      emergedPlantsPerAcre: 1_000,
      targetPlantsPerAcre: 30_000,
    });
    const field = {
      id: 'F-CRUST',
      acres: 10,
      soil: { saturation: 0.4, texture: 'loam' },
      cropStand: stand,
    };
    const state = {
      clock: { yearIndex: 0, day: 110, phase: 'night', ticks: 44 },
      fields: [field],
      notices: [],
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[0];
    const order = {
      id: 'WO-CRUST-ROLL',
      operation: 'roll',
      fieldId: 'F-CRUST',
      status: 'complete',
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const rolled = applyFieldOperationCompletion(state, order, {
      ...state.clock,
      day: 102,
    });
    const emerged = rolled.fields[0]?.cropStand?.emergedPlantsPerAcre ?? 0;
    expect(emerged).toBeGreaterThan(0);
    expect(emerged).toBeLessThanOrEqual(1_250);
    expect(rolled.fields[0]?.cropStand?.crustLossPct ?? 0).toBeLessThan(99.9);
  });

  test('a second wet roll cannot stack the penalty or add fictitious rain', () => {
    const field = {
      id: 'F-WET-ROLL',
      acres: 10,
      soil: { saturation: 0.9, texture: 'loam' },
      cropStand: standWithCrust({
        yieldPotentialPerAcre: 180,
        crustLossPct: 0,
        crustRain48hMm: 0,
      }),
    };
    const state = {
      clock: { yearIndex: 0, day: 102, phase: 'night', ticks: 44 },
      fields: [field],
      notices: [],
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[0];
    const order = (id: string) =>
      ({
        id,
        operation: 'roll',
        fieldId: 'F-WET-ROLL',
        status: 'complete',
      }) as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const first = applyFieldOperationCompletion(state, order('WO-WET-ROLL-1'), {
      ...state.clock,
      day: 102,
    });
    const firstStand = first.fields[0]?.cropStand;
    expect(firstStand?.yieldPotentialPerAcre).toBeCloseTo(180 * 0.97, 6);
    expect(firstStand?.crustRain48hMm ?? 0).toBeGreaterThan(0);
    const second = applyFieldOperationCompletion(
      first,
      order('WO-WET-ROLL-2'),
      { ...state.clock, day: 103, ticks: 48 },
    );
    const secondStand = second.fields[0]?.cropStand;
    expect(secondStand?.yieldPotentialPerAcre).toBe(
      firstStand?.yieldPotentialPerAcre,
    );
    expect(secondStand?.crustRain48hMm).toBe(firstStand?.crustRain48hMm);
  });
});

// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
describe('spray decision weather authority', () => {
  test('composes the field microclimate over the regional series', async () => {
    const run = await createRun({ seed: 'spray-decision-weather' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const day = 120;
    const plain = sprayDecisionWeather(field, run.seed, day);
    const pocketed = sprayDecisionWeather(
      {
        ...field,
        microclimate: {
          relativeElevationM: 0,
          frostPocketOffsetC: -5,
          drydownRatePctPerDay: 0,
          hailRiskMultiplier: 1,
        },
      },
      run.seed,
      day,
    );
    expect(pocketed.tMinC).toBeLessThan(plain.tMinC);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceFieldCrop).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyNutrientFlux).not.toBeAny();
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(poundsPerAcreToKilogramsPerHectare).not.toBeAny();
expectTypeOf(updateSoilWithFlux).not.toBeAny();
