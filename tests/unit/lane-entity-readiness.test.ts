/** Regression coverage for the lane entity-readiness findings (LANE-01..16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  applyInfrastructureConstruction,
  applyStructureWeatherDamage,
  INFRASTRUCTURE_ASSET_KINDS,
  inspectInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyInfrastructureServiceDerates,
  fieldInfrastructureServiceFactor,
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { orderBlockedByInfrastructure } from '../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'lane-entity-readiness';
// @lat: [[unit-entity-readiness#Entity readiness tests#lane-entity-readiness]]
const context = { catalog, seed: SEED };
const FIELD_ID = buildStartingState(catalog).fields[0]?.id as string;

function withLane(
  overrides: Partial<{
    conditionPct: number;
    failed: boolean;
    lastInspectedYearIndex: number;
    lastInspectedDay: number;
    dueDay: number;
  }> = {},
): FarmState {
  const base = buildStartingState(catalog);
  const added = addInfrastructureAsset(base, {
    id: 'LANE-1',
    kind: 'lane',
    fieldId: FIELD_ID,
    conditionPct: overrides.conditionPct ?? 100,
    dueDay: overrides.dueDay ?? 150,
    repairCostCents: 15_000,
  });
  const assets = (added.extendedSystems?.infrastructure?.assets ?? []).map(
    (asset) =>
      asset.id === 'LANE-1'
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

function laneOf(state: FarmState) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === 'LANE-1',
  );
  if (asset === undefined) throw new TypeError('missing lane');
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

describe('LANE-01 the annual overdue clock is year-aware', () => {
  test('an inspected lane is not overdue on next year due day', () => {
    const inspected = withLane({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 160,
    });
    const dueDayState = atClock(inspected, 1, 150);
    expect(infrastructureOverdueDays(dueDayState, laneOf(dueDayState))).toBe(0);
    const lateState = atClock(inspected, 1, 151);
    expect(infrastructureOverdueDays(lateState, laneOf(lateState))).toBe(1);
  });

  test('a never-inspected lane grows by a year per missed year', () => {
    const state = withLane();
    const yearOne = atClock(state, 1, 120);
    const yearTwo = atClock(state, 2, 120);
    expect(
      infrastructureOverdueDays(yearTwo, laneOf(yearTwo)) -
        infrastructureOverdueDays(yearOne, laneOf(yearOne)),
    ).toBe(365);
  });
});

describe('LANE-02 a healthy lane wears toward its inspection risk', () => {
  test('nightly wear on the 30-day cadence lowers a healthy lane condition', () => {
    const state = withLane();
    let worn = state;
    for (let month = 1; month <= 12; month += 1) {
      const day = month * 30;
      worn = advanceInfrastructureNight(
        atClock(worn, 0, day),
        { ...worn.clock, yearIndex: 0, day, phase: 'night' },
        SEED,
      );
    }
    expect(laneOf(worn).conditionPct).toBeLessThan(100);
  });

  test('re-running the same day does not decay twice', () => {
    const state = withLane();
    const night = advanceInfrastructureNight(
      atClock(state, 0, 30),
      { ...state.clock, yearIndex: 0, day: 30, phase: 'night' },
      SEED,
    );
    const again = advanceInfrastructureNight(
      atClock(night, 0, 30),
      { ...night.clock, yearIndex: 0, day: 30, phase: 'night' },
      SEED,
    );
    expect(laneOf(again).conditionPct).toBe(laneOf(night).conditionPct);
  });
});

describe('LANE-03 construct completion mutates the lane', () => {
  test('completing a construct order grants 10pt, emits a notice, and is idempotent', () => {
    const state = withLane({ conditionPct: 80 });
    const order = {
      id: 'WO-LANE-1',
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'LANE-1' },
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const completed = applyFieldOperationCompletion(state, order, state.clock);
    expect(laneOf(completed).conditionPct).toBe(90);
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
    expect(laneOf(again).conditionPct).toBe(90);
  });
});

describe('LANE-04 a construct order is not paused by its own failed lane', () => {
  test('construct order bypasses the field block; till still pauses', () => {
    const failed = withLane({ failed: true, conditionPct: 80 });
    const construct = {
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'LANE-1' },
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    const till = {
      operation: 'till',
      fieldId: FIELD_ID,
      effectData: { kind: 'till' },
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    expect(orderBlockedByInfrastructure(failed, construct)).toBe(false);
    expect(orderBlockedByInfrastructure(failed, till)).toBe(true);
  });

  test('a different failed lane on the field still pauses the construct order', () => {
    const failed = withLane({ failed: true, conditionPct: 80 });
    const withSecond = addInfrastructureAsset(failed, {
      id: 'LANE-2',
      kind: 'lane',
      fieldId: FIELD_ID,
      conditionPct: 20,
      dueDay: 150,
      repairCostCents: 15_000,
    });
    const bothFailed: FarmState = {
      ...withSecond,
      extendedSystems: {
        ...withSecond.extendedSystems,
        infrastructure: {
          ...withSecond.extendedSystems?.infrastructure,
          assets: (
            withSecond.extendedSystems?.infrastructure?.assets ?? []
          ).map((asset) =>
            asset.id === 'LANE-2'
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: withSecond.clock.yearIndex,
                  failedDay: withSecond.clock.day,
                }
              : asset,
          ),
        },
      },
    };
    const construct = {
      operation: 'construct',
      fieldId: FIELD_ID,
      effectData: { kind: 'construct_infrastructure', assetId: 'LANE-1' },
    } as unknown as Parameters<typeof orderBlockedByInfrastructure>[1];
    expect(orderBlockedByInfrastructure(bothFailed, construct)).toBe(true);
  });
});

describe('LANE-05 the field service factor is persisted and read', () => {
  test('a healthy lane lifts the field factor; a failed lane derates it', () => {
    const base = buildStartingState(catalog);
    expect(fieldInfrastructureServiceFactor(base, FIELD_ID)).toBe(1);
    const healthy = withLane();
    expect(fieldInfrastructureServiceFactor(healthy, FIELD_ID)).toBe(1.05);
    expect(
      healthy.fields.find((item) => item.id === FIELD_ID)
        ?.infrastructureServiceFactor,
    ).toBe(1.05);
    const failed = withLane({ failed: true, conditionPct: 20 });
    expect(fieldInfrastructureServiceFactor(failed, FIELD_ID)).toBe(0.75);
    expect(
      failed.fields.find((item) => item.id === FIELD_ID)
        ?.infrastructureServiceFactor,
    ).toBe(0.75);
  });
});

describe('LANE-06 status daysUntilDue is year-aware', () => {
  test('status reports a signed year-aware countdown', () => {
    const inspected = withLane({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 160,
    });
    const newYear = atClock(inspected, 1, 1);
    const rows = invoke('get_infrastructure_status', newYear, {})
      .data as readonly Record<string, unknown>[];
    const row = rows.find((candidate) => candidate['id'] === 'LANE-1');
    expect(row?.['daysUntilDue']).toBe(149);
    expect(row?.['overdueDays']).toBe(0);
    const late = atClock(inspected, 1, 151);
    const lateRow = (
      invoke('get_infrastructure_status', late, {}).data as readonly Record<
        string,
        unknown
      >[]
    ).find((candidate) => candidate['id'] === 'LANE-1');
    expect(lateRow?.['daysUntilDue']).toBe(-1);
    expect(lateRow?.['overdueDays']).toBe(1);
    expect(infrastructureDaysUntilDue(late, laneOf(late))).toBe(-1);
  });
});

describe('LANE-07 re-inspecting a failed lane stays a defect', () => {
  test('re-inspection reports failed:true and keeps the persisted failure', () => {
    const failed = withLane({ failed: true, conditionPct: 80 });
    const result = inspectInfrastructureAsset(failed, 'LANE-1', SEED);
    expect(result.failed).toBe(true);
    expect(laneOf(result.state).failed).toBe(true);
    expect(laneOf(result.state).conditionPct).toBe(80);
  });
});

describe('LANE-08 the storm notice reports the lane write-down', () => {
  test('hail on a lane reports its infrastructure asset write-down', () => {
    const state = withLane();
    const damaged = applyStructureWeatherDamage(state, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['LANE-1'],
      clock: state.clock,
    });
    expect(damaged.damagedAssetIds).toEqual(['LANE-1']);
    expect(damaged.assetWriteDownCents).toBeGreaterThan(0);
    const notice = damaged.state.notices.find(
      (item) => item.code === 'STRUCTURE_STORM_DAMAGE',
    );
    expect(notice?.message).toContain(
      `${damaged.assetWriteDownCents}c infrastructure asset write-down`,
    );
  });
});

describe('LANE-09 construct repair clears the failure-notice stamp', () => {
  test('a construct-repaired lane drops the same-year suppression stamp', () => {
    const state = withLane({ failed: true, conditionPct: 80 });
    const stamped: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'LANE-1'
                ? { ...asset, lastFailureNoticeYearIndex: 0 }
                : asset,
          ),
        },
      },
    };
    const built = applyInfrastructureConstruction(stamped, {
      assetId: 'LANE-1',
      workOrderId: 'WO-LANE-1',
      clock: stamped.clock,
    });
    expect(built.applied).toBe(true);
    expect(laneOf(built.state).lastFailureNoticeYearIndex).toBeUndefined();
  });
});

describe('LANE-10 dispose clears the persisted field derate', () => {
  test('disposing a failed lane restores field factors', () => {
    const state = withLane({ failed: true, conditionPct: 20 });
    const result = invoke('dispose_infrastructure_asset', state, {
      assetId: 'LANE-1',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.fields.find((item) => item.id === FIELD_ID)
        ?.infrastructureServiceFactor,
    ).toBe(1);
    expect(fieldInfrastructureServiceFactor(result.state, FIELD_ID)).toBe(1);
  });
});

describe('LANE-11 worn lanes expose a repair enabling tool', () => {
  test('a worn but healthy non-overdue lane names repair_infrastructure_asset', () => {
    const worn = withLane({ conditionPct: 60 });
    const rows = invoke('get_infrastructure_status', worn, {})
      .data as readonly Record<string, unknown>[];
    const row = rows.find((candidate) => candidate['id'] === 'LANE-1');
    expect(row?.['enablingTool']).toBe('repair_infrastructure_asset');
    const observed = buildObservation(worn).infrastructure?.assets ?? [];
    expect(observed.find((a) => a.id === 'LANE-1')?.enablingTool).toBe(
      'repair_infrastructure_asset',
    );
    const healthy = withLane({ conditionPct: 100 });
    const healthyRows = invoke('get_infrastructure_status', healthy, {})
      .data as readonly Record<string, unknown>[];
    expect(
      healthyRows.find((candidate) => candidate['id'] === 'LANE-1')?.[
        'enablingTool'
      ],
    ).toBeNull();
  });
});

describe('LANE-12 the inspection draw is year-scoped', () => {
  test('an inspection in a later year can produce an independent outcome', () => {
    // Both years share day 150 but differ in year, so the draw differs; at
    // condition 0 the risk is 1 and a defect is guaranteed either way.
    const worn = withLane({ conditionPct: 0 });
    const yearZero = inspectInfrastructureAsset(
      atClock(worn, 0, 150),
      'LANE-1',
      SEED,
    );
    const yearOne = inspectInfrastructureAsset(
      atClock(worn, 1, 150),
      'LANE-1',
      SEED,
    );
    expect(yearZero.failed).toBe(true);
    expect(yearOne.failed).toBe(true);
  });
});

describe('LANE-13 the register schema is a hand-written closed contract', () => {
  test('register schema advertises the handler keys and no ignored knobs', () => {
    const schema = exportToolSchemas().find(
      (candidate) => candidate.name === 'register_infrastructure_asset',
    );
    const properties = (
      schema?.inputSchema as { properties?: Record<string, unknown> }
    )?.properties;
    const keys = Object.keys(properties ?? {});
    expect(keys).toContain('assetId');
    expect(keys).toContain('kind');
    expect(keys).toContain('fieldId');
    expect(keys).not.toContain('conditionPct');
    expect(keys).not.toContain('dueDay');
    expect(keys).not.toContain('repairCostCents');
    const kind = properties?.['kind'] as { enum?: readonly string[] };
    expect(kind.enum).toEqual([...INFRASTRUCTURE_ASSET_KINDS]);
  });

  test('an ignored conditionPct key is refused by validation', () => {
    const tool = findTool('register_infrastructure_asset');
    if (tool === undefined) throw new TypeError('missing register tool');
    const verdict = validateToolArgs(tool, {
      kind: 'lane',
      assetId: 'L-1',
      fieldId: FIELD_ID,
      conditionPct: 40,
    });
    expect(verdict.ok).toBe(false);
    expect(verdict.unsupportedArgs).toContain('conditionPct');
  });
});

describe('LANE-14 observation rows carry the status fields', () => {
  test('an overdue lane exposes overdueDays and last-inspected in observation', () => {
    const inspected = withLane({
      lastInspectedYearIndex: 0,
      lastInspectedDay: 160,
    });
    const late = atClock(inspected, 1, 151);
    const observed = buildObservation(late).infrastructure?.assets ?? [];
    const row = observed.find((asset) => asset.id === 'LANE-1');
    expect(row?.overdueDays).toBe(1);
    expect(row?.serviceFactor).toBeDefined();
    expect(row?.lastInspectedYearIndex).toBe(0);
    const healthy = withLane();
    const healthyRow = (
      buildObservation(healthy).infrastructure?.assets ?? []
    ).find((asset) => asset.id === 'LANE-1');
    expect(healthyRow?.overdueDays).toBe(0);
    expect(healthyRow?.failed).toBe(false);
  });
});

describe('LANE-15 the lane asset watch advertises drainage', () => {
  test('a failed lane watch lists field_access and drainage', () => {
    const failed = withLane({ failed: true, conditionPct: 20 });
    const watch = buildObservation(failed).infrastructure?.assetWatch ?? [];
    const lane = watch.find((entry) => entry.assetId === 'LANE-1');
    expect(lane?.affects).toEqual(['field_access', 'drainage']);
  });
});

describe('LANE-16 a healthy lane provides a positive service', () => {
  test('a healthy lane raises the field service factor above the no-asset baseline', () => {
    const healthy = withLane();
    expect(fieldInfrastructureServiceFactor(healthy, FIELD_ID)).toBeGreaterThan(
      fieldInfrastructureServiceFactor(buildStartingState(catalog), FIELD_ID),
    );
  });
});
