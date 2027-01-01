/** Paused-order carryover: paused work orders resume with accrued costs and contractor rebooking. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  autoResumeDecision,
  autoResumePlan,
  clearResumeConditions,
  createResumeTelemetry,
  isStale,
  MACHINE_HOLD_DAYS,
  nightlyOperatorRelease,
  OVERDUE_AUTO_CANCEL_DAYS,
  overdueDays,
  parseResumeConditions,
  pausedDays,
  predictedClearTick,
  RESUME_CANCELLATION_FEE_CENTS,
  reassignStaleMachine,
  recordIdlePausedHours,
  recordPriorityOverride,
  recordResume,
  recordResumeCancel,
  releaseStaleMachine,
  reorderWorkOrder,
  resumeConditionsMet,
  resumeWindowOpen,
  setResumeConditions,
  sortPausedOrdersForResume,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  absoluteDueDay,
  activateWorkOrder,
  createWorkOrder,
  isOverdue,
  normaliseLegacyWorkOrderYears,
  pauseWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

/** Order. */
function order(
  id: string,
  options: { priority?: number; createdTick?: number; acres?: number } = {},
): WorkOrderState {
  const plan = planOperation(
    { acres: options.acres ?? 40, widthM: 200, lengthM: 809 },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  return createWorkOrder({
    id,
    operation: 'plant',
    fieldId: `F-${id}`,
    acres: options.acres ?? 40,
    plan,
    createdTick: options.createdTick ?? 0,
    priority: options.priority ?? 0,
  });
}

/** Paused (single-year fixtures pause in year 0 unless stated). */
function paused(
  id: string,
  kind: 'weather' | 'operator',
  day: number,
  options: { priority?: number; createdTick?: number; acres?: number } = {},
  yearIndex = 0,
): WorkOrderState {
  const reserved = reserveWorkOrder(order(id, options), `M-${id}`, `W-${id}`);
  const active = activateWorkOrder(reserved, day * 4);
  return pauseWorkOrder(active, kind, 'rain', day, yearIndex);
}

// @lat: [[unit-engine#Engine unit tests#paused-order carry-over]]
describe('paused-order carry-over', () => {
  test('a weather pause keeps the machine and releases the operator', () => {
    const pausedOrder = paused('a', 'weather', 10);
    expect(pausedOrder.machineId).toBe('M-a');
    expect(pausedOrder.operatorId).toBeNull();
    expect(pausedDays(pausedOrder, 14)).toBe(4);
    expect(isStale(pausedOrder, 10 + MACHINE_HOLD_DAYS)).toBe(false);
    expect(isStale(pausedOrder, 10 + MACHINE_HOLD_DAYS + 1)).toBe(true);

    const released = nightlyOperatorRelease(pausedOrder);
    expect(released.machineId).toBe('M-a');
    expect(released.operatorId).toBeNull();
  });

  test('an operator pause releases its operator at day close only', () => {
    const pausedOrder = paused('b', 'operator', 10);
    expect(pausedOrder.operatorId).toBe('W-b');
    expect(nightlyOperatorRelease(pausedOrder).operatorId).toBeNull();
    expect(nightlyOperatorRelease(pausedOrder).machineId).toBe('M-b');
  });

  test('the machine hold expires into a stale order that needs a new machine', () => {
    const pausedOrder = paused('c', 'weather', 10);
    const released = releaseStaleMachine(
      pausedOrder,
      10 + MACHINE_HOLD_DAYS + 1,
    );
    expect(released.machineId).toBeNull();
    expect(released.stale).toBe(true);
    expect(released.status).toBe('paused_weather');
    // Still paused: staleness releases the machine, it does not cancel the work.
    expect(isStale(released, 10 + MACHINE_HOLD_DAYS + 1)).toBe(true);
    // A fresh order is untouched.
    expect(releaseStaleMachine(paused('d', 'weather', 10), 11)).toEqual(
      paused('d', 'weather', 10),
    );
  });

  test('resume follows priority, then age, then id', () => {
    const band = [
      paused('low-young', 'weather', 10, { priority: 0, createdTick: 5 }),
      paused('high-old', 'weather', 10, { priority: 9, createdTick: 50 }),
      paused('low-old', 'weather', 10, { priority: 0, createdTick: 1 }),
      paused('low-mid', 'weather', 10, { priority: 0, createdTick: 3 }),
      paused('op-hold', 'operator', 10, { priority: 99, createdTick: 99 }),
    ];
    const ranked = sortPausedOrdersForResume(band).map((entry) => entry.id);
    // Priority first (op-hold is highest but is an operator pause, still ranked),
    // then age among equal priority, then id.
    expect(ranked).toEqual([
      'op-hold',
      'high-old',
      'low-old',
      'low-mid',
      'low-young',
    ]);

    const plan = autoResumePlan(band, () => ({
      currentDay: 11,
      windowOpen: true,
      operatorAvailable: true,
    }));
    expect(plan.map((entry) => entry.order.id)).toEqual(ranked);
    // Operator pauses are held even at the top of the queue.
    expect(plan[0]?.decision).toEqual({
      action: 'hold',
      code: 'WORK_ORDER_PAUSED',
      reason: 'operator pauses are never resumed automatically',
    });
    expect(
      plan.slice(1).every((entry) => entry.decision.action === 'resume'),
    ).toBe(true);
  });

  test('the 21-day cap and a closed window cancel', () => {
    const pausedOrder = paused('e', 'weather', 10, { acres: 40 });
    const overCap = autoResumeDecision(pausedOrder, {
      currentDay: 10 + AUTO_CANCEL_PAUSED_DAYS + 1,
      windowOpen: true,
      operatorAvailable: true,
    });
    expect(overCap).toEqual({
      action: 'cancel',
      code: 'WEATHER_WINDOW_CLOSED',
      reason: `paused ${AUTO_CANCEL_PAUSED_DAYS + 1} days, past the ${AUTO_CANCEL_PAUSED_DAYS}-day cap`,
      sunkCostCents: RESUME_CANCELLATION_FEE_CENTS,
    });

    const windowClosed = autoResumeDecision(pausedOrder, {
      currentDay: 11,
      windowOpen: false,
      operatorAvailable: true,
    });
    expect(windowClosed.action).toBe('cancel');
    if (windowClosed.action === 'cancel') {
      expect(windowClosed.code).toBe('WEATHER_WINDOW_CLOSED');
      expect(windowClosed.sunkCostCents).toBe(RESUME_CANCELLATION_FEE_CENTS);
    }

    expect(() =>
      autoResumeDecision(order('f'), {
        currentDay: 1,
        windowOpen: true,
        operatorAvailable: true,
      }),
    ).toThrow('cannot re-validate a proposed work order');
  });

  test('resume conditions are a closed set and gate the decision', () => {
    const gates = parseResumeConditions({
      min_soil_temp: 10,
      max_soil_moisture: 45,
      wind_below: 8,
      no_rain_next_ticks: 1,
    });
    expect(gates).toEqual({
      min_soil_temp: 10,
      max_soil_moisture: 45,
      wind_below: 8,
      no_rain_next_ticks: 1,
    });
    expect(() => parseResumeConditions({ temperature: 5 })).toThrow(
      'unsupported resume condition: temperature',
    );
    expect(() => parseResumeConditions({ min_soil_temp: 'warm' })).toThrow(
      'resume condition min_soil_temp must be a finite number',
    );
    expect(() => parseResumeConditions(null)).toThrow(
      'resume conditions must be an object',
    );

    const gated = setResumeConditions(paused('g', 'weather', 10), gates);
    expect(gated.resumeConditions).toEqual(gates);
    expect(
      resumeConditionsMet(gated, {
        soilTempC: 12,
        soilMoistureMm: 40,
        windMps: 5,
        rainNextTicks: 0,
      }),
    ).toBe(true);
    expect(
      resumeConditionsMet(gated, {
        soilTempC: 4,
        soilMoistureMm: 40,
        windMps: 5,
        rainNextTicks: 0,
      }),
    ).toBe(false);
    expect(
      resumeConditionsMet(gated, {
        soilTempC: 12,
        soilMoistureMm: 60,
        windMps: 5,
        rainNextTicks: 0,
      }),
    ).toBe(false);
    expect(
      resumeConditionsMet(gated, {
        soilTempC: 12,
        soilMoistureMm: 40,
        windMps: 12,
        rainNextTicks: 0,
      }),
    ).toBe(false);
    expect(
      resumeConditionsMet(gated, {
        soilTempC: 12,
        soilMoistureMm: 40,
        windMps: 5,
        rainNextTicks: 3,
      }),
    ).toBe(false);

    const held = autoResumeDecision(gated, {
      currentDay: 11,
      windowOpen: true,
      operatorAvailable: true,
      observed: {
        soilTempC: 4,
        soilMoistureMm: 40,
        windMps: 5,
        rainNextTicks: 0,
      },
    });
    expect(held).toEqual({
      action: 'hold',
      code: 'RESUME_CONDITIONS_UNMET',
      reason: 'resume conditions are not met',
    });

    const noOperator = autoResumeDecision(gated, {
      currentDay: 11,
      windowOpen: true,
      operatorAvailable: false,
      observed: {
        soilTempC: 12,
        soilMoistureMm: 40,
        windMps: 5,
        rainNextTicks: 0,
      },
    });
    expect(noOperator).toEqual({
      action: 'hold',
      code: 'NO_OPERATOR',
      reason: 'no certified operator is free',
    });

    expect(clearResumeConditions(gated).resumeConditions).toBeUndefined();
    // An ungated order always passes its gates.
    expect(
      resumeConditionsMet(paused('h', 'weather', 10), {
        soilTempC: -20,
        soilMoistureMm: 999,
        windMps: 40,
        rainNextTicks: 9,
      }),
    ).toBe(true);
  });

  test('the predicted clear tick comes from the forecast, or is unknown', () => {
    const gated = setResumeConditions(paused('i', 'weather', 10), {
      min_soil_temp: 10,
    });
    const forecast = [
      {
        tick: 40,
        observed: {
          soilTempC: 4,
          soilMoistureMm: 30,
          windMps: 2,
          rainNextTicks: 0,
        },
      },
      {
        tick: 44,
        observed: {
          soilTempC: 11,
          soilMoistureMm: 30,
          windMps: 2,
          rainNextTicks: 0,
        },
      },
      {
        tick: 48,
        observed: {
          soilTempC: 14,
          soilMoistureMm: 30,
          windMps: 2,
          rainNextTicks: 0,
        },
      },
    ];
    expect(predictedClearTick(gated, forecast)).toBe(44);
    expect(predictedClearTick(gated, forecast.slice(0, 1))).toBeNull();
    expect(predictedClearTick(paused('j', 'weather', 10), [])).toBeNull();
  });

  test('reordering is validated and counted in telemetry', () => {
    const target = order('k', { priority: 0 });
    expect(reorderWorkOrder(target, 7).priority).toBe(7);
    expect(reorderWorkOrder(target, 0)).toBe(target);
    expect(() => reorderWorkOrder(target, 1.5)).toThrow(
      'priority must be a safe integer',
    );

    let telemetry = createResumeTelemetry();
    telemetry = recordPriorityOverride(
      telemetry,
      reorderWorkOrder(target, 7),
      0,
    );
    expect(telemetry.priorityOverrides).toBe(1);
    expect(
      recordPriorityOverride(telemetry, reorderWorkOrder(target, 7), 7),
    ).toBe(telemetry);

    const resumed = {
      ...paused('l', 'weather', 10),
      status: 'active' as const,
      operatorId: 'W-l',
    };
    telemetry = recordResume(telemetry, resumed);
    expect(telemetry.resumeCount).toBe(1);
    expect(() => recordResume(telemetry, paused('m', 'weather', 10))).toThrow(
      'only an active order counts as a resume',
    );
    telemetry = recordIdlePausedHours(telemetry, 6.5);
    expect(telemetry.idleWhilePausedHours).toBe(6.5);
    expect(() => recordIdlePausedHours(telemetry, -1)).toThrow(
      'idle hours must be finite and non-negative',
    );

    telemetry = recordResumeCancel(telemetry, { stalePaused: true });
    expect(telemetry.cancelCount).toBe(1);
    expect(telemetry.stalePausedCancels).toBe(1);
    telemetry = recordResumeCancel(telemetry);
    expect(telemetry.cancelCount).toBe(2);
    expect(telemetry.stalePausedCancels).toBe(1);
  });

  test('the reorder tool reports the resulting resume queue', async () => {
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const tool = findTool('reorder_work_order');
    expect(tool).toBeDefined();
    if (tool === undefined) return;

    const run = await createRun({ seed: 'reorder-tool' });
    const proposed: WorkOrderState = {
      ...order('r1', { priority: 0 }),
      status: 'paused_weather',
      machineId: 'M-r1',
      pausedReason: 'rain',
      pausedDay: 1,
      pausedYearIndex: 0,
    };
    const second: WorkOrderState = {
      ...order('r2', { priority: 0, createdTick: 3 }),
      status: 'paused_weather',
      machineId: 'M-r2',
      pausedReason: 'rain',
      pausedDay: 1,
      pausedYearIndex: 0,
    };
    const state = { ...run.state, workOrders: [proposed, second] };

    const ok = tool.invoke(state, { id: 'r2', priority: 5 });
    expect(ok.code).toBe('OK');
    const payload = ok.data as { priority: number; resumeOrder: string[] };
    expect(payload.priority).toBe(5);
    expect(payload.resumeOrder).toEqual(['r2', 'r1']);

    expect(tool.invoke(state, { id: 'r1', priority: 2.5 }).code).toBe(
      'VALIDATION_ERROR',
    );
    expect(tool.invoke(state, { id: 'missing', priority: 1 }).code).toBe(
      'UNKNOWN_WORK_ORDER',
    );
  });

  test('a stale machine-less pause rebinds a free machine for resume', () => {
    const released = releaseStaleMachine(
      paused('e', 'weather', 10),
      10 + MACHINE_HOLD_DAYS + 1,
    );
    expect(released.machineId).toBeNull();
    const rebound = reassignStaleMachine(
      released,
      'M-fresh',
      10 + MACHINE_HOLD_DAYS + 1,
    );
    expect(rebound.machineId).toBe('M-fresh');
    expect(rebound.stale).toBe(true);
    expect(rebound.status).toBe('paused_weather');
    // A pause that still holds its machine, or is not stale yet, is untouched.
    expect(
      reassignStaleMachine(paused('f', 'weather', 10), 'M-fresh', 11),
    ).toEqual(paused('f', 'weather', 10));
    expect(() =>
      reassignStaleMachine(order('active-x'), 'M-fresh', 30),
    ).toThrow(/cannot reassign/);
  });

  test('an unanchored due year falls back to the current crop year', () => {
    const unanchored: WorkOrderState = {
      ...order('due-year'),
      dueDay: 20,
    };
    // Year 1 day 5 is not overdue when the missing year resolves to year 1.
    expect(isOverdue(unanchored, 5, 1)).toBe(false);
    expect(overdueDays(unanchored, 5, 1)).toBe(0);
    expect(resumeWindowOpen(unanchored, 5, 1)).toBe(true);
    expect(absoluteDueDay(unanchored, 1)).toBe(365 + 19);
    // Past the due day in the same year, the overdue count is small.
    expect(overdueDays(unanchored, 25, 1)).toBe(5);
    // Legacy 2-arg behaviour is unchanged.
    expect(overdueDays(unanchored, 25)).toBe(5);
  });

  test('paused TTL ages by absolute run days across the year boundary', () => {
    const pausedAtYearEnd = paused('boundary-ttl', 'weather', 360);
    // Year 0 day 360 to year 1 day 2 is 7 absolute run days.
    expect(pausedDays(pausedAtYearEnd, 2, 1)).toBe(7);
    expect(isStale(pausedAtYearEnd, 2, 1)).toBe(true);
    const released = releaseStaleMachine(pausedAtYearEnd, 2, 1);
    expect(released.machineId).toBeNull();
    expect(released.stale).toBe(true);
    expect(
      autoResumeDecision(pausedAtYearEnd, {
        currentDay: 2,
        currentYearIndex: 1,
        windowOpen: true,
        operatorAvailable: true,
      }).action,
    ).toBe('resume');
    // Year 1 day 16 is exactly 21 absolute paused days: cancel, not reset.
    expect(pausedDays(pausedAtYearEnd, 16, 1)).toBe(21);
    const expired = autoResumeDecision(pausedAtYearEnd, {
      currentDay: 16,
      currentYearIndex: 1,
      windowOpen: true,
      operatorAvailable: true,
    });
    expect(expired.action).toBe('cancel');
    if (expired.action !== 'cancel') throw new Error('expected cancel');
    expect(expired.code).toBe('WEATHER_WINDOW_CLOSED');
  });

  test('a legacy paused order without pausedYearIndex keeps its TTL across the boundary', () => {
    const legacy: WorkOrderState = {
      ...paused('legacy-ttl', 'weather', 360),
      pausedYearIndex: null,
    };
    // The pre-year-index convention is crop year 0, so the order is 7 days
    // paused at year 1 day 2 instead of restarting the 21-day TTL.
    expect(pausedDays(legacy, 2, 1)).toBe(7);
    expect(pausedDays(legacy, 16, 1)).toBe(21);
    expect(isStale(legacy, 2, 1)).toBe(true);
    const [normalised] = normaliseLegacyWorkOrderYears([legacy]);
    expect(normalised?.pausedYearIndex).toBe(0);
    const expired = autoResumeDecision(normalised as WorkOrderState, {
      currentDay: 16,
      currentYearIndex: 1,
      windowOpen: true,
      operatorAvailable: true,
    });
    expect(expired.action).toBe('cancel');
  });

  test('session load stamps the legacy crop-year convention on paused orders', async () => {
    const run = await createRun({ seed: 'boundary-legacy-load' });
    const legacy: WorkOrderState = {
      ...paused('legacy-load', 'weather', 360),
      pausedYearIndex: null,
    };
    run.state = {
      ...run.state,
      workOrders: [legacy],
      clock: {
        ...run.state.clock,
        yearIndex: 1,
        day: 2,
        phase: 'morning',
      },
    };
    const { createSession } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const session = createSession(run);
    const loaded = session.run.state.workOrders.find(
      (candidate) => candidate.id === legacy.id,
    );
    expect(loaded?.pausedYearIndex).toBe(0);
    expect(pausedDays(loaded as WorkOrderState, 2, 1)).toBe(7);
  });

  test('calendar-keyed option lifecycles settle after the year boundary', async () => {
    const run = await createRun({ seed: 'boundary-lifecycle' });
    const withOption: FarmState = {
      ...run.state,
      options: {
        ...(run.state.options ?? {}),
        positions: [
          {
            id: 'OPT-BOUNDARY',
            underlyingCropId: 'corn',
            kind: 'call',
            side: 'long',
            quantity: 1,
            unit: 'bu',
            strikeCentsPerUnit: 1_000_000,
            premiumCentsPerUnit: 20,
            openedYearIndex: 0,
            openedDay: 360,
            expiresYearIndex: 1,
            expiresDay: 5,
            status: 'open',
          },
        ],
      },
    };
    const beforeExpiry = advanceFinancialLifecycles(withOption, {
      ...run.state.clock,
      yearIndex: 1,
      day: 4,
      phase: 'night',
    });
    expect(beforeExpiry.settledOptionIds).toEqual([]);
    expect(beforeExpiry.state.options?.positions?.[0]?.status).toBe('open');
    const atExpiry = advanceFinancialLifecycles(withOption, {
      ...run.state.clock,
      yearIndex: 1,
      day: 5,
      phase: 'night',
    });
    expect(atExpiry.settledOptionIds).toEqual(['OPT-BOUNDARY']);
    expect(atExpiry.state.options?.positions?.[0]?.status).toBe('expired');
  });
});

/** Seed-1 order fixture holding the grain truck for scheduler/machinery ticks. */
function seedOrder(overrides: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    id: 'WO-SEED',
    operation: 'haul',
    fieldId: 'F-001',
    acres: 10,
    enterpriseId: 'F-001',
    domain: 'crop',
    machineId: 'grain_truck_25t',
    operatorId: 'W-owner',
    priority: 0,
    dueDay: null,
    createdTick: 0,
    status: 'paused_weather',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    pausedReason: 'rain',
    pausedDay: 1,
    pausedYearIndex: 0,
    ...overrides,
  } as WorkOrderState;
}

