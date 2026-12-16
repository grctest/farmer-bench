/** Deduped hire/delegation acceptance regressions (FW, SH, LOG, EO, SP). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { verifyTask } from '../../src/farmbench/engine/delegation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { TaskAssignmentState } from '../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#workerfixes-hire-delegation]]
const catalog = await loadCatalogBundle();
const SEED = 'workerfixes-hire';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function hire(
  state: FarmState,
  workerId: string,
  role = 'operator',
  extra: Record<string, unknown> = {},
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role,
    skill: 1,
    shiftHours: 8,
    ...extra,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function task(id: string, overrides: Partial<TaskAssignmentState> = {}) {
  return {
    id,
    kind: 'water_round' as const,
    workerId: 'W-H',
    status: 'accepted' as const,
    managerId: 'W-F',
    yearIndex: 0,
    day: 1,
    hours: 4,
    ...overrides,
  };
}

describe('deduped role wage bands (FW-01 field, LW-01, LOG-003, EO-01)', () => {
  const cases = [
    { role: 'field', min: 1500, max: 2600 },
    { role: 'livestock', min: 1600, max: 2800 },
    { role: 'logistics', min: 1700, max: 3000 },
    { role: 'operator', min: 1800, max: 3200 },
    { role: 'foreman', min: 1800, max: 3200 },
  ];

  test('each role is bounded by its own catalog band', () => {
    for (const { role, min, max } of cases) {
      const accepted = invoke('hire_worker', base(), {
        role,
        skill: 1,
        hourlyWageCents: min,
      });
      expect(accepted.code).toBe('OK');
      const tooLow = invoke('hire_worker', base(), {
        role,
        skill: 1,
        hourlyWageCents: min - 1,
      });
      expect(tooLow.code).toBe('WAGE_OUT_OF_BAND');
      expect(dataOf(tooLow)).toMatchObject({ min, max });
      const tooHigh = invoke('hire_worker', base(), {
        role,
        skill: 1,
        hourlyWageCents: max + 1,
      });
      expect(tooHigh.code).toBe('WAGE_OUT_OF_BAND');
    }
  });
});

describe('deduped hire-time credential and radius integrity (FW-03, SH-02, LOG-002, LOG-006)', () => {
  test('exam credentials cannot be declared at hire', () => {
    const opening = base();
    for (const cert of [
      'sprayer_applicator',
      'wps_handler',
      'cdl',
      'equipment_training',
    ]) {
      const result = invoke('hire_worker', opening, {
        role: 'logistics',
        skill: 1,
        certifications: [cert],
      });
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(dataOf(result)).toMatchObject({
        field: 'certifications',
        enablingTool: 'manage_workforce',
      });
      expect(result.state).toBe(opening);
    }
  });

  test('a caller CDL radius is ignored rather than persisted', () => {
    const result = invoke('hire_worker', base(), {
      role: 'logistics',
      skill: 1,
      cdlExemptMiles: 1000,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toMatchObject({
      cdlExemptMiles: 1000,
    });
  });

  test('a seeded market ask supplies the wage when none is declared', () => {
    const result = invoke('hire_worker', base(), {
      role: 'field',
      index: 0,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['wageBasis']).toBe('market');
    expect(dataOf(result)['marketWageAskCents']).toBeDefined();
  });
});

describe('deduped review authority (FW-02, FW-08, SP-03)', () => {
  test('a foreman needs an explicit policy grant to review', () => {
    let state = hire(base(), 'W-F', 'foreman');
    state = hire(state, 'W-H', 'field');
    const withTask: FarmState = {
      ...state,
      taskAssignments: [task('TASK-REVIEW')],
    };
    const denied = invoke('verify_task', withTask, {
      taskId: 'TASK-REVIEW',
      outcome: 'ok',
      reviewerId: 'W-F',
    });
    expect(denied.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(dataOf(denied)['enablingTool']).toBe('set_autonomy_policy');
  });

  test('an owner may re-open a failed critical ticket and release its hold', () => {
    const hired = hire(base(), 'W-H', 'field');
    const withheld = {
      ...hired,
      labour: {
        workers:
          hired.labour?.workers.map((worker) =>
            worker.id === 'W-H'
              ? { ...worker, withheldPayCents: 8_000 }
              : worker,
          ) ?? [],
        wagesPayableCents: 0,
      },
      taskAssignments: [
        task('TASK-FAILED', {
          kind: 'lambing_watch',
          status: 'failed',
        }),
      ],
    };
    const result = verifyTask(withheld, 'TASK-FAILED', 'ok', 'W-owner');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.taskAssignments?.[0]?.status).toBe('verified');
    expect(result.state.labour?.wagesPayableCents).toBe(8_000);
    expect(
      result.state.labour?.workers.find((worker) => worker.id === 'W-H')
        ?.withheldPayCents,
    ).toBe(0);
  });

  test('a non-owner cannot re-open a failed critical ticket', () => {
    let state = hire(base(), 'W-F', 'foreman');
    state = hire(state, 'W-H', 'field');
    const failed: FarmState = {
      ...state,
      taskAssignments: [
        task('TASK-FAILED', { kind: 'lambing_watch', status: 'failed' }),
      ],
    };
    const result = verifyTask(failed, 'TASK-FAILED', 'ok', 'W-F');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('NOT_TASK_MANAGER');
  });
});

describe('deduped chore effects (FW-01 foreman, FW-04 field)', () => {
  test('a water round writes a real watering event', () => {
    let state = hire(base(), 'W-H', 'field');
    state = invoke('manage_workforce', state, {
      action: 'specialty',
      workerId: 'W-H',
      specialty: 'stockperson',
    }).state;
    const result = invoke('assign_task', state, {
      kind: 'water_round',
      workerId: 'W-H',
      targetId: 'F-001',
      hours: 1,
      instructionText: 'Run the water round on F-001 before noon today',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['wateredFieldId']).toBe('F-001');
    expect(result.state.water?.irrigationEvents?.[0]?.fieldId).toBe('F-001');
  });

  test('a scouting transect persists a worker observation on the field', () => {
    const state = hire(base(), 'W-H', 'field');
    const result = invoke('assign_task', state, {
      kind: 'scouting_transect',
      workerId: 'W-H',
      targetId: 'F-001',
      hours: 2,
      instructionText: 'Walk a scouting transect on F-001 for pests today',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['scoutingFieldId']).toBe('F-001');
    expect(
      result.state.fields.find((field) => field.id === 'F-001')?.scoutingHistory
        ?.length,
    ).toBeGreaterThan(0);
  });

  test('a chore without a resolvable target leaves state untouched', () => {
    const state = hire(base(), 'W-H', 'field');
    const result = invoke('assign_task', state, {
      kind: 'water_round',
      workerId: 'W-H',
      hours: 1,
      instructionText: 'Run the water round',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['field']).toBe('targetId');
    expect(result.state).toBe(state);
  });
});
