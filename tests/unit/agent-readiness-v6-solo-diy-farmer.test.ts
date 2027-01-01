/** Agent-readiness v6 regressions for the solo do-it-yourself farmer persona. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  OWNER_OPERATOR_BANDS,
  ownerDailyHourCeiling,
} from '../../src/farmbench/engine/labor.ts';
import {
  createLaborSystem,
  ownerHoursStatusForState,
} from '../../src/farmbench/engine/labor-system.ts';
import { ADVICE_OWNER_HOURS_PER_DAY } from '../../src/farmbench/engine/market-advice.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { autoResumeDecision } from '../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { ownerStatusPayload } from '../../src/farmbench/engine/wellbeing-system.ts';
import { MAX_OWNER_WORK_HOURS_PER_DAY } from '../../src/farmbench/tools/registry/info-common.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

function startingState(): FarmState {
  return buildStartingState(catalog);
}

function activeOrder(id: string, operatorId: string) {
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'till',
        fieldId: 'F-001',
        acres: 40,
        plan,
        createdTick: 0,
      }),
      'M-001',
      operatorId,
    ),
    0,
  );
}

function withWellbeingHours(state: FarmState, hours: number): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) throw new TypeError('missing wellbeing seam');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: { ...wellbeing, workedHoursToday: hours },
    },
  };
}

// @lat: [[unit#Unit test suite#agent-readiness-v6-solo-diy-farmer]]
describe('v6 solo DIY farmer findings', () => {
  test('SOLO-02 get_owner_status publishes the owner hour band', () => {
    const tool = findTool('get_owner_status');
    if (tool === undefined) throw new TypeError('get_owner_status missing');
    const state = startingState();
    const result = tool.invoke(state, {}, { seed: 'solo-02' });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const hours = ownerHoursStatusForState(state);
    expect(data['ownerHoursCap']).toBe(12);
    expect(data['ownerHoursBudget']).toBe(10);
    expect(data['ownerHoursUsed']).toBe(0);
    expect(data['remainingHours']).toBe(12);
    expect(data['remainingHours']).toBe(hours.remainingHours);
    expect(data['projectedHoursAfterBinding']).toBe(
      hours.projectedHoursAfterBinding,
    );
  });

  test('SOLO-04 paused owner exhaustion alert names owner rest, not crew tools', () => {
    const state = startingState();
    const paused = pauseWorkOrder(
      activeOrder('WO-SOLO-04', 'W-owner'),
      'operator',
      'operator_exhausted',
      state.clock.day,
      state.clock.yearIndex,
    );
    const observed = buildObservation(
      { ...state, workOrders: [paused] },
      { seed: 'solo-04' },
    );
    const alert = (observed.alerts ?? []).find(
      (candidate) => candidate.id === 'work_order:WO-SOLO-04',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('advance_one_day');
    expect(alert?.message).toContain('advance_one_day');
    expect(alert?.message).not.toContain('rest_worker');
    expect(alert?.message).not.toContain('delegate_work_order');

    const workerPaused = pauseWorkOrder(
      activeOrder('WO-SOLO-04-HAND', 'W-hand-1'),
      'operator',
      'operator_exhausted',
      state.clock.day,
      state.clock.yearIndex,
    );
    const workerObserved = buildObservation(
      { ...state, workOrders: [workerPaused] },
      { seed: 'solo-04-hand' },
    );
    const workerAlert = (workerObserved.alerts ?? []).find(
      (candidate) => candidate.id === 'work_order:WO-SOLO-04-HAND',
    );
    expect(workerAlert?.enablingTool).toBe('delegate_work_order');
    expect(workerAlert?.message).toContain('rest_worker');
  });

  test('SOLO-05 owner hours attribute actual field progress, not a flat 2 h', () => {
    const state = startingState();
    const worked = activeOrder('WO-SOLO-05', 'W-owner');
    const progressed = {
      ...worked,
      lastProgressTick: state.clock.ticks,
      lastProgressHours: 5,
    };
    const withOrder: FarmState = {
      ...state,
      workOrders: [progressed],
    };
    const next = createLaborSystem().run(withOrder, {
      completedClock: state.clock,
      seed: 'solo-05',
    });
    expect(next.extendedSystems?.wellbeing?.workedHoursToday).toBe(5);
  });

  test('SOLO-06 auto-cancel books a non-zero sunk cost from the engine producer', () => {
    const state = startingState();
    const paused = pauseWorkOrder(
      activeOrder('WO-SOLO-06', 'W-owner'),
      'weather',
      'agronomic window closed',
      state.clock.day,
      state.clock.yearIndex,
    );
    const order = {
      ...paused,
      progressPct: 50,
      effectData: {
        kind: 'plant_crop' as const,
        cropId: 'corn_early',
        seedSettled: true,
        seedExpenseCents: 40_000,
      },
    };
    const decision = autoResumeDecision(order, {
      currentDay: state.clock.day,
      currentYearIndex: state.clock.yearIndex,
      windowOpen: false,
      operatorAvailable: false,
    });
    expect(decision.action).toBe('cancel');
    if (decision.action === 'cancel') {
      expect(decision.sunkCostCents).toBe(40_000);
    }
  });

  test('SOLO-07 owner hour ceiling is the catalog band across every gate', () => {
    expect(ownerDailyHourCeiling()).toBe(OWNER_OPERATOR_BANDS.maxHoursPerDay);
    expect(ownerDailyHourCeiling()).toBe(12);
    expect(MAX_OWNER_WORK_HOURS_PER_DAY).toBe(12);
    expect(ADVICE_OWNER_HOURS_PER_DAY).toBe(12);

    const tool = findTool('buy_machine');
    if (tool === undefined) throw new TypeError('buy_machine missing');
    const state: FarmState = {
      ...withWellbeingHours(startingState(), 12),
      labour: {
        workers: [
          {
            id: 'W-solo-07-trained',
            role: 'field',
            skill: 0.9,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            certifications: ['equipment_training'],
          },
        ],
        wagesPayableCents: 0,
      },
    };
    const result = tool.invoke(
      state,
      { equipmentId: 'planter_16row', used: true, machineId: 'M-SOLO-07' },
      { seed: 'solo-07', catalog },
    );
    expect(result.code).toBe('OWNER_HOURS_EXCEEDED');
    const data = result.data as Record<string, unknown>;
    expect(data['limitHours']).toBe(12);
    expect(result.state).toBe(state);
  });

  test('SOLO-08 owner status reads the hero-schedule detector', () => {
    const history = [12, 12, 12, 12, 12];
    const overloaded = ownerStatusPayload({
      wellbeing: {
        fatigue: 70,
        sleepDebt: 30,
        stress: 30,
        consecutiveWorkDays: 5,
        workedHoursToday: 12,
      },
      recentDailyHours: history,
      restDaysTaken: 0,
    });
    expect(overloaded.heroSchedule).toBe(true);
    expect(overloaded.ownerWorkCostCents).toBe(0);
    const rested = ownerStatusPayload({
      wellbeing: {
        fatigue: 20,
        sleepDebt: 10,
        stress: 20,
        consecutiveWorkDays: 0,
        workedHoursToday: 0,
      },
      recentDailyHours: history,
      restDaysTaken: 2,
    });
    expect(rested.heroSchedule).toBe(false);
  });

  test('SOLO-01 plant_field schema accepts the scripted trafficOverride flag', () => {
    const tool = findTool('plant_field');
    if (tool === undefined) throw new TypeError('plant_field missing');
    const properties = (
      tool.inputSchema as { properties?: Record<string, unknown> }
    ).properties;
    expect(properties?.['trafficOverride']).toBeDefined();
    expect(properties?.['traffic_override']).toBeDefined();
  });
});
