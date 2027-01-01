/** Agent-readiness v6: records-and-logbook farmer (prompt 38) regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  chainApplicableToFarm,
  chainAuditReport,
  recordChainAudit,
} from '../../src/farmbench/engine/chain-audit.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../src/farmbench/engine/ledger.ts';
import { LIFECYCLE_CHAINS } from '../../src/farmbench/engine/lifecycle-chains.ts';
import {
  fileOperationsLog,
  operationsLogAlerts,
  operationsLogCoverage,
  recordCompletedWorkOrder,
  recordsDue,
} from '../../src/farmbench/engine/operations-log.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  CLEAN_AUDIT_CREDIT_CENTS,
  cleanAuditCreditCents,
  evaluateVerificationCheck,
  recordVerificationOutcome,
  verificationFieldsFor,
} from '../../src/farmbench/engine/verification.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const PASS = { finding: 'PASS' as const, reasons: [], reworkHours: 0 };

/** A completed work order without a due date (avoids overdue aging paths). */
function completedOrder(
  id: string,
  operation: WorkOrderState['operation'],
  fieldId: string,
  tick: number,
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id,
    operation,
    fieldId,
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: tick,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 1,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: tick,
    lastProgressTick: tick,
    lastProgressHours: 1,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...extra,
  } as WorkOrderState;
}

/** Crop-only farm: no livestock, apiary or processing enterprises. */
function cropsOnly(base: FarmState): FarmState {
  const field = base.fields[0]!;
  const lot = base.inventory[0]!;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'Spot sale: corn', [
    { accountId: 'cash', direction: 'debit', amountCents: 100 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 100 },
  ]);
  return {
    ...base,
    ledger,
    livestock: [],
    apiary: [],
    fields: [
      {
        ...field,
        soilTests: [{} as never],
        cropStand: { stage: 'mature' } as never,
        sprayApplications: 1,
        zoneApplicationLogs: { z1: [{ kind: 'fertilizer' } as never] },
      },
    ],
    inventory: [
      ...base.inventory,
      {
        ...lot,
        id: 'L-HARVEST-1',
        productId: 'corn',
        harvestReport: { crop: 'corn' } as never,
        storageStructureId: 'grain_bin_hopper',
      },
    ],
  } as FarmState;
}

function completeCropSeason(state: FarmState, skipDutyIds: string[] = []) {
  const chain = LIFECYCLE_CHAINS.find(
    (candidate) => candidate.id === 'crop-season',
  );
  if (chain === undefined) throw new Error('missing crop-season chain');
  return chain.duties.reduce(
    (next, duty) =>
      skipDutyIds.includes(duty.id)
        ? next
        : recordChainAudit(next, {
            chainId: 'crop-season',
            dutyId: duty.id,
            status: 'complete',
          }),
    state,
  );
}

let callSeq = 0;

async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  callSeq += 1;
  return invokeTool(session, name, args, `records-logbook-${callSeq}`);
}

describe('F-38-1 audit readiness is farm-scoped and reachable', () => {
  test('a crops-only farm becomes auditReady and earns one clean-audit credit', async () => {
    const base = await createRun({ seed: 'records-logbook' });
    const state = completeCropSeason(cropsOnly(base.state));
    expect(chainAuditReport(state).traceable).toBe(true);
    expect(verificationFieldsFor(state).auditReady).toBe(false);
    const before = state.ledger.postings.length;
    const next = recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A');
    expect(verificationFieldsFor(next).auditReady).toBe(true);
    expect(cleanAuditCreditCents(next)).toBe(CLEAN_AUDIT_CREDIT_CENTS);
    expect(next.ledger.postings.length).toBe(before + 1);
  });

  test('a missing applicable duty blocks readiness and posts nothing', async () => {
    const base = await createRun({ seed: 'records-logbook' });
    const crops = cropsOnly(base.state);
    const field = crops.fields[0]!;
    const withoutSoilTest: FarmState = {
      ...crops,
      fields: [{ ...field, soilTests: [] }],
    } as FarmState;
    const state = completeCropSeason(withoutSoilTest, ['soil-test']);
    expect(chainAuditReport(state).traceable).toBe(false);
    const before = state.ledger.postings.length;
    const next = recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A');
    expect(verificationFieldsFor(next).auditReady).toBe(false);
    expect(cleanAuditCreditCents(next)).toBe(0);
    expect(next.ledger.postings.length).toBe(before);
  });

  test('enterprises without operating state do not block traceability', async () => {
    const base = await createRun({ seed: 'records-logbook' });
    const state = cropsOnly(base.state);
    const applicable = LIFECYCLE_CHAINS.filter((chain) =>
      chainApplicableToFarm(chain, state),
    ).map((chain) => chain.id);
    expect(applicable).toEqual(['crop-season']);
  });
});

