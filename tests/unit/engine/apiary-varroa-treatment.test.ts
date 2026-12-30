/** Varroa treatment suppresses mite growth for the catalog treatment window. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  VARROA_TREATMENT_WINDOW_DAYS,
  varroaGrowthFactor,
  varroaSeasonFactor,
  varroaTreatmentGrowthFactor,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  apiaryAlerts,
  createApiarySystem,
  predictMiteThresholdDay,
} from '../../../src/farmbench/engine/bees.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[livestock#Livestock and apiary#Apiary]]
const catalog = await loadCatalogBundle();

function runApiary(
  state: FarmState,
  startTick: number,
  ticks: number,
): FarmState {
  const system = createApiarySystem(catalog.apiary);
  let next = state;
  for (let offset = 0; offset < ticks; offset += 1) {
    next = system.run(next, {
      completedClock: clockAtTick(startTick + offset),
      seed: 'varroa-system',
    });
  }
  return next;
}

function hiveState(
  miteTreatment?: FarmState['apiary'][number]['miteTreatment'],
): FarmState {
  return {
    ...buildStartingState(catalog),
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 100,
          population: 20_000,
          honeyKg: 10,
          miteLevel: 0.2,
        },
        valueCents: 25_000,
        ...(miteTreatment === undefined ? {} : { miteTreatment }),
      },
    ],
  };
}
describe('varroa treatment growth suppression', () => {
  test('growth is suppressed inside the treatment window only', () => {
    expect(varroaTreatmentGrowthFactor({ elapsedDays: 0 })).toBe(0);
    expect(
      varroaTreatmentGrowthFactor({
        elapsedDays: VARROA_TREATMENT_WINDOW_DAYS - 1,
      }),
    ).toBe(0);
    expect(
      varroaTreatmentGrowthFactor({
        elapsedDays: VARROA_TREATMENT_WINDOW_DAYS,
      }),
    ).toBe(1);
    expect(varroaTreatmentGrowthFactor({ elapsedDays: -1 })).toBe(1);
  });

  test('a peak-season treatment ends with less growth than no treatment', () => {
    const peakDay = 190;
    const untreated = varroaGrowthFactor({ day: peakDay, tMaxC: 30 });
    const treated = varroaGrowthFactor({
      day: peakDay,
      tMaxC: 30,
      treatmentElapsedDays: Math.floor(VARROA_TREATMENT_WINDOW_DAYS / 2),
    });
    expect(untreated).toBe(varroaSeasonFactor(peakDay, 30));
    expect(untreated).toBeGreaterThan(0);
    expect(treated).toBe(0);
  });

  test('cumulative growth over a full window is lower when treated', () => {
    const startDay = 169;
    let untreated = 0;
    let treated = 0;
    for (
      let elapsed = 0;
      elapsed < VARROA_TREATMENT_WINDOW_DAYS;
      elapsed += 1
    ) {
      const day = startDay + elapsed;
      untreated += varroaGrowthFactor({ day, tMaxC: 30 });
      treated += varroaGrowthFactor({
        day,
        tMaxC: 30,
        treatmentElapsedDays: elapsed,
      });
    }
    expect(treated).toBe(0);
    expect(treated).toBeLessThan(untreated);
  });

  test('the apiary system caps colony mite growth during a peak-season treatment', () => {
    const peakStartTick = (190 - 1) * 4;
    const untreated = runApiary(hiveState(), peakStartTick, 4);
    const treated = runApiary(
      hiveState({
        startedAtTick: peakStartTick,
        startingMiteLevel: 0.2,
        accumulatedMiteGrowth: 0,
        immediateKnockdownApplied: false,
      }),
      peakStartTick,
      4,
    );
    expect(treated.apiary[0]?.colony.miteLevel).toBe(0.2);
    expect(untreated.apiary[0]?.colony.miteLevel).toBeGreaterThan(0.2);
  });

  test('a full treatment window leaves less mite load than no treatment', () => {
    const peakStartTick = (169 - 1) * 4;
    const windowTicks = VARROA_TREATMENT_WINDOW_DAYS * 4;
    const untreated = runApiary(hiveState(), peakStartTick, windowTicks);
    const treated = runApiary(
      hiveState({
        startedAtTick: peakStartTick,
        startingMiteLevel: 0.2,
        accumulatedMiteGrowth: 0,
        immediateKnockdownApplied: false,
      }),
      peakStartTick,
      windowTicks,
    );
    expect(treated.apiary[0]?.colony.miteLevel).toBeLessThan(
      untreated.apiary[0]?.colony.miteLevel ?? 0,
    );
  });

  test('the cumulative knockdown tick does not add one more growth tick', () => {
    const peakStartTick = (169 - 1) * 4;
    const windowTicks = VARROA_TREATMENT_WINDOW_DAYS * 4;
    const treated = runApiary(
      hiveState({
        startedAtTick: peakStartTick,
        startingMiteLevel: 0.2,
        accumulatedMiteGrowth: 0,
        immediateKnockdownApplied: true,
      }),
      peakStartTick,
      windowTicks + 1,
    );
    expect(treated.apiary[0]?.colony.miteLevel).toBeCloseTo(
      0.2 * (1 - catalog.apiary.colony.mite_cumulative_efficacy),
      6,
    );
    expect(treated.apiary[0]?.miteTreatment).toBeUndefined();
  });

  test('projects a threshold day before the gate and null once past it', () => {
    const input = {
      yearIndex: 0,
      seed: 'threshold-projection',
      dailyMiteGrowth: catalog.apiary.colony.daily_mite_growth,
      healthPct: 100,
    };
    const projected = predictMiteThresholdDay({
      ...input,
      startDay: 120,
      startMiteLevel: 0.1,
    });
    expect(projected).not.toBeNull();
    expect(projected).toBeGreaterThan(120);
    expect(projected).toBeLessThanOrEqual(365);
    expect(
      predictMiteThresholdDay({
        ...input,
        startDay: 240,
        startMiteLevel: 0.6,
      }),
    ).toBeNull();
    expect(
      predictMiteThresholdDay({
        ...input,
        dailyMiteGrowth: 0,
        startDay: 120,
        startMiteLevel: 0.1,
      }),
    ).toBeNull();
  });

  test('mite alert onset scales with the warm-brood season', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 1 },
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.12,
          },
          valueCents: 25_000,
        },
      ],
    };
    const hasMiteAlert = (candidate: FarmState) =>
      apiaryAlerts(candidate).some((alert) => alert.id === 'apiary:mite:B-001');
    expect(hasMiteAlert(state)).toBe(false);
    expect(
      hasMiteAlert({
        ...state,
        clock: { ...state.clock, day: 180 },
      }),
    ).toBe(true);
  });
});
