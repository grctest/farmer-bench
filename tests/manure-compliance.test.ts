import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  plantIntercrop,
  terminateIntercrop,
} from '../src/farmbench/engine/intercropping.ts';
import { OWNER_OPERATOR_BANDS } from '../src/farmbench/engine/labor.ts';
import { accountBalanceCents } from '../src/farmbench/engine/ledger.ts';
import {
  MMP_RECORD_RETENTION_YEARS,
  manureManagementStatus,
  mmpApplicable,
  mmpCadenceWindow,
  mmpConstructionPermitRequired,
} from '../src/farmbench/engine/manure-management.ts';
import {
  advanceManureStorageNight,
  buildCompostPile,
  COMPOST_CURE_LABOUR_HOURS,
  COMPOST_LABOUR_CENTS_PER_HOUR,
  COMPOST_TURN_LABOUR_HOURS,
  mmpCadenceView,
  turnCompost,
} from '../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertManureStorageState } from '../src/farmbench/engine/state/invariants-extra.ts';
import { assertManureManagementPlanState } from '../src/farmbench/engine/state/manure-invariants.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'manure-compliance-remediation';

function base(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function storageState(workedHoursToday = 0): FarmState {
  const state = base();
  return {
    ...state,
    finance: { ...state.finance, cashCents: 100_000_000 },
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        fatigue: 0,
        sleepDebt: 0,
        stress: 0,
        consecutiveWorkDays: 0,
        workedHoursToday,
      },
      manureStorage: {
        facilities: [
          {
            id: 'MF-T',
            kind: 'pit',
            capacityKg: 100_000,
            levelKg: 20_000,
            conditionPct: 100,
          },
        ],
        windrows: [],
        hauls: [],
      },
    },
  };
}

function workedToday(state: FarmState): number {
  return state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
}

function pile(state: FarmState): {
  readonly state: FarmState;
  readonly id: string;
} {
  const result = invoke('manage_manure', state, {
    action: 'pile',
    facilityId: 'MF-T',
    feedstockKg: 1_000,
  });
  expect(result.code).toBe('OK');
  return { state: result.state, id: dataOf(result)['id'] as string };
}

// @lat: [[environmental-systems#Manure storage and valorization]]
describe('manure labour: owner-hour gate and debit', () => {
  test('pile and turn charge owner hours and refuse to exceed the daily band', () => {
    const first = pile(storageState());
    expect(workedToday(first.state)).toBe(COMPOST_TURN_LABOUR_HOURS);

    const advanced: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: first.state.clock.day + 7 },
    };
    const turned = invoke('manage_manure', advanced, {
      action: 'turn',
      windrowId: first.id,
    });
    expect(turned.code).toBe('OK');
    expect(workedToday(turned.state)).toBe(COMPOST_TURN_LABOUR_HOURS * 2);
    expect(dataOf(turned)['ownerHoursCharged']).toBe(COMPOST_TURN_LABOUR_HOURS);

    const nearCap = pile(
      storageState(
        OWNER_OPERATOR_BANDS.maxHoursPerDay - COMPOST_TURN_LABOUR_HOURS,
      ),
    );
    expect(workedToday(nearCap.state)).toBe(
      OWNER_OPERATOR_BANDS.maxHoursPerDay,
    );
    const refused = invoke('manage_manure', nearCap.state, {
      action: 'turn',
      windrowId: nearCap.id,
    });
    expect(refused.code).toBe('OWNER_HOURS_EXCEEDED');
    expect(dataOf(refused)['enablingTool']).toBe('advance_one_day');
    expect(workedToday(refused.state)).toBe(
      OWNER_OPERATOR_BANDS.maxHoursPerDay,
    );
  });
});

