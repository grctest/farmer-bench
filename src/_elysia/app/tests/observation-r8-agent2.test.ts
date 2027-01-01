/** Round-8 agent2 projections: work-order throughput/priority, storage inspection, herd lameness/certificate. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext, nightCloseView } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r8-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r8-agent2',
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

describe('observation round-8 agent2 projections', () => {
  test('work orders publish throughput and priority bump fields', async () => {
    const run = await createRun({ seed: 'r8-work-orders' });
    const base = createSession(run);
    const state = base.run.state;
    const patched = {
      ...state,
      workOrders: [
        {
          id: 'WO-OVERDUE-1',
          operation: 'plant',
          fieldId: state.fields[0]?.id ?? 'F-001',
          acres: 10,
          machineId: null,
          operatorId: null,
          priority: 5,
          overdueBumps: 2,
          createdTick: 0,
          dueDay: null,
          dueYearIndex: null,
          status: 'queued',
          progressPct: 25,
          totalDistanceKm: 12,
          remainingDistanceKm: 9,
          areaRateAcH: 10,
          startedTick: 4,
          lastProgressTick: 8,
          lastProgressHours: 1.5,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
        },
      ],
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r8-wo',
      round: 0,
      phase: 'morning',
    });
    const order = context.workOrders.find((row) => row.id === 'WO-OVERDUE-1');
    expect(order).toBeDefined();
    expect(order?.basePriority).toBe(3);
    expect(order?.overdueBumps).toBe(2);
    expect(order?.bumpCap).toBe(7);
    expect(order?.bumpsRemaining).toBe(5);
    expect(order?.nextBumpPriority).toBe(6);
    expect(order?.areaRateAcH).toBe(10);
    expect(order?.lastProgressHours).toBe(1.5);
    expect(order?.lastProgressTick).toBe(8);
    expect(order?.totalDistanceKm).toBe(12);
    expect(order?.remainingDistanceKm).toBe(9);
  });

  test('night close completed work orders carry throughput', () => {
    const view = nightCloseView({
      yearIndex: 0,
      day: 1,
      postingCount: 0,
      revenueCents: 0,
      expensesCents: 0,
      netCents: 0,
      events: [],
      notices: [],
      completedWorkOrders: [
        {
          id: 'WO-DONE-1',
          operation: 'plant',
          fieldId: 'F-001',
          acres: 10,
          areaRateAcH: 12,
          lastProgressHours: 2,
        },
      ],
    });
    expect(view?.completedWorkOrders[0]).toMatchObject({
      id: 'WO-DONE-1',
      areaRateAcH: 12,
      lastProgressHours: 2,
    });
  });

  test('forage lots publish the matching storage structure id', async () => {
    const run = await createRun({ seed: 'r8-forage-structure' });
    const base = createSession(run);
    const state = base.run.state;
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        forage: {
          fields: [],
          tests: [],
          lots: [
            {
              id: 'FORAGE-LOT-1',
              inventoryLotId: 'L-900',
              fieldId: state.fields[0]?.id ?? 'F-001',
              cropId: 'alfalfa',
              storageId: 'barn',
              harvestedYearIndex: 0,
              harvestedDay: 1,
              moisturePct: 12,
              qualityPct: 80,
              quantityKg: 500,
              valueCentsPerKg: 18,
              depleted: false,
            },
          ],
        },
      },
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r8-forage',
      round: 0,
      phase: 'morning',
    });
    const lot = context.desks?.equipment?.forageLots.find(
      (row) => row.lotId === 'FORAGE-LOT-1',
    );
    expect(lot?.storageStructureId).toBe('barn');
  });

  test('capacity publishes the machine fleet condition readout', async () => {
    const run = await createRun({ seed: 'r8-capacity-fleet' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r8-capacity',
      round: 0,
      phase: 'morning',
    });
    expect(context.capacity?.totalMachines).toBeGreaterThan(0);
    expect(context.capacity?.outOfServiceMachines).toBeGreaterThanOrEqual(0);
    expect(context.capacity?.lowConditionMachines).toBeGreaterThanOrEqual(0);
  });

  test('machines publish completed repair history and spend', async () => {
    const run = await createRun({ seed: 'r8-machine-repair-history' });
    const base = createSession(run);
    const state = base.run.state;
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        shop: {
          parts: [],
          bayHours: 16,
          jobs: [
            {
              id: 'JOB-DONE-1',
              machineId: 'utility_tractor_75',
              openedYearIndex: 0,
              openedDay: 2,
              readyYearIndex: 0,
              readyDay: 3,
              quoteCents: 12_500,
              labourHours: 4,
              conditionGain: 20,
              kind: 'repair',
              complete: true,
            },
          ],
        },
      },
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r8-repair',
      round: 0,
      phase: 'morning',
    });
    const machine = context.machines.find(
      (row) => row.machineId === 'utility_tractor_75',
    );
    expect(machine?.repairHistory).toMatchObject({
      completedRepairs: 1,
      completedServices: 0,
      repairSpendCents: 12_500,
      openJobs: 0,
      lastCompletedDay: 3,
    });
    expect(machine?.workshopJobs?.[0]).toMatchObject({
      jobId: 'JOB-DONE-1',
      openedDay: 2,
      openedYearIndex: 0,
    });
  });

  test('storage structures publish the linked inspection due day', async () => {
    const run = await createRun({ seed: 'r8-storage-inspection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r8-storage',
      round: 0,
      phase: 'morning',
    });
    const structure = context.desks?.storage?.structures.find(
      (row) => row.id === 'grain_bin_hopper',
    );
    expect(structure?.inspectionDueDay).toBe(160);
    expect(structure?.inspectionDue).toBe(
      session.run.state.clock.day >= 160,
    );
  });

  test('herds publish lameness score and the latest movement certificate', async () => {
    const run = await createRun({ seed: 'r8-herd-lameness' });
    const base = createSession(run);
    const state = base.run.state;
    const source = state.livestock[0]!;
    const patched = {
      ...state,
      livestock: [
        {
          ...source,
          id: 'H-002',
          speciesId: 'dairy_cow',
          head: 500,
          healthPct: 60,
          movements: [
            {
              id: 'MV-H-002-1',
              kind: 'sale',
              head: 5,
              certificateId: 'MOV-0-1-H-002-1',
              yearIndex: 0,
              day: 1,
            },
          ],
        },
      ],
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r8-herd',
      round: 0,
      phase: 'morning',
    });
    const herd = context.herds.find((row) => row.id === 'H-002');
    expect(herd?.lamenessScore).toBe(2);
    expect(herd?.lamenessBand).toBe('cull');
    expect(herd?.movementCertificate).toMatchObject({
      movementId: 'MV-H-002-1',
      kind: 'sale',
      head: 5,
      certificateId: 'CERT-NATIVE-H-002',
      hasCertificate: true,
    });
  });
});
