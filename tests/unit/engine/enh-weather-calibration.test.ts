/**
 * Phase 5 W5.3 weather/agronomy calibration:
 * - hail background share is a documented calibration constant, not a silent
 *   magic number, and is applied consistently at the swath edge;
 * - climate regime multipliers are catalog-registered and applied exactly once;
 * - frost chains carry across consecutive nights and the crop-year boundary;
 * - light-sensitive maturity (S-01) responds to day length and has a
 *   counterfactual, while in-year maturity on seed 1 stays unreachable.
 */
import { describe, expect, test } from 'bun:test';
import { loadClimateCatalog } from '../../../src/farmbench/catalog/climate.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import {
  createAgronomySystem,
  quarterlyCropGdd,
} from '../../../src/farmbench/engine/agronomy.ts';
import {
  WET_DRY_MARKOV,
  WET_REGIME_PROBABILITY_MULTIPLIER,
  wetProbability,
} from '../../../src/farmbench/engine/calibrated-weather.ts';
import { dayLengthHours } from '../../../src/farmbench/engine/chill-photoperiod.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  evaluateCropKillGates,
  HAIL_BACKGROUND_INTENSITY_SHARE,
  HAIL_KILL_THRESHOLD,
} from '../../../src/farmbench/engine/crop-kill-gates.ts';
import { HAIL_EVENT_INTENSITY } from '../../../src/farmbench/engine/crop-zones.ts';
import { isEventActive } from '../../../src/farmbench/engine/events.ts';
import {
  advanceCropStandTick,
  type CropStand,
  createCropStand,
  photoperiodFactor,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { ClimateRegimeState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { EventState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { ClimateState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  cropDayOrdinal,
  frostGuardActiveOn,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  assertClimateRegimeShapeMatchesCatalog,
  dailyWeather,
  fieldWeatherProfileForField,
  hailSwathIntensity,
  REGIME_SOLAR_WIND,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#enh-weather-calibration]]
const catalog = await loadCatalogBundle();
const climateCatalog = await loadClimateCatalog();

const UNIFORM_SENSITIVITIES = [
  1 / 6,
  1 / 6,
  1 / 6,
  1 / 6,
  1 / 6,
  1 / 6,
] as const;

function cornStand(day = 1, yearIndex = 0): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: 1_425,
      plantingDay: day,
      plantingYear: yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'vegetative' as const,
  };
}

function wheatStand() {
  return {
    ...createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 0,
      upperTempC: 25,
      gddTarget: 1_650,
      plantingDay: 250,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 80,
      yieldUnit: 'bu/ac',
      vernalizationIncluded: true,
    }),
    // Full chill so the test isolates the day-length response.
    vernalizationHours: 600,
  };
}

/** Field location that puts a field `offsetM` off the seeded swath centreline. */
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

/** Runs one agronomy night with an active hail event on field F-001. */
function hailNight(input: { seed: string; day: number; stage?: string }) {
  const state = buildStartingState(catalog);
  const clock = clockAtTick((input.day - 1) * 4 + 3);
  const event: EventState = {
    id: `EV-${input.day}-hail`,
    eventId: 'hail',
    name: 'Hail',
    day: input.day,
    yearIndex: clock.yearIndex,
    phase: 'night',
    startTick: (input.day - 1) * 4,
    expiresAtTick: input.day * 4 + 4,
    severity: 'medium',
    affectedSystems: ['agronomy'],
  };
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = {
    ...cornStand(1, 0),
    ...(input.stage === undefined ? {} : { stage: input.stage }),
  };
  const next = runTick(
    {
      ...state,
      clock,
      events: [event],
      fields: state.fields.map((candidate, index) =>
        index === 0 ? { ...candidate, cropStand: stand } : candidate,
      ),
    },
    [createAgronomySystem(10)],
    { seed: input.seed },
  undefined, { allowPartialSystems: true });
  const settled = next.fields[0];
  if (settled === undefined) throw new Error('missing settled field');
  return { next, field: settled, clock: next.clock };
}

