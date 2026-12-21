/**
 * Batch slice 18b: hail band geometry, frost-pocket bounds, forecast truth
 * year/regime resolution and single active disaster campaign.
 */
import { describe, expect, test } from 'bun:test';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { HAIL_BACKGROUND_INTENSITY_SHARE } from '../../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { ClimateRegimeState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type {
  ClimateState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  forecastIntervalCoverage,
  hailSwathIntensity,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { eventsToolEntries } from '../../../src/farmbench/tools/registry/events.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-18b]]
/** First seed in a deterministic range satisfying the predicate. */
function firstSeedWhere(predicate: (seed: string) => boolean): string {
  for (let index = 0; index < 300; index += 1) {
    const seed = String(index);
    if (predicate(seed)) return seed;
  }
  throw new Error('no seed matched the scenario');
}

describe('hail swath geometry', () => {
  const width = 600;

  function locationAtBandOffset(
    seed: string,
    day: number,
    windDirectionDeg: number,
    offsetM: number,
  ): { xM: number; yM: number } {
    const direction = (windDirectionDeg * Math.PI) / 180;
    const alongX = Math.cos(direction);
    const alongY = Math.sin(direction);
    const perpendicularOffset =
      (uniform(seed, 'weather', day, 'hail-swath', 0) - 0.5) * 6_000;
    const alongOffset =
      (uniform(seed, 'weather', day, 'hail-swath', 1) - 0.5) * 20_000;
    return {
      xM: alongOffset * alongX + (offsetM - perpendicularOffset) * -alongY,
      yM: alongOffset * alongY + (offsetM - perpendicularOffset) * alongX,
    };
  }

  test('HS NEW-01 band edge never falls below the background intensity', () => {
    const seed = 'slice18b-hail-edge';
    const day = 200;
    const intensityAt = (offsetM: number): number =>
      hailSwathIntensity({
        seed,
        day,
        fieldId: 'F-SLICE-18B',
        windDirectionDeg: 90,
        swathWidthM: width,
        locationM: locationAtBandOffset(seed, day, 90, offsetM),
      });

    const edge = intensityAt(width / 2 - 1);
    expect(edge).toBeGreaterThanOrEqual(HAIL_BACKGROUND_INTENSITY_SHARE);
    expect(intensityAt(0)).toBeGreaterThanOrEqual(intensityAt(width / 4));
    expect(intensityAt(width / 4)).toBeGreaterThanOrEqual(edge);
    expect(intensityAt(width / 2 + 1)).toBe(0);
  });

  test('HS-09 omitted wind direction uses the seeded daily direction', () => {
    let chosen: { seed: string; day: number; direction: number } | undefined;
    for (let index = 0; index < 64 && chosen === undefined; index += 1) {
      const seed = `slice18b-hail-direction-${index}`;
      for (let day = 1; day <= 365; day += 1) {
        const direction = dailyWeather(seed, day).windDirectionDeg;
        if (direction !== 90) {
          chosen = { seed, day, direction };
          break;
        }
      }
    }
    expect(chosen).toBeDefined();
    if (chosen === undefined) return;

    let differsFromFixedEast = false;
    for (let index = 0; index < 64; index += 1) {
      const fieldId = `F-${index}`;
      const byDefault = hailSwathIntensity({
        seed: chosen.seed,
        day: chosen.day,
        fieldId,
      });
      expect(byDefault).toBe(
        hailSwathIntensity({
          seed: chosen.seed,
          day: chosen.day,
          fieldId,
          windDirectionDeg: chosen.direction,
        }),
      );
      if (
        byDefault !==
        hailSwathIntensity({
          seed: chosen.seed,
          day: chosen.day,
          fieldId,
          windDirectionDeg: 90,
        })
      ) {
        differsFromFixedEast = true;
      }
    }
    expect(differsFromFixedEast).toBe(true);
  });
});

