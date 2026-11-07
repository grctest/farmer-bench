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
import { gddForDay } from './phenology.ts';
import { isTrafficable, updateSoil, waterStress } from './soil.ts';
import type { TickSystem } from './tick.ts';
import { dailyWeather, fieldWeather } from './weather.ts';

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
            : gddForDay(
                field.cropStand.baseTempC,
                localWeather.tMinC,
                localWeather.tMaxC,
                field.cropStand.upperTempC,
              ) / 4;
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
        const updated = {
          ...field,
          soil: cropNutrients.soil,
          trafficable: isTrafficable(cropNutrients.soil),
          gddAccrued: field.gddAccrued + gdd,
        };
        return advanceFieldCrop(updated, {
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          gdd: cropGdd,
          waterQuality: 1 - waterStress(cropNutrients.soil),
          nutrientQuality: cropNutrients.nutrientQuality,
          pollinationFactor: pollination,
          soilNutrientUptakeKgHa: cropNutrients.soilUptakeKgHa,
        });
      });
      return { ...state, fields };
    },
  };
}