function clockAt(day: number, phase: 'morning' | 'night' = 'night') {
  return {
    yearIndex: 0,
    day,
    phase,
    ticks: (day - 1) * 4 + (phase === 'night' ? 3 : 0),
  };
}

// @lat: [[unit-engine#Engine unit tests#paused-order carry-over]]
describe('carry-over gates enforced at every seam', () => {
  test('repair completion re-validates and cancels an over-cap paused order', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      workOrders: [
        seedOrder({
          id: 'WO-REPAIR',
          status: 'paused_operator',
          pausedReason: 'machine breakdown',
          resumeConditions: { min_soil_temp: 50 },
        }),
      ],
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === 'grain_truck_25t'
            ? {
                ...machine,
                outOfService: true,
                readyTick: 116,
                repairResumeWorkOrderIds: ['WO-REPAIR'],
              }
            : machine,
        ),
      },
    };
    const after = createMachinerySystem().run(state, {
      seed: '1',
      completedClock: clockAt(30, 'morning'),
    });
    const order = after.workOrders.find((entry) => entry.id === 'WO-REPAIR');
    expect(order?.status).toBe('cancelled');
  });

  test('repair completion still resumes a healthy under-cap operator pause', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: 2,
            smokeIndex: 0,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
      workOrders: [
        seedOrder({
          id: 'WO-REPAIR-OK',
          status: 'paused_operator',
          pausedReason: 'machine breakdown',
        }),
      ],
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === 'grain_truck_25t'
            ? {
                ...machine,
                outOfService: true,
                readyTick: 4,
                repairResumeWorkOrderIds: ['WO-REPAIR-OK'],
              }
            : machine,
        ),
      },
    };
    const after = createMachinerySystem().run(state, {
      seed: '1',
      completedClock: clockAt(2, 'morning'),
    });
    const order = after.workOrders.find((entry) => entry.id === 'WO-REPAIR-OK');
    expect(order?.status).toBe('active');
  });

  test('the night pass settles the published cancellation fee on stale and overdue cancels', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const system = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 1 },
    });
    const stale: FarmState = {
      ...base,
      workOrders: [seedOrder({ id: 'WO-STALE', pausedDay: 1 })],
      clock: clockAt(22),
    };
    const beforeCash = stale.finance.cashCents;
    const afterStale = system.run(stale, {
      seed: '1',
      completedClock: stale.clock,
    });
    expect(
      afterStale.workOrders.find((entry) => entry.id === 'WO-STALE')?.status,
    ).toBe('cancelled');
    expect(
      afterStale.ledger.postings.some((posting) =>
        posting.memo.includes('WO-STALE cancelled'),
      ),
    ).toBe(true);
    expect(afterStale.finance.cashCents).toBe(
      beforeCash - RESUME_CANCELLATION_FEE_CENTS,
    );
    expect(
      afterStale.extendedSystems?.resumeTelemetry?.stalePausedCancels,
    ).toBe(1);
    expect(afterStale.extendedSystems?.resumeTelemetry?.cancelCount).toBe(1);

    const overdue: FarmState = {
      ...base,
      workOrders: [
        seedOrder({
          id: 'WO-OVERDUE',
          status: 'queued',
          machineId: null,
          operatorId: null,
          pausedDay: null,
          pausedYearIndex: null,
          pausedReason: null,
          dueDay: 1,
          dueYearIndex: 0,
        }),
      ],
      clock: clockAt(22),
    };
    const afterOverdue = system.run(overdue, {
      seed: '1',
      completedClock: overdue.clock,
    });
    expect(
      afterOverdue.workOrders.find((entry) => entry.id === 'WO-OVERDUE')
        ?.status,
    ).toBe('cancelled');
    expect(
      afterOverdue.ledger.postings.some((posting) =>
        posting.memo.includes('WO-OVERDUE cancelled'),
      ),
    ).toBe(true);
    expect(afterOverdue.extendedSystems?.resumeTelemetry?.cancelCount).toBe(1);
  });

  test('the night resume plan honours the cached work-window gate', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      workOrders: [seedOrder({ id: 'WO-LIGHTNING', pausedDay: 1 })],
      extendedSystems: {
        ...base.extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: 2,
            smokeIndex: 0,
            lightningWindow: true,
            restartDelayHours: 0,
          },
        },
      },
      clock: clockAt(2),
    };
    const system = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 1 },
    });
    const after = system.run(state, {
      seed: '1',
      completedClock: state.clock,
    });
    expect(
      after.workOrders.find((entry) => entry.id === 'WO-LIGHTNING')?.status,
    ).toBe('paused_weather');
  });

  test('a closed window cancels before a work-window hold', () => {
    const pausedOrder = paused('order', 'weather', 10);
    const decision = autoResumeDecision(pausedOrder, {
      currentDay: 11,
      windowOpen: false,
      operatorAvailable: true,
      workWindow: {
        code: 'LIGHTNING_WINDOW',
        enablingTool: 'advance_one_day',
        restartDelayHours: 2,
      },
    });
    expect(decision.action).toBe('cancel');
    if (decision.action !== 'cancel') throw new Error('expected cancel');
    expect(decision.code).toBe('WEATHER_WINDOW_CLOSED');
  });

  test('carry-over observation exposes gates, hold countdown and overdue deadline', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      workOrders: [
        seedOrder({
          id: 'WO-OBS',
          pausedDay: 1,
          resumeConditions: { min_soil_temp: 12 },
          dueDay: 1,
          dueYearIndex: 0,
        }),
      ],
      clock: clockAt(6, 'morning'),
    };
    const observation = buildObservation(state);
    const row = observation.carryover?.orders.find(
      (entry) => entry.id === 'WO-OBS',
    );
    expect(row?.pausedDays).toBe(5);
    expect(row?.machineHoldRemainingDays).toBe(1);
    expect(row?.machineReleased).toBe(false);
    expect(row?.resumeConditions).toEqual({ min_soil_temp: 12 });
    // day 6 with dueDay 1 is 5 days overdue, leaving 16 of the 21-day horizon.
    expect(row?.overdueDays).toBe(5);
    expect(row?.daysUntilOverdueCancel).toBe(OVERDUE_AUTO_CANCEL_DAYS - 5);

    const stale = buildObservation({
      ...state,
      clock: clockAt(7, 'morning'),
    });
    const staleRow = stale.carryover?.orders.find(
      (entry) => entry.id === 'WO-OBS',
    );
    expect(staleRow?.pausedDays).toBe(6);
    expect(staleRow?.machineHoldRemainingDays).toBe(0);
    expect(staleRow?.machineReleased).toBe(true);
  });

  test('get_night_resume_plan reports an operator pause as held, matching the Night pass', async () => {
    const run = await createRun({ seed: '1' });
    const state: FarmState = {
      ...run.state,
      workOrders: [
        seedOrder({
          id: 'WO-OP',
          status: 'paused_operator',
          pausedReason: 'operator',
          pausedDay: 1,
        }),
      ],
      clock: clockAt(2, 'night'),
    };
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const tool = findTool('get_night_resume_plan');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const result = tool.invoke(state, {}, {
      seed: '1',
    } as never);
    const data = result.data as {
      plan: readonly { decision: { action: string; code?: string } }[];
      plannedResumes: number;
    };
    expect(data.plannedResumes).toBe(0);
    expect(data.plan[0]?.decision.action).toBe('hold');
    expect(data.plan[0]?.decision.code).toBe('WORK_ORDER_PAUSED');
  });

  test('work-order observation rows publish paused/overdue day counters', async () => {
    const run = await createRun({ seed: '1' });
    const state: FarmState = {
      ...run.state,
      workOrders: [
        seedOrder({
          id: 'WO-ROW',
          status: 'paused_operator',
          pausedReason: 'operator',
          pausedDay: 1,
          dueDay: 1,
          dueYearIndex: 0,
        }),
      ],
      clock: clockAt(6, 'morning'),
    };
    const observation = buildObservation(state);
    const row = observation.workOrders.find((entry) => entry.id === 'WO-ROW');
    expect(row?.pausedDays).toBe(5);
    expect(row?.overdueDays).toBe(5);
  });

  test('field-work tools accept a due day so the overdue path is reachable', async () => {
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    for (const name of ['start_work_order', 'plant_field', 'harvest_field']) {
      const tool = findTool(name);
      expect(tool).toBeDefined();
      if (tool === undefined) continue;
      const schema = JSON.stringify(tool.inputSchema ?? {});
      expect(schema).toContain('dueDay');
    }
  });

  test('repair capture only persists machine-breakdown pauses', async () => {
    const { pausedWorkOrderIdsForMachine } = await import(
      '../../../src/farmbench/engine/machinery.ts'
    );
    const ids = pausedWorkOrderIdsForMachine(
      [
        {
          id: 'WO-BREAKDOWN',
          machineId: 'M-1',
          status: 'paused_operator',
          pausedReason: 'machine breakdown',
        },
        {
          id: 'WO-DELIBERATE',
          machineId: 'M-1',
          status: 'paused_operator',
          pausedReason: 'operator',
        },
      ],
      'M-1',
    );
    expect(ids).toEqual(['WO-BREAKDOWN']);
  });

  test('set_resume_conditions rejects non-paused orders and advertises a closed schema', async () => {
    const run = await createRun({ seed: '1' });
    const state: FarmState = {
      ...run.state,
      workOrders: [
        seedOrder({ id: 'WO-ACTIVE', status: 'active', pausedDay: null }),
      ],
    };
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const tool = findTool('set_resume_conditions');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const refused = tool.invoke(state, {
      workOrderId: 'WO-ACTIVE',
      conditions: { min_soil_temp: 10 },
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    const schema = JSON.stringify(tool.inputSchema ?? {});
    expect(schema).toContain('smoke_index_max');
    expect(schema).toContain('lightning_clear');
    expect(schema).toContain('min_soil_temp');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(AUTO_CANCEL_PAUSED_DAYS).not.toBeAny();
expectTypeOf(MACHINE_HOLD_DAYS).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(autoResumeDecision).not.toBeAny();
expectTypeOf(autoResumePlan).not.toBeAny();
expectTypeOf(clearResumeConditions).not.toBeAny();
expectTypeOf(createResumeTelemetry).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(isStale).not.toBeAny();
expectTypeOf(nightlyOperatorRelease).not.toBeAny();
expectTypeOf(parseResumeConditions).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(pausedDays).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(predictedClearTick).not.toBeAny();
expectTypeOf(reassignStaleMachine).not.toBeAny();
expectTypeOf(recordIdlePausedHours).not.toBeAny();
expectTypeOf(recordPriorityOverride).not.toBeAny();
expectTypeOf(recordResume).not.toBeAny();
expectTypeOf(releaseStaleMachine).not.toBeAny();
expectTypeOf(reorderWorkOrder).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(resumeConditionsMet).not.toBeAny();
expectTypeOf(setResumeConditions).not.toBeAny();
expectTypeOf(sortPausedOrdersForResume).not.toBeAny();
