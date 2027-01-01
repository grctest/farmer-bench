/** Agronomy system. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  POLLINATION_FORAGE_OVERRIDE_KEYS,
  pollinationForageWeather,
  resolvePollinationForageWeather,
} from '../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { HEAT_DOME_TRIGGER_TEMP_C } from '../../../src/farmbench/engine/events.ts';
import {
  createCropStand,
  gddForDay,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { applyNutrients } from '../../../src/farmbench/engine/soil.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { FLOWERING_HEAT_RULES } from '../../../src/farmbench/engine/timing-curves.ts';
import {
  advanceClimateState,
  dailyWeather,
  fieldWeather,
  fieldWeatherProfileForField,
  relativeHumidityForDay,
  weatherForField,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#agronomy system]]
describe('agronomy system', () => {
  test('updates soil and accrues GDD over a tick', () => {
    const state = buildStartingState(catalog);
    const agronomy = createAgronomySystem(10);
    const next = runTick(state, [agronomy], { seed: 'seed-1' }, undefined, { allowPartialSystems: true });
    const field = next.fields[0];
    expect(field).toBeDefined();
    expect(field?.gddAccrued).toBeGreaterThanOrEqual(0);
    expect(next.fields[0]?.soil.waterMm).toBeGreaterThan(0);
  });

  test('zone spray damage decays at Night', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const zoned = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? ({
              ...candidate,
              zones: [
                { id: 'Z-01', acres: candidate.acres, sprayDamage: 0.4 },
              ] as unknown as NonNullable<typeof candidate.zones>,
            } as typeof candidate)
          : candidate,
      ),
    };
    const next = runTick(
      zoned,
      [createAgronomySystem(10)],
      { seed: 'zone-spray-decay' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const zone = next.fields.find((candidate) => candidate.id === field.id)
      ?.zones?.[0] as { sprayDamage?: number } | undefined;
    // Same provisional Night fade the field-level damage uses.
    expect(zone?.sprayDamage).toBeCloseTo(0.36, 6);
  }, 30_000);

  test('trafficability can change over days', () => {
    const state = buildStartingState(catalog);
    const agronomy = createAgronomySystem(10);
    let current = state;
    const trafficableDays: boolean[] = [];
    for (let tickIndex = 0; tickIndex < 10; tickIndex += 1) {
      current = runTick(current, [agronomy], { seed: 'seed-1' }, undefined, { allowPartialSystems: true });
      trafficableDays.push(current.fields[0]?.trafficable ?? false);
    }
    expect(trafficableDays.length).toBe(10);
  });

  test('dry but unfrozen soil remains trafficable', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const agronomy = createAgronomySystem(10);
    const dryState = {
      ...state,
      fields: [
        {
          ...field,
          soil: {
            ...field.soil,
            waterMm: field.soil.wiltingPointMm,
          },
        },
      ],
    };

    const next = runTick(dryState, [agronomy], { seed: 'dry-field' }, undefined, { allowPartialSystems: true });
    expect(next.fields[0]?.trafficable).toBe(true);
  });

  test('saturated soil is not trafficable even when crop water stress is low', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const agronomy = createAgronomySystem(10);
    const saturatedState = {
      ...state,
      fields: [
        {
          ...field,
          soil: {
            ...field.soil,
            waterMm: field.soil.fieldCapacityMm,
          },
        },
      ],
    };

    const next = runTick(saturatedState, [agronomy], {
      seed: 'saturated-field',
    }, undefined, { allowPartialSystems: true });
    expect(next.fields[0]?.trafficable).toBe(false);
  });

  test('accrues one daily GDD total across four phase ticks', () => {
    const seed = 'daily-agronomy';
    const state = buildStartingState(catalog);
    const agronomy = createAgronomySystem(10);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const weather = fieldWeather(dailyWeather(seed, 1), seed, field.id, 1);
    const expectedGdd = Math.max(0, (weather.tMinC + weather.tMaxC) / 2 - 10);
    let current = state;
    for (let tick = 0; tick < 4; tick += 1) {
      current = runTick(current, [agronomy], { seed }, undefined, { allowPartialSystems: true });
    }
    expect(current.clock.day).toBe(2);
    expect(current.fields[0]?.gddAccrued).toBe(expectedGdd);
  });

  test('caps crop thermal time at its profile upper temperature', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');

    let hotSeed: string | undefined;
    let hotDay: number | undefined;
    let hotWeather: ReturnType<typeof fieldWeather> | undefined;
    for (
      let seedIndex = 0;
      seedIndex < 100 && hotSeed === undefined;
      seedIndex += 1
    ) {
      const seed = `upper-gdd-${seedIndex}`;
      for (let day = 180; day <= 250; day += 1) {
        const weather = fieldWeather(
          dailyWeather(seed, day),
          seed,
          field.id,
          day,
        );
        if (weather.tMaxC > 30) {
          hotSeed = seed;
          hotDay = day;
          hotWeather = weather;
          break;
        }
      }
    }
    if (
      hotSeed === undefined ||
      hotDay === undefined ||
      hotWeather === undefined
    ) {
      throw new Error('could not find hot weather for the GDD cap test');
    }

    const clock = clockAtTick((hotDay - 1) * 4);
    const cropStand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: 1_000,
      plantingDay: hotDay,
      plantingYear: clock.yearIndex,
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
    });
    const fields = state.fields.map((candidate, index) =>
      index === 0 ? { ...candidate, cropStand } : candidate,
    );
    const climate = advanceClimateState(state.climate, clock, hotSeed);
    const next = runTick(
      {
        ...state,
        ...(climate === undefined ? {} : { climate }),
        clock,
        fields,
      },
      [createAgronomySystem(10)],
      { seed: hotSeed },
    undefined, { allowPartialSystems: true });
    const liveWeather = fieldWeather(
      weatherForRunDay({
        seed: hotSeed,
        climate,
        yearIndex: clock.yearIndex,
        day: clock.day,
      }),
      hotSeed,
      field.id,
      clock.day,
      fieldWeatherProfileForField(field),
    );
    const expectedGdd =
      gddForDay(
        10,
        liveWeather.tMinC,
        liveWeather.tMaxC,
        30,
        climate?.regime?.growingSeasonShiftDays ?? 0,
      ) / 4;
    expect(expectedGdd).toBeLessThan(
      Math.max(0, (liveWeather.tMinC + liveWeather.tMaxC) / 2 - 10) / 4,
    );
    expect(next.fields[0]?.cropStand?.gddAccrued).toBeCloseTo(expectedGdd);
    expect(next.fields[0]?.gddAccrued).toBeCloseTo(expectedGdd);
  });

  test('soil nutrient supply changes crop uptake and nutrient stress', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: -100,
        gddTarget: 1_000,
        plantingDay: state.clock.day,
        plantingYear: state.clock.yearIndex,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 500,
          harvestCostCentsPerUnit: 100,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      gddAccrued: 500,
    };
    const lowNutrients = {
      ...field,
      cropStand,
      soil: {
        ...field.soil,
        nitrogenKgHa: 0,
        nitrateNitrogenKgHa: 0,
        ammoniumNitrogenKgHa: 0,
        phosphorusKgHa: 0,
        potassiumKgHa: 0,
      },
    };
    const highNutrients = {
      ...field,
      cropStand,
      soil: applyNutrients(field.soil, {
        nitrogenKgHa: 1_000,
        phosphorusKgHa: 1_000,
        potassiumKgHa: 1_000,
      }),
    };
    const agronomy = createAgronomySystem(10);
    const low = runTick({ ...state, fields: [lowNutrients] }, [agronomy], {
      seed: 'nutrient-stress',
    }, undefined, { allowPartialSystems: true }).fields[0]?.cropStand;
    const high = runTick({ ...state, fields: [highNutrients] }, [agronomy], {
      seed: 'nutrient-stress',
    }, undefined, { allowPartialSystems: true }).fields[0]?.cropStand;

    expect(low?.qualityAccumulator?.nutrientQualitySum).toBeLessThan(
      high?.qualityAccumulator?.nutrientQualitySum ?? 0,
    );
    expect(low?.soilNutrientUptakeKgHa?.nitrogenKgHa).toBeLessThan(
      high?.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0,
    );
  });

  test('pollination changes crop growth only during a dry flowering day', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    let seed: string | undefined;
    let weather = fieldWeather(
      dailyWeather('pollination-0', 1),
      'pollination-0',
      field.id,
      1,
    );
    for (let index = 0; index < 1000 && weather.precipMm > 0; index += 1) {
      seed = `pollination-${index + 1}`;
      weather = fieldWeather(dailyWeather(seed, 1), seed, field.id, 1);
    }
    if (weather.precipMm > 0) throw new Error('no dry test weather found');
    seed ??= 'pollination-0';

    const cropStand = {
      ...createCropStand({
        cropId: 'soybean',
        baseTempC: (weather.tMinC + weather.tMaxC) / 2 - 5,
        gddTarget: 1_000,
        plantingDay: state.clock.day,
        plantingYear: state.clock.yearIndex,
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
      gddAccrued: 600,
      stage: 'flowering' as const,
    };
    const cropField = { ...field, acres: 1, cropStand };
    const beeState = {
      ...state,
      fields: [cropField],
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 10_000,
            honeyKg: 0,
            miteLevel: 0,
          },
          valueCents: 0,
        },
      ],
    };
    const noBeeState = { ...beeState, apiary: [] };
    const agronomy = createAgronomySystem(10);
    const runDay = (initial: typeof state) => {
      let current = initial;
      for (let tick = 0; tick < 4; tick += 1) {
        current = runTick(current, [agronomy], { seed }, undefined, { allowPartialSystems: true });
      }
      return current.fields[0]?.cropStand;
    };

    const noBees = runDay(noBeeState);
    const withBees = runDay(beeState);
    expect(noBees?.qualityHistory.at(-1)?.pollinationFactor).toBeCloseTo(
      0.9625,
    );
    expect(withBees?.qualityHistory.at(-1)?.pollinationFactor).toBeCloseTo(
      0.985225,
    );
    expect(withBees?.biologicalYieldPerAcre).toBeGreaterThan(
      noBees?.biologicalYieldPerAcre ?? 0,
    );
  });

  test('applies spatial weather independently to each field', () => {
    const seed = 'field-weather';
    const state = buildStartingState(catalog);
    const firstField = state.fields[0];
    if (firstField === undefined) throw new Error('missing starting field');
    const secondField = { ...firstField, id: 'F-002' };
    const regional = dailyWeather(seed, 1);
    const localFirst = fieldWeather(regional, seed, firstField.id, 1);
    const localSecond = fieldWeather(regional, seed, secondField.id, 1);
    const next = runTick(
      { ...state, fields: [firstField, secondField] },
      [createAgronomySystem(10)],
      { seed },
    undefined, { allowPartialSystems: true });

    expect(next.fields[0]?.gddAccrued).toBe(
      Math.max(0, (localFirst.tMinC + localFirst.tMaxC) / 2 - 10) / 4,
    );
    expect(next.fields[1]?.gddAccrued).toBe(
      Math.max(0, (localSecond.tMinC + localSecond.tMaxC) / 2 - 10) / 4,
    );
    expect(localFirst).not.toEqual(localSecond);
  });

  test('a seeded hot flowering day arms crop-specific heat shatter', () => {
    const seed = 'e19-cool-0';
    const day = 174;
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const local = weatherForField({
      seed,
      yearIndex: state.clock.yearIndex,
      day,
      fieldId: field.id,
      profile: fieldWeatherProfileForField(field),
    });
    expect(local.tMaxC).toBeGreaterThan(FLOWERING_HEAT_RULES.canola.thresholdC);
    expect(local.tMaxC).toBeLessThan(HEAT_DOME_TRIGGER_TEMP_C);
    const cropStand = {
      ...createCropStand({
        cropId: 'canola',
        baseTempC: 10,
        gddTarget: 1_000,
        plantingDay: day - 70,
        plantingYear: state.clock.yearIndex,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 500,
          harvestCostCentsPerUnit: 100,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      gddAccrued: 600,
      stage: 'flowering' as const,
    };
    const fields = state.fields.map((candidate, index) =>
      index === 0 ? { ...candidate, cropStand } : candidate,
    );
    const next = runTick(
      {
        ...state,
        clock: clockAtTick((day - 1) * 4 + 3),
        fields,
      },
      [createAgronomySystem(10)],
      { seed },
    undefined, { allowPartialSystems: true });
    expect(next.fields[0]?.cropStand?.stage).toBe('failed');
    expect(next.fields[0]?.cropStand?.deathCause).toBe('heat');
  });
});

// @lat: [[crops#Crops and soil#Yield and harvest]]
describe('E29 weather-truthful pollination forage overrides', () => {
  test('forage weather resolves from seeded daily weather, not caller fields', () => {
    const seed = 'e29-forage';
    const day = 180;
    const daily = dailyWeather(seed, day);
    const truthful = resolvePollinationForageWeather({ seed, day });
    const overridden = resolvePollinationForageWeather({
      seed,
      day,
      tMinC: -40,
      tMaxC: -40,
      windMs: 30,
      precipMm: 100,
      airTemperatureC: -40,
      relativeHumidityPct: 0,
    });
    expect(overridden.factor).toBe(truthful.factor);
    expect(overridden.source).toBe('weather');
    expect(overridden.ignoredArgs).toEqual([
      'tMinC',
      'tMaxC',
      'windMs',
      'precipMm',
      'airTemperatureC',
      'relativeHumidityPct',
    ]);
    expect(truthful.ignoredArgs).toEqual([]);
    expect(truthful.factor).toBe(
      pollinationForageWeather({
        tMinC: daily.tMinC,
        tMaxC: daily.tMaxC,
        windMs: daily.windMs,
        precipMm: daily.precipMm,
      }),
    );
  });

  test('published humidity uses the weather humidity authority', () => {
    const seed = 'e29-humidity';
    const day = 200;
    const daily = dailyWeather(seed, day);
    const resolution = resolvePollinationForageWeather({
      seed,
      day,
      relativeHumidityPct: 0,
    });
    expect(resolution.relativeHumidityPct).toBe(
      relativeHumidityForDay(seed, day, daily),
    );
    expect(resolution.relativeHumidityPct).not.toBe(0);
  });

  test('override disclosure is deterministic and drought suppresses rain', () => {
    const first = resolvePollinationForageWeather({
      seed: 'e29-determinism',
      day: 200,
      tMinC: 99,
    });
    const second = resolvePollinationForageWeather({
      seed: 'e29-determinism',
      day: 200,
      tMinC: -99,
    });
    expect(first).toEqual(second);
    expect(first.ignoredArgs).toEqual(['tMinC']);
    expect(POLLINATION_FORAGE_OVERRIDE_KEYS).toContain('precipMm');
    expect(
      resolvePollinationForageWeather({ seed: 'e29-drought', day: 1 }).factor,
    ).toBeGreaterThanOrEqual(
      resolvePollinationForageWeather({
        seed: 'e29-drought',
        day: 1,
        drought: true,
      }).factor,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createAgronomySystem).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(fieldWeather).not.toBeAny();
expectTypeOf(gddForDay).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
