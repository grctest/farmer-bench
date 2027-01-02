/**
 * P-05-1 unified asset watch list: one bounded projection over the assets that
 * gate work, carrying persisted paused-order ids and engine-derived affects.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { THEFT_UPLIFT_BY_ASSET } from '../../../src/farmbench/engine/farm-security.ts';
import {
  addInfrastructureAsset,
  type InfrastructureAssetKind,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  DRAINAGE_ASSET_KINDS,
  infrastructureFieldGate,
} from '../../../src/farmbench/engine/infrastructure-service.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  ASSET_WATCH_AFFECTS_BY_KIND,
  ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND,
  MAX_ASSET_WATCH_PAUSED_ORDERS,
  MAX_ASSET_WATCH_ROWS,
  projectAssetWatch,
  projectAutomationView,
} from '../../../src/farmbench/engine/observe-views.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  isResourceHoldingStatus,
  pauseWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  AUTOMATION_RULE_KINDS,
  type FarmState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-asset-watch-list]]
const catalog = await loadCatalogBundle();

function firstFieldId(state: FarmState): string {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new Error('missing field');
  return fieldId;
}

/** Stamps a persisted failure on one asset, as the Night failure pass does. */
function failAsset(
  state: FarmState,
  assetId: string,
  clock: FarmState['clock'],
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === assetId
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: clock.yearIndex,
                  failedDay: clock.day,
                }
              : asset,
        ),
      },
    },
  };
}

describe('asset watch list', () => {
  test('a paused access block names the lane, affect, persisted order and tool', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const withLane = addInfrastructureAsset(base, {
      id: 'IF-WATCH-LANE',
      kind: 'lane',
      fieldId,
      conditionPct: 5,
      repairCostCents: 1_000,
    });
    const state = failAsset(withLane, 'IF-WATCH-LANE', base.clock);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const gate = infrastructureFieldGate(state, fieldId);
    expect(gate.blocked).toBe(true);
    if (!gate.blocked) return;
    const reason =
      `field blocked by ${gate.data.failedKinds.join(', ')} asset(s) ` +
      `${gate.data.failedAssetIds.join(', ')} (${gate.data.scope})`;
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const proposed = createWorkOrder({
      id: 'WO-WATCH-1',
      operation: 'till',
      fieldId,
      acres: field.acres,
      plan,
      createdTick: 0,
    });
    const paused = pauseWorkOrder(
      { ...proposed, status: 'active' },
      'weather',
      reason,
      state.clock.day,
      state.clock.yearIndex,
    );
    expect(isResourceHoldingStatus(paused.status)).toBe(true);
    const observed: FarmState = { ...state, workOrders: [paused] };
    const watch = buildObservation(observed).infrastructure?.assetWatch ?? [];
    const lane = watch.find((entry) => entry.assetId === 'IF-WATCH-LANE');
    expect(lane).toBeDefined();
    expect(lane?.kind).toBe('lane');
    expect(lane?.serviceState).toBe('blocked');
    expect(lane?.affects).toEqual(['field_access', 'drainage']);
    expect(lane?.pausedWorkOrderIds).toEqual(['WO-WATCH-1']);
    expect(lane?.enablingTool).toBe('repair_infrastructure_asset');
  });

  test('a healthy asset is ok with no paused ids', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const state = addInfrastructureAsset(base, {
      id: 'IF-WATCH-HEALTHY',
      kind: 'lane',
      fieldId,
      conditionPct: 100,
      dueDay: 365,
      repairCostCents: 1_000,
    });
    const watch = buildObservation(state).infrastructure?.assetWatch ?? [];
    const healthy = watch.find((entry) => entry.assetId === 'IF-WATCH-HEALTHY');
    expect(healthy).toBeDefined();
    expect(healthy?.serviceState).toBe('ok');
    expect(healthy?.pausedWorkOrderIds).toEqual([]);
  });

  test('the list and each paused-id list are bounded and deterministic', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const assets = Array.from(
      { length: 100 },
      (
        _,
        index,
      ): {
        id: string;
        kind: InfrastructureAssetKind;
        fieldId: string;
        conditionPct: number;
        dueDay: number;
        repairCostCents: number;
      } => ({
        id: `IF-BOUND-${String(index).padStart(3, '0')}`,
        kind: 'lane',
        fieldId,
        conditionPct: 5,
        dueDay: 1,
        repairCostCents: 1_000,
      }),
    );
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infrastructure: { assets },
      },
    };
    const watch = projectAssetWatch(state);
    expect(watch.length).toBeLessThanOrEqual(MAX_ASSET_WATCH_ROWS);
    for (const entry of watch) {
      expect(entry.pausedWorkOrderIds.length).toBeLessThanOrEqual(
        MAX_ASSET_WATCH_PAUSED_ORDERS,
      );
    }
    expect(projectAssetWatch(state)).toEqual(watch);
  });

  test('affects covers the engine gating tables', () => {
    for (const kind of DRAINAGE_ASSET_KINDS) {
      const watchKind = ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND[kind];
      expect(ASSET_WATCH_AFFECTS_BY_KIND[watchKind]).toContain('field_access');
    }
    for (const kind of Object.keys(
      THEFT_UPLIFT_BY_ASSET,
    ) as InfrastructureAssetKind[]) {
      const watchKind = ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND[kind];
      expect(ASSET_WATCH_AFFECTS_BY_KIND[watchKind]).toContain('theft');
    }
    expect(ASSET_WATCH_AFFECTS_BY_KIND.pump).toContain('irrigation');
  });
});

