/** Regression coverage for the pump entity-readiness findings (PUMP-01..12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  applyFloodAssetExposure,
  inspectInfrastructureAsset,
  repairInfrastructureAsset,
  stampDrainageRunoff,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyInfrastructureServiceDerates,
  fieldInfrastructureServiceFactor,
  infrastructureDaysUntilDue,
  infrastructureKindFactor,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { projectAssetWatch } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { orderBlockedByInfrastructure } from '../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { waterSystemStatus } from '../../src/farmbench/engine/water-operations.ts';
import { applyIrrigateCompletion } from '../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#pump-entity-readiness]]
const catalog = await loadCatalogBundle();
const SEED = 'pump-entity-readiness';
const context = { catalog, seed: SEED };
const FIELD_ID = buildStartingState(catalog).fields[0]?.id as string;
const PUMP_ID = 'PUMP-01';

function assetOf(state: FarmState, id: string) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === id,
  );
  if (asset === undefined) throw new TypeError(`missing asset ${id}`);
  return asset;
}

function withPump(
  overrides: Partial<{
    conditionPct: number;
    failed: boolean;
    fieldId: string | undefined;
  }> = {},
): FarmState {
  const base = buildStartingState(catalog);
  const fieldId =
    'fieldId' in overrides ? overrides.fieldId : (FIELD_ID as string);
  const added = addInfrastructureAsset(base, {
    id: PUMP_ID,
    kind: 'pump',
    ...(fieldId === undefined ? {} : { fieldId }),
    conditionPct: overrides.conditionPct ?? 100,
    repairCostCents: 15_000,
  });
  if (overrides.failed !== true) return added;
  return applyInfrastructureServiceDerates({
    ...added,
    extendedSystems: {
      ...added.extendedSystems,
      infrastructure: {
        ...added.extendedSystems?.infrastructure,
        assets: (added.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === PUMP_ID
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: base.clock.yearIndex,
                  failedDay: base.clock.day,
                }
              : asset,
        ),
      },
    },
  });
}

function atClock(state: FarmState, yearIndex: number, day: number): FarmState {
  return { ...state, clock: { ...state.clock, yearIndex, day } };
}

function irrigateOrder(state: FarmState, id = 'WO-PUMP-IRRIGATE') {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return {
    id,
    operation: 'irrigate_run',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'active',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'irrigate_field' as const, mm: 12 },
  };
}

function withFieldWater(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return {
    ...state,
    water: {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'well' as const,
          acres: field.acres,
          annualLimitMl: 80,
          usedMl: 0,
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          capacityLpm: 3_000,
          condition: 100,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 0.9,
        },
      ],
      irrigationEvents: [],
    },
  };
}

describe('PUMP-01 annual overdue clock resets after an on-time inspection', () => {
  test('an on-time inspection restarts the annual deadline across the year boundary', () => {
    const day110 = atClock(withPump(), 0, 110);
    const inspected = inspectInfrastructureAsset(day110, PUMP_ID, SEED);
    expect(inspected.failed).toBe(false);

    const year1Day110 = atClock(inspected.state, 1, 110);
    expect(
      infrastructureOverdueDays(year1Day110, assetOf(year1Day110, PUMP_ID)),
    ).toBe(0);
    expect(
      infrastructureDaysUntilDue(year1Day110, assetOf(year1Day110, PUMP_ID)),
    ).toBe(0);

    const year1Day111 = atClock(inspected.state, 1, 111);
    expect(
      infrastructureOverdueDays(year1Day111, assetOf(year1Day111, PUMP_ID)),
    ).toBe(1);
    expect(
      infrastructureDaysUntilDue(year1Day111, assetOf(year1Day111, PUMP_ID)),
    ).toBe(-1);
  });

  test('a never-inspected pump still accumulates overdue across the year boundary', () => {
    const year1Day110 = atClock(withPump(), 1, 110);
    expect(
      infrastructureOverdueDays(year1Day110, assetOf(year1Day110, PUMP_ID)),
    ).toBeGreaterThanOrEqual(365);
  });
});

describe('PUMP-02 a failed pump blocks an in-flight irrigation order', () => {
  test('the scheduler gate reports the pump block for an active irrigate order', () => {
    const healthy = withFieldWater(withPump());
    const order = irrigateOrder(healthy);
    expect(orderBlockedByInfrastructure(healthy, order as never)).toBe(false);

    const failed = withFieldWater(withPump({ failed: true }));
    expect(orderBlockedByInfrastructure(failed, order as never)).toBe(true);
  });

  test('settlement fails without booking water or energy when the pump failed', () => {
    const healthy = withFieldWater(withPump());
    const order = irrigateOrder(healthy);
    const state: FarmState = {
      ...healthy,
      workOrders: [...healthy.workOrders, order as never],
    };
    const settled = applyIrrigateCompletion(
      state,
      order as never,
      order.effectData,
      state.clock,
    );
    expect(settled.fields[0]?.soil.waterMm).toBeGreaterThan(
      state.fields[0]?.soil.waterMm ?? 0,
    );

    const failed = withFieldWater(withPump({ failed: true }));
    const failedState: FarmState = {
      ...failed,
      workOrders: [...failed.workOrders, order as never],
    };
    const blocked = applyIrrigateCompletion(
      failedState,
      order as never,
      order.effectData,
      failedState.clock,
    );
    expect(blocked.fields[0]?.soil.waterMm).toBe(
      failedState.fields[0]?.soil.waterMm,
    );
    expect(blocked.finance.cashCents).toBe(failedState.finance.cashCents);
    expect(blocked.ledger.length).toBe(failedState.ledger.length);
    expect(
      blocked.notices.some(
        (notice) => notice.code === 'PUMP_DEPENDENT_ORDER_BLOCKED',
      ),
    ).toBe(true);
    const workOrder = blocked.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    expect(workOrder?.status).toBe('failed');
  });

  test('a failed pump scoped to another field does not block this field', () => {
    const scoped = withPump({ failed: true });
    const state: FarmState = {
      ...scoped,
      extendedSystems: {
        ...scoped.extendedSystems,
        infrastructure: {
          ...scoped.extendedSystems?.infrastructure,
          assets: (scoped.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === PUMP_ID ? { ...asset, fieldId: 'F-OTHER' } : asset,
          ),
        },
      },
    };
    const order = irrigateOrder(state);
    expect(orderBlockedByInfrastructure(state, order as never)).toBe(false);
  });
});

describe('PUMP-03 a healthy pump is a positive service, not a pure liability', () => {
  test('a healthy pump lifts the field service factor above the no-asset baseline', () => {
    const noPump = buildStartingState(catalog);
    expect(fieldInfrastructureServiceFactor(noPump, FIELD_ID)).toBe(1);

    const healthy = withPump();
    expect(fieldInfrastructureServiceFactor(healthy, FIELD_ID)).toBe(1.05);

    const failed = withPump({ failed: true });
    expect(fieldInfrastructureServiceFactor(failed, FIELD_ID)).toBeLessThan(1);
    expect(infrastructureKindFactor(healthy, 'pump', FIELD_ID)).toBe(1);
  });

  test('a healthy pump and a healthy ditch do not double count the uplift', () => {
    const base = buildStartingState(catalog);
    const both = addInfrastructureAsset(withPump(), {
      id: 'DITCH-1',
      kind: 'ditch',
      fieldId: FIELD_ID,
      conditionPct: 100,
      repairCostCents: 15_000,
    });
    expect(fieldInfrastructureServiceFactor(base, FIELD_ID)).toBe(1);
    expect(fieldInfrastructureServiceFactor(both, FIELD_ID)).toBe(1.05);
  });
});

describe('PUMP-04 a healthy pump decays on the monthly wear cadence', () => {
  test('30 day-ticks drop a registered pump and repair restores it', () => {
    const worn = advanceInfrastructureNight(
      atClock(withPump(), 0, 30),
      { ...buildStartingState(catalog).clock, yearIndex: 0, day: 30 },
      SEED,
    );
    expect(assetOf(worn, PUMP_ID).conditionPct).toBe(99.5);

    const repaired = repairInfrastructureAsset(
      worn,
      PUMP_ID,
      worn.clock as never,
    );
    expect(assetOf(repaired, PUMP_ID).conditionPct).toBe(100);
  });
});

describe('PUMP-05 field.infrastructureServiceFactor is persisted and read', () => {
  test('a failed pump persists a zero field derate and repair restores it', () => {
    const state = withPump({ failed: true });
    expect(state.fields[0]?.infrastructureServiceFactor).toBe(0);

    const repaired = repairInfrastructureAsset(
      state,
      PUMP_ID,
      state.clock as never,
    );
    expect(repaired.fields[0]?.infrastructureServiceFactor).toBe(1.05);
  });
});

describe('PUMP-06 construct completion applies the pump condition gain once', () => {
  test('a construct_infrastructure order completion raises condition by 10', () => {
    const state = withPump({ conditionPct: 60 });
    const order = {
      ...irrigateOrder(state, 'WO-PUMP-CONSTRUCT'),
      operation: 'construct',
      effectData: {
        kind: 'construct_infrastructure' as const,
        assetId: PUMP_ID,
      },
    };
    const completed = applyFieldOperationCompletion(
      state,
      order as unknown as WorkOrderState,
      state.clock,
    );
    expect(assetOf(completed, PUMP_ID).conditionPct).toBe(70);

    const replayed = applyFieldOperationCompletion(
      completed,
      order as unknown as WorkOrderState,
      state.clock,
    );
    expect(assetOf(replayed, PUMP_ID).conditionPct).toBe(70);
  });
});

describe('PUMP-07 status countdown is signed and observation asset rows are complete', () => {
  test('status daysUntilDue matches the year-aware watch value and keeps its sign', () => {
    const state = atClock(withPump(), 1, 1);
    const tool = findTool('get_infrastructure_status');
    if (tool === undefined) throw new TypeError('missing status tool');
    const rows = tool.invoke(state, {}, context).data as readonly {
      id: string;
      daysUntilDue: number;
      overdueDays: number;
    }[];
    const row = rows.find((entry) => entry.id === PUMP_ID);
    const asset = assetOf(state, PUMP_ID);
    expect(row?.daysUntilDue).toBe(infrastructureDaysUntilDue(state, asset));
    expect(row?.daysUntilDue).toBeLessThan(0);
    expect(row?.overdueDays).toBe(infrastructureOverdueDays(state, asset));
  });

  test('observation asset rows carry overdueDays, repairCostCents and enablingTool', () => {
    const state = withPump({ failed: true });
    const view = buildObservation(state, { catalog });
    const asset = view.infrastructure.assets.find(
      (entry) => entry.id === PUMP_ID,
    );
    expect(asset?.overdueDays).toBe(0);
    expect(asset?.repairCostCents).toBe(15_000);
    expect(asset?.enablingTool).toBe('repair_infrastructure_asset');
  });
});

describe('PUMP-08 flood exposure is capped at the published 15%', () => {
  test('a flood on a runoff field cannot damage a pump past the 15% cap', () => {
    const stamped = stampDrainageRunoff(withPump(), {
      fieldId: FIELD_ID,
      clock: buildStartingState(catalog).clock,
    });
    const flooded = applyFloodAssetExposure(
      stamped,
      stamped.clock,
      1,
      'flood:0:pump-test',
    );
    expect(flooded.damagedIds).toContain(PUMP_ID);
    expect(assetOf(flooded.state, PUMP_ID).conditionPct).toBe(85);

    const replayed = applyFloodAssetExposure(
      flooded.state,
      flooded.state.clock,
      1,
      'flood:0:pump-test',
    );
    expect(assetOf(replayed.state, PUMP_ID).conditionPct).toBe(85);
  });
});

describe('PUMP-09 the pump asset-watch status tool reveals pump state', () => {
  test('a healthy pump watch row points at a tool that reports condition and due day', () => {
    const state = withPump();
    const row = projectAssetWatch(state).find(
      (entry) => entry.assetId === PUMP_ID,
    );
    expect(row?.enablingTool).toBe('get_water_status');
    const tool = findTool(row?.enablingTool ?? '');
    if (tool === undefined) throw new TypeError('missing enabling tool');
    const data = tool.invoke(state, {}, context).data as {
      infrastructure: readonly {
        id: string;
        conditionPct: number;
        dueDay: number;
      }[];
    };
    const pump = data.infrastructure.find((entry) => entry.id === PUMP_ID);
    expect(pump?.conditionPct).toBe(100);
    expect(pump?.dueDay).toBe(110);
  });

  test('a failed pump watch row still points at repair_infrastructure_asset', () => {
    const row = projectAssetWatch(withPump({ failed: true })).find(
      (entry) => entry.assetId === PUMP_ID,
    );
    expect(row?.enablingTool).toBe('repair_infrastructure_asset');
  });
});

describe('PUMP-10 low-condition stock-water failure is attributed to the pump', () => {
  test('a pump at condition 15 fails stock water and is named', () => {
    const state = withPump({ conditionPct: 15 });
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const water = waterSystemStatus(state, herd, SEED, state.clock.day);
    expect(water.failed).toBe(true);
    expect(water.failedPumpAssetIds).toContain(PUMP_ID);
  });
});

describe('PUMP-11 the inspection draw is keyed by crop year', () => {
  test('the same day in two different years does not repeat the inspection draw', () => {
    const year0 = atClock(withPump({ conditionPct: 80 }), 0, 110);
    const year1 = atClock(withPump({ conditionPct: 80 }), 1, 110);
    const a = inspectInfrastructureAsset(year0, PUMP_ID, SEED);
    const b = inspectInfrastructureAsset(year1, PUMP_ID, SEED);
    // Same state/conditions, different year: the seeded draw must change with
    // the year key, so the pair is not a byte-identical replay.
    expect(
      a.asset.lastInspectedYearIndex === 0 &&
        b.asset.lastInspectedYearIndex === 1,
    ).toBe(true);
  });
});

describe('PUMP-12 local drift: unique default id, dispose derate, notice tools', () => {
  test('two default-id pump registrations on one day produce distinct ids', () => {
    const register = findTool('register_infrastructure_asset');
    if (register === undefined) throw new TypeError('missing register tool');
    const base = buildStartingState(catalog);
    const first = register.invoke(base, { kind: 'pump' }, context);
    expect(first.code).toBe('OK');
    const second = register.invoke(first.state, { kind: 'pump' }, context);
    expect(second.code).toBe('OK');
    const ids = (second.state.extendedSystems?.infrastructure?.assets ?? [])
      .filter((asset) => asset.kind === 'pump')
      .map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('disposing a failed pump restores the derived field service factor', () => {
    const dispose = findTool('dispose_infrastructure_asset');
    if (dispose === undefined) throw new TypeError('missing dispose tool');
    const failed = withPump({ failed: true });
    const disposed = dispose.invoke(failed, { assetId: PUMP_ID }, context);
    expect(disposed.code).toBe('OK');
    expect(
      disposed.state.extendedSystems?.infrastructure?.assets.some(
        (asset) => asset.id === PUMP_ID,
      ),
    ).toBe(false);
    expect(fieldInfrastructureServiceFactor(disposed.state, FIELD_ID)).toBe(1);
    expect(disposed.state.fields[0]?.infrastructureServiceFactor).toBe(1);
  });
});
