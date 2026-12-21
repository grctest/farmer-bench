/** P1 labour integrity: failed reviews withhold pay; premiums use settled wages. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  failedReviewWithholdingCents,
  settleWorkerPay,
} from '../../../src/farmbench/engine/labor.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-labor-review]]
const catalog = await loadCatalogBundle();

function worker(overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id: 'W-1',
    role: 'hand',
    skill: 0.6,
    hourlyWageCents: 2_500,
    shiftHours: 8,
    fatigue: 10,
    payAccruedCents: 18_000,
    employed: true,
    ...overrides,
  };
}

describe('P1 labour review settlement', () => {
  test('a review label alone never withholds wages', () => {
    const settled = settleWorkerPay(worker({ reviewState: 'failed' }));
    // LCF-01: only the task-derived amount, passed once by the Night caller,
    // can hold pay; a worker-level label is a quality signal.
    expect(settled.amountCents).toBe(18_000);
    expect(settled.withheldCents).toBe(0);
    expect(settled.worker.withheldPayCents).toBeUndefined();
    expect(settled.notice).toBeUndefined();
  });

  test('the task-derived hold is priced once, not every Night', () => {
    const first = settleWorkerPay(worker({ payAccruedCents: 4_000 }), 4_000);
    expect(first.withheldCents).toBe(4_000);
    expect(first.worker.withheldPayCents).toBe(4_000);
    // Next Night: a new accrual with no just-failed ticket adds nothing.
    const second = settleWorkerPay({
      ...first.worker,
      payAccruedCents: 4_000,
    });
    expect(second.withheldCents).toBe(0);
    expect(second.worker.withheldPayCents).toBe(4_000);
    expect(second.amountCents).toBe(4_000);
  });

  test('only unreviewed failed tickets price the Night hold', () => {
    const base = buildStartingState(catalog);
    const ticket = {
      id: 'T-LCF-01',
      kind: 'water_round' as const,
      workerId: 'W-1',
      hours: 2,
      yearIndex: 0,
      day: 1,
      status: 'failed' as const,
    };
    const hand = worker({ hourlyWageCents: 2_000 });
    expect(
      failedReviewWithholdingCents(
        { ...base, taskAssignments: [ticket] },
        hand,
      ),
    ).toBe(4_000);
    expect(
      failedReviewWithholdingCents(
        {
          ...base,
          taskAssignments: [{ ...ticket, reviewState: 'reviewed_ok' }],
        },
        hand,
      ),
    ).toBe(0);
  });

  test('an explicit partial withholding is honoured; reviewed work pays fully', () => {
    const partial = settleWorkerPay(worker(), 6_000);
    expect(partial.amountCents).toBe(12_000);
    expect(partial.withheldCents).toBe(6_000);
    expect(partial.worker.payAccruedCents).toBe(0);
    expect(partial.worker.lastSettledPayCents).toBe(12_000);
    const reviewed = settleWorkerPay(worker({ reviewState: 'reviewed_ok' }));
    expect(reviewed.amountCents).toBe(18_000);
    expect(reviewed.notice).toBeUndefined();
  });

  test('pay_payroll prices comp from settled wages even after Night zeroing', async () => {
    const base = buildStartingState(catalog);
    const hired = worker({
      payAccruedCents: 0,
      lastSettledPayCents: 18_000,
    });
    const state = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
      labour: {
        workers: [hired],
        wagesPayableCents: 18_000,
      },
      workerSeams: [{ workerId: 'W-1', workersCompCovered: false }],
    };
    const run = await createRun({ seed: 'p1-payroll-basis' });
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'pay_payroll', {
      amountCents: 18_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['payBasisCents']).toBe(18_000);
    expect(data['premiumCents']).toBe(0);

    const covered = createSession({
      ...run,
      state: {
        ...state,
        workerSeams: [{ workerId: 'W-1', workersCompCovered: true }],
      },
    });
    const insured = await invokeTool(covered, 'pay_payroll', {
      amountCents: 18_000,
    });
    expect(insured.code).toBe('OK');
    expect(
      (insured.data as Record<string, unknown>)['premiumCents'],
    ).toBeGreaterThan(0);
  });
});
