/** W3 storage/crop regressions for the deduplicated engine-side findings. */
import { describe, expect, test } from 'bun:test';
import {
  estimateDrying,
  grainNightShrinkLoss,
  grainStorageRiskReadout,
  OPEN_AIR_UNCOVERED_MULTIPLIER,
  OPEN_AIR_VERMIN_MULTIPLIER,
  openAirExposureLossBu,
  preSaleStorageRiskView,
  wetHoldingClockAtHarvest,
  withWetHoldingClockAtHarvest,
} from '../../src/farmbench/engine/drying.ts';
import {
  applyReputationTermsToSettlement,
  buildSettlementTicket,
  destinationRealizedPriceCents,
  elevatorQueueCost,
  elevatorSettlementWithReputation,
  settlementCashReconciliation,
  settlementGradeAfterStorage,
  ticketGradeDiscountCents,
  unifiedElevatorQueueBu,
  unifiedQueueIdleCostCents,
} from '../../src/farmbench/engine/elevator.ts';
import type {
  ForageFieldRecord,
  ForageLotRecord,
  ForageTestRecord,
} from '../../src/farmbench/engine/forage.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  forageBaleBlockedNotice,
  forageCutWindow,
  isForageCropId,
} from '../../src/farmbench/engine/forage.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  InventoryLotState,
  StructureState,
} from '../../src/farmbench/engine/state/storage-state.ts';
import { airTemperatureForPhase } from '../../src/farmbench/engine/weather.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  binMixingSpoilageLoss,
  binMixingSpoilageShare,
  binMixingSpreadPct,
  binSpoilageLossBu,
  binSpoilageLossByUnit,
  isRootWeightUnit,
  STORAGE_AIR_OVERRIDE_KEYS,
  selectStorageLotsForAir,
  storageAirForDay,
} from '../../src/farmbench/engine/storage-logistics.ts';

/** Minimal FarmCore: optional seams stay absent as in a canonical run. */
function emptyState(): FarmState {
  return {
    schemaVersion: 1,
    configId: 'standard',
    clock: { yearIndex: 0, day: 120, phase: 'night', ticks: 0 },
    finance: {
      cashCents: 1_000_000,
      debtCents: 0,
      operatingLineCents: 0,
    },
    land: { parcels: [] },
    machinery: { machines: [] },
    structures: [],
    inventory: [],
    fields: [],
    livestock: [],
    apiary: [],
    events: [],
    obligations: [],
    programs: { baseAcres: {}, aph: {} },
    ledger: { accounts: [], postings: [] },
    notices: [],
    scheduled: [],
    workOrders: [],
  };
}

/** One unprepped bin holding a grain lot at the supplied moisture. */
function binState(moistures: readonly number[]): FarmState {
  const structure: StructureState = {
    id: 'W3-BIN',
    name: 'W3 bin',
    capacity: 100_000,
    capacityUnit: 'bu',
    condition: 100,
    resaleValueCents: 0,
  };
  return {
    ...emptyState(),
    structures: [structure],
    inventory: moistures.map(
      (moisturePct, index): InventoryLotState => ({
        id: `W3-GRAIN-${index}`,
        productId: 'corn',
        quantity: 10_000,
        unit: 'bu',
        valueCents: 1_000_000,
        storageStructureId: structure.id,
        moisturePct,
        grade: 'US No. 1',
      }),
    ),
  };
}