// @lat: [[environmental-systems#Waste handling]]
describe('manure labour: cure cost posting', () => {
  test('cure posts recorded labour hours once at the published wage', () => {
    const state = storageState();
    const built = buildCompostPile(state, 'MF-T', 1_000, state.clock);
    if (!built.ok) throw new Error(built.code);
    let windrow = built.state.extendedSystems?.manureStorage?.windrows[0];
    if (windrow === undefined) throw new Error('missing windrow');
    let turned = built.state;
    for (let turn = 1; turn <= 3; turn += 1) {
      const result = turnCompost(turned, windrow.id, {
        ...state.clock,
        day: state.clock.day + turn * 7,
      });
      if (!result.ok) throw new Error(result.code);
      turned = result.state;
    }
    windrow = turned.extendedSystems?.manureStorage?.windrows[0];
    expect(windrow?.turnCount).toBe(3);

    const clock = { ...state.clock, day: state.clock.day + 70 };
    const cured = advanceManureStorageNight(turned, clock, SEED);
    const finished = cured.extendedSystems?.manureStorage?.windrows[0];
    expect(finished?.cured).toBe(true);
    expect(finished?.labourHours).toBe(
      COMPOST_TURN_LABOUR_HOURS * 3 + COMPOST_CURE_LABOUR_HOURS,
    );
    const expected = Math.round(
      (finished?.labourHours ?? 0) * COMPOST_LABOUR_CENTS_PER_HOUR,
    );
    expect(accountBalanceCents(cured.ledger, 'labor')).toBe(expected);
    expect(accountBalanceCents(cured.ledger, 'cash')).toBe(
      accountBalanceCents(turned.ledger, 'cash') - expected,
    );

    const again = advanceManureStorageNight(
      cured,
      { ...clock, day: clock.day + 1 },
      SEED,
    );
    expect(accountBalanceCents(again.ledger, 'labor')).toBe(expected);
  });
});

// @lat: [[invariants#Invariants#Sensing, water, waste, manure]]
describe('manure storage invariants', () => {
  test('named caps and feedstock reconciliation reject corrupt state', () => {
    const state = storageState();
    expect(() => assertManureStorageState(state)).not.toThrow();
    const storage = state.extendedSystems?.manureStorage;
    if (storage === undefined) throw new Error('missing storage seam');

    const overCap: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: [
            ...storage.facilities,
            ...Array.from({ length: 12 }, (_, index) => ({
              ...(storage.facilities[0] as NonNullable<
                (typeof storage.facilities)[number]
              >),
              id: `MF-${index}`,
            })),
          ],
        },
      },
    };
    expect(() => assertManureStorageState(overCap)).toThrow();

    const built = buildCompostPile(state, 'MF-T', 1_000, state.clock);
    if (!built.ok) throw new Error(built.code);
    const stored = built.state.extendedSystems?.manureStorage;
    if (stored === undefined) throw new Error('missing storage seam');
    const broken = {
      ...built.state,
      extendedSystems: {
        ...built.state.extendedSystems,
        manureStorage: {
          ...stored,
          windrows: stored.windrows.map((windrow) => ({
            ...windrow,
            lostKg: windrow.lostKg + 50,
          })),
        },
      },
    } as unknown as FarmState;
    expect(() => assertManureStorageState(broken)).toThrow();

    const unreconciled = {
      ...built.state,
      extendedSystems: {
        ...built.state.extendedSystems,
        manureStorage: {
          ...stored,
          massLedger: {
            filledKg: 1_000,
            appliedKg: 0,
            hauledKg: 0,
            windrowFeedKg: 1,
            clampLossKg: 0,
          },
        },
      },
    } as unknown as FarmState;
    expect(() => assertManureStorageState(unreconciled)).toThrow();
  });
});

