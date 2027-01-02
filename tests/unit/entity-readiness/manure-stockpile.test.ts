/** Entity-readiness regressions for the manure stockpile (STK-01..STK-18). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  CONSTRUCTION_REVIEW_AU_THRESHOLD,
  MMP_INITIAL_PENALTY_PREFIX,
  sweepMmpDeadlines,
} from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  calendarMonthForCropYearDay,
  manureManagementAnnualFeeDueYears,
  manureManagementStatus,
  mmpConstructionPermitRequired,
} from '../../../src/farmbench/engine/manure-management.ts';
import {
  advanceManureStorageNight,
  COMPOST_APPLICATION_CENTS_PER_KG,
  dailyManureKg,
  MANURE_STORAGE_KINDS,
  manureFacilityRegistrationCostCents,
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
} from '../../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { manureToolEntries } from '../../../src/farmbench/tools/registry/manure.ts';
import { manureStorageToolEntries } from '../../../src/farmbench/tools/registry/manure-storage.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

const catalog = await loadCatalogBundle();

/** Stockpile capacity that crosses the 500 AU threshold under the 180-day
 * design conversion (capacityKg × 1/(25 kg/day × 180 days)). */
const STOCKPILE_MMP_CAPACITY_KG = 2_300_000;

async function sessionWithState(state: FarmState, seed: string) {
  const session = createSession(await createRun({ seed }));
  session.run = { ...session.run, state };
  return session;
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

describe('STK-02: an unfiled required stockpile MMP is fined once after the deadline', () => {
  test('a 25,000 kg stockpile crosses 500 AU and posts one dated penalty', () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-MMP',
      'stockpile',
      STOCKPILE_MMP_CAPACITY_KG,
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
    const twice = sweepMmpDeadlines(once, once.clock, catalog.animals);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
  });
});

describe('STK-04: a prior-year MMP plan puts the stockpile annual fee in year 0', () => {
  test('the anniversary falls inside the horizon and a missed update is penalised', () => {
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
  });
});

describe('STK-05: get_mmp_status lists the registered stockpile facility', () => {
  test('an MMP-sized stockpile appears with its contributing AU', () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-AU',
      'stockpile',
      STOCKPILE_MMP_CAPACITY_KG,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const status = manureManagementStatus(registered.state, catalog.animals);
    const row = status.facilities.find(
      (facility) => facility.instanceId === 'manure-storage:MF-STK-AU',
    );
    expect(row).toBeDefined();
    expect(row?.storageKind).toBe('stockpile');
    expect(row?.capacityKg).toBe(STOCKPILE_MMP_CAPACITY_KG);
    expect(row?.contributingAu).toBeGreaterThan(500);
  });
});

describe('STK-06: apply_manure requires a spreader and debits a spread cost', () => {
  test('without a spreader the call is rejected and state is unchanged', async () => {
    const run = await createRun({ seed: 'stk-06-negative' });
    const session = createSession(run);
    const base = session.run.state;
    const herd = base.livestock[0];
    const field = base.fields[0];
    if (herd === undefined || field === undefined)
      throw new TypeError('missing');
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
});

describe('STK-09: a spread with unknown setbacks points at set_field_setbacks', () => {
  test('the spread returns the enabling tool and clears after stamping', async () => {
    const run = await createRun({ seed: 'stk-09-setbacks' });
    const session = createSession(run);
    const base = withManureSpreader(session.run.state);
    const herd = base.livestock[0];
    const field = base.fields[0];
    if (herd === undefined || field === undefined)
      throw new TypeError('missing');
    const {
      distanceToWaterM: _water,
      distanceToWellM: _well,
      distanceToHouseM: _house,
      ...strippedField
    } = field;
    session.run = {
      ...session.run,
      state: {
        ...base,
        fields: [strippedField as typeof field, ...base.fields.slice(1)],
        livestock: base.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 5_000 }
            : candidate,
        ),
      },
    };
    const first = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 100,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(first.code).toBe('OK');
    expect((first.data as { enablingTool?: string }).enablingTool).toBe(
      'set_field_setbacks',
    );
    const stamped = await invokeTool(session, 'set_field_setbacks', {
      fieldId: field.id,
    });
    expect(stamped.code).toBe('OK');
    const second = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 100,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(second.code).toBe('OK');
    const warnings =
      (second.data as { warnings?: readonly string[] }).warnings ?? [];
    expect(
      warnings.some((warning) => warning.startsWith('setback_unknown')),
    ).toBe(false);
  });
});