describe('BS-04: bin mixing share and grade reach the Night shrink', () => {
  test('mixing share is derived only from an above-limit moisture spread', () => {
    expect(binMixingSpoilageShare(1)).toBe(0);
    expect(binMixingSpoilageShare(2)).toBe(0);
    expect(binMixingSpoilageShare(6)).toBeCloseTo(0.16);
    expect(binMixingSpreadPct({ moisturePct: 20 }, [14, 18, null])).toBe(6);
  });

  test('a co-located wet lot pays mixing loss on top of baseline decay', () => {
    const state = binState([14, 20]);
    const lot = state.inventory.find((item) => item.id === 'W3-GRAIN-1');
    expect(lot).toBeDefined();
    const mixed = grainNightShrinkLoss({
      lot: lot as InventoryLotState,
      prepMultiplier: 1,
      moistureSpreadPct: 6,
      stagedOutdoor: false,
    });
    const segregated = grainNightShrinkLoss({
      lot: lot as InventoryLotState,
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(mixed.mixingShare).toBeCloseTo(0.16);
    expect(mixed.loss).toBeGreaterThan(segregated.loss);
    expect(mixed.loss).toBe(
      binSpoilageLossBu(10_000, 1, 0.001, 1) +
        binMixingSpoilageLoss(10_000, 0.16, 1),
    );
    expect(settlementGradeAfterStorage('US No. 1', 6)).toBe('sample');
    expect(settlementGradeAfterStorage('US No. 1', 3)).toBe('US No. 2');
    expect(settlementGradeAfterStorage('US No. 1', 1)).toBe('US No. 1');
  });

  test('an unstored staged lot uses open-air loss, not bin mixing', () => {
    const lot: InventoryLotState = {
      id: 'W3-STAGED',
      productId: 'corn',
      quantity: 10_000,
      unit: 'bu',
      valueCents: 1_000_000,
      moisturePct: 20,
    };
    const staged = grainNightShrinkLoss({
      lot,
      prepMultiplier: 1,
      moistureSpreadPct: 6,
      stagedOutdoor: true,
    });
    expect(staged.loss).toBe(
      openAirExposureLossBu(
        10_000,
        1,
        0.001,
        1,
        OPEN_AIR_UNCOVERED_MULTIPLIER,
        OPEN_AIR_VERMIN_MULTIPLIER,
      ),
    );
  });
});

describe('aeration phase air', () => {
  test('night air is the minimum, not the daily mean', () => {
    const weather = { tMinC: 10, tMaxC: 30 };
    expect(airTemperatureForPhase(weather, 'night')).toBe(10);
    expect(airTemperatureForPhase(weather, 'afternoon')).toBe(30);
    expect(airTemperatureForPhase(weather, 'evening')).toBe(20);
    expect(airTemperatureForPhase(weather, 'night')).toBeLessThan(
      (weather.tMinC + weather.tMaxC) / 2,
    );
  });
});

describe('dryer capacity authority', () => {
  test('a resolved dryer capacity drives the estimated drying hours', () => {
    expect(estimateDrying(1_000, 20, 15, 8, 250).dryingHours).toBe(4);
    expect(estimateDrying(1_000, 20, 15, 8).dryingHours).toBe(2);
  });
});

describe('RC8b: bin spoilage helpers accept root weight units', () => {
  test('cwt, t and short_ton lots shrink in their own unit', () => {
    expect(isRootWeightUnit('cwt')).toBe(true);
    expect(isRootWeightUnit('t')).toBe(true);
    expect(isRootWeightUnit('short_ton')).toBe(true);
    expect(isRootWeightUnit('bu')).toBe(false);
    const tonnes = binSpoilageLossByUnit(1_000, 't', 1, 0.1, 1);
    const hundredweight = binSpoilageLossByUnit(
      1_000 * 22.046226,
      'cwt',
      1,
      0.1,
      1,
    );
    expect(tonnes).toBeCloseTo(hundredweight / 22.046226, 3);
    expect(tonnes).toBeLessThan(1_000);
  });

  test('a stored cwt lot is priced by the shared night-shrink helper', () => {
    const result = grainNightShrinkLoss({
      lot: {
        id: 'W3-ROOT',
        productId: 'potato',
        quantity: 1_000,
        unit: 'cwt',
        valueCents: 500_000,
        storageStructureId: 'W3-ROOT-BIN',
      },
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(result.loss).toBe(1);
    expect(result.mixingShare).toBe(0);
  });
});

describe('D-07/BS-07: wet-holding clock stamped at harvest', () => {
  test('only wet profile-tracked lots get a clock', () => {
    const input = {
      moisturePct: 22,
      safeStorageMoisturePct: 15,
      shortTermHoldingHoursMin: 48,
    };
    expect(wetHoldingClockAtHarvest(input)).toEqual({
      wetHoldingHours: 0,
      wetHoldingLimitHours: 48,
    });
    expect(
      wetHoldingClockAtHarvest({ ...input, moisturePct: 14 }),
    ).toBeUndefined();
    expect(
      wetHoldingClockAtHarvest({
        moisturePct: 22,
        safeStorageMoisturePct: 15,
      }),
    ).toBeUndefined();
  });

  test('the helper stamps a harvest lot rather than trusting a caller mark', () => {
    const lot: InventoryLotState = {
      id: 'W3-WET-HARVEST',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 100_000,
      moisturePct: 22,
    };
    const stamped = withWetHoldingClockAtHarvest(lot, {
      moisturePct: 22,
      safeStorageMoisturePct: 15,
      shortTermHoldingHoursMin: 36,
    });
    expect(stamped.wetHoldingHours).toBe(0);
    expect(stamped.wetHoldingLimitHours).toBe(36);
    expect(lot.wetHoldingLimitHours).toBeUndefined();
  });
});

describe('D-08: pre-sale mycotoxin/spoilage status is published', () => {
  test('warm wet holding publishes risk and heating status', () => {
    const readout = grainStorageRiskReadout(
      {
        id: 'W3-WET',
        quantity: 10_000,
        moisturePct: 22,
        wetHoldingHours: 60,
        wetHoldingLimitHours: 48,
      },
      25,
    );
    expect(readout.mycotoxinRiskIndex).toBe(100);
    expect(readout.sampleGradeSuspected).toBe(true);
    expect(readout.siloHeatingRisk).toBe(true);
    expect(readout.status).toBe('heating');
    expect(readout.nextDaySpoilagePct).toBeGreaterThan(0);
  });

  test('the view reports dry lots as safe and preserves lot order', () => {
    const view = preSaleStorageRiskView([
      { id: 'A', productId: 'corn', quantity: 100, unit: 'bu', valueCents: 1 },
      {
        id: 'B',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 1,
        moisturePct: 12,
      },
    ]);
    expect(view.map((item) => item.lotId)).toEqual(['A', 'B']);
    expect(view[0]?.status).toBe('unknown');
    expect(view[1]?.status).toBe('dry_safe');
    expect(view[1]?.mycotoxinRiskIndex).toBe(0);
  });
});

describe('F-03/F-06: elevator destination and reputation reach cash', () => {
  test('destination premium and basis set the realized price', () => {
    const offers = [
      { buyerId: 'processor', premiumCents: 3_000, basisCents: 1_000 },
      { buyerId: 'elevator', premiumCents: 0, basisCents: 0 },
    ];
    const chosen = destinationRealizedPriceCents(500, offers, 'processor', 100);
    expect(chosen.premiumCentsPerBu).toBe(30);
    expect(chosen.basisCentsPerBu).toBe(10);
    expect(chosen.realizedPriceCentsPerBu).toBe(540);
    expect(
      destinationRealizedPriceCents(500, offers, undefined, 100).buyerId,
    ).toBe('processor');
  });

  test('reputation terms scale the already-floored settlement price', () => {
    expect(applyReputationTermsToSettlement(100, 100)).toBe(110);
    expect(applyReputationTermsToSettlement(100, 50)).toBe(100);
    expect(applyReputationTermsToSettlement(100, 0)).toBe(90);
    expect(
      elevatorSettlementWithReputation(
        { quantityBu: 100, priceCentsPerBu: 100 },
        100,
      ).netCents,
    ).toBe(11_000);
  });

  test('ticket grade haircut reconciles exactly with posted cash', () => {
    const haircut = ticketGradeDiscountCents(10_000, 0, 8_800);
    expect(haircut).toBe(1_200);
    const ticket = buildSettlementTicket({
      quantityBu: 100,
      priceCentsPerBu: 100,
      gradeDiscountCents: haircut,
    });
    expect(ticket.netCents).toBe(8_800);
    expect(settlementCashReconciliation(ticket, 8_800).reconciled).toBe(true);
    expect(settlementCashReconciliation(ticket, 8_799).varianceCents).toBe(-1);
  });
});

describe('F-09: farm and NPC queues share one idle-cost view', () => {
  test('unified queue counts NPC slots before pricing idle time', () => {
    expect(unifiedElevatorQueueBu(1_000, 500, 200)).toBe(1_300);
    const unified = unifiedQueueIdleCostCents({
      farmBookedBu: 1_000,
      npcBookedBu: 500,
      consumedBu: 200,
      offeredBu: 100,
      unloadingRateBuPerHour: 100,
      operatingHoursPerDay: 1,
    });
    expect(unified).toEqual(elevatorQueueCost(1_300, 100, 100, 1));
    expect(unified.idleCostCents).toBeGreaterThan(0);
  });
});

describe('S6a/F1/S7/S8: forage lab, bale gate and catalog bands', () => {
  test('lab RFV is written to the inventory lot as test-derived', () => {
    const field: ForageFieldRecord = {
      fieldId: 'W3-FIELD',
      cropId: 'alfalfa',
      cutYearIndex: 0,
      cutDay: 100,
      moisturePct: 18,
      qualityPct: 80,
      rainHits: 0,
      status: 'baled',
    };
    const lot: ForageLotRecord = {
      id: 'FORAGE-W3',
      inventoryLotId: 'L-FORAGE-W3',
      fieldId: 'W3-FIELD',
      cropId: 'alfalfa',
      storageId: 'barn',
      harvestedYearIndex: 0,
      harvestedDay: 110,
      moisturePct: 18,
      qualityPct: 80,
      quantityKg: 1_000,
      valueCentsPerKg: 18,
      depleted: false,
    };
    const testRecord: ForageTestRecord = {
      id: 'FORAGE-TEST-W3',
      lotId: lot.id,
      orderedYearIndex: 0,
      orderedDay: 150,
      resultDay: 200,
      rfv: 58,
    };
    const state: FarmState = {
      ...emptyState(),
      extendedSystems: {
        forage: { fields: [field], lots: [lot], tests: [testRecord] },
      },
      inventory: [
        {
          id: lot.inventoryLotId,
          productId: 'hay',
          quantity: 1_000,
          unit: 'kg',
          valueCents: 18_000,
        },
      ],
    };
    const next = advanceForageNight(state, state.clock, 'w3-storage');
    expect(
      next.inventory.find((item) => item.id === lot.inventoryLotId)?.testedRfv,
    ).toBe(58);
  });

  test('an unready windrow emits FORAGE_BALE_BLOCKED and mints no lot', () => {
    const field: ForageFieldRecord = {
      fieldId: 'W3-UNREADY',
      cropId: 'alfalfa',
      cutYearIndex: 0,
      cutDay: 118,
      moisturePct: 40,
      qualityPct: 88,
      rainHits: 0,
      status: 'curing',
    };
    const state: FarmState = {
      ...emptyState(),
      extendedSystems: {
        forage: { fields: [field], lots: [], tests: [] },
      },
    };
    const order: WorkOrderState = {
      id: 'WO-W3-BALE',
      operation: 'bale_forage',
      fieldId: field.fieldId,
      acres: 10,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'active',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'forage_field',
        operation: 'bale_forage',
        cropId: 'alfalfa',
        storageId: 'barn',
      },
    };
    const effectData = order.effectData as Extract<
      NonNullable<WorkOrderState['effectData']>,
      { readonly kind: 'forage_field' }
    >;
    const result = applyForageWorkOrderCompletion(
      state,
      order,
      effectData,
      state.clock,
      'w3-storage',
    );
    expect(
      result.notices.some((notice) => notice.code === 'FORAGE_BALE_BLOCKED'),
    ).toBe(true);
    expect(result.extendedSystems?.forage?.lots).toHaveLength(0);
    expect(result.inventory.some((lot) => lot.id.startsWith('L-FORAGE'))).toBe(
      false,
    );
    expect(
      forageBaleBlockedNotice(order, 'PREREQUISITE', state.clock, state.notices)
        .code,
    ).toBe('FORAGE_BALE_BLOCKED');
  });

  test('unplantable forage ids are absent and the cut window needs dry days', () => {
    expect(isForageCropId('alfalfa')).toBe(true);
    expect(isForageCropId('grass_hay')).toBe(false);
    expect(isForageCropId('corn_silage')).toBe(false);
    expect(
      forageCutWindow([{ precipMm: 0 }, { precipMm: 5 }, { precipMm: 0 }])
        .canCut,
    ).toBe(false);
    expect(
      forageCutWindow([{ precipMm: 0 }, { precipMm: 0 }, { precipMm: 0 }])
        .canCut,
    ).toBe(true);
  });
});

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
describe('E29 weather-truthful storage air overrides', () => {
  test('storage air is resolved from weather and caller air fields are echoed', () => {
    const weather = {
      tMinC: 8,
      tMaxC: 24,
      relativeHumidityPct: 72,
    };
    const truthful = storageAirForDay({}, weather);
    const overridden = storageAirForDay(
      {
        airTemperatureC: -40,
        relativeHumidityPct: 0,
        grainTemperatureC: 999,
      },
      weather,
    );
    expect(overridden.airTemperatureC).toBe(truthful.airTemperatureC);
    expect(overridden.relativeHumidityPct).toBe(truthful.relativeHumidityPct);
    expect(overridden.source).toBe('weather');
    expect(overridden.airTemperatureC).toBe(16);
    expect(overridden.relativeHumidityPct).toBe(72);
    expect(overridden.ignoredArgs).toEqual([
      'airTemperatureC',
      'relativeHumidityPct',
      'grainTemperatureC',
    ]);
    expect(STORAGE_AIR_OVERRIDE_KEYS).toContain('airTemperatureC');
  });

  test('override disclosure is deterministic and selection honours requested ids', () => {
    const weather = { tMinC: 4, tMaxC: 12, relativeHumidityPct: 80 };
    const first = storageAirForDay({ tMinC: 99 }, weather);
    const second = storageAirForDay({ tMinC: -99 }, weather);
    expect(first).toEqual(second);
    expect(first.ignoredArgs).toEqual(['tMinC']);
    const lots = binState([14, 20]).inventory;
    expect(
      selectStorageLotsForAir(lots, ['W3-GRAIN-1']).map((lot) => lot.id),
    ).toEqual(['W3-GRAIN-1']);
    expect(selectStorageLotsForAir(lots, [])).toBe(lots);
    expect(selectStorageLotsForAir(lots, ['MISSING'])).toEqual([]);
  });
});
