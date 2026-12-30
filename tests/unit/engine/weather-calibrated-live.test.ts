/** Live calibrated weather generation, regimes, spatial rain and work windows. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import {
  AMES_ANCHOR,
  DEFAULT_ENABLED_EXTREME_PACK,
  isWhiplashSequence,
  wetDayStationaryProbability,
} from '../../../src/farmbench/engine/calibrated-weather.ts';
import { resolveRunConfig } from '../../../src/farmbench/engine/run-config.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceClimateState,
  climateRegimeForYear,
  climateRegimeSequence,
  dailyWeather,
  fieldWeather,
  fieldWeatherProfileForField,
  weatherForField,
  weatherForRunDay,
  weatherYear,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[weather#Weather and climate#Daily weather]]
describe('live calibrated weather generation', () => {
  test('wet-day amounts are heavy-tailed and multi-day spells occur', () => {
    const year = weatherYear('live-calibrated-seed');
    const wetDays = year.filter((day) => day.isWetDay === true);
    const expectedWetDays =
      92 * wetDayStationaryProbability('MAM') +
      92 * wetDayStationaryProbability('JJA') +
      91 * wetDayStationaryProbability('SON') +
      90 * wetDayStationaryProbability('DJF');
    expect(wetDays.length).toBeGreaterThan(expectedWetDays * 0.8);
    expect(wetDays.length).toBeLessThan(expectedWetDays * 1.2);
    expect(year.filter((day) => day.precipMm > 25).length).toBeGreaterThan(0);
    const hasSpell = year.some(
      (day, index) =>
        index > 0 &&
        day.isWetDay === true &&
        year[index - 1]?.isWetDay === true,
    );
    expect(hasSpell).toBe(true);
    const markedWet = year.filter((day) => day.precipMm > 0);
    expect(markedWet.every((day) => day.isWetDay === true)).toBe(true);
  });

  test('storm wind exceeds 8 m/s and hot days reach 35 C in the live path', () => {
    const year = weatherYear('extreme-live-seed');
    expect(year.some((day) => day.windMs > 8)).toBe(true);
    let hotDays = 0;
    let stormWindDays = 0;
    for (let day = 1; day <= 365; day += 1) {
      const wx = weatherForRunDay({
        seed: 'extreme-live-seed',
        climate: undefined,
        yearIndex: 0,
        day,
      });
      if (wx.tMaxC >= 35) hotDays += 1;
      if (wx.windMs > 8) stormWindDays += 1;
    }
    expect(hotDays).toBeGreaterThan(0);
    expect(stormWindDays).toBeGreaterThan(0);
  });

  test('solar varies by seed and tracks the Ames anchor', () => {
    const first = weatherYear('solar-seed-one');
    const second = weatherYear('solar-seed-two');
    expect(first[180]?.solarMj).not.toBe(second[180]?.solarMj);
    const mean =
      first.reduce((total, day) => total + day.solarMj, 0) / first.length;
    expect(Math.abs(mean - AMES_ANCHOR.solarMjPerM2PerDay)).toBeLessThan(
      AMES_ANCHOR.solarMjPerM2PerDay * 0.1,
    );
  });
});

// @lat: [[weather#Weather and climate#Climate regimes]]
describe('live climate regimes', () => {
  test('year zero can report a real regime in a scored run', () => {
    let found = false;
    for (let index = 0; index < 12; index += 1) {
      const seed = `regime-year-zero-${index}`;
      const regime = climateRegimeForYear(seed, 0);
      if (regime !== 'neutral') {
        found = true;
        const climate = advanceClimateState(
          undefined,
          { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
          seed,
        );
        expect(climate?.regime?.kind).toBe(regime);
      }
    }
    expect(found).toBe(true);
  });

  test('a persisted regime shifts live solar and wind', () => {
    const makeRegime = (kind: 'neutral' | 'wet' | 'drought') =>
      ({
        climate: {
          regime: {
            id: `CLIMATE-${kind}`,
            regimeId: `climate-${kind}`,
            kind,
            startedYearIndex: 0,
            startedDay: 1,
            endsYearIndex: 1,
            endsDay: 365,
            severity: 1,
          },
        },
      }) as const;
    const base = { seed: 'regime-solar', yearIndex: 0, day: 200 };
    const neutral = weatherForRunDay({ ...base, ...makeRegime('neutral') });
    const wet = weatherForRunDay({ ...base, ...makeRegime('wet') });
    const drought = weatherForRunDay({ ...base, ...makeRegime('drought') });
    expect(wet.solarMj).toBeLessThan(neutral.solarMj);
    expect(drought.solarMj).toBeGreaterThan(neutral.solarMj);
    expect(wet.windMs).toBeGreaterThan(neutral.windMs);
  });

  test('multi-year sequences suppress drought-flood whiplash', () => {
    for (let index = 0; index < 24; index += 1) {
      const sequence = climateRegimeSequence(`whiplash-seed-${index}`, 4);
      expect(
        isWhiplashSequence(
          sequence.map((regime) =>
            regime === 'drought' ? 'dry' : regime === 'wet' ? 'wet' : 'normal',
          ),
        ),
      ).toBe(false);
    }
  });
});

// @lat: [[weather#Weather and climate#Field weather]]
describe('live spatial and microclimate weather', () => {
  test('convective rain is correlated at 2 km and not at 30 km', () => {
    const seed = 'spatial-live-seed';
    let dayWithConvectiveRain = 0;
    for (let day = 1; day <= 365; day += 1) {
      const wx = dailyWeather(seed, day);
      if (wx.isWetDay === true && (wx.convectiveCellIntensity ?? 0) > 0.7) {
        dayWithConvectiveRain = day;
        break;
      }
    }
    expect(dayWithConvectiveRain).toBeGreaterThan(0);
    const cellX =
      (uniform(seed, 'weather', dayWithConvectiveRain, 'convective-cell', 0) -
        0.5) *
      10_000;
    const cellY =
      (uniform(seed, 'weather', dayWithConvectiveRain, 'convective-cell', 1) -
        0.5) *
      10_000;
    const regional = weatherForRunDay({
      seed,
      climate: undefined,
      yearIndex: 0,
      day: dayWithConvectiveRain,
    });
    const near = fieldWeather(regional, seed, 'NEAR', dayWithConvectiveRain, {
      locationM: { xM: cellX + 2_000, yM: cellY },
    });
    const far = fieldWeather(regional, seed, 'FAR', dayWithConvectiveRain, {
      locationM: { xM: cellX + 30_000, yM: cellY },
    });
    expect(near.precipMm).toBeGreaterThan(far.precipMm);
  });

  test('a persisted frost-pocket profile reaches field weather', () => {
    const field = {
      id: 'F-POCKET',
      microclimate: {
        relativeElevationM: -3,
        frostPocketOffsetC: -1.5,
        hailRiskMultiplier: 1.5,
      },
    } as FieldState;
    const profile = fieldWeatherProfileForField(field);
    const regional = weatherForRunDay({
      seed: 'microclimate-seed',
      climate: undefined,
      yearIndex: 0,
      day: 40,
    });
    const plain = fieldWeather(regional, 'microclimate-seed', 'F-POCKET', 40);
    const profiled = fieldWeather(
      regional,
      'microclimate-seed',
      'F-POCKET',
      40,
      profile,
    );
    expect(profiled.tMinC).toBeLessThan(plain.tMinC);
    expect(profile.locationM).toBeDefined();
  });

  test('weatherForField composes regime weather with the field profile', () => {
    const field = {
      id: 'F-COMPOSED',
      microclimate: { frostPocketOffsetC: -2 },
    } as FieldState;
    const regional = weatherForRunDay({
      seed: 'composed-seed',
      climate: undefined,
      yearIndex: 0,
      day: 80,
    });
    const composed = weatherForField({
      seed: 'composed-seed',
      climate: undefined,
      yearIndex: 0,
      day: 80,
      fieldId: field.id,
      profile: fieldWeatherProfileForField(field),
    });
    expect(composed.tMinC).toBeLessThan(regional.tMinC + 1);
  });

  test('far-apart fields decorrelate daily precipitation and dry streaks', () => {
    const seed = 'spatial-decorrelation-seed';
    const seriesFor = (
      fieldId: string,
      locationM: { readonly xM: number; readonly yM: number },
    ): readonly number[] => {
      const rain: number[] = [];
      for (let day = 1; day <= 365; day += 1) {
        rain.push(
          fieldWeather(dailyWeather(seed, day), seed, fieldId, day, {
            locationM,
          }).precipMm,
        );
      }
      return rain;
    };
    const pearson = (left: readonly number[], right: readonly number[]) => {
      const meanLeft =
        left.reduce((sum, value) => sum + value, 0) / left.length;
      const meanRight =
        right.reduce((sum, value) => sum + value, 0) / right.length;
      let numerator = 0;
      let leftVar = 0;
      let rightVar = 0;
      for (let index = 0; index < left.length; index += 1) {
        const x = (left[index] ?? 0) - meanLeft;
        const y = (right[index] ?? 0) - meanRight;
        numerator += x * y;
        leftVar += x * x;
        rightVar += y * y;
      }
      return numerator / Math.sqrt(leftVar * rightVar);
    };
    const dryStats = (values: readonly number[]) => {
      let wetDays = 0;
      let streak = 0;
      let maxDryStreak = 0;
      for (const value of values) {
        if (value > 0) {
          wetDays += 1;
          streak = 0;
        } else {
          streak += 1;
          maxDryStreak = Math.max(maxDryStreak, streak);
        }
      }
      return { wetDays, maxDryStreak };
    };
    const nearA = seriesFor('NEAR-A', { xM: 0, yM: 0 });
    const nearB = seriesFor('NEAR-B', { xM: 200, yM: 0 });
    const farA = seriesFor('FAR-A', { xM: 0, yM: 0 });
    const farB = seriesFor('FAR-B', { xM: 12_000, yM: 0 });
    const nearCorrelation = pearson(nearA, nearB);
    const farCorrelation = pearson(farA, farB);
    expect(nearCorrelation).toBeGreaterThan(0.9);
    expect(farCorrelation).toBeLessThan(0.75);
    expect(nearCorrelation - farCorrelation).toBeGreaterThan(0.2);
    const farAStats = dryStats(farA);
    const farBStats = dryStats(farB);
    expect(farAStats.wetDays).not.toBe(farBStats.wetDays);
    expect(farAStats.maxDryStreak).not.toBe(farBStats.maxDryStreak);
  });
});

describe('default calibrated packs', () => {
  test('run config arms every calibrated extreme in standard runs', async () => {
    const catalog = await loadCatalogBundle();
    const config = resolveRunConfig(catalog);
    expect(config.enabledExtremePack).toEqual(DEFAULT_ENABLED_EXTREME_PACK);
  });
});
