/** Wave 4 records/verification regressions: auto-log, priced findings, no backdating, dispatch. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { letterActionDispatcher } from '../../src/farmbench/engine/commands.ts';
import {
  type LetterRecord,
  routeLetter,
} from '../../src/farmbench/engine/letters.ts';
import {
  autoLoggedEntries,
  loggedActionsFor,
  MAX_MISSING_RECORD_COST_CENTS,
  MISSING_RECORD_REWORK_HOURS,
  missingRecordCostCents,
  operationsLogCoverage,
  recordCompletedWorkOrder,
  recordsDue,
  withAutoRecordedWorkOrders,
} from '../../src/farmbench/engine/operations-log.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  CLEAN_AUDIT_CREDIT_CENTS,
  cleanAuditCreditCents,
  evaluateVerificationCheck,
  verificationFieldsFor,
} from '../../src/farmbench/engine/verification.ts';
import {
  ALL_TOOL_ARG_KEYS,
  COMMON_TOOL_ARG_KEYS,
  fallbackArgKeysFor,
  TOOL_ARG_KEYS_BY_NAME,
  toolArgSchema,
} from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import { complianceToolEntries } from '../../src/farmbench/tools/registry/compliance.ts';
import {
  lifecycleDutyCount,
  lifecycleDutyReadout,
} from '../../src/farmbench/tools/registry/foundation.ts';
import { schedulerToolEntries } from '../../src/farmbench/tools/registry/scheduler.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

/** Starting state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** A completed recordable order. */
function completedOrder(
  state: FarmState,
  operation: WorkOrderState['operation'],
  effectData?: WorkOrderState['effectData'],
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('no starting field');
  return {
    id: 'WO-RECORD-001',
    operation,
    fieldId: field.id,
    acres: Math.min(10, field.acres),
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 1,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    lastProgressTick: 0,
    lastProgressHours: 1,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...(effectData === undefined ? {} : { effectData }),
  };
}

/** Invoke a scheduler tool. */
function invokeScheduler(state: FarmState, name: string, args: unknown) {
  const entry = schedulerToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing scheduler tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

describe('wave 4 auto-recorded work orders', () => {
  test('completion files one machine entry carrying the work-order id', () => {
    const state = baseState();
    const order = completedOrder(state, 'plant');
    const filed = recordCompletedWorkOrder(state, order);
    const entries = filed.extendedSystems?.operationsLog ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: 'plant',
      targetId: order.fieldId,
      workOrderId: order.id,
      filedByAgent: false,
      day: state.clock.day,
    });
    expect(recordCompletedWorkOrder(filed, order)).toBe(filed);
  });

  test('completed recordable work closes its own gap without an agent filing', () => {
    const state = baseState();
    const withOrder: FarmState = {
      ...state,
      workOrders: [completedOrder(state, 'plant')],
    };
    expect(recordsDue(withOrder)).toHaveLength(1);
    expect(autoLoggedEntries(withOrder)).toHaveLength(1);
    const materialised = withAutoRecordedWorkOrders(withOrder);
    expect(materialised.extendedSystems?.operationsLog).toHaveLength(1);
    expect(autoLoggedEntries(materialised)).toHaveLength(0);
    expect(recordsDue(materialised)).toHaveLength(0);
    expect(operationsLogCoverage(materialised)).toBe(100);
    expect(loggedActionsFor(materialised)).toContain('plant');
  });
});

