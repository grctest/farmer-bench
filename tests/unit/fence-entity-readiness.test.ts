/** Regression coverage for the fence entity-readiness findings (FENCE-01..12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import {
  theftDeterrenceBreakdown,
  theftDeterrenceFromAssets,
  theftExposureFactor,
} from '../../src/farmbench/engine/farm-security.ts';
import { validatePastureAssignment } from '../../src/farmbench/engine/housing.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  applyFloodAssetExposure,
  applyInfrastructureConstruction,
  applyStructureWeatherDamage,
  inspectInfrastructureAsset,
  repairInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyInfrastructureServiceDerates,
  fieldInfrastructureServiceFactor,
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { noticeEnablingTool } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#fence-entity-readiness]]
const catalog = await loadCatalogBundle();
const SEED = 'fence-entity-readiness';
const context = { catalog, seed: SEED };
const OWED_FENCE = 'perimeter_fence';

function base(): FarmState {
  return buildStartingState(catalog);
}

function assetOf(state: FarmState, id: string) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === id,
  );
  if (asset === undefined) throw new TypeError(`missing asset ${id}`);
  return asset;
}

function withFieldFence(
  state: FarmState,
  id: string,
  fieldId: string,
  overrides: Partial<{ conditionPct: number; failed: boolean }> = {},
): FarmState {
  const added = addInfrastructureAsset(state, {
    id,
    kind: 'fence',
    fieldId,
    conditionPct: overrides.conditionPct ?? 100,
    repairCostCents: 15_000,
  });
  if (overrides.failed !== true) return added;
  return applyInfrastructureServiceDerates({
    ...added,
    extendedSystems: {
      ...added.extendedSystems,
      infrastructure: {
        assets: (added.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === id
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
  });
}

function atClock(state: FarmState, yearIndex: number, day: number): FarmState {
  return { ...state, clock: { ...state.clock, yearIndex, day } };
}

describe('FENCE-01 annual overdue clock resets after an inspection', () => {
  test('an on-time day-140 inspection restarts the annual deadline', () => {
    const start = base();
    const day140 = atClock(start, 0, 140);
    const inspected = inspectInfrastructureAsset(day140, OWED_FENCE, SEED);
    expect(inspected.failed).toBe(false);
    expect(assetOf(inspected.state, OWED_FENCE).lastInspectedYearIndex).toBe(0);

    const nextDay = atClock(inspected.state, 0, 141);
    expect(
      infrastructureOverdueDays(nextDay, assetOf(nextDay, OWED_FENCE)),
    ).toBe(0);
    expect(
      infrastructureDaysUntilDue(nextDay, assetOf(nextDay, OWED_FENCE)),
    ).toBe(364);

    const year1Day140 = atClock(nextDay, 1, 140);
    expect(
      infrastructureOverdueDays(year1Day140, assetOf(year1Day140, OWED_FENCE)),
    ).toBe(0);
    expect(
      infrastructureDaysUntilDue(year1Day140, assetOf(year1Day140, OWED_FENCE)),
    ).toBe(0);
    const again = inspectInfrastructureAsset(year1Day140, OWED_FENCE, SEED);
    expect(again.failed).toBe(false);
    expect(again.newlyFailed).toBe(false);
  });

  test('a never-inspected fence still accumulates overdue across the year', () => {
    const start = base();
    const year1Day140 = atClock(start, 1, 140);
    expect(
      infrastructureOverdueDays(year1Day140, assetOf(year1Day140, OWED_FENCE)),
    ).toBe(365);
  });
});

describe('FENCE-02 the opening perimeter fence is one linked book', () => {
  test('the opening structure links to the opening fence infrastructure asset', () => {
    const state = base();
    const structure = state.structures.find(
      (entry) => entry.id === 'perimeter_fence',
    );
    expect(structure?.infrastructureAssetId).toBe(OWED_FENCE);
    const fence = assetOf(state, OWED_FENCE);
    expect(fence.kind).toBe('fence');
    expect(fence.fieldId).toBeUndefined();
    expect(theftExposureFactor(state)).toBe(1);
  });

  test('a storm-damaged opening fence raises theft exposure and blocks paddock access until repaired', () => {
    const state = base();
    const withPaddock: FarmState = {
      ...state,
      paddocks: [
        {
          id: 'PAD-1',
          acres: 10,
          forageKgHa: 1_200,
          restDays: 30,
          fenceOk: true,
        },
      ],
    };
    const tool = findTool('fence_check');
    if (tool === undefined) throw new TypeError('missing fence_check');
    expect(tool.invoke(withPaddock, { paddockId: 'PAD-1' }).code).toBe('OK');

    const stormed = applyStructureWeatherDamage(withPaddock, {
      eventId: 'winter_storm',
      eventKey: 'EV-FENCE',
      severity: 2,
      assetIds: [OWED_FENCE],
      clock: withPaddock.clock,
    });
    const damaged = assetOf(stormed.state, OWED_FENCE);
    expect(damaged.conditionPct).toBeLessThanOrEqual(20);
    expect(damaged.failed).toBe(true);
    expect(theftExposureFactor(stormed.state)).toBeGreaterThan(1);
    const blocked = tool.invoke(stormed.state, { paddockId: 'PAD-1' });
    expect(blocked.code).toBe('FENCE_DOWN');
    const blockedData = blocked.data as Record<string, unknown>;
    expect(blockedData.failedAssetIds).toEqual([OWED_FENCE]);
    expect(blockedData.enablingTool).toBe('repair_infrastructure_asset');

    const repaired = tool.invoke(stormed.state, {
      paddockId: 'PAD-1',
      repair: true,
    });
    expect(repaired.code).toBe('OK');
    expect(assetOf(repaired.state, OWED_FENCE).failed).toBe(false);
    expect(theftExposureFactor(repaired.state)).toBe(1);
  });
});

describe('FENCE-03 a healthy fence deters theft', () => {
  test('a healthy fence carries a positive deterrence share and a failed one loses it', () => {
    const state = base();
    const breakdown = theftDeterrenceBreakdown(state);
    expect(breakdown.fenceShare).toBe(0.7);
    expect(breakdown.factor).toBe(0.7);
    expect(theftDeterrenceFromAssets(state)).toBe(0.7);

    const withoutFence: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).filter(
            (asset) => asset.id !== OWED_FENCE,
          ),
        },
      },
    };
    expect(theftDeterrenceBreakdown(withoutFence).fenceShare).toBe(1);

    const failed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === OWED_FENCE
                ? { ...asset, failed: true, conditionPct: 20 }
                : asset,
          ),
        },
      },
    };
    // A failed fence loses most of its deterrence share (factor climbs from
    // 0.7 to 0.82) on top of the exposure uplift above.
    expect(theftDeterrenceFromAssets(failed)).toBeGreaterThan(0.7);
    expect(theftExposureFactor(failed)).toBeGreaterThan(1);
  });

  test('expected theft loss avoided by the healthy fence is material against one repair', () => {
    const status = findTool('get_security_status');
    if (status === undefined) throw new TypeError('missing status tool');
    const result = status.invoke(base(), {});
    const data = result.data as Record<string, unknown>;
    const avoided = data.expectedLossAvoidedCentsPerYear as number;
    expect(avoided).toBeGreaterThanOrEqual(15_000);
  });
});

describe('FENCE-04 passive monthly condition decay', () => {
  test('a monthly Night tick wears a healthy fence', () => {
    const start = base();
    const wearTick = atClock(start, 0, 30);
    const after = advanceInfrastructureNight(wearTick, wearTick.clock);
    expect(assetOf(after, OWED_FENCE).conditionPct).toBeLessThan(100);
  });
});

describe('FENCE-05 completed construct work order is applied', () => {
  test('completion gains condition once and emits INFRASTRUCTURE_CONSTRUCTED', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 40,
    });
    const order = {
      id: 'WO-FENCE-1',
      operation: 'construct',
      fieldId: 'F-001',
      acres: 1,
      machineId: null,
      operatorId: null,
      effectData: { kind: 'construct_infrastructure', assetId: 'FENCE-01' },
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const done = applyFieldOperationCompletion(start, order, start.clock);
    expect(assetOf(done, 'FENCE-01').conditionPct).toBe(50);
    expect(
      done.notices.some((n) => n.code === 'INFRASTRUCTURE_CONSTRUCTED'),
    ).toBe(true);
    const replay = applyFieldOperationCompletion(done, order, done.clock);
    expect(assetOf(replay, 'FENCE-01').conditionPct).toBe(50);
  });
});

describe('FENCE-06 construct recovery path is surfaced', () => {
  test('status names the construct enabling tool for the opening fleet', () => {
    const status = findTool('get_infrastructure_status');
    if (status === undefined) throw new TypeError('missing status tool');
    const result = status.invoke(base(), {}, context);
    const rows = result.data as readonly Record<string, unknown>[];
    const row = rows.find((entry) => entry['id'] === OWED_FENCE);
    expect(row?.['constructAvailable']).toBe(false);
    expect(row?.['constructEnablingTool']).toBe('buy_machine');
  });
});

describe('FENCE-07 field infrastructure service factor reader', () => {
  test('a failed field fence lowers the persisted field service factor', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', { failed: true });
    expect(fieldInfrastructureServiceFactor(start, 'F-001')).toBeLessThan(1);
    expect(
      start.fields.find((field) => field.id === 'F-001')
        ?.infrastructureServiceFactor,
    ).toBeLessThan(1);
  });
});

describe('FENCE-08 status and observation agree on the countdown', () => {
  test('both surfaces report the same daysUntilDue and assets rows expose the enabling fields', () => {
    const start = atClock(base(), 1, 20);
    const status = findTool('get_infrastructure_status');
    if (status === undefined) throw new TypeError('missing status tool');
    const rows = status.invoke(start, {}, context).data as readonly Record<
      string,
      unknown
    >[];
    const row = rows.find((entry) => entry['id'] === OWED_FENCE);
    expect(row?.['daysUntilDue']).toBe(
      infrastructureDaysUntilDue(start, assetOf(start, OWED_FENCE)),
    );
    expect(row?.['overdueDays']).toBeGreaterThan(0);
    expect(row?.['enablingTool']).toBe('inspect_infrastructure_asset');

    const view = buildObservationContext(start, {}).infrastructureView;
    const observed = view.assets.find((entry) => entry.id === OWED_FENCE);
    expect(observed?.daysUntilDue).toBe(row?.['daysUntilDue']);
    expect(observed?.overdueDays).toBe(row?.['overdueDays']);
    expect(observed?.enablingTool).toBe('inspect_infrastructure_asset');
    expect(observed?.repairCostCents).toBe(
      assetOf(start, OWED_FENCE).repairCostCents,
    );
  });
});

describe('FENCE-09 pasture refusal names the failed asset', () => {
  test('a failed fence returns its id, kind and repair tool', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      failed: true,
    });
    const verdict = validatePastureAssignment(start, 'F-001', 1);
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('PASTURE_ASSET_FAILED');
    expect(verdict.enablingTool).toBe('repair_infrastructure_asset');
    expect(verdict.failedAssetIds).toEqual(['FENCE-01']);
    expect(verdict.failedKinds).toEqual(['fence']);
  });

  test('a field with no failed fence passes', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001');
    expect(validatePastureAssignment(start, 'F-001', 1).ok).toBe(true);
  });
});

describe('FENCE-10 storm scoping and the 15% flood ceiling', () => {
  test('a field-scoped flood caps at 15% even with runoff stamps', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 100,
    });
    const withRunoff: FarmState = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        infrastructure: {
          ...start.extendedSystems?.infrastructure,
          assets: start.extendedSystems?.infrastructure?.assets ?? [],
          runoffStamps: [
            {
              id: 'RUNOFF-1',
              fieldId: 'F-001',
              day: 10,
              yearIndex: 0,
              waterMm: 40,
              soilLossKgHa: 100,
              source: 'failed_drainage' as const,
              spreadToFieldIds: [],
              sourceAssetId: 'DITCH-1',
            },
          ],
        },
      },
    };
    const flooded = applyFloodAssetExposure(withRunoff, withRunoff.clock, 1);
    expect(assetOf(flooded.state, 'FENCE-01').conditionPct).toBe(85);
  });

  test('a field-scoped storm leaves a fence on another field untouched', () => {
    const seeded = base();
    const firstField = seeded.fields[0];
    if (firstField === undefined) throw new TypeError('missing field');
    const twoFields: FarmState = {
      ...seeded,
      fields: [
        ...seeded.fields,
        { ...firstField, id: 'F-002', name: 'Field 2' },
      ],
    };
    const start = withFieldFence(twoFields, 'FENCE-01', 'F-001');
    const other = withFieldFence(start, 'FENCE-02', 'F-002');
    const stormed = applyStructureWeatherDamage(other, {
      eventId: 'wind',
      eventKey: 'EV-WIND',
      severity: 1,
      fieldId: 'F-001',
      clock: other.clock,
    });
    expect(assetOf(stormed.state, 'FENCE-01').conditionPct).toBeLessThan(100);
    expect(assetOf(stormed.state, 'FENCE-02').conditionPct).toBe(100);
  });
});

describe('FENCE-11 re-inspection of a failed fence reports failed', () => {
  test('inspection stays a defect while the asset is failed', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 10,
      failed: true,
    });
    const again = inspectInfrastructureAsset(start, 'FENCE-01', SEED);
    expect(again.failed).toBe(true);
    expect(assetOf(again.state, 'FENCE-01').failed).toBe(true);
  });
});

describe('FENCE-12 localized drift', () => {
  test('two default-id registrations on the same day do not collide', () => {
    const register = findTool('register_infrastructure_asset');
    if (register === undefined) throw new TypeError('missing register tool');
    const first = register.invoke(base(), { kind: 'fence' }, context);
    expect(first.code).toBe('OK');
    const second = register.invoke(first.state, { kind: 'fence' }, context);
    expect(second.code).toBe('OK');
    const firstId = (first.data as Record<string, unknown>)['id'] as string;
    const secondId = (second.data as Record<string, unknown>)['id'] as string;
    expect(firstId).not.toBe(secondId);
  });

  test('disposing a field fence restores the field service factor', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', { failed: true });
    const dispose = findTool('dispose_infrastructure_asset');
    if (dispose === undefined) throw new TypeError('missing dispose tool');
    const disposed = dispose.invoke(start, { assetId: 'FENCE-01' }, context);
    expect(disposed.code).toBe('OK');
    expect(
      disposed.state.fields.find((field) => field.id === 'F-001')
        ?.infrastructureServiceFactor ?? 1,
    ).toBe(1);
  });

  test('construct clears the failure-notice suppression stamp', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 10,
    });
    const stamped: FarmState = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        infrastructure: {
          ...start.extendedSystems?.infrastructure,
          assets: (start.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'FENCE-01'
                ? {
                    ...asset,
                    lastFailureNoticeYearIndex: start.clock.yearIndex,
                  }
                : asset,
          ),
        },
      },
    };
    const built = applyInfrastructureConstruction(stamped, {
      assetId: 'FENCE-01',
      workOrderId: 'WO-FENCE-2',
      clock: stamped.clock,
    });
    expect(built.applied).toBe(true);
    expect(assetOf(built.state, 'FENCE-01').lastFailureNoticeYearIndex).toBe(
      undefined,
    );
  });

  test('the notice-code map resolves fence and inspection codes', () => {
    expect(noticeEnablingTool('INFRASTRUCTURE_FAILED_FENCE')).toBe(
      'repair_infrastructure_asset',
    );
    expect(noticeEnablingTool('INFRASTRUCTURE_INSPECTION_DUE')).toBe(
      'inspect_infrastructure_asset',
    );
    expect(noticeEnablingTool('INFRASTRUCTURE_STORM_DAMAGE')).toBe(
      'repair_infrastructure_asset',
    );
  });

  test('an asset-only storm books its NAV write-down and names the asset repair tool', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 100,
    });
    const storm = applyStructureWeatherDamage(start, {
      eventId: 'wind',
      eventKey: 'EV-ASSET-ONLY',
      severity: 1,
      fieldId: 'F-001',
      structureIds: ['__none__'],
      clock: start.clock,
    });
    expect(storm.damagedAssetIds).toContain('FENCE-01');
    expect(storm.assetWriteDownCents).toBeGreaterThan(0);
    const notice = storm.state.notices.at(-1);
    expect(notice?.code).toBe('INFRASTRUCTURE_STORM_DAMAGE');
    expect(notice?.enablingTool).toBe('repair_infrastructure_asset');
  });

  test('the inspection draw is year-scoped', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 100,
    });
    const year0 = inspectInfrastructureAsset(
      atClock(start, 0, 30),
      'FENCE-01',
      SEED,
    );
    const year1 = inspectInfrastructureAsset(
      atClock(start, 1, 30),
      'FENCE-01',
      SEED,
    );
    for (const result of [year0, year1]) {
      expect(assetOf(result.state, 'FENCE-01').lastInspectedDay).toBe(30);
    }
    expect(assetOf(year1.state, 'FENCE-01').lastInspectedYearIndex).toBe(1);
  });

  test('repair restores condition to 100 and clears failed', () => {
    const start = withFieldFence(base(), 'FENCE-01', 'F-001', {
      conditionPct: 10,
      failed: true,
    });
    const repaired = repairInfrastructureAsset(start, 'FENCE-01', start.clock);
    expect(assetOf(repaired, 'FENCE-01').conditionPct).toBe(100);
    expect(assetOf(repaired, 'FENCE-01').failed).toBe(false);
  });
});
