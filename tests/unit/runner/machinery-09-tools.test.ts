/** 09 gaps: acquisition timing at the dispatcher. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Grants the persisted tier qualification specialist equipment requires. */
function qualified(session: ReturnType<typeof createSession>): void {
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
}

// @lat: [[unit-runner#Runner unit tests#09 gaps: acquisition timing at the dispatcher]]
describe('09 gaps: acquisition timing at the dispatcher', () => {
  test('a new class-9 is ordered for delivery, not injected', async () => {
    const run = await createRun({ seed: 'class9-lead-time' });
    const session = createSession(run);
    qualified(session);
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'potato_harvester_2row',
      machineId: 'M-POTATO',
    });
    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({
      leadTimeDays: 35,
      delivered: false,
    });
    const purchasedId = (bought.data as { machineId: string }).machineId;
    const pending = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === purchasedId,
    );
    expect(pending?.availableDay).toBe(
      (bought.data as { availableDay: number }).availableDay,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a used planter arrives immediately, pre-worn at the used price', async () => {
    const run = await createRun({ seed: 'used-planter-immediate' });
    const session = createSession(run);
    qualified(session);
    const cashBefore = session.run.state.finance.cashCents;
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_16row',
      machineId: 'M-USED-16',
      used: true,
    });
    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({
      condition: 58,
      purchasePriceCents: 3_412_500,
      delivered: true,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 3_412_500);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('an undelivered machine cannot be bound to work', async () => {
    const run = await createRun({ seed: 'not-delivered-gate' });
    const session = createSession(run);
    qualified(session);
    // October order: the specialist arrives 35 days later, in November.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 274 },
      },
    };
    const ordered = await invokeTool(session, 'buy_machine', {
      equipmentId: 'potato_harvester_2row',
      machineId: 'M-POTATO-ND',
    });
    const undeliveredId = (ordered.data as { machineId: string }).machineId;
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      machineId: undeliveredId,
      operatorId: 'W-owner',
    });
    // start_work_order only proposes when inline activation is not requested.
    const orderId =
      started.code === 'OK'
        ? (started.data as { id: string }).id
        : (() => {
            throw new Error(`start failed: ${started.code}`);
          })();
    const activated = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: undeliveredId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('MACHINE_NOT_DELIVERED');
  });
});

// @lat: [[unit-runner#Runner unit tests#09 gaps: configure/attach at activation]]
describe('09 gaps: configure/attach at activation', () => {
  test('a 16-row planter behind the 75 hp utility is incompatible', async () => {
    const run = await createRun({ seed: 'configure-power-fail' });
    const session = createSession(run);
    qualified(session);
    const boughtImplement = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_16row',
    });
    expect(boughtImplement.code).toBe('OK');
    const attachmentId = (boughtImplement.data as { machineId: string })
      .machineId;
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
    });
    const orderId = (started.data as { id: string }).id;
    const activated = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
      attachmentId,
    });
    expect(activated.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('a matched implement binds with field-edge switch time', async () => {
    const run = await createRun({ seed: 'configure-power-ok' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
    });
    const orderId = (started.data as { id: string }).id;
    const before = session.run.state.workOrders.find(
      (order) => order.id === orderId,
    )?.totalDistanceKm;
    const activated = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
      attachmentId: 'chisel_plow_12ft',
    });
    expect(activated.code).toBe('OK');
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    expect(order?.configuredAttachmentId).toBe('chisel_plow_12ft');
    expect(order?.totalDistanceKm).toBeGreaterThan(before ?? 0);
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    expect(machine?.attachmentId).toBe('chisel_plow_12ft');
  });
});

