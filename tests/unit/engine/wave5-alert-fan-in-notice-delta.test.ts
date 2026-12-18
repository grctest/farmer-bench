/** Wave 5 observation fixes: cross-feed alert merge and notice delta reconciliation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  type ObservationDelta,
  observationDelta,
} from '../../../src/farmbench/engine/observe.ts';
import type { NoticeState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#p0-observation-pipeline]]

const passiveNotices = (count: number, offset = 0): NoticeState[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `N-W5-${String(offset + index).padStart(4, '0')}`,
    day: ((offset + index) % 365) + 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: 'ROUTINE_EVENT',
    message: `notice ${offset + index}`,
  }));

describe('final alert fan-in', () => {
  test('a grid outage reported by two feeds keeps one highest-severity row', async () => {
    const run = await createRun({ seed: 'w5-alert-fan-in' });
    const base = run.state;
    const outage = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 50,
          autoTransfer: true,
          outageDaysRemaining: 3,
          cause: 'storm',
        },
      },
    } as FarmState;
    const observation = buildObservation(outage);
    const rows = observation.alerts.filter(
      (alert) => alert.id === 'power:outage',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.severity).toBe('high');
    const ids = observation.alerts.map((alert) => alert.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('notice delta reconciliation', () => {
  test('cap rotation from zero dropped notices publishes the dropped delta', async () => {
    const run = await createRun({ seed: 'w5-notice-delta' });
    const base = run.state;
    const before = buildObservation({
      ...base,
      notices: passiveNotices(100),
    } as FarmState);
    const after = buildObservation({
      ...base,
      notices: passiveNotices(101),
    } as FarmState);
    expect(before.noticesDropped).toBeUndefined();
    expect(after.noticesDropped).toBe(1);
    const delta = observationDelta(before, after) as ObservationDelta;
    const added = delta.changes?.notices?.added.length ?? 0;
    const removed = delta.changes?.notices?.removedIds.length ?? 0;
    expect(delta.noticesDroppedDelta).toBe(1);
    expect(delta.noticeCountDelta).toBe(
      added - removed + (delta.noticesDroppedDelta ?? 0),
    );
  });

  test('returning under the cap publishes the negative dropped delta', async () => {
    const run = await createRun({ seed: 'w5-notice-delta' });
    const base = run.state;
    const before = buildObservation({
      ...base,
      notices: passiveNotices(101),
    } as FarmState);
    const after = buildObservation({
      ...base,
      notices: passiveNotices(100),
    } as FarmState);
    expect(before.noticesDropped).toBe(1);
    expect(after.noticesDropped).toBeUndefined();
    const delta = observationDelta(before, after) as ObservationDelta;
    const added = delta.changes?.notices?.added.length ?? 0;
    const removed = delta.changes?.notices?.removedIds.length ?? 0;
    expect(delta.noticesDroppedDelta).toBe(-1);
    expect(delta.noticeCountDelta).toBe(
      added - removed + (delta.noticesDroppedDelta ?? 0),
    );
  });

  test('a rotation that keeps the dropped count publishes an explicit zero', async () => {
    const run = await createRun({ seed: 'w5-notice-delta' });
    const base = run.state;
    const before = buildObservation({
      ...base,
      notices: passiveNotices(101),
    } as FarmState);
    const after = buildObservation({
      ...base,
      notices: passiveNotices(101, 1),
    } as FarmState);
    expect(before.noticesDropped).toBe(1);
    expect(after.noticesDropped).toBe(1);
    const delta = observationDelta(before, after) as ObservationDelta;
    expect('noticesDroppedDelta' in delta).toBe(true);
    expect(delta.noticesDroppedDelta).toBe(0);
    expect(delta.noticeCountDelta).toBeUndefined();
  });
});