describe('STK-10 & STK-03: the freeboard duty is scheduled and notices produce fines', () => {
  function fullStockpileState(): FarmState {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-WASTE',
      'stockpile',
      1_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const storage = registered.state.extendedSystems?.manureStorage;
    return {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        waste: { spills: [] },
        manureStorage: {
          ...storage,
          facilities: (storage?.facilities ?? []).map((facility) => ({
            ...facility,
            levelKg: 950,
          })),
          massLedger: {
            filledKg: 950,
            appliedKg: 0,
            hauledKg: 0,
            windrowFeedKg: 0,
            clampLossKg: 0,
          },
        },
      } as typeof registered.state.extendedSystems,
    };
  }

  test('a stockpile past freeboard is scheduled as a manure_storage duty', async () => {
    const full = fullStockpileState();
    expect(defaultWasteDutyForState(full)).toBe('manure_storage');
    const session = await sessionWithState(full, 'stk-10-status');
    const status = await invokeTool(session, 'get_waste_status', {});
    expect(status.code).toBe('OK');
    const preview = (
      status.data as {
        inspectionPreview?: { missedDuties?: readonly string[] };
      }
    ).inspectionPreview;
    expect(preview?.missedDuties).toContain('manure_storage');
  });

  test('a missed duty emits NOTICE_TO_COMPLY and an overdue night fines once', () => {
    const full = fullStockpileState();
    const issued = advanceWasteNightTick(full, full.clock);
    const notice = issued.notices.find(
      (candidate) => candidate.code === 'NOTICE_TO_COMPLY',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('collect_waste');
    const overdueClock = { ...issued.clock, day: 16 };
    const fined = advanceWasteNightTick(issued, overdueClock);
    expect(
      fined.notices.some((candidate) => candidate.code === 'NOTICE_FINE'),
    ).toBe(true);
    const again = advanceWasteNightTick(fined, overdueClock);
    expect(
      again.notices.filter((candidate) => candidate.code === 'NOTICE_FINE'),
    ).toHaveLength(1);
  });
});

describe('STK-11: home-made compost charges the windrow tariff and not the 4,200/acre catalog rate', () => {
  test('apply cost is finishedKg * COMPOST_APPLICATION_CENTS_PER_KG', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-COMPOST',
      'stockpile',
      20_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const herd = registered.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const seeded: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, manureKg: 10_000 }
          : candidate,
      ),
    };
    const filled = advanceManureStorageNight(
      seeded,
      seeded.clock,
      'stk-11-build',
    );
    const piled = await (async () => {
      const session = await sessionWithState(filled, 'stk-11-build');
      session.run = {
        ...session.run,
        state: withManureSpreader(session.run.state),
      };
      const pile = await invokeTool(session, 'manage_manure', {
        action: 'pile',
        facilityId: 'MF-STK-COMPOST',
        feedstockKg: 1_000,
      });
      expect(pile.code).toBe('OK');
      const storage = manureStorageFor(session.run.state);
      const windrow = storage?.windrows[0];
      if (windrow === undefined) throw new TypeError('missing windrow');
      const cured: FarmState = {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          manureStorage: {
            ...storage,
            windrows: (storage?.windrows ?? []).map((row) => ({
              ...row,
              cured: true,
              turnCount: 3,
            })),
          },
        } as typeof session.run.state.extendedSystems,
      };
      session.run = { ...session.run, state: cured };
      const field = cured.fields[0];
      if (field === undefined) throw new TypeError('missing field');
      const beforeCash = cured.finance.cashCents;
      const applied = await invokeTool(session, 'manage_manure', {
        action: 'apply',
        windrowId: windrow.id,
        fieldId: field.id,
      });
      return { applied, beforeCash, windrow };
    })();
    expect(piled.applied.code).toBe('OK');
    const data = piled.applied.data as {
      costCents?: number;
      finishedKg?: number;
    };
    expect(data.costCents).toBe(
      Math.max(
        1,
        Math.round((data.finishedKg ?? 0) * COMPOST_APPLICATION_CENTS_PER_KG),
      ),
    );
    expect(data.costCents).toBeLessThan(4_200);
  });
});

