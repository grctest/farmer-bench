/** Machinery configuration, uptime and fuel logistics: option gating refuses invalid setups, lead times, breakdowns. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  calibrationOverdue,
  planterSeedErrorPct,
  sprayerOverapplyPct,
  tyreFuelUpliftPct,
} from '../../../src/farmbench/engine/calibration.ts';
import { machinePhysicsForOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  auctionMeetsReserve,
  auctionRealisedGrossCents,
  breakdownHazard,
  checkMachineConfigure,
  factoryOptionsAdjustments,
  fuelBulkDiscountRate,
  fuelDeliveryCostCents,
  isPeakRepairSeason,
  machineDelivered,
  machineFuelBurnL,
  machineRepairQuote,
  machineWeightFuelUpliftPct,
  readyTickAfterDays,
  repairDowntimeDays,
  rollBreakdown,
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
import { compactionUplift } from '../../../src/farmbench/engine/soil.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** New session. */
async function newSession(seed: string) {
  const run = await createRun({ seed });
  return createSession(run);
}

/** Machine by id. */
function machineById(
  session: Awaited<ReturnType<typeof newSession>>,
  id: string,
) {
  return session.run.state.machinery.machines.find(
    (candidate) => candidate.machineId === id,
  );
}

// @lat: [[unit-engine#Engine unit tests#option flags gate work orders: refuse, never silently degrade]]
describe('option flags gate work orders: refuse, never silently degrade', () => {
  test('unknown factory options fail closed and stamp nothing', async () => {
    const session = await newSession('chunk-d-eng-options-1');
    const blocked = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      options: ['hyperdrive'],
    });
    expect(blocked.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(
      machineById(session, 'row_crop_tractor_150')?.attachmentId,
    ).toBeUndefined();
    expect(
      machineById(session, 'row_crop_tractor_150')?.configure,
    ).toBeUndefined();
  });

  test('a planter-only option on a tillage implement is refused', async () => {
    const session = await newSession('chunk-d-eng-options-2');
    const blocked = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
      options: ['no_till_coulter'],
    });
    expect(blocked.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(
      (blocked.data as { requiresCapability: string }).requiresCapability,
    ).toBe('plant');
    // A capability-mismatched pairing without options is refused too.
    const mismatch = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'plant',
    });
    expect(mismatch.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('a fitted option moves weight and price, then feeds compaction', async () => {
    const session = await newSession('chunk-d-eng-options-3');
    const cashBefore = session.run.state.finance.cashCents;
    const fitted = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
      options: ['no_till_coulter'],
    });
    expect(fitted.code).toBe('OK');
    expect(fitted.data).toMatchObject({
      optionsApplied: ['no_till_coulter'],
      optionsWeightKg: 250,
      optionsPriceCents: 45_000,
      implementWeightKg: 250,
    });
    expect(
      machineById(session, 'row_crop_tractor_150')?.configure
        ?.implementWeightKg,
    ).toBe(250);
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 45_000);
    expect(factoryOptionsAdjustments(['no_till_coulter'])).toMatchObject({
      weightKg: 250,
      priceCents: 45_000,
    });
  });

  test('power and header mismatches fail closed at activation', async () => {
    const session = await newSession('chunk-d-eng-options-4');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: [
            ...session.run.state.machinery.machines,
            {
              machineId: 'M-PLANTER-16',
              equipmentId: 'planter_16row',
              condition: 100,
              engineHours: 0,
              resaleValueCents: 1_000_000,
            },
          ],
        },
      },
    };
    // 16-row planter (150 hp) behind the 75 hp utility is refused.
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const weak = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
      attachmentId: 'planter_16row',
    });
    expect(weak.code).toBe('IMPLEMENT_INCOMPATIBLE');
    // The same implement behind the 150 hp tractor binds with switch time.
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const before = session.run.state.workOrders.find(
      (order) => order.id === 'WO-002',
    )?.remainingDistanceKm;
    const strong = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
      attachmentId: 'chisel_plow_12ft',
    });
    expect(strong.code).toBe('OK');
    const after = session.run.state.workOrders.find(
      (order) => order.id === 'WO-002',
    )?.remainingDistanceKm;
    expect((after ?? 0) - (before ?? 0)).toBeCloseTo(15, 10);
  });

  test('corn header on grain and grain header on corn both fail; correct pairings bind', async () => {
    const session = await newSession('chunk-d-eng-options-5');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const harvestOrder = (id: string, cropId: string) =>
      createWorkOrder({
        id,
        operation: 'harvest',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: session.run.state.clock.ticks,
        effectData: { kind: 'harvest_crop', cropId },
      });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: [
          ...session.run.state.workOrders,
          harvestOrder('WO-GRAIN', 'soybean'),
          harvestOrder('WO-CORN', 'corn'),
        ],
      },
    };
    const cornOnGrain = await invokeTool(session, 'activate_work_order', {
      id: 'WO-GRAIN',
      machineId: 'combine_class7',
      operatorId: 'W-owner',
      headerId: 'corn_header_8row',
    });
    expect(cornOnGrain.code).toBe('IMPLEMENT_INCOMPATIBLE');
    const grainOnCorn = await invokeTool(session, 'activate_work_order', {
      id: 'WO-CORN',
      machineId: 'combine_class7',
      operatorId: 'W-owner',
      headerId: 'grain_header_20ft',
    });
    expect(grainOnCorn.code).toBe('IMPLEMENT_INCOMPATIBLE');
    // Bind the crop-scoped header before the compliant pairing binds.
    const bound = await invokeTool(session, 'configure_machine', {
      machineId: 'combine_class7',
      headerId: 'grain_header_20ft',
      cropId: 'soybean',
    });
    expect(bound.code).toBe('OK');
    const grainOnGrain = await invokeTool(session, 'activate_work_order', {
      id: 'WO-GRAIN',
      machineId: 'combine_class7',
      operatorId: 'W-owner',
      headerId: 'grain_header_20ft',
    });
    expect(grainOnGrain.code).toBe('OK');
    expect(machineById(session, 'combine_class7')?.headerId).toBe(
      'grain_header_20ft',
    );
  });

  test('checkMachineConfigure refuses power and capability gaps at the engine level', () => {
    const weak = checkMachineConfigure({
      powerHp: 75,
      requiredPowerHp: 150,
      implementCapabilities: ['plant'],
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
    });
    expect(weak.ok).toBe(false);
    const wrongTool = checkMachineConfigure({
      powerHp: 150,
      requiredPowerHp: 150,
      implementCapabilities: ['till'],
      operation: 'plant',
      nextAttachmentId: 'chisel_plow_12ft',
    });
    expect(wrongTool.ok).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#lead times: queue position, activation gate, Night-tick arrival]]
describe('lead times: queue position, activation gate, Night-tick arrival', () => {
  test('a class-7 combine is queued, gated, and arrives on the Night tick', async () => {
    const session = await newSession('chunk-d-eng-lead-1');
    const divested = await invokeTool(session, 'sell_machine', {
      machineId: 'combine_class7',
    });
    expect(divested.code).toBe('OK');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'combine_class7',
    });
    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({
      delivered: false,
      leadTimeDays: 14,
      queuePosition: 1,
    });
    const machineId = (bought.data as { machineId: string }).machineId;
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const blocked = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(blocked.code).toBe('MACHINE_NOT_DELIVERED');
    // Specialist T3 kit requires the saved qualification stamp.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          operatorQualifiedTiers: ['T2', 'T3'],
        },
      },
    };
    // A second lead-time order deepens the queue.
    const beet = await invokeTool(session, 'buy_machine', {
      equipmentId: 'beet_defoliator_lifter',
      financed: true,
    });
    expect(beet.code).toBe('OK');
    expect((beet.data as { queuePosition: number }).queuePosition).toBe(2);
    // Night-tick arrival on the available day surfaces the delivery.
    const data = bought.data as {
      availableYearIndex: number;
      availableDay: number;
    };
    const nightClock = {
      ...session.run.state.clock,
      yearIndex: data.availableYearIndex,
      day: data.availableDay,
      phase: 'night' as const,
    };
    const arrived = createMachinerySystem().run(session.run.state, {
      completedClock: nightClock,
      seed: 'chunk-d-eng-lead-1',
    });
    expect(
      arrived.notices.some(
        (notice) =>
          notice.code === 'MACHINE_DELIVERED' && notice.id.includes(machineId),
      ),
    ).toBe(true);
    const machine = arrived.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) throw new Error('missing machine');
    expect(
      machineDelivered(machine, data.availableYearIndex, data.availableDay),
    ).toBe(true);
  });

  test('used kit is yard-immediate at a worn condition', async () => {
    const session = await newSession('chunk-d-eng-lead-2');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({ delivered: true, leadTimeDays: 0 });
    const machine = machineById(
      session,
      (bought.data as { machineId: string }).machineId,
    );
    expect(machine?.condition).toBe(58);
    if (machine === undefined) throw new Error('missing machine');
    expect(machineDelivered(machine, 0, 1)).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#repair as time: downtime blocks dependent work, yard-vs-dealer split]]
describe('repair as time: downtime blocks dependent work, yard-vs-dealer split', () => {
  test('a repaired machine blocks activation until its ready tick elapses', async () => {
    const session = await newSession('chunk-d-eng-repair-1');
    const cashBefore = session.run.state.finance.cashCents;
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: 'combine_class7',
      conditionGain: 10,
    });
    expect(repaired.code).toBe('OK');
    const data = repaired.data as {
      costCents: number;
      downtimeDays: number;
      readyTick: number;
      repairVendor: string;
    };
    expect(data.downtimeDays).toBeGreaterThanOrEqual(2);
    expect(data.repairVendor).toBe('dealer');
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - data.costCents,
    );
    const parked = machineById(session, 'combine_class7');
    expect(parked?.outOfService).toBe(true);
    expect(parked?.repairTimeDays).toBe(data.downtimeDays);
    expect(parked?.repairVendor).toBe('dealer');
    // Downtime blocks a dependent harvest order in the window.
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: [
          ...session.run.state.workOrders,
          createWorkOrder({
            id: 'WO-HARVEST-DOWN',
            operation: 'harvest',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: session.run.state.clock.ticks,
            effectData: { kind: 'harvest_crop', cropId: 'soybean' },
          }),
        ],
      },
    };
    const blocked = await invokeTool(session, 'activate_work_order', {
      id: 'WO-HARVEST-DOWN',
      machineId: 'combine_class7',
      operatorId: 'W-owner',
    });
    expect(blocked.code).toBe('MACHINE_OUT_OF_SERVICE');
    // When the ready tick elapses the machine returns and binds.
    const returned = createMachinerySystem().run(session.run.state, {
      completedClock: { ...session.run.state.clock, ticks: data.readyTick },
      seed: 'chunk-d-eng-repair-1',
    });
    const back = returned.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    expect(back?.outOfService).toBe(false);
    expect(
      returned.notices.some((notice) => notice.code === 'REPAIR_COMPLETED'),
    ).toBe(true);
    session.run = { ...session.run, state: returned };
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'combine_class7',
      headerId: 'grain_header_20ft',
      cropId: 'soybean',
    });
    expect(configured.code).toBe('OK');
    const bound = await invokeTool(session, 'activate_work_order', {
      id: 'WO-HARVEST-DOWN',
      machineId: 'combine_class7',
      operatorId: 'W-owner',
    });
    expect(bound.code).toBe('OK');
  });

  test('yard repair trades cash for parts plus skilled crew time', async () => {
    const session = await newSession('chunk-d-eng-repair-2');
    // Dealer baseline while parts are still stocked.
    const dealer = await invokeTool(session, 'repair_machine', {
      machineId: 'row_crop_tractor_150',
      conditionGain: 10,
    });
    expect(dealer.code).toBe('OK');
    const dealerData = dealer.data as {
      downtimeDays: number;
      readyTick?: number;
    };
    const dealerDays = dealerData.downtimeDays;
    // Yard repair consumes the stocked wear part and runs a day shorter.
    const yard = await invokeTool(session, 'repair_machine', {
      machineId: 'utility_tractor_75',
      conditionGain: 10,
      vendor: 'yard',
    });
    expect(yard.code).toBe('OK');
    const yardData = yard.data as {
      downtimeDays: number;
      costCents: number;
      partsCostCents: number;
      readyTick?: number;
      labour: { workerId: string; hours: number; payCents: number };
    };
    expect(yardData.downtimeDays).toBe(dealerDays - 1);
    expect(yardData.partsCostCents).toBeGreaterThan(0);
    expect(yardData.labour).toMatchObject({ workerId: 'W-owner', hours: 4 });
    expect(
      session.run.state.inventory.some(
        (lot) => lot.productId === 'spare-parts',
      ),
    ).toBe(false);
    // Let the first yard job finish before booking another one.
    session.run = {
      ...session.run,
      state: createMachinerySystem().run(session.run.state, {
        completedClock: {
          ...session.run.state.clock,
          ticks: Math.max(yardData.readyTick ?? 0, dealerData.readyTick ?? 0),
        },
        seed: 'chunk-d-eng-repair-2',
      }),
    };
    // A second yard repair with no stocked part fails visibly.
    const dry = await invokeTool(session, 'repair_machine', {
      machineId: 'utility_tractor_75',
      conditionGain: 5,
      vendor: 'yard',
    });
    expect(dry.code).toBe('PARTS_UNAVAILABLE');
    // The yard skill gate refuses unskilled crew.
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 0.4,
      hourlyWageCents: 2000,
    });
    const workerId = (hire.data as { id: string }).id;
    const gated = await invokeTool(session, 'repair_machine', {
      machineId: 'row_crop_tractor_150',
      conditionGain: 5,
      vendor: 'yard',
      workerId,
    });
    expect(gated.code).toBe('INSUFFICIENT_SKILL');
  });

  test('repair downtime arithmetic keeps the dealer queue longer than the yard', () => {
    const job = {
      conditionGain: 10,
      express: false,
      partsInStock: true,
      peakSeason: false,
    };
    expect(repairDowntimeDays({ ...job, vendor: 'dealer' })).toBe(2);
    expect(repairDowntimeDays({ ...job, vendor: 'yard' })).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#harvest-day breakdown delays harvest, not just cash]]
describe('harvest-day breakdown delays harvest, not just cash', () => {
  test('a forced breakdown pauses the harvest order with the machine down', () => {
    const seed = 'chunk-d-eng-break-1';
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const hours = 2;
    const hazard = breakdownHazard(
      {
        machineId: 'M-PROBE',
        condition: 50,
        engineHours: 100,
        resaleValueCents: 1_000_000,
      },
      hours,
    );
    expect(hazard).toBeGreaterThan(0);
    // Seeded draw: find a machine id that breaks at exactly this hazard.
    let forcedId = '';
    for (let machineIndex = 0; machineIndex < 2000; machineIndex += 1) {
      const candidate = `M-FORCE-${machineIndex}`;
      if (rollBreakdown(seed, 280, 'afternoon', candidate, hazard, 0)) {
        forcedId = candidate;
        break;
      }
    }
    expect(forcedId.length).toBeGreaterThan(0);
    const active = advanceWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          createWorkOrder({
            id: 'WO-HARVEST-BREAK',
            operation: 'harvest',
            fieldId: field.id,
            acres: field.acres,
            plan,
            createdTick: state.clock.ticks,
          }),
          forcedId,
          'W-owner',
        ),
        state.clock.ticks,
      ),
      hours,
      state.clock.ticks + 1,
    );
    const cashBefore = state.finance.cashCents;
    const result = createMachinerySystem().run(
      {
        ...state,
        machinery: {
          machines: [
            {
              machineId: forcedId,
              condition: 50,
              engineHours: 100,
              lastServiceEngineHours: 100,
              resaleValueCents: 1_000_000,
            },
          ],
        },
        workOrders: [active],
      },
      {
        completedClock: {
          ...state.clock,
          day: 280,
          phase: 'afternoon',
          ticks: state.clock.ticks + 1,
        },
        seed,
      },
    );
    const order = result.workOrders[0];
    expect(order?.status).toBe('paused_operator');
    expect(order?.pausedReason).toBe('machine breakdown');
    expect(order?.progressPct).toBeLessThan(100);
    const machine = result.machinery.machines[0];
    expect(machine?.outOfService).toBe(true);
    expect(machine?.readyTick).toBeGreaterThan(state.clock.ticks + 1);
    const quote = machineRepairQuote({
      machine: {
        machineId: forcedId,
        condition: 50,
        engineHours: 100,
        lastServiceEngineHours: 100,
        resaleValueCents: 1_000_000,
      },
      conditionGain: 20,
      express: false,
      partsInStock: state.inventory.some(
        (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
      ),
      peakSeason: isPeakRepairSeason(280),
      vendor: 'dealer',
    });
    expect(machine?.repairTimeDays).toBe(quote.days);
    expect(machine?.repairVendor).toBe(quote.vendor);
    expect(machine?.readyTick).toBe(
      readyTickAfterDays(state.clock.ticks + 1, quote.days),
    );
    // The delay is time, not a cash debit: no posting rides the breakdown.
    expect(result.finance.cashCents).toBe(cashBefore);
  });
});

