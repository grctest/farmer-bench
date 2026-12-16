/** Regression tests for the second manure/compliance slice pass. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  manureManagementStatus,
  syntheticNmpThresholdEnforcementStatus,
} from '../../../src/farmbench/engine/manure-management.ts';
import {
  applyFinishedCompost,
  buildCompostPile,
  haulManure,
  manureStorageFor,
  turnCompost,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertManureStorageMassConservation,
} from '../../../src/farmbench/engine/state/manure-invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-04b]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-04b';
const FACILITY = 'MF-R2';

function base(): FarmState {
  return buildStartingState(catalog);
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return field;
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

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function facilityLevel(state: FarmState): number {
  return manureStorageFor(state)?.facilities[0]?.levelKg ?? 0;
}

interface StorageOptions {
  readonly levelKg?: number;
  readonly capacityKg?: number;
  readonly windrowSpeciesId?: string;
  readonly finishedKg?: number;
}

function withStorage(
  state: FarmState,
  options: StorageOptions = {},
): FarmState {
  const levelKg = options.levelKg ?? 0;
  const capacityKg = options.capacityKg ?? 500_000;
  const speciesId = options.windrowSpeciesId;
  const windrow =
    speciesId === undefined
      ? undefined
      : {
          id: 'COMPOST-R2',
          facilityId: FACILITY,
          builtYearIndex: state.clock.yearIndex,
          builtDay: Math.max(1, state.clock.day - 70),
          feedstockKg: 10_000,
          turnCount: 3,
          temperatureC: 50,
          cured: true,
          lastTurnDay: Math.max(1, state.clock.day - 10),
          lastTurnYearIndex: state.clock.yearIndex,
          feedstockSpeciesId: speciesId,
          finishedKg: options.finishedKg ?? 5_500,
          lostKg: 10_000 - (options.finishedKg ?? 5_500),
        };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: {
        facilities: [
          {
            id: FACILITY,
            kind: 'lagoon',
            capacityKg,
            levelKg,
            conditionPct: 100,
          },
        ],
        windrows: windrow === undefined ? [] : [windrow],
        hauls: [],
        massLedger: {
          filledKg: levelKg + (windrow === undefined ? 0 : 10_000),
          appliedKg: 0,
          hauledKg: 0,
          windrowFeedKg: windrow === undefined ? 0 : 10_000,
          clampLossKg: 0,
        },
      },
    },
  };
}

function withFirstField(
  state: FarmState,
  patch: (field: FarmState['fields'][number]) => FarmState['fields'][number],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 ? patch(field) : field,
    ),
  };
}

describe('enh slice 04b: manure storage mass authority', () => {
  test('stored mass can be hauled and composted after the herd is gone', () => {
    const noHerd: FarmState = { ...base(), livestock: [] };
    const stored = withStorage(noHerd, { levelKg: 1_000 });

    const hauled = haulManure(
      stored,
      FACILITY,
      250,
      0,
      stored.clock,
      false,
    );
    expect(hauled.ok).toBe(true);
    if (!hauled.ok) throw new TypeError(hauled.code);
    expect(facilityLevel(hauled.state)).toBe(750);
    expect(manureStorageFor(hauled.state)?.massLedger?.hauledKg).toBe(250);
    expect(() =>
      assertManureStorageMassConservation(hauled.state),
    ).not.toThrow();

    const piled = buildCompostPile(
      stored,
      FACILITY,
      200,
      stored.clock,
    );
    expect(piled.ok).toBe(true);
    if (!piled.ok) throw new TypeError(piled.code);
    expect(facilityLevel(piled.state)).toBe(800);
    expect(manureStorageFor(piled.state)?.windrows).toHaveLength(1);
    expect(() =>
      assertManureStorageMassConservation(piled.state),
    ).not.toThrow();

    const tooMuch = haulManure(
      stored,
      FACILITY,
      1_001,
      0,
      stored.clock,
      false,
    );
    expect(tooMuch.ok).toBe(false);
    expect(tooMuch.ok ? null : tooMuch.code).toBe('INSUFFICIENT_INVENTORY');
  });
});

describe('enh slice 04b: compost turn interval', () => {
  test('a windrow built in a later year still waits seven days for its first turn', () => {
    const state = withStorage(base(), { levelKg: 1_000 });
    const clock = { ...state.clock, yearIndex: 1, day: 100 };
    const built = buildCompostPile(state, FACILITY, 100, clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError(built.code);
    const windrowId = built.data.id;

    const sameDay = turnCompost(built.state, windrowId, clock);
    expect(sameDay.ok).toBe(false);
    expect(sameDay.ok ? null : sameDay.code).toBe('PREREQUISITE');

    const afterWeek = turnCompost(built.state, windrowId, {
      ...clock,
      day: clock.day + 7,
    });
    expect(afterWeek.ok).toBe(true);
  });
});

describe('enh slice 04b: compost gate parity', () => {
  test('unknown field distances are penalised like apply_manure', () => {
    const state = withFirstField(
      withStorage(base(), { windrowSpeciesId: 'dairy_cow' }),
      (field) =>
        Object.fromEntries(
          Object.entries(field).filter(
            ([key]) =>
              key !== 'distanceToWaterM' &&
              key !== 'distanceToWellM' &&
              key !== 'distanceToHouseM',
          ),
        ) as unknown as FarmState['fields'][number],
    );
    const clock = { ...state.clock, day: 200 };
    const result = applyFinishedCompost(
      state,
      'COMPOST-R2',
      firstField(state).id,
      clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    expect(result.data.efficacyFactor).toBe(0.5);
    const violations =
      result.state.extendedSystems?.compliance?.violations ?? [];
    expect(violations.some((row) => row.kind === 'manure_runoff')).toBe(true);
  });

  test('known compliant distances keep full efficacy', () => {
    const state = withFirstField(
      withStorage(base(), { windrowSpeciesId: 'dairy_cow' }),
      (field) => ({
        ...field,
        distanceToWaterM: 200,
        distanceToWellM: 200,
        distanceToHouseM: 200,
        soil: { ...field.soil, temperatureC: 10 },
      }),
    );
    const result = applyFinishedCompost(
      state,
      'COMPOST-R2',
      firstField(state).id,
      { ...state.clock, day: 200 },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    expect(result.data.efficacyFactor).toBe(1);
  });

  test('field mitigation state is forwarded to the setback check', () => {
    const mitigated = withFirstField(
      withStorage(base(), { windrowSpeciesId: 'dairy_cow' }),
      (field) => ({
        ...field,
        distanceToWaterM: 30,
        distanceToWellM: 200,
        distanceToHouseM: 200,
        waterClass: 'high_quality' as const,
        incorporatedWithin24hSameDate: true,
        soil: { ...field.soil, temperatureC: 10 },
      }),
    );
    const unmitigated: FarmState = withFirstField(mitigated, (field) => ({
      ...field,
      incorporatedWithin24hSameDate: false,
    }));
    const clock = { ...mitigated.clock, day: 200 };

    const withMitigation = applyFinishedCompost(
      mitigated,
      'COMPOST-R2',
      firstField(mitigated).id,
      clock,
    );
    const withoutMitigation = applyFinishedCompost(
      unmitigated,
      'COMPOST-R2',
      firstField(unmitigated).id,
      clock,
    );
    expect(withMitigation.ok).toBe(true);
    expect(withoutMitigation.ok).toBe(true);
    if (!withMitigation.ok || !withoutMitigation.ok) {
      throw new TypeError('compost apply failed');
    }
    expect(withMitigation.data.efficacyFactor).toBe(1);
    expect(withoutMitigation.data.efficacyFactor).toBe(0.5);
  });
});

describe('enh slice 04b: field-local compost weather', () => {
  function warmFrozenWindowDay(state: FarmState): {
    readonly day: number;
    readonly tMinC: number;
  } {
    const field = firstField(state);
    const days = [
      ...Array.from({ length: 28 }, (_, index) => 338 + index),
      ...Array.from({ length: 32 }, (_, index) => index + 1),
    ];
    for (const day of days) {
      const weather = weatherForField({
        seed: SEED,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: state.clock.yearIndex,
        day,
        fieldId: field.id,
        profile: fieldWeatherProfileForField(field),
      });
      if (weather.tMinC > 1) return { day, tMinC: weather.tMinC };
    }
    throw new TypeError('no warm day inside the frozen-ground window');
  }

  test('a frost pocket can make compost prohibited when the region is warm', () => {
    // Pin a compliant opening: the "neutral" field must only differ from the
    // frost-pocket field by its microclimate, not by an inherited setback
    // breach (opening house/water distances can be inside the minimums).
    const neutral = withFirstField(
      withStorage(base(), { windrowSpeciesId: 'dairy_cow' }),
      (field) => ({
        ...field,
        distanceToWaterM: 200,
        distanceToWellM: 200,
        distanceToHouseM: 200,
        waterClass: 'ordinary' as const,
        microclimate: {},
        soil: { ...field.soil, temperatureC: 10 },
      }),
    );
    const warm = warmFrozenWindowDay(neutral);
    const pocket = withFirstField(neutral, (field) => ({
      ...field,
      microclimate: { frostPocketOffsetC: -(warm.tMinC + 5) },
    }));
    const clock = { ...neutral.clock, day: warm.day };

    const neutralResult = applyFinishedCompost(
      neutral,
      'COMPOST-R2',
      firstField(neutral).id,
      clock,
      SEED,
    );
    const pocketResult = applyFinishedCompost(
      pocket,
      'COMPOST-R2',
      firstField(pocket).id,
      clock,
      SEED,
    );
    expect(neutralResult.ok).toBe(true);
    expect(pocketResult.ok).toBe(true);
    if (!neutralResult.ok || !pocketResult.ok) {
      throw new TypeError('compost apply failed');
    }
    expect(neutralResult.data.efficacyFactor).toBe(1);
    expect(pocketResult.data.efficacyFactor).toBe(0.5);
  });
});

describe('enh slice 04b: manure management status', () => {
  test('the synthetic-NMP enforcement wrapper is the reader', () => {
    const status = manureManagementStatus(base(), catalog.animals);
    expect(status.syntheticNThresholdEnforcement).toBe(
      syntheticNmpThresholdEnforcementStatus(),
    );
    expect(status.syntheticNThresholdEnforcement).toBe('disabled');
  });

  test('an unknown housing facility is skipped with a warning', () => {
    const state: FarmState = {
      ...base(),
      housings: [
        {
          id: 'HSG-UNKNOWN',
          kind: 'pen',
          capacityHead: 10,
          condition: 100,
          facilityId: 'MF-DOES-NOT-EXIST',
        },
      ],
    };
    const status = manureManagementStatus(state, catalog.animals);
    expect(status.facilityWarnings).toContain(
      'unknown_manure_facility:MF-DOES-NOT-EXIST',
    );
    expect(
      manureManagementStatus(base(), catalog.animals).facilityWarnings,
    ).toHaveLength(0);
  });
});

describe('enh slice 04b: labour compliance status', () => {
  test('charged unfiled penalties and markers are visible in status', () => {
    const state: FarmState = {
      ...base(),
      programsState: {
        applications: ['labour_filing_unfiled:0:minimum_wage_report'],
        funds: {},
      },
      extendedSystems: {
        ...base().extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [],
          obligations: [
            {
              filingId: 'minimum_wage_report',
              yearIndex: 0,
              dueDay: 120,
              chargedCents: 2_000,
            },
          ],
        },
      },
    };
    const result = invoke('get_labour_compliance_status', state, {});
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['unfiledMarkers']).toEqual([
      'labour_filing_unfiled:0:minimum_wage_report',
    ]);
    expect(data['chargedUnfiledPenaltyCents']).toBe(2_000);
    expect(data['obligations']).toHaveLength(1);
  });
});
