/** Regression tests for the caveat fixes: invariants and real consequences. */
import { describe, expect, test } from 'bun:test';
import {
  binDustFireRisk,
  recordBinEntry,
} from '../../../src/farmbench/engine/bin-entry.ts';
import { evaluateDisasterAid } from '../../../src/farmbench/engine/disaster-aid.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  infrastructureBlocksField,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { advanceSuccessionNight } from '../../../src/farmbench/engine/succession.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Creates a fresh deterministic run. */
async function fresh(seed: string): Promise<FarmState> {
  return (await createRun({ seed })).state;
}

describe('infrastructure consequences', () => {
  test('failed assets block field work and Night emits notices', async () => {
    let state = addInfrastructureAsset(await fresh('infra-fail'), {
      id: 'DITCH-1',
      kind: 'ditch',
      fieldId: 'F-001',
      conditionPct: 10,
      repairCostCents: 50_000,
    });
    state = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'DITCH-1'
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
    expect(infrastructureBlocksField(state, 'F-001')).toBe(true);
    expect(infrastructureBlocksField(state, 'F-999')).toBe(false);
    const night = advanceInfrastructureNight(
      state,
      { ...state.clock, phase: 'night', day: 365 },
      'infra-seed',
    );
    expect(
      night.notices.some((notice) => notice.code === 'INFRASTRUCTURE_FAILED'),
    ).toBe(true);
  });
});

describe('failed infrastructure pauses scheduler work', () => {
  test('a failed ditch on the field pauses the active order', async () => {
    const catalog = (await import('../../../src/farmbench/catalog/loader.ts'))
      .loadCatalogBundle;
    const bundle = await catalog();
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { createStandardSystems } = await import(
      '../../../src/farmbench/engine/systems.ts'
    );
    let state = buildStartingState(bundle);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const machineId = state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('no machine');
    state = addInfrastructureAsset(state, {
      id: 'DITCH-1',
      kind: 'ditch',
      fieldId,
      conditionPct: 10,
      repairCostCents: 100,
    });
    const withFailure = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) => ({
              ...asset,
              failed: true,
              failedYearIndex: state.clock.yearIndex,
              failedDay: state.clock.day,
            }),
          ),
        },
      },
    };
    const order = {
      id: 'WO-INFRA-1',
      operation: 'till' as const,
      fieldId,
      acres: 1,
      machineId,
      operatorId: 'W-owner',
      priority: 0,
      createdTick: 0,
      status: 'active' as const,
      progressPct: 0,
      totalDistanceKm: 1,
      remainingDistanceKm: 1,
      areaRateAcH: 1,
      startedTick: 0,
      lastProgressTick: 0,
      lastProgressHours: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      dueDay: null,
    };
    const systems = createStandardSystems({
      resources: { machines: 10, crew: 10, trucks: 1 },
    } as never);
    const next = runTick(
      { ...withFailure, workOrders: [order] },
      systems,
      { seed: 'infra-seed', completedClock: withFailure.clock },
      systems.map((system) => system.name),
    );
    const updated = next.workOrders.find(
      (candidate) => candidate.id === 'WO-INFRA-1',
    );
    expect(
      updated?.status === undefined
        ? ''
        : String(updated.status).startsWith('paused'),
    ).toBe(true);
  });
});

describe('bin entry consequences', () => {
  test('high dust risk records a loss on an allowed entry', async () => {
    let state = await fresh('bin-risk');
    state = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 1_000_000,
          moisturePct: 25,
          wetHoldingHours: 2_000,
        },
      ],
    };
    const lot = state.inventory.find((candidate) => candidate.id === 'L-WET');
    const risk = binDustFireRisk(lot, 30);
    expect(risk).toBeGreaterThan(60);
    const next = recordBinEntry(
      state,
      { lotId: 'L-WET', allowed: true, reasons: [], dustFireRiskIndex: risk },
      state.clock,
    );
    expect(
      next.inventory.find((candidate) => candidate.id === 'L-WET')?.grade,
    ).toBe('smoke_damaged');
    expect(
      next.notices.some((notice) => notice.code === 'BIN_DUST_FIRE_LOSS'),
    ).toBe(true);
    expect(next.extendedSystems?.binEntries?.length).toBe(1);
  });
});