describe('STK-12: manage_manure accepts snake_case aliases from dispatch', () => {
  test('facility_id and capacity_kg register a stockpile', async () => {
    const run = await createRun({ seed: 'stk-12-alias' });
    const session = createSession(run);
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facility_id: 'MF-STK-ALIAS',
      kind: 'stockpile',
      capacity_kg: 2_000,
    });
    expect(registered.code).toBe('OK');
    expect(
      manureStorageFor(session.run.state)?.facilities.some(
        (facility) => facility.id === 'MF-STK-ALIAS',
      ),
    ).toBe(true);
  });
});

describe('STK-13: a worn stockpile can be repaired', () => {
  test('repair restores condition to 100 and debits a bounded cost', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-WORN',
      'stockpile',
      10_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const storage = registered.state.extendedSystems?.manureStorage;
    const worn: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: (storage?.facilities ?? []).map((facility) => ({
            ...facility,
            conditionPct: 60,
          })),
        },
      } as typeof registered.state.extendedSystems,
    };
    const session = await sessionWithState(worn, 'stk-13-repair');
    const beforeCash = session.run.state.finance.cashCents;
    const repaired = await invokeTool(session, 'manage_manure', {
      action: 'repair',
      facilityId: 'MF-STK-WORN',
    });
    expect(repaired.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(beforeCash);
    expect(
      manureStorageFor(session.run.state)?.facilities[0]?.conditionPct,
    ).toBe(100);
  });
});

