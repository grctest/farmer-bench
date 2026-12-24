/** P2 capacity, preemption, resume, qualification and Night-control regressions. */
import { describe, expect, test } from 'bun:test';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  automationBackupCoversLoad,
  automationLoadKw,
  automationLoadWithinBackup,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  availableCrewHours,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  overheadReserveHoursForState,
  phaseCapacity,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  autoResumeDecision,
  pausedDays,
  resumeWindowOpen,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  operatorQualifiedForOperation,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  advanceWorkOrder,
  createWorkOrder,
  preemptForHigherPriority,
  selectNextQueuedOrder,
  WORK_ORDER_MASK_FALLBACK_NOTE,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { AutomationRuleState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p2-capacity-night-controls]]
const plan = planOperation(
  { acres: 10, widthM: 30, lengthM: 150 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

/** Full hired-hand fixture for tests whose opening farm has no workers. */
function hiredWorker(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: [] as string[],
    ...overrides,
  };
}

/** Adds a second serviceable grain truck to the opening fleet. */
function withSecondTruck(
  state: Awaited<ReturnType<typeof createRun>>['state'],
) {
  const truck = state.machinery.machines.find((machine) =>
    machine.equipmentId?.startsWith('grain_truck'),
  );
  if (truck === undefined) throw new Error('opening fleet has no truck');
  return {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          ...truck,
          machineId: 'M-TRUCK-2',
          equipmentId: 'grain_truck_second',
        },
      ],
    },
  };
}

describe('capacity single-source', () => {
  test('buying a second truck raises reported truck slots', async () => {
    const run = await createRun({ seed: 'p2-capacity-truck' });
    const before = capacityResourcesForState(run.state);
    const after = capacityResourcesForState(withSecondTruck(run.state));
    expect(before.trucks).toBe(1);
    expect(after.trucks).toBe(2);
    expect(after.machines).toBe(before.machines + 1);
  });

  test('reserve hours are resolved from state on the default path', async () => {
    const run = await createRun({ seed: 'p2-capacity-reserve' });
    const resources = capacityResourcesForState(run.state);
    const reserve = resolveOverheadReserveHours(run.state, resources);
    expect(reserve).toBe(overheadReserveHoursForState(run.state));
    const capacity = phaseCapacity(run.state.clock, resources);
    expect(availableCrewHours(capacity, reserve)).toBeGreaterThanOrEqual(0);
    expect(schedulableCrewSlots(resources.crew, reserve)).toBeLessThanOrEqual(
      resources.crew,
    );
  });

  test('dispatch cannot bind more operators than schedulableCrewSlots', async () => {
    const run = await createRun({ seed: 'p2-capacity-crew' });
    const state = run.state;
    const hired = {
      ...state,
      labour: {
        workers: [hiredWorker('W-A'), hiredWorker('W-B')],
        wagesPayableCents: 0,
      },
    };
    const resources = capacityResourcesForState(hired);
    const reserve = resolveOverheadReserveHours(hired, resources);
    const reported = schedulableCrewSlots(resources.crew, reserve);
    const machines = state.machinery.machines.slice(0, reported);
    const orders = machines.map((_machine, index) => ({
      ...createWorkOrder({
        id: `WO-CREW-${index}`,
        operation: 'till',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 5,
        plan,
        createdTick: 0,
      }),
      status: 'queued' as const,
    }));
    const result = runScheduler(
      { ...hired, workOrders: orders },
      2,
      state.clock,
      resources,
    );
    const active = result.state.workOrders.filter(
      (order) => order.status === 'active',
    );
    expect(reported).toBe(2);
    expect(active.length).toBeLessThanOrEqual(reported);
  });

  test('a reserve that consumes all crew hours stops dispatch', async () => {
    const run = await createRun({ seed: 'p2-capacity-hours' });
    const state = run.state;
    const order = {
      ...createWorkOrder({
        id: 'WO-RESERVE',
        operation: 'till',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 10,
        plan,
        createdTick: 0,
      }),
      status: 'active' as const,
      machineId: state.machinery.machines[0]?.machineId ?? null,
      operatorId: 'W-owner',
    };
    const result = runScheduler(
      { ...state, workOrders: [order] },
      2,
      state.clock,
      { ...DEFAULT_CAPACITY_RESOURCES, trucks: 0, overheadReserveHours: 1_000 },
    );
    expect(result.state.workOrders[0]?.status).toBe('queued');
    expect(result.progressed).toHaveLength(0);
  });
});

