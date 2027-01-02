/** Workforce depth: rosters, specialties, spend authority, certification exams. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { delegateWorkOrder } from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceStandingDuties,
  attemptCertification,
  delegatedJobCostCentsForOrder,
  dutyHoursRequestedForState,
  dutyHoursReservedForState,
  equipmentOperationSafetyGate,
  isWorkerSpecialtyId,
  MAX_SPEND_AUTHORITY_CENTS,
  runDutyRound,
  setSpendLimit,
  setStandingDuty,
  setWorkerSpecialty,
  standingDutiesFor,
  standingDutyAlerts,
  withinSpendAuthority,
  workerSkillFactor,
} from '../../../src/farmbench/engine/workforce.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { delegationToolEntries } from '../../../src/farmbench/tools/registry/delegation.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { schedulerToolEntries } from '../../../src/farmbench/tools/registry/scheduler.ts';

const SEED = 'workforce-tests';
const WORKER = 'W-test';
const catalogForTest = await loadCatalogBundle();

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  return buildStartingState(catalog);
}

function hire(state: FarmState): FarmState {
  const entry = laborToolEntries.find(
    (item) => item.tool.name === 'hire_worker',
  );
  if (entry === undefined) throw new TypeError('missing hire tool');
  const hired = entry.tool.invoke(
    state,
    {
      workerId: WORKER,
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
    },
    { catalog: catalogForTest },
  );
  expect(hired.code).toBe('OK');
  return hired.state;
}

function hireStockperson(state: FarmState): FarmState {
  const hired = hire(state);
  const assigned = setWorkerSpecialty(hired, WORKER, 'stockperson');
  if (!assigned.ok) throw new TypeError('stockperson specialty failed');
  return assigned.state;
}

function withHerd(state: FarmState): FarmState['livestock'][number] {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('missing herd');
  return herd;
}

// @lat: [[machinery-labor#Worker skill, authority, and standing rosters]]
// @lat: [[unit-engine#Worker skill, authority, and standing rosters]]
describe('worker skill, authority, and standing rosters', () => {
  test('specialties are a closed vocabulary with a skill floor', async () => {
    expect(isWorkerSpecialtyId('milker')).toBe(true);
    expect(isWorkerSpecialtyId('wizard')).toBe(false);
    const state = hire(await base());
    const assigned = setWorkerSpecialty(state, WORKER, 'machine_operator');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) throw new TypeError('specialty failed');
    expect(
      assigned.state.workerSeams?.find((seam) => seam.workerId === WORKER)
        ?.specialty,
    ).toBe('machine_operator');
    const wizard = setWorkerSpecialty(state, WORKER, 'wizard');
    expect(wizard.ok).toBe(false);
    if (wizard.ok) throw new TypeError('wizard specialty accepted');
    expect(wizard.code).toBe('VALIDATION_ERROR');
  });

  test('standing duty round stamps the herd care ledger with an attribution', async () => {
    const state = hire(await base());
    const herd = withHerd(state);
    const booked = setStandingDuty(
      state,
      'water',
      [WORKER],
      1,
      state.clock,
      herd.id,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new TypeError('booking failed');
    const round = runDutyRound(
      booked.state,
      booked.data.id,
      WORKER,
      state.clock,
    );
    expect(round.ok).toBe(true);
    if (!round.ok) throw new TypeError('round failed');
    expect(standingDutiesFor(round.state)?.completions).toHaveLength(1);
    expect(standingDutiesFor(round.state)?.completions[0]?.workerId).toBe(
      WORKER,
    );
    expect(() => assertStateInvariants(round.state)).not.toThrow();
  });

  test('night advance materializes due duties deterministically', async () => {
    const state = hire(await base());
    const herd = withHerd(state);
    const booked = setStandingDuty(
      state,
      'feed',
      [WORKER],
      2,
      state.clock,
      herd.id,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const later = {
      ...booked.state,
      clock: { ...state.clock, day: state.clock.day + 3 },
    };
    const first = advanceStandingDuties(later, SEED);
    const second = advanceStandingDuties(later, SEED);
    expect(standingDutiesFor(first)?.completions).toHaveLength(1);
    expect(
      standingDutiesFor(first)?.completions.map((item) => item.status),
    ).toEqual(
      standingDutiesFor(second)?.completions.map((item) => item.status),
    );
    expect(standingDutyAlerts(first)).toHaveLength(0);
  });

  test('spend limit returns APPROVAL_REQUIRED for a larger delegated order', async () => {
    const state = hire(await base());
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const proposed = createWorkOrder({
      id: 'WO-SPEND-TEST',
      operation: 'weed',
      fieldId: field.id,
      acres: 10,
      createdTick: 0,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
    });
    const order = { ...proposed, status: 'queued' as const };
    const foremanEntry = laborToolEntries.find(
      (item) => item.tool.name === 'hire_worker',
    );
    if (foremanEntry === undefined) throw new TypeError('missing hire tool');
    const foremanResult = foremanEntry.tool.invoke(
      state,
      {
        workerId: 'W-foreman',
        role: 'foreman',
        skill: 1,
        hourlyWageCents: 2500,
        shiftHours: 8,
      },
      { catalog: catalogForTest },
    );
    if (foremanResult.code !== 'OK') throw new TypeError('foreman hire failed');
    const withOrder = {
      ...foremanResult.state,
      // The hand stands under this foreman: foreman-led delegation is scoped.
      workerSeams: [
        ...(foremanResult.state.workerSeams ?? []).filter(
          (seam) => seam.workerId !== WORKER,
        ),
        {
          ...((foremanResult.state.workerSeams ?? []).find(
            (seam) => seam.workerId === WORKER,
          ) ?? {}),
          workerId: WORKER,
          managerId: 'W-foreman',
        },
      ],
      workOrders: [...foremanResult.state.workOrders, order],
    };
    const limited = setSpendLimit(withOrder, 'W-foreman', 1);
    expect(limited.ok).toBe(true);
    if (!limited.ok) throw new TypeError('limit failed');
    expect(withinSpendAuthority(limited.state, 'W-foreman', 1)).toBe(false);
    const delegated = delegateWorkOrder(
      limited.state,
      order.id,
      WORKER,
      'W-foreman',
    );
    expect('code' in delegated ? delegated.code : undefined).toBe(
      'APPROVAL_REQUIRED',
    );
    const unlimited = withinSpendAuthority(withOrder, 'W-foreman', 100);
    // The gate is fail-closed: an absent seam means no delegated authority.
    expect(unlimited).toBe(false);
    // The owner is exempt from the delegate seam.
    expect(withinSpendAuthority(withOrder, 'W-owner', 100)).toBe(true);
    // The over-authority guard is a clean domain rejection, not a harness
    // fault: the code is registered and the seam is unchanged.
    const seamBefore = limited.state.workerSeams?.find(
      (seam) => seam.workerId === 'W-foreman',
    );
    const overLimit = setSpendLimit(
      limited.state,
      'W-foreman',
      MAX_SPEND_AUTHORITY_CENTS + 1,
    );
    expect(overLimit.ok).toBe(false);
    if (overLimit.ok) throw new TypeError('over-limit accepted');
    expect(overLimit.code).toBe('AUTHORITY_EXCEEDED');
    expect(
      overLimit.state.workerSeams?.find(
        (seam) => seam.workerId === 'W-foreman',
      ),
    ).toEqual(seamBefore);
    const atLimit = setSpendLimit(
      withOrder,
      'W-foreman',
      MAX_SPEND_AUTHORITY_CENTS,
    );
    expect(atLimit.ok).toBe(true);
  });

  test('an unset spend limit refuses delegation fail-closed with an actionable payload', async () => {
    const state = hire(await base());
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const proposed = createWorkOrder({
      id: 'WO-SPEND-UNSET',
      operation: 'weed',
      fieldId: field.id,
      acres: 10,
      createdTick: 0,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
    });
    const withOrder = {
      ...state,
      workOrders: [
        ...state.workOrders,
        { ...proposed, status: 'queued' as const },
      ],
    };
    // No seam limit on the hand: the gate is fail-closed.
    expect(withinSpendAuthority(withOrder, WORKER, 10)).toBe(false);
    const refused = delegateWorkOrder(withOrder, proposed.id, WORKER);
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new TypeError('unlimited delegation accepted');
    expect(refused.code).toBe('APPROVAL_REQUIRED');
    expect(refused.data?.['limitCents']).toBe(0);
    expect(refused.data?.['costCents']).toBe(
      delegatedJobCostCentsForOrder(withOrder, proposed, WORKER),
    );
    expect(refused.data?.['approverId']).toBe(WORKER);
    // The refusal leaves the order and seams untouched.
    expect(
      withOrder.workerSeams?.find((seam) => seam.workerId === WORKER)
        ?.spendLimitCents,
    ).toBeUndefined();
    expect(
      withOrder.workOrders.find((order) => order.id === proposed.id)?.status,
    ).toBe('queued');
  });

  test('the delegation tool maps APPROVAL_REQUIRED to the manage_workforce remedy', async () => {
    const state = hire(await base());
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const proposed = createWorkOrder({
      id: 'WO-SPEND-TOOL',
      operation: 'weed',
      fieldId: field.id,
      acres: 10,
      createdTick: 0,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
    });
    const withOrder = {
      ...state,
      workOrders: [
        ...state.workOrders,
        { ...proposed, status: 'queued' as const },
      ],
    };
    const entry = delegationToolEntries.find(
      (item) => item.tool.name === 'delegate_work_order',
    );
    if (entry === undefined) throw new TypeError('missing delegate tool');
    const result = entry.tool.invoke(
      withOrder,
      { workOrderId: proposed.id, workerId: WORKER },
      { catalog: catalogForTest },
    );
    expect(result.code).toBe('APPROVAL_REQUIRED');
    expect(result.data?.['enablingTool']).toBe('manage_workforce');
    expect(result.data?.['argument']).toBe('action=spend_limit');
    expect(result.data?.['workerId']).toBe(WORKER);
    expect(result.data?.['limitCents']).toBe(0);
    expect(result.data?.['costCents']).toBe(
      delegatedJobCostCentsForOrder(withOrder, proposed, WORKER),
    );
    expect(result.data?.['approverId']).toBe(WORKER);
    expect(result.state).toBe(withOrder);
  });

  test('standing duty rejects duplicate assignees and caps per-worker duty hours', async () => {
    const state = hire(await base());
    const duplicate = setStandingDuty(
      state,
      'clean',
      [WORKER, WORKER],
      1,
      state.clock,
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.code).toBe('VALIDATION_ERROR');
      expect(duplicate.data?.['field']).toBe('assignees');
    }

    const lowShift: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((item) =>
          item.id === WORKER ? { ...item, shiftHours: 1 } : item,
        ),
      },
    };
    let booked: FarmState = lowShift;
    for (const task of ['water', 'feed', 'bedding', 'clean'] as const) {
      const roster = setStandingDuty(booked, task, [WORKER], 1, booked.clock);
      expect(roster.ok).toBe(true);
      if (!roster.ok) throw new TypeError('roster booking failed');
      booked = roster.state;
    }
    // Raw claim 0.25 + 0.5 + 0.5 + 1 = 2.25h, capped at shiftHours*1.5 = 1.5h.
    expect(dutyHoursRequestedForState(booked)).toBe(2.25);
    expect(dutyHoursReservedForState(booked)).toBe(1.5);

    const capacityEntry = schedulerToolEntries.find(
      (item) => item.tool.name === 'get_action_capacity',
    );
    if (capacityEntry === undefined)
      throw new TypeError('missing capacity tool');
    const capacity = capacityEntry.tool.invoke(
      booked,
      {},
      { catalog: catalogForTest },
    );
    expect(capacity.code).toBe('OK');
    expect(capacity.data?.['dutyHoursReserved']).toBe(1.5);
    expect(capacity.data?.['dutyHoursReservedRaw']).toBe(2.25);
  });

  test('spending limits require an employed hand', async () => {
    const state = hire(await base());
    const unemployed: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((item) =>
          item.id === WORKER ? { ...item, employed: false } : item,
        ),
      },
    };
    const refused = setSpendLimit(unemployed, WORKER, 100);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('WORKER_NOT_EMPLOYED');
    const accepted = setSpendLimit(state, WORKER, 100);
    expect(accepted.ok).toBe(true);
  });

  test('equipment operation needs the safety certificate, spray keeps its own gate', async () => {
    const state = hire(await base());
    const uncertified = equipmentOperationSafetyGate(state, WORKER, 'till');
    expect(uncertified.ok).toBe(false);
    if (uncertified.ok) throw new TypeError('uncertified accepted');
    expect(['NOT_CERTIFIED', 'REGULATORY_BLOCK']).toContain(uncertified.code);
    expect(uncertified.data['required']).toBe('equipment_training');
    expect(uncertified.data['enablingTool']).toBe('manage_workforce');
    const certified: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((worker) =>
          worker.id === WORKER
            ? { ...worker, certifications: ['equipment_training'] }
            : worker,
        ),
      },
    };
    expect(equipmentOperationSafetyGate(certified, WORKER, 'till').ok).toBe(
      true,
    );
    // Spray is exempt from this gate: its pesticide/WPS credentials decide.
    expect(equipmentOperationSafetyGate(state, WORKER, 'spray').ok).toBe(true);
  });

  test('certification exam is seeded, charges cash and raises skill on a pass', async () => {
    const hired = hire(await base());
    const state = {
      ...hired,
      finance: {
        ...hired.finance,
        cashCents: hired.finance.cashCents + 1_000_000,
      },
    };
    const cash = state.finance.cashCents;
    const result = attemptCertification(
      state,
      WORKER,
      'sprayer_applicator',
      state.clock,
      SEED,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('expected a pass on the pass seed');
    const worker = result.state.labour?.workers.find(
      (item) => item.id === WORKER,
    );
    const before = state.labour?.workers.find((item) => item.id === WORKER);
    expect(worker?.skill).toBeGreaterThan(before?.skill ?? 0);
    expect(worker?.certifications).toContain('sprayer_applicator');
    expect(result.state.finance.cashCents).toBeLessThan(cash);
    expect(
      result.state.workerSeams?.find((seam) => seam.workerId === WORKER)
        ?.certAttempts ?? 0,
    ).toBe(1);
  });

  test('failed exam still charges the fee and persists the attempt', async () => {
    const hired = hire(await base());
    const state = {
      ...hired,
      finance: {
        ...hired.finance,
        cashCents: hired.finance.cashCents + 1_000_000,
      },
    };
    const cash = state.finance.cashCents;
    const failed = attemptCertification(
      state,
      WORKER,
      'sprayer_applicator',
      state.clock,
      'alpha',
    );
    expect(failed.ok).toBe(false);
    if (failed.ok) throw new TypeError('expected a miss on the fail seed');
    expect(failed.code).toBe('CERT_EXAM_FAILED');
    expect(failed.state.finance.cashCents).toBeLessThan(cash);
    expect(
      failed.state.workerSeams?.find((seam) => seam.workerId === WORKER)
        ?.certAttempts ?? 0,
    ).toBe(1);
    expect(
      failed.state.labour?.workers.find((item) => item.id === WORKER)
        ?.certifications ?? [],
    ).not.toContain('sprayer_applicator');
    expect(() => assertStateInvariants(failed.state)).not.toThrow();
  });

  test('duty round charges the published care cost', async () => {
    const stockState = hireStockperson(await base());
    const state: FarmState = {
      ...stockState,
      labour: {
        ...(stockState.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: (stockState.labour?.workers ?? []).map((item) =>
          item.id === WORKER
            ? { ...item, certifications: ['vet_assistant'] }
            : item,
        ),
      },
      extendedSystems: {
        ...stockState.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'gloves', quantity: 1 }],
        },
      },
    };
    const herd = withHerd(state);
    const booked = setStandingDuty(
      state,
      'vaccinate',
      [WORKER],
      1,
      state.clock,
      herd.id,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const cash = booked.state.finance.cashCents;
    const round = runDutyRound(
      booked.state,
      booked.data.id,
      WORKER,
      state.clock,
    );
    expect(round.ok).toBe(true);
    if (!round.ok) throw new TypeError('round failed');
    expect(round.data.costCents).toBe(5_000);
    expect(round.state.finance.cashCents).toBeLessThan(cash);
    const broke = runDutyRound(
      { ...booked.state, finance: { ...booked.state.finance, cashCents: 0 } },
      booked.data.id,
      WORKER,
      state.clock,
    );
    expect(broke.ok).toBe(false);
    if (broke.ok) throw new TypeError('free round succeeded');
    expect(broke.code).toBe('INSUFFICIENT_FUNDS');
  });

  test('worker skill factor is neutral without an assigned worker', async () => {
    const state = hire(await base());
    expect(workerSkillFactor(state, null)).toBe(1);
    expect(workerSkillFactor(state, WORKER)).toBeGreaterThan(0.9);
  });

  test('roster alerts appear in the daily observation', async () => {
    const state = hireStockperson(await base());
    const herd = withHerd(state);
    const booked = setStandingDuty(
      state,
      'inspect',
      [WORKER],
      1,
      state.clock,
      herd.id,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const later = {
      ...booked.state,
      clock: { ...state.clock, day: state.clock.day + 2 },
    };
    expect(standingDutyAlerts(later).length).toBeGreaterThan(0);
    expect(
      buildObservation(later).alerts.some((alert) =>
        alert.id.startsWith('rosters:'),
      ),
    ).toBe(true);
  });

  test('invariants reject unknown specialties and malformed duties', async () => {
    const state = hire(await base());
    const seam = state.workerSeams?.find((item) => item.workerId === WORKER);
    const invalid = {
      ...state,
      workerSeams: [
        ...(state.workerSeams ?? []),
        { ...(seam ?? { workerId: WORKER }), specialty: 'wizard' },
      ],
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('workforce tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'workforce-tools' });
    const session = createSession(run);
    const gaps = await invokeTool(session, 'manage_workforce', {
      action: 'gaps',
    });
    expect(gaps.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId: WORKER,
      specialty: 'wizard',
    });
    expect(bad.code).toBe('UNKNOWN_WORKER');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(setStandingDuty).not.toBeAny();
expectTypeOf(advanceStandingDuties).not.toBeAny();
expectTypeOf(withinSpendAuthority).not.toBeAny();
expectTypeOf(workerSkillFactor).not.toBeAny();
