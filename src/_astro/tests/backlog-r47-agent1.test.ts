/** Round-47: farm plan variance publishes when the desk slice carries it. */
import { describe, expect, test } from 'bun:test';
import type { FarmPlanDeskView } from '../src/game/desk-views.ts';
import { farmPlanSummary } from '../src/game/farm-plan-panel.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r47-agent1]]
function plan(overrides: Partial<FarmPlanDeskView> = {}): FarmPlanDeskView {
  return {
    id: 'FARMPLAN-0-1',
    yearIndex: 0,
    filedYearIndex: 0,
    filedDay: 12,
    plannedRevenueCents: 25_000_000,
    plannedExpenseCents: 18_000_000,
    capitalIntentCents: 2_500_000,
    acreageByEnterprise: [],
    enablingTool: 'get_farm_plan_status',
    varianceEnablingTool: 'get_farm_plan_variance',
    ...overrides,
  };
}

describe('farm plan variance readout', () => {
  test('publishes engine actuals and variance rows when present', () => {
    const summary = farmPlanSummary(
      plan({
        actualRevenueCents: 26_000_000,
        actualExpenseCents: 17_500_000,
        revenueVarianceCents: 1_000_000,
        expenseVarianceCents: -500_000,
        marginVarianceCents: 1_500_000,
      }),
    );
    expect(summary?.variancePublished).toBe(true);
    expect(summary?.varianceRows.map((row) => row.label)).toEqual([
      'Actual revenue',
      'Actual expense',
      'Revenue variance',
      'Expense variance',
      'Margin variance',
    ]);
    expect(summary?.varianceRows[2]?.value).toContain('+');
    expect(summary?.varianceRows[3]?.value).toContain('-');
  });

  test('stays unpublished when the slice carries no variance', () => {
    const summary = farmPlanSummary(plan());
    expect(summary?.variancePublished).toBe(false);
    expect(summary?.varianceRows).toEqual([]);
  });
});