describe('wave 4 verification parity and pricing', () => {
  test('an empty log is a priced missing-record finding', () => {
    const base = {
      checkKind: 'dig_check' as const,
      machineCondition: 90,
      workerSkill: 1.5,
    };
    expect(evaluateVerificationCheck(base).reasons).toContain(
      'missing_record:plant',
    );
    expect(
      evaluateVerificationCheck({ ...base, loggedActions: [] }).reasons,
    ).toContain('missing_record:plant');
    expect(
      evaluateVerificationCheck({ ...base, loggedActions: ['plant'] }).reasons,
    ).not.toContain('missing_record:plant');
  });

  test('missing-record cost is bounded and books owner rework hours', () => {
    expect(missingRecordCostCents(0)).toBe(0);
    expect(missingRecordCostCents(1)).toBeGreaterThan(0);
    expect(missingRecordCostCents(50)).toBe(MAX_MISSING_RECORD_COST_CENTS);
    expect(MISSING_RECORD_REWORK_HOURS).toBeGreaterThan(0);
  });

  test('verify tool prices a missing record and persists the finding', () => {
    let state = baseState();
    const prior = completedOrder(state, 'weed', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
      planterDepthIn: 2,
      targetPopulationPerAcre: 32000,
      seedPlateId: 'corn-plate-1',
      tenderCleanoutVerified: true,
    });
    state = { ...state, workOrders: [prior] };
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const checked = invokeScheduler(state, 'verify_field', {
      workOrderId: prior.id,
      checkKind: 'dig_check',
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    const data = checked.data as {
      finding: string;
      reasons: readonly string[];
      downstreamCode: string;
      extraCostCents: number;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.reasons).toContain('missing_record:plant');
    expect(data.downstreamCode).toBe('MISSING_RECORD_REFILE');
    expect(data.extraCostCents).toBeGreaterThan(0);
    expect(checked.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
    expect(
      checked.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThanOrEqual(MISSING_RECORD_REWORK_HOURS);
    const fields = verificationFieldsFor(checked.state);
    expect(fields.checks).toBe(1);
    expect(fields.issues).toBe(1);
    expect(fields.missingRecords).toBe(1);
    expect(fields.last?.finding).toBe('ISSUE_FOUND');
    expect(cleanAuditCreditCents(checked.state)).toBe(0);
  });

  test('a clean evidence year earns the published credit', () => {
    const state = baseState();
    const fields = verificationFieldsFor(state);
    expect(fields.chainDutiesTotal).toBeGreaterThan(0);
    expect(lifecycleDutyCount()).toBeGreaterThan(0);
    expect(lifecycleDutyReadout().length).toBeGreaterThan(0);
    expect(lifecycleDutyReadout()[0]?.tools.length).toBeGreaterThan(0);
    expect(cleanAuditCreditCents(state)).toBe(0);
    expect(fields.auditReady).toBe(false);
    expect(CLEAN_AUDIT_CREDIT_CENTS).toBeGreaterThan(0);
  });
});

describe('wave 4 records status schema', () => {
  test('get_records_status still advertises its limit key', () => {
    expect(ALL_TOOL_ARG_KEYS).toContain('limit');
    expect(COMMON_TOOL_ARG_KEYS.includes('limit')).toBe(true);
    expect(TOOL_ARG_KEYS_BY_NAME['get_records_status']).toBeDefined();
    expect(fallbackArgKeysFor('get_records_status')).toContain('limit');
    expect(toolArgSchema('limit')).toEqual({ type: 'number' });
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_records_status',
    );
    expect(schema).toBeDefined();
    const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'limit')).toBe(true);
  });
});

describe('wave 4 filing and dispatch integrity', () => {
  test('file_report ignores a caller-supplied backdated filing day', () => {
    const state: FarmState = {
      ...baseState(),
      clock: { ...baseState().clock, day: 200 },
    };
    const entry = complianceToolEntries.find(
      (candidate) => candidate.tool.name === 'file_report',
    );
    if (entry === undefined) throw new Error('missing file_report tool');
    const filed = entry.tool.invoke(state, {
      report_type: 'acreage_report',
      filedDay: 1,
    });
    expect(filed.code).toBe('OK');
    expect((filed.data as { filedDay: number }).filedDay).toBe(200);
    expect(
      filed.state.programsState?.applications?.includes(
        'filed:acreage_report:200',
      ),
    ).toBe(true);
  });

  test('letter routing dispatches a real state mutation', () => {
    const state = baseState();
    const letter: LetterRecord = {
      id: 'L-TEST-001',
      templateId: 'records_request',
      arrivalYearIndex: state.clock.yearIndex,
      arrivalDay: state.clock.day,
      dueDay: state.clock.day + 6,
      subject: 'Request for operation records',
      body: 'Please file the requested records.',
      requiredAction: 'file_log_entry',
      reliability: 'high',
      expiresYearIndex: state.clock.yearIndex,
      expiresDay: state.clock.day + 6,
      opened: true,
      flagged: false,
    };
    const withLetter: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        letters: { letters: [letter] },
      },
    };
    const routed = routeLetter(
      withLetter,
      letter.id,
      'file_log_entry',
      letterActionDispatcher(withLetter),
    );
    expect(routed.ok).toBe(true);
    if (!routed.ok) return;
    expect(routed.data.letter.dispatched).toBe(true);
    expect(
      routed.state.extendedSystems?.operationsLog?.some(
        (entry) => entry.action === 'letter_filed',
      ),
    ).toBe(true);
  });
});