describe('preemption produces resumable work', () => {
  test('a displaced order returns to the queue and rebinds later', async () => {
    const run = await createRun({ seed: 'p2-preempt' });
    const state = run.state;
    const machineId = state.machinery.machines[0]?.machineId ?? 'M-1';
    const low = {
      ...createWorkOrder({
        id: 'WO-LOW',
        operation: 'till',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 10,
        plan,
        createdTick: 0,
        priority: 1,
        machineId,
      }),
      status: 'active' as const,
      operatorId: 'W-owner',
    };
    const preempted = preemptForHigherPriority(
      [low],
      { id: 'WO-HIGH', priority: 9, machineId },
      state.clock.day,
      state.clock.yearIndex,
    );
    expect(preempted.preemptedIds).toEqual(['WO-LOW']);
    const displaced = preempted.orders[0];
    expect(displaced?.status).toBe('queued');
    expect(displaced?.machineId).toBeNull();
    expect(displaced?.stale).toBe(true);
    expect(selectNextQueuedOrder(preempted.orders, state.clock.ticks)?.id).toBe(
      'WO-LOW',
    );

    const resumed = runScheduler(
      { ...state, workOrders: preempted.orders },
      2,
      state.clock,
      { ...DEFAULT_CAPACITY_RESOURCES, trucks: 0, overheadReserveHours: 0 },
    );
    expect(resumed.state.workOrders[0]?.status).toBe('active');
  });
});

