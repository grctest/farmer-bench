/** Regression coverage for the compost-windrow entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { sweepMmpDeadlines } from '../../../src/farmbench/engine/compliance.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  manureApplicationAnimalUnitCapacity,
  manureManagementStatus,
  manureStorageAnimalUnits,
} from '../../../src/farmbench/engine/manure-management.ts';
import {
  advanceManureStorageNight,
  applyFinishedCompost,
  buildCompostPile,
  COMPOST_APPLICATION_CENTS_PER_KG,
  COMPOST_CURE_DAYS,
  COMPOST_CURE_LABOUR_HOURS,
  COMPOST_LABOUR_CENTS_PER_HOUR,
  COMPOST_TURN_LABOUR_HOURS,
  COMPOST_TURN_LATE_FINE_CENTS,
  discardCompostWindrow,
  manureAlerts,
  manureStorageFor,
  turnCompost,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { TOOL_ARG_ALIASES } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'compost-windrow-readiness';
const FACILITY = 'MF-COMPOST';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function clockOn(day: number) {
  return clockAtTick((0 * 365 + day - 1) * 4);
}

function withFacility(
  state: FarmState,
  options: {
    readonly capacityKg?: number;
    readonly levelKg?: number;
    readonly feedstockSpeciesId?: string;
  } = {},
): FarmState {
  return {
    ...state,
    finance: { ...state.finance, cashCents: 100_000_000 },
    fields: state.fields.map((field) => ({
      ...field,
      distanceToWaterM: 200,
      distanceToWellM: 200,
      distanceToHouseM: 200,
    })),
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: {
        facilities: [
          {
            id: FACILITY,
            kind: 'stockpile',
            capacityKg: options.capacityKg ?? 100_000,
            levelKg: options.levelKg ?? 50_000,
            conditionPct: 100,
            ...(options.feedstockSpeciesId === undefined
              ? {}
              : { feedstockSpeciesId: options.feedstockSpeciesId }),
          },
        ],
        windrows: [],
        hauls: [],
      },
    },
  };
}

function curedWindrow(id: string, finishedKg: number) {
  return {
    id,
    facilityId: FACILITY,
    builtYearIndex: 0,
    builtDay: 10,
    feedstockKg: Math.max(1, Math.round(finishedKg / 0.55)),
    turnCount: 3,
    temperatureC: 50,
    cured: true,
    lastTurnDay: 10,
    lastTurnYearIndex: 0,
    feedstockSpeciesId: 'dairy_cow',
    finishedKg,
    lostKg: Math.max(1, Math.round(finishedKg / 0.55)) - finishedKg,
  };
}

function withWindrows(
  state: FarmState,
  windrows: readonly ReturnType<typeof curedWindrow>[],
): FarmState {
  const storage = manureStorageFor(state);
  if (storage === undefined) throw new TypeError('missing storage');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: { ...storage, windrows },
    },
  };
}

function herd(speciesId: string, head: number, manureKg: number): HerdState {
  return {
    id: 'H-EXTRA',
    speciesId,
    head,
    valueCents: 1_000,
    feedReserveKg: 0,
    feedReserveValueCents: 0,
    waterReserveL: 0,
    healthPct: 100,
    productUnits: 0,
    manureKg,
    housing: 'confined',
  };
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

describe('compost windrow readiness fixes', () => {
  test('CW-01 sheep feedstock resolves to a profile and applies', () => {
    const state = withFacility(baseState(), { feedstockSpeciesId: 'sheep' });
    const built = buildCompostPile(state, FACILITY, 500, state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError(built.code);
    const ready = withWindrows(built.state, [
      { ...curedWindrow(built.data.id, 275), feedstockSpeciesId: 'sheep' },
    ]);
    const field = ready.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const applied = applyFinishedCompost(
      ready,
      built.data.id,
      field.id,
      ready.clock,
    );
    expect(applied.ok).toBe(true);
  });

  test('CW-01 unknown feedstock is refused at build and a windrow can be discarded', () => {
    const state = withFacility(baseState(), {
      feedstockSpeciesId: 'unicorn',
    });
    const built = buildCompostPile(state, FACILITY, 100, state.clock);
    expect(built.ok).toBe(false);
    if (!built.ok) expect(built.code).toBe('UNSUPPORTED_SPECIES');
    expect(manureStorageFor(built.state)?.windrows ?? []).toHaveLength(0);

    const withOne = withWindrows(state, [curedWindrow('COMPOST-DISCARD', 100)]);
    const discarded = discardCompostWindrow(withOne, 'COMPOST-DISCARD');
    expect(discarded.ok).toBe(true);
    expect(manureStorageFor(discarded.state)?.windrows).toHaveLength(0);
  });

  test('CW-02 disposing a facility with a windrow is refused as a precondition', () => {
    const state = withWindrows(withFacility(baseState(), { levelKg: 0 }), [
      curedWindrow('COMPOST-LIVE', 100),
    ]);
    const refused = invoke('manage_manure', state, {
      action: 'dispose',
      facilityId: FACILITY,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    const data = refused.data as {
      enablingTool?: string;
      enablingArgs?: { action?: string; windrowId?: string };
    };
    expect(data.enablingTool).toBe('manage_manure');
    expect(data.enablingArgs?.action).toBe('apply');
    expect(data.enablingArgs?.windrowId).toBe('COMPOST-LIVE');
    expect(manureStorageFor(refused.state)?.facilities).toHaveLength(1);

    const emptied = withWindrows(withFacility(baseState(), { levelKg: 0 }), []);
    const disposed = invoke('manage_manure', emptied, {
      action: 'dispose',
      facilityId: FACILITY,
    });
    expect(disposed.code).toBe('OK');
    expect(manureStorageFor(disposed.state)?.facilities).toHaveLength(0);
  });

  test('CW-03 a second same-day compost application is refused without consuming the windrow', () => {
    const state = withWindrows(withFacility(baseState()), [
      curedWindrow('COMPOST-ONE', 550),
      curedWindrow('COMPOST-TWO', 550),
    ]);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const first = applyFinishedCompost(
      state,
      'COMPOST-ONE',
      field.id,
      state.clock,
    );
    expect(first.ok).toBe(true);
    const second = applyFinishedCompost(
      first.state,
      'COMPOST-TWO',
      field.id,
      first.state.clock,
    );
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe('PRECONDITION_FAILED');
    expect(manureStorageFor(second.state)?.windrows).toHaveLength(1);
    expect(second.state.fields[0]?.soil).toEqual(first.state.fields[0]?.soil);
  });

  test('CW-04 a missed turn carries a dated deadline and posts one fine per window', () => {
    const windrow = {
      ...curedWindrow('COMPOST-LATE', 550),
      turnCount: 0,
      cured: false,
      builtDay: 1,
      lastTurnDay: 1,
    };
    const day8 = withWindrows(
      { ...withFacility(baseState()), clock: clockOn(8) },
      [windrow],
    );
    const alert = manureAlerts(day8).find(
      (item) => item.id === 'manure:turn_due:COMPOST-LATE',
    );
    expect(alert).toBeDefined();
    expect(alert?.deadlineDay).toBe(8);
    expect(alert?.enablingTool).toBe('manage_manure');

    const day9 = {
      ...day8,
      clock: clockOn(9),
    };
    const first = advanceManureStorageNight(day9, day9.clock, SEED);
    expect(
      accountBalanceCents(first.ledger, 'fines') -
        accountBalanceCents(day9.ledger, 'fines'),
    ).toBe(COMPOST_TURN_LATE_FINE_CENTS);
    expect(
      first.notices.filter((notice) => notice.code === 'MANURE_TURN_LATE'),
    ).toHaveLength(1);
    const second = advanceManureStorageNight(
      { ...first, clock: clockOn(10) },
      clockOn(10),
      SEED,
    );
    expect(
      second.notices.filter((notice) => notice.code === 'MANURE_TURN_LATE'),
    ).toHaveLength(1);

    const turned = withWindrows(
      { ...withFacility(baseState()), clock: clockOn(9) },
      [
        {
          ...windrow,
          turnCount: 1,
          lastTurnDay: 8,
          lastTurnYearIndex: 0,
        },
      ],
    );
    const turnedAfter = advanceManureStorageNight(turned, turned.clock, SEED);
    expect(
      turnedAfter.notices.filter(
        (notice) => notice.code === 'MANURE_TURN_LATE',
      ),
    ).toHaveLength(0);
  });

  test('CW-05 compost and raw manure share one animal-unit authority', () => {
    const storageOnly = withFacility(baseState(), {
      capacityKg: 5_000,
      levelKg: 1_000,
    });
    const catalogAu = manureApplicationAnimalUnitCapacity(
      storageOnly,
      catalog.animals,
    );
    expect(catalogAu).toBe(
      manureManagementStatus(storageOnly, catalog.animals).animalUnitCapacity,
    );
    expect(catalogAu).toBeGreaterThan(manureStorageAnimalUnits(storageOnly));
  });

  test('CW-06 compost cost scales with applied mass and records it', () => {
    const small = withWindrows(withFacility(baseState()), [
      curedWindrow('COMPOST-S', 100),
    ]);
    const large = withWindrows(withFacility(baseState()), [
      curedWindrow('COMPOST-L', 5_000),
    ]);
    const smallField = small.fields[0];
    const largeField = large.fields[0];
    if (smallField === undefined || largeField === undefined) {
      throw new TypeError('missing field');
    }
    const smallResult = applyFinishedCompost(
      small,
      'COMPOST-S',
      smallField.id,
      small.clock,
    );
    const largeResult = applyFinishedCompost(
      large,
      'COMPOST-L',
      largeField.id,
      large.clock,
    );
    expect(smallResult.ok).toBe(true);
    expect(largeResult.ok).toBe(true);
    if (!smallResult.ok || !largeResult.ok) throw new TypeError('apply failed');
    expect(smallResult.data.costCents).toBe(
      100 * COMPOST_APPLICATION_CENTS_PER_KG,
    );
    expect(largeResult.data.costCents).toBe(
      5_000 * COMPOST_APPLICATION_CENTS_PER_KG,
    );
    expect(largeResult.data.costCents).toBeGreaterThan(
      smallResult.data.costCents,
    );
    const record = largeResult.state.fields[0]?.amendments?.[0];
    expect(record?.appliedKg).toBe(5_000);
    expect(record?.nitrogenCreditKgHa).toBe(0);
  });

  test('CW-07 turns cap at three and the cure cash charge is cure labour only', () => {
    let state = withFacility(baseState(), { levelKg: 10_000 });
    state = {
      ...state,
      clock: clockOn(1),
      livestock: [herd('dairy_cow', 1, 10_000)],
    };
    const built = buildCompostPile(state, FACILITY, 1_000, state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError(built.code);
    let turned = built.state;
    for (let index = 1; index <= 3; index += 1) {
      const clock = clockOn(1 + index * 7);
      const result = turnCompost(turned, built.data.id, clock);
      expect(result.ok).toBe(true);
      if (!result.ok) throw new TypeError(result.code);
      turned = result.state;
    }
    const fourth = turnCompost(turned, built.data.id, clockOn(30));
    expect(fourth.ok).toBe(false);
    if (!fourth.ok) expect(fourth.code).toBe('PREREQUISITE');

    const cureClock = clockOn(80);
    const before = accountBalanceCents(turned.ledger, 'labor');
    const cured = advanceManureStorageNight(turned, cureClock, SEED);
    const expectedCure = Math.round(
      COMPOST_CURE_LABOUR_HOURS * COMPOST_LABOUR_CENTS_PER_HOUR,
    );
    expect(accountBalanceCents(cured.ledger, 'labor') - before).toBe(
      expectedCure,
    );
    const finished = manureStorageFor(cured)?.windrows[0];
    expect(finished?.labourHours).toBe(
      COMPOST_TURN_LABOUR_HOURS * 3 + COMPOST_CURE_LABOUR_HOURS,
    );
  });

  test('CW-08 an unfiled initial MMP posts one late penalty after the deadline', () => {
    const withFacilityState = withFacility(baseState(), {
      capacityKg: 15_000,
      levelKg: 1_000,
    });
    const state: FarmState = {
      ...withFacilityState,
      extendedSystems: {
        ...withFacilityState.extendedSystems,
        compliance: {
          ...withFacilityState.extendedSystems?.compliance,
          manureFacilities: [
            {
              instanceId: 'MF-DAIRY',
              facilityId: 'facility_dairy_freestall_large',
            },
          ],
        },
      },
    };
    const day90 = { ...state, clock: clockOn(91) };
    const first = sweepMmpDeadlines(day90, day90.clock, catalog.animals);
    expect(
      first.notices.filter(
        (notice) => notice.code === 'MMP_INITIAL_FILING_OVERDUE',
      ),
    ).toHaveLength(1);
    expect(accountBalanceCents(first.ledger, 'fines')).toBeGreaterThan(
      accountBalanceCents(state.ledger, 'fines'),
    );
    const second = sweepMmpDeadlines(first, first.clock, catalog.animals);
    expect(
      second.notices.filter(
        (notice) => notice.code === 'MMP_INITIAL_FILING_OVERDUE',
      ),
    ).toHaveLength(1);
  });

  test('CW-09 spreading compost requires an owned fertilize-capable spreader', () => {
    const state = withWindrows(withFacility(baseState()), [
      curedWindrow('COMPOST-SPREAD', 550),
    ]);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const refused = invoke('manage_manure', state, {
      action: 'apply',
      windrowId: 'COMPOST-SPREAD',
      fieldId: field.id,
    });
    expect(refused.code).toBe('INSUFFICIENT_CAPACITY');
    expect(manureStorageFor(refused.state)?.windrows).toHaveLength(1);

    const equipped: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [
          ...state.machinery.machines,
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
    };
    const applied = invoke('manage_manure', equipped, {
      action: 'apply',
      windrowId: 'COMPOST-SPREAD',
      fieldId: field.id,
    });
    expect(applied.code).toBe('OK');
  });

  test('CW-10 snake_case windrow_id is aliased to windrowId', () => {
    expect(TOOL_ARG_ALIASES['windrow_id']).toBe('windrowId');
    expect(TOOL_ARG_ALIASES['capacity_kg']).toBe('capacityKg');
    expect(TOOL_ARG_ALIASES['feedstock_kg']).toBe('feedstockKg');
  });

  test('CW-11 status exposes finished mass, age and cure target', () => {
    const state = withWindrows(
      { ...withFacility(baseState()), clock: clockOn(100) },
      [
        {
          ...curedWindrow('COMPOST-STATUS', 550),
          cured: false,
          builtDay: 30,
          builtYearIndex: 0,
          turnCount: 1,
        },
      ],
    );
    const status = invoke('manage_manure', state, { action: 'status' });
    expect(status.code).toBe('OK');
    const data = status.data as {
      windrows: {
        id: string;
        finishedKg: number;
        ageDays: number;
        cureTargetDays: number;
        curedOnDay: number | null;
      }[];
    };
    const row = data.windrows.find((item) => item.id === 'COMPOST-STATUS');
    expect(row?.finishedKg).toBe(550);
    expect(row?.ageDays).toBe(70);
    expect(row?.cureTargetDays).toBe(COMPOST_CURE_DAYS);
    expect(row?.curedOnDay).toBeNull();
  });

  test('CW-12 get_mmp_status facilities list registered storage with its AU', () => {
    const state = withFacility(baseState(), {
      capacityKg: 15_000,
      levelKg: 0,
    });
    const status = invoke('get_mmp_status', state, {});
    expect(status.code).toBe('OK');
    const facilities = (
      status.data as {
        facilities: {
          facilityId: string;
          storageKind?: string;
          contributingAu: number;
        }[];
      }
    ).facilities;
    const row = facilities.find((item) => item.facilityId === FACILITY);
    expect(row).toBeDefined();
    expect(row?.storageKind).toBe('stockpile');
    expect(row?.contributingAu).toBeGreaterThan(0);
  });
});
