/** Per-crop golden phenology curves + typical-weather maturity-in-window sweep (M5-06 gate).
 *
 * Method: pure thermal-time accumulation of each catalog GDD target over the
 * deterministic regional weather path (`dailyWeather`, seed below) from the
 * catalog planting-window midpoint (run days via `runDayFromCalendarDate`).
 * Winter wheat uses the engine's own gated path (`quarterlyCropGdd`, chilling
 * + photoperiod); every other crop uses plain thermal GDD — the non-wheat
 * photoperiod path stays byte-identical by decision (see crops README).
 * Grain/oilseed harvestability adds the grain-handling profile-midpoint
 * field-drydown lag; roots/produce/hay/cover harvest at (or from) maturity.
 *
 * The expected table is characterization, not blessing: values are
 * provisional pending the M13-10 domain review. Crops whose harvestable (or
 * mature) day misses the catalog harvest window are listed in
 * MATURITY_WINDOW_GAPS and feed Lane A item 16. If the weather generator or
 * any GDD target moves, this test fails loudly — update intentionally, never
 * weaken.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { runDayFromCalendarDate } from '../../../src/farmbench/core/calendar.ts';
import { quarterlyCropGdd } from '../../../src/farmbench/engine/agronomy.ts';
import {
  createCropStand,
  gddForDay,
} from '../../../src/farmbench/engine/phenology.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

/** Deterministic weather seed for the whole sweep. */
const SWEEP_SEED = 'maturity-sweep-v1';

/** Stage-fraction boundaries: emergence / vegetative / flowering / grain-fill / mature. */
const STAGE_FRACTIONS = [0.15, 0.5, 0.7, 0.95, 1] as const;

interface SweepCrop {
  readonly cropId: string;
  readonly baseC: number;
  readonly upperC: number;
  readonly gddTarget: number;
  /** Catalog planting window as calendar month/day; the sweep plants its midpoint. */
  readonly plantStart: readonly [number, number];
  readonly plantEnd: readonly [number, number];
  /** Catalog harvest window as calendar month/day (null for month/season kinds). */
  readonly harvestStart: readonly [number, number] | null;
  readonly harvestEnd: readonly [number, number] | null;
  /** Grain-handling midpoint drydown lag in days (0 when no drydown is modeled). */
  readonly drydownLagDays: number;
}