describe('F-38-2 record-gap alerts name the enabling tool and work order', () => {
  test('a due record alert carries file_log_entry and the work order data', () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]!.id;
    const state: FarmState = {
      ...base,
      workOrders: [completedOrder('WO-1', 'plant', fieldId, 0)],
    };
    const alerts = operationsLogAlerts(state);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.enablingTool).toBe('file_log_entry');
    expect(alerts[0]?.data).toMatchObject({
      workOrderId: 'WO-1',
      action: 'plant',
      targetId: fieldId,
    });
    const filed = fileOperationsLog(state, {
      action: 'plant',
      workOrderId: 'WO-1',
    });
    if (!filed.ok) throw new TypeError('filing failed');
    expect(operationsLogAlerts(filed.state)).toHaveLength(0);
  });
});

describe('F-38-3 upcoming obligations publish compliance filing deadlines', () => {
  test('acreage_report appears before filing and disappears after filing', async () => {
    const session = createSession(
      await createRun({ seed: 'records-logbook-deadlines' }),
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(4 * 99),
      },
    } as typeof session.run;
    const upcoming = await call(session, 'get_upcoming_obligations', {
      horizonDays: 60,
    });
    expect(upcoming.code).toBe('OK');
    const deadlines = (
      upcoming.data as {
        deadlines: { id: string; dueDay: number; enablingTool?: string }[];
      }
    ).deadlines;
    const row = deadlines.find(
      (deadline) => deadline.id === 'filing:acreage_report',
    );
    expect(row).toMatchObject({ dueDay: 137, enablingTool: 'file_report' });
    const filed = await call(session, 'file_report', {
      report_type: 'acreage_report',
    });
    expect(filed.code).toBe('OK');
    const after = await call(session, 'get_upcoming_obligations', {
      horizonDays: 60,
    });
    expect(
      (after.data as { deadlines: { id: string }[] }).deadlines.some(
        (deadline) => deadline.id === 'filing:acreage_report',
      ),
    ).toBe(false);
  });
});

describe('F-38-4 duty evidence is season- and year-scoped', () => {
  function plantState(tick: number, yearIndex = 0): FarmState {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]!.id;
    return {
      ...base,
      clock: {
        ...base.clock,
        yearIndex,
        day: Math.min(365, Math.max(1, clockAtTick(tick).day)),
      },
      workOrders: [completedOrder('WO-PLANT', 'plant', fieldId, tick)],
    } as FarmState;
  }

  test('a plant order inside the crop-season window evidences the duty', () => {
    const insideTick = 4 * 100;
    const state = plantState(insideTick);
    const next = recordChainAudit(state, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
    });
    expect(
      chainAuditReport(next).rows.find((row) => row.dutyId === 'plant')?.status,
    ).toBe('complete');
  });

  test('a plant order outside the window is not evidence', () => {
    const outsideTick = 4 * 9;
    const state = plantState(outsideTick);
    const next = recordChainAudit(state, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
    });
    expect(
      chainAuditReport(next).rows.find((row) => row.dutyId === 'plant')?.status,
    ).toBe('missing');
  });

  test('prior-year evidence never completes a current-year duty', () => {
    const priorYearTick = 4 * 365 + 4 * 100;
    const state = plantState(priorYearTick, 1);
    const currentYear: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 0, day: 100 },
    } as FarmState;
    const next = recordChainAudit(currentYear, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
    });
    expect(
      chainAuditReport(next).rows.find((row) => row.dutyId === 'plant')?.status,
    ).toBe('missing');
  });
});

