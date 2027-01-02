/** Regression coverage for the ditch entity-readiness findings (DITCH-01..14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import { validatePastureAssignment } from '../../src/farmbench/engine/housing.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  applyInfrastructureConstruction,
  applyStructureWeatherDamage,
  infrastructureBlocksField,
  inspectInfrastructureAsset,
  repairInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyInfrastructureServiceDerates,
  fieldInfrastructureServiceFactor,
  infrastructureAssetNavCents,
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
  infrastructureServiceFactor,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { orderBlockedByInfrastructure } from '../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import {
  normalizeToolArgKeys,
  TOOL_ARG_ALIASES,
} from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#ditch-entity-readiness]]
const catalog = await loadCatalogBundle();
const SEED = 'ditch-entity-readiness';
const context = { catalog, seed: SEED };
const FIELD_ID = buildStartingState(catalog).fields[0]?.id as string;

function withDitch(
  overrides: Partial<{
    conditionPct: number;
    failed: boolean;
    lastInspectedYearIndex: number;
    lastInspectedDay: number;
  }> = {},
): FarmState {
  const base = buildStartingState(catalog);
  const added = addInfrastructureAsset(base, {
    id: 'DITCH-1',
    kind: 'ditch',
    fieldId: FIELD_ID,
    conditionPct: overrides.conditionPct ?? 100,
    dueDay: 90,
    repairCostCents: 15_000,
  });
  const assets = (added.extendedSystems?.infrastructure?.assets ?? []).map(
    (asset) =>
      asset.id === 'DITCH-1'
        ? {
            ...asset,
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

function ditchOf(state: FarmState) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === 'DITCH-1',
  );
  if (asset === undefined) throw new TypeError('missing ditch');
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

function withCompletedConstructOrder(state: FarmState): FarmState {
  return {
    ...state,
    workOrders: [
      ...state.workOrders,
      {
        id: 'WO-DITCH-1',
        operation: 'construct',
        fieldId: FIELD_ID,
        status: 'complete',
        effectData: {
          kind: 'construct_infrastructure',
          assetId: 'DITCH-1',
        },
      } as unknown as (typeof state.workOrders)[number],
    ],
  };
}

describe('DITCH-01 the failed ditch no longer blocks its own construct order', () => {
  test('a construct_infrastructure order bypasses the field block', () => {
    const state = withDitch({ conditionPct: 100, failed: true });
    expect(infrastructureBlocksField(state, FIELD_ID)).toBe(true);
    const construct = {
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'DITCH-1' },
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    const till = {
      operation: 'till',
      fieldId: FIELD_ID,
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    expect(orderBlockedByInfrastructure(state, construct)).toBe(false);
    expect(orderBlockedByInfrastructure(state, till)).toBe(true);
  });

  test('a blocked till order still routes to repair_infrastructure_asset', () => {
    const state = withDitch({ conditionPct: 90, failed: true });
    const gate = invoke('get_infrastructure_status', state, {})
      .data as readonly Record<string, unknown>[];
    const row = gate.find((item) => item['id'] === 'DITCH-1');
    expect(row?.['blockingCode']).toBe('FIELD_BLOCKED_BY_DITCH');
    expect(row?.['enablingTool']).toBe('repair_infrastructure_asset');
  });
});

describe('DITCH-02 construct completion mutates the ditch and announces it', () => {
  test('completing a construct order applies the 10pt gain once and emits a notice', () => {
    const state = withDitch({ conditionPct: 90, failed: true });
    const order = {
      id: 'WO-DITCH-1',
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'DITCH-1' },
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const completed = applyFieldOperationCompletion(state, order, state.clock);
    expect(ditchOf(completed).conditionPct).toBe(100);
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
    expect(ditchOf(again).conditionPct).toBe(100);
  });
});

describe('DITCH-03 the ditch wears toward its day-90 inspection risk', () => {
  test('a healthy ditch loses condition on the 30-day wear cadence', () => {
    const state = withDitch();
    let worn = state;
    for (let month = 1; month <= 12; month += 1) {
      const day = month * 30;
      worn = advanceInfrastructureNight(
        atClock(worn, 0, day),
        { ...worn.clock, yearIndex: 0, day, phase: 'night' },
        SEED,
      );
    }
    expect(ditchOf(worn).conditionPct).toBeLessThan(100);
  });

  test('a repaired condition-100 ditch is not written below 100 in the same call', () => {
    const failed = withDitch({ conditionPct: 90, failed: true });
    const repaired = repairInfrastructureAsset(failed, 'DITCH-1', failed.clock);
    expect(ditchOf(repaired).conditionPct).toBe(100);
  });
});

describe('DITCH-04/05 the field service factor is persisted, consumed and positive', () => {
  test('a healthy ditch lifts the field factor above the no-asset baseline', () => {
    const base = buildStartingState(catalog);
    expect(fieldInfrastructureServiceFactor(base, FIELD_ID)).toBe(1);
    const healthy = withDitch();
    expect(fieldInfrastructureServiceFactor(healthy, FIELD_ID)).toBe(1.05);
    const field = healthy.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(1.05);
  });

  test('a failed ditch derates the persisted general field factor', () => {
    const failed = withDitch({ conditionPct: 90, failed: true });
    expect(fieldInfrastructureServiceFactor(failed, FIELD_ID)).toBe(0.45);
    const field = failed.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(0.45);
    expect(infrastructureServiceFactor(failed, 'ditch', FIELD_ID)).toBe(0);
  });
});

describe('DITCH-06 re-inspecting a failed ditch stays a defect path', () => {
  test('re-inspection reports failed:true and charges no second penalty', () => {
    const failed = withDitch({ conditionPct: 90, failed: true });
    const result = invoke('inspect_infrastructure_asset', failed, {
      assetId: 'DITCH-1',
    });
    expect(result.code).toBe('INSPECTION_DEFECT');
    expect((result.data as { failed: boolean }).failed).toBe(true);
    expect(ditchOf(result.state).conditionPct).toBe(90);
  });
});

describe('DITCH-07 the status countdown is year-aware', () => {
  test('daysUntilDue is signed and matches overdueDays after a missed year', () => {
    const inspected = withDitch({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 90,
    });
    const state = atClock(inspected, 2, 10);
    const rows = invoke('get_infrastructure_status', state, {})
      .data as readonly Record<string, unknown>[];
    const row = rows.find((candidate) => candidate['id'] === 'DITCH-1');
    expect(row?.['overdueDays']).toBe(
      infrastructureOverdueDays(state, ditchOf(state)),
    );
    expect(row?.['overdueDays']).toBe(285);
    expect(row?.['daysUntilDue']).toBe(-285);
    expect(infrastructureDaysUntilDue(state, ditchOf(state))).toBe(-285);
  });

  test('an inspection on the due day reports zero overdue and a full year ahead', () => {
    const inspected = withDitch({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 90,
    });
    const state = atClock(inspected, 1, 90);
    expect(infrastructureOverdueDays(state, ditchOf(state))).toBe(0);
    expect(infrastructureDaysUntilDue(state, ditchOf(state))).toBe(0);
  });
});

describe('DITCH-08 advertised aliases reach the handlers', () => {
  test('asset_id registers the requested id', () => {
    const base = buildStartingState(catalog);
    const result = invoke(
      'register_infrastructure_asset',
      base,
      normalizeToolArgKeys({
        kind: 'ditch',
        asset_id: 'D-1',
        fieldId: FIELD_ID,
      }) as Record<string, unknown>,
    );
    expect(result.code).toBe('OK');
    const created = (
      result.state.extendedSystems?.infrastructure?.assets ?? []
    ).find((asset) => asset.id === 'D-1');
    expect(created?.kind).toBe('ditch');
  });

  test('camelCase workOrderId claims the construct repair instead of posting cash', () => {
    const state = withCompletedConstructOrder(
      withDitch({ conditionPct: 90, failed: true }),
    );
    const cashBefore = state.finance.cashCents;
    const result = invoke('repair_infrastructure_asset', state, {
      assetId: 'DITCH-1',
      workOrderId: 'WO-DITCH-1',
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(cashBefore);
    expect(ditchOf(result.state).conditionPct).toBe(100);
  });

  test('a camelCase workOrderId that matches nothing refuses instead of charging cash', () => {
    const state = withDitch({ conditionPct: 90, failed: true });
    const result = invoke('repair_infrastructure_asset', state, {
      assetId: 'DITCH-1',
      workOrderId: 'WO-MISSING',
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('TOOL_ARG_ALIASES maps both asset and work-order spellings', () => {
    expect(TOOL_ARG_ALIASES['asset_id']).toBe('assetId');
    expect(TOOL_ARG_ALIASES['work_order_id']).toBe('workOrderId');
    expect(TOOL_ARG_ALIASES['order_id']).toBe('orderId');
  });
});

describe('DITCH-09 dispose clears the persisted field derate', () => {
  test('disposing a failed ditch restores the field factor to 1', () => {
    const state = withDitch({ conditionPct: 90, failed: true });
    const result = invoke('dispose_infrastructure_asset', state, {
      assetId: 'DITCH-1',
    });
    expect(result.code).toBe('OK');
    const field = result.state.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(1);
    expect(fieldInfrastructureServiceFactor(result.state, FIELD_ID)).toBe(1);
  });
});

describe('DITCH-10 the storm notice reports the ditch write-down', () => {
  test('a ditch-only storm reports its NAV delta', () => {
    const state = withDitch();
    const damaged = applyStructureWeatherDamage(state, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['DITCH-1'],
      clock: state.clock,
    });
    expect(damaged.damagedAssetIds).toEqual(['DITCH-1']);
    expect(damaged.assetWriteDownCents).toBeGreaterThan(0);
    const notice = damaged.state.notices.find(
      (item) => item.code === 'STRUCTURE_STORM_DAMAGE',
    );
    expect(notice?.message).toContain(
      `${damaged.assetWriteDownCents}c infrastructure asset write-down`,
    );
  });
});

describe('DITCH-11 construct repair clears the failure-notice stamp', () => {
  test('a construct-repaired ditch drops the same-year suppression stamp', () => {
    const state = withDitch({ conditionPct: 90, failed: true });
    const stamped: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'DITCH-1'
                ? { ...asset, lastFailureNoticeYearIndex: 0 }
                : asset,
          ),
        },
      },
    };
    const built = applyInfrastructureConstruction(stamped, {
      assetId: 'DITCH-1',
      workOrderId: 'WO-DITCH-1',
      clock: stamped.clock,
    });
    expect(built.applied).toBe(true);
    expect(ditchOf(built.state).lastFailureNoticeYearIndex).toBeUndefined();
  });
});

describe('DITCH-12 pasture assignment only blocks on fence or gate failure', () => {
  test('a failed ditch does not block pasture assignment', () => {
    const state = withDitch({ conditionPct: 90, failed: true });
    expect(validatePastureAssignment(state, FIELD_ID, 1).ok).toBe(true);
  });

  test('a failed fence still blocks pasture assignment', () => {
    const base = buildStartingState(catalog);
    const added = addInfrastructureAsset(base, {
      id: 'FENCE-1',
      kind: 'fence',
      fieldId: FIELD_ID,
      conditionPct: 90,
      repairCostCents: 15_000,
    });
    const state: FarmState = {
      ...added,
      extendedSystems: {
        ...added.extendedSystems,
        infrastructure: {
          ...added.extendedSystems?.infrastructure,
          assets: (added.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'FENCE-1' ? { ...asset, failed: true } : asset,
          ),
        },
      },
    };
    const verdict = validatePastureAssignment(state, FIELD_ID, 1);
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('PASTURE_ASSET_FAILED');
  });
});

describe('DITCH-13 the inspection draw is year-scoped', () => {
  test('the same day/asset draws differently in a later crop year', () => {
    let found: { yearZeroFailed: boolean; yearOneFailed: boolean } | undefined;
    for (let index = 0; index < 400 && found === undefined; index += 1) {
      const seed = `ditch-rng-${index}`;
      const state = withDitch({
        conditionPct: 50,
        lastInspectedYearIndex: 0,
        lastInspectedDay: 300,
      });
      const yearZero = inspectInfrastructureAsset(state, 'DITCH-1', seed);
      const yearOne = inspectInfrastructureAsset(
        atClock(state, 1, 300),
        'DITCH-1',
        seed,
      );
      if (yearZero.failed !== yearOne.failed) {
        found = {
          yearZeroFailed: yearZero.failed,
          yearOneFailed: yearOne.failed,
        };
      }
    }
    expect(found).toBeDefined();
  });
});

describe('DITCH-14 observation and NAV match the engine', () => {
  test('the observation row publishes daysUntilDue', () => {
    const state = atClock(withDitch(), 0, 120);
    const view = buildObservationContext(state, {}).infrastructureView;
    const row = view.assets.find((asset) => asset.id === 'DITCH-1');
    expect(row?.daysUntilDue).toBe(-30);
    expect(row?.overdueDays).toBe(30);
  });

  test('a failed ditch writes down by exactly one repair-cost step', () => {
    const asset = ditchOf(withDitch());
    expect(infrastructureAssetNavCents({ ...asset, failed: true })).toBe(
      100_000 - asset.repairCostCents,
    );
  });
});
