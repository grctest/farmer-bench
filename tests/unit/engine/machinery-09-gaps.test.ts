/** 09 gaps: acquisition lead times and used-market immediacy. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  calibrationFuelUpliftPct,
  calibrationOverdue,
  overlapWastePct,
  planterSeedErrorPct,
  sprayerOverapplyPct,
  tyreFuelUpliftPct,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  COMBINE_UNTUNED_ROTOR_LOSS_PCT,
  combineLossFromSettings,
} from '../../../src/farmbench/engine/harvest.ts';
import {
  AUCTION_COMMISSION_RATE,
  AUCTION_TRANSPORT_CENTS,
  auctionSettlement,
  COMBINE_ROTOR_LOSS_BASE_PCT,
  checkMachineConfigure,
  coldStartFailureRisk,
  dayOrdinal,
  equipmentLeadTimeDays,
  FUEL_TANK_RESERVE_L,
  headerCoversCrop,
  isPeakRepairSeason,
  machineDelivered,
  machineFuelBurnL,
  machineryNeglectUpliftPct,
  readyTickAfterDays,
  repairDowntimeDays,
  repairQuoteCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

const catalog = await loadCatalogBundle();

/** Equipment. */
function equipment(id: string) {
  const found = catalog.equipment.machines.find((item) => item.id === id);
  if (found === undefined) throw new Error(`missing equipment ${id}`);
  return found;
}

