/** Entity-readiness regressions for the manure pit (PIT-01..PIT-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  MMP_INITIAL_PENALTY_PREFIX,
  sweepMmpDeadlines,
} from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  calendarMonthForCropYearDay,
  manureManagementAnnualFeeDueYears,
  manureManagementStatus,
} from '../../../src/farmbench/engine/manure-management.ts';
import {
  advanceManureStorageNight,
  applyFinishedCompost,
  buildCompostPile,
  dailyManureKg,
  manureStorageFor,
  registerManureFacility,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ManureManagementPlanState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWasteNightTick,
  defaultWasteDutyForState,
  wasteDutyCostCents,
} from '../../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

const catalog = await loadCatalogBundle();

/** Pit capacity that crosses the 500 AU threshold under the 180-day design
 * conversion (capacityKg × 1/(25 kg/day × 180 days)). */
const MMP_PIT_CAPACITY_KG = 2_300_000;

async function sessionWithState(state: FarmState, seed: string) {
  const session = createSession(await createRun({ seed }));
  session.run = { ...session.run, state };
  return session;
}

function stagePit(
  base: FarmState,
  facilityId: string,
  capacityKg: number,
  fillKg: number,
): FarmState {
  const herd = base.livestock[0];
  if (herd === undefined) throw new TypeError('missing starting herd');
  const withManure: FarmState = {
    ...base,
    livestock: base.livestock.map((candidate) =>
      candidate.id === herd.id ? { ...candidate, manureKg: fillKg } : candidate,
    ),
  };
  const registered = registerManureFacility(
    withManure,
    facilityId,
    'pit',
    capacityKg,
  );
  if (!registered.ok) throw new TypeError(registered.code);
  return advanceManureStorageNight(
    registered.state,
    registered.state.clock,
    'pit-regression',
  );
}

function priorYearPlan(anniversaryDay: number): ManureManagementPlanState {
  const filedAt = {
    yearIndex: -1,
    day: anniversaryDay,
    phase: 'morning' as const,
    ticks: 0,
  };
  return {
    initialFiledAt: filedAt,
    initialFeePaid: true,
    anniversaryMonth: calendarMonthForCropYearDay(anniversaryDay),
    anniversaryDayOfCropYear: anniversaryDay,
    filings: [
      {
        id: 'MMP-INITIAL-PRIOR',
        kind: 'initial',
        filedAt,
        coveredCropYearIndices: [-1],
        animalUnitCapacity: 600,
        facilityInstanceIds: [],
        manureApplicationRecordIds: [],
        feeCents: 25_000,
        recordsRetainedThroughYearIndex: 4,
        submissionStatus: 'simulation_recorded_unverified',
      },
    ],
  };
}

describe('PIT-01: an unfiled required initial MMP is fined once after the deadline', () => {
  test('a required pit with no filing posts one dated penalty', () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-PIT-MMP',
      'pit',
      MMP_PIT_CAPACITY_KG,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const status = manureManagementStatus(registered.state, catalog.animals);
    expect(status.mmpRequired).toBe(true);

    const late: FarmState = {
      ...registered.state,
      clock: clockAtTick(91 * 4),
    };
    const once = sweepMmpDeadlines(late, late.clock, catalog.animals);
    expect(
      once.notices.some(
        (notice) => notice.code === 'MMP_INITIAL_FILING_OVERDUE',
      ),
    ).toBe(true);
    expect(once.programsState?.applications ?? []).toContain(
      `${MMP_INITIAL_PENALTY_PREFIX}0`,
    );
    expect(once.finance.cashCents).toBeLessThan(late.finance.cashCents);
    const twice = sweepMmpDeadlines(once, once.clock, catalog.animals);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
  });

  test('an on-time filed plan is never penalised', () => {
    const filedAt = {
      yearIndex: 0,
      day: 1,
      phase: 'morning' as const,
      ticks: 0,
    };
    const plan: ManureManagementPlanState = {
      initialFiledAt: filedAt,
      initialFeePaid: true,
      anniversaryMonth: calendarMonthForCropYearDay(1),
      anniversaryDayOfCropYear: 1,
      filings: [
        {
          id: 'MMP-INITIAL-0',
          kind: 'initial',
          filedAt,
          coveredCropYearIndices: [0],
          animalUnitCapacity: 600,
          facilityInstanceIds: [],
          manureApplicationRecordIds: [],
          feeCents: 25_000,
          recordsRetainedThroughYearIndex: 5,
          submissionStatus: 'simulation_recorded_unverified',
        },
      ],
    };
    const state = buildStartingState(catalog, { manureManagementPlan: plan });
    const late: FarmState = { ...state, clock: clockAtTick(91 * 4) };
    const sweep = sweepMmpDeadlines(late, late.clock, catalog.animals);
    expect(
      sweep.notices.some(
        (notice) => notice.code === 'MMP_INITIAL_FILING_OVERDUE',
      ),
    ).toBe(false);
    expect(sweep.programsState?.applications ?? []).not.toContain(
      `${MMP_INITIAL_PENALTY_PREFIX}0`,
    );
  });
});

