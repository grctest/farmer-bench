/** Weather generator. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { ClimateCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { wetProbability } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  cellWeatherInputs,
  hailSwathForDay,
  standardCellWeatherFor,
} from '../../../src/farmbench/engine/spatial/weather-field.ts';
import {
  convectiveCellForDay,
  dailyWeather,
  fieldWeather,
  forecastIntervalCoverage,
  forecastWeather,
  forecastWeatherWithConfidence,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
  relativeHumidityForDay,
  tightenForecastInterval,
  validateDailyWeather,
  validateRelativeHumidityPct,
  weatherForRunDay,
  weatherForStateRead,
  weatherMonthForRunDay,
  weatherYear,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#weather generator]]
describe('forecast interval honesty', () => {
  test('a signed temperature interval stays coherent below zero', () => {
    const subZero = { p10: -4.2, p50: -2.5, p90: -0.8 };
    const tightened = tightenForecastInterval(subZero, 0.6);
    expect(tightened.p10).toBeLessThanOrEqual(tightened.p90);
    expect(tightened.p10).toBeLessThan(0);
    expect(tightened.p90).toBeLessThan(0);
  });

  test('a physical floor is applied to both tails, never just p10', () => {
    const nearZero = { p10: -0.4, p50: 0.1, p90: 0.6 };
    const clamped = tightenForecastInterval(nearZero, 1, 0);
    expect(clamped.p10).toBeGreaterThanOrEqual(0);
    expect(clamped.p90).toBeGreaterThanOrEqual(clamped.p10);
  });

  test('interval coverage is scored only for submissions with bounds', () => {
    const weather = dailyWeather('coverage-seed', 100);
    const clock = { yearIndex: 0, day: 101 };
    const report = forecastIntervalCoverage(
      [
        {
          targetYearIndex: 0,
          targetDay: 100,
          variable: 'tMinC',
          p10: weather.tMinC - 1,
          p90: weather.tMinC + 1,
        },
        { targetYearIndex: 0, targetDay: 100, variable: 'tMinC' },
      ],
      clock,
      'coverage-seed',
    );
    expect(report.verifiedIntervals).toBe(1);
    expect(report.insideCount).toBe(1);
    expect(report.coverage).toBe(1);
  });
});

describe('weather generator', () => {
  test('maps run days to March-through-February weather normals', () => {
    expect([1, 32, 276, 307, 338, 365].map(weatherMonthForRunDay)).toEqual([
      3, 4, 12, 1, 2, 2,
    ]);
  });

  test('is deterministic for the same seed and day', () => {
    const firstForecast = dailyWeather('seed-1', 100);
    const secondForecast = dailyWeather('seed-1', 100);
    expect(firstForecast).toEqual(secondForecast);
  });

  test('differs across seeds', () => {
    const firstForecast = dailyWeather('seed-1', 100);
    const secondForecast = dailyWeather('seed-2', 100);
    expect(firstForecast).not.toEqual(secondForecast);
  });

  test('draws a fresh season for later crop years', () => {
    const yearZero = dailyWeather('seed-1', 100, 'normal', 0);
    const yearOne = dailyWeather('seed-1', 100, 'normal', 1);
    expect(yearZero).toEqual(dailyWeather('seed-1', 100));
    expect(yearOne).not.toEqual(yearZero);
    expect(yearOne).toEqual(dailyWeather('seed-1', 100, 'normal', 1));
  });

  test('covers all 365 days with valid ranges', () => {
    const year = weatherYear('seed-1');
    expect(year).toHaveLength(365);
    for (const day of year) {
      expect(day.tMaxC).toBeGreaterThan(day.tMinC);
      expect(day.precipMm).toBeGreaterThanOrEqual(0);
      expect(day.et0Mm).toBeGreaterThan(0);
    }
  });

  test('summer is warmer than winter on average', () => {
    const year = weatherYear('seed-1');
    const winter =
      year.slice(0, 30).reduce((total, day) => total + day.tMaxC, 0) / 30;
    const summer =
      year.slice(150, 180).reduce((total, day) => total + day.tMaxC, 0) / 30;
    expect(summer).toBeGreaterThan(winter);
  });

  test('monthly temperature means and rainfall match the normal table', () => {
    const monthlyNormals = [
      { tMin: -1, tMax: 10, precip: 45, days: 31 },
      { tMin: 5, tMax: 17, precip: 80, days: 30 },
      { tMin: 11, tMax: 23, precip: 105, days: 31 },
      { tMin: 16, tMax: 28, precip: 115, days: 30 },
      { tMin: 18, tMax: 30, precip: 100, days: 31 },
      { tMin: 17, tMax: 29, precip: 100, days: 31 },
      { tMin: 12, tMax: 25, precip: 80, days: 30 },
      { tMin: 6, tMax: 18, precip: 60, days: 31 },
      { tMin: -1, tMax: 9, precip: 40, days: 30 },
      { tMin: -6, tMax: 3, precip: 30, days: 31 },
      { tMin: -8, tMax: 1, precip: 25, days: 31 },
      { tMin: -6, tMax: 4, precip: 25, days: 28 },
    ];
    const sampleDays = [1, 32, 62, 93, 123, 154, 185, 215, 246, 276, 307, 338];
    const sampleCount = 2_000;

    for (
      let monthIndex = 0;
      monthIndex < monthlyNormals.length;
      monthIndex += 1
    ) {
      const expected = monthlyNormals[monthIndex];
      const sampleDay = sampleDays[monthIndex];
      expect(expected).toBeDefined();
      expect(sampleDay).toBeDefined();
      if (expected === undefined || sampleDay === undefined) {
        throw new Error('monthly weather calibration fixture is incomplete');
      }

      let sumMin = 0;
      let sumMax = 0;
      let sumPrecip = 0;
      let sumMinSquared = 0;
      let sumMaxSquared = 0;
      let allRangesValid = true;
      for (let sample = 0; sample < sampleCount; sample += 1) {
        const weather = dailyWeather(
          `monthly-cal-${monthIndex}-${sample}`,
          sampleDay,
        );
        sumMin += weather.tMinC;
        sumMax += weather.tMaxC;
        sumPrecip += weather.precipMm;
        sumMinSquared += weather.tMinC ** 2;
        sumMaxSquared += weather.tMaxC ** 2;
        if (weather.tMaxC <= weather.tMinC) allRangesValid = false;
      }

      const meanMin = sumMin / sampleCount;
      const meanMax = sumMax / sampleCount;
      const meanPrecip = sumPrecip / sampleCount;
      const minVariance = sumMinSquared / sampleCount - meanMin ** 2;
      const maxVariance = sumMaxSquared / sampleCount - meanMax ** 2;
      expect(allRangesValid).toBe(true);
      expect(Math.abs(meanMin - expected.tMin)).toBeLessThan(0.1);
      expect(Math.abs(meanMax - expected.tMax)).toBeLessThan(0.1);
      const monthlyMeanMm = expected.precip / expected.days;
      expect(Math.abs(meanPrecip - monthlyMeanMm)).toBeLessThan(
        Math.max(0.7, monthlyMeanMm * 0.3),
      );
      expect(minVariance).toBeGreaterThan(1.5);
      expect(minVariance).toBeLessThan(1.85);
      expect(maxVariance).toBeGreaterThan(1.5);
      expect(maxVariance).toBeLessThan(1.85);
    }
  });

  test('temperature anomalies persist across adjacent days', () => {
    const sampleCount = 2_000;
    let sumToday = 0;
    let sumTomorrow = 0;
    let sumTodaySquared = 0;
    let sumTomorrowSquared = 0;
    let sumCrossProduct = 0;
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const seed = `weather-persistence-${sample}`;
      const today = dailyWeather(seed, 100).tMaxC - 28;
      const tomorrow = dailyWeather(seed, 101).tMaxC - 28;
      sumToday += today;
      sumTomorrow += tomorrow;
      sumTodaySquared += today ** 2;
      sumTomorrowSquared += tomorrow ** 2;
      sumCrossProduct += today * tomorrow;
    }
    const covariance =
      sumCrossProduct / sampleCount -
      (sumToday / sampleCount) * (sumTomorrow / sampleCount);
    const varianceToday =
      sumTodaySquared / sampleCount - (sumToday / sampleCount) ** 2;
    const varianceTomorrow =
      sumTomorrowSquared / sampleCount - (sumTomorrow / sampleCount) ** 2;
    const correlation =
      covariance / Math.sqrt(varianceToday * varianceTomorrow);
    expect(correlation).toBeGreaterThan(0.35);
    expect(correlation).toBeLessThan(0.75);
  });

  test('wet-day occurrence follows the calibrated seasonal Markov chain', () => {
    const sampleCount = 2_000;
    let wetToday = 0;
    let wetTomorrowAfterWet = 0;
    let wetTomorrowAfterDry = 0;
    let dryToday = 0;
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const seed = `rain-persistence-${sample}`;
      const todayIsWet = dailyWeather(seed, 100).isWetDay === true;
      const tomorrowIsWet = dailyWeather(seed, 101).isWetDay === true;
      if (todayIsWet) {
        wetToday += 1;
        if (tomorrowIsWet) wetTomorrowAfterWet += 1;
      } else {
        dryToday += 1;
        if (tomorrowIsWet) wetTomorrowAfterDry += 1;
      }
    }

    expect(wetToday / sampleCount).toBeGreaterThan(0.2);
    expect(wetToday / sampleCount).toBeLessThan(0.4);
    expect(wetTomorrowAfterWet / wetToday).toBeCloseTo(
      wetProbability('JJA', true),
      1,
    );
    expect(wetTomorrowAfterDry / dryToday).toBeCloseTo(
      wetProbability('JJA', false),
      1,
    );
  });

  test('rejects invalid days', () => {
    expect(() => dailyWeather('s', 0)).toThrow(RangeError);
    expect(() => dailyWeather('s', 366)).toThrow(RangeError);
  });

  test('forecasts are deterministic, horizon-sensitive, and target-addressed', () => {
    const sameForecast = forecastWeather('forecast-test', 120, 4, 116);
    expect(sameForecast).toEqual(forecastWeather('forecast-test', 120, 4, 116));
    expect(forecastWeather('forecast-test', 120, 0, 120)).not.toEqual(
      sameForecast,
    );

    const errorsByHorizon = (horizon: number) =>
      Array.from({ length: 64 }, (_, index) => {
        const seed = `forecast-seed-${index}`;
        const forecast = forecastWeather(seed, 120, horizon, 120 - horizon);
        return Math.abs(forecast.tMaxC - dailyWeather(seed, 120).tMaxC);
      });
    const meanError = (errors: number[]) =>
      errors.reduce((sum, error) => sum + error, 0) / errors.length;
    expect(meanError(errorsByHorizon(7))).toBeGreaterThan(
      meanError(errorsByHorizon(0)),
    );
    expect(
      forecastWeather('forecast-test', 120, 1, 119).tMaxC -
        dailyWeather('forecast-test', 120).tMaxC,
    ).not.toBe(
      forecastWeather('forecast-test', 121, 2, 119).tMaxC -
        dailyWeather('forecast-test', 121).tMaxC,
    );
  });

  test('rejects invalid forecast windows', () => {
    expect(() => forecastWeather('seed', 120, 8)).toThrow(RangeError);
    expect(() => forecastWeather('seed', 120, 1, 120)).toThrow(RangeError);
  });

  test('central 80% temperature bands calibrate across 10,000 seeds', () => {
    const horizons = [0, 3, 7];
    const sampleCounts = [3_334, 3_333, 3_333];
    for (
      let horizonIndex = 0;
      horizonIndex < horizons.length;
      horizonIndex += 1
    ) {
      const horizonDays = horizons[horizonIndex];
      const sampleCountPerHorizon = sampleCounts[horizonIndex];
      if (horizonDays === undefined || sampleCountPerHorizon === undefined) {
        throw new Error('forecast calibration fixture is incomplete');
      }
      let covered = 0;
      for (let index = 0; index < sampleCountPerHorizon; index += 1) {
        const seed = `forecast-calibration-${horizonDays}-${index}`;
        const targetDay = 120;
        const forecast = forecastWeatherWithConfidence(
          seed,
          targetDay,
          horizonDays,
          targetDay - horizonDays,
        );
        const truth = weatherForRunDay({ seed, yearIndex: 0, day: targetDay });
        const interval = forecast.confidence.tMinC;
        if (truth.tMinC >= interval.p10 && truth.tMinC <= interval.p90) {
          covered += 1;
        }
      }
      const coverage = covered / sampleCountPerHorizon;
      expect(coverage).toBeGreaterThan(0.77);
      expect(coverage).toBeLessThan(0.85);
    }
  });

  test('confidence bands widen with forecast horizon', () => {
    const narrow = forecastWeatherWithConfidence('band-test', 120, 1, 119);
    const wide = forecastWeatherWithConfidence('band-test', 120, 7, 113);
    expect(
      wide.confidence.tMinC.p90 - wide.confidence.tMinC.p10,
    ).toBeGreaterThan(
      narrow.confidence.tMinC.p90 - narrow.confidence.tMinC.p10,
    );
    expect(
      wide.confidence.precipMm.p90 - wide.confidence.precipMm.p10,
    ).toBeGreaterThan(
      narrow.confidence.precipMm.p90 - narrow.confidence.precipMm.p10,
    );
  });

  test('field weather is deterministic and specific to the field', () => {
    const regional = dailyWeather('spatial-test', 120);
    const first = fieldWeather(regional, 'spatial-test', 'F-001', 120);
    expect(first).toEqual(fieldWeather(regional, 'spatial-test', 'F-001', 120));
    expect(first).not.toEqual(
      fieldWeather(regional, 'spatial-test', 'F-002', 120),
    );
    expect(() => fieldWeather(regional, 'spatial-test', '', 120)).toThrow(
      RangeError,
    );
  });

  test('generated days carry bounded deterministic humidity', () => {
    const year = weatherYear('humidity-sweep');
    for (const day of year) {
      expect(day.relativeHumidityPct).toBeGreaterThanOrEqual(30);
      expect(day.relativeHumidityPct).toBeLessThanOrEqual(98);
      validateDailyWeather(day);
    }
    expect(dailyWeather('humidity-sweep', 180)).toEqual(
      dailyWeather('humidity-sweep', 180),
    );
    expect(NEUTRAL_RELATIVE_HUMIDITY_PCT).toBe(65);
  });

  test('humid model runs wetter on rainy days than hot dry days', () => {
    const rainy = relativeHumidityForDay('humidity-contrast', 180, {
      tMinC: 15,
      tMaxC: 20,
      precipMm: 12,
    });
    const hotDry = relativeHumidityForDay('humidity-contrast', 180, {
      tMinC: 20,
      tMaxC: 34,
      precipMm: 0,
    });
    expect(rainy).toBeGreaterThan(hotDry);
    expect(() =>
      relativeHumidityForDay('humidity-contrast', 0, {
        tMinC: 15,
        tMaxC: 20,
        precipMm: 0,
      }),
    ).toThrow(RangeError);
    expect(() => validateRelativeHumidityPct(-1)).toThrow(RangeError);
    expect(() => validateRelativeHumidityPct(101)).toThrow(RangeError);
    expect(() =>
      validateDailyWeather({
        ...dailyWeather('humidity-contrast', 180),
        relativeHumidityPct: 101,
      }),
    ).toThrow(RangeError);
  });

  test('forecasts carry humidity with horizon-widening bands', () => {
    const point = forecastWeather('humidity-forecast', 180, 3, 177);
    expect(point.relativeHumidityPct).toBeGreaterThanOrEqual(0);
    expect(point.relativeHumidityPct).toBeLessThanOrEqual(100);
    const narrow = forecastWeatherWithConfidence('humidity-band', 180, 1, 179);
    const wide = forecastWeatherWithConfidence('humidity-band', 180, 7, 173);
    expect(narrow.confidence.relativeHumidityPct.p50).toBe(
      narrow.point.relativeHumidityPct,
    );
    expect(
      wide.confidence.relativeHumidityPct.p90 -
        wide.confidence.relativeHumidityPct.p10,
    ).toBeGreaterThan(
      narrow.confidence.relativeHumidityPct.p90 -
        narrow.confidence.relativeHumidityPct.p10,
    );
  });

  test('field weather preserves the regional humidity reading', () => {
    const regional = dailyWeather('humidity-spatial', 180);
    expect(
      fieldWeather(regional, 'humidity-spatial', 'F-001', 180)
        .relativeHumidityPct,
    ).toBe(regional.relativeHumidityPct);
  });
});

// @lat: [[weather#Weather and climate#Daily weather]]
describe('single regime-aware weather resolver', () => {
  /** Builds a catalog that forces exactly one regime for every draw. */
  function forcedCatalog(
    kind: ClimateCatalog['regimes'][number]['kind'],
  ): ClimateCatalog {
    return {
      schema_version: 1,
      regimes: [
        {
          id: `climate-${kind}`,
          name: `Forced ${kind}`,
          kind,
          min_years: 1,
          max_years: 3,
          annual_probability: 1,
          precipitation_multiplier: 1,
          temperature_delta_c: 0,
          growing_season_shift_days: 0,
          provenance: { source: 'estimate', confidence: 'low' },
        },
      ],
    };
  }

  test('is deterministic and is the sole source for every read path', () => {
    const input = {
      seed: 'resolver-seed',
      climate: undefined,
      yearIndex: 2,
      day: 180,
    };
    const first = weatherForStateRead(input);
    expect(first).toBeDefined();
    expect(first).toEqual(weatherForStateRead(input));
    expect(first).toEqual(weatherForRunDay(input));
    expect(weatherForStateRead({ ...input, seed: undefined })).toBeUndefined();
  });

  test('threads the climate catalog through the shared resolver', () => {
    const base = { seed: 'catalog-seed', yearIndex: 0, day: 170 };
    const wet = weatherForStateRead({
      ...base,
      climateCatalog: forcedCatalog('wet'),
    });
    const drought = weatherForStateRead({
      ...base,
      climateCatalog: forcedCatalog('drought'),
    });
    expect(wet).toBeDefined();
    expect(drought).toBeDefined();
    expect(wet).toEqual(
      weatherForRunDay({ ...base, climateCatalog: forcedCatalog('wet') }),
    );
    expect(wet?.solarMj).not.toBe(drought?.solarMj);
    expect(wet?.windMs).not.toBe(drought?.windMs);
  });

  test('applies storm gust and regime solar/wind only inside the resolver', () => {
    const climate = {
      regime: {
        id: 'R-WET',
        regimeId: 'wet',
        kind: 'wet' as const,
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 2,
        endsDay: 365,
        severity: 1,
      },
    };
    const seed = 'gust-seed';
    const resolved = weatherForStateRead({
      seed,
      climate,
      yearIndex: 0,
      day: 180,
    });
    expect(resolved).toEqual(
      weatherForRunDay({ seed, climate, yearIndex: 0, day: 180 }),
    );
    const generator = dailyWeather(seed, 180);
    expect(resolved?.solarMj).toBeLessThan(generator.solarMj);
    expect(resolved?.windMs).toBeGreaterThan(generator.windMs);
    const stormDays = Array.from(
      { length: 365 },
      (_, index) => index + 1,
    ).filter((day) => {
      const weather = weatherForStateRead({ seed, climate, yearIndex: 0, day });
      return weather !== undefined && weather.precipMm >= 20;
    });
    expect(stormDays.length).toBeGreaterThan(0);
    const stormDay = stormDays[0];
    if (stormDay !== undefined) {
      const stormWeather = weatherForStateRead({
        seed,
        climate,
        yearIndex: 0,
        day: stormDay,
      });
      expect(stormWeather?.windMs ?? 0).toBeGreaterThanOrEqual(8);
    }
  });
});

