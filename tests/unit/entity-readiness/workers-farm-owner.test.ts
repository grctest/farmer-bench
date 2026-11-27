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
import {
  appendOwnerExposure,
  ownerExposureHazard,
} from '../../../src/farmbench/engine/owner-exposure.ts';
import {
  advanceOwnerIllnessNight,
  createOwnerLifecycle,
  isRunOverByOwnerDeath,
  recordOwnerDeath,
  recordOwnerIllness,
} from '../../../src/farmbench/engine/owner-lifecycle.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import { isOwnerUnavailable } from '../../../src/farmbench/engine/wellbeing-system.ts';
import {
  createSession,
  invokeTool,
  ownerExposureForTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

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

  test('retired and deceased owners yield zero hours and cannot bind work', () => {
    for (const status of ['retired', 'deceased'] as const) {
      const lifecycle = {
        ...createOwnerLifecycle(),
        status,
        landlordMode: status === 'retired',
      };
      const outcome = ownerWorkOutcome(8, lifecycle);
      expect(outcome.hoursWorked).toBe(0);
      expect(outcome.costCents).toBe(0);
      expect(outcome.retired).toBe(status === 'retired');
      expect(outcome.deceased).toBe(status === 'deceased');
      const base = buildStartingState(catalog);
      const state = {
        ...base,
        extendedSystems: { ...base.extendedSystems, ownerLifecycle: lifecycle },
      };
      expect(operatorQualifiedForOperation(state, ORG_OWNER_ID, 'till')).toBe(
        false,
      );
      expect(
        state.ledger.postings.filter((posting) =>
          posting.memo.toLowerCase().includes('owner labour'),
        ),
      ).toHaveLength(0);
    }
  });
});

describe('FO-04 reachable owner lifecycle seam', () => {
  test('the canonical opening seeds an active lifecycle', () => {
    const base = buildStartingState(catalog);
    expect(base.extendedSystems?.ownerLifecycle?.status).toBe('active');
  });

  test('illness blocks the owner and decrements at Night to recovery', () => {
    const ill = recordOwnerIllness({
      severityPct: 50,
      days: 14,
      current: createOwnerLifecycle(),
    });
    expect(ill.status).toBe('ill');
    expect(isOwnerUnavailable(undefined, ill)).toBe(true);
    const base = buildStartingState(catalog);
    const night = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const },
      extendedSystems: { ...base.extendedSystems, ownerLifecycle: ill },
    };
    const next = advanceOwnerIllnessNight(night, night.clock, 'fo04-illness');
    expect(next.extendedSystems?.ownerLifecycle?.illnessDaysRemaining).toBe(13);
    const recovered = advanceOwnerIllnessNight(
      {
        ...night,
        extendedSystems: {
          ...night.extendedSystems,
          ownerLifecycle: { ...ill, illnessDaysRemaining: 1 },
        },
      },
      night.clock,
      'fo04-recovery',
    );
    expect(recovered.extendedSystems?.ownerLifecycle?.status).toBe('active');
    expect(
      isOwnerUnavailable(undefined, recovered.extendedSystems?.ownerLifecycle),
    ).toBe(false);
  });

  test('death ends the run and an absent seam stays inert', () => {
    const deceased = recordOwnerDeath({
      day: 10,
      yearIndex: 0,
      current: createOwnerLifecycle(),
    });
    expect(deceased.status).toBe('deceased');
    expect(isRunOverByOwnerDeath(deceased)).toBe(true);
    expect(isRunOverByOwnerDeath(createOwnerLifecycle())).toBe(false);
    const base = buildStartingState(catalog);
    const extendedSystems = base.extendedSystems ?? {};
    const { ownerLifecycle: _seam, ...withoutLifecycle } = extendedSystems;
    void _seam;
    const noSeam = { ...base, extendedSystems: withoutLifecycle };
    expect(advanceOwnerIllnessNight(noSeam, noSeam.clock, 'fo04-none')).toBe(
      noSeam,
    );
  });

  test('an explicit lifecycle action retires inside year one and records death through the tool', async () => {
    const tool = findTool('settle_owner_lifecycle');
    expect(tool).toBeDefined();
    const run = await createRun({ seed: 'fo04-lifecycle-tool' });
    const session = createSession(run);
    const unconfirmed = await invokeTool(session, 'settle_owner_lifecycle', {
      successor: 'W-manager',
    });
    expect(unconfirmed.code).toBe('VALIDATION_ERROR');
    const retired = await invokeTool(session, 'settle_owner_lifecycle', {
      action: 'retire',
      successor: 'W-manager',
      confirm: true,
    });
    expect(retired.code).toBe('OK');
    expect(session.run.state.extendedSystems?.ownerLifecycle?.status).toBe(
      'retired',
    );
    expect(retired.data).toMatchObject({ runOver: false });
    expect(
      operatorQualifiedForOperation(session.run.state, ORG_OWNER_ID, 'till'),
    ).toBe(false);
    const deceased = await invokeTool(session, 'settle_owner_lifecycle', {
      action: 'report_death',
      successor: 'W-manager',
      confirm: true,
    });
    expect(deceased.code).toBe('OK');
    expect(session.run.state.extendedSystems?.ownerLifecycle?.status).toBe(
      'deceased',
    );
    expect(deceased.data).toMatchObject({ runOver: true });
    expect(
      isRunOverByOwnerDeath(session.run.state.extendedSystems?.ownerLifecycle),
    ).toBe(true);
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

  test('a rolled injury exposes blocked capabilities and alternatives', () => {
    const base = buildStartingState(catalog);
    const wellbeing = base.extendedSystems?.wellbeing;
    if (wellbeing === undefined) throw new TypeError('missing wellbeing seam');
    const injured = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: { ...wellbeing, fatigue: 30 },
        ownerInjury: {
          unavailable: true,
          sinceDay: 1,
          sinceYearIndex: 0,
          waitingDays: 0,
          disabilityEnrolled: false,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15_000,
          severity: 2 as const,
          kind: 'strain' as const,
          cause: 'spray_field',
          recoveryDaysRemaining: 4,
          blockedCapabilities: ['chemical_handling' as const],
        },
      },
    };
    const owner = buildObservation(injured).owner;
    expect(owner?.condition).toBe('unavailable');
    expect(owner?.blockedCapabilities).toContain('chemical_handling');
    expect(owner?.recoveryDaysRemaining).toBe(4);
    expect(owner?.alternatives.length).toBeGreaterThan(0);
  });
});

