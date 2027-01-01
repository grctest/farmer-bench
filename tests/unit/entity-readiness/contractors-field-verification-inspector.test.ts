/** Field verification inspector fixes: state-derived evidence, settlement and guards. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  chainAuditReport,
  recordChainAudit,
} from '../../../src/farmbench/engine/chain-audit.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  verifyEcosystemCreditsFromState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { LIFECYCLE_CHAINS } from '../../../src/farmbench/engine/lifecycle-chains.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CLEAN_AUDIT_CREDIT_CENTS,
  cleanAuditCreditCents,
  recordVerificationOutcome,
  verificationFieldsFor,
} from '../../../src/farmbench/engine/verification.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { recordsToolEntries } from '../../../src/farmbench/tools/registry/records.ts';
import { schedulerToolEntries } from '../../../src/farmbench/tools/registry/scheduler.ts';
import {
  exportToolSchemas,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';
import {
  normalizeToolArgKeys,
  toolStatusForCode,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-field-verification-inspector]]
const catalog = await loadCatalogBundle();

const PASS = { finding: 'PASS' as const, reasons: [], reworkHours: 0 };
const ISSUE = {
  finding: 'ISSUE_FOUND' as const,
  reasons: ['low_skill_setup'],
  reworkHours: 1,
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function fieldId(state: FarmState): string {
  const field = state.fields[0];
  if (field === undefined) throw new Error('no field');
  return field.id;
}

function machineId(state: FarmState): string {
  const machine = state.machinery.machines[0];
  if (machine === undefined) throw new Error('no machine');
  return machine.machineId;
}

function completedOrder(
  state: FarmState,
  operation: WorkOrderState['operation'],
  effectData?: WorkOrderState['effectData'],
  bindings: { readonly machineId?: string; readonly operatorId?: string } = {},
): WorkOrderState {
  return {
    id: 'WO-PRIOR',
    operation,
    fieldId: fieldId(state),
    acres: Math.min(10, state.fields[0]?.acres ?? 10),
    machineId: bindings.machineId ?? null,
    operatorId: bindings.operatorId ?? null,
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

function logEntry(action: string, targetId: string, workOrderId?: string) {
  return {
    id: `LOG-${action}-${targetId}${workOrderId === undefined ? '' : `-${workOrderId}`}`,
    yearIndex: 0,
    day: 1,
    phase: 'morning' as const,
    actor: 'W-owner',
    action,
    targetId,
    ...(workOrderId === undefined ? {} : { workOrderId }),
    note: '',
    filedByAgent: true,
  };
}

function withLog(
  state: FarmState,
  ...entries: ReturnType<typeof logEntry>[]
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: [
        ...(state.extendedSystems?.operationsLog ?? []),
        ...entries,
      ],
    },
  };
}

function cleanChainState(state: FarmState): FarmState {
  const actions = [
    ...new Set(
      LIFECYCLE_CHAINS.flatMap((chain) =>
        chain.duties.flatMap((duty) => [...duty.toolNames]),
      ),
    ),
  ];
  let next = withLog(
    state,
    ...actions.map((action) => logEntry(action, fieldId(state))),
  );
  for (const chain of LIFECYCLE_CHAINS) {
    for (const duty of chain.duties) {
      next = recordChainAudit(next, {
        chainId: chain.id,
        dutyId: duty.id,
        status: 'complete',
      });
    }
  }
  return next;
}

function invokeVerify(state: FarmState, args: unknown) {
  const entry = schedulerToolEntries.find(
    (candidate) => candidate.tool.name === 'verify_field',
  );
  if (entry === undefined) throw new Error('missing verify_field tool');
  return entry.tool.invoke(state, args, { catalog });
}

function invokeStatus(state: FarmState) {
  const entry = recordsToolEntries.find(
    (candidate) => candidate.tool.name === 'get_verification_status',
  );
  if (entry === undefined) throw new Error('missing status tool');
  return entry.tool.invoke(state, {});
}

describe('FVI-01 clean-audit credit settlement', () => {
  test('a 0 to 5000 transition posts one cash entry and moves NAV once', () => {
    const state = cleanChainState(baseState());
    const next = recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A');
    expect(next.ledger.postings.length).toBe(state.ledger.postings.length + 1);
    expect(next.finance.cashCents - state.finance.cashCents).toBe(
      CLEAN_AUDIT_CREDIT_CENTS,
    );
    expect(computeNav(next).total - computeNav(state).total).toBe(
      CLEAN_AUDIT_CREDIT_CENTS,
    );
    expect(next.extendedSystems?.verification?.traceabilityCreditCents).toBe(
      CLEAN_AUDIT_CREDIT_CENTS,
    );
    expect(next.extendedSystems?.verification?.creditSettlementYearIndex).toBe(
      state.clock.yearIndex,
    );
  });

  test('later clean checks never re-post or re-pay the credit', () => {
    const state = cleanChainState(baseState());
    const first = recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A');
    const second = recordVerificationOutcome(
      first,
      'coverage_check',
      PASS,
      'WO-B',
    );
    const nextDay = recordVerificationOutcome(
      { ...second, clock: { ...second.clock, day: 2 } },
      'loss_check',
      PASS,
      'WO-C',
    );
    expect(nextDay.ledger.postings.length).toBe(first.ledger.postings.length);
    expect(nextDay.finance.cashCents).toBe(first.finance.cashCents);
    expect(cleanAuditCreditCents(nextDay)).toBe(CLEAN_AUDIT_CREDIT_CENTS);
  });
});

describe('FVI-02 state-derived standalone readings', () => {
  test('a persisted wet lot fails a bin probe even with a favorable caller reading', () => {
    let state = baseState();
    state = withLog(state, logEntry('harvest', fieldId(state)));
    state = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-CORN-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10000,
          moisturePct: 18,
        },
      ],
    };
    const order = completedOrder(state, 'harvest', {
      kind: 'harvest_crop',
      cropId: 'corn',
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 6,
    });
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'bin_probe',
        machineId: machineId(state),
        operatorId: 'W-owner',
        grainMoisturePct: 5,
      },
    );
    expect((result.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect((result.data as { reasons: string[] }).reasons).toContain(
      'high_moisture_storage',
    );
  });

  test('a persisted 12 percent lot with in-range settings passes', () => {
    let state = baseState();
    state = withLog(state, logEntry('harvest', fieldId(state)));
    state = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-CORN-DRY',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10000,
          moisturePct: 12,
        },
      ],
    };
    const order = completedOrder(state, 'harvest', {
      kind: 'harvest_crop',
      cropId: 'corn',
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 6,
    });
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'bin_probe',
        machineId: machineId(state),
        operatorId: 'W-owner',
        grainMoisturePct: 30,
      },
    );
    expect((result.data as { finding: string }).finding).toBe('PASS');
  });

  test('feed audit reads the persisted ration, not the caller counts', () => {
    const base = baseState();
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('no herd');
    const state: FarmState = {
      ...base,
      livestock: base.livestock.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              feedLot: {
                ...(candidate.feedLot ?? {}),
                rationId: 'R-1',
                components: ['a', 'b', 'c'],
              },
            }
          : candidate,
      ),
      rationSpecs: [{ rationId: 'R-1', components: ['a', 'b', 'c', 'd', 'e'] }],
    };
    const order = completedOrder(state, 'plant', undefined);
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'feed_audit',
        operatorId: 'W-owner',
        rationComponentsFed: 8,
        rationComponentsExpected: 5,
      },
    );
    expect((result.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect((result.data as { reasons: string[] }).reasons).toContain(
      'incomplete_ration',
    );
  });

  test('a missing persisted reading is an explicit reason', () => {
    const state = baseState();
    const order = completedOrder(state, 'plant', undefined);
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'feed_audit',
        operatorId: 'W-owner',
        rationComponentsFed: 5,
        rationComponentsExpected: 5,
      },
    );
    expect((result.data as { reasons: string[] }).reasons).toContain(
      'NO_RATION_RECORD',
    );
  });
});

describe('FVI-03 work-resource grading', () => {
  function worker(skill: number) {
    return {
      id: 'W-TEST',
      role: 'operator',
      skill,
      hourlyWageCents: 1000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
  }

  test('a worn machine and low-skill work fail regardless of the inspector', () => {
    const base = baseState();
    const wornId = machineId(base);
    const state: FarmState = {
      ...withLog(base, logEntry('plant', fieldId(base))),
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === wornId
            ? { ...machine, condition: 40 }
            : machine,
        ),
      },
      labour: { workers: [worker(0.2)], wagesPayableCents: 0 },
    };
    const order = completedOrder(
      state,
      'plant',
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        downForcePsi: 80,
        targetPopulationPerAcre: 32000,
      },
      { machineId: wornId, operatorId: 'W-TEST' },
    );
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(baseState()),
        operatorId: 'W-owner',
      },
    );
    const reasons = (result.data as { reasons: string[] }).reasons;
    expect(reasons).toContain('worn_machine:40');
    expect(reasons).toContain('low_skill_setup');
  });

  test('a clean order inspected by a low-skill worker does not inherit that skill', () => {
    const base = baseState();
    const workerId = 'W-TEST';
    const order = completedOrder(
      base,
      'plant',
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        downForcePsi: 80,
        targetPopulationPerAcre: 32000,
      },
      { machineId: machineId(base), operatorId: 'W-owner' },
    );
    const state: FarmState = {
      ...withLog(base, logEntry('plant', fieldId(base), order.id)),
      labour: { workers: [worker(0.2)], wagesPayableCents: 0 },
    };
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(base),
        operatorId: workerId,
      },
    );
    expect((result.data as { finding: string }).finding).toBe('PASS');
  });
});

describe('FVI-04 incomplete work-order guard', () => {
  test('a proposed order is rejected without mutating state', () => {
    const state = baseState();
    const proposed: WorkOrderState = {
      ...completedOrder(state, 'plant', {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
      }),
      status: 'proposed',
      progressPct: 0,
    };
    const input = { ...state, workOrders: [proposed] };
    const result = invokeVerify(input, {
      workOrderId: proposed.id,
      checkKind: 'dig_check',
      machineId: machineId(state),
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('WORK_ORDER_NOT_COMPLETE');
    expect((result.data as { status: string }).status).toBe('proposed');
    expect(result.state).toBe(input);
    expect(toolStatusForCode(result.code)).toBe('rejected');
  });

  test('a cancelled or active order cannot be verified either', () => {
    const state = baseState();
    for (const status of ['cancelled', 'active'] as const) {
      const order = completedOrder(state, 'harvest', undefined);
      const result = invokeVerify(
        { ...state, workOrders: [{ ...order, status }] },
        {
          workOrderId: order.id,
          checkKind: 'loss_check',
          machineId: machineId(state),
          operatorId: 'W-owner',
        },
      );
      expect(result.code).toBe('WORK_ORDER_NOT_COMPLETE');
      expect(state.workOrders).toHaveLength(0);
    }
  });
});

describe('FVI-05 status surface and observation alert', () => {
  test('a clean check is reported as audit-ready with the published credit', () => {
    const state = cleanChainState(baseState());
    const clean = recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A');
    const result = invokeStatus(clean);
    const data = result.data as {
      checks: number;
      issues: number;
      auditReady: boolean;
      cleanAuditCreditCents: number;
      unmetPrerequisites: readonly string[];
    };
    expect(data.checks).toBe(1);
    expect(data.issues).toBe(0);
    expect(data.auditReady).toBe(true);
    expect(data.cleanAuditCreditCents).toBe(CLEAN_AUDIT_CREDIT_CENTS);
    expect(data.unmetPrerequisites).toEqual([]);
    expect(result.state).toBe(clean);
  });

  test('an ISSUE reports unmet gates and observation names the status tool', () => {
    const state = cleanChainState(baseState());
    const failed = recordVerificationOutcome(state, 'dig_check', ISSUE, 'WO-A');
    const data = invokeStatus(failed).data as {
      issues: number;
      cleanAuditCreditCents: number;
      unmetPrerequisites: readonly string[];
    };
    expect(data.issues).toBe(1);
    expect(data.cleanAuditCreditCents).toBe(0);
    expect(data.unmetPrerequisites).toContain('outstanding_issues');
    const alerts = buildObservation(failed).alerts;
    expect(
      alerts.some((alert) => alert.enablingTool === 'get_verification_status'),
    ).toBe(true);
  });
});

describe('FVI-06 chain-duty gate', () => {
  test('zero chain records do not satisfy the gate', () => {
    const state = baseState();
    expect(chainAuditReport(state).summary.total).toBeGreaterThan(0);
    expect(verificationFieldsFor(state).auditReady).toBe(false);
    expect(cleanAuditCreditCents(state)).toBe(0);
  });

  test('completed lifecycle duties allow the gate to be satisfied', () => {
    const state = cleanChainState(baseState());
    expect(chainAuditReport(state).traceable).toBe(true);
    expect(
      recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A'),
    ).toBeDefined();
    expect(
      verificationFieldsFor(
        recordVerificationOutcome(state, 'dig_check', PASS, 'WO-A'),
      ).auditReady,
    ).toBe(true);
  });
});

describe('FVI-07 and FVI-08 outcome identity and rework', () => {
  test('the same execution is not recorded twice', () => {
    const state = baseState();
    const first = recordVerificationOutcome(state, 'loss_check', ISSUE, 'WO-A');
    const second = recordVerificationOutcome(first, 'loss_check', PASS, 'WO-A');
    expect(second).toBe(first);
    expect(second.extendedSystems?.verification?.outcomes).toHaveLength(1);
  });

  test('a passing recheck supersedes the ISSUE and can settle the credit once', () => {
    const state = cleanChainState(baseState());
    const failed = recordVerificationOutcome(state, 'dig_check', ISSUE, 'WO-A');
    expect(verificationFieldsFor(failed).auditReady).toBe(false);
    const nextDay = { ...failed, clock: { ...failed.clock, day: 2 } };
    const reworked = recordVerificationOutcome(
      nextDay,
      'dig_check',
      PASS,
      'WO-A',
    );
    expect(verificationFieldsFor(reworked).auditReady).toBe(true);
    expect(cleanAuditCreditCents(reworked)).toBe(CLEAN_AUDIT_CREDIT_CENTS);
    expect(reworked.extendedSystems?.verification?.outcomes).toHaveLength(2);
    expect(reworked.ledger.postings.length).toBe(
      state.ledger.postings.length + 1,
    );
  });

  test('a failing recheck keeps the ISSUE and both records survive in history', () => {
    const state = cleanChainState(baseState());
    const failed = recordVerificationOutcome(state, 'dig_check', ISSUE, 'WO-A');
    const nextDay = { ...failed, clock: { ...failed.clock, day: 2 } };
    const again = recordVerificationOutcome(
      nextDay,
      'dig_check',
      ISSUE,
      'WO-A',
    );
    expect(verificationFieldsFor(again).issues).toBe(1);
    expect(verificationFieldsFor(again).auditReady).toBe(false);
    expect(again.extendedSystems?.verification?.outcomes).toHaveLength(2);
  });
});

describe('FVI-09, FVI-13 exported schema and aliases', () => {
  test('the exported schema enumerates the eight kinds and requires an order id', () => {
    const schema = exportToolSchemas().find(
      (candidate) => candidate.name === 'verify_field',
    );
    expect(schema).toBeDefined();
    const properties = schema?.inputSchema['properties'] as Record<
      string,
      { readonly enum?: readonly string[] }
    >;
    expect(properties?.['checkKind']?.enum ?? []).toHaveLength(8);
    expect(properties?.['check_kind']?.enum ?? []).toHaveLength(8);
    const anyOf = schema?.inputSchema['anyOf'] as readonly unknown[];
    expect(anyOf.length).toBeGreaterThan(1);
  });

  test('a bogus check kind is rejected before the handler', () => {
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'verify_field',
    );
    if (tool === undefined) throw new Error('missing tool');
    expect(
      validateToolArgs(tool, { workOrderId: 'WO-A', checkKind: 'bogus' }).ok,
    ).toBe(false);
    expect(
      validateToolArgs(tool, { workOrderId: 'WO-A', checkKind: 'dig_check' })
        .ok,
    ).toBe(true);
  });

  test('snake_case check_kind normalizes and standalone audits need no machine', () => {
    expect(
      normalizeToolArgKeys({ work_order_id: 'WO-A', check_kind: 'dig_check' }),
    ).toMatchObject({ checkKind: 'dig_check' });
    const state = baseState();
    const order = completedOrder(state, 'plant', undefined);
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        check_kind: 'feed_audit',
        operatorId: 'W-owner',
      },
    );
    expect(result.code).toBe('OK');
    const behind = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'loss_check',
        machineId: 'MISSING-MACHINE',
        operatorId: 'W-owner',
      },
    );
    expect(behind.code).toBe('UNKNOWN_ID');
  });
});

describe('FVI-10 verification invariants', () => {
  test('a valid clean-audit state passes the invariant hub', () => {
    const clean = recordVerificationOutcome(
      cleanChainState(baseState()),
      'dig_check',
      PASS,
      'WO-A',
    );
    expect(() => assertStateInvariants(clean)).not.toThrow();
  });

  test('a corrupt credit or check kind fails fast', () => {
    const clean = recordVerificationOutcome(
      cleanChainState(baseState()),
      'dig_check',
      PASS,
      'WO-A',
    );
    const verification = clean.extendedSystems?.verification;
    if (verification === undefined) throw new Error('no verification state');
    expect(() =>
      assertStateInvariants({
        ...clean,
        extendedSystems: {
          ...clean.extendedSystems,
          verification: { ...verification, traceabilityCreditCents: 1 },
        },
      }),
    ).toThrow();
    expect(() =>
      assertStateInvariants({
        ...clean,
        extendedSystems: {
          ...clean.extendedSystems,
          verification: {
            ...verification,
            outcomes: [
              {
                ...(verification.outcomes[0] as NonNullable<
                  (typeof verification.outcomes)[number]
                >),
                checkKind: 'bogus' as never,
              },
            ],
          },
        },
      }),
    ).toThrow();
  });
});

describe('FVI-11 field-scoped missing-record evidence', () => {
  test('a log entry on another field does not clear the finding', () => {
    const state = baseState();
    const other = state.fields[1]?.id ?? 'F-999';
    const order = completedOrder(state, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
    });
    const result = invokeVerify(
      { ...withLog(state, logEntry('plant', other)), workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(state),
        operatorId: 'W-owner',
      },
    );
    expect((result.data as { reasons: string[] }).reasons).toContain(
      'missing_record:plant',
    );
  });

  test('an entry bound to the inspected work order clears the finding', () => {
    const base = baseState();
    const order = completedOrder(base, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
      planterDepthIn: 2,
    });
    const state = withLog(base, logEntry('plant', fieldId(base), order.id));
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect((result.data as { reasons: string[] }).reasons).not.toContain(
      'missing_record:plant',
    );
  });

  test('an unbound entry on the same field does not clear the finding', () => {
    const base = baseState();
    const order = completedOrder(base, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
    });
    const state = withLog(base, logEntry('plant', fieldId(base)));
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect((result.data as { reasons: string[] }).reasons).toContain(
      'missing_record:plant',
    );
  });
});

describe('FVI-02 stand_count replant carries valid planting data', () => {
  test('a stand_count issue creates a positive-seed replant order that passes invariants', () => {
    const base = baseState();
    const order = completedOrder(
      base,
      'plant',
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 12,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
      },
      { machineId: machineId(base), operatorId: 'W-owner' },
    );
    const state = withLog(base, logEntry('plant', fieldId(base), order.id));
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'stand_count',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      finding: string;
      followUpOrderId?: string;
      downstreamCode: string;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.downstreamCode).toBe('VERIFY_RESEED');
    const replant = result.state.workOrders.find(
      (candidate) => candidate.id === data.followUpOrderId,
    );
    expect(replant?.effectData).toMatchObject({
      kind: 'plant_crop',
      seedUnits: 12,
      populationFactor: 1,
      replant: true,
    });
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });
});

describe('FVI-03 completed-order resources grade the work, not the inspector', () => {
  test('lastMachineId and lastOperatorId are graded after bindings are released', () => {
    const base = baseState();
    const wornId = machineId(base);
    const order: WorkOrderState = {
      ...completedOrder(
        base,
        'plant',
        {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 10,
          seedUnit: 'unit',
          populationFactor: 1,
          planterDepthIn: 2,
          downForcePsi: 80,
          targetPopulationPerAcre: 32000,
        },
        { machineId: null, operatorId: null },
      ),
      lastMachineId: wornId,
      lastOperatorId: 'W-LOW',
    };
    const state: FarmState = {
      ...withLog(base, logEntry('plant', fieldId(base), order.id)),
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === wornId
            ? { ...machine, condition: 40 }
            : machine,
        ),
      },
      labour: {
        workers: [
          {
            id: 'W-LOW',
            role: 'operator',
            skill: 0.2,
            hourlyWageCents: 1000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    const result = invokeVerify(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(baseState()),
        operatorId: 'W-owner',
      },
    );
    const reasons = (result.data as { reasons: string[] }).reasons;
    expect(reasons).toContain('worn_machine:40');
    expect(reasons).toContain('low_skill_setup');
  });
});

describe('FVI-04 missing-record gate binds the selected order', () => {
  test('two plant orders, only the newer logged: the older still reports missing_record', () => {
    const base = baseState();
    const older: WorkOrderState = {
      ...completedOrder(
        base,
        'plant',
        {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 10,
          seedUnit: 'unit',
          populationFactor: 1,
        },
        { machineId: machineId(base), operatorId: 'W-owner' },
      ),
      id: 'WO-OLD',
    };
    const newer: WorkOrderState = {
      ...completedOrder(
        base,
        'plant',
        {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 10,
          seedUnit: 'unit',
          populationFactor: 1,
        },
        { machineId: machineId(base), operatorId: 'W-owner' },
      ),
      id: 'WO-NEW',
    };
    const state = withLog(base, logEntry('plant', fieldId(base), newer.id));
    const result = invokeVerify(
      { ...state, workOrders: [older, newer] },
      {
        workOrderId: older.id,
        checkKind: 'dig_check',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect((result.data as { reasons: string[] }).reasons).toContain(
      'missing_record:plant',
    );
  });
});

describe('FVI-05 calibration_check detects overdue calibration', () => {
  test('an overdue sprayer calibration on the named machine is a finding with a chair fee', () => {
    const base = baseState();
    const target = machineId(base);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 200 },
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === target
            ? { ...machine, calibrationDays: { sprayer: 1 } }
            : machine,
        ),
      },
    };
    const result = invokeVerify(state, {
      checkKind: 'calibration_check',
      machineId: target,
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      finding: string;
      reasons: string[];
      downstreamCode: string;
      extraCostCents: number;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.reasons).toContain('calibration_overdue');
    expect(data.downstreamCode).toBe('CALIBRATION_FIX');
    expect(data.extraCostCents).toBe(5000);
  });

  test('a calibration within its interval passes and a missing machine is rejected', () => {
    const base = baseState();
    const target = machineId(base);
    const fresh: FarmState = {
      ...base,
      clock: { ...base.clock, day: 200 },
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === target
            ? { ...machine, calibrationDays: { sprayer: 199 } }
            : machine,
        ),
      },
    };
    const passed = invokeVerify(fresh, {
      checkKind: 'calibration_check',
      machineId: target,
      operatorId: 'W-owner',
    });
    expect((passed.data as { finding: string }).finding).toBe('PASS');
    const missing = invokeVerify(fresh, {
      checkKind: 'calibration_check',
      operatorId: 'W-owner',
    });
    expect(missing.code).toBe('UNKNOWN_ID');
  });
});

describe('FVI-06 recheck clears the open issue once the rework is done', () => {
  test('missing record then a bound log and a PASS recheck clears both flags', () => {
    const base = baseState();
    const order = completedOrder(
      base,
      'plant',
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        downForcePsi: 80,
        targetPopulationPerAcre: 32000,
      },
      { machineId: machineId(base), operatorId: 'W-owner' },
    );
    const first = invokeVerify(
      { ...base, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'dig_check',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect((first.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect(verificationFieldsFor(first.state).auditReadiness.openIssue).toBe(
      true,
    );
    const day2: FarmState = {
      ...withLog(first.state, logEntry('plant', fieldId(base), order.id)),
      clock: { ...first.state.clock, day: 2 },
    };
    const second = invokeVerify(day2, {
      workOrderId: order.id,
      checkKind: 'dig_check',
      machineId: machineId(base),
      operatorId: 'W-owner',
    });
    expect((second.data as { finding: string }).finding).toBe('PASS');
    const fields = verificationFieldsFor(second.state);
    expect(fields.auditReadiness.openIssue).toBe(false);
    expect(fields.auditReadiness.yearMissingRecords).toBe(false);
  });
});

describe('FVI-07 bin_probe reads the inspected harvest lot', () => {
  test('two same-crop lots: wet on the inspected field and dry elsewhere', () => {
    const base = baseState();
    const otherField = base.fields[1]?.id ?? 'F-002';
    const order = completedOrder(
      base,
      'harvest',
      {
        kind: 'harvest_crop',
        cropId: 'corn',
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 6,
      },
      { machineId: machineId(base), operatorId: 'W-owner' },
    );
    const withLots: FarmState = {
      ...withLog(base, logEntry('harvest', fieldId(base), order.id)),
      inventory: [
        ...base.inventory,
        {
          id: 'L-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10000,
          moisturePct: 18,
          fieldId: fieldId(base),
        },
        {
          id: 'L-DRY',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10000,
          moisturePct: 12,
          fieldId: otherField,
        },
      ],
    };
    const wet = invokeVerify(
      { ...withLots, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'bin_probe',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect((wet.data as { reasons: string[] }).reasons).toContain(
      'high_moisture_storage',
    );
    const swapped: FarmState = {
      ...withLots,
      inventory: withLots.inventory.map((lot) =>
        lot.id === 'L-WET'
          ? { ...lot, moisturePct: 12 }
          : lot.id === 'L-DRY'
            ? { ...lot, moisturePct: 18 }
            : lot,
      ),
    };
    const dry = invokeVerify(
      { ...swapped, workOrders: [order] },
      {
        workOrderId: order.id,
        checkKind: 'bin_probe',
        machineId: machineId(base),
        operatorId: 'W-owner',
      },
    );
    expect((dry.data as { reasons: string[] }).reasons).not.toContain(
      'high_moisture_storage',
    );
  });
});

describe('FVI-08 repeated failing checks do not re-charge', () => {
  test('a day-2 feed_audit repeat reports the issue with no second 1,500c charge', () => {
    const base = baseState();
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('no herd');
    const state: FarmState = {
      ...base,
      rationSpecs: [{ rationId: 'R-1', components: ['a', 'b', 'c'] }],
      livestock: base.livestock.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              feedLot: {
                ...(candidate.feedLot ?? {}),
                rationId: 'R-1',
                components: ['a'],
              },
            }
          : candidate,
      ),
    };
    const first = invokeVerify(state, {
      checkKind: 'feed_audit',
      operatorId: 'W-owner',
    });
    expect((first.data as { extraCostCents: number }).extraCostCents).toBe(
      1500,
    );
    const day2: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 2 },
    };
    const postingsBefore = day2.ledger.postings.length;
    const second = invokeVerify(day2, {
      checkKind: 'feed_audit',
      operatorId: 'W-owner',
    });
    expect((second.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    expect((second.data as { extraCostCents: number }).extraCostCents).toBe(0);
    expect(second.state.ledger.postings.length).toBe(postingsBefore);
  });
});

describe('FVI-09 verification is a non-consuming service', () => {
  test('a fully occupied farm still completes a clean field check', () => {
    const base = baseState();
    const order = completedOrder(
      base,
      'plant',
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        downForcePsi: 80,
        targetPopulationPerAcre: 32000,
      },
      { machineId: machineId(base), operatorId: 'W-owner' },
    );
    const busyOrder: WorkOrderState = {
      ...completedOrder(base, 'plant', undefined, {
        machineId: machineId(base),
        operatorId: 'W-owner',
      }),
      id: 'WO-BUSY',
      status: 'active',
      progressPct: 0,
    };
    const state: FarmState = {
      ...withLog(base, logEntry('plant', fieldId(base), order.id)),
      workOrders: [order, busyOrder],
    };
    const result = invokeVerify(state, {
      workOrderId: order.id,
      checkKind: 'dig_check',
      machineId: machineId(base),
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.workOrders.some(
        (candidate) =>
          candidate.operation === 'verify_field' &&
          candidate.status === 'complete' &&
          candidate.machineId === null,
      ),
    ).toBe(true);
  });
});

describe('FVI-10 status publishes thresholds and readiness', () => {
  test('status lists the three gates and a pre-flight readiness verdict', () => {
    const base = baseState();
    const entry = recordsToolEntries.find(
      (candidate) => candidate.tool.name === 'get_verification_status',
    );
    if (entry === undefined) throw new Error('missing status tool');
    const data = entry.tool.invoke(base, {
      machineId: machineId(base),
      operatorId: 'W-owner',
    }).data as {
      gates: {
        minMachineCondition: number;
        minDigSkill: number;
        maxGrainMoisturePct: number;
      };
      readiness: {
        minCondition: number;
        minSkill: number;
        maxMoisture: number;
        ready: boolean;
      };
    };
    expect(data.gates.minMachineCondition).toBe(50);
    expect(data.gates.minDigSkill).toBe(0.5);
    expect(data.gates.maxGrainMoisturePct).toBe(15);
    expect(data.readiness.minCondition).toBe(50);
    expect(data.readiness.ready).toBe(true);
  });
});

describe('FVI-11 invalid ecosystem evidence stays retryable', () => {
  test('an empty-evidence claim does not latch the record for the year', () => {
    const base = baseState();
    const program = catalog.ecosystemMarkets?.programs.find(
      (candidate) => candidate.id === 'eco-carbon-cover',
    );
    if (program === undefined) throw new Error('missing program');
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-RETRY',
      program,
      fieldId: fieldId(base),
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: base.clock.yearIndex,
      day: 1,
    });
    const first = verifyEcosystemCreditsFromState(base, {
      record,
      program,
      evidence: {
        fieldId: fieldId(base),
        loggedActions: [],
        practice: 'cover_crop',
      },
    });
    expect(first.accepted).toBe(false);
    expect(first.reasons).toContain('invalid_evidence');
    expect(first.record.status).toBe('enrolled');
    expect(first.record.lastVerificationYearIndex).toBeUndefined();
  });
});

describe('FVI-14 exported schema has no dead anyOf branch or ignored readings', () => {
  test('every anyOf required key exists in properties; ignored reading args are gone', () => {
    const schema = exportToolSchemas().find(
      (candidate) => candidate.name === 'verify_field',
    );
    if (schema === undefined) throw new Error('missing verify_field schema');
    const properties = schema.inputSchema['properties'] as Record<
      string,
      unknown
    >;
    const anyOf = (schema.inputSchema['anyOf'] ?? []) as readonly {
      readonly required?: readonly string[];
    }[];
    for (const branch of anyOf) {
      for (const key of branch.required ?? []) {
        expect(properties[key]).toBeDefined();
      }
    }
    expect(properties['grainMoisturePct']).toBeUndefined();
    expect(properties['rationComponentsFed']).toBeUndefined();
  });
});

describe('FVI-15 standalone audits need no prior work order', () => {
  test('calibration_check and feed_audit run without a prior order', () => {
    const base = baseState();
    const calibration = invokeVerify(base, {
      checkKind: 'calibration_check',
      machineId: machineId(base),
      operatorId: 'W-owner',
    });
    expect(calibration.code).toBe('OK');
    const feed = invokeVerify(base, {
      checkKind: 'feed_audit',
      operatorId: 'W-owner',
    });
    expect(feed.code).toBe('OK');
  });
});

describe('FVI-16 description advertises only real downstream effects', () => {
  test('the description names the priced effects and drops uniformity fixes', () => {
    const schema = exportToolSchemas().find(
      (candidate) => candidate.name === 'verify_field',
    );
    if (schema === undefined) throw new Error('missing verify_field schema');
    expect(schema.description).not.toContain('uniformity fixes');
    expect(schema.description).toContain('reseeds');
    expect(schema.description).toContain('recalibration');
  });
});
