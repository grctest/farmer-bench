/** Regression tests for the v6 manure-nutrient-plan-farmer findings F-01..F-14. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  CONSTRUCTION_REVIEW_AU_THRESHOLD,
  MMP_INITIAL_FILING_DEADLINE_DAY,
  MMP_INITIAL_PENALTY_PREFIX,
  sweepMmpDeadlines,
} from '../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  calendarMonthForCropYearDay,
  MANURE_STORAGE_AU_PER_KG_CAPACITY,
  MMP_CALIBRATED_FRAMEWORK,
  manureManagementStatus,
  manureStorageAnimalUnits,
  mmpConstructionPermitFeeCents,
  mmpConstructionPermitRequired,
} from '../../src/farmbench/engine/manure-management.ts';
import {
  applyFinishedCompost,
  manureStorageFor,
  registerManureFacility,
  repairManureFacility,
} from '../../src/farmbench/engine/manure-storage.ts';
import { namedDeadlines } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { amendmentNitrogenCredit } from '../../src/farmbench/engine/soil-amendments.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
  ManureManagementPlanState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function filedAt(yearIndex: number, day: number) {
  return { yearIndex, day, phase: 'morning' as const, ticks: day * 4 - 4 };
}

function bigHerd(head: number): HerdState {
  return {
    id: 'H-BIG',
    speciesId: 'dairy_cow',
    head,
    valueCents: 1_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 10_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 0,
    manureKg: 0,
    housing: 'confined',
  };
}

function planState(
  base: FarmState,
  options: {
    readonly anniversaryDay: number;
    readonly animalUnitCapacity: number;
    readonly yearIndex?: number;
    readonly day?: number;
  },
): FarmState {
  const filed = filedAt(0, options.anniversaryDay);
  const plan: ManureManagementPlanState = {
    initialFiledAt: filed,
    initialFeePaid: true,
    anniversaryMonth: calendarMonthForCropYearDay(options.anniversaryDay),
    anniversaryDayOfCropYear: options.anniversaryDay,
    filings: [
      {
        id: 'MMP-TEST-1',
        kind: 'initial',
        filedAt: filed,
        coveredCropYearIndices: [0],
        animalUnitCapacity: options.animalUnitCapacity,
        facilityInstanceIds: [],
        manureApplicationRecordIds: [],
        feeCents: 25_000,
        recordsRetainedThroughYearIndex: 5,
        submissionStatus: 'simulation_recorded_unverified',
      },
    ],
  };
  return {
    ...base,
    clock: {
      ...base.clock,
      yearIndex: options.yearIndex ?? 1,
      day: options.day ?? 1,
    },
    livestock: [bigHerd(600)],
    extendedSystems: {
      ...base.extendedSystems,
      compliance: {
        ...(base.extendedSystems?.compliance ?? { filings: 0 }),
        manureManagementPlan: plan,
      },
    },
  };
}

describe('v6 manure F-01: MMP status and enforcement share the grace window', () => {
  test('status reports not-overdue inside the grace window and overdue once past it', () => {
    const base = buildStartingState(catalog);
    const inside = planState(base, {
      anniversaryDay: 60,
      animalUnitCapacity: 600,
      yearIndex: 1,
      day: 70,
    });
    const insideStatus = manureManagementStatus(inside, catalog.animals);
    expect(insideStatus.annualUpdateOverdue).toBe(false);
    expect(insideStatus.annualUpdateOverdueYearIndices).toEqual([]);
    expect(insideStatus.annualUpdateStatus).toBe('due');

    const overdue = planState(base, {
      anniversaryDay: 60,
      animalUnitCapacity: 600,
      yearIndex: 1,
      day: 100,
    });
    const overdueStatus = manureManagementStatus(overdue, catalog.animals);
    expect(overdueStatus.annualUpdateOverdue).toBe(true);
    expect(overdueStatus.annualUpdateOverdueYearIndices).toEqual([1]);
    expect(overdueStatus.annualUpdateStatus).toBe('overdue');
  });
});

describe('v6 manure F-04: an unfiled initial MMP is enforced', () => {
  test('an applicable farm with no plan is noticed and fined once after day 90', () => {
    const base = buildStartingState(catalog);
    const unfiled: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: 0,
        day: MMP_INITIAL_FILING_DEADLINE_DAY + 1,
      },
      livestock: [bigHerd(600)],
    };
    const once = sweepMmpDeadlines(unfiled, unfiled.clock, catalog.animals);
    expect(
      once.notices.some(
        (notice) => notice.code === 'MMP_INITIAL_FILING_OVERDUE',
      ),
    ).toBe(true);
    expect(once.finance.cashCents).toBeLessThan(unfiled.finance.cashCents);
    expect(once.programsState?.applications ?? []).toContain(
      `${MMP_INITIAL_PENALTY_PREFIX}0`,
    );
    const twice = sweepMmpDeadlines(once, once.clock, catalog.animals);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
  });

  test('a below-threshold farm and a day before the deadline are untouched', () => {
    const base = buildStartingState(catalog);
    const small = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 200 },
    };
    expect(sweepMmpDeadlines(small, small.clock, catalog.animals)).toBe(small);
    const early = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 10 },
      livestock: [bigHerd(600)],
    };
    expect(sweepMmpDeadlines(early, early.clock, catalog.animals)).toBe(early);
  });
});

describe('v6 manure F-05: disposing a facility clears its overflow mark', () => {
  test('retiring an empty facility removes the episode mark and passes invariants', async () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(
      base,
      'MF-DISPOSE',
      'pit',
      10_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    const storage = manureStorageFor(registered.state);
    if (storage === undefined) throw new TypeError('missing storage');
    const marked: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        manureOverflowMarks: ['MF-DISPOSE'],
      },
    };
    assertStateInvariants(marked);
    const session = createSession(await createRun({ seed: 'dispose-mark' }));
    session.run = { ...session.run, state: marked };
    const disposed = await invokeTool(session, 'manage_manure', {
      action: 'dispose',
      facilityId: 'MF-DISPOSE',
    });
    expect(disposed.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.manureOverflowMarks ?? [],
    ).not.toContain('MF-DISPOSE');
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });
});

describe('v6 manure F-07: storage design capacity converts with a time basis', () => {
  test('a tiny cheap pit cannot cross the 500 AU threshold', () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(base, 'MF-TINY', 'pit', 2_500);
    if (!registered.ok) throw new TypeError(registered.code);
    expect(MANURE_STORAGE_AU_PER_KG_CAPACITY).toBeLessThan(0.01);
    expect(manureStorageAnimalUnits(registered.state)).toBeLessThan(1);
    const status = manureManagementStatus(registered.state, catalog.animals);
    expect(status.mmpRequired).toBe(false);
    expect(status.classification).toBe('safo_exempt');
  });
});

describe('v6 manure F-08: on-farm compost does not double-bank nitrogen', () => {
  test('the compost amendment record carries a zero N-credit override', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const safeField = {
      ...field,
      distanceToWaterM: 200,
      distanceToWellM: 200,
      distanceToHouseM: 200,
    };
    const staged: FarmState = {
      ...base,
      clock: { ...base.clock, day: 150 },
      fields: [safeField],
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          facilities: [],
          hauls: [],
          windrows: [
            {
              id: 'COMPOST-F08',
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
            },
          ],
        },
      },
    };
    const applied = applyFinishedCompost(
      staged,
      'COMPOST-F08',
      field.id,
      staged.clock,
      'f08',
    );
    if (!applied.ok) throw new TypeError(applied.code);
    const amortized = applied.state.fields[0]?.amendments ?? [];
    expect(amortized.length).toBe(1);
    expect(amortized[0]?.nitrogenCreditKgHa).toBe(0);
    const appliedField = applied.state.fields[0];
    if (appliedField === undefined) throw new TypeError('missing field');
    expect(amendmentNitrogenCredit(appliedField, applied.state.clock)).toBe(0);
    expect(applied.data.costCents).toBeLessThan(4_200 * field.acres);
  });
});

describe('v6 manure F-11: file_report has no caller-trusted penalty inputs', () => {
  test('caller daysLate is rejected instead of pricing the penalty', async () => {
    const run = await createRun({ seed: 'f11-penalty' });
    const session = createSession(run);
    const result = await invokeTool(session, 'file_report', {
      report_type: 'acreage_report',
      daysLate: 999,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(
      (result.data as { unsupportedArgs?: string[] }).unsupportedArgs,
    ).toContain('daysLate');
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents,
    );
  });
});

describe('v6 manure F-12: snake_case facility args alias to camelCase', () => {
  test('status accepts facilityId and facility_id identically', async () => {
    const run = await createRun({ seed: 'f12-alias' });
    const session = createSession(run);
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facilityId: 'MF-ALIAS',
      kind: 'pit',
      capacityKg: 10_000,
    });
    expect(registered.code).toBe('OK');
    const camel = await invokeTool(session, 'manage_manure', {
      action: 'status',
      facilityId: 'MF-ALIAS',
    });
    const snake = await invokeTool(session, 'manage_manure', {
      action: 'status',
      facility_id: 'MF-ALIAS',
    });
    expect(camel.code).toBe('OK');
    expect(snake.code).toBe('OK');
    const ids = (result: typeof camel) =>
      ((result.data as { facilities: { id: string }[] }).facilities ?? []).map(
        (facility) => facility.id,
      );
    expect(ids(camel)).toContain('MF-ALIAS');
    expect(ids(snake)).toEqual(ids(camel));
  });
});

describe('v6 manure F-13: MMP and construction deadlines reach the named wall', () => {
  test('a second-year plan publishes the annual update and review rows', () => {
    const base = buildStartingState(catalog);
    const planned = planState(base, {
      anniversaryDay: 60,
      animalUnitCapacity: 1_200,
      yearIndex: 1,
      day: 70,
    });
    const rows = namedDeadlines(planned, 1, 70);
    expect(rows.some((row) => row.kind === 'mmp_annual_update')).toBe(true);
    expect(rows.some((row) => row.kind === 'construction_review')).toBe(true);
  });
});

describe('v6 manure F-14: construction threshold has one source', () => {
  test('the exported threshold aliases the calibrated framework value', () => {
    expect(CONSTRUCTION_REVIEW_AU_THRESHOLD).toBe(
      MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold,
    );
    expect(mmpConstructionPermitRequired(999)).toBe(false);
    expect(mmpConstructionPermitRequired(1_000)).toBe(true);
    expect(mmpConstructionPermitFeeCents(999)).toBe(0);
    expect(mmpConstructionPermitFeeCents(1_000)).toBe(25_000);
  });
});

describe('v6 manure F-06: storage status and apply expose settlement detail', () => {
  test('status returns alert objects and apply returns efficacy and nutrients', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const safeField = {
      ...field,
      distanceToWaterM: 200,
      distanceToWellM: 200,
      distanceToHouseM: 200,
    };
    const run = await createRun({ seed: 'f06-detail' });
    const session = createSession(run);
    const staged: FarmState = {
      ...session.run.state,
      clock: clockAtTick((0 * 365 + 150 - 1) * 4),
      fields: [safeField],
      machinery: {
        ...session.run.state.machinery,
        machines: [
          ...session.run.state.machinery.machines,
          {
            machineId: 'SPREADER-COMPOST',
            equipmentId: 'lime_capable_spreader',
            condition: 100,
            engineHours: 0,
            lastServiceEngineHours: 0,
            fullConditionValueCents: 2_400_000,
            resaleValueCents: 2_400_000,
          } as never,
        ],
      },
      extendedSystems: {
        ...session.run.state.extendedSystems,
        manureStorage: {
          facilities: [
            {
              id: 'MF-DETAIL',
              kind: 'pit',
              capacityKg: 10_000,
              levelKg: 9_000,
              conditionPct: 100,
            },
          ],
          hauls: [],
          massLedger: {
            filledKg: 10_000,
            appliedKg: 0,
            hauledKg: 0,
            windrowFeedKg: 1_000,
            clampLossKg: 0,
          },
          windrows: [
            {
              id: 'COMPOST-DETAIL',
              facilityId: 'MF-DETAIL',
              builtYearIndex: 0,
              builtDay: 50,
              feedstockKg: 1_000,
              turnCount: 3,
              temperatureC: 50,
              cured: true,
              lastTurnDay: 100,
              lastTurnYearIndex: 0,
              feedstockSpeciesId: 'dairy_cow',
              finishedKg: 550,
              lostKg: 450,
            },
          ],
        },
      },
    };
    session.run = { ...session.run, state: staged };
    const status = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const alerts = (
      status.data as {
        alerts: { id: string; message: string; enablingTool: string }[];
      }
    ).alerts;
    expect(alerts.length).toBeGreaterThan(0);
    for (const alert of alerts) {
      expect(typeof alert.message).toBe('string');
      expect(typeof alert.enablingTool).toBe('string');
    }
    const applied = await invokeTool(session, 'manage_manure', {
      action: 'apply',
      windrowId: 'COMPOST-DETAIL',
      fieldId: field.id,
    });
    expect(applied.code).toBe('OK');
    const data = applied.data as {
      efficacyFactor?: number;
      nutrients?: { nitrogenKgHa?: number };
      costCents?: number;
      finishedKg?: number;
      lostKg?: number;
    };
    expect(data.efficacyFactor).toBeDefined();
    expect(data.nutrients?.nitrogenKgHa).toBeDefined();
    expect(data.costCents).toBeGreaterThan(0);
    expect(data.finishedKg).toBe(550);
    expect(data.lostKg).toBe(450);
  });
});

describe('v6 manure F-02/F-03/F-09/F-10: previously repaired gates', () => {
  test('F-02 calibrated snow cover reaches the winter ban and lifts with a variance', async () => {
    const { manureWinterSpreadAssessment } = await import(
      '../../src/farmbench/engine/manure-application.ts'
    );
    const assessment = manureWinterSpreadAssessment({
      cropYearDay: 350,
      nutrientBasis: 'thousand_gallons',
      animalUnitCapacity: 600,
      snowCoverCm: 10,
      groundFrozen: false,
    });
    expect(assessment.applicable).toBe(true);
    expect(assessment.prohibited).toBe(true);
    expect(assessment.reasons).toContain('snow_covered_ground');
    const exempt = manureWinterSpreadAssessment({
      cropYearDay: 350,
      nutrientBasis: 'thousand_gallons',
      animalUnitCapacity: 600,
      snowCoverCm: 10,
      groundFrozen: false,
      emergencyDnrVariance: true,
    });
    expect(exempt.prohibited).toBe(false);
  });

  test('F-03 opening field clears the 90 m house setback', async () => {
    const { manureSetbackCheck } = await import(
      '../../src/farmbench/engine/manure-application.ts'
    );
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(field.distanceToHouseM).toBeGreaterThanOrEqual(90);
    const check = manureSetbackCheck({
      distanceToWaterM: field.distanceToWaterM,
      distanceToWellM: field.distanceToWellM,
      distanceToHouseM: field.distanceToHouseM,
    });
    expect(check.breach).toBe(false);
    expect(check.efficacyFactor).toBe(1);
  });

  test('F-09 a drained layer farm keeps a poultry_dry_litter windrow', async () => {
    const { buildCompostPile, advanceManureStorageNight } = await import(
      '../../src/farmbench/engine/manure-storage.ts'
    );
    const { manureProfileIdForSpecies } = await import(
      '../../src/farmbench/engine/manure-application.ts'
    );
    const base = buildStartingState(catalog);
    const layer: HerdState = {
      ...bigHerd(60),
      id: 'H-LAYER',
      speciesId: 'layer',
      manureKg: 2_000,
    };
    let state: FarmState = {
      ...base,
      clock: clockAtTick((0 * 365 + 100 - 1) * 4),
      livestock: [layer],
    };
    const registered = registerManureFacility(
      state,
      'MF-LAYER',
      'stockpile',
      5_000,
    );
    if (!registered.ok) throw new TypeError(registered.code);
    state = advanceManureStorageNight(registered.state, state.clock, 'f09');
    const emptied = {
      ...state,
      livestock: state.livestock.map((h) => ({ ...h, manureKg: 0 })),
    };
    const piled = buildCompostPile(emptied, 'MF-LAYER', 1_000, emptied.clock);
    if (!piled.ok) throw new TypeError(piled.code);
    const windrow = manureStorageFor(piled.state)?.windrows[0];
    expect(windrow?.feedstockSpeciesId).toBe('layer');
    expect(manureProfileIdForSpecies(windrow?.feedstockSpeciesId ?? '')).toBe(
      'poultry_dry_litter',
    );
  });

  test('F-10 repair restores condition and is refused at 100%', () => {
    const base = buildStartingState(catalog);
    const registered = registerManureFacility(base, 'MF-F10', 'pit', 10_000);
    if (!registered.ok) throw new TypeError(registered.code);
    const storage = manureStorageFor(registered.state);
    if (storage === undefined) throw new TypeError('missing storage');
    const worn: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: storage.facilities.map((facility) => ({
            ...facility,
            conditionPct: 50,
          })),
        },
      },
    };
    const repaired = repairManureFacility(worn, 'MF-F10', worn.clock);
    if (!repaired.ok) throw new TypeError(repaired.code);
    expect(
      repaired.state.extendedSystems?.manureStorage?.facilities[0]
        ?.conditionPct,
    ).toBe(100);
    expect(repaired.data.costCents).toBeGreaterThan(0);
    expect(repairManureFacility(repaired.state, 'MF-F10', worn.clock).ok).toBe(
      false,
    );
  });
});