describe('PIT-02: a prior-year MMP plan puts the annual fee inside the horizon', () => {
  test('the annual fee is due in year 0 and a missed update is penalised once', () => {
    const state = buildStartingState(catalog, {
      manureManagementPlan: priorYearPlan(30),
    });
    const atDue: FarmState = { ...state, clock: clockAtTick(65 * 4) };
    expect(() => assertStateInvariants(atDue)).not.toThrow();
    expect(manureManagementAnnualFeeDueYears(atDue, true)).toContain(0);
    const penalized = sweepMmpDeadlines(atDue, atDue.clock, catalog.animals);
    expect(
      penalized.notices.some(
        (notice) => notice.code === 'MMP_ANNUAL_UPDATE_LATE',
      ),
    ).toBe(true);
    expect(
      (penalized.programsState?.applications ?? []).some((marker) =>
        marker.startsWith('mmp_penalized:0'),
      ),
    ).toBe(true);
    const twice = sweepMmpDeadlines(
      penalized,
      penalized.clock,
      catalog.animals,
    );
    expect(twice.finance.cashCents).toBe(penalized.finance.cashCents);
  });
});

describe('PIT-03: get_mmp_status lists registered storage facilities', () => {
  test('a registered pit appears as a facility row with its capacity and AU', () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-PIT-AU',
      'pit',
      MMP_PIT_CAPACITY_KG,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const status = manureManagementStatus(registered.state, catalog.animals);
    const row = status.facilities.find(
      (facility) => facility.instanceId === 'manure-storage:MF-PIT-AU',
    );
    expect(row).toBeDefined();
    expect(row?.storageKind).toBe('pit');
    expect(row?.capacityKg).toBe(MMP_PIT_CAPACITY_KG);
    expect(row?.contributingAu).toBeGreaterThan(500);
  });

  test('with no storage seam, facilities holds only catalog rows', () => {
    const base = buildStartingState(catalog);
    const status = manureManagementStatus(base, catalog.animals);
    expect(
      status.facilities.every(
        (facility) => !facility.instanceId.startsWith('manure-storage:'),
      ),
    ).toBe(true);
  });
});

describe('PIT-04: apply_manure requires a spreader and debits a spread cost', () => {
  test('without a spreader the call is rejected with an enabling tool', async () => {
    const run = await createRun({ seed: 'pit-04-negative' });
    const session = createSession(run);
    const base = session.run.state;
    const herd = base.livestock[0];
    const field = base.fields[0];
    if (herd === undefined || field === undefined) {
      throw new TypeError('missing');
    }
    session.run = {
      ...session.run,
      state: {
        ...base,
        livestock: base.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 5_000 }
            : candidate,
        ),
      },
    };
    const beforeCash = session.run.state.finance.cashCents;
    const rejected = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 100,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(rejected.code).toBe('INSUFFICIENT_CAPACITY');
    expect((rejected.data as { enablingTool?: string }).enablingTool).toBe(
      'buy_machine',
    );
    expect(session.run.state.finance.cashCents).toBe(beforeCash);
  });

  test('with a spreader the application succeeds and debits the spread cost', async () => {
    const run = await createRun({ seed: 'pit-04-positive' });
    const session = createSession(run);
    const base = withManureSpreader(session.run.state);
    const herd = base.livestock[0];
    const field = base.fields[0];
    if (herd === undefined || field === undefined) {
      throw new TypeError('missing');
    }
    session.run = {
      ...session.run,
      state: {
        ...base,
        livestock: base.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 5_000 }
            : candidate,
        ),
      },
    };
    const beforeCash = session.run.state.finance.cashCents;
    const applied = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 100,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(applied.code).toBe('OK');
    const data = applied.data as { spreadCostCents?: number };
    expect(data.spreadCostCents).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(
      beforeCash - (data.spreadCostCents ?? 0),
    );
  });
});

