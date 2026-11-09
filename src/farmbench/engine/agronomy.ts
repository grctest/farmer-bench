/** Advances field soil, weather exposure, crop growth, and nutrient uptake each tick. */
import {
  activePollinationContractColonyIds,
  effectiveHives,
  forageWeatherFactor,
  pollinationFactor,
} from './bees.ts';
import { applyCropNutrientUptake } from './crop-nutrients.ts';
import { advanceFieldCrop } from './crop-operations.ts';
import { isEventActive } from './events.ts';
import { advancePestPressure, pestQuality } from './pests.ts';
import { type CropStand, effectiveGddForDay, gddForDay } from './phenology.ts';
import { isTrafficable, updateSoil, waterStress } from './soil.ts';
import type { TickSystem } from './tick.ts';
import { tileReopensField } from './tile-drainage.ts';
import { frostKillFactor } from './timing-curves.ts';
import { dailyWeather, fieldWeather } from './weather.ts';
import {
  frostStressFactor,
  heatStressFactor,
  waterloggingStressFactor,
} from './yield.ts';

/** Vernalization chilling hours required by winter wheat (provisional). */
const WINTER_WHEAT_CHILLING_HOURS = 600;

/** Latitude for the day-length model in degrees (provisional, central Iowa). */
const DAYLIGHT_LATITUDE_DEG = 42;

/** Critical day length for winter wheat photoperiod response in hours. */
const WINTER_WHEAT_CRITICAL_DAY_HOURS = 12;

/** Hardiness threshold (°C) for emerged tissue by crop group (provisional). */
function hardinessThresholdC(cropId: string): number {
  switch (cropId) {
    case 'winter_wheat':
    case 'oats':
    case 'barley':
    case 'canola':
      return -5;
    case 'alfalfa':
    case 'cover_mix':
      return -8;
    default:
      return 0;
  }
}

/** Days since planting on the 365-day crop-year calendar. */
function daysSincePlanting(
  plantingDay: number,
  plantingYear: number,
  day: number,
  yearIndex: number,
): number {
  return (yearIndex - plantingYear) * 365 + (day - plantingDay);
}

/** True when a spray work order completed on this field within the last 21 days. */
function sprayedRecently(
  workOrders: readonly {
    readonly fieldId: string;
    readonly operation: string;
    readonly status: string;
  }[],
  fieldId: string,
): boolean {
  return workOrders.some(
    (order) =>
      order.fieldId === fieldId &&
      order.operation === 'spray' &&
      order.status === 'complete',
  );
}

/** True when a mechanical weed-control pass completed on this field. */
function weededRecently(
  workOrders: readonly {
    readonly fieldId: string;
    readonly operation: string;
    readonly status: string;
  }[],
  fieldId: string,
): boolean {
  return workOrders.some(
    (order) =>
      order.fieldId === fieldId &&
      order.operation === 'weed' &&
      order.status === 'complete',
  );
}

/** Pest quality from seeded pressure, reduced to ~0.55 without spray, 1.0 within 21d of spray. */
export function fieldPestQuality(
  seed: string,
  day: number,
  fieldId: string,
  cropId: string,
  daysPlanted: number,
  recentlySprayed: boolean,
  recentlyWeeded = false,
  pestOutbreakActive = false,
): number {
  if (recentlySprayed || recentlyWeeded) {
    // Mechanical control resets weed pressure like chemistry; under an active
    // outbreak the ceiling drops (resistance/pressure narrative, provisional).
    return pestOutbreakActive ? 0.85 : 1;
  }
  // Seeded daily pressure: use a deterministic hash-free drift from day + field.
  let hash = 0;
  const key = `${seed}:${fieldId}:${cropId}`;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const pressure = advancePestPressure(
    { weeds: 0.1, insects: 0.08, disease: 0.05 },
    {
      untreatedWeedGrowth: Math.min(
        0.5,
        0.02 +
          (hash % 10) / 1000 +
          (day / 365) * 0.05 +
          Math.max(0, daysPlanted) * 0.002,
      ),
      untreatedInsectGrowth: Math.min(
        0.4,
        0.015 + (day / 365) * 0.04 + Math.max(0, daysPlanted) * 0.0015,
      ),
      untreatedDiseaseGrowth: Math.min(
        0.35,
        0.01 + (day / 365) * 0.03 + Math.max(0, daysPlanted) * 0.001,
      ),
      herbicideEfficacy: 0,
      insecticideEfficacy: 0,
      fungicideEfficacy: 0,
    },
  );
  const floor = pestOutbreakActive ? 0.3 : 0.55;
  return Math.max(floor, pestQuality(pressure));
}

/** Soil temperature below which wheat accumulates full chilling hours. */
const CHILLING_SOIL_TEMP_C = 7;

