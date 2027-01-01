/** Operations logbook: bounded entries, records due and audit verification. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  appendOperationsLogEntry,
  fileOperationsLog,
  MAX_OPERATIONS_LOG_ENTRIES,
  operationsLogAlerts,
  operationsLogCoverage,
  recordsDue,
} from '../../../src/farmbench/engine/operations-log.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { evaluateVerificationCheck } from '../../../src/farmbench/engine/verification.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function completedSpray(): FarmState {
  const base = buildStartingState(catalog);
  const order = {
    id: 'WO-SPRAY-1',
    operation: 'spray',
    fieldId: 'F-001',
    operatorId: 'W-OPERATOR',
    acres: 40,
    status: 'complete',
    dueDay: null,
    // Resistance projection reads the completion tick of finished field work.
    lastProgressTick: 0,
  } as unknown as WorkOrderState;
  return { ...base, workOrders: [order] };
}

// @lat: [[unit-engine#Records and logbooks]]
describe('records and logbooks', () => {
  test('filed entries are bounded and reject empty actions', () => {
    const base = buildStartingState(catalog);
    expect(fileOperationsLog(base, { action: '  ' })).toEqual({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
    const filed = fileOperationsLog(base, {
      action: 'spray',
      targetId: 'F-001',
      note: 'label checked',
    });
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    expect(filed.data.entry.filedByAgent).toBe(true);
    expect(filed.state.extendedSystems?.operationsLog?.at(-1)?.action).toBe(
      'spray',
    );
    const capped = appendOperationsLogEntry(base, {
      id: 'LOG-OLD',
      yearIndex: 0,
      day: 1,
      phase: 'morning',
      actor: 'owner',
      action: 'walk',
      filedByAgent: false,
    });
    const many = { ...capped };
    let state = many;
    for (let index = 0; index < MAX_OPERATIONS_LOG_ENTRIES + 5; index += 1) {
      state = appendOperationsLogEntry(state, {
        id: `LOG-${index}`,
        yearIndex: 0,
        day: 1,
        phase: 'morning',
        actor: 'owner',
        action: 'walk',
        filedByAgent: false,
      });
    }
    expect(state.extendedSystems?.operationsLog?.length).toBe(
      MAX_OPERATIONS_LOG_ENTRIES,
    );
  });

  test('completed field work is due until an entry is filed', () => {
    const state = completedSpray();
    expect(recordsDue(state)).toHaveLength(1);
    expect(operationsLogCoverage(state)).toBe(0);
    expect(operationsLogAlerts(state)[0]?.id).toBe('records:WO-SPRAY-1');
    const filed = fileOperationsLog(state, {
      action: 'spray',
      targetId: 'F-001',
    });

    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    expect(recordsDue(filed.state)).toHaveLength(0);
    expect(operationsLogCoverage(filed.state)).toBe(100);
    expect(operationsLogAlerts(filed.state)).toHaveLength(0);
  });

  test('bound log actor comes from the work-order operator, not caller text', () => {
    const filed = fileOperationsLog(completedSpray(), {
      action: 'spray',
      workOrderId: 'WO-SPRAY-1',
      actor: 'forged-owner',
    });
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    expect(filed.data.entry.actor).toBe('W-OPERATOR');
  });

  test('observation surfaces records-due alerts only when records are missing', () => {
    const state = completedSpray();
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('records:'),
      ),
    ).toBe(true);
    const filed = fileOperationsLog(state, {
      action: 'spray',
      targetId: 'F-001',
    });
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    expect(
      buildObservation(filed.state).alerts.some((alert) =>
        alert.id.startsWith('records:'),
      ),
    ).toBe(false);
  });

  test('invariants reject malformed entries and accept bounded ones', () => {
    const filed = fileOperationsLog(buildStartingState(catalog), {
      action: 'plant',
    });
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    expect(() => assertStateInvariants(filed.state)).not.toThrow();
    const entry = filed.state.extendedSystems?.operationsLog?.[0];
    expect(entry).toBeDefined();
    if (entry === undefined) throw new TypeError('no entry');
    const invalid = {
      ...filed.state,
      extendedSystems: {
        ...filed.state.extendedSystems,
        operationsLog: [{ ...entry, day: 400 }],
      },
    };
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('verification flags a missing check record unless the action is logged', () => {
    const input = { checkKind: 'dig_check' as const, machineCondition: 90 };
    const noLog = evaluateVerificationCheck(input);
    expect(noLog.reasons).toContain('missing_record:plant');
    const unlogged = evaluateVerificationCheck({ ...input, loggedActions: [] });
    expect(unlogged.reasons).toContain('missing_record:plant');
    const logged = evaluateVerificationCheck({
      ...input,
      loggedActions: ['plant'],
    });
    expect(
      logged.reasons.some((reason) => reason.startsWith('missing_record')),
    ).toBe(false);
  });

  test('logbook tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'records-tools' });
    const session = createSession(run);
    const empty = await invokeTool(session, 'get_records_status', {});
    expect(empty.code).toBe('OK');
    expect((empty.data as { coveragePct?: number }).coveragePct).toBe(100);
    const filed = await invokeTool(session, 'file_log_entry', {
      action: 'plant',
      targetId: 'F-001',
    });
    expect(filed.code).toBe('OK');
    const status = await invokeTool(session, 'get_records_status', {});
    expect(
      (status.data as { entries?: readonly unknown[] }).entries?.length,
    ).toBe(1);
    const bad = await invokeTool(session, 'file_log_entry', { action: '' });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });
});

test('coverage counts every due record, not just the alert slice', () => {
  const state = buildStartingState(catalog);
  const orders = Array.from({ length: 15 }, (_, i) => ({
    id: `WO-MANY-${i}`,
    operation: 'spray',
    fieldId: 'F-001',
    acres: 40,
    status: 'complete',
  })) as unknown as WorkOrderState[];
  const many = { ...state, workOrders: orders };
  expect(recordsDue(many)).toHaveLength(12);
  expect(operationsLogCoverage(many)).toBe(0);
  const one = fileOperationsLog(many, { action: 'spray', targetId: 'F-001' });
  expect(one.ok).toBe(true);
  if (!one.ok) throw new TypeError('filing failed');
  expect(operationsLogCoverage(one.state)).toBe(100);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(fileOperationsLog).not.toBeAny();
expectTypeOf(recordsDue).not.toBeAny();
expectTypeOf(operationsLogCoverage).not.toBeAny();
expectTypeOf(evaluateVerificationCheck).not.toBeAny();