describe('forecast interval truth', () => {
  const clock = { yearIndex: 1, day: 120 };

  test('NEW-01 coverage resolves the target year weather', () => {
    const day = 110;
    const seed = firstSeedWhere(
      (candidate) =>
        dailyWeather(candidate, day).tMaxC !==
        weatherForRunDay({ seed: candidate, yearIndex: 1, day }).tMaxC,
    );
    const year0 = dailyWeather(seed, day).tMaxC;
    const year1 = weatherForRunDay({ seed, yearIndex: 1, day }).tMaxC;
    expect(year1).not.toBe(year0);

    const year1Report = forecastIntervalCoverage(
      [
        {
          targetYearIndex: 1,
          targetDay: day,
          variable: 'tMaxC',
          p10: year1,
          p90: year1,
        },
      ],
      clock,
      seed,
    );
    expect(year1Report.verifiedIntervals).toBe(1);
    expect(year1Report.insideCount).toBe(1);

    const year0Report = forecastIntervalCoverage(
      [
        {
          targetYearIndex: 0,
          targetDay: day,
          variable: 'tMaxC',
          p10: year0,
          p90: year0,
        },
      ],
      clock,
      seed,
    );
    expect(year0Report.insideCount).toBe(1);
  });

  test('NEW-01 an explicit climate is threaded into the truth', () => {
    const seed = 'slice18b-climate';
    // Day 200 is outside the crop-year heat-spike months, so a neutral regime
    // leaves tMaxC identical to the legacy generator.
    const day = 200;
    const weather = dailyWeather(seed, day);
    const clockAt = { yearIndex: 0, day: day + 1 };
    const submission = {
      targetYearIndex: 0,
      targetDay: day,
      variable: 'tMaxC',
      p10: weather.tMaxC,
      p90: weather.tMaxC,
    };
    const neutralRegime: ClimateRegimeState = {
      id: 'neutral-slice18b',
      regimeId: 'climate-neutral',
      kind: 'neutral',
      startedYearIndex: 0,
      startedDay: 1,
      endsYearIndex: 5,
      endsDay: 365,
      severity: 0,
      precipitationMultiplier: 1,
      temperatureDeltaC: 0,
      growingSeasonShiftDays: 0,
    };
    const neutralClimate: ClimateState = { regime: neutralRegime };
    expect(
      forecastIntervalCoverage([submission], clockAt, seed, {
        climate: neutralClimate,
      }).insideCount,
    ).toBe(1);

    const droughtClimate: ClimateState = {
      regime: {
        ...neutralRegime,
        id: 'drought-slice18b',
        regimeId: 'climate-drought',
        kind: 'drought',
        severity: 1,
        precipitationMultiplier: 0.7,
        temperatureDeltaC: 4,
      },
    };
    expect(
      forecastIntervalCoverage([submission], clockAt, seed, {
        climate: droughtClimate,
      }).insideCount,
    ).toBe(0);
  });

  test('F09-04 unknown variables are not scored against the rain indicator', () => {
    const seed = 'slice18b-unknown';
    const day = 120;
    const clockAt = { yearIndex: 0, day: day + 1 };
    const submissions = [
      {
        targetYearIndex: 0,
        targetDay: day,
        variable: 'price',
        p10: 0,
        p90: 1_000,
      },
    ];
    expect(
      forecastIntervalCoverage(submissions, clockAt, seed).verifiedIntervals,
    ).toBe(0);
    expect(
      forecastIntervalCoverage(submissions, clockAt, seed, {
        price: () => 500,
      }).insideCount,
    ).toBe(1);

    const weather = dailyWeather(seed, day);
    expect(
      forecastIntervalCoverage(
        [
          {
            targetYearIndex: 0,
            targetDay: day,
            variable: 'tMaxC',
            p10: weather.tMaxC,
            p90: weather.tMaxC,
          },
        ],
        clockAt,
        seed,
      ).verifiedIntervals,
    ).toBe(1);
  });
});

describe('disaster campaign arming', () => {
  test('NEW-01 a running campaign blocks a second arm without charging', async () => {
    const run = await createRun({ seed: 'slice18b-campaign' });
    const entry = eventsToolEntries.find(
      ({ tool }) => tool.name === 'arm_disaster_campaign',
    );
    if (entry === undefined) throw new TypeError('missing arm tool');
    const invoke = (state: FarmState, args: Record<string, unknown>) =>
      entry.tool.invoke(state, args, { seed: 'slice18b-campaign' });

    const activeState: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 0, day: 101 },
      runConfig: {
        ...run.state.runConfig,
        activeDisasterCampaign: {
          campaignId: 'derecho_recovery',
          startDay: 100,
        },
      },
    };
    const blocked = invoke(activeState, {
      campaignId: 'wet_spring_chain',
      startDay: 150,
    });
    expect(blocked.code).toBe('ALREADY_ACTIVE');
    expect(blocked.state).toBe(activeState);

    const expiredState: FarmState = {
      ...activeState,
      clock: { ...activeState.clock, day: 200 },
    };
    const allowed = invoke(expiredState, {
      campaignId: 'missing-campaign',
      startDay: 150,
    });
    expect(allowed.code).toBe('UNKNOWN_ID');
  });
});