describe('F-38-5 movement_records application day is state-derived', () => {
  test('a late movement filing is priced from the persisted movement day', async () => {
    const session = createSession(
      await createRun({ seed: 'records-logbook-movement' }),
    );
    const base = session.run.state;
    const herd = base.livestock[0]!;
    session.run = {
      ...session.run,
      state: {
        ...base,
        clock: clockAtTick(4 * 9),
        livestock: [
          {
            ...herd,
            movements: [
              { id: 'MV-1', kind: 'purchase', head: 1, yearIndex: 0, day: 5 },
            ],
          },
        ],
      },
    } as typeof session.run;
    const filed = await call(session, 'file_report', {
      report_type: 'movement_records',
      applicationDay: 10,
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as {
      dueDay: number;
      evaluation: { state: string; penaltyCents: number };
    };
    expect(data.dueDay).toBe(5);
    expect(data.evaluation.state).toBe('late');
    expect(data.evaluation.penaltyCents).toBeGreaterThan(0);
  });

  test('a farm with no persisted movement cannot file movement_records', async () => {
    const session = createSession(
      await createRun({ seed: 'records-logbook-movement-empty' }),
    );
    const filed = await call(session, 'file_report', {
      report_type: 'movement_records',
    });
    expect(filed.code).toBe('PREREQUISITE');
  });
});

describe('F-38-6 get_records_status limit controls both slices', () => {
  test('limit returns that many due rows and entries, clamped to the ring buffer', async () => {
    const session = createSession(
      await createRun({ seed: 'records-logbook-limit' }),
    );
    const base = session.run.state;
    const fieldId = base.fields[0]!.id;
    const orders = Array.from({ length: 30 }, (_, index) =>
      completedOrder(`WO-${index}`, 'spray', fieldId, 0),
    );
    session.run = {
      ...session.run,
      state: { ...base, workOrders: orders },
    } as typeof session.run;
    const thirty = await call(session, 'get_records_status', { limit: 30 });
    expect((thirty.data as { due: unknown[] }).due.length).toBe(30);
    const two = await call(session, 'get_records_status', { limit: 2 });
    expect((two.data as { due: unknown[] }).due.length).toBe(2);
    const negative = await call(session, 'get_records_status', { limit: -5 });
    expect(negative.code).toBe('VALIDATION_ERROR');
    const huge = await call(session, 'get_records_status', { limit: 9999 });
    expect(huge.code).toBe('VALIDATION_ERROR');
  });
});

describe('F-38-7 agent filing is the verification evidence', () => {
  test('a machine row leaves the check missing until the agent files', () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]!.id;
    const order = completedOrder('WO-PLANT', 'plant', fieldId, 0);
    const machine = recordCompletedWorkOrder(
      { ...base, workOrders: [order] },
      order,
    );
    const check = {
      checkKind: 'dig_check' as const,
      machineCondition: 90,
      workerSkill: 1.5,
      workOrderId: order.id,
    };
    expect(
      evaluateVerificationCheck({ ...check, state: machine }).reasons,
    ).toContain('missing_record:plant');
    const filed = fileOperationsLog(machine, {
      action: 'plant',
      workOrderId: order.id,
    });
    if (!filed.ok) throw new TypeError('filing failed');
    expect(
      evaluateVerificationCheck({ ...check, state: filed.state }).reasons,
    ).not.toContain('missing_record:plant');
    const entries = filed.state.extendedSystems?.operationsLog ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]?.filedByAgent).toBe(true);
  });
});

describe('F-38-9 one bound entry clears only its own work order', () => {
  test('a bound entry for WO-1 leaves WO-2 due at 50% coverage', () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]!.id;
    const state: FarmState = {
      ...base,
      workOrders: [
        completedOrder('WO-1', 'plant', fieldId, 0),
        completedOrder('WO-2', 'plant', fieldId, 0),
      ],
    };
    const filed = fileOperationsLog(state, {
      action: 'plant',
      workOrderId: 'WO-1',
    });
    if (!filed.ok) throw new TypeError('filing failed');
    const due = recordsDue(filed.state);
    expect(due.map((row) => row.workOrderId)).toEqual(['WO-2']);
    expect(operationsLogCoverage(filed.state)).toBe(50);
  });
});