describe('automation desk slice', () => {
  test('publishes one row per installed asset with load, labour and rule state', () => {
    const base = buildStartingState(catalog);
    const withAsset: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-T1',
              kind: 'auto_feeder',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 8,
            },
          ],
        },
      },
    };
    const view = projectAutomationView(withAsset);
    expect(view.assets).toHaveLength(1);
    expect(view.assets[0]).toMatchObject({
      assetId: 'AUTO-T1',
      kind: 'auto_feeder',
      label: 'Automated feed delivery',
      conditionPct: 8,
      serviceDue: true,
      wornOut: false,
      powerKw: 3,
      ruleKind: 'auto_feeder',
      ruleBound: false,
      hoursSavedPerDay: 1.5,
      hoursStillRequiredPerDay: 0.5,
      enablingTool: 'service_automation',
      lastRun: null,
    });
    expect(view.totalLoadKw).toBe(3);
    expect(view.maxAssets).toBe(20);
    expect(view.labour.assetCount).toBe(1);
    expect(view.lastNight).toBeNull();
  });

  test('keeps an empty asset list honest on a farm with no automation', () => {
    const base = buildStartingState(catalog);
    const view = projectAutomationView(base);
    expect(view.assets).toEqual([]);
    expect(view.totalLoadKw).toBe(0);
    expect(view.labour.assetCount).toBe(0);
    expect(view.backupCapacityKw).toBe(0);
  });

  test('publishes standing rules and the schedulable rule kinds', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const withRules: FarmState = {
      ...base,
      automation: {
        rules: [
          {
            id: 'AUTO-irrigation_timer',
            kind: 'irrigation_timer',
            fieldId,
            enabled: true,
            triggerPct: 40,
            amount: 6,
            createdYearIndex: 0,
            createdDay: 3,
          },
          {
            id: 'AUTO-security',
            kind: 'security',
            enabled: false,
            createdYearIndex: 0,
            createdDay: 4,
          },
        ],
      },
    };
    const view = projectAutomationView(withRules);
    expect(view.ruleCount).toBe(2);
    expect(view.ruleKinds).toEqual([...AUTOMATION_RULE_KINDS]);
    expect(view.rules[0]).toEqual({
      ruleId: 'AUTO-irrigation_timer',
      kind: 'irrigation_timer',
      enabled: true,
      fieldId,
      triggerPct: 40,
      amount: 6,
      createdYearIndex: 0,
      createdDay: 3,
    });
    expect(view.rules[1]).toEqual({
      ruleId: 'AUTO-security',
      kind: 'security',
      enabled: false,
      createdYearIndex: 0,
      createdDay: 4,
    });
  });
});
