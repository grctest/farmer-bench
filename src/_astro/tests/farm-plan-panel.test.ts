import { describe, expect, test } from 'bun:test';
import type { FarmPlanDeskView } from '../src/game/desk-views.ts';
import {
  FARM_PLAN_VARIANCE_UNPUBLISHED,
  farmPlanSummary,
} from '../src/game/farm-plan-panel.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#farm-plan-panel]]
function view(overrides: Partial<FarmPlanDeskView> = {}): FarmPlanDeskView {
  return {
    id: 'FARMPLAN-0-1',
    yearIndex: 0,
    filedYearIndex: 0,
    filedDay: 12,
    plannedRevenueCents: 25_000_000,
    plannedExpenseCents: 18_000_000,
    capitalIntentCents: 2_500_000,
    acreageByEnterprise: [
      { enterpriseId: 'bees', acres: 4 },
      { enterpriseId: 'cashCrop', acres: 120.5 },
    ],
    enablingTool: 'get_farm_plan_status',
    varianceEnablingTool: 'get_farm_plan_variance',
    ...overrides,
  };
}

describe('farmPlanSummary', () => {
  test('is absent when no plan is filed', () => {
    expect(farmPlanSummary(undefined)).toBeUndefined();
  });

  test('labels the original filing and totals the planned acreage', () => {
    const summary = farmPlanSummary(view());
    expect(summary?.planYear).toBe('Y1');
    expect(summary?.filed).toBe('Filed day 12');
    expect(summary?.version).toBe('Original filing');
    expect(summary?.versionTone).toBe('original');
    expect(summary?.totalAcres).toBe('124.5 ac');
    expect(summary?.acreageRows).toEqual([
      { enterprise: 'Bees', acres: '4 ac' },
      { enterprise: 'Cash Crop', acres: '120.5 ac' },
    ]);
    expect(summary?.rows.map((row) => row.label)).toEqual([
      'Revenue intent',
      'Expense intent',
      'Capital intent',
    ]);
  });

  test('names the revision and the plan it supersedes', () => {
    const summary = farmPlanSummary(
      view({ revision: 2, supersedes: 'FARMPLAN-0-1' }),
    );
    expect(summary?.versionTone).toBe('revised');
    expect(summary?.version).toBe(
      'Revision 2 · supersedes FARMPLAN-0-1',
    );
  });

  test('marks the variance readout not published instead of inventing it', () => {
    const summary = farmPlanSummary(view());
    expect(summary?.variancePublished).toBe(false);
    expect(summary?.varianceNote).toBe(FARM_PLAN_VARIANCE_UNPUBLISHED);
  });
});
