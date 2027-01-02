import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#machineview-r4]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-machineview',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('machine view projection', () => {
  test('publishes catalog attributes, shop parts, workshop jobs and cold exposure', async () => {
    const run = await createRun({ seed: 'machineview-r4' });
    const base = createSession(run);
    const state = base.run.state;
    const patched = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) => {
          if (machine.machineId === 'utility_tractor_75') {
            return { ...machine, equipmentId: 'skid_loader' };
          }
          if (machine.machineId === 'grain_header_20ft') {
            return {
              ...machine,
              coldStartRiskPct: 32,
              coldExposureCount: 2,
              lastColdExposureDay: 12,
              lastColdExposureYearIndex: 0,
            };
          }
          return machine;
        }),
      },
      workOrders: [
        {
          id: 'WO-PAUSED-1',
          operation: 'plant',
          fieldId: 'F-001',
          acres: 10,
          machineId: 'utility_tractor_75',
          operatorId: null,
          priority: 0,
          createdTick: 0,
          dueDay: null,
          dueYearIndex: null,
          status: 'paused_operator',
          progressPct: 0,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 10,
          startedTick: null,
          lastProgressTick: null,
          pausedReason: 'machine breakdown',
          pausedDay: 1,
          pausedYearIndex: 0,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        shop: {
          parts: [
            { partId: 'bearing', quantity: 2, arrivesDay: null },
            { partId: 'shear_pin', quantity: 3, arrivesDay: 4, arrivesYearIndex: 0 },
          ],
          jobs: [
            {
              id: 'JOB-1',
              machineId: 'utility_tractor_75',
              openedYearIndex: 0,
              openedDay: 2,
              readyDay: 5,
              readyYearIndex: 0,
              quoteCents: 12_345,
              labourHours: 4,
              conditionGain: 20,
              kind: 'repair',
              complete: false,
            },
          ],
          bayHours: 16,
        },
      },
    } as unknown as typeof state;
    const session = {
      ...base,
      run: { ...base.run, state: patched },
    };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const loader = context.machines.find(
      (machine) => machine.machineId === 'utility_tractor_75',
    );
    expect(loader?.kind).toBe('loader');
    expect(loader?.mount).toBeDefined();
    expect(loader?.ratedLoadT).toBe(1.5);
    expect(loader?.suitableConstructTasks).toEqual([
      'grade',
      'dig',
      'lift',
      'carry',
    ]);
    expect(loader?.tier).toBeDefined();
    expect(
      loader?.parts?.find((part) => part.partId === 'bearing'),
    ).toMatchObject({ label: 'Bearing', onHand: 2, inbound: 0 });
    expect(
      loader?.parts?.find((part) => part.partId === 'shear_pin'),
    ).toMatchObject({ onHand: 0, inbound: 3, arrivesDay: 4 });
    expect(loader?.workshopJobs?.[0]).toMatchObject({
      jobId: 'JOB-1',
      kind: 'repair',
      complete: false,
      quoteCents: 12_345,
      conditionGain: 20,
      readyDay: 5,
    });
    expect(loader?.pausedWorkOrderIds).toEqual(['WO-PAUSED-1']);

    const header = context.machines.find(
      (machine) => machine.machineId === 'grain_header_20ft',
    );
    expect(header?.cropScope).toContain('soybean');
    expect(header?.coldExposureCount).toBe(2);
    expect(header?.lastColdExposureDay).toBe(12);
    expect(header?.coldStartRiskPct).toBe(32);
    expect(
      header?.calibrationKinds?.find((entry) => entry.kind === 'planter'),
    ).toEqual({ kind: 'planter', intervalDays: 365 });
    expect((header?.calibrationKinds ?? []).length).toBeGreaterThan(5);
  });
});
