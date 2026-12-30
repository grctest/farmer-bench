/** Targeted regression tests for drought-heat-at-bloom-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalPollinationFactor } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { settlementForageIndex } from '../../../src/farmbench/engine/apiary-quality.ts';
import { createApiarySystem } from '../../../src/farmbench/engine/bees.ts';
import { DEFAULT_ENABLED_EXTREME_PACK } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  HEAT_DOME_REQUIRED_HOT_DAYS,
  heatDomeArmedForYear,
  hotDayStreak,
} from '../../../src/farmbench/engine/events.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { droughtSeverityForState } from '../../../src/farmbench/engine/water-rights.ts';
import { climateRegimeForYear } from '../../../src/farmbench/engine/weather.ts';
import {
  ENVIRONMENTAL_STRESS_AUDIT_SEEDS,
  SCENARIOS,
} from '../../../src/farmbench/runner/scenario-library.ts';
import { harvestApiaryHoney } from '../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function stateWithDroughtRegime(severity: number): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    climate: {
      ...(state.climate ?? {}),
      regime: {
        regimeId: 'climate-drought',
        kind: 'drought' as const,
        severity,
        endsYearIndex: 0,
        endsDay: 365,
        precipitationMultiplier: 0.7,
        temperatureDeltaC: 1.5,
        growingSeasonShiftDays: -7,
      },
    },
  };
}

describe('drought severity and apiary readouts', () => {
  test('a persisted drought regime supplies baseline severity without an event', () => {
    const state = stateWithDroughtRegime(1);
    expect(droughtSeverityForState(state)).toBe(1);
    const half = stateWithDroughtRegime(0.5);
    expect(droughtSeverityForState(half)).toBeCloseTo(0.7, 5);
    expect(droughtSeverityForState(buildStartingState(catalog))).toBe(0);
  });

  test('settlement forage index applies a positive drought severity', () => {
    const weather = { tMaxC: 24, tMinC: 14, windMs: 2, precipMm: 0 };
    expect(settlementForageIndex({ weather })).toBe(1);
    expect(
      settlementForageIndex({ weather, droughtSeverity: 0.8 }),
    ).toBeLessThan(0.5);
  });

  test('canonical pollination factor multiplies anthesis heat loss', () => {
    const base = {
      cropId: 'soybean',
      effectiveHives: 4,
      acres: 10,
      tMinC: 18,
      tMaxC: 25,
      windMs: 2,
      precipMm: 0,
    };
    const clean = canonicalPollinationFactor(base);
    const hot = canonicalPollinationFactor({
      ...base,
      floweringHeatFactor: 0.5,
    });
    expect(hot).toBeLessThan(clean);
    expect(hot).toBeCloseTo(clean * 0.5, 5);
  });
});

describe('catalog and scenario stress reachability', () => {
  test('the drought event catalog lists the apiary', () => {
    const drought = catalog.events.events.find(
      (event) => event.id === 'drought',
    );
    expect(drought?.affected_systems).toContain('apiary');
  });

  test('the drought-year scenario seed resolves a drought regime', () => {
    const scenario = SCENARIOS.find(
      (candidate) => candidate.id === 'drought-year',
    );
    expect(scenario?.seed).toBe(ENVIRONMENTAL_STRESS_AUDIT_SEEDS.drought);
    expect(
      climateRegimeForYear(ENVIRONMENTAL_STRESS_AUDIT_SEEDS.drought, 0),
    ).toBe('drought');
  });

  test('the audit heat-dome seed arms and reaches the relaxed streak', () => {
    const seed = ENVIRONMENTAL_STRESS_AUDIT_SEEDS.heatDome;
    expect(heatDomeArmedForYear(seed, 0, DEFAULT_ENABLED_EXTREME_PACK)).toBe(
      true,
    );
    let reached = false;
    for (let day = 1; day <= 365 && !reached; day += 1) {
      if (
        hotDayStreak(seed, undefined, 0, day) >= HEAT_DOME_REQUIRED_HOT_DAYS
      ) {
        reached = true;
      }
    }
    expect(reached).toBe(true);
    expect(HEAT_DOME_REQUIRED_HOT_DAYS).toBe(5);
  });
});

describe('apiary anthesis heat and tool surface', () => {
  test('anthesis heat lowers honey gain on a seamed flowering field', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const stand = {
      cropId: 'soybean',
      stage: 'flowering' as const,
      plantingDay: 100,
      plantingYear: 0,
      gddAccrued: 200,
      gddTarget: 400,
      cumulativeQuality: 1,
      dailyQuality: 1,
      qualityHistory: [],
    };
    const colony = {
      id: 'B-001',
      population: 20_000,
      healthPct: 100,
      honeyKg: 5,
      miteLevel: 0.1,
    };
    const state = {
      ...base,
      fields: [{ ...field, cropStand: stand }],
      apiary: [
        {
          colony,
          valueCents: 25_000,
          syrupReserveKg: 80,
          syrupReserveValueCents: 8_000,
        },
      ],
      apiarySeams: [{ colonyId: 'B-001', fieldId: field.id }],
    };
    const system = createApiarySystem(catalog.apiary);
    const context = {
      completedClock: {
        yearIndex: 0,
        day: 120,
        phase: 'morning' as const,
        ticks: (120 - 1) * 4,
      },
      seed: 'drought-heat-fix',
    };
    const clean = system.run(state, context);
    const hot = system.run(
      {
        ...state,
        fields: [
          {
            ...field,
            cropStand: { ...stand, floweringHotDays: 4 },
          },
        ],
      },
      context,
    );
    const cleanGain = (clean.apiary[0]?.colony.honeyKg ?? 0) - 5;
    const hotGain = (hot.apiary[0]?.colony.honeyKg ?? 0) - 5;
    expect(cleanGain).toBeGreaterThan(0);
    expect(hotGain).toBeLessThan(cleanGain);
  });

  test('get_climate resolves the year regime before the first tick', () => {
    const state = buildStartingState(catalog);
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'get_climate',
    );
    if (tool === undefined) throw new Error('missing get_climate');
    const result = tool.invoke(state, {}, {
      seed: '1',
      catalog,
    } as never);
    expect(result.data?.['regime']).not.toBeNull();
  });

  test('get_extreme_outlook accepts its declared arguments', () => {
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'get_extreme_outlook',
    );
    if (tool === undefined) throw new Error('missing get_extreme_outlook');
    const schema = tool.validationInputSchema ?? tool.inputSchema;
    const properties = (schema as { properties?: Record<string, unknown> })
      .properties;
    expect(properties?.['eventId']).toBeDefined();
    expect(properties?.['includeDeclaredTrigger']).toBeDefined();
  });

  test('harvest phase rejection names the enabling tool', () => {
    const state = buildStartingState(catalog);
    const result = harvestApiaryHoney(state, { catalog } as never, {});
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data?.['enablingTool']).toBe('end_phase');
  });
});