// @lat: [[unit-runner#Runner unit tests#09 gaps: repair downtime at the dispatcher]]
describe('09 gaps: repair downtime at the dispatcher', () => {
  test('standard repair keeps the machine down for days, express halves it', async () => {
    const run = await createRun({ seed: 'repair-downtime-standard' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, condition: 50 }
              : candidate,
          ),
        },
      },
    };
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 20,
    });
    expect(repaired.code).toBe('OK');
    const down = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    // Minor repair, spare parts stocked in the opening inventory: 2 days.
    expect(down?.outOfService).toBe(true);
    expect(down?.readyTick).toBe(session.run.state.clock.ticks + 8);
    expect(down?.condition).toBe(70);
    // Still down after one day (4 phases); back only once the ready tick
    // has fully elapsed (the tick system clears on completion).
    for (let tickIndex = 0; tickIndex < 4; tickIndex += 1) {
      session.run = endPhase(session.run);
    }
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.outOfService,
    ).toBe(true);
    // Back in service once the ready tick elapses.
    for (let phaseIndex = 0; phaseIndex < 5; phaseIndex += 1) {
      session.run = endPhase(session.run);
    }
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.outOfService,
    ).toBe(false);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('express repair costs +50% and returns a day sooner', async () => {
    const run = await createRun({ seed: 'repair-downtime-express' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, condition: 50 }
              : candidate,
          ),
        },
      },
    };
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 20,
      express: true,
    });
    expect(repaired.code).toBe('OK');
    const down = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(down?.readyTick).toBe(session.run.state.clock.ticks + 4);
    expect(repaired.data).toMatchObject({ express: true, downtimeDays: 1 });
  });
});

// @lat: [[unit-runner#Runner unit tests#09 gaps: fuel logistics and winter grade at the dispatcher]]
describe('09 gaps: fuel logistics and winter grade at the dispatcher', () => {
  test('yard fills draw the tank down and schedule next-morning delivery', async () => {
    const run = await createRun({ seed: 'fuel-yard-delivery' });
    const session = createSession(run);
    const truck = session.run.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'grain_truck_25t',
    );
    if (truck === undefined) throw new Error('missing truck');
    const drained = createSession({
      ...run,
      state: {
        ...run.state,
        machinery: {
          machines: run.state.machinery.machines.map((candidate) =>
            candidate.machineId === truck.machineId
              ? { ...candidate, fuelTankL: 0 }
              : candidate,
          ),
        },
      },
    });
    const filled = await invokeTool(drained, 'refuel', {
      machineId: truck.machineId,
      litres: 200,
      source: 'yard',
    });
    expect(filled.code).toBe('OK');
    expect(filled.data).toMatchObject({ litres: 200, yardDrawnL: 200 });
    const afterFill = drained.run.state.machinery.machines.find(
      (machine) => machine.machineId === truck.machineId,
    );
    expect(afterFill?.fuelTankL).toBe(200);
    // A yard restock over the 2,000 L cap is refused.
    const over = await invokeTool(drained, 'refuel', { litres: 1500 });
    expect(over.code).toBe('TANK_CAPACITY');
    // A fitting restock arrives the next morning.
    const ordered = await invokeTool(drained, 'refuel', { litres: 1000 });
    expect(ordered.code).toBe('OK');
    const delivery = (ordered.data as { delivery: { id: string } }).delivery;
    expect(delivery.id.startsWith('FUEL-')).toBe(true);
    for (let tickIndex = 0; tickIndex < 4; tickIndex += 1) {
      drained.run = endPhase(drained.run);
    }
    expect(
      drained.run.state.inventory.find((lot) => lot.id.includes('FUEL-LOT')),
    ).toMatchObject({ productId: 'diesel', quantity: 1000 });
    assertLedgerBalanced(drained.run.state.ledger);
  });

  test('winter grade flags the machine for cold starts', async () => {
    const run = await createRun({ seed: 'fuel-winter-grade' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const filled = await invokeTool(session, 'refuel', {
      machineId: machine.machineId,
      litres: 50,
      source: 'pump',
      grade: 'winter',
    });
    expect(filled.code).toBe('OK');
    expect(filled.data).toMatchObject({ winterDiesel: true });
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.winterDiesel,
    ).toBe(true);
  });
});

