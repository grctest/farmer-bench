/** Farm-owner entity readiness: acceptance tests for findings FO-01 through FO-07. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  assertOrgHierarchy,
  delegateWorkOrder,
  ORG_OWNER_ID,
  orgChart,
} from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  OWNER_LABOR_COST_CENTS_PER_HOUR,
  operatorHoursWorkedOnDay,
  ownerLaborCostCents,
  ownerWorkOutcome,
  settleWorkerPay,
} from '../../../src/farmbench/engine/labor.ts';
import {
  createLaborSystem,
  rollInjury,
  rollWorkerIllness,
  runNightDomainPasses,
} from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { workerSkillFactor } from '../../../src/farmbench/engine/workforce.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-farm-owner]]
const catalog = await loadCatalogBundle();
const SEED = 'fo-regression';

function hireTool() {
  const entry = laborToolEntries.find(
    (item) => item.tool.name === 'hire_worker',
  );
  if (entry === undefined) throw new TypeError('missing hire_worker tool');
  return entry;
}

function toolNamed(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing ${name} tool`);
  return tool;
}

function wellbeingOf(state: ReturnType<typeof buildStartingState>) {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) throw new TypeError('missing wellbeing seam');
  return wellbeing;
}

function withWellbeing(
  state: ReturnType<typeof buildStartingState>,
  patch: Record<string, unknown>,
) {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: { ...wellbeingOf(state), ...patch },
    },
  };
}

function activeOwnerOrder(
  state: ReturnType<typeof buildStartingState>,
  id: string,
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id,
    operation: 'till',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  return activateWorkOrder(
    reserveWorkOrder(proposed, 'row_crop_tractor_150', ORG_OWNER_ID),
    state.clock.ticks,
  );
}

function withWorkedHours(hours: number) {
  const base = buildStartingState(catalog);
  const wellbeing = base.extendedSystems?.wellbeing;
  if (wellbeing === undefined) throw new TypeError('missing wellbeing seam');
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      wellbeing: { ...wellbeing, workedHoursToday: hours },
    },
  };
}

describe('FO-01 reserved owner identity', () => {
  test('hiring a normal hand keeps exactly one owner node and a valid hierarchy', () => {
    const base = buildStartingState(catalog);
    const hired = hireTool().tool.invoke(
      base,
      {
        workerId: 'W-1',
        role: 'operator',
        skill: 1,
        hourlyWageCents: 2000,
        shiftHours: 8,
      },
      { catalog, seed: SEED },
    );
    expect(hired.code).toBe('OK');
    const owners = orgChart(hired.state).filter(
      (node) => node.workerId === ORG_OWNER_ID,
    );
    expect(owners).toHaveLength(1);
    expect(() => assertOrgHierarchy(hired.state)).not.toThrow();
  });

  test('hiring W-owner is rejected with no state change', () => {
    const base = buildStartingState(catalog);
    const rejected = hireTool().tool.invoke(
      base,
      {
        workerId: ORG_OWNER_ID,
        role: 'operator',
        skill: 1,
        hourlyWageCents: 2000,
      },
      { catalog, seed: SEED },
    );
    expect(rejected.code).toBe('WORKER_ID_RESERVED');
    expect(rejected.state).toBe(base);
    expect(rejected.state.labour?.workers ?? []).toHaveLength(0);
  });

  test('a hand-crafted employed owner fails the hierarchy invariant and draws no wage', () => {
    const base = buildStartingState(catalog);
    const fakeOwner = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const },
      labour: {
        workers: [
          {
            id: ORG_OWNER_ID,
            role: 'operator',
            skill: 1,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 5_000,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    expect(() => assertOrgHierarchy(fakeOwner)).toThrow(/duplicate owner/);
    const next = createLaborSystem().run(fakeOwner, {
      completedClock: fakeOwner.clock,
      seed: 'fo01-no-owner-wage',
    });
    expect(next.labour?.wagesPayableCents).toBe(0);
    expect(next.labour?.workers[0]?.payAccruedCents).toBe(0);
  });
});

describe('FO-02 catalog-derived owner hours band', () => {
  test('owner hours readout publishes the catalog cap and multiplier', () => {
    const readout = ownerHoursForState(withWorkedHours(8));
    expect(readout.ownerHoursUsed).toBe(8);
    expect(readout.ownerHoursBudget).toBe(10);
    expect(readout.ownerHoursCap).toBe(12);
    expect(readout.ownerOvertimeMultiplier).toBe(1.5);
    expect(readout.ownerOvertimeHours).toBe(0);
  });

  test('a binding within the cap is projected correctly', () => {
    expect(ownerHoursAfterBinding(withWorkedHours(8))).toBe(10);
  });

  test('a binding past the cap is projected and rejected without minting cash', async () => {
    expect(ownerHoursAfterBinding(withWorkedHours(12))).toBe(14);
    const run = await createRun({ seed: 'fo02-hours-cap' });
    const session = createSession(run);
    const withCapState = withWorkedHours(12);
    session.run = {
      ...session.run,
      state: {
        ...withCapState,
        clock: session.run.state.clock,
        finance: session.run.state.finance,
      },
    };
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      field_id: session.run.state.fields[0]?.id ?? 'F-001',
    });
    expect(started.code).toBe('OK');
    const orderId = (started.data as { id: string }).id;
    const cashBefore = session.run.state.finance.cashCents;
    const activated = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: 'row_crop_tractor_150',
      attachmentId: 'field_cultivator_15ft',
      operatorId: ORG_OWNER_ID,
    });
    expect(activated.code).toBe('OWNER_HOURS_EXCEEDED');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('FO-03 owner work outcome and zero-cost authority', () => {
  test('active owner work is unpriced and qualifies', () => {
    const outcome = ownerWorkOutcome(8);
    expect(outcome.hoursWorked).toBe(8);
    expect(outcome.costCents).toBe(0);
    expect(ownerLaborCostCents(8)).toBe(0);
    expect(OWNER_LABOR_COST_CENTS_PER_HOUR).toBe(0);
    const base = buildStartingState(catalog);
    expect(operatorQualifiedForOperation(base, ORG_OWNER_ID, 'till')).toBe(
      true,
    );
  });
});

describe('FO-05 owner view in default observation', () => {
  test('a healthy opening observation carries owner capacity and hours', () => {
    const owner = buildObservation(buildStartingState(catalog)).owner;
    expect(owner).toBeDefined();
    expect(owner?.fatigue).toBe(0);
    expect(owner?.ownerHoursUsed).toBe(0);
    expect(owner?.ownerHoursBudget).toBe(10);
    expect(owner?.capacityMultiplier).toBe(1);
    expect(owner?.directReports).toBe(0);
  });
});
describe('runner call replay', () => {
  test('a retried callId does not invoke the tool twice', async () => {
    const session = createSession(await createRun({ seed: 'fo07-retry' }));
    await invokeTool(
      session,
      'hire_worker',
      {
        workerId: 'W-1',
        role: 'operator',
        skill: 1,
        hourlyWageCents: 2000,
      },
      'retry-call',
    );
    await invokeTool(
      session,
      'hire_worker',
      {
        workerId: 'W-1',
        role: 'operator',
        skill: 1,
        hourlyWageCents: 2000,
      },
      'retry-call',
    );
    expect(session.run.state.labour?.workers).toHaveLength(1);
  });
});

describe('FO-08 observation exposes the owner capacity multiplier', () => {
  test('a rested owner reads 1 and a fatigued owner reads below 1', () => {
    const rested = buildObservation(buildStartingState(catalog)).owner;
    expect(rested?.capacityMultiplier).toBe(1);
    const tired = buildObservation(
      withWellbeing(buildStartingState(catalog), { fatigue: 90 }),
    ).owner;
    expect(tired?.capacityMultiplier).toBeDefined();
    expect(tired?.capacityMultiplier ?? 1).toBeLessThan(1);
  });
});

describe('FO-09 Night owner hours are accrued and debited', () => {
  test('a Night work order raises owner fatigue the next morning', () => {
    const base = buildStartingState(catalog);
    const clock = {
      ...base.clock,
      phase: 'night' as const,
      ticks: base.clock.ticks + 1,
    };
    const order = {
      ...activeOwnerOrder(base, 'WO-NIGHT'),
      lastProgressTick: clock.ticks,
      lastProgressHours: 2,
    } as WorkOrderState;
    const night = createLaborSystem().run(
      { ...base, clock, workOrders: [order] },
      { completedClock: clock, seed: 'fo09-night' },
    );
    expect(
      night.extendedSystems?.wellbeing?.fatigue ?? 0,
    ).toBeGreaterThanOrEqual(8);
    expect(night.extendedSystems?.wellbeing?.workedHoursToday).toBe(0);
  });

  test('an idle Night applies no night-work debit', () => {
    const base = buildStartingState(catalog);
    const clock = {
      ...base.clock,
      phase: 'night' as const,
      ticks: base.clock.ticks + 1,
    };
    const night = createLaborSystem().run(
      { ...base, clock },
      { completedClock: clock, seed: 'fo09-idle' },
    );
    expect(night.extendedSystems?.wellbeing?.fatigue).toBe(0);
  });
});

describe('FO-10 shared daily-hours reader sees owner hours', () => {
  test('operatorHoursWorkedOnDay returns the wellbeing counter on the same day', () => {
    const state = withWorkedHours(8);
    const day = absoluteRunDay(state.clock.yearIndex, state.clock.day);
    expect(operatorHoursWorkedOnDay(state, ORG_OWNER_ID, day)).toBe(8);
    expect(operatorHoursWorkedOnDay(state, ORG_OWNER_ID, day - 1)).toBe(0);
  });
});

describe('FO-11 herd_work activation honours the owner gates', () => {
  test('an exhausted owner cannot start a muster', () => {
    const exhausted = withWellbeing(buildStartingState(catalog), {
      fatigue: 95,
    });
    const scheduled = toolNamed('manage_herd_work').invoke(
      exhausted,
      { action: 'schedule', herdId: 'H-001', kind: 'weigh' },
      { catalog, seed: SEED },
    );
    expect(scheduled.code).toBe('OK');
    const workOrderId = (scheduled.data as Record<string, unknown>)[
      'workOrderId'
    ];
    const activated = toolNamed('activate_work_order').invoke(
      scheduled.state,
      { id: workOrderId, operatorId: ORG_OWNER_ID },
      { catalog, seed: SEED },
    );
    expect(activated.code).toBe('OPERATOR_EXHAUSTED');
  });

  test('a full owner day refuses the muster with OWNER_HOURS_EXCEEDED', () => {
    const full = withWellbeing(buildStartingState(catalog), {
      workedHoursToday: 12,
    });
    const scheduled = toolNamed('manage_herd_work').invoke(
      full,
      { action: 'schedule', herdId: 'H-001', kind: 'weigh' },
      { catalog, seed: SEED },
    );
    const workOrderId = (scheduled.data as Record<string, unknown>)[
      'workOrderId'
    ];
    const activated = toolNamed('activate_work_order').invoke(
      scheduled.state,
      { id: workOrderId, operatorId: ORG_OWNER_ID },
      { catalog, seed: SEED },
    );
    expect(activated.code).toBe('OWNER_HOURS_EXCEEDED');
  });

  test('a rested owner still starts the muster', () => {
    const scheduled = toolNamed('manage_herd_work').invoke(
      buildStartingState(catalog),
      { action: 'schedule', herdId: 'H-001', kind: 'weigh' },
      { catalog, seed: SEED },
    );
    const workOrderId = (scheduled.data as Record<string, unknown>)[
      'workOrderId'
    ];
    const activated = toolNamed('activate_work_order').invoke(
      scheduled.state,
      { id: workOrderId, operatorId: ORG_OWNER_ID },
      { catalog, seed: SEED },
    );
    expect(activated.code).toBe('OK');
  });
});

describe('FO-12 dispatch pauses a critically strained owner', () => {
  test('a low wellbeing score blocks dispatch qualification before fatigue 90', () => {
    const strained = withWellbeing(buildStartingState(catalog), {
      fatigue: 80,
      stress: 100,
      sleepDebt: 100,
    });
    expect(operatorQualifiedForOperation(strained, ORG_OWNER_ID, 'till')).toBe(
      false,
    );
    expect(
      operatorQualifiedForOperation(
        buildStartingState(catalog),
        ORG_OWNER_ID,
        'till',
      ),
    ).toBe(true);
  });
});

describe('FO-13 owner harvest settlement reads owner fatigue', () => {
  test('a rested owner settles at exactly 1; a fatigued owner below 1', () => {
    const base = buildStartingState(catalog);
    expect(workerSkillFactor(base, ORG_OWNER_ID)).toBe(1);
    const tired = withWellbeing(base, { fatigue: 100 });
    expect(workerSkillFactor(tired, ORG_OWNER_ID)).toBeLessThan(1);
  });
});

describe('FO-14 settleWorkerPay never pays a W-owner row', () => {
  test('a hand-crafted owner worker settles zero wages', () => {
    const settlement = settleWorkerPay({
      id: ORG_OWNER_ID,
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 5_000,
      employed: true,
    });
    expect(settlement.amountCents).toBe(0);
    expect(settlement.withheldCents).toBe(0);
    expect(settlement.worker.payAccruedCents).toBe(0);
  });
});

describe('FO-15 a non-employed W-owner row is rejected', () => {
  test('assertOrgHierarchy throws for an unemployed owner WorkerState', () => {
    const base = buildStartingState(catalog);
    const forged = {
      ...base,
      labour: {
        workers: [
          {
            id: ORG_OWNER_ID,
            role: 'operator',
            skill: 1,
            hourlyWageCents: 0,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: false,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    expect(() => assertOrgHierarchy(forged)).toThrow(/duplicate owner/);
  });
});

describe('FO-16 solo owner can take a one-off chore', () => {
  test('assign_task admits W-owner and writes the owner daily hours', () => {
    const base = buildStartingState(catalog);
    expect(base.labour).toBeUndefined();
    const result = toolNamed('assign_task').invoke(
      base,
      {
        kind: 'ditch_mowing',
        workerId: ORG_OWNER_ID,
        hours: 2,
        instructionText: 'Mow the ditch by the lane',
        targetId: 'F-001',
      },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['workerId']).toBe(ORG_OWNER_ID);
    expect(data['payCents']).toBe(0);
    expect(
      result.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThan(0);
    expect(result.state.labour).toBeUndefined();
  });
});

describe('FO-17 Night labour helpers are importable', () => {
  test('rollInjury, rollWorkerIllness and runNightDomainPasses are exported', () => {
    expect(typeof rollInjury).toBe('function');
    expect(typeof rollWorkerIllness).toBe('function');
    expect(typeof runNightDomainPasses).toBe('function');
  });
});

describe('FO-18 configure_machine charges owner switch time and gates it', () => {
  test('a bound owner order accrues switch hours to the owner day', () => {
    const base = buildStartingState(catalog);
    const withOrder = {
      ...base,
      workOrders: [activeOwnerOrder(base, 'WO-FO18')],
    };
    const result = toolNamed('configure_machine').invoke(
      withOrder,
      { machineId: 'row_crop_tractor_150', attachmentId: 'chisel_plow_12ft' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThan(0);
    const data = result.data as Record<string, unknown>;
    expect(data['switchLabour']).toMatchObject({
      workerId: ORG_OWNER_ID,
      payCents: 0,
    });
  });

  test('an exhausted bound owner cannot switch implements', () => {
    const base = buildStartingState(catalog);
    const withOrder = {
      ...withWellbeing(base, { fatigue: 95 }),
      workOrders: [activeOwnerOrder(base, 'WO-FO18B')],
    };
    const result = toolNamed('configure_machine').invoke(
      withOrder,
      { machineId: 'row_crop_tractor_150', attachmentId: 'chisel_plow_12ft' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OPERATOR_EXHAUSTED');
  });
});

describe('FO-19 delegateWorkOrder refuses a hand on approved leave', () => {
  test('approved leave is refused without the qualification callback', () => {
    const base = buildStartingState(catalog);
    const hired = hireTool().tool.invoke(
      base,
      {
        workerId: 'W-1',
        role: 'operator',
        skill: 1,
        hourlyWageCents: 2000,
        shiftHours: 8,
      },
      { catalog, seed: SEED },
    );
    expect(hired.code).toBe('OK');
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const order = createWorkOrder({
      id: 'WO-FO19',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 0,
      createdTick: base.clock.ticks,
    });
    const worker = hired.state.labour?.workers[0];
    if (worker === undefined) throw new TypeError('missing hired worker');
    const leaveState = {
      ...hired.state,
      workOrders: [order],
      labour: {
        ...hired.state.labour,
        workers: [{ ...worker, timeOffDays: 2 }],
        wagesPayableCents: 0,
      },
    };
    const refused = delegateWorkOrder(leaveState, 'WO-FO19', worker.id);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('OPERATOR_EXHAUSTED');
  });
});