describe('hail swath calibration', () => {
  test('the background share is zero and out-of-swath stands are spared', () => {
    expect(HAIL_BACKGROUND_INTENSITY_SHARE).toBe(0);
    for (const regional of Object.values(HAIL_EVENT_INTENSITY)) {
      const background = Math.min(
        1,
        regional * HAIL_BACKGROUND_INTENSITY_SHARE,
      );
      expect(background).toBeLessThan(HAIL_KILL_THRESHOLD);
      expect(
        evaluateCropKillGates({
          stage: 'emergence',
          cropId: 'corn',
          hailIntensity: background,
        }).killCause,
      ).toBeNull();
    }
    // The in-band gate is still the only hail kill authority.
    expect(
      evaluateCropKillGates({
        stage: 'emergence',
        cropId: 'corn',
        hailIntensity: HAIL_KILL_THRESHOLD,
      }).killCause,
    ).toBe('hail');
  });

  test('the swath edge is strictly positive while one metre outside is zero', () => {
    const width = 600;
    for (const seed of ['hail-edge-a', 'hail-edge-b', 'hail-edge-c']) {
      for (const day of [120, 200, 260]) {
        const intensityAt = (offsetM: number): number =>
          hailSwathIntensity({
            seed,
            day,
            fieldId: 'F-EDGE',
            windDirectionDeg: 90,
            swathWidthM: width,
            locationM: locationAtBandOffset(seed, day, 90, offsetM),
          });
        const edge = intensityAt(width / 2 - 1);
        expect(edge).toBeGreaterThan(0);
        expect(intensityAt(width / 2 + 1)).toBe(0);
      }
    }
  });

  test('agronomy spares the out-of-swath field and damages the in-band field', () => {
    const outside = hailNight({ seed: 'hail-out/0', day: 120 });
    const outsideProfile = fieldWeatherProfileForField(outside.field);
    const outsideWeather = weatherForRunDay({
      seed: 'hail-out/0',
      yearIndex: 0,
      day: 120,
    });
    expect(
      hailSwathIntensity({
        seed: 'hail-out/0',
        day: 120,
        fieldId: outside.field.id,
        windDirectionDeg: outsideWeather.windDirectionDeg,
        ...(outsideProfile.locationM === undefined
          ? {}
          : { locationM: outsideProfile.locationM }),
      }),
    ).toBe(0);
    // Out-of-swath fields take no hail damage at all.
    expect(outside.field.cropStand?.hailDamagePct).toBeUndefined();

    const inside = hailNight({ seed: 'hail-t/2', day: 120 });
    const insideProfile = fieldWeatherProfileForField(inside.field);
    const local = weatherForRunDay({
      seed: 'hail-t/2',
      yearIndex: 0,
      day: 120,
    });
    const swath = hailSwathIntensity({
      seed: 'hail-t/2',
      day: 120,
      fieldId: inside.field.id,
      windDirectionDeg: local.windDirectionDeg,
      ...(insideProfile.locationM === undefined
        ? {}
        : { locationM: insideProfile.locationM }),
    });
    expect(swath).toBeGreaterThan(0);
    const regional = HAIL_EVENT_INTENSITY['medium'] ?? 0.7;
    // Vegetative stage weight is 0.7 in hailDamageFactor; damage is a 0..1 fraction.
    expect(inside.field.cropStand?.hailDamagePct).toBeCloseTo(
      regional * swath * (insideProfile.hailRiskMultiplier ?? 1) * 0.7,
      6,
    );
  }, 20_000);

  test('a non-lethal grain_fill hail day persists a cumulative hail yield factor', () => {
    const inside = hailNight({
      seed: 'hail-t/2',
      day: 120,
      stage: 'grain_fill',
    });
    const profile = fieldWeatherProfileForField(inside.field);
    const local = weatherForRunDay({
      seed: 'hail-t/2',
      yearIndex: 0,
      day: 120,
    });
    const swath = hailSwathIntensity({
      seed: 'hail-t/2',
      day: 120,
      fieldId: inside.field.id,
      windDirectionDeg: local.windDirectionDeg,
      ...(profile.locationM === undefined
        ? {}
        : { locationM: profile.locationM }),
    });
    const regional = HAIL_EVENT_INTENSITY['medium'] ?? 0.7;
    const expectedFactor =
      1 - regional * swath * (profile.hailRiskMultiplier ?? 1) * 0.45;
    expect(inside.field.cropStand?.hailYieldFactor).toBeCloseTo(
      expectedFactor,
      5,
    );
    // A non-lethal hail hit moves realised yield by a calibrated share, not ~0.
    expect(inside.field.cropStand?.hailYieldFactor ?? 1).toBeLessThan(0.95);
  });
});

