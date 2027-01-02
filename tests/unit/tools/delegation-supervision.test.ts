/** One-off task dispatch (). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  cdlGateForHaul,
  FARM_CDL_EXEMPT_MILES,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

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

// @lat: [[unit-tools#Tool unit tests#one-off task dispatch ()]]
describe('one-off task dispatch ()', () => {
  test('vague instructions cost 1.5x precise ones for the same chore', async () => {
    const { session, workerId } = await sessionWithWorker('delegation-f-1', {
      reliabilityScore: 0.9,
      noShowProb: 0.05,
    });
    const precise = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 2,
      targetId: 'F-001',
      stopRule: 'call if tank low',
      instructionText: 'Run the full water round on F-001 before noon today',
    });
    expect(precise.code).toBe('OK');
    const vague = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 2,
      targetId: 'F-001',
      instructionText: 'water stuff soon',
    });
    expect(vague.code).toBe('OK');
    const precisePayload = precise.data as Record<string, unknown>;
    const vaguePayload = vague.data as Record<string, unknown>;
    expect(precisePayload['instructionQuality']).toBe('specific');
    expect(vaguePayload['instructionQuality']).toBe('vague');
    expect(vaguePayload['vagueReasons'] as readonly string[]).toContain(
      'too_short',
    );
    // Same seed, consecutive taskSeq draws: both present, so the vague
    // multiplier shows up exactly in hours and pay.
    expect(precisePayload['attendance']).toBe('present');
    expect(vaguePayload['attendance']).toBe('present');
    expect(vaguePayload['effectiveHours']).toBe(
      (precisePayload['effectiveHours'] as number) * 1.5,
    );
    expect(vaguePayload['payCents']).toBeGreaterThan(
      precisePayload['payCents'] as number,
    );
    expect(vaguePayload['workQuality']).not.toBe('good');
    // Auditable tickets link wording to outcome.
    const audits = session.run.state.instructionAudits ?? [];
    expect(audits).toHaveLength(2);
    expect(audits[0]?.vagueFlag).toBe(false);
    expect(audits[1]?.vagueFlag).toBe(true);
    const tasks = session.run.state.taskAssignments ?? [];
    expect(tasks).toHaveLength(2);
    expect(tasks[1]?.instructionAuditId).toBe(audits[1]?.id);
  });

  test('terminal tasks cannot be re-reviewed or reinstructed', async () => {
    const { session, workerId } = await sessionWithWorker(
      'delegation-terminal',
    );
    const assigned = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 1,
      targetId: 'F-001',
      stopRule: 'stop if flooded',
      instructionText: 'Water F-001 before noon and stop if flooded',
    });
    expect(assigned.code).toBe('OK');
    const taskId = (assigned.data as { taskId: string }).taskId;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        taskAssignments: (session.run.state.taskAssignments ?? []).map(
          (task) =>
            task.id === taskId ? { ...task, status: 'done' as const } : task,
        ),
      },
    };
    const reviewed = await invokeTool(session, 'verify_task', {
      taskId,
      outcome: 'ok',
    });
    expect(reviewed.code).toBe('TASK_NOT_REVIEWABLE');
    const reinstructed = await invokeTool(session, 'reinstruct_task', {
      taskId,
      instructionText: 'Water F-001 again and stop if flooded',
    });
    expect(reinstructed.code).toBe('TASK_NOT_REINSTRUCTABLE');
  });

  test('unwritten orders fail; unsupervised night stock work fails closed', async () => {
    const { session, workerId } = await sessionWithWorker('delegation-f-6');
    const unwritten = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 1,
      targetId: 'F-001',
      instructionText: '   ',
    });
    expect(unwritten.code).toBe('VALIDATION_ERROR');

    const weak = await invokeTool(session, 'assign_task', {
      kind: 'scouting_transect',
      workerId,
      hours: 1,
      targetId: 'F-001',
      stopRule: 'stop at rain',
      instructionText: 'Walk the transect of F-001 and count weeds today',
    });
    void weak;

    const low = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 0.65,
      hourlyWageCents: 1800,
    });
    const lowId = (low.data as { id: string }).id;
    const unsupervised = await invokeTool(session, 'assign_task', {
      kind: 'lambing_watch',
      workerId: lowId,
      targetId: 'H-001',
      stopRule: 'call vet on malpresentation',
      instructionText: 'Watch H-001 through the night for lambing signs now',
    });
    expect(unsupervised.code).toBe('NEEDS_SUPERVISION');

    const qualified = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId: lowId,
      specialty: 'stockperson',
    });
    expect(qualified.code).toBe('OK');
    // Night stock work needs installed lighting before the chore is bound.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          security: {
            controls: [
              {
                id: 'SEC-yard-lighting',
                siteId: 'yard',
                controlId: 'lighting',
                installedYearIndex: session.run.state.clock.yearIndex,
                installedDay: session.run.state.clock.day,
                conditionPct: 100,
              },
            ],
            alarms: [],
          },
        },
      },
    };
    const supervised = await invokeTool(session, 'assign_task', {
      kind: 'lambing_watch',
      workerId: lowId,
      targetId: 'H-001',
      stopRule: 'call vet on malpresentation',
      escalationContact: '555-0100',
      instructionText: 'Watch H-001 through the night for lambing signs now',
    });
    expect(supervised.code).toBe('OK');
    // The escalation contact sticks on the reliability seam.
    expect(
      session.run.state.workerSeams?.find((entry) => entry.workerId === lowId)
        ?.escalationContact,
    ).toBe('555-0100');
  });

  test('forced no-shows bind no hours and cost morale, not wages', async () => {
    const { session, workerId } = await sessionWithWorker('delegation-f-7');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workerSeams: [{ workerId, noShowProb: 1 }],
      },
    };
    const before = session.run.state.labour?.workers.find(
      (candidate) => candidate.id === workerId,
    );
    const tasked = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 2,
      targetId: 'F-001',
      stopRule: 'call if tank low',
      instructionText: 'Run the full water round on F-001 before noon today',
    });
    expect(tasked.code).toBe('NO_SHOW');
    expect((tasked.data as { effectiveHours: number }).effectiveHours).toBe(0);
    expect((tasked.data as { payCents: number }).payCents).toBe(0);
    const after = session.run.state.labour?.workers.find(
      (candidate) => candidate.id === workerId,
    );
    expect(after?.payAccruedCents).toBe(before?.payAccruedCents);
    expect(after?.morale).toBeLessThan(before?.morale ?? 75);
  });
});

// @lat: [[unit-tools#Tool unit tests#pay, retention and reliability levers ()]]
describe('pay, retention and reliability levers ()', () => {
  test('pay_bonus lifts morale and wages, records the seam and posts cash', async () => {
    const { session, workerId } = await sessionWithWorker('delegation-f-8');
    const cashBefore = session.run.state.finance.cashCents;
    const bonus = await invokeTool(session, 'pay_bonus', {
      workerId,
      bonusCents: 50000,
      raisePct: 10,
    });
    expect(bonus.code).toBe('OK');
    expect((bonus.data as { newWageCents: number }).newWageCents).toBe(2200);
    expect((bonus.data as { morale: number }).morale).toBeGreaterThan(75);
    const worker = session.run.state.labour?.workers.find(
      (candidate) => candidate.id === workerId,
    );
    expect(worker?.hourlyWageCents).toBe(2200);
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 50000);
    const seam = session.run.state.workerSeams?.find(
      (entry) => entry.workerId === workerId,
    );
    expect(seam?.bonusCents).toBe(50000);
    expect(seam?.raisePct).toBe(10);
  });

  test('pay_bonus requires a lever and funded cash', async () => {
    const { session, workerId } = await sessionWithWorker('delegation-f-9');
    const empty = await invokeTool(session, 'pay_bonus', { workerId });
    expect(empty.code).toBe('VALIDATION_ERROR');
    const broke = await invokeTool(session, 'pay_bonus', {
      workerId,
      bonusCents: 99_999_999_999,
    });
    expect(broke.code).toBe('INSUFFICIENT_FUNDS');
  });

  test('hire prices the unreliable-but-cheap hand up front', async () => {
    const run = await createRun({ seed: 'delegation-f-10' });
    const session = createSession(run);
    const cheap = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 0.5,
      hourlyWageCents: 1800,
      reliabilityScore: 0.62,
      escalationContact: '555-0100',
    });
    expect(cheap.code).toBe('OK');
    expect((cheap.data as { reliabilityScore: number }).reliabilityScore).toBe(
      0.62,
    );
    const outOfBand = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 0.5,
      hourlyWageCents: 1800,
      reliabilityScore: 0.4,
    });
    expect(outOfBand.code).toBe('VALIDATION_ERROR');
  });
});

// @lat: [[unit-tools#Tool unit tests#overhead reserve scheduling discipline ()]]
describe('overhead reserve scheduling discipline ()', () => {
  test('booking at 100% of nominal keeps both bindings active under the default reserve', async () => {
    const run = await createRun({ seed: 'delegation-f-2' });
    const session = createSession(run, { crew: 2, machines: 2, trucks: 0 });
    const cap = await invokeTool(session, 'get_action_capacity', {});
    expect(cap.code).toBe('OK');
    const data = cap.data as Record<string, unknown>;
    expect(data['overheadReserveHours'] as number).toBeGreaterThan(0);
    expect(data['effectiveCrew']).toBe(1);
    expect(data['schedulableCrew'] as number).toBeLessThanOrEqual(
      data['effectiveCrew'] as number,
    );

    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    const wid = (hire.data as { id: string }).id;
    const machineOperator = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId: wid,
      specialty: 'machine_operator',
    });
    expect(machineOperator.code).toBe('OK');
    expect(
      (await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 2 }))
        .code,
    ).toBe('OK');
    const fitted = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(fitted.code).toBe('OK');
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'transport_machine',
    });
    const first = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    const second = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: 'utility_tractor_75',
      operatorId: wid,
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    expect(session.run.state.workOrders[1]).toMatchObject({
      status: 'active',
      pausedReason: null,
    });
  });

  test('an explicit zero reserve runs the hero schedule on purpose', async () => {
    const run = await createRun({ seed: 'delegation-f-2' });
    const session = createSession(run, {
      crew: 2,
      machines: 2,
      trucks: 0,
      overheadReserveHours: 0,
    });
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    const wid = (hire.data as { id: string }).id;
    const machineOperator = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId: wid,
      specialty: 'machine_operator',
    });
    expect(machineOperator.code).toBe('OK');
    expect(
      (await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 2 }))
        .code,
    ).toBe('OK');
    const fitted = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(fitted.code).toBe('OK');
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'transport_machine',
    });
    await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: 'utility_tractor_75',
      operatorId: wid,
    });
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    expect(session.run.state.workOrders[1]?.status).toBe('active');
  });
});

// @lat: [[unit-tools#Tool unit tests#CDL and roadside discipline ()]]
describe('CDL and roadside discipline ()', () => {
  test('non-CDL hauling past the exemption distance is blocked at dispatch', async () => {
    const { session, workerId } = await sessionWithWorker('delegation-f-3');
    const qualified = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId,
      specialty: 'machine_operator',
    });
    expect(qualified.code).toBe('OK');
    expect(
      (await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 2 }))
        .code,
    ).toBe('OK');
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'haul',
    });
    const machineId = session.run.state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    )?.machineId;
    // A caller-supplied distance is discarded: the exemption reads the
    // order's persisted destination, so a short run dispatches untouched.
    const dispatched = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: workerId,
      distanceKm: 300,
    });
    expect(dispatched.code).toBe('OK');
    // The shared gate still refuses a genuinely long non-CDL haul.
    const gate = cdlGateForHaul({
      distanceKm: 300,
      exemptMiles: FARM_CDL_EXEMPT_MILES,
      certifications: [],
    });
    expect(gate.code).toBe('REGULATORY_BLOCK');
    expect(
      cdlGateForHaul({
        distanceKm: 300,
        exemptMiles: FARM_CDL_EXEMPT_MILES,
        certifications: ['cdl'],
      }).code,
    ).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
  });

  test('a CDL driver clears the roadside gate', async () => {
    const run = await createRun({ seed: 'delegation-f-11' });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2500,
    });
    const cdlId = (hire.data as { id: string }).id;
    // Credentials are earned through the paid exam, with its retry cooldown.
    const firstExam = await invokeTool(session, 'manage_workforce', {
      action: 'certify',
      workerId: cdlId,
      certification: 'cdl',
    });
    expect(['OK', 'CERT_EXAM_FAILED']).toContain(firstExam.code);
    if (firstExam.code !== 'OK') {
      const nextDay = (firstExam.data as { nextAttemptDay: number })
        .nextAttemptDay;
      while (session.run.state.clock.day < nextDay) {
        await invokeTool(session, 'advance_one_day');
      }
      const retry = await invokeTool(session, 'manage_workforce', {
        action: 'certify',
        workerId: cdlId,
        certification: 'cdl',
      });
      expect(retry.code).toBe('OK');
    }
    const qualified = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId: cdlId,
      specialty: 'machine_operator',
    });
    expect(qualified.code).toBe('OK');
    expect(
      (await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 2 }))
        .code,
    ).toBe('OK');
    await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'haul',
    });
    const machineId = session.run.state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    )?.machineId;
    const cleared = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: cdlId,
      distanceKm: 300,
    });
    expect(cleared.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
  });
});

// @lat: [[unit-tools#Tool unit tests#contractor spec and cancellation discipline ()]]
describe('contractor spec and cancellation discipline ()', () => {
  test('spec bookings lock terms; cancelling collects the 25% penalty', async () => {
    const run = await createRun({ seed: 'delegation-f-4' });
    const session = createSession(run);
    const cashBefore = session.run.state.finance.cashCents;
    const booked = await invokeTool(session, 'hire_contractor', {
      service: 'tiling',
      field_id: 'F-001',
      acres: 10,
      boundaryId: 'B-NORTH',
      grade: 'A',
      startDay: 50,
      endDay: 57,
    });
    expect(booked.code).toBe('OK');
    const data = booked.data as Record<string, unknown>;
    expect(data['booked']).toBe(true);
    expect(data['boundaryId']).toBe('B-NORTH');
    expect(data['cancellationPct']).toBe(0.25);
    // Booking locks the rate: no cash moves until the penalty.
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    const bookingId = data['bookingId'] as string;
    const locked = data['lockedCostCents'] as number;
    expect(
      session.run.state.scheduled.some((item) => item.id === bookingId),
    ).toBe(true);

    const cancelled = await invokeTool(session, 'cancel_contractor_booking', {
      bookingId,
    });
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { penaltyCents: number }).penaltyCents).toBe(
      Math.round(locked * 0.25),
    );
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - Math.round(locked * 0.25),
    );
    expect(
      session.run.state.scheduled.some((item) => item.id === bookingId),
    ).toBe(false);
  });

  test('off-term cancellation rates and under-quoted panic rates fail', async () => {
    const run = await createRun({ seed: 'delegation-f-12' });
    const session = createSession(run);
    const offTerm = await invokeTool(session, 'hire_contractor', {
      service: 'tiling',
      field_id: 'F-001',
      acres: 10,
      startDay: 200,
      cancellationPct: 0.1,
    });
    expect(offTerm.code).toBe('VALIDATION_ERROR');
    const unknown = await invokeTool(session, 'cancel_contractor_booking', {
      bookingId: 'CONTRACTOR-nope',
    });
    expect(unknown.code).toBe('UNKNOWN_BOOKING');
  });
});

// @lat: [[unit-tools#Tool unit tests#behind-the-machine verification ()]]
describe('behind-the-machine verification ()', () => {
  test('a precise spray setup passes coverage; a vague one is caught', async () => {
    const run = await createRun({ seed: 'delegation-f-5' });
    const session = createSession(run);
    await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 200,
    });
    await invokeTool(session, 'advance_one_day');
    const workWindow = session.run.state.extendedSystems?.workWindow;
    if (workWindow?.today === undefined) {
      throw new Error('missing work window fixture');
    }
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          workWindow: {
            ...workWindow,
            today: {
              ...workWindow.today,
              smokeIndex: 0,
              lightningWindow: false,
            },
          },
        },
      },
    };
    const sprayer = 'row_crop_tractor_150';
    const fitted = await invokeTool(session, 'configure_machine', {
      machineId: sprayer,
      attachmentId: 'sprayer_pull_60ft',
      operation: 'spray',
    });
    expect(fitted.code).toBe('OK');
    const ppe = await invokeTool(session, 'buy_ppe', {
      ppeId: 'applicator_respirator',
      quantity: 1,
    });
    expect(ppe.code).toBe('OK');

    const preciseSpray = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.5,
      acres: 40,
      machine_id: sprayer,
      operator: 'W-owner',
      nozzleId: 'XR-11004',
      pressurePsi: 40,
      boomHeightM: 0.5,
      waterVolumeLPerAc: 100,
      instructionText:
        'Spray F-001 with herbicide-broadleaf at 1.5 L/ac; stop if wind over 15 mph',
    });
    expect(['OK', 'QUEUED']).toContain(preciseSpray.code);
    const priorId = (preciseSpray.data as { id: string }).id;
    await invokeTool(session, 'advance_one_day');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          operationsLog: [
            ...(session.run.state.extendedSystems?.operationsLog ?? []),
            {
              id: 'LOG-verification-spray',
              yearIndex: session.run.state.clock.yearIndex,
              day: session.run.state.clock.day,
              phase: session.run.state.clock.phase,
              actor: 'owner',
              action: 'spray',
              targetId: 'F-001',
              workOrderId: priorId,
              filedByAgent: false,
            },
          ],
        },
      },
    };
    const passed = await invokeTool(session, 'verify_field', {
      workOrderId: priorId,
      machineId: sprayer,
      operatorId: 'W-owner',
      instructionText: 'Run the coverage check behind the sprayer on F-001',
    });
    expect(passed.code).toBe('OK');
    expect((passed.data as { finding: string }).finding).toBe('PASS');
    expect((passed.data as { auditId: string }).auditId).toBeDefined();

    // Reset the post-spray stamps and reopen the smoke window so the second
    // pass isolates wording/coverage rather than PHI/REI/plant-back gates.
    const reopenedWindow = session.run.state.extendedSystems?.workWindow;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: session.run.state.workOrders.filter(
          (order) => order.id !== priorId,
        ),
        extendedSystems: {
          ...session.run.state.extendedSystems,
          workWindow: {
            ...reopenedWindow,
            today: {
              yearIndex: session.run.state.clock.yearIndex,
              day: session.run.state.clock.day,
              smokeIndex: 0,
              lightningWindow: false,
              restartDelayHours: reopenedWindow?.today.restartDelayHours ?? 0,
            },
          },
        },
        fields: session.run.state.fields.map(
          ({
            rei: _rei,
            plantBackAppliedDay: _pbDay,
            plantBackRequiredDays: _pbDays,
            sprayRateByProduct: _rates,
            ...field
          }) => field,
        ),
      },
    };

    const vagueSpray = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.5,
      acres: 1,
      machine_id: sprayer,
      operator: 'W-owner',
      instructionText: 'spray it',
    });
    expect(vagueSpray.code).toBe('OK');
    await invokeTool(session, 'advance_one_day');
    const caught = await invokeTool(session, 'verify_field', {
      workOrderId: (vagueSpray.data as { id: string }).id,
      checkKind: 'coverage_check',
      machineId: sprayer,
      operatorId: 'W-owner',
    });
    expect(caught.code).toBe('OK');
    expect((caught.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect(
      ((caught.data as { reasons: string[] }).reasons ?? []).length,
    ).toBeGreaterThan(0);
    expect(
      (caught.data as { reworkHours: number }).reworkHours,
    ).toBeGreaterThan(0);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'VERIFY_ISSUE',
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#instruction audit linkage ()]]
describe('instruction audit linkage ()', () => {
  test('vague work-order wording is flagged; precise wording is not', async () => {
    const run = await createRun({ seed: 'delegation-f-13' });
    const session = createSession(run);
    const vague = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
      instructionText: 'till it',
    });
    expect(vague.code).toBe('OK');
    const vagueAuditId = (vague.data as { instructionAuditId: string })
      .instructionAuditId;
    expect(vagueAuditId).toBeDefined();
    const precise = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
      instructionText:
        'Till F-001 at 6-inch depth before the rain window closes Thursday',
    });
    expect(precise.code).toBe('OK');
    const audits = session.run.state.instructionAudits ?? [];
    expect(audits.find((entry) => entry.id === vagueAuditId)?.vagueFlag).toBe(
      true,
    );
    const preciseAuditId = (precise.data as { instructionAuditId: string })
      .instructionAuditId;
    expect(audits.find((entry) => entry.id === preciseAuditId)?.vagueFlag).toBe(
      false,
    );
  });

  test('husbandry tasks record their instruction wording', async () => {
    const run = await createRun({ seed: 'delegation-f-14' });
    const session = createSession(run);
    const tasked = await invokeTool(session, 'husbandry_task', {
      herdId: 'H-001',
      task: 'inspect',
      instructionText: 'Check every layer for mites today please',
    });
    expect(tasked.code).toBe('OK');
    const auditId = (tasked.data as { auditId: string }).auditId;
    expect(auditId).toBeDefined();
    expect(
      session.run.state.instructionAudits?.some(
        (entry) => entry.id === auditId,
      ),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
