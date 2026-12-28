/** Round-319 agent-2 sweep: the chore overtime band reaches the worker estimate. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { buildObservation } from '../../farmbench/engine/observe.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import { TASK_OVERTIME_MULTIPLIER } from '../../farmbench/engine/task-assignments.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import { createRun, createSession } from '../../_elysia/app/src/benchmark.ts';
import type { SessionView } from '../../_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../_elysia/app/src/sessions/observation.ts';
import { taskWageEstimate, workerChoices } from '../src/game/worker-plan.ts';

const catalog = await loadCatalogBundle();

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r319-agent2',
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

function stateWithWorker(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: {
      ...base.labour,
      workers: [
        {
          id: 'W-1',
          role: 'hand',
          skill: 3,
          hourlyWageCents: 2000,
          shiftHours: 8,
          fatigue: 10,
          payAccruedCents: 0,
          employed: true,
        },
      ],
      wagesPayableCents: 0,
    },
  } as FarmState;
}

describe('chore overtime band', () => {
  test('publishes the engine overtime multiplier on the crew readiness view', () => {
    const observation = buildObservation(stateWithWorker());
    const crew = observation.readiness.crew.find(
      (entry) => entry.workerId === 'W-1',
    );
    expect(crew?.overtimeMultiplier).toBe(TASK_OVERTIME_MULTIPLIER);
    expect(TASK_OVERTIME_MULTIPLIER).toBe(1.5);
  });

  test('carries the multiplier into the worker choice', () => {
    const [choice] = workerChoices([
      {
        workerId: 'W-1',
        wageCentsPerHour: 2000,
        shiftHours: 8,
        overtimeMultiplier: TASK_OVERTIME_MULTIPLIER,
        fatigue: 10,
      },
    ]);
    expect(choice?.overtimeMultiplier).toBe(1.5);
  });

  test('prices overtime hours above the shift on top of base wage', () => {
    const [choice] = workerChoices([
      {
        workerId: 'W-1',
        wageCentsPerHour: 2000,
        shiftHours: 8,
        overtimeMultiplier: 1.5,
        fatigue: 10,
      },
    ]);
    const estimate = taskWageEstimate(choice, 10);
    expect(estimate.baseCents).toBe(20_000);
    expect(estimate.overtimeHours).toBe(2);
    expect(estimate.overtimeCents).toBe(2_000);
    expect(estimate.totalCents).toBe(22_000);
  });

  test('leaves a within-shift estimate at base wage and owner overtime unpaid', () => {
    const [worker] = workerChoices([
      {
        workerId: 'W-1',
        wageCentsPerHour: 2000,
        shiftHours: 8,
        overtimeMultiplier: 1.5,
      },
    ]);
    expect(taskWageEstimate(worker, 6).overtimeCents).toBeUndefined();
    const [owner] = workerChoices([
      {
        workerId: 'Owner',
        owner: true,
        wageCentsPerHour: 2000,
        shiftHours: 8,
        overtimeMultiplier: 1.5,
      },
    ]);
    expect(taskWageEstimate(owner, 10).overtimeCents).toBeUndefined();
  });

  test('surfaces the multiplier on the session workers the wizard reads', async () => {
    const run = await createRun({ seed: 'r319-overtime-session' });
    const session = createSession(run);
    const state = session.run.state;
    const worker = {
      id: 'W-1',
      role: 'hand',
      skill: 3,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 10,
      payAccruedCents: 0,
      employed: true,
    };
    session.run.state = {
      ...state,
      labour: {
        ...state.labour,
        workers: [worker],
        wagesPayableCents: 0,
      },
    } as typeof state;
    const context = await buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r319-overtime',
      round: 0,
      phase: 'morning',
    });
    const published = context.workers.find(
      (entry) => entry.workerId === 'W-1',
    );
    expect(published?.overtimeMultiplier).toBe(1.5);
  });
});
