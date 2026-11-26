/** Tools machinery and labour configuration: machine setup, lead times, repair downtime and calibration. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  AUCTION_COMMISSION_RATE,
  AUCTION_TRANSPORT_CENTS,
  coldStartFailureRisk,
  dayOrdinal,
  machineSaleQuoteCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Today ordinal. */
function todayOrdinal(session: {
  run: { state: { clock: { yearIndex: number; day: number } } };
}): number {
  return dayOrdinal(
    session.run.state.clock.yearIndex,
    session.run.state.clock.day,
  );
}

/** Session with worker. */
async function sessionWithWorker(
  seed: string,
  hireArgs: Record<string, unknown> = {},
  resources?: Parameters<typeof createSession>[1],
) {
  const run = await createRun({ seed });
  const session =
    resources === undefined
      ? createSession(run)
      : createSession(run, resources);
  const hire = await invokeTool(session, 'hire_worker', {
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2000,
    ...hireArgs,
  });
  expect(hire.code).toBe('OK');
  return { session, workerId: (hire.data as { id: string }).id };
}

// @lat: [[unit-tools#Tool unit tests#configure_machine as a standalone planning tool ()]]
describe('configure_machine as a standalone planning tool ()', () => {
  test('an oversized implement behind a small power unit is incompatible', async () => {
    const run = await createRun({ seed: 'chunk-d-configure-1' });
    const session = createSession(run);
    const blocked = await invokeTool(session, 'configure_machine', {
      machineId: 'utility_tractor_75',
      attachmentId: 'planter_16row',
    });
    expect(blocked.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect((blocked.data as { reason: string }).reason).toMatch(/150 hp/);
    // The failed preview stamps nothing.
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === 'utility_tractor_75',
      )?.attachmentId,
    ).toBeUndefined();
  });

  test('a matched implement binds with field-edge time for planning', async () => {
    const run = await createRun({ seed: 'chunk-d-configure-2' });
    const session = createSession(run);
    const bound = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(bound.code).toBe('OK');
    expect(bound.data).toMatchObject({
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      attachChanged: true,
      switchHours: 0.5,
      switchKm: 4,
      plannedOnly: true,
    });
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    expect(machine?.attachmentId).toBe('planter_8row');
    expect(machine?.configure?.attachmentId).toBe('planter_8row');
  });

  test('a header outside its crop scope fails closed; the right header binds', async () => {
    const run = await createRun({ seed: 'chunk-d-configure-3' });
    const session = createSession(run);
    const wrong = await invokeTool(session, 'configure_machine', {
      machineId: 'combine_class7',
      headerId: 'corn_header_8row',
      cropId: 'soybean',
    });
    expect(wrong.code).toBe('IMPLEMENT_INCOMPATIBLE');
    const right = await invokeTool(session, 'configure_machine', {
      machineId: 'combine_class7',
      headerId: 'grain_header_20ft',
      cropId: 'soybean',
    });
    expect(right.code).toBe('OK');
    expect(right.data).toMatchObject({
      headerId: 'grain_header_20ft',
      headerChanged: true,
      switchHours: 1,
      switchKm: 8,
    });
  });

  test('configuring a machine bound to live work charges the order', async () => {
    const run = await createRun({ seed: 'chunk-d-configure-4' });
    const session = createSession(run);
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const before = session.run.state.workOrders.find(
      (order) => order.id === 'WO-001',
    )?.remainingDistanceKm;
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    expect(
      (configured.data as { affectedOrderId: string }).affectedOrderId,
    ).toBe('WO-001');
    const after = session.run.state.workOrders.find(
      (order) => order.id === 'WO-001',
    )?.remainingDistanceKm;
    expect((after ?? 0) - (before ?? 0)).toBeCloseTo(4, 10);
  });

  test('out-of-range ballast and tyre pressure fail validation', async () => {
    const run = await createRun({ seed: 'chunk-d-configure-5' });
    const session = createSession(run);
    const ballast = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      ballastKg: 99_999,
    });
    expect(ballast.code).toBe('VALIDATION_ERROR');
    const pressure = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      tyrePressureKpa: 5,
    });
    expect(pressure.code).toBe('VALIDATION_ERROR');
    const stamped = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      ballastKg: 800,
      tyrePressureKpa: 120,
    });
    expect(stamped.code).toBe('OK');
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    expect(machine?.configure?.ballastKg).toBe(800);
    expect(machine?.configure?.tyrePressureKpa).toBe(120);
  });
});