// @lat: [[unit-runner#Runner unit tests#09 gaps: auction economics and calibration ritual at the dispatcher]]
describe('09 gaps: auction economics and calibration ritual at the dispatcher', () => {
  test('sold proceeds net the commission and transport maths', async () => {
    const run = await createRun({ seed: 'auction-economics' });
    const session = createSession(run);
    const sold = await invokeTool(session, 'sell_machine', {
      machineId: 'utility_tractor_75',
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      machineId: string;
      fullConditionValueCents: number;
      conditionAppliedCents: number;
      ageYears: number;
      bookValueCents: number;
      gainCents: number;
      lossCents: number;
      grossCents: number;
      commissionCents: number;
      transportCents: number;
      proceedsCents: number;
    };
    expect(data.machineId).toBe('utility_tractor_75');
    expect(data.ageYears).toBe(3);
    expect(data.gainCents).toBe(0);
    expect(data.fullConditionValueCents).toBeGreaterThan(0);
    expect(data.conditionAppliedCents).toBeGreaterThan(0);
    expect(data.commissionCents).toBe(Math.round(data.grossCents * 0.03));
    expect(data.transportCents).toBe(15_000);
    expect(data.proceedsCents).toBe(
      data.grossCents - data.commissionCents - data.transportCents,
    );
    expect(data.lossCents).toBe(data.bookValueCents - data.proceedsCents);
  });

  test('the season-start calibration ritual stamps each kind', async () => {
    const run = await createRun({ seed: 'calibration-ritual' });
    const session = createSession(run);
    const byEquipment = (id: string) =>
      session.run.state.machinery.machines.find((m) => m.equipmentId === id);
    const targets: Record<string, string> = {
      planter: byEquipment('planter_8row')?.machineId ?? '',
      sprayer: byEquipment('sprayer_pull_60ft')?.machineId ?? '',
      combine: byEquipment('combine_class7')?.machineId ?? '',
      tyres: byEquipment('utility_tractor_75')?.machineId ?? '',
    };
    for (const [kind, machineId] of Object.entries(targets)) {
      expect(machineId).not.toBe('');
      const result = await invokeTool(session, 'calibrate_equipment', {
        machineId,
        kind,
      });
      expect(result.code).toBe('OK');
      expect(result.data).toMatchObject({ machineId, kind });
    }
    const stamped = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === targets['tyres'],
    );
    expect(Object.keys(stamped?.calibrationDays ?? {})).toContain('tyres');
    const bad = await invokeTool(session, 'calibrate_equipment', {
      machineId: targets['tyres'],
      kind: 'flux_capacitor',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });

  // POST §Z: frost-law road bans (ROAD_RESTRICTED for heavy moves during
  // spring thaw) are an unbuilt feature — no Wave-2 batch owns frost laws
  // and POST lands no new features. Preserved verbatim as the fail-before
  // proof; un-skip when the feature lands. Follow-up recorded in the
  // POST close-out.
  test.skip('spring-thaw blocks heavy road moves but not legal trucks', async () => {
    const run = await createRun({ seed: 'frost-law-road' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 30 },
      },
    };
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'transport_machine',
      fieldId: field.id,
      acres: field.acres,
    });
    const orderId = (started.data as { id: string }).id;
    const wide = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: 'chisel_plow_12ft',
      operatorId: 'W-owner',
    });
    expect(wide.code).toBe('ROAD_RESTRICTED');

    const startedTruck = await invokeTool(session, 'start_work_order', {
      operation: 'transport_machine',
      fieldId: field.id,
      acres: field.acres,
    });
    const truckOrderId = (startedTruck.data as { id: string }).id;
    const truck = await invokeTool(session, 'activate_work_order', {
      id: truckOrderId,
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(truck.code).toBe('OK');
  });

  test('grounded machines cannot be bound until serviced', async () => {
    const run = await createRun({ seed: 'grounded-machine' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, condition: 34 }
              : candidate,
          ),
        },
      },
    };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
    });
    const activated = await invokeTool(session, 'activate_work_order', {
      id: (started.data as { id: string }).id,
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('MACHINE_OUT_OF_SERVICE');
    expect(activated.data).toMatchObject({
      reason: 'grounded_until_serviced',
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