describe('climate regime multipliers', () => {
  const kinds = ['neutral', 'drought', 'wet', 'heat', 'cool'] as const;
  const days = [10, 50, 250, 350];
  const seed = 'regime-calibration';
  const severity = 0.8;
  const labelFor = (kind: (typeof kinds)[number]) =>
    kind === 'drought' || kind === 'heat'
      ? 'dry'
      : kind === 'wet' || kind === 'cool'
        ? 'wet'
        : 'normal';
  const regimeFor = (kind: (typeof kinds)[number]): ClimateRegimeState => {
    const definition = climateCatalog.regimes.find(
      (regime) => regime.kind === kind,
    );
    if (definition === undefined) throw new Error(`missing regime ${kind}`);
    return {
      id: `cal-${kind}`,
      regimeId: definition.id,
      kind,
      startedYearIndex: 0,
      startedDay: 1,
      endsYearIndex: 0,
      endsDay: 365,
      severity,
      precipitationMultiplier: definition.precipitation_multiplier,
      temperatureDeltaC: definition.temperature_delta_c,
      growingSeasonShiftDays: definition.growing_season_shift_days,
    };
  };

  test('each registered shift is applied exactly once per day', () => {
    for (const kind of kinds) {
      const regime = regimeFor(kind);
      const climate: ClimateState = { regime };
      const solarWind = REGIME_SOLAR_WIND[kind];
      for (const day of days) {
        const base = dailyWeather(seed, day, labelFor(kind));
        const got = weatherForRunDay({ seed, climate, yearIndex: 0, day });
        const delta = (regime.temperatureDeltaC ?? 0) * severity;
        expect(got.tMaxC).toBe(Math.round((base.tMaxC + delta) * 10) / 10);
        expect(got.tMinC).toBe(
          Math.round((base.tMinC + delta * 0.5) * 10) / 10,
        );
        expect(got.precipMm).toBe(
          Math.max(
            0,
            Math.round(
              base.precipMm *
                (1 + ((regime.precipitationMultiplier ?? 1) - 1) * severity) *
                10,
            ) / 10,
          ),
        );
        expect(got.solarMj).toBe(
          Math.max(
            1,
            Math.round(
              base.solarMj *
                (1 + (solarWind.solarMultiplier - 1) * severity) *
                10,
            ) / 10,
          ),
        );
        if (base.precipMm < 20) {
          expect(got.windMs).toBe(
            Math.max(
              0,
              Math.round(
                base.windMs *
                  (1 + (solarWind.windMultiplier - 1) * severity) *
                  10,
              ) / 10,
            ),
          );
        }
      }
    }
  });

  test('the catalog is the registered authority for regime shifts', () => {
    expect(() =>
      assertClimateRegimeShapeMatchesCatalog(climateCatalog),
    ).not.toThrow();
    const drifted = {
      ...climateCatalog,
      regimes: climateCatalog.regimes.map((regime) =>
        regime.kind === 'drought'
          ? { ...regime, precipitation_multiplier: 0.5 }
          : regime,
      ),
    };
    expect(() => assertClimateRegimeShapeMatchesCatalog(drifted)).toThrow();
  });

  test('wet-day frequency is a separate authority from precipitation amount', () => {
    // One Markov multiplier per wet-day probability, never squared.
    expect(wetProbability('JJA', false, 'wet')).toBeCloseTo(
      Math.min(
        1,
        WET_DRY_MARKOV.JJA.wetAfterDry * WET_REGIME_PROBABILITY_MULTIPLIER.wet,
      ),
      12,
    );
    expect(wetProbability('JJA', false, 'dry')).toBeCloseTo(
      WET_DRY_MARKOV.JJA.wetAfterDry * WET_REGIME_PROBABILITY_MULTIPLIER.dry,
      12,
    );
    expect(wetProbability('JJA', false, 'dry')).toBeLessThan(
      wetProbability('JJA', false, 'normal'),
    );
    expect(wetProbability('JJA', false, 'normal')).toBeLessThan(
      wetProbability('JJA', false, 'wet'),
    );
    const wetDays = (regime: 'dry' | 'normal' | 'wet') =>
      Array.from({ length: 365 }, (_, index) => index + 1).filter(
        (day) => dailyWeather('1', day, regime).isWetDay,
      ).length;
    expect(wetDays('dry')).toBeLessThan(wetDays('normal'));
    expect(wetDays('normal')).toBeLessThan(wetDays('wet'));
  });

  test('growing-season shift enters thermal time once', () => {
    const thermal = quarterlyCropGdd(cornStand(), 5, 25, 100, 10, 0);
    expect(quarterlyCropGdd(cornStand(), 5, 25, 100, 10, 10)).toBeCloseTo(
      thermal * 1.1,
      10,
    );
    expect(quarterlyCropGdd(cornStand(), 5, 25, 100, 10, -7)).toBeCloseTo(
      thermal * (1 - 0.07),
      10,
    );
  });
});

