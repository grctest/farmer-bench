/** Smoke-and-bees environmental readiness: calibrated smoke, taint, pollination gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalPollinationFactor } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { apiaryAlerts } from '../../../src/farmbench/engine/bees.ts';
import { settleApiaryWinterAndStorage } from '../../../src/farmbench/engine/bees-winter-storage.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  effectiveWorkWindowSmokeIndex,
  SMOKE_RESTRICT_INDEX,
  WILDFIRE_SMOKE_WORK_INDEX,
  workWindowForDay,
} from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';

const catalog = await loadCatalogBundle();

const wx = {
  day: 150,
  tMaxC: 24,
  tMinC: 12,
  precipMm: 0,
  et0Mm: 0,
  solarMj: 5,
  windMs: 2,
  windDirectionDeg: 0,
  relativeHumidityPct: 55,
};

function settle(options: {
  readonly night: boolean;
  readonly honeyKg: number;
  readonly smokeIndex: number;
  readonly smokeTaintPct?: number;
}) {
  const colony = {
    id: 'B-001',
    healthPct: 100,
    population: 20_000,
    honeyKg: options.honeyKg,
    miteLevel: 0.1,
  };
  return settleApiaryWinterAndStorage({
    day: 150,
    night: options.night,
    colony,
    entry: {
      colony,
      valueCents: 25_000,
      smokeTaintPct: options.smokeTaintPct ?? 0,
    },
    syrupReserveKg: 0,
    winterFeedDeficitKg: 0,
    starvationTicks: 0,
    calibratedRationKg: 30,
    winterPhaseCount: 736,
    inNectarSeason: true,
    smokeIndex: options.smokeIndex,
    wx,
    blooming: true,
    nectarSeasonStartDay: 60,
    bloomActive: true,
    starvationGraceTicks: 28,
    starvationHealthPerTick: 0.25,
    smokeTaintOnsetIndex: 55,
  });
}

describe('smoke-and-bees environmental readiness', () => {
  test('baseline smoke draw is calibrated and does not close half the year', () => {
    let restricted = 0;
    let marginal = 0;
    for (let day = 1; day <= 365; day += 1) {
      const smoke = workWindowForDay('1', 0, day).smokeIndex;
      expect(smoke).toBeGreaterThanOrEqual(0);
      expect(smoke).toBeLessThanOrEqual(100);
      if (smoke >= SMOKE_RESTRICT_INDEX) restricted += 1;
      else if (smoke >= 35) marginal += 1;
    }
    expect(restricted).toBeLessThan(40);
    expect(marginal).toBeLessThan(120);
  });

  test('active wildfire event raises the effective smoke index over the seam', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, ticks: 100 },
      extendedSystems: {
        ...base.extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: base.clock.day,
            smokeIndex: 1,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
      events: [
        {
          id: 'EV-SMOKE',
          eventId: 'wildfire_smoke',
          name: 'Wildfire smoke',
          yearIndex: 0,
          day: base.clock.day,
          phase: base.clock.phase,
          startTick: 0,
          expiresAtTick: 101,
          severity: 'medium',
          affectedSystems: ['weather', 'apiary'],
        },
      ],
    };
    expect(effectiveWorkWindowSmokeIndex(state, 100)).toBe(
      WILDFIRE_SMOKE_WORK_INDEX,
    );
  });

  test('smoke taint only accrues nightly while honey is present', () => {
    const empty = settle({ night: true, honeyKg: 0, smokeIndex: 80 });
    expect(empty.smokeTaintPct).toBe(0);
    const dayTick = settle({
      night: false,
      honeyKg: 5,
      smokeIndex: 80,
      smokeTaintPct: 10,
    });
    expect(dayTick.smokeTaintPct).toBe(10);
    const nightTick = settle({
      night: true,
      honeyKg: 5,
      smokeIndex: 80,
      smokeTaintPct: 10,
    });
    expect(nightTick.smokeTaintPct).toBe(12.2);
  });

  test('harvesting clears the colony taint with the extracted share', () => {
    const established = manageBees(
      buildStartingState(catalog),
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: { ...established.state.clock, phase: 'evening' as const },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
        smokeTaintPct: 40,
      })),
    };
    const result = manageBees(state, { action: 'harvest' }, { catalog });
    expect(result.code).toBe('OK');
    expect(result.state.apiary[0]?.smokeTaintPct ?? 0).toBeLessThan(40);
    expect(result.data).toMatchObject({ smokeTaintPct: 40 });
  });

  test('in-field pollination is curtailed by smoke and drought', () => {
    const base = {
      cropId: 'soybean',
      effectiveHives: 4,
      acres: 40,
      tMinC: 14,
      tMaxC: 24,
      windMs: 2,
      precipMm: 0,
    };
    const clean = canonicalPollinationFactor(base);
    const smoky = canonicalPollinationFactor({ ...base, smokeIndex: 80 });
    const dry = canonicalPollinationFactor({ ...base, droughtSeverity: 1 });
    expect(smoky).toBeLessThan(clean);
    expect(dry).toBeLessThan(clean);
  });

  test('get_apiary_quality publishes the smoke driver and work-window gates', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    await invokeTool(session, 'manage_work_windows', { action: 'enable' });
    const result = await invokeTool(session, 'get_apiary_quality', {});
    const colonies =
      (result.data as { colonies?: Record<string, unknown>[] }).colonies ?? [];
    expect(colonies.length).toBeGreaterThan(0);
    expect(colonies[0]).toMatchObject({
      smokeRestrictIndex: SMOKE_RESTRICT_INDEX,
      smokeTaintOnsetIndex: 55,
      smokeBasis: 'work-window seam',
    });
    expect(typeof colonies[0]?.smokeIndex).toBe('number');
    expect(colonies[0]?.forageGates).toBeDefined();
    const workWindow = colonies[0]?.workWindow;
    const spray = (
      workWindow as { spray?: { enablingTool?: string } } | undefined
    )?.spray;
    expect(spray?.enablingTool).toBe('manage_work_windows');
  });

  test('absent-seam observation publishes a null smoke index with a basis note', () => {
    const observation = buildObservation(buildStartingState(catalog));
    const weather = observation.weather as Record<string, unknown> | undefined;
    expect(weather?.smokeIndex).toBeNull();
    expect(weather?.smokeBasis).toBe('work-window seam not enabled');
    expect(weather?.smokeRestrictIndex).toBe(SMOKE_RESTRICT_INDEX);
  });

  test('fresh run reports the seeded day-1 work-window flags', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    const weather = (observation.data as { weather?: Record<string, unknown> })
      .weather;
    expect(weather?.smokeIndex).toBe(workWindowForDay('1', 0, 1).smokeIndex);
    expect(weather?.smokeBasis).toBe('work-window seam');
  });

  test('observation folds an active wildfire event into the smoke readout', () => {
    const base = buildStartingState(catalog);
    const seeded = {
      ...base,
      clock: { ...base.clock, ticks: 100 },
      extendedSystems: {
        ...base.extendedSystems,
        workWindow: {
          today: {
            yearIndex: 0,
            day: base.clock.day,
            smokeIndex: 1,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
      events: [
        {
          id: 'EV-SMOKE',
          eventId: 'wildfire_smoke',
          name: 'Wildfire smoke',
          yearIndex: 0,
          day: base.clock.day,
          phase: base.clock.phase,
          startTick: 0,
          expiresAtTick: 101,
          severity: 'medium',
          affectedSystems: ['weather', 'apiary'],
        },
      ],
    };
    const observation = buildObservation(seeded);
    expect(observation.weather?.smokeIndex).toBe(WILDFIRE_SMOKE_WORK_INDEX);
    expect(observation.weather?.workWindow?.spray.code).toBe(
      'SMOKE_RESTRICTED',
    );
  });

  test('smoke taint alert names the clean-storage mitigation', () => {
    const established = manageBees(
      buildStartingState(catalog),
      { action: 'establish' },
      { catalog },
    );
    const tainted = {
      ...established.state,
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        smokeTaintPct: 60,
      })),
    };
    const alert = apiaryAlerts(tainted).find(
      (candidate) =>
        candidate.id === `apiary:smoke:${tainted.apiary[0]?.colony.id}`,
    );
    expect(alert?.enablingTool).toBe('manage_bees action=clean_storage');
    expect(alert?.message).toContain('25');
  });

  test('extraction quote surfaces the colony smoke taint', () => {
    const established = manageBees(
      buildStartingState(catalog),
      { action: 'establish' },
      { catalog },
    );
    const tainted = {
      ...established.state,
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
        smokeTaintPct: 30,
      })),
    };
    const quote = manageBees(tainted, { action: 'extraction' }, { catalog });
    expect(quote.code).toBe('OK');
    expect(quote.data).toMatchObject({ smokeTaintPct: 30 });
  });
});
