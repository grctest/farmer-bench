/** Phase-wake farmer fixes: quiet-hint coherence, observation hint, post-sleep
 * quietDay, 1-day sleep boundary, camelCase horizon guard and schema bounds. */
import { describe, expect, test } from 'bun:test';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  quietDayHint,
} from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

function setState(
  session: ReturnType<typeof createSession>,
  state: FarmState,
): void {
  (session.run as { state: FarmState }).state = state;
}

function quietState(state: FarmState): FarmState {
  return {
    ...state,
    livestock: [],
    inventory: [],
    workOrders: [],
    obligations: [],
    scheduled: [],
  };
}

describe('phase-wake farmer fixes', () => {
  test('quietDayHint rejects critical/high observation alerts but not medium', async () => {
    const run = await createRun({ seed: '1' });
    const state = quietState(run.state);
    expect(quietDayHint(state)).not.toBeNull();
    const high = [
      {
        id: 'reserve:feed:H-001',
        kind: 'finance',
        message: 'feed',
        severity: 'high',
      },
    ] as unknown as Parameters<typeof quietDayHint>[1];
    const medium = [
      {
        id: 'farmplan:unfiled',
        kind: 'event',
        message: 'plan',
        severity: 'medium',
      },
    ] as Parameters<typeof quietDayHint>[1];
    expect(quietDayHint(state, high)).toBeNull();
    expect(quietDayHint(state, medium)).not.toBeNull();
  });

  test('buildObservation publishes quietDayHint only on a quiet morning', async () => {
    const quietRun = await createRun({ seed: '1' });
    const quietObservation = buildObservation(quietState(quietRun.state), {
      catalog: quietRun.catalog,
      seed: '1',
    });
    expect(quietObservation.quietDayHint).toBeDefined();

    const noisyRun = await createRun({ seed: '1' });
    const noisyObservation = buildObservation(noisyRun.state, {
      catalog: noisyRun.catalog,
      seed: '1',
    });
    expect(
      noisyObservation.alerts.some((alert) => alert.severity === 'high'),
    ).toBe(true);
    expect(noisyObservation.quietDayHint).toBeUndefined();
  });

  test('wake_in_days: 1 simulates a full day instead of advancing one phase', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const result = await invokeTool(session, 'end_phase', {
      wake_in_days: 1,
      interrupt: 'none',
    });
    expect(result.code).toBe('OK');
    const sleep = (result.data as { sleep?: Record<string, unknown> }).sleep;
    expect(sleep?.['requestedDays']).toBe(1);
    expect(sleep?.['simulatedDays']).toBe(1);
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.run.state.clock.day).toBe(2);
  }, 120_000);

  test('sleep.quietDay reports the post-sleep state and refreshes the morning hint', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const base = quietState(run.state);
    setState(session, {
      ...base,
      obligations: [
        {
          id: 'OB-1',
          kind: 'test',
          dueDay: 6,
          dueYearIndex: 0,
          amountCents: 100,
        } as unknown as FarmState['obligations'][number],
      ],
    });
    expect(quietDayHint(session.run.state)).not.toBeNull();
    const result = await invokeTool(session, 'end_phase', {
      wake_in_days: 2,
      interrupt: 'none',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      sleep?: Record<string, unknown>;
      quiet_day_hint?: string;
    };
    expect(data.sleep?.['simulatedDays']).toBe(2);
    expect(session.run.state.clock.day).toBe(3);
    expect(quietDayHint(session.run.state)).toBeNull();
    expect(data.sleep?.['quietDay']).toBe(false);
    expect(data.quiet_day_hint).toBeUndefined();
  }, 120_000);

  test('camelCase wakeInDays is clamped by the horizon guard, not rejected', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run, undefined, undefined, {
      horizonEndAbsoluteDay: absoluteRunDay(0, 2),
    });
    setState(session, {
      ...session.run.state,
      clock: clockAtTick(6),
    });
    const result = await invokeTool(session, 'end_phase', {
      wakeInDays: 2,
      interrupt: 'none',
    });
    expect(result.code).toBe('OK');
    const sleep = (result.data as { sleep?: Record<string, unknown> }).sleep;
    expect(sleep?.['clampedToDays']).toBe(0);
    expect(sleep?.['simulatedDays']).toBe(0);
  }, 120_000);

  test('end_phase schema constrains wake_in_days and interrupt', () => {
    const tool = TOOL_REGISTRY.find((entry) => entry.name === 'end_phase');
    const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    expect(properties['wake_in_days']?.['type']).toBe('integer');
    expect(properties['wake_in_days']?.['minimum']).toBe(1);
    expect(properties['wake_in_days']?.['maximum']).toBe(30);
    expect(properties['interrupt']?.['enum']).toEqual(['critical', 'none']);
  });
});