const SWEEP_CROPS: readonly SweepCrop[] = [
  {
    cropId: 'corn',
    baseC: 10,
    upperC: 30,
    gddTarget: 1425,
    plantStart: [4, 15],
    plantEnd: [6, 5],
    harvestStart: [9, 20],
    harvestEnd: [11, 10],
    drydownLagDays: 23.1,
  },
  {
    cropId: 'corn_early',
    baseC: 10,
    upperC: 30,
    gddTarget: 1250,
    plantStart: [4, 10],
    plantEnd: [5, 25],
    harvestStart: [9, 5],
    harvestEnd: [10, 15],
    drydownLagDays: 23.1,
  },
  {
    cropId: 'soybean',
    baseC: 10,
    upperC: 30,
    gddTarget: 1200,
    plantStart: [5, 10],
    plantEnd: [6, 25],
    harvestStart: [9, 25],
    harvestEnd: [11, 15],
    drydownLagDays: 11.6,
  },
  {
    cropId: 'sorghum',
    baseC: 10,
    upperC: 38,
    gddTarget: 1300,
    plantStart: [5, 15],
    plantEnd: [7, 5],
    harvestStart: [9, 15],
    harvestEnd: [10, 31],
    drydownLagDays: 38,
  },
  {
    cropId: 'sunflower',
    baseC: 6.7,
    upperC: 38,
    gddTarget: 1200,
    plantStart: [5, 1],
    plantEnd: [6, 15],
    harvestStart: [10, 1],
    harvestEnd: [11, 10],
    drydownLagDays: 40.7,
  },
  {
    cropId: 'canola',
    baseC: 5,
    upperC: 30,
    gddTarget: 1100,
    plantStart: [3, 15],
    plantEnd: [4, 15],
    harvestStart: [7, 25],
    harvestEnd: [8, 15],
    drydownLagDays: 18.1,
  },
  {
    cropId: 'pumpkin',
    baseC: 10,
    upperC: 32,
    gddTarget: 1100,
    plantStart: [5, 10],
    plantEnd: [6, 10],
    harvestStart: [10, 1],
    harvestEnd: [10, 20],
    drydownLagDays: 0,
  },
  {
    cropId: 'dry_bean',
    baseC: 10,
    upperC: 30,
    gddTarget: 1100,
    plantStart: [5, 15],
    plantEnd: [6, 20],
    harvestStart: [9, 20],
    harvestEnd: [10, 20],
    drydownLagDays: 9.2,
  },
  // Winter wheat rides the engine's gated path (chilling + photoperiod);
  // its drydown lag uses the wheat profile midpoints (32.5 -> 12.75 @ 1.4/d).
  {
    cropId: 'winter_wheat',
    baseC: 0,
    upperC: 25,
    gddTarget: 1650,
    plantStart: [8, 25],
    plantEnd: [10, 5],
    harvestStart: [7, 5],
    harvestEnd: [7, 20],
    drydownLagDays: 14.1,
  },
  {
    cropId: 'oats',
    baseC: 4.4,
    upperC: 29,
    gddTarget: 1100,
    plantStart: [3, 20],
    plantEnd: [4, 25],
    harvestStart: [7, 5],
    harvestEnd: [7, 25],
    drydownLagDays: 12.2,
  },
  {
    cropId: 'barley',
    baseC: 4,
    upperC: 28,
    gddTarget: 1100,
    plantStart: [3, 20],
    plantEnd: [4, 25],
    harvestStart: [7, 5],
    harvestEnd: [8, 10],
    drydownLagDays: 15.8,
  },
  {
    cropId: 'potato',
    baseC: 7.2,
    upperC: 29,
    gddTarget: 1350,
    plantStart: [3, 25],
    plantEnd: [5, 5],
    harvestStart: [8, 15],
    harvestEnd: [10, 15],
    drydownLagDays: 0,
  },
  {
    cropId: 'sugar_beet',
    baseC: 4.4,
    upperC: 30,
    gddTarget: 1550,
    plantStart: [3, 25],
    plantEnd: [4, 30],
    harvestStart: [9, 20],
    harvestEnd: [11, 15],
    drydownLagDays: 0,
  },
];

/** Golden curves: run days at each stage fraction + maturity, per crop. */
const GOLDEN_CURVES: Readonly<
  Record<string, readonly [number, number, number, number, number]>
> = {
  corn: [97, 136, 158, 185, 193],
  corn_early: [89, 126, 144, 167, 172],
  soybean: [108, 140, 158, 181, 186],
  sorghum: [118, 151, 170, 201, 209],
  sunflower: [98, 125, 139, 157, 160],
  canola: [57, 90, 104, 120, 123],
  pumpkin: [102, 132, 148, 169, 173],
  dry_bean: [107, 136, 153, 174, 178],
  winter_wheat: [288, 66, 86, 107, 111],
  oats: [62, 91, 104, 120, 123],
  barley: [61, 90, 103, 118, 121],
  potato: [73, 111, 128, 150, 154],
  sugar_beet: [69, 106, 123, 143, 147],
};

/** Harvestable run day (maturity + drydown lag, rounded to 0.1). */
const GOLDEN_HARVESTABLE: Readonly<Record<string, number>> = {
  corn: 216.1,
  corn_early: 195.1,
  soybean: 197.6,
  sorghum: 247,
  sunflower: 200.7,
  canola: 141.1,
  pumpkin: 173,
  dry_bean: 187.2,
  winter_wheat: 125.1,
  oats: 135.2,
  barley: 136.8,
  potato: 154,
  sugar_beet: 147,
};

/**
 * Documented window misses (harvestable vs catalog harvest window, run days).
 * Positive = late past the window end, negative = early before window start.
 * Calibration findings for the M13-10 review — not test failures.
 */
