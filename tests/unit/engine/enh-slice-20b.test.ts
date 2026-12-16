/** Owned-slice round-2 regressions: scheduled grant payments, disaster-aid
 * filings, power export meters, manure overflow marks, land enrollments and
 * program fund state. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { recordAidFiling } from '../../../src/farmbench/engine/disaster-aid.ts';
import type { PowerState } from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertAidFilings,
  assertLandEnterpriseState,
  assertLeverageState,
  assertManureStorageState,
  assertProgramsState,
  assertScheduledItems,
} from '../../../src/farmbench/engine/state/invariants-extra.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-20b]]
const catalog = await loadCatalogBundle();

function opening(): FarmState {
  return buildStartingState(catalog);
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('opening has no field');
  return field;
}

describe('scheduled grant payments', () => {
  function grant(
    overrides: Partial<ScheduledItemState> = {},
  ): ScheduledItemState {
    return {
      id: 'GRANT-TEST-1',
      dueDay: 30,
      dueYearIndex: 0,
      kind: 'grant_payment',
      amountCents: 500,
      productId: 'crp',
      quantity: 10,
      unit: 'acre',
      ...overrides,
    };
  }

  function withScheduled(item: ScheduledItemState): FarmState {
    const state = opening();
    return { ...state, scheduled: [...state.scheduled, item] };
  }

  test('a well-formed grant payment passes', () => {
    expect(() => assertScheduledItems(withScheduled(grant()))).not.toThrow();
  });

  test('a grant payment outside the calendar is rejected', () => {
    expect(() =>
      assertScheduledItems(withScheduled(grant({ dueDay: 400 }))),
    ).toThrow(/grant payment/);
    expect(() =>
      assertScheduledItems(withScheduled(grant({ dueYearIndex: -1 }))),
    ).toThrow(/grant payment/);
  });

  test('a grant payment without a positive amount or product is rejected', () => {
    expect(() =>
      assertScheduledItems(withScheduled(grant({ amountCents: 0 }))),
    ).toThrow(/grant payment/);
    expect(() =>
      assertScheduledItems(withScheduled(grant({ productId: '' }))),
    ).toThrow(/grant payment/);
  });
});

const FILING = {
  eventId: 'drought',
  yearIndex: 0,
  lossDay: 5,
  filedDay: 1,
  acres: 10,
  documents: ['feed_inventory', 'pasture_records', 'loss_evidence'],
} as const;

type AidFilingSeam = {
  readonly aidFilings?: readonly {
    readonly eventId: string;
    readonly yearIndex: number;
    readonly lossDay: number;
    readonly filedDay?: number;
    readonly acres: number;
    readonly documents: readonly string[];
  }[];
};

function withAidFilings(
  state: FarmState,
  filings: AidFilingSeam['aidFilings'],
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      aidFilings: filings,
    } as FarmState['extendedSystems'],
  } as FarmState;
}

describe('disaster-aid filings', () => {
  test('a filing written by the aid seam passes the hub', () => {
    const state = recordAidFiling(opening(), FILING);
    expect(() => assertAidFilings(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('a duplicate event and year is rejected', () => {
    const state = withAidFilings(opening(), [FILING, FILING]);
    expect(() => assertAidFilings(state)).toThrow(/aid filing/);
    expect(() => assertStateInvariants(state)).toThrow(/aid filing/);
  });

  test('a filing with a non-positive acreage is rejected', () => {
    const state = withAidFilings(opening(), [{ ...FILING, acres: 0 }]);
    expect(() => assertAidFilings(state)).toThrow(/aid filing/);
  });

  test('a filing with an unknown document or future year is rejected', () => {
    expect(() =>
      assertAidFilings(
        withAidFilings(opening(), [{ ...FILING, documents: ['forged'] }]),
      ),
    ).toThrow(/aid filing/);
    expect(() =>
      assertAidFilings(
        withAidFilings(opening(), [{ ...FILING, yearIndex: 1 }]),
      ),
    ).toThrow(/aid filing/);
  });
});

function withPower(overrides: Partial<PowerState>): FarmState {
  const state = opening();
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp: true,
        generatorKw: 0,
        generatorFuelL: 0,
        autoTransfer: false,
        outageDaysRemaining: 0,
        ...overrides,
      },
    },
  };
}

const SETTLED_POWER: Partial<PowerState> = {
  exportMeterKwh: 10,
  exportedKwh: 5,
  exportCreditCents: 80,
  exportCreditTotalCents: 80,
  lastExportYearIndex: 0,
  lastExportDay: 10,
  exportCreditSequence: 2,
  lastExportSequence: 1,
};

function settledPower(overrides: Partial<PowerState> = {}): FarmState {
  return withPower({ ...SETTLED_POWER, ...overrides });
}

describe('power export meter', () => {
  test('a normal settled meter passes', () => {
    expect(() => assertLeverageState(settledPower())).not.toThrow();
  });

  test('a negative or non-finite meter reading is rejected', () => {
    expect(() =>
      assertLeverageState(settledPower({ exportMeterKwh: -1 })),
    ).toThrow(/power seam/);
    expect(() =>
      assertLeverageState(settledPower({ exportedKwh: Number.NaN })),
    ).toThrow(/power seam/);
  });

  test('a consumed sequence ahead of the credit sequence is rejected', () => {
    expect(() =>
      assertLeverageState(
        settledPower({ exportCreditSequence: 1, lastExportSequence: 2 }),
      ),
    ).toThrow(/power seam/);
  });

  test('an incomplete or out-of-range export date is rejected', () => {
    expect(() =>
      assertLeverageState(settledPower({})),
    ).toThrow(/power seam/);
    expect(() =>
      assertLeverageState(settledPower({ lastExportDay: 366 })),
    ).toThrow(/power seam/);
  });
});

describe('manure overflow marks', () => {
  const FACILITY = {
    id: 'PIT-TEST-1',
    kind: 'pit' as const,
    capacityKg: 1_000,
    levelKg: 10,
    conditionPct: 100,
  };

  function withManureStorage(marks: readonly string[]): FarmState {
    const state = opening();
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: { facilities: [FACILITY], windrows: [], hauls: [] },
        manureOverflowMarks: marks,
      },
    };
  }

  test('a mark naming a live facility passes', () => {
    expect(() =>
      assertManureStorageState(withManureStorage([FACILITY.id])),
    ).not.toThrow();
  });

  test('a mark naming an unknown facility is rejected', () => {
    expect(() =>
      assertManureStorageState(withManureStorage(['PIT-GHOST-9'])),
    ).toThrow(/overflow marks/);
  });

  test('a duplicated mark is rejected', () => {
    expect(() =>
      assertManureStorageState(withManureStorage([FACILITY.id, FACILITY.id])),
    ).toThrow(/overflow marks/);
  });
});

describe('land enterprise enrollments', () => {
  function withEnrollments(
    enrollments: readonly {
      id: string;
      fieldId: string;
      acres: number;
      expiresYearIndex: number;
    }[],
  ): FarmState {
    const state = opening();
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        landEnterprises: {
          enrollments: enrollments.map((entry) => ({
            ...entry,
            kind: 'conservation_easement' as const,
            enrolledYearIndex: 0,
            enrolledDay: 1,
            annualPaymentCents: 100,
            duties: [],
          })),
        },
      },
    };
  }

  test('a valid single enrollment passes', () => {
    const field = firstField(opening());
    expect(() =>
      assertLandEnterpriseState(
        withEnrollments([
          {
            id: 'LAND-TEST-1',
            fieldId: field.id,
            acres: field.acres,
            expiresYearIndex: 0,
          },
        ]),
      ),
    ).not.toThrow();
  });

  test('an enrollment above field acreage is rejected', () => {
    const field = firstField(opening());
    expect(() =>
      assertLandEnterpriseState(
        withEnrollments([
          {
            id: 'LAND-TEST-1',
            fieldId: field.id,
            acres: field.acres + 1,
            expiresYearIndex: 0,
          },
        ]),
      ),
    ).toThrow(/land enrollment/);
  });

  test('two active enrollments on one field are rejected', () => {
    const field = firstField(opening());
    expect(() =>
      assertLandEnterpriseState(
        withEnrollments([
          {
            id: 'LAND-TEST-1',
            fieldId: field.id,
            acres: 1,
            expiresYearIndex: 0,
          },
          {
            id: 'LAND-TEST-2',
            fieldId: field.id,
            acres: 1,
            expiresYearIndex: 0,
          },
        ]),
      ),
    ).toThrow(/duplicates an active field/);
  });
});

describe('program application and fund state', () => {
  test('a well-formed program state passes', () => {
    const state: FarmState = {
      ...opening(),
      programsState: {
        applications: ['crp:P-1'],
        funds: { 'crp_paid:0': 1, cropshare_X_bonusSharePct: 33.5 },
      },
    };
    expect(() => assertProgramsState(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('a duplicated application key is rejected', () => {
    const state: FarmState = {
      ...opening(),
      programsState: { applications: ['crp:P-1', 'crp:P-1'], funds: {} },
    };
    expect(() => assertProgramsState(state)).toThrow(/program application/);
    expect(() => assertStateInvariants(state)).toThrow(/program application/);
  });

  test('a negative or non-finite fund value is rejected', () => {
    for (const funds of [
      { 'crp_paid:0': -1 },
      { emergency_micro_seq: Number.NaN },
    ]) {
      const state: FarmState = {
        ...opening(),
        programsState: { applications: [], funds },
      };
      expect(() => assertProgramsState(state)).toThrow(/program fund/);
    }
  });

  test('an empty CRP parcel suffix is rejected', () => {
    const state: FarmState = {
      ...opening(),
      programsState: { applications: ['crp:'], funds: {} },
    };
    expect(() => assertProgramsState(state)).toThrow(/program application/);
  });
});