describe('resume and TTL use absolute days and enforce gates', () => {
  test('pause age crosses the year boundary', () => {
    const paused = {
      ...createWorkOrder({
        id: 'WO-PAUSED',
        operation: 'till',
        fieldId: 'F-001',
        acres: 1,
        plan,
        createdTick: 0,
      }),
      status: 'paused_weather' as const,
      pausedDay: 358,
      pausedYearIndex: 0,
    };
    expect(pausedDays(paused, 7, 1)).toBe(14);
    expect(resumeWindowOpen(paused, 7, 1)).toBe(true);
    const gated = {
      ...paused,
      dueDay: 5,
      dueYearIndex: 0,
      resumeConditions: { min_soil_temp: 99 },
    };
    expect(resumeWindowOpen(gated, 7, 1)).toBe(false);
    const held = autoResumeDecision(gated, {
      currentDay: 7,
      currentYearIndex: 1,
      windowOpen: resumeWindowOpen(gated, 7, 1),
      operatorAvailable: true,
    });
    expect(held.action).toBe('cancel');
  });

  test('arg-less and caller-supplied observations cannot clear resume gates', async () => {
    const run = await createRun({ seed: 'p2-resume-gate' });
    const session = createSession(run);
    const created = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const id = (created.data as { id?: string }).id ?? 'WO-001';
    await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: { min_soil_temp: 99 },
    });
    const state = session.run.state;
    const paused = {
      ...(state.workOrders.find((order) => order.id === id) as NonNullable<
        (typeof state.workOrders)[number]
      >),
      status: 'paused_weather' as const,
      pausedDay: state.clock.day,
      pausedYearIndex: state.clock.yearIndex,
      machineId: state.machinery.machines[0]?.machineId ?? null,
    };
    const staged = {
      ...run,
      state: {
        ...state,
        workOrders: state.workOrders.map((order) =>
          order.id === id ? paused : order,
        ),
      },
    };
    const gated = createSession(staged);
    const bare = await invokeTool(gated, 'resume_work_order', {
      workOrderId: id,
      operatorId: 'W-owner',
    });
    expect(bare.code).toBe('FIELD_NOT_TRAFFICABLE');
    expect(
      gated.run.state.workOrders.find((order) => order.id === id)?.status,
    ).toBe('paused_weather');
    const forged = await invokeTool(gated, 'resume_work_order', {
      workOrderId: id,
      operatorId: 'W-owner',
      soilTempC: 100,
    });
    expect(forged.code).toBe('VALIDATION_ERROR');
    const viaActivate = await invokeTool(gated, 'activate_work_order', {
      id,
    });
    expect(viaActivate.code).toBe('FIELD_NOT_TRAFFICABLE');
  });

  test('a gated operator pause is still re-validated on manual resume', async () => {
    const run = await createRun({ seed: 'p2-op-resume' });
    const state = run.state;
    const paused = {
      ...createWorkOrder({
        id: 'WO-OP',
        operation: 'till',
        fieldId: 'F-001',
        acres: 10,
        plan,
        createdTick: 0,
      }),
      status: 'paused_operator' as const,
      pausedDay: state.clock.day,
      pausedYearIndex: state.clock.yearIndex,
      machineId: 'row_crop_tractor_150',
      resumeConditions: { min_soil_temp: 99 },
    };
    const session = createSession({
      ...run,
      state: { ...state, workOrders: [paused] },
    });
    const blocked = await invokeTool(session, 'resume_work_order', {
      workOrderId: 'WO-OP',
      operatorId: 'W-owner',
    });
    expect(blocked.code).toBe('FIELD_NOT_TRAFFICABLE');
    const cleared = createSession({
      ...run,
      state: {
        ...state,
        workOrders: [{ ...paused, resumeConditions: { min_soil_temp: -99 } }],
      },
    });
    const ok = await invokeTool(cleared, 'resume_work_order', {
      workOrderId: 'WO-OP',
      operatorId: 'W-owner',
      machineId: 'row_crop_tractor_150',
    });
    expect(ok.code).toBe('OK');
    expect(cleared.run.state.workOrders[0]?.status).toBe('active');
  });

  test('a closed window cancels a paused order through the resume tool', async () => {
    const run = await createRun({ seed: 'p2-resume-cancel' });
    const state = run.state;
    const paused = {
      ...createWorkOrder({
        id: 'WO-CLOSED',
        operation: 'till',
        fieldId: 'F-001',
        acres: 10,
        plan,
        createdTick: 0,
        dueDay: 5,
        dueYearIndex: 0,
      }),
      status: 'paused_weather' as const,
      pausedDay: 6,
      pausedYearIndex: 0,
      machineId: state.machinery.machines[0]?.machineId ?? null,
    };
    const session = createSession({
      ...run,
      state: {
        ...state,
        clock: { ...state.clock, day: 10 },
        workOrders: [paused],
      },
    });
    const result = await invokeTool(session, 'resume_work_order', {
      workOrderId: 'WO-CLOSED',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('WEATHER_WINDOW_CLOSED');
    expect(session.run.state.workOrders[0]?.status).toBe('cancelled');
    expect(
      session.run.state.notices.some((n) => n.code === 'WEATHER_WINDOW_CLOSED'),
    ).toBe(true);
  });
});

