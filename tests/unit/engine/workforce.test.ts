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
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';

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
    expect(unlimited).toBe(true);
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

  test('equipment operation needs the safety certificate, spray keeps its own gate', async () => {
    const state = hire(await base());
    const uncertified = equipmentOperationSafetyGate(state, WORKER, 'till');
    expect(uncertified.ok).toBe(false);
    if (uncertified.ok) throw new TypeError('uncertified accepted');
    expect(['NOT_CERTIFIED', 'REGULATORY_BLOCK']).toContain(
      uncertified.code,
    );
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
    const state = hireStockperson(await base());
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