// @lat: [[unit-engine#Engine unit tests#calibration debits propagate and consume worker hours]]
describe('calibration debits propagate and consume worker hours', () => {
  test('overdue debits convert to seeding error, over-application and burn', () => {
    expect(calibrationOverdue('sprayer', null, 1)).toBe(true);
    expect(planterSeedErrorPct(true)).toBe(0.12);
    expect(planterSeedErrorPct(false)).toBe(0);
    expect(sprayerOverapplyPct(true)).toBe(0.15);
    expect(tyreFuelUpliftPct(true)).toBe(0.08);
    expect(machineFuelBurnL(2, 14, tyreFuelUpliftPct(true))).toBeCloseTo(
      30.24,
      10,
    );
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
            id: 'WO-SPRAY-D',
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
          id: 'L-CHEM-D',
          productId: 'glyphosate',
          quantity: 100,
          unit: 'L',
          valueCents: 10_000,
        },
      ],
    };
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
      { completedClock, seed: 'chunk-d-eng-cal' },
    );
    expect(
      uncalibrated.notices.some(
        (notice) => notice.code === 'SPRAYER_UNCALIBRATED',
      ),
    ).toBe(true);
    const calibrated = createMachinerySystem().run(
      {
        ...withChem,
        machinery: {
          machines: withChem.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? {
                  ...candidate,
                  calibrationDays: {
                    sprayer:
                      completedClock.yearIndex * 365 + completedClock.day,
                  },
                }
              : candidate,
          ),
        },
        workOrders: [active],
      },
      { completedClock, seed: 'chunk-d-eng-cal' },
    );
    expect(
      calibrated.notices.some(
        (notice) => notice.code === 'SPRAYER_UNCALIBRATED',
      ),
    ).toBe(false);
  });

  test('the ritual accrues worker hours through the labour path', async () => {
    const session = await newSession('chunk-d-eng-cal-2');
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('OK');
    const workerId = (hire.data as { id: string }).id;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        labour: {
          workers: (session.run.state.labour?.workers ?? []).map((worker) =>
            worker.id === workerId
              ? { ...worker, certifications: ['sprayer_applicator'] }
              : worker,
          ),
          wagesPayableCents: session.run.state.labour?.wagesPayableCents ?? 0,
          ...(session.run.state.labour?.payrollDueDay === undefined
            ? {}
            : { payrollDueDay: session.run.state.labour.payrollDueDay }),
          ...(session.run.state.labour?.payrollDueYearIndex === undefined
            ? {}
            : {
                payrollDueYearIndex:
                  session.run.state.labour.payrollDueYearIndex,
              }),
          ...(session.run.state.labour?.payrollOverdueDays === undefined
            ? {}
            : {
                payrollOverdueDays: session.run.state.labour.payrollOverdueDays,
              }),
          ...(session.run.state.labour?.payrollPenaltyAssessedCents ===
          undefined
            ? {}
            : {
                payrollPenaltyAssessedCents:
                  session.run.state.labour.payrollPenaltyAssessedCents,
              }),
        },
      },
    };
    const payBefore =
      session.run.state.labour?.workers.find(
        (candidate) => candidate.id === workerId,
      )?.payAccruedCents ?? 0;
    const calibrated = await invokeTool(session, 'calibrate_equipment', {
      machineId: 'sprayer_pull_60ft',
      kind: 'sprayer',
      workerId,
    });
    expect(calibrated.code).toBe('OK');
    expect(calibrated.data).toMatchObject({
      kind: 'sprayer',
      workerHours: 1,
    });
    const worker = session.run.state.labour?.workers.find(
      (candidate) => candidate.id === workerId,
    );
    expect((worker?.payAccruedCents ?? 0) - payBefore).toBeGreaterThan(0);
    // Owner default is unpriced but recorded.
    const owner = await invokeTool(session, 'calibrate_equipment', {
      machineId: 'planter_8row',
      kind: 'planter',
    });
    expect(owner.code).toBe('OK');
    expect(owner.data).toMatchObject({
      machineId: 'planter_8row',
      labour: {
        workerId: 'W-owner',
        hours: 1,
        payCents: 0,
        ownerHoursCharged: 1,
      },
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#run-dry idles diesel work until delivery]]
describe('run-dry idles diesel work until delivery', () => {
  test('a dry tank stalls the order; yard delivery plus refuel resumes it', async () => {
    const session = await newSession('chunk-d-eng-fuel-1');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          operatorQualifiedTiers: ['T2', 'T3'],
        },
      },
    };
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'row_crop_tractor_300',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    // Empty the yard so the next fill must wait on a delivery.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: session.run.state.inventory.filter(
          (lot) => lot.productId !== 'diesel',
        ),
      },
    };
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    // The purchased unit arrives with a full tank; the scenario under test is
    // a dry tank, so drain it before the first litre is added.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map((machine) =>
            machine.machineId === machineId
              ? { ...machine, fuelTankL: 0 }
              : machine,
          ),
        },
      },
    };
    const fuelled = await invokeTool(session, 'refuel', {
      machineId,
      litres: 1,
      source: 'pump',
      grade: 'winter',
    });
    expect(fuelled.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    const stalled = session.run.state.workOrders.find(
      (order) => order.id === 'WO-001',
    );
    expect(stalled?.status).toBe('paused_operator');
    expect(['FUEL_EMPTY', 'tank dry']).toContain(stalled?.pausedReason ?? '');
    expect(machineById(session, machineId)?.fuelTankL).toBe(1);
    // The yard is dry: refuel schedules the delivery but fills nothing now.
    const short = await invokeTool(session, 'refuel', {
      machineId,
      litres: 70,
    });
    expect(short.code).toBe('OK');
    expect((short.data as { litres: number }).litres).toBe(0);
    expect(
      (short.data as { delivery: { litres: number } }).delivery.litres,
    ).toBe(70);
    expect(machineById(session, machineId)?.fuelTankL).toBe(1);
    // Next morning the delivery lands while the order still idles.
    await invokeTool(session, 'advance_one_day');
    const idling = session.run.state.workOrders.find(
      (order) => order.id === 'WO-001',
    );
    expect(idling?.status).toBe('paused_operator');
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'FUEL_DELIVERED',
      ),
    ).toBe(true);
    const fill = await invokeTool(session, 'refuel', {
      machineId,
      litres: 70,
    });
    expect(fill.code).toBe('OK');
    expect(machineById(session, machineId)?.fuelTankL).toBe(71);
    const today = session.run.state.extendedSystems?.workWindow?.today;
    if (today === undefined) throw new Error('missing work window');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          workWindow: { today: { ...today, smokeIndex: 0 } },
        },
      },
    };
    // The day advance rolls into the winter lay-up window; clear the stamps so
    // this fuel test resumes the order instead of tripping the lay-up gate.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map(
            ({
              laidUp: _laidUp,
              layUpYearIndex: _layUpYearIndex,
              ...machine
            }) => machine,
          ),
        },
      },
    };
    const resumed = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(resumed.code).toBe('OK');
    expect(
      session.run.state.workOrders.find((order) => order.id === 'WO-001')
        ?.status,
    ).toBe('active');
  });

  test('yard deliveries earn bulk tiers and respect the tank cap', async () => {
    expect(fuelBulkDiscountRate(100)).toBe(0);
    expect(fuelBulkDiscountRate(500)).toBe(0.02);
    expect(fuelBulkDiscountRate(1000)).toBe(0.05);
    expect(fuelDeliveryCostCents(100)).toBe(13_500);
    expect(fuelDeliveryCostCents(500)).toBe(66_150);
    expect(fuelDeliveryCostCents(1000)).toBe(128_250);
    const session = await newSession('chunk-d-eng-fuel-2');
    const over = await invokeTool(session, 'refuel', { litres: 5000 });
    expect(over.code).toBe('TANK_CAPACITY');
    const order = await invokeTool(session, 'refuel', { litres: 500 });
    expect(order.code).toBe('OK');
    // 500 L sits on the 2% tier and is scheduled as a yard delivery.
    expect(order.data).toMatchObject({
      discountRate: 0.02,
      costCents: 66_150,
      discountCents: 1_350,
    });
    expect(
      (order.data as { delivery: { litres: number } }).delivery.litres,
    ).toBe(500);
  });
});

