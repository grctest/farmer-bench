/** Farm-owner entity readiness: acceptance tests for findings FO-01 through FO-07. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  assertOrgHierarchy,
  ORG_OWNER_ID,
  orgChart,
} from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  OWNER_LABOR_COST_CENTS_PER_HOUR,
  ownerLaborCostCents,
  ownerWorkOutcome,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-farm-owner]]
const catalog = await loadCatalogBundle();

function hireTool() {
  const entry = laborToolEntries.find(
    (item) => item.tool.name === 'hire_worker',
  );
  if (entry === undefined) throw new TypeError('missing hire_worker tool');
  return entry;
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
    const hired = hireTool().tool.invoke(base, {
      workerId: 'W-1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
    });
    expect(hired.code).toBe('OK');
    const owners = orgChart(hired.state).filter(
      (node) => node.workerId === ORG_OWNER_ID,
    );
    expect(owners).toHaveLength(1);
    expect(() => assertOrgHierarchy(hired.state)).not.toThrow();
  });

  test('hiring W-owner is rejected with no state change', () => {
    const base = buildStartingState(catalog);
    const rejected = hireTool().tool.invoke(base, {
      workerId: ORG_OWNER_ID,
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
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