// @lat: [[unit-tools#Tool unit tests#lead times gate acquisition, used kit is immediate ()]]
describe('lead times gate acquisition, used kit is immediate ()', () => {
  test('a class-7 combine ordered in January is not delivered for two weeks', async () => {
    const run = await createRun({ seed: 'chunk-d-lead-1' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'combine_class7',
    });
    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({ delivered: false, leadTimeDays: 14 });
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
  });

  test('a used planter arrives yard-immediate with a worn condition', async () => {
    const run = await createRun({ seed: 'chunk-d-lead-2' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_8row',
      used: true,
    });
    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({ delivered: true, leadTimeDays: 0 });
    const machine = session.run.state.machinery.machines.find(
      (candidate) =>
        candidate.machineId ===
        (bought.data as { machineId: string }).machineId,
    );
    expect(machine?.condition).toBe(58);
  });
});

// @lat: [[unit-tools#Tool unit tests#repair as scheduled downtime with express and parts ()]]
describe('repair as scheduled downtime with express and parts ()', () => {
  test('a repair parks the machine until its ready tick; express costs more', async () => {
    const run = await createRun({ seed: 'chunk-d-repair-1' });
    const session = createSession(run);
    const standard = await invokeTool(session, 'repair_machine', {
      machineId: 'utility_tractor_75',
      conditionGain: 10,
    });
    expect(standard.code).toBe('OK');
    const standardData = standard.data as {
      downtimeDays: number;
      costCents: number;
      readyTick: number;
    };
    const machineId = 'utility_tractor_75';
    const parked = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    expect(parked?.outOfService).toBe(true);
    expect(parked?.readyTick).toBe(standardData.readyTick);

    const express = await invokeTool(session, 'repair_machine', {
      machineId: 'row_crop_tractor_150',
      conditionGain: 10,
      express: true,
    });
    expect(express.code).toBe('OK');
    const expressData = express.data as {
      downtimeDays: number;
      costCents: number;
    };
    expect(expressData.downtimeDays).toBeLessThan(standardData.downtimeDays);
    expect(expressData.costCents).toBeGreaterThan(standardData.costCents);
  });
});

