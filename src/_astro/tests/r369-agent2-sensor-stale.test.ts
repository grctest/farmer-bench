/** Round-369 agent-2 sweep: stale sensor readings are flagged with their age. */
import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import { sensorRows } from '../src/game/sensor-plan.ts';

function records(day: number): EntityRecordView[] {
  return [
    {
      id: 'S-1',
      kind: 'sensor',
      fields: { lastReadDay: day },
    },
  ] as unknown as EntityRecordView[];
}

describe('sensor stale trust state', () => {
  test('flags an old last read as stale with its age', () => {
    const rows = sensorRows(records(5), { yearIndex: 0, day: 20 });
    expect(rows[0]?.readAgeDays).toBe(15);
    expect(rows[0]?.stale).toBe(true);
  });

  test('leaves a fresh read unflagged', () => {
    const rows = sensorRows(records(18), { yearIndex: 0, day: 20 });
    expect(rows[0]?.readAgeDays).toBe(2);
    expect(rows[0]?.stale).toBeUndefined();
  });
});
