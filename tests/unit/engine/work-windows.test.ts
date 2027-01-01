/** Work windows: seeded smoke/lightning flags and consolidated assessment. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWorkWindowNight,
  assessWorkWindow,
  enableWorkWindows,
  workWindowAlerts,
  workWindowForDay,
} from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'window-tests';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[weather#Work windows]]
// @lat: [[unit-engine#Weather work windows]]
describe('weather work windows', () => {
  test('flags are deterministic by seed and day', () => {
    expect(workWindowForDay(SEED, 0, 100)).toEqual(
      workWindowForDay(SEED, 0, 100),
    );
    expect(workWindowForDay(SEED, 0, 100).smokeIndex).toBeGreaterThanOrEqual(0);
    expect(workWindowForDay(SEED, 0, 100).smokeIndex).toBeLessThanOrEqual(100);
  });

  test('flags vary by year index for the same seed and day', () => {
    expect(workWindowForDay(SEED, 0, 100)).not.toEqual(
      workWindowForDay(SEED, 1, 100),
    );
  });

  test('absent seam yields open windows without reasons', async () => {
    const state = await base();
    const windows = assessWorkWindow(state, true);
    expect(windows.spray.status).toBe('open');
    expect(windows.outdoor.status).toBe('open');
    expect(workWindowAlerts(state)).toHaveLength(0);
  });

  test('night pass caches flags and assessments reflect them', async () => {
    const state = await base();
    const next = advanceWorkWindowNight(
      enableWorkWindows(state),
      state.clock,
      SEED,
    );
    const expectedDay = state.clock.day === 365 ? 1 : state.clock.day + 1;
    expect(next.extendedSystems?.workWindow?.today.day).toBe(expectedDay);
    expect(next).not.toBe(state);
    const windows = assessWorkWindow(next, true);
    expect(['open', 'marginal', 'closed']).toContain(windows.spray.status);
    expect(() => buildObservation(next)).not.toThrow();
  });

  test('trafficability closes outdoor work independently of smoke', async () => {
    const state = await base();
    expect(assessWorkWindow(state, false).outdoor.status).toBe('closed');
    expect(assessWorkWindow(state, false).outdoor.reasons).toContain(
      'trafficability',
    );
  });

  test('work window tool is reachable', async () => {
    const run = await createRun({ seed: 'window-tools' });
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
    });
    expect(result.code).toBe('OK');
  });

  test('fresh session reads the seeded day-1 flags without a first tick', async () => {
    const run = await createRun({ seed: '1' });
    const expected = workWindowForDay('1', 0, 1);
    expect(run.state.extendedSystems?.workWindow?.today).toEqual(expected);
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
    });
    expect((result.data as { smokeIndex?: number | null }).smokeIndex).toBe(
      expected.smokeIndex,
    );
  });

  test('assessWorkWindow folds a live wildfire-smoke event by default', async () => {
    const starting = await base();
    const state: FarmState = {
      ...starting,
      clock: { ...starting.clock, ticks: 100 },
      extendedSystems: {
        ...starting.extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: starting.clock.day,
            smokeIndex: 1,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
      events: [
        {
          id: 'EV-SMOKE',
          eventId: 'wildfire_smoke',
          name: 'Wildfire smoke',
          yearIndex: 0,
          day: starting.clock.day,
          phase: starting.clock.phase,
          startTick: 0,
          expiresAtTick: 101,
          severity: 'medium',
          affectedSystems: ['weather', 'apiary'],
        },
      ],
    };
    expect(assessWorkWindow(state, true).spray.code).toBe('SMOKE_RESTRICTED');
    expect(
      workWindowAlerts(state).some((a) => a.id === 'workwindow:smoke'),
    ).toBe(true);
  });

  test('marginal smoke emits a low-severity advisory alert', async () => {
    const starting = await base();
    const state: FarmState = {
      ...starting,
      extendedSystems: {
        ...starting.extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: starting.clock.day,
            smokeIndex: 45,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
      events: [],
    };
    const alert = workWindowAlerts(state).find(
      (a) => a.id === 'workwindow:smoke_advisory',
    );
    expect(alert?.severity).toBe('low');
  });

  test('manage_work_windows read publishes thresholds and lightning probability', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
    });
    const data = result.data as Record<string, unknown>;
    expect(data.smokeRestrictIndex).toBe(55);
    expect(typeof data.smokeMarginalIndex).toBe('number');
    expect(typeof data.lightningProbability).toBe('number');
    expect(typeof data.restartDelayHours).toBe('number');
  });

  test('forecast overlays an active wildfire smoke event', async () => {
    const run = await createRun({ seed: '1' });
    const state = run.state as FarmState;
    const smoked: FarmState = {
      ...state,
      clock: { ...state.clock, ticks: 100 },
      events: [
        {
          id: 'EV-SMOKE',
          eventId: 'wildfire_smoke',
          name: 'Wildfire smoke',
          yearIndex: 0,
          day: state.clock.day,
          phase: state.clock.phase,
          startTick: 0,
          expiresAtTick: 101,
          severity: 'medium',
          affectedSystems: ['weather', 'apiary'],
        },
      ],
    };
    const observation = buildObservation(smoked, { seed: '1' });
    expect(observation.weather?.workWindowForecast?.[0]?.spray.code).toBe(
      'SMOKE_RESTRICTED',
    );
  });

  test('plant_field and fertilise_field refuse a closed outdoor window', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const state = session.run.state as FarmState;
    const today = state.extendedSystems?.workWindow?.today;
    if (today === undefined) throw new Error('missing seam');
    session.run = {
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          workWindow: {
            today: { ...today, smokeIndex: 80, lightningWindow: false },
          },
        },
      },
    };
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const plant = await invokeTool(session, 'plant_field', {
      field_id: fieldId,
      crop_id: 'corn',
      seed_units: 1000,
      trafficOverride: true,
    });
    expect(plant.code).toBe('SMOKE_RESTRICTED');
    const fertilise = await invokeTool(session, 'fertilise_field', {
      field_id: fieldId,
      product_id: 'urea',
      rate_lb_ac: 100,
      trafficOverride: true,
    });
    expect(fertilise.code).toBe('SMOKE_RESTRICTED');
  });

  test('pause_work_order derives a weather pause from a weather reason', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const state = session.run.state as FarmState;
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const pauseOrder = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-PAUSE-1',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan: { ...plan, areaRateAcH: 0.01 },
          priority: 1,
          createdTick: 0,
          machineId: machine.machineId,
          operatorId: 'W-owner',
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    session.run = {
      ...session.run,
      state: { ...state, workOrders: [pauseOrder] },
    };
    const result = await invokeTool(session, 'pause_work_order', {
      work_order_id: 'WO-PAUSE-1',
      reason: 'weather',
    });
    expect((result.data as { status?: string }).status).toBe('paused_weather');
  });

  test('pause_work_order honours an explicit paused_kind argument', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const state = session.run.state as FarmState;
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const pauseOrder = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-PAUSE-2',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan: { ...plan, areaRateAcH: 0.01 },
          priority: 1,
          createdTick: 0,
          machineId: machine.machineId,
          operatorId: 'W-owner',
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    session.run = {
      ...session.run,
      state: { ...state, workOrders: [pauseOrder] },
    };
    const result = await invokeTool(session, 'pause_work_order', {
      work_order_id: 'WO-PAUSE-2',
      reason: 'weather',
      paused_kind: 'zone_blocked',
    });
    expect((result.data as { status?: string }).status).toBe(
      'paused_zone_blocked',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(workWindowForDay).not.toBeAny();
expectTypeOf(assessWorkWindow).not.toBeAny();
