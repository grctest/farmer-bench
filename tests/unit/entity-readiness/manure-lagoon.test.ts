/** Entity-readiness implementation regressions for the manure lagoon (LAG-01..LAG-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  MMP_INITIAL_PENALTY_PREFIX,
  sweepMmpDeadlines,
} from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  CONSTRUCTION_REVIEW_AU_THRESHOLD,
  calendarMonthForCropYearDay,
  MMP_CALIBRATED_FRAMEWORK,
  manureManagementStatus,
  mmpConstructionPermitRequired,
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

function stageLagoon(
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
    'lagoon',
    capacityKg,
  );
  if (!registered.ok) throw new TypeError(registered.code);
  return advanceManureStorageNight(
    registered.state,
    registered.state.clock,
    'lagoon-regression',
  );
}

async function sessionWithState(state: FarmState, seed: string) {
  const session = createSession(await createRun({ seed }));
  session.run = { ...session.run, state };
  return session;
}

describe('LAG-04: get_mmp_status lists registered storage facilities', () => {
  test('a registered lagoon appears with its contributing AU', () => {
    const base = buildStartingState(catalog);
    const staged = stageLagoon(base, 'MF-LAG-AU', 100_000, 0);
    const status = manureManagementStatus(staged, catalog.animals);
    const row = status.facilities.find(
      (facility) => facility.instanceId === 'manure-storage:MF-LAG-AU',
    );
    expect(row).toBeDefined();
    expect(row?.contributingAu).toBeGreaterThan(0);
    expect(status.animalUnitCapacity).toBeGreaterThanOrEqual(
      row?.contributingAu ?? 0,
    );
  });
});

describe('LAG-01: disposing a lagoon with windrows or overflow marks', () => {
  test('dispose refuses while a windrow names the facility, and succeeds once it is applied', async () => {
    const base = buildStartingState(catalog);
    let staged = stageLagoon(base, 'MF-LAG-DISPOSE', 10_000, 5_000);
    const pile = buildCompostPile(
      staged,
      'MF-LAG-DISPOSE',
      5_000,
      staged.clock,
    );
    if (!pile.ok) throw new TypeError(pile.code);
    staged = pile.state;
    // Cure the windrow so it can be applied to the field.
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
    const session = await sessionWithState(staged, 'lag-01-refuse');
    const refuse = await invokeTool(session, 'manage_manure', {
      action: 'dispose',
      facilityId: 'MF-LAG-DISPOSE',
    });
    expect(refuse.code).toBe('PRECONDITION_FAILED');
    expect(
      (refuse.data as { windrowIds?: string[] }).windrowIds?.length,
    ).toBeGreaterThan(0);
    expect(session.run.state).toBe(staged);

    const field = staged.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const windrow = manureStorageFor(staged)?.windrows[0];
    if (windrow === undefined) throw new TypeError('missing windrow');
    const applied = applyFinishedCompost(
      staged,
      windrow.id,
      field.id,
      staged.clock,
      'lag-01-apply',
    );
    if (!applied.ok) throw new TypeError(applied.code);
    const afterSession = await sessionWithState(applied.state, 'lag-01-ok');
    const disposed = await invokeTool(afterSession, 'manage_manure', {
      action: 'dispose',
      facilityId: 'MF-LAG-DISPOSE',
    });
    expect(disposed.code).toBe('OK');
    expect(
      (manureStorageFor(afterSession.run.state)?.facilities ?? []).some(
        (facility) => facility.id === 'MF-LAG-DISPOSE',
      ),
    ).toBe(false);
    expect(() => assertStateInvariants(afterSession.run.state)).not.toThrow();
  });
});

describe('LAG-02: an unfiled required initial MMP is fined once after the deadline', () => {
  test('a required farm with no filing posts one dated penalty', () => {
    const base = buildStartingState(catalog);
    // A large registered lagoon pushes design capacity over 500 AU without
    // violating the herd housing-cap invariant.
    const registered = registerManureFacility(
      base,
      'MF-LAG-UNFILED',
      'lagoon',
      2_300_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const unfiled: FarmState = {
      ...registered.state,
      clock: clockAtTick(91 * 4),
    };
    const once = sweepMmpDeadlines(unfiled, unfiled.clock, catalog.animals);
    expect(
      once.notices.some(
        (notice) => notice.code === 'MMP_INITIAL_FILING_OVERDUE',
      ),
    ).toBe(true);
    expect(once.programsState?.applications ?? []).toContain(
      `${MMP_INITIAL_PENALTY_PREFIX}0`,
    );
    expect(once.finance.cashCents).toBeLessThan(unfiled.finance.cashCents);
    const twice = sweepMmpDeadlines(once, once.clock, catalog.animals);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
  });
});

describe('LAG-03: a seeded prior-year MMP plan puts the annual fee in the horizon', () => {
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

  test('the annual fee is due in year 0 and a missed update posts the late penalty once', () => {
    const seeded = buildStartingState(catalog, {
      manureManagementPlan: priorYearPlan(30),
    });
    const registered = registerManureFacility(
      seeded,
      'MF-LAG-ANNUAL',
      'lagoon',
      2_300_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const atDue: FarmState = {
      ...registered.state,
      clock: clockAtTick((65 - 1) * 4),
    };
    assertStateInvariants(atDue);
    const status = manureManagementStatus(atDue, catalog.animals);
    expect(status.annualFeeDueYearIndices).toContain(0);
    expect(status.annualUpdateStatus).toBe('overdue');
    const penalized = sweepMmpDeadlines(atDue, atDue.clock, catalog.animals);
    expect(
      (penalized.programsState?.applications ?? []).some((marker) =>
        marker.startsWith('mmp_penalized:0'),
      ),
    ).toBe(true);
    expect(
      penalized.notices.some(
        (notice) => notice.code === 'MMP_ANNUAL_UPDATE_LATE',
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

describe('LAG-05: apply_manure requires a spreader and debits a spread cost', () => {
  test('without a spreader the call is rejected with an enabling tool', async () => {
    const run = await createRun({ seed: 'lag-05-negative' });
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

  test('with a spreader the application succeeds and debits the spread cost', async () => {
    const run = await createRun({ seed: 'lag-05-positive' });
    const session = createSession(run);
    const base = withManureSpreader(session.run.state);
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

describe('LAG-07: stored lagoon mass spreads after the herd pool is empty', () => {
  test('apply_manure draws from the lagoon when the herd pool is zero', async () => {
    const base = buildStartingState(catalog);
    const lagoon = stageLagoon(base, 'MF-LAG-STORE', 10_000, 5_000);
    const herd = lagoon.livestock[0];
    const field = lagoon.fields[0];
    if (herd === undefined || field === undefined)
      throw new TypeError('missing');
    const emptyPool: FarmState = withManureSpreader({
      ...lagoon,
      livestock: lagoon.livestock.map((candidate) =>
        candidate.id === herd.id ? { ...candidate, manureKg: 0 } : candidate,
      ),
    });
    expect(manureStorageFor(emptyPool)?.facilities[0]?.levelKg).toBe(5_000);
    const session = await sessionWithState(emptyPool, 'lag-07');
    const applied = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 1_000,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(applied.code).toBe('OK');
    expect(manureStorageFor(session.run.state)?.facilities[0]?.levelKg).toBe(
      4_000,
    );
    expect(manureStorageFor(session.run.state)?.massLedger?.appliedKg).toBe(
      1_000,
    );
    const tooMuch = await invokeTool(session, 'apply_manure', {
      herdId: herd.id,
      fieldId: field.id,
      manureKg: 99_999,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
    });
    expect(tooMuch.code).toBe('INSUFFICIENT_INVENTORY');
  });
});

describe('LAG-06: a second cured windrow on the same field and day is refused', () => {
  test('the second application leaves soil and the windrow untouched', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const safeField = {
      ...field,
      distanceToWaterM: 200,
      distanceToWellM: 200,
      distanceToHouseM: 200,
    };
    const windrow = (id: string) => ({
      id,
      facilityId: 'MF-ANY',
      builtYearIndex: 0,
      builtDay: 50,
      feedstockKg: 10_000,
      turnCount: 3,
      temperatureC: 50,
      cured: true,
      lastTurnDay: 100,
      lastTurnYearIndex: 0,
      feedstockSpeciesId: 'dairy_cow',
      finishedKg: 5_500,
      lostKg: 4_500,
    });
    const staged: FarmState = {
      ...base,
      clock: clockAtTick(150 * 4),
      fields: [safeField],
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          facilities: [],
          hauls: [],
          windrows: [windrow('COMPOST-A'), windrow('COMPOST-B')],
        },
      },
    };
    const first = applyFinishedCompost(
      staged,
      'COMPOST-A',
      field.id,
      staged.clock,
      'lag-06',
    );
    if (!first.ok) throw new TypeError(first.code);
    const soilAfterFirst = first.state.fields[0]?.soil;
    const second = applyFinishedCompost(
      first.state,
      'COMPOST-B',
      field.id,
      first.state.clock,
      'lag-06',
    );
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(['PRECONDITION_FAILED', 'ALREADY_APPLIED']).toContain(second.code);
    }
    expect(second.state.fields[0]?.soil).toEqual(soilAfterFirst);
    expect(
      (manureStorageFor(second.state)?.windrows ?? []).map((w) => w.id),
    ).toContain('COMPOST-B');
  });
});

describe('LAG-08 / LAG-10: schema aliases and required-argument groups', () => {
  test('snake_case aliases are accepted by the closed schema', async () => {
    const run = await createRun({ seed: 'lag-08' });
    const session = createSession(run);
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facility_id: 'MF-LAG-ALIAS',
      kind: 'lagoon',
      capacity_kg: 10_000,
    });
    expect(registered.code).toBe('OK');
    const status = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const facilities = (status.data as { facilities?: { id: string }[] })
      .facilities;
    expect(facilities?.some((f) => f.id === 'MF-LAG-ALIAS')).toBe(true);
  });

  test('an empty apply_manure is a boundary VALIDATION_ERROR', async () => {
    const run = await createRun({ seed: 'lag-10' });
    const session = createSession(run);
    const result = await invokeTool(session, 'apply_manure', {});
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('LAG-11: the waste duty is state-derived, published and charged', () => {
  test('a full lagoon defaults to the manure_storage duty and a missed pickup is fined once', () => {
    const base = buildStartingState(catalog);
    const full: FarmState = {
      ...base,
      clock: clockAtTick(20 * 4),
      extendedSystems: {
        ...base.extendedSystems,
        waste: {
          ...base.extendedSystems?.waste,
          lastCollectionDay: 1,
          lastCollectionYearIndex: 0,
        },
        manureStorage: {
          facilities: [
            {
              id: 'MF-LAG-FULL',
              kind: 'lagoon',
              capacityKg: 10_000,
              levelKg: 10_000,
              conditionPct: 100,
            },
          ],
          windrows: [],
          hauls: [],
        },
      } as typeof base.extendedSystems,
    };
    expect(defaultWasteDutyForState(full)).toBe('manure_storage');
    expect(wasteDutyCostCents('manure_storage')).toBe(8_000);
    const beforeCash = full.finance.cashCents;
    const once = advanceWasteNightTick(full, full.clock);
    expect(
      once.notices.some((notice) => notice.code === 'COLLECTION_MISSED'),
    ).toBe(true);
    expect(once.finance.cashCents).toBe(beforeCash - 8_000);
    const twice = advanceWasteNightTick(once, once.clock);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
  });

  test('get_waste_status publishes the duty catalogue and collect_waste charges the derived duty', async () => {
    const base = buildStartingState(catalog);
    const full: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          facilities: [
            {
              id: 'MF-LAG-FULL2',
              kind: 'lagoon',
              capacityKg: 10_000,
              levelKg: 10_000,
              conditionPct: 100,
            },
          ],
          windrows: [],
          hauls: [],
          massLedger: {
            filledKg: 10_000,
            appliedKg: 0,
            hauledKg: 0,
            windrowFeedKg: 0,
            clampLossKg: 0,
          },
        },
      } as typeof base.extendedSystems,
    };
    const session = await sessionWithState(full, 'lag-11');
    const status = await invokeTool(session, 'get_waste_status', {});
    expect(status.code).toBe('OK');
    const data = status.data as {
      defaultDuty?: string;
      dutyRegulations?: { kind: string; costCents: number }[];
    };
    expect(data.defaultDuty).toBe('manure_storage');
    const regulation = data.dutyRegulations?.find(
      (row) => row.kind === 'manure_storage',
    );
    expect(regulation?.costCents).toBe(8_000);
    const beforeCash = session.run.state.finance.cashCents;
    const collected = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collected.code).toBe('OK');
    const collectedData = collected.data as {
      duty?: string;
      dutyCostCents?: number;
    };
    expect(collectedData.duty).toBe('manure_storage');
    expect(collectedData.dutyCostCents).toBe(8_000);
    expect(session.run.state.finance.cashCents).toBe(beforeCash - 8_000);
  });
});

describe('LAG-12: feedlot manure generation uses the feedlot baseline', () => {
  test('100 feedlot head produce 2,000 kg per day', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const state: FarmState = {
      ...base,
      livestock: [{ ...herd, speciesId: 'feedlot', head: 100 }],
    };
    expect(dailyManureKg(state)).toBe(2_000);
  });
});

describe('LAG-13: the construction-review threshold has one authority', () => {
  test('the helper reads the exported threshold constant', () => {
    expect(CONSTRUCTION_REVIEW_AU_THRESHOLD).toBe(
      MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold,
    );
    expect(mmpConstructionPermitRequired(999)).toBe(false);
    expect(mmpConstructionPermitRequired(1_000)).toBe(true);
  });
});

describe('LAG-09: a worn lagoon can be repaired', () => {
  test('repair restores condition toward 100 and refuses at full condition', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-LAG-WORN',
      'lagoon',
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
    const session = await sessionWithState(worn, 'lag-09');
    const beforeCash = session.run.state.finance.cashCents;
    const repaired = await invokeTool(session, 'manage_manure', {
      action: 'repair',
      facilityId: 'MF-LAG-WORN',
    });
    expect(repaired.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(beforeCash);
    expect(
      manureStorageFor(session.run.state)?.facilities[0]?.conditionPct,
    ).toBe(100);
    const again = await invokeTool(session, 'manage_manure', {
      action: 'repair',
      facilityId: 'MF-LAG-WORN',
    });
    expect(again.code).toBe('ALREADY_CONTAINED');
  });
});

describe('LAG-14: responses expose cost, overflow fine and condition', () => {
  test('register returns costCents and status returns overflowFineCents', async () => {
    const run = await createRun({ seed: 'lag-14' });
    const session = createSession(run);
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facilityId: 'MF-LAG-RECEIPT',
      kind: 'lagoon',
      capacityKg: 25_000,
    });
    expect(registered.code).toBe('OK');
    const receipt = registered.data as { costCents?: number };
    expect(receipt.costCents).toBe(20_000);
    const status = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    const facility = (
      status.data as {
        facilities?: {
          id: string;
          overflowFineCents?: number;
          conditionPct?: number;
        }[];
      }
    ).facilities?.find((row) => row.id === 'MF-LAG-RECEIPT');
    expect(facility?.overflowFineCents).toBe(18_000);
    expect(facility?.conditionPct).toBe(100);
  });
});
