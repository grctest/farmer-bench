/** Paused-order carryover: paused work orders resume with accrued costs and contractor rebooking. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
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
  parseResumeConditions,
  pausedDays,
  predictedClearTick,
  reassignStaleMachine,
  recordIdlePausedHours,
  recordPriorityOverride,
  recordResume,
  releaseStaleMachine,
  reorderWorkOrder,
  resumeConditionsMet,
  setResumeConditions,
  sortPausedOrdersForResume,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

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
      sunkCostPerAcre: 100,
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

  test('the 21-day cap and a closed window cancel with the sunk cost booked', () => {
    const pausedOrder = paused('e', 'weather', 10, { acres: 40 });
    const overCap = autoResumeDecision(pausedOrder, {
      currentDay: 10 + AUTO_CANCEL_PAUSED_DAYS + 1,
      windowOpen: true,
      operatorAvailable: true,
      sunkCostPerAcre: 250,
    });
    expect(overCap).toEqual({
      action: 'cancel',
      code: 'WEATHER_WINDOW_CLOSED',
      reason: `paused ${AUTO_CANCEL_PAUSED_DAYS + 1} days, past the ${AUTO_CANCEL_PAUSED_DAYS}-day cap`,
      sunkCostCents: 40 * 250,
    });

    const windowClosed = autoResumeDecision(pausedOrder, {
      currentDay: 11,
      windowOpen: false,
      operatorAvailable: true,
      sunkCostPerAcre: 250,
    });
    expect(windowClosed.action).toBe('cancel');
    if (windowClosed.action === 'cancel') {
      expect(windowClosed.code).toBe('WEATHER_WINDOW_CLOSED');
      expect(windowClosed.sunkCostCents).toBe(10_000);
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
      code: 'FIELD_NOT_TRAFFICABLE',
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
  });

  test('the reorder tool reports the resulting resume queue', async () => {
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const { createRun } = await import(
      '../../../src/farmbench/engine/facade.ts'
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
