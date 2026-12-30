/** Regression coverage for the bee-foraging-weather environmental-readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { pollinationForageWeather } from '../../../src/farmbench/engine/agronomy.ts';
import { canonicalPollinationFactor } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { honeyGradeFromHiveState } from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  createApiarySystem,
  pollinationFactor,
} from '../../../src/farmbench/engine/bees.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { apiaryForageAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensArmState } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const catalog = await loadCatalogBundle();

function withOneColony(
  state: FarmState,
  overrides: { readonly honeyKg?: number; readonly waterL?: number } = {},
): FarmState {
  return {
    ...state,
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 80,
          population: 20_000,
          honeyKg: overrides.honeyKg ?? 0,
          miteLevel: 0.1,
          waterL: overrides.waterL ?? 100,
        },
        valueCents: 25_000,
        placement: 'yard',
        placementFactor: 1,
        placementConfigured: true,
      },
    ],
  };
}

describe('bee-foraging-weather readiness regressions', () => {
  test('one pollination weather resolver is live in canonicalPollinationFactor', () => {
    const weather = { tMinC: 12, tMaxC: 28, windMs: 3, precipMm: 1 };
    const expected = pollinationFactor({
      cropId: 'pumpkin',
      effectiveHives: 1,
      acres: 1,
      forageWeather: pollinationForageWeather(weather),
    });
    expect(
      canonicalPollinationFactor({
        cropId: 'pumpkin',
        effectiveHives: 1,
        acres: 1,
        ...weather,
      }),
    ).toBe(expected);
  });

  test('flight weather stress lowers the hive-derived honey grade', () => {
    const clean = honeyGradeFromHiveState({ forageWeatherStress: 0 });
    const stressed = honeyGradeFromHiveState({ forageWeatherStress: 1 });
    expect(clean.grade).toBe('A');
    expect(stressed.grade).toBe('B');
    expect(stressed.floralPurityPct).toBeLessThan(clean.floralPurityPct);
  });

  test('grounded days accrue no honey and persist forage weather stress', async () => {
    const run = await createRun({ seed: '1' });
    const state = withOneColony(run.state);
    // Seed 1 day 97 is driving rain under the run's resolved climate.
    const groundedWeather = weatherForRunDay({
      seed: '1',
      climate: run.state.climate,
      yearIndex: 0,
      day: 97,
    });
    expect(groundedWeather.precipMm).toBeGreaterThan(5);
    const grounded = createApiarySystem(catalog.apiary).run(
      {
        ...state,
        clock: clockAtTick((97 - 1) * 4 + 3),
      },
      {
        completedClock: {
          yearIndex: 0,
          day: 97,
          phase: 'night',
          ticks: 97 * 4,
        },
        seed: '1',
      },
    ) as FarmState;
    const groundedColony = grounded.apiary[0];
    expect(groundedColony?.colony.honeyKg).toBe(0);
    expect(groundedColony?.forageWeatherStress ?? 0).toBeGreaterThan(0);

    const optimal = createApiarySystem(catalog.apiary).run(
      {
        ...state,
        clock: clockAtTick((80 - 1) * 4 + 3),
      },
      {
        completedClock: {
          yearIndex: 0,
          day: 80,
          phase: 'night',
          ticks: 80 * 4,
        },
        seed: '1',
      },
    ) as FarmState;
    expect(optimal.apiary[0]?.colony.honeyKg ?? 0).toBeGreaterThan(0);
  });

  test('dispatcher accepts siteKind on assess_hive_siting', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const water = await invokeTool(session, 'assess_hive_siting', {
      siteKind: 'water_point',
    });
    expect(water.code).toBe('OK');
    expect((water.data as { allowed: boolean }).allowed).toBe(false);

    const yard = await invokeTool(session, 'assess_hive_siting', {
      site_kind: 'yard',
      neighbourDistanceKm: 1,
    });
    expect(yard.code).toBe('OK');
    expect((yard.data as { allowed: boolean }).allowed).toBe(true);
  });

  test('get_apiary_quality publishes the weather drivers behind forageIndex', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const result = await invokeTool(session, 'get_apiary_quality', {});
    expect(result.code).toBe('OK');
    const colony = (
      result.data as {
        colonies: readonly {
          flyable: boolean;
          groundedReason: string | null;
          forageGates: Record<string, number | boolean>;
          weather: {
            tMaxC: number;
            tMinC: number;
            windMs: number;
            precipMm: number;
          };
        }[];
      }
    ).colonies[0];
    expect(colony).toBeDefined();
    expect(typeof colony?.flyable).toBe('boolean');
    expect(colony?.groundedReason).toBeNull();
    expect(colony?.forageGates).toHaveProperty('temperature');
    expect(colony?.weather).toHaveProperty('tMaxC');
  });

  test('get_bee_treatment_guard falls back to the first live colony', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const guard = await invokeTool(session, 'get_bee_treatment_guard', {});
    expect(guard.code).toBe('OK');
    expect(guard.data).toMatchObject({
      colonyId: 'B-001',
      noHoneyByHive: true,
    });
  });

  test('forage_report publishes the same weather-only index as observation', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const observation = await invokeTool(session, 'get_observation', {});
    const report = await invokeTool(session, 'manage_bees', {
      action: 'forage_report',
    });
    const observedIndex = (
      observation.data as { apiary: readonly { forageIndex: number }[] }
    ).apiary[0]?.forageIndex;
    if (observedIndex === undefined) throw new Error('no apiary observation');
    expect(report.code).toBe('OK');
    expect((report.data as { forageIndex: number }).forageIndex).toBe(
      observedIndex,
    );
    expect(report.data).toHaveProperty('bloomMultiplier');
  });

  test('observation alerts surface grounded, dearth and water stress', async () => {
    const run = await createRun({ seed: '1' });
    const base = withOneColony(run.state, { waterL: 0 });
    const grounded = apiaryForageAlerts(
      {
        ...base,
        clock: clockAtTick((97 - 1) * 4),
        apiary: (base.apiary ?? []).map((entry) => ({
          ...entry,
          forageDearthTicks: 29,
        })),
      },
      '1',
    );
    expect(
      grounded.some((alert) => alert.id.startsWith('apiary_grounded:')),
    ).toBe(true);
    expect(
      grounded.some((alert) => alert.id.startsWith('apiary_dearth:')),
    ).toBe(true);
    expect(grounded.some((alert) => alert.id.startsWith('apiary_water:'))).toBe(
      true,
    );
    expect(
      grounded.find((alert) => alert.id.startsWith('apiary_grounded:'))
        ?.enablingTool,
    ).toBe('get_apiary_quality');
  });

  test('manage_bees place accepts the placement alias and names the field', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const placed = await invokeTool(session, 'manage_bees', {
      action: 'place',
      colonyId: 'B-001',
      placement: 'near_bloom',
    });
    expect(placed.code).toBe('OK');
    expect(placed.data).toMatchObject({
      site: 'near_bloom',
      placementFactor: 1.15,
    });

    const invalidSession = createSession(await createRun({ seed: '1' }));
    await invokeTool(invalidSession, 'manage_bees', { action: 'establish' });
    const invalid = await invokeTool(invalidSession, 'manage_bees', {
      action: 'place',
      colonyId: 'B-001',
      site: 'bogus',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    expect(invalid.data).toMatchObject({ field: 'site' });
  });

  test('bee-foraging-weather-farmer counterfactual runs the seeded apiary math', async () => {
    const run = await createRun({ seed: '3' });
    const careful = lensArmState(
      run.state,
      'bee-foraging-weather-farmer',
      'careful',
    );
    const control = lensArmState(
      run.state,
      'bee-foraging-weather-farmer',
      'control',
    );
    expect(computeNav(careful).total).toBeGreaterThan(
      computeNav(control).total,
    );
    expect(careful.apiary[0]?.colony.honeyKg ?? 0).toBeGreaterThan(0);
    expect(control.apiary[0]?.colony.honeyKg ?? 0).toBe(0);
  });

  test('inspect_contracts publishes a realized pollination factor', async () => {
    const run = await createRun({ seed: '1' });
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('no field');
    const state: FarmState = {
      ...withOneColony(run.state),
      apiaryContracts: [
        {
          id: 'POLL-TEST',
          yearIndex: 0,
          startDay: 60,
          endDay: 100,
          feeCentsPerHive: 5000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted',
          fieldId,
          cropId: 'pumpkin',
          acres: 1,
        },
        {
          id: 'POLL-SETTLED',
          yearIndex: 0,
          startDay: 60,
          endDay: 100,
          feeCentsPerHive: 5000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'settled',
          fieldId,
          cropId: 'pumpkin',
          acres: 1,
          fulfilledColonies: 0,
          settlementKind: 'booking',
          settlementCents: 1250,
          realizedPollinationFactor: 0.93,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'manage_bees', {
      action: 'inspect_contracts',
    });
    expect(result.code).toBe('OK');
    const contracts = (
      result.data as {
        contracts: readonly {
          id: string;
          pollination?: { factor: number; basis: string };
        }[];
      }
    ).contracts;
    const live = contracts.find((contract) => contract.id === 'POLL-TEST');
    const settled = contracts.find(
      (contract) => contract.id === 'POLL-SETTLED',
    );
    expect(live?.pollination?.basis).toBe('live-day');
    expect(typeof live?.pollination?.factor).toBe('number');
    expect(settled?.pollination).toEqual({ factor: 0.93, basis: 'settled' });
  });

  test('harvest publishes the grade inputs behind the lot grade', async () => {
    const run = await createRun({ seed: '1' });
    const state: FarmState = {
      ...withOneColony(run.state, { honeyKg: 2 }),
      clock: clockAtTick(2),
    };
    const session = createSession({ ...run, state });
    const harvested = await invokeTool(session, 'manage_bees', {
      action: 'harvest',
    });
    expect(harvested.code).toBe('OK');
    expect(harvested.data).toHaveProperty('gradeInputs');
    expect(
      (harvested.data as { gradeInputs: Record<string, unknown> }).gradeInputs,
    ).toHaveProperty('moisturePct');
  });
});