describe('qualification and fatigue', () => {
  test('a fatigued bound operator pauses with no progress', async () => {
    const run = await createRun({ seed: 'p2-fatigue' });
    const state = run.state;
    const machineId = state.machinery.machines[0]?.machineId ?? 'M-1';
    const active = {
      ...createWorkOrder({
        id: 'WO-TIRED',
        operation: 'till',
        fieldId: 'F-001',
        acres: 10,
        plan,
        createdTick: 0,
      }),
      status: 'active' as const,
      machineId,
      operatorId: 'W-owner',
    };
    const result = runScheduler(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          wellbeing: {
            fatigue: 95,
            sleepDebt: 0,
            stress: 0,
            consecutiveWorkDays: 0,
          },
        },
        workOrders: [active],
      },
      2,
      state.clock,
      { ...DEFAULT_CAPACITY_RESOURCES, trucks: 0, overheadReserveHours: 0 },
    );
    expect(result.state.workOrders[0]?.status).toBe('paused_operator');
    expect(result.state.workOrders[0]?.pausedReason).toBe('operator_exhausted');
    expect(result.progressed).toHaveLength(0);
  });

  test('low-skill and exhausted hired hands are unqualified', async () => {
    const run = await createRun({ seed: 'p2-skill' });
    const state = run.state;
    const hands = {
      ...state,
      labour: {
        workers: [
          hiredWorker('W-LOW', { skill: 0.3 }),
          hiredWorker('W-TIRED', { fatigue: 95 }),
        ],
        wagesPayableCents: 0,
      },
    };
    expect(operatorQualifiedForOperation(hands, 'W-LOW', 'till')).toBe(false);
    expect(operatorQualifiedForOperation(hands, 'W-TIRED', 'till')).toBe(false);
  });
});

describe('Night controls', () => {
  test('end_phase cannot advance past the declared horizon', async () => {
    const run = await createRun({ seed: 'p2-horizon' });
    const session = createSession(run, undefined, undefined, {
      horizonEndAbsoluteDay: absoluteRunDay(
        run.state.clock.yearIndex,
        run.state.clock.day,
      ),
    });
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    expect(session.run.state.clock.phase).toBe('evening');
    const day = session.run.state.clock.day;
    const blocked = await invokeTool(session, 'end_phase');
    expect(blocked.code).toBe('LIMIT_REACHED');
    expect(session.run.state.clock.day).toBe(day);
    expect(session.run.state.clock.phase).toBe('evening');
  });

  test('three failing batches reach the 3-strike lock', async () => {
    const run = await createRun({ seed: 'p2-batch-strikes' });
    const session = createSession(run);
    const call = { name: 'no_such_tool_p2' };
    const first = await invokeBatch(session, [call]);
    const second = await invokeBatch(session, [call]);
    const third = await invokeBatch(session, [call]);
    expect(first[0]?.code).toBe('UNKNOWN_TOOL');
    expect(second[0]?.code).toBe('UNKNOWN_TOOL');
    expect(third[0]?.code).toBe('LIMIT_REACHED');
    expect(session.lockedCalls.size).toBe(1);
  });
});

