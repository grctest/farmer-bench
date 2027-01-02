/** Regression coverage for the field-entrance entity-readiness findings (FE-01..16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  applyFloodAssetExposure,
  applyStructureWeatherDamage,
  infrastructureBlocksField,
  inspectInfrastructureAsset,
  MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
  repairInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyInfrastructureServiceDerates,
  fieldInfrastructureServiceFactor,
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  orderBlockedByInfrastructure,
  runScheduler,
} from '../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#field-entrance-entity-readiness]]
const catalog = await loadCatalogBundle();
const SEED = 'field-entrance-entity-readiness';
const context = { catalog, seed: SEED };
const FIELD_ID = buildStartingState(catalog).fields[0]?.id as string;

function withEntrance(
  overrides: Partial<{
    conditionPct: number;
    failed: boolean;
    lastInspectedYearIndex: number;
    lastInspectedDay: number;
    registeredYearIndex: number;
    dueDay: number;
  }> = {},
): FarmState {
  const base = buildStartingState(catalog);
  const added = addInfrastructureAsset(base, {
    id: 'ENTRANCE-1',
    kind: 'field_entrance',
    fieldId: FIELD_ID,
    conditionPct: overrides.conditionPct ?? 100,
    dueDay: overrides.dueDay ?? 180,
    repairCostCents: 15_000,
  });
  const assets = (added.extendedSystems?.infrastructure?.assets ?? []).map(
    (asset) =>
      asset.id === 'ENTRANCE-1'
        ? {
            ...asset,
            ...(overrides.registeredYearIndex === undefined
              ? {}
              : { registeredYearIndex: overrides.registeredYearIndex }),
            ...(overrides.failed === true
              ? {
                  failed: true,
                  failedYearIndex: base.clock.yearIndex,
                  failedDay: base.clock.day,
                }
              : {}),
            ...(overrides.lastInspectedYearIndex === undefined
              ? {}
              : {
                  lastInspectedYearIndex: overrides.lastInspectedYearIndex,
                  lastInspectedDay: overrides.lastInspectedDay ?? 1,
                }),
          }
        : asset,
  );
  return applyInfrastructureServiceDerates({
    ...added,
    extendedSystems: {
      ...added.extendedSystems,
      infrastructure: {
        ...added.extendedSystems?.infrastructure,
        assets,
      },
    },
  });
}

function entranceOf(state: FarmState) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === 'ENTRANCE-1',
  );
  if (asset === undefined) throw new TypeError('missing entrance');
  return asset;
}

function atClock(state: FarmState, yearIndex: number, day: number): FarmState {
  return { ...state, clock: { ...state.clock, yearIndex, day } };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

describe('FE-01 the annual overdue clock advances at the next cycle', () => {
  test('an on-time inspection makes the next year due day 0 overdue', () => {
    const state = atClock(withEntrance(), 1, 180);
    const inspected = withEntrance({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 180,
    });
    const atDue = atClock(inspected, 1, 180);
    expect(infrastructureOverdueDays(atDue, entranceOf(atDue))).toBe(0);
    expect(infrastructureDaysUntilDue(atDue, entranceOf(atDue))).toBe(0);
    expect(infrastructureOverdueDays(state, entranceOf(state))).toBe(365);
  });

  test('one day past the next due day is 1 overdue day', () => {
    const inspected = withEntrance({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 180,
    });
    const late = atClock(inspected, 1, 181);
    expect(infrastructureOverdueDays(late, entranceOf(late))).toBe(1);
    expect(infrastructureDaysUntilDue(late, entranceOf(late))).toBe(-1);
  });
});

describe('FE-02 a failed entrance no longer blocks its own construct order', () => {
  test('a construct_infrastructure order bypasses the field block', () => {
    const state = withEntrance({ failed: true });
    expect(infrastructureBlocksField(state, FIELD_ID)).toBe(true);
    const construct = {
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'ENTRANCE-1' },
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    const till = {
      operation: 'till',
      fieldId: FIELD_ID,
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    expect(orderBlockedByInfrastructure(state, construct)).toBe(false);
    expect(orderBlockedByInfrastructure(state, till)).toBe(true);
  });
});

describe('FE-03 construct completion mutates the entrance and announces it', () => {
  test('completing a construct order applies the 10pt gain once', () => {
    const state = withEntrance({ conditionPct: 90, failed: true });
    const order = {
      id: 'WO-ENTRANCE-1',
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'ENTRANCE-1' },
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const completed = applyFieldOperationCompletion(state, order, state.clock);
    expect(entranceOf(completed).conditionPct).toBe(100);
    expect(
      completed.notices.some(
        (notice) => notice.code === 'INFRASTRUCTURE_CONSTRUCTED',
      ),
    ).toBe(true);
    const again = applyFieldOperationCompletion(
      completed,
      order,
      completed.clock,
    );
    expect(entranceOf(again).conditionPct).toBe(100);
  });
});

describe('FE-04 the entrance wears toward its day-180 inspection risk', () => {
  test('a healthy entrance loses condition on the 30-day wear cadence', () => {
    const state = withEntrance();
    let worn = state;
    for (let month = 1; month <= 12; month += 1) {
      const day = month * 30;
      worn = advanceInfrastructureNight(
        atClock(worn, 0, day),
        { ...worn.clock, yearIndex: 0, day, phase: 'night' },
        SEED,
      );
    }
    expect(entranceOf(worn).conditionPct).toBeLessThan(100);
  });

  test('a condition-100 entrance is not written below 100 by a repair', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const repaired = repairInfrastructureAsset(
      failed,
      'ENTRANCE-1',
      failed.clock,
    );
    expect(entranceOf(repaired).conditionPct).toBe(100);
  });
});

describe('FE-05/FE-06 the entrance service factor is persisted, consumed and positive', () => {
  test('a healthy entrance lifts the field factor above the no-asset baseline', () => {
    const base = buildStartingState(catalog);
    expect(fieldInfrastructureServiceFactor(base, FIELD_ID)).toBe(1);
    const healthy = withEntrance();
    expect(fieldInfrastructureServiceFactor(healthy, FIELD_ID)).toBe(1.05);
    const field = healthy.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(1.05);
  });

  test('a failed entrance derates the persisted general field factor', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    expect(fieldInfrastructureServiceFactor(failed, FIELD_ID)).toBe(0.8);
    const field = failed.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(0.8);
  });
});

describe('FE-07 a blocked-field booking is refused with a repair hint', () => {
  test('start_work_order returns the gate code and enablingTool', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const result = invoke('start_work_order', failed, {
      operation: 'till',
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('FIELD_BLOCKED_BY_FIELD_ENTRANCE');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'repair_infrastructure_asset',
    );
  });

  test('after repair the same booking succeeds', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const repaired = repairInfrastructureAsset(
      failed,
      'ENTRANCE-1',
      failed.clock,
    );
    const result = invoke('start_work_order', repaired, {
      operation: 'till',
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('OK');
  });

  test('an already-queued order emits a block notice instead of skipping silently', () => {
    const base = buildStartingState(catalog);
    const created = createOperationWorkOrder(
      base,
      'till',
      { fieldId: FIELD_ID },
      undefined,
      catalog.equipment,
    );
    expect(created.code).toBe('OK');
    const queued = {
      ...(created.data as Record<string, unknown>),
      status: 'queued',
    } as unknown as FarmState['workOrders'][number];
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const withOrder: FarmState = {
      ...failed,
      workOrders: [...failed.workOrders, queued],
    };
    const result = runScheduler(
      withOrder,
      8,
      withOrder.clock,
      undefined,
      undefined,
      SEED,
      catalog.equipment,
    );
    const blockNotice = result.state.notices.find(
      (notice) => notice.code === 'FIELD_BLOCKED_BY_FIELD_ENTRANCE',
    );
    expect(blockNotice?.message).toContain(queued.id);
    expect(blockNotice?.enablingTool).toBe('repair_infrastructure_asset');
  });
});

describe('FE-08 re-inspecting a failed entrance stays a defect path', () => {
  test('re-inspection reports failed:true and charges no second penalty', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const result = invoke('inspect_infrastructure_asset', failed, {
      assetId: 'ENTRANCE-1',
    });
    expect(result.code).toBe('INSPECTION_DEFECT');
    expect((result.data as { failed: boolean }).failed).toBe(true);
    expect(entranceOf(result.state).conditionPct).toBe(90);
  });
});

describe('FE-09/FE-14 the status row and observation agree on the deadline', () => {
  test('get_infrastructure_status daysUntilDue is year-aware', () => {
    const state = atClock(
      withEntrance({ lastInspectedYearIndex: 0, lastInspectedDay: 180 }),
      1,
      5,
    );
    const rows = invoke('get_infrastructure_status', state, {})
      .data as readonly Record<string, unknown>[];
    const row = rows.find((item) => item['id'] === 'ENTRANCE-1');
    expect(row?.['daysUntilDue']).toBe(175);
    expect(row?.['overdueDays']).toBe(0);
  });

  test('the observation row publishes overdueDays and repairCostCents', () => {
    const state = atClock(withEntrance(), 0, 200);
    const view = buildObservationContext(state, {}).infrastructureView;
    const row = view.assets.find((asset) => asset.id === 'ENTRANCE-1');
    expect(row?.overdueDays).toBe(20);
    expect(row?.repairCostCents).toBe(15_000);
    expect(row?.enablingTool).toBe('inspect_infrastructure_asset');
  });
});

describe('FE-10 the inspection draw is year-scoped', () => {
  test('the same day/asset draws differently in a later crop year', () => {
    let found = false;
    for (let index = 0; index < 400 && !found; index += 1) {
      const seed = `field-entrance-rng-${index}`;
      const state = withEntrance({
        conditionPct: 50,
        lastInspectedYearIndex: 0,
        lastInspectedDay: 180,
      });
      const yearZero = inspectInfrastructureAsset(state, 'ENTRANCE-1', seed);
      const yearOne = inspectInfrastructureAsset(
        atClock(state, 1, 180),
        'ENTRANCE-1',
        seed,
      );
      if (yearZero.failed !== yearOne.failed) found = true;
    }
    expect(found).toBe(true);
  });
});

describe('FE-11 dispose clears the persisted field derate', () => {
  test('disposing a failed entrance restores the field factor to 1', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const field = failed.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(0.8);
    const disposed = invoke('dispose_infrastructure_asset', failed, {
      assetId: 'ENTRANCE-1',
    });
    expect(disposed.code).toBe('OK');
    const after = disposed.state.fields.find((item) => item.id === FIELD_ID);
    expect(after?.infrastructureServiceFactor).toBe(1);
  });
});

describe('FE-12 construct repair clears the same-year failure notice stamp', () => {
  test('a second failure in the same year still emits INFRASTRUCTURE_FAILED', () => {
    const failed = withEntrance({ conditionPct: 90, failed: true });
    const order = {
      id: 'WO-ENTRANCE-1',
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'ENTRANCE-1' },
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const constructed = applyFieldOperationCompletion(
      failed,
      order,
      failed.clock,
    );
    expect(entranceOf(constructed).conditionPct).toBe(100);
    // Fail it again the same crop year and confirm the notice is not stamped
    // as already-emitted for this year.
    const refailed: FarmState = {
      ...constructed,
      extendedSystems: {
        ...constructed.extendedSystems,
        infrastructure: {
          ...constructed.extendedSystems?.infrastructure,
          assets: (
            constructed.extendedSystems?.infrastructure?.assets ?? []
          ).map((asset) =>
            asset.id === 'ENTRANCE-1'
              ? { ...asset, failed: true, failedYearIndex: 0, failedDay: 180 }
              : asset,
          ),
        },
      },
    };
    const noticeds = advanceInfrastructureNight(
      atClock(refailed, 0, 180),
      { ...refailed.clock, yearIndex: 0, day: 180, phase: 'night' },
      SEED,
    );
    expect(
      noticeds.notices.some(
        (notice) => notice.code === 'INFRASTRUCTURE_FAILED',
      ),
    ).toBe(true);
  });
});

describe('FE-13 storm damage notice quotes the asset write-down', () => {
  test('a storm that damages only an entrance reports its NAV delta', () => {
    const state = withEntrance();
    const damaged = applyStructureWeatherDamage(state, {
      eventId: 'storm:0:1:hail',
      clock: state.clock,
      severity: 1,
      assetIds: ['ENTRANCE-1'],
    });
    expect(damaged.damagedAssetIds).toEqual(['ENTRANCE-1']);
    expect(damaged.assetWriteDownCents).toBeGreaterThan(0);
    const notice = damaged.state.notices.find((item) =>
      item.message.includes('infrastructure asset write-down'),
    );
    expect(notice?.message).toContain(
      `${damaged.assetWriteDownCents}c infrastructure asset write-down`,
    );
  });
});

describe('FE-15 same-day registrations get distinct default ids', () => {
  test('two same-day field_entrance registrations both succeed', () => {
    const base = buildStartingState(catalog);
    const first = invoke('register_infrastructure_asset', base, {
      kind: 'field_entrance',
      fieldId: FIELD_ID,
    });
    expect(first.code).toBe('OK');
    const second = invoke('register_infrastructure_asset', first.state, {
      kind: 'field_entrance',
      fieldId: FIELD_ID,
    });
    expect(second.code).toBe('OK');
    const entrances = (
      second.state.extendedSystems?.infrastructure?.assets ?? []
    ).filter((asset) => asset.kind === 'field_entrance');
    const ids = entrances.map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(2);
  });
});

describe('FE-16 flood exposure never exceeds the published cap', () => {
  test('a flooded entrance loses at most MAX_FLOOD_EXPOSURE_DAMAGE_PCT', () => {
    const state = withEntrance();
    const flooded = applyFloodAssetExposure(state, state.clock, 3, 'flood:0');
    const after = entranceOf(flooded.state);
    expect(
      entranceOf(state).conditionPct - after.conditionPct,
    ).toBeLessThanOrEqual(MAX_FLOOD_EXPOSURE_DAMAGE_PCT);
  });
});
