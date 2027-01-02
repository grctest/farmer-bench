/** Acceptance tests for infrastructure asset construct, weather, overdue and repair fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  addInfrastructureAsset,
  applyFloodAssetExposure,
  applyInfrastructureConstruction,
  applyStructureWeatherDamage,
  infrastructureAssetNavCents,
  infrastructureOverdueDays,
  protectAssetsFromFlood,
  repairInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#asset-fixes-infrastructure]]
const catalog = await loadCatalogBundle();

/** Adds a pump asset with explicit failure stamps for deterministic assertions. */
function seeded(conditionPct = 10, failed = true): FarmState {
  const state = buildStartingState(catalog);
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new TypeError('missing field');
  const withAsset = addInfrastructureAsset(state, {
    id: 'IF-PUMP',
    kind: 'pump',
    fieldId,
    conditionPct,
    repairCostCents: 1_000,
  });
  return {
    ...withAsset,
    extendedSystems: {
      ...withAsset.extendedSystems,
      infrastructure: {
        assets: (withAsset.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === 'IF-PUMP' && failed
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: state.clock.yearIndex,
                  failedDay: state.clock.day,
                }
              : asset,
        ),
      },
    },
  };
}

function assetOf(state: FarmState) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === 'IF-PUMP',
  );
  if (asset === undefined) throw new TypeError('missing asset');
  return asset;
}

describe('asset fixes: infrastructure construct and repair', () => {
  test('F-01/SL-001 a construct work order restores a non-structure asset once', () => {
    const state = seeded(10, true);
    const built = applyInfrastructureConstruction(state, {
      assetId: 'IF-PUMP',
      workOrderId: 'WO-IF-1',
      machineId: 'M-LOADER',
      clock: state.clock,
    });
    expect(built.applied).toBe(true);
    expect(assetOf(built.state).conditionPct).toBe(20);
    expect(built.state.ledger).toBe(state.ledger);
    const replay = applyInfrastructureConstruction(built.state, {
      assetId: 'IF-PUMP',
      workOrderId: 'WO-IF-1',
      clock: state.clock,
    });
    expect(replay.applied).toBe(false);
    expect(replay.state).toBe(built.state);
  });

  test('F-07 a second cash repair on a healthy asset is a no-op', () => {
    const healthy = seeded(100, false);
    expect(repairInfrastructureAsset(healthy, 'IF-PUMP', healthy.clock)).toBe(
      healthy,
    );
    const failed = seeded(10, true);
    const repaired = repairInfrastructureAsset(failed, 'IF-PUMP', failed.clock);
    expect(assetOf(repaired).conditionPct).toBe(100);
    expect(assetOf(repaired).failed).toBe(false);
    expect(repairInfrastructureAsset(repaired, 'IF-PUMP', failed.clock)).toBe(
      repaired,
    );
  });
});

describe('asset fixes: infrastructure weather damage', () => {
  test('F-02 storm damage reaches a targeted asset at most once per event', () => {
    const state = seeded(100, false);
    const first = applyStructureWeatherDamage(state, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['IF-PUMP'],
      clock: state.clock,
    });
    expect(first.damagedAssetIds).toEqual(['IF-PUMP']);
    expect(assetOf(first.state).conditionPct).toBe(60);
    const replay = applyStructureWeatherDamage(first.state, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['IF-PUMP'],
      clock: state.clock,
    });
    expect(replay.damagedAssetIds).toEqual([]);
    expect(assetOf(replay.state).conditionPct).toBe(60);
  });

  test('F-02 flood protection is consumed and an event id cannot double-charge', () => {
    const state = seeded(100, false);
    const protectedState = protectAssetsFromFlood(state, ['IF-PUMP']).state;
    expect(assetOf(protectedState).floodProtected).toBe(true);
    const safe = applyFloodAssetExposure(
      protectedState,
      state.clock,
      1,
      'flood:1',
    );
    expect(safe.damagedIds).not.toContain('IF-PUMP');
    expect(assetOf(safe.state).conditionPct).toBe(100);
    expect(assetOf(safe.state).floodProtected).toBeUndefined();
    const exposed = applyFloodAssetExposure(state, state.clock, 1, 'flood:1');
    expect(exposed.damagedIds).toContain('IF-PUMP');
    expect(assetOf(exposed.state).conditionPct).toBe(85);
    const replay = applyFloodAssetExposure(
      exposed.state,
      state.clock,
      1,
      'flood:1',
    );
    expect(assetOf(replay.state).conditionPct).toBe(85);
  });

  test('F-03 asset NAV basis is written down from persisted condition', () => {
    const asset = assetOf(seeded(100, false));
    // Full-condition basis is the published registration quote; a failed asset
    // carries exactly one repair-cost write-down (not a full write-off).
    expect(infrastructureAssetNavCents(asset)).toBe(100_000);
    expect(infrastructureAssetNavCents({ ...asset, conditionPct: 50 })).toBe(
      50_000,
    );
    expect(infrastructureAssetNavCents({ ...asset, failed: true })).toBe(
      100_000 - asset.repairCostCents,
    );
  });
});

describe('asset fixes: infrastructure overdue clock and status', () => {
  test('F-05 never-inspected assets accumulate overdue days across years', () => {
    const state = {
      ...seeded(80, false),
      clock: { ...seeded(80, false).clock, day: 120 },
    };
    const yearOne = infrastructureOverdueDays(state, assetOf(state));
    expect(yearOne).toBe(10);
    const yearTwoState = {
      ...state,
      clock: { ...state.clock, yearIndex: state.clock.yearIndex + 1 },
    };
    const yearTwo = infrastructureOverdueDays(
      yearTwoState,
      assetOf(yearTwoState),
    );
    expect(yearTwo).toBe(375);
    expect(yearTwo - yearOne).toBe(365);
    const inspected = {
      ...yearTwoState,
      extendedSystems: {
        ...yearTwoState.extendedSystems,
        infrastructure: {
          assets: [
            {
              ...assetOf(yearTwoState),
              lastInspectedYearIndex: yearTwoState.clock.yearIndex,
              lastInspectedDay: yearTwoState.clock.day,
            },
          ],
        },
      },
    };
    expect(infrastructureOverdueDays(inspected, assetOf(inspected))).toBe(0);
    // An inspection satisfies the crop year it happens in; the next deadline is
    // the year-2 due day (110), so on year 2 day 111 the asset is 1 day overdue.
    const nextYearState = {
      ...inspected,
      clock: { ...inspected.clock, yearIndex: 2, day: 111 },
    };
    expect(
      infrastructureOverdueDays(nextYearState, assetOf(nextYearState)),
    ).toBe(1);
  });

  test('F-06 status discloses overdue days, service factor and enabling tool', () => {
    const base = seeded(80, false);
    const state = { ...base, clock: { ...base.clock, day: 120 } };
    const tool = findTool('get_infrastructure_status');
    if (tool === undefined) throw new TypeError('missing status tool');
    const result = tool.invoke(state, {});
    const assets = result.data as readonly Record<string, unknown>[];
    const reported = assets.find((asset) => asset['id'] === 'IF-PUMP');
    expect(reported?.['overdueDays']).toBeGreaterThan(0);
    expect(reported?.['enablingTool']).toBe('inspect_infrastructure_asset');
    const failedResult = tool.invoke(seeded(80, true), {});
    const failedAsset = (
      failedResult.data as readonly Record<string, unknown>[]
    ).find((asset) => asset['id'] === 'IF-PUMP');
    expect(failedAsset?.['enablingTool']).toBe('repair_infrastructure_asset');
    expect(failedAsset?.['serviceAvailable']).toBe(false);
  });
});
