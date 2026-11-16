/** Fertilizer application history. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Fertilizer order. */
function fertilizerOrder(
  id: string,
  lastProgressTick: number | null,
  status: 'complete' | 'cancelled' = 'complete',
  productId: 'fertilizer-n' | 'fertilizer-p2o5' = 'fertilizer-n',
): WorkOrderState {
  const startedTick =
    status === 'complete' && lastProgressTick !== null
      ? Math.max(0, lastProgressTick - 1)
      : null;
  return {
    id,
    operation: 'fertilize',
    fieldId: 'F-001',
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: startedTick ?? 0,
    dueDay: null,
    status,
    progressPct: status === 'complete' ? 100 : 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick,
    lastProgressTick,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'fertilize_soil',
      productId,
      rateLbPerAcre: 12,
    },
  };
}

// @lat: [[unit-runner#Runner unit tests#fertilizer application history]]
describe('fertilizer application history', () => {
  test('reports completed applications by calendar year in tick order', async () => {
    const run = await createRun({
      seed: 'fertilizer-application-history-test',
    });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(1462),
        workOrders: [
          fertilizerOrder('WO-NEW', 1460),
          fertilizerOrder('WO-CANCELLED', null, 'cancelled'),
          fertilizerOrder('WO-OLD', 4),
        ],
      },
    };

    const allYears = await invokeTool(
      session,
      'get_fertilizer_applications',
      {},
    );
    expect(allYears.code).toBe('OK');
    expect(allYears.data).toMatchObject([
      {
        workOrderId: 'WO-OLD',
        completedTick: 4,
        yearIndex: 0,
        day: 2,
        phase: 'morning',
        fieldId: 'F-001',
        productId: 'fertilizer-n',
        rateLbPerAcre: 12,
        acres: 10,
        quantityLb: 120,
      },
      {
        workOrderId: 'WO-NEW',
        completedTick: 1460,
        yearIndex: 1,
        day: 1,
        phase: 'morning',
      },
    ]);

    const yearOne = await invokeTool(session, 'get_fertilizer_applications', {
      year_index: 1,
    });
    expect(yearOne.data).toMatchObject([
      { workOrderId: 'WO-NEW', yearIndex: 1, day: 1 },
    ]);
    expect(
      (
        await invokeTool(session, 'get_fertilizer_applications', {
          year_index: -1,
        })
      ).code,
    ).toBe('VALIDATION_ERROR');
  });

  test('files versioned annual nitrogen snapshots and reports stale history', async () => {
    const run = await createRun({
      seed: 'annual-nitrogen-record-filing-test',
    });
    const session = createSession(run);
    const initialCash = session.run.state.finance.cashCents;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(1_460),
        workOrders: [
          fertilizerOrder('WO-N-OLD', 4),
          fertilizerOrder('WO-P-OLD', 8, 'complete', 'fertilizer-p2o5'),
          fertilizerOrder('WO-N-NEW', 1_460),
        ],
      },
    };

    const firstFiling = await invokeTool(session, 'file_report', {
      report_type: 'application_records',
      year_index: 0,
    });
    expect(firstFiling.code).toBe('OK');
    expect(firstFiling.data).toMatchObject({
      applicationCount: 1,
      annualRecordDeadlineEnforcement: 'unconfigured',
      separateFeeAssessment: 'not_configured',
      filing: {
        cropYearIndex: 0,
        revision: 1,
        applications: [{ workOrderId: 'WO-N-OLD' }],
      },
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash);

    const duplicate = await invokeTool(session, 'file_report', {
      report_type: 'nitrogen_application_records',
      year_index: 0,
    });
    expect(duplicate.code).toBe('ALREADY_FILED');

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: [
          ...session.run.state.workOrders,
          fertilizerOrder('WO-N-ADDED', 12),
        ],
      },
    };
    const staleStatus = await invokeTool(session, 'get_nmp_status', {
      year_index: 0,
    });
    expect(staleStatus.data).toMatchObject({
      annualApplicationRecordStatus: 'submitted',
      annualApplicationRecordRevision: 1,
      annualApplicationRecordNeedsUpdate: true,
      annualNitrogenApplications: [
        { workOrderId: 'WO-N-OLD' },
        { workOrderId: 'WO-N-ADDED' },
      ],
    });

    expect((await invokeTool(session, 'end_phase', {})).code).toBe('OK');
    const correctedFiling = await invokeTool(session, 'file_report', {
      report_type: 'application_records',
      year_index: 0,
    });
    expect(correctedFiling.data).toMatchObject({
      applicationCount: 2,
      filing: {
        cropYearIndex: 0,
        revision: 2,
        applications: [
          { workOrderId: 'WO-N-OLD' },
          { workOrderId: 'WO-N-ADDED' },
        ],
      },
    });
    expect(
      (await invokeTool(session, 'get_nmp_status', { year_index: 0 })).data,
    ).toMatchObject({
      annualApplicationRecordRevision: 2,
      annualApplicationRecordNeedsUpdate: false,
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash);
  });

  test('allows filing an empty annual nitrogen record', async () => {
    const run = await createRun({
      seed: 'empty-annual-nitrogen-record-test',
    });
    const session = createSession(run);
    const initialCash = session.run.state.finance.cashCents;

    const futureFiling = await invokeTool(session, 'file_report', {
      report_type: 'application_records',
      year_index: 1,
    });
    expect(futureFiling.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.extendedSystems?.compliance
        ?.annualNitrogenApplicationRecords,
    ).toBeUndefined();

    const filing = await invokeTool(session, 'file_report', {
      report_type: 'application_records',
    });

    expect(filing.code).toBe('OK');
    expect(filing.data).toMatchObject({
      applicationCount: 0,
      filing: { applications: [] },
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