describe('PIT-05: a second same-day compost application on one field is refused', () => {
  test('two cured windrows applied to the same field on the same day: second refused', () => {
    const base = buildStartingState(catalog);
    let staged = stagePit(base, 'MF-PIT-COMPOST', 20_000, 10_000);
    const field = staged.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const firstPile = buildCompostPile(
      staged,
      'MF-PIT-COMPOST',
      1_000,
      staged.clock,
    );
    if (!firstPile.ok) throw new TypeError(firstPile.code);
    staged = firstPile.state;
    const secondPile = buildCompostPile(
      staged,
      'MF-PIT-COMPOST',
      1_000,
      staged.clock,
    );
    if (!secondPile.ok) throw new TypeError(secondPile.code);
    staged = secondPile.state;
    staged = {
      ...staged,
      extendedSystems: {
        ...staged.extendedSystems,
        manureStorage: {
          ...staged.extendedSystems?.manureStorage,
          windrows: (staged.extendedSystems?.manureStorage?.windrows ?? []).map(
            (windrow) => ({ ...windrow, cured: true, turnCount: 3 }),
          ),
        },
      } as typeof staged.extendedSystems,
    };
    const windrows = manureStorageFor(staged)?.windrows ?? [];
    expect(windrows).toHaveLength(2);
    const first = windrows[0];
    const second = windrows[1];
    if (first === undefined || second === undefined) {
      throw new TypeError('missing windrow');
    }
    const applied = applyFinishedCompost(
      staged,
      first.id,
      field.id,
      staged.clock,
      'pit-05-first',
    );
    if (!applied.ok) throw new TypeError(applied.code);
    const repeat = applyFinishedCompost(
      applied.state,
      second.id,
      field.id,
      staged.clock,
      'pit-05-second',
    );
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('PRECONDITION_FAILED');
    expect(repeat.state).toBe(applied.state);
    // The refused windrow stays available for a later day.
    expect(
      (manureStorageFor(repeat.state)?.windrows ?? []).some(
        (windrow) => windrow.id === second.id,
      ),
    ).toBe(true);
  });
});

