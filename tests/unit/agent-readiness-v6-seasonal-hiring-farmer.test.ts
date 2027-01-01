/** Regression tests for agent-readiness-v6 seasonal-hiring-farmer F-01..F-05. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import type { WorkerState } from '../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { labourReserveObservation } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#agent-readiness-v6-seasonal-hiring-farmer]]
const catalog = await loadCatalogBundle();
const SEED = 'agent-readiness-v6-seasonal-hiring-farmer';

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
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withWorker(
  state: FarmState,
  id: string,
  wageCents: number,
  timeOffDays?: number,
): { state: FarmState; worker: WorkerState } {
  const worker: WorkerState = {
    id,
    role: 'field',
    skill: 0.5,
    hourlyWageCents: wageCents,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    hiredDay: state.clock.day,
    hiredYearIndex: state.clock.yearIndex,
    morale: 75,
    ...(timeOffDays === undefined ? {} : { timeOffDays }),
  };
  return {
    state: {
      ...state,
      labour: {
        workers: [worker],
        wagesPayableCents: 0,
      },
    },
    worker,
  };
}

describe('F-01 bare-hire reliability is capped by the seeded weekly pool', () => {
  test('a no-index hire cannot exceed the week best seeded reliability', () => {
    const state = base();
    const market = invoke('get_hire_market', state, {});
    const candidates = dataOf(market)['candidates'] as {
      reliabilityScore: number;
    }[];
    const poolMax = Math.max(
      ...candidates.map((candidate) => candidate.reliabilityScore),
    );
    expect(poolMax).toBeLessThan(0.98);
    const hired = invoke('hire_worker', state, {
      workerId: 'W-BARE',
      role: 'field',
      reliabilityScore: 0.98,
    });
    expect(hired.code).toBe('OK');
    const data = dataOf(hired);
    expect(data['reliabilityScore']).toBe(poolMax);
    expect(data['noShowProb']).toBe(1 - poolMax);
    expect(data['ignoredArgs']).toMatchObject({ reliabilityScore: 0.98 });
  });

  test('manage_workforce hire reuses the same reliability ceiling', () => {
    const state = base();
    const market = invoke('get_hire_market', state, {});
    const candidates = dataOf(market)['candidates'] as {
      reliabilityScore: number;
    }[];
    const poolMax = Math.max(
      ...candidates.map((candidate) => candidate.reliabilityScore),
    );
    const hired = invoke('manage_workforce', state, {
      action: 'hire',
      workerId: 'W-WORKFORCE',
      role: 'field',
      reliabilityScore: 0.98,
    });
    expect(hired.code).toBe('OK');
    expect(dataOf(hired)['reliabilityScore']).toBe(poolMax);
  });
});

describe('F-02 night emergency settlement is shared and one-shot', () => {
  test('a covered Night burst pipe posts wages, draws the bond, and blocks a second tool call', () => {
    const seeded = withWorker(base(), 'W-EMERG', 2500);
    const burstUntilDay = 10;
    const state: FarmState = {
      ...seeded.state,
      clock: { ...seeded.state.clock, yearIndex: 0, day: 2, phase: 'night' },
      fields: seeded.state.fields.map((field, index) =>
        index === 0 ? { ...field, burstUntilDay } : field,
      ),
      labourReserve: { onCallHead: 1, bondCents: 50_000 },
    };
    const cashBefore = state.finance.cashCents;
    const night = createLaborSystem().run(state, {
      completedClock: state.clock,
      seed: SEED,
    });
    const laborDebits = night.ledger.postings
      .filter((posting) => posting.memo.includes('burst_pipe'))
      .flatMap((posting) => posting.entries)
      .filter(
        (entry) => entry.accountId === 'labor' && entry.direction === 'debit',
      )
      .reduce((total, entry) => total + entry.amountCents, 0);
    const expectedCost = Math.round(4 * 2500 * 1.5);
    expect(laborDebits).toBe(expectedCost);
    expect(night.finance.cashCents).toBe(cashBefore - expectedCost);
    expect(night.labourReserve?.bondCents).toBe(50_000 - expectedCost);
    expect(
      night.notices.some(
        (notice) =>
          notice.code === 'NIGHT_EMERGENCY_COVERED' &&
          notice.id === 'NOTICE-NIGHT-EMERGENCY-burst_pipe-0-2',
      ),
    ).toBe(true);

    const again = invoke('resolve_night_emergency', night, {
      kind: 'burst_pipe',
    });
    expect(again.code).toBe('ALREADY_RESOLVED');
    expect(again.state.finance.cashCents).toBe(night.finance.cashCents);
    expect(again.state.labourReserve?.bondCents).toBe(
      night.labourReserve?.bondCents,
    );
  });

  test('an uncovered Night burst pipe applies the published repair bill', () => {
    const state: FarmState = {
      ...base(),
      clock: { ...base().clock, yearIndex: 0, day: 2, phase: 'night' },
      fields: base().fields.map((field, index) =>
        index === 0 ? { ...field, burstUntilDay: 10 } : field,
      ),
      labourReserve: { onCallHead: 0, bondCents: 0 },
    };
    const cashBefore = state.finance.cashCents;
    const night = createLaborSystem().run(state, {
      completedClock: state.clock,
      seed: SEED,
    });
    expect(night.finance.cashCents).toBe(cashBefore - 65_000);
    expect(
      night.notices.some(
        (notice) =>
          notice.code === 'NIGHT_EMERGENCY_LOSS' &&
          notice.id === 'NOTICE-NIGHT-EMERGENCY-burst_pipe-0-2',
      ),
    ).toBe(true);
  });
});

describe('F-03 hire and observation publish the same ramp days', () => {
  test('a skill-0.5 hire on a planting day reports 16 from both readouts', () => {
    const state: FarmState = {
      ...base(),
      clock: { ...base().clock, yearIndex: 0, day: 60 },
    };
    const hired = invoke('hire_worker', state, {
      workerId: 'W-RAMP',
      role: 'field',
      skill: 0.5,
    });
    expect(hired.code).toBe('OK');
    expect(dataOf(hired)['rampDaysRemaining']).toBe(16);
    const observation = buildObservation(hired.state, { seed: SEED });
    const crew = observation.readiness.crew.find(
      (member) => member.workerId === 'W-RAMP',
    );
    expect(crew?.rampDaysRemaining).toBe(16);
  });
});

describe('F-04 emergency schedule is observable before a call', () => {
  test('the published drawCents matches the covered resolution cost', () => {
    const seeded = withWorker(base(), 'W-SCHED', 2200);
    const state: FarmState = {
      ...seeded.state,
      labourReserve: { onCallHead: 1, bondCents: 20_000 },
    };
    const view = labourReserveObservation(state);
    expect(view.emergencySchedule.map((entry) => entry.kind)).toEqual([
      'night_calving',
      'burst_pipe',
      'cooler_failure',
    ]);
    const expectedBurst = Math.round(4 * 2200 * 1.5);
    const burstEntry = view.emergencySchedule.find(
      (entry) => entry.kind === 'burst_pipe',
    );
    expect(burstEntry?.drawCents).toBe(expectedBurst);
    expect(view.maxDrawCents).toBe(expectedBurst);
    expect(view.bondCoversMaxDraw).toBe(true);
    const resolved = invoke('resolve_night_emergency', state, {
      kind: 'burst_pipe',
    });
    expect(resolved.code).toBe('OK');
    expect(dataOf(resolved)['costCents']).toBe(burstEntry?.drawCents);
  });

  test('a thin bond exposes the shortfall against maxDrawCents', () => {
    const seeded = withWorker(base(), 'W-THIN', 2200);
    const state: FarmState = {
      ...seeded.state,
      labourReserve: { onCallHead: 1, bondCents: 1000 },
    };
    const view = labourReserveObservation(state);
    expect(view.bondCoversMaxDraw).toBe(false);
    expect(view.bondShortfallCents).toBe(view.maxDrawCents - 1000);
  });
});

describe('F-05 set_worker_schedule preserves omitted leave', () => {
  test('a shift-only update keeps outstanding timeOffDays', () => {
    const state = withWorker(base(), 'W-LEAVE', 2000, 3).state;
    const updated = invoke('set_worker_schedule', state, {
      workerId: 'W-LEAVE',
      shiftHours: 9,
    });
    expect(updated.code).toBe('OK');
    const worker = updated.state.labour?.workers.find(
      (candidate) => candidate.id === 'W-LEAVE',
    );
    expect(worker?.timeOffDays).toBe(3);
    expect(worker?.shiftHours).toBe(9);
  });

  test('an explicit timeOffDays 0 clears the leave', () => {
    const state = withWorker(base(), 'W-CLEAR', 2000, 3).state;
    const cleared = invoke('set_worker_schedule', state, {
      workerId: 'W-CLEAR',
      timeOffDays: 0,
    });
    expect(cleared.code).toBe('OK');
    expect(
      cleared.state.labour?.workers.find(
        (candidate) => candidate.id === 'W-CLEAR',
      )?.timeOffDays,
    ).toBe(0);
  });
});
