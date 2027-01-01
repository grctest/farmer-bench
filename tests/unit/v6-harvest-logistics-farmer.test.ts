/** Regression coverage for the agent-readiness v6 harvest-logistics findings (HL-01..HL-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  bookContractor,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../src/farmbench/engine/contractor-capacity.ts';
import {
  applyCropWorkOrderCompletion,
  applyFlowerHarvestCompletion,
} from '../../src/farmbench/engine/crop-completion.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../src/farmbench/engine/flower-contract.ts';
import {
  assignGrainCart,
  bookCustomCrew,
  consumeCustomCrewCoverage,
  handHarvestCrewCovered,
  harvestLogisticsAlerts,
  harvestStarvationLossPct,
  logisticsFor,
  pruneHarvestLogisticsNight,
  releaseCustomCrew,
  releaseGrainCart,
} from '../../src/farmbench/engine/harvest-logistics.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { handHarvestLabourRequirementForCrop } from '../../src/farmbench/engine/scheduler/capacity.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { harvestLogisticsToolEntries } from '../../src/farmbench/tools/registry/harvest-logistics.ts';
import { activateOperationWorkOrder } from '../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();

const manageHarvest = harvestLogisticsToolEntries[0]?.tool;
if (manageHarvest === undefined) throw new Error('missing manage_harvest');

function standFor(
  cropId: string,
  yieldUnit = 'bu',
  yieldPotentialPerAcre = 180,
) {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1_444,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre,
      yieldUnit,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1_444,
  };
}

function harvestOrder(
  state: FarmState,
  fieldId: string,
  cropId: string,
  id = 'WO-HARVEST',
): WorkOrderState {
  return {
    id,
    operation: 'harvest',
    fieldId,
    acres: state.fields.find((field) => field.id === fieldId)?.acres ?? 0,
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
    effectData: { kind: 'harvest_crop', cropId },
  };
}

function unzonedCornState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  return {
    ...base,
    fields: [{ ...unzoned, cropStand: standFor('corn') }],
  };
}

function harvestCorn(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return applyCropWorkOrderCompletion(
    state,
    harvestOrder(state, field.id, 'corn'),
    catalog.crops,
    { ...state.clock, phase: 'afternoon' },
    catalog.grainHandling,
    'v6-hl',
  );
}

function lotFor(state: FarmState, id = 'L-WO-HARVEST') {
  return state.inventory.find((lot) => lot.id === id);
}

describe('HL-01 starvation is priced at harvest settlement', () => {
  test('a small cart reduces the settled lot and records the loss', () => {
    const base = unzonedCornState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const baseline = harvestCorn(base);
    const baselineLot = lotFor(baseline);
    expect(baselineLot?.quantity ?? 0).toBeGreaterThan(0);

    const order = harvestOrder(base, field.id, 'corn');
    const withOrder: FarmState = {
      ...base,
      workOrders: [{ ...order, status: 'active' }],
    };
    const assigned = assignGrainCart(withOrder, order.id, 'CART-1');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    const lossPct = harvestStarvationLossPct(assigned.state, order.id);
    expect(lossPct).toBeGreaterThan(0);
    const harvested = applyCropWorkOrderCompletion(
      assigned.state,
      order,
      catalog.crops,
      { ...base.clock, phase: 'afternoon' },
      catalog.grainHandling,
      'v6-hl',
    );
    const starvedLot = lotFor(harvested);
    expect(starvedLot?.quantity ?? 0).toBeLessThan(baselineLot?.quantity ?? 0);
    const summary = harvested.harvestSummaries?.[0];
    expect(summary?.starvationLossPct).toBe(lossPct);
    const alert = harvestLogisticsAlerts(assigned.state).find((item) =>
      item.id.startsWith('harvestlog:CART-'),
    );
    expect(alert?.enablingTool).toBe('manage_harvest');
  });

  test('carts whose capacity covers throughput keep the baseline quantity', () => {
    const base = unzonedCornState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const baseline = harvestCorn(base);
    const order = harvestOrder(base, field.id, 'corn');
    let state: FarmState = {
      ...base,
      workOrders: [{ ...order, status: 'active' }],
    };
    for (const cartId of ['CART-1', 'CART-2', 'CART-3']) {
      const assigned = assignGrainCart(state, order.id, cartId);
      expect(assigned.ok).toBe(true);
      if (!assigned.ok) return;
      state = assigned.state;
    }
    expect(harvestStarvationLossPct(state, order.id)).toBe(0);
    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...base.clock, phase: 'afternoon' },
      catalog.grainHandling,
      'v6-hl',
    );
    expect(lotFor(harvested)?.quantity).toBe(lotFor(baseline)?.quantity);
    expect(harvested.harvestSummaries?.[0]?.starvationLossPct).toBeUndefined();
  });
});

describe('HL-02 straw fate changes residue, straw and nutrient return', () => {
  function harvestWithFate(fate: 'bale' | 'chop' | 'graze' | undefined) {
    const base = unzonedCornState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: [
        { ...field, ...(fate === undefined ? {} : { strawFate: fate }) },
      ],
    };
    return harvestCorn(state);
  }

  test('bale routes straw to inventory and removes it from residue', () => {
    const baseline = harvestWithFate(undefined);
    const bale = harvestWithFate('bale');
    expect(bale.inventory.some((lot) => lot.id === 'L-WO-HARVEST-STRAW')).toBe(
      true,
    );
    expect(bale.fields[0]?.residueKgHa).toBeLessThan(
      baseline.fields[0]?.residueKgHa ?? 0,
    );
    expect(bale.fields[0]?.strawFate).toBeUndefined();
  });

  test('chop keeps residue and returns organic nutrients', () => {
    const baseline = harvestWithFate(undefined);
    const chop = harvestWithFate('chop');
    expect(chop.fields[0]?.residueKgHa).toBeCloseTo(
      baseline.fields[0]?.residueKgHa ?? 0,
      5,
    );
    const baseReturned = baseline.harvestSummaries?.[0]?.nutrientReturnedKgHa;
    const chopReturned = chop.harvestSummaries?.[0]?.nutrientReturnedKgHa;
    expect(chopReturned?.nitrogenKgHa ?? 0).toBeGreaterThan(
      baseReturned?.nitrogenKgHa ?? 0,
    );
    expect(chop.fields[0]?.strawFate).toBeUndefined();
  });

  test('graze removes the grazed share of residue', () => {
    const baseline = harvestWithFate(undefined);
    const graze = harvestWithFate('graze');
    expect(graze.fields[0]?.residueKgHa).toBeLessThan(
      baseline.fields[0]?.residueKgHa ?? 0,
    );
    expect(graze.inventory.some((lot) => lot.id === 'L-WO-HARVEST-STRAW')).toBe(
      false,
    );
  });

  test('graze removes half of the harvest residue', () => {
    const baseline = unzonedCornState();
    const field = baseline.fields[0];
    if (field === undefined) throw new Error('missing field');
    const none = harvestCorn(baseline);
    const grazed = harvestCorn({
      ...baseline,
      fields: [{ ...field, strawFate: 'graze' }],
    });
    const expectedGrazed = Math.max(
      0,
      (none.fields[0]?.residueKgHa ?? 0) -
        (none.fields[0]?.residueKgHa ?? 0) * 0.5,
    );
    expect(grazed.fields[0]?.residueKgHa).toBeCloseTo(expectedGrazed, 2);
  });
});

describe('HL-03 activation re-checks the hand-harvest crew gate', () => {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');

  test('a queued pumpkin harvest refuses activation without a crew', () => {
    const order = {
      ...harvestOrder(base, field.id, 'pumpkin', 'WO-PUMPKIN-ACT'),
      status: 'queued' as const,
      effectData: { kind: 'harvest_crop' as const, cropId: 'pumpkin' },
    };
    const state: FarmState = { ...base, workOrders: [order] };
    const refused = activateOperationWorkOrder(state, {
      id: order.id,
      machineId: 'combine_class7',
      operatorId: 'OWNER',
    });
    expect(refused.code).toBe('HAND_HARVEST_CREW_REQUIRED');
    expect((refused.data as Record<string, unknown>)['enablingTool']).toBe(
      'manage_harvest',
    );

    const requirement = handHarvestLabourRequirementForCrop(
      'pumpkin',
      field.acres,
    );
    if (requirement === null) throw new Error('missing pumpkin requirement');
    const booked: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        harvestLogistics: {
          carts: [],
          crews: [
            {
              id: 'CREW-PUMPKIN',
              crewId: 'CREW-PUMPKIN',
              startDay: state.clock.day,
              days: 1,
              costCents: 1,
              yearIndex: state.clock.yearIndex,
              cropId: 'pumpkin',
              crewSize: requirement.crewSize,
              bookedAcres: field.acres,
            },
          ],
        },
      },
    };
    const after = activateOperationWorkOrder(booked, {
      id: order.id,
      machineId: 'combine_class7',
      operatorId: 'OWNER',
    });
    expect(after.code).not.toBe('HAND_HARVEST_CREW_REQUIRED');
  });
});

describe('HL-04 crew bookings are year-scoped and consumed', () => {
  test('a crew window never covers the same calendar day of the next year', () => {
    const base = buildStartingState(catalog);
    const requirement = handHarvestLabourRequirementForCrop('pumpkin', 1);
    if (requirement === null) throw new Error('missing requirement');
    const booked = bookCustomCrew(
      base,
      'CREW-Y',
      100,
      1,
      base.clock,
      requirement,
      1,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    expect(handHarvestCrewCovered(booked.state, 'pumpkin', 100, 3, 1, 0)).toBe(
      true,
    );
    expect(handHarvestCrewCovered(booked.state, 'pumpkin', 100, 3, 1, 1)).toBe(
      false,
    );
    const consumed = consumeCustomCrewCoverage(
      booked.state,
      'pumpkin',
      100,
      3,
      1,
      0,
    );
    expect(handHarvestCrewCovered(consumed, 'pumpkin', 100, 3, 1, 0)).toBe(
      false,
    );
    expect(logisticsFor(consumed).crews).toHaveLength(0);
  });

  test('a booking window cannot cross the crop-year boundary', () => {
    const base = buildStartingState(catalog);
    const result = bookCustomCrew(base, 'CREW-X', 365, 2, base.clock);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('the whole-field pumpkin harvest consumes its booked crew', () => {
    const base = unzonedCornState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const requirement = handHarvestLabourRequirementForCrop(
      'pumpkin',
      field.acres,
    );
    if (requirement === null) throw new Error('missing requirement');
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: standFor('pumpkin', 'lb', 25_000),
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        harvestLogistics: {
          carts: [],
          crews: [
            {
              id: 'CREW-P',
              crewId: 'CREW-P',
              startDay: base.clock.day,
              days: 1,
              costCents: 1,
              yearIndex: base.clock.yearIndex,
              cropId: 'pumpkin',
              crewSize: requirement.crewSize,
              bookedAcres: field.acres,
            },
          ],
        },
      },
    };
    const harvested = applyCropWorkOrderCompletion(
      state,
      harvestOrder(state, field.id, 'pumpkin'),
      catalog.crops,
      { ...state.clock, phase: 'afternoon' },
      catalog.grainHandling,
      'v6-hl',
    );
    expect(logisticsFor(harvested).crews).toHaveLength(0);
  });
});

describe('HL-05 a paid cut-flower crew replaces the cut labour charge', () => {
  const cutCrop = catalog.crops.crops.find((crop) => crop.id === 'cut_flowers');
  if (cutCrop === undefined) throw new Error('missing cut_flowers crop');
  const cutDay = runDayFromCalendarDate(6, 10);
  const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);

  function flowerState(): FarmState {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const { zones: _zones, ...unzoned } = field;
    const workers = Array.from({ length: 4 }, (_, index) => ({
      id: `W-CUT-${index}`,
      role: 'flower_cutter',
      skill: 0.7,
      hourlyWageCents: 2_000,
      shiftHours: 12,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    }));
    const state: FarmState = {
      ...base,
      clock: cutClock,
      fields: [
        {
          ...unzoned,
          acres: 1,
          residueKgHa: 0,
          cropStand: {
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
              yieldPotentialPerAcre: 6_000,
              yieldUnit: FLOWER_SALE_UNIT,
              valuation: {
                kind: 'annual',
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
              expectedCutsPerYear: cutCrop.cutting?.expected_cuts_per_year ?? 4,
              windows: (cutCrop.cutting?.windows ??
                []) as readonly FlowerCutWindow[],
              yearIndex: 0,
              day: cutDay,
            }),
          },
        },
      ],
      labour: { workers, wagesPayableCents: 0 },
      workerSeams: workers.map((worker) => ({
        workerId: worker.id,
        specialty: 'flower_cutter',
        specialtySkill: worker.skill,
      })) as never,
      extendedSystems: {
        ...base.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
        },
      },
    };
    return buildFlowerCoolerStructure(state, { clock: state.clock });
  }

  function cutOrder(state: FarmState): WorkOrderState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...createWorkOrder({
        id: 'WO-CUT-FL',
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
      operatorId: 'W-CUT-0',
    };
  }

  function settleFlower(state: FarmState): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return applyFlowerHarvestCompletion(
      state,
      cutOrder(state),
      field,
      0,
      cutCrop,
      state.clock,
    );
  }

  test('booking a crew means the cut labour is not charged a second time', () => {
    const base = flowerState();
    const baseline = settleFlower(base);
    expect(
      baseline.extendedSystems?.flowerCutLabour?.postings?.length ?? 0,
    ).toBe(1);

    const requirement = handHarvestLabourRequirementForCrop('cut_flowers', 1);
    if (requirement === null) throw new Error('missing flower requirement');
    const booked = bookCustomCrew(
      base,
      'CREW-FL',
      base.clock.day,
      1,
      base.clock,
      requirement,
      1,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const withCrew = settleFlower(booked.state);
    expect(
      withCrew.extendedSystems?.flowerCutLabour?.postings?.length ?? 0,
    ).toBe(0);
    expect(
      withCrew.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(
      baseline.inventory.filter((lot) => lot.productId === 'cut_flowers')
        .length,
    );
    // The booking's priced acres were consumed by the cut.
    expect(logisticsFor(withCrew).crews).toHaveLength(0);
    // The flat crew fee remains the single contractor charge for this cut.
    const bookedLedger = booked.state.ledger.postings.length;
    expect(withCrew.ledger.postings.length).toBe(bookedLedger);
  });
});

describe('HL-06 cart capacity is state-derived and validated', () => {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');

  test('manage_harvest ignores caller cartCapacityBu and refuses duplicates', () => {
    const order = harvestOrder(base, field.id, 'corn');
    const state: FarmState = {
      ...base,
      workOrders: [{ ...order, status: 'active' }],
    };
    const result = manageHarvest.invoke(state, {
      action: 'cart',
      orderId: order.id,
      cartId: 'CART-1',
      cartCapacityBu: 999_999,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['ignoredArgs']).toEqual(['cartCapacityBu']);
    expect(data['starvationRisk'] as number).toBeGreaterThan(0);
    const duplicate = manageHarvest.invoke(result.state, {
      action: 'cart',
      orderId: order.id,
      cartId: 'CART-1',
    });
    expect(duplicate.code).toBe('DUPLICATE_RECORD');
  });

  test('release_cart frees the bounded cart list', () => {
    const order = harvestOrder(base, field.id, 'corn');
    const state: FarmState = {
      ...base,
      workOrders: [{ ...order, status: 'active' }],
    };
    const assigned = assignGrainCart(state, order.id, 'CART-1');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    const released = releaseGrainCart(assigned.state, order.id, 'CART-1');
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    expect(logisticsFor(released.state).carts).toHaveLength(0);
  });
});

describe('HL-07 published contractor rate equals the charged rate', () => {
  test('non-neutral standing publishes the rate that is charged', () => {
    const quote = contractorWeekQuote('farmbench', 'combine_harvest', 0, 0);
    const published = contractorPriceRateCents(quote, {
      bookedCrewDays: 0,
      contractorScore: 80,
    });
    const booking = bookContractor({
      seed: 'farmbench',
      service: 'combine_harvest',
      weekIndex: 0,
      crewDays: 1,
      yearIndex: 0,
      contractorScore: 80,
    });
    expect(booking.ok).toBe(true);
    if (!booking.ok) return;
    expect(booking.booking.rateCents).toBe(published);
  });
});

describe('HL-08 manage_harvest respects the external-labor policy', () => {
  test('crew booking is refused when external labor is disabled', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      runConfig: { ...base.runConfig, allowExternalLabor: false },
    };
    const ledgerBefore = state.ledger.postings.length;
    const result = manageHarvest.invoke(state, {
      action: 'crew',
      crewId: 'CREW-X',
      startDay: state.clock.day,
      days: 1,
    });
    expect(result.code).toBe('EXTERNAL_LABOR_DISABLED');
    expect(result.state).toBe(state);
    expect(result.state.ledger.postings).toHaveLength(ledgerBefore);
  });
});

describe('HL-09 expired logistics records prune so the caps recover', () => {
  test('the Night prune retires expired crews and returns the slot', () => {
    const base = buildStartingState(catalog);
    const expired = Array.from({ length: 8 }, (_, index) => ({
      id: `CREW-${index}`,
      crewId: `C-${index}`,
      startDay: 1,
      days: 1,
      costCents: 100,
      yearIndex: 0,
      bookedAcres: 1,
    }));
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        harvestLogistics: { carts: [], crews: expired },
      },
    };
    const full = bookCustomCrew(state, 'NEW', 2, 1, state.clock);
    expect(full.ok).toBe(false);
    if (full.ok) return;
    expect(full.code).toBe('RECORD_CAP_EXCEEDED');
    const pruned = pruneHarvestLogisticsNight(state, 0, 100);
    expect(logisticsFor(pruned).crews).toHaveLength(0);
    const booked = bookCustomCrew(pruned, 'NEW', 100, 1, pruned.clock);
    expect(booked.ok).toBe(true);
  });

  test('a live future crew is not pruned and cancel_crew frees its slot', () => {
    const base = buildStartingState(catalog);
    const booked = bookCustomCrew(
      base,
      'CREW-LIVE',
      base.clock.day + 50,
      2,
      base.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const pruned = pruneHarvestLogisticsNight(booked.state, 0, base.clock.day);
    expect(logisticsFor(pruned).crews).toHaveLength(1);
    const cancelled = releaseCustomCrew(booked.state, 'CREW-LIVE');
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(logisticsFor(cancelled.state).crews).toHaveLength(0);
  });
});

describe('HL-10 status alerts and validation hints', () => {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');

  test('status publishes full alert objects, not bare ids', () => {
    const order = harvestOrder(base, field.id, 'corn');
    const state: FarmState = {
      ...base,
      workOrders: [{ ...order, status: 'active' }],
    };
    const carted = manageHarvest.invoke(state, {
      action: 'cart',
      orderId: order.id,
      cartId: 'CART-1',
    });
    const status = manageHarvest.invoke(carted.state, { action: 'status' });
    const alerts = (status.data as { alerts: Record<string, unknown>[] })
      .alerts;
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0]?.['severity']).toBe('medium');
    expect(typeof alerts[0]?.['message']).toBe('string');
    expect(alerts[0]?.['enablingTool']).toBe('manage_harvest');
  });

  test('empty ids are rejected and a missing order names its enabling tool', () => {
    const emptyCart = manageHarvest.invoke(base, {
      action: 'cart',
      orderId: 'WO-X',
      cartId: '',
    });
    expect(emptyCart.code).toBe('VALIDATION_ERROR');
    const missing = manageHarvest.invoke(base, {
      action: 'cart',
      orderId: 'WO-MISSING',
      cartId: 'CART-1',
    });
    expect(missing.code).toBe('NOT_FOUND');
    expect((missing.data as Record<string, unknown>)['enablingTool']).toBe(
      'harvest_field',
    );
    const emptyCrew = manageHarvest.invoke(base, {
      action: 'crew',
      crewId: '',
      days: 1,
    });
    expect(emptyCrew.code).toBe('VALIDATION_ERROR');
  });
});