describe('PIT-06: get_waste_status publishes duties and collect_waste derives the duty', () => {
  test('a full pit lists the manure_storage duty and default duty', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-PIT-WASTE',
      'pit',
      1_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const full: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        manureStorage: {
          ...registered.state.extendedSystems?.manureStorage,
          facilities: (
            registered.state.extendedSystems?.manureStorage?.facilities ?? []
          ).map((facility) =>
            facility.id === 'MF-PIT-WASTE'
              ? { ...facility, levelKg: 950 }
              : facility,
          ),
          massLedger: {
            ...(registered.state.extendedSystems?.manureStorage?.massLedger ?? {
              filledKg: 0,
              appliedKg: 0,
              hauledKg: 0,
              windrowFeedKg: 0,
              clampLossKg: 0,
            }),
            filledKg: 950,
          },
        },
      } as typeof registered.state.extendedSystems,
    };
    expect(defaultWasteDutyForState(full)).toBe('manure_storage');
    const session = await sessionWithState(full, 'pit-06-status');
    const status = await invokeTool(session, 'get_waste_status', {});
    expect(status.code).toBe('OK');
    const data = status.data as {
      defaultDuty?: string;
      dutyRegulations?: Array<{ kind: string; costCents: number }>;
    };
    expect(data.defaultDuty).toBe('manure_storage');
    const row = data.dutyRegulations?.find(
      (entry) => entry.kind === 'manure_storage',
    );
    expect(row?.costCents).toBe(wasteDutyCostCents('manure_storage'));

    const collected = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collected.code).toBe('OK');
    expect((collected.data as { duty?: string }).duty).toBe('manure_storage');
  });

  test('a clean state defaults to container_return and rejects unknown duties', async () => {
    const base = buildStartingState(catalog);
    expect(defaultWasteDutyForState(base)).toBe('container_return');
    const session = await sessionWithState(base, 'pit-06-clean');
    const status = await invokeTool(session, 'get_waste_status', {});
    expect((status.data as { defaultDuty?: string }).defaultDuty).toBe(
      'container_return',
    );
    const rejected = await invokeTool(session, 'collect_waste', {
      collected: true,
      duty: 'not_a_duty',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('PIT-07: the feedlot manure estimator uses the feedlot baseline', () => {
  test('100 feedlot head generates 2,000 kg/day, not the beef-cow 2,500', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const withSpecies = (speciesId: string): FarmState => ({
      ...base,
      livestock: [{ ...herd, speciesId, head: 100 }],
    });
    expect(dailyManureKg(withSpecies('feedlot'))).toBe(2_000);
    expect(dailyManureKg(withSpecies('swine'))).toBe(150);
    expect(dailyManureKg(withSpecies('beef_cow_calf'))).toBe(2_500);
  });
});

describe('PIT-08: manage_manure accepts snake_case aliases from dispatch', () => {
  test('facility_id and capacity_kg register a pit', async () => {
    const run = await createRun({ seed: 'pit-08-alias' });
    const session = createSession(run);
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facility_id: 'MF-PIT-SNAKE',
      kind: 'pit',
      capacity_kg: 5_000,
    });
    expect(registered.code).toBe('OK');
    expect(
      (manureStorageFor(session.run.state)?.facilities ?? []).some(
        (facility) => facility.id === 'MF-PIT-SNAKE',
      ),
    ).toBe(true);
  });

  test('an undeclared key is still rejected', async () => {
    const run = await createRun({ seed: 'pit-08-unknown' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'manage_manure', {
      action: 'status',
      not_a_manure_arg: true,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('PIT-09: manage_manure repair restores facility condition', () => {
  test('repair restores condition to 100 and debits a bounded cost', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-PIT-REPAIR',
      'pit',
      10_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const worn: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        manureStorage: {
          ...registered.state.extendedSystems?.manureStorage,
          facilities: (
            registered.state.extendedSystems?.manureStorage?.facilities ?? []
          ).map((facility) =>
            facility.id === 'MF-PIT-REPAIR'
              ? { ...facility, conditionPct: 50 }
              : facility,
          ),
        },
      } as typeof registered.state.extendedSystems,
    };
    const session = await sessionWithState(worn, 'pit-09-repair');
    const beforeCash = session.run.state.finance.cashCents;
    const repaired = await invokeTool(session, 'manage_manure', {
      action: 'repair',
      facilityId: 'MF-PIT-REPAIR',
    });
    expect(repaired.code).toBe('OK');
    const costCents = (repaired.data as { costCents?: number }).costCents ?? 0;
    expect(costCents).toBeGreaterThan(0);
    const repairedFacility = manureStorageFor(
      session.run.state,
    )?.facilities.find((candidate) => candidate.id === 'MF-PIT-REPAIR');
    expect(repairedFacility?.conditionPct).toBe(100);
    expect(session.run.state.finance.cashCents).toBe(beforeCash - costCents);

    const again = await invokeTool(session, 'manage_manure', {
      action: 'repair',
      facilityId: 'MF-PIT-REPAIR',
    });
    expect(again.code).toBe('ALREADY_CONTAINED');
  });
});

describe('PIT-10: apply_manure declares its required argument groups', () => {
  test('an empty call fails at the boundary with VALIDATION_ERROR', async () => {
    const run = await createRun({ seed: 'pit-10-empty' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'apply_manure', {});
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('PIT-11: a missed waste collection posts one bounded fine per due event', () => {
  test('a missed pickup charges once; a repeat night does not re-charge', () => {
    const base = buildStartingState(catalog);
    const withPickup: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        waste: {
          ...base.extendedSystems?.waste,
          lastCollectionYearIndex: 0,
          lastCollectionDay: 1,
          spills: [],
        },
      },
      clock: { ...base.clock, yearIndex: 0, day: 10, phase: 'night' },
    };
    const once = advanceWasteNightTick(withPickup, withPickup.clock);
    expect(
      once.notices.filter((notice) => notice.code === 'COLLECTION_MISSED'),
    ).toHaveLength(1);
    expect(once.finance.cashCents).toBeLessThan(withPickup.finance.cashCents);
    const twice = advanceWasteNightTick(once, once.clock);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
    expect(
      twice.notices.filter((notice) => notice.code === 'COLLECTION_MISSED'),
    ).toHaveLength(1);
  });
});