export const MATURITY_WINDOW_GAPS: Readonly<Record<string, number>> = {
  soybean: -11.4,
  sorghum: 2,
  sunflower: -14.3,
  canola: -5.9,
  pumpkin: -42,
  dry_bean: -16.8,
  winter_wheat: -1.9,
  potato: -14,
  sugar_beet: -57,
};

/** Accumulates one crop's stage curve on the sweep weather path. */
function sweepPlantDay(crop: SweepCrop): number {
  const start = runDayFromCalendarDate(crop.plantStart[0], crop.plantStart[1]);
  const end = runDayFromCalendarDate(crop.plantEnd[0], crop.plantEnd[1]);
  return Math.round((start + end) / 2);
}

/** Accumulates one crop's stage curve on the sweep weather path. */
function sweepCurve(crop: SweepCrop): readonly number[] {
  const plant = sweepPlantDay(crop);
  const gated = crop.cropId === 'winter_wheat';
  const stand = gated
    ? createCropStand({
        cropId: 'winter_wheat',
        baseTempC: crop.baseC,
        upperTempC: crop.upperC,
        gddTarget: crop.gddTarget,
        plantingDay: plant,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 80,
        yieldUnit: 'bu',
      })
    : null;
  let accrued = 0;
  const days: number[] = [];
  let fractionIndex = 0;
  for (
    let elapsed = 0;
    elapsed < 500 && fractionIndex < STAGE_FRACTIONS.length;
    elapsed += 1
  ) {
    const day = ((plant - 1 + elapsed) % 365) + 1;
    const weather = dailyWeather(SWEEP_SEED, day);
    if (gated && stand !== null) {
      // Engine path: four quarterly ticks per day, soil temp ~= air mean
      // (documented sweep simplification; the tick math itself is the engine's).
      const soilTempC = (weather.tMinC + weather.tMaxC) / 2;
      for (let tick = 0; tick < 4; tick += 1) {
        accrued += quarterlyCropGdd(
          stand,
          weather.tMinC,
          weather.tMaxC,
          day,
          soilTempC,
        );
      }
    } else {
      accrued += gddForDay(
        crop.baseC,
        weather.tMinC,
        weather.tMaxC,
        crop.upperC,
      );
    }
    while (
      fractionIndex < STAGE_FRACTIONS.length &&
      accrued >= crop.gddTarget * (STAGE_FRACTIONS[fractionIndex] as number)
    ) {
      days.push(day);
      fractionIndex += 1;
    }
  }
  return days;
}