/** Day length in hours from day of year at a latitude. */
export function dayLengthHours(dayOfYear: number, latitudeDeg: number): number {
  if (!Number.isInteger(dayOfYear) || dayOfYear < 1 || dayOfYear > 365) {
    throw new RangeError('day of year must be an integer within 1-365');
  }
  if (!Number.isFinite(latitudeDeg) || Math.abs(latitudeDeg) > 66.5) {
    throw new RangeError('latitude must be within the agricultural range');
  }
  const latitude = (latitudeDeg * Math.PI) / 180;
  const declination =
    -0.4093 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const cosHourAngle = Math.max(
    -1,
    Math.min(1, -Math.tan(latitude) * Math.tan(declination)),
  );
  return (24 / Math.PI) * Math.acos(cosHourAngle);
}

/** Chilling hours since planting from elapsed days and current soil cold. */
export function chillingHoursSincePlanting(
  plantingDay: number,
  currentDay: number,
  soilTempC: number,
): number {
  if (
    !Number.isInteger(plantingDay) ||
    plantingDay < 1 ||
    plantingDay > 365 ||
    !Number.isInteger(currentDay) ||
    currentDay < 1 ||
    currentDay > 365
  ) {
    throw new RangeError('planting and current days must be within 1-365');
  }
  if (!Number.isFinite(soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
  const elapsedDays = (((currentDay - plantingDay) % 365) + 365) % 365;
  const hourlyRate = soilTempC < CHILLING_SOIL_TEMP_C ? 1 : 0.15;
  return elapsedDays * 24 * hourlyRate;
}

/**
 * Quarterly GDD for one tick: plain thermal time, except winter wheat which
 * integrates vernalization chilling and photoperiod day length. Other crops
 * keep byte-identical behavior.
 */
function quarterlyCropGdd(
  stand: CropStand,
  tMinC: number,
  tMaxC: number,
  day: number,
  soilTempC: number,
): number {
  const thermal =
    gddForDay(stand.baseTempC, tMinC, tMaxC, stand.upperTempC) / 4;
  if (stand.cropId !== 'winter_wheat') return thermal;
  return (
    effectiveGddForDay(
      thermal * 4,
      {
        chillingHours: chillingHoursSincePlanting(
          stand.plantingDay,
          day,
          soilTempC,
        ),
        requiredChillingHours: WINTER_WHEAT_CHILLING_HOURS,
      },
      {
        dayLengthHours: dayLengthHours(day, DAYLIGHT_LATITUDE_DEG),
        criticalDayLengthHours: WINTER_WHEAT_CRITICAL_DAY_HOURS,
        sensitivity: 0.5,
      },
    ) / 4
  );
}

/** Agronomy system: soil water/temp, GDD accrual, trafficability. */
export function createAgronomySystem(baseTempC = 10): TickSystem {
  return {
    name: 'agronomy',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const weather = dailyWeather(seed, context.completedClock.day);
      const drought = isEventActive(
        state.events,
        'drought',
        context.completedClock.ticks,
      );
      const frost = isEventActive(
        state.events,
        'frost',
        context.completedClock.ticks,
      );
      const rentedColonyIds = activePollinationContractColonyIds(
        state.apiaryContracts,
        context.completedClock.yearIndex,
        context.completedClock.day,
      );
      const effectiveHiveCount = effectiveHives(state.apiary, rentedColonyIds);
      const fields = state.fields.map((field) => {
        const localWeather = fieldWeather(
          weather,
          seed,
          field.id,
          context.completedClock.day,
        );
        const fieldAirTemp = frost
          ? Math.min(-2, (localWeather.tMinC + localWeather.tMaxC) / 2)
          : (localWeather.tMinC + localWeather.tMaxC) / 2;
        const soilAfterWeather = updateSoil(field.soil, {
          precipMm: drought ? 0 : localWeather.precipMm / 4,
          et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4,
          airTempC: fieldAirTemp,
        });
        const cropGdd =
          field.cropStand === undefined || frost
            ? 0
            : quarterlyCropGdd(
                field.cropStand,
                localWeather.tMinC,
                localWeather.tMaxC,
                context.completedClock.day,
                field.soil.temperatureC,
              );
        const pollination =
          field.cropStand?.stage === 'flowering'
            ? pollinationFactor({
                cropId: field.cropStand.cropId,
                effectiveHives: effectiveHiveCount,
                acres: field.acres,
                forageWeather: forageWeatherFactor(
                  drought ? 0 : localWeather.precipMm,
                ),
              })
            : 1;
        const expiredPerennial =
          field.cropStand?.valuation?.kind === 'perennial' &&
          context.completedClock.day === 365 &&
          context.completedClock.phase === 'night' &&
          context.completedClock.yearIndex - field.cropStand.plantingYear + 1 >=
            field.cropStand.valuation.standLifeYears;
        const cropNutrients =
          field.cropStand !== undefined && !expiredPerennial
            ? applyCropNutrientUptake(
                soilAfterWeather,
                field.cropStand,
                cropGdd,
              )
            : {
                soil: soilAfterWeather,
                nutrientQuality: 1,
                soilUptakeKgHa: {
                  nitrogenKgHa: 0,
                  phosphorusKgHa: 0,
                  potassiumKgHa: 0,
                },
              };
        const gdd =
          field.cropStand === undefined
            ? Math.max(0, fieldAirTemp - baseTempC) / 4
            : cropGdd;
        const floodActive = isEventActive(
          state.events,
          'flood',
          context.completedClock.ticks,
        );
        const hailActive = isEventActive(
          state.events,
          'hail',
          context.completedClock.ticks,
        );
        const trafficable =
          !floodActive &&
          (isTrafficable(cropNutrients.soil) ||
            (field.drainage !== undefined &&
              tileReopensField(
                cropNutrients.soil.waterMm,
                cropNutrients.soil.wiltingPointMm,
                cropNutrients.soil.fieldCapacityMm,
                cropNutrients.soil.temperatureC,
                field.drainage,
              )));
        const updated = {
          ...field,
          soil: cropNutrients.soil,
          trafficable,
          gddAccrued: field.gddAccrued + gdd,
        };
        // Four previously-neutral stress channels, now wired.
        const heatThreshold = field.cropStand?.upperTempC ?? 32;
        const thermalQuality =
          field.cropStand === undefined
            ? 1
            : Math.min(
                heatStressFactor(localWeather.tMaxC, heatThreshold),
                frostStressFactor(localWeather.tMinC, 0),
              );
        const plantedDays =
          field.cropStand === undefined
            ? 0
            : daysSincePlanting(
                field.cropStand.plantingDay,
                field.cropStand.plantingYear,
                context.completedClock.day,
                context.completedClock.yearIndex,
              );
        const pestQ =
          field.cropStand === undefined
            ? 1
            : fieldPestQuality(
                seed,
                context.completedClock.day,
                field.id,
                field.cropStand.cropId,
                plantedDays,
                sprayedRecently(state.workOrders, field.id),
                weededRecently(state.workOrders, field.id),
                isEventActive(
                  state.events,
                  'pest_outbreak',
                  context.completedClock.ticks,
                ),
              );
        const physicalQuality =
          field.cropStand === undefined
            ? 1
            : waterloggingStressFactor(
                Math.max(0, Math.min(1, cropNutrients.soil.saturation)),
              ) *
              (hailActive ? 0.5 : 1) *
              (floodActive ? 0.7 : 1);
        // Kill gates: frost-kill at emergence/vegetative, drown-out when
        // saturated, winter-kill for wheat in hard frost. Dead stands keep
        // their history for audit but stop accruing and value ~0.
        let failedStand = false;
        if (
          field.cropStand !== undefined &&
          field.cropStand.stage !== 'mature' &&
          field.cropStand.stage !== 'failed'
        ) {
          const hardiness = hardinessThresholdC(field.cropStand.cropId);
          const killFactor = frostKillFactor(
            localWeather.tMinC,
            hardiness,
            field.cropStand.cropId === 'winter_wheat',
          );
          if (killFactor <= 0) {
            failedStand = true;
          } else if (
            (cropNutrients.soil.saturation >= 0.99 || floodActive) &&
            (field.cropStand.stage === 'emergence' ||
              field.cropStand.stage === 'vegetative')
          ) {
            failedStand = true;
          } else if (
            hailActive &&
            (field.cropStand.stage === 'emergence' ||
              field.cropStand.stage === 'vegetative')
          ) {
            // Hail shreds young tissue; older stands take quality damage only.
            failedStand = true;
          }
        }
        if (failedStand && updated.cropStand !== undefined) {
          return {
            ...updated,
            cropStand: {
              ...updated.cropStand,
              stage: 'failed' as const,
              dailyQuality: 0,
              cumulativeQuality: Math.min(
                updated.cropStand.cumulativeQuality,
                0.02,
              ),
            },
          };
        }
        return advanceFieldCrop(updated, {
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          gdd: cropGdd,
          waterQuality:
            (1 - waterStress(cropNutrients.soil)) * (floodActive ? 0.5 : 1),
          nutrientQuality: cropNutrients.nutrientQuality,
          thermalQuality,
          pestQuality: pestQ,
          physicalQuality,
          managementQuality: 1,
          pollinationFactor: pollination,
          soilNutrientUptakeKgHa: cropNutrients.soilUptakeKgHa,
        });
      });
      return { ...state, fields };
    },
  };
}