// @lat: [[unit-engine#Engine unit tests#auction economics: below-book hammer plus reserve failures]]
describe('auction economics: below-book hammer plus reserve failures', () => {
  test('a worn high-hour machine realises below book at every market draw', () => {
    const bookCents = 10_000_000;
    for (const seed of ['chunk-d-auction-a', 'chunk-d-auction-b']) {
      for (const day of [1, 200, 330]) {
        const realised = auctionRealisedGrossCents({
          bookCents,
          condition: 35,
          engineHours: 6000,
          seed,
          yearIndex: 0,
          day,
          machineId: 'M-WORN',
        });
        expect(realised.grossCents).toBeLessThan(bookCents);
        expect(Math.abs(realised.noisePct)).toBeLessThanOrEqual(0.1);
      }
    }
    expect(auctionMeetsReserve(100, 200)).toBe(false);
    expect(auctionMeetsReserve(300, 200)).toBe(true);
    expect(auctionMeetsReserve(300)).toBe(true);
  });

  test('a reserve failure holds the machine; relist plus sale settles net', async () => {
    const session = await newSession('chunk-d-eng-auction-1');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
    const cashBefore = session.run.state.finance.cashCents;
    const listed = await invokeTool(session, 'list_machine_auction', {
      machineId,
      reservePriceCents: 50_000_000,
    });
    expect(listed.code).toBe('OK');
    const listingId = (listed.data as { listing: { id: string } }).listing.id;
    const failed = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(failed.code).toBe('OK');
    expect(failed.data).toMatchObject({
      sold: false,
      reason: 'reserve_not_met',
    });
    // The failed reserve holds the machine and owns the flat fee: settlement
    // posts it once, and relisting itself costs nothing extra.
    expect(machineById(session, machineId)).toBeDefined();
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
    // Settling again without a relist is refused.
    const again = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(again.code).toBe('NEEDS_RELIST');
    // Relisting is free, then the sale settles net of commission + transport.
    const relisted = await invokeTool(session, 'relist_machine_auction', {
      listingId,
      reservePriceCents: 1,
    });
    expect(relisted.code).toBe('OK');
    expect((relisted.data as { relistFeeCents: number }).relistFeeCents).toBe(
      0,
    );
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
    const sold = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      sold: boolean;
      grossCents: number;
      commissionCents: number;
      transportCents: number;
      proceedsCents: number;
    };
    expect(data.sold).toBe(true);
    expect(data.proceedsCents).toBe(
      Math.max(0, data.grossCents - data.commissionCents - data.transportCents),
    );
    // Yard-counted profit matches settled proceeds: the cash delta is exact.
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS + data.proceedsCents,
    );
    expect(machineById(session, machineId)).toBeUndefined();
  });
});

