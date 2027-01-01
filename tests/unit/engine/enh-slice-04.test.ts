/** Regression tests for the manure/compliance slice fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { manureIncorporationTiming } from '../../../src/farmbench/engine/manure-application.ts';
import { manureManagementStatus } from '../../../src/farmbench/engine/manure-management.ts';
import {
  applyFinishedCompost,
  daysToFull,
  manureAlerts,
  manureStorageFor,
  mmpCadenceView,
  registerManureFacility,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-04]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-04';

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

function withLiquidHerd(state: FarmState, manureKg: number): FarmState {
  return {
    ...state,
    livestock: [
      ...state.livestock,
      {
        id: 'H-SLICE',
        speciesId: 'dairy_cow',
        head: 10,
        valueCents: 0,
        manureKg,
      },
    ],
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

function withStorageLevels(
  state: FarmState,
  levels: readonly number[],
): FarmState {
  const storage = manureStorageFor(state);
  if (storage === undefined) throw new TypeError('missing storage');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: {
        ...storage,
        facilities: storage.facilities.map((facility, index) => ({
          ...facility,
          levelKg: levels[index] ?? facility.levelKg,
        })),
      },
    },
  };
}

describe('enh slice 04: manure and compliance fixes', () => {
  test('exactly 500 AU falls back to the provisional winter ban', () => {
    // 100 AU of storage design capacity at the 180-day storage basis plus the
    // standard 400 AU facility lands exactly on the 500 AU threshold.
    const registered = registerManureFacility(base(), 'MF-AU', 'pit', 450_000);
    if (!registered.ok) throw new TypeError(registered.code);
    const state = withLiquidHerd(
      withFirstField(registered.state, (field) => ({
        ...field,
        distanceToWaterM: 200,
        distanceToWellM: 200,
        distanceToHouseM: 200,
        soil: { ...field.soil, temperatureC: 10 },
      })),
      5_000,
    );
    const status = manureManagementStatus(state, catalog.animals);
    expect(status.animalUnitCapacity).toBe(500);

    const result = invoke('apply_manure', state, {
      herdId: 'H-SLICE',
      fieldId: firstField(state).id,
      manureKg: 1_000,
      acres: 1,
      applicationMethod: 'immediate_incorporation',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['efficacyFactor']).toBeLessThanOrEqual(0.5);
    expect(data['winterRuleAssessment']).toMatchObject({ applicable: false });
    const warnings = (data['warnings'] as string[] | undefined) ?? [];
    expect(warnings.some((warning) => warning.startsWith('winter_ban'))).toBe(
      true,
    );

    const summer = invoke(
      'apply_manure',
      { ...state, clock: { ...state.clock, day: 200 } },
      {
        herdId: 'H-SLICE',
        fieldId: firstField(state).id,
        manureKg: 1_000,
        acres: 1,
        applicationMethod: 'immediate_incorporation',
      },
    );
    expect(summer.code).toBe('OK');
    const summerWarnings =
      (dataOf(summer)['warnings'] as string[] | undefined) ?? [];
    expect(
      summerWarnings.some((warning) => warning.startsWith('winter_')),
    ).toBe(false);
  });

  test('caller snow cover and ground state are echoed as ignored', () => {
    const state = withLiquidHerd(base(), 1_000);
    const result = invoke('apply_manure', state, {
      herdId: 'H-SLICE',
      fieldId: firstField(state).id,
      manureKg: 100,
      acres: 1,
      applicationMethod: 'immediate_incorporation',
      snow_cover_cm: 5,
      ground_frozen: true,
    });
    expect(result.code).toBe('OK');
    const ignored = dataOf(result)['ignoredArgs'] as string[] | undefined;
    expect(ignored).toEqual(
      expect.arrayContaining(['snowCoverCm', 'groundFrozen']),
    );
  });

  test('unreported incorporation time is treated as late surface manure', () => {
    const omitted = manureIncorporationTiming({
      applicationMethod: 'surface_broadcast',
    });
    expect(omitted.onTime).toBe(false);
    expect(omitted.efficacyFactor).toBeCloseTo(0.7);
    expect(omitted.warnings.length).toBeGreaterThan(0);

    const timely = manureIncorporationTiming({
      applicationMethod: 'surface_broadcast',
      hoursToIncorporation: 48,
    });
    expect(timely.onTime).toBe(true);
    expect(timely.efficacyFactor).toBe(1);
  });

  test('near-capacity storage emits both the fill and freeboard alerts', () => {
    const registered = registerManureFacility(base(), 'MF-ALERT', 'pit', 1_000);
    if (!registered.ok) throw new TypeError(registered.code);
    const nearCapacity = withStorageLevels(registered.state, [950]);
    const ids = manureAlerts(nearCapacity).map((alert) => alert.id);
    expect(ids).toContain('manure:full:MF-ALERT');
    expect(ids).toContain('manure:unsafe_freeboard:MF-ALERT');

    const low = withStorageLevels(registered.state, [100]);
    const lowIds = manureAlerts(low).map((alert) => alert.id);
    expect(lowIds).not.toContain('manure:full:MF-ALERT');
    expect(lowIds).not.toContain('manure:unsafe_freeboard:MF-ALERT');
  });

  test('days-to-full projects each facility by its own headroom share', () => {
    let state = base();
    for (const id of ['MF-PROJ-A', 'MF-PROJ-B']) {
      const registered = registerManureFacility(state, id, 'pit', 1_000);
      if (!registered.ok) throw new TypeError(registered.code);
      state = registered.state;
    }
    const uneven = withStorageLevels(state, [900, 0]);
    const nearFull = daysToFull(uneven, 'MF-PROJ-A');
    const empty = daysToFull(uneven, 'MF-PROJ-B');
    // Headroom-proportional fill means both reach capacity together; the old
    // equal-split projection made the nearly full facility fill ten times sooner.
    expect(nearFull).toBe(empty);

    const full = withStorageLevels(state, [1_000, 0]);
    expect(daysToFull(full, 'MF-PROJ-A')).toBe(0);
  });

  test('a penalized but unpaid MMP year keeps the overdue alert', () => {
    const state = base();
    const filedAt = {
      yearIndex: 0,
      day: 50,
      phase: 'night' as const,
      ticks: 199,
    };
    const planned: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 2, day: 70, phase: 'night' },
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: { facilities: [], windrows: [], hauls: [] },
        compliance: {
          ...(state.extendedSystems?.compliance ?? {}),
          filings: state.extendedSystems?.compliance?.filings ?? 0,
          manureManagementPlan: {
            initialFiledAt: filedAt,
            initialFeePaid: true,
            anniversaryMonth: 3,
            anniversaryDayOfCropYear: 60,
            filings: [
              {
                id: 'MMP-SLICE',
                kind: 'initial',
                filedAt,
                coveredCropYearIndices: [0],
                animalUnitCapacity: 600,
                facilityInstanceIds: [],
                manureApplicationRecordIds: [],
                feeCents: 9_000,
                recordsRetainedThroughYearIndex: 5,
                submissionStatus: 'simulation_recorded_unverified',
              },
            ],
          },
        },
      },
    };
    const marked: FarmState = {
      ...planned,
      programsState: {
        applications: [
          ...(planned.programsState?.applications ?? []),
          'mmp_penalized:1',
        ],
        funds: { ...(planned.programsState?.funds ?? {}) },
      },
    };

    const view = mmpCadenceView(marked);
    expect(view.overdueYears).not.toContain(1);
    expect(view.penalizedUnpaidYears).toContain(1);
    expect(view.unpaidDueYears).toContain(1);
    expect(manureAlerts(marked).map((alert) => alert.id)).toContain(
      'manure:mmp_overdue',
    );
  });

  test('file_report records a passed construction review', () => {
    const state = base();
    const first = invoke('file_report', state, {
      report_type: 'construction_review',
    });
    expect(first.code).toBe('OK');
    const applications = first.state.programsState?.applications ?? [];
    expect(applications).toContain('construction_review:0:passed');

    const again = invoke('file_report', first.state, {
      report_type: 'construction_review',
      year_index: 0,
    });
    expect(again.code).toBe('OK');
    expect(dataOf(again)['alreadyRecorded']).toBe(true);
    expect(again.state.programsState?.applications?.length).toBe(
      applications.length,
    );

    const invalid = invoke('file_report', state, {
      report_type: 'construction_review',
      year_index: -1,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });

  test('compost from an unprofiled feedstock is refused without consuming it', () => {
    const state = base();
    const field = firstField(state);
    const staged: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          facilities: [],
          hauls: [],
          windrows: [
            {
              id: 'COMPOST-SHEEP',
              facilityId: 'MF-ANY',
              builtYearIndex: state.clock.yearIndex,
              builtDay: state.clock.day - 70,
              feedstockKg: 10_000,
              turnCount: 3,
              temperatureC: 50,
              cured: true,
              lastTurnDay: state.clock.day - 10,
              feedstockSpeciesId: 'sheep',
              finishedKg: 5_500,
              lostKg: 4_500,
            },
          ],
        },
      },
    };
    const cash = staged.finance.cashCents;
    const applied = applyFinishedCompost(
      staged,
      'COMPOST-SHEEP',
      field.id,
      staged.clock,
    );
    expect(applied.ok).toBe(false);
    if (applied.ok) throw new TypeError('expected refusal');
    expect(applied.code).toBe('UNSUPPORTED');
    expect(applied.state).toBe(staged);
    expect(applied.state.finance.cashCents).toBe(cash);
    expect(manureStorageFor(applied.state)?.windrows).toHaveLength(1);
  });
});
