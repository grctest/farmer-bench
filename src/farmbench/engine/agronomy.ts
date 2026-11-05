import { advanceFieldCrop } from './crop-operations.ts';
import { isEventActive } from './events.ts';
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
        const soil = updateSoil(field.soil, {
          precipMm: drought ? 0 : localWeather.precipMm / 4,
          et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4,
          airTempC: fieldAirTemp,
        });
        const gdd = Math.max(0, fieldAirTemp - baseTempC) / 4;
        const updated = {
          ...field,
          soil,
          trafficable: isTrafficable(soil),
          gddAccrued: field.gddAccrued + gdd,
        };
        return advanceFieldCrop(updated, {
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          airTempC: fieldAirTemp,
          waterQuality: 1 - waterStress(soil),
        });
      });
      return { ...state, fields };
    },
  };
}
