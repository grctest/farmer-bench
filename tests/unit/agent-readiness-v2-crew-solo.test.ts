/** Regressions for the remaining crew and solo readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  externalLaborAllowed,
  moraleBand,
  resignationRisk,
} from '../../src/farmbench/engine/labour-management.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { onboardingPhaseForDay } from '../../src/farmbench/engine/task-assignments.ts';
import {
  delegationQuality,
  workerPerformanceReport,
} from '../../src/farmbench/engine/worker-performance.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  findTool,
  toolAcceptsDryRun,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v2-crew-solo]]
const catalog = await loadCatalogBundle();

describe('crew CF-5 / NEW-1', () => {
  test('morale band and resignation risk reach the worker performance report', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: {
        workers: [
          {
            id: 'W-1',
            role: 'field',
            skill: 1,
            fatigue: 40,
            hourlyWageCents: 2000,
            shiftHours: 8,
            employed: true,
            morale: 30,
            payAccruedCents: 0,
          },
        ],
        wagesPayableCents: 1000,
        payrollOverdueDays: 3,
      },
    };
    const report = workerPerformanceReport(state, 'W-1');
    expect(report?.moraleBand).toBe(moraleBand(30));
    expect(report?.resignationRisk).toBe(resignationRisk(40, true));
    expect(report?.resignationRisk).toBeGreaterThan(resignationRisk(40, false));
    expect(onboardingPhaseForDay(90)).toBe('planting');
    expect(onboardingPhaseForDay(180)).toBe('field');
    expect(onboardingPhaseForDay(260)).toBe('harvest');
  });

  test('coached hands earn better chore quality than identical uncoached hands', async () => {
    const run = await createRun({ seed: 'crew-coaching-regression' });
    const worker = {
      id: 'W-COACH',
      role: 'field' as const,
      skill: 0.79,
      fatigue: 0,
      hourlyWageCents: 2000,
      shiftHours: 8,
      employed: true,
      morale: 75,
      payAccruedCents: 0,
    };
    const withSeam: FarmState = {
      ...run.state,
      labour: { workers: [worker], wagesPayableCents: 0 },
      workerSeams: [
        {
          workerId: worker.id,
          performanceScore: 0.98,
          reliabilityScore: 0.95,
          noShowProb: 0,
          escalationContact: 'foreman',
        },
      ],
    };
    const withoutSeam: FarmState = {
      ...run.state,
      labour: { workers: [worker], wagesPayableCents: 0 },
      workerSeams: [
        {
          workerId: worker.id,
          performanceScore: 0.5,
          reliabilityScore: 0.95,
          noShowProb: 0,
          escalationContact: 'foreman',
        },
      ],
    };
    const invoke = (state: FarmState) => {
      const definition = findTool('assign_task');
      if (definition === undefined) throw new Error('assign_task missing');
      return definition.invoke(
        state,
        {
          kind: 'water_round',
          workerId: worker.id,
          instructionText: 'Check the water line at field F-001 today',
          targetId: 'F-001',
        },
        { catalog: run.catalog, seed: run.seed } as never,
      );
    };
    const coached = invoke(withSeam);
    const uncoached = invoke(withoutSeam);
    expect(coached.code).toBe('OK');
    expect(uncoached.code).toBe('OK');
    expect((coached.data as { workQuality?: string }).workQuality).toBe('good');
    expect((uncoached.data as { workQuality?: string }).workQuality).not.toBe(
      'good',
    );
  });
});

describe('crew CF-8 / CF-9 / CF-10a', () => {
  test('canonical delegation status uses the new payload field names', () => {
    const definition = findTool('get_delegation_status');
    expect(definition?.domain).toBe('delegation');
    const base = buildStartingState(catalog);
    const result = definition?.invoke(base, {}, undefined) as {
      data: Record<string, unknown>;
    };
    expect(result.data).toHaveProperty('runnerDelegationRecords');
    expect(result.data).toHaveProperty('orgSupervisors');
    expect(result.data).toHaveProperty('lifecycleTasks');
    expect(result.data).not.toHaveProperty('supervisors');
  });

  test('delegation quality ignores the done-task work-quality tier', () => {
    const base = buildStartingState(catalog);
    const task = {
      id: 'TASK-1',
      kind: 'water_round' as const,
      workerId: 'W-1',
      status: 'done' as const,
      yearIndex: 0,
      day: 1,
    };
    const good = delegationQuality({
      ...base,
      taskAssignments: [{ ...task, workQuality: 'good' }],
    });
    const poor = delegationQuality({
      ...base,
      taskAssignments: [{ ...task, workQuality: 'poor' }],
    });
    expect(good).toBe(poor);
  });

  test('payroll clears due markers when the balance reaches zero', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: {
        workers: [],
        wagesPayableCents: 1000,
        payrollDueDay: 3,
        payrollDueYearIndex: 0,
        payrollOverdueDays: 5,
        payrollPenaltyAssessedCents: 42,
      },
    };
    const definition = findTool('pay_payroll');
    if (definition === undefined) throw new Error('pay_payroll missing');
    const result = definition.invoke(state, { amountCents: 1000 }, undefined);
    expect(result.code).toBe('OK');
    expect(result.state.labour?.payrollDueDay).toBeUndefined();
    expect(result.state.labour?.payrollDueYearIndex).toBeUndefined();
    expect(result.state.labour?.payrollOverdueDays).toBe(0);
    expect(result.state.labour?.payrollPenaltyAssessedCents).toBe(42);
  });
});

describe('solo labor configuration', () => {
  test('external labor gating hides hiring and delegation tools', () => {
    const base = buildStartingState(catalog);
    const solo: FarmState = {
      ...base,
      runConfig: { ...base.runConfig, allowExternalLabor: false },
    };
    expect(externalLaborAllowed(base)).toBe(true);
    expect(externalLaborAllowed(solo)).toBe(false);
    expect(findTool('hire_worker')?.available?.(solo)).toBe(false);
    expect(findTool('assign_task')?.available?.(solo)).toBe(false);
  });
});

describe('solo S5 / S6 / S7 / N2', () => {
  test('round advisories and phaseClosing flag are published', async () => {
    const run = await createRun({ seed: 'solo-rounds-regression' });
    const session = createSession(run);
    const responses = [];
    for (let index = 0; index < 4; index += 1) {
      responses.push(await invokeTool(session, 'get_observation', {}));
    }
    const last = responses[3];
    if (last === undefined) throw new Error('missing response');
    expect(last.roundsLeft).toBe(1);
    expect(last.phaseClosing).toBe(true);
    expect(last.advisory?.code).toBe('ROUND_BUDGET_LOW');
  });

  test('end_day outside reflection is rejected with a skipped-day preview', async () => {
    const run = await createRun({ seed: 'solo-endday-regression' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'end_day', {});
    expect(rejected.ok).toBe(false);
    expect(rejected.data).toMatchObject({
      reason: 'NOT_IN_REFLECTION',
      skippedDay: { enablingTool: 'advance_one_day' },
    });
    expect(session.run.state.clock.day).toBe(run.state.clock.day);

    const advanced = await invokeTool(session, 'advance_one_day', {});
    expect(advanced.code).toBe('OK');
    expect(session.run.state.clock.day).toBe(run.state.clock.day + 1);
  });
});

describe('adaptive S6 dry-run coverage', () => {
  test('newly covered domains accept the dry_run flag', () => {
    for (const name of ['create_lease', 'spray_field', 'manage_livestock']) {
      expect(toolAcceptsDryRun(name)).toBe(true);
    }
    expect(toolAcceptsDryRun('get_observation')).toBe(false);
  });
});