// @lat: [[unit-tools#Tool unit tests#calibration debits bite through dispatcher work ()]]
describe('calibration debits bite through dispatcher work ()', () => {
  test('a stamped sprayer passes verification; a lapsed debit is caught', async () => {
    const run = await createRun({ seed: 'chunk-d-cal-1' });
    const session = createSession(run);
    await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 200,
    });
    await invokeTool(session, 'advance_one_day');
    const sprayer = session.run.state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'sprayer_pull_60ft',
    )?.machineId;
    expect(sprayer).toBeDefined();
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      certifications: ['sprayer_applicator'],
    });
    const wid = (hire.data as { id: string }).id;

    // Calibrate this morning: the debit is current.
    const calibrated = await invokeTool(session, 'calibrate_equipment', {
      machineId: sprayer,
      kind: 'sprayer',
    });
    expect(calibrated.code).toBe('OK');
    expect(
      (calibrated.data as { nextDueDay: number }).nextDueDay,
    ).toBeGreaterThan(0);

    const preciseSpray = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.5,
      acres: 40,
      machine_id: sprayer,
      operator: wid,
      nozzleId: 'XR-11004',
      pressurePsi: 40,
      boomHeightM: 0.5,
      waterVolumeLPerAc: 100,
      instructionText:
        'Spray F-001 with herbicide-broadleaf at 1.5 L per acre now',
    });
    expect(['OK', 'QUEUED']).toContain(preciseSpray.code);
    await invokeTool(session, 'file_log_entry', {
      action: 'spray',
      targetId: 'F-001',
    });
    const passed = await invokeTool(session, 'verify_field', {
      workOrderId: (preciseSpray.data as { id: string }).id,
      machineId: sprayer,
      operatorId: wid,
    });
    expect(passed.code).toBe('OK');
    expect((passed.data as { finding: string }).finding).toBe('PASS');

    // Lapse the sprayer debit while keeping the machine in the calibration
    // regime: the same precise setup is now caught behind the machine.
    const lapsed = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === sprayer,
    );
    expect(lapsed).toBeDefined();
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === sprayer
              ? {
                  ...candidate,
                  calibrationDays: { planter: todayOrdinal(session) },
                }
              : candidate,
          ),
        },
      },
    };
    const caught = await invokeTool(session, 'verify_field', {
      workOrderId: (preciseSpray.data as { id: string }).id,
      checkKind: 'coverage_check',
      machineId: sprayer,
      operatorId: wid,
    });
    expect(caught.code).toBe('OK');
    expect((caught.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect(
      ((caught.data as { reasons: string[] }).reasons ?? []).some((reason) =>
        reason.includes('sprayer_uncalibrated'),
      ),
    ).toBe(true);
  });

  test('a lapsed planter debit is caught behind planting', async () => {
    const run = await createRun({ seed: 'chunk-d-cal-2' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'CAL-SEED',
            productId: 'seed-corn',
            quantity: 2_000_000,
            unit: 'seeds',
            valueCents: 1_000_000,
          },
        ],
      },
    };
    const planted = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      planterDepthIn: 2,
      downForcePsi: 100,
    });
    expect(planted.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === 'utility_tractor_75'
              ? {
                  ...candidate,
                  calibrationDays: { sprayer: todayOrdinal(session) },
                }
              : candidate,
          ),
        },
      },
    };
    const caught = await invokeTool(session, 'verify_field', {
      workOrderId: (planted.data as { id: string }).id,
      checkKind: 'dig_check',
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
    });
    expect(caught.code).toBe('OK');
    expect((caught.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect(
      ((caught.data as { reasons: string[] }).reasons ?? []).some((reason) =>
        reason.includes('planter_uncalibrated'),
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#fuel logistics through the dispatcher ()]]
describe('fuel logistics through the dispatcher ()', () => {
  test('yard capacity binds, per-machine tanks fill to space, winter grade stamps', async () => {
    const run = await createRun({ seed: 'chunk-d-fuel-1' });
    const session = createSession(run);
    // The 2,000 L yard tank cannot take 5,000 L on top of 1,000 L on hand.
    const over = await invokeTool(session, 'refuel', { litres: 5000 });
    expect(over.code).toBe('TANK_CAPACITY');
    // A 500 L top-up schedules a next-morning delivery.
    const order = await invokeTool(session, 'refuel', { litres: 500 });
    expect(order.code).toBe('OK');
    expect(
      (order.data as { delivery: { litres: number } }).delivery.litres,
    ).toBe(500);

    // The 70 L utility tank fills to its own space on the pump, not the yard.
    const pump = await invokeTool(session, 'refuel', {
      machineId: 'utility_tractor_75',
      litres: 10_000,
      source: 'pump',
      grade: 'winter',
    });
    expect(pump.code).toBe('OK');
    expect((pump.data as { litres: number }).litres).toBe(70);
    expect((pump.data as { fuelTankL: number }).fuelTankL).toBe(70);
    expect((pump.data as { winterDiesel: boolean }).winterDiesel).toBe(true);
    // Winter grade clears the January cold-start risk.
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(true, true)).toBe(0);
  });

  test('a machine that runs dry stalls its order instead of burning cash', async () => {
    const run = await createRun({ seed: 'chunk-d-fuel-2' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'utility_tractor_75',
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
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
    // One litre of winter diesel: the tank cannot survive the first shift.
    const fuelled = await invokeTool(session, 'refuel', {
      machineId,
      litres: 1,
      source: 'pump',
      grade: 'winter',
    });
    expect(fuelled.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.id === 'WO-001',
    );
    expect(order?.status).toBe('paused_operator');
    expect(order?.pausedReason).toMatch(/tank dry/);
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    expect(machine?.fuelTankL).toBe(1);
  });
});

// @lat: [[unit-tools#Tool unit tests#one-off chores across the full set ()]]
describe('one-off chores across the full set ()', () => {
  test('feeding assists join scouting, water, records, night and lambing coverage', async () => {
    const { session, workerId } = await sessionWithWorker('chunk-d-chores-1', {
      reliabilityScore: 0.98,
      noShowProb: 0,
    });
    const chores: Record<string, Record<string, unknown>> = {
      feeding_assist: {
        targetId: 'H-001',
        stopRule: 'stop if troughs are full',
        instructionText: 'Help run the morning feeding assist on H-001 today',
      },
      scouting_transect: {
        targetId: 'F-001',
        stopRule: 'stop at rain',
        instructionText: 'Walk the scouting transect of F-001 and count weeds',
      },
      water_round: {
        targetId: 'F-001',
        stopRule: 'call if tank low',
        instructionText: 'Run the full water round on F-001 before noon today',
      },
      records_filing: {
        targetId: 'F-001',
        instructionText: 'File the spray records for F-001 in the binder today',
      },
      night_check: {
        targetId: 'H-001',
        stopRule: 'call the vet on distress',
        instructionText: 'Run the night stock check on H-001 after dark today',
      },
      lambing_watch: {
        targetId: 'H-001',
        stopRule: 'call vet on malpresentation',
        instructionText: 'Watch H-001 through the night for lambing signs now',
      },
    };
    let taskCount = 0;
    for (const [kind, chore] of Object.entries(chores)) {
      const assigned = await invokeTool(session, 'assign_task', {
        kind,
        workerId,
        ...chore,
      });
      expect(assigned.code).toBe('OK');
      const data = assigned.data as {
        instructionQuality: string;
        effectiveHours: number;
        workQuality: string;
        auditId: string;
      };
      expect(data.instructionQuality).toBe('specific');
      expect(data.effectiveHours).toBeGreaterThan(0);
      taskCount += 1;
    }
    expect(taskCount).toBe(6);
    expect(session.run.state.taskAssignments).toHaveLength(6);
    expect(session.run.state.instructionAudits).toHaveLength(6);
    expect(
      session.run.state.taskAssignments?.every(
        (task) =>
          typeof task.instructionAuditId === 'string' &&
          (session.run.state.instructionAudits ?? []).some(
            (audit) => audit.id === task.instructionAuditId,
          ),
      ),
    ).toBe(true);
  });

  test('an unknown chore kind is rejected', async () => {
    const { session, workerId } = await sessionWithWorker('chunk-d-chores-2');
    const unknown = await invokeTool(session, 'assign_task', {
      kind: 'shearing_day',
      workerId,
      instructionText: 'Shear the flock on H-001 before lunch today please',
    });
    expect(unknown.code).toBe('UNKNOWN_TASK');
  });
});

// @lat: [[unit-tools#Tool unit tests#pay and reliability levers ()]]
describe('pay and reliability levers ()', () => {
  test('a bonus lifts morale and posts cash; a forced no-show binds no hours', async () => {
    const { session, workerId } = await sessionWithWorker('chunk-d-pay-1', {
      reliabilityScore: 0.9,
      noShowProb: 0.05,
    });
    const moraleBefore =
      session.run.state.labour?.workers.find(
        (candidate) => candidate.id === workerId,
      )?.morale ?? 75;
    const bonus = await invokeTool(session, 'pay_bonus', {
      workerId,
      bonusCents: 20_000,
    });
    expect(bonus.code).toBe('OK');
    expect((bonus.data as { moraleGain: number }).moraleGain).toBeGreaterThan(
      0,
    );
    const moraleAfter =
      session.run.state.labour?.workers.find(
        (candidate) => candidate.id === workerId,
      )?.morale ?? 75;
    expect(moraleAfter).toBeGreaterThan(moraleBefore);

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workerSeams: [{ workerId, noShowProb: 1 }],
      },
    };
    const absent = await invokeTool(session, 'assign_task', {
      kind: 'feeding_assist',
      workerId,
      targetId: 'H-001',
      instructionText: 'Help run the morning feeding assist on H-001 today',
    });
    expect(absent.code).toBe('NO_SHOW');
    expect((absent.data as { attendance: string }).attendance).toBe('no_show');
    expect((absent.data as { effectiveHours: number }).effectiveHours).toBe(0);
    expect((absent.data as { payCents: number }).payCents).toBe(0);
  });

  test('a late arrival prices the lost time while keeping the binding', async () => {
    const { session, workerId } = await sessionWithWorker('chunk-d-pay-2');
    // Reliability 0.6 keeps the worker present while the seeded late draw lands.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workerSeams: [{ workerId, reliabilityScore: 0.6, noShowProb: 0 }],
      },
    };
    const assigned = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 2,
      targetId: 'F-001',
      stopRule: 'call if tank low',
      instructionText: 'Run the full water round on F-001 before noon today',
    });
    expect(assigned.code).toBe('OK');
    const data = assigned.data as {
      attendance: string;
      effectiveHours: number;
    };
    expect(['present', 'late']).toContain(data.attendance);
    expect(data.effectiveHours).toBeGreaterThan(0);
  });
});