// @lat: [[unit-engine#Engine unit tests#per-crop golden phenology curves (M5-06)]]
describe('per-crop golden phenology curves (M5-06)', () => {
  test('stage curves match the golden table on typical weather', () => {
    for (const crop of SWEEP_CROPS) {
      const expected = GOLDEN_CURVES[crop.cropId];
      expect(
        expected,
        `${crop.cropId} is missing its golden curve`,
      ).toBeDefined();
      expect(sweepCurve(crop), `${crop.cropId} curve`).toEqual([
        ...(expected as readonly number[]),
      ]);
    }
  });

  test('harvestable day lands in-window or in the documented gap list', () => {
    for (const crop of SWEEP_CROPS) {
      const curve = sweepCurve(crop);
      const maturity = curve[4] as number;
      const harvestable =
        Math.round((maturity + crop.drydownLagDays) * 10) / 10;
      const goldenHarvestable = GOLDEN_HARVESTABLE[crop.cropId];
      expect(
        goldenHarvestable,
        `${crop.cropId} golden harvestable`,
      ).toBeDefined();
      expect(harvestable, `${crop.cropId} harvestable`).toBe(
        goldenHarvestable as number,
      );
      const [startMonth, startDay] = crop.harvestStart as readonly [
        number,
        number,
      ];
      const [endMonth, endDay] = crop.harvestEnd as readonly [number, number];
      const windowStart = runDayFromCalendarDate(startMonth, startDay);
      const windowEnd = runDayFromCalendarDate(endMonth, endDay);
      const gap = MATURITY_WINDOW_GAPS[crop.cropId];
      if (gap === undefined) {
        expect(
          harvestable >= windowStart && harvestable <= windowEnd,
          `${crop.cropId} harvestable ${harvestable} in [${windowStart}, ${windowEnd}]`,
        ).toBe(true);
      } else {
        const expected = gap < 0 ? windowStart + gap : windowEnd + gap;
        expect(
          Math.abs(harvestable - expected) < 0.15,
          `${crop.cropId} documented gap`,
        ).toBe(true);
      }
    }
  });

  test('non-wheat crops keep a byte-identical thermal path (no photoperiod)', () => {
    const samples = [1, 80, 150, 211, 300];
    for (const crop of SWEEP_CROPS) {
      if (crop.cropId === 'winter_wheat') continue;
      const stand = createCropStand({
        cropId: crop.cropId,
        baseTempC: crop.baseC,
        upperTempC: crop.upperC,
        gddTarget: crop.gddTarget,
        plantingDay: sweepPlantDay(crop),
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 100,
        yieldUnit: 'bu',
      });
      for (const day of samples) {
        const weather = dailyWeather(SWEEP_SEED, day);
        const soilTempC = (weather.tMinC + weather.tMaxC) / 2;
        expect(
          quarterlyCropGdd(stand, weather.tMinC, weather.tMaxC, day, soilTempC),
          `${crop.cropId} day ${day}`,
        ).toBe(
          gddForDay(crop.baseC, weather.tMinC, weather.tMaxC, crop.upperC) / 4,
        );
      }
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#perennial + cover curves (alfalfa cuts, cover biomass)]]
describe('perennial + cover curves (alfalfa cuts, cover biomass)', () => {
  /** Sequential per-cut accumulation (each cut resets after 1000 °C-days). */
  function alfalfaCuts(): readonly number[] {
    const start = runDayFromCalendarDate(8, 10);
    const end = runDayFromCalendarDate(9, 10);
    const plant = Math.round((start + end) / 2);
    let accrued = 0;
    const cuts: number[] = [];
    for (let elapsed = 0; elapsed < 600 && cuts.length < 5; elapsed += 1) {
      const day = ((plant - 1 + elapsed) % 365) + 1;
      const weather = dailyWeather(SWEEP_SEED, day);
      accrued += gddForDay(5, weather.tMinC, weather.tMaxC, 30);
      if (accrued >= 1000) {
        cuts.push(day);
        accrued = 0;
      }
    }
    return cuts;
  }

  /** Fall biomass readiness for a fall-seeded cover mix (750 °C-days). */
  function coverBiomassReadyDay(): number {
    const start = runDayFromCalendarDate(9, 1);
    const end = runDayFromCalendarDate(10, 5);
    const plant = Math.round((start + end) / 2);
    let accrued = 0;
    for (let elapsed = 0; elapsed < 400; elapsed += 1) {
      const day = ((plant - 1 + elapsed) % 365) + 1;
      const weather = dailyWeather(SWEEP_SEED, day);
      accrued += gddForDay(0, weather.tMinC, weather.tMaxC, 25);
      if (accrued >= 750) return day;
    }
    throw new Error('cover mix never reaches fall biomass on typical weather');
  }

  test('alfalfa establishment-year cuts are characterized (months 4/7/8 vs catalog 5/6/8/9)', () => {
    // Provisional: the 1000 °C-day per-cut target is ~4x the converted packet
    // range (~250-306 °C-days); the establishment year yields three cuts and
    // the first lands in April ahead of the May cut month. Lane A item 16.
    expect(alfalfaCuts()).toEqual([50, 124, 179]);
  });

  test('cover mix reaches fall biomass before winter (terminated in spring)', () => {
    // Biomass-ready in early December, terminated the following spring per
    // the catalog season + packet Apr 1-May 5 guidance.
    expect(coverBiomassReadyDay()).toBe(279);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(gddForDay).not.toBeAny();
expectTypeOf(quarterlyCropGdd).not.toBeAny();
expectTypeOf(runDayFromCalendarDate).not.toBeAny();