// @lat: [[environmental-systems#Manure management]]
describe('MMP cadence, retention and thresholds', () => {
  const filedAt = {
    yearIndex: 0,
    day: 50,
    phase: 'night' as const,
    ticks: 199,
  };

  function planned(): FarmState {
    const state = base();
    return {
      ...state,
      clock: { ...state.clock, yearIndex: 2, day: 70, ticks: 10_000 },
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          ...(state.extendedSystems?.compliance ?? {}),
          filings: state.extendedSystems?.compliance?.filings ?? 0,
          manureFacilities: [
            {
              instanceId: 'MF-T10',
              facilityId: 'facility_beef_confinement_barn',
            },
          ],
          manureManagementPlan: {
            initialFiledAt: filedAt,
            initialFeePaid: true,
            anniversaryMonth: 3,
            anniversaryDayOfCropYear: 60,
            filings: [
              {
                id: 'MMP-T10',
                kind: 'initial',
                filedAt,
                coveredCropYearIndices: [0],
                animalUnitCapacity: 600,
                facilityInstanceIds: [],
                manureApplicationRecordIds: [],
                feeCents: 9_000,
                recordsRetainedThroughYearIndex:
                  filedAt.yearIndex + MMP_RECORD_RETENTION_YEARS,
                submissionStatus: 'simulation_recorded_unverified',
              },
            ],
          },
        },
      },
    };
  }

  test('one cadence window drives the view and uses the shared boundary helpers', () => {
    const state = planned();
    const plan = state.extendedSystems?.compliance?.manureManagementPlan;
    if (plan === undefined) throw new Error('missing plan');
    const window = mmpCadenceWindow(plan, state.clock, 30);
    expect(window.dueYears).toEqual([1, 2]);
    expect(window.overdueYears).toEqual([1]);
    const view = mmpCadenceView(state);
    expect(view.unpaidDueYears).toEqual([...window.dueYears]);
    expect(view.overdueYears).toEqual([...window.overdueYears]);
    expect(view.overduePenaltyCents).toBeGreaterThan(0);

    expect(MMP_RECORD_RETENTION_YEARS).toBe(5);
    expect(() =>
      assertManureManagementPlanState(plan, [], state.clock),
    ).not.toThrow();
    const stale = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          ...(state.extendedSystems?.compliance ?? {}),
          manureManagementPlan: {
            ...plan,
            filings: (plan.filings ?? []).map((filing) => ({
              ...filing,
              recordsRetainedThroughYearIndex:
                filing.filedAt.yearIndex + MMP_RECORD_RETENTION_YEARS + 1,
            })),
          },
        },
      },
    };
    expect(() =>
      assertManureManagementPlanState(
        stale.extendedSystems?.compliance?.manureManagementPlan,
        [],
        stale.clock,
      ),
    ).toThrow();

    expect(mmpApplicable(500)).toBe(false);
    expect(mmpApplicable(501)).toBe(true);
    expect(mmpConstructionPermitRequired(999)).toBe(false);
    expect(mmpConstructionPermitRequired(1_000)).toBe(true);
    const status = manureManagementStatus(planned(), catalog.animals);
    expect(status.mmpRequired).toBe(mmpApplicable(status.effectiveAnimalUnits));
    expect(status.constructionPermitReviewRequired).toBe(
      mmpConstructionPermitRequired(status.effectiveAnimalUnits),
    );
    expect(status.annualUpdateEnforcement).toBe('cadence_tracked');

    const filed = invoke('file_report', planned(), { report_type: 'mmp' });
    expect(filed.code).toBe('OK');
    const filing = dataOf(filed)['filing'] as {
      readonly recordsRetainedThroughYearIndex: number;
    };
    expect(filing.recordsRetainedThroughYearIndex).toBe(
      filed.state.clock.yearIndex + MMP_RECORD_RETENTION_YEARS,
    );
    expect(dataOf(filed)['annualUpdateEnforcement']).toBe('cadence_tracked');
  });
});

describe('terminate_intercrop direct mutation', () => {
  test('re-terminating a companion never banks its nitrogen credit twice', () => {
    const state = base();
    const planted = plantIntercrop(state, FIELD, 'clover', state.clock);
    if (!planted.ok) throw new Error(planted.code);
    // A companion starts as seed: grow it to its forage ceiling before testing
    // the once-per-crop-year N-credit guard.
    const grown = {
      ...planted.state,
      fields: planted.state.fields.map((field) =>
        field.id === FIELD ? { ...field, forageKgHa: 2400 } : field,
      ),
    };
    const before = grown.fields.find((field) => field.id === FIELD)?.soil
      .nitrateNitrogenKgHa;
    const clock = { ...state.clock, day: state.clock.day + 30 };
    const ended = terminateIntercrop(grown, FIELD, clock);
    expect(ended.ok).toBe(true);
    if (!ended.ok) return;
    const credited = ended.state.fields.find((field) => field.id === FIELD)
      ?.soil.nitrateNitrogenKgHa;
    expect(credited ?? 0).toBeGreaterThan(before ?? 0);
    expect(ended.state.workOrders).toEqual(grown.workOrders);
    const again = terminateIntercrop(ended.state, FIELD, clock);
    expect(again.ok).toBe(false);
    expect(
      ended.state.fields.find((field) => field.id === FIELD)?.soil
        .nitrateNitrogenKgHa,
    ).toBe(credited);
  });
});