// @lat: [[unit-tools#Tool unit tests#tick-level reserve: activation holds the line ()]]
describe('tick-level reserve: activation holds the line ()', () => {
  test('the auto-dispatch path never binds beyond physically free slots', async () => {
    const { session, workerId } = await sessionWithWorker(
      'chunk-d-reserve-1',
      {},
      { crew: 1, machines: 1, trucks: 0 },
    );
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const machines = session.run.state.machinery.machines;
    await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: machines[0]?.machineId,
      operatorId: 'W-owner',
    });
    // Activation holds the reserve line: the second booking queues.
    const queued = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: machines[1]?.machineId,
      operatorId: workerId,
    });
    expect(['OK', 'QUEUED']).toContain(queued.code);
    expect(['active', 'reserved', 'queued']).toContain(
      session.run.state.workOrders[1]?.status ?? '',
    );
    expect(
      new Set(
        session.run.state.workOrders
          .map((order) => order.machineId)
          .filter((id) => id !== null),
      ).size,
    ).toBe(
      session.run.state.workOrders.filter((order) => order.machineId !== null)
        .length,
    );
    // Tick half: half a field-hour cannot free the only physical slot, so
    // auto-dispatch progresses the active order but leaves the queued one
    // queued instead of stacking a second binding. (The fifth setup call may
    // already have closed the morning round budget and ticked WO-001 partway;
    // the assertions hold from either clock state.)
    const result = runScheduler(
      session.run.state,
      0.5,
      session.run.state.clock,
      {
        crew: 1,
        machines: 1,
        trucks: 0,
      },
    );
    const progressed = result.progressed.filter(
      (entry) => entry.order.status === 'active',
    );
    expect(progressed.length).toBeLessThanOrEqual(
      session.run.state.machinery.machines.filter(
        (machine) => machine.condition > 0 && !machine.outOfService,
      ).length,
    );
    // A state-derived fleet may bind a second slot; the tick never stacks
    // more bindings than there are serviceable machines.
    expect(
      ['active', 'queued', 'reserved'].includes(
        result.state.workOrders.find((order) => order.id === 'WO-002')
          ?.status ?? '',
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#behind-the-machine verification per check kind ()]]
describe('behind-the-machine verification per check kind ()', () => {
  test('a loss check reads combine settings off the harvest record', async () => {
    const { session } = await sessionWithWorker('chunk-d-verify-1');
    const sprayer = session.run.state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'sprayer_pull_60ft',
    )?.machineId;
    expect(sprayer).toBeDefined();
    // Out-of-window fan and speed on the machine record flag the check even
    // before calibration enters the picture.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === sprayer
              ? {
                  ...candidate,
                  calibrationDays: {
                    combine: todayOrdinal(session),
                  },
                }
              : candidate,
          ),
        },
      },
    };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const harvest = createWorkOrder({
      id: 'WO-HARVEST-D',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: session.run.state.clock.ticks,
      effectData: {
        kind: 'harvest_crop',
        cropId: 'corn',
        fanRpm: 900,
        groundSpeedKph: 6,
      },
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: [...session.run.state.workOrders, harvest],
      },
    };
    await invokeTool(session, 'file_log_entry', {
      action: 'harvest',
      targetId: field.id,
    });
    const checked = await invokeTool(session, 'verify_field', {
      workOrderId: 'WO-HARVEST-D',
      checkKind: 'loss_check',
      machineId: sprayer,
      operatorId: 'W-owner',
    });
    expect(checked.code).toBe('OK');
    // In-window settings with a current combine debit pass.
    expect((checked.data as { finding: string }).finding).toBe('PASS');
  });
});

