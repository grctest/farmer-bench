/** Regression coverage for the culvert entity-readiness findings (CULVERT-01..14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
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
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { orderBlockedByInfrastructure } from '../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#culvert-entity-readiness]]
const catalog = await loadCatalogBundle();
const SEED = 'culvert-entity-readiness';
const context = { catalog, seed: SEED };
const FIELD_ID = buildStartingState(catalog).fields[0]?.id as string;

function withCulvert(
  overrides: Partial<{
    conditionPct: number;
    failed: boolean;
    lastInspectedYearIndex: number;
    lastInspectedDay: number;
  }> = {},
): FarmState {
  const base = buildStartingState(catalog);
  const added = addInfrastructureAsset(base, {
    id: 'CULVERT-1',
    kind: 'culvert',
    fieldId: FIELD_ID,
    conditionPct: overrides.conditionPct ?? 100,
    repairCostCents: 15_000,
  });
  const assets = (added.extendedSystems?.infrastructure?.assets ?? []).map(
    (asset) =>
      asset.id === 'CULVERT-1'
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

function culvertOf(state: FarmState) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === 'CULVERT-1',
  );
  if (asset === undefined) throw new TypeError('missing culvert');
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

describe('CULVERT-01 annual inspection clock', () => {
  test('a year-0 inspection makes the next deadline the year-1 due day', () => {
    const registered = atClock(withCulvert(), 0, 120);
    const inspected = inspectInfrastructureAsset(
      registered,
      'CULVERT-1',
      SEED,
    ).state;
    const nextDue = atClock(inspected, 1, 120);
    expect(infrastructureOverdueDays(nextDue, culvertOf(nextDue))).toBe(0);
    expect(infrastructureDaysUntilDue(nextDue, culvertOf(nextDue))).toBeCloseTo(
      0,
      8,
    );
    const late = atClock(inspected, 1, 121);
    expect(infrastructureOverdueDays(late, culvertOf(late))).toBe(1);
  });

  test('a never-inspected culvert still accumulates a full year', () => {
    const state = atClock(withCulvert(), 1, 120);
    expect(infrastructureOverdueDays(state, culvertOf(state))).toBe(365);
  });
});

describe('CULVERT-02 construct work is not blocked by its own failed asset', () => {
  test('a construct_infrastructure order bypasses the field block', () => {
    const state = withCulvert({ conditionPct: 85, failed: true });
    expect(infrastructureBlocksField(state, FIELD_ID)).toBe(true);
    const construct = {
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'CULVERT-1' },
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    const till = {
      operation: 'till',
      fieldId: FIELD_ID,
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    expect(orderBlockedByInfrastructure(state, construct)).toBe(false);
    expect(orderBlockedByInfrastructure(state, till)).toBe(true);
  });
});

describe('CULVERT-03 construct completion restores the asset', () => {
  test('completing a construct_infrastructure order applies the 10pt gain once', () => {
    const state = withCulvert({ conditionPct: 85, failed: true });
    const order = {
      id: 'WO-CULVERT-1',
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'CULVERT-1' },
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const completed = applyFieldOperationCompletion(state, order, state.clock);
    expect(culvertOf(completed).conditionPct).toBe(95);
    const again = applyFieldOperationCompletion(
      completed,
      order,
      completed.clock,
    );
    expect(culvertOf(again).conditionPct).toBe(95);
  });
});

describe('CULVERT-04 monthly infrastructure wear', () => {
  test('a healthy culvert loses condition on the 30-day wear cadence', () => {
    const state = withCulvert();
    const worn = advanceInfrastructureNight(
      atClock(state, 0, 30),
      { ...state.clock, yearIndex: 0, day: 30, phase: 'night' },
      SEED,
    );
    expect(culvertOf(worn).conditionPct).toBe(99.5);
  });

  test('a repaired condition-100 culvert is not written below 100 in the same call', () => {
    const failed = withCulvert({ conditionPct: 85, failed: true });
    const repaired = repairInfrastructureAsset(
      failed,
      'CULVERT-1',
      failed.clock,
    );
    expect(culvertOf(repaired).conditionPct).toBe(100);
  });
});

describe('CULVERT-05/06 field infrastructure service is persisted and consumed', () => {
  test('a failed culvert derates the field service and a healthy one lifts it', () => {
    const healthy = withCulvert();
    const failed = withCulvert({ conditionPct: 85, failed: true });
    expect(fieldInfrastructureServiceFactor(healthy, FIELD_ID)).toBe(1.05);
    expect(fieldInfrastructureServiceFactor(failed, FIELD_ID)).toBe(0.55);
    const field = healthy.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(1.05);
    const failedField = failed.fields.find((item) => item.id === FIELD_ID);
    expect(failedField?.infrastructureServiceFactor).toBe(0.55);
  });

  test('an absent culvert leaves the field factor at exactly 1', () => {
    const base = buildStartingState(catalog);
    expect(fieldInfrastructureServiceFactor(base, FIELD_ID)).toBe(1);
  });
});

describe('CULVERT-07 status countdown is year-aware', () => {
  test('daysUntilDue is signed and matches overdueDays', () => {
    const inspected = withCulvert({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 120,
    });
    const state = atClock(inspected, 1, 121);
    const result = invoke('get_infrastructure_status', state, {});
    const rows = result.data as readonly Record<string, unknown>[];
    const row = rows.find((candidate) => candidate['id'] === 'CULVERT-1');
    expect(row?.['overdueDays']).toBe(1);
    expect(row?.['daysUntilDue']).toBe(-1);
  });
});

describe('CULVERT-08 re-inspecting a failed asset stays a defect path', () => {
  test('re-inspection reports failed:true from state, never OK', () => {
    const failed = withCulvert({ conditionPct: 85, failed: true });
    const result = invoke('inspect_infrastructure_asset', failed, {
      assetId: 'CULVERT-1',
    });
    expect(result.code).toBe('INSPECTION_DEFECT');
    expect((result.data as { failed: boolean }).failed).toBe(true);
  });
});

describe('CULVERT-09 inspection draw is year-scoped', () => {
  test('the same day/asset draws differently in a later crop year', () => {
    let found: { yearZeroFailed: boolean; yearOneFailed: boolean } | undefined;
    for (let index = 0; index < 400 && found === undefined; index += 1) {
      const seed = `culvert-rng-${index}`;
      const state = withCulvert({
        conditionPct: 50,
        lastInspectedYearIndex: 0,
        lastInspectedDay: 300,
      });
      const yearZero = inspectInfrastructureAsset(state, 'CULVERT-1', seed);
      const yearOne = inspectInfrastructureAsset(
        atClock(state, 1, 300),
        'CULVERT-1',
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

describe('CULVERT-10 dispose clears the field service derate', () => {
  test('disposing a failed culvert restores the field factor to 1', () => {
    const state = withCulvert({ conditionPct: 85, failed: true });
    const result = invoke('dispose_infrastructure_asset', state, {
      assetId: 'CULVERT-1',
    });
    expect(result.code).toBe('OK');
    const field = result.state.fields.find((item) => item.id === FIELD_ID);
    expect(field?.infrastructureServiceFactor).toBe(1);
  });
});

describe('CULVERT-11 storm notice reports the infrastructure write-down', () => {
  test('a culvert-only storm reports its NAV delta', () => {
    const state = withCulvert();
    const damaged = applyStructureWeatherDamage(state, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['CULVERT-1'],
      clock: state.clock,
    });
    expect(damaged.damagedAssetIds).toEqual(['CULVERT-1']);
    expect(damaged.assetWriteDownCents).toBeGreaterThan(0);
    const notice = damaged.state.notices.find(
      (item) => item.code === 'STRUCTURE_STORM_DAMAGE',
    );
    expect(notice?.message).toContain(
      `${damaged.assetWriteDownCents}c infrastructure asset write-down`,
    );
  });
});

describe('CULVERT-12 construct repair clears the failure-notice stamp', () => {
  test('a construct-repaired culvert drops the same-year suppression stamp', () => {
    const state = withCulvert({ conditionPct: 85, failed: true });
    const stamped: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'CULVERT-1'
                ? { ...asset, lastFailureNoticeYearIndex: 0 }
                : asset,
          ),
        },
      },
    };
    const built = applyInfrastructureConstruction(stamped, {
      assetId: 'CULVERT-1',
      workOrderId: 'WO-CULVERT-1',
      clock: stamped.clock,
    });
    expect(built.applied).toBe(true);
    expect(culvertOf(built.state).lastFailureNoticeYearIndex).toBeUndefined();
  });
});
