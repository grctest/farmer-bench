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
import { ownerStatusPayload } from '../src/farmbench/engine/wellbeing-system.ts';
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

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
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
      60 + 20 - NIGHT_FATIGUE_RECOVERY_POINTS,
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

describe('EB-061 terminal owner outcome', () => {
  // @lat: [[community-welfare#Community and welfare#Owner wellbeing]]
  test('owner status publishes lifecycle status and a terminal flag', () => {
    const deceased = ownerStatusPayload({
      ownerLifecycle: { status: 'deceased', landlordMode: false },
    });
    expect(deceased.status).toBe('deceased');
    expect(deceased.terminal).toBe(true);
    expect(deceased.unavailable).toBe(true);

    const retired = ownerStatusPayload({
      ownerLifecycle: { status: 'retired', landlordMode: true },
    });
    expect(retired.status).toBe('retired');
    expect(retired.terminal).toBe(false);
    expect(retired.unavailable).toBe(true);

    const active = ownerStatusPayload({
      ownerLifecycle: { status: 'active', landlordMode: false },
    });
    expect(active.terminal).toBe(false);
    expect(active.unavailable).toBe(false);
  });

  test('get_owner_status forwards the lifecycle seam', () => {
    const state = base();
    const withLifecycle: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        ownerLifecycle: {
          status: 'deceased',
          landlordMode: false,
          deathDay: state.clock.day,
          deathYearIndex: state.clock.yearIndex,
        },
      },
    };
    const status = dataOf(invoke('get_owner_status', withLifecycle, {}));
    expect(status['status']).toBe('deceased');
    expect(status['terminal']).toBe(true);
  });
});

describe('EB-062 household off-farm income posting', () => {
  // @lat: [[community-welfare#Community and welfare#Owner wellbeing]]
  function householdState(incomeCents: number, day = 3): FarmState {
    const state = base();
    return {
      ...state,
      clock: { ...state.clock, phase: 'night' as const, day },
      extendedSystems: {
        ...state.extendedSystems,
        household: {
          drawCentsPerMonth: 90000,
          healthPct: 100,
          offFarmIncomeCents: incomeCents,
        },
      } as NonNullable<FarmState['extendedSystems']>,
    };
  }

  test('available owner posts ancillary income and cash once per day', () => {
    const first = night(householdState(5000));
    const incomePostings = first.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Ancillary off-farm income'),
    );
    expect(incomePostings).toHaveLength(1);
    expect(incomePostings[0]?.onceKey).toBe('household-off-farm-income:0:3');
    expect(incomePostings[0]?.entries).toEqual([
      { accountId: 'cash', direction: 'debit', amountCents: 5000 },
      { accountId: 'other_income', direction: 'credit', amountCents: 5000 },
    ]);
    expect(first.extendedSystems?.householdSeam?.offFarmIncomeCents).toBe(5000);

    const second = night(first);
    expect(
      second.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Ancillary off-farm income'),
      ),
    ).toHaveLength(1);
  });

  test('an unavailable owner earns no off-farm income', () => {
    const state = householdState(5000);
    const injured: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        ownerInjury: {
          unavailable: true,
          sinceDay: 3,
          sinceYearIndex: 0,
          waitingDays: 1,
          disabilityEnrolled: false,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15000,
        },
      },
    };
    const next = night(injured);
    expect(
      next.ledger.postings.some((posting) =>
        posting.memo.startsWith('Ancillary off-farm income'),
      ),
    ).toBe(false);
    expect(next.extendedSystems?.householdSeam?.offFarmIncomeCents).toBe(0);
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
    const unguarded = postFlowerCutLabour(hire(base()), input);
    expect(unguarded.posting).toBeUndefined();
    expect(unguarded.reason).toContain('cut_gloves');

    const state = hire(base());
    const guarded = postFlowerCutLabour(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          labourCompliance: {
            filings: [],
            ppe: [{ ppeId: 'cut_gloves', quantity: 1 }],
          },
        },
      },
      input,
    );
    expect(guarded.reason).toBeUndefined();
    expect(guarded.posting?.hours).toBe(12);
    expect(guarded.posting?.payCents).toBeGreaterThan(0);
  });
});
