/** Calibrated weather and moisture values from Plan 29 batch 4. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  AMES_ANCHOR,
  amesPrecipitationAnchorGapMm,
  CALIBRATED_DRYDOWN,
  CALIBRATED_EXTREMES,
  CALIBRATED_WEATHER_SOURCE,
  coherentRegimeSequence,
  convectiveRainCorrelation,
  extremeAnnualProbability,
  extremeEnabled,
  extremeSeverityMidpoint,
  gammaPrecipMm,
  isWhiplashSequence,
  LIVE_NORMAL_ANNUAL_PRECIP_MM,
  meteorologicalSeasonForMonth,
  PRECIPITATION_GAMMA,
  precipitationGammaMeanMm,
  SPATIAL_WEATHER_CORRELATION,
  soybeanEmcMoisturePct,
  soybeanShatterBushelsPerAcre,
  spatialCorrelationPasses,
  WET_DRY_MARKOV,
  wetProbability,
} from '../../../src/farmbench/engine/calibrated-weather.ts';
import { calibratedDrydownRatePctPerDay } from '../../../src/farmbench/engine/harvest-moisture.ts';
import {
  convectiveRainCorrelation as wiredConvectiveDecay,
  PRECIPITATION_GAMMA as wiredGamma,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#calibrated weather and moisture (Plan 29 batch 4)]]
describe('calibrated weather and moisture (Plan 29 batch 4)', () => {
  test('Ames anchor and annual normals are calibrated with an explicit gap', () => {
    expect(CALIBRATED_WEATHER_SOURCE.edition).toContain('1991-2020');
    expect(AMES_ANCHOR.stationIds).toEqual(['USW00014933', 'AMW']);
    expect(AMES_ANCHOR.latitudeDeg).toBe(42.03);
    expect(AMES_ANCHOR.longitudeDeg).toBe(-93.62);
    expect(AMES_ANCHOR.annualPrecipitationMm).toBe(959);
    expect(AMES_ANCHOR.annualPrecipitationIn).toBe(37.75);
    expect(AMES_ANCHOR.meanTemperatureC).toBe(9.2);
    expect(AMES_ANCHOR.meanTemperatureF).toBe(48.6);
    expect(AMES_ANCHOR.wetDaysPerYear).toBe(101.8);
    expect(AMES_ANCHOR.solarMjPerM2PerDay).toBe(15.3);
    expect(AMES_ANCHOR.et0MmPerDay).toBe(3.2);
    expect(AMES_ANCHOR.wetDayThresholdMm).toBe(0.25);
    expect(LIVE_NORMAL_ANNUAL_PRECIP_MM).toBe(805);
    expect(amesPrecipitationAnchorGapMm()).toBe(154);
  });

  test('season mapping and coherence reject drought-flood whiplash', () => {
    expect(meteorologicalSeasonForMonth(4)).toBe('MAM');
    expect(meteorologicalSeasonForMonth(7)).toBe('JJA');
    expect(meteorologicalSeasonForMonth(10)).toBe('SON');
    expect(meteorologicalSeasonForMonth(1)).toBe('DJF');
    expect(isWhiplashSequence(['dry', 'wet', 'dry'])).toBe(true);
    expect(isWhiplashSequence(['wet', 'dry', 'wet'])).toBe(true);
    expect(isWhiplashSequence(['dry', 'normal', 'wet'])).toBe(false);
    expect(coherentRegimeSequence(['dry', 'wet', 'dry'])).toEqual([
      'dry',
      'wet',
      'normal',
    ]);
  });

  test('wet/dry Markov transitions are per-season and state-conditional', () => {
    expect(WET_DRY_MARKOV.MAM).toEqual({
      wetAfterWet: 0.26,
      wetAfterDry: 0.48,
    });
    expect(WET_DRY_MARKOV.JJA.wetAfterWet).toBe(0.21);
    expect(WET_DRY_MARKOV.SON.wetAfterDry).toBe(0.39);
    expect(WET_DRY_MARKOV.DJF.wetAfterWet).toBe(0.15);
    expect(wetProbability('MAM', true)).toBe(0.26);
    expect(wetProbability('MAM', false)).toBe(0.48);
  });

  test('Gamma amounts use the summer/spring bands and seed-stable draws', () => {
    expect(PRECIPITATION_GAMMA.summerConvective).toEqual({
      shape: 0.65,
      scaleMm: 18.2,
    });
    expect(PRECIPITATION_GAMMA.springStratiform).toEqual({
      shape: 0.88,
      scaleMm: 9.5,
    });
    expect(precipitationGammaMeanMm('summerConvective')).toBeCloseTo(11.83, 10);
    expect(precipitationGammaMeanMm('springStratiform')).toBeCloseTo(8.36, 10);
    const first = gammaPrecipMm('summerConvective', 'weather-seed', 42);
    expect(gammaPrecipMm('summerConvective', 'weather-seed', 42)).toBe(first);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(wiredGamma).toBe(PRECIPITATION_GAMMA);
    expect(() => gammaPrecipMm('summerConvective', 'weather-seed', 0)).toThrow(
      RangeError,
    );
  });

  test('spatial rain decay and countywide correlation thresholds are calibrated', () => {
    expect(SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm).toBe(8.5);
    expect(SPATIAL_WEATHER_CORRELATION.minimumTemperatureCorrelation).toBe(
      0.98,
    );
    expect(convectiveRainCorrelation(0)).toBe(1);
    expect(convectiveRainCorrelation(8.5)).toBeCloseTo(Math.exp(-1), 10);
    expect(spatialCorrelationPasses(0.99, 0.985)).toBe(true);
    expect(spatialCorrelationPasses(0.97, 0.99)).toBe(false);
    expect(wiredConvectiveDecay(8.5)).toBeCloseTo(Math.exp(-1), 10);
  });

  test('extreme return intervals, impact bands and toggles are explicit', () => {
    expect(CALIBRATED_EXTREMES.map((extreme) => extreme.id)).toEqual([
      'derecho',
      'major_flood',
      'severe_drought',
      'heat_dome',
      'severe_hail',
      'late_spring_frost',
      'early_autumn_freeze',
      'blizzard',
    ]);
    expect(extremeAnnualProbability('severe_hail')).toBeCloseTo(1 / 3, 10);
    expect(extremeAnnualProbability('derecho')).toBeCloseTo(1 / 17.5, 10);
    expect(extremeSeverityMidpoint('derecho', 'cornYieldLoss')).toBe(0.5);
    expect(extremeSeverityMidpoint('blizzard', 'haulingHaltDays')).toBe(4);
    expect(
      extremeSeverityMidpoint('early_autumn_freeze', 'testWeightLossLbBu'),
    ).toBe(3);
    expect(extremeEnabled('blizzard', [])).toBe(false);
    expect(extremeEnabled('blizzard', ['blizzard'])).toBe(true);
  });

  test('drydown, soybean EMC and shatter use the calibrated bands', () => {
    expect(CALIBRATED_DRYDOWN.corn.targetMoisturePct).toBe(15.0);
    expect(CALIBRATED_DRYDOWN.soybean.targetMoisturePct).toBe(13.0);
    expect(calibratedDrydownRatePctPerDay('corn', 5, 1.5)).toBeCloseTo(
      0.15,
      10,
    );
    expect(calibratedDrydownRatePctPerDay('corn', 25, 1.5)).toBeCloseTo(
      0.625,
      10,
    );
    expect(calibratedDrydownRatePctPerDay('corn', 25, 0.2)).toBeCloseTo(
      0.15,
      10,
    );
    expect(calibratedDrydownRatePctPerDay('corn', 25, 0.8)).toBeGreaterThan(
      0.15,
    );
    expect(soybeanEmcMoisturePct(16, 6)).toBeCloseTo(13, 10);
    expect(soybeanShatterBushelsPerAcre(11)).toBe(0);
    expect(soybeanShatterBushelsPerAcre(9)).toBe(1);
  });
});

expectTypeOf(gammaPrecipMm).not.toBeAny();
expectTypeOf(calibratedDrydownRatePctPerDay).not.toBeAny();
