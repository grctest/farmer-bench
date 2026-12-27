import { describe, expect, test } from 'bun:test';
import { machineChoices, machinePlan } from '../src/game/machine-plan.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#machine-plan]]
function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'repair-machine',
    verb: 'market',
    label: 'Repair equipment',
    description: 'Fix a machine.',
    toolName: 'repair_machine',
    available: true,
    propertyKeys: ['machine_id'],
    suggestedValues: {},
    targets: [],
    inputs: [],
    ...overrides,
  } as GameActionView;
}

describe('machine plan', () => {
  test('maps machine context entries', () => {
    const machines = machineChoices([
      {
        machineId: 'M-1',
        name: 'Tractor',
        condition: 42,
        outOfService: true,
        repairTimeDays: 3,
      },
    ]);
    expect(machines[0]).toEqual({
      id: 'M-1',
      name: 'Tractor',
      condition: 42,
      outOfService: true,
      repairTimeDays: 3,
    });
  });

  test('warns about critical condition and out-of-service machines', () => {
    const plan = machinePlan(
      { id: 'M-1', condition: 20, outOfService: true },
      action({}),
    );
    expect(plan.warnings.join(' ')).toContain('critical');
    expect(plan.warnings.join(' ')).toContain('Out of service');
    expect(plan.nextStep).toContain('Repair');
    expect(plan.lines.find((line) => line.label === 'Condition')?.tone).toBe(
      'danger',
    );
  });

  test('warns before selling and before an unnecessary repair', () => {
    const sell = machinePlan(
      { id: 'M-1', condition: 90 },
      action({ id: 'sell-machine', toolName: 'sell_machine', label: 'Sell' }),
    );
    expect(sell.warnings.join(' ')).toContain('resale');
    const repair = machinePlan({ id: 'M-1', condition: 90 }, action({}));
    expect(repair.warnings.join(' ')).toContain('already high');
    expect(repair.nextStep).toContain('service');
  });

  test('is quiet without a machine', () => {
    const plan = machinePlan(undefined, undefined);
    expect(plan.lines).toEqual([]);
    expect(plan.nextStep).toBeUndefined();
  });

  test('shows the published repair deal with condition before and after', () => {
    const [machine] = machineChoices([
      {
        machineId: 'M-1',
        condition: 40,
        repairOptions: [
          {
            vendor: 'yard',
            express: false,
            totalCents: 12_500,
            days: 2,
            conditionAfter: 82,
            netNavCents: 90_000,
          },
          {
            vendor: 'dealer',
            express: true,
            totalCents: 20_000,
            days: 1,
            conditionAfter: 86,
          },
        ],
      },
    ]);
    expect(machine?.repairOptions?.[0]).toEqual({
      vendor: 'yard',
      totalCents: 12_500,
      days: 2,
      conditionAfter: 82,
      netNavCents: 90_000,
    });
    const plan = machinePlan(machine, action({}));
    const deal = plan.lines.find((line) =>
      line.label.startsWith('Repair deal'),
    );
    expect(deal?.value).toContain('$125.00');
    expect(deal?.value).toContain('condition 40% → 82%');
    expect(plan.warnings.join(' ')).toContain('Residual');
  });
});
