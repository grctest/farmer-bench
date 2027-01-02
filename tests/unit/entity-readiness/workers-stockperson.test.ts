/** Acceptance regressions for the stockperson entity-readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  ORG_OWNER_ID,
  verifyTask,
} from '../../../src/farmbench/engine/delegation.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  choreHoursByOperatorForState,
  choreHoursForWorkerOnDay,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-stockperson]]
const SEED = 'workers-stockperson';
const catalog = await loadCatalogBundle();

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

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function hired(state: FarmState, workerId: string, skill = 1): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role: 'livestock',
    skill,
    hourlyWageCents: 2000,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function specialised(state: FarmState, workerId: string): FarmState {
  const result = invoke('manage_workforce', state, {
    action: 'specialty',
    workerId,
    specialty: 'stockperson',
  });
  expect(result.code).toBe('OK');
  // Night stock chores are gated on installed working lights.
  return {
    ...result.state,
    extendedSystems: {
      ...result.state.extendedSystems,
      security: {
        controls: [
          {
            id: 'SEC-yard-lighting',
            siteId: 'yard',
            controlId: 'lighting',
            installedYearIndex: result.state.clock.yearIndex,
            installedDay: result.state.clock.day,
            conditionPct: 100,
          },
        ],
        alarms: [],
      },
    },
  };
}

function nightChore(workerId: string): Record<string, unknown> {
  return {
    kind: 'night_check',
    workerId,
    instructionText: 'Check the stock in H-001 through the night',
    stopRule: 'call the owner if any animal is down',
  };
}

describe('SP-02 stock specialty gates chore binding', () => {
  test('qualified stockperson binds a night check', () => {
    const state = specialised(hired(base(), 'W-SP'), 'W-SP');
    const result = invoke('assign_task', state, nightChore('W-SP'));
    expect(result.code).toBe('OK');
    expect(result.state.taskAssignments?.length).toBe(1);
  });

  test('a worker without the specialty is rejected without mutation', () => {
    const state = hired(base(), 'W-SP');
    const result = invoke('assign_task', state, {
      ...nightChore('W-SP'),
      kind: 'lambing_watch',
    });
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(dataOf(result)['requiredSpecialty']).toBe('stockperson');
    expect(dataOf(result)['enablingTool']).toBe('manage_workforce');
    expect(result.state).toBe(state);
  });
});

describe('SP-03 failed critical review is recoverable', () => {
  function failedWithholding(): FarmState {
    const state = base();
    return {
      ...state,
      labour: {
        workers: [
          {
            id: 'W-SP',
            role: 'livestock',
            skill: 1,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            withheldPayCents: 12_000,
          },
        ],
        wagesPayableCents: 5_000,
      },
      taskAssignments: [
        {
          id: 'TASK-F',
          kind: 'lambing_watch',
          workerId: 'W-SP',
          status: 'failed',
          managerId: ORG_OWNER_ID,
          hours: 6,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
      ],
    };
  }

  test('owner re-review releases the withholding to wages payable', () => {
    const state = failedWithholding();
    const result = verifyTask(state, 'TASK-F', 'ok', ORG_OWNER_ID);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.taskAssignments?.[0]?.status).toBe('verified');
    expect(result.state.labour?.workers[0]?.withheldPayCents).toBe(0);
    expect(result.state.labour?.wagesPayableCents).toBe(17_000);
  });

  test('a non-owner cannot re-open the failed task or release cash', () => {
    const state = failedWithholding();
    const result = verifyTask(state, 'TASK-F', 'ok', 'W-FORE');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('NOT_TASK_MANAGER');
    expect(state.labour?.workers[0]?.withheldPayCents).toBe(12_000);
  });
});

describe('SP-04 drench uses persisted FEC readings', () => {
  test('caller FEC is ignored when a diagnostic is on record', () => {
    let state = base();
    state = invoke('schedule_health_programme', state, {
      herdId: 'H-001',
      kind: 'fec',
    }).state;
    state = invoke('run_herd_diagnostic', state, {
      herdId: 'H-001',
      kind: 'fec',
    }).state;
    const scheduled = invoke('manage_herd_work', state, {
      action: 'schedule',
      herdId: 'H-001',
      kind: 'drench',
    });
    expect(scheduled.code).toBe('OK');
    const forged = invoke('manage_herd_work', scheduled.state, {
      action: 'drench',
      sessionId: dataOf(scheduled)['id'],
      product: 'wormer',
      fecEpg: 9999,
    });
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['ignoredArgs']).toContain('fecEpg');
    expect(dataOf(forged)['withdrawalTicks']).toBe(56);
    const clean = invoke('manage_herd_work', scheduled.state, {
      action: 'drench',
      sessionId: dataOf(scheduled)['id'],
      product: 'wormer',
    });
    expect(dataOf(forged)['efficacy']).toBe(dataOf(clean)['efficacy']);
  });

  test('no diagnostic or parasite programme fails before mutation', () => {
    const scheduled = invoke('manage_herd_work', base(), {
      action: 'schedule',
      herdId: 'H-001',
      kind: 'drench',
    });
    const result = invoke('manage_herd_work', scheduled.state, {
      action: 'drench',
      sessionId: dataOf(scheduled)['id'],
      product: 'wormer',
      fecEpg: 9999,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(result)['enablingTool']).toBe('run_herd_diagnostic');
    expect(
      result.state.extendedSystems?.herdWork?.sessions.find(
        (session) => session.id === dataOf(scheduled)['id'],
      )?.complete,
    ).not.toBe(true);
  });
});

describe('SP-05 and SP-06 observation surfaces specialty and enabling tools', () => {
  test('assigned specialty lists qualified stock chores and due alerts name their tool', () => {
    let state = specialised(hired(base(), 'W-SP'), 'W-SP');
    state = invoke('schedule_health_programme', state, {
      herdId: 'H-001',
      kind: 'fec',
    }).state;
    const observation = buildObservation(state);
    const crew = observation.readiness?.crew.find(
      (entry) => entry.workerId === 'W-SP',
    );
    expect(crew?.specialty).toBe('stockperson');
    expect(crew?.stockChoresQualified).toContain('night_check');
    expect(crew?.stockChoresQualified).toContain('lambing_watch');
    expect(crew?.stockChoresQualified).toContain('feeding_assist');
    const alert = observation.alerts.find(
      (entry) => entry.id === 'health:H-001:fec',
    );
    expect(alert?.enablingTool).toBe('run_herd_diagnostic');
    expect(dataOf({ data: alert?.data })['herdId']).toBe('H-001');
  });

  test('unassigned specialty and no due work produce no stock hints', () => {
    const observation = buildObservation(hired(base(), 'W-SP'));
    const crew = observation.readiness?.crew.find(
      (entry) => entry.workerId === 'W-SP',
    );
    expect(crew?.specialty).toBeNull();
    expect(crew?.stockChoresQualified).toHaveLength(0);
    expect(
      observation.alerts.some((entry) => entry.id.startsWith('health:')),
    ).toBe(false);
  });
});

describe('SP-08 vaccination needs the vet-assistant credential', () => {
  function vaccinatedState(certifications: readonly string[]): FarmState {
    let state = specialised(hired(base(), 'W-SP'), 'W-SP');
    state = invoke('schedule_health_programme', state, {
      herdId: 'H-001',
      kind: 'vaccinate',
    }).state;
    return {
      ...state,
      labour: {
        ...state.labour!,
        workers: state.labour!.workers.map((worker) =>
          worker.id === 'W-SP' ? { ...worker, certifications } : worker,
        ),
      },
    };
  }

  test('a certified operator runs the vaccination', () => {
    const state = vaccinatedState(['vet_assistant']);
    const result = invoke('run_herd_diagnostic', state, {
      herdId: 'H-001',
      kind: 'vaccinate',
      operatorId: 'W-SP',
    });
    expect(result.code).toBe('OK');
  });

  test('an uncertified operator is rejected before any fee posts', () => {
    const state = vaccinatedState([]);
    const result = invoke('run_herd_diagnostic', state, {
      herdId: 'H-001',
      kind: 'vaccinate',
      operatorId: 'W-SP',
    });
    expect(result.code).toBe('CERT_REQUIRED');
    expect(result.state).toBe(state);
  });
});

describe('SP-11 night exposure is tracked on the hired hand', () => {
  test('night chores raise the worker exposure count, day chores do not', () => {
    let state = specialised(hired(base(), 'W-SP'), 'W-SP');
    const night = invoke('assign_task', state, nightChore('W-SP'));
    expect(night.code).toBe('OK');
    state = night.state;
    expect(
      state.workerSeams?.find((seam) => seam.workerId === 'W-SP')
        ?.nightExposureCount,
    ).toBe(1);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const day = invoke('assign_task', state, {
      kind: 'water_round',
      workerId: 'W-SP',
      targetId: fieldId,
      instructionText: 'Walk the water round on the field today',
    });
    expect(day.code).toBe('OK');
    expect(
      day.state.workerSeams?.find((seam) => seam.workerId === 'W-SP')
        ?.nightExposureCount,
    ).toBe(1);
  });
});

describe('SP-12 stock-health tools bind a qualified operator', () => {
  test('a rested stockperson can run herd work and a species chore', () => {
    const state = specialised(hired(base(), 'W-SP'), 'W-SP');
    const scheduled = invoke('manage_herd_work', state, {
      action: 'schedule',
      herdId: 'H-001',
      kind: 'weigh',
      operatorId: 'W-SP',
    });
    expect(scheduled.code).toBe('OK');
    const chore = invoke('perform_species_chore', state, {
      herdId: 'H-001',
      choreId: 'check_brooder',
      operatorId: 'W-SP',
    });
    expect(chore.code).toBe('OK');
  });

  test('a worker without the specialty is rejected before mutation', () => {
    const state = hired(base(), 'W-SP');
    const scheduled = invoke('manage_herd_work', state, {
      action: 'schedule',
      herdId: 'H-001',
      kind: 'weigh',
      operatorId: 'W-SP',
    });
    expect(scheduled.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(dataOf(scheduled)['enablingTool']).toBe('manage_workforce');
    expect(scheduled.state).toBe(state);
    const chore = invoke('perform_species_chore', state, {
      herdId: 'H-001',
      choreId: 'check_brooder',
      operatorId: 'W-SP',
    });
    expect(chore.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(chore.state).toBe(state);
  });
});

describe('SP-07 one-off chore hours are a persisted daily capacity claim', () => {
  test('assign_task stores effective hours and get_action_capacity reports them', () => {
    const state = specialised(hired(base(), 'W-SP'), 'W-SP');
    const day = absoluteRunDay(state.clock.yearIndex, state.clock.day);
    const assigned = invoke('assign_task', state, nightChore('W-SP'));
    expect(assigned.code).toBe('OK');
    const effectiveHours = Number(dataOf(assigned)['effectiveHours']);
    expect(Number.isFinite(effectiveHours)).toBe(true);
    const seam = assigned.state.workerSeams?.find(
      (entry) => entry.workerId === 'W-SP',
    );
    expect(seam?.choreHoursTodayDay).toBe(day);
    expect(seam?.choreHoursToday).toBe(effectiveHours);
    expect(
      choreHoursForWorkerOnDay(
        assigned.state,
        'W-SP',
        state.clock.yearIndex,
        state.clock.day,
      ),
    ).toBe(effectiveHours);
    expect(choreHoursByOperatorForState(assigned.state).get('W-SP')).toBe(
      effectiveHours,
    );
    const capacity = invoke('get_action_capacity', assigned.state, {});
    expect(capacity.code).toBe('OK');
    const capacityData = dataOf(capacity);
    expect(capacityData['choreHoursReserved']).toBe(effectiveHours);
    expect(capacityData['choreHoursByOperator']).toMatchObject({
      'W-SP': effectiveHours,
    });
  });
});
