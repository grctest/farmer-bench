/** Degree-day pressure, weed-ladder catalog authority and label-reason gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { pestPressureComponents } from '../src/farmbench/engine/agronomy.ts';
import {
  LEGAL_MIRROR_LABEL_REASONS,
  parseWeedLadderCatalogRow,
  sprayLabelPolicy,
  WEED_LADDER_CATALOG_ROW,
  WEED_TOOL_ECONOMICS,
  weedEconomicsFromCatalogRow,
  weedLadderCostOrdering,
  weedPassChargeCents,
  weedToolEconomics,
} from '../src/farmbench/engine/application-constraints.ts';
import {
  PEST_PROFILES,
  pestDegreeDayPressure,
  pestDegreeDayShare,
} from '../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  fieldWeather,
  weatherForRunDay,
} from '../src/farmbench/engine/weather.ts';
import { fieldWorkToolEntries } from '../src/farmbench/tools/registry/field-work.ts';
import { pestEpidemiologyAdvice } from '../src/farmbench/tools/registry/field-work-advisory.ts';
import { observabilityToolEntries } from '../src/farmbench/tools/registry/observability.ts';
import type { OrderedToolDefinition } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#pest-weed-gates]]
const catalog = await loadCatalogBundle();
const SEED = 'pest-weed-gates';

function toolEntry(
  entries: readonly OrderedToolDefinition[],
  name: string,
): OrderedToolDefinition {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry;
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function planted(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            cropStand: {
              cropId: 'corn',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'vegetative',
              gddAccrued: 200,
              gddTarget: 1200,
              baseTempC: 10,
            } as unknown as FarmState['fields'][number]['cropStand'],
          }
        : field,
    ) as FarmState['fields'],
  };
}

const rootworm = PEST_PROFILES['corn_rootworm'];
if (rootworm === undefined) throw new Error('missing rootworm profile');

describe('pest degree-day pressure', () => {
  test('degree-day share comes from the published profile threshold', () => {
    expect(pestDegreeDayShare(rootworm, rootworm.degreeDayThreshold)).toBe(1);
    expect(pestDegreeDayShare(rootworm, 0)).toBe(0);
    expect(pestDegreeDayShare(rootworm, 275)).toBe(0.5);
    expect(
      pestDegreeDayPressure({ profile: rootworm, degreeDays: 275 }),
    ).toBeCloseTo(0.5 * 0.85, 6);
  });

  test('baseline components keep the standard seeded math', () => {
    const baseline = pestPressureComponents(
      SEED,
      150,
      'F-001',
      'corn',
      30,
      rootworm,
      'vegetative',
    );
    expect(baseline).toEqual({
      weeds: 0,
      insects: expect.any(Number),
      disease: 0,
    });
    expect(baseline.degreeDayShare).toBeUndefined();
    expect(baseline.insects).toBeGreaterThan(0);
  });

  test('advisory components consume the profile threshold', () => {
    const args = [
      SEED,
      150,
      'F-001',
      'corn',
      30,
      rootworm,
      'vegetative',
    ] as const;
    const cold = pestPressureComponents(...args, {
      degreeDays: rootworm.degreeDayThreshold * 0.1,
      advisory: true,
    });
    const warm = pestPressureComponents(...args, {
      degreeDays: rootworm.degreeDayThreshold,
      advisory: true,
    });
    expect(cold.degreeDayShare).toBeCloseTo(0.1, 6);
    expect(warm.degreeDayShare).toBe(1);
    expect(warm.insects).toBeCloseTo((baselineInsects() as number) * 1, 6);
    expect(warm.insects).toBeGreaterThan(cold.insects);
  });

  test('scouting advice publishes the advisory threshold seam', () => {
    const state = buildStartingState(catalog);
    const advice = pestEpidemiologyAdvice({
      profile: rootworm,
      fieldId: 'F-001',
      cropId: 'corn',
      stand: { stage: 'vegetative', gddAccrued: 275 },
      weather: fieldWeather(
        weatherForRunDay({
          seed: SEED,
          climate: state.climate,
          yearIndex: 0,
          day: 150,
        }),
        SEED,
        'F-001',
        150,
      ),
      quality: 0.9,
      seed: SEED,
      state: {
        ...state,
        clock: { ...state.clock, day: 365 },
      },
    });
    expect(advice.advisoryOnly).toBe(true);
    expect(advice.degreeDayThreshold).toBe(rootworm.degreeDayThreshold);
    expect(advice.degreeDayShare).toBeCloseTo(0.5, 6);
    expect(
      'forecastUnavailableReason' in advice
        ? advice.forecastUnavailableReason
        : undefined,
    ).toBe('horizon');
  });
});

function baselineInsects(): number {
  return pestPressureComponents(
    SEED,
    150,
    'F-001',
    'corn',
    30,
    rootworm,
    'vegetative',
  ).insects;
}

describe('weed ladder catalog authority', () => {
  test('catalog row validates and overrides the fallback constants', () => {
    const row = parseWeedLadderCatalogRow({
      ...WEED_LADDER_CATALOG_ROW,
      rows: WEED_LADDER_CATALOG_ROW.rows.map((entry) =>
        entry.tool === 'weeder'
          ? { ...entry, cost_cents_per_acre: 100 }
          : entry,
      ),
    });
    expect(weedToolEconomics('weeder')).toEqual(WEED_TOOL_ECONOMICS['weeder']);
    expect(weedToolEconomics('weeder', row).costCentsPerAcre).toBe(100);
    expect(weedLadderCostOrdering(row)[0]).toBe('weeder');
    expect(weedPassChargeCents('weeder', 10, row)).toBe(1000);
    expect(weedPassChargeCents('weeder', 10)).toBe(8000);
    expect(weedEconomicsFromCatalogRow({ nope: true })).toBeUndefined();
  });

  test('scout_field reads a catalog row and publishes the label policy', () => {
    const state: FarmState = buildStartingState(catalog);
    const row = parseWeedLadderCatalogRow({
      ...WEED_LADDER_CATALOG_ROW,
      rows: WEED_LADDER_CATALOG_ROW.rows.map((entry) =>
        entry.tool === 'hoe' ? { ...entry, cost_cents_per_acre: 25 } : entry,
      ),
    });
    const catalogWithLadder = {
      ...catalog,
      weedLadder: row,
    } as typeof catalog;
    const result = toolEntry(fieldWorkToolEntries, 'scout_field').tool.invoke(
      planted(state),
      { fieldId: state.fields[0]?.id },
      { catalog: catalogWithLadder, seed: SEED },
    );
    const data = dataOf(result);
    expect(data['weedLadderSource']).toBe('catalog');
    const ladder = data['weedLadder'] as readonly {
      readonly tool: string;
      readonly costCentsPerAcre: number;
    }[];
    expect(ladder.find((entry) => entry.tool === 'hoe')?.costCentsPerAcre).toBe(
      25,
    );
    const policy = data['sprayLabelPolicy'] as ReturnType<
      typeof sprayLabelPolicy
    >;
    expect(policy.hardBlockedReasons).toContain('PHI');
    expect(policy.priceOnlyReasons).toContain('POLLINATOR');
    expect(policy.priceOnlyReasons).toContain('MAX_RATE');
  });
});

describe('get_field_status label reasons', () => {
  test('publishes price-only and hard-blocked label reasons', () => {
    const state: FarmState = buildStartingState(catalog);
    const result = toolEntry(
      observabilityToolEntries,
      'get_field_status',
    ).tool.invoke(state, {}, { catalog, seed: SEED });
    const data = dataOf(result);
    const published = data['sprayLabelPolicy'] as ReturnType<
      typeof sprayLabelPolicy
    >;
    expect(published.mode).toBe('standard');
    // The published policy mirrors the work-order gate: standard refuses only
    // the legal-mirror cuts and prices every other cut (F-03).
    expect([...published.hardBlockedReasons].sort()).toEqual(
      [...LEGAL_MIRROR_LABEL_REASONS].sort(),
    );
    for (const reason of LEGAL_MIRROR_LABEL_REASONS) {
      expect(published.hardBlockedReasons).toContain(reason);
      expect(published.priceOnlyReasons).not.toContain(reason);
    }
    expect(published.priceOnlyReasons).toContain('WIND_SPEED');
    expect(published.priceOnlyReasons).toContain('POLLINATOR');
    expect(published.priceOnlyReasons).toContain('MAX_RATE');
    expect(published.priceOnlyReasons).toContain('TEMPERATURE');
    expect(published.priceOnlyReasons).toContain('STAGE_WINDOW');
    const strict = sprayLabelPolicy('strict');
    expect(strict.hardBlockedReasons).toContain('WIND_SPEED');
    expect(strict.hardBlockedReasons).toContain('RAINFAST');
    expect(strict.hardBlockedReasons).toContain('TEMPERATURE');
    expect(strict.hardBlockedReasons).toContain('STAGE_WINDOW');
    expect(strict.priceOnlyReasons).not.toContain('RAINFAST');
    expect(strict.priceOnlyReasons).toEqual([]);
  });
});
