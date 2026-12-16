/** Acceptance tests for the remaining water Medium/Low findings (WF-21). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceWaterOpsNight,
  armFrostProtection,
  waterOpsFor,
} from '../../src/farmbench/engine/water-operations.ts';
import { dailyWeather } from '../../src/farmbench/engine/weather.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#midfixes-wl-water]]
const SEED = 'midfixes-wl-water';
const catalog = await loadCatalogBundle();

function base(day: number): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day } };
}

function withStand(state: FarmState, cropId: string): FarmState {
  const stand = {
    cropId,
    baseTempC: 10,
    gddTarget: 1000,
    plantingDay: 100,
    plantingYear: state.clock.yearIndex,
    stage: 'vegetative',
    gddAccrued: 100,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1000,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 1000,
    },
    yieldPotentialPerAcre: 1,
    yieldUnit: 'bu',
  } as unknown as CropStand;
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 ? { ...field, cropStand: stand } : field,
    ),
  };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function coldDay(): number {
  for (let day = 1; day <= 365; day += 1) {
    if (dailyWeather(SEED, day).tMinC <= 5) return day;
  }
  throw new TypeError('no frost day in the seeded year');
}

function warmDay(): number {
  for (let day = 1; day <= 365; day += 1) {
    if (dailyWeather(SEED, day).tMinC > 6) return day;
  }
  throw new TypeError('no warm day in the seeded year');
}

describe('WF-13 — the canonical field water budget is published by status', () => {
  test('get_field_status reports the state-backed water budget per field', () => {
    const state = base(1);
    const result = invoke('get_field_status', state, {
      fieldId: state.fields[0]?.id,
    });
    expect(result.code).toBe('OK');
    const rows = (
      result.data as { fields?: readonly Record<string, unknown>[] }
    ).fields;
    const budget = rows?.[0]?.['fieldWaterBudget'] as
      | { fieldId?: string; remainingMl?: number }
      | undefined;
    expect(budget?.fieldId).toBe(state.fields[0]?.id);
    expect(budget?.remainingMl).toBeGreaterThanOrEqual(0);
  });
});

describe('WF-21 — frost protection is a priced tender-crop decision', () => {
  test('a bare field is refused without a debit', () => {
    const state = base(coldDay());
    const result = invoke('manage_water_ops', state, {
      action: 'frost',
      fieldId: state.fields[0]?.id,
    });
    expect(result.code).toBe('CROP_NOT_FROST_TENDER');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(waterOpsFor(result.state).frostArms).toHaveLength(0);
  });

  test('a tender crop in forecast frost pays once and is guarded at night', () => {
    const fieldId = base(1).fields[0]?.id ?? '';
    const state = withStand(base(coldDay()), 'pumpkin');
    const result = invoke('manage_water_ops', state, {
      action: 'frost',
      fieldId,
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - 18_000,
    );
    const arm = waterOpsFor(result.state).frostArms[0];
    expect(arm?.cropId).toBe('pumpkin');
    const night = advanceWaterOpsNight(result.state, result.state.clock, SEED);
    expect(waterOpsFor(night).frostArms[0]?.resolved).toBe(true);
    expect(
      night.fields.find((field) => field.id === fieldId)
        ?.frostGuardSurvivalFactor ?? 0,
    ).toBeGreaterThan(0);
    expect(() => assertStateInvariants(night)).not.toThrow();
  });

  test('a warm forecast is refused with NO_FORECAST_FROST', () => {
    const state = withStand(base(warmDay()), 'pumpkin');
    const result = invoke('manage_water_ops', state, {
      action: 'frost',
      fieldId: state.fields[0]?.id,
    });
    expect(result.code).toBe('NO_FORECAST_FROST');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('a non-tender arm cannot mint a survival guard at settlement', () => {
    const fieldId = base(1).fields[0]?.id ?? '';
    const state = withStand(base(coldDay()), 'pumpkin');
    const armed = armFrostProtection(state, fieldId, state.clock, 'soybean');
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new TypeError('arm failed');
    const night = advanceWaterOpsNight(armed.state, armed.state.clock, SEED);
    expect(waterOpsFor(night).frostArms[0]?.resolved).toBe(true);
    expect(
      night.fields.find((field) => field.id === fieldId)
        ?.frostGuardSurvivalFactor,
    ).toBeUndefined();
  });
});
