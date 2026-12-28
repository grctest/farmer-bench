/** Round-369b agent-2 sweep: the wake card rows carry source, severity, day and the enabling action. */
import { describe, expect, test } from 'bun:test';
import { wakeAlertRows } from '../src/game/wake-card.ts';

describe('wake card alert rows', () => {
  test('keeps the alert fields a player needs after waking', () => {
    const rows = wakeAlertRows(
      [
        {
          id: 'a1',
          kind: 'weather',
          message: 'Frost warning',
          severity: 'high',
          day: 7,
          enablingTool: 'scout_field',
        },
      ],
      9,
    );
    expect(rows).toEqual([
      {
        id: 'a1',
        message: 'Frost warning',
        source: 'weather',
        severity: 'high',
        day: 7,
        enablingTool: 'scout_field',
      },
    ]);
  });

  test('falls back to the wake day and drops malformed alerts', () => {
    const rows = wakeAlertRows(
      [{ id: 'a2', kind: 'market' }, null, {}, { id: '' }],
      12,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.day).toBe(12);
    expect(rows[0]?.source).toBe('market');
  });
});
