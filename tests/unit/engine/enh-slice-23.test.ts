/**
 * Batch slice 23: scouting moisture readout, consultation duplicate windows,
 * advisor standing authority, and information-value pricing.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advisorAdvice } from '../../../src/farmbench/engine/advisories.ts';
import {
  consultationsFor,
  DUPLICATE_BRIEF_WINDOW_DAYS,
  requestConsultation,
} from '../../../src/farmbench/engine/consultation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  scoutingTruth,
  soilWaterIndexFromState,
} from '../../../src/farmbench/engine/scouting.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-23]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-23';
const BRIEF = 'Diagnose the yellowing patch in the north quarter in detail';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

interface ScoutingPriceRow {
  readonly fieldId: string;
  readonly costCentsPerVisit: number;
}

interface IntervalCoverage {
  readonly verifiedIntervals: number;
  readonly insideCount: number;
  readonly coverage: number | null;
}

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function scoutingPrices(result: ToolResult): readonly ScoutingPriceRow[] {
  const pricing = dataOf(result)['pricing'] as
    | { scouting?: readonly ScoutingPriceRow[] }
    | undefined;
  return pricing?.scouting ?? [];
}

function booked(
  state: FarmState,
  specialistId: string,
  topic: string,
  brief: string,
): FarmState {
  const result = requestConsultation(
    state,
    specialistId,
    topic,
    brief,
    state.clock,
  );
  if (!result.ok) throw new TypeError(`booking failed: ${result.code}`);
  return result.state;
}

function atDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

describe('scouting moisture readout', () => {
  test('soilWaterIndex tracks water content, not organic matter', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const half = {
      ...field,
      soil: {
        ...field.soil,
        waterMm: field.soil.fieldCapacityMm / 2,
      },
    };
    expect(
      scoutingTruth(half, state.clock, 'moisture', SEED, state.climate),
    ).toMatchObject({
      soilWaterIndex: 0.5,
      soilWaterIndexWfps: soilWaterIndexFromState(half),
    });

    const richer = {
      ...half,
      soil: {
        ...half.soil,
        organicMatterPct: half.soil.organicMatterPct + 2,
      },
    };
    const richerTruth = scoutingTruth(
      richer,
      state.clock,
      'moisture',
      SEED,
      state.climate,
    );
    expect(richerTruth['soilWaterIndex']).toBe(0.5);

    const wet = {
      ...half,
      soil: { ...half.soil, waterMm: half.soil.fieldCapacityMm },
    };
    const wetTruth = scoutingTruth(
      wet,
      state.clock,
      'moisture',
      SEED,
      state.climate,
    );
    expect(wetTruth['soilWaterIndex']).toBe(1);
  });
});

describe('consultation windows', () => {
  test('an identical brief is a duplicate inside the window and accepted after it', () => {
    const first = booked(base(), 'agronomist', 'crop', BRIEF);

    const inside = atDay(first, first.clock.day + 10);
    const duplicate = requestConsultation(
      inside,
      'agronomist',
      'crop',
      BRIEF,
      inside.clock,
    );
    expect(duplicate.ok).toBe(false);
    expect((duplicate as { code?: string }).code).toBe('DUPLICATE_CONSULT');

    const outside = atDay(
      first,
      first.clock.day + DUPLICATE_BRIEF_WINDOW_DAYS + 1,
    );
    const accepted = requestConsultation(
      outside,
      'agronomist',
      'crop',
      BRIEF,
      outside.clock,
    );
    expect(accepted.ok).toBe(true);
  });

  test('a future-dated record does not make a brief a duplicate', () => {
    const first = booked(base(), 'agronomist', 'crop', BRIEF);
    const record = consultationsFor(first)[0];
    if (record === undefined) throw new TypeError('missing record');
    const seeded: FarmState = {
      ...first,
      extendedSystems: {
        ...first.extendedSystems,
        consultations: {
          requests: [{ ...record, requestedDay: first.clock.day + 10 }],
        },
      },
    };
    const result = requestConsultation(
      seeded,
      'agronomist',
      'crop',
      BRIEF,
      seeded.clock,
    );
    expect(result.ok).toBe(true);
  });
});

describe('advisor standing', () => {
  test('a caller cannot claim a better band than the position supports', () => {
    const poor = advisorAdvice({
      cashCents: -500_000,
      fieldCount: 2,
      debtCents: 0,
      operatingLineCents: 0,
      standing: 'good',
    });
    expect(poor.standing).toBe('poor');
    expect(poor.standingWeight).toBe(1.5);

    const watch = advisorAdvice({
      cashCents: -100_000,
      fieldCount: 2,
      standing: 'good',
    });
    expect(watch.standing).toBe('watch');

    const preserved = advisorAdvice({
      cashCents: 1_000,
      fieldCount: 2,
      standing: 'watch',
    });
    expect(preserved.standing).toBe('watch');
  });
});

describe('information value pricing', () => {
  test('unscouted fields are priced and stale history for a sold field is skipped', () => {
    const state = base();
    const target = state.fields[0];
    if (target === undefined) throw new TypeError('missing field');
    const sized: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === target.id ? { ...field, acres: 100 } : field,
      ),
    };
    const result = invoke('get_value_of_information', sized);
    expect(result.code).toBe('OK');
    const rows = scoutingPrices(result);
    expect(rows.map((row) => row.fieldId)).toEqual(
      sized.fields
        .filter((field) => field.acres > 0)
        .map((field) => field.id),
    );
    expect(
      rows.find((row) => row.fieldId === target.id)?.costCentsPerVisit,
    ).toBe(4_000);

    const stale: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          scoutingHistory: [{ fieldId: 'F-GONE', records: [] }],
        },
      },
    };
    const staleResult = invoke('get_value_of_information', stale);
    expect(staleResult.code).toBe('OK');
    expect(
      scoutingPrices(staleResult).some((row) => row.fieldId === 'F-GONE'),
    ).toBe(false);
  });

  test('legacy interval coverage ignores price forecasts', () => {
    const state = base();
    const forecastSubmissions = [
      {
        id: 'FC-PRICE',
        submittedAt: {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
        targetYearIndex: state.clock.yearIndex,
        targetDay: state.clock.day,
        variable: 'price' as const,
        value: 500,
        subjectId: 'corn',
        p10: 10,
        p90: 20,
      },
      {
        id: 'FC-TMAX',
        submittedAt: {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
        targetYearIndex: state.clock.yearIndex,
        targetDay: state.clock.day,
        variable: 'tMaxC' as const,
        value: 20,
        p10: -100,
        p90: 100,
      },
    ];
    const withForecasts: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          forecastSubmissions,
        },
      },
    };
    const result = invoke('get_value_of_information', withForecasts);
    expect(result.code).toBe('OK');
    const calibration = dataOf(result)['forecastCalibration'] as
      | { legacyIntervalCoverage?: IntervalCoverage }
      | undefined;
    expect(calibration?.legacyIntervalCoverage).toMatchObject({
      verifiedIntervals: 1,
      insideCount: 1,
      coverage: 1,
    });
  });
});
