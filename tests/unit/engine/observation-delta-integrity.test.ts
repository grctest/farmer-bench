/** Observation delta integrity: discoverability, telemetry parity, cap reconciliation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  type ObservationDelta,
  observationDelta,
} from '../../../src/farmbench/engine/observe.ts';
import type { NoticeState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { invokeDirectTool } from '../../../src/farmbench/runner/scripted.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#p0-observation-pipeline]]
const syntheticNotices = (count: number, offset = 0): NoticeState[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `N-${String(index + offset + 1).padStart(3, '0')}`,
    day: 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: 'CAP_PROBE',
    message: `synthetic notice ${index + 1}`,
  }));

describe('get_observation delta contract discovery', () => {
  test('the published schema advertises mode full|delta and the description names delta', async () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_observation',
    );
    const properties = (
      schema?.inputSchema as {
        properties?: Record<string, unknown>;
      }
    )?.properties;
    expect(properties?.['mode']).toMatchObject({
      type: 'string',
      enum: ['full', 'delta'],
    });
    expect(schema?.description).toContain('mode: "delta"');

    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const bogus = await invokeTool(session, 'get_observation', {
      mode: 'bogus',
    });
    expect(bogus.ok).toBe(false);
    expect(bogus.code).toBe('VALIDATION_ERROR');
  });
});

describe('delta telemetry parity', () => {
  test('delta carries rounds, stateHash and navBasis from the projected full view', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'get_observation', {});
    await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 400,
    });
    const delta = await invokeTool(session, 'get_observation', {
      mode: 'delta',
    });
    expect(delta.ok).toBe(true);
    const data = delta.data as Record<string, unknown>;
    expect(data['rounds']).toMatchObject({ phase: 'morning' });
    expect(typeof data['stateHash']).toBe('string');
    expect(['holding', 'forced']).toContain(data['navBasis'] as string);
    expect('fromTick' in data).toBe(true);
  });
});

describe('capped notice delta reconciliation', () => {
  test('append hidden by the cap still surfaces the added notice id', async () => {
    const run = await createRun({ seed: 'w6-cap-append' });
    const base = run.state;
    const before = buildObservation({
      ...base,
      notices: syntheticNotices(105),
    } as FarmState);
    const after = buildObservation({
      ...base,
      notices: [
        ...syntheticNotices(105),
        {
          id: 'N-106',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'CAP_PROBE',
          message: 'appended notice',
        },
      ],
    } as FarmState);
    const delta = observationDelta(before, after) as ObservationDelta;
    expect(delta.noticeCountDelta).toBe(1);
    expect(delta.noticesDroppedDelta).toBe(1);
    expect(delta.noticesAddedBeyondCap?.map((notice) => notice.id)).toEqual([
      'N-106',
    ]);
    expect(delta.changes?.notices).toBeUndefined();
    expect(delta.noticesEvictedIds).toBeUndefined();
  });

  test('prepend evicts a persisted notice without calling it resolved', async () => {
    const run = await createRun({ seed: 'w6-cap-prepend' });
    const base = run.state;
    const before = buildObservation({
      ...base,
      notices: syntheticNotices(105),
    } as FarmState);
    const after = buildObservation({
      ...base,
      notices: [
        {
          id: 'A-000',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'CAP_PROBE',
          message: 'prepended notice',
        },
        ...syntheticNotices(105),
      ],
    } as FarmState);
    const delta = observationDelta(before, after) as ObservationDelta;
    expect(delta.noticeCountDelta).toBe(1);
    expect(delta.noticesEvictedDelta).toBe(1);
    expect(delta.noticesEvictedIds).toEqual(['N-100']);
    expect(delta.changes?.notices?.added.map((notice) => notice.id)).toEqual([
      'A-000',
    ]);
    expect(delta.changes?.notices?.removedIds).toEqual([]);
    expect(delta.changes?.notices?.evictedIds).toEqual(['N-100']);
    const added = delta.changes?.notices?.added.length ?? 0;
    const removed = delta.changes?.notices?.removedIds.length ?? 0;
    const evicted = delta.changes?.notices?.evictedIds?.length ?? 0;
    expect(delta.noticeCountDelta).toBe(
      added - removed - evicted + (delta.noticesDroppedDelta ?? 0),
    );
  });

  test('the dispatcher route preserves full-notice metadata across the round telemetry wrap', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const state = sessionState(session) as FarmState;
    (session.run as { state: FarmState }).state = {
      ...state,
      notices: syntheticNotices(105),
    } as FarmState;
    await invokeTool(session, 'get_observation', {});
    const current = session.run.state;
    (session.run as { state: FarmState }).state = {
      ...current,
      notices: [
        ...current.notices,
        {
          id: 'N-106',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'CAP_PROBE',
          message: 'appended notice',
        },
      ],
    } as FarmState;
    const delta = await invokeTool(session, 'get_observation', {
      mode: 'delta',
    });
    expect(delta.ok).toBe(true);
    const data = delta.data as ObservationDelta;
    expect(data.noticesAddedBeyondCap?.map((notice) => notice.id)).toEqual([
      'N-106',
    ]);
  });
});

describe('absent finance readings', () => {
  test('missing NAV is distinguished from unchanged NAV', async () => {
    const run = await createRun({ seed: 'w6-nav' });
    const base = buildObservation(run.state);
    const withoutNav = {
      ...base,
      finance: { ...base.finance, navCents: undefined },
    } as unknown as typeof base;
    const delta = observationDelta(base, withoutNav) as ObservationDelta;
    expect(delta.financeDelta).toEqual({ navCents: null });
    const unchanged = observationDelta(base, base) as ObservationDelta;
    expect(unchanged.financeDelta).toBeUndefined();
  });
});

describe('scripted direct route delta mode', () => {
  test('invokeDirectTool forwards mode:delta to the session-context delta path', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const baseline = invokeDirectTool(session, 'get_observation', {});
    expect(baseline.ok).toBe(true);
    invokeDirectTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 400,
    });
    const delta = invokeDirectTool(session, 'get_observation', {
      mode: 'delta',
    });
    expect(delta.ok).toBe(true);
    const data = delta.data as ObservationDelta;
    expect('tick' in data).toBe(false);
    expect(data.financeDelta?.cashCents).toBeLessThan(0);
  });
});