// @lat: [[unit-engine#Engine unit tests#09 gaps: acquisition lead times and used-market immediacy]]
describe('09 gaps: acquisition lead times and used-market immediacy', () => {
  test('large/specialist kit carries multi-week lead times, small kit is immediate', () => {
    expect(equipmentLeadTimeDays(equipment('combine_class9'))).toBe(35);
    expect(equipmentLeadTimeDays(equipment('beet_defoliator_lifter'))).toBe(42);
    expect(equipmentLeadTimeDays(equipment('sprayer_self_propelled'))).toBe(35);
    expect(equipmentLeadTimeDays(equipment('planter_8row'))).toBe(0);
    expect(equipmentLeadTimeDays(equipment('utility_tractor_75'))).toBe(0);
  });

  test('catalog fallback tiers large/specialist kit without a lead field', () => {
    expect(equipmentLeadTimeDays({ kind: 'specialist' })).toBe(28);
    expect(equipmentLeadTimeDays({ tier: 'T2' })).toBe(14);
    expect(equipmentLeadTimeDays({})).toBe(0);
  });

  test('an October combine is not delivered in October', () => {
    const ordered = dayOrdinal(0, 274);
    const available = ordered + 35;
    // Ordered Oct 1 (day 274), available Nov 8: still pending on Oct 20.
    expect(
      machineDelivered(
        {
          machineId: 'M-X',
          condition: 100,
          engineHours: 0,
          resaleValueCents: 1,
          availableYearIndex: Math.floor((available - 1) / 365),
          availableDay: ((available - 1) % 365) + 1,
        },
        0,
        293,
      ),
    ).toBe(false);
    expect(
      machineDelivered(
        {
          machineId: 'M-X',
          condition: 100,
          engineHours: 0,
          resaleValueCents: 1,
          availableYearIndex: Math.floor((available - 1) / 365),
          availableDay: ((available - 1) % 365) + 1,
        },
        0,
        312,
      ),
    ).toBe(true);
  });

  test('machines without delivery dates are yard-immediate', () => {
    const state = buildStartingState(catalog);
    for (const machine of state.machinery.machines) {
      expect(machineDelivered(machine, 0, 1)).toBe(true);
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#09 gaps: configure/attach power and header validation]]
describe('09 gaps: configure/attach power and header validation', () => {
  test('16-row planter behind the 75 hp utility is incompatible', () => {
    const check = checkMachineConfigure({
      powerHp: 75,
      requiredPowerHp: 150,
      implementCapabilities: ['plant'],
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
    });
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.code).toBe('IMPLEMENT_INCOMPATIBLE');
    }
  });

  test('16-row planter behind the 150 hp row-crop tractor binds with field-edge time', () => {
    const check = checkMachineConfigure({
      powerHp: 150,
      requiredPowerHp: 150,
      implementCapabilities: ['plant'],
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
    });
    expect(check).toMatchObject({
      ok: true,
      switchHours: 0.5,
      switchKm: 4,
      attachChanged: true,
    });
  });

  test('header crop scope gates corn vs grain', () => {
    expect(headerCoversCrop(['corn', 'corn_early'], 'corn')).toBe(true);
    expect(headerCoversCrop(['soybean', 'winter_wheat', 'oats'], 'corn')).toBe(
      false,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#09 gaps: repair as scheduled downtime]]
describe('09 gaps: repair as scheduled downtime', () => {
  test('minor repair takes 2 days, major takes 4, express saves a day at +50%', () => {
    const minor = {
      conditionGain: 10,
      express: false,
      partsInStock: true,
      peakSeason: false,
    };
    const major = {
      conditionGain: 40,
      express: false,
      partsInStock: true,
      peakSeason: false,
    };
    expect(repairDowntimeDays(minor)).toBe(2);
    expect(repairDowntimeDays(major)).toBe(4);
    expect(repairDowntimeDays({ ...major, express: true })).toBe(3);
    expect(
      repairDowntimeDays({ ...minor, partsInStock: false, peakSeason: false }),
    ).toBe(4);
    expect(
      repairDowntimeDays({ ...minor, partsInStock: false, peakSeason: true }),
    ).toBe(7);
    expect(isPeakRepairSeason(120)).toBe(true);
    expect(isPeakRepairSeason(200)).toBe(false);
  });

  test('express quotes +50% and ready ticks advance 4 phases per day', () => {
    expect(repairQuoteCents(10_000, 20, false)).toBe(2_000);
    expect(repairQuoteCents(10_000, 20, true)).toBe(3_000);
    expect(readyTickAfterDays(100, 2)).toBe(108);
  });

  test('a repaired machine returns to service only when its ready tick elapses', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const readyTick = readyTickAfterDays(state.clock.ticks, 2);
    const down: typeof state = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? {
                ...candidate,
                condition: 70,
                outOfService: true,
                readyTick,
                partsStatus: 'ordered',
                workshopJobId: `WS-R-${machine.machineId}-0`,
              }
            : candidate,
        ),
      },
    };
    const early = createMachinerySystem().run(down, {
      completedClock: down.clock,
      seed: 'repair-time-test',
    });
    expect(
      early.machinery.machines.find(
        (matchingMachine) => matchingMachine.machineId === machine.machineId,
      )?.outOfService,
    ).toBe(true);
    const lateClock = { ...down.clock, ticks: readyTick };
    const late = createMachinerySystem().run(down, {
      completedClock: lateClock,
      seed: 'repair-time-test',
    });
    const returned = late.machinery.machines.find(
      (candidateMachine) => candidateMachine.machineId === machine.machineId,
    );
    expect(returned?.outOfService).toBe(false);
    expect(returned?.readyTick).toBeUndefined();
    expect(
      late.notices.some((notice) => notice.code === 'REPAIR_COMPLETED'),
    ).toBe(true);
  });

  test('repair completion clears downtime fields exactly once across replay', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const readyTick = readyTickAfterDays(state.clock.ticks, 2);
    const down: typeof state = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? {
                ...candidate,
                outOfService: true,
                readyTick,
                repairTimeDays: 2,
                repairVendor: 'dealer',
                partsStatus: 'ordered',
                workshopJobId: `WS-R-${machine.machineId}-0`,
                repairResumeWorkOrderIds: [],
              }
            : candidate,
        ),
      },
    };
    const lateClock = { ...down.clock, ticks: readyTick };
    const first = createMachinerySystem().run(down, {
      completedClock: lateClock,
      seed: 'repair-replay-test',
    });
    const second = createMachinerySystem().run(first, {
      completedClock: lateClock,
      seed: 'repair-replay-test',
    });
    const returned = first.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(returned?.outOfService).toBe(false);
    expect(returned?.readyTick).toBeUndefined();
    expect(returned?.repairTimeDays).toBeUndefined();
    expect(returned?.partsStatus).toBeUndefined();
    expect(second.machinery.machines).toEqual(first.machinery.machines);
    expect(
      second.notices.filter((notice) => notice.code === 'REPAIR_COMPLETED'),
    ).toHaveLength(
      first.notices.filter((notice) => notice.code === 'REPAIR_COMPLETED')
        .length,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#09 gaps: calibration debits bite over time, not as cost-only]]
describe('09 gaps: calibration debits bite over time, not as cost-only', () => {
  test('a missing calibration record is overdue from the first day', () => {
    expect(calibrationOverdue('sprayer', null, 1)).toBe(true);
    expect(calibrationOverdue('sprayer', undefined, 200)).toBe(true);
    expect(calibrationOverdue('sprayer', 1, 1)).toBe(false);
    expect(calibrationOverdue('sprayer', 1, 181)).toBe(true);
    expect(calibrationOverdue('planter', 1, 365)).toBe(false);
    expect(calibrationOverdue('planter', 1, 366)).toBe(true);
  });

  test('overdue debits convert to seeding error, over-application, overlap and fuel uplift', () => {
    expect(planterSeedErrorPct(true)).toBe(0.12);
    expect(planterSeedErrorPct(false)).toBe(0);
    expect(sprayerOverapplyPct(true)).toBe(0.15);
    expect(overlapWastePct(true)).toBe(0.075);
    expect(tyreFuelUpliftPct(true)).toBe(0.08);
    expect(
      calibrationFuelUpliftPct({
        planterOverdue: true,
        sprayerOverdue: true,
        combineOverdue: true,
        tyresOverdue: true,
      }),
    ).toBeCloseTo(0.26, 10);
    expect(
      calibrationFuelUpliftPct({
        planterOverdue: false,
        sprayerOverdue: false,
        combineOverdue: false,
        tyresOverdue: false,
      }),
    ).toBe(0);
  });

  test('uncalibrated spray work posts waste while calibrated work does not', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = advanceWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          createWorkOrder({
            id: 'WO-SPRAY-WASTE',
            operation: 'spray',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: state.clock.ticks,
            effectData: {
              kind: 'spray_field',
              productId: 'glyphosate',
              rateLPerAcre: 1,
            },
          }),
          machine.machineId,
          'W-owner',
        ),
        state.clock.ticks,
      ),
      2,
      state.clock.ticks + 1,
    );
    const completedClock = { ...state.clock, ticks: state.clock.ticks + 1 };
    const withChem: typeof state = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-CHEM',
          productId: 'glyphosate',
          quantity: 100,
          unit: 'L',
          valueCents: 10_000,
        },
      ],
    };
    // Never calibrated: sprayer debit is overdue from day one.
    const uncalibrated = createMachinerySystem().run(
      {
        ...withChem,
        machinery: {
          machines: withChem.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, calibrationDays: { planter: 0 } }
              : candidate,
          ),
        },
        workOrders: [active],
      },
      { completedClock, seed: 'spray-waste-test' },
    );
    expect(
      uncalibrated.notices.some(
        (notice) => notice.code === 'SPRAYER_UNCALIBRATED',
      ),
    ).toBe(true);
    const wasteBefore = uncalibrated.ledger.accounts.find(
      (account) => account.accountId === 'crop_protection',
    )?.debitsCents;
    expect(wasteBefore).toBeGreaterThan(0);

    // Calibrated this morning: no waste, no notice.
    const calibrated = createMachinerySystem().run(
      {
        ...withChem,
        machinery: {
          machines: withChem.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? {
                  ...candidate,
                  calibrationDays: {
                    sprayer: dayOrdinal(
                      completedClock.yearIndex,
                      completedClock.day,
                    ),
                  },
                }
              : candidate,
          ),
        },
        workOrders: [active],
      },
      { completedClock, seed: 'spray-waste-test' },
    );
    expect(
      calibrated.notices.some(
        (notice) => notice.code === 'SPRAYER_UNCALIBRATED',
      ),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#09 gaps: fuel as logistics]]
describe('09 gaps: fuel as logistics', () => {
  test('burn scales with calibration uplift and winter diesel removes cold-start risk', () => {
    expect(machineFuelBurnL(2, 14, 0)).toBe(28);
    expect(machineFuelBurnL(2, 14, 0.08)).toBeCloseTo(30.24, 10);
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, false)).toBe(0);
  });

  test('a machine that runs dry stalls the work order instead of burning cash', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = advanceWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          createWorkOrder({
            id: 'WO-RUN-DRY',
            operation: 'till',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: state.clock.ticks,
          }),
          machine.machineId,
          'W-owner',
        ),
        state.clock.ticks,
      ),
      2,
      state.clock.ticks + 1,
    );
    const completedClock = { ...state.clock, ticks: state.clock.ticks + 1 };
    const result = createMachinerySystem().run(
      {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? {
                  ...candidate,
                  fuelTankL: FUEL_TANK_RESERVE_L,
                  fuelCapacityL: 200,
                }
              : candidate,
          ),
        },
        workOrders: [active],
      },
      { completedClock, seed: 'run-dry-test' },
    );
    expect(
      result.machinery.machines.find(
        (matchingMachine) => matchingMachine.machineId === machine.machineId,
      )?.fuelTankL,
    ).toBe(FUEL_TANK_RESERVE_L);
    expect(result.workOrders[0]?.status).toBe('paused_operator');
    expect(result.workOrders[0]?.pausedReason).toBe(
      'machine refuel — tank dry',
    );
  });

  test('yard deliveries arrive the next morning and respect the tank cap', () => {
    const state = buildStartingState(catalog);
    const morning = { ...state.clock, phase: 'morning' as const };
    const due: typeof state = {
      ...state,
      clock: morning,
      scheduled: [
        {
          id: 'FUEL-TRUCK-0',
          dueDay: morning.day,
          dueYearIndex: morning.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 13_500,
          productId: 'diesel',
          quantity: 100,
          unit: 'L',
          inventoryLotId: 'FUEL-LOT-0-TRUCK',
          supplierId: 'fuel-depot',
        },
      ],
    };
    const result = createMachinerySystem().run(due, {
      completedClock: morning,
      seed: 'fuel-delivery-test',
    });
    expect(
      result.inventory.find((lot) => lot.id === 'FUEL-LOT-0-TRUCK'),
    ).toMatchObject({ productId: 'diesel', quantity: 100, unit: 'L' });
    expect(result.scheduled.some((item) => item.id === 'FUEL-TRUCK-0')).toBe(
      false,
    );
    expect(
      result.notices.some((notice) => notice.code === 'FUEL_DELIVERED'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#09 gaps: combine settings and auction economics]]
describe('09 gaps: combine settings and auction economics', () => {
  test('tuned in-window settings beat the untuned default; hot settings lose more', () => {
    expect(combineLossFromSettings({}).rotorLossPct).toBe(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
    expect(
      combineLossFromSettings({
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 5,
      }).rotorLossPct,
    ).toBe(0);
    expect(
      combineLossFromSettings({ groundSpeedKph: 10 }).rotorLossPct,
    ).toBeGreaterThan(combineLossFromSettings({}).rotorLossPct);
    expect(combineLossFromSettings({}).crackedGrainPct).toBe(0);
    expect(
      combineLossFromSettings({ cylinderConcaveMm: 2, rotorSpeedRpm: 1200 })
        .crackedGrainPct,
    ).toBeGreaterThan(0);
  });

  test('the machinery Night pass does not re-price a settled harvest lot', () => {
    const state = buildStartingState(catalog);
    const completedClock = { ...state.clock, ticks: state.clock.ticks + 1 };
    const machine = state.machinery.machines[3];
    if (machine === undefined) throw new Error('missing combine');
    const lot = {
      id: 'L-WO-HARVEST-LOSS',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 500_000,
      moisturePct: 15,
      testWeight: 56,
      grade: 'US No. 2',
    };
    const withHarvest: typeof state = {
      ...state,
      inventory: [...state.inventory, lot],
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? {
                ...candidate,
                calibrationDays: {},
                combineSettings: { groundSpeedKph: 10 },
              }
            : candidate,
        ),
      },
      workOrders: [
        {
          id: 'WO-HARVEST-LOSS',
          operation: 'harvest',
          fieldId: 'F-001',
          acres: 40,
          machineId: machine.machineId,
          lastMachineId: machine.machineId,
          operatorId: 'W-owner',
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          totalDistanceKm: 10,
          remainingDistanceKm: 0,
          areaRateAcH: 4,
          startedTick: state.clock.ticks,
          lastProgressTick: completedClock.ticks,
          lastProgressHours: 1,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
        },
      ],
    };
    const result = createMachinerySystem().run(withHarvest, {
      completedClock,
      seed: 'combine-loss-test',
    });
    const resized = result.inventory.find(
      (candidate) => candidate.id === 'L-WO-HARVEST-LOSS',
    );
    // The completion pass is the single combine-loss writer; the machinery
    // Night pass must leave the settled lot quantity and value untouched.
    expect(resized?.quantity).toBe(1000);
    expect(resized?.valueCents).toBe(500_000);
    expect(
      result.notices.some((notice) => notice.code === 'COMBINE_SETTINGS_LOSS'),
    ).toBe(false);
  });

  test('auction settlement nets the 3% commission and transport maths', () => {
    const settlement = auctionSettlement(1_102_500);
    expect(settlement.commissionCents).toBe(
      Math.round(1_102_500 * AUCTION_COMMISSION_RATE),
    );
    expect(settlement.transportCents).toBe(AUCTION_TRANSPORT_CENTS);
    expect(settlement.netCents).toBe(
      1_102_500 - settlement.commissionCents - AUCTION_TRANSPORT_CENTS,
    );
  });

  test('service neglect lifts breakdown risk through the upkeep hook', () => {
    const fresh = {
      machineId: 'M-1',
      condition: 60,
      engineHours: 100,
      lastServiceEngineHours: 100,
      resaleValueCents: 1000,
    };
    expect(machineryNeglectUpliftPct(fresh)).toBe(0);
    const overdue = { ...fresh, engineHours: 250 };
    expect(machineryNeglectUpliftPct(overdue)).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(AUCTION_COMMISSION_RATE).not.toBeAny();
expectTypeOf(AUCTION_TRANSPORT_CENTS).not.toBeAny();
expectTypeOf(COMBINE_ROTOR_LOSS_BASE_PCT).not.toBeAny();
expectTypeOf(combineLossFromSettings).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(auctionSettlement).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(calibrationFuelUpliftPct).not.toBeAny();
expectTypeOf(calibrationOverdue).not.toBeAny();
expectTypeOf(checkMachineConfigure).not.toBeAny();
expectTypeOf(coldStartFailureRisk).not.toBeAny();
expectTypeOf(createMachinerySystem).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(dayOrdinal).not.toBeAny();
expectTypeOf(equipmentLeadTimeDays).not.toBeAny();
expectTypeOf(headerCoversCrop).not.toBeAny();
expectTypeOf(isPeakRepairSeason).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(machineDelivered).not.toBeAny();
expectTypeOf(machineFuelBurnL).not.toBeAny();
expectTypeOf(machineryNeglectUpliftPct).not.toBeAny();
expectTypeOf(overlapWastePct).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(planterSeedErrorPct).not.toBeAny();
expectTypeOf(readyTickAfterDays).not.toBeAny();
expectTypeOf(repairDowntimeDays).not.toBeAny();
expectTypeOf(repairQuoteCents).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(sprayerOverapplyPct).not.toBeAny();
expectTypeOf(tyreFuelUpliftPct).not.toBeAny();