describe('STK-14: apply_manure declares its required argument groups', () => {
  test('an empty call fails at the boundary with VALIDATION_ERROR', async () => {
    const run = await createRun({ seed: 'stk-14-empty' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'apply_manure', {});
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('STK-15: the feedlot manure estimator uses the feedlot baseline', () => {
  test('100 feedlot head generates 2,000 kg/day', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const withSpecies = (speciesId: string): FarmState => ({
      ...base,
      livestock: [{ ...herd, speciesId, head: 100 }],
    });
    expect(dailyManureKg(withSpecies('feedlot'))).toBe(2_000);
  });
});

describe('STK-16: the construction-review threshold has one authority', () => {
  test('the 1,000 AU boundary maps 999 false and 1,000 true', () => {
    expect(CONSTRUCTION_REVIEW_AU_THRESHOLD).toBe(1_000);
    expect(mmpConstructionPermitRequired(999)).toBe(false);
    expect(mmpConstructionPermitRequired(1_000)).toBe(true);
  });
});

describe('STK-17: manage_manure forwards costCents on register', () => {
  test('register reports the registration cost', async () => {
    const run = await createRun({ seed: 'stk-17-receipt' });
    const session = createSession(run);
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facilityId: 'MF-STK-RECEIPT',
      kind: 'stockpile',
      capacityKg: 25_000,
    });
    expect(registered.code).toBe('OK');
    expect((registered.data as { costCents?: number }).costCents).toBe(10_000);
  });
});

describe('STK-01: dispose refuses a live windrow and cleans overflow marks', () => {
  test('a windrow blocks dispose; discarding it lets dispose succeed', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-DISPOSE',
      'stockpile',
      20_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const herd = registered.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const seeded: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, manureKg: 5_000 }
          : candidate,
      ),
    };
    const filled = advanceManureStorageNight(
      seeded,
      seeded.clock,
      'stk-01-fill',
    );
    const session = await sessionWithState(filled, 'stk-01-windrow');
    const pile = await invokeTool(session, 'manage_manure', {
      action: 'pile',
      facilityId: 'MF-STK-DISPOSE',
      feedstockKg: 1_000,
    });
    expect(pile.code).toBe('OK');
    const blocked = await invokeTool(session, 'manage_manure', {
      action: 'dispose',
      facilityId: 'MF-STK-DISPOSE',
    });
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    const windrowId = (
      manureStorageFor(session.run.state)?.windrows[0] as
        | { id: string }
        | undefined
    )?.id;
    if (windrowId === undefined) throw new TypeError('missing windrow');
    // Haul the remaining level to zero first, then discard the windrow.
    const hauled = await invokeTool(session, 'manage_manure', {
      action: 'haul',
      facilityId: 'MF-STK-DISPOSE',
      kg: 4_000,
    });
    expect(hauled.code).toBe('OK');
    const discarded = await invokeTool(session, 'manage_manure', {
      action: 'dispose_windrow',
      windrowId,
    });
    expect(discarded.code).toBe('OK');
    const disposed = await invokeTool(session, 'manage_manure', {
      action: 'dispose',
      facilityId: 'MF-STK-DISPOSE',
    });
    expect(disposed.code).toBe('OK');
    expect(
      manureStorageFor(session.run.state)?.facilities.some(
        (facility) => facility.id === 'MF-STK-DISPOSE',
      ),
    ).toBe(false);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('an overflow mark is cleared when an emptied facility is disposed', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-OVERFLOW',
      'stockpile',
      100,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const herd = registered.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const seeded: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((candidate) =>
        candidate.id === herd.id ? { ...candidate, manureKg: 500 } : candidate,
      ),
    };
    const overflowed = advanceManureStorageNight(
      seeded,
      seeded.clock,
      'stk-01-overflow',
    );
    expect(overflowed.extendedSystems?.manureOverflowMarks ?? []).toContain(
      'MF-STK-OVERFLOW',
    );
    const session = await sessionWithState(overflowed, 'stk-01-overflow');
    const hauled = await invokeTool(session, 'manage_manure', {
      action: 'haul',
      facilityId: 'MF-STK-OVERFLOW',
      kg: 100,
    });
    expect(hauled.code).toBe('OK');
    const disposed = await invokeTool(session, 'manage_manure', {
      action: 'dispose',
      facilityId: 'MF-STK-OVERFLOW',
    });
    expect(disposed.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.manureOverflowMarks ?? [],
    ).not.toContain('MF-STK-OVERFLOW');
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });
});