// @lat: [[weather#Weather and climate#Field weather]]
describe('spatial field-weather geometry authority', () => {
  const day = 120;
  const seed = 'geometry-authority-seed';
  const fieldId = 'F-GEO';

  test('swath geometry is seeded by field id and day', () => {
    const first = hailSwathForDay(seed, fieldId, day, 1, 90);
    expect(first).toEqual(hailSwathForDay(seed, fieldId, day, 1, 90));
    expect(first.active).toBe(true);
    expect(first).not.toEqual(hailSwathForDay(seed, fieldId, day + 1, 1, 90));
    expect(first).not.toEqual(hailSwathForDay(seed, 'F-OTHER', day, 1, 90));
  });

  test('field placement shifts swath geometry deterministically', () => {
    const locationM = { xM: 3_000, yM: -1_200 };
    const placed = hailSwathForDay(seed, fieldId, day, 1, 90, locationM);
    expect(placed).toEqual(
      hailSwathForDay(seed, fieldId, day, 1, 90, locationM),
    );
    expect(placed.centreU).not.toBe(
      hailSwathForDay(seed, fieldId, day, 1, 90).centreU,
    );
  });

  test('standard cell weather uses one location-authoritative geometry', () => {
    const weather = dailyWeather(seed, day);
    const storm = convectiveCellForDay(seed, day);
    const input = {
      seed,
      fieldId,
      weather,
      day,
      widthM: 10_000,
      lengthM: 10_000,
      cols: 4,
      rows: 4,
      col: 3,
      row: 3,
    };
    const onStorm = standardCellWeatherFor({
      ...input,
      locationM: { xM: storm.xM, yM: storm.yM },
    });
    const offStorm = standardCellWeatherFor({
      ...input,
      locationM: { xM: storm.xM + 20_000, yM: storm.yM + 20_000 },
    });
    expect(onStorm.correlation).toBeGreaterThan(offStorm.correlation);
    expect(standardCellWeatherFor(input).correlation).toBe(
      standardCellWeatherFor(input).correlation,
    );
  });

  test('shelter multipliers scale cell swath damage without a regional floor', () => {
    const weather = dailyWeather(seed, day);
    const swath = hailSwathForDay(seed, fieldId, day, 1, 90);
    const cols = 21;
    const col = Math.round(swath.centreU * (cols - 1));
    const base = {
      seed,
      fieldId,
      weather,
      day,
      widthM: 10_000,
      lengthM: 10_000,
      cols,
      rows: 4,
      row: 0,
      col,
      hailProbability: 1,
    };
    const unsheltered = standardCellWeatherFor(base).hailSwath01 ?? 0;
    const halfSheltered =
      standardCellWeatherFor({
        ...base,
        profile: { hailRiskMultiplier: 0.5 },
      }).hailSwath01 ?? 0;
    const sheltered =
      standardCellWeatherFor({
        ...base,
        profile: { hailRiskMultiplier: 0 },
      }).hailSwath01 ?? 0;
    expect(unsheltered).toBeGreaterThan(0);
    expect(halfSheltered).toBeCloseTo(unsheltered * 0.5, 10);
    expect(sheltered).toBe(0);
  });

  test('cell inputs apply the CellWeatherDelta and share the wet-day blend', () => {
    const weather = dailyWeather(seed, day);
    const delta = {
      tempDeltaC: 0.5,
      precipFactor: 0.5,
      hailSwath01: 0,
      driftExposure01: 0,
    };
    const wired = cellWeatherInputs(
      weather.precipMm,
      weather.tMinC,
      weather.tMaxC,
      delta,
    );
    expect(wired.precipMm).toBeCloseTo(weather.precipMm * 0.5, 10);
    expect(wired.tMinC).toBe(Math.round((weather.tMinC + 0.5) * 10) / 10);
    expect(wired.tMaxC).toBe(Math.round((weather.tMaxC + 0.5) * 10) / 10);
    const standard = standardCellWeatherFor({
      seed,
      fieldId,
      weather,
      day,
      widthM: 10_000,
      lengthM: 10_000,
      cols: 4,
      rows: 4,
      col: 1,
      row: 1,
    });
    expect(standard.precipMm).toBeLessThanOrEqual(
      weather.precipMm * 1.75 + 0.1,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(NEUTRAL_RELATIVE_HUMIDITY_PCT).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(fieldWeather).not.toBeAny();
expectTypeOf(forecastWeather).not.toBeAny();
expectTypeOf(forecastWeatherWithConfidence).not.toBeAny();
expectTypeOf(relativeHumidityForDay).not.toBeAny();
expectTypeOf(validateDailyWeather).not.toBeAny();
expectTypeOf(validateRelativeHumidityPct).not.toBeAny();
expectTypeOf(weatherMonthForRunDay).not.toBeAny();
expectTypeOf(weatherYear).not.toBeAny();