describe('FO-06 named owner injury roll', () => {
  test('worked hours plus unguarded exposure can roll an owner injury', () => {
    const base = buildStartingState(catalog);
    let exposed = appendOwnerExposure(
      base,
      {
        id: 'EX-FO06-A',
        kind: 'chemical',
        guarded: false,
        sourceId: 'spray_field',
      },
      base.clock,
    );
    exposed = appendOwnerExposure(
      exposed,
      {
        id: 'EX-FO06-B',
        kind: 'chemical',
        guarded: false,
        sourceId: 'spray_field',
      },
      base.clock,
    );
    const wellbeing = exposed.extendedSystems?.wellbeing;
    if (wellbeing === undefined) throw new TypeError('missing wellbeing seam');
    const worked = {
      ...exposed,
      clock: { ...exposed.clock, phase: 'night' as const, day: 10 },
      extendedSystems: {
        ...exposed.extendedSystems,
        wellbeing: { ...wellbeing, workedHoursToday: 6, fatigue: 20 },
      },
    };
    let rolled = false;
    for (let index = 0; index < 200 && !rolled; index += 1) {
      const next = createLaborSystem().run(worked, {
        completedClock: worked.clock,
        seed: `fo06-roll-${index}`,
      });
      const injury = next.extendedSystems?.ownerInjury;
      if (injury?.unavailable === true) {
        expect(injury.cause).toBe('spray_field');
        expect(injury.severity).toBeGreaterThanOrEqual(1);
        expect(injury.recoveryDaysRemaining).toBeGreaterThan(0);
        rolled = true;
      }
    }
    expect(rolled).toBe(true);
  });

  test('a rested owner with no exposure produces no injury event', () => {
    const base = buildStartingState(catalog);
    const night = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const },
    };
    const next = createLaborSystem().run(night, {
      completedClock: night.clock,
      seed: 'fo06-rest',
    });
    expect(next.extendedSystems?.ownerInjury).toBeUndefined();
    expect(next.notices.some((notice) => notice.code === 'OWNER_INJURY')).toBe(
      false,
    );
  });
});

describe('FO-07 per-call owner exposure ids', () => {
  test('two unguarded calls in one day produce two exposure events', () => {
    const base = buildStartingState(catalog);
    const first = ownerExposureForTool(base, 'spray_field', {
      operator: ORG_OWNER_ID,
    });
    if (first === undefined) throw new TypeError('missing first exposure');
    const withFirst = appendOwnerExposure(base, first, base.clock);
    const second = ownerExposureForTool(withFirst, 'spray_field', {
      operator: ORG_OWNER_ID,
    });
    if (second === undefined) throw new TypeError('missing second exposure');
    expect(second.id).not.toBe(first.id);
    const withBoth = appendOwnerExposure(withFirst, second, base.clock);
    expect(withBoth.extendedSystems?.ownerExposure?.events).toHaveLength(2);
    expect(
      ownerExposureHazard(withBoth.extendedSystems?.ownerExposure?.events ?? [])
        .severityBoost,
    ).toBe(2);
  });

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
