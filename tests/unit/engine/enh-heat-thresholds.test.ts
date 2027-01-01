/** Heat-dome arming versus per-crop flowering heat-kill thresholds. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import {
  createAgronomySystem,
  FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT,
  floweringHeatMinimumHotDays,
} from '../../../src/farmbench/engine/agronomy.ts';
import { DEFAULT_ENABLED_EXTREME_PACK } from '../../../src/farmbench/engine/calibrated-weather.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  createEventSystem,
  HEAT_DOME_REQUIRED_HOT_DAYS,
  heatDomeArmedForYear,
  heatDomeHotDayThresholdC,
  heatDomeTriggerBand,
  hotDayStreak,
} from '../../../src/farmbench/engine/events.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { FLOWERING_HEAT_RULES } from '../../../src/farmbench/engine/timing-curves.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#enh-heat-thresholds]]
const catalog = await loadCatalogBundle();

describe('heat-dome arming requires the calibrated multi-day spell', () => {
  const domeCatalog: EventsCatalog = {
    ...catalog.events,
    events: catalog.events.events.filter((event) => event.id === 'heat_dome'),
  };
  const domeSystem = createEventSystem(domeCatalog);

  const runDomeNight = (seed: string, day: number) => {
    const initial = buildStartingState(catalog);
    const night = {
      ...initial.clock,
      yearIndex: 0,
      day,
      phase: 'night' as const,
      ticks: (day - 1) * 4 + 3,
    };
    return domeSystem
      .run({ ...initial, clock: night }, { completedClock: night, seed })
      .events.filter((event) => event.eventId === 'heat_dome');
  };

  const findArmedSpell = (): {
    readonly seed: string;
    readonly spellDay: number;
    readonly singleHotDay: number;
  } => {
    const thresholdC = heatDomeHotDayThresholdC();
    for (let index = 0; index < 200; index += 1) {
      const seed = String(index);
      if (!heatDomeArmedForYear(seed, 0, DEFAULT_ENABLED_EXTREME_PACK)) {
        continue;
      }
      let streak = 0;
      let spellDay = 0;
      let singleHotDay = 0;
      for (let day = 1; day <= 365; day += 1) {
        const hot =
          weatherForRunDay({ seed, yearIndex: 0, day }).tMaxC >= thresholdC;
        streak = hot ? streak + 1 : 0;
        if (hot && singleHotDay === 0) singleHotDay = day;
        if (streak >= HEAT_DOME_REQUIRED_HOT_DAYS) {
          spellDay = day;
          break;
        }
      }
      if (spellDay > 0 && singleHotDay > 0) {
        return { seed, spellDay, singleHotDay };
      }
    }
    throw new Error('no armed seed with a multi-day heat spell');
  };

  const scenario = findArmedSpell();

  test('the published band carries the dome threshold', () => {
    expect(HEAT_DOME_REQUIRED_HOT_DAYS).toBeGreaterThan(1);
    expect(heatDomeTriggerBand().requiredHotDays).toBe(
      HEAT_DOME_REQUIRED_HOT_DAYS,
    );
  });

  test('a single hot day does not arm the dome', () => {
    expect(
      hotDayStreak(scenario.seed, undefined, 0, scenario.singleHotDay),
    ).toBe(1);
    expect(runDomeNight(scenario.seed, scenario.singleHotDay)).toHaveLength(0);
  });

  test('a multi-day spell arms the dome', () => {
    expect(
      hotDayStreak(scenario.seed, undefined, 0, scenario.spellDay),
    ).toBeGreaterThanOrEqual(HEAT_DOME_REQUIRED_HOT_DAYS);
    const spellEvents = runDomeNight(scenario.seed, scenario.spellDay);
    expect(spellEvents.length).toBeGreaterThan(0);
  });
});

describe('flowering heat-kill uses each crop minimum, not the dome threshold', () => {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');

  const hotFieldDayCache = new Map<
    keyof typeof FLOWERING_HEAT_RULES,
    { readonly seed: string; readonly day: number }
  >();
  const findHotFieldDay = (
    cropId: keyof typeof FLOWERING_HEAT_RULES,
  ): { readonly seed: string; readonly day: number } => {
    const cached = hotFieldDayCache.get(cropId);
    if (cached !== undefined) return cached;
    const thresholdC = FLOWERING_HEAT_RULES[cropId].thresholdC;
    for (let seedIndex = 0; seedIndex < 100; seedIndex += 1) {
      const seed = String(seedIndex);
      for (let day = 120; day <= 260; day += 1) {
        const local = weatherForField({
          seed,
          yearIndex: state.clock.yearIndex,
          day,
          fieldId: field.id,
          profile: fieldWeatherProfileForField(field),
        });
        if (local.tMaxC > thresholdC) {
          const found = { seed, day };
          hotFieldDayCache.set(cropId, found);
          return found;
        }
      }
    }
    throw new Error(`no hot field day found for ${cropId}`);
  };

  const floweringStand = (
    cropId: string,
    floweringHotDays: number,
    day: number,
  ) => ({
    ...createCropStand({
      cropId,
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
    floweringHotDays,
  });

  const settle = (
    cropId: keyof typeof FLOWERING_HEAT_RULES,
    priorHotDays: number,
  ) => {
    const { seed, day } = findHotFieldDay(cropId);
    const fields = state.fields.map((candidate, index) =>
      index === 0
        ? {
            ...candidate,
            cropStand: floweringStand(cropId, priorHotDays, day),
          }
        : candidate,
    );
    return runTick(
      { ...state, clock: clockAtTick((day - 1) * 4 + 3), fields },
      [createAgronomySystem(10)],
      { seed },
    undefined, { allowPartialSystems: true }).fields[0]?.cropStand;
  };

  test('the per-crop minimum is read from crop data with a documented default', () => {
    expect(floweringHeatMinimumHotDays(undefined)).toBe(
      FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT,
    );
    expect(
      floweringHeatMinimumHotDays({
        crop: 'soybean',
        stage: FLOWERING_HEAT_RULES.soybean.stage,
      }),
    ).toBe(FLOWERING_HEAT_RULES.soybean.minimumHotDays);
  });

  test('soybean survives one hot flowering day and dies at its minimum', () => {
    expect(FLOWERING_HEAT_RULES.soybean.minimumHotDays).toBeGreaterThan(1);
    const afterOne = settle('soybean', 0);
    expect(afterOne?.stage).toBe('flowering');
    expect(afterOne?.deathCause).toBeUndefined();
    expect(afterOne?.floweringHotDays).toBe(1);

    const atMinimum = settle(
      'soybean',
      FLOWERING_HEAT_RULES.soybean.minimumHotDays - 1,
    );
    expect(atMinimum?.stage).toBe('failed');
    expect(atMinimum?.deathCause).toBe('heat');
  }, 20_000);

  test('corn still dies on one qualifying hot flowering day', () => {
    expect(FLOWERING_HEAT_RULES.corn.minimumHotDays).toBe(1);
    const afterOne = settle('corn', 0);
    expect(afterOne?.stage).toBe('failed');
    expect(afterOne?.deathCause).toBe('heat');
  });
});