describe('automation Night effects', () => {
  test('two same-kind assets no longer collide on notice ids', async () => {
    const run = await createRun({ seed: 'p2-auto-notices' });
    const state = run.state;
    const staged = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-CAM-1',
              kind: 'security_camera' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
            {
              id: 'AUTO-CAM-2',
              kind: 'security_camera' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const result = runNightAutomations(staged, {
      ...staged.clock,
      phase: 'night' as const,
      day: 10,
      ticks: 40,
    });
    const ids = result.state.notices.map((notice) => notice.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('an idle asset does not lose condition', async () => {
    const run = await createRun({ seed: 'p2-auto-idle' });
    const state = {
      ...run.state,
      livestock: run.state.livestock.map((herd) => ({ ...herd, head: 0 })),
      extendedSystems: {
        ...run.state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-FEED',
              kind: 'auto_feeder' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 50,
            },
          ],
        },
      },
    };
    const result = runNightAutomations(state, {
      ...state.clock,
      phase: 'night' as const,
      day: 10,
      ticks: 40,
    });
    expect(
      result.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBe(50);
  });

  test('a rule without an asset is observably advisory', async () => {
    const run = await createRun({ seed: 'p2-auto-advisory' });
    const rule: AutomationRuleState = {
      id: 'RULE-NO-ASSET',
      kind: 'auto_feeder',
      enabled: true,
      createdYearIndex: 0,
      createdDay: 1,
    };
    const state = {
      ...run.state,
      automation: {
        rules: [...(run.state.automation?.rules ?? []), rule],
      },
    };
    const result = runNightAutomations(state, {
      ...state.clock,
      phase: 'night' as const,
      day: 10,
      ticks: 40,
    });
    expect(result.executions[0]?.reason).toBe('no_execution_seam');
    expect(
      result.state.notices.some(
        (notice) =>
          notice.code === 'AUTOMATION_RULE_ADVISORY' &&
          notice.message.includes('buy_automation'),
      ),
    ).toBe(true);
  });

  test('GAT-06: backupCoversLoad compares capacity even while the grid is up', async () => {
    const run = await createRun({ seed: 'p2-auto-backup-covers' });
    const heavy = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        automationAssets: {
          assets: [
            ...Array.from({ length: 4 }, (_, index) => ({
              id: `AUTO-DRYER-${index}`,
              kind: 'grain_dryer_controller' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            })),
            {
              id: 'AUTO-SCRAPER-GAT06',
              kind: 'auto_scraper' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
        power: {
          gridUp: true,
          generatorKw: 20,
          generatorFuelL: 100,
          autoTransfer: true,
          outageDaysRemaining: 0,
        },
      },
    };
    expect(automationLoadKw(heavy)).toBe(34);
    expect(automationBackupCoversLoad(heavy)).toBe(false);
    expect(automationLoadWithinBackup(heavy)).toBe(true);

    const small = {
      ...heavy,
      extendedSystems: {
        ...heavy.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-FEEDER-GAT06',
              kind: 'auto_feeder' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(automationBackupCoversLoad(small)).toBe(true);
  });

  test('powerKw is consumed by the backup-load check', async () => {
    const run = await createRun({ seed: 'p2-auto-load' });
    const state = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-FEED',
              kind: 'auto_feeder' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
        power: {
          gridUp: false,
          generatorKw: 1,
          generatorFuelL: 100,
          autoTransfer: true,
          outageDaysRemaining: 2,
        },
      },
    };
    expect(automationLoadKw(state)).toBe(3);
    expect(automationLoadWithinBackup(state)).toBe(false);
    expect(
      automationLoadWithinBackup({
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          power: {
            ...(state.extendedSystems?.power as NonNullable<
              typeof state.extendedSystems.power
            >),
            generatorKw: 20,
          },
        },
      }),
    ).toBe(true);
  });
});

describe('coverage fallback note', () => {
  test('the mask fallback emits an onNote message', async () => {
    const run = await createRun({ seed: 'p2-coverage-note' });
    const order = {
      ...createWorkOrder({
        id: 'WO-COVER',
        operation: 'till',
        fieldId: 'F-001',
        acres: 1_000_000,
        plan,
        createdTick: 0,
        zoneId: 'Z-1',
        zoneAcres: 1_000_000,
        cellM: 7,
      }),
      status: 'active' as const,
      operatorId: 'W-owner',
      machineId: run.state.machinery.machines[0]?.machineId ?? null,
    };
    const notes: string[] = [];
    advanceWorkOrder(order, 1_000, 1, (message) => notes.push(message));
    expect(
      notes.some((note) => note.includes(WORK_ORDER_MASK_FALLBACK_NOTE)),
    ).toBe(true);
  });

  test('the live scheduler surfaces the fallback as an agent-visible notice', async () => {
    const run = await createRun({ seed: 'p2-coverage-live' });
    const state = run.state;
    const order = {
      ...createWorkOrder({
        id: 'WO-COVER-LIVE',
        operation: 'till',
        fieldId: 'F-001',
        acres: 1_000_000,
        plan,
        createdTick: 0,
        zoneId: 'Z-1',
        zoneAcres: 1_000_000,
        cellM: 7,
      }),
      status: 'active' as const,
      operatorId: 'W-owner',
      machineId: 'row_crop_tractor_150',
    };
    const result = runScheduler(
      { ...state, workOrders: [order] },
      1_000,
      state.clock,
      { ...DEFAULT_CAPACITY_RESOURCES, trucks: 0, overheadReserveHours: 0 },
    );
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'WORK_ORDER_MASK_FALLBACK',
      ),
    ).toBe(true);
  });
});