describe('frost chains', () => {
  test('a same-night guard stays authoritative across the year boundary', () => {
    expect(cropDayOrdinal(0, 365)).toBe(365);
    expect(cropDayOrdinal(1, 1)).toBe(366);
    expect(frostGuardActiveOn(366, 1, 1)).toBe(true);
    expect(frostGuardActiveOn(365, 1, 1)).toBe(false);
    expect(frostGuardActiveOn(365, 0, 365)).toBe(true);
    expect(frostGuardActiveOn(undefined, 1, 1)).toBe(false);
  });

  test('consecutive frost nights each enter the season quality average', () => {
    const frostNight = (stand: CropStand, day: number, yearIndex: number) =>
      advanceCropStandTick(stand, {
        day,
        yearIndex,
        phase: 'night',
        gdd: 10,
        quality: {
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 0.5,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          sensitivities: UNIFORM_SENSITIVITIES,
        },
      });
    const clearNight = (stand: CropStand, day: number, yearIndex: number) =>
      advanceCropStandTick(stand, {
        day,
        yearIndex,
        phase: 'night',
        gdd: 10,
        quality: {
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          sensitivities: UNIFORM_SENSITIVITIES,
        },
      });

    const first = frostNight(cornStand(), 364, 0);
    const secondFrost = frostNight(first, 365, 0);
    const followedByClear = clearNight(first, 365, 0);
    expect(secondFrost.qualityHistory).toHaveLength(2);
    expect(secondFrost.cumulativeQuality).toBeCloseTo(0.5 ** (1 / 6), 10);
    expect(followedByClear.cumulativeQuality).toBeCloseTo(0.75 ** (1 / 6), 10);
    expect(secondFrost.cumulativeQuality).toBeLessThan(
      followedByClear.cumulativeQuality,
    );

    // The chain is continuous over the year boundary.
    const lastNightOfYear = frostNight(cornStand(), 365, 0);
    const firstNightOfNextYear = frostNight(lastNightOfYear, 1, 1);
    expect(
      firstNightOfNextYear.qualityHistory.map((record) => [
        record.yearIndex,
        record.day,
      ]),
    ).toEqual([
      [0, 365],
      [1, 1],
    ]);
  });

  test('a kill night is terminal and a one-night guard does not chain', () => {
    const hardFrost = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      frostMinC: -3,
    });
    expect(hardFrost.killCause).toBe('frost');
    expect(hardFrost.gradedFrostFactor).toBe(0);

    const guarded = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      frostMinC: -3,
      guardedLastNight: true,
      frostGuardSurvivalFactor: 0.7,
    });
    expect(guarded.killCause).toBeNull();
    expect(guarded.frostSurvivalFactor).toBe(0.7);

    // The guard was stamped for one night only: the next hard frost kills.
    const nextNight = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      frostMinC: -3,
    });
    expect(nextNight.killCause).toBe('frost');

    const failed = { ...cornStand(), stage: 'failed' as const };
    expect(clearNightStand(failed)).toBe(failed);
  });

  test('FB-11-02 a frost guard is a rescue and never discounts a frost-free night', () => {
    const noFrostGuarded = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      frostMinC: 2,
      guardedLastNight: true,
      frostGuardSurvivalFactor: 0.85,
    });
    expect(noFrostGuarded.frostSurvivalFactor).toBe(1);
    expect(noFrostGuarded.gradedFrostFactor).toBe(1);
    expect(
      noFrostGuarded.frostSurvivalFactor * noFrostGuarded.gradedFrostFactor,
    ).toBe(1);

    const lethalGuarded = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      frostMinC: -5,
      guardedLastNight: true,
      frostGuardSurvivalFactor: 0.7,
    });
    expect(lethalGuarded.killCause).toBeNull();
    expect(lethalGuarded.frostSurvivalFactor).toBe(0.7);
    expect(lethalGuarded.gradedFrostFactor).toBe(1);
  });

  test('a frost event spanning the year boundary stays active by tick', () => {
    const event: EventState = {
      id: 'EV-FROST-BOUNDARY',
      eventId: 'frost',
      name: 'Frost',
      day: 365,
      yearIndex: 0,
      phase: 'night',
      startTick: 1_458,
      expiresAtTick: 1_466,
      severity: 'medium',
      affectedSystems: ['agronomy'],
    };
    // Day 365 night is tick 1459; day 1 of the next year is 1463.
    expect(isEventActive([event], 'frost', 1_459)).toBe(true);
    expect(isEventActive([event], 'frost', 1_463)).toBe(true);
    expect(isEventActive([event], 'frost', 1_466)).toBe(false);
  });
});

