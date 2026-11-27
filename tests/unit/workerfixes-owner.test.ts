/** Deduped owner/worker-core acceptance regressions (FO-01..07, F-05). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  assertOrgHierarchy,
  ORG_OWNER_ID,
  orgChart,
} from '../../src/farmbench/engine/delegation.ts';
import {
  OWNER_LABOR_COST_CENTS_PER_HOUR,
  OWNER_OPERATOR_BANDS,
  ownerLaborCostCents,
  ownerWorkOutcome,
} from '../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../src/farmbench/engine/labor-system.ts';
import {
  appendOwnerExposure,
  ownerExposureHazard,
} from '../../src/farmbench/engine/owner-exposure.ts';
import {
  advanceOwnerIllnessNight,
  createOwnerLifecycle,
  isRunOverByOwnerDeath,
  recordOwnerDeath,
  recordOwnerIllness,
} from '../../src/farmbench/engine/owner-lifecycle.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from '../../src/farmbench/engine/scheduler/capacity.ts';
import { operatorQualifiedForOperation } from '../../src/farmbench/engine/scheduler/index.ts';
import { ownerExposureForTool } from '../../src/farmbench/runner/dispatcher.ts';
import { laborToolEntries } from '../../src/farmbench/tools/registry/labor.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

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

// @lat: [[tests/unit#Worker entity-readiness fix regressions]]
describe('deduped owner identity (FO-01 / F-05)', () => {
  test('a normal hire keeps exactly one owner node and a valid hierarchy', () => {
    const hired = hireTool().tool.invoke(buildStartingState(catalog), {
      workerId: 'W-1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hired.code).toBe('OK');
    expect(
      orgChart(hired.state).filter((node) => node.workerId === ORG_OWNER_ID),
    ).toHaveLength(1);
    expect(() => assertOrgHierarchy(hired.state)).not.toThrow();
  });

  test('caller-supplied W-owner is reserved with no state change', () => {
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

  test('an employed fake owner fails the hierarchy invariant and draws no wage', () => {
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
            payAccruedCents: 5000,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    expect(() => assertOrgHierarchy(fakeOwner)).toThrow(/duplicate owner/);
    const next = createLaborSystem().run(fakeOwner, {
      completedClock: fakeOwner.clock,
      seed: 'workerfixes-owner-wage',
    });
    expect(next.labour?.wagesPayableCents).toBe(0);
    expect(next.labour?.workers[0]?.payAccruedCents).toBe(0);
  });
});

describe('deduped owner hours band and work outcome (FO-02 / FO-03)', () => {
  test('the catalog drives the cap, multiplier and overtime readout', () => {
    expect(OWNER_OPERATOR_BANDS.maxHoursPerDay).toBe(
      catalog.labour.owner_operator.max_hours_per_day,
    );
    expect(OWNER_OPERATOR_BANDS.overtimeMultiplier).toBe(
      catalog.labour.owner_operator.overtime_multiplier,
    );
    const readout = ownerHoursForState(withWorkedHours(8));
    expect(readout.ownerHoursCap).toBe(OWNER_OPERATOR_BANDS.maxHoursPerDay);
    expect(readout.ownerOvertimeMultiplier).toBe(
      OWNER_OPERATOR_BANDS.overtimeMultiplier,
    );
    expect(readout.ownerOvertimeHours).toBe(0);
    expect(ownerHoursAfterBinding(withWorkedHours(8))).toBe(10);
  });

  test('an over-cap projection is reported beyond the published cap', () => {
    const readout = ownerHoursForState(withWorkedHours(12));
    expect(readout.ownerHoursUsed).toBe(12);
    expect(readout.ownerOvertimeHours).toBe(0);
    expect(ownerHoursAfterBinding(withWorkedHours(12))).toBe(14);
  });

  test('owner work is unpriced and terminal lifecycle states zero owner hours', () => {
    expect(OWNER_LABOR_COST_CENTS_PER_HOUR).toBe(0);
    expect(ownerLaborCostCents(8)).toBe(0);
    const active = ownerWorkOutcome(8);
    expect(active.hoursWorked).toBe(8);
    expect(active.costCents).toBe(0);
    for (const status of ['retired', 'deceased'] as const) {
      const outcome = ownerWorkOutcome(8, {
        ...createOwnerLifecycle(),
        status,
      });
      expect(outcome.hoursWorked).toBe(0);
      expect(outcome.costCents).toBe(0);
      expect(outcome.retired).toBe(status === 'retired');
      expect(outcome.deceased).toBe(status === 'deceased');
      const base = buildStartingState(catalog);
      const state = {
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          ownerLifecycle: { ...createOwnerLifecycle(), status },
        },
      };
      expect(operatorQualifiedForOperation(state, ORG_OWNER_ID, 'till')).toBe(
        false,
      );
    }
  });
});

describe('deduped reachable owner lifecycle (FO-04)', () => {
  test('the canonical opening seeds an active lifecycle', () => {
    expect(
      buildStartingState(catalog).extendedSystems?.ownerLifecycle?.status,
    ).toBe('active');
  });

  test('illness blocks the owner and Night decrements toward recovery', () => {
    const ill = recordOwnerIllness({
      severityPct: 50,
      days: 14,
      current: createOwnerLifecycle(),
    });
    expect(ill.status).toBe('ill');
    const base = buildStartingState(catalog);
    const night = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const },
      extendedSystems: { ...base.extendedSystems, ownerLifecycle: ill },
    };
    const next = advanceOwnerIllnessNight(
      night,
      night.clock,
      'workerfixes-ill',
    );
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
      'workerfixes-recovered',
    );
    expect(recovered.extendedSystems?.ownerLifecycle?.status).toBe('active');
  });

  test('death ends the run through a registered lifecycle action', () => {
    const deceased = recordOwnerDeath({
      day: 10,
      yearIndex: 0,
      current: createOwnerLifecycle(),
    });
    expect(deceased.status).toBe('deceased');
    expect(isRunOverByOwnerDeath(deceased)).toBe(true);
    expect(isRunOverByOwnerDeath(createOwnerLifecycle())).toBe(false);
    expect(findTool('settle_owner_lifecycle')).toBeDefined();
  });
});

describe('deduped owner exposure identity (FO-06 / FO-07)', () => {
  test('two unguarded calls in one day create two distinct exposures', () => {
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
});
