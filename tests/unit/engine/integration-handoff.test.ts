/** Integration handoff regressions for P1/P2 parallel work. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyPenManureZoneSpread,
  applyZoneDECommit,
} from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { delegateWorkOrder } from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  installGenerator,
  powerAvailable,
  reportGridOutage,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  createGridWorld,
  ensureFieldGrid,
  gridLiveChecksum,
  snapshotFieldGrid,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  markRollupDirty,
  rollupCacheStats,
} from '../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  getGridStatus,
  persistGridSnapshots,
} from '../../../src/farmbench/persistence/grid-snapshots.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  sessionOperatorTelemetry,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  type GridToolContext,
  gridToolEntries,
} from '../../../src/farmbench/tools/registry/grid.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#integration-handoff]]
const catalog = await loadCatalogBundle();
const soils = {
  nitrogenKgHa: 52.5,
  phosphorusKgHa: 18,
  potassiumKgHa: 130,
  ph: 6.5,
  organicMatterPct: 3,
  moistureMm: 140,
  fieldCapacityMm: 200,
  wiltingPointMm: 80,
};

function queuedOrder(overrides: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    id: 'WO-INTEGRATION',
    operation: 'till',
    fieldId: 'F-001',
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'queued',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 4,
    startedTick: null,
    lastProgressTick: null,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...overrides,
  };
}

describe('work-order observation handoff', () => {
  test('paused order publishes carry-over, gate and service fields', async () => {
    const run = await createRun({ seed: 'integration-observation' });
    const state: FarmState = {
      ...run.state,
      workOrders: [
        queuedOrder({
          status: 'paused_weather',
          machineId: 'utility_tractor_75',
          operatorId: 'W-owner',
          pausedDay: 7,
          pausedYearIndex: 1,
          pausedReason: 'rain',
          dueDay: 20,
          dueYearIndex: 2,
          stale: true,
          resumeConditions: { min_soil_temp: 10 },
        }),
      ],
    };
    const observation = buildObservation(state);
    const order = observation.workOrders[0];
    expect(order).toMatchObject({
      pausedDay: 7,
      pausedYearIndex: 1,
      stale: true,
      dueYearIndex: 2,
      resumeConditions: { min_soil_temp: 10 },
    });
    expect(order?.operatorQualified).toBe(true);
    expect(typeof order?.operatorFatigue).toBe('number');
    expect(typeof order?.daylightLegal).toBe('boolean');
    expect(order?.automation?.withinBackup).toBe(true);
    expect(typeof order?.machineHoursUntilService).toBe('number');
    expect(order?.machineServiceDue).toBe(false);
    const alert = observation.alerts.find(
      (candidate) => candidate.id === 'work_order:WO-INTEGRATION',
    );
    expect(alert?.enablingTool).toBe('resume_work_order');
    expect(alert?.requires).toContain('resume gates');
  });

  test('proposed order keeps activation as its enabling tool', async () => {
    const run = await createRun({ seed: 'integration-observation-proposed' });
    const state: FarmState = {
      ...run.state,
      workOrders: [queuedOrder({ status: 'proposed' })],
    };
    const alert = buildObservation(state).alerts.find(
      (candidate) => candidate.id === 'work_order:WO-INTEGRATION',
    );
    expect(alert?.enablingTool).toBe('activate_work_order');
  });
});

describe('session telemetry handoff', () => {
  test('publishes world-scoped counters instead of the process cache', async () => {
    const session = createSession(
      await createRun({ seed: 'integration-telemetry' }),
    );
    markRollupDirty(session.gridWorld.rollupCache, 'probe');
    const telemetry = sessionOperatorTelemetry(session);
    expect(telemetry.seed).toBe(session.run.seed);
    expect(telemetry.rollupCache).toEqual(
      rollupCacheStats(session.gridWorld.rollupCache),
    );
    expect(telemetry.spatial.checksum).toBe(
      gridLiveChecksum(session.gridWorld),
    );
    expect(
      telemetry.spatial.scopes.some(
        (scope) => scope.scope === session.gridWorld.rollupCache.scope,
      ),
    ).toBe(true);
  });
});

describe('grid status tool handoff', () => {
  test('registers once and reports snapshot id, layer and dirty chunks', async () => {
    expect(
      TOOL_REGISTRY.filter((tool) => tool.name === 'get_grid_status'),
    ).toHaveLength(1);
    const run = await createRun({ seed: 'integration-grid' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const world = createGridWorld();
    ensureFieldGrid({
      seed: run.seed,
      fieldId: field.id,
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils,
      world,
    });
    const record = snapshotFieldGrid(run.seed, field.id, world);
    const store = openRunStore(':memory:');
    try {
      store.createRun(
        {
          runId: 'integration-grid',
          seed: run.seed,
          catalogHash: 'test',
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      store.commitPhase(
        'integration-grid',
        1,
        'night',
        3,
        {},
        run.state,
        [],
        () => [],
      );
      const snapshotId =
        getGridStatus(store.db, 'integration-grid').snapshotId ?? 0;
      persistGridSnapshots(store.db, 'integration-grid', snapshotId, [
        { seed: run.seed, record },
      ]);
      const direct = getGridStatus(store.db, 'integration-grid');
      expect(direct.snapshotId).toBeGreaterThan(0);
      expect(direct.fields[0]?.layer).toBeDefined();
      expect(direct.fields[0]?.dirtyChunkIds.length).toBeGreaterThan(0);
      const entry = gridToolEntries.find(
        (candidate) => candidate.tool.name === 'get_grid_status',
      );
      if (entry === undefined) throw new Error('grid tool not registered');
      const gridContext: GridToolContext = {
        db: store.db,
        runId: 'integration-grid',
        seed: run.seed,
        gridWorld: world,
        rollupCache: world.rollupCache,
      };
      const result = entry.tool.invoke(
        run.state,
        { fieldId: field.id },
        gridContext,
      );
      expect(result.code).toBe('OK');
      const data = result.data as {
        snapshotId: number;
        grids: readonly {
          snapshotLayers: readonly {
            snapshotId: number;
            layer: string;
            dirtyChunkIds: readonly number[];
          }[];
        }[];
      };
      expect(data.snapshotId).toBe(direct.snapshotId ?? 0);
      expect(data.grids[0]?.snapshotLayers.length).toBeGreaterThan(0);
      expect(
        data.grids[0]?.snapshotLayers[0]?.dirtyChunkIds.length,
      ).toBeGreaterThan(0);
    } finally {
      store.close();
    }
  });
});

describe('zonal commit and manure handoff', () => {
  test('plant valuation and worked fraction reach zone kernels', () => {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zones = [
      { id: 'Z-01', acres: field.acres, standStatus: 'fallow' as const },
    ];
    const state: FarmState = {
      ...base,
      fields: [{ ...field, zones }],
    };
    const plantOrder = queuedOrder({
      id: 'WO-PLANT',
      operation: 'plant',
      status: 'complete',
      progressPct: 100,
      zones: [{ id: 'Z-01', acres: field.acres }],
      zoneProgress: { 'Z-01': 100 },
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        referencePriceCentsPerUnit: 777,
      } as unknown as NonNullable<WorkOrderState['effectData']>,
    });
    const planted = applyZoneDECommit(state, plantOrder, 'Z-01', state.clock);
    expect(
      planted.fields[0]?.zones?.[0]?.cropStand?.valuation
        ?.referencePriceCentsPerUnit,
    ).toBe(777);

    const fertilizeOrder = queuedOrder({
      id: 'WO-FERT',
      operation: 'fertilize',
      status: 'complete',
      progressPct: 50,
      zones: [{ id: 'Z-01', acres: field.acres }],
      zoneProgress: { 'Z-01': 50 },
      effectData: {
        kind: 'fertilize_soil',
        productId: 'fertilizer-n',
        rateLbPerAcre: 200,
      } as unknown as NonNullable<WorkOrderState['effectData']>,
    });
    const fed = applyZoneDECommit(planted, fertilizeOrder, 'Z-01', state.clock);
    expect(
      fed.fields[0]?.zoneApplicationLogs?.['WO-FERT:Z-01']?.[0]?.ratePerAcre,
    ).toBe(100);
  });

  test('pen manure spread applies to zones through the live kernel', () => {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const originalZones = [
      { id: 'Z-01', acres: 10, soil: createSoil('silt_loam') },
      { id: 'Z-02', acres: 10, soil: createSoil('silt_loam') },
    ];
    const spread = applyPenManureZoneSpread(
      {
        ...base,
        fields: [
          {
            ...(base.fields[0] as NonNullable<FarmState['fields'][number]>),
            id: 'F-001',
            zoneSoils: {
              'Z-01': originalZones[0]?.soil as NonNullable<
                FarmState['fields'][number]['zoneSoils']
              >[string],
            },
          },
        ],
      },
      'Z-01',
      {
        speciesId: 'layer',
        head: 60,
        housing: 'confined',
        storageDays: 30,
        fieldId: 'F-001',
        workOrderId: 'WO-MANURE',
        targetZoneIds: ['Z-01'],
        targetAcres: 10,
        fieldAcres: 20,
        applicationMethod: 'immediate_incorporation',
        yearIndex: 0,
        day: 100,
        workedFraction: 0.5,
      },
    );
    const plan = spread.plan;
    expect(plan.spreadInput.workedFraction).toBe(0.5);
    const logs = spread.state.fields[0]?.zoneApplicationLogs ?? {};
    expect(logs['WO-MANURE:Z-01']).toHaveLength(1);
    expect(logs['WO-MANURE:Z-01']?.[0]?.ratePerAcre).toBeCloseTo(
      plan.spreadInput.manureKg / 10 / 2,
      1,
    );
    expect(
      spread.state.fields[0]?.zoneSoils?.['Z-01']?.organicMatterPct,
    ).toBeGreaterThan(originalZones[0]?.soil.organicMatterPct ?? 0);
  });
});

describe('delegation fatigue handoff', () => {
  test('fatigued hand returns OPERATOR_EXHAUSTED with a rest hint', async () => {
    const run = await createRun({ seed: 'integration-delegation' });
    const worker = {
      id: 'W-1',
      role: 'hand',
      skill: 0.8,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 95,
      payAccruedCents: 0,
      employed: true,
    };
    const state: FarmState = {
      ...run.state,
      labour: { workers: [worker], wagesPayableCents: 0 },
      workOrders: [queuedOrder()],
    };
    const blocked = delegateWorkOrder(state, 'WO-INTEGRATION', 'W-1');
    expect(blocked).toMatchObject({
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
    });
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'delegate_work_order',
    );
    if (tool === undefined) throw new Error('delegation tool not registered');
    const envelope = tool.invoke(state, {
      workOrderId: 'WO-INTEGRATION',
      workerId: 'W-1',
    });
    expect(envelope.code).toBe('OPERATOR_EXHAUSTED');
    expect((envelope.data as { enablingTool?: string }).enablingTool).toBe(
      'rest_worker',
    );
    const rested = delegateWorkOrder(
      {
        ...state,
        labour: {
          workers: [{ ...worker, fatigue: 10 }],
          wagesPayableCents: 0,
        },
        workerSeams: [{ workerId: 'W-1', spendLimitCents: 10_000_000 }],
      },
      'WO-INTEGRATION',
      'W-1',
    );
    expect(rested.ok).toBe(true);
  });
});

describe('power load handoff', () => {
  test('backup generation must cover installed automation load', async () => {
    const run = await createRun({ seed: 'integration-power' });
    const powered = reportGridOutage(installGenerator(run.state, 2, 100), 1);
    if (!powered.ok) throw new Error('outage setup failed');
    const withAsset: FarmState = {
      ...powered.state,
      extendedSystems: {
        ...powered.state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'GEN-1',
              kind: 'generator_auto_transfer',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
            {
              id: 'A-1',
              kind: 'grain_dryer_controller',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const power = withAsset.extendedSystems?.power;
    if (power === undefined) throw new Error('missing power seam');
    expect(powerAvailable(withAsset)).toBe(false);
    expect(powerAvailable(installGenerator(withAsset, 10, 0))).toBe(true);
    expect(
      powerAvailable({
        ...withAsset,
        extendedSystems: {
          ...withAsset.extendedSystems,
          power: {
            ...power,
            gridUp: true,
          },
        },
      }),
    ).toBe(true);
  });
});
