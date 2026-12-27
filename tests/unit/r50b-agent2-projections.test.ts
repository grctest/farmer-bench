/** Round-50b agent-2 sweep: repair-machine action preview lines. */
import { describe, expect, test } from 'bun:test';
import { actionSummaryLines } from '../../src/_astro/src/game/action-summary.ts';

describe('repair machine preview', () => {
  test('shows condition, resale, downtime and out-of-service state for the target', () => {
    const machine = {
      machineId: 'M-1',
      name: 'Tractor',
      condition: 30,
      resaleValueCents: 2_500_000,
      repairTimeDays: 2,
      outOfService: true,
    };
    const action = {
      id: 'repair-machine',
      verb: 'market',
      label: 'Repair equipment',
      toolName: 'repair_machine',
      readOnly: false,
      available: true,
      description: '',
      targets: [],
    };
    const lines = actionSummaryLines({
      action: action as never,
      choice: { id: action.id, values: {}, targetId: 'M-1' } as never,
      context: { machines: [machine] } as never,
    });
    expect(lines.find((line) => line.label === 'Condition')?.value).toBe('30%');
    expect(lines.find((line) => line.label === 'Resale value')?.value).toBe(
      '$25,000.00',
    );
    expect(lines.find((line) => line.label === 'Downtime')?.value).toBe(
      '2 days',
    );
    expect(lines.find((line) => line.label === 'State')?.value).toBe(
      'out of service',
    );
  });
});
