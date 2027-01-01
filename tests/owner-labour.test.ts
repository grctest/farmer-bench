/** Owner labour, wellbeing and off-farm income remediation regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../src/farmbench/core/calendar.ts';
import {
  NIGHT_FATIGUE_RECOVERY_POINTS,
  postFlowerCutLabour,
  type WorkerState,
} from '../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../src/farmbench/engine/labor-system.ts';
import { PPE_PROFILES } from '../src/farmbench/engine/labour-compliance.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'owner-labour-remediation';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: { catalog?: typeof catalog } = { catalog },
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { ...context, seed: SEED });
}

function withWorker(state: FarmState, patch: Partial<WorkerState>): FarmState {
  const workers = state.labour?.workers ?? [];
  const worker = workers[0];
  if (worker === undefined) throw new Error('a hired hand is required');
  return {
    ...state,
    labour: {
      workers: workers.map((candidate) =>
        candidate.id === worker.id ? { ...candidate, ...patch } : candidate,
      ),
      wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function night(state: FarmState): FarmState {
  const clock = { ...state.clock, phase: 'night' as const };
  return createLaborSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: SEED },
  );
}

function hire(state: FarmState, wage = 2000): FarmState {
  const result = invoke('hire_worker', state, {
    workerId: 'W-H',
    role: 'field',
    skill: 1,
    hourlyWageCents: wage,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

describe('EB-054 night fatigue recovery', () => {
  // @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
  test('every surviving hand sheds twelve points and exposure is charged separately', () => {
    const exposed = night(
      withWorker(hire(base()), {
        fatigue: 80,
        nightWorkExposure: 2,
        nightWorkRecoveryDays: 1,
      }),
    );
    expect(exposed.labour?.workers[0]?.fatigue).toBe(
      80 + 2 * 5 - NIGHT_FATIGUE_RECOVERY_POINTS,
    );

    const injured = night(
      withWorker(hire(base()), {
        fatigue: 80,
        nightWorkExposure: 1,
        injury: {
          kind: 'strain',
          severity: 'minor',
          daysRemaining: 3,
        },
      }),
    );
    expect(injured.labour?.workers[0]?.fatigue).toBe(
      80 + 5 - NIGHT_FATIGUE_RECOVERY_POINTS,
    );

    const overtimeState = hire(base());
    const overtime = night(
      withWorker(
        {
          ...overtimeState,
          workerSeams: [
            {
              workerId: overtimeState.labour?.workers[0]?.id ?? 'W-H',
              hoursWorkedToday: 12,
              hoursWorkedTodayDay: absoluteRunDay(
                overtimeState.clock.yearIndex,
                overtimeState.clock.day,
              ),
            },
          ],
        },
        { fatigue: 60, shiftHours: 8 },
      ),
    );
    expect(overtime.labour?.workers[0]?.fatigue).toBe(
      60 + 20 - NIGHT_FATIGUE_RECOVERY_POINTS * 0.5,
    );
  });
});

describe('EB-058 catalog wage bands', () => {
  // @lat: [[machinery-labor#Machinery, labor, and stores#Hiring, morale, and comp]]
  test('a hire without catalog wage bands is refused with CATALOG_REQUIRED', () => {
    const args = {
      workerId: 'W-C',
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
    };
    expect(invoke('hire_worker', base(), args, {}).code).toBe(
      'CATALOG_REQUIRED',
    );
    expect(
      invoke('hire_worker', base(), args, {
        catalog: {} as typeof catalog,
      }).code,
    ).toBe('CATALOG_REQUIRED');
    expect(invoke('hire_worker', base(), args).code).toBe('OK');
  });

  test('a catalog-backed wage outside the role band is refused', () => {
    expect(
      invoke('hire_worker', base(), {
        workerId: 'W-B',
        role: 'field',
        skill: 1,
        hourlyWageCents: 100,
      }).code,
    ).toBe('WAGE_OUT_OF_BAND');
  });
});

describe('EB-070 flower cut PPE', () => {
  // @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
  test('cut-resistant gloves are published, priced and enforced at a flower cut', () => {
    expect(PPE_PROFILES['cut_gloves']).toBeDefined();
    const input = {
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: 1,
      acres: 1,
      workerId: 'W-H',
    };
    const crewed = hire(base());
    const lead = crewed.labour?.workers[0];
    if (lead === undefined) throw new Error('missing hired hand');
    const workers = [
      lead,
      ...Array.from({ length: 3 }, (_, index) => ({
        ...lead,
        id: `W-H-${index + 2}`,
      })),
    ];
    const workerSeams = workers.map((worker) => ({
      workerId: worker.id,
      specialty: 'flower_cutter',
      specialtySkill: worker.skill,
    }));
    const crewState: FarmState = {
      ...crewed,
      labour: { workers, wagesPayableCents: 0 },
      workerSeams: workerSeams as never,
    };
    const unguarded = postFlowerCutLabour(crewState, input);
    expect(unguarded.posting).toBeUndefined();
    expect(unguarded.reason).toContain('cut_gloves');

    const guarded = postFlowerCutLabour(
      {
        ...crewState,
        extendedSystems: {
          ...crewState.extendedSystems,
          labourCompliance: {
            filings: [],
            ppe: [{ ppeId: 'cut_gloves', quantity: 1 }],
          },
        },
      },
      input,
    );
    expect(guarded.reason).toBeUndefined();
    expect(guarded.posting?.hours).toBe(3);
    expect(guarded.posting?.payCents).toBeGreaterThan(0);
  });
});