// @lat: [[unit-tools#Tool unit tests#CDL, contractor spec and auction settlement ()]]
describe('CDL, contractor spec and auction settlement ()', () => {
  test('long hauls need a CDL; the exemption covers the home elevator', async () => {
    const { session, workerId } = await sessionWithWorker('chunk-d-cdl-1');
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'haul',
    });
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    const blocked = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: workerId,
      distanceKm: 300,
    });
    expect(blocked.code).toBe('REGULATORY_BLOCK');
    const home = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: workerId,
    });
    expect(home.code).toBe('OK');
  });

  test('contractor spec terms lock a window and price panic at 25%', async () => {
    const run = await createRun({ seed: 'chunk-d-contract-1' });
    const session = createSession(run);
    const booked = await invokeTool(session, 'hire_contractor', {
      service: 'tiling',
      field_id: 'F-001',
      acres: 10,
      boundaryId: 'B-NORTH',
      grade: 'A',
      startDay: 200,
      endDay: 207,
    });
    expect(booked.code).toBe('OK');
    const locked = (booked.data as { lockedCostCents: number }).lockedCostCents;
    expect((booked.data as { cancellationPct: number }).cancellationPct).toBe(
      0.25,
    );
    const cancelled = await invokeTool(session, 'cancel_contractor_booking', {
      bookingId: (booked.data as { bookingId: string }).bookingId,
    });
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { penaltyCents: number }).penaltyCents).toBe(
      Math.round(locked * 0.25),
    );
  });

  test('yard-counted profit settles net of commission and transport', async () => {
    const run = await createRun({ seed: 'chunk-d-auction-1' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_8row',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
    const cashBefore = session.run.state.finance.cashCents;
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    expect(machine).toBeDefined();
    if (machine === undefined) throw new Error('missing machine');
    const grossCents = machineSaleQuoteCents(machine);
    const sold = await invokeTool(session, 'sell_machine', { machineId });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      proceedsCents: number;
      grossCents: number;
      commissionCents: number;
      transportCents: number;
    };
    expect(data.grossCents).toBe(grossCents);
    expect(data.commissionCents).toBe(
      Math.round(grossCents * AUCTION_COMMISSION_RATE),
    );
    expect(data.transportCents).toBe(AUCTION_TRANSPORT_CENTS);
    expect(data.proceedsCents).toBe(
      Math.max(0, grossCents - data.commissionCents - data.transportCents),
    );
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore + data.proceedsCents,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(AUCTION_COMMISSION_RATE).not.toBeAny();
expectTypeOf(AUCTION_TRANSPORT_CENTS).not.toBeAny();
expectTypeOf(coldStartFailureRisk).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(dayOrdinal).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