describe('STK-07: a second cured windrow on the same field and day is refused', () => {
  test('the second same-day application returns PRECONDITION_FAILED', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-COMPOST2',
      'stockpile',
      20_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const herd = registered.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const seeded: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, manureKg: 10_000 }
          : candidate,
      ),
    };
    const filled = advanceManureStorageNight(
      seeded,
      seeded.clock,
      'stk-07-fill',
    );
    const session = await sessionWithState(filled, 'stk-07-dup');
    session.run = {
      ...session.run,
      state: withManureSpreader(session.run.state),
    };
    for (let index = 0; index < 2; index += 1) {
      const pile = await invokeTool(session, 'manage_manure', {
        action: 'pile',
        facilityId: 'MF-STK-COMPOST2',
        feedstockKg: 1_000,
      });
      expect(pile.code).toBe('OK');
    }
    const storage = manureStorageFor(session.run.state);
    const cured: FarmState = {
      ...session.run.state,
      extendedSystems: {
        ...session.run.state.extendedSystems,
        manureStorage: {
          ...storage,
          windrows: (storage?.windrows ?? []).map((row) => ({
            ...row,
            cured: true,
            turnCount: 3,
          })),
        },
      } as typeof session.run.state.extendedSystems,
    };
    session.run = { ...session.run, state: cured };
    const field = cured.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const windrows = manureStorageFor(cured)?.windrows ?? [];
    const first = windrows[0];
    const second = windrows[1];
    if (first === undefined || second === undefined) {
      throw new TypeError('missing windrow');
    }
    const firstApplied = await invokeTool(session, 'manage_manure', {
      action: 'apply',
      windrowId: first.id,
      fieldId: field.id,
    });
    expect(firstApplied.code).toBe('OK');
    const cashAfterFirst = session.run.state.finance.cashCents;
    const secondApplied = await invokeTool(session, 'manage_manure', {
      action: 'apply',
      windrowId: second.id,
      fieldId: field.id,
    });
    expect(secondApplied.code).toBe('PRECONDITION_FAILED');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(
      (manureStorageFor(session.run.state)?.windrows ?? []).some(
        (windrow) => windrow.id === second.id,
      ),
    ).toBe(true);
  });
});

describe('STK-08: a stockpile can be spread after the herd pool is empty', () => {
  test('apply_manure draws from the facility when the pool is zero', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-STK-DRAW',
      'stockpile',
      20_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const herd = registered.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const seeded: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, manureKg: 5_000 }
          : candidate,
      ),
    };
    const filled = advanceManureStorageNight(
      seeded,
      seeded.clock,
      'stk-08-fill',
    );
    const drained: FarmState = {
      ...filled,
      livestock: filled.livestock.map((candidate) =>
        candidate.id === herd.id ? { ...candidate, manureKg: 0 } : candidate,
      ),
    };
    const session = await sessionWithState(drained, 'stk-08-draw');
    session.run = {
      ...session.run,
      state: withManureSpreader(session.run.state),
    };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const beforeLevel =
      manureStorageFor(session.run.state)?.facilities[0]?.levelKg ?? 0;
    const applied = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 500,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(applied.code).toBe('OK');
    expect((applied.data as { manureSource?: string }).manureSource).toBe(
      'storage',
    );
    const afterLevel =
      manureStorageFor(session.run.state)?.facilities[0]?.levelKg ?? 0;
    expect(afterLevel).toBeLessThan(beforeLevel - 499);
  });
});

describe('STK-18: stockpile naming, order, duplicate code and cost floor', () => {
  test('label is Manure stockpile and a 1 kg facility costs at least 1 cent', () => {
    expect(MANURE_STORAGE_KINDS.stockpile.label).toBe('Manure stockpile');
    expect(
      manureFacilityRegistrationCostCents('stockpile', 1),
    ).toBeGreaterThanOrEqual(1);
    expect(manureFacilityRegistrationCostCents('stockpile', 25_000)).toBe(
      10_000,
    );
  });

  test('manage_manure has a distinct sort order from activate_pollution_rider', () => {
    const manage = manureStorageToolEntries.find(
      (entry) => entry.tool.name === 'manage_manure',
    );
    const rider = manureToolEntries.find(
      (entry) => entry.tool.name === 'activate_pollution_rider',
    );
    expect(manage).toBeDefined();
    expect(rider).toBeDefined();
    expect(manage?.order).not.toBe(rider?.order);
  });

  test('a duplicate facility id returns DUPLICATE_ID', () => {
    const base = buildStartingState(catalog);
    const first = registerManureFacility(
      base,
      'MF-STK-DUP',
      'stockpile',
      1_000,
    );
    if (!first.ok) throw new TypeError(first.code);
    const again = registerManureFacility(
      first.state,
      'MF-STK-DUP',
      'stockpile',
      1_000,
    );
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.code).toBe('DUPLICATE_ID');
  });
});