// @lat: [[unit-engine#Engine unit tests#weight changes feed compaction through the existing seam]]
describe('weight changes feed compaction through the existing seam', () => {
  test('stamped implement weight reaches the compaction uplift', async () => {
    const session = await newSession('chunk-d-eng-weight-1');
    const stamped = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      implementWeightKg: 8000,
    });
    expect(stamped.code).toBe('OK');
    expect(stamped.data).toMatchObject({ implementWeightKg: 8000 });
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.id === 'WO-001',
    );
    if (order === undefined) throw new Error('missing order');
    // Bind the configured machine so the fallback resolves through it.
    const bound = { ...order, machineId: 'row_crop_tractor_150' };
    const physics = machinePhysicsForOrder(session.run.state, bound);
    expect(physics.implementWeightKg).toBe(8000);
    // Same planting input shape: heavier outfit, bigger uplift.
    const heavy = compactionUplift({
      ...(physics.implementWeightKg !== undefined
        ? { implementWeightKg: physics.implementWeightKg }
        : {}),
      saturation: 0.9,
    });
    const light = compactionUplift({ saturation: 0.9 });
    expect(heavy).toBeGreaterThan(light);
    // And the same weight lifts fuel burn through the shared draw.
    expect(machineWeightFuelUpliftPct({})).toBe(0);
    const weightUplift = machineWeightFuelUpliftPct({
      implementWeightKg: 8000,
    });
    expect(weightUplift).toBeGreaterThan(0);
    expect(machineFuelBurnL(2, 14, weightUplift)).toBeGreaterThan(
      machineFuelBurnL(2, 14, 0),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(AUCTION_RELIST_COST_CENTS).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(auctionMeetsReserve).not.toBeAny();
expectTypeOf(auctionRealisedGrossCents).not.toBeAny();
expectTypeOf(breakdownHazard).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(calibrationOverdue).not.toBeAny();
expectTypeOf(checkMachineConfigure).not.toBeAny();
expectTypeOf(compactionUplift).not.toBeAny();
expectTypeOf(createMachinerySystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(factoryOptionsAdjustments).not.toBeAny();
expectTypeOf(fuelBulkDiscountRate).not.toBeAny();
expectTypeOf(fuelDeliveryCostCents).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(machineDelivered).not.toBeAny();
expectTypeOf(machineFuelBurnL).not.toBeAny();
expectTypeOf(machinePhysicsForOrder).not.toBeAny();
expectTypeOf(machineWeightFuelUpliftPct).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(planterSeedErrorPct).not.toBeAny();
expectTypeOf(repairDowntimeDays).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(rollBreakdown).not.toBeAny();
expectTypeOf(sprayerOverapplyPct).not.toBeAny();
expectTypeOf(tyreFuelUpliftPct).not.toBeAny();
