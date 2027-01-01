/** Agent-readiness v6 verification-ready-farmer regressions (VRF-07/09/10/11/13/14/15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  chainAuditReport,
  recordChainAudit,
} from '../../src/farmbench/engine/chain-audit.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { OWNER_OPERATOR_BANDS } from '../../src/farmbench/engine/labor.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { TaskAssignmentState } from '../../src/farmbench/engine/state/foundation-seams.ts';
import { assertVerificationState } from '../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  evaluateVerificationCheck,
  verificationFieldsFor,
} from '../../src/farmbench/engine/verification.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
let seq = 0;
async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `vrf-${seq}`);
}

function plantedState(base: FarmState): FarmState {
  const field = base.fields[0];
  if (field === undefined) throw new Error('no starting field');
  return {
    ...base,
    fields: [
      {
        ...field,
        cropStand: { stage: 'vegetative', cropId: 'corn' } as never,
      },
      ...base.fields.slice(1),
    ],
  };
}

function withFertilizeLog(base: FarmState): FarmState {
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      operationsLog: [
        ...(base.extendedSystems?.operationsLog ?? []),
        {
          id: 'LOG-VRF13',
          yearIndex: base.clock.yearIndex,
          day: base.clock.day,
          phase: base.clock.phase,
          actor: 'owner',
          action: 'fertilise_field',
          filedByAgent: true,
        },
      ],
    },
  };
}

describe('verification-ready-farmer regressions', () => {
  test('VRF-07: a prior-year chain row cannot discharge this year’s duty', async () => {
    const run = await createRun({ seed: '1' });
    let state = plantedState(run.state);
    state = recordChainAudit(state, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
    });
    expect(
      chainAuditReport(state).rows.find(
        (row) => row.chainId === 'crop-season' && row.dutyId === 'plant',
      )?.status,
    ).toBe('complete');
    const nextYear: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 1 },
    };
    const nextRow = chainAuditReport(nextYear).rows.find(
      (candidate) =>
        candidate.chainId === 'crop-season' && candidate.dutyId === 'plant',
    );
    expect(nextRow?.status).toBe('missing');
    expect(chainAuditReport(nextYear).traceable).toBe(false);
  });

  test('VRF-09: stale prior-year settled credit does not throw the invariant', async () => {
    const run = await createRun({ seed: '1' });
    const base: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        verification: {
          outcomes: [
            {
              key: 'v-old',
              workOrderId: 'WO-OLD',
              checkKind: 'dig_check',
              finding: 'PASS',
              reasons: [],
              reworkHours: 0,
              yearIndex: 0,
              day: 1,
            },
          ],
          traceabilityCreditCents: 5000,
          creditSettlementYearIndex: 0,
        },
      },
    };
    expect(() => assertVerificationState(base)).toThrow(
      'verification credit disagrees with the audit gate',
    );
    const nextYear: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 1 },
    };
    expect(() => assertVerificationState(nextYear)).not.toThrow();
    // Current-year outcomes only: a prior-year issue cannot latch the gate.
    const priorIssue: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 1, day: 1 },
      extendedSystems: {
        ...run.state.extendedSystems,
        verification: {
          outcomes: [
            {
              key: 'v-bad',
              workOrderId: 'WO-X',
              checkKind: 'dig_check',
              finding: 'ISSUE_FOUND',
              reasons: ['worn_machine:20'],
              reworkHours: 1,
              yearIndex: 0,
              day: 1,
            },
          ],
        },
      },
    };
    expect(verificationFieldsFor(priorIssue).auditReadiness.openIssue).toBe(
      false,
    );
  });

  test('VRF-10: observation warns about missing chain rows and duties carry ordered deadlines', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    session.run = {
      ...session.run,
      state: { ...session.run.state, clock: clockAtTick(396) },
    } as typeof session.run;
    const observation = await call(session, 'get_observation', {});
    const alerts = (
      observation.data as { alerts?: { id: string; enablingTool?: string }[] }
    ).alerts;
    const chainAlert = (alerts ?? []).find(
      (alert) => alert.id === 'chain:audit_missing',
    );
    expect(chainAlert).toBeDefined();
    expect(chainAlert?.enablingTool).toBe('get_chain_audit');
    const dutiesResult = await call(session, 'get_lifecycle_duties', {
      chainId: 'crop-season',
    });
    const duties = (
      dutiesResult.data as {
        duties: { id: string; dueDay: number }[];
      }
    ).duties;
    const due = (id: string) =>
      duties.find((duty) => duty.id === id)?.dueDay ?? -1;
    expect(due('soil-test')).toBeLessThan(due('plant'));
    expect(due('harvest')).toBeLessThan(due('dry-store'));
    expect(due('dry-store')).toBeLessThanOrEqual(due('sell'));
  });

  test('VRF-11: an overdue stand_count carries one calibration reason', () => {
    const outcome = evaluateVerificationCheck({
      checkKind: 'stand_count',
      machineCondition: 80,
      calibrationOverdue: true,
      workerSkill: 1,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        targetPopulationPerAcre: 30000,
        seedPlateId: 'corn-plate-1',
        meterSetting: 'corn-meter-1',
        tenderCleanoutVerified: true,
      },
    });
    expect(
      outcome.reasons.filter((reason) => reason === 'planter_uncalibrated'),
    ).toHaveLength(1);
  });

  test('VRF-13: completing a duty charges its operator minutes once and fails closed', async () => {
    const run = await createRun({ seed: '1' });
    let state = withFertilizeLog(run.state);
    const before = state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    state = recordChainAudit(state, {
      chainId: 'crop-season',
      dutyId: 'fertilize',
      status: 'complete',
    });
    const charged = state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    expect(charged - before).toBeCloseTo(90 / 60, 6);
    const repeat = recordChainAudit(state, {
      chainId: 'crop-season',
      dutyId: 'fertilize',
      status: 'complete',
    });
    expect(repeat.extendedSystems?.wellbeing?.workedHoursToday).toBe(charged);

    const session = createSession(run);
    const freshExhausted = withFertilizeLog(run.state);
    const exhausted: FarmState = {
      ...freshExhausted,
      extendedSystems: {
        ...freshExhausted.extendedSystems,
        wellbeing: {
          ...(freshExhausted.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 0,
            consecutiveWorkDays: 0,
          }),
          workedHoursToday: OWNER_OPERATOR_BANDS.maxHoursPerDay,
        },
      },
    };
    session.run = { ...session.run, state: exhausted } as typeof session.run;
    const rejected = await call(session, 'record_chain_audit', {
      chainId: 'crop-season',
      dutyId: 'fertilize',
      status: 'complete',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect((rejected.data as { reason?: string }).reason).toBe(
      'owner hours exhausted',
    );
  });

  test('VRF-14: verify_field provider schema does not advertise caller audit readings', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'verify_field',
    );
    expect(schema).toBeDefined();
    const properties = Object.keys(
      (schema as { inputSchema?: { properties?: Record<string, unknown> } })
        .inputSchema?.properties ?? {},
    );
    for (const key of [
      'grainMoisturePct',
      'grain_moisture_pct',
      'rationComponentsFed',
      'rationComponentsExpected',
    ]) {
      expect(properties).not.toContain(key);
    }
    expect(findTool('verify_field')).toBeDefined();
  });

  test('VRF-15: a bad-reviewed verified task counts as a failed review', async () => {
    const run = await createRun({ seed: '1' });
    const task: TaskAssignmentState = {
      id: 'T-VRF15',
      kind: 'night_check',
      workerId: 'W-VRF15',
      managerId: 'W-VRF15',
      status: 'verified',
      reviewState: 'reviewed_bad',
      yearIndex: 0,
      day: 1,
    };
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: {
        ...(base.labour ?? {
          wagesPayableCents: 0,
          workers: [],
          sequences: {},
        }),
        workers: [
          ...(base.labour?.workers ?? []),
          {
            id: 'W-VRF15',
            employed: true,
            role: 'hand',
            skill: 0.8,
            fatigue: 0,
            hourlyWageCents: 1000,
            shiftHours: 8,
            payAccruedCents: 0,
          },
        ],
      },
      taskAssignments: [task],
    };
    const session = createSession({ ...run, state });
    const performance = await call(session, 'get_worker_performance', {
      workerId: 'W-VRF15',
    });
    expect(performance.code).toBe('OK');
    expect(
      (performance.data as { failedReviewTaskIds: string[] })
        .failedReviewTaskIds,
    ).toContain('T-VRF15');
  });

  test('VRF-03: an overdue machine raises calibration_overdue and the recalibration charge', async () => {
    const run = await createRun({ seed: '1' });
    const machine = run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const overdueMachine = {
      ...machine,
      condition: 90,
      calibrationDays: {
        ...(machine.calibrationDays ?? {}),
        planter: 0,
        sprayer: 0,
        combine: 0,
      },
    };
    const state: FarmState = {
      ...run.state,
      clock: clockAtTick(299 * 4),
      machinery: {
        ...run.state.machinery,
        machines: [overdueMachine, ...run.state.machinery.machines.slice(1)],
      },
    };
    const session = createSession(run);
    session.run = { ...session.run, state } as typeof session.run;
    const cashBefore = state.finance.cashCents;
    const checked = await call(session, 'verify_field', {
      checkKind: 'calibration_check',
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    expect(checked.code).toBe('OK');
    const data = checked.data as {
      finding: string;
      reasons: string[];
      downstreamCode: string;
      extraCostCents: number;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.reasons).toContain('calibration_overdue');
    expect(data.downstreamCode).toBe('CALIBRATION_FIX');
    expect(data.extraCostCents).toBe(5000);
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 5000);
  });

  test('VRF-04: missing-record check binds to the inspected prior order, not the latest one', async () => {
    const run = await createRun({ seed: '1' });
    const field = run.state.fields[0];
    const machine = run.state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting state missing field or machine');
    }
    const order = (id: string) => ({
      id,
      operation: 'plant' as const,
      fieldId: field.id,
      acres: 10,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete' as const,
      progressPct: 100,
      totalDistanceKm: 1,
      remainingDistanceKm: 0,
      areaRateAcH: 10,
      startedTick: 0,
      lastProgressTick: 0,
      lastProgressHours: 1,
      lastMachineId: machine.machineId,
      lastOperatorId: 'W-owner',
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'plant_crop' as const,
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        targetPopulationPerAcre: 30000,
        seedPlateId: 'corn-plate-1',
        meterSetting: 'corn-meter-1',
        tenderCleanoutVerified: true,
      },
    });
    const undocumented = order('WO-VRF04-A');
    const documented = order('WO-VRF04-B');
    const state: FarmState = {
      ...run.state,
      workOrders: [...run.state.workOrders, undocumented, documented],
      extendedSystems: {
        ...run.state.extendedSystems,
        operationsLog: [
          ...(run.state.extendedSystems?.operationsLog ?? []),
          {
            id: 'LOG-VRF04-B',
            yearIndex: run.state.clock.yearIndex,
            day: run.state.clock.day,
            phase: run.state.clock.phase,
            actor: 'owner',
            action: 'plant',
            workOrderId: documented.id,
            filedByAgent: true,
          },
        ],
      },
    };
    const session = createSession(run);
    session.run = { ...session.run, state } as typeof session.run;
    const onUndocumented = await call(session, 'verify_field', {
      workOrderId: undocumented.id,
      checkKind: 'dig_check',
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    expect(onUndocumented.code).toBe('OK');
    expect((onUndocumented.data as { reasons: string[] }).reasons).toContain(
      'missing_record:plant',
    );
    const documentedSession = createSession(run);
    documentedSession.run = {
      ...documentedSession.run,
      state,
    } as typeof session.run;
    const onDocumented = await call(documentedSession, 'verify_field', {
      workOrderId: documented.id,
      checkKind: 'dig_check',
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    expect(onDocumented.code).toBe('OK');
    expect((onDocumented.data as { reasons: string[] }).reasons).not.toContain(
      'missing_record:plant',
    );
  });

  test('VRF-05: verify_field grades the prior order’s machine and operator, not the inspector', async () => {
    const run = await createRun({ seed: '1' });
    const field = run.state.fields[0];
    const machine = run.state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting state missing field or machine');
    }
    const worn = { ...machine, condition: 40 };
    const pristine = {
      ...machine,
      machineId: `${machine.machineId}-pristine`,
      condition: 95,
    };
    const prior = {
      id: 'WO-VRF05-A',
      operation: 'plant' as const,
      fieldId: field.id,
      acres: 10,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete' as const,
      progressPct: 100,
      totalDistanceKm: 1,
      remainingDistanceKm: 0,
      areaRateAcH: 10,
      startedTick: 0,
      lastProgressTick: 0,
      lastProgressHours: 1,
      lastMachineId: worn.machineId,
      lastOperatorId: 'W-owner',
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'plant_crop' as const,
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'unit',
        populationFactor: 1,
        planterDepthIn: 2,
        targetPopulationPerAcre: 30000,
        seedPlateId: 'corn-plate-1',
        meterSetting: 'corn-meter-1',
        tenderCleanoutVerified: true,
      },
    };
    const state: FarmState = {
      ...run.state,
      machinery: {
        ...run.state.machinery,
        machines: [worn, pristine],
      },
      workOrders: [...run.state.workOrders, prior],
      extendedSystems: {
        ...run.state.extendedSystems,
        operationsLog: [
          ...(run.state.extendedSystems?.operationsLog ?? []),
          {
            id: 'LOG-VRF05-A',
            yearIndex: run.state.clock.yearIndex,
            day: run.state.clock.day,
            phase: run.state.clock.phase,
            actor: 'owner',
            action: 'plant',
            workOrderId: prior.id,
            filedByAgent: true,
          },
        ],
      },
    };
    const session = createSession(run);
    session.run = { ...session.run, state } as typeof session.run;
    const checked = await call(session, 'verify_field', {
      workOrderId: prior.id,
      checkKind: 'dig_check',
      machineId: pristine.machineId,
      operatorId: 'W-owner',
    });
    expect(checked.code).toBe('OK');
    expect((checked.data as { reasons: string[] }).reasons).toContain(
      'worn_machine:40',
    );
  });
});