describe('succession auto trigger', () => {
  test('a prolonged owner injury files an illness plan', async () => {
    const state = await fresh('succession-auto');
    const injured: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        ownerInjury: {
          unavailable: true,
          sinceDay: 1,
          sinceYearIndex: 0,
          waitingDays: 30,
          disabilityEnrolled: false,
          waitingPeriodDays: 30,
          sickPayCentsPerDay: 0,
        },
      },
    };
    const next = advanceSuccessionNight(injured, {
      ...injured.clock,
      phase: 'night',
    });
    expect(next.extendedSystems?.successionPlan?.planKind).toBe('illness');
    expect(
      next.notices.some((notice) => notice.code === 'SUCCESSION_PLANNED'),
    ).toBe(true);
  });
});

describe('infrastructure tool lifecycle', () => {
  test('registered assets appear in status and Night flags overdue inspection', async () => {
    const run = await createRun({ seed: 'infra-tools' });
    const session = createSession(run);
    const registered = await invokeTool(
      session,
      'register_infrastructure_asset',
      {
        assetId: 'A-CULVERT',
        kind: 'culvert',
        fieldId: 'F-001',
      },
    );
    expect(registered.code).toBe('OK');
    const status = await invokeTool(session, 'get_infrastructure_status', {});
    expect(status.code).toBe('OK');
    const assets = status.data as readonly {
      readonly id: string;
      readonly kind: string;
    }[];
    expect(assets).toHaveLength(3);
    expect(assets.map((asset) => asset.kind)).toContain('culvert');
    expect(assets.map((asset) => asset.kind)).toContain('grain_bin');
    expect(assets.map((asset) => asset.kind)).toContain('silo');

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 200,
          phase: 'night' as const,
        },
      },
    };
    const { advanceInfrastructureNight } = await import(
      '../../../src/farmbench/engine/infrastructure-assets.ts'
    );
    const night = advanceInfrastructureNight(
      session.run.state,
      session.run.state.clock,
    );
    expect(
      night.notices.some(
        (notice) => notice.code === 'INFRASTRUCTURE_INSPECTION_DUE',
      ),
    ).toBe(true);
  });
});

describe('disaster aid validation', () => {
  test('rejects unknown documents and acres beyond farm capacity', async () => {
    let state = await fresh('aid-validate');
    state = {
      ...state,
      events: [
        ...state.events,
        {
          id: 'EV-1',
          eventId: 'drought',
          name: 'Drought',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: 'morning',
          startTick: 0,
          expiresAtTick: 10_000,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        } as FarmState['events'][number],
      ],
    };
    const base = {
      kind: 'feed' as const,
      eventId: 'drought',
      lossDay: 100,
      reportedDay: 110,
      acres: 10,
      maxAcres: state.fields.reduce((sum, field) => sum + field.acres, 0),
    };
    expect(
      evaluateDisasterAid(
        state,
        {
          ...base,
          filedDocuments: ['not_a_document', 'loss_evidence'],
          requiredDocuments: ['feed_inventory', 'loss_evidence'],
        },
        3_000_000,
      ).code,
    ).toBe('MISSING_DOCUMENT');
    expect(
      evaluateDisasterAid(
        state,
        {
          ...base,
          acres: base.maxAcres + 1,
          filedDocuments: ['feed_inventory', 'loss_evidence'],
          requiredDocuments: ['feed_inventory', 'loss_evidence'],
        },
        3_000_000,
      ).code,
    ).toBe('INVALID_ACRES');
  });
});
