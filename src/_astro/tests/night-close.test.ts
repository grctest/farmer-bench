import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { nightCloseRows } from '../src/components/game/day-recap-dialog.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#night-close]]
describe('night close rows', () => {
  test('keeps the engine order and blocks on unreviewed critical delegation', () => {
    const rows = nightCloseRows({
      reviewBacklog: { criticalUnreviewed: 2, taskIds: ['T-1', 'T-2'] },
    } as unknown as TurnContext);
    expect(rows.map((row) => row.label)).toEqual([
      'Delegation review',
      'Worker performance',
      'Finance close',
      'Payroll',
    ]);
    expect(rows[0]).toMatchObject({
      state: 'blocked',
      tool: 'get_task_queue',
    });
    expect(rows[0]?.detail).toContain('2 critical');
    expect(rows[1]?.state).toBe('not published');
    expect(rows[2]?.state).toBe('waiting');
    expect(rows[3]?.state).toBe('not published');
  });

  test('reads the settled day result and automation executions', () => {
    const rows = nightCloseRows({
      nightClose: {
        yearIndex: 0,
        day: 4,
        postingCount: 2,
        revenueCents: 50_000,
        expensesCents: 12_000,
        netCents: 38_000,
        events: [],
        notices: [],
        completedWorkOrders: [],
      },
      desks: {
        infrastructure: {
          automation: {
            assets: [],
            lastNight: {
              day: 4,
              yearIndex: 0,
              executions: [
                { ruleId: 'asset:auto-1', kind: 'irrigation', applied: true },
                {
                  ruleId: 'asset:auto-2',
                  kind: 'feeder',
                  applied: false,
                  reason: 'no feed',
                },
              ],
            },
          },
        },
      },
    } as unknown as TurnContext);
    expect(rows[0]?.state).toBe('done');
    expect(rows[1]?.state).toBe('not published');
    expect(rows[2]?.state).toBe('done');
    expect(rows[2]?.detail).toContain('Day 4');
  });

  test('renders nothing without a context', () => {
    expect(nightCloseRows(undefined)).toEqual([]);
  });
});