function clearNightStand(stand: CropStand) {
  return advanceCropStandTick(stand, {
    day: 10,
    yearIndex: 0,
    phase: 'night',
    gdd: 10,
    quality: {
      waterQuality: 1,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 1,
      managementQuality: 1,
      sensitivities: UNIFORM_SENSITIVITIES,
    },
  });
}

describe('light-sensitive maturity (S-01)', () => {
  const solar = { seed: '1', solarMj: 15.3 };

  test('winter wheat maturity responds to day length', () => {
    const stand = wheatStand();
    const longDay = quarterlyCropGdd(stand, 5, 20, 172, 10, 0, solar, 0);
    const shortDay = quarterlyCropGdd(stand, 5, 20, 355, 10, 0, solar, 0);
    expect(longDay).toBeGreaterThan(shortDay);
    expect(
      photoperiodFactor(dayLengthHours(172, 42.03), 12, 0.5),
    ).toBeGreaterThan(1);
    expect(photoperiodFactor(dayLengthHours(355, 42.03), 12, 0.5)).toBeLessThan(
      1,
    );
  });

  test('the day-neutral counterfactual is light-blind', () => {
    const counterfactual = {
      ...wheatStand(),
      vernalizationIncluded: false,
    };
    const longDay = quarterlyCropGdd(
      counterfactual,
      5,
      20,
      172,
      10,
      0,
      solar,
      0,
    );
    const shortDay = quarterlyCropGdd(
      counterfactual,
      5,
      20,
      355,
      10,
      0,
      solar,
      0,
    );
    expect(longDay).toBe(shortDay);
  });

  test('maturity timing differs between light-paced and light-blind paths', () => {
    const stand = wheatStand();
    const counterfactual = { ...stand, vernalizationIncluded: false };
    const accruedOver = (candidate: CropStand, days: number): number => {
      let accrued = 0;
      for (let index = 0; index < days; index += 1) {
        const day = ((250 - 1 + index) % 365) + 1;
        const yearIndex = Math.floor((250 - 1 + index) / 365);
        const weather = dailyWeather('1', day);
        accrued += quarterlyCropGdd(
          candidate,
          weather.tMinC,
          weather.tMaxC,
          day,
          10,
          0,
          { seed: '1', solarMj: weather.solarMj },
          yearIndex,
        );
      }
      return accrued;
    };
    // Sown into autumn short days: the long-day stand develops slower than
    // its light-blind counterfactual over the first 30 days.
    expect(accruedOver(stand, 30)).toBeLessThan(
      accruedOver(counterfactual, 30),
    );
  });

  test('S-01 reproduces: no in-year maturity on seed 1, with or without light', () => {
    const stand = wheatStand();
    const counterfactual = { ...stand, vernalizationIncluded: false };
    let paced = 0;
    let lightBlind = 0;
    for (let day = 250; day <= 365; day += 1) {
      const weather = dailyWeather('1', day);
      const solarInput = { seed: '1', solarMj: weather.solarMj };
      paced += quarterlyCropGdd(
        stand,
        weather.tMinC,
        weather.tMaxC,
        day,
        10,
        0,
        solarInput,
        0,
      );
      lightBlind += quarterlyCropGdd(
        counterfactual,
        weather.tMinC,
        weather.tMaxC,
        day,
        10,
        0,
        solarInput,
        0,
      );
    }
    expect(paced).toBeLessThan(stand.gddTarget);
    expect(lightBlind).toBeLessThan(stand.gddTarget);
    // The mechanism exists: removing the day-length gate changes the pace.
    expect(lightBlind).toBeGreaterThan(paced);
  });

  test('the default opening has no light-sensitive stand', () => {
    const state = buildStartingState(catalog);
    expect(state.fields.every((field) => field.cropStand === undefined)).toBe(
      true,
    );
    const vernalizing = catalog.crops.crops
      .filter((crop) => crop.gdd.vernalization_included === true)
      .map((crop) => crop.id);
    expect(vernalizing).toEqual(['winter_wheat']);
  });
});
